// La riga d'oro del capitolo «E come finirà?»: quanto è grande l'universo, da sinistra (l'inizio) a destra. In orizzontale gli anni, in verticale la grandezza; 1 è quella di oggi.
// Le curve sono calcolate, tutte sulla stessa scala. La storia e il gelo sono una formula sola, quella dell'universo piatto con le misure di oggi (materia 31 per cento, 67,7 km/s per megaparsec).
// Lo strappo è l'esempio di chi l'ha proposto, un'energia oscura che cresce (w = −1,5): la fine arriva fra ventidue miliardi di anni. Il crollo segue i numeri dello studio del 2025: al massimo 1,69 volte oggi, fra undici miliardi di anni, e la fine fra diciannove e mezzo.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
export const OGGI = [758, 650], ANNO = 48, ALTO = 150, BASE = 800, X = (t) => OGGI[0] + ANNO * t, Y = (a) => BASE - ALTO * a;
const OM = 0.31, OL = 1 - OM, TH = 977.8 / 67.7;
export const ETA = 2 / 3 / Math.sqrt(OL) * Math.asinh(Math.sqrt(OL / OM)) * TH;      // l'età di oggi, in miliardi di anni
export const gelo = (t) => (OM / OL * Math.sinh(1.5 * Math.sqrt(OL) * Math.max(0, t + ETA) / TH) ** 2) ** (1 / 3);
export const crollo = (t) => (t < 11 ? gelo(t) - (gelo(11) - 1.69) * (Math.max(t, 0) / 11) ** 4.29 : 1.69 * Math.max(0, 1 - ((t - 11) / 8.5) ** 2) ** 0.6);
// lo strappo si calcola al contrario, da quanto è grande a quando: in fondo la curva è verticale
const STRAPPO = (() => { const L = [[0, 1]], n = 3000, l = Math.log(32); let t = 0; for (let i = 0; i < n; i++) { const a = Math.exp(l * (i + 0.5) / n); t += l / n / Math.sqrt(OM * a ** -3 + OL * a ** 1.5) * TH; L.push([t, Math.exp(l * (i + 1) / n)]); } return L; })();
// una curva come spezzata di n punti alla stessa distanza uno dall'altro (sullo schermo)
export function spezza(P, n) { const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = d[d.length - 1], R = []; for (let k = 0, i = 1; k < n; k++) { const s = L * k / (n - 1); while (i < P.length - 1 && d[i] < s) i++; const q = clamp((s - d[i - 1]) / Math.max(1e-9, d[i] - d[i - 1]), 0, 1); R.push([lerp(P[i - 1][0], P[i][0], q), lerp(P[i - 1][1], P[i][1], q)]); } R.lungo = L; return R; }
const traccia = (f, a, b, n, piega = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * (piega > 0 ? (i / n) ** piega : 1 - (1 - i / n) ** -piega); return [X(t), Y(f(t))]; });
export const STORIA = spezza(traccia(gelo, -ETA, 0, 3000, 3), 150), GELO = spezza(traccia(gelo, 0, 26.2, 1200), 150), OLTRE = spezza(traccia(gelo, 26.2, 52, 1200), 60), RIP = spezza(STRAPPO.map(([t, a]) => [X(t), Y(a)]), 420), CROLLO = spezza(traccia(crollo, 0, 19.5, 3000, -3), 190);
// il punto a una parte u (0–1) di una spezzata, e il pezzo fra due parti
export const punto = (P, u) => { const k = clamp(u, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)); return [lerp(P[i][0], P[i + 1][0], k - i), lerp(P[i][1], P[i + 1][1], k - i)]; };
export const pezzo = (P, a, b) => { if (b <= a) return []; const n = P.length - 1, L = [punto(P, a)]; for (let i = Math.floor(a * n) + 1; i < b * n - 1e-6; i++) L.push(P[i]); L.push(punto(P, b)); return L; };
