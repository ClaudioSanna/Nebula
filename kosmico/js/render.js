// Motore di disegno: renderer WebGL2, due scene (A: cielo e stelle in parsec, B: Sistema Solare in km con profondità logaritmica),
// luce HDR con bagliore (bloom) e mappatura tonale. Qui vivono anche i livelli di qualità.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp } from './util.js';
import { livello, scheda } from './scudo.js';

// Livelli di qualità: il peso grafico si regola da qui (cursore nelle impostazioni).
export const QUALITY_ORDER = ['essenziale', 'equilibrata', 'cinema', 'ultra'];
export const QUALITY = {
  essenziale:  { label: { it: 'Essenziale', en: 'Essential' },  pixelCap: 1.0, bloom: 0.0,  bloomRadius: 0.5, galaxyN: 90000,  beltFrac: 0.45, starPx: 36 },
  equilibrata: { label: { it: 'Equilibrata', en: 'Balanced' },  pixelCap: 1.5, bloom: 0.55, bloomRadius: 0.6, galaxyN: 260000, beltFrac: 1.0,  starPx: 48 },
  cinema:      { label: { it: 'Cinema', en: 'Cinema' },         pixelCap: 2.0, bloom: 0.85, bloomRadius: 0.7, galaxyN: 420000, beltFrac: 1.0,  starPx: 64 },
  ultra:       { label: { it: 'Ultra', en: 'Ultra' },           pixelCap: 3.0, bloom: 1.05, bloomRadius: 0.8, galaxyN: 600000, beltFrac: 1.0,  starPx: 80 },
};

// disegna la scena A (cielo), azzera la profondità e disegna la scena B (corpi) sullo stesso bersaglio
class TwoScenePass extends Pass {
  constructor(sceneA, sceneB, camera) {
    super();
    this.sceneA = sceneA; this.sceneB = sceneB; this.camera = camera;
    this.needsSwap = false;
    this.back = new THREE.Color(0x000000);              // colore di fondo: nero nello spazio, azzurro di giorno visto dalla Terra
  }
  render(renderer, writeBuffer, readBuffer) {
    if (this.prima) this.prima(renderer);               // ciò che si disegna a parte e poi si posa nella scena (la Stazione Spaziale)
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    renderer.setClearColor(this.back, 1);
    renderer.clear(true, true, false);
    renderer.render(this.sceneA, this.camera);
    renderer.clearDepth();
    renderer.render(this.sceneB, this.camera);
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: livello() ? 'default' : 'high-performance', stencil: false, depth: true, preserveDrawingBuffer: false });
    gl.autoClear = false;
    gl.info.autoReset = false;               // i contatori si azzerano a mano, una volta per fotogramma
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.0;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.setClearColor(0x000000, 1);
    this.gl = gl;
    this.sceneA = new THREE.Scene();
    this.sceneB = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera();
    this.composer = new EffectComposer(gl);
    this.main = new TwoScenePass(this.sceneA, this.sceneB, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(64, 64), 0.5, 0.65, 0.9);
    // L'alone ai bordi dello schermo. La sfocatura, oltre il bordo, ripeteva all'infinito l'ultimo pixel: una luce forte che lo toccava (il Sole in volo, una stella che esce) raddoppiava il bagliore per un
    // fotogramma, un lampo. Fuori dallo schermo è buio. E in una striscia lungo il bordo le luci danno meno alone, così quello di chi entra (il centro della Galassia) cresce, invece di accendersi tutto insieme
    const cambia = (m, coppie) => { for (const [a, b] of coppie) { if (!m.fragmentShader.includes(a)) console.warn('alone: three.js è cambiato', a); m.fragmentShader = m.fragmentShader.split(a).join(b); } };
    for (const m of this.bloom.separableBlurMaterials) cambia(m, [['texture2D( colorTexture, vUv + uvOffset ).rgb', 'luce( vUv + uvOffset )'], ['texture2D( colorTexture, vUv - uvOffset ).rgb', 'luce( vUv - uvOffset )'],
      ['void main()', 'vec3 luce( vec2 p ) { vec2 d = step( vec2( 0.0 ), p ) * step( p, vec2( 1.0 ) ); return texture2D( colorTexture, p ).rgb * d.x * d.y; }\n void main()']]);
    cambia(this.bloom.materialHighPassFilter, [['mix( outputColor, texel, alpha );', 'mix( outputColor, texel, alpha ); vec2 b = smoothstep( vec2( 0.0 ), vec2( 0.1 ), min( vUv, 1.0 - vUv ) ); gl_FragColor *= b.x * b.y;']]);
    this.out = new OutputPass();
    cambia(this.out.material, [['gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor = vec4( texture2D( tDiffuse, vUv ).rgb, 1.0 );']]);     // niente trasparenze: le lasciava la polvere della Galassia, e le foto dello Studio uscivano bucate lungo i bracci
    this.composer.addPass(this.main);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.out);
    this.quality = 'equilibrata';
    this.forceSize = null;                  // dimensione esatta in pixel imposta (foto e video dello Studio): { w, h }
    this.autoScale = 1;                     // riduzione automatica della risoluzione se i fotogrammi calano
    this.pix = 1; this.cssW = 1; this.cssH = 1;
    const ctx = gl.getContext();
    const range = ctx.getParameter(ctx.ALIASED_POINT_SIZE_RANGE);
    this.maxPointHW = range && range[1] ? range[1] : 64;
    this.glInfo = { renderer: '', vendor: '' };
    try {
      const ext = ctx.getExtension('WEBGL_debug_renderer_info');
      if (ext) this.glInfo = { renderer: ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL), vendor: ctx.getParameter(ext.UNMASKED_VENDOR_WEBGL) };
    } catch (e) { /* niente */ }
    scheda(this.glInfo.renderer);
    this.setQuality('equilibrata');
  }

  get q() { return QUALITY[this.quality]; }

  setQuality(id) {
    if (!QUALITY[id]) id = 'equilibrata';
    this.quality = id;
    const q = QUALITY[id];
    this.bloom.enabled = q.bloom > 0;
    this.bloom.strength = q.bloom;
    this.bloom.radius = q.bloomRadius;
    this.resize(true);
  }

  // adatta bersaglio e canvas alla dimensione in pixel CSS e al rapporto di pixel scelto
  resize(force = false) {
    const c = this.canvas;
    const w = Math.max(1, Math.round(c.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(c.clientHeight || window.innerHeight));
    const dpr = window.devicePixelRatio || 1;
    if (this.forceSize) {
      const { w: fw, h: fh } = this.forceSize, k = fw / w, key = fw + 'x' + fh + '@' + w;
      if (!force && this._fkey === key) return false;
      this._fkey = key; this.cssW = fw / k; this.cssH = fh / k; this.pix = k;
      this.gl.setPixelRatio(1); this.gl.setSize(fw, fh, false);
      this.composer.setPixelRatio(1); this.composer.setSize(fw, fh);
      return true;
    }
    this._fkey = null;
    const pix = clamp(Math.min(dpr, this.q.pixelCap) * this.autoScale, 0.5, 4);
    if (!force && w === this.cssW && h === this.cssH && Math.abs(pix - this.pix) < 1e-3) return false;
    this.cssW = w; this.cssH = h; this.pix = pix;
    this.gl.setPixelRatio(pix);
    this.gl.setSize(w, h, false);
    this.composer.setPixelRatio(pix);
    this.composer.setSize(w, h);
    return true;
  }

  // vista del fotogramma a partire dalla camera della navigazione (posizione in km, doppia precisione)
  makeView(cam, jd) {
    const w = this.cssW, h = this.cssH, aspect = w / h;
    const th = Math.tan(cam.fov / 2);
    const R = cam.right, U = cam.up, B = cam.back;
    return {
      cam: cam.pos, da: cam.da, right: R, up: U, back: B, fov: cam.fov,
      proj: [1 / (aspect * th), 1 / th], width: w, height: h, pix: this.pix,
      near: 1e-3, far: 1e21, jd,
      viewFromEq: new THREE.Matrix3().set(R[0], R[1], R[2], U[0], U[1], U[2], B[0], B[1], B[2]),
      maxPoint: Math.min(this.maxPointHW, this.q.starPx),
    };
  }

  // colore di fondo dietro a tutto (0..1); nero di norma
  setBackdrop(r = 0, g = 0, b = 0) { this.main.back.setRGB(r, g, b, THREE.SRGBColorSpace); }
  // glare (0..1): una stella vicina occupa molto schermo. Il suo disco è così luminoso che il bloom lo spanderebbe su tutto lo schermo,
  // sbiancandolo (succedeva sul telefono vicino al Sole e ad Alfa Centauri): in quel caso il bloom si abbassa fino a un quinto.
  // spento (0..1): quanto bagliore togliere del tutto (nella caduta dentro il buco nero, dove il nero deve restare nero)
  render(glare = 0, spento = 0) {
    if (this.bloom.enabled) this.bloom.strength = this.q.bloom * (1 - 0.8 * Math.min(1, Math.max(0, glare))) * (1 - spento);
    this.gl.info.reset(); this.composer.render();
  }
}
