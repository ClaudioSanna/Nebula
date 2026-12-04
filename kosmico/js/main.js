// Kosmico — punto d'ingresso: collega mondo, motore di disegno, navigazione e interfaccia.
import { Renderer, QUALITY } from './render.js';
import { buildWorld } from './world.js';
import { BodyRenderer } from './bodies.js';
import { loadStarData, StarField, Constellations } from './stars.js';
import { Galaxy } from './galaxy.js';
import { DeepField } from './deepfield.js';
import { Nav } from './nav.js';
import { PC, AU, J2000, DEG, jdFromMs, vlen, vadd, vsub, vscale, vnorm, smoothstep, clamp } from './util.js';
import * as A from './astro.js';
import { sunGalPos } from './galmodel.js';
import { Place } from './place.js';
import { buildSolarSpecs } from './solarspecs.js';
import { Catalog } from './catalog.js';
import { UI } from './ui.js';
export { Place };

export class Kosmico {
  constructor(canvas) {
    this.canvas = canvas;
    this.R = new Renderer(canvas);
    this.world = buildWorld();
    this.bodies = new BodyRenderer(this.R.gl, this.R.sceneB, this.world);
    this.nav = new Nav(canvas);
    this.jd = jdFromMs(Date.now());
    this.speed = 1;                  // secondi simulati per secondo reale
    this.playing = true;
    this.mix = 0; this.mixTarget = 0;    // 0 = scala leggibile, 1 = scala vera
    this.places = new Map();
    this.layers = { constellations: false, orbits: true, labels: true, belts: true, markers: true, smallOrbits: false };
    this.orbitIds = new Set();       // corpi di cui mostrare l'orbita a prescindere dal livello (selezione, percorsi)
    this.exposure = 6.8;
    this.stats = { fps: 0, frames: 0 };
    this.last = 0; this.fpsAcc = 0; this.fpsN = 0;
    this.listeners = {};
    this.ready = false;
    this.paused = false;             // sospende il ciclo (per prove e per il rendering fotogramma per fotogramma)
    this.features = { tours: false, studio: false };
    this.installPrompt = null;
  }

  progress(f, text) {
    const bar = document.getElementById('msg-bar'); if (bar) bar.style.width = Math.round(f * 100) + '%';
    if (text) { const s = document.getElementById('msg-sub'); if (s) s.textContent = text; }
  }

  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, ...a) { for (const f of this.listeners[ev] || []) f(...a); }

  async init() {
    this.progress(0.1);
    const [sd, cons, solar, exo] = await Promise.all([
      loadStarData('./data/'),
      fetch('./data/constellations.json').then((r) => r.json()),
      fetch('./data/solar.json').then((r) => r.json()).catch((e) => { console.warn('solar.json non disponibile', e); return null; }),
      fetch('./data/exoplanets.json').then((r) => r.json()).catch((e) => { console.warn('exoplanets.json non disponibile', e); return null; }),
    ]);
    this.progress(0.55);
    this.starData = sd;
    this.bodies.sunIndex = sd.sunIndex;
    this.solar = solar;
    if (solar) for (const spec of buildSolarSpecs(solar)) { try { this.world.add(spec); } catch (e) { console.warn('corpo non aggiunto', spec.id, e.message); } }
    this.stars = new StarField(this.R.sceneA, sd);
    this.constellations = new Constellations(this.R.sceneA, cons);
    this.galaxy = new Galaxy(this.R.sceneA, { count: this.R.q.galaxyN });
    this.deepfield = new DeepField(this.R.sceneA);
    this.bodies.pix = this.R.pix;

    // luoghi speciali
    this.addPlace(new Place('milkyway', { kind: 'galaxy', name: { it: 'Via Lattea', en: 'Milky Way' }, importance: 1,
      getPos: (k) => { const t = (k.jd - J2000) / 365.25e6; const s = sunGalPos(t); return vscale(A.galToEq([-s[0], -s[1], -s[2]]), PC); } }));

    this.world.update(this.jd, this.mix);
    this.updatePlaces();
    // catalogo, luoghi del cielo profondo e interfaccia
    this.catalog = new Catalog(this);
    this.catalog.build(exo);
    for (const e of this.catalog.list) if (e.deep) this.catalog.ensure(e.id);
    this.updatePlaces();
    this.progress(0.8);
    this.sunSide('earth', 6e5);     // provvisorio: l'apertura da Monte d'Accoddi arriva con il Sistema Solare completo
    this.ui = new UI(this);
    this.ui.init();
    this.ready = true;
    this.progress(1);
    this.emit('ready');
    requestAnimationFrame(this.frame);
    setTimeout(() => { const m = document.getElementById('msg'); if (m) m.classList.add('done'); }, 350);
  }

  addPlace(p) { this.places.set(p.id, p); return p; }
  updatePlaces() { for (const p of this.places.values()) p.update(this); }
  find(id) { return this.world.get(id) || this.places.get(id) || (this.catalog ? this.catalog.ensure(id) : null); }

  setQuality(id) {
    this.R.setQuality(id);
    this.galaxy && this.galaxy.rebuild(this.R.q.galaxyN);
    this.bodies.pix = this.R.pix;
    for (const [k, b] of Object.entries(this.bodies.belts)) {
      const n = b.mesh.geometry.getAttribute('position').count;
      b.mesh.geometry.setDrawRange(0, Math.floor(n * this.R.q.beltFrac));
    }
    this.emit('quality', id);
  }

  frame = (t) => {
    requestAnimationFrame(this.frame);
    if (this.paused) return;
    const dt = this.last ? Math.min(0.1, (t - this.last) / 1000) : 0.016;
    this.last = t;
    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsAcc > 0.5) { this.stats.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; }
    this.step(dt);
  };

  step(dt) {
    this.R.resize();
    if (this.playing) this.jd += dt * this.speed / 86400;
    this.mix += (this.mixTarget - this.mix) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(this.mix - this.mixTarget) < 1e-4) this.mix = this.mixTarget;
    this.world.update(this.jd, this.mix);
    this.updatePlaces();
    this.nav.update(dt, this.R.cssW / this.R.cssH);
    const view = this.R.makeView(this.nav.cam, this.jd);
    this.view = view;
    this.draw(view);
    this.stats.frames++;
    this.emit('frame', view, dt);
  }

  draw(view) {
    const camPc = vscale(view.cam, 1 / PC);
    const dSun = vlen(camPc);
    const tMyr = (view.jd - J2000) / 365.25e6;
    const sg = sunGalPos(tMyr);
    const eg = A.eqToGal(camPc);
    const camGal = [sg[0] + eg[0], sg[1] + eg[1], sg[2] + eg[2]];
    const dist = this.nav.dist;
    // quanto è vicina la camera al Sistema Solare
    const starFade = 1 - smoothstep(Math.log(500), Math.log(9000), Math.log(Math.max(dSun, 1e-9)));
    const g = this.galaxy.update(view, { camGal, dSun, tMyr, domeGain: 0.75, galGain: 0.055, dustGain: 1.0 });
    this.constellations.update(view, this.layers.constellations, 1 - smoothstep(Math.log(60), Math.log(400), Math.log(Math.max(dSun, 1e-9))));
    // livelli del Sistema Solare in funzione della distanza dalla camera al Sole
    const dSunKm = dSun * PC;
    const mk = dSunKm < 5 * AU ? 9 : dSunKm < 60 * AU ? 3 : 2;
    this.bodies.showOrbits = this.layers.orbits; this.bodies.showBelts = this.layers.belts; this.bodies.showMarkers = this.layers.markers;
    this.bodies.update(view, { markerLevel: mk, orbitLevel: this.layers.smallOrbits ? 3 : 2, orbitIds: this.orbitIds, orbitAlpha: 0.5, belts: { main: dSunKm < 40 * AU, trojan: dSunKm < 40 * AU, kuiper: dSunKm > 3 * AU && dSunKm < 4e4 * AU, oort: dSunKm > 3e3 * AU && dSunKm < 4e6 * AU } });
    this.stars.update(view, this.exposure, starFade, this.bodies.starSkips);   // dopo i corpi: sa quali stelle sono già disegnate come corpi
    this.deepfield.update(view, 1);
    this.R.render();
    this.fades = { dSun, starFade, ...g };
  }

  // ----------------------------------------------------------------------------------------- comandi
  goto(id, dist, yaw, pitch) {
    const t = typeof id === 'string' ? this.find(id) : id;
    if (!t) return false;
    this.nav.jumpTo(t, dist, yaw, pitch);
    this.updatePlaces();
    return true;
  }
  fly(id, opts) {
    const t = typeof id === 'string' ? this.find(id) : id;
    if (!t) return false;
    this.nav.flyTo(t, opts);
    return true;
  }
  // camera sul lato illuminato dal Sole (prove e inquadrature iniziali); off = angolo laterale in radianti, elev = elevazione
  sunSide(id, dist, off = 0.5, elev = 0.25) {
    const t = typeof id === 'string' ? this.find(id) : id;
    if (!t) return false;
    this.world.update(this.jd, this.mix); this.updatePlaces();
    this.nav.jumpTo(t, dist);
    const dir = vnorm(vsub(this.world.sun.dpos, t.dpos));
    this.nav._setFromWorldDir(dir, t);
    this.nav.yaw += off; this.nav.pitch = elev;
    return true;
  }
  // un solo fotogramma di prova, con il tempo dato
  renderNow(dt = 0.016) { this.step(dt); }

  debugApi() {
    const k = this;
    return {
      get ready() { return k.ready; },
      goto: (id, d, y, p) => k.goto(id, d, y, p),
      sunSide: (id, d, o, e) => k.sunSide(id, d, o, e),
      fly: (id, o) => k.fly(id, o),
      renderNow: (n = 1) => { for (let i = 0; i < n; i++) k.renderNow(); },
      pause: (v = true) => { k.paused = v; },
      setJd: (jd) => { k.jd = jd; },
      setSpeed: (s) => { k.speed = s; },
      setMix: (m) => { k.mix = k.mixTarget = m; },
      quality: (q) => k.setQuality(q),
      layers: (o) => Object.assign(k.layers, o),
      exposure: (e) => { k.exposure = e; },
      yawPitch: (y, p) => { if (y !== undefined) k.nav.yaw = y; if (p !== undefined) k.nav.pitch = p; },
      stats: () => ({ fps: k.stats.fps, frames: k.stats.frames, calls: k.R.gl.info.render.calls, points: k.R.gl.info.render.points, tris: k.R.gl.info.render.triangles,
        pix: k.R.pix, size: [k.R.cssW, k.R.cssH], gl: k.R.glInfo, jd: k.jd, dist: k.nav.dist, fades: k.fades, maxPoint: k.R.maxPointHW }),
      app: k,
    };
  }
}

async function boot() {
  const canvas = document.getElementById('c');
  const msg = document.getElementById('msg');
  try {
    const app = new Kosmico(canvas);
    window.__app = app;
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); app.installPrompt = e; if (app.ui) app.ui._buildSettings(); });
    await app.init();
    window.__k = app.debugApi();
  } catch (e) {
    console.error(e);
    const sub = document.getElementById('msg-sub');
    if (msg) msg.classList.remove('done');
    if (sub) { sub.className = 'msg-err'; sub.textContent = 'Kosmico non riesce a partire: ' + (e && e.message ? e.message : e); }
  }
}
boot();
