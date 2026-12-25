// Le tre vite di Monte d'Accoddi, in pietre: il tempio rosso (circa 3500 a.C.), il grande altare a gradoni che lo ingloba (circa 2800 a.C.) e ciò che si vede oggi.
// Le piante vengono dal rilievo e dai pannelli di scavo; l'alzato dei gradoni, la scala e la sala in cima seguono il disegno ricostruttivo degli archeologi (vedi accoddidati.js per che cosa è certo e che cosa no).
import { mulberry32, clamp, lerp, smoothstep, TAU } from './util.js';
import { BASE, RAMPA_O, RAMPA_E, RAMPA, H1, SCALA, GRADONI, ROSSO, SACELLO, ALTEZZA, SALA } from './accoddipianta.js';
import { Cava, Via, MAT, muro, pelle, ripiano, masso, tronco, lenzuolo, rettangolo, quadro, stretta, rum, paglia } from './accoddimuri.js';


const omb = (v, a = 0.55, d = 1) => 1 - a * Math.exp(-Math.max(0, v) / d);
const retta = (P) => new Via(P, 1, false);
const quota = (r) => (s) => r(s);

// una sala col tetto a due falde: zoccolo di pietre, pareti intonacate, pali, travi, paglia in mannelli tenuta da pertiche
function* sala(C, T, { x: [x0, x1], y: [y0, y1], z, alt = 2.45, colmo = 2.9, porta, parete, zoccolo = 0.55, seme = 5, portico = 1.9, basso = false, det = 1, pavimento = MAT.terra }) {
  const R = mulberry32(seme), sp = 0.34, muri = [[[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]], [[x0, y0], [porta[0], y0]], [[porta[1], y0], [x1, y0]]], h = basso ? 0.7 : alt;
  for (const [a, b] of muri) {                                     // fuori (a destra di chi cammina) e dentro
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, nx = ty, ny = -tx, lato = (fuori) => (u, v, o) => { const s = fuori ? u : L - u, d = fuori ? 0 : -sp; o[0] = a[0] + tx * s + nx * d; o[1] = z + v; o[2] = -(a[1] + ty * s + ny * d); o[3] = fuori ? nx : -nx; o[4] = 0; o[5] = fuori ? -ny : ny; };
    if (zoccolo && !basso) yield* pelle(C, { f: lato(true), L, H: () => zoccolo, pietra: () => 0.2, seme: seme + a[0] * 7 + a[1], sporge: 0.7, mat: MAT.gradino, ao: (u, v) => omb(v, 0.5, 0.3), dett: 0.7 });
    for (const f of [true, false]) lenzuolo(C, { f: lato(f), L, H: () => h, nu: Math.ceil(L / 0.25), nv: basso ? 4 : 9, mat: parete, amp: basso ? 0.05 : 0.035, passo: 2.2, dentro: f && zoccolo && !basso ? 0.02 : 0, ao: (u, v) => omb(v, 0.5, 0.35) * (f ? 1 - 0.45 * smoothstep(alt - 0.8, alt, v) : 0.72), seme });
    lenzuolo(C, { f: (u, v, o) => { const s = u, d = -v; o[0] = a[0] + tx * s + nx * d; o[1] = z + h + (basso ? 0.1 * rum(s * 1.3, a[1] + a[0]) : 0); o[2] = -(a[1] + ty * s + ny * d); o[3] = 0; o[4] = 1; o[5] = 0; }, L, H: () => sp, nu: Math.ceil(L / 0.3), nv: 1, mat: basso ? MAT.fango : parete, amp: 0.03 });
    for (const q of [0, 1]) { const s = q ? L : 0; if (basso) continue; lenzuolo(C, { f: (u, v, o) => { const d = q ? -u : u - sp; o[0] = a[0] + tx * s + nx * d; o[1] = z + v; o[2] = -(a[1] + ty * s + ny * d); o[3] = q ? tx : -tx; o[4] = 0; o[5] = q ? -ty : ty; }, L: sp, H: () => h, nu: 2, nv: 6, mat: parete, amp: 0.02, ao: () => 0.8 }); }
  }
  ripiano(C, { fuori: rettangolo(x0, y0, x1, y1, 0.02), c: [(x0 + x1) / 2, (y0 + y1) / 2], y: z + 0.03, nu: 72, nv: 7, mat: pavimento, amp: 0.012, ao: (x, y) => 0.8 - 0.35 * Math.exp(-Math.min(x - x0, x1 - x, y - y0, y1 - y) / 0.5) });
  if (basso) return; yield;
  const cy = (y0 + y1) / 2, gr = 0.62, ay = (y1 - y0) / 2, ax = (x1 - x0) / 2, cx = (x0 + x1) / 2, pend = colmo / ay, top = z + alt, P = (x, y, k) => [x, k, -y];
  for (let x = x0 + 0.05, i = 0; i <= Math.round((x1 - x0) / 1.6); i++) { const q = lerp(x0 + 0.02, x1 - 0.02, i / Math.round((x1 - x0) / 1.6)); if (q > porta[0] - 0.3 && q < porta[1] + 0.3) { x = q; } for (const [yy, s] of [[y0 - 0.06, 0], [y1 + 0.06, 1]]) if (s || q < porta[0] + 0.05 || q > porta[1] - 0.05) tronco(C, P(q, yy, z - 0.05), P(q + 0.05 * (R() - 0.5), yy, top + 0.08), 0.085 + 0.02 * R(), { caso: R(), seme: i + s * 30, ao: 0.85 }); }
  for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { const y = lerp(y0, y1, i / 5), hh = colmo * (1 - Math.abs(y - cy) / ay); tronco(C, P(cx + s * (ax + 0.05), y, z - 0.05), P(cx + s * (ax + 0.03), y, top + hh), 0.085, { caso: R(), seme: i * 5 + s, ao: 0.85 }); }      // i pali dei due frontoni arrivano al tetto
  for (const s of [-1, 1]) lenzuolo(C, { f: (u, v, o) => { const y = s > 0 ? y0 + u : y1 - u; o[0] = cx + s * (ax - 0.02); o[1] = top + v; o[2] = -y; o[3] = s; o[4] = 0; o[5] = 0; }, L: 2 * ay, H: (u) => Math.max(0.02, colmo * (1 - Math.abs(u - ay) / ay)), nu: 24, nv: 6, mat: parete, amp: 0.03, ao: () => 0.6 });
  for (const y of [y0 - 0.02, y1 + 0.02]) tronco(C, P(x0 - gr, y, top + 0.1), P(x1 + gr, y, top + 0.1), 0.09, { caso: 0.3, seme: y, storto: 0.01 });
  tronco(T, P(x0 - gr - 0.12, cy, top + colmo + 0.06), P(x1 + gr + 0.12, cy, top + colmo + 0.06), 0.1, { caso: 0.4, seme: 3, storto: 0.012 });
  const len = Math.hypot(ay + gr, (ay + gr) * pend), c = (ay + gr) / len, sn = (ay + gr) * pend / len, W = x1 - x0 + 2 * gr;
  const falda = (f, W2, lung, sm, file, bordo = 0.3) => {              // la paglia: file di mannelli che si coprono; sotto, il cannicciato visto dall'interno
    lenzuolo(T, { f: (u, v, o) => { f(W2 - u, v, o); o[3] = -o[3]; o[4] = -o[4]; o[5] = -o[5]; }, L: W2, H: () => lung, nu: Math.ceil(W2 / 0.5), nv: 6, mat: MAT.paglia, dentro: -0.07, ao: () => bordo }); paglia(T, { f, L: W2, H: lung, file, seme: sm, spesso: 0.12, passo: det < 0.6 ? 0.24 : 0.15 });
    for (const q of [0, 1]) lenzuolo(T, { f: (u, v, o) => { f(q ? W2 : 0, v, o); const [a, b, c] = [o[3], o[4], o[5]], e = 0.13 * (q ? 1 - u : u) - 0.07 * (q ? u : 1 - u); o[0] += a * e; o[1] += b * e; o[2] += c * e; f((q ? W2 : 0) + (q ? 1 : -1), v, P1); f(q ? W2 : 0, v, P2); o[3] = P1[0] - P2[0]; o[4] = P1[1] - P2[1]; o[5] = P1[2] - P2[2]; }, L: 1, H: () => lung, nu: 1, nv: 10, mat: MAT.paglia, ao: () => 0.75 });      // lo spessore, sui fianchi
  }, P1 = new Float64Array(6), P2 = new Float64Array(6);
  for (const s of [1, -1]) { const yb = s > 0 ? y0 - gr : y1 + gr, zb = top - gr * pend + 0.1; falda((u, v, o) => { o[0] = cx + s * (u - W / 2); o[1] = zb + v * sn; o[2] = -(yb + s * v * c); o[3] = 0; o[4] = c; o[5] = s * sn; }, W, len, seme + 11 + s, 8); yield; }
  tronco(T, P(x0 - gr - 0.05, cy, top + colmo + 0.2), P(x1 + gr + 0.05, cy, top + colmo + 0.2), 0.15, { caso: 0.8, seme: 3, storto: 0.01, mat: MAT.paglia, K: 8 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const v = (i + 0.42) / 4, y = s > 0 ? y0 - gr + v * (ay + gr) : y1 + gr - v * (ay + gr), k = top - gr * pend + 0.1 + v * (ay + gr) * pend + 0.17; tronco(T, P(x0 - gr - 0.1, y - s * 0.08, k), P(x1 + gr + 0.1, y - s * 0.08, k + 0.02), 0.045, { caso: R(), seme: i * 7 + s, K: 5, storto: 0.012 }); }
  if (portico) {                                                   // il portichetto: due pali davanti alla porta e un tettuccio
    const xm = (porta[0] + porta[1]) / 2, pw = (porta[1] - porta[0]) / 2 + 0.25, yb = y0 - portico, hp = 2.35, cp = 0.95, gp = 0.4, Lp = Math.hypot(pw + gp, cp * (pw + gp) / pw), pp = cp / pw;
    for (const s of [-1, 1]) { tronco(C, P(xm + s * pw, yb, z - 0.1), P(xm + s * pw, yb, z + hp + 0.1), 0.12, { caso: R(), seme: 70 + s }); tronco(T, P(xm + s * pw, yb - 0.4, z + hp + 0.08), P(xm + s * pw, y0 + 0.6, z + hp + 0.08), 0.075, { caso: 0.4, seme: 80 + s, K: 6 }); }
    tronco(T, P(xm, yb - 0.45, z + hp + cp + 0.1), P(xm, y0 + 1.7, z + hp + cp + 0.1), 0.08, { caso: 0.4, seme: 90, K: 6 });
    for (const s of [-1, 1]) { const D = portico + 0.4 + 1.6, cc = (pw + gp) / Lp, ss = cp * (pw + gp) / pw / Lp, f = (u, v, o) => { o[0] = xm + s * (pw + gp - v * cc); o[1] = z + hp - gp * pp + 0.1 + v * ss; o[2] = -(s > 0 ? yb - 0.4 + u : yb - 0.4 + D - u); o[3] = s * ss; o[4] = cc; o[5] = 0; };
      falda(f, D, Lp, seme + 20 + s, 4, 0.35); yield; }
  }
}

// la rampa: due muri di grandi pietre che scendono e in mezzo terra battuta
function* rampa(C, { ovest, est, alta, y0, scarpa = 0.1, pietra, seme, mat = MAT.calcare, dett, terra = MAT.terra, sfuma = 0.35, buca = null, cresta = 0.12, sporge = 1, malta = 0, oltre = 0 }) {
  const lung = ovest.L, q = (via, dalla) => (s) => { const p = via.a(clamp(s, 0, via.L)); return Math.max(0, alta(p[1])); };
  for (const [via, k] of [[ovest, 1], [est, 2]]) { const h = q(via); yield* muro(C, { via, y1: (s) => h(s) + cresta, scarpa, pietra, seme: seme + k, mat, dett, sfuma, sporge, malta, ao: (u, v) => omb(v, 0.5, 0.7) }); }
  const n0 = C.n, m0 = C.m, nu = 90, nv = 12; C.pietra(0, 0, 0, terra, 0.5); void lung;
  for (let i = 0; i <= nu; i++) { const t = i / nu, a = ovest.a(t * ovest.L).slice(), b = est.a((1 - t) * est.L).slice(); if (!i) { a[1] += oltre; b[1] += oltre; } for (let j = 0; j <= nv; j++) { const s = j / nv, x = lerp(a[0], b[0], s), y = lerp(a[1], b[1], s), k = Math.max(0, alta(y)) * (1) , e = k + 0.02 + 0.05 * rum(x * 0.8, y * 0.8, 2) + 0.025 * rum(x * 2.9, y * 2.9, 5) - 0.1 * Math.abs(2 * s - 1) ** 8 + (buca ? buca(x, y) : 0); C.p = [x, e, -y]; C.v(x, e, -y, 1 - 0.3 * Math.abs(2 * s - 1) ** 10); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = n0 + i * (nv + 1) + j; C.q(p, p + nv + 1, p + nv + 2, p + 1); } C.norm(n0, m0); void y0;
}

// la scala: ogni gradino è una fila di blocchi, chiusa ai lati da due spallette
function* scala(C, { x0, x1, y0, n, pedata }, z0, dz, { spalla = 0.5, alto = 0.34, seme = 9, N = 3 } = {}) {
  const R = mulberry32(seme);
  // pietre larghe e strette, sbozzate, nessuna allineata del tutto con la vicina; negli spigoli di davanti qualche zeppa
  for (let i = 0; i < n; i++) {
    let x = x0; const yy = y0 + (i + 0.5) * pedata + 0.1; while (x < x1 - 0.1) {
      const u = R(); let w = u < 0.2 ? 0.2 + 0.1 * R() : u > 0.82 ? 0.62 + 0.24 * R() : 0.32 + 0.26 * R(); if (x1 - x - w < 0.2) w = x1 - x; const su = (R() - 0.6) * 0.035, av = (R() - 0.5) * 0.07;
      masso(C, [x + w / 2, z0 + (i + 0.5) * dz - 0.02 + su, -(yy + av)], [w / 2 + 0.014, dz / 2 + 0.05, pedata / 2 + 0.16], { p: 7 + 6 * R(), N: N + 2, amp: 0.045, mat: MAT.gradino, r: R(), seme: i * 31 + x, giri: [(R() - 0.5) * 0.16, (R() - 0.5) * 0.07, (R() - 0.5) * 0.09], ao: 0.95, piedi: 0.3, tagli: 5 });
      if (R() < 0.5 && x + w < x1 - 0.1) { const q = 0.04 + 0.04 * R(); masso(C, [x + w, z0 + i * dz + q * 0.6 + (R() < 0.4 ? 0.1 : 0), -(yy - pedata / 2 - 0.16 + q * 0.95)], [q * (0.8 + 0.5 * R()), q * (0.6 + 0.4 * R()), q], { p: 3.4, N: 2, amp: 0.1, mat: MAT.gradino, r: R(), seme: i * 3 + x, giri: [R() * 3, (R() - 0.5) * 0.4, 0], ao: 0.7, piedi: 0.5, tagli: 2 }); } x += w;
    } if (i % 3 === 2) yield;
  }
  for (const s of [-1, 1]) for (let i = -0.7; i < n + 0.3;) { const k = R(), lu = 0.62 + 0.62 * k, m = i + lu / 2, xx = (s < 0 ? x0 : x1) + s * (spalla / 2 + 0.05 * (R() - 0.5)), zc = z0 + (m + 0.6) * dz; masso(C, [xx, zc + alto * 0.28, -(y0 + (m + 0.2) * pedata)], [spalla / 2 * (0.95 + 0.25 * R()), alto * (0.72 + 0.4 * R()), pedata * lu * 0.56], { p: 3 + 2.4 * R(), N: N + 1, amp: 0.13, mat: MAT.gradino, r: R(), seme: i * 9 + s, giri: [(R() - 0.5) * 0.35, (R() - 0.5) * 0.12, -Math.atan2(dz, pedata) * 0.55 + (R() - 0.5) * 0.3], piedi: 0.45, tagli: 4 }); i += lu; }
  // i fianchi pieni, sotto le spallette
  for (const s of [-1, 1]) { const x = (s < 0 ? x0 - spalla : x1 + spalla), L = n * pedata, f = (u, v, o) => { o[0] = x; o[1] = z0 + v; o[2] = -(s > 0 ? y0 + u : y0 + L - u); o[3] = s; o[4] = 0; o[5] = 0; }; const H = (u) => (s > 0 ? u : L - u) / pedata * dz + 0.1; const g = pelle(C, { f, L, H, pietra: () => 0.23, seme: seme + 5 + s, sporge: 0.8, mat: MAT.gradino, ao: (u, v) => omb(v, 0.5, 0.4) }); yield* g; }
}

function* sassi(C, R, n, dove, [a, b], o = {}) { for (let i = 0; i < n; i++) { if (i % 50 === 49) yield; const p = dove(R); if (!p) continue; const s = a + (b - a) * R() ** 2; masso(C, [p[0], p[2] + s * 0.25, -p[1]], [s * (0.8 + 0.5 * R()), s * (0.55 + 0.4 * R()), s * (0.7 + 0.5 * R())], { p: 2.6 + R(), N: s > 0.35 ? 4 : s > 0.14 ? 3 : 2, amp: 0.12, r: R(), seme: i * 1.7, giri: [R() * TAU, (R() - 0.5) * 0.6, (R() - 0.5) * 0.6], mat: MAT.calcare, ao: 0.95, piedi: 0.4, ...o }); } }

// le pietre sacre attorno alla rampa: il menhir, la grande tavola coi fori, la lastra di trachite, le due sfere
export const POSTI = { menhir: [-5.9, -13.6], tavola: [12.4, -14.5], trachite: [6.7, -8.6], sfera: [8.6, -34.5], sferina: [10.6, -32.6], corazza: [7, 0.2] };
function sacre(C, oggi) {
  const M = (p) => [p[0], -p[1]], m = M(POSTI.menhir), t = M(POSTI.tavola), r = M(POSTI.trachite), s = M(POSTI.sfera), q = M(POSTI.sferina);
  masso(C, [m[0], 2.05, m[1]], [0.52, 2.35, 0.4], { p: 4.4, N: 9, amp: 0.05, mat: MAT.menhir, r: 0.55, seme: 4, giri: [0.3, 0.012, -0.01], piedi: 0.7 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; masso(C, [m[0] + Math.cos(a) * 0.95, 0.1, m[1] + Math.sin(a) * 0.8], [0.34, 0.24, 0.27], { p: 2.6, amp: 0.13, r: (i * 0.37) % 1, seme: i, giri: [a, 0, 0] }); }
  // la tavola: otto tonnellate su tre appoggi; i sette fori sul bordo si vedono da vicino (li scava il colore, in accoddiscena.js)
  masso(C, [t[0], 0.66, t[1]], [1.62, 0.23, 1.6], { p: 3.4, N: 12, amp: 0.045, mat: MAT.menhir, r: 0.35, seme: 9, giri: [0.5, 0.02, -0.035], piedi: 0.35 });
  for (const [x, z, k] of [[1.15, 0.75, 1], [-1.2, 0.55, 0.9], [0.1, -1.25, 0.95]]) masso(C, [t[0] + x, 0.2, t[1] + z], [0.42 * k, 0.32, 0.36 * k], { p: 2.8, N: 4, amp: 0.1, r: 0.3 + 0.2 * k, seme: x * 9 });
  masso(C, [r[0], 0.42, r[1]], [1.36, 0.15, 1.08], { p: 4, N: 9, amp: 0.05, mat: MAT.trachite, r: 0.5, seme: 12, giri: [0.2, 0.06, 0.03], piedi: 0.4 }); for (const [x, z] of [[0.9, 0.6], [-0.9, 0.5], [0, -0.7]]) masso(C, [r[0] + x, 0.12, r[1] + z], [0.3, 0.22, 0.28], { p: 2.8, amp: 0.1, r: 0.4, seme: x * 5 });
  masso(C, [s[0], 0.36, s[1]], [0.78, 0.55, 0.76], { p: 2.15, N: 9, amp: 0.025, mat: MAT.menhir, r: 0.75, seme: 21 }); masso(C, [q[0], 0.18, q[1]], [0.32, 0.29, 0.31], { p: 2.1, N: 6, amp: 0.03, mat: MAT.menhir, r: 0.6, seme: 23 }); void oggi;
}

// ---------------------------------------------------------------------------------------------- 2. il grande altare
export function* grande({ dett = 1 } = {}) {
  const C = new Cava(430000, 1900000), T = new Cava(60000, 240000), base = new Via(BASE, 1), pb = (v) => lerp(0.68, 0.37, clamp(v / H1, 0, 1)), S1 = 0.2;
  const orl = stretta(BASE, H1 * S1, 1); yield* muro(C, { via: base, cima: orl, alto: H1, y1: () => H1, scarpa: S1, pietra: pb, seme: 2, dett, sporge: 1.05, ao: (u, v) => omb(v, 0.45, 1) });
  const incl = H1 / RAMPA, alta = (y) => Math.min(H1, H1 + y * incl);
  yield* rampa(C, { ovest: retta(RAMPA_O), est: retta(RAMPA_E), alta, pietra: (v) => 0.5 - 0.04 * v, seme: 31, dett });
  // il bordo del primo ripiano, lastricato, e la terra battuta fino ai gradoni
  const orlo = (via, rientro, y, largo, sm, p, o = {}) => pelle(C, { f: (u, v, r) => { const q = via.a(u); r[0] = q[0] - q[2] * (rientro + v); r[1] = y; r[2] = -(q[1] - q[3] * (rientro + v)); r[3] = 0; r[4] = 1; r[5] = 0; }, L: via.L, H: () => largo, giro: via.chiusa, pietra: () => p, seme: sm, sporge: 0.42, mat: MAT.gradino, dett: 0.8 * dett, giu: 0.05, ...o });
  yield* orlo(orl, 0, H1 - 0.03, 0.85, 41, 0.42, { mat: MAT.calcare });
  const cen = [0, 15.4], G = GRADONI.map((g) => ({ ...g, via: rettangolo(g.x[0], g.y[0], g.x[1], g.y[1], 0.45) })); let y = H1; const chiuso = new Via([...BASE], 1, true);
  ripiano(C, { fuori: chiuso, dentro: G[0].via, ro: H1 * S1 + 0.2, ri: 0.3, c: cen, y: H1, nv: 9, nu: 260, ao: (x, yy, t) => 1 - 0.4 * Math.exp(-(1 - t) * 6) });
  for (const [i, g] of G.entries()) {
    const sc = 0.17; yield* muro(C, { via: g.via, y0: () => y, y1: () => y + g.h, scarpa: sc, pietra: () => 0.21, largo: 1.35, seme: 50 + i, mat: MAT.gradino, dett, sporge: 0.72, tondo: 0.8, ao: (u, v) => omb(v, 0.5, 0.45) }); y += g.h;
    yield* orlo(g.via, g.h * sc, y - 0.03, 0.6, 60 + i, 0.3); const n = G[i + 1]; ripiano(C, n ? { fuori: g.via, dentro: n.via, ro: g.h * sc + 0.3, ri: 0.3, c: cen, y, nv: 6, ao: (x, yy, t) => 1 - 0.4 * Math.exp(-(1 - t) * 4) } : { fuori: g.via, ro: g.h * sc + 0.3, c: cen, y, nv: 14, amp: 0.035 });
  }
  yield* scala(C, SCALA, H1, (y - H1) / SCALA.n); yield;
  yield* sala(C, T, { ...SALA, z: y, porta: [0.7, 3.1], parete: MAT.fango, seme: 105, det: dett });
  // il focolare davanti alla sala, dove il disegno di scavo mette un cerchio scuro
  const R = mulberry32(8); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; masso(C, [FUOCO[0] + Math.cos(a) * 0.95, y + 0.1, -FUOCO[1] + Math.sin(a) * 0.95], [0.21, 0.17, 0.16], { p: 2.8, amp: 0.1, r: R(), seme: i, giri: [-a, 0, 0], mat: MAT.gradino }); } legna(C, [FUOCO[0], y, -FUOCO[1]], 7);
  yield; pali(C, 'grande'); sacre(C, false); yield; yield* sassi(C, R, 150, (r) => { const a = r() * TAU, d = 24 + 30 * r(), p = [Math.cos(a) * d - 2, 14 + Math.sin(a) * d]; return dentroPianta(p[0], p[1], 0.8) ? null : [p[0], p[1], 0]; }, [0.05, 0.34]);
  return { corpo: C.fine(), tetto: T.fine(), alto: y };
}
export const FUOCO = [-4.6, 9.4];
// le torce: [x, quota del piede, z]; stanno piantate ai lati della rampa e della scala
export const TORCE = { grande: [[-1.5, 5.35, -0.6], [5.3, 5.35, -0.6], [-3.75, 2.95, 18.5], [5.35, 2.95, 18.5], [-4.3, 0, 37.5], [5.9, 0, 37.5]], rosso: [[-2.75, 1.6, 15.4], [3.55, 1.6, 15.4], [-1.75, 5.5, -11.6], [1.75, 5.5, -11.6]] };
const pali = (C, id) => { for (const [i, [x, y, z]] of TORCE[id].entries()) { tronco(C, [x, y - 0.9, z], [x + 0.03, y + 1.75, z], 0.045, { r1: 0.04, caso: 0.2, seme: i, K: 6, storto: 0.03 }); tronco(C, [x + 0.03, y + 1.62, z], [x + 0.03, y + 1.9, z], 0.07, { r1: 0.085, caso: 0.02, seme: i, K: 7, storto: 0 }); } };
const legna = (C, [x, y, z], n) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3; tronco(C, [x + Math.cos(a) * 0.62, y + 0.06, z + Math.sin(a) * 0.62], [x - Math.cos(a) * 0.1, y + 0.62, z - Math.sin(a) * 0.1], 0.06, { caso: 0.1, seme: i, K: 5, ao: 0.6 }); } };

// lo spaccato: una faccia verticale lungo l'asse della scala (x = ASSE_X), dal piede della rampa al muro nord: ciò che riempie l'altare fra il tempio rosso e le pietre di fuori
export const ASSE_X = 1.9;
export function sezione() {
  const C = new Cava(9000, 40000), dz = (ALTEZZA - H1) / SCALA.n, h = (y) => (y < 0 ? H1 * (1 + y / RAMPA) : y < SCALA.y0 ? H1 : y < 7.5 ? H1 + dz * (Math.floor((y - SCALA.y0) / SCALA.pedata) + 1) : y < 24.4 ? ALTEZZA : y < 25.9 ? ALTEZZA - 1.4 : y < 27.4 ? ALTEZZA - 2.85 : H1 - Math.max(0, y - 29.8) * 5) - 0.1, Y = []; for (let y = -41.5; y < 30.85; y += y > 0.8 && y < 7.6 ? 0.11 : 0.3) Y.push(y);
  const n0 = C.n, nv = 14; C.pietra(0, 0, 0, MAT.pieno, 0.5); for (const y of Y) for (let j = 0; j <= nv; j++) { const k = Math.max(0.02, h(y)) * j / nv; C.p = [ASSE_X, k, -y]; C.v(ASSE_X + 0.05 * rum(y * 1.4, k * 1.4, 3), k, -y, 0.95 - 0.35 * Math.exp(-k / 0.8)); }
  for (let i = 0; i < Y.length - 1; i++) for (let j = 0; j < nv; j++) { const p = n0 + i * (nv + 1) + j; C.q(p, p + nv + 1, p + nv + 2, p + 1); } C.norm(n0, 0); return C.fine();
}

// il punto (x, y) sta sotto il monumento? (margine m) Serve all'erba, agli alberi e ai sassi
export function dentroPianta(x, y, m = 0) {
  if (x > -24 - m && x < 20 + m && y > -1.5 - m && y < 33.5 + m) return !(x < -13 - m && y < 1.5 - (x + 13) * 0.35 - m) || x > -13;
  return y <= 0 && y > -42.5 - m && x > lerp(-3.4, -6.6, clamp(1 + y / 20, 0, 1)) - m - (y < -38 ? 2 : 0) && x < 5.4 + m + (y < -38 ? 2 : 0);
}

// ---------------------------------------------------------------------------------------------- 1. il tempio rosso
export function* rosso({ dett = 1, basso = false } = {}) {
  const C = new Cava(260000, 1100000), T = new Cava(60000, 240000), { x, y, h, scarpa, rampa: [ra, rb, rf] } = ROSSO, via = rettangolo(x[0], y[0], x[1], y[1], 0.7);
  const lati = quadro(x[0], y[0], x[1], y[1]), orl = stretta(lati, h * scarpa, 0.7, true); yield* muro(C, { via, cima: orl, alto: h, y1: () => h, scarpa, salta: (a, b, c) => a > ra + 0.1 && a < rb - 0.1 && -c < y[0] + 4, pietra: (v) => lerp(0.46, 0.3, v / h), seme: 201, mat: MAT.rosso, dett, sporge: 0.34, fuga: 0, tondo: 0.75, malta: 0.62, ao: (u, v) => omb(v, 0.4, 0.8) });
  const lung = y[0] + h * scarpa - rf, alta = (q) => clamp((q - rf) / lung * h, 0, h);
  yield* rampa(C, { ovest: retta([[ra, y[0] + 1.7], [ra - 0.05, -10, 2], [ra - 0.3, rf]]), est: retta([[rb + 0.3, rf], [rb + 0.05, -10, 2], [rb, y[0] + 1.7]]), alta, oltre: 0.9, pietra: () => 0.34, seme: 231, mat: MAT.rosso, dett, terra: MAT.ocra, cresta: 0.06, sporge: 0.36, malta: 0.62 });
  yield* pelle(C, { f: (u, v, r) => { const q = orl.a(u); r[0] = q[0] - q[2] * v; r[1] = h - 0.05; r[2] = -(q[1] - q[3] * v); r[3] = 0; r[4] = 1; r[5] = 0; }, L: orl.L, H: () => 0.5, giro: true, malta: 0.6, salta: (a, b, c) => a > ra + 0.1 && a < rb - 0.1 && -c < y[0] + 4, pietra: () => 0.3, seme: 240, sporge: 0.35, mat: MAT.rosso, dett: 0.8 * dett, giu: 0.05 });
  ripiano(C, { fuori: via, ro: h * scarpa + 0.15, c: [0.4, 14.1], y: h, nv: 18, mat: MAT.ocra, amp: 0.03, ao: (a, b) => 1 - 0.35 * Math.exp(-Math.max(0, Math.hypot(Math.max(SACELLO.x[0] - a, 0, a - SACELLO.x[1]), Math.max(SACELLO.y[0] - b, 0, b - SACELLO.y[1]))) / 0.7) });
  yield* sala(C, T, { x: SACELLO.x, y: SACELLO.y, z: h, alt: 2.3, colmo: 2.6, porta: SACELLO.porta, parete: MAT.rosso, zoccolo: 0, seme: 305, basso, det: dett, pavimento: MAT.ocra, portico: 1.3 });
  if (!basso) { yield; pali(C, 'rosso'); sacre(C, false); yield; const R = mulberry32(18); yield* sassi(C, R, 120, (r) => { const a = r() * TAU, d = 24 + 30 * r(), p = [Math.cos(a) * d, 12 + Math.sin(a) * d]; return p[0] > x[0] - 1 && p[0] < x[1] + 1 && p[1] > rf - 1 && p[1] < y[1] + 1 ? null : [p[0], p[1], 0]; }, [0.05, 0.3]); }
  return { corpo: C.fine(), tetto: T.fine(), alto: h };
}

// ---------------------------------------------------------------------------------------------- 3. oggi
// dopo cinquemila anni: il muro di base consumato, i gradoni rimessi in piedi a ovest e a nord, il fianco est franato
const HO = 4.2;
export function* oggi({ dett = 1 } = {}) {
  const C = new Cava(400000, 1800000), base = new Via(BASE, 1), R = mulberry32(77), S1 = 0.2, L = base.L;
  const cima = (s) => { const p = base.a(s), x = p[0], y = p[1]; let h = HO + 0.35 * rum(s * 0.13, 4) + 0.3 * rum(s * 0.5, 9); if (y > 29 && x > -12) h -= 0.5 + 0.5 * smoothstep(0, 14, x); if (x < -17) h -= 0.35 + 0.3 * smoothstep(12, 26, y); if (x > 15 && y > 3) h -= 0.5; if (x < -9 && y < 4) h -= 1.4 * smoothstep(-9, -15, x) * smoothstep(5, 1, y); return h; };
  yield* muro(C, { via: base, cima: stretta(BASE, HO * S1, 1), alto: HO, y1: cima, scarpa: S1, pietra: (v) => lerp(0.78, 0.4, clamp(v / 4, 0, 1)), seme: 402, dett, sporge: 1.2, sfuma: 0.9, fuga: 0.02, ao: (u, v) => omb(v, 0.45, 1) });
  const alta = (y) => clamp(HO + y * HO / 41.5, 0, HO);
  yield* rampa(C, { ovest: retta(RAMPA_O), est: retta(RAMPA_E), alta, pietra: (v) => 0.52 - 0.04 * v, seme: 431, dett, sfuma: 0.8, cresta: 0.18, terra: MAT.terra });
  // i gradoni restaurati: un corso basso, un muro alto, uno più arretrato. Ognuno comincia più in basso (sotto) della terra su cui sta, altrimenti fra le pietre e l'erba resta una fessura nera
  const Z = [{ p: [[9.6, 27.82], [-12.32, 27.32, 0.3], [-12.32, 3.48, 0.4], [-0.9, 3.78]], h: 0.55, z: HO, sotto: 0.7 }, { p: [[9.7, 26.6], [-10.9, 25.7, 0.35], [-10.8, 4.1, 0.35], [-0.9, 4.5]], h: 2.05, z: HO + 0.4 }, { p: [[7.8, 24.7], [-9, 24.2, 0.35], [-9, 6.2, 0.35], [-0.9, 6.4]], h: 1.4, z: HO + 2.45 }], alto = HO + 3.85;
  for (const [i, g] of Z.entries()) {
    const via = new Via(g.p, 0.4), rov = (s) => smoothstep(0, 5, s) * 0.75 + 0.25; yield* muro(C, { via, y0: () => g.z - (g.sotto || 0), y1: (s) => g.z + g.h * rov(s), scarpa: 0.17, pietra: () => 0.21, largo: 1.35, seme: 450 + i, mat: MAT.gradino, dett, sporge: 0.78, tondo: 0.8, sfuma: 0.5, ao: (u, v) => omb(v, 0.5, 0.45) });
    yield* pelle(C, { f: (u, v, r) => { const q = via.a(u), d = (g.h + (g.sotto || 0)) * 0.17 + v; r[0] = q[0] - q[2] * d; r[1] = g.z + g.h * rov(u) - 0.04; r[2] = -(q[1] - q[3] * d); r[3] = 0; r[4] = 1; r[5] = 0; }, L: via.L, H: () => (i === 1 ? 1.5 : 0.9), pietra: () => 0.27, seme: 470 + i, sporge: 0.45, mat: MAT.gradino, dett: 0.8 * dett, giu: 0.05 });
  }
  const cen = [0, 15.4], chiuso = new Via([...BASE], 1, true), dentro = new Via([[10, 4.2], [10, 27.4], [-12, 27], [-12, 3.8]], 0.4, true);
  // sopra: il ripiano erboso, la cima, la frana di terra e sassi sul fianco est
  const suolo = (x, y) => { const e = smoothstep(4.6, 15.5, x + 0.1 * (y - 15) + 1.2 * rum(x * 0.25, y * 0.25, 5)), s = y < 9 && x > 4.6 ? smoothstep(9, 1.6, y) : 0, n = smoothstep(22.5, 27, y) * smoothstep(5, 9, x); return lerp(alto, HO - 0.25, Math.max(e, s, n)); };
  const n0 = C.n, m0 = C.m, nx = 58, ny = 52; C.pietra(0, 0, 0, MAT.erba, 0.5);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-9.2, 17, i / nx), y = lerp(0.7, 29.4, j / ny); let k = suolo(x, y) - 0.06; if (x < 4.8 && (y > 24.3 || y < 6.7 || x < -8.6)) k = y < 4.4 || y > 26.6 ? HO - 1.6 : HO + 0.3; const e = k + 0.13 * rum(x * 0.7, y * 0.7, 3) + 0.07 * rum(x * 2.3, y * 2.3, 8); C.p = [x, e, -y]; C.v(x, e, -y, 0.95); if (i === nx && j % 14 === 13) yield; }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = n0 + j * (nx + 1) + i; C.q(p, p + 1, p + nx + 2, p + nx + 1); } C.norm(n0, m0); yield;
  const CI = Array.from({ length: 400 }, (_, i) => { const p = base.a(i / 400 * L); return [p[0], p[1], cima(i / 400 * L)]; }), orlo = (x, y) => { let m = 1e9, h = HO; for (const c of CI) { const d = (c[0] - x) ** 2 + (c[1] - y) ** 2; if (d < m) { m = d; h = c[2]; } } return Math.min(HO + 0.1, h) - 0.22; };       // la terra arriva fin sulla cresta del muro, anche dove è crollato
  ripiano(C, { fuori: chiuso, dentro, ro: HO * S1 - 0.12, ri: 0.5, c: cen, y: HO - 0.3, orlo, nv: 9, nu: 220, mat: MAT.erba, amp: 0.14, ao: (x, y, t) => 1 - 0.4 * Math.exp(-(1 - t) * 6), giu: 0.15 });
  yield; yield* scala(C, { ...SCALA, n: 14, y0: 1.3, pedata: 0.53 }, HO, 3.85 / 14, { spalla: 0.72, alto: 0.42, seme: 29 }); yield;
  yield* sassi(C, R, 620, (r) => { const x = 5.2 + 12 * r(), y = 1 + 27.5 * r(); return [x, y, suolo(x, y) - 0.05]; }, [0.1, 0.42], { ao: 0.9 }); yield;
  // i massi caduti ai piedi dei muri: tanti a ovest (il cumulo del rilievo), pochi altrove
  yield* sassi(C, R, 150, (r) => [-23.4 + 2.6 * (r() - 0.6) - 1.2 * r(), 19 + 12.5 * r(), 0], [0.22, 0.85]); yield* sassi(C, R, 120, (r) => { const s = r() * L, p = base.a(s); if (p[1] < 2 && p[0] > -7) return null; const d = 0.4 + 1.9 * r() ** 2; return [p[0] + p[2] * d, p[1] + p[3] * d, 0]; }, [0.12, 0.6]);
  yield* sassi(C, R, 90, (r) => { const a = r() * TAU, d = 26 + 30 * r(), p = [Math.cos(a) * d, 13 + Math.sin(a) * d]; return dentroPianta(p[0], p[1], 0.8) ? null : [p[0], p[1], 0]; }, [0.05, 0.3]);
  yield; sacre(C, true); yield; void L; void quota; return { corpo: C.fine(), tetto: null, alto };
}
