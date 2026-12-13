// Toglie da kosmico/voce/ le registrazioni che nessun testo dell'app usa più (un testo cambiato o tolto lascia la sua registrazione orfana).
// node tools/kosmico/voce/pota.mjs          → mostra soltanto cosa toglierebbe
// node tools/kosmico/voce/pota.mjs --fai    → toglie i file e le righe dell'indice
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { raccogli, PACCHETTI } from './testi.mjs';

const DEST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../kosmico/voce'), FILE = { 1: 'indice.json', 2: 'indice-schede.json' };
const fai = process.argv.includes('--fai');
const leggi = (p) => { try { return JSON.parse(fs.readFileSync(path.join(DEST, FILE[p]), 'utf8')); } catch (e) { return { v: 1, voce: '', modello: '', clip: { it: {}, en: {} } }; } };
const ixs = { 1: leggi(1), 2: leggi(2) };
const scrivi = (ix, p) => {
  const righe = Object.keys(ix.clip).sort().map((l) => `${JSON.stringify(l)}:{\n${Object.keys(ix.clip[l]).sort().map((k) => `${JSON.stringify(k)}:${ix.clip[l][k]}`).join(',\n')}\n}`);
  fs.writeFileSync(path.join(DEST, FILE[p]), `{"v":${ix.v},"voce":${JSON.stringify(ix.voce)},"modello":${JSON.stringify(ix.modello)},"clip":{\n${righe.join(',\n')}\n}}\n`);
};
let tolti = 0;
for (const lang of ['it', 'en']) {
  const usate = new Set();
  for (const p of Object.keys(PACCHETTI)) for (const it of (await raccogli(lang, +p)).items) usate.add(it.key);
  for (const p of [1, 2]) {
    const c = ixs[p].clip[lang] || {};
    for (const k of Object.keys(c).filter((x) => !usate.has(x))) {
      console.log(`${fai ? 'tolta' : 'si toglierebbe'}: ${lang}/${k}  (${(c[k] / 1000).toFixed(1)} s, indice ${p})`);
      if (fai) { delete c[k]; try { fs.unlinkSync(path.join(DEST, lang, k + '.mp3')); } catch (e) { /* già assente */ } }
      tolti++;
    }
  }
}
if (fai && tolti) for (const p of [1, 2]) scrivi(ixs[p], p);
console.log(tolti ? `${tolti} registrazioni${fai ? ' tolte' : ' orfane (aggiungi --fai per toglierle)'}` : 'nessuna registrazione orfana');
