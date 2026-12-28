#!/usr/bin/env node
/* I miei viaggi, come li usa un telefono (360×780): dare un nome, un colore, un simbolo, parole; aggiungere, spostare e togliere tappe; cambiare la vista; eliminare e tornare indietro; il tasto Indietro; il link.
 * E i viaggi già pronti: toccata la sua carta, ognuno parte (anche «Potenze di dieci da Sassari», che di tappe non ne ha: è il volo d'apertura).
 * Circa un minuto. Serve Playwright.
 * Uso: node tools/kosmico/prova-viaggi-schermo.cjs [cartella di Kosmico]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const VECCHI = [   // come li ha lasciati la versione 24: tutti con lo stesso nome
  { id: 'my-a', name: 'Il mio viaggio', steps: [{ to: 'earth', dist: 6e5, yaw: 0.6, pitch: 0.3, nm: 'Terra', it: 'La Terra, il punto di partenza.' }, { to: 'moon', dist: 1.6e5, yaw: 0.6, pitch: 0.3, nm: 'Luna', it: 'La Luna.' }, { to: 'saturn', dist: 2.2e6, yaw: 0.6, pitch: 0.3, nm: 'Saturno', it: 'Gli anelli.' }] },
  { id: 'my-b', name: 'Il mio viaggio', steps: [{ to: 'sun', dist: 6e7, yaw: 0.6, pitch: 0.3, nm: 'Sole', it: 'Il Sole.' }, { to: 'mars', dist: 3e5, yaw: 0.6, pitch: 0.3, nm: 'Marte', it: 'Marte.' }] },
];
let male = 0;
// ogni parte ha il suo telefono, e girano insieme; quello che dicono si stampa in ordine
async function parte(b, fai) {
  const righe = [], di = (t) => righe.push('\n' + t), ok = (c, m, nota = '') => { if (!c) male++; righe.push((c ? '  ok  ' : '  NO  ') + m + (c ? '' : '  → ' + (typeof nota === 'string' ? nota : JSON.stringify(nota)))); };
  const cx = await b.newContext({ viewport: { width: 360, height: 780 }, locale: 'it-IT', hasTouch: true, isMobile: true }), p = await cx.newPage(), errori = [];
  p.on('pageerror', (e) => errori.push(e.message)); const U = `http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`, P = '.kp:last-of-type';
  await p.addInitScript((v) => { try { if (!sessionStorage.getItem('__v')) { sessionStorage.setItem('__v', '1'); localStorage.setItem('kosmico.mytours', JSON.stringify(v)); } } catch (e) { /* pagina vuota */ } }, VECCHI);
  const pronta = async (u = U) => { await p.goto(u); await p.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 }); await p.evaluate(() => { window.A = window.__k.app; A.draw = () => {}; }); };      // si guardano i pannelli, non il cielo
  const mem = () => p.evaluate(() => JSON.parse(localStorage.getItem('kosmico.mytours') || '[]')), dove = () => p.evaluate(() => A.panels.stack.map((x) => x.id).join(' > ')), attesa = (ms) => p.waitForTimeout(ms);
  const nomi = (sel) => p.$$eval(sel + ' .mt-card .tc-n', (e) => e.map((x) => x.textContent)), tocca = (testo, dentro = P) => p.locator(`${dentro} button:not([disabled])`, { hasText: testo }).last().tap();
  const largo = async (dove1) => { const r = await p.evaluate(() => { const o = []; for (const e of document.querySelectorAll('.kp:last-of-type *, #edbar *, #toast *')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > innerWidth + 1 || q.left < -1)) o.push((e.className || e.tagName) + ' ' + Math.round(q.right)); } const k = document.querySelector('.kp:last-of-type .kp-b'); if (k && k.scrollWidth > k.clientWidth + 1) o.push('il pannello scorre di lato'); return o; }); ok(!r.length, `${dove1}: niente esce di lato`, r.slice(0, 3)); };
  try { await pronta(); await fai({ p, U, P, di, ok, mem, dove, attesa, nomi, tocca, largo, pronta }); } catch (e) { ok(false, 'la prova si è fermata', String(e).slice(0, 400)); }
  ok(!errori.length, 'nessun errore', errori.slice(0, 3)); await cx.close(); return righe.join('\n');
}
const PARTI = [async ({ p, P, di, ok, mem, dove, attesa, nomi, tocca, largo }) => {
  di('l’elenco'); await p.evaluate(() => A.tours.openList()); await attesa(350);
  ok(JSON.stringify(await nomi(P)) === '["Terra → Saturno","Sole → Marte"]', 'i viaggi di prima si distinguono dal nome', await nomi(P));
  ok(await p.waitForFunction(() => document.querySelector('.kp .mt-card').getBoundingClientRect().top < 300, null, { timeout: 2500 }).then(() => true, () => false), 'i miei viaggi stanno in cima a «Viaggi»');
  ok(await p.$$eval(P + ' .mt-card:first-of-type .mt-a', (e) => e.map((x) => x.textContent).join()) === 'Personalizza,Invia,Video,Elimina', 'ogni viaggio ha i suoi tasti, scritti per intero'); await largo('elenco');
  ok(await p.$$eval(P + ' .mt-a, ' + P + ' .mt-go', (e) => e.every((x) => x.getBoundingClientRect().height >= 44)), 'i tasti sono alti almeno 44 px');

  di('nome, parole, colore, simbolo, passo, musica'); await tocca('Personalizza', P + ' .mt-card[data-id="my-a"]'); await attesa(500);
  ok(await dove() === 'tours > editor-edit', '«Personalizza» si apre sopra l’elenco', await dove());
  await p.fill(P + ' .ed-name', 'Compleanno di <b>mamma</b>'); await p.fill(P + ' .ed-ta >> nth=0', 'Tre soste per farle gli auguri');
  ok(await p.textContent(P + ' .kp-t h2') === 'Compleanno di <b>mamma</b>' && !(await p.$(P + ' .kp-t h2 b')), 'il titolo cambia mentre scrivi, e un segno strano resta un segno');
  await p.$eval(P + ' .ed-hue', (e) => { e.value = 150; e.dispatchEvent(new Event('input', { bubbles: true })); }); await p.locator(P + ' .ed-sym button').nth(10).tap(); await tocca('Adagio'); await tocca('Con la musica');
  let m = (await mem())[0]; ok(m.name === 'Compleanno di <b>mamma</b>' && m.desc === 'Tre soste per farle gli auguri' && m.hue === 150 && m.icon === 'heart' && m.pace === 'adagio' && m.music === 1, 'tutto è già in memoria, senza un tasto «salva»', m); await largo('personalizza');
  ok(await p.evaluate(() => { const t = A.editor.asTour(A.editor.get('my-a')); return t.pace === 1.6 && t.sound === true && t.blurb.it.startsWith('Tre soste'); }), 'il viaggio che parte ha quel passo e quella musica');

  di('le tappe'); const tappe = () => p.$$eval(P + ' .ed-step .ed-sh > b', (e) => e.map((x) => x.textContent).join(' '));
  await p.locator(P + ' .ed-step').nth(1).locator('[aria-label="Su"]').tap(); ok(await tappe() === 'Luna Terra Saturno', 'una tappa si sposta', await tappe());
  await p.locator(P + ' .ed-step').nth(0).locator('.ed-ta').fill('Una luna per te.'); await p.locator(P + ' .ed-step').nth(0).locator('.ed-cap').fill('21 luglio 1969');
  await p.locator(P + ' .ed-step').nth(2).locator('[aria-label="Elimina tappa"]').tap(); ok(await tappe() === 'Luna Terra' && (await mem())[0].steps.length === 2, 'una tappa si elimina');
  await p.locator('#toast button').tap(); await attesa(100); ok(await tappe() === 'Luna Terra Saturno' && (await mem())[0].steps[2].it === 'Gli anelli.', '«Annulla» la rimette al suo posto con le sue parole', await tappe());
  for (const [q, id] of [['androm', 'm31'], ['orione', null]]) { await p.fill(P + ' .ed-q', q); await attesa(80); await p.locator(P + ' .ed-res button').first().tap(); await attesa(700); const s = (await mem())[0].steps.at(-1); ok(s && s.dist === undefined && (!id || s.to === id) && s.it && s.it.length > 20, `«${q}»: tappa aggiunta per nome, con un testo di partenza`, s); }
  m = (await mem())[0]; ok(m.steps[0].it === 'Una luna per te.' && m.steps[0].cap === '21 luglio 1969' && m.steps.length === 5, 'parole e scritta grande restano alla loro tappa', m.steps[0]);
  ok(await p.evaluate(() => { let bene = true; for (const s of A.editor.get('my-a').steps) { const e = A.find(s.to), v = A.tours.viewOf(s, e, true); bene &&= v.dist > 0 && isFinite(v.dist); } return bene; }), 'ogni tappa, anche quelle aggiunte per nome, ha una vista vera'); await largo('tappe');

  di('cambiare la vista'); await p.evaluate(() => { document.querySelector('.kp:last-of-type .kp-b').scrollTop = 0; }); await p.locator(P + ' .ed-step').nth(2).locator('button', { hasText: 'Vai e cambia' }).tap(); await attesa(300);
  ok(await dove() === 'costruisci' && await p.evaluate(() => document.querySelector('#edbar').textContent.includes('Tappa 3 · Saturno')), 'si torna nel cielo, con la barra della tappa', await dove()); await largo('barra della vista');
  await p.evaluate(() => { for (let i = 0; A.nav.flight && i < 4000; i++) A.step(1 / 60); A.nav.logDist = A.nav.logDistT = Math.log(3e6); A.step(1 / 60); }); await tocca('Tieni la vista', '#edbar'); await attesa(500);
  m = (await mem())[0].steps[2]; ok(Math.abs(m.dist / 3e6 - 1) < 0.02 && m.it === 'Gli anelli.' && await dove() === 'editor-edit', 'la vista nuova è salvata, le parole no: quelle restano', [m, await dove()]);
  await p.locator(P + ' .ed-step').nth(0).locator('button', { hasText: 'Vai e cambia' }).tap(); await attesa(200); await tocca('Lascia', '#edbar'); await attesa(400); ok((await mem())[0].steps[0].dist === 1.6e5, '«Lascia com’era» non tocca niente');

  di('guardarlo, e la matita nella barra'); await tocca('Guarda'); await attesa(900); ok(await p.evaluate(() => A.tours.active && !document.querySelector('.kp:not(.out)')), 'il viaggio parte');
  ok(await p.evaluate(() => A.tours.big && A.tours.big.textContent === '21 luglio 1969'), 'con la scritta grande della tappa', await p.evaluate(() => A.tours.big && A.tours.big.textContent));
  await p.evaluate(() => A.tours._go(1)); await p.locator('#tour [aria-label="Personalizza questo viaggio"], .tour-btns [aria-label="Personalizza questo viaggio"]').first().tap(); await attesa(400);
  ok(await dove() === 'editor-edit' && await p.evaluate(() => { const s = document.querySelectorAll('.kp:last-of-type .ed-step')[1].getBoundingClientRect(), k = document.querySelector('.kp:last-of-type .kp-b').getBoundingClientRect(); return s.top >= k.top - 2 && s.top < k.bottom - 100; }), 'la matita apre «Personalizza» alla tappa che stai guardando', await dove());
}, async ({ p, U, P, di, ok, mem, dove, attesa, nomi, tocca, largo }) => {
  let m;
  di('tornare indietro'); await p.evaluate(() => { const t = A.editor.get('my-a'); t.name = 'Compleanno di mamma'; t.desc = 'Tre soste'; A.editor._save(); A.editor.open(); A.editor.edit('my-b'); }); await attesa(300); await p.fill(P + ' .ed-name', 'Prova'); await tocca('Annulla le modifiche'); await attesa(100);
  ok((await mem())[1].name === '' && await p.inputValue(P + ' .ed-name') === '', '«Annulla le modifiche» riporta il viaggio a com’era'); await p.locator('#toast button').tap(); await attesa(100); ok((await mem())[1].name === 'Prova', 'e si può ripensarci');
  await p.goBack(); await attesa(300); ok(await dove() === 'editor', 'il tasto Indietro chiude «Personalizza» e lascia l’elenco', await dove()); ok((await nomi(P)).join() === 'Compleanno di mamma,Prova', 'l’elenco ha già il nome nuovo', await nomi(P));
  await p.goBack(); await attesa(300); ok(await dove() === '' && p.url().startsWith(U.split('?')[0]), 'e ancora Indietro torna al cielo, senza uscire dall’app', await dove());

  di('eliminare'); await p.evaluate(() => A.editor.open()); await attesa(350); await tocca('Elimina', P + ' .mt-card[data-id="my-a"]'); await attesa(100); ok((await nomi(P)).join() === 'Prova' && (await mem()).length === 1, 'un viaggio si elimina con un tocco');
  ok((await p.textContent('#toast')).includes('Compleanno') && await p.$eval('#toast button', (e) => { const q = e.getBoundingClientRect(); return document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2) === e; }), '«Annulla» è lì e si tocca davvero'); await largo('avviso');
  await p.locator('#toast button').tap(); await attesa(100); m = await mem(); ok(m.length === 2 && m[0].id === 'my-a' && m[0].steps.length === 3, 'annullando torna al suo posto, tutto intero');
  await tocca('Elimina tutti'); await attesa(100); ok((await mem()).length === 0, '«Elimina tutti» li toglie'); await p.locator('#toast button').tap(); await attesa(100); ok((await mem()).map((t) => t.id).join() === 'my-a,my-b', 'e si può annullare');
  await tocca('Personalizza', P + ' .mt-card[data-id="my-b"]'); await attesa(400); await tocca('Fanne una copia'); await attesa(400); m = await mem(); ok(m.length === 3 && m.some((t) => t.name === 'Prova (copia)' && t.id !== 'my-b') && new Set(m.map((t) => t.hue)).size === 3, 'una copia ha il suo nome e il suo colore', m.map((t) => t.name));
  await tocca('Elimina il viaggio'); await attesa(400); ok((await mem()).length === 2 && await dove() === 'editor', 'da «Personalizza» si elimina quello aperto e si torna all’elenco', await dove());
}, async ({ p, P, di, ok, mem, dove, attesa, tocca, largo, pronta }) => {
  let m;
  di('un viaggio nuovo'); await p.evaluate(() => { const t = A.editor.get('my-a'); Object.assign(t, { name: 'Compleanno di mamma', desc: 'Tre soste per farle gli auguri', hue: 150, icon: 'heart' }); t.steps[0].cap = '21 luglio 1969'; A.editor._save(); A.editor.open(); }); await attesa(350); await tocca('Nuovo viaggio'); await attesa(500); ok(await dove() === 'costruisci' && (await mem()).length === 2, 'finché è vuoto non entra nell’elenco');
  await p.goBack(); await attesa(450); ok(!await p.evaluate(() => !!document.querySelector('#edbar')) && (await mem()).length === 2 && await p.evaluate(() => A.ready), 'Indietro lascia perdere il viaggio vuoto, senza uscire dall’app', await dove()); await p.evaluate(() => { A.panels.closeAll(); A.editor.open(); }); await attesa(450); await tocca('Nuovo viaggio'); await attesa(500); await largo('barra per costruire');
  ok(await p.$$eval('#edbar .ed-b .btn', (e) => e.every((x) => x.getBoundingClientRect().height < 56)), 'i tasti della barra stanno su una riga');
  await p.evaluate(() => { A.goto('jupiter', 2e6, 0.6, 0.3); A.ui.select(A.find('jupiter')); A.step(1 / 60); }); await tocca('Aggiungi tappa', '#edbar'); await attesa(600); await p.evaluate(() => { A.goto('europa', 5e4, 0.6, 0.3); A.ui.select(A.find('europa')); A.step(1 / 60); }); await tocca('Aggiungi tappa', '#edbar'); await attesa(600);
  m = (await mem())[0]; ok(m.steps.length === 2 && m.steps[0].it.length > 20, 'le tappe si salvano una a una, con un testo di partenza', m.steps); await tocca('Fine', '#edbar'); await attesa(800);
  ok(await dove() === 'editor-edit' && await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('ed-name')), 'alla fine chiede il nome', await dove()); await p.keyboard.type('Giove e le sue lune'); await tocca('Fatto'); await attesa(300); ok((await mem())[0].name === 'Giove e le sue lune' && !(await p.$('#edbar')), 'il nome è salvato e la barra va via');
  await p.evaluate(() => A.editor.build()); await attesa(300); await tocca('Fine', '#edbar'); await attesa(300); ok((await mem()).length === 3 && !(await p.$('#edbar')), 'un viaggio lasciato vuoto non resta in memoria');

  di('dopo aver chiuso e riaperto l’app'); await pronta(); ok(await p.evaluate(() => A.editor.list.map((t) => t.name).join('|')) === 'Giove e le sue lune|Compleanno di mamma|', 'i viaggi ci sono tutti', await p.evaluate(() => A.editor.list.map((t) => t.name).join('|')));
  const link = await p.evaluate(() => A.editor.link(A.editor.get('my-a'))); await p.evaluate(() => { const v = A.editor.get('my-b'); v.steps = []; A.editor._save(); });
  ok(await p.evaluate(() => A.editor.tours().every((t) => t.id !== 'my-b')), 'un viaggio senza tappe non finisce nello Studio'); await p.evaluate(() => A.tours.start('my-b')); await attesa(300); ok(await dove() === 'editor-edit', 'toccandolo si apre per aggiungerle', await dove());
  await p.evaluate(() => localStorage.setItem('kosmico.mytours', '[]')); await p.goto('about:blank'); await pronta(link.replace('/#', '/?nointro&nocoach&nosw#')); await attesa(1300);
  ok(await dove() === 'editor-offer' && (await p.textContent(P)).includes('Tre soste'), 'chi apre il link vede il viaggio con le sue parole', await dove()); await largo('viaggio ricevuto'); await tocca('Tienilo'); await attesa(200); m = await mem(); ok(m.length === 1 && m[0].hue === 150 && m[0].icon === 'heart' && m[0].steps.length === 3 && m[0].steps[0].cap === '21 luglio 1969', 'e lo tiene uguale: colore, simbolo, tappe, scritte');

  di('schermo piccolo e inglese'); await p.setViewportSize({ width: 320, height: 568 }); await p.evaluate(() => { A.editor.open(); }); await attesa(350); await largo('elenco a 320 px'); await p.evaluate(() => A.editor.edit(A.editor.list[0])); await attesa(350); await largo('personalizza a 320 px');
  await p.evaluate(() => { document.querySelector('.kp:last-of-type .ed-name').blur(); }); const en = await p.evaluate(async () => { const { setLang } = await import(location.origin + '/js/i18n.js'); setLang('en'); await new Promise((y) => setTimeout(y, 200)); return document.querySelector('.kp:last-of-type').innerText; }); ok(/Journey name/i.test(en) && !/\b(Tappe|Colore|Simbolo|Elimina|Aggiungi)\b/.test(en), 'in inglese non resta italiano', en.slice(0, 300)); await largo('personalizza in inglese');
}, async ({ p, P, di, ok, attesa }) => {
  di('i viaggi già pronti: ogni carta fa partire il suo');      // dalla versione 25 alla 39 la carta di «Potenze di dieci da Sassari» non faceva niente: il controllo «viaggio ancora senza tappe» fermava anche il volo d'apertura
  const carte = await p.evaluate(async () => { const { TOURS } = await import(location.origin + '/js/tours.js'); A.rigel.cfg.auto = false; return TOURS.map((T) => ({ id: T.id, nome: T.name.it, apertura: !!T.intro })); });
  ok(carte.length >= 8 && carte.filter((c) => c.apertura).length === 1, 'nell’elenco ci sono i viaggi, e fra loro il volo d’apertura', carte.map((c) => c.id));
  const fermi = [], esatto = (s) => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
  for (const c of carte) {
    await p.evaluate(() => A.tours.openList()); await attesa(250);
    const carta = p.locator(P + ' .tour-card').filter({ has: p.locator('.tc-n', { hasText: esatto(c.nome) }) }).first(); await carta.scrollIntoViewIfNeeded(); await carta.tap();
    const partito = await p.waitForFunction((c) => !A.tours.pn && (c.apertura ? A.intro.active && !A.tours.active : A.tours.active && A.tours.tour.id === c.id), c, { timeout: 8000, polling: 50 }).then(() => true, () => false);
    if (!partito) fermi.push(c.nome);
    await p.evaluate(() => { if (A.intro.active) A.intro.finish('skip'); if (A.tours.active) A.tours.stop(true); A.panels.closeAll(); }); await attesa(250);
  }
  ok(!fermi.length, `toccate tutte e ${carte.length}: l’elenco si chiude e il viaggio parte`, fermi);
}];
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  console.log((await Promise.all(PARTI.map((f) => parte(b, f)))).join('\n'));
  await b.close(); srv.close(); console.log(male ? `\n${male} cose non vanno` : '\ntutto a posto'); process.exit(male ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
