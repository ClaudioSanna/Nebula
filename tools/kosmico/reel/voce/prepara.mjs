#!/usr/bin/env node
// Prepara i testi da dare alla voce per il documentario «Come è nato l'universo»: li legge dal testo approvato (docs/kosmico-documentario.md), un lavoro per capitolo e per ripresa.
// uso: node tools/kosmico/reel/voce/prepara.mjs <cartella>     scrive c2a.json, c2b.json … c7b.json (a e b sono uguali: due riprese dello stesso capitolo) e stampa parole e stima
// poi:  node tools/kosmico/voce/ripresa.mjs --lotto <cartella>/c*.json       (un lotto solo: ogni capitolo è una richiesta, così la voce resta la stessa da cima a fondo)
// `base` è il testo com'è scritto (va in testi.json), `k` la sua chiave, `t` quello che la voce legge: gli anni in lettere e gli accenti sui nomi che altrimenti sbaglia,
// scritti come nelle schede dei film già approvate all'ascolto. Ciò che si è tenuto, ripresa per ripresa, è in capitoli.json.
import fs from 'node:fs'; import { speakable, chiave } from '../../../../kosmico/js/voci.js';
const F = process.argv[2]; if (!F) { console.error('uso: prepara.mjs <cartella>'); process.exit(2); }
const md = fs.readFileSync(new URL('../../../../docs/kosmico-documentario.md', import.meta.url), 'utf8').split('\n---\n')[1];
const capitoli = md.split(/\n## /).slice(1).map((c) => { const [titolo, ...r] = c.split('\n'); return { titolo, par: r.map((x) => x.trim()).filter((x) => x && !/^\*.*\*$/.test(x)) }; }).filter((c) => !/già registrato/.test(c.titolo));
const DETTO = [['nel 1949', 'nel millenovecentoquarantanove'], ['nel 1965', 'nel millenovecentosessantacinque'], ['Dal 1998', 'Dal millenovecentonovantotto'], ['nel 1865', 'nel milleottocentosessantacinque'], ['nel 1925', 'nel millenovecentoventicinque'], ['dal 2024', 'dal duemilaventiquattro'],
  ['Penzias', 'Pènzias'], ['ecpirosi', 'ecpiròsi'], ['aión', 'aiòn'], ['Eraclito', 'Eràclito'], ['Pitagora', 'Pitàgora'], ['Parmenide', 'Parmènide'], ['Leibniz', 'Làibniz'], ['tropé', 'tropè'], ['Anassimandro', 'Anassimàndro']];
const usati = new Set(), testi = {}; let parole = 0, car = 0;
capitoli.forEach((c, i) => {
  const frasi = c.par.map((base) => { let t = speakable(base, 'it'); const k = chiave(t); for (const [da, a] of DETTO) if (t.includes(da)) { t = t.split(da).join(a); usati.add(da); } if (/\d/.test(t)) throw new Error('restano cifre: ' + t); if (testi[k]) throw new Error('chiave doppia: ' + k); testi[k] = base; return { k, t, base }; });
  const n = frasi.reduce((s, f) => s + f.base.split(/\s+/).length, 0), ch = frasi.map((f) => f.t).join('\n\n').length; parole += n; car += ch;
  for (const r of 'ab') fs.writeFileSync(`${F}/c${i + 2}${r}.json`, JSON.stringify([{ frasi, ciak: [] }], null, 1));
  console.log(`c${i + 2}  ${String(frasi.length).padStart(2)} paragrafi  ${String(n).padStart(4)} parole  ${String(ch).padStart(5)} caratteri  · ${c.titolo}`);
});
console.log(`in tutto ${Object.keys(testi).length} paragrafi, ${parole} parole, ${car} caratteri. Il 30 dicembre 2026 una ripresa di tutto è uscita in 14 minuti e mezzo: 22.400 gettoni, 11,1 a parola.`);
console.log('ritocchi non usati: ' + (DETTO.filter(([d]) => !usati.has(d)).map(([d]) => d).join(', ') || 'nessuno'));
