// Disegno dei corpi del Sistema Solare (passaggio B): sfere ray-traced, aloni, orbite, fasce, marcatori.
import * as THREE from 'three';
import * as S from './shaders.js';
import { AU, DEG, TAU, mulberry32, clamp, smoothstep, vsub, vlen } from './util.js';
import { GM_SUN, warpVec, warpR } from './world.js';
import * as A from './astro.js';

const ONE = THREE.OneFactor, ONEMINUS = THREE.OneMinusSrcAlphaFactor;

function matRaw(vs, fs, uniforms, blend = 'premult', extra = {}) {
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3,
    vertexShader: vs, fragmentShader: fs, uniforms,
    transparent: true, depthTest: true, depthWrite: false, side: THREE.DoubleSide,
    ...extra,
  });
  if (blend === 'premult') { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = ONE; m.blendDst = ONEMINUS; m.blendSrcAlpha = ONE; m.blendDstAlpha = ONEMINUS; }
  else if (blend === 'add') { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = ONE; m.blendDst = ONE; m.blendSrcAlpha = ONE; m.blendDstAlpha = ONE; }
  return m;
}

const quadGeo = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('aCorner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
  return g;
})();

// ----------------------------------------------------------------------------------------- texture
// nomi dei file che non seguono la regola «chiave.jpg» (evita richieste a vuoto)
const TEX_FILES = { earth: 'earth.png', jupiter: 'jupiter_hi.jpg' };
export class TextureBank {
  constructor(renderer, base = './assets/tex/') {
    this.r = renderer; this.base = base; this.map = new Map(); this.loader = new THREE.TextureLoader();
    this.gray = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    this.gray.needsUpdate = true;
    this.quality = 1;
  }
  get(key, srgb = true) {
    if (!key) return null;
    if (this.map.has(key)) return this.map.get(key).tex;
    const rec = { tex: this.gray, ready: false };
    this.map.set(key, rec);
    const tryLoad = (names) => {
      const name = names.shift();
      if (!name) return;
      this.loader.load(this.base + name, (t) => {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
        t.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy());
        t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
        t.needsUpdate = true;
        rec.tex = t; rec.ready = true;
        for (const f of rec.waiters || []) f(t);
      }, undefined, () => tryLoad(names));
    };
    tryLoad(TEX_FILES[key] ? [TEX_FILES[key]] : [`${key}.jpg`, `${key}.png`, `${key}_hi.jpg`]);
    return rec.tex;
  }
  isReady(key) { const r = this.map.get(key); return !!(r && r.ready); }
}

// anelli di Saturno: profilo radiale procedurale (C, B, Cassini, A, Encke), in una texture 2048×1
function makeRingTexture(kind = 'saturn') {
  const W = 2048, data = new Uint8Array(W * 4);
  const rin = 74500, rout = 140300;
  const rnd = mulberry32(5);
  for (let i = 0; i < W; i++) {
    const r = rin + (rout - rin) * (i / (W - 1));
    let a = 0, c = [0.78, 0.7, 0.58];
    if (r < 92000) { a = 0.12 + 0.12 * (r - rin) / (92000 - rin); c = [0.5, 0.45, 0.4]; }          // anello C, debole
    else if (r < 117580) { const t = (r - 92000) / (117580 - 92000); a = 0.62 + 0.3 * Math.sin(t * 3.14159) + 0.08 * (rnd() - 0.5); c = [0.82, 0.72, 0.58]; } // anello B
    else if (r < 122170) { a = 0.07 + 0.05 * rnd(); c = [0.55, 0.5, 0.45]; }                        // divisione di Cassini
    else if (r < 136775) { a = 0.48 + 0.1 * (rnd() - 0.5); c = [0.74, 0.68, 0.58]; if (Math.abs(r - 133589) < 220) a *= 0.1; if (Math.abs(r - 136490) < 100) a *= 0.3; } // anello A + Encke
    else if (r > 139800 && r < 140800) { a = 0.35; c = [0.7, 0.66, 0.6]; }                           // anello F
    else a = 0;
    // sottile struttura di bande
    const band = 0.9 + 0.1 * Math.sin(r / 380) * Math.sin(r / 1130 + 1.3);
    a = clamp(a * band, 0, 1);
    // bordi morbidi
    const edge = Math.min(smoothstep(rin, rin + 600, r), 1 - smoothstep(rout - 300, rout, r));
    data[4 * i] = Math.round(Math.pow(c[0], 2.2) * 255); data[4 * i + 1] = Math.round(Math.pow(c[1], 2.2) * 255); data[4 * i + 2] = Math.round(Math.pow(c[2], 2.2) * 255);
    data[4 * i + 3] = Math.round(a * edge * 255);
  }
  const t = new THREE.DataTexture(data, W, 1, THREE.RGBAFormat);
  t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  return t;
}

// ----------------------------------------------------------------------------------------- orbite
class OrbitLine {
  constructor(maxSeg = 420) {
    this.max = maxSeg;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('aCorner', new THREE.BufferAttribute(new Float32Array([0, -1, 1, -1, 1, 1, 0, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aA = new THREE.InstancedBufferAttribute(new Float32Array(maxSeg * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aB = new THREE.InstancedBufferAttribute(new Float32Array(maxSeg * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aU = new THREE.InstancedBufferAttribute(new Float32Array(maxSeg * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aA', this.aA); g.setAttribute('aB', this.aB); g.setAttribute('aU', this.aU);
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
    this.uniforms = {
      uLogFc: { value: 0 }, uProj: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() }, uWidth: { value: 1.5 }, uNear: { value: 1e-3 },
      uColor: { value: new THREE.Vector4(1, 1, 1, 0.5) }, uFade: { value: new THREE.Vector2(1, 0.2) },
    };
    this.mesh = new THREE.Mesh(g, matRaw(S.LINE_VERT, S.LINE_FRAG, this.uniforms, 'premult', { depthWrite: false }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.geo = g;
  }
}

// ----------------------------------------------------------------------------------------- fasce di punti
function beltElements(kind, n, seed) {
  const rnd = mulberry32(seed);
  const el0 = new Float32Array(n * 4), el1 = new Float32Array(n * 4);
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  for (let k = 0; k < n; k++) {
    let a, e, inc, size = 1.2, tint = rnd();
    if (kind === 'main') {
      // fascia principale con le lacune di Kirkwood
      for (;;) {
        a = 2.05 + rnd() * 1.3;
        const gaps = [[2.5, 0.025], [2.82, 0.02], [2.95, 0.02], [3.27, 0.03], [2.065, 0.015]];
        let ok = true; for (const [c, w] of gaps) if (Math.abs(a - c) < w) ok = false;
        if (ok) break;
      }
      e = Math.min(0.35, Math.abs(gauss()) * 0.09 + 0.02);
      inc = Math.abs(gauss()) * 8 * DEG;
    } else if (kind === 'kuiper') {
      const r = rnd();
      if (r < 0.2) { a = 39.4 + gauss() * 0.25; e = 0.2 + gauss() * 0.04; inc = Math.abs(gauss()) * 12 * DEG; }          // plutini
      else if (r < 0.75) { a = 42 + rnd() * 6.5; e = Math.abs(gauss()) * 0.06; inc = Math.abs(gauss()) * 6 * DEG; }        // classica
      else { a = 50 + Math.pow(rnd(), 2) * 90; e = 0.1 + rnd() * 0.4; inc = Math.abs(gauss()) * 17 * DEG; }                // disco diffuso
      size = 1.1;
    } else if (kind === 'oort') {
      a = (2000 + Math.pow(rnd(), 2.2) * 98000);
      e = 0; inc = Math.acos(1 - 2 * rnd()); size = 1.0;
    } else if (kind === 'trojan') {
      a = 5.2 + gauss() * 0.12; e = Math.abs(gauss()) * 0.06; inc = Math.abs(gauss()) * 12 * DEG; size = 1.3;
    }
    const Om = rnd() * TAU, w = rnd() * TAU;
    let M0 = rnd() * TAU;
    if (kind === 'trojan') {
      // longitudine media vicina a quella di Giove ± 60°, con librazione
      const LJ = 34.3964 * DEG, lead = (k % 2 ? 1 : -1) * (Math.PI / 3) + gauss() * 0.22;
      const Lm = LJ + lead;           // longitudine media del troiano
      M0 = ((Lm - Om - w) % TAU + TAU) % TAU;
    }
    el0[4 * k] = a * AU; el0[4 * k + 1] = e; el0[4 * k + 2] = inc; el0[4 * k + 3] = Om;
    el1[4 * k] = w; el1[4 * k + 1] = M0; el1[4 * k + 2] = size; el1[4 * k + 3] = tint;
  }
  return { el0, el1 };
}

class Belt {
  constructor(kind, n, seed, color, gain, size) {
    this.kind = kind;
    const { el0, el1 } = beltElements(kind, n, seed);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aEl0', new THREE.BufferAttribute(el0, 4));
    g.setAttribute('aEl1', new THREE.BufferAttribute(el1, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
    this.uniforms = {
      uLogFc: { value: 0 }, uCamRel: { value: new THREE.Vector3() }, uViewFromEq: { value: new THREE.Matrix3() }, uProj: { value: new THREE.Vector2() },
      uDays: { value: 0 }, uPix: { value: 1 }, uMaxPoint: { value: 64 }, uMu: { value: GM_SUN }, uWarp: { value: 1 }, uGain: { value: gain },
      uColor: { value: new THREE.Color(color[0], color[1], color[2]) }, uPeri0: { value: AU },
    };
    this.mesh = new THREE.Points(g, matRaw(S.BELT_VERT, S.BELT_FRAG, this.uniforms, 'add'));
    this.mesh.frustumCulled = false;
  }
}

// ----------------------------------------------------------------------------------------- il renderer dei corpi
export class BodyRenderer {
  constructor(glRenderer, scene, world) {
    this.gl = glRenderer; this.scene = scene; this.world = world;
    this.tex = new TextureBank(glRenderer);
    this.ringTex = makeRingTexture();
    this.meshes = new Map();
    this.glows = new Map();
    this.orbits = new Map();
    this.belts = {};
    this.items = [];                      // elementi visibili per etichette e selezione
    this.showOrbits = true; this.showBelts = true; this.showMarkers = true;
    this.maxPoint = 64;
    this.pix = 1;
    this.logFc = 0;
    this._v = new THREE.Vector3();

    // marcatori
    const MAXM = 600;
    this.markGeo = new THREE.BufferGeometry();
    this.mPos = new THREE.BufferAttribute(new Float32Array(MAXM * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.mCol = new THREE.BufferAttribute(new Float32Array(MAXM * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.mKind = new THREE.BufferAttribute(new Float32Array(MAXM), 1).setUsage(THREE.DynamicDrawUsage);
    this.mAlpha = new THREE.BufferAttribute(new Float32Array(MAXM), 1).setUsage(THREE.DynamicDrawUsage);     // opacità del marcatore (il colore è già premoltiplicato)
    this.markGeo.setAttribute('aPos', this.mPos); this.markGeo.setAttribute('aCol', this.mCol); this.markGeo.setAttribute('aKind', this.mKind); this.markGeo.setAttribute('aAlpha', this.mAlpha);
    this.markGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXM * 3), 3));
    this.markGeo.setDrawRange(0, 0);
    this.markGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
    this.markU = { uLogFc: { value: 0 }, uProj: { value: new THREE.Vector2() }, uPix: { value: 1 } };
    this.markers = new THREE.Points(this.markGeo, matRaw(S.MARK_VERT, S.MARK_FRAG, this.markU, 'premult', { depthTest: false }));
    this.markers.frustumCulled = false; this.markers.renderOrder = 1e6;
    scene.add(this.markers);

    // fasce
    const specs = { main: [28000, 3, 0x5, [0.78, 0.7, 0.58], 0.16], kuiper: [26000, 7, 0x7, [0.6, 0.72, 0.85], 0.22], oort: [14000, 11, 0x9, [0.55, 0.62, 0.8], 0.14], trojan: [4000, 13, 0xb, [0.75, 0.68, 0.55], 0.30] };
    for (const [k, [n, seed, , col, gain]] of Object.entries(specs)) {
      const b = new Belt(k, n, seed, col, gain);
      this.belts[k] = b; scene.add(b.mesh);
    }

    // aloni delle stelle (una per ogni stella che ha un corpo nel mondo: il Sole, le stelle scelte, quelle dei sistemi extrasolari)
    this.glowPool = new Map();
    this.sunIndex = -1;                   // indice del Sole nel campo stellare (lo imposta l'app)
    this.starSkips = [];
  }

  _glowFor(id) {
    let g = this.glowPool.get(id);
    if (!g) { g = this._makeGlow(); this.scene.add(g.mesh); this.glowPool.set(id, g); }
    return g;
  }

  _makeGlow() {
    const uniforms = { uLogFc: { value: 0 }, uC: { value: new THREE.Vector3() }, uSize: { value: 1 }, uProj: { value: new THREE.Vector2() }, uColor: { value: new THREE.Color(1, 0.8, 0.5) }, uIntensity: { value: 1 }, uCore: { value: 0.1 } };
    const mesh = new THREE.Mesh(quadGeo, matRaw(S.GLOW_VERT, S.GLOW_FRAG, uniforms, 'add'));
    mesh.frustumCulled = false; mesh.visible = false;
    return { mesh, uniforms };
  }

  _meshFor(b) {
    let rec = this.meshes.get(b.id);
    if (rec) return rec;
    const a = b.app;
    const uniforms = {
      uLogFc: { value: 0 }, uProj: { value: new THREE.Vector2() },
      uC: { value: new THREE.Vector3() }, uR: { value: 1 }, uFlat: { value: 1 }, uRot: { value: new THREE.Matrix3() }, uExtR: { value: 1 },
      uSunC: { value: new THREE.Vector3() }, uSunR: { value: 1 }, uKind: { value: a.kind }, uTex: { value: this.tex.gray }, uTex2: { value: this.tex.gray }, uHasTex: { value: 0 },
      uColA: { value: new THREE.Color(...(a.colA || [0.5, 0.5, 0.5])) }, uColB: { value: new THREE.Color(...(a.colB || [0.7, 0.7, 0.7])) }, uColC: { value: new THREE.Color(...(a.colC || [0.4, 0.4, 0.4])) },
      uParam: { value: new THREE.Vector4(1, a.crat ?? 1, a.seed ?? 1, 0) },
      uAtmCol: { value: new THREE.Color(...(a.atm ? a.atm.slice(0, 3) : [0, 0, 0])) },
      uAtmH: { value: new THREE.Vector3(a.atm ? a.atm[3] : 0, a.atm ? a.atm[4] : 0, 0) },
      uRingIn: { value: a.ring ? a.ring.in : 0 }, uRingOut: { value: a.ring ? a.ring.out : 0 }, uRingTex: { value: this.ringTex },
      uOcc: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
      uStarT: { value: a.T || 5772 }, uStarL: { value: a.L || 1 }, uOpacity: { value: 1 }, uClouds: { value: a.clouds || 0 },
    };
    const mat = matRaw(S.BODY_VERT, S.BODY_FRAG, uniforms, 'premult', { depthWrite: true, depthTest: true });
    const mesh = new THREE.Mesh(quadGeo, mat);
    mesh.frustumCulled = false; mesh.visible = false;
    this.scene.add(mesh);
    rec = { mesh, uniforms };
    this.meshes.set(b.id, rec);
    return rec;
  }

  _orbitFor(b) {
    let o = this.orbits.get(b.id);
    if (!o) { o = new OrbitLine(); this.scene.add(o.mesh); this.orbits.set(b.id, o); }
    return o;
  }

  // ------------------------------------------------------------------------------------- aggiornamento per fotogramma
  // view: { cam (array doppia), right, up, back (array), proj:[px,py], width, height (pixel), fov, near, far, jd }
  update(view, opts = {}) {
    const w = this.world, items = [];
    this.items = items;
    const cam = view.cam;
    const R = view.right, U = view.up, Bk = view.back;
    const toView = (v) => [
      (v[0] - cam[0]) * R[0] + (v[1] - cam[1]) * R[1] + (v[2] - cam[2]) * R[2],
      (v[0] - cam[0]) * U[0] + (v[1] - cam[1]) * U[1] + (v[2] - cam[2]) * U[2],
      (v[0] - cam[0]) * Bk[0] + (v[1] - cam[1]) * Bk[1] + (v[2] - cam[2]) * Bk[2],
    ];
    // con il telo di gravità acceso i corpi scendono nei pozzi: luce e ombre si calcolano come se fossero ancora sul piano
    const G = opts.gravity && opts.gravity.on ? opts.gravity : null;
    const toViewFrom = (o, b) => (G ? toView([b.dpos[0] + o.dposFlat[0] - b.dposFlat[0], b.dpos[1] + o.dposFlat[1] - b.dposFlat[1], b.dpos[2] + o.dposFlat[2] - b.dposFlat[2]]) : toView(o.dpos));
    const halfH = view.height / 2;
    const pxPerRad = view.proj[1] * halfH;     // px per unità di tan
    this.logFc = 2 / Math.log2(view.far + 1);
    const sun = w.sun, sunV = toView(sun.dpos);
    const draw = [];
    const markers = [];
    const mixT = w.mix;

    for (const b of w.bodies) {
      const c = toView(b.dpos);
      const d = Math.hypot(c[0], c[1], c[2]);
      const Rd = b.drad;
      const ringOut = b.app.ring ? b.app.ring.out / b.R : 1;
      const atmExt = b.app.atm ? 1 + Math.max(0.03, b.app.atm[3] * 8) : 1;
      const extR = Rd * Math.max(ringOut * 1.01, atmExt, 1.01);
      const rpx = (Rd / Math.max(d, 1e-9)) * pxPerRad;   // raggio apparente in pixel (approssimato)
      // schermo
      const ndcX = c[2] < 0 ? c[0] * view.proj[0] / -c[2] : 9, ndcY = c[2] < 0 ? c[1] * view.proj[1] / -c[2] : 9;
      const inFront = c[2] < 0;
      const sx = (ndcX * 0.5 + 0.5) * view.width, sy = (0.5 - ndcY * 0.5) * view.height;
      const item = { body: b, d, rpx, sx, sy, front: inFront, c, onscreen: inFront && Math.abs(ndcX) < 1.15 && Math.abs(ndcY) < 1.15 };
      items.push(item);
      b.screen = item;

      // sfera: solo se abbastanza grande o se la camera è vicina
      const big = b.kind !== 'probe' && (rpx > 0.7 || d < extR * 1.6);
      const rec = this._meshFor(b);
      const near = d < extR * 1.6;
      const visible = big && (inFront ? (Math.abs(ndcX) < 1.0 + (extR / d) * view.proj[1] + 0.2 && Math.abs(ndcY) < 1.0 + (extR / d) * view.proj[1] + 0.2) : near);
      if (visible && b.visible && b.active !== false) {
        const u = rec.uniforms;
        u.uLogFc.value = this.logFc; u.uProj.value.set(view.proj[0], view.proj[1]);
        u.uC.value.set(c[0], c[1], c[2]); u.uR.value = Rd; u.uFlat.value = b.flat; u.uExtR.value = extR;
        // rotazione corpo → vista: V·M dove V righe = right, up, back
        const M = b.rotM;
        const m3 = u.uRot.value;
        // colonne j di M (assi del corpo in equatoriale) trasformate in vista
        const col = (j) => [R[0] * M[0][j] + R[1] * M[1][j] + R[2] * M[2][j], U[0] * M[0][j] + U[1] * M[1][j] + U[2] * M[2][j], Bk[0] * M[0][j] + Bk[1] * M[1][j] + Bk[2] * M[2][j]];
        const c0 = col(0), c1 = col(1), c2 = col(2);
        m3.set(c0[0], c1[0], c2[0], c0[1], c1[1], c2[1], c0[2], c1[2], c2[2]);
        if (b.app.ring) { u.uRingIn.value = b.app.ring.in * b.k; u.uRingOut.value = b.app.ring.out * b.k; }
        const lamp = b.root && b.root.kind === 'star' ? b.root : sun;       // la stella che illumina il corpo
        const lampV = G ? toViewFrom(lamp, b) : (lamp === sun ? sunV : toView(lamp.dpos));
        u.uSunC.value.set(lampV[0], lampV[1], lampV[2]); u.uSunR.value = lamp.drad;
        u.uParam.value.w = view.jd * 86400 - 2451545 * 86400;
        // texture
        const tk = b.app.tex;
        if (tk) { const t = this.tex.get(tk, b.app.kind !== 4); u.uTex.value = t; u.uHasTex.value = this.tex.isReady(tk) ? 1 : 0; }
        // occultatori: corpi dello stesso sistema
        let oi = 0;
        const occ = u.uOcc.value;
        for (let i = 0; i < 4; i++) occ[i].set(0, 0, 0, 0);
        if (b.kind !== 'star') {
          const sys = b.system;
          const cands = [];
          const push = (o) => { if (o !== b && o.R > 0) cands.push(o); };
          if (b.parent && b.parent.kind !== 'star') push(b.parent);
          for (const ch of b.children) push(ch);
          if (b.parent) for (const sb of b.parent.children) push(sb);
          const withD = cands.map((o) => { const cv = toViewFrom(o, b); return { o, cv, s: o.drad / Math.max(1, Math.hypot(cv[0] - c[0], cv[1] - c[1], cv[2] - c[2])) }; }).sort((p, q) => q.s - p.s).slice(0, 4);
          for (const { o, cv } of withD) { occ[oi++].set(cv[0], cv[1], cv[2], o.drad); }
        }
        draw.push({ b, rec, d });
      } else rec.mesh.visible = false;

      // marcatore
      if (this.showMarkers && inFront && b.visible && b.active !== false && b.importance <= 9) {
        const ms = b.kind === 'star' ? 7 : (b.kind === 'planet' ? 5.5 : (b.kind === 'moon' ? 4 : (b.kind === 'probe' ? 6 : 4.5)));
        const mk = b.kind === 'probe' ? 3 : (b.kind === 'asteroid' || b.kind === 'comet' || b.kind === 'interstellar' ? 0 : 1);
        let fade = (1 - smoothstep(3, 9, rpx)) * (opts.markFade ? opts.markFade(b.importance) : 1);
        // un satellite vicinissimo al suo pianeta (visto da lontano) non ha un marcatore suo: i cerchietti si impilerebbero in una riga che lampeggia
        if (b.sat && b.parent && b.parent.screen && b.parent.screen.front) fade *= smoothstep(8, 14, Math.hypot(sx - b.parent.screen.sx, sy - b.parent.screen.sy));
        if (fade > 0.02 && Math.abs(ndcX) < 1.1 && Math.abs(ndcY) < 1.1) markers.push({ c, col: b.markerColor, size: ms, kind: mk, a: fade * (b.markerAlpha ?? 1) * (b.kind === 'star' && b.id !== 'sun' ? 1 - (opts.dayDim || 0) : 1), b, sx, sy, d });     // di giorno le stelle (diverse dal Sole) si spengono
      }
    }

    // i marcatori non hanno test di profondità: quelli dei corpi che stanno dietro a una sfera (la Terra davanti a Saturno e alle sue lune)
    // non devono comparire sopra il disco; vicino al bordo si spengono con gradualità
    if (markers.length) {
      const occ = items.filter((it) => it.front && it.rpx > 2 && it.body.kind !== 'probe' && it.body.visible && it.body.active !== false);
      if (occ.length) for (const m of markers) {
        for (const o of occ) {
          if (o.body === m.b || o.d >= m.d) continue;
          const dist = Math.hypot(m.sx - o.sx, m.sy - o.sy);
          if (dist < o.rpx + 2) m.a *= smoothstep(o.rpx * 0.92, o.rpx + 2, dist);
        }
      }
    }

    // ordina da lontano a vicino
    draw.sort((p, q) => q.d - p.d);
    let ro = 10;
    for (const { b, rec } of draw) { rec.mesh.visible = true; rec.mesh.renderOrder = ro++; }
    this._updateGlows(view, toView, sunV, G);
    this._updateMarkers(view, markers);
    this._updateOrbits(view, toView, opts);
    this._updateGravityGrid(view, toView, opts);
    this._updateBelts(view, sunV, opts);
  }

  // aloni delle stelle. Da lontano una stella è solo il suo punto nel campo stellare; avvicinandosi, il punto svanisce
  // e prende il suo posto l'alone con il disco (dissolvenza incrociata, senza salti)
  _updateGlows(view, toView, sunV, G) {
    const w = this.world;
    for (const g of this.glowPool.values()) g.mesh.visible = false;
    const skips = [];
    let glare = 0;                                              // quanto una stella vicina riempie lo schermo (0..1): il bagliore del bloom si attenua
    for (const s of w.stars) {
      if (s.visible === false || s.active === false) continue;
      const c = s === w.sun ? sunV : toView(s.dpos);
      if (c[2] >= 0) continue;
      const d = Math.hypot(c[0], c[1], c[2]);
      const ang = s.drad / d;                                   // raggio angolare
      // con il telo acceso la stella scende nel pozzo: il suo punto del catalogo resterebbe sul piano, quindi da lontano la disegna l'alone
      const body = Math.max(smoothstep(0.0006, 0.005, ang), G ? G.g : 0);
      const idx = s === w.sun ? this.sunIndex : s.hyg;
      if (idx !== undefined && idx >= 0 && body > 0) skips.push({ i: idx, keep: 1 - body });
      if (body <= 0.003) continue;
      glare = Math.max(glare, smoothstep(0.003, 0.03, ang));
      const g = this._glowFor(s.id);
      const size = Math.max(s.drad * 3.0, d * (G ? 0.03 : 0.012));
      const closeFade = smoothstep(1.03, 3.0, d / s.drad);     // da vicino l'alone lascia vedere la superficie
      const col = s.color || [1, 0.85, 0.6];
      g.uniforms.uLogFc.value = this.logFc; g.uniforms.uProj.value.set(view.proj[0], view.proj[1]);
      g.uniforms.uC.value.set(c[0], c[1], c[2]); g.uniforms.uSize.value = size;
      g.uniforms.uColor.value.setRGB(col[0], col[1], col[2]);
      g.uniforms.uIntensity.value = 0.85 * closeFade * body;
      g.mesh.visible = g.uniforms.uIntensity.value > 0.01; g.mesh.renderOrder = 5;
    }
    skips.sort((a, b) => a.keep - b.keep);                     // lo shader ne ha quattro posti: prima le stelle più vicine
    this.starSkips = skips;
    this.glare = glare;
  }

  _updateMarkers(view, list) {
    const n = Math.min(list.length, this.mPos.count);
    for (let i = 0; i < n; i++) {
      const m = list[i];
      this.mPos.setXYZ(i, m.c[0], m.c[1], m.c[2]);
      this.mCol.setXYZW(i, m.col[0] * m.a, m.col[1] * m.a, m.col[2] * m.a, m.size);
      this.mKind.setX(i, m.kind); this.mAlpha.setX(i, Math.min(1, m.a));
    }
    this.mPos.needsUpdate = this.mCol.needsUpdate = this.mKind.needsUpdate = this.mAlpha.needsUpdate = true;
    this.markGeo.setDrawRange(0, n);
    this.markU.uProj.value.set(view.proj[0], view.proj[1]); this.markU.uPix.value = this.pix; this.markU.uLogFc.value = this.logFc;
  }

  _updateOrbits(view, toView, opts) {
    const w = this.world;
    for (const o of this.orbits.values()) o.mesh.visible = false;
    if (!this.showOrbits) return;
    const cam = view.cam;
    for (const b of w.bodies) {
      if (!b.parent || !b.visible || b.active === false) continue;
      // livelli: 1 pianeti · 2 pianeti nani e satelliti · 3 piccoli corpi e sonde (solo se scelti o se il livello 3 è acceso)
      const lvl = b.sat ? 2 : (b.kind === 'planet' ? 1 : (b.kind === 'dwarf' ? 2 : 3));
      const forced = b.forceOrbit || (opts.orbitIds && opts.orbitIds.has(b.id));
      if ((opts.orbitLevel ?? 2) < lvl && !forced) continue;
      // un'orbita attorno al genitore: lunghezza apparente
      const parentD = Math.hypot(...toView(b.parent.dpos));
      const orbR = vlen(b.rel) * (b.sat ? b.k : 1);
      const rpxOrb = orbR / Math.max(parentD, 1e-9) * view.proj[1] * view.height / 2;
      if (rpxOrb < 3) continue;
      // se la camera è molto più vicina al genitore del raggio dell'orbita, la linea la circonda e diventa solo rumore: si spegne
      const inside = (forced ? 1 : 1 - smoothstep(1.2, 3.5, orbR / Math.max(parentD, 1e-9))) * smoothstep(3, 9, rpxOrb);
      if (inside < 0.02) continue;
      const orb = this.world.orbitOf(b, view.jd);
      if (!orb || !isFinite(orb.p) || orb.p <= 0) continue;
      const pts = A.orbitPoints(orb, b.sat ? 120 : 220, 40);
      const rec = this._orbitFor(b);
      const n = pts.points.length - 1;
      const aA = rec.aA.array, aB = rec.aB.array, aU = rec.aU.array;
      const base = b.parent;
      const gs = opts.gravity && opts.gravity.on ? opts.gravity.sys.get(opts.gravity.sysOf(b, w)) : null;
      // posizioni di visualizzazione dei punti
      const disp = pts.points.map((p) => {
        let q;
        if (b.sat) q = [base.dposFlat[0] + p[0] * b.k, base.dposFlat[1] + p[1] * b.k, base.dposFlat[2] + p[2] * b.k];
        else q = warpVec([base.tpos[0] + p[0], base.tpos[1] + p[1], base.tpos[2] + p[2]], w.mix);
        return gs ? opts.gravity.point(gs, q) : q;
      });
      // u: 0 sul corpo, cresce all'indietro
      const nu0 = orb.nu;
      const us = pts.nus.map((nu) => { let d = nu0 - nu; d = ((d % TAU) + TAU) % TAU; return d / TAU; });
      const vv = disp.map(toView);
      let k = 0;
      for (let i = 0; i < n && k < rec.max; i++, k++) {
        aA[3 * k] = vv[i][0]; aA[3 * k + 1] = vv[i][1]; aA[3 * k + 2] = vv[i][2];
        aB[3 * k] = vv[i + 1][0]; aB[3 * k + 1] = vv[i + 1][1]; aB[3 * k + 2] = vv[i + 1][2];
        let ua = us[i], ub = us[i + 1];
        // il passaggio da u≈1 a u≈0 avviene sul corpo: tiene la coerenza dell'ultimo segmento
        if (ub < ua - 0.5) ub = 1.0;
        aU[2 * k] = ua; aU[2 * k + 1] = ub;
      }
      rec.aA.needsUpdate = rec.aB.needsUpdate = rec.aU.needsUpdate = true;
      rec.geo.instanceCount = k;
      const u = rec.uniforms;
      u.uLogFc.value = this.logFc; u.uProj.value.set(view.proj[0], view.proj[1]); u.uRes.value.set(view.width * this.pix, view.height * this.pix);
      u.uNear.value = view.near; u.uWidth.value = (b.sat ? 1.1 : 1.35) * this.pix;
      const col = b.markerColor;
      const aOrb = (opts.orbitAlpha ?? 0.5) * (b.sat ? 0.8 : 1) * (forced ? 1.5 : 1) * inside;
      u.uColor.value.set(col[0] * 0.8 + 0.2, col[1] * 0.8 + 0.2, col[2] * 0.8 + 0.2, aOrb);
      u.uFade.value.set(1.0, 0.12);
      rec.mesh.visible = true; rec.mesh.renderOrder = 4;
    }
  }

  // il telo di gravità: una griglia sul piano del sistema che scende nei pozzi (due livelli che si dissolvono l'uno nell'altro con lo zoom)
  _updateGravityGrid(view, toView, opts) {
    const G = opts.gravity;
    if (!this.gridLines) { this.gridLines = [new OrbitLine(4200), new OrbitLine(4200)]; for (const l of this.gridLines) this.scene.add(l.mesh); }
    for (const l of this.gridLines) l.mesh.visible = false;
    if (!G || !G.on) return;
    const w = this.world;
    const tgt = opts.gravTarget || w.sun;
    const s = G.sys.get(G.sysOf(tgt, w));
    if (!s) return;
    const st = s.star.dposFlat, n = s.n, e1 = s.e1, e2 = s.e2;
    const rel = [tgt.dposFlat[0] - st[0], tgt.dposFlat[1] - st[1], tgt.dposFlat[2] - st[2]];
    const u0 = rel[0] * e1[0] + rel[1] * e1[1] + rel[2] * e1[2], v0 = rel[0] * e2[0] + rel[1] * e2[1] + rel[2] * e2[2];
    const D = Math.max(opts.gravDist || 1, 1);
    const NL = 44, step0 = D / 6;
    const lg = Math.log2(Math.max(step0, 1e-3)), k = Math.floor(lg), f = lg - k;
    for (let lev = 0; lev < 2; lev++) {
      const step = Math.pow(2, k + lev);
      const lvA = lev === 0 ? 1 - f : f;
      if (lvA < 0.02) continue;
      const iu = Math.round(u0 / step), iv = Math.round(v0 / step);
      const H = NL / 2 * step;
      const vert = new Array((NL + 1) * (NL + 1)), al = new Float32Array((NL + 1) * (NL + 1));
      for (let j = 0; j <= NL; j++) for (let i = 0; i <= NL; i++) {
        const uu = (iu + i - NL / 2) * step, vv = (iv + j - NL / 2) * step;
        const p = [st[0] + e1[0] * uu + e2[0] * vv, st[1] + e1[1] * uu + e2[1] * vv, st[2] + e1[2] * uu + e2[2] * vv];
        const h = G.depth(s, p);
        const q = toView([p[0] - n[0] * G.g * h, p[1] - n[1] * G.g * h, p[2] - n[2] * G.g * h]);
        const ix = j * (NL + 1) + i;
        vert[ix] = q;
        const rr = Math.hypot(uu - u0, vv - v0) / H;
        al[ix] = lvA * (1 - smoothstep(0.5, 1.0, rr)) * (0.55 + 0.9 * Math.min(1, h / Math.max(s.depthMax * 0.25, 1)));
      }
      const rec = this.gridLines[lev], aA = rec.aA.array, aB = rec.aB.array, aU = rec.aU.array;
      let c = 0;
      const seg = (ia, ib) => {
        const a = vert[ia], b = vert[ib];
        aA[3 * c] = a[0]; aA[3 * c + 1] = a[1]; aA[3 * c + 2] = a[2];
        aB[3 * c] = b[0]; aB[3 * c + 1] = b[1]; aB[3 * c + 2] = b[2];
        aU[2 * c] = al[ia]; aU[2 * c + 1] = al[ib]; c++;
      };
      for (let j = 0; j <= NL; j++) for (let i = 0; i < NL; i++) { seg(j * (NL + 1) + i, j * (NL + 1) + i + 1); seg(i * (NL + 1) + j, (i + 1) * (NL + 1) + j); }
      rec.aA.needsUpdate = rec.aB.needsUpdate = rec.aU.needsUpdate = true;
      rec.geo.instanceCount = c;
      const u = rec.uniforms;
      u.uLogFc.value = this.logFc; u.uProj.value.set(view.proj[0], view.proj[1]); u.uRes.value.set(view.width * this.pix, view.height * this.pix);
      u.uNear.value = view.near; u.uWidth.value = 0.9 * this.pix;
      u.uColor.value.set(0.5, 0.72, 1.0, 0.34 * G.g);
      u.uFade.value.set(0, 1);
      rec.mesh.visible = true; rec.mesh.renderOrder = 3;
    }
  }

  _updateBelts(view, sunV, opts) {
    const w = this.world;
    const days = view.jd - 2451545.0;
    const eq = view.viewFromEq;   // Matrix3 mondo→vista
    for (const [k, b] of Object.entries(this.belts)) {
      const fade = this.showBelts ? +(opts.belts?.[k] ?? 1) : 0;
      b.mesh.visible = fade > 0.004;
      if (!b.mesh.visible) continue;
      const u = b.uniforms;
      b.gain ??= u.uGain.value; u.uGain.value = b.gain * fade;
      u.uLogFc.value = this.logFc; u.uProj.value.set(view.proj[0], view.proj[1]);
      u.uCamRel.value.set(sunV[0], sunV[1], sunV[2]);
      u.uViewFromEq.value.copy(eq);
      u.uDays.value = days; u.uPix.value = this.pix; u.uMaxPoint.value = this.maxPoint; u.uWarp.value = 1 - w.mix;
      b.mesh.renderOrder = 3;
    }
  }
}
