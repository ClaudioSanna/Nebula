#!/usr/bin/env node
/* Caccia agli sfarfallii: percorre l'app a 60 fotogrammi al secondo simulati, un fotogramma alla volta, e segnala quelli che non stanno fra il precedente
 * e il successivo (lampi, sparizioni) o i salti improvvisi. Serve Playwright.
 * Uso: node tools/kosmico/prova-sfarfallii.cjs [--solo nome,nome] [--foto cartella] [--da fotogramma da cui salvare le foto] [--soglia 9]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const ROOT = path.resolve(__dirname, '../../kosmico'), SOLO = (arg('solo', '') || '').split(',').filter(Boolean), FOTO = arg('foto', ''), DA = +arg('da', 0), SOGLIA = +arg('soglia', 9);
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
  // fuori dalla Via Lattea: galassie, rete cosmica, orizzonte, ipotesi (js/cosmos.js)
  'zoom-galassia-rete': zoom('milkyway', 2e18, 2e22, 460), 'zoom-rete-universo': zoom('milkyway', 2e22, 3e24, 360), 'zoom-universo-ipotesi': zoom('milkyway', 3e24, 1.15e26, 220), 'ritorno-universo': zoom('milkyway', 1.1e26, 2e22, 520), 'ritorno-galassia': zoom('milkyway', 2e22, 2e18, 460),
  'giro-rete': giro('milkyway', 3e22), 'giro-universo': giro('milkyway', 2e24), 'dentro-universo': giro('milkyway', 3e23), 'giro-multiverso': giro('milkyway', 1e26),
  'volo-galassia-universo': volo('milkyway', 3e20, 'universe', 560),
  // i buchi neri: le stelle viste attraverso la lente, il disco che gira, l'arrivo da lontano (js/buconero.js)
  'giro-sgra': giro('sgra', VD('sgra')), 'giro-m87bh': giro('m87bh', VD('m87bh'), 0.012, 0.42), 'giro-cygx1': giro('cygx1', VD('cygx1')), 'giro-gaiabh3': giro('gaiabh3', VD('gaiabh3')), 'zoom-sgra': zoom('sgra', VD('sgra') + '*6000', VD('sgra') + '*0.3', 260), 'zoom-cygx1': zoom('cygx1', VD('cygx1') + '*2e6', VD('cygx1') + '*0.8', 360), 'vicino-cygx1': zoom('cygx1', VD('cygx1'), VD('cygx1') + '*0.4', 120), 'volo-terra-sgra': volo('earth', 25000, 'sgra', 620), 'fermo-sgra': [`k.goto('sgra', ${VD('sgra')}, 0.55, 0.17)`, 90, ''],
  // stelle di neutroni, supernova, quasar: il bagliore che lascia il posto alla stella, le nubi che girano, i getti (js/neutroni.js, supernova.js, quasar.js)
  'zoom-j0030': zoom('j0030', VD('j0030') + '*4000', VD('j0030') + '*0.5', 330), 'giro-psr1919': giro('psr1919', VD('psr1919')), 'zoom-sn1987a': zoom('sn1987a', VD('sn1987a') + '*600', VD('sn1987a') + '*0.5', 300), 'giro-sn1987a': giro('sn1987a', VD('sn1987a')), 'zoom-3c273': zoom('3c273', VD('3c273') + '*60', VD('3c273') + '*0.1', 300), 'giro-3c273': giro('3c273', VD('3c273')),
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
  // rotte: solo numeri, senza disegnare. In nessun fotogramma la camera può cambiare distanza di oltre un settimo: più di così è uno scatto (a metà volo la meta
  // diventa il bersaglio, e la distanza minima di un oggetto immenso spingeva fuori la camera di colpo)
  if (!SOLO.length || SOLO.includes('rotte')) {
    const R = await page.evaluate(() => {
      const k = window.__k, app = k.app, nav = app.nav, out = []; k.pause(true);
      for (const [da, a] of [['earth', 'universe'], ['universe', 'earth'], ['m87', 'multiverso'], ['multiverso', 'moon'], ['earth', 'laniakea'], ['oltre', 'm42'], ['cosmicweb', 'momz14'], ['earth', 'm31'], ['galcenter', 'earth'], ['earth', 'saturn'], ['m42', 'pillars']]) {
        const A = app.find(da), B = app.find(a), C = app.ui.cat; k.goto(da, C.viewDistFor(A), 0.6, 0.3); nav.update(1 / 60, 0.5); app.fly(B, { dist: C.viewDistFor(B) });
        let l = nav.logDist, max = 0, dove = 0, n = 0; while (nav.flight && n < 3000) { nav.update(1 / 60, 0.5); const d = Math.abs(nav.logDist - l); if (d > max) { max = d; dove = nav.dist; } l = nav.logDist; n++; }
        out.push({ da, a, s: +(n / 60).toFixed(1), max: +max.toFixed(3), dove: dove.toExponential(1), ok: max < 0.15 && isFinite(nav.dist) && Math.abs(nav.dist / C.viewDistFor(B) - 1) < 0.01 });
      }
      return out;
    });
    for (const r of R) { if (!r.ok) tot++; console.log(`${r.ok ? 'ok  ' : 'FAIL'} rotta ${r.da} → ${r.a}  ${r.s} s, passo massimo ${r.max} a ${r.dove} km`); }
  }
  for (const [nome, [prep, n, passo]] of Object.entries(PROVE)) {
    if (SOLO.length && !SOLO.includes(nome)) continue;
    const t0 = Date.now();
    const { out: res, sbalzi, salti } = await page.evaluate(async ({ prep, n, passo, foto, da, soglia }) => {
      const k = window.__k, app = k.app, W = 60, H = 120, GX = 5, GY = 10, src = document.getElementById('c'), lab = document.getElementById('labels');
      k.pause(true); k.setSpeed(1); app.nav.cancelFlight();
      const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
      const hi = [], keep = (i) => { const c = Object.assign(document.createElement('canvas'), { width: 300, height: 600 }), x = c.getContext('2d'); x.drawImage(src, 0, 0, 300, 600); x.drawImage(lab, 0, 0, 300, 600); hi.push([i, c]); if (hi.length > 4) hi.shift(); };
      const grid = () => { g.drawImage(src, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, o = new Float32Array(GX * GY); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4; o[Math.floor(y / 12) * GX + Math.floor(x / 12)] += (d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11) / 144; } return o; };
      const F = new Function('k', 'i', 'n', passo), P = new Function('k', prep); P(k); app.updatePlaces();
      for (let i = 0; i < 6; i++) { app.step(1 / 60); await new Promise((y) => setTimeout(y, 120)); }        // si lasciano arrivare i file
      for (let i = 0; i < 70 && app.volumes && app.volumes.items.some((x) => x.state === 'loading'); i++) { app.step(1 / 60); await new Promise((y) => setTimeout(y, 60)); }
      if (app.cosmos && app.nav.dist > 1e18 || /universe/.test(passo)) { if (app.cosmos.state === 'none') app.cosmos._load(); for (let i = 0; i < 100 && app.cosmos.state !== 'ready'; i++) await new Promise((y) => setTimeout(y, 60)); }
      for (let i = 0; i < 12; i++) { app.step(1 / 60); await new Promise((y) => setTimeout(y, 80)); }
      P(k); app.updatePlaces();
      const q = [], out = [], nomi = new Map(), salti = []; let sbalzi = 0;
      for (let i = 0; i < n; i++) {
        F(k, i, n); app.step(1 / 60); const a = grid(); if (foto) keep(i); q.push(a);
        const ora = new Map();                                       // un nome che appare o sparisce di colpo (la copia che si spegne dopo un cambio di lato ha la chiave con ~)
        for (const [id, m] of app.ui._lb || []) { const c = String(id).replace(/~\d*$/, ''); ora.set(c, Math.max(ora.get(c) || 0, m.a * m.a)); }
        if (i > 3) for (const id of new Set([...ora.keys(), ...nomi.keys()])) if (Math.abs((ora.get(id) || 0) - (nomi.get(id) || 0)) > 0.35) { sbalzi++; salti.push(id + '@' + app.nav.dist.toExponential(1)); }
        nomi.clear(); for (const [id, v] of ora) nomi.set(id, v);
        if (q.length > 4) q.shift();
        if (q.length === 4) { // lampo: il fotogramma non sta fra i vicini · salto: il cambio è molto più grande di quello prima e di quello dopo
          const [z, x, y, w] = q; let lampo = 0, salto = 0, tile = 0;
          for (let j = 0; j < a.length; j++) {
            const l = Math.min(Math.abs(x[j] - z[j]), Math.abs(x[j] - y[j])) * ((x[j] - z[j]) * (x[j] - y[j]) > 0 ? 1 : 0), s = Math.abs(y[j] - x[j]) - 1.5 * Math.max(Math.abs(x[j] - z[j]), Math.abs(w[j] - y[j]));
            if (l > lampo) { lampo = l; if (l > salto) tile = j; } if (s > salto) { salto = s; if (s > lampo) tile = j; }
          }
          const m = Math.max(lampo, salto);
          if (m > soglia) out.push({ f: i - 1, lampo: +lampo.toFixed(1), salto: +salto.toFixed(1), dove: [tile % GX, Math.floor(tile / GX)], dist: app.nav.dist.toExponential(2), img: foto && i >= da && out.filter((x) => x.img).length < 6 ? (() => { const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 600 }), x2 = c.getContext('2d'); hi.forEach(([, h], u) => x2.drawImage(h, u * 300, 0)); return c.toDataURL('image/jpeg', 0.8); })() : undefined });
        }
        if (i % 15 === 14) await new Promise((y) => setTimeout(y, 0));
      }
      return { out, sbalzi, salti };
    }, { prep, n, passo, foto: !!FOTO, da: DA, soglia: SOGLIA });
    tot += res.length + sbalzi;
    console.log(`${res.length || sbalzi ? 'FAIL' : 'ok  '} ${nome}  ${n} fotogrammi, ${((Date.now() - t0) / 1000).toFixed(0)} s, nomi che saltano: ${sbalzi} ${salti.slice(0, 6).join(' ')}`);
    for (const r of res.filter((x, i) => i < 12 || x.img)) { if (r.img && FOTO) { fs.mkdirSync(FOTO, { recursive: true }); fs.writeFileSync(path.join(FOTO, `${nome}-${r.f}.jpg`), Buffer.from(r.img.split(',')[1], 'base64')); } delete r.img; console.log('     ', JSON.stringify(r)); }
    if (res.length > 12) console.log(`      … altri ${res.length - 12}`);
  }
  await b.close(); srv.close(); console.log(tot ? tot + ' fotogrammi sospetti' : 'nessuno sfarfallio'); process.exit(tot ? 1 : 0);
})();
