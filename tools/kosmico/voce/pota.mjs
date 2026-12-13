// Toglie da kosmico/voce/ le registrazioni che nessun testo dell'app usa più (un testo cambiato o tolto lascia la sua registrazione orfana).
// node tools/kosmico/voce/pota.mjs          → mostra soltanto cosa toglierebbe
// node tools/kosmico/voce/pota.mjs --fai    → toglie i file e le righe dell'indice
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { raccogli, PACCHETTI } from './testi.mjs';

const DEST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../kosmico/voce'), IDX = path.join(DEST, 'indice.json');
const fai = process.argv.includes('--fai');
const ix = JSON.parse(fs.readFileSync(IDX, 'utf8'));
let tolti = 0;
for (const lang of Object.keys(ix.clip)) {
  const usate = new Set();
  for (const p of Object.keys(PACCHETTI)) for (const it of (await raccogli(lang, +p)).items) usate.add(it.key);
  const orfane = Object.keys(ix.clip[lang]).filter((k) => !usate.has(k));
  for (const k of orfane) {
    console.log(`${fai ? 'tolta' : 'si toglierebbe'}: ${lang}/${k}  (${(ix.clip[lang][k] / 1000).toFixed(1)} s)`);
    if (fai) { delete ix.clip[lang][k]; try { fs.unlinkSync(path.join(DEST, lang, k + '.mp3')); } catch (e) { /* già assente */ } }
    tolti++;
  }
}
if (fai && tolti) {
  const righe = Object.keys(ix.clip).sort().map((l) => `${JSON.stringify(l)}:{\n${Object.keys(ix.clip[l]).sort().map((k) => `${JSON.stringify(k)}:${ix.clip[l][k]}`).join(',\n')}\n}`);
  fs.writeFileSync(IDX, `{"v":${ix.v},"voce":${JSON.stringify(ix.voce)},"modello":${JSON.stringify(ix.modello)},"clip":{\n${righe.join(',\n')}\n}}\n`);
}
console.log(tolti ? `${tolti} registrazioni${fai ? ' tolte' : ' orfane (aggiungi --fai per toglierle)'}` : 'nessuna registrazione orfana');
