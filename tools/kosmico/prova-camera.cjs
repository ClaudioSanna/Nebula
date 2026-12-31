#!/usr/bin/env node
/* La camera non deve mai girarsi di scatto né finire addosso a un corpo: voli, viaggi guidati, voli fermati col dito, zoom svelti, tasto della scala, uscita dal «cielo da qui».
 * Solo numeri, senza disegnare (circa un minuto e mezzo). Serve Playwright.
 * Uso: node tools/kosmico/prova-camera.cjs [cartella di Kosmico]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 300, height: 600 }, locale: 'it-IT' }), errori = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await page.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 });
  const R = await page.evaluate(async () => {
    const app = window.__k.app, nav = app.nav, vd = (o) => app.catalog.viewDistFor(o), DEG = 180 / Math.PI, S = 1 / 60, out = [];
    const TETTO = 1.2;                                             // gradi per fotogramma (72 al secondo): oltre, è uno scatto
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ang = (a, b) => Math.acos(Math.min(1, Math.max(-1, dot(a, b)))) * DEG;
    let p, mx, vic, corpi = []; const cp = () => ({ b: [...nav.cam.back], u: [...nav.cam.up] });
    const via = (...c) => { p = cp(); mx = 0; vic = 1e9; corpi = c.filter((o) => o && o.drad > 0 && !o.deep && !o.ahead); };
    const passo = () => { app.step(S); const q = cp(); mx = Math.max(mx, ang(p.b, q.b), ang(p.u, q.u)); p = q; for (const o of corpi) vic = Math.min(vic, Math.hypot(...nav.cam.pos.map((x, j) => x - o.dpos[j])) / o.drad); };
    const vola = () => { for (let n = 0; nav.flight && n < 3000; n++) passo(); };
    const metti = (id, d) => { const o = app.find(id); nav.flight = null; app.goto(id, d || vd(o), 0.6, 0.3); app.step(S); app.step(S); return o; };
    const scala = (vera) => { app.ui.s.scaleTrue = vera; app.mix = app.mixTarget = vera ? 1 : 0; app.world.update(app.jd, app.mix); }, premi = () => document.getElementById('btn-scale').click();
    const di = (nome, ok, nota = '') => out.push({ nome, ok: ok && mx <= TETTO, nota: `al massimo ${mx.toFixed(2)}° per fotogramma${nota ? ', ' + nota : ''}` });
    app.paused = true; app.draw = () => {};
    // voli: la vista gira piano e si arriva dove si deve
    for (const [da, a] of [['earth', 'm42'], ['earth', 'saturn'], ['earth', 'moon'], ['earth', 'iss'], ['earth', 'galcenter'], ['earth', 'universe'], ['mars', 'pluto'], ['sun', 'galcenter'], ['m42', 'pillars'], ['jupiter', 'io'], ['milkyway', 'earth'], ['earth', 's:29785']]) {
      const A = metti(da), B = app.find(a); if (!B) { out.push({ nome: `volo ${da} → ${a}`, ok: false, nota: 'meta sconosciuta' }); continue; }
      via(A, B); app.fly(B, { dist: vd(B) }); const d1 = nav.flight.d1; vola(); di(`volo ${da} → ${a}`, Math.abs(nav.dist / d1 - 1) < 1e-6 && vic > 1.05);
    }
    // voli fermati a metà: dal dito (cancelFlight) e da chi toglie il volo e basta (lo Studio)
    for (const [da, a] of [['earth', 'm42'], ['mars', 'pluto'], ['earth', 'galcenter']]) for (const q of [0.3, 0.5, 0.7]) for (const dito of [1, 0]) {
      const A = metti(da); via(A); app.fly(a); while (nav.flight && nav.flight.t < q) passo(); if (dito) nav.cancelFlight(); else nav.flight = null; for (let i = 0; i < 300; i++) passo(); di(`volo ${da} → ${a} fermato al ${q * 100}% ${dito ? 'col dito' : 'dallo Studio'}`, true);
    }
    // zoom a mano, anche in mezzo secondo: la rotazione non supera mai la sua velocità e alla fine l'alto è quello giusto
    for (const [id, d0, d1, s] of [['sun', 1e10, 1e16, 0.5], ['sun', 1e16, 1e10, 2], ['pluto', 4e3, 4e6, 0.4], ['uranus', 9e4, 9e6, 0.4]]) {
      metti(id, d0); via(); for (let i = 1; i <= s * 60 + 400; i++) { nav.logDist = nav.logDistT = Math.log(d0) + Math.log(d1 / d0) * Math.min(1, i / (s * 60)); passo(); } di(`zoom ${id} in ${s} s`, ang(vsu(), nav.cam.up) < 0.5);
    }
    function vsu() { const f = nav._frame(nav.target, nav.dist).up, k = nav.cam.back, d = dot(f, k), v = f.map((x, j) => x - k[j] * d), l = Math.hypot(...v); return v.map((x) => x / l); }
    // il tasto della scala: avanti e indietro si ritrova la stessa vista; chi era arrivato con la scala vera non si trova il pianeta in faccia
    for (const id of ['earth', 'moon', 'saturn', 'pluto', 'sun']) {
      scala(false); const o = metti(id), r0 = vd(o) / o.drad, a = cp(); via(o); premi(); for (let i = 0; i < 300; i++) passo(); premi(); for (let i = 0; i < 300; i++) passo(); const b = cp(); di(`scala avanti e indietro su ${id}`, Math.max(ang(a.b, b.b), ang(a.u, b.u)) < 0.1 && Math.abs(nav.dist / o.drad / r0 - 1) < 0.01);
      scala(true); metti(id); via(o); premi(); for (let i = 0; i < 300; i++) passo(); di(`dalla scala vera alla leggibile su ${id}`, vic > 2.5, `mai a meno di ${vic.toFixed(1)} raggi`);
    }
    for (const vera of [true, false]) { scala(!vera); const A = metti('earth'), B = app.find('pluto'); via(A, B); app.fly(B, { dist: vd(B) }); for (let i = 0; i < 90; i++) passo(); premi(); vola(); for (let i = 0; i < 90; i++) passo(); di(`scala ${vera ? 'vera' : 'leggibile'} premuta in volo`, Math.abs(nav.dist / vd(B) - 1) < 0.01 && vic > 2.5); }
    // un link salvato in una scala, aperto con l'altra
    for (const vera of [true, false]) { scala(!vera); metti('sun', 1e9); const o = app.find('mars'); scala(vera); const d = vd(o); scala(!vera); app.world.update(app.jd, app.mix); app.step(S); via(); app.share.apply({ id: 'mars', dist: d, yaw: 0.4, pitch: 0.2, tru: vera ? 1 : 0 }); vola(); for (let i = 0; i < 90; i++) passo(); di(`link nella scala ${vera ? 'vera' : 'leggibile'}`, Math.abs(nav.dist / d - 1) < 0.01); }
    // dal cielo di un luogo allo spazio
    scala(false);
    for (const id of ['earth', 'mars', 'titan']) { const o = metti(id); app.sky.enter(o); for (let i = 0; i < 120; i++) app.step(S); app.sky.exit(); app.step(S); via(o); for (let i = 0; i < 180; i++) passo(); di(`uscita dal cielo di ${id}`, vic > 2.5, `mai a meno di ${vic.toFixed(1)} raggi`); }
    // «Cielo da qui» aperto a mezzogiorno, e la data che salta a mezzanotte e torna: il colore del cielo è giusto già nel primo fotogramma disegnato (si decideva dopo il disegno, e di giorno il primo era notte)
    { const T = metti('earth'), jd = Date.UTC(2026, 5, 21, 11, 30) / 864e5 + 2440587.5, prima = app.jd, primi = [], d = app.draw; app.draw = () => primi.push(+(app.sky.day || 0).toFixed(2)); app.jd = jd; app.sky.enter(T); app.step(S); app.jd = jd + 0.5; app.step(S); app.jd = jd; app.step(S); app.draw = d; app.sky.exit(); app.jd = prima; app.step(S); via(); di('cielo da qui di giorno, di notte e di giorno', primi.join() === '1,0,1', `luce del giorno nel primo fotogramma: ${primi.join(', ')}`); }
    // dal cielo di un luogo si parte davvero: la ricerca, le briciole, un viaggio, i movimenti dello Studio (il volo nasceva e moriva lì, con il cielo ancora aperto)
    const { TOURS } = await import('./js/tours.js'), T = app.tours, terra = () => { app.sky.enter(metti('earth')); for (let i = 0; i < 20; i++) app.step(S); app.ui._crumbs(true); };
    const dalCielo = (nome, fai, meta, quanto = vd) => { terra(); fai(); const partito = !!nav.flight && !app.sky.active; app.step(S); via(); vola(); const o = app.find(meta), d = quanto(o); di(`dal cielo di un luogo, ${nome}`, partito && nav.target === o && Math.abs(nav.dist / d - 1) < 0.01, `si arriva a ${(nav.dist / o.drad).toFixed(1)} raggi`); if (app.sky.active) app.sky.exit(true); if (T.active) T.stop(true); app.ui.clearSel(); };
    const briciola = (nome) => [...document.querySelectorAll('#crumbs .cr')].find((b) => b.textContent === nome).click();
    dalCielo('cercando Giove', () => app.ui.goEntity(app.catalog.search('Giove', 1)[0]), 'jupiter'); dalCielo('dalla briciola «Terra»', () => briciola('Terra'), 'earth'); dalCielo('dalla briciola «Sistema Solare»', () => briciola('Sistema Solare'), 'sun', () => app.ui._lineage(nav.target).find((x) => x.goto === 'sun').dist);
    dalCielo('con il volo dello Studio', () => { app.ui.sel = app.find('jupiter'); app.studio._startMove(app.studio._prepMove('flyto'), 6); }, 'jupiter'); { const t = TOURS.find((x) => x.steps && x.steps.length && !x.intro); dalCielo(`partendo per «${t.id}»`, () => T.start(t.id), t.steps[0].to, () => nav.dist); }
    // la foschia: quella del pomeriggio non resta sul cielo della sera, e nello Studio, che rimpicciolisce il cielo, non esce dal riquadro
    { const prima = app.jd, g = app.sky.glow, ore = (h) => Date.UTC(2026, 11, 31, h) / 864e5 + 2440587.5; app.jd = ore(14); terra(); const giorno = g.style.background.length > 20 && !g.hidden; document.body.classList.add('studio-on'); const nascosta = getComputedStyle(g).display === 'none'; document.body.classList.remove('studio-on'); app.sky.exit(true); app.jd = ore(21); terra(); via(); di('la foschia del pomeriggio', giorno && !g.style.background && nascosta, `${giorno ? 'di giorno c’è' : 'manca di giorno'}, ${g.style.background ? 'resta la sera' : 'la sera no'}, ${nascosta ? 'nello Studio è nascosta' : 'nello Studio esce dal riquadro'}`); app.sky.exit(true); app.jd = prima; app.step(S); }
    // tutti i viaggi guidati, tappa per tappa
    for (const t of TOURS) { if (!t.steps || t.intro) continue; metti('earth', 25000); let top = 0, dove = '', male = ''; T.start(t.id); for (let i = 0; i < t.steps.length; i++) { if (i) T._go(i); via(nav.target); const f = nav.flight; vola(); if (mx > top) { top = mx; dove = t.steps[i].to; } if (f && Math.abs(nav.dist / f.d1 - 1) > 1e-6) male = t.steps[i].to; } T.stop(true); mx = top; di(`viaggio «${t.id}», ${t.steps.length} tappe`, !male, male ? 'non arriva a ' + male : 'verso ' + dove); }
    // «Rivedi l'apertura» toccato da dentro il cielo: prima l'apertura partiva con il cielo azzurro ancora aperto
    { terra(); await app.intro.start(); app.step(S); const fuori = !app.sky.active && !nav.sky; app.intro.finish('skip'); app.step(S); via(); di('rivedere l’apertura dal cielo di un luogo', fuori && !app.sky.active); }
    return out;
  });
  let ko = 0; for (const r of R) { if (!r.ok) ko++; console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.nome}: ${r.nota}`); }
  for (const e of errori) { ko++; console.log('ERRORE', e); }
  console.log(ko ? `${ko} prove non passate su ${R.length}` : `camera a posto: ${R.length} prove`);
  await b.close(); srv.close(); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('GUASTO', e.message.slice(0, 500)); process.exit(1); });
