// Il cantiere di Monte d'Accoddi: ogni pietra è posata per conto suo, sulla pianta vera rilevata dopo gli scavi (misure in metri).
// Pianta: x cresce verso est, y verso nord (gli assi sono quelli dell'altare, che guarda 13° a ovest del sud); lo zero è a metà del lato sud. Nella scena la z è −y: chi arriva dalla rampa sale verso −z.
// Un muro è una pelle: si decide dove vanno le pietre a corsi irregolari, ognuna si prende il suo spazio fino a toccare le vicine (diagramma di Voronoi pesato), e quella forma diventa un masso arrotondato.
import { mulberry32, clamp, lerp, smoothstep, TAU } from './util.js';

export const MAT = { calcare: 0, gradino: 1, terra: 2, rosso: 3, ocra: 4, legno: 5, paglia: 6, trachite: 7, menhir: 8, erba: 9, pieno: 10, fango: 11 };

// ------------------------------------------------------------------------------------- dove finiscono i vertici
export class Cava {
  constructor(nv = 90000, ni = 300000) { this.n = this.m = 0; this.P = new Float32Array(nv * 3); this.N = new Int8Array(nv * 4); this.A = new Uint8Array(nv * 4); this.Q = new Int16Array(nv * 4); this.I = new Uint32Array(ni); this.p = [0, 0, 0]; this.mat = 0; this.r = 0; }
  _largo(k, n) { const a = new this[k].constructor(n); a.set(this[k]); this[k] = a; }
  // un vertice: posizione, quanto cielo vede (0..1); il perno, il materiale e il caso sono quelli della pietra in corso
  v(x, y, z, ao = 1, e = 0) {
    if (3 * this.n + 3 > this.P.length) { const k = Math.ceil(this.P.length / 3 * 1.6); this._largo('P', k * 3); this._largo('N', k * 4); this._largo('A', k * 4); this._largo('Q', k * 4); }
    const n = this.n++, a = 4 * n; this.P[3 * n] = x; this.P[3 * n + 1] = y; this.P[3 * n + 2] = z; this.A[a] = 255 * clamp(ao, 0, 1); this.A[a + 1] = this.r * 255; this.A[a + 2] = this.mat; this.A[a + 3] = e * 255;
    this.Q[a] = this.p[0] * 200; this.Q[a + 1] = this.p[1] * 200; this.Q[a + 2] = this.p[2] * 200; return n;
  }
  t(a, b, c) { if (this.m + 3 > this.I.length) this._largo('I', Math.ceil(this.I.length * 1.6)); this.I[this.m++] = a; this.I[this.m++] = b; this.I[this.m++] = c; }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
  pietra(x, y, z, mat, r) { this.p = [x, y, z]; this.mat = mat; this.r = r; }
  // le normali dei vertici da n0 in poi, dai triangoli da m0 in poi
  norm(n0, m0) {
    const P = this.P, I = this.I, k = this.n - n0; if (!this.T || this.T.length < k * 3) this.T = new Float32Array(k * 6); const T = this.T; T.fill(0, 0, k * 3);
    for (let i = m0; i < this.m; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const j of [a, b, c]) { const o = j - n0 * 3; T[o] += x; T[o + 1] += y; T[o + 2] += z; }
    }
    for (let i = 0; i < k; i++) { const x = T[3 * i], y = T[3 * i + 1], z = T[3 * i + 2], l = 127 / (Math.hypot(x, y, z) || 1), o = 4 * (n0 + i); this.N[o] = x * l; this.N[o + 1] = y * l; this.N[o + 2] = z * l; }
  }
  // le liste finite: viste sulla memoria della cava (niente copie: sono milioni di numeri); con `copia`, liste piccole tutte loro
  fine(copia = false) { const f = copia ? 'slice' : 'subarray', q = this; return { P: q.P[f](0, 3 * q.n), N: q.N[f](0, 4 * q.n), A: q.A[f](0, 4 * q.n), Q: q.Q[f](0, 4 * q.n), I: q.I[f](0, q.m), n: q.n, m: q.m }; }
}

// rumore di valore in tre dimensioni, −1..1
const hh = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
export function rum(x, y, z = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), c = h * h * (3 - 2 * h), l = (p, q, t) => p + (q - p) * t;
  return l(l(l(hh(i, j, k), hh(i + 1, j, k), a), l(hh(i, j + 1, k), hh(i + 1, j + 1, k), a), b), l(l(hh(i, j, k + 1), hh(i + 1, j, k + 1), a), l(hh(i, j + 1, k + 1), hh(i + 1, j + 1, k + 1), a), b), c);
}

// ------------------------------------------------------------------------------------- un percorso in pianta, con gli angoli arrotondati (punti [x, y, raggio]). Il fuori è a destra di chi cammina
export class Via {
  constructor(P, r = 0.6, chiusa = false) {
    const Q = [], n = P.length, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (let i = 0; i < n; i++) {
      if (!chiusa && (!i || i === n - 1)) { Q.push([P[i][0], P[i][1]]); continue; }
      const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], la = d(a, b), lc = d(b, c), q = Math.min(b[2] ?? r, la * 0.46, lc * 0.46), p = [b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q], s = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q];
      for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t; Q.push([u * u * p[0] + 2 * u * t * b[0] + t * t * s[0], u * u * p[1] + 2 * u * t * b[1] + t * t * s[1]]); }
    }
    if (chiusa) Q.push([...Q[0]]); this.Q = Q; this.chiusa = chiusa; this.S = [0]; for (let i = 1; i < Q.length; i++) this.S.push(this.S[i - 1] + d(Q[i], Q[i - 1])); this.L = this.S[Q.length - 1];
    const N = Q.map(() => [0, 0]); for (let i = 1; i < Q.length; i++) { const l = this.S[i] - this.S[i - 1] || 1, x = (Q[i][1] - Q[i - 1][1]) / l, y = -(Q[i][0] - Q[i - 1][0]) / l; for (const j of [i - 1, i]) { N[j][0] += x; N[j][1] += y; } }
    if (chiusa) { const a = N[0], b = N[N.length - 1]; a[0] = b[0] = a[0] + b[0]; a[1] = b[1] = a[1] + b[1]; } this.N = N.map(([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }); this.o = [0, 0, 0, 0]; this._i = 1;
  }
  // punto e normale (verso fuori) alla distanza s dall'inizio
  a(s) {
    const S = this.S, o = this.o; let u = s; if (this.chiusa) u = ((s % this.L) + this.L) % this.L; else u = clamp(s, 0, this.L); let i = this._i; if (u < S[i - 1] || u > S[i]) { let a = 1, b = S.length - 1; while (a < b) { const m = (a + b) >> 1; if (S[m] < u) a = m + 1; else b = m; } i = this._i = a; }
    const t = this._t = (u - S[i - 1]) / (S[i] - S[i - 1] || 1), p = this.Q[i - 1], q = this.Q[i], m = this.N[i - 1], n = this.N[i]; o[0] = p[0] + (q[0] - p[0]) * t; o[1] = p[1] + (q[1] - p[1]) * t; o[2] = m[0] + (n[0] - m[0]) * t; o[3] = m[1] + (n[1] - m[1]) * t;
    if (!this.chiusa && s !== u) { o[0] -= o[3] * (s - u); o[1] += o[2] * (s - u); } return o;        // oltre le estremità si va dritti
  }
}
// la stessa pianta, più stretta di d metri: serve ai muri che rientrano salendo, così gli angoli restano netti fino in cima
export function stretta(P, d, r = 0.6, chiusa = false) {
  const n = P.length, N = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
  return new Via(P.map((p, i) => { const a = !chiusa && !i ? N[0] : N[(i + n - 1) % n], b = !chiusa && i === n - 1 ? N[n - 2] : N[i], k = d / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k, ...(p[2] === undefined ? [] : [p[2]])]; }), r, chiusa);
}
export const quadro = (x0, y0, x1, y1) => [[x1, y0], [x1, y1], [x0, y1], [x0, y0]];
export const rettangolo = (x0, y0, x1, y1, r = 0.5) => new Via([[x1, y0], [x1, y1], [x0, y1], [x0, y0]], r, true);

// ------------------------------------------------------------------------------------- la pelle di pietre
// f(u, v, o): scrive in o posizione e normale (6 numeri); L larghezza, H(u) altezza; pietra(v, u) quanto è alta una pietra in quel punto
export function* pelle(C, { f, L, H, giro = false, pietra, mat = 0, seme = 1, sporge = 1, fuga = 0.012, largo = 1, dett = 1, ao = null, salta = null, sfuma = 0.3, giu = 0.12, tondo = 1, malta = 0 }) {
  const R = mulberry32(seme), X = [], Y = [], W = [], S = []; let hm = 0; for (let i = 0; i <= 160; i++) hm = Math.max(hm, H(i / 160 * L));
  for (let v = 0; v < hm;) {
    const h = pietra(v, 0) * (0.84 + 0.32 * R());
    for (let u = -R() * h; u < L;) {
      const p = pietra(v, u), w = p * (0.72 + 1.15 * R() * R() + 0.25 * R()) * largo, x = u + w / 2, y = v + h / 2 + (R() - 0.5) * 0.42 * h, z = R(); u += w;
      if (x < 0 || x > L || y - 0.3 * h > H(x)) continue; X.push(x); Y.push(y); S.push(p); W.push((0.5 * Math.sqrt(p * w) * (z < 0.13 ? 1.5 : z > 0.78 ? 0.6 : 0.85 + 0.32 * R())) ** 2);
    }
    v += h * 0.9;
  }
  const n = X.length, ord = Array.from({ length: n }, (_, i) => i).sort((a, b) => X[a] - X[b]), x0 = ord.map((i) => X[i]); let A = new Float64Array(80), B = new Float64Array(80), nA = 0;
  const taglia = (a, b, c) => { let m = 0; for (let i = 0; i < nA; i += 2) { const j = (i + 2) % nA, d = a * A[i] + b * A[i + 1] - c, e = a * A[j] + b * A[j + 1] - c; if (d <= 0) { B[m++] = A[i]; B[m++] = A[i + 1]; } if (d < 0 !== e < 0 && d !== e) { const t = d / (d - e); if (m < 76) { B[m++] = A[i] + (A[j] - A[i]) * t; B[m++] = A[i + 1] + (A[j + 1] - A[i + 1]) * t; } } } const q = A; A = B; B = q; nA = m; };
  const primo = (x) => { let a = 0, b = n; while (a < b) { const m = (a + b) >> 1; if (x0[m] < x) a = m + 1; else b = m; } return a; };
  // il posto di una pietra: si parte da un quadrato e si taglia a metà strada (pesata) con ogni vicina
  const cella = (i) => {
    const x = X[i], y = Y[i], s = S[i], g = 1.9 * s, h = H(clamp(x, 0, L)), dh = (H(Math.min(L, x + 0.4)) - H(Math.max(0, x - 0.4))) / 0.8; nA = 8; A[0] = A[6] = x - g; A[2] = A[4] = x + g; A[1] = A[3] = y - g; A[5] = A[7] = y + g;
    taglia(0, -1, giu); taglia(-dh, 1, h - dh * x + (hh(i, seme, 3) * 0.5 + 0.2) * sfuma * s); if (!giro) { taglia(-1, 0, 0.05 * s); taglia(1, 0, L + 0.05 * s); }
    const r = 2.6 * s, vis = (j, k) => { const xx = X[j] + k, dx = xx - x, dy = Y[j] - y; if ((j === i && !k) || Math.abs(dy) > r) return; const d2 = dx * dx + dy * dy; if (d2 < r * r && nA) taglia(dx, dy, (d2 + W[i] - W[j]) / 2 + dx * x + dy * y); };
    for (let k = primo(x - r); k < n && x0[k] < x + r; k++) vis(ord[k], 0); if (giro) { if (x < r) for (let k = primo(x - r + L); k < n; k++) vis(ord[k], -L); if (x > L - r) for (let k = 0; k < n && x0[k] < x + r - L; k++) vis(ord[k], L); }
  };
  const centro = () => { let a = 0, cx = 0, cy = 0; for (let i = 0; i < nA; i += 2) { const j = (i + 2) % nA, k = A[i] * A[j + 1] - A[j] * A[i + 1]; a += k; cx += (A[i] + A[j]) * k; cy += (A[i + 1] + A[j + 1]) * k; } return a > 1e-9 ? [a / 2, cx / (3 * a), cy / (3 * a)] : null; };
  for (let g = 0; g < 1; g++) { const M = new Float64Array(2 * n); for (let i = 0; i < n; i++) { cella(i); const c = nA ? centro() : null; M[2 * i] = c ? lerp(X[i], c[1], 0.75) : X[i]; M[2 * i + 1] = c ? lerp(Y[i], c[2], 0.75) : Y[i]; if (i % 300 === 299) yield; } for (let i = 0; i < n; i++) { X[i] = M[2 * i]; Y[i] = M[2 * i + 1]; } ord.sort((a, b) => X[a] - X[b]); for (let i = 0; i < n; i++) x0[i] = X[ord[i]]; }
  const o = new Float64Array(6), rr = new Float64Array(24), r2 = new Float64Array(24), T = new Float64Array(12), PR = [[0.88, -0.5, 0.05], [1, -0.1, 0.3], [0.94, 0.15, 0.85], [0.6, 0.27, 1]];
  for (let i = 0; i < n; i++) {
    cella(i); const c = nA > 5 ? centro() : null; if (!c || c[0] < 0.012 * S[i] * S[i]) continue; const [ar, cx, cy] = c, sz = Math.sqrt(ar); f(cx, cy, o); if (salta && salta(o[0], o[1], o[2], sz)) continue;
    const K = Math.round((sz > 0.46 ? 14 : sz > 0.2 ? 10 : 8) * dett), th = R() * TAU; let ri = 1e9;
    for (let k = 0; k < K; k++) { const a = th + k / K * TAU, x = Math.cos(a), y = Math.sin(a); let r = 1e9; for (let e = 0; e < nA; e += 2) { const q = (e + 2) % nA, nx = A[q + 1] - A[e + 1], ny = A[e] - A[q], d = nx * x + ny * y; if (d > 1e-9) r = Math.min(r, (nx * (A[e] - cx) + ny * (A[e + 1] - cy)) / d); } rr[k] = r; ri = Math.min(ri, r); }
    for (let k = 0; k < K; k++) rr[k] = Math.min(rr[k], ri * 2.6); for (let k = 0; k < K; k++) r2[k] = Math.min(rr[k], 0.2 * rr[(k + 1) % K] + 0.2 * rr[(k + K - 1) % K] + 0.6 * rr[k]); rr.set(r2);
    // ogni masso: una faccia inclinata a caso e tre tagli che gli tolgono la rotondità
    const gonfio = sporge * (0.7 + 0.65 * R()), tx = (R() - 0.5) * 0.42, ty = (R() - 0.62) * 0.4, fuori = (R() - 0.45) * 0.2 * sz * sporge, z = ao ? ao(cx, cy) : 1, n0 = C.n, m0 = C.m; C.pietra(o[0] + o[3] * 0.1, o[1], o[2] + o[5] * 0.1, mat, R());
    for (let q = 0; q < 3; q++) { const a = th + (q + 0.7 * R()) * TAU / 3, p = 0.35 + 0.75 * R(); T[4 * q] = Math.cos(a) * p; T[4 * q + 1] = Math.sin(a) * p; T[4 * q + 2] = (0.2 + 0.24 * R()) * sz * tondo; }
    const giri = dett < 0.75 && sz < 0.4 ? [PR[0], PR[1], PR[3]] : PR, quota = (x, y, d) => { let e = d * gonfio * sz * tondo; for (let q = 0; q < 12; q += 4) e = Math.min(e, T[q + 2] * gonfio - T[q] * x - T[q + 1] * y); return e; };
    for (const [s, d, b] of giri) for (let k = 0; k < K; k++) {
      const a = th + k / K * TAU, q = Math.max(0.01, rr[k] - fuga) * s * (1 + 0.12 * (R() - 0.5)), x = Math.cos(a) * q, y = Math.sin(a) * q; f(cx + x, cy + y, o); const e = d > 0 ? quota(x, y, d) + (tx * x + ty * y) + (R() - 0.5) * 0.09 * sz * gonfio + fuori : d * sz * (s > 0.99 ? Math.min(1, gonfio) : 1) + (s > 0.99 ? fuori : 0);
      C.v(o[0] + o[3] * e, o[1] + o[4] * e, o[2] + o[5] * e, (b + (1 - b) * malta) * z, sz * 0.7);
    }
    f(cx, cy, o); const e = quota(0, 0, 0.3) + fuori, u = C.v(o[0] + o[3] * e, o[1] + o[4] * e, o[2] + o[5] * e, z, sz * 0.7), G = giri.length;
    for (let g = 0; g < G - 1; g++) for (let k = 0; k < K; k++) { const l = (k + 1) % K; C.q(n0 + g * K + k, n0 + g * K + l, n0 + (g + 1) * K + l, n0 + (g + 1) * K + k); } for (let k = 0; k < K; k++) C.t(n0 + (G - 1) * K + k, n0 + (G - 1) * K + (k + 1) % K, u);
    C.norm(n0, m0); if (i % 120 === 119) yield;
  }
}

// un muro lungo una via: y0 e y1 (altezza ai piedi e in cima, funzioni della distanza), scarpa = quanto rientra per ogni metro
export function* muro(C, { via, cima = null, alto = 1, y0 = () => 0, y1, scarpa = 0.12, fondo = MAT.terra, ...o }) {
  const k = 1 / Math.hypot(1, scarpa), f = (u, v, r) => { const p = via.a(u); if (cima) { const a = cima.Q[via._i - 1], b = cima.Q[via._i], t = via._t, z = v / alto; r[0] = p[0] + (a[0] + (b[0] - a[0]) * t - p[0]) * z; r[1] = y0(u) + v; r[2] = -(p[1] + (a[1] + (b[1] - a[1]) * t - p[1]) * z); r[3] = p[2] * k; r[4] = scarpa * k; r[5] = -p[3] * k; return; } r[0] = p[0] - p[2] * v * scarpa; r[1] = y0(u) + v; r[2] = -(p[1] - p[3] * v * scarpa); r[3] = p[2] * k; r[4] = scarpa * k; r[5] = -p[3] * k; };
  if (fondo !== null) lenzuolo(C, { f, L: via.L, H: (u) => y1(u) - y0(u) - 0.06, nu: Math.ceil(via.L / 0.7), nv: 4, mat: fondo, dentro: 0.2 * o.pietra(0, 0) + 0.05, ao: () => 0.16 });       // dietro alle pietre, la terra: chiude le fessure
  yield* pelle(C, { f, L: via.L, H: (u) => y1(u) - y0(u), giro: via.chiusa, ...o });
}
// un foglio liscio che segue la stessa mappa (dietro ai muri, intonaci, facce tagliate)
export function lenzuolo(C, { f, L, H, nu, nv, mat, dentro = 0, ao = () => 1, amp = 0, seme = 1, passo = 1.3 }) {
  const n0 = C.n, m0 = C.m, o = new Float64Array(6); C.pietra(0, 0, 0, mat, 0.5);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * L, h = H(u), v = j / nv * h; f(u, v, o); const e = amp ? amp * rum(o[0] * passo, o[1] * passo + seme, o[2] * passo) - dentro : -dentro; C.p = [o[0], o[1], o[2]]; C.v(o[0] + o[3] * e, o[1] + o[4] * e, o[2] + o[5] * e, ao(u, v, h)); }
  const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) C.q(n0 + j * w + i, n0 + j * w + i + 1, n0 + (j + 1) * w + i + 1, n0 + (j + 1) * w + i); C.norm(n0, m0);
}
// un ripiano fra due contorni (quello interno può mancare): nu spicchi attorno al centro c
export function ripiano(C, { fuori, dentro = null, ro = 0, ri = 0, c, y, yi = null, nu = 220, nv = 6, mat = MAT.terra, amp = 0.05, ao = null, giu = 0, da = 0, a = TAU, orlo = null }) {
  const raggio = (via, rientra, an) => { const x = Math.cos(an), z = Math.sin(an); let m = 0; const Q = via.Q; for (let i = 1; i < Q.length + (via.chiusa ? 0 : 1); i++) { const p = Q[i - 1], q = Q[i % Q.length], ax = p[0] - c[0], ay = p[1] - c[1], dx = q[0] - p[0], dy = q[1] - p[1], D = x * dy - z * dx; if (Math.abs(D) < 1e-9) continue; const t = (ax * dy - ay * dx) / D, s = (ax * z - ay * x) / D; if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) m = Math.max(m, t); } return Math.max(0, m - rientra); };
  const n0 = C.n, m0 = C.m, w = nu + 1; C.pietra(0, 0, 0, mat, 0.5);
  for (let i = 0; i <= nu; i++) {
    const an = da + (a - da) * i / nu, A = raggio(fuori, ro, an), B = dentro ? raggio(dentro, ri, an) : 0, ho = orlo ? orlo(c[0] + Math.cos(an) * A, c[1] + Math.sin(an) * A) : 0;
    for (let j = 0; j <= nv; j++) { const t = j / nv, k = dentro ? t * t * (3 - 2 * t) * 0.5 + t * 0.5 : 1 - (1 - t) ** 1.7, r = lerp(A, B, k), x = c[0] + Math.cos(an) * r, yy = c[1] + Math.sin(an) * r, h = (orlo ? lerp(ho, y, smoothstep(0, 0.8, t)) : yi === null ? y : lerp(y, yi, t)) + amp * rum(x * 0.9, yy * 0.9, 7) + 0.4 * amp * rum(x * 3.1, yy * 3.1, 3) - (j ? 0 : giu); C.p = [x, h, -yy]; C.v(x, h, -yy, ao ? ao(x, yy, t) : 1); }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = n0 + i * (nv + 1) + j; C.q(p, p + nv + 1, p + nv + 2, p + 1); } C.norm(n0, m0); void w;
}
// un masso da solo: p = quanto è squadrato (2 tondo, 8 scatola), giri = [attorno alla verticale, rollio, beccheggio], tagli = quante facce rotte gli portano via gli spigoli (una pietra sbozzata a mano)
export function masso(C, [x, y, z], [a, b, c], { p = 3.4, giri = [0, 0, 0], N = 3, amp = 0.05, mat = 0, r = 0.5, seme = 1, ao = 1, piedi = 0.55, e = null, tagli = 0 } = {}) {
  const [s1, c1] = [Math.sin(giri[0]), Math.cos(giri[0])], [s2, c2] = [Math.sin(giri[1]), Math.cos(giri[1])], [s3, c3] = [Math.sin(giri[2]), Math.cos(giri[2])], n0 = C.n, m0 = C.m, m = Math.cbrt(a * b * c), id = new Map(); C.pietra(x, y, z, mat, r);
  const F = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]], T = [], G = tagli ? mulberry32((seme * 7919 | 0) + 17) : null;
  for (let i = 0; i < tagli; i++) { const s = [G() < 0.5 ? -1 : 1, G() < 0.3 ? -1 : 1, G() < 0.3 ? -1 : 1], z = Math.floor(G() * 4), n = [0, 1, 2].map((k) => (k === z ? 0.08 : 0.35 + 0.65 * G()) * s[k]), l = Math.hypot(...n), [nx, ny, nz] = n.map((q) => q / l); T.push([nx, ny, nz, (Math.abs(nx) * a + Math.abs(ny) * b + Math.abs(nz) * c) * (z < 3 ? 0.76 + 0.17 * G() : 0.6 + 0.2 * G())]); }
  const posto = (i) => (!tagli || N < 4 ? Math.tan((2 * i / N - 1) * 0.7854) : i === 0 ? -1 : i === N ? 1 : 0.84 * (2 * (i - 1) / (N - 2) - 1));            // le pietre sbozzate hanno facce piane e lo spigolo stretto
  const pt = (fa, i, j) => {
    const [ux, vx, wx, g] = F[fa], d = [0, 0, 0]; d[ux] = posto(i); d[vx] = posto(j); d[wx] = g; const key = d.map((q) => Math.round(q * 1e4)).join(); let k = id.get(key); if (k !== undefined) return k;
    const l = Math.hypot(...d), D = d.map((q) => q / l), q = (Math.abs(D[0]) ** p + Math.abs(D[1]) ** p + Math.abs(D[2]) ** p) ** (-1 / p), w = 1 + amp * 1.6 * rum(D[0] * 1.7 + seme * 7.3, D[1] * 1.7 + seme, D[2] * 1.7) + amp * rum(D[0] * 4.1, D[1] * 4.1 + seme * 3.7, D[2] * 4.1 + seme); let X = D[0] * q * a * w, Y = D[1] * q * b * w, Z = D[2] * q * c * w; for (const [nx, ny, nz, d] of T) { const o = X * nx + Y * ny + Z * nz - d; if (o > 0) { X -= nx * o; Y -= ny * o; Z -= nz * o; } }
    [X, Y] = [X * c2 - Y * s2, X * s2 + Y * c2]; [Y, Z] = [Y * c3 - Z * s3, Y * s3 + Z * c3]; [X, Z] = [X * c1 + Z * s1, -X * s1 + Z * c1]; k = C.v(x + X, y + Y, z + Z, ao * lerp(piedi, 1, smoothstep(-b, 0.2 * b, Y)), e ?? m * 0.8); id.set(key, k); return k;
  };
  for (let fa = 0; fa < 6; fa++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = [pt(fa, i, j), pt(fa, i + 1, j), pt(fa, i + 1, j + 1), pt(fa, i, j + 1)]; if (F[fa][3] > 0) C.q(...q); else C.q(q[0], q[3], q[2], q[1]); } C.norm(n0, m0);
}
// un tronco o una pertica fra due punti
export function tronco(C, p, q, r, { r1 = r, K = 7, mat = MAT.legno, caso = 0.5, seme = 1, storto = 0.03, ao = 1, tappi = true } = {}) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), t = d.map((x) => x / l), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = [a[1] * t[2] - a[2] * t[1], a[2] * t[0] - a[0] * t[2], a[0] * t[1] - a[1] * t[0]], k = 1 / Math.hypot(...u), U = u.map((x) => x * k), V = [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]], n0 = C.n, m0 = C.m, M = Math.max(1, Math.min(6, Math.round(l / 1.2))); C.pietra((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, mat, caso);
  for (let j = 0; j <= M; j++) { const s = j / M, w = lerp(r, r1, s), ox = storto * l * 0.3 * rum(s * 2.3, seme * 3.1) * Math.sin(s * Math.PI), oy = storto * l * 0.3 * rum(s * 2.3, seme * 3.1 + 40) * Math.sin(s * Math.PI); for (let i = 0; i < K; i++) { const an = i / K * TAU, x = Math.cos(an) * w * (1 + 0.1 * hh(i, j, seme)) + ox, y = Math.sin(an) * w * (1 + 0.1 * hh(i, j, seme + 9)) + oy; C.v(p[0] + d[0] * s + U[0] * x + V[0] * y, p[1] + d[1] * s + U[1] * x + V[1] * y, p[2] + d[2] * s + U[2] * x + V[2] * y, ao, s); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < K; i++) { const g = (i + 1) % K; C.q(n0 + j * K + i, n0 + j * K + g, n0 + (j + 1) * K + g, n0 + (j + 1) * K + i); } C.norm(n0, m0);
  if (tappi) for (const [j, s] of [[0, -1], [M, 1]]) { const n1 = C.n, m1 = C.m, c = s < 0 ? p : q; for (let i = 0; i < K; i++) { const o = 3 * (n0 + j * K + i); C.v(C.P[o], C.P[o + 1], C.P[o + 2], ao, 0.5); } const z = C.v(c[0], c[1], c[2], ao, 0.5); for (let i = 0; i < K; i++) if (s > 0) C.t(n1 + i, n1 + (i + 1) % K, z); else C.t(n1 + (i + 1) % K, n1 + i, z); C.norm(n1, m1); }
}
// una falda di paglia: file di mannelli che si coprono, ognuna spessa in basso; il bordo inferiore è irregolare e sfrangiato
export function paglia(C, { f, L, H, file = 7, spesso = 0.11, seme = 1, passo = 0.16, ao = 0.95 }) {
  const o = new Float64Array(6), nu = Math.ceil(L / passo), PV = [[0, -0.6, 0.35], [0.004, 0.15, 0.55], [0.03, 0.8, 0.85], [0.12, 1, 1], [0.45, 0.72, 1], [1.12, 0.1, 0.8]];       // [quanto su nella fila, quanto spesso, luce]
  for (let r = 0; r < file; r++) {
    const v0 = r / file * H, dv = H / file, n0 = C.n, m0 = C.m; C.pietra(0, 0, 0, 6, hh(r, seme, 5) * 0.5 + 0.5);
    for (let i = 0; i <= nu; i++) { const u = i / nu * L, fr = 0.055 * rum(u * 2.3, r * 7 + seme) + 0.04 * rum(u * 9, r * 7 + seme, 3) - (r ? 0 : 0.05), g = 1 + 0.35 * rum(u * 1.6, r * 3 + seme, 9) + 0.3 * rum(u * 7, r + seme, 2); for (const [k, s, l] of PV) { const v = v0 + k * dv + fr * (1 - k), e = s * spesso * (s > 0 ? g : 1); f(u, v, o); C.p = [o[0], o[1], o[2]]; C.v(o[0] + o[3] * e, o[1] + o[4] * e, o[2] + o[5] * e, l * ao, 0.3); } }
    const w = PV.length; for (let i = 0; i < nu; i++) for (let j = 0; j < w - 1; j++) { const p = n0 + i * w + j; C.q(p, p + w, p + w + 1, p + 1); } C.norm(n0, m0);
    // i fili che sporgono dal bordo
    const m1 = C.m, n1 = C.n, nf = Math.ceil(L / 0.055); for (let i = 0; i < nf; i++) { const u = (i + 0.5 + 0.8 * hh(i, r, seme) * 0.5) / nf * L, l = 0.05 + 0.10 * (hh(i, r, seme + 3) * 0.5 + 0.5), h = 0.45 + 0.5 * (hh(i, r, seme + 8) * 0.5 + 0.5), fr = 0.055 * rum(u * 2.3, r * 7 + seme) - (r ? 0 : 0.05), q = [[u - 0.016, v0 + fr + 0.05, h], [u + 0.016, v0 + fr + 0.05, h], [u + 0.03 * hh(i, r, seme + 6), v0 + fr - l, h * 0.75]]; for (const [a, v, e] of q) { f(a, v, o); C.p = [o[0], o[1], o[2]]; C.v(o[0] + o[3] * e * spesso, o[1] + o[4] * e * spesso, o[2] + o[5] * e * spesso, 0.85, 0.9); } C.t(n1 + 3 * i, n1 + 3 * i + 2, n1 + 3 * i + 1); C.t(n1 + 3 * i, n1 + 3 * i + 1, n1 + 3 * i + 2); }
    for (let i = n1; i < C.n; i++) { f(0, v0, o); C.N[4 * i] = o[3] * 127; C.N[4 * i + 1] = o[4] * 127; C.N[4 * i + 2] = o[5] * 127; } void m1;
  }
}
