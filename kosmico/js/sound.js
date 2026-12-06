// Musica delle sfere: ogni orbita ha una frequenza (1 / periodo), alzata di ottave fino a renderla udibile. I rapporti fra le orbite restano esatti;
// le note troppo gravi vengono ripiegate di ottave verso l'alto (la classe di nota non cambia). "Accorda" porta ogni nota al temperamento equabile.
import { getLang, onLang } from './i18n.js';
import { el } from './util.js';

const PULSARS = { 'vela-pulsar': 11.19, 'crab-pulsar': 29.6, 'psr1919': 0.7483, 'psr1748ad': 716 };   // Hz: giri al secondo
const NOTES = { it: ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'], en: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] };
const LO = 110, HI = 1500;

export function noteOf(f) {
  const m = 69 + 12 * Math.log2(f / 440), r = Math.round(m);
  return { name: NOTES[getLang()][((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1), cents: Math.round((m - r) * 100) };
}

export class Sound {
  constructor(app) {
    this.app = app; this.on = false; this.tuned = false; this.timbre = 'bell';
    this.ctx = null; this.master = null; this.voices = []; this.host = null; this.hostId = null; this.acc = 0; this.wasOff = true;
    this.lbl = el('div', { id: 'snd', hidden: true });
    document.getElementById('hud').append(this.lbl);
    app.on('frame', (v, dt) => this.frame(dt));
    onLang(() => this._label());
  }

  _init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.0;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(lp); lp.connect(comp); comp.connect(this.ctx.destination);
  }

  enable(v) {
    if (v === this.on) return;
    this.on = !!v; this.wasOff = !v;
    if (this.on) {
      this._init(); if (!this.ctx) { this.on = false; return; }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0.5, this.ctx.currentTime + 0.4);
      this.hostId = null;
    } else if (this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.25);
      setTimeout(() => { if (!this.on) this._clear(); }, 400);
      this.lbl.hidden = true;
    }
    if (this.app.ui) { this.app.ui.s.sound = this.on; this.app.ui._save(); }
  }
  setTuned(v) { this.tuned = !!v; this.hostId = null; }
  setTimbre(t) { this.timbre = t; this.hostId = null; }

  _hostOf(t) {
    if (!t) return null;
    if (PULSARS[t.id]) return t;
    if (t.children && t.children.some((c) => c.kind === 'planet' || c.kind === 'moon' || c.kind === 'dwarf')) return t;
    if (t.parent) return this._hostOf(t.parent) || null;
    return null;
  }

  _clear() { for (const v of this.voices) { try { v.stop(); } catch (e) { /* già fermo */ } } this.voices = []; }

  _build(host) {
    this._clear(); this.host = host; this.hostId = host ? host.id : null; this.items = [];
    if (!host || !this.ctx) { this._label(); return; }
    if (PULSARS[host.id]) {
      const f = PULSARS[host.id];
      this.items.push({ name: host.name, f, pulsar: true });
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
      const g = this.ctx.createGain(); g.gain.value = f < 20 ? 0.5 : 0.22;
      o.connect(hp); hp.connect(g); g.connect(this.master); o.start();
      this.voices.push({ stop: () => { o.stop(); g.disconnect(); } });
      this._label(); return;
    }
    const w = this.app.world, jd = this.app.jd;
    let kids = host.children.filter((c) => c.kind === 'planet' || c.kind === 'moon' || c.kind === 'dwarf');
    if (host.id === 'sun') kids = kids.filter((c) => c.kind === 'planet');
    if (host.id !== 'sun' && kids.length > 4) { const rm = Math.max(...kids.map((c) => c.R || 0)); kids = kids.filter((c) => (c.R || 0) >= rm * 0.25); }   // le lune maggiori: le piccole allargherebbero troppo la gamma
    if (kids.length > 8) kids = kids.sort((a, b) => (b.R || 0) - (a.R || 0)).slice(0, 8);
    const list = [];
    for (const c of kids) { const o = w.orbitOf(c, jd); if (o && isFinite(o.period) && o.period > 0) list.push({ b: c, P: o.period }); }
    if (!list.length) { this._label(); return; }
    // spostamento uniforme di ottave: la nota più acuta sotto HI
    const fmax = Math.max(...list.map((x) => 1 / x.P));
    const n = Math.floor(Math.log2(HI / fmax));
    for (const x of list) {
      let f = Math.pow(2, n) / x.P; while (f < LO) f *= 2;
      x.f0 = f; x.f = this.tuned ? 440 * Math.pow(2, Math.round(12 * Math.log2(f / 440)) / 12) : f;
      this.items.push({ name: x.b.name, f: x.f, f0: x.f0 });
    }
    list.sort((a, b) => a.f - b.f);
    const ctx = this.ctx;
    const N = list.length, gain = 0.55 / Math.sqrt(N);
    list.forEach((x, i) => {
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) pan.pan.value = N > 1 ? (i / (N - 1)) * 1.2 - 0.6 : 0;
      const out = ctx.createGain(); out.gain.value = 0; if (pan) { out.connect(pan); pan.connect(this.master); } else out.connect(this.master);
      const v = { x, out, ph: null, oscs: [] };
      if (this.timbre !== 'bell') {
        const partials = this.timbre === 'organ' ? [1, 2, 3, 4] : [1];
        partials.forEach((m, k) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = x.f * m; const pg = ctx.createGain(); pg.gain.value = 1 / (k + 1) / (this.timbre === 'organ' ? 1.8 : 1); o.connect(pg); pg.connect(out); o.start(); v.oscs.push(o); });
        out.gain.value = gain * 0.7;
      } else v.gain = gain;
      v.stop = () => { v.oscs.forEach((o) => { try { o.stop(); } catch (e) { /* */ } }); out.disconnect(); };
      this.voices.push(v);
    });
    this._label();
  }

  _strike(v) {
    const ctx = this.ctx, t = ctx.currentTime, f = v.x.f;
    for (const [m, a, d] of [[1, 1, 1.9], [2.76, 0.42, 1.1], [5.4, 0.2, 0.6]]) {   // partiali di una campana di vetro
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v.gain * a, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(v.out); v.out.gain.value = 1; o.start(t); o.stop(t + d + 0.05);
    }
  }

  frame(dt) {
    const app = this.app;
    if (!this.on || !this.ctx) return;
    this.acc += dt;
    if (this.acc > 0.25) {
      this.acc = 0;
      const host = this._hostOf(app.nav.target);
      const id = host ? host.id : null;
      if (id !== this.hostId) this._build(host);
    }
    if (this.timbre === 'bell' && app.playing && !PULSARS[this.hostId]) {
      const sp = Math.abs(app.speed), dir = app.speed < 0 ? -1 : 1;
      for (const v of this.voices) {
        if (!v.x) continue;
        const ph = ((app.jd * 86400) / this._period(v)) % 1;
        if (v.ph !== null && v.ph !== undefined) {
          const wrapped = dir > 0 ? ph < v.ph - 0.5 : ph > v.ph + 0.5;
          if (wrapped && (sp / this._period(v)) < 6) this._strike(v);
        }
        v.ph = ph;
      }
    }
  }
  _period(v) { if (!v.P) { const o = this.app.world.orbitOf(v.x.b || v.x, this.app.jd); v.P = o && o.period ? o.period : 1e9; } return v.P; }

  _label() {
    const L = this.lbl; L.innerHTML = '';
    if (!this.on) { L.hidden = true; return; }
    if (!this.host || !this.items || !this.items.length) { L.textContent = getLang() === 'it' ? 'Musica delle sfere · qui non c’è un’orbita da suonare' : 'Music of the spheres · no orbit to play here'; L.hidden = false; return; }
    const head = el('b', {}, (getLang() === 'it' ? 'Musica delle sfere · ' : 'Music of the spheres · ') + (this.host.name[getLang()] || this.host.name.it || this.host.name));
    L.append(head);
    const row = el('div', { class: 'snd-n' });
    for (const it of this.items) {
      const nt = noteOf(it.f), nm = it.name[getLang()] || it.name.it || it.name;
      if (it.pulsar) { row.append(el('span', {}, `${nm} ${it.f < 100 ? it.f.toFixed(1) : Math.round(it.f)} Hz`)); continue; }
      row.append(el('span', {}, `${nm} ${nt.name}${!this.tuned && Math.abs(nt.cents) >= 5 ? (nt.cents > 0 ? ' +' : ' −') + Math.abs(nt.cents) + '¢' : ''}`));
    }
    L.append(row); L.hidden = false;
  }
}
