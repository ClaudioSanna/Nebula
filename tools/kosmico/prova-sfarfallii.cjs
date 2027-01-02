#!/usr/bin/env node
/* Caccia agli sfarfallii: percorre l'app a 60 fotogrammi al secondo simulati, un fotogramma alla volta, e segnala quelli che non stanno fra il precedente
 * e il successivo (lampi, sparizioni) o i salti improvvisi. Serve Playwright.
 * Uso: node tools/kosmico/prova-sfarfallii.cjs [--solo nome,nome] [--foto cartella] [--da fotogramma da cui salvare le foto] [--soglia 9]
 *      [--data 2026-06-21T12:00:00Z]  la data del cielo: è fissa, perché l'esito non dipenda dall'ora in cui si fa la prova (con un'altra si esplora un altro cielo)
 *      [--qualita essenziale|equilibrata|cinema|ultra]  di norma «equilibrata», quella con cui parte l'app
 *      [--tutto]  mostra anche i fotogrammi in cui qualcosa corre soltanto (vedi «mosso»)
 *      [--radice cartella]  un'altra copia dell'app (una versione vecchia, per confrontare)
 *      [--tra 60-90,220-230]  disegna e controlla solo quei fotogrammi (gli altri si percorrono senza disegnarli: per guardare in fretta un punto preciso)
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const ROOT = path.resolve(arg('radice', path.join(__dirname, '../../kosmico'))), SOLO = (arg('solo', '') || '').split(',').filter(Boolean), FOTO = arg('foto', ''), DA = +arg('da', 0), SOGLIA = +arg('soglia', 9), QUALITA = arg('qualita', ''), JD = Date.parse(arg('data', '2026-06-21T12:00:00Z')) / 864e5 + 2440587.5, TRA = (arg('tra', '') || '').split(',').filter(Boolean).map((x) => x.split('-').map(Number));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
// [nome, preparazione, fotogrammi, cosa succede a ogni fotogramma (i, n)] · uno zoom parte con l'oggetto tutto nello schermo: da più vicino della distanza minima (attorno alla Terra ingrandita, 153 000 km) la camera starebbe ferma al suo limite e poi scatterebbe
const giro = (id, d, da = 0.012, p = 0.3) => [`k.goto(${JSON.stringify(id)}, ${d}, 0.4, ${p})`, 90, `k.app.nav.yaw += ${da}`];
const zoom = (id, a, b, n = 200) => [`k.goto(${JSON.stringify(id)}, ${a}, 0.7, 0.35)`, n, `k.app.nav.dist = Math.exp(Math.log(${a}) + (Math.log(${b}) - Math.log(${a})) * i / n)`];
const volo = (da, d, a, n = 330) => [`k.goto(${JSON.stringify(da)}, ${d}, 0.6, 0.3)`, n, `if (i === 2) k.fly(${JSON.stringify(a)})`];
// dalla Terra, seguendo un corpo mentre il tempo corre di «passo» secondi a fotogramma
const cielo = (t, lat, lon, chi, fit, passo, n) => { const guarda = `const p = a.find('${chi}').tpos, v = p.map((x, i) => x - T.tpos[i]), l = Math.hypot(...v); a.sky.lookAtDir(v.map((x) => x / l), { jd: a.jd, fitRadius: ${fit} })`; return [`const a = k.app, T = a.find('earth'); a.jd = Date.parse('${t}') / 864e5 + 2440587.5; a.step(1e-3); if (!a.sky.active) a.sky.enter(T); a.sky.setPlace({ lat: ${lat}, lon: ${lon}, name: { it: 'x', en: 'x' }, tz: 'UTC' }, true); a.step(1e-3); ${guarda}`, n, `const a = k.app, T = a.find('earth'); a.jd += ${passo} / 86400; ${guarda}`]; };
const VD = (id) => `k.app.ui.cat.viewDistFor(k.app.find(${JSON.stringify(id)}))`;      // non «.viewDist»: il Sole e le stelle non ce l'hanno, e fino alla versione 42 i loro zoom partivano da una distanza che non era un numero (non provavano niente, e guastavano i voli dopo)
const piega = (n, passo) => [`k.goto('piega', 1.6e18, k.app.piega.vista().yaw, 0.09); k.app.ui.select(k.app.find('piega')); k.app.rigel.cfg.auto = false; k.app.piega.u = 1`, n, passo];
const PROVE = {
  'giro-terra': giro('earth', 25000), 'giro-saturno': giro('saturn', 400000), 'giro-luna': giro('moon', 7000), 'giro-sole': giro('sun', 4e6), 'giro-sistema': giro('sun', 4e9), 'giro-galassia': giro('sun', 9e17, 0.012, 0.6),
  'giro-orione': giro('m42', VD('m42')), 'giro-aquila': giro('m16', VD('m16') + '*0.4', 0.035), 'giro-pilastri': giro('pillars', VD('pillars')), 'giro-granchio': giro('m1', VD('m1')), 'dentro-orione': giro('m42', VD('m42') + '*0.25'),
  'zoom-terra-galassia': zoom('earth', 4e5, 1e19, 420), 'zoom-orione': zoom('m42', VD('m42') + '*40', VD('m42') + '*0.15', 260), 'zoom-pilastri': zoom('pillars', VD('pillars') + '*40', VD('pillars') + '*0.3', 240),
  'volo-terra-orione': volo('earth', 25000, 'm42', 560), 'volo-orione-pilastri': volo('m42', VD('m42'), 'pillars', 480), 'volo-orione-cavallo': volo('m42', VD('m42'), 'b33', 400), 'volo-terra-saturno': volo('earth', 25000, 'saturn', 420),
  // il cielo dalla Terra: un'eclissi totale (si fa buio, anello di diamante, corona), la Luna di giorno, il tramonto
  'cielo-eclissi': cielo('2027-08-02T09:59:00Z', 25.5, 33.2, 'sun', 0.03, 3, 270), 'cielo-luna': cielo('2026-06-22T15:30:00Z', 40.79, 8.45, 'moon', 0.03, 60, 200), 'cielo-tramonto': cielo('2026-06-21T18:00:00Z', 40.79, 8.45, 'sun', 0.5, 30, 240),
  // arrivare a una stella: il bagliore del punto passa la mano all'alone e al disco (fino alla versione 31 crollava di colpo a un puntino)
  'zoom-sole': zoom('sun', VD('sun') + '*900', VD('sun'), 260), 'zoom-betelgeuse': zoom('s:25821', VD('s:25821') + '*900', VD('s:25821'), 260), 'volo-terra-rigel': volo('earth', 25000, 's:22576', 420),
  'volo-saturno-sole': volo('saturn', 400000, 'sun', 420), 'volo-sole-galassia': volo('sun', 4e6, 'galcenter', 560),
  // la supernova, dal giorno dopo l'esplosione a oggi (il lampo dell'esplosione è voluto: si comincia dopo)
  'tempo-supernova': [`k.goto('sn1987a', ${VD('sn1987a')}, 0.4, 0.3); k.app.supernova.vai(0.2)`, 600, `k.app.supernova.vai(0.2 + 0.8 * i / n)`],
  'tempo-giove': [`k.goto('jupiter', 2.5e6, 0.6, 0.3); k.setSpeed(86400 / 4)`, 120, ''], 'tempo-sistema': [`k.goto('sun', 1.5e9, 0.6, 0.7); k.setSpeed(86400 * 10)`, 150, ''], 'tempo-terra': [`k.goto('earth', 25000, 0.6, 0.3); k.setSpeed(7200)`, 120, ''],
  // fuori dalla Via Lattea: galassie, rete cosmica, orizzonte, ipotesi (js/cosmos.js)
  'zoom-galassia-rete': zoom('milkyway', 2e18, 2e22, 460), 'zoom-rete-universo': zoom('milkyway', 2e22, 3e24, 360), 'zoom-universo-ipotesi': zoom('milkyway', 3e24, 1.15e26, 220), 'ritorno-universo': zoom('milkyway', 1.1e26, 2e22, 520), 'ritorno-galassia': zoom('milkyway', 2e22, 2e18, 460),
  'giro-rete': giro('milkyway', 3e22), 'giro-universo': giro('milkyway', 2e24), 'dentro-universo': giro('milkyway', 3e23), 'giro-multiverso': giro('milkyway', 1e26),
  'volo-galassia-universo': volo('milkyway', 3e20, 'universe', 560),
  // le galassie vicine, disegnate dall'alto (assets/tex/galassie.webp): girandoci attorno si passa dalla mappa al disco visto di taglio
  'giro-andromeda': giro('m31', VD('m31'), 0.012, 0.6), 'giro-sombrero': giro('m104', VD('m104')), 'giro-nube': giro('lmc', VD('lmc')), 'zoom-andromeda': zoom('m31', VD('m31') + '*60', VD('m31') + '*0.3', 300), 'volo-galassia-andromeda': volo('milkyway', 1.2e18, 'm31', 480),
  // i buchi neri: le stelle viste attraverso la lente, il disco che gira, l'arrivo da lontano (js/buconero.js)
  'giro-sgra': giro('sgra', VD('sgra')), 'giro-m87bh': giro('m87bh', VD('m87bh'), 0.012, 0.42), 'giro-cygx1': giro('cygx1', VD('cygx1')), 'giro-gaiabh3': giro('gaiabh3', VD('gaiabh3')), 'zoom-sgra': zoom('sgra', VD('sgra') + '*6000', VD('sgra') + '*0.3', 260), 'zoom-cygx1': zoom('cygx1', VD('cygx1') + '*2e6', VD('cygx1') + '*0.8', 360), 'vicino-cygx1': zoom('cygx1', VD('cygx1'), VD('cygx1') + '*0.4', 120), 'volo-terra-sgra': volo('earth', 25000, 'sgra', 620), 'fermo-sgra': [`k.goto('sgra', ${VD('sgra')}, 0.55, 0.17)`, 90, ''],
  // stelle di neutroni, supernova, quasar: il bagliore che lascia il posto alla stella, le nubi che girano, i getti (js/neutroni.js, supernova.js, quasar.js)
  'zoom-j0030': zoom('j0030', VD('j0030') + '*4000', VD('j0030') + '*0.5', 330), 'giro-psr1919': giro('psr1919', VD('psr1919')), 'zoom-sn1987a': zoom('sn1987a', VD('sn1987a') + '*600', VD('sn1987a') + '*0.5', 300), 'giro-sn1987a': giro('sn1987a', VD('sn1987a')), 'zoom-3c273': zoom('3c273', VD('3c273') + '*60', VD('3c273') + '*0.1', 300), 'giro-3c273': giro('3c273', VD('3c273')),
  // la piega della Via Lattea: il disco ingrandito tre volte con il suo filo d'oro, attraversarne il piano, il giro e il ritorno a oggi; e lo stesso passaggio con la Galassia di sempre (js/piega.js)
  'giro-piega': piega(110, 'k.app.nav.yaw += 0.012'), 'taglio-piega': piega(140, 'k.app.nav.pitch = 0.22 - 0.44 * i / n'), 'tempo-piega': piega(330, 'if (i === 4) k.app.piega.falla(true); if (i === 200) k.app.piega.falla(false)'), 'taglio-galassia': [`k.goto('milkyway', 1.3e18, 0.9, 0.22)`, 140, 'k.app.nav.pitch = 0.22 - 0.44 * i / n'],
  'fermo-orione': [`k.goto('m42', ${VD('m42')}, 0.6, 0.3)`, 40, ''], 'fermo-saturno': [`k.goto('saturn', 400000, 0.6, 0.3)`, 40, ''],
};
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 300, height: 600 }, locale: 'it-IT' });
  page.on('pageerror', (e) => console.log('ERRORE', e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await page.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 });
  if (QUALITA) await page.evaluate((q) => window.__k.app.setQuality(q), QUALITA);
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
  // luce: solo numeri, senza disegnare. Un giro intero attorno a ogni corpo del Sistema Solare: il Sole passa davanti, di lato e alle spalle, e il bagliore di tutto il cielo non deve
  // accorgersene di colpo (prima di Kosmico 30 cambiava anche del 38% in un fotogramma, col Sole lontano dai bordi dello schermo)
  if (!SOLO.length || SOLO.includes('luce')) {
    const R = await page.evaluate((jd) => {
      const k = window.__k, app = k.app, G = app.R.gl, disegna = G.render, out = []; k.pause(true); k.setSpeed(1); app.nav.cancelFlight(); app.jd = jd; app.step(1e-3); G.render = () => {};
      for (const id of [...app.world.bodies].map((x) => x.id)) {
        const T = app.find(id), v = T && app.ui.cat.viewDistFor(T); if (!v) continue;
        for (const [m, p] of [[1, 0.3], [5, -0.4]]) {
          k.goto(id, v * m, 0, p); app.updatePlaces(); for (let i = 0; i < 3; i++) app.step(1 / 60);
          let prima = null, max = 0, dove = 0; for (let i = 0; i < 160; i++) { app.nav.yaw = i * 0.04; app.step(1 / 60); const s = app.R.bloom.strength; if (prima !== null && Math.abs(s - prima) > max) { max = Math.abs(s - prima); dove = i * 0.04; } prima = s; }
          out.push({ id, m, max: +max.toFixed(3), dove: +dove.toFixed(2) });
        }
      }
      G.render = disegna; return out;
    }, JD);
    const no = R.filter((r) => !(r.max < 0.05)); tot += no.length; console.log(`${no.length ? 'FAIL' : 'ok  '} luce  un giro intero attorno a ${R.length / 2} corpi, il cambio più brusco del bagliore è ${Math.max(...R.map((r) => r.max))} su 0,85`);
    for (const r of no.slice(0, 12)) console.log('     ', JSON.stringify(r));
  }
  // bordi: solo numeri, senza disegnare. Dalle lune, un giro intero col pianeta grande che entra ed esce dallo schermo in piedi: finché un suo pezzo si vede deve essere disegnato
  // (prima di Kosmico 30 Saturno, visto da Encelado, spariva quando copriva ancora il 40% dello schermo)
  if (!SOLO.length || SOLO.includes('bordi')) {
    const R = await page.evaluate((jd) => {
      const k = window.__k, app = k.app, G = app.R.gl, disegna = G.render, out = []; k.pause(true); k.setSpeed(1); app.nav.cancelFlight(); app.jd = jd; app.step(1e-3); G.render = () => {};
      for (const [id, chi] of [['io', 'jupiter'], ['enceladus', 'saturn'], ['phobos', 'mars'], ['moon', 'earth'], ['triton', 'neptune'], ['miranda', 'uranus'], ['charon', 'pluto'], ['iss', 'earth']]) {
        const T = app.find(id), B = app.world.bodies.find((b) => b.id === chi), M = app.bodies._meshFor(B); let persa = 0, visto = 0;
        for (const [m, p] of [[1, 0.15], [2, 0.05], [0.7, -0.1]]) {
          k.goto(id, app.ui.cat.viewDistFor(T) * m, 0, p); app.updatePlaces(); for (let i = 0; i < 3; i++) app.step(1 / 60);
          for (let i = 0; i < 315; i++) {
            app.nav.yaw = i * 0.02; app.step(1 / 60); const s = B.screen, P = M.uniforms.uProj.value; if (M.mesh.visible) { visto++; continue; } if (!s.front || s.rpx < 0.7) continue;
            const a = (B.app.ring ? B.app.ring.out / B.R : 1) * B.drad / s.d, x = Math.abs(s.c[0]) * P.x / -s.c[2] - a * P.x, y = Math.abs(s.c[1]) * P.y / -s.c[2] - a * P.y; if (x < 1 && y < 1) persa = Math.max(persa, Math.min(1 - x, 2 * a * P.x) / 2);
          }
        }
        out.push({ id, chi, persa: +persa.toFixed(2), visto });
      }
      G.render = disegna; return out;
    }, JD);
    const no = R.filter((r) => r.persa > 0 || !r.visto); tot += no.length; console.log(`${no.length ? 'FAIL' : 'ok  '} bordi  dalle lune il pianeta grande si vede finché ne resta un pezzo sullo schermo${no.length ? ': ' + no.map((r) => `${r.chi} da ${r.id} sparisce quando ne copre ancora il ${Math.round(r.persa * 100)}%`).join(', ') : ''}`);
  }
  for (const [nome, [prep, n, passo]] of Object.entries(PROVE)) {
    if (SOLO.length && !SOLO.includes(nome)) continue;
    const t0 = Date.now();
    const { out: res, corre, sbalzi, salti } = await page.evaluate(async ({ prep, n, passo, foto, da, soglia, tra, jd, tutto }) => {
      const k = window.__k, app = k.app, W = 60, H = 120, GX = 5, GY = 10, src = document.getElementById('c'), lab = document.getElementById('labels');
      k.pause(true); k.setSpeed(1); if (app.sky && app.sky.active) app.sky.exit(true); app.nav.cancelFlight(); if (app.ui.sel) app.ui.clearSel(); app.jd = jd; app.step(1e-3);
      const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
      const hi = [], keep = (i) => { const c = Object.assign(document.createElement('canvas'), { width: 300, height: 600 }), x = c.getContext('2d'); x.drawImage(src, 0, 0, 300, 600); x.drawImage(lab, 0, 0, 300, 600); hi.push([i, c]); if (hi.length > 4) hi.shift(); };
      const grid = () => { g.drawImage(src, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, o = new Float32Array(GX * GY), L = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, l = L[y * W + x] = d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11; o[Math.floor(y / 12) * GX + Math.floor(x / 12)] += l / 144; } return [o, sfoca(L), L]; };
      // Una stella che corre passa da un riquadro all'altro senza lampeggiare: si guarda anche la stessa immagine molto sfocata (60 pixel), dove chi si sposta cambia poco e chi si accende o si spegne cambia tutto
      const peso = Array.from({ length: 73 }, (_, i) => Math.exp(-((i - 36) ** 2) / 288) / 30.08), sfoca = (L) => { const r = new Float32Array(W * 30), o = new Float32Array(15 * 30); for (let y = 0; y < 30; y++) for (let x = 0; x < W; x++) { let t = 0; for (let u = Math.max(0, y * 4 - 36); u <= Math.min(H - 1, y * 4 + 36); u++) t += L[u * W + x] * peso[u - y * 4 + 36]; r[y * W + x] = t; } for (let y = 0; y < 30; y++) for (let x = 0; x < 15; x++) { let t = 0; for (let u = Math.max(0, x * 4 - 36); u <= Math.min(W - 1, x * 4 + 36); u++) t += r[y * W + u] * peso[u - x * 4 + 36]; o[y * 15 + x] = t; } return o; };
      // lampo: il fotogramma non sta fra i vicini (se poi il cambio continua dalla stessa parte è la cima di una curva dolce, cioè qualcosa che passa davanti) · salto: il cambio è molto più grande di quello prima e di quello dopo
      const misura = ([z, x, y, w]) => { let lampo = 0, salto = 0, dove = 0; for (let j = 0; j < x.length; j++) { const a = x[j] - z[j], b = x[j] - y[j], c = y[j] - w[j], l = a * b > 0 ? Math.min(Math.abs(a), Math.abs(b)) - (b * c > 0 ? Math.abs(c) / 2 : 0) : 0, s = Math.abs(b) - 1.5 * Math.max(Math.abs(a), Math.abs(w[j] - y[j])); if (Math.max(l, s) > Math.max(lampo, salto)) dove = j; lampo = Math.max(lampo, l); salto = Math.max(salto, s); } return { lampo, salto, dove, m: Math.max(lampo, salto) }; };
      // Chi si sposta non lampeggia: se il riquadro si ritrova, spostato dello stesso passo da un fotogramma all'altro (fino a 45 punti dello schermo), è il bordo di un anello o un cratere che corre. Chi si accende, si spegne o sparisce non si ritrova da nessuna parte
      const morbida = (L) => { const o = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0, n = 0; for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++) { t += L[v * W + u]; n++; } o[y * W + x] = t / n; } return o; };
      const letto = (L, x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, i2 = Math.min(i + 1, W - 1), j2 = Math.min(j + 1, H - 1); return (L[j * W + i] * (1 - a) + L[j * W + i2] * a) * (1 - b) + (L[j2 * W + i] * (1 - a) + L[j2 * W + i2] * a) * b; };
      const scarto = (A, B, bx, by, vx, vy) => { let t = 0, n = 0; for (let y = by * 12; y < by * 12 + 12; y++) for (let x = bx * 12; x < bx * 12 + 12; x++) { const a = x - vx, b = y - vy, c = x + vx, d = y + vy; if (a >= 0 && a <= W - 1 && b >= 0 && b <= H - 1) { t += Math.abs(B[y * W + x] - letto(A, a, b)); n++; } if (c >= 0 && c <= W - 1 && d >= 0 && d <= H - 1) { t += Math.abs(letto(B, c, d) - A[y * W + x]); n++; } } return n > 140 ? t / n : 1e6; };
      const mosso = (q) => { const [z, x, y, w] = q.map((e) => morbida(e[2])); for (let j = 0; j < GX * GY; j++) { if (misura(q.map((e) => [e[0][j]])).m <= soglia) continue; const bx = j % GX, by = Math.floor(j / GX), tre = (u, v) => scarto(z, x, bx, by, u, v) + 2 * scarto(x, y, bx, by, u, v) + scarto(y, w, bx, by, u, v); let min = 1e9, vx = 0, vy = 0;
        const cerca = (cx, cy, r, d) => { for (let v = cy - r; v <= cy + r + 1e-6; v += d) for (let u = cx - r; u <= cx + r + 1e-6; u += d) { const c = tre(u, v); if (c < min) { min = c; vx = u; vy = v; } } };
        cerca(0, 0, 9, 1); cerca(vx, vy, 0.75, 0.25);
        const r = scarto(x, y, bx, by, vx, vy) / Math.max(scarto(x, y, bx, by, 0, 0), 1e-3), t = min / Math.max(tre(0, 0), 1e-3); mosso.r.push([bx, by, vx, vy, +r.toFixed(2), +t.toFixed(2)]); if (r > 0.45 || t > 0.68) return false; } return true; };      // misurato: ciò che corre 0,06–0,39 e 0,13–0,62; i lampi veri di Kosmico 28 0,56–0,98 e 0,76–0,99
      const F = new Function('k', 'i', 'n', passo), P = new Function('k', prep); P(k); app.updatePlaces();
      for (let i = 0; i < 6; i++) { app.step(1 / 60); await new Promise((y) => setTimeout(y, 120)); }        // si lasciano arrivare i file
      for (let i = 0; i < 70 && app.volumes && app.volumes.items.some((x) => x.state === 'loading'); i++) { app.step(1 / 60); await new Promise((y) => setTimeout(y, 60)); }
      if (app.cosmos && app.nav.dist > 1e18 || /universe/.test(passo)) { if (app.cosmos.state === 'none') app.cosmos._load(); for (let i = 0; i < 100 && app.cosmos.state !== 'ready'; i++) await new Promise((y) => setTimeout(y, 60)); }
      for (let i = 0; i < 12; i++) { app.step(1 / 60); await new Promise((y) => setTimeout(y, 80)); }
      P(k); app.updatePlaces();
      const q = [], tutti = [], out = [], nomi = new Map(), salti = []; let sbalzi = 0;
      const G = app.R.gl, disegna = G.render;
      const leggi = (m) => { m.clear(); for (const [id, x] of app.ui._lb || []) { const c = String(id).replace(/~\d*$/, ''); m.set(c, Math.max(m.get(c) || 0, x.a * x.a)); } return m; };      // quanto si vede ogni nome (la copia che si spegne dopo un cambio di lato ha la chiave con ~)
      for (let i = 0; i < n; i++) {
        if (tra.length) { if (i > Math.max(...tra.map((t) => t[1]))) break; const si = tra.some(([u, v]) => i >= u - 6 && i <= v); G.render = si ? disegna : () => {}; if (!si) { F(k, i, n); app.step(1 / 60); q.length = hi.length = 0; leggi(nomi); if (i % 15 === 14) await new Promise((y) => setTimeout(y, 0)); continue; } }
        F(k, i, n); app.step(1 / 60); if (![app.nav.dist, app.stars.uniforms.uStep.value, app.R.bloom.strength].every(Number.isFinite)) return { out: [{ f: i, rotto: `la distanza, il passo o il bagliore non sono numeri: ${app.nav.dist}, ${app.stars.uniforms.uStep.value}, ${app.R.bloom.strength}` }], corre: [], sbalzi: 0, salti: [] }; const a = grid(); if (foto) keep(i); q.push(a);
        const ora = leggi(new Map());                                // un nome che appare o sparisce di colpo
        if (i > 3) for (const id of new Set([...ora.keys(), ...nomi.keys()])) if (Math.abs((ora.get(id) || 0) - (nomi.get(id) || 0)) > 0.35) { sbalzi++; salti.push(id + '@' + app.nav.dist.toExponential(1)); }
        nomi.clear(); for (const [id, v] of ora) nomi.set(id, v);
        if (q.length > 4) q.shift();
        if (q.length === 4) {
          const a = misura(q.map((x) => x[0])), b = misura(q.map((x) => x[1])); tutti.push([a.m, b.m]);
          if (a.m > soglia) { mosso.r = []; const corre = mosso(q); out.push({ f: i - 1, corre, r: mosso.r, lampo: +a.lampo.toFixed(1), salto: +a.salto.toFixed(1), sfocato: +b.m.toFixed(1), n: tutti.length - 1, dove: [a.dove % GX, Math.floor(a.dove / GX)], dist: app.nav.dist.toExponential(2), img: foto && i >= da && out.length < 60 ? (() => { const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 600 }), x2 = c.getContext('2d'); hi.forEach(([, h], u) => x2.drawImage(h, u * 300, 0)); return c.toDataURL('image/jpeg', 0.8); })() : undefined }); }
        }
        if (i % 15 === 14) await new Promise((y) => setTimeout(y, 0));
      }
      G.render = disegna;
      // Un riquadro intero che lampeggia di 9 si vede anche nella veduta sfocata (almeno 1,3); se è la grana della nebbia che scorre, no (0,3). Dove la scena corre (un volo) deve anche spiccare rispetto a quanto cambia di suo in quel tratto
      const media = (r, k) => { const v = tutti.slice(Math.max(0, r.n - 12), r.n + 13).map((x) => x[k]).sort((x, y) => x - y); return v[v.length >> 1]; };
      const visti = out.filter((r) => { r.limite = +(1.6 + 3 * media(r, 1)).toFixed(1); const ferma = media(r, 0) < 1.5; delete r.n; return r.sfocato > (ferma ? 0.8 : r.limite); });
      return { out: visti.filter((r) => !r.corre || tutto), corre: visti.filter((r) => r.corre).map((r) => r.f), sbalzi, salti };
    }, { prep, n, passo, foto: !!FOTO, da: DA, soglia: SOGLIA, tra: TRA, jd: JD, tutto: process.argv.includes('--tutto') });
    tot += res.length + sbalzi;
    console.log(`${res.length || sbalzi ? 'FAIL' : 'ok  '} ${nome}  ${n} fotogrammi, ${((Date.now() - t0) / 1000).toFixed(0)} s, nomi che saltano: ${sbalzi} ${salti.slice(0, 6).join(' ')}${corre.length ? `  (solo cose che corrono: ${corre.join(' ')})` : ''}`);
    for (const [i, r] of res.slice(0, 12).entries()) { if (r.img && FOTO && i < 6) { fs.mkdirSync(FOTO, { recursive: true }); fs.writeFileSync(path.join(FOTO, `${nome}-${r.f}.jpg`), Buffer.from(r.img.split(',')[1], 'base64')); } delete r.img; console.log('     ', JSON.stringify(r)); }
    if (res.length > 12) console.log(`      … altri ${res.length - 12}`);
  }
  await b.close(); srv.close(); console.log(tot ? tot + ' fotogrammi sospetti' : 'nessuno sfarfallio'); process.exit(tot ? 1 : 0);
})();
