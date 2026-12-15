// Telo di gravità: ogni massa scava un pozzo in un telo steso sul piano del suo sistema (la figura classica dello spazio-tempo curvo).
// Non è in scala e non è relatività: è un disegno didattico. La profondità dei pozzi segue la larghezza (il raggio di Hill per pianeti e lune,
// un quarto del sistema per la stella), così la forma si legge a ogni scala. Quando il livello è acceso corpi, orbite e telo scendono insieme
// lungo il pozzo (dpos = dposFlat − n·profondità); luce e ombre si calcolano ancora sulle posizioni piatte.
import { ECL_NORTH } from './astro.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const WELL_KINDS = new Set(['planet', 'dwarf', 'moon']);

export class Gravity {
  constructor() {
    this.g = 0; this.goal = 0;               // quanto è acceso (0..1) e dove sta andando
    this.sys = new Map();                    // stella → { n, e1, e2, wells, depthMax }
  }
  get on() { return this.g > 0.002; }
  set(on) { this.goal = on ? 1 : 0; }
  step(dt) {
    this.g += (this.goal - this.g) * (1 - Math.exp(-dt * 2.4));
    if (Math.abs(this.goal - this.g) < 0.004) this.g = this.goal;
  }

  sysOf(b, world) { return b.kind === 'star' && !b.parent ? b : (b.root && b.root.kind === 'star' ? b.root : world.sun); }

  // pozzi di ogni sistema, dalle posizioni piatte (dposFlat)
  build(world) {
    this.sys.clear();
    const get = (star) => {
      let s = this.sys.get(star);
      if (!s) { s = { star, n: ECL_NORTH, wells: [], depthMax: 1, rOut: 0 }; this.sys.set(star, s); }
      return s;
    };
    for (const b of world.bodies) {
      if (b.visible === false || b.active === false) continue;
      if (b.kind === 'star' && !b.parent) { get(b); continue; }
      if (!WELL_KINDS.has(b.kind) || !(b.gm > 0) || !b.parent || !(b.parent.gm > 0)) continue;
      const s = get(this.sysOf(b, world));
      const R = len(sub(b.dposFlat, b.parent.dposFlat));
      if (b.kind !== 'moon' && b.parent === s.star) s.rOut = Math.max(s.rOut, R);
      let w = 1.6 * R * Math.cbrt(b.gm / (3 * b.parent.gm));
      w = Math.min(Math.max(w, 3 * b.drad), 0.3 * R);
      s.wells.push({ c: b.dposFlat, w, d: 1.0 * w, w2: w * w, cut2: 64 * w * w, star: false });
    }
    for (const s of this.sys.values()) {
      const st = s.star;
      // normale: l'eclittica per il Sole; per le altre stelle il piano del primo pianeta (se noto), orientato come l'eclittica
      let n = ECL_NORTH;
      if (st !== world.sun) {
        const p = world.bodies.find((x) => x.parent === st && x.rel && x.relVel);
        if (p) { const c = cross(p.rel, p.relVel); if (len(c) > 0) { n = norm(c); if (dot(n, ECL_NORTH) < 0) n = [-n[0], -n[1], -n[2]]; } }
      }
      s.n = n;
      const a = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      s.e1 = norm(sub(a, [n[0] * dot(a, n), n[1] * dot(a, n), n[2] * dot(a, n)]));
      s.e2 = cross(n, s.e1);
      const R = s.rOut > 0 ? s.rOut : 60 * st.drad;
      const rOut = Math.max(R, 20 * st.drad);
      const w = 0.25 * rOut;
      s.rOut = rOut;
      s.wells.unshift({ c: st.dposFlat, w, d: 0.5 * rOut, eps: 0.15 * w, lnk: Math.log(1 + 1 / 0.15), star: true });
      s.depthMax = 0.5 * rOut;
    }
  }

  // profondità del telo (km, ≥ 0) nel punto p del sistema s
  depth(s, p) {
    let h = 0;
    const n = s.n;
    for (const q of s.wells) {
      const dx = p[0] - q.c[0], dy = p[1] - q.c[1], dz = p[2] - q.c[2];
      const qn = dx * n[0] + dy * n[1] + dz * n[2];
      const r2 = dx * dx + dy * dy + dz * dz - qn * qn;
      if (q.star) h += q.d * Math.log(1 + q.w / Math.sqrt(r2 + q.eps * q.eps)) / q.lnk;
      else if (r2 < q.cut2) h += q.d * Math.max(0, 1 / (1 + r2 / q.w2) - 1 / 65);
    }
    return h;
  }

  // punto del telo (o di un corpo) sceso lungo il pozzo
  point(s, p) {
    const h = this.g * this.depth(s, p), n = s.n;
    return [p[0] - n[0] * h, p[1] - n[1] * h, p[2] - n[2] * h];
  }

  apply(world) {
    this.build(world);
    for (const b of world.bodies) {
      const s = this.sys.get(this.sysOf(b, world));
      b.dpos = s ? this.point(s, b.dposFlat) : b.dposFlat;
    }
  }
}
