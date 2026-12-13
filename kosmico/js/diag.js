// Diagnostica: un pannello per capire come va Kosmico su un telefono vero (fps, grafica, funzioni che il browser offre, errori) e un rapporto da copiare.
// Si apre da «Scopri → Diagnostica», tenendo premuto il logo, oppure con ?diag nell'indirizzo (che mostra anche un contatore di fps sempre acceso).
import { el, clamp, BUILD } from './util.js';
import { ICONS } from './icons.js';
import { getLang } from './i18n.js';
import { pill } from './kit.js';
import { pickRecorderType } from './studioaudio.js';

const T = (it, en) => (getLang() === 'it' ? it : en);
const N = 150;                                   // fotogrammi ricordati
const yes = (b) => (b == null ? '…' : b ? '✓' : '✗');

export class Diag {
  constructor(app) {
    this.app = app; this.dts = new Float32Array(N); this.n = 0; this.errors = []; this.panel = null; this.bench = null;
    app.on('frame', (view, dt) => this._tick(dt));
    window.addEventListener('error', (e) => this._err(e.message + (e.filename ? ` (${String(e.filename).split('/').pop()}:${e.lineno})` : '')));
    window.addEventListener('unhandledrejection', (e) => this._err('promise: ' + ((e.reason && (e.reason.message || e.reason)) || '?')));
    // tenendo premuto il logo si apre la diagnostica (senza aprire le impostazioni)
    const b = document.getElementById('btn-brand');
    if (b) {
      let tm = 0;
      b.addEventListener('pointerdown', () => { clearTimeout(tm); tm = setTimeout(() => { this._lp = true; this.open(); }, 900); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => clearTimeout(tm));
      b.addEventListener('click', (e) => { if (this._lp) { e.stopImmediatePropagation(); e.preventDefault(); this._lp = false; } }, true);
    }
    if (new URLSearchParams(location.search).has('diag')) this.counter(true);
  }
  _err(m) { this.errors.push({ t: Date.now(), m: String(m).slice(0, 220) }); if (this.errors.length > 30) this.errors.shift(); if (this.panel) this._renderErrors(); }
  _tick(dt) {
    this.dts[this.n % N] = dt; this.n++;
    if (this.bench) { this.bench.dts.push(dt); if (performance.now() - this.bench.t0 > this.bench.ms) this._benchEnd(); }
    if (this.box && this.n % 15 === 0) this.box.textContent = Math.round(this.fps()) + ' fps';
  }
  recent() { const m = Math.min(this.n, N), a = []; for (let i = 0; i < m; i++) a.push(this.dts[(this.n - m + i + N * 4) % N]); return a; }
  stats(arr = this.recent()) {
    if (!arr.length) return { fps: 0, avg: 0, worst: 0, low1: 0 };
    const s = arr.slice().sort((a, b) => a - b), avg = arr.reduce((x, y) => x + y, 0) / arr.length, p = s[Math.min(s.length - 1, Math.floor(s.length * 0.95))];
    return { fps: 1 / avg, avg: avg * 1000, worst: p * 1000, low1: 1 / s[s.length - 1] };
  }
  fps() { return this.stats().fps; }
  counter(on) {
    if (on && !this.box) { this.box = el('div', { id: 'fpsbox' }, '…'); document.getElementById('app').append(this.box); }
    else if (!on && this.box) { this.box.remove(); this.box = null; }
  }

  // ------------------------------------------------------------------------------------- che cosa sa fare questo browser
  caps() {
    const w = window, c = document.createElement('canvas'); let gl2 = null, gpu = '', maxTex = 0, floatTex = false;
    try { gl2 = c.getContext('webgl2'); if (gl2) { const x = gl2.getExtension('WEBGL_debug_renderer_info'); gpu = x ? gl2.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl2.getParameter(gl2.RENDERER); maxTex = gl2.getParameter(gl2.MAX_TEXTURE_SIZE); floatTex = !!gl2.getExtension('EXT_color_buffer_float'); } } catch (e) { /* niente */ }
    const r = this.app.R && this.app.R.gl && this.app.R.gl.getContext && this.app.R.gl.getContext();
    if (r && !gpu) { try { const x = r.getExtension('WEBGL_debug_renderer_info'); gpu = x ? r.getParameter(x.UNMASKED_RENDERER_WEBGL) : r.getParameter(r.RENDERER); } catch (e) { /* niente */ } }
    const ac = this.ac || {}, rg = this.app.rigel, vr = rg && rg.supported ? rg.voiceReport('it') : null;
    return {
      gpu, maxTex, floatTex, webgl2: !!gl2,
      list: [
        ['WebGL 2', !!gl2], [T('Voce (sintesi vocale)', 'Voice (speech synthesis)'), 'speechSynthesis' in w && typeof SpeechSynthesisUtterance !== 'undefined'],
        [T('Voci in italiano', 'Italian voices') + (vr ? ` (${vr.n})` : ''), vr ? vr.n > 0 : false], [T('Tra queste, una voce maschile', 'Among them, a male voice'), vr && vr.n ? (vr.hasMale ? true : vr.allFemale ? false : null) : false],
        [T('Voce registrata (Rigel)', 'Recorded voice (Rigel)'), !!(rg && rg.hasRecordings && rg.hasRecordings('it'))],
        [T('Sensori di orientamento', 'Orientation sensors'), 'DeviceOrientationEvent' in w], [T('Schermo sempre acceso', 'Screen wake lock'), !!(navigator.wakeLock)],
        [T('Posizione (GPS)', 'Location (GPS)'), !!navigator.geolocation], [T('Condivisione', 'Share sheet'), !!navigator.share], [T('Appunti', 'Clipboard'), !!(navigator.clipboard && navigator.clipboard.writeText)],
        [T('Audio (Web Audio)', 'Audio (Web Audio)'), !!(w.AudioContext || w.webkitAudioContext)], [T('Registrazione video', 'Video recording'), !!w.MediaRecorder],
        [T('Codifica video (WebCodecs)', 'Video encoding (WebCodecs)'), typeof VideoEncoder !== 'undefined'],
        [T('Audio nel render perfetto: AAC', 'Audio in perfect render: AAC'), ac.aac], [T('Audio nel render perfetto: Opus', 'Audio in perfect render: Opus'), ac.opus],
        [T('Registratore con audio', 'Recorder with audio') + (ac.rec ? ' (' + ac.rec.replace(/^video\//, '') + ')' : ''), ac.rec === undefined ? null : !!ac.rec],
        [T('Funziona offline (service worker)', 'Works offline (service worker)'), 'serviceWorker' in navigator], [T('Installata come app', 'Installed as an app'), !!(matchMedia('(display-mode: standalone)').matches || navigator.standalone)],
      ],
    };
  }
  // i codificatori audio si chiedono al browser (richiede un attimo): si rifà l'elenco appena arrivano le risposte
  async probeAudio() {
    if (this.ac || this._probing) return; this._probing = true;
    const ac = {};
    const one = async (codec) => { try { if (typeof AudioEncoder === 'undefined') return false; const r = await AudioEncoder.isConfigSupported({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 }); return !!(r && r.supported); } catch (e) { return false; } };
    ac.aac = await one('mp4a.40.2'); ac.opus = await one('opus');
    const rt = pickRecorderType(true); ac.rec = rt && rt.audio ? rt.mime : '';
    this.ac = ac; this._probing = false;
    if (this.panel && this.capsBox) this._renderCaps();
  }
  async report() {
    await this.probeAudio();
    const app = this.app, cp = this.caps(), s = this.stats(), R = app.R, q = app.ui && app.ui.s ? app.ui.s.quality : '?', vr = app.rigel && app.rigel.supported ? app.rigel.voiceReport('it') : null;
    let store = ''; try { const e = await navigator.storage.estimate(); store = `${(e.usage / 1048576).toFixed(0)} MB / ${(e.quota / 1048576).toFixed(0)} MB`; } catch (e) { /* niente */ }
    let cache = ''; try { cache = (await caches.keys()).join(', '); } catch (e) { /* niente */ }
    const mem = performance.memory ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB` : 'n/d';
    const L = [`Kosmico · diagnostica · ${new Date().toLocaleString()}`, `Versione del codice: ${BUILD} · service worker: ${'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'attivo (la pagina è sotto il suo controllo)' : 'non attivo'}`, `Pagina: ${location.href.split('#')[0]}`, `Browser: ${navigator.userAgent}`,
      `Schermo: ${innerWidth}×${innerHeight} · DPR ${devicePixelRatio} · canvas ${R && R.cssW ? Math.round(R.cssW * R.pix) + '×' + Math.round(R.cssH * R.pix) : '?'} · pixel ratio usato ${R ? R.pix : '?'}`,
      `Qualità: ${q} · ${s.fps.toFixed(1)} fps (medio ${s.avg.toFixed(1)} ms, 95° percentile ${s.worst.toFixed(1)} ms)`, `GPU: ${cp.gpu || 'n/d'} · texture max ${cp.maxTex} · float ${cp.floatTex ? 'sì' : 'no'}`,
      `Memoria JS: ${mem} · Archivio: ${store || 'n/d'} · Cache: ${cache || 'n/d'}`, `Rete: ${navigator.onLine ? 'online' : 'offline'}`,
      ...cp.list.map(([n, ok]) => `${yes(ok)} ${n}`), ...(vr ? [`Voci per l’italiano (${vr.n}; m = uomo, f = donna, ? = non lo dice):`, ...vr.lines.map((l) => '  ' + l), `Voce in uso: ${vr.chosen || 'nessuna'}`] : []), ...(app.rigel && app.rigel.recReport ? ['Voce registrata: ' + app.rigel.recReport('it').line] : []), `Errori (${this.errors.length}):`, ...this.errors.map((e) => `  ${new Date(e.t).toLocaleTimeString()} ${e.m}`)];
    return L.join('\n');
  }

  // ------------------------------------------------------------------------------------- prova di velocità
  runBench(ms = 6000) {
    if (this.bench) return;
    this.bench = { t0: performance.now(), ms, dts: [] };
    this.app.panels.toast(T('Prova di velocità: muovi la vista per 6 secondi.', 'Speed test: move the view for 6 seconds.'), 3000);
    if (this.panel) this._renderTop();
  }
  _benchEnd() {
    const b = this.bench; this.bench = null;
    this.result = { ...this.stats(b.dts), n: b.dts.length };
    if (this.panel) this._renderTop();
  }

  // ------------------------------------------------------------------------------------- pannello
  open() {
    const app = this.app, it = getLang() === 'it';
    this.panel = app.panels.open({
      id: 'diag', title: T('Diagnostica', 'Diagnostics'), sub: T('Come sta andando Kosmico su questo telefono', 'How Kosmico is doing on this phone'), icon: 'pulse', hue: 150, cls: 'dg',
      onClose: () => { clearInterval(this._iv); this.panel = null; },
      build: (box, p) => {
        this.top = el('div', { class: 'dg-top' }); this.spark = el('canvas', { class: 'dg-spark', width: 600, height: 120 });
        this.capsBox = el('div', { class: 'dg-caps' }); this.errBox = el('div', { class: 'dg-errs' });
        box.append(this.top, this.spark);
        box.append(el('div', { class: 'kp-row' },
          pill(T('Misura 6 secondi', 'Measure 6 seconds'), 'play', () => this.runBench(), 'primary'),
          pill(T('Copia il rapporto', 'Copy report'), 'copy', async () => { const t = await this.report(); try { await navigator.clipboard.writeText(t); app.panels.toast(T('Rapporto copiato', 'Report copied')); } catch (e) { this._show(t); } }),
          pill(this.box ? T('Nascondi contatore', 'Hide counter') : T('Contatore fps', 'FPS counter'), 'pulse', (ev) => { this.counter(!this.box); ev.currentTarget.lastChild.textContent = this.box ? T('Nascondi contatore', 'Hide counter') : T('Contatore fps', 'FPS counter'); })));
        box.append(el('h3', {}, T('Cosa offre questo browser', 'What this browser offers')), this.capsBox, el('h3', {}, T('Errori', 'Errors')), this.errBox);
        box.append(el('p', { class: 'kp-note' }, it ? 'Niente di questo esce dal telefono: il rapporto si copia solo se lo chiedi tu.' : 'None of this leaves your phone: the report is only copied if you ask.'));
        this._renderTop(); this._renderCaps(); this._renderErrors(); this.probeAudio();
        this._iv = setInterval(() => this._renderTop(true), 500);
      },
    });
  }
  _show(text) { const ta = el('textarea', { class: 'kp-input', rows: 10, readonly: '' }, text); this.capsBox.before(ta); ta.focus(); ta.select(); }
  _renderTop(light) {
    if (!this.top) return;
    const s = this.stats(), it = getLang() === 'it', app = this.app, q = app.ui && app.ui.s ? app.ui.s.quality : '?';
    const tone = s.fps >= 50 ? 'ok' : s.fps >= 28 ? 'mid' : 'no';
    if (!light || !this._big) {
      this.top.innerHTML = '';
      this._big = el('b', { class: 'dg-fps ' + tone }, s.fps.toFixed(0)); this._sub = el('span', {});
      this.top.append(el('div', { class: 'dg-g' }, this._big, el('i', {}, 'fps')), el('div', { class: 'dg-t' }, this._sub, el('div', { class: 'dg-res' })));
      this._res = this.top.querySelector('.dg-res');
    }
    this._big.textContent = s.fps.toFixed(0); this._big.className = 'dg-fps ' + tone;
    this._sub.textContent = it ? `Qualità «${q}» · fotogramma medio ${s.avg.toFixed(1)} ms · il 5% peggiore ${s.worst.toFixed(1)} ms` : `Quality “${q}” · average frame ${s.avg.toFixed(1)} ms · worst 5% ${s.worst.toFixed(1)} ms`;
    this._res.innerHTML = '';
    if (this.bench) this._res.append(el('p', { class: 'dg-msg' }, it ? `Sto misurando… ${Math.max(0, Math.ceil((this.bench.ms - (performance.now() - this.bench.t0)) / 1000))} s` : `Measuring… ${Math.max(0, Math.ceil((this.bench.ms - (performance.now() - this.bench.t0)) / 1000))} s`));
    else if (this.result) {
      const r = this.result, lo = r.fps < 26 && q !== 'essenziale', hi = r.fps > 55 && q !== 'ultra' && q !== 'cinema';
      this._res.append(el('p', { class: 'dg-msg' }, it ? `Prova: ${r.fps.toFixed(0)} fps in media su ${r.n} fotogrammi (minimo ${r.low1.toFixed(0)}).` : `Test: ${r.fps.toFixed(0)} fps average over ${r.n} frames (low ${r.low1.toFixed(0)}).`));
      if (lo) this._res.append(pill(T('Passa a «Essenziale»', 'Switch to “Essential”'), 'cube', () => { app.ui.s.quality = 'essenziale'; app.setQuality('essenziale'); app.ui._save(); this._renderTop(); }, 'primary'));
      if (hi) this._res.append(el('p', { class: 'dg-msg' }, it ? 'Va benissimo: se vuoi più bellezza, prova la qualità «Cinema» nelle Impostazioni.' : 'It runs very well: for more beauty try “Cinema” in Settings.'));
    }
    this._spark();
  }
  _spark() {
    const c = this.spark; if (!c) return; const x = c.getContext('2d'), W = c.width, H = c.height, a = this.recent();
    x.clearRect(0, 0, W, H);
    const top = 50;                                                    // ms in cima al grafico
    x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; x.fillStyle = 'rgba(255,255,255,.4)'; x.font = '18px sans-serif';
    for (const ms of [16.7, 33.3]) { const y = H - (ms / top) * H; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); x.fillText(ms < 20 ? '60' : '30', 4, y - 4); }
    if (!a.length) return;
    x.beginPath();
    a.forEach((d, i) => { const px = (i / (N - 1)) * W, py = H - clamp((d * 1000) / top, 0, 1) * H; i ? x.lineTo(px, py) : x.moveTo(px, py); });
    x.strokeStyle = '#7fb5ff'; x.lineWidth = 2.4; x.lineJoin = 'round'; x.stroke();
  }
  _renderCaps() {
    const cp = this.caps(); this.capsBox.innerHTML = '';
    this.capsBox.append(el('p', { class: 'dg-gpu' }, el('b', {}, 'GPU'), ' ' + (cp.gpu || 'n/d')));
    for (const [n, ok] of cp.list) this.capsBox.append(el('span', { class: 'dg-c ' + (ok ? 'y' : 'n') }, el('i', {}, yes(ok)), n));
  }
  _renderErrors() {
    if (!this.errBox) return; this.errBox.innerHTML = '';
    if (!this.errors.length) { this.errBox.append(el('p', { class: 'kp-note' }, T('Nessun errore da quando hai aperto la pagina.', 'No errors since you opened the page.'))); return; }
    for (const e of this.errors.slice().reverse()) this.errBox.append(el('p', { class: 'dg-e' }, el('time', {}, new Date(e.t).toLocaleTimeString()), ' ' + e.m));
  }
}
