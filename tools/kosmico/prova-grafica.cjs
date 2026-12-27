// Prova della protezione dalla scheda grafica che si ferma (kosmico/js/scudo.js): fa cadere davvero il processo grafico di Chrome e guarda che cosa fa Kosmico.
// Uso: NODE_PATH=$(npm root -g) node tools/kosmico/prova-grafica.cjs [caso …] [--foto cartella]      casi: apertura, posto, tre, caricando, nascosta, spenta, mano, processore (senza nomi: tutti, tre alla volta); lunga: i due minuti veri di attesa, solo se la si chiede
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const R = path.resolve(__dirname, '../../kosmico'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const arg = process.argv.slice(2), f = arg.indexOf('--foto'), foto = f < 0 ? null : arg.splice(f, 2)[1], CASI = {}, dorme = (ms) => new Promise((r) => setTimeout(r, ms));
let male = 0; const dico = (nome, ok, altro = '') => { if (!ok) male++; console.log(`${ok ? 'ok ' : 'NO '} ${nome}${altro !== '' ? ' · ' + altro : ''}`); };
const STATO = () => { const a = window.__app, s = document.getElementById('msg-sub'), m = document.getElementById('msg'), v = JSON.parse(localStorage.getItem('kosmico.scheda') || '[]');
  return { giro: +sessionStorage.giro, pronta: !!(a && a.ready), messaggio: getComputedStyle(m).visibility === 'visible' ? s.textContent : '', bianco: getComputedStyle(document.getElementById('c')).visibility === 'visible' && !!a && a.R.gl.getContext().isContextLost(), volte: v.length,
    qualita: a && a.R.quality, potenza: a && a.R.gl.getContext().getContextAttributes()?.powerPreference, apertura: !!(a && a.intro && a.intro.active), pietre: !!(a && a.intro && a.intro.alt && (a.intro.alt.pronto || a.intro.alt._giro)), posto: a && a.nav && a.nav.target && a.nav.target.id, parla: !!(a && a.rigel && a.rigel.speaking), musica: !!(a && a.sound && a.sound.on) }; };
async function apri(url, prima) {
  const srv = http.createServer((q, r) => { const p = path.join(R, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise((y) => srv.listen(0, y)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 400 }, locale: 'it-IT' })).newPage(); p.on('pageerror', (e) => dico('nessun errore', false, e.message));
  await p.addInitScript(() => { sessionStorage.giro = (+sessionStorage.giro || 0) + 1; }); if (prima) await p.addInitScript(prima);
  const cdp = await b.newBrowserCDPSession(), pc = await p.context().newCDPSession(p); await p.goto(`http://localhost:${srv.address().port}/${url}`);
  const o = { p, st: () => p.evaluate(STATO).catch(() => ({})), crolla: () => { cdp.send('Browser.crashGpuProcess').catch(() => {}); }, ricarica: () => pc.send('Page.reload'), foto: (n) => foto && p.screenshot({ path: path.join(foto, n + '.png') }),
    finche: async (test, s = 30) => { const t = Date.now(); let x; do { x = await o.st(); if (test(x)) return x; await dorme(150); } while (Date.now() - t < s * 1000); return x; }, chiudi: async () => { await b.close(); srv.close(); } };
  return o;
}
// la prima volta, durante l'apertura
CASI.apertura = async () => {
  const o = await apri('?nocoach=1'); let x = await o.finche((s) => s.apertura && s.pietre, 40); dico('parte l’apertura, con le pietre in cantiere', x.apertura && x.pietre && x.qualita === 'equilibrata' && x.potenza === 'high-performance', `${x.qualita}, ${x.potenza}`);
  await o.p.evaluate(() => { window.__app.sound.enable(true); }); await dorme(1500); for (let k = 0; k < 20 && !(await o.st()).parla; k++) { if (await o.p.isVisible('#is-go')) await o.p.click('#is-go', { timeout: 4000 }).catch(() => {}); await dorme(400); } const prima = await o.st();       // se il browser tarda a dare l'audio, l'apertura aspetta un tocco
  o.crolla(); const t = Date.now(); x = await o.finche((s) => s.messaggio, 6); dico('il bianco è coperto e lo si dice', /si è fermata un attimo/.test(x.messaggio) && !x.bianco, `${Date.now() - t} ms · ${x.messaggio}`); await o.foto('messaggio-1');
  let zitto = true; for (let k = 0; k < 8; k++) { x = await o.st(); if (x.giro === 1 && (x.parla || x.musica)) zitto = false; await dorme(180); } dico('Rigel stava parlando con la musica, e ora tacciono', prima.parla && prima.musica && zitto, `prima: voce ${prima.parla ? 'sì' : 'no'}, musica ${prima.musica ? 'sì' : 'no'}; dopo: ${zitto ? 'silenzio' : 'si sente ancora'}`);
  x = await o.finche((s) => s.giro === 2 && s.apertura && s.pronta && !s.messaggio, 40); dico('riparte da solo, leggero, senza le pietre', x.giro === 2 && x.apertura && x.qualita === 'essenziale' && x.potenza === 'default' && !x.pietre && !x.messaggio, `${((Date.now() - t) / 1000).toFixed(1)} s · ${x.qualita}, ${x.potenza}`); await dorme(2500); await o.foto('ripartito'); await o.chiudi();
};
// in giro per il cielo: la prima volta si torna dov'era, la seconda si riparte da capo
CASI.posto = async () => {
  const o = await apri('?nocoach=1', () => { if (sessionStorage.giro === '1') localStorage.setItem('kosmico.introSeen', '1'); }); await o.finche((s) => s.pronta, 40); await o.p.evaluate(() => { __k.goto('saturn'); }); await dorme(1500); const era = (await o.st()).posto; o.crolla();
  let x = await o.finche((s) => s.giro === 2 && s.pronta && !s.messaggio, 40); dico('dopo il primo blocco si torna dov’era', x.giro === 2 && era === 'saturn' && x.posto === era && x.qualita === 'essenziale', `${era} → ${x.posto}`); await dorme(1500); o.crolla();
  x = await o.finche((s) => s.messaggio, 6); dico('al secondo si dice che si riparte da capo', /di nuovo/.test(x.messaggio), x.messaggio); x = await o.finche((s) => /tiene spenta/.test(s.messaggio), 12); dico('Chrome tiene chiusa la grafica: si aspetta, dicendolo', /tiene spenta/.test(x.messaggio) && !x.bianco, x.messaggio); await o.foto('messaggio-attesa');
  await o.ricarica(); x = await o.finche((s) => s.giro >= 3 && s.pronta, 40); dico('ricaricando si riparte: niente apertura, dal punto di partenza', x.pronta && !x.apertura && x.posto !== era && x.volte === 2 && x.qualita === 'essenziale', `${x.posto}, giro ${x.giro}`); await o.foto('da-capo'); await o.chiudi();
};
// nessuno tocca niente: dopo due blocchi Chrome tiene chiusa la grafica per due minuti, poi Kosmico riparte da solo
CASI.lunga = async () => {
  const o = await apri('?nointro=1&nocoach=1'); await o.finche((s) => s.pronta, 40); o.crolla(); await o.finche((s) => s.giro === 2 && s.pronta && !s.messaggio, 40); await dorme(1500); o.crolla(); const t = Date.now(); let x = await o.finche((s) => /tiene spenta/.test(s.messaggio), 12); dico('si aspetta', /tiene spenta/.test(x.messaggio));
  x = await o.finche((s) => s.giro === 3 && s.pronta && !s.messaggio, 150); dico('poi riparte da solo, senza toccare niente', x.giro === 3 && x.pronta && x.qualita === 'essenziale', `dopo ${Math.round((Date.now() - t) / 1000)} s, giro ${x.giro}`); await o.chiudi();
};
// la terza volta in dieci minuti ci si ferma
CASI.tre = async () => {
  const o = await apri('?nointro=1&nocoach=1', () => { if (sessionStorage.giro === '1') localStorage.setItem('kosmico.scheda', JSON.stringify([Date.now() - 2e5, Date.now() - 1e5])); }); await o.finche((s) => s.pronta, 40); o.crolla();
  const x = await o.finche((s) => /continua a fermarsi/.test(s.messaggio), 8); await dorme(6000); const y = await o.st(); dico('alla terza si ferma, con i consigli, il nome della scheda e «Riprova»', /continua a fermarsi/.test(y.messaggio) && /ANGLE/.test(y.messaggio) && /Riprova$/.test(y.messaggio) && y.giro === 1 && !x.bianco, y.messaggio); await o.foto('messaggio-3'); await o.chiudi();
};
// con la pagina nascosta non è un guasto: si riprende da sola, senza ripartire, e il cielo è quello di prima
CASI.nascosta = async () => {
  const o = await apri('?nointro=1&nocoach=1', () => { window.__via = false; Object.defineProperty(Document.prototype, 'hidden', { get: () => window.__via }); }); await o.finche((s) => s.pronta, 40); await o.p.evaluate(() => { __k.goto('jupiter'); __k.setSpeed(0); }); await dorme(5000);
  const luce = async () => { const b = await o.p.screenshot({ type: 'png' }); return o.p.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 64; c.height = 40; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 64, 40); return [...x.getImageData(0, 0, 64, 40).data]; }, 'data:image/png;base64,' + b.toString('base64')); };
  const a = await luce(); await o.foto('nascosta-prima'); await o.p.evaluate(() => { window.__via = true; }); o.crolla(); await dorme(3000); await o.p.evaluate(() => { window.__via = false; document.dispatchEvent(new Event('visibilitychange')); }); await dorme(7000);
  const x = await o.st(), b = await luce(), d = a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length; await o.foto('nascosta-dopo'); dico('nascosta: nessun messaggio, nessuna ripartenza', x.giro === 1 && !x.messaggio && !x.bianco && x.volte === 0, `giro ${x.giro}`); dico('nascosta: il cielo è quello di prima', d < 3, `differenza media ${d.toFixed(2)} su 255`); await o.chiudi();
};
// la scheda si ferma mentre l'app sta ancora caricando: il messaggio è lo stesso, e si riparte
CASI.caricando = async () => {
  const o = await apri('?nointro=1&nocoach=1'); let x = await o.finche((s) => s.qualita && !s.pronta, 20); await o.p.waitForFunction('window.__app && !window.__app.ready', null, { timeout: 20000 }).catch(() => {}); o.crolla(); const t = Date.now();
  x = await o.finche((s) => /si è fermata un attimo/.test(s.messaggio), 8); const y = x.pronta; x = await o.finche((s) => s.giro === 2 && s.pronta && !s.messaggio, 40); dico('anche mentre carica: lo dice e riparte', !y && x.giro === 2 && x.pronta && x.qualita === 'essenziale', `${((Date.now() - t) / 1000).toFixed(1)} s`); await o.chiudi();
};
// se invece il telefono non la ridà, si riparte da dov'era: non è colpa della scheda, quindi non si conta e la qualità resta quella
CASI.spenta = async () => {
  const o = await apri('?nocoach=1', () => { localStorage.setItem('kosmico.introSeen', '1'); window.__via = false; Object.defineProperty(Document.prototype, 'hidden', { get: () => window.__via }); }); await o.finche((s) => s.pronta, 40); await o.p.evaluate(() => { __k.goto('saturn'); }); await dorme(1500);
  await o.p.evaluate(() => { window.__via = true; window.__app.R.gl.getContext().getExtension('WEBGL_lose_context').loseContext(); }); await dorme(800); await o.p.evaluate(() => { window.__via = false; document.dispatchEvent(new Event('visibilitychange')); });
  let x = await o.finche((s) => s.messaggio, 9); dico('non torna: lo dice', /mentre eri altrove/.test(x.messaggio), x.messaggio); x = await o.finche((s) => s.giro === 2 && s.pronta && !s.messaggio, 40); dico('e riparte da dov’era, con la qualità di prima', x.giro === 2 && x.posto === 'saturn' && x.volte === 0 && x.qualita === 'equilibrata', `${x.posto}, ${x.qualita}`); await o.chiudi();
};
// se ne ricorda la volta dopo, finché non si sceglie a mano la qualità
CASI.mano = async () => {
  const o = await apri('?nointro=1&nocoach=1', () => { if (sessionStorage.giro === '1') localStorage.setItem('kosmico.scheda', JSON.stringify([Date.now() - 3 * 864e5])); }); let x = await o.finche((s) => s.pronta, 40); dico('tre giorni dopo parte ancora leggero', x.qualita === 'essenziale' && x.potenza === 'default');
  const note = await o.p.evaluate(() => { document.getElementById('btn-settings').click(); const n = [...document.querySelectorAll('.set-note')].map((e) => e.textContent).find((s) => /si era fermata/.test(s)); [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Equilibrata').click(); return n; }); dico('nelle Impostazioni è scritto perché', !!note, note);
  x = await o.st(); dico('scelta la qualità a mano, se ne dimentica', x.qualita === 'equilibrata' && x.volte === 0); await o.ricarica(); x = await o.finche((s) => s.giro === 2 && s.pronta, 40); dico('e la volta dopo parte normale', x.qualita === 'equilibrata' && x.potenza === 'high-performance'); await o.chiudi();
};
// se la grafica la fa il processore si parte leggeri da subito
CASI.processore = async () => {
  const o = await apri('?nointro=1&nocoach=1', () => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); }); let x = await o.finche((s) => s.pronta, 40); dico('senza scheda grafica parte leggero', x.qualita === 'essenziale' && x.volte === 0);
  await o.p.evaluate(() => { document.getElementById('btn-settings').click(); [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Equilibrata').click(); }); await o.ricarica(); x = await o.finche((s) => s.giro === 2 && s.pronta, 40); dico('ma se uno sceglie, vale la scelta', x.qualita === 'equilibrata'); await o.chiudi();
};
(async () => {
  if (arg.length === 1) { await CASI[arg[0]](); process.exit(male ? 1 : 0); }
  const coda = arg.length ? [...arg] : Object.keys(CASI).filter((c) => c !== 'lunga'); let no = 0;
  const uno = async () => { while (coda.length) { const c = coda.shift(); await new Promise((y) => { let s = ''; const k = spawn(process.execPath, [__filename, c, ...(foto ? ['--foto', foto] : [])]); for (const w of [k.stdout, k.stderr]) w.on('data', (d) => { s += d; }); k.on('close', (e) => { if (e) no++; console.log(`== ${c}\n${s.trimEnd()}`); y(); }); }); } };
  await Promise.all([uno(), uno(), uno()]); console.log(no ? `NON VA: ${no} casi` : 'TUTTO BENE'); process.exit(no ? 1 : 0);
})();
