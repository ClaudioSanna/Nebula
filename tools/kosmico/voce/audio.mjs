// Lavorazione dell'audio di Gemini: da WAV a frammento pronto (silenzi di testa e di coda tagliati, volume uniforme, dissolvenze brevissime, MP3).
import { execFileSync } from 'node:child_process';
export const HZ = 24000;
// Gemini risponde con un WAV mono a 16 bit, 24 kHz; dopo il blocco dati dichiarato aggiunge i metadati C2PA («credenziali dei contenuti»):
// NON sono audio. Si legge solo il blocco dati, per la lunghezza dichiarata nell'intestazione.
export function pcmDaWav(buf) {
  if (buf.length < 44 || buf.toString('latin1', 0, 4) !== 'RIFF') throw new Error('la risposta non è un WAV');
  let p = 12, hz = HZ;
  while (p + 8 <= buf.length) {
    const id = buf.toString('latin1', p, p + 4), len = buf.readUInt32LE(p + 4);
    if (id === 'fmt ') { hz = buf.readUInt32LE(p + 12); if (buf.readUInt16LE(p + 10) !== 1 || buf.readUInt16LE(p + 22) !== 16) throw new Error('WAV non mono a 16 bit'); }
    if (id === 'data') { if (hz !== HZ) throw new Error('frequenza inattesa: ' + hz); return buf.subarray(p + 8, Math.min(buf.length, p + 8 + len)); }
    p += 8 + len + (len & 1);
  }
  throw new Error('WAV senza blocco dati');
}
export function wavDaPcm(pcm) { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(HZ, 24); h.writeUInt32LE(HZ * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]); }
// livelli a finestre di 10 ms, in dB
export function livelli(pcm) {
  const s = new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length & ~1))), W = HZ / 100, n = Math.floor(s.length / W), db = new Float32Array(n);
  for (let i = 0; i < n; i++) { let a = 0; for (let j = i * W; j < (i + 1) * W; j++) a += s[j] * s[j]; db[i] = 10 * Math.log10(a / W / 1073741824 + 1e-12); }
  return { s, W, n, db };
}
// Taglia i silenzi ai due capi (lasciando 30 ms prima e 90 ms dopo: le pause tra i frammenti le decide l'app), porta il parlato a un livello
// uniforme (potenza media delle sole finestre attive) senza superare il picco, e dà 6 ms di dissolvenza ai due capi.
// Segnala i silenzi lunghi DENTRO il frammento (≥ 250 ms), che a volte Gemini inserisce dopo una parola breve.
export function pulisci(pcm, { soglia = -46, testa = 3, coda = 9, bersaglio = -16.3, picco = -1.5 } = {}) {
  const { s, W, n, db } = livelli(pcm); let a = 0, b = n - 1; while (a < n && db[a] < soglia) a++; while (b > a && db[b] < soglia) b--;
  if (a >= b) return null;
  const interni = []; let run = 0; for (let i = a; i <= b; i++) { if (db[i] < -42) run++; else { if (run >= 25) interni.push({ da: (i - run) / 100, ms: run * 10 }); run = 0; } }
  const i0 = Math.max(0, a - testa) * W, i1 = Math.min(n, b + 1 + coda) * W, out = s.subarray(i0, i1);
  let p = 0, c = 0; for (let i = a; i <= b; i++) if (db[i] > -40) { p += Math.pow(10, db[i] / 10); c++; }
  const rms = 10 * Math.log10(p / Math.max(1, c)); let g = bersaglio - rms, pk = 0; for (const v of out) pk = Math.max(pk, Math.abs(v)); const pkdb = 20 * Math.log10(pk / 32768 + 1e-9);
  if (pkdb + g > picco) g = picco - pkdb;
  const k = Math.pow(10, g / 20), F = Math.round(HZ * 0.006), res = Buffer.alloc(out.length * 2);
  for (let i = 0; i < out.length; i++) { let v = out[i] * k; if (i < F) v *= i / F; if (out.length - 1 - i < F) v *= (out.length - 1 - i) / F; res.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v))), i * 2); }
  return { pcm: res, ms: Math.round(res.length / 2 / (HZ / 1000)), interni, maxInterno: interni.reduce((m, x) => Math.max(m, x.ms), 0), rms: +rms.toFixed(1), guadagno: +g.toFixed(1) };
}
export const silenzio = (ms) => Buffer.alloc(Math.round(ms * HZ / 1000) * 2);
// MP3 mono a 24 kHz (MPEG-2 layer III): per la voce 64 kbit/s bastano e pesano circa 8 KB al secondo
export const mp3 = (pcm, kbps = 64) => execFileSync('ffmpeg', ['-v', 'error', '-f', 's16le', '-ar', String(HZ), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', kbps + 'k', '-ar', String(HZ), '-ac', '1', '-f', 'mp3', 'pipe:1'], { input: pcm, maxBuffer: 1 << 28 });
