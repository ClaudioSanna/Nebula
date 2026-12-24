// Il quasar 3C 273 visto da vicino: il toro di polvere, le nubi veloci, il disco, i getti; e al centro un buco nero vero (js/buconero.js), dove si arriva continuando ad avvicinarsi.
// Le misure sono reali: la polvere comincia dove la luce del centro smette di distruggerla (circa 900 giorni luce, dall'eco nell'infrarosso), le nubi girano a 145 giorni luce con le velocità di Keplero che
// lo strumento GRAVITY ha misurato nel 2018. Le nubi e i grumi, uno per uno, sono disegnati. I getti vanno quasi alla velocità della luce: quello che punta verso chi guarda è molto più luminoso (qui il
// contrasto è ridotto, altrimenti l'altro sparirebbe).
import * as THREE from 'three';
import { COMMON, SKY_VERT } from './shaders.js';
import { Modelli, nuvole, quadro, subito, STRATO, LUCE } from './lente.js';
import { TAU, clamp, smoothstep, vdot, vscale } from './util.js';
import { QUASAR, PC_KM } from './estremidati.js';

// La forma del toro: comincia a circa mezzo parsec nel piano e più lontano sopra (il disco, di taglio, scalda meno: il bordo interno è una conca), si apre verso l'esterno, finisce a 3 parsec
const TORO = /* glsl */ `
float orlo(float s){ return 0.44 + 0.62 * pow(s, 0.9); }                                // s = |seno della latitudine|
float toro(vec3 q, out float r, out float s){ r = max(length(q), 1e-4); s = abs(q.z) / r; float a = asin(min(s, 1.0)) / 0.58, e = orlo(s); return smoothstep(e - 0.03, e + 0.17, r) * exp(-a * a * a * a) * exp(-pow(r / 2.75, 5.0)) / (0.35 + r); }
`;
const FRAG = /* glsl */ `${COMMON}
precision highp sampler3D;
in vec3 vDir;
uniform vec3 uC, uN, uX, uY; uniform mat3 uGal; uniform float uD, uMix, uGiro, uTempo, uNucleo, uEspo, uEspoD; uniform int uPassi; uniform sampler3D uNuv;
layout(location = 0) out vec4 outColor;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 nuv(vec3 p){ return texture(uNuv, p).rg * 0.64 + texture(uNuv, p * 2.6 + 0.37).rg * 0.36; }
${TORO}
void main(){
  vec3 d = normalize(vDir), O = -uD * vec3(dot(uC, uX), dot(uC, uY), dot(uC, uN)), V = vec3(dot(d, uX), dot(d, uY), dot(d, uN)), col = vec3(0.0); float Tr = 1.0, vb = dot(d, uC) * uD, bb = length(cross(d, uC)) * uD;
  // il disco: caldissimo al centro, più freddo verso il bordo (la temperatura cala come la distanza alla tre quarti)
  float td = -O.z / V.z; vec4 disco = vec4(0.0); if (td > 0.0 && abs(V.z) > 1e-4){ vec2 P = O.xy + V.xy * td; float R = length(P); if (R < 0.05){
      float f = atan(P.y, P.x) - uTempo * 0.12 + 1.1 * log(R / 0.001), l = log(R / 0.001); vec2 n = nuv(vec3(cos(f), sin(f), l * 0.9) * 0.42 + 0.3); float T = 30000.0 * pow(max(R, 0.0009) / 0.0009, -0.75), q = T / 30000.0;
      disco = vec4(blackbody(T * (0.85 + 0.3 * n.x)) * min(3.0, 3.2 * pow(q, 0.95)) * (0.16 + 1.9 * n.y * n.y * n.y + 0.5 * n.x * n.y) * uEspoD, smoothstep(0.03, 0.008, R)); disco.rgb *= disco.a; } }
  float s0 = 3.6, h2 = bb * bb; bool fatto = disco.a <= 0.0;
  if (h2 < s0 * s0){
    float s = sqrt(s0 * s0 - h2), t0 = max(vb - s, 0.0), t1 = vb + s, z1 = 2.0; if (abs(V.z) > 1e-4){ float a = (-z1 - O.z) / V.z, b = (z1 - O.z) / V.z; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); }
    float passo = (t1 - t0) / float(uPassi), t = t0 + passo * ign(gl_FragCoord.xy), cg = cos(uGiro), sg = sin(uGiro);
    if (t1 > t0) for (int i = 0; i < 128; i++){
      if (t >= t1 || Tr < 0.02) break; vec3 q = O + V * t; float r, sn, m = toro(q, r, sn), e = orlo(sn), ds = min(passo, 0.035 + 0.5 * abs(r - e));       // passi più fitti sul bordo interno
      if (!fatto && t > td){ col += Tr * disco.rgb; Tr *= 1.0 - disco.a; fatto = true; }
      if (m > 0.004){
        vec3 g = vec3(q.x * cg + q.y * sg, q.y * cg - q.x * sg, q.z); vec2 n = nuv(g * 0.36 + 0.11); float gr = smoothstep(0.4, 0.78, n.x * 0.8 + n.y * 0.3), ro = m * (0.05 + 2.6 * gr), a = 1.0 - exp(-ro * 5.5 * ds);
        float ts = max(0.0, log(r / e)) * exp(-pow(asin(min(sn, 1.0)) / 0.58, 4.0)), F = exp(-3.2 * ts), k = pow(r / e, -0.45) * (0.6 + 0.4 * F) * (0.86 + 0.28 * n.y);       // k: quanto è calda, rispetto ai 1.500 gradi oltre i quali la polvere evapora. È luce infrarossa: qui, del colore delle braci
        vec3 S = mix(mix(vec3(0.3, 0.05, 0.05), vec3(1.0, 0.3, 0.06), smoothstep(0.35, 0.78, k)), vec3(1.0, 0.7, 0.3), smoothstep(0.78, 1.08, k)) * (0.15 + 1.3 * pow(k, 5.0)) + vec3(0.45, 0.6, 1.0) * F * 0.14 / (0.3 + r * r) * n.y;
        col += Tr * S * a * uEspo; Tr *= 1.0 - a;
      }
      t += ds;
    }
  }
  if (!fatto){ col += Tr * disco.rgb; Tr *= 1.0 - disco.a; }
  // il bagliore del centro: più luminoso di tutta la galassia attorno
  float g = bb / uD; if (vb > 0.0) col += vec3(0.62, 0.8, 1.0) * uNucleo * (1.6 * exp(-g * g / 0.00006) + 0.05 / (1.0 + g * g / 0.0012) + 0.022 / (1.0 + g * g / 0.03));
  vec3 fd = uGal * d; float f1 = texture(uNuv, fd * 0.27 + 0.2).r; col += Tr * vec3(0.02, 0.0135, 0.008) * (0.5 + f1);      // la luce soffusa delle stelle della galassia
  outColor = vec4(col, 1.0 - Tr) * uMix;
}`;

// Le nubi che girano attorno al disco (regione delle righe larghe), e le stelle della galassia ospite
const VERT = /* glsl */ `${COMMON}
in vec3 aP; in vec4 aA; in vec3 aB;    // nubi: raggio (pc), fase, nodo; inclinazione, grandezza, luce, tipo · stelle: posizione
uniform vec3 uC, uX, uY, uN; uniform vec2 uProj, uPx; uniform float uAnni, uMix, uD, uVel, uNubi, uVelo;
out vec3 vCol;
void main(){
  vec3 p = aP, c = aB, dir = vec3(0.0); float l = aA.z, g = aA.y, tipo = aA.w;
  if (tipo < 0.5){ float r = aP.x, om = sqrt(${(4.4985e-15 * 3e8).toExponential(4)} / (r * r * r)), f = aP.y + mod(om * uAnni, TAU), ci = cos(aA.x), si = sin(aA.x), cn = cos(aP.z), sn = sin(aP.z); vec3 u = vec3(cn, sn, 0.0), v = vec3(-sn * ci, cn * ci, si); p = r * (cos(f) * u + sin(f) * v); dir = cos(f) * v - sin(f) * u; }
  vec3 v = uC * uD + p.x * uX + p.y * uY + p.z * uN; float w = -v.z, px = g / max(w, 1e-6) * uProj.y * uPx.y * 2.0, m;
  if (tipo < 0.5){
    vec3 o = p.x * uX + p.y * uY + p.z * uN, q = -normalize(v); float lume = 0.3 + 0.7 * pow(0.5 - 0.5 * dot(normalize(o), q), 0.8), vl = dot(dir.x * uX + dir.y * uY + dir.z * uN, -q) * sqrt(0.12 / aP.x);       // illuminate dal centro: quelle al di là ci mostrano la faccia chiara. vl: quanto si allontanano
    c = mix(c, vl > 0.0 ? mix(vec3(0.75, 0.7, 0.7), vec3(1.0, 0.1, 0.05), min(vl * 1.15, 1.0)) : mix(vec3(0.75, 0.7, 0.7), vec3(0.08, 0.3, 1.0), min(-vl * 1.15, 1.0)), uVel); m = max(px, 2.0); l *= lume * min(1.0, pow(px / m, 1.4)) * uNubi * uVelo * smoothstep(0.0, 0.02, w);
  } else { m = max(2.2, g * uPx.y / 585.0); l *= smoothstep(1500.0, 250.0, uD); }
  if (m > 200.0){ l *= 200.0 / m; m = 200.0; } vCol = c * l * uMix; gl_PointSize = m; gl_Position = w <= 0.0 || l < 0.002 ? vec4(0.0, 0.0, 2.0, 1.0) : vec4(v.xy * uProj, 0.0, w);
}`;
const PUNTI = /* glsl */ `${COMMON}
in vec3 vCol; layout(location = 0) out vec4 outColor;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; outColor = vec4(vCol * (exp(-4.2 * r) - 0.015), 0.0); }`;

// I getti: lo stesso disegno a ogni scala, dal bordo del buco nero a trecentomila anni luce. Le lunghezze sono in unità della distanza di chi guarda
const GETTI = /* glsl */ `${COMMON}
in vec3 vDir; uniform vec3 uC, uN; uniform float uTempo, uMix, uBase, uFine, uVelo, uDist; uniform sampler2D uRum; layout(location = 0) out vec4 outColor;
void main(){
  vec3 d = normalize(vDir), col = vec3(0.0); float c = dot(d, uN), k = max(1.0 - c * c, 1e-4), a = dot(uC, uN), b = dot(uC, d), z = (c * b - a) / k, t = (b - c * a) / k;      // il punto dell'asse più vicino al raggio, e quello del raggio più vicino all'asse
  if (t <= 0.0){ t = 0.0; z = -a; } float s = sign(z); z = abs(z); vec3 p = d * t - uC; float ro = length(p - uN * s * z), l = log(max(z, 1e-9));
  float w = 0.058 * pow(z, 0.82) * (1.0 + 0.1 * sin(l * 2.3 - 0.8)), g = ro / max(w, 1e-6), ct = -s * c, D = 1.0 / (10.0 * (1.0 - 0.99499 * ct)), B = min(pow(D / 0.28, 0.9), 26.0);
  if (g < 4.0 && z > uBase * 0.5 && z < uFine * 1.2){
    float v = sign(dot(p, cross(uN, d))) * ro / max(w, 1e-6); vec4 n = texture(uRum, vec2(l * 0.1 - uTempo * 0.035 * s * s + 0.13 * s, 0.5 + 0.11 * v)), n2 = texture(uRum, vec2(l * 0.23 - uTempo * 0.08 + 0.37, 0.31 * v * 0.5 + 0.2 * s));
    float nodo = pow(0.5 + 0.5 * sin(l * 5.2 - uTempo * 1.8 + 2.0 * n.b), 5.0), cuore = exp(-g * g * 3.2), guaina = exp(-g * g * 0.62), cala = pow(z + 0.05, -0.62) * exp(-z * 0.32);
    float fe = (l * 4.1 + 1.1 * sin(l * 1.3 + 0.4)) * s - uTempo * 0.8 * s, u = v * 0.62 + 0.22 * (n.b - 0.5), am = 0.42 + 0.2 * n2.b, tr = 0.5 + 0.5 * sin(fe), eli = exp(-pow((u - am * cos(fe)) / 0.2, 2.0)) * (0.2 + tr) + exp(-pow((u + am * cos(fe)) / 0.2, 2.0)) * (1.2 - tr);      // due fili intrecciati: la doppia elica che i radiotelescopi hanno visto in questo getto
    float I = (cuore * (0.22 + 1.25 * nodo + 0.3 * n.r) + guaina * (0.05 + 0.3 * n2.r * n2.r) + eli * (0.12 + 0.88 * n2.r * n.r) * 0.8) * cala * mix(uVelo, 1.0, smoothstep(0.25, 1.1, z * uDist)) * smoothstep(uBase * 0.5, uBase * 3.0, z) * smoothstep(uFine * 1.2, uFine * 0.5, z) / sqrt(sqrt(k) + 0.12);
    col = mix(vec3(0.22, 0.36, 1.0), vec3(0.75, 0.86, 1.0), cuore * (0.35 + 0.5 * nodo)) * I * B * 0.42;
  }
  // con il getto puntato addosso: un blazar
  float bl = max(smoothstep(0.985, 1.0, a < 0.0 ? -a : a), 0.0); if (b > 0.0) col += vec3(0.7, 0.82, 1.0) * bl * (0.5 * exp(-(1.0 - b) * 260.0) + 0.16 * exp(-(1.0 - b) * 24.0));
  if (col == vec3(0.0)) discard; outColor = vec4(col * uMix, 0.0);
}`;

function* nubi() {
  let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [], A = [], B = [], metti = (p, a, b) => { P.push(...p); A.push(...a); B.push(...b); };
  for (let i = 0; i < 2600; i++) { const q = rnd(), r = 0.03 * Math.pow(0.3 / 0.03, 0.18 + 0.82 * Math.pow(q, 0.8)), c = rnd(), k = rnd(); metti([r, TAU * rnd(), TAU * rnd()], [0.78 * Math.pow(rnd(), 0.7) * (rnd() < 0.5 ? -1 : 1), (0.0022 + 0.0055 * k * k) * Math.pow(r / 0.12, 0.6), 0.16 + 0.75 * rnd() * rnd(), 0], c < 0.55 ? [1, 0.42, 0.62] : c < 0.85 ? [0.72, 0.6, 1] : [0.9, 0.95, 1]); }
  yield;
  for (let i = 0; i < 2200; i++) { const u = 2 * rnd() - 1, f = TAU * rnd(), c = Math.sqrt(1 - u * u), R = 14 + 260 * rnd(), l = Math.pow(rnd(), 5), k = rnd(); metti([R * c * Math.cos(f), R * c * Math.sin(f), R * u], [0, 2.3 + 2.8 * l, 0.12 + 0.4 * rnd() * rnd() + 1.2 * l, 1], k < 0.75 ? [1, 0.72, 0.44] : k < 0.92 ? [1, 0.9, 0.76] : [0.8, 0.88, 1]); }      // una galassia ellittica: stelle vecchie, gialle e rosse
  const q = new THREE.BufferGeometry(); q.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(P), 3)); q.setAttribute('position', q.getAttribute('aP')); q.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(A), 4)); q.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 3)); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30); return q;
}
// quanta polvere c'è fra il centro e chi guarda, a una certa altezza sul piano (senza i grumi): da qui il centro si vede o no
export function velo(sen) { const s = Math.abs(sen), a = Math.asin(Math.min(1, s)) / 0.58, e = 0.44 + 0.62 * Math.pow(s, 0.9); let t = 0; for (let r = e; r < 4; r += 0.05) t += smoothstep(e - 0.03, e + 0.17, r) * Math.exp(-(a ** 4)) * Math.exp(-((r / 2.75) ** 5)) / (0.35 + r) * 0.05; return t * 5; }

export class Quasar extends Modelli {
  constructor(scene, skyTex) { super(scene, skyTex); this.copre = false; this.bagliore = 0.4; this.anni = 0; this.velocita = 0; this.vic = 0; }
  aggiungi(place) {
    const d = QUASAR[place.id]; if (!d || this.items.some((i) => i.place === place)) return;                 // il buco nero al centro (place.bh) c'è già: stesso luogo, stesso asse
    const it = { id: place.id, tipo: 'quasar', strato: this, place, d, ax: place.bh.ax, raggio: d.getto * PC_KM, appare: 0.8, vicino: 2, lontano: 3e3 * PC_KM }; this.items.push(it); place.mod = it; place.viewDist = d.vista.k * PC_KM; place.sizeKm = 2 * d.getto * PC_KM;
  }
  pronto(era) { return this.px > (era ? 130 : 180); }
  vista(place) { const v = place.mod.d.vista; return { yaw: v.yaw, pitch: v.pitch }; }
  trame() { return [nuvole(), this._nubi()]; }
  *_nubi() { if (!this.geo) this.geo = yield* nubi(); return this.geo; }
  _crea() {
    if (this.mesh) return; const V3 = () => ({ value: new THREE.Vector3() }), F = (v = 0) => ({ value: v }), nu = subito(nuvole()), geo = subito(this._nubi());
    const u = this.u = { uLogFc: F(), uProj: { value: new THREE.Vector2() }, uC: V3(), uN: V3(), uX: V3(), uY: V3(), uGal: { value: new THREE.Matrix3() }, uD: F(1), uMix: F(), uGiro: F(), uTempo: F(), uNucleo: F(1), uEspo: F(1), uEspoD: F(1), uPassi: F(44), uNuv: { value: nu }, uPx: { value: new THREE.Vector2() }, uAnni: F(), uVel: F(), uNubi: F(1), uVelo: F(1) };
    this.mesh = this.posa(new THREE.Mesh(quadro(), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SKY_VERT, fragmentShader: FRAG, uniforms: u, ...STRATO })), 47);
    this.punti = this.posa(new THREE.Points(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: PUNTI, uniforms: u, ...LUCE })), 48);
    this.uG = { uLogFc: u.uLogFc, uProj: u.uProj, uC: u.uC, uN: u.uN, uTempo: u.uTempo, uMix: F(), uBase: F(), uFine: F(1), uVelo: u.uVelo, uDist: u.uD, uRum: { value: null } };
    this.getti = this.posa(new THREE.Mesh(quadro(), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SKY_VERT, fragmentShader: GETTI, uniforms: this.uG, ...LUCE })), 53);
  }
  update(view, dt, jd, viewGalInv) {
    const best = this.scegli(view); this.vic = 0; if (!best) return 0; const { it, v, D } = best, d = it.d, u = this.u, R = view.right, U = view.up, B = view.back, set = (n, a) => n.set(vdot(a, R), vdot(a, U), vdot(a, B)); this.t += dt; this.anni += dt * d.anni; if (!this.uG.uRum.value) this.uG.uRum.value = this.rum();
    const Dp = D / PC_KM, kpx = view.proj[1] * view.height / 2, vic = this.vic = smoothstep(Math.log(0.4), Math.log(3), Math.log(d.toro / Dp * kpx)) * this.mix; this.D = Dp;
    set(u.uC.value, vscale(v, 1 / D)); set(u.uN.value, it.ax.n); set(u.uX.value, it.ax.x); set(u.uY.value, it.ax.y); u.uGal.value.copy(viewGalInv); u.uProj.value.set(view.proj[0], view.proj[1]); u.uD.value = Dp; u.uMix.value = vic; u.uTempo.value = this.t; u.uAnni.value = this.anni;
    u.uGiro.value = (this.anni * Math.sqrt(4.4985e-15 * d.M / 0.9 ** 3)) % TAU; u.uPassi.value = { essenziale: 30, equilibrata: 44, cinema: 64, ultra: 96 }[this.quality] || 44; u.uPx.value.set(view.width / 2 * view.pix, view.height / 2 * view.pix);
    // visto di taglio, il centro sta dietro la polvere: è lo stesso oggetto, ma dalla Terra lo si chiamerebbe con un altro nome
    const sen = vdot(v, it.ax.n) / D, fuori = smoothstep(0.35, 1.2, Dp), t = velo(sen) * fuori; this.coperto = 1 - Math.exp(-t); u.uNucleo.value = Math.exp(-1.6 * t) * clamp(0.3 + 0.5 * Math.log10(Dp / 0.02), 0.12, 1.25); u.uVelo.value = Math.exp(-1.2 * t); u.uVel.value = this.velocita;
    u.uEspo.value = 0.42 + 0.58 * smoothstep(0.9, 3.5, Dp); u.uEspoD.value = clamp(Math.pow(Dp / 0.06, 0.45), 0.3, 1.15); this.uG.uBase.value = 9 * it.place.bh.rs / D; this.uG.uFine.value = d.getto / Dp; this.uG.uMix.value = this.mix * (1 - 0.35 * this.velocita);
    this.mostra(true); this.mesh.visible = this.punti.visible = vic > 0.002; return vic;
  }
}
