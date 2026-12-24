// Stelle di neutroni, supernova e quasar: i numeri e la fisica, senza il disegno (che sta in neutroni.js, supernova.js, quasar.js e ha bisogno del motore grafico). Così il catalogo, i nomi sullo schermo e le prove li usano da soli.
import { DEG, TAU, AU, clamp, smoothstep, vnorm, vcross, vdot, vscale, vadd } from './util.js';
import { RS_SOLE, assi } from './buchidati.js';

const C = 299792.458, LY = 9.4607e12, H = Math.log;                       // km/s, km

// ------------------------------------------------------------------------------------------------ stelle di neutroni
// M: masse solari; R: raggio all'equatore (km); P: secondi per giro; giro: secondi per giro sullo schermo (uguale a P dove si può mostrare il tempo vero)
// asse: [inclinazione dell'asse di rotazione rispetto a noi, angolo di posizione sul cielo]; mag: di quanto l'asse magnetico è inclinato su quello di rotazione (gradi)
// T: milioni di gradi della superficie [equatore magnetico, poli]; macchie: [colatitudine, longitudine, raggio, temperatura] in gradi e milioni di gradi; B: tesla
export const NEUTRONI = {
  // la mappa della NASA (NICER, Riley e altri 2019): due macchie nello stesso emisfero, quello che non guardiamo; la seconda è un arco. L'asse del campo lontano è quello che unisce le due macchie
  j0030:         { M: 1.34, R: 12.71, P: 0.00486545, giro: 9, asse: [54, 40], mag: 70, T: [0.42, 0.5], macchie: [[127.8, 0, 4.6, 1.3], [166.7, 180, 26, 1.3, 'arco']], B: 2e4, cariche: true, fascio: 0.75 },
  'crab-pulsar': { M: 1.4, R: 12, P: 0.0338, giro: 3.2, asse: [61.3, 124], mag: 64, T: [0.9, 1.9], macchie: [[0, 0, 5, 2.6, 'polo']], B: 3.8e8, fascio: 1.25 },
  'vela-pulsar': { M: 1.4, R: 12, P: 0.08933, giro: 4, asse: [63.6, 130.6], mag: 58, T: [0.45, 0.9], macchie: [[0, 0, 4, 1.7, 'polo']], B: 3.4e8, fascio: 1.05 },
  psr1748ad:     { M: 1.4, R: 13.6, P: 0.00139595, giro: 2.4, asse: [80, 60], mag: 68, T: [0.5, 0.8], macchie: [[0, 0, 14, 1.5, 'polo']], B: 2e4, fascio: 0.8 },
  psr1919:       { M: 1.4, R: 12, P: 1.3373, giro: 1.3373, asse: [47, 35], mag: 45, T: [0.16, 0.26], macchie: [[0, 0, 2.2, 1.2, 'polo']], B: 1.4e8, fascio: 1 },
  sgr1806:       { M: 1.4, R: 12, P: 7.55, giro: 7.55, asse: [62, 75], mag: 33, T: [3.5, 8], macchie: [[0, 0, 13, 9, 'polo']], B: 2e11, crepe: 1, luce: 0.5, fascio: 0.45, torto: 1.1 },
  geminga:       { M: 1.4, R: 12, P: 0.2371, giro: 5, asse: [72, 141], mag: 20, T: [0.3, 0.55], macchie: [[0, 0, 3, 1.9, 'polo']], B: 1.6e8, fascio: 0.9 },
};
export const rsStella = (d) => d.M * RS_SOLE;                             // km
export const compatta = (d) => rsStella(d) / d.R;                         // raggio dell'orizzonte che avrebbe / raggio della stella
export const vEquatore = (d) => TAU * d.R / d.P / C;                      // velocità dell'equatore, in velocità della luce
export const cilindro = (d) => C * d.P / TAU / d.R;                       // a quanti raggi la rotazione toccherebbe la velocità della luce
// di quanto è schiacciata ai poli (Morsink e altri 2007): il raggio è R (1 + o cos²θ), con θ dall'asse
export const schiaccia = (d) => { const w = (TAU / d.P) ** 2 * d.R ** 3 / (0.5 * rsStella(d) * C * C), x = 0.5 * compatta(d); return w * (-0.788 + 1.03 * x); };
export const visibile = (x) => (1 - Math.cos(Math.acos(1 - 1 / (1 - x)))) / 2;      // la parte della superficie che si vede, da lontano (senza gravità sarebbe metà)

// La luce attorno a una sfera, in formula chiusa (Beloborodov 2002, precisa entro l'uno per cento per queste stelle). Unità: il raggio della stella; x = orizzonte / raggio; D = distanza di chi guarda.
// Un raggio lascia il punto a distanza r con un angolo α dalla verticale: 1 − cos α = (1 − cos ψ)(1 − x/r), con ψ l'angolo fra quel punto e la direzione in cui il raggio va a finire
const psi = (c, a) => Math.acos(clamp(1 - (1 - c) / a, -1, 1));
const peri = (b, x) => (x < 1e-6 ? b : 1.1547005 * b * Math.cos(Math.acos(clamp(-2.598076 * x / b, -1, 1)) / 3));      // la minima distanza dal centro
export function giroLuce(s, r, x, D) {                                    // s: cos α, negativo se il raggio passa dietro al centro prima di arrivare a r
  const b = r * Math.sqrt(Math.max(0, 1 - s * s)) / Math.sqrt(1 - x / r), aD = 1 - x / D, qD = Math.min(1, b * Math.sqrt(aD) / D), pD = psi(Math.sqrt(1 - qD * qD), aD), pr = psi(Math.abs(s), 1 - x / r);
  if (s >= 0) return [pr - pD, b]; const p = peri(b, x); return [2 * psi(0, 1 - x / Math.max(p, 1.5001 * x + 1e-9)) - pr - pD, b];
}
// da chi guarda: a che angolo dal centro della stella si vede un punto a r raggi, girato di fi rispetto a noi; e se la stella lo copre
export function vistoDa(r, fi, x, D) {
  let a = -0.9999, c = 1; for (let i = 0; i < 40; i++) { const m = (a + c) / 2; if (giroLuce(m, r, x, D)[0] > fi) a = m; else c = m; }
  const s = (a + c) / 2, b = giroLuce(s, r, x, D)[1]; return { ang: Math.asin(Math.min(1, b * Math.sqrt(1 - x / D) / D)), nascosto: s < 0 && b < 1 / Math.sqrt(1 - x) };
}
export const bordo = (x, D) => Math.asin(Math.min(1, Math.sqrt(1 - x / D) / Math.sqrt(1 - x) / D));       // l'angolo a cui appare il bordo della stella

// ------------------------------------------------------------------------------------------------ supernova 1987A
// T = giorni dal crollo del nucleo, visti dalla Terra (i neutrini arrivarono il 23 febbraio 1987 alle 7:35 di Greenwich). a = raggio dell'anello interno, la misura di tutto il resto
export const SN = {
  jd0: 2446849.816, a: 6.3e12, R0: 3.2e7, asse: [43, 172],                 // asse degli anelli: verso di noi e verso sud, quindi il bordo nord è il più vicino
  anelli: [[1, 0], [2.2, 1.6], [2.2, -1.6]],                               // raggio, altezza lungo l'asse (in a): quello esterno a sud è davanti, quello a nord è dietro
  gas: 2600, largo: 3700,                                                  // km/s: i resti dell'interno della stella, e fin dove si vedono
};
export const GIORNI_A = SN.a / C / 86400;                                  // giorni che la luce impiega per andare dalla stella all'anello: 243
// quando si vede accendersi, dalla Terra, un punto p (in a, con e = direzione della Terra): il lampo ci deve arrivare, e poi la sua luce deve arrivare a noi. Chi sta dalla nostra parte si accende prima
export const accende = (p, e) => (Math.hypot(...p) - vdot(p, e)) * GIORNI_A;
// la superficie luminosa della palla di fuoco: giorni, raggio (miliardi di km), temperatura (K). Dai colori e dalla luminosità misurati nel 1987
const FOTO = [[0.115, 0.032, 60000], [0.2, 0.26, 34000], [0.5, 0.85, 20000], [1, 1.5, 14000], [2, 2.3, 10500], [5, 3.6, 7200], [10, 4.8, 6000], [20, 6.4, 5600], [40, 9.2, 5400], [60, 11.6, 5250], [87, 13.5, 5000], [105, 13.2, 4750], [130, 10.5, 4400], [180, 6, 4000]];
export function palla(T) {                                                  // { R in km, K }
  if (T < FOTO[0][0]) return { R: SN.R0, K: 16000 + 40000 * smoothstep(0.1, 0.115, T) }; const L = FOTO; let i = 0; while (i < L.length - 2 && L[i + 1][0] < T) i++;
  const [a, r, k] = L[i], [b, s, q] = L[i + 1], f = clamp(H(T / a) / H(b / a), 0, 1); return { R: 1e9 * Math.exp(H(r) + f * H(s / r)), K: Math.exp(H(k) + f * H(q / k)) };
}
// quanta luce manda in tutto, rispetto al massimo di maggio 1987: poi è il cobalto radioattivo, che dimezza ogni 77 giorni; dopo qualche anno resta il titanio, e dal 2001 i raggi X dell'anello riaccendono il gas
export const splende = (T) => (T < 0.1 ? 6e-4 : T < 130 ? (palla(T).R / 1.35e10) ** 2 * (Math.min(palla(T).K, 30000) / 5000) ** 4 : 0.42 * Math.exp(-(T - 130) / 111.3) + 4e-5 + 1.2e-4 * smoothstep(5000, 11000, T));
// fin dove è arrivato il fronte d'urto (in raggi dell'anello): prima corre a un decimo della luce, poi incontra il gas attorno alla stella, nel 1995 tocca l'anello, dal 2013 lo ha superato (misure radio e X)
export function urtoSN(T) { const L = [[0, 0], [1100, 0.46], [1500, 0.72], [5800, 1], [14500, 1.2], [40000, 1.6]]; let i = 0; while (i < L.length - 2 && L[i + 1][0] < T) i++; const [a, r] = L[i], [b, s] = L[i + 1]; return Math.max(0.01, r + (s - r) * (T - a) / (b - a)); }
// La stessa storia su una riga lunga 1: i minuti del crollo e i decenni di oggi hanno bisogno di passi diversi
const TAPPE = [[0, -20], [0.07, 0], [0.115, 0.1], [0.2, 1], [0.3, 10], [0.41, 87], [0.48, 150], [0.6, 450], [0.7, 2000], [0.81, 5000], [0.9, 8300]];
const arco = (oggi) => [...TAPPE, [1, Math.max(oggi, 8400)]], pezzo = (L, k, x) => { let i = 0; while (i < L.length - 2 && L[i + 1][k] < x) i++; return [L[i], L[i + 1]]; };
export function giornoDa(u, oggi) { const [[a, s], [b, t]] = pezzo(arco(oggi), 0, u), f = clamp((u - a) / (b - a), 0, 1); return s > 0 ? s * Math.pow(t / s, f) : s + (t - s) * f; }
export function rigaDa(T, oggi) { const [[a, s], [b, t]] = pezzo(arco(oggi), 1, T); return clamp(a + (b - a) * (s > 0 ? H(Math.max(T, 1e-9) / s) / H(t / s) : (T - s) / (t - s)), 0, 1); }
// da quanto lontano guardarla (km): si parte accanto alla stella, si arretra davanti alla palla di fuoco, e in pochi mesi ci si porta dove stanno gli anelli
export function distanzaSN(T, largo = 7.6) {
  const vicino = Math.hypot(9 * SN.R0, 4.4 * palla(Math.min(T, 105)).R * (T > 0.1 ? 1 : 0)), f = smoothstep(H(100), H(330), H(Math.max(T, 1))); return Math.exp(H(vicino) + f * H(largo * SN.a / vicino));
}

// ------------------------------------------------------------------------------------------------ quasar
// M: masse solari (GRAVITY 2018); asse: il getto punta quasi verso di noi (10 gradi), a sud-ovest; nubi e toro in parsec; getto: lunghezza in parsec (300.000 anni luce); anni: quanti ne passano ogni secondo
export const PC_KM = 3.0856775814913673e13;
export const QUASAR = { '3c273': { M: 3e8, asse: [10, 222], nubi: 0.12, polvere: 0.756, toro: 3, getto: 92000, anni: 4, vista: { k: 6.6, yaw: 0.7, pitch: 0.82 } } };
export const vKeplero = (d, r) => Math.sqrt(4.4985e-15 * d.M / r) * 977792.2;      // km/s, a r parsec dal centro
