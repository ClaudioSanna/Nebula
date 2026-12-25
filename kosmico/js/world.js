// Il mondo di Kosmico: gerarchia dei corpi del Sistema Solare, loro stato nel tempo e trasformazione di visualizzazione.
//
// Tre livelli di coordinate:
//   tpos : posizione vera, eliocentrica, equatoriale J2000, in km (doppia precisione);
//   dpos : posizione di visualizzazione (la "scala leggibile" comprime le distanze eliocentriche
//          e ingrandisce i corpi; con la "scala vera" dpos = tpos);
//   drad : raggio di visualizzazione.
//
// Un "sistema" è un pianeta con le sue lune: la scala leggibile ingrandisce tutto il sistema in blocco (sfera, orbite delle
// lune, anelli) dello stesso fattore, per non alterare le proporzioni interne.
import * as A from './astro.js';
import { AU, DEG, TAU, DAY_S, J2000, vadd, vsub, vscale, vdot, vcross, vlen, vnorm, clamp, lerp, smoothstep } from './util.js';

export const GM_SUN = 132712440041.94;

// ----------------------------------------------------------------------------------------- compressione radiale
const R0 = AU;
const WARP_LO = Math.log(2e4), WARP_HI = Math.log(1e5);   // in UA: oltre 2·10⁴…10⁵ UA le distanze tornano reali
export function warpExponent(mix) { return 0.5 + 0.5 * mix; }
export function warpR(r, mix) {
  if (mix >= 1 || r <= 0) return r;
  const p = warpExponent(mix);
  const lr = Math.log(r / R0);
  const s = smoothstep(WARP_LO, WARP_HI, Math.log(r / AU));
  return r * Math.exp((p - 1) * lr * (1 - s));
}
export function warpVec(v, mix) {
  if (mix >= 1) return v;
  const r = vlen(v);
  if (r < 1) return v;
  return vscale(v, warpR(r, mix) / r);
}
// fattori di ingrandimento (scala leggibile) in funzione del raggio vero
export function readableK(R) {
  return clamp(20 * Math.pow(R / 6371, -0.4), 1, 90);
}

// ----------------------------------------------------------------------------------------- corpo
export class Body {
  constructor(spec) {
    this.spec = spec;
    this.id = spec.id;
    this.kind = spec.kind;               // star | planet | dwarf | moon | asteroid | comet | interstellar | probe
    this.name = spec.name;
    this.R = spec.R || 0;
    this.flat = spec.flat || 1;
    this.parent = null;
    this.children = [];
    this.app = spec.app || { kind: 1, colA: [0.5, 0.5, 0.5], colB: [0.7, 0.7, 0.7], colC: [0.4, 0.4, 0.4], crat: 1, seed: 1 };
    this.gm = spec.gm || 0;
    this.tpos = [0, 0, 0];
    this.tvel = [0, 0, 0];
    this.rel = [0, 0, 0];                // posizione vera rispetto al genitore
    this.relVel = [0, 0, 0];
    this.dpos = [0, 0, 0];
    this.dposFlat = [0, 0, 0];           // come dpos, senza lo scivolamento nei pozzi del telo di gravità (luce, ombre, orbite)
    this.drad = this.R;
    this.k = 1;                          // fattore di ingrandimento corrente del sistema
    this.rotM = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];   // corpo → equatoriale
    this.north = [0, 0, 1];
    this.orbit = null;                   // orbita osculatrice rispetto al genitore
    this.orbitStamp = -1;
    this.system = null;                  // corpo "radice del sistema" (per il fattore k)
    this.visible = true;
    this.active = true;                  // falso prima del lancio o dopo la fine della traiettoria nota
    this.sat = false;                    // orbita attorno a un corpo che non è una stella
    this.markerColor = spec.color || [0.8, 0.85, 1.0];
    this.hyg = spec.hyg;                                        // indice della stessa stella nel catalogo HYG: da vicino il suo punto si spegne
    this.importance = spec.importance ?? 5;   // 1 massima
    this.hasCard = !!spec.card;
    this.card = spec.card || spec.id;
  }
  get label() { return this.name; }
}

// Quando il tempo corre. A «10 anni al secondo» la Terra farebbe ogni secondo dieci giri attorno al Sole e tremilaseicento su sé stessa: su uno schermo che si ridisegna 60 o 120 volte al secondo
// non è un moto, è un lampeggio. Finché un corpo fa meno di un giro al secondo è esattamente al suo posto; oltre ha un orologio suo, più lento, e lo si vede girare; appena il tempo rallenta scivola
// in mezzo secondo dov'è davvero. È un compressore, come nella musica: chi è più veloce resta più veloce, ma nessuno passa i due giri al secondo.
const freno = (w) => (w <= 1 ? w : 2 - 1 / (1 + 0.25 * Math.log(w)));
const ASSE = 6500 * 365.25;               // giorni al secondo oltre i quali l'asse della Terra non corre più
const TORNA = 0.6;                       // secondi per tornare al proprio posto
const GIORNI_FASCE = { main: 500, kuiper: 36000, oort: 1e6 };       // quanti giorni al secondo, al massimo, corrono le fasce di asteroidi (i Troiani stanno con Giove)
const colonna = (R, j) => [R[0][j], R[1][j], R[2][j]], giri = (b) => b._giri ??= (() => { const r = b.spec.rot || {}; return r.iau && r.iau !== 'Moon' ? A.giriAlGiorno(r.iau) : r.period ? 1 / r.period : 0; })();
const ruota = (v, n, a) => { const c = Math.cos(a), s = Math.sin(a), k = vdot(n, v) * (1 - c), x = vcross(n, v); return [v[0] * c + x[0] * s + n[0] * k, v[1] * c + x[1] * s + n[1] * k, v[2] * c + x[2] * s + n[2] * k]; };
const piano = (v, n) => vnorm(vsub(v, vscale(n, vdot(v, n)))), angolo = (a, b, n) => Math.atan2(vdot(vcross(a, b), n), vdot(a, b));      // la parte di v perpendicolare a n; di quanto si gira attorno a n per andare da a a b

export class World {
  constructor() {
    this.ribolle = 0; this.nubi = 0;     // secondi della superficie del Sole e delle nubi della Terra: con il tempo che corre cambiano in fretta, ma non all'impazzata
    this.fasce = {};                     // e i giorni delle fasce di asteroidi
    this.bodies = [];
    this.byId = new Map();
    this.mix = 0;                        // 0 = leggibile, 1 = vera
    this.jd = J2000;
    this.sun = null;
    this.stars = [];                     // stelle senza genitore: il Sole e le stelle dei sistemi extrasolari
  }

  add(spec) {
    const b = new Body(spec);
    this.bodies.push(b);
    this.byId.set(b.id, b);
    if (spec.parent) {
      const p = this.byId.get(spec.parent);
      if (!p) throw new Error('genitore non trovato: ' + spec.parent + ' per ' + spec.id);
      b.parent = p; p.children.push(b);
    } else if (b.kind === 'star' && (b.id === 'sun' || !this.sun)) this.sun = b;   // il Sole resta il Sole anche quando si aggiungono altre stelle
    // satellite = corpo che orbita attorno a qualcosa che non è una stella (luna, ISS…); eredita il fattore di ingrandimento del genitore
    b.sat = !!(b.parent && b.parent.kind !== 'star');
    b.system = b.sat ? (b.parent.system || b.parent) : b;
    // la stella attorno a cui si compone la scala leggibile (il Sole, o la stella di un sistema extrasolare)
    let r = b; while (r.parent) r = r.parent;
    b.root = r;
    if (b.kind === 'star' && !b.parent) this.stars.push(b);
    return b;
  }

  get(id) { return this.byId.get(id); }

  // toglie un corpo (e i suoi figli): usato per i sistemi extrasolari caricati a richiesta
  remove(id) {
    const b = this.byId.get(id);
    if (!b) return;
    for (const c of [...b.children]) this.remove(c.id);
    this.bodies = this.bodies.filter((x) => x !== b);
    this.byId.delete(id);
    if (b.parent) b.parent.children = b.parent.children.filter((x) => x !== b);
    this.stars = this.stars.filter((x) => x !== b);
    b.removed = true;
  }

  // ------------------------------------------------------------------------------------- stato vero
  // un passo di tempo: dt secondi veri, `passo` giorni al secondo (0 = in pausa)
  scorri(dt, passo) {
    const v = Math.abs(passo), S = passo * DAY_S; this.ribolle += clamp(S, -400, 400) * dt; this.nubi = (this.nubi || (this.jd - J2000) % 3000 * DAY_S) + clamp(S, -9000, 9000) * dt;
    for (const [k, m] of Object.entries(GIORNI_FASCE)) this.fasce[k] = (this.fasce[k] ?? (this.jd - J2000) % 1e6) + clamp(passo, -m, m) * dt;
    // l'asse della Terra fa un giro in ventiseimila anni, e la vista da vicino lo segue: al massimo un giro ogni quattro secondi
    const T = this.get('earth');
    if (T && v > ASSE) { this.asse = (this.asse ?? this.jd) + Math.sign(passo) * ASSE * dt; T.polo = null; }
    else if (T && this.asse != null) { this.asse = null; T.polo = { da: T.north, t: 0 }; }
    else if (T && T.polo && (T.polo.t += dt / 1.2) >= 1) T.polo = null;
    for (const b of this.bodies) {
      if (b.torna && (b.torna.t += dt / TORNA) >= 1) b.torna = null;
      if (b.gira && (b.gira.t += dt / TORNA) >= 1) b.gira = null;
      const e = b.spec.eph, r2 = b.parent && (b.spec.el || e) ? vdot(b.rel, b.rel) : 0, w = r2 && v ? vlen(vcross(b.rel, b.relVel)) / r2 * DAY_S * v / TAU : 0;       // giri al secondo sull'orbita
      if (w > 1) { b.oro = (b.oro ?? this.jd) + passo * dt * freno(w) / w; b.torna = null; } else if (b.oro != null) { b.oro = null; b.torna = { da: b.rel, n: vnorm(vcross(b.rel, b.relVel)), t: 0 }; }
      if (!b.rotM) continue; const g = giri(b);                                                                          // giri su sé stesso in un giorno
      if (Math.abs(g) * v > 1.01) { b.X = ruota(piano(b.X || colonna(b.rotM, 0), b.north), b.north, Math.sign(g * passo) * dt * TAU); b.gira = null; } else if (b.X) { b.gira = { da: b.X, t: 0 }; b.X = null; }
    }
  }
  // tutti dove sono davvero, subito
  esatto() { this.asse = null; for (const b of this.bodies) b.oro = b.torna = b.X = b.gira = b.polo = null; }
  // dalla posizione in cui si vedeva a quella vera, lungo l'orbita; e se in tanti anni l'orbita si è inclinata, si raddrizza insieme
  _posto(b) {
    const q = b.torna, n = vnorm(vcross(b.rel, b.relVel)); b.vero = { rel: b.rel, relVel: b.relVel }; if (!n.every(isFinite) || !q.n.every(isFinite)) { b.torna = b.vero = null; return; }
    if (q.fi === undefined) {
      const a = vcross(n, q.n), s = vlen(a); q.asse = s > 1e-7 ? vscale(a, 1 / s) : null; q.piega = q.asse ? Math.atan2(s, vdot(n, q.n)) : 0;
      q.fi = angolo(piano(b.rel, n), piano(q.asse ? ruota(q.da, q.asse, -q.piega) : q.da, n), n); q.k = vlen(q.da) / vlen(b.rel);
    }
    const f = 1 - smoothstep(0, 1, q.t), gira = (v) => { const r = ruota(v, n, q.fi * f); return q.asse ? ruota(r, q.asse, q.piega * f) : r; };
    b.rel = vscale(gira(b.rel), 1 + (q.k - 1) * f); b.relVel = gira(b.relVel);
  }

  updateTrue(ora) {
    this.jd = ora;
    for (const b of this.bodies) {
      const s = b.spec, jd = b.oro ?? ora;
      let st = null; b.vero = null;
      if (s.eph === 'sun') { b.rel = [0, 0, 0]; b.relVel = [0, 0, 0]; }
      else if (s.getPos) { b.rel = s.getPos(jd); b.relVel = s.getVel ? s.getVel(jd) : [0, 0, 0]; }
      else if (s.eph === 'planet') {
        st = A.planetState(s.ephName, jd);
        b.rel = st.pos; b.relVel = st.vel;
      } else if (s.eph === 'moon') {
        st = A.moonState(jd);
        b.rel = st.pos; b.relVel = st.vel;
      } else if (s.eph === 'jm') {
        if (!this._jm || this._jmJd !== jd) { this._jm = A.jupiterMoons(jd); this._jmJd = jd; }
        st = this._jm[s.ephName];
        b.rel = st.pos; b.relVel = st.vel;
      } else if (s.el) {
        st = keplerFromElements(s.el, jd, b.parent ? (b.parent.gm || A.GM[b.parent.spec.ephName] || GM_SUN) : GM_SUN, b.gm);
        b.rel = st.pos; b.relVel = st.vel;
      } else if (s.traj) {
        st = trajState(s.traj, jd);
        b.rel = st.pos; b.relVel = st.vel;
        b.active = !(st.before || (st.after && !s.extrapolate));
      }
      if (b.torna) this._posto(b);
      if (s.activeFrom !== undefined && ora < s.activeFrom) b.active = false;
      else if (!s.traj) b.active = true;
      if (b.parent && (s.eph === 'moon' || s.eph === 'jm' || (s.el && !s.el.helio) || s.relTo)) {
        // posizione relativa al genitore
        b.tpos = vadd(b.parent.tpos, b.rel);
        b.tvel = vadd(b.parent.tvel, b.relVel);
      } else {
        b.tpos = b.rel; b.tvel = b.relVel;
        if (b.parent && b.parent !== this.sun) { /* corpi con eph eliocentrica ma genitore diverso: nessun ricalcolo */ }
      }
      // orientamento
      this._rotation(b, s.eph === 'moon' ? jd : s.ephName === 'Earth' ? this.asse ?? ora : ora);
      if (b.polo) { const f = smoothstep(0, 1, b.polo.t); b.north = vnorm(vadd(vscale(b.polo.da, 1 - f), vscale(b.north, f))); }
      if (b.X || b.gira || b.polo) {
        const Z = b.north, q = b.gira; let x = piano(b.X || colonna(b.rotM, 0), Z);
        if (b.X) b.X = x; else if (q) { q.fi ??= angolo(x, piano(q.da, Z), Z); x = ruota(x, Z, q.fi * (1 - smoothstep(0, 1, q.t))); }
        const y = vcross(Z, x); b.rotM = [0, 1, 2].map((i) => [x[i], y[i], Z[i]]);
      }
    }
  }

  _rotation(b, jd) {
    const s = b.spec;
    if (s.rot && s.rot.iau) {
      const r = A.bodyRotation(s.rot.iau, jd);
      b.rotM = r.R; b.north = r.north;
      if (b.torna && s.eph === 'moon') b.rotM = A.synchronousRotation(b.rel, b.north);
    } else if (s.rot && s.rot.sync && b.parent) {
      const rp = vsub(b.tpos, b.parent.tpos);
      b.rotM = A.synchronousRotation(rp, b.parent.north);
      b.north = b.parent.north;
    } else if (s.rot && s.rot.period) {
      // rotazione uniforme attorno a un asse (ra, dec in gradi)
      const ra = (s.rot.ra ?? 0) * DEG, de = (s.rot.dec ?? 90) * DEG;
      const W = ((s.rot.w0 ?? 0) + 360 * (jd - J2000) / s.rot.period) * DEG;
      const al = ra, Aa = al + Math.PI / 2, Bq = Math.PI / 2 - de;
      const cA = Math.cos(Aa), sA = Math.sin(Aa), cB = Math.cos(Bq), sB = Math.sin(Bq), cW = Math.cos(W), sW = Math.sin(W);
      const Rz1 = [[cA, -sA, 0], [sA, cA, 0], [0, 0, 1]], Rx = [[1, 0, 0], [0, cB, -sB], [0, sB, cB]], Rz2 = [[cW, -sW, 0], [sW, cW, 0], [0, 0, 1]];
      const mul = (X, Y) => X.map((r) => [0, 1, 2].map((j) => r[0] * Y[0][j] + r[1] * Y[1][j] + r[2] * Y[2][j]));
      b.rotM = mul(mul(Rz1, Rx), Rz2);
      b.north = [Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)];
    } else if (s.rot && s.rot.lvlh && b.parent) {
      // l'assetto della Stazione Spaziale: il davanti lungo la velocità, il ventre sempre verso la Terra (gira su sé stessa una volta per orbita)
      const Z = vnorm(vscale(b.rel, -1)), Y = vnorm(vcross(Z, b.relVel)), X = vcross(Y, Z);
      b.rotM = [0, 1, 2].map((i) => [X[i], Y[i], Z[i]]); b.north = vscale(Z, -1); b.ahead = X;
    }
  }

  // ------------------------------------------------------------------------------------- stato di visualizzazione
  // il raggio con cui un corpo si vede nella scala data (0 leggibile, 1 vera)
  raggio(o, mix) { return (o && (o.k0 ? o.R * Math.pow(o.k0, 1 - mix) : o.drad)) || 0; }
  updateDisplay(mix) {
    this.mix = mix;
    for (const b of this.bodies) {
      const sys = b.system;
      // fattore di ingrandimento del sistema
      let k0 = 1;
      if (sys.kind === 'star') k0 = sys === this.sun ? 3.0 : Math.min(3.0, Math.max(1.2, 3.0 * Math.pow(sys.R / 695700, -0.15)));
      else if (sys.kind === 'planet' || sys.kind === 'dwarf' || sys.kind === 'asteroid' || sys.kind === 'comet' || sys.kind === 'interstellar') k0 = readableK(sys.R);
      b.k0 = k0; b.k = Math.pow(k0, 1 - mix);
      b.drad = b.R * b.k;
      if (b.kind === 'star' && !b.parent) { b.dposFlat = b === this.sun ? [0, 0, 0] : b.tpos.slice(); continue; }
      if (b.sat) {
        b.dposFlat = vadd(b.parent.dposFlat, vscale(vsub(b.tpos, b.parent.tpos), b.k));
      } else {
        const root = b.root || this.sun;
        b.dposFlat = vadd(root.dposFlat, warpVec(vsub(b.tpos, root.tpos), mix));
      }
    }
    const G = this.gravity;
    if (G && G.on) G.apply(this); else for (const b of this.bodies) b.dpos = b.dposFlat;
  }

  update(jd, mix) { this.updateTrue(jd); this.updateDisplay(mix); }

  // orbita osculatrice del corpo rispetto al genitore (in coordinate vere, relative al genitore)
  orbitOf(b, jd) {
    if (!b.parent) return null;
    const mu = (b.parent.gm || A.GM[b.parent.spec.ephName] || GM_SUN) + (b.gm || 0);
    const q = b.vero || b, o = A.orbitFromState(q.rel, q.relVel, mu);
    return o;
  }
}

// ----------------------------------------------------------------------------------------- elementi kepleriani
// el: { a (km), e, i, node, peri, M0 (gradi), epoch (JD), n (gradi/giorno, opzionale), nodeRate, periRate (gradi/anno), frame: 'eq'|'ecl' }
export function keplerFromElements(el, jd, mu, gmBody = 0) {
  const dt = jd - el.epoch;
  const yrs = dt / 365.25;
  const e = el.e;
  const a = el.a;
  const muT = mu + gmBody;
  const nRad = el.n !== undefined ? el.n * DEG : (a > 0 ? Math.sqrt(muT / (a * a * a)) * DAY_S : Math.sqrt(muT / (-a * a * a)) * DAY_S); // rad/giorno
  const M = el.M0 * DEG + nRad * dt;
  const Om = (el.node + (el.nodeRate || 0) * yrs) * DEG;
  const w = (el.peri + (el.periRate || 0) * yrs) * DEG;
  const { P, Q } = A.orbitBasis(el.i * DEG, Om, w);
  const st = A.keplerState(a, e, M, P, Q, muT);
  if (el.frame === 'ecl') return { pos: A.eclToEq(st.pos), vel: A.eclToEq(st.vel) };
  if (el.pole) {
    // piano di riferimento inclinato: asse z = polo (ra, dec in gradi). Si ruota dal piano di riferimento all'equatoriale
    const ra = el.pole.ra * DEG, de = el.pole.dec * DEG;
    const zax = [Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)];
    const xax = vnorm([-Math.sin(ra), Math.cos(ra), 0]);       // nodo sull'equatore: verso l'ascensione retta + 90°
    const yax = [zax[1] * xax[2] - zax[2] * xax[1], zax[2] * xax[0] - zax[0] * xax[2], zax[0] * xax[1] - zax[1] * xax[0]];
    const m = (v) => [xax[0] * v[0] + yax[0] * v[1] + zax[0] * v[2], xax[1] * v[0] + yax[1] * v[1] + zax[1] * v[2], xax[2] * v[0] + yax[2] * v[1] + zax[2] * v[2]];
    return { pos: m(st.pos), vel: m(st.vel) };
  }
  return st;
}

// ----------------------------------------------------------------------------------------- traiettorie da tabella
// traj: { jd: [...], p: Float64Array/array piatto [x,y,z]*n (km), v: [vx,vy,vz]*n (km/s), frame: 'eq' }, interpolazione di Hermite cubica
export function trajState(tr, jd) {
  const t = tr.jd, n = t.length;
  if (jd <= t[0]) {
    // prima del lancio: ferma sul primo punto
    return { pos: [tr.p[0], tr.p[1], tr.p[2]], vel: [0, 0, 0], before: true };
  }
  if (jd >= t[n - 1]) {
    const i = n - 1, dt = (jd - t[i]) * DAY_S;
    return { pos: [tr.p[3 * i] + tr.v[3 * i] * dt, tr.p[3 * i + 1] + tr.v[3 * i + 1] * dt, tr.p[3 * i + 2] + tr.v[3 * i + 2] * dt], vel: [tr.v[3 * i], tr.v[3 * i + 1], tr.v[3 * i + 2]], after: true };
  }
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (t[mid] <= jd) lo = mid; else hi = mid; }
  const h = (t[hi] - t[lo]) * DAY_S, s = (jd - t[lo]) / (t[hi] - t[lo]);
  const s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  const d00 = 6 * s2 - 6 * s, d10 = 3 * s2 - 4 * s + 1, d01 = -6 * s2 + 6 * s, d11 = 3 * s2 - 2 * s;
  const pos = [0, 0, 0], vel = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const p0 = tr.p[3 * lo + c], p1 = tr.p[3 * hi + c], v0 = tr.v[3 * lo + c], v1 = tr.v[3 * hi + c];
    pos[c] = h00 * p0 + h10 * h * v0 + h01 * p1 + h11 * h * v1;
    vel[c] = (d00 * p0 + d10 * h * v0 + d01 * p1 + d11 * h * v1) / h;
  }
  return { pos, vel };
}

// ----------------------------------------------------------------------------------------- elenco iniziale dei corpi
// Colori in lineare, raggi in km.
const S = (it, en) => ({ it, en });
export const BASE_SPECS = [
  { id: 'sun', kind: 'star', name: S('Sole', 'Sun'), R: 695700, gm: GM_SUN, eph: 'sun', rot: { iau: 'Sun' }, importance: 1, color: [1.0, 0.8, 0.52],
    app: { kind: 3, T: 5772, L: 5.5 } },
  { id: 'mercury', kind: 'planet', Rm: 2439.4, name: S('Mercurio', 'Mercury'), R: 2439.4, gm: 22031.868, eph: 'planet', ephName: 'Mercury', rot: { iau: 'Mercury' }, parent: 'sun', importance: 2, color: [0.75, 0.72, 0.68],
    app: { kind: 1, colA: [0.045, 0.043, 0.040], colB: [0.20, 0.185, 0.17], colC: [0.30, 0.28, 0.26], crat: 1.3, seed: 3 } },
  { id: 'venus', kind: 'planet', Rm: 6051.8, name: S('Venere', 'Venus'), R: 6051.8, gm: 324858.592, eph: 'planet', ephName: 'Venus', rot: { iau: 'Venus' }, parent: 'sun', importance: 2, color: [1.0, 0.9, 0.65],
    app: { kind: 5, atm: [1.0, 0.82, 0.5, 0.012, 0.8] } },
  { id: 'earth', kind: 'planet', Rm: 6371.0, name: S('Terra', 'Earth'), R: 6378.137, flat: 0.99664719, gm: 398600.436, eph: 'planet', ephName: 'Earth', rot: { iau: 'Earth' }, parent: 'sun', importance: 1, color: [0.5, 0.75, 1.0],
    app: { kind: 4, tex: 'earth', clouds: 1, atm: [0.28, 0.52, 1.0, 0.014, 1.0] } },
  { id: 'moon', kind: 'moon', name: S('Luna', 'Moon'), R: 1737.4, gm: 4902.8, eph: 'moon', rot: { iau: 'Moon' }, parent: 'earth', importance: 2, color: [0.85, 0.85, 0.85],
    app: { kind: 0, tex: 'moon' } },
  { id: 'mars', kind: 'planet', Rm: 3389.5, name: S('Marte', 'Mars'), R: 3396.2, flat: 0.99411, gm: 42828.375, eph: 'planet', ephName: 'Mars', rot: { iau: 'Mars' }, parent: 'sun', importance: 2, color: [1.0, 0.55, 0.35],
    app: { kind: 0, tex: 'mars', atm: [0.95, 0.62, 0.45, 0.008, 0.3] } },
  { id: 'jupiter', kind: 'planet', Rm: 69911, name: S('Giove', 'Jupiter'), R: 71492, flat: 0.93512, gm: 126712764.1, eph: 'planet', ephName: 'Jupiter', rot: { iau: 'Jupiter' }, parent: 'sun', importance: 1, color: [0.9, 0.78, 0.6],
    app: { kind: 2, tex: 'jupiter', colA: [0.55, 0.38, 0.25], colB: [0.85, 0.72, 0.55], colC: [0.7, 0.5, 0.3], atm: [0.85, 0.78, 0.65, 0.004, 0.15] } },
  { id: 'io', kind: 'moon', name: S('Io', 'Io'), R: 1821.6, gm: 5959.9, eph: 'jm', ephName: 'io', rot: { sync: true }, parent: 'jupiter', importance: 3, color: [1.0, 0.9, 0.4],
    app: { kind: 0, tex: 'io' } },
  { id: 'europa', kind: 'moon', name: S('Europa', 'Europa'), R: 1560.8, gm: 3202.7, eph: 'jm', ephName: 'europa', rot: { sync: true }, parent: 'jupiter', importance: 3, color: [0.9, 0.88, 0.8],
    app: { kind: 0, tex: 'europa' } },
  { id: 'ganymede', kind: 'moon', name: S('Ganimede', 'Ganymede'), R: 2634.1, gm: 9887.8, eph: 'jm', ephName: 'ganymede', rot: { sync: true }, parent: 'jupiter', importance: 3, color: [0.75, 0.72, 0.68],
    app: { kind: 0, tex: 'ganymede' } },
  { id: 'callisto', kind: 'moon', name: S('Callisto', 'Callisto'), R: 2410.3, gm: 7179.3, eph: 'jm', ephName: 'callisto', rot: { sync: true }, parent: 'jupiter', importance: 3, color: [0.6, 0.55, 0.5],
    app: { kind: 0, tex: 'callisto' } },
  { id: 'saturn', kind: 'planet', Rm: 58232, name: S('Saturno', 'Saturn'), R: 60268, flat: 0.90203, gm: 37940584.8, eph: 'planet', ephName: 'Saturn', rot: { iau: 'Saturn' }, parent: 'sun', importance: 1, color: [0.95, 0.85, 0.6],
    app: { kind: 2, tex: 'saturn', colA: [0.7, 0.58, 0.38], colB: [0.9, 0.8, 0.6], colC: [0.8, 0.68, 0.45], ring: { in: 74500, out: 140300 }, atm: [0.9, 0.82, 0.6, 0.004, 0.12] } },
  { id: 'uranus', kind: 'planet', Rm: 25362, name: S('Urano', 'Uranus'), R: 25559, flat: 0.97707, gm: 5794556.4, eph: 'planet', ephName: 'Uranus', rot: { iau: 'Uranus' }, parent: 'sun', importance: 2, color: [0.6, 0.9, 0.92],
    app: { kind: 6, colA: [0.30, 0.62, 0.68], colB: [0.42, 0.74, 0.78], colC: [0.5, 0.8, 0.84], atm: [0.5, 0.85, 0.9, 0.006, 0.5] } },
  { id: 'neptune', kind: 'planet', Rm: 24622, name: S('Nettuno', 'Neptune'), R: 24764, flat: 0.98293, gm: 6836527.1, eph: 'planet', ephName: 'Neptune', rot: { iau: 'Neptune' }, parent: 'sun', importance: 2, color: [0.4, 0.55, 1.0],
    app: { kind: 2, tex: 'neptune', colA: [0.1, 0.25, 0.6], colB: [0.2, 0.4, 0.8], colC: [0.3, 0.5, 0.9], atm: [0.3, 0.5, 1.0, 0.006, 0.5] } },
  { id: 'pluto', kind: 'dwarf', name: S('Plutone', 'Pluto'), R: 1188.3, gm: 975.5, eph: 'planet', ephName: 'Pluto', rot: { iau: 'Pluto' }, parent: 'sun', importance: 3, color: [0.85, 0.75, 0.65],
    app: { kind: 0, tex: 'pluto', atm: [0.5, 0.6, 0.9, 0.01, 0.15] } },
];

export function buildWorld(extraSpecs = []) {
  const w = new World();
  for (const s of BASE_SPECS) w.add(s);
  for (const s of extraSpecs) w.add(s);
  return w;
}
