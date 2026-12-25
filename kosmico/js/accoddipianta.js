// La pianta di Monte d'Accoddi, in metri: x verso est e y verso nord del monumento, con l'origine dove la rampa incontra la base (il terzo numero di un punto è il raggio dell'angolo).
// La base e la rampa sono ricalcate dal rilievo di scavo; gradoni, scala e sala in cima dal disegno ricostruttivo degli archeologi. La usano la ricostruzione (accoddimodello.js) e la mappa dell'apertura (intro.js).
export const BASE = [[4.7, 0], [17.8, -0.05, 0.9], [18.1, 12], [18.9, 30.5, 1.1], [8, 30.8, 4], [-6, 31.3, 4], [-13.5, 32.4, 3], [-18.4, 31.4, 4.5], [-20.2, 23.5, 6], [-21.6, 14, 6], [-22.9, 6, 5], [-20.4, 1.7, 4], [-13, -0.5, 5], [-6.3, -0.4]];
export const RAMPA_O = [[-6.3, 2.2], [-6.3, 0, 0.5], [-5, -5, 3], [-4.1, -10, 3], [-3.1, -19, 5], [-2.5, -30, 5], [-2.6, -36.5, 4], [-4.6, -41.4]], RAMPA_E = [[7.4, -41.4], [4.9, -36.5, 4], [4.6, -30, 5], [4.8, -20, 5], [4.9, -10, 4], [4.7, 0, 0.5], [4.7, 2.2]];
export const RAMPA = 41.8, H1 = 5.4, SCALA = { x0: -0.5, x1: 4.3, y0: 0.9, n: 15, pedata: 0.44 };
export const GRADONI = [{ x: [-12.3, 14], y: [3.3, 27.6], h: 1.45 }, { x: [-10.8, 12.5], y: [5, 26.1], h: 1.45 }, { x: [-9.3, 11], y: [6.6, 24.6], h: 1.4 }];
export const ROSSO = { x: [-13.3, 14.1], y: [2.2, 26], h: 5.5, scarpa: 0.3, rampa: [-2.35, 3.15, -22.8] };
export const SACELLO = { x: [-6.3, 6.55], y: [12.5, 19.7], porta: [-1.25, 1.25] };
export const ALTEZZA = H1 + 1.45 + 1.45 + 1.4;
export const SALA = { x: [-5.6, 7.7], y: [12.3, 19.9] };
export const ASSE = 13;                              // l'asse del monumento è girato di tredici gradi verso est rispetto al nord: la rampa sale da sud, appena verso ovest
// un tracciato con gli angoli arrotondati, come elenco di punti
export function contorno(P, chiuso = false, r = 1) {
  const Q = [], n = P.length, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (let i = 0; i < n; i++) {
    if (!chiuso && (!i || i === n - 1)) { Q.push([P[i][0], P[i][1]]); continue; }
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], la = d(a, b), lc = d(b, c), q = Math.min(b[2] ?? r, la * 0.46, lc * 0.46), p = [b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q], s = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q];
    for (let k = 0; k <= 4; k++) { const t = k / 4, u = 1 - t; Q.push([u * u * p[0] + 2 * u * t * b[0] + t * t * s[0], u * u * p[1] + 2 * u * t * b[1] + t * t * s[1]]); }
  }
  return Q;
}
