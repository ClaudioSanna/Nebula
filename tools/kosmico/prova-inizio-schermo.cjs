#!/usr/bin/env node
/* «Come è nato l'universo», nell'app vera. La galleria delle sedici teorie e i film: ogni capitolo si vede, non è nero né bruciato, e le scritte stanno dentro lo schermo senza coprirsi, in tre misure e in inglese.
 * Il tasto Indietro di Android torna di un passo alla volta; chiudendo, il cielo e l'audio sono come prima; i comandi si nascondono e tornano; le strade per arrivarci (Scopri, Rigel, ricerca, schede, link);
 * senza rete si apre lo stesso; le quattro qualità; «riduci movimento»; il film salvato come video è un MP4 intero e si può annullare. La voce di Rigel: nei film, nelle schede, nei video salvati, con la rete lenta o assente.
 * Le parti girano a tre a tre, ognuna col suo browser: circa quattro minuti in tutto. Serve Playwright.
 * I «salti» (tutti i film, un fotogramma dopo l'altro) vanno chiesti per nome, un processo per parte: circa sette minuti.   for n in 1 2 3 4 5; do node tools/kosmico/prova-inizio-schermo.cjs "" "salti $n" & done; wait
 * Uso: node tools/kosmico/prova-inizio-schermo.cjs [cartella di Kosmico] [nomi delle parti, separati da virgole]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico')), solo = (process.argv[3] || '').split(',').filter(Boolean);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let male = 0;
async function pagina(b, nome, o, fai) {
  const { w = 360, h = 780, lang = 'it-IT', cx: extra = {}, coda = '', prima = null, zitti = null } = o, righe = [], ok = (c, m, nota = '') => { if (!c) male++; righe.push(`${c ? '  ok  ' : '  NO  '}${nome}: ${m}${c ? '' : '  → ' + (typeof nota === 'string' ? nota : JSON.stringify(nota)).slice(0, 600)}`); };
  const cx = await b.newContext({ viewport: { width: w, height: h }, locale: lang, hasTouch: true, isMobile: true, ...extra }), p = await cx.newPage(), errori = []; p.on('pageerror', (e) => errori.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !(zitti && zitti.test(m.text() + m.location().url))) errori.push(m.text()); });
  const vive = new Set(); p.on('request', (q) => vive.add(q)); for (const n of ['requestfinished', 'requestfailed']) p.on(n, (q) => vive.delete(q));
  try {
    if (prima) await prima(p); await p.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw${coda}`, { timeout: 90000 }); await p.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 });
    await p.evaluate(() => {
      window.A = window.__k.app; window.I = A.inizio; window.attesa = (ms) => new Promise((y) => setTimeout(y, ms)); window.finche = async (f, ms = 90000) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await attesa(40); return !!f(); };
      window.leggera = () => { A.setQuality('essenziale'); A.R.autoScale = 0.5; A.R.resize(true); };                                    // l'interfaccia si prova con il disegno rimpicciolito: qui non c'è una scheda grafica
      const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
      window.guarda = (w = 90, h = 195) => { cv.width = w; cv.height = h; cx.drawImage(A.canvas, 0, 0, w, h); const q = cx.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); let bianchi = 0; for (let i = 0; i < o.length; i++) { o[i] = 0.3 * q[4 * i] + 0.59 * q[4 * i + 1] + 0.11 * q[4 * i + 2]; if (Math.min(q[4 * i], q[4 * i + 1], q[4 * i + 2]) > 250) bianchi++; } o.bianchi = bianchi / o.length; return o; };
      window.media = (x) => x.reduce((a, b) => a + b, 0) / x.length; window.diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
      window.gl = () => A.R.gl.getContext().getError(); window.pile = () => A.panels.stack.map((x) => x.id).join('>');
      window.apri = async (id, film = false) => { await I.apri(id, film); await I.pronto; await finche(() => !I.root.classList.contains('carica')); };
      // il fotogramma del film a x secondi, disegnato subito (con l'app ferma)
      window.a = (x) => { A.paused = true; I.va = false; I._cap = -1; I.x = x; for (let i = 0; i < 2; i++) I.passo(0.03); };
      const r = (e) => { if (!e || e.hidden || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || +getComputedStyle(e).opacity < 0.05) return null; const q = e.getBoundingClientRect(); return q.width && q.height ? [q.left, q.top, q.right, q.bottom] : null; };
      const tocca = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
      // le scritte del film o della galleria: dentro lo schermo, intere, una sotto l'altra
      window.scritte = (che) => { const K = {}, out = [], q = (n, s) => { const e = I.root.querySelector(s); K[n] = r(e); if (K[n] && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 3) && !['chips'].includes(n) && getComputedStyle(e).display !== 'inline') out.push(`${n} tagliato (${e.scrollWidth}>${e.clientWidth}, ${e.scrollHeight}>${e.clientHeight})`); };
        if (che === 'film') { q('testata', '.in-top'); q('scultura', '.in-mini'); q('capitolo', '.in-capn'); q('testo', '.in-capt'); q('numeri', '.in-dati'); q('fine', '.in-fine'); q('comandi', '.in-com'); } else { q('testata', '.in-top'); q('nome', '.in-nome'); q('autori', '.in-chi'); q('gruppo', '.in-sts'); q('idea', '.in-in'); q('tasti', '.in-az'); q('chips', '.in-chips'); }
        for (const n in K) if (K[n] && (K[n][0] < -1 || K[n][1] < -1 || K[n][2] > innerWidth + 1 || K[n][3] > innerHeight + 1)) out.push(`${n} fuori dallo schermo ${K[n].map(Math.round)}`); const N = Object.keys(K).filter((n) => K[n]); N.forEach((x, i) => N.slice(i + 1).forEach((y) => { if (tocca(K[x], K[y])) out.push(`${x} e ${y} si coprono`); }));
        for (const e of I.root.querySelectorAll('button, input')) { const k = r(e); if (k && !e.closest('.in-chips') && (k[3] - k[1] < 26 || k[2] - k[0] < 30)) out.push(`tasto piccolo ${e.className} ${Math.round(k[2] - k[0])}×${Math.round(k[3] - k[1])}`); } return out; };
    });
    await fai(p, ok);
  } catch (e) {          // si dice anche che cosa stava facendo la pagina: un file che non arriva, o la pagina ferma
    const st = await Promise.race([p.evaluate(() => `${document.readyState}, ${window.__app ? (window.__app.ready ? 'pronta' : 'in avvio') : 'senza app'}`), new Promise((y) => setTimeout(() => y('non risponde'), 5000))]).catch((x) => String(x).slice(0, 60));
    ok(false, 'la prova si è fermata', `${String(e).slice(0, 200)} · pagina: ${st} · in sospeso: ${[...vive].map((q) => q.url().split('/').slice(3).join('/')).slice(0, 6).join(' ') || 'niente'}`);
  }
  ok(!errori.length, 'nessun errore', errori.slice(0, 3)); await cx.close(); return righe.join('\n');
}

// ------------------------------------------------------------------------------------------------ da «Scopri» alla galleria, e le sedici teorie
const galleria = async (p, ok) => {
  const r = await p.evaluate(async () => { const prima = guarda(); A.hub.open(); await attesa(400); const t = [...document.querySelectorAll('.kp button')].find((b) => /Come è nato l’universo/.test(b.textContent)); if (!t) return { t: false }; t.click(); const su = await finche(() => I.attivo && !I.root.classList.contains('carica')); await I.pronto; return { t: true, su, pila: pile(), povera: I.povera, chip: Object.keys(I.chip).length, prima: media(prima) }; });
  ok(r.t && r.su && r.pila === 'inizio' && r.chip === 16 && !r.povera, 'da «Scopri» si apre la galleria, con sedici teorie e la rete vera', r);
  const g = await p.evaluate(async () => { const out = [], viste = {}; A.paused = true; for (const t of I.da.TEORIE) { I.scegli(t.id); await finche(() => I.s.scu && !I.s.scu.vuota && I.forma, 4000); await attesa(30); for (let i = 0; i < 12; i++) I.passo(0.25); const q = guarda(); viste[t.id] = q; out.push({ id: t.id, m: +media(q).toFixed(1), b: q.bianchi, nome: I.d.nome.textContent, s: scritte('gal'), segni: I.S ? I.S.length : 0 }); } let simili = []; const K = Object.keys(viste); K.forEach((a, i) => K.slice(i + 1).forEach((b) => { const d = diff(viste[a], viste[b]); if (d < 0.6) simili.push([a, b, d.toFixed(2)]); })); return { out, simili, gl: gl() }; });
  ok(!g.gl && g.out.every((x) => x.m > 2 && x.m < 90 && x.b < 0.06), `ogni scultura si vede (luminosità da ${Math.min(...g.out.map((x) => x.m))} a ${Math.max(...g.out.map((x) => x.m))})`, g.out.map((x) => [x.id, x.m, x.b])); ok(!g.simili.length, 'e sono tutte diverse', g.simili);
  ok(new Set(g.out.map((x) => x.nome)).size === 16 && g.out.every((x) => !x.s.length && x.segni > 1), 'nome, autori, idea e tasti ci stanno, per tutte', g.out.filter((x) => x.s.length || x.segni < 2).map((x) => [x.id, x.s]));
  const s = await p.evaluate(async () => { A.paused = false; I.scegli('rimbalzo'); I.scheda(); await attesa(900); const c = document.querySelector('.kp .kp-b, .kp .kp-body') || document.querySelector('.kp'), t = document.querySelector('.kp').textContent, link = [...document.querySelectorAll('.kp a')].map((a) => [a.href, a.target, a.rel]); let v = c; for (const e of document.querySelectorAll('.kp *')) if (e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)) v = e; v.scrollTop = 1e6; await attesa(100); const u = v.lastElementChild.getBoundingClientRect(); return { pila: pile(), t: t.length, link, fondo: u.bottom <= innerHeight + 2, scorre: v.scrollTop > 0 }; });
  ok(s.pila === 'inizio>inizio-scheda' && s.t > 1200 && s.link.length && s.link.every((l) => /^https:/.test(l[0]) && l[1] === '_blank' && /noopener/.test(l[2])) && s.fondo && s.scorre, '«Approfondisci» si legge fino in fondo, con le fonti', s);
};

// ------------------------------------------------------------------------------------------------ i testi di tutti i novantuno capitoli, senza disegnare
const testi = async (p, ok) => {
  const r = await p.evaluate(async () => {
    leggera(); await apri('bigbang', true); A.R.render = () => {}; const male = []; let n = 0; I.root.style.transition = 'none'; A.paused = true;
    for (const t of I.da.TEORIE) { if (I.inFilm) I.galleria(); I.scegli(t.id); await attesa(20); male.push(...scritte('gal').map((x) => `${t.id}: ${x}`)); I.gioca(); await attesa(20); I.sveglia(); for (const c of I.m.cap) { a(c.t0 + c.d * 0.6); male.push(...scritte('film').map((x) => `${t.id}/${c.c.it}: ${x}`)); n++;
      const Y = c.c.eta ? [0.02, 0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82, 0.92, 0.99].map((u) => { a(c.t0 + c.d * u); return Math.round(I.d.capN.getBoundingClientRect().top); }) : [0]; if (Math.max(...Y) - Math.min(...Y) > 1) male.push(`${t.id}/${c.c.it}: la didascalia si sposta (${Y})`); } a(I.m.durata); I._tasti(); male.push(...scritte('film').map((x) => `${t.id}/fine: ${x}`)); }
    const T = I.root.textContent; return { n, male, it: document.documentElement.lang, misto: document.documentElement.lang === 'en' ? /\b(Guarda|Approfondisci|Età|Temperatura|miliardi|gradi|Che cosa)\b/.test(T) : /\b(Watch|Learn|Age|billion|degrees)\b/.test(T) };
  });
  ok(r.n === 91 && !r.male.length, `gli ${r.n} capitoli e le sedici schede: ogni scritta è intera e non ne copre un’altra`, [r.male.length, ...r.male.slice(0, 7)]); ok(!r.misto, `una lingua sola (${r.it})`);
};

// ------------------------------------------------------------------------------------------------ le immagini: due istanti per ogni capitolo, lontano dai lampi (che sono bianchi apposta)
const immagini = (ids) => async (p, ok) => {
  const r = await p.evaluate(async (ids) => {
    A.setQuality('equilibrata'); A.R.forceSize = { w: 180, h: 390 }; A.R.resize(true); await apri(ids[0], true); const out = []; for (const id of ids) { if (id !== I.t.id) { I.galleria(); I.scegli(id); await attesa(60); I.gioca(); } A.paused = true; await attesa(700); let prima = null; for (const c of I.m.cap) { const m = (u) => { while (u < 0.95 && I.m.stato(c.t0 + c.d * u).s.lampo > 0.02) u += 0.02; a(c.t0 + c.d * u); return guarda(); }, pf = () => I.s.part.visible ? [I.s.up.uF.value.x, I.s.up.uF.value.y, Math.abs(I.s.up.uC.value.x - I.s.cam[0]) + Math.abs(I.s.up.uC.value.y - I.s.cam[1]) + Math.abs(I.s.up.uC.value.z - I.s.cam[2])] : null, q = m(0.35), f0 = pf(), z = m(0.75), f1 = pf(); let mosso = diff(q, z); for (let n = 0; n < 4 && mosso <= 0.15; n++) { for (let i = 0; i < 9; i++) I.passo(0.11); mosso = Math.max(mosso, diff(m(0.35), m(0.75))); } out.push({ id, c: c.c.it, m: +media(q).toFixed(1), m2: +media(z).toFixed(1), b: Math.max(q.bianchi, z.bianchi), mosso, taglio: prima ? +diff(prima, q).toFixed(2) : 9, part: f0 && f1 ? [f1[0] > f0[0], f1[1] > f0[1], f1[2] < 1e-6] : null }); prima = z; await attesa(0); } } return { out, gl: gl() };
  }, ids);
  const L = r.out.map((x) => Math.max(x.m, x.m2)); ok(!r.gl && r.out.every((x) => Math.max(x.m, x.m2) > 0.8 && Math.max(x.m, x.m2) < 200 && x.b < 0.12), `${r.out.length} capitoli, nessuno nero né bruciato (luminosità da ${Math.min(...L)} a ${Math.max(...L)})`, [r.gl, r.out.filter((x) => Math.max(x.m, x.m2) <= 0.8 || Math.max(x.m, x.m2) >= 200 || x.b >= 0.12)]);
  // chi sembra fermo si riguarda altre quattro volte, un secondo dopo l'altra: dove ci sono soltanto lampi sparsi, fra due istanti può capitare il buio (una volta su sette); chi è fermo davvero resta fermo
  ok(r.out.every((x) => x.mosso > 0.15), 'tutti si muovono', r.out.filter((x) => x.mosso <= 0.15).map((x) => [x.id, x.c, +x.mosso.toFixed(3)]));
  // dove ci sono particelle, il loro tempo avanza e il loro punto di vista è quello della camera (dalla 28 alla 41 erano ferme: la nebbia dietro si muoveva, e questa prova non se ne accorgeva)
  const P = r.out.filter((x) => x.part); if (ids.includes('bigbang')) ok(P.length >= 3 && P.every((x) => x.part.every(Boolean)), `le particelle volano, girano e seguono la camera (${P.length} capitoli)`, P.filter((x) => !x.part.every(Boolean)).map((x) => [x.id, x.c, x.part]));
};

// ------------------------------------------------------------------------------------------------ le particelle, una per una: lo shader vero dice dove sta e quanto è chiaro ogni punto (transform feedback), sessanta volte al secondo, senza disegnare niente
// Nella 42 si muovevano di nuovo, ma una quindicina di volte al secondo un quark spariva da una parte e compariva dall'altra: nelle immagini di due istanti lontani non si vede, qui sì.
const particelle = async (p, ok) => {
  const r = await p.evaluate(async () => {
    leggera(); await apri('bigbang', true); A.paused = true; const s = I.s, M = s.part.material, gl = document.createElement('canvas').getContext('webgl2'), sh = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\n' + M.vertexShader)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 o; void main(){ o = vec4(1.0); }')); gl.transformFeedbackVaryings(pr, ['gl_Position', 'vT'], gl.INTERLEAVED_ATTRIBS); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    const tot = s.part.geometry.drawRange.count, np = tot - 140, buf = gl.createBuffer(); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, buf); gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, tot * 28, gl.STREAM_READ); gl.enable(gl.RASTERIZER_DISCARD); const L = {}; for (const n in M.uniforms) L[n] = gl.getUniformLocation(pr, n);
    const punti = () => { for (const n in L) { const v = M.uniforms[n].value; if (!L[n]) continue; if (typeof v === 'number') gl.uniform1f(L[n], v); else if (v.isMatrix3) gl.uniformMatrix3fv(L[n], false, v.elements); else gl[`uniform${v.isVector2 ? 2 : v.isVector3 ? 3 : 4}fv`](L[n], v.toArray()); }
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buf); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, tot); gl.endTransformFeedback(); const o = new Float32Array(tot * 7); gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, o); return o; };       // per ogni punto: x y z w sullo schermo, tipo, grandezza in pixel, luce
    const F = 60, out = { cap: {}, salti: [], scatti: [], fuori: [], soli: [], dentro: 0, legati: 0, giri: 0, piu: 0, lume: 0 };
    for (const [id, W, H] of [['bigbang', 360, 780], ['specchio', 360, 780], ['bigbang', 780, 360]]) {        // in piedi e coricato: lo schermo largo ne mostra di più
      const py = 1 / Math.tan(0.475 * (W < H ? 1.25 : 1)), px = py * H / W, passo = (o, q, j) => Math.hypot((o[j] - q[j]) / px, (o[j + 1] - q[j + 1]) / py, o[j + 3] - q[j + 3]);
      if (I.t.id !== id) { I.galleria(); I.scegli(id); await attesa(60); I.gioca(); A.paused = true; await attesa(200); } const C = I.m.cap, con = C.filter((c) => (c.c.s || {}).part), da = con[0].t0, fine = con[con.length - 1], a = fine.t0 + fine.d + 1.7; let prima = null;
      if (W > H) { s.fase = 21.7; s.giro = 233; s.cam = [0.83, 0.12, 0.57]; } else if (id === 'bigbang') { s.fase = 64 - 1.6; s.giro = 320 * Math.PI - 42; } else { s.fase = 64 - 0.3; s.giro = 320 * Math.PI - 9; }       // così i due orologi tornano a zero a metà strada, con le particelle in piena luce
      for (let k = 0, n = Math.ceil((a - da) * F); k < n; k++) {
        const x = da + k / F, q = I.m.stato(x), g = 0.4 + 0.012 * x, c = Math.cos(g), d = Math.sin(g), e = Math.cos(0.06), f = Math.sin(0.06), f0 = s.up.uF.value.x, g0 = s.up.uF.value.y; s.passo(q.s, { R: [c, 0, d, -d * f, e, c * f, -d * e, -f, c * e], P: [px, py], h: H, dt: 1 / F, q: 2, max: 2048, alto: 0, calmo: false, gl: null }); if (k && s.up.uF.value.x < f0) out.giri++; if (k && s.up.uF.value.y < g0) out.giri++;
        const o = punti(), nome = `${id}${W > H ? ', coricato' : ''}: ${C[q.i].c.it}`; let quanti = 0; const D = (z, j) => Math.abs(z[j] / z[j + 3]) < 0.88 && Math.abs(z[j + 1] / z[j + 3]) < 0.88, X = (j) => [o[j] / o[j + 3] * W / 2, o[j + 1] / o[j + 3] * H / 2];
        for (let i = 0; i < np; i++) {
          const j = i * 7, l = o[j + 6]; if (l > 0.1) quanti++;
          if (prima && (l > 0.1 || prima[j + 6] > 0.1)) { const l0 = prima[j + 6], via = l < 0.003 || l0 < 0.003;       // un punto sparito o comparso in un fotogramma, lontano dai bordi; o spostato di colpo
            if (via ? Math.max(l, l0) > 0.2 && D(l0 < 0.003 ? o : prima, j) : passo(o, prima, j) > 0.012) out.salti.push([nome, +x.toFixed(2), i]);
            if (!via) { const g = Math.abs(o[j + 5] - prima[j + 5]) / Math.max(o[j + 5], prima[j + 5]), y = D(o, j) && D(prima, j) ? Math.abs(l - l0) : 0; out.piu = Math.max(out.piu, g); out.lume = Math.max(out.lume, y); if (g > 0.15 || y > 0.4) out.scatti.push([nome, +x.toFixed(2), i, +g.toFixed(2), +y.toFixed(2)]); } }       // e uno che cambia di colpo grandezza o luce: chi passa a un soffio dalla camera si spegne in fretta, ma mai in meno di quattro o cinque fotogrammi
          if ((i & 3) !== 3 && l > 0.1 && q.s.legq > 0.999) { out.legati++; if (o[(i | 3) * 7 + 6] < l * 0.4) out.soli.push([nome, +x.toFixed(2), i]); }       // un quark legato che si vede quando la sua bolla è già spenta
          if ((i & 3) === 3 && l > 0.1 && q.s.legq > 0.999) { const b = X(j); for (let u = 1; u < 4; u++) { const z = j - 7 * u; if (o[z + 6] < 0.003) continue; out.dentro++; const w = X(z); if (Math.hypot(w[0] - b[0], w[1] - b[1]) + 0.43 * o[z + 5] > 0.43 * o[j + 5] * (W < H ? 1.08 : 1.15)) out.fuori.push([nome, +x.toFixed(2), i]); } }        // coricato, ai lati, la prospettiva allarga le distanze ma non i punti, che restano tondi: qualche pixel
        }
        (out.cap[nome] ||= []).push(quanti); prima = o;
      }
    }
    for (const n in out.cap) out.cap[n] = Math.round(out.cap[n].reduce((a, b) => a + b, 0) / out.cap[n].length); return { ...out, nScatti: out.scatti.length, scatti: out.scatti.slice(0, 4), nSalti: out.salti.length, nFuori: out.fuori.length, nSoli: out.soli.length, salti: out.salti.slice(0, 4), fuori: out.fuori.slice(0, 4), soli: out.soli.slice(0, 4) };
  });
  const N = Object.values(r.cap); ok(N.length === 10 && Math.min(...N) > 20, `si vedono in ${N.length} capitoli, da ${Math.min(...N)} a ${Math.max(...N)} per volta`, r.cap); ok(!r.nSalti, 'nessuna compare, sparisce o si sposta di colpo da un fotogramma all’altro', [r.nSalti, r.salti]); ok(!r.nScatti, `né cambia di colpo grandezza o luce (fra due fotogrammi al massimo del ${Math.round(100 * r.piu)}% e di ${r.lume.toFixed(2)})`, [r.nScatti, r.scatti]);
  ok(r.giri === 4, 'e nemmeno quando i loro orologi tornano a zero', r.giri); ok(r.dentro > 1e4 && !r.nFuori, `i quark legati restano nella loro bolla, anche da vicino (${r.dentro} controlli)`, [r.dentro, r.nFuori, r.fuori]);
  ok(r.legati > 1e4 && !r.nSoli, `e ai bordi dello schermo nessuno resta senza la sua bolla (${r.legati} controlli)`, [r.legati, r.nSoli, r.soli]);
};

// ------------------------------------------------------------------------------------------------ i comandi, il tasto Indietro, e tutto com'era prima
const comandi = async (p, ok) => {
  const era = await p.evaluate(async () => { leggera(); await attesa(200); const o = { suono: A.sound.on, q: A.R.quality, sA: A.R.main.sceneA.uuid, sB: A.R.main.sceneB.uuid, jd: A.jd }; window.ERA = o; await apri('bigbang'); return o; });
  await p.evaluate(() => { document.querySelector('.in-via').click(); }); await p.waitForFunction('I.inFilm && I.x > 0.2');
  const c = await p.evaluate(async () => { const out = { va: I.va, suona: A.sound.on }; document.querySelector('.in-va').click(); const x = I.x; await attesa(300); out.fermo = I.x === x && !I.va; [...document.querySelectorAll('.in-cp')][1].click(); await attesa(80); out.avanti = I.m.stato(I.x).i; I.barra.value = 100; I.barra.dispatchEvent(new Event('input')); I.barra.dispatchEvent(new Event('change')); out.barra = Math.abs(I.x - 100) < 0.1; { const C = I.m.cap, j = I.m.stato(100).i; out.atteso = 100 - C[j].t0 > 2.5 ? j : j - 1; } [...document.querySelectorAll('.in-cp')][0].click(); await attesa(60); out.indietro = I.m.stato(I.x).i; document.querySelector('.in-va').click(); out.riparte = I.va; return out; });
  ok(c.va && c.suona && c.fermo && c.avanti === 1 && c.barra && c.indietro === c.atteso && c.riparte, 'avanti, indietro, pausa e barra del tempo; con il film parte la musica', c);
  const q = await p.evaluate(async () => { I.va = true; I.quieta = 3.9; const giu = await finche(() => I.root.classList.contains('quieta'), 5000); await attesa(700); const v = +getComputedStyle(document.querySelector('.in-com')).opacity; return { giu, v }; });
  await p.touchscreen.tap(180, 300); const s = await p.evaluate(async () => { const su = await finche(() => !I.root.classList.contains('quieta'), 4000); return { su, va: I.va }; }); ok(q.giu && q.v < 0.4 && s.su && s.va, 'i comandi si nascondono da soli e tornano con un tocco, senza fermare il film', { q, s });
  const d = await p.evaluate(async () => { const y = I.vista.fy, x0 = I.x; I._giro = y; return { y, x0 }; }); await p.mouse.move(120, 320); await p.mouse.down(); await p.mouse.move(230, 300, { steps: 6 }); await p.mouse.up(); const e = await p.evaluate(() => ({ y: I.vista.fy, x: I.x, va: I.va })); ok(Math.abs(e.y - d.y) > 0.1 && e.va && e.x > d.x0, 'col dito si gira lo spazio e il film continua', { d, e });
  // il tasto Indietro di Android: un passo alla volta
  await p.evaluate(async () => { document.querySelector('.in-app').click(); await attesa(350); }); const passi = [await p.evaluate('pile()')]; for (let i = 0; i < 3; i++) { await p.goBack(); await p.waitForTimeout(450); passi.push(await p.evaluate('pile() + (I.attivo ? "" : "chiuso")')); }
  ok(passi.join(' | ') === 'inizio>inizio-film>inizio-scheda | inizio>inizio-film | inizio | chiuso', 'Indietro: pannello, film, galleria, cielo', passi);
  const f = await p.evaluate(async () => { await attesa(500); for (let i = 0; i < 3; i++) A.step(0.01); const n = { suono: A.sound.on, q: A.R.quality, sA: A.R.main.sceneA.uuid, sB: A.R.main.sceneB.uuid, corpo: document.body.className, nascosto: I.root.hidden, zitto: A.sound.quiet, m: media(guarda()) }; return { n, ERA }; });
  ok(f.n.suono === era.suono && f.n.q === era.q && f.n.sA === era.sA && f.n.sB === era.sB && !/inizio-on/.test(f.n.corpo) && f.n.nascosto && f.n.m > 1, 'chiudendo, il cielo e l’audio sono quelli di prima', f);
  const g = await p.evaluate(async () => { await apri('multi', true); const a = I.t.id + I.inFilm; document.querySelector('.in-top .calm-b:last-child').click(); await attesa(700); return { a, chiuso: !I.attivo, pila: pile(), stato: history.state }; }); ok(g.a === 'multitrue' && g.chiuso && g.pila === '', 'la crocetta chiude tutto in un colpo, e si riapre', g);
  const u = await p.evaluate(async () => { await apri('gelo', [3]); const a = I.m.stato(I.x).i; I.vai(I.m.durata - 0.3); I.va = true; const fine = await finche(() => !I.d.fine.hidden, 6000), n = [...I.d.fine.querySelectorAll('.pill')].map((x) => x.getAttribute('aria-label') || x.textContent); const poi = [...I.d.fine.querySelectorAll('.pill')].pop(); poi.click(); await attesa(500); const dopo = I.t.id; I.chiudi(); return { a, fine, n, dopo, va: I.va }; });
  ok(u.a === 3 && u.fine && u.n.length === 4 && u.dopo === 'strappo', 'si parte da un capitolo; alla fine il film propone il seguente', u);
};

// ------------------------------------------------------------------------------------------------ le strade per arrivarci
const strade = async (p, ok) => {
  const r = await p.evaluate(async () => {
    leggera(); const out = {}; await A.ask.open('Quando sono nate le prime stelle?'); await finche(() => document.querySelector('.ask-a .pill')); out.risposta = document.querySelector('.ask-a .ask-txt').textContent.slice(0, 60); document.querySelector('.ask-a .pill').click(); await finche(() => I.inFilm); await attesa(300); out.stelle = I.d.capN.textContent + '/' + pile(); I.chiudi(); await attesa(300);
    A.ask.open('Che cos’è il Big Rip?'); await finche(() => document.querySelector('.ask-a .pill')); await attesa(200); [...document.querySelectorAll('.ask-a .pill')].filter((b) => /film/i.test(b.textContent)).pop().click(); await finche(() => I.inFilm && I.t.id === 'strappo'); out.rip = I.t.id; I.chiudi(); await attesa(300);
    const cerca = async (t) => { A.ui.openSearch(); const q = document.getElementById('q'); q.value = t; q.dispatchEvent(new Event('input')); await attesa(260); return [...document.querySelectorAll('#q-res li .rn')].map((x) => x.textContent); }; out.penrose = await cerca('penrose'); out.marte = await cerca('marte'); out.bang = await cerca('big bang'); [...document.querySelectorAll('#q-res li')].pop().click(); await finche(() => I.inFilm); out.cerca = I.t.id; I.chiudi(); await attesa(300);
    const { DALLE_SCHEDE } = await import('/js/inizio.js'); out.schede = {}; for (const id in DALLE_SCHEDE) { const o = A.catalog.ensure(id); A.ui.select(o, A.catalog.get(id)); await A.ui.openSheet(); await finche(() => document.querySelector('#sheet-body .da-film'), 5000); const b = document.querySelector('#sheet-body .da-film'); if (!b) { out.schede[id] = 'manca'; continue; } b.click(); await finche(() => I.inFilm); await attesa(120); out.schede[id] = `${I.t.id}: ${I.m.cap[I.m.stato(I.x).i].c.it}`; I.chiudi(); await attesa(260); }
    A.ui.select(A.find('mars'), A.catalog.get('mars')); await A.ui.openSheet(); await attesa(300); out.senza = !document.querySelector('#sheet-body .da-film'); out.link = I.link(); return out;
  });
  ok(/^Le prime stelle\/inizio>inizio-film$/.test(r.stelle) && /cento o duecento/.test(r.risposta), 'Rigel risponde e apre il film al punto giusto', r); ok(r.rip === 'strappo', '«Che cos’è il Big Rip?» porta al suo film', r.rip);
  ok(r.penrose.includes('Eone dopo eone') && r.marte[0] === 'Marte' && !r.marte.some((x) => /universo|Big/.test(x)) && r.bang.includes('Il Big Bang') && r.cerca === 'bigbang', 'dalla ricerca, per nome e per autore', r);
  ok(JSON.stringify(r.schede) === JSON.stringify({ universe: 'bigbang: Prima di tutto', cmb: 'bigbang: La prima luce', cosmicweb: 'bigbang: Le galassie', momz14: 'bigbang: Le prime stelle', multiverso: 'multi: ' + r.schede.multiverso.slice(7) }) && r.senza, 'dalle schede dell’universo, ognuna al suo capitolo', r.schede); ok(/#nascita=\w+$/.test(r.link), 'ogni teoria ha il suo link', r.link);
};
const link = async (p, ok) => { const r = await p.evaluate(async () => { const t0 = performance.now(), su = await finche(() => I.attivo && !I.root.classList.contains('carica')); return { su, id: I.t.id, film: I.inFilm, hash: location.hash, intro: !!A.intro.active, s: Math.round((performance.now() - t0) / 100) / 10 }; }); ok(r.su && r.id === 'eoni' && !r.film && !r.hash && !r.intro, `il link apre la teoria giusta, senza passare dall’apertura (${r.s} s)`, r); };

// chi chiude mentre la prima teoria si prepara e ne apre subito un'altra, trova quella; chi chiude e basta, resta nel cielo
const fretta = async (p, ok) => {
  const r = await p.evaluate(async () => { const out = {}, t0 = performance.now(), prep = () => finche(() => I.root && I.root.classList.contains('carica')); I.apri('bigbang', true); await prep(); await attesa(60); I.chiudi(); out.presto = !I.attivo; I.apri('strappo', true); await finche(() => I.attivo && I.inFilm && I.t.id === 'strappo'); out.s = Math.round((performance.now() - t0) / 100) / 10; out.id = I.t.id; out.film = I.inFilm; out.pila = pile(); I.chiudi(); await attesa(600); out.dopo = [I.attivo, pile(), I.root.hidden]; return out; });
  ok(r.presto && r.id === 'strappo' && r.film && r.pila === 'inizio>inizio-film' && !r.dopo[0] && !r.dopo[1] && r.dopo[2], `chiudere mentre si prepara e aprirne un’altra: il tocco non si perde (${r.s} s)`, r);
};

// ------------------------------------------------------------------------------------------------ senza rete, qualità, movimento ridotto
const senzaRete = async (p, ok) => { const r = await p.evaluate(async () => { leggera(); await apri('bigbang', [10]); const t = document.querySelector('.toast, #toast'), out = { povera: I.povera, film: I.inFilm, avviso: t ? t.textContent : '' }; A.paused = true; a(I.x + 5); out.m = media(guarda()); a(I.m.cap[8].t0 + 3); out.m2 = media(guarda()); out.gl = gl(); return out; }); ok(r.povera && r.film && r.m > 1 && r.m2 > 0.5 && !r.gl, 'senza i dati della rete cosmica il film si vede lo stesso', r); };
const qualita = async (p, ok) => {
  const r = await p.evaluate(async () => { A.R.forceSize = { w: 180, h: 390 }; A.R.resize(true); await apri('bigbang', true); await attesa(600); A.paused = true; const out = {}; for (const [n, x] of [['nebbia', I.m.cap[3].t0 + 5], ['mappa', I.m.cap[8].t0 + 3], ['rete', I.m.cap[10].t0 + 8]]) for (const Q of ['essenziale', 'equilibrata', 'cinema', 'ultra']) { A.setQuality(Q); a(x); (out[n] = out[n] || []).push(+media(guarda()).toFixed(1)); } return { out, gl: gl() }; });
  ok(!r.gl && Object.values(r.out).every((v) => Math.min(...v) > 1 && Math.max(...v) / Math.min(...v) < 2.6), `le quattro qualità si somigliano (${Object.entries(r.out).map(([k, v]) => k + ' ' + v.join('/')).join(', ')})`, r);
};
const calmo = async (p, ok) => { const r = await p.evaluate(async () => { leggera(); await apri('rimbalzo', true); await attesa(300); A.paused = true; let x = 0, m = 0; for (let t = 0; t < I.m.durata; t += 0.1) { const l = I.m.stato(t).s.lampo; if (l > m) { m = l; x = t; } } a(x); return { lento: I.lento, m, l: I.s.uf.uLampo.value, x }; }); ok(r.lento && r.m > 0.9 && r.l <= 0.62, `con «riduci movimento» i lampi restano deboli (${r.l && r.l.toFixed(2)} invece di 3)`, r); };

// ------------------------------------------------------------------------------------------------ il film salvato come video
const video = async (p, ok) => {
  const r = await p.evaluate(async () => {
    leggera(); await apri('rimbalzo', [2]); I.pausa(); await attesa(200); const V = await import('/js/iniziovideo.js'), era = { x: I.x, q: A.R.quality, on: A.sound.on }, out = { era }, scatole = async (b) => { const u = new DataView(await b.arrayBuffer()), v = []; let p = 0; while (p + 8 <= u.byteLength) { const n = u.getUint32(p) === 1 ? Number(u.getBigUint64(p + 8)) : u.getUint32(p); v.push(String.fromCharCode(u.getUint8(p + 4), u.getUint8(p + 5), u.getUint8(p + 6), u.getUint8(p + 7))); if (!n) break; p += n; } return [v.join(), p === u.byteLength]; };
    const dur = (b) => new Promise((si) => { const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.onloadeddata = () => si([+v.duration.toFixed(2), v.videoWidth, v.videoHeight]); v.onerror = () => si('non si apre'); v.src = URL.createObjectURL(b); });
    const a = await V.riprendi(I, { formato: '9:16', mis: [180, 320], fps: 10, da: 18, secs: 1.2 }); out.a = { s: await scatole(a.blob), d: await dur(a.blob), audio: a.audio, sil: a.silenzio };
    const b = await V.riprendi(I, { formato: '16:9', mis: [320, 180], fps: 10, da: I.m.durata, secs: 1, testi: true, musica: false }); out.b = { s: await scatole(b.blob), d: await dur(b.blob), audio: b.audio };
    let n = 0; out.c = await V.riprendi(I, { formato: '1:1', mis: [180, 180], fps: 10, secs: 60, annullato: () => ++n > 12 }); out.dopo = { x: I.x, q: A.R.quality, on: A.sound.on, ripresa: I.ripresa, ferma: A.paused, w: A.R.forceSize, cap: !!A.sound.cap }; return out;
  });
  ok(r.a.s[0] === 'ftyp,moov,free,mdat' && r.a.s[1] && Math.abs(r.a.d[0] - 1.2) < 0.08 && r.a.d[1] === 180 && r.a.audio && !r.a.sil, `il film salvato è un MP4 intero, con la musica (${r.a.d.join(' ')} ${r.a.audio})`, r); ok(r.b.s[1] && r.b.d[1] === 320 && !r.b.audio, 'anche muto e in orizzontale', r.b);
  ok(r.c === null && r.dopo.x === r.era.x && r.dopo.q === r.era.q && r.dopo.on === r.era.on && !r.dopo.ripresa && !r.dopo.ferma && !r.dopo.w && !r.dopo.cap, 'si annulla, e tutto torna com’era', r);
  const q = await p.evaluate(async () => { await I.salva(); await attesa(400); const su = pile(), s = [...document.querySelectorAll('.iv-r .seg button')].map((b) => b.textContent); document.querySelector('.iv .pill').click(); await finche(() => I.ripresa); await attesa(900); const gira = [document.querySelector('.iv-v canvas').width, document.querySelector('.iv-s').textContent]; return { su, s, gira }; });
  await p.goBack(); const z = await p.evaluate(async () => { const giu = await finche(() => !I.ripresa, 15000); await attesa(200); return { giu, pila: pile(), ferma: A.paused, va: I.va }; }); ok(q.su === 'inizio>inizio-film>inizio-video' && q.s.length === 10 && q.s.includes('Rigel racconta') && q.gira[0] === 1080 && z.giu && z.pila === 'inizio>inizio-film' && !z.ferma, 'dal pannello: si sceglie, parte, e Indietro lo ferma', { q, z });
};

// ogni film dall'inizio alla fine, un fotogramma dopo l'altro: l'immagine non deve mai cambiare di colpo. Sono apposta soltanto i lampi e la parete della bolla che ci passa addosso in «Senza preavviso»
const salti = (ids) => async (p, ok) => {
  const r = await p.evaluate(async (ids) => {
    A.setQuality('essenziale'); A.R.forceSize = { w: 90, h: 195 }; A.R.resize(true); await apri(ids[0], true); const FPS = 12, out = []; let n = 0;
    for (const id of ids) {
      if (id !== I.t.id) { I.galleria(); I.scegli(id); await attesa(60); I.gioca(); } A.paused = true; I.va = false; await attesa(700); const D = I.m.durata, d = [], l = []; let q0 = null;
      for (let i = 0; i < D * FPS; i++) { I.x = Math.min(D, i / FPS); I.passo(1 / FPS); const q = guarda(45, 98); d.push(q0 ? diff(q0, q) : 0); l.push(I.m.stato(I.x).s.lampo); q0 = q; n++; if (i % 25 === 0) await attesa(0); }
      for (let i = 2; i < d.length; i++) { const v = [...d.slice(Math.max(1, i - 6), i), ...d.slice(i + 1, i + 7)].sort((a, b) => a - b), m = v[v.length >> 1]; if (d[i] > 3 + 3.5 * m && Math.max(l[i], l[i - 1]) < 0.02 && !(id === 'vuoto' && I.m.stato(i / FPS).i === 2 && Math.abs(I.m.stato(i / FPS).u - 0.34) < 0.03)) out.push(`${id} a ${(i / FPS).toFixed(1)} s (${I.m.cap[I.m.stato(i / FPS).i].c.it}): ${d[i].toFixed(1)}, vicini ${m.toFixed(1)}`); }
    } return { n, out, gl: gl() };
  }, ids);
  ok(!r.gl && r.n > 100 && !r.out.length, `${r.n} fotogrammi di fila, l’immagine non salta mai`, r.out.length ? r.out.slice(0, 12) : r);
};

// «Buchi bianchi»: alle distanze in cui i conti cambiano forma (un raggio e mezzo, l'orizzonte, il centro) l'immagine deve restare la stessa. Si confronta un attimo prima e un attimo dopo:
// qui la caduta è così veloce che nei «salti», a dodici fotogrammi al secondo, un pezzo di gas che sparisce si confonde con il movimento
const soglie = async (p, ok) => {
  const r = await p.evaluate(async () => {
    A.setQuality('essenziale'); A.R.forceSize = { w: 180, h: 390 }; A.R.resize(true); await apri('bianco', true); A.paused = true; I.va = false; await attesa(700); const { RAGGIO, OROLOGIO } = await import('/js/cadutadati.js'), C = I.m.cap, w = (x) => I.m.stato(x).s.cadw, out = [];
    const quando = (W, a, b) => { for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (w(m) < W) a = m; else b = m; } return (a + b) / 2; }, foto = (x) => { I.x = x; I.passo(0); return guarda(90, 195); };
    for (const [nome, W] of [['tre raggi, cadendo', -OROLOGIO(3)], ['un raggio e mezzo, cadendo', -OROLOGIO(1.5)], ['l’orizzonte, cadendo', -OROLOGIO(1)], ['il centro', 0], ['l’orizzonte, uscendo', OROLOGIO(1)], ['un raggio e mezzo, uscendo', OROLOGIO(1.5)], ['tre raggi, uscendo', OROLOGIO(3)]]) {
      const x = quando(W, C[1].t0 + 0.1, C[8].t0 - 0.1), e = 0.002, q = [-3, -1, 1, 3].map((k) => foto(x + k * e)); await attesa(0); out.push([nome, +x.toFixed(2), +RAGGIO(w(x)).toFixed(3), +diff(q[1], q[2]).toFixed(2), +Math.max(diff(q[0], q[1]), diff(q[2], q[3])).toFixed(2)]);
    }
    A.R.forceSize = { w: 360, h: 780 }; A.R.resize(true); const punti = [];          // e dentro il nero non deve accendersi niente, neanche un puntino
    for (const q of [1.49, 1.4, 1.3, 1.15, 1.01, 0.9, 0.6, 0.3]) { foto(quando(-OROLOGIO(q), C[1].t0 + 0.1, C[8].t0 - 0.1)); const L = guarda(360, 780), cx = 180, cy = 390 * (1 - I._alto); let R0 = 0; while (R0 < 170 && L[Math.round(cy) * 360 + cx + R0] < 40) R0++; let n = 0, piu = 0; for (let y = -R0; y <= R0; y++) for (let x = -R0; x <= R0; x++) if (x * x + y * y < 0.6 * R0 * R0) { const l = L[Math.round(cy + y) * 360 + cx + x]; if (l > 4) n++; piu = Math.max(piu, l); } punti.push([q, R0, n, +piu.toFixed(1)]); await attesa(0); }
    return { out, punti, gl: gl() };
  });
  ok(r.punti.every(([, q, n]) => q > 60 && !n), `dentro il cerchio nero non si accende neanche un puntino, a ${r.punti.length} distanze dal centro`, r.punti);
  const male = r.out.filter(([, , , d, v]) => d > 0.35 + 3 * v); ok(!r.gl && r.out.length === 7 && !male.length, `alle ${r.out.length} distanze in cui i conti cambiano forma l’immagine non salta (${r.out.map((q) => `${q[3]} su ${q[4]}`).join(', ')})`, male.length ? male : r);
};

// le scritte dentro i video: tutti i capitoli, nei quattro formati e in due lingue; ci sono tutte, stanno nel foglio e non si toccano
const scritte = async (p, ok) => {
  const r = await p.evaluate(async () => {
    leggera(); await apri('bigbang', true); I.pausa(); const V = await import('/js/iniziovideo.js'), { TEORIE } = await import('/js/iniziodati.js'), { setLang } = await import('/js/i18n.js'), gl = document.createElement('canvas'), P = CanvasRenderingContext2D.prototype, F = P.fillText, male = []; let n = 0, log = null; gl.width = gl.height = 8;
    P.fillText = function (t, x, y) { if (log) { const q = this.measureText(t), l = q.width, s = this.textAlign === 'center' ? x - l / 2 : x; log.push({ t, s, d: s + l, y, a: this.globalAlpha, f: +/(\d+)px/.exec(this.font)[1], su: y - q.actualBoundingBoxAscent, giu: y + q.actualBoundingBoxDescent }); } return F.call(this, t, x, y); };
    for (const L of ['it', 'en']) { setLang(L); for (const te of TEORIE) {
      if (te.id !== I.t.id) { I.galleria(); I.scegli(te.id); await attesa(20); I.gioca(); I.pausa(); } const D = I.m.durata;
      for (const [k, q] of Object.entries(V.FORMATI)) {
        const w = q.w / 2, h = q.h / 2, pg = new V.Pagina(I, w, h, q.m, true); await pg.pronto;
        for (const [j, c] of [...I.m.cap, null].entries()) {
          const x = c ? c.t0 + c.d * 0.45 : D + 2; I.x = Math.min(x, D); log = []; pg.disegna(gl, Math.round(x * 30), 30); const S = log.filter((e) => e.a > 0.02 || !Number.isFinite(e.y)), dove = `${L} ${te.id} ${k} ${c ? c.c.it : 'firma'}`; log = null; n++;
          if (S.some((e) => !Number.isFinite(e.s) || !Number.isFinite(e.y))) male.push(dove + ': posizione che non è un numero'); if (S.some((e) => e.s < 0.02 * w || e.d > 0.98 * w || e.y - e.f < 0 || e.y > 0.985 * h)) male.push(dove + ': fuori dal foglio');
          S.forEach((e, i) => S.slice(i + 1).forEach((o) => { const [g, p] = e.f > o.f ? [e, o] : [o, e]; if (e.s < o.d - 1 && o.s < e.d - 1 && (g.f > 3 * p.f ? Math.max(e.su, o.su) - Math.min(e.giu, o.giu) < 0.3 * p.f : Math.abs(e.y - o.y) < 0.8 * g.f)) male.push(`${dove}: «${e.t}» e «${o.t}»`); }));          // accanto a una cifra enorme (i secondi della caduta) si guarda l'inchiostro vero, non la riga
          if (c && c.c.eta) { const Y = [0.1, 0.2, 0.3, 0.45, 0.6, 0.7, 0.8, 0.9].map((v) => { I.x = c.t0 + c.d * v; log = []; pg.disegna(gl, Math.round(I.x * 30 / 3) * 3, 30); const q = log.find((e) => e.t === (L === 'it' ? c.c.it : c.c.en)); log = null; return Math.round(q ? q.y : -1); }); if (Math.max(...Y) !== Math.min(...Y)) male.push(`${dove}: la didascalia si sposta (${Y})`); }
          const tutto = S.map((e) => e.t).join(' '); if (c ? !tutto.includes(L === 'it' ? c.c.it : c.c.en) || !tutto.includes(L === 'it' ? c.c.tit : c.c.ten) : !tutto.includes('Illùminati')) male.push(dove + ': manca qualcosa');
        }
      }
    } } P.fillText = F; setLang('it'); return { n, m: [...new Set(male)] };
  });
  ok(r.n === 2 * 4 * (91 + 16) && !r.m.length, `${r.n} pagine dei video, nei quattro formati e in due lingue: ogni scritta c’è, sta nel foglio e non ne tocca un’altra`, [r.n, r.m.length, ...r.m.slice(0, 8)]);
};

// ------------------------------------------------------------------------------------------------ la voce di Rigel. Nel film è una traccia: parte con il capitolo, si ferma in pausa, riprende dalla parola giusta, e il film la aspetta
const spia = (p) => p.evaluate(async () => { leggera(); const rg = A.rigel, dì = rg.say.bind(rg); window.rg = rg; window.dette = []; rg.say = (l, q) => { dette.push({ id: q.id, x: I.x, da: q.da || 0, l }); return dì(l, q).then((v) => { if (q.id === 'in-film') window.finita = [v, I.x]; return v; }); }; await rg.cardsReady(); });
const voce = async (p, ok) => {
  await spia(p); const r = await p.evaluate(async () => {
    const out = {}, log = [], giro = setInterval(() => { if (rg.punto !== null) log.push([I.x, rg.punto]); }, 80); await apri('strappo', true); const C = I.m.cap, dove = (x) => C[I.m.stato(x).i]; await finche(() => I.x > C[1].t0 + 3); clearInterval(giro);
    out.parte = dette.map((d, i) => [+(d.x - C[i].t0 - C[i].aria).toFixed(2), d.da]); out.ultima = [Math.max(...log.filter((l) => l[0] < C[1].t0).map((l) => l[1])), C[0].c.voce]; const sf = log.map((l) => l[0] - dove(l[0]).t0 - dove(l[0]).aria - l[1]); out.scarto = [+Math.min(...sf).toFixed(2), +Math.max(...sf).toFixed(2)];
    I.pausa(); await attesa(250); out.tace = !rg.speaking; dette.length = 0; I.pausa(); await finche(() => rg.punto !== null, 6000); out.riprende = dette.map((d) => [d.da, +(d.x - C[1].t0 - C[1].aria).toFixed(2)]);
    dette.length = 0; I.vai(C[3].t0 + 0.02); await finche(() => dette.length, 6000); out.salto = dette.map((d) => [dove(d.x) === C[3], d.da]); I.va = false; await attesa(150); dette.length = 0; I.vai(C[2].t0 + C[2].aria + C[2].c.voce - 0.2); I.va = true; await attesa(200); out.coda = dette.length; return out;
  });
  ok(r.parte.length === 2 && r.parte.every((v) => v[0] >= 0 && v[0] < 0.35 && !v[1]), 'ogni capitolo ha la sua frase, che comincia poco dopo di lui', r); ok(r.ultima[0] > r.ultima[1] - 0.5, 'e finisce prima del capitolo seguente', r.ultima); ok(r.scarto[0] > -1.2 && r.scarto[1] < 0.9, `film e voce vanno insieme (da ${r.scarto[0]} a ${r.scarto[1]} s, disegnando senza scheda grafica)`, r.scarto);
  ok(r.tace && r.riprende.length === 1 && r.riprende[0][0] > 1 && Math.abs(r.riprende[0][0] - r.riprende[0][1]) < 0.1, 'in pausa tace, e riprende dalla parola giusta', r); ok(r.salto.length === 1 && r.salto[0][0] && !r.salto[0][1] && !r.coda, 'dopo un salto dice la frase del nuovo capitolo; se è quasi finita la lascia andare', r);
  const m = await p.evaluate(async () => { const out = {}, T = () => A.mixer.box.querySelector('.au-voce').textContent; I.vai(I.m.cap[1].t0 + 0.02); I.va = true; await finche(() => rg.speaking, 6000); A.mixer.apri(); await attesa(150); out.su = T(); A.mixer.box.querySelector('.au-voce .au-b').click(); await attesa(200); out.giu = T(); out.tace = !rg.speaking && !I.voceAccesa; const x = I.x; await attesa(700); out.va = I.x > x + 0.2; A.mixer.accendi('voce', true); out.on = I.voceAccesa; A.mixer.chiudi(); I.vai(I.m.cap[2].t0 + 0.02); await finche(() => rg.speaking, 6000); out.ancora = rg.legge('in-film'); out.pronte = rg._keep.size; I.galleria(); await attesa(150); out.via = [rg.speaking, rg._keep.size, rg._blobs.size]; return out; });
  ok(/sta parlando/.test(m.su) && /spenta nei film/.test(m.giu) && m.tace && m.va && m.on && m.ancora, 'dai comandi dell’audio si spegne (il film continua) e si riaccende', m); ok(m.pronte === 2 && !m.via.some(Boolean), 'tiene pronte due frasi sole; uscendo dal film tace e non tiene niente', m);
};
const voceLenta = async (p, ok) => {
  await spia(p); const r = await p.evaluate(async () => { const out = {}, u = rg._url.bind(rg), prova = async () => { window.finita = null; if (I.inFilm) I.galleria(); I.gioca(0); await finche(() => window.finita, 40000); return [...(finita || [0, 99]), I.m.cap[1].t0]; }; await apri('strappo');
    rg._url = (k, l) => new Promise((y, n) => setTimeout(() => u(k, l).then(y, n), 2500)); out.rete = await prova(); rg._url = u; const v = rg.cfg.rate; rg.cfg.rate = 0.75; out.piano = await prova(); rg.cfg.rate = v; rg._url = () => Promise.reject(new Error('niente rete')); I.galleria(); I.gioca(0); out.senza = await finche(() => I.x > 3, 20000); return out; });
  ok(r.rete[0] && r.rete[1] < r.rete[2], 'se la frase arriva in ritardo il film la aspetta, e la dice tutta', r); ok(r.piano[0] && r.piano[1] < r.piano[2], 'se la voce è più lenta, il film va al suo passo', r); ok(r.senza, 'se non arriva, il film va avanti lo stesso', r);
};
const voceSchede = async (p, ok) => {
  await spia(p); const r = await p.evaluate(async () => {
    const out = {}; await apri('bigbang'); const b = I.d.ascolta.querySelector('button'); b.click(); await finche(() => rg.speaking, 6000); out.idea = [rg.legge('in-idea'), b.classList.contains('on')]; I.scegli('nulla'); await attesa(150); out.cambio = !rg.speaking; I.scegli('bigbang'); I.scheda(); await attesa(500);
    const N = I.da.letture(I.t).filter((x) => x.sec !== 'idea').length, P = document.querySelector('.in-p'), q = (id) => P.querySelector(`[data-rg-listen="${id}"]`), acceso = () => [...P.querySelectorAll('.rg-read')].map((e) => e.textContent.slice(0, 60)); q('in-scheda').click(); await finche(() => acceso().length, 6000); out.tutta = [rg._cur.parts.length, acceso(), N]; const r = P.querySelector('.rg-read').getBoundingClientRect(); out.vede = r.top >= 0 && r.top < innerHeight;
    q('in-pro').click(); await finche(() => rg.legge('in-pro') && acceso().length, 6000); await attesa(300); out.prove = [rg._cur.parts.length, acceso(), I.t.pro[0].it.slice(0, 40)]; const e = P.querySelector('.rg-read'), g = getComputedStyle(e), k = getComputedStyle(e, '::before'); out.segno = parseFloat(g.paddingLeft) - parseFloat(k.left); A.panels.closeTop(); await attesa(400); out.chiusa = !rg.speaking;
    out.parti = []; for (const t of I.da.TEORIE) { I.scegli(t.id); I.scheda(); await attesa(40); out.parti.push([t.id, I.d.ascolta.querySelectorAll('button').length, [...document.querySelectorAll('.in-p')].pop().querySelectorAll('[data-rg-listen]').length]); A.panels.closeTop(); await attesa(40); } return out;
  });
  ok(r.idea[0] && r.idea[1] && r.cambio, 'accanto all’idea c’è l’altoparlante; cambiando teoria tace', r.idea); ok(r.tutta[1].length === 1 && r.vede && r.tutta[0] === r.tutta[2], 'la scheda si ascolta tutta, con la frase accesa mentre la dice', r.tutta);
  ok(r.prove[1].length === 1 && r.prove[1][0].includes(r.prove[2]) && r.segno >= 16 && r.chiusa, 'o una parte sola; chiudendola tace', [r.prove, r.segno, r.chiusa]); ok(r.parti.every((x) => x[1] === 1 && x[2] === 6), 'per tutte le sedici teorie', r.parti.filter((x) => x[1] !== 1 || x[2] !== 6));
};
const voceInglese = async (p, ok) => { await spia(p); const r = await p.evaluate(async () => { const out = {}; await apri('strappo'); out.idea = I.d.ascolta.querySelectorAll('button').length; I.scheda(); await attesa(300); out.scheda = document.querySelectorAll('.in-p [data-rg-listen]').length; A.panels.closeTop(); await attesa(200); I.gioca(0); await finche(() => I.x > 2.5, 20000); out.dette = dette.length; I.pausa(); await I.salva(); await attesa(300); out.video = [...document.querySelectorAll('.iv-r .seg button')].map((b) => b.textContent); return out; }); ok(!r.idea && !r.scheda && !r.dette && r.video.length === 8 && !r.video.some((x) => /Rigel/.test(x)), 'in inglese, che non ha registrazioni, nessun altoparlante e nessuna voce promessa', r); };
// nei video salvati: la voce si sente dal secondo giusto, la musica le sta sotto. Il suono si rilegge dal file appena fatto
const voceVideo = async (p, ok) => {
  await spia(p); const r = await p.evaluate(async () => {
    await apri('strappo', true); I.pausa(); await attesa(200); const V = await import('/js/iniziovideo.js'), out = {}, C = I.m.cap; const onda = async (b) => (await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await b.arrayBuffer())).getChannelData(0), forte = (x, a, b) => { let s = 0; const i = Math.round(a * 48000), j = Math.min(x.length, Math.round(b * 48000)); for (let k = i; k < j; k++) s += x[k] * x[k]; return 10 * Math.log10(s / Math.max(1, j - i) + 1e-12); };
    const fai = (o) => V.riprendi(I, { formato: '9:16', mis: [90, 160], fps: 5, testi: false, ...o }); const a = await fai({ da: C[1].t0 - 1, secs: 5, musica: false }), x = await onda(a.blob); let i = 0; while (i < x.length && Math.abs(x[i]) < 0.02) i++; out.sola = { audio: a.audio, mute: a.mute, da: +(i / 48000).toFixed(2), dB: forte(x, 2, 5) };
    const b = await fai({ da: C[1].t0 - 1, secs: 5 }), m = await fai({ da: C[1].t0 - 1, secs: 5, voce: false }), y = await onda(b.blob), z = await onda(m.blob); out.picco = y.reduce((q, v) => Math.max(q, Math.abs(v)), 0); const sotto = y.map((v, k) => v - (x[k] || 0)); out.sotto = forte(sotto, 2, 5); out.senza = forte(z, 2, 5); out.prima = [forte(y, 0.1, 1.3), forte(z, 0.1, 1.3)];       // ciò che resta tolta la voce è la musica
    rg._url = null; const f = window.fetch; window.fetch = (u, o) => (/voce\/it\//.test(String(u)) ? Promise.reject(new Error('niente rete')) : f(u, o)); const n = await fai({ da: 0, secs: 2.5 }); window.fetch = f; out.muta = n && [n.mute, n.audio]; return out;
  });
  ok(r.sola.audio && !r.sola.mute && Math.abs(r.sola.da - 1.5) < 0.15, `nel video la voce comincia al suo posto (a ${r.sola.da} s invece di 1,5)`, r); ok(r.sola.dB - r.sotto > 7 && r.sola.dB - r.sotto < 18 && r.picco <= 1, `la musica le sta sotto di ${(r.sola.dB - r.sotto).toFixed(0)} dB, e si sente ancora`, r); ok(r.prima[1] - r.prima[0] > 4 && r.senza > r.sotto + 8, 'senza la voce la musica resta piena', r); ok(r.muta && r.muta[0] === 1 && r.muta[1], 'se una frase non arriva il video si fa lo stesso, e lo dice', r.muta);
};

const PARTI = { galleria: [{}, galleria], immagini: [{}, immagini(['bigbang'])], 'immagini 2': [{}, immagini(['nulla', 'specchio', 'rimbalzo', 'ciclico', 'eoni', 'corde', 'bucomadre'])], particelle: [{}, particelle], 'immagini 3': [{}, immagini(['stazionario', 'statico', 'multi', 'gelo', 'strappo', 'crollo', 'vuoto'])], 'immagini 4': [{}, immagini(['bianco'])], soglie: [{}, soglie], comandi: [{}, comandi], strade: [{}, strade], link: [{ coda: '#nascita=eoni' }, link], fretta: [{}, fretta], 'scritte dei video': [{}, scritte], 'salti 1': [{}, salti(['bigbang'])], 'salti 2': [{}, salti(['nulla', 'specchio', 'rimbalzo', 'ciclico', 'eoni'])], 'salti 3': [{}, salti(['corde', 'bucomadre', 'stazionario', 'statico', 'multi'])], 'salti 4': [{}, salti(['gelo', 'strappo', 'crollo', 'vuoto'])], 'salti 5': [{}, salti(['bianco'])],
  '360×780': [{}, testi], '320×568': [{ w: 320, h: 568 }, testi], '780×360': [{ w: 780, h: 360 }, testi], '360×780 en': [{ lang: 'en-GB' }, testi], 'senza rete': [{ zitti: /univ\/|ERR_FAILED/, prima: (p) => p.route(/assets\/univ\//, (r) => r.abort()) }, senzaRete], qualità: [{}, qualita], calmo: [{ cx: { reducedMotion: 'reduce' } }, calmo], video: [{}, video], 'voce nel film': [{}, voce], 'voce lenta': [{}, voceLenta], 'voce nelle schede': [{}, voceSchede], 'voce in inglese': [{ lang: 'en-GB' }, voceInglese], 'voce nei video': [{}, voceVideo] };
(async () => {
  const ignoti = solo.filter((s) => !Object.keys(PARTI).some((n) => n.startsWith(s))); if (ignoti.length) { console.log(`  NO  nessuna parte si chiama così: ${ignoti.join(', ')}. Ci sono: ${Object.keys(PARTI).join(', ')}`); process.exit(1); }          // un nome scritto male non deve sembrare una prova superata
  await new Promise((y) => srv.listen(0, '127.0.0.1', y)); const t0 = Date.now();
  const da = Object.entries(PARTI).filter(([n]) => (solo.length ? solo.some((s) => n.startsWith(s)) : !n.startsWith('salti'))), lavora = async () => {      // ogni parte col suo browser: «testi» manda alla grafica migliaia di fotogrammi, e qui, senza scheda grafica, restano 30 s di lavoro in coda: la parte dopo, nello stesso browser, aspettava e scadeva
    let x; while ((x = da.shift())) { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }); console.log(await pagina(b, x[0], ...x[1])); await b.close(); }
  }; await Promise.all([lavora(), lavora(), lavora()]);
  srv.close(); if (!solo.length) console.log('  --  i «salti» si chiedono per nome (vedi in cima al file)'); console.log(`${male ? `\n${male} cose non tornano` : '\nTutto a posto'} (${Math.round((Date.now() - t0) / 1000)} s)`); process.exit(male ? 1 : 0);
})();
