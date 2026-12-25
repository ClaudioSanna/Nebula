#!/usr/bin/env node
/* Tutto quello che c'è scritto si deve poter leggere: ogni scheda (con le parti richiudibili aperte), ogni pannello, le scritte dentro i disegni, le didascalie dei viaggi e dell'apertura.
 * Si scorre solo ciò che un dito può scorrere, poi si guarda se la prima e l'ultima riga di ogni testo stanno dentro lo schermo. Cinque schermi: il telefono, il telefono con la barra
 * del browser, il telefono coricato, un telefono piccolo, il telefono con i caratteri grandi di Android (la pagina si stringe a 277). Circa un minuto (girano insieme). Serve Playwright.
 * Uso: node tools/kosmico/prova-schede.cjs [cartella di Kosmico]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let male = 0;

// nel browser: i testi di `root` che non si riescono a portare tutti sullo schermo
const LEGGI = () => {
  const testo = (n) => n.getClientRects().length && !n.closest('svg, select, [aria-hidden="true"]') && [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && getComputedStyle(n).visibility !== 'hidden';
  window.testi = (root) => [...root.querySelectorAll('*')].filter(testo);
  window.leggi = (root) => {
    const W = innerWidth, H = innerHeight, no = [];
    const avi = (n) => { const o = []; for (let e = n.parentElement; e && e !== document.documentElement; e = e.parentElement) o.push(e); return o; }, scorre = (v) => /auto|scroll/.test(v);
    const vivi = window.testi(root);
    for (const n of vivi) {
      const su = avi(n), dita = su.filter((e) => { const c = getComputedStyle(e); return (scorre(c.overflowY) && e.scrollHeight > e.clientHeight + 1) || (scorre(c.overflowX) && e.scrollWidth > e.clientWidth + 1); });
      const visto = (fine) => {
        for (const e of dita) { const q = n.getBoundingClientRect(), r = e.getBoundingClientRect(), c = getComputedStyle(e); if (scorre(c.overflowY)) e.scrollTop += fine ? q.bottom - r.bottom + 6 : q.top - r.top - 6; if (scorre(c.overflowX)) e.scrollLeft += q.left - r.left - 6; }
        const q = n.getBoundingClientRect(), A = { t: 0, b: H, l: 0, r: W };
        for (const e of su) { const c = getComputedStyle(e); if (c.overflowY !== 'visible' || c.overflowX !== 'visible') { const r = e.getBoundingClientRect(); A.t = Math.max(A.t, r.top); A.b = Math.min(A.b, r.bottom); A.l = Math.max(A.l, r.left); A.r = Math.min(A.r, r.right); } if (c.position === 'fixed') break; }
        return (fine ? q.bottom <= A.b + 1.5 : q.top >= A.t - 1.5) && q.left >= A.l - 1.5 && q.right <= A.r + 1.5;
      };
      const s = getComputedStyle(n), tagliato = (n.scrollWidth > n.clientWidth + 1 && s.overflowX === 'hidden') || (n.scrollHeight > n.clientHeight + 3 && s.overflowY === 'hidden');
      const a = visto(false), z = visto(true); if (!a || !z || tagliato) no.push(`${tagliato ? 'tagliato' : !z ? 'finisce sotto' : 'comincia sopra'}: «${n.textContent.trim().slice(0, 50)}»`);
    }
    return { n: vivi.length, no };
  };
};
async function telefono(b, w, h, fai) {
  const righe = [], ok = (c, m, nota = '') => { if (!c) male++; righe.push(`${c ? '  ok  ' : '  NO  '}${w}×${h} ${m}${c ? '' : '  → ' + (typeof nota === 'string' ? nota : JSON.stringify(nota)).slice(0, 420)}`); };
  const cx = await b.newContext({ viewport: { width: w, height: h }, locale: 'it-IT', hasTouch: true, isMobile: true }), p = await cx.newPage(), errori = []; p.on('pageerror', (e) => errori.push(e.message));
  await p.addInitScript(LEGGI);
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await p.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 });
    await p.evaluate(() => { window.A = window.__k.app; A.draw = () => {}; A.paused = true; window.wait = (ms) => new Promise((y) => setTimeout(y, ms)); }); await fai(p, ok);
  } catch (e) { ok(false, 'la prova si è fermata', String(e).slice(0, 300)); }
  ok(!errori.length, 'nessun errore', errori.slice(0, 3)); await cx.close(); return righe.join('\n');
}

// tutte le schede scritte a mano e una su cento di quelle automatiche, aperte come le apre il telefono
const schede = async (p, ok) => {
  const r = await p.evaluate(async () => {
    const ui = A.ui, b = document.getElementById('sheet-body'), out = { n: 0, giu: [], lato: [], stati: {} }, st = document.createElement('style'); st.textContent = '#sheet,#sheet::after{transition:none!important}'; document.head.append(st);
    const auto = A.catalog.list.filter((e) => /^s:|^exop?:/.test(e.id)), passo = Math.max(1, Math.floor(auto.length / 60)), lista = A.catalog.list.filter((e) => !/^s:|^exop?:/.test(e.id)).concat(auto.filter((_, i) => i % passo === 0)); let primo = true;
    for (const e of lista) {
      const o = A.catalog.ensure(e.id); if (!o) continue; ui.select(o, e); await ui.openSheet(); if (primo) { await wait(300); primo = false; } const card = b.querySelector('.card'); if (!card) continue; out.n++;
      b.querySelectorAll('details').forEach((d) => { d.open = true; }); b.scrollTop = 1e7; const vivi = window.testi(card), R = b.getBoundingClientRect(), fondo = Math.max(...vivi.map((n) => n.getBoundingClientRect().bottom)) - Math.min(innerHeight, R.bottom);
      if (fondo > 1) out.giu.push([e.id, Math.round(fondo)]); if (vivi.some((n) => { const q = n.getBoundingClientRect(); return q.right > R.right + 1 || q.left < R.left - 1; })) out.lato.push(e.id);
    }
    for (const s of ['peek', 'half', 'full']) { ui._setSheet(s); b.scrollTop = 1e7; out.stati[s] = Math.round(b.querySelector('.card').lastElementChild.getBoundingClientRect().bottom - innerHeight); }
    return out;
  });
  ok(r.n > 300 && !r.giu.length, `${r.n} schede si leggono fino all’ultima riga`, `${r.giu.length} no, fino a ${Math.max(0, ...r.giu.map((x) => x[1]))} px sotto lo schermo: ${r.giu.slice(0, 5).map((x) => x[0]).join(', ')}`); ok(!r.lato.length, 'nessun testo esce di lato', r.lato.slice(0, 5));
  ok(Object.values(r.stati).every((x) => x <= 0), 'la scheda si legge tutta sia appena aperta, sia a metà, sia alta', r.stati);
  const l = await p.evaluate(async () => {      // il segno di ciò che Rigel sta leggendo
    A.ui.select(A.catalog.ensure('m87bh'), A.catalog.list.find((e) => e.id === 'm87bh')); await A.ui.openSheet(); await wait(300); const out = { n: 0, sposta: 0, copre: 0 }, righe = (n) => { const g = document.createRange(); g.selectNodeContents(n); return [...g.getClientRects()].map((q) => [q.left, q.top, q.right].map(Math.round)); };
    for (const { n } of A.rigel.cardNodes(document.querySelector('#sheet-body .card'))) { const a = righe(n); n.classList.add('rg-read'); const b = righe(n); out.n++; if (String(a) !== String(b)) out.sposta++; if (Math.min(...b.map((q) => q[0])) - n.getBoundingClientRect().left < 5) out.copre++; n.classList.remove('rg-read'); }
    return out;
  });
  ok(l.n > 8 && !l.sposta && !l.copre, `mentre Rigel legge: ${l.n} testi segnati, nessuno si sposta e la barretta non copre le lettere`, l);
};
// i pannelli
const PANNELLI = { impostazioni: ['ui.openSettings()', '#settings', 'ui.closeSettings()'], ricerca: ["ui.openSearch(); a.ui._results('a')", '#search', 'ui.closeSearch()'], Scopri: ['hub.open()'], Viaggi: ['tours.openList()'], 'Costruisci un viaggio': ['editor.open()'], confronti: ['compare.open()', '#compare, .cmp, .kp'], condividi: ['share.share()'], 'calendario del cielo': ['calendar.open()'], 'cielo da qui': ['here.open()'], 'atlante dei nomi': ['names.open()'], 'il Sole nel tempo': ["sunlife.open('sun')"], origine: ["sunlife.open('origin')"], laboratorio: ['lab.open()'], 'chiedi a Rigel': ['ask.open()'], diagnostica: ['diag.open()'], Studio: ['studio.start()', '#studio', 'studio.end()'] };
const pannelli = async (p, ok) => {
  for (const [nome, [apre, sel = '.kp', chiude = '']] of Object.entries(PANNELLI)) {
    const r = await p.evaluate(async ([apre, sel, chiude]) => {
      const fai = (c) => (new Function('a', 'with (a) { ' + c + ' }'))(A); try { fai(apre); } catch (e) { return { err: String(e) }; } await wait(750);
      const root = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).pop(); if (!root) return { err: 'non si apre' }; const r = window.leggi(root); if (chiude) fai(chiude); A.panels.closeAll(); if (A.compare.panel && !A.compare.panel.hidden) { const x = A.compare.panel.querySelector('.ib'); if (x) x.click(); } await wait(250); return r;
    }, [apre, sel, chiude]);
    ok(!r.err && r.n > 3 && !r.no.length, `${nome}: ${r.n ?? 0} testi, tutti leggibili`, r.err || `${r.no.length} no: ${r.no.slice(0, 3).join(' | ')}`);
  }
};
// le scritte disegnate del Sole nel tempo e dell'origine (non sono testo della pagina): mentre i pianeti girano non si toccano e non escono dal disegno
const disegni = async (p, ok) => {
  const r = await p.evaluate(async () => {
    const S = A.sunlife, P = CanvasRenderingContext2D.prototype, vera = P.fillText, out = {}; let T = []; S.open('sun'); await wait(500);
    P.fillText = function (t, x, y, ...z) {
      if (this.canvas === S.cv) { const m = this.measureText(t), M = this.getTransform(), k = S.dpr || 1, al = this.textAlign, x0 = al === 'center' ? x - m.width / 2 : al === 'right' ? x - m.width : x, c = /rgba\(.*,([^)]+)\)/.exec(this.fillStyle); if ((c ? +c[1] : 1) * this.globalAlpha > 0.12) T.push([String(t), (x0 * M.a + M.e) / k, ((y - m.actualBoundingBoxAscent) * M.d + M.f) / k, ((x0 + m.width) * M.a + M.e) / k, ((y + m.actualBoundingBoxDescent) * M.d + M.f) / k]); }
      return vera.call(this, t, x, y, ...z);
    };
    for (const tab of ['sun', 'origin']) {
      S._tab(tab); await wait(300); const urti = {}, fuori = new Set(), nomi = new Set(); let n = 0;
      for (let u = 0; u <= 1; u += 0.01) { S._setU(u); for (let k = 0; k < 40; k++) { S.ts += 1 / 30; T = []; S._draw(); n++; T.forEach((a, i) => { nomi.add(a[0]); if (a[1] < 0 || a[2] < 0 || a[3] > S.W || a[4] > S.H) fuori.add(a[0]); for (const b of T.slice(i + 1)) if (a[1] < b[3] - 1 && a[3] > b[1] + 1 && a[2] < b[4] - 1 && a[4] > b[2] + 1) { const q = a[0] + ' su ' + b[0]; urti[q] = (urti[q] || 0) + 1; } }); } }
      out[tab] = { n, nomi: nomi.size, urti, fuori: [...fuori] };
    }
    P.fillText = vera; A.panels.closeAll(); return out;
  });
  // un nome che si sta spegnendo può sfiorarne un altro per qualche fotogramma: conta quello che resta
  for (const [k, v] of Object.entries(r)) ok(v.nomi > 0 && !v.fuori.length && Object.values(v.urti).every((x) => x <= v.n * 0.004), `${k === 'sun' ? 'il Sole nel tempo' : 'origine'}: ${v.nomi} scritte nel disegno, pulite in ${v.n} fotogrammi`, { fuori: v.fuori, urti: v.urti });
};
// la barra dei viaggi (testo più lungo che si possa scrivere) e le didascalie dell'apertura
const didascalie = async (p, ok) => {
  const r = await p.evaluate(async () => {
    const { TOURS } = await import(location.origin + '/js/tours.js'), { CAP, SALUTO } = await import(location.origin + '/js/introtesti.js'), out = { n: 0, viaggi: [], apertura: [], m: 0 }, B = A.tours.bar;
    const lungo = { id: 'x', custom: true, name: { it: 'Un nome lungo quanto se ne può scrivere, sessanta caratteri..', en: 'x' }, blurb: { it: '', en: '' }, steps: [{ to: 'earth', it: 'Parole e ancora parole, '.repeat(30).slice(0, 600), en: 'x' }] };
    for (const T of [...TOURS.filter((x) => !x.intro), lungo]) {
      A.tours.start(T); A.tours.auto = false; clearTimeout(A.tours.timer);
      for (let i = 0; i < T.steps.length; i++) { A.tours.i = i; A.tours._refreshBar(); out.n++; if (B.getBoundingClientRect().top < 40) out.viaggi.push(`${T.id} ${i + 1} comincia a ${Math.round(B.getBoundingClientRect().top)} px`); if (i === 0 || T === lungo) { const l = window.leggi(B); if (l.no.length) out.viaggi.push(`${T.id} ${i + 1}: ${l.no[0]}`); } }
      A.tours.stop(true);
    }
    A.intro.start(); await wait(400); const cap = document.querySelector('#is-cap'), ti = document.querySelector('#is-title'), te = document.querySelector('#is-text'), bt = document.querySelector('#is-btns');
    for (const c of [...SALUTO, ...Object.values(CAP)]) for (const l of ['it', 'en']) { const v = c[l]; ti.textContent = Array.isArray(v) ? v[0] : ''; te.textContent = Array.isArray(v) ? v[1] : v; out.m++; const q = cap.getBoundingClientRect(), k = bt.getBoundingClientRect(); if (q.top < 0 || q.bottom > innerHeight + 1 || q.left < 0 || q.right > innerWidth + 1 || (k.height && q.bottom > k.top + 1 && q.top < k.bottom - 1 && q.right > k.left && q.left < k.right)) out.apertura.push(`«${te.textContent.slice(0, 40)}» ${Math.round(q.top)}–${Math.round(q.bottom)}`); }
    return out;
  });
  ok(!r.viaggi.length, `viaggi: ${r.n} tappe leggibili, anche con un testo di 600 caratteri`, r.viaggi.slice(0, 3)); ok(!r.apertura.length, `apertura: ${r.m} didascalie dentro lo schermo`, r.apertura.slice(0, 3));
};
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), tutto = async (p, ok) => { await pannelli(p, ok); await disegni(p, ok); await didascalie(p, ok); };
  const solo = process.argv[3];                                                       // «schede» o «pannelli»: solo quella metà
  const giri = [...(solo === 'pannelli' ? [] : [[360, 780, schede], [780, 360, schede]]), ...(solo === 'schede' ? [] : [[360, 780, tutto], [360, 600, tutto], [780, 360, tutto], [320, 568, tutto], [277, 600, tutto]])];
  const out = []; for (let i = 0; i < giri.length; i += 3) out.push(...await Promise.all(giri.slice(i, i + 3).map(([w, h, f]) => telefono(b, w, h, f))));
  console.log(out.join('\n')); await b.close(); srv.close(); console.log(male ? `\n${male} cose non vanno` : '\ntutto a posto'); process.exit(male ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
