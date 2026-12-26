#!/usr/bin/env node
// Genera l'icona di Kosmico (la K di Inter dentro un anello) a partire da parametri.json.
//
//   node genera.mjs --versione piatta --out ../../../kosmico/assets --png
//   node genera.mjs --versione sfumata --prefisso icona-sfumata --out /tmp/sfumata --png
//
// Opzioni:
//   --versione piatta|sfumata   piatta = un solo colore (icona attuale); sfumata = gradienti radiali (archiviata)   [piatta]
//   --out CARTELLA              dove scrivere i file                                                                [./icona-generata]
//   --prefisso NOME             prefisso dei file: NOME.svg, NOME-192.png, NOME-512.png, NOME-maskable-512.png     [icon]
//   --png                       scrive anche i PNG (serve Playwright con Chromium)
//   --logo                      scrive anche logo.svg: la stessa figura in tinta unita per LOGO_SVG di kosmico/js/icons.js
//   --parametri FILE            file dei parametri                                                                  [parametri.json]
//   --centra                    ricalcola xs dalla centratura ottica (mediaFinale) e lo stampa, senza scrivere altro
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { loadK, build, metrics, solveXs, svg, logoSvg } from './k-inter.mjs';

// ---- argomenti -----------------------------------------------------------
const arg = process.argv.slice(2), opt = { versione: 'piatta', out: './icona-generata', prefisso: 'icon', parametri: new URL('./parametri.json', import.meta.url).pathname };
for (let i = 0; i < arg.length; i++) {
  const a = arg[i];
  if (['--png', '--logo', '--centra'].includes(a)) opt[a.slice(2)] = true;
  else if (['--versione', '--out', '--prefisso', '--parametri'].includes(a)) opt[a.slice(2)] = arg[++i];
  else { console.error(`Opzione sconosciuta: ${a}\nVedi l'intestazione di genera.mjs.`); process.exit(1); }
}
if (!['piatta', 'sfumata'].includes(opt.versione)) { console.error('--versione deve essere «piatta» o «sfumata».'); process.exit(1); }

const P = JSON.parse(fs.readFileSync(opt.parametri, 'utf8')), G = loadK(P.peso);
const { anello: rw, anelloLogo } = P, flat = opt.versione === 'piatta';

// ---- centratura ottica ---------------------------------------------------
if (opt.centra) {
  const xs = solveXs(P, G, P.mediaFinale);
  const m = metrics({ ...P, xs }, G);
  console.log(`xs = ${xs}   (in parametri.json: ${P.xs})`);
  console.log(`K da ${(m.x0 * P.c).toFixed(0)} a ${(m.x1 * P.c).toFixed(0)} px · media rettangolo/baricentro ${(m.mean * P.c).toFixed(1)} px`);
  process.exit(0);
}

// ---- SVG ------------------------------------------------------------------
fs.mkdirSync(opt.out, { recursive: true });
const dest = (nome) => path.join(opt.out, nome);
const sq = svg(P, G, { bg: 'sq', anello: rw, flat }), mask = svg(P, G, { bg: 'sq', scale: 0.73, anello: rw, flat });
fs.writeFileSync(dest(`${opt.prefisso}.svg`), svg(P, G, { bg: 'rx', anello: rw, flat }) + '\n');
console.log(`scritto ${opt.prefisso}.svg`);

// ---- PNG (Chromium via Playwright) ---------------------------------------
if (opt.png) {
  const { chromium } = createRequire(import.meta.url)('playwright');   // Playwright è globale: serve NODE_PATH
  const browser = await chromium.launch();
  for (const [s, nome, n] of [[sq, `${opt.prefisso}-512.png`, 512], [sq, `${opt.prefisso}-192.png`, 192], [mask, `${opt.prefisso}-maskable-512.png`, 512]]) {
    const page = await browser.newPage({ viewport: { width: n, height: n }, deviceScaleFactor: 1 });
    await page.setContent(`<body style="margin:0;background:#06070b">${s.replace('<svg ', `<svg width="${n}" height="${n}" `)}</body>`);
    await page.screenshot({ path: dest(nome) });
    await page.close();
    console.log(`scritto ${nome}`);
  }
  await browser.close();
}

// ---- logo ------------------------------------------------------------------
if (opt.logo) { fs.writeFileSync(dest('logo.svg'), logoSvg(P, G, anelloLogo) + '\n'); console.log('scritto logo.svg'); }

// ---- misure ----------------------------------------------------------------
const b = build(P, G), m = metrics(P, G);
console.log(`gambo ${(b.s * P.c).toFixed(1)} px · K da ${(m.x0 * P.c).toFixed(0)} a ${(m.x1 * P.c).toFixed(0)} px · media rettangolo/baricentro ${(m.mean * P.c).toFixed(1)} px`);
