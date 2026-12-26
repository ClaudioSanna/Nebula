// L'universo oltre il Gruppo Locale (scena A, parsec comoventi), in tre strati che si danno il cambio allontanandosi:
//  1. le galassie: misurate (OpenNGC e DESI) e, dove nessuno ha ancora guardato, un riempimento calcolato e più tenue (tools/kosmico/build_universe.py);
//  2. la radiazione cosmica di fondo: la parete da cui arriva la luce più antica, con la mappa di WMAP. È il bordo di ciò che si può vedere;
//  3. l'ipotesi: la nostra bolla e altre bolle-universo (inflazione eterna). Non sono dati: il contorno è tratteggiato e i nomi lo dicono.
// I file (assets/univ/) si scaricano solo quando ci si allontana dalla Via Lattea; senza rete questa parte resta buia e il resto funziona.
import * as THREE from 'three';
import { COMMON } from './shaders.js';
import * as A from './astro.js';
import { GAL_TO_EQ_ROWS } from './astro.js';
import { PC, mulberry32, smoothstep } from './util.js';

export const R_CMB = 1.3874e10;            // pc comoventi fino alla superficie di ultima diffusione (z = 1090, Planck 2018)
export const COSMOS_KM = 3e19;             // oltre questa distanza dal Sole si comincia a uscire dal Gruppo Locale
const OWN = { r: 2.3e11, c: [-0.9e11, 0.62e11, 0.3e11] };   // la «nostra» bolla: le dimensioni vere, se esistono, non le sa nessuno
const FRAC = { essenziale: 0.42, equilibrata: 0.75, cinema: 1, ultra: 1 };
const lss = (a, b, x) => smoothstep(Math.log(a), Math.log(b), Math.log(Math.max(x, 1e-9)));

const ADD = (m) => { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; return m; };

const GAL_V = /* glsl */ `${COMMON}
in vec4 aG;            // direzione ottaedrica, distanza logaritmica, classe e peso (vedi build_universe.py)
uniform vec3 uCam; uniform mat3 uView; uniform vec2 uProj;
uniform float uHalfH, uPix, uFade, uSun, uNear;
out vec3 vCol; out vec4 vS;
void main(){
  vec2 o = aG.xy * 2.0 - 1.0;
  vec3 n = vec3(o, 1.0 - abs(o.x) - abs(o.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
  n = normalize(n);
  float ld = 5.0 + aG.z * 5.5, r = exp2(ld * 3.321928095);
  float m = floor(aG.w * 65535.0 + 0.5), cls = floor(m / 256.0), w = (m - cls * 256.0) / 255.0;
  vec3 v = uView * (n * r - uCam);
  float d = max(length(v), 1.0);
  if (v.z >= -1.0){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; return; }
  float h = hash13(aG.xyz * 713.0), h2 = hash13(aG.zxy * 389.0);
  // grandezza vera (10–45 kpc) finché si vede, poi un punto; da vicino la stessa luce si spande su più pixel
  float phys = 30000.0 * (0.45 + 1.1 * w) / d * uProj.y * uHalfH;
  float base = (1.15 + 0.75 * w) * uPix, sz = clamp(phys, base, 26.0 * uPix);
  float spread = base / sz; spread = pow(spread, 1.25);
  // il catalogo ha tante galassie vicine quante lontane, ma da fuori le vicine si ammassano nel mezzo: si attenuano quelle molto più vicine a noi della camera
  float core = min(1.0, pow(r / (0.42 * uSun + 1.0), 1.7));
  float att = min(1.0, pow(1.9 * uSun / d, 1.15));
  att *= smoothstep(0.04, 0.22, d / uNear);              // quelle che sfiorano la camera si sfumano: durante lo zoom sarebbero lampi
  // il colore racconta il tempo: più lontano = più antico = più arrossato
  float t = clamp((ld - 7.9) / 2.05, 0.0, 1.0);
  vec3 c = mix(vec3(0.66, 0.80, 1.0), vec3(0.98, 0.92, 0.84), smoothstep(0.02, 0.26, t));
  c = mix(c, vec3(1.0, 0.66, 0.34), smoothstep(0.26, 0.56, t));
  c = mix(c, vec3(0.95, 0.27, 0.13), smoothstep(0.56, 0.84, t));
  c = mix(c, vec3(0.55, 0.08, 0.10), smoothstep(0.86, 1.0, t));
  c *= mix(vec3(1.12, 0.98, 0.84), vec3(0.88, 1.0, 1.14), h);
  vec2 nd = abs(v.xy * uProj / v.z); att *= 1.0 - 0.8 * smoothstep(0.86, 1.0, max(nd.x, nd.y));     // ai bordi dello schermo si entra in dissolvenza
  bool us = cls > 4.5;                                   // la Via Lattea: un segno dorato, sempre visibile
  if (us){ core = 1.0; att = 1.0; c = vec3(1.0, 0.76, 0.34) * 1.7; sz = 4.2 * uPix; spread = smoothstep(5e6, 2.4e7, uSun); }
  float I = (0.25 + 0.9 * w * w) * core * att * spread * (cls > 3.5 && !us ? 0.42 : 1.0) * uFade;
  vCol = c * I;
  vS = vec4(cos(h * TAU), sin(h * TAU), mix(0.32, 1.0, h2), smoothstep(2.5 * uPix, 7.0 * uPix, sz));
  gl_PointSize = I < 0.0015 ? 0.0 : sz + 1.0;
  gl_Position = I < 0.0015 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(v.xy * uProj, 0.0, -v.z);
}`;
const GAL_F = /* glsl */ `${COMMON}
in vec3 vCol; in vec4 vS;
layout(location = 0) out vec4 outColor;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0; c.y = -c.y;
  vec2 e = vec2(c.x * vS.x + c.y * vS.y, (c.y * vS.x - c.x * vS.y) / mix(1.0, vS.z, vS.w));
  float q = dot(e, e), R = dot(c, c); if (R > 1.0) discard;
  float I = mix(exp(-R * 2.6), exp(-q * 26.0) * 2.4 + exp(-sqrt(q) * 4.6) * 0.9, vS.w) * smoothstep(1.0, 0.7, R);
  outColor = vec4(vCol * I, 0.0);
}`;

const CMB_V = /* glsl */ `${COMMON}
in vec3 position;
uniform vec3 uCam; uniform mat3 uView; uniform vec2 uProj; uniform float uR;
out vec3 vN, vP;
void main(){ vN = position; vec3 p = uView * (position * uR - uCam); vP = p / uR; gl_Position = vec4(p.xy * uProj, 0.0, -p.z) / uR; }`;
const CMB_F = /* glsl */ `${COMMON}
in vec3 vN; in vec3 vP;
uniform sampler2D uMap; uniform mat3 uE2G; uniform mat3 uView; uniform float uFade, uFront, uLod, uIn;
layout(location = 0) out vec4 outColor;
void main(){
  vec3 n = normalize(vN), g = uE2G * n;
  vec2 uv = vec2(0.5 - atan(g.y, g.x) / TAU, 0.5 + asin(clamp(g.z, -1.0, 1.0)) / PI);
  float t = textureLod(uMap, uv, uLod).r;
  float mu = abs(dot(normalize(vP), uView * n));
  // freddo indaco, medio brace, caldo oro: quando quella luce partì era un bagliore arancione a 3000 gradi
  vec3 c = mix(vec3(0.05, 0.09, 0.30), vec3(0.42, 0.13, 0.05), smoothstep(0.06, 0.34, t));
  c = mix(c, vec3(1.0, 0.60, 0.22), smoothstep(0.34, 0.72, t));
  float rim = pow(1.0 - mu, 3.0);
  float I = uFront > 0.5 ? 0.03 + 0.62 * rim : 0.19 + 0.42 * rim;
  I *= smoothstep(0.0, 0.16, mu);                        // il contorno sfuma: netto e chiaro lampeggiava uscendo dallo schermo
  outColor = vec4(c * I * uFade + vec3(1.0, 0.72, 0.42) * rim * rim * rim * 0.40 * smoothstep(0.0, 0.16, mu) * uFade * (1.0 - uIn), 0.0);
}`;

const BUB_V = /* glsl */ `${COMMON}
in vec2 aCorner; in vec4 aC; in vec4 aK;      // centro e raggio; tinta, seme, fase (−1 = bolla stabile), luce
uniform vec3 uCam; uniform mat3 uView; uniform vec2 uProj; uniform float uFade, uTime, uHalfH;
out vec2 vQ; flat out vec4 vB; flat out vec4 vK;
void main(){
  float R = aC.w, a = 1.0;
  if (aK.z >= 0.0){                            // le bolle giovani nascono, si gonfiano e lasciano il posto ad altre
    float ph = fract(uTime / 46.0 + aK.z);
    R *= 0.04 + 0.96 * (1.0 - pow(1.0 - ph, 2.2)); a = smoothstep(0.0, 0.10, ph) * smoothstep(1.0, 0.72, ph);
  }
  vec3 c = uView * (aC.xyz - uCam); float d = length(c);
  a *= smoothstep(1.03, 1.5, d / R);                                              // entrandoci svanisce
  a *= uFade * aK.w;
  if (c.z > -R * 0.2 || a < 0.003 || d <= R * 1.02){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  // il rettangolo sta sul piano che passa per il centro, perpendicolare allo sguardo verso la bolla: contiene tutto il contorno
  vec3 z = c / d, x = normalize(cross(vec3(0.0, 1.0, 0.0), z)), y = cross(z, x);
  float k = R / sqrt(1.0 - R * R / (d * d)) * 1.04;
  vec3 p = c + (x * aCorner.x + y * aCorner.y) * k;
  vQ = aCorner * 1.04; vB = vec4(R / d, a, R / d * uProj.y * uHalfH, aK.y); vK = aK;
  gl_Position = vec4(p.xy * uProj, 0.0, -p.z) / d;        // con w dell'ordine di 10¹² l'interpolazione della scheda grafica esce dal campo dei numeri
}`;
const BUB_F = /* glsl */ `${COMMON}
in vec2 vQ; flat in vec4 vB; flat in vec4 vK;
uniform float uPix;
layout(location = 0) out vec4 outColor;
void main(){
  float q = length(vQ); if (q > 1.03) discard;
  float px = max(vB.z, 1.0), a = vB.y, s = min(q, 1.0), mu = sqrt(1.0 - s * s);
  vec3 n = vec3(vQ, -mu), b = vec3(vQ, mu);
  vec3 film = 0.5 + 0.5 * cos(TAU * (vK.x + vec3(0.0, 0.30, 0.62) + 0.22 * mu + 0.10 * vQ.y));
  film = mix(film, vec3(dot(film, vec3(0.33))), 0.38);
  float rim = pow(1.0 - mu, 3.2);
  // dentro, un'altra rete di filamenti: ogni bolla ha la sua trama
  float det = smoothstep(10.0, 60.0, px);
  float f1 = 1.0 - abs(2.0 * fbm3(b * (2.6 + 2.0 * fract(vK.y * 7.0)) + vK.y * 31.0) - 0.98);
  float web = pow(clamp(f1, 0.0, 1.0), 7.0) * det * smoothstep(0.80, 0.45, vB.x);      // da vicinissimo la trama sarebbe a quadri: compare allontanandosi
  float line = smoothstep(1.5 * uPix / px, 0.4 * uPix / px, abs(q - 0.99));
  float dash = smoothstep(0.42, 0.52, abs(fract(atan(vQ.y, vQ.x) / TAU * floor(clamp(px / (5.5 * uPix), 8.0, 170.0))) - 0.5) * 2.0);
  float hi = pow(max(dot(n, normalize(vec3(-0.45, 0.6, -0.66))), 0.0), 60.0) * 0.16;
  vec3 col = film * (0.035 + 0.55 * rim * smoothstep(1.0, 0.97, q) + 0.14 * web * (0.35 + 0.65 * mu)) + mix(film, vec3(1.0), 0.45) * (line * dash * 0.55) + vec3(1.0) * hi * det;
  outColor = vec4(col * a, 0.0);
}`;

export class Cosmos {
  constructor(scene) {
    this.scene = scene; this.state = 'none'; this.fade = 0; this.time = 0; this.retry = 0; this.off = false; this.glow = 0;
    const r = GAL_TO_EQ_ROWS;
    this.view = new THREE.Matrix3(); this.cam = new THREE.Vector3(); this.proj = new THREE.Vector2();
    this.shared = { uLogFc: { value: 0 }, uCam: { value: this.cam }, uView: { value: this.view }, uProj: { value: this.proj }, uHalfH: { value: 400 }, uPix: { value: 1 } };
    this.e2g = new THREE.Matrix3().set(r[0][0], r[1][0], r[2][0], r[0][1], r[1][1], r[2][1], r[0][2], r[1][2], r[2][2]);
    this._bubbles();
  }
  _mat(v, f, uni, side = THREE.FrontSide) {
    return ADD(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: { ...this.shared, ...uni }, transparent: true, depthTest: false, depthWrite: false, side }));
  }
  _add(geo, mat, order, Kind = THREE.Mesh) {
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
    const m = new Kind(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.visible = false; this.scene.add(m); return m;
  }

  // ------------------------------------------------------------------------------------- bolle: posizioni sempre uguali, senza sovrapporsi
  _bubbles() {
    const rnd = mulberry32(77), list = [{ c: OWN.c, r: OWN.r, hue: 0.02, phase: -1, lum: 1.15 }];
    for (let tries = 0; list.length < 84 && tries < 9000; tries++) {
      const young = list.length > 58, r = OWN.r * (young ? 0.25 + 0.5 * rnd() : 0.35 + 2.1 * Math.pow(rnd(), 2.6));
      const u = 2 * rnd() - 1, p = 2 * Math.PI * rnd(), R = OWN.r * 2 + 4.4e12 * Math.pow(rnd(), 0.62), s = Math.sqrt(1 - u * u);
      const c = [R * s * Math.cos(p), R * s * Math.sin(p), R * u * 0.8];
      if (list.some((b) => Math.hypot(b.c[0] - c[0], b.c[1] - c[1], b.c[2] - c[2]) < (b.r + r) * 1.12)) continue;
      list.push({ c, r, hue: rnd(), phase: young ? rnd() : -1, lum: 0.75 + 0.4 * rnd() });
    }
    this.list = list;
    const n = list.length, g = new THREE.InstancedBufferGeometry(), aC = new Float32Array(n * 4), aK = new Float32Array(n * 4);
    list.forEach((b, i) => { aC.set([...b.c, b.r], i * 4); aK.set([b.hue, (i * 0.6180339) % 1, b.phase, b.lum], i * 4); });
    const q = new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2);
    g.setAttribute('aCorner', q); g.setAttribute('position', q); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 4)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(aK, 4));
    g.instanceCount = n;
    this.bubU = { uFade: { value: 0 }, uTime: { value: 0 } };
    this.bub = this._add(g, this._mat(BUB_V, BUB_F, this.bubU, THREE.DoubleSide), 3);
  }

  // ------------------------------------------------------------------------------------- dati
  _load() {
    this.state = 'loading';
    const bin = fetch('./assets/univ/galassie.bin').then((r) => { if (!r.ok) throw new Error('galassie ' + r.status); return r.arrayBuffer(); });
    const tex = new THREE.TextureLoader().loadAsync('./assets/univ/cmb.jpg').catch(() => null);
    Promise.all([bin, tex]).then(([buf, map]) => {
      const a = new THREE.BufferAttribute(new Uint16Array(buf), 4, true), g = new THREE.BufferGeometry();
      g.setAttribute('aG', a); g.setAttribute('position', a);
      this.count = a.count;
      this.galU = { uFade: { value: 0 }, uSun: { value: 1 }, uNear: { value: 1 } };
      this.gal = this._add(g, this._mat(GAL_V, GAL_F, this.galU), 1, THREE.Points);
      if (map) {
        map.wrapS = THREE.RepeatWrapping; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.colorSpace = THREE.NoColorSpace;
        const sph = new THREE.SphereGeometry(1, 96, 64), uni = () => ({ uMap: { value: map }, uE2G: { value: this.e2g }, uR: { value: R_CMB }, uFade: { value: 0 }, uFront: { value: 0 }, uLod: { value: 0 }, uIn: { value: 0 } });
        this.wall = this._add(sph, this._mat(CMB_V, CMB_F, uni(), THREE.BackSide), 0.4);
        this.skin = this._add(sph, this._mat(CMB_V, CMB_F, uni(), THREE.FrontSide), 2.5); this.skin.material.uniforms.uFront.value = 1;
      }
      this.state = 'ready'; this.fade = 0;
    }).catch((e) => { this.state = 'failed'; this.retry = performance.now() + 20000; console.warn('universo non caricato', e.message); });
  }

  // wanted: si sta andando laggiù (per scaricare in anticipo). Restituisce quanto la Via Lattea è ancora un disco (1) o un puntino (0)
  update(view, dt, quality, wanted, dist) {
    const x = view.cam[0] / PC, y = view.cam[1] / PC, z = view.cam[2] / PC, dSun = Math.hypot(x, y, z);
    const near = lss(6e4, 9e5, dSun);
    if (this.state === 'none' || (this.state === 'failed' && performance.now() > this.retry)) { if (near > 0 || wanted) this._load(); }
    this.time += dt;
    const bub = lss(5.5e10, 2.6e11, dSun) * (this.off ? 0 : 1);
    this.bub.visible = bub > 0.003;
    if (this.state === 'failed' && near > 0.5 && !this.told) { this.told = true; this.onFail && this.onFail(); }      // senza rete, la prima volta, qui sarebbe tutto nero
    if (this.state === 'ready') this.fade = Math.min(1, this.fade + dt / 1.2);
    const gf = near * this.fade * (this.off ? 0 : 1);
    if (this.gal) this.gal.visible = gf > 0.003;
    const cf = lss(1.1e9, 9e9, dSun) * this.fade * (this.off ? 0 : 1);
    if (this.wall) { this.wall.visible = cf > 0.003; this.skin.visible = cf > 0.003 && dSun > R_CMB * 0.97; }
    this.glow = Math.max(gf, bub);                         // fuori dalla Galassia l'alone si abbassa: un ammasso che entra dal bordo lo accenderebbe di colpo
    if (!this.bub.visible && !(gf > 0.003)) return;
    const s = this.shared;
    this.cam.set(x, y, z); this.view.copy(view.viewFromEq); this.proj.set(view.proj[0], view.proj[1]);
    s.uHalfH.value = view.height * view.pix * 0.5; s.uPix.value = view.pix;
    if (this.gal) {
      // lontanissimo le galassie si raccolgono in pochi pixel: la luce totale si abbassa con l'area, altrimenti resterebbe un faro
      const rpx = R_CMB / Math.max(dSun, R_CMB) * view.proj[1] * view.height * 0.5;
      // fra 300 milioni e qualche miliardo di parsec entrano in vista quasi tutte insieme: si abbassa la luce, o i nodi della rete diventano macchie bianche
      const dose = 1 - 0.66 * lss(9e7, 5e8, dSun) * (1 - 0.55 * lss(2e9, 1.2e10, dSun)) + 0.9 * lss(1.2e10, 3.5e10, dSun);
      this.galU.uFade.value = gf * Math.min(1, Math.pow(rpx / 170, 1.5)) * dose;
      this.galU.uSun.value = dSun; this.galU.uNear.value = Math.min(dist / PC, dSun);
      this.gal.geometry.setDrawRange(0, Math.floor(this.count * (FRAC[quality] || 1) * (rpx < 40 ? 0.4 : 1)));
    }
    if (this.wall) {
      const inside = 1 - smoothstep(0.75, 1.15, dSun / R_CMB), rpx = R_CMB / Math.max(dSun, R_CMB * 0.5) * view.proj[1] * view.height * view.pix * 0.5;
      const lod = Math.max(0, Math.log2(512 / (Math.PI * rpx)));
      for (const m of [this.wall, this.skin]) { const u = m.material.uniforms; u.uFade.value = cf * (m === this.wall ? 1 - 0.45 * inside : smoothstep(0.97, 1.2, dSun / R_CMB)); u.uLod.value = lod; u.uIn.value = inside; }
    }
    this.bubU.uFade.value = bub; this.bubU.uTime.value = this.time;
  }
}
