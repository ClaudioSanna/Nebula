// Il vuoto che cambia: qui la riga non c'è, e nemmeno un'indicazione per la musica. C'è un campo di trattini di luce tutti in piedi, fermi, come matite ritte su un tavolo: stanno, ma coricati starebbero meglio.
// In un punto qualsiasi se ne corica uno, poi i vicini: è una bolla, che prima sta e poi si allarga sempre più in fretta, fin quasi alla velocità della luce. Il raggio segue la formula di Coleman, con l'orologio che avrebbe chi viaggia sulla parete: r = r₀ cosh(τ). Così parte adagio, e il fronte corre più in fretta proprio quando Rigel dice «alla velocità della luce». Quando arriva da noi, la scena è già un'altra.
import { dolce } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
// il tavolo visto da sopra, con le verticali dritte: F la lente, ALTA la camera, CIELO dov'è l'orizzonte (sopra resta il nero, per il nome del finale)
const F = 1150, ALTA = 3.5, CIELO = 300, PX = 1.06, PZ = 1.06, ALTE = 0.62, QUI = [1.5, 12.2], R0 = 1.35, NASCE = 144.75, PARTE = 147.75, PASSO = 1.15, CADE = 0.66;
let seme = 41; const ca = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
const MATITE = (() => { const L = []; for (let j = 0; j < 27; j++) { const z = 3.3 + j * PZ, m = Math.ceil((960 / F * z + 1.2) / PX); for (let i = -m; i <= m; i++) { const x = (i + (j % 2) * 0.5) * PX + 0.02, d = Math.hypot(x - QUI[0], z - QUI[1]); L.push({ x, z, d, f: ca() * 6.28, g: 0.72 + 0.28 * ca(), storta: (ca() - 0.5) * 0.16, tardi: 0.1 * ca() }); } } const a = L.reduce((p, q) => (q.d < p.d ? q : p)); a.prima = true; for (const q of L) q.d = Math.hypot(q.x - a.x, q.z - a.z); return L.sort((p, q) => q.z - p.z); })();
// a che secondo si corica quella che sta a distanza d: la prima da sola, poi le vicine, poi il fronte della bolla
const quando = (m) => (m.prima ? NASCE : m.d < R0 ? NASCE + 0.6 + 0.8 * (m.d / R0) : PARTE + PASSO * Math.acosh(m.d / R0)) + (m.prima ? 0 : m.tardi);
// cade come una matita: parte piano, arriva in fretta, e rimbalza appena
const cade = (e) => { const u = clamp(e / CADE, 0, 1); return e <= 0 ? 0 : u * u * (1.7 - 0.7 * u) - (e > CADE ? 0.06 * Math.exp(-(e - CADE) / 0.14) * Math.abs(Math.sin((e - CADE) * 12)) : 0); };
// quando Rigel dice «stabile» la parola sta in mezzo alle matite: quelle dietro le lettere si abbassano quasi del tutto, e poi tornano
const dietro = (x, y) => Math.exp(-((((x - 405) / 370) ** 2 + ((y - 528) / 125) ** 2) ** 2));
const PRIMA = [0.36, 0.47, 0.72], DOPO = [0.66, 0.44, 0.66], vedi = (x, y, z) => [960 + F * x / z, CIELO + F * (ALTA - y) / z];
export default () => ({
  nome: 'vuoto', da: 134.2, a: 153.4, alone: 0.12,
  corsa: (t) => (t > NASCE && t < 153.3 ? 9 : t > 139.4 ? 2.2 : 0.4),
  disegna(M, t) {
    const c = dolce((t - 134.2) / 1.6), trema = 0.05 * dolce((t - 139.6) / 1) * (1 - dolce((t - 142.6) / 1.6));      // «potrebbe non essere il più stabile»: per un momento tremano tutte
    M.fondo(1, undefined, [lerp(0.2, 0.5, c), lerp(0.1, 0.3, c), lerp(0.75, 0.8, c)]); const L = [], parola = dolce((t - 140.4) / 0.8) * (1 - dolce((t - 143.9) / 0.9));
    for (const m of MATITE) {
      const q = dolce((t - 134.3 - 0.045 * m.d) / 1.5) * liscio(30.5, 17, m.z) * liscio(4.4, 5.3, m.z); if (q < 0.003) continue; const e = t - quando(m), k = cade(e), a = Math.PI / 2 * (1 - k) + (1 - k) * (0.022 * Math.sin(0.8 * t + m.f) + trema * Math.sin(5.2 * t + 3 * m.f)), lungo = ALTE * Math.cos(a), su = ALTE * Math.sin(a), A = vedi(m.x, 0, m.z), B = vedi(m.x + lungo * Math.cos(m.storta), su, m.z - lungo * Math.sin(m.storta)), sp = clamp(52 / m.z, 1.5, 13), col = clamp(e / 1.1, 0, 1), C = PRIMA.map((v, i) => lerp(v, DOPO[i], col)), lu = q * m.g * (1 - 0.88 * parola * (parola > 0 ? dietro(A[0], (A[1] + B[1]) / 2) : 0));
      L.push({ P: [[A[0], A[1], sp, lu * lerp(0.28, 0.62, k)], [B[0], B[1], sp, lu]], colore: C, alone: 0.13, largo: 2.2 * sp });
    }
    M.fili(L, { unito: false });
  },
});
