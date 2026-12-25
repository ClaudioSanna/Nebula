#!/usr/bin/env node
/* Stelle di neutroni, supernova 1987A e quasar 3C 273, nell'app vera. I conti: la luce che gira attorno alla stella contro l'integrale fatto per esteso, i tempi degli anelli e della luce contro quelli misurati, i numeri scritti nelle note.
 * L'immagine: la stella è grande quanto dice la relatività e gira (in pausa no), avvicinandosi da lontano niente salta, ogni giorno della supernova si vede, le quattro qualità si somigliano. L'interfaccia: i nomi delle parti
 * stanno fermi mentre la stella gira, e non si coprono; i tasti fanno quello che dicono, il tempo della supernova si scorre e poi torna quello di prima. La voce: Rigel legge tutta la scheda. Le parti girano insieme: circa due minuti; con il nome di una parte, meno di uno. Serve Playwright.
 * Uso: node tools/kosmico/prova-estremi.cjs [cartella di Kosmico] [conti | immagine | lontano | nomi | schermo | tempo | voce, anche più d'una separate da virgole]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico')), solo = (process.argv[3] || '').split(',').filter(Boolean);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const STELLE = ['j0030', 'crab-pulsar', 'vela-pulsar', 'psr1748ad', 'psr1919', 'sgr1806', 'geminga'], TUTTI = [...STELLE, 'sn1987a', '3c273']; let male = 0;
async function pagina(b, nome, w, h, lang, fai) {
  const righe = [], ok = (c, m, nota = '') => { if (!c) male++; righe.push(`${c ? '  ok  ' : '  NO  '}${nome}: ${m}${c ? '' : '  → ' + (typeof nota === 'string' ? nota : JSON.stringify(nota)).slice(0, 600)}`); };
  const cx = await b.newContext({ viewport: { width: w, height: h }, locale: lang, hasTouch: true, isMobile: true }), p = await cx.newPage(), errori = []; p.on('pageerror', (e) => errori.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await p.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 });
    await p.evaluate(() => {
      window.A = window.__k.app; const d = A.draw.bind(A); A.draw = (v) => { window.V = v; d(v); }; window.attesa = (ms) => new Promise((y) => setTimeout(y, ms)); window.finche = async (f, ms = 9000) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await attesa(50); return !!f(); };
      const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
      window.guarda = (w = 90, h = 195) => { cv.width = w; cv.height = h; cx.drawImage(A.canvas, 0, 0, w, h); const q = cx.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) o[i] = 0.3 * q[4 * i] + 0.59 * q[4 * i + 1] + 0.11 * q[4 * i + 2]; return o; };
      window.media = (x) => x.reduce((a, b) => a + b, 0) / x.length; window.diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; }; window.gl = () => A.R.gl.getContext().getError();
      window.giorno = (g) => { A.jd = 2446849.816 + g; A.playing = false; A.supernova.tempo(A); A.updatePlaces(); };
      window.vai = (id, k = 1) => { const o = A.catalog.ensure(id); A.updatePlaces(); const v = o.mod.strato.vista(o, A.jd); A.nav.jumpTo(o, o.viewDist * k, v.yaw, v.pitch); return o; };
    });
    await fai(p, ok);
  } catch (e) { ok(false, 'la prova si è fermata', String(e).slice(0, 420)); }
  ok(!errori.length, 'nessun errore', errori.slice(0, 3)); await cx.close(); return righe.join('\n');
}

// ------------------------------------------------------------------------------------------------ i conti
async function conti() {
  const righe = [], ok = (c, m, nota = '') => { if (!c) male++; righe.push(`${c ? '  ok  ' : '  NO  '}conti: ${m}${c ? '' : '  → ' + JSON.stringify(nota).slice(0, 500)}`); }, E = await import(url.pathToFileURL(path.join(ROOT, 'js/estremidati.js')).href), src = fs.readFileSync(path.join(ROOT, 'js/estremi.js'), 'utf8'), n = (s) => +s.replace(',', '.');
  // la luce che parte dalla superficie con un angolo α dalla verticale e finisce lontano: di quanto gira. L'integrale esatto, con u = 1/r e un cambio di variabile che toglie la punta
  let peggio = 0; for (const id of STELLE) { const x = E.compatta(E.NEUTRONI[id]); for (let a = 5; a <= 85; a += 10) { const al = a * Math.PI / 180, b2 = Math.sin(al) ** 2 / (1 - x), N = 4000; let s = 0; for (let i = 0; i < N; i++) { const u = (i + 0.5) / N; s += 1 / Math.sqrt(1 / b2 - u * u * (1 - x * u)) / N; } const g = E.giroLuce(Math.cos(al), 1, x, 1e7)[0]; peggio = Math.max(peggio, Math.abs(g / s - 1)); } }
  ok(peggio < 0.01, `la luce attorno alla stella gira quanto deve (errore al massimo ${(peggio * 100).toFixed(2)} per cento)`, peggio);
  const giri = STELLE.map((id) => { const d = E.NEUTRONI[id], t = src.match(new RegExp(`'?${id}'?: S\\('([^']*)'`))[1], m = /Un giro dura ([\d,]+) millesimi di secondo\. Qui, ([\d,]+) secondi/.exec(t), v = /tempo reale: un giro ogni ([\d,]+) secondi/.exec(t); return [id, m ? Math.abs(n(m[1]) / 1000 / d.P - 1) < 0.02 && Math.abs(n(m[2]) - d.giro) < 0.3 : v && d.giro === d.P && Math.abs(n(v[1]) / d.P - 1) < 0.01]; });
  ok(giri.every((g) => g[1]), 'quanto dura un giro, scritto e disegnato', giri.filter((g) => !g[1])); const v = E.vEquatore(E.NEUTRONI.psr1748ad); ok(v > 0.17 && v < 0.24 && E.vEquatore(E.NEUTRONI.psr1919) < 1e-3, `la più veloce corre a un quinto della luce (${v.toFixed(3)})`, v);
  const parte = STELLE.map((id) => E.visibile(E.compatta(E.NEUTRONI[id]))); ok(parte.every((p) => p > 0.65 && p < 0.85), `per via della gravità se ne vede fra il ${Math.round(Math.min(...parte) * 100)} e il ${Math.round(Math.max(...parte) * 100)} per cento`, parte);
  const i = 43 * Math.PI / 180, e = [Math.sin(i), 0, Math.cos(i)], ac = Array.from({ length: 360 }, (_, k) => E.accende([Math.cos(k * Math.PI / 180), Math.sin(k * Math.PI / 180), 0], e)), a0 = Math.min(...ac), a1 = Math.max(...ac); ok(a0 > 70 && a0 < 90 && a1 > 390 && a1 < 425, `l’anello si accende fra il giorno ${Math.round(a0)} e il ${Math.round(a1)} (misurato: circa 80 e 400)`, [a0, a1]);
  let mx = 0, g = 0; for (let T = 1; T < 1000; T++) if (E.splende(T) > mx) { mx = E.splende(T); g = T; } ok(g > 70 && g < 105, `è al massimo il giorno ${g} (maggio 1987)`, g); const mezzo = E.splende(300) / E.splende(377); ok(Math.abs(mezzo - 2) < 0.03, `poi si dimezza ogni 77 giorni (${mezzo.toFixed(2)})`, mezzo);
  let e2 = 0; for (let u = 0; u <= 1.0001; u += 0.01) e2 = Math.max(e2, Math.abs(E.rigaDa(E.giornoDa(u, 14550), 14550) - Math.min(u, 1))); ok(e2 < 1e-6, 'la riga del tempo va e torna allo stesso punto', e2); const q = E.QUASAR['3c273'], vk = E.vKeplero(q, q.nubi); ok(vk > 2500 && vk < 4000, `le nubi del quasar girano a circa 3.000 km al secondo (${Math.round(vk)})`, vk); return righe.join('\n');
}

// ------------------------------------------------------------------------------------------------ l'immagine
const immagine = async (p, ok) => {
  await p.evaluate(() => { window.__k.pause(true); document.querySelector('#hud').style.visibility = 'hidden'; A.playing = false; });
  const s = await p.evaluate(async (ids) => { const { bordo } = await import('/js/estremidati.js'), out = [], anat = A.ui.anat.frame; A.setQuality('essenziale'); A.ui.anat.frame = () => {}; let cielo = null;      // conta solo la stella: niente campo (i tasti lo rimetterebbero) e niente cielo dietro, che la gravità addensa in un anello chiaro
    for (const id of ids) { const o = vai(id), m = o.mod.strato; m.campo = 0; m.gravita = 1; o.mod.fase = 1; for (let i = 0; i < 3; i++) { m.campo = 0; A.step(0.001); if (!cielo) { cielo = m.u.uCielo.value; cielo.set(0, 0, 0, 0); cielo.set = () => cielo; } } const W = A.canvas.width, H = A.canvas.height, q = guarda(W, H), P = V.proj, c = m.v, d = (a) => c[0] * a[0] + c[1] * a[1] + c[2] * a[2], z = -d(V.back), x = (d(V.right) * P[0] / z * 0.5 + 0.5) * W, y = (0.5 - d(V.up) * P[1] / z * 0.5) * H, R = [], at = Math.tan(bordo(o.mod.x, m.D)) * P[1] * H / 2, dentro = []; for (let j = -36; j <= 36; j++) for (let i = -36; i <= 36; i++) if (Math.hypot(i, j) < 36) dentro.push(q[Math.round(y + j * at / 42) * W + Math.round(x + i * at / 42)]); const C = media(dentro);
      for (let a = 0; a < 48; a++) { let r = W * 0.49; for (; r > 2; r -= 0.25) { const X = Math.round(x + r * Math.cos(a * Math.PI / 24)), Y = Math.round(y + r * Math.sin(a * Math.PI / 24)); if (q[Y * W + X] > 0.5 * C) break; } R.push(r); } R.sort((a, b) => a - b); out.push({ id, D: +m.D.toFixed(1), visto: +R[24].toFixed(1), atteso: +at.toFixed(1), C: Math.round(C) }); m.campo = 1; }
    A.ui.anat.frame = anat; delete cielo.set; A.setQuality('equilibrata'); return out; }, STELLE);
  ok(s.every((o) => Math.abs(o.visto - o.atteso) < 2 + 0.03 * o.atteso), `ogni stella è grande quanto prevede la relatività (${s.map((o) => `${o.visto} px invece di ${o.atteso}`).join(', ')})`, s);
  const g = await p.evaluate((ids) => { const out = {}; for (const id of ids) { if (id === 'sn1987a') giorno(14500); const o = vai(id), m = o.mod.strato; m.campo = 1; A.playing = false; for (let i = 0; i < 3; i++) A.step(0.01); const a = guarda(); A.step(0.4); const b = guarda(); A.playing = true; for (let i = 0; i < 3; i++) A.step(0.25); const c = guarda(); A.playing = false; out[id] = [+diff(a, b).toFixed(3), +diff(b, c).toFixed(2), +media(c).toFixed(1), gl()]; } return out; }, TUTTI);
  ok(Object.values(g).every((x) => x[2] > 3 && x[2] < 120 && !x[3]), `si vedono tutti (luminosità ${Object.values(g).map((x) => x[2]).join(', ')})`, g); ok(STELLE.concat('3c273').every((k) => g[k][1] > 0.15), 'le stelle e le nubi del quasar girano', g); ok(Object.values(g).every((x) => x[0] < 0.4), 'in pausa l’immagine è ferma', g);
  const d = await p.evaluate(() => { const out = []; for (const t of [-5, 0.105, 1, 40, 87, 160, 300, 700, 5200, 8300, 14500]) { giorno(t); vai('sn1987a'); for (let i = 0; i < 2; i++) A.step(0.01); out.push([t, +media(guarda()).toFixed(1), gl()]); } return out; }); ok(d.every((x) => x[1] > 2 && x[1] < 150 && !x[2]), `la supernova, da cinque giorni prima a oggi (luminosità ${d.map((x) => x[1]).join(', ')})`, d);
  const q = await p.evaluate(() => { const out = {}; for (const Q of ['essenziale', 'equilibrata', 'cinema', 'ultra']) { A.setQuality(Q); for (const id of ['j0030', 'sn1987a', '3c273']) { if (id === 'sn1987a') giorno(14500); vai(id); for (let i = 0; i < 2; i++) A.step(0.001); (out[id] = out[id] || []).push(+media(guarda()).toFixed(1)); } } A.setQuality('equilibrata'); return { out, gl: gl() }; });
  ok(!q.gl && Object.values(q.out).every((x) => Math.min(...x) > 1.5 && Math.max(...x) / Math.min(...x) < 2.4), `le quattro qualità si somigliano (${Object.values(q.out).map((x) => x.join('/')).join(', ')})`, q);
};
// da lontano fino all'arrivo, a piccoli passi: il cambiamento fra un'immagine e la seguente non ha scalini
const lontano = (ids) => async (p, ok) => {
  await p.evaluate(() => { window.__k.pause(true); A.playing = false; A.R.forceSize = { w: 180, h: 390 }; A.R.resize(true); A.ui.frame = () => {}; });
  for (const id of ids) {
    const r = await p.evaluate(async (id) => { if (id === 'sn1987a') giorno(14500); const o = vai(id), m = o.mod.strato; m.prepara(A.R); await finche(() => m.mesh && !m.prep); const k0 = id === '3c273' ? 400 : id === 'sn1987a' ? 900 : 4000, N = Math.ceil(Math.log(k0) / 0.09), out = []; let a = null; for (let i = 0; i <= N; i++) { vai(id, Math.pow(k0, 1 - i / N)); A.step(0.0005); if (!i) A.step(0.0005); const b = guarda(60, 130); if (a) out.push([+diff(a, b).toFixed(2), +m.mix.toFixed(2)]); a = b; } return out; }, id);
    const d = r.map((x) => x[0]), salti = d.map((x, i) => { const v = d.slice(Math.max(0, i - 4), i + 5).filter((_, j) => j !== Math.min(4, i)).sort((a, b) => a - b); return x / (v[v.length >> 1] + 0.8); }), peggio = salti.indexOf(Math.max(...salti)); ok(salti[peggio] < 3.2 && r[r.length - 1][1] === 1, `avvicinandosi a ${id} niente salta (${r.length} passi, il peggiore ${salti[peggio].toFixed(1)} volte i vicini)`, { peggio, attorno: r.slice(Math.max(0, peggio - 3), peggio + 4) });
  }
};

// ------------------------------------------------------------------------------------------------ i nomi delle parti mentre tutto gira: tempo finto, venti fotogrammi al secondo; tutto si calcola, ma la scheda grafica non disegna
// da soli (la stella fa un giro e mezzo): ogni nome ha il suo posto e lo tiene. Col dito (la vista gira, poi si ferma): si spostano, ma non si attraversano mai. Anche i buchi neri
const nomi = (ids, dito) => async (p, ok) => {
  for (const id of ids) {
    const r = await p.evaluate(async ([id, dito]) => {
      const an = A.ui.anat, raf = window.requestAnimationFrame, cx = A.ui.cx, P = CanvasRenderingContext2D.prototype, e = A.catalog.get(id), o = A.catalog.ensure(id), FPS = 20; let T = [];
      A.setQuality('essenziale'); A.R.autoScale = 0.12; A.R.resize(true); A.ui.select(o, e); A.fly(o); await attesa(60); for (let i = 0; i < 400 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH); await finche(() => an.it && an.it.id === id && !A.nav.flight, 15000); await attesa(400);
      cx.roundRect = (x, y, l, h, r) => { if (cx.globalAlpha > 0.08) T.push([x, y, x + l, y + h]); return P.roundRect.call(cx, x, y, l, h, r); }; window.requestAnimationFrame = () => 0; await attesa(120); const G = A.R.gl, render = G.render; G.render = () => {}; let t = A.last, urti = 0, max = 0, n = 0; if (!an.on) document.querySelector('#bh-nomi').click();
      const passo = () => { T = []; t += 1000 / FPS; A.frame(t); n = Math.max(n, T.length); T.forEach((a, i) => T.slice(i + 1).forEach((b) => { const X = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), Y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (X > 1 && Y > 1) { urti++; max = Math.max(max, Math.round(Y)); } })); }, posti = new Map(), cambi = [];
      const giro = dito ? 0 : 1.5 * Math.max(an.it.d.giro, 16); for (let i = 0; i < FPS * (dito ? 5 : 5 + giro); i++) {
        if (dito) { A.nav.yaw += 0.7 / FPS; A.nav.pitch = 0.5 * Math.sin(i / 22); } passo(); if (i % 60 === 0) await attesa(0);
        if (!dito && i > 5 * FPS) for (const a of an.fermi.nomi.values()) if (a.vivo && a.posto && a.f > 0.3) { const q = `${a.destra} ${Math.round(a.y)}`; if (posti.has(a.k) && posti.get(a.k) !== q) cambi.push(`${a.k} ${(i / FPS).toFixed(1)}`); posti.set(a.k, q); }
      }
      if (dito) for (let i = 0; i < FPS * 3; i++) passo(); const vivi = an.fermi ? [...an.fermi.nomi.values()].filter((a) => a.vivo && a.posto) : [], coperti = dito && an.fermi ? vivi.filter((a) => T.some((q) => a.p[0] > q[0] && a.p[0] < q[2] && a.p[1] > q[1] && a.p[1] < q[3])).map((a) => a.k) : [];
      delete cx.roundRect; G.render = render; window.requestAnimationFrame = raf; A.last = 0; document.querySelector('#bh-nomi').click(); A.frame(performance.now()); await attesa(100); return { n, urti, max, cambi, coperti };
    }, [id, dito]);
    if (dito) ok(r.n >= 2 && !r.urti && !r.coperti.length, `${id}: girando la vista col dito i nomi non si attraversano, e alla fine nessuno copre il punto di un altro`, r);
    else ok(r.n >= 4 && !r.urti && !r.cambi.length, `${id}: per un giro e mezzo ${r.n} nomi stanno fermi, e si muovono solo le linee`, r);
  }
};

// ------------------------------------------------------------------------------------------------ l'interfaccia, con l'app che gira
const schermo = (extra) => async (p, ok) => {
  await p.evaluate(() => {
    A.setQuality('essenziale'); A.R.autoScale = 0.5; A.R.resize(true); const cx = A.ui.cx, P = CanvasRenderingContext2D.prototype, D = A.ui.anat._altri.bind(A.ui.anat);      // le targhette disegnate nell'ultimo fotogramma
    A.ui.anat._altri = (v, it, altro) => { const T = []; cx.roundRect = (x, y, l, h, r) => { T.push([x, y, x + l, y + h]); return P.roundRect.call(cx, x, y, l, h, r); }; D(v, it, altro); delete cx.roundRect; window.T = T; };
    const r = (e) => { if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, tocca = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
    window.arriva = async (id) => { const e = A.catalog.get(id), o = A.catalog.ensure(id); A.ui.select(o, e); A.fly(o); await attesa(60); for (let i = 0; i < 400 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH); return finche(() => A.ui.anat.it && A.ui.anat.it.id === id && !A.nav.flight, 15000); };
    window.urti = () => { const K = { cartiglio: r(document.querySelector('#chip')), scala: r(document.querySelector('#ruler')), bottoni: r(document.querySelector('#fabs')), tempo: r(document.querySelector('#timebar')) }, out = []; document.querySelectorAll('.lato, #crumbs .cr, #top button').forEach((e) => { K[e.id || e.textContent || 'in alto'] = r(e); });
      T.forEach((t, i) => { if (t[0] < 0 || t[1] < 0 || t[2] > innerWidth || t[3] > innerHeight) out.push(`targhetta ${i} fuori dallo schermo`); T.slice(i + 1).forEach((u, j) => { if (tocca(t, u)) out.push(`targhette ${i} e ${i + 1 + j}`); }); for (const k in K) if (K[k] && tocca(t, K[k])) out.push(`targhetta ${i} e ${k}`); });
      const c = K.cartiglio; if (!c || c[0] < 0 || c[2] > innerWidth + 1 || c[3] > innerHeight + 1) out.push('cartiglio fuori'); for (const e of document.querySelectorAll('#chip-bh .pill')) { const q = r(e); if (q && (q[2] - q[0] < 40 || q[3] - q[1] < 30 || e.scrollWidth > e.clientWidth + 2)) out.push('tasto ' + e.id); } return [...new Set(out)]; };
  });
  for (const id of ['j0030', 'sgr1806', 'sn1987a', '3c273']) {
    const r = await p.evaluate(async (id) => { const c = await arriva(id); window.T = []; document.querySelector('#bh-nomi').click(); const su = await finche(() => T.length > 1 && A.ui.anat.a === 1 && A.ui.lati.via('scala') && A.ui.lati.via('bottoni')); await attesa(500); return { c, su, n: T.length, u: urti(), nota: document.querySelector('.bh-nota').textContent.length, libero: document.querySelector('#chip').getBoundingClientRect().top / innerHeight }; }, id);
    ok(r.c && r.su && r.n >= (p.viewportSize().height < 400 ? 2 : 3) && !r.u.length && r.nota > 30 && r.libero > 0.45, `${id}: ${r.n} nomi, nessuno copre niente, e il cartiglio lascia libero lo schermo (${Math.round(r.libero * 100)} per cento)`, r); await p.evaluate(async () => { document.querySelector('#bh-nomi').click(); await finche(() => A.ui.anat.a === 0); });
  }
  if (!extra) return;
  const t = await p.evaluate(async () => {
    const out = {}; await arriva('j0030'); const n = A.neutroni; document.querySelector('#ns-gravita').click(); out.senza = await finche(() => n.gravita < 0.02 && n.griglia > 0.5); out.nota = document.querySelector('.bh-nota').textContent; document.querySelector('#ns-gravita').click(); document.querySelector('#ns-campo').click(); out.campo = await finche(() => n.gravita > 0.98 && n.campo < 0.02); document.querySelector('#ns-campo').click(); out.torna = await finche(() => n.campo > 0.98);
    await arriva('3c273'); document.querySelector('#qs-vel').click(); await attesa(60); for (let i = 0; i < 400 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH); out.vel = await finche(() => A.quasar.velocita > 0.98); document.querySelector('#qs-vel').click(); document.querySelector('#qs-giu').click(); await attesa(60); for (let i = 0; i < 600 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH); out.giu = await finche(() => A.ui.anat.it && A.ui.anat.it.tipo === 'buco' && A.buchi.mix > 0.9, 15000);
    document.querySelector('#qs-giu').click(); await attesa(60); for (let i = 0; i < 600 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH); out.su = await finche(() => A.ui.anat.it && A.ui.anat.it.tipo === 'quasar', 15000); return out;
  });
  ok(t.senza && /^Se la gravità non piegasse/.test(t.nota) && t.campo && t.torna, '«Senza gravità» e «Campo magnetico» spengono, spiegano e riaccendono', t); ok(t.vel && t.giu && t.su, 'il quasar: le velocità, giù fino al buco nero e ritorno', t);
  const s = await p.evaluate(async () => { const out = {}; for (const [voce, id] of [['Stelle di neutroni', 'neutroni'], ['Supernove', 'supernove'], ['Quasar', 'quasar']]) { A.hub.open(); await attesa(350); const b = [...document.querySelectorAll('.kp button')].find((x) => x.textContent.startsWith(voce)); if (!b) { out[id] = 'manca'; continue; } b.click(); await attesa(450); const k = [...document.querySelectorAll('.kp .bh-card')], v = document.querySelector('.kp:last-child') || document.querySelector('.kp'); out[id] = [A.panels.top && A.panels.top.id, k.length, k.every((c) => c.getBoundingClientRect().width > 200)]; while (A.panels.top) A.panels.closeTop(); await attesa(300); } return out; });
  ok(s.neutroni[0] === 'neutroni' && s.neutroni[1] === 7 && s.supernove[1] >= 6 && s.quasar[1] >= 2 && Object.values(s).every((x) => x[2] === true), 'i tre pannelli di «Scopri» si aprono con tutte le loro voci', s);
};
// il tempo della supernova: si rivede, si scorre, si torna a oggi; andando via la data è quella di prima
const tempo = async (p, ok) => {
  const r = await p.evaluate(async () => {
    A.setQuality('essenziale'); A.R.autoScale = 0.5; A.R.resize(true); const out = {}, vivo = () => Math.abs(A.jd - (Date.now() / 864e5 + 2440587.5)) < 0.01 && A.playing && A.speed === 1, s = A.supernova, arr = async (o) => { await attesa(60); for (let i = 0; i < 400 && A.nav.flight; i++) A.nav.update(0.1, A.R.cssW / A.R.cssH); }; A.goNow && A.goNow();
    const e = A.catalog.get('sn1987a'), o = A.catalog.ensure('sn1987a'); A.ui.select(o, e); A.fly(o); await arr(); await finche(() => A.ui.anat.it && A.ui.anat.it.id === 'sn1987a', 15000); await attesa(300); out.prima = vivo(); out.riga = document.querySelector('.sn-tempo').getClientRects().length > 0; out.oggiNascosto = document.querySelector('#sn-oggi').hidden;
    document.querySelector('#sn-film').click(); await finche(() => s.film && s.film.via && s.film.u > 0.004); out.parte = [s.film.u, +(A.jd - 2446849.816).toFixed(1)]; document.querySelector('#sn-film').click(); await attesa(120); const u = s.film.u; await attesa(300); out.ferma = s.film.u === u; const g = document.querySelector('#sn-tempo'); g.value = 480; g.dispatchEvent(new Event('input')); await attesa(200); await finche(() => /^150/.test(document.querySelector('.sn-quando').textContent), 3000); out.maggio = +(A.jd - 2446849.816).toFixed(0); out.testo = document.querySelector('.sn-quando').textContent;
    document.querySelector('#sn-oggi').click(); await attesa(200); out.oggi = vivo() && !s.film; g.value = 300; g.dispatchEvent(new Event('input')); await attesa(150); const T = A.find('earth'); A.ui.select(T, A.catalog.get('earth')); A.goto('earth', undefined, 0.6, 0.3); await attesa(500); out.via = vivo() && !s.film && document.querySelector('.sn-tempo').getClientRects().length === 0;
    A.jd = 2451545; A.playing = false; await attesa(200); A.ui.select(o, e); A.fly(o); await arr(); await finche(() => A.ui.anat.it && A.ui.anat.it.id === 'sn1987a', 15000); document.querySelector('#sn-film').click(); await attesa(300); A.goto('earth', undefined, 0.6, 0.3); await attesa(500); out.scelta = Math.abs(A.jd - 2451545) < 0.01 && !A.playing; return out;
  });
  ok(r.prima && r.riga && r.oggiNascosto, 'si arriva a oggi, con la riga del tempo', r); ok(r.parte[0] > 0 && r.parte[1] < 5 && r.ferma, '«Rivedi l’esplosione» parte da prima del crollo, e si ferma', r); ok(r.maggio === 150 && /^150 giorni dopo/.test(r.testo), 'col dito si va al giorno che si vuole', r); ok(r.oggi && r.via && r.scelta, '«Torna a oggi» e andarsene rimettono la data di prima, anche se era un’altra', r);
};
const voce = async (p, ok) => {
  const suoni = []; p.on('request', (r) => { const m = /voce\/it\/(\w+)\.mp3/.exec(r.url()); if (m) suoni.push(m[1]); }); await p.evaluate(() => { A.draw = () => {}; });
  for (const id of ['j0030', 'sgr1806', 'sn1987a', '3c273', 'psr1748ad', 'crab-pulsar']) {
    const r = await p.evaluate(async (id) => { const g = A.rigel, o = A.catalog.ensure(id); await g.cardsReady(); A.ui.select(o, A.catalog.get(id)); await A.ui.openSheet(); await finche(() => document.querySelector('#sheet-body .card')); const c = document.querySelector('#sheet-body .card'), n = g.cardNodes(c), out = { pezzi: n.length, letti: g._recRun(n), vista: n.some((x) => x.sec === 'vista') }; A.ui.closeSheet(); await attesa(80); return out; }, id);
    ok(r.pezzi > 8 && r.letti[0] === 0 && r.letti[1] === r.pezzi && r.vista, `${id}: Rigel legge tutta la scheda, ${r.pezzi} pezzi, «Che cosa stai vedendo» compreso`, r);
  }
};

(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y)); const t0 = Date.now(), si = (n) => !solo.length || solo.includes(n); if (si('conti')) console.log(await conti());
  const da = []; const c = (parte, ...x) => { if (si(parte)) da.push(x); }; c('immagine', 'immagine', 360, 780, 'it-IT', immagine); c('schermo', '360×780', 360, 780, 'it-IT', schermo(true)); c('lontano', 'da lontano', 360, 780, 'it-IT', lontano(['j0030', 'psr1919', 'sgr1806'])); c('lontano', 'da lontano', 360, 780, 'it-IT', lontano(['sn1987a', '3c273'])); c('tempo', 'tempo', 360, 780, 'it-IT', tempo); c('voce', 'voce', 360, 780, 'it-IT', voce);
  c('nomi', '360×780 nomi', 360, 780, 'it-IT', nomi(['j0030', 'crab-pulsar', 'geminga'])); c('nomi', '360×655 nomi en', 360, 655, 'en-GB', nomi(['j0030', 'vela-pulsar', 'sgr1806'])); c('nomi', '780×360 nomi', 780, 360, 'it-IT', nomi(['j0030', 'psr1919', 'psr1748ad']));
  c('nomi', '360×780 dito', 360, 780, 'it-IT', nomi(['sgr1806', 'sn1987a', '3c273', 'm87bh', 'sgra', 'cygx1', 'gaiabh3'], true));
  c('schermo', '360×655 en', 360, 655, 'en-GB', schermo()); c('schermo', '780×360', 780, 360, 'it-IT', schermo()); c('schermo', '320×568', 320, 568, 'it-IT', schermo());
  if (da.length) { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), lavora = async () => { let x; while ((x = da.shift())) console.log(await pagina(b, ...x)); }; await Promise.all([lavora(), lavora(), lavora(), lavora()]); await b.close(); }
  srv.close(); console.log(`${male ? `\n${male} cose non tornano` : '\nTutto a posto'} (${Math.round((Date.now() - t0) / 1000)} s)`); process.exit(male ? 1 : 0);
})();
