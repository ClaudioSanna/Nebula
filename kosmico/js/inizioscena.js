// La nascita dell'universo, disegnata: gli «attori» che le sedici teorie si dividono. Che cosa si vede in ogni istante lo dice uno stato (iniziostato.js) che iniziodati.js fa cambiare nel tempo.
//  · il fondale: le increspature che l'inflazione stira (uno zoom senza fine), la nebbia di plasma con le onde sonore, il muro di luce che si allontana, la mappa vera della radiazione di fondo (WMAP)
//  · la rete cosmica e le galassie: una simulazione vera, fatta per Kosmico (tools/kosmico/build_rete.py): 16,8 milioni di particelle e la sola gravità; qui se ne vedono 72.000, più 8.000 galassie.
//    I fili sono la densità di tutte le particelle, in quattro istanti: un volume che lo sguardo attraversa
//  · le particelle: quark che si legano in protoni e neutroni, e poi in nuclei: di ogni sedici, dodici restano idrogeno e quattro fanno un elio
//  · due nuvole di punti che cambiano forma: la scultura (la forma del tempo) e un oggetto da vicino (una galassia, il Sistema Solare, la Terra, un buco nero)
//  · bolle, membrane e la parete di un altro vuoto
import * as THREE from 'three';
import { clamp, lerp, smoothstep, mulberry32, gauss, starTint, TAU } from './util.js';
import { quadro, STRATO, LUCE, nuvole } from './lente.js';
import { Caduta } from './iniziocaduta.js';
export { VUOTO } from './iniziostato.js';

const NG = 110, NP = NG * 16 * 4, NL = 140;         // gruppi di sedici nucleoni; punti; lampi

const VISTA = /* glsl */ `precision highp float; precision highp int; precision highp sampler3D;
uniform mat3 uR; uniform vec2 uP; uniform float uPx, uT;
#define TAU 6.2831853
vec4 clip(vec3 v){ return vec4(v.xy * uP, (-v.z - 0.02) * 0.999, -v.z); }        // v: spazio della vista (z verso di noi)
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
vec3 h3(float n){ return fract(sin(vec3(n * 12.9898, n * 78.233 + 1.7, n * 39.425 + 4.1)) * vec3(43758.5453, 22578.1459, 19642.3490)); }
vec3 giro(vec3 x){ return x - floor(x + 0.5); }`;

// ----------------------------------------------------------------------------------------------- il fondale
const V_FONDO = /* glsl */ `${VISTA}
in vec2 aCorner; out vec3 vDir;
void main(){ vDir = transpose(uR) * vec3(aCorner / uP, -1.0); gl_Position = vec4(aCorner, 0.0, 1.0); }`;
const F_FONDO = /* glsl */ `${VISTA}
in vec3 vDir; layout(location = 0) out vec4 o;
uniform sampler3D uGrana; uniform sampler2D uMappa;
uniform vec3 uCam, uCaldo, uFreddo, uFondo;
uniform vec4 uNeb, uOnda, uGonfia, uCmb; uniform float uLampo; uniform int uN, uFn;
uniform sampler3D uFili; uniform vec4 uFq, uFu; uniform vec3 uFc, uFs;       // i fili: quanto pesa ciascuno dei quattro istanti; luce, scala, tinta della fuga, densità di partenza; dove siamo; da quale densità si vedono, quanto è larga la scala, quanto sono fitti
vec3 fili(vec3 d, float ig){
  vec3 s = vec3(0.0); float tr = 1.0, t = 0.05;
  for (int i = 0; i < uFn; i++){
    float dt = (0.009 + 0.022 * t) * 44.0 / float(uFn), q = t + dt * ig; if (q > 0.99) break; t += dt; vec3 p = uFc + d * q / uFu.y;
    float vic = exp(-q * 1.2), lod = max(0.0, log2(dt * 128.0 / uFu.y) - 0.8); vec3 w = texture(uGrana, p * 5.0).rgb; p += (w.grb - vec3(0.637, 0.476, 0.413)) * vec3(0.034, 0.032, 0.05) * vic;      // la griglia è larga: da vicino i particolari li aggiunge la grana, che arriccia i bordi
    float v = dot(textureLod(uFili, p, lod), uFq) + uFu.w, k = max(0.0, v - uFs.x) / uFs.y; if (k < 0.01) continue;
    float g2 = 1.0 - abs(2.0 * texture(uGrana, p * 11.0 + 0.3).r - 1.0); k *= 1.0 + vic * (1.7 * (g2 - 0.6) + 1.2 * (w.g - 0.637)); k = clamp(k, 0.0, 1.25); k = k * k * (0.35 + 0.65 * k);
    vec3 c = mix(vec3(0.05, 0.1, 0.5), vec3(0.34, 0.14, 0.88), smoothstep(0.24, 0.44, v)); c = mix(c, vec3(1.0, 0.34, 0.66), smoothstep(0.4, 0.62, v)); c = mix(c, vec3(1.0, 0.78, 0.48), smoothstep(0.56, 0.84, v));
    c = mix(c, uFu.z > 0.0 ? vec3(1.0, 0.2, 0.09) * (0.4 + c.r) : vec3(0.3, 0.6, 1.4) * (0.4 + c.b), min(1.0, abs(uFu.z) * q * 1.8));
    float a = 1.0 - exp(-k * dt * uFs.z); s += tr * a * c * 0.8 * smoothstep(0.99, 0.45, q) * smoothstep(0.05, 0.32, q); tr *= 1.0 - 0.6 * a;
  }
  return s * uFu.x;
}
vec3 inflazione(vec3 d, float ig){
  float iz = floor(uGonfia.y), fz = uGonfia.y - iz, tr = 1.0; vec3 s = vec3(0.0);
  for (int i = 0; i < 12; i++){
    float t = 0.42 + (float(i) + ig * 0.3) * 0.085, v = 0.0, r = 0.0, W = 0.0; vec3 p = d * t;
    for (int k = 0; k < 4; k++){            // le ottave: la più larga sfuma mentre ne nasce una più fine. Così lo zoom non finisce mai, come la scala di Shepard in musica
      float q = float(k) - fz, w = smoothstep(-1.0, 0.3, q) * smoothstep(3.0, 1.2, q), n = iz + float(k); vec4 g = texture(uGrana, p * exp2(q) * 0.5 + fract(vec3(n * 0.371, n * 0.617, n * 0.283)) + uGonfia.z * 0.03 * vec3(sin(uT * 7.0 + n), cos(uT * 6.1 + n), sin(uT * 5.3)));
      float rd = 1.0 - abs(2.0 * g.r - 1.0); v += w * g.g; r += w * rd * rd * rd; W += w; }
    v /= W; r /= W; float e = smoothstep(0.24, 0.86, r) * smoothstep(0.2, 0.62, v), a = 0.34 * e + 0.012;
    vec3 c = mix(vec3(0.012, 0.008, 0.1), vec3(0.2, 0.05, 0.75), smoothstep(0.0, 0.45, e)); c = mix(c, vec3(0.5, 0.75, 1.0) * 1.6, smoothstep(0.45, 1.0, e));
    s += tr * a * c * 0.85; tr *= 1.0 - a;
  }
  return s * uGonfia.x;
}
vec3 mappa(vec3 d){
  float v = textureLod(uMappa, vec2(atan(d.z, d.x) / TAU + 0.5, 0.5 + asin(clamp(d.y, -1.0, 1.0)) / 3.14159265), 0.0).r, x = clamp((v - 0.1) * 1.5, 0.0, 1.0);
  vec3 f = mix(vec3(0.005, 0.02, 0.2), vec3(0.03, 0.2, 0.72), smoothstep(0.0, 0.26, x)); f = mix(f, vec3(0.62, 0.62, 0.42), smoothstep(0.2, 0.46, x)); f = mix(f, vec3(1.0, 0.36, 0.03), smoothstep(0.44, 0.7, x)); f = mix(f, vec3(0.75, 0.03, 0.01), smoothstep(0.72, 1.0, x));
  return mix(f * 0.8, uCaldo * (0.45 + 1.1 * x), uCmb.y);
}
void main(){
  vec3 d = normalize(vDir), s = vec3(0.0), f = uFondo; float tr = 1.0, ig = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (uFondo.b > 0.0){ vec4 g = texture(uGrana, d * 0.42 + 0.31); f *= 0.35 + 1.5 * g.r * g.r; }
  if (uCmb.x > 0.0) f += mappa(d) * uCmb.x;
  if (uGonfia.x > 0.0) s += inflazione(d, ig);
  if (uFu.x > 0.0) f += fili(d, ig);
  if (uNeb.x > 0.0){
    float ini = max(1.0, uNeb.z), t = ini - 0.25, dt = uNeb.w; t += dt * ig * 0.7;
    for (int i = 0; i < uN; i++){
      vec3 p = (uCam + d * t) * uNeb.y; p += (texture(uGrana, p * 0.31 + vec3(0.0, uT * 0.004, 0.0)).rgb - 0.5) * vec3(0.5, 0.5, 0.0) + vec3(0.0, uT * 0.008, 0.0);       // il gas si arriccia
      vec4 g = texture(uGrana, p * 0.5), g2 = texture(uGrana, p * 1.45 - vec3(uT * 0.009, 0.0, uT * 0.006)); float fine = exp(-0.22 * t), rid = 1.0 - abs(2.0 * g.r - 1.0);
      float r = smoothstep(0.3, 0.95, g.g * 0.42 + rid * 0.26 + mix(0.5, g2.g, fine) * 0.42), on = 0.0, den = 0.0;
      if (uOnda.x > 0.0){ float w = texture(uGrana, (uCam + d * t) * 0.8).b, q = (w - uOnda.y) / (0.022 + 0.03 * uOnda.y); on = exp(-q * q); den = smoothstep(uOnda.y, uOnda.y * 0.25, w); }       // ogni granello più denso manda un'onda sonora: una sfera che si allarga
      float a = 1.0 - exp(-(0.10 + r * (1.0 - 0.4 * den * uOnda.x) + 0.9 * on * uOnda.x) * smoothstep(ini - 0.25, ini + 0.25, t) * uNeb.x * dt), e = 0.03 + 0.95 * r * r * (1.0 - 0.55 * den * uOnda.x) + 0.8 * on * uOnda.x * (0.45 + 0.55 * r);
      s += tr * a * (mix(uFreddo, uCaldo, clamp(e * 1.15, 0.0, 1.0)) * (0.05 + 0.95 * e * sqrt(e))); tr *= 1.0 - a; t += dt; dt *= 1.17; if (tr < 0.02) break;
    }
  }
  o = vec4(s + tr * f + uLampo * vec3(1.0, 0.97, 0.92), 1.0);
}`;

// ----------------------------------------------------------------------------------------------- la rete e le galassie
const POSTO = /* glsl */ `
in vec3 aA, aB; uniform vec3 uC, uN[48]; uniform vec4 uW; uniform float uTot;      // uW: fra i due istanti, dilatazione, quanta parte dei punti, luce
vec3 posto(){ return (giro(aA + giro(aB - aA) * uW.x - uC) + uN[gl_InstanceID]) * uW.y; }          // il cubo si ripete all'infinito: uN dice quali copie stanno davanti a noi
float quota(){ return smoothstep(uW.z + 0.001, uW.z * 0.93, float(gl_VertexID) / uTot); }`;
const V_RETE = /* glsl */ `${VISTA}${POSTO}
in vec2 aPD; uniform vec4 uG; out vec3 vC;          // uG: quanto si è già addensata, fuga (tinta), età, -
void main(){
  vec3 q = posto(), v = uR * q; float r = length(q), z = -v.z; gl_Position = clip(v);
  float px = uPx * 0.0021 / max(z, 0.004), s = clamp(px, 1.3, 6.0), d0 = clamp(aPD.y * 1.5 - 0.42, 0.0, 1.0), dn = d0 * uG.x;
  vec3 c = mix(vec3(0.16, 0.25, 0.95), vec3(0.62, 0.3, 0.95), smoothstep(0.05, 0.5, dn)); c = mix(c, vec3(1.0, 0.66, 0.36), smoothstep(0.42, 0.95, dn));
  c = mix(c, uG.y > 0.0 ? vec3(0.95, 0.2, 0.1) : vec3(0.35, 0.62, 1.4), min(1.0, abs(uG.y) * r * 1.8));
  vC = c * uW.w * pow(aPD.x * 6.0 + 0.01, 0.3) * quota() * smoothstep(1.0, 0.45, r) * smoothstep(0.012, 0.06, z) * min(1.0, px * px / (s * s)) * mix(0.12, 0.045 + 1.9 * d0 * (1.0 - 0.74 * d0), uG.x);
  gl_PointSize = s; if (vC.r + vC.g + vC.b < 0.0015) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const F_PUNTO = /* glsl */ `precision highp float; in vec3 vC; layout(location = 0) out vec4 o;
void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float r = dot(c, c); if (r > 1.0) discard; o = vec4(vC * (1.0 - r) * (1.0 - r) * 1.6, 1.0); }`;
const V_GAL = /* glsl */ `${VISTA}${POSTO}
in vec4 aG; uniform vec4 uG, uK; uniform float uMax; out vec3 vA, vB; out vec4 vF; out vec2 vI;       // aG: quando si accende, luce, tipo, seme;  uK: istante, vecchiaia, strappo, alone (1: si disegna la bolla ionizzata)
void main(){
  vec3 q = posto(), v = uR * q; float r = length(q), z = -v.z, eta = uK.x - aG.x, L = aG.y, sm = aG.w; gl_Position = clip(v);
  float on = smoothstep(0.0, 0.012, eta), nuova = exp(-max(eta, 0.0) / 0.035), w = (0.0016 + 0.0062 * L) * (0.55 + 0.45 * smoothstep(0.0, 0.4, eta));
  float luce = on * quota() * smoothstep(1.0, 0.5, r) * smoothstep(0.006, 0.03, z) * uW.w;
  if (uK.w > 0.0){ w = 0.012 + 0.34 * max(eta, 0.0) * (0.5 + L); luce *= uK.w * smoothstep(0.17, 0.1, aG.x) * smoothstep(0.0, 0.01, eta) * smoothstep(0.02, 0.09, z); }
  float px = uPx * w * 2.0 / max(z, 0.003) * (1.0 + uK.z * 1.6), s = clamp(px, uK.w > 0.0 ? 3.0 : 1.9, uMax); vec2 n = abs(gl_Position.xy / max(gl_Position.w, 1e-4)), b = s * uP.y / uPx * 0.5 * vec2(uP.x / uP.y, 1.0);
  luce *= smoothstep(1.0 + b.x * 0.1, 1.0 - b.x, n.x) * smoothstep(1.0 + b.y * 0.1, 1.0 - b.y, n.y) * min(1.0, px * px / (s * s));        // un punto grande non deve sparire di colpo quando il suo centro esce dallo schermo
  float ty = clamp(aG.z + uK.y * 1.4, 0.0, 1.0); vec3 blu = vec3(0.3, 0.52, 1.0), oro = vec3(1.0, 0.62, 0.3), ros = vec3(1.0, 0.3, 0.12);
  vA = mix(mix(blu, vec3(0.75, 0.85, 1.0) * 1.7, nuova), mix(oro, ros, uK.y), ty); vB = mix(oro, ros, uK.y) * mix(1.0, 0.75, uK.y);
  vec3 tin = uG.y > 0.0 ? mix(vec3(1.0), vec3(1.0, 0.36, 0.2), min(1.0, uG.y * r * 1.9)) : mix(vec3(1.0), vec3(0.45, 0.68, 1.35), min(1.0, -uG.y * r * 1.9));
  float I = luce * (0.22 + 0.75 * L) * (1.0 + 6.0 * nuova * (1.0 - uK.w)) * mix(1.0, 0.3, uK.y); vA *= tin * I; vB *= tin * I;
  float f = sm * TAU * 3.0, inc = h1(sm * 251.0 + 3.0); vF = vec4(cos(f), sin(f), 0.16 + 0.84 * inc, h1(sm * 87.0) * TAU); vI = vec2(s, ty + (uK.w > 0.0 ? 10.0 : 0.0));
  gl_PointSize = s; if (luce < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const F_GAL = /* glsl */ `precision highp float; in vec3 vA, vB; in vec4 vF; in vec2 vI; uniform vec4 uK; uniform highp sampler3D uGrana; layout(location = 0) out vec4 o;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0; float r = length(c); if (r > 1.0) discard; float orlo = 1.0 - smoothstep(0.7, 1.0, r);
  if (vI.y > 5.0){ float h = sqrt(1.0 - r * r); vec3 k = vec3(c, h) * 0.19 + vF.xyw * 0.3; float g = texture(uGrana, k).g, g2 = texture(uGrana, k * 2.6).g, R = r + (g - 0.5) * 0.5, b = smoothstep(0.34, 0.74, R) * smoothstep(0.98, 0.78, R) * (0.25 + 1.3 * g2 * g2); o = vec4((vec3(0.12, 0.4, 0.62) * 0.16 * smoothstep(0.8, 0.0, R) + vec3(0.75, 0.16, 0.42) * 0.62 * b) * orlo * dot(vA, vec3(1.6)), 1.0); return; }      // l'idrogeno spogliato attorno alle prime stelle
  if (vI.x < 7.0){ o = vec4((vA + vB) * 0.55 * exp(-r * r * 5.0) * orlo, 1.0); return; }
  vec2 q = vec2(vF.x * c.x - vF.y * c.y, vF.y * c.x + vF.x * c.y); vec2 e = vec2(q.x, q.y / mix(vF.z, 0.6 + 0.4 * vF.z, vI.y)); float R = length(e), a = atan(e.y, e.x);
  float br = 0.35 + 1.5 * pow(0.5 + 0.5 * cos(2.0 * a - 6.2 * log(R + 0.05) + vF.w), 2.5) * smoothstep(0.04, 0.2, R), disco = exp(-R * 4.4) * mix(br, 1.0, vI.y), nucleo = exp(-R * R * 46.0) * 1.5 + exp(-R * 11.0);
  float str = uK.z > 0.0 ? smoothstep(uK.z * 1.15 - 0.15, uK.z * 1.15, fract(sin(dot(floor(q * 9.0), vec2(12.9, 78.2))) * 43758.5)) : 1.0;
  o = vec4((vA * disco * 1.15 + vB * nucleo) * orlo * str, 1.0);
}`;

// ----------------------------------------------------------------------------------------------- le particelle: quark, protoni, neutroni, nuclei
const V_PART = /* glsl */ `${VISTA}
in float aId; uniform vec4 uL; uniform vec2 uF; uniform vec3 uC; uniform float uMax; out vec3 vC, vT;       // uL: luce, quark legati, nuclei fatti, annichilazioni;  uF: strada fatta, giro
// Chi finirà insieme viaggia insieme: i quark di un protone, e i protoni e i neutroni di un nucleo, vanno per la strada del loro gruppo, ognuno a un suo posto e con un suo dondolio.
// Con una strada per ciascuno, la distanza fra due che si legheranno passava ogni tanto per mezza cella: lì il conto cambia lato, e una quindicina di volte al secondo un quark spariva da una parte e compariva dall'altra in un fotogramma.
vec3 vola(float n){ vec3 v = normalize(h3(n + 7.3) * 2.0 - 1.0 + 1e-3) * (0.35 + 0.65 * h1(n * 3.1)); return h3(n) + floor(v * 64.0 + 0.5) / 64.0 * uF.x; }        // passi di un sessantaquattresimo: quando la strada torna a zero (64) tutti hanno fatto un numero intero di celle
vec3 posto(float n){ return (h3(n) - 0.5) * 0.84 + 0.06 * sin(uF.y * (0.2 + 0.1 * floor(h3(n + 3.7) * 5.0)) + h3(n + 9.1) * TAU); }        // sempre entro mezza cella (0,42 + 0,06)
float entro(vec3 c){ return min(1.0, uMax * max(-(uR * c).z, 0.004) / (uPx * 0.042)); }        // da vicino un protone smette di crescere (uMax): si stringe con lui anche quello che contiene, se no i quark uscirebbero dalla bolla
float lega(float x, float h){ return smoothstep(0.0, 1.0, clamp(x * 1.7 - h * 0.7, 0.0, 1.0)); }
float orlo(vec3 v, float s){ vec4 g = clip(v); vec2 n = abs(g.xy / max(g.w, 1e-4)), b = s * uP.y / uPx * 0.5 * vec2(uP.x / uP.y, 1.0); return smoothstep(1.0 + b.x * 0.1, 1.0 - b.x, n.x) * smoothstep(1.0 + b.y * 0.1, 1.0 - b.y, n.y); }        // un punto si spegne prima di uscire dallo schermo: appena ne esce il centro la scheda lo butta via intero
void main(){
  float id = float(gl_VertexID); vec3 p, c; float w, k = 1.0, tipo;
  if (id >= ${NP}.0){           // una particella e la sua antiparticella si incontrano: resta un lampo
    float n = id - ${NP}.0, per = 0.7 + 1.1 * h1(n + 0.5), f = uT / per + h1(n), g = fract(f); p = giro(h3(n * 1.7 + floor(f) * 13.1) - uC); w = 0.012 + 0.075 * g; k = uL.w * exp(-g * 5.5) * 3.2; c = mix(vec3(0.75, 0.6, 1.0), vec3(1.0, 0.92, 0.75), h1(n * 2.3)); tipo = 2.0;
  } else {
    float m = floor(id / 4.0), q = id - m * 4.0, g = floor(m / 16.0), i = m - g * 16.0;       // m: il nucleone; q: 0-2 i suoi quark, 3 il nucleone intero; g: il gruppo di sedici; i: il posto nel gruppo
    vec3 he = giro(vola(g + 900.0) - uC); float b2 = i < 4.0 ? lega(uL.z, h1(g + 0.3)) : 0.0, a = uF.y * 1.6 + g;
    vec3 tet = i < 0.5 ? vec3(1, 1, 1) : i < 1.5 ? vec3(1, -1, -1) : i < 2.5 ? vec3(-1, 1, -1) : vec3(-1, -1, 1); tet.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * tet.xy;
    vec3 N0 = giro(he + posto(m + 300.0) * (1.0 - b2)), N = giro(N0 + tet * 0.0125 * entro(N0) * b2); float b1 = lega(uL.y, h1(m + 0.7)); bool neu = i == 2.0 || i == 3.0;        // due neutroni ogni quattordici protoni
    if (q > 2.5){ p = N; w = 0.021; k = b1; c = neu ? vec3(0.34, 0.5, 0.85) : vec3(1.0, 0.42, 0.3); tipo = 1.0; }
    else { float f = q * TAU / 3.0 + uF.y * 3.5 + m; vec3 u = normalize(h3(m + 5.0) - 0.5), t = normalize(cross(u, vec3(0.3, 1.0, 0.2))), e = cross(u, t); vec3 Q = giro(N + posto(id + 2000.0) * (1.0 - b1)); float en = mix(1.0, entro(Q), b1);        // Q: dov'è la particella mentre si lega. Quanto stringersi e quando spegnersi si misura lì, non nel centro del gruppo: quello può passare da un lato all'altro del cubo mentre lei è in vista
      p = giro(Q + (t * cos(f) + e * sin(f)) * 0.0092 * en * b1); w = 0.0068 * en; vec3 B = uR * Q; k = mix(1.0, orlo(B, min(uMax, uPx * 0.042 / max(-B.z, 0.004))), b1);        // al bordo un quark legato si spegne con la sua bolla, che è più grande e lo fa prima: se no resterebbe da solo
      c = q < 0.5 ? vec3(1.0, 0.16, 0.12) : q < 1.5 ? vec3(0.12, 1.0, 0.28) : vec3(0.16, 0.36, 1.0); tipo = 0.0; }
    if (uL.y < 0.0) k = 0.0;
  }
  vec3 v = uR * p; float z = -v.z, r = length(p); gl_Position = clip(v); float px = uPx * w * 2.0 / max(z, 0.004), s = clamp(px, 1.6, uMax);
  k *= uL.x * smoothstep(0.5, 0.36, r) * smoothstep(0.03, 0.085, z) * orlo(v, s) * min(1.0, px * px / (s * s));
  vC = c * k * 0.62; vT = vec3(tipo, s, k); gl_PointSize = s; if (k < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const F_PART = /* glsl */ `precision highp float; in vec3 vC, vT; layout(location = 0) out vec4 o;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0; float r = length(c); if (r > 1.0) discard;
  if (vT.x > 1.5){ float st = exp(-abs(c.x * c.y) * 90.0) * exp(-r * 4.0); o = vec4(vC * (exp(-r * r * 22.0) * 2.2 + st * 0.8 + 0.22 * exp(-pow((r - 0.8) / 0.08, 2.0))), 0.0); return; }
  float R = r / 0.86, z = sqrt(max(0.0, 1.0 - R * R)), or = smoothstep(1.0, 0.93, R);
  if (vT.x > 0.5) o = vec4(vC * ((0.10 + 0.85 * pow(1.0 - z, 1.6)) * or + 0.16 * exp(-pow(max(0.0, R - 1.0) * 9.0, 1.0)) * smoothstep(1.0, 0.9, r)), 0.22 * or * vT.z);
  else { float sp = pow(max(0.0, dot(vec3(c.x / 0.86, -c.y / 0.86, z), normalize(vec3(-0.45, 0.55, 0.75)))), 24.0); o = vec4((vC * (0.25 + 1.15 * z) + vec3(0.5) * sp * dot(vC, vec3(0.5))) * or, 0.94 * or * vT.z); }
}`;

// ----------------------------------------------------------------------------------------------- una nuvola di punti che cambia forma: la scultura del tempo, gli oggetti da vicino
const V_FORMA = /* glsl */ `${VISTA}
in vec4 aA, aB, aCa, aCb; uniform float uMorf, uOra, uFut, uLuce, uImp, uStrap, uGrande; uniform vec4 uPosto; uniform vec3 uGiu; out vec3 vC;     // uPosto: spostamento sullo schermo, scala, distanza
void main(){
  float n = float(gl_VertexID), h = h1(n * 0.731), m = smoothstep(0.0, 1.0, clamp(uMorf * 1.55 - h * 0.55, 0.0, 1.0)), arco = sin(3.14159 * m); vec3 u = h3(n + 0.5) - 0.5;
  vec3 p = mix(aA.xyz, aB.xyz, m); p += u * arco * 0.34 + vec3(-p.z, 0.0, p.x) * arco * 0.35; float tau = mix(aA.w, aB.w, m); vec4 c = mix(aCa, aCb, m);
  if (uStrap > 0.0){ float g = floor(h * 40.0); vec3 pez = normalize(h3(g + 3.0) - 0.5 + 0.6 * normalize(p + 1e-4)); float s = max(0.0, uStrap * 1.5 - 0.5 * h1(g + 9.0)); p = p * (1.0 + 0.8 * s * s) + pez * s * s * 1.1 + u * s * s * 0.5; }
  vec3 v = uR * (p - uGiu); v.z -= uPosto.w; float z = -v.z; vec4 k = clip(v); k.xy = k.xy * uPosto.z + uPosto.xy * k.w; gl_Position = k;
  float visto = mix(uFut, 1.0, smoothstep(uOra + 0.004, uOra - 0.004, tau)), fronte = uOra < 1.0 && uOra > 0.0 ? exp(-pow((tau - uOra) / 0.011, 2.0)) : 0.0;
  float imp = uImp * pow(0.5 + 0.5 * cos(TAU * (tau * 1.5 - uT * 0.11 + floor(h * 7.0) / 7.0)), 26.0) * step(tau, uOra);
  float px = uPx * 0.0062 * uPosto.z * (0.6 + 0.8 * c.a) / max(z, 0.05) * uGrande, s = clamp(px, 1.25, 26.0);
  vC = c.rgb * (0.25 + 1.75 * c.a) * uLuce * (visto + 2.6 * fronte + 1.5 * imp) * min(1.0, px * px / (s * s)) * smoothstep(0.05, 0.35, z) * (1.0 - 0.8 * smoothstep(0.7, 1.5, uStrap)); gl_PointSize = s; if (z < 0.05 || vC.r + vC.g + vC.b < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

// ----------------------------------------------------------------------------------------------- bolle, membrane, la parete di un altro vuoto
const F_SPEC = /* glsl */ `${VISTA}
in vec3 vDir; layout(location = 0) out vec4 o; uniform sampler3D uGrana; uniform vec4 uB[18]; uniform vec4 uBc[18]; uniform vec4 uM, uV; uniform vec3 uVc, uCam;
vec3 tinta(float h){ return 0.5 + 0.5 * cos(TAU * (h + vec3(0.0, 0.33, 0.67))); }
float fili(vec3 p){ float a = 1.0 - abs(2.0 * texture(uGrana, p).r - 1.0), b = 1.0 - abs(2.0 * texture(uGrana, p * 2.3 + 0.37).r - 1.0); return smoothstep(0.62, 1.0, a) * (0.35 + 0.65 * smoothstep(0.4, 1.0, b)); }        // una ragnatela di filamenti
void main(){
  vec3 d = normalize(vDir), s = vec3(0.0); float al = 0.0;
  if (uM.x > 0.0) for (int i = 0; i < 2; i++){            // due membrane, sopra e sotto di noi: su ciascuna un universo intero
    float si = i == 0 ? 1.0 : -1.0, t = uM.y * si / d.y; if (t <= 0.0) continue; vec3 p = d * t; float on = 0.05 * uM.w * sin(p.x * 2.1 + uT * 1.3) * cos(p.z * 1.7 - uT); t *= 1.0 + on * si / max(uM.y, 0.12) * 0.4; p = d * t + uCam;
    float f = exp(-0.16 * t) * smoothstep(0.0, 0.07, abs(d.y)), g = texture(uGrana, vec3(p.xz * 0.33, 0.2 + si * 0.21)).g, e = max(fili(vec3(p.xz * 0.27, 0.3 + si * 0.21)), 0.55 * fili(vec3(p.xz * 0.61 + 0.4, 0.6 + si * 0.13))) * (0.25 + 1.1 * g) + 0.05 * g;
    vec2 r = abs(fract(p.xz * 0.9) - 0.5); float gr = smoothstep(0.485 - 0.004 * t, 0.5, max(r.x, r.y)) * 0.24; vec3 c = i == 0 ? mix(vec3(0.5, 0.12, 0.85), vec3(1.0, 0.55, 0.9), e) : mix(vec3(0.08, 0.26, 0.85), vec3(0.85, 0.8, 0.6), e);
    s += c * (0.05 + 1.5 * e + gr) * f * uM.x * (1.0 + uM.z * 3.0);
  }
  for (int i = 0; i < 18; i++){ vec4 b = uB[i]; if (b.w <= 0.0) continue;       // ogni bolla è un universo: dentro ha la sua ragnatela
    float k = dot(b.xyz, d), q2 = dot(b.xyz, b.xyz) - k * k, r2 = b.w * b.w; float dist = length(b.xyz); if (dist > b.w && k < 0.0) continue; float q = sqrt(max(q2, 0.0)) / b.w, al0 = exp(-pow(max(q - 1.0, 0.0) * 14.0, 1.0)) * step(1.0, q) * 0.35;
    vec3 c = tinta(uBc[i].x); if (q < 1.0){ float h = sqrt(1.0 - q * q); vec3 n = normalize(d * (k - h * b.w) - b.xyz), e = n * 0.24 + uBc[i].yzx; float re = fili(e + uT * 0.003) * (0.3 + texture(uGrana, e * 2.0).g);
      s = s * (1.0 - 0.8 * h * min(1.0, uBc[i].w)) + (c * (0.035 + 0.55 * pow(q, 9.0)) + mix(c, vec3(1.0, 0.88, 0.7), 0.5) * re * h * 1.5) * uBc[i].w; al = max(al, 0.85 * h * min(1.0, uBc[i].w)); } else s += c * al0 * 0.6 * uBc[i].w; }
  if (uV.x > 0.0){          // la bolla di un altro vuoto, vista da fuori
    float k = dot(uVc, d), q2 = dot(uVc, uVc) - k * k, D = length(uVc), q = sqrt(max(q2, 0.0)) / uV.y; bool in_ = D < uV.y;
    if (in_ || (k > 0.0 && q < 1.0)){ float h = sqrt(max(0.0, 1.0 - q * q)); vec3 n = normalize(d * (k + (in_ ? h : -h) * uV.y) - uVc), e = n * 0.5; float g = texture(uGrana, e * 1.2 + vec3(uT * 0.02)).g, g2 = texture(uGrana, e * 3.1 - vec3(0.0, uT * 0.03, 0.0)).r;
      float re = smoothstep(0.35, 1.0, g * 0.8 + g2 * 0.35), rim = in_ ? 0.0 : pow(q, 22.0), fi = fili(e * 0.8 + uT * 0.01); s = mix(s, vec3(0.03, 0.2, 0.15) * re * re + vec3(0.3, 0.03, 0.42) * fi * 0.7 + vec3(0.02, 0.05, 0.05) + rim * vec3(0.45, 1.0, 0.8) * 1.1, uV.x); al = mix(al, 0.97, uV.x); }
    else if (k > 0.0) s += vec3(0.3, 1.0, 0.75) * exp(-(q - 1.0) * 30.0) * 0.25 * uV.x;
  }
  o = vec4(s, al);
}`;

// ----------------------------------------------------------------------------------------------- la grana: R batuffoli, G filamenti, B distanza dal centro più vicino (per i gusci delle onde sonore), A libero
let GRANA = null;
export function* grana(N = 64) {
  if (GRANA) return GRANA; let base; { const g = nuvole(N); let r; while (!(r = g.next()).done) yield; base = r.value; }
  const src = base.image.data, out = new Uint8Array(N * N * N * 4), C = 4, rnd = mulberry32(5), P = Array.from({ length: C * C * C }, () => [rnd(), rnd(), rnd()]);
  for (let z = 0, i = 0; z < N; z++) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      const X = (x + 0.5) / N * C, Y = (y + 0.5) / N * C, Z = (z + 0.5) / N * C, ix = Math.floor(X), iy = Math.floor(Y), iz = Math.floor(Z); let m = 9;
      for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const p = P[((ix + a + C) % C) + ((iy + b + C) % C) * C + ((iz + c + C) % C) * C * C], dx = ix + a + p[0] - X, dy = iy + b + p[1] - Y, dz = iz + c + p[2] - Z, q = dx * dx + dy * dy + dz * dz; if (q < m) m = q; }
      out[4 * i] = src[2 * i]; out[4 * i + 1] = src[2 * i + 1]; out[4 * i + 2] = 255 * Math.min(1, Math.sqrt(m) / 1.25); out[4 * i + 3] = 255;
    }
    yield;
  }
  const t = new THREE.Data3DTexture(out, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return (GRANA = t);
}

// il file della rete: posizioni finali e, all'indietro, gli spostamenti fra un istante e l'altro (il formato è scritto in build_rete.py)
export function leggiRete(buf) {
  const v = new DataView(buf); if (v.getUint32(0) !== 0x52455445) throw new Error('rete'); const ni = v.getUint8(5), nt = v.getUint32(8, true), ng = v.getUint32(12, true), n = nt + ng, a = [], q = []; let o = 20;
  for (let i = 0; i < ni; i++, o += 8) { a.push(v.getFloat32(o, true)); q.push(v.getFloat32(o + 4, true)); }
  const P = new Array(ni); P[ni - 1] = new Uint16Array(buf.slice(o, o + n * 6)); o += n * 6;
  for (let j = ni - 2; j >= 0; j--, o += n * 3) { const d = new Int8Array(buf, o, n * 3), k = q[j] * 65536, s = P[j + 1], p = P[j] = new Uint16Array(n * 3); let r; for (let i = 0; i < n * 3; i++) { r = s[i] + d[i] * k; p[i] = r < 0 ? r + 65536 : r; } }
  return { a, nt, ng, P, pd: (() => { const x = new Uint8Array(nt * 2); for (let i = 0; i < nt; i++) { x[2 * i] = v.getUint8(o + i); x[2 * i + 1] = v.getUint8(o + nt + i); } o += nt * 2; return x; })(), g: (() => { const x = new Uint8Array(ng * 4); for (let k = 0; k < 4; k++) for (let i = 0; i < ng; i++) x[4 * i + k] = v.getUint8(o + k * ng + i); return x; })(), lato: v.getFloat32(16, true) };
}
// i fili: quattro immagini (una per istante) diventano i quattro canali di un volume
const AF = [0.11, 0.25, 0.45, 1], MF = 128;
export async function leggiFili(base) {
  const out = new Uint8Array(MF * MF * MF * 4), c = document.createElement('canvas'); c.width = MF * 16; c.height = MF; const x = c.getContext('2d', { willReadFrequently: true });
  const im = await Promise.all(AF.map(async (_, k) => { const r = await fetch(`${base}${k}.webp`); if (!r.ok) throw new Error(r.status); return createImageBitmap(await r.blob()); }));
  for (let k = 0; k < 4; k++) {
    for (let f = 0; f < 8; f++) {
      x.drawImage(im[k], 0, f * MF, MF * 16, MF, 0, 0, MF * 16, MF); const d = x.getImageData(0, 0, MF * 16, MF).data;
      for (let y = 0; y < MF; y++) for (let s = 0; s < 16; s++) { let o = (((f * 16 + s) * MF + y) * MF) * 4 + k, i = (y * MF * 16 + s * MF) * 4; for (let n = 0; n < MF; n++, o += 4, i += 4) out[o] = d[i]; }
      if (f % 2) await new Promise((r) => setTimeout(r));          // un respiro ogni tanto: la galleria deve restare fluida
    }
    im[k].close?.();
  }
  const t = new THREE.Data3DTexture(out, MF, MF, MF); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
// senza rete (primo avvio non collegato) i punti si spargono a caso: si vede lo spazio che si allarga, ma non i fili
export function retePovera(nt = 24000, ng = 3000) {
  const r = mulberry32(3), n = nt + ng, p = new Uint16Array(n * 3).map(() => r() * 65535), pd = new Uint8Array(nt * 2), g = new Uint8Array(ng * 4); for (let i = 0; i < nt; i++) { pd[2 * i] = 60; pd[2 * i + 1] = 120 * r(); } for (let i = 0; i < ng; i++) { g[4 * i] = 20 + 90 * r(); g[4 * i + 1] = 40 + 160 * r() * r(); g[4 * i + 2] = 200 * r() * r(); g[4 * i + 3] = 255 * r(); }
  return { a: [0.02, 1], nt, ng, P: [p, p], pd, g, lato: 160, povera: true };
}
const crescita = (a) => a * (0.74 + 0.26 * (1 - a)) / 0.74;                          // quanto si è addensata la materia rispetto a oggi, all'incirca (serve solo a passare dolcemente da un istante all'altro)

// i colori di un corpo caldo; sotto i 1.200 gradi la luce visibile sparisce
export function calore(T) {
  const t = clamp(T, 700, 40000), c = starTint(t), k = T < 3000 ? Math.pow(clamp((T - 700) / 2300, 0, 1), 1.7) : 1 + 0.62 * smoothstep(3.5, 5.6, Math.log10(T)), g = Math.max(c[0], c[1], c[2]);
  const s = T < 4200 ? [1, 0.62, 0.3] : [1, 0.94, 0.9]; return c.map((x, i) => x / g * k * s[i]);
}

// la luce più calda e quella più fredda della nebbia: ogni epoca ha la sua. Fra i tremila e i diecimila gradi seguono il corpo nero; più su la luce vera sarebbe invisibile (ultravioletta, poi raggi X e gamma) e i colori sono scelti
const TINTE = [[2.85, [0.02, 0.002, 0], [0, 0, 0]], [3.2, [0.55, 0.11, 0.02], [0.09, 0.012, 0.004]], [3.47, [1.25, 0.55, 0.16], [0.3, 0.06, 0.014]], [3.7, [1.2, 0.8, 0.38], [0.4, 0.15, 0.045]], [4, [1, 0.9, 0.86], [0.26, 0.17, 0.26]], [4.6, [0.55, 0.74, 1.35], [0.05, 0.08, 0.36]],
  [6.5, [0.5, 0.44, 1.35], [0.035, 0.022, 0.28]], [9, [0.78, 0.35, 1.25], [0.085, 0.008, 0.24]], [12.3, [1.2, 0.34, 0.68], [0.18, 0.008, 0.13]], [15.5, [1.3, 0.55, 0.28], [0.26, 0.03, 0.035]], [28, [1.4, 0.94, 0.56], [0.4, 0.13, 0.055]]];
export function tinte(T) {
  const l = clamp(Math.log10(Math.max(T, 1)), TINTE[0][0], 28); let i = 0; while (i < TINTE.length - 2 && l > TINTE[i + 1][0]) i++; const [a, b] = [TINTE[i], TINTE[i + 1]], x = clamp((l - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2].map((k) => a[k].map((q, j) => lerp(q, b[k][j], x)));
}

export class Scena {
  constructor() {
    this.A = new THREE.Scene(); this.B = new THREE.Scene(); this.pronta = false; this.fase = 0; this.giro = 0; this.cam = [0.31, 0.44, 0.52]; this.via = [...this.cam]; this.u = { uR: { value: new THREE.Matrix3() }, uP: { value: new THREE.Vector2(1, 1) }, uPx: { value: 1000 }, uT: { value: 0 }, uMax: { value: 128 } };
    this.scultura = { posto: [0, 0, 1, 4], luce: 1, ora: 1, futuro: 0.16, morf: 1 }; this._ist = -1;
  }
  _mat(vs, fs, u, tipo = LUCE) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: { ...this.u, ...u }, ...tipo, toneMapped: false }); }
  _posa(o, scena, ordine) { o.frustumCulled = false; o.renderOrder = ordine; o.matrixAutoUpdate = false; scena.add(o); return o; }
  // prepara trame e programmi un pezzetto alla volta (a ogni yield ci si può fermare: così l'apertura non si blocca)
  *crea() {
    if (this.pronta) return; const g = grana(); let r; while (!(r = g.next()).done) yield; const tex = r.value, v4 = () => ({ value: new THREE.Vector4() }), v3 = () => ({ value: new THREE.Vector3() }), G = { value: tex };
    const nera = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1); nera.needsUpdate = true;
    this.uf = { uGrana: G, uMappa: { value: nera }, uCam: v3(), uCaldo: v3(), uFreddo: v3(), uFondo: v3(), uNeb: v4(), uOnda: v4(), uGonfia: v4(), uCmb: v4(), uLampo: { value: 0 }, uN: { value: 16 }, uFili: { value: null }, uFq: v4(), uFu: v4(), uFc: v3(), uFs: v3(), uFn: { value: 40 } };
    { const t = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); t.format = THREE.RGBAFormat; t.needsUpdate = true; this.uf.uFili.value = t; }
    const piatto = { ...STRATO, blending: THREE.NoBlending, transparent: false }; this.F = new THREE.Scene(); this.occhio = new THREE.Camera(); this._posa(new THREE.Mesh(quadro(), this._mat(V_FONDO, F_FONDO, this.uf, piatto)), this.F, 0);       // il fondale è la parte più pesante: si calcola a metà risoluzione, tanto è morbido, e poi si posa
    this.um = { uM: { value: null } }; this.fondo = this._posa(new THREE.Mesh(quadro(), this._mat('in vec2 aCorner; out vec2 v; void main(){ v = aCorner * 0.5 + 0.5; gl_Position = vec4(aCorner, 0.0, 1.0); }', 'precision highp float; in vec2 v; uniform sampler2D uM; layout(location = 0) out vec4 o; void main(){ vec2 e = 0.75 / vec2(textureSize(uM, 0)); o = 0.25 * (texture(uM, v + e) + texture(uM, v - e) + texture(uM, v + vec2(e.x, -e.y)) + texture(uM, v + vec2(-e.x, e.y))); }', this.um, piatto)), this.A, 0);
    this.us = { uGrana: G, uB: { value: Array.from({ length: 18 }, () => new THREE.Vector4()) }, uBc: { value: Array.from({ length: 18 }, () => new THREE.Vector4()) }, uM: v4(), uV: v4(), uVc: v3(), uCam: v3() };
    this.spec = this._posa(new THREE.Mesh(quadro(), this._mat(V_FONDO, F_SPEC, this.us, STRATO)), this.B, 9); this.spec.visible = false; yield;
    this.up = { uL: v4(), uF: { value: new THREE.Vector2() }, uC: v3() }; { const q = new THREE.BufferGeometry(); q.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(NP + NL), 1)); q.setAttribute('position', q.getAttribute('aId')); q.setDrawRange(0, NP + NL); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
      this.part = this._posa(new THREE.Points(q, this._mat(V_PART, F_PART, this.up, STRATO)), this.B, 5); this.part.visible = false; }
    this.scu = this._forma(60000, 8); this.ogg = this._forma(30000, 6); this.scu.o.visible = this.ogg.o.visible = false; yield;
    this.pronta = true;
  }
  // la caduta nel buco nero e la clessidra: solo per il film che le usa, un pezzetto alla volta
  *prepara(cielo) { if (this.cad) return; const c = new Caduta(this); yield* c.crea(cielo); this.cad = c; }
  _forma(n, ordine) {
    const g = new THREE.BufferGeometry(), at = (k, c, T, nor) => { const a = new THREE.BufferAttribute(new T(n * c), c, nor); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, a = { A: at('aA', 4, Float32Array), B: at('aB', 4, Float32Array), Ca: at('aCa', 4, Uint8Array, true), Cb: at('aCb', 4, Uint8Array, true) };
    g.setAttribute('position', a.B); g.setDrawRange(0, n); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    const u = { uMorf: { value: 1 }, uOra: { value: 1 }, uFut: { value: 0.16 }, uLuce: { value: 1 }, uImp: { value: 1 }, uStrap: { value: 0 }, uGrande: { value: 1 }, uPosto: { value: new THREE.Vector4(0, 0, 1, 4) }, uGiu: { value: new THREE.Vector3() }, uR: { value: new THREE.Matrix3() } };
    const o = this._posa(new THREE.Points(g, this._mat(V_FORMA, F_PUNTO, u)), this.B, ordine); return { o, n, a, u, vuota: true, morf: 1 };
  }
  // i punti passano dalla forma di adesso alla nuova; d = { p: Float32Array(n·4: x, y, z, tempo), c: Uint8Array(n·4: colore, forza) }
  cambia(f, d, subito) {
    const { A, B, Ca, Cb } = f.a, m = f.morf;
    if (f.vuota || subito) { A.array.set(d.p); Ca.array.set(d.c); } else if (m >= 1) { A.array.set(B.array); Ca.array.set(Cb.array); }
    else { const a = A.array, b = B.array, ca = Ca.array, cb = Cb.array; for (let i = 0; i < f.n; i++) { const h = Math.abs(Math.sin(i * 0.731 * 12.9898) * 43758.5453) % 1, x = smoothstep(0, 1, clamp(m * 1.55 - h * 0.55, 0, 1)); for (let k = 0; k < 4; k++) { a[4 * i + k] = lerp(a[4 * i + k], b[4 * i + k], x); ca[4 * i + k] = lerp(ca[4 * i + k], cb[4 * i + k], x); } } }
    B.array.set(d.p); Cb.array.set(d.c); for (const x of [A, B, Ca, Cb]) x.needsUpdate = true; f.morf = f.vuota || subito ? 1 : 0; f.vuota = false;
  }
  mappa(tex) { this.uf.uMappa.value = tex; }
  fili(tex) { this.uf.uFili.value = tex; this.conFili = true; }
  rete(d) {
    if (this.reteT) { this.B.remove(this.reteT, this.reteG, this.reteI); }
    this.d = d; this._ist = -1; const inst = (o) => { const g = new THREE.InstancedBufferGeometry(); g.instanceCount = 1; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); for (const k in o) g.setAttribute(k, o[k]); g.setAttribute('position', o.aA); return g; };
    const pos = (n) => { const a = new THREE.BufferAttribute(new Uint16Array(n * 3), 3, true); a.setUsage(THREE.DynamicDrawUsage); return a; }, v4 = () => ({ value: new THREE.Vector4() });
    this.ur = { uC: { value: new THREE.Vector3() }, uN: { value: Array.from({ length: 48 }, () => new THREE.Vector3()) }, uW: v4(), uTot: { value: d.nt }, uG: v4() }; this.ug = { uC: this.ur.uC, uN: this.ur.uN, uGrana: { value: GRANA }, uW: v4(), uTot: { value: d.ng }, uG: this.ur.uG, uK: v4() }; this.ui = { ...this.ug, uW: v4(), uK: v4() };      // uW e uK suoi: divisi con le galassie, la loro luce resterebbe sempre accesa
    const gt = inst({ aA: pos(d.nt), aB: pos(d.nt), aPD: new THREE.BufferAttribute(d.pd, 2, true) }), gg = inst({ aA: pos(d.ng), aB: pos(d.ng), aG: new THREE.BufferAttribute(d.g, 4, true) }); this.gt = gt; this.gg = gg;
    this.reteT = this._posa(new THREE.Points(gt, this._mat(V_RETE, F_PUNTO, this.ur)), this.B, 1); this.reteI = this._posa(new THREE.Points(gg, this._mat(V_GAL, F_GAL, this.ui)), this.B, 2); this.reteG = this._posa(new THREE.Points(gg, this._mat(V_GAL, F_GAL, this.ug)), this.B, 3); this.reteT.visible = this.reteG.visible = this.reteI.visible = false;
  }
  _istante(a) {
    const d = this.d, n = d.a.length; let j = 0; while (j < n - 2 && a > d.a[j + 1]) j++;
    if (j !== this._ist) { const met = (g, k, i, da, m) => { const x = g.getAttribute(k); x.array.set(d.P[i].subarray(da * 3, (da + m) * 3)); x.needsUpdate = true; }; met(this.gt, 'aA', j, 0, d.nt); met(this.gt, 'aB', j + 1, 0, d.nt); met(this.gg, 'aA', j, d.nt, d.ng); met(this.gg, 'aB', j + 1, d.nt, d.ng); this._ist = j; }
    const D = crescita, x0 = D(d.a[j]), x1 = D(d.a[j + 1]); return clamp((D(a) - x0) / (x1 - x0), 0, 1);
  }
  // quali copie del cubo cadono davanti alla camera, entro il raggio 1 oltre il quale tutto sfuma
  _copie(S, v) {
    const k = Math.ceil(1 / S - 0.5), [px, py] = v.P, R = v.R, N = this.ur.uN.value, ra = 0.87 * S; let n = 0; const d = (i) => Math.max(0, Math.abs(i) - 0.5) * S;
    for (let x = -k; x <= k; x++) for (let y = -k; y <= k; y++) for (let z = -k; z <= k; z++) {
      if (Math.hypot(d(x), d(y), d(z)) > 1) continue; const a = (R[0] * x + R[1] * y + R[2] * z) * S, b = (R[3] * x + R[4] * y + R[5] * z) * S, c = (R[6] * x + R[7] * y + R[8] * z) * S;
      if (c > ra || Math.abs(a) * px + c > ra * Math.hypot(px, 1) || Math.abs(b) * py + c > ra * Math.hypot(py, 1) || n > 47) continue; N[n++].set(x, y, z);
    }
    return n;
  }
  // s: lo stato; v: { R: destra, su, indietro (9 numeri), P: [px, py], h: altezza in pixel veri, dt, q: qualità 0…3, max: punto più grande, alto: di quanto sale l'oggetto (il testo sta sotto), calmo: niente lampi }
  passo(s, v) {
    const dt = v.dt, u = this.u; u.uT.value = (u.uT.value + dt) % 3600; u.uR.value.set(...v.R); u.uP.value.set(...v.P); u.uPx.value = v.P[1] * v.h / 2; u.uMax.value = Math.min(v.max, 96 * v.h / 780);
    const av = [-v.R[6], -v.R[7], -v.R[8]]; for (let i = 0; i < 3; i++) { const p = av[i] * s.vel * dt / Math.max(s.S, 0.25); this.via[i] += p; this.cam[i] = (this.cam[i] + p + 1) % 1; }      // la rete si ripete a ogni cubo e la telecamera può tornare da capo; la trama della nebbia no: per lei si usa la strada intera, se no salta
    // fondale
    const f = this.uf, [c, e] = tinte(s.T), lu = 1 - s.buio; f.uCaldo.value.set(...c); f.uFreddo.value.set(...e); f.uCam.value.set(this.via[0] * 4, this.via[1] * 4, this.via[2] * 4);
    f.uNeb.value.set(s.neb * 4.5 * lu, 1.35, s.muro, 0.07); f.uOnda.value.set(s.onde, s.rs, 0, 0); f.uGonfia.value.set(s.inf * lu, s.zoom, s.trem, 0); f.uCmb.value.set(s.cmb * lu, s.cmbr, 0, 0); f.uLampo.value = s.lampo * 3 * lu * (v.calmo ? 0.2 : 1); f.uN.value = v.q > 0 ? 20 : 14;
    f.uFondo.value.set(0.012 * s.fondo * lu, 0.018 * s.fondo * lu, 0.055 * s.fondo * lu);
    // i fili di gas fra le galassie: si regolano qui, prima di disegnare il fondale. Regolati dopo, arrivavano un fotogramma in ritardo su tutto il resto
    const lf = this.conFili ? s.rete * lu : 0; f.uFu.value.x = lf > 0.003 ? lf : 0;
    if (lf > 0.003) { const a = clamp(s.a, 0.004, 1), D = crescita, S = Math.max(0.62, s.S), w = [0, 0, 0, 0]; let base = 0, j = 0, sp = 0; if (a < AF[0]) { w[0] = D(a) / D(AF[0]); base = 0.1875 * (1 - w[0]); } else { while (j < 2 && a > AF[j + 1]) j++; w[j + 1] = clamp((D(a) - D(AF[j])) / (D(AF[j + 1]) - D(AF[j])), 0, 1); w[j] = 1 - w[j + 1]; } w.forEach((x, i) => { sp += x * [0.112, 0.26, 0.3, 0.33][i]; }); f.uFq.value.set(...w); f.uFs.value.set(0.1875 + 0.1 * sp, 1.25 * sp, 10 * Math.pow(S, -1.3)); f.uFu.value.set(lf * Math.pow(S, -0.4), S, s.dop, base); f.uFc.value.set(...this.cam); f.uFn.value = v.q > 1 ? 44 : v.q > 0 ? 36 : 26; }
    if (v.gl) {
      const alto = Math.round(clamp(v.h * 0.5, 440, 1000)), largo = Math.round(alto * v.P[1] / v.P[0]); if (!this.mezza || this.mezza.width !== largo || this.mezza.height !== alto) { this.mezza?.dispose(); this.mezza = new THREE.WebGLRenderTarget(largo, alto, { type: THREE.HalfFloatType, depthBuffer: false }); this.um.uM.value = this.mezza.texture; }
      const p = v.gl.getRenderTarget(); v.gl.setRenderTarget(this.mezza); v.gl.render(this.F, this.occhio); v.gl.setRenderTarget(p);
    }
    // particelle
    this.fase += dt * 0.05 * s.pvel; this.giro += dt * Math.min(2, s.pvel); this.part.visible = s.part * lu > 0.003 || s.anti > 0.003; this.up.uL.value.set(s.part * lu, s.legq, s.legn, s.anti / Math.max(s.part, 0.01)); if (s.part < 0.01) this.up.uL.value.set(0.01, -1, 0, s.anti * 100 * lu); this.up.uF.value.set(this.fase % 64, this.giro % (320 * Math.PI)); this.up.uC.value.set(...this.cam);      // -1: soltanto i lampi, senza particelle. 64 celle e 320π: a quel punto ogni particella ha fatto un numero intero di celle e di giri, e tornando a zero non si vede niente
    // rete e galassie
    if (this.reteT) {
      const va = s.rete * lu > 0.003, vg = s.gal * lu > 0.003, vi = s.ion * lu > 0.003; this.reteT.visible = va; this.reteG.visible = vg; this.reteI.visible = vi;
      if (va || vg || vi) {
        const a = clamp(s.a, this.d.a[0], 1), x = this._istante(a), S = Math.max(0.62, s.S), lim = v.q > 0 ? 1 : 0.55, copie = this._copie(S, v);
        this.ur.uW.value.set(x, S, lim, s.rete * lu * 0.85 * Math.pow(Math.min(S, 1), 1.3) / Math.sqrt(lim)); this.ug.uW.value.set(x, S, 1, s.gal * lu * Math.pow(Math.min(S, 1), 0.6)); this.ui.uW.value.set(x, S, 1, 1); this.ur.uC.value.set(...this.cam); this.ur.uG.value.set(Math.pow(crescita(a), 0.7), s.dop, 0, 0);
        this.ug.uK.value.set(a, s.vecchie, s.strap > 0 && s.ogg < 0.01 ? clamp(s.strap, 0, 1) : 0, 0); this.ui.uK.value.set(a, 0, 0, s.ion * lu);
        this.gt.instanceCount = this.gg.instanceCount = copie; this.gt.setDrawRange(0, Math.ceil(this.d.nt * lim));
      }
    }
    // la scultura e l'oggetto
    const sc = this.scultura, F = this.scu; F.morf = Math.min(1, F.morf + dt / 1.7); F.u.uMorf.value = F.morf; F.o.visible = !F.vuota && sc.luce > 0.003; F.u.uOra.value = sc.ora; F.u.uFut.value = sc.futuro; F.u.uLuce.value = sc.luce; F.u.uPosto.value.set(...sc.posto); if (sc.R) F.u.uR.value.set(...sc.R);
    F.o.geometry.setDrawRange(0, sc.quanti || F.n);
    const O = this.ogg, lo = s.ogg * lu; O.morf = Math.min(1, O.morf + dt / 1.4); O.u.uMorf.value = O.morf; O.o.visible = !O.vuota && lo > 0.003; O.u.uOra.value = 2; O.u.uImp.value = 0; O.u.uLuce.value = lo; O.u.uStrap.value = s.strap; O.u.uPosto.value.set(0, s.oggy + (v.alto || 0), 1, s.oggd); if (v.Ro) O.u.uR.value.set(...v.Ro);
    if (this.cad) this.cad.passo(s, v, lu);
    // bolle, membrane, parete
    this.spec.visible = s.bolle > 0.003 || s.brane > 0.003 || s.vuo > 0.003; if (this.spec.visible) this._speciali(s, lu);
  }
  _speciali(s, lu) {
    const B = this.us.uB.value, C = this.us.uBc.value;
    if (s.bolle > 0.003) { if (!this.sem) { const r = mulberry32(21); this.sem = Array.from({ length: 18 }, (_, i) => { const davanti = i < 13, a = davanti ? (r() - 0.5) * 1.3 : TAU * r(), e = davanti ? (r() - 0.5) * 1.5 : (r() - 0.5) * 2.4, k = Math.cos(e); return { d: i ? [k * Math.sin(a), Math.sin(e), -k * Math.cos(a)] : [0.05, -0.08, -1], r: i ? 1.2 + 3 * r() : 1.6, t: i * 0.05 * (0.7 + 0.6 * r()), h: i ? r() : 0.62, o: [r(), r(), r()], g: 0.35 + 0.45 * r() }; }).sort((x, y) => y.r - x.r); }
      this.sem.forEach((b, i) => { const e = Math.max(0, s.bolt - b.t), x = 1 + 1.7 * e, R = b.g * (1 - Math.exp(-3.2 * e)) * (0.35 + 0.9 * e); B[i].set(b.d[0] * b.r * x, b.d[1] * b.r * x, b.d[2] * b.r * x, e > 0 ? R : 0); C[i].set(b.h, ...b.o.slice(0, 2), s.bolle * lu * smoothstep(0, 0.05, e) * 0.9); }); } else for (const b of B) b.w = 0;
    this.us.uM.value.set(s.brane * lu, Math.max(0.02, s.branh), clamp(1 - s.branh * 4, 0, 1), 1); this.us.uCam.value.set(this.via[0] * 6, 0, this.via[2] * 6); this.us.uV.value.set(s.vuo * lu, Math.max(0.001, s.vuor), 0, 0); this.us.uVc.value.set(0.35, 0.25, -3.2);
  }
}

// ----------------------------------------------------------------------------------------------- gli oggetti da vicino
const punta = (n, fai) => { const p = new Float32Array(n * 4), c = new Uint8Array(n * 4), r = mulberry32(77); for (let i = 0; i < n; i++) { const [x, y, z, R, G, B, k = 0.4] = fai(i / n, r, i); p.set([x, y, z, 0], 4 * i); c.set([clamp(R * 255, 0, 255), clamp(G * 255, 0, 255), clamp(B * 255, 0, 255), clamp(k * 255, 0, 255)], 4 * i); } return { p, c }; };
export const OGGETTI = {
  galassia: (n) => punta(n, (t, r) => {
    if (t < 0.16) { const R = 0.16 * Math.pow(r(), 0.6), a = TAU * r(), z = 2 * r() - 1, k = Math.sqrt(1 - z * z); return [R * k * Math.cos(a), R * z * 0.7, R * k * Math.sin(a), 1, 0.62 + 0.08 * r(), 0.26, 0.36]; }
    const R = 0.1 + 0.27 * -Math.log(1 - 0.965 * r()), br = Math.floor(r() * 4), larg = 0.34 * gauss(r) * (0.5 + 0.5 * r()), a = Math.log(R / 0.07) / 0.24 + br * TAU / 4 + (r() < 0.62 ? larg : TAU * r()), y = 0.018 * gauss(r) * (1 + R), ro = r();
    const c = Math.abs(larg) < 0.1 && ro < 0.16 ? [1, 0.2, 0.42, 0.85] : ro < 0.6 ? [0.26, 0.48, 1, 0.4 + 0.35 * r()] : [0.9, 0.66, 0.44, 0.2]; return [R * Math.cos(a), y, R * Math.sin(a), ...c]; }),
  sistema: (n) => punta(n, (t, r) => {
    if (t < 0.2) { const R = 0.075 * Math.cbrt(r()), a = TAU * r(), z = 2 * r() - 1, k = Math.sqrt(1 - z * z); return [R * k * Math.cos(a), R * z, R * k * Math.sin(a), 0.95, 0.6, 0.2, 0.14]; }
    const P = [[0.15, 0.7, 0.66, 0.6, 0.012], [0.21, 1, 0.82, 0.5, 0.017], [0.28, 0.35, 0.62, 1, 0.018], [0.35, 1, 0.42, 0.24, 0.014], [0.5, 0.95, 0.76, 0.55, 0.045], [0.66, 1, 0.86, 0.58, 0.038], [0.82, 0.6, 0.92, 0.95, 0.027], [0.98, 0.32, 0.5, 1, 0.026]], q = P[Math.floor(r() * 8)], fi = q[0] * 23.7, a = TAU * r();
    if (t < 0.62) return [q[0] * Math.cos(a), 0.0015 * gauss(r), q[0] * Math.sin(a), q[1] * 0.55, q[2] * 0.7, q[3] * 0.95, 0.2];
    const z = 2 * r() - 1, k = Math.sqrt(1 - z * z), R = q[4]; return [q[0] * Math.cos(fi) + R * k * Math.cos(a), R * z, q[0] * Math.sin(fi) + R * k * Math.sin(a), ...[q[1], q[2], q[3]].map((x) => x * x * Math.min(1, q[4] * q[4] * 900)), 0.12]; }),
  terra: (n) => punta(n, (t, r) => {
    const z = 2 * r() - 1, a = TAU * r(), k = Math.sqrt(1 - z * z), x = [k * Math.cos(a), z, k * Math.sin(a)], terra = Math.sin(x[0] * 3.1 + 1.3) * Math.cos(x[1] * 2.7 - 0.4) + 0.7 * Math.sin(x[2] * 4.3 + x[0] * 2.2) + 0.35 * Math.sin(x[1] * 9 + x[2] * 7) > 0.28;
    if (t < 0.24) { const R = 0.5 * Math.cbrt(r()); return [x[0] * R, x[1] * R, x[2] * R, 1, 0.5 - 0.3 * R, 0.12, 0.5]; }
    const R = 0.62 + 0.004 * gauss(r), nub = Math.sin(x[1] * 11 + 2 * Math.sin(a * 2)) + 0.8 * Math.sin(a * 5 + x[1] * 6) > 1.05; const c = nub ? [0.9, 0.95, 1, 0.36] : Math.abs(z) > 0.93 ? [0.9, 0.96, 1, 0.42] : terra ? [0.32, 0.5, 0.2, 0.3] : [0.05, 0.24, 0.72, 0.3]; return [x[0] * R, x[1] * R, x[2] * R, ...c]; }),
  corde: (n) => punta(n, (t, r) => {           // corde chiuse e aperte: ognuna vibra in un modo diverso, e ogni modo sarebbe una particella diversa
    const j = Math.floor(r() * 13), chiusa = j % 3 !== 2, a = TAU * r(), k = 2 + (j * 5) % 7, h = j * 2.399, y = 1 - 2 * (j + 0.5) / 13, q = 0.62 * Math.sqrt(1 - y * y), c = [q * Math.cos(h) * 0.9, y * 0.85, q * Math.sin(h) * 0.9], R = 0.17 + 0.07 * ((j * 7) % 5) / 4, w = 0.045 * Math.sin(k * a + j), g = () => 0.004 * gauss(r);
    let x, z, u; if (chiusa) { x = (R + w) * Math.cos(a); z = (R + w) * Math.sin(a); u = 0.05 * Math.sin((k + 1) * a); } else { const s = a / TAU * 2 - 1; x = s * 0.34; z = 0.07 * Math.sin(Math.PI * k * (s + 1) / 2); u = 0.05 * Math.cos(Math.PI * k * (s + 1) / 2); }
    const i = 0.7 * Math.sin(h * 3), ci = Math.cos(i), si = Math.sin(i), e = h * 1.7, ce = Math.cos(e), se = Math.sin(e), Y = u * ci - z * si, Z = u * si + z * ci, col = [0, 0.33, 0.67].map((o) => 0.55 + 0.45 * Math.cos(TAU * (j / 13 + o))); return [c[0] + x * ce - Z * se + g(), c[1] + Y + g(), c[2] + x * se + Z * ce + g(), ...col, 0.42]; }),
  buco: (n) => punta(n, (t, r) => {           // il disco di gas attorno a un buco nero, con l'anello di luce: qui è un'idea, non il calcolo vero (quello è nei «Buchi neri»)
    const a = TAU * r(); if (t < 0.16) { const R = 0.262 + 0.004 * gauss(r); return [R * Math.cos(a), R * Math.sin(a), 0.0, 1, 0.64, 0.3, 0.5]; }
    const R = 0.36 + 0.75 * Math.pow(r(), 1.7), h = 0.012 * gauss(r) * R; const q = clamp((1.1 - R) / 0.75, 0, 1), s = 0.5 + 0.5 * Math.sin(a * 2 + R * 14); return [R * Math.cos(a), h, R * Math.sin(a), 1, 0.27 + 0.36 * q, 0.05 + 0.24 * q * q, (0.12 + 0.6 * q) * (0.55 + 0.6 * s)]; }),
};
