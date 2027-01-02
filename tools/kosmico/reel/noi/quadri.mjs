// I sedici riquadri dell'ultimo capitolo: le quindici idee del racconto, ognuna con un'immagine che si è già vista, nell'ordine in cui sono passate; nel sedicesimo c'è il cielo di stanotte, da cui ci si allontana.
// «E di sicuro ne manca qualcuna»: il sedicesimo si svuota. «Una sola, finora, ha retto»: si va nel primo, dove il racconto del Big Bang si mette a girare (dalla nebbia alle galassie), e la riga d'oro del capitolo prima lo attraversa.
// Poi resta solo la riga. La luce che le corre in punta torna indietro, e si ferma a un passo dall'inizio. Alla fine la riga diventa il profilo della rampa, e quella luce la fiammella di chi sale.
import { dolce, morbido } from '../tela.mjs';
import { piano } from '../sempre/quadro.mjs';
import { clamp, lerp } from '../sculture.mjs';
import { STORIA, punto, pezzo, spezza } from '../finali/curve.mjs';
import { ALONE } from '../finali/storia.mjs';

// ------------------------------------------------------------------------------------------- dove stanno, e come ci si muove
const CW = 380, CH = 213.75, GX = 44, GY = 36, MX = 134, MY = 58.5, GRANDE = 1920 / CW, LG = Math.log(GRANDE), OSSO = [0.78, 0.75, 0.66];
const posto = (i) => [MX + (i % 4) * (CW + GX) + CW / 2, MY + (i >> 2) * (CH + GY) + CH / 2];
const fermo = (i) => posto(i).map((c, k) => ([960, 540][k] - c * GRANDE) / (1 - GRANDE)), F16 = fermo(15), F1 = fermo(0);      // il punto che non si muove mentre ci si allontana dal riquadro i, o ci si entra
export const LARGO = [6.2, 9.8], DENTRO = [12.6, 18.2];
const vista = (t) => (t < 12 ? { f: F16, s: Math.exp(LG * (1 - morbido((t - LARGO[0]) / (LARGO[1] - LARGO[0])))) } : { f: F1, s: Math.exp(LG * morbido((t - DENTRO[0]) / (DENTRO[1] - DENTRO[0]))) });
// «si ferma a un passo dall'inizio»: mentre la luce torna indietro ci si avvicina alla partenza, se no su un telefono il passo che manca non si vede
const INIZIO = STORIA[0], VICINO = 2.3, QUI = [470, 690], accosta = (t) => morbido((t - 17.3) / 3.4);
// dal foglio dei riquadri allo schermo: ingrandimento e spostamento, in questo istante
const sguardo = (t) => { const v = vista(t), q = accosta(t), z = Math.exp(Math.log(VICINO) * q); return { k: v.s * z, o: [0, 1].map((i) => INIZIO[i] + (v.f[i] * (1 - v.s) - INIZIO[i]) * z + (QUI[i] - INIZIO[i]) * q) }; };
const su = (g, x, y) => [g.k * x + g.o[0], g.k * y + g.o[1]];
// quanti pixel si fanno in un fotogramma, nell'angolo più svelto
export const corsa = (t) => { const g = sguardo(t), a = sguardo(t - 1 / 60), b = sguardo(t + 1 / 60); return Math.max(...[[0, 0], [1920, 0], [0, 1080], [1920, 1080]].map(([X, Y]) => { const x = (X - g.o[0]) / g.k, y = (Y - g.o[1]) / g.k; return Math.hypot((b.k - a.k) * x + b.o[0] - a.o[0], (b.k - a.k) * y + b.o[1] - a.o[1]); })); };

// ------------------------------------------------------------------------------------------- le immagini
// `tavola.webp`: le quindici immagini, sedici caselle 4×4 (la prima e l'ultima si disegnano a parte). `storia/NN.webp`: il film del Big Bang, 123 fotogrammi, nove per foglio
const carica = async (via) => { const i = new Image(); i.src = new URL(via, import.meta.url).href; await i.decode(); return i; };
const FOTO = 123, FOGLI = 14;
export async function immagini(M) {
  const tavola = M.immagine(await carica('../foto/idee.webp')), fogli = []; for (let i = 1; i <= FOGLI; i++) fogli.push(await carica(`../foto/storia/${String(i).padStart(2, '0')}.webp`));
  const su = new Map(), foglio = (n) => { let o = su.get(n); if (!o) { if (su.size > 2) { const k = [...su.keys()].sort((a, b) => Math.abs(b - n) - Math.abs(a - n))[0]; M.gl.deleteTexture(su.get(k).t); su.delete(k); } o = M.immagine(fogli[n]); su.set(n, o); } return o; };      // se ne tengono tre alla volta
  return { tavola, foglio };
}
// a che fotogramma del film si è. Ogni cosa resta il tempo che serve a riconoscerla: la nebbia (0–12), la mappa della prima luce (23–30), il buio (36), le prime stelle (40–62), le galassie
const film = ((g) => (t) => clamp(g(t), 0, FOTO - 1))(piano([[11.8, 0], [12.9, 7], [13.45, 15], [13.8, 22.5], [14.55, 29.5], [15.05, 40], [15.6, 50], [16.25, 62], [17.0, 82], [18.2, 106]]));
// le prime stelle, tutte insieme, sono la cosa più chiara del film: qui, in un riquadro su fondo nero, erano un lampo rosa
const piano55 = (n) => 1 - 0.42 * Math.exp(-(((n - 55) / 7.5) ** 2));
const FULL = { x: 960, y: 540, w: 1920, h: 1080, angolo: 0 };

// la base: la sala buia, i riquadri, il film. `cielo`: la tela dell'app con il cielo di stanotte
export function quadri(M, t, I, cielo) {
  M.fondo(1); if (t > 18.3) return; const v = sguardo(t), altri = 1 - 0.94 * dolce((t - 12.5) / 1.7), finisce = 1 - dolce((t - 16.5) / 1.4), L = [], w = CW * v.k, h = CH * v.k, quieto = 1 - 0.75 * dolce((corsa(t) - 3) / 12);      // in corsa il filo diventa una striscia grigia larga quanto la strada che fa: lo si abbassa, e resta la scia delle immagini
  for (let i = 0; i < 16; i++) { const [x, y] = su(v, ...posto(i)); if (x + w / 2 < -4 || x - w / 2 > 1924 || y + h / 2 < -4 || y - h / 2 > 1084) continue; L.push({ i, x, y, w, h, angolo: 0, filo: (i ? altri : finisce) * quieto * dolce((t - LARGO[0]) / 0.45), spesso: clamp(1.9 * v.k ** 0.5, 1.9, 3.2), pieno: i ? altri : finisce }); }
  M.stanze(L, { solo: 1 }); const liv = (px) => Math.max(0, Math.log2(px / w) - 0.3);
  for (const q of L) {
    const R = [q.x - w / 2, q.y - h / 2, w, h]; if (q.i === 15) { M.tavola(cielo, R, { in: q, sfoca: liv(1920), quanto: 1 - dolce((t - 10.1) / 1.3) }); continue; }
    if (q.i) { M.tavola(I.tavola, R, { in: q, sfoca: liv(960), quanto: altri, pezzo: [(q.i % 4) / 4 + 0.0006, (q.i >> 2) / 4 + 0.0006, 0.2488, 0.2488] }); continue; }
    const f = film(t), a = Math.floor(f), k = f - a, uno = (n, quanto) => M.tavola(I.foglio(Math.floor(n / 9)), R, { in: q, sfoca: liv(n < 54 ? 640 : n < 90 ? 960 : 1280), quanto: quanto * finisce, luce: [1, 1, 1].map((z) => z * piano55(n)), pezzo: [(n % 9 % 3) / 3 + 0.0008, Math.floor(n % 9 / 3) / 3 + 0.0008, 0.3317, 0.3317] }); uno(a, 1); if (k > 0.01 && a < FOTO - 1) uno(a + 1, k);
  }
  M.stanze(L, { solo: 2, filo: OSSO });
}

// ------------------------------------------------------------------------------------------- la riga, e la luce che le corre in punta
// la riga non parte dall'inizio: le manca il primo passo. Da U0 in poi è la storia che si sa raccontare
const U0 = (() => { let u = 0; while (punto(STORIA, u)[0] < 152) u += 0.0005; return u; })(), QUANTI = 420, RIGA = spezza(pezzo(STORIA, U0, 1), QUANTI);
// il profilo della rampa antica, com'è nell'inquadratura larga (misurato su un fotogramma dell'app, in pixel): l'orlo della salita, i tre gradoni con i loro spigoli, e il piano in cima, sotto il tetto
const RAMPA = spezza([[156, 953], [330, 926], [480, 910], [560, 895], [608, 891], [656, 883], [704, 880], [800, 866], [824, 866], [944, 845], [968, 844], [1016, 837], [1064, 829], [1112, 826], [1160, 817], [1184, 817], [1232, 808], [1256, 808], [1304, 799], [1514, 773.5], [1517, 762.5], [1577, 748], [1579, 717.5], [1637, 701.5], [1640, 699], [1641.5, 670], [1763, 625], [1823, 606], [1860, 586], [1921, 575]], QUANTI);
export const DIVENTA = [24.5, 27.2];      // da riga a rampa
// la luce torna indietro fino a un passo dall'inizio; ci riprova due volte, e non passa. `spinta`: che parte di quel passo riesce a fare
// fin dove è accesa la riga: si disegna mentre Rigel dice «a tutte le misure»; la luce ci corre in punta, e alle 18,3 torna indietro da sola
const fino = (t) => dolce((t - 14.9) / 1.85), torna = (t) => 1 - morbido((t - 18.2) / 1.95), spinta = (t) => 0.52 * Math.exp(-(((t - 20.75) / 0.19) ** 2)) + 0.38 * Math.exp(-(((t - 21.45) / 0.18) ** 2));
// `fiamma`: dov'è sullo schermo la fiammella di chi sale; `chi`: dov'è chi sale (x, la testa, i piedi)
export function riga(M, t, fiamma, chi) {
  if (t < 14.9 || t > 30) return; const v = sguardo(t), p0 = posto(0), dentro = (x, y) => su(v, p0[0] - CW / 2 + x / 1920 * CW, p0[1] - CH / 2 + y / 1080 * CH), g = v.k / GRANDE, k = g < 1 ? Math.max(g, 0.4) : 1 + 0.3 * (g - 1), m = morbido((t - DIVENTA[0]) / (DIVENTA[1] - DIVENTA[0])), via = 1 - dolce((t - 27.4) / 2), nasce = dolce((t - 14.9) / 0.5);
  const P = pezzo(RIGA, 0, m > 0 ? 1 : Math.max(fino(t), 1e-4)), L = m > 0 ? RIGA.map((p, i) => { const [x, y] = dentro(...p); const X = lerp(x, RAMPA[i][0], m), Y = lerp(y, RAMPA[i][1], m), dietro = chi ? dolce((15 - Math.abs(X - chi[0])) / 6) * dolce((Y - chi[1] + 4) / 5) * dolce((chi[2] + 6 - Y) / 5) : 0; return [X, Y, lerp(4 * k, 3, m), via * (1 - dietro)]; }) : P.map(([x, y]) => [...dentro(x, y), 4 * k, nasce]); M.fili([{ P: L, alone: ALONE, largo: lerp(9 * k, 9, m) }]);
  // la luce
  let [x, y] = punto(RIGA, t < 17.5 ? fino(t) : torna(t)); const e = spinta(t); x = lerp(x, INIZIO[0], e); y = lerp(y, INIZIO[1], e); [x, y] = dentro(x, y); const c = morbido((t - 24.6) / 2.3), q = nasce * (1 - dolce((t - 26.72) / 0.6)); if (c > 0 && fiamma) { x = lerp(x, fiamma[0], c); y = lerp(y, fiamma[1], c); }
  if (q > 0.002) { const r = lerp(k, 0.42, c); M.lume(x, y, 70 * r, { colore: [1, 0.78, 0.42], quanto: 0.9 * q, cuore: 1, alone: 0.4, velo: 0.05 }); }      // solo luce: una pallina con la sua ombra, sul cielo blu, sembrava una perla grigia
  // l'inizio vero: un cerchietto vuoto. C'è già quando la luce arriva: si deve vedere dove vorrebbe andare
  const o = dolce((t - 19.15) / 0.9), sp = 1 - dolce((t - 24.3) / 0.7); if (o > 0 && sp > 0) { const C = [], n = 96, [X, Y] = dentro(...INIZIO); for (let i = 0; i <= n * o; i++) { const a = -Math.PI / 2 + i / n * 2 * Math.PI; C.push([X + 30 * Math.cos(a), Y + 30 * Math.sin(a), 3.4, sp]); } if (C.length > 1) M.fili([{ P: C, colore: OSSO, alone: 0.06 }]); }
}
export { FULL };
