// Chi guarda: un profilo grande in primo piano, controluce, con il mento alzato verso il cielo. È chi sta vedendo il video. Non ha un volto preciso e non ha un'epoca: capelli raccolti, un mantello.
// All'inizio è buio. «L'idrogeno dell'acqua che hai nel corpo c'era già in quella nebbia»: dentro si accendono le stelle bianche, e per un momento si vede la nebbia d'oro del Big Bang. «Tutto il resto è stato fatto più tardi, dentro le stelle»: si accendono quelle colorate.
// Su cento atomi del corpo umano circa 62 sono idrogeno, 24 ossigeno, 12 carbonio, uno azoto; il ferro è pochissimo (uno su centocinquantamila), e qui è una stella sola, all'altezza del cuore.
// «Siamo un modo che il cosmo ha per conoscere sé stesso»: il buio si fa trasparente, dentro il profilo passano le stelle vere, e la riga d'oro del racconto ne disegna il contorno.
import { dolce } from '../tela.mjs';
import { clamp, lerp } from '../sculture.mjs';
import { TESTA_F } from '../sempre/motore.mjs';
import { COLORI } from '../sempre/nuclei.mjs';

// ------------------------------------------------------------------------------------------- il disegno. Cento unità dal mento alla cima della testa, y in giù, rivolto a destra
const VISO = [[78.6, 9.6], [83.2, 15.4], [86.5, 22], [88.4, 28.6], [89.5, 34.0], [89.6, 37.8], [88.2, 41.4], [87.3, 44.4], [88.2, 47.8], [90.5, 52.0], [93.4, 56.4], [96.0, 60.2], [97.5, 62.9], [97.4, 65.5], [95.4, 67.3], [92.4, 67.9], [90.9, 69.3], [90.9, 71.4], [91.9, 73.5], [93.5, 75.3], [93.7, 76.9], [92.4, 78.1], [91.0, 78.7], [92.1, 79.7], [92.9, 81.3], [92.3, 83.3], [90.1, 85.3], [88.9, 87.3], [89.3, 89.6], [90.5, 92.2], [90.6, 95.2], [88.6, 98.6], [84.4, 101.0], [78.6, 102.2], [71.5, 103.4]];
const CAPELLI = [[78.6, 9.6], [77.0, 5.6], [72.6, 1.0], [65.2, -3.2], [55.5, -5.9], [44.5, -6.5], [33.5, -4.6], [22.6, -0.2], [13.2, 6.8], [6.4, 15.8], [2.6, 26.0], [1.9, 36.4], [3.2, 46.0], [3.9, 53.6]], NODO = [[-1.6, 54.6], [-7.4, 56.8], [-11.8, 61.8], [-12.9, 68.2], [-10.4, 74.4], [-5.0, 78.2], [1.6, 78.9], [7.6, 76.6], [12.0, 73.9]];
// le ciocche sciolte: una linea che si assottiglia, e quanto è grossa all'attaccatura (pixel)
const CIOCCHE = [[[[70, 1.5], [77, 3.8], [84, 8.8], [88.6, 15.6], [90.4, 22.5]], 2.0], [[[73, 3.6], [80.5, 7], [87.2, 13.6], [91.4, 20], [95.2, 24.4]], 1.5], [[[9, 72], [9.5, 80], [6.2, 87.5], [5.0, 95], [7.6, 101]], 2.1], [[[6, 76], [3.5, 84], [-1.5, 90.5], [-3.6, 97.5]], 1.5], [[[-10, 60], [-15.5, 57], [-20, 58.4], [-23.6, 62.6]], 1.6], [[[-11, 72], [-16.8, 74.5], [-20.2, 79.5]], 1.3]];
const ALZA = -19 * Math.PI / 180, PERNO = [42, 80], SCALA = 5.2, QUI = [172, 176], W0 = 860;      // quanto è alzato il mento; quanti pixel per unità; dove sta
const gira = (P) => P.map(([x, y]) => { const c = Math.cos(ALZA), s = Math.sin(ALZA), a = x - PERNO[0], b = y - PERNO[1]; return [PERNO[0] + a * c - b * s, PERNO[1] + a * s + b * c]; }), px = (P) => P.map(([x, y]) => [x * SCALA + QUI[0], y * SCALA + QUI[1]]);
// una curva che passa per tutti i punti senza fare pance (Catmull-Rom, presa con la radice delle distanze)
function curva(P, n = 14) {
  const R = [], m = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], d = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]))), N = P.length;
  for (let i = 0; i < N - 1; i++) { const p1 = P[i], p2 = P[i + 1], p0 = i ? P[i - 1] : [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]], p3 = i + 2 < N ? P[i + 2] : [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]], t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3); for (let k = 0; k < n; k++) { const t = t1 + (t2 - t1) * k / n, A = m(p0, p1, t / t1), B = m(p1, p2, (t - t1) / (t2 - t1)), C = m(p2, p3, (t - t2) / (t3 - t2)); R.push(m(m(A, B, t / t2), m(B, C, (t - t1) / (t3 - t1)), (t - t1) / (t2 - t1))); } }
  R.push(P[N - 1]); return R;
}
// il contorno, dal basso a sinistra (la schiena) su per la nuca, la testa, il viso, la gola, e giù per il petto
export const CONTORNO = (() => {
  const V = gira(VISO), T = gira([...CAPELLI, ...NODO]), g = V[V.length - 1], n = T[T.length - 1], da = (p, L) => L.map(([x, y]) => [p[0] + x, p[1] + y]), collo = [g, ...da(g, [[-6.5, 5.6], [-10.4, 13], [-11.2, 21], [-11.0, 28]])], b = collo[collo.length - 1];
  const petto = [b, ...da(b, [[1.5, -1.2], [5.2, -1.6], [9.4, 0.8], [11.8, 5.6], [13.6, 11.5], [18.5, 19.5], [24.6, 31], [28.8, 45], [30.6, 61], [33.8, 80], [38.5, 105]])], spalle = [n, ...da(n, [[2.0, 6], [2.4, 12.5], [-0.4, 15.0], [-5.4, 16.2], [-9.6, 20.0], [-14.5, 26.5], [-25, 35], [-36.5, 46], [-44.5, 61], [-48.6, 79], [-53.6, 98], [-61, 121]])];
  return px([...curva(spalle.reverse()), ...curva(T.slice().reverse()).slice(1), ...curva(V).slice(1), ...curva(collo).slice(1), ...curva(petto).slice(1)]);
})();
export const lungo = (() => { const d = [0]; for (let i = 1; i < CONTORNO.length; i++) d.push(d[i - 1] + Math.hypot(CONTORNO[i][0] - CONTORNO[i - 1][0], CONTORNO[i][1] - CONTORNO[i - 1][1])); return d; })();

// ogni ciocca d'oro comincia dove esce dal contorno: la radice, che sta dentro i capelli, non si disegna
const interno = (x, y) => { const P = [...CONTORNO, [CONTORNO[CONTORNO.length - 1][0] + 40, 1400], [-400, 1400]]; let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) s = !s; return s; };
export const ORLO = CIOCCHE.map(([P]) => { const c = px(curva(gira(P), 10)), k = c.findIndex(([x, y]) => !interno(x, y)); return k > 1 ? c.slice(k - 1) : c; }), DOPO = [64.9, 65.0, 63.7, 63.6, 63.9, 63.8];      // le ciocche sulla fronte si accendono quando la riga è arrivata lì, quelle sulla nuca prima

// la sagoma piena, bianca su niente: la sua trasparenza è la maschera di tutto quello che sta dentro
export function maschera() {
  const c = Object.assign(document.createElement('canvas'), { width: W0, height: 1080 }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); CONTORNO.forEach(([X, Y], i) => (i ? x.lineTo(X, Y) : x.moveTo(X, Y))); x.lineTo(CONTORNO[CONTORNO.length - 1][0] + 40, 1400); x.lineTo(-400, 1400); x.closePath(); x.fill();
  ciocche(x); return c;
}
export function ciocche(x) { for (const [P, g] of CIOCCHE) { const C = px(curva(gira(P), 24)); x.strokeStyle = x.fillStyle; x.lineCap = 'round'; for (let i = 1; i < C.length; i++) { x.lineWidth = 2 * (g * (1 - (i - 0.5) / (C.length - 1)) ** 0.8 * 0.95 + 0.15); x.beginPath(); x.moveTo(...C[i - 1]); x.lineTo(...C[i]); x.stroke(); } } }      // tratti e non palline: da vicino le palline facevano una collana
// le stelle di dentro: sparse a caso ma mai troppo vicine, una per volta. Il colore dice di che atomo è
const dado = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function semina(c, { quante = [44, 150, 580], ferro = [500, 930] } = {}) {
  const W = c.width, H = c.height, D = c.getContext('2d').getImageData(0, 0, W, H).data, r = dado(2027), pieno = (x, y) => x >= 0 && y >= 0 && x < W && y < H && D[((y | 0) * W + (x | 0)) * 4 + 3] > 250, buono = (x, y, m) => { for (let i = 0; i < 16; i++) { const X = x + m * Math.cos(i * Math.PI / 8), Y = y + m * Math.sin(i * Math.PI / 8); if (X >= 0 && Y < H && !pieno(X, Y)) return false; } return pieno(x, y); }, L = [];      // `m`: quanto lontano dal bordo, perché l'alone di una stella non esca dal profilo
  // poche grandi, parecchie medie, tante piccole, come in un cielo vero: prima si mettono le grandi, lontane fra loro
  for (const [quanti, via, r0, r1, orlo] of [[quante[0], 74, 3.3, 4.6, 30], [quante[1], 38, 1.9, 3.1, 17], [quante[2], 17, 0.9, 1.8, 7]]) for (let k = 0, n = 0; k < 40000 && n < quanti; k++) { const x = r() * W, y = r() * H; if (!buono(x, y, orlo)) continue; const m = via * (0.8 + 0.4 * r()); if (L.some((q) => Math.abs(q.x - x) < m && (q.x - x) ** 2 + (q.y - y) ** 2 < m * m * (q.r > 3.2 ? 0.5 : 1))) continue; L.push({ x, y, r: lerp(r0, r1, r()) }); n++; }
  const AZOTO = [0.62, 0.42, 1.0], BIANCA = [0.86, 0.91, 1.0]; for (const q of L) { const a = r(); q.fase = r() * 6.28; q.batte = lerp(0.5, 1.4, r()); q.a = r(); [q.chi, q.c] = a < 0.62 ? ['h', BIANCA] : a < 0.865 ? ['o', COLORI.ossigeno] : a < 0.985 ? ['c', COLORI.carbonio] : ['n', AZOTO]; }
  const [fx, fy] = ferro, cuore = L.reduce((m, q) => (Math.hypot(q.x - fx, q.y - fy) < Math.hypot(m.x - fx, m.y - fy) ? q : m)); cuore.chi = 'fe'; cuore.c = COLORI.ferro; cuore.r = 4.6; cuore.a = 1; return L;
}
// il programma: il buio di dentro, e la nebbia d'oro che ci affiora (un fotogramma del film del Big Bang), più chiara verso il centro del petto e della testa
const DENTRO = TESTA_F + `in vec2 px; uniform sampler2D uMask, uNebbia; uniform vec4 uB, uN, uP; void main() { vec2 p = px - uP.xy, u = p / vec2(${W0}.0, 1080.0); float m = textureLod(uMask, u, 0.0).a, chiuso = mix(uB.x, uB.z, smoothstep(880.0, 560.0, p.y)), f = mix(textureLod(uMask, u, 5.0).a, textureLod(uMask, u, 6.0).a, 0.5); vec3 n = textureLod(uNebbia, uN.xy + u * uN.zw, 0.0).rgb; esce = vec4((vec3(0.0009, 0.0012, 0.0030) * chiuso + n * vec3(1.0, 0.92, 0.8) * uB.y * smoothstep(0.35, 1.0, f)) * m, m * chiuso); }`;

export async function busto(M, nebbia) {
  const c = maschera(), stelle = semina(c), mask = M.immagine(c, { colori: false }); M.programma('busto', null, DENTRO);
  // che cosa succede, e quando (secondi del video)
  return (t) => {
    const c0 = dolce((t - 42.5) / 2.8); if (c0 <= 0) return; const vetro = dolce((t - 61.9) / 5.0), ferma = Math.sin((t - 42) * 2 * Math.PI / 4.6), P = [lerp(-26, 0, dolce((t - 42.5) / 3.6)), 1.5 * ferma], neb = 0.5 * (dolce((t - 49.3) / 1.35) * (1 - dolce((t - 51.9) / 1.7))) ** 2;      // «in quella nebbia»
    M.riquadro('busto', { uMask: mask, uNebbia: nebbia, uB: [c0 * 0.985, neb, c0 * lerp(0.985, 0.34, vetro), 0], uN: [0.12 + 0.004 * (t - 50), 0.1, 0.42, 0.8], uP: [...P, 0, 0] }, [P[0], P[1], W0, 1080]);
    const quando = (q) => (q.chi === 'h' ? 46.3 + 3.0 * q.a : q.chi === 'fe' ? 58.1 : (q.chi === 'o' ? 54.8 : 55.6) + 2.7 * q.a), L = [];
    const colorate = dolce((t - 54.6) / 2.4); for (const q of stelle) { const a = dolce((t - quando(q)) / 0.8); if (a <= 0) continue; const h = q.chi === 'h', lampo = 1 + 0.9 * Math.exp(-(((t - quando(q) - 0.55) / 0.3) ** 2)), v = a * lampo * (1 + 0.16 * Math.sin(t * q.batte * 2 + q.fase)) * lerp(0.34, 1.05, clamp((q.r - 0.9) / 2.9, 0, 1)) * (h ? lerp(1, 0.62, colorate) : 1.25) * lerp(1, 0.85, vetro), x = q.x + P[0], y = q.y + P[1], R = h ? q.r : q.r * 1.12; L.push({ P: [[x, y, R, v], [x + 0.02, y, R, v]], colore: q.c, alone: h ? 0.26 : 0.42, largo: h ? 1.2 + R * 1.5 : 2 + R * 2.1 }); }
    if (L.length) M.fili(L, { unito: false });
    // il contorno: la riga d'oro parte dalla schiena e arriva al petto, con la sua luce in punta
    const k = dolce((t - 62.2) / 4.3); if (k > 0) {
      const l = lungo[lungo.length - 1] * k, C = []; let i = 0; for (; i < CONTORNO.length && lungo[i] <= l; i++) C.push([CONTORNO[i][0] + P[0], CONTORNO[i][1] + P[1], 3.4, 1]); if (i < CONTORNO.length && i) { const u = (l - lungo[i - 1]) / (lungo[i] - lungo[i - 1]); C.push([lerp(CONTORNO[i - 1][0], CONTORNO[i][0], u) + P[0], lerp(CONTORNO[i - 1][1], CONTORNO[i][1], u) + P[1], 3.4, 1]); }
      const Z = CIOCCHE.map(([c], i) => ({ c: ORLO[i], q: dolce((t - DOPO[i]) / 1.2) })).filter((z) => z.q > 0).map(({ c, q }) => { const n = Math.max(2, Math.round(c.length * q)); return { P: c.slice(0, n).map(([x, y], i) => [x + P[0], y + P[1], lerp(2.2, 1.1, i / c.length), 0.75 * (1 - 0.7 * i / c.length)]), alone: 0.07 }; });
      if (C.length > 1) { M.fili([{ P: C, alone: 0.12 }]); if (Z.length) M.fili(Z); const [x, y] = C[C.length - 1], q = dolce((t - 62.2) / 0.5) * (1 - dolce((k - 0.94) / 0.06)); if (q > 0) { M.lume(x, y, 54, { colore: [1, 0.78, 0.42], quanto: 0.8 * q, cuore: 1, alone: 0.4, velo: 0.05 }); M.disco(x, y, 6, [1, 0.8, 0.45], q); } }
    }
  };
}
