#!/usr/bin/env node
// Riascolta solo un punto di un pezzo, più volte. Serve quando `ripresa.mjs --controlla` segna una parola e non si sa se ha sbagliato la voce o il trascrittore.
// uso: node tools/kosmico/voce/riascolta.mjs <cartella degli MP3> <chiave>:<da>:<a> [<chiave>:<da>:<a> …] [--volte 5] [--chiedi "domanda"]
//   da, a = secondi dentro il pezzo. Senza --chiedi trascrive quel punto; con --chiedi risponde alla domanda.
//   Anni e numeri si chiedono in cifre («Viene detto un anno. Quale? Rispondi solo con l'anno in cifre»): a domanda libera il trascrittore scrive
//   «milleottocento» per «millenovecento» due volte su cinque, in cifre non sbaglia.
//   Nella domanda non si propone la parola giusta fra più scelte: la sceglie sempre, anche quando da solo sente altro.
//   Ogni ascolto è una richiesta a Gemini: pochi secondi di audio, frazioni di centesimo.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { ascoltaMp3 } from './gemini.mjs';
const A = process.argv.slice(2), dopo = (n, d) => (A.includes(n) ? A[A.indexOf(n) + 1] : d), cart = A[0], volte = +dopo('--volte', 3), chiedi = dopo('--chiedi', null);
const punti = A.slice(1).filter((x) => /^[a-z0-9]+:[\d.]+:[\d.]+$/.test(x));
if (!cart || !punti.length) { console.error('uso: riascolta.mjs <cartella> <chiave>:<da>:<a> … [--volte 5] [--chiedi "domanda"]'); process.exit(2); }
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'riascolta-')), 'punto.mp3');
for (const p of punti) {
  const [k, da, a] = p.split(':');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', da, '-to', a, '-i', path.join(cart, k + '.mp3'), '-c:a', 'libmp3lame', '-b:a', '96k', tmp]);
  const R = await Promise.all(Array.from({ length: volte }, () => ascoltaMp3(fs.readFileSync(tmp), chiedi ? { istruzioni: chiedi } : undefined)));
  console.log(`${k} ${da}–${a} s`);
  for (const r of R) console.log('   ', r.testo ? r.testo.replace(/\s+/g, ' ') : 'nessuna risposta: ' + r.err);
}
fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
