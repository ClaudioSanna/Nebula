// Laboratorio delle orbite: pochi corpi veri (o inventati) che si attraggono, visti dall'alto. Ogni orbita ha la sua nota, presa dalla stessa scala del resto di
// Kosmico: più il giro è breve, più la nota è acuta. Sposta un pianeta e senti scendere o salire la nota; trova le risonanze (2:1 è un'ottava, 3:2 una quinta).
// La fisica è in orbit.js (provata a parte), i sistemi in labdata.js. Qui: disegno, tocco, note, testi.
import { el } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { pill } from './kit.js';
import { armonia, fedele, risonanze, nomeNota, TONICA, SCALE } from './harmony.js';
import { Sim, fromElements, elements, ellipse, TAU, INTERVALLI } from './orbit.js';
import { PRESETS, byId, HUES, PLANET_MASS } from './labdata.js';

const S = (it, en) => ({ it, en });
const T = (it, en) => (getLang() === 'it' ? it : en);
const SPEEDS = [0.25, 0.5, 1, 2, 4];
const HEAVY = 400;                  // «pianeti pesanti»: masse moltiplicate (la Terra ×400 pesa come Giove)
const MAX_BODIES = 10;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const num = (x, d = 2) => x.toLocaleString(getLang() === 'it' ? 'it-IT' : 'en-GB', { maximumFractionDigits: d, minimumFractionDigits: 0 });

export class Lab {
  constructor(app) {
    this.app = app; this.sim = new Sim(); this.P = PRESETS[0];
    this.speed = 1; this.playing = true; this.mode = 'move'; this.heavy = false; this.rhythm = 4; this.zoom = 1;
    this.sel = null; this.drag = null; this.trails = new Map(); this.res = []; this.rate = 1;
    this.panel = null; this.cv = null; this.raf = 0; this.last = 0; this.tuneT = 0; this.infoT = 0; this.scrubT = 0; this.nAdded = 0;
    onLang(() => { if (this.panel) { this._chips(); this._controls(); this._info(true); } });
    app.on('audio', () => { if (this.panel && this._suonava !== app.sound.on) this._controls(); });
  }
  get active() { return !!this.panel; }

  // ------------------------------------------------------------------------------------- apertura
  open(id) {
    const app = this.app;
    if (this.panel) this.panel.close();
    this._suono = app.sound ? app.sound.prestito() : null;       // la musica accesa da qui si spegne chiudendo
    this.panel = app.panels.open({
      id: 'lab', title: S('Laboratorio delle orbite', 'Orbit lab'), sub: S('Sposta un pianeta e ascolta come cambia la musica', 'Move a planet and hear how the music changes'), icon: 'orbit', hue: 190, cls: 'lab',
      onClose: () => this._close(),
      build: (box, p) => { p.head.lastChild.before(app.mixer.tasto()); this._build(box, id); },
    });
    app.paused = true;                                   // la scena 3D si ferma: tutta la forza del telefono va al laboratorio
    if (app.sound && app.sound.setQuiet) app.sound.setQuiet(true);   // le note del pianeta che stavi guardando tacciono: qui suonano solo quelle del laboratorio
  }
  _close() {
    cancelAnimationFrame(this.raf); this.raf = 0;
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    this.panel = null; this.cv = null; this.drag = null;
    const app = this.app; app.paused = false; app.last = 0;
    if (this._suono) { this._suono(); this._suono = null; }
    if (app.sound && app.sound.setQuiet) app.sound.setQuiet(false);
  }

  _build(box, id) {
    this.box = box;
    this.chipsEl = el('div', { class: 'lab-chips', role: 'tablist' });
    this.cv = el('canvas', { class: 'lab-cv', role: 'img', 'aria-label': tr(S('Orbite viste dall’alto', 'Orbits seen from above')) });
    this.hint = el('div', { class: 'lab-hint' });
    this.zoomEl = el('div', { class: 'lab-zoom' },
      el('button', { class: 'ib small', 'aria-label': T('Riduci', 'Zoom out'), html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 12h12"/></svg>', onclick: () => { this.zoom = clamp(this.zoom / 1.25, 0.3, 5); } }),
      el('button', { class: 'ib small', 'aria-label': T('Ingrandisci', 'Zoom in'), html: ICONS.plus, onclick: () => { this.zoom = clamp(this.zoom * 1.25, 0.3, 5); } }));
    this.stage = el('div', { class: 'lab-stage' }, this.cv, this.hint, this.zoomEl);
    this.infoEl = el('div', { class: 'lab-info' });
    this.ctlEl = el('div', { class: 'lab-ctl' });
    this.noteEl = el('p', { class: 'kp-note' });
    box.append(this.chipsEl, this.stage, this.infoEl, this.ctlEl, this.noteEl);
    this._bindPointer();
    this._ro = new ResizeObserver(() => this._size()); this._ro.observe(this.stage);
    this.load(id || (this.P && this.P.id) || 'solare');
    this.last = performance.now(); this.raf = requestAnimationFrame((t) => this._loop(t));
  }
  _size() {
    const cv = this.cv; if (!cv) return;
    const r = this.stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.W = Math.max(120, r.width); this.H = Math.max(120, r.height); this.dpr = dpr;
    cv.width = Math.round(this.W * dpr); cv.height = Math.round(this.H * dpr);
  }

  // ------------------------------------------------------------------------------------- un sistema
  load(id) {
    const P = this.P = byId(id), sim = this.sim;
    sim.clear(); sim.eps = P.fixed ? 0.01 : 0.002; this.trails.clear(); this.sel = null; this.drag = null; this.zoom = 1; this.nAdded = 0;
    this.heavy = false; this.rhythm = P.rhythm; this._pluckAt = new Map();
    const Mc = P.Mc;
    for (const d of P.bodies) {
      const st = d.state || (d.orbit ? fromElements(Mc, d.orbit.a, d.orbit.e || 0, d.orbit.w || 0, d.orbit.M0 || 0, d.orbit.dir || 1) : { x: 0, y: 0, vx: 0, vy: 0 });
      const b = sim.add({ id: d.id, name: d.name, hue: d.hue, sat: d.sat ?? 80, r: d.r, star: !!d.star, glow: d.glow !== false, comet: !!d.comet, m: d.m, m0: d.m, play: P.fixed ? true : !d.star, dir: d.orbit && d.orbit.dir || 1, ...st });
      b.sec = null; b.flash = 0; b.f = null;
    }
    sim.recenter();
    // il passo del tempo: il corpo più veloce compie un giro in `pace` secondi reali
    let Tfast = Infinity;
    if (P.fixed) Tfast = 6.32591398;
    else for (const b of sim.bodies) if (b.play) { const el = elements(sim.centerMass(), b.x, b.y, b.vx, b.vy); if (el.bound) Tfast = Math.min(Tfast, el.T); }
    this.rate = isFinite(Tfast) ? Tfast / P.pace : 1;
    this.retune(); this._chips(); this._controls(); this._info(true); this._hintText();
    if (this.noteEl) this._noteText();
  }
  restart() { this.load(this.P.id); }

  // ------------------------------------------------------------------------------------- note
  colore() { return (this.app.sound && this.app.sound.S.soundColor) || 'luminoso'; }
  fixedFreq(i) { const C = SCALE[this.colore()] || SCALE.luminoso, d = this.P.fixed[i % this.P.fixed.length]; return TONICA * C.r[d] * 2; }
  circVel(b) {
    const Mc = this.sim.centerMass(), r = Math.hypot(b.x, b.y) || 1, vc = Mc > 0 ? Math.sqrt(Mc / r) : 0;
    return { vx: -b.dir * vc * b.y / r, vy: b.dir * vc * b.x / r };
  }
  retune() {
    const play = this.sim.bodies.filter((b) => b.play), P = this.P, S_ = this.app.sound ? this.app.sound.S : {};
    for (const b of play) b.f = null;
    this.res = [];
    if (P.fixed) { play.forEach((b, i) => { b.f = this.fixedFreq(i); }); return; }
    const Mc = this.sim.centerMass(), list = [];
    for (const b of play) {
      const v = b.held ? this.circVel(b) : b;
      const e = elements(Mc, b.x, b.y, v.vx, v.vy); b.el = e;
      if (e.bound && e.T < 1e7) list.push({ b, T: e.T });
    }
    if (!list.length) return;
    const fo = list.map((x) => 1 / x.T), notes = S_.soundTune === 'fedele' ? fedele(fo) : armonia(fo, { colore: this.colore() });
    list.forEach((x, i) => { x.b.f = notes[i].f; });
    this.res = risonanze(list.map((x) => x.T), { tol: P.tol || 0.008 }).map((r) => ({ a: list[r.i].b, b: list[r.j].b, p: r.p, q: r.q }));
  }
  pluck(b, soft = 1) {
    const snd = this.app.sound; if (!b.f) return;
    const now = performance.now(), prev = this._pluckAt.get(b.id) || 0; if (now - prev < 70) return; this._pluckAt.set(b.id, now);
    b.flash = 1;
    if (snd && snd.on) snd.nota(b.f, 0.16 * soft / Math.sqrt(Math.max(1, this.sim.bodies.filter((x) => x.play).length / 3)), clamp(b.x / this.P.view, -1, 1) * 0.6);
  }

  // ------------------------------------------------------------------------------------- ciclo
  _loop(t) {
    if (!this.panel) return;
    this.raf = requestAnimationFrame((u) => this._loop(u));
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    if (this.app.sound && this.app.paused) this.app.sound.frame(dt);          // con la scena ferma, l'atmosfera del suono respira lo stesso
    if (this.playing && !this.drag) this._advance(dt);
    for (const b of this.sim.bodies) b.flash = Math.max(0, b.flash - dt * 2.6);
    const dr = this.drag;
    if (dr && dr.mode === 'move' && dr.dirty) { const t = performance.now(); if (t - this.scrubT > 80) { this.scrubT = t; dr.dirty = false; const f0 = dr.b.f; this.retune(); if (dr.b.f && dr.b.f !== f0) this.pluck(dr.b, 0.8); } }
    this.tuneT += dt; if (this.tuneT > 1.5) { this.tuneT = 0; this.retune(); }
    this.infoT += dt; if (this.infoT > (dr ? 0.12 : 0.3)) { this.infoT = 0; this._info(false); }
    if (this.cv) this._draw();
  }
  _advance(dt) {
    const sim = this.sim, K = this.rhythm, P = this.P, B = sim.bodies;
    const before = B.map((b) => ({ x: b.x, y: b.y }));
    sim.advance(dt * this.rate * this.speed, 800);
    for (let i = 0; i < B.length; i++) {
      const b = B[i]; if (!b.play || b.held) continue;
      // traccia
      let tr_ = this.trails.get(b.id); if (!tr_) { tr_ = []; this.trails.set(b.id, tr_); }
      const l = tr_[tr_.length - 1]; if (!l || Math.hypot(l[0] - b.x, l[1] - b.y) > P.view * 0.012) { tr_.push([b.x, b.y]); if (tr_.length > 150) tr_.shift(); }
      // note: un colpo a ogni raggio attraversato
      if (P.trigger === 'axis') { if (before[i].x * b.x < 0) this.pluck(b); continue; }
      const th = (Math.atan2(b.y, b.x) + TAU) % TAU, s = th * K / TAU, p = b.sec;
      if (p !== null && (Math.floor(s) !== Math.floor(p) || Math.abs(s - p) > K * 0.5)) this.pluck(b);
      b.sec = s;
    }
    // chi è caduto nella stella o è partito per sempre
    const stars = B.filter((b) => b.star);
    for (const b of [...B]) {
      if (b.star || b.held) continue;
      let gone = null;
      for (const s of stars) if (Math.hypot(b.x - s.x, b.y - s.y) < P.rmin * 0.45) gone = T('è caduto nella stella', 'fell into the star');
      if (!gone && !P.fixed && Math.hypot(b.x, b.y) > P.view * 4) gone = T('se n’è andato per sempre', 'has gone away for good');
      if (!gone && P.fixed && Math.hypot(b.x, b.y) > P.view * 6) gone = T('si è perso nel buio', 'has been lost in the dark');
      if (gone) { this._remove(b, gone); }
    }
  }
  _remove(b, why) {
    const sim = this.sim; sim.bodies = sim.bodies.filter((x) => x !== b); this.trails.delete(b.id);
    if (this.sel === b) this.sel = null;
    if (why) this.app.panels.toast(`${tr(b.name)} ${why}`, 2600);
    this.retune(); this._info(true); this._controls();
  }

  // ------------------------------------------------------------------------------------- tocco
  _scale() { return (Math.min(this.W, this.H) / 2 - 16) / this.P.view * this.zoom; }
  _toWorld(px, py) { const s = this._scale(); return { x: (px - this.W / 2) / s, y: -(py - this.H / 2) / s }; }
  _hit(px, py) {
    const s = this._scale(); let best = null, bd = 34;
    for (const b of this.sim.bodies) { if (!b.play) continue; const d = Math.hypot(this.W / 2 + b.x * s - px, this.H / 2 - b.y * s - py); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  _bindPointer() {
    const cv = this.cv, pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => {
      const p = pos(e), b = this.mode === 'add' ? null : this._hit(p.x, p.y);
      if (this.mode === 'add') { this._addAt(p); return; }
      if (!b) { if (this.sel) { this.sel = null; this._info(true); this._controls(); } return; }
      cv.setPointerCapture(e.pointerId);
      this.sel = b; this.drag = { b, mode: this.mode, v0: { vx: b.vx, vy: b.vy }, ox: p.x, oy: p.y, moved: false, ptr: p };
      b.held = true; if (this.mode === 'launch') { b.vx = 0; b.vy = 0; }
      this._info(true); this._controls(); this._hintText();
    });
    cv.addEventListener('pointermove', (e) => {
      const d = this.drag; if (!d) return; const p = pos(e); d.ptr = p;
      if (Math.hypot(p.x - d.ox, p.y - d.oy) > 4) d.moved = true;
      if (d.mode === 'move') {
        const w = this._toWorld(p.x, p.y), r = Math.hypot(w.x, w.y), P = this.P;
        if (P.fixed) { d.b.x = w.x; d.b.y = w.y; }
        else { const k = clamp(r, P.rmin, P.view * 3) / (r || 1); d.b.x = w.x * k; d.b.y = w.y * k; }
        d.dirty = true;     // il ciclo riaccorda (al più ogni 80 ms): scivola in fuori e senti scendere le note
      }
    });
    const end = (e) => {
      const d = this.drag; if (!d) return;
      const b = d.b, lv = d.mode === 'launch' ? this._launchV(b) : null;
      this.drag = null; b.held = false;
      if (d.mode === 'move') {
        if (this.P.fixed) { b.vx = d.v0.vx; b.vy = d.v0.vy; }
        else { const v = this.circVel(b); b.vx = v.vx; b.vy = v.vy; }
        if (d.moved) { this.trails.delete(b.id); this.sim.recenter(); }
      } else {
        if (Math.hypot(d.ptr.x - d.ox, d.ptr.y - d.oy) < 6) { b.vx = d.v0.vx; b.vy = d.v0.vy; }
        else { b.vx = lv.vx; b.vy = lv.vy; this.trails.delete(b.id); b.sec = null; }
      }
      b.sec = null; this.retune(); this._info(true); this._controls(); this._hintText();
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }
  // 70 pixel di freccia = la velocità di un'orbita circolare in quel punto
  _vRef(b) { const Mc = this.sim.centerMass(), r = Math.hypot(b.x, b.y); return Mc > 0 ? Math.sqrt(Mc / Math.max(r, this.P.rmin)) : 0.6; }
  _addAt(p) {
    const sim = this.sim, P = this.P;
    if (sim.bodies.length >= MAX_BODIES) { this.app.panels.toast(T('Basta così: più di così non ci sta.', 'That is enough: there is no room for more.')); this.mode = 'move'; this._controls(); this._hintText(); return; }
    const w = this._toWorld(p.x, p.y), r = Math.hypot(w.x, w.y), k = clamp(r, P.rmin, P.view * 3) / (r || 1);
    const n = ++this.nAdded + 1, hue = HUES[(sim.bodies.length) % HUES.length];
    const b = sim.add({ id: 'u' + n + '_' + Math.floor(Math.random() * 1e4), name: S('Pianeta ' + n, 'Planet ' + n), hue, sat: 78, r: 4.4, star: false, glow: true, comet: false, m: PLANET_MASS, m0: PLANET_MASS * (this.heavy ? 1 : 1), play: true, dir: 1, x: w.x * k, y: w.y * k, vx: 0, vy: 0 });
    if (this.heavy) b.m = b.m0 * HEAVY;
    const v = this.circVel(b); b.vx = v.vx; b.vy = v.vy; b.sec = null; b.flash = 1; b.held = false;
    this.sel = b; this.mode = 'move'; this.retune(); this.pluck(b); this._info(true); this._controls(); this._hintText();
  }

  // ------------------------------------------------------------------------------------- disegno
  _draw() {
    const cv = this.cv, c = cv.getContext('2d'), W = this.W, H = this.H, dpr = this.dpr || 1, P = this.P, sim = this.sim;
    if (!W) { this._size(); return; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const s = this._scale(), cx = W / 2, cy = H / 2, X = (x) => cx + x * s, Y = (y) => cy - y * s;
    // sfondo: anelli di distanza e raggi delle note
    c.lineWidth = 1; c.strokeStyle = 'rgba(160,180,255,.07)';
    const step = P.view > 8 ? 2 : 1;
    for (let r = step; r <= P.view * 1.6; r += step) { c.beginPath(); c.arc(cx, cy, r * s, 0, TAU); c.stroke(); }
    c.strokeStyle = 'rgba(160,180,255,.08)';
    if (P.trigger === 'axis') { c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, H); c.stroke(); }
    else { const K = this.rhythm, R = Math.hypot(W, H); for (let k = 0; k < K; k++) { const a = k * TAU / K; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R); c.stroke(); } }
    // orbite osculanti
    const Mc = sim.centerMass();
    for (const b of sim.bodies) {
      if (!b.play || P.fixed) continue;
      const v = b.held ? (this.drag && this.drag.mode === 'launch' ? this._launchV(b) : this.circVel(b)) : b;
      const e = elements(Mc, b.x, b.y, v.vx, v.vy), pts = ellipse(e), sel = this.sel === b;
      if (!pts) { if (sel && b.held) this._drawOpen(c, b, X, Y); continue; }
      c.beginPath(); pts.forEach((q, i) => { i ? c.lineTo(X(q[0]), Y(q[1])) : c.moveTo(X(q[0]), Y(q[1])); });
      c.strokeStyle = `hsla(${b.hue},${b.sat}%,70%,${sel ? 0.7 : 0.2})`; c.lineWidth = sel ? 1.6 : 1; if (sel && b.held) c.setLineDash([5, 4]); c.stroke(); c.setLineDash([]);
    }
    // scie
    for (const b of sim.bodies) {
      const tl = this.trails.get(b.id); if (!tl || tl.length < 2) continue;
      for (let i = 1; i < tl.length; i++) { c.strokeStyle = `hsla(${b.hue},${b.sat}%,72%,${(i / tl.length) * 0.55})`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(X(tl[i - 1][0]), Y(tl[i - 1][1])); c.lineTo(X(tl[i][0]), Y(tl[i][1])); c.stroke(); }
    }
    // freccia di lancio
    if (this.drag && this.drag.mode === 'launch') {
      const d = this.drag, b = d.b, x = X(b.x), y = Y(b.y), w = this._arrow(b), px = x + w.x, py = y + w.y, ok = w.snap === 3;
      if (!P.fixed) {      // due cerchi di riferimento attorno al pianeta: a 70 px la velocità è quella dell'orbita circolare, a 99 px quella di fuga
        c.lineWidth = 1; c.setLineDash([3, 5]); c.strokeStyle = 'rgba(255,230,160,.4)'; c.beginPath(); c.arc(x, y, 70, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(255,150,130,.4)'; c.beginPath(); c.arc(x, y, 99, 0, TAU); c.stroke(); c.setLineDash([]);
        c.font = '600 10px system-ui, sans-serif'; c.textAlign = 'left'; c.fillStyle = 'rgba(255,230,160,.75)'; c.fillText(T('cerchio', 'circle'), x + 52, y - 52);
        c.fillStyle = 'rgba(255,160,140,.8)'; c.fillText(T('fuga', 'escape'), x + 74, y - 74);
      }
      const col = ok ? 'rgba(150,255,205,.98)' : 'rgba(255,230,160,.95)';
      c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(px, py); c.stroke();
      const a = Math.atan2(w.y, w.x); c.beginPath(); c.moveTo(px, py); c.lineTo(px - 10 * Math.cos(a - 0.4), py - 10 * Math.sin(a - 0.4)); c.lineTo(px - 10 * Math.cos(a + 0.4), py - 10 * Math.sin(a + 0.4)); c.closePath(); c.fillStyle = col; c.fill();
    }
    // corpi
    const lang = getLang();
    for (const b of sim.bodies) {
      const x = X(b.x), y = Y(b.y), r = b.r * (b.star ? 1 : Math.min(1.25, 0.85 + 0.15 * this.zoom));
      if (b.star && b.glow) {
        const g = c.createRadialGradient(x, y, 0, x, y, r * 4.2); g.addColorStop(0, `hsla(${b.hue},${b.sat}%,82%,1)`); g.addColorStop(0.25, `hsla(${b.hue},${b.sat}%,62%,.55)`); g.addColorStop(1, `hsla(${b.hue},${b.sat}%,50%,0)`);
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 4.2, 0, TAU); c.fill();
      }
      if (b.comet) {
        const dx = b.x - 0, dy = b.y - 0, d = Math.hypot(dx, dy) || 1, len = clamp(26 / (d * 0.9 + 0.2), 6, 54), tx = x + dx / d * len, ty = y - dy / d * len;
        const g = c.createLinearGradient(x, y, tx, ty); g.addColorStop(0, `hsla(${b.hue},${b.sat}%,80%,.75)`); g.addColorStop(1, `hsla(${b.hue},${b.sat}%,70%,0)`);
        c.strokeStyle = g; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke(); c.lineCap = 'butt';
      }
      if (b.flash > 0.02) { c.strokeStyle = `hsla(${b.hue},${b.sat}%,78%,${b.flash * 0.9})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + (1 - b.flash) * 16 + 2, 0, TAU); c.stroke(); }
      const fill = b.star && b.glow ? `hsl(${b.hue},${b.sat}%,86%)` : `hsl(${b.hue},${b.sat}%,${b.star ? 62 : 64}%)`;
      c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      if (!b.star) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, TAU); c.fill(); }
      if (this.sel === b) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.arc(x, y, r + 7, 0, TAU); c.stroke(); c.setLineDash([]); }
      if (b.play && b.f && W > 300) {
        const nt = nomeNota(b.f, lang); c.font = '600 11px system-ui, sans-serif'; c.fillStyle = `hsla(${b.hue},${Math.max(b.sat, 30)}%,80%,.95)`; c.textAlign = 'left';
        c.fillText(nt.name, x + r + 5, y - r - 3);
      }
    }
  }
  // la freccia di lancio in pixel dello schermo, con due calamite: la direzione si aggancia alla tangente (da lì parte un'orbita che gira attorno alla stella)
  // e la lunghezza ai 70 px (velocità circolare). Così un'orbita circolare è facile da azzeccare anche col dito.
  _arrow(b) {
    const d = this.drag; if (!d) return { x: 0, y: 0, snap: 0 };
    let x = d.ptr.x - d.ox, y = d.ptr.y - d.oy, L = Math.hypot(x, y), snap = 0;
    const r = Math.hypot(b.x, b.y);
    if (L > 24 && r > 1e-6 && !this.P.fixed) {
      const tx = -b.y / r, ty = -b.x / r, c = (x * tx + y * ty) / L;        // tangente in avanti, in coordinate dello schermo (l'asse y va in basso)
      if (Math.abs(c) > 0.985) { const sg = c > 0 ? 1 : -1; x = tx * sg * L; y = ty * sg * L; snap |= 1; }
      if (Math.abs(L - 70) < 5) { const k = 70 / L; x *= k; y *= k; snap |= 2; }
    }
    return { x, y, snap };
  }
  _launchV(b) {
    const d = this.drag; if (!d) return { vx: 0, vy: 0 };
    const a = this._arrow(b), k = this._vRef(b) / 70;
    return { vx: a.x * k, vy: -a.y * k };
  }
  _drawOpen(c, b, X, Y) {
    const txt = T('orbita aperta: se ne andrà', 'open orbit: it will escape');
    c.fillStyle = 'rgba(255,170,150,.95)'; c.font = '600 11px system-ui, sans-serif'; c.textAlign = 'left';
    const w = c.measureText(txt).width;                                             // il testo resta dentro il disegno anche vicino al bordo
    c.fillText(txt, Math.max(8, Math.min(X(b.x) + 10, this.W - w - 8)), Y(b.y) + 16);
  }

  // ------------------------------------------------------------------------------------- testi
  _fmtT(Tsim) {
    const P = this.P; if (!isFinite(Tsim)) return '∞';
    if (!P.time) return num(Tsim, 2);
    const d = Tsim * P.time.k * (P.time.unit === 'y' ? 365.25 : 1), it = getLang() === 'it';
    if (d < 1) return `${num(d * 24, 1)} ${it ? 'ore' : 'hours'}`;
    if (d < 400) return `${num(d, d < 20 ? 2 : 1)} ${it ? (d < 1.5 ? 'giorno' : 'giorni') : 'days'}`;
    return `${num(d / 365.25, d / 365.25 < 20 ? 2 : 1)} ${it ? 'anni' : 'years'}`;
  }
  _fmtLen(r) {
    const P = this.P; if (!P.len) return num(r, 2);
    const x = r * P.len.k, it = getLang() === 'it';
    if (P.len.unit === 'AU') return `${num(x, x < 0.1 ? 4 : 2)} ${it ? 'UA' : 'AU'}`;
    return `${num(Math.round(x), 0)} ${it ? 'mila km' : 'thousand km'}`;
  }
  _hintText() {
    const m = this.mode, it = getLang() === 'it';
    this.hint.textContent = m === 'add' ? (it ? 'Tocca il punto in cui vuoi il nuovo pianeta' : 'Tap where you want the new planet')
      : m === 'launch' ? (it ? 'Trascina da un pianeta e lascia: la freccia è la sua velocità' : 'Drag from a planet and let go: the arrow is its speed')
        : (it ? 'Trascina un pianeta: l’orbita cambia, e con lei la nota' : 'Drag a planet: the orbit changes, and so does its note');
  }
  _noteText() {
    const it = getLang() === 'it', P = this.P;
    this.noteEl.textContent = (it ? 'Con le masse vere i pianeti si disturbano pochissimo e le orbite restano ellissi quasi perfette: «pesanti» le masse crescono di 400 volte, e allora si tirano a vicenda. ' : 'With true masses the planets disturb each other very little and the orbits stay almost perfect ellipses: “heavy” multiplies the masses by 400, and then they pull on one another. ')
      + (P.time ? (it ? 'Tempi e distanze sono quelli veri del sistema; le fasi di partenza sono scelte per la scena.' : 'Times and distances are the system’s true ones; the starting phases are chosen for the scene.') : (it ? 'Qui le unità sono quelle della simulazione (G = 1).' : 'The units here are the simulation’s own (G = 1).'));
  }
  _info(force) {
    const box = this.infoEl; if (!box) return;
    const lang = getLang(), it = lang === 'it', P = this.P, sel = this.sel, sim = this.sim;
    const key = [sel ? sel.id : '', sim.bodies.length, this.res.length, lang, sel && sel.f ? Math.round(sel.f) : 0].join('|');
    if (!force && sel === this._infoSel && this._infoKey === key && !sel) return;
    box.innerHTML = '';
    if (sel) {
      const v = sel.held ? (this.drag && this.drag.mode === 'launch' ? this._launchV(sel) : this.circVel(sel)) : sel;
      const e = P.fixed ? null : elements(sim.centerMass(), sel.x, sel.y, v.vx, v.vy), nt = sel.f ? nomeNota(sel.f, lang) : null;
      const head = el('div', { class: 'lab-h' }, el('i', { class: 'lab-dot', style: `background:hsl(${sel.hue},${sel.sat}%,64%)` }), el('b', {}, tr(sel.name)));
      const rows = [];
      if (!P.fixed && e) {
        rows.push([it ? 'Giro' : 'Orbit', e.bound ? this._fmtT(e.T) : (it ? 'non si chiude' : 'does not close')]);
        rows.push([it ? 'Distanza media' : 'Mean distance', e.bound ? this._fmtLen(e.a) : '—']);
        rows.push([it ? 'Forma' : 'Shape', e.bound ? (e.e < 0.05 ? (it ? 'quasi un cerchio' : 'almost a circle') : `${it ? 'ellisse' : 'ellipse'} · e = ${num(e.e, 2)}`) : (it ? 'iperbole' : 'hyperbola')]);
      }
      rows.push([it ? 'Nota' : 'Note', nt ? `${nt.name} · ${Math.round(sel.f)} Hz` : (it ? 'tace' : 'silent')]);
      box.append(head, el('dl', { class: 'lab-dl' }, ...rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])));
    } else {
      box.append(el('p', { class: 'lab-blurb' }, tr(P.blurb)));
      const chips = el('div', { class: 'lab-bodies' });
      for (const b of sim.bodies) {
        if (!b.play) continue; const nt = b.f ? nomeNota(b.f, lang).name : '—';
        chips.append(el('button', { class: 'lab-b', onclick: () => { this.sel = b; this._info(true); this._controls(); } }, el('i', { class: 'lab-dot', style: `background:hsl(${b.hue},${b.sat}%,64%)` }), `${tr(b.name)} `, el('em', {}, nt)));
      }
      box.append(chips);
    }
    if (this.res.length && !P.fixed) {
      const ul = el('div', { class: 'lab-res' });
      for (const r of this.res.slice(0, 5)) { const k = `${r.p}:${r.q}`, iv = INTERVALLI[k]; ul.append(el('span', {}, `${tr(r.a.name)} – ${tr(r.b.name)} · `, el('b', {}, k), iv ? ` · ${tr(iv)}` : '')); }
      box.append(el('div', { class: 'lab-rt' }, it ? 'Risonanze trovate' : 'Resonances found'), ul);
    }
    this._infoSel = sel; this._infoKey = key;
  }

  // ------------------------------------------------------------------------------------- comandi
  _chips() {
    const box = this.chipsEl; if (!box) return; box.innerHTML = '';
    for (const p of PRESETS) {
      const b = pill(p.short || p.name, p.icon, () => { this.load(p.id); }, 'lab-p' + (p.id === this.P.id ? ' on' : ''));
      b.style.setProperty('--hue', p.hue); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(p.id === this.P.id));
      box.append(b);
    }
    const on = box.querySelector('.on'); if (on && on.scrollIntoView) { try { box.scrollTo({ left: Math.max(0, on.offsetLeft - 20), behavior: 'smooth' }); } catch (e) { /* niente */ } }
  }
  _controls() {
    const box = this.ctlEl; if (!box) return; box.innerHTML = '';
    const it = getLang() === 'it', snd = this.app.sound; this._suonava = snd.on;
    const seg = (items, cur, on) => { const d = el('div', { class: 'seg' }); for (const [k, l] of items) d.append(el('button', { class: String(k) === String(cur) ? 'on' : '', onclick: () => { on(k); this._controls(); } }, l)); return d; };
    const row = (label, ...kids) => el('div', { class: 'lab-row' }, el('span', { class: 'lab-l' }, label), ...kids);
    const play = el('button', { class: 'btn primary lab-play', 'aria-label': this.playing ? T('Pausa', 'Pause') : T('Riprendi', 'Play'), html: (this.playing ? ICONS.pause : ICONS.play) + `<span>${this.playing ? T('Pausa', 'Pause') : T('Riprendi', 'Play')}</span>`, onclick: () => { this.playing = !this.playing; this._controls(); } });
    const sound = pill(snd && snd.on ? S('Suono acceso', 'Sound on') : S('Accendi il suono', 'Turn sound on'), snd && snd.on ? 'sound' : 'soundOff', () => { if (snd) snd.enable(!snd.on); this._controls(); }, snd && snd.on ? '' : 'primary');
    box.append(el('div', { class: 'lab-top' }, play, sound));
    box.append(row(it ? 'Velocità' : 'Speed', seg(SPEEDS.map((v) => [v, v === 0.25 ? '¼×' : v === 0.5 ? '½×' : v + '×']), this.speed, (v) => { this.speed = +v; })));
    box.append(row(it ? 'Tocco' : 'Touch', seg([['move', it ? 'Sposta' : 'Move'], ['launch', it ? 'Lancia' : 'Launch']], this.mode === 'add' ? 'move' : this.mode, (k) => { this.mode = k; this._hintText(); })));
    const acts = el('div', { class: 'kp-row' },
      pill(this.mode === 'add' ? S('Tocca il disegno…', 'Tap the drawing…') : S('Aggiungi un pianeta', 'Add a planet'), 'plus', () => { this.mode = this.mode === 'add' ? 'move' : 'add'; this._hintText(); this._controls(); }, this.mode === 'add' ? 'on' : ''));
    if (this.sel && !this.sel.star) acts.append(pill(S('Togli', 'Remove'), 'trash', () => this._remove(this.sel, '')));
    acts.append(pill(S('Ricomincia', 'Restart'), 'swap', () => this.restart()));
    box.append(acts);
    const opts = el('div', { class: 'lab-row' });
    if (!this.P.fixed) opts.append(el('span', { class: 'lab-l' }, it ? 'Note per giro' : 'Notes per turn'), seg([[1, '1'], [4, '4'], [12, '12']], this.rhythm, (k) => { this.rhythm = +k; for (const b of this.sim.bodies) b.sec = null; }));
    box.append(opts);
    if (!this.P.fixed) {
      const tg = el('button', { class: 'tg', role: 'switch', 'aria-checked': String(this.heavy) }, el('span', {}, it ? 'Pianeti pesanti (masse ×400)' : 'Heavy planets (masses ×400)'), el('span', { class: 'sw' + (this.heavy ? ' on' : '') }));
      tg.onclick = () => { this.heavy = !this.heavy; for (const b of this.sim.bodies) if (!b.star) b.m = b.m0 * (this.heavy ? HEAVY : 1); this._controls(); };
      box.append(tg);
    }
    this._noteText(); this._hintText();
  }
}
