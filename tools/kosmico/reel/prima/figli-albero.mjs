// L'albero di figli.mjs: uno scheletro solo, da cui nascono l'albero di luce e la sagoma dell'albero vero.
// Cresce come crescono gli alberi: il tronco e i rami maestri sono messi a mano (il ramo di sinistra è la strada che abbiamo fatto, con i suoi tre universi), poi le punte vanno a cercare lo spazio libero della chioma. Le grossezze seguono la regola di Leonardo: la sezione di un ramo è la somma di quelle dei rami che porta.
// Misure: il tronco parte dall'origine, y è l'altezza; l'albero è alto 3.
import { clamp, lerp, liscio, vuota, scrivi, mulberry32, gauss, TAU } from './base.mjs';
export const NODI = [[-0.6, 1.235, 0.14], [-1.03, 1.5, 0.24], [-1.5, 1.86, 0.3]];      // la madre, il nostro, il figlio
export const RAGGI = [0.052, 0.046, 0.042];
const MAESTRI = [      // [da quale maestro parte, quanto avanti (0…1), i punti]
  [-1, 0, [[0, 0, 0], [0.02, 0.2, 0], [-0.012, 0.42, 0.01], [0.0, 0.62, 0], [-0.03, 0.8, 0]]],
  [0, 1, [[-0.16, 0.93, 0.04], [-0.36, 1.07, 0.1], NODI[0], [-0.82, 1.34, 0.2], NODI[1], [-1.27, 1.64, 0.28], NODI[2]]],
  [0, 1, [[0.1, 1.0, -0.04], [0.33, 1.14, -0.08], [0.6, 1.38, -0.16], [0.86, 1.52, -0.12], [1.12, 1.76, -0.16], [1.3, 1.98, -0.1]]],
  [0, 1, [[-0.08, 1.04, -0.06], [-0.13, 1.32, -0.14], [-0.3, 1.62, -0.2], [-0.34, 1.96, -0.14], [-0.52, 2.35, -0.16]]],
  [2, 0.14, [[0.2, 1.34, 0.12], [0.22, 1.66, 0.2], [0.37, 1.98, 0.16], [0.34, 2.32, 0.1], [0.44, 2.66, 0.06]]],
  [2, 0.36, [[0.62, 1.22, 0.1], [0.9, 1.27, 0.24], [1.2, 1.42, 0.3], [1.42, 1.5, 0.26]]],
  [3, 0.3, [[-0.42, 1.55, 0.02], [-0.66, 1.86, 0.1], [-0.9, 2.08, 0.06]]],
];
const passa = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], m = Math.max(1, Math.round(Math.hypot(...b.map((v, j) => c[j] - v)) / n)); for (let k = 0; k < m; k++) { const u = k / m, u2 = u * u, u3 = u2 * u; o.push(b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * u + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * u2 + (3 * v - a[j] - 3 * c[j] + d[j]) * u3))); } } o.push(P[P.length - 1]); return o; };

export function albero(seme = 11) {
  const r = mulberry32(seme), PASSO = 0.036, P = [], padre = [], figli = [], nuovo = (p, q) => { P.push(p); padre.push(q); figli.push([]); if (q >= 0) figli[q].push(P.length - 1); return P.length - 1; }, strade = [];
  for (const [da, dove, L] of MAESTRI) { const S = da < 0 ? null : strade[da], q = S ? S[Math.round(dove * (S.length - 1))] : -1, pp = passa(S ? [P[q], ...L] : L, PASSO), s = []; pp.forEach((p, i) => { if (S && !i) return; const w = da < 0 ? 0 : (strade.length === 1 ? 0.0012 : 0.0035) * Math.min(1, i / 6); s.push(nuovo(p.map((v) => v + w * gauss(r)), s.length ? s[s.length - 1] : q)); }); strade.push(s); }
  // la chioma: lo spazio che le punte vanno a cercare, a gobbe come quella di una quercia o di un leccio
  const GOBBE = [[-1.1, 1.75, 0.2, 0.55, 0.5], [-0.62, 2.22, 0, 0.62, 0.58], [-0.05, 2.5, 0, 0.62, 0.53], [0.55, 2.32, 0, 0.62, 0.58], [1.05, 1.85, 0, 0.56, 0.52], [1.28, 1.5, 0.2, 0.36, 0.34], [0, 1.95, 0, 0.9, 0.6], [-0.75, 1.52, 0.2, 0.5, 0.32]], A = []; while (A.length < 3300) { const g = GOBBE[Math.floor(r() * GOBBE.length)], y = 2 * r() - 1, q = TAU * r(), s = Math.sqrt(1 - y * y), d = Math.cbrt(0.12 + 0.88 * r()), p = [g[0] + g[3] * d * s * Math.cos(q), g[1] + g[4] * d * y, g[2] + 0.62 * g[3] * d * s * Math.sin(q)]; if (p[1] > 1.2 + 0.1 * Math.sin(p[0] * 4)) A.push(p); }
  const vic = new Int32Array(A.length).fill(-1), dis = new Float32Array(A.length).fill(1e9), vivo = new Uint8Array(A.length).fill(1), prova = (n) => { const p = P[n]; for (let i = 0; i < A.length; i++) if (vivo[i]) { const a = A[i], d = (a[0] - p[0]) ** 2 + (a[1] - p[1]) ** 2 + (a[2] - p[2]) ** 2; if (d < dis[i]) { dis[i] = d; vic[i] = n; } } }; for (let n = strade[0].length; n < P.length; n++) prova(n);
  for (let giro = 0; giro < 90; giro++) {
    const V = new Map(); for (let i = 0; i < A.length; i++) if (vivo[i]) { if (dis[i] < 0.058 ** 2) { vivo[i] = 0; continue; } if (dis[i] > 0.6 ** 2) continue; const n = vic[i], a = A[i], d = Math.sqrt(dis[i]), v = V.get(n) || [0, 0, 0, 0]; for (let j = 0; j < 3; j++) v[j] += (a[j] - P[n][j]) / d; v[3]++; V.set(n, v); } if (!V.size) break;
    const da = P.length; for (const [n, v] of V) { if (figli[n].length > 3) continue; const q = padre[n], p = P[n], d = q >= 0 ? p.map((x, j) => (x - P[q][j]) / PASSO) : [0, 1, 0], l = Math.hypot(v[0], v[1], v[2]) || 1, w = [0, 1, 2].map((j) => v[j] / l + 0.55 * d[j] + 0.16 * gauss(r) + (j === 1 ? 0.06 : 0)), m = Math.hypot(...w) || 1; nuovo(p.map((x, j) => x + PASSO * w[j] / m), n); } for (let n = da; n < P.length; n++) prova(n); if (P.length > 9000) break;
  }
  const N = P.length, peso = new Float64Array(N), quante = new Int32Array(N), punte = []; for (let n = N - 1; n >= 0; n--) { if (!figli[n].length) { peso[n] = 1; quante[n] = 1; punte.push(n); } if (padre[n] >= 0) { peso[padre[n]] += peso[n]; quante[padre[n]] += quante[n]; } }
  const tot = quante[0], R0 = 0.128, raggio = Float32Array.from(P, (p, n) => { const r0 = R0 * Math.sqrt(quante[n] / tot); return n < strade[0].length ? r0 * (1 + 0.05 * Math.sin(p[1] * 11) + 0.55 * Math.exp(-p[1] / 0.1) + 0.12 * Math.exp(-(((p[1] - 0.76) / 0.12) ** 2))) : Math.max(0.0028, r0 * 0.94); });
  strade.forEach((s, k) => { if (k) { const da = raggio[padre[s[0]]] * (k < 4 ? 0.8 : 0.9), n = k < 4 ? 9 : 6; for (let i = 0; i < n && i < s.length; i++) raggio[s[i]] = Math.max(raggio[s[i]], lerp(da, raggio[s[i]], liscio(-1, n, i))); } });      // dove un ramo si stacca non c'è gradino: all'inizio è largo quasi come quello da cui nasce
  // le radici: otto, che si allargano sotto terra e si dividono
  const radici = []; const scava = (p, az, giu, r0, n, f) => { const L = [...f]; for (let i = 0; i < n; i++) { az += 0.1 * gauss(r); giu = clamp(giu + 0.05 * gauss(r) - 0.006, 0.12, 0.85); p = [p[0] + 0.045 * Math.cos(az) * Math.cos(giu), p[1] - 0.045 * Math.sin(giu), p[2] + 0.045 * Math.sin(az) * Math.cos(giu)]; L.push([p, r0 * (1 - 0.6 * i / n)]); } if (r0 > 0.014) { for (const s of [-1, 1]) scava(p, az + s * (0.28 + 0.25 * r()), giu + 0.12 * gauss(r), r0 * 0.6, Math.round(n * (0.7 + 0.5 * r())), L); } else radici.push({ az: Math.atan2(p[2], p[0]), L }); };
  for (let j = 0; j < 9; j++) { const az = TAU * (j + 0.6 * (r() - 0.5)) / 9; scava([0.1 * Math.cos(az), 0.02, 0.1 * Math.sin(az)], az, 0.62 + 0.12 * gauss(r), 0.055, 4 + Math.floor(3 * r()), []); }
  return { P, padre, figli, raggio, quante, punte, tot, strade, radici, N };
}

// una linea spezzata diventa una curva: fra b e c si passa senza spigoli, tenendo conto di chi viene prima e di chi viene dopo (Catmull e Rom)
export const curva = (a, b, c, d, k) => { const q = k * k, w = q * k; return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * q + (3 * b - a - 3 * c + d) * w); };
// le fibre: una per ogni punta, dalla radice fino alla foglia, sulla pelle dei rami. Dove i rami si uniscono le fibre si uniscono, e il tronco è il fascio di tutte: M punti per fibra. Restituisce posizioni, da che parte guarda la corteccia, quante fibre passano di lì
export function fibre(T, M, seme = 5) {
  const r = mulberry32(seme), F = T.punte.length, attorno = new Float32Array(F); T.punte.map((n, f) => [Math.atan2(T.P[n][2], T.P[n][0]), f]).sort((a, b) => a[0] - b[0]).forEach(([, f], i) => { attorno[f] = TAU * i / F - Math.PI; });      // nel tronco le fibre stanno una accanto all'altra tutt'intorno, nell'ordine dei rami a cui vanno
  const P = new Float32Array(3 * F * M), Nn = new Float32Array(3 * F * M), Q = new Float32Array(F * M), alt = new Float32Array(F * M), lung = new Float32Array(F);
  T.punte.forEach((pu, f) => {
    const cat = []; for (let n = pu; n >= 0; n = T.padre[n]) cat.push(n); cat.reverse(); const c = T.P[pu], sta = 0.9 * (r() - 0.5), az0 = attorno[f], L = [];
    let rad = T.radici[0], m = 9; for (const q of T.radici) { const d = Math.abs(Math.atan2(Math.sin(q.az - az0), Math.cos(q.az - az0))) + 0.25 * r(); if (d < m) { m = d; rad = q; } }
    const fetta = TAU * r(); for (let i = rad.L.length - 1; i >= 0; i--) { const [p, ra] = rad.L[i], e = [Math.cos(fetta) * -Math.sin(rad.az), Math.sin(fetta), Math.cos(fetta) * Math.cos(rad.az)]; L.push([p.map((v, j) => v + e[j] * ra * 0.7), e, T.tot / T.radici.length * lerp(1, 5, 1 - i / rad.L.length)]); }
    for (let k = 0; k < cat.length; k++) {      // attorno al ramo, dalla parte verso cui la fibra dovrà andare
      const n = cat[k], p = T.P[n], a = T.P[cat[Math.max(0, k - 1)]], b = T.P[cat[Math.min(cat.length - 1, k + 1)]], d = b.map((v, j) => v - a[j]), l = Math.hypot(...d) || 1; for (let j = 0; j < 3; j++) d[j] /= l; const o = Math.min(cat.length - 1, k + 14), g = T.P[cat[o]].map((v, j) => (v - p[j]) * 0.6 + (c[j] - p[j]) * 0.4), s = g[0] * d[0] + g[1] * d[1] + g[2] * d[2]; let e = g.map((v, j) => v - s * d[j]), le = Math.hypot(...e); if (le < 1e-4) { e = [d[1], -d[0], 0.001]; le = Math.hypot(...e); } e = e.map((v) => v / le); const w = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], z = sta * 2, cz = Math.cos(z), sz = Math.sin(z); e = e.map((v, j) => v * cz + w[j] * sz); if (n < T.strade[0].length) { const q = az0 + 0.1 * Math.sin(p[1] * 13 + az0 * 5) + 0.05 * Math.sin(p[1] * 31 - az0 * 9) + 0.5 * (p[1] - 0.4); e = [Math.cos(q), 0, Math.sin(q)]; } const ra = T.raggio[n]; L.push([p.map((v, j) => v + e[j] * ra), e, T.quante[n]]);
    }
    for (let giro = 0; giro < 6; giro++) for (let i = 1; i < L.length - 1; i++) for (const q of [0, 1]) for (let j = 0; j < 3; j++) L[i][q][j] = 0.25 * L[i - 1][q][j] + 0.5 * L[i][q][j] + 0.25 * L[i + 1][q][j];
    const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(...L[i][0].map((v, j) => v - L[i - 1][0][j]))); const tot = lung[f] = S[S.length - 1]; let i = 0; for (let u = 0; u < M; u++) { const s = tot * u / (M - 1); while (i < L.length - 2 && S[i + 1] < s) i++; const k = clamp((s - S[i]) / (S[i + 1] - S[i] || 1), 0, 1), q = f * M + u; for (let j = 0; j < 3; j++) { P[3 * q + j] = curva(L[Math.max(0, i - 1)][0][j], L[i][0][j], L[i + 1][0][j], L[Math.min(L.length - 1, i + 2)][0][j], k); Nn[3 * q + j] = lerp(L[i][1][j], L[i + 1][1][j], k); } Q[q] = lerp(L[i][2], L[i + 1][2], k); }
  });
  return { P, N: Nn, Q, F, M, lung };
}
// la corteccia vista da vicino: punti sulla pelle del tronco e dei rami grossi, a solchi lunghi che si intrecciano
export function corteccia(T, n, colore, seme = 8) {
  const r = mulberry32(seme), F = vuota(n), L = []; let tot = 0; for (let i = 1; i < T.N; i++) if (T.raggio[i] > 0.016) { const p = T.padre[i], l = Math.hypot(...T.P[i].map((v, j) => v - T.P[p][j])); tot += l * (T.raggio[i] + 0.01); L.push([i, p, tot]); }
  for (let k = 0; k < n; k++) {
    let m = -9, S; for (let g = 0; g < 2; g++) { const u = tot * r(); let a = 0, b = L.length - 1; while (a < b) { const q = (a + b) >> 1; if (L[q][2] < u) a = q + 1; else b = q; } const [i, p] = L[a], v = r(), q = TAU * r(), y = lerp(T.P[p][1], T.P[i][1], v), o = Math.abs(Math.sin(q * 9 + 2.6 * Math.sin(y * 17 + q * 2) + 1.4 * Math.sin(y * 41 - q * 3))), w = o + 0.35 * Math.sin(y * 150 + 3 * Math.sin(q * 9)) * (1 - o) + 0.25 * r(); if (w > m) { m = w; S = [i, p, v, q]; } }
    const [i, p, v, q] = S, A = T.P[p], B = T.P[i], d = B.map((x, j) => x - A[j]), l = Math.hypot(...d) || 1, D = d.map((x) => x / l), e = Math.abs(D[1]) < 0.9 ? [D[2], 0, -D[0]] : [1, 0, 0], s = e[0] * D[0] + e[1] * D[1] + e[2] * D[2]; let a = e.map((x, j) => x - s * D[j]); const la = Math.hypot(...a); a = a.map((x) => x / la); const b = [D[1] * a[2] - D[2] * a[1], D[2] * a[0] - D[0] * a[2], D[0] * a[1] - D[1] * a[0]], N = a.map((x, j) => x * Math.cos(q) + b[j] * Math.sin(q)), ra = lerp(T.raggio[p], T.raggio[i], v) * (0.985 + 0.03 * m), pos = A.map((x, j) => lerp(x, B[j], v) + N[j] * ra); scrivi(F, k, pos, 0, colore(pos), 0.03 + 0.07 * Math.max(0, m - 0.2) ** 1.5 + 0.09 * r() ** 9, N);
  }
  return F;
}
// la sagoma dell'albero vero, nera, disegnata con lo stesso scheletro visto dalla stessa camera; le foglie, piccole e dure come quelle del leccio, stanno a ciuffi attorno alle punte. `vedi`: un punto del mondo sullo schermo
export function sagoma(T, vedi, W, H, collina, seme = 21) {
  const r = mulberry32(seme), q = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = q.getContext('2d'), S = T.P.map((p) => vedi(p)); c.fillStyle = c.strokeStyle = '#010206'; c.lineCap = 'round';
  for (let i = 1; i < T.N; i++) { const a = S[T.padre[i]], b = S[i]; c.lineWidth = Math.max(1.1, 2 * T.raggio[i] * b.k); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  const foglia = (x, y, l, g) => { c.beginPath(); c.ellipse(x, y, l, l * 0.42, g, 0, 7); c.fill(); }; for (let n = T.strade[0].length + 4; n < T.N; n++) { if (T.quante[n] > 3) continue; const s = S[n], m = T.quante[n] === 1 ? 11 : 6; for (let j = 0; j < m; j++) foglia(s.x + 7 * gauss(r), s.y + 6.5 * gauss(r), 2.6 + 2.8 * r(), TAU * r()); }
  c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 4) c.lineTo(x, collina(x)); c.lineTo(W, H); c.fill();
  // il piede del tronco si allarga nella terra, e un po' d'erba sul filo della collina
  const p = vedi([0, 0, 0]), l = p.k * 0.15; c.beginPath(); c.moveTo(p.x - l * 2.3, p.y + 16); c.quadraticCurveTo(p.x - l * 1.1, p.y - 2, p.x - l * 0.8, p.y - 46); c.lineTo(p.x + l * 0.9, p.y - 46); c.quadraticCurveTo(p.x + l * 1.2, p.y - 2, p.x + l * 2.5, p.y + 16); c.fill();
  for (let i = 0; i < 1500; i++) { const x = W * r(), y = collina(x), h = 2 + 7 * r() * r(); c.lineWidth = 1.1; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x + 3 * gauss(r), y - h); c.stroke(); } return q;
}
