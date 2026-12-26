// Cielo profondo: sprite procedurali per nebulose, ammassi, galassie vicine e oggetti estremi (scena A, parsec).
// Ogni oggetto ha posizione e dimensione reali; lo sprite cresce e si orienta con la camera (le galassie a spirale hanno
// il disco inclinato come nel cielo vero) e svanisce quando ci si entra dentro o quando è troppo lontano per contare.
import * as THREE from 'three';
import * as S from './shaders.js';
import { DEEPSKY } from './deepsky.js';
import * as A from './astro.js';
import { DEG, PC } from './util.js';

const LY_PC = 1 / 3.26156;
const STYLE = { emission: 0, open: 1, globular: 2, planetary: 3, supernova: 4, dark: 5, spiral: 6, irregular: 7, bh: 8, pulsar: 9, hyper: 10, elliptical: 11 };
// spirali disegnate (assets/tex/galassie.webp): il riquadro, più quanto è grande il centro giallo rispetto alla galassia
const MAPPA = { m31: 0.22, m51: 1.1, m101: 2.06, m33: 2.04, ngc253: 2.1, m81: 3.26, m104: 3.42 };
const GLOW = { emission: 1.0, open: 1.0, globular: 1.0, planetary: 1.0, supernova: 1.0, dark: 1.0, spiral: 1.0, irregular: 1.0, bh: 1.0, pulsar: 1.0, hyper: 1.0, elliptical: 1.0 };

const ADD = (m) => { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; return m; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; }

// base del disco di una galassia vista con inclinazione e angolo di posizione dati (come li dà il cielo):
// e1 = asse maggiore, e2 = asse minore nel piano del disco
function diskBasis(dir, incDeg, paDeg) {
  const east = unit(cross([0, 0, 1], dir));
  const north = cross(dir, east);
  const pa = paDeg * DEG, inc = incDeg * DEG;
  const a = [0, 1, 2].map((k) => north[k] * Math.cos(pa) + east[k] * Math.sin(pa));      // asse maggiore, sul piano del cielo
  const s = cross(dir, a);
  const minor = unit([0, 1, 2].map((k) => s[k] * Math.cos(inc) + dir[k] * Math.sin(inc)));
  return { e1: a, e2: minor };
}

export class DeepField {
  constructor(scene, list = DEEPSKY) {
    const items = list.filter((d) => STYLE[d.style] !== undefined);
    const n = items.length;
    const pos = new Float32Array(n * 4), col = new Float32Array(n * 4), e1 = new Float32Array(n * 4), e2 = new Float32Array(n * 4), misc = new Float32Array(n * 4);
    items.forEach((d, i) => {
      const dir = d.eq ? A.raDecToVec(d.eq[0], d.eq[1]) : A.galToEqVec(d.gal[0], d.gal[1]);
      const distPc = d.eq ? d.dLy * LY_PC : d.dPc;
      const radPc = Math.max((d.sizeLy || 0) * LY_PC * 0.5, 1e-12);
      const o = 4 * i;
      pos[o] = dir[0] * distPc; pos[o + 1] = dir[1] * distPc; pos[o + 2] = dir[2] * distPc; pos[o + 3] = radPc;
      col[o] = d.color[0]; col[o + 1] = d.color[1]; col[o + 2] = d.color[2]; col[o + 3] = STYLE[d.style];
      let basis = { e1: [1, 0, 0], e2: [0, 1, 0] };
      const tilted = d.style === 'spiral' && d.tilt;
      if (tilted) basis = diskBasis(dir, d.tilt[0], d.tilt[1]);
      e1[o] = basis.e1[0]; e1[o + 1] = basis.e1[1]; e1[o + 2] = basis.e1[2]; e1[o + 3] = hashStr(d.id) * 100;
      e2[o] = basis.e2[0]; e2[o + 1] = basis.e2[1]; e2[o + 2] = basis.e2[2]; e2[o + 3] = (d.glow ?? GLOW[d.style]);
      misc[o] = (d.style === 'bh' || d.style === 'pulsar' || d.style === 'hyper') ? 1 : 0;
      misc[o + 1] = tilted ? 1 : 0; misc[o + 3] = MAPPA[d.id] ?? -1; misc[o + 2] = A.nelDisco(d, distPc) ? 1 : 0;
    });
    // un rettangolo (due triangoli) per oggetto: nessun limite alla dimensione, a differenza degli sprite a punto
    const g = new THREE.BufferGeometry();
    const dup = (arr) => { const out = new Float32Array(n * 16); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) out[(4 * i + k) * 4 + j] = arr[4 * i + j]; return out; };
    const attr = (name, arr) => { const a = new THREE.BufferAttribute(dup(arr), 4); g.setAttribute(name, a); return a; };
    const pa = attr('aPos', pos); attr('aCol', col); attr('aE1', e1); attr('aE2', e2); attr('aMisc', misc);
    const corners = new Float32Array(n * 8), index = [];
    for (let i = 0; i < n; i++) {
      corners.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8);
      index.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3);
    }
    g.setAttribute('aCorner', new THREE.BufferAttribute(corners, 2));
    g.setAttribute('position', pa);
    g.setIndex(index);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
    this.count = n;
    this.index = new Map(items.map((d, i) => [d.id, i])); this.aE2 = g.getAttribute('aE2'); this.glow = items.map((d) => d.glow ?? GLOW[d.style]);
    const vuota = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); vuota.needsUpdate = true;
    this.uniforms = {
      uLogFc: { value: 0 }, uCam: { value: new THREE.Vector3() }, uView: { value: new THREE.Matrix3() }, uProj: { value: new THREE.Vector2() },
      uSpirali: { value: vuota }, uDisegno: { value: 0 },
      uHalfH: { value: 400 }, uPix: { value: 1 }, uMaxPoint: { value: 64 }, uFade: { value: 1 }, uCorsa: { value: new THREE.Vector3() }, uGira: { value: new THREE.Vector3() }, uGiro: { value: new THREE.Matrix3() }, uSu: { value: new THREE.Vector3() }, uCentro: { value: new THREE.Vector3() }, uVicino: { value: new THREE.Vector4(0, 0, 0, -1) },
    };
    const m = ADD(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.DEEP_VERT, fragmentShader: S.DEEP_FRAG, uniforms: this.uniforms, transparent: true, depthTest: false, depthWrite: false }));
    this.points = new THREE.Mesh(g, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
    scene.add(this.points);
  }

  // abbassa lo sprite quando al suo posto c'è il volume (js/volumes.js)
  setGlow(id, k) {
    const i = this.index.get(id); if (i === undefined) return;
    const v = this.glow[i] * k, a = this.aE2;
    if (Math.abs(a.array[i * 16 + 3] - v) < 1e-4) return;
    for (let j = 0; j < 4; j++) a.array[i * 16 + j * 4 + 3] = v;
    a.needsUpdate = true;
  }

  // moto: di quanto si sposta e gira la camera (lo misura js/stars.js)
  // mappa: le spirali disegnate, quando sono arrivate: entrano in un secondo
  update(view, fade = 1, moto, mappa = null, dt = 0.016) {
    const u = this.uniforms;
    if (mappa) { u.uSpirali.value = mappa; u.uDisegno.value = Math.min(1, u.uDisegno.value + dt / 0.9); }
    if (moto) { u.uCorsa.value.copy(moto.uCorsa.value); u.uGira.value.copy(moto.uGira.value); }
    u.uCam.value.set(view.cam[0] / PC, view.cam[1] / PC, view.cam[2] / PC);
    const G = A.galassia(view.jd); u.uCentro.value.set(...(G ? G.centro : [0, 0, 0])); u.uSu.value.set(...(G ? G.su : [0, 0, 0])); if (!G) u.uGiro.value.identity(); else { const x = G.gira([1, 0, 0]), y = G.gira([0, 1, 0]), z = G.gira([0, 0, 1]); u.uGiro.value.set(x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]); }
    const da = view.da, q = da && da.t && da.t.deep ? this.index.get(da.t.id) : undefined;
    if (q === undefined) u.uVicino.value.w = -1; else u.uVicino.value.set(-da.v[0] / PC, -da.v[1] / PC, -da.v[2] / PC, q);
    u.uView.value.copy(view.viewFromEq);
    u.uProj.value.set(view.proj[0], view.proj[1]);
    u.uHalfH.value = view.height * view.pix * 0.5;
    u.uPix.value = view.pix; u.uMaxPoint.value = view.maxPoint; u.uFade.value = fade;
    this.points.visible = fade > 0.002;
  }
}
