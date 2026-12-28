// Monte d'Accoddi com'era: l'altare in tre epoche, con il Sole, le ombre, l'orizzonte e le stelle di allora. Un dito ci gira attorno, si sale la rampa a piedi, si guarda dentro.
// Arrivati a un punto di vista, Rigel legge ciò che c'è scritto.
// La scena sta in accoddiscena.js (le pietre in accoddimodello.js), testi e punti di vista in accoddidati.js: si caricano solo quando servono. `monta` serve anche all'apertura (intro.js).
import * as THREE from 'three';
import { el, clamp, lerp, smoothstep, DEG, TAU, starTint } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { awake, pill } from './kit.js';
import { bvToTemp } from './stars.js';
import { blocchi } from './voci.js';
import { galToEqVec } from './astro.js';

const S = (it, en) => ({ it, en }), T = (it, en) => (getLang() === 'it' ? it : en), KEY = 'kosmico.altare';
const attesa = () => new Promise((y) => requestAnimationFrame(() => y())), dolce = (t) => t * t * t * (t * (6 * t - 15) + 10), giro = (a) => (((a + Math.PI) % TAU) + TAU) % TAU - Math.PI;
const CENTRO = [0, -10], svg = (n, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) e.setAttribute(k, a[k]); return e; };
const orario = (o) => { const m = Math.round(((o % 24) + 24) % 24 * 60) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const anni = (a) => (a < 0 ? T(`${-a} a.C.`, `${-a} BC`) : T(`${a} d.C.`, `AD ${a}`));

export class Accoddi {
  constructor(app) {
    this.app = app; this.attivo = this.pronto = false; this.epoca = 'grande'; this.m = null; this.solo = false; this.nomi = false; this.corre = false; this.fretta = 13; this.quieto = 0; this.fatti = 0; this.cen = [0, 0]; this.tan = 0.7;
    this.v = { tipo: 'gira', g: [0, 4, -4], yaw: 0, pit: 0.1, r: 80, p: [0, 2, 60], a: 0, b: 0, z: 1, vy: 0, vp: 0, s: 0, t: 0 };
    this.lento = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches; let c = {}; try { c = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { /* niente */ } this.cfg = c;
    onLang(() => { if (this.attivo && this.pronto) this._testi(true); }); app.R.canvas.addEventListener('webglcontextrestored', () => this._rinasce()); window.addEventListener('hashchange', () => { const l = this.dalLink(location.hash); if (l) { app.share._clearHash(); this.apri(l); } });
  }
  // «#altare» o «#altare=grande.croce»: il link che porta un amico davanti all'altare, a quell'ora e da quel punto
  dalLink(h) { const m = /^#?altare(?:=([a-z]+)(?:\.([a-z]+))?)?$/.exec(h || ''); return m && [m[1] || 'grande', m[2]]; }
  link() { return this.app.share.appLink() + '#altare' + (this.epoca === 'grande' && this.m.id === 'arrivo' ? '' : `=${this.epoca}.${this.m.id}`); }
  async manda() {
    const url = this.link(); if (navigator.share) { try { await navigator.share({ title: 'Kosmico', text: T('Monte d’Accoddi com’era: guardalo in 3D, su Kosmico', 'Monte d’Accoddi as it was: see it in 3D, on Kosmico'), url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); this.app.panels.toast(T('Link copiato', 'Link copied')); } catch (e) { this.app.panels.toast(url, 8000); }
  }
  _salva() { try { localStorage.setItem(KEY, JSON.stringify(this.cfg)); } catch (e) { /* niente */ } }

  // ------------------------------------------------------------------------------------- il cantiere: moduli, carte del terreno, scena, pietre. Una cosa per volta, a pezzetti di `fretta` millesimi
  _moduli() { return this._M ||= Promise.all([import('./accoddiscena.js'), import('./accoddidati.js'), import('./lente.js')]).then(([a, b, c]) => { this.sc = a; this.da = b; this.nubi = c.nuvole; }).catch((e) => { this._M = null; throw e; }); }
  _carte() {
    const ok = (r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); };
    return this._C ||= Promise.all([new THREE.TextureLoader().loadAsync('./assets/accoddi/orizzonte.png'), fetch('./assets/accoddi/rilievo.bin').then(ok)]).then(([o, b]) => { const d = new DataView(b); return [o, Float32Array.from({ length: b.byteLength / 2 }, (_, i) => d.getInt16(i * 2, true) / 10)]; }).catch((e) => { this._C = null; throw e; });
  }
  async _fai(g, s = null) { for (;;) { if (s && s.via) return null; const t = performance.now(); let r; do { r = g.next(); this.fatti++; } while (!r.done && performance.now() - t < this.fretta); if (r.done) return r.value; await attesa(); } }
  _coda(f) { const p = (this._fila || Promise.resolve()).then(f); this._fila = p.catch(() => {}); return p; }
  // se nel frattempo è cambiata la qualità dell'immagine, si ricomincia con quella nuova
  giusta() { if (this.s && !this.attivo && !this._sotto && this.s.q !== this.app.R.quality) this._butta(); }
  scena() {
    if (this._S) return this._S; const io = this._io = { via: false };          // `via`: buttata, anche se stava ancora nascendo
    return (this._S = this._coda(async () => {
      await this._moduli(); const [orizzonte, rilievo] = await this._carte(), s = new this.sc.Altare(this.app.R.quality); s.gal = [galToEqVec(0, 0), galToEqVec(90, 0), galToEqVec(0, 90)];
      await this._fai(s.prepara({ stelle: this.app.stars.data.f, orizzonte, rilievo, nubi: this.nubi(), tinta: (bv) => starTint(bvToTemp(bv)) }), io); await this._fai(s.invia(this.app.R.gl), io); if (io.via) { s.via = true; s.libera(); return s; } return (this.s = s);
    }).catch((e) => { if (this._io === io) this._S = null; throw e; }));
  }
  pietre(id) { const P = (this._P ||= {}); return P[id] ||= this.scena().then((s) => this._coda(async () => { if (s.via) return; await this._fai(s.costruisci(id), s); if (!s.via) await this._fai(s.invia(this.app.R.gl), s); })).catch((e) => { P[id] = null; throw e; }); }
  _butta() { if (this._io) this._io.via = true; if (this.s) { this.s.via = true; this.s.libera(); } this.s = this._S = this._io = null; this._P = {}; }
  // Android, quando l'app resta in fondo, può riprendersi la memoria grafica. Al ritorno le altre immagini si rimandano da sole; delle pietre invece non si tiene la copia (_geo in accoddiscena.js):
  // l'altare si costruisce di nuovo, e si torna dov'eravamo, alla stessa ora. Nell'apertura torna la carta con la pianta, finché le pietre non sono pronte: il racconto non aspetta
  _rinasce() {
    if (!this._S) return; const ap = this.app.intro && this.app.intro.active ? this.app.intro.alt : null, s = this.s, torna = this.pronto && s ? { ora: s.ora, st: s.stagione } : null, dove = this.pronto ? [this.epoca, this.m.id] : this._dove;
    const serve = ap && !ap.finito && !this.attivo; this.pronto = false; if (ap && ap.su) ap.smonta(); this.smonta(); this._butta(); if (serve) ap.prepara(); if (this.attivo && !this._esce) this._entra(...dove, null, torna);
  }
  // i programmi della scheda grafica si preparano prima di far vedere qualcosa
  async compila() { const R = this.app.R, s = this.s, b = R.gl.getRenderTarget(); try { R.gl.setRenderTarget(R.composer.readBuffer); const p = [s.A, s.B].map((x) => R.gl.compileAsync(x, s.cam)); R.gl.setRenderTarget(s.rt); p.push(R.gl.compileAsync(s.O, s.oc)); R.gl.setRenderTarget(b); await Promise.race([Promise.all(p), new Promise((y) => setTimeout(y, 4000))]); } catch (e) { R.gl.setRenderTarget(b); } }
  // la scena prende (o restituisce) lo schermo; i bordi delle pietre si levigano con quattro campioni per punto
  monta() { const R = this.app.R, s = this.s, m = R.main, t = R.composer.readBuffer; this._sotto = { A: m.sceneA, B: m.sceneB, prima: m.prima, cam: m.camera, back: m.back.clone(), t }; m.sceneA = s.A; m.sceneB = s.B; m.camera = s.cam; m.prima = (gl) => s.ombre(gl); R.setBackdrop(0, 0, 0); R.out.needsSwap = false; t.samples = 4; t.dispose(); }
  smonta() { const R = this.app.R, m = R.main, q = this._sotto; if (!q) return; this._sotto = null; m.sceneA = q.A; m.sceneB = q.B; m.camera = q.cam; m.prima = q.prima; m.back.copy(q.back); q.t.samples = 0; q.t.dispose(); R.out.needsSwap = true; if (R.autoScale !== 1) { R.autoScale = 1; R.resize(true); } }

  // ------------------------------------------------------------------------------------- entrare e uscire
  // (da: il punto di vista da cui si arriva quando la scena è già sullo schermo, nell'apertura: si continua da lì, senza ricominciare)
  async apri(dove = null, da = null) {
    const app = this.app, R = app.R, [ep, mo] = dove || ['grande']; if (this.attivo) { if (this.pronto) this.vaiA(ep, mo); return; }
    if (app.paused) { if (da) this.smonta(); app.panels.toast(T('Chiudi prima ciò che è aperto.', 'Close what is open first.')); return; }
    if (app.studio) app.studio.lascia(); if (app.inizio && app.inizio.attivo) app.inizio.chiudi(); if (app.tours && app.tours.active) app.tours.stop(true); if (app.sky && app.sky.active) app.sky.exit(true); app.ui.closeSheet(); app.ui.clearSel(); if (app.rigel) { app.rigel.hideBubble && app.rigel.hideBubble(); app.rigel.stop(); }
    if (!this.root) this._build(); this.b.esci.setAttribute('aria-label', T('Chiudi', 'Close')); this.giusta(); clearTimeout(this._via); this.attivo = true; this._suono = app.sound.prestito(); app.sound.setQuiet(true); document.body.classList.add('altare-on'); this.root.hidden = false; void this.root.offsetWidth; awake.hold('altare'); app.panels.push('altare', () => this.chiudi()); app.emit('audio');
    return this._entra(ep, mo, da);
  }
  // torna: si rientra dove si era (stessa ora, l'altare già in piedi) dopo che la grafica si era persa
  async _entra(ep, mo, da = null, torna = null) {
    const app = this.app, giro = this._giro = {}; this._dove = [ep, mo]; this.pronto = false; this.d.tit.textContent = 'Monte d’Accoddi'; this.d.sub.textContent = ''; this.root.className = (da ? 'on' : 'on carica') + (this.solo && torna ? ' solo' : ''); this.fretta = 14; this._posa0();
    try { await this._moduli(); const E = this.da.EPOCHE.some((e) => e.id === ep) ? ep : 'grande', f0 = this.fatti; this._conta = () => (this.fatti - f0) / 640; await this.pietre(E); if (this._giro !== giro) return; await this.compila(); if (this._giro !== giro) return; this.epoca = E; }
    catch (e) { if (this._giro === giro) { console.warn('altare', e); app.panels.toast(T('La prima volta questa parte va scaricata: serve la rete.', 'The first time, this part must be downloaded: you need a connection.'), 4200); this.chiudi(); } return; }
    const s = this.s, M = this.da.MOMENTI[this.epoca], m = M.find((q) => q.id === mo) || M[0], arrivo = m === M[0] && !torna; if (!this._sotto) this.monta(); s.dentro = 0; s.vuole = false; s.fuoco = 1; s.u.uScia.value = 0; s.epoca(this.da.EPOCHE.find((e) => e.id === this.epoca).anno); if (da) s.cambia = s.stati[this.epoca].cresci < 1; else { s.luce(m.ora, m.st); s.mostra(this.epoca, true); }
    this.pronto = true; this.volo = null; this.tm = null; this.annoV = null; this.corre = false; if (!torna) this.solo = false; this._chips(); this._misura(true); this._prova0 = 0; this._prima = null; if (da) { this.cen = da.cen; this.tanK = da.tanK; this.qui = da; } this.vai(m.id, { subito: !da, muto: !!torna }); if (da) this._sfumatura(); if (torna && m.tipo !== 'sali') { this._ora(torna.ora, torna.st); this._sfumatura(); }
    if (arrivo && !this.lento && !da) { s.stati[this.epoca].cresci = 0; s.cambia = true; s._scrivi(); const v = this.v; this.volo = { A: this._posa({ ...v, r: v.r * 1.22, pit: v.pit + 0.13, yaw: v.yaw - 0.42 }), t: 0, d: 5.2, calmo: true }; }       // si arriva mentre l'altare si costruisce da solo, pietra dopo pietra
    this._disegna(0); this._disegna(0); requestAnimationFrame(() => { if (this._giro === giro) this.root.classList.remove('carica'); });
  }
  chiudi() {
    if (!this.root || !this.attivo || this._esce) return; const app = this.app; this._giro = null; this._zitto(); this._salva(); this.root.classList.remove('on'); app.panels.pop('altare'); awake.release('altare'); app.sound.setQuiet(false); if (this._suono) this._suono(); this._suono = null;
    const fine = () => { this._esce = false; this.smonta(); this.attivo = this.pronto = false; document.body.classList.remove('altare-on'); app.emit('audio'); };
    if (this.pronto) { this._esce = true; app.panels.fade(fine); } else fine(); clearTimeout(this._via); this._via = setTimeout(() => { if (!this.root.classList.contains('on')) this.root.hidden = true; }, 480); this.riponi();
  }
  // le pietre servono (all'apertura): non si buttano; e non servono più: dopo due minuti si libera la memoria
  tieni() { clearTimeout(this._dopo); }
  riponi() { clearTimeout(this._dopo); this._dopo = setTimeout(() => { if (!this.attivo && !this._sotto) this._butta(); }, 120000); }

  // ------------------------------------------------------------------------------------- la struttura
  _build() {
    const tasto = (icona, cls, on) => el('button', { class: cls, html: ICONS[icona] || '', onclick: (e) => { e.stopPropagation(); on(e); } });
    this.b = { esci: tasto('close', 'calm-b', () => this.chiudi()), nomi: tasto('nomi', 'calm-b', () => this._nomi(!this.nomi)), info: tasto('info', 'calm-b', () => this.scheda()), foto: tasto('camera', 'calm-b', () => this.foto()), manda: tasto('share', 'calm-b', () => this.manda()), va: tasto('play', 'ac-va', () => this.scorri()), st: el('button', { class: 'ac-st', onclick: () => this._stagione() }) };
    this.audio = this.app.mixer.tasto(); this.audio.className = 'calm-b au-k';
    this.d = { tit: el('h2', { class: 'in-tit' }), sub: el('p', { class: 'ac-sub' }), nome: el('h3', { class: 'ac-nome' }), prova: el('span', { class: 'in-st' }), ascolta: el('span', { class: 'ac-asc' }), testo: el('p', { class: 'ac-testo', 'aria-live': 'polite' }), chips: el('div', { class: 'ac-chips' }), aiuto: el('p', { class: 'ac-aiuto' }), ora: el('output', { class: 'ac-ore' }), passo: el('p', { class: 'ac-passo' }) };
    this.barra = el('input', { type: 'range', class: 'ac-barra', min: 4, max: 28, step: 1 / 60, value: 17 }); this.barra.addEventListener('input', () => { this.corre = false; this.tm = null; this.v.sole = false; this._ferma(); this.quieto = 0; this._ora(+this.barra.value); });
    this.epo = el('div', { class: 'ac-epo', role: 'radiogroup' }); this.cielo = el('div', { class: 'in-cielo' }); this.seg = el('div', { class: 'ac-seg' }); this.svg = svg('svg', { class: 'ac-svg', 'aria-hidden': 'true' });
    this.pan = el('section', { class: 'ac-pan' }, el('div', { class: 'ac-card' }, el('div', { class: 'ac-capo' }, this.d.nome, this.d.prova, this.d.ascolta), this.d.testo), this.d.chips, el('div', { class: 'ac-tempo' }, this.b.va, this.barra, this.d.ora, this.b.st), this.epo);
    // il velo di attesa: un altare che si alza, un sasso dopo l'altro
    const g = svg('svg', { viewBox: '0 0 120 62', class: 'ac-velo' }); let r = 7; const caso = () => (r = (r * 16807) % 2147483647) / 2147483647; for (const [y, h, a, b] of [[52, 8, 6, 114], [44, 7, 9, 111], [36, 7, 26, 94], [28, 7, 40, 80]]) { let x = a; while (x < b - 1) { const w = Math.min(b - x, h * (0.8 + 1.1 * caso())); g.append(svg('rect', { x: x + 0.5, y: y - (h - 7) / 2, width: Math.max(1, w - 1), height: h - 1, rx: 2.4 })); x += w; } } g.append(svg('path', { d: 'M46 27V18h28v9zM42 19 60 7l18 12z' }));
    this.velo = [...g.children]; this.root = el('div', { id: 'altare', hidden: true, role: 'dialog', 'aria-label': 'Monte d’Accoddi' }, this.cielo, this.svg, this.seg, el('header', { class: 'in-top ac-top' }, el('div', { class: 'ac-tt' }, this.d.tit, this.d.sub), this.audio, this.b.esci), el('div', { class: 'ac-lato' }, this.b.nomi, this.b.info, this.b.foto, this.b.manda), this.d.aiuto, this.pan, el('div', { class: 'in-att ac-att', 'aria-hidden': 'true' }, el('div', {}, g, this.d.passo)));
    document.getElementById('app').append(this.root); this._dita(); window.addEventListener('resize', () => { if (this.pronto) this._misura(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this._riprende(); }); this.root.addEventListener('pointerup', () => this._riprende(), true);
    document.addEventListener('keydown', (e) => {
      if (!this.pronto || this.app.panels.top?.id !== 'altare' || (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.key !== 'Escape')) return; const k = e.key, sx = this.app.nav.invertX ? 1 : -1, G = { ArrowLeft: [-0.09 * sx, 0], ArrowRight: [0.09 * sx, 0], ArrowUp: [0, 0.06], ArrowDown: [0, -0.06] }[k];
      if (k === 'Escape') { if (!(this.app.mixer && this.app.mixer.aperto)) this.chiudi(); } else if (G) { this.quieto = 0; this._gira(...G); } else if (k === '+' || k === '=') this._zoom(0.9); else if (k === '-') this._zoom(1.11); else if (k === ' ') this.scorri(); else return; e.preventDefault();
    });
  }
  _posa0() { this.d.passo.textContent = T('Poso le pietre, una per una', 'Laying the stones, one by one'); for (const e of this.velo) e.classList.remove('su'); }
  // un dito gira, due avvicinano; un tocco lascia solo l'altare
  _dita() {
    const c = this.cielo, P = new Map(); let mossa = 0, apertura = 0, tocco = 0, ult = 0;
    c.addEventListener('pointerdown', (e) => { try { c.setPointerCapture(e.pointerId); } catch (x) { /* niente */ } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { mossa = 0; tocco = performance.now(); this.v.vy = this.v.vp = 0; } else { apertura = 0; mossa = 99; } this.giu = true; this.quieto = 0; });
    c.addEventListener('pointermove', (e) => {
      const p = P.get(e.pointerId), v = this.v; if (!p || !this.pronto) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; mossa += Math.abs(dx) + Math.abs(dy); this.quieto = 0; if (mossa < 6) return;
      if (P.size > 1) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (apertura) this._zoom(apertura / d); apertura = d; return; }
      const k = (v.tipo === 'gira' ? 0.0052 : this.tan * 2 / this.app.R.cssH * 1.15), sx = this.app.nav.invertX ? 1 : -1, ay = sx * dx * k, ap = dy * k, t = performance.now(), dt = Math.max(1 / 120, (t - (ult || t - 16)) / 1000); ult = t; this._gira(ay, ap); v.vy = lerp(v.vy, clamp(ay / dt, -3, 3), 0.4); v.vp = lerp(v.vp, clamp(ap / dt, -2, 2), 0.4); this._ult = t;
      if (!this.cfg.girata) { this.cfg.girata = true; this._salva(); this.d.aiuto.classList.add('via'); }
    });
    const su = (e) => { if (!P.delete(e.pointerId)) return; apertura = 0; this.giu = P.size > 0; if (P.size) return; if (performance.now() - (this._ult || 0) > 90) this.v.vy = this.v.vp = 0; if (mossa < 6 && performance.now() - tocco < 450 && e.type === 'pointerup' && this.pronto) this._solo(!this.solo); };
    c.addEventListener('pointerup', su); c.addEventListener('pointercancel', su); document.addEventListener('visibilitychange', () => { if (document.hidden) { P.clear(); this.giu = false; } });
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.quieto = 0; this._zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  }
  _gira(ay, ap) { const v = this.v; if (v.tipo === 'gira') { v.yaw += ay; v.pit = clamp(v.pit + ap, -0.05, 1.3); } else { v.a += ay; v.b = clamp(v.b + ap, -1.2, 1.45); if (v.tipo === 'sali') v.toccata = true; } }
  _zoom(q) { const v = this.v; if (v.tipo === 'gira') v.r = clamp(v.r * q, v.rMin, 98); else v.z = clamp(v.z * q, 0.45, 1.3); }
  _solo(v) { this.solo = v; this.root.classList.toggle('solo', v); this._misura(); }

  // ------------------------------------------------------------------------------------- dove si guarda
  // da un momento allo stato della camera
  _stato(m) {
    if (m.tipo === 'sali') return { tipo: 'sali', s: 0, t: 0, a: 0, b: 0, z: 1, vy: 0, vp: 0, fov: m.fov, C: this._cammino(this.epoca), sole: true };
    const [p, g] = [m.p, m.g], d = [p[0] - g[0], p[1] - g[1], p[2] - g[2]], r = Math.hypot(...d); if (m.tipo === 'gira') return { tipo: 'gira', g: [...g], r, rMin: Math.max(3.4, Math.min(r * 0.42, 30)), yaw: Math.atan2(d[0], d[2]), pit: Math.asin(d[1] / r), fov: m.fov, z: 1, vy: 0, vp: 0 };
    return { tipo: 'guarda', p: [...p], a: Math.atan2(-d[0], d[2]), b: Math.asin(-d[1] / r), fov: m.fov, z: 1, vy: 0, vp: 0 };
  }
  // la salita, resa liscia: un punto ogni 20 centimetri
  _cammino(ep) {
    const q = (this._cam ||= {})[ep]; if (q) return q; const { via, guarda, fine, ore, dura } = this.da.SALITA[ep], P = []; let L = 0; for (let i = 1; i < via.length; i++) { const a = via[i - 1], b = via[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.ceil(l / 0.2); for (let j = 0; j < n; j++) P.push(a.map((x, k) => lerp(x, b[k], j / n))); L += l; } P.push([...via[via.length - 1]]);
    const liscia = (k, w) => { const c = P.map((p) => p[k]); for (let i = 0; i < P.length; i++) { const m = Math.min(w, i, P.length - 1 - i); let s = 0; for (let j = -m; j <= m; j++) s += c[i + j]; P[i][k] = s / (2 * m + 1); } }; for (let i = 0; i < 2; i++) { liscia(0, 14); liscia(1, 5); }
    // sulla scala si rallenta: gli stessi punti, ma presi a fatica uguale invece che a distanza uguale
    const N = P.length, f = P.map((p, i) => { let s = 0, n = 0; for (let j = Math.max(1, i - 9); j <= Math.min(N - 1, i + 9); j++) { s += 1 + 1.6 * smoothstep(0.25, 0.6, Math.abs(P[j][1] - P[j - 1][1]) / 0.2); n++; } return s / n; }), F = [0]; for (let i = 1; i < N; i++) F.push(F[i - 1] + f[i]);
    const Q = []; for (let i = 0, j = 0; i < N; i++) { const t = F[N - 1] * i / (N - 1); while (j < N - 2 && F[j + 1] < t) j++; const k = clamp((t - F[j]) / (F[j + 1] - F[j]), 0, 1); Q.push(P[j].map((x, a) => lerp(x, P[j + 1][a], k))); } return (this._cam[ep] = { P: Q, guarda, fine, ore, dura, L });
  }
  _sopra(x, y, z) { const s = this.s, m = Math.max(s.quota(x, z) + 1.55, (Math.max(Math.abs(x), Math.abs(z)) < 69 ? s._alti(x, z, true) : 0) + 1.3), d = y - m; return m + 0.5 * (d + Math.sqrt(d * d + 0.36)) - 0.09; }       // mai sotto terra né dentro i muri: si passa sopra, senza scatti
  _posa(v = this.v) {
    if (v.tipo === 'gira') { const c = Math.cos(v.pit), x = v.g[0] + v.r * Math.sin(v.yaw) * c, z = v.g[2] + v.r * Math.cos(v.yaw) * c, y = this._sopra(x, v.g[1] + v.r * Math.sin(v.pit), z), dx = v.g[0] - x, dy = v.g[1] - y, dz = v.g[2] - z; return { p: [x, y, z], a: Math.atan2(dx, -dz), b: Math.atan2(dy, Math.hypot(dx, dz)), f: v.fov, g: v.g }; }
    if (v.tipo === 'sali') { const { P, guarda: g, fine } = v.C, u = clamp(v.s, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, u | 0), p = P[i].map((x, k) => lerp(x, P[i + 1][k], u - i)); p[1] += 1.62; const dx = g[0] - p[0], dy = g[1] - p[1], dz = g[2] - p[2], k = v.toccata0 ? 0 : dolce(clamp((v.t - 0.5) / 7, 0, 1)), a0 = Math.atan2(dx, -dz), b0 = Math.atan2(dy, Math.hypot(dx, dz)); return { p, a: a0 + (fine[0] * DEG - a0) * k + v.a, b: clamp(lerp(b0, fine[1] * DEG, k) + v.b, -1.2, 1.45), f: v.fov * v.z }; }
    return { p: v.p, a: v.a, b: v.b, f: v.fov * v.z };
  }
  // il volo fra due punti di vista gira attorno all'altare e passa sopra a ciò che incontra; se intanto si tocca, il volo continua verso il punto girato
  _mescola(A, B, t) {
    const k = dolce(t), [cx, cz] = CENTRO, pol = (p) => [Math.atan2(p[0] - cx, p[2] - cz), Math.hypot(p[0] - cx, p[2] - cz)], a = pol(A.p), b = pol(B.p); if (a[1] < 11 && b[1] >= 11) a[0] = b[0]; else if (b[1] < 11 && a[1] >= 11) b[0] = a[0];
    let x, z; if (a[1] < 11 && b[1] < 11) { x = lerp(A.p[0], B.p[0], k); z = lerp(A.p[2], B.p[2], k); } else { const th = a[0] + giro(b[0] - a[0]) * k, r = lerp(a[1], b[1], k), q = 1 - k, ax = cx + Math.sin(th) * r, az = cz + Math.cos(th) * r, ea = [A.p[0] - cx - Math.sin(a[0]) * a[1], A.p[2] - cz - Math.cos(a[0]) * a[1]], eb = [B.p[0] - cx - Math.sin(b[0]) * b[1], B.p[2] - cz - Math.cos(b[0]) * b[1]]; x = ax + ea[0] * q + eb[0] * k; z = az + ea[1] * q + eb[1] * k; }
    const d = Math.hypot(A.p[0] - B.p[0], A.p[2] - B.p[2]), w = Math.sin(Math.PI * k); let y = lerp(A.p[1], B.p[1], k) + clamp(d * 0.08, 0, 7) * w; y = lerp(y, this._sopra(x, y, z), smoothstep(0, 0.35, w));
    if (A.g && B.g) { const g = A.g.map((q, i) => lerp(q, B.g[i], k)), dx = g[0] - x, dy = g[1] - y, dz = g[2] - z; return { p: [x, y, z], a: Math.atan2(dx, -dz), b: Math.atan2(dy, Math.hypot(dx, dz)), f: lerp(A.f, B.f, k), g }; }
    return { p: [x, y, z], a: A.a + giro(B.a - A.a) * k, b: lerp(A.b, B.b, k), f: lerp(A.f, B.f, k) };
  }
  vai(id, { subito = false, fermo = false, muto = false } = {}) {
    const M = this.da.MOMENTI[this.epoca], m = M.find((q) => q.id === id) || M[0], s = this.s; this.m = m; this._ferma(); this.corre = false; this.quieto = 0; this._testi();
    s.vuole = false; if (m.dentro) { const io = m; this.fretta = 9; this.pietre('basso').then(() => { if (this.m === io && this.attivo) { s.vuole = true; s._scrivi(); } }).catch(() => {}); } this.dentro = !!m.dentro;
    if (!fermo) { const A = this.qui && { ...this.qui, p: [...this.qui.p] }; this.v = this._stato(m); if (subito || !A || this.lento) this.volo = null; else { const B = this._posa(), d = Math.hypot(...A.p.map((x, i) => x - B.p[i])); this.volo = { A, t: 0, d: clamp(2.2 + d * 0.028 + Math.abs(giro(A.a - B.a)) * 0.5, 2.4, 6) }; } }
    this._verso(m.tipo === 'sali' ? this.da.SALITA[this.epoca].ore[0] : m.ora, m.st, subito || this.lento ? 0 : this.volo ? this.volo.d : 2.6); this._nomiCrea(); this._cieloCrea(); if (!muto) this._racconta(subito ? 900 : 450);
  }
  // da un link, da un tasto: prima l'epoca, poi il punto di vista
  vaiA(ep, mo) { if (ep === this.epoca) { this.vai(mo || 'arrivo'); return; } this._cambia(ep, mo); }
  async _cambia(ep, mo = null) {
    if (ep === this.epoca || !this.da.MOMENTI[ep]) return; const giro = this._giro, b = this.epo.querySelector(`[data-e=${ep}]`); this._voluta = ep; b.classList.add('attesa'); this.fretta = 12; try { await this.pietre(ep); } catch (e) { this.app.panels.toast(T('Serve la rete.', 'You need a connection.')); return; } finally { b.classList.remove('attesa'); this.fretta = 5; } if (this._giro !== giro || this._voluta !== ep) return;
    const s = this.s, E = this.da.EPOCHE.find((e) => e.id === ep), v = this.v, resto = !mo && v.tipo === 'gira' && v.r > 34 && !this.volo; this.epoca = ep; s.mostra(ep, this.lento); this.annoV = { da: s.anno, a: E.anno, t: 0, d: this.lento ? 0.01 : 4.4 }; this._chips(); this.vai(mo || 'arrivo', { fermo: resto }); this.app.sound.cue('go');
  }

  // ------------------------------------------------------------------------------------- l'ora e la stagione
  _ora(o, st) { const s = this.s; s.luce(((o % 24) + 24) % 24, st ?? s.stagione); this._mostraOra(); }
  _verso(o, st, d) { const s = this.s, dst = giro((st - s.stagione) * DEG) / DEG, dor = giro((o - s.ora) / 24 * TAU) / TAU * 24; if (!d) { this.tm = null; s.luce(((o % 24) + 24) % 24, st); this._mostraOra(); this._sfumatura(); return; } this.tm = { o: s.ora, dor, st: s.stagione, dst, t: 0, d: Math.max(d, 1.2 + Math.abs(dor) * 0.14) }; }
  _mostraOra() { const s = this.s, o = s.ora < 4 ? s.ora + 24 : s.ora; this.barra.value = o; this.barra.setAttribute('aria-valuetext', orario(o)); this.d.ora.textContent = orario(o); const l = this.da.STAGIONI.reduce((a, b) => (Math.abs(giro((b.v - s.stagione) * DEG)) < Math.abs(giro((a.v - s.stagione) * DEG)) ? b : a)); if (this._st !== l || this._stl !== getLang()) { this._st = l; this._stl = getLang(); this.b.st.textContent = tr(l); this.b.st.setAttribute('aria-label', T('Stagione: ', 'Season: ') + tr(l)); } }
  // la barra dell'ora ha i colori del cielo di quel giorno: notte, alba, giorno, tramonto
  _sfumatura() { const { soleAlle } = this.sc, C = [[-18, 14, 20, 48], [-9, 30, 44, 92], [-4, 104, 78, 112], [-0.5, 226, 132, 78], [5, 240, 196, 128], [14, 160, 202, 232], [40, 112, 176, 236], [90, 104, 170, 236]], col = (h) => { let i = 1; while (i < C.length - 1 && C[i][0] < h) i++; const a = C[i - 1], b = C[i], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1); return `rgb(${[1, 2, 3].map((k) => Math.round(lerp(a[k], b[k], t))).join()})`; }; this.barra.style.setProperty('--giorno', `linear-gradient(90deg, ${Array.from({ length: 49 }, (_, i) => col(soleAlle(this.s.anno, this.s.stagione, 4 + i / 2).alt / DEG)).join()})`); }
  _stagione() { this.v.sole = false; const L = this.da.STAGIONI, i = L.indexOf(this._st); this.corre = false; this._ferma(); this._verso(this.s.ora, L[(i + 1) % L.length].v, 1.4); }
  scorri() { if (this.corre) { this.corre = false; this._tasto(); return; } this.tm = null; this.v.sole = false; this.corre = true; const s = this.s; if (this.m.scorri) { this.scia0 = 0; this.vel = 0.4; if (s.u.uBuio.value < 0.95) this._verso(20.4, s.stagione, 1.6); } else this.vel = 0.8; this._tasto(); }
  _ferma() { if (this.corre) this.corre = false; this._tasto(); }
  _tasto() { this.b.va.innerHTML = ICONS[this.corre ? 'pause' : 'play']; this.b.va.setAttribute('aria-label', this.corre ? T('Ferma il tempo', 'Stop time') : T('Fai scorrere il tempo', 'Let time run')); if (this.s) this.s.corre = this.corre; }

  // ------------------------------------------------------------------------------------- testi
  _chips() {
    const c = this.d.chips; c.textContent = ''; this.chip = {}; for (const m of this.da.MOMENTI[this.epoca]) c.append(this.chip[m.id] = el('button', { class: 'ac-ch', onclick: () => { this.app.sound.cue('select'); this.vai(m.id); } }, tr(m.nome))); c.scrollLeft = 0;
    this.epo.textContent = ''; this.epo.setAttribute('aria-label', T('Epoca', 'Era')); for (const e of this.da.EPOCHE) this.epo.append(el('button', { class: 'ac-e' + (e.id === this.epoca ? ' on' : ''), 'data-e': e.id, role: 'radio', 'aria-checked': String(e.id === this.epoca), onclick: () => this._cambia(e.id) }, el('b', {}, tr(e.nome)), el('span', {}, tr(e.quando))));
  }
  _testi(lingua = false) {
    const { PROVA, EPOCHE } = this.da, m = this.m, d = this.d, p = PROVA[m.prova]; if (lingua) { this._chips(); this._nomiCrea(); this._cieloCrea(); this._mostraOra(); }
    d.nome.textContent = tr(m.nome); d.prova.textContent = tr(p); d.prova.style.setProperty('--hue', p.h); d.testo.textContent = tr(m.testo); this._altoparlante(); if (!this.annoV) d.sub.textContent = this._sotto2(); void EPOCHE;
    for (const [k, l] of Object.entries({ esci: T('Chiudi', 'Close'), nomi: T('Mostra i nomi', 'Show the names'), info: T('Che cosa è certo', 'What is certain'), foto: T('Scatta una foto', 'Take a photo'), manda: T('Condividi', 'Share') })) this.b[k].setAttribute('aria-label', l); this.barra.setAttribute('aria-label', T('Ora del giorno', 'Time of day')); d.aiuto.textContent = T('Un dito gira, due avvicinano. Un tocco lascia solo l’altare.', 'One finger turns, two zoom. A tap leaves only the altar.'); d.aiuto.classList.toggle('via', !!this.cfg.girata); this._tasto();
    for (const k in this.chip) { const on = k === m.id; this.chip[k].classList.toggle('on', on); this.chip[k].setAttribute('aria-current', on); } const c = this.chip[m.id], f = d.chips; f.scrollTo({ left: c.offsetLeft - (f.clientWidth - c.offsetWidth) / 2, behavior: this.lento ? 'auto' : 'smooth' }); this._misura();
  }
  _sotto2() { const E = this.da.EPOCHE.find((e) => e.id === this.epoca); return this.epoca === 'oggi' ? T('Com’è oggi', 'As it is today') : T('Ricostruzione, ', 'Reconstruction, ') + tr(E.quando); }

  // ------------------------------------------------------------------------------------- la voce
  // Accesa da subito, tranne per chi ha già zittito Rigel all'apertura; si spegne dai comandi dell'audio, e la scelta resta. L'altoparlante accanto al titolo ferma la lettura o la ripete
  get voceAccesa() { return this.cfg.voce ?? this.app.rigel.cfg.introVoice !== false; }
  voce(v) { this.cfg.voce = v; this._salva(); if (v) this._legge(); else this._zitto(); this.app.emit('audio'); }
  _altoparlante() { const rg = this.app.rigel; this.d.ascolta.replaceChildren(rg.tasto([{ t: tr(this.m.testo) }], 'al-voce')); rg._syncButtons(); }
  // si comincia un attimo dopo l'arrivo: chi passa in fretta da un punto all'altro non sente tante frasi iniziate
  _racconta(ms) { this._zitto(); const io = this._td = setTimeout(() => this.app.rigel.whenReady().then(() => { if (this._td !== io) return; if (!this.d.ascolta.firstElementChild) this._altoparlante(); this._legge(); }), ms); }
  // `_resta`: ciò che non si è potuto dire, perché si è usciti dall'app a metà o perché il browser vuole prima un tocco (chi arriva da un link): lo si dice al ritorno, o al primo tocco
  _legge() {
    const rg = this.app.rigel, m = this.m, b = blocchi(tr(m.testo)); this._resta = null; if (!this.pronto || !this.voceAccesa || rg.speaking || !rg.hasRecording(b)) return;
    rg.say(b, { id: 'al-voce', onSource: (st, perche) => { if (st === 'fail' && /NotAllowed/.test(perche)) this._resta = m; } }).then((ok) => { if (!ok && document.hidden && this.m === m) this._resta = m; });
  }
  _riprende() { if (this.pronto && this._resta && this._resta === this.m) this._racconta(300); }
  _zitto() { clearTimeout(this._td); this._td = 0; this._resta = null; const rg = this.app.rigel; if (rg.speaking && rg._cur && /^al-/.test(rg._cur.id)) rg.stop(); }       // tutto ciò che si ascolta da qui: i punti di vista e la scheda
  // quanto schermo resta libero: l'altare sta al centro di quello
  _misura(subito = false) {
    if (!this.root) return; const w = this.root.clientWidth, h = this.root.clientHeight, r = this.pan.getBoundingClientRect(), R = this.root.getBoundingClientRect(), lato = r.left - R.left > w * 0.3, su = 50; let x0 = 0, x1 = w, y0 = 0, y1 = h; if (!this.solo) { if (lato) x1 = r.left - R.left; else y1 = r.top - R.top; y0 = su; }
    this.fine = [(x0 + x1) / w - 1, 1 - (y0 + y1) / h]; this.lato = lato && !this.solo ? x1 : 0; const kb = this.b.manda.getBoundingClientRect(); this._tasti = kb.bottom - R.top + 8; const lw = x1 - x0, lh = y1 - y0; this.quanto = Math.max(0.72 * h / lw, h / lh * (lw / lh > 1.1 ? 0.9 : 1)); if (subito) { this.cen = [...this.fine]; this.tanK = this.quanto; this._vc = [0, 0, 0]; }
  }

  // l'inquadratura raggiunge lo spazio libero partendo piano e fermandosi piano (una molla smorzata al punto giusto)
  _centra(dt) {
    const w = 6.5, k = Math.exp(-w * dt), V = this._vc ||= [0, 0, 0], X = [...this.cen, this.tanK], F = [...this.fine, this.quanto]; for (let i = 0; i < 3; i++) { const d = X[i] - F[i], u = (V[i] + w * d) * dt; X[i] = F[i] + (d + u) * k; V[i] = (V[i] - w * u) * k; } this.cen = [X[0], X[1]]; this.tanK = X[2];
  }

  // ------------------------------------------------------------------------------------- i nomi sulle cose e sulle stelle
  _nomi(v) { this.nomi = v; this.b.nomi.classList.toggle('on', v); this.b.nomi.setAttribute('aria-pressed', v); }
  _nomiCrea() {
    this.seg.textContent = ''; const L = this.dentro ? this.da.DENTRO : this.da.NOMI[this.epoca]; this.N = L.map(([p, n, dove]) => { const e = el('button', { class: 'ac-n', onclick: (x) => { x.stopPropagation(); if (dove && this.da.MOMENTI[this.epoca].some((m) => m.id === dove)) { this.app.sound.cue('select'); this.vai(dove); } } }, el('span', {}, tr(n))); this.seg.append(e); return { p, e, o: 0, w: 0 }; });
  }
  _cieloCrea() {
    this.svg.textContent = ''; this.Z = []; this.L = []; for (const id of this.m.segni || []) { const q = this.da.SEGNI[id], base = this.Z.length; for (const [a, d, x, y, n] of q.stelle) { const e = n && el('span', { class: 'ac-s' }, tr(n)); if (e) this.seg.append(e); this.Z.push({ q: [a, d, x, y], e, o: 0 }); } for (const [i, j] of q.unite) { const l = svg('line', {}); this.svg.append(l); this.L.push([l, base + i, base + j]); }
      if (q.polo) { const c = svg('circle', { r: 11 }), e = el('span', { class: 'ac-s ac-polo' }, tr(q.polo)); this.svg.append(c); this.seg.append(e); this.Z.push({ polo: true, e, c, o: 0 }); } }
  }
  _segni(dt, w, h) {
    const s = this.s, c = s.cam, E = c.matrixWorldInverse.elements, P = c.projectionMatrix.elements, k = 1 - Math.exp(-dt * 7), proj = (x, y, z, t) => { const a = E[0] * x + E[4] * y + E[8] * z + E[12] * t, b = E[1] * x + E[5] * y + E[9] * z + E[13] * t, d = E[2] * x + E[6] * y + E[10] * z + E[14] * t; return d > -0.05 ? null : [((P[0] * a + P[8] * d) / -d + 1) * w / 2, (1 - (P[5] * b + P[9] * d) / -d) * h / 2, -d]; };
    const vis = (this.nomi || this.dentro) && !this.solo && !s.cambia && !this.volo && (!this.dentro || s.dentro > 0.97), messi = [], dx1 = this.lato ? this.lato : w, sotto = (m, x, y0, y1, l) => Math.abs(m.X - x) < m.w / 2 + l && m.y + 13 > y0 && m.y - 13 < y1; for (const n of this.N || []) {
      let o = 0; const q = vis && proj(...n.p, 1); if (q) {
        const [x, y] = q; n.w ||= n.e.firstChild.offsetWidth; let ok = false; if (x > 8 && x < dx1 - 8 && y > 90 && y < this._fondo) for (const su of [n.su || 0, 0, 28, 56, 84]) {
          const c = y - 26 - su, bordo = c < this._tasti ? dx1 - 60 : dx1 - 8, X = clamp(x, n.w / 2 + 8, bordo - n.w / 2); if (c < 100 || Math.abs(X - x) > n.w / 2 - 9) continue;
          if (messi.some((m) => sotto(m, X, c - 15, c + 15, n.w / 2 + 6) || sotto(m, x, c + 13, y, 5) || (Math.abs(m.x - X) < n.w / 2 + 5 && m.y + 13 < c + 13 && m.y1 > c - 13))) continue; n.su = su; n.X = X; n.c = c; ok = true; break; }
        if (ok) { o = this.dentro ? 1 : s.vede(n.p); if (o > 0.35 || n.o > 0.3) messi.push({ X: n.X, x, y: n.c, y1: y, w: n.w }); } n.e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; n.e.style.setProperty('--dx', ((n.X ?? x) - x).toFixed(1) + 'px'); n.e.style.setProperty('--su', (n.su || 0) + 'px'); }
      n.o += (o - n.o) * k; if (n.o < 0.01) n.o = 0; const O = n.o.toFixed(2); if (O !== n._o) { n._o = O; n.e.style.opacity = O; n.e.style.visibility = n.o ? 'visible' : 'hidden'; } }
    const buio = s.u.uBuio.value * (this.solo ? 0.6 : 1); for (const z of this.Z || []) { const d = z.polo ? s.u.uPolo.value.toArray() : s.punta(...z.q), q = proj(...d, 0); z.s = q; const o = q && d[1] > 0.02 && q[1] > 60 ? buio * smoothstep(0.02, 0.06, d[1]) : 0; z.o += (o - z.o) * k; if (q) { if (z.e) { z.e.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px)`; const sin = q[0] > dx1 - (q[1] < this._tasti ? 150 : 100); if (sin !== z.sin) { z.sin = sin; z.e.classList.toggle('sin', sin); } } if (z.c) { z.c.setAttribute('cx', q[0].toFixed(1)); z.c.setAttribute('cy', q[1].toFixed(1)); } } if (z.e) z.e.style.opacity = z.o.toFixed(2); if (z.c) z.c.style.opacity = (z.o * 0.8).toFixed(2); }
    for (const [l, i, j] of this.L || []) { const a = this.Z[i], b = this.Z[j]; if (a.s && b.s) { const dx = b.s[0] - a.s[0], dy = b.s[1] - a.s[1], m = Math.hypot(dx, dy) || 1, r = 5 / m; for (const [n, v] of [['x1', a.s[0] + dx * r], ['y1', a.s[1] + dy * r], ['x2', b.s[0] - dx * r], ['y2', b.s[1] - dy * r]]) l.setAttribute(n, v.toFixed(1)); } l.style.opacity = (Math.min(a.o, b.o) * 0.55).toFixed(2); }
  }

  // ------------------------------------------------------------------------------------- ogni fotogramma
  passo(dt) {
    const app = this.app; app.sound.frame(dt); if (!this.pronto) { if (this.velo && this._conta) { const q = 1 - Math.exp(-this._conta() * 2.2), n = Math.ceil(q * this.velo.length); this.velo.forEach((e, i) => e.classList.toggle('su', i < n)); } return; } if (this.ripresa) return;
    this._disegna(Math.min(dt, 0.06)); this._ritmo(dt); if (!this.volo && !this.giu && !this.s.cambia && !this.tm && this.quieto > 1.5) this._intanto();
  }
  // mentre si guarda in pace si preparano, piano, le pietre delle altre epoche: così cambiarle è immediato
  _intanto() { if (this._occupato) return; const id = ['basso', 'rosso', 'grande', 'oggi'].find((q) => !this._P[q]); if (!id) return; this._occupato = true; this.fretta = 3.5; this.pietre(id).catch(() => {}).then(() => { this._occupato = false; }); }
  // se il telefono ha margine si disegna più fine; se fatica, un poco meno. Se disegnare meno non lo rende più svelto (schermo fermo a 30, risparmio energia) si torna com'era
  _ritmo(dt) {
    if (document.hidden || this.volo || this.s.cambia || this._occupato || this._prova0 > 5) { this._rt = []; return; } const L = this._rt ||= []; L.push(dt); if (L.length < 50) return; const m = [...L].sort((a, b) => a - b)[25], R = this.app.R, max = Math.min(window.devicePixelRatio || 1, { essenziale: 1.25, equilibrata: 2.1, cinema: 2.5, ultra: 3 }[R.quality] || 2); this._rt = []; this._prova0++;
    const p = this._prima; this._prima = null; if (p && p.giu && m > p.m * 0.88) { R.autoScale = p.scala; this._prova0 = 9; return; } if (p && !p.giu && m > 0.0135) { R.autoScale = p.scala; this._prova0 = 9; return; }
    if (m < 0.0105 && R.pix < max - 0.05) { this._prima = { m, scala: R.autoScale }; R.autoScale *= Math.min(1.34, max / R.pix); } else if (m > 0.026 && R.pix > 0.85) { this._prima = { m, scala: R.autoScale, giu: true }; R.autoScale *= 0.8; }
  }
  _disegna(dt) {
    const s = this.s, R = this.app.R, v = this.v, w = R.cssW, h = R.cssH; this.quieto += dt; if (!this.giu && (v.vy || v.vp)) { this._gira(v.vy * dt, v.vp * dt); const f = Math.exp(-dt * 3); v.vy *= f; v.vp *= f; if (Math.abs(v.vy) + Math.abs(v.vp) < 2e-4) v.vy = v.vp = 0; }
    if (v.tipo === 'gira' && !this.volo && !this.giu && !this.lento) v.yaw += dt * 0.0055 * smoothstep(3, 8, this.quieto);                       // un giro lentissimo, che dà profondità
    if (v.tipo === 'sali' && !this.volo) { if (v.s < 1) { v.u = Math.min(1, (v.u || 0) + dt / v.C.dura); const a = 0.12, b = 0.16, u = v.u, V = 1 / (1 - (a + b) / 2); v.s = u < a ? V * u * u / (2 * a) : u < 1 - b ? V * (u - a / 2) : 1 - V * (1 - u) ** 2 / (2 * b); if (v.u >= 1) { v.s = 1; v.toccata0 = !!v.toccata; } } else v.t += dt; }
    // il tempo
    const tm = this.tm; let muove = false; if (tm) { tm.t = Math.min(1, tm.t + dt / tm.d); const k = tm.t * tm.t * (3 - 2 * tm.t); this._ora(tm.o + tm.dor * k, ((tm.st + tm.dst * k) % 360 + 360) % 360); muove = true; if (tm.t >= 1) { this.tm = null; this._sfumatura(); } }
    else if (this.corre) { const o = s.ora + dt * this.vel; muove = true; this._ora(o); if (this.m.scorri) { this.scia0 = Math.min(9, this.scia0 + dt * this.vel); if (s.alt > -7 * DEG && s.ora > 3 && s.ora < 12) this._ferma(); } }
    const sci = s.u.uScia, vs = this.m && this.m.scorri ? (this.scia0 || 0) * 15 * DEG : 0; if (vs >= sci.value) sci.value = vs; else sci.value += (vs - sci.value) * (1 - Math.exp(-dt * 3)); if (!(this.m && this.m.scorri)) this.scia0 = 0;
    const y = this.annoV; if (y) { y.t = Math.min(1, y.t + dt / y.d); const k = dolce(y.t), a = Math.round(lerp(y.da, y.a, k)); s.epoca(lerp(y.da, y.a, k)); if (!tm) s.luce(); muove = true; this.d.sub.textContent = anni(a || 1); if (y.t >= 1) { this.annoV = null; this.d.sub.textContent = this._sotto2(); this._sfumatura(); } }
    if (v.tipo === 'sali' && v.sole && !this.volo && !this.tm && !this.annoV && v.t < 26) { const [a, b, c] = v.C.ore; this._ora(v.s < 1 ? lerp(a, b, v.s) : lerp(b, c, smoothstep(0, 26, v.t))); muove = true; }
    s.continua = muove || s.cambia;
    // la camera
    let q = this._posa(v); if (this.volo) { const f = this.volo; f.t = Math.min(1, f.t + dt / f.d); q = this._mescola(f.A, q, f.calmo ? 1 - (1 - f.t) ** 1.7 * (1 - f.t * 0.4) : f.t); if (f.t >= 1) this.volo = null; } this.s.u.uVola.value = this.volo ? Math.sin(Math.PI * this.volo.t) ** 0.7 : 0; this.qui = q; this._centra(dt); this.tan = Math.tan(q.f * DEG / 2) * this.tanK; this._fondo = this.solo ? h : h * (1 - this.fine[1]) - 50;
    s.centro[0] = this.cen[0]; s.centro[1] = this.cen[1]; s.cam.fov = Math.atan(this.tan) * 2 / DEG; s.cam.position.set(...q.p); s.cam.rotation.set(q.b, -q.a, 0, 'YXZ'); s.passo(dt, w, h, R.pix); this._segni(dt || 1, w, h); R.render(lerp(0.65, 0.4, s.u.uBuio.value));
  }

  // ------------------------------------------------------------------------------------- che cosa è certo e che cosa no, le fonti
  scheda() {
    this._zitto(); const Q = this.da.SCHEDA, PR = this.da.PROVA, app = this.app, rg = app.rigel, V = (x) => el('li', {}, tr(x)), H = (k) => el('h3', {}, el('span', { class: 'in-st', style: `--hue:${PR[k].h}` }, tr(PR[k])));
    app.panels.open({ id: 'altare-scheda', title: S('Che cosa è certo', 'What is certain'), sub: S('Monte d’Accoddi, Sassari', 'Monte d’Accoddi, Sassari'), icon: 'altare', hue: 28, cls: 'in-p ac-p', onClose: () => this._zitto(), build: (b, p) => {
      const N = { intro: [el('p', {}, tr(Q.intro))], certo: Q.certo.map(V), ipotesi: Q.ipotesi.map(V), calcolo: Q.calcolo.map(V), parole: Q.parole.map(([a, t]) => el('p', { class: 'in-parola' }, el('b', {}, a), ' ', tr(t))) }, C = { certo: H('scavi'), ipotesi: H('ipotesi'), calcolo: H('calcolo'), parole: el('h3', {}, T('Le parole', 'The words')) }, tutta = el('div', { class: 'in-asc' }), L = (k, cls) => el('ul', { class: 'in-pc ac-pc ' + cls }, ...N[k]);
      rg.cardsReady().then(() => { if (!b.isConnected) return; const E = this.da.letture(getLang()).map((x) => ({ sec: x.sec, t: x.t, n: N[x.sec][x.i] })); tutta.append(rg.tasto(E, 'al-scheda', true)); for (const k in C) C[k].append(rg.tasto(E.filter((x) => x.sec === k), 'al-' + k)); rg._syncButtons(); });       // «Ascolta» legge tutta la scheda, l'altoparlante accanto a un titolo solo quella parte
      b.append(...N.intro, tutta, C.certo, L('certo', 'pro'), C.ipotesi, L('ipotesi', 'con'), C.calcolo, L('calcolo', 'cal'), C.parole, ...N.parole,
        el('div', { class: 'kp-row in-porta' }, pill(S('La scheda di Monte d’Accoddi', 'The Monte d’Accoddi card'), 'book', () => { p.close(); this.chiudi(); setTimeout(() => { const o = app.catalog.ensure('accoddi'); if (o) { app.ui.select(o); app.ui.openSheet && app.ui.openSheet(); } }, 260); }), pill(S('Condividi', 'Share'), 'share', () => this.manda())), el('h3', {}, T('Per andare alla fonte', 'Go to the source')), el('ul', { class: 'src' }, ...Q.fonti.map((f) => el('li', {}, el('a', { href: f.u, target: '_blank', rel: 'noopener' }, f.t)))), el('p', { class: 'kp-note' }, tr(Q.crediti)));
    } });
  }

  // ------------------------------------------------------------------------------------- una fotografia, in verticale o in orizzontale come il telefono; la scritta dice che è una ricostruzione
  async foto() {
    const app = this.app, R = app.R, s = this.s; if (this.ripresa || !this.pronto) return; this.ripresa = true; const oriz = R.cssW > R.cssH, k = R.quality === 'ultra' || R.quality === 'cinema' ? 1440 : 1080, W = oriz ? Math.round(k * 16 / 9) : k, H = oriz ? k : Math.round(k * 16 / 9), c = document.createElement('canvas'); c.width = W; c.height = H; let ok = false;
    try { R.forceSize = { w: W, h: H }; R.resize(true); s.centro[0] = 0; s.centro[1] = oriz ? 0 : -0.1; s.cam.fov = 2 / DEG * Math.atan(Math.tan(this.qui.f * DEG / 2) * Math.max(0.72 * H / W, 1)); s.passo(0, W, H, R.pix); s.sporca = true; R.render(lerp(0.65, 0.4, s.u.uBuio.value)); const x = c.getContext('2d'); x.drawImage(R.canvas, 0, 0, W, H); const u = Math.min(W, H) / 100, g = x.createLinearGradient(0, H - 16 * u, 0, H); g.addColorStop(0, 'rgba(4,6,14,0)'); g.addColorStop(1, 'rgba(4,6,14,.62)'); x.fillStyle = g; x.fillRect(0, H - 16 * u, W, 16 * u); const F = getComputedStyle(this.d.tit).fontFamily; x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `600 ${3.5 * u}px ${F}`; x.fillText('Monte d’Accoddi', W / 2, H - 7.4 * u); x.fillStyle = 'rgba(255,255,255,.82)'; x.font = `500 ${2.2 * u}px ${getComputedStyle(this.d.testo).fontFamily}`; x.fillText(`${this._sotto2()} · Kosmico`, W / 2, H - 3.8 * u); ok = true; }
    catch (e) { console.warn('foto', e); } finally { R.forceSize = null; R.resize(true); s.sporca = true; this.ripresa = false; } if (!ok) { app.panels.toast(T('La foto non è riuscita.', 'The photo did not work.')); return; }
    const blob = await new Promise((y) => c.toBlob(y, 'image/jpeg', 0.93)), nome = `kosmico-accoddi-${this.epoca}.jpg`, url = URL.createObjectURL(blob), file = new File([blob], nome, { type: 'image/jpeg' }), salva = () => { const a = el('a', { href: url, download: nome }); document.body.append(a); a.click(); a.remove(); };
    app.panels.open({ id: 'altare-foto', title: S('La tua foto', 'Your photo'), icon: 'camera', hue: 28, cls: 'ac-f', onClose: () => setTimeout(() => URL.revokeObjectURL(url), 30000), build: (b) => { b.append(el('img', { src: url, alt: 'Monte d’Accoddi' }), el('div', { class: 'kp-row' }, pill(S('Salva', 'Save'), 'download', salva, 'primary'), navigator.canShare && navigator.canShare({ files: [file] }) ? pill(S('Condividi', 'Share'), 'share', () => navigator.share({ files: [file] }).catch(() => {})) : '')); } });
  }
}
