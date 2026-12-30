// Monte d'Accoddi com'era e com'è: la scena. Metri; x verso l'est dell'altare, y in alto, z verso la rampa (l'altare guarda 13° a ovest del sud, quindi −z è 13° a est del nord).
//  · cielo, Sole e ombre alla latitudine vera (40,79° N) e, per il passato, con le stelle spostate dalla precessione
//  · l'orizzonte è quello reale, calcolato dalle quote della Nurra (tools/kosmico/build_accoddi.py)
import * as THREE from 'three';
import { clamp, lerp, smoothstep, mulberry32, TAU, DEG } from './util.js';
import { aria, guarda, ARIA, N as NC } from './accoddiaria.js';
import { grande, rosso, oggi, FUOCO, TORCE, POSTI, ASSE_X, sezione } from './accoddimodello.js';
import { ALTEZZA, ROSSO } from './accoddipianta.js';
import { villaggio, pianta, palma, dove, CAPANNE } from './accoddivita.js';

export const LAT = 40.7908, ASSE = 193;                                   // l'azimut verso cui scende la rampa (media dei due fianchi, rilievo GPS del 2009)
export const versoScena = (az, alt = 0) => { const c = Math.cos(alt); return [c * Math.cos((az - ASSE + 90) * DEG), Math.sin(alt), c * Math.cos((az - ASSE) * DEG)]; };       // azimut in gradi da nord verso est, altezza in radianti
const sc = (v) => ({ value: v }), v3 = (...a) => new THREE.Vector3(...a);

// ----------------------------------------------------------------------------------------------- pezzi comuni agli shader
const LUCE = /* glsl */ `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
${ARIA}
uniform vec3 uOcchio, uSoleC, uSh0, uSh1, uSh2, uRimbalzo; uniform mat4 uOmbraM; uniform sampler2DShadow uOmbra; uniform float uOmbraP, uT; uniform vec4 uF[8]; uniform sampler3D uRoccia;
float ombra(vec3 p, vec3 n){
  vec3 q = (uOmbraM * vec4(p + n * 0.09, 1.0)).xyz; if (any(lessThan(q, vec3(0.002))) || any(greaterThan(q, vec3(0.998)))) return 1.0; float s = 0.0;
  s += textureLod(uOmbra, q + vec3(-0.35, -1.05, 0.0) * uOmbraP, 0.0) + textureLod(uOmbra, q + vec3(1.05, -0.35, 0.0) * uOmbraP, 0.0) + textureLod(uOmbra, q + vec3(0.35, 1.05, 0.0) * uOmbraP, 0.0) + textureLod(uOmbra, q + vec3(-1.05, 0.35, 0.0) * uOmbraP, 0.0);
  vec2 b = min(q.xy, 1.0 - q.xy); return mix(1.0, s * 0.25, smoothstep(0.0, 0.05, min(b.x, b.y))); }              // verso il bordo della carta delle ombre si sfuma: un'ombra non sparisce mai di colpo
vec3 ambiente(vec3 n){ float s = n.y * 0.5 + 0.5; return mix(uRimbalzo, uSh0 + (uSh2 - uSh0 * 0.5) * n.y * 0.8 + uSh1 * dot(n.xz, uSoleAz) * 1.3, s); }
vec3 fuochi(vec3 p, vec3 n, float avv){ vec3 s = vec3(0.0); if (uF[0].w + uF[1].w <= 0.0) return s; for (int i = 0; i < 8; i++){ vec3 l = uF[i].xyz - p; float d2 = dot(l, l); s += vec3(1.0, 0.4, 0.11) * uF[i].w * max(0.0, dot(n, l) / sqrt(d2) * (1.0 - avv) + avv) / (d2 + 0.8); } return s; }
vec3 illumina(vec3 c, vec3 p, vec3 n, float ao, float omb, float avv){ float l = max(0.0, dot(n, uSole) * (1.0 - avv) + avv); return c * (uSoleC * l * omb + ambiente(n) * ao + fuochi(p, n, avv) * (0.3 + 0.7 * ao)); }
vec3 lontano(vec3 c, vec3 p){ vec3 d = p - uOcchio; float l = length(d); return aria(c, d / l, l); }`;

// ----------------------------------------------------------------------------------------------- le pietre (e legno, paglia, intonaci: li distingue il materiale)
const V_PIETRE = /* glsl */ `precision highp float; in vec3 aP; in vec4 aN, aA, aQ; uniform mat4 projectionMatrix, viewMatrix; uniform float uCresci, uAlto, uT; uniform vec2 uTaglio;
#ifdef PIANTE
uniform vec3 uOcchio; uniform float uFine; in vec4 aI; in vec2 aJ;                                            // dove cresce (e quanto è grande), com'è girata, tinta
#endif
out vec3 vP, vN, vL; out vec4 vA; out float vK; flat out int vM;
void main(){
  vK = 1.0; vM = int(aA.z * 255.0 + 0.5); vec3 q = aQ.xyz / 200.0, p = aP; vA = aA; vN = aN.xyz; vL = aP;
#ifndef PIANTE
  if (uCresci < 1.0){                                              // l'altare si costruisce dal basso: ogni pietra scende al suo posto quando tocca a lei
    bool terra = vM == 2 || vM == 9 || vM == 4, foglio = terra || vM == 11; float t = clamp(q.y / uAlto, 0.0, 1.0) * 0.72 + (foglio ? 0.1 : vM == 6 ? 0.15 + aA.y * 0.02 : aA.y * 0.16), a = clamp((uCresci * 1.12 - t) / 0.12, 0.0, 1.0); a = a * a * (3.0 - 2.0 * a);
    if (terra){ float su = max(0.06, (uCresci * 1.12 - 0.30) / 0.72 * uAlto), k = smoothstep(0.0, 0.5, su - p.y); p.y = min(p.y, su); vN = mix(vec3(0.0, 1.0, 0.0), vN, k); vA.x = mix(0.9, vA.x, k); }      // la terra che riempie il monumento si stende a chiazze (lo fa il colore, sotto), poi sale insieme ai muri, spianata
    else if (foglio) p.y = mix(-0.6, p.y, a); else { p = q + (p - q) * a + vec3(0.0, (1.0 - a) * (1.0 - a) * 2.5 * step(0.001, a), 0.0); if (vM > 2 && vM != 7 && vM != 8) vK = a; }      // paglia, legno e intonaci non sono pietre: avanzano dal basso con un bordo
  }
#endif
  if (q.x > uTaglio.x && (vM < 2 || vM == 7)){ float a = clamp((uTaglio.y - q.y + aA.y * 0.5) / 0.9, 0.0, 1.0); p = q + (p - q) * a + vec3(0.0, (1.0 - a) * 0.8 * step(0.001, a), 0.0); }       // «guarda dentro»: la metà est si smonta dall'alto
#ifdef PIANTE
  if (aN.w > 0.0) p = q + (p - q) * clamp(2.4 * uFine * length(aI.xyz - uOcchio) / (aN.w * 0.84 * aI.w), 1.0, 3.2);       // da lontano le foglie si fanno più grandi e più rade: nessuna è più piccola di un punto dello schermo, se no gli alberi luccicano
  float s = sin(aJ.x), c = cos(aJ.x); mat2 m = mat2(c, -s, s, c); p.xz = m * p.xz; vN.xz = m * vN.xz; p *= aI.w * uCresci; float h = max(0.0, p.y); p.xz += vec2(0.8, 0.5) * (sin(uT * 1.1 + aI.x * 0.31 + p.y * 0.7) * 0.6 + sin(uT * 2.3 + aI.z * 0.4 + p.x * 1.7) * 0.3) * 0.011 * h; p += aI.xyz; vA.y = fract(vA.y * 0.8 + aJ.y * 0.2); vA.w = clamp(vA.w + (aJ.y - 0.5) * 0.25, 0.0, 1.0);
#endif
  vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const F_PIETRE = /* glsl */ `${LUCE}
in vec3 vP, vN, vL; in vec4 vA; in float vK; flat in int vM; layout(location = 0) out vec4 o; uniform float uEta, uTratti, uCresci; uniform sampler2D uTerra, uPrato; uniform vec3 uTerraM, uPratoM; uniform vec2 uTaglio; uniform vec4 uFori;
vec3 calcare(float r, vec4 a, vec4 b, vec4 k, vec3 n, float eta){
  vec3 c = mix(vec3(0.27, 0.215, 0.15), vec3(0.40, 0.355, 0.28), r); c = mix(c, vec3(0.40, 0.27, 0.16), smoothstep(0.55, 0.85, fract(r * 7.3)) * 0.45);          // il calcare della Nurra: crema, grigio, qualche faccia rosata di ferro
  c *= 0.62 + 0.75 * a.a; c = mix(c, c * vec3(0.36, 0.32, 0.28), smoothstep(0.46, 0.24, b.a) * 0.85);                                                         // i vuoti scuri della pietra
  float gr = smoothstep(0.42, 0.62, k.a + 0.16 * n.y + 0.1 * (r - 0.5)); c = mix(c, vec3(0.33, 0.325, 0.30) * (0.65 + 0.7 * b.a), gr * (0.25 + 0.5 * eta));    // licheni grigi e croste scure: più vecchia è la parete, più ce n'è
  c = mix(c, vec3(0.075, 0.072, 0.066), smoothstep(0.60, 0.76, 1.0 - a.a + 0.12 * n.y) * 0.55 * eta);
  c = mix(c, vec3(0.52, 0.30, 0.055), smoothstep(0.60, 0.72, a.a * 0.55 + k.a * 0.5 + 0.12 * n.y - 0.07) * 0.55 * eta * step(0.55, fract(r * 13.7)));             // il giallo aranciato (Caloplaca)
  return c;
}
void main(){
  if (vK < 0.03 || (vP.x > uTaglio.x && vP.y > uTaglio.y && vM > 1 && vM != 7)) discard;
  if (uCresci < 0.3 && (vM == 2 || vM == 9 || vM == 4) && uCresci * 1.12 < 0.03 + 0.26 * clamp((0.6 * texture(uRoccia, vec3(vP.x, 0.5, vP.z) * 0.08).a + 0.4 * texture(uRoccia, vec3(vP.x, 2.5, vP.z) * 0.31).a - 0.2) / 0.62, 0.0, 1.0)) discard;       // la prima terra: una chiazza dopo l'altra, mai tutta insieme
  float r = vA.y, ao = vA.x, dist = length(vP - uOcchio); vec3 n = normalize(vN), sp = vL + r * vec3(3.7, 9.1, 5.3);
  if (vM == 2 || vM == 9 || vM == 11 || vM == 3 || vM == 4) sp = vL;
  vec4 a = texture(uRoccia, sp * 0.40), b = texture(uRoccia, sp * 1.7 + 0.31), k = texture(uRoccia, sp * 0.105 + 0.7); float vic = smoothstep(9.0, 2.0, dist); vec3 g = (a.rgb - 0.5) * 1.9 + (b.rgb - 0.5) * (2.3 - 1.0 * vic), c; float ru = 1.0, avv = 0.0; vec4 f = vec4(0.5);
  if (vic > 0.0){ f = texture(uRoccia, sp * 6.3); g += (f.rgb - 0.5) * 1.7 * vic; }
  if (vM <= 1 || vM == 8){ c = calcare(r, a, b, k, n, vM == 1 ? uEta * 0.75 : uEta); if (vM == 8) c = mix(c, vec3(0.40, 0.375, 0.32) * (0.6 + 0.75 * b.a), 0.45); ao *= 0.55 + 0.75 * a.a; ru = 1.0;
    if (vM == 8 && uFori.w > 0.0){                                 // i sette fori sul bordo della grande tavola e le coppelle
      vec2 q = (vL.xz - uFori.xy); float an = atan(q.y, q.x), R = length(q); float buco = 0.0; for (int i = 0; i < 7; i++){ float t = 0.4 + float(i) * 0.83; buco = max(buco, smoothstep(0.075, 0.045, length(q - vec2(cos(t), sin(t)) * (1.22 + 0.06 * sin(float(i) * 2.4))))); } for (int i = 0; i < 9; i++){ float t = float(i) * 2.4; buco = max(buco, 0.6 * smoothstep(0.06, 0.03, length(q - vec2(cos(t), sin(t)) * 0.32 * sqrt(float(i))))); }
      if (R < 1.9 && n.y > 0.6) { c *= 1.0 - 0.85 * buco; ao *= 1.0 - 0.8 * buco; } } }
  else if (vM == 2){ float me = smoothstep(0.42, 0.58, a.r), vi = smoothstep(75.0, 18.0, dist); vec3 t = mix(texture(uTerra, vL.xz / 2.9).rgb, texture(uTerra, (vL.xz * mat2(0.6, -0.8, 0.8, 0.6)) / 4.3 + 0.61).rgb, me) * uTerraM; c = mix(vec3(0.195, 0.135, 0.080), vec3(0.305, 0.235, 0.155), smoothstep(0.25, 0.75, a.a * 0.5 + k.a * 0.5)) * mix(vec3(1.0), t, vi) * (0.86 + 0.28 * b.a); ru = 0.3; }          // terra battuta e scaglie di calcare
  else if (vM == 3){ float u = smoothstep(0.24, 0.40, a.a * 0.5 + k.a * 0.5 + 0.10 * (b.a - 0.5)); c = mix(calcare(r, a, b, k, n, 0.1) * 0.95, vec3(0.255, 0.062, 0.034) * (0.70 + 0.62 * k.a) * (0.80 + 0.4 * b.a), u); ru = mix(0.9, 0.35, u); }    // intonaco d'ocra rossa, qua e là caduto
  else if (vM == 4){ c = mix(vec3(0.33, 0.215, 0.085), vec3(0.43, 0.315, 0.155), k.a) * (0.72 + 0.5 * a.a) * (0.85 + 0.3 * b.a); c = mix(c, vec3(0.255, 0.085, 0.04), smoothstep(0.56, 0.74, k.a * 0.6 + a.a * 0.4) * 0.5); c = mix(c, vec3(0.24, 0.17, 0.10), smoothstep(0.42, 0.25, a.a) * 0.5); ru = 0.35; }
  else if (vM == 5){ c = mix(vec3(0.20, 0.135, 0.08), vec3(0.34, 0.25, 0.16), r) * (0.6 + 0.8 * texture(uRoccia, vec3(vL.xz * 5.0, vL.y * 0.5) + r).a); ru = 0.5; }
  else if (vM == 6){ vec3 cr = normalize(vec3(n.z, 0.0, -n.x) + 1e-4); float u = dot(vL, cr); vec4 s = texture(uRoccia, cr * u * 3.2 + (vL - cr * u) * 0.32 + r), s2 = texture(uRoccia, cr * u * 9.0 + (vL - cr * u) * 0.9); c = mix(vec3(0.25, 0.18, 0.095), vec3(0.47, 0.365, 0.20), clamp(r * 0.7 + (s.a - 0.4), 0.0, 1.0)) * (0.62 + 0.45 * s.a + 0.35 * s2.a); c = mix(c, vec3(0.30, 0.285, 0.25) * (0.5 + s.a), 0.35 * smoothstep(0.35, 0.65, k.a)); g = (cr * (s.r - 0.5) + cr * (s2.r - 0.5)) * 1.4; ru = 0.8; avv = 0.06; }
  else if (vM == 7){ c = mix(vec3(0.30, 0.15, 0.115), vec3(0.42, 0.26, 0.20), a.a) * (0.75 + 0.5 * b.a); ru = 0.9; }
  else if (vM == 9){ float me = smoothstep(0.42, 0.58, a.r), vi = smoothstep(75.0, 18.0, dist), e = smoothstep(0.36, 0.60, k.a * 0.5 + a.a * 0.35 + 0.15 * b.a + 0.25 * (n.y - 0.85)); vec3 h = mix(texture(uPrato, vL.xz / 2.3).rgb, texture(uPrato, (vL.xz * mat2(0.8, 0.6, -0.6, 0.8)) / 3.1 + 0.37).rgb, me) * uPratoM, t = texture(uTerra, vL.xz / 2.9).rgb * uTerraM; c = mix(mix(vec3(0.17, 0.115, 0.066), vec3(0.26, 0.195, 0.125), a.a) * mix(vec3(1.0), t, vi), mix(vec3(0.075, 0.110, 0.018), vec3(0.155, 0.155, 0.036), b.a * 0.4 + a.a * 0.6) * mix(vec3(1.0), h, vi), e); ru = 0.5; avv = 0.1 * e; }
  else if (vM == 10){                                              // il cuore dell'altare: cassoni di muretti riempiti a strati di terra, pietre e calcare sbriciolato
    vec2 q = vec2(abs(n.x) > 0.5 ? vL.z : vL.x, vL.y); float st = q.y * 1.9 + 0.5 * (k.a - 0.5) * 3.0 + a.a, id = floor(st), h = fract(sin(id * 91.7) * 437.5); c = h < 0.35 ? vec3(0.27, 0.18, 0.105) : h < 0.7 ? vec3(0.44, 0.355, 0.24) : vec3(0.60, 0.54, 0.44); c *= 0.72 + 0.55 * b.a; float mu = smoothstep(0.32, 0.22, abs(fract(q.x / 3.1 + 0.2) - 0.5) * 3.1); c = mix(c, calcare(fract(id * 0.37), a, b, k, n, 0.0), mu * 0.85); ru = 0.85; ao *= 0.85; }
  else if (vM == 12){ float lo = smoothstep(45.0, 150.0, dist), e = mix(vA.w, clamp(vA.w, 0.35, 0.6), lo); r = mix(r, 0.26, lo * 0.85); ao = mix(ao, max(ao, 0.5), lo); c = mix(mix(vec3(0.022, 0.040, 0.012), vec3(0.055, 0.082, 0.022), r), mix(vec3(0.062, 0.076, 0.036), vec3(0.150, 0.165, 0.082), r), smoothstep(0.35, 0.75, e)); c = mix(c, vec3(0.085, 0.105, 0.020) * (0.6 + 0.9 * r), smoothstep(0.25, 0.42, e) * smoothstep(0.62, 0.45, e)); c = mix(c, vec3(0.20, 0.075, 0.03), step(0.94, r) * 0.6 * smoothstep(0.62, 0.45, e)); g = vec3(0.0); avv = 0.22; }
  else if (vM == 13){ c = mix(vec3(0.115, 0.092, 0.070), vec3(0.23, 0.20, 0.165), a.a) * (0.6 + 0.8 * b.a); ru = 0.8; }
  else { c = mix(vec3(0.285, 0.205, 0.125), vec3(0.385, 0.30, 0.20), k.a) * (0.70 + 0.55 * a.a); c = mix(c, vec3(0.30, 0.215, 0.13), smoothstep(0.32, 0.22, b.a) * 0.5); ru = 0.6; }
  n = normalize(n - (g - n * dot(g, n)) * ru * (0.35 + 0.65 * smoothstep(120.0, 12.0, dist)));
  float om = ombra(vP, normalize(vN)); vec3 l = illumina(c, vP, n, ao, om, avv); if (vM == 12) l += c * vec3(1.5, 1.7, 0.5) * uSoleC * om * ao * pow(max(0.0, dot(normalize(vP - uOcchio), uSole)), 5.0);       // le foglie in controluce
  o = vec4(lontano(l, vP), 1.0);
}`;
const F_BUIO = /* glsl */ `precision highp float; precision highp int; in vec3 vP; in float vK; flat in int vM; uniform vec2 uTaglio; uniform float uCresci; layout(location = 0) out vec4 o; void main(){ if (vK < 0.03 || uCresci < 0.26 && (vM == 2 || vM == 9 || vM == 4) || vP.x > uTaglio.x && vP.y > uTaglio.y && vM > 1 && vM != 7) discard; o = vec4(1.0); }`;

// ----------------------------------------------------------------------------------------------- il suolo
const SUOLO = /* glsl */ `uniform sampler2D uMappa, uMappa2, uPrato, uTerra; uniform float uCampi, uSecco, uMisto; uniform vec3 uPratoM, uTerraM;
vec4 mappa(vec2 p){ vec4 a = texture(uMappa, p / 220.0 + 0.5); return uMisto > 0.0 ? mix(a, texture(uMappa2, p / 220.0 + 0.5), uMisto) : a; }                  // R fuori dal monumento, G quanto cielo vede il suolo, B terra calpestata
// il colore largo di ogni punto: prati verdi e gialli, macchia lontana, campi di oggi; te = quanta terra nuda
float macchia = 0.0; vec3 largo(vec2 p, out float te){
  vec4 k = LEGGI(uRoccia, vec3(p.x, 3.0, p.y) * 0.021), a = LEGGI(uRoccia, vec3(p.x, 9.0, p.y) * 0.13), w = LEGGI(uRoccia, vec3(p.x, 1.0, p.y) * 0.0037); vec4 m = max(abs(p.x), abs(p.y)) < 109.0 ? mappa(p) : vec4(1.0, 1.0, 0.0, 0.0);
  te = m.b + 0.5 * (a.a - 0.5) * step(0.02, m.b) + smoothstep(0.66, 0.84, a.a * 0.5 + k.a * 0.5) * 0.75;
  vec3 v = mix(vec3(0.066, 0.105, 0.016), vec3(0.130, 0.155, 0.028), smoothstep(0.3, 0.7, k.a * 0.6 + a.a * 0.4)); v = mix(v, vec3(0.235, 0.195, 0.066), clamp(smoothstep(0.50, 0.76, w.a * 0.45 + k.a * 0.4 + a.a * 0.15) * 0.75 + uSecco, 0.0, 1.0));
  float mac = smoothstep(0.50, 0.62, w.a * 0.55 + k.a * 0.45) * smoothstep(90.0, 230.0, length(p)); macchia = mac; v = mix(v, vec3(0.030, 0.045, 0.014) * (0.6 + 0.9 * a.a), mac * (1.0 - uCampi * 0.55));
  if (uCampi > 0.0){                                               // oggi: i campi della Nurra, uno diverso dall'altro
    vec2 q = p * mat2(0.94, 0.34, -0.34, 0.94) / vec2(170.0, 118.0) + 0.12 * (w.rg - 0.5), i = floor(q), f = fract(q); float h = fract(sin(dot(i, vec2(12.99, 78.2))) * 43758.5), s = smoothstep(0.03, 0.0, min(min(f.x, 1.0 - f.x) * 1.4, min(f.y, 1.0 - f.y))); vec3 cc = h < 0.35 ? vec3(0.085, 0.13, 0.02) : h < 0.6 ? vec3(0.14, 0.165, 0.035) : h < 0.82 ? vec3(0.27, 0.215, 0.08) : vec3(0.155, 0.105, 0.06); cc *= 0.8 + 0.4 * a.a; cc = mix(cc, vec3(0.030, 0.050, 0.014), s); v = mix(v, cc, uCampi * smoothstep(70.0, 130.0, length(p - vec2(0.0, -10.0)))); }
  te = clamp(te, 0.0, 1.0) * m.r + (1.0 - m.r); return v; }`;
const V_SUOLO = /* glsl */ `precision highp float; in vec3 aP; in vec3 aN; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP, vN; void main(){ vP = aP; vN = aN; gl_Position = projectionMatrix * viewMatrix * vec4(aP, 1.0); }`;
const F_SUOLO = /* glsl */ `${LUCE}
#define LEGGI(t, c) texture(t, c)
${SUOLO}
in vec3 vP, vN; layout(location = 0) out vec4 o;
void main(){
  float dist = length(vP - uOcchio), te; vec2 p = vP.xz; vec3 n = normalize(vN), v = largo(p, te); vec4 a = texture(uRoccia, vec3(p.x, 9.0, p.y) * 0.13), b = texture(uRoccia, vec3(p.x, 5.0, p.y) * 0.55); float vic = smoothstep(75.0, 18.0, dist), me = smoothstep(0.42, 0.58, a.r);
  vec3 e1 = texture(uPrato, p / 2.3).rgb, e2 = texture(uPrato, (p * mat2(0.8, 0.6, -0.6, 0.8)) / 3.1 + 0.37).rgb, t1 = texture(uTerra, p / 2.9).rgb, t2 = texture(uTerra, (p * mat2(0.6, -0.8, 0.8, 0.6)) / 4.3 + 0.61).rgb;
  vec3 e = mix(e1, e2, me) * uPratoM, t = mix(t1, t2, me) * uTerraM; float he = dot(e, vec3(0.3333)), ht = dot(t, vec3(0.3333)); e = mix(vec3(1.0), e, vic); t = mix(vec3(1.0), t, vic);
  float q = smoothstep(0.40, 0.60, te + 0.24 * (ht - 1.0) * vic - 0.16 * (he - 1.0) * vic + 0.14 * (b.a - 0.5)); vec3 c = mix(v * e, mix(vec3(0.185, 0.125, 0.072), vec3(0.285, 0.215, 0.135), a.a) * t, q); c *= 0.86 + 0.28 * b.a;
  float ao = max(abs(p.x), abs(p.y)) < 109.0 ? mappa(p).g : 1.0; n = normalize(n - vec3(1.0, 0.0, 1.0) * ((a.rgb - 0.5) * 0.7 + (b.rgb - 0.5) * 0.55 * vic));
  if (macchia > 0.01){ vec4 h = texture(uRoccia, vec3(p.x, 7.0, p.y) * 0.047), g = texture(uRoccia, vec3(p.x, 2.0, p.y) * 0.019); float ch = smoothstep(0.30, 0.62, h.a * 0.7 + g.a * 0.3), q = macchia * (1.0 - uCampi * 0.55); c = mix(c, c * mix(0.35, 1.7, ch), q); ao *= mix(1.0, 0.45 + 0.55 * ch, q); n = normalize(n - vec3(1.0, 0.0, 1.0) * ((h.rgb - 0.5) * 2.6 + (g.rgb - 0.5) * 1.2) * q); }       // da lontano la macchia è un mare di chiome: illuminate da una parte, buie fra l'una e l'altra
  o = vec4(lontano(illumina(c, vP, n, ao, ombra(vP, vec3(0.0, 1.0, 0.0)), 0.10 * (1.0 - q)), vP), 1.0); }`;

// i ciuffi d'erba seguono chi guarda: sono sempre gli stessi, disposti a scacchiera infinita, e si abbassano con dolcezza lontano (niente cose che appaiono di colpo)
const V_ERBA = /* glsl */ `${LUCE}
#define LEGGI(t, c) textureLod(t, c, 0.0)
${SUOLO}
in vec3 aFilo; in vec4 aCiuffo; uniform mat4 projectionMatrix, viewMatrix; uniform float uLato, uAltE; out vec3 vC;
void main(){
  vec2 x = mod(aCiuffo.xy * uLato - uOcchio.xz, uLato) - uLato * 0.5 + uOcchio.xz; vec3 p = vec3(x.x, -0.01, x.y); float d = length(p - uOcchio), te; vec3 c = largo(x, te); vec4 m = max(abs(x.x), abs(x.y)) < 109.0 ? mappa(x) : vec4(1.0);
  float f = smoothstep(uLato * 0.5, uLato * 0.32, length(x - uOcchio.xz)) * smoothstep(0.62, 0.30, te) * smoothstep(26.0, 14.0, uOcchio.y), al = uAltE * (0.55 + 1.3 * aCiuffo.z * aCiuffo.z * aCiuffo.z) * f, an = aCiuffo.w * 6.2832 + aFilo.x * 2.4;
  if (f < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float ve = sin(uT * 1.6 + x.x * 0.35 + x.y * 0.22) * 0.5 + sin(uT * 2.7 + x.x * 0.9) * 0.25; vec2 dir = vec2(cos(an), sin(an)); float s = aFilo.y, la = (0.0045 + 0.0011 * d) * (1.0 - s * s) * aFilo.z; vec2 fuori = dir * (0.025 + 0.7 * al * s * s) + vec2(-dir.y, dir.x) * la + vec2(0.10, 0.06) * ve * s * s * al * 2.0;
  p.xz += fuori; p.y += al * s * (1.0 - 0.22 * s); float se = step(0.72, fract(aCiuffo.z * 17.0 + aFilo.x * 0.37)); c = mix(c, vec3(0.26, 0.205, 0.075), se * 0.6) * mix(0.5, 1.45, s) * (0.8 + 0.4 * aCiuffo.z); vec3 n = normalize(vec3(dir.x * 0.5, 1.0, dir.y * 0.5)); float om = ombra(p, vec3(0.0, 1.0, 0.0)), tr = pow(max(0.0, dot(normalize(p - uOcchio), uSole)), 3.0) * 0.9 * s;
  vC = lontano(illumina(c, p, n, m.g * (0.5 + 0.5 * s), om, 0.25 + tr * 0.3) + c * uSoleC * tr * om, p); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const F_ERBA = /* glsl */ `precision highp float; in vec3 vC; layout(location = 0) out vec4 o; void main(){ o = vec4(vC, 1.0); }`;
const V_FIORI = /* glsl */ `${LUCE}
#define LEGGI(t, c) textureLod(t, c, 0.0)
${SUOLO}
in vec2 aCorner; in vec4 aCiuffo; uniform mat4 projectionMatrix, viewMatrix; uniform float uLato; out vec2 vU; out vec3 vL2; out float vTipo;
void main(){
  vec2 x = mod(aCiuffo.xy * uLato - uOcchio.xz, uLato) - uLato * 0.5 + uOcchio.xz; vec3 p = vec3(x.x, 0.0, x.y); float d = length(p - uOcchio), te; vec3 c = largo(x, te); vec4 k = textureLod(uRoccia, vec3(x.x, 4.0, x.y) * 0.05, 0.0);
  float f = smoothstep(uLato * 0.5, uLato * 0.36, length(x - uOcchio.xz)) * smoothstep(0.55, 0.25, te) * smoothstep(0.42, 0.56, k.a + 0.12 * (aCiuffo.z - 0.5)) * smoothstep(26.0, 14.0, uOcchio.y); vTipo = aCiuffo.w; vU = aCorner; float ta = (aCiuffo.w > 0.93 ? 0.035 : 0.021) * f * (1.0 + 0.012 * d), ve = sin(uT * 1.6 + x.x * 0.35 + x.y * 0.22) * 0.02;
  p.y = 0.10 + 0.12 * aCiuffo.z; p.x += ve; vec3 v = normalize(uOcchio - p), n = normalize(vec3(0.25 * sin(aCiuffo.z * 40.0), 1.0, 0.25 * cos(aCiuffo.z * 40.0)) + v * 0.55), u = normalize(cross(n, vec3(0.3, 0.1, 1.0))), w = cross(n, u); p += (u * aCorner.x + w * aCorner.y) * ta;
  vL2 = uSoleC * max(0.15, dot(n, uSole)) * ombra(p, vec3(0.0, 1.0, 0.0)) + ambiente(n) + fuochi(p, n, 0.2); gl_Position = f < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const F_FIORI = /* glsl */ `precision highp float; in vec2 vU; in vec3 vL2; in float vTipo; layout(location = 0) out vec4 o;
void main(){ float r = length(vU), a = atan(vU.y, vU.x); bool pap = vTipo > 0.93, gia = vTipo > 0.70 && !pap; float b = pap ? 0.95 : 0.78 + 0.2 * abs(sin(a * 5.5)); if (r > b) discard; vec3 c = pap ? mix(vec3(0.62, 0.025, 0.012), vec3(0.05, 0.01, 0.01), smoothstep(0.35, 0.2, r)) : gia ? vec3(0.78, 0.55, 0.03) : r < 0.32 ? vec3(0.85, 0.55, 0.04) : vec3(0.62, 0.60, 0.56); o = vec4(c * vL2, 1.0); }`;

// ----------------------------------------------------------------------------------------------- il cielo, con l'orizzonte vero e le nuvole
const V_CIELO = /* glsl */ `precision highp float; in vec2 aCorner; uniform mat3 uR; uniform vec2 uP, uCentro; out vec3 vDir; void main(){ vDir = uR * vec3((aCorner - uCentro) / uP, -1.0); gl_Position = vec4(aCorner, 0.0, 1.0); }`;
const F_CIELO = /* glsl */ `precision highp float; precision highp int; precision highp sampler3D;
${ARIA}
in vec3 vDir; layout(location = 0) out vec4 o; uniform sampler3D uRoccia, uNubi; uniform sampler2D uOriz; uniform vec3 uSoleC, uSh0, uSh1, uSh2, uRimbalzo; uniform float uTn, uNuvole, uBuio, uCampi, uVia; uniform vec3 uOcchio; uniform mat3 uGal;
#define TAU 6.2831853
float nube(vec2 p){ vec4 a = texture(uNubi, vec3(p * 0.11, 0.2 + uTn * 0.0008)), b = texture(uNubi, vec3(p * 0.37 + 0.3, 0.6)), c = texture(uNubi, vec3(p * 1.3, 0.1)); return a.r * 0.62 + b.r * 0.27 + c.r * 0.11; }
vec3 lattea(vec3 d){                                               // la Via Lattea, nelle sue coordinate: il rigonfiamento, le nubi di stelle, la grande fenditura scura
  vec3 g = uGal * d; float l = atan(g.y, g.x), b = asin(clamp(g.z, -1.0, 1.0)); vec4 a = texture(uNubi, g * 0.9 + 0.2), c = texture(uNubi, g * 2.7 + 0.5), e = texture(uNubi, g * 7.0); float cl = 0.5 + 0.5 * cos(l), la = 0.10 + 0.10 * cl * cl, st = exp(-pow(abs(b) / la, 1.35)) * (0.22 + 0.9 * pow(cl, 3.0)) + 1.0 * exp(-(b * b / 0.030 + l * l / 0.10));
  float po = exp(-pow((b - 0.018 * sin(l * 3.0) - 0.05 * (a.g - 0.5)) / (0.030 + 0.045 * cl * a.r), 2.0)) * smoothstep(0.25, 0.65, c.g * 0.6 + a.r * 0.5) * (0.35 + 0.75 * cl); st *= (0.55 + 0.9 * c.r) * (0.75 + 0.5 * e.r); return (mix(vec3(0.62, 0.72, 1.0), vec3(1.0, 0.80, 0.56), smoothstep(0.35, 1.0, cl) * exp(-abs(b) * 3.0)) * st * (1.0 - 0.88 * clamp(po, 0.0, 1.0))); }
void main(){
  vec3 d = normalize(vDir), c = cielo(d, 6.0); float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578, az = atan(-d.z, d.x);     // az: angolo in pianta; l'azimut vero è 193 − 90 − az
  if (uBuio > 0.001){ float ext = exp(-0.22 / max(0.03, d.y + 0.02)); c += lattea(d) * uVia * uBuio * ext; }
  float sd = dot(d, uSole), disco = smoothstep(cos(0.0056), cos(0.0044), sd); c += uSoleC * 60.0 * disco * smoothstep(-0.02, 0.02, d.y);
  if (d.y > 0.004 && uNuvole > 0.02){                               // nuvole basse e sparse, illuminate dal Sole di quell'ora
    vec2 p = d.xz / (d.y + 0.07) * 2.6 + vec2(uTn * 0.004, uTn * 0.0015); float n = nube(p), k = smoothstep(0.70 - 0.22 * uNuvole, 0.90 - 0.16 * uNuvole, n); float m = nube(p + uSoleAz * 0.35), lu = clamp(0.62 + (n - m) * 3.2, 0.1, 1.25), q = k * smoothstep(0.004, 0.10, d.y) * 0.92 * smoothstep(0.02, 0.2, uNuvole);
    vec3 s = uSoleC * (0.55 * lu + 1.1 * pow(max(0.0, sd), 24.0) * (1.0 - k)) * 1.25 + (uSh0 * 1.15 + uRimbalzo * 0.3) + uNotte * 2.0; s = mix(cielo(normalize(vec3(d.x, max(d.y, 0.02), d.z)), 1.6), s, smoothstep(0.02, 0.28, d.y) * 0.75 + 0.2); c = mix(c, s, q); }
  if (el < 1.95){                                                  // il profilo vero delle colline attorno all'altare
    float A = fract((103.0 - az * 57.29578) / 360.0), v = clamp((1.9 - el) / 2.4, 0.0, 1.0) * 0.98958 + 0.005208; float fe = fwidth(el), cop = 0.0; for (int i = 0; i < 5; i++) cop += 0.2 * textureLod(uOriz, vec2(A, clamp((1.9 - el - (float(i) - 2.0) * 0.26 * fe) / 2.4, 0.0, 1.0) * 0.49479 + 0.502604), 0.0).r;       // quanta collina c'è nel punto dello schermo: così il profilo non è a gradini
    v = clamp((1.9 - el + 0.4 * fe) / 2.4, 0.0, 1.0) * 0.98958 + 0.005208; vec3 a = textureLod(uOriz, vec2(A, v * 0.5), 0.0).rgb, b = textureLod(uOriz, vec2(A, v * 0.5 + 0.5), 0.0).rgb;
    if (cop > 0.003){ float D = 1500.0 * exp(a.r * 4.98840); vec2 en = (a.gb - 0.50196); vec3 n = normalize(vec3(-(en.x * 0.97437 - en.y * 0.22495) * 1.6, 1.0, (en.x * 0.22495 + en.y * 0.97437) * 1.6)); vec3 P = vec3(d.x, 0.0, d.z) * D; vec4 k = texture(uRoccia, P * 0.0009 + 0.3), h = texture(uRoccia, P * 0.0052);
      vec3 t = mix(vec3(0.055, 0.075, 0.03), vec3(0.17, 0.17, 0.065), smoothstep(0.42, 0.6, k.a * 0.6 + h.a * 0.4)); t = mix(t, vec3(0.09, 0.085, 0.055), b.b * 0.8); vec3 lz = t * (uSoleC * max(0.0, dot(n, uSole)) + mix(uRimbalzo, uSh0 * 1.2, 0.5 + 0.5 * n.y));
      vec3 r = reflect(d, normalize(vec3(0.0, 1.0, 0.0) + (h.rgb - 0.5) * 0.12)); r.y = abs(r.y) + 0.03; vec3 mare = cielo(normalize(r), 1.5) * 0.55 + vec3(0.027, 0.081, 0.122) * (dot(uSoleC, vec3(0.25, 0.6, 0.15)) * max(0.0, uSole.y) * 0.5 + dot(uSh0, vec3(0.25, 0.6, 0.15))); lz = mix(lz, mare, smoothstep(0.35, 0.65, b.g));       // il mare: il cielo che ci si specchia, più il colore dell'acqua, che segue la luce che c'è (seguiva l'esposizione: dal tramonto in poi si accendeva di azzurro, e di notte era una striscia al neon)
      if (el < 0.0){ float F = min(9000.0, (uOcchio.y + 24.0) / max(0.0004, -d.y)), gi = smoothstep(-0.08, -0.32, el); vec2 Q = uOcchio.xz + d.xz * F; vec4 q = texture(uRoccia, vec3(Q.x, 1.0, Q.y) * 0.0037), r = texture(uRoccia, vec3(Q.x, 3.0, Q.y) * 0.0011); vec3 pi = mix(vec3(0.075, 0.095, 0.022), vec3(0.17, 0.155, 0.05), smoothstep(0.35, 0.7, q.a * 0.5 + r.a * 0.5)) * (uSoleC * max(0.0, uSole.y) + uSh0 * 1.2); lz = mix(lz, pi, gi); D = mix(D, F, gi); }       // visto dall'alto, sotto il profilo: la piana che continua
      c = mix(c, aria(lz, d, D * 0.9), cop); } }
  o = vec4(c, 1.0);
}`;
const DIETRO = /* glsl */ `uniform sampler2D uOriz; float libero(vec3 d){ float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578; if (el > 1.95) return 1.0; float A = fract((103.0 - atan(-d.z, d.x) * 57.29578) / 360.0), v = clamp((1.9 - el) / 2.4, 0.0, 1.0) * 0.98958 + 0.005208; return (1.0 - smoothstep(0.1, 0.9, textureLod(uOriz, vec2(A, v * 0.5 + 0.5), 0.0).r)) * smoothstep(-0.004, 0.004, d.y); }`;       // le colline coprono anche le stelle
const V_STELLE = /* glsl */ `precision highp float; in vec3 aP, aV; in vec4 aC; uniform mat4 projectionMatrix; uniform mat3 uInv, uCiel; uniform float uPix, uBuio, uAnni; out vec3 vC; out float vR; ${DIETRO}
void main(){ vec3 d = uCiel * normalize(aP + aV * uAnni); float ext = exp(-0.20 / max(0.035, d.y + 0.015)) / exp(-0.20); vec3 v = uInv * d; gl_Position = projectionMatrix * vec4(v * 100.0, 1.0); float f = aC.w * ext * libero(d), l = 1.9 * pow(f, 0.60) * uBuio, s = clamp(1.55 + 2.1 * pow(f, 0.33), 1.6, 5.0) * uPix; vR = s; gl_PointSize = s; vC = mix(aC.rgb, vec3(1.0, 0.75, 0.5), clamp(0.4 - d.y * 2.0, 0.0, 0.4)) * l * 3.4 * uPix * uPix / (s * s) * 2.6; if (l < 0.004 || v.z > 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
// le scie: come in una fotografia a lunga posa, ogni stella lascia dietro di sé l'arco che ha percorso attorno al polo
const V_SCIE = /* glsl */ `precision highp float; in float aK; in vec3 aP, aV; in vec4 aC; uniform mat4 projectionMatrix; uniform mat3 uInv, uCiel; uniform vec3 uPolo; uniform float uScia, uBuio, uAnni; out vec3 vC; ${DIETRO}
void main(){ vec3 d = uCiel * normalize(aP + aV * uAnni); float a = aK * uScia, c = cos(a), s = sin(a); d = d * c + cross(uPolo, d) * s + uPolo * dot(uPolo, d) * (1.0 - c); float ext = exp(-0.20 / max(0.035, d.y + 0.015)) / exp(-0.20), f = aC.w * ext * libero(d); vec3 v = uInv * d; gl_Position = projectionMatrix * vec4(v * 100.0, 1.0); if (v.z > -0.02) gl_Position = vec4(v.xy * 100.0, 2.0, 1.0); vC = aC.rgb * 0.62 * pow(f, 0.42) * uBuio * sqrt(max(0.0, 1.0 - aK)) * smoothstep(0.0, 0.05, uScia); }`;
const F_SCIE = /* glsl */ `precision highp float; in vec3 vC; layout(location = 0) out vec4 o; void main(){ o = vec4(vC, 1.0); }`;
const F_STELLE = /* glsl */ `precision highp float; in vec3 vC; in float vR; layout(location = 0) out vec4 o; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float g = exp(-r * r * 4.2) * smoothstep(1.0, 0.7, r); o = vec4(vC * g, 1.0); }`;

// ----------------------------------------------------------------------------------------------- fiamme, scintille e fumo
const V_FUOCO = /* glsl */ `precision highp float; in vec2 aCorner; in vec4 aF; in vec4 aG; uniform mat4 projectionMatrix, viewMatrix; uniform float uT, uFiamma, uVola; out vec2 vU; out vec4 vG; out float vF;
void main(){ vU = aCorner; vG = aG; vec4 p = viewMatrix * vec4(aF.xyz, 1.0); vF = uFiamma * smoothstep(2.0 + 5.0 * uVola, 6.0 + 16.0 * uVola, length(p.xyz) + (aF.w > 1.0 ? 1.5 : 0.0));              // una torcia sfiorata in volo si spegne avvicinandosi: non entra di colpo nell'immagine
  vec2 q = aCorner * vec2(aF.w * 0.62, aF.w);
  if (aG.x > 1.5){ float t = fract(uT * (0.05 + 0.03 * aG.y) + aG.z); p = viewMatrix * vec4(aF.xyz + vec3(1.6 * t * t * 3.0 + 0.4 * sin(t * 9.0 + aG.z * 20.0), 0.6 + t * 9.0, -0.6 * t), 1.0); q = aCorner * aF.w * (0.5 + 2.4 * t); vG.w = t; }
  else if (aG.x > 0.5){ float t = fract(uT * (0.25 + 0.2 * aG.y) + aG.z); p = viewMatrix * vec4(aF.xyz + vec3(sin(t * 7.0 + aG.z * 40.0) * 0.5 * t + 1.2 * t * t, 0.3 + t * (2.0 + 2.6 * aG.y), cos(t * 5.0 + aG.w * 40.0) * 0.5 * t), 1.0); q = aCorner * max(0.016, -p.z * 0.0011); vG.w = t; }
  else q.y += aF.w * 0.72; p.xy += q; gl_Position = projectionMatrix * p; }`;
const F_FUOCO = /* glsl */ `precision highp float; precision highp sampler3D; in vec2 vU; in vec4 vG; in float vF; layout(location = 0) out vec4 o; uniform float uT; uniform sampler3D uNubi; uniform vec3 uSh0;
void main(){
  if (vG.x > 1.5){ float r = length(vU), n = texture(uNubi, vec3(vU * 0.22 + vG.z, uT * 0.03 + vG.y)).r, t = vG.w, a = smoothstep(1.0, 0.1, r + 0.45 * (0.6 - n)) * smoothstep(0.0, 0.12, t) * (1.0 - t) * 0.15 * vF; vec3 c = uSh0 * 0.9 + vec3(1.0, 0.36, 0.1) * 0.35 * exp(-t * 7.0) * vF; o = vec4(c * a, a); return; }
  if (vG.x > 0.5){ float r = length(vU), t = vG.w; o = vec4(vec3(1.0, 0.42, 0.1) * 5.0 * smoothstep(1.0, 0.0, r) * (1.0 - t) * smoothstep(0.0, 0.05, t) * vF, 0.0); return; }
  float y = vU.y * 0.5 + 0.5, s = vG.y * 17.0; vec3 q = vec3(vU.x * 0.30 + s, y * 0.34 - uT * (0.55 + 0.2 * vG.z), s + uT * 0.12); float n = texture(uNubi, q).r, m = texture(uNubi, q * 2.3 + 0.4).r, x = vU.x + (n - 0.62) * 1.5 * y + (m - 0.62) * 0.6 * y; float w = max(0.02, mix(0.62, 0.05, pow(y, 0.8)) * smoothstep(-0.02, 0.14, y)), f = smoothstep(w, w * 0.25, abs(x)) * smoothstep(1.0, 0.55, y + (0.62 - m) * 0.7) * smoothstep(0.0, 0.09, y);
  vec3 c = mix(vec3(1.0, 0.16, 0.015), vec3(1.0, 0.62, 0.17), smoothstep(0.15, 0.85, f * (1.15 - y))) ; o = vec4(c * f * (1.2 + 5.5 * f * (1.0 - y)) * vF * (0.9 + 0.1 * vG.w), f * 0.25 * vF); }`;

// il prato e la terra da vicino: disegnati a tratti, filo per filo e scaglia per scaglia, su due quadrati che si ripetono senza bordi
let PRATI = null;
export function* prati(N = 1024) {
  if (PRATI) return PRATI; const rnd = mulberry32(41), fai = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, k = N / 1024;
  const giri = (x, y, r, f) => { for (const i of [-N, 0, N]) for (const j of [-N, 0, N]) if (x + i > -r && x + i < N + r && y + j > -r && y + j < N + r) f(x + i, y + j); }, col = (a, b, t, l = 1) => `rgb(${a.map((v, i) => Math.round(clamp(lerp(v, b[i], t) * l, 0, 255))).join()})`;
  const A = fai(), g = A.getContext('2d'); g.fillStyle = '#2a2f12'; g.fillRect(0, 0, N, N); g.lineCap = 'round'; for (let i = 0; i < 700; i++) { const r = (10 + 40 * rnd()) * k; g.fillStyle = `rgba(${rnd() < 0.5 ? '20,22,8' : '66,58,30'},0.25)`; giri(rnd() * N, rnd() * N, r, (x, y) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }); }
  const T = 13000; for (let i = 0; i < T; i++) { const t = i / T, x = rnd() * N, y = rnd() * N, a = rnd() * TAU, l = (14 + 40 * rnd()) * k, c = (rnd() - 0.5) * 0.9, z = rnd(); g.strokeStyle = z < 0.16 ? col([96, 84, 44], [214, 192, 118], t * (0.5 + 0.5 * rnd())) : col([44, 56, 16], [150, 172, 66], t * (0.35 + 0.65 * rnd())); g.lineWidth = (1 + 1.8 * rnd()) * k; giri(x, y, l * 1.3, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * l * 0.5, Y + Math.sin(a) * l * 0.5, X + Math.cos(a + c) * l, Y + Math.sin(a + c) * l); g.stroke(); }); if (i % 1500 === 1499) yield; }
  for (let i = 0; i < 520; i++) { const x = rnd() * N, y = rnd() * N, q = (3 + 4 * rnd()) * k, a = rnd() * TAU, c = col([70, 100, 30], [138, 166, 74], rnd()); giri(x, y, 14 * k, (X, Y) => { for (let j = 0; j < 3; j++) { const b = a + j * 2.09; g.fillStyle = 'rgba(18,24,6,.5)'; g.beginPath(); g.arc(X + Math.cos(b) * q + k, Y + Math.sin(b) * q + 1.5 * k, q * 0.85, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(X + Math.cos(b) * q, Y + Math.sin(b) * q, q * 0.8, 0, TAU); g.fill(); } }); } yield;      // trifogli
  const B = fai(), h = B.getContext('2d'); h.fillStyle = '#6d5238'; h.fillRect(0, 0, N, N); for (let i = 0; i < 5200; i++) { const r = (2 + 26 * rnd() ** 4) * k; h.fillStyle = `rgba(${rnd() < 0.5 ? '58,40,26' : '148,118,84'},${0.12 + 0.25 * rnd()})`; giri(rnd() * N, rnd() * N, r, (x, y) => { h.beginPath(); h.ellipse(x, y, r, r * (0.5 + 0.5 * rnd()), rnd() * 3, 0, TAU); h.fill(); }); if (i % 1300 === 1299) yield; }
  const S = 2300; for (let i = 0; i < S; i++) { const r = (1.6 + 17 * rnd() ** 5) * k * (0.6 + 0.6 * i / S), x = rnd() * N, y = rnd() * N, m = 5 + (rnd() * 3 | 0), a0 = rnd() * TAU, R = Array.from({ length: m }, () => 0.65 + 0.5 * rnd()), t = rnd(), sc = 0.72 + 0.4 * rnd(); giri(x, y, r * 2, (X, Y) => { const p = (dx, dy, q) => { h.beginPath(); for (let j = 0; j < m; j++) { const a = a0 + j / m * TAU, u = X + dx + Math.cos(a) * r * R[j] * q, w = Y + dy + Math.sin(a) * r * R[j] * sc * q; if (j) h.lineTo(u, w); else h.moveTo(u, w); } h.closePath(); h.fill(); }; h.fillStyle = 'rgba(26,17,10,.5)'; p(0.8 * k, 1.2 * k, 1.18); h.fillStyle = col([104, 84, 62], [176, 156, 124], t); p(0, 0, 1); h.fillStyle = `rgba(255,246,226,${0.10 + 0.14 * t})`; p(-r * 0.12, -r * 0.14, 0.62); }); if (i % 800 === 799) yield; }
  const esce = (c, m) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return { t, m }; };
  return (PRATI = { prato: esce(A, [16.3, 12.69, 50]), terra: esce(B, [6.63, 11.75, 25.7]) });      // m = uno diviso il colore medio del disegno (che è sempre lo stesso: rileggerlo dalla tela costerebbe uno scatto)
}

// la pietra: un volume che si ripete, con la quota e la sua pendenza già pronte (così il rilievo costa una lettura sola)
let ROCCIA = null;
export function* roccia(N = 64) {
  if (ROCCIA) return ROCCIA; const rnd = mulberry32(17), H = new Float32Array(N * N * N), G = Float32Array.from({ length: 32768 }, rnd), C = 9, P = Array.from({ length: C * C * C }, () => [rnd(), rnd(), rnd(), 0.18 + 0.42 * rnd()]);
  const O = [4, 9, 19, 32].map((p) => { const a = new Float32Array(N), b = new Int32Array(N), c = new Int32Array(N); for (let i = 0; i < N; i++) { const x = i / N * p, f = x - Math.floor(x); a[i] = f * f * (3 - 2 * f); b[i] = Math.floor(x); c[i] = (b[i] + 1) % p; } return [a, b, c]; });
  for (let z = 0, i = 0; z < N; z++) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      let n = 0, k = 0.5; for (let o = 0; o < 4; o++) { const [a, b, c] = O[o], u = a[x], v = a[y], w = a[z], g = (X, Y, Z) => G[(X + Y * 33 + Z * 1057 + o * 6007) & 32767], q = (Y, Z) => { const e = g(b[x], Y, Z); return e + (g(c[x], Y, Z) - e) * u; }, r = (Z) => { const e = q(b[y], Z); return e + (q(c[y], Z) - e) * v; }, r0 = r(b[z]); n += k * (r0 + (r(c[z]) - r0) * w); k *= 0.6; }
      const X = x / N * C, Y = y / N * C, Z = z / N * C, ix = Math.floor(X), iy = Math.floor(Y), iz = Math.floor(Z); let m = 1; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const p = P[((ix + a + C) % C) + ((iy + b + C) % C) * C + ((iz + c + C) % C) * C * C], d = Math.hypot(ix + a + p[0] - X, iy + b + p[1] - Y, iz + c + p[2] - Z) / p[3]; if (d < m) m = d; }
      H[i] = n * 0.92 - 0.34 * (1 - m * m);                                // le bolle vuote del calcare
    }
    yield;
  }
  let lo = 9, hi = -9; for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); } const s = Float32Array.from(H).filter((_, i) => i % 7 === 0).sort(), a0 = s[s.length * 0.01 | 0], a1 = s[s.length * 0.99 | 0]; const D = new Uint8Array(N * N * N * 4), I = (x, y, z) => ((z + N) % N * N + (y + N) % N) * N + (x + N) % N, k = 127 * 3.4 / (a1 - a0) / 2; void lo; void hi;
  for (let z = 0, i = 0; z < N; z++) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const q = (v) => clamp(127.5 + v * k, 0, 255); D[4 * i] = q(H[I(x + 1, y, z)] - H[I(x - 1, y, z)]); D[4 * i + 1] = q(H[I(x, y + 1, z)] - H[I(x, y - 1, z)]); D[4 * i + 2] = q(H[I(x, y, z + 1)] - H[I(x, y, z - 1)]); D[4 * i + 3] = 255 * clamp((H[i] - a0) / (a1 - a0), 0, 1); } yield; }
  const t = new THREE.Data3DTexture(D, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return (ROCCIA = t);
}

// ----------------------------------------------------------------------------------------------- il cielo di allora
const AS = DEG / 3600, poli = (c, T) => c.reduceRight((a, x) => a * T + x, 0) * AS, ruota = (k, a) => { const c = Math.cos(a), s = Math.sin(a), [i, j] = [(k + 1) % 3, (k + 2) % 3], m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; m[k][k] = 1; m[i][i] = m[j][j] = c; m[i][j] = s; m[j][i] = -s; return m; };
const per = (a, b) => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j])), appl = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), tras = (m) => [0, 1, 2].map((i) => m.map((r) => r[i]));
// precessione degli equinozi (angoli IAU 2006): da J2000 all'equatore dell'anno chiesto; e l'inclinazione dell'asse terrestre in quell'anno
export function precessione(anno) { const T = (anno - 2000) / 100; return per(ruota(2, -poli([-2.650545, 2306.077181, 1.0927348, 0.01826837, -0.000028596, -2.904e-7], T)), per(ruota(1, poli([0, 2004.191903, -0.4294934, -0.04182264, -0.000007089, -1.274e-7], T)), ruota(2, -poli([2.650545, 2306.083227, 0.2988499, 0.01801828, -0.000005971, -3.173e-7], T)))); }
export const obliquita = (anno) => poli([84381.406, -46.836769, -0.0001831, 0.0020034, -5.76e-7, -4.34e-8], (anno - 2000) / 100);
// dall'equatore della data alla scena, con l'ora siderale th
export function aScena(th) { const f = LAT * DEG, Z = [Math.cos(f) * Math.cos(th), Math.cos(f) * Math.sin(th), Math.sin(f)], N = [-Math.sin(f) * Math.cos(th), -Math.sin(f) * Math.sin(th), Math.cos(f)], E = [-Math.sin(th), Math.cos(th), 0], q = (a) => N.map((n, i) => n * Math.cos(a * DEG) + E[i] * Math.sin(a * DEG)); return [q(ASSE - 90), Z, q(ASSE)]; }
// il Sole: stagione = longitudine eclittica (0 equinozio di primavera, 90 solstizio d'estate...), ora solare vera
export function soleAlle(anno, stagione, ora) { const e = obliquita(anno), l = stagione * DEG, ar = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), de = Math.asin(Math.sin(e) * Math.sin(l)), H = (ora - 12) * 15 * DEG, th = ar + H, m = aScena(th), d = appl(m, [Math.cos(de) * Math.cos(ar), Math.cos(de) * Math.sin(ar), Math.sin(de)]); return { d, alt: Math.asin(clamp(d[1], -1, 1)), th, m }; }

const OMB = { essenziale: 1024, equilibrata: 2048, cinema: 2048, ultra: 3072 }, DETT = { essenziale: 0.55, equilibrata: 0.72, cinema: 0.9, ultra: 1 }, CIUFFI = { essenziale: 2500, equilibrata: 7000, cinema: 11000, ultra: 15000 };
const attr = (g, n, a, k, norm = false) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)), LUNGI = new THREE.Sphere(new THREE.Vector3(), 1e9);

export class Altare {
  constructor(qualita = 'equilibrata') {
    this.q = qualita; this.A = new THREE.Scene(); this.B = new THREE.Scene(); this.O = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 0.5, 0.25, 7000); this.stati = {}; this.t = 0; this.anno = -2800; this.stagione = 35; this.ora = 18; this.fuoco = 0; this.nuvole = 0.55; this.dentro = 0; this.vuole = false; this.misto = 1; this.cambia = false; this.centro = [0, 0]; this.continua = false; this.corre = false; this.n = 0; this.tn = 0;
    const u = this.u = { uCielo: sc(null), uSole: sc(v3(0, 1, 0)), uSoleAz: sc(new THREE.Vector2(0, 1)), uLume: sc(1), uNotte: sc(v3()), uOcchio: sc(v3()), uFine: sc(0), uSoleC: sc(v3()), uSh0: sc(v3()), uSh1: sc(v3()), uSh2: sc(v3()), uRimbalzo: sc(v3()), uOmbraM: sc(new THREE.Matrix4()), uOmbra: sc(null), uOmbraP: sc(1 / 2048), uT: sc(0), uF: sc(Array.from({ length: 8 }, () => new THREE.Vector4())), uRoccia: sc(null), uNubi: sc(null),
      uCresci: sc(1), uAlto: sc(ALTEZZA), uEta: sc(0.35), uTratti: sc(0), uVola: sc(0), uTaglio: sc(new THREE.Vector2(99, 99)), uFori: sc(new THREE.Vector4(POSTI.tavola[0], -POSTI.tavola[1], 0, 1)), uMappa: sc(null), uMappa2: sc(null), uMisto: sc(0), uCampi: sc(0), uLato: sc(44), uAltE: sc(0.085), uSecco: sc(0), uFiamma: sc(0), uPrato: sc(null), uTerra: sc(null), uPratoM: sc(v3(1, 1, 1)), uTerraM: sc(v3(1, 1, 1)),
      uR: sc(new THREE.Matrix3()), uInv: sc(new THREE.Matrix3()), uP: sc(new THREE.Vector2(1, 1)), uCentro: sc(new THREE.Vector2()), uOriz: sc(null), uNuvole: sc(0.55), uBuio: sc(0), uVia: sc(0.085), uGal: sc(new THREE.Matrix3()), uCiel: sc(new THREE.Matrix3()), uPix: sc(1), uPolo: sc(v3(...versoScena(0, LAT * DEG))), uScia: sc(0), uAnni: sc(-4800), uTn: sc(0) };
    this.tab = new THREE.DataTexture(new Float32Array(NC * NC * 2 * 4), NC, NC * 2, THREE.RGBAFormat, THREE.FloatType); this.tab.minFilter = this.tab.magFilter = THREE.LinearFilter; u.uCielo.value = this.tab;
  }
  _mat(v, f, o = {}) { return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: this.u, ...o }); }

  // tutto ciò che non dipende dall'epoca: a pezzetti, così l'app resta fluida
  *prepara({ stelle = null, orizzonte = null, rilievo = null, nubi, tinta }) {
    const u = this.u; { const g = roccia(); let r; while (!(r = g.next()).done) yield; u.uRoccia.value = r.value; } { let r; while (!(r = nubi.next()).done) yield; u.uNubi.value = r.value; } { const g = prati(this.q === 'essenziale' ? 512 : 1024); let r; while (!(r = g.next()).done) yield; u.uPrato.value = r.value.prato.t; u.uTerra.value = r.value.terra.t; u.uPratoM.value.set(...r.value.prato.m); u.uTerraM.value.set(...r.value.terra.m); }
    const P = OMB[this.q] || 2048, rt = this.rt = new THREE.WebGLRenderTarget(P, P, { depthBuffer: true, stencilBuffer: false, generateMipmaps: false, format: THREE.RedFormat, type: THREE.UnsignedByteType }); rt.depthTexture = new THREE.DepthTexture(P, P, THREE.UnsignedIntType); rt.depthTexture.compareFunction = THREE.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter; u.uOmbra.value = rt.depthTexture; u.uOmbraP.value = 1 / P; this.oc = new THREE.OrthographicCamera(-54, 54, 54, -54, 5, 460);
    yield;
    this._cielo(orizzonte, stelle, tinta); yield; this._suolo(rilievo); yield; this._erba(); yield; this._fuochi(); yield* this._vita();
  }
  // materiali di un gruppo di pietre (o di piante): ognuno con la sua crescita e il suo taglio; gli shader sono gli stessi
  _pelle(piante = false, eta = 0.35, alto = 10) {
    const g = { uCresci: sc(1), uAlto: sc(alto), uTaglio: sc(new THREE.Vector2(99, 99)), uEta: sc(eta) }, un = { ...this.u, ...g }, o = piante ? { defines: { PIANTE: 1 }, side: THREE.DoubleSide } : {}, om = { polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3 };
    return { g, m: this._mat(V_PIETRE, F_PIETRE, { uniforms: un, ...o }), o: this._mat(V_PIETRE, F_BUIO, { uniforms: piante ? { ...un, uT: sc(0) } : un, ...o, ...om }) };
  }
  _cielo(oriz, stelle, tinta) {
    const g = new THREE.BufferGeometry(); attr(g, 'aCorner', new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2); g.setAttribute('position', g.getAttribute('aCorner')); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = LUNGI; if (oriz) { oriz.wrapS = THREE.RepeatWrapping; oriz.minFilter = oriz.magFilter = THREE.LinearFilter; oriz.generateMipmaps = false; oriz.flipY = false; oriz.colorSpace = THREE.NoColorSpace; oriz.needsUpdate = true; this.u.uOriz.value = oriz; }
    const m = new THREE.Mesh(g, this._mat(V_CIELO, F_CIELO, { depthTest: false, depthWrite: false })); m.frustumCulled = false; this.A.add(m);
    if (!stelle) return; const f = stelle, P = [], V = [], C = [], n = f.length / 8; let forti = 0;       // le stelle vere più luminose di 6,4: posizione di oggi e moto proprio (a portarle nell'anno giusto pensa lo shader, e la precessione è in `luce`)
    for (const [lo, hi] of [[-9, 4.7], [4.7, 6.4]]) { for (let i = 0; i < n; i++) { const o = i * 8, d = Math.hypot(f[o], f[o + 1], f[o + 2]); if (d < 1e-3) continue; const mag = f[o + 6] + 5 * Math.log10(d / 10); if (!(mag >= lo && mag < hi)) continue; P.push(f[o] / d, f[o + 1] / d, f[o + 2] / d); V.push(f[o + 3] / d, f[o + 4] / d, f[o + 5] / d); const c = tinta(f[o + 7]), k = Math.max(...c); C.push(c[0] / k, c[1] / k, c[2] / k, 10 ** (-0.4 * mag)); } forti ||= P.length / 3; }
    const somma = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, s = new THREE.BufferGeometry(); attr(s, 'aP', new Float32Array(P), 3); attr(s, 'aV', new Float32Array(V), 3); attr(s, 'aC', new Float32Array(C), 4); s.setAttribute('position', s.getAttribute('aP')); s.boundingSphere = LUNGI; this.stelle = new THREE.Points(s, this._mat(V_STELLE, F_STELLE, somma)); this.stelle.frustumCulled = false; this.stelle.renderOrder = 2; this.A.add(this.stelle);
    const t = new THREE.InstancedBufferGeometry(); attr(t, 'aK', Float32Array.from({ length: 57 }, (_, i) => i / 56), 1); t.setAttribute('position', t.getAttribute('aK')); for (const [k, a, m] of [['aP', P, 3], ['aV', V, 3], ['aC', C, 4]]) t.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a.slice(0, forti * m)), m)); t.instanceCount = forti; t.boundingSphere = LUNGI; this.scie = new THREE.Line(t, this._mat(V_SCIE, F_SCIE, somma)); this.scie.frustumCulled = false; this.scie.renderOrder = 1; this.scie.visible = false; this.A.add(this.scie);
  }
  epoca(anno) { this.anno = anno; this.u.uAnni.value = anno - 2000; }
  // dove sta in cielo una stella di oggi (ascensione retta e declinazione in gradi, moto proprio in millesimi di secondo d'arco l'anno), nell'anno e all'ora della scena
  punta(ra, de, pr = 0, pd = 0) { const an = (this.anno - 2000) / 3.6e6, d = (de + pd * an) * DEG, r = ra * DEG + pr * an * DEG / Math.cos(de * DEG); return appl(this.ciel, [Math.cos(d) * Math.cos(r), Math.cos(d) * Math.sin(r), Math.sin(d)]); }
  // quota del suolo in un punto della scena (rispetto all'altare): piana qui attorno, poi il rilievo vero
  quota(x, z) { const d = Math.hypot(x, z), k = smoothstep(55, 170, d); if (!k || !this.ril) return 0; const e = 0.97437 * x - 0.22495 * z, n = -0.22495 * x - 0.97437 * z, N = 129, a = clamp((e / 4800 + 0.5) * (N - 1), 0, N - 1.001), b = clamp((0.5 - n / 4800) * (N - 1), 0, N - 1.001), i = a | 0, j = b | 0, f = a - i, g = b - j, q = (X, Y) => this.ril[Y * N + X]; return k * lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), g); }
  _suolo(ril) {
    this.ril = ril; const NR = 84, NA = 120, P = new Float32Array((NR + 1) * NA * 3), V = new Float32Array((NR + 1) * NA * 3), I = []; const R = (k) => 2.2 * (1.0875 ** k - 1) / 0.0875;
    for (let k = 0; k <= NR; k++) for (let a = 0; a < NA; a++) { const r = Math.min(2380, R(k)), t = a / NA * TAU, x = Math.cos(t) * r, z = Math.sin(t) * r - 6, o = ((k * NA) + a) * 3, h = this.quota(x, z), e = 0.6 + r * 0.02, dx = (this.quota(x + e, z) - this.quota(x - e, z)) / (2 * e), dz = (this.quota(x, z + e) - this.quota(x, z - e)) / (2 * e), l = 1 / Math.hypot(dx, 1, dz); P[o] = x; P[o + 1] = h - 0.02; P[o + 2] = z; V[o] = -dx * l; V[o + 1] = l; V[o + 2] = -dz * l; if (k < NR) { const b = (a + 1) % NA, p = k * NA + a, q = k * NA + b, s = p + NA, w = q + NA; I.push(p, q, s, q, w, s); } }
    const g = new THREE.BufferGeometry(); attr(g, 'aP', P, 3); attr(g, 'aN', V, 3); g.setAttribute('position', g.getAttribute('aP')); g.setIndex(I); g.boundingSphere = LUNGI; const m = new THREE.Mesh(g, this._mat(V_SUOLO, F_SUOLO)); m.frustumCulled = false; m.renderOrder = 5; this.B.add(m); this.suolo = m;
  }
  _erba() {
    const n = CIUFFI[this.q] || 7000, rnd = mulberry32(3), F = [], I = []; for (let b = 0; b < 6; b++) { const v = F.length / 3; F.push(b, 0, -1, b, 0, 1, b, 0.55, -1, b, 0.55, 1, b, 1, 0); I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4); }
    const zolla = (m, lato, alt) => { const g = new THREE.InstancedBufferGeometry(); attr(g, 'aFilo', new Float32Array(F), 3); g.setAttribute('position', g.getAttribute('aFilo')); g.setIndex(I); g.setAttribute('aCiuffo', new THREE.InstancedBufferAttribute(new Float32Array(m * 4).map(rnd), 4)); g.instanceCount = m; g.boundingSphere = LUNGI; const q = new THREE.Mesh(g, this._mat(V_ERBA, F_ERBA, { side: THREE.DoubleSide, uniforms: { ...this.u, uLato: sc(lato), uAltE: sc(alt) } })); q.frustumCulled = false; q.renderOrder = 6; this.B.add(q); return q; };
    this.erba = zolla(n, 13, 0.075); this.erba2 = zolla(n * 0.7 | 0, 44, 0.10);
    const nf = n * 0.3 | 0, f = new THREE.InstancedBufferGeometry(); attr(f, 'aCorner', new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2); f.setAttribute('position', f.getAttribute('aCorner')); f.setIndex([0, 1, 2, 0, 2, 3]); f.setAttribute('aCiuffo', new THREE.InstancedBufferAttribute(new Float32Array(nf * 4).map(rnd), 4)); f.instanceCount = nf; f.boundingSphere = LUNGI; this.fiori = new THREE.Mesh(f, this._mat(V_FIORI, F_FIORI, { side: THREE.DoubleSide })); this.fiori.frustumCulled = false; this.fiori.renderOrder = 7; this.B.add(this.fiori);
  }
  _fuochi() { const g = new THREE.InstancedBufferGeometry(); attr(g, 'aCorner', new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2); g.setAttribute('position', g.getAttribute('aCorner')); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(200 * 4), 4)); g.setAttribute('aG', new THREE.InstancedBufferAttribute(new Float32Array(200 * 4), 4)); g.instanceCount = 0; g.boundingSphere = LUNGI; this.fiamme = new THREE.Mesh(g, this._mat(V_FUOCO, F_FUOCO, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.fiamme.frustumCulled = false; this.fiamme.renderOrder = 20; this.fiamme.visible = false; this.B.add(this.fiamme); }

  // villaggio e piante: gli stessi per le due epoche antiche, altri per oggi
  *_vita() {
    this.pv = { antico: this._pelle(true), oggi: this._pelle(true), case: this._pelle(false, 0.5, 4.5) };
    this.vita = { antico: [], oggi: [] }; this.chiazze = { antico: [], oggi: [] }; const k = { essenziale: 0.5, equilibrata: 0.8, cinema: 1, ultra: 1.2 }[this.q] || 0.8, M = {};
    for (const [n, t, f, l] of [['olivastro', 'olivastro', 2300, 0.13], ['leccio', 'leccio', 3000, 0.15], ['lentisco', 'lentisco', 800, 0.085], ['olivastroL', 'olivastro', 190, 0.42], ['leccioL', 'leccio', 230, 0.5], ['lentiscoL', 'lentisco', 60, 0.36]]) { M[n] = yield* pianta(t, Math.round(f * k), l / Math.sqrt(k), 3, n.endsWith('L')); yield; } M.palma = palma(4);
    const mac = this._macchia(); for (const q of ['antico', 'oggi']) { const F = dove(q === 'antico', mac); yield; for (const [n, L] of Object.entries(F)) { if (!L.length) continue; const c = M[n], g = new THREE.InstancedBufferGeometry(); attr(g, 'aP', c.P, 3); attr(g, 'aN', c.N, 4, true); attr(g, 'aA', c.A, 4, true); attr(g, 'aQ', c.Q, 4); g.setAttribute('position', g.getAttribute('aP')); g.setIndex(new THREE.BufferAttribute(c.I, 1)); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(([x, z, s]) => [x, this.quota(x, z) - 0.05, z, s])), 4)); g.setAttribute('aJ', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((p) => [p[3], p[4]])), 2)); g.instanceCount = L.length; g.boundingSphere = LUNGI;
      const m = new THREE.Mesh(g, this.pv[q].m); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; this.B.add(m); this.vita[q].push(m); if (!n.endsWith('L')) { const o = new THREE.Mesh(g, this.pv[q].o); o.frustumCulled = false; o.visible = false; this.O.add(o); this.vita[q].push(o); const [R, f] = { olivastro: [3, 0.45], leccio: [3.6, 0.5], lentisco: [1.7, 0.6], palma: [0.55, 0.5] }[n]; for (const p of L) this.chiazze[q].push([p[0], p[1], R * p[2], f]); } } yield; }
    const g = villaggio(); let r; while (!(r = g.next()).done) yield; const c = r.value.corpo, b = this._geo(c), m = new THREE.Mesh(b, this.pv.case.m), o = new THREE.Mesh(b, this.pv.case.o); this._rilievo(this.alti = new Float32Array(140 * 140), c); m.frustumCulled = o.frustumCulled = m.visible = o.visible = false; m.renderOrder = 2; this.B.add(m); this.O.add(o); this.vita.antico.push(m, o);
  }
  // quanta macchia c'è in un punto: la stessa formula del colore del suolo, così gli alberi crescono dove il suolo è scuro
  _macchia() {
    const D = this.u.uRoccia.value.image.data, N = 64, q = (x, y, z) => { x = (x - Math.floor(x)) * N - 0.5; y = (y - Math.floor(y)) * N - 0.5; z = (z - Math.floor(z)) * N - 0.5; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, v = (a, b, c) => D[4 * ((((k + c + N) % N) * N + (j + b + N) % N) * N + (i + a + N) % N) + 3] / 255, l = (a, b, t) => a + (b - a) * t; return l(l(l(v(0, 0, 0), v(1, 0, 0), f), l(v(0, 1, 0), v(1, 1, 0), f), g), l(l(v(0, 0, 1), v(1, 0, 1), f), l(v(0, 1, 1), v(1, 1, 1), f), g), h); };
    return (x, z) => smoothstep(0.5, 0.62, q(x * 0.0037, 0.0037, z * 0.0037) * 0.55 + q(x * 0.021, 0.063, z * 0.021) * 0.45) * smoothstep(90, 230, Math.hypot(x, z));
  }
  // (una volta mandate alla scheda grafica, le liste delle pietre non servono più: si libera la memoria)
  _geo(c) { const g = new THREE.BufferGeometry(), via = function () { this.array = null; }; attr(g, 'aP', c.P, 3); attr(g, 'aN', c.N, 4, true); attr(g, 'aA', c.A, 4, true); attr(g, 'aQ', c.Q, 4); for (const k in g.attributes) g.attributes[k].onUpload(via); g.setAttribute('position', g.getAttribute('aP')); g.setIndex(new THREE.BufferAttribute(c.I, 1)); g.index.onUpload(via); g.boundingSphere = LUNGI; return g; }

  // manda alla scheda grafica ciò che è pronto, un gruppo per volta (disegnandolo su un quadratino di un punto): così la prima volta che si vede non c'è lo scatto
  *invia(gl) {
    if (!this._rt0) { this._rt0 = true; gl.initRenderTarget(this.rt); yield; }          // la carta delle ombre deve esistere prima che qualcuno la legga
    const fatti = this._inviati ||= new Set(), u = this.u; for (const k of ['uRoccia', 'uNubi', 'uPrato', 'uTerra', 'uOriz', 'uCielo']) { const t = u[k].value; if (t && !fatti.has(t)) { fatti.add(t); gl.initTexture(t); yield; } } for (const q of Object.values(this.stati)) if (q.mappa && !fatti.has(q.mappa)) { fatti.add(q.mappa); gl.initTexture(q.mappa); yield; }
    const S = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true }); S.matrixWorldAutoUpdate = false; for (const m of [...this.O.children, ...this.B.children]) { const g = m.geometry; if (!g || fatti.has(g)) continue; fatti.add(g); const v = m.visible, b = gl.getRenderTarget(); m.visible = true; S.children = [m]; gl.setRenderTarget(rt); gl.render(S, this.oc); gl.setRenderTarget(b); m.visible = v; S.children = []; yield; } rt.dispose();
  }

  // quanto è alto il costruito, metro per metro (attorno all'altare): serve a non entrare nei muri con la camera e a sapere quali nomi si vedono
  _rilievo(A, c) { const P = c.P; for (let i = 0; i < P.length; i += 3) { const x = Math.round(P[i] + 70), z = Math.round(P[i + 2] + 70); if (x >= 0 && z >= 0 && x < 140 && z < 140) { const k = z * 140 + x; if (P[i + 1] > A[k]) A[k] = P[i + 1]; } } return A; }
  _alti(x, z, largo) { const s = this.stati[this.id], A = s && (largo ? s.larghi : s.alti); if (!A) return 0; const a = clamp(x + 70, 0, 138.99), b = clamp(z + 70, 0, 138.99), i = a | 0, j = b | 0, f = a - i, g = b - j, q = (X, Y) => A[Y * 140 + X]; return lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), g); }
  // si vede il punto p dalla camera? (0..1, sfumato)
  vede(p) { const c = this.cam.position, d = [p[0] - c.x, p[1] - c.y, p[2] - c.z], l = Math.hypot(...d); let v = 1; for (let i = 1; i < 44; i++) { const k = i / 44, r = l * (1 - k); if (r < 2.4) break; const y = c.y + d[1] * k, h = this._alti(c.x + d[0] * k, c.z + d[2] * k); v = Math.min(v, clamp(1.4 - (h - y) / 0.5, 0, 1)); } return v; }

  // le pietre di un'epoca: si posano la prima volta che servono, a pezzetti
  *costruisci(id) {
    if (this.stati[id]) return this.stati[id]; const dett = DETT[this.q] || 0.72, int = id === 'basso', gen = { grande, rosso, oggi, basso: rosso }[id]({ dett, basso: int }); let r; while (!(r = gen.next()).done) yield; const s = r.value; let colmo = s.alto + 0.9; if (s.tetto) for (let i = 1; i < s.tetto.P.length; i += 3) colmo = Math.max(colmo, s.tetto.P[i]); const pe = this._pelle(false, { oggi: 1, grande: 0.3 }[id] || 0.15, colmo);
    const maglia = (c, tetto) => { const g = this._geo(c), m = new THREE.Mesh(g, pe.m), o = new THREE.Mesh(g, pe.o); m.frustumCulled = o.frustumCulled = m.visible = o.visible = false; m.renderOrder = 1; this.B.add(m); this.O.add(o); return { m, o, tetto, n: c.n, t: c.m / 3 }; };
    yield; const pezzi = [maglia(s.corpo, false)]; if (int) pezzi.push(maglia(sezione(), false)); if (s.tetto) pezzi.push(maglia(s.tetto, true)); yield; if (int) return (this.stati[id] = { id, pezzi, pe, alto: s.alto, cresci: 1 });
    const alti = id === 'oggi' ? new Float32Array(140 * 140) : this.alti.slice(); this._rilievo(alti, s.corpo); yield; if (s.tetto) this._rilievo(alti, s.tetto); yield; let L = alti.slice(); for (const [dx, dz] of [[1, 0], [0, 1]]) for (let k = 0; k < 2; k++) { const Q = L.slice(); for (let j = 0; j < 140; j++) for (let i = 0; i < 140; i++) { let m = 0, n = 0; for (let e = -2; e < 3; e++) { const v = L[clamp(j + e * dz, 0, 139) * 140 + clamp(i + e * dx, 0, 139)]; m = k ? m + v : Math.max(m, v); n++; } Q[j * 140 + i] = k ? m / n : m; } L = Q; yield; }
    const mappa = yield* this._mappa(id); return (this.stati[id] = { id, pezzi, pe, alto: s.alto, colmo, mappa, alti, larghi: L, cresci: 0 });
  }
  // ciò che il suolo sa di ogni punto: quanta erba, quanto cielo vede (ai piedi dei muri è più scuro), dove è calpestato
  *_mappa(id) {
    const N = 440, D = new Uint8Array(N * N * 4), r2 = (x, y, a, b, c, d) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)), seg = (x, y, P) => { let m = 1e9; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], t = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1); m = Math.min(m, Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t)); } return m; };
    const og = id === 'oggi', ro = id === 'rosso', vie = og ? [[[0, -43], [3, -60], [14, -80], [18, -110]]] : [[[0, -40], [-2, -55], [4, -80], [2, -112]], [[0, -44], [22, -38], [34, -10], [34, 22], [20, 42], [-10, 44]], [[-4, -46], [-24, -30], [-30, 0]], [[34, 8], [60, 14], [112, 20]]];
    for (let j = 0, i = 0; j < N; j++) { for (let k = 0; k < N; k++, i += 4) {
      const x = (k + 0.5) / N * 220 - 110, y = 110 - (j + 0.5) / N * 220, d = ro ? Math.min(r2(x, y, ROSSO.x[0], ROSSO.y[0], ROSSO.x[1], ROSSO.y[1]), r2(x, y, -2.6, -22.8, 3.4, 3)) : Math.min(x < -12 ? r2(x, y, -21.5, 4 - (x + 21) * 0.45, 18, 31.5) : r2(x, y, -21.5, 0, 18, 31), r2(x, y, -4.6 - 1.4 * smoothstep(-16, 0, y), -41, 4.9, 1));
      let te = (og ? 0.55 : 0.95) * smoothstep(og ? 5 : 13, 0.6, d); for (const V of vie) te = Math.max(te, (og ? 0.7 : 0.85) * smoothstep(og ? 1.6 : 2.6, 0.5, seg(x, y, V) + 0.6 * Math.sin(x * 0.37) * Math.sin(y * 0.31))); for (const [p, R] of [[POSTI.menhir, 3], [POSTI.tavola, 5], [POSTI.sfera, 2.6]]) te = Math.max(te, (og ? 0.75 : 0.9) * smoothstep(R, R * 0.35, Math.hypot(x - p[0], y - p[1])));
      let ao = 1 - 0.55 * Math.exp(-d / 1.1) - 0.18 * Math.exp(-d / 5); ao *= 1 - 0.75 * smoothstep(1.75, 0.7, Math.hypot(x - POSTI.tavola[0], y - POSTI.tavola[1])); ao *= 1 - 0.5 * smoothstep(1.1, 0.4, Math.hypot(x - POSTI.menhir[0], y - POSTI.menhir[1])); ao *= 1 - 0.55 * smoothstep(1.3, 0.6, Math.hypot(x - POSTI.trachite[0], y - POSTI.trachite[1]));
      D[i] = d > 0.15 ? 255 : 0; D[i + 1] = 255 * clamp(ao, 0, 1); D[i + 2] = 255 * clamp(te, 0, 1); D[i + 3] = 255; } if (j % 8 === 7) yield; }
    const timbro = (x, y, R, f) => { const m = Math.ceil(R * 2) + 1, I0 = Math.round((x + 110) * 2), J0 = Math.round((110 - y) * 2); for (let j = Math.max(0, J0 - m); j <= Math.min(N - 1, J0 + m); j++) for (let i = Math.max(0, I0 - m); i <= Math.min(N - 1, I0 + m); i++) f((j * N + i) * 4, (i + 0.5) / 2 - 110 - x, 110 - (j + 0.5) / 2 - y); };
    for (const [x, z, R, k] of this.chiazze[og ? 'oggi' : 'antico']) timbro(x, -z, R, (o, a, b) => { D[o + 1] *= 1 - k * smoothstep(R, R * 0.2, Math.hypot(a, b)); });
    if (!og) for (const h of CAPANNE) { const s = Math.sin(h.g || 0), c = Math.cos(h.g || 0), A = h.t || h.a, B = h.t || h.b; timbro(...h.c, A + 4, (o, a, b) => { const u = Math.abs(a * c + b * s), v = Math.abs(-a * s + b * c), d = h.t ? Math.max(0, Math.hypot(a, b) - A) : Math.hypot(Math.max(0, u - A), Math.max(0, v - B)); D[o + 1] *= 1 - 0.6 * Math.exp(-d / 0.8); D[o + 2] = Math.max(D[o + 2], 235 * smoothstep(3.6, 0.4, d + 0.8 * Math.sin(a * 0.9) * Math.sin(b * 1.1))); if (d < 0.05) D[o] = 0; }); }
    const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  // passa a un'epoca: quella di prima si smonta mentre la nuova si costruisce (subito = senza animazione)
  mostra(id, subito = true) {
    if (!this.stati[id]) return; const u = this.u, prima = this.id && this.id !== id ? this.stati[this.id] : null; this.id = id; const s = this.stati[id]; if (subito) for (const q of Object.values(this.stati)) if (q.id !== 'basso') q.cresci = q === s ? 1 : 0;
    if (prima && !subito) { u.uMappa.value = prima.mappa; u.uMappa2.value = s.mappa; this.misto = 0; } else { u.uMappa.value = u.uMappa2.value = s.mappa; this.misto = 1; } this.cambia = !subito; this._posaFuochi(); this._scrivi();
  }
  // porta avanti costruzione e spaccato di dt secondi
  _avanza(dt) {
    let mosso = false; if (this.cambia) { mosso = true; const s = this.stati[this.id]; let fine = true; for (const q of Object.values(this.stati)) { if (q.id === 'basso') continue; if (q === s) q.cresci = Math.min(1, q.cresci + dt / 5.4); else q.cresci = Math.max(0, q.cresci - dt / 3.2); if (q === s ? q.cresci < 1 : q.cresci > 0) fine = false; } this.misto = Math.min(1, this.misto + dt / 2.4); if (this.misto < 1) fine = false; if (fine) this.cambia = false; }
    const v = this.vuole ? 1 : 0; if (this.dentro !== v) { this.dentro = v > this.dentro ? Math.min(v, this.dentro + dt / 3) : Math.max(v, this.dentro - dt / 2.2); mosso = true; } if (mosso) this._scrivi(); return mosso;
  }
  _scrivi() {
    const u = this.u, A = this.stati.grande, d = this.dentro * this.dentro * (3 - 2 * this.dentro); let og = 0; for (const q of Object.values(this.stati)) { const int = q.id === 'basso', c = int ? (A && d > 0 && A.cresci > 0.5 ? 1 : 0) : q.cresci; q.pe.g.uCresci.value = c; for (const p of q.pezzi) p.m.visible = p.o.visible = c > 0.001; if (q.id === 'oggi') og = c; } if (A) A.pe.g.uTaglio.value.set(ASSE_X, d > 0 ? lerp(A.colmo + 0.5, -1, d) : 99);
    const k = smoothstep(0, 1, this.stati.oggi ? (this.id === 'oggi' ? Math.max(og, this.misto) : og) : 0); u.uCampi.value = k; this.pv.antico.g.uCresci.value = this.pv.case.g.uCresci.value = 1 - k; this.pv.oggi.g.uCresci.value = k; for (const m of this.vita.antico) m.visible = k < 0.999; for (const m of this.vita.oggi) m.visible = k > 0.001; u.uMisto.value = this.misto >= 1 ? 1 : smoothstep(0, 1, this.misto); this.sporca = true;
  }
  _posaFuochi() {
    const id = this.id, al = this.stati[id].alto; this.fu = []; const F = id === 'grande' ? [[FUOCO[0], al + 0.15, -FUOCO[1], 1.5]] : id === 'rosso' ? [[-5.2, ROSSO.h + 0.1, -7.6, 1.2]] : [], T = TORCE[id] || [];
    this.torce = T; this.fu = [...F.map((f) => [f[0], f[1] + 1.0, f[2], 60]), ...T.map((t) => [t[0], t[1] + 2.15, t[2], 13])].slice(0, 8); const a = [], b = [], rnd = mulberry32(5); for (const f of F) { for (let i = 0; i < 3; i++) { a.push(f[0], f[1], f[2], f[3] * (1 - 0.16 * i)); b.push(0, i * 0.37 + 0.1, rnd(), i); } for (let i = 0; i < 9; i++) { a.push(f[0], f[1] + 0.8, f[2], f[3] * 0.9); b.push(2, rnd(), i / 9, rnd()); } for (let i = 0; i < 44; i++) { a.push(f[0], f[1] + 0.6, f[2], 1); b.push(1, rnd(), rnd(), rnd()); } } for (const t of T) for (let i = 0; i < 2; i++) { a.push(t[0] + 0.03, t[1] + 1.84, t[2], 0.42 - 0.06 * i); b.push(0, rnd(), rnd(), i); }
    const g = this.fiamme.geometry, n = a.length / 4; g.getAttribute('aF').array.set(a); g.getAttribute('aG').array.set(b); g.getAttribute('aF').needsUpdate = g.getAttribute('aG').needsUpdate = true; g.instanceCount = n;
  }
  // l'ora solare (0..24) e la stagione decidono Sole, colori, ombre e stelle
  luce(ora = this.ora, stagione = this.stagione) {
    this.ora = ora; this.stagione = stagione; const u = this.u, S = soleAlle(this.anno, stagione, ora), { d, alt } = S, a = this.sole = aria(clamp(alt, -0.32, 1.57)), k = (v) => v[0] * 0.25 + v[1] * 0.6 + v[2] * 0.15; this.alt = alt; this.dir = d;
    u.uSole.value.set(...d); const l = Math.hypot(d[0], d[2]) || 1; u.uSoleAz.value.set(d[0] / l, d[2] / l); this.tab.image.data.set(a.tab); this.tab.needsUpdate = true;
    const media = 0.5 * k(a.sole) * (0.5 + 0.5 * Math.max(0, d[1])) / Math.PI + k(a.sh[0]), lume = Math.min(5000, 1.45 / Math.max(1e-6, media) ** 0.65), buio = smoothstep(-3.5 * DEG, -11 * DEG, alt); u.uLume.value = lume; u.uBuio.value = buio; u.uNuvole.value = this.nuvole * (1 - 0.92 * smoothstep(-1 * DEG, -9 * DEG, alt));
    const nt = [0.0078, 0.0118, 0.0225], so = a.sole.map((x) => x * lume / Math.PI); u.uNotte.value.set(...nt.map((x) => x * buio)); u.uSoleC.value.set(...so); const su = [0.042, 0.062, 0.105].map((x) => x * buio);
    u.uSh0.value.set(...a.sh[0].map((x, i) => x * lume + su[i])); u.uSh1.value.set(...a.sh[1].map((x) => x * lume)); u.uSh2.value.set(...a.sh[2].map((x, i) => x * lume + su[i] * 0.5)); const giu = Math.max(0, d[1]); u.uRimbalzo.value.set(...[0.20, 0.17, 0.10].map((c, i) => c * (so[i] * giu + a.sh[0][i] * lume + su[i])));
    const P = per(S.m, precessione(this.anno)); this.ciel = P; u.uCiel.value.set(...P.flat()); if (this.gal) u.uGal.value.set(...per(this.gal, tras(P)).flat()); this.sporca = true;
    // la vista del Sole, per le ombre (sotto l'orizzonte non servono)
    const c = v3(-1, 3, 4), sd = v3(...d); if (sd.y < 0.02) sd.y = 0.02; sd.normalize(); if (this.oc) { this.oc.position.copy(c).addScaledVector(sd, 200); this.oc.up.set(0, Math.abs(sd.y) > 0.97 ? 0 : 1, Math.abs(sd.y) > 0.97 ? 1 : 0); this.oc.lookAt(c); this.oc.updateMatrixWorld(true); this.oc.updateProjectionMatrix(); (this.vistaO ||= new THREE.Matrix4()).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(this.oc.projectionMatrix).multiply(this.oc.matrixWorldInverse); }
  }
  // si chiama prima di disegnare: rifà le ombre solo se il Sole o le pietre si sono mossi. La carta delle ombre e la vista da cui è disegnata cambiano sempre insieme, se no lampeggiano
  ombre(gl) {
    if (!this.sporca || !this.rt || !this.id || (this.continua && this.n - this._ult < 2)) return; this.sporca = false; this._ult = this.n; if (this.vistaO) this.u.uOmbraM.value.copy(this.vistaO); const t = gl.getRenderTarget(), ac = gl.autoClear; gl.setRenderTarget(this.rt); gl.setClearColor(0xffffff, 1); gl.clear(true, true, false); if (this.alt > -0.03) gl.render(this.O, this.oc); gl.setRenderTarget(t); gl.autoClear = ac;
  }
  passo(dt, w, h, pix) {
    this.t += dt; this.n++; if (dt) this._avanza(dt); this.tn += dt * (this.corre ? 45 : 1); this.u.uTn.value = this.tn; if (this.scie) this.scie.visible = this.u.uScia.value > 0.01 && this.u.uBuio.value > 0.01; const u = this.u, c = this.cam; u.uT.value = this.t; if (c.aspect !== w / h) { c.aspect = w / h; } c.updateProjectionMatrix(); { const [x, y] = this.centro, E = c.projectionMatrix.elements; E[8] = -x; E[9] = -y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); u.uCentro.value.set(x, y); } c.updateMatrixWorld(true); const e = c.matrixWorld.elements; u.uOcchio.value.set(e[12], e[13], e[14]); u.uR.value.set(e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]); u.uInv.value.copy(u.uR.value).transpose(); u.uP.value.set(c.projectionMatrix.elements[0], c.projectionMatrix.elements[5]); u.uPix.value = pix; u.uFine.value = 2 / (c.projectionMatrix.elements[5] * h * pix);
    const f = this.fuoco * smoothstep(7 * DEG, -2 * DEG, this.alt) * (this.id && !this.vuole ? smoothstep(0.85, 1, this.stati[this.id].cresci) : 0); u.uFiamma.value = f; this.fiamme.visible = f > 0.01; for (let i = 0; i < 8; i++) { const q = this.fu && this.fu[i]; if (q && f > 0.01) { const g = 0.82 + 0.11 * Math.sin(this.t * 9.1 + i * 2.1) + 0.07 * Math.sin(this.t * 17.3 + i * 5.7); u.uF.value[i].set(q[0], q[1], q[2], q[3] * g * f * 0.33 * (0.35 + 0.65 * smoothstep(0, -8 * DEG, this.alt))); } else u.uF.value[i].set(0, -99, 0, 0); }
    const v = e[13] < 26; this.erba.visible = this.erba2.visible = this.fiori.visible = v;              // da più in alto i fili non si vedono: si abbassano fra 14 e 26 metri, poi non si disegnano più
  }
  libera() { this.rt?.dispose(); this.rt?.depthTexture?.dispose(); for (const S of [this.A, this.B, this.O]) S.traverse((o) => { o.geometry?.dispose(); if (o.material && !o.material._via) { o.material._via = true; o.material.dispose(); } }); for (const s of Object.values(this.stati)) s.mappa?.dispose(); for (const p of [...Object.values(this.pv || {}), ...Object.values(this.stati).map((q) => q.pe)]) { p.m.dispose(); p.o.dispose(); } this.tab?.dispose(); this.u.uOriz.value?.dispose(); }
}
export { guarda };
