// Un video fatto fotogramma per fotogramma (WebCodecs, dentro un MP4): chi chiama disegna, qui si codifica e alla fine si aggiunge la musica annotata lungo la strada.
// Il tempo che ci mette il telefono non conta: il risultato è fluido comunque. Lo usano lo Studio («render perfetto») e i film sulla nascita dell'universo.
import { pickAudio, prepare, silence, encodeAudio, sovrapponi, PREROLL, AUDIO_SR } from './studioaudio.js';

export const puoFilmare = () => typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
// Il file si costruisce a pezzi che il browser può spostare sul disco: due minuti e mezzo di film pesano 160 MB e non devono stare tutti nella memoria del telefono.
// In testa resta lo spazio per l'indice, che si scrive per ultimo: così il video parte subito anche quando lo si riceve da qualcuno.
class Deposito {
  constructor(testa) { this.testa = new Uint8Array(testa); this.fine = testa; this.max = 0; this.pezzi = []; this.ora = []; this.peso = 0; }
  scrivi(d, dove) {
    const n = Math.max(0, Math.min(d.length, this.testa.length - dove)); if (n) this.testa.set(d.subarray(0, n), dove); this.max = Math.max(this.max, dove + d.length); if (n === d.length) return;
    if (dove + n !== this.fine) throw new Error('mp4'); this.ora.push(n ? d.subarray(n) : d); this.fine += d.length - n; this.peso += d.length - n; if (this.peso > 4e6) this._posa();
  }
  _posa() { if (this.ora.length) this.pezzi.push(new Blob(this.ora)); this.ora = []; this.peso = 0; }
  blob() { this._posa(); return new Blob([this.testa.subarray(0, this.max), ...this.pezzi], { type: 'video/mp4' }); }
}

// H.264 se c'è (si apre ovunque), altrimenti VP9 o AV1
const CODEC = [['avc1.640033', 'avc'], ['avc1.4d0033', 'avc'], ['vp09.00.40.08', 'vp9'], ['av01.0.08M.08', 'av1']], NOMI = { avc: 'H.264', vp9: 'VP9', av1: 'AV1' };

// o: { w, h, fps, secs, bitrate, tela: il canvas da riprendere, comincia(): appena prima del primo fotogramma, disegna(i): prepara il fotogramma i,
//      suono: il motore del suono (o niente, senza musica), voci: registrazioni da sentire sopra la musica [{ t: a che secondo, mp3: una promessa del file }], avanza('render'|'audio', da 0 a 1), aspetta(): una promessa, se bisogna fermarsi un momento, annullato() }
// Ritorna null se è stato annullato, altrimenti { blob, video: 'H.264', audio: 'AAC'|'Opus'|'', silenzio: la musica non è riuscita, voci: quante si sentono }
export async function filma(o) {
  const { w, h, fps, secs } = o, N = Math.round(fps * secs), { Muxer, StreamTarget } = await import('../vendor/mp4-muxer/mp4-muxer.mjs');
  let cfg = null, kind = null;
  for (const [codec, k] of CODEC) {
    const c = { codec, width: w, height: h, bitrate: o.bitrate, framerate: fps, ...(k === 'avc' ? { avc: { format: 'avc' } } : {}) };
    try { const r = await VideoEncoder.isConfigSupported(c); if (r.supported) { cfg = r.config || c; kind = k; break; } } catch (e) { /* prossimo */ }
  }
  if (!cfg) throw new Error('VideoEncoder');
  // la musica: durante i fotogrammi si annotano soltanto le note (il suono dal vivo tace); alla fine si rifanno fuori tempo reale
  const snd = o.suono, V = o.voci || [], A0 = snd || V.length ? await pickAudio() : null; let capOn = false, A = null, rec = null, silenzio = false, enc = null, dette = 0;
  try {
    if (A0) { capOn = !!snd && snd.beginCapture(); if (capOn || V.length) A = A0; }
    const voci = { expectedVideoChunks: N + 8, expectedAudioChunks: A ? Math.ceil(secs * 60) + 64 : 0 }, dep = new Deposito(65536 + 30 * (N + 8 + voci.expectedAudioChunks));
    const muxer = new Muxer({ target: new StreamTarget({ onData: (d, dove) => dep.scrivi(d, dove) }), video: { codec: kind, width: w, height: h }, ...(A ? { audio: { codec: A.kind, numberOfChannels: A.ch, sampleRate: A.sr } } : {}), fastStart: voci, firstTimestampBehavior: 'offset' });
    let err = null; enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { err = e; } }); enc.configure(cfg);
    if (o.comincia) o.comincia();
    for (let i = 0; i < N && !o.annullato() && !err; i++) {
      o.disegna(i);
      const fr = new VideoFrame(o.tela, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(fr, { keyFrame: i % (fps * 2) === 0 }); fr.close();
      while (enc.encodeQueueSize > 6 && !err) await new Promise((r) => setTimeout(r, 4));
      if (i % 3 === 0) { o.avanza('render', i / N); await new Promise((r) => setTimeout(r, 0)); if (o.aspetta) await o.aspetta(); }
    }
    if (capOn) { rec = snd.endCapture(); capOn = false; }                    // il suono dal vivo torna subito, anche se ci si ferma qui
    if (err) throw err; if (o.annullato()) return null;
    await enc.flush();
    if (A) {
      o.avanza('audio', 0); const vero = N / fps; let pcm = null, n = 0;
      try { pcm = rec ? prepare(await snd.renderAudio(rec, AUDIO_SR, PREROLL), vero, { skip: PREROLL }) : silence(vero); } catch (e) { console.warn('audio', e); silenzio = true; pcm = silence(vero); }
      if (V.length) dette = await sovrapponi(pcm, V);
      try { n = await encodeAudio(pcm, A, muxer, { onProgress: (f) => o.avanza('audio', f) }); } catch (e) { console.warn('audio', e); }
      if (!n) throw new Error('audio');
    }
    muxer.finalize(); return { blob: dep.blob(), video: NOMI[kind], audio: A ? (A.kind === 'aac' ? 'AAC' : 'Opus') : '', silenzio, voci: dette };
  } finally { if (capOn) snd.endCapture(); if (enc && enc.state !== 'closed') try { enc.close(); } catch (e) { /* già chiuso */ } }
}
