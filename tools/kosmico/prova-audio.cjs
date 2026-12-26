#!/usr/bin/env node
/* I comandi dell'audio sullo schermo (mixer.js) e il suono che finisce con ciò che l'ha acceso, come li usa un telefono (360×780).
 *  · la musica accesa da un'attività (Contemplazione, laboratorio, Sole nel tempo, un viaggio) si spegne chiudendola; se era già accesa resta accesa
 *  · la linguetta apre il mixer, che rientra da solo, toccando il cielo o con Indietro; interruttori e volumi valgono per la musica e per la voce, ovunque
 *  · con l'app in secondo piano nessuno parla e nessuno va avanti (viaggi, Contemplazione); tornando la voce riprende, la musica torna anche dopo un'assenza brevissima, e un video a metà riprende da dov'era
 *  · se il telefono ferma la voce (una chiamata) l'apertura non resta ferma ad aspettarla; accendere e spegnere la voce a metà tappa non fa saltare tappe
 * Le parti girano insieme: meno di un minuto. Serve Playwright. Non si ascolta niente: si guarda che cosa suona e a che volume.
 * Uso: node tools/kosmico/prova-audio.cjs [cartella di Kosmico]
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let male = 0;
async function parte(b, fai) {
  const righe = [], di = (t) => righe.push('\n' + t), ok = (c, m, nota = '') => { if (!c) male++; righe.push((c ? '  ok  ' : '  NO  ') + m + (c ? '' : '  → ' + (typeof nota === 'string' ? nota : JSON.stringify(nota)))); };
  const cx = await b.newContext({ viewport: { width: 360, height: 780 }, locale: 'it-IT', hasTouch: true, isMobile: true }), p = await cx.newPage(), errori = []; p.on('pageerror', (e) => errori.push(e.message));
  const attesa = (ms) => p.waitForTimeout(ms), stato = () => p.evaluate(() => ({ suona: A.sound.on, voce: A.rigel.cfg.auto, parla: A.rigel.speaking, che: A.rigel._cur && A.rigel._cur.id, fuori: A.mixer.aperto, pila: A.panels.stack.map((x) => x.id).join('>'), vol: +A.sound.S.soundVol, forza: +A.rigel.audio.volume.toFixed(3) }));
  const finche = (f, ms = 6000, x) => p.waitForFunction(f, x, { timeout: ms, polling: 60 }).then(() => true, () => false);
  const cursore = (k, v, fine = true) => p.$eval(`.au-${k} .au-v`, (e, [v, fine]) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); if (fine) e.dispatchEvent(new Event('change', { bubbles: true })); }, [v, fine]);
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/?nointro&nocoach&nosw`); await p.waitForFunction('window.__k && window.__k.ready', null, { timeout: 90000 }); await p.evaluate(() => { window.A = window.__k.app; A.draw = () => {}; });      // si guardano i comandi, non il cielo
    await fai({ p, di, ok, attesa, stato, finche, cursore });
  } catch (e) { ok(false, 'la prova si è fermata', String(e).slice(0, 400)); }
  ok(!errori.length, 'nessun errore', errori.slice(0, 3)); await cx.close(); return righe.join('\n');
}
// l'app in secondo piano, come la vede la pagina: niente fotogrammi, e solo i timer vanno avanti
const SFONDO = () => {
  let v = 'visible'; const raf = window.requestAnimationFrame, fermi = []; Object.defineProperty(document, 'visibilityState', { get: () => v, configurable: true }); Object.defineProperty(document, 'hidden', { get: () => v === 'hidden', configurable: true });
  window.requestAnimationFrame = (f) => (v === 'hidden' ? (fermi.push(f), 0) : raf.call(window, f));
  window.fuori = (x) => { v = x ? 'hidden' : 'visible'; document.dispatchEvent(new Event('visibilitychange')); if (!x) for (const f of fermi.splice(0)) raf.call(window, f); };
  window.pausa = (ms) => new Promise((y) => setTimeout(y, ms)); window.finche = async (f, ms) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await pausa(60); } return false; };
  window.parla = () => A.rigel.speaking && A.rigel._live && A.rigel.audio.currentTime > 0.5;
};
const PARTI = [async ({ p, di, ok }) => {
  di('l’app in secondo piano, in un viaggio'); await p.evaluate(SFONDO);
  const q = await p.evaluate(async () => { const T = A.tours, rg = A.rigel; rg.cfg.auto = true; await rg.cardsReady(); T.start('viaggio'); const via = await finche(() => parla() && !A.nav.flight, 30000), i = T.i; fuori(true); const voce = await finche(() => rg.speaking || !rg.audio.paused, 9000), dopo = T.i; fuori(false); return { via, voce, i, dopo, torna: await finche(parla, 4000), qui: T.i }; });
  ok(q.via && !q.voce && q.dopo === q.i, 'Rigel tace e il viaggio aspetta', q); ok(q.torna && q.qui === q.i, 'tornando ridice la tappa dove si era', q);
  di('la voce accesa e spenta a metà tappa'); const g = await p.evaluate(async () => { const T = A.tours, go = T._go, giri = []; T.stop(true); A.rigel.setAuto(false); T._go = function (i) { giri.push(i); return go.call(this, i); }; T.start('viaggio'); await finche(() => T._giunta, 20000); await pausa(1500); T.voce(true); await pausa(1500); giri.length = 0; T.voce(false); await finche(() => giri.length > 0, 12000); await pausa(5000); const r = [...giri]; T.stop(true); return r; });
  ok(g.length === 1 && g[0] === 1, 'si passa alla tappa dopo una volta sola', g);
}, async ({ p, di, ok }) => {
  di('l’app in secondo piano, nella Contemplazione'); await p.evaluate(SFONDO);
  const q = await p.evaluate(async () => { const C = A.calm, rg = A.rigel; await rg.cardsReady(); Object.assign(C.cfg, { voice: true, music: true }); C._begin(); const via = await finche(parla, 30000), i = C.i; fuori(true); const voce = await finche(() => rg.speaking || !rg.audio.paused, 24000), dopo = C.i, ferma = A.sound.ctx.state; fuori(false); const r = { via, voce, i, dopo, ferma, torna: await finche(parla, 4000), qui: C.i, musica: await finche(() => A.sound.ctx.state === 'running' && A.sound.rig.out.gain.value > 0.1, 3000) }; C.exit(); return r; });
  ok(q.via && !q.voce && q.dopo === q.i && q.ferma === 'suspended', 'Rigel e la musica tacciono, e la tappa aspetta', q); ok(q.torna && q.qui === q.i && q.musica, 'tornando riprendono tutti e due', q);
}, async ({ p, di, ok }) => {
  di('uscire dall’app mentre lo Studio registra'); await p.evaluate(SFONDO); await p.touchscreen.tap(180, 300);
  const q = await p.evaluate(async () => { delete A.draw; A.setQuality('essenziale'); A.R.autoScale = 0.4; A.R.resize(true); const S = A.studio, mossa = [], muovi = S._applyMove; let video = null; S.start({ move: 'orbit' }); await pausa(400); S.st.dur = 4; S.st.mode = 'real'; S.outSize = () => ({ w: 180, h: 320 }); S._download = (b) => { video = b; }; S._applyMove = function (m, f) { mossa.push(f); return muovi.call(this, m, f); };
    const fine = S.video(); await finche(() => mossa.length && mossa.at(-1) > 0.4, 20000); fuori(true); await pausa(3000); fuori(false); await fine; let salto = 0; for (let i = 1; i < mossa.length; i++) salto = Math.max(salto, mossa[i] - mossa[i - 1]); return { byte: video && video.size, salto: +salto.toFixed(2), fine: +(mossa.at(-1) || 0).toFixed(2) }; });
  ok(q.byte > 1000 && q.salto < 0.35 && q.fine >= 1, 'il video riprende da dov’era, senza buchi', q);
}, async ({ p, di, ok }) => {
  di('un’assenza brevissima'); await p.evaluate(SFONDO); await p.touchscreen.tap(180, 300);
  const m = await p.evaluate(async () => { const S = A.sound, o = []; S.enable(true); await finche(() => S.rig.out.gain.value > 0.1, 4000); for (const ms of [40, 200, 380, 420, 600]) { fuori(true); await pausa(ms); fuori(false); o.push([ms, await finche(() => S.ctx.state === 'running' && S.rig.out.gain.value > 0.1, 2500)]); await pausa(500); o[o.length - 1].push(S.ctx.state === 'running' && S.rig.out.gain.value > 0.1); } S.enable(false); return o; });
  ok(m.every((x) => x[1] && x[2]), 'la musica torna sempre', m);
  di('una chiamata durante l’apertura'); const q = await p.evaluate(async () => { const I = A.intro, rg = A.rigel; await rg.cardsReady(); I.start(); const via = await finche(() => parla() && I.ciao, 30000), c = I.ciao, frase = c ? c.i : 9; rg.audio.pause(); const avanti = await finche(() => c && c.i > frase, 14000); fuori(true); await pausa(300); const zitto = !rg.speaking; fuori(false); return { via, avanti, zitto, torna: await finche(parla, 5000), saluto: I.ciao === c }; });
  ok(q.via && q.avanti, 'il saluto va avanti anche se il telefono ferma la voce', q); ok(q.zitto && q.torna && q.saluto, 'e tornando nell’app Rigel riprende', q);
}, async ({ p, di, ok, attesa, stato }) => {
  di('chiudendo, il suono si spegne');
  const indietro = async () => { await p.goBack(); await attesa(350); };
  // [nome, come si apre, come si accende]
  const ATT = [
    ['Contemplazione', async () => { await p.evaluate(() => A.calm.start()); await attesa(300); await p.locator('.calm-go').tap(); await attesa(300); }],
    ['laboratorio delle orbite', async () => { await p.evaluate(() => A.lab.open()); await attesa(350); if (!(await stato()).suona) await p.locator('.lab-top .pill').tap(); await attesa(100); }],
    ['Il Sole nel tempo', async () => { await p.evaluate(() => A.sunlife.open('sun')); await attesa(350); if (!(await stato()).suona) await p.locator('.sl .pill', { hasText: 'Accendi il suono' }).tap(); await attesa(100); }],
    ['Origine', async () => { await p.evaluate(() => A.sunlife.open('origin')); await attesa(350); if (!(await stato()).suona) await p.locator('.sl .pill', { hasText: 'Accendi il suono' }).tap(); await attesa(100); }],
    ['viaggio «Musica delle sfere»', async () => { await p.evaluate(() => A.tours.start('sfere')); await attesa(300); }, () => p.locator('.tour-btns [aria-label="Esci"]').tap()],
  ];
  for (const [nome, apri, chiudi = indietro] of ATT) {
    const prima = (await stato()).suona; await apri(); const dentro = (await stato()).suona; await chiudi(); await attesa(150); const dopo = await stato();
    ok(!prima && dentro && !dopo.suona && dopo.pila === '', `${nome}: la musica comincia lì e finisce lì`, [prima, dentro, dopo]);
  }
  await attesa(1000); ok(await p.evaluate(() => A.sound.ctx.state) === 'suspended', 'e il motore del suono si ferma davvero');
  await p.evaluate(() => A.sound.enable(true)); for (const [nome, apri, chiudi = indietro] of ATT) { await apri(); await chiudi(); await attesa(150); ok((await stato()).suona, `${nome}: se la musica era già accesa, resta accesa`); }
  await p.evaluate(() => A.sound.enable(false)); await p.evaluate(() => A.lab.open()); await attesa(300); await p.locator('.lab-top .pill').tap(); await p.locator('.lab-top .pill').tap(); await indietro(); ok(!(await stato()).suona, 'accesa e spenta a mano: resta spenta');
  di('la voce tace con ciò che leggeva');
  await p.evaluate(async () => { await A.rigel.cardsReady(); A.names.open(); }); await attesa(400); await p.locator('.nm-row').first().tap(); await attesa(250); await p.locator('[data-rg-listen^="nome-"]:not([hidden])').first().tap(); await attesa(400);
  let q = await stato(); ok(q.parla && /^nome-/.test(q.che), 'nell’atlante dei nomi Rigel legge la storia di una stella', q); await indietro(); q = await stato(); ok(!q.parla && q.pila === '', 'e chiudendolo smette', q);
}, async ({ p, di, ok, attesa, stato, finche, cursore }) => {
  di('la linguetta e il mixer'); const vede = () => finche(() => { const b = A.mixer.box.getBoundingClientRect(); return getComputedStyle(A.mixer.box).visibility === 'visible' && b.right <= innerWidth; }, 2500), via = () => finche(() => getComputedStyle(A.mixer.box).visibility === 'hidden', 2500);
  ok(await via(), 'il mixer sta dentro il bordo'); await p.locator('#audio-tab').tap(); const v = await vede(); let s = await stato(); ok(v && s.pila === 'audio', 'un tocco sulla linguetta lo fa uscire', s);
  ok(await p.$eval('#audio-tab', (e) => e.getAttribute('aria-expanded') === 'true' && getComputedStyle(e.querySelector('.eq')).display === 'none'), 'la linguetta diventa la freccetta che lo fa rientrare');
  await p.goBack(); await attesa(400); ok(await via() && (await stato()).pila === '', 'Indietro lo fa rientrare, senza uscire dall’app'); await p.locator('#audio-tab').tap(); await attesa(400); await p.touchscreen.tap(200, 560); await attesa(400); ok(await via(), 'anche toccando il cielo');
  await p.locator('#audio-tab').tap(); await attesa(300); await p.locator('#audio-tab').tap(); await attesa(400); ok(await via(), 'e con un altro tocco sulla linguetta');

  di('la musica'); await p.locator('#audio-tab').tap(); await attesa(400); await p.locator('.au-musica .au-b').tap(); await attesa(700); s = await stato(); ok(s.suona && await p.$eval('.au-musica .au-b', (e) => e.getAttribute('aria-checked')) === 'true', 'l’interruttore la accende', s);
  ok(await p.evaluate(() => A.mixer.note.textContent.startsWith('Musica delle sfere')), 'e sotto si leggono le note che suonano'); await cursore('musica', 0.4); await attesa(400); s = await stato();
  ok(Math.abs(s.vol - 0.4) < 0.01 && await p.evaluate(() => Math.abs(A.sound.rig.out.gain.value - 0.95 * 0.4 ** 1.6) < 0.05), 'il volume cambia davvero', [s, await p.evaluate(() => A.sound.rig.out.gain.value)]);
  await cursore('musica', 0); await attesa(100); s = await stato(); ok(!s.suona && s.vol === 0.4, 'a zero è spenta, e il volume di prima non si perde', s); await p.locator('.au-musica .au-b').tap(); await attesa(100); s = await stato(); ok(s.suona && +(await p.inputValue('.au-musica .au-v')) === 0.4, 'riaccendendo torna a quel volume', s);
  await cursore('musica', 0); await cursore('musica', 0.7); s = await stato(); ok(s.suona && s.vol === 0.7, 'alzando il volume da zero si accende da sola', s);
  await p.goBack(); await attesa(400); const mossa = await p.evaluate(async () => { const v = []; for (let i = 0; i < 30; i++) { v.push([...A.mixer.tab.querySelectorAll('.eq b')].map((b) => b.style.transform).join()); await new Promise((y) => setTimeout(y, 100)); } return new Set(v).size; }); ok(mossa > 8, 'a mixer chiuso le barrette della linguetta si muovono con la musica', mossa); await p.locator('#audio-tab').tap(); await attesa(400);

  di('la voce'); await p.evaluate(() => A.rigel.setAuto(false)); await p.locator('.au-voce .au-b').tap(); await attesa(500); s = await stato(); ok(s.voce && s.parla && s.che === 'demo', 'l’interruttore la accende, e una frase la fa sentire', s);
  ok(await finche(() => !A.rigel.audio.paused && A.rigel.audio.currentTime > 0.05), 'la frase suona'); await cursore('voce', 0.5); s = await stato(); ok(s.forza === +(0.5 ** 1.6).toFixed(3), 'il volume cambia mentre parla', s); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('kosmico.voice')).vol) === 0.5, 'e si ricorda');
  await p.locator('.au-voce .au-b').tap(); await attesa(100); s = await stato(); ok(!s.voce && !s.parla, 'spegnendola tace subito', s); await cursore('voce', 0.8); await attesa(300); s = await stato(); ok(s.voce && s.che === 'demo', 'alzando il volume da zero si accende, e si sente a quel volume', s);
  await p.touchscreen.tap(200, 560); await attesa(200); s = await stato(); ok(!s.fuori && !s.parla && s.voce, 'chiudendo il mixer la frase di prova si ferma, la scelta resta', s);

  di('una scheda letta ad alta voce'); await p.evaluate(async () => { await A.rigel.cardsReady(); const e = A.catalog.get('saturn'); A.ui.select(A.find('saturn'), e); await A.ui.openSheet(); A.ui._setSheet('full'); }); await attesa(500);
  ok(await p.evaluate(() => document.querySelector('#sheet-zitto').hidden), 'finché non legge, il tasto per farla tacere non c’è'); await p.evaluate(() => { A.rigel.readCard(document.querySelector('#sheet-body .card'), 'card'); document.querySelector('#sheet-body').scrollTop = 1500; }); await finche(() => A.rigel.speaking);
  ok(await p.$eval('#sheet-zitto', (e) => { const q = e.getBoundingClientRect(); return !e.hidden && document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2).closest('button') === e; }), 'mentre legge è in alto, anche con la scheda scesa'); await p.locator('#sheet-zitto').tap(); await attesa(100); s = await stato(); ok(!s.parla && s.voce && await p.evaluate(() => document.querySelector('#sheet-zitto').hidden), 'e la ferma, senza toccare la scelta per i viaggi', s);
}, async ({ p, di, ok, attesa, stato, finche, cursore }) => {
  di('in Contemplazione'); await p.evaluate(() => { A.calm.cfg.voice = false; A.calm.start(); }); await attesa(300); await p.locator('.calm-go').tap(); await attesa(300); await p.evaluate(() => { const f = A.nav.flight; if (f) f.duration = 0.2; }); ok(await finche(() => A.calm.arrived), 'la prima tappa');
  await p.locator('.calm-b[data-k="voice"]').tap(); await attesa(500); let s = await stato(); ok(s.parla && s.che === 'calm' && s.fuori && s.pila === 'calm-run>audio', 'accendendo la voce racconta subito la tappa, e compaiono i volumi', s);
  await finche(() => getComputedStyle(A.mixer.box).transform === 'none');      // finché scorre dentro lo schermo, la sua misura cambia
  ok(await p.evaluate(() => { const b = A.mixer.box.getBoundingClientRect(), t = document.querySelector('.calm-top').getBoundingClientRect(); return b.top >= t.bottom && b.right <= innerWidth && b.left >= 0; }), 'il mixer sta sotto i tasti'); await cursore('musica', 0.3); ok((await stato()).vol === 0.3, 'e regola la musica');
  await p.goBack(); await attesa(350); s = await stato(); ok(!s.fuori && await p.evaluate(() => A.calm.on), 'Indietro chiude il mixer, la Contemplazione continua', s); await p.locator('.calm-b[data-k="music"]').tap(); await attesa(200); s = await stato(); ok(!s.suona && s.fuori && await p.evaluate(() => A.calm.cfg.music === false), 'il tasto della musica la spegne, e se lo ricorda', s);
  await p.evaluate(() => A.calm.exit()); await attesa(500); s = await stato(); ok(!s.fuori && !s.suona && !s.parla && s.pila === '' && await p.evaluate(() => !(history.state && history.state.kp)), 'uscendo si chiude tutto, e Indietro non va a vuoto', [s, await p.evaluate(() => history.state)]);
  di('in un viaggio'); await p.evaluate(() => { A.rigel.cfg.auto = false; A.tours.start('dieci' && 'prime'); }); await attesa(400); await p.locator('#audio-tab').tap(); await attesa(300); await p.locator('.au-voce .au-b').tap(); await attesa(500); s = await stato(); ok(s.voce && s.parla && s.che === 'tour' && await p.evaluate(() => !!document.querySelector('.tour-btns .rg-on')), 'la voce accesa dal mixer racconta la tappa, e la barra lo sa', s);
  await p.locator('.tour-btns [title="Voce"]').tap(); await attesa(200); s = await stato(); ok(!s.voce && !s.parla, 'e il tasto nella barra la spegne', s); ok(await p.evaluate(() => A.tours.active && A.tours.auto), 'il viaggio intanto continua');
  await p.evaluate(() => A.tours.stop());
  di('nel laboratorio'); await p.evaluate(() => A.lab.open()); await attesa(400); await p.locator('.kp-h .au-k').tap(); await attesa(400); await p.locator('.au-musica .au-b').tap(); await attesa(200); s = await stato(); ok(s.suona && await p.textContent('.lab-top .pill') === 'Suono acceso', 'il mixer si apre anche lì, e il tasto del laboratorio lo segue', s);
  ok(await p.evaluate(() => A.mixer.note.hidden && document.elementFromPoint(180, A.mixer.box.getBoundingClientRect().top + 30).closest('#audio-box') !== null), 'sopra il pannello, senza le note di un altro pianeta'); await p.goBack(); await attesa(300); await p.goBack(); await attesa(350); s = await stato(); ok(!s.suona && s.pila === '', 'due volte Indietro: chiuso il mixer, chiuso il laboratorio, spenta la musica', s);
}, async ({ p, di, ok, attesa, stato }) => {
  di('rientra da solo'); await p.locator('#audio-tab').tap(); await attesa(6500); ok((await stato()).fuori, 'dopo sei secondi è ancora lì'); await attesa(2200); ok(!(await stato()).fuori, 'dopo otto rientra');
  await p.evaluate(() => A.sound.enable(true)); await attesa(700); const nome = () => p.evaluate(() => !A.sound.lbl.classList.contains('via')); ok(await nome(), 'accendendo la musica il suo nome compare sul cielo'); await attesa(6300); ok(!(await nome()), 'e dopo sei secondi sparisce');
  await p.evaluate(() => A.tours.start('sfere')); await attesa(1200); ok(await nome() && await p.evaluate(() => !A.sound.lbl.classList.contains('breve')), 'nel viaggio «Musica delle sfere» restano anche le note'); await p.evaluate(() => A.tours.stop()); await attesa(500);
  await p.evaluate(() => A.tours.start('grandi')); await attesa(900); ok(!(await nome()), 'negli altri viaggi no: lì c’è la scritta grande'); await p.evaluate(() => { A.tours.stop(); A.sound.enable(false); });
  di('la guida del primo avvio'); const g = await p.evaluate(async () => { const o = []; A.coach.start(true); for (let i = 0; i < 9 && A.coach.i >= 0; i++) { o.push(document.querySelector('.co-card h3').textContent); A.coach.next(); } return o; }); ok(g.includes('Musica e voce'), 'mostra dove sono i comandi dell’audio', g);
}];
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  for (const r of await Promise.all(PARTI.map((f) => parte(b, f)))) console.log(r);
  await b.close(); srv.close(); console.log(male ? `\n${male} cose non vanno` : '\ntutto a posto'); process.exit(male ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
