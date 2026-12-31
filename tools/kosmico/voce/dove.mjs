// Dove cade una frase dentro un pezzo, a stima (in proporzione ai caratteri), con un margine: stampa «chiave:da:a» per riascolta.mjs
// uso: node dove.mjs lavoro.json cartella chiave "inizio della frase" "fine della frase" [margine in secondi]
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const [lav, cart, k, da, a, m = '2.2'] = process.argv.slice(2), f = JSON.parse(fs.readFileSync(lav, 'utf8'))[0].frasi.find((x) => x.k === k);
const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${cart}/${k}.mp3`]).toString(), i = f.t.indexOf(da), j = f.t.indexOf(a, i) + a.length;
if (i < 0 || j < a.length) { console.error('non trovo la frase in ' + k); process.exit(1); }
console.log(`${k}:${Math.max(0, i / f.t.length * dur - +m).toFixed(1)}:${Math.min(dur, j / f.t.length * dur + +m).toFixed(1)}`);
