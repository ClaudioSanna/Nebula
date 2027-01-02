// La persona dell'ultimo capitolo, piccola, sull'altare: una sagoma scura in mantello, con i capelli raccolti. Cammina lungo la rampa con una fiammella in mano; poi sta ferma in cima e guarda la Luna.
// Non ha un'epoca e non ha un volto: è chi saliva la rampa cinquemila anni fa e chi guarda stasera. È un cartoncino disegnato, messo fra le pietre dell'altare dell'app, alto quanto una persona vera (un metro e sessantacinque); il profilo grande sta in busto.mjs.
import * as THREE from 'three';
import { CONTORNO, ciocche } from './busto.mjs';
const TAU = 2 * Math.PI, LW = 1.1, LH = 2.2, FONDO = 0.06, dritto = (x, w, h, px) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(px, 0, 0, -px, w * 0.46, h - FONDO * px); x.fillStyle = x.strokeStyle = '#000'; x.lineCap = x.lineJoin = 'round'; };
// di lato, rivolta a destra. `f`: a che punto è del passo (0–1 = due passi). `luce`: quanto la fiammella la schiarisce; `pila`: quanto la schiarisce la lampada, che la sostituisce quando l'altare diventa quello di oggi
function cammina(x, f, luce, px, pila = 0) {
  const a = f * TAU, h = 0.018 * Math.abs(Math.cos(a)), o = 0.035 * Math.cos(a), strada = (P) => { x.beginPath(); P.forEach(([X, Y], i) => (i ? x.lineTo(X, Y) : x.moveTo(X, Y))); x.closePath(); x.fill(); };
  for (const k of [0, 1]) { const q = a + k * Math.PI, p = 0.20 * Math.cos(q), s = 0.07 * Math.max(0, -Math.sin(q)); strada([[p - 0.07, s], [p + 0.15, s + 0.01], [p + 0.12, s + 0.06], [p + 0.03, s + 0.10], [p * 0.6 + 0.04, 0.45], [p * 0.6 - 0.09, 0.45]]); }
  x.beginPath(); x.moveTo(-0.24 + o * 0.6, 0.24 + h); x.bezierCurveTo(-0.25, 0.62 + h, -0.23, 1.02 + h, -0.155, 1.26 + h); x.bezierCurveTo(-0.13, 1.35 + h, -0.07, 1.40 + h, -0.035, 1.425 + h); x.lineTo(0.055, 1.42 + h); x.bezierCurveTo(0.10, 1.38 + h, 0.15, 1.32 + h, 0.165, 1.20 + h); x.bezierCurveTo(0.20, 0.95 + h, 0.19, 0.60 + h, 0.25 + o, 0.22 + h); x.bezierCurveTo(0.12, 0.19 + h, -0.10, 0.19 + h, -0.24 + o * 0.6, 0.24 + h); x.fill();
  const tondo = (X, Y, a1, b1, g = 0) => { x.beginPath(); x.ellipse(X, Y + h, a1, b1, g, 0, 7); x.fill(); }; tondo(0.035, 1.545, 0.088, 0.112, 0.16); tondo(-0.012, 1.56, 0.088, 0.095); tondo(-0.105, 1.505, 0.042, 0.045); strada([[0.11, 1.55 + h], [0.147, 1.525 + h], [0.11, 1.505 + h]]); x.fillRect(-0.03, 1.38 + h, 0.085, 0.10);
  x.lineWidth = 0.075; x.beginPath(); x.moveTo(0.08, 1.26 + h); x.lineTo(0.20, 1.09 + h); x.lineTo(0.36, 1.19 + h); x.stroke();
  if (luce > 0) chiara(x, 0.40, 1.30 + h, luce, CALDA); if (pila > 0) chiara(x, 0.40, 1.30 + h, 0.8 * pila, FREDDA);
}
// la luce di una fiamma o di una lampada sulla sagoma: solo dove la sagoma c'è già
const CALDA = ['255,170,80', '230,120,45', '150,62,20', '60,20,5'], FREDDA = ['226,234,255', '150,166,205', '70,82,112', '20,26,40'];
function chiara(x, X, Y, q, [A, B, C, D]) { x.globalCompositeOperation = 'source-atop'; const g = x.createRadialGradient(X, Y, 0.02, X, Y, 0.95); g.addColorStop(0, `rgba(${A},${q})`); g.addColorStop(0.25, `rgba(${B},${0.55 * q})`); g.addColorStop(0.55, `rgba(${C},${0.16 * q})`); g.addColorStop(1, `rgba(${D},0)`); x.fillStyle = g; x.fillRect(-1, 0, 2, 2.2); x.globalCompositeOperation = 'source-over'; x.fillStyle = x.strokeStyle = '#000'; }
// chi sta fermo in cima e guarda la Luna. È la stessa persona del profilo grande (busto.mjs): lo stesso contorno, ridotto alle misure vere, e sotto un mantello che arriva quasi ai piedi. Prima era una sagoma di spalle con i capelli raccolti di lato, e da vicino la crocchia sembrava un muso.
// `s`: i secondi, per il lembo del mantello che si muove appena. `orlo`: quanto la Luna le accende il viso e il petto. `che`: «tutta», oppure solo le «gambe» o solo il «corpo» (il video breve disegna il corpo a parte, nitido a qualunque ingrandimento, con le ciocche sciolte)
export const vento = (s) => 0.012 * Math.sin(s * 0.9) + 0.006 * Math.sin(s * 2.1 + 1);
const Q = 0.000433, X0 = 310, Y0 = 143, ALTA = 1.67, FIGURA = CONTORNO.map(([X, Y]) => [(X - X0) * Q, ALTA - (Y - Y0) * Q]);      // metri per pixel del profilo grande; la cima della testa sta a un metro e sessantasette (il mento è alzato)
const arco = (a, b, c, d, n = 24) => Array.from({ length: n + 1 }, (_, k) => { const u = k / n, v = 1 - u; return [0, 1].map((i) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]); }), oltre = (a, b, q) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + (a[0] - b[0]) / l * q, a[1] + (a[1] - b[1]) / l * q]; };      // `oltre`: si continua dritto oltre `a`, venendo da `b`, per `q` metri: così il mantello si attacca al profilo senza spigoli
// il contorno, in metri (y in su): dal lembo di dietro su per la schiena, la nuca, la testa, il viso, e giù per il petto fino al lembo davanti
export function contorno(s) {
  const v = vento(s), g = FIGURA[0], p = FIGURA[FIGURA.length - 1]; return [...arco([-0.245 + v * 0.6, 0.30], [-0.262, 0.62], oltre(g, FIGURA[8], 0.22), g), ...FIGURA.slice(1), ...arco(p, oltre(p, FIGURA[FIGURA.length - 9], 0.22), [0.262, 0.62], [0.295 + v * 1.8, 0.33]).slice(1)];
}
// `pila`: quanto è accesa la lampada che tiene davanti a sé; `braccio`: 1 teso, 0 sotto il mantello
export const LUME = [0.33, 1.07];
export function ferma(x, s, orlo, che = 'tutta', pila = 0, braccio = 0) {
  if (che !== 'corpo') for (const a of [-0.07, 0.10]) { x.beginPath(); x.moveTo(a - 0.045, 0.34); x.lineTo(a + 0.055, 0.34); x.lineTo(a + 0.04, 0.07); x.lineTo(a + 0.13, 0.03); x.lineTo(a + 0.14, 0); x.lineTo(a - 0.05, 0); x.lineTo(a - 0.04, 0.06); x.closePath(); x.fill(); }
  if (che === 'gambe') return; const v = vento(s), P = contorno(s); x.beginPath(); P.forEach(([X, Y], i) => (i ? x.lineTo(X, Y) : x.moveTo(X, Y))); x.bezierCurveTo(0.24 + v * 1.6, 0.29, 0.17 + v, 0.285, 0.09 + v, 0.275); x.bezierCurveTo(-0.01 + v, 0.255, -0.14 + v, 0.265, -0.245 + v * 0.6, 0.30); x.closePath(); x.fill();
  if (braccio > 0) { x.lineWidth = 0.075; x.beginPath(); x.moveTo(0.08, 1.15); x.lineTo(0.08 + (LUME[0] - 0.11) * braccio, 1.15 + (LUME[1] - 1.17) * braccio); x.stroke(); }
  if (pila > 0) chiara(x, LUME[0] + 0.03, LUME[1] + 0.02, 0.8 * pila, FREDDA);
  if (che === 'corpo') { x.save(); x.transform(Q, 0, 0, -Q, -X0 * Q, ALTA + Y0 * Q); ciocche(x); x.restore(); }
  if (orlo > 0) { x.globalCompositeOperation = 'source-atop'; x.lineWidth = 0.03; x.strokeStyle = `rgba(232,196,106,${orlo})`; x.beginPath(); P.slice(24 + Math.round(FIGURA.length * 0.40), P.length - 8).forEach(([X, Y], i) => (i ? x.lineTo(X, Y) : x.moveTo(X, Y))); x.stroke(); x.globalCompositeOperation = 'source-over'; }
}
// dove sta la fiammella di chi cammina (i piedi in p, la camera in cam), senza disegnare niente
export const mano = (p, cam, f) => { const a = Math.atan2(cam[0] - p[0], cam[2] - p[2]); return [p[0] + 0.40 * Math.cos(a), p[1] + 1.25 + 0.018 * Math.abs(Math.cos(f * TAU)), p[2] - 0.40 * Math.sin(a)]; };
// mette la persona nella scena dell'altare. `px`: quanti pixel del disegno per metro (almeno quanti ne occuperà sullo schermo)
export function persona(K, px = 240) {
  const s = K.app.altare.s, w = Math.round(LW * px), h = Math.round(LH * px), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.premultiplyAlpha = true; tex.anisotropy = 4;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, premultipliedAlpha: true }), o = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), m); o.renderOrder = 15; o.visible = false; s.B.add(o);
  const posa = (p, cam) => { const a = Math.atan2(cam[0] - p[0], cam[2] - p[2]), q = 0.04 * LW; o.rotation.set(0, a, 0); o.position.set(p[0] + q * Math.cos(a), p[1] + LH / 2 - FONDO, p[2] - q * Math.sin(a)); o.visible = true; tex.needsUpdate = true; return a; };
  return { o, nascondi: () => (o.visible = false),
    // i piedi in p; rende il punto della fiammella
    cammina(p, cam, f, luce = 1, pila = 0) { dritto(x, w, h, px); cammina(x, f, luce, px, pila); posa(p, cam); return mano(p, cam, f); },
    ferma(p, cam, t, orlo = 0, che = 'tutta', pila = 0, braccio = 0) { dritto(x, w, h, px); ferma(x, t, orlo, che, pila, braccio); posa(p, cam); } };
}
// la fiammella: una fiamma dell'app, piccola, con la sua luce sulle pietre. `quanto` 0 la spegne. Resta accesa anche mentre l'altare cambia epoca (l'app, invece, in quei secondi spegne i fuochi)
export function fiammella(K, p, quanto = 1, grande = 0.16, forza = 9) {
  const s = K.app.altare.s, g = s.fiamme.geometry, A = g.getAttribute('aF'), G = g.getAttribute('aG'); s.fu = []; s.fuoco = 0;
  if (!s._mia) { s._mia = { q: null }; const passo = s.passo; s.passo = function (...v) { passo.apply(this, v); const q = this._mia.q; if (!q) return; this.u.uFiamma.value = 1; this.fiamme.visible = true; this.u.uF.value[0].set(q[0], q[1], q[2], q[3] * 0.33 * (0.82 + 0.11 * Math.sin(this.t * 9.1) + 0.07 * Math.sin(this.t * 17.3))); }; }
  if (!(quanto > 0)) { g.instanceCount = 0; s._mia.q = null; return; } const a = [], b = []; for (let i = 0; i < 2; i++) { a.push(p[0], p[1] + 0.02, p[2], grande * (1 - 0.15 * i) * Math.sqrt(quanto)); b.push(0, 0.3 + i * 0.37, 0.4, i); } A.array.set(a); G.array.set(b); A.needsUpdate = G.needsUpdate = true; g.instanceCount = 2; s._mia.q = [p[0], p[1] + 0.12, p[2], forza * quanto];
}
