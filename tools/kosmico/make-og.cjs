#!/usr/bin/env node
/* Le prime anteprime del link di Kosmico (Open Graph e Twitter card): immagini JPEG di 1200×630 px, disegnate dall'app stessa con il suo carattere (Manrope)
 * e il suo logo (LOGO_SVG di js/icons.js), così restano uguali al marchio.
 * Dal 26 dicembre 2026 quella in uso è kosmico/assets/og-orizzonte.jpg, che si rifà con gli script di tools/kosmico/fissati. Queste due restano per tornare indietro
 * e per chi ha ancora in memoria il vecchio indirizzo.
 *
 *   node tools/kosmico/make-og.cjs                        entrambe le varianti
 *   node tools/kosmico/make-og.cjs --variante minimale    solo logo e claim su fondo scuro      → kosmico/assets/og.jpg
 *   node tools/kosmico/make-og.cjs --variante cielo       logo e claim sopra una vista del cielo → kosmico/assets/og-cielo.jpg
 *
 * Opzioni: --claim "testo"   --scena "sun,7e9,0.5,0.5" (corpo, distanza in km, angoli: solo per «cielo")   --qualita 86   --out cartella
 * Serve Playwright con Chromium (NODE_PATH ai moduli globali). La variante «cielo» usa il motore 3D con il Chromium software: ci vuole un minuto.
 * Quale delle due finisce nell'anteprima lo decide <meta property="og:image"> in kosmico/index.html.
 */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith('--')) continue;
  const n = process.argv[i + 1];
  if (n && !n.startsWith('--')) { args[a.slice(2)] = n; i++; } else args[a.slice(2)] = 'true';
}
const ROOT = path.resolve(__dirname, '..', '..', 'kosmico');
const OUT = args.out ? path.resolve(args.out) : path.join(ROOT, 'assets');
// il claim scelto da chi ha creato Kosmico: richiama «M’illumino / d’immenso» di Ungaretti. L’accento sulla «ù» ne fa l’imperativo («illùminati», come «m’illùmino»)
// e lo distingue dagli Illuminati della società segreta (idee scartate: «Accendi le stelle», «Esplora l’immenso»)
const CLAIM = args.claim || 'Illùminati d’immenso';
const QUALITA = +(args.qualita || 86);
const SCENA = (args.scena || 'sun,7e9,0.5,0.5').split(',').map((x, i) => (i === 0 ? x : Number(x)));
const FILE = { minimale: 'og.jpg', cielo: 'og-cielo.jpg' };
const scelte = args.variante && args.variante !== 'tutte' ? [args.variante] : Object.keys(FILE);
for (const v of scelte) if (!FILE[v]) { console.error(`variante sconosciuta: ${v} (minimale, cielo, tutte)`); process.exit(1); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
// pagina vuota che carica solo il foglio di stile dell'app (cioè i suoi caratteri e i suoi colori): serve alla variante senza cielo
const GUSCIO = '<!doctype html><html lang="it" data-identity="A"><head><meta charset="utf-8"><link rel="stylesheet" href="css/kosmico.css"><style>html,body{margin:0;background:#06070b}</style></head><body></body></html>';
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/__og.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(GUSCIO); return; }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});

// gira dentro la pagina: costruisce logo, nome, filetto e claim
async function montaOverlay({ claim, variante }) {
  const { LOGO_SVG } = await import('./js/icons.js');
  const st = document.createElement('style');
  st.textContent = `
    #og { position: fixed; left: 0; top: 0; width: 1200px; height: 630px; z-index: 99999; overflow: hidden; color: #eef0f6; font-family: 'Manrope', 'Inter', system-ui, sans-serif; }
    #og.minimale { background: radial-gradient(ellipse 60% 86% at 50% 38%, #172040 0%, #0c1020 48%, #06070b 100%); }
    /* grana finissima: evita le bande nei gradienti scuri quando l'immagine diventa JPEG */
    #og.minimale::after { content: ''; position: absolute; inset: 0; opacity: .55; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); }
    /* sul cielo il marchio sta in basso, in una riga sola, così il Sistema Solare in mezzo resta libero */
    #og.cielo { background: linear-gradient(to bottom, rgba(6,7,11,0) 0%, rgba(6,7,11,0) 50%, rgba(6,7,11,.62) 68%, rgba(6,7,11,.92) 100%); }
    #og .col { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    #og .logo { width: 176px; height: 176px; color: #eef0f6; } #og .logo svg { width: 100%; height: 100%; display: block; }
    #og .name { margin-top: 26px; font-weight: 650; font-size: 104px; line-height: 1; letter-spacing: .005em; }
    #og .bar { width: 68px; height: 4px; border-radius: 2px; background: #e8c46a; margin: 34px 0 28px; }
    #og .claim { font-weight: 500; font-size: 58px; line-height: 1.15; color: #c4c9db; letter-spacing: .02em; }
    #og.cielo .col { display: grid; grid-template-columns: auto auto; justify-content: center; align-content: end; align-items: center; column-gap: 18px; padding-bottom: 42px; }
    #og.cielo .logo { width: 92px; height: 92px; } #og.cielo .name { margin-top: 0; font-size: 80px; } #og.cielo .bar { display: none; }
    #og.cielo .claim { grid-column: 1 / -1; margin-top: 12px; font-size: 42px; color: #e3e6f0; text-shadow: 0 2px 16px rgba(0, 0, 0, .7); }`;
  document.head.append(st);
  const og = document.createElement('div');
  og.id = 'og'; og.className = variante;
  og.innerHTML = `<div class="col"><div class="logo">${LOGO_SVG}</div><div class="name">Kosmico</div><div class="bar"></div><div class="claim"></div></div>`;
  og.querySelector('.claim').textContent = claim;
  document.body.append(og);
  const prova = 'Kosmico ' + claim;
  await Promise.all([document.fonts.load('650 104px Manrope', prova), document.fonts.load('500 58px Manrope', prova)]);
  await document.fonts.ready;
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, locale: 'it-IT', serviceWorkers: 'block' });
  try {
    fs.mkdirSync(OUT, { recursive: true });
    for (const v of scelte) {
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.error('[errore nella pagina]', e.message));
      if (v === 'minimale') await page.goto(base + '__og.html', { waitUntil: 'load' });
      else {
        await page.goto(base + 'index.html?nointro&nocoach', { waitUntil: 'load', timeout: 60000 });
        await page.waitForFunction('window.__k && window.__k.ready', null, { timeout: 120000 });
        await page.evaluate((s) => { document.getElementById('hud').hidden = true; const l = document.getElementById('labels'); if (l) l.style.display = 'none'; window.__k.goto(s[0], s[1], s[2], s[3]); }, SCENA);
        for (let i = 0; i < 6; i++) { await page.evaluate(() => window.__k.renderNow(6)); await page.waitForTimeout(350); }
        await page.waitForTimeout(1800); await page.evaluate(() => window.__k.renderNow(6));
      }
      await page.evaluate(montaOverlay, { claim: CLAIM, variante: v });
      await page.waitForTimeout(400);
      if (args.debug) console.log('caratteri caricati:', await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight)));
      const buf = await page.screenshot({ type: 'jpeg', quality: QUALITA });
      const dest = path.join(OUT, FILE[v]);
      fs.writeFileSync(dest, buf);
      console.log(`${v}: ${path.relative(process.cwd(), dest)} (${(buf.length / 1024).toFixed(0)} KB)`);
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
