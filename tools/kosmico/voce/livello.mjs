// Alza (o abbassa) di un tanto fisso tutte le registrazioni di kosmico/voce/, con un limitatore che tiene i picchi sotto −1,5 dBFS.
// Serve se il livello scelto in audio.mjs cambia dopo che le registrazioni esistono già: si evita di rifarle con Gemini (costa e le rifà diverse).
// Ogni passaggio decodifica e ricodifica l'MP3 (qui a 64 kbps come le prime volte): non ripeterlo più del necessario.
// Si scartano i primi 1105 campioni: sono il ritardo del codificatore, che altrimenti si sommerebbe a ogni passaggio.
// node tools/kosmico/voce/livello.mjs --db 3.7 [--kbps 64] [--dest cartella]     (senza --dest riscrive i file al loro posto)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { HZ, mp3 } from './audio.mjs';

const DEST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../kosmico/voce'), IDX = path.join(DEST, 'indice.json');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const db = +arg('db', NaN), kbps = +arg('kbps', 64), fuori = arg('dest', null);
if (!Number.isFinite(db)) { console.error('serve --db <decibel>, per esempio --db 3.7'); process.exit(1); }
const ix = JSON.parse(fs.readFileSync(IDX, 'utf8'));
let n = 0, ritoccate = 0;
for (const lang of Object.keys(ix.clip)) {
  const cart = fuori ? path.join(fuori, lang) : path.join(DEST, lang);
  if (fuori) fs.mkdirSync(cart, { recursive: true });
  for (const k of Object.keys(ix.clip[lang])) {
    const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(DEST, lang, k + '.mp3'), '-af', `atrim=start_sample=1105,volume=${db}dB,alimiter=limit=0.84:attack=3:release=40:level=disabled`, '-f', 's16le', '-ar', String(HZ), '-ac', '1', 'pipe:1'], { maxBuffer: 1 << 28 });
    fs.writeFileSync(path.join(cart, k + '.mp3'), mp3(pcm, kbps));
    ix.clip[lang][k] = Math.round(pcm.length / 2 / HZ * 1000); n++;
  }
}
if (!fuori) {
  const righe = Object.keys(ix.clip).sort().map((l) => `${JSON.stringify(l)}:{\n${Object.keys(ix.clip[l]).sort().map((k) => `${JSON.stringify(k)}:${ix.clip[l][k]}`).join(',\n')}\n}`);
  fs.writeFileSync(IDX, `{"v":${ix.v},"voce":${JSON.stringify(ix.voce)},"modello":${JSON.stringify(ix.modello)},"clip":{\n${righe.join(',\n')}\n}}\n`);
}
console.log(`${n} registrazioni ${fuori ? 'scritte in ' + fuori : 'riscritte'} (${db > 0 ? '+' : ''}${db} dB)`);
