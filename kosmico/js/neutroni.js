// Stelle di neutroni viste da vicino: la superficie, le macchie calde, il campo magnetico, i fasci che spazzano il cielo.
// Attorno a una sfera così piccola e pesante la luce gira: di ogni stella si vedono circa i tre quarti, e non metà. Per ogni punto dello schermo si risale al punto della superficie (o del cielo) da cui
// arriva il raggio, con la formula chiusa di Beloborodov (in estremidati.js è scritta e spiegata, e provata contro il calcolo passo per passo). Il giro è rallentato, ma l'effetto Doppler è quello della velocità vera.
// Le linee del campo e i fasci sono un disegno: non si vedono a occhio. Ma anche la loro immagine è piegata dalla gravità, punto per punto.
import * as THREE from 'three';
import { COMMON, SKY_VERT } from './shaders.js';
import { CIELO, Modelli, rumore, liscio, quadro, STRATO, LUCE } from './lente.js';
import * as A from './astro.js';
import { DEG, TAU, clamp, vnorm, vcross, vdot, vscale, vadd } from './util.js';
import { assi } from './buchidati.js';
import { NEUTRONI, compatta, vEquatore, cilindro, schiaccia } from './estremidati.js';

const N_FASCIO = 2.1;                             // quanto in fretta il fascio si spegne allontanandosi
const RAGGIO = /* glsl */ `
uniform vec4 uS;                 // orizzonte / raggio della stella; distanza di chi guarda (in raggi); schiacciamento; velocità dell'equatore / luce
float psi(float c, float a){ return acos(clamp(1.0 - (1.0 - c) / a, -1.0, 1.0)); }                                     // l'angolo fra un punto e la direzione in cui va a finire il raggio che lo lascia con cos α = c
float peri(float b, float x){ return x < 1e-5 ? b : 1.1547005 * b * cos(acos(clamp(-2.598076 * x / b, -1.0, 1.0)) / 3.0); }   // quanto il raggio passa vicino al centro
`;
const FRAG = /* glsl */ `${COMMON}
in vec3 vDir;
uniform vec3 uC, uN, uX, uY, uM;     // spazio della vista: verso la stella, asse di rotazione, due direzioni sull'equatore che girano con lei, asse magnetico
uniform mat3 uGal;
uniform float uMix, uPxA, uGriglia, uCrepe, uLampo, uTempo;
uniform vec4 uT;                 // temperatura all'equatore magnetico e ai poli (milioni di gradi), esposizione, tinta
uniform vec4 uMac[2]; uniform vec2 uMacT; uniform vec4 uBuco;    // macchie calde: direzione e raggio; temperatura; il cerchio che toglie il centro alla seconda (ne resta un arco)
uniform vec4 uFas;               // fascio: larghezza alla superficie, forza, larghezza massima, da dove comincia
uniform float uSpira;            // di quanti radianti resta indietro il fascio a ogni raggio di distanza: la luce ci mette un po' ad arrivare
uniform vec4 uPunto, uCielo;
uniform sampler2D uRum, uSky;
layout(location = 0) out vec4 outColor;
${RAGGIO}
${CIELO}
// l'occhio vedrebbe solo un bianco azzurro accecante: qui il colore segue la temperatura (T, in milioni di gradi; q: rispetto ai poli della stella). Viola quelle quasi fredde, azzurre le giovani, bianche le macchie; magenta la magnetar
vec3 tinta(float T, float q){
  float t = log2(max(T, 0.05) / 0.2); vec3 a = vec3(0.15, 0.09, 0.78), b = vec3(0.03, 0.2, 1.0), c = vec3(0.07, 0.46, 1.0), e = vec3(0.62, 0.16, 1.0);
  vec3 k = t < 1.3 ? mix(a, b, clamp(t / 1.3, 0.0, 1.0)) : t < 3.2 ? mix(b, c, (t - 1.3) / 1.9) : mix(c, e, clamp((t - 3.2) / 1.2, 0.0, 1.0));
  return mix(k, vec3(0.9, 0.97, 1.0), 0.12 * q * q + 0.8 * smoothstep(1.12, 2.1, q));
}
float riga(float v, float passo, float k, float w){ float f = abs(fract(v / passo + 0.5) - 0.5) * passo * k; return 1.0 - smoothstep(0.5 * w, 1.5 * w, f); }
float dentro(vec3 p, vec4 m, float w){ return 1.0 - smoothstep(m.w - w, m.w + w, acos(clamp(dot(p, m.xyz), -1.0, 1.0))); }
// p: il punto; k0: verso dove parte la luce che arriva a noi; w: quanto è largo un pixel sulla superficie
vec3 superficie(vec3 p, vec3 k0, vec3 n, float w){
  vec3 q = vec3(dot(p, uX), dot(p, uY), dot(p, uN)); float cm = dot(p, uM), cB = 4.0 * cm * cm / (1.0 + 3.0 * cm * cm);      // il calore esce dove il campo è verticale: i poli magnetici sono più caldi, la fascia in mezzo più fredda
  float gr = fbm3(q * 5.0 + 3.0) - 0.45, fi = vnoise(q * 30.0) + 0.6 * vnoise(q * 63.0) - 0.8, T = pow(mix(pow(uT.x, 4.0), pow(uT.y, 4.0), cB), 0.25) * (1.0 + 0.42 * gr + 0.1 * fi * smoothstep(0.06, 0.015, w));
  float o = max(w, 0.012), m1 = dentro(p, uMac[0], o + 0.16 * uMac[0].w), m2 = dentro(p, uMac[1], o + 0.06 * uMac[1].w) * (1.0 - dentro(p, uBuco, o + 0.05 * uBuco.w));
  float al = exp(-pow(max(0.0, acos(clamp(dot(p, uMac[0].xyz), -1.0, 1.0)) - uMac[0].w) / (0.8 * uMac[0].w + 0.05), 1.0) * 1.6);      // attorno alle macchie la crosta resta tiepida
  T = max(T * (1.0 + 0.3 * al), max(uMacT.x * m1, uMacT.y * m2) * (1.0 + 0.1 * gr));
  float cr = 0.0; if (uCrepe > 0.0){ vec3 g = q * 3.1 + 0.7 * vec3(vnoise(q * 5.0), vnoise(q * 5.0 + 9.0), vnoise(q * 5.0 + 21.0)); float a = abs(vnoise(g) - 0.5), b = abs(vnoise(g * 2.3 + 5.0) - 0.5); cr = uCrepe * (exp(-a / (0.008 + 0.35 * w)) + 0.22 * exp(-a / 0.05) + 0.45 * exp(-b / (0.01 + 0.5 * w))) * (0.12 + 1.1 * smoothstep(0.42, 0.72, vnoise(q * 1.7 + 0.1 * uTempo))) * smoothstep(0.16, 0.05, w); }
  float v = uS.w * length(cross(uN, p)) / sqrt(1.0 - uS.x), g = sqrt(1.0 - min(v * v, 0.9)) / (1.0 - v * dot(k0, normalize(cross(uN, p) + 1e-6)));       // il lato che ci viene incontro è più luminoso e più azzurro
  T *= g; float mu = max(dot(k0, n), 0.0); float tr = T / uT.y; vec3 c = tinta(T, tr) * pow(tr, 1.9) * uT.z * (0.2 + 0.8 * pow(mu, 0.8));
  c += cr * vec3(1.0, 0.42, 0.1) * (0.7 + 4.0 * uLampo) * (0.35 + 0.65 * mu);
  if (uGriglia > 0.0){ float la = asin(clamp(q.z, -1.0, 1.0)), lo = atan(q.y, q.x), cl = cos(la); float r = max(riga(la, 0.261799, 1.0, 0.7 * w), riga(lo, 0.523599, cl, 0.7 * w)), eq = 1.0 - smoothstep(0.6 * w, 1.5 * w, abs(la)); c = mix(c, vec3(0.75, 0.9, 1.0) * 0.8, 0.42 * uGriglia * r) + vec3(1.0, 0.62, 0.18) * 0.6 * uGriglia * eq; }
  return c;
}
float gradino(float z){ return tanh(1.2 * z); }
// un fascio lungo l'asse m: il raggio gli passa vicino in un punto solo, e lì la somma della luce si fa con una formula. rr: a che distanza dalla stella
float fascio(vec3 m, vec3 er, vec3 et, float b, float pD, float pP, float fm, out float rr){
  vec2 q = vec2(dot(m, er), dot(m, et)); float a = max(length(q), 1e-4), f0 = atan(q.y, q.x); f0 += TAU * floor((0.5 * fm - f0) / TAU + 0.5);
  float p = pD + clamp(f0, 0.0, fm); p = min(p, 2.0 * pP - p); float c = cos(p), h = uS.x * (1.0 - c) / (2.0 * (1.0 + c) + 1e-4), sn = max(sin(p), 1e-4), r = clamp(sqrt(h * h + b * b / (sn * sn)) - h, 1.0, 60.0);
  float s = min(uFas.x * sqrt(r), uFas.z), t = 0.0, an = acos(min(a, 1.0)); rr = r;
  for (int i = 0; i < 2; i++){       // il cono è più luminoso sull'orlo che al centro
    float si = i == 0 ? s : 0.6 * s, sf = si / sqrt(a), z = an / si, i1 = 2.507 * sf * pow(r, 2.0 - ${N_FASCIO}) / max(b, 1e-3), i2 = ${(1 / (N_FASCIO - 1)).toFixed(3)};
    t += (i == 0 ? 1.0 : -0.5) * exp(-0.5 * z * z) * 0.5 * (gradino((fm - f0) / (1.414 * sf)) + gradino(f0 / (1.414 * sf))) * i1 * i2 / (i1 + i2);
  }
  return max(t, 0.0) * smoothstep(uFas.w * 0.55, uFas.w * 1.6 + 0.01, r) * exp(-r * 0.08);
}
float fasci(vec3 er, vec3 et, float b, float pD, float pP, float fm){
  float s = 0.0, rr; vec3 z = uN * dot(uN, uM), a = uM - z, k = cross(uN, uM);
  if (uSpira < 0.02) s = fascio(uM, er, et, b, pD, pP, fm, rr) + fascio(-uM, er, et, b, pD, pP, fm, rr);
  else for (int i = 0; i < 6; i++){         // gira così in fretta che lontano il fascio punta dove puntava la stella un attimo fa, come l'acqua di un irrigatore: lo si guarda a pezzi, uno per distanza
    float g = float(i), l = min(uSpira * (exp2(g * 0.75) - 1.0), 2.4); vec3 m = z + a * cos(l) - k * sin(l);
    for (int j = 0; j < 2; j++){ float f = fascio(j == 0 ? m : -m, er, et, b, pD, pP, fm, rr); s += f * max(0.0, 1.0 - abs(log2(rr) / 0.75 - g)); }
  }
  return s * uFas.y;
}
void main(){
  vec3 d = normalize(vDir), er = -uC, et; float ct = dot(d, uC), x = uS.x, D = uS.y, aD = 1.0 - x / D; et = d - uC * ct; float st = max(length(et), 1e-6); et /= st;
  float b = D * st / sqrt(aD), pb = uPxA * D / sqrt(aD), pD = ct > 0.0 ? psi(ct, aD) : 0.0;
  // il bordo: la stella non è una sfera perfetta, quindi si guarda quanto è alta dove il raggio la sfiora
  float bs = 1.0 / sqrt(1.0 - x), rs = 1.0; if (uS.z != 0.0) for (int i = 0; i < 2; i++){ float f = psi(0.0, 1.0 - x / rs) - pD, h = dot(uN, cos(f) * er + sin(f) * et); rs = 1.0 + uS.z * h * h; bs = rs / sqrt(1.0 - x / rs); }
  float cop = ct > 0.0 ? 1.0 - smoothstep(-0.75, 0.75, (b - bs) / pb) : 0.0;
  float bf = max(b, bs), rp = peri(bf, x), pP = psi(0.0, 1.0 - x / rp), fine = ct > 0.0 ? 2.0 * pP - pD : psi(-ct, aD);
  vec3 o = cos(fine) * er + sin(fine) * et, dx = dFdx(o), dy = dFdy(o), col = vec3(0.0); float w = max(length(dx), length(dy)); if (w > 0.3){ dx = vec3(0.3, 0.0, 0.0); dy = vec3(0.0, 0.3, 0.0); }
  if (cop < 1.0) col = cielo(uGal * o, uGal * dx, uGal * dy, fine, uGal * uC, st);
  if (cop < 1.0 && ct > 0.0) col += tinta(uT.y, 1.0) * uT.z * (0.2 * exp(-max(b - bs, 0.0) / 0.05) + 0.08 * exp(-max(b - bs, 0.0) / 0.3)) * (1.0 - cop);
  float fs = fine;
  if (ct > 0.0){                       // il punto della superficie da cui parte il raggio
    float bc = min(b, bs * 0.9995), R = rs, sa = 0.0, ca = 1.0, f = 0.0; vec3 p = er;
    for (int i = 0; i < (uS.z != 0.0 ? 7 : 1); i++){ sa = min(bc * sqrt(1.0 - x / R) / R, 0.99999); ca = sqrt(1.0 - sa * sa); f = psi(ca, 1.0 - x / R) - pD; p = cos(f) * er + sin(f) * et; float h = dot(uN, p); R = mix(R, 1.0 + uS.z * h * h, i == 0 ? 1.0 : 0.6); }
    vec3 dp = fwidth(p); float lp = min(length(dp), 0.35);
    if (cop > 0.0){ float h = dot(uN, p); vec3 n = normalize(p * R - 2.0 * uS.z * h * (uN - h * p)), k0 = ca * p + sa * (sin(f) * er - cos(f) * et); col = mix(col, superficie(p, k0, n, lp), cop); fs = mix(fine, f, step(0.5, cop)); }
  }
  col *= 1.0 - uPunto.w;
  if (uFas.y > 0.0 && ct > 0.0){ float f = fasci(er, et, b, pD, pP, fs) * (1.0 - 0.7 * uPunto.w); col += vec3(0.09, 0.32, 1.0) * f + vec3(0.7, 0.85, 1.0) * f * f * 0.8; }
  if (uPunto.w > 0.0 && ct > 0.0){ float q = st / uPxA; q *= q; col += uPunto.w * uPunto.rgb * (exp(-q * 0.16) + 0.05 * exp(-q * 0.012)); }
  outColor = vec4(min(col, vec3(40.0)) * uMix, uMix);
}`;

// Le linee del campo: nastri sottili. Ogni vertice va dove lo porta la luce: si cerca il raggio che passa di lì.
// Un nastro è fatto di pezzi curvi (Catmull-Rom fra i punti della linea), e ogni pezzo di PEZZI passi. Dietro la stella la gravità stira un pezzetto di linea in un arco intero:
// lì i passi si dividono l'angolo attorno alla stella, non la lunghezza, altrimenti l'arco si vedrebbe a spigoli
const PEZZI = 6, LINEE_VERT = /* glsl */ `${COMMON}
in vec2 aU; in vec3 aP0, aP1, aP2, aP3; in float aT;      // lato, posizione lungo il pezzo; i quattro punti della linea attorno al pezzo; tipo
uniform vec3 uC, uN, uX, uY; uniform vec2 uProj, uPx; uniform float uLargo;
out float vLato, vLuce, vNas, vB, vTipo;
${RAGGIO}
vec2 giro(float s, float r){ float x = uS.x, D = uS.y, b = r * sqrt(max(0.0, 1.0 - s * s)) / sqrt(1.0 - x / r), aD = 1.0 - x / D, q = min(1.0, b * sqrt(aD) / D), pD = psi(sqrt(1.0 - q * q), aD), pr = psi(abs(s), 1.0 - x / r);
  return vec2(s >= 0.0 ? pr - pD : 2.0 * psi(0.0, 1.0 - x / max(peri(b, x), 1.5001 * x + 1e-6)) - pr - pD, b); }
vec3 gira(vec3 p){ return p.x * uX + p.y * uY + p.z * uN; }
vec4 vedi(vec3 p, out float nas, out float bb){
  float r = max(length(p), 1.0001); vec3 u = gira(p) / length(p), er = -uC; float c = clamp(dot(u, er), -1.0, 1.0), f = acos(c); vec3 e = u - er * c; e /= max(length(e), 1e-5);
  float a = -0.9999, z = 1.0; for (int i = 0; i < 21; i++){ float m = 0.5 * (a + z); if (giro(m, r).x > f) a = m; else z = m; }
  float s = 0.5 * (a + z); bb = giro(s, r).y; nas = s; float q = min(0.999, bb * sqrt(1.0 - uS.x / uS.y) / uS.y); vec3 d = uC * sqrt(1.0 - q * q) + e * q; return vec4(d.xy * uProj, 0.0, -d.z);
}
vec3 curva(float t){ return aP1 + 0.5 * t * (aP2 - aP0 + t * (2.0 * aP0 - 5.0 * aP1 + 4.0 * aP2 - aP3 + t * (3.0 * (aP1 - aP2) + aP3 - aP0))); }
void main(){
  vec3 er = -uC, a = gira(aP1), b = gira(aP2); a -= er * dot(a, er); b -= er * dot(b, er); float A = length(a) + 1e-5, B = length(b) + 1e-5, w = max(acos(clamp(dot(a, b) / (A * B), -1.0, 1.0)), 1e-3), k = smoothstep(0.08, 0.4, w), h = ${(0.3 / PEZZI).toFixed(3)}, fine = step(0.999, aU.y);
  vec2 u = vec2(aU.y, fine > 0.5 ? 1.0 - h : aU.y + h), sa = A * sin(u * w), sb = B * sin((1.0 - u) * w), t = mix(u, sa / (sa + sb), k); t.y = fine > 0.5 ? 2.0 - t.y : t.y;      // t.x: dove siamo; t.y: poco più avanti, per sapere da che parte va la linea
  float n2, b2; vec3 P = curva(t.x); vec4 p = vedi(P, vNas, vB), q = vedi(curva(t.y), n2, b2); vec2 v = (q.xy / max(q.w, 1e-3) - p.xy / max(p.w, 1e-3)) * uPx; float l = length(v), r = length(P); v = l > 1e-5 ? v / l : vec2(1.0, 0.0);
  vLato = aU.x; vTipo = aT; vLuce = mix(0.5, 0.55, aT) * exp(-0.16 * max(0.0, r - 3.0)) * clamp((15.0 - r) / 5.0, 0.0, 1.0) * smoothstep(0.35, 0.7, p.w); p.xy += vec2(-v.y, v.x) * aU.x * uLargo / uPx * p.w; gl_Position = p;
}`;
const LINEE_FRAG = /* glsl */ `${COMMON}
in float vLato, vLuce, vNas, vB, vTipo; uniform float uMix; uniform vec4 uS; layout(location = 0) out vec4 outColor;
void main(){ float bm = 1.0 / sqrt(1.0 - uS.x), dietro = vNas < 0.0 ? smoothstep(bm - 0.02, bm + 0.02, vB) : 1.0; vec3 c = mix(vec3(0.16, 0.42, 1.0), vec3(1.0, 0.62, 0.22), vTipo); outColor = vec4(c * exp(-3.2 * vLato * vLato) * vLuce * dietro * uMix, 0.0); }`;

// Le linee, nel riferimento che gira con la stella: [punti, tipo] con tipo 0 = chiuse (vanno da un polo all'altro), 1 = aperte (escono, e portano il fascio)
const sfera = (co, lo) => [Math.sin(co) * Math.cos(lo), Math.sin(co) * Math.sin(lo), Math.cos(co)];
export function linee(d) {
  const out = [], cil = cilindro(d), m = sfera(d.mag * DEG, 0), a = vnorm(vcross([0, 1, 0], m)), b = vcross(m, a), punto = (r, th, fi) => vscale(vadd(vscale(m, Math.cos(th)), vadd(vscale(a, Math.sin(th) * Math.cos(fi)), vscale(b, Math.sin(th) * Math.sin(fi)))), r);
  if (d.cariche) {              // il campo che parte da una macchia e rientra nell'altra: due poli appena sotto la superficie, seguiti passo per passo
    const c = d.macchie.map(([co, lo], i) => [vscale(sfera(co * DEG, lo * DEG), 0.78), i ? -1 : 1]), B = (p) => { let v = [0, 0, 0]; for (const [q, s] of c) { const e = vadd(p, vscale(q, -1)), l = Math.hypot(...e); v = vadd(v, vscale(e, s / (l * l * l))); } return vnorm(v); };
    for (const [i, giri] of [[0, [[0.1, 7], [0.24, 9], [0.42, 9]]], [1, [[0.5, 8]]]]) for (const [th, n] of giri) for (let k = 0; k < n; k++) {
      const o = vnorm(c[i][0]), u = vnorm(vcross(o, [0, 1, 0.01])), w = vcross(o, u), f = TAU * (k + 0.5 * (n % 2)) / n; let p = vadd(vscale(o, Math.cos(th)), vscale(vadd(vscale(u, Math.cos(f)), vscale(w, Math.sin(f))), Math.sin(th))); const P = [p], s = c[i][1];
      for (let j = 0; j < 400; j++) { const r = Math.hypot(...p), h = 0.05 * Math.max(0.5, r) * s, k1 = B(p), k2 = B(vadd(p, vscale(k1, h / 2))), q = vadd(p, vscale(k2, h)); if (Math.hypot(...q) < 1 || r > 15) break; p = q; P.push(p); }
      const chiusa = Math.hypot(...p) < 1.3; if (P.length > 6 && (i === 0 || !chiusa)) out.push([P, chiusa ? 0 : 1]);
    }
    return out;
  }
  for (const [L, n] of [[1.7, 6], [2.7, 8], [4.4, 8], [7.5, 8], [13, 6]]) { if (L > 0.98 * cil) continue; const t0 = Math.asin(1 / Math.sqrt(L)); for (let k = 0; k < n; k++) { const P = [], f0 = TAU * (k + (L > 3 && L < 5 ? 0.5 : 0)) / n; for (let j = 0; j <= 56; j++) { const th = t0 + (Math.PI - 2 * t0) * j / 56; P.push(punto(L * Math.sin(th) ** 2, th, f0 + (d.torto || 0) * Math.cos(th) / Math.cos(t0) * 0.5)); } out.push([P, 0]); } }
  const Lo = Math.max(16, Math.min(cil, 60)), t0 = Math.asin(1 / Math.sqrt(Math.min(Lo, 40))); for (const s of [0, 1]) for (let k = 0; k < 6; k++) { const P = [], L = Math.min(Lo, 40), tm = Math.asin(Math.sqrt(15 / L < 1 ? 15 / L : 0.98)); for (let j = 0; j <= 44; j++) { const th = t0 + (tm - t0) * j / 44; P.push(punto(L * Math.sin(th) ** 2, s ? Math.PI - th : th, TAU * (k + 0.5) / 6)); } out.push([P, 1]); }
  return out;
}
function nastri(L) {
  const u = [], ix = [], d = []; for (let j = 0; j <= PEZZI; j++) { u.push(-1, j / PEZZI, 1, j / PEZZI); if (j) { const v = 2 * j; ix.push(v - 2, v - 1, v, v, v - 1, v + 1); } }
  for (const [P, tipo] of L) for (let j = 1, n = P.length - 1; j <= n; j++) d.push(...(j > 1 ? P[j - 2] : vadd(vscale(P[0], 2), vscale(P[1], -1))), ...P[j - 1], ...P[j], ...(j < n ? P[j + 1] : vadd(vscale(P[n], 2), vscale(P[n - 1], -1))), tipo);
  const g = new THREE.InstancedBufferGeometry(), D = new THREE.InstancedInterleavedBuffer(new Float32Array(d), 13); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); [0, 1, 2, 3].forEach((k) => g.setAttribute('aP' + k, new THREE.InterleavedBufferAttribute(D, 3, 3 * k))); g.setAttribute('aT', new THREE.InterleavedBufferAttribute(D, 1, 12));
  g.instanceCount = d.length / 13; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30); return g;
}
export class Neutroni extends Modelli {
  constructor(scene, skyTex) { super(scene, skyTex); this.gravita = 1; this.campo = 1; this.griglia = 0; this.freno = 0; this.colpi = 0; this.forza = 0; }
  aggiungi(place) {
    const d = NEUTRONI[place.id]; if (!d || this.items.some((i) => i.place === place)) return;
    const ax = assi(vnorm(place.dpos), ...d.asse), it = { id: place.id, tipo: 'neutroni', strato: this, place, d, R: d.R, raggio: d.R, x: compatta(d), ax, fase: 0, lontano: 60 * d.R };
    this.items.push(it); place.mod = it; place.north = vdot(ax.n, A.GAL_NORTH) < 0 ? vscale(ax.n, -1) : ax.n; place.drad = d.R; place.sizeKm = 2 * d.R; place.viewDist = 9.5 * d.R; it.vicino = 1.9;
    it.m0 = sfera(d.mag * DEG, 0);                                         // l'asse magnetico nel riferimento della stella
  }
  // ci si arriva dalla parte della Terra: così il fascio ci passa addosso a ogni giro, come nella realtà
  vista(place) { const it = place.mod, e = vscale(vnorm(place.dpos), -1), y = vcross(place.north, it.ax.x); return { yaw: Math.atan2(vdot(e, y), vdot(e, it.ax.x)), pitch: Math.asin(clamp(vdot(e, place.north), -1, 1)) }; }
  // dalla stella allo spazio: un punto dato nel riferimento che gira con lei
  fuori(it, p) { const c = Math.cos(it.fase), s = Math.sin(it.fase), X = vadd(vscale(it.ax.x, c), vscale(it.ax.y, s)), Y = vadd(vscale(it.ax.y, c), vscale(it.ax.x, -s)); return vadd(vadd(vscale(X, p[0]), vscale(Y, p[1])), vscale(it.ax.n, p[2])); }
  _crea() {
    if (this.mesh) return; let rum; { const g = rumore(); let r; do r = g.next(); while (!r.done); rum = r.value; }
    const V3 = () => ({ value: new THREE.Vector3() }), V4 = () => ({ value: new THREE.Vector4() });
    this.u = { uLogFc: { value: 0 }, uProj: { value: new THREE.Vector2() }, uC: V3(), uN: V3(), uX: V3(), uY: V3(), uM: V3(), uGal: { value: new THREE.Matrix3() }, uMix: { value: 0 }, uPxA: { value: 0.001 }, uGriglia: { value: 0 }, uCrepe: { value: 0 }, uLampo: { value: 0 }, uTempo: { value: 0 }, uS: V4(), uT: V4(),
      uMac: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uMacT: { value: new THREE.Vector2() }, uBuco: V4(), uFas: V4(), uSpira: { value: 0 }, uPunto: V4(), uCielo: V4(), uRum: { value: rum }, uSky: { value: liscio(this.skyTex) } };
    this.mesh = this.posa(new THREE.Mesh(quadro(), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SKY_VERT, fragmentShader: FRAG, uniforms: this.u, ...STRATO })), 50);
    const u = this.u; this.uL = { uLogFc: u.uLogFc, uProj: u.uProj, uC: u.uC, uN: u.uN, uX: u.uX, uY: u.uY, uS: u.uS, uPx: { value: new THREE.Vector2() }, uLargo: { value: 1.5 }, uMix: { value: 0 } };
    this.fili = this.posa(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: LINEE_VERT, fragmentShader: LINEE_FRAG, uniforms: this.uL, side: THREE.DoubleSide, ...LUCE })), 51); this._campo(this.attivo || this.items[0]);
  }
  _campo(it) { if (!it || this.geoDi === it) return; this.geoDi = it; this.fili.geometry.dispose(); this.fili.geometry = nastri(linee(it.d)); }
  update(view, dt, jd, viewGalInv) {
    const best = this.scegli(view); if (!best) return 0; const { it, v, D } = best, d = it.d, u = this.u, R = view.right, U = view.up, B = view.back, set = (n, a) => n.set(vdot(a, R), vdot(a, U), vdot(a, B)); this.t += dt; this.D = D / it.R; this._campo(it);
    it.fase = (it.fase + TAU * dt / d.giro * (1 + (Math.min(1, d.giro / 16) - 1) * this.freno)) % TAU; const c = Math.cos(it.fase), s = Math.sin(it.fase), X = vadd(vscale(it.ax.x, c), vscale(it.ax.y, s)), Y = vadd(vscale(it.ax.y, c), vscale(it.ax.x, -s)), M = vadd(vscale(X, it.m0[0]), vscale(it.ax.n, it.m0[2]));
    // il battito: ogni volta che un polo magnetico passa dalla nostra parte, tanto più forte quanto il fascio ci sfiora
    const e = vscale(v, -1 / D), az = Math.atan2(vdot(e, it.ax.y), vdot(e, it.ax.x)), meta = Math.floor(((it.fase - az) % TAU + TAU) % TAU / Math.PI);
    if (dt > 0 && it.meta !== undefined && meta !== it.meta) { this.colpi++; this.polo = meta; this.forza = Math.exp(-0.5 * (Math.acos(clamp(vdot(M, e) * (meta ? -1 : 1), -1, 1)) / 0.35) ** 2); } it.meta = meta;
    set(u.uC.value, vscale(v, 1 / D)); set(u.uN.value, it.ax.n); set(u.uX.value, X); set(u.uY.value, Y); set(u.uM.value, M); this.M = M;
    const x = it.x * Math.max(this.gravita, 1e-4); this.x = x; u.uS.value.set(x, D / it.R, schiaccia(d) < -0.005 ? schiaccia(d) : 0, vEquatore(d));
    u.uProj.value.set(view.proj[0], view.proj[1]); u.uGal.value.copy(viewGalInv); u.uMix.value = this.mix; u.uPxA.value = 2 / (view.proj[1] * view.height * view.pix); u.uGriglia.value = this.griglia; u.uTempo.value = this.t;
    u.uT.value.set(d.T[0], d.T[1], d.luce ?? 0.8, 0); u.uCrepe.value = d.crepe || 0;
    // il terremoto della magnetar: ogni tanto la crosta cede, e il campo si riassesta con un lampo
    if (d.crepe) { const q = (this.t / 17) % 1 * 17; u.uLampo.value = 0.12 + (q < 0.5 ? q / 0.5 : Math.exp(-(q - 0.5) / 1.7)) * 0.9; } else u.uLampo.value = 0;
    d.macchie.concat(d.macchie.length < 2 ? [d.macchie[0]] : []).slice(0, 2).forEach(([co, lo, r, T, tipo], i) => { const p = tipo === 'polo' ? (i ? vscale(M, -1) : M) : this.fuori(it, sfera(co * DEG, lo * DEG)), w = u.uMac.value[i]; set(w, p); w.w = r * DEG; u.uMacT.value.setComponent(i, T); if (tipo === 'arco') { const h = this.fuori(it, sfera((co - 4.5) * DEG, lo * DEG)); set(u.uBuco.value, h); u.uBuco.value.w = (r - 1.5) * DEG; } else if (i) u.uBuco.value.set(0, 0, 0, 0); });
    const cil = cilindro(d), largo = 0.62 / Math.sqrt(cil); u.uFas.value.set(clamp(largo, 0.014, 0.07), 6 * d.fascio * this.campo, 0.16, d.cariche ? 2.4 : 1); u.uSpira.value = 1 / cil;
    const vic = clamp((Math.log(best.px) - Math.log(0.5)) / (Math.log(2.2) - Math.log(0.5)), 0, 1); u.uPunto.value.set(1.6, 2.1, 3.2, 1 - vic * vic * (3 - 2 * vic));
    u.uCielo.value.set(0.7, 0.85, 0.24, 0);
    this.uL.uPx.value.set(view.width / 2 * view.pix, view.height / 2 * view.pix); this.uL.uLargo.value = Math.max(1.6, 1.5 * view.pix); this.uL.uMix.value = this.mix * this.campo * vic * 0.62;
    this.mostra(true); this.fili.visible = this.uL.uMix.value > 0.004; return this.mix;
  }
}
