// Il buco nero calcolato raggio per raggio, per figli.mjs. Un raggio di luce vicino a un buco nero si piega, e resta sempre su un piano: basta quindi una tabella (per ogni angolo da cui si guarda: a che distanza dal centro si trova il raggio dopo aver girato di tanto), rifatta a ogni istante perché chi guarda si avvicina.
// La tabella serve due volte: il disco lo disegna un programma, punto per punto dello schermo; le stelle, che stanno lontanissime, si spostano una per una dove le porta la luce piegata (così restano puntini netti).
// Misure: 1 = la massa del buco nero (l'orizzonte sta a 2, il disco comincia a 6). `massa` da 0 a 1 fa nascere la piega: a 0 il disco è piatto come un piatto.
import * as THREE from 'three';
import { H, clamp, lerp, liscio, Viva, camera, mulberry32, gauss, TAU } from './base.mjs';
const LS = 256, LF = 320, GIRI = 3 * Math.PI, SOTTO = 3;

// la tabella per chi sta a distanza ro: colonne = l'angolo (fitte attorno al bordo dell'ombra), righe = quanto il raggio ha girato; dentro, 1/distanza
export function piega(ro, massa, largo) {
  const T = new Float32Array(LS * LF), via = new Float32Array(LS), ang = new Float32Array(LS), f = Math.sqrt(Math.max(1e-4, 1 - 2 * massa / ro)), s0 = clamp(Math.sqrt(27) * massa / ro * f, 0, 1), ac = Math.max(1e-5, ro < 3 * massa ? Math.PI - Math.asin(s0) : Math.asin(s0)), am = Math.max(largo, ac * 1.02), h = GIRI / (LF - 1) / SOTTO;
  for (let i = 0; i < LS; i++) {
    const s = 2 * (i + 0.5) / LS - 1, a = s < 0 ? ac + s * s * s * ac : ac + s * s * s * (am - ac); ang[i] = a; let u = 1 / ro, v = u * f / Math.tan(Math.max(a, 1e-6)), fine = 0; via[i] = 99;
    for (let j = 0; j < LF; j++) {
      T[j * LS + i] = fine === 1 ? 2 : u; if (fine === 1) continue;
      for (let k = 0; k < SOTTO; k++) { const a1 = -u + 3 * massa * u * u, u2 = u + h * v + 0.5 * h * h * a1, a2 = -u2 + 3 * massa * u2 * u2, u1 = u; v += 0.5 * h * (a1 + a2); u = u2; if (!fine && u <= 0) { via[i] = (j + (k + u1 / (u1 - u)) / SOTTO) * h * SOTTO; fine = 2; } if (fine === 2) { u = Math.max(u, -0.3); } else if (u > 0.55 / Math.max(massa, 0.05)) { fine = 1; break; } }
      if (fine === 2 && u <= -0.3) { for (let q = j + 1; q < LF; q++) T[q * LS + i] = -0.3; break; }
    }
  }
  return { T, via, ang, ac, am, ro };
}
// da che angolo si vede una stella che sta a `fi` dalla direzione opposta al buco nero (fi oltre mezzo giro: la seconda immagine, dall'altra parte)
const cerca = (P, fi) => { let a = LS >> 1, b = LS - 1; if (P.via[b] > fi) return -1; while (b - a > 1) { const q = (a + b) >> 1; if (P.via[q] > fi) a = q; else b = q; } const x = P.via[a], y = P.via[b]; if (x > 90) return P.ang[b]; return lerp(P.ang[a], P.ang[b], clamp((x - fi) / (x - y || 1), 0, 1)); };

const DISCO = /* glsl */ `precision highp float; in vec2 vN; layout(location = 0) out vec4 o; uniform sampler2D uTab; uniform vec2 uDove, uAlza, uTorce, uR; uniform vec3 uDentro, uFuori; uniform float uAsp, uZ, uAc, uAm, uM, uT, uLuce, uGrana, uSciolto;
const float TAU = 6.2831853;
float caso(vec2 i){ vec3 p = fract(vec3(i.xyx) * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
// rumore morbido che si richiude in un giro
float trama(vec2 p, float giro){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); float a = mod(i.y, giro), b = mod(i.y + 1.0, giro); return mix(mix(caso(vec2(i.x, a)), caso(vec2(i.x + 1.0, a)), f.x), mix(caso(vec2(i.x, b)), caso(vec2(i.x + 1.0, b)), f.x), f.y); }
void main(){
  vec2 q = (vN - uDove) * vec2(uAsp, 1.0) / uZ; q = vec2(q.x * uTorce.x + q.y * uTorce.y, -q.x * uTorce.y + q.y * uTorce.x); float l = max(length(q), 1e-6), a = atan(l), si = uAlza.x, ci = uAlza.y; vec2 e = q / l;
  float s = a < uAc ? -pow(max(0.0, 1.0 - a / uAc), 1.0 / 3.0) : pow((a - uAc) / (uAm - uAc), 1.0 / 3.0), f0 = atan(-si, e.y * ci) + 3.14159265; vec3 c = vec3(0.0); float copre = 0.0;
  for (int k = 0; k < 2; k++){      // il raggio attraversa il piano del disco una volta ogni mezzo giro: davanti (o dietro, sopra l'ombra), e poi ancora una volta: è l'anello sottile. I giri dopo sono righe più fini di un pixel, e scintillerebbero
    float f = f0 + 3.14159265 * float(k), u = texture(uTab, vec2(0.5 + 0.5 * s, (f / 9.42477796 * 319.0 + 0.5) / 320.0)).r; if (u < 0.5 / uR.y || u > 1.2 / uR.x) continue; float r = 1.0 / u;
    vec3 p = vec3(sin(f) * e, cos(f)); float x = p.x, y = -si * p.y + ci * p.z, te = atan(y, x), om = 2.1 * pow(uR.x / r, 1.5), g = (te + om * uT) / TAU, lr = log(r / uR.x);
    float bordo = smoothstep(uR.x, uR.x * 1.09, r) * (1.0 - smoothstep(uR.y * mix(0.93, 0.62, uSciolto), uR.y, r)); if (bordo <= 0.0) continue;
    float t1 = trama(vec2(lr * 9.0, g * 4.0), 4.0), t2 = trama(vec2(lr * 34.0 + 7.0, g * 17.0), 17.0), t3 = trama(vec2(lr * 95.0 + 3.0, g * 70.0), 70.0), gr = mix(1.0, (0.3 + 0.95 * t1) * (0.45 + 1.1 * t2) * mix(1.0, 0.35 + 1.3 * t3, uGrana), k == 0 ? 0.92 : 0.45);
    float v = sqrt(uM / max(r - 2.0 * uM, 0.5)), b = v * ci * -cos(te), dop = sqrt(max(0.05, 1.0 - v * v)) / max(0.2, 1.0 - b); dop = pow(dop, 1.55);      // la parte che viene verso di noi è più accesa
    float forza = mix(0.5 + 0.5 * uR.x / r, 1.35 * pow(uR.x / r, 1.15), uSciolto); c += mix(uFuori, uDentro, clamp(pow(uR.x / r, 0.9) * 1.15 * mix(1.0, dop, 0.35) - 0.12, 0.0, 1.0)) * forza * gr * dop * bordo * (k == 0 ? 1.0 : 0.6 * uSciolto) * (1.0 - copre); copre = max(copre, smoothstep(0.0, 0.35, bordo));      // il disco è denso: dove passa davanti, l'anello dietro non si vede
  }
  o = vec4(c * uLuce, 1.0);
}`;
export class Buco {
  constructor(scena) {
    const f = (v) => ({ value: v }), t = this.tab = new THREE.DataTexture(new Float32Array(LS * LF), LS, LF, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    this.u = { uTab: f(t), uDove: f(new THREE.Vector2()), uAlza: f(new THREE.Vector2()), uTorce: f(new THREE.Vector2()), uR: f(new THREE.Vector2()), uDentro: f(new THREE.Vector3()), uFuori: f(new THREE.Vector3()) }; for (const k of ['uAsp', 'uZ', 'uAc', 'uAm', 'uM', 'uT', 'uLuce', 'uGrana', 'uSciolto']) this.u[k] = f(0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vN; void main(){ vN = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: DISCO, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false })); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.matrixAutoUpdate = false; this.o.visible = false; scena.B.add(this.o);
  }
  via() { this.o.visible = false; }
  // ro: quanto siamo lontani; alzo: quanto siamo sopra il piano del disco (radianti); z, dove: come nella camera; torce: di quanto è inclinato il quadro. Restituisce la tabella, che serve alle stelle
  metti(R, t, { ro, alzo, z, dove = [0, 0], torce = 0, massa = 1, luce = 1, grana = 1, sciolto = 1, dentro = [1, 0.7, 0.3], fuori = [1, 0.33, 0.06], R0 = 6, R1 = 24.8 }) {
    const asp = R.cssW / R.cssH, largo = Math.atan(Math.hypot(asp * (1 + Math.abs(dove[0])), 1 + Math.abs(dove[1])) / z) * 1.03, P = piega(ro, massa, largo), u = this.u; this.o.visible = luce > 0.002; this.tab.image.data.set(P.T); this.tab.needsUpdate = true;
    u.uDove.value.set(...dove); u.uAlza.value.set(Math.sin(alzo), Math.cos(alzo)); u.uTorce.value.set(Math.cos(torce), Math.sin(torce)); u.uR.value.set(R0, R1); u.uDentro.value.set(...dentro); u.uFuori.value.set(...fuori); u.uAsp.value = asp; u.uZ.value = z; u.uAc.value = P.ac; u.uAm.value = P.am; u.uM.value = massa; u.uT.value = t; u.uLuce.value = luce; u.uGrana.value = grana; u.uSciolto.value = sciolto; return P;
  }
}

// un cielo lontanissimo visto attraverso la piega: stelle sparse e galassie (macchioline allungate di puntini). `tinte`: i colori fra cui scegliere; `verso`: la direzione in cui si guarda, dove ce ne sono di più (da lontano il campo è stretto)
export class Cielo extends Viva {
  constructor(scena, { stelle, galassie, tinte, seme, verso, seconde = 1500 }) {
    const r = mulberry32(seme), L = [], sfera = () => { const y = 2 * r() - 1, g = TAU * r(), s = Math.sqrt(1 - y * y); return [s * Math.cos(g), y, s * Math.sin(g)]; }, punto = () => { if (r() < 0.25) return sfera(); const a = 1.35 * Math.pow(r(), 1.25), g = TAU * r(), e = [verso[2], 0, -verso[0]], le = Math.hypot(...e), u = e.map((v) => v / le), w = [verso[1] * u[2] - verso[2] * u[1], verso[2] * u[0] - verso[0] * u[2], verso[0] * u[1] - verso[1] * u[0]]; return verso.map((v, j) => v * Math.cos(a) + Math.sin(a) * (u[j] * Math.cos(g) + w[j] * Math.sin(g))); }, tinta = () => tinte[Math.floor(r() * tinte.length)];
    for (let i = 0; i < stelle; i++) { const h = r(); L.push([punto(), tinta(), 0.07 + 0.75 * h ** 6 + 0.14 * h]); }
    for (let i = 0; i < galassie; i++) { const c = punto(), a = sfera(), b = [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]], lun = (0.012 + 0.03 * r() * r()) * lerp(0.35, 1, clamp(Math.acos(clamp(c[0] * verso[0] + c[1] * verso[1] + c[2] * verso[2], -1, 1)) / 0.5, 0, 1)), sch = 0.2 + 0.5 * r(), col = tinta(), n = 50 + Math.floor(70 * r()); for (let j = 0; j < n; j++) { const x = lun * gauss(r) * 0.6, y = lun * sch * gauss(r) * 0.5, p = c.map((v, k) => v + x * a[k] + y * b[k]), m = Math.hypot(...p); L.push([p.map((v) => v / m), col, 0.07 + 0.2 * Math.exp(-(x * x + y * y) / (lun * lun * 0.1))]); } }
    super(scena, L.length + seconde, 6); this.L = L; this.seconde = seconde;
  }
  mostra(R, cam, t, P, { torce = 0, luce = 1, grana = 0.02, R0 = 6, R1 = 24.8 }) {
    const { L, seconde } = this, [a0, a1, a2, b0, b1, b2, c0, c1, c2] = cam.R, ct = Math.cos(torce), st = Math.sin(torce), n = L.length; let k = n; const am = P.am, si = c1, ci = b1, poca = clamp(P.ac * cam.z * H / 2 / 130, 0, 1) ** 2;      // le seconde immagini si ammassano attorno all'ombra: finché è piccola devono essere fioche, se no lì si accende un punto bianco
    // il disco copre le stelle che ci stanno dietro
    const libera = (al, y) => { const f0 = Math.atan2(-si, y * ci) + Math.PI, s = al < P.ac ? -Math.cbrt(Math.max(0, 1 - al / P.ac)) : Math.cbrt((al - P.ac) / (P.am - P.ac)), i = clamp(Math.round((0.5 + 0.5 * s) * LS - 0.5), 0, LS - 1); let q = 1; for (let k = 0; k < 2; k++) { const u = P.T[Math.min(LF - 1, Math.round((f0 + k * Math.PI) / GIRI * (LF - 1))) * LS + i], r = u > 0 ? 1 / u : 99; q *= 1 - liscio(R0 * 0.95, R0 * 1.05, r) * (1 - liscio(R1 * 0.82, R1 * 0.99, r)); } return q; };      // un raggio può attraversare il piano del disco due volte
    this.scrivi((p, c) => {
      const posa = (i, al, x, y, col, forza) => { const s = Math.sin(al), X = x * ct - y * st, Y = x * st + y * ct; p[4 * i] = 10 * s * X; p[4 * i + 1] = 10 * s * Y; p[4 * i + 2] = -10 * Math.cos(al); p[4 * i + 3] = 0; c[4 * i] = 255 * col[0]; c[4 * i + 1] = 255 * col[1]; c[4 * i + 2] = 255 * col[2]; c[4 * i + 3] = 255 * forza; };
      for (let i = 0; i < n; i++) { const [s, col, forza] = L[i], x = s[0] * a0 + s[1] * a1 + s[2] * a2, y = s[0] * b0 + s[1] * b1 + s[2] * b2, z = s[0] * c0 + s[1] * c1 + s[2] * c2, m = Math.hypot(x, y) || 1e-6, fi = Math.acos(clamp(z, -1, 1)), al = cerca(P, fi); if (al < 0 || al >= am) c[4 * i + 3] = 0; else posa(i, al, x / m, y / m, col, forza * libera(al, y / m)); if (k < n + seconde && fi > 1.6) { const a = cerca(P, TAU - fi); if (a > 0) { const lon = (a - P.ac) / P.ac; if (lon > 0.004 && lon < 0.6) posa(k++, a, -x / m, -y / m, col, forza * poca * clamp(lon * 5, 0, 0.7) * libera(a, -y / m)); } } }
      for (; k < n + seconde; k++) c[4 * k + 3] = 0;
    }).metti(R, camera({ y: 0, p: 0, D: 1, G: [0, 0, -1], z: cam.z, dove: cam.dove }), t, { luce, grana, vicino: [0.1, 0.2] });
  }
}
