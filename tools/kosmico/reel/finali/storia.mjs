// La riga, quando è un grafico: nasce dal quadro del capitolo prima, che si gira di lato e mostra in fila tutti i fotogrammi venuti prima; i loro angoli in alto, uniti, sono la storia dell'universo. Poi i finali, uno dopo l'altro.
import { dolce, morbido, nota } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
import { TESTA_F } from '../sempre/motore.mjs';
import { Q0, GAL, mondo, piano } from '../sempre/quadro.mjs';
import { OGGI, ANNO, ALTO, BASE, ETA, gelo, STORIA, GELO, pezzo } from './curve.mjs';
import { indica, carattere } from './scritte.mjs';
export const DORO = [0.95, 0.66, 0.2], GRIGIO = [0.115, 0.125, 0.155], ORIZZONTE = 905, MORENDO = [1240, 372];

// ------------------------------------------------------------------------------------------- il ponte: ventiquattro fotogrammi, uno ogni seicento milioni di anni scarsi. Visti di lato sono le corde di un'arpa
const CHI = 24, VIA = ETA / CHI, ULTIMA = 172.4, FINALE = ALTO / (Q0.h / 2), KZ = ANNO / FINALE;      // ULTIMA: dove si era fermato l'orologio del capitolo prima
const giro = (t) => morbido((t - 1.2) / 3.7), suona = (j) => 4.72 + 0.95 * (1 - j / (CHI - 1));      // `suona`: quando si pizzica la corda numero j (la più vecchia per prima)
const QUATTRO = '#version 300 es\nuniform vec2 uTela; uniform vec4 uP0, uP1, uP2, uP3, uR; out vec2 uv; void main() { vec4 p = gl_VertexID == 0 ? uP0 : gl_VertexID == 1 ? uP1 : gl_VertexID == 2 ? uP2 : uP3; uv = vec2(gl_VertexID & 1, gl_VertexID >> 1); float w = 1.0 / p.z; gl_Position = vec4((p.x / uTela.x * 2.0 - 1.0) * w, (1.0 - p.y / uTela.y * 2.0) * w, 0.0, w); }';
const DENTRO = TESTA_F + 'precision highp sampler2DArray; in vec2 uv; uniform sampler2DArray uUni; uniform vec4 uQ; void main() { vec2 q = uv - 0.5; vec3 c = vec3(0.0027, 0.0041, 0.0122) * (0.75 + 0.6 * (0.5 - q.y) - 0.5 * dot(q, q)) + texture(uUni, vec3(uv.x, 1.0 - uv.y, uQ.x)).rgb * uQ.y; esce = vec4(c * uQ.z, uQ.z); }';
function sguardo(t) { const g = giro(t), a = g * Math.PI / 2, s = Math.exp(Math.log(FINALE) * g); return { c: Math.cos(a), n: Math.sin(a), s, x: lerp(Q0.x, OGGI[0], g), y: lerp(Q0.y, BASE, g), p: (1 - g) ** 1.5 / 2600 }; }
const vedi = (v, x, y, z) => { const a = x * v.c + z * v.n, b = -x * v.n + z * v.c, f = 1 / (1 - b * v.p); return [v.x + v.s * a * f, v.y - v.s * y * f, f]; };
// Quando i quadri dietro spuntano appena, le cornici stanno una sull'altra: tutte accese farebbero una gobba bianca. Ognuna si accende quanto è lontana da quella davanti
function ponte(M, t, tav) {
  const v = sguardo(t), L = []; for (let j = CHI - 1; j >= 0; j--) {
    const a = gelo(-j * VIA), z = -KZ * j * VIA, w = Q0.w / 2 * a, h = Q0.h / 2 * a, P = [vedi(v, -w, h, z), vedi(v, w, h, z), vedi(v, -w, -h, z), vedi(v, w, -h, z)], e = t - suona(j), via = 1 - dolce((e - 0.02) / 0.5), lar = Math.abs(P[1][0] - P[0][0]);
    const pieno = j ? dolce((t - 1.2) / 0.5) : 1; if (lar > 0.7) M.riquadro('lastra', { uUni: j ? tav.prima : tav.oggi, uQ: [j ? j - 1 : 0, 1, pieno, 0], uP0: [...P[0], 0], uP1: [...P[1], 0], uP2: [...P[2], 0], uP3: [...P[3], 0] }, [0, 0, 1, 1]);
    if (via <= 0.002) continue; const sp = lerp(3, 1.7, j / (CHI - 1)), vicina = j ? vedi(v, -Q0.w / 2 * gelo((1 - j) * VIA), Q0.h / 2 * gelo((1 - j) * VIA), KZ * (1 - j) * VIA) : null, lu = via * (j ? pieno * lerp(0.12, 1, liscio(0.6, 3.4, Math.abs(vicina[0] - P[0][0]) / sp)) : 1), C = [0.78, 0.75, 0.66], S = (A, B) => L.push({ P: [[A[0], A[1], sp, lu], [B[0], B[1], sp, lu]], colore: C, alone: 0 });
    if (lar < 1.5) { const m = e > 0 ? 5 * Math.exp(-e / 0.28) * Math.sin(e * 2 * Math.PI * 8) * Math.min(1, e / 0.03) : 0, q = []; for (let i = 0; i <= 10; i++) q.push([(P[0][0] + P[1][0]) / 2 + m * Math.sin(Math.PI * i / 10), lerp(P[0][1], P[2][1], i / 10), sp, lu]); L.push({ P: q, colore: C, alone: 0 }); } else { S(P[0], P[1]); S(P[2], P[3]); S(P[0], P[2]); S(P[1], P[3]); }
    M.fili(L.splice(0), { unito: false });
  }
  // gli angoli in alto dalla nostra parte, uniti
  const q = dolce((t - 2.6) / 1.9); if (q > 0) { const P = STORIA.map(([x, y]) => { const a = (BASE - y) / ALTO, z = (x - OGGI[0]) / ANNO * KZ, [sx, sy] = vedi(v, -Q0.w / 2 * a, Q0.h / 2 * a, z); return [sx, sy, 4, q]; }); M.fili([{ P, alone: ALONE }]); M.lume(P[0][0], P[0][1], 60, { colore: [1, 0.72, 0.4], quanto: 0.55 * q, cuore: 0.8, alone: 0.4, velo: 0.05 }); }
}

// ------------------------------------------------------------------------------------------- la punta che cerca: un filo appena acceso che si allunga, prova in alto, prova in basso, e torna indietro
const LUNGO = piano([[6.3, 0], [7.7, 250], [10.5, 280], [11.9, 0]]), PIEGA = piano([[6.2, 0.1], [7.7, 0], [8.7, 1.05], [9.9, -1.5], [10.8, -0.5], [11.9, 0]]);
export const punta = (l, c) => { const P = []; for (let i = 0; i <= 32; i++) { const u = i / 32, s = l * u; P.push([OGGI[0] + s, OGGI[1] - 0.216 * s - c * s * s / 560, lerp(3.4, 1.6, u), 0.72 * (1 - u) ** 1.1]); } return { P, alone: 0.1 }; };
const cerca = (t) => { const l = LUNGO(t); return l < 1 ? [] : [punta(l, PIEGA(t))]; };

// ------------------------------------------------------------------------------------------- il grafico, guardato da vicino o da lontano: `V` = quanto è ingrandito (z), attorno a che punto (c), e di quanto è spostato (a); oppure una funzione, che dice da sé dove va un punto
export const FERMO = { z: 1, c: STORIA[0], a: [0, 0] };
export const metti = (V, p) => (typeof V === 'function' ? V(p) : [V.c[0] + V.a[0] + (p[0] - V.c[0]) * V.z, V.c[1] + V.a[1] + (p[1] - V.c[1]) * V.z]);
// la riga intera: la storia, e il gelo fin dov'è arrivato, che si assottiglia e si spegne un poco mentre va
export const ALONE = 0.11, intera = (g) => { const P = STORIA.map(([x, y]) => [x, y, 4, 1]); if (g > 0) pezzo(GELO, 0, g).slice(1).forEach(([x, y], i, T) => { const u = g * (i + 1) / T.length; P.push([x, y, lerp(4, 1.5, u), lerp(1, 0.5, u)]); }); return P; };
const AVANTI = piano([[14.7, 0], [15.7, 0.08], [16.9, 0.42], [18, 1]]);      // quanto è avanti il gelo
// le due luci del grafico: il punto da cui è nato tutto, e oggi
export function lumi(M, V, q, o) { M.lume(...metti(V, STORIA[0]), 60, { colore: [1, 0.72, 0.4], quanto: 0.55 * q, cuore: 0.8, alone: 0.4, velo: 0.05 }); M.lume(...metti(V, OGGI), 70, { colore: [1, 0.78, 0.42], quanto: 0.9 * o, cuore: 1, alone: 0.4, velo: 0.05 }); M.disco(...metti(V, OGGI), 8, [1, 0.8, 0.45], o); }
export const morendo = (c, t) => indica(c, dolce((t - 16.3) / 0.7) * (1 - dolce((t - 18.15) / 0.6)), ...MORENDO, 'morendo');      // se ne va con il nome del finale, prima che lì sotto si accenda la galassia
export const oggi = (c, a, V = FERMO) => { const p = metti(V, OGGI); nota(c, a, p[0] + 14, p[1] + 62, 'oggi', { px: 42, peso: 600, lato: 'center' }); };

export default () => {
  let tav;
  return {
    nome: 'storia', da: 0, a: 18.5, alone: 0.1,
    async carica(M) {
      await carattere(); M.programma('lastra', QUATTRO, DENTRO); const T = { x: 960, y: 540, w: 1920, h: 1080, angolo: 0 };
      const prima = M.universi(CHI - 1, 768, (i) => { const a = gelo(-(i + 1) * VIA), k = a ** -0.38, g = clamp((1 - a) / 0.85, 0, 1), b = liscio(0.34, 0.06, a); M.lume(960, 540, 1500, { colore: [0.42, 0.15, 0.035], quanto: 0.9 * b, cuore: 0, alone: 0.2, velo: 0.8 }); M.galassie(GAL.map((z, n) => ({ ...z, x: 960 + z.u * 1920, y: 540 + z.v * 1080, r: z.r * 1080 / Q0.h * k, giro: z.giro + z.va * (i + 1) * 0.06, tinta: n ? [lerp(1, 0.74, g), lerp(1, 0.9, g), lerp(1, 1.3, g)] : [1, 1, 1], luce: lerp(1, 0.55, g) * (1 - 0.5 * b) })), T, 1); });
      tav = { prima, oggi: M.universi(1, 1160, () => mondo(M, ULTIMA + 1.2, T)) };
    },
    corsa(t) {
      const d = 1 / 30; if (t < 1.15) return 0.2; if (t < 5.95) { const a = sguardo(t - d / 2), b = sguardo(t + d / 2); let m = 0; for (const [x, y, z] of [[-580, 326, 0], [580, 326, 0], [-580, -326, 0], [-60, 36, -1440], [-300, 170, -700]]) { const p = vedi(a, x, y, z), q = vedi(b, x, y, z); m = Math.max(m, Math.hypot(p[0] - q[0], p[1] - q[1])); } return m + (t > 4.6 ? 6 : 0); }
      if (t < 12) { const f = (s) => { const P = cerca(s)[0]; return P ? P.P[24] : [...OGGI]; }, a = f(t - d / 2), b = f(t + d / 2); return Math.hypot(a[0] - b[0], a[1] - b[1]); } return 1;
    },
    disegna(M, t) {
      M.fondo(1); if (t < 1.2) { M.stanze([{ ...Q0 }], { solo: 1 }); mondo(M, ULTIMA + t, Q0); M.stanze([{ ...Q0, pieno: 0 }], { solo: 2 }); return; }
      if (t < 6.3) ponte(M, t, tav); else M.fili([{ P: intera(AVANTI(t)), alone: ALONE }, ...cerca(t)]); lumi(M, FERMO, t < 6.3 ? 0 : 1, dolce((t - 5.2) / 0.7));
    },
    sopra(c, t) { oggi(c, dolce((t - 5.9) / 0.6)); morendo(c, t); },
  };
};
