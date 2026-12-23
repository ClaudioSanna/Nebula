// La Via Lattea nella scena A: cielo "cotto" visto dal Sole, galassia a punti vista da fuori, polvere che oscura.
import * as THREE from 'three';
import * as S from './shaders.js';
import { generateGalaxy, sunGalPos } from './galmodel.js';
import { GAL_TO_EQ_ROWS } from './astro.js';
import { smoothstep } from './util.js';

const G2E = new THREE.Matrix3().set(
  GAL_TO_EQ_ROWS[0][0], GAL_TO_EQ_ROWS[0][1], GAL_TO_EQ_ROWS[0][2],
  GAL_TO_EQ_ROWS[1][0], GAL_TO_EQ_ROWS[1][1], GAL_TO_EQ_ROWS[1][2],
  GAL_TO_EQ_ROWS[2][0], GAL_TO_EQ_ROWS[2][1], GAL_TO_EQ_ROWS[2][2],
);

const ADD = (m) => { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; return m; };
const SUBTRACT = (m) => {   // il colore di destinazione viene moltiplicato per (1 − alfa)
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.ZeroFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; return m;
};

export class Galaxy {
  constructor(scene, { count = 260000, skyUrl = './assets/tex/milkyway.jpg' } = {}) {
    this.scene = scene;
    this.count = count;
    this.viewGal = new THREE.Matrix3();
    this.viewInv = new THREE.Matrix3();
    this._build(count);

    // cielo
    const quad = new THREE.BufferGeometry();
    quad.setAttribute('aCorner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
    quad.setAttribute('position', quad.getAttribute('aCorner'));
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    quad.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
    this.skyTex = new THREE.TextureLoader().load(skyUrl, (t) => { this.skyReady = true; });
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.skyTex.wrapS = THREE.RepeatWrapping; this.skyTex.wrapT = THREE.ClampToEdgeWrapping;
    this.skyTex.minFilter = THREE.LinearFilter; this.skyTex.magFilter = THREE.LinearFilter; this.skyTex.generateMipmaps = false;
    this.skyU = { uProj: { value: new THREE.Vector2() }, uViewInv: { value: this.viewInv }, uSky: { value: this.skyTex }, uFade: { value: 1 }, uGain: { value: 0.6 }, uLogFc: { value: 0 } };
    const skyMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.SKY_VERT, fragmentShader: S.SKY_FRAG, uniforms: this.skyU, depthTest: false, depthWrite: false, transparent: false });
    ADD(skyMat);          // si somma allo sfondo (nero nello spazio, azzurro di giorno visto dalla Terra), invece di coprirlo
    this.sky = new THREE.Mesh(quad, skyMat);
    this.sky.frustumCulled = false; this.sky.renderOrder = 0;
    scene.add(this.sky);
  }

  _build(count) {
    const gal = generateGalaxy(count, 42);
    const mk = (n, posArr, colArr) => {
      const g = new THREE.BufferGeometry();
      const pa = new THREE.BufferAttribute(posArr, 4), ca = new THREE.BufferAttribute(colArr, 4);
      g.setAttribute('aPos', pa); g.setAttribute('aCol', ca); g.setAttribute('position', pa);
      g.setDrawRange(0, n);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e30);
      return g;
    };
    const uni = () => ({
      uLogFc: { value: 0 }, uCam: { value: new THREE.Vector3() }, uView: { value: this.viewGal }, uProj: { value: new THREE.Vector2() },
      uHalfH: { value: 400 }, uMinPx: { value: 1 }, uRefPx: { value: 4 }, uMaxPoint: { value: 48 }, uFade: { value: 1 }, uGain: { value: 0.1 }, uTime: { value: 0 },
      uHideC: { value: new THREE.Vector3() }, uHideR: { value: 1 },
    });
    this.starU = uni();
    const sm = ADD(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.GALAXY_VERT, fragmentShader: S.GALAXY_FRAG, uniforms: this.starU, transparent: true, depthTest: false, depthWrite: false }));
    if (this.points) { this.scene.remove(this.points); this.points.geometry.dispose(); }
    this.points = new THREE.Points(mk(gal.count, gal.pos.subarray(0, gal.count * 4), gal.col.subarray(0, gal.count * 4)), sm);
    this.points.frustumCulled = false; this.points.renderOrder = 1;
    this.scene.add(this.points);
    // polvere
    const d = gal.dust;
    const dcol = new Float32Array(d.count * 4);
    for (let i = 0; i < d.count; i++) { dcol[4 * i] = d.op[i]; dcol[4 * i + 3] = 1; }
    this.dustU = uni();
    const dm = SUBTRACT(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.GALAXY_VERT, fragmentShader: S.DUST_FRAG, uniforms: this.dustU, transparent: true, depthTest: false, depthWrite: false }));
    if (this.dust) { this.scene.remove(this.dust); this.dust.geometry.dispose(); }
    this.dust = new THREE.Points(mk(d.count, d.pos, dcol), dm);
    this.dust.frustumCulled = false; this.dust.renderOrder = 2;
    this.scene.add(this.dust);
    this.count = gal.count;
  }

  rebuild(count) { if (count !== this.count) this._build(count); }

  // st: { camGal:[x,y,z] pc, dSun (pc), tMyr, domeGain, galGain, dustGain }
  update(view, st) {
    const tMyr = st.tMyr || 0;
    const sun = sunGalPos(tMyr);
    // stato del frame: vista galattica = vista equatoriale · galattico→equatoriale
    this.viewGal.multiplyMatrices(view.viewFromEq, G2E);
    this.viewInv.copy(this.viewGal).transpose();
    const dSun = st.dSun;
    // dissolvenze: il cielo cotto vale vicino al Sole, la galassia a punti da lontano
    const domeFade = 1 - smoothstep(Math.log(150), Math.log(2500), Math.log(Math.max(dSun, 1e-3)));
    const galFade = smoothstep(Math.log(250), Math.log(4000), Math.log(Math.max(dSun, 1e-3))) * (st.gone ?? 1);
    const hideR = 1800 * (1 - galFade) + 1e-3;
    this.sky.visible = domeFade > 0.004 && this.skyReady;
    this.skyU.uFade.value = domeFade;
    this.skyU.uGain.value = (st.domeGain ?? 0.6);
    this.skyU.uProj.value.set(view.proj[0], view.proj[1]);
    this.skyU.uViewInv.value = this.viewInv;
    // a scale intermedie la galassia riempie lo schermo ma ha solo ~10⁵ punti: per tenerla luminosa e continua come da lontano,
    // i punti si allargano quanto basta a coprire la superficie e il loro flusso cresce con l'area coperta (luminosità superficiale costante)
    const cam = st.camGal, Dc = Math.hypot(cam[0], cam[1], cam[2]);
    const Rg = 15000, cosT = Math.abs(cam[2]) / Math.max(Dc, 1);
    const omega = Math.PI * Rg * Rg * Math.max(cosT, 0.15) / Math.max(Dc * Dc, Rg * Rg * 0.5);
    const ppr = view.proj[1] * view.height * 0.5;                          // pixel CSS per radiante (approssimato)
    const Apx = Math.min(omega * ppr * ppr, view.width * view.height);
    const spacing = Math.sqrt(Apx / Math.max(1, this.count));
    const gm = Math.min(14, Math.max(1, Apx / 6.0e4));                     // area di riferimento: la galassia intera da lontano
    const minPx = Math.max(1, Math.min(view.maxPoint / view.pix, 1.5 * spacing)) * view.pix;
    const set = (u, gain) => {
      u.uCam.value.set(st.camGal[0], st.camGal[1], st.camGal[2]);
      u.uProj.value.set(view.proj[0], view.proj[1]);
      u.uHalfH.value = view.height * view.pix * 0.5;
      u.uMinPx.value = minPx; u.uRefPx.value = 3.5 * view.pix; u.uMaxPoint.value = view.maxPoint;
      u.uTime.value = tMyr; u.uGain.value = gain;
      u.uHideC.value.set(sun[0], sun[1], sun[2]); u.uHideR.value = hideR;
      u.uView.value = this.viewGal;
    };
    set(this.starU, (st.galGain ?? 0.05) * Math.max(0.0, galFade) * gm);
    this.starU.uFade.value = 1;
    set(this.dustU, (st.dustGain ?? 1.0) * Math.max(0.0, galFade) * Math.min(gm, 6));
    this.dustU.uFade.value = 1;
    this.points.visible = galFade > 0.004;
    this.dust.visible = galFade > 0.004;
    // quando il disco riempie gran parte dello schermo il bloom lo trasformerebbe in un velo bianco: il renderer lo attenua
    this.glare = galFade * smoothstep(0.15, 0.6, Apx / Math.max(1, view.width * view.height));
    return { domeFade, galFade };
  }
}
