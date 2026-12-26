#!/usr/bin/env node
/* Arrivare a una stella: da punto luminoso a disco. Due controlli, su stelle fredde, il Sole e stelle calde:
 *  1. avvicinandosi la stella non rimpicciolisce mai (fino alla versione 31 il suo bagliore crollava di colpo a un puntino, e poi ricresceva);
 *  2. da vicino il disco ha il suo colore, dal rosso-arancio all'azzurro, e non è bianco.
 * Uso: node tools/kosmico/prova-stelle.cjs [--radice cartella] [--qualita equilibrata] [--serie raggio angolare e grandezza, passo per passo] [--foto file.jpg] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }, ROOT = path.resolve(arg('radice', path.join(__dirname, '../../kosmico'))), FOTO = arg('foto', '');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// [corpo, nome, colore atteso al centro del disco: minimi e massimi di rosso, verde, blu]
const STELLE = [['s:64547', 'Proxima', [235, 150, 60], [255, 225, 160]], ['s:25821', 'Betelgeuse', [235, 150, 60], [255, 215, 140]], ['sun', 'Sole', [235, 190, 90], [255, 228, 160]], ['s:29785', 'Sirio', [180, 205, 235], [222, 236, 255]], ['s:22576', 'Rigel', [160, 195, 235], [210, 228, 255]]];
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, locale: 'it-IT' }), errori = []; pg.on('pageerror', (e) => errori.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errori.push(m.text().slice(0, 400)); });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach`); await pg.waitForFunction(() => window.__k && window.__k.ready, null, { timeout: 40000 }).catch(() => { console.log('Kosmico non parte.', errori.slice(0, 3).join(' | ')); process.exit(1); });
  const r = await pg.evaluate(async ([STELLE, quale]) => {
    const k = window.__k, app = k.app, src = document.getElementById('c'); k.pause(true); app.nav.cancelFlight(); app.setQuality(quale); Object.assign(app.layers, { labels: false, constellations: false, orbits: false, gravity: false, belts: false, markers: false }); app.jd = Date.parse('2026-06-21T12:00:00Z') / 864e5 + 2440587.5;
    const N = 44, w = 150, c = Object.assign(document.createElement('canvas'), { width: w, height: w }), g = c.getContext('2d', { willReadFrequently: true }), col = 11, tot = Object.assign(document.createElement('canvas'), { width: w * col, height: w * STELLE.length }), gt = tot.getContext('2d'), out = [];
    for (let n = 0; n < STELLE.length; n++) {
      const [id, nome] = STELLE[n], b = app.find(id), D = b.drad / 0.13, q = []; let centro;
      for (let i = 0; i < N; i++) {
        const ang = Math.exp(Math.log(0.00015) + (Math.log(0.13) - Math.log(0.00015)) * i / (N - 1)); app.nav.jumpTo(b, b.drad / ang, 0.4, 0.1); for (let j = 0; j < (i ? 2 : 12); j++) { app.step(1 / 30); if (!i) await new Promise((y) => setTimeout(y, 60)); } app.step(1 / 60);
        const s = src.width / 2; g.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, w, w); const d = g.getImageData(0, 0, w, w).data;
        // la grandezza: fin dove, partendo dal centro, resta luminosa (media di otto direzioni)
        let R = 0; for (let a = 0; a < 8; a++) { let l = 0; for (; l < w / 2 - 1; l++) { const x = Math.round(w / 2 + Math.cos(a * Math.PI / 4) * l), y = Math.round(w / 2 + Math.sin(a * Math.PI / 4) * l), o = (y * w + x) * 4; if (Math.max(d[o], d[o + 1], d[o + 2]) < 170) break; } R += l / 8; }
        q.push([ang, R]); const m = (w / 2 * w + w / 2) * 4; if (i === N - 1) { const z = [0, 0, 0]; let u = 0; for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) { const o = ((w / 2 + y) * w + w / 2 + x) * 4; for (let j = 0; j < 3; j++) z[j] += d[o + j]; u++; } centro = z.map((v) => Math.round(v / u)); }
        if (i % 4 === 0) gt.drawImage(c, (i / 4) * w, n * w);
      }
      let max = 0, calo = 0, dove = 0; for (const [a, R] of q) { if (max > 3 && 1 - R / max > calo) { calo = 1 - R / max; dove = a; } max = Math.max(max, R); }
      out.push({ nome, calo, dove, centro, serie: q.map(([a, R]) => a.toFixed(4) + ':' + R.toFixed(1)) });
    }
    return { out, foto: tot.toDataURL('image/jpeg', 0.92) };
  }, [STELLE, arg('qualita', 'equilibrata')]);
  if (FOTO) fs.writeFileSync(FOTO, Buffer.from(r.foto.split(',')[1], 'base64'));
  let male = errori.length; for (const e of errori) console.log('ERRORE', e);
  r.out.forEach((o, i) => { const [, , min, max] = STELLE[i], col = o.centro.every((v, j) => v >= min[j] && v <= max[j]), g = o.calo < 0.3; if (!col || !g) male++; console.log(`${g ? 'ok  ' : 'MALE'} ${o.nome}: cala al massimo del ${Math.round(o.calo * 100)}%${o.calo > 0.02 ? ` (raggio angolare ${o.dove.toFixed(4)})` : ''}   ${col ? 'ok  ' : 'MALE'} colore del disco ${o.centro.join(', ')}`); if (process.argv.includes('--serie')) console.log('     ' + o.serie.join(' ')); });
  console.log(male ? `${male} cose da guardare` : 'tutto a posto'); await b.close(); srv.close(); process.exit(male ? 1 : 0);
})();
