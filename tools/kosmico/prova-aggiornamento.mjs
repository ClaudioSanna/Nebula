// Prova degli aggiornamenti: l'elenco CORE di sw.js corrisponde ai file, le due versioni coincidono e, nel browser, pagina e codice cambiano sempre insieme.
// Uso: node tools/kosmico/prova-aggiornamento.mjs [cartella di una versione precedente da cui aggiornare]   (serve Playwright; con --senza-browser fa solo i controlli sui file)
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import os from 'node:os'; import crypto from 'node:crypto';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const KOS = fileURLToPath(new URL('../../kosmico/', import.meta.url)), args = process.argv.slice(2), prev = args.find((a) => !a.startsWith('--'));
let bad = 0; const ok = (c, m, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m, x); };
const end = () => { console.log(bad ? bad + ' prove fallite' : 'tutto a posto'); process.exit(bad ? 1 : 0); };

const sw = fs.readFileSync(KOS + 'sw.js', 'utf8'), V = /const VERSION = '([^']+)'/.exec(sw)[1];
ok(fs.readFileSync(KOS + 'js/util.js', 'utf8').includes(`BUILD = '${V}'`), 'VERSION e BUILD coincidono', V);
const core = [.../const CORE = \[([\s\S]*?)\];/.exec(sw)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
const walk = (d) => fs.readdirSync(KOS + d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const want = ['js', 'css', 'data', 'vendor'].flatMap(walk).filter((f) => !f.endsWith('LICENSE'));
const miss = want.filter((f) => !core.includes(f)), gone = core.filter((f) => !fs.existsSync(KOS + f));
ok(!miss.length, 'ogni file di codice e dati è in CORE', miss.join(' ')); ok(!gone.length, 'CORE non nomina file che non esistono', gone.join(' '));
if (args.includes('--senza-browser')) end();

// un server che si comporta come GitHub Pages (copie valide 10 minuti, ETag) e può cambiare versione da un momento all'altro
const next = 'kosmico-999', state = { dir: KOS, bump: false };
const types = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', svg: 'image/svg+xml', jpg: 'image/jpeg', png: 'image/png', webmanifest: 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; if (/^\/[a-z]+$/.test(p) && fs.existsSync(state.dir + p + '.html')) p += '.html';     // come Cloudflare: /youtube è youtube.html
  const f = path.join(state.dir, p); if (!f.startsWith(path.resolve(state.dir)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f);
  if (state.bump && (p === '/sw.js' || p === '/js/util.js')) b = Buffer.from(b.toString().replaceAll(`'${V}'`, `'${next}'`));
  if (state.bump && p === '/index.html') b = Buffer.from(b.toString().replace('<body>', '<body data-nuova="1">'));
  const tag = '"' + crypto.createHash('md5').update(b).digest('hex') + '"', h = { 'content-type': types[p.split('.').pop()] || 'application/octet-stream', 'cache-control': 'max-age=600', etag: tag };
  if (q.headers['if-none-match'] === tag) { r.writeHead(304, h); return r.end(); }
  r.writeHead(200, h); r.end(b);
});
await new Promise((y) => srv.listen(0, '127.0.0.1', y));
const U = `http://127.0.0.1:${srv.address().port}/?sw&nointro&nocoach`;
const { chromium } = createRequire(import.meta.url)('playwright');
const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'kosmico-')), { viewport: { width: 360, height: 640 } });
const page = ctx.pages()[0];
const look = () => page.evaluate(async () => ({ err: document.querySelector('.msg-err')?.textContent || '', ready: !!window.__app?.ready, build: (await import(new URL('js/util.js', location.href).href)).BUILD, nuova: document.body.dataset.nuova === '1', caches: (await caches.keys()).filter((k) => /\d$/.test(k)) })).catch(() => null);
const until = async (f, ms = 40000) => { let s; for (const t = Date.now(); Date.now() - t < ms;) { s = await look(); if (s && f(s)) return s; await page.waitForTimeout(500); } return { scaduto: true, ...s }; };
const open = () => page.goto(U, { waitUntil: 'commit' }).catch(() => {});
const good = (s) => s.ready && !s.err;
// la versione nuova è scaricata per intero e aspetta. (Non con waitForFunction: a una funzione `async` non dà retta, torna subito, e ogni tanto si riapriva a scaricamento in corso)
const scaricata = async (ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms; await page.waitForTimeout(300)) if (await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state === 'installed').catch(() => false)) return true; return false; };

if (prev) {
  state.dir = path.resolve(prev); await open(); let s = await until((x) => x.ready || x.err); console.log('     versione precedente:', JSON.stringify(s));
  await page.waitForTimeout(7000);
  // due voci già ascoltate con la versione precedente: una è stata rifatta (va buttata), l'altra no (va tenuta)
  const rifatte = /const RIFATTE = `([^`]*)`/.exec(sw)[1].trim().split(/\s+/), tenuta = fs.readdirSync(KOS + 'voce/it').map((f) => f.slice(0, -4)).find((k) => !rifatte.includes(k)), voci = [rifatte[0], tenuta];
  ok(rifatte.every((k) => fs.existsSync(`${KOS}voce/it/${k}.mp3`)), 'ogni voce in RIFATTE ha il suo file', rifatte.length);
  await page.evaluate(async (ks) => { const c = await caches.open('kosmico-voce'); for (const k of ks) await c.put(new URL(`voce/it/${k}.mp3`, location.href).href.split('?')[0], new Response('vecchia')); }, voci);
  state.dir = KOS; await open();
  await page.evaluate(async () => { (await navigator.serviceWorker.getRegistration()).update(); }).catch(() => {});     // il controllo che il browser fa da solo, prima o poi
  // fino alla 13 la nuova si installa e ricarica la pagina da sola; dalla 14 in poi aspetta, e parte alla riapertura (vedi sw.js)
  const daSola = +(/VERSION = 'kosmico-(\d+)'/.exec(fs.readFileSync(path.join(path.resolve(prev), 'sw.js'), 'utf8')) || [0, 0])[1] < 14;
  if (!daSola) { ok(await scaricata(), 'la versione nuova si scarica tutta mentre si usa la precedente'); await open(); }
  s = await until((x) => good(x) && x.build === V && x.caches.length === 1 && x.caches[0] === V); ok(!s.scaduto, 'dalla versione precedente a questa, ' + (daSola ? 'senza toccare nulla' : 'alla riapertura'), JSON.stringify(s));
  const v = await page.evaluate(async (ks) => { const c = await caches.open('kosmico-voce'), o = []; for (const k of ks) { const h = await c.match(new URL(`voce/it/${k}.mp3`, location.href).href.split('?')[0]); o.push(h ? (await h.text()).slice(0, 7) : null); } return o; }, voci);
  ok(v[0] !== 'vecchia' && v[1] === 'vecchia', 'la voce rifatta si butta, le altre restano', JSON.stringify(v));
} else { await open(); const s = await until((x) => good(x) && x.caches.includes(V)); ok(!s.scaduto, 'prima visita', JSON.stringify(s)); }
await page.evaluate(() => navigator.serviceWorker.ready); await open(); await until(good);

// i link dei canali, con l'app già installata: portano dritti all'arrivo e non restano nella copia salvata (altrimenti un arrivo cambiato varrebbe solo dalla volta dopo).
// Si guarda solo la richiesta che parte, senza rispondere al posto di YouTube con `route`: con il service worker di mezzo, `route` gli lascia richieste appese e la versione nuova non parte più.
let partita = ''; page.on('request', (r) => { if (r.isNavigationRequest() && !r.url().startsWith(new URL(U).origin)) partita = r.url(); });
for (const nome of ['youtube', 'instagram', 'facebook']) {
  partita = ''; await page.goto(U.replace(/\?.*/, nome), { waitUntil: 'commit' }).catch(() => {}); for (let t = 0; t < 40 && !partita; t++) await page.waitForTimeout(250);
  await open(); await until(good); const salvata = await page.evaluate(async (n) => !!(await caches.match(new URL(n, location.href).href)), nome);
  ok(partita.startsWith(`https://www.${nome}.com/`) && !salvata, `/${nome} porta fuori e non si salva`, partita);
}

state.bump = true; await open(); let s = await until((x) => good(x));
ok(good(s) && s.nuova === (s.build === next), 'esce una versione nuova: pagina e codice restano della stessa', JSON.stringify(s));
ok(await scaricata(), 'intanto la nuova si scarica tutta'); await open(); s = await until((x) => good(x) && x.build === next && x.nuova); ok(!s.scaduto, 'all’apertura successiva parte tutta la nuova', JSON.stringify(s));

// copia salvata rovinata: una pagina senza un pulsante, com'è successo sul telefono
await page.evaluate(async (v) => { const c = await caches.open(v), k = new URL('./', location.href).href.split('?')[0], t = await (await c.match(k)).text(); await c.put(k, new Response(t.replace('id="sheet-min"', 'id="altro"'), { headers: { 'content-type': 'text/html' } })); }, next);
await open(); s = await until((x) => good(x)); ok(good(s), 'con una copia rovinata l’app si ripara e parte', JSON.stringify(s));
await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3000); await new Promise((y) => { srv.closeAllConnections(); srv.close(y); });
await open(); s = await until((x) => good(x)); ok(good(s), 'senza rete si riapre', JSON.stringify(s));
await ctx.close(); end();
