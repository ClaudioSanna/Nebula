#!/usr/bin/env node
/* Linee sottili (orbite, anelli, costellazioni, griglia della gravità) con lo schermo di un Galaxy S24 FE (384×832, densità 2,8125).
 * La vista gira di un quarto di pixel a fotogramma: una linea disegnata bene cambia pochissimo; i pixel che lampeggiano (più chiari o più scuri sia del
 * fotogramma prima sia di quello dopo) sono tremolio. Stampa quanti sono, per mille pixel di linea.
 * Uso: node tools/kosmico/prova-linee.cjs [--solo nome,nome] [--foto cartella] [--limite 12] [--radice cartella di un'altra versione di kosmico/]   (serve Playwright)
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const ROOT = path.resolve(arg('radice', path.resolve(__dirname, '../../kosmico'))), SOLO = arg('solo', '').split(',').filter(Boolean), FOTO = arg('foto', ''), LIMITE = +arg('limite', 12);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
// nome: [preparazione, cosa si lascia acceso oltre alla scena dei corpi, movimento]
const PROVE = {
  'orbite-sistema': [`k.goto('sun', 1.5e9, 0.6, 0.35)`], 'orbite-taglio': [`k.goto('sun', 4e9, 0.6, 0.04)`], 'orbita-terra': [`k.sunSide('earth', 60000, 0.6, 0.3)`], 'orbite-terra-lontana': [`k.goto('earth', 3e6, 0.6, 0.15)`],
  'orbite-giove': [`k.goto('jupiter', 5e6, 0.6, 0.12)`], 'anelli-saturno': [`k.sunSide('saturn', 500000, 0.7, 0.25)`], 'anelli-radenti': [`k.sunSide('saturn', 700000, 0.7, 0.05)`], 'anelli-lontani': [`k.sunSide('saturn', 2500000, 0.7, 0.2)`],
  'costellazioni': [`k.goto('earth', 400000, 0.6, 0.3); k.layers({ constellations: true, orbits: false })`, 'linee'], 'gravita': [`k.goto('sun', 1.5e9, 0.6, 0.5); k.layers({ gravity: true })`, '', 'piano'],
  // da vicino, con il corpo scelto come quando lo si tocca: qui la sua orbita passa accanto alla telecamera
  ...Object.fromEntries(['earth', 'moon', 'mars', 'jupiter', 'io', 'iss', 'halley', 'pluto', 'phobos'].map((id) => ['vicino-' + id, [`const t = k.app.find('${id}'); k.app.orbitIds.clear(); k.app.orbitIds.add('${id}'); k.sunSide('${id}', k.app.nav.minDistOf(t) * 3.2, 0.6, 0.25)`]])),
  'orbite-tempo': [`k.goto('earth', 3e6, 0.6, 0.3); k.setSpeed(3600)`, '', 'fermo'],
};
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, locale: 'it-IT' });
  page.on('pageerror', (e) => console.log('ERRORE', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 500)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await page.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 });
  let bad = 0;
  for (const [nome, [prep, acceso, moto]] of Object.entries(PROVE)) {
    if (SOLO.length && !SOLO.includes(nome)) continue;
    const r = await page.evaluate(async ({ prep, acceso, moto, foto }) => {
      const k = window.__k, app = k.app; k.pause(true); app.nav.cancelFlight(); k.setSpeed(1e-6); app.orbitIds.clear(); k.layers({ constellations: false, orbits: true, gravity: false, belts: false, markers: false });
      app.bloomWas ??= app.R.bloom.enabled; app.R.bloom.enabled = false;
      const A = app.R.sceneA.children; A.forEach((o) => { o.layers.mask = 0; }); if (acceso === 'linee') app.constellations.lines.layers.mask = 1;
      const P = new Function('k', prep); P(k); for (let i = 0; i < 50; i++) { if (i === 40) P(k); app.nav.userActive = true; if (i % 10 === 9) app.step(1 / 60); else { app.gravity.step(1 / 20); } await new Promise((y) => setTimeout(y, i < 40 ? 25 : 0)); }
      const src = document.getElementById('c'), W = src.width, H = src.height, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d', { willReadFrequently: true });
      const q = []; let tot = 0, ink = 0, forti = 0; const heat = new Float32Array(W * H), N = 12;
      for (let i = 0; i < N; i++) {
        const v = moto === 'fermo' ? 0 : moto === 'piano' ? 0.25 : 1; app.nav.yaw += 0.00025 * v; app.nav.pitch += 0.00009 * v; app.step(1 / 60); g.drawImage(src, 0, 0);
        const d = g.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H); for (let j = 0; j < a.length; j++) a[j] = d[j * 4 + 1]; q.push(a); if (q.length > 3) q.shift(); if (q.length < 3) continue;
        const [x, y, z] = q; for (let j = 0; j < a.length; j++) { if (y[j] > 24) ink++; const u = y[j] - x[j], v = y[j] - z[j]; if (u * v > 0) { const m = Math.min(Math.abs(u), Math.abs(v)); if (m > 6) { tot++; heat[j] += m; if (m > 25) forti++; } } }
      }
      let img; if (foto) { const im = g.getImageData(0, 0, W, H); for (let j = 0; j < W * H; j++) if (heat[j]) { im.data[j * 4] = 255; im.data[j * 4 + 1] = im.data[j * 4 + 2] = 0; } const f0 = cv.toDataURL('image/png'); g.putImageData(im, 0, 0); img = [f0, cv.toDataURL('image/png')]; }
      app.nav.userActive = false; A.forEach((o) => { o.layers.mask = 1; });
      return { tremolio: +(1000 * tot / Math.max(ink, 1)).toFixed(1), forti: +(1000 * forti / Math.max(ink, 1)).toFixed(1), pixel: Math.round(ink / (N - 2)), img, pix: app.R.pix };
    }, { prep, acceso, moto, foto: !!FOTO });
    if (r.img) { fs.mkdirSync(FOTO, { recursive: true }); r.img.forEach((s, i) => fs.writeFileSync(path.join(FOTO, nome + (i ? '-tremolio' : '') + '.png'), Buffer.from(s.split(',')[1], 'base64'))); delete r.img; }
    const ko = r.tremolio > LIMITE; if (ko) bad++; console.log((ko ? 'FAIL ' : 'ok   ') + nome.padEnd(22), JSON.stringify(r));
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
