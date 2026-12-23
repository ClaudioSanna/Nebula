// Sistemi di esopianeti: dal catalogo NASA Exoplanet Archive alla scena. Un sistema si carica nel mondo solo quando serve
// (ricerca, tocco, viaggio): la stella con i suoi pianeti su orbite kepleriane. Nessun dato inventato: dove manca un parametro
// si dice "stimato" e si ricava dalla terza legge di Keplero o da relazioni massa–raggio.
import { PC, DEG, J2000, mulberry32, starHDR } from './util.js';
import * as A from './astro.js';
import { GM_SUN } from './world.js';
// nomi dei sistemi che esistono solo nell'archivio degli esopianeti
export const EXO_HOST_NAME = {
  "Teegarden's Star": { it: 'Stella di Teegarden', en: 'Teegarden\u2019s Star' },
  'YZ Cet': { it: 'YZ Ceti', en: 'YZ Ceti' },
  'Luhman 16 A': { it: 'Luhman 16', en: 'Luhman 16' },
  // sistemi dell'archivio che sono stelle note: la sigla inglese abbreviata diventa il nome per esteso
  '51 Peg': { it: '51 Pegasi', en: '51 Pegasi', pfx: '51 Pegasi' }, 'WASP-39': { it: 'WASP-39 (Malmok)', en: 'WASP-39 (Malmok)', pfx: 'WASP-39' }, '55 Cnc': { it: '55 Cancri', en: '55 Cancri', pfx: '55 Cancri' }, 'bet Pic': { it: 'β Pictoris', en: 'β Pictoris', pfx: 'β Pictoris' },
  'eps Eri': { it: 'Epsilon Eridani', en: 'Epsilon Eridani', pfx: 'Epsilon Eridani' }, 'tau Cet': { it: 'Tau Ceti', en: 'Tau Ceti', pfx: 'Tau Ceti' }, 'eps Ind A': { it: 'Epsilon Indi A', en: 'Epsilon Indi A', pfx: 'Epsilon Indi A' },
  'Proxima Cen': { it: 'Proxima Centauri', en: 'Proxima Centauri', pfx: 'Proxima Centauri' }, "Barnard's star": { it: 'Stella di Barnard', en: 'Barnard\u2019s Star' },
  // nomi d'archivio diversi da quelli con cui i sistemi sono famosi: pfx sostituisce il nome del sistema anche in quello dei pianeti
  'KOI-351': { it: 'Kepler-90', en: 'Kepler-90', pfx: 'Kepler-90' },
  '2MASS J12073346-3932539': { it: '2M1207', en: '2M1207', pfx: '2M1207' },
};
// pianeti famosi con un nome proprio (Unione Astronomica Internazionale, NameExoWorlds) o un soprannome
export const EXO_PL_NAME = {
  '51 Peg b': { it: '51 Pegasi b (Dimidium)', en: '51 Pegasi b (Dimidium)' },
  'WASP-39 b': { it: 'WASP-39 b (Bocaprins)', en: 'WASP-39 b (Bocaprins)' },
  'HD 209458 b': { it: 'HD 209458 b (Osiride)', en: 'HD 209458 b (Osiris)' },
  'PSR B1257+12 b': { it: 'PSR B1257+12 b (Draugr)', en: 'PSR B1257+12 b (Draugr)' },
  'PSR B1257+12 c': { it: 'PSR B1257+12 c (Poltergeist)', en: 'PSR B1257+12 c (Poltergeist)' },
  'PSR B1257+12 d': { it: 'PSR B1257+12 d (Phobetor)', en: 'PSR B1257+12 d (Phobetor)' },
  '55 Cnc b': { it: '55 Cancri b (Galileo)', en: '55 Cancri b (Galileo)' },
  '55 Cnc c': { it: '55 Cancri c (Brahe)', en: '55 Cancri c (Brahe)' },
  '55 Cnc d': { it: '55 Cancri d (Lipperhey)', en: '55 Cancri d (Lipperhey)' },
  '55 Cnc e': { it: '55 Cancri e (Janssen)', en: '55 Cancri e (Janssen)' },
  '55 Cnc f': { it: '55 Cancri f (Harriot)', en: '55 Cancri f (Harriot)' },
  'eps Eri b': { it: 'Epsilon Eridani b (Ægir)', en: 'Epsilon Eridani b (Ægir)' },
};
// Sistemi di cui l'archivio non dà la distanza (dicembre 2026): [parsec, da dove viene, 1 = misura grossolana]. Senza, finirebbero tutti a 100 parsec e la scheda direbbe «0 anni luce».
const KS = 'NASA Exoplanet Archive, Kepler DR25';
export const DISTANZE = {
  'Luhman 16 A': [1.996, 'Bedin et al. 2024 (Hubble, Gaia)'], 'G 268-110': [9.77, 'exoplanet.eu'], 'WISE J033605.05-014350.4': [10.0, 'Kirkpatrick et al. 2021; Calissendorff et al. 2023'], 'SPECULOOS-3': [16.75, 'Gillon et al. 2024 (Gaia)'],
  'CD-35 2722 B': [22.39, 'NASA Exoplanet Archive, CD-35 2722'], 'CFHTWIR-Oph 98 A': [137, 'Open Exoplanet Catalogue'], 'mu2 Sco': [145.35, 'Hipparcos (HYG)'], '2MASS J11011926-7732383': [185, 'Gaia DR2'],
  'TOI-3540 A': [282, 'exoplanet.eu; Yee et al. 2022'], 'V2376 Ori': [304, 'Vila et al. 2025 (Gaia)', 1], 'TOI-2977': [355.7, 'Yee et al. 2023'],
  'Kepler-1855': [123.11, KS, 1], 'Kepler-1984': [203.05, KS, 1], 'Kepler-1945': [301.85, KS, 1], 'Kepler-1910': [389.48, KS, 1], 'Kepler-1795': [520.76, KS, 1], 'Kepler-1760': [588.95, KS, 1], 'Kepler-1964': [681.92, KS, 1],
  'Kepler-1756': [756.88, KS, 1], 'Kepler-1737': [782.17, KS, 1], 'Kepler-1813': [809.32, KS, 1], 'Kepler-1676': [908.6, KS, 1], 'Kepler-1985': [1015.27, KS, 1],
  'PSR B1620-26': [1840, 'M4', 1],                                             // la pulsar sta nell'ammasso M4: stessa distanza che ha M4 nell'app (deepsky.js)
  'M62H': [6030, 'M62, Baumgardt & Vasiliev 2021', 1],
  'OGLE-2017-BLG-1140L': [7100, 'Calchi Novati et al. 2018', 1],                // la stella-sorgente è a 8,1 kpc, la lente circa 1 kpc più vicina
  'MXB 1658-298': [11000, 'Galloway et al. 2008', 1],                          // dai lampi X: 11 ± 4 kpc
};
// distanza che nessuno ha misurato: la scheda lo dice, e nella scena il sistema sta dove è probabile che sia (qui il rigonfiamento della Galassia)
const INDICATIVA = { 'OGLE-2016-BLG-1227L': 7000 };
const tp = (x) => String(x).replace(/'/g, '\u2019');
// nome da mostrare per un sistema e per un pianeta dell'archivio
export function hostDisp(name) { return EXO_HOST_NAME[name] || { it: tp(name), en: tp(name) }; }
export function planetDisp(plName, hostName) {
  if (EXO_PL_NAME[plName]) return EXO_PL_NAME[plName];
  const nm = EXO_HOST_NAME[hostName];
  const pn = nm && nm.pfx && plName.startsWith(hostName) ? nm.pfx + plName.slice(hostName.length) : tp(plName);
  return { it: pn, en: pn };
}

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
    // l'archivio non dà la distanza di 28 sistemi: vale quella di DISTANZE (e se un domani l'archivio la pubblica, vince lui)
    // lo stesso sistema sotto due nomi d'archivio: Kepler-90 i è registrato come "Kepler-90", gli altri sette come "KOI-351"
    const HOST_MERGE = { 'Kepler-90': 'KOI-351' };
    for (const r of data.rows) {
      const o = {}; for (const c of data.cols) o[c] = r[ix[c]];
      if (HOST_MERGE[o.hostname]) o.hostname = HOST_MERGE[o.hostname];
      let h = this.hosts.get(o.hostname);
      if (!h) {
        h = { name: o.hostname, ra: o.ra, dec: o.dec, dist: o.sy_dist > 0 ? o.sy_dist : null, snum: o.sy_snum, hd: o.hd_name, hip: o.hip_name,
          star: { spect: o.st_spectype, teff: o.st_teff, rad: o.st_rad, mass: o.st_mass, lum: o.st_lum, age: o.st_age, met: o.st_met, vmag: o.sy_vmag, kmag: o.sy_kmag }, planets: [] };
        const D = h.dist ? null : DISTANZE[o.hostname]; if (D) { h.dist = D[0]; h.distFonte = D[1]; h.distCirca = !!D[2]; }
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
    const d = (h.dist || INDICATIVA[h.name] || 100) * PC;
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

  // la stessa stella nel catalogo HYG (il punto più vicino entro il 3% della distanza): da vicino quel punto va spento,
  // altrimenti diventa un disco bianco enorme sopra la stella disegnata come corpo
  _hygNear(pos) {
    const sd = this.app.stars && this.app.stars.data; if (!sd) return undefined;
    const f = sd.f, x = pos[0] / PC, y = pos[1] / PC, z = pos[2] / PC, r = Math.hypot(x, y, z);
    let best = -1, bd = (0.03 * r + 0.05) ** 2;
    for (let i = 0; i < sd.sunIndex; i++) { const o = i * 8, dx = f[o] - x, dy = f[o + 1] - y, dz = f[o + 2] - z, q = dx * dx + dy * dy + dz * dz; if (q < bd) { bd = q; best = i; } }
    return best >= 0 ? best : undefined;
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
    const nm = hostDisp(h.name);
    w.add({
      id, kind: 'star', name: nm, R: ph.R * 695700, gm: (h.star.mass || 1) * GM_SUN, getPos: () => pos, card: id, importance: 5,
      color: [1, 0.9, 0.7], app: { kind: 3, T: ph.T, L: starHDR(ph.T) }, exoHost: h, hyg: this._hygNear(pos),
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
        id: this.planetId(p.pl_name), kind: 'planet', name: planetDisp(p.pl_name, h.name), R: rE * 6371, gm: 398600.436 * mE, parent: id,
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
