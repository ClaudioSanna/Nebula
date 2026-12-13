#!/usr/bin/env node
// Tira fuori dall'app, in un browser, i testi di tutte le schede scritte a mano — gli stessi pezzi che la voce legge (Rigel.cardNodes) — e li scrive in
// tools/kosmico/voce/schede.json. Serve a genera.mjs per sapere cosa registrare: il disegno della scheda è quello dell'app, non una copia.
//   node tools/kosmico/voce/estrai-schede.mjs          (serve Playwright con Chromium)
// Da rifare quando si cambia il testo di una scheda; poi genera.mjs registra solo ciò che è nuovo e pota.mjs toglie le registrazioni che non servono più.
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(AQUI, '../../../kosmico');
const { chromium } = createRequire(import.meta.url)('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'it-IT', serviceWorkers: 'block' })).newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?nointro&nocoach`, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction('window.__k && window.__k.ready', null, { timeout: 120000 });
const files = fs.readdirSync(path.join(ROOT, 'js/cards')).filter((f) => f.endsWith('.js'));
const res = await page.evaluate(async (files) => {
  const app = window.__app, { composeCard, renderCard } = await import('./js/cards.js'), hand = {};
  for (const f of files) { const m = await import('./js/cards/' + f); Object.assign(hand, m.default || m.CARDS || {}); }
  const schede = [], mancano = [];
  for (const id of Object.keys(hand).sort()) {
    const ent = app.catalog.get(id); if (!ent) { mancano.push(id); continue; }
    const root = renderCard(await composeCard(app, ent, null));
    const n = app.rigel.cardNodes(root).map((x) => [x.sec, x.n.textContent.replace(/\s+/g, ' ').trim()]);
    if (n.length) schede.push({ id, n });
  }
  return { schede, mancano };
}, files);
await browser.close(); server.close();
fs.writeFileSync(path.join(AQUI, 'schede.json'), JSON.stringify({ v: 1, lingua: 'it', schede: res.schede }, null, 0).replace(/\},\{"id"/g, '},\n{"id"') + '\n');
const nodi = res.schede.reduce((s, c) => s + c.n.length, 0);
console.log(`${res.schede.length} schede, ${nodi} pezzi di testo → tools/kosmico/voce/schede.json` + (res.mancano.length ? `; senza voce nel catalogo (saltate): ${res.mancano.join(', ')}` : ''));
