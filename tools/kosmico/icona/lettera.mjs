// La K del pittogramma: la K della scritta «Kosmico» (Manrope, peso 650) appoggiata sulla sfera di cui il cerchio è il contorno.
//
// La lettera sta piatta davanti alla sfera e ci viene proiettata dal centro (proiezione gnomonica); poi la sfera si guarda da davanti.
// Così ogni linea dritta della lettera diventa un cerchio massimo, cioè la «linea retta» di una superficie curva: è il modo in cui
// la luce attraversa uno spazio incurvato, ed è per questo che la lettera sembra vista attraverso una lente gravitazionale.
// Le quattro punte le taglia un cerchio concentrico a quello disegnato: finiscono tutte alla stessa distanza e ne seguono la curva.
// Coordinate: origine nel centro, y verso l'alto; nel percorso SVG la y si ribalta.

// Gli undici punti della K, in unità del font (2000 per em, maiuscole alte 1440): li stampa estrai-k.py.
export const K = [[140, 0], [140, 1440], [365, 1440], [365, 770], [954, 1440], [1232, 1440], [604, 735.5], [1276.5, 0], [989.5, 0], [365, 680], [365, 0]];
const GAMBO = 225 / 1440, BRACCIO = .1424;                             // gli spessori della scritta, rispetto all'altezza della lettera

const verso = (a, b, s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], suY = (a, b, y) => verso(a, b, (y - a[1]) / (b[1] - a[1]));
const incontro = (a, b, c, d) => { const e = [b[0] - a[0], b[1] - a[1]], f = [d[0] - c[0], d[1] - c[1]]; return verso(a, b, ((c[0] - a[0]) * f[1] - (c[1] - a[1]) * f[0]) / (e[0] * f[1] - e[1] * f[0])); };

// La lettera piatta. La lente ingrandisce il centro, quindi gli spessori si correggono prima: `gambo` e `braccia` (1 = com'è). Delle braccia si spostano i lati interni, quelli esterni restano dove sono.
function piatta(gambo, braccia) {
  const q = K.map((p) => [...p]), n = K[6]; q[0][0] = q[1][0] = 365 - 225 * gambo; q[5] = verso(K[4], K[5], braccia); q[7] = verso(K[8], K[7], braccia);
  q[6] = incontro(verso(suY(K[3], K[4], n[1]), n, braccia), q[5], verso(suY(K[9], K[8], n[1]), n, braccia), q[7]); return q;
}

// Il contorno: dodici nodi { p, via }, dove `via` dice come si prosegue: 'lente' (cerchio massimo) o 'taglio' (il cerchio che taglia le punte).
//  sfera   raggio della sfera: 190 = il cerchio disegnato, più grande = lente più leggera      taglio  raggio del cerchio che taglia le punte
//  scala   px per unità del font, sulla lettera piatta                                         x       dove sta il lato destro del gambo, sulla lettera piatta
//  gira    gradi verso destra, attorno al centro: il cerchio non cambia e le punte restano alla stessa distanza
export function contorno({ sfera: R, taglio: T, scala, x = 0, gambo = 1, braccia = 1, gira = 0 }) {
  const co = Math.cos(gira * Math.PI / 180), se = Math.sin(gira * Math.PI / 180), lente = ([a, b]) => { const s = R / Math.hypot(a, b, R); return [(a * co + b * se) * s, (b * co - a * se) * s]; }, F = T * R / Math.sqrt(R * R - T * T), k = piatta(gambo, braccia).map(([a, b]) => [(a - 365) * scala + x, (b - 720) * scala]);   // F: il cerchio di taglio, riportato sulla lettera piatta
  const v = (i) => lente(k[i]), esce = (da, a) => { const p = k[da], d = [k[a][0] - p[0], k[a][1] - p[1]], A = d[0] ** 2 + d[1] ** 2, B = p[0] * d[0] + p[1] * d[1], C = p[0] ** 2 + p[1] ** 2 - F * F, t = (-B + Math.sqrt(B * B - A * C)) / A; return lente([p[0] + d[0] * t, p[1] + d[1] * t]); };   // dove il lato, prolungato, incontra il cerchio di taglio
  const nodi = [[esce(1, 0), 'lente'], [lente([k[0][0], 0]), 'lente'], [esce(0, 1), 'taglio'], [esce(10, 2), 'lente'], [v(3), 'lente'], [esce(3, 4), 'taglio'], [esce(6, 5), 'lente'], [v(6), 'lente'], [esce(6, 7), 'taglio'], [esce(9, 8), 'lente'], [v(9), 'lente'], [esce(2, 10), 'taglio']];   // il secondo è il punto più sporgente del gambo
  return { R, T, nodi: nodi.map(([p, via]) => ({ p, via })) };
}

// Un tratto come curva di Bézier: le due maniglie fra p e q, lungo il cerchio massimo o lungo il cerchio di taglio.
function maniglie(p, q, via, { R, T }) {
  const z = ([a, b]) => via === 'lente' ? Math.sqrt(R * R - a * a - b * b) : 0, r = via === 'lente' ? R : T, P = [...p, z(p)], Q = [...q, z(q)];
  const c = (P[0] * Q[0] + P[1] * Q[1] + P[2] * Q[2]) / (r * r), D = Math.acos(c), s = Math.sin(D), m = 4 / 3 * Math.tan(D / 4);
  return [[0, 1].map((i) => P[i] + m * (Q[i] - P[i] * c) / s), [0, 1].map((i) => Q[i] - m * (Q[i] * c - P[i]) / s)];
}
export const tratti = (c) => c.nodi.map(({ p, via }, i) => { const q = c.nodi[(i + 1) % c.nodi.length].p; return { p, q, m: maniglie(p, q, via, c) }; });

// Percorso SVG: c = centro nel disegno, k = scala, dp = decimali.
export function percorso(cont, { c = 256, k = 1, dp = 2 } = {}) {
  const f = (v) => +v.toFixed(dp), xy = ([a, b]) => `${f(c + a * k)} ${f(c - b * k)}`, T = tratti(cont);
  return `M${xy(T[0].p)}${T.map(({ q, m }) => `C${xy(m[0])} ${xy(m[1])} ${xy(q)}`).join('')}Z`;
}

// Contorno campionato lungo le curve, per le misure.
export const punti = (cont, n = 60) => tratti(cont).flatMap(({ p, q, m }) => Array.from({ length: n }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((j) => u ** 3 * p[j] + 3 * u * u * t * m[0][j] + 3 * u * t * t * m[1][j] + t ** 3 * q[j]); }));

// Misure sul disegno finito: rettangolo, altezza, spessori (di traverso, a metà di ogni tratto) e centratura ottica (la media fra il centro del rettangolo e il baricentro).
export function misure(P) {
  const F = contorno(P), n = F.nodi.map((e) => e.p), q = punti(F), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), altezza = Math.max(...ys) - Math.min(...ys); let A = 0, g = 0;
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], w = a[0] * b[1] - a[1] * b[0]; A += w; g += (a[0] + b[0]) * w; });
  const taglia = (o, d) => { const t = [], f = (p) => (p[0] - o[0]) * d[1] - (p[1] - o[1]) * d[0]; q.forEach((a, i) => { const b = q[(i + 1) % q.length], u = f(a), v = f(b); if ((u > 0) !== (v > 0)) { const p = verso(a, b, u / (u - v)); t.push((p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1]); } }); return t.sort((a, b) => a - b); };
  const spesso = ([a, b], [c, e]) => { const m = [0, 1].map((i) => (a[i] + b[i] + c[i] + e[i]) / 4), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), t = taglia(m, [-d[1] / l, d[0] / l]); return t.find((v) => v > 0) - t.filter((v) => v < 0).at(-1); }, r = taglia([0, -altezza / 4], [1, 0]);
  return { x0, x1, altezza, gambo: r[1] - r[0], braccia: (spesso([n[4], n[5]], [n[7], n[6]]) + spesso([n[10], n[9]], [n[7], n[8]])) / 2, centro: ((x0 + x1) / 2 + g / (3 * A)) / 2 };
}

// Ricava x, gambo e braccia: la centratura ottica voluta e, sul disegno finito, le stesse proporzioni della scritta.
export function calcola(P) {
  let Q = { ...P, gambo: 1, braccia: 1, gira: 0 }; const metti = () => { let lo = -140, hi = 40; for (let i = 0; i < 40; i++) { const x = (lo + hi) / 2; if (misure({ ...Q, x }).centro < P.centratura) lo = x; else hi = x; } Q.x = +((lo + hi) / 2).toFixed(2); };
  for (let i = 0; i < 16; i++) { metti(); const m = misure(Q); Q.gambo *= GAMBO * m.altezza / m.gambo; Q.braccia *= BRACCIO * m.altezza / m.braccia; }
  Q.gambo = +Q.gambo.toFixed(4); Q.braccia = +Q.braccia.toFixed(4); metti(); return { ...Q, gira: P.gira || 0 };
}

// ---- i disegni ---------------------------------------------------------------
const CHIARO = '#eef0f6', FONDO = '#06070b';
// L'icona su 512: fondo 'rx' (angoli arrotondati), 'sq' (quadrato) o null (trasparente); scala 0,73 per la maschera di Android.
export function icona(P, { fondo = 'rx', scala = 1, colore = CHIARO } = {}) {
  const g = `<circle cx="256" cy="256" r="${P.raggio - P.anello / 2}" fill="none" stroke="${colore}" stroke-width="${P.anello}"/><path fill="${colore}" d="${percorso(contorno(P))}"/>`;
  const sfondo = fondo ? `<rect width="512" height="512"${fondo === 'rx' ? ' rx="112"' : ''} fill="${FONDO}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${sfondo}${scala === 1 ? g : `<g transform="translate(256 256) scale(${scala}) translate(-256 -256)">${g}</g>`}</svg>`;
}
// Il logo dell'app (LOGO_SVG, su 48, con `currentColor`): la stessa figura, più piccola.
export function logo(P) {
  const k = 22.7 / P.raggio, f = (v) => +(v * k).toFixed(2);
  return `<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="${f(P.anello)}" stroke-linecap="round" stroke-linejoin="round" aria-label="Kosmico"><circle cx="24" cy="24" r="${f(P.raggio - P.anello / 2)}"/><path fill="currentColor" stroke="none" d="${percorso(contorno(P), { c: 24, k })}"/></svg>`;
}
