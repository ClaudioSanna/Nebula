// Ciò che viveva attorno all'altare: le capanne del villaggio (rettangolari, zoccolo di pietra e tetto di paglia, più una rotonda, come nei disegni di scavo), i recinti, e la vegetazione della Nurra:
// olivastri piegati dal maestrale, lecci, lentischi, palme nane.
import { mulberry32, clamp, lerp, smoothstep, TAU } from './util.js';
import { Cava, Via, MAT, pelle, masso, tronco, lenzuolo, paglia, rum } from './accoddimuri.js';
import { dentroPianta, POSTI } from './accoddimodello.js';

export const FOGLIA = 12, SCORZA = 13;
// le capanne: centro [x, y nord], giro (radianti), mezza lunghezza e mezza larghezza; t = tonda (raggio)
export const CAPANNE = [{ c: [30, 5], g: 1.5, a: 4.6, b: 2.5 }, { c: [40, 17], g: 0.15, a: 4.2, b: 2.4 }, { c: [29.5, 27], g: 1.72, a: 5, b: 2.6 }, { c: [41, 3], t: 2.5 }, { c: [-37, 23], g: -0.2, a: 4.7, b: 2.6 }, { c: [-41, 8], g: 1.35, a: 4, b: 2.3 }, { c: [9, 45], g: 0.1, a: 4.6, b: 2.5 }, { c: [-10, 47], g: -0.12, a: 4, b: 2.4 }];
const RECINTO = [[-33, 13], [-30.5, 6], [-34, 1], [-40, 0.5]], RECINTO2 = [[35, 10], [35.5, 25], [46, 26], [47, 14], [45, 9]];

// sposta e gira ciò che è stato posato dal vertice n0 in poi
const sposta = (C, n0, [x, y], g) => { const s = Math.sin(g), c = Math.cos(g); for (let i = n0; i < C.n; i++) { const o = 3 * i, q = 4 * i, a = C.P[o], b = C.P[o + 2]; C.P[o] = x + a * c + b * s; C.P[o + 2] = -y - a * s + b * c; const n = C.N[q], m = C.N[q + 2]; C.N[q] = n * c + m * s; C.N[q + 2] = -n * s + m * c; const e = C.Q[q], f = C.Q[q + 2]; C.Q[q] = x * 200 + e * c + f * s; C.Q[q + 2] = -y * 200 - e * s + f * c; } };

function* capanna(C, { a, b }, seme) {
  const R = mulberry32(seme * 97 + 3), alt = 1.75, colmo = 1.75, gr = 0.5, zoc = 0.75, sp = 0.4, porta = [-0.2 + (R() - 0.5) * a * 0.7, 0]; porta[1] = porta[0] + 1.05;
  const lati = [[[a, -b], [a, b]], [[a, b], [-a, b]], [[-a, b], [-a, -b]], [[-a, -b], [porta[0], -b]], [[porta[1], -b], [a, -b]]];
  for (const [p, q] of lati) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / L, ty = (q[1] - p[1]) / L, nx = ty, ny = -tx, f = (d) => (u, v, o) => { o[0] = p[0] + tx * u + nx * d; o[1] = v; o[2] = -(p[1] + ty * u + ny * d); o[3] = nx; o[4] = 0; o[5] = -ny; };
    yield* pelle(C, { f: f(0.05), L, H: () => zoc, pietra: () => 0.23, largo: 1.2, seme: seme + p[0] * 3 + p[1], sporge: 0.8, dett: 0.7, ao: (u, v) => 1 - 0.5 * Math.exp(-v / 0.35) }); lenzuolo(C, { f: f(0), L, H: () => zoc, nu: 6, nv: 1, mat: MAT.terra, ao: () => 0.2 });
    lenzuolo(C, { f: f(-0.04), L, H: () => alt, nu: Math.ceil(L / 0.3), nv: 7, mat: MAT.fango, amp: 0.05, passo: 2, ao: (u, v) => (1 - 0.5 * smoothstep(alt - 0.6, alt, v)) * 0.95 }); lenzuolo(C, { f: (u, v, o) => { f(-sp)(L - u, v, o); o[3] = -o[3]; o[5] = -o[5]; }, L, H: () => alt, nu: 4, nv: 2, mat: MAT.fango, ao: () => 0.35 });
    for (let u = 0.1; u < L; u += 1.15 + 0.3 * R()) { const o = [0, 0, 0, 0, 0, 0]; f(0.02)(u, 0, o); tronco(C, [o[0], 0, o[2]], [o[0], alt + 0.1, o[2]], 0.06 + 0.02 * R(), { caso: R(), seme: u * 9, K: 6, ao: 0.8 }); }
  }
  lenzuolo(C, { f: (u, v, o) => { o[0] = -a + u; o[1] = 0.03; o[2] = -(-b + v); o[3] = 0; o[4] = 1; o[5] = 0; }, L: 2 * a, H: () => 2 * b, nu: 4, nv: 3, mat: MAT.terra, ao: () => 0.3 });
  for (const s of [-1, 1]) lenzuolo(C, { f: (u, v, o) => { const y = s > 0 ? -b + u : b - u; o[0] = s * (a - 0.03); o[1] = alt + v; o[2] = -y; o[3] = s; o[4] = 0; o[5] = 0; }, L: 2 * b, H: (u) => Math.max(0.02, colmo * (1 - Math.abs(u - b) / b)), nu: 12, nv: 4, mat: MAT.fango, amp: 0.04, ao: () => 0.6 });
  const len = Math.hypot(b + gr, (b + gr) * colmo / b), c = (b + gr) / len, sn = c * colmo / b, W = 2 * (a + gr), P1 = new Float64Array(6), P2 = new Float64Array(6);
  for (const s of [1, -1]) {
    const zb = alt - gr * colmo / b + 0.08, f = (u, v, o) => { o[0] = s * (u - W / 2); o[1] = zb + v * sn; o[2] = s * (b + gr) - s * v * c; o[3] = 0; o[4] = c; o[5] = s * sn; };
    paglia(C, { f, L: W, H: len, file: 6, seme: seme * 5 + s, spesso: 0.13, passo: 0.22, ao: 0.92 }); lenzuolo(C, { f: (u, v, o) => { f(W - u, v, o); o[4] = -o[4]; o[5] = -o[5]; }, L: W, H: () => len, nu: 5, nv: 2, mat: MAT.paglia, dentro: -0.07, ao: () => 0.25 });
    for (const q of [0, 1]) lenzuolo(C, { f: (u, v, o) => { f(q ? W : 0, v, o); const e = 0.14 * (q ? 1 - u : u) - 0.07 * (q ? u : 1 - u); o[1] += o[4] * e; o[2] += o[5] * e; f((q ? W : 0) + (q ? 1 : -1), v, P1); f(q ? W : 0, v, P2); o[3] = P1[0] - P2[0]; o[4] = o[5] = 0; }, L: 1, H: () => len, nu: 1, nv: 6, mat: MAT.paglia, ao: () => 0.7 });
    for (let i = 0; i < 3; i++) { const v = (i + 0.5) / 3 * len, o = [0, 0, 0, 0, 0, 0]; f(0, v, o); tronco(C, [-W / 2 - 0.1, o[1] + 0.13 * c, o[2] + s * 0.13 * sn], [W / 2 + 0.1, o[1] + 0.15 * c, o[2] + s * 0.13 * sn], 0.04, { caso: R(), seme: i * 7 + s, K: 5, storto: 0.02 }); }
  }
  tronco(C, [-W / 2, alt + colmo + 0.17, 0], [W / 2, alt + colmo + 0.17, 0], 0.13, { caso: 0.7, seme, mat: MAT.paglia, K: 7, storto: 0.015 });
}
function* tonda(C, r, seme) {
  const giro = [], n = 14; for (let i = 0; i < n; i++) { const t = i / n * TAU; giro.push([Math.cos(t) * r, Math.sin(t) * r]); } const via = new Via(giro, 0.4, true), alt = 1.5, R2 = r + 0.5, col = 2.3;
  const f = (d, k = 0) => (u, v, o) => { const p = via.a(u); o[0] = p[0] + p[2] * d; o[1] = v + k; o[2] = -(p[1] + p[3] * d); o[3] = p[2]; o[4] = 0; o[5] = -p[3]; }, porta = (x, y, z) => Math.abs(Math.atan2(z, x) - 2.2) < 0.24;
  yield* pelle(C, { f: f(0.05), L: via.L, H: () => alt, giro: true, pietra: () => 0.24, largo: 1.2, seme, sporge: 0.85, dett: 0.7, salta: porta, ao: (u, v) => 1 - 0.5 * Math.exp(-v / 0.4) }); lenzuolo(C, { f: f(-0.04), L: via.L, H: () => alt, nu: 40, nv: 2, mat: MAT.terra, ao: () => 0.14 });
  const len = Math.hypot(R2, col), g = (u, v, o) => { const t = 1 - v / len, a = u / (TAU * R2) * TAU; o[0] = Math.cos(a) * R2 * t; o[1] = alt - 0.22 + col * (1 - t); o[2] = -Math.sin(a) * R2 * t; o[3] = Math.cos(a) * col / len; o[4] = R2 / len; o[5] = -Math.sin(a) * col / len; };
  paglia(C, { f: g, L: TAU * R2, H: len * 0.97, file: 7, seme: seme + 3, spesso: 0.13, passo: 0.24, ao: 0.92 }); masso(C, [0, alt + col - 0.2, 0], [0.24, 0.3, 0.24], { p: 2.2, N: 3, amp: 0.1, mat: MAT.paglia, r: 0.8, seme }); yield;
}
function steccato(C, P, R) { for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], L = Math.hypot(c - a, d - b), n = Math.ceil(L / 0.34); for (let k = 0; k < n; k++) { const t = (k + 0.4 * R()) / n, x = lerp(a, c, t), y = lerp(b, d, t), h = 0.95 + 0.35 * R(); tronco(C, [x, -0.1, -y], [x + 0.09 * (R() - 0.5), h, -y + 0.09 * (R() - 0.5)], 0.035 + 0.02 * R(), { r1: 0.025, caso: R(), seme: k + i * 50, K: 5, ao: 0.9 }); } for (const h of [0.38, 0.8]) tronco(C, [a, h, -b], [c, h + 0.05, -d], 0.03, { caso: R(), seme: h + i, K: 5, storto: 0.03 }); } }
export function* villaggio() {
  const C = new Cava(240000, 800000), R = mulberry32(61); for (const [i, h] of CAPANNE.entries()) { const n0 = C.n; if (h.t) yield* tonda(C, h.t, 700 + i); else yield* capanna(C, h, i + 1); sposta(C, n0, h.c, h.g || 0); yield; } steccato(C, RECINTO, R); steccato(C, RECINTO2, R); yield;
  // un focolare fra le capanne, qualche macina, legna e mucchi di pietre
  for (const [x, y] of [[34.5, 11], [-33, 16]]) for (let i = 0; i < 9; i++) { const t = i / 9 * TAU; masso(C, [x + Math.cos(t) * 0.5, 0.08, -y + Math.sin(t) * 0.5], [0.15, 0.12, 0.12], { p: 2.6, N: 2, amp: 0.1, r: R(), seme: i + x }); }
  for (const [x, y] of [[33, 14], [26.5, 11.5], [-35, 18.5], [36, 7]]) masso(C, [x, 0.12, -y], [0.42, 0.14, 0.26], { p: 3, N: 4, amp: 0.06, mat: MAT.trachite, r: R(), seme: x }); return { corpo: C.fine(), tetto: null, alto: 5 };
}

// ------------------------------------------------------------------------------------- le piante. Le foglie sono rametti: piccoli rombi disposti attorno a più chiome, illuminati come se la chioma fosse un volume
const TIPI = {
  olivastro: { h: 4.7, chiome: 12, r: [0.95, 1.45], largo: 1.75, base: 1.25, colore: 0.75, piega: 0.55, tronchi: 2 },
  leccio: { h: 6.6, chiome: 14, r: [1.25, 1.95], largo: 2.35, base: 1.7, colore: 0.2, piega: 0.2, tronchi: 1 },
  lentisco: { h: 1.5, chiome: 8, r: [0.55, 0.85], largo: 1.15, base: 0.35, colore: 0.42, piega: 0.12, tronchi: 0 },
};
export function* pianta(tipo, foglie, lato, seme = 1, lontana = false) {
  const T = TIPI[tipo], C = new Cava(foglie * 4 + 3000, foglie * 6 + 12000), R = mulberry32(seme * 31 + 7), K = [];
  const nk = lontana ? Math.round(T.chiome * 0.6) : T.chiome, gr = lontana ? 1.2 : 1; for (let i = 0; i < nk; i++) { const a = i * 2.4 + R(), d = Math.sqrt((i + 0.5) / nk) * T.largo, r = lerp(...T.r, R()) * gr, y = T.base + (T.h - T.base - r) * (1 - (d / T.largo) ** 2 * 0.75) * (0.75 + 0.35 * R()); K.push([Math.cos(a) * d + T.piega * y * 0.42, y + r * 0.2, Math.sin(a) * d + T.piega * y * 0.30, r]); }
  if (T.tronchi) for (let q = 0; q < T.tronchi; q++) { const g = [0.18 * q + 0.1 * (R() - 0.5), -0.15, 0.2 * q - 0.1], m = [g[0] + 0.25 * (R() - 0.3) + T.piega * 0.6, T.base * 0.85, g[2] + 0.3 * (R() - 0.3) + T.piega * 0.4]; tronco(C, g, m, 0.21 - 0.05 * q, { r1: 0.14, K: 8, mat: SCORZA, caso: 0.4, seme: seme + q, storto: 0.16, ao: 0.8, tappi: false }); for (let i = q; i < K.length; i += T.tronchi) if (i % 2 === 0 || q) tronco(C, m, [K[i][0], K[i][1], K[i][2]], 0.10, { r1: 0.03, K: 5, mat: SCORZA, caso: 0.4, seme: i, storto: 0.2, ao: 0.6, tappi: false }); }
  for (const [i, k] of K.entries()) masso(C, [k[0], k[1], k[2]], [k[3] * 0.74, k[3] * 0.6, k[3] * 0.74], { p: 2, N: lontana ? 1 : 2, amp: 0.1, mat: FOGLIA, r: lontana ? 0.2 : 0.05, seme: i, ao: lontana ? 0.5 : 0.28, piedi: 0.4 }); yield;
  const tot = K.reduce((s, k) => s + k[3] ** 2, 0); for (const [ki, k] of K.entries()) { const n = Math.round(foglie * k[3] ** 2 / tot); for (let i = 0; i < n; i++) {
    const y = 1 - 1.75 * (i + 0.5) / n, a = i * 2.39996 + ki, s = Math.sqrt(Math.max(0, 1 - y * y)), dx = s * Math.cos(a), dz = s * Math.sin(a), q = 0.78 + 0.3 * R() + 0.10 * rum(dx * 2.2 + ki, y * 2.2, dz * 2.2), X = k[0] + dx * k[3] * q, Y = k[1] + y * k[3] * 0.82 * q, Z = k[2] + dz * k[3] * q; if (Y < 0.05) continue;
    const nx = dx + 0.9 * (R() - 0.5), ny = y + 0.35 + 0.9 * (R() - 0.5), nz = dz + 0.9 * (R() - 0.5), l = 1 / Math.hypot(nx, ny, nz), ux = -nz * l, uz = nx * l, ul = 1 / (Math.hypot(ux, uz) || 1), g = R() * TAU, U = [ux * ul, 0, uz * ul], N = [nx * l, ny * l, nz * l], V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]], w = lato * (0.7 + 0.6 * R()), A = U.map((e, j) => e * Math.cos(g) + V[j] * Math.sin(g)), B = U.map((e, j) => -e * Math.sin(g) + V[j] * Math.cos(g));
    let aper = 1; for (const [kj, z] of K.entries()) if (kj !== ki) aper *= smoothstep(0.55, 1.15, Math.hypot(X - z[0], Y - z[1], Z - z[2]) / z[3]) * 0.55 + 0.45; const lu = clamp((0.42 + 0.58 * smoothstep(-0.7, 0.7, y)) * aper * (0.6 + 0.5 * smoothstep(0.8, 1.1, q)), 0.08, 1), luce = lontana ? 0.34 + 0.44 * smoothstep(-0.7, 0.7, y) : lu, sp = lontana ? 0.12 : 0.5, n0 = C.n; C.pietra(X, Y, Z, FOGLIA, lontana ? 0.12 + 0.3 * R() : 0.12 + 0.88 * R());
    for (const [p, r] of [[-1, 0], [0, 0.42], [1, 0], [0, -0.42]]) { C.v(X + A[0] * p * w + B[0] * r * w, Y + A[1] * p * w + B[1] * r * w, Z + A[2] * p * w + B[2] * r * w, luce, T.colore); } const no = [dx + sp * N[0], y + 0.35 + sp * N[1], dz + sp * N[2]], nl = 127 / Math.hypot(...no); for (let j = n0; j < n0 + 4; j++) { C.N[4 * j] = no[0] * nl; C.N[4 * j + 1] = no[1] * nl; C.N[4 * j + 2] = no[2] * nl; C.N[4 * j + 3] = clamp(w, 0, 1) * 127; }
    C.q(n0, n0 + 1, n0 + 2, n0 + 3); } yield; }
  return C.fine(true);
}
// la palma nana: ventagli rigidi che partono da terra
export function palma(seme = 1) {
  const C = new Cava(4000, 9000), R = mulberry32(seme); for (let i = 0; i < 15; i++) { const a = i * 2.4 + R(), el = 0.35 + 0.95 * R(), g = 0.35 + 0.4 * R(), d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], c = d.map((x) => x * g), s = [-Math.sin(a), 0, Math.cos(a)]; tronco(C, [0, 0, 0], c, 0.012, { K: 3, mat: FOGLIA, caso: 0.6, tappi: false }); C.pietra(c[0], c[1], c[2], FOGLIA, 0.3 + 0.6 * R()); const up = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], n0 = C.n;
    for (let k = 0; k < 13; k++) { const t = (k - 6) / 6 * 1.75, l = 0.34 * (0.75 + 0.25 * Math.cos(t)), dir = (q) => d.map((x, j) => x * Math.cos(q) + s[j] * Math.sin(q)), e = dir(t), w0 = dir(t - 0.10), w1 = dir(t + 0.10), n1 = C.n; C.v(c[0], c[1], c[2], 0.45, 0.5); C.v(...c.map((x, j) => x + w0[j] * l * 0.55 + up[j] * 0.02), 0.9, 0.5); C.v(...c.map((x, j) => x + e[j] * l - (j === 1 ? 0.03 : 0)), 1, 0.5); C.v(...c.map((x, j) => x + w1[j] * l * 0.55 - up[j] * 0.02), 0.9, 0.5); C.q(n1, n1 + 1, n1 + 2, n1 + 3); }
    for (let j = n0; j < C.n; j++) { C.N[4 * j] = d[0] * 60; C.N[4 * j + 1] = 110; C.N[4 * j + 2] = d[2] * 60; } } return C.fine(true);
}
// dove crescono: vicino all'altare è pascolo (solo cespugli bassi e pochi alberi presso le capanne), la macchia comincia oltre i cento metri. Restituisce [x, z, scala, giro, tinta]
export function dove(antico, mac = () => 1) {
  const R = mulberry32(antico ? 12 : 19), F = { olivastro: [], leccio: [], lentisco: [], palma: [], olivastroL: [], leccioL: [], lentiscoL: [] }, libero = (x, y, m) => !dentroPianta(x, y, m) && Object.values(POSTI).every((p) => Math.hypot(x - p[0], y - p[1]) > 4) && (!antico || CAPANNE.every((h) => Math.hypot(x - h.c[0], y - h.c[1]) > (h.t || h.a) + 1 + m * 0.4));
  const metti = (k, x, y, s) => F[k].push([x, -y, s, k.startsWith('l') && !k.startsWith('leccio') ? R() * TAU : (R() - 0.5) * 0.9, R()]), bosco = (x, y) => rum(x * 0.012, y * 0.012, antico ? 3 : 8) + 0.5 * rum(x * 0.035, y * 0.035, 5);
  if (antico) { for (const [x, y, s] of [[36, 34, 1], [47, 9, 0.9], [-45, 16, 1.05], [-31, 33, 0.95]]) metti('olivastro', x, y, s); for (const [x, y, s] of [[20, 51, 1], [-47, 30, 0.95]]) metti('leccio', x, y, s); } else for (const [x, y, s] of [[40, 40, 0.9], [-44, 38, 1], [52, 6, 0.85]]) metti('olivastro', x, y, s);
  for (let i = 0; i < 900 && F.lentisco.length < (antico ? 46 : 18); i++) { const a = R() * TAU, d = 34 + 66 * Math.sqrt(R()), x = Math.cos(a) * d, y = 8 + Math.sin(a) * d; if (libero(x, y, 6) && bosco(x, y) > 0.12 && Math.abs(x) > 9) metti('lentisco', x, y, 0.45 + 0.5 * R()); }
  for (let i = 0; i < 900 && F.palma.length < (antico ? 60 : 26); i++) { const a = R() * TAU, d = 22 + 66 * Math.sqrt(R()), x = Math.cos(a) * d, y = 6 + Math.sin(a) * d; if (libero(x, y, 3) && bosco(x, y) > -0.1) metti('palma', x, y, 0.8 + 0.7 * R()); }
  // lontano: quasi tutto nella macchia, qualche pianta sparsa nei pascoli
  const lontano = (k, n, d0, d1, e, s0, s1, rado) => { for (let i = 0; i < 16000 && F[k].length < n; i++) { const a = R() * TAU, d = d0 + d1 * R() ** e, x = Math.cos(a) * d, y = Math.sin(a) * d; if (R() < rado + (1 - rado) * mac(x, -y)) metti(k, x, y, s0 + s1 * R()); } };
  lontano('lentiscoL', antico ? 1300 : 520, 102, 640, 1.35, 0.9, 1.5, 0.05); lontano('olivastroL', antico ? 170 : 110, 108, 600, 1.2, 0.75, 0.6, 0.10); lontano('leccioL', antico ? 210 : 80, 120, 620, 1.2, 0.75, 0.7, 0.03);
  return F;
}
