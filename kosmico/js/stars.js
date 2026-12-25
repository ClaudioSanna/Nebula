// Stelle reali (catalogo HYG v4.1, CC BY-SA 4.0) e costellazioni (d3-celestial, BSD-3), disegnate nel passaggio A (parsec).
import * as THREE from 'three';
import * as S from './shaders.js';
import { PC, DEG, J2000, YEAR_D, clamp, smoothstep, prendi } from './util.js';
// quanti anni di moto proprio hanno le stelle: oltre un milione e mezzo si fermano (in linea retta se ne andrebbero tutte, mentre in realtà girano con noi attorno alla Galassia)
const veri = (jd) => clamp((jd - J2000) / YEAR_D, -1.5e6, 1.5e6), corsa = { anni: null, luce: 1 };
export const anniStelle = (jd) => corsa.anni ?? veri(jd);
// A un milione di anni al secondo salterebbero a ogni fotogramma: ne scorrono al massimo cinquantamila al secondo. Quando il tempo rallenta si spengono, cambiano posto al buio e si riaccendono
export function scorriStelle(dt, passo, jd) {            // passo: anni al secondo; jd: la data prima di questo passo
  if (Math.abs(passo) > 5e4) { corsa.anni = clamp((corsa.anni ?? veri(jd)) + Math.sign(passo) * 5e4 * dt, -1.5e6, 1.5e6); corsa.luce = Math.min(1, corsa.luce + dt / 0.4); }
  else if (corsa.anni !== null) { if ((corsa.luce -= dt / 0.3) <= 0) { corsa.luce = 0; corsa.anni = null; } }
  else if (corsa.luce < 1) corsa.luce = Math.min(1, corsa.luce + dt / 0.4);
}
import * as A from './astro.js';

const ADD = (m) => { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; return m; };

export async function loadStarData(base = './data/') {
  // nella versione per l'Artifact i file .bin non sono ammessi: lo stesso catalogo viaggia come testo base64
  const readBin = async () => {
    if (typeof __KOSMICO_B64__ !== 'undefined') {
      const t = (await fetch(base + 'stars.b64.txt').then((r) => r.text())).trim();
      const bs = atob(t), u = new Uint8Array(bs.length);
      for (let i = 0; i < bs.length; i++) u[i] = bs.charCodeAt(i);
      return u.buffer;
    }
    return prendi(base + 'stars.bin', 'arrayBuffer');
  };
  const [bin, names, meta] = await Promise.all([
    readBin(),
    prendi(base + 'stars-names.json'),
    prendi(base + 'stars.meta.json'),
  ]);
  const f0 = new Float32Array(bin);
  // il catalogo HYG non contiene il Sole: si aggiunge come ultimo record, così da lontano resta una stella tra le altre
  const f = new Float32Array(f0.length + 8);
  f.set(f0);
  f.set([0, 0, 0, 0, 0, 0, 4.83, 0.656], f0.length);
  return { f, count: f.length / 8, sunIndex: f0.length / 8, names, meta };
}

export class StarField {
  constructor(scene, data) {
    this.data = data;
    const buf = new THREE.InterleavedBuffer(data.f, 8);
    const g = new THREE.BufferGeometry();
    g.setAttribute('aPos', new THREE.InterleavedBufferAttribute(buf, 3, 0));
    g.setAttribute('aVel', new THREE.InterleavedBufferAttribute(buf, 3, 3));
    g.setAttribute('aAttr', new THREE.InterleavedBufferAttribute(buf, 2, 6));
    g.setAttribute('position', g.getAttribute('aPos')); // three.js limita il disegno al numero di vertici di "position"
    g.setDrawRange(0, data.count);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
    this.uniforms = {
      uLogFc: { value: 0 }, uCam: { value: new THREE.Vector3() }, uView: { value: new THREE.Matrix3() }, uProj: { value: new THREE.Vector2() },
      uYears: { value: 0 }, uExposure: { value: 6.8 }, uPix: { value: 1 }, uMaxPoint: { value: 64 }, uFade: { value: 1 }, uStep: { value: 0 }, uCorsa: { value: new THREE.Vector3() }, uGira: { value: new THREE.Vector3() }, uHero: { value: -1 }, uOcc: { value: [new THREE.Vector4(), new THREE.Vector4()] },
      uSkipI: { value: new THREE.Vector4(-1, -1, -1, -1) }, uSkipF: { value: new THREE.Vector4(1, 1, 1, 1) },
    };
    const m = ADD(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.STARS_VERT, fragmentShader: S.STARS_FRAG, uniforms: this.uniforms, transparent: true, depthTest: false, depthWrite: false }));
    this._corsa = { v: [0, 0, 0], s: 0 }; this._gira = { v: [0, 0, 0], s: 0 };
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    scene.add(this.points);
    // sottoinsieme per le etichette e la selezione: stelle con nome o luminose
    this.named = [];
    const cols = data.names.cols;
    const ix = (k) => cols.indexOf(k);
    for (const row of data.names.rows) {
      const i = row[ix('i')];
      if (i >= data.count) continue;
      this.named.push({ i, proper: row[ix('proper')], bayer: row[ix('bayer')], flam: row[ix('flam')], con: row[ix('con')], hd: row[ix('hd')], hip: row[ix('hip')], hr: row[ix('hr')], gl: row[ix('gl')], spect: row[ix('spect')], mag: row[ix('mag')] });
    }
  }

  // posizione (pc) della stella i al tempo t (anni dal J2000), con il moto proprio
  pos(i, years = 0) {
    const f = this.data.f, o = i * 8;
    return [f[o] + f[o + 3] * years, f[o + 1] + f[o + 4] * years, f[o + 2] + f[o + 5] * years];
  }
  absMag(i) { return this.data.f[i * 8 + 6]; }
  colorIndex(i) { return this.data.f[i * 8 + 7]; }

  // skips: stelle che sono anche corpi disegnati a parte [{i, keep}]: keep = quanto del punto resta (0 nulla, 1 tutto)
  // discs: dischi che coprono le stelle [{dir (mondo), ang}]
  update(view, exposure, fade, skips = [], discs = [], dt = 0) {
    const u = this.uniforms, R = view.right, U = view.up, B = view.back;
    u.uOcc.value.forEach((o, i) => { const q = discs[i]; if (!q) { o.set(0, 0, 0, 0); return; } const a = q.dir, dot = (b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; o.set(dot(R), dot(U), dot(B), q.ang); });
    u.uLogFc.value = 0;
    // passo della camera: conta solo se dura più di un fotogramma (un salto istantaneo non spegne le stelle vicine) e cala per gradi
    const c = [view.cam[0] / PC, view.cam[1] / PC, view.cam[2] / PC], b = this._cam || c, d = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    this._cam = c; u.uStep.value = Math.max(Math.min(d, (this._d || 0) * 1.5), u.uStep.value * 0.85 - 1e-6); this._d = d;
    // a che velocità si sposta e gira la camera (media degli ultimi centesimi di secondo): serve a spegnere piano le stelle che escono dallo schermo di corsa
    if (dt > 1e-4) {
      const e = view.viewFromEq.elements, o = this._vista || e, m = (i, j) => e[i] * o[j] + e[i + 3] * o[j + 3] + e[i + 6] * o[j + 6], w = [m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1)].map((x) => x / 2), a = 1 - Math.exp(-dt / 0.05);
      const media = (q, x) => { const s = Math.hypot(...x) / dt, k = Math.min(1, 1.5 * q.s / Math.max(s, 1e-300)) * 0.125 / dt; q.s = s; q.v = q.v.map((y, i) => y + (x[i] * k - y) * a); return q.v; };      // un salto di un fotogramma solo non conta
      const p = media(this._corsa, [c[0] - b[0], c[1] - b[1], c[2] - b[2]]); u.uGira.value.set(...media(this._gira, w)); this._vista = e.slice();
      u.uCorsa.value.set(e[0] * p[0] + e[3] * p[1] + e[6] * p[2], e[1] * p[0] + e[4] * p[1] + e[7] * p[2], e[2] * p[0] + e[5] * p[1] + e[8] * p[2]);
    }
    u.uCam.value.set(view.cam[0] / PC, view.cam[1] / PC, view.cam[2] / PC);
    u.uView.value.copy(view.viewFromEq);
    u.uProj.value.set(view.proj[0], view.proj[1]);
    u.uYears.value = anniStelle(view.jd);
    u.uExposure.value = exposure; u.uFade.value = fade * corsa.luce;
    const si = u.uSkipI.value, sf = u.uSkipF.value;
    si.set(-1, -1, -1, -1); sf.set(1, 1, 1, 1);
    for (let k = 0; k < 4 && k < skips.length; k++) { si.setComponent(k, skips[k].i); sf.setComponent(k, skips[k].keep); }
    u.uPix.value = view.pix; u.uMaxPoint.value = view.maxPoint;
    this.points.visible = u.uFade.value > 0.005;
  }
}

// ----------------------------------------------------------------------------------------- costellazioni
export class Constellations {
  constructor(scene, data) {
    this.data = data;
    const da = [], db = [], ids = [];
    this.centers = []; this.index = new Map();
    for (const [abbr, c] of Object.entries(data)) {
      const num = this.index.size; this.index.set(abbr, num);
      for (const poly of c.lines) {
        for (let i = 0; i + 1 < poly.length; i++) {
          const a = A.raDecToVec(poly[i][0], poly[i][1]), b = A.raDecToVec(poly[i + 1][0], poly[i + 1][1]);
          da.push(...a); db.push(...b); ids.push(num);
        }
      }
      this.centers.push({ abbr, dir: A.raDecToVec(c.center[0], c.center[1]), la: c.la, it: c.it, en: c.en, gen: c.gen });
    }
    const g = new THREE.InstancedBufferGeometry(), at = (v, n) => new THREE.InstancedBufferAttribute(new Float32Array(v), n);
    g.setAttribute('aCorner', new THREE.BufferAttribute(new Float32Array([0, -1, 1, -1, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aA', at(da, 3)); g.setAttribute('aB', at(db, 3)); g.setAttribute('aId', at(ids, 1));
    g.instanceCount = ids.length;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
    this.uniforms = { uLogFc: { value: 0 }, uView: { value: new THREE.Matrix3() }, uProj: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(1, 1) }, uWidth: { value: 1 }, uColor: { value: new THREE.Vector4(0.45, 0.62, 0.95, 0.22) }, uHi: { value: -1 }, uSolo: { value: -1 }, uFoot: { value: new THREE.Vector4() } };
    const m = ADD(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.SKYLINE_VERT, fragmentShader: S.SKYLINE_FRAG, uniforms: this.uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    this.lines = new THREE.Mesh(g, m);
    this.lines.frustumCulled = false; this.lines.renderOrder = 4;
    this.lines.visible = false;
    scene.add(this.lines);
  }
  // evidenzia una costellazione (sigla IAU, per esempio 'Ori'); null = nessuna
  highlight(abbr) { this.uniforms.uHi.value = abbr && this.index.has(abbr) ? this.index.get(abbr) : -1; this.hi = abbr || null; }
  // solo: nel saluto dell'apertura si disegna una sola figura, che cresce verso la sua stella: { abbr, k: forza, dir: la stella, r: fin dove è arrivata }
  update(view, on, alpha, solo) {
    const U = this.uniforms, was = U.uSolo.value >= 0;
    if (solo) { U.uHi.value = this.index.get(solo.abbr) ?? -1; U.uSolo.value = solo.k; U.uFoot.value.set(solo.dir[0], solo.dir[1], solo.dir[2], solo.r); on = solo.k > 0.005; }
    else if (was) { U.uSolo.value = -1; this.highlight(this.hi); }
    this.lines.visible = on && alpha > 0.01;
    this.uniforms.uView.value.copy(view.viewFromEq);
    this.uniforms.uProj.value.set(view.proj[0], view.proj[1]);
    this.uniforms.uRes.value.set(view.width * view.pix, view.height * view.pix); this.uniforms.uWidth.value = view.pix;
    this.uniforms.uColor.value.w = 0.28 * alpha;
  }
}

// colore di una stella da B-V (stessa rampa dello shader), in sRGB 0..255, per la grafica dell'interfaccia
export function bvToCss(bv) {
  bv = clamp(bv, -0.4, 2.0);
  const stops = [[-0.4, [140, 178, 255]], [0, [184, 209, 255]], [0.4, [255, 247, 235]], [0.8, [255, 224, 158]], [1.4, [255, 168, 92]], [2.0, [255, 122, 61]]];
  for (let i = 0; i < stops.length - 1; i++) {
    if (bv <= stops[i + 1][0]) {
      const t = (bv - stops[i][0]) / (stops[i + 1][0] - stops[i][0]);
      const c = stops[i][1].map((v, k) => Math.round(v + (stops[i + 1][1][k] - v) * t));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    }
  }
  return 'rgb(255,122,61)';
}
// temperatura da B-V (Ballesteros 2012)
export function bvToTemp(bv) { return 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)); }
