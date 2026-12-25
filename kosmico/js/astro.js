// Astronomia: riferimenti, orbite kepleriane e posizioni dei corpi del Sistema Solare.
// Posizioni dei pianeti, della Luna e dei satelliti galileiani: libreria astronomy-engine (Don Cross, MIT),
// precisa a circa un primo d'arco tra il 1700 e il 2200. Oltre ±3000 anni dal 2000 si usano
// elementi medi (approssimazione: orbite fisse, moto medio).
import * as Astronomy from '../vendor/astronomy-engine/astronomy.js';
import { AU, DEG, TAU, J2000, DAY_S, vadd, vsub, vscale, vdot, vcross, vnorm, vlen, clamp, smoothstep } from './util.js';
import { OM_SOLE, sunGalPos } from './galmodel.js';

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
// Il tempo della Galassia. Il Sole le gira attorno: ciò che sta nel disco gira con lui (visto da qui, ruota attorno al polo galattico), le altre galassie restano dove sono rispetto al centro.
// Per qualche secolo non cambia nulla: `galassia(jd)` dà null
export const nelDisco = (d, pc) => d.kind !== 'galaxy' && pc < 3e4;
export function galassia(jd) {
  const t = (jd - J2000) / 365.25e6, T = Math.sign(t) * Math.max(0, Math.abs(t) - 4e-4); if (!T) return null;
  const a = -OM_SOLE * T, c = Math.cos(a), s = Math.sin(a), S = sunGalPos(T), O = sunGalPos(0), z = O[2] - S[2];
  return {
    gira: (v) => { const g = eqToGal(v); return galToEq([c * g[0] - s * g[1], s * g[0] + c * g[1], g[2] + z * smoothstep(500, 5000, vlen(v))]); },      // parsec; il Sole sale e scende attraverso il disco: chi è vicino lo segue
    su: vscale(GAL_NORTH, z),
    centro: galToEq([O[0] - S[0], O[1] - S[1], z]),      // di quanto si è spostato il centro, visto dal Sole
  };
}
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
// Con i giorni dal 2000 e non con una data: quelle di JavaScript finiscono 271 mila anni fa e fra 276 mila, e «+1 milione di anni» fermava tutto.
const _t = { jd: 0, t: null };
export function makeTime(jd) {
  if (_t.jd === jd && _t.t) return _t.t;
  _t.jd = jd;
  _t.t = Astronomy.MakeTime(jd - J2000);
  return _t.t;
}
// Le formule della libreria sono polinomi nel tempo: valgono qualche migliaio di anni, poi crescono senza fine (nell'anno 28.000 la Terra girava coricata; fra 100 milioni di anni le orbite non erano più orbite).
// Oltre ±3000 anni dal 2000 c'è un modello che non si rompe mai: le orbite tengono la forma che hanno al bordo e continuano a girare, gli assi pure; quello della Terra disegna il suo cono.
export const EPHEM_RANGE_D = 3000 * 365.25;
export const lontano = (jd) => Math.abs(jd - J2000) > EPHEM_RANGE_D;

// ------------------------------------------------------------------ corpi
export const BODY = Astronomy.Body;
// GM in km^3/s^2 (JPL)
export const GM = {
  Sun: 132712440041.94, Mercury: 22031.868, Venus: 324858.592, Earth: 398600.436, Moon: 4902.8, Mars: 42828.375,
  Jupiter: 126712764.1, Saturn: 37940584.8, Uranus: 5794556.4, Neptune: 6836527.1, Pluto: 975.5,
};

// elementi medi J2000 (JPL «Keplerian Elements for Approximate Positions of the Major Planets», Standish e Williams, tabelle 2a e 2b: dal 3000 a.C. al 3000 d.C.)
// a(UA), e, I(°), L(°), long.peri(°), long.nodo(°) e le variazioni per secolo (a', e', I', L', peri', nodo'); per i giganti anche b, c, s, f, che correggono l'anomalia
export const MEAN_ELEMENTS = {
  Mercury: [0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819, 0, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182],
  Venus: [0.72332102, 0.00676399, 3.39777545, 181.97970850, 131.76755713, 76.67261496, -0.00000026, -0.00005107, 0.00043494, 58517.81560260, 0.05679648, -0.27274174],
  Earth: [1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389, -0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.31795260, -0.24123856],
  Mars: [1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984, 0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431],
  Jupiter: [5.20248019, 0.04853590, 1.29861416, 34.33479152, 14.27495244, 100.29282654, -0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619, -0.00012452, 0.06064060, -0.35635438, 38.35125],
  Saturn: [9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702, -0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002, 0.00025899, -0.13434469, 0.87320147, 38.35125],
  Uranus: [19.18797948, 0.04685740, 0.77298127, 314.20276625, 172.43404441, 73.96250215, -0.00020455, -0.00001550, -0.00180155, 428.49512595, 0.09266985, 0.05739699, 0.00058331, -0.97731848, 0.17689245, 7.67025],
  Neptune: [30.06952752, 0.00895439, 1.77005520, 304.22289287, 46.68158724, 131.78635853, 0.00006447, 0.00000818, 0.00022400, 218.46515314, 0.01009938, -0.00606302, -0.00041348, 0.68346318, -0.10162547, 7.67025],
  Pluto: [39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482],
};

// posizione/velocità eliocentrica (equatoriale J2000, km e km/s) con elementi medi. Forma e inclinazione cambiano fino al bordo dei ±3000 anni e lì restano; gli angoli continuano a girare
export function planetMean(name, jd) {
  const k = MEAN_ELEMENTS[name];
  const T = (jd - J2000) / 36525, V = clamp(T, -30, 30);
  const a = (k[0] + k[6] * V) * AU, e = k[1] + k[7] * V, I = (k[2] + k[8] * V) * DEG;
  const L = (k[3] + k[9] * T) * DEG, wb = (k[4] + k[10] * T) * DEG, Om = (k[5] + k[11] * T) * DEG;
  const w = wb - Om, M = L - wb + (k.length > 12 ? (k[12] * V * V + k[13] * Math.cos(k[15] * V * DEG) + k[14] * Math.sin(k[15] * V * DEG)) * DEG : 0);
  const { P, Q } = orbitBasis(I, Om, w);
  const st = keplerState(a, e, M, P, Q, GM.Sun);
  return { pos: eclToEq(st.pos), vel: eclToEq(st.vel) };
}

const AU_KM = AU, AUD_KMS = AU / DAY_S;
export function planetState(name, jd) {
  if (lontano(jd)) return planetMean(name, jd);
  const t = makeTime(jd);
  const s = Astronomy.HelioState(BODY[name], t);
  return { pos: [s.x * AU_KM, s.y * AU_KM, s.z * AU_KM], vel: [s.vx * AUD_KMS, s.vy * AUD_KMS, s.vz * AUD_KMS] };
}
export function moonState(jd) {
  if (lontano(jd)) {                                        // l'orbita media: il perigeo fa il giro in 8,85 anni, il nodo in 18,6
    const d = jd - J2000, Om = (125.0445 - 0.05299205 * d) * DEG, w = (318.3088 + 0.16435733 * d) * DEG, M = (134.9634 + 13.06499295 * d) * DEG, { P, Q } = orbitBasis(5.1454 * DEG, Om, w), s = keplerState(384399, 0.0549, M, P, Q, GM.Earth + GM.Moon);
    return { pos: eclToEq(s.pos), vel: eclToEq(s.vel) };
  }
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
// il polo della Terra nei tempi lunghi (Vondrák, Capitaine e Wallace 2011, Astronomy & Astrophysics 534, A22): un cono che si chiude in circa 26 mila anni. Vicino a noi coincide con la libreria entro due millesimi di grado
const POLO = [[256.75, -819.940624, 75004.344875, 81491.287984, 1558.515853], [708.15, -8444.676815, 624.033993, 787.163481, 7774.939698], [274.2, 2600.009459, 1251.136893, 1251.296102, -2219.534038],
  [241.45, 2755.17563, -1102.212834, -1257.950837, -2523.969396], [2309, -167.659835, -2660.66498, -2966.79973, 247.850422], [492.2, 871.855056, 699.291817, 639.744522, -846.485643], [396.1, 44.769698, 153.16722, 131.600209, -1393.124055],
  [288.9, -512.313065, -950.865637, -445.040117, 368.526116], [231.1, -819.415595, 499.754645, 584.522874, 749.045012], [1610, -538.071099, -145.18821, -89.756563, 444.704518], [620, -189.793622, 558.116553, 524.42963, 235.934465],
  [157.87, -402.922932, -23.923029, -13.549067, 374.049623], [220.3, 179.516345, -165.405086, -210.157124, -171.33018], [1200, -9.814756, 9.344131, -44.919798, -22.899655]];
export function poloTerra(jd) {
  const T = (jd - J2000) / 36525, t = clamp(T, -2000, 2000); let x = 5453.282155 + t * (0.4252841 + t * (-0.00037173 - t * 0.000000152)), y = -73750.93035 + t * (-0.7675452 + t * (-0.00018725 + t * 0.000000231));
  for (const p of POLO) { const a = TAU * T / p[0], c = Math.cos(a), s = Math.sin(a); x += c * p[1] + s * p[3]; y += c * p[2] + s * p[4]; }
  x *= DEG / 3600; y *= DEG / 3600; return { x, y, z: Math.sqrt(Math.max(0, 1 - x * x - y * y)) };
}
const alBordo = {};                                         // per ciascun corpo, l'asse al bordo dei ±3000 anni e i gradi che fa in un giorno
function asseLontano(name, jd) {
  const d = jd - J2000; if (name === 'Earth') return { north: poloTerra(jd), spin: 190.41375788700253 + 360.9856122880876 * d };
  const j = J2000 + Math.sign(d) * EPHEM_RANGE_D, k = name + (d < 0 ? '-' : '+'), b = alBordo[k] ||= { ax: Astronomy.RotationAxis(BODY[name], makeTime(j)), giro: Astronomy.RotationAxis(BODY[name], makeTime(j + 1)).spin };
  return { ra: b.ax.ra, dec: b.ax.dec, north: b.ax.north, spin: b.ax.spin + (b.giro - b.ax.spin) * (jd - j) };
}
export const giriAlGiorno = (name) => { const a = (d) => Astronomy.RotationAxis(BODY[name], Astronomy.MakeTime(d)).spin; return (a(1) - a(0)) / 360; };
export function bodyRotation(name, jd) {
  if (name === 'Moon' && lontano(jd)) { const n = eclToEq([0, 0, 1]); return { R: synchronousRotation(moonState(jd).pos, n), north: n, spinDeg: 0 }; }          // mostra sempre la stessa faccia, anche fra un miliardo di anni
  const ax = lontano(jd) ? asseLontano(name, jd) : Astronomy.RotationAxis(BODY[name], makeTime(jd));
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

// quanti anni di moto proprio hanno le stelle: oltre un milione e mezzo si fermano (in linea retta se ne andrebbero tutte, mentre in realtà girano con noi attorno alla Galassia)
const veri = (jd) => clamp((jd - J2000) / 365.25, -1.5e6, 1.5e6), corsa = { anni: null, luce: 1 };
export const anniStelle = (jd) => corsa.anni ?? veri(jd);
// A un milione di anni al secondo salterebbero a ogni fotogramma: ne scorrono al massimo cinquantamila al secondo. Quando il tempo rallenta si spengono, cambiano posto al buio e si riaccendono
export function scorriStelle(dt, passo, jd) {            // passo: anni al secondo; jd: la data prima di questo passo
  if (Math.abs(passo) > 5e4) { corsa.anni = clamp((corsa.anni ?? veri(jd)) + Math.sign(passo) * 5e4 * dt, -1.5e6, 1.5e6); corsa.luce = Math.min(1, corsa.luce + dt / 0.4); }
  else if (corsa.anni !== null) { if ((corsa.luce -= dt / 0.3) <= 0) { corsa.luce = 0; corsa.anni = null; } }
  else if (corsa.luce < 1) corsa.luce = Math.min(1, corsa.luce + dt / 0.4);
}
export const luceStelle = () => corsa.luce;
