// Sintesi per Kosmico. Tutto è costruito su multipli interi della frequenza (parziali armonici), con inviluppi che partono e finiscono da zero
// (niente scatti) e un riverbero generato. Le funzioni prendono il tempo assoluto del contesto, quindi funzionano uguali su un AudioContext
// dal vivo e su un OfflineAudioContext (è così che il «render perfetto» del video ottiene la stessa musica).

// piccolo generatore pseudo-casuale con seme (mulberry32): stessa sequenza a ogni esecuzione
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// timbri: ampiezze dei parziali 1, 2, 3… (l'indice 0 è la componente continua, sempre zero)
export const TIMBRI = {
  arpa: { parz: [0, 1, 0.5, 0.28, 0.14, 0.07, 0.035], dur: 2.8, atk: 0.004, sweep: [6, 1.6, 0.5] },        // pizzicata: all'inizio brillante, subito più morbida
  cristallo: { parz: [0, 1, 0.16, 0.05, 0.02, 0, 0.012], dur: 3.6, atk: 0.006, sweep: null },            // quasi pura, con un velo di brillantezza
  pura: { parz: [0, 1], dur: 3.0, atk: 0.008, sweep: null },                                             // un'onda sinusoidale
  organo: { parz: [0, 1, 0.55, 0.34, 0.18, 0.09], dur: 1.9, atk: 0.05, sweep: [4, 2.2, 0.5] },           // flauto/organo: attacco morbido
};

const _onde = new WeakMap();
function onda(ctx, timbre) {
  let m = _onde.get(ctx); if (!m) _onde.set(ctx, m = new Map());
  let w = m.get(timbre);
  if (!w) { const p = (TIMBRI[timbre] || TIMBRI.arpa).parz; w = ctx.createPeriodicWave(new Float32Array(p.length), Float32Array.from(p)); m.set(timbre, w); }
  return w;
}

// riverbero: rumore con decadimento esponenziale che si scurisce col tempo (le alte frequenze si spengono prima), due canali diversi
export function riverbero(ctx, secs = 3.2, seed = 11) {
  const sr = ctx.sampleRate, n = Math.floor(sr * secs), buf = ctx.createBuffer(2, n, sr), pre = Math.floor(sr * 0.018);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch), r = rng(seed + ch * 101); let lp = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / sr, env = Math.exp(-t * 6.91 / (secs * 0.8)), a = 0.06 + 0.5 * Math.exp(-t / 0.7);
      lp += ((r() * 2 - 1) - lp) * a;
      d[i] = lp * env * (i - pre < sr * 0.012 ? (i - pre) / (sr * 0.012) : 1);     // ingresso senza scatto
    }
  }
  return buf;
}

// Per i video: un po' di guadagno (+6 dB, la musica è pensata per l'ascolto in stanza) e un limitatore morbido che non lascia mai saturare:
// fino a 0,6 il segnale passa intatto, oltre si piega piano verso 0,89 (−1 dB). (Un DynamicsCompressor qui aggiungerebbe un guadagno suo, imprevedibile.)
export const REC_GAIN = 2;
const LIMITE = (() => { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = 2 * (2 * i / (n - 1) - 1), a = Math.abs(x), y = a < 0.6 ? a : 0.6 + 0.29 * Math.tanh((a - 0.6) / 0.29); c[i] = x < 0 ? -y : y; } return c; })();
export function catenaRec(ctx, from, to) {
  const mk = ctx.createGain(); mk.gain.value = REC_GAIN * 0.5;          // la curva copre ±2: il guadagno si divide a metà
  const sh = ctx.createWaveShaper(); sh.curve = LIMITE; sh.oversample = '2x';
  from.connect(mk); mk.connect(sh); sh.connect(to);
}

// catena di uscita: voci → filtro dolce → (riverbero) → ducking → compressore → volume → altoparlanti (e, se serve, una presa per registrare)
// rec: la catena finale è quella dei video (per il render offline, che riproduce ciò che la presa registrerebbe)
export function creaRig(ctx, { volume = 0.8, tap = false, rec = false } = {}) {
  const bus = ctx.createGain();
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.4;
  const send = ctx.createGain(); send.gain.value = 0.55;
  const conv = ctx.createConvolver(); conv.buffer = riverbero(ctx);
  const wet = ctx.createGain(); wet.gain.value = 0.9;
  const mix = ctx.createGain();
  const duckG = ctx.createGain();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 3; comp.attack.value = 0.012; comp.release.value = 0.35;
  const out = ctx.createGain(); out.gain.value = volume;
  bus.connect(lp); lp.connect(mix); lp.connect(send); send.connect(conv); conv.connect(wet); wet.connect(mix);
  mix.connect(duckG); duckG.connect(comp); comp.connect(out);
  if (rec) catenaRec(ctx, out, ctx.destination); else out.connect(ctx.destination);
  let tapNode = null;
  if (tap && ctx.createMediaStreamDestination) { tapNode = ctx.createMediaStreamDestination(); catenaRec(ctx, comp, tapNode); }
  return {
    ctx, bus, out, comp, tap: tapNode,
    mood(t, { cut = 5200, send: s = 0.55 } = {}) { lp.frequency.setTargetAtTime(cut, t, 2.5); send.gain.setTargetAtTime(s, t, 2.5); },
    duck(t, on) { duckG.gain.setTargetAtTime(on ? 0.32 : 1, t, on ? 0.18 : 0.7); },
    volume(v, t = ctx.currentTime, tc = 0.06) { out.gain.setTargetAtTime(v, t, tc); },
  };
}

// una nota pizzicata: parte da zero, sale in pochi millisecondi, poi decade in modo esponenziale
export function pluck(rig, t, f, { gain = 0.1, timbre = 'arpa', pan = 0, dur } = {}) {
  if (!(f > 20 && f < 12000) || !(gain > 0)) return;
  const ctx = rig.ctx, T = TIMBRI[timbre] || TIMBRI.arpa, d = dur || T.dur;
  if (f > 700) gain *= Math.pow(700 / f, 0.45);                 // le note molto acute sembrano più forti: si abbassano un poco
  const o = ctx.createOscillator(); o.setPeriodicWave(onda(ctx, timbre)); o.frequency.value = f;
  let src = o;
  if (T.sweep) {
    const [a, b, s] = T.sweep, flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.Q.value = 0.3;
    flt.frequency.setValueAtTime(Math.min(f * a, 9000), t); flt.frequency.exponentialRampToValueAtTime(Math.max(f * b, 220), t + s);
    o.connect(flt); src = flt;
  }
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + T.atk); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(g);
  let last = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); last = p; }
  last.connect(rig.bus);
  o.start(t); o.stop(t + d + 0.08);
}

// una voce continua (pad): due onde appena scordate (±4 centesimi, un lento «coro»), più l'ottava a volume basso.
// set() cambia nota e volume con transizioni morbide; stop() la spegne con una coda
export function strato(rig, t, f, g, { pan = 0, det = 4, alto = 0.18 } = {}) {
  const ctx = rig.ctx;
  const mk = (fr, cents) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr; o.detune.value = cents; return o; };
  const o1 = mk(f, -det), o2 = mk(f, det), o3 = mk(f * 2, 0), hi = ctx.createGain(); hi.gain.value = alto;
  const gn = ctx.createGain(); gn.gain.setValueAtTime(0, t); gn.gain.setTargetAtTime(g, t, 1.4);
  o1.connect(gn); o2.connect(gn); o3.connect(hi); hi.connect(gn);
  let last = gn;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; gn.connect(p); last = p; }
  last.connect(rig.bus);
  o1.start(t); o2.start(t); o3.start(t);
  return {
    set(tt, fr, gg) { if (fr) { o1.frequency.setTargetAtTime(fr, tt, 0.14); o2.frequency.setTargetAtTime(fr, tt, 0.14); o3.frequency.setTargetAtTime(fr * 2, tt, 0.14); } if (gg !== undefined) gn.gain.setTargetAtTime(gg, tt, 0.9); },
    stop(tt) { gn.gain.setTargetAtTime(0, tt, 0.5); const e = tt + 3.5; o1.stop(e); o2.stop(e); o3.stop(e); },
  };
}

// ----------------------------------------------------------------------------------------------- destinazioni degli eventi
// Dal vivo: gli eventi arrivano con un ritardo relativo (d, in secondi) e si programmano sul contesto.
export class LiveSink {
  constructor(rig) { this.rig = rig; this.ctx = rig.ctx; this.L = new Map(); }
  now(d = 0) { return this.ctx.currentTime + 0.05 + d; }
  pluck(d, f, o) { pluck(this.rig, this.now(d), f, o); }
  start(id, d, f, g, o) { this.stop(id, 0); this.L.set(id, strato(this.rig, this.now(d), f, g, o)); }
  set(id, d, f, g) { const l = this.L.get(id); if (l) l.set(this.now(d), f, g); }
  stop(id, d) { const l = this.L.get(id); if (l) { l.stop(this.now(d)); this.L.delete(id); } }
  mood(d, m) { this.rig.mood(this.now(d), m); }
  duck(d, on) { this.rig.duck(this.now(d), on); }
  clear() { for (const id of [...this.L.keys()]) this.stop(id, 0); }
}
// Registro: annota gli eventi con un tempo virtuale (vt avanza a ogni fotogramma simulato). Serve al render del video: dopo si rimette tutto in un contesto offline.
export class LogSink {
  constructor() { this.vt = 0; this.log = []; }
  now(d = 0) { return this.vt + d; }
  pluck(d, f, o) { this.log.push({ k: 'p', t: this.vt + d, f, o }); }
  start(id, d, f, g, o) { this.log.push({ k: 's', t: this.vt + d, id, f, g, o }); }
  set(id, d, f, g) { this.log.push({ k: 'e', t: this.vt + d, id, f, g }); }
  stop(id, d) { this.log.push({ k: 'x', t: this.vt + d, id }); }
  mood(d, m) { this.log.push({ k: 'm', t: this.vt + d, m }); }
  duck(d, on) { this.log.push({ k: 'd', t: this.vt + d, on }); }
  clear() { /* niente da spegnere */ }
}
export function riproduci(log, rig) {
  const L = new Map();
  for (const e of log) {
    if (e.k === 'p') pluck(rig, e.t, e.f, e.o);
    else if (e.k === 's') { const o = L.get(e.id); if (o) o.stop(e.t); L.set(e.id, strato(rig, e.t, e.f, e.g, e.o)); }
    else if (e.k === 'e') { const o = L.get(e.id); if (o) o.set(e.t, e.f, e.g); }
    else if (e.k === 'x') { const o = L.get(e.id); if (o) { o.stop(e.t); L.delete(e.id); } }
    else if (e.k === 'm') rig.mood(e.t, e.m);
    else if (e.k === 'd') rig.duck(e.t, e.on);
  }
  for (const o of L.values()) o.stop(1e6);
}
