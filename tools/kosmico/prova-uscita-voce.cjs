#!/usr/bin/env node
/* La voce di Rigel deve uscire dall'app com'è nel file: si apre Kosmico in Chrome, si registra il suono della scheda (dopo il mixer audio del browser) e si guarda se ci sono gli acuti.
 * Serve perché un MP3 perfetto può uscire «come da una telefonata»: su Android Chrome apre l'uscita audio con la frequenza del primo suono e ci fa passare anche i successivi
 * finché quel lettore resta aperto. Fino alla versione 23 il primo suono era un silenzio a 8.000 campioni al secondo, e l'inizio dell'apertura perdeva tutto sopra i 4.000 Hz.
 * Senza uscita audio (--disable-audio-output) Chrome segue la stessa regola di Android anche su un computer; la prima prova lo verifica: lì la voce DEVE risultare ovattata.
 * Si prova l'apertura, e Monte d'Accoddi com'era aperto da un link. Un minuto e mezzo. Serve Playwright con Chromium completo.
 * Uso: node tools/kosmico/prova-uscita-voce.cjs [cartella di Kosmico]      esce con 1 se una frase è ovattata
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../kosmico')), SR = 48000, FRASI = 3;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const PAGINE = { '/_registratore': '<title>Registratore</title><button id="b">registra</button>', '/_banco': '<title>Kosmico, banco</title>' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (PAGINE[p]) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGINE[p]); } if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

// quanta voce c'è sopra i 4.200 Hz rispetto al corpo della voce (300–3.000 Hz), in decibel: una registrazione piena sta attorno a −10, una telefonata sotto −60
function acuti(x) {
  const N = 2048, re = new Float64Array(N), im = new Float64Array(N); let basso = 1e-20, alto = 1e-20;
  for (let o = 0; o + N <= x.length; o += N) {
    let e = 0; for (let i = 0; i < N; i++) { re[i] = x[o + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1))); im[i] = 0; e += x[o + i] ** 2; } if (Math.sqrt(e / N) < 0.003) continue;
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
    for (let L = 2; L <= N; L <<= 1) for (let i = 0; i < N; i += L) for (let k = 0; k < L / 2; k++) { const w = -2 * Math.PI * k / L, c = Math.cos(w), s = Math.sin(w), a = i + k, b = a + L / 2, u = re[b] * c - im[b] * s, v = re[b] * s + im[b] * c; re[b] = re[a] - u; im[b] = im[a] - v; re[a] += u; im[a] += v; }
    for (let i = 1; i < N / 2; i++) { const f = i * SR / N, p = re[i] ** 2 + im[i] ** 2; if (f > 300 && f < 3000) basso += p; else if (f > 4200 && f < 10000) alto += p; }
  }
  return 10 * Math.log10(alto / basso);
}
async function scena({ libero, vai }) {
  const b = await chromium.launch({ channel: 'chromium', ignoreDefaultArgs: ['--mute-audio'], args: ['--disable-audio-output', '--auto-select-tab-capture-source-by-title=Kosmico', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const U = `http://127.0.0.1:${srv.address().port}`, c = await b.newContext({ viewport: { width: 300, height: 600 }, locale: 'it-IT' }), app = await c.newPage(), reg = await c.newPage(), pcm = [], errori = [];
    app.on('pageerror', (e) => errori.push(e.message));
    // ogni voce annota quando parte. Con `libero` falso l'audio col volume non parte finché non si tocca lo schermo, come nel browser del telefono (per Playwright ogni domanda alla pagina vale un tocco: il blocco vero non scatterebbe mai)
    await app.addInitScript((libero) => { window.__voci = []; let tocco = libero; addEventListener('pointerdown', () => { tocco = true; }, true); const P = HTMLMediaElement.prototype, play = P.play; P.play = function () { if (!tocco && !this.muted) return Promise.reject(new DOMException('serve un tocco', 'NotAllowedError')); if (!this.__v) { this.__v = 1; this.addEventListener('playing', () => { if (this.duration > 1) window.__voci.push([Date.now(), this.duration]); }); } return play.call(this); }; }, libero);
    await app.goto(U + '/_banco'); await reg.goto(U + '/_registratore'); await reg.exposeFunction('dati', (s) => pcm.push(Buffer.from(s, 'base64')));
    await reg.evaluate((SR) => { document.getElementById('b').onclick = async () => { try {
      const st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), ac = new AudioContext({ sampleRate: SR });
      await ac.audioWorklet.addModule(URL.createObjectURL(new Blob(['registerProcessor("r", class extends AudioWorkletProcessor { process(i) { if (i[0][0]) this.port.postMessage(i[0][0].slice()); return true; } })'], { type: 'text/javascript' })));
      const n = new AudioWorkletNode(ac, 'r'); let q = [], tot = 0;
      n.port.onmessage = (e) => { window.t0 = window.t0 || Date.now(); q.push(e.data); tot += e.data.length; if (tot < SR / 4) return; const u = new Uint8Array(tot * 4), f = new Float32Array(u.buffer); let o = 0, s = ''; for (const x of q) { f.set(x, o); o += x.length; } q = []; tot = 0; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); window.dati(btoa(s)); };
      ac.createMediaStreamSource(new MediaStream(st.getAudioTracks())).connect(n); n.connect(ac.destination);
    } catch (e) { window.no = String(e); } }; }, SR);
    await reg.bringToFront(); await reg.click('#b'); await reg.waitForFunction('window.t0 || window.no', null, { timeout: 15000 }); const no = await reg.evaluate('window.no'); if (no) throw new Error('la registrazione della scheda non parte: ' + no);
    await app.bringToFront(); const n = await vai(app, U);
    if (libero) app.waitForSelector('#is-go', { state: 'visible', timeout: 70000 }).then(() => app.click('#is-go')).catch(() => { /* di solito non serve: il cancelletto compare solo se il computer è così carico che il silenzio di prova non parte in un secondo e mezzo */ });
    await app.waitForFunction((n) => window.__voci.length >= n && Date.now() > window.__voci[n - 1][0] + window.__voci[n - 1][1] * 1000 + 900, n, { timeout: 75000, polling: 200 });
    const t0 = await reg.evaluate('window.t0'), v = (await app.evaluate('window.__voci')).slice(0, n), tutto = Buffer.concat(pcm), x = new Float32Array(tutto.buffer.slice(tutto.byteOffset, tutto.byteOffset + (tutto.length >> 2) * 4));
    return { errori, db: v.map(([t, d]) => acuti(x.subarray(Math.max(0, Math.round(((t - t0) / 1000 + 0.15) * SR)), Math.round(((t - t0) / 1000 + d - 0.15) * SR)))) };
  } finally { await b.close(); }
}
(async () => {
  await new Promise((y) => srv.listen(0, '127.0.0.1', y)); let male = 0;
  const { silenzio, chiave, speakable, clipPath } = await import(path.join(ROOT, 'js/voci.js')), { saluto } = await import(path.join(ROOT, 'js/introtesti.js')), { parts } = await import(path.join(ROOT, 'js/voci.js'));
  const s0 = saluto('it'), prima = '/' + clipPath(chiave(speakable((Array.isArray(s0) ? s0 : parts(s0))[0], 'it')));
  const banco = (hz) => async (p) => { await p.evaluate(async ([hz, url]) => { const n = Math.round(hz / 50), d = new Uint8Array(44 + 2 * n), w = new DataView(d.buffer), s = (o, t) => [...t].forEach((c, i) => { d[o + i] = c.charCodeAt(0); }); s(0, 'RIFF'); w.setUint32(4, 36 + 2 * n, true); s(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, hz, true); w.setUint32(28, 2 * hz, true); w.setUint16(32, 2, true); w.setUint16(34, 16, true); s(36, 'data'); w.setUint32(40, 2 * n, true); window.p = new Audio('data:audio/wav;base64,' + btoa(String.fromCharCode(...d))); await window.p.play(); window.p.pause(); window.v = new Audio(url); await window.v.play(); }, [hz, prima]); return 1; };
  const prove = [
    ['controllo: dopo un silenzio a 8.000 la voce è ovattata', { libero: true, vai: banco(8000) }, (d) => d.every((x) => x < -35)],
    ['apertura, app installata: la voce parte da sola', { libero: true, vai: async (p, U) => { await p.goto(U + '/?nocoach&nosw'); return FRASI; } }, (d) => d.every((x) => x > -25)],
    ['apertura, nel browser: «Tocca per cominciare»', { libero: false, vai: async (p, U) => { await p.goto(U + '/?nocoach&nosw'); await p.waitForSelector('#is-go', { state: 'visible', timeout: 60000 }); await p.click('#is-go'); return FRASI; } }, (d) => d.every((x) => x > -25)],
    ['Monte d’Accoddi com’era, da un link: parla al primo tocco', { libero: false, vai: async (p, U) => { await p.goto(U + '/?nointro&nocoach&nosw#altare=grande'); await p.waitForFunction(() => { const a = window.__app && window.__app.altare; return a && a.pronto && a._resta; }, null, { timeout: 60000 }); await p.mouse.click(150, 260); return 1; } }, (d) => d.every((x) => x > -25)],
  ], coda = prove.slice();
  const una = async ([nome, sc, bene]) => { let r; try { r = await scena(sc); } catch (e) { male++; console.log('FAIL ' + nome + '  ' + String(e).split('\n')[0]); return; }
    const ok = bene(r.db) && !r.errori.length; if (!ok) male++; console.log((ok ? 'ok   ' : 'FAIL ') + nome + '  acuti (dB): ' + r.db.map((x) => x.toFixed(1)).join('  ') + (r.errori.length ? '  errori: ' + r.errori.slice(0, 2).join(' | ') : '')); };
  await Promise.all([0, 1, 2].map(async () => { while (coda.length) await una(coda.shift()); }));       // tre browser alla volta
  if (typeof silenzio === 'function') { const hz = Buffer.from(silenzio().split(',')[1], 'base64').readUInt32LE(24), ok = hz >= 44100; if (!ok) male++; console.log((ok ? 'ok   ' : 'FAIL ') + 'il silenzio di sblocco non è più basso della voce  ' + hz + ' Hz'); }
  console.log(male ? `\n${male} PROVE FALLITE` : '\nla voce esce com’è nel file'); srv.close(); process.exit(male ? 1 : 0);
})();
