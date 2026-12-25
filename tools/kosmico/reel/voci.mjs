// Che cosa ha già registrato Rigel. Uso: node tools/kosmico/reel/voci.mjs <parole da cercare> [--gruppo schede] [--max 40]
// Una riga per frase: chiave (quella da mettere in `voci` dentro reel.mjs), secondi, gruppo, da dove viene, testo.
// In un reel conviene restare nello stesso gruppo: le riprese diverse hanno un timbro un poco diverso.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { raccogli } from '../voce/testi.mjs';
const V = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../kosmico/voce'), A = process.argv.slice(2), opz = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A.splice(i, 2)[1]; }, gruppo = opz('gruppo'), max = +opz('max', 40);
const liscio = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' '), cerca = A.map(liscio), idx = {};
for (const n of ['indice.json', 'indice-schede.json']) Object.assign(idx, JSON.parse(fs.readFileSync(path.join(V, n))).clip.it);
const L = (await raccogli('it', 'tutti')).items.filter((x) => idx[x.key] && (!gruppo || x.gruppo === gruppo) && cerca.every((c) => liscio(x.base).includes(c)));
for (const x of L.slice(0, max)) console.log([x.key.padEnd(12), (idx[x.key] / 1000).toFixed(1).padStart(5) + ' s', x.gruppo, x.fonti.join(' '), x.base].join('  '));
console.log(`${L.length} frasi${L.length > max ? `, qui le prime ${max}` : ''}${cerca.length ? '' : ` (gruppi: ${[...new Set(L.map((x) => x.gruppo))].join(', ')})`}`);
