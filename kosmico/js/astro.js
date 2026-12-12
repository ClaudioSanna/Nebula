// Astronomia: riferimenti, orbite kepleriane e posizioni dei corpi del Sistema Solare.
// Posizioni dei pianeti, della Luna e dei satelliti galileiani: libreria astronomy-engine (Don Cross, MIT),
// precisa a circa un primo d'arco tra il 1700 e il 2200. Fuori da quell'intervallo si usano
// elementi medi (approssimazione: orbite fisse, moto medio).
import * as Astronomy from '../vendor/astronomy-engine/astronomy.js';
import { AU, DEG, TAU, J2000, DAY_S, vadd, vsub, vscale, vdot, vcross, vnorm, vlen, clamp } from './util.js';

export { Astronomy };
export const OBLIQ = 23.439291111 * DEG; // obliquità media J2000

// ------------------------------------------------------------------ riferimenti
// eclittica J2000 → equatoriale J2000
export function eclToEq(v) {
  const c = Math.cos(OBLIQ), s = Math.sin(OBLIQ);
  return [v[0], c * v[1] - s * v[2], s * v[1] + c * v[2]];
}
export function eqToEcl(v) {
  const c = Math.cos(OBLIQ), s = Math.sin(OBLIQ);
  return [v[0], c * v[1] + s * v[2], -s * v[1] + c * v[2]];
}
export const ECL_NORTH = [0, -Math.sin(OBLIQ), Math.cos(OBLIQ)]; // polo nord dell'eclittica in coordinate equatoriali

// matrice ICRS → galattiche (ESA SP-1200, Hipparcos): X verso il centro, Y verso l=90°, Z verso il polo nord galattico
const G = [
  [-0.0548755604162154, -0.8734370902348850, -0.4838350155487132],
  [0.4941094278755837, -0.4448296299600112, 0.7469822444972189],
  [-0.8676661490190047, -0.1980763734312015, 0.4559837761750669],
];
export const eqToGal = (v) => [
  G[0][0] * v[0] + G[0][1] * v[1] + G[0][2] * v[2],
  G[1][0] * v[0] + G[1][1] * v[1] + G[1][2] * v[2],
  G[2][0] * v[0] + G[2][1] * v[1] + G[2][2] * v[2],
];
export const galToEq = (v) => [
  G[0][0] * v[0] + G[1][0] * v[1] + G[2][0] * v[2],
  G[0][1] * v[0] + G[1][1] * v[1] + G[2][1] * v[2],
  G[0][2] * v[0] + G[1][2] * v[1] + G[2][2] * v[2],
];
export const GAL_NORTH = [G[2][0], G[2][1], G[2][2]];
export const GAL_CENTER_DIR = [G[0][0], G[0][1], G[0][2]];
// matrice di rotazione galattico → equatoriale, in ordine di colonna (per THREE.Matrix4.set riga per riga: vedi render)
export const GAL_TO_EQ_ROWS = [
  [G[0][0], G[1][0], G[2][0]],
  [G[0][1], G[1][1], G[2][1]],
  [G[0][2], G[1][2], G[2][2]],
];

export function raDecToVec(raDeg, decDeg) {
  const a = raDeg * DEG, d = decDeg * DEG;
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}
export function galToEqVec(lDeg, bDeg) {
  const l = lDeg * DEG, b = bDeg * DEG;
  return galToEq([Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)]);
}
export function vecToRaDec(v) {
  const r = vlen(v) || 1;
  return { ra: ((Math.atan2(v[1], v[0]) / DEG) + 360) % 360, dec: Math.asin(clamp(v[2] / r, -1, 1)) / DEG };
}

// ------------------------------------------------------------------ equazione di Keplero
export function solveKepler(M, e) {
  M = ((M + Math.PI) % TAU + TAU) % TAU - Math.PI;
  let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
  for (let i = 0; i < 40; i++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  return E;
}
export function solveHyperbolic(M, e) {
  let H = Math.asinh(M / e);
  for (let i = 0; i < 60; i++) {
    const d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1);
    H -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  return H;
}

// Base dell'orbita (piano e orientamento) a partire dagli elementi. Angoli in radianti, a in km.
// Restituisce i versori P (verso il pericentro) e Q (90° avanti), nel riferimento degli elementi.
export function orbitBasis(i, Om, w) {
  const cO = Math.cos(Om), sO = Math.sin(Om), ci = Math.cos(i), si = Math.sin(i), cw = Math.cos(w), sw = Math.sin(w);
  return {
    P: [cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si],
    Q: [-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si],
  };
}

// posizione (e velocità) su orbita kepleriana: elementi {a(km), e, M(rad)}, base {P,Q}, mu in km^3/s^2
export function keplerState(a, e, M, P, Q, mu) {
  let x, y, vx, vy;
  if (e < 1) {
    const E = solveKepler(M, e), cE = Math.cos(E), sE = Math.sin(E), b = Math.sqrt(1 - e * e);
    x = a * (cE - e); y = a * b * sE;
    const n = Math.sqrt(mu / (a * a * a)), f = n * a / (1 - e * cE);
    vx = -f * sE; vy = f * b * cE;
  } else {
    const H = solveHyperbolic(M, e), ch = Math.cosh(H), sh = Math.sinh(H), aa = Math.abs(a), b = Math.sqrt(e * e - 1);
    x = aa * (e - ch); y = aa * b * sh;
    const n = Math.sqrt(mu / (aa * aa * aa)), f = n * aa / (e * ch - 1);
    vx = -f * sh; vy = f * b * ch;
  }
  return {
    pos: [P[0] * x + Q[0] * y, P[1] * x + Q[1] * y, P[2] * x + Q[2] * y],
    vel: [P[0] * vx + Q[0] * vy, P[1] * vx + Q[1] * vy, P[2] * vx + Q[2] * vy],
  };
}

// Orbita osculatrice a partire da stato (km, km/s) e mu: restituisce il necessario per disegnarla.
export function orbitFromState(r, v, mu) {
  const rl = vlen(r), v2 = vdot(v, v);
  const h = vcross(r, v), hl = vlen(h);
  const ev = vsub(vscale(vcross(v, h), 1 / mu), vscale(r, 1 / rl));
  const e = vlen(ev);
  const a = 1 / (2 / rl - v2 / mu);
  const hn = vnorm(h);
  let P = e > 1e-9 ? vscale(ev, 1 / e) : vnorm(r);
  const Q = vcross(hn, P);
  const p = hl * hl / mu;
  const nu = Math.atan2(vdot(r, Q), vdot(r, P));
  const period = a > 0 ? TAU * Math.sqrt(a * a * a / mu) : Infinity;
  return { a, e, p, P, Q, nu, period, h: hn };
}

// punti dell'orbita (relativi al centro): campionamento uniforme in anomalia vera,
// più fitto attorno alla posizione corrente nu0 così la linea passa esattamente dal corpo
export function orbitPoints(o, n = 192, dense = 48) {
  const pts = [];
  const e = o.e;
  const lim = e >= 1 ? Math.acos(-1 / e) * 0.985 : Math.PI;
  const at = (nu) => {
    const r = o.p / (1 + e * Math.cos(nu));
    return [(o.P[0] * Math.cos(nu) + o.Q[0] * Math.sin(nu)) * r, (o.P[1] * Math.cos(nu) + o.Q[1] * Math.sin(nu)) * r, (o.P[2] * Math.cos(nu) + o.Q[2] * Math.sin(nu)) * r];
  };
  const nus = [];
  for (let i = 0; i <= n; i++) nus.push(-lim + (2 * lim * i) / n);
  for (let i = 0; i < dense; i++) {
    const d = Math.pow(10, -6 + (i / (dense - 1)) * 5.3) * 0.5; // da 5e-7 a ~0.1 rad
    nus.push(o.nu + d, o.nu - d);
  }
  nus.push(o.nu);
  const wrap = (x) => { x = ((x + Math.PI) % TAU + TAU) % TAU - Math.PI; return x; };
  const list = nus.map((x) => (e >= 1 ? clamp(x, -lim, lim) : wrap(x))).sort((p, q) => p - q);
  const out = [];
  for (const nu of list) {
    if (out.length && nu === out[out.length - 1].nu) continue;
    out.push({ nu, p: at(nu) });
  }
  const closed = e < 1;
  const pl = out.map((q) => q.p);
  if (closed) pl.push(pl[0]);
  return { points: pl, nus: out.map((q) => q.nu), closed };
}

// ------------------------------------------------------------------ tempo
const _t = { jd: 0, t: null };
export function makeTime(jd) {
  if (_t.jd === jd && _t.t) return _t.t;
  _t.jd = jd;
  _t.t = Astronomy.MakeTime(new Date((jd - 2440587.5) * 86400000));
  return _t.t;
}
export const EPHEM_RANGE_D = 3000 * 365.25; // oltre ±3000 anni dal 2000 le posizioni sono di tipo "elementi medi"

// ------------------------------------------------------------------ corpi
export const BODY = Astronomy.Body;
// GM in km^3/s^2 (JPL)
export const GM = {
  Sun: 132712440041.94, Mercury: 22031.868, Venus: 324858.592, Earth: 398600.436, Moon: 4902.8, Mars: 42828.375,
  Jupiter: 126712764.1, Saturn: 37940584.8, Uranus: 5794556.4, Neptune: 6836527.1, Pluto: 975.5,
};

// elementi medi J2000 (JPL "Keplerian Elements for Approximate Positions of the Major Planets", Standish)
// a(UA), e, I(°), L(°), long.peri(°), long.nodo(°) e le variazioni per secolo (a', e', I', L', peri', nodo')
export const MEAN_ELEMENTS = {
  Mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  Venus: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  Earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0],
  Mars: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  Jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  Saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  Uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  Neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
  Pluto: [39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482],
};

// posizione/velocità eliocentrica (equatoriale J2000, km e km/s) con elementi medi
export function planetMean(name, jd) {
  const k = MEAN_ELEMENTS[name];
  const T = (jd - J2000) / 36525;
  const a = (k[0] + k[6] * T) * AU, e = k[1] + k[7] * T, I = (k[2] + k[8] * T) * DEG;
  const L = (k[3] + k[9] * T) * DEG, wb = (k[4] + k[10] * T) * DEG, Om = (k[5] + k[11] * T) * DEG;
  const w = wb - Om, M = L - wb;
  const { P, Q } = orbitBasis(I, Om, w);
  const st = keplerState(a, e, M, P, Q, GM.Sun);
  return { pos: eclToEq(st.pos), vel: eclToEq(st.vel) };
}

const AU_KM = AU, AUD_KMS = AU / DAY_S;
export function planetState(name, jd) {
  if (Math.abs(jd - J2000) > EPHEM_RANGE_D) {
    if (name === 'Moon') return { pos: [0, 0, 0], vel: [0, 0, 0] };
    return planetMean(name, jd);
  }
  const t = makeTime(jd);
  const s = Astronomy.HelioState(BODY[name], t);
  return { pos: [s.x * AU_KM, s.y * AU_KM, s.z * AU_KM], vel: [s.vx * AUD_KMS, s.vy * AUD_KMS, s.vz * AUD_KMS] };
}
export function moonState(jd) {
  const t = makeTime(jd);
  const s = Astronomy.GeoMoonState(t);
  return { pos: [s.x * AU_KM, s.y * AU_KM, s.z * AU_KM], vel: [s.vx * AUD_KMS, s.vy * AUD_KMS, s.vz * AUD_KMS] };
}
export function jupiterMoons(jd) {
  const t = makeTime(jd);
  const m = Astronomy.JupiterMoons(t);
  const f = (s) => ({ pos: [s.x * AU_KM, s.y * AU_KM, s.z * AU_KM], vel: [s.vx * AUD_KMS, s.vy * AUD_KMS, s.vz * AUD_KMS] });
  return { io: f(m.io), europa: f(m.europa), ganymede: f(m.ganymede), callisto: f(m.callisto) };
}

// asse di rotazione IAU → matrice di rotazione dal sistema solidale al corpo (x = meridiano zero, z = polo nord) all'equatoriale
// Terra: la libreria dà il polo vero (in coordinate J2000) e l'angolo di rotazione terrestre ERA, a meno di una costante. La formula IAU con il «nodo»
// a RA α0+90° funziona solo se il polo sta spostato verso RA 270° rispetto al polo J2000 (cioè dopo il 2005 circa): prima, o vicino al 2000, il nodo
// cade altrove e la rotazione sbaglia anche di 180°. Qui l'angolo si misura dall'equinozio J2000 proiettato sull'equatore vero, come fa l'ERA.
function earthRotation(ax) {
  const n = vnorm([ax.north.x, ax.north.y, ax.north.z]);
  const x0 = vnorm(vsub([1, 0, 0], vscale(n, n[0])));
  const y0 = vcross(n, x0);
  const era = (ax.spin + 90.04686048803747) * DEG;          // ERA a J2000 = 280.4606° ; la libreria usa 190.4138° come origine
  const c = Math.cos(era), s = Math.sin(era);
  const X = [c * x0[0] + s * y0[0], c * x0[1] + s * y0[1], c * x0[2] + s * y0[2]];
  const Y = vcross(n, X);
  return { R: [[X[0], Y[0], n[0]], [X[1], Y[1], n[1]], [X[2], Y[2], n[2]]], north: n, spinDeg: ax.spin };
}
export function bodyRotation(name, jd) {
  const t = makeTime(jd);
  const ax = Astronomy.RotationAxis(BODY[name], t);
  if (name === 'Earth') return earthRotation(ax);
  const al = ax.ra * 15 * DEG, de = ax.dec * DEG, W = ax.spin * DEG;
  // R = Rz(α+90°) · Rx(90°−δ) · Rz(W)
  const A = al + Math.PI / 2, Bq = Math.PI / 2 - de;
  const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(Bq), sB = Math.sin(Bq), cW = Math.cos(W), sW = Math.sin(W);
  const Rz1 = [[cA, -sA, 0], [sA, cA, 0], [0, 0, 1]];
  const Rx = [[1, 0, 0], [0, cB, -sB], [0, sB, cB]];
  const Rz2 = [[cW, -sW, 0], [sW, cW, 0], [0, 0, 1]];
  const mul = (X, Y) => X.map((r) => [0, 1, 2].map((j) => r[0] * Y[0][j] + r[1] * Y[1][j] + r[2] * Y[2][j]));
  const R = mul(mul(Rz1, Rx), Rz2);
  return { R, north: [ax.north.x, ax.north.y, ax.north.z], spinDeg: ax.spin };
}
// rotazione sincrona: x del corpo verso il pianeta, z verso il polo del pianeta
export function synchronousRotation(relPosFromPlanet, planetNorth) {
  const x = vnorm(vscale(relPosFromPlanet, -1));
  const z0 = vnorm(planetNorth);
  const y = vnorm(vcross(z0, x));
  const z = vcross(x, y);
  return [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]];
}
