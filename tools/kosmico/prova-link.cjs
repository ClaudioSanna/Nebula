#!/usr/bin/env node
/* I link che portano dentro Kosmico, come li apre un telefono (360×780): un punto di cielo (#v=), una teoria sulla nascita dell'universo (#nascita=),
 * l'altare com'era (#altare), un viaggio fatto da un amico (#t=). Ognuno, aperto da chi non c'è mai stato e da chi c'è già, arriva dove dice e poi
 * l'indirizzo torna pulito; un link che non esiste o è storpiato non rompe niente; un link toccato a pagina aperta, o durante l'apertura, porta lì.
 * Chi arriva da un link per la prima volta vede quello che c'è: la guida del primo ingresso aspetta che torni nello spazio.
 * Circa cinque minuti (ogni link ricarica la pagina due volte). Serve Playwright.
 * Uso: node tools/kosmico/prova-link.cjs [cartella di Kosmico] [solo le prove che hanno queste parole nel nome]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico')), SOLO = process.argv[3] || '', fa = (nome) => !SOLO || nome.includes(SOLO);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const guarda = () => { const A = window.__app; return { bersaglio: A.nav.target && A.nav.target.id, sel: A.ui.sel && A.ui.sel.id, apertura: A.intro.active, guida: !!document.querySelector('.coach'), pila: A.panels.stack.map((p) => p.id).join('>'), nascita: A.inizio.t && A.inizio.attivo !== false ? A.inizio.t.id : '', altare: A.altare.attivo ? A.altare.epoca + '.' + (A.altare.m && A.altare.m.id) : '', hash: location.hash, jd: Math.round(A.jd * 10) / 10, cost: !!A.layers.constellations, tavola: !!A.nav.tavola, viaggio: A.tours.active ? A.tours.tour.id : '', testo: [...document.querySelectorAll('.kp')].filter((e) => e.checkVisibility()).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 90)).join(' ¦ ') }; };
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y)); const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  let male = 0; const ok = (c, che, d) => { if (!c) male++; console.log((c ? '  ok  ' : '  NO  ') + che + (c ? '' : '  ' + JSON.stringify(d).slice(0, 420))); };
  const apri = async (hash, { nuovo = true, query = '?nosw' } = {}) => {
    const cx = await b.newContext({ viewport: { width: 360, height: 780 }, locale: 'it-IT', hasTouch: true, isMobile: true }), err = [];
    if (!nuovo) await cx.addInitScript(() => { try { for (const k of ['introSeen', 'coach', 'hubSeen']) localStorage.setItem('kosmico.' + k, '1'); } catch (e) { /* niente */ } });
    const p = await cx.newPage(); p.on('pageerror', (e) => err.push(e.message.slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) err.push(m.text().slice(0, 200)); });
    await p.goto(base + query + hash); await p.waitForFunction('window.__app && window.__app.ready', null, { timeout: 90000 }); await p.evaluate(() => { window.__app.rigel.cfg.auto = false; });
    return { p, cx, err };
  };
  const giro = async (nome, hash, attesa, prova, opz) => {
    if (!fa(nome)) return;
    for (const nuovo of [true, false]) { const { p, cx, err } = await apri(hash, { nuovo, ...opz }); let s = null, bene = false; for (let t = 0; t < attesa && !bene; t += 400) { await p.waitForTimeout(400); s = await p.evaluate(guarda); bene = prova(s); } ok(bene && !err.length, `${nome} · ${nuovo ? 'prima visita' : 'già di casa'}`, { s, err }); await cx.close(); }
  };
  await giro('#v= porta a Saturno', '#v=saturn~4e8~0.5~0.2', 9000, (s) => s.bersaglio === 'saturn' && !s.apertura && s.hash === '');
  await giro('#v= con data e costellazioni', '#v=mars~9e7~1.1~0.3~2461500.5&c=1', 9000, (s) => s.bersaglio === 'mars' && !s.apertura && s.cost && Math.abs(s.jd - 2461500.5) < 3);
  await giro('#v= con la tavola', '#v=sun~6e9~0.2~1.2&p=1', 9000, (s) => s.bersaglio === 'sun' && s.tavola && !s.apertura);
  await giro('#nascita=bigbang apre la teoria', '#nascita=bigbang', 12000, (s) => /inizio/.test(s.pila) && !s.apertura && s.hash === '');
  await giro('#nascita=rimbalzo apre la teoria', '#nascita=rimbalzo', 12000, (s) => /inizio/.test(s.pila) && !s.apertura);
  await giro('#altare apre l’altare', '#altare', 20000, (s) => /altare/.test(s.pila) && !s.apertura && s.hash === '');
  await giro('#altare=grande.arrivo', '#altare=grande.arrivo', 20000, (s) => /altare/.test(s.pila) && !s.apertura);
  await giro('un #v= che non esiste non rompe niente', '#v=nonesiste~1e8~0~0', 6000, (s) => !!s.bersaglio);
  await giro('un link storpiato non rompe niente', '#v=%E0%A4%A~x', 6000, (s) => !!s.bersaglio);
  // la guida del primo ingresso: non copre la scena di un link, e arriva quando si torna nello spazio
  for (const [nome, hash, arrivato] of [['una teoria', '#nascita=bucomadre', (s) => /inizio/.test(s.pila)], ['l’altare', '#altare', (s) => /altare/.test(s.pila)], ['un buco nero', '#v=sgra~3e8~.5~.2', (s) => s.bersaglio === 'sgra']]) { if (!fa('guida')) break;
    const { p, cx, err } = await apri(hash, { nuovo: true }); let s = null, coperta = false, dentro = 0;
    for (let t = 0; t < 45000 && dentro < 8; t += 1000) { await p.waitForTimeout(1000); s = await p.evaluate(guarda); if (s.guida) coperta = true; if (arrivato(s)) dentro++; }
    ok(dentro >= 8 && !coperta, `prima visita da un link (${nome}): la guida non copre la scena`, { dentro, coperta, s });
    await p.evaluate((altrove) => { const A = window.__app; A.panels.closeAll(); if (altrove) A.ui.select(A.find('saturn')); }, hash[1] === 'v'); let poi = false; for (let i = 0; i < 24 && !poi; i++) { await p.waitForTimeout(500); poi = (await p.evaluate(guarda)).guida; }
    ok(poi && !err.length, `… e arriva quando si va altrove (${nome})`, { poi, err }); await cx.close(); }
  // il link di un viaggio fatto in casa: lo si costruisce in una pagina, lo si apre in un'altra
  if (fa('viaggio dell’amico')) { const { p, cx } = await apri('', { nuovo: false, query: '?nosw&nointro&nocoach' });
    const url = await p.evaluate(() => { const A = window.__app, t = { id: 'x1', name: 'Giro di prova', steps: [{ to: 'saturn', text: 'Gli anelli' }, { to: 'mars', text: 'Il pianeta rosso' }] }; try { return A.editor.link(t); } catch (e) { return 'ERR ' + e.message; } });
    await cx.close(); const h = url.slice(url.indexOf('#')); ok(/^#t=/.test(h), 'il link di un viaggio si costruisce', url.slice(0, 200));
    if (/^#t=/.test(h)) await giro('#t= offre il viaggio dell’amico', h, 9000, (s) => !s.apertura && /Giro di prova/.test(s.testo) && s.hash === ''); }
  // un link toccato mentre Kosmico è già aperto
  if (fa('già aperta')) { const { p, cx, err } = await apri('', { nuovo: false, query: '?nosw&nointro&nocoach' });
    const finche = async (va, max = 30) => { let s = null; for (let i = 0; i < max * 2; i++) { await p.waitForTimeout(500); s = await p.evaluate(guarda); if (va(s)) break; } return s; };      // il volo dura qualche secondo, di più su una macchina carica: si guarda finché arriva
    await p.evaluate(() => { location.hash = '#v=jupiter~9e8~0.4~0.2'; }); let s = await finche((s) => s.bersaglio === 'jupiter' && s.hash === ''); ok(s.bersaglio === 'jupiter' && s.hash === '', 'già aperta: #v= porta a Giove', s);
    await p.evaluate(() => { location.hash = '#nascita=ciclico'; }); s = await finche((s) => /inizio/.test(s.pila)); ok(/inizio/.test(s.pila), 'già aperta: #nascita= apre la teoria', s);
    await p.evaluate(() => { window.__app.panels.closeAll(); }); await p.waitForTimeout(1500); await p.evaluate(() => { location.hash = '#altare'; }); s = await finche((s) => /altare/.test(s.pila), 40); ok(/altare/.test(s.pila), 'già aperta: #altare apre l’altare', s);      // (chiudere e, nello stesso istante, cambiare indirizzo non è cosa che un dito possa fare: il passo indietro della cronologia si mangerebbe il link)
    ok(!err.length, 'nessun errore con i link a pagina aperta', err); await cx.close(); }
  // durante l'apertura: il link la fa lasciare e porta lì
  if (fa('durante l’apertura')) { const { p, cx, err } = await apri('', { nuovo: true, query: '?nosw' }); await p.waitForTimeout(2500); const prima = await p.evaluate(guarda);
    await p.evaluate(() => { location.hash = '#v=saturn~4e8~0.5~0.2'; }); let s = null; for (let t = 0; t < 30000 && !(s && s.bersaglio === 'saturn'); t += 500) { await p.waitForTimeout(500); s = await p.evaluate(guarda); }      // dalla Galassia a Saturno il volo è lungo: il bersaglio cambia a metà strada
    ok(prima.apertura && !s.apertura && s.bersaglio === 'saturn' && !err.length, 'durante l’apertura: il link la lascia e porta a Saturno', { prima: prima.apertura, s, err }); await cx.close(); }
  console.log(male ? `\n${male} cose non vanno` : '\ntutto a posto'); await b.close(); srv.close(); process.exit(male ? 1 : 0);
})().catch((e) => { console.error('FERMO', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); process.exit(2); });
