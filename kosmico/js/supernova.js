// La supernova 1987A, dalla stella che non sa ancora di stare per esplodere fino a oggi. Il tempo è quello dell'app: a ogni data si vede quello che dalla Terra si vedeva (o si sarebbe visto, da vicino) quel giorno.
// La palla di fuoco e i resti sono la stessa nube: ogni pezzo di gas viaggia dritto alla sua velocità, quindi il disegno è fisso nello spazio delle velocità e si allarga soltanto. Prima è opaca e se ne vede la
// superficie (raggio e temperatura misurati nel 1987), poi si dirada con il quadrato del tempo e ci si vede dentro. Gli anelli c'erano già da ventimila anni: li accende il lampo, quando la sua luce ci arriva, e il
// ritardo di ogni punto è calcolato (è così che se ne misurò la distanza). Poi, dal 1995, li raggiunge l'onda d'urto. La luminosità è compensata: al massimo era decine di migliaia di volte più forte di oggi.
import * as THREE from 'three';
import { COMMON, SKY_VERT } from './shaders.js';
import { Modelli, nuvole, quadro, subito, STRATO, LUCE } from './lente.js';
import { DEG, TAU, clamp, smoothstep, vnorm, vcross, vdot, vscale, vadd, jdFromMs } from './util.js';
import { assi } from './buchidati.js';
import { SN, GIORNI_A, palla, splende, distanzaSN, urtoSN, giornoDa } from './estremidati.js';

const VMAX = 3700 * 86400;                         // km al giorno: fin dove arriva il gas che si vede bene
// quanto è fitto il gas a velocità w (in unità di VMAX): un cuore quasi uniforme, e fuori cala in fretta
const fitto = (w) => 1 / (1 + (w / 0.6) ** 9);
const quanto = (w) => { let s = 0; const n = 60, f = Math.pow(8, 1 / n); let a = w; for (let i = 0; i < n; i++) { const b = a * f; s += fitto(Math.sqrt(a * b)) * (b - a); a = b; } return s; };      // quanto gas c'è da w in fuori
export function nube(T) {                          // dove sta la superficie e quanto è opaca: κ è scelta perché la superficie cada dove la si misurò; dopo il centotrentesimo giorno cala col quadrato del tempo
  const t = Math.max(T, 0.1), Rf = palla(t).R, wf = Rf / (VMAX * t), k = (s) => { const w = palla(s).R / (VMAX * s); return 0.667 / quanto(w); };
  return { Rf, wf, kappa: t < 130 ? k(t) : k(130) * (130 / t) ** 2, R: Math.max(1.8 * Rf, 1.2 * VMAX * t) };
}

const FRAG = /* glsl */ `${COMMON}
precision highp sampler3D;
in vec3 vDir;
uniform vec3 uC, uL1, uL2, uAn;      // spazio della vista: verso il centro, i due lobi del gas più interno, l'asse degli anelli
uniform mat3 uGal;
uniform float uD, uMix, uTempo, uStella, uLampo, uFondo;
uniform vec4 uF;                 // raggio della superficie, temperatura, quanto è ancora una palla di fuoco (1 → 0), esposizione
uniform vec4 uG;                 // velocità al bordo (in unità di VMAX), opacità, luce propria del gas, polvere
uniform vec3 uH;                 // quanto lo scaldano i raggi X dell'anello, quanto si vede il punto al centro, l'onda dei neutrini
uniform int uPassi;
uniform sampler3D uNuv;
layout(location = 0) out vec4 outColor;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 nuv(vec3 p){ vec2 a = texture(uNuv, p).rg, b = texture(uNuv, p * 2.7 + 0.37).rg; return a * 0.66 + b * 0.34; }
void main(){
  vec3 d = normalize(vDir), k = cross(d, uC); float b = dot(d, uC) * uD, h2 = dot(k, k) * uD * uD, h = sqrt(h2); vec3 o = -uC * uD, col = vec3(0.0); float Tr = 1.0;
  if (uStella > 0.0){                                                   // la stella di prima: una supergigante azzurra
    float R = uF.x; vec3 cs = blackbody(uF.y) * vec3(0.5, 0.74, 1.12);
    if (h < R && b > 0.0){ vec3 n = (o + d * (b - sqrt(R * R - h2))) / R, q = uGal * n; float mu = sqrt(max(0.0, 1.0 - h2 / (R * R))), g = nuv(q * 0.9 + vec3(uTempo * 0.004)).r, f = nuv(q * 2.6 - vec3(uTempo * 0.006)).g;
      col = cs * (0.42 + 0.58 * mu) * (0.3 + 0.75 * g + 0.5 * f) * 0.95 * uStella; Tr = 1.0 - uStella * smoothstep(1.0, 0.985, h / R); }
    float e = max(h - R, 0.0) / R; col += cs * (0.42 * exp(-e * 7.0) + 0.12 * exp(-e * 1.9)) * uStella * (h < R ? 0.25 : 1.0) * step(0.0, b);
  }
  if (uStella < 1.0 && h2 < 1.0){
    float s = sqrt(1.0 - h2), t0 = max(b - s, 0.0), t1 = b + s, Rf = uF.x, passo = (t1 - t0) / float(uPassi), j = ign(gl_FragCoord.xy), t = t0, veduto = 1.0; vec3 cb = blackbody(uF.y); bool fuoco = uF.z > 0.001; float vel = uG.x;
    if (t1 > 0.0) for (int i = 0; i < 128; i++){
      if (t >= t1 || Tr < 0.015) break; vec3 p = o + d * t; float r = length(p); float ds = passo; if (fuoco) ds = mix(passo, clamp(0.3 * (r - 0.86 * Rf), 0.03 * Rf, passo), min(1.0, uF.z * 3.0));
      float tt = t + ds * (i == 0 ? j : 0.5 + 0.5 * (j - 0.5)); p = o + d * tt; r = length(p); float w = r * vel; t += i == 0 ? ds * j + 0.5 * ds : ds;
      vec3 u = uGal * p / max(r, 1e-5); vec2 n = nuv(u * (0.42 + 0.34 * log(1.0 + 2.6 * w))); float bat = n.x, fil = n.y;
      float ro = 1.0 / (1.0 + pow(w / 0.6, 9.0)) * exp(3.1 * (bat - 0.5) + 1.2 * (fil - 0.5)), ta = uG.y * vel * ro * ds, a = 1.0 - exp(-ta); vec3 S = vec3(0.0);
      if (fuoco){ float x = r / Rf, q = pow(clamp(x, 0.7, 3.0), -0.8) * (0.9 + 0.34 * (bat - 0.5) + 0.42 * (fil - 0.5)); S = pow(blackbody(uF.y * (0.35 + 0.65 * q * q)), vec3(1.55)) * pow(q, 4.6) * uF.w * uF.z; }
      vec3 em = vec3(0.0);
      if (uG.z > 0.0 && w < 1.3){ vec3 m = p * vel; vec3 e1 = m - uL1, e2 = m - uL2; float l1 = exp(-dot(e1, e1) / 0.062), l2 = exp(-dot(e2, e2) / 0.075), eq = exp(-pow(dot(m, uAn) / 0.45, 2.0));
        vec2 k2 = nuv(uGal * m * 0.62 + 0.21); float fi = smoothstep(0.34, 0.86, k2.y), gr = smoothstep(0.3, 0.82, k2.x), largo = exp(-pow(w / 0.55, 4.0)), bordo = exp(-pow((w - 0.72) / 0.13, 2.0)) * eq;
        em = vec3(1.0, 0.14, 0.2) * (0.05 + 1.1 * fi * gr) * largo * 0.62 + vec3(0.1, 0.62, 0.86) * (0.06 + 3.0 * fi * fi * gr + 0.5 * gr * gr) * (l1 + 0.9 * l2) * 1.35 + vec3(1.0, 0.2, 0.3) * (0.04 + 1.5 * fi * gr) * bordo * uH.x * 0.8;
        em = mix(vec3(1.0, 0.34, 0.12) * (0.3 + 1.3 * gr) * exp(-pow(w / 0.5, 3.0)) * 1.5, em, smoothstep(0.0, 0.55, uH.z)) * uG.z;
        float po = uG.w * smoothstep(0.42, 0.2, w) * (0.1 + 1.9 * smoothstep(0.42, 0.75, bat)) * (0.4 + 1.2 * gr); a = 1.0 - (1.0 - a) * exp(-po * ds * vel); S += vec3(0.10, 0.012, 0.006) * uG.w * 0.02;
      }
      col += Tr * (S * a + em * ds * vel); Tr *= 1.0 - a; if (tt < b) veduto = Tr;
    }
    // al centro, da quando la polvere si è diradata: l'argon ionizzato visto da Webb, acceso da una stella di neutroni appena nata
    if (uH.y > 0.0){ float g = h * vel; col += veduto * uH.y * (vec3(0.25, 0.55, 1.0) * (0.9 * exp(-g * g / 0.0009) + 0.16 * exp(-g / 0.05)) + vec3(1.0) * 1.6 * exp(-g * g / 0.00006)); }
  }
  if (uLampo > 0.0){ float g = h / max(uF.x, 1e-4); col += blackbody(uF.y) * uLampo * (2.4 * exp(-g * 0.9) + 0.5 / (1.0 + g * g * 0.25)); }        // l'istante in cui l'urto buca la superficie
  vec3 fd = uGal * d; float f1 = texture(uNuv, fd * 0.31 + 0.6).r, f2 = texture(uNuv, fd * 0.83 + 0.1).r; col += Tr * uFondo * (vec3(0.42, 0.06, 0.08) * f1 * f1 * (0.35 + 0.9 * f2) + vec3(0.05, 0.07, 0.17) * (1.0 - f1) * f2);
  outColor = vec4(col, 1.0 - Tr) * uMix;
}`;

// Gli anelli, la clessidra di gas che li unisce, le perle accese dall'urto: tante macchie morbide, ognuna col suo ritardo
const VERT = /* glsl */ `${COMMON}
in vec3 aP; in vec4 aA; in vec3 aB;    // posizione (in raggi dell'anello); grandezza, luce, tipo, caso; quando si accende (giorni), quanto in fretta si spegne, angolo
uniform vec3 uC, uX, uY, uN, uE; uniform vec2 uProj, uPx; uniform float uT, uUrto, uMix, uVivo;
out vec3 vCol;
void main(){
  vec3 p = aP; float tipo = aA.z, l = aA.y, T = uT, g = aA.x; if (tipo > 4.5 && tipo < 5.5) p *= uUrto;
  vec3 v = uC + p.x * uX + p.y * uY + p.z * uN; float w = -v.z, on = (length(p) - dot(p, uE)) * ${GIORNI_A.toFixed(1)}, q = T - on, acceso = smoothstep(0.0, 22.0, q), fronte = exp(-max(q, 0.0) / 55.0);
  vec3 verde = vec3(0.35, 0.95, 0.92), rosa = vec3(1.0, 0.26, 0.24), c;
  if (tipo < 0.5){                    // anello interno: il lampo lo accende, poi si spegne piano; dal 2001 lo riaccende l'urto
    float f = acceso * (0.2 + 0.8 * exp(-q / 900.0)) * exp(-max(0.0, q - 900.0) / 4200.0), s = smoothstep(4300.0, 7600.0, T + 900.0 * (aA.w - 0.5)) * exp(-max(0.0, T - 8300.0) * aB.y / 9000.0);
    c = mix(verde, rosa, smoothstep(20.0, 420.0, q)) * f * (1.7 + 2.6 * fronte) + mix(vec3(1.0, 0.5, 0.36), rosa, 0.25) * 0.95 * s;
  } else if (tipo < 1.5){             // le perle: grumi più fitti dell'anello, raggiunti uno alla volta
    float s = smoothstep(aB.x, aB.x + 1300.0, T) * exp(-max(0.0, T - 8000.0) * aB.y / 9000.0), f = acceso * exp(-q / 700.0) * 0.12; c = vec3(1.0, 0.8, 0.66) * s + verde * f;
  } else if (tipo < 2.5) c = mix(verde, vec3(1.0, 0.24, 0.16), smoothstep(20.0, 500.0, q)) * acceso * (0.42 + 0.7 * exp(-q / 1500.0)) * (1.5 + 2.2 * fronte);
  else if (tipo < 3.5) c = mix(vec3(0.3, 0.75, 1.0), vec3(0.55, 0.25, 0.6), smoothstep(10.0, 300.0, q)) * acceso * (0.1 + 0.9 * exp(-q / 170.0)) * (1.0 + 2.5 * fronte);
  else if (tipo < 4.5) c = vec3(1.0, 0.45, 0.3) * smoothstep(aB.x, aB.x + 2500.0, T);          // fuori dall'anello: dal 2013
  else if (tipo > 5.5) c = aB;                                                                  // le stelle attorno
  else c = vec3(0.34, 0.3, 1.0) * smoothstep(1000.0, 2200.0, T) * (0.45 + 0.55 * smoothstep(3500.0, 8000.0, T));      // il fronte d'urto, che brilla nei raggi X e nelle onde radio
  float px = g / max(w, 1e-4) * uProj.y * uPx.y * 2.0, m = max(px, 2.2); l *= min(1.0, px * px / (m * m)) * (tipo > 5.5 ? 1.0 : smoothstep(0.02, 0.12, w)); if (tipo > 5.5) { m = max(2.4, aA.x * uPx.y / 585.0); l = aA.y; } if (m > 220.0){ l *= 220.0 / m; m = 220.0; }
  l *= 0.88 + 0.24 * sin(aA.w * 40.0 + uVivo * (0.4 + aA.w)); vCol = c * l * uMix; gl_PointSize = m;
  gl_Position = max(vCol.r, max(vCol.g, vCol.b)) < 0.0015 || w <= 0.0 ? vec4(0.0, 0.0, 2.0, 1.0) : vec4(v.xy * uProj, 0.0, w);
}`;
const PUNTI = /* glsl */ `${COMMON}
in vec3 vCol; layout(location = 0) out vec4 outColor;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; outColor = vec4(vCol * (exp(-4.2 * r) - 0.015), 0.0); }`;

// da lontano, nei mesi del massimo, brilla come cento milioni di Soli: dalla Terra si vedeva a occhio nudo
const FARO_V = /* glsl */ `${COMMON}
uniform vec3 uP; uniform vec2 uProj; uniform float uPt; void main(){ gl_Position = vec4(uP.xy * uProj, 0.0, -uP.z); gl_PointSize = uPt; }`;
const FARO_F = /* glsl */ `${COMMON}
uniform vec3 uCol; layout(location = 0) out vec4 outColor; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard; float s = 1.0 - r; outColor = vec4(uCol * (exp(-r * r * 60.0) * 2.0 + 0.22 * s * s * s / (0.12 + r)), 0.0); }`;

function* macchie(e, an, vicine) {                          // e: verso la Terra nel riferimento degli anelli; an(PA): l'angolo sull'anello del punto che dalla Terra si vede in quella direzione
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, g = () => (rnd() + rnd() + rnd() - 1.5) * 0.8, P = [], A = [], B = [], metti = (p, a, b) => { P.push(...p); A.push(...a); B.push(...b); };
  const grumi = Array.from({ length: 24 }, () => [rnd() * TAU, 0.03 + 0.12 * rnd(), 0.5 + rnd()]), fitto = (f) => { let k = 0.55; for (const [a, l, q] of grumi) { const d = Math.atan2(Math.sin(f - a), Math.cos(f - a)); k += 0.55 * q * Math.exp(-d * d / (l * l)); } return k; };
  const spegne = (f) => { const d = Math.atan2(Math.sin(f - an(140)), Math.cos(f - an(140))); return 0.5 + 1.1 * Math.exp(-d * d / 0.9); };      // il lato sud-est si sta spegnendo per primo
  for (let i = 0; i < 1500; i++) { const f = TAU * (i + rnd()) / 1500, r = 1 + 0.035 * g(), k = 0.35 + 0.65 * rnd(); metti([r * Math.cos(f), r * Math.sin(f), 0.03 * g()], [0.026 + 0.034 * k, 0.085 * fitto(f) * (0.5 + 0.5 * rnd()), 0, rnd()], [0, spegne(f), f]); }
  yield;
  // le perle: la prima nel 1995 a 29 gradi da nord verso est, poi altre tre a est e una a sud-ovest, poi tutte
  const primi = [[29, 2930], [91, 4300], [106, 4450], [123, 4500], [230, 4650]], N = 28; for (let i = 0; i < N; i++) {
    const [pa, t] = i < 5 ? primi[i] : [0, 4750 + 1500 * rnd()], f = i < 5 ? an(pa) : an(29) + TAU * (i - 4 + 0.6 * (rnd() - 0.5)) / (N - 4), r = 0.985 + 0.02 * g(), q = 0.55 + 0.75 * rnd(), p = [r * Math.cos(f), r * Math.sin(f), 0.015 * g()];
    metti(p, [0.034 + 0.014 * q, 1.35 * q, 1, rnd()], [t, spegne(f), f]); metti(p, [0.1 + 0.05 * q, 0.13 * q, 1, rnd()], [t, spegne(f), f]);
    for (let j = 0; j < 3; j++) metti([p[0] * (1 + 0.02 * g()) - 0.035 * g() * p[1], p[1] * (1 + 0.02 * g()) + 0.035 * g() * p[0], 0.02 * g()], [0.02 + 0.015 * rnd(), 0.5 * q * rnd(), 1, rnd()], [t + 300 * rnd(), spegne(f), f]);
  }
  for (const z of [1, -1]) { for (let i = 0; i < 1500; i++) { const f = TAU * (i + rnd()) / 1500, r = 2.2 * (1 + 0.012 * g()), k = 0.75 + 0.35 * Math.sin(f * 3 + z) * Math.sin(f * 7 + 2 * z); metti([r * Math.cos(f) + 0.05 * z, r * Math.sin(f), z * 1.6 + 0.03 * g()], [0.022 + 0.03 * rnd(), 0.052 * k, 2, rnd()], [0, 1, f]); } yield; }
  for (let i = 0; i < 4200; i++) { const z = (rnd() < 0.5 ? -1 : 1) * Math.pow(rnd(), 0.8) * 1.6, f = TAU * rnd(), r = (1 + 1.2 * Math.pow(Math.abs(z) / 1.6, 0.85)) * (1 + 0.02 * g()); metti([r * Math.cos(f), r * Math.sin(f), z], [0.11 + 0.1 * rnd(), 0.0085 * (0.4 + 0.9 * rnd()), 3, rnd()], [0, 1, f]); }
  yield;
  for (let i = 0; i < 70; i++) { const f = TAU * rnd(), r = 1.1 + 0.17 * rnd(); metti([r * Math.cos(f), r * Math.sin(f), 0.05 * g()], [0.022 + 0.02 * rnd(), 0.2 * rnd(), 4, rnd()], [9400 + 2400 * rnd(), 1, f]); }
  for (let i = 0; i < 900; i++) { const f = TAU * rnd(), h = 0.3 * g(), c = Math.sqrt(1 - h * h) * (1 - 0.1 * rnd() * rnd()); metti([c * Math.cos(f), c * Math.sin(f), h], [0.16 + 0.1 * rnd(), 0.0052 * (0.5 + rnd()), 5, rnd()], [0, 1, f]); }
  // le stelle della Grande Nube attorno a noi (di fantasia), e le due che dalla Terra le stanno accanto davvero: B3 a sud-est e B2 a nord-ovest
  for (let i = 0; i < 1700; i++) { const u = 2 * rnd() - 1, f = TAU * rnd(), c = Math.sqrt(1 - u * u), R = 25 + 300 * rnd(), l = Math.pow(rnd(), 5), k = rnd(); metti([R * c * Math.cos(f), R * c * Math.sin(f), R * u], [2.3 + 3.2 * l, 0.16 + 0.5 * rnd() * rnd() + 1.6 * l, 6, rnd()], k < 0.6 ? [0.55, 0.72, 1] : k < 0.85 ? [1, 0.93, 0.82] : [1, 0.6, 0.34]); }
  for (const [p, l] of vicine) metti(p, [15, l, 6, 0.3], [0.45, 0.68, 1]);
  const q = new THREE.BufferGeometry(); q.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(P), 3)); q.setAttribute('position', q.getAttribute('aP')); q.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(A), 4)); q.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 3)); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30); return q;
}

const LARGO = [7.6, 6.4], NORD = [0, 0, 1];
export class Supernova extends Modelli {
  constructor(scene, skyTex) { super(scene, skyTex); this.copre = false; this.bagliore = 0.35; this.largo = LARGO[0]; }
  aggiungi(place) {
    if (place.id !== 'sn1987a' || this.items.length) return; const giu = vnorm(place.dpos), e = vscale(giu, -1), an = assi(giu, ...SN.asse), est = vnorm(vcross(NORD, giu)), nord = vcross(giu, est);
    const it = { id: place.id, tipo: 'supernova', strato: this, place, raggio: SN.a, appare: 0.8, an, e, est, nord, ax: { n: NORD, x: [1, 0, 0], y: [0, 1, 0] }, vicino: 0.25, lontano: 60 * SN.a }; it.eA = [vdot(e, an.x), vdot(e, an.y), vdot(e, an.n)];
    this.items.push(it); this.it = it; place.mod = it; place.north = NORD; this.tempo({ jd: this.jd ?? 2460000 });
  }
  // il punto dell'anello che dalla Terra si vede in direzione PA (gradi, da nord verso est)
  angolo(pa) { const { an, est, nord } = this.it; let m = 9, f0 = 0; for (let i = 0; i < 720; i++) { const f = TAU * i / 720, p = vadd(vscale(an.x, Math.cos(f)), vscale(an.y, Math.sin(f))), d = Math.abs(Math.atan2(Math.sin(Math.atan2(vdot(p, est), vdot(p, nord)) - pa * DEG), Math.cos(Math.atan2(vdot(p, est), vdot(p, nord)) - pa * DEG))); if (d < m) { m = d; f0 = f; } } return f0; }
  pronto(era) { return this.px > (era ? 24 : 34); }
  // ------------------------------------------------------------------------- il tempo: «Rivedi l'esplosione» e la riga da scorrere col dito.
  // Si muove la data di tutta l'app; quella di prima torna quando si va via, o quando qualcun altro (i comandi del tempo, un viaggio) la cambia
  adesso() { return jdFromMs(Date.now()) - SN.jd0; }
  _ricorda(a) { if (!this.salvata) this.salvata = { vivo: a.playing && a.speed === 1 && Math.abs(a.jd - jdFromMs(Date.now())) < 300 / 86400, jd: a.jd, speed: a.speed, playing: a.playing }; }
  _data(a) { const f = this.film; a.jd = f.jd = SN.jd0 + giornoDa(f.u, this.adesso()); a.playing = false; if (a.ui) a.ui.updateTime(true); }
  vai(u, a = this.app) { this._ricorda(a); this.poi = false; this.film = { u: clamp(u, 0, 1), via: false }; this._data(a); }
  rivedi(a = this.app) { this._ricorda(a); const u = this.film && this.film.u < 0.995 ? this.film.u : 0; this.film = { u, via: true }; this._data(a); }
  ferma() { if (this.film) this.film.via = false; }
  oggi(a = this.app) { this.film = this.salvata = null; this.poi = false; a.jd = jdFromMs(Date.now()); a.speed = 1; a.playing = true; if (a.ui) a.ui.updateTime(true); }
  lascia(a = this.app) { const p = this.salvata; this.film = this.salvata = null; this.poi = false; if (!p) return; a.jd = p.vivo ? jdFromMs(Date.now()) : p.jd; a.speed = p.speed; a.playing = p.playing; if (a.ui) a.ui.updateTime(true); }
  _film(a) {
    const n = a.nav, p = this.it.place, f = this.film, meta = n && (n.flight ? n.flight.target : n.target);
    if (f && (a.playing || Math.abs(a.jd - f.jd) > 1e-6)) { this.film = this.salvata = null; this.poi = false; return; }        // qualcun altro ha cambiato la data: comanda lui
    if (this.salvata && n && (meta !== p || (!n.flight && !this.attivo && !this.prep && !this.poi))) return this.lascia(a);
    if (this.poi && n && !n.flight && n.target === p && this.attivo && this.entra >= 1) { this.poi = false; this.rivedi(a); }
    if (this.film && this.film.via) { this.film.u += (a.dt || 0) / 46; if (this.film.u >= 1) this.oggi(a); else this._data(a); }
  }
  // prima che la camera si muova: quanto è grande, oggi, ciò che conta. Se la data cambia, la distanza cambia con lei (e lo zoom scelto col dito resta)
  tempo(app) {
    if (!this.it) return; this.app = app; this._film(app); const p = this.it.place, T = this.T = app.jd - SN.jd0, n = app.nav; this.jd = app.jd; if (n) this.largo = LARGO[n.aspect > 1 ? 1 : 0]; const R = distanzaSN(T, this.largo) / this.largo;
    if (p.drad !== R) { if (n && n.target === p && p.drad && !(n.segui && n.segui.t === p)) n.segui = { t: p, R: p.drad, w: 1 }; p.drad = R; p.viewDist = R * this.largo; p.sizeKm = 2 * Math.min(R, SN.a); }
  }
  vista() { const e = this.it.e; return { yaw: Math.atan2(e[1], e[0]), pitch: Math.asin(clamp(e[2], -1, 1)) }; }
  // le due stelle azzurre che nelle foto di Hubble le stanno accanto: [angolo, distanza sul cielo in raggi dell'anello, profondità]
  _vicine() { const { an, est, nord, e } = this.it; return [[118, 2.0, -2.5, 2.2], [315, 3.6, -4, 3]].map(([pa, r, z, l]) => { const v = vadd(vscale(vadd(vscale(nord, Math.cos(pa * DEG)), vscale(est, Math.sin(pa * DEG))), r), vscale(e, z)); return [[vdot(v, an.x), vdot(v, an.y), vdot(v, an.n)], l]; }); }
  trame() { return [nuvole(), this._macchie()]; }
  *_macchie() { if (!this.geo) this.geo = yield* macchie(this.it.eA, (pa) => this.angolo(pa), this._vicine()); return this.geo; }
  _crea() {
    if (this.mesh) return; const V3 = () => ({ value: new THREE.Vector3() }), V4 = () => ({ value: new THREE.Vector4() }), nu = subito(nuvole()), geo = subito(this._macchie());
    this.u = { uLogFc: { value: 0 }, uProj: { value: new THREE.Vector2() }, uC: V3(), uL1: V3(), uL2: V3(), uAn: V3(), uGal: { value: new THREE.Matrix3() }, uD: { value: 1 }, uMix: { value: 0 }, uTempo: { value: 0 }, uStella: { value: 0 }, uLampo: { value: 0 }, uFondo: { value: 0.05 }, uF: V4(), uG: V4(), uH: V3(), uPassi: { value: 40 }, uNuv: { value: nu } };
    this.mesh = this.posa(new THREE.Mesh(quadro(), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SKY_VERT, fragmentShader: FRAG, uniforms: this.u, ...STRATO })), 50);
    this.uP = { uLogFc: this.u.uLogFc, uProj: this.u.uProj, uC: V3(), uX: V3(), uY: V3(), uN: V3(), uE: V3(), uPx: { value: new THREE.Vector2() }, uT: { value: 0 }, uUrto: { value: 1 }, uMix: { value: 0 }, uVivo: { value: 0 } };
    this.punti = this.posa(new THREE.Points(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: PUNTI, uniforms: this.uP, ...LUCE })), 51);
  }
  // la stella nuova nel cielo, anche da lontano (dalla Terra arrivò alla terza grandezza)
  _faro(view, T) {
    const p = this.it.place, v = [p.dpos[0] - view.cam[0], p.dpos[1] - view.cam[1], p.dpos[2] - view.cam[2]], D = Math.hypot(...v), acceso = T > 0.1 && T < 900 && D > 3 * this.nube.R, m = acceso ? 2.9 - 2.5 * Math.log10(splende(T)) + 5 * Math.log10(D / Math.hypot(...p.dpos)) : 99, f = clamp((6.5 - m) / 5, 0, 1);
    if (!(f > 0)) { if (this.faro) this.faro.visible = false; return; }
    if (!this.faro) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); this.uFaro = { uLogFc: { value: 0 }, uProj: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector3() }, uPt: { value: 8 }, uCol: { value: new THREE.Vector3() } }; this.faro = new THREE.Points(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FARO_V, fragmentShader: FARO_F, uniforms: this.uFaro, ...LUCE })); this.faro.frustumCulled = false; this.faro.renderOrder = 52; this.scene.add(this.faro); }
    // Accanto agli anelli conta solo quanta luce le resta, e cala con lei: legato alla grandezza vista da lì, dal seicentesimo giorno il faro ricominciava a crescere, e al novecentesimo spariva in un fotogramma
    const u = this.uFaro, K = palla(T).K, c = coloreNero(K), vicino = Math.max(smoothstep(-8, -14, m), 1 - smoothstep(30 * SN.a, 300 * SN.a, D)), l = (1 - smoothstep(480, 880, T)) * Math.min(3.2, 0.5 + 2.2 * f) * (1 - vicino * (1 - 0.75 * Math.pow(Math.min(1, splende(T)), 0.42))), piccola = smoothstep(3, 12, D / this.nube.R); this.faro.visible = true; u.uProj.value.set(view.proj[0], view.proj[1]); u.uP.value.set(vdot(v, view.right) / D, vdot(v, view.up) / D, vdot(v, view.back) / D);
    u.uPt.value = clamp((16 + 60 * f * f + 60 * vicino * Math.pow(Math.min(1, splende(T)), 0.25)) * view.pix, 8, 420); u.uCol.value.set(c[0] * l * piccola, c[1] * l * piccola, c[2] * l * piccola);
  }
  update(view, dt, jd, viewGalInv) {
    if (!this.it) return 0; const T = this.T = jd - SN.jd0, nb = this.nube = nube(T); this._faro(view, T);
    const best = this.scegli(view); if (!best) return 0; const { it, v, D } = best, u = this.u, q = this.uP, R = view.right, U = view.up, B = view.back, set = (n, a, k = 1) => n.set(vdot(a, R) * k, vdot(a, U) * k, vdot(a, B) * k); this.t += dt;
    const prima = 1 - smoothstep(0.1, 0.108, T), p = palla(T), Rb = prima > 0.5 ? 14 * SN.R0 : nb.R; set(u.uC.value, v, 1 / D); u.uD.value = D / Rb; u.uGal.value.copy(viewGalInv); u.uProj.value.set(view.proj[0], view.proj[1]); u.uMix.value = this.mix; u.uTempo.value = this.t; u.uStella.value = prima > 0.5 ? 1 : 0;
    const calda = 1 - smoothstep(Math.log(85), Math.log(200), Math.log(Math.max(T, 1))), lampo = T > 0.1 ? Math.exp(-Math.log(T / 0.1) * 3.2) : 0; u.uF.value.set((prima > 0.5 ? SN.R0 : nb.Rf) / Rb, prima > 0.5 ? 16000 : p.K, calda, 1 - 0.22 * smoothstep(1, 60, T)); u.uLampo.value = (lampo * 1.6 + (T > 0.07 && T <= 0.1 ? 0.12 * (T - 0.07) / 0.03 : 0)) * (T > 0.07 ? 1 : 0);
    // da qui in poi il gas brilla di luce propria: prima quella del cobalto radioattivo, poi, dal 2001, quella dei raggi X dell'anello. L'esposizione segue la luce, altrimenti oggi non si vedrebbe niente
    const lt = Math.log(Math.max(T, 1)), neb = smoothstep(Math.log(95), Math.log(230), lt), giovane = 1 - smoothstep(Math.log(300), Math.log(1500), lt); u.uG.value.set(Rb / (VMAX * Math.max(T, 0.1)), nb.kappa, neb * (0.62 + 1.5 * giovane + 0.35 * smoothstep(5000, 11000, T)), 9 * smoothstep(420, 640, T) * (1 - 0.55 * smoothstep(3000, 14000, T)));
    u.uH.value.set(smoothstep(4500, 11000, T), smoothstep(7000, 13000, T), smoothstep(Math.log(180), Math.log(1100), lt)); set(u.uAn.value, it.an.n);
    // il gas più interno non è una sfera: due lobi, quello a nord ci viene incontro, quello a sud si allontana (misurato dallo spettro)
    const l1 = vadd(vadd(vscale(it.nord, 0.8), vscale(it.est, 0.18)), vscale(it.e, 0.57)), l2 = vadd(vadd(vscale(it.nord, -0.78), vscale(it.est, 0.12)), vscale(it.e, -0.61)); set(u.uL1.value, vnorm(l1), 0.36); set(u.uL2.value, vnorm(l2), 0.4);
    u.uPassi.value = { essenziale: 26, equilibrata: 36, cinema: 52, ultra: 72 }[this.quality] || 36;
    set(q.uC.value, v, 1 / SN.a); set(q.uX.value, it.an.x); set(q.uY.value, it.an.y); set(q.uN.value, it.an.n); q.uE.value.set(...it.eA); q.uPx.value.set(view.width / 2 * view.pix, view.height / 2 * view.pix); q.uT.value = T; q.uUrto.value = urtoSN(T); q.uMix.value = this.mix * 1.15; q.uVivo.value = this.t;
    this.mostra(true); this.punti.visible = true; return this.mix;
  }
}
// il colore di un corpo caldo (lo stesso dello shader)
export function coloreNero(T) { const t = clamp(T, 1000, 40000) / 100, r = t <= 66 ? 1 : clamp(1.29293618606 * Math.pow(t - 60, -0.1332047592), 0, 1), g = t <= 66 ? clamp(0.39008157876 * Math.log(t) - 0.63184144378, 0, 1) : clamp(1.12989086089 * Math.pow(t - 60, -0.0755148492), 0, 1), b = t >= 66 ? 1 : t <= 19 ? 0 : clamp(0.54320678911 * Math.log(t - 10) - 1.19625408914, 0, 1); return [r ** 2.2, g ** 2.2, b ** 2.2]; }
