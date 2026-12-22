#!/usr/bin/env node
/* Caccia agli sfarfallii: percorre l'app a 60 fotogrammi al secondo simulati, un fotogramma alla volta, e segnala quelli che non stanno fra il precedente
 * e il successivo (lampi, sparizioni) o i salti improvvisi. Serve Playwright.
 * Uso: node tools/kosmico/prova-sfarfallii.cjs [--solo nome,nome] [--foto cartella] [--soglia 9]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const ROOT = path.resolve(__dirname, '../../kosmico'), SOLO = (arg('solo', '') || '').split(',').filter(Boolean), FOTO = arg('foto', ''), SOGLIA = +arg('soglia', 9);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
// [nome, preparazione, fotogrammi, cosa succede a ogni fotogramma (i, n)]
const giro = (id, d, da = 0.012, p = 0.3) => [`k.goto(${JSON.stringify(id)}, ${d}, 0.4, ${p})`, 90, `k.app.nav.yaw += ${da}`];
const zoom = (id, a, b, n = 200) => [`k.goto(${JSON.stringify(id)}, ${a}, 0.7, 0.35)`, n, `k.app.nav.dist = Math.exp(Math.log(${a}) + (Math.log(${b}) - Math.log(${a})) * i / n)`];
const volo = (da, d, a, n = 330) => [`k.goto(${JSON.stringify(da)}, ${d}, 0.6, 0.3)`, n, `if (i === 2) k.fly(${JSON.stringify(a)})`];
const VD = (id) => `k.app.find(${JSON.stringify(id)}).viewDist`;
const PROVE = {
  'giro-terra': giro('earth', 25000), 'giro-saturno': giro('saturn', 400000), 'giro-luna': giro('moon', 7000), 'giro-sole': giro('sun', 4e6), 'giro-sistema': giro('sun', 4e9), 'giro-galassia': giro('sun', 9e17, 0.012, 0.6),
  'giro-orione': giro('m42', VD('m42')), 'giro-pilastri': giro('pillars', VD('pillars')), 'giro-granchio': giro('m1', VD('m1')), 'dentro-orione': giro('m42', VD('m42') + '*0.25'),
  'zoom-terra-galassia': zoom('earth', 9000, 1e19, 420), 'zoom-orione': zoom('m42', VD('m42') + '*40', VD('m42') + '*0.15', 260), 'zoom-pilastri': zoom('pillars', VD('pillars') + '*40', VD('pillars') + '*0.3', 240),
  'volo-terra-orione': volo('earth', 25000, 'm42', 560), 'volo-orione-pilastri': volo('m42', VD('m42'), 'pillars', 480), 'volo-orione-cavallo': volo('m42', VD('m42'), 'b33', 400), 'volo-terra-saturno': volo('earth', 25000, 'saturn', 420),
  'volo-saturno-sole': volo('saturn', 400000, 'sun', 420), 'volo-sole-galassia': volo('sun', 4e6, 'galcenter', 560),
  'tempo-giove': [`k.goto('jupiter', 2.5e6, 0.6, 0.3); k.setSpeed(86400 / 4)`, 120, ''], 'tempo-sistema': [`k.goto('sun', 1.5e9, 0.6, 0.7); k.setSpeed(86400 * 10)`, 150, ''], 'tempo-terra': [`k.goto('earth', 25000, 0.6, 0.3); k.setSpeed(7200)`, 120, ''],
  'fermo-orione': [`k.goto('m42', ${VD('m42')}, 0.6, 0.3)`, 40, ''], 'fermo-saturno': [`k.goto('saturn', 400000, 0.6, 0.3)`, 40, ''],
};
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 300, height: 600 }, locale: 'it-IT' });
  page.on('pageerror', (e) => console.log('ERRORE', e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await page.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 });
  let tot = 0;
  for (const [nome, [prep, n, passo]] of Object.entries(PROVE)) {
    if (SOLO.length && !SOLO.includes(nome)) continue;
    const t0 = Date.now();
    const { out: res, sbalzi } = await page.evaluate(async ({ prep, n, passo, foto, soglia }) => {
      const k = window.__k, app = k.app, W = 60, H = 120, GX = 5, GY = 10, src = document.getElementById('c'), lab = document.getElementById('labels');
      k.pause(true); k.setSpeed(1); app.nav.cancelFlight();
      const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
      const hi = [], keep = (i) => { const c = Object.assign(document.createElement('canvas'), { width: 300, height: 600 }), x = c.getContext('2d'); x.drawImage(src, 0, 0, 300, 600); x.drawImage(lab, 0, 0, 300, 600); hi.push([i, c]); if (hi.length > 4) hi.shift(); };
      const grid = () => { g.drawImage(src, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, o = new Float32Array(GX * GY); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4; o[Math.floor(y / 12) * GX + Math.floor(x / 12)] += (d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11) / 144; } return o; };
      const F = new Function('k', 'i', 'n', passo), P = new Function('k', prep); P(k); app.updatePlaces();
      for (let i = 0; i < 6; i++) { app.step(1 / 60); await new Promise((y) => setTimeout(y, 120)); }        // si lasciano arrivare i file
      for (let i = 0; i < 70 && app.volumes && app.volumes.items.some((x) => x.state === 'loading'); i++) { app.step(1 / 60); await new Promise((y) => setTimeout(y, 60)); }
      for (let i = 0; i < 12; i++) { app.step(1 / 60); await new Promise((y) => setTimeout(y, 80)); }
      P(k); app.updatePlaces();
      const q = [], out = [], nomi = new Map(); let sbalzi = 0;
      for (let i = 0; i < n; i++) {
        F(k, i, n); app.step(1 / 60); const a = grid(); if (foto) keep(i); q.push(a);
        const ora = new Map();                                       // un nome che appare o sparisce di colpo (la copia che si spegne dopo un cambio di lato ha la chiave con ~)
        for (const [id, m] of app.ui._lb || []) { const c = String(id).replace(/~$/, ''); ora.set(c, Math.max(ora.get(c) || 0, m.a * m.a)); }
        if (i > 3) for (const id of new Set([...ora.keys(), ...nomi.keys()])) if (Math.abs((ora.get(id) || 0) - (nomi.get(id) || 0)) > 0.35) sbalzi++;
        nomi.clear(); for (const [id, v] of ora) nomi.set(id, v);
        if (q.length > 4) q.shift();
        if (q.length === 4) { // lampo: il fotogramma non sta fra i vicini · salto: il cambio è molto più grande di quello prima e di quello dopo
          const [z, x, y, w] = q; let lampo = 0, salto = 0, tile = 0;
          for (let j = 0; j < a.length; j++) {
            const l = Math.min(Math.abs(x[j] - z[j]), Math.abs(x[j] - y[j])) * ((x[j] - z[j]) * (x[j] - y[j]) > 0 ? 1 : 0), s = Math.abs(y[j] - x[j]) - 1.5 * Math.max(Math.abs(x[j] - z[j]), Math.abs(w[j] - y[j]));
            if (l > lampo) { lampo = l; if (l > salto) tile = j; } if (s > salto) { salto = s; if (s > lampo) tile = j; }
          }
          const m = Math.max(lampo, salto);
          if (m > soglia) out.push({ f: i - 1, lampo: +lampo.toFixed(1), salto: +salto.toFixed(1), dove: [tile % GX, Math.floor(tile / GX)], dist: app.nav.dist.toExponential(2), img: foto && out.length < 6 ? (() => { const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 600 }), x2 = c.getContext('2d'); hi.forEach(([, h], u) => x2.drawImage(h, u * 300, 0)); return c.toDataURL('image/jpeg', 0.8); })() : undefined });
        }
        if (i % 15 === 14) await new Promise((y) => setTimeout(y, 0));
      }
      return { out, sbalzi };
    }, { prep, n, passo, foto: !!FOTO, soglia: SOGLIA });
    tot += res.length + sbalzi;
    console.log(`${res.length || sbalzi ? 'FAIL' : 'ok  '} ${nome}  ${n} fotogrammi, ${((Date.now() - t0) / 1000).toFixed(0)} s, nomi che saltano: ${sbalzi}`);
    for (const r of res.slice(0, 12)) { if (r.img && FOTO) { fs.mkdirSync(FOTO, { recursive: true }); fs.writeFileSync(path.join(FOTO, `${nome}-${r.f}.jpg`), Buffer.from(r.img.split(',')[1], 'base64')); } delete r.img; console.log('     ', JSON.stringify(r)); }
    if (res.length > 12) console.log(`      … altri ${res.length - 12}`);
  }
  await b.close(); srv.close(); console.log(tot ? tot + ' fotogrammi sospetti' : 'nessuno sfarfallio'); process.exit(tot ? 1 : 0);
})();
