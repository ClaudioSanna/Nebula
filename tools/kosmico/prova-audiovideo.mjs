// Prova dei calcoli dell'audio nei video dello Studio (kosmico/js/studioaudio.js), senza browser:
// scelta del tipo di registratore e del codificatore, taglio e dissolvenze del brano, codifica a blocchi con un codificatore finto.
// Uso: node tools/kosmico/prova-audiovideo.mjs
import { pickRecorderType, pickAudio, prepare, silence, encodeAudio, REC_TYPES_AUDIO, AUDIO_SR } from '../../kosmico/js/studioaudio.js';

let fail = 0;
const ok = (nome, cond, extra) => { console.log((cond ? 'ok   ' : 'FAIL ') + nome + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!cond) fail++; };

// ---- registratore: la scelta segue l'ordine di preferenza
const MR = (tipi) => ({ isTypeSupported: (t) => tipi.includes(t) });
{
  const r = pickRecorderType(true, MR(['video/webm;codecs=vp9,opus', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/webm']));
  ok('con audio: preferisce MP4 con AAC', r && r.mime === 'video/mp4;codecs=avc1.640028,mp4a.40.2' && r.audio === true, r);
  const r2 = pickRecorderType(true, MR(['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus']));
  ok('con audio: altrimenti WebM VP9+Opus', r2 && r2.mime === 'video/webm;codecs=vp9,opus' && r2.audio, r2);
  const r3 = pickRecorderType(true, MR(['video/webm;codecs=vp9', 'video/mp4']));
  ok('con audio ma nessun tipo con audio: ripiega sul solo video e lo segnala', r3 && r3.audio === false && r3.loose === true && r3.mime === 'video/mp4', r3);
  const r4 = pickRecorderType(false, MR(['video/webm;codecs=vp9,opus', 'video/mp4;codecs=avc1.640028', 'video/mp4']));
  ok('senza audio: il primo tipo solo video (come prima)', r4 && r4.mime === 'video/mp4;codecs=avc1.640028' && r4.audio === false && !r4.loose, r4);
  ok('nessun tipo supportato: null', pickRecorderType(true, MR([])) === null);
  ok('niente MediaRecorder: null', pickRecorderType(true, null) === null);
  ok('i tipi con audio dichiarano tutti un codec audio', REC_TYPES_AUDIO.every((t) => /mp4a|opus/.test(t)));
  const lancia = { isTypeSupported: () => { throw new Error('boom'); } };
  ok('un isTypeSupported che lancia non rompe la scelta', pickRecorderType(true, lancia) === null);
}

// ---- codificatore audio: AAC se c'è, altrimenti Opus
const conSupporto = (cod) => { globalThis.AudioData = class {}; globalThis.AudioEncoder = { isConfigSupported: async (c) => ({ supported: cod.includes(c.codec), config: c }) }; };
{
  conSupporto(['mp4a.40.2', 'opus']); let p = await pickAudio();
  ok('AAC e Opus disponibili: sceglie AAC', p && p.kind === 'aac' && p.cfg.codec === 'mp4a.40.2' && p.sr === 48000 && p.ch === 2, p && p.kind);
  conSupporto(['opus']); p = await pickAudio();
  ok('solo Opus: sceglie Opus', p && p.kind === 'opus', p && p.kind);
  conSupporto([]); p = await pickAudio();
  ok('nessuno: null (il video esce senza audio)', p === null);
  delete globalThis.AudioEncoder; p = await pickAudio();
  ok('niente AudioEncoder: null', p === null);
  globalThis.AudioData = class {}; globalThis.AudioEncoder = { isConfigSupported: async () => { throw new Error('boom'); } }; p = await pickAudio();
  ok('un isConfigSupported che lancia non rompe la scelta', p === null);
}

// ---- preparazione del brano: lunghezza esatta, anticipo scartato, dissolvenze, picco sotto lo zero
const buffer = (sr, secondi, f) => { const n = Math.round(sr * secondi), L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f(i / sr, 0); R[i] = f(i / sr, 1); } return { sampleRate: sr, numberOfChannels: 2, length: n, getChannelData: (c) => (c ? R : L) }; };
{
  const sr = 48000, pre = 5, dur = 7;
  // i primi 5 s sono 0,2 (anticipo), poi 0,5: dopo lo scarto deve restare solo 0,5
  const b = buffer(sr, pre + dur + 3.2, (t) => (t < pre ? 0.2 : 0.5));
  const p = prepare(b, dur, { skip: pre });
  ok('lunghezza esatta dei canali', p.data.length === 2 && p.data[0].length === dur * sr && p.data[1].length === dur * sr, p.data[0].length);
  ok('l’anticipo è scartato (a metà vale 0,5, non 0,2)', Math.abs(p.data[0][3 * sr] - 0.5) < 1e-6, p.data[0][3 * sr]);
  ok('dissolvenza in entrata: parte da zero e sale', p.data[0][0] === 0 && p.data[0][100] > 0 && p.data[0][100] < 0.5 && Math.abs(p.data[0][0.1 * sr] - 0.5) < 1e-6);
  ok('dissolvenza in uscita lunga 1 s: l’ultimo campione è ~0 e a −1 s torna pieno', Math.abs(p.data[0][dur * sr - 1]) < 1e-3 && Math.abs(p.data[0][(dur - 1) * sr - 10] - 0.5) < 0.01, [p.data[0][dur * sr - 1], p.data[0][(dur - 1) * sr - 10]]);
  ok('frequenza di campionamento conservata', p.sr === 48000);
}
{
  const sr = 48000, b = buffer(sr, 4, (t, c) => 1.8 * Math.sin(2 * Math.PI * 440 * t + c));
  const p = prepare(b, 3);
  let m = 0; for (const d of p.data) for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  ok('un brano che satura viene riportato sotto 0,97', m <= 0.9701 && m > 0.9, m);
}
{
  const sr = 48000, mono = { sampleRate: sr, numberOfChannels: 1, length: sr * 2, getChannelData: () => new Float32Array(sr * 2).fill(0.3) };
  const p = prepare(mono, 1.5);
  const m0 = Math.round(0.4 * sr);
  ok('un brano mono diventa stereo (stesso segnale su entrambi)', p.data.length === 2 && p.data[0][m0] === p.data[1][m0] && Math.abs(p.data[0][m0] - 0.3) < 1e-6, [p.data[0][m0], p.data[1][m0]]);
  const corto = buffer(sr, 1, () => 0.4), q = prepare(corto, 2);
  ok('se il brano è più corto della durata, si completa con silenzio', q.data[0].length === 2 * sr && q.data[0][1.5 * sr] === 0 && q.data[1][1.9 * sr] === 0);
  const s = silence(2.5);
  ok('silence(): due canali di zeri della durata giusta', s.data.length === 2 && s.data[0].length === 2.5 * AUDIO_SR && s.data[0].every((x) => x === 0) && s.data[1].every((x) => x === 0));
}

// ---- codifica a blocchi con un codificatore finto
{
  const visti = []; let creati = 0, chiusi = 0, config = null;
  globalThis.AudioData = class { constructor(o) { this.o = o; visti.push(o); } close() { this.closed = true; } };
  globalThis.AudioEncoder = class {
    constructor({ output, error }) { this.output = output; this.error = error; this.encodeQueueSize = 0; creati++; }
    configure(c) { config = c; }
    encode(ad) { this.output({ timestamp: ad.o.timestamp, n: ad.o.numberOfFrames }, { decoderConfig: { codec: config.codec } }); }
    async flush() {} close() { chiusi++; }
  };
  const sr = 48000, n = sr * 3 + 1234, data = [new Float32Array(n).map((_, i) => i % 7), new Float32Array(n).map((_, i) => -(i % 5))];
  const pcm = { sr, ch: 2, data };
  const muxer = { got: [], addAudioChunk(c, m) { this.got.push([c, m]); } };
  const prog = [];
  const pk = { cfg: { codec: 'opus', sampleRate: sr, numberOfChannels: 2 }, kind: 'opus', sr, ch: 2 };
  const num = await encodeAudio(pcm, pk, muxer, { block: 4096, onProgress: (f) => prog.push(f) });
  const totale = visti.reduce((s, o) => s + o.numberOfFrames, 0);
  ok('tutti i campioni passano al codificatore, in blocchi', totale === n && visti.every((o, i) => i === visti.length - 1 || o.numberOfFrames === 4096), { blocchi: visti.length, totale, n });
  ok('i pacchetti arrivano al muxer e il conteggio torna', num === muxer.got.length && num === visti.length, num);
  ok('i tempi (µs) sono continui', visti.every((o, i) => i === 0 ? o.timestamp === 0 : o.timestamp === Math.round(i * 4096 * 1e6 / sr)), visti.slice(0, 3).map((o) => o.timestamp));
  ok('formato planare: canale 0 poi canale 1 nello stesso blocco', visti[0].format === 'f32-planar' && visti[0].data[5] === 5 % 7 && visti[0].data[4096 + 5] === -(5 % 5), [visti[0].data[5], visti[0].data[4096 + 5]]);
  ok('i blocchi si chiudono e il codificatore pure', chiusi === 1 && visti.length > 0 && creati === 1);
  ok('l’avanzamento sale da 0 e resta sotto 1', prog.length > 0 && prog[0] === 0 && prog.every((f) => f >= 0 && f < 1), prog);

  // annullamento a metà
  visti.length = 0; chiusi = 0; let k = 0;
  const num2 = await encodeAudio(pcm, pk, { addAudioChunk() {} }, { block: 4096, cancelled: () => ++k > 10 });
  ok('annullando si ferma subito e chiude il codificatore', visti.length === 10 && chiusi === 1 && num2 === 10, { blocchi: visti.length, chiusi });

  // errore del codificatore: arriva a chi chiama
  globalThis.AudioEncoder = class {
    constructor({ output, error }) { this.error = error; this.encodeQueueSize = 0; } configure() {} encode() { this.error(new Error('encoder rotto')); } async flush() {} close() { chiusi++; }
  };
  let msg = ''; try { await encodeAudio(pcm, pk, { addAudioChunk() {} }, { block: 4096 }); } catch (e) { msg = e.message; }
  ok('un errore del codificatore viene rilanciato (il render lo segnala)', msg === 'encoder rotto', msg);
}

console.log(fail ? `\n${fail} PROVE FALLITE` : '\nTUTTE LE PROVE SUPERATE');
process.exit(fail ? 1 : 0);
