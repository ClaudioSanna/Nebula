// Il quadro e le sue dodici galassie: Einstein che vuole tenerlo fermo, le galassie che gli danno torto, il numero che torna, Parmenide, e l'universo di Hoyle, che si allarga e resta uguale.
// Una cosa vale per tutto il capitolo: la galassia d'oro è la nostra, ed è il punto fermo. Quando lo spazio si allarga o si stringe cambiano le distanze da lei, mai la grandezza delle galassie.
// I secondi sono quelli del capitolo: ogni pezzo di voce ha il suo posto scritto in origini.mjs, e qui si seguono quelle parole.
import { pista, dolce, morbido, fra } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
export const Q0 = { x: 1240, y: 520, w: 1160, h: 652.5, angolo: 0 };
// una curva che parte e arriva ferma
export const piano = (P) => { const n = P.length - 1; return pista([[P[0][0] - 0.02, P[0][1]], ...P, [P[n][0] + 0.02, P[n][1]]]); };
// dove stanno (in parti del quadro, dal centro), quanto sono grandi, come sono girate nello spazio; `va`: di quanti gradi al secondo ruotano su sé stesse, con le braccia che restano indietro
export const GAL = [
  { u: -0.095, v: 0.035, r: 104, tipo: 0, rollio: -18, incl: 38, giro: 0.2, va: 3.0 }, { u: -0.385, v: -0.27, r: 96, tipo: 1, rollio: 30, incl: 24, giro: 1.1, va: 2.6 },
  { u: -0.135, v: -0.325, r: 92, tipo: 2, rollio: 24, incl: 81, giro: 0.3, va: 3.2 }, { u: 0.125, v: -0.25, r: 98, tipo: 3, rollio: -35, incl: 35, giro: 0.7, va: 2.4 },
  { u: 0.375, v: -0.315, r: 78, tipo: 4, rollio: 0, incl: 20, giro: 0, va: 0 }, { u: 0.385, v: 0.03, r: 108, tipo: 5, rollio: 10, incl: 18, giro: 2.0, va: 2.2 },
  { u: -0.365, v: 0.07, r: 92, tipo: 6, rollio: -9, incl: 79, giro: 0, va: 3.0 }, { u: 0.15, v: 0.075, r: 82, tipo: 7, rollio: 15, incl: 26, giro: 0.5, va: 3.4 },
  { u: 0.255, v: 0.36, r: 112, tipo: 8, rollio: 22, incl: 71, giro: 1.5, va: 2.6 }, { u: -0.405, v: 0.36, r: 70, tipo: 9, rollio: -20, incl: 35, giro: 0.9, va: 2.8 },
  { u: 0.03, v: 0.345, r: 78, tipo: 10, rollio: -25, incl: 48, giro: 0.2, va: 3.0 }, { u: -0.2, v: 0.345, r: 84, tipo: 11, rollio: 38, incl: 57, giro: 1.9, va: 3.2 },
];
const D = GAL.map((g) => [(g.u - GAL[0].u) * Q0.w, (g.v - GAL[0].v) * Q0.h]), G0 = [Q0.x + GAL[0].u * Q0.w, Q0.y + GAL[0].v * Q0.h], C0 = [Q0.x - G0[0], Q0.y - G0[1]];
// l'orologio delle rotazioni: si ferma con Parmenide (53,2), riparte con Hoyle (61,3). Dal secondo 126 va indietro a contare da 163: così gli ultimi secondi del capitolo sono, fotogramma per fotogramma, quelli dell'inizio
const giri = (() => { const A = pista([[0, 0], [46, 46], [48, 48], [53.2, 50.3], [61.3, 50.3], [63.3, 51.3], [66, 54], [102, 90], [104, 92]]); return (t) => (t > 115 ? t - 163 : A(t)) * Math.PI / 180; })();
const gira = (g, t) => g.giro - g.va * giri(t);

// ------------------------------------------------------------------------------------------- Hoyle: un flusso che non finisce. Undici galassie escono, undici nascono, e in fondo ognuna sta dov'era la prima volta.
// Il quadro riparte quando la voce dice il suo nome (61,3), prima piano, poi più in fretta: fra le galassie si apre il vuoto, e lì nascono quelle nuove, una per ogni nota della scala che sale sempre (colonna.mjs).
// Chi nasce, quando e dove è stato cercato a parte, in modo che nessuna ne tocchi un'altra e che il quadro non si svuoti mai (se ne vedono sempre almeno nove e mezzo su dodici): la voce dice «resta sempre uguale», e si deve vedere. `SCARTO` è di quanto il punto di nascita si sposta dalla strada dritta (in pixel), `VA` quanto ognuna corre più o meno delle altre
const HA = 61.3, HB = 79, HN = 2000, HL = Math.log(2.95), VA = [0, 0.02, 0.16, -0.04, -0.02, 0.1, 0.01, 0.02, -0.1, 0.03, -0.16, -0.23];
const NASCE = [0, 72.035, 71.435, 74.435, 69.635, 70.835, 69.035, 73.835, 73.235, 70.235, 72.635, 75.035], SCARTO = [[0, 0], [-46, -183], [48, -131], [-25, -158], [-113, -171], [-46, -18], [-45, -113], [-38, -106], [-24, 66], [-134, 66], [-85, 110], [-13, 29]];
const HF = [0]; for (let i = 1; i <= HN; i++) { const t = HA + (HB - HA) * (i - 0.5) / HN; HF.push(HF[i - 1] + (0.22 + 0.78 * dolce((t - 68.4) / 5)) * dolce((t - HA) / 1.6) * dolce((HB - t) / 2.9)); }
const corso = (t) => { const u = clamp((t - HA) / (HB - HA), 0, 1) * HN, i = Math.min(HN - 1, u | 0); return lerp(HF[i], HF[i + 1], u - i) / HF[HN]; };
function hoyle(t) {
  const p = corso(t), L = [], semi = []; L.push({ i: 0, dx: 0, dy: 0, k: 1, luce: 1 });
  for (let i = 1; i < 12; i++) {
    const s = Math.exp(HL * p * (1 + VA[i])); if (p < 1) L.push({ i, dx: D[i][0] * s, dy: D[i][1] * s, k: 1, luce: 1 });
    const e = t - NASCE[i]; if (e <= 0) continue; const z = Math.exp(HL * (p - 1)), b = corso(NASCE[i]), o = 1 - dolce((p - b) / (1 - b)), dx = D[i][0] * z + SCARTO[i][0] * o, dy = D[i][1] * z + SCARTO[i][1] * o; L.push({ i, dx, dy, k: 0.1 + 0.9 * dolce(e / 2.3), luce: dolce(e / 1.6) }); semi.push({ dx, dy, q: liscio(0, 0.45, e) * (1 - liscio(0.5, 2.5, e)) });
  }
  return { L, semi };
}

// ------------------------------------------------------------------------------------------- il quadro, istante per istante
const allarga = piano([[19.3, 1], [21.15, 1.17], [23.1, 0.85], [24.6, 0.865], [26.95, 1]]);      // le equazioni: o si allarga, o si stringe. Poi il numero di Einstein rimette tutto al suo posto
const fugge = piano([[31.5, 0], [33.4, 0.36], [36, 0.6], [39.2, 0.76], [41.4, 1.02], [42.6, 1.5], [43.6, 2.4], [44.6, 3.4]]);      // le galassie gli danno torto: se ne vanno, e da 40 in poi sempre più in fretta (è un logaritmo)
const scende = piano([[21.7, 0], [24, 32], [26.85, 100]]), torna = piano([[39, 0], [44.4, -100]]), apre = piano([[38.9, 0], [40.6, 0.05], [41.7, 0.2], [42.5, 0.5], [43.2, 0.98], [43.9, 1.6]]);      // `apre`: quanto si allarga il quadro intero con la sua cordicella (anche questo un logaritmo)
const molle = pista([[24.3, 54], [25.3, 54], [26, 30], [26.85, 0], [26.9, 0], [31.5, 0], [31.6, 0], [33.3, 44], [35.9, 44], [36, 43.9], [37.02, 0], [37.1, 0]]), filoLuce = pista([[24, 1], [31.5, 1], [31.6, 1], [33.2, 0.26], [36.1, 0.26], [36.2, 0.26], [37.05, 1.25], [37.2, 1.25], [38.8, 1], [38.9, 1]]);
const OCCHI = [[-130, -Q0.h / 2], [130, -Q0.h / 2]];      // rispetto al centro del quadro
// il chiodo sta fermo nel muro mentre il quadro scivola; quando tutto si allarga, se ne va anche lui
const chiodo = (t) => { const k = Math.exp(apre(t)), y = G0[1] + 100; return [G0[0] + (Q0.x - G0[0]) * k, y + torna(t) + (80 - y) * k]; };
export function stato(t) {
  if (t >= 45.3) { const q = { ...Q0 }, di = dolce((t - 46.5) / 2.2); return { q, g: G0, e: 1, k: 1, filo: di, altre: (i) => (t > 61 ? 1 : dolce((t - 46.9 - 0.13 * i) / 1.7)), pieno: di, aperto: 1 - di, corda: 0 }; }
  const k = Math.exp(apre(t)), x = G0[0], y = G0[1] + scende(t) + torna(t), q = { x: x + C0[0] * k, y: y + C0[1] * k, w: Q0.w * k, h: Q0.h * k, angolo: 0 }, e = allarga(t) * Math.exp(fugge(t)); return { q, g: [x, y], e: e * k, k, filo: 1, altre: () => 1, pieno: 1 - dolce((t - 44.2) / 1.1), aperto: t > 44.2 ? 1 : 0, corda: dolce((t - 23.9) / 0.35) };      // dal secondo 44,2 il fondo di un quadro cinque volte più grande dello schermo sfuma in quello dello schermo intero
}
// le galassie lontane: piccole, deboli, arrossate. Compaiono mentre le vicine sono già uscite (si guarda più in fondo: è così che nel 1998 si è visto che l'espansione accelera), e poi scappano anche loro, sempre più in fretta
const LONTANE = (() => { let s = 77; const ca = () => ((s = (s * 16807) % 2147483647) / 2147483647), L = [], LI = [1, 3, 5, 7, 8, 10, 11, 2, 9]; for (let k = 0; k < 6000 && L.length < 24; k++) { const x = lerp(-455, 675, ca()), y = lerp(-335, 290, ca()), r = 9 + 15 * ca() ** 1.7; if (Math.hypot(x, y) < 150 || Math.hypot(x - 595, y - 55) < 120 || L.some((g) => Math.hypot(g.x - x, g.y - y) < 96)) continue; const q = (24 - r) / 15; L.push({ x, y, r, tipo: LI[Math.floor(ca() * LI.length)], rollio: 360 * ca(), incl: 15 + 58 * ca(), giro: 6.28 * ca(), luce: lerp(0.8, 0.5, q), tinta: [1.05 + 0.15 * q, 0.95 - 0.1 * q, 1 - 0.28 * q], nasce: 36.3 + 2.1 * ca() }); } return L; })();
const quanto = (t) => Math.exp(fugge(t) - fugge(39.2)), lontane = (t, s) => (t < 36.2 || t > 45.2 ? [] : LONTANE.map((g) => ({ ...g, x: s.g[0] + g.x * quanto(t), y: s.g[1] + g.y * quanto(t), luce: g.luce * dolce((t - g.nasce) / 1.3) })).filter((g) => g.luce > 0.004));
const posto = (s, p) => [s.q.x + p[0] * s.k, s.q.y + p[1] * s.k], rimbalzo = (t) => { const d = t - 26.86; return d < 0 ? 0 : 2.6 * Math.exp(-d / 0.16) * Math.sin(d * 19); }, trema = (t) => { const d = t - 37.03; return d < 0 || d > 2 ? 0 : 8 * Math.exp(-d / 0.3) * Math.sin(d * 2 * Math.PI * 6.2); };
// le dodici galassie dentro un quadro qualunque, com'erano all'inizio: serve al cinema, alla bolla, alla stanza in cima
// `k`: la misura delle galassie (di solito quella del quadro; nella bolla che cresce resta ferma, ed è il bordo che le scopre)
export function mondo(M, t, q, { luce = 1, forte = 1, k = q.h / Q0.h } = {}) { if (luce > 0.002) M.galassie(GAL.map((g) => ({ ...g, x: q.x + g.u * Q0.w * k, y: q.y + g.v * Q0.h * k, r: g.r * k, giro: gira(g, t), luce })), q, forte); }
function galassie(M, t, s) {
  const E = []; let semi = []; if (t > HA && t < HB + 0.05) { const h = hoyle(t); for (const { i, dx, dy, k, luce } of h.L) E.push({ ...GAL[i], x: s.g[0] + dx, y: s.g[1] + dy, r: GAL[i].r * k, giro: gira(GAL[i], t), luce }); semi = h.semi; }
  else E.push(...lontane(t, s)), GAL.forEach((g, i) => E.push({ ...g, x: s.g[0] + D[i][0] * s.e, y: s.g[1] + D[i][1] * s.e, giro: gira(g, t), luce: i ? s.altre(i) : 1 }));
  const q = s.aperto > 0 ? M.TUTTO : s.q; M.galassie(E.filter((g) => Math.abs(g.x - q.x) < q.w / 2 + g.r * 1.4 && Math.abs(g.y - q.y) < q.h / 2 + g.r * 1.4), q); for (const z of semi) M.lume(s.g[0] + z.dx, s.g[1] + z.dy, 46, { colore: [0.8, 0.88, 1], quanto: 1.3 * z.q, cuore: 1, alone: 0.3, velo: 0.04 });
}
// la cordicella: esce dal chiodo, scende ai due occhielli, e quando il quadro ci si appende si tende. Lenta com'è all'inizio pende fino ad appoggiarsi sul bordo, mai più giù
function corda(t, s) {
  const n = chiodo(t), v = trema(t) * s.k, giu = rimbalzo(t) * s.k; return { chiodo: n, luce: filoLuce(t), fino: morbido((t - 24.25) / 1.05), fili: [[OCCHI[0], -1], [OCCHI[1], 1]].map(([o, lato]) => {
    const p = posto(s, o); p[1] += giu; const dx = p[0] - n[0], dy = p[1] - n[1], l = Math.hypot(dx, dy), x = 2 * molle(t) * s.k, L = 0.47 * dy, a = x / (1 + (x / L) ** 4) ** 0.25; return [n, [(n[0] + p[0]) / 2 + dy / l * v * 2 * lato, (n[1] + p[1]) / 2 + a + dx / l * v * -2 * lato], p]; }) };
}
export default () => ({
  nome: 'quadro', da: 0, a: 79.2, alone: 0.1,
  // quanto corre il punto più veloce, in pixel al fotogramma: serve a decidere quante pose fare
  corsa(t) {
    const d = 1 / 30, A = stato(t - d / 2), B = stato(t + d / 2); let m = 0; const P = (s) => [[s.q.x - s.q.w / 2, 540], [s.q.x + s.q.w / 2, 540], [1240, s.q.y - s.q.h / 2], [1240, s.q.y + s.q.h / 2], ...(s.corda ? [posto(s, OCCHI[0]), posto(s, OCCHI[1])] : []), ...D.map(([a, b]) => [s.g[0] + a * s.e, s.g[1] + b * s.e]), ...(t > 36.2 && t < 45.2 ? LONTANE.map((g) => [s.g[0] + g.x * s.v, s.g[1] + g.y * s.v]) : [])], a = P({ ...A, v: quanto(t - d / 2) }), b = P({ ...B, v: quanto(t + d / 2) });
    if (t < 45.2) a.forEach(([x, y], i) => { if (x > -30 && x < 1950 && y > -30 && y < 1110) m = Math.max(m, Math.hypot(b[i][0] - x, b[i][1] - y)); }); m = Math.max(m, Math.abs(trema(t + d / 2) - trema(t - d / 2))); if (t > HA && t < HB) m = Math.max(m, 0.4 + 720 * HL * (corso(t + d / 2) - corso(t - d / 2))); return m;
  },
  disegna(M, t) {
    const s = stato(t), c = s.corda > 0 ? corda(t, s) : null; s.q.y += rimbalzo(t) * s.k; s.g = [s.g[0], s.g[1] + rimbalzo(t) * s.k]; M.fondo(); if (s.aperto > 0.003) M.stanze([{ ...M.TUTTO, pieno: s.aperto, filo: 0 }], { solo: 1 });
    if (c) { for (const [a, b, p] of c.fili) M.corda(a, b, p, { quanto: c.luce, fino: c.fino }); M.disco(...c.chiodo, 8, [0.95, 0.78, 0.45], s.corda); }      // la cordicella sta sul muro, dietro il quadro
    M.stanze([{ ...s.q, pieno: s.pieno }], { solo: 1 }); galassie(M, t, s); if (s.filo > 0) M.stanze([{ ...s.q, filo: s.filo, pieno: 0 }], { solo: 2 }); if (c) for (const [, , p] of c.fili) M.disco(p[0], p[1], 5.5, [0.95, 0.7, 0.28], dolce((t - 25.1) / 0.3) * Math.max(0.5, Math.min(1, c.luce)));
  },
});
