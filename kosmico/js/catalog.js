// Catalogo: ogni cosa che si può cercare, toccare e raggiungere. Corpi del Sistema Solare, stelle (HYG), sistemi con pianeti,
// strutture della Via Lattea, nebulose, ammassi, oggetti estremi e galassie vicine.
import { PC, LY, DEG, AU, starHDR, starTint } from './util.js';
import * as A from './astro.js';
import { DEEPSKY } from './deepsky.js';
import { neb3d } from './nebulae.js';
import { NEUTRONI } from './estremidati.js';
import { BUCHI } from './buchidati.js';
import { tr, conName, conGen, GREEK, CONSTELLATIONS, getLang } from './i18n.js';
import { Place } from './place.js';
import { ExoSystems, starPhysics, hostDisp, planetDisp } from './exo.js';

export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[ʻ’'`´‘]/g, '').replace(/[−–—]/g, '-').replace(/[^a-z0-9α-ω*+\-. ]/g, ' ').replace(/\s+/g, ' ').trim();
const GREEK_LAT = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', ι: 'iota', κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu', ξ: 'xi', ο: 'omicron', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', υ: 'upsilon', φ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega' };
const GREEK_NAME = { alp: 'alpha', bet: 'beta', gam: 'gamma', del: 'delta', eps: 'epsilon', zet: 'zeta', eta: 'eta', the: 'theta', iot: 'iota', kap: 'kappa', lam: 'lambda', mu: 'mu', nu: 'nu', xi: 'xi', omi: 'omicron', pi: 'pi', rho: 'rho', sig: 'sigma', tau: 'tau', ups: 'upsilon', phi: 'phi', chi: 'chi', psi: 'psi', ome: 'omega' };

// nomi italiani delle stelle più note
// stelle vicine senza nome proprio nel catalogo HYG ma note con un nome di stella variabile o di scopritore
const GL_NAME = {
  'Gl 65A': { name: 'Luyten 726-8 A', keys: ['bl ceti', 'bl cet', 'luyten 726-8', 'luyten 726 8'] },
  'Gl 65B': { name: 'UV Ceti', keys: ['uv ceti', 'uv cet', 'luyten 726-8 b', 'luyten 726 8 b'] },
  'Gl 54.1': { name: 'YZ Ceti', keys: ['yz ceti', 'yz cet'] },
  'GJ 1111': { name: 'DX Cancri', keys: ['dx cancri', 'dx cnc'] },
};
const EN_STAR = { Ran: 'Ran (Epsilon Eridani)', Keid: 'Keid (40 Eridani A)', Helvetios: '51 Pegasi (Helvetios)', Copernicus: '55 Cancri (Copernicus)' };
// stelle senza nome proprio né lettera, note con un'altra sigla (indice HYG → nome)
const HYG_DESIG = { 103943: 'HR 8799' };
// stelle celebri aggiunte in coda al catalogo (vedi build_stars.py): sigle per la ricerca e grandezze fisiche dalla letteratura,
// perché per queste stelle, arrossate dalla polvere o avvolte da nebulose, la stima da magnitudine e colore sarebbe molto lontana dal vero
const STAR_KEYS = { 'VY Canis Majoris': ['vy cma'], 'UY Scuti': ['uy sct'], 'Stephenson 2-18': ['st2-18', 'st 2-18', 'stephenson 2 18', 'rsgc2-18'] };
const STAR_PHYS = {
  'hd:93308': { T: 35000, R: 60, L: 5e6 },               // Eta Carinae A (stima: la stella è nascosta dal suo vento e dalla nebulosa)
  'VY Canis Majoris': { T: 3490, R: 1420, L: 2.7e5 },    // Wittkowski et al. 2012
  'UY Scuti': { T: 3365, R: 1000, L: 1.17e5 },           // Arroyo-Torres et al. 2013, riportati alla distanza di ~1,7 kpc
  'Stephenson 2-18': { T: 3200, R: 2150, L: 4.4e5 },     // valori molto incerti
};
const IT_STAR = {
  Sirius: 'Sirio', Polaris: 'Polare', Arcturus: 'Arturo', Procyon: 'Procione', Regulus: 'Regolo', Canopus: 'Canopo', Pollux: 'Polluce', Castor: 'Castore',
  'Rigil Kentaurus': 'Alfa Centauri A (Rigil Kentaurus)', Toliman: 'Alfa Centauri B (Toliman)', "Barnard's Star": 'Stella di Barnard', "Van Maanen's Star": 'Stella di van Maanen',
  "Kapteyn's Star": 'Stella di Kapteyn', "Luyten's Star": 'Stella di Luyten', Ran: 'Ran (Epsilon Eridani)', Keid: 'Keid (40 Eridani A)', Helvetios: '51 Pegasi (Helvetios)', Copernicus: '55 Cancri (Copernico)',
  Spica: 'Spica', Capella: 'Capella', Vega: 'Vega', Altair: 'Altair', Deneb: 'Deneb', Antares: 'Antares', Aldebaran: 'Aldebaran', Fomalhaut: 'Fomalhaut', Betelgeuse: 'Betelgeuse', Rigel: 'Rigel',
};
const EN_ALIAS_IT = { 'Sirio': 'Sirius', 'Polare': 'Polaris', 'Stella Polare': 'Polaris', 'Arturo': 'Arcturus', 'Procione': 'Procyon', 'Regolo': 'Regulus', 'Canopo': 'Canopus', 'Polluce': 'Pollux', 'Castore': 'Castor' };

// classe spettrale → testo
export const SPECT_CLASS = {
  O: { it: 'blu, caldissima (oltre 30 000 K)', en: 'blue, extremely hot (above 30,000 K)' }, B: { it: 'blu-bianca (10 000–30 000 K)', en: 'blue-white (10,000–30,000 K)' },
  A: { it: 'bianca (7 500–10 000 K)', en: 'white (7,500–10,000 K)' }, F: { it: 'giallo-bianca (6 000–7 500 K)', en: 'yellow-white (6,000–7,500 K)' },
  G: { it: 'gialla (5 200–6 000 K)', en: 'yellow (5,200–6,000 K)' }, K: { it: 'arancione (3 900–5 200 K)', en: 'orange (3,900–5,200 K)' }, M: { it: 'rossa (sotto 3 900 K)', en: 'red (below 3,900 K)' },
};

export class Catalog {
  constructor(app) {
    this.app = app;
    this.ents = new Map();     // id → entità
    this.list = [];            // elenco per la ricerca
    this.stars = null;
    this.exo = null;
    this.places = new Map();
  }

  // ------------------------------------------------------------------------------------- costruzione
  build(exoData) {
    const app = this.app;
    this.stars = app.stars;
    // corpi del Sistema Solare e del mondo
    for (const b of app.world.bodies) this._addBody(b);
    // stelle con nome o luminose
    const rows = this.stars.named;
    this.hygByHd = new Map(); this.hygByHip = new Map(); this.hygByProper = new Map();
    for (const r of rows) {
      const e = this._addStar(r);
      if (r.hd) this.hygByHd.set('HD ' + r.hd, r.i);
      if (r.hip) this.hygByHip.set('HIP ' + r.hip, r.i);
      if (r.proper) this.hygByProper.set(norm(r.proper), r.i);
    }
    // la galassia intera: un luogo del mondo, con la sua scheda
    this._push({ id: 'milkyway', kind: 'galaxy', name: { it: 'Via Lattea', en: 'Milky Way' }, keys: ['via lattea', 'milky way', 'la nostra galassia', 'galassia'], imp: 1, sub: { it: 'La nostra galassia', en: 'Our galaxy' } });
    // cielo profondo
    for (const d of DEEPSKY) this._addDeep(d);
    // esopianeti
    if (exoData) {
      this.exo = new ExoSystems(app, exoData);
      for (const h of this.exo.hosts.values()) this._addExoHost(h);
    }
    // costellazioni (per la ricerca: portano lo sguardo da casa)
    for (const [abbr, c] of Object.entries(CONSTELLATIONS)) {
      this._push({ id: 'con:' + abbr, kind: 'constellation', name: { it: c[2], en: c[0] }, keys: [norm(c[2]), norm(c[0]), norm(c[1]), norm(abbr)], imp: 5, sub: { it: 'Costellazione', en: 'Constellation' } });
    }
    this.list.sort((a, b) => a.imp - b.imp);
  }

  _push(e) {
    e.keys = [...new Set(e.keys.filter(Boolean))];
    this.ents.set(e.id, e);
    this.list.push(e);
    return e;
  }

  _addBody(b) {
    if (this.ents.has(b.id)) return;
    const nm = b.name;
    this._push({ id: b.id, kind: b.kind, name: nm, keys: [norm(nm.it), norm(nm.en), norm(b.id), ...((b.spec && b.spec.aliases) || []).map(norm)], imp: b.importance ?? 5, body: true, ...(b.spec && b.spec.tipo ? { sub: b.spec.tipo } : {}) });
  }

  _addStar(r) {
    const i = r.i;
    const bay = r.bayer ? r.bayer.split('-') : null;
    const g = bay ? GREEK[bay[0].toLowerCase()] : null;
    const sup = bay && bay[1] ? { 1: '¹', 2: '²', 3: '³' }[bay[1]] || bay[1] : '';
    const genitive = r.con ? conGen(r.con) : '';
    let designation = '';
    if (g && r.con) designation = `${g}${sup} ${genitive}`;
    else if (r.flam && r.con) designation = `${r.flam} ${genitive}`;
    // le vicine deboli si conoscono con la sigla del catalogo Gliese, non con il numero HD o HIP
    else if (r.gl && r.mag > 6.5 && /^(Gl|GJ) /.test(r.gl)) designation = r.gl.replace(/^Gl /, 'Gliese ').replace(/^(Gliese|GJ) ([\d.]+)([A-C])$/, '$1 $2 $3');
    else if (r.hd) designation = `HD ${r.hd}`;
    else if (r.hip) designation = `HIP ${r.hip}`;
    else if (r.gl) designation = r.gl;
    else designation = `HYG ${i}`;
    const gn = !r.proper && r.gl ? GL_NAME[r.gl] : null;
    if (gn) designation = gn.name;
    if (HYG_DESIG[i]) designation = HYG_DESIG[i];
    let nameIt = r.proper ? (IT_STAR[r.proper] || r.proper) : designation;
    let nameEn = r.proper ? (EN_STAR[r.proper] || r.proper) : designation;
    const keys = [norm(r.proper), norm(nameIt), norm(designation), ...(gn ? gn.keys : [])];
    if (g && r.con) {
      const gl = GREEK_NAME[bay[0].toLowerCase()];
      for (const c of [genitive, r.con, conName(r.con, 'it'), conName(r.con, 'en')]) { keys.push(norm(`${gl} ${c}`), norm(`${g} ${c}`)); }
      if (gl === 'alpha' || gl === 'beta' || gl === 'gamma') keys.push(norm(`${gl} ${conName(r.con, 'it')}`));
    }
    if (r.flam && r.con) keys.push(norm(`${r.flam} ${genitive}`), norm(`${r.flam} ${r.con}`));
    if (STAR_KEYS[r.proper]) keys.push(...STAR_KEYS[r.proper]);
    if (r.hd) keys.push('hd ' + r.hd); if (r.hip) keys.push('hip ' + r.hip); if (r.hr) keys.push('hr ' + r.hr); if (r.gl) {
      keys.push(norm(r.gl));
      const gm = /^(?:Gl|GJ) ([\d.]+) ?([A-C])?$/.exec(r.gl);
      if (gm) for (const pre of ['gl', 'gj', 'gliese']) keys.push(`${pre} ${gm[1]}${gm[2] ? ' ' + gm[2].toLowerCase() : ''}`);
    }
    const m = r.mag;
    const imp = r.proper && m < 2.2 ? 2 : m < 1.5 ? 2 : m < 3 ? 3 : m < 4.6 ? 4 : m < 6.2 ? 5 : 6;
    const sub = { it: r.con ? `Stella · ${conName(r.con, 'it')}` : 'Stella', en: r.con ? `Star · ${conName(r.con, 'en')}` : 'Star' };
    return this._push({ id: 's:' + i, kind: 'star', name: { it: nameIt, en: nameEn }, keys, imp, sub, hyg: i, row: r, designation });
  }

  _addDeep(d) {
    const keys = [norm(d.name.it), norm(d.name.en), norm(d.id), ...(d.aliases || []).map(norm)];
    const kindLabel = { structure: { it: 'Struttura galattica', en: 'Galactic structure' }, nebula: { it: 'Nebulosa', en: 'Nebula' }, cluster: { it: 'Ammasso', en: 'Cluster' }, extreme: { it: 'Oggetto estremo', en: 'Extreme object' }, galaxy: { it: 'Galassia', en: 'Galaxy' }, cosmic: { it: 'Universo su grande scala', en: 'Large-scale universe' }, theory: { it: 'Ipotesi', en: 'Hypothesis' } }[d.kind];
    this._push({ id: d.id, kind: d.kind, name: d.name, keys, imp: d.imp ?? 5, sub: d.sub || kindLabel, deep: d });
  }

  _addExoHost(h) {
    const id = 'exo:' + h.name;
    // nomi da mostrare: l'archivio usa sigle inglesi e l'apostrofo dritto
    const nm = hostDisp(h.name);
    const keys = [norm(h.name), 'exo ' + norm(h.name), norm(nm.it), norm(nm.en)];
    const np = h.planets.length;
    this._push({ id, kind: 'system', name: nm, keys, imp: 6, sub: { it: `Sistema con ${np} ${np === 1 ? 'pianeta' : 'pianeti'}`, en: `System with ${np} planet${np === 1 ? '' : 's'}` }, host: h });
    for (const p of h.planets) {
      const pd = planetDisp(p.pl_name, h.name);
      this._push({ id: 'exop:' + p.pl_name, kind: 'exoplanet', name: pd, keys: [norm(p.pl_name), norm(pd.it), norm(pd.en)], imp: 7, sub: { it: `Esopianeta · ${nm.it}`, en: `Exoplanet · ${nm.en}` }, host: h, planet: p });
    }
  }

  // ------------------------------------------------------------------------------------- ricerca
  search(q, limit = 12) {
    const nq = norm(q);
    if (!nq) return [];
    // alias italiani comuni
    const it = EN_ALIAS_IT[q.trim()];
    const qs = [nq]; if (it) qs.push(norm(it));
    const out = [];
    for (const e of this.list) {
      let best = 0;
      for (const k of e.keys) {
        for (const qq of qs) {
          let s = 0;
          if (k === qq) s = 100;
          // "gliese 412" non deve preferire "gliese 4126": se la sigla continua con altre cifre la corrispondenza vale poco
          else if (k.startsWith(qq)) s = /\d$/.test(qq) && /^[\d.]/.test(k.slice(qq.length)) ? 30 : 78 - Math.min(20, k.length - qq.length);
          else if (k.includes(' ' + qq)) s = 56;
          else if (qq.length >= 4 && k.includes(qq)) s = 36;
          if (s > best) best = s;
        }
      }
      if (best) out.push({ e, raw: best, s: best - e.imp * 1.2 + (e.kind === 'star' || e.body ? 3 : 0) });
    }
    out.sort((a, b) => b.s - a.s);
    // se ci sono corrispondenze all'inizio di una parola, le corrispondenze "in mezzo" restano fuori
    const top = out.length ? Math.max(...out.map((x) => x.raw)) : 0;
    const keep = top >= 56 ? out.filter((x) => x.raw >= 56) : out;
    return keep.slice(0, limit).map((x) => x.e);
  }

  get(id) { return this.ents.get(id); }

  // ------------------------------------------------------------------------------------- oggetti navigabili
  // restituisce l'oggetto (Body o Place) per l'entità, creandolo se serve
  ensure(id) {
    const app = this.app, w = app.world;
    let o = w.get(id) || app.places.get(id);
    if (o) return o;
    const e = this.ents.get(id);
    if (!e) {
      if (id.startsWith('s:')) return this._ensureStarByIndex(+id.slice(2));
      return null;
    }
    if (e.kind === 'star') return this._ensureStar(e);
    if (e.kind === 'system') { this.exo.ensure(e.host.name); return w.get(id); }
    if (e.kind === 'exoplanet') { this.exo.ensure(e.host.name); return w.get(id); }
    if (e.deep) return this._ensureDeep(e);
    if (e.kind === 'constellation') return this._ensureConstellation(e);
    return null;
  }

  _starBody(i, name, row) {
    const f = this.stars.data.f, o = i * 8;
    const absmag = f[o + 6], bv = f[o + 7];
    // temperatura da B−V (Ballesteros 2012), correzione bolometrica semplice
    const bvc = Math.max(-0.4, Math.min(2.0, bv));
    const T = 4600 * (1 / (0.92 * bvc + 1.7) + 1 / (0.92 * bvc + 0.62));
    const dl = Math.log10(T / 6800);
    const BC = T < 6800 ? -25 * dl * dl : -7.2 * dl * dl;
    const L = Math.pow(10, -0.4 * (absmag + BC - 4.74));
    const R = Math.sqrt(L) * Math.pow(5772 / T, 2);
    const dpc = Math.hypot(f[o], f[o + 1], f[o + 2]);
    const mApp = absmag + 5 * Math.log10(Math.max(dpc, 1e-3) / 10);
    const ov = row && (STAR_PHYS[row.proper] || STAR_PHYS['hd:' + row.hd]);
    if (ov) return { T: ov.T, L: ov.L, R: ov.R, absmag, bv, dpc, mApp };
    return { T, L, R, absmag, bv, dpc, mApp };
  }

  _ensureStarByIndex(i) {
    if (i === this.stars.data.sunIndex) return this.app.world.sun;
    const row = this.stars.named.find((r) => r.i === i);
    if (row) { const e = this.ents.get('s:' + i); if (e) return this._ensureStar(e); }
    const e = { id: 's:' + i, kind: 'star', name: { it: `Stella HYG ${i}`, en: `HYG star ${i}` }, keys: [], imp: 7, hyg: i, row: null, designation: `HYG ${i}` };
    this.ents.set(e.id, e);
    return this._ensureStar(e);
  }

  _ensureStar(e) {
    const w = this.app.world, id = e.id;
    let b = w.get(id);
    if (b) return b;
    const i = e.hyg;
    const ph = this._starBody(i, e.name, e.row);
    const stars = this.stars;
    const spect = e.row && e.row.spect;
    const imp = e.imp;
    b = w.add({
      id, kind: 'star', name: e.name, R: ph.R * 695700, gm: 0, getPos: (jd) => { const p = stars.pos(i, A.anniStelle(jd)); return [p[0] * PC, p[1] * PC, p[2] * PC]; },
      importance: imp, color: starTint(ph.T), card: id, app: { kind: 3, T: ph.T, L: starHDR(ph.T) }, hyg: i, phys: ph, spect,
    });
    w.update(this.app.jd, this.app.mix);
    // pianeti noti: se il nome corrisponde a un sistema del catalogo, si caricano come figli
    this._attachExoPlanets(e, b);
    return b;
  }

  // collega i pianeti noti di una stella HYG (per HD, HIP o nome)
  _attachExoPlanets(e, star) {
    if (!this.exo || !e.row) return;
    const cand = [];
    if (e.row.hd) cand.push('HD ' + e.row.hd);
    if (e.row.hip) cand.push('HIP ' + e.row.hip);
    if (e.row.proper) cand.push(e.row.proper);
    if (e.row.hr) cand.push('HR ' + e.row.hr);
    if (e.row.gl) {
      cand.push(e.row.gl.replace('Gl ', 'GJ '));
      // "Gl 15A" nel catalogo HYG, "GJ 15 A" o "Gl 725 A" nell'archivio: si prova anche con lo spazio prima della lettera
      const m = /^(?:Gl|GJ) ([\d.]+)([A-C])$/.exec(e.row.gl);
      if (m) cand.push(`GJ ${m[1]} ${m[2]}`, `Gl ${m[1]} ${m[2]}`);
    }
    // nomi propri che l'archivio scrive in un altro modo
    const EXO_ALIAS = { 'Proxima Centauri': 'Proxima Cen', "Barnard's Star": "Barnard's star", "Kapteyn's Star": 'Kapteyn' };
    if (e.row.proper && EXO_ALIAS[e.row.proper]) cand.push(EXO_ALIAS[e.row.proper]);
    const EXO_ALIAS_GL = { 'Gl 54.1': 'YZ Cet' };
    if (e.row.gl && EXO_ALIAS_GL[e.row.gl]) cand.push(EXO_ALIAS_GL[e.row.gl]);
    for (const c of cand) {
      const h = this.exo.hosts.get(c);
      if (h) { star.exoLink = c; return; }
    }
    // nome dall'archivio con sigla della costellazione (es. "tau Cet", "eps Eri", "55 Cnc")
    if (e.row.con) {
      const gl = e.row.bayer ? GREEK_NAME[e.row.bayer.split('-')[0].toLowerCase()] : null;
      const names = [];
      if (gl) names.push(`${gl.slice(0, 3)} ${e.row.con}`.toLowerCase(), `${gl.slice(0, 3)} ${e.row.con} a`.toLowerCase());
      if (e.row.flam) names.push(`${e.row.flam} ${e.row.con}`.toLowerCase());
      for (const h of this.exo.hosts.values()) {
        if (names.includes(h.name.toLowerCase())) { star.exoLink = h.name; return; }
      }
    }
  }

  _ensureDeep(e) {
    const app = this.app;
    let p = app.places.get(e.id);
    if (p) return p;
    const d = e.deep;
    let dir, distKm;
    if (d.eq) { dir = A.raDecToVec(d.eq[0], d.eq[1]); distKm = d.dLy * LY; }
    else if (d.pos) { const l = Math.hypot(...d.pos) || 1; dir = d.pos.map((x) => x / l); distKm = l * PC; }
    else { dir = A.galToEqVec(d.gal[0], d.gal[1]); distKm = (d.dPc ?? d.dLy / 3.26156) * PC; }
    const pos = [dir[0] * distKm, dir[1] * distKm, dir[2] * distKm];
    const size = (d.sizeLy || 1) * LY;
    // le strutture sono regioni, non oggetti da cui tenersi a distanza: si può entrarci
    const solid = d.kind === 'nebula' || d.kind === 'cluster' || d.kind === 'galaxy';
    p = new Place(d.id, { kind: d.kind, name: d.name, dpos: pos, drad: solid ? Math.min(size * 0.12, 1e17) : Math.min(size * 0.001, 1e15), importance: d.imp ?? 5, markerColor: d.color, card: d.id });
    p.deep = d; p.sizeKm = size; p.viewDist = Math.max(size * (d.kind === 'structure' ? 1.3 : 2.4), 1e10);
    if (d.viewLy) p.viewDist = d.viewLy * LY;
    if (d.at) { const v = d.at.gal ? A.galToEqVec(d.at.gal[0], d.at.gal[1]) : d.at.dir, k = d.at.gal ? d.at.dLy * LY : PC; p.labelPos = [v[0] * k, v[1] * k, v[2] * k]; }   // il nome sta altrove rispetto al punto attorno a cui si gira
    const v3 = neb3d(d.id);                               // con una forma 3D la distanza segue le dimensioni vere del volume
    if (v3) { p.viewDist = v3.halfLy * LY * 3.5; p.drad = v3.halfLy * LY * 0.3; }
    if (d.id === 'sn1987a') { app.supernova.aggiungi(p); app.supernova.tempo(app); }      // la supernova, con la sua data vera (js/supernova.js)
    if (NEUTRONI[d.id]) app.neutroni.aggiungi(p);         // una stella di neutroni, con la sua superficie e il suo campo (js/neutroni.js)
    if (BUCHI[d.id]) app.buchi.aggiungi(p);               // un buco nero si vede com'è: ombra, disco che gira, cielo deformato (js/buconero.js)
    if (d.id === 'piega') app.piega.aggiungi(p);          // il disco della Via Lattea non è piatto: qui lo si vede (js/piega.js)
    app.quasar.aggiungi(p);                               // attorno a quello di 3C 273 c'è il resto del quasar (js/quasar.js)
    const nome = p.labelPos, disco = A.nelDisco(d, distKm / PC), dove = (v, G) => (!v || !G ? v : disco ? G.gira(v.map((x) => x / PC)).map((x) => x * PC) : v.map((x, i) => x + G.centro[i] * PC));       // fra milioni di anni la Galassia sarà girata, e lui con lei
    p.getPos = () => { const G = app.galassiaOra; if (nome) p.labelPos = dove(nome, G); return dove(pos, G); };
    if (d.id === 'localbubble' || d.id === 'localcloud' || d.id === 'gouldbelt' || d.id === 'sunpath') p.getPos = () => [0, 0, 0];
    app.addPlace(p);
    return p;
  }

  _ensureConstellation(e) {
    // sguardo da casa verso il centro della costellazione: la camera resta sulla Terra
    return this.app.world.get('earth');
  }

  // ------------------------------------------------------------------------------------- utilità per l'interfaccia
  nameOf(o) { return tr(o.name); }
  // distanza di visualizzazione ragionevole per "Vai"
  viewDistFor(o) {
    if (o.viewDist) return o.viewDist;
    const r = this.app.nav.rFin(o) || 1;                       // nella scala d'arrivo, anche se sta ancora cambiando
    if (o.kind === 'star') return Math.max(r * 20, 6e6);       // a 7 raggi, sul telefono in verticale (campo stretto) il disco riempiva lo schermo di bianco
    if (o.kind === 'moon' || o.kind === 'planet' || o.kind === 'dwarf') return r * 4.6;
    if (o.ahead) return r * 3.9;                               // la Stazione Spaziale: le ali da un bordo all'altro del telefono
    return r * 5;
  }
}
