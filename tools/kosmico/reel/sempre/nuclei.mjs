// Carbonio, ossigeno, ferro: i nuclei che si formano dentro le stelle (l'idea di Fred Hoyle che è rimasta). Sulla stella si apre una finestrella, e cresce fino a diventare un quadro: quello che c'è dentro il quadro è dentro la stella, visto da vicinissimo.
// (Nella prima stesura i nuclei si formavano fuori, nel buio, mentre la voce diceva «dentro le stelle».) Arrivano nuclei di elio, a quattro punti per volta: tre fanno un carbonio, quattro un ossigeno.
// I primi tre arrivano da soli, si fermano e hanno un nome scritto sotto («tre nuclei di elio»); quando la voce dice «carbonio» si stringono. È il passaggio di Hoyle: nel 1953 disse quale livello di energia doveva avere il carbonio perché riuscisse, e in laboratorio lo trovarono. Da lì in poi si sa che cosa sono i gruppi di quattro.
// Il ferro 56 nasce come nichel 56, cioè quattordici nuclei di elio: cinquantasei punti. Il numero scritto sotto è il nome dell'isotopo, ed è anche il conto dei punti.
import { dolce, morbido, nota, BIANCO } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
import { stella, preparaStella, POSTO } from './stella.mjs';
import { TESTA_F } from './motore.mjs';
const Y = 706, r = 16, D = 31.5, VOLO = 1.3;
// la finestra: nasce piccola sulla stella, scende e si allarga mentre la voce dice «qualcosa che ci riguarda da vicino», e alla fine ci rientra. `k`: quanto è grande rispetto a quando è tutta aperta; tutto quello che contiene cresce con lei
const F = { x: 960, y: 742, w: 1560, h: 470 }, MINIMA = 44, ALTO = F.y - F.h / 2, DA = [960, ALTO - 34], AVORIO = [0.78, 0.75, 0.66];
const finestra = (t) => { const s = morbido((t - 103.3) / 1.65) * (1 - morbido((t - 113.4) / 1.5)), w = lerp(MINIMA, F.w, s), k = w / F.w; return { s, k, x: F.x, y: lerp(POSTO[1], F.y, s), w, h: F.h * k, c: dolce((t - 103.2) / 0.3) * (1 - dolce((t - 114.75) / 0.4)) }; };
// il caldo di dentro: un chiarore di brace, più forte nel mezzo, e una folla di nuclei sfocati che passano sul fondo. Scuro apposta: quelli che contano devono restare la cosa più chiara
const BRACE = TESTA_F + `in vec2 px; uniform vec4 uF, uG;
float dado(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float rum(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(mix(dado(i), dado(i + vec3(1, 0, 0)), f.x), mix(dado(i + vec3(0, 1, 0)), dado(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dado(i + vec3(0, 0, 1)), dado(i + vec3(1, 0, 1)), f.x), mix(dado(i + vec3(0, 1, 1)), dado(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {
  vec2 p = (px - uF.xy) / uF.z * 2.0, b = (px - uF.xy) / uF.zw * 2.0; vec3 q = vec3(p * 2.6 + 20.0, uG.x * 0.12); float n = 0.62 * rum(q) + 0.38 * rum(q * 2.3 + 5.0), v = exp(-0.75 * b.x * b.x - 0.95 * b.y * b.y);
  vec3 c = mix(vec3(0.015, 0.0017, 0.0012), vec3(0.108, 0.0235, 0.0040), v) * (0.5 + 1.0 * n); esce = vec4(c * uG.y * uG.z, uG.z);
}`;
const FOLLA = Array.from({ length: 84 }, (_, i) => { const c = (k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); }, z = c(5); return { x: c(1), y: c(2), vx: (c(3) - 0.5) * 0.03 * (0.5 + z), vy: (c(4) - 0.5) * 0.07 * (0.5 + z), r: 15 + 30 * z ** 2, luce: (0.62 - 0.36 * z) * (0.5 + 0.5 * c(6)), tinta: [1.0, 0.44 + 0.2 * c(7), 0.12 + 0.14 * c(7)] }; });
const folla = (M, f, t) => { for (const g of FOLLA) { const giro = (v) => (v - Math.floor(v)) * 1.12 - 0.56; M.lume(f.x + giro(g.x + g.vx * (t - 100)) * f.w, f.y + giro(g.y + g.vy * (t - 100)) * f.h, g.r * f.k, { colore: g.tinta, quanto: g.luce * f.c, cuore: 0, alone: 0.5, velo: 0.35 }); } };
export const COLORI = { carbonio: [1.0, 0.62, 0.17], ossigeno: [0.26, 0.62, 1.15], ferro: [1.05, 0.27, 0.11] };
// n palline strette il più possibile attorno a un centro: si parte da una spirale e si lasciano assestare
export function grappolo(n, d, giro) {
  const P = Array.from({ length: n }, (_, k) => { const q = 0.56 * d * Math.sqrt(k + 0.5), a = k * 2.399963 + giro; return [q * Math.cos(a), q * Math.sin(a)]; });
  for (let g = 0; g < 700; g++) { const f = 0.02 * (1 - g / 700); for (const p of P) { p[0] -= p[0] * f; p[1] -= p[1] * f; } for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const x = P[j][0] - P[i][0], y = P[j][1] - P[i][1], q = Math.hypot(x, y) || 1e-6; if (q < d) { const e = (d - q) / q / 2; P[i][0] -= x * e; P[i][1] -= y * e; P[j][0] += x * e; P[j][1] += y * e; } } }
  const c = [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / n); return P.map((p) => [p[0] - c[0], p[1] - c[1]]);
}
// a gruppi di quattro vicini: si comincia dal punto più lontano, che ha meno scelta
function quartetti(P) { const R = P.map((_, i) => i), G = []; while (R.length) { R.sort((a, b) => Math.hypot(...P[b]) - Math.hypot(...P[a])); const a = R.shift(), g = [a]; while (g.length < 4) { const c = [0, 1].map((k) => g.reduce((s, i) => s + P[i][k], 0) / g.length); R.sort((i, j) => Math.hypot(P[i][0] - c[0], P[i][1] - c[1]) - Math.hypot(P[j][0] - c[0], P[j][1] - c[1])); g.push(R.shift()); } const c = [0, 1].map((k) => g.reduce((s, i) => s + P[i][k], 0) / 4); G.push({ c, q: g.map((i) => [P[i][0] - c[0], P[i][1] - c[1]]).sort((u, v) => Math.atan2(u[1], u[0]) - Math.atan2(v[1], v[0])) }); } return G.sort((a, b) => Math.hypot(...a.c) - Math.hypot(...b.c)); }
const NUCLEI = [
  { nome: 'carbonio-12', n: 12, x: 480, c: COLORI.carbonio, via: 103.9, passo: 0.6, testo: 108.2, giro: 0.4, attesa: [30, 150, -90], turno: [1, 0, 2] },
  { nome: 'ossigeno-16', n: 16, x: 960, c: COLORI.ossigeno, via: 108.5, passo: 0.14, testo: 109.5, giro: 1.1 },
  { nome: 'ferro-56', n: 56, x: 1440, c: COLORI.ferro, via: 109.75, passo: 0.08, testo: 111.1, giro: 0.2 },
].map((n) => ({ ...n, G: quartetti(grappolo(n.n, D, n.giro)) }));
const caso = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const ELIO = [1.25, 1.02, 0.68], CALDO = [1.6, 1.1, 0.55], mescola = (a, b, k) => a.map((v, j) => lerp(v, b[j], k)), PRESA = [107.45, 108.4], RUOTA = 96;      // PRESA: da quando a quando i tre si stringono; RUOTA: quanto stanno lontani dal centro mentre aspettano
// i tre che aspettano: girano piano in cerchio, e poi si stringono
function inattesa(n, k, t) {
  const via = n.via + n.turno[k] * n.passo, u = clamp((t - via) / 1.75, 0, 1); if (u <= 0) return null; const g = n.G[k], e = 1 - (1 - u) ** 3, f = morbido((t - PRESA[0]) / (PRESA[1] - PRESA[0])), resta = Math.min(t, PRESA[1]) - PRESA[1], dritto = Math.atan2(g.c[1], g.c[0]), a = lerp(n.attesa[k] * Math.PI / 180 + 0.22 * resta, dritto, f), q = lerp(RUOTA, Math.hypot(...g.c), f), x1 = n.x + q * Math.cos(a), y1 = Y + q * Math.sin(a);
  const x0 = DA[0] - 30 + 30 * k, y0 = DA[1], mx = lerp(x0, x1, 0.5) + 40 * (k - 1), my = lerp(y0, y1, 0.3) + 20, x = (1 - e) ** 2 * x0 + 2 * e * (1 - e) * mx + e * e * x1, y = (1 - e) ** 2 * y0 + 2 * e * (1 - e) * my + e * e * y1, s = lerp(0.4, 1, dolce(u / 0.8)), gi = -2.356 + 0.5 * resta, m = morbido((f - 0.1) / 0.9), d = D / Math.SQRT2;
  const caldo = 1 - dolce((u - 0.3) / 0.7), lampo = Math.exp(-(((t - 108.22) / 0.3) ** 2)); return { u, x, y, s, c: mescola(mescola(ELIO, CALDO, caldo), n.c, dolce((t - 107.75) / 0.8)), luce: 0.14 + 0.46 * caldo + 0.4 * lampo, P: g.q.map((z, j) => { const w = gi + j * Math.PI / 2; return [x + lerp(Math.cos(w) * d * s, z[0], m), y + lerp(Math.sin(w) * d * s, z[1], m)]; }) };
}
// dove sta ogni punto del gruppo k del nucleo i, al secondo t (niente, se non è ancora partito)
function posto(n, i, k, t) {
  if (n.attesa) return inattesa(n, k, t); const u = clamp((t - n.via - k * n.passo) / VOLO, 0, 1); if (u <= 0) return null; const g = n.G[k], e = 1 - (1 - u) ** 3, x1 = n.x + g.c[0], y1 = Y + g.c[1], x0 = DA[0] + (caso(i, k) - 0.5) * 120, y0 = DA[1], mx = lerp(x0, x1, 0.5) + (caso(k, i + 5) - 0.5) * 150, my = lerp(y0, y1, 0.34) + 10;
  const x = (1 - e) ** 2 * x0 + 2 * e * (1 - e) * mx + e * e * x1, y = (1 - e) ** 2 * y0 + 2 * e * (1 - e) * my + e * e * y1, s = lerp(0.4, 1, dolce(u / 0.8)), gi = (1 - e) * (caso(i + 3, k) - 0.5) * 8 - 2.356, m = morbido((u - 0.45) / 0.55);
  const caldo = 1 - dolce((u - 0.3) / 0.7); return { u, x, y, s, c: mescola(n.c, CALDO, caldo), luce: 0.1 + 0.5 * caldo, P: g.q.map((q, j) => { const w = gi + j * Math.PI / 2, d = D / Math.SQRT2; return [x + lerp(Math.cos(w) * d * s, q[0], m), y + lerp(Math.sin(w) * d * s, q[1], m)]; }) };
}
const visto = (f, [x, y]) => [f.x + (x - F.x) * f.k, f.y + (y - F.y) * f.k];      // dal posto nella finestra aperta al posto sullo schermo
export default () => ({
  nome: 'nuclei', da: 103.2, a: 116.5, alone: 0.1,
  async carica(M) { preparaStella(M); M.programma('brace', null, BRACE); },
  corsa(t) { let m = 0.5; const d = 1 / 30, f = finestra(t - d / 2), g = finestra(t + d / 2); m = Math.max(m, Math.hypot(f.w - g.w, f.h - g.h) / 2 + Math.abs(f.y - g.y)); NUCLEI.forEach((n, i) => n.G.forEach((_, k) => { const a = posto(n, i, k, t - d / 2), b = posto(n, i, k, t + d / 2); if (a && b) for (let j = 0; j < 4; j++) m = Math.max(m, Math.hypot(a.P[j][0] - b.P[j][0], a.P[j][1] - b.P[j][1])); })); return m; },
  disegna(M, t) {
    M.fondo(1); stella(M, t, null, 1 - dolce((t - 114.55) / 1.85)); const f = finestra(t), x0 = f.x - f.w / 2, y0 = f.y - f.h / 2; if (f.c <= 0) return; const q = M.tela.width / 1920, gl = M.gl;
    // la finestrella che resta sulla stella, e i due fili che la legano a quella grande
    const filo = liscio(0.08, 0.4, f.s) * f.c, hm = MINIMA * F.h / F.w / 2; if (filo > 0) for (const l of [-1, 1]) { const A = [POSTO[0] + l * MINIMA / 2, POSTO[1] + hm], B = [f.x + l * f.w / 2, y0]; M.corda(A, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], B, { colore: AVORIO, quanto: 0.42 * filo, spesso: 2 }); }
    M.stanze([{ x: POSTO[0], y: POSTO[1], w: MINIMA, h: 2 * hm, filo: f.c, pieno: 0, spesso: 2.6 }], { solo: 2, filo: [0.10, 0.03, 0.008] });
    // dentro: si disegna solo quello che cade nella finestra
    gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.round(x0 * q), Math.round((1080 - y0 - f.h) * q), Math.max(1, Math.round(f.w * q)), Math.max(1, Math.round(f.h * q))); M.riquadro('brace', { uF: [f.x, f.y, f.w, f.h], uG: [t, 1, f.c, 0] }, [x0, y0, f.w, f.h]); folla(M, f, t);
    NUCLEI.forEach((n, i) => n.G.forEach((_, k) => {
      const p = posto(n, i, k, t); if (!p) return; const nasce = dolce(p.u / 0.12) * f.c, [X, Y0] = visto(f, [p.x, p.y]);
      M.lume(X, Y0, 84 * p.s * f.k, { colore: p.c, quanto: p.luce * nasce, cuore: 0, alone: 0.5, velo: 0.35 }); for (const z of p.P) M.disco(...visto(f, z), r * p.s * f.k, p.c, nasce);
    })); gl.disable(gl.SCISSOR_TEST);
    const scuro = liscio(0.16, 0.03, f.s); M.stanze([{ x: f.x, y: f.y, w: f.w, h: f.h, filo: f.c, pieno: 0, spesso: 3 }], { solo: 2, filo: AVORIO.map((v, j) => lerp(v, [0.10, 0.03, 0.008][j], scuro)) });
  },
  sopra(c, t) { const via = 1 - dolce((t - 112.95) / 0.5), S = (k, x, y, testo, o) => nota(c, k, x, y, testo, { px: 46, colore: BIANCO, lato: 'center', ...o }); S(dolce((t - 105.0) / 0.6) * via, F.x, ALTO - 42, 'dentro la stella'); S(dolce((t - 105.3) / 0.6) * (1 - dolce((t - 107.4) / 0.55)), NUCLEI[0].x, Y + 212, 'tre nuclei di elio'); for (const n of NUCLEI) S(dolce((t - n.testo) / 0.6) * via, n.x, Y + 212, n.nome); },
});