// Il grande gelo: la riga si stende e diventa un orizzonte. Le galassie lontane rallentano, arrossiscono e si perdono nel buio; ne resta una, che si raffredda tutta insieme; poi un numero con cento zeri, e in fondo un punto rosso.
import { dolce, morbido, nota, BIANCO } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
import { piano } from '../sempre/quadro.mjs';
import { TIPI } from '../sempre/galassie.mjs';
import { intera, lumi, oggi, ALONE, ORIZZONTE, DORO, MORENDO } from './storia.mjs';
import { indica } from './scritte.mjs';
const BRACE = [0.62, 0.15, 0.03], CASA = [960, 440], TUTTE = intera(1), SOLA = { x: CASA[0], y: CASA[1], r: 318, tipo: 1, rollio: -17, incl: 57 };
let seme = 77; const ca = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
// le lontane: quanto più una è piccola tanto più è lontana, e prima se ne va
const LONTANE = (() => {
  const L = []; for (let k = 0; k < 9000 && L.length < 44; k++) { const d = ca() ** 0.75, r = lerp(54, 9, d) * (0.85 + 0.3 * ca()), x = 1920 * ca(), y = 40 + 800 * ca(), e = Math.hypot((x - CASA[0]) / 1.25, (y - CASA[1]) / 0.95); if (e < 330 + r || y + r > ORIZZONTE - 26 || (x - r < 1180 && y + r > 790)) continue;      // in basso a sinistra c'è la scritta
    if (L.every((z) => Math.hypot(z.x - x, z.y - y) > (z.r + r) * 1.25 + 14)) L.push({ x, y, r, tipo: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11][Math.floor(10 * ca())], rollio: 360 * ca(), incl: 18 + 62 * ca(), giro: 6.28 * ca(), va: 0.9 + ca(), d, oro: 0 }); }
  L.sort((a, b) => b.d - a.d).forEach((g, i) => (g.via = 22.9 + 5.1 * (i / (L.length - 1)) ** 0.85)); return L;
})();
// la riga del grafico che si stende e diventa orizzonte (w: 0 grafico, 1 orizzonte). Si allunga tutta nella stessa misura, se no dove la storia si attacca al futuro farebbe un gomito
const PRIMO = TUTTE[0][0], LUNGA = TUTTE[TUTTE.length - 1][0] - PRIMO, stesa = (x) => -40 + 2000 * (x - PRIMO) / LUNGA, stendi = (w) => ([x, y]) => [lerp(x, stesa(x), w), lerp(y, ORIZZONTE, w)];
// quanto ha perso la galassia sola: prima le stelle grandi e azzurre, poi le piccole (le parole di Rigel a 34,1 e a 36,2)
const ETA = piano([[30.9, 0], [33.4, 0.22], [35.9, 0.47], [37.4, 0.72], [39.2, 1]]), ACCESA = piano([[18.9, 0], [20.9, 1], [37.2, 1], [39.3, 0]]);
// i cento zeri: dieci file da dieci, e l'uno che sta fuori, come una riga che comincia prima
const CELLA = 57, LATO = 1500, ZERI = { x: 960, y: 426 };
function tavola() {
  const c = Object.assign(document.createElement('canvas'), { width: LATO, height: LATO }), x = c.getContext('2d'), k = LATO / 750; x.scale(k, k); x.translate(375, 375); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 50px Manrope, sans-serif'; const scrivi = (s, X, Y, v) => { x.fillStyle = `rgb(${Math.round(lerp(216, 255, v))},${Math.round(lerp(88, 158, v))},${Math.round(lerp(30, 74, v))})`; x.fillText(s, X, Y); };
  for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) scrivi('0', (i - 4.5) * CELLA, (j - 4.5) * CELLA, 0.5 + 0.5 * Math.sin(i * 0.9 + 1.7 * Math.sin(j * 0.63) + j * 0.4) * Math.cos(j * 0.8 - i * 0.35)); scrivi('1', -5.5 * CELLA, -4.5 * CELLA, 0.9); return c;
}
export default () => {
  let grande, zeri;
  const galassie = (M, t) => {
    const su = dolce((t - 18.8) / 2), L = [], k = 1 + 0.085 * (1 - Math.exp(-Math.max(0, t - 18.6) / 3.2)); for (const g of LONTANE) { const e = (t - g.via) / 2.7, l = su * (1 - dolce(e)) * lerp(0.95, 0.55, g.d), r = dolce((t - g.via + 2.2) / 3.4); if (l > 0.002) L.push({ ...g, x: CASA[0] + (g.x - CASA[0]) * k, y: CASA[1] + (g.y - CASA[1]) * k, giro: g.giro - g.va * 0.035 * (t - 18), luce: l, tinta: [lerp(1, 1.08, r), lerp(1, 0.36, r), lerp(1, 0.13, r)] }); } if (L.length) M.galassie(L);
    M.galassie([{ ...SOLA, giro: 0.4 - 0.02 * (t - 18), luce: 1.05 * ACCESA(t), eta: ETA(t) }], M.TUTTO, 1, grande);
  };
  return {
    nome: 'gelo', da: 18.5, a: 52.2, alone: 0.1,
    async carica(M) { grande = M.carta(TIPI[SOLA.tipo], 1536); await document.fonts.load('700 50px Manrope', '10'); zeri = M.immagine(tavola()); },
    corsa(t) { return t < 20.6 ? 620 * Math.abs(morbido((t + 1 / 60 - 18.55) / 1.9) - morbido((t - 1 / 60 - 18.55) / 1.9)) + 0.4 : t > 46 && t < 49 ? 990 * Math.abs(morbido((t + 1 / 60 - 46.1) / 2.4) - morbido((t - 1 / 60 - 46.1) / 2.4)) : 0.6; },
    disegna(M, t) {
      const freddo = dolce((t - 30) / 12); M.fondo(lerp(1, 0.62, freddo)); const w = morbido((t - 18.55) / 1.9), via = 1 - dolce((t - 18.55) / 0.9);
      // le galassie
      if (t < 39.4) M.stampa(M.una('galassie', () => galassie(M, Math.round(t * 30) / 30)));      // si spostano di meno di un pixel a fotogramma: si disegnano una volta sola, anche quando la riga corre
      // il numero: si accende e si spegne come una brace, tutto insieme
      const n = dolce((t - 39.5) / 0.9), e = clamp((t - 43.5) / 2.5, 0, 1); if (n > 0 && e < 1) { const c = 1 - dolce(e); M.tavola(zeri, [ZERI.x - 375, ZERI.y - 375, 750, 750], { luce: [1.25 * n ** 0.7 * c ** 0.8, 1.15 * n ** 1.3 * c ** 1.7, 1.1 * n ** 1.8 * c ** 2.4], quanto: 1, sopra: true }); }
      // la riga: dal grafico all'orizzonte; col tempo diventa brace, e alla fine si raccoglie in un punto
      const c = dolce((t - 31) / 9), stringe = morbido((t - 46.1) / 2.4), col = DORO.map((v, i) => lerp(v, BRACE[i], c)), va = stendi(w); if (stringe < 0.999) M.fili([{ P: TUTTE.map(([x, y, s, l]) => { const X = lerp(stesa(x), 960, stringe); return [lerp(x, X, w), lerp(y, ORIZZONTE, w), lerp(s, lerp(2.2, 1.6, c), w), lerp(l, lerp(0.62, 0.5, c), w) * lerp(1, 1.5, stringe)]; }), colore: col, alone: lerp(ALONE, 0.09, w) }]);
      if (via > 0) lumi(M, va, via, via);      // l'inizio e «oggi» restano sulla riga finché si vedono
      const p = dolce((t - 47.4) / 1.1) * (1 - dolce((t - 50.35) / 0.95)); if (p > 0) M.lume(960, ORIZZONTE, 120, { colore: [0.95, 0.12, 0.025], quanto: p * 1.5, cuore: 0.3, alone: 0.75, velo: 0.035 });
    },
    sopra(c, t) {
      oggi(c, 1 - dolce((t - 18.55) / 0.7), stendi(morbido((t - 18.55) / 1.9))); indica(c, 1 - dolce((t - 18.7) / 0.7), ...MORENDO, 'morendo');
      const a = dolce((t - 39.9) / 0.9) * (1 - dolce((t - 43.5) / 1.5)); if (a > 0) nota(c, a, 960, 772, 'anni', { px: 50, peso: 600, lato: 'center', colore: '#e8884a' });
      const b = dolce((t - 27.3) / 0.7) * (1 - dolce((t - 32.4) / 0.7)); if (b > 0) nota(c, b * 0.95, 96, 838, 'fra cento miliardi di anni, da qui, una sola galassia', { px: 42, peso: 500 });
    },
  };
};
