// Audio per i video dello Studio.
// · Tempo reale: la musica esce da una "presa" (MediaStream) a valle del compressore, indipendente dal volume del telefono,
//   e si affianca alle immagini nel registratore.
// · Render perfetto: durante i fotogrammi la musica viene solo annotata (vedi Sound.beginCapture); alla fine si rifà in un contesto
//   offline, si taglia alla durata esatta del video, si aggiungono le dissolvenze e si codifica (AAC se c'è, altrimenti Opus) dentro l'MP4.
// La voce di Rigel NON entra nel video: sono file registrati e si potrebbero mescolare, ma non è fatto.

export const AUDIO_SR = 48000;
export const AUDIO_CH = 2;
export const PREROLL = 5;      // secondi d'anticipo nel render offline (i pad hanno una costante di tempo di 1,4 s: dopo 5 s sono pieni)

// i tipi del registratore che portano anche l'audio, dal più compatibile (MP4 con H.264 e AAC) al più generico
export const REC_TYPES_AUDIO = [
  'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus',
  'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm;codecs=h264,opus',
];
export const REC_TYPES_VIDEO = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

// primo tipo che il registratore sa fare; ok = true se porta davvero una traccia audio con codec dichiarato
export function pickRecorderType(withAudio, MR = typeof MediaRecorder !== 'undefined' ? MediaRecorder : null) {
  if (!MR || !MR.isTypeSupported) return null;
  const ok = (t) => { try { return MR.isTypeSupported(t); } catch (e) { return false; } };
  if (withAudio) { const a = REC_TYPES_AUDIO.find(ok); if (a) return { mime: a, audio: true }; }
  const v = REC_TYPES_VIDEO.find(ok);
  return v ? { mime: v, audio: false, loose: !!withAudio } : null;
}

// Il codificatore audio disponibile: AAC-LC (si apre ovunque, anche su Instagram e iPhone), altrimenti Opus.
export async function pickAudio(bitrate = 128000) {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null;
  for (const [codec, kind] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
    const c = { codec, sampleRate: AUDIO_SR, numberOfChannels: AUDIO_CH, bitrate };
    try { const r = await AudioEncoder.isConfigSupported(c); if (r && r.supported) return { cfg: r.config || c, kind, sr: AUDIO_SR, ch: AUDIO_CH }; } catch (e) { /* prossimo */ }
  }
  return null;
}

// Dal brano reso (AudioBuffer o simile) al PCM da codificare: lunghezza esatta, dissolvenza in entrata breve e in uscita lunga,
// picco tenuto sotto lo zero. Restituisce i due canali (Float32Array) e la frequenza.
export function prepare(buf, seconds, { fadeIn = 0.04, fadeOut = 1.0, ceil = 0.97, skip = 0 } = {}) {
  const sr = buf.sampleRate, n = Math.max(1, Math.round(seconds * sr)), out = [], k0 = Math.round(skip * sr);
  const chs = Math.max(1, buf.numberOfChannels);
  for (let c = 0; c < AUDIO_CH; c++) {
    const src = buf.getChannelData(Math.min(c, chs - 1)), d = new Float32Array(n);
    d.set(src.subarray(k0, Math.min(k0 + n, src.length)));
    out.push(d);
  }
  const fi = Math.min(n >> 1, Math.round(fadeIn * sr)), fo = Math.min(n >> 1, Math.round(fadeOut * sr));
  let peak = 0;
  for (const d of out) {
    for (let i = 0; i < fi; i++) d[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / fi);
    for (let i = 0; i < fo; i++) d[n - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / fo);
    for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
  }
  if (peak > ceil) { const k = ceil / peak; for (const d of out) for (let i = 0; i < n; i++) d[i] *= k; }
  return { sr, ch: AUDIO_CH, data: out, peak: Math.min(peak, ceil) };
}

// Silenzio della durata giusta (se la resa della musica non è riuscita: il video resta valido, con una traccia muta)
export function silence(seconds, sr = AUDIO_SR) { const n = Math.max(1, Math.round(seconds * sr)); return { sr, ch: AUDIO_CH, data: [new Float32Array(n), new Float32Array(n)], peak: 0 }; }

// Codifica il PCM a blocchi e lo consegna al muxer. Ritorna quanti pacchetti sono stati scritti.
export async function encodeAudio(pcm, pick, muxer, { cancelled = () => false, onProgress = null, block = 8192 } = {}) {
  const { sr, ch, data } = pcm, n = data[0].length;
  let err = null, packets = 0;
  const enc = new AudioEncoder({ output: (chunk, meta) => { muxer.addAudioChunk(chunk, meta); packets++; }, error: (e) => { err = e; } });
  enc.configure(pick.cfg);
  try {
    for (let i = 0; i < n && !err && !cancelled(); i += block) {
      const m = Math.min(block, n - i), pl = new Float32Array(m * ch);
      for (let c = 0; c < ch; c++) pl.set(data[c].subarray(i, i + m), c * m);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: m, numberOfChannels: ch, timestamp: Math.round(i * 1e6 / sr), data: pl });
      enc.encode(ad); ad.close();
      while (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 2));
      if (onProgress && (i / block) % 24 === 0) { onProgress(i / n); await new Promise((r) => setTimeout(r, 0)); }
    }
    if (!err) await enc.flush();
  } finally { try { enc.close(); } catch (e) { /* già chiuso */ } }
  if (err) throw err;
  return packets;
}
