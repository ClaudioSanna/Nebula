// Monte d'Accoddi com'era e com'è: la scena. Metri; x verso l'est dell'altare, y in alto, z verso la rampa (l'altare guarda 13° a ovest del sud, quindi −z è 13° a est del nord).
//  · cielo, Sole e ombre alla latitudine vera (40,79° N) e, per il passato, con le stelle spostate dalla precessione
//  · l'orizzonte è quello reale, calcolato dalle quote della Nurra (tools/kosmico/build_accoddi.py)
import * as THREE from 'three';
import { clamp, lerp, smoothstep, mulberry32, TAU, DEG } from './util.js';
import { aria, guarda, ARIA, N as NC } from './accoddiaria.js';
import { grande, rosso, oggi, dentroPianta, FUOCO, ALTEZZA, ROSSO, POSTI } from './accoddimodello.js';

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
  return s * 0.25; }
vec3 ambiente(vec3 n){ float s = n.y * 0.5 + 0.5; return mix(uRimbalzo, uSh0 + (uSh2 - uSh0 * 0.5) * n.y * 0.8 + uSh1 * dot(n.xz, uSoleAz) * 1.3, s); }
vec3 fuochi(vec3 p, vec3 n, float avv){ vec3 s = vec3(0.0); if (uF[0].w + uF[1].w <= 0.0) return s; for (int i = 0; i < 8; i++){ vec3 l = uF[i].xyz - p; float d2 = dot(l, l); s += vec3(1.0, 0.4, 0.11) * uF[i].w * max(0.0, dot(n, l) / sqrt(d2) * (1.0 - avv) + avv) / (d2 + 0.8); } return s; }
vec3 illumina(vec3 c, vec3 p, vec3 n, float ao, float omb, float avv){ float l = max(0.0, dot(n, uSole) * (1.0 - avv) + avv); return c * (uSoleC * l * omb + ambiente(n) * ao + fuochi(p, n, avv) * (0.3 + 0.7 * ao)); }
vec3 lontano(vec3 c, vec3 p){ vec3 d = p - uOcchio; float l = length(d); return aria(c, d / l, l); }`;

// ----------------------------------------------------------------------------------------------- le pietre (e legno, paglia, intonaci: li distingue il materiale)
const V_PIETRE = /* glsl */ `precision highp float; in vec3 aP; in vec4 aN, aA, aQ; uniform mat4 projectionMatrix, viewMatrix; uniform float uCresci, uAlto;
out vec3 vP, vN, vL; out vec4 vA; flat out int vM;
void main(){
  vM = int(aA.z * 255.0 + 0.5); vec3 q = aQ.xyz / 200.0, p = aP; vA = aA; vN = aN.xyz; vL = aP;
  if (uCresci < 1.0){                                              // l'altare si costruisce dal basso: ogni pietra scende al suo posto quando tocca a lei
    bool foglio = vM == 2 || vM == 9 || vM == 4 || vM == 11; float t = clamp(q.y / uAlto, 0.0, 1.15) * 0.72 + (foglio ? 0.1 : aA.y * 0.16), a = clamp((uCresci * 1.12 - t) / 0.12, 0.0, 1.0); a = a * a * (3.0 - 2.0 * a);
    if (foglio) p.y = mix(-0.6, p.y, a); else p = q + (p - q) * a + vec3(0.0, (1.0 - a) * (1.0 - a) * 2.5 * step(0.001, a), 0.0);
  }
  vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const F_PIETRE = /* glsl */ `${LUCE}
in vec3 vP, vN, vL; in vec4 vA; flat in int vM; layout(location = 0) out vec4 o; uniform float uEta, uTratti; uniform vec4 uTaglio; uniform vec4 uFori;
vec3 calcare(float r, vec4 a, vec4 b, vec4 k, vec3 n, float eta){
  vec3 c = mix(vec3(0.46, 0.385, 0.285), vec3(0.60, 0.54, 0.44), r); c = mix(c, vec3(0.62, 0.45, 0.29), smoothstep(0.55, 0.85, fract(r * 7.3)) * 0.4);          // il calcare della Nurra: crema, grigio, qualche faccia rosata di ferro
  c *= 0.80 + 0.5 * a.a; c = mix(c, c * vec3(0.42, 0.38, 0.34), smoothstep(0.42, 0.22, b.a) * 0.8);                                                         // i vuoti scuri della pietra
  float gr = smoothstep(0.42, 0.62, k.a + 0.16 * n.y + 0.1 * (r - 0.5)); c = mix(c, vec3(0.50, 0.49, 0.45) * (0.75 + 0.5 * b.a), gr * (0.25 + 0.5 * eta));    // licheni grigi e croste scure: più vecchia è la parete, più ce n'è
  c = mix(c, vec3(0.115, 0.11, 0.10), smoothstep(0.60, 0.76, 1.0 - a.a + 0.12 * n.y) * 0.55 * eta);
  c = mix(c, vec3(0.62, 0.40, 0.10), smoothstep(0.60, 0.72, a.a * 0.55 + k.a * 0.5 + 0.12 * n.y - 0.05) * 0.75 * eta * step(0.35, fract(r * 13.7)));             // il giallo aranciato (Caloplaca)
  return c;
}
void main(){
#ifdef TAGLIO
  if (vP.x > uTaglio.x && vP.z > uTaglio.y) discard;
#endif
  float r = vA.y, ao = vA.x, dist = length(vP - uOcchio); vec3 n = normalize(vN), sp = vL + r * vec3(3.7, 9.1, 5.3);
  if (vM == 2 || vM == 9 || vM == 11 || vM == 3 || vM == 4) sp = vL;
  vec4 a = texture(uRoccia, sp * 0.40), b = texture(uRoccia, sp * 1.7 + 0.31), k = texture(uRoccia, sp * 0.105 + 0.7); vec3 g = (a.rgb - 0.5) * 0.9 + (b.rgb - 0.5) * 1.25, c; float ru = 1.0, avv = 0.0; float vic = smoothstep(9.0, 2.0, dist); vec4 f = vec4(0.5);
  if (vic > 0.0){ f = texture(uRoccia, sp * 6.3); g += (f.rgb - 0.5) * vic; }
  if (vM <= 1 || vM == 8){ c = calcare(r, a, b, k, n, vM == 1 ? uEta * 0.75 : uEta); if (vM == 8) c = mix(c, vec3(0.60, 0.57, 0.50) * (0.7 + 0.6 * b.a), 0.45); ao *= 0.72 + 0.5 * a.a; ru = 1.15;
    if (vM == 8 && uFori.w > 0.0){                                 // i sette fori sul bordo della grande tavola e le coppelle
      vec2 q = (vL.xz - uFori.xy); float an = atan(q.y, q.x), R = length(q); float buco = 0.0; for (int i = 0; i < 7; i++){ float t = 0.4 + float(i) * 0.83; buco = max(buco, smoothstep(0.075, 0.045, length(q - vec2(cos(t), sin(t)) * (1.22 + 0.06 * sin(float(i) * 2.4))))); } for (int i = 0; i < 9; i++){ float t = float(i) * 2.4; buco = max(buco, 0.6 * smoothstep(0.06, 0.03, length(q - vec2(cos(t), sin(t)) * 0.32 * sqrt(float(i))))); }
      if (R < 1.9 && n.y > 0.6) { c *= 1.0 - 0.85 * buco; ao *= 1.0 - 0.8 * buco; } } }
  else if (vM == 2){ c = mix(vec3(0.33, 0.235, 0.145), vec3(0.50, 0.41, 0.29), smoothstep(0.3, 0.72, a.a * 0.6 + k.a * 0.4)); c = mix(c, vec3(0.60, 0.53, 0.42), smoothstep(0.60, 0.74, b.a) * 0.6); ru = 0.7; }          // terra battuta e scaglie di calcare
  else if (vM == 3){ float u = smoothstep(0.24, 0.40, a.a * 0.5 + k.a * 0.5 + 0.10 * (b.a - 0.5)); c = mix(calcare(r, a, b, k, n, 0.1) * 0.95, vec3(0.40, 0.085, 0.038) * (0.72 + 0.62 * k.a) * (0.85 + 0.3 * b.a), u); ru = mix(1.0, 0.35, u); }    // intonaco d'ocra rossa, qua e là caduto
  else if (vM == 4){ c = mix(vec3(0.55, 0.36, 0.13), vec3(0.66, 0.48, 0.22), k.a) * (0.78 + 0.4 * a.a); c = mix(c, vec3(0.42, 0.13, 0.06), smoothstep(0.6, 0.75, k.a * 0.6 + a.a * 0.4) * 0.5); ru = 0.45; }
  else if (vM == 5){ c = mix(vec3(0.20, 0.135, 0.08), vec3(0.34, 0.25, 0.16), r) * (0.6 + 0.8 * texture(uRoccia, vec3(vL.xz * 5.0, vL.y * 0.5) + r).a); ru = 0.5; }
  else if (vM == 6){ vec3 cr = normalize(vec3(n.z, 0.0, -n.x) + 1e-4); float u = dot(vL, cr); vec4 s = texture(uRoccia, cr * u * 3.2 + (vL - cr * u) * 0.32 + r), s2 = texture(uRoccia, cr * u * 9.0 + (vL - cr * u) * 0.9); c = mix(vec3(0.25, 0.18, 0.095), vec3(0.47, 0.365, 0.20), clamp(r * 0.7 + (s.a - 0.4), 0.0, 1.0)) * (0.62 + 0.45 * s.a + 0.35 * s2.a); c = mix(c, vec3(0.30, 0.285, 0.25) * (0.5 + s.a), 0.35 * smoothstep(0.35, 0.65, k.a)); g = (cr * (s.r - 0.5) + cr * (s2.r - 0.5)) * 1.4; ru = 0.8; avv = 0.06; }
  else if (vM == 7){ c = mix(vec3(0.30, 0.15, 0.115), vec3(0.42, 0.26, 0.20), a.a) * (0.75 + 0.5 * b.a); ru = 0.9; }
  else if (vM == 9){ float e = smoothstep(0.40, 0.60, k.a * 0.55 + a.a * 0.45); c = mix(vec3(0.27, 0.195, 0.115), mix(vec3(0.115, 0.165, 0.035), vec3(0.20, 0.215, 0.06), b.a), e); c = mix(c, vec3(0.42, 0.37, 0.27), smoothstep(0.68, 0.78, b.a) * 0.5); ru = 0.9; avv = 0.1 * e; }
  else if (vM == 10){                                              // il cuore dell'altare: cassoni di muretti riempiti a strati di terra, pietre e calcare sbriciolato
    vec2 q = vec2(abs(n.x) > 0.5 ? vL.z : vL.x, vL.y); float st = q.y * 1.9 + 0.5 * (k.a - 0.5) * 3.0 + a.a, id = floor(st), h = fract(sin(id * 91.7) * 437.5); c = h < 0.35 ? vec3(0.27, 0.18, 0.105) : h < 0.7 ? vec3(0.44, 0.355, 0.24) : vec3(0.60, 0.54, 0.44); c *= 0.72 + 0.55 * b.a; float mu = smoothstep(0.32, 0.22, abs(fract(q.x / 3.1 + 0.2) - 0.5) * 3.1); c = mix(c, calcare(fract(id * 0.37), a, b, k, n, 0.0), mu * 0.85); ru = 1.4; ao *= 0.85; }
  else { c = mix(vec3(0.42, 0.315, 0.20), vec3(0.54, 0.43, 0.295), k.a) * (0.72 + 0.5 * a.a); c = mix(c, vec3(0.30, 0.215, 0.13), smoothstep(0.32, 0.22, b.a) * 0.5); ru = 0.6; }
  n = normalize(n - (g - n * dot(g, n)) * ru * (0.35 + 0.65 * smoothstep(120.0, 12.0, dist)));
  o = vec4(lontano(illumina(c, vP, n, ao, ombra(vP, normalize(vN)), avv), vP), 1.0);
}`;
const F_BUIO = /* glsl */ `precision highp float; layout(location = 0) out vec4 o; void main(){ o = vec4(1.0); }`;
const F_BUIO_T = /* glsl */ `precision highp float; in vec3 vP; uniform vec4 uTaglio; layout(location = 0) out vec4 o; void main(){ if (vP.x > uTaglio.x && vP.z > uTaglio.y) discard; o = vec4(1.0); }`;

// ----------------------------------------------------------------------------------------------- il suolo
const SUOLO = /* glsl */ `uniform sampler2D uMappa; uniform float uCampi;
vec4 mappa(vec2 p){ return texture(uMappa, p / 220.0 + 0.5); }                  // R erba, G quanto cielo vede il suolo, B terra calpestata
vec3 suolo(vec3 p, float dist, out float erba, out vec3 g){
  vec4 k = texture(uRoccia, vec3(p.x, 3.0, p.z) * 0.021), a = texture(uRoccia, vec3(p.x, 9.0, p.z) * 0.13), b = texture(uRoccia, vec3(p.x, 5.0, p.z) * 0.9), w = texture(uRoccia, vec3(p.x, 1.0, p.z) * 0.0037); vec4 m = max(abs(p.x), abs(p.z)) < 109.0 ? mappa(p.xz) : vec4(1.0, 1.0, 0.0, 0.0);
  float te = clamp(m.b + 0.35 * (a.a - 0.5) * step(0.02, m.b) + smoothstep(0.69, 0.8, a.a * 0.5 + k.a * 0.5) * 0.7, 0.0, 1.0);
  vec3 v = mix(vec3(0.075, 0.115, 0.022), vec3(0.165, 0.185, 0.045), smoothstep(0.3, 0.7, k.a * 0.6 + a.a * 0.4)); v = mix(v, vec3(0.27, 0.235, 0.085), smoothstep(0.52, 0.72, w.a * 0.5 + k.a * 0.5) * 0.7);      // prati verdi e gialli
  float mac = smoothstep(0.50, 0.62, w.a * 0.55 + k.a * 0.45) * smoothstep(60.0, 190.0, length(p.xz)); v = mix(v, vec3(0.035, 0.055, 0.02) * (0.6 + 0.9 * a.a), mac * (1.0 - uCampi * 0.55));                                     // la macchia, più lontano
  if (uCampi > 0.0){                                               // oggi: i campi della Nurra, uno diverso dall'altro
    vec2 q = p.xz * mat2(0.94, 0.34, -0.34, 0.94) / vec2(170.0, 118.0) + 0.12 * (w.rg - 0.5), i = floor(q), f = fract(q); float h = fract(sin(dot(i, vec2(12.99, 78.2))) * 43758.5), s = smoothstep(0.03, 0.0, min(min(f.x, 1.0 - f.x) * 1.4, min(f.y, 1.0 - f.y))); vec3 cc = h < 0.35 ? vec3(0.10, 0.16, 0.03) : h < 0.6 ? vec3(0.17, 0.20, 0.05) : h < 0.82 ? vec3(0.33, 0.27, 0.11) : vec3(0.21, 0.145, 0.085); cc *= 0.8 + 0.4 * a.a; cc = mix(cc, vec3(0.035, 0.06, 0.018), s); v = mix(v, cc, uCampi * smoothstep(70.0, 130.0, length(p.xz - vec2(0.0, -10.0)))); }
  vec3 t = mix(vec3(0.27, 0.19, 0.11), vec3(0.44, 0.345, 0.225), a.a); t = mix(t, vec3(0.55, 0.48, 0.37), smoothstep(0.64, 0.74, b.a) * 0.55); erba = (1.0 - te) * m.r; vec3 c = mix(t, v, smoothstep(0.25, 0.75, 1.0 - te)); c *= mix(1.0, 0.62 + 0.75 * b.a, smoothstep(70.0, 12.0, dist)); g = ((b.rgb - 0.5) * 1.1 * smoothstep(60.0, 8.0, dist) + (a.rgb - 0.5) * 0.9 + (k.rgb - 0.5) * 0.5) * vec3(1.0, 0.0, 1.0); return c; }`;
const V_SUOLO = /* glsl */ `precision highp float; in vec3 aP; in vec3 aN; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP, vN; void main(){ vP = aP; vN = aN; gl_Position = projectionMatrix * viewMatrix * vec4(aP, 1.0); }`;
const F_SUOLO = /* glsl */ `${LUCE}
${SUOLO}
in vec3 vP, vN; layout(location = 0) out vec4 o;
void main(){ float dist = length(vP - uOcchio), e; vec3 g, n = normalize(vN), c = suolo(vP, dist, e, g); float ao = max(abs(vP.x), abs(vP.z)) < 109.0 ? mappa(vP.xz).g : 1.0; n = normalize(n - g * 0.75); o = vec4(lontano(illumina(c, vP, n, ao, ombra(vP, vec3(0.0, 1.0, 0.0)), 0.05 * e), vP), 1.0); }`;

// i ciuffi d'erba seguono chi guarda: sono sempre gli stessi, disposti a scacchiera infinita, e si abbassano con dolcezza lontano (niente cose che appaiono di colpo)
const V_ERBA = /* glsl */ `${LUCE}
${SUOLO}
in vec3 aFilo; in vec4 aCiuffo; uniform mat4 projectionMatrix, viewMatrix; uniform float uLato, uFiori; out vec3 vC; out float vFiore;
void main(){
  vec2 x = mod(aCiuffo.xy * uLato - uOcchio.xz, uLato) - uLato * 0.5 + uOcchio.xz; vec3 p = vec3(x.x, 0.0, x.y); float d = length(p - uOcchio), e; vec3 g, c = suolo(p, d, e, g); vec4 m = max(abs(x.x), abs(x.y)) < 109.0 ? mappa(x) : vec4(1.0);
  float f = smoothstep(uLato * 0.5, uLato * 0.30, length(x - uOcchio.xz)) * smoothstep(0.25, 0.7, e), al = (0.10 + 0.17 * aCiuffo.z * aCiuffo.z) * f, an = aCiuffo.w * 6.2832 + aFilo.x * 2.4; bool fio = uFiori > 0.0 && aCiuffo.z > 0.86 && aFilo.z < 1.5; vFiore = 0.0;
  float ve = sin(uT * 1.6 + x.x * 0.35 + x.y * 0.22) * 0.5 + sin(uT * 2.7 + x.x * 0.9) * 0.25; vec2 dir = vec2(cos(an), sin(an)); float s = aFilo.y, la = (0.010 + 0.0012 * d) * (1.0 - s * s) * aFilo.z; vec2 fuori = dir * (0.03 + 0.55 * al * s * s) + vec2(-dir.y, dir.x) * la + vec2(0.10, 0.06) * ve * s * s * al * 2.0;
  p.xz += fuori; p.y += al * s * (1.0 - 0.25 * s); if (f < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  c = mix(c * 0.55, mix(c * 1.7, vec3(0.20, 0.23, 0.05), 0.35), s) * (0.8 + 0.4 * aCiuffo.z); vec3 n = normalize(vec3(dir.x * 0.5, 1.0, dir.y * 0.5)); float tr = pow(max(0.0, dot(normalize(p - uOcchio), uSole)), 3.0) * 0.8 * s; vec3 l = illumina(c, p, n, m.g * (0.55 + 0.45 * s), ombra(p, vec3(0.0, 1.0, 0.0)), 0.25 + tr * 0.3) + c * uSoleC * tr * ombra(p, vec3(0.0, 1.0, 0.0));
  vC = lontano(l, p); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const F_ERBA = /* glsl */ `precision highp float; in vec3 vC; layout(location = 0) out vec4 o; void main(){ o = vec4(vC, 1.0); }`;
const V_FIORI = /* glsl */ `${LUCE}
${SUOLO}
in vec2 aCorner; in vec4 aCiuffo; uniform mat4 projectionMatrix, viewMatrix; uniform float uLato; out vec2 vU; out vec3 vL2; out float vTipo;
void main(){
  vec2 x = mod(aCiuffo.xy * uLato - uOcchio.xz, uLato) - uLato * 0.5 + uOcchio.xz; vec3 p = vec3(x.x, 0.0, x.y); float d = length(p - uOcchio), e; vec3 g, c = suolo(p, d, e, g); vec4 k = texture(uRoccia, vec3(x.x, 4.0, x.y) * 0.05);
  float f = smoothstep(uLato * 0.5, uLato * 0.36, length(x - uOcchio.xz)) * smoothstep(0.45, 0.8, e) * smoothstep(0.42, 0.56, k.a + 0.12 * (aCiuffo.z - 0.5)); vTipo = aCiuffo.w; vU = aCorner; float ta = (aCiuffo.w > 0.93 ? 0.035 : 0.021) * f * (1.0 + 0.012 * d), ve = sin(uT * 1.6 + x.x * 0.35 + x.y * 0.22) * 0.02;
  p.y = 0.10 + 0.12 * aCiuffo.z; p.x += ve; vec3 v = normalize(uOcchio - p), n = normalize(vec3(0.25 * sin(aCiuffo.z * 40.0), 1.0, 0.25 * cos(aCiuffo.z * 40.0)) + v * 0.55), u = normalize(cross(n, vec3(0.3, 0.1, 1.0))), w = cross(n, u); p += (u * aCorner.x + w * aCorner.y) * ta;
  vL2 = uSoleC * max(0.15, dot(n, uSole)) * ombra(p, vec3(0.0, 1.0, 0.0)) + ambiente(n) + fuochi(p, n, 0.2); gl_Position = f < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const F_FIORI = /* glsl */ `precision highp float; in vec2 vU; in vec3 vL2; in float vTipo; layout(location = 0) out vec4 o;
void main(){ float r = length(vU), a = atan(vU.y, vU.x); bool pap = vTipo > 0.93, gia = vTipo > 0.70 && !pap; float b = pap ? 0.95 : 0.78 + 0.2 * abs(sin(a * 5.5)); if (r > b) discard; vec3 c = pap ? mix(vec3(0.62, 0.025, 0.012), vec3(0.05, 0.01, 0.01), smoothstep(0.35, 0.2, r)) : gia ? vec3(0.78, 0.55, 0.03) : r < 0.32 ? vec3(0.85, 0.55, 0.04) : vec3(0.82, 0.80, 0.76); o = vec4(c * vL2, 1.0); }`;

// ----------------------------------------------------------------------------------------------- il cielo, con l'orizzonte vero e le nuvole
const V_CIELO = /* glsl */ `precision highp float; in vec2 aCorner; uniform mat3 uR; uniform vec2 uP; out vec3 vDir; void main(){ vDir = uR * vec3(aCorner / uP, -1.0); gl_Position = vec4(aCorner, 0.0, 1.0); }`;
const F_CIELO = /* glsl */ `precision highp float; precision highp int; precision highp sampler3D;
${ARIA}
in vec3 vDir; layout(location = 0) out vec4 o; uniform sampler3D uRoccia, uNubi; uniform sampler2D uOriz; uniform vec3 uSoleC, uSh0, uSh1, uSh2, uRimbalzo; uniform float uT, uNuvole, uBuio, uCampi, uVia; uniform mat3 uGal;
#define TAU 6.2831853
float nube(vec2 p){ vec4 a = texture(uNubi, vec3(p * 0.11, 0.2 + uT * 0.0008)), b = texture(uNubi, vec3(p * 0.37 + 0.3, 0.6)), c = texture(uNubi, vec3(p * 1.3, 0.1)); return a.r * 0.62 + b.r * 0.27 + c.r * 0.11; }
vec3 lattea(vec3 d){                                               // la Via Lattea, nelle sue coordinate: il rigonfiamento, le nubi di stelle, la grande fenditura scura
  vec3 g = uGal * d; float l = atan(g.y, g.x), b = asin(clamp(g.z, -1.0, 1.0)); vec4 a = texture(uNubi, g * 0.9 + 0.2), c = texture(uNubi, g * 2.7 + 0.5), e = texture(uNubi, g * 7.0); float cl = 0.5 + 0.5 * cos(l), la = 0.10 + 0.10 * cl * cl, st = exp(-pow(abs(b) / la, 1.35)) * (0.22 + 0.9 * pow(cl, 3.0)) + 1.0 * exp(-(b * b / 0.030 + l * l / 0.10));
  float po = exp(-pow((b - 0.018 * sin(l * 3.0) - 0.05 * (a.g - 0.5)) / (0.030 + 0.045 * cl * a.r), 2.0)) * smoothstep(0.25, 0.65, c.g * 0.6 + a.r * 0.5) * (0.35 + 0.75 * cl); st *= (0.55 + 0.9 * c.r) * (0.75 + 0.5 * e.r); return (mix(vec3(0.62, 0.72, 1.0), vec3(1.0, 0.80, 0.56), smoothstep(0.35, 1.0, cl) * exp(-abs(b) * 3.0)) * st * (1.0 - 0.88 * clamp(po, 0.0, 1.0))); }
void main(){
  vec3 d = normalize(vDir), c = cielo(d, 6.0); float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578, az = atan(-d.z, d.x);     // az: angolo in pianta; l'azimut vero è 193 − 90 − az
  if (uBuio > 0.001){ float ext = exp(-0.22 / max(0.03, d.y + 0.02)); c += lattea(d) * uVia * uBuio * ext; }
  float sd = dot(d, uSole), disco = smoothstep(cos(0.0056), cos(0.0044), sd); c += uSoleC * 60.0 * disco * smoothstep(-0.02, 0.02, d.y);
  if (d.y > 0.004 && uNuvole > 0.0){                               // nuvole basse e sparse, illuminate dal Sole di quell'ora
    vec2 p = d.xz / (d.y + 0.07) * 2.6 + vec2(uT * 0.004, uT * 0.0015); float n = nube(p), k = smoothstep(0.70 - 0.22 * uNuvole, 0.90 - 0.16 * uNuvole, n); float m = nube(p + uSoleAz * 0.35), lu = clamp(0.62 + (n - m) * 3.2, 0.1, 1.25), q = k * smoothstep(0.004, 0.10, d.y) * 0.92;
    vec3 s = uSoleC * (0.55 * lu + 1.1 * pow(max(0.0, sd), 24.0) * (1.0 - k)) * 1.25 + (uSh0 * 1.15 + uRimbalzo * 0.3) + uNotte * 2.0; s = mix(cielo(normalize(vec3(d.x, max(d.y, 0.02), d.z)), 1.6), s, smoothstep(0.02, 0.28, d.y) * 0.75 + 0.2); c = mix(c, s, q); }
  if (el < 1.95){                                                  // il profilo vero delle colline attorno all'altare
    float A = fract((103.0 - az * 57.29578) / 360.0), v = clamp((1.9 - el) / 2.4, 0.0, 1.0) * 0.98958 + 0.005208; vec3 a = textureLod(uOriz, vec2(A, v * 0.5), 0.0).rgb, b = textureLod(uOriz, vec2(A, v * 0.5 + 0.5), 0.0).rgb;
    if (b.r > 0.003){ float D = 1500.0 * exp(a.r * 4.98840); vec2 en = (a.gb - 0.50196); vec3 n = normalize(vec3(-(en.x * 0.97437 - en.y * 0.22495) * 1.6, 1.0, (en.x * 0.22495 + en.y * 0.97437) * 1.6)); vec3 P = vec3(d.x, 0.0, d.z) * D; vec4 k = texture(uRoccia, P * 0.0009 + 0.3), h = texture(uRoccia, P * 0.0052);
      vec3 t = mix(vec3(0.055, 0.075, 0.03), vec3(0.17, 0.17, 0.065), smoothstep(0.42, 0.6, k.a * 0.6 + h.a * 0.4)); t = mix(t, vec3(0.09, 0.085, 0.055), b.b * 0.8); vec3 lz = t * (uSoleC * max(0.0, dot(n, uSole)) + mix(uRimbalzo, uSh0 * 1.2, 0.5 + 0.5 * n.y));
      vec3 r = reflect(d, normalize(vec3(0.0, 1.0, 0.0) + (h.rgb - 0.5) * 0.12)); r.y = abs(r.y) + 0.03; vec3 mare = cielo(normalize(r), 1.5) * 0.55 + vec3(0.004, 0.012, 0.018) * uLume; lz = mix(lz, mare, smoothstep(0.35, 0.65, b.g)); c = mix(c, aria(lz, d, D * 0.9), smoothstep(0.08, 0.92, b.r)); } }
  o = vec4(c, 1.0);
}`;
const V_STELLE = /* glsl */ `precision highp float; in vec3 aP; in vec4 aC; uniform mat4 projectionMatrix; uniform mat3 uInv, uCiel; uniform float uPix, uBuio; out vec3 vC; out float vR;
void main(){ vec3 d = uCiel * aP; float ext = exp(-0.20 / max(0.035, d.y + 0.015)) / exp(-0.20); vec3 v = uInv * d; gl_Position = projectionMatrix * vec4(v * 100.0, 1.0); float f = aC.w * ext * uBuio * smoothstep(-0.004, 0.012, d.y), s = clamp(1.7 * pow(f, 0.30), 0.0, 5.5) * uPix; vR = max(s, 1.6 * uPix); gl_PointSize = vR; vC = mix(aC.rgb, vec3(1.0, 0.75, 0.5), clamp(0.4 - d.y * 2.0, 0.0, 0.4)) * f / (vR * vR) * uPix * uPix * 5.0; if (f < 0.0015) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const F_STELLE = /* glsl */ `precision highp float; in vec3 vC; in float vR; layout(location = 0) out vec4 o; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float g = exp(-r * r * 5.0) * smoothstep(1.0, 0.7, r); o = vec4(vC * g * 2.2, 1.0); }`;

// ----------------------------------------------------------------------------------------------- fiamme, scintille e fumo
const V_FUOCO = /* glsl */ `precision highp float; in vec2 aCorner; in vec4 aF; in vec4 aG; uniform mat4 projectionMatrix, viewMatrix; uniform float uT, uFiamma; out vec2 vU; out vec4 vG; out float vF;
void main(){ vU = aCorner; vG = aG; vF = uFiamma; vec4 p = viewMatrix * vec4(aF.xyz, 1.0); vec2 q = aCorner * vec2(aF.w * 0.62, aF.w);
  if (aG.x > 1.5){ float t = fract(uT * (0.05 + 0.03 * aG.y) + aG.z); p = viewMatrix * vec4(aF.xyz + vec3(1.6 * t * t * 3.0 + 0.4 * sin(t * 9.0 + aG.z * 20.0), 0.6 + t * 9.0, -0.6 * t), 1.0); q = aCorner * aF.w * (0.5 + 2.4 * t); vG.w = t; }
  else if (aG.x > 0.5){ float t = fract(uT * (0.25 + 0.2 * aG.y) + aG.z); p = viewMatrix * vec4(aF.xyz + vec3(sin(t * 7.0 + aG.z * 40.0) * 0.5 * t + 1.2 * t * t, 0.3 + t * (2.0 + 2.6 * aG.y), cos(t * 5.0 + aG.w * 40.0) * 0.5 * t), 1.0); q = aCorner * max(0.016, -p.z * 0.0011); vG.w = t; }
  else q.y += aF.w * 0.72; p.xy += q; gl_Position = projectionMatrix * p; }`;
const F_FUOCO = /* glsl */ `precision highp float; precision highp sampler3D; in vec2 vU; in vec4 vG; in float vF; layout(location = 0) out vec4 o; uniform float uT; uniform sampler3D uNubi; uniform vec3 uSh0;
void main(){
  if (vG.x > 1.5){ float r = length(vU), n = texture(uNubi, vec3(vU * 0.22 + vG.z, uT * 0.03 + vG.y)).r, t = vG.w, a = smoothstep(1.0, 0.1, r + 0.45 * (0.6 - n)) * smoothstep(0.0, 0.12, t) * (1.0 - t) * 0.15 * vF; vec3 c = uSh0 * 0.9 + vec3(1.0, 0.36, 0.1) * 0.35 * exp(-t * 7.0) * vF; o = vec4(c * a, a); return; }
  if (vG.x > 0.5){ float r = length(vU), t = vG.w; o = vec4(vec3(1.0, 0.42, 0.1) * 5.0 * smoothstep(1.0, 0.0, r) * (1.0 - t) * smoothstep(0.0, 0.05, t) * vF, 0.0); return; }
  float y = vU.y * 0.5 + 0.5, s = vG.y * 17.0; vec3 q = vec3(vU.x * 0.30 + s, y * 0.34 - uT * (0.55 + 0.2 * vG.z), s + uT * 0.12); float n = texture(uNubi, q).r, m = texture(uNubi, q * 2.3 + 0.4).r, x = vU.x + (n - 0.62) * 1.5 * y + (m - 0.62) * 0.6 * y; float w = mix(0.62, 0.05, pow(y, 0.8)) * smoothstep(-0.02, 0.14, y), f = smoothstep(w, w * 0.25, abs(x)) * smoothstep(1.0, 0.55, y + (0.62 - m) * 0.7);
  vec3 c = mix(vec3(1.0, 0.16, 0.015), vec3(1.0, 0.62, 0.17), smoothstep(0.15, 0.85, f * (1.15 - y))) ; o = vec4(c * f * (1.2 + 5.5 * f * (1.0 - y)) * vF * (0.9 + 0.1 * vG.w), f * 0.25 * vF); }`;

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
    this.q = qualita; this.A = new THREE.Scene(); this.B = new THREE.Scene(); this.O = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 0.5, 0.25, 7000); this.stati = {}; this.t = 0; this.anno = -2800; this.stagione = 35; this.ora = 18; this.fuoco = 0; this.vento = 1;
    const u = this.u = { uCielo: sc(null), uSole: sc(v3(0, 1, 0)), uSoleAz: sc(new THREE.Vector2(0, 1)), uLume: sc(1), uNotte: sc(v3()), uOcchio: sc(v3()), uSoleC: sc(v3()), uSh0: sc(v3()), uSh1: sc(v3()), uSh2: sc(v3()), uRimbalzo: sc(v3()), uOmbraM: sc(new THREE.Matrix4()), uOmbra: sc(null), uOmbraP: sc(1 / 2048), uT: sc(0), uF: sc(Array.from({ length: 8 }, () => new THREE.Vector4())), uRoccia: sc(null), uNubi: sc(null),
      uCresci: sc(1), uAlto: sc(ALTEZZA), uEta: sc(0.35), uTratti: sc(0), uTaglio: sc(new THREE.Vector4(99, 99, 0, 0)), uFori: sc(new THREE.Vector4(POSTI.tavola[0], -POSTI.tavola[1], 0, 1)), uMappa: sc(null), uCampi: sc(0), uLato: sc(46), uFiori: sc(1), uFiamma: sc(0),
      uR: sc(new THREE.Matrix3()), uInv: sc(new THREE.Matrix3()), uP: sc(new THREE.Vector2(1, 1)), uOriz: sc(null), uNuvole: sc(0.55), uBuio: sc(0), uVia: sc(0.05), uGal: sc(new THREE.Matrix3()), uCiel: sc(new THREE.Matrix3()), uPix: sc(1) };
    this.tab = new THREE.DataTexture(new Float32Array(NC * NC * 2 * 4), NC, NC * 2, THREE.RGBAFormat, THREE.FloatType); this.tab.minFilter = this.tab.magFilter = THREE.LinearFilter; u.uCielo.value = this.tab;
  }
  _mat(v, f, o = {}) { return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: this.u, ...o }); }

  // tutto ciò che non dipende dall'epoca: a pezzetti, così l'app resta fluida
  *prepara({ stelle = null, orizzonte = null, rilievo = null, nubi, tinta }) {
    const u = this.u; { const g = roccia(); let r; while (!(r = g.next()).done) yield; u.uRoccia.value = r.value; } { let r; while (!(r = nubi.next()).done) yield; u.uNubi.value = r.value; }
    const P = OMB[this.q] || 2048, rt = this.rt = new THREE.WebGLRenderTarget(P, P, { depthBuffer: true, stencilBuffer: false, generateMipmaps: false, format: THREE.RedFormat, type: THREE.UnsignedByteType }); rt.depthTexture = new THREE.DepthTexture(P, P, THREE.UnsignedIntType); rt.depthTexture.compareFunction = THREE.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter; u.uOmbra.value = rt.depthTexture; u.uOmbraP.value = 1 / P; this.oc = new THREE.OrthographicCamera(-54, 54, 54, -54, 5, 460);
    this.mP = this._mat(V_PIETRE, F_PIETRE); this.mPT = this._mat(V_PIETRE, F_PIETRE, { defines: { TAGLIO: 1 }, side: THREE.DoubleSide }); this.mO = this._mat(V_PIETRE, F_BUIO, { polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3 }); this.mOT = this._mat(V_PIETRE, F_BUIO_T, { polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3 }); yield;
    this._cielo(orizzonte, stelle, tinta); yield; this._suolo(rilievo); yield; this._erba(); yield; this._fuochi(); this._mappe = {};
  }
  _cielo(oriz, stelle, tinta) {
    const g = new THREE.BufferGeometry(); attr(g, 'aCorner', new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2); g.setAttribute('position', g.getAttribute('aCorner')); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = LUNGI; if (oriz) { oriz.wrapS = THREE.RepeatWrapping; oriz.minFilter = oriz.magFilter = THREE.LinearFilter; oriz.generateMipmaps = false; oriz.flipY = false; oriz.colorSpace = THREE.NoColorSpace; oriz.needsUpdate = true; this.u.uOriz.value = oriz; }
    const m = new THREE.Mesh(g, this._mat(V_CIELO, F_CIELO, { depthTest: false, depthWrite: false })); m.frustumCulled = false; this.A.add(m);
    if (stelle) {                                                  // le stelle vere più luminose di 6,4, portate all'anno giusto (moto proprio e precessione)
      const f = stelle, n = f.length / 8, P = [], C = [], an = this.anno - 2000; for (let i = 0; i < n; i++) { const o = i * 8, x = f[o] + f[o + 3] * an, y = f[o + 1] + f[o + 4] * an, z = f[o + 2] + f[o + 5] * an, d = Math.hypot(x, y, z); if (d < 1e-3) continue; const mag = f[o + 6] + 5 * Math.log10(d / 10); if (!(mag < 6.4)) continue; P.push(x / d, y / d, z / d); const c = tinta(f[o + 7]), k = Math.max(...c); C.push(c[0] / k, c[1] / k, c[2] / k, 10 ** (-0.4 * mag)); }
      const s = new THREE.BufferGeometry(); attr(s, 'aP', new Float32Array(P), 3); attr(s, 'aC', new Float32Array(C), 4); s.setAttribute('position', s.getAttribute('aP')); s.boundingSphere = LUNGI; this.stelle = new THREE.Points(s, this._mat(V_STELLE, F_STELLE, { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); this.stelle.frustumCulled = false; this.stelle.renderOrder = 2; this.A.add(this.stelle); }
  }
  // quota del suolo in un punto della scena (rispetto all'altare): piana qui attorno, poi il rilievo vero
  quota(x, z) { const d = Math.hypot(x, z), k = smoothstep(55, 170, d); if (!k || !this.ril) return 0; const e = 0.97437 * x - 0.22495 * z, n = -0.22495 * x - 0.97437 * z, N = 129, a = clamp((e / 4800 + 0.5) * (N - 1), 0, N - 1.001), b = clamp((0.5 - n / 4800) * (N - 1), 0, N - 1.001), i = a | 0, j = b | 0, f = a - i, g = b - j, q = (X, Y) => this.ril[Y * N + X]; return k * lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), g); }
  _suolo(ril) {
    this.ril = ril; const NR = 84, NA = 120, P = new Float32Array((NR + 1) * NA * 3), V = new Float32Array((NR + 1) * NA * 3), I = []; const R = (k) => 2.2 * (1.0875 ** k - 1) / 0.0875;
    for (let k = 0; k <= NR; k++) for (let a = 0; a < NA; a++) { const r = Math.min(2380, R(k)), t = a / NA * TAU, x = Math.cos(t) * r, z = Math.sin(t) * r - 6, o = ((k * NA) + a) * 3, h = this.quota(x, z), e = 0.6 + r * 0.02, dx = (this.quota(x + e, z) - this.quota(x - e, z)) / (2 * e), dz = (this.quota(x, z + e) - this.quota(x, z - e)) / (2 * e), l = 1 / Math.hypot(dx, 1, dz); P[o] = x; P[o + 1] = h - 0.02; P[o + 2] = z; V[o] = -dx * l; V[o + 1] = l; V[o + 2] = -dz * l; if (k < NR) { const b = (a + 1) % NA, p = k * NA + a, q = k * NA + b, s = p + NA, w = q + NA; I.push(p, q, s, q, w, s); } }
    const g = new THREE.BufferGeometry(); attr(g, 'aP', P, 3); attr(g, 'aN', V, 3); g.setAttribute('position', g.getAttribute('aP')); g.setIndex(I); g.boundingSphere = LUNGI; const m = new THREE.Mesh(g, this._mat(V_SUOLO, F_SUOLO)); m.frustumCulled = false; m.renderOrder = 5; this.B.add(m); this.suolo = m;
  }
  _erba() {
    const n = CIUFFI[this.q] || 7000, rnd = mulberry32(3), c = new Float32Array(n * 4).map(rnd), F = [], I = []; for (let b = 0; b < 6; b++) { const v = F.length / 3; F.push(b, 0, -1, b, 0, 1, b, 0.55, -1, b, 0.55, 1, b, 1, 0); I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4); }
    const g = new THREE.InstancedBufferGeometry(); attr(g, 'aFilo', new Float32Array(F), 3); g.setAttribute('position', g.getAttribute('aFilo')); g.setIndex(I); g.setAttribute('aCiuffo', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n; g.boundingSphere = LUNGI; this.erba = new THREE.Mesh(g, this._mat(V_ERBA, F_ERBA, { side: THREE.DoubleSide })); this.erba.frustumCulled = false; this.erba.renderOrder = 6; this.B.add(this.erba);
    const nf = n * 0.45 | 0, f = new THREE.InstancedBufferGeometry(); attr(f, 'aCorner', new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2); f.setAttribute('position', f.getAttribute('aCorner')); f.setIndex([0, 1, 2, 0, 2, 3]); f.setAttribute('aCiuffo', new THREE.InstancedBufferAttribute(new Float32Array(nf * 4).map(rnd), 4)); f.instanceCount = nf; f.boundingSphere = LUNGI; this.fiori = new THREE.Mesh(f, this._mat(V_FIORI, F_FIORI, { side: THREE.DoubleSide })); this.fiori.frustumCulled = false; this.fiori.renderOrder = 7; this.B.add(this.fiori);
  }
  _fuochi() { const g = new THREE.InstancedBufferGeometry(); attr(g, 'aCorner', new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2); g.setAttribute('position', g.getAttribute('aCorner')); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(200 * 4), 4)); g.setAttribute('aG', new THREE.InstancedBufferAttribute(new Float32Array(200 * 4), 4)); g.instanceCount = 0; g.boundingSphere = LUNGI; this.fiamme = new THREE.Mesh(g, this._mat(V_FUOCO, F_FUOCO, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.fiamme.frustumCulled = false; this.fiamme.renderOrder = 20; this.fiamme.visible = false; this.B.add(this.fiamme); }

  // le pietre di un'epoca: si posano la prima volta che servono, a pezzetti
  *costruisci(id) {
    if (this.stati[id]) return this.stati[id]; const dett = DETT[this.q] || 0.72, gen = { grande, rosso, oggi, basso: rosso }[id]({ dett, basso: id === 'basso' }); let r; while (!(r = gen.next()).done) yield; const s = r.value;
    const maglia = (c, tetto) => { const g = new THREE.BufferGeometry(); attr(g, 'aP', c.P, 3); attr(g, 'aN', c.N, 4, true); attr(g, 'aA', c.A, 4, true); attr(g, 'aQ', c.Q, 4); g.setAttribute('position', g.getAttribute('aP')); g.setIndex(new THREE.BufferAttribute(c.I, 1)); g.boundingSphere = LUNGI; const m = new THREE.Mesh(g, this.mP), o = new THREE.Mesh(g, this.mO); m.frustumCulled = o.frustumCulled = false; m.visible = o.visible = false; m.renderOrder = 1; this.B.add(m); this.O.add(o); return { m, o, tetto, n: c.n, t: c.m / 3 }; };
    yield; const pezzi = [maglia(s.corpo, false)]; if (s.tetto) pezzi.push(maglia(s.tetto, true)); yield; const mp = id === 'basso' ? null : yield* this._mappa(id); return (this.stati[id] = { id, pezzi, alto: s.alto, mappa: mp });
  }
  // ciò che il suolo sa di ogni punto: quanta erba, quanto cielo vede (ai piedi dei muri è più scuro), dove è calpestato
  *_mappa(id) {
    const N = 440, D = new Uint8Array(N * N * 4), r2 = (x, y, a, b, c, d) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)), seg = (x, y, P) => { let m = 1e9; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], t = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1); m = Math.min(m, Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t)); } return m; };
    const og = id === 'oggi', ro = id === 'rosso', vie = og ? [[[0, -43], [3, -60], [14, -80], [18, -110]]] : [[[0, -40], [-2, -55], [4, -80], [2, -112]], [[0, -44], [22, -38], [34, -10], [34, 22], [20, 42], [-10, 44]], [[-4, -46], [-24, -30], [-30, 0]], [[34, 8], [60, 14], [112, 20]]];
    for (let j = 0, i = 0; j < N; j++) { for (let k = 0; k < N; k++, i += 4) {
      const x = (k + 0.5) / N * 220 - 110, y = 110 - (j + 0.5) / N * 220, d = ro ? Math.min(r2(x, y, ROSSO.x[0], ROSSO.y[0], ROSSO.x[1], ROSSO.y[1]), r2(x, y, -2.6, -22.8, 3.4, 3)) : Math.min(x < -12 ? r2(x, y, -21.5, 4 - (x + 21) * 0.45, 18, 31.5) : r2(x, y, -21.5, 0, 18, 31), r2(x, y, -4.6 - 1.4 * smoothstep(-16, 0, y), -41, 4.9, 1));
      let te = (og ? 0.55 : 0.95) * smoothstep(og ? 5 : 13, 0.6, d); for (const V of vie) te = Math.max(te, (og ? 0.7 : 0.85) * smoothstep(og ? 1.6 : 2.6, 0.5, seg(x, y, V) + 0.6 * Math.sin(x * 0.37) * Math.sin(y * 0.31))); for (const [p, R] of [[POSTI.menhir, 3], [POSTI.tavola, 5], [POSTI.sfera, 2.6]]) te = Math.max(te, (og ? 0.75 : 0.9) * smoothstep(R, R * 0.35, Math.hypot(x - p[0], y - p[1])));
      let ao = 1 - 0.55 * Math.exp(-d / 1.1) - 0.18 * Math.exp(-d / 5); ao *= 1 - 0.75 * smoothstep(1.75, 0.7, Math.hypot(x - POSTI.tavola[0], y - POSTI.tavola[1])); ao *= 1 - 0.5 * smoothstep(1.1, 0.4, Math.hypot(x - POSTI.menhir[0], y - POSTI.menhir[1])); ao *= 1 - 0.55 * smoothstep(1.3, 0.6, Math.hypot(x - POSTI.trachite[0], y - POSTI.trachite[1])); for (const c of this.chiazze || []) ao *= 1 - c[3] * smoothstep(c[2], c[2] * 0.25, Math.hypot(x - c[0], y - c[1]));
      D[i] = d > 0.15 ? 255 : 0; D[i + 1] = 255 * clamp(ao, 0, 1); D[i + 2] = 255 * clamp(te, 0, 1); D[i + 3] = 255; } if (j % 24 === 23) yield; }
    const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  // mostra un'epoca (cresci 0..1: quanto è costruita)
  mostra(id, cresci = 1) {
    const s = this.stati[id]; if (!s) return; for (const [k, q] of Object.entries(this.stati)) for (const p of q.pezzi) { const v = k === id || (this.dentro > 0 && k === 'basso' && id === 'grande'); p.m.visible = p.o.visible = v && !(p.tetto && this.senzaTetto); }
    const u = this.u; this.id = id; this.cresci = cresci; u.uCresci.value = cresci; u.uAlto.value = s.alto; if (s.mappa) u.uMappa.value = s.mappa; u.uEta.value = id === 'oggi' ? 1 : id === 'grande' ? 0.3 : 0.15; u.uCampi.value = id === 'oggi' ? 1 : 0; this.sporca = true; this._posaFuochi();
  }
  _posaFuochi() {
    const id = this.id, al = this.stati[id].alto, F = id === 'grande' ? [[FUOCO[0], al + 0.15, -FUOCO[1], 1.5]] : id === 'rosso' ? [[-5.2, ROSSO.h + 0.1, -7.6, 1.2]] : [], T = id === 'grande' ? [[-1.35, 5.5, -1], [5.15, 5.5, -1], [-4.2, 3.2, 17], [5.3, 3.2, 17], [-3.3, 0.5, 38], [5.2, 0.5, 38]] : id === 'rosso' ? [[-3, 0.6, 20], [3.9, 0.6, 20], [-1.5, 5.5, -11], [1.6, 5.5, -11]] : [];
    this.torce = T; this.fu = [...F.map((f) => [f[0], f[1] + 0.9, f[2], 16]), ...T.map((t) => [t[0], t[1] + 2.05, t[2], 3.2])].slice(0, 8); const a = [], b = [], rnd = mulberry32(5); for (const f of F) { for (let i = 0; i < 3; i++) { a.push(f[0], f[1], f[2], f[3] * (1 - 0.16 * i)); b.push(0, i * 0.37 + 0.1, rnd(), i); } for (let i = 0; i < 9; i++) { a.push(f[0], f[1] + 0.8, f[2], f[3] * 0.9); b.push(2, rnd(), i / 9, rnd()); } for (let i = 0; i < 44; i++) { a.push(f[0], f[1] + 0.6, f[2], 1); b.push(1, rnd(), rnd(), rnd()); } } for (const t of T) for (let i = 0; i < 2; i++) { a.push(t[0], t[1] + 1.78, t[2], 0.36 - 0.05 * i); b.push(0, rnd(), rnd(), i); }
    const g = this.fiamme.geometry, n = a.length / 4; g.getAttribute('aF').array.set(a); g.getAttribute('aG').array.set(b); g.getAttribute('aF').needsUpdate = g.getAttribute('aG').needsUpdate = true; g.instanceCount = n;
  }
  // l'ora solare (0..24) e la stagione decidono Sole, colori, ombre e stelle
  luce(ora = this.ora, stagione = this.stagione) {
    this.ora = ora; this.stagione = stagione; const u = this.u, S = soleAlle(this.anno, stagione, ora), { d, alt } = S, a = this.sole = aria(clamp(alt, -0.32, 1.57)), k = (v) => v[0] * 0.25 + v[1] * 0.6 + v[2] * 0.15; this.alt = alt; this.dir = d;
    u.uSole.value.set(...d); const l = Math.hypot(d[0], d[2]) || 1; u.uSoleAz.value.set(d[0] / l, d[2] / l); this.tab.image.data.set(a.tab); this.tab.needsUpdate = true;
    const media = 0.5 * k(a.sole) * (0.5 + 0.5 * Math.max(0, d[1])) / Math.PI + k(a.sh[0]), lume = Math.min(240, 1.9 / Math.max(1e-6, media) ** 0.65), buio = smoothstep(-3.5 * DEG, -11 * DEG, alt); u.uLume.value = lume; u.uBuio.value = buio;
    const nt = [0.0042, 0.0068, 0.0135], so = a.sole.map((x) => x * lume / Math.PI); u.uNotte.value.set(...nt.map((x) => x * buio)); u.uSoleC.value.set(...so); const su = [0.016, 0.026, 0.048].map((x) => x * buio);
    u.uSh0.value.set(...a.sh[0].map((x, i) => x * lume + su[i])); u.uSh1.value.set(...a.sh[1].map((x) => x * lume)); u.uSh2.value.set(...a.sh[2].map((x, i) => x * lume + su[i] * 0.5)); const giu = Math.max(0, d[1]); u.uRimbalzo.value.set(...[0.20, 0.17, 0.10].map((c, i) => c * (so[i] * giu + a.sh[0][i] * lume + su[i])));
    const P = per(S.m, precessione(this.anno)); this.ciel = P; u.uCiel.value.set(...P.flat()); if (this.gal) u.uGal.value.set(...per(this.gal, tras(P)).flat()); this.sporca = true;
    // la vista del Sole, per le ombre (sotto l'orizzonte non servono)
    const c = v3(-1, 3, 4), sd = v3(...d); if (sd.y < 0.02) sd.y = 0.02; sd.normalize(); if (this.oc) { this.oc.position.copy(c).addScaledVector(sd, 200); this.oc.up.set(0, Math.abs(sd.y) > 0.97 ? 0 : 1, Math.abs(sd.y) > 0.97 ? 1 : 0); this.oc.lookAt(c); this.oc.updateMatrixWorld(true); this.oc.updateProjectionMatrix(); u.uOmbraM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(this.oc.projectionMatrix).multiply(this.oc.matrixWorldInverse); }
  }
  // si chiama prima di disegnare: rifà le ombre solo se il Sole o le pietre si sono mossi
  ombre(gl) {
    if (!this.sporca || !this.rt || !this.id) return; this.sporca = false; const t = gl.getRenderTarget(), ac = gl.autoClear; for (const q of Object.values(this.stati)) for (const p of q.pezzi) p.o.material = this.taglio && q.id !== 'basso' ? this.mOT : this.mO;
    gl.setRenderTarget(this.rt); gl.setClearColor(0xffffff, 1); gl.clear(true, true, false); if (this.alt > -0.03) gl.render(this.O, this.oc); gl.setRenderTarget(t); gl.autoClear = ac;
  }
  passo(dt, w, h, pix) {
    this.t += dt; const u = this.u, c = this.cam; u.uT.value = this.t; if (c.aspect !== w / h) { c.aspect = w / h; } c.updateProjectionMatrix(); c.updateMatrixWorld(true); const e = c.matrixWorld.elements; u.uOcchio.value.set(e[12], e[13], e[14]); u.uR.value.set(e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]); u.uInv.value.copy(u.uR.value).transpose(); u.uP.value.set(c.projectionMatrix.elements[0], c.projectionMatrix.elements[5]); u.uPix.value = pix;
    const f = this.fuoco * smoothstep(6 * DEG, -3 * DEG, this.alt); u.uFiamma.value = f; this.fiamme.visible = f > 0.01; for (let i = 0; i < 8; i++) { const q = this.fu && this.fu[i]; if (q && f > 0.01) { const g = 0.82 + 0.11 * Math.sin(this.t * 9.1 + i * 2.1) + 0.07 * Math.sin(this.t * 17.3 + i * 5.7); u.uF.value[i].set(q[0], q[1], q[2], q[3] * g * f * 0.33); } else u.uF.value[i].set(0, -99, 0, 0); }
    const v = e[13] < 26; this.erba.visible = this.fiori.visible = v;
  }
  libera() { this.rt?.dispose(); this.rt?.depthTexture?.dispose(); for (const S of [this.A, this.B, this.O]) S.traverse((o) => { o.geometry?.dispose(); if (o.material && !o.material._via) { o.material._via = true; o.material.dispose(); } }); for (const s of Object.values(this.stati)) s.mappa?.dispose(); this.tab.dispose(); this.u.uOriz.value?.dispose(); }
}
export { guarda };
