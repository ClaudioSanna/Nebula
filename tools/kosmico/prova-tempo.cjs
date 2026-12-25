#!/usr/bin/env node
/* Il tempo: date lontanissime, velocità altissime, la Galassia che gira.
 *  · da −4,5 a +5 miliardi di anni ogni corpo ha una posizione, un asse e una data che si legge; oltre, il tempo si ferma e lo dice
 *  · una data lontana (o un ricordo rovinato) non impedisce mai di ripartire: fino alla versione 29 «+1 miliardo di anni» bloccava l'app anche dopo averla chiusa
 *  · oltre un giro al secondo i corpi si vedono girare a un ritmo che l'occhio segue (mai più di due giri), e quando il tempo rallenta tornano dov'è vero, senza scatti
 *  · la Galassia fa un giro in 228 milioni di anni, e tutto ciò che le sta dentro gira con lei
 *  · nella barra la data e la velocità non sono mai tagliate
 * Le parti girano insieme: circa un minuto. Serve Playwright.
 * Uso: node tools/kosmico/prova-tempo.cjs [cartella di Kosmico]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let male = 0;
const quaderno = () => { const righe = []; return { righe, di: (t) => righe.push('\n' + t), ok: (c, m, nota = '') => { if (!c) male++; righe.push((c ? '  ok  ' : '  NO  ') + m + (c ? '' : '  → ' + (typeof nota === 'string' ? nota : JSON.stringify(nota)))); } }; };

// ------------------------------------------------------------------------------------- solo numeri, senza browser
async function numeri() {
  const Q = quaderno(); try { await conti(Q); } catch (e) { Q.ok(false, 'la prova si è fermata', String(e).slice(0, 200)); } return Q.righe;
}
async function conti({ di, ok }) {
  const mod = (f) => import(pathToFileURL(path.join(ROOT, 'js', f)).href);
  const A = await mod('astro.js'), U = await mod('util.js'), G = await mod('galmodel.js'), J = 2451545, Y = 365.25;
  di('Le effemeridi a ogni distanza nel tempo');
  const pianeti = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'], fin = (v) => v.flat(3).every(Number.isFinite), D = [-4.5e9, -1e9, -2.3e8, -1e6, -1.2e5, -28000, -3001, -2999, 0, 2999, 3001, 11727, 28000, 1e6, 2.3e8, 1e9, 5e9];
  let rotti = [], storti = [];
  for (const d of D) { const jd = J + d * Y; for (const n of pianeti) { const s = A.planetState(n, jd), r = A.bodyRotation(n, jd), R = Math.hypot(...s.pos) / 1.495978707e8, a = { Mercury: 0.39, Venus: 0.72, Earth: 1, Mars: 1.52, Jupiter: 5.2, Saturn: 9.55, Uranus: 19.2, Neptune: 30.1, Pluto: 39.5 }[n]; if (!fin([s.pos, s.vel, r.R, r.north])) rotti.push(n + ' ' + d); else if (R < a * 0.6 || R > a * 1.4) storti.push(n + ' ' + d + ': ' + R.toFixed(2)); } const m = A.moonState(jd), q = Math.hypot(...m.pos); if (!fin([m.pos, m.vel, A.bodyRotation('Moon', jd).R])) rotti.push('Moon ' + d); else if (q < 3.4e5 || q > 4.2e5) storti.push('Moon ' + d + ': ' + q.toFixed(0)); }
  ok(!rotti.length, `${D.length} date per ${pianeti.length + 1} corpi: ogni posizione e ogni asse sono numeri`, rotti.slice(0, 4)); ok(!storti.length, 'e ogni corpo resta alla sua distanza', storti.slice(0, 4));
  const ang = (u, v) => Math.acos(Math.min(1, U.vdot(U.vnorm(u), U.vnorm(v)))) * 57.2958, salti = pianeti.slice(0, 8).flatMap((n) => [-3000, 3000].map((y) => [n + ' ' + y, ang(A.planetState(n, J + (y - 0.0001) * Y).pos, A.planetState(n, J + (y + 0.0001) * Y).pos)])).sort((a, b) => b[1] - a[1]);
  ok(salti[0][1] < 3, `dove finiscono i calcoli precisi (3000 anni da oggi) nessun pianeta salta: al massimo ${salti[0][1].toFixed(1)}° (${salti[0][0]})`, salti.slice(0, 3));
  const polo = (y) => A.bodyRotation('Earth', J + (y - 2000) * Y).north, stella = (ra, de) => [Math.cos(de / 57.29578) * Math.cos(ra / 57.29578), Math.cos(de / 57.29578) * Math.sin(ra / 57.29578), Math.sin(de / 57.29578)];
  ok(ang(polo(-2700), stella(211.1, 64.38)) < 1.2, `nel 2700 a.C. il polo è vicino a Thuban (${ang(polo(-2700), stella(211.1, 64.38)).toFixed(1)}°)`); ok(ang(polo(13727), stella(279.2, 38.78)) < 8, `nel 13727 è vicino a Vega (${ang(polo(13727), stella(279.2, 38.78)).toFixed(1)}°)`);
  const ERFA = [[-198000, 0.37426, -0.21241, 0.90267], [-98000, 0.32186, -0.07953, 0.94344], [-28000, -0.26754, -0.21552, 0.93914], [28000, 0.08746, 0.01935, 0.99598], [100000, -0.30532, -0.18568, 0.93397], [198000, -0.23925, -0.66343, 0.70895]];          // `ltpequ` di ERFA, la libreria di riferimento degli astronomi
  const E = Math.max(...ERFA.map(([y, ...v]) => ang(polo(y), v))); ok(E < 0.002, `fino a 200 mila anni da oggi l'asse della Terra è quello di ERFA (scarto ${E.toFixed(4)}°)`);
  di('La data si legge sempre');
  const T = [-4.5e9, -2.3e8, -1.2e5, -25000, -4700, -1999.5, 0, 27, 11727, 20500, 1e6, 1.53e6, 2.3e8, 5e9]; for (const [l, re] of [['it', /NaN|undefined|Invalid|Infinity/], ['en', /NaN|undefined|Invalid|Infinity/]]) { U.setNumLang(l); const t = T.map((d) => U.fmtDate(J + d * Y)); ok(!t.some((x) => re.test(x)) && t.every((x) => x.length > 6 && x.length < 34), `${l === 'it' ? 'italiano' : 'inglese'}: ${[t[0], t[2], t[10], t[12]].join(' · ')}`, t); }
  di('La Galassia gira');
  const S = (t) => G.sunGalPos(t), piano = (p) => [p[0], p[1], 0], P = 2 * Math.PI / G.OM_SOLE; ok(P > 220 && P < 236, `il Sole fa un giro in ${P.toFixed(0)} milioni di anni`); ok(ang(piano(S(0)), piano(S(P))) < 0.1 && ang(piano(S(0)), piano(S(P / 2))) > 179, 'dopo un giro è di nuovo al suo posto, a metà è dalla parte opposta'); ok(S(5)[1] > 0, 'gira in senso orario visto dal polo nord della Galassia, verso il Cigno');
}

// ------------------------------------------------------------------------------------- nel browser
async function parte(b, fai, { w = 360, h = 780, lang = 'it-IT', prima } = {}) {
  const Q = quaderno(), cx = await b.newContext({ viewport: { width: w, height: h }, locale: lang, hasTouch: true, isMobile: true }), p = await cx.newPage(), errori = []; p.on('pageerror', (e) => errori.push(e.message.slice(0, 160)));
  const base = `http://127.0.0.1:${srv.address().port}/`, attesa = (ms) => p.waitForTimeout(ms);
  const apri = async (q = '?nointro&nocoach&nosw') => { await p.goto(base + q); await p.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 }); await p.evaluate(async () => { window.A = window.__k.app; A.setQuality('essenziale'); A.R.pixAdattivo = 1; window.attesa = (ms) => new Promise((y) => setTimeout(y, ms)); window.U = await import('./js/util.js'); }); };
  try { if (prima) await prima(p); await apri(); await fai({ p, ...Q, attesa, apri, errori }); } catch (e) { Q.ok(false, 'la prova si è fermata', String(e).slice(0, 260)); }
  await cx.close(); return Q.righe;
}

const menu = async ({ p, di, ok, attesa, apri, errori }) => {
  di('«Tempo profondo», toccato voce per voce');
  const voci = await p.evaluate(async () => { document.getElementById('t-speed').click(); await attesa(250); const b = [...document.querySelectorAll('#t-pop button')].find((x) => /Tempo profondo/.test(x.textContent)); b.click(); await attesa(250); const L = [...document.querySelectorAll('#t-pop button')].map((x) => x.textContent.trim()); A.ui.closePops ? A.ui.closePops() : 0; return L.filter((t) => /anni|·/.test(t)); }), brutte = [];
  for (const v of voci) { const r = await p.evaluate(async (v) => { document.getElementById('t-speed').click(); await attesa(120); [...document.querySelectorAll('#t-pop button')].find((x) => /Tempo profondo/.test(x.textContent)).click(); await attesa(120); [...document.querySelectorAll('#t-pop button')].find((x) => x.textContent.trim() === v).click(); await attesa(350); return { data: document.getElementById('t-date-txt').textContent, cam: A.nav.cam.pos.every(Number.isFinite), corpi: A.world.bodies.every((b) => b.tpos.every(Number.isFinite)) }; }, v); if (/NaN|undefined/.test(r.data) || !r.cam || !r.corpi) brutte.push([v, r]); }
  ok(voci.length >= 10, `le voci ci sono (${voci.length})`, voci); ok(!brutte.length, 'nessuna rompe la data, la vista o i corpi', brutte.slice(0, 2)); ok(!errori.length, 'nessun errore', errori.slice(0, 2));
  di('E poi si chiude e si riapre');
  const RIPARTE = '?nocoach&nosw';      // come la seconda volta che la si apre: niente apertura, si torna dov'era
  await p.evaluate(() => { localStorage.setItem('kosmico.introSeen', '1'); A.speed = 1; A.jd = U.J2000 + 1e9 * 365.25; A.step(1 / 60); A.saveState(); }); await apri(RIPARTE); ok(await p.evaluate(() => A.ready && Math.abs(A.jd - U.J2000 - 1e9 * 365.25) < 40), 'dopo «+1 miliardo di anni» riparte da lì', await p.evaluate(() => (A.jd - U.J2000) / 365.25));
  for (const [n, jd] of [['fuori dal tempo', 1e30], ['senza numero', null], ['non un numero', 'x']]) { await p.evaluate((jd) => { const o = JSON.parse(localStorage.getItem('kosmico.state')); o.jd = jd; A.saveState = () => {}; localStorage.setItem('kosmico.state', JSON.stringify(o)); }, jd); await apri(RIPARTE); ok(await p.evaluate(() => A.ready && Number.isFinite(A.jd) && A.nav.cam.pos.every(Number.isFinite)), `un ricordo rovinato (${n}) non ferma l'avvio`); }
  const conf = await p.evaluate(async () => { A.jd = U.J2000 + 4.9999e9 * 365.25; A.speed = 3.15576e14; A.playing = true; for (let i = 0; i < 40; i++) A.step(1 / 30); await attesa(80); return { fermo: !A.playing, jd: (A.jd - U.J2000) / 365.25, dice: document.getElementById('toast').textContent }; }); ok(conf.fermo && conf.jd <= 5e9 + 1 && /Sole/.test(conf.dice), 'in fondo al tempo l’orologio si ferma e dice perché', conf); ok(!errori.length, 'nessun errore', errori.slice(0, 2));
};

const corsa = async ({ p, di, ok, errori }) => {
  di('Le velocità alte');
  const r = await p.evaluate(async () => {
    const { vlen, vsub, vdot, vcross, vnorm, jdFromMs } = U, W = A.world, an = (u, w) => 2 * Math.asin(Math.min(1, vlen(vsub(u, w)) / 2)) * 57.2958, out = {}; A.paused = true; A.draw = () => {}; A.nav.jumpTo(A.find('earth'), 6e5, 0.6, 0.45);
    const parti = (v) => { W.esatto(); A.jd = jdFromMs(Date.UTC(2026, 5, 21, 12)); W.update(A.jd, A.mix); A.speed = v; A.playing = true; }, stato = () => W.bodies.filter((b) => b.rotM).map((b) => ({ id: b.id, N: [...b.north], X: b.rotM.map((q) => q[0]), R: b.parent && vlen(b.rel) ? vnorm(b.rel) : [1, 0, 0] }));
    const vero = () => { const q = W.bodies.map((b) => [...b.tpos, ...(b.rotM ? b.rotM.flat() : [])]); W.esatto(); W.update(A.jd, A.mix); return Math.max(...W.bodies.map((b, i) => Math.max(...[...b.tpos, ...(b.rotM ? b.rotM.flat() : [])].map((x, k) => Math.abs(x - q[i][k]) / Math.max(1, vlen(b.tpos)))))); };
    parti(3600); for (let i = 0; i < 60; i++) A.step(1 / 60); out.ora = vero(); parti(86400); for (let i = 0; i < 60; i++) A.step(1 / 60); const T = W.get('earth'), M = T.rotM.flat(), t0 = [...T.tpos]; W.esatto(); W.update(A.jd, A.mix); out.giorno = Math.max(...T.rotM.flat().map((x, i) => Math.abs(x - M[i])), vlen(vsub(T.tpos, t0)) / 1e8);
    out.v = {}; for (const [v, n] of [[2629800, '1 mese/s'], [31557600, '1 anno/s'], [3.15576e10, '1000 anni/s'], [3.15576e13, '1 milione di anni/s'], [-3.15576e13, 'indietro, 1 milione di anni/s']]) {
      parti(v); for (let i = 0; i < 40; i++) A.step(1 / 60); let a = stato(), giro = 0, chi = '', rientro = 0, chi2 = ''; const seguiti = (id) => !['comet', 'probe', 'interstellar'].includes(W.get(id).kind);      // comete e sonde sfrecciano davvero, quando passano accanto al Sole
      for (let i = 0; i < 6; i++) { A.step(1 / 60); const c = stato(); c.forEach((s, k) => { const g = Math.max(an(s.R, a[k].R), an(s.X, a[k].X), an(s.N, a[k].N)); if (seguiti(s.id) && g > giro) { giro = g; chi = s.id; } }); a = c; }
      A.speed = 1; for (let i = 0; i < 100; i++) { A.step(1 / 60); const c = stato(); c.forEach((s, k) => { const g = Math.max(an(s.R, a[k].R), an(s.X, a[k].X), an(s.N, a[k].N)); if (g > rientro) { rientro = g; chi2 = s.id; } }); a = c; }
      out.v[n] = { giri: giro * 60 / 360, chi, rientro, chi2, fine: vero() }; }
    return out; });
  ok(r.ora < 1e-12 && r.giorno < 1e-9, 'fino a un giro al secondo tutto è dove dev’essere (un’ora e un giorno al secondo)', [r.ora, r.giorno]);
  for (const [n, q] of Object.entries(r.v)) ok(q.giri < 3 && q.rientro < 10 && q.fine === 0, `${n}: al massimo ${q.giri.toFixed(1)} giri al secondo; rallentando ognuno torna al suo posto senza scatti (${q.rientro.toFixed(1)}° per fotogramma)`, q); ok(!errori.length, 'nessun errore', errori.slice(0, 2));
};

const galassia = async ({ p, di, ok, errori }) => {
  di('La Galassia, vista da fuori e da dentro');
  const r = await p.evaluate(async () => {
    const { J2000, PC, vlen, vsub, vnorm } = U, out = {}, vai = (My) => { A.jd = J2000 + My * 365.25e6; A.speed = 1; A.step(1 / 60); }, dalCentro = (id) => vlen(vsub(A.find(id).dpos, A.find('milkyway').dpos)) / PC; A.paused = true; A.nav.jumpTo(A.find('milkyway'), 1.5e18, 0.6, 0.9);
    const ids = ['sgra', 'm42', 'm13', 'lmc', 'm31'], L = {}; vai(27e-6); for (const i of ids) L[i] = [dalCentro(i)]; for (const My of [57, 114, 1000]) { vai(My); for (const i of ids) L[i].push(dalCentro(i)); } out.scarto = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, Math.max(...v.map((x) => Math.abs(x - v[0]))) / Math.max(200, v[0])]));
    vai(57); const D = A.deepfield, g = D.points.geometry, a = g.getAttribute('aPos').array, m = g.getAttribute('aMisc').array, u = D.uniforms, e = u.uGiro.value.elements; let peggio = 0, chi = ''; for (const [id, i] of D.index) { const q = A.places.get(id); if (!q || id === 'gouldbelt') continue; const v = [a[16 * i], a[16 * i + 1], a[16 * i + 2]], l = vlen(v), f = Math.max(0, Math.min(1, (l - 500) / 4500)), w = f * f * (3 - 2 * f), s = m[16 * i + 2] > 0.5 ? [0, 1, 2].map((k) => e[k] * v[0] + e[3 + k] * v[1] + e[6 + k] * v[2] + u.uSu.value.toArray()[k] * w) : v.map((x, k) => x + u.uCentro.value.toArray()[k]), d = vlen(vsub(s, q.dpos.map((x) => x / PC))) / Math.max(1, l); if (d > peggio) { peggio = d; chi = id; } } out.sprite = [peggio, chi];
    const M = A.galaxy.viewInv.elements, V = A.view.viewFromEq.elements, s = vnorm(A.find('sgra').dpos), v = [0, 1, 2].map((i) => V[i] * s[0] + V[3 + i] * s[1] + V[6 + i] * s[2]); out.centro = [0, 1, 2].map((i) => M[i] * v[0] + M[3 + i] * v[1] + M[6 + i] * v[2]);
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }), W = 90, H = 160; cv.width = W; cv.height = H; const guarda = () => { cx.drawImage(A.R.canvas, 0, 0, W, H); const q = cx.getImageData(0, 0, W, H).data, o = []; for (let i = 0; i < W * H; i++) o.push((q[4 * i] + q[4 * i + 1] + q[4 * i + 2]) / 3); return o; }, diff = (x, y) => x.reduce((t, q, i) => t + Math.abs(q - y[i]), 0) / x.length;
    A.jd = J2000 + 9490; A.studio.start(); const mossa = A.studio._prepMove('helix'); A.studio._startMove(mossa, 10); const F = []; for (let k = 0; k < 5; k++) { for (let i = 0; i < (k ? 25 : 1); i++) A.step(1 / 10); F.push(guarda()); } out.giro = (A.jd - J2000) / 365.25e6; A.studio._endMove(mossa); out.film = [1, 2, 3].map((i) => diff(F[0], F[i])); out.torna = diff(F[0], F[4]); out.data = Math.abs(A.jd - J2000 - 9490) < 1; A.studio.end(); return out; });
  ok(Object.values(r.scarto).every((x) => x < 0.03), 'in un miliardo di anni Sagittarius A* resta al centro, le nebulose alla loro distanza, le altre galassie ferme', r.scarto); ok(r.sprite[0] < 1e-4, 'ogni oggetto è disegnato dov’è il suo nome', r.sprite); ok(r.centro[0] > 0.999, 'la Via Lattea vista da casa ha il centro dalla parte di Sagittarius A*', r.centro);
  ok(r.giro > 220 && r.giro < 245, `Studio, «Il Sole nella galassia»: il video copre ${r.giro.toFixed(0)} milioni di anni`); ok(r.film.every((d) => d > 1.2), 'e la Galassia gira davvero', r.film); ok(r.data, 'alla fine la data torna quella di prima'); ok(!errori.length, 'nessun errore', errori.slice(0, 2));
};

const barra = (nome) => async ({ p, di, ok }) => {
  di('La barra del tempo, ' + nome);
  const r = await p.evaluate(async () => { const { J2000 } = U, Y = 365.25, D = [2461400.7564, J2000 - 4700.4 * Y, J2000 - 17995 * Y, J2000 + 11727.4 * Y, J2000 + 1e6 * Y, J2000 + 2.3e8 * Y, J2000 - 1.2e5 * Y, J2000 - 1.25e9 * Y, J2000 + 1e9 * Y], V = [1, 3600, 86400, 604800, 2629800, 31557600, 3.15576e9, 3.15576e10, 3.15576e13, 3.15576e14].flatMap((v) => [v, -v]), out = []; A.paused = true; let n = 0;
    const testo = (x) => { const q = document.createRange(); q.selectNodeContents(x); return q.getBoundingClientRect(); }, B = document.getElementById('t-date'), S = document.getElementById('t-speed');
    for (const jd of D) for (const v of V) { n++; A.jd = jd; A.speed = v; A.playing = true; A.ui._data = null; A.ui.updateTime(true); for (const x of [B, S]) { const c = testo(x), b = x.getBoundingClientRect(); if (c.right > b.right + 0.5 || c.left < b.left - 0.5 || c.top < b.top - 0.5 || c.bottom > b.bottom + 0.5) out.push(x.textContent); } if (S.getBoundingClientRect().right > document.getElementById('t-now').getBoundingClientRect().left + 0.5) out.push('velocità sopra il tasto: ' + S.textContent); } return { n, out }; });
  ok(!r.out.length, `${r.n} combinazioni di date e velocità, nessuna tagliata`, r.out.slice(0, 5));
};

(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const tutte = await Promise.all([numeri(), parte(b, menu), parte(b, corsa), parte(b, galassia), (async () => [...await parte(b, barra('360 pixel, italiano')), ...await parte(b, barra('360 pixel, inglese'), { lang: 'en-GB' }), ...await parte(b, barra('300 pixel, italiano'), { w: 300, h: 560 })])()]);
  console.log(tutte.flat().join('\n')); await b.close(); srv.close(); console.log(male ? `\n${male} prove non passate` : '\ntutto a posto'); process.exit(male ? 1 : 0);
})();
