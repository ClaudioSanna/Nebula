// Ciò che i modelli da vicino (buchi neri, stelle di neutroni, supernova, quasar) hanno in comune: il cielo visto attraverso una lente di gravità, le trame del gas, il foglio grande quanto lo schermo su cui si disegna.
import * as THREE from 'three';
import { clamp, smoothstep } from './util.js';

// il cielo dietro: vuole uPxA, uCielo, uSky, uRum
export const CIELO = /* glsl */ `vec3 dirCubo(vec2 q, int f){ return normalize(f == 0 ? vec3(1.0, q) : f == 1 ? vec3(-1.0, q) : f == 2 ? vec3(q.x, 1.0, q.y) : f == 3 ? vec3(q.x, -1.0, q.y) : f == 4 ? vec3(q, 1.0) : vec3(q, -1.0)); }
// una stella vista attraverso la lente resta un punto, ma più o meno luminosa: la si misura in pixel dello schermo, non sul cielo.
// L'orma è il pezzetto di cielo che entra in un pixel (dx, dy) più la grandezza della stella, un quarto di pixel (p). Dove la lente ingrandirebbe all'infinito, cioè per una stella
// che passa proprio dietro al buco nero, l'orma non si annulla: la stella si stira in un arco sottile lungo l'anello, invece di fare un lampo
vec4 orma(vec3 d, vec3 dx, vec3 dy, float p, out vec3 a, out vec3 b){
  a = normalize(cross(d, abs(d.z) < 0.8 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0))); b = cross(d, a);
  vec2 x = vec2(dot(dx, a), dot(dx, b)), y = vec2(dot(dy, a), dot(dy, b)); vec3 m = vec3(x * x + y * y + p * p * 0.0625, x.x * x.y + y.x * y.y);
  return vec4(m, max(m.x * m.y - m.z * m.z, 1e-30));
}
float punto(vec3 e, vec3 a, vec3 b, vec4 m, float k){ float x = dot(e, a), y = dot(e, b); return exp(-k * max(0.0, m.y * x * x - 2.0 * m.z * x * y + m.x * y * y) / m.w); }
// quanto la lente può accendere in tutto una stella: vista esattamente dietro al buco nero sarebbe infinita per un punto, ma le stelle un punto non sono (st: seno dell'angolo dello sguardo dal buco nero; sb: della stella)
float quieta(float st, float sb){ return 1.0 / (1.0 + 0.08 * max(0.0, st / max(sb, 1e-7) - 1.0)); }
vec3 cielo(vec3 d, vec3 dx, vec3 dy, float giro, vec3 asse, float st){
  vec3 a = abs(d), col = vec3(0.0); float m = max(a.x, max(a.y, a.z)); vec3 q = d / m;
  int f = a.x == m ? (d.x > 0.0 ? 0 : 1) : a.y == m ? (d.y > 0.0 ? 2 : 3) : (d.z > 0.0 ? 4 : 5);
  vec2 c = f < 2 ? q.yz : f < 4 ? q.xz : q.xy;
  vec3 oa, ob; vec4 om = orma(d, dx, dy, uPxA, oa, ob); float mu = uPxA * uPxA / sqrt(om.w) * smoothstep(6.4, 5.2, giro), largo = 0.5 * (length(dx) + length(dy));
  for (int l = 0; l < 4; l++){
    float K = l == 0 ? 9.0 : l == 1 ? 23.0 : l == 2 ? 47.0 : 83.0; vec2 cc = floor((c * 0.5 + 0.5) * K); vec3 h = hash33(vec3(cc, float(f * 7 + l * 31) + 2.5)), h2 = hash33(vec3(cc + 91.7, float(f * 5 + l * 17) + 0.5));
    float fitto = 1.0 - smoothstep(0.1, 0.34, largo * K); if (h.z > uCielo.x * (l == 0 ? 0.5 : 0.75) || fitto <= 0.0) continue;        // dove un pixel abbraccia troppo cielo le stelle non si distinguono più
    vec3 s = dirCubo(((cc + 0.2 + 0.6 * h.xy) / K) * 2.0 - 1.0, f);
    float fl = (l == 0 ? 0.9 : l == 1 ? 0.34 : 0.16) * (0.16 + 3.2 * pow(h2.x, 9.0)) * mu * fitto * quieta(st, length(cross(s, asse)));
    vec3 tin = uCielo.w > 1.5 ? mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.86, 0.66), h2.y) : bvColor(h2.y * h2.y * 1.9 - 0.25);
    col += tin * uCielo.y * fl * (punto(s - d, oa, ob, om, 1.0) + 0.06 * min(fl, 3.0) * punto(s - d, oa, ob, om, 0.12));
  }
  // il chiarore diffuso della Via Lattea: dal Sole è una fascia con il centro da una parte sola; dal centro la fascia gira tutt'intorno; nel cuore di M87 il chiarore è dappertutto
  float lon = atan(d.y, d.x), lat = asin(clamp(d.z, -1.0, 1.0)); if (uCielo.w > 0.5) lon = 0.42 * asin(sin(lon));
  if (uCielo.w > 1.5) col += vec3(1.0, 0.66, 0.4) * 0.035 * uCielo.z * (0.45 + 1.1 * fbm3(d * 3.2 + 7.0));
  else { float lo = atan(d.y, d.x) / TAU, la = lat / PI, gr = textureLod(uRum, vec2(lo * 3.0, la * 3.0), 0.0).b * 0.6 + textureLod(uRum, vec2(lo * 8.0 + 0.3, la * 8.0), 0.0).b * 0.4; col += textureLod(uSky, vec2(0.5 - lon / TAU, 0.5 + lat / PI), 0.0).rgb * uCielo.z * (0.2 + 1.9 * gr * gr); }
  return col;
}`;

// un foglio che copre lo schermo, posato sopra ciò che c'è già (colore premoltiplicato)
export function quadro() {
  const g = new THREE.BufferGeometry(); g.setAttribute('aCorner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setAttribute('position', g.getAttribute('aCorner')); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30); return g;
}
export const STRATO = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
export const LUCE = { ...STRATO, blendDst: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };       // solo luce, che si somma

// un disegno di filamenti che si ripete senza giunte: R = filamenti lunghi, G = grana più fine, B = nuvole
let RUM = null;
export function* rumore(W = 512, H = 256) {            // si può calcolare tutto insieme o a pezzetti (a ogni yield ci si può fermare)
  if (RUM) return RUM; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, G = Array.from({ length: 65536 }, rnd), at = (x, y, px, py, o) => G[(((x % px + px) % px) * 73 + ((y % py + py) % py) * 9176 + o * 7919) & 65535];
  const val = (x, y, px, py, o) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * f * (f * (f * 6 - 15) + 10), b = g * g * g * (g * (g * 6 - 15) + 10), p = at(i, j, px, py, o), q = at(i + 1, j, px, py, o), r = at(i, j + 1, px, py, o), t = at(i + 1, j + 1, px, py, o); return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b; };
  const out = new Uint8Array(W * H * 4), F = [0, 1, 2].map(() => new Float32Array(W * H));
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const X = x / W, Y = y / H; let a = 0, b = 0, n = 0, k = 0.5;
    const w = 0.035 * (val(X * 4, Y * 6, 4, 6, 9) - 0.5);
    for (let o = 0; o < 5; o++) { const f = 1 << o; a += k * (1 - Math.abs(2 * val(X * 3 * f, (Y + w) * 11 * f, 3 * f, 11 * f, o) - 1)); b += k * val(X * 7 * f, Y * 13 * f, 7 * f, 13 * f, o + 20); n += k * val(X * 8 * f, Y * 4 * f, 8 * f, 4 * f, o + 40); k *= 0.55; }
    F[0][i] = a; F[1][i] = b; F[2][i] = n; if (x === W - 1) yield;
  }
  for (let c = 0; c < 3; c++) { const f = F[c], v = Float32Array.from(f).sort(), lo = v[Math.floor(v.length * 0.01)], hi = v[Math.floor(v.length * 0.99)]; for (let i = 0; i < f.length; i++) out[4 * i + c] = 255 * clamp((f[i] - lo) / (hi - lo), 0, 1); yield; }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return (RUM = t);
}
// Lo stesso in tre dimensioni, per nubi in cui si può entrare: R = batuffoli, G = filamenti. Si ripete senza giunte in ogni direzione
let NUV = null;
export function* nuvole(N = 64) {
  if (NUV) return NUV; let s = 11; const G = Float32Array.from({ length: 32768 }, () => (s = (s * 16807) % 2147483647) / 2147483647), out = new Uint8Array(N * N * N * 2), W = [], P = [4, 8, 16, 32];
  for (const p of P) { const a = new Float32Array(N), b = new Int32Array(N), c = new Int32Array(N); for (let i = 0; i < N; i++) { const x = i / N * p, f = x - Math.floor(x); a[i] = f * f * (3 - 2 * f); b[i] = Math.floor(x); c[i] = (b[i] + 1) % p; } W.push([a, b, c, p]); }
  const g = (x, y, z, o) => G[(x + y * 32 + z * 1024 + o * 5003) & 32767];
  for (let z = 0, i = 0; z < N; z++) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 2) {
    let n = 0, m = 0, k = 0.52; for (let o = 0; o < 4; o++) { const [a, b, c] = W[o], X = b[x], x1 = c[x], Y = b[y], y1 = c[y], Z = b[z], z1 = c[z], u = a[x], v = a[y], w = a[z], q = (A, B) => { const e = g(X, A, B, o), f = g(x1, A, B, o); return e + (f - e) * u; }, r0 = q(Y, Z), r1 = q(y1, Z), r2 = q(Y, z1), r3 = q(y1, z1), l = r0 + (r1 - r0) * v, h = r2 + (r3 - r2) * v, t = l + (h - l) * w; n += k * t; m += k * (1 - Math.abs(2 * t - 1)); k *= 0.52; }
    out[i] = 255 * clamp((n - 0.24) / 0.5, 0, 1); out[i + 1] = 255 * clamp((m - 0.3) / 0.6, 0, 1); } yield; }
  const t = new THREE.Data3DTexture(out, N, N, N); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return (NUV = t);
}
export const subito = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
// la Via Lattea sfocata, per il cielo piegato
let SKY = null;
export function liscio(skyTex) {
  if (SKY) return SKY; const im = skyTex.image, cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d'); g.fillRect(0, 0, 512, 256); if (im && im.width) { g.imageSmoothingQuality = 'high'; g.filter = 'blur(1.6px)'; for (const x of [-512, 0, 512]) g.drawImage(im, x, 0, 512, 256); }        // tre copie affiancate: la sfocatura non lascia una giunta
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return (SKY = t);
}

// Il motore comune ai modelli nuovi: quale oggetto è vicino, quanto copre il cielo, e la preparazione della scheda grafica durante il volo (come per i buchi neri: fatta all'arrivo sarebbe uno scatto)
export class Modelli {
  constructor(scene, skyTex) { this.scene = scene; this.skyTex = skyTex; this.items = []; this.mix = 0; this.px = 0; this.attivo = null; this.t = 0; this.v = [1, 0, 0]; this.quality = 'equilibrata'; this.mesh = this.prep = null; this.maglie = []; this.entra = 1; this.ora = 0; this.bagliore = 0.5; this.copre = true; }
  posa(m, ordine) { m.frustumCulled = false; m.renderOrder = ordine; m.visible = false; this.scene.add(m); this.maglie.push(m); return m; }
  mostra(si) { for (const m of this.maglie) m.visible = si; }
  async prepara(R) {
    if (this.mesh || this.prep) return; const q = this.prep = { t: performance.now() }, passo = async (g) => { let r; for (;;) { const t = performance.now(); do r = g.next(); while (!r.done && performance.now() - t < 5); if (r.done) return r.value; await new Promise((y) => setTimeout(y, 0)); if (this.prep !== q) return null; } };
    try {
      for (const g of this.trame()) if (!(await passo(g))) return;
      this._crea(); for (const m of this.maglie) await R.gl.compileAsync(m, R.camera, this.scene);
      const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), s = new THREE.Scene(), prima = R.gl.getRenderTarget(); for (const m of this.maglie) { const c = m.clone(); c.visible = true; s.add(c); } R.gl.setRenderTarget(t); R.gl.render(s, R.camera); R.gl.setRenderTarget(prima); t.dispose();
    } catch (e) { /* si farà all'arrivo */ }
    if (this.prep === q) this.prep = null;
  }
  pronto(era) { return this.px > (era ? 7 : 10); }                            // abbastanza vicino da mostrare i nomi e i tasti nel cartiglio
  trame() { return [rumore()]; }
  rum() { return subito(rumore()); }
  // it.px(D, kpx): quanto è grande sullo schermo ciò che conta (raggio, in pixel). Restituisce l'oggetto da disegnare, o niente
  scegli(view) {
    let best = null; const ln = Math.log, kpx = view.proj[1] * view.height / 2;
    for (const it of this.items) {
      const p = it.place, v = view.da && view.da.t === p ? [-view.da.v[0], -view.da.v[1], -view.da.v[2]] : [p.dpos[0] - view.cam[0], p.dpos[1] - view.cam[1], p.dpos[2] - view.cam[2]], D = Math.hypot(...v), px = it.raggio / D * kpx, mix = smoothstep(ln(it.appare || 0.3), ln((it.appare || 0.3) * 5), ln(px));
      if (!best || mix > best.mix || (mix === best.mix && px > best.px)) best = { it, v, D, px, mix };
    }
    const ora = performance.now(), passo = Math.min(0.1, (ora - this.ora) / 1000) || 0; this.ora = ora; if (this.prep && ora - this.prep.t > 6000) this.prep = null;
    if (best && best.mix > 0 && this.prep) { best = null; this.entra = 0; } else if (this.entra < 1) this.entra = Math.min(1, this.entra + passo / 0.6);
    if (best) best.mix *= this.entra * this.entra * (3 - 2 * this.entra);
    this.mix = best ? best.mix : 0; this.px = best ? best.px : 0; this.attivo = this.mix > 0 ? best.it : null;
    if (!this.attivo) { if (this.mesh) this.mostra(false); return null; }
    this._crea(); this.v = best.v; return best;
  }
}
