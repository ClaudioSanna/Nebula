#!/usr/bin/env node
/* Le schermate di Kosmico a una misura qualsiasi: per ognuna (casa, Scopri, viaggi, impostazioni, ricerca, scheda, cartiglio, un viaggio, l'apertura, Chiedi a
 * Rigel, l'altare, la nascita dell'universo, laboratorio, contemplazione, calendario, nomi, cielo da qui, il Sole, l'origine, confronti, Studio, condividi,
 * costruisci, la piega, i buchi neri, l'audio) una foto e le misure: ciò che esce dallo schermo (fuori), scorre di lato (lato), si sovrappone (sopra),
 * ha il testo tagliato (tagliato), è piccolo da toccare (piccoli). È uno strumento per guardare, non una prova: le foto vanno aperte.
 * Sotto i 700 px di larghezza conta come un telefono (dita); sopra, come un computer (mouse).
 * Uso: node tools/kosmico/schermate.cjs [--misura 1366x768] [--foto <cartella>] [--solo studio,altare] [cartella di Kosmico]
 * Guardate il 28 dicembre 2026: tutta l'app a 1366×768 e 1366×650 (un portatile, con e senza le barre del browser) e a 780×360 (telefono di traverso);
 * lo Studio anche a 1920×1080 e 1024×768.
 * Segnalazioni che non sono difetti: nell'Atlante dei nomi i segmenti della barra colorata sono alti 22 px (sotto ci sono i tasti con le stesse lingue);
 * durante un viaggio la cornice che inquadra il corpo (#tour-ret) può finire sotto la barra del viaggio; con il telefono di traverso la scheda a metà
 * altezza esce in basso dallo schermo, come deve (si tira su).
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const ARG = process.argv.slice(2), opt = (n, d) => { const i = ARG.indexOf('--' + n); return i < 0 ? d : ARG.splice(i, 2)[1]; };
const [W, H] = opt('misura', '1366x768').split(/[x×]/).map(Number), OUT = path.resolve(opt('foto', path.join(os.tmpdir(), `kosmico-schermate-${W}x${H}`))), SOLO_ = opt('solo', ''), SOLO = SOLO_ ? SOLO_.split(',') : null, TEL = W < 700;
const ROOT = path.resolve(ARG[0] || path.resolve(__dirname, '../../kosmico'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
function misura() {
  const vis = (e) => { if (!e.checkVisibility || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const nome = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '')) + (e.innerText ? ' «' + e.innerText.trim().replace(/\s+/g, ' ').slice(0, 28) + '»' : '');
  const W = innerWidth, H = innerHeight, o = { fuori: [], lato: [], sopra: [], tagliato: [], piccoli: [] }, chiusa = window.__app.ui.sheetState === 'closed';
  const scorre = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (/(auto|scroll)/.test(c.overflowY + c.overflowX)) return p; } return null; };
  for (const e of document.querySelectorAll('#app *')) {
    if (e.closest('canvas, svg') && e.tagName !== 'svg') continue; if (!vis(e)) continue; if (chiusa && e.closest('#sheet')) continue; const r = e.getBoundingClientRect(), c = getComputedStyle(e), sc = scorre(e);      // la scheda chiusa sta parcheggiata fuori dallo schermo
    if (!sc && (r.right > W + 1.5 || r.left < -1.5 || r.bottom > H + 1.5 || r.top < -1.5) && r.width < W * 1.5 && !/^(translate|none)/.test('x') && c.position !== 'static' && !e.closest('#skyglow, .co-ring')) o.fuori.push(nome(e) + ` [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}]`);
    if (/(auto|scroll)/.test(c.overflowX) === false && e.scrollWidth > e.clientWidth + 2 && /(hidden|clip)/.test(c.overflowX) && e.childElementCount === 0 && e.innerText && e.innerText.trim()) o.tagliato.push(nome(e) + ` (${e.scrollWidth}>${e.clientWidth})`);
    if (/(auto|scroll)/.test(c.overflowY) && e.scrollWidth > e.clientWidth + 2 && !/(auto|scroll)/.test(c.overflowX)) o.lato.push(nome(e) + ` (${e.scrollWidth}>${e.clientWidth})`);
    if ((e.tagName === 'BUTTON' || e.getAttribute('role') === 'button') && (r.width < 24 || r.height < 24) && !e.closest('.rl-tk')) o.piccoli.push(nome(e) + ` ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  // pezzi che non devono stare uno sull'altro
  const pezzi = ['#topbar', '#crumbs', '#ruler', '#fabs', '#chip', '#timebar', '#lato-scala', '#lato-bottoni', '#audio-tab', '#finder', '#tourbar', '#is-top', '#is-cap', '#is-btns', '#skybar', '#edbar', '#tour-ret', '#audio-box .au-in'].map((s) => document.querySelector(s)).filter((e) => e && vis(e)).map((e) => [nome(e).split(' «')[0], e.id === 'crumbs' && e.lastElementChild ? new DOMRect(e.getBoundingClientRect().left, e.getBoundingClientRect().top, Math.min(e.getBoundingClientRect().right, e.lastElementChild.getBoundingClientRect().right) - e.getBoundingClientRect().left, e.getBoundingClientRect().height) : e.getBoundingClientRect()]);      // delle briciole conta lo spazio delle scritte, non la riga intera
  for (let i = 0; i < pezzi.length; i++) for (let j = i + 1; j < pezzi.length; j++) { const [a, A] = pezzi[i], [b, B] = pezzi[j], x = Math.min(A.right, B.right) - Math.max(A.left, B.left), y = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top); if (x > 3 && y > 3) o.sopra.push(`${a} su ${b}: ${Math.round(x)}×${Math.round(y)}`); }
  return o;
}
const SCHERMI = [
  ['casa', async () => {}],
  ['scopri', async (p) => { await p.evaluate(() => A.hub.open()); }],
  ['viaggi', async (p) => { await p.evaluate(() => A.tours.openList()); }],
  ['impostazioni', async (p) => { await p.evaluate(() => A.ui.openSettings()); }],
  ['cerca', async (p) => { await p.evaluate(() => A.ui.openSearch()); await p.waitForTimeout(300); await p.keyboard.type('sat', { delay: 40 }); }],
  ['scheda-terra', async (p) => { await p.evaluate(() => { const o = A.find('earth'); A.ui.select(o); A.ui.go(o); }); await p.waitForTimeout(3500); await p.evaluate(() => A.ui.openSheet()); }],
  ['cartiglio-saturno', async (p) => { await p.evaluate(() => { const o = A.find('saturn'); A.ui.select(o); A.ui.go(o); }); await p.waitForTimeout(4000); }],
  ['viaggio', async (p) => { await p.evaluate(() => A.tours.start('centro')); await p.waitForTimeout(6000); }],
  ['apertura-saluto', async (p) => { await p.evaluate(() => { window.__k.intro.start(); }); await p.waitForTimeout(3500); }],
  ['apertura-altare', async (p) => { await p.evaluate(async () => { await window.__k.intro.start(); window.__k.intro.set(2.1, 'hold'); }); await p.waitForTimeout(2500); }],
  ['apertura-mappa', async (p) => { await p.evaluate(async () => { await window.__k.intro.start(); window.__k.intro.set(5.2, 'hold'); }); await p.waitForTimeout(2500); }],
  ['apertura-terra', async (p) => { await p.evaluate(async () => { await window.__k.intro.start(); window.__k.intro.set(7.6, 'hold'); }); await p.waitForTimeout(2500); }],
  ['apertura-sistema', async (p) => { await p.evaluate(async () => { await window.__k.intro.start(); window.__k.intro.set(12.6, 'hold'); }); await p.waitForTimeout(2500); }],
  ['chiedi', async (p) => { await p.evaluate(() => A.ask.open()); }],
  ['altare', async (p) => { await p.evaluate(() => A.altare.apri()); await p.waitForTimeout(6000); }],
  ['inizio', async (p) => { await p.evaluate(() => A.inizio.apri()); await p.waitForTimeout(2500); }],
  ['laboratorio', async (p) => { await p.evaluate(() => A.lab.open()); await p.waitForTimeout(1500); }],
  ['contemplazione', async (p) => { await p.evaluate(() => A.calm.start()); await p.waitForTimeout(3000); }],
  ['calendario', async (p) => { await p.evaluate(() => A.calendar.open()); }],
  ['nomi', async (p) => { await p.evaluate(() => A.names.open()); }],
  ['qui', async (p) => { await p.evaluate(() => A.here.open()); }],
  ['sole', async (p) => { await p.evaluate(() => A.sunlife.open('sun')); await p.waitForTimeout(2500); }],
  ['origine', async (p) => { await p.evaluate(() => A.sunlife.open('origin')); await p.waitForTimeout(2500); }],
  ['confronti', async (p) => { await p.evaluate(() => A.compare.open()); }],
  ['studio', async (p) => { await p.evaluate(() => A.studio.start()); await p.waitForTimeout(1500); }],
  ['condividi', async (p) => { await p.evaluate(() => A.share.share()); }],
  ['costruisci', async (p) => { await p.evaluate(() => A.editor.open()); }],
  ['piega', async (p) => { await p.evaluate(() => A.ui.goEntity(A.catalog.get('piega'))); await p.waitForTimeout(5000); }],
  ['buco', async (p) => { await p.evaluate(() => A.hub.open()); await p.waitForTimeout(400); await p.locator('.hub-card', { hasText: 'Buchi neri' }).click(); await p.waitForTimeout(900); }],
  ['audio', async (p) => { await p.locator('#audio-tab').click(); }],
];
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y)); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const cx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'it-IT', hasTouch: TEL, isMobile: TEL }), err = [];
  for (const [nome, apri] of SCHERMI) {
    if (SOLO && !SOLO.includes(nome)) continue; const p = await cx.newPage(); p.on('pageerror', (e) => err.push(nome + ': ' + e.message.slice(0, 160)));
    try {
      await p.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await p.waitForFunction('window.__app && window.__app.ready', null, { timeout: 90000 }); await p.evaluate(() => { window.A = window.__app; A.rigel.cfg.auto = false; }); await p.waitForTimeout(500);
      await apri(p); await p.waitForTimeout(900); const m = await p.evaluate(misura); await p.screenshot({ path: path.join(OUT, nome + '.png') });
      const r = Object.entries(m).filter(([, v]) => v.length).map(([k, v]) => `   ${k}: ${[...new Set(v)].slice(0, 6).join(' ¦ ')}${v.length > 6 ? ` … (${v.length})` : ''}`); console.log(nome + (r.length ? '\n' + r.join('\n') : ' · a posto'));
    } catch (e) { console.log(nome + ' · FERMA: ' + String(e).slice(0, 200)); }
    await p.close();
  }
  console.log((err.length ? 'ERRORI ' + JSON.stringify([...new Set(err)].slice(0, 8)) : 'nessun errore') + ' · le foto sono in ' + OUT); await b.close(); srv.close();
})();
