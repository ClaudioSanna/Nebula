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
const VICINO = piano([[117.2, 0], [119.1, 0.96], [123.9, 1.04], [125.6, 0]]), vista = (t) => { const v = VICINO(t); return { z: 3.4 ** v, c: OGGI, a: [-250 * v, -40 * v] }; };
// Anassimandro: l'arco si stringe tutto verso il piede di sinistra, e diventa un punto
const STRINGE = piano([[127.4, 0], [130.9, 1]]), piede = STORIA[0];
const ARCO = [...STORIA, ...CROLLO.slice(1)];
// «se ne riparla»: la strada che torna indietro da oggi in poi è tratteggiata, perché è un indizio; quella di sempre resta piena. Punti fitti fin dove si vede da vicino, e poi quelli di prima
const TRATTO = 0.36, FINE = (() => { const L = []; for (let s = 0; s < 9.6; s += 0.03) L.push([X(s), Y(quanto(s)), s]); return [...L, ...CROLLO.filter((p) => p[0] > L[L.length - 1][0] + 1).map((p) => [...p, 99])]; })();
const vuoti = (s) => (s > 60 ? 1 : liscio(0.25, 0.42, Math.abs((((s - 0.1) / TRATTO) % 1 + 1) % 1 - 0.5)) * liscio(0, 0.16, s));
export default () => ({
  nome: 'crollo', da: 104.7, a: 134.2, alone: 0.1, tinta: 1,
  async carica() {},
  corsa(t) {
    const d = 1 / 60, A = vista(t - d), B = vista(t + d); let m = 0.3; for (const p of [[300, 750], [1000, 590], OGGI]) { const a = metti(A, p), b = metti(B, p); if (a[0] > -100 && a[0] < 2020) m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); }
    const a = punto(CROLLO, AVANTI(t - d)), b = punto(CROLLO, AVANTI(t + d)); return Math.max(m, 0.5 * Math.hypot(a[0] - b[0], a[1] - b[1]), 1000 * Math.abs(STRINGE(t + d) - STRINGE(t - d)));
  },
  disegna(M, t) {
    const V = vista(t), da = dolce((t - 104.75) / 0.9), u = AVANTI(t), giu = liscio(0.5, 1, u), caldo = giu * (1 - dolce((t - 117) / 1.6)), vicino = VICINO(t), st = STRINGE(t), via = 1 - dolce((t - 133.45) / 0.7);
    // il fondo si scalda dalla parte della fine, e lì si ferma
    M.fondo(1); if (caldo > 0) { M.lume(...metti(V, [1694, 800]), 1900, { colore: [0.62, 0.16, 0.03], quanto: 0.34 * caldo, cuore: 0, alone: 0.35, velo: 0.75 }); M.lume(...metti(V, piede), 1500, { colore: [0.62, 0.16, 0.03], quanto: 0.2 * caldo * dolce((t - 113.6) / 2), cuore: 0, alone: 0.35, velo: 0.75 }); }
    const fila = (P, sp, lu, gr = 0) => P.map((p) => [...metti(V, p), sp, lu, gr]), torna = dolce((t - 131.5) / 0.9), strappo = (da * (1 - dolce((t - 117.2) / 0.9)) + torna) * via, freddo = (da * (1 - dolce((t - 124.2) / 0.9)) + torna) * via * (1 + 1.1 * clamp(vicino, 0, 1));
    if (freddo > 0.003) M.fili([{ P: fila(GELO, lerp(2.6, 3, vicino), freddo), colore: GRIGIO, alone: ALONE }]); if (strappo > 0.003) M.fili([{ P: fila(pezzo(RIP, 0, 0.4), 2.6, strappo), colore: GRIGIO, alone: ALONE }]);
    // l'arco intero; dopo il crollo la riga d'oro ce l'ha tutta
    const g = dolce((t - 131.4) / 0.9), C = pezzo(ARCO, 0, (NS - 1 + u * (NC - 1)) / (ARCO.length - 1)), dopo = 1 - dolce((t - 130.55) / 0.5), lucc = da * (t < 130 ? 1 : dopo), stringi = (p) => [lerp(p[0], piede[0], st), lerp(p[1], piede[1], st)];
    const desi = dolce((t - 118.7) / 0.9) * (1 - dolce((t - 124.1) / 1));
    if (lucc > 0.003 && desi > 0) M.fili([{ P: [...STORIA.slice(0, -1).map((p) => [...metti(V, p), 4, lucc]), ...FINE.map(([x, y, s]) => [...metti(V, [x, y]), 4, lucc * lerp(1, vuoti(s), desi)])], alone: ALONE }]);
    else if (lucc > 0.003) { const P = C.map((p) => [...metti(V, stringi(p)), 4, lucc]); M.fili([{ P, alone: ALONE }]); }
    // il punto dov'è finito tutto, che è quello dov'era cominciato
    const p = dolce((t - 129.6) / 1.2) * (1 - dolce((t - 131.3) / 1)); if (p > 0) M.lume(...piede, 150, { colore: [1, 0.72, 0.4], quanto: 1.2 * p, cuore: 1, alone: 0.5, velo: 0.1 });
    if (g > 0) M.fili([{ P: fila(STORIA, 4, g * via), alone: ALONE }, { P: fila(CROLLO, 2.6, g * via), colore: GRIGIO, alone: ALONE }]);
    const l = da * via * (1 - 0.0 * st), o = da * (1 - dolce((t - 127.2) / 0.9)) + g * via; lumi(M, V, l, o); const f = u > 0.97 ? dolce((t - 115.5) / 0.7) * (1 - dolce((t - 130.2) / 0.6)) : 0; if (f > 0) M.lume(...metti(V, stringi([1694, 800])), 60, { colore: [1, 0.72, 0.4], quanto: 0.7 * f, cuore: 0.8, alone: 0.4, velo: 0.05 });
  },
  sopra(c, t) {
    const V = vista(t), via = 1 - dolce((t - 133.45) / 0.7); oggi(c, dolce((t - 104.9) / 0.7) * (1 - dolce((t - 126.6) / 0.7)) + dolce((t - 131.6) / 0.7) * via, V);
    indica(c, dolce((t - 114.6) / 0.6) * (1 - dolce((t - 117.2) / 0.6)), 1560, 520, 'da capo');
    const d = 1 - dolce((t - 124.35) / 0.7); nota(c, d * dolce((t - 120.4) / 0.6), 900, 800, 'per una nuova mappa delle galassie', { px: 46, peso: 600 }); nota(c, d * dolce((t - 121.5) / 0.6), 900, 862, 'un indizio, non una prova', { px: 46, peso: 500, colore: ORO });      // finisce la frase di Rigel: «dal 2024 se ne riparla…»
    // i tre finali, per nome, prima che si spengano
    for (const [s, x, y, a] of [['strappo', 1452, 150, 131.7], ['gelo', 1846, 330, 132.0], ['crollo', 1628, 802, 132.3]]) nota(c, 0.85 * dolce((t - a) / 0.5) * via, x, y, s, { px: 46, peso: 500, lato: 'right' });
    // le due parole della frase, ai due piedi dell'arco
    const greca = (a, x, y, g, i, lato) => { if (a <= 0.004) return; c.save(); c.globalAlpha = a; ombra(c, 14, 0.9); c.textBaseline = 'alphabetic'; c.textAlign = lato; c.fillStyle = ORO; c.font = '600 54px Inter, sans-serif'; c.fillText(g, x, y); c.fillStyle = BIANCO; c.font = '500 46px Manrope, sans-serif'; c.fillText(i, x, y + 60); c.restore(); };
    greca(dolce((t - 126.1) / 0.6) * (1 - dolce((t - 131.2) / 0.6)), 96, 890, 'γένεσις', 'nascita', 'left'); greca(dolce((t - 126.7) / 0.6) * (1 - dolce((t - 129.2) / 0.6)), lerp(1694, 96, STRINGE(t)) + 40, 890, 'φθορά', 'fine', 'right');
  },
});
