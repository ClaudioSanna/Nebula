// Il grande crollo: la riga sale ancora, si ferma, e torna giù più in fretta di com'era salita, mentre il fondo si scalda. Poi «oggi» visto da vicino, con le due strade che si separano appena;
// la frase di Anassimandro: l'arco ha due piedi, e la fine scivola fino a toccare la nascita; e il ventaglio dei tre finali, che si spegne.
import { dolce, morbido, nota, ORO, BIANCO, ombra } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
import { piano } from '../sempre/quadro.mjs';
import { STORIA, GELO, RIP, CROLLO, OGGI, BASE, X, Y, gelo, crollo as quanto, pezzo, punto } from './curve.mjs';
import { metti, lumi, oggi, FERMO, ALONE, DORO, GRIGIO } from './storia.mjs';
import { indica } from './scritte.mjs';
const NS = STORIA.length, NC = CROLLO.length, AVANTI = piano([[107.9, 0], [109.75, 0.47], [110.35, 0.485], [111.5, 0.57], [113.7, 0.82], [116, 1]]);
// da vicino, su «oggi»: la scala si allarga attorno a quel punto, che si sposta verso sinistra
const VICINO = piano([[117.2, 0], [119.1, 1], [122.9, 1], [124.6, 0]]), vista = (t) => { const v = VICINO(t); return { z: 3.4 ** v, c: OGGI, a: [-250 * v, -40 * v] }; };
// Anassimandro: l'arco si stringe tutto verso il piede di sinistra, e diventa un punto
const STRINGE = piano([[127.4, 0], [130.9, 1]]), piede = STORIA[0];
const ARCO = [...STORIA, ...CROLLO.slice(1)];
export default () => ({
  nome: 'crollo', da: 104.7, a: 134.2, alone: 0.1,
  async carica() {},
  corsa(t) {
    const d = 1 / 60, A = vista(t - d), B = vista(t + d); let m = 0.3; for (const p of [[300, 750], [1000, 590], OGGI]) { const a = metti(A, p), b = metti(B, p); if (a[0] > -100 && a[0] < 2020) m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); }
    const a = punto(CROLLO, AVANTI(t - d)), b = punto(CROLLO, AVANTI(t + d)); return Math.max(m, 0.5 * Math.hypot(a[0] - b[0], a[1] - b[1]), 1000 * Math.abs(STRINGE(t + d) - STRINGE(t - d)));
  },
  disegna(M, t) {
    const V = vista(t), da = dolce((t - 104.75) / 0.9), u = AVANTI(t), giu = liscio(0.5, 1, u), caldo = giu * (1 - dolce((t - 117) / 1.6)), vicino = VICINO(t), st = STRINGE(t), via = 1 - dolce((t - 133.2) / 0.8);
    // il fondo si scalda dalla parte della fine, e lì si ferma
    M.fondo(1); if (caldo > 0) { M.lume(...metti(V, [1694, 800]), 1900, { colore: [0.62, 0.16, 0.03], quanto: 0.34 * caldo, cuore: 0, alone: 0.35, velo: 0.75 }); M.lume(...metti(V, piede), 1500, { colore: [0.62, 0.16, 0.03], quanto: 0.2 * caldo * dolce((t - 113.6) / 2), cuore: 0, alone: 0.35, velo: 0.75 }); }
    const fila = (P, sp, lu, gr = 0) => P.map((p) => [...metti(V, p), sp, lu, gr]), altri = da * (1 - dolce((t - 117.2) / 0.9)) + dolce((t - 131.5) / 0.9), grigie = altri * via;
    if (grigie > 0.003) M.fili([{ P: fila(GELO, 2.6, grigie), colore: GRIGIO, alone: ALONE }, { P: fila(pezzo(RIP, 0, 0.4), 2.6, grigie), colore: GRIGIO, alone: ALONE }]);
    // DESI: la strada di sempre tratteggiata, l'altra piena; da oggi in poi si allontanano pochissimo
    const desi = dolce((t - 118.4) / 0.8) * (1 - dolce((t - 122.9) / 0.9)); if (desi > 0) { const L = [], q = (s) => metti(V, [X(s), Y(gelo(s))]); for (let k = 0; k < 34; k++) { const a = 0.55 + k * 0.36, P = []; for (let j = 0; j <= 4; j++) P.push([...q(a + j * 0.05), 3, desi * (1 - dolce((k - 26) / 8))]); L.push({ P, colore: [0.5, 0.53, 0.6], alone: 0 }); } M.fili(L, { unito: false }); }
    // l'arco intero; dopo il crollo la riga d'oro ce l'ha tutta
    const g = dolce((t - 131.4) / 0.9), C = pezzo(ARCO, 0, (NS - 1 + u * (NC - 1)) / (ARCO.length - 1)), dopo = 1 - dolce((t - 130.55) / 0.5), lucc = da * (t < 130 ? 1 : dopo), stringi = (p) => [lerp(p[0], piede[0], st), lerp(p[1], piede[1], st)];
    if (lucc > 0.003) { const P = C.map((p) => [...metti(V, stringi(p)), 4, lucc]); M.fili([{ P, alone: ALONE }]); }
    // il punto dov'è finito tutto, che è quello dov'era cominciato
    const p = dolce((t - 129.6) / 1.2) * (1 - dolce((t - 131.3) / 1)); if (p > 0) M.lume(...piede, 150, { colore: [1, 0.72, 0.4], quanto: 1.2 * p, cuore: 1, alone: 0.5, velo: 0.1 });
    if (g > 0) M.fili([{ P: fila(STORIA, 4, g * via), alone: ALONE }, { P: fila(CROLLO, 2.6, g * via), colore: GRIGIO, alone: ALONE }]);
    const l = da * via * (1 - 0.0 * st), o = da * (1 - dolce((t - 127.2) / 0.9)) + g * via; lumi(M, V, l, o); const f = u > 0.97 ? dolce((t - 115.5) / 0.7) * (1 - dolce((t - 130.2) / 0.6)) : 0; if (f > 0) M.lume(...metti(V, stringi([1694, 800])), 60, { colore: [1, 0.72, 0.4], quanto: 0.7 * f, cuore: 0.8, alone: 0.4, velo: 0.05 });
  },
  sopra(c, t) {
    const V = vista(t), via = 1 - dolce((t - 133.2) / 0.8); oggi(c, dolce((t - 104.9) / 0.7) * (1 - dolce((t - 126.6) / 0.7)) + dolce((t - 131.6) / 0.7) * via, V);
    indica(c, dolce((t - 114.6) / 0.6) * (1 - dolce((t - 117.2) / 0.6)), 1560, 520, 'da capo');
    const d = dolce((t - 119.2) / 0.7) * (1 - dolce((t - 122.9) / 0.7)); nota(c, d, 900, 800, 'le misure di DESI, dal 2024', { px: 46, peso: 600 }); nota(c, d * dolce((t - 119.9) / 0.6), 900, 862, 'un indizio, non una prova', { px: 46, peso: 500, colore: ORO });
    // le due parole della frase, ai due piedi dell'arco
    const greca = (a, x, y, g, i, lato) => { if (a <= 0.004) return; c.save(); c.globalAlpha = a; ombra(c, 14, 0.9); c.textBaseline = 'alphabetic'; c.textAlign = lato; c.fillStyle = ORO; c.font = '600 54px Inter, sans-serif'; c.fillText(g, x, y); c.fillStyle = BIANCO; c.font = '500 46px Manrope, sans-serif'; c.fillText(i, x, y + 60); c.restore(); };
    greca(dolce((t - 126) / 0.6) * (1 - dolce((t - 131.2) / 0.6)), 96, 890, 'γένεσις', 'nascita', 'left'); greca(dolce((t - 125.3) / 0.6) * (1 - dolce((t - 128) / 0.7)), lerp(1694, 96, STRINGE(t)) + 40, 890, 'φθορά', 'fine', 'right');
  },
});
