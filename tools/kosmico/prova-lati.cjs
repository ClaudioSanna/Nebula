#!/usr/bin/env node
/* I due lati dello schermo, la scala e i bottoni, e la linguetta dell'audio: niente copre niente in nessuno stato (ogni tappa dei viaggi guidati compresa), le freccette li fanno rientrare e tornare e la scelta resta,
 * i nomi della scala non si accavallano, toccarne uno porta a quella scala. Cinque schermi, girano insieme: meno di un minuto. Serve Playwright.
 * Uso: node tools/kosmico/prova-lati.cjs [cartella di Kosmico] [solo questi schermi: 360x780,780x360]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let male = 0;
async function schermo(b, w, h, lang) {
  const righe = [], ok = (c, m, nota = '') => { if (!c) male++; righe.push(`${c ? '  ok  ' : '  NO  '}${w}×${h} ${lang.slice(0, 2)} ${m}${c ? '' : '  → ' + (typeof nota === 'string' ? nota : JSON.stringify(nota)).slice(0, 400)}`); };
  const cx = await b.newContext({ viewport: { width: w, height: h }, locale: lang, hasTouch: true, isMobile: w < 900 }), p = await cx.newPage(), errori = []; p.on('pageerror', (e) => errori.push(e.message));
  const apri = async () => {
    await p.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await p.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 });
    await p.evaluate(async () => {
      window.A = window.__k.app; A.draw = () => {}; await document.fonts.ready; const st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.append(st);
      const r = (e) => { if (typeof e === 'string') e = document.querySelector(e); if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; };
      const scritto = (e) => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return q.width ? [q.left, q.top, q.right, q.bottom] : null; };      // solo le parole, non la loro scatola
      window.urti = () => {                                                         // chi si tocca, e chi esce dallo schermo
        A.ui.lati.misura(true); const larga = innerWidth >= 900, big = document.querySelector('#tour-big'), v = { scala: r('#ruler'), 'freccia della scala': r('#lato-scala'), bottoni: r('#fabs'), 'freccia dei bottoni': r('#lato-bottoni'), audio: r('#audio-tab'), 'nome della musica': r('#snd'), cartiglio: r('#chip'), viaggio: r('#tourbar'), costruzione: r('#edbar'), scheda: A.ui.sheetState !== 'closed' ? r('#sheet') : null, tempo: A.ui.sheetState === 'closed' ? r('#timebar') : null, 'barra in alto': larga && A.ui.sheetState !== 'closed' ? null : r('#btn-search'), 'scritta grande': A.tours.tour && big.textContent ? scritto(big) : null };
        const cr = document.querySelector('#crumbs'); if (!(larga && A.ui.sheetState !== 'closed')) for (const c of cr.querySelectorAll('.cr')) { const q = r(c), R = r(cr); if (q[0] < R[2] - 4) v['percorso ' + c.textContent] = [q[0], q[1], Math.min(q[2], R[2]), q[3]]; }
        const K = Object.entries(v).filter(([, q]) => q), out = [];
        for (let i = 0; i < K.length; i++) { const [a, X] = K[i]; if (!/percorso|scheda/.test(a) && (X[0] < -1 || X[1] < -1 || X[2] > innerWidth + 1 || X[3] > innerHeight + 1)) out.push(`${a} esce dallo schermo`); for (let j = i + 1; j < K.length; j++) { const [c, Y] = K[j]; if (/percorso/.test(a) && /percorso/.test(c)) continue; const x = Math.min(X[2], Y[2]) - Math.max(X[0], Y[0]), y = Math.min(X[3], Y[3]) - Math.max(X[1], Y[1]); if (x > 1 && y > 1) out.push(`${a} e ${c} (${Math.round(x)}×${Math.round(y)})`); } }
        return out;
      };
    });
  };
  try {
    await apri();
    const stato = async (nome, fai) => { const u = await p.evaluate(async (f) => { await (new Function('return (async () => { ' + f + ' })()'))(); await new Promise((y) => setTimeout(y, 60)); return window.urti(); }, fai); ok(!u.length, nome, u); };
    await stato('niente scelto: niente si tocca', 'A.ui.clearSel()'); for (const id of ['earth', 'saturn', 'sgra']) await stato(`cartiglio di ${id}: niente si tocca`, `A.ui.select(A.find('${id}'), A.catalog.get('${id}'))`);
    ok(await p.$$eval('.chip-act > :not([hidden])', (e) => e.every((x) => !x.getClientRects().length || x.scrollHeight <= x.clientHeight + 2)), 'i tasti del cartiglio stanno su una riga di testo');
    await stato('con la musica: niente si tocca', "A.ui.select(A.find('jupiter'), A.catalog.get('jupiter')); A.sound.lbl.textContent = ''; A.sound.on = true; A.sound._build(A.find('jupiter'))");
    const mx = await p.evaluate(async () => { A.mixer.apri(); A.mixer.rinfresca(); await new Promise((y) => setTimeout(y, 80)); const b = A.mixer.box.getBoundingClientRect(), t = A.mixer.tab.getBoundingClientRect(), out = { nome: !A.sound.lbl.classList.contains('via'), dentro: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight + 1, sotto: b.top >= t.bottom, tasti: [...A.mixer.box.querySelectorAll('.au-r:not([hidden]) .au-b')].every((x) => { const q = x.getBoundingClientRect(); return q.width >= 44 && q.height >= 44 && document.elementFromPoint(q.left + 24, q.top + 24).closest('.au-b') === x; }), largo: A.mixer.box.scrollWidth <= A.mixer.box.clientWidth + 1 }; A.mixer.chiudi(); A.sound.on = false; A.sound._avviso(); return out; });
    ok(Object.values(mx).every(Boolean), 'i comandi dell’audio stanno tutti sullo schermo, sotto la loro linguetta', mx);
    await stato('scheda a metà: niente si tocca', "A.ui.select(A.find('earth'), A.catalog.get('earth')); await A.ui.openSheet()"); await stato('scheda ridotta: niente si tocca', "A.ui._setSheet('mini')"); await stato('viaggio in costruzione: niente si tocca', 'A.ui.closeSheet(); A.editor.build(); A.panels.toastEl.hidden = true'); await p.evaluate(() => A.editor.finish());
    const t = await p.evaluate(async () => { const { TOURS } = await import(location.origin + '/js/tours.js'), out = { n: 0, no: [], senza: 0 }; for (const T of TOURS.filter((x) => !x.intro)) { A.tours.start(T); A.tours.auto = false; clearTimeout(A.tours.timer); for (let i = 0; i < T.steps.length; i++) { A.tours.i = i; A.tours._refreshBar(); A.tours.scritta(T.steps[i]); out.n++; const u = window.urti(); if (u.length) out.no.push(`${T.id} ${i + 1}: ${u[0]}`); if (document.querySelector('#hud').classList.contains('no-bottoni')) out.senza++; } A.tours.stop(true); } return out; });
    ok(!t.no.length, `${t.n} tappe dei viaggi: niente si tocca`, t.no.slice(0, 4));

    // la scala: nomi dentro il contenitore, mai uno sull'altro; toccarne uno porta lì
    const n = await p.evaluate(() => { A.ui.clearSel(); A.ui.lati.misura(true); A.ui.ruler.classList.add('open'); clearTimeout(A.ui._rt); const R = A.ui.ruler.getBoundingClientRect(), q = A.ui.rlMarks.filter((m) => !m.el.classList.contains('muta')).map((m) => ({ v: m.v, r: m.el.querySelector('span').getBoundingClientRect() })).sort((a, b) => a.r.top - b.r.top); let urti = 0, fuori = 0; q.forEach((x, i) => { if (x.r.right > R.right - 2 || x.r.top < R.top || x.r.bottom > R.bottom) fuori++; if (i && x.r.top < q[i - 1].r.bottom - 3.5) urti++; }); return { n: q.length, urti, fuori, alt: Math.round(R.height) }; });
    ok(n.n >= (n.alt > 240 ? 12 : 5) && !n.urti && !n.fuori, `scala alta ${n.alt} px: ${n.n} nomi leggibili`, n);
    const g = await p.evaluate(() => { const q = A.ui.rlMarks.find((m) => m.v === 18).el.querySelector('span').getBoundingClientRect(); return [q.left + 14, q.top + q.height / 2]; }); await p.touchscreen.tap(...g); const v = await p.evaluate(() => { for (let i = 0; i < 900; i++) A.step(1 / 60); return A.nav.logDist / Math.LN10; }); ok(Math.abs(v - 18) < 0.05, 'toccando «Galassia» si va alla scala della Galassia', String(v));

    // cambiando aspetto o lingua il contenitore si allarga quanto serve ai nomi
    const larghi = await p.evaluate(async () => { const { setLang } = await import(location.origin + '/js/i18n.js'), out = []; for (const id of ['B', 'C', 'A']) for (const L of ['it', 'en']) { document.documentElement.dataset.identity = id; setLang(L); await new Promise((y) => setTimeout(y, 60)); await document.fonts.ready; A.ui.lati.larghezza(); A.ui.ruler.classList.add('open'); const R = A.ui.ruler.getBoundingClientRect(); for (const m of A.ui.rlMarks) { const q = m.el.querySelector('span').getBoundingClientRect(); if (q.right > R.right - 3) out.push(id + L + ' ' + m.el.textContent); } } A.ui.ruler.classList.remove('open'); return out; });
    ok(!larghi.length, 'con ogni aspetto e lingua i nomi stanno nel contenitore', larghi); await p.evaluate(async (L) => { const { setLang } = await import(location.origin + '/js/i18n.js'); setLang(L); A.ui.lati.larghezza(); }, lang.slice(0, 2));

    // le freccette
    for (const [k, che] of [['scala', '#ruler'], ['bottoni', '#fabs']]) {
      const sta = () => p.evaluate(([k, che]) => { const b = document.querySelector('#lato-' + k), q = b.getBoundingClientRect(), e = document.querySelector(che), z = e.getBoundingClientRect(); return { via: getComputedStyle(e).visibility === 'hidden', fuori: z.right <= 0 || z.left >= innerWidth, aria: b.getAttribute('aria-expanded'), nome: b.getAttribute('aria-label'), tocco: document.elementFromPoint(Math.min(innerWidth - 2, Math.max(2, q.left + q.width / 2)), q.top - 4)?.closest('.lato') === b, l: q.left, r: q.right }; }, [k, che]);
      const a = await sta(); await p.locator('#lato-' + k).tap(); const c = await sta();
      ok(!a.via && a.aria === 'true' && c.via && c.fuori && c.aria === 'false' && a.nome !== c.nome, `${k}: la freccetta la fa rientrare`, [a, c]); ok(a.tocco && c.tocco && (k === 'scala' ? c.l === 0 : Math.abs(c.r - w) < 1), `${k}: la freccetta resta al bordo e si tocca bene`, c);
    }
    await stato('con i due lati rientrati niente si tocca', "A.ui.select(A.find('earth'), A.catalog.get('earth'))"); await apri(); ok(await p.evaluate(() => ['via-scala', 'via-bottoni'].every((x) => document.querySelector('#hud').classList.contains(x))), 'riaprendo l’app restano come li hai lasciati');
    const guida = await p.evaluate(async () => { const via = () => ['#ruler', '#fabs'].map((x) => getComputedStyle(document.querySelector(x)).visibility).join(), prima = via(), passi = []; A.coach.start(true); for (let i = 0; i < 9 && A.coach.i >= 0; i++) { const c = document.querySelector('.co-card').getBoundingClientRect(); passi.push({ via: via(), dentro: c.top >= 0 && c.bottom <= innerHeight, titolo: document.querySelector('.co-card h3').textContent }); A.coach.next(); } return { prima, passi, dopo: via() }; });
    ok(guida.prima === 'hidden,hidden' && guida.dopo === guida.prima && guida.passi.length === 6 && guida.passi.every((x) => x.dentro && (x.via === 'visible,visible' || h < 400)), 'la guida li mostra tutti e due, poi li rimette com’erano', guida);
    for (const k of ['scala', 'bottoni']) await p.locator('#lato-' + k).tap(); ok(await p.evaluate(() => ['#ruler', '#fabs'].every((x) => getComputedStyle(document.querySelector(x)).visibility === 'visible')), 'un altro tocco e tornano');
  } catch (e) { ok(false, 'la prova si è fermata', String(e).slice(0, 380)); }
  ok(!errori.length, 'nessun errore', errori.slice(0, 3)); await cx.close(); return righe.join('\n');
}
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), giri = [[360, 780, 'it-IT'], [780, 360, 'it-IT'], [360, 655, 'en-GB'], [320, 568, 'it-IT'], [1280, 800, 'it-IT']].filter(([w, h]) => !process.argv[3] || process.argv[3].split(',').includes(`${w}x${h}`)), out = [];
  for (let i = 0; i < giri.length; i += 3) out.push(...await Promise.all(giri.slice(i, i + 3).map((g) => schermo(b, ...g))));
  console.log(out.join('\n')); await b.close(); srv.close(); console.log(male ? `\n${male} cose non vanno` : '\ntutto a posto'); process.exit(male ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
