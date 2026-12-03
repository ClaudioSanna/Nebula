// Sistemi di esopianeti: dal catalogo NASA Exoplanet Archive alla scena. Un sistema si carica nel mondo solo quando serve
// (ricerca, tocco, viaggio): la stella con i suoi pianeti su orbite kepleriane. Nessun dato inventato: dove manca un parametro
// si dice "stimato" e si ricava dalla terza legge di Keplero o da relazioni massa–raggio.
import { PC, DEG, J2000, mulberry32, starHDR } from './util.js';
import * as A from './astro.js';
import { GM_SUN } from './world.js';

const AU = 149597870.7;
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// colore e luminosità stellari
export function starPhysics({ teff, rad, mass, lum, spect }) {
  let T = teff || 0;
  if (!T && spect) {
    const c = spect[0], m = { O: 38000, B: 15000, A: 8800, F: 6700, G: 5700, K: 4600, M: 3300 };
    T = m[c] || 5000;
  }
  if (!T) T = 5000;
  let L = lum !== undefined && lum !== null && !isNaN(lum) ? Math.pow(10, lum) : null;
  let R = rad || null;
  if (!R && L) R = Math.sqrt(L) * Math.pow(5772 / T, 2);
  if (!L && R) L = R * R * Math.pow(T / 5772, 4);
  if (!R) { R = mass ? Math.pow(mass, 0.8) : 1; L = R * R * Math.pow(T / 5772, 4); }
  return { T, R, L };
}

// raggio da massa (masse terrestri), relazione approssimata: rocciosi R ∝ M^0.28, Nettuniani R ∝ M^0.59, giganti ≈ costante
export function radiusFromMass(m) {
  if (m < 2) return Math.pow(m, 0.28);
  if (m < 130) return 0.93 * Math.pow(m, 0.59);
  return 11.0;
}
export function massFromRadius(r) {
  if (r < 1.5) return Math.pow(r, 1 / 0.28);
  if (r < 8) return Math.pow(r / 0.93, 1 / 0.59);
  return 300;
}

export class ExoSystems {
  constructor(app, data) {
    this.app = app;
    this.cols = data.cols;
    this.meta = data.meta;
    this.hosts = new Map();      // nome della stella → { name, ra, dec, dist, star, planets[] }
    this.planets = new Map();    // nome del pianeta → riga
    this.loaded = [];            // ordine di caricamento
    const ix = {}; data.cols.forEach((c, i) => { ix[c] = i; });
    for (const r of data.rows) {
      const o = {}; for (const c of data.cols) o[c] = r[ix[c]];
      let h = this.hosts.get(o.hostname);
      if (!h) {
        h = { name: o.hostname, ra: o.ra, dec: o.dec, dist: o.sy_dist, snum: o.sy_snum, hd: o.hd_name, hip: o.hip_name,
          star: { spect: o.st_spectype, teff: o.st_teff, rad: o.st_rad, mass: o.st_mass, lum: o.st_lum, age: o.st_age, met: o.st_met, vmag: o.sy_vmag, kmag: o.sy_kmag }, planets: [] };
        this.hosts.set(o.hostname, h);
      }
      h.planets.push(o);
      this.planets.set(o.pl_name, o);
    }
    for (const h of this.hosts.values()) h.planets.sort((a, b) => (a.pl_orbsmax ?? a.pl_orbper ?? 1e9) - (b.pl_orbsmax ?? b.pl_orbper ?? 1e9));
  }

  hostOf(plName) { const p = this.planets.get(plName); return p ? this.hosts.get(p.hostname) : null; }
  hostId(name) { return 'exo:' + name; }
  planetId(name) { return 'exop:' + name; }

  // posizione del sistema (km, equatoriale J2000, eliocentrica)
  posOf(h) {
    const v = A.raDecToVec(h.ra, h.dec);
    const d = (h.dist || 100) * PC;
    return [v[0] * d, v[1] * d, v[2] * d];
  }

  // parametri orbitali di un pianeta: a (UA), periodo (giorni), con indicazione di cosa è stimato
  orbitParams(p, h, idx) {
    const M = h.star.mass || 1;
    let a = p.pl_orbsmax, P = p.pl_orbper, est = false;
    if (!a && P) { a = Math.cbrt(M * Math.pow(P / 365.25, 2)); est = true; }
    if (a && !P) { P = 365.25 * Math.sqrt(a * a * a / M); est = true; }
    if (!a) { a = 0.05 * Math.pow(1.9, idx); P = 365.25 * Math.sqrt(a * a * a / M); est = true; }
    return { a, P, est };
  }

  // aspetto in base a raggio e temperatura di equilibrio
  look(p, rEarth, seed) {
    const Teq = p.pl_eqt || 300;
    if (rEarth > 8) {
      const hot = Math.min(1, Math.max(0, (Teq - 800) / 1200));
      const cold = Math.min(1, Math.max(0, (400 - Teq) / 300));
      const base = hot > 0.2 ? [0.1, 0.09, 0.12] : [0.62, 0.52, 0.38];
      const col = (c, k) => c.map((x, i) => x * (1 - k) + [0.2, 0.3, 0.6][i] * k);
      const A_ = col(base, cold * 0.5), B_ = col([0.88, 0.78, 0.6], cold * 0.6);
      return { kind: 2, colA: A_.map((x) => Math.pow(x, 2.2)), colB: B_.map((x) => Math.pow(x, 2.2)), colC: B_.map((x) => Math.pow(x * 0.8, 2.2)), atm: [0.7, 0.75, 0.9, 0.004, 0.2] };
    }
    if (rEarth > 1.7) return { kind: 6, colA: [0.1, 0.25, 0.42], colB: [0.22, 0.4, 0.6], colC: [0.3, 0.5, 0.7], atm: [0.45, 0.7, 0.95, 0.006, 0.5] };
    const t = Math.min(1, Math.max(0, (Teq - 200) / 900));
    const A_ = [0.06 + t * 0.2, 0.05 + t * 0.06, 0.05 + t * 0.03], B_ = [0.2 + t * 0.4, 0.17 + t * 0.12, 0.14 + t * 0.04], C_ = [0.3, 0.26, 0.22];
    return { kind: 1, colA: A_, colB: B_, colC: C_, crat: 0.8, seed: seed % 97 + 1 };
  }

  // carica il sistema nel mondo (se non c'è già) e restituisce la stella
  ensure(hostName) {
    const w = this.app.world;
    const id = this.hostId(hostName);
    let star = w.get(id);
    if (star) { this._touch(hostName); return star; }
    const h = this.hosts.get(hostName);
    if (!h) return null;
    const ph = starPhysics(h.star);
    const pos = this.posOf(h);
    const nm = { it: h.name, en: h.name };
    w.add({
      id, kind: 'star', name: nm, R: ph.R * 695700, gm: (h.star.mass || 1) * GM_SUN, getPos: () => pos, card: id, importance: 5,
      color: [1, 0.9, 0.7], app: { kind: 3, T: ph.T, L: starHDR(ph.T) }, exoHost: h,
    });
    const pole = { ra: h.ra, dec: h.dec };
    h.planets.forEach((p, idx) => {
      const { a, P, est } = this.orbitParams(p, h, idx);
      const rnd = mulberry32(hash(p.pl_name));
      let rE = p.pl_rade, mE = p.pl_bmasse, rEst = false;
      if (!rE && mE) { rE = radiusFromMass(mE); rEst = true; }
      if (!mE && rE) mE = massFromRadius(rE);
      if (!rE) { rE = 2.0; rEst = true; }
      if (!mE) mE = massFromRadius(rE);
      const inc = p.pl_orbincl ?? (p.discoverymethod === 'Transit' ? 89 + rnd() : Math.acos(1 - 2 * rnd()) / DEG);
      const spec = {
        id: this.planetId(p.pl_name), kind: 'planet', name: { it: p.pl_name, en: p.pl_name }, R: rE * 6371, gm: 398600.436 * mE, parent: id,
        el: { a: a * AU, e: Math.min(0.95, p.pl_orbeccen ?? 0), i: inc, node: rnd() * 360, peri: p.pl_orblper ?? rnd() * 360, M0: rnd() * 360, epoch: J2000, n: 360 / P, pole },
        importance: 6, color: [0.8, 0.85, 1.0], app: this.look(p, rE, hash(p.pl_name)), card: this.planetId(p.pl_name), exo: p, exoEst: { orbit: est, radius: rEst },
      };
      try { w.add(spec); } catch (e) { console.warn(e); }
    });
    this._touch(hostName);
    return w.get(id);
  }

  _touch(hostName) {
    this.loaded = this.loaded.filter((x) => x !== hostName); this.loaded.push(hostName);
    // al massimo tre sistemi alla volta
    while (this.loaded.length > 3) {
      const old = this.loaded.shift();
      if (this.app.nav.target && this.app.nav.target.id && (this.app.nav.target.id === this.hostId(old) || (this.app.nav.target.parent && this.app.nav.target.parent.id === this.hostId(old)))) { this.loaded.push(old); break; }
      this.app.world.remove(this.hostId(old));
    }
  }
}
