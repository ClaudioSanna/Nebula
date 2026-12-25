// Nebulose come volumi: una griglia 3D di gas luminoso, attraversata raggio per raggio (scena A, parsec).
// Da lontano resta lo sprite di deepfield.js; quando la nebulosa occupa abbastanza schermo si scaricano i suoi file (assets/neb/) e il volume prende il suo posto.
// Assi della griglia, come la vede la Terra: x = ovest (destra), y = nord (alto), z = verso di noi.
import * as THREE from 'three';
import { COMMON } from './shaders.js';
import { DEEPSKY } from './deepsky.js';
import { NEB3D } from './nebulae.js';
import * as A from './astro.js';
import { PC, DEG, clamp } from './util.js';

const LY_PC = 1 / 3.26156;
const STEPS = { essenziale: 30, equilibrata: 46, cinema: 64, ultra: 96 };
const KEEP = 4;          // volumi tenuti in memoria
const MAX_DRAW = 3;      // volumi disegnati insieme
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const VERT = /* glsl */ `${COMMON}
in vec3 position;
uniform mat3 uBoxView;   // assi della griglia → spazio della vista
uniform vec3 uRel;       // centro − camera, nello spazio della vista, in semilati
uniform vec3 uCamB;      // camera nella griglia
uniform vec2 uProj;
out vec3 vDir;
void main(){
  vDir = position - uCamB;
  vec3 v = uBoxView * position + uRel;
  gl_Position = vec4(v.xy * uProj, 0.0, -v.z);
}`;
const FRAG = /* glsl */ `${COMMON}
precision highp sampler3D;
in vec3 vDir;
uniform vec3 uCamB;
uniform sampler3D uVol;
uniform sampler2D uPhoto;
uniform float uHasPhoto, uGain, uAbs, uMix, uWarp;
uniform vec3 uExtra;
uniform int uSteps;
uniform vec2 uTra;   // si disegna solo il gas fra queste due distanze (in semilati)
layout(location = 0) out vec4 outColor;
void main(){
  vec3 rd = normalize(vDir);
  vec3 inv = 1.0 / (rd + vec3(equal(rd, vec3(0.0))) * 1e-6);
  vec3 a = (-1.0 - uCamB) * inv, b = (1.0 - uCamB) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, max(lo.y, lo.z)), 0.0), t1 = min(min(hi.x, min(hi.y, hi.z)), uTra.y);
  t0 = max(t0, uTra.x);
  if (t1 <= t0) discard;
  float ds = 2.2 / float(uSteps);
  float t = t0 + ds * hash13(vec3(gl_FragCoord.xy, 1.7));
  // vista dalla parte della Terra la foto si proietta dal punto in cui siamo, così resta nitida e senza strisce radiali;
  // girando attorno si passa alla proiezione parallela e la foto si sfuma, altrimenti ogni dettaglio diventerebbe una riga lungo la profondità
  float front = smoothstep(0.86, 0.985, abs(uCamB.z) / max(length(uCamB), 1e-6)) * smoothstep(0.9, 1.6, abs(uCamB.z));
  vec2 flatUv = (uCamB.xy - rd.xy * uCamB.z / (abs(rd.z) < 1e-3 ? 1e-3 : rd.z)) * 0.5 + 0.5;
  float side = 1.0 - front;
  float lod = 1.6 * sqrt(max(0.0, 1.0 - rd.z * rd.z)) * side;
  vec3 col = vec3(0.0); float T = 1.0;
  for (int i = 0; i < 160; i++){
    if (t >= t1 || T < 0.02) break;
    vec3 q = (uCamB + rd * t) * 0.5 + 0.5;
    vec4 s = texture(uVol, q); s *= s;
    vec3 em; float k;
    if (uHasPhoto > 0.5){ // di lato la foto si increspa con la profondità e il gas si sgrana: niente strisce
      vec2 w = uWarp * vec2(sin(13.0 * q.z + 5.0 * q.y) + sin(23.0 * q.z - 9.0 * q.x + 1.3), sin(15.0 * q.z - 6.0 * q.x + 2.1) + sin(27.0 * q.z + 8.0 * q.y + 0.4));
      vec3 ph = textureLod(uPhoto, mix(q.xy + w * side, flatUv, front), lod).rgb * s.r;
      vec2 eg = abs(q.xy * 2.0 - 1.0); ph *= mix(1.0, smoothstep(1.0, 0.8, max(eg.x, eg.y)), side);
      if (side > 0.01) ph *= mix(1.0, 3.2 * pow(vnoise(q * 34.0) * 0.6 + vnoise(q * 71.0) * 0.4, 2.0) + 0.15, side); em = ph + uExtra * s.a; k = dot(ph, vec3(0.3)) + (uExtra.b > 0.0 ? 0.0 : s.a); }
    else { em = s.rgb; k = s.a; }
    float al = 1.0 - exp(-k * uAbs * ds);
    col += T * em * uGain * ds;
    T *= 1.0 - al;
    t += ds;
  }
  outColor = vec4(col * uMix, (1.0 - T) * uMix);
}`;

// un volume = griglia N³ salvata come immagine: le fette in quadri affiancati, sopra il colore (o la densità), sotto il secondo canale
async function loadGrid(url, N, cols) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
  const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const W = bmp.width, rows = Math.ceil(N / cols), H1 = rows * N;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = bmp.height;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); bmp.close();
  const px = g.getImageData(0, 0, W, cv.height).data, out = new Uint8Array(N * N * N * 4);
  for (let z = 0, o = 0; z < N; z++) {
    const x0 = (z % cols) * N, y0 = Math.floor(z / cols) * N;
    for (let y = N - 1; y >= 0; y--) for (let x = 0; x < N; x++, o += 4) {
      const p = ((y0 + y) * W + x0 + x) * 4, p2 = p + H1 * W * 4;
      out[o] = px[p]; out[o + 1] = px[p + 1]; out[o + 2] = px[p + 2]; out[o + 3] = px[p2 + 1];
    }
  }
  const tex = new THREE.Data3DTexture(out, N, N, N);
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping; tex.unpackAlignment = 4; tex.needsUpdate = true;
  return tex;
}
async function loadPhoto(url) {
  const tex = await new THREE.TextureLoader().loadAsync(url);
  tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  return tex;
}

export class Volumes {
  constructor(scene, field) {
    this.scene = scene; this.field = field; this.quality = 'equilibrata'; this.off = false;
    this.geo = new THREE.BoxGeometry(2, 2, 2);
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
    this.items = NEB3D.map((m) => {
      const d = DEEPSKY.find((e) => e.id === m.id); if (!d) return null;
      const dir = A.raDecToVec(d.eq[0], d.eq[1]), dist = d.dLy * LY_PC;
      const east = unit(cross([0, 0, 1], dir)), north = cross(dir, east), c = Math.cos((m.pa || 0) * DEG), s = Math.sin((m.pa || 0) * DEG);
      const up = [0, 1, 2].map((k) => north[k] * c + east[k] * s), right = [0, 1, 2].map((k) => north[k] * s - east[k] * c);
      const pos = dir.map((x) => x * dist), axes = [right, up, dir.map((x) => -x)]; return { ...m, half: m.halfLy * LY_PC, pos, axes, oggi: { pos, axes }, disco: A.nelDisco(d, dist), state: 'none', used: 0, mix: 0 };
    }).filter(Boolean);
    // chi sta dentro chi: i Pilastri nell'Aquila, Orione e la Testa di Cavallo nell'Anello di Barnard (serve per l'ordine di disegno)
    for (const a of this.items) a.dentro = this.items.filter((b) => b.half < a.half && Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]) < a.half);
  }

  _load(it) {
    it.state = 'loading';
    Promise.all([loadGrid(`./assets/neb/${it.id}.webp`, it.n || 96, it.cols || 10), it.photo ? loadPhoto(`./assets/neb/${it.id}-foto.webp`) : null]).then(([vol, photo]) => {
      it.vol = vol; it.photoTex = photo;
      const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
        uniforms: { uLogFc: { value: 0 }, uBoxView: { value: new THREE.Matrix3() }, uRel: { value: new THREE.Vector3() }, uCamB: { value: new THREE.Vector3() }, uProj: { value: new THREE.Vector2() },
          uVol: { value: vol }, uPhoto: { value: photo || this.black }, uHasPhoto: { value: photo ? 1 : 0 }, uGain: { value: it.gain ?? 1 }, uAbs: { value: it.abs ?? 1 }, uMix: { value: 0 }, uWarp: { value: it.warp ?? 0.075 },
          uExtra: { value: new THREE.Vector3(...(it.extra || [0, 0, 0])) }, uSteps: { value: 46 }, uTra: { value: new THREE.Vector2(0, 1e9) } } });
      const maglia = (m) => { const o = new THREE.Mesh(this.geo, m); o.frustumCulled = false; o.visible = false; this.scene.add(o); return o; };
      it.mesh = maglia(m);
      if (it.dentro.length) { const u = m.uniforms, m2 = m.clone(); m2.uniforms = { ...u, uTra: { value: new THREE.Vector2(0, 1e9) } }; it.davanti = maglia(m2); }     // stessi valori, tranne le distanze
      it.state = 'ready'; it.mix = 0;
    }).catch((e) => { it.state = 'failed'; it.retry = performance.now() + 20000; console.warn('volume non caricato', it.id, e.message); });   // senza rete resta lo sprite
  }
  _drop(it) { this.scene.remove(it.mesh); it.mesh.material.dispose(); if (it.davanti) { this.scene.remove(it.davanti); it.davanti.material.dispose(); it.davanti = null; } it.vol.dispose(); if (it.photoTex) it.photoTex.dispose(); it.mesh = it.vol = it.photoTex = null; it.state = 'none'; }

  // targetId: dove sta andando (o guardando) la navigazione, per scaricare in anticipo
  // luce: 0 di giorno, sotto il cielo azzurro
  update(view, targetId, dt = 0.016, luce = 1) {
    const now = performance.now(), G = A.galassia(view.jd);
    if (G || this.altrove) { this.altrove = !!G; for (const it of this.items) { const o = it.oggi; it.pos = !G ? o.pos : it.disco ? G.gira(o.pos) : o.pos.map((x, i) => x + G.centro[i]); it.axes = G && it.disco ? o.axes.map(G.gira) : o.axes; } }
    const cam = [view.cam[0] / PC, view.cam[1] / PC, view.cam[2] / PC], ready = [];
    for (const it of this.items) {
      const rel = [it.pos[0] - cam[0], it.pos[1] - cam[1], it.pos[2] - cam[2]], r = Math.hypot(...rel);
      const frac = it.half / Math.max(r, 1e-9) * view.proj[1], on = it.on || 0.14;       // diametro, in frazioni dell'altezza dello schermo
      const want = this.off || (it.solo && it.id !== targetId && r < it.half * 1.3) ? 0 : sstep(on * 0.6, on, frac);   // solo: standoci dentro non si disegna sopra a ciò che si sta guardando
      if ((want > 0 || (it.id === targetId && !this.off)) && (it.state === 'none' || (it.state === 'failed' && now > it.retry))) this._load(it);
      it.r = r; it.rel = rel; it.want = want; it.frac = frac;
      if (it.state === 'ready') { it.mesh.visible = false; if (it.davanti) it.davanti.visible = false; if (want > 0 || it.mix > 0) { ready.push(it); it.used = now; } } else it.mix = 0;
    }
    // Se ne disegnano poche insieme, le più grandi sullo schermo. Ognuna si accende e si spegne per gradi (mai di colpo: sparivano entrando nell'Anello di Barnard, o quando ne arrivava una quarta)
    ready.sort((a, b) => b.want * b.frac - a.want * a.frac).forEach((it, i) => { it.mix = clamp(i < MAX_DRAW ? it.want : 0, it.mix - dt / 0.5, it.mix + dt / 0.9); });
    // Dalla più lontana alla più vicina. Se una sta dentro un'altra, di quella grande si disegna prima il gas che sta dietro e poi quello che sta davanti: con un solo disegno per
    // volta, avvicinandosi ai Pilastri tutta la nebulosa Aquila passava da davanti a dietro in un fotogramma
    ready.filter((it) => it.mix > 0.004).forEach((it) => {
      const u = it.mesh.material.uniforms, ax = it.axes, e = view.viewFromEq.elements, h = it.half;
      const toView = (a) => [e[0] * a[0] + e[3] * a[1] + e[6] * a[2], e[1] * a[0] + e[4] * a[1] + e[7] * a[2], e[2] * a[0] + e[5] * a[1] + e[8] * a[2]];
      const X = toView(ax[0]), Y = toView(ax[1]), Z = toView(ax[2]), R = toView(it.rel);
      u.uBoxView.value.set(X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]);
      u.uRel.value.set(R[0] / h, R[1] / h, R[2] / h);
      u.uCamB.value.set(-dot(it.rel, ax[0]) / h, -dot(it.rel, ax[1]) / h, -dot(it.rel, ax[2]) / h);
      u.uProj.value.set(view.proj[0], view.proj[1]);
      u.uSteps.value = Math.round((STEPS[this.quality] || 46) * (it.id === targetId || targetId === undefined ? 1 : 0.6));   // quelle di contorno costano meno
      u.uMix.value = it.mix * luce * (it.wide ? 1 - 0.7 * sstep(1.0, 0.12, it.r / h) : 1);   // dentro una nebulosa grande la luce si attenua, così si vede ciò che contiene
      const posto = (r) => 5 - Math.min(r, 1e6) * 1e-7, d = it.dentro.filter((x) => x.mix > 0.004).sort((x, y) => y.mix * y.frac - x.mix * x.frac)[0], R1 = d ? d.r : it.r;
      it.mesh.renderOrder = posto(R1 * (d ? 1.0001 : 1)); it.mesh.visible = true; u.uTra.value.set(d ? R1 / h : 0, 1e9);
      if (d) { it.davanti.visible = true; it.davanti.renderOrder = posto(R1 * 0.9999); it.davanti.material.uniforms.uTra.value.set(0, R1 / h); }
    });
    for (const it of this.items) this.field.setGlow(it.id, 1 - it.mix);
    const kept = this.items.filter((i) => i.state === 'ready');
    if (kept.length > KEEP) { kept.sort((a, b) => a.used - b.used); const old = kept.find((i) => !i.mesh.visible && i.id !== targetId); if (old) this._drop(old); }
  }
}
