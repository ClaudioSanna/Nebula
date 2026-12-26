// La K del pittogramma: la K della scritta «Kosmico» (Manrope, peso 650) vista sulla sfera che riempie l'anello.
//
// La lettera sta piatta davanti alla sfera e ci viene proiettata dal centro (proiezione gnomonica); poi la sfera si guarda da davanti.
// Così ogni linea dritta della lettera diventa un cerchio massimo, cioè la «linea retta» di una superficie curva: è il modo in cui
// la luce attraversa uno spazio incurvato, ed è per questo che la lettera sembra vista attraverso una lente gravitazionale.
// Coordinate: origine nel centro dell'anello, y verso l'alto; nel percorso SVG la y si ribalta.

// Gli undici punti della K, in unità del font (2000 per em, maiuscole alte 1440): li stampa estrai-k.py.
export const K = [[140, 0], [140, 1440], [365, 1440], [365, 770], [954, 1440], [1232, 1440], [604, 735.5], [1276.5, 0], [989.5, 0], [365, 680], [365, 0]];
const CENTRO = [708, 725];                                             // il punto della lettera che va nel centro dell'anello: in altezza è a metà del collo, fra le due braccia

// dove la retta che parte da `a` e passa per `b` esce dal cerchio di raggio r
const esce = (a, b, r) => { const d = [b[0] - a[0], b[1] - a[1]], A = d[0] ** 2 + d[1] ** 2, B = a[0] * d[0] + a[1] * d[1], C = a[0] ** 2 + a[1] ** 2 - r * r, t = (-B + Math.sqrt(B * B - A * C)) / A; return [a[0] + d[0] * t, a[1] + d[1] * t]; };

// Il contorno: una lista di nodi { p, via }, dove `via` dice come ci si arriva: 'lente' (cerchio massimo), 'taglio' (il cerchio che taglia le punte), 'dritta'.
//  sfera   raggio della sfera (157 = il bordo interno dell'anello)     taglio  raggio del cerchio che taglia tutte le punte alla stessa distanza dall'anello
//  scala   px per unità del font, sulla lettera piatta                 x       spostamento orizzontale (lo ricava `centra`)
//  gambo   spessore del gambo rispetto alla lettera (1 = com'è)        braccia 'curve' (tutta la lettera sulla sfera) o 'dritte' (sulla sfera solo il gambo)
export function contorno({ sfera: R, taglio: T, scala, x, gambo = 1, braccia = 'curve' }) {
  const lente = ([a, b]) => { const s = R / Math.hypot(a, b, R); return [a * s, b * s]; }, F = T / Math.sqrt(1 - (T / R) ** 2);   // F: il cerchio di taglio, riportato sulla lettera piatta
  const k = K.map(([a, b], i) => [((i < 2 ? 365 - 225 * gambo : a) - CENTRO[0]) * scala + x, (b - CENTRO[1]) * scala]), v = (i) => lente(k[i]), g = (da, a) => lente(esce(k[da], k[a], F));
  const lato = [k[0][0], 0]; let c;                                     // il bordo sinistro del gambo ha un nodo nel punto più sporgente, all'equatore
  if (braccia === 'curve') c = [[g(3, 4), 'lente'], [g(6, 5), 'taglio'], [v(6), 'lente'], [g(6, 7), 'lente'], [g(9, 8), 'taglio'], [v(9), 'lente']];
  else { const dx = v(3)[0] - k[3][0], q = (i) => [k[i][0] + dx, k[i][1]], e = (da, a) => esce(q(da), q(a), T); c = [[e(3, 4), 'dritta'], [e(6, 5), 'taglio'], [q(6), 'dritta'], [e(6, 7), 'dritta'], [e(9, 8), 'taglio'], [v(9), 'dritta']]; }
  const nodi = [[lente(esce(lato, k[0], F)), 'taglio'], [lente(lato), 'lente'], [lente(esce(lato, k[1], F)), 'lente'], [g(3, 2), 'taglio'], [v(3), 'lente'], ...c, [g(9, 10), 'lente']].map(([p, via]) => ({ p, via }));
  return { R, T, nodi };
}

// Un tratto come curva di Bézier: le due maniglie fra p e q, lungo il cerchio massimo o lungo il cerchio di taglio. Lo scarto dalla curva vera è sotto i 2 millesimi di px.
function maniglie(p, q, via, { R, T }) {
  if (via === 'dritta') return null;
  const z = ([a, b]) => via === 'lente' ? Math.sqrt(R * R - a * a - b * b) : 0, r = via === 'lente' ? R : T, P = [...p, z(p)], Q = [...q, z(q)];
  const c = (P[0] * Q[0] + P[1] * Q[1] + P[2] * Q[2]) / (r * r), D = Math.acos(c), s = Math.sin(D), m = 4 / 3 * Math.tan(D / 4);
  return [[0, 1].map((i) => P[i] + m * (Q[i] - P[i] * c) / s), [0, 1].map((i) => Q[i] - m * (Q[i] * c - P[i]) / s)];
}
export const tratti = (c) => c.nodi.map(({ p }, i) => { const n = c.nodi[(i + 1) % c.nodi.length]; return { p, q: n.p, m: maniglie(p, n.p, n.via, c) }; });

// Percorso SVG: c = centro nel disegno, k = scala, dp = decimali.
export function percorso(cont, { c = 256, k = 1, dp = 2 } = {}) {
  const f = (v) => +v.toFixed(dp), xy = ([a, b]) => `${f(c + a * k)} ${f(c - b * k)}`, T = tratti(cont);
  return `M${xy(T[0].p)}${T.map(({ q, m }) => m ? `C${xy(m[0])} ${xy(m[1])} ${xy(q)}` : `L${xy(q)}`).join('')}Z`;
}

// Contorno campionato lungo le curve, per le misure.
export const punti = (cont, n = 80) => tratti(cont).flatMap(({ p, q, m }) => Array.from({ length: n }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((j) => m ? u ** 3 * p[j] + 3 * u * u * t * m[0][j] + 3 * u * t * t * m[1][j] + t ** 3 * q[j] : p[j] + (q[j] - p[j]) * t); }));

// Misure: rettangolo, baricentro e la loro media (la centratura ottica), spessore e curva del gambo.
export function misure(P) {
  const q = punti(contorno(P)); let A = 0, mx = 0, x0 = 1e9, x1 = -1e9;
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], w = a[0] * b[1] - a[1] * b[0]; A += w; mx += (a[0] + b[0]) * w; x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); });
  const riga = (y) => { const t = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if ((a[1] > y) !== (b[1] > y)) t.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }); return t.sort((a, b) => a - b); };
  const e = riga(-20); return { x0, x1, media: ((x0 + x1) / 2 + mx / (3 * A)) / 2, gambo: e[1] - e[0], curva: riga(88)[0] - x0 };
}
// Lo spostamento orizzontale che porta la centratura ottica al valore voluto.
export function centra(P, meta) { let lo = -40, hi = 70; for (let i = 0; i < 40; i++) { const x = (lo + hi) / 2; if (misure({ ...P, x }).media < meta) lo = x; else hi = x; } return +((lo + hi) / 2).toFixed(2); }

// ---- i disegni ---------------------------------------------------------------
const CHIARO = '#eef0f6', FONDO = '#06070b';
// L'icona su 512: fondo 'rx' (angoli arrotondati), 'sq' (quadrato) o null (trasparente); scala 0,73 per la maschera di Android.
export function icona(P, { fondo = 'rx', scala = 1, colore = CHIARO } = {}) {
  const g = `<circle cx="256" cy="256" r="${P.sfera + P.anello / 2}" fill="none" stroke="${colore}" stroke-width="${P.anello}"/><path fill="${colore}" d="${percorso(contorno(P))}"/>`;
  const sfondo = fondo ? `<rect width="512" height="512"${fondo === 'rx' ? ' rx="112"' : ''} fill="${FONDO}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${sfondo}${scala === 1 ? g : `<g transform="translate(256 256) scale(${scala}) translate(-256 -256)">${g}</g>`}</svg>`;
}
// Il logo dell'app (LOGO_SVG, su 48, con `currentColor`): la stessa figura, con l'anello più sottile perché sta accanto alla scritta.
export function logo(P) {
  const RI = 19.4, k = RI / P.sfera;
  return `<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="${P.anelloLogo}" stroke-linecap="round" stroke-linejoin="round" aria-label="Kosmico"><circle cx="24" cy="24" r="${+(RI + P.anelloLogo / 2).toFixed(2)}"/><path fill="currentColor" stroke="none" d="${percorso(contorno(P), { c: 24, k })}"/></svg>`;
}
