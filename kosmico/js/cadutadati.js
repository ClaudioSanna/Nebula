// Il viaggio dentro un buco nero e fuori da un buco bianco, in numeri: che cosa vede chi cade, in ogni direzione. Solo conti, così si provano anche senza schermo (tools/kosmico/prova-inizio.mjs); il disegno è in iniziocaduta.js.
//  · il buco nero non ruota, e chi cade è partito da fermo, da molto lontano. Le lunghezze sono in raggi dell'orizzonte
//  · un numero solo dice a che punto si è: il tempo segnato dall'orologio di chi cade, in raggi dell'orizzonte diviso la velocità della luce (per Sagittarius A* sono 42,4 secondi). Negativo mentre si cade, zero al centro, positivo quando si esce
//  · vero, secondo Einstein: tutto ciò che si vede prima del centro. Immaginato: che al centro ci sia un rimbalzo, e che sia perfetto. Dopo, la strada è la stessa al contrario
export const RAGGIO = (w) => Math.pow(1.5 * Math.abs(w), 2 / 3), OROLOGIO = (r) => 2 / 3 * Math.pow(r, 1.5);
export const SGRA = { rs: 12.7e6, unita: 42.36 };                     // Sagittarius A*, 4,3 milioni di Soli: raggio dell'orizzonte in km, e quanti secondi ci mette la luce a percorrerlo
export const BC = 1.5 * Math.sqrt(3), D0 = 4 / 27, X0 = -2 / 3;       // il raggio che resta in orbita passa a BC; con x = 1/r - 2/3 e d = 1/b² - 4/27 l'angolo percorso dalla luce è l'integrale di dx / √(d + x² + x³)
const GX = [0.0950125098376374, 0.2816035507792589, 0.4580167776572274, 0.6178762444026438, 0.755404408355003, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499], GW = [0.1894506104550685, 0.1826034150449236, 0.1691565193950025, 0.1495959888165767, 0.1246289712555339, 0.0951585116824928, 0.0622535239386479, 0.0271524594117541];
const gauss16 = (f, a, b) => { const m = (a + b) / 2, h = (b - a) / 2; let s = 0; for (let i = 0; i < 8; i++) s += GW[i] * (f(m + h * GX[i]) + f(m - h * GX[i])); return s * h; };
// d > 0, la luce passa sotto l'orbita: da x = p a x = q. Fino a x = 1 si usa x = √d sinh s (così il punto in cui la luce rallenta attorno all'orbita non disturba), oltre y = 1/√x (così si arriva al centro, cioè a x infinito)
function sotto(d, p, q) {
  const k = Math.sqrt(d), f = (s) => { const x = k * Math.sinh(s); return k * Math.cosh(s) / Math.sqrt(d + x * x + x * x * x); }, h = (y) => 2 / Math.sqrt(1 + y * y + d * y ** 6), m = Math.min(q, 1); let t = 0;
  if (p < m) { const a = Math.asinh(p / k), b = Math.asinh(m / k), n = Math.max(1, Math.ceil((b - a) / 3)); for (let i = 0; i < n; i++) t += gauss16(f, a + (b - a) * i / n, a + (b - a) * (i + 1) / n); }
  if (q > 1) t += gauss16(h, q === Infinity ? 0 : 1 / Math.sqrt(q), 1 / Math.sqrt(Math.max(p, 1))); return t;
}
// d < 0, la luce passa fuori e a x1 torna indietro: l'angolo da x = p fino al punto più vicino
const svolta = (d) => { let x = -Math.sqrt(-d); for (let i = 0; i < 30; i++) { const f = x * x * x + x * x + d, g = 3 * x * x + 2 * x; if (!g) break; const n = x - f / g; if (Math.abs(n - x) < 1e-16) { x = n; break; } x = Math.min(-1e-12, Math.max(X0, n)); } return x; };
function sopra(p, x1) { const S = Math.acosh(Math.max(1, p / x1)), f = (s) => { const x = x1 * Math.cosh(s); return 1 / Math.sqrt((x * x + (1 + x1) * x + x1 * (1 + x1)) / (x + x1)); }, n = Math.max(1, Math.ceil(S / 3)); let t = 0; for (let i = 0; i < n; i++) t += gauss16(f, S * i / n, S * (i + 1) / n); return t; }
// a: angolo fra lo sguardo e la direzione in cui si va (0 avanti, π alle spalle). Gli angoli del raggio che resta in orbita, cioè i bordi fra una regione di cielo e l'altra
export function bordi(r) { const k = BC / r, q = k / Math.sqrt(r), c = Math.atan2(1, q), s = Math.acos(Math.min(1, k / Math.hypot(1, q))); return [c - s, c + s]; }
// quanto ha girato la luce che arriva da quell'angolo (0: viene dritta, dalle spalle per il cielo di partenza, da davanti per quello nuovo)
export function giro(r, a, dopo, cielo) {
  const be = Math.sqrt(1 / r), b = r * Math.sin(a) / (1 - be * Math.cos(a)), d = 1 / (b * b) - D0, x = 1 / r + X0, dentro = dopo ? Math.cos(a) < be : Math.cos(a) > be;
  if (cielo === 1 && dopo) return 2 * sotto(d, X0, Infinity) - sotto(d, X0, x);              // dal cielo di partenza, attraverso il centro
  if (d > 0) return sotto(d, X0, x); const x1 = svolta(d), t = sopra(X0, x1), o = x < x1 ? sopra(x, x1) : 0; return dentro ? t + o : t - o;
}
export function regioni(r, dopo) { const [a, b] = bordi(r), P = Math.PI; return dopo ? [{ cielo: 1, c: b, f: P }, ...(r > 1 ? [{ cielo: 2, c: r > 1.5 ? b : a, f: 0 }] : [])] : [{ cielo: 1, c: r > 1.5 ? a : b, f: P }]; }
// quanta parte del cielo intero è nera, da 0 a 1
export function nero(r, dopo) { const [a, b] = bordi(r); return !dopo ? (1 - Math.cos(r > 1.5 ? a : b)) / 2 : r > 1.5 ? 0 : ((r > 1 ? Math.cos(a) : 1) - Math.cos(b)) / 2; }
export const N = 256, FITTO = 13;           // campioni per regione, fitti vicino al bordo: lì l'angolo cresce come il logaritmo della distanza, e fra un campione e l'altro è una retta
// un raggio che cade dentro, guardato nell'altro verso: stesso b, dall'altra parte (serve per il gas che passa davanti all'ombra)
const daFuori = (r, a) => { const be = Math.sqrt(1 / r), b = r * Math.sin(a) / (1 - be * Math.cos(a)); let lo = 1e-9, hi = Math.acos(-be); for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (r * Math.sin(m) / (1 + be * Math.cos(m)) < b) lo = m; else hi = m; } return giro(r, Math.PI - lo, false, 1); };
export function tabelle(r, dopo, disco = true) {
  const Q = [null, null, null]; for (const q of regioni(r, dopo)) Q[q.cielo - 1] = q; if (disco && !dopo) Q[2] = { c: bordi(r)[r > 1.5 ? 0 : 1], f: 0 };      // 0: il cielo di partenza; 1: quello nuovo; 2: l'ombra, che conta per il gas che le passa davanti (sotto un raggio e mezzo non ce n'è più) e per l'orlo di luce dalla parte del nero
  return Q.map((q, j) => { if (!q) return null; const l = q.f - q.c, T = new Float32Array(N); for (let i = 0; i < N - 1; i++) { const a = q.c + l * Math.exp(-FITTO * (1 - i / (N - 1))); T[i] = j < 2 ? giro(r, a, dopo, j + 1) : r > 1.5 ? daFuori(r, a) : 0; } return { ...q, T }; });
}

// una curva morbida che passa per i punti dati [x, y], senza gobbe (Fritsch e Carlson)
export function curva(P) {
  const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], u = (x - P[i][0]) / h, q = u * u, c = q * u; return (2 * c - 3 * q + 1) * P[i][1] + (c - 2 * q + u) * h * m[i] + (3 * q - 2 * c) * P[i + 1][1] + (c - q) * h * m[i + 1]; };
}
// quanto è grande sullo schermo il cerchio nero a ogni distanza (parte della larghezza): cresce per tutta la caduta. Al centro il nero occupa mezzo cielo, cioè tutto quello che si ha davanti, e lo schermo quasi intero
const QUANTO = curva([[0.004, 0.92], [0.05, 0.9], [0.25, 0.845], [0.5, 0.775], [1, 0.65], [1.8, 0.54], [3, 0.445], [5, 0.357], [12, 0.229], [30, 0.14]].map(([r, q]) => [Math.log(r), q]));
export const LENTE = (w) => { const r = Math.max(1e-4, RAGGIO(w)), [a, b] = bordi(r); return Math.tan((r > 1.5 ? a : b) / 2) / (0.158 * QUANTO(Math.log(r))); };       // e quanto dev'essere larga la lente perché lo sia
// la caduta è anche una melodia: a ogni distanza segnata qui suona una nota, dalla più alta alla più bassa. Uscendo si ripassa per le stesse distanze al contrario, e le note tornano indietro da sole: è un canone a gambero, come quello scritto da Bach nel 1747.
// [raggi dell'orizzonte, rapporto con la tonica], sulla scala pentatonica minore
export const MELODIA = [[21, 4], [13.5, 18 / 5], [8.4, 3], [5.2, 18 / 5], [3.2, 3], [2, 8 / 3], [1.17, 12 / 5], [1.06, 3], [0.95, 8 / 3], [0.84, 12 / 5], [0.73, 2], [0.61, 12 / 5], [0.48, 2], [0.35, 9 / 5], [0.21, 3 / 2], [0.07, 1]];
