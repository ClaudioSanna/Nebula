// Lo strappo, da vicino: quattro volte lo stesso disegno, sei cose tenute attorno a una settima da sei fili d'oro. Un gruppo di galassie, una galassia, il Sole con sei pianeti, un atomo di carbonio con i suoi sei elettroni.
// A ogni nome che Rigel dice i fili si tendono e cedono, le sei cose se ne vanno, e quella che resta in mezzo è già il disegno dopo. Gli ultimi due fili si mettono in fila: sono la riga, tesa da una parte all'altra del quadro.
import { dolce, morbido, nota } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
import { TIPI } from '../sempre/galassie.mjs';
import { grappolo, COLORI } from '../sempre/nuclei.mjs';
import { ALONE } from './storia.mjs';
import { indica } from './scritte.mjs';
import { strappo, STRAPPANDO } from './strappo.mjs';
const CX = 960, CY = 540, DEG = Math.PI / 180, DOVE = [[90, 318], [31, 392], [-28, 384], [-89, 316], [-150, 392], [149, 380]], STORTO = 1.9;      // dove stanno le sei (gradi, e distanza); STORTO: di quanti gradi al secondo gira tutto
// i quattro tempi: quando nasce, quanto ci mette a crescere, da quando si tende, e a che secondo cede ognuno dei sei fili
const TEMPI = [
  { nasce: 93.85, cresce: 1.05, tende: 95.15, rompe: [96.5, 96.2, 96.44, 96.28, 96.36, 96.58], centro: 92 },
  { nasce: 96.4, cresce: 0.9, tende: 97.3, rompe: [97.84, 98.06, 97.9, 98.12, 97.78, 97.98], centro: 58 },
  { nasce: 97.95, cresce: 0.95, tende: 98.85, rompe: [99.5, 99.34, 99.74, 99.58, 99.66, 99.42], centro: 50 },
  { nasce: 99.6, cresce: 1.05, tende: 100.75, rompe: [101.3, 102.12, 101.5, 101.4, 102.12, 101.62], centro: 62 },
];
const grandezza = (T, t) => Math.exp(Math.log(0.04) * (1 - morbido((t - T.nasce) / T.cresce)));
// dove sta la cosa numero i del disegno k, e che cosa fa il suo filo
function sei(k, i, t) {
  const T = TEMPI[k], s = grandezza(T, t), b = T.rompe[i], e = t - b, x = clamp((Math.min(t, b) - T.tende) / (b - T.tende), 0, 1), giro = STORTO * (t - 94.6), ultimo = k === 3 && (i === 1 || i === 4); let a = DOVE[i][0] + giro, q = 1 + 0.15 * x * x;
  if (ultimo) { const z = morbido((t - 101.05) / 0.85), m = i === 1 ? 0 : -180; a = lerp(a, m, z); q = lerp(1 + 0.05 * x, 1040 / DOVE[i][1], morbido((t - 101.15) / 0.85)); } else if (e > 0) q += 0.3 / (b - T.tende) * e * 0.6 + 7.5 * e * e;
  const d = DOVE[i][1] * q * s; return { x: CX + d * Math.cos(a * DEG), y: CY - d * Math.sin(a * DEG), a, d, s, e, teso: x, luce: dolce((t - T.nasce - 0.05) / 0.3), ultimo };
}
// il filo: dal bordo della cosa in mezzo fino a quella fuori. Quando cede si rompe a metà, e i due pezzi tornano indietro
function filo(k, i, t, z, fuori) {
  const T = TEMPI[k], c = Math.cos(z.a * DEG), n = -Math.sin(z.a * DEG), r0 = T.centro * z.s, r1 = z.d - fuori * z.s, L = []; if (r1 <= r0) return L; const sp = lerp(3.8, z.ultimo ? 3 : 2, z.teso ** 2) * Math.min(1, 0.35 + z.s), lu = z.luce * (1 + 0.35 * z.teso ** 2);
  if (z.e <= 0) { const o = z.ultimo ? 7 * liscio(101.85, 101.98, t) * Math.sin((t - 101.85) * 2 * Math.PI * 13) : 0, P = []; for (let j = 0; j <= 24; j++) { const u = j / 24, d = lerp(r0, r1, u), m = o * Math.sin(Math.PI * u); P.push([CX + c * d - n * m, CY + n * d + c * m, sp, lu]); } L.push({ P, alone: 0.14 }); return L; }
  const v = 1 - dolce(z.e / (z.ultimo ? 0.5 : 0.24)); if (v <= 0.003) return L; const rapido = 1 - (1 - clamp(z.e / (z.ultimo ? 0.42 : 0.24), 0, 1)) ** 2, meta = lerp(r0, r1, z.ultimo ? 0.02 : 0.5), pezzo = (da, a, segno) => { const P = []; for (let j = 0; j <= 16; j++) { const u = j / 16, d = lerp(da, a, u), m = 16 * segno * u * u * Math.sin(z.e * 46 + 5 * u) * (1 - rapido); P.push([CX + c * d - n * m, CY + n * d + c * m, sp, lu * v]); } L.push({ P, alone: 0.14 }); };
  if (!z.ultimo) pezzo(r0, lerp(meta, r0, rapido), 1); pezzo(r1, lerp(meta, r1, rapido), -1); return L;
}
const GALASSIE = [[2, 60, 20, 40], [5, 52, 62, -30], [3, 66, 34, 15], [7, 50, 70, 60], [1, 62, 48, -50], [8, 54, 28, 80]].map(([tipo, r, incl, rollio], i) => ({ tipo, r, incl, rollio, giro: i * 1.3 }));
const PIANETI = [[15, [0.62, 0.5, 0.4]], [21, [1.05, 0.86, 0.56]], [23, [0.22, 0.5, 1.1]], [18, [1.0, 0.36, 0.16]], [44, [0.98, 0.74, 0.5]], [31, [0.4, 0.78, 1.05]]];
const SOLE = [1.5, 1.08, 0.52], LAMPADE = [[0.6, 0.78, 1.2], [1.15, 0.86, 0.55], [0.55, 0.74, 1.25], [0.7, 0.85, 1.15], [1.2, 0.8, 0.5], [0.6, 0.8, 1.2]];
export default () => {
  let grande; const P12 = grappolo(12, 31.5, 0.4);
  return {
    nome: 'fili', da: 93.9, a: 104.7, alone: 0.1, morbida: true,      // i fili girano in fretta: con l'otturatore di sempre la scia sarebbe uno spicchio dai bordi netti
    async carica(M) { grande = M.carta(TIPI[1], 1536); },
    corsa(t) { let m = 0.4; const d = 1 / 60; TEMPI.forEach((T, k) => { if (t < T.nasce - 0.05 || t > Math.max(...T.rompe) + 0.7) return; for (let i = 0; i < 6; i++) { const a = sei(k, i, t - d), b = sei(k, i, t + d); if (Math.abs(a.x - CX) > 1150 || Math.abs(a.y - CY) > 720) continue; m = Math.max(m, Math.hypot(a.x - b.x, a.y - b.y)); } }); return t < 94.9 ? Math.max(m, 500 * (morbido((t + d - 93.9) / 0.95) - morbido((t - d - 93.9) / 0.95))) : m; },
    disegna(M, t) {
      M.fondo(lerp(1, 0.8, dolce((t - 94) / 2)) + 0.2 * dolce((t - 103.5) / 1));
      // la riga verticale del grafico si accorcia, e diventa il primo filo
      const g = morbido((t - 93.9) / 0.95); if (g < 1) { const z = sei(0, 0, t), a = [CX, CY - TEMPI[0].centro * z.s], b = [z.x, z.y + 50 * z.s], R = strappo(M, t, 1 - dolce((t - 93.9) / 0.6)), n = R.length - 1; M.fili([{ P: R.map((p, i) => [lerp(p[0], lerp(a[0], b[0], i / n), g), lerp(Math.max(p[1], -700), lerp(a[1], b[1], i / n), g), lerp(p[2], 3.8, g), 1]), alone: lerp(ALONE, 0.14, g) }]); }
      const acceso = (k) => t > TEMPI[k].nasce && t < Math.max(...TEMPI[k].rompe) + 0.75, tutte = (k) => [0, 1, 2, 3, 4, 5].map((i) => sei(k, i, t));
      // la galassia di mezzo: prima una fra le altre, poi il disegno dopo; quando i suoi fili cedono si allarga e si perde
      if (t < 98.85) { const T = TEMPI[1], f = Math.round(t * 30) / 30, e = Math.max(0, f - 97.86), r = (t) => Math.exp(lerp(Math.log(88), Math.log(330), morbido((t - T.nasce) / T.cresce))) * grandezza(TEMPI[0], t) * (1 + 0.02 * Math.max(0, t - 95) + 1.3 * Math.max(0, t - 97.86) ** 2), l = dolce((f - 94) / 0.5) * (1 - dolce(e / 0.95)) ** 2; if (l > 0.002) M.stampa(M.una('galassia', () => M.galassie([{ x: CX, y: CY, r: r(f), tipo: 1, rollio: -17, incl: 38, giro: 0.4 - 0.05 * (f - 93), luce: l * lerp(1.1, 0.95, morbido((f - T.nasce) / T.cresce)) }], M.TUTTO, 1, grande)), r(t) / r(f), [CX, CY]); }      // si disegna una volta per fotogramma; le pose la ingrandiscono soltanto. Il quadrato: l'occhio vede la radice della luce, e senza di lui il buio arriverebbe tutto negli ultimi quattro fotogrammi
      [60, 26, 34, 14].forEach((fuori, k) => { if (!acceso(k)) return; const S = tutte(k), L = []; S.forEach((z, i) => { if (!(k === 0 && i === 0 && g < 1)) L.push(...filo(k, i, t, z, k === 2 ? PIANETI[i][0] + 6 : fuori)); }); if (L.length) M.fili(L); });
      if (acceso(0)) M.galassie(tutte(0).map((z, i) => ({ ...GALASSIE[i], x: z.x, y: z.y, r: GALASSIE[i].r * z.s, giro: GALASSIE[i].giro - 0.06 * (t - 93), luce: z.luce })).filter((z) => z.r > 1 && z.x > -90 && z.x < 2010 && z.y > -90 && z.y < 1170));
      if (acceso(1)) tutte(1).forEach((z, i) => { const s = Math.max(0.1, z.s); M.lume(z.x, z.y, 84 * s, { colore: LAMPADE[i], quanto: 1.1 * z.luce, cuore: 1.4, alone: 0.55, velo: 0.02 }); });
      // il Sole: nasce nel cuore della galassia, e alla fine la sua luce si allarga e lascia il posto all'atomo
      const so = TEMPI[2], sl = dolce((t - so.nasce) / 0.35) * (1 - dolce((t - 99.75) / 0.75)); if (sl > 0) { const s = grandezza(so, t), via = dolce((t - 99.7) / 0.8), R = 46 * s * (1 + 0.5 * via); M.lume(CX, CY, 330 * Math.max(0.12, s) * (1 + 0.5 * via), { colore: [1, 0.66, 0.3], quanto: 0.9 * sl, cuore: 0.5, alone: 0.55, velo: 0.12 }); M.disco(CX, CY, R, SOLE, sl * (1 - via), 1); }
      if (acceso(2)) tutte(2).forEach((z, i) => { const r = PIANETI[i][0] * z.s; if (r > 0.3) M.disco(z.x, z.y, r, PIANETI[i][1], z.luce); });
      // l'atomo: dodici palline strette, quelle del capitolo prima, e sei elettroni
      const T = TEMPI[3], q = dolce((t - T.nasce - 0.1) / 0.4) * (1 - dolce((t - 102.9) / 1.3)); if (q > 0) { const s = grandezza(T, t), w = 0.25 * (t - 100); M.lume(CX, CY, 210 * Math.max(0.1, s), { colore: COLORI.carbonio, quanto: 0.42 * q, cuore: 0, alone: 0.5, velo: 0.35 }); for (const [x, y] of P12) M.disco(CX + s * (x * Math.cos(w) - y * Math.sin(w)), CY + s * (x * Math.sin(w) + y * Math.cos(w)), 16 * s, COLORI.carbonio, q); }
      if (acceso(3)) tutte(3).forEach((z) => { M.lume(z.x, z.y, 74 * Math.max(0.1, z.s), { colore: [0.4, 0.75, 1.25], quanto: 0.85 * z.luce, cuore: 0, alone: 0.5, velo: 0.03 }); M.disco(z.x, z.y, 11 * z.s, [0.5, 0.85, 1.35], z.luce); });
    },
    sopra(c, t) { indica(c, 1 - dolce((t - 93.9) / 0.6), ...STRAPPANDO, 'strappando'); nota(c, dolce((t - 101.4) / 0.45) * (1 - dolce((t - 104.05) / 0.6)), CX, 724, 'un istante prima della fine', { px: 46, lato: 'center' }); },
  };
};
