// La Stazione Spaziale Internazionale in tre dimensioni: geometria scritta qui, in metri, con le misure vere (traliccio di 109 m, otto ali
// solari di 35 × 12 m, moduli da 4 m), senza modelli da scaricare. Assi del corpo: X avanti (la velocità), Y a dritta, Z verso la Terra.
// Le ali inseguono il Sole come quelle vere: il traliccio esterno gira attorno a Y (angolo alfa), ogni ala attorno al proprio albero (beta).
// Si disegna a parte, in un'immagine con quattro campioni per punto, e poi si posa nella scena: senza, i tralicci sottili tremolerebbero.
import * as THREE from 'three';
import { clamp, smoothstep, vdot, vsub, vscale, vcross, vnorm, vlen } from './util.js';

export const RAGGIO_M = 55;                                   // metà della larghezza: corrisponde a R = 0,055 km
const EXT = 66;                                               // tutto ciò che si disegna sta entro questi metri dal centro
// materiali: 0 bianco americano · 1 coperte russe · 2 radiatori · 3 ali · 4 metallo · 5 oro (coperte isolanti) · 6 ali nuove (iROSA) · 7 finestre · 8 luce rossa · 9 luce verde · 10 scuro
const [BIA, RUS, RAD, ALA, MET, ORO, ROSA, FIN, LR, LV, SCU] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function costruisci() {
  const P = [], N = [], U = [], M = [], I = [];
  let part = 0, piv = 0;                                      // 0 fermo · 1 gira con alfa (x = verso il Sole, z = lungo gli alberi) · 2 ala (gira anche con beta)
  const quad = (a, b, c, d, n, mat, w, h) => {
    const k = P.length / 3;
    for (const p of [a, b, c, d]) { P.push(...p); N.push(...n); M.push(mat, part, piv); }
    U.push(0, 0, w, 0, w, h, 0, h); I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  // parallelepipedo con assi qualunque: centro, semiassi (vettori)
  const boxV = (c, u, v, w, mat) => {
    const at = (i, j, k) => [0, 1, 2].map((q) => c[q] + i * u[q] + j * v[q] + k * w[q]), L = (x) => 2 * vlen(x);
    for (const [A, B, C, la, lb] of [[u, v, w, L(v), L(w)], [v, w, u, L(w), L(u)], [w, u, v, L(u), L(v)]]) {
      const n = vnorm(A), g = (s, i, j) => [0, 1, 2].map((q) => c[q] + s * A[q] + i * B[q] + j * C[q]);
      quad(g(1, -1, -1), g(1, 1, -1), g(1, 1, 1), g(1, -1, 1), n, mat, la, lb); quad(g(-1, -1, -1), g(-1, 1, -1), g(-1, 1, 1), g(-1, -1, 1), vscale(n, -1), mat, la, lb);
    }
    return at;
  };
  const box = (x, y, z, sx, sy, sz, mat) => boxV([x, y, z], [sx / 2, 0, 0], [0, sy / 2, 0], [0, 0, sz / 2], mat);
  const base = (d) => { const r = Math.abs(d[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], u = vnorm(vcross(d, r)); return [u, vcross(d, u)]; };
  const trave = (a, b, s, mat = MET) => { const d = vsub(b, a), [u, v] = base(vnorm(d)); boxV([0, 1, 2].map((q) => (a[q] + b[q]) / 2), vscale(d, 0.5), vscale(u, s / 2), vscale(v, s / 2), mat); };
  // cilindro o tronco di cono lungo la direzione d, da «a», con i tappi
  const cil = (a, d, len, r0, r1 = r0, mat = BIA, seg = 20, tappi = true) => {
    d = vnorm(d); const [u, v] = base(d), sl = (r0 - r1) / len, k0 = P.length / 3;
    const pt = (r, h, i) => { const t = i / seg * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); return [[0, 1, 2].map((q) => a[q] + d[q] * h + r * (c * u[q] + s * v[q])), vnorm([0, 1, 2].map((q) => c * u[q] + s * v[q] + sl * d[q]))]; };
    for (let i = 0; i <= seg; i++) for (const [r, h] of [[r0, 0], [r1, len]]) { const [p, n] = pt(r, h, i); P.push(...p); N.push(...n); M.push(mat, part, piv); U.push(i / seg * 2 * Math.PI * Math.max(r0, r1), h); }
    for (let i = 0; i < seg; i++) { const k = k0 + i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
    if (tappi) for (const [r, h, s] of [[r0, 0, -1], [r1, len, 1]]) {
      if (r < 0.05) continue; const k = P.length / 3, c = [0, 1, 2].map((q) => a[q] + d[q] * h);
      P.push(...c); N.push(...vscale(d, s)); M.push(mat, part, piv); U.push(0, 0);
      for (let i = 0; i <= seg; i++) { const [p] = pt(r, h, i); P.push(...p); N.push(...vscale(d, s)); M.push(mat, part, piv); U.push(p[0] - c[0] + p[1] - c[1], p[2] - c[2]); }
      for (let i = 1; i <= seg; i++) I.push(k, k + i, k + i + 1);
    }
  };
  // modulo pressurizzato: corpo, due colletti e anelli
  const modulo = (a, d, len, r, mat = BIA) => {
    d = vnorm(d); const at = (h) => [0, 1, 2].map((q) => a[q] + d[q] * h), c = Math.min(0.9, len * 0.12);
    cil(at(0), d, c, r * 0.62, r, mat); cil(at(c), d, len - 2 * c, r, r, mat, 24, false); cil(at(len - c), d, c, r, r * 0.62, mat);
    for (const h of [c, len / 2, len - c]) cil(at(h - 0.12), d, 0.24, r * 1.03, r * 1.03, MET, 24);
  };
  // traliccio a sezione quadrata lungo Y
  const traliccio = (y0, y1, s, passo) => {
    const n = Math.max(1, Math.round(Math.abs(y1 - y0) / passo)), an = [[-s, -s], [s, -s], [s, s], [-s, s]];
    for (const [x, z] of an) trave([x, y0, z], [x, y1, z], 0.34);
    for (let i = 0; i <= n; i++) {
      const y = y0 + (y1 - y0) * i / n, y2 = y0 + (y1 - y0) * (i + 1) / n;
      for (let k = 0; k < 4; k++) {
        const [a, b] = [an[k], an[(k + 1) % 4]]; trave([a[0], y, a[1]], [b[0], y, b[1]], 0.26);
        if (i < n) { const [p, q] = (i + k) % 2 ? [a, b] : [b, a]; trave([p[0], y, p[1]], [q[0], y2, q[1]], 0.17); }
      }
    }
  };
  let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;

  // ---- traliccio centrale (S0, S1, P1): fermo; apparecchi dentro e fuori, rotaia e carrello
  traliccio(-20.4, 20.4, 2.1, 3.4);
  for (let y = -19; y <= 19; y += 1.9) box((rnd() - 0.5) * 1.6, y + rnd() * 0.5, (rnd() - 0.5) * 1.8, 1.2 + rnd() * 1.6, 0.9 + rnd() * 0.9, 1 + rnd() * 1.6, [BIA, BIA, MET, ORO, SCU][Math.floor(rnd() * 5)]);
  for (const x of [-0.6, 0.6]) trave([2.35, -20, x], [2.35, 20, x], 0.14, MET);
  box(2.9, 5, 0, 1, 2.6, 2.4, MET); box(0, 0, 2.3, 4, 5, 0.8, BIA);
  // radiatori grandi: tre pannelli per lato, rivolti all'indietro e di taglio rispetto alla Terra
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = s * (9.2 + i * 3.7), dir = vnorm([-1, 0, 0.32]), n = [0.305, 0, 0.952];
    trave([-1.8, y, 0.4], [-4.2, y, 1.1], 0.3);
    for (let j = 0; j < 8; j++) { const r = 5.4 + j * 2.72; boxV([dir[0] * r, y, dir[2] * r], vscale(dir, 1.3), [0, 1.66, 0], vscale(n, 0.06), RAD); }
  }
  // ---- traliccio esterno e ali: girano con alfa
  for (const s of [-1, 1]) {
    part = 1;
    cil([0, s * 20.6, 0], [0, s, 0], 1.1, 2.3, 2.3, MET, 28); traliccio(s * 21.9, s * 34, 1.7, 3.1); traliccio(s * 34, s * 37.6, 1.1, 1.8); traliccio(s * 37.6, s * 53.6, 1.6, 3.2);
    for (let k = 0; k < 7; k++) box((rnd() - 0.5) * 1.4, s * (24 + k * 4.1), (rnd() - 0.5) * 1.4, 1 + rnd() * 1.4, 1.2 + rnd(), 1 + rnd() * 1.4, [BIA, MET, ORO][Math.floor(rnd() * 3)]);
    for (const [y, nuove] of [[32.2, s > 0 ? 3 : 2], [48.2, s > 0 ? 1 : 3]]) {
      part = 1;
      // radiatore delle ali: di taglio rispetto al Sole, dalla parte in ombra
      for (let j = 0; j < 7; j++) box(-3.4 - j * 1.75, s * y - s * 3.4, 0, 1.66, 3.2, 0.1, RAD);
      cil([0, s * y, -2.6], [0, 0, 1], 5.2, 0.75, 0.75, MET, 14);
      part = 2; piv = s * y;
      for (const v of [-1, 1]) {
        for (const w of [-1, 1]) for (let j = 0; j < 4; j++) { const z0 = 3.6 + j * 7.95; quad([0, w * 0.55, v * z0], [0, w * 5.6, v * z0], [0, w * 5.6, v * (z0 + 7.85)], [0, w * 0.55, v * (z0 + 7.85)], [1, 0, 0], ALA, 5.05, 7.85); }
        trave([-0.35, 0, v * 2.4], [-0.35, 0, v * 35.4], 0.42, MET); box(-0.1, 0, v * 3.2, 0.6, 11.4, 0.6, BIA); box(-0.1, 0, v * 35.4, 0.45, 11.4, 0.45, BIA);
        // le ali nuove, arrotolabili, montate davanti a sei delle vecchie (2021–2023)
        if (nuove & (v > 0 ? 1 : 2)) {
          const a = [1.1, 0, v * 3.4], b = [4.1, 0, v * 21.6], n = vnorm([Math.abs(b[2] - a[2]), 0, -v * (b[0] - a[0])]);
          for (const w of [-1, 1]) quad([a[0], w * 0.12, a[2]], [a[0], w * 2.95, a[2]], [b[0], w * 2.95, b[2]], [b[0], w * 0.12, b[2]], n, ROSA, 2.83, 18.4);
          for (const w of [-3.05, 3.05]) trave([a[0], w, a[2]], [b[0], w, b[2]], 0.16, BIA); trave([b[0], -3.1, b[2]], [b[0], 3.1, b[2]], 0.22, BIA); trave([0, 0, v * 3.2], a, 0.3, MET);
        }
      }
      piv = 0;
    }
  }
  part = 0;
  // ---- moduli americani, europeo e giapponesi (sotto il traliccio)
  const Z = 4.9;
  modulo([-4.2, 0, Z], [1, 0, 0], 8.5, 2.15);                                                       // Destiny
  modulo([4.5, 0, Z], [1, 0, 0], 7.2, 2.2);                                                         // Harmony
  modulo([8.2, 2.3, Z], [0, 1, 0], 6.9, 2.24); box(8.2, 9.9, Z, 2.6, 1.6, 2.4, MET);                // Columbus
  modulo([8.2, -2.3, Z], [0, -1, 0], 11.2, 2.2); modulo([8.2, -10.4, Z - 2.1], [0, 0, -1], 4.2, 2.2);  // Kibo e il suo magazzino
  box(8.2, -16.6, Z + 0.6, 5, 5.4, 2.6, MET); for (let i = 0; i < 6; i++) box(6.4 + (i % 3) * 1.8, -15.2 - Math.floor(i / 3) * 2.8, Z - 1.4, 1.3, 1.9, 1.5, [ORO, BIA, SCU][i % 3]);
  trave([9.4, -13.7, Z - 1.6], [10.6, -15.8, Z - 4.4], 0.3, BIA); trave([10.6, -15.8, Z - 4.4], [9.6, -19.4, Z - 3.4], 0.28, BIA);
  cil([11.7, 0, Z], [1, 0, 0], 1.7, 1.05, 0.85, MET); cil([8.2, 0, Z - 2.2], [0, 0, -1], 1.5, 0.95, 0.85, MET);
  modulo([-10.3, 0, Z], [1, 0, 0], 5.6, 2.2);                                                       // Unity
  modulo([-7.5, 2.3, Z], [0, 1, 0], 3, 2); cil([-7.5, 5.3, Z], [0, 1, 0], 2.5, 1.1, 1.1, BIA); for (const x of [-9, -6]) cil([x, 4, Z - 1.5], [0, 1, 0], 1.4, 0.55, 0.55, ORO, 12);   // Quest
  modulo([-7.5, -2.3, Z], [0, -1, 0], 6.7, 2.2);                                                    // Tranquility
  cil([-7.5, -7.2, Z + 2], [0, 0, 1], 0.7, 1.35, 1.45, BIA, 6); cil([-7.5, -7.2, Z + 2.7], [0, 0, 1], 0.75, 1.42, 0.7, FIN, 6);                                                        // Cupola
  modulo([-5.2, -7.3, Z], [1, 0, 0], 4.6, 2); cil([-9.8, -7.3, Z], [-1, 0, 0], 4, 1.5, 1.4, BIA, 16);                                                                               // Leonardo e BEAM
  cil([-10.3, 0, Z], [-1, 0, 0], 2.1, 1, 0.95, SCU);                                                // PMA-1
  // ---- moduli russi
  modulo([-12.4, 0, Z], [-1, 0, 0], 12.4, 2.02, RUS);                                               // Zarja
  for (const s of [-1, 1]) box(-18, s * 2.6, Z, 3, 1.1, 0.35, SCU);
  cil([-24.8, 0, Z], [-1, 0, 0], 2.6, 1.15, 1.15, RUS); cil([-27.4, 0, Z], [-1, 0, 0], 3.4, 1.45, 1.45, RUS); cil([-30.8, 0, Z], [-1, 0, 0], 1.2, 1.45, 2.08, RUS, 24, false); cil([-32, 0, Z], [-1, 0, 0], 5.6, 2.08, 2.08, RUS, 24);   // Zvezda
  const alaRussa = (c, d, len, w, n) => { const u = vnorm(d); trave(c, [0, 1, 2].map((q) => c[q] + u[q] * 2.4), 0.3); for (let i = 0; i < 4; i++) { const h = 2.5 + (len - 2.5) / 4 * (i + 0.5); boxV([0, 1, 2].map((q) => c[q] + u[q] * h), vscale(u, (len - 2.5) / 8 - 0.05), vscale(vnorm(vcross(n, u)), w / 2), vscale(n, 0.04), ALA); } };
  for (const s of [-1, 1]) alaRussa([-34.4, s * 2, Z], [0, s, 0], 12.6, 3.1, [0, 0, -1]);
  modulo([-26, 0, Z + 1.2], [0, 0, 1], 6.2, 1.15, RUS); cil([-26, 0, Z - 1.1], [0, 0, -1], 4, 1.25, 1.1, RUS);                                                                      // (nodo) Pirs non c'è più: Poisk in alto
  modulo([-28.9, 0, Z + 1.4], [0, 0, 1], 13, 2.1, RUS); for (const s of [-1, 1]) alaRussa([-28.9, s * 2, Z + 9.6], [0, s, 0], 11.5, 2.9, [-1, 0, 0]);                               // Nauka
  cil([-28.9, 0, Z + 14.4], [0, 0, 1], 0.7, 0.8, 0.8, MET); cil([-28.9, 0, Z + 15.1], [0, 0, 1], 1.5, 0.9, 1.65, RUS); cil([-28.9, 0, Z + 16.6], [0, 0, 1], 1.5, 1.65, 0.9, RUS); // Pričal
  modulo([-14.4, 0, Z + 2], [0, 0, 1], 6, 1.17, RUS);                                               // Rassvet
  // ---- navicelle attraccate: Sojuz (sotto Rassvet), Progress (in coda), Dragon (davanti)
  const sojuz = (a, d, n) => { const at = (h) => [0, 1, 2].map((q) => a[q] + d[q] * h); cil(at(0), d, 2.5, 0.8, 1.1, RUS, 16); cil(at(2.5), d, 2.1, 0.8, 1.08, SCU, 16); cil(at(4.6), d, 2.4, 1.08, 1.34, RUS, 16); const w = vcross(d, n); for (const s of [-1, 1]) alaRussa(at(5.6), vscale(w, s), 5.2, 1.3, n); };
  sojuz([-14.4, 0, Z + 8], [0, 0, 1], [1, 0, 0]); sojuz([-37.6, 0, Z], [-1, 0, 0], [0, 0, -1]);
  cil([13.4, 0, Z], [1, 0, 0], 0.6, 0.85, 0.9, MET); cil([14, 0, Z], [1, 0, 0], 3.4, 1.05, 1.98, BIA, 24); cil([17.4, 0, Z], [1, 0, 0], 3.5, 1.86, 1.86, SCU, 24);
  // ---- Canadarm2 e antenne
  { const a = [3.2, 6, -2.2], b = [7.5, 9.5, -8.5], c = [13.6, 5.6, -5.2]; for (const p of [a, b, c]) box(...p, 0.9, 0.9, 0.9, BIA); trave(a, b, 0.42, BIA); trave(b, c, 0.42, BIA); trave(c, [14.6, 4.9, -4.2], 0.6, MET); }
  cil([0.4, 3.4, -2.4], [0, 0, -1], 2.2, 0.1, 0.1, MET, 6); cil([0.4, 3.4, -4.6], [0.3, 0.2, -1], 0.4, 0.25, 0.95, BIA, 16);
  for (const [y, m] of [[-20.4, LR], [20.4, LV]]) box(2.5, y, 2.5, 0.5, 0.5, 0.5, m);
  for (const x of [6.4, 10]) for (const s of [-1, 1]) cil([x, s * 1.95, Z + 0.9], [0, s, 0.25], 0.3, 0.26, 0.26, FIN, 10);
  cil([-1, 0, Z + 2.05], [0, 0, 1], 0.18, 0.34, 0.34, FIN, 12); for (let i = 0; i < 3; i++) cil([-33 - i * 1.4, 0, Z + 2], [0, 0, 1], 0.16, 0.24, 0.24, FIN, 10);

  const g = new THREE.BufferGeometry(), F = (a) => new Float32Array(a);
  g.setAttribute('position', new THREE.BufferAttribute(F(P), 3)); g.setAttribute('aN', new THREE.BufferAttribute(F(N), 3));
  g.setAttribute('aUV', new THREE.BufferAttribute(F(U), 2)); g.setAttribute('aM', new THREE.BufferAttribute(F(M), 3)); g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
  return g;
}

const POSA = /* glsl */ `
in vec3 position; in vec3 aN; in vec2 aUV; in vec3 aM;
uniform vec3 uA, uAm, uAn, uAw;                               // verso il Sole nel piano XZ; asse degli alberi; normale e larghezza delle ali (assi del corpo)
vec3 gira(vec3 p){ return aM.y < 0.5 ? p : aM.y < 1.5 ? uA * p.x + vec3(0.0, p.y, 0.0) + uAm * p.z : uAn * p.x + uAw * p.y + uAm * p.z; }
vec3 posto(){ return gira(position) + vec3(0.0, aM.z, 0.0); }`;
const VERT = /* glsl */ `precision highp float;${POSA}
uniform vec3 uC; uniform mat3 uRot; uniform vec2 uProj; uniform vec4 uCrop; uniform vec2 uNF; uniform vec3 uE1, uE2, uL;
out vec3 vP; out vec3 vN; out vec2 vUV; flat out float vMat; out vec3 vS;
void main(){
  vec3 p = posto(), v = uC + uRot * p; vP = p; vN = gira(aN); vUV = aUV; vMat = aM.x;
  vec3 q = p + vN * 0.25; vS = vec3(dot(q, uE1), dot(q, uE2), -dot(q, uL)) / ${EXT.toFixed(1)} * 0.5 + 0.5;
  float w = -v.z; gl_Position = vec4(v.xy * uProj * uCrop.xy + uCrop.zw * w, (uNF.y + uNF.x) / (uNF.y - uNF.x) * w - 2.0 * uNF.x * uNF.y / (uNF.y - uNF.x), w);
}`;
const FRAG = /* glsl */ `precision highp float; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec2 vUV; flat in float vMat; in vec3 vS;
uniform vec3 uCam, uL, uSun, uEarth; uniform sampler2DShadow uSh; uniform float uNight;
layout(location = 0) out vec4 outColor;
float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// riga scura ogni «per» metri, larga «w»: sfuma in un grigio uniforme quando è più fine di un punto dello schermo
float riga(float x, float per, float w){ float f = fwidth(x) + 1e-5, d = abs(fract(x / per + 0.5) - 0.5) * per; return mix((1.0 - smoothstep(w * 0.5, w * 0.5 + f, d)) * w / (w + f), w / per, smoothstep(per * 0.25, per * 0.7, f)); }
void main(){
  vec3 N = normalize(vN), V = normalize(uCam - vP); bool dietro = dot(N, V) < 0.0; vec3 Ng = N; if (dietro) N = -N;
  int m = int(vMat + 0.5); vec3 alb = vec3(0.72); float sp = 0.25, gl = 24.0; vec3 em = vec3(0.0), tr = vec3(0.0);
  if (m == 0){ float t = h1(floor(vUV / vec2(1.35, 1.1))); alb = vec3(0.74, 0.75, 0.76) * (0.86 + 0.14 * t) * (1.0 - 0.35 * max(riga(vUV.x, 1.35, 0.05), riga(vUV.y, 1.1, 0.05))); }
  else if (m == 1){ float t = h1(floor(vUV / 0.9) + 3.0); alb = mix(vec3(0.60, 0.60, 0.54), vec3(0.46, 0.49, 0.43), t * 0.6) * (1.0 - 0.3 * max(riga(vUV.x, 0.9, 0.06), riga(vUV.y, 1.3, 0.06))); sp = 0.12; }
  else if (m == 2){ alb = vec3(0.86, 0.87, 0.88) * (1.0 - 0.16 * max(riga(vUV.x, 0.42, 0.05), riga(vUV.y, 0.42, 0.05))); sp = 0.5; gl = 50.0; }
  else if (m == 3){
    float c = max(riga(vUV.y, 0.4, 0.045), riga(vUV.x, 1.01, 0.05));
    alb = dietro ? mix(vec3(0.46, 0.27, 0.12), vec3(0.62, 0.42, 0.22), c) : mix(mix(vec3(0.040, 0.034, 0.066), vec3(0.32, 0.165, 0.045), pow(1.0 - max(dot(N, V), 0.0), 1.3)), vec3(0.44, 0.26, 0.09), c); sp = dietro ? 0.25 : 0.42; gl = dietro ? 20.0 : 70.0; tr = vec3(0.34, 0.15, 0.045) * (0.5 + c);
  }
  else if (m == 4){ alb = vec3(0.42, 0.43, 0.45); sp = 0.35; gl = 24.0; }
  else if (m == 5){ alb = vec3(0.62, 0.40, 0.13) * (0.7 + 0.5 * h1(floor(vUV * 3.0))); sp = 0.9; gl = 18.0; }
  else if (m == 6){ float c = max(riga(vUV.y, 0.62, 0.05), riga(vUV.x, 0.47, 0.03)); alb = dietro ? vec3(0.42, 0.30, 0.20) : mix(vec3(0.012, 0.016, 0.050), vec3(0.16, 0.17, 0.22), c); sp = 0.5; gl = 90.0; tr = vec3(0.05, 0.025, 0.01); }
  else if (m == 7){ alb = vec3(0.05, 0.06, 0.08); sp = 2.0; gl = 120.0; em = vec3(1.5, 1.02, 0.52) * (0.35 + 0.65 * uNight); }
  else if (m == 8){ alb = vec3(0.4, 0.05, 0.04); em = vec3(2.6, 0.12, 0.08); }
  else if (m == 9){ alb = vec3(0.04, 0.4, 0.1); em = vec3(0.10, 2.2, 0.45); }
  else { alb = vec3(0.10, 0.105, 0.12); sp = 0.6; gl = 40.0; }
  float sh = 0.0; vec2 px = vec2(1.0 / 1024.0); for (int i = 0; i < 4; i++) sh += 0.25 * texture(uSh, vS + vec3((vec2(i & 1, i >> 1) - 0.5) * px, -0.0012));
  float nl = dot(N, uL), lit = max(nl, 0.0) * sh; vec3 H = normalize(uL + V), Rf = reflect(-V, N);
  float fr = 0.06 + 0.94 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 terra = uEarth * (0.10 + 0.90 * pow(0.5 + 0.5 * N.z, 1.5));                                  // la luce che sale dalla Terra
  vec3 c = alb * (uSun * lit * 1.5 + terra + vec3(0.020, 0.024, 0.034));
  c += tr * uSun * max(-nl, 0.0) * 0.9 * texture(uSh, vS - vec3(0.0, 0.0, 0.01));                    // le ali controluce: il Sole le attraversa e diventano color rame
  c += uSun * sp * pow(max(dot(N, H), 0.0), gl) * sh * step(0.0, nl) + uEarth * sp * (0.12 + fr) * smoothstep(0.25, 0.5, Rf.z) * 0.5 + em;
  outColor = vec4(c, 1.0);
}`;
const SHV = /* glsl */ `precision highp float;${POSA}
uniform vec3 uE1, uE2, uL; void main(){ vec3 p = posto(); gl_Position = vec4(dot(p, uE1), dot(p, uE2), -dot(p, uL), ${EXT.toFixed(1)}); }`;
const SHF = 'precision highp float; layout(location = 0) out vec4 o; void main(){ o = vec4(1.0); }';
const QV = /* glsl */ `precision highp float; in vec2 aCorner; uniform vec4 uRect; out vec2 vT; uniform vec2 uUV;
void main(){ vT = (aCorner * 0.5 + 0.5) * uUV; gl_Position = vec4(mix(uRect.xy, uRect.zw, aCorner * 0.5 + 0.5), 0.0, 1.0); }`;
const QF = /* glsl */ `precision highp float; in vec2 vT; uniform sampler2D uT; uniform float uOp, uD, uLogFc, uOmbra; uniform vec2 uUV; layout(location = 0) out vec4 outColor;
void main(){
  vec4 c = texture(uT, vT);
  if (uOmbra > 0.0 && c.a < 0.99){                             // ingrandita, sopra le nubi chiare: un'ombra morbida attorno la stacca dal fondo
    vec2 t = vT / uUV, m = min(t, 1.0 - t); float s = 0.0;
    for (int i = 0; i < 20; i++){ float a = float(i) * 2.399963, r = 0.055 * sqrt((float(i) + 0.5) / 20.0); vec2 q = t + vec2(cos(a), sin(a)) * r + vec2(-0.012, 0.018); s += textureLod(uT, clamp(q, 0.0, 1.0) * uUV, 0.0).a; }
    c.a += (1.0 - c.a) * uOmbra * smoothstep(0.0, 0.5, s / 20.0) * smoothstep(0.0, 0.06, min(m.x, m.y));
  }
  c *= uOp; if (c.a < 0.002) discard; outColor = c; gl_FragDepth = clamp(log2(1.0 + uD) * uLogFc * 0.5, 0.0, 1.0); }`;

export class Stazione {
  constructor(scene, quadGeo) {
    const v3 = () => ({ value: new THREE.Vector3() });
    this.u = { uA: v3(), uAm: v3(), uAn: v3(), uAw: v3(), uC: v3(), uRot: { value: new THREE.Matrix3() }, uProj: { value: new THREE.Vector2() }, uCrop: { value: new THREE.Vector4(1, 1, 0, 0) }, uNF: { value: new THREE.Vector2(1, 2) },
      uE1: v3(), uE2: v3(), uL: v3(), uCam: v3(), uSun: v3(), uEarth: v3(), uSh: { value: null }, uNight: { value: 0 } };
    this.q = { uRect: { value: new THREE.Vector4() }, uUV: { value: new THREE.Vector2(1, 1) }, uT: { value: null }, uOp: { value: 0 }, uD: { value: 1 }, uLogFc: { value: 0 }, uOmbra: { value: 0 } };
    this.mesh = new THREE.Mesh(quadGeo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QV, fragmentShader: QF, uniforms: this.q, transparent: true, depthTest: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
    this.volte = 1;                                            // di quante volte è ingrandita: 1 = misura vera; nell'apertura, vista da migliaia di chilometri, sarebbe un millesimo di pixel
    this._a = [1, 0, 0];
  }
  _prepara() {                                                 // geometria e immagini si creano la prima volta che la Stazione si vede
    const g = costruisci(), raw = (vs, fs) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: this.u, side: THREE.DoubleSide });
    const sc = (m) => { const s = new THREE.Scene(), o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o); return s; };
    this.scM = sc(raw(VERT, FRAG)); this.scS = sc(raw(SHV, SHF)); this.cam = new THREE.Camera(); this.N = 1024;
    this.rt = new THREE.WebGLRenderTarget(this.N, this.N, { samples: 4, type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const dt = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
    this.rs = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: dt, depthBuffer: true }); this.q.uT.value = this.rt.texture;
  }
  // b: il corpo; c: posizione in vista (km); d: distanza; sunDir: verso il Sole (equatoriale). Restituisce true se si disegna
  update(b, c, d, view, pxPerRad, logFc, sunDir, pix) {
    this.mesh.visible = false; this.pronta = false;
    const Rk = b.drad * this.volte, rpx = Rk / d * pxPerRad;
    if (c[2] >= 0 || rpx < 1.2 || !b.ahead) return false;
    const s = Rk / RAGGIO_M, u = this.u, C = vscale(c, 1 / s), dm = d / s;       // si lavora in metri della Stazione
    // rettangolo sullo schermo, ritagliato ai bordi
    const zc = -C[2], rx = EXT * view.proj[0] / Math.max(zc - EXT * 0.5, 8), ry = EXT * view.proj[1] / Math.max(zc - EXT * 0.5, 8), cx = C[0] / zc * view.proj[0], cy = C[1] / zc * view.proj[1];
    const x0 = Math.max(-1, cx - rx), x1 = Math.min(1, cx + rx), y0 = Math.max(-1, cy - ry), y1 = Math.min(1, cy + ry);
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return false;
    if (!this.rt) this._prepara();
    const wpx = (x1 - x0) * 0.5 * view.width * pix, hpx = (y1 - y0) * 0.5 * view.height * pix, k = Math.min(2, this.N / Math.max(wpx, hpx)), W = clamp(Math.round(wpx * k), 8, this.N), H = clamp(Math.round(hpx * k), 8, this.N);
    this.rt.viewport.set(0, 0, W, H); this.q.uUV.value.set(W / this.N, H / this.N); this.q.uRect.value.set(x0, y0, x1, y1);
    u.uCrop.value.set(2 / (x1 - x0), 2 / (y1 - y0), -(x0 + x1) / (x1 - x0), -(y0 + y1) / (y1 - y0));
    u.uProj.value.set(view.proj[0], view.proj[1]); u.uC.value.set(...C); u.uNF.value.set(Math.max(dm - EXT, 2), dm + EXT);
    const M = b.rotM, ax = (j) => [M[0][j], M[1][j], M[2][j]], col = (j) => { const a = ax(j); return [vdot(view.right, a), vdot(view.up, a), vdot(view.back, a)]; }, [a0, a1, a2] = [col(0), col(1), col(2)];
    u.uRot.value.set(a0[0], a1[0], a2[0], a0[1], a1[1], a2[1], a0[2], a1[2], a2[2]);
    u.uCam.value.set(-vdot(C, a0), -vdot(C, a1), -vdot(C, a2));
    // il Sole negli assi del corpo, e le ali che lo inseguono
    const L = vnorm([vdot(sunDir, ax(0)), vdot(sunDir, ax(1)), vdot(sunDir, ax(2))]), h = Math.hypot(L[0], L[2]);
    if (h > 0.02) this._a = [L[0] / h, 0, L[2] / h];
    const a = this._a, m = vcross([0, 1, 0], a), n = vnorm([a[0] * h, L[1], a[2] * h]);
    u.uL.value.set(...L); u.uA.value.set(...a); u.uAm.value.set(...m); u.uAn.value.set(...n); u.uAw.value.set(...vcross(n, m));
    const e1 = vnorm(vcross(Math.abs(L[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], L)); u.uE1.value.set(...e1); u.uE2.value.set(...vcross(L, e1));
    // luce: piena, arrossata quando il Sole passa dietro l'aria della Terra, spenta nell'ombra; la Terra illuminata rischiara da sotto
    const r = b.rel, t = vdot(r, sunDir), alt = t < 0 ? vlen(vsub(r, vscale(sunDir, t))) - 6371 : 1e4, vis = smoothstep(-12, 22, alt), w = smoothstep(2, 75, alt), g = smoothstep(-0.12, 0.75, t / vlen(r));
    u.uSun.value.set(vis, vis * (0.40 + 0.60 * w), vis * (0.15 + 0.85 * w)); u.uEarth.value.set(0.025 + 0.30 * g, 0.032 + 0.41 * g, 0.052 + 0.58 * g); u.uNight.value = 1 - vis;
    this.q.uOp.value = smoothstep(1.2, 3, rpx); this.q.uD.value = d; this.q.uLogFc.value = logFc; this.q.uOmbra.value = this.volte > 1 ? 0.5 : 0;
    this.mesh.visible = true; this.pronta = true; return true;
  }
  // prima della scena: l'ombra che i pezzi si fanno l'un l'altro, poi la Stazione
  disegna(gl) {
    if (!this.pronta) return;
    this.pronta = false; const u = this.u;
    gl.setClearColor(0x000000, 0);
    u.uSh.value = null; gl.setRenderTarget(this.rs); gl.clear(true, true, false); gl.render(this.scS, this.cam);
    u.uSh.value = this.rs.depthTexture; gl.setRenderTarget(this.rt); gl.clear(true, true, false); gl.render(this.scM, this.cam);
  }
}
