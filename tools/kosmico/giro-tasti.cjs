#!/usr/bin/env node
/* Il giro dei tasti: tocca uno per uno i comandi che si vedono (bottoni, carte, interruttori, scelte) e segna quelli che non rispondono.
 * È uno strumento per cercare, non una prova: finisce sempre con 0, e le righe che stampa vanno lette una per una.
 *   MUTO          dopo il tocco non cambia niente di ciò che si può osservare: pannelli, scritte, classi dei comandi, corpo scelto, volo, strati, tempo,
 *                 memoria del telefono, suoni partiti, link copiati o inviati, file scaricati
 *   GUAIO         un errore in console, un file chiesto e non trovato, una scritta strana (undefined, NaN, [object …])
 *   PERSA, NON TROVATO   non è riuscito a tornare alla schermata, o a ritrovare il comando
 * Da una schermata segue quelle che si aprono (fino a --fondo livelli). Dove i comandi fratelli sono più di otto (elenchi) ne prova quattro.
 *
 * Muti che non sono difetti (visti il 28 dicembre 2026): una scelta già scelta («3D», «9:16», «Tempo reale», «30», «HD», «Con voce», «In evidenza», «Adesso»,
 * l'epoca dell'altare in cui si è già); «Schermo intero» (qui uno schermo non c'è); «Chiedi» senza domanda; i tasti che cambiano solo un disegno («Riduci»,
 * «Ingrandisci», «La forma del tempo»); le briciole verso il posto in cui si è già, o toccate mentre un volo è in corso (lo deviano: non si osserva); «Render perfetto» quando l'avviso che lo spiega è già a schermo.
 * Persi che non sono difetti: la foto dell'altare (qui, senza scheda grafica, ci mette più di dieci secondi), e il film di una teoria se un comando di prima
 * ne ha scelta un'altra.
 *
 * Uso: node tools/kosmico/giro-tasti.cjs [--computer] [--inglese] [--da '["#btn-hub|0"]'] [--fondo 2] [--fetta 0/3] [--max 60] [--schermi 40] [--salta '<regex>'] [--tutto] [--disegna] [cartella di Kosmico]
 *   --computer   schermo 1366×768 e mouse, invece di telefono 360×780 e dita
 *   --inglese    l'app in inglese; segna come GUAIO anche le scritte corte rimaste in italiano (vanno lette: «Monte d'Accoddi» e simili non sono difetti)
 *   --da         i passi per arrivare alla schermata da cui partire: chiavi come le stampa il giro, oppure "js:<codice>"
 *   --fetta i/n  solo una parte dei comandi della prima schermata (per dividerlo fra più processi: tre insieme, non di più)
 *   --salta      i comandi da non toccare (espressione regolare sulla chiave)
 *   --tutto      stampa anche i comandi che rispondono
 *   --disegna    disegna davvero il cielo (di suo non lo fa e rallenta i fotogrammi: così tre giri stanno insieme su una macchina sola)
 * Tutta l'app, sul telefono, sono circa 700 comandi e un'ora buona. Come è stata divisa: la casa (--fondo 1 --salta '^#btn-hub'); «Scopri»
 * (--da '["#btn-hub|0"]' --fondo 2, in due fette); il calendario (--da '["#btn-hub|0","button.pill|Stasera nel cielo|0"]' --fondo 0); la scheda di un corpo
 * (--da '["js:(()=>{const A=window.__app,o=A.find(\"earth\");A.ui.select(o);A.ui.go(o);})()"]' --fondo 2 --salta '^#btn-|^#t-|^#audio-tab|^#lato|^button.cr');
 * l'altare e la nascita dell'universo a caricamento finito (--da con la loro carta di «Scopri», --fondo 1). Poi la casa e «Scopri» con --computer
 * (--fondo 1: quasi 600 comandi), e con --inglese --fondo 0 (una schermata dopo l'altra, senza entrarci: un minuto l'una).
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ARG = process.argv.slice(2), opt = (n, d) => { const i = ARG.indexOf('--' + n); return i < 0 ? d : ARG.splice(i, 2)[1]; }, flag = (n) => { const i = ARG.indexOf('--' + n); if (i < 0) return false; ARG.splice(i, 1); return true; };
const PC = flag('computer'), TUTTO = flag('tutto'), DISEGNA = flag('disegna'), INGLESE = flag('inglese'), DA = JSON.parse(opt('da', '[]')), FONDO = +opt('fondo', 2), FETTA = opt('fetta', '0/1').split('/').map(Number), MAX = +opt('max', 60), SCHERMI = +opt('schermi', 40), SALTA = new RegExp(opt('salta', '^$'));
const ROOT = path.resolve(ARG[0] || path.resolve(__dirname, '../../kosmico'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

// dentro la pagina: ciò che esce dall'app si conta e non esce; i comandi si elencano; lo stato si riassume
function strumenti(piano) {
  if (piano) { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => setTimeout(() => raf(f), 80); }
  const G = window.__giro = { n: { copia: 0, invia: 0, apre: 0, scarica: 0, suona: 0, nota: 0 }, mut: 0, rumore: new Set(), ascolta: false, gid: 0, seme: Math.random() };
  try { Object.defineProperty(navigator, 'share', { configurable: true, value: () => { G.n.invia++; return Promise.resolve(); } }); Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true }); } catch (e) { /* niente */ }
  try { navigator.clipboard.writeText = () => { G.n.copia++; return Promise.resolve(); }; } catch (e) { /* niente */ }
  window.open = () => { G.n.apre++; return null; };
  const ac = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download') || this.target === '_blank') { G.n.scarica++; return undefined; } return ac.call(this); };
  const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { G.n.suona++; return pl.call(this); };
  for (const C of [window.AudioBufferSourceNode, window.OscillatorNode]) if (C) { const s = C.prototype.start; C.prototype.start = function (...a) { G.n.nota++; return s.apply(this, a); }; }
  G.osserva = () => {
    new MutationObserver((ms) => { for (const m of ms) { const t = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (!t || t.closest('#timebar, #ruler, #crumbs, #msg')) continue; const k = (t.id || (typeof t.className === 'string' && t.className) || t.tagName) + ':' + m.type + (m.attributeName || ''); if (G.ascolta) G.rumore.add(k); else if (!G.rumore.has(k)) G.mut++; } })
      .observe(document.getElementById('app'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'open', 'aria-pressed', 'aria-expanded', 'disabled', 'style', 'value'] });
  };
  const STATO = /^(on|sel|active|open|seen|now|cur|is-on|scelto|qui|acceso|giu|via|vista|new)$/;
  G.chiave = (e) => { if (e.id) return '#' + e.id; const t = (e.getAttribute('aria-label') || e.innerText || e.title || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 44); const cl = typeof e.className === 'string' ? e.className.trim().split(/\s+/).filter((c) => c && !STATO.test(c)).join('.') : ''; return e.tagName.toLowerCase() + (cl ? '.' + cl : '') + '|' + t; };
  const tocca = (e) => { const tag = e.tagName; return tag === 'BUTTON' || tag === 'SUMMARY' || tag === 'SELECT' || (tag === 'A' && e.hasAttribute('href')) || e.getAttribute('role') === 'button' || (tag === 'INPUT' && /checkbox|radio|button|submit/.test(e.type)) || typeof e.onclick === 'function'; };
  const sivede = (e) => { if (e.disabled || e.closest('[hidden]')) return false; const r = e.getBoundingClientRect(); if (r.width < 6 || r.height < 6) return false; const cs = getComputedStyle(e); return cs.pointerEvents !== 'none' && (!e.checkVisibility || e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })); };
  // il punto in cui toccarlo: lo porta nello schermo e cerca un punto in cui sopra non c'è altro
  G.punto = (e) => { e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); for (const [fx, fy] of [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5], [0.5, 0.25], [0.5, 0.75], [0.12, 0.5], [0.88, 0.5]]) { const x = r.left + r.width * fx, y = r.top + r.height * fy; if (x < 1 || y < 1 || x > innerWidth - 1 || y > innerHeight - 1) continue; const h = document.elementFromPoint(x, y); if (h && (h === e || e.contains(h) || (h.closest('label') && h.closest('label').contains(e)))) return [x, y]; } return null; };
  G.tutti = () => { const out = [], visti = new Map(); for (const e of document.querySelectorAll('#app *')) { if (!tocca(e) || !sivede(e)) continue; let k = G.chiave(e); const n = visti.get(k) || 0; visti.set(k, n + 1); k += '|' + n; out.push([k, e]); } return out; };
  G.candidati = () => G.tutti().filter(([, e]) => G.punto(e)).map(([k, e]) => { const p = e.parentElement; p.__g = p.__g || ++G.gid; return { k, g: p.__g + e.tagName + (typeof e.className === 'string' ? e.className.split(/\s+/).filter((c) => !STATO.test(c)).join('.') : ''), tipo: e.tagName === 'SELECT' ? 'scelta' : e.tagName === 'A' && !/^(#|javascript:)/.test(e.getAttribute('href')) ? 'link:' + e.getAttribute('href') : 'tasto' }; });
  G.trova = (k) => { const x = G.tutti().find(([q]) => q === k); if (!x) return null; const e = x[1], pt = G.punto(e); return pt && { x: pt[0], y: pt[1], scelta: e.tagName === 'SELECT' }; };
  G.scegli = (k) => { const x = G.tutti().find(([q]) => q === k); if (!x) return false; const e = x[1], o = [...e.options].find((q) => !q.selected && !q.disabled); if (!o) return false; e.value = o.value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; };
  // in inglese: le scritte corte rimaste in italiano (tasti, etichette, titoli; i nomi propri restano fuori perché si cercano parole comuni)
  G.italiano = () => { const IT = /(^|[^a-zà-ù])(della|delle|degli|dello|nella|nelle|nel|perché|più|così|è|anche|questo|questa|sono|dove|ogni|senza|quando|tocca|scegli|apri|chiudi|qui|con|per|che|gli|una|uno|il|lo|le|di|da|su|tra|fra|come|cosa|oggi|ieri|domani|vai|torna|avanti|indietro|cerca|mostra|nascondi|ascolta|ferma)([^a-zà-ù]|$)/i, o = new Set(); for (const e of document.querySelectorAll('#app button, #app label, #app h1, #app h2, #app h3, #app .kp-sub, #app .set-note, #app summary, #app [aria-label], #app [placeholder], #toast')) { if (!e.checkVisibility || !e.checkVisibility()) continue; for (const s of [e.children.length ? '' : e.textContent, e.getAttribute('aria-label') || '', e.getAttribute('placeholder') || '']) { const x = s.trim().replace(/\s+/g, ' '); if (x && x.length < 90 && IT.test(x)) o.add(x.slice(0, 70)); } } return [...o].slice(0, 12); };
  G.strano = () => { const t = document.getElementById('app').innerText, m = /\bundefined\b|\bNaN\b|\[object [A-Za-z]+\]|\bnull\b|\bInfinity\b/.exec(t); return m ? t.slice(Math.max(0, m.index - 40), m.index + 30).replace(/\s+/g, ' ') : ''; };
  G.stato = () => {
    const A = window.__app, h = (s) => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return String(x); }, vis = (e) => !e.checkVisibility || e.checkVisibility({ checkVisibilityCSS: true });
    const pezzi = [...document.querySelectorAll('.kp, section.panel, #sheet, #chip, #compare, #studio, #calm, #intro-ui, #tourbar, #skybar, #toast, #finder, #audio-box, #safe, #studio-toast, #tour-ret, #tour-big, #studio-lock, .coach, .banner, .pop')].filter(vis);
    return {
      pila: A.panels.stack.map((p) => p.id || '-').join('>'), pezzi: pezzi.map((e) => (e.id ? '#' + e.id : '') + (typeof e.className === 'string' ? '.' + e.className.trim().replace(/\s+/g, '.') : '')).join(' '),
      corpo: document.body.className, radice: document.documentElement.className + JSON.stringify(document.documentElement.dataset) + document.documentElement.lang, hud: document.getElementById('hud').className,
      sel: A.ui.sel ? A.ui.sel.id : '', scheda: String(A.ui.sheetState), bersaglio: A.nav.target ? A.nav.target.id : '', volo: String(!!A.nav.flight), cielo: String(!!A.nav.sky), tavola: String(!!A.nav.tavola),
      viaggio: A.tours.active ? A.tours.tour.id + ':' + A.tours.i + ':' + A.tours.auto : '', apertura: A.intro.active ? String(A.intro.mode) : '',
      strati: JSON.stringify(A.layers), tempo: A.speed + ':' + A.playing, giorno: String(Math.round(A.jd * 50)), mix: String(Math.round((A.mixTarget ?? 0) * 100)),
      memoria: h(JSON.stringify(Object.entries(localStorage).filter(([k]) => !/hubNew|hubSeen|\.state$/.test(k)).sort())), testo: h(pezzi.concat([...document.querySelectorAll('#topbar, #fabs')]).map((e) => e.innerText).join('¦')),
      classi: h([...document.querySelectorAll('#app button, #app [role=button], #app input, #app select, #app summary, #app details, #app a')].map((e) => (typeof e.className === 'string' ? e.className : '') + (e.getAttribute('aria-pressed') || '') + (e.getAttribute('aria-expanded') || '') + (e.getAttribute('aria-checked') || '') + (e.getAttribute('aria-selected') || '') + (e.checked ? 1 : 0) + (e.open ? 1 : 0) + (e.hidden ? 'h' : '') + (e.disabled ? 'd' : '') + (e.tagName === 'INPUT' || e.tagName === 'SELECT' ? e.value : '')).join('|')),
      carica: String(!!document.querySelector('#inizio.carica:not([hidden]), #altare.carica:not([hidden])')),
      conta: JSON.stringify(G.n), mut: String(G.mut), posa: [A.nav.yaw, A.nav.pitch, A.nav.logDistT].map((x) => (+x).toFixed(3)).join(','), fuoco: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : '',
    };
  };
}
const diversi = (a, b, salta = []) => Object.keys(a).filter((k) => !salta.includes(k) && a[k] !== b[k]);
const identita = (s) => [s.pila, s.pezzi.replace(/#toast\S*|#msg\S*|\.banner\S*/g, '').replace(/\s+/g, ' ').trim(), s.scheda, s.viaggio ? 'viaggio' : '', s.apertura ? 'apertura' : '', s.cielo, s.corpo.replace(/\brg-\S+/g, '').trim()].join(' ~ ');
const corto = (s) => s.replace(/ ~ /g, ' · ').replace(/\.kp-?\S*|\s+/g, ' ').replace(/\s+/g, ' ').slice(0, 110);

(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const cx = await b.newContext(PC ? { viewport: { width: 1366, height: 768 }, locale: INGLESE ? 'en-US' : 'it-IT', hasTouch: false } : { viewport: { width: 360, height: 780 }, locale: INGLESE ? 'en-US' : 'it-IT', hasTouch: true, isMobile: true, geolocation: { latitude: 40.727, longitude: 8.56 }, permissions: ['geolocation'] });
  await cx.addInitScript(strumenti, !DISEGNA);
  const p = await cx.newPage(), URL0 = `http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`; let ora = 'avvio', guai = [], extra = 0;
  const guaio = (che) => { if (!guai.some((g) => g.che === che)) guai.push({ dove: ora, che }); };
  p.on('pageerror', (e) => guaio('errore: ' + e.message.slice(0, 220))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) guaio('console: ' + m.text().slice(0, 220)); });
  p.on('requestfailed', (r) => { const u = r.url().replace(/^http:\/\/127[^/]+/, ''), f = (r.failure() || {}).errorText || ''; if (!/ERR_ABORTED/.test(f)) guaio('non arriva: ' + u.slice(0, 120) + ' ' + f); });
  p.on('response', (r) => { const u = r.url().replace(/^http:\/\/127[^/]+/, ''); if (r.status() >= 400 && !/^\/api\//.test(u)) guaio(r.status() + ' ' + u.slice(0, 140)); });
  p.on('dialog', (d) => { extra++; d.dismiss().catch(() => {}); }); p.on('filechooser', () => { extra++; });
  const stato = async () => ({ ...(await p.evaluate(() => window.__giro.stato())), extra: String(extra) });
  const pronta = async () => { await p.goto(URL0); await p.waitForFunction('window.__app && window.__app.ready', null, { timeout: 90000 }); await p.evaluate((disegna) => { const A = window.__app, n = A.nav; if (!disegna) A.draw = () => {}; A.rigel.cfg.auto = false; A.playing = false; window.__giro.casa = { t: n.target, d: n.dist, y: n.yaw, p: n.pitch, jd: A.jd, sp: A.speed }; window.__giro.osserva(); }, DISEGNA); await p.waitForTimeout(400); };
  const duro = async () => { await p.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); for (const k of ['introSeen', 'coach', 'hubSeen']) localStorage.setItem('kosmico.' + k, '1'); } catch (e) { /* niente */ } }).catch(() => {}); await pronta(); };
  const molle = async () => { await p.evaluate(async () => { const A = window.__app, w = (ms) => new Promise((y) => setTimeout(y, ms)); try { A.rigel.stop(); } catch (e) { /* niente */ } for (let n = 0; A.panels.top && n < 14; n++) { A.panels.closeTop(); await w(50); } if (A.intro.active) A.intro.finish('skip'); if (A.tours.active) A.tours.stop(true); for (const f of ['closeSettings', 'closeSearch', 'closeSheet', 'clearSel', 'closePops']) try { A.ui[f] && A.ui[f](); } catch (e) { /* niente */ } const c = window.__giro.casa; if (A.nav.flight) A.nav.cancelFlight(); A.nav.jumpTo(c.t, c.d, c.y, c.p); A.nav.yawV = A.nav.pitchV = 0; A.jd = c.jd; A.speed = c.sp; A.playing = false; }); await p.waitForTimeout(350); };
  const tocca = async (k) => { if (k.startsWith('js:')) { await p.evaluate(k.slice(3)); return true; } let t = null; for (let i = 0; i < 10 && !t; i++) { t = await p.evaluate((k) => window.__giro.trova(k), k); if (!t) await p.waitForTimeout(160); } if (!t) return false; if (t.scelta) return p.evaluate((k) => window.__giro.scegli(k), k); await p.waitForTimeout(120); const q = await p.evaluate((k) => window.__giro.trova(k), k); if (!q) return false; if (PC) await p.mouse.click(q.x, q.y); else await p.touchscreen.tap(q.x, q.y); return true; };
  const fermo = async (max = 2600) => { let a = await stato(); for (let t = 0; t < max || (a.carica === 'true' && t < 30000); t += 220) { await p.waitForTimeout(220); const z = await stato(); if (z.carica !== 'true' && !diversi(a, z, ['posa', 'giorno', 'mut', 'conta', 'memoria']).length) return z; a = z; } return a; };
  // porta alla schermata: prima con le buone, poi ricaricando
  const vai = async (passi, id, sporco) => { for (const modo of sporco ? [duro] : [molle, duro]) { await modo(); let ok = true; for (const k of passi) { if (!(await tocca(k))) { ok = false; break; } await fermo(); } if (!ok) continue; const s = await fermo(900); if (!id || identita(s) === id) return s; } return null; };

  await cx.addInitScript(() => { try { if (!localStorage.getItem('kosmico.introSeen')) for (const k of ['introSeen', 'coach', 'hubSeen']) localStorage.setItem('kosmico.' + k, '1'); } catch (e) { /* niente */ } });
  await pronta(); const CASA = identita(await stato()); const visti = new Set(DA.length ? [CASA] : []), coda = [{ passi: DA, id: null, fondo: 0 }], righe = [], muti = [], persi = [], link = new Set(), RESTA = ['memoria', 'strati', 'radice', 'tavola']; let provati = 0, schermi = 0, sporco = false; const T0 = Date.now();
  while (coda.length && schermi < SCHERMI) {
    const sc = coda.shift(); ora = 'verso ' + JSON.stringify(sc.passi); let s = await vai(sc.passi, sc.id); if (!s) { righe.push(`NON RIPRODOTTA la schermata ${JSON.stringify(sc.passi)}`); continue; }
    const id = identita(s); if (!sc.id) { if (visti.has(id)) continue; visti.add(id); } sc.id = id; schermi++;
    await p.evaluate(() => { window.__giro.ascolta = true; }); await p.waitForTimeout(500); await p.evaluate(() => { window.__giro.ascolta = false; });
    let cand = await p.evaluate(() => window.__giro.candidati()); const tutti = cand.length, gruppi = new Map(); for (const c of cand) (gruppi.get(c.g) || gruppi.set(c.g, []).get(c.g)).push(c);
    cand = cand.filter((c) => { const g = gruppi.get(c.g), i = g.indexOf(c); return g.length <= 8 || i < 2 || i === g.length - 1 || i === (g.length >> 1); });
    for (const c of cand.filter((c) => c.tipo.startsWith('link:'))) link.add(c.tipo.slice(5)); cand = cand.filter((c) => c.tipo === 'tasto' || c.tipo === 'scelta').filter((c) => !SALTA.test(c.k));
    if (sc.fondo === 0 && FETTA[1] > 1) cand = cand.filter((c, i) => i % FETTA[1] === FETTA[0]); cand = cand.slice(0, MAX);
    const qui = [`\n[${sc.fondo}] ${corto(id)}\n    da ${JSON.stringify(sc.passi)} · ${tutti} comandi, ${cand.length} da provare`];
    for (const c of cand) {
      ora = JSON.stringify(sc.passi) + ' → ' + c.k; const n0 = guai.length; s = await vai(sc.passi, sc.id, sporco); sporco = false; if (!s) { persi.push(ora); qui.push('    PERSA la schermata prima di ' + c.k); continue; }
      const a1 = await stato(); await p.waitForTimeout(260); const a = await stato(), balla = diversi(a1, a), seme = await p.evaluate(() => window.__giro.seme); let nav = false; const vivo = async () => { const q = await p.evaluate(() => window.__giro && window.__giro.seme).catch(() => null); if (q !== seme) nav = true; };
      if (!(await tocca(c.k))) { s = await vai(sc.passi, sc.id, true); if (!s || !(await tocca(c.k))) { persi.push(ora); qui.push('    NON TROVATO ' + c.k); continue; } }      // qualcosa era rimasto da un comando di prima (un filtro, una scelta): si riprova a pagina nuova
      provati++; let z = a, d = []; for (const ms of [320, 450, 900]) { await p.waitForTimeout(ms); await vivo(); if (nav) break; z = await stato().catch(() => a); d = diversi(a, z, balla.concat('fuoco')); if (d.length) break; }
      if (nav) { await p.waitForLoadState('load').catch(() => {}); await pronta(); if (TUTTO) qui.push('    ok (ricarica) ' + c.k); continue; }
      if (!d.length && !c.bis) { c.bis = true; cand.splice(cand.indexOf(c) + 1, 0, c); sporco = true; provati--; continue; }
      if (d.some((x) => RESTA.includes(x))) sporco = true;
      if (!d.length) { muti.push(ora); qui.push('    MUTO ' + c.k); } else if (TUTTO) qui.push('    ok ' + c.k + ' · ' + d.join(','));

      const str = await p.evaluate(() => window.__giro.strano()).catch(() => ''); if (str) guaio('testo strano: «' + str + '»'); if (INGLESE) for (const x of await p.evaluate(() => window.__giro.italiano()).catch(() => [])) guaio('in italiano: «' + x + '»');
      for (const g of guai.slice(n0)) qui.push('    GUAIO dopo ' + c.k + ' · ' + g.che);
      if (d.length && sc.fondo < FONDO) { const f = await fermo(1800), nid = identita(f); if (nid !== sc.id && !visti.has(nid)) { visti.add(nid); coda.push({ passi: [...sc.passi, c.k], id: nid, fondo: sc.fondo + 1 }); } }
    }
    righe.push(qui.join('\n')); console.log(qui.join('\n'));
  }
  console.log(`\n${PC ? 'computer 1366×768, mouse' : 'telefono 360×780, tocchi'} · ${schermi} schermate, ${provati} comandi provati in ${Math.round((Date.now() - T0) / 1000)} s · muti ${muti.length} · persi ${persi.length} · guai ${guai.length} · in coda ancora ${coda.length}`);
  if (link.size) console.log('link verso fuori: ' + [...link].join('  '));
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FERMO', String(e && e.message || e).split('\n')[0]); process.exit(2); });
