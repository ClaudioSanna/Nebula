// Buchi neri: i numeri e la fisica, senza il disegno (che sta in buconero.js e ha bisogno del motore grafico). Così il catalogo e le prove li usano da soli.
import { DEG, TAU, vnorm, vcross, vscale, vadd } from './util.js';

export const RS_SOLE = 2.95325;                   // km: raggio dell'orizzonte per ogni massa solare
export const R_SOLE = 695700;                     // km: raggio del Sole

// asse: [inclinazione rispetto a noi, angolo di posizione] del disco, come lo vedremmo dalla Terra. giro: secondi per un giro del bordo interno sullo schermo
// disco: raggio interno ed esterno (in raggi dell'orizzonte), spessore (angolo), opacità, temperatura mostrata al massimo (K), forza della luce, tipo (0 sottile, 1 gas rado e caldo)
export const BUCHI = {
  sgra:    { M: 4.3e6, foto: 1.6, asse: [150, 170], giro: 9, disco: { r0: 1.15, r1: 15, h: 0.06, tau: 1.3, T: 4300, luce: 0.62, tipo: 1 }, macchie: 2, cielo: { stelle: 1.0, luce: 1.25, fascia: 1.1, tipo: 1 }, vista: { k: 25, yaw: 0.55, pitch: 0.17 } },
  m87bh:   { M: 6.5e9, foto: 3.4, asse: [163, 108], giro: 12, disco: { r0: 1.15, r1: 17, h: 0.09, tau: 1.2, T: 3500, luce: 0.6, tipo: 1 }, macchie: 0, cielo: { stelle: 0.8, luce: 0.7, fascia: 0.55, tipo: 2 }, vista: { k: 27, yaw: 2.2, pitch: 0.42 } },
  cygx1:   { M: 21.2, asse: [27.5, 40], giro: 7, disco: { r0: 3, r1: 17, h: 0.025, tau: 2.4, T: 7800, luce: 0.8, tipo: 0 }, macchie: 0, cielo: { stelle: 0.55, luce: 0.8, fascia: 0.8, tipo: 0 }, vista: { k: 27, oltre: 0.5, pitch: 0.24 },
    stella: { ua: 0.235, R: 22.3, T: 31000, P: 5.599829, e: 0.019, luce: 0.5, punto: 12, fase: 0.4, nome: 'HDE 226868' } },
  // il motore del quasar 3C 273: un disco sottile e caldissimo, che in un anno divora più di una stella come il Sole. Ci si arriva dal modello del quasar (js/quasar.js), senza cambiare luogo
  '3c273': { M: 3e8, asse: [10, 222], giro: 10, disco: { r0: 1.6, r1: 34, h: 0.02, tau: 3, T: 15000, luce: 0.62, tipo: 0 }, macchie: 0, appare: [5, 34], cielo: { stelle: 0.5, luce: 0.35, fascia: 0.25, tipo: 2 }, vista: { k: 52, yaw: 0.7, pitch: 0.3 } },
  gaiabh3: { M: 32.7, asse: [110.6, 136], giro: 0, disco: null, macchie: 0, cielo: { stelle: 0.7, luce: 1.1, fascia: 1.35, tipo: 0 }, vista: { k: 30, oltre: 0.025, pitch: 0.054, largo: [0.055, 0.02] },
    stella: { ua: 16.17, R: 4.94, T: 5200, P: 4253.1, e: 0.7291, luce: 1.6, punto: 14, fase: 0.1 } },
};
export const rs = (id) => BUCHI[id].M * RS_SOLE;                                                     // km
// quanto dura davvero un giro sul bordo interno del disco (3 raggi dell'orizzonte), in secondi
export const giroVero = (id, r = 3) => TAU * Math.sqrt(2 * r * r * r) * rs(id) / 299792.458;

// la base del disco nello spazio (equatoriale): l'asse, visto dalla Terra, è inclinato di inc gradi rispetto a chi guarda, e sul cielo punta verso l'angolo di posizione pa
export function assi(dir, inc, pa) {
  const est = vnorm(vcross([0, 0, 1], dir)), nord = vcross(dir, est), p = vadd(vscale(nord, Math.cos(pa * DEG)), vscale(est, Math.sin(pa * DEG)));
  const n = vnorm(vadd(vscale(dir, -Math.cos(inc * DEG)), vscale(p, Math.sin(inc * DEG)))), x = vnorm(vcross(n, Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
  return { n, x, y: vcross(n, x) };
}
// dove sta la stella compagna, vista dal buco nero (Keplero): direzione e distanza in unità astronomiche
export function compagna(s, ax, jd) {
  const M = TAU * (((jd - 2451545) / s.P + s.fase) % 1); let E = M; for (let i = 0; i < 12; i++) E -= (E - s.e * Math.sin(E) - M) / (1 - s.e * Math.cos(E));
  const x = Math.cos(E) - s.e, y = Math.sqrt(1 - s.e * s.e) * Math.sin(E), r = Math.hypot(x, y); return { dir: vnorm(vadd(vscale(ax.x, x / r), vscale(ax.y, y / r))), ua: s.ua * r };
}

// A che angolo dalla direzione del buco nero si vede un punto che gli sta a r raggi dell'orizzonte, dopo che la luce gli ha girato attorno di psi (stessa formula dello shader, qui con i passi più fitti).
// Più il raggio punta vicino al centro più si piega: si restringe l'intervallo per metà finché il raggio passa di lì
function dove(u0, x, psi) {
  let u = u0, v = u0 * Math.sqrt(1 - u0) * Math.cos(x) / Math.sin(x), f = 0; const g = (q) => q * (1.5 * q - 1);
  while (f < psi - 1e-9) { const h = Math.min(0.1, psi - f), a = g(u), b = g(u + 0.5 * h * v + 0.125 * h * h * a), c = g(u + h * v + 0.5 * h * h * b); u += h * v + h * h * (a + 2 * b) / 6; v += h * (a + 4 * b + c) / 6; f += h; if (u >= 1) return Infinity; if (u <= 0) return -1; }
  return u;
}
export function immagine(u0, r, psi) { let a = 1e-6, b = Math.PI - 1e-6; for (let i = 0; i < 34; i++) { const m = (a + b) / 2; if (dove(u0, m, psi) > 1 / r) a = m; else b = m; } return (a + b) / 2; }
