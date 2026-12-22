// Prova delle nebulose in 3D: ogni voce di js/nebulae.js ha oggetto, file, provenienza e crediti; i pesi restano da telefono.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NEB3D, LEVEL } from '../../kosmico/js/nebulae.js';
import { DEEPSKY } from '../../kosmico/js/deepsky.js';
const dir = fileURLToPath(new URL('../../kosmico/assets/neb/', import.meta.url));
let bad = 0, tot = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const webp = (f) => { const b = fs.readFileSync(f); return b.toString('latin1', 12, 16) === 'VP8 ' ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : null; };
const used = new Set();
for (const n of NEB3D) {
  const f = dir + n.id + '.webp', p = dir + n.id + '-foto.webp', N = n.n || 96, cols = n.cols || 10, d = DEEPSKY.find((e) => e.id === n.id);
  ok(d && d.eq && d.dLy > 0, n.id + ': esiste nel catalogo con una posizione');
  const have = fs.existsSync(f) && (!n.photo || fs.existsSync(p)); ok(have, n.id + ': file presenti'); if (!have) continue;
  used.add(n.id + '.webp'); tot += fs.statSync(f).size; if (n.photo) { used.add(n.id + '-foto.webp'); tot += fs.statSync(p).size; }
  const s = webp(f); ok(s && s[0] === N * cols && s[1] === 2 * N * Math.ceil(N / cols), n.id + ': griglia ' + N + '³ nelle misure attese');
  ok(LEVEL[n.level] && n.note.it && n.note.en, n.id + ': provenienza dichiarata (' + n.level + ')');
  ok(!(n.photo || n.level !== 'interp') || (n.src.length && n.src.every((x) => x.credit && /^https:/.test(x.url))), n.id + ': crediti');
  ok(!n.photo || n.src.some((x) => x.lic), n.id + ': licenza della fotografia');
}
ok(fs.readdirSync(dir).every((x) => used.has(x)), 'nessun file orfano in assets/neb');
ok(tot < 4e6, 'peso totale ' + (tot / 1e6).toFixed(2) + ' MB (limite 4)');
console.log(bad ? bad + ' prove fallite' : 'tutto a posto'); process.exit(bad ? 1 : 0);
