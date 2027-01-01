// Quello che serve a disegnare sopra le sculture di luce: le piste (un valore che cambia col tempo, senza scatti), e le scritte, le linee e le luci dentro la scena.
// Lo usano i capitoli del racconto fatti con le sculture: diverso.mjs, prima.mjs.
import { curva } from './regia.mjs';
import { clamp, lerp, liscio } from './sculture.mjs';
export const ORO = '#e8c46a', BIANCO = '#f6f4ee', NERO = '#03040a', DEG = Math.PI / 180, TAU = Math.PI * 2;
export const dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, morbido = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
export const pista = (P) => { const S = [...P].sort((a, b) => a[0] - b[0]); for (let i = 1; i < S.length; i++) if (S[i][0] - S[i - 1][0] < 1e-3) throw new Error(`due punti allo stesso secondo: ${S[i][0]}`); const g = curva(S), t0 = S[0][0], t1 = S[S.length - 1][0]; return (t) => g(clamp(t, t0, t1))[0]; };
// la media di n pose, sommate una sull'altra ('lighter'): quanto pesa la numero i. Il browser conta la trasparenza in duecentocinquantacinquesimi: con 1/n quaranta pose facevano 0,94 e trentanove 1,07, e la luce saltava quando le pose cambiavano numero. Qui la somma fa sempre uno
export const quota = (i, n) => (Math.floor((i + 1) * 255 / n) - Math.floor(i * 255 / n)) / 255;
export const fra = (t, a, b, c, d) => liscio(a, b, t) * (1 - liscio(c, d, t));      // si accende fra a e b, si spegne fra c e d

// ------------------------------------------------------------------------------------------- le scritte dentro la scena
export const lettere = (c, peso, px, sp = 0) => { c.font = `${peso} ${px}px Manrope, sans-serif`; c.letterSpacing = sp + 'px'; }, ombra = (c, b = 12, a = 0.9) => { c.shadowColor = `rgba(2,3,10,${a})`; c.shadowBlur = b; };
export function nota(c, a, X, Y, testo, { px = 46, peso = 600, colore = BIANCO, lato = 'left' } = {}) { if (a <= 0.004) return; c.save(); c.globalAlpha = a; lettere(c, peso, px); ombra(c); c.textAlign = lato; c.textBaseline = 'middle'; c.fillStyle = colore; c.fillText(testo, X, Y); c.restore(); }
export function linea(c, a, P, { colore = BIANCO, largo = 4, punta = 0, alone = 0.5 } = {}) {      // una linea lungo punti dello schermo, con la punta di freccia se serve
  if (a <= 0.004 || P.length < 2) return; c.save(); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = colore; c.lineWidth = largo; ombra(c, 10, 0.8);
  const [p, q] = [P[P.length - 2], P[P.length - 1]], L = P.slice(); let k = P.length - 2; while (k > 0 && Math.hypot(P[k].x - q.x, P[k].y - q.y) < punta * 1.2) k--; const d = Math.atan2(q.y - P[k].y, q.x - P[k].x); if (punta) L[L.length - 1] = { x: q.x - Math.cos(d) * punta * 0.8, y: q.y - Math.sin(d) * punta * 0.8 };
  c.beginPath(); L.forEach((z, i) => (i ? c.lineTo(z.x, z.y) : c.moveTo(z.x, z.y))); c.stroke(); if (punta) { c.beginPath(); c.moveTo(q.x, q.y); for (const s of [2.65, -2.65]) c.lineTo(q.x + Math.cos(d + s) * punta, q.y + Math.sin(d + s) * punta); c.closePath(); c.fill(); }
  if (alone) { c.shadowBlur = 0; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * alone * 0.35; c.lineWidth = largo * 3.2; c.beginPath(); L.forEach((z, i) => (i ? c.lineTo(z.x, z.y) : c.moveTo(z.x, z.y))); c.stroke(); } c.restore();
}
export function macchia(c, a, X, Y, rx, ry) { if (a <= 0.004) return; c.save(); c.translate(X, Y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(3,4,10,${a})`); g.addColorStop(0.55, `rgba(3,4,10,${0.8 * a})`); g.addColorStop(1, 'rgba(3,4,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }      // un'ombra morbida dietro a una scritta
export function lume(c, a, X, Y, r, colore = '255,226,168') { if (a <= 0.004) return; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,252,244,${a})`); g.addColorStop(0.12, `rgba(${colore},${0.85 * a})`); g.addColorStop(0.4, `rgba(${colore},${0.18 * a})`); g.addColorStop(1, `rgba(${colore},0)`); c.fillStyle = g; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); c.restore(); }
