// Il Sole nel tempo e l'origine del Sistema Solare: un pannello con un cursore che scorre il tempo.
//  · «Il Sole»: dall'accensione, 4,6 miliardi di anni fa, fino alla nana bianca. Il disegno è in scala vera (con la vista che si adatta), la zona abitabile
//    si sposta, i pianeti vengono inghiottiti uno dopo l'altro; sotto, un metro logaritmico mette il raggio del Sole accanto alle orbite.
//  · «Origine»: la nube che crolla, il disco, la stella che si accende, i pianeti, l'urto che fece la Luna (origin.js).
// Il modello (numeri e testi) è in sundata.js, provato a parte; qui: disegno, cursore, note, voce.
import { el } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { pill } from './kit.js';
import { parts } from './rigel.js';
import { TONICA, SCALE } from './harmony.js';
import * as D from './sundata.js';
import { STAGES, stageOf, agoAt, OriginScene } from './origin.js';

const S = (it, en) => ({ it, en });
const T = (it, en) => (getLang() === 'it' ? it : en);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, s) => a + (b - a) * s;
const ss = (a, b, x) => { const s = clamp((x - a) / (b - a), 0, 1); return s * s * (3 - 2 * s); };
const TAU = Math.PI * 2;
const SPAN = { sun: 84, origin: 58 };                        // secondi che dura «Guarda»
const nf = (x, d = 2) => x.toLocaleString(getLang() === 'it' ? 'it-IT' : 'en-GB', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sci = (x) => { const e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e); return `${nf(m, 1)}·10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).split('').map((c) => SUP[+c]).join('')}`; };

// il colore di un corpo nero (approssimazione di Tanner Helland), un po' scaldato: i colori veri delle stelle sono pallidi e sullo schermo si leggerebbero male
function starColor(Tk) {
  const t = clamp(Tk, 1500, 40000) / 100; let r, g, b;
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; }
  else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); b = 255; }
  const c = [r, g, b].map((v) => clamp(Math.round(v), 0, 255));
  if (Tk < 4200) { c[1] = Math.round(c[1] * 0.78); c[2] = Math.round(c[2] * 0.5); } else if (Tk < 6500) c[2] = Math.round(c[2] * 0.8);
  return c;
}
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const shade = (c, k) => c.map((v) => clamp(Math.round(v * k), 0, 255));

function fmtL(L) { if (L >= 1000) return nf(Math.round(L / 10) * 10, 0); if (L >= 100) return nf(Math.round(L), 0); if (L >= 10) return nf(L, 1); if (L >= 0.1) return nf(L, 2); if (L >= 0.001) return nf(L, 3); return sci(L); }
function fmtR(R) { return R >= 100 ? nf(Math.round(R), 0) : R >= 10 ? nf(R, 1) : R >= 0.1 ? nf(R, 2) : nf(R, 4); }
function fmtT(K) { return nf(K >= 1e4 ? Math.round(K / 100) * 100 : Math.round(K / 10) * 10, 0); }
function yrs(y) {
  const it = getLang() === 'it';
  if (y < 1000) return `${nf(Math.round(y), 0)} ${it ? 'anni' : 'years'}`;
  if (y < 1e6) return `${nf(Math.round(y / 100) * 100, 0)} ${it ? 'anni' : 'years'}`;
  if (y < 1e9) return `${nf(y / 1e6, y < 1e7 ? 1 : 0)} ${it ? 'milioni di anni' : 'million years'}`;
  return `${nf(y / 1e9, 2)} ${it ? 'miliardi di anni' : 'billion years'}`;
}
const gyr = (t) => yrs(t * 1e9);
function whenSun(st) {
  const it = getLang() === 'it';
  if (st.ph === 'pn') return it ? `Tra ${nf(st.t, 2)} miliardi di anni · la nebulosa ha ${yrs(Math.max(st.y, 1))}` : `In ${nf(st.t, 2)} billion years · the nebula is ${yrs(Math.max(st.y, 1))} old`;
  if (st.ph === 'wd') return it ? `Nana bianca da ${yrs(st.y)} · tra ${nf(st.t, 2)} miliardi di anni` : `White dwarf for ${yrs(st.y)} · in ${nf(st.t, 2)} billion years`;
  if (Math.abs(st.t) < 0.0003) return it ? 'Oggi' : 'Today';
  return st.t < 0 ? (it ? `${gyr(-st.t)} fa` : `${gyr(-st.t)} ago`) : (it ? `Tra ${gyr(st.t)}` : `In ${gyr(st.t)}`);
}

export class SunLife {
  constructor(app) {
    this.app = app; this.tab = 'sun'; this.u = { sun: D.U_NOW, origin: 0 }; this.playing = false; this.zoom = 1;
    this.scene = new OriginScene(); this.panel = null; this.cv = null; this.raf = 0; this.last = 0; this.ts = 0; this.st = D.at(D.U_NOW);
    this.key = ''; this.notedAt = 0; this.touched = false; this.flashes = []; this.prevAlive = null;
    onLang(() => { if (this.panel) this._all(); });
    app.on('audio', () => { if (this.panel && this._suonava !== app.sound.on) this._controls(); });
  }
  get active() { return !!this.panel; }

  // ------------------------------------------------------------------------------------- apertura
  open(tab) {
    const app = this.app; if (tab) this.tab = tab === 'origin' ? 'origin' : 'sun';
    if (this.panel) this.panel.close();
    this._suono = app.sound ? app.sound.prestito() : null;       // la musica accesa da qui si spegne chiudendo
    this.panel = app.panels.open({
      id: 'sunlife', title: S('Il Sole nel tempo', 'The Sun through time'), sub: S('Dall’origine alla fine: scorri il tempo con il dito', 'From origin to end: scrub time with your finger'), icon: 'sun', hue: 38, cls: 'sl',
      onClose: () => this._close(),
      build: (box, p) => { p.head.lastChild.before(app.mixer.tasto()); this._build(box); },
    });
    app.paused = true;                                          // la scena 3D si ferma: tutta la forza del telefono va al disegno
    if (app.sound && app.sound.setQuiet) app.sound.setQuiet(true);
  }
  _close() {
    cancelAnimationFrame(this.raf); this.raf = 0;
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    const rg = this.app.rigel; if (rg && rg.speaking && rg._cur && rg._cur.id === 'sunlife') rg.stop();
    this.panel = null; this.cv = null; this.playing = false;
    const app = this.app; app.paused = false; app.last = 0;
    if (this._suono) { this._suono(); this._suono = null; }
    if (app.sound && app.sound.setQuiet) app.sound.setQuiet(false);
  }

  _build(box) {
    this.box = box;
    this.tabsEl = el('div', { class: 'seg sl-tabs', role: 'tablist' });
    this.chipsEl = el('div', { class: 'sl-chips', role: 'tablist' });
    this.cv = el('canvas', { class: 'sl-cv', role: 'img' });
    this.hint = el('div', { class: 'sl-hint' });
    this.zoomEl = el('div', { class: 'sl-zoom' },
      el('button', { class: 'ib small', 'aria-label': T('Riduci', 'Zoom out'), html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 12h12"/></svg>', onclick: () => { this.zoom = clamp(this.zoom / 1.3, 0.25, 4); } }),
      el('button', { class: 'ib small', 'aria-label': T('Ingrandisci', 'Zoom in'), html: ICONS.plus, onclick: () => { this.zoom = clamp(this.zoom * 1.3, 0.25, 4); } }));
    this.stage = el('div', { class: 'sl-stage' }, this.cv, this.hint, this.zoomEl);
    this.scrubEl = el('div', { class: 'sl-scrub' });
    this.cardEl = el('div', { class: 'sl-card' });
    this.ctlEl = el('div', { class: 'sl-ctl' });
    this.noteEl = el('p', { class: 'kp-note' });
    box.append(this.tabsEl, this.chipsEl, this.stage, this.scrubEl, this.cardEl, this.ctlEl, this.noteEl);
    this._bindStage();
    this._ro = new ResizeObserver(() => this._size()); this._ro.observe(this.stage);
    this._all();
    this.last = performance.now(); this.raf = requestAnimationFrame((t) => this._loop(t));
  }
  _size() {
    const cv = this.cv; if (!cv) return;
    const r = this.stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.W = Math.max(120, r.width); this.H = Math.max(120, r.height); this.dpr = dpr;
    cv.width = Math.round(this.W * dpr); cv.height = Math.round(this.H * dpr);
  }
  _all() {
    this._tabs(); this._chips(); this._scrub(); this._setU(this.u[this.tab], false, true); this._controls();
    this.cv.setAttribute('aria-label', this.tab === 'sun' ? T('Il Sole e i suoi pianeti nel tempo', 'The Sun and its planets through time') : T('La nascita del Sistema Solare', 'The birth of the Solar System'));
    this.zoomEl.hidden = this.tab !== 'sun';
    this.hint.textContent = this.touched ? '' : (this.tab === 'sun' ? T('Trascina il cursore (o il disegno) per scorrere il tempo', 'Drag the slider (or the picture) to move through time') : T('Trascina il cursore (o il disegno): la nube diventa un sistema solare', 'Drag the slider (or the picture): a cloud becomes a solar system'));
  }

  // ------------------------------------------------------------------------------------- comandi
  _tabs() {
    const box = this.tabsEl; box.innerHTML = '';
    for (const [k, l] of [['sun', S('Il Sole', 'The Sun')], ['origin', S('Origine', 'Origin')]]) {
      box.append(el('button', { class: this.tab === k ? 'on' : '', role: 'tab', 'aria-selected': String(this.tab === k), onclick: () => this._tab(k) }, tr(l)));
    }
  }
  _tab(k) {
    if (k === this.tab) return;
    this._stopVoice(); this.playing = false; this.tab = k; this.key = ''; this.flashes.length = 0; this.prevAlive = null;
    this._all();
  }
  _chips() {
    const box = this.chipsEl; box.innerHTML = '';
    const list = this.tab === 'sun' ? D.JUMPS : STAGES.map((s) => ({ id: s.id, u: s.u0 + 1e-4, label: s.short, hue: s.hue }));
    this.chipList = list;
    for (const j of list) {
      const hue = j.hue ?? (D.INFO[j.id] ? D.INFO[j.id].hue : D.INFO[D.phaseOf(j.u)].hue);
      const b = pill(j.label, null, () => { this.playing = false; this._setU(j.u, true); this._controls(); }, 'sl-j');
      b.dataset.id = j.id; b.style.setProperty('--hue', hue); box.append(b);
    }
    this._chipOn();
  }
  _chipOn() {
    const box = this.chipsEl; if (!box) return;
    const u = this.u[this.tab]; let best = null, bd = Infinity;
    for (const j of this.chipList) { const d = Math.abs(j.u - u); if (j.u <= u + 1e-3 && d < bd) { bd = d; best = j.id; } }
    for (const b of box.children) b.classList.toggle('on', b.dataset.id === best);
    const on = box.querySelector('.on'); if (on && this._lastChip !== best) { this._lastChip = best; try { box.scrollTo({ left: Math.max(0, on.offsetLeft - 24), behavior: 'smooth' }); } catch (e) { /* niente */ } }
  }
  _scrub() {
    const box = this.scrubEl; box.innerHTML = '';
    const sun = this.tab === 'sun', items = sun ? D.PHASES.map((p) => [p.u0, p.u1, D.INFO[p.id].hue]) : STAGES.map((s) => [s.u0, s.u1, s.hue]);
    const stops = items.map(([a, b, h]) => `hsl(${h} 72% 56%) ${(a * 100).toFixed(2)}% ${(b * 100).toFixed(2)}%`).join(', ');
    const range = el('input', { class: 'sl-range', type: 'range', min: 0, max: 1000, step: 1, value: Math.round(this.u[this.tab] * 1000), 'aria-label': T('Il tempo', 'Time') });
    range.style.setProperty('--track', `linear-gradient(90deg, ${stops})`);
    range.addEventListener('input', () => { this.playing = false; this._setU(+range.value / 1000, true); this._controls(true); });
    this.range = range; box.append(range);
    if (sun) {
      box.append(el('div', { class: 'sl-today', style: `left: calc(14px + (100% - 28px) * ${D.U_NOW.toFixed(4)})` }, el('i', {}), el('span', {}, T('Oggi', 'Today'))));
      box.append(el('div', { class: 'sl-caps' }, el('span', {}, T('4,6 miliardi di anni fa', '4.6 billion years ago')), el('span', {}, T('nana bianca', 'white dwarf'))));
    } else {
      box.append(el('div', { class: 'sl-caps' }, el('span', {}, T('4,6 miliardi di anni fa', '4.6 billion years ago')), el('span', {}, T('4,51 miliardi di anni fa', '4.51 billion years ago'))));
    }
  }
  _controls(soft) {
    const box = this.ctlEl; if (!box) return;
    if (soft && this._ctlPlay === this.playing) return;
    this._ctlPlay = this.playing; box.innerHTML = '';
    const app = this.app, snd = app.sound, rg = app.rigel; this._suonava = snd.on;
    const play = el('button', { class: 'btn primary sl-play', 'aria-label': this.playing ? T('Pausa', 'Pause') : T('Guarda', 'Watch'), html: (this.playing ? ICONS.pause : ICONS.play) + `<span>${this.playing ? T('Pausa', 'Pause') : T('Guarda', 'Watch')}</span>`,
      onclick: () => {
        this.playing = !this.playing;
        if (this.playing && this.u[this.tab] >= 0.995) this._setU(0, true);
        if (this.playing) this._stopVoice();
        this._controls();
      } });
    box.append(play);
    if (rg && rg.supported) { const lb = el('button', { class: 'btn rg-listen', 'data-rg-listen': 'sunlife', onclick: () => this._listen() }); box.append(lb); rg._syncButtons(); }
    box.append(pill(snd && snd.on ? S('Suono acceso', 'Sound on') : S('Accendi il suono', 'Turn sound on'), snd && snd.on ? 'sound' : 'soundOff', () => { if (snd) snd.enable(!snd.on); this._controls(); }, snd && snd.on ? '' : 'primary'));
    this.noteEl.textContent = this.tab === 'sun'
      ? T('Il disegno è in scala vera: a ogni passo la vista si adatta all’orbita di Marte. Sotto, il metro logaritmico del raggio. Numeri da modelli di evoluzione solare (Sackmann e colleghi 1993; Schröder e Smith 2008), arrotondati: dopo i 5 miliardi di anni sono stime.',
        'The picture is to true scale: at each step the view adapts to Mars’s orbit. Below, the logarithmic radius ruler. Numbers come from solar-evolution models (Sackmann et al. 1993; Schröder & Smith 2008), rounded: beyond 5 billion years they are estimates.')
      : T('Le distanze del disco sono in scala logaritmica (altrimenti i pianeti rocciosi starebbero tutti in un punto). Le particelle sono illustrative; i numeri vengono da meteoriti e simulazioni, e sono sempre «circa».',
        'Distances in the disc are on a logarithmic scale (otherwise the rocky planets would all sit in one spot). The particles are illustrative; the numbers come from meteorites and simulations, and are always “about”.');
  }

  // ------------------------------------------------------------------------------------- il cursore
  _setU(u, user, force) {
    u = clamp(u, 0, 1); this.u[this.tab] = u;
    if (user && !this.touched) { this.touched = true; this.hint.textContent = ''; }
    if (this.range && +this.range.value !== Math.round(u * 1000)) this.range.value = Math.round(u * 1000);
    const sun = this.tab === 'sun'; this.st = sun ? D.at(u) : null;
    const key = sun ? this.st.ph : stageOf(u).id;
    if (key !== this.key || force) {
      const first = this.key === ''; this.key = key; this._card();
      if (!first && !force) { this._note(key); this._stopVoice(); }
    }
    this._dyn(); this._chipOn();
  }
  _bindStage() {
    const cv = this.cv; cv.style.touchAction = 'pan-y';
    let drag = null;
    cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, u: this.u[this.tab], id: e.pointerId, moved: false }; });
    cv.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 5) return;
      if (!drag.moved) { drag.moved = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* niente */ } this.playing = false; this._controls(); }
      this._setU(drag.u + dx / ((this.W || 300) * 0.95), true);
    });
    const end = () => { drag = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }

  // ------------------------------------------------------------------------------------- le note (a ogni cambio di fase una nota della scala, sempre consonante)
  _note(key) {
    const snd = this.app.sound; if (!snd || !snd.on || !snd.nota) return;
    const now = performance.now(); if (now - this.notedAt < 220) return; this.notedAt = now;
    const C = SCALE[(snd.S && snd.S.soundColor) || 'luminoso'] || SCALE.luminoso;
    const deg = this.tab === 'sun' ? { ms: [0, 1], sub: [1, 1], rgb: [2, 1], hb: [3, 1], agb: [4, 1], pn: [0, 2], wd: [0, 0] } : { cloud: [0, 0], collapse: [1, 0], star: [2, 1], dust: [3, 0], planets: [4, 1], moon: [0, 2] };
    const [d, o] = deg[key] || [0, 1];
    snd.nota(TONICA * C.r[d] * Math.pow(2, o), 0.14, 0);
    if (key === 'pn' || key === 'star' || key === 'moon') snd.nota(TONICA * C.r[(d + 2) % 5] * Math.pow(2, o), 0.09, 0.2);          // un accordo per i momenti grandi
  }

  // ------------------------------------------------------------------------------------- la scheda
  _card() {
    const box = this.cardEl; if (!box) return; box.innerHTML = '';
    const sun = this.tab === 'sun', st = this.st, info = sun ? D.INFO[st.ph] : stageOf(this.u.origin);
    this.box.style.setProperty('--hue', info.hue);
    this.nameEl = el('b', { class: 'sl-name' }, tr(info.name));
    this.timeEl = el('div', { class: 'sl-time' });
    this.dotEl = el('i', { class: 'sl-dot' });
    box.append(el('div', { class: 'sl-h' }, this.dotEl, this.nameEl), this.timeEl);
    if (sun) {
      this.sv = {};
      const tile = (k, label) => { const v = el('span', { class: 'sl-sv' }), s = el('span', { class: 'sl-ss' }); this.sv[k] = [v, s]; return el('div', { class: 'sl-stat' }, el('span', { class: 'sl-sk' }, label), v, s); };
      box.append(el('div', { class: 'sl-stats' }, tile('R', T('Raggio', 'Radius')), tile('L', T('Luce', 'Light')), tile('T', T('Superficie', 'Surface')), tile('M', T('Massa', 'Mass'))));
      this.pf = {};
      const fates = el('div', { class: 'sl-fates', 'aria-label': T('I pianeti', 'The planets') });
      for (const p of D.PLANETS) { const c = el('span', { class: 'sl-pf' }, el('i', { style: `background:hsl(${p.hue},${p.sat}%,${p.lum}%)` }), tr(p.name)); this.pf[p.id] = c; fates.append(c); }
      box.append(fates);
    } else {
      this.facts = el('div', { class: 'sl-stats sl-facts' });
      box.append(this.facts);
    }
    this.blurbEl = el('p', { class: 'sl-blurb' }, tr(sun ? info.blurb : info.text));
    box.append(this.blurbEl);
    box.append(el('div', { class: 'sl-word' }, el('span', { class: 'sl-wl' }, T('Da dove viene la parola', 'Where the word comes from')), el('span', {}, tr(info.word))));
    if (sun) { this.earthEl = el('p', { class: 'sl-earth-t' }); box.append(el('div', { class: 'sl-earth' }, el('span', { class: 'sl-ei', html: ICONS.globe }), el('div', {}, el('span', { class: 'sl-wl' }, T('E sulla Terra?', 'And on Earth?')), this.earthEl))); this._earthTxt = ''; }
    else this._factsFor(info);
    if (this.app.rigel) this.app.rigel._syncButtons();
  }
  _factsFor(info) {
    const box = this.facts; if (!box) return; box.innerHTML = '';
    for (const [k, v] of info.facts) box.append(el('div', { class: 'sl-stat wide' }, el('span', { class: 'sl-sk' }, tr(k)), el('span', { class: 'sl-sv' }, tr(v))));
  }
  _dyn() {
    if (!this.timeEl) return;
    const lang = getLang();
    if (this.tab === 'sun') {
      const st = this.st, c = starColor(st.T);
      this.timeEl.textContent = whenSun(st);
      this.dotEl.style.background = rgb(c); this.dotEl.style.color = rgb(c);
      const km = st.R * 695700, big = st.R < 0.3;
      this.sv.R[0].textContent = `${fmtR(st.R)} R☉`; this.sv.R[1].textContent = big ? `${nf(Math.round(km / 100) * 100, 0)} km` : `${nf(st.rAU, st.rAU < 0.1 ? 3 : 2)} ${lang === 'it' ? 'UA' : 'AU'}`;
      this.sv.L[0].textContent = `${fmtL(st.L)} L☉`; this.sv.L[1].textContent = st.L < 0.001 ? T('quasi buio', 'almost dark') : st.L >= 1.05 ? T('più luminoso', 'brighter') : st.L <= 0.95 ? T('più debole', 'fainter') : T('come oggi', 'as today');
      this.sv.T[0].textContent = `${fmtT(st.T)} K`; this.sv.T[1].textContent = st.T > 7500 ? T('bianco-azzurra', 'blue-white') : st.T > 5600 ? T('giallo-bianca', 'yellow-white') : st.T > 4200 ? T('arancione', 'orange') : T('rossa', 'red');
      this.sv.M[0].textContent = `${nf(st.M, 2)} M☉`; this.sv.M[1].textContent = st.M < 1 ? `−${nf((1 - st.M) * 100, 0)}%` : T('tutta', 'all of it');
      for (const p of D.PLANETS) this.pf[p.id].classList.toggle('x', !D.alive(p, st.u));
      const e = tr(D.earthLine(st)); if (e !== this._earthTxt) { this._earthTxt = e; this.earthEl.textContent = e; }
    } else {
      const u = this.u.origin, info = stageOf(u), ago = agoAt(u);
      this.timeEl.textContent = T(`${nf(ago, 3)} miliardi di anni fa`, `${nf(ago, 3)} billion years ago`);
      this.dotEl.style.background = `hsl(${info.hue} 75% 62%)`; this.dotEl.style.color = `hsl(${info.hue} 75% 62%)`;
    }
  }

  // ------------------------------------------------------------------------------------- la voce
  _stopVoice() { const rg = this.app.rigel; if (rg && rg.speaking && rg._cur && rg._cur.id === 'sunlife') rg.stop(); }
  _listen() {
    const rg = this.app.rigel; if (!rg || !rg.supported) return;
    if (rg.speaking && rg._cur && rg._cur.id === 'sunlife') { rg.stop(); return; }
    this.playing = false; this._controls();
    const all = [this.nameEl, this.timeEl, this.blurbEl]; if (this.tab === 'sun' && this.earthEl) all.push(this.earthEl);
    const make = (nodes) => { const list = [], owner = []; nodes.forEach((n, ni) => { for (const x of parts(n.textContent)) { list.push(x); owner.push(ni); } }); return { nodes, list, owner }; };
    // si leggono il nome e il testo della fase (le sole parole fisse, registrate); «quanto tempo fa» e «la Terra, qui» cambiano a ogni istante e non hanno voce
    const r = make([this.nameEl, this.blurbEl]);
    const mark = (idx) => { all.forEach((n) => n.classList.remove('rg-read')); if (idx >= 0 && r.nodes[r.owner[idx]]) r.nodes[r.owner[idx]].classList.add('rg-read'); };
    rg.say(r.list, { id: 'sunlife', hl: mark }).then((ok) => { if (!ok) mark(-1); });
  }

  // ------------------------------------------------------------------------------------- ciclo
  _loop(t) {
    if (!this.panel) return;
    this.raf = requestAnimationFrame((u) => this._loop(u));
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t; this.ts += dt;
    if (this.app.sound && this.app.paused) this.app.sound.frame(dt);          // con la scena ferma l'atmosfera del suono respira lo stesso
    if (this.playing) {
      const u = this.u[this.tab] + dt / SPAN[this.tab];
      if (u >= 1) { this.playing = false; this._setU(1); this._controls(); } else this._setU(u);
    }
    if (this.cv) this._draw();
  }
  _draw() {
    const cv = this.cv, c = cv.getContext('2d'), W = this.W, H = this.H, dpr = this.dpr || 1;
    if (!W) { this._size(); return; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.tab === 'origin') { this.scene.lang = getLang(); this.scene.draw(c, W, H, this.u.origin, this.ts); return; }
    c.clearRect(0, 0, W, H); this._drawSun(c, W, H);
  }

  _drawSun(c, W, H) {
    const st = this.st, ts = this.ts, lang = getLang(), meterH = 50, areaH = H - meterH;
    const cx = W / 2, cy = areaH / 2 + 2, rad = Math.min(W, areaH) / 2 - 8;
    const V = (1.22 * 1.524 / st.M) / this.zoom, k = rad / V, col = starColor(st.T);
    // sfondo: qualche stella lontana, ferma
    for (let i = 0; i < 46; i++) { const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * W, y = (Math.sin(i * 53.3 + 1) * 0.5 + 0.5) * areaH; c.fillStyle = `rgba(210,225,255,${0.12 + 0.3 * ((i * 37) % 10) / 10})`; c.fillRect(x, y, 1.2, 1.2); }
    // la nebulosa, dietro a tutto
    if (st.ph === 'pn') this._drawNebula(c, cx, cy, rad, st);
    // la zona abitabile
    if (st.ph !== 'pn' && st.ph !== 'wd' && st.L > 0.15) {
      const h = D.hz(st.L), ri = h.inner * k, ro = h.outer * k;
      if (ri < rad * 1.4) {
        c.save(); c.beginPath(); c.arc(cx, cy, rad * 1.02, 0, TAU); c.clip();
        c.beginPath(); c.arc(cx, cy, ro, 0, TAU); c.arc(cx, cy, Math.max(0, ri), 0, TAU, true); c.fillStyle = 'rgba(90,230,150,.13)'; c.fill('evenodd');
        c.lineWidth = 1; c.strokeStyle = 'rgba(120,245,175,.4)'; c.setLineDash([2, 4]); c.beginPath(); c.arc(cx, cy, ri, 0, TAU); c.stroke(); c.beginPath(); c.arc(cx, cy, ro, 0, TAU); c.stroke(); c.setLineDash([]);
        c.restore();
        // il nome sta nell'angolo, come in una legenda: dentro l'anello la Terra ci passava sopra a ogni giro
        if (W > 300 && ri < rad) { const y = areaH - 6; c.fillStyle = 'rgba(90,230,150,.2)'; c.fillRect(16, y - 8, 9, 9); c.strokeStyle = 'rgba(120,245,175,.6)'; c.setLineDash([2, 2]); c.strokeRect(16, y - 8, 9, 9); c.setLineDash([]); c.fillStyle = 'rgba(150,250,190,.85)'; c.font = '600 10px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText(lang === 'en' ? 'habitable zone' : 'zona abitabile', 30, y); }
      }
    }
    // le orbite
    for (const p of D.PLANETS) {
      const a = D.planetA(p, st), r = a * k, alive = D.alive(p, st.u);
      if (r > rad * 1.03) continue;
      c.lineWidth = 1; c.strokeStyle = alive ? 'rgba(170,190,255,.2)' : 'rgba(255,120,100,.14)'; if (!alive) c.setLineDash([2, 5]); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); c.setLineDash([]);
    }
    // la stella
    const pulse = st.ph === 'agb' ? 1 + 0.05 * Math.sin(ts * 2.4) + 0.025 * Math.sin(ts * 5.3) : 1;
    const Rpx = Math.max(st.rAU * k * pulse, st.ph === 'wd' ? 1.8 : 2.6);
    this._drawStar(c, cx, cy, Rpx, st, col, ts);
    // i pianeti
    const alive = {}, nomi = [];
    for (const p of D.PLANETS) {
      const a = D.planetA(p, st), r = a * k, al = D.alive(p, st.u); alive[p.id] = al;
      if (!al || r > rad * 1.03) continue;
      const th = 0.6 + D.PLANETS.indexOf(p) * 1.3 + ts * TAU / (9 * Math.pow(a, 1.5) / Math.sqrt(st.M)), x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r;
      c.fillStyle = `hsl(${p.hue},${p.sat}%,${p.lum}%)`; c.beginPath(); c.arc(x, y, p.px, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x - p.px * 0.3, y - p.px * 0.3, p.px * 0.4, 0, TAU); c.fill();
      if (W > 300 && (p.id === 'earth' || p.id === 'mars' || p.id === 'jupiter' || r > 28)) nomi.push([['earth', 'mars'].indexOf(p.id) + 1 || 3, p.id, tr(p.name), x + p.px + 4, y - p.px - 2]);
    }
    // i nomi: quando due si incontrano resta il più importante (la Terra, poi Marte) e l'altro si spegne finché è passato
    const vivi = this._nomi || (this._nomi = {}), messi = []; c.font = '600 10px system-ui, sans-serif'; c.textAlign = 'left';
    for (const [, id, t, x, y] of nomi.sort((a, b) => a[0] - b[0])) {
      const q = [x - 5, y - 13, x + c.measureText(t).width + 5, y + 6], urta = messi.some((o) => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1]);
      vivi[id] = clamp((vivi[id] ?? 1) + (urta ? -0.25 : 0.08), 0, 1); if (!urta) messi.push(q);
      if (vivi[id] > 0) { c.fillStyle = `rgba(232,238,252,${0.85 * vivi[id]})`; c.fillText(t, x, y); }
    }
    // un lampo quando un pianeta viene inghiottito (solo se il cursore scorre piano: se si salta non ha senso)
    if (this.prevAlive && this._prevU !== undefined && Math.abs(st.u - this._prevU) < 0.02) {
      for (const p of D.PLANETS) if (this.prevAlive[p.id] && !alive[p.id]) this.flashes.push({ x: cx, y: cy, r0: D.planetA(p, st) * k, t: 0, hue: p.hue });
    }
    this.prevAlive = alive; this._prevU = st.u;
    for (const f of this.flashes) { f.t += 0.03; c.strokeStyle = `rgba(255,190,120,${Math.max(0, 0.8 - f.t)})`; c.lineWidth = 2.2; c.beginPath(); c.arc(f.x, f.y, f.r0 + f.t * 60, 0, TAU); c.stroke(); }
    this.flashes = this.flashes.filter((f) => f.t < 0.8);
    this._drawMeter(c, W, H - meterH + 4, meterH - 6, st, alive);
  }

  _drawStar(c, x, y, R, st, col, ts) {
    // bagliore: più luce, più largo
    const gl = R * 1.9 + 8 + 5 * Math.log10(1 + st.L);
    const g = c.createRadialGradient(x, y, R * 0.6, x, y, gl); g.addColorStop(0, rgb(col, 0.5)); g.addColorStop(0.35, rgb(col, 0.16)); g.addColorStop(1, rgb(col, 0));
    c.fillStyle = g; c.fillRect(x - gl, y - gl, gl * 2, gl * 2);
    if (st.ph === 'wd') { const f = clamp((Math.log10(st.L) + 4.5) / 6, 0, 1); const hr = 5 + 14 * f; const hg = c.createRadialGradient(x, y, 0, x, y, hr); hg.addColorStop(0, rgb([235, 245, 255], 0.9)); hg.addColorStop(1, rgb(col, 0)); c.fillStyle = hg; c.fillRect(x - hr, y - hr, hr * 2, hr * 2); }
    c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip();
    const lg = c.createRadialGradient(x - R * 0.2, y - R * 0.2, R * 0.05, x, y, R); lg.addColorStop(0, rgb(shade(col, 1.08))); lg.addColorStop(0.72, rgb(col)); lg.addColorStop(1, rgb(shade(col, 0.66)));
    c.fillStyle = lg; c.fillRect(x - R, y - R, R * 2, R * 2);
    // le celle di convezione: nelle giganti sono enormi e lente
    if (R > 16) {
      for (let i = 0; i < 16; i++) {
        const a = i * 2.399 + ts * (0.05 + 0.03 * (i % 4)), d = (0.12 + 0.78 * (((i * 7) % 10) / 10)) * R, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, r = R * (0.16 + 0.14 * ((i * 3) % 5) / 5);
        const bright = i % 2 === 0, bg = c.createRadialGradient(cx, cy, 0, cx, cy, r); bg.addColorStop(0, bright ? 'rgba(255,230,190,.22)' : 'rgba(60,10,0,.26)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = bg; c.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    }
    c.restore();
  }
  _drawNebula(c, cx, cy, rad, st) {
    const s = st.s, r = rad * (0.18 + 1.0 * Math.pow(s, 0.65)), a = 0.92 * (1 - ss(0.82, 1, s));
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a;
    const g = c.createRadialGradient(cx, cy, r * 0.35, cx, cy, r); g.addColorStop(0, 'rgba(40,160,190,0)'); g.addColorStop(0.55, 'rgba(70,225,200,.34)'); g.addColorStop(0.78, 'rgba(235,90,150,.4)'); g.addColorStop(1, 'rgba(235,90,150,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    const g2 = c.createRadialGradient(cx, cy, 0, cx, cy, r * 0.5); g2.addColorStop(0, 'rgba(120,200,255,.28)'); g2.addColorStop(1, 'rgba(120,200,255,0)'); c.fillStyle = g2; c.beginPath(); c.arc(cx, cy, r * 0.5, 0, TAU); c.fill();
    c.restore();
  }
  // il metro dei raggi, in scala logaritmica: dove sta il Sole rispetto alle orbite dei pianeti
  _drawMeter(c, W, y0, h, st, alive) {
    const x0 = 16, x1 = W - 16, lo = Math.log(0.005), hi = Math.log(700), X = (R) => x0 + (Math.log(clamp(R, 0.005, 700)) - lo) / (hi - lo) * (x1 - x0), ay = y0 + h * 0.5;
    const it = getLang() === 'it';
    c.lineWidth = 1; c.strokeStyle = 'rgba(180,200,255,.3)'; c.beginPath(); c.moveTo(x0, ay); c.lineTo(x1, ay); c.stroke();
    c.font = '9.5px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(200,215,245,.6)';
    for (const [v, l] of [[0.01, '0,01'], [0.1, '0,1'], [1, '1'], [10, '10'], [100, '100']]) { c.beginPath(); c.moveTo(X(v), ay - 3); c.lineTo(X(v), ay + 3); c.stroke(); c.fillText(it ? l : l.replace(',', '.'), X(v), ay + 15); }
    c.textAlign = 'left'; c.fillText(it ? 'raggio in R☉ (scala logaritmica)' : 'radius in R☉ (logarithmic scale)', x0, ay - 15);       // sopra la linea, a sinistra: sotto toccava i numeri e usciva dal disegno
    // le orbite dei pianeti (in raggi solari)
    for (const p of D.PLANETS) {
      const Ra = D.planetA(p, st) / D.AU_R; if (Ra > 700) continue; const x = X(Ra);
      c.fillStyle = `hsl(${p.hue},${p.sat}%,${p.lum}%)`; c.globalAlpha = alive[p.id] ? 1 : 0.28; c.fillRect(x - 1.2, ay - 11, 2.4, 9); c.globalAlpha = 1;
    }
    // la Terra: raggio vero (un puntino a sinistra), per il confronto con la nana bianca
    c.fillStyle = 'hsl(208,82%,62%)'; c.beginPath(); c.arc(X(D.R_EARTH), ay, 2, 0, TAU); c.fill();
    // il Sole adesso
    const sx = X(st.R), col = starColor(st.T), g = c.createRadialGradient(sx, ay, 0, sx, ay, 11); g.addColorStop(0, rgb(col, 1)); g.addColorStop(0.4, rgb(col, 0.45)); g.addColorStop(1, rgb(col, 0));
    c.fillStyle = g; c.fillRect(sx - 11, ay - 11, 22, 22); c.fillStyle = rgb(shade(col, 1.05)); c.beginPath(); c.arc(sx, ay, 3.6, 0, TAU); c.fill();
  }
}
