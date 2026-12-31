// Il fuoco dell'incendio: aria calda che sale, calcolata davvero. Su una griglia di caselle larghe quattro pixel ogni casella ha un calore e una velocità; il calore spinge in su, l'aria deve pur passare da qualche parte e si avvolge, e salendo si raffredda: le lingue vengono da sole.
// Si calcola una volta sola, tutto di fila, prima di disegnare, e si tiene un fotogramma dopo l'altro: così ogni secondo ha sempre lo stesso fuoco, qualunque pezzo si giri e in qualunque ordine.
const caso = (i, j, s) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, l = (a, b, t) => a + (b - a) * t, s5 = (t) => t * t * t * (t * (6 * t - 15) + 10);
export const rumore = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = s5(x - i), v = s5(y - j); return l(l(caso(i, j, s), caso(i + 1, j, s), u), l(caso(i, j + 1, s), caso(i + 1, j + 1, s), u), v); };
// L × A: caselle; quanti: fotogrammi da tenere; prima: fotogrammi di riscaldamento; brucia(x, f): quanto brucia la terra nella casella x al fotogramma f (0…1); forza(f): quanto spinge il calore; freddo(f): quanto in fretta si spegne; tira(f): la corrente che un fuoco grande si fa attorno: { v: quanto sale (caselle al fotogramma), x: dove, w: quanto è larga (0 = dappertutto uguale), h: dopo quante caselle è piena, m: quanto è mossa, s: quanto stringe verso il centro }
export function fuoco({ L, A, quanti, prima = 40, passi = 2, seme = 1, brucia, forza, freddo, alto = () => 4, tira }) {
  const N = L * A, dt = 1 / passi, F = () => new Float32Array(N); let u = F(), v = F(), T = F(), u2 = F(), v2 = F(), T2 = F(); const T3 = F(), p = F(), dv = F(), om = F(), fuori = new Uint8Array(N * quanti), giu = (x) => { if (x < 0) x += L; return x >= L ? x - L : x; };
  // una corrente mossa, che si ripete ogni 128 caselle: la si fa scorrere in su insieme all'aria
  const Z = 128, su = new Float32Array(Z * Z), sv = new Float32Array(Z * Z), psi = (x, y) => { let s = 0; for (const [n, a, q] of [[3, 1, 3], [6, 0.6, 4], [13, 0.26, 5]]) { const X = ((x % Z + Z) % Z) / Z * n, Y = ((y % Z + Z) % Z) / Z * n, i = Math.floor(X), j = Math.floor(Y), U = s5(X - i), V = s5(Y - j), c = (a, b) => caso(a % n, b % n, seme * 31 + q); s += a * l(l(c(i, j), c(i + 1, j), U), l(c(i, j + 1), c(i + 1, j + 1), U), V); } return s * 15; };
  for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) { su[j * Z + i] = 0.5 * (psi(i, j + 1) - psi(i, j - 1)); sv[j * Z + i] = -0.5 * (psi(i + 1, j) - psi(i - 1, j)); }
  const U = F(), V = F(), erf = (x) => Math.tanh(1.2 * x);
  // il valore di un campo in un punto qualunque (ai lati il mondo si richiude)
  const leggi = (f, x, y) => { if (y < 0) y = 0; else if (y > A - 1.001) y = A - 1.001; if (x < 0) x += L; if (x >= L) x -= L; const i = x | 0, j = y | 0, a = x - i, b = y - j, i1 = i + 1 === L ? 0 : i + 1, o = j * L; return (f[o + i] * (1 - a) + f[o + i1] * a) * (1 - b) + (f[o + L + i] * (1 - a) + f[o + L + i1] * a) * b; };
  for (let f = -prima; f < quanti; f++) {
    const B = forza(f), C = freddo(f), h0 = alto(f);
    for (let k = 0; k < passi; k++) {
      const tt = f + k * dt, w = tira(tt), sale = Math.floor(tt * w.v * 0.8) & (Z - 1);
      for (let j = 0, o = 0; j < A; j++) { const a = Math.min(1, j / w.h), s = 0.3 + 0.7 * a * (2 - a), ds = 6 * a * (1 - a) / w.h, m = w.m * Math.min(1, j / 10), r = ((j - sale) & (Z - 1)) * Z; for (let i = 0; i < L; i++, o++) { let gx = 1, gu = 0; if (w.w) { const x = (i - w.x) / w.w; gx = Math.exp(-x * x); gu = -w.v * ds * (w.s ?? 0.2) * w.w * erf(x); } const q = r + (i & (Z - 1)); U[o] = (u[o] + gu + m * su[q]) * dt; V[o] = (v[o] + w.v * s * gx + m * sv[q]) * dt; } }
      // il calore si sposta con l'aria: due letture, avanti e indietro, perché i bordi delle lingue restino netti
      for (let j = 0, o = 0; j < A; j++) for (let i = 0; i < L; i++, o++) T3[o] = leggi(T, i - U[o], j - V[o]);
      for (let j = 0, o = 0; j < A; j++) for (let i = 0; i < L; i++, o++) { const x = i - U[o], y = j - V[o]; let c = T3[o] + 0.5 * (T[o] - leggi(T3, i + U[o], j + V[o])); const yy = y < 0 ? 0 : y > A - 2 ? A - 2 : y, xx = giu(x), a = xx | 0, a1 = a + 1 === L ? 0 : a + 1, b = (yy | 0) * L, q0 = T[b + a], q1 = T[b + a1], q2 = T[b + L + a], q3 = T[b + L + a1], mi = Math.min(q0, q1, q2, q3), ma = Math.max(q0, q1, q2, q3); T2[o] = c < mi ? mi : c > ma ? ma : c; u2[o] = leggi(u, x, y); v2[o] = leggi(v, x, y); }
      [T, T2] = [T2, T]; [u, u2] = [u2, u]; [v, v2] = [v2, v];
      // la terra brucia, a lingue: dove e quanto cambia piano
      for (let i = 0; i < L; i++) { const b = brucia(i, tt); if (b <= 0.002) continue; const r = 0.62 * rumore(i / 9, tt / 17, seme) + 0.38 * rumore(i / 4.2 + 50, tt / 9, seme + 7), s = Math.min(1, b * (0.35 + 1.25 * r)); for (let j = 0; j < h0 + 3; j++) { const q = s * Math.min(1, Math.max(0, h0 + 1.5 - j)), o = j * L + i; if (q > T[o]) T[o] += (q - T[o]) * 0.5; } }
      // si raffredda, e il calore spinge
      for (let o = 0; o < N; o++) { const c = T[o]; if (c > 0) { const n = c - dt * C * (0.35 + 1.3 * c * c); T[o] = n > 0 ? n : 0; v[o] += dt * B * n; } u[o] *= 0.992; v[o] *= 0.992; }
      // i piccoli vortici, che la griglia spegnerebbe, si tengono vivi
      for (let j = 1; j < A - 1; j++) for (let i = 0; i < L; i++) { const o = j * L + i, e = i + 1 === L ? o + 1 - L : o + 1, w = i === 0 ? o - 1 + L : o - 1; om[o] = 0.5 * (v[e] - v[w] - u[o + L] + u[o - L]); }
      for (let j = 2; j < A - 2; j++) for (let i = 0; i < L; i++) { const o = j * L + i, e = i + 1 === L ? o + 1 - L : o + 1, w = i === 0 ? o - 1 + L : o - 1, gx = Math.abs(om[e]) - Math.abs(om[w]), gy = Math.abs(om[o + L]) - Math.abs(om[o - L]), m = 0.16 * dt * om[o] / (Math.sqrt(gx * gx + gy * gy) + 1e-4); u[o] += gy * m; v[o] -= gx * m; }
      for (let i = 0; i < L; i++) v[i] = 0;
      // l'aria non si comprime: quella che entra da una parte esce dall'altra
      for (let j = 0; j < A; j++) for (let i = 0; i < L; i++) { const o = j * L + i, e = i + 1 === L ? o + 1 - L : o + 1, w = i === 0 ? o - 1 + L : o - 1, su = j < A - 1 ? v[o + L] : v[o], sotto = j > 0 ? v[o - L] : -v[o]; dv[o] = 0.5 * (u[e] - u[w] + su - sotto) - (j < h0 + 4 ? 0.035 * T[o] : 0); }
      for (let g = 0; g < 16; g++) for (let c = 0; c < 2; c++) for (let j = 0; j < A - 1; j++) for (let i = (j + c) & 1; i < L; i += 2) { const o = j * L + i, e = i + 1 === L ? o + 1 - L : o + 1, w = i === 0 ? o - 1 + L : o - 1; p[o] += 1.75 * (0.25 * (p[e] + p[w] + p[o + L] + (j > 0 ? p[o - L] : p[o]) - dv[o]) - p[o]); }
      for (let j = 0; j < A - 1; j++) for (let i = 0; i < L; i++) { const o = j * L + i, e = i + 1 === L ? o + 1 - L : o + 1, w = i === 0 ? o - 1 + L : o - 1; u[o] -= 0.5 * (p[e] - p[w]); v[o] -= 0.5 * (p[o + L] - (j > 0 ? p[o - L] : p[o])); }
    }
    if (f >= 0) { const q = N * f; for (let o = 0; o < N; o++) fuori[q + o] = Math.min(255, T[o] * 255); }
  }
  return fuori;
}
