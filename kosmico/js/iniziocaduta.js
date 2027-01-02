// La caduta dentro un buco nero e, dopo un rimbalzo perfetto, l'uscita da un buco bianco, disegnate a ogni fotogramma. I conti sono in cadutadati.js: qui diventano una tabella piccola (un numero per ogni angolo), e lo shader la legge e basta.
// Immaginato, oltre al rimbalzo: com'è fatto il cielo che si trova di là. E la clessidra di stelle con cui il film comincia e finisce.
import * as THREE from 'three';
import { TAU, lerp, smoothstep } from './util.js';
import { COMMON } from './shaders.js';
import { CIELO, rumore, liscio, quadro, STRATO, LUCE } from './lente.js';
import { BC, N, FITTO, RAGGIO, tabelle } from './cadutadati.js';

// ----------------------------------------------------------------------------------------------- il disegno
// la forma dei raggi di luce, una volta per tutte: a che distanza dal buco nero passa la luce dopo aver girato di un certo angolo (serve per il disco di gas)
const FM = 11, NG = 256, MG = 256, LG = 12;
const mezza = (() => { const h = new Float32Array(1), i = new Int32Array(h.buffer); return (x) => { h[0] = x; const b = i[0], s = (b >> 16) & 0x8000, e = ((b >> 23) & 255) - 112, m = b & 0x7fffff; if (e <= 0) return s; if (e >= 31) return s | 0x7bff; return s | (e << 10) | (m >> 13); }; })();
function* raggi() {
  const T = new Uint16Array(NG * MG * 2), G = (q) => q * (1.5 * q - 1), h = FM / (NG - 1) / 8;
  for (let j = 0; j < MG; j++) {
    const s = (j + 0.5) / MG, q = Math.max(1 - Math.exp(-LG * (1 - Math.abs(2 * s - 1))), 1e-3), w = s > 0.5 ? 1 / (BC * BC * q * q) : q * q / (BC * BC); let u = 0, v = Math.sqrt(w), morto = false;
    for (let i = 0; i < NG; i++) { T[2 * (j * NG + i)] = mezza(morto ? 99 : Math.max(0, u)); T[2 * (j * NG + i) + 1] = mezza(morto ? 0 : v); for (let k = 0; k < 8 && !morto; k++) { const a = G(u), b = G(u + 0.5 * h * v + 0.125 * h * h * a), c = G(u + h * v + 0.5 * h * h * b); u += h * v + h * h * (a + 2 * b) / 6; v += h * (a + 4 * b + c) / 6; if (u > 60 || u < -0.001) morto = true; } }
    if (j % 16 === 15) yield;
  }
  const t = new THREE.DataTexture(T, NG, MG, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const V_CADUTA = /* glsl */ `precision highp float; in vec2 aCorner; uniform vec4 uLente; out vec2 vQ;
void main(){ vQ = (aCorner - vec2(0.0, uLente.w)) * uLente.xy; gl_Position = vec4(aCorner, 0.0, 1.0); }`;
const F_CADUTA = /* glsl */ `${COMMON}
in vec2 vQ; uniform vec3 uN, uX, uY; uniform mat3 uGal, uGal2, uVista;
uniform vec4 uLente, uStato, uAria, uReg[3], uCielo, uLuce, uFoglio;            // uReg: dove comincia la regione, quanto è larga, il passo della tabella, che tipo è (0: non c'è; 2: fuori dall'orbita della luce; 3: solo l'orlo);  uStato: velocità, oltre il centro, quanto si vede, ora;  uAria: gas del disco, nebbia del cielo nuovo, quanto si vedono gli anelli dello spazio, quanto sono ingranditi
uniform highp sampler2D uTab, uGeo; uniform sampler2D uRum, uSky; layout(location = 0) out vec4 outColor;
float pxLoc; vec4 ciLoc;            // quanto cielo sta in un pixel, qui; e quale cielo: quello di prima o quello nuovo
#define uPxA pxLoc
#define uCielo ciLoc
${CIELO}
#undef uPxA
#undef uCielo
const vec3 V = vec3(0.0, 0.0, -1.0);       // la direzione in cui si va
float leggi(int j, float a){ float x = (a - uReg[j].x) / uReg[j].y; if (uReg[j].w < 0.5 || x <= 0.0 || x > 1.001) return -1.0; float t = clamp(1.0 + log(min(x, 1.0)) / uReg[j].z, 0.0, 1.0), p = t * ${(N - 1).toFixed(1)}, i = floor(p); return mix(texelFetch(uTab, ivec2(int(i), j), 0).r, texelFetch(uTab, ivec2(min(int(i) + 1, ${N - 1}), j), 0).r, p - i); }
vec2 raggio(float f, float b){ float q = b / ${BC.toFixed(6)}, y = q < 1.0 ? 1.0 - q : 1.0 - 1.0 / q, k = clamp(1.0 + log(max(y, 1e-7)) / ${LG.toFixed(1)}, 0.0, 1.0) * 0.5, s = q < 1.0 ? max(0.5 + k, ${(0.5 + 0.5 / MG).toFixed(8)}) : min(0.5 - k, ${(0.5 - 0.5 / MG).toFixed(8)}); return textureLod(uGeo, vec2((f / ${FM.toFixed(1)} * ${(NG - 1).toFixed(1)} + 0.5) / ${NG.toFixed(1)}, clamp(s, 0.002, 0.998)), 0.0).rg; }
// il gas gira più in fretta vicino al centro: due disegni sfasati che si danno il cambio ogni dodici secondi, così non si avvolge mai troppo.
// orma: quanto disco sta in un pixel (angolo, logaritmo del raggio). I filamenti più fini di un pixel si sfumano, contando anche quanto li ha stirati la rotazione: se no farebbero righe false
float gas(float az, float r, float z, vec2 orma, float lod){
  float w = uLuce.w * pow(3.0 / max(r, 2.0), 1.5), lr = log(r), s = 0.0;
  for (int a = 0; a < 2; a++){ float q = uStato.w / 12.0 + 0.5 * float(a), e = fract(q), k = fract(sin((floor(q) * 2.0 + float(a)) * 91.7 + 3.1) * 43.7), av = w * (e + 0.3) * 12.0, x = (az - av) / TAU, ox = orma.x + smoothstep(2.0, 2.25, r) * 1.5 * av * orma.y;
    float n = textureLod(uRum, vec2(x * 2.0 + k, lr * 0.62 + k * 5.0 + z), max(lod, log2(max(ox * 220.0, orma.y * 220.0) + 1e-4))).r, m = textureLod(uRum, vec2(x * 5.0 - k, lr * 1.9 + k * 3.0 - z), max(lod + 1.0, log2(max(ox * 550.0, orma.y * 650.0) + 1e-4))).g; s += (1.0 - abs(2.0 * e - 1.0)) * (0.62 * n + 0.38 * m); }
  return s;
}
// il disco attraversato in quel punto: colore già smorzato, opacità. Sotto i tre raggi il gas precipita e si dirada, e a uno e mezzo non ce n'è più: chi cade se lo vede finire davanti a poco a poco, prima dell'orizzonte
vec4 foglio(vec3 p, float u, float v, float Lz, float ene, float R, float ord, vec2 orma){
  float r = 1.0 / max(u, 1e-3); if (r < uFoglio.x || r > uFoglio.y) return vec4(0.0);
  float n = gas(atan(dot(p, uY), dot(p, uX)), r, ord * 0.13, orma, ord * 2.2), uo = min(u, 1.0 / 3.0), g = sqrt(1.0 - 1.5 * uo) / (1.0 - sqrt(0.5 * uo * uo * uo) * Lz) * (1.0 - u) / (1.0 - uo); g = clamp(g * ene, 0.05, 6.0);          // il gas gira in tondo fino a tre raggi dall'orizzonte, poi cade
  float T = uLuce.x * pow(3.4 / max(r, 2.2), 0.46), d = smoothstep(1.5, 2.9, r) * pow(4.0 / max(r, 3.0), 0.9) * (0.1 + 2.1 * n * n) * (1.0 - smoothstep(0.45 * uFoglio.y, uFoglio.y, r + 5.0 * (n - 0.5))) * (1.0 - smoothstep(0.78 * uFoglio.y, 0.99 * uFoglio.y, r));
  if (uStato.y > 0.5) d *= mix(0.12, 1.0, smoothstep(2.3, 3.4, r));          // oltre il centro si guarda tutto da lontano: il gas che cade, rado e quasi spento, non deve coprire la luce del cielo
  float S = min(sqrt(1.0 + v * v / max(1e-3, u * u * (1.0 - min(u, 0.95)))), 30.0), al = 1.0 - exp(-uFoglio.w * d * min(S / max(R, 0.12), 9.0)), Tg = clamp(T * g, 900.0, 60000.0);
  return vec4(blackbody(Tg) * pow(planckRatio(Tg, uLuce.x).y, 0.6) * (0.32 + 1.9 * n * n) * uLuce.y * al, al);
}
// il cielo dell'universo nuovo, immaginato: appena nato è una nebbia che brilla, poi si raffredda e si apre, e restano le stelle, color ambra
vec3 giovane(vec3 d, vec3 dx, vec3 dy, float gir, vec3 asse, float st){
  float K = uAria.y, velo = smoothstep(0.04, 0.8, K); vec3 c = vec3(0.0);
  if (velo > 0.001){ float lo = atan(d.y, d.x) / TAU, la = asin(clamp(d.z, -1.0, 1.0)) / PI, L = log2(max(41.0 * (length(dx) + length(dy)), 1e-3)), s = uStato.w * 0.0005, polo = smoothstep(0.47, 0.33, abs(la));
    float a = mix(0.5, textureLod(uRum, vec2(lo * 2.0 + s, la * 1.6), max(L + 1.6, 1.2)).b, polo), b = mix(0.5, textureLod(uRum, vec2(lo * 5.0 - s, la * 4.0 + 0.3 + 0.1 * a), max(L + 2.3, 1.0)).b, polo), n = 0.62 * a + 0.38 * b;
    c = mix(mix(vec3(0.42, 0.3, 0.5), vec3(0.98, 0.56, 0.46), smoothstep(0.1, 0.4, K + 0.16 * (n - 0.5))), mix(vec3(1.0, 0.76, 0.5), vec3(1.0, 0.95, 0.86), smoothstep(0.6, 0.95, K)), smoothstep(0.34, 0.66, K + 0.2 * (n - 0.5)));          // i colori di un'alba all'incontrario: bianco, oro, rosa, viola
    c *= mix(0.85 + 0.3 * n, 0.2 + 1.7 * n * n, smoothstep(1.0, 0.45, K)) * velo * mix(0.3, 1.0, K); }
  if (velo < 0.999){ vec3 q = cielo(d, dx, dy, gir, asse, st); float l = dot(q, vec3(0.3, 0.5, 0.2)); c += l * mix(vec3(1.42, 0.8, 0.62), vec3(1.05, 0.98, 0.9), smoothstep(0.15, 0.9, l)) * (1.0 - velo); }
  return c;
}
// i grani dello spazio, come li immagina la gravità ad anelli: anelli piccolissimi infilati uno nell'altro, come una cotta di maglia. È un'idea, non un calcolo.
// Il disegno sta sul piano della lente, dove i cerchi restano cerchi da qualunque parte ci si giri; uAria.w è quanto si è ingrandito
vec3 grani(vec3 d){
  float cv = dot(d, V), s = 1.0 + cv; if (s < 0.04) return vec3(0.0); vec2 p = (d - V * cv).xy / s * uAria.w; float w = max(length(vec2(length(dFdx(p)), length(dFdy(p)))) * 0.7071, 1e-5), fino = 1.0 - smoothstep(0.09, 0.3, w); if (fino <= 0.0) return vec3(0.0);
  vec4 z = vec4(-9.0), o = vec4(0.0); vec3 l0 = vec3(0.0), l1 = l0, l2 = l0, l3 = l0, alone = l0; const float R = 0.61; float lar = 0.02 + 0.62 * w, forza = min(1.0, 1.7 * 0.02 / lar + 0.12);
  for (int k = 0; k < 18; k++){ float m = k < 9 ? 0.0 : 1.0; vec2 g = vec2(float(k % 3), float((k / 3) % 3)) - 1.0, c = floor(p - 0.5 * m + 0.5) + g + 0.5 * m; vec3 h = hash33(vec3(c * 2.0, 7.0)); float tr = uStato.w * (1.2 + 1.6 * h.x) + h.y * TAU; c += 0.03 * vec2(cos(tr), sin(tr * 1.13)); vec2 e = p - c; float r = length(e), q = abs(r - R * (1.0 + 0.025 * sin(tr * 0.7)));
    vec3 t = mix(vec3(1.0, 0.64, 0.26), vec3(0.36, 0.6, 1.0), smoothstep(0.35, 0.65, h.z)) * (0.3 + 1.5 * h.x * h.x * h.x); alone += t * exp(-q * 13.0) * 0.1; if (q > 5.0 * lar) continue;
    float a = (m < 0.5 ? 1.0 : -1.0) * dot(e, vec2(0.924, 0.383)) / max(r, 1e-3), f = q * q / (lar * lar), co = exp(-0.2 * f); t *= exp(-f) * (0.7 + 0.5 * a);          // a: quanto sta in alto in quel punto. L'asse è inclinato: se fosse dritto, due anelli uno sopra l'altro si scambierebbero di posto proprio dove s'incrociano, e si vedrebbe un taglio
    if (a > z.x){ z = vec4(a, z.xyz); o = vec4(co, o.xyz); l3 = l2; l2 = l1; l1 = l0; l0 = t; } else if (a > z.y){ z = vec4(z.x, a, z.yz); o = vec4(o.x, co, o.yz); l3 = l2; l2 = l1; l1 = t; } else if (a > z.z){ z = vec4(z.xy, a, z.z); o = vec4(o.xy, co, o.z); l3 = l2; l2 = t; } else if (a > z.w){ z.w = a; l3 = t; } }
  return ((l0 + (1.0 - o.x) * (l1 + (1.0 - o.y) * (l2 + (1.0 - o.z) * l3))) * 1.5 * forza + alone) * fino * mix(0.25, 1.0, smoothstep(-0.6, 0.7, cv));          // l'anello che passa sotto si interrompe dove l'altro gli passa sopra
}
void main(){
  vec2 q0 = vQ * 0.5 * uLente.z; vec3 d = normalize(uVista * vec3(2.0 * q0, dot(q0, q0) - 1.0));        // lente stereografica: larga quanto serve, e i cerchi restano cerchi
  float ct = dot(d, V), dopo = uStato.y; vec3 et = d - V * ct; float st = max(length(et), 1e-6), a = atan(st, ct); et /= st;
  float px = length(vec2(length(dFdx(d)), length(dFdy(d)))) * 0.7071, ene = 1.0 / max(1.0 - uStato.x * ct, 1e-3), b = st * ene / (uStato.x * uStato.x); vec3 er = dopo > 0.5 ? V : -V, col = vec3(0.0);
  float An = dot(uN, er), Bn = dot(uN, et), R = max(sqrt(An * An + Bn * Bn), 1e-5), f1 = atan(-An, Bn), Lz = -b * dot(cross(er, et), uN); if (f1 < 0.0) f1 += PI;
  float sp[3], aj[3], da[3]; for (int j = 0; j < 3; j++){ float l = uReg[j].y < 0.0 ? -1.0 : 1.0; da[j] = (a - uReg[j].x) * l; aj[j] = uReg[j].x + l * max(da[j], 0.04 * px); sp[j] = leggi(j, aj[j]); }      // sul bordo la luce fa infiniti giri: ci si ferma a un soffio, e angolo e curva si leggono nello stesso punto
  for (int j = 0; j < 3; j++){
    float bj = sin(aj[j]) / max(1.0 - uStato.x * cos(aj[j]), 1e-3) / (uStato.x * uStato.x); if (abs(a - uReg[j].x) < 4.0 * px) bj = uReg[j].w > 1.5 ? max(bj, ${(BC * 1.000004).toFixed(6)}) : min(bj, ${(BC * 0.999996).toFixed(6)});          // vicino al bordo il raggio deve stare dalla parte giusta: quelli che scappano e quelli che cadono hanno forme diverse
    vec3 o = j < 2 ? cos(sp[j]) * er + sin(sp[j]) * et : vec3(0.0), dx = dFdx(o), dy = dFdy(o); vec2 q[4], om[4];
    for (int k = 0; k < 4; k++){ float f = f1 + PI * float(k); vec3 p = cos(f) * er + sin(f) * et; q[k] = raggio(clamp(j == 0 ? sp[0] - f : sp[2] + f, 0.0, ${FM.toFixed(1)}), bj); float lr = log(max(q[k].x, 1e-3)); om[k] = vec2(length(vec2(length(dFdx(p)), length(dFdy(p)))), length(vec2(dFdx(lr), dFdy(lr)))); }
    if (sp[j] < 0.0 || da[j] <= 0.0) continue; float Tr = 1.0, lon = da[j] / px, orl = smoothstep(0.0, 2.4, lon); vec3 c = vec3(0.0);
    if (j != 1 && uAria.x > 0.0) for (int k = 0; k < 4; k++){ float f = f1 + PI * float(k); if (j == 0 && f > sp[0]) break; bool bordo = k > 0 && orl < 1.0, giu = q[k].x > 30.0 || uReg[j].w > 2.5; if (giu && !bordo){ if (j == 2 && k > 0) break; continue; } vec3 p = cos(f) * er + sin(f) * et; vec4 w = giu ? vec4(0.0) : foglio(p, q[k].x, q[k].y, Lz, ene, R, float(k), om[k]); if (bordo) w = mix(foglio(p, 0.42, 0.3, Lz, ene, R, float(k), vec2(9.0)), w, 1.0 - pow(1.0 - orl, 2.4)); w *= uAria.x; c += Tr * w.rgb; Tr *= 1.0 - w.a; }          // proprio sul bordo si vede l'anello di luce: tanti giri di gas in un pixel solo, cioè il loro colore medio
    if (j < 2){
      if (max(length(dx), length(dy)) > 0.3){ dx = vec3(0.3, 0.0, 0.0); dy = vec3(0.0, 0.3, 0.0); } pxLoc = clamp(0.5 * (length(dx) + length(dy)), 1e-5, uLuce.z * 3.0);      // una stella è grande un pixel dello schermo, e dove la lente la ingrandisce non più di tre
      ciLoc = j == 0 ? vec4(uCielo.xyz, 1.0) : vec4(1.0, 1.5, 1.5, 1.0); mat3 G = j == 0 ? uGal : uGal2; vec3 s = j == 0 ? cielo(G * o, G * dx, G * dy, sp[j], G * V, st) + vec3(0.9, 0.96, 1.12) * 0.0187 * (uCielo.w - 1.0) * smoothstep(0.004, 0.05, 0.5 * (length(dx) + length(dy))) : giovane(G * o, G * dx, G * dy, sp[j], G * V, st);
      float k = pow(ene, 1.15); vec3 t = ene > 1.0 ? mix(vec3(1.0), vec3(0.55, 0.78, 1.35), 1.0 - 1.0 / ene) : mix(vec3(1.0), vec3(1.35, 0.72, 0.38), 1.0 - ene);        // andandole incontro la luce è più forte e più azzurra; alle spalle si spegne nel rosso
      if (j == 1){ k = mix(sqrt(min(k, 5.0)), min(k, 5.0), smoothstep(0.6, 1.0, uAria.y)); t = mix(vec3(1.0), t, 0.35); s = mix(blackbody(mix(1500.0, 4300.0, smoothstep(0.15, 0.95, uAria.y))) * 0.95 * smoothstep(0.0, 0.35, uAria.y), s, smoothstep(0.0, 3.0, lon)); orl = smoothstep(0.0, 1.0, lon); }
      c += Tr * s * k * t * orl;
    }
    col += c * (j == 0 ? uCielo.w : 1.0);
  }
  if (dopo > 0.5 && uReg[1].w > 0.5){ float c = uReg[1].x, q = a / max(c, 1e-4), g = smoothstep(0.62, 0.12, c); col += blackbody(4700.0) * uAria.y * g * (0.5 * exp(-max(q - 1.0, 0.0) * 2.6) * smoothstep(1.0, 0.0, (c - a) / px) + 0.05 * exp(-a / 0.16) * smoothstep(0.0, 0.06, c)); }      // il primo punto di luce, e il suo alone
  if (uAria.z > 0.003) col = col * (1.0 - uAria.z) + grani(d) * uAria.z;
  float mx = max(col.r, max(col.g, col.b)); col *= 2.2 * (1.0 - exp(-mx / 2.2)) / max(mx, 1e-4);          // la luce più forte si comprime senza cambiare colore
  outColor = vec4(col * uStato.z, uStato.z);
}`;

// ----------------------------------------------------------------------------------------------- la clessidra: il vetro, e la sabbia che è fatta di stelle
const NV = 9000, NS = 26000;
const V_CLESSIDRA = /* glsl */ `precision highp float; precision highp int;
in float aId; uniform mat3 uR; uniform vec4 uP, uS; uniform float uPx, uT; out vec3 vC;        // uP: proiezione, altezza sullo schermo, distanza;  uS: luce, sabbia già scesa, giro, -
vec3 h3(float n){ return fract(sin(vec3(n * 12.9898, n * 78.233 + 1.7, n * 39.425 + 4.1)) * vec3(43758.5453, 22578.1459, 19642.3490)); }
float vetro(float y){ float a = abs(y), c = smoothstep(0.0, 0.62, a); return 0.032 + 0.44 * c * c * (1.0 - 0.36 * smoothstep(0.66, 1.0, a)); }        // quanto è larga a quell'altezza
void main(){
  float id = float(gl_VertexID), TAU = 6.2831853; vec3 h = h3(id * 0.37 + 0.5), g = h3(id * 0.73 + 9.1), p, c; float k = 1.0, w = 0.0042;
  if (id < ${NV}.0){         // il vetro: anelli, meridiani e i due piatti
    float a = TAU * h.x, y; if (h.y < 0.2){ y = sign(g.x - 0.5); float r = 0.47 * sqrt(g.y); if (g.z < 0.55) r = 0.47; p = vec3(r * cos(a), y * 1.01, r * sin(a)); c = vec3(1.0, 0.66, 0.26); k = 0.5; }
    else { if (h.y < 0.52) y = (floor(g.x * 19.0) - 9.0) / 9.0; else { y = 2.0 * g.x - 1.0; a = floor(h.x * 22.0) / 22.0 * TAU; } float r = vetro(y); p = vec3(r * cos(a), y, r * sin(a)); c = vec3(0.36, 0.55, 1.0); k = 0.34; }
  } else {                   // la sabbia: ogni granello ha il suo turno per scendere
    float q = (id - ${NV}.0) / ${NS}.0, F = uS.y, e = F - q, su = 1.0, y, r, a = TAU * h.x; c = h.z < 0.62 ? mix(vec3(1.0, 0.72, 0.36), vec3(1.0, 0.9, 0.7), g.x) : mix(vec3(0.5, 0.68, 1.0), vec3(0.85, 0.92, 1.0), g.x); k = 0.35 + 2.2 * pow(g.y, 7.0);
    float cima = 0.8 * pow(max(1.0 - F, 0.0), 0.42), monte = -1.0 + 0.72 * pow(F, 0.55);
    if (e < 0.0){ float z = pow(h.y, 0.42); y = max(0.012, cima * z); float cono = 0.1 * exp(-pow(max(1.0 - F, 0.0), 0.4) * 1.5); r = vetro(y) * 0.95 * sqrt(g.z); y -= cono * (1.0 - r / vetro(y)) * z; }         // ancora sopra: la superficie si abbassa, con la conca in mezzo
    else if (e < 0.035){ float t = e / 0.035; y = mix(0.012, monte + 0.1, t * t); r = 0.012 * sqrt(g.z) * (1.0 + 1.6 * t); k *= 1.5; c = mix(c, vec3(1.0, 0.93, 0.78), 0.5); }                                    // il filo che cade
    else { r = vetro(-0.8) * 0.97 * sqrt(g.z); float top = monte + 0.16 * (1.0 - r / 0.34); y = mix(-1.0, max(top, -0.995), pow(h.y, 0.7)); r = min(r, vetro(y) * 0.95); }                                       // il mucchio
    p = vec3(r * cos(a), y, r * sin(a)); k *= 0.75 + 0.25 * sin(uT * (0.7 + 2.0 * g.x) + h.y * TAU);
  }
  float cg = cos(uS.z), sg = sin(uS.z); p.xy = mat2(cg, sg, -sg, cg) * p.xy; vec3 v = uR * p; float z = uP.w - v.z; gl_Position = vec4(v.x * uP.x, v.y * uP.y + uP.z * z, (z - 0.02) * 0.999, z);
  float pp = uPx * w / max(z, 0.02), s = clamp(pp, 1.4, 9.0); vC = c * k * uS.x * min(1.0, pp * pp / (s * s)) * smoothstep(0.05, 0.4, z); gl_PointSize = s; if (vC.r + vC.g + vC.b < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const F_CLESSIDRA = /* glsl */ `precision highp float; in vec3 vC; layout(location = 0) out vec4 o; void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float r = dot(c, c); if (r > 1.0) discard; o = vec4(vC * (1.0 - r) * (1.0 - r) * 1.6, 1.0); }`;


const norma = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const giraY = (y, p) => { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(p), d = Math.sin(p); return [a, 0, b, -b * d, c, a * d, -b * c, -d, a * c]; };

export class Caduta {
  constructor(scena) { this.scena = scena; this.mesh = null; this.ora = 0; this.trema = 0; this._w = NaN; }
  // si prepara a pezzetti (a ogni yield ci si può fermare)
  *crea(skyTex) {
    if (this.mesh) return; let r; const a = rumore(); while (!(r = a.next()).done) yield; const rum = r.value, b = raggi(); while (!(r = b.next()).done) yield; const geo = r.value;
    const V4 = (...q) => ({ value: new THREE.Vector4(...q) }), V3 = (q) => ({ value: new THREE.Vector3(...q) }), M3 = (q) => { const m = new THREE.Matrix3(); if (q) m.set(...q); return { value: m }; };
    this.dati = new Float32Array(N * 3); this.tex = new THREE.DataTexture(this.dati, N, 3, THREE.RedFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true;
    const n = norma([0.12, Math.cos(0.16), Math.sin(0.16)]), x = norma(croce(n, [0, 0, 1]));            // il disco è quasi orizzontale: si cade appena sopra di lui
    this.u = { uLogFc: { value: 0 }, uLente: V4(1, 1, 1, 0), uStato: V4(), uAria: V4(), uN: V3(n), uX: V3(x), uY: V3(croce(n, x)), uGal: M3(giraY(0.6, 0.35)), uGal2: M3(giraY(2.6, -0.45)), uVista: M3(), uReg: { value: [0, 1, 2].map(() => new THREE.Vector4()) },
      uCielo: V4(1, 1.25, 1.1, 1), uLuce: V4(4300, 0.62, 0.001, TAU / 9), uFoglio: V4(1.5, 15, 0.06, 1.3), uTab: { value: this.tex }, uGeo: { value: geo }, uRum: { value: rum }, uSky: { value: liscio(skyTex) } };
    const m = (vs, fs, u, tipo) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: u, ...tipo });
    this.mesh = this.scena._posa(new THREE.Mesh(quadro(), m(V_CADUTA, F_CADUTA, this.u, STRATO)), this.scena.B, 4); this.mesh.visible = false;
    this.uc = { uR: M3(), uP: V4(), uS: V4(), uPx: { value: 1000 }, uT: { value: 0 } }; const g = new THREE.BufferGeometry(); g.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(NV + NS), 1)); g.setAttribute('position', g.getAttribute('aId')); g.setDrawRange(0, NV + NS); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    this.sabbia = this.scena._posa(new THREE.Points(g, m(V_CLESSIDRA, F_CLESSIDRA, this.uc, LUCE)), this.scena.B, 6); this.sabbia.visible = false;
  }
  // s: lo stato del film; v: la vista (vedi Scena.passo), più fy e fp: di quanto chi guarda si è girato con il dito
  passo(s, v, lu) {
    if (!this.mesh) return; const u = this.u, dt = v.dt; this.ora = (this.ora + dt) % 5200; this.trema = (this.trema + dt) % (200 * Math.PI);
    this.mesh.visible = s.cad * lu > 0.003; this.sabbia.visible = s.cle * lu > 0.003;
    // nel punto più grande il cerchio nero prende il 92% del lato corto: dove sta spostato in su (di lato, quadrato, orizzontale) la lente si allarga quanto basta perché ci stia intero (sta)
    if (this.mesh.visible) {
      const r = Math.max(4e-4, RAGGIO(s.cadw)), dopo = s.cadw > 0;
      if (this._w !== s.cadw) { this._w = s.cadw; tabelle(r, dopo, s.cadd > 0).forEach((q, j) => { if (q) this.dati.set(q.T, j * N); u.uReg.value[j].set(q ? q.c : 0, q ? q.f - q.c : 1, FITTO, !q ? 0 : j === 2 && r <= 1.5 ? 3 : j === 0 && !dopo && r > 1.5 ? 2 : 1); }); this.tex.needsUpdate = true; }
      const sta = Math.min(1, (0.965 - (v.alto || 0)) / (0.92 * Math.min(1, v.P[1] / v.P[0]))), L = s.cadl * 0.3157 / ((v.corto || 0.3157) * sta), M = giraY(v.fy + s.cadg, v.fp); u.uLuce.value.y = 0.62 * lerp(0.4, 1, smoothstep(2.5, 14, r)); u.uLuce.value.x = dopo ? lerp(4300, 6600, smoothstep(1.3, 3, r)) : 4300; this.spento = s.cad * lerp(0.94, 0.4, dopo ? smoothstep(1, 3, r) * s.cadn : 0); u.uLente.value.set(1 / v.P[0], 1 / v.P[1], L, v.alto || 0); u.uLuce.value.z = 2 * L / (v.P[1] * v.h); u.uStato.value.set(Math.sqrt(1 / r), dopo ? 1 : 0, s.cad * lu, this.ora); u.uAria.value.set(s.cadd, s.cadn, s.cads, s.cadz); u.uCielo.value.w = dopo ? 1 + 4.6 * smoothstep(1.3, 3.2, r) : 1;          // lontani dal buco bianco l'occhio si abitua al buio, e la sua luce si vede tutta
      u.uVista.value.set(M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]);
    }
    if (this.sabbia.visible) { const c = this.uc; c.uT.value = this.trema; c.uR.value.set(...(v.Rc || giraY(v.fy * 1.2 + this.ora * 0.05, -0.12 - v.fp * 0.6))); c.uP.value.set(v.P[0], v.P[1], v.alto || 0, s.cled / Math.min(1, (1 - (v.alto || 0)) / (v.P[1] > v.P[0] * 1.01 ? 0.83 : 0.78))); c.uS.value.set(s.cle * lu, s.clef, s.cler, 0); c.uPx.value = v.P[1] * v.h / 2; }
  }
}
