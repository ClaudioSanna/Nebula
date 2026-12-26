// Disegno dei corpi del Sistema Solare (passaggio B): sfere ray-traced, aloni, orbite, fasce, marcatori.
import * as THREE from 'three';
import * as S from './shaders.js';
import { ANELLI } from './anelli.js';
import { AU, PC, DEG, TAU, J2000, mulberry32, clamp, lerp, smoothstep, vdot, vsub, vlen, vnorm, starTint, coperto } from './util.js';
import { GM_SUN, warpVec, warpR } from './world.js';
import * as A from './astro.js';
import { Stazione } from './stazione.js';
// quanto l'occhio si è abituato a una stella che si avvicina (dal suo raggio angolare): 0 = un punto che abbaglia, 1 = se ne vede la superficie
const adattata = (ang) => smoothstep(0.006, 0.055, ang);
// il colore che una stella ha da punto (bvColor in shaders.js), dal suo indice di colore B−V
const BV = [[-0.4, 0.55, 0.7, 1], [0, 0.72, 0.82, 1], [0.4, 1, 0.97, 0.92], [0.8, 1, 0.88, 0.62], [1.4, 1, 0.66, 0.36], [2, 1, 0.48, 0.24]];
// Il colore di una stella vista da vicino, come con un filtro scuro davanti all'obiettivo: in piena luce sarebbero tutte bianche. Rossa-arancio la fredda, d'oro il Sole, bianca verso
// i 7.500 gradi, azzurra la calda. Ogni riga: temperatura (K), colore (luce lineare), quanto brilla
const TINTE = [[2400, 1, 0.15, 0.012, 1], [3800, 1, 0.205, 0.025, 1.1], [5772, 1, 0.37, 0.05, 1.35], [6600, 1, 0.62, 0.3, 1.3], [7500, 0.95, 0.88, 0.85, 1.25], [8800, 0.5, 0.68, 1, 1.5], [10000, 0.2, 0.42, 1, 1.8], [10800, 0.1, 0.32, 1, 1.9], [25000, 0.05, 0.22, 1, 2]];
const scala = (R, x) => { let i = 0; while (i < R.length - 2 && x > R[i + 1][0]) i++; const a = R[i], b = R[i + 1], k = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); };
const tinta = (T) => scala(TINTE, T);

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
const TEX_FILES = { earth: 'earth.png', jupiter: 'jupiter_hi.jpg', saturn: 'saturn_hi.jpg', mercury: 'mercury_hi.jpg', galassia: 'galassia.webp', galassie: 'galassie.webp' };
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
      if (!name) { setTimeout(() => this.map.delete(key), 6000); return; }       // la rete è mancata: si richiederà (prima il pianeta restava liscio fino al riavvio)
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

// anelli di Saturno: il profilo vero (js/anelli.js) in una texture larga 1024 e alta 1
function makeRingTexture() {
  const P = Uint8Array.from(atob(ANELLI), (c) => c.charCodeAt(0)), W = P.length / 2, data = new Uint8Array(W * 4), ombra = [0.2, 0.17, 0.15], luce = [0.86, 0.76, 0.62];
  for (let i = 0; i < W; i++) { const l = P[2 * i + 1] / 255; for (let k = 0; k < 3; k++) data[4 * i + k] = Math.round((ombra[k] + (luce[k] - ombra[k]) * l * l) * 255); data[4 * i + 3] = P[2 * i]; }
  const t = new THREE.DataTexture(data, W, 1, THREE.RGBAFormat);
  t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  return t;
}

// ----------------------------------------------------------------------------------------- orbite
class OrbitLine {
  constructor(maxSeg = 420) {
    this.max = maxSeg;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('aCorner', new THREE.BufferAttribute(new Float32Array([0, -1, 1, -1, 1, 1, 0, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n) => new THREE.InstancedBufferAttribute(new Float32Array(maxSeg * n), n).setUsage(THREE.DynamicDrawUsage);
    this.at = { aA: at(3), aB: at(3), aP: at(2), aN: at(2), aU: at(2) };
    for (const k in this.at) g.setAttribute(k, this.at[k]);
    this.n = 0;
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
    this.uniforms = {
      uLogFc: { value: 0 }, uRes: { value: new THREE.Vector2() }, uWidth: { value: 1.5 },
      uColor: { value: new THREE.Vector4(1, 1, 1, 0.5) }, uFade: { value: new THREE.Vector2(1, 0.2) },
    };
    this.mesh = new THREE.Mesh(g, matRaw(S.LINE_VERT, S.LINE_FRAG, this.uniforms, 'premult', { depthWrite: false }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.geo = g;
  }
  begin(view, pix, logFc) {
    this.n = 0;
    this.hx = view.width * pix / 2; this.hy = view.height * pix / 2; this.near = view.near;
    this.px = view.proj[0] * this.hx; this.py = view.proj[1] * this.hy;
    this.uniforms.uLogFc.value = logFc; this.uniforms.uRes.value.set(this.hx * 2, this.hy * 2);
  }
  // aggiunge una spezzata: punti nello spazio vista (km), us = parametro di dissolvenza di ogni punto (o coppie [fine del segmento prima, inizio del dopo])
  trace(pts, us) {
    const { aA, aB, aP, aN, aU } = this.at, GX = this.hx + 8, GY = this.hy + 8, near = this.near;
    const { px, py } = this;
    let prev = -1;           // segmento a cui il prossimo si attacca
    const add = (a, ua, b, ub) => {
      // ritaglio in coordinate omogenee contro il piano vicino e i quattro lati dello schermo (con un margine di pochi pixel)
      const wa = -a[2], wb = -b[2];
      let t0 = 0, t1 = 1;
      const cut = (fa, fb) => { if (fa < 0 && fb < 0) { t0 = 2; return; } if (fa < 0) t0 = Math.max(t0, fa / (fa - fb)); else if (fb < 0) t1 = Math.min(t1, fa / (fa - fb)); };
      cut(wa - near, wb - near);
      const xa = a[0] * px, xb = b[0] * px, ya = a[1] * py, yb = b[1] * py;
      cut(GX * wa - xa, GX * wb - xb); cut(GX * wa + xa, GX * wb + xb); cut(GY * wa - ya, GY * wb - yb); cut(GY * wa + ya, GY * wb + yb);
      if (t0 >= t1 || this.n >= this.max) { prev = -1; return; }
      const k = this.n++, w0 = Math.max(wa + (wb - wa) * t0, near), w1 = Math.max(wa + (wb - wa) * t1, near);
      const x0 = (xa + (xb - xa) * t0) / w0, y0 = (ya + (yb - ya) * t0) / w0, x1 = (xa + (xb - xa) * t1) / w1, y1 = (ya + (yb - ya) * t1) / w1;
      aA.array.set([x0, y0, w0], 3 * k); aB.array.set([x1, y1, w1], 3 * k);
      aU.array[2 * k] = ua + (ub - ua) * t0; aU.array[2 * k + 1] = ua + (ub - ua) * t1;
      aP.array[2 * k] = x0; aP.array[2 * k + 1] = y0; aN.array[2 * k] = x1; aN.array[2 * k + 1] = y1;
      if (prev >= 0 && t0 === 0) {
        aP.array[2 * k] = aA.array[3 * prev]; aP.array[2 * k + 1] = aA.array[3 * prev + 1];
        aN.array[2 * prev] = x1; aN.array[2 * prev + 1] = y1;
      }
      prev = t1 === 1 ? k : -1;
    };
    // punti più vicini di un pixel e mezzo al precedente non servono: la loro direzione è solo rumore
    let last = 0;
    const inA = (u) => (u.length ? u[1] : u), inB = (u) => (u.length ? u[0] : u);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[last], q = pts[i], wp = -p[2], wq = -q[2];
      if (i < pts.length - 1 && !us[i].length && wp > near && wq > near && Math.hypot(p[0] / wp * px - q[0] / wq * px, p[1] / wp * py - q[1] / wq * py) < 1.5) continue;
      add(p, inA(us[last]), q, inB(us[i])); last = i;
    }
  }
  end(width) {
    this.geo.instanceCount = this.n; this.uniforms.uWidth.value = width;
    for (const k in this.at) { const a = this.at[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
    this.mesh.visible = this.n > 0;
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
      uDays: { value: 0 }, uPix: { value: 1 }, uPxR: { value: 1 }, uMaxPoint: { value: 64 }, uMu: { value: GM_SUN }, uGiri: { value: -1 }, uWarp: { value: 1 }, uGain: { value: gain },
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
    const uniforms = { uLogFc: { value: 0 }, uC: { value: new THREE.Vector3() }, uSize: { value: 1 }, uProj: { value: new THREE.Vector2() }, uColor: { value: new THREE.Color(1, 0.8, 0.5) }, uIntensity: { value: 1 }, uCore: { value: 0.1 }, uAdapt: { value: 0 }, uAbb: { value: 0 }, uSopra: { value: 0 }, uAsse: { value: 0 }, uOrlo: { value: new THREE.Vector4() }, uPxA: { value: 1 } };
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
      uColA: { value: new THREE.Color(...(a.colA || [0.5, 0.5, 0.5])) }, uColB: { value: new THREE.Color(...(a.colB || (a.kind === 0 && b.markerColor ? b.markerColor.map((x) => 0.45 * x) : [0.7, 0.7, 0.7]))) }, uColC: { value: new THREE.Color(...(a.colC || [0.4, 0.4, 0.4])) },
      uParam: { value: new THREE.Vector4(a.gam ?? 1.22, a.crat ?? 1, a.seed ?? (b.hyg > 0 ? 1 + (b.hyg % 89) * 0.37 : 1), 0) },
      uAtmCol: { value: new THREE.Color(...(a.atm ? a.atm.slice(0, 3) : [0, 0, 0])) },
      uAtmH: { value: new THREE.Vector3(a.atm ? a.atm[3] : 0, a.atm ? a.atm[4] : 0, 0) },
      uRingIn: { value: a.ring ? a.ring.in : 0 }, uRingOut: { value: a.ring ? a.ring.out : 0 }, uRingTex: { value: this.ringTex }, uPxA: { value: 1e-3 },
      uOcc: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
      uStarT: { value: a.T || 5772 }, uStarL: { value: a.L || 1 }, uStarC: { value: new THREE.Vector3(...tinta(a.T || 5772)) }, uOpacity: { value: 1 }, uAria: { value: new THREE.Vector3() }, uClouds: { value: a.clouds || 0 },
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
    const [PX, PY] = view.proj, LX = Math.hypot(PX, 1), LY = Math.hypot(PY, 1);
    this.logFc = 2 / Math.log2(view.far + 1);
    const sun = w.sun, sunV = toView(sun.dpos);
    const draw = [];
    const markers = [];

    for (const b of w.bodies) {
      const c = toView(b.dpos);
      const d = Math.hypot(c[0], c[1], c[2]);
      const Rd = b.drad;
      const ringOut = b.app.ring ? b.app.ring.out / b.R : 1;
      const atmExt = b.app.atm ? 1 + Math.max(0.03, b.app.atm[3] * 8) : 1;
      const extR = Rd * Math.max(ringOut * 1.01, atmExt, 1.01);
      // la Stazione Spaziale ha una forma vera (stazione.js): si disegna a parte e si posa qui. L'apertura la mostra ingrandita
      const st = b.id === 'iss' ? (this.stazione ||= new Stazione(this.scene, quadGeo)) : null;
      const rpx = (Rd / Math.max(d, 1e-9)) * pxPerRad * (st ? st.volte : 1);   // raggio apparente in pixel (approssimato)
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
      // da molto vicino (la Terra vista dalla Stazione) il centro del corpo può stare quasi alle spalle mentre il suo orizzonte è in vista: si disegna sempre
      // è in vista finché un suo pezzo sta di qua da ogni lato dello schermo (distanza esatta dal piano del lato). Prima il lato si misurava con l'altezza: sullo schermo in piedi Saturno, visto da Encelado, spariva quando ne copriva ancora il 40%
      const visible = big && (near || (c[2] < extR && (Math.abs(c[0]) * PX + c[2]) / LX < extR * 1.05 && (Math.abs(c[1]) * PY + c[2]) / LY < extR * 1.05));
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
        u.uPxA.value = 1 / (pxPerRad * this.pix);
        if (opts.aria && b !== opts.suolo) u.uAria.value.set(opts.aria.r, opts.aria.g, opts.aria.b); else u.uAria.value.set(0, 0, 0);
        // una stella lontana abbaglia; avvicinandosi l'occhio si abitua e se ne vede la superficie, invece di un disco bianco
        if (b.app.kind === 3) u.uStarL.value = lerp(Math.min(b.app.L || 1, 3), tinta(b.app.T || 5772)[3], adattata(Rd / d));
        // l'aria della Terra: da lontano si disegna più spessa del vero, perché si veda; da vicino torna sottile, una riga azzurra sull'orizzonte come dalla Stazione Spaziale
        if (b.app.kind === 4) { const lon = smoothstep(1.08, 1.9, d / Rd); u.uAtmH.value.x = b.app.atm[3] * lerp(0.17, 1, lon); u.uAtmH.value.z = 1 - lon; }
        if (b.app.ring) { u.uRingIn.value = b.app.ring.in * b.k; u.uRingOut.value = b.app.ring.out * b.k; }
        const lamp = b.root && b.root.kind === 'star' ? b.root : sun;       // la stella che illumina il corpo
        const lampV = G ? toViewFrom(lamp, b) : (lamp === sun ? sunV : toView(lamp.dpos));
        u.uSunC.value.set(lampV[0], lampV[1], lampV[2]); u.uSunR.value = lamp.drad;
        u.uParam.value.w = b.app.kind === 4 ? this.world.nubi : this.world.ribolle;
        // texture
        const tk = b.app.tex;
        if (tk) {                                             // la mappa della superficie, se arriva quando il corpo si vede già bene, entra in dissolvenza
          u.uTex.value = this.tex.get(tk, b.app.kind !== 4); const c1 = this.tex.isReady(tk);
          rec.mappa = !c1 ? 0 : rec.mappa === undefined || rpx < 4 ? 1 : Math.min(1, rec.mappa + (opts.dt || 0) / 0.7); u.uHasTex.value = rec.mappa;
        }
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
      if (st) { if (b.visible && b.active !== false && st.update(b, c, d, view, pxPerRad, this.logFc, vnorm(vsub(sun.tpos, b.tpos)), this.pix)) draw.push({ b, rec: st, d }); else st.mesh.visible = false; }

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
      const occ = items.filter((it) => it.rpx > 2 && it.body.kind !== 'probe' && it.body.visible && it.body.active !== false);
      if (occ.length) for (const m of markers) {
        for (const o of occ) {                                       // quanto dista dal bordo della sfera, in angolo (da vicino una sfera non è più un cerchio sullo schermo)
          if (o.body === m.b || o.d >= m.d) continue;
          const cos = (m.c[0] * o.c[0] + m.c[1] * o.c[1] + m.c[2] * o.c[2]) / (m.d * o.d), dist = (Math.acos(clamp(cos, -1, 1)) - Math.asin(Math.min(1, o.rpx / pxPerRad))) * pxPerRad;
          if (dist < 2) m.a *= smoothstep(-0.08 * o.rpx, 2, dist);
        }
      }
    }

    // ordina da lontano a vicino
    draw.sort((p, q) => q.d - p.d);
    let ro = 10;
    this.ordine = new Map(); for (const { b, rec } of draw) { rec.mesh.visible = true; if (b.kind === 'star') this.ordine.set(b, ro); rec.mesh.renderOrder = ro++; }
    this.suolo = opts.suolo; this._updateGlows(view, toView, sunV, G, pxPerRad);
    this._updateMarkers(view, markers);
    this._updateOrbits(view, toView, opts);
    this._updateGravityGrid(view, toView, opts);
    this._updateBelts(view, sunV, opts);
  }

  // aloni delle stelle. Da lontano una stella è solo il suo punto nel campo stellare; avvicinandosi, il punto svanisce
  // e prende il suo posto l'alone con il disco (dissolvenza incrociata, senza salti)
  _updateGlows(view, toView, sunV, G, pxPerRad) {
    const w = this.world; let dischi = null;
    for (const g of this.glowPool.values()) g.mesh.visible = false;
    const skips = [];
    let glare = 0;                                              // quanto una stella vicina abbaglia (0..1): il bagliore del bloom si attenua
    const mezzo = Math.atan(Math.hypot(1 / view.proj[0], 1 / view.proj[1]));                    // dal centro dello schermo a un angolo
    for (const s of w.stars) {
      if (s.visible === false || s.active === false) continue;
      const c = s === w.sun ? sunV : toView(s.dpos);
      const d = Math.hypot(c[0], c[1], c[2]);
      const ang = s.drad / d;                                   // raggio angolare
      // Abbaglia finché è in vista, e fuori dallo schermo sempre meno: contava invece tutta finché stava davanti e niente appena dietro, e quando il Sole passava quel confine, lontano dai bordi, tutto il cielo cambiava luce di colpo
      if (ang > 0.006) glare = Math.max(glare, smoothstep(0.006, 0.05, ang) * (1 - smoothstep(0, 0.6, Math.acos(Math.max(-1, Math.min(1, -c[2] / d))) - mezzo - Math.asin(Math.min(1, ang)))));
      if (c[2] >= 0) continue;
      // con il telo acceso la stella scende nel pozzo: il suo punto del catalogo resterebbe sul piano, quindi da lontano la disegna l'alone
      const body = Math.max(smoothstep(0.0003, 0.001, ang), G ? G.g : 0);
      const idx = s === w.sun ? this.sunIndex : s.hyg;
      if (idx !== undefined && idx >= 0 && body > 0) skips.push({ i: idx, keep: 1 - body });
      if (body <= 0.003) continue;
      const size = Math.max(s.drad * 3.0, d * (G ? 0.03 : 0.012));
      // Il bagliore che la stella aveva da punto (stessa forma e grandezza di STARS_VERT e STARS_FRAG). Senza, arrivando vicino crollava di colpo a un puntino per poi ricrescere:
      // ora si spegne solo quando il disco è ormai grande come lui. Dietro l'orlo di un pianeta si comporta come i punti
      let abb = ang < 0.12 ? 1 - (this.giorno || 0) : 0, cop = 0, chi = null;      // cop: quanto la copre un corpo che le passa davanti (eclissi). Il mondo su cui si sta in piedi non conta: è il tramonto, non un'eclissi
      const g = this._glowFor(s.id), closeFade = smoothstep(1.03, 3.0, d / s.drad), vic = adattata(ang);     // da vicino l'alone lascia vedere la superficie
      const col = s._tint ||= (idx >= 0 && this.catalogo ? scala(BV, this.catalogo(idx, 7)).map((v) => v ** 2.2) : s.color || (s.spec && s.spec.color) || starTint((s.app && s.app.T) || 5772)), ti = s._tinta ||= tinta((s.app && s.app.T) || 5772);
      // Abbagliano gli occhi, non la stella: bagliore e alone vanno davanti al disco (dietro, il disco toglieva al bagliore il cuore e restava un bersaglio: un anello bianco con dentro la stella), ma dietro ai pianeti più vicini
      const o = this.ordine.get(s), posa = (g, r, ordine) => { const u = g.uniforms; u.uLogFc.value = this.logFc; u.uProj.value.set(view.proj[0], view.proj[1]); u.uC.value.set(c[0], c[1], c[2]); u.uSize.value = r; u.uColor.value.setRGB(lerp(col[0], ti[0], vic), lerp(col[1], ti[1], vic), lerp(col[2], ti[2], vic)); g.mesh.renderOrder = o === undefined ? 5 : o + ordine; g.mesh.material.depthTest = o === undefined; };
      if (ang < 0.12) {
        dischi ||= this.items.filter((i) => i.rpx > 0.7 && i.body.visible && i.body.active !== false && i.body.kind !== 'star' && i.body.kind !== 'probe').map((i) => { const v = toView(i.body.dpos), e = vlen(v); return { v, e, b: i.body, a: Math.asin(Math.min(1, i.body.drad / e)), grande: i.rpx > 12 }; });
        for (const o of dischi) if (o.e < d) { const sep = Math.acos(clamp((o.v[0] * c[0] + o.v[1] * c[1] + o.v[2] * c[2]) / (o.e * d), -1, 1)); if (o.grande) abb *= smoothstep(o.a, o.a * 1.08 + 0.03, sep); const q = o.b === this.suolo ? 0 : coperto(ang, o.a, sep); if (q > cop) { cop = q; chi = o; } }
        abb *= Math.sqrt(Math.max(0, 1 - cop));
        const mag = this.catalogo && idx >= 0 ? this.catalogo(idx, 6) : 4.83, x = Math.pow(10, -0.4 * (mag + 5 * Math.log10(Math.max(d / PC, 1e-5) / 10) - (this.esposizione || 6.8)));
        const rag = Math.min((1 + 1.9 * Math.log2(1 + x)) * this.pix, view.maxPoint) / 2 / (pxPerRad * this.pix) * d; abb *= 1 - smoothstep(0.55, 1.4, s.drad / rag);
        const forza = abb * body * smoothstep(0.35, 1, x) * (0.55 + 0.9 * Math.sqrt(Math.min(x, 40)));
        if (forza > 0.01) { const b = this._glowFor(s.id + ' bagliore'); posa(b, rag, 0.6); b.uniforms.uAbb.value = forza; b.mesh.visible = true; }
      }
      // La corona del Sole: si vede solo quando il disco è coperto del tutto. Le sue strisce seguono l'asse del Sole
      const cor = s === w.sun ? smoothstep(0.9975, 1, cop) : 0;
      if (cor > 0.004) {
        const q = this._glowFor('corona'), n = c.map((x) => x / d), M = s.rotM, R = view.right, U = view.up, K = view.back, A = [M[0][2], M[1][2], M[2][2]], as = [vdot(R, A), vdot(U, A), vdot(K, A)], x = vnorm([-n[2], 0, n[0]]), y = [n[1] * x[2], n[2] * x[0] - n[0] * x[2], -n[1] * x[0]];
        posa(q, s.drad * 7, 0.5); q.uniforms.uColor.value.setRGB(1, 0.97, 0.93); q.uniforms.uCore.value = 1 / 7; q.uniforms.uAbb.value = -cor; q.uniforms.uOrlo.value.set(chi.v[0] / chi.e, chi.v[1] / chi.e, chi.v[2] / chi.e, Math.sin(chi.a)); q.uniforms.uPxA.value = 1 / (pxPerRad * this.pix); q.uniforms.uAsse.value = Math.atan2(vdot(as, y), vdot(as, x)); q.mesh.visible = true;
      }
      // L'«anello di diamante»: negli ultimi istanti prima della totalità (e nei primi dopo) l'ultimo spicchio di Sole abbaglia in un punto solo dell'orlo, davanti anche alla Luna
      const dia = s === w.sun && chi ? smoothstep(0.995, 0.9988, cop) * (1 - smoothstep(0.9997, 1, cop)) : 0;
      if (dia > 0.01) {
        const q = this._glowFor('diamante'), n = vnorm(c.map((x, i) => x / d - chi.v[i] / chi.e)), p = c.map((x, i) => x + n[i] * s.drad * 0.97);
        posa(q, 10 / pxPerRad * d, 0.7); q.uniforms.uC.value.set(p[0], p[1], p[2]); q.uniforms.uColor.value.setRGB(1, 0.95, 0.86); q.uniforms.uAbb.value = 3.4 * dia; q.mesh.renderOrder = 1e5; q.mesh.material.depthTest = false; q.mesh.visible = true;
      }
      posa(g, size, 0.4); g.uniforms.uSopra.value = o === undefined ? 0 : 1; g.uniforms.uCore.value = s.drad / size; g.uniforms.uAdapt.value = vic;
      g.uniforms.uIntensity.value = 0.85 * closeFade * body * (1 - abb) * (1 - 0.9 * cor);
      g.mesh.visible = g.uniforms.uIntensity.value > 0.01;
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
      // da vicino al corpo la sua orbita è una riga dritta che gli spunta dai fianchi e passa accanto alla telecamera: non dice niente, si spegne
      const sc = b.screen, dOrb = Math.hypot(b.dpos[0] - b.parent.dpos[0], b.dpos[1] - b.parent.dpos[1], b.dpos[2] - b.parent.dpos[2]);
      const away = sc ? smoothstep(0.015, 0.05, sc.d / Math.max(dOrb, 1e-9)) * (1 - smoothstep(0.2, 0.45, sc.rpx / (Math.min(view.width, view.height) / 2))) : 1;
      const vis = inside * away;
      if (vis < 0.02) continue;
      const orb = this.world.orbitOf(b, view.jd);
      if (!orb || !isFinite(orb.p) || orb.p <= 0) continue;
      const pts = A.orbitPoints(orb, b.sat ? 120 : 220, 40);
      const rec = this._orbitFor(b);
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
      // sul corpo u passa da 1 (la coda) a 0 (il capo): quel punto ha due valori
      if (pts.closed) us.push(us[0]);
      const uu = us.map((x, i) => (i && x < us[i - 1] - 0.5 ? [1, x] : x));
      rec.begin(view, this.pix, this.logFc);
      rec.trace(disp.map(toView), uu);
      rec.end((b.sat ? 1.1 : 1.35) * this.pix);
      const u = rec.uniforms;
      const col = b.markerColor;
      const aOrb = (opts.orbitAlpha ?? 0.5) * (b.sat ? 0.8 : 1) * (forced ? 1.5 : 1) * vis;
      u.uColor.value.set(col[0] * 0.8 + 0.2, col[1] * 0.8 + 0.2, col[2] * 0.8 + 0.2, aOrb);
      u.uFade.value.set(1.0, 0.12);
      rec.mesh.renderOrder = 4;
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
        // i fili accanto alla telecamera attraversano lo schermo a ogni minimo movimento: si spengono
        al[ix] = lvA * smoothstep(0.35, 0.7, Math.hypot(q[0], q[1], q[2]) / D) * (1 - smoothstep(0.5, 1.0, rr)) * (0.55 + 0.9 * Math.min(1, h / Math.max(s.depthMax * 0.25, 1)));
      }
      const rec = this.gridLines[lev];
      rec.begin(view, this.pix, this.logFc);
      const riga = (ix) => { const p = [], a = []; for (let i = 0; i <= NL; i++) { p.push(vert[ix(i)]); a.push(al[ix(i)]); } rec.trace(p, a); };
      for (let j = 0; j <= NL; j++) { riga((i) => j * (NL + 1) + i); riga((i) => i * (NL + 1) + j); }
      rec.end(0.9 * this.pix);
      const u = rec.uniforms;
      u.uColor.value.set(0.5, 0.72, 1.0, 0.34 * G.g);
      u.uFade.value.set(0, 1);
      rec.mesh.renderOrder = 3;
    }
  }

  _updateBelts(view, sunV, opts) {
    const w = this.world;
    const days = view.jd - J2000, giove = w.get('jupiter');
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
      u.uDays.value = w.fasce[k] ?? days % 1e6; if (k === 'trojan') u.uGiri.value = ((giove && giove.oro || view.jd) - J2000) * 3034.90371757 / 36525 / 360 % 1;      // i Troiani precedono e seguono Giove, sempre
      u.uPix.value = this.pix; u.uPxR.value = view.proj[1] * view.height * view.pix / 2; u.uMaxPoint.value = this.maxPoint; u.uWarp.value = 1 - w.mix;
      b.mesh.renderOrder = 3;
    }
  }
}
