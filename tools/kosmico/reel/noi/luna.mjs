// La Luna e Marte che sorgono visti da Monte d'Accoddi, la sera del 24 gennaio 2027: dove stanno, quanto sono grandi, che faccia mostra la Luna e da che parte è illuminata, tutto calcolato (astronomy-engine, la stessa libreria dell'app).
// Si disegnano nel cielo dell'altare dell'app, dietro le pietre e dietro le colline vere, con il colore che prendono da bassi: l'aria toglie prima il blu, poi il verde.
import * as THREE from 'three';
import { Astronomy as A } from '/kosmico/js/astro.js';
const DEG = Math.PI / 180, LUOGO = new A.Observer(40.7903, 8.4489, 70), C1 = Math.cos(103 * DEG), S1 = Math.sin(103 * DEG), C2 = Math.cos(193 * DEG), S2 = Math.sin(193 * DEG);
// dalle coordinate dell'orizzonte (nord, ovest, zenit) a quelle della scena dell'altare
const scena = (h) => [h.x * C1 - h.y * S1, h.z, h.x * C2 - h.y * S2], verso = (az, alt) => scena({ x: Math.cos(alt * DEG) * Math.cos(az * DEG), y: -Math.cos(alt * DEG) * Math.sin(az * DEG), z: Math.sin(alt * DEG) });
// quanta aria attraversa la luce a quell'altezza (Kasten e Young), e che cosa ne resta nei tre colori, portando il rosso a uno
const aria = (h) => 1 / (Math.sin(Math.max(h, 0) * DEG) + 0.50572 * (Math.max(h, 0) + 6.07995) ** -1.6364), tinta = (h) => { const x = aria(h); return [1, 10 ** (-0.4 * 0.055 * x), 10 ** (-0.4 * 0.16 * x)]; };
// `minuti`: minuti dopo le 20 dell'orologio (in Italia, d'inverno, un'ora avanti sul tempo universale)
export function momento(minuti) {
  const t = A.MakeTime(new Date(Date.UTC(2027, 0, 24, 19) + minuti * 6e4)), M = A.Rotation_EQJ_HOR(t, LUOGO), gira = (v) => { const r = A.RotateVector(M, new A.Vector(v[0], v[1], v[2], t)); return scena(r); };
  const dove = (b) => { const e = A.Equator(b, t, LUOGO, true, true), h = A.Horizon(t, LUOGO, e.ra, e.dec, 'normal'); return { az: h.azimuth, alt: h.altitude, dist: e.dist }; }, L = dove('Moon'), R = dove('Mars'), G = dove('Jupiter'), alta = L.alt;
  const ax = A.RotationAxis('Moon', t), P = [ax.north.x, ax.north.y, ax.north.z], ra = ax.ra * 15 * DEG, nodo = [-Math.sin(ra), Math.cos(ra), 0], q = [P[1] * nodo[2] - P[2] * nodo[1], P[2] * nodo[0] - P[0] * nodo[2], P[0] * nodo[1] - P[1] * nodo[0]], w = ax.spin * DEG;      // gli assi della Luna: il polo, e il meridiano zero girato di `spin` dal nodo
  const X = nodo.map((n, i) => n * Math.cos(w) + q[i] * Math.sin(w)), Y = nodo.map((n, i) => -n * Math.sin(w) + q[i] * Math.cos(w)), sl = A.GeoVector('Sun', t, true), ln = A.GeoMoon(t), s = [sl.x - ln.x, sl.y - ln.y, sl.z - ln.z], l = Math.hypot(...s), rif = (h) => A.Refraction('normal', h);
  return { ora: (A.HourAngle('Sun', t, LUOGO) + 12) % 24, st: A.SunPosition(t).elon, luna: verso(L.az, L.alt), marte: verso(R.az, R.alt), raggio: Math.asin(1737.4 / (L.dist * 1.495978707e8)), piatta: 1 + (rif(alta + 0.25) - rif(alta - 0.25)) / 0.5, X: gira(X), Y: gira(Y), Z: gira(P), sole: gira(s.map((c) => c / l)), tintaL: tinta(L.alt), tintaM: tinta(R.alt), giove: verso(G.az, G.alt), tintaG: tinta(G.alt), L, R, G };
}
const F = `precision highp float; in vec3 vDir; layout(location = 0) out vec4 o; uniform sampler2D uMap, uOriz; uniform vec3 uL, uLx, uLy, uBx, uBy, uBz, uS, uTL, uM, uTM, uG, uTG; uniform vec4 uQ; uniform float uRho, uPx;
float libero(vec3 d){ float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578; if (el > 1.95) return 1.0; float A = fract((103.0 - atan(-d.z, d.x) * 57.29578) / 360.0), v = clamp((1.9 - el) / 2.4, 0.0, 1.0) * 0.98958 + 0.005208; return (1.0 - smoothstep(0.1, 0.9, textureLod(uOriz, vec2(A, v * 0.5 + 0.5), 0.0).r)) * smoothstep(-0.004, 0.004, d.y); }
void main(){ vec3 d = normalize(vDir), c = vec3(0.0); float k = dot(d, uL);
  // la Luna: la sua carta vera, illuminata dal Sole vero. La polvere della Luna rimanda la luce anche di taglio: il disco è chiaro fin sul bordo, non tondeggia come una palla di gesso
  if (k > 0.9) { vec2 q = vec2(dot(d, uLx), dot(d, uLy)) / uRho; float r = length(q), lar = uPx * uRho; if (r < 1.0 + 2.0 / lar) { float m = sqrt(max(1.0 - r * r, 0.0)); vec2 e = r > 0.999 ? q / r * 0.999 : q; m = max(m, 0.045); vec3 n = uLx * e.x + uLy * e.y - uL * m, b = vec3(dot(n, uBx), dot(n, uBy), dot(n, uBz)); float s = dot(n, uS), l = s > 0.0 ? 2.0 * s / (s + m) : 0.0; l = min(l, 1.25) * smoothstep(0.0, 0.12, s); float t = textureLod(uMap, vec2(0.5 + atan(b.y, b.x) / 6.2831853, 0.5 + asin(clamp(b.z, -1.0, 1.0)) / 3.14159265), max(log2(float(textureSize(uMap, 0).x) / (6.2831853 * lar)) - 0.2, 0.0)).r;      // la carta si legge alla misura del disco: presa troppo fine, i suoi puntini cambiavano posto a ogni fotogramma e la Luna friggeva
      c += uTL * pow(t, 1.35) * l * clamp((1.0 - r) * lar + 0.5, 0.0, 1.0) * uQ.x; }
    float f = max(r - 0.9, 0.0); c += uTL * (0.030 * exp(-f / 0.9) + 0.012 * exp(-f / 4.0)) * uQ.y; }
  // Marte: un punto, più largo di un pixel quanto basta perché non tremi
  float a = length(cross(d, uM)) * uPx; if (dot(d, uM) > 0.9) c += uTM * (exp(-a * a / 3.4) * 2.6 + 0.10 * exp(-a / 5.0) + 0.012 * exp(-a / 22.0)) * uQ.z;
  // Giove, solo se lo si chiede (uQ.w)
  if (uQ.w > 0.0 && dot(d, uG) > 0.9) { a = length(cross(d, uG)) * uPx; c += uTG * (exp(-a * a / 4.6) * 3.4 + 0.13 * exp(-a / 5.5) + 0.014 * exp(-a / 24.0)) * uQ.w; }
  // un pulviscolo fermo, più piccolo di un gradino di colore: senza, l'alone della Luna finiva in anelli viola e verdi
  vec2 w = gl_FragCoord.xy; vec3 g = fract(sin(vec3(dot(w, vec2(12.9898, 78.233)), dot(w, vec2(39.346, 11.135)), dot(w, vec2(73.156, 52.235)))) * 43758.5453) - 0.5;
  o = vec4(c * libero(d) + g * 0.0016, 0.0); }`;
// mette Luna e Marte nel cielo dell'altare. `cielo.metti(minuti, { luna, alone, marte, giove })` li porta al loro posto e dice l'ora solare e la stagione da dare all'altare
export async function sorgono(K) {
  const s = K.app.altare.s, tex = await new THREE.TextureLoader().loadAsync('/kosmico/assets/tex/moon.jpg'); tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4; const v = () => ({ value: new THREE.Vector3() });
  const g = new THREE.BufferGeometry(); g.setAttribute('aCorner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setAttribute('position', g.getAttribute('aCorner')); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
  const u = { uMap: { value: tex }, uOriz: s.u.uOriz, uR: s.u.uR, uP: s.u.uP, uCentro: s.u.uCentro, uL: v(), uLx: v(), uLy: v(), uBx: v(), uBy: v(), uBz: v(), uS: v(), uTL: v(), uM: v(), uTM: v(), uG: v(), uTG: v(), uQ: { value: new THREE.Vector4(1, 1, 1, 0) }, uRho: { value: 0.005 }, uPx: { value: 4000 } };
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, fragmentShader: F, vertexShader: 'precision highp float; in vec2 aCorner; uniform mat3 uR; uniform vec2 uP, uCentro; out vec3 vDir; void main(){ vDir = uR * vec3((aCorner - uCentro) / uP, -1.0); gl_Position = vec4(aCorner, 0.0, 1.0); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.visible = false; s.A.add(o);
  return { o, u, metti(minuti, { luna = 1, alone = 1, marte = 1, giove = 0, fov = 14, alto = 1080 } = {}) {
    const q = momento(minuti), L = new THREE.Vector3(...q.luna), x = new THREE.Vector3(-L.z, 0, L.x).normalize(), y = new THREE.Vector3().crossVectors(x, L).normalize(); o.visible = true; u.uL.value.copy(L); u.uLx.value.copy(x); u.uLy.value.copy(y).divideScalar(q.piatta); u.uBx.value.set(...q.X); u.uBy.value.set(...q.Y); u.uBz.value.set(...q.Z); u.uS.value.set(...q.sole); u.uTL.value.set(...q.tintaL); u.uM.value.set(...q.marte); u.uTM.value.set(1, 0.40 * q.tintaM[1], 0.14 * q.tintaM[2]); u.uG.value.set(...q.giove); u.uTG.value.set(1, 0.92 * q.tintaG[1], 0.78 * q.tintaG[2]); u.uQ.value.set(luna, alone, marte, giove); u.uRho.value = Math.sin(q.raggio); u.uPx.value = alto / 2 / Math.tan(fov * DEG / 2); return q; } };
}
