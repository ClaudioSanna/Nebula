// 61–81 s · Le membrane. La strada di Zenone, vista da sopra, era un foglio visto di taglio: un tessuto di luce con le galassie disegnate dentro, piatte come l'inchiostro. È il nostro spazio. Sopra ne galleggia un altro. Si avvicinano, si toccano, e tutto il foglio si accende a chiazze; dalle chiazze nascono galassie nuove. Poi si allontanano, il tessuto si stira, le luci si diradano e si spengono; e alla fine i due fogli si richiudono come due palpebre su una riga che arde: è già il fuoco della scena dopo.
// I fogli non sono fatti di punti ma di una superficie vera, colorata punto per punto: così i fili restano sottili e puliti anche lontano, dove si fanno troppo fitti e si fondono in un velo.
import * as THREE from 'three';
import { Nuvola, Fili, PIANO, OVUNQUE, X, Y, fondale, polvere, camera, proietta, lume, pista, fra, lerp, clamp, liscio, morbido, mulberry32, gauss, TAU, W, H } from './base.mjs';
const SOMMA = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, toneMapped: false }, DG = Math.PI / 180;

// quello che foglio e galassie hanno in comune: la camera, le increspature (lente e lievi), e il caldo del contatto
const COMUNE = /* glsl */ `precision highp float; precision highp int;
uniform mat3 uR; uniform vec2 uP, uDove; uniform vec3 uG; uniform float uD, uT, uAlto, uOnda, uFase;
float onda(vec2 p){ float t = uT * 0.42 + uFase; return uOnda * (0.50 * sin(p.x * 0.72 + 0.31 * p.y + t) + 0.34 * sin(p.y * 1.05 - 0.42 * p.x - 0.83 * t + 1.7) + 0.16 * sin(p.x * 1.9 + p.y * 1.3 + 1.31 * t + 4.0)); }
vec4 dove(vec2 p, out float z){ vec3 v = uR * (vec3(p.x, uAlto + onda(p), p.y) - uG); z = uD - v.z; return vec4(v.xy * uP + uDove * z, (z - 0.02) * 0.999, z); }`;
const CALORE = /* glsl */ `uniform float uTocco, uSeme;
float seta(vec2 p, float t){ return 0.40 * cos(p.x * 0.72 + 0.31 * p.y + t) - 0.32 * cos(p.y * 1.05 - 0.42 * p.x - 0.83 * t + 1.7) + 0.38 * cos(p.x * 1.9 + p.y * 1.3 + 1.31 * t + 4.0); }      // da che parte pende il foglio: dove è girato verso la luce riluce, come una seta
float caso(vec2 p){ p = fract(p * vec2(0.1031, 0.1137) + 0.013 * uSeme); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float rumore(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(caso(i), caso(i + vec2(1.0, 0.0)), f.x), mix(caso(i + vec2(0.0, 1.0)), caso(i + 1.0), f.x), f.y); }
const mat2 G2 = mat2(1.62, 1.21, -1.21, 1.62); vec2 verso(vec2 i){ float a = 6.2832 * caso(i); return vec2(cos(a), sin(a)); }
float morbido(vec2 p){ vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(dot(verso(i), f), dot(verso(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x), mix(dot(verso(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(verso(i + 1.0), f - 1.0), u.x), u.y); }
// una ragnatela morbida: i filamenti lungo cui si raccoglie la materia
float rete(vec2 p){ p += 0.35 * vec2(morbido(p * 0.8 + 3.0), morbido(p * 0.8 + 17.0)); float s = 0.0, a = 0.56, b = 1.0; for (int i = 0; i < 4; i++){ float n = 1.0 - min(1.0, abs(morbido(p)) * 2.6); n *= n; s += a * b * n; b = 0.35 + 0.65 * n; p = mat2(1.62, 1.21, -1.21, 1.62) * p + 5.7; a *= 0.55; } return s; }
float nube(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * rumore(p); p = G2 * p + 7.3; a *= 0.52; } return s * 1.07; }
// quanto è caldo un punto: si accende con un piccolo ritardo tutto suo, e le chiazze più accese restano calde più a lungo
float calore(vec2 p, out float chiazza){ chiazza = smoothstep(0.02, 0.92, rete(p * 1.3 + 11.0)); float x = uTocco - 0.35 * smoothstep(0.25, 0.75, nube(p * 0.42)); return smoothstep(0.0, 0.62, x) * exp(-max(x - 0.4, 0.0) / mix(0.55, 1.7, chiazza)) * mix(0.46, 1.12, chiazza); }
vec3 corpo(float t){ vec3 c = mix(vec3(0.0), vec3(0.16, 0.014, 0.006), smoothstep(0.0, 0.14, t)); c = mix(c, vec3(0.52, 0.085, 0.018), smoothstep(0.12, 0.34, t)); c = mix(c, vec3(0.86, 0.33, 0.06), smoothstep(0.3, 0.6, t)); return mix(c, vec3(0.98, 0.70, 0.32), smoothstep(0.58, 1.0, t)); }`;
const V_FOGLIO = COMUNE + /* glsl */ ` in vec2 aXZ; out vec2 vP; out float vZ; void main(){ vP = aXZ; gl_Position = dove(aXZ, vZ); }`;
const F_FOGLIO = /* glsl */ `precision highp float; in vec2 vP; in float vZ; layout(location = 0) out vec4 o; // uTaglio: dove il foglio si vede quasi di taglio (il crinale di un'onda) sfuma, invece di finire con un orlo netto
uniform float uT, uFase, uStira, uFili, uPelle, uCalore, uGiro, uTaglio; uniform vec2 uBordo, uVicino, uMisura; uniform vec3 uC0, uC1; uniform vec4 uOmbra;
${CALORE}
// una famiglia di fili: q = in quale maglia si è, w = quanto è grosso il filo (in maglie), s = quante maglie copre un pixel. Dove le maglie sono più fitte dei pixel i fili diventano un velo uguale: niente marezzo
float fili(float q, float w, float s){ float g = sqrt(w * w + 0.5 * s * s), d = abs(fract(q + 0.5) - 0.5) / g; return mix(w / g * exp(-d * d), w * 1.772, smoothstep(0.2, 0.42, g)); }
void main(){
  vec2 q = vP * mat2(cos(uGiro), sin(uGiro), -sin(uGiro), cos(uGiro)) / uStira; q += 0.035 * vec2(sin(q.y * 2.1), sin(q.x * 1.7 + 2.0));
  vec2 s = vec2(length(vec2(dFdx(q.x), dFdy(q.x))), length(vec2(dFdx(q.y), dFdy(q.y)))) , g1 = q / 0.36, s1 = s / 0.36, g2 = q / 0.06, s2 = s / 0.06;
  float grossi = fili(g1.x, 0.010, s1.x) + fili(g1.y, 0.010, s1.y), sottili = fili(g2.x, 0.05, s2.x) + fili(g2.y, 0.05, s2.y);
  float bordo = (1.0 - smoothstep(uBordo.x, uBordo.y, vZ)) * smoothstep(uVicino.x, uVicino.y, vZ) * (1.0 - uTaglio * smoothstep(0.07, 0.34, max(s.x, s.y) * uStira * uMisura.y / 1080.0)), trama = nube(q * 0.8 + 3.0), ch, c = calore(vP, ch) * uCalore;
  float luce = smoothstep(-0.55, 0.85, seta(vP, uT * 0.42 + uFase)); luce *= luce; vec3 base = mix(uC0, uC1, smoothstep(0.35, 0.72, trama)), k = base * ((0.45 * grossi + 0.40 * sottili) * uFili * (0.32 + 1.0 * luce) + uPelle * (0.25 + 1.5 * luce) * (0.5 + trama));
  k *= 1.0 - 0.7 * smoothstep(0.05, 0.4, c); k += corpo(c) * (0.46 + 0.34 * grossi + 0.42 * sottili) * smoothstep(0.0, 0.05, c);
  vec2 S = gl_FragCoord.xy / uMisura; k *= 1.0 - uOmbra.w * (1.0 - smoothstep(0.3, 1.0, length((S - uOmbra.xy) / vec2(uOmbra.z, uOmbra.z * 0.62))));
  o = vec4(k * bordo, 1.0);
}`;
const V_GAL = COMUNE + /* glsl */ ` in vec2 aQ; in vec4 aG; in vec4 aH; uniform float uStira; uniform vec2 uVicino; uniform vec2 uBordo; out vec2 vU; out float vL; out float vTinta;
void main(){ float c = cos(aG.w), s = sin(aG.w); vec2 p = aG.xy * uStira + mat2(c, s, -s, c) * aQ * aG.z; float z; gl_Position = dove(p, z); vU = (vec2(mod(aH.x, 4.0), floor(aH.x / 4.0)) + 0.5 + 0.49 * aQ * vec2(aH.w, 1.0)) / vec2(4.0, 2.0); vL = aH.y * smoothstep(uVicino.x, uVicino.y, z) * (1.0 - smoothstep(uBordo.x, uBordo.y, z)); vTinta = aH.z; if (vL < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const F_GAL = /* glsl */ `precision highp float; in vec2 vU; in float vL, vTinta; layout(location = 0) out vec4 o; uniform sampler2D uTex; uniform vec2 uMisura; uniform vec4 uOmbra; uniform vec3 uOro, uBlu;
void main(){ vec3 a = texture(uTex, vU).rgb; a *= a; vec3 k = uOro * a.r * 0.62 + mix(uBlu, uOro, vTinta) * a.g * 1.05 + mix(uBlu, vec3(1.0, 0.8, 0.78), 0.6) * a.b * 0.32; vec2 S = gl_FragCoord.xy / uMisura;
  k *= 1.0 - uOmbra.w * (1.0 - smoothstep(0.3, 1.0, length((S - uOmbra.xy) / vec2(uOmbra.z, uOmbra.z * 0.62)))); o = vec4(k * vL, 1.0); }`;

// otto galassie a spirale viste dall'alto, ognuna fatta di centinaia di migliaia di stelle sparse lungo i bracci: rosso = il cuore vecchio e dorato, verde = i bracci azzurri, blu = i nodi dove nascono le stelle
function galassie() {
  const L = 512, tela = new Uint8Array(4 * L * 4 * L * 2), r = mulberry32(2024), TIPI = [[2, 17, 0.15, 0], [2, 24, 0.13, 0.3], [2, 13, 0.2, 0], [3, 20, 0.15, 0], [2, 30, 0.15, 0.38], [4, 19, 0.17, 0], [2, 11, 0.11, 0.2], [5, 26, 0.2, 0]];
  TIPI.forEach(([bracci, passo, largo, barra], q) => {
    const A = [0, 1, 2].map(() => new Float32Array(L * L)), c = L / 2, metti = (k, x, y, f) => { const X = c + x * c, Y = c + y * c, i = Math.floor(X), j = Math.floor(Y); if (i < 1 || j < 1 || i > L - 3 || j > L - 3) return; const u = X - i, v = Y - j, a = A[k], o = j * L + i; a[o] += f * (1 - u) * (1 - v); a[o + 1] += f * u * (1 - v); a[o + L] += f * (1 - u) * v; a[o + L + 1] += f * u * v; };
    const cot = 1 / Math.tan(passo * DG), r0 = barra ? barra * 0.62 : 0.05, spira = (R, b) => cot * Math.log(Math.max(R, r0) / r0) + TAU * b / bracci;
    for (let i = 0; i < 150000; i++) { const R = 0.2 * -Math.log(1 - 0.985 * r()), a = TAU * r(); metti(i % 3 ? 0 : 1, R * Math.cos(a), R * Math.sin(a), 0.16); }      // il disco
    for (let i = 0; i < 90000; i++) { const R = 0.052 * Math.abs(gauss(r)) ** 1.25, a = TAU * r(); metti(0, R * Math.cos(a), R * Math.sin(a), 0.42); if (barra) { const u = gauss(r) * barra * 0.36; metti(0, u, 0.026 * gauss(r), 0.2); } }      // il cuore, e la barra
    for (let i = 0; i < 260000; i++) { const R = r0 + 0.03 + 0.24 * -Math.log(1 - 0.965 * r()), b = Math.floor(r() * bracci), w = largo * (0.35 + 0.9 * R) * (r() < 0.75 ? 1 : 2.4), d = spira(R, b) + w * gauss(r) / Math.max(0.35, R * 1.5) * 0.55, grumo = 0.55 + 0.45 * Math.sin(R * 41 + b * 2.3 + 3 * Math.sin(d * 5)); metti(1, R * Math.cos(d), R * Math.sin(d), 0.24 * grumo); if (r() < 0.2) metti(0, R * Math.cos(d - 0.12), R * Math.sin(d - 0.12), 0.2); }      // i bracci
    for (let i = 0; i < 170; i++) { const R = r0 + 0.1 + 0.62 * Math.sqrt(r()) * (0.4 + 0.6 * r()), b = Math.floor(r() * bracci), d = spira(R, b) + 0.09 * gauss(r), x = R * Math.cos(d), y = R * Math.sin(d), f = 0.3 + 1.4 * r() ** 3, s = 0.004 + 0.006 * r(); for (let j = 0; j < 260; j++) metti(2, x + s * gauss(r), y + s * gauss(r), 0.11 * f); }      // i nodi
    for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const o = j * L + i, R = Math.hypot(i - c, j - c) / c, k = 1 - liscio(0.74, 0.97, R), z = 4 * ((Math.floor(q / 4) * L + j) * 4 * L + (q % 4) * L + i); for (let h = 0; h < 3; h++) tela[z + h] = 255 * Math.sqrt((1 - Math.exp(-A[h][o] * [0.3, 0.62, 0.5][h])) * k); tela[z + 3] = 255; }
  });
  const T = new THREE.DataTexture(tela, 4 * L, 2 * L, THREE.RGBAFormat, THREE.UnsignedByteType); T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.anisotropy = 4; T.needsUpdate = true; return T;
}
const valori = (U) => Object.fromEntries(Object.entries(U).map(([k, v]) => [k, { value: Array.isArray(v) ? new THREE[{ 2: 'Vector2', 3: 'Vector3', 4: 'Vector4', 9: 'Matrix3' }[v.length]](...v) : v }])), cam0 = { uR: [1, 0, 0, 0, 1, 0, 0, 0, 1], uP: [1, 1], uDove: [0, 0], uG: [0, 0, 0], uD: 1, uT: 0, uAlto: 0, uOnda: 0, uFase: 0, uMisura: [W, H], uBordo: [4, 8], uVicino: [0.6, 2], uOmbra: [0.28, 0.17, 0.4, 0], uStira: 1 };
const AMPIO = 17;
class Foglio {
  constructor(s, seme, ordine) {
    const n = 190, g = new THREE.BufferGeometry(), P = new Float32Array(2 * (n + 1) ** 2), I = new Uint32Array(6 * n * n); for (let j = 0, o = 0; j <= n; j++) for (let i = 0; i <= n; i++) { P[o++] = AMPIO * (2 * i / n - 1); P[o++] = AMPIO * (2 * j / n - 1); } for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.set([a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1], o); o += 6; }
    g.setAttribute('aXZ', new THREE.BufferAttribute(P, 2)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * (n + 1) ** 2), 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); this.monta(s, g, V_FOGLIO, F_FOGLIO, { ...cam0, uFili: 1, uPelle: 0, uCalore: 1, uTocco: -1, uSeme: seme, uGiro: 0, uTaglio: 0, uC0: [1, 1, 1], uC1: [1, 1, 1] }, ordine);
  }
  monta(s, g, v, f, U, ordine) { g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); this.u = valori(U); this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: this.u, ...SOMMA })); this.o.frustumCulled = false; this.o.renderOrder = ordine; this.o.matrixAutoUpdate = false; this.o.visible = false; s.B.add(this.o); }
  via() { this.o.visible = false; }
  metti(R, cam, t, q) { const u = this.u; this.o.visible = true; u.uR.value.set(...cam.R); u.uP.value.set(cam.z * R.cssH / R.cssW, cam.z); u.uDove.value.set(...cam.dove); u.uG.value.set(...cam.G); u.uD.value = cam.D; u.uT.value = t; u.uMisura.value.set(R.cssW * R.pix, R.cssH * R.pix); for (const k in q) { const v = q[k]; if (Array.isArray(v)) u[k].value.set(...v); else u[k].value = v; } }
}
// le galassie: ognuna è un piccolo quadrato posato nel foglio, che ne segue le increspature. [x, z, raggio, giro, disegno, tinta, specchio]
class Galassie extends Foglio {
  constructor(s, T, L, ordine) { super(s, 1, ordine); s.B.remove(this.o); this.L = L; const g = new THREE.InstancedBufferGeometry(), n = 5, Q = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) Q.push(2 * i / n - 1, 2 * j / n - 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(Q), 2)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * (n + 1) ** 2), 3)); g.setIndex(I); g.instanceCount = L.length; g.setAttribute('aG', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((z) => z.slice(0, 4))), 4)); this.h = new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(([, , , , d, ti, sp]) => [d, 0, ti, sp])), 4); g.setAttribute('aH', this.h);
    this.monta(s, g, V_GAL, F_GAL, { ...cam0, uTex: T, uOro: [1, 0.62, 0.24], uBlu: [0.2, 0.44, 1] }, ordine); }
  luci(fa) { this.L.forEach((z, i) => { this.h.array[4 * i + 1] = fa(z, i); }); this.h.needsUpdate = true; return this; }
}
// sparse senza toccarsi: le grandi prima, poi le piccole negli spazi rimasti
const semina = (seme, raggio, quante, fuori = []) => { const r = mulberry32(seme), L = [...fuori]; quante.forEach(([n, a, b, d]) => { for (let i = 0, prove = 0; i < n && prove < 9000; prove++) { const R = raggio * Math.sqrt(r()), q = TAU * r(), x = R * Math.cos(q), z = R * Math.sin(q), s = a + (b - a) * r() ** 1.7; if (L.some((g) => Math.hypot(g[0] - x, g[1] - z) < (g[2] + s) * d)) continue; L.push([x, z, s, TAU * r(), Math.floor(r() * 8), r() < 0.22 ? 0.55 + 0.4 * r() : 0.12 * r(), r() < 0.5 ? 1 : -1, r()]); i++; } }); return L; };

export default ({ m }) => {
  const ZEN = m('Zenone'), FORSE = m('Forse invece'), MEM = m('membrana,'), ACC = m('accanto a'), VED = m('>non vediamo.'), OGNI = m('Ogni tanto'), TOCCA = m('toccano,'), URTO = m('ogni urto'), POI = m('Poi si'), SVU = m('si svuotano,'), LUNGO = m('e dopo un'), RIC = m('>ricominciano.'), CHI = m('Chi l’ha');
  const T1 = TOCCA + 0.1, T2 = CHI - 0.62, FINE = CHI + 0.3;      // i due contatti
  const alzo = pista([[FORSE + 0.2, 0], [FORSE + 0.75, 1.2], [FORSE + 1.4, 10], [MEM + 0.55, 33], [ACC - 0.1, 30.6], [ACC + 2.0, 9.6], [VED, 8.4], [OGNI + 0.4, 11], [T1 - 0.1, 21], [URTO + 1.2, 25], [POI + 0.4, 23], [SVU + 1.0, 13], [LUNGO + 0.4, 10.5], [RIC - 0.6, 7.6], [T2 - 0.45, 1.2], [T2, 0.2], [FINE, 0]]), giro = pista([[FORSE, 0.42], [ACC, 0.58], [T1, 0.72], [SVU, 0.84], [FINE, 1.0]]), dist = pista([[FORSE, 5.2], [MEM, 5.6], [ACC + 2, 6.2], [T1, 6.3], [POI, 6.0], [LUNGO, 6.3], [FINE, 6.0]]);
  const dY = pista([[FORSE, -0.148], [FORSE + 0.75, -0.148], [MEM + 0.55, 0.02], [ACC - 0.1, 0.02], [ACC + 1.9, -0.2], [OGNI, -0.19], [T1, -0.06], [POI, -0.06], [SVU + 1, -0.17], [RIC - 0.5, -0.2], [T2 - 0.1, -0.402], [T2 + 0.3, -0.4074], [FINE + 0.1, -0.4074]]), alto = pista([[FORSE, 2.75], [ACC - 0.6, 2.75], [ACC + 1.9, 2.1], [OGNI - 0.1, 2.0], [T1 - 0.55, 0.62], [T1 + 0.05, 0.05], [URTO + 0.9, 0.035], [POI - 0.1, 0.08], [POI + 1.0, 1.0], [SVU + 1.2, 2.1], [LUNGO + 0.6, 2.35], [RIC - 0.7, 2.3], [T2 - 0.65, 1.15], [T2, 0.03], [FINE, 0.012]]);
  const occhi = pista([[FORSE, 0], [RIC - 0.8, 0], [T2 - 0.6, 1], [FINE, 1]]), stira = pista([[FORSE, 0.96], [OGNI, 1.0], [T1, 1.02], [URTO + 1.0, 1.08], [POI, 1.3], [SVU + 0.6, 2.2], [LUNGO + 0.8, 2.9], [RIC, 3.15], [FINE, 3.2]]), onde = pista([[FORSE + 0.3, 0.004], [FORSE + 1.2, 0.06], [MEM, 0.13], [T1 - 0.5, 0.12], [T1, 0.07], [POI, 0.08], [SVU + 1, 0.13], [RIC - 0.4, 0.11], [T2 - 0.2, 0.02], [T2 + 0.1, 0.008], [FINE, 0.006]]);
  const cam = (t) => camera({ y: giro(t), p: -alzo(t) * DG, D: dist(t), z: 2.2, dove: [0, dY(t)], G: [0, 0.5 * alto(t) * occhi(t), 0] }), N = {};
  // quattro lumi restano per ultimi, e si spengono uno per volta: [x, z, raggio, …] scelti perché stiano larghi nel quadro, lontani dal cartello
  const LUMI = [[-0.62, -0.7, 0.36, 0.4, 0, 0.1, 1, 0], [0.62, 0.1, 0.42, 2.1, 1, 0.05, 1, 0], [0.42, -1.05, 0.33, 4.2, 4, 0.1, -1, 0], [-0.1, -0.12, 0.3, 1.1, 3, 0.5, 1, 0]], SPENTI = [LUNGO + 0.5, LUNGO + 0.92, LUNGO + 1.34, LUNGO + 1.76];
  return {
    nome: 'membrane', da: FORSE - 0.06, a: FINE, N, cam, peso: (t) => liscio(FORSE - 0.05, FORSE + 0.35, t) * (1 - liscio(CHI - 0.4, CHI + 0.2, t)),
    crea(K, s) {
      N.polvere = new Nuvola(s, 2600, 6); N.polvere.forme(polvere(2600, { palla: 7, vuoto: 1.7, k: 0.32 })); N.riga = new Fili(s, 1, 60, { ordine: 8 }); N.brace = new Fili(s, 1, 60, { ordine: 8 }); const T = galassie(); N.sotto = new Foglio(s, 1, 7); N.sopra = new Foglio(s, 5, 7);
      N.prime = new Galassie(s, T, semina(11, 10, [[22, 0.62, 0.95, 1.12], [70, 0.32, 0.52, 1.1], [190, 0.14, 0.26, 1.1], [420, 0.06, 0.11, 1.1]]), 8); N.nuove = new Galassie(s, T, semina(31, 8, [[18, 0.42, 0.62, 1.0], [80, 0.22, 0.38, 1.0], [260, 0.09, 0.17, 1.0], [260, 0.05, 0.08, 1.0]], LUMI), 8); N.altre = new Galassie(s, T, semina(57, 10, [[14, 0.5, 0.8, 1.3], [50, 0.24, 0.42, 1.3], [160, 0.08, 0.17, 1.2]]), 8);
    },
    posa(K, t) {
      const R = K.app.R, c = cam(t), DA = ZEN - 0.2, apre = liscio(FORSE + 0.25, FORSE + 0.8, t); fondale(K, t, camera({ y: 2.45 + 0.05 * (giro(t) - 0.42), p: 0 }), {}); N.polvere.metti(R, camera({ y: 1.225 + 0.004 * (t - DA), p: -0.3 * alzo(t) * DG, D: 3.556, z: 3.2 }), t, { luce: 0.5, grana: 0.006, vicino: [0.9, 2.2] });
      const riga = 1 - liscio(FORSE + 0.4, FORSE + 1.0, t); if (riga > 0) { N.riga.scrivi((P, C) => { for (let i = 0; i < 60; i++) { P.set([X(lerp(-40, 1960, i / 59)), Y(620), 0, 1], 4 * i); C.set([1, 0.84, 0.56, 1], 4 * i); } }); N.riga.metti(R, PIANO, t, { alto: OVUNQUE, luce: 0.62 * riga, grosso: 3.6, minimo: 1.8 }); }
      const arde = liscio(T2 - 0.5, T2 + 0.2, t); if (arde > 0) { for (const [k, gr, lu, co] of [['brace', 24, 0.2, [0.9, 0.2, 0.035]], ['riga', 5, 0.62, [1, 0.5, 0.13]]]) { N[k].scrivi((P, C) => { const M = P.length / 4; for (let i = 0; i < M; i++) { const u = i / (M - 1), x = lerp(-40, 1960, u), vivo = M < 3 ? 1 : 0.7 + 0.3 * Math.sin(x / 71 + 0.8 * t) * Math.sin(x / 173 - 0.5 * t + 1); P.set([X(x), Y(760), 0, 1], 4 * i); C.set([...co, vivo], 4 * i); } }); N[k].metti(R, PIANO, t, { alto: OVUNQUE, luce: lu * arde, grosso: gr, minimo: 1.8 }); } }
      // il nostro foglio nasce color oro, come la riga, e si fa azzurro mentre si apre
      const chiude = 1 - liscio(T2 - 0.12, T2 + 0.28, t), freddo = t < T1 - 0.5 ? liscio(FORSE + 0.9, MEM + 0.2, t) : 1 - fra(t, T1, T1 + 0.5, URTO + 0.5, POI + 0.3), vuoto = liscio(POI + 0.9, LUNGO + 0.9, t), torna = liscio(RIC - 1.2, T2 - 0.4, t), taglio = 1 / (1 + 1.2 * liscio(5, 0.4, alzo(t))), insieme = 1 - 0.98 * fra(t, T1 + 0.05, T1 + 0.65, POI - 0.2, POI + 1.2), a1 = stira(t), h = alto(t), w = onde(t), ombra = [0.27, 0.15, 0.6, 0.94 * fra(t, POI + 0.1, SVU - 0.1, RIC - 0.1, RIC + 0.5)];
      const col = (A, B) => A.map((v, i) => lerp(v, B[i], freddo)), dolceTaglio = liscio(1.5, 6.5, alzo(t)), tocco = t < (T1 + T2) / 2 ? t - T1 + 0.12 : t - T2 + 0.5, comune = { uStira: a1, uBordo: [6.4, 13.5], uVicino: [0.9, 2.6], uOmbra: ombra }, fl = lerp(lerp(1, 0.055, vuoto), 0.55, torna) * chiude * (1 - 0.5 * fra(t, T1 + 0.1, T1 + 0.65, POI + 0.2, POI + 1.4));
      N.sotto.metti(R, c, t, { ...comune, uAlto: 0, uOnda: w, uFase: 0, uTocco: tocco, uTaglio: dolceTaglio, uGiro: 0.1, uFili: 1.0 * apre * fl * taglio, uPelle: 0.06 * apre * fl * freddo * taglio, uC0: col([1, 0.84, 0.56], [0.34, 0.56, 1]), uC1: col([1, 0.84, 0.56], [0.5, 0.68, 1]), uCalore: 0.85 * chiude });
      const due = liscio(ACC - 0.5, ACC + 1.5, t); if (due > 0) N.sopra.metti(R, c, t, { ...comune, uAlto: h, uOnda: w, uFase: 2.4, uTocco: tocco, uTaglio: dolceTaglio, uGiro: 0.62, uFili: 0.9 * due * fl * taglio * insieme, uPelle: 0.075 * due * fl * taglio * insieme, uC0: [0.52, 0.26, 1], uC1: [0.16, 0.86, 0.78], uCalore: 0.5 * chiude });
      const scalda = (z, i) => 1 - liscio(0, 0.5, t - T1 - 0.25 * z[7]), nasce = (z) => liscio(0, 0.9, t - URTO - 0.75 - 1.1 * z[7]), muore = (z, i) => (i < 4 ? 1 - liscio(SPENTI[i], SPENTI[i] + 0.55, t) : 1 - liscio(0, 0.9, t - POI - 0.5 - 1.15 * z[7] ** 0.8));
      const p1 = liscio(FORSE + 0.95, MEM - 0.2, t); if (p1 > 0 && t < T1 + 1) N.prime.luci((z, i) => 0.95 * p1 * scalda(z) * liscio(0, 0.6, t - FORSE - 0.9 - 0.7 * z[7])).metti(R, c, t, { ...comune, uAlto: 0.004, uOnda: w, uFase: 0 });
      if (due > 0 && t < T1 + 1) N.altre.luci((z) => 0.42 * due * scalda(z)).metti(R, c, t, { ...comune, uAlto: h, uOnda: w, uFase: 2.4, uOro: [0.36, 0.95, 0.78], uBlu: [0.6, 0.34, 1] });
      if (t > URTO && t < SPENTI[3] + 0.7) N.nuove.luci((z, i) => (i < 4 ? 1.0 : 0.95) * nasce(z) * muore(z, i)).metti(R, c, t, { ...comune, uAlto: 0.004, uOnda: w, uFase: 0 });
    },
    // gli ultimi lumi hanno un alone, perché si vedano anche sul telefono
    sopra(c, t) { const q = cam(t), a1 = stira(t), tt = t * 0.42, onda = (x, z) => onde(t) * (0.5 * Math.sin(x * 0.72 + 0.31 * z + tt) + 0.34 * Math.sin(z * 1.05 - 0.42 * x - 0.83 * tt + 1.7) + 0.16 * Math.sin(x * 1.9 + z * 1.3 + 1.31 * tt + 4)); LUMI.forEach(([x, z], i) => { const a = liscio(LUNGO - 0.7, LUNGO + 0.2, t) * (1 - liscio(SPENTI[i], SPENTI[i] + 0.55, t)); if (a > 0) { const p = proietta(q, [x * a1, onda(x * a1, z * a1), z * a1], W, H); lume(c, 0.62 * a, p.x, p.y, 78, '255,186,104'); } }); },
  };
};
