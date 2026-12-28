#!/usr/bin/env node
/* Tasti che devono rispondere, e tocchi che non devono dare errore.
 * Come li dà un telefono (360×780):
 *  - mentre «Come è nato l'universo?» e «Monte d'Accoddi com'era» si caricano (qui i loro moduli arrivano piano, come su una rete lenta), lo schermo d'attesa
 *    ferma i tocchi: sotto ci sono bottoni non ancora pronti. Il tasto per uscire resta in vista, e funziona;
 *  - in «Confronti in scala», «Aggiungi il corpo selezionato» dice perché non aggiunge (niente di scelto, c'è già, sono già cinque).
 *  - la scheda di un corpo, se i suoi testi tardano (il primo ingresso, con la rete lenta), lo dice con un avviso, che se ne va quando la scheda si apre.
 * Come li dà un computer (1366×768, mouse):
 *  - le file di tasti che scorrono di lato (Laboratorio delle orbite, Il Sole nel tempo, Atlante dei nomi, l'altare, le teorie) si muovono con la rotella,
 *    fino all'ultimo tasto; arrivata in fondo, la rotella torna a scorrere il pannello;
 *  - nello Studio, su uno schermo largo (anche il telefono di traverso, 780×360), il pannello sta di lato e la cornice si vede intera, grande; la foto esce giusta.
 *    In verticale resta com'era.
 * Circa tre minuti. Serve Playwright.
 * Uso: node tools/kosmico/prova-tasti.cjs [cartella di Kosmico]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };
const LENTI = /inizioscena|inizioforme|iniziodati|accoddimodello|accoddiscena|accoddidati|accoddipianta/;      // i moduli delle due scene: qui arrivano dopo due secondi e mezzo
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const manda = () => { r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }; if (LENTI.test(p) || (schedeLente && /\/js\/cards\//.test(p))) setTimeout(manda, 2500); else manda(); });
let schedeLente = false;      // i testi delle schede (js/cards): piano solo nella parte che li prova
let male = 0; const ok = (c, m, nota = '') => { if (!c) male++; console.log((c ? '  ok  ' : '  NO  ') + m + (c ? '' : '  → ' + (typeof nota === 'string' ? nota : JSON.stringify(nota)).slice(0, 500))); };
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y)); const U = `http://127.0.0.1:${srv.address().port}/?nosw&nointro&nocoach`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
  const telefono = async () => { const cx = await b.newContext({ viewport: { width: 360, height: 780 }, locale: 'it-IT', hasTouch: true, isMobile: true }), p = await cx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message.slice(0, 140))); await p.goto(U); await p.waitForFunction('window.__app && window.__app.ready', null, { timeout: 90000 }); await p.evaluate(() => { window.A = window.__app; A.rigel.cfg.auto = false; }); return { cx, p, err }; };
  const inAttesa = (p, radice) => p.evaluate((r) => { const e = document.querySelector(r); return !!e && !e.hidden && e.classList.contains('carica'); }, radice);
  const apri = async (p, carta, radice) => { await p.locator('#btn-hub').tap(); await p.waitForTimeout(700); const c = p.locator('.hub-card', { hasText: carta }).first(); await c.scrollIntoViewIfNeeded(); await c.tap(); await p.waitForFunction((r) => { const e = document.querySelector(r); return e && !e.hidden && e.classList.contains('carica'); }, radice, { timeout: 15000 }); await p.waitForTimeout(350); };

  for (const [nome, carta, radice] of [['Come è nato l’universo?', 'Come è nato', '#inizio'], ['Monte d’Accoddi com’era', 'Monte d’Accoddi', '#altare']]) {
    console.log('\n' + nome + ': mentre si carica');
    { const { cx, p, err } = await telefono(); await apri(p, carta, radice);
      // ogni bottone della scena: in quel punto, che cosa c'è davvero sotto il dito
      const bottoni = await p.evaluate((r) => [...document.querySelectorAll(r + ' button')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().width > 4).map((e) => { const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, h = document.elementFromPoint(x, y); return { x, y, chi: (e.className || '') + ' ' + (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 24), arriva: !!h && (h === e || e.contains(h)), inTesta: !!e.closest('header') }; }), radice);
      const sotto = bottoni.filter((q) => q.arriva && !q.inTesta);
      ok(bottoni.length > 5 && !sotto.length, 'sotto lo schermo d’attesa non si tocca nessun bottone', sotto.map((q) => q.chi));
      let toccati = 0; for (const q of bottoni.filter((q) => !q.inTesta)) { if (!(await inAttesa(p, radice))) break; await p.touchscreen.tap(q.x, q.y); toccati++; await p.waitForTimeout(120); }
      ok(toccati > 3 && !err.length, `toccati lo stesso ${toccati} punti dove stanno i bottoni: nessun errore`, err);
      await p.waitForFunction((r) => { const e = document.querySelector(r); return e && !e.classList.contains('carica'); }, radice, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(900);
      const dopo = await p.evaluate((r) => ({ pila: A.panels.stack.map((x) => x.id).join('>'), aperta: !document.querySelector(r).hidden && document.querySelector(r).classList.contains('on') }), radice);
      ok(dopo.aperta && !/>/.test(dopo.pila) && !err.length, 'finito di caricare, la scena è aperta e sopra non si è aperto altro', { dopo, err }); await cx.close(); }
    { const { cx, p, err } = await telefono(); await apri(p, carta, radice);
      const esci = await p.evaluate((r) => { const e = [...document.querySelectorAll(r + ' header button')].pop(), q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, st = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: r + ' .in-att { pointer-events: auto !important; }' })), h = document.elementFromPoint(x, y); st.remove(); return { x, y, sivede: !!h && (h === e || e.contains(h)), nome: e.getAttribute('aria-label'), titolo: document.querySelector(r + ' header h2').textContent }; }, radice);
      ok(esci.sivede && esci.nome === 'Chiudi' && esci.titolo.length > 5, 'il tasto «Chiudi» e il titolo si vedono già durante l’attesa', esci);
      await p.touchscreen.tap(esci.x, esci.y); await p.waitForTimeout(1500); const chiusa = await p.evaluate((r) => { const e = document.querySelector(r); return (e.hidden || !e.classList.contains('on')) && !A.panels.stack.length; }, radice);
      await p.waitForTimeout(6000); const poi = await p.evaluate(() => ({ pila: A.panels.stack.map((x) => x.id).join('>'), corpo: document.body.className.replace(/\b(rg|q)-\S+/g, '').trim() }));
      ok(chiusa && !poi.pila && !/inizio-on|altare-on/.test(poi.corpo) && !err.length, 'toccato durante l’attesa, la scena si chiude e non torna quando i moduli arrivano', { chiusa, poi, err }); await cx.close(); }
  }

  console.log('\nConfronti in scala: «Aggiungi il corpo selezionato»');
  { const { cx, p, err } = await telefono(); await p.evaluate(() => { A.draw = () => {}; A.ui.clearSel(); A.compare.open(); }); await p.waitForTimeout(500);
    const tasto = p.locator('#compare .cmp-act .btn'), righe = () => p.locator('#compare .cmp-row').count(), avviso = () => p.evaluate(() => { const t = document.getElementById('toast'); return t.hidden || !t.classList.contains('show') ? '' : t.innerText.trim(); });
    const n0 = await righe(); await tasto.tap(); await p.waitForTimeout(400); let a = await avviso(); ok(/Tocca un corpo/.test(a) && (await righe()) === n0, 'senza un corpo scelto lo dice: «Tocca un corpo sul cielo, poi torna qui.»', a);
    const sopra = await p.evaluate(() => { const t = document.getElementById('toast'), q = t.getBoundingClientRect(), st = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '#toast { pointer-events: auto !important; }' })), h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); st.remove(); return !!h && (h === t || t.contains(h)); }); ok(sopra, 'l’avviso sta sopra il pannello, in vista');
    await p.evaluate(() => A.ui.select(A.find('saturn'))); await p.waitForTimeout(3400); await tasto.tap(); await p.waitForTimeout(400); ok((await righe()) === n0 + 1 && !(await avviso()), 'con Saturno scelto lo aggiunge', { righe: await righe(), n0, a: await avviso() });
    await tasto.tap(); await p.waitForTimeout(400); a = await avviso(); ok(/C’è già/.test(a) && (await righe()) === n0 + 1, 'se c’è già lo dice', a);
    for (const id of ['mars', 'venus', 'mercury', 'neptune']) { if ((await righe()) >= 5) break; await p.evaluate((id) => A.ui.select(A.find(id)), id); await tasto.tap(); await p.waitForTimeout(200); }
    await p.waitForTimeout(3400); await p.evaluate(() => A.ui.select(A.find('uranus'))); await tasto.tap(); await p.waitForTimeout(400); a = await avviso(); ok((await righe()) === 5 && /cinque/.test(a), 'al sesto dice che ne stanno cinque', { righe: await righe(), a });
    ok(!err.length, 'nessun errore', err); await cx.close(); }


  console.log('\nLa scheda di un corpo, con i testi che arrivano piano');
  { schedeLente = true; const { cx, p, err } = await telefono(); await p.evaluate(() => { A.draw = () => {}; A.ui.select(A.find('saturn')); }); await p.waitForTimeout(600);
    const avviso = () => p.evaluate(() => { const t = document.getElementById('toast'); return t.hidden || !t.classList.contains('show') ? '' : t.innerText.trim(); }), stato = () => p.evaluate(() => A.ui.sheetState + ' ' + document.querySelector('#sheet-body').innerText.length);
    await p.locator('#chip-card').tap(); await p.waitForTimeout(1300); const a1 = await avviso(), s1 = await stato();
    ok(/Apro la scheda/.test(a1) && /^closed/.test(s1), 'dopo un secondo, con i testi ancora in viaggio, lo dice: «Apro la scheda…»', { a1, s1 });
    await p.waitForFunction(() => A.ui.sheetState !== 'closed', null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(600); const a2 = await avviso(), s2 = await stato();
    ok(/^half \d{4,}/.test(s2) && !a2 && !err.length, 'arrivati i testi la scheda si apre, e l’avviso se ne va', { a2, s2, err });
    await p.evaluate(() => A.ui.closeSheet()); await p.waitForTimeout(600); await p.locator('#chip-card').tap(); await p.waitForTimeout(1100); const a3 = await avviso(), s3 = await stato();
    ok(/^half \d{4,}/.test(s3) && !a3 && !err.length, 'la seconda volta si apre subito, senza avviso', { a3, s3, err }); schedeLente = false; await cx.close(); }
  console.log('\nCol mouse: le file di tasti che scorrono di lato');
  { const cx = await b.newContext({ viewport: { width: 1366, height: 768 }, locale: 'it-IT' }), p = await cx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message.slice(0, 140))); await p.goto(U); await p.waitForFunction('window.__app && window.__app.ready', null, { timeout: 90000 }); await p.evaluate(() => { window.A = window.__app; A.rigel.cfg.auto = false; A.draw = () => {}; });
    const ultima = (s) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].filter((x) => x.checkVisibility() && x.getBoundingClientRect().width > 0).pop(); if (!e) return null; const q = e.getBoundingClientRect(), u = [...e.children].filter((c) => c.getBoundingClientRect().width > 0).pop().getBoundingClientRect(); return { x: q.left + Math.min(q.width / 2, 120), y: q.top + q.height / 2, larga: Math.round(e.scrollWidth), vista: Math.round(e.clientWidth), sposta: Math.round(e.scrollLeft), inVista: u.right <= q.right + 2 && u.left >= q.left - 2 }; }, s);
    for (const [nome, apri, sel] of [['Laboratorio delle orbite', () => A.lab.open(), '.lab-chips'], ['Il Sole nel tempo', () => A.sunlife.open('sun'), '.sl-chips'], ['Atlante dei nomi', () => A.names.open(), '.nm-filters'], ['Monte d’Accoddi com’era', () => A.altare.apri(), '.ac-chips'], ['Come è nato l’universo?', () => A.inizio.apri(), '.in-chips']]) {
      await p.evaluate(apri); await p.waitForTimeout(900); await p.waitForFunction(() => !document.querySelector('#altare.carica, #inizio.carica'), null, { timeout: 90000 }); await p.waitForTimeout(700);
      const a = await ultima(sel); if (!a) { ok(false, `${nome}: la fila ${sel} c’è`); continue; }
      await p.mouse.move(a.x, a.y); let z = a; for (let i = 0; i < 12 && !z.inVista; i++) { await p.mouse.wheel(0, 240); await p.waitForTimeout(140); z = await ultima(sel); }
      ok(a.larga > a.vista + 20 && !a.inVista && z.inVista && z.sposta > 0, `${nome}: la rotella porta in vista l’ultimo tasto (fila larga ${a.larga} px in ${a.vista})`, { a, z });
      if (sel === '.nm-filters') { const su = () => p.evaluate(() => Math.round([...document.querySelectorAll('.kp-b')].pop().scrollTop)), s0 = await su(); await p.mouse.wheel(0, 240); await p.waitForTimeout(400); const s1 = await su(); ok(s1 > s0, 'arrivata in fondo alla fila, la rotella scorre il pannello', { s0, s1 }); }
      await p.evaluate(() => A.panels.closeAll()); await p.waitForTimeout(1300); }
    ok(!err.length, 'nessun errore', err); await cx.close(); }

  console.log('\nLo Studio su uno schermo largo');
  for (const [nome, W, H, tocco, minimo] of [['computer 1366×650', 1366, 650, false, 480], ['telefono di traverso 780×360', 780, 360, true, 240], ['telefono in verticale 360×780', 360, 780, true, 120]]) {
    const cx = await b.newContext({ viewport: { width: W, height: H }, locale: 'it-IT', hasTouch: tocco, isMobile: tocco, acceptDownloads: true }), p = await cx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message.slice(0, 140))); await p.goto(U); await p.waitForFunction('window.__app && window.__app.ready', null, { timeout: 90000 }); await p.evaluate(() => { window.A = window.__app; A.rigel.cfg.auto = false; A.studio.start(); }); await p.waitForTimeout(900);
    const m = await p.evaluate(() => { const q = (e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; }; return { cornice: q(document.getElementById('c')), pannello: q(document.getElementById('studio')), W: innerWidth, H: innerHeight }; }), c = m.cornice, s = m.pannello;
    const separati = c.r <= s.x || c.b <= s.y, dentro = c.x >= 0 && c.y >= 0 && c.r <= m.W && c.b <= m.H, lato = s.x > c.r - 1;
    ok(separati && dentro && c.h >= minimo && Math.abs(c.w / c.h - 9 / 16) < 0.01, `${nome}: la cornice si vede intera, ${c.w}×${c.h} px, e il pannello non la copre`, m);
    ok(W < 700 ? !lato && s.b >= m.H - 1 : lato && s.b <= m.H && s.y >= 56, W < 700 ? `${nome}: il pannello resta in basso, com’era` : `${nome}: il pannello sta di lato, sotto la barra in alto`, m);
    if (!tocco) { const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 40000 }).catch(() => null), p.locator('#studio button', { hasText: /^Foto$/ }).click()]); let f = null; if (dl) { const b2 = fs.readFileSync(await dl.path()); f = { nome: dl.suggestedFilename(), kB: Math.round(b2.length / 1024), w: b2.readUInt32BE(16), h: b2.readUInt32BE(20) }; } ok(f && /\.png$/.test(f.nome) && f.w === 1080 && f.h === 1920, 'la foto esce 1080×1920', f); }
    ok(!err.length, `${nome}: nessun errore`, err); await cx.close(); }

  console.log(male ? `\n${male} cose non vanno` : '\ntutto a posto'); await b.close(); srv.close(); process.exit(male ? 1 : 0);
})().catch((e) => { console.error('FERMO', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); process.exit(2); });
