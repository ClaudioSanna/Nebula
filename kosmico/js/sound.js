// Il suono di Kosmico: l'universo in armonia.
//  · Note delle orbite — ogni orbita ha la sua nota (più veloce = più acuta), appoggiata su una pentatonica in intonazione giusta:
//    qualunque combinazione suona bene. «Fedele» conserva i rapporti esatti fra i periodi.
//  · Atmosfera — un accordo lento di tonica e quinta che respira, più scintillii casuali presi dalla stessa scala. Cambia con la scala della vista.
//  · Pulsar — un battito morbido al loro ritmo (portato a 1–2 colpi al secondo), non più un'onda a dente di sega.
//  · Registrazione — per il video, gli eventi si possono annotare con un tempo virtuale e rimettere in un contesto offline (render perfetto).
import { getLang, onLang, tr } from './i18n.js';
import { el } from './util.js';
import { armonia, fedele, griglia, nomeNota, risonanze, TONICA, SCALE } from './harmony.js';
import { creaRig, LiveSink, LogSink, riproduci, rng } from './synth.js';

const PULSARS = { 'vela-pulsar': 11.19, 'crab-pulsar': 29.6, 'psr1919': 0.7478, 'psr1748ad': 716.36, j0030: 205.53, sgr1806: 0.1325, geminga: 4.218 };   // giri al secondo
export const SUONO_DEFAULT = { sound: false, soundAtm: true, soundOrb: true, soundCue: true, soundTune: 'armonica', soundColor: 'luminoso', soundTimbre: 'arpa', soundVol: 0.8 };
export const noteOf = (f) => nomeNota(f, getLang());

// tre «scale» della vista: vicino (sistema solare), stelle (vicinato), galassia. Ognuna ha il suo carattere.
const MOODS = {
  vicino: { cut: 4800, send: 0.5, tw: 0.8, w: { a0: 0, a1: 1, a2: 0.85, a3: 0.55, a4: 0.35, a5: 0, a6: 0 } },
  stelle: { cut: 4200, send: 0.62, tw: 1.15, w: { a0: 0, a1: 0.9, a2: 0.95, a3: 0.7, a4: 0.5, a5: 0.25, a6: 0.2 } },
  galassia: { cut: 3600, send: 0.74, tw: 1.5, w: { a0: 1, a1: 0.8, a2: 1, a3: 0.6, a4: 0.55, a5: 0.4, a6: 0.45 } },
};
// strati dell'atmosfera: [id, grado ("t" = tonica, "q" = quinta, "3" = terza del colore, "s" = seconda/quarta sospesa), ottava rispetto alla tonica, pan]
const DRONE = [['a0', 't', -1, 0], ['a1', 't', 0, -0.15], ['a2', 'q', 0, 0.15], ['a3', 't', 1, -0.3], ['a4', '3', 1, 0.3], ['a5', 's', 2, -0.45], ['a6', 'q', 2, 0.45]];
const GA = 0.075;       // volume di base di uno strato
const FASCE = [[200, 320, -46, -28], [320, 520, -44, -27], [520, 900, -49, -35], [900, 2600, -62, -40]];       // le quattro barrette dei comandi: da quale a quale nota (Hz), e fra quali livelli si muove lì la musica (dB, misurati)
const AVVISO = 6000;                                   // quanto resta sul cielo il nome della musica (ms)

export class Sound {
  constructor(app) {
    this.app = app; this.on = false;
    this.ctx = null; this.rig = null; this.live = null; this.cap = null;
    this.host = null; this.hostId = null; this.items = []; this.voices = []; this.key = null; this.moodId = null;
    this.layers = new Map();               // pad attivi: id → {f, g, o} (serve a riprendere lo stato dopo una registrazione)
    this.atmOn = false; this.clock = 0; this.acc = 1; this.twT = 3; this.atmT = 0; this.pT = 0; this.pAlt = 0; this.cueT = 0;
    this.rnd = rng(20260514);
    this.tonic = TONICA;
    this.lbl = el('div', { id: 'snd', class: 'snd-f via' }); this._fino = 0;
    document.getElementById('hud').append(this.lbl);
    app.on('frame', (v, dt) => this.frame(dt));
    onLang(() => this._label());
    document.addEventListener('visibilitychange', () => this._vis());
    document.addEventListener('pointerdown', () => { if (this.on && this.ctx && this.ctx.state !== 'running' && document.visibilityState === 'visible') this._sveglia(); }, { capture: true, passive: true });      // dopo una chiamata, al primo tocco
  }
  get S() { return this.app.ui ? this.app.ui.s : SUONO_DEFAULT; }
  get tuned() { return this.S.soundTune !== 'fedele'; }
  get sinks() { return this.cap ? [this.cap] : (this.live ? [this.live] : []); }

  _init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC({ latencyHint: 'playback' });
    this.rig = creaRig(this.ctx, { volume: 0, tap: true });
    this.live = new LiveSink(this.rig);
  }
  _vol() { const v = Math.max(0, Math.min(1, +this.S.soundVol)); return 0.95 * Math.pow(v, 1.6); }
  setVolume(v) { this.S.soundVol = v; if (this.app.ui) this.app.ui._save(); if (this.rig && this.on && !this.cap) this.rig.volume(this._vol()); }

  enable(v) {
    v = !!v; if (v === this.on) return;
    if (v) {
      this._init(); if (!this.ctx) return;
      this.on = true;
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      this.rig.volume(this._vol(), this.ctx.currentTime, 0.45);
      this.key = null; this.moodId = null; this.acc = 1; this.atmOn = false;
    } else {
      this.on = false;
      if (this.rig) this.rig.volume(0);
      this._avviso();
      setTimeout(() => { if (!this.on && this.ctx && this.ctx.state === 'running') { this._silence(); this._dormi(); } }, 900);
    }
    if (this.app.ui) { this.app.ui.s.sound = this.on; this.app.ui._save(); }
    this.app.emit('audio');
  }
  // Un'attività può accendere la musica per sé (la Contemplazione, il laboratorio…): quando la si chiude, se prima c'era silenzio torna il silenzio.
  // Prima la musica restava accesa. Restituire il prestito spegne e basta: chiudere qualcosa non fa mai partire un suono
  prestito() { const prima = this.on; let reso = false; return () => { if (reso) return; reso = true; if (!prima) this.enable(false); }; }
  _silence() { if (this.live) this.live.clear(); this.layers.clear(); this.atmOn = false; this.voices = []; }
  _vis() {
    if (!this.ctx || !this.on) return;
    if (document.visibilityState === 'hidden' && !this.keepAwake && !this.cap) { this.rig.volume(0); setTimeout(() => { if (document.visibilityState === 'hidden') this._dormi(); }, 400); }
    else if (document.visibilityState === 'visible') this._sveglia();
  }
  // Il contesto audio si ferma e riparte con un attimo di ritardo, e il telefono può fermarlo da sé (una chiamata): si guarda sempre com'è davvero, e il volume si rimette ogni volta.
  // Prima, uscendo dall'app e rientrando in meno di mezzo secondo, la musica restava muta con l'icona accesa
  _sveglia() { const c = this.ctx, su = () => { if (this.on && !this.cap) this.rig.volume(this._vol()); }; if (c.state === 'running') su(); else c.resume().then(su).catch(() => {}); }
  _dormi() { const c = this.ctx; if (c.state === 'running') c.suspend().then(() => { if (this.on && document.visibilityState === 'visible') this._sveglia(); }).catch(() => {}); }
  // preferenze: ogni cambio ricostruisce le note
  set(k, v) { this.S[k] = v; if (this.app.ui) this.app.ui._save(); this.key = null; this.acc = 1; if (k === 'soundAtm' && !v) this._atmStop(); if (k === 'soundColor' || k === 'soundTune') this._atmStop(); }

  // ----------------------------------------------------------------------------------------- invio degli eventi a chi ascolta (dal vivo e/o registro)
  _pluck(d, f, o) { for (const s of this.sinks) s.pluck(d, f, o); }
  _start(id, d, f, g, o) { this.layers.set(id, { f, g, o }); for (const s of this.sinks) s.start(id, d, f, g, o); }
  _set(id, d, f, g) { const l = this.layers.get(id); if (!l) return; if (f) l.f = f; if (g !== undefined) l.g = g; for (const s of this.sinks) s.set(id, d, f, g); }
  _stop(id, d = 0) { if (!this.layers.delete(id)) return; for (const s of this.sinks) s.stop(id, d); }
  duck(on) { for (const s of this.sinks) s.duck(0, !!on); }

  // ----------------------------------------------------------------------------------------- scelta di che cosa suonare
  _hostOf(t) {
    if (!t) return null;
    if (PULSARS[t.id]) return t;
    if (t.children && t.children.some((c) => c.kind === 'planet' || c.kind === 'moon' || c.kind === 'dwarf')) return t;
    if (t.parent) return this._hostOf(t.parent) || null;
    return null;
  }
  _moodNow() {
    const f = this.app.fades; if (!f) return 'vicino';
    const d = f.dSun;                      // parsec dalla camera al Sole
    return d < 0.003 ? 'vicino' : d < 300 ? 'stelle' : 'galassia';
  }
  _grid(lo, hi) { return griglia(this.S.soundColor, lo, hi, this.tonic); }

  _build(host) {
    for (const id of [...this.layers.keys()]) if (id[0] === 'o') this._stop(id);
    this.host = host; this.hostId = host ? host.id : null; this.items = []; this.voices = []; this.res = []; this.pT = 0; this.pAlt = 0;
    const S = this.S, fed = S.soundTune === 'fedele';
    const oldTonic = this.tonic; this.tonic = TONICA;
    if (!host) { if (Math.abs(oldTonic - this.tonic) > 0.01) this._atmStop(); this._label(); return; }
    if (PULSARS[host.id]) {
      const hz = PULSARS[host.id]; let r = hz; while (r > 2.2) r /= 2; while (r < 0.9) r *= 2;
      this.items.push({ name: host.name, f: hz, pulsar: true, rate: r, div: hz / r });
      this.pInt = 1 / r;
      if (S.soundOrb) this._start('op', 0, TONICA * 1.5, 0.035, { pan: 0 });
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
    const fo = list.map((x) => 1 / x.P);
    const notes = fed ? fedele(fo) : armonia(fo, { colore: S.soundColor });
    list.forEach((x, i) => { x.f = notes[i].f; x.f0 = notes[i].f0; });
    if (fed) this.tonic = Math.min(...list.map((x) => x.f));      // con i rapporti esatti l'atmosfera si appoggia sull'orbita più lenta
    if (Math.abs(oldTonic - this.tonic) > 0.01) this._atmStop();     // cambia la tonica: l'atmosfera riparte, sfumando
    this.res = risonanze(list.map((x) => x.P)).map((r) => ({ a: list[r.i].b.name, b: list[r.j].b.name, p: r.p, q: r.q }));
    list.sort((a, b) => a.f - b.f);
    const N = list.length;
    list.forEach((x, i) => {
      const rank = N - 1 - i;                                      // 0 = la più acuta (la più veloce)
      this.items.push({ name: x.b.name, f: x.f, f0: x.f0 });
      this.voices.push({ id: 'o' + i, b: x.b, P: x.P, f: x.f, pan: N > 1 ? (i / (N - 1)) * 1.2 - 0.6 : 0, cad: 5 + 12 * (N > 1 ? rank / (N - 1) : 0.3), next: this.rnd() * 6, ph: null, pad: false });
    });
    this._label();
  }

  _ratio(g) { const C = SCALE[this.S.soundColor] || SCALE.luminoso; return g === 't' ? 1 : g === 'q' ? 1.5 : g === '3' ? C.terza : (this.S.soundColor === 'profondo' ? 4 / 3 : 9 / 8); }
  _atmFreq(g, o) { return this.tonic * this._ratio(g) * Math.pow(2, o); }
  _atmStart() {
    if (this.atmOn) return; this.atmOn = true;
    const m = MOODS[this.moodId || 'vicino'];
    for (const [id, g, o, pan] of DRONE) this._start(id, 0, this._atmFreq(g, o), GA * m.w[id], { pan });
    this.atmT = 2.5;
  }
  _atmStop() { for (const [id] of DRONE) this._stop(id, 0); this.atmOn = false; }
  _setMood(id) {
    const m = MOODS[id];
    for (const s of this.sinks) s.mood(0, { cut: m.cut, send: m.send });
    this.atmT = 0;
  }

  // ----------------------------------------------------------------------------------------- ciclo
  frame(dt) {
    if (!this.on || !this.ctx) return;
    const S = this.S;
    this.clock += dt; if (this.cap) this.cap.vt += dt;
    this.acc += dt;
    if (this.acc > 0.25) {
      this.acc = 0;
      const host = this._hostOf(this.app.nav.target), id = host ? host.id : null;
      const key = id + '|' + S.soundTune + '|' + S.soundColor + '|' + S.soundOrb;
      if (key !== this.key) { this.key = key; this._build(host); }
      const m = this._moodNow(); if (m !== this.moodId) { this.moodId = m; this._setMood(m); this._label(); }
      this._avviso();
    }
    // atmosfera: gli strati respirano piano, e ogni tanto brilla una stella
    if (S.soundAtm) {
      if (!this.atmOn) this._atmStart();
      this.atmT -= dt;
      if (this.atmT <= 0) {
        this.atmT = 2.2 + this.rnd() * 2.4; const m = MOODS[this.moodId || 'vicino'];
        for (const [id, g, o] of DRONE) this._set(id, 0, this._atmFreq(g, o), GA * m.w[id] * (0.72 + 0.36 * this.rnd()));
      }
      this.twT -= dt;
      if (this.twT <= 0) {
        const m = MOODS[this.moodId || 'vicino'];
        this.twT = (1.5 + this.rnd() * 3.8) / m.tw;
        const G = this._grid(440, 1800);
        if (G.length) { const n = G[Math.floor(this.rnd() * G.length)]; this._pluck(0, n.f, { gain: 0.04 + this.rnd() * 0.05, timbre: 'cristallo', pan: this.rnd() * 1.6 - 0.8, dur: 3.4 }); }
      }
    } else if (this.atmOn) this._atmStop();
    if (S.soundOrb && !this.quiet) { if (PULSARS[this.hostId]) this._pulsar(dt); else if (this.voices.length) this._orbits(dt); }
  }

  _orbits(dt) {
    const app = this.app, S = this.S, sp = app.playing ? Math.abs(app.speed) : 0, dir = app.speed < 0 ? -1 : 1, N = this.voices.length;
    const gP = 0.15 / Math.sqrt(1 + N / 3);
    for (const v of this.voices) {
      const rate = sp / v.P;                                       // giri per secondo reale
      const wantPad = v.pad ? rate > 1.6 : rate > 2.4;            // troppo veloce per un colpo a giro: la nota diventa continua
      if (wantPad !== v.pad) { v.pad = wantPad; if (wantPad) this._start(v.id, 0, v.f, 0.05 / Math.sqrt(N), { pan: v.pan }); else this._stop(v.id, 0); }
      if (v.pad) continue;
      if (rate > 0.04) {                                           // un colpo a ogni giro compiuto: la musica vera dell'orbita
        const ph = ((app.jd * 86400) / v.P) % 1;
        if (v.ph !== null && (dir > 0 ? ph < v.ph - 0.5 : ph > v.ph + 0.5)) this._pluck(0, v.f, { gain: gP, timbre: S.soundTimbre, pan: v.pan });
        v.ph = ph;
      } else {                                                     // troppo lento per sentirlo: ogni orbita suona comunque, con il suo passo
        v.ph = null; v.next -= dt;
        if (v.next <= 0) { this._pluck(0, v.f, { gain: gP, timbre: S.soundTimbre, pan: v.pan }); v.next = v.cad * (0.8 + 0.4 * this.rnd()); }
      }
    }
  }

  _pulsar(dt) {
    // da vicino la stella di neutroni si vede girare: il colpo cade quando il fascio passa da noi, ed è più forte se ci prende in pieno
    const n = this.app.neutroni; if (n && n.attivo && n.attivo.id === this.hostId && n.px > 7) {
      if (n.colpi !== this.pC) { if (this.pC !== undefined) this._pluck(0, TONICA * (n.polo ? 1.5 : 1), { gain: 0.05 + 0.13 * n.forza, timbre: 'pura', dur: 1.1 }); this.pC = n.colpi; } this.pT = 0.4; return;
    }
    this.pC = undefined; this.pT -= dt;
    while (this.pT <= 0) {
      this.pT += this.pInt || 0.7;
      const f = TONICA * (this.pAlt++ % 2 ? 1.5 : 1);               // tonica e quinta, come un battito: tum-tà
      this._pluck(0, f, { gain: 0.16, timbre: 'pura', dur: 1.0 });
      if (this.pT > 3) this.pT = 3;
    }
  }

  // suoni dell'interfaccia: pochi, brevi, sulla scala
  cue(kind) {
    if (!this.on || !this.ctx || !this.S.soundCue) return;
    if (this.clock - this.cueT < 0.12) return; this.cueT = this.clock;
    const G = this._grid(330, 1400); if (G.length < 10) return;
    const seq = { open: [4, 7], close: [7, 4], select: [6], go: [3, 5, 8], tap: [5] }[kind] || [5];
    seq.forEach((k, i) => this._pluck(i * 0.07, G[Math.min(G.length - 1, k)].f, { gain: 0.05, timbre: 'cristallo', dur: 1.6, pan: 0 }));
  }
  // il laboratorio delle orbite suona per conto suo: finché è aperto tacciono le note dei pianeti del corpo che stavi guardando
  setQuiet(v) {
    this.quiet = !!v;
    if (v) { for (const id of [...this.layers.keys()]) if (id[0] === 'o') this._stop(id); for (const x of this.voices) x.pad = false; }
  }
  // una nota qualunque appoggiata sulla scala (per il laboratorio delle orbite)
  nota(f, gain = 0.12, pan = 0, fra = 0) { if (!this.on || !this.ctx) return; this._pluck(fra, f, { gain, timbre: this.S.soundTimbre, pan }); }

  // ----------------------------------------------------------------------------------------- per il video
  get stream() { return this.on && this.rig && this.rig.tap ? this.rig.tap.stream : null; }
  // tracce per il registratore del tempo reale: sono copie, così fermarle a fine registrazione non spegne la presa per la volta dopo
  recTracks() { const s = this.stream; if (!s) return []; try { return s.getAudioTracks().map((t) => t.clone()); } catch (e) { return []; } }
  beginCapture() {
    if (!this.on || !this.ctx || this.cap) return false;
    this.cap = new LogSink();
    const m = MOODS[this.moodId || 'vicino']; this.cap.mood(0, { cut: m.cut, send: m.send });
    for (const [id, l] of this.layers) this.cap.start(id, 0, l.f, l.g, l.o);
    this.rig.volume(0);                                            // durante il render nessun suono dal vivo
    return true;
  }
  endCapture() {
    const c = this.cap; if (!c) return null;
    this.cap = null;
    if (this.live) { this.live.clear(); for (const [id, l] of this.layers) this.live.start(id, 0, l.f, l.g, l.o); }
    if (this.on) this.rig.volume(this._vol());
    return { log: c.log, dur: c.vt };
  }
  // La musica annotata si rifà fuori tempo reale, con la stessa catena della presa del tempo reale (prima del volume del telefono, con il guadagno dei video).
  // pre: secondi d'anticipo. Gli strati già accesi all'inizio della ripresa partono a zero, quindi si rende un po' prima e si scarta l'anticipo:
  // il video comincia con l'atmosfera già piena, come dal vivo. Chi usa il risultato salta i primi `pre` secondi.
  async renderAudio(cap, sampleRate = 48000, pre = 0) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) throw new Error('OfflineAudioContext');
    const n = Math.ceil((cap.dur + pre + 3.2) * sampleRate), off = new OAC(2, n, sampleRate);
    const rig = creaRig(off, { volume: 1, rec: true });
    riproduci(pre > 0 ? cap.log.map((e) => (e.t === 0 ? e : { ...e, t: e.t + pre })) : cap.log, rig);
    return off.startRendering();
  }

  // ----------------------------------------------------------------------------------------- per i comandi sullo schermo
  // quanto suona adesso ciascuna delle quattro fasce (0–1), prima del volume: muovono le barrette
  livelli() {
    if (!this.on || !this.rig || this.cap) return null;
    if (!this.an) { this.an = this.ctx.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = 0.5; this.rig.comp.connect(this.an); this._db = new Float32Array(this.an.frequencyBinCount); }
    this.an.getFloatFrequencyData(this._db); const hz = this.ctx.sampleRate / this.an.fftSize;
    return FASCE.map(([a, b, giu, su]) => { let m = -200; for (let i = Math.max(1, Math.round(a / hz)); i <= b / hz; i++) if (this._db[i] > m) m = this._db[i]; return Math.max(0, Math.min(1, (m - giu) / (su - giu))); });
  }
  // Sul cielo il nome della musica si vede solo per qualche secondo, quando comincia o cambia: poi si legge nei comandi dell'audio. Intero, con le note, resta soltanto nel viaggio che parla di loro
  _avviso() {
    const T = this.app.tours && this.app.tours.tour, intero = !!(T && T.note);
    this.lbl.classList.toggle('breve', !intero); this.lbl.classList.toggle('via', !this.on || !(T ? intero : performance.now() < this._fino));
  }
  _label() { this.lbl.textContent = ''; if (this.on) { this.lbl.append(...this.foglio()); this._fino = performance.now() + AVVISO; } this._avviso(); this.app.emit('audio'); }
  // che cosa sta suonando: il corpo, le sue note, i rapporti semplici fra le orbite, la scala
  foglio() {
    const S = this.S, lang = getLang(), out = [];
    const mood = { vicino: { it: 'vicino', en: 'nearby' }, stelle: { it: 'tra le stelle', en: 'among the stars' }, galassia: { it: 'la galassia', en: 'the galaxy' } }[this.moodId || 'vicino'];
    const scale = S.soundTune === 'fedele' ? tr({ it: 'rapporti esatti delle orbite', en: 'exact orbital ratios' })
      : tr({ it: S.soundColor === 'profondo' ? 'pentatonica minore di Re' : 'pentatonica maggiore di Re', en: S.soundColor === 'profondo' ? 'D minor pentatonic' : 'D major pentatonic' });
    out.push(el('b', { class: 'snd-t' }, el('span', {}, tr({ it: 'Musica delle sfere', en: 'Music of the spheres' })), el('i', {}, ' · '), el('span', {}, this.host ? (this.host.name[lang] || this.host.name.it || this.host.name) : tr(mood))));
    if (this.items.length && !this.items[0].pulsar) {
      const row = el('div', { class: 'snd-n' });
      for (const it of this.items) {
        const nt = nomeNota(it.f, lang), nm = it.name[lang] || it.name.it || it.name;
        row.append(el('span', {}, `${nm} ${nt.name}${S.soundTune === 'fedele' && Math.abs(nt.cents) >= 5 ? (nt.cents > 0 ? ' +' : ' −') + Math.abs(nt.cents) + '¢' : ''}`));
      }
      out.push(row);
    } else if (this.items.length) {
      const it = this.items[0];
      const n = this.app.neutroni, vicina = n && n.attivo && n.attivo.id === this.hostId && n.px > 7, giri = `${it.f < 1 ? it.f.toFixed(2) : it.f < 100 ? it.f.toFixed(1) : Math.round(it.f)} ${tr({ it: 'giri/s', en: 'turns/s' })}`;
      out.push(el('div', { class: 'snd-n' }, el('span', {}, vicina ? `${giri} · ${tr({ it: 'qui, un colpo a ogni passaggio del fascio', en: 'here, one beat every time the beam sweeps by' })}` : `${giri} → ${it.rate.toFixed(2)} ${tr({ it: 'battiti/s', en: 'beats/s' })} (${it.div >= 1 ? '÷' + Math.round(it.div) : '×' + Math.round(1 / it.div)})`)));
    }
    if (this.res && this.res.length) {
      const nm = (n) => n[lang] || n.it || n;
      out.push(el('div', { class: 'snd-s' }, tr({ it: 'Rapporti semplici: ', en: 'Simple ratios: ' }) + this.res.slice(0, 3).map((r) => `${nm(r.a)}–${nm(r.b)} ${r.p}:${r.q}`).join(' · ')));
    }
    out.push(el('div', { class: 'snd-s' }, scale));
    return out;
  }
}
