#!/usr/bin/env node
/* Banco di prova di Kosmico: serve la cartella kosmico/, apre la pagina in Chromium (WebGL via SwiftShader),
 * esegue un copione JavaScript opzionale e salva uno o più screenshot.
 *
 * Uso:
 *   node shot.cjs --out /percorso/foto.png [--w 412 --h 915 --dpr 1] [--path "index.html?x=1"]
 *                 [--eval "window.__k.goto('earth', 2e4)"] [--wait 1500] [--shots 3 --every 1200]
 *                 [--ready "window.__k && window.__k.ready"] [--timeout 90000]
 * Le righe di console della pagina (errori, avvisi, log) vengono stampate in uscita.
 */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) {
    const k = a.slice(2);
    const v = process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[++i] : 'true';
    args[k] = v;
  }
}
const W = +(args.w || 412), H = +(args.h || 915), DPR = +(args.dpr || 1);
const OUT = args.out || '/tmp/kosmico-shot.png';
const ROOT = path.resolve(__dirname, '..', '..', 'kosmico');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox'],
  });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, hasTouch: args.touch === 'true', isMobile: args.touch === 'true' });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => { const t = m.type(); if (t !== 'debug') logs.push(`[${t}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${(e.stack || '').split('\n').slice(0, 4).join('\n')}`));
  page.on('response', (r) => { if (r.status() >= 400) logs.push(`[http ${r.status()}] ${r.url()}`); });
  page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure() && r.failure().errorText}`));
  const url = `http://127.0.0.1:${port}/${args.path || 'index.html'}`;
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(args.ready || 'window.__k && window.__k.ready', null, { timeout: +(args.timeout || 90000) });
  } catch (e) {
    logs.push(`[harness] attesa fallita: ${e.message.split('\n')[0]}`);
  }
  if (args.eval) {
    try {
      const r = await page.evaluate(`(async()=>{ ${args.eval} })()`);
      if (r !== undefined) logs.push(`[eval] ${typeof r === 'string' ? r : JSON.stringify(r)}`);
    } catch (e) { logs.push(`[eval-error] ${e.message.split('\n')[0]}`); }
  }
  // serie di passi: --steps file.json  →  [{ "eval": "...", "out": "/percorso/foto.png", "wait": 1200 }, ...]
  if (args.steps) {
    const steps = JSON.parse(fs.readFileSync(args.steps, 'utf8'));
    for (const st of steps) {
      if (st.eval) {
        try { const r = await page.evaluate(`(async()=>{ ${st.eval} })()`); if (r !== undefined) logs.push(`[eval ${st.out ? path.basename(st.out) : ''}] ${typeof r === 'string' ? r : JSON.stringify(r)}`); }
        catch (e) { logs.push(`[eval-error] ${e.message.split('\n')[0]}`); }
      }
      await page.waitForTimeout(st.wait || 800);
      if (st.out) { await page.screenshot({ path: st.out }); logs.push(`[shot] ${st.out}`); }
    }
  }
  const n = args.steps ? 0 : +(args.shots || 1), every = +(args.every || 1000);
  for (let i = 0; i < n; i++) {
    await page.waitForTimeout(+(i === 0 ? (args.wait || 1500) : every));
    const out = n === 1 ? OUT : OUT.replace(/(\.\w+)$/, `-${i + 1}$1`);
    await page.screenshot({ path: out });
    logs.push(`[shot] ${out}`);
  }
  if (args.stats) {
    try { logs.push('[stats] ' + JSON.stringify(await page.evaluate('window.__k && window.__k.stats && window.__k.stats()'))); } catch (e) { /* niente */ }
  }
  console.log(logs.join('\n'));
  await browser.close();
  server.close();
})();
