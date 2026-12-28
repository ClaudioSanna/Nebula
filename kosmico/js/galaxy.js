// La Via Lattea nella scena A: cielo "cotto" visto dal Sole, galassia a punti vista da fuori, polvere che oscura.
import * as THREE from 'three';
import * as S from './shaders.js';
import { generateGalaxy, sunGalPos, OM_SOLE, OM_BRACCI } from './galmodel.js';
import { GAL_TO_EQ_ROWS } from './astro.js';
import { smoothstep } from './util.js';

const G2E = new THREE.Matrix3().set(
  GAL_TO_EQ_ROWS[0][0], GAL_TO_EQ_ROWS[0][1], GAL_TO_EQ_ROWS[0][2],
  GAL_TO_EQ_ROWS[1][0], GAL_TO_EQ_ROWS[1][1], GAL_TO_EQ_ROWS[1][2],
  GAL_TO_EQ_ROWS[2][0], GAL_TO_EQ_ROWS[2][1], GAL_TO_EQ_ROWS[2][2],
), GIRO = new THREE.Matrix3();

const ADD = (m) => { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; return m; };
const SUBTRACT = (m) => {   // il colore di destinazione viene moltiplicato per (1 − colore)
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.ZeroFactor; m.blendDst = THREE.OneMinusSrcColorFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; return m;
};

export class Galaxy {
  constructor(scene, { count = 260000, skyUrl = './assets/tex/milkyway.jpg' } = {}) {
    this.scene = scene;
    this.count = count;
    this.viewGal = new THREE.Matrix3();
    this.viewInv = new THREE.Matrix3();
    this.piega = new THREE.Vector3(1, 1, 0); this.avanti = new THREE.Vector2(0, 1);      // la piega del disco e il giro in più: uguali per tutti (li scrive update)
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

    // il disco: la mappa della Via Lattea vista dall'alto (assets/tex/galassia.webp, disegnata da tools/kosmico/build_galassia.py), su un foglio a quadretti perché ai bordi si piega (js/piega.js)
    this.entra = 0; const n = 64, ang = new Float32Array(2 * (n + 1) ** 2), quadretti = new Uint16Array(6 * n * n), foglio = new THREE.BufferGeometry();
    for (let i = 0, k = 0, h = 0; i <= n; i++) for (let j = 0; j <= n; j++) { ang[k++] = 2 * j / n - 1; ang[k++] = 2 * i / n - 1; if (i < n && j < n) { const a = i * (n + 1) + j, b = a + n + 1; for (const v of [a, a + 1, b + 1, a, b + 1, b]) quadretti[h++] = v; } }
    foglio.setAttribute('aCorner', new THREE.BufferAttribute(ang, 2)); foglio.setAttribute('position', foglio.getAttribute('aCorner')); foglio.setIndex(new THREE.BufferAttribute(quadretti, 1)); foglio.boundingSphere = quad.boundingSphere;
    this.discoU = { uLogFc: { value: 0 }, uCam: { value: new THREE.Vector3() }, uView: { value: this.viewGal }, uProj: { value: new THREE.Vector2() }, uGiro: { value: 0 }, uMappa: { value: this.vuota }, uGain: { value: 1 }, uPiega: { value: this.piega } };
    this.disco = new THREE.Mesh(foglio, ADD(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.DISCO_VERT, fragmentShader: S.DISCO_FRAG, uniforms: this.discoU, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide })));
    this.disco.frustumCulled = false; this.disco.renderOrder = 0.9; this.disco.visible = false;
    scene.add(this.disco);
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
    if (!this.vuota) { this.vuota = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.vuota.needsUpdate = true; }
    const uni = () => ({
      uLogFc: { value: 0 }, uCam: { value: new THREE.Vector3() }, uView: { value: this.viewGal }, uProj: { value: new THREE.Vector2() },
      uHalfH: { value: 400 }, uMinPx: { value: 1 }, uRefPx: { value: 4 }, uMaxPoint: { value: 48 }, uFade: { value: 1 }, uGain: { value: 0.1 }, uTime: { value: 0 }, uGiro: { value: 0 },
      uHideC: { value: new THREE.Vector3() }, uHideR: { value: 1 }, uLato: { value: 0 }, uMappa: { value: this.vuota }, uTinta: { value: 0 }, uPiega: { value: this.piega }, uAvanti: { value: this.avanti },
    });
    this.starU = uni();
    const sm = ADD(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.GALAXY_VERT, fragmentShader: S.GALAXY_FRAG, uniforms: this.starU, transparent: true, depthTest: false, depthWrite: false }));
    if (this.points) { this.scene.remove(this.points); this.points.geometry.dispose(); }
    this.points = new THREE.Points(mk(gal.count, gal.pos.subarray(0, gal.count * 4), gal.col.subarray(0, gal.count * 4)), sm);
    this.points.frustumCulled = false; this.points.renderOrder = 1;
    this.scene.add(this.points);
    // Polvere e nucleo, dal più lontano al più vicino: la polvere dietro al centro, il nucleo, la polvere davanti. Con tutta la polvere sopra, la Galassia vista di taglio aveva un buco nero al posto del nucleo.
    // «cima» è il nucleo sopra a ogni polvere: da lontano la sua luce sta in due o tre pixel, e la polvere che gli cade davanti a caso lo accendeva e lo spegneva a ogni fotogramma
    const d = gal.dust, dcol = new Float32Array(d.count * 4);
    for (let i = 0; i < d.count; i++) { dcol[4 * i] = d.op[i]; dcol[4 * i + 3] = 1; }
    const da = (g, da, n) => { const o = new THREE.BufferGeometry(); for (const a of ['aPos', 'aCol', 'position']) o.setAttribute(a, g.getAttribute(a)); o.setDrawRange(da, n); o.boundingSphere = g.boundingSphere; return o; };
    const gd = mk(d.count, d.pos, dcol), gs = this.points.geometry; gs.setDrawRange(gal.nucleo, gal.count - gal.nucleo);
    for (const o of this.strati || []) { this.scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
    const strato = (g, frag, blend, order, lato) => { const u = uni(); u.uLato.value = lato; const o = new THREE.Points(g, blend(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.GALAXY_VERT, fragmentShader: frag, uniforms: u, transparent: true, depthTest: false, depthWrite: false }))); o.frustumCulled = false; o.renderOrder = order; this.scene.add(o); return o; };
    this.strati = [this.dietro, this.nucleo, this.dust, this.cima] = [strato(gd, S.DUST_FRAG, SUBTRACT, 2, -1), strato(da(gs, 0, gal.nucleo), S.GALAXY_FRAG, ADD, 2.2, 0), strato(da(gd, 0, d.count), S.DUST_FRAG, SUBTRACT, 2.4, 1), strato(da(gs, 0, gal.nucleo), S.GALAXY_FRAG, ADD, 2.6, 0)];
    this.count = gal.count;
  }

  rebuild(count) { if (count !== this.count) this._build(count); }

  // st: { camGal:[x,y,z] pc, dSun (pc), tMyr, domeGain, galGain, dustGain, mappa (quando è arrivata), dt, piega (js/piega.js) }
  update(view, st) {
    const tMyr = st.tMyr || 0, pg = st.piega, bracci = (-OM_BRACCI * tMyr) % (2 * Math.PI) + (pg ? pg.inPiu(-OM_BRACCI) : 0);
    if (pg) { this.piega.set(pg.volte, Math.cos(pg.fase), Math.sin(pg.fase)); this.avanti.set(pg.corsa, pg.resto); }
    const sun = sunGalPos(tMyr);
    // stato del frame: vista galattica = vista equatoriale · galattico→equatoriale
    this.viewGal.multiplyMatrices(view.viewFromEq, G2E);
    // il cielo cotto è quello di oggi: fra milioni di anni il Sole, girando, si porta dietro la direzione del centro
    const a = OM_SOLE * tMyr, ca = Math.cos(a), sa = Math.sin(a);
    this.viewInv.copy(this.viewGal).transpose().premultiply(GIRO.set(ca, -sa, 0, sa, ca, 0, 0, 0, 1));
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
      u.uTime.value = tMyr; u.uGiro.value = bracci; u.uGain.value = gain;
      u.uHideC.value.set(sun[0], sun[1], sun[2]); u.uHideR.value = hideR;
      u.uView.value = this.viewGal; u.uTinta.value = u.uLato.value ? 0 : this.entra; if (st.mappa) u.uMappa.value = st.mappa;
    };
    // La mappa entra in un secondo, quando è scaricata. Dove si vede lei, i punti e la polvere calano: la luce diffusa la fa lei, loro restano a fare le stelle e lo spessore
    this.entra = st.mappa ? Math.min(1, this.entra + (st.dt ?? 0.016) / 0.9) : 0;
    // Vicino al piano il foglio non si vede (ci si passerebbe attraverso), ma da fuori sì: di taglio la parte piatta svanisce da sé, e restano i bordi piegati
    const foglio = this.entra * Math.max(smoothstep(500, 2800, Math.abs(cam[2])), smoothstep(17000, 22000, Math.hypot(cam[0], cam[1]))), piatto = foglio * smoothstep(0.05, 0.34, cosT), taglio = 1 - smoothstep(0.03, 0.4, cosT), dU = this.discoU;
    this.disco.visible = foglio > 0.002 && galFade > 0.004;
    if (this.disco.visible) { dU.uCam.value.set(cam[0], cam[1], cam[2]); dU.uProj.value.set(view.proj[0], view.proj[1]); dU.uGiro.value = bracci; dU.uMappa.value = st.mappa; dU.uGain.value = (st.mappaGain ?? 0.82) * foglio * galFade * Math.min(1, Apx / 1200); }
    const luce = (st.galGain ?? 0.05) * Math.max(0.0, galFade) * gm * (1 - 0.78 * piatto) * (1 - 0.74 * taglio), buio = (st.dustGain ?? 1.0) * Math.max(0.0, galFade) * Math.min(gm, 6) * (1 - piatto) * Math.min(1, Math.max(0.07, 6 * cosT * cosT));      // di taglio i ciuffi si sovrappongono a centinaia: con la forza che hanno dall'alto facevano una sbarra nera
    const px = 600 / Math.max(Dc, 1) * ppr * view.pix, cima = 1 - smoothstep(6, 14, px);       // quando i ciuffi di polvere si riducono a pochi pixel il nucleo passa sopra, e più la Galassia rimpicciolisce meno luce manda: l'alone resta in proporzione
    set(this.starU, luce * Math.min(1, Apx / 1200)); this.starU.uFade.value = 1;       // piccola e lontana, la Galassia non diventa un faro: la luce cala con l'area
    for (const [o, g] of [[this.dietro, buio], [this.nucleo, luce * (1 - cima) * (1 - 0.35 * piatto)], [this.dust, buio], [this.cima, luce * 0.6 * cima * Math.min(1, px / 8)]]) { set(o.material.uniforms, g); o.visible = galFade > 0.004 && g > 1e-5; }
    this.points.visible = galFade > 0.004;
    // quando il disco riempie gran parte dello schermo il bloom lo trasformerebbe in un velo bianco: il renderer lo attenua
    this.glare = galFade * smoothstep(0.15, 0.6, Apx / Math.max(1, view.width * view.height));
    return { domeFade, galFade };
  }
}
