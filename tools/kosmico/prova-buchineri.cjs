#!/usr/bin/env node
/* I buchi neri ricostruiti, nell'app vera. L'immagine: l'ombra è grande quanto dice la relatività, il disco gira (e in pausa sta fermo), il lato che ci viene incontro è più luminoso (e senza Doppler no),
 * avvicinandosi da lontano niente salta, ogni qualità funziona. L'interfaccia, mentre l'app gira davvero: i nomi dell'anatomia non si coprono e non coprono niente, i pannelli laterali rientrano e tornano,
 * «Come nella foto» sfoca e poi rimette tutto com'era, nei viaggi e nella contemplazione i tasti non ci sono. La voce: Rigel legge tutta la scheda, «Che cosa stai vedendo» compreso, e risponde
 * alle domande sui buchi neri con la registrazione giusta. Le parti girano insieme: circa un minuto. Serve Playwright.
 * Uso: node tools/kosmico/prova-buchineri.cjs [cartella di Kosmico] [immagine | schermo | voce]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico')), solo = process.argv[3] || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let male = 0;
async function pagina(b, nome, w, h, lang, fai) {
  const righe = [], ok = (c, m, nota = '') => { if (!c) male++; righe.push(`${c ? '  ok  ' : '  NO  '}${nome}: ${m}${c ? '' : '  → ' + (typeof nota === 'string' ? nota : JSON.stringify(nota)).slice(0, 500)}`); };
  const cx = await b.newContext({ viewport: { width: w, height: h }, locale: lang, hasTouch: true, isMobile: true }), p = await cx.newPage(), errori = []; p.on('pageerror', (e) => errori.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await p.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 });
    await p.evaluate(() => {
      window.A = window.__k.app; const d = A.draw.bind(A); A.draw = (v) => { window.V = v; d(v); };
      const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
      // l'immagine appena disegnata, rimpicciolita a w × h: luminosità di ogni casella
      window.guarda = (w, h) => { cv.width = w; cv.height = h; cx.drawImage(A.canvas, 0, 0, w, h); const q = cx.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) o[i] = 0.3 * q[4 * i] + 0.59 * q[4 * i + 1] + 0.11 * q[4 * i + 2]; return o; };
      window.media = (x) => x.reduce((a, b) => a + b, 0) / x.length; window.diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
      window.vai = (id, k, opz = {}) => { const o = A.find(id), v = A.buchi.vista(o, A.jd); A.nav.jumpTo(o, (k ?? o.bh.d.vista.k) * o.bh.rs, opz.yaw ?? v.yaw, opz.pitch ?? v.pitch); return o; };
    });
    await fai(p, ok);
  } catch (e) { ok(false, 'la prova si è fermata', String(e).slice(0, 380)); }
  ok(!errori.length, 'nessun errore', errori.slice(0, 3)); await cx.close(); return righe.join('\n');
}

// ------------------------------------------------------------------------------------------------ i numeri scritti nei testi sono quelli che escono dai dati, e la luce si piega come deve
async function conti() {
  const righe = [], ok = (c, m, nota = '') => { if (!c) male++; righe.push(`${c ? '  ok  ' : '  NO  '}conti: ${m}${c ? '' : '  → ' + JSON.stringify(nota)}`); }, D = await import(url.pathToFileURL(path.join(ROOT, 'js/buchidati.js')).href), an = fs.readFileSync(path.join(ROOT, 'js/anatomia.js'), 'utf8');
  const nota = (id) => an.match(new RegExp(id + ": S\\('Un giro al bordo interno del disco dura (\\d+) ([a-z ]+)\\. Qui, (\\d+) secondi")), in_ = { minuti: 60, giorni: 86400, 'millesimi di secondo': 1e-3 }, giri = ['sgra', 'm87bh', 'cygx1'].map((id) => { const n = nota(id); return [id, n && +n[1], n && D.giroVero(id) / in_[n[2]], n && +n[3] === D.BUCHI[id].giro]; });
  ok(giri.every(([, a, b, c]) => a && Math.abs(a - b) < 0.06 * a && c), `la durata di un giro scritta è quella vera (${giri.map(([id, a, b]) => `${id} ${a} ≈ ${b && b.toFixed(1)}`).join(', ')})`, giri);
  const e = D.immagine(1e-6, 1e6, Math.PI), teo = Math.sqrt(2 * 1e6 / (1e6 * 2e6)); ok(Math.abs(e / teo - 1) < 0.01, `l’anello di Einstein è grande quanto previsto (${(e * 1e3).toFixed(4)} invece di ${(teo * 1e3).toFixed(4)} millesimi di radiante)`, [e, teo]);
  const o = D.immagine(1 / 40, 30, Math.PI * 3.98), om = Math.asin(1.5 * Math.sqrt(3) * Math.sqrt(1 - 1 / 40) / 40); ok(o > om && o < om * 1.003, 'la luce che gira quasi due volte attorno arriva dal bordo dell’ombra', [o, om]); return righe.join('\n');
}

// ------------------------------------------------------------------------------------------------ l'immagine
const immagine = async (p, ok) => {
  await p.evaluate(() => { window.__k.pause(true); document.querySelector('#hud').style.visibility = 'hidden'; A.playing = false; });
  const om = await p.evaluate(() => [60, 30, 15].map((k) => {
    vai('gaiabh3', k); for (let i = 0; i < 3; i++) A.step(0.01); const D = A.buchi.D, W = A.canvas.width, H = A.canvas.height, q = guarda(W, H), c = A.buchi.v, P = V.proj, d = (a) => c[0] * a[0] + c[1] * a[1] + c[2] * a[2], z = -d(V.back);
    const x = (d(V.right) * P[0] / z * 0.5 + 0.5) * W, y = (0.5 - d(V.up) * P[1] / z * 0.5) * H, R = [];      // dal centro verso fuori, in 48 direzioni, fino alla prima luce
    for (let a = 0; a < 48; a++) { let r = 2; for (; r < W; r += 0.25) { const X = Math.round(x + r * Math.cos(a * Math.PI / 24)), Y = Math.round(y + r * Math.sin(a * Math.PI / 24)); if (X < 0 || Y < 0 || X >= W || Y >= H || q[Y * W + X] > 26) break; } R.push(r); }
    R.sort((a, b) => a - b); return { D: +D.toFixed(1), visto: +R[24].toFixed(1), atteso: +(Math.tan(Math.asin(1.5 * Math.sqrt(3) * Math.sqrt(1 - 1 / D) / D)) * P[1] * H / 2).toFixed(1) };
  }));
  ok(om.every((o) => Math.abs(o.visto - o.atteso) < 1.5 + 0.02 * o.atteso), `l’ombra è grande quanto prevede la relatività (${om.map((o) => `${o.visto} px invece di ${o.atteso}`).join(', ')})`, om);
  const g = await p.evaluate(() => {
    const out = {}; for (const id of ['sgra', 'm87bh', 'cygx1', 'gaiabh3']) { vai(id); A.buchi.t = 30; A.playing = false; for (let i = 0; i < 3; i++) A.step(0.01); const a = guarda(90, 195); A.step(0.5); const b = guarda(90, 195); A.playing = true; A.step(0.5); const c = guarda(90, 195); A.playing = false; out[id] = [diff(a, b), diff(b, c), media(a)].map((x) => +x.toFixed(2)); }
    return out;
  });
  ok(['sgra', 'm87bh', 'cygx1'].every((k) => g[k][1] > 0.5), `il disco gira (${['sgra', 'm87bh', 'cygx1'].map((k) => g[k][1]).join(', ')})`, g); ok(Object.values(g).every((x) => x[0] < 0.05), 'in pausa l’immagine è ferma', g);
  const dop = await p.evaluate(() => {
    const lati = () => { const w = 90, h = 195, q = guarda(w, h), c = A.buchi.v, P = V.proj, d = (a) => c[0] * a[0] + c[1] * a[1] + c[2] * a[2], z = -d(V.back), x = (d(V.right) * P[0] / z * 0.5 + 0.5) * w, y = (0.5 - d(V.up) * P[1] / z * 0.5) * h; let s = 0, e = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (Math.abs(j - y) < 22) { if (i < x) s += q[j * w + i]; else e += q[j * w + i]; } return Math.max(s, e) / Math.min(s, e); }, out = {};
    for (const id of ['sgra', 'm87bh', 'cygx1']) { vai(id); A.buchi.doppler = 1; for (let i = 0; i < 3; i++) A.step(0.001); const a = lati(); A.ui.anat.senza = true; A.buchi.update(V, 0, A.jd, A.galaxy.viewInv); const f = A.buchi.doppler; Object.defineProperty(A.buchi, 'doppler', { get: () => 0, set() {}, configurable: true }); A.step(0.001); const b = lati(); delete A.buchi.doppler; A.buchi.doppler = 1; A.ui.anat.senza = false; out[id] = [+a.toFixed(2), +b.toFixed(2)]; void f; }
    return out;
  });
  ok(dop.sgra[0] > 1.5 && dop.m87bh[0] > 1.5 && dop.cygx1[0] > 1.05 && Object.values(dop).every((x) => x[1] < 1.2), `il lato che ci viene incontro è più luminoso, senza Doppler sono pari (${Object.entries(dop).map(([k, v]) => k + ' ' + v.join(' → ')).join(', ')})`, dop);
  const q = await p.evaluate(() => { const out = {}; for (const Q of ['essenziale', 'equilibrata', 'cinema', 'ultra']) { A.setQuality(Q); for (const id of ['sgra', 'cygx1', 'gaiabh3']) { vai(id); for (let i = 0; i < 2; i++) A.step(0.01); (out[id] = out[id] || []).push(+media(guarda(90, 195)).toFixed(1)); } } A.setQuality('equilibrata'); return { out, gl: A.R.gl.getContext().getError() }; });
  ok(!q.gl && Object.values(q.out).every((x) => Math.min(...x) > 1.5 && Math.max(...x) / Math.min(...x) < 2), `le quattro qualità si vedono e si somigliano (${Object.values(q.out).map((x) => x.join('/')).join(', ')})`, q);
};
// volando verso un buco nero, il primo fotogramma in cui compare non deve bloccare tutto: la scheda grafica si prepara durante il volo (senza, qui erano 0,9 secondi)
const volo = async (p, ok) => {
  const r = await p.evaluate(async () => {
    window.__k.pause(true); A.R.forceSize = { w: 180, h: 390 }; A.R.resize(true); const gl = A.R.gl.getContext(), px = new Uint8Array(4), passo = (d) => { const t = performance.now(); A.step(d); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; }, B = A.buchi;
    const prima = !!B.mesh; A.fly(A.find('sgra')); passo(0.01); const t0 = performance.now(); while (B.prep && performance.now() - t0 < 6000) await new Promise((y) => setTimeout(y, 20)); const pronto = !!B.mesh && !B.prep && B.mix === 0;
    while (A.nav.flight && A.nav.flight.t < 0.84) A.nav.update(0.05, 0.46);      // il grosso del viaggio, senza disegnare: il buco nero non si vede ancora
    const d = []; let k = -1; for (let i = 0; i < 400 && (k < 0 || d.length < k + 7); i++) { d.push(passo(1 / 30)); if (k < 0 && B.mix > 0) k = d.length - 1; await new Promise((y) => setTimeout(y, 0)); } const dopo = d.slice(k + 1).sort((a, b) => a - b); return { prima, pronto, primo: Math.round(d[k]), dopo: Math.round(dopo[dopo.length >> 1]), k };
  });
  ok(!r.prima && r.pronto && r.k >= 0 && r.primo < 3 * r.dopo + 60, `in volo il primo fotogramma non blocca (${r.primo} ms, i seguenti ${r.dopo})`, r);
};
// da lontanissimo fino all'arrivo, a piccoli passi: il cambiamento fra un'immagine e la seguente non ha scalini
const zoom = (ids) => async (p, ok) => {
  await p.evaluate(() => { window.__k.pause(true); A.playing = false; A.R.forceSize = { w: 180, h: 390 }; A.R.resize(true); A.ui.frame = () => {}; });
  for (const id of ids) {
    const r = await p.evaluate((id) => { const o = A.find(id), k1 = o.bh.d.vista.k, k0 = Math.max(9000, 260 * (o.bh.sistema || 0) / o.bh.rs), N = Math.ceil(Math.log(k0 / k1) / 0.075), v = A.buchi.vista(o, A.jd), out = []; let a = null; for (let i = 0; i <= N; i++) { vai(id, k1 * Math.pow(k0 / k1, 1 - i / N), v); A.step(0.001); if (!i) A.step(0.001); const b = guarda(30, 65); if (a) out.push([+diff(a, b).toFixed(2), +A.buchi.mix.toFixed(2), +media(b).toFixed(1)]); a = b; } return out; }, id);
    const d = r.map((x) => x[0]), salti = d.map((x, i) => { const v = d.slice(Math.max(0, i - 4), i + 5).filter((_, j) => j !== Math.min(4, i)).sort((a, b) => a - b); return x / (v[v.length >> 1] + 0.6); }), peggio = salti.indexOf(Math.max(...salti));
    ok(salti[peggio] < 3 && r[r.length - 1][1] === 1, `avvicinandosi a ${id} niente salta (${r.length} passi, il peggiore ${salti[peggio].toFixed(1)} volte i vicini)`, { peggio, attorno: r.slice(Math.max(0, peggio - 3), peggio + 4) });
  }
};

// ------------------------------------------------------------------------------------------------ l'interfaccia, con l'app che gira
const schermo = (extra) => async (p, ok) => {
  await p.evaluate(() => {
    A.setQuality('essenziale'); A.R.autoScale = 0.5; A.R.resize(true); const cx = A.ui.cx, P = CanvasRenderingContext2D.prototype, D = A.ui.anat._disegna.bind(A.ui.anat);      // le targhette e i punti disegnati nell'ultimo fotogramma
    A.ui.anat._disegna = (v, it) => { const T = [], O = []; cx.roundRect = (x, y, l, h, r) => { T.push([x, y, x + l, y + h]); return P.roundRect.call(cx, x, y, l, h, r); }; cx.arc = (x, y, r, a, b) => { if (r > 3 && r < 4.5) O.push([x, y]); return P.arc.call(cx, x, y, r, a, b); }; D(v, it); delete cx.roundRect; delete cx.arc; window.T = T; window.O = O; };
    const r = (e) => { if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; };
    window.attesa = (ms) => new Promise((y) => setTimeout(y, ms)); window.finche = async (f, ms = 9000) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await attesa(50); return !!f(); };
    window.arriva = async (id) => { A.ui.select(A.find(id), A.catalog.get(id)); A.fly(A.find(id)); await attesa(60); for (let i = 0; i < 400 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH); return finche(() => A.ui.anat.it && A.ui.anat.it.id === id && !A.nav.flight); };
    window.urti = () => { const K = { cartiglio: r(document.querySelector('#chip')), scala: r(document.querySelector('#ruler')), bottoni: r(document.querySelector('#fabs')), 'freccia sinistra': r(document.querySelector('#lato-scala')), 'freccia destra': r(document.querySelector('#lato-bottoni')), tempo: r(document.querySelector('#timebar')) }, out = [], tocca = (a, b) => a[0] < b[2] - 1 && a[2] > b[0] + 1 && a[1] < b[3] - 1 && a[3] > b[1] + 1; document.querySelectorAll('#crumbs .cr, #top button').forEach((e) => { K[e.textContent || e.id || 'in alto'] = r(e); });
      T.forEach((t, i) => { if (t[0] < 0 || t[1] < 0 || t[2] > innerWidth || t[3] > innerHeight) out.push(`targhetta ${i} fuori dallo schermo`); T.slice(i + 1).forEach((u, j) => { if (tocca(t, u)) out.push(`targhette ${i} e ${i + 1 + j}`); }); for (const k in K) if (K[k] && tocca(t, K[k])) out.push(`targhetta ${i} e ${k}`); O.forEach((o) => { if (o[0] > t[0] && o[0] < t[2] && o[1] > t[1] && o[1] < t[3]) out.push(`targhetta ${i} sopra un punto`); }); });
      return [...new Set(out)]; };
  });
  for (const id of ['sgra', 'm87bh', 'cygx1', 'gaiabh3']) {
    const r = await p.evaluate(async (id) => { const c = await arriva(id); window.T = []; document.querySelector('#bh-nomi').click(); const via = await finche(() => T.length && A.ui.anat.a === 1 && A.ui.lati.via('scala') && A.ui.lati.via('bottoni')); await attesa(420); return { c, via, n: new Set(O.map((o) => o.map(Math.round).join())).size, u: urti() }; }, id), minimo = id === 'gaiabh3' ? 1 : p.viewportSize().height < 400 ? 3 : 4;
    ok(r.c && r.via && r.n >= minimo && !r.u.length, `anatomia di ${id}: ${r.n} nomi, nessuno copre niente`, r);
    const s = await p.evaluate(async () => { document.querySelector('#bh-nomi').click(); return finche(() => A.ui.anat.a === 0 && !A.ui.lati.via('scala') && !A.ui.lati.via('bottoni')); }); ok(s, `${id}: chiusa l’anatomia, la scala e i bottoni tornano`);
  }
  if (!extra) return;
  const B = await p.evaluate(async () => { const prima = document.documentElement.dataset.identity; document.documentElement.dataset.identity = 'B'; A.ui.lati.larghezza(); await arriva('sgra'); window.T = []; document.querySelector('#bh-nomi').click(); await finche(() => T.length && A.ui.anat.a === 1); await attesa(700); const u = urti(), n = T.length; document.querySelector('#bh-nomi').click(); document.documentElement.dataset.identity = prima || 'A'; A.ui.lati.larghezza(); await attesa(400); return { u, n }; }); ok(B.n >= 4 && !B.u.length, `anatomia con l’altro aspetto: ${B.n} nomi, nessuno copre niente`, B);
  const f = await p.evaluate(async () => {
    await arriva('m87bh'); const c = document.querySelector('#c'), out = {}; document.querySelector('#bh-foto').click(); await attesa(80); for (let i = 0; i < 400 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH);
    out.sfoca = await finche(() => /blur/.test(c.style.filter) && A.buchi.foto === 1 && A.ui.lati.via('scala')); A.nav.yaw += 0.4; out.torna = await finche(() => !c.style.filter && A.buchi.foto === 0 && !A.ui.lati.via('scala'));
    document.querySelector('#bh-senza').click(); out.senza = await finche(() => A.buchi.doppler === 0); out.nota = document.querySelector('.bh-nota').textContent.slice(0, 24); A.ui.select(A.find('earth'), A.catalog.get('earth')); A.goto('earth', undefined, 0.6, 0.3); out.via = await finche(() => document.querySelector('#chip-bh').hidden && A.buchi.doppler === 1 && !A.ui.anat.it); return out;
  });
  ok(f.sfoca && f.torna, '«Come nella foto» sfoca; girando la vista torna tutto com’era', f); ok(f.senza && /^Senza effetto/.test(f.nota), '«Senza Doppler» spegne l’effetto e lo spiega', f); ok(f.via, 'andando altrove i tasti spariscono e il disco torna quello vero', f);
  const v = await p.evaluate(async () => {
    const { TOURS } = await import(location.origin + '/js/tours.js'), { SCENES } = await import(location.origin + '/js/calm.js'), tr = TOURS.find((x) => x.steps.some((s) => s.to === 'sgra')), out = {}; A.ui.clearSel(); A.tours.start(tr); A.tours.auto = false; clearTimeout(A.tours.timer); A.tours._go(tr.steps.findIndex((s) => s.to === 'sgra')); await attesa(60); for (let i = 0; i < 400 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH);
    out.viaggio = await finche(() => A.buchi.attivo && A.buchi.attivo.id === 'sgra' && A.buchi.mix === 1); await attesa(300); out.senzaTasti = document.querySelector('#chip-bh').hidden || !document.querySelector('#chip').getClientRects().length; A.tours.stop(true);
    A.calm._begin(); await attesa(200); A.calm._scene(SCENES.findIndex((s) => s.to === 'sgra')); await attesa(60); for (let i = 0; i < 400 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH); out.calma = await finche(() => A.buchi.attivo && A.buchi.attivo.id === 'sgra' && A.buchi.mix === 1); out.calmaTasti = !A.ui.anat.it; A.calm.exit(); return out;
  });
  ok(v.viaggio && v.senzaTasti && v.calma && v.calmaTasti, 'nel viaggio e nella contemplazione il buco nero c’è, i tasti no', v);
};

// la voce: dal titolo all'ultima riga della scheda c'è sempre la registrazione, e ogni tasto fa partire quella del testo che si illumina
const voce = async (p, ok) => {
  const suoni = []; p.on('request', (r) => { const m = /voce\/it\/(\w+)\.mp3/.exec(r.url()); if (m) suoni.push(m[1]); });
  await p.evaluate(async () => { A.draw = () => {}; window.finche = async (f, ms = 9000) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await new Promise((y) => setTimeout(y, 50)); return !!f(); }; const { blocchi, speakable, chiave } = await import(location.origin + '/js/voci.js'); window.K = (t) => chiave(speakable(blocchi(t)[0], 'it')); window.suona = (ms) => finche(() => A.rigel._speaking && A.rigel._live && A.rigel.audio.currentTime > 0.15, ms); });       // non basta che la lettura sia partita: il suono deve andare avanti
  for (const id of ['sgra', 'm87bh', 'cygx1', 'gaiabh3']) {
    const r = await p.evaluate(async (id) => {
      const g = A.rigel, o = A.catalog.ensure(id); await g.cardsReady(); A.ui.select(o, A.catalog.get(id)); await A.ui.openSheet(); const c = document.querySelector('#sheet-body .card'), n = g.cardNodes(c), v = n.filter((x) => x.sec === 'vista').map((x) => x.n);
      const tasto = await finche(() => c.querySelector('.sec[data-sec="vista"] .sec-listen')), out = { pezzi: n.length, letti: g._recRun(n), ordine: [...new Set(n.map((x) => x.sec))].slice(0, 3).join(), etichette: n.filter((x) => x.n.querySelector('.badge')).length, tasto, tutta: !document.querySelector('#sheet-body .card-head .rg-listen').hidden, muti: [...c.querySelectorAll('.sec')].filter((s) => n.some((x) => s.contains(x.n)) && !s.querySelector('.sec-listen')).length, k: K(v[0].textContent) };
      c.querySelector('.sec[data-sec="vista"] .sec-listen').click(); out.parla = await suona() && v[0].classList.contains('rg-read'); g.stop(); A.ui.closeSheet(); return out;
    }, id);
    ok(r.letti[0] === 0 && r.letti[1] === r.pezzi && r.tutta && !r.muti, `${id}: Rigel legge tutta la scheda, ${r.pezzi} pezzi`, r); ok(r.ordine === 'title,lead,vista' && !r.etichette && r.tasto && r.parla && suoni.includes(r.k), `${id}: «Che cosa stai vedendo» si legge dopo il riassunto e ha il suo altoparlante`, { ...r, suoni: suoni.slice(-3) });
  }
  for (const [q, dice] of [['Che cos’è l’anello di fotoni?', 'anello di fotoni'], ['Che cos’è un anello di Einstein?', 'anello di Einstein'], ['Che cos’è l’effetto Doppler?', 'corno'], ['Che cosa c’è dentro un buco nero?', 'singolarità']]) {
    const r = await p.evaluate(async ([q, dice]) => { A.ask.open(); await A.ask.ask(q); const t = [...document.querySelectorAll('.ask-a .ask-txt p:not(.ask-note)')].map((x) => x.textContent).find((x) => x.includes(dice)) || ''; const parla = await suona(4000); A.rigel.stop(); return { k: t && K(t), parla }; }, [q, dice]);
    ok(r.k && r.parla && suoni.includes(r.k), `«${q}» Rigel risponde a voce`, { ...r, suoni: suoni.slice(-3) });
  }
};

(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y)); const t0 = Date.now(), out = [await conti()];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  if (!solo || solo === 'immagine') out.push(...await Promise.all([pagina(b, 'immagine', 360, 780, 'it-IT', immagine), pagina(b, 'da lontano', 360, 780, 'it-IT', zoom(['sgra', 'm87bh', 'cygx1'])), pagina(b, 'da lontano', 360, 780, 'it-IT', async (p, ok) => { await volo(p, ok); await zoom(['gaiabh3'])(p, ok); })]));
  if (!solo || solo === 'voce') out.push(await pagina(b, 'voce', 360, 780, 'it-IT', voce));
  if (!solo || solo === 'schermo') out.push(...await Promise.all([pagina(b, '360×780', 360, 780, 'it-IT', schermo(true)), pagina(b, '360×655 en', 360, 655, 'en-GB', schermo()), pagina(b, '780×360', 780, 360, 'it-IT', schermo()), pagina(b, '320×568', 320, 568, 'it-IT', schermo())]));
  console.log(out.join('\n')); await b.close(); srv.close(); console.log((male ? `\n${male} cose non vanno` : '\ntutto a posto') + ` (${Math.round((Date.now() - t0) / 1000)} s)`); process.exit(male ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
