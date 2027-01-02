// Il grande strappo, sul grafico: la riga della radio torna a essere la storia dell'universo, con il gelo in grigio; poi riparte da «oggi», si impenna e diventa verticale. Chi guarda si allontana, e lei esce lo stesso dal quadro.
import { dolce, morbido, pista } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
import { piano } from '../sempre/quadro.mjs';
import { STORIA, OLTRE, RIP, pezzo } from './curve.mjs';
import { intera, metti, lumi, oggi, punta, ALONE, DORO, GRIGIO } from './storia.mjs';
import { indica } from './scritte.mjs';
import { riga, verso } from './parola.mjs';
const AVANTI = piano([[88.9, 0], [90.2, 0.06], [91.4, 0.17], [92.3, 0.36], [93.3, 1]]), LONTANO = piano([[90.2, 0], [93.9, 1]]), TUTTE = intera(1), NS = STORIA.length, PRIMO = TUTTE[0][0], LUNGA = TUTTE[TUTTE.length - 1][0] - PRIMO;
// «più bruschi»: la punta prova di scatto due strade, una in su e una in giù, e torna indietro
const PROVA = piano([[84.75, 0], [85.2, 150], [85.6, 170], [86.05, 0], [86.2, 0], [86.62, 170], [87.02, 190], [87.55, 0]]), tenta = (t) => { const l = PROVA(t); return l < 1 ? [] : [punta(l, t < 86.12 ? 3.3 : -3.5)]; };
export const STRAPPANDO = [600, 500], vista = (t) => { const l = LONTANO(t); return { z: 0.36 ** l, c: STORIA[0], a: [279 * l, 0] }; };
// il grafico dello strappo; `resta`: quanto sono accese le cose che non sono la riga verticale (nella scena dopo se ne vanno). Restituisce la riga verticale, che resta
export function strappo(M, t, resta = 1) {
  const V = vista(t), g = morbido((t - 82.2) / 1.5), N = TUTTE.length, R = g < 1 ? riga(82.2) : null, sotto = (i) => { const k = (TUTTE[i][0] - PRIMO) / LUNGA * (R.length - 1), a =      /* ogni punto sale dalla sua x: con un passo diverso prima e dopo «oggi», lì la riga farebbe un gomito */ Math.min(R.length - 2, Math.floor(k)); return R[a].map((v, j) => lerp(v, R[a + 1][j], k - a)); };
  const P = TUTTE.map(([x, y, s, l], i) => { const [X, Y] = metti(V, [x, y]), gr = i < NS ? 0 : liscio(83, 84.4, t) * liscio(0, 12, i - NS + 1), q = [X, Y, lerp(s, i < NS ? 4 : lerp(3.6, 2.6, (i - NS) / (N - NS)), gr), lerp(l, 1, gr) * resta, gr]; if (!R) return q; const r = sotto(i); return [lerp(r[0], X, g), lerp(r[1], Y, g), lerp(r[2], q[2], g), lerp(r[3], q[3], g), gr]; });
  if (resta > 0) { if (V.z < 0.999) OLTRE.slice(1).forEach((p) => P.push([...metti(V, p), 2.6, resta, 1])); M.fili([{ P, colore: DORO, colore2: GRIGIO, alone: ALONE }]);      // il gelo continua: da lontano si vede ancora uscire dal quadro
    lumi(M, V, dolce((t - 83.5) / 0.7) * resta, dolce((t - 83.4) / 0.7) * resta); }
  const u = AVANTI(t); return u > 0 ? pezzo(RIP, 0, u).map((p, i, T) => [...metti(V, p), 4, 1]) : [];
}
export default () => ({
  nome: 'strappo', da: 82.2, a: 93.9, alone: 0.1,
  async carica() {},
  corsa(t) {
    const d = 1 / 60; if (t < 83.9) { const g = (s) => morbido((s - 82.2) / 1.5); return 460 * (g(t + d) - g(t - d)) + 0.3; } const A = vista(t - d), B = vista(t + d); let m = 0.3; for (const p of [[758, 650], [1400, 400], [1620, 100], [1700, -700]]) { const a = metti(A, p), b = metti(B, p); if (b[1] > -200) m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); }
    { const [a] = tenta(t - d), [b] = tenta(t + d); if (a && b) m = Math.max(m, Math.hypot(a.P[32][0] - b.P[32][0], a.P[32][1] - b.P[32][1])); }
    const a = pezzo(RIP, 0, AVANTI(t - d)), b = pezzo(RIP, 0, AVANTI(t + d)); if (a.length && b.length) { const p = metti(A, a[a.length - 1]), q = metti(B, b[b.length - 1]); if (p[1] > -40) m = Math.max(m, 0.5 * Math.hypot(p[0] - q[0], p[1] - q[1])); } return m;
  },
  disegna(M, t) { M.fondo(1); const P = strappo(M, t), T = tenta(t); if (T.length) M.fili(T); if (P.length) M.fili([{ P, alone: ALONE }]); },
  sopra(c, t) { verso(c, t); oggi(c, dolce((t - 83.4) / 0.6) * (1 - dolce((t - 90.6) / 1.2)), vista(t)); indica(c, dolce((t - 92) / 0.5) * (1 - dolce((t - 93.9) / 0.6)), ...STRAPPANDO, 'strappando'); },
});
