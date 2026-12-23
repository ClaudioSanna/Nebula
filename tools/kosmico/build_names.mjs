// Unisce i nomi propri delle stelle (data/stars-names.json, da HYG) con le etimologie scritte a mano (names-ety.mjs)
// e scrive data/names.json, che l'«Atlante dei nomi» legge in app.
//   node tools/kosmico/build_names.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS, ETY } from './names-ety.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const names = JSON.parse(fs.readFileSync(path.join(root, 'kosmico/data/stars-names.json'), 'utf8'));
const ix = (k) => names.cols.indexOf(k);

// le righe scritte a mano
const table = new Map();
for (const line of ETY.trim().split('\n')) {
  const f = line.split('|');
  if (f.length !== 7) throw new Error('riga non valida: ' + line.slice(0, 80));
  const [n, lang, orig, mIt, mEn, nIt, nEn] = f;
  if (!LANGS.some((l) => l[0] === lang)) throw new Error('lingua sconosciuta: ' + lang + ' in ' + n);
  table.set(n, { lang, orig, mIt, mEn, nIt, nEn });
}

const isCatalog = (n) => /^(Ross |Struve |Groombridge |Lacaille |Lalande |Wolf |Kruger |Luyten|Stephenson |VY |UY |EZ |Cygnus |Red Rectangle|Kapteyn|Barnard|Van Maanen|\d+ G\.|p Eridani)/.test(n);
const out = []; const seen = new Set(); const missing = [];
for (const r of names.rows) {
  const n = r[ix('proper')] === 'HDE 226868' ? 'Cygnus X-1' : r[ix('proper')]; if (!n || seen.has(n)) continue;      // nell'atlante questa stella resta sotto il nome per cui la si conosce, quello del buco nero che le sta accanto
  if (/ [AB]$/.test(n) && !table.has(n)) continue;                      // le componenti di un sistema portano il nome della principale
  if (/ B$/.test(n)) continue;
  seen.add(n);
  const mag = r[ix('mag')]; let e = table.get(n);
  if (!e) {
    missing.push(n);
    const lang = isCatalog(n) ? 'as' : /^Al[a-z]/.test(n) || /^(Zub|Ras |Kaus|Dhe)/.test(n) ? 'ar' : mag >= 6.5 ? 'mo' : 'ot';
    e = { lang, orig: '', mIt: '', mEn: '', nIt: '', nEn: '' };
    if (lang === 'ot') { e.nIt = 'Nome tradizionale approvato dall’IAU. La sua origine è incerta, o si è alterata nei secoli: qui non ne invento una.'; e.nEn = 'A traditional name approved by the IAU. Its origin is uncertain, or was altered over the centuries: none is made up here.'; }
    if (lang === 'mo') { e.nIt = 'Nome scelto dal pubblico in un concorso dell’IAU (NameExoWorlds).'; e.nEn = 'A name chosen by the public in an IAU contest (NameExoWorlds).'; }
  }
  out.push([r[ix('i')], n, r[ix('con')], Math.round(mag * 100) / 100, e.lang, e.orig, e.mIt, e.mEn, e.nIt, e.nEn]);
}
out.sort((a, b) => a[3] - b[3]);
const unused = [...table.keys()].filter((k) => !seen.has(k));
fs.writeFileSync(path.join(root, 'kosmico/data/names.json'), JSON.stringify({ langs: LANGS, rows: out }));
const by = {}; for (const r of out) by[r[4]] = (by[r[4]] || 0) + 1;
console.log('nomi:', out.length, 'per lingua:', JSON.stringify(by));
console.log('senza riga scritta a mano:', missing.length);
console.log('righe scritte a mano senza stella:', unused.join(', ') || '—');
