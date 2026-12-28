// Che cosa ha già registrato Rigel. Uso: node tools/kosmico/reel/voci.mjs <parole da cercare, o una chiave> [--gruppo schede] [--max 40]
// Una riga per frase: chiave (quella da mettere in `voci` dentro reel.mjs), secondi, gruppo, da dove viene, testo.
// In un reel conviene restare nello stesso gruppo: le riprese diverse hanno un timbro un poco diverso.
// --giro: solo le frasi che si possono tagliare a metà per un video che ricomincia da solo (giri.mjs), con la pausa in cui tagliare. Il video parte da ciò che sta dopo la barra e finisce con ciò che sta prima. Con una chiave si vedono tutti i tagli possibili di quella registrazione
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { raccogli } from '../voce/testi.mjs';
const giro = process.argv.includes('--giro'); if (giro) process.argv.splice(process.argv.indexOf('--giro'), 1);
const V = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../kosmico/voce'), A = process.argv.slice(2), opz = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A.splice(i, 2)[1]; }, gruppo = opz('gruppo'), max = +opz('max', 40);
const liscio = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' '), cerca = A.map(liscio), idx = {};
for (const n of ['indice.json', 'indice-schede.json']) Object.assign(idx, JSON.parse(fs.readFileSync(path.join(V, n))).clip.it);
const L = (await raccogli('it', 'tutti')).items.filter((x) => idx[x.key] && (!gruppo || x.gruppo === gruppo) && cerca.every((c) => liscio(x.base).includes(c) || x.key === c));
if (giro) {
  // i tempi delle parole li calcola testi.mjs, che è scritto per la pagina: qui gli si toglie solo il marchio
  const { parole, unisci } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(fs.readFileSync(new URL('./testi.mjs', import.meta.url), 'utf8').replace(/^import .*$/m, "const LOGO_SVG = '';"))), SR = 24000;
  const INIZI = /^(e|se|quando|mentre|visto|vista|dal|dalla|dalle|da|nel|nella|nelle|nei|negli|in|ai|al|alla|alle|fra|tra|sotto|sopra|dentro|dietro|oltre|per|lontano|laggiù|lassù|qui|ogni)$/i; let n = 0;
  for (const x of L) {
    const T = unisci(x.base).trim().split(/\s+/), tagli = []; for (let i = 0, da = 0; i < T.length; i++) if (/[.!?…]$/.test(T[i]) || i === T.length - 1) { const C = T.map((p, j) => j).filter((j) => j >= da + 2 && j <= da + 14 && i - j >= 3 && /[,:]$/.test(T[j])); if ((A.includes(x.key) || INIZI.test(T[da])) && C.length) tagli.push([da, C, i]); da = i + 1; }
    if (!tagli.length) continue; if (n >= max) { console.log('… e altre: --max per vederne di più'); break; } const r = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(V, 'it', x.key + '.mp3'), '-f', 'f32le', '-ac', '1', '-ar', SR, '-'].map(String), { maxBuffer: 1 << 28 }).stdout, P = parole(x.base, new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length - r.length % 4)), SR).parole;
    for (const [da, C, z] of tagli) { const c = C.sort((a, b) => P[b + 1].t0 - P[b].t1 - P[a + 1].t0 + P[a].t1)[0], [t0, t1] = [P[c].t1, P[c + 1].t0]; if (t1 - t0 < 0.15) continue; n++; console.log(`${x.key.padEnd(12)} ${(idx[x.key] / 1000).toFixed(1).padStart(5)} s  ${x.gruppo}  ${x.fonti[0]}  taglio a ${((t0 + t1) / 2).toFixed(2)} s, pausa ${(t1 - t0).toFixed(2)}  ${T.slice(da, c + 1).join(' ')} / ${T.slice(c + 1, z + 1).join(' ')}`); }
  }
  console.log(`${n} frasi da poter richiudere`); process.exit(0);
}
for (const x of L.slice(0, max)) console.log([x.key.padEnd(12), (idx[x.key] / 1000).toFixed(1).padStart(5) + ' s', x.gruppo, x.fonti.join(' '), x.base].join('  '));
console.log(`${L.length} frasi${L.length > max ? `, qui le prime ${max}` : ''}${cerca.length ? '' : ` (gruppi: ${[...new Set(L.map((x) => x.gruppo))].join(', ')})`}`);
