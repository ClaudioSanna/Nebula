// Carbonio, ossigeno, ferro: i nuclei che si formano dentro le stelle (l'idea di Fred Hoyle che è rimasta). Dalla stella escono nuclei di elio, a quattro punti per volta: tre fanno un carbonio, quattro un ossigeno.
// Il ferro 56 nasce come nichel 56, cioè quattordici nuclei di elio: cinquantasei punti. Il numero scritto sotto è il nome dell'isotopo, ed è anche il conto dei punti.
import { dolce, morbido, nota, BIANCO } from '../tela.mjs';
import { clamp, lerp } from '../sculture.mjs';
import { stella, preparaStella, POSTO } from './stella.mjs';
const Y = 706, r = 16, D = 31.5, VOLO = 1.3;
export const COLORI = { carbonio: [1.0, 0.62, 0.17], ossigeno: [0.26, 0.62, 1.15], ferro: [1.05, 0.27, 0.11] };
// n palline strette il più possibile attorno a un centro: si parte da una spirale e si lasciano assestare
function grappolo(n, d, giro) {
  const P = Array.from({ length: n }, (_, k) => { const q = 0.56 * d * Math.sqrt(k + 0.5), a = k * 2.399963 + giro; return [q * Math.cos(a), q * Math.sin(a)]; });
  for (let g = 0; g < 700; g++) { const f = 0.02 * (1 - g / 700); for (const p of P) { p[0] -= p[0] * f; p[1] -= p[1] * f; } for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const x = P[j][0] - P[i][0], y = P[j][1] - P[i][1], q = Math.hypot(x, y) || 1e-6; if (q < d) { const e = (d - q) / q / 2; P[i][0] -= x * e; P[i][1] -= y * e; P[j][0] += x * e; P[j][1] += y * e; } } }
  const c = [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / n); return P.map((p) => [p[0] - c[0], p[1] - c[1]]);
}
// a gruppi di quattro vicini: si comincia dal punto più lontano, che ha meno scelta
function quartetti(P) { const R = P.map((_, i) => i), G = []; while (R.length) { R.sort((a, b) => Math.hypot(...P[b]) - Math.hypot(...P[a])); const a = R.shift(), g = [a]; while (g.length < 4) { const c = [0, 1].map((k) => g.reduce((s, i) => s + P[i][k], 0) / g.length); R.sort((i, j) => Math.hypot(P[i][0] - c[0], P[i][1] - c[1]) - Math.hypot(P[j][0] - c[0], P[j][1] - c[1])); g.push(R.shift()); } const c = [0, 1].map((k) => g.reduce((s, i) => s + P[i][k], 0) / 4); G.push({ c, q: g.map((i) => [P[i][0] - c[0], P[i][1] - c[1]]).sort((u, v) => Math.atan2(u[1], u[0]) - Math.atan2(v[1], v[0])) }); } return G.sort((a, b) => Math.hypot(...a.c) - Math.hypot(...b.c)); }
const NUCLEI = [
  { nome: 'carbonio-12', n: 12, x: 480, c: COLORI.carbonio, via: 107.55, passo: 0.19, testo: 108.5, giro: 0.4 },
  { nome: 'ossigeno-16', n: 16, x: 960, c: COLORI.ossigeno, via: 108.5, passo: 0.14, testo: 109.5, giro: 1.1 },
  { nome: 'ferro-56', n: 56, x: 1440, c: COLORI.ferro, via: 109.75, passo: 0.08, testo: 111.1, giro: 0.2 },
].map((n) => ({ ...n, G: quartetti(grappolo(n.n, D, n.giro)) }));
const caso = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// dove sta ogni punto del gruppo k del nucleo i, al secondo t (niente, se non è ancora partito)
function posto(n, i, k, t) {
  const u = clamp((t - n.via - k * n.passo) / VOLO, 0, 1); if (u <= 0) return null; const g = n.G[k], e = 1 - (1 - u) ** 3, x1 = n.x + g.c[0], y1 = Y + g.c[1], a = Math.atan2(y1 - POSTO[1], x1 - POSTO[0]) + (caso(i, k) - 0.5) * 0.5, x0 = POSTO[0] + Math.cos(a) * 66, y0 = POSTO[1] + Math.sin(a) * 66, mx = lerp(x0, x1, 0.5) + (caso(k, i + 5) - 0.5) * 150, my = lerp(y0, y1, 0.34) - 20;
  const giu = 46 * morbido((t - 113.9) / 2.5), x = (1 - e) ** 2 * x0 + 2 * e * (1 - e) * mx + e * e * x1, y = (1 - e) ** 2 * y0 + 2 * e * (1 - e) * my + e * e * y1 + giu, s = lerp(0.4, 1, dolce(u / 0.8)), gi = (1 - e) * (caso(i + 3, k) - 0.5) * 8 - 2.356, m = morbido((u - 0.45) / 0.55);
  return { u, x, y, s, P: g.q.map((q, j) => { const w = gi + j * Math.PI / 2, d = D / Math.SQRT2; return [x + lerp(Math.cos(w) * d * s, q[0], m), y + lerp(Math.sin(w) * d * s, q[1], m)]; }) };
}
export default () => ({
  nome: 'nuclei', da: 103.2, a: 116.5, alone: 0.1,
  async carica(M) { preparaStella(M); },
  corsa(t) { let m = 0.5; const d = 1 / 30; NUCLEI.forEach((n, i) => n.G.forEach((_, k) => { const a = posto(n, i, k, t - d / 2), b = posto(n, i, k, t + d / 2); if (a && b) for (let j = 0; j < 4; j++) m = Math.max(m, Math.hypot(a.P[j][0] - b.P[j][0], a.P[j][1] - b.P[j][1])); })); return m; },
  disegna(M, t) {
    const via = 1 - dolce((t - 113.9) / 2.1); M.fondo(1); stella(M, t, null, 1 - dolce((t - 114.1) / 2.3)); if (via <= 0) return;
    NUCLEI.forEach((n, i) => n.G.forEach((_, k) => {
      const p = posto(n, i, k, t); if (!p) return; const caldo = 1 - dolce((p.u - 0.3) / 0.7), c = n.c.map((v, j) => lerp(v, [1.6, 1.1, 0.55][j], caldo)), nasce = dolce(p.u / 0.12) * via;
      M.lume(p.x, p.y, 84 * p.s, { colore: c, quanto: (0.1 + 0.5 * caldo) * nasce, cuore: 0, alone: 0.5, velo: 0.35 }); for (const [x, y] of p.P) M.disco(x, y, r * p.s, c, nasce);
    }));
  },
  sopra(c, t) { const via = 1 - dolce((t - 113.9) / 0.7); for (const n of NUCLEI) nota(c, dolce((t - n.testo) / 0.6) * via, n.x, Y + 212, n.nome, { px: 46, colore: BIANCO, lato: 'center' }); },
});
