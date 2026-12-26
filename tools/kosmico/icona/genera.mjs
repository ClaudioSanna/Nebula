#!/usr/bin/env node
// Genera il pittogramma di Kosmico (la K della scritta, appoggiata sulla sfera di cui il cerchio è il contorno) a partire da parametri.json.
//
//   node genera.mjs --app                riscrive i quattro file dell'icona in kosmico/assets e LOGO_SVG in kosmico/js/icons.js
//   node genera.mjs --out CARTELLA       gli stessi file altrove, più logo.svg, pittogramma.svg (fondo trasparente) e profilo-1080.png (foto dei canali)
//   node genera.mjs --calcola            ricalcola x, gambo e braccia (centratura ottica e proporzioni della scritta) e li scrive in parametri.json
//
// Altre opzioni: --parametri FILE   e, per provare senza toccare il file, --prova '{"sfera":210}' (x, gambo e braccia si ricalcolano da soli)
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { icona, logo, misure, calcola } from './lettera.mjs';

const qui = path.dirname(new URL(import.meta.url).pathname), app = path.join(qui, '../../../kosmico'), opt = { parametri: path.join(qui, 'parametri.json') }, arg = process.argv.slice(2);
for (let i = 0; i < arg.length; i++) {
  if (['--app', '--calcola'].includes(arg[i])) opt[arg[i].slice(2)] = true;
  else if (['--out', '--parametri', '--prova'].includes(arg[i])) opt[arg[i].slice(2)] = arg[++i];
  else { console.error(`Opzione sconosciuta: ${arg[i]}\nVedi l'intestazione di genera.mjs.`); process.exit(1); }
}
let P = { ...JSON.parse(fs.readFileSync(opt.parametri, 'utf8')), ...JSON.parse(opt.prova || '{}') };
if (opt.prova || opt.calcola) P = calcola(P);
if (opt.calcola) fs.writeFileSync(opt.parametri, JSON.stringify(P, null, 2) + '\n');

// Un disegno SVG diventa PNG con Chromium (Playwright è globale: serve NODE_PATH)
async function png(lista) {
  const { chromium } = createRequire(import.meta.url)('playwright'), browser = await chromium.launch();
  for (const [svg, file, n] of lista) {
    const page = await browser.newPage({ viewport: { width: n, height: n }, deviceScaleFactor: 1 });
    await page.setContent(`<body style="margin:0;background:#06070b">${svg.replace('<svg ', `<svg width="${n}" height="${n}" style="display:block" `)}</body>`);
    await page.screenshot({ path: file }); await page.close(); console.log('scritto', path.basename(file));
  }
  await browser.close();
}
const scrivi = (file, testo) => { fs.writeFileSync(file, testo + '\n'); console.log('scritto', path.basename(file)); };
async function scriviIcona(dir) {
  fs.mkdirSync(dir, { recursive: true }); const f = (n) => path.join(dir, n), sq = icona(P, { fondo: 'sq' });
  scrivi(f('icon.svg'), icona(P)); await png([[sq, f('icon-512.png'), 512], [sq, f('icon-192.png'), 192], [icona(P, { fondo: 'sq', scala: 0.73 }), f('icon-maskable-512.png'), 512], ...(opt.app ? [] : [[icona(P, { fondo: 'sq', scala: 1.15 }), f('profilo-1080.png'), 1080]])]);
}
if (opt.app) {
  await scriviIcona(path.join(app, 'assets'));
  const js = path.join(app, 'js/icons.js'), s = fs.readFileSync(js, 'utf8'), n = s.replace(/(LOGO_SVG\s*=\s*`)[^`]*(`)/, (_, a, b) => a + logo(P) + b); if (!n.includes(logo(P))) throw new Error('LOGO_SVG non trovato in icons.js'); fs.writeFileSync(js, n); console.log('aggiornato LOGO_SVG in js/icons.js');
} else if (opt.out) { await scriviIcona(opt.out); scrivi(path.join(opt.out, 'logo.svg'), logo(P)); scrivi(path.join(opt.out, 'pittogramma.svg'), icona(P, { fondo: null })); }

const m = misure(P), pc = (v) => (100 * v / m.altezza).toFixed(1); console.log(`K alta ${m.altezza.toFixed(1)} px, da ${m.x0.toFixed(1)} a ${m.x1.toFixed(1)} dal centro · gambo ${m.gambo.toFixed(1)} px (${pc(m.gambo)} %) · braccia ${m.braccia.toFixed(1)} px (${pc(m.braccia)} %) · cerchio ${P.anello} px, a ${P.raggio - P.anello - P.taglio} dalle punte · centratura ${m.centro.toFixed(1)} px (voluta ${P.centratura})`);
