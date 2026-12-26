// Dal vecchio indirizzo a kosmico.app: si passa solo se il nuovo risponde, i viaggi e le impostazioni arrivano, niente di ciò che c'è già va perso, chi ha l'app installata viene solo avvisato.
// uso: node tools/kosmico/prova-casa.cjs [spenta,passa,unisce,rovinati,installata]   (serve playwright: export NODE_PATH=$(npm root -g); con FOTO=cartella salva i due avvisi)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), K = path.resolve(__dirname, '../../kosmico');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };
const PRIMA = 'https://esempio.github.io/Nebula/kosmico/', CASA = 'https://kosmico.app/', AND = 'Mozilla/5.0 (Linux; Android 14; SM-S721B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
// un viaggio com'è salvato davvero (mieiviaggi.js)
const viaggio = (id, n) => ({ v: 2, id, name: n, steps: [{ to: 'jupiter', nm: 'Giove', dist: 8e8, yaw: 0.5, pitch: 0.2, it: 'Perché sì: una tappa, 100 % «vera»' }], hue: 212, icon: 'heart' });
const cod = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let no = 0; const prova = (n, ok, x = '') => { console.log((ok ? 'ok   ' : 'NO   ') + n + (ok ? '' : '  ' + JSON.stringify(x))); if (!ok) no++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const telefono = async ({ viva = true, app = false } = {}) => {
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: process.env.FOTO ? 2 : 1, hasTouch: true, isMobile: true, locale: 'it-IT', userAgent: AND, serviceWorkers: 'block' }); c.viva = viva; c.chieste = [];
    const da = (radice) => async (r) => { const u = new URL(r.request().url()); c.chieste.push(u.href); if (radice === CASA && !c.viva) return r.abort(); let p = decodeURIComponent(u.pathname).slice(new URL(radice).pathname.length); if (!p || p.endsWith('/')) p += 'index.html'; try { await r.fulfill({ status: 200, contentType: T[path.extname(p)] || 'application/octet-stream', body: fs.readFileSync(path.join(K, p)) }); } catch (e) { await r.fulfill({ status: 404, body: '' }).catch(() => {}); } };
    await c.route(PRIMA + '**', da(PRIMA)); await c.route(CASA + '**', da(CASA)); await c.route('https://www.kosmico.app/**', da(CASA));
    if (app) await c.addInitScript(() => { const v = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) && /github\.io$/.test(location.hostname) ? { matches: true, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : v(q)); });
    c.pagina = async (u) => { const p = await c.newPage(); p.errori = []; p.on('pageerror', (e) => p.errori.push(e.message)); if (u) await p.goto(u, { waitUntil: 'commit' }); return p; };
    // riempie la memoria di un indirizzo senza aprire l'app
    c.memoria = async (radice, o) => { const p = await c.newPage(); await p.goto(radice + 'manifest.webmanifest'); await p.evaluate((x) => { for (const k of Object.keys(x)) localStorage.setItem(k, x[k]); }, o); await p.close(); };
    return c;
  };
  const pronta = (p, dove) => p.waitForFunction((d) => location.href.startsWith(d) && window.__app && window.__app.ready, dove, { timeout: 60000 }).then(() => true, () => false), leggi = (p) => p.evaluate(() => ({ ...localStorage })), nomi = (m) => JSON.parse(m['kosmico.mytours'] || '[]').map((t) => t.id).join(' ');
  const BASE = { 'kosmico.introSeen': '1', 'kosmico.coach': '1', 'kosmico.hubSeen': '1' };
  const casi = {
    async spenta() {
      const c = await telefono({ viva: false }), p = await c.pagina(PRIMA + '?nointro'); prova('se kosmico.app non risponde, il vecchio indirizzo funziona come prima', (await pronta(p, PRIMA)) && !p.errori.length, p.errori); await p.waitForTimeout(1500); prova('e nessuno viene spostato', p.url().startsWith(PRIMA), p.url()); await c.close();
    },
    async passa() {
      const c = await telefono(); await c.memoria(PRIMA, { ...BASE, 'kosmico.mytours': JSON.stringify([viaggio('a1', 'Verso Giove — però'), viaggio('a2', 'Due')]), 'kosmico.lang': 'en', 'kosmico.tieni': '1', altro: 'x' });
      const p = await c.pagina(PRIMA + '?nointro#v=jupiter~8.2e8~0.5~0.2'); prova('chi apre un vecchio link arriva su kosmico.app', await pronta(p, CASA), p.url()); const m = await leggi(p);
      prova('con i suoi viaggi, parola per parola', m['kosmico.mytours'] === JSON.stringify([viaggio('a1', 'Verso Giove — però'), viaggio('a2', 'Due')]), m['kosmico.mytours']); prova('e la sua lingua', m['kosmico.lang'] === 'en', m); prova('non passano la domanda già fatta né cose non di Kosmico', !('kosmico.tieni' in m) && !('altro' in m), Object.keys(m));
      prova('l’indirizzo torna pulito e il link porta dove diceva', await p.waitForFunction(() => !/casa=|poi=/.test(location.href) && window.__app.nav.arrivo.t && window.__app.nav.arrivo.t.id === 'jupiter', null, { timeout: 15000 }).then(() => true, () => false), p.url());
      prova('i viaggi non vengono inviati a nessun server', !c.chieste.some((u) => /casa=/.test(u)) && !p.errori.length, p.errori);
      await p.evaluate(() => { localStorage.setItem('kosmico.mytours', JSON.stringify(JSON.parse(localStorage.getItem('kosmico.mytours')).slice(1))); localStorage.setItem('kosmico.lang', 'it'); }); await p.close();
      await c.memoria(PRIMA, { 'kosmico.mytours': JSON.stringify([viaggio('a1', 'Uno'), viaggio('a2', 'Due'), viaggio('a3', 'Fatto dopo')]) });
      const q = await c.pagina(PRIMA + '?nointro'); await pronta(q, CASA); const n = await leggi(q); prova('ripassando dal vecchio link: il viaggio cancellato non ritorna, quello fatto dopo arriva, la lingua resta', nomi(n) === 'a2 a3' && n['kosmico.lang'] === 'it', [nomi(n), n['kosmico.lang']]); await c.close();
    },
    async unisce() {
      const c = await telefono(); await c.memoria(PRIMA, { ...BASE, 'kosmico.mytours': JSON.stringify([viaggio('a1', 'Vecchio'), viaggio('b1', 'Doppio, vecchio')]), 'kosmico.lang': 'en' }); await c.memoria(CASA, { ...BASE, 'kosmico.mytours': JSON.stringify([viaggio('b1', 'Doppio, nuovo'), viaggio('b2', 'Nuovo')]), 'kosmico.lang': 'it' });
      const p = await c.pagina(PRIMA + '?nointro'); await pronta(p, CASA); const m = await leggi(p); prova('se kosmico.app ha già i suoi viaggi, si aggiungono gli altri', nomi(m) === 'b1 b2 a1' && JSON.parse(m['kosmico.mytours'])[0].name === 'Doppio, nuovo' && m['kosmico.lang'] === 'it', m['kosmico.mytours']); await c.close();
      const v = await telefono(), w = await v.pagina(PRIMA); await w.waitForURL(CASA + '**', { timeout: 20000 }).catch(() => {}); prova('chi non ha niente da portare arriva all’indirizzo pulito', w.url() === CASA, w.url());
      await w.goto('https://www.kosmico.app/?v=mars#c', { waitUntil: 'commit' }); await w.waitForURL(CASA + '**', { timeout: 20000 }).catch(() => {}); prova('con www si passa a kosmico.app', w.url() === CASA + '?v=mars#c', w.url()); await v.close();
    },
    async rovinati() {
      const c = await telefono(); let p = await c.pagina(CASA + '?nointro#casa=%%%non-vale'); prova('un indirizzo rovinato non ferma l’app', (await pronta(p, CASA)) && !p.errori.length, p.errori); await p.close(); await c.close();
      const d = await telefono(), brutto = { 'kosmico.place': JSON.stringify({ lat: 1, lon: 2, name: '<img src=x onerror=window.__male=1>' }), altro: 'x', 'kosmico.troppo.punto': 'x', 'kosmico.voice': 5, 'kosmico.coach': 'y'.repeat(5e5), ...{ 'kosmico.introSeen': '1' } };
      p = await d.pagina(CASA + '?nointro#casa=' + cod(brutto)); const ok = await pronta(p, CASA), m = await leggi(p); prova('da un link costruito apposta entrano solo le cose di Kosmico, senza codice', ok && !('altro' in m) && !('kosmico.troppo.punto' in m) && !('kosmico.voice' in m && m['kosmico.voice'] === '5') && m['kosmico.coach'] !== brutto['kosmico.coach'] && !/</.test(m['kosmico.place']) && !(await p.evaluate(() => window.__male)), Object.keys(m)); prova('nessun errore', !p.errori.length, p.errori); await d.close();
    },
    async installata() {
      const c = await telefono({ app: true }); await c.memoria(PRIMA, { ...BASE, 'kosmico.mytours': JSON.stringify([viaggio('a1', 'Mio')]), 'kosmico.lang': 'it', 'kosmico.tieni': '1' });
      const avviso = (p) => p.evaluate(() => { const t = document.getElementById('toast'); return t && !t.hidden && t.classList.contains('show') ? t.innerText : ''; }), aspetta = async (p, re, s) => { let t = ''; for (let i = 0; i < s * 2; i++) { t = await avviso(p); if (re.test(t)) return t; await p.waitForTimeout(500); } return ''; };
      const p = await c.pagina(PRIMA + '?nointro&v=earth'); prova('l’app installata resta dov’è', (await pronta(p, PRIMA))); const t = await aspetta(p, /kosmico\.app/, 20); prova('e propone di passare a kosmico.app', /I tuoi viaggi e le tue impostazioni vengono con te/.test(t) && /Apri/.test(t), t);
      const foto = async (pg, n) => { if (process.env.FOTO) { await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(process.env.FOTO, n + '.png') }); } }; await foto(p, 'avviso-vecchio');
      const r = await p.evaluate(() => { const q = document.getElementById('toast').getBoundingClientRect(); return [q.left >= 0, q.right <= innerWidth, q.top >= 0, q.bottom <= innerHeight]; }); prova('l’avviso sta tutto nello schermo', r.every(Boolean), r);
      const u = await p.evaluate(async () => (await import(new URL('js/ospite.js', location.href.split('?')[0]).href)).versoCasa()); const i = u.lastIndexOf('#Intent;'); prova('il tasto apre Chrome sul nuovo indirizzo, con i dati', u.startsWith('intent://kosmico.app/?nointro&v=earth#casa=') && i > 60 && /;scheme=https;package=com\.android\.chrome;S\.browser_fallback_url=https%3A%2F%2Fkosmico\.app/.test(u.slice(i)) && u.endsWith(';end'), u.slice(0, 80)); const g = await p.evaluate(async () => { localStorage.setItem('kosmico.mytours', JSON.stringify([{ v: 2, id: 'g', name: 'x'.repeat(9e4), steps: [] }])); return (await import(new URL('js/ospite.js', location.href.split('?')[0]).href)).versoCasa(); }); prova('se i viaggi sono troppi per passare da un’app all’altra, si apre l’indirizzo normale, con i dati', g.startsWith('https://kosmico.app/?nointro&v=earth#casa=') && g.length > 1e5, g.slice(0, 60)); await p.close();
      const q = await c.pagina('https://' + u.slice(9, i)); await pronta(q, CASA); const m = await leggi(q); prova('di là ci sono i viaggi', nomi(m) === 'a1', m); await q.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => Promise.resolve(); window.dispatchEvent(e); });
      const z = await aspetta(q, /adesso è qui/, 30); prova('e si propone presto di tenerlo fra le app', /togliere l’icona di prima/.test(z) && /Installa/.test(z), z); await foto(q, 'avviso-nuovo'); prova('nessun errore', !p.errori.length && !q.errori.length, [p.errori, q.errori]); await c.close();
    },
  };
  const solo = process.argv[2] ? process.argv[2].split(',') : Object.keys(casi);
  await Promise.all([0, 1].map(async (g) => { for (const [i, n] of solo.entries()) if (i % 2 === g) try { await casi[n](); } catch (e) { prova(n + ': la prova arriva in fondo', false, e.message.slice(0, 300)); } }));
  await b.close(); console.log(no ? `${no} da vedere` : 'tutto bene'); process.exit(no ? 1 : 0);
})();
