// Kosmico — punto d'ingresso: collega mondo, motore di disegno, navigazione e interfaccia.
import { Renderer, QUALITY } from './render.js';
import { buildWorld } from './world.js';
import { Gravity } from './gravity.js';
import { BodyRenderer } from './bodies.js';
import { loadStarData, StarField, Constellations } from './stars.js';
import { Galaxy } from './galaxy.js';
import { DeepField } from './deepfield.js';
import { Cosmos } from './cosmos.js';
import { tr } from './i18n.js';
import { Volumes } from './volumes.js';
import { BuchiNeri } from './buconero.js';
import { Neutroni } from './neutroni.js';
import { Supernova } from './supernova.js';
import { Quasar } from './quasar.js';
import { Piega } from './piega.js';
import { neb3d } from './nebulae.js';
import { Nav } from './nav.js';
import { PC, AU, J2000, DEG, jdFromMs, vlen, vadd, vsub, vscale, vdot, vcross, vnorm, smoothstep, clamp, prendi } from './util.js';
import * as A from './astro.js';
import { sunGalPos } from './galmodel.js';
import { Place } from './place.js';
import { buildSolarSpecs } from './solarspecs.js';
import { Catalog } from './catalog.js';
import { UI } from './ui.js';
import { Intro, STORE_SEEN, SITE } from './intro.js';
import { Tours } from './tours.js';
import { Sound } from './sound.js';
import { Studio } from './studio.js';
import { Sky } from './sky.js';
import { Compare } from './compare.js';
import { Panels } from './kit.js';
import { guardia, pausa, livello } from './scudo.js';
import { Hub, Coach } from './hub.js';
import { Ospite } from './ospite.js';
import { Share } from './share.js';
import { Here } from './here.js';
import { Calendar } from './calendar.js';
import { Names } from './names.js';
import { Rigel } from './rigel.js';
import { Ask } from './ask.js';
import { Diag } from './diag.js';
import { Editor } from './editor.js';
import { Lab } from './lab.js';
import { Calm } from './calm.js';
import { Inizio } from './inizio.js';
import { Accoddi } from './accoddi.js';
import { SunLife } from './sunlife.js';
import { Mixer } from './mixer.js';
export { Place };

const STORE_STATE = 'kosmico.state';
// quanto lontano si va nel tempo: quattro miliardi e mezzo di anni fa i pianeti stavano nascendo, fra cinque il Sole comincia a morire
const CONFINI = [J2000 - 4.5e9 * 365.25, J2000 + 5e9 * 365.25];

export class Kosmico {
  constructor(canvas) {
    this.canvas = canvas;
    this.R = new Renderer(canvas);
    this.world = buildWorld();
    this.gravity = new Gravity(); this.world.gravity = this.gravity;     // telo di gravità (livello opzionale)
    this.bodies = new BodyRenderer(this.R.gl, this.R.sceneB, this.world);
    this.R.main.prima = (gl) => { if (this.bodies.stazione) this.bodies.stazione.disegna(gl); };
    this.nav = new Nav(canvas); this.nav.rFin = (o) => this.world.raggio(o, this.mixTarget);
    this.jd = jdFromMs(Date.now());
    this.speed = 1;                  // secondi simulati per secondo reale
    this.playing = true;
    this.mix = 0; this.mixTarget = 0;    // 0 = scala leggibile, 1 = scala vera
    this.places = new Map();
    this.layers = { constellations: false, orbits: true, labels: true, belts: true, markers: true, smallOrbits: false, gravity: false };
    this.orbitIds = new Set();       // corpi di cui mostrare l'orbita a prescindere dal livello (selezione, percorsi)
    this.exposure = 6.8;
    this.stats = { fps: 0, frames: 0 };
    this.last = 0; this.fpsAcc = 0; this.fpsN = 0;
    this.listeners = {};
    this.ready = false;
    this.paused = false;             // sospende il ciclo (per prove e per il rendering fotogramma per fotogramma)
    this.features = { tours: true, studio: true };
    this.installPrompt = null;
    this.panels = new Panels(this);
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
      prendi('./data/constellations.json'),
      prendi('./data/solar.json').catch((e) => { console.warn('solar.json non disponibile', e); return null; }),
      prendi('./data/exoplanets.json').catch((e) => { console.warn('exoplanets.json non disponibile', e); return null; }),
    ]);
    this.progress(0.55);
    this.starData = sd;
    this.bodies.sunIndex = sd.sunIndex; this.bodies.catalogo = (i, k) => sd.f[i * 8 + k];
    this.solar = solar;
    if (solar) for (const spec of buildSolarSpecs(solar)) { try { this.world.add(spec); } catch (e) { console.warn('corpo non aggiunto', spec.id, e.message); } }
    this.stars = new StarField(this.R.sceneA, sd);
    this.constellations = new Constellations(this.R.sceneA, cons);
    this.galaxy = new Galaxy(this.R.sceneA, { count: this.R.q.galaxyN });
    this.deepfield = new DeepField(this.R.sceneA);
    this.cosmos = new Cosmos(this.R.sceneA);
    this.cosmos.onFail = () => { if (this.panels) this.panels.toast(tr({ it: 'Le galassie si scaricano la prima volta che arrivi qui: serve la rete. Riprovo da solo.', en: 'Galaxies are downloaded the first time you get here: a connection is needed. I will keep trying.' }), 5000); };
    this.volumes = new Volumes(this.R.sceneA, this.deepfield); this.volumes.quality = this.R.quality;
    this.buchi = new BuchiNeri(this.R.sceneA, this.galaxy.skyTex); this.neutroni = new Neutroni(this.R.sceneA, this.galaxy.skyTex); this.supernova = new Supernova(this.R.sceneA, this.galaxy.skyTex); this.quasar = new Quasar(this.R.sceneA, this.galaxy.skyTex);
    this.piega = new Piega(this); this.modelli = [this.buchi, this.neutroni, this.supernova, this.quasar, this.piega]; for (const m of this.modelli) m.quality = this.R.quality;
    this.bodies.pix = this.R.pix;

    // luoghi speciali
    this.addPlace(new Place('milkyway', { kind: 'galaxy', name: { it: 'Via Lattea', en: 'Milky Way' }, importance: 1, extra: { viewDist: 1.5e18 },   // senza questa distanza i viaggi la inquadravano da 5 km, cioè dal suo centro: schermo nero
      getPos: (k) => { const t = (k.jd - J2000) / 365.25e6; const s = sunGalPos(t); return vscale(A.galToEq([-s[0], -s[1], -s[2]]), PC); } }));

    this.world.update(this.jd, this.mix);
    this.updatePlaces();
    // catalogo, luoghi del cielo profondo e interfaccia
    this.catalog = new Catalog(this);
    this.catalog.build(exo);
    for (const e of this.catalog.list) if (e.deep) this.catalog.ensure(e.id);
    // Monte d'Accoddi: il luogo da cui parte l'apertura, sulla superficie della Terra
    this.addPlace(new Place('accoddi', { kind: 'place', name: { it: 'Monte d’Accoddi', en: 'Monte d’Accoddi' }, importance: 2, drad: 3, card: 'accoddi', getPos: (k) => {
      const e = k.world.get('earth'), la = SITE.lat * DEG, lo = SITE.lon * DEG, M = e.rotM;
      const v = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
      const n = [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
      return vadd(e.dpos, vscale(n, e.drad));
    } }));
    this.updatePlaces();
    this.catalog._push({ id: 'accoddi', kind: 'place', name: { it: 'Monte d’Accoddi', en: 'Monte d’Accoddi' }, keys: ['monte d accoddi', 'accoddi', 'altare di monte d accoddi', 'sassari', 'altare preistorico'], imp: 2, sub: { it: 'Sito archeologico · Sassari', en: 'Archaeological site · Sassari' } });
    this.catalog.list.sort((a, b) => a.imp - b.imp);
    this.progress(0.8);
    this.sunSide('earth', 6e5);     // inquadratura di ripiego, se non c'è né apertura né stato salvato
    this.sound = new Sound(this);
    this.ui = new UI(this);
    this.ui.init();
    this.intro = new Intro(this);
    this.tours = new Tours(this);
    this.studio = new Studio(this);
    this.sky = new Sky(this);
    this.compare = new Compare(this);
    this.share = new Share(this);
    this.here = new Here(this);
    this.calendar = new Calendar(this);
    this.names = new Names(this);
    this.rigel = new Rigel(this);
    this.ask = new Ask(this);
    this.diag = new Diag(this);
    this.editor = new Editor(this);
    this.lab = new Lab(this);
    this.calm = new Calm(this);
    this.inizio = new Inizio(this);
    this.altare = new Accoddi(this);
    this.sunlife = new SunLife(this);
    this.mixer = new Mixer(this);
    this.hub = new Hub(this);
    this.coach = new Coach(this);
    this.ospite = new Ospite(this);
    this.ui._buildSettings();
    // all'avvio: la prima volta (o con ?intro) l'apertura da Monte d'Accoddi; poi si riparte da dove si era rimasti (o ?nointro per saltare tutto)
    const q = new URLSearchParams(location.search);
    const link = this.share.parse(location.hash);        // un link condiviso salta l'apertura e porta direttamente lì
    if (link) this.share._clearHash();
    const tlink = this.editor.parseLink(location.hash);  // un viaggio costruito da un amico: salta l'apertura e lo offre
    if (tlink) this.editor._clearHash();
    const nlink = this.inizio.dalLink(location.hash);    // un link a una teoria sulla nascita dell'universo
    if (nlink) this.share._clearHash();
    const alink = this.altare.dalLink(location.hash);    // un link all'altare com'era
    if (alink) this.share._clearHash();
    let seen = false; try { seen = !!localStorage.getItem(STORE_SEEN); } catch (e) { /* niente */ }
    if (link || tlink || nlink || alink) { this.restoreState(); this.daLink = link ? link.id : true; }      // la guida del primo ingresso aspetta (hub.js): chi arriva da un link vuole vedere quello che c'è
    else if (!q.has('nointro')) {
      if ((q.has('intro') || !seen) && livello() < 2) await this.intro.start();      // se la scheda grafica si è appena fermata due volte, niente apertura (scudo.js)
      else this.restoreState();
    }
    this._bindLifecycle();
    // uso senza rete: si attiva solo su indirizzi pubblici (https), o con ?sw in locale
    if ('serviceWorker' in navigator && !q.has('nosw') && (location.protocol === 'https:' || q.has('sw')) && (!/^(localhost|127\.)/.test(location.hostname) || q.has('sw'))) { const was = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then((reg) => { if (!was) this._warmCache(reg); else this._watchUpdate(reg); }).catch(() => {}); }
    try { sessionStorage.removeItem('kosmico-ripara'); sessionStorage.removeItem('kosmico-prove'); } catch (e) { /* niente */ }
    this.ready = true;
    this.progress(1);
    this.emit('ready');
    if (this.daLink) setTimeout(() => { this.daLink = null; }, link ? 60000 : 5000);
    if (tlink) setTimeout(() => this.editor.offer(tlink), 900);
    if (nlink) setTimeout(() => this.inizio.apri(nlink), 500);
    if (alink) setTimeout(() => this.altare.apri(alink), 500);
    if (link) setTimeout(() => { if (this.share.apply(link, { first: true })) return; this.daLink = null; this.panels.toast({ it: 'Non trovo il luogo di questo link.', en: 'I cannot find the place of this link.' }); }, 700);
    requestAnimationFrame(this.frame);
    setTimeout(() => { const m = document.getElementById('msg'); if (m) m.classList.add('done'); }, 350);
  }

  addPlace(p) { this.places.set(p.id, p); return p; }
  updatePlaces() { this.galassiaOra = A.galassia(this.jd); for (const p of this.places.values()) p.update(this); }
  find(id) { return this.world.get(id) || this.places.get(id) || (this.catalog ? this.catalog.ensure(id) : null); }

  setQuality(id) {
    this.R.setQuality(id);
    this.galaxy && this.galaxy.rebuild(this.R.q.galaxyN);
    if (this.volumes) this.volumes.quality = this.R.quality;
    for (const m of this.modelli || []) m.quality = this.R.quality;
    this.bodies.pix = this.R.pix;
    for (const [k, b] of Object.entries(this.bodies.belts)) {
      const n = b.mesh.geometry.getAttribute('position').count;
      b.mesh.geometry.setDrawRange(0, Math.floor(n * this.R.q.beltFrac));
    }
    this.emit('quality', id);
  }

  // La prima volta il service worker non controlla ancora la pagina, quindi i file già scaricati non passano da lui: gli si passa l'elenco
  // (quello che il browser sa di aver caricato), così già alla prima visita l'app si riapre anche senza rete.
  // se mentre l'app è aperta si scarica una versione nuova (appena pubblicata), lo si dice: un tocco e riparte aggiornata. Senza tocco, parte da sola alla prossima apertura.
  _watchUpdate(reg) {
    let done = false;
    const tell = () => {
      if (done || !reg.waiting) return; done = true;
      this.panels.banner({ it: 'Nuova versione pronta · tocca per aggiornare', en: 'New version ready · tap to update' }, () => window.__kSW ? window.__kSW.apply(reg) : location.reload(), 'upd');
    };
    const follow = (w) => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') tell(); }); };
    reg.addEventListener('updatefound', () => follow(reg.installing));
    follow(reg.installing); tell();
    reg.update().catch(() => {});     // il browser, da solo, controlla solo quando il service worker è a riposo: può passare molto tempo
  }

  _warmCache(reg) {
    if (!reg || !reg.active) return;
    setTimeout(() => {
      try {
        const urls = [...new Set(performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.startsWith(location.origin)))];
        reg.active.postMessage({ warm: urls.concat(location.href.split('#')[0].split('?')[0]) });
      } catch (e) { /* niente */ }
    }, 6000);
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
    if (this.inizio && this.inizio.attivo) { if (!this.inizio.ripresa) this.inizio.passo(dt); this.stats.frames++; return; }          // «Come è nato l'universo» disegna al posto del cielo
    if (this.altare && this.altare.attivo) { this.altare.passo(dt); this.stats.frames++; return; }                                             // e così Monte d'Accoddi com'era
    if (this.playing) this.jd += dt * this.speed / 86400;
    if (!(this.jd >= CONFINI[0] && this.jd <= CONFINI[1])) this._confine();
    const passo = this.playing ? this.speed / 86400 : 0; A.scorriStelle(dt, passo / 365.25, this.world.jd); this.world.scorri(dt, passo);
    this.mix += (this.mixTarget - this.mix) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(this.mix - this.mixTarget) < 1e-4) this.mix = this.mixTarget;
    this.gravity.set(!!this.layers.gravity && !(this.intro && this.intro.active) && !(this.sky && this.sky.active));
    this.gravity.step(dt);
    this.world.update(this.jd, this.mix);
    this.updatePlaces();
    this.dt = dt;
    const intro = this.intro && this.intro.active;
    if (intro) this.intro.update(dt);
    if (this.supernova) this.supernova.tempo(this);                          // se la data cambia, cambia anche quanto è grande la supernova: la camera la segue
    if (this.sky && this.sky.seguito) this.sky.insegui();
    this.nav.update(dt, this.R.cssW / this.R.cssH);
    if (!intro) { const st = this.bodies.stazione; if (st && st.volte > 1) this._misuraVera(st, dt); }
    const view = this.R.makeView(this.nav.cam, this.jd);
    this.view = view;
    if (this.sky && this.sky.onEarth) this.sky._atmosphere(view);             // il colore del cielo si decide prima di disegnare: deciso dopo, valeva dal fotogramma seguente, e aprendo «Cielo da qui» di giorno il primo era notte
    // finché la mappa dell'apertura copre tutto lo schermo, il cielo 3D sotto non si disegna
    if (intro && this.intro.alt.su) this.intro.alt.disegna();                 // Monte d'Accoddi com'era, sotto la mappa
    else if (!(intro && this.intro.mapAlpha > 0.995)) this.draw(view);
    this.stats.frames++;
    this._saveT = (this._saveT || 0) + dt;
    if (this._saveT > 4) { this._saveT = 0; this.saveState(); }
    this.emit('frame', view, dt);
  }

  // ----------------------------------------------------------------------------------------- stato salvato: si riparte da dove si era rimasti
  saveState() {
    if (!this.ready || (this.intro && this.intro.active)) return;
    const nav = this.nav, q = nav.arrivo, tgt = q.t;
    if (!tgt || !tgt.id || tgt.id === 'intro-focus') return;
    const nowJd = jdFromMs(Date.now());
    const o = { v: 1, id: tgt.id, dist: q.dist, yaw: q.yaw, pitch: q.pitch,
      jd: this.jd, speed: this.speed, playing: this.playing, live: this.playing && this.speed === 1 && Math.abs(this.jd - nowJd) < 60 / 86400, tavola: !!nav.tavola, t: Date.now() };
    this._live = o.live;
    try { localStorage.setItem(STORE_STATE, JSON.stringify(o)); } catch (e) { /* niente */ }
  }
  restoreState() {
    let o = null;
    try { o = JSON.parse(localStorage.getItem(STORE_STATE) || 'null'); } catch (e) { /* niente */ }
    if (!o || o.v !== 1 || !(o.dist > 0)) return false;
    const t = this.find(o.id);
    if (!t) return false;
    if (o.live) { this.jd = jdFromMs(Date.now()); this.speed = 1; this.playing = true; }
    else if (isFinite(o.jd)) { this.jd = o.jd; this.speed = o.speed || 1; this.playing = o.playing !== false; }
    if (!(this.jd >= CONFINI[0] && this.jd <= CONFINI[1])) this._confine(true);
    try {
      this.world.update(this.jd, this.mix); this.updatePlaces();
      this.nav.tavola = !!o.tavola; this.nav.tavolaMix = o.tavola ? 1 : 0;
      this.nav.jumpTo(t, o.dist, o.yaw, o.pitch);
      return true;
    } catch (e) {                                                            // un punto di partenza salvato non deve mai impedire di partire: si dimentica
      try { localStorage.removeItem(STORE_STATE); } catch (x) { /* niente */ }
      this.jd = jdFromMs(Date.now()); this.speed = 1; this.playing = true; this.world.update(this.jd, this.mix); this.updatePlaces(); return false;
    }
  }
  // in fondo al tempo l'orologio si ferma, e dice dove la storia continua
  _confine(zitto) {
    const prima = this.jd < CONFINI[0]; if (!isFinite(this.jd)) { this.jd = jdFromMs(Date.now()); this.speed = 1; return; }
    this.jd = clamp(this.jd, ...CONFINI); this.playing = false; if (zitto || !this.ui) return; this.ui.updateTime(true);
    this.panels.toast(prima ? { it: 'Più indietro i pianeti non c’erano ancora: lo racconta «Origine», in Scopri.', en: 'Further back the planets were not there yet: “Origin”, in Discover, tells that story.' } : { it: 'Più in là il Sole si spegne: lo racconta «Il Sole nel tempo», in Scopri.', en: 'Further on the Sun dies: “The Sun through time”, in Discover, tells that story.' }, 5200);
  }
  _bindLifecycle() {
    const save = () => this.saveState();
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') save();
      else if (this._live && !(this.intro && this.intro.active)) { this.jd = jdFromMs(Date.now()); if (this.ui) this.ui.updateTime(true); }   // rientrando, l'orologio "dal vivo" ritorna all'ora vera
    });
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
    // Fra i duemila e i ventimila anni luce dal Sole lo schermo si faceva quasi nero: le stelle del catalogo da lì sono fioche e i punti della Galassia, da così vicino, pochi e tenui.
    // Le prime restano accese un po' di più (magnitudini in più con la distanza), i secondi si accendono prima
    const starFade = 1 - smoothstep(Math.log(600), Math.log(12000), Math.log(Math.max(dSun, 1e-9))), starPiu = 1.1 * Math.log2(Math.max(1, dSun / 600));
    const alba = 1 + 2 * smoothstep(700, 2500, dSun) * (1 - smoothstep(4000, 11000, dSun));
    const day = (this.sky && this.sky.day) || 0;                  // di giorno, visto dalla Terra, stelle e Via Lattea si spengono
    // da milioni di parsec la Via Lattea è un puntino: i suoi 400.000 punti, tutti nello stesso pixel, farebbero un faro. Si spegne e resta una galassia fra le altre
    const gone = 1 - smoothstep(Math.log(4e6), Math.log(2.2e7), Math.log(Math.max(dSun, 1)));
    // la mappa della Via Lattea si chiede appena si esce dai dintorni del Sole, o quattro secondi dopo l'avvio: quando la Galassia compare c'è già
    if (dSun > 30 || (this._pronta4 ||= performance.now() + 4000) < performance.now()) this.bodies.tex.get('galassia');
    this.piega.passo(this.dt || 0, tMyr);
    const g = this.galaxy.update(view, { piega: this.piega, mappa: this.bodies.tex.isReady('galassia') ? this.bodies.tex.get('galassia') : null, dt: this.dt, camGal, dSun, tMyr, gone, domeGain: 0.75 * (1 - day), galGain: 0.055 * alba * (1 - day), dustGain: 1.0 });
    const figure = 1 - smoothstep(3e4, 1e5, Math.abs(tMyr) * 1e6);                 // le costellazioni sono di oggi: in centomila anni le stelle si spostano e le figure si sciolgono
    this.constellations.update(view, this.layers.constellations && figure > 0, figure * (1 - smoothstep(Math.log(60), Math.log(400), Math.log(Math.max(dSun, 1e-9)))), this.intro && this.intro.active ? this.intro.orione : null);
    // livelli del Sistema Solare in funzione della distanza dalla camera al Sole
    const dSunKm = dSun * PC;
    // fasce e marcatori si accendono e si spengono con la distanza per gradi: con una soglia netta sparivano in un fotogramma
    const far = (a, b) => 1 - smoothstep(a * AU, b * AU, dSunKm), near = (a, b) => smoothstep(a * AU, b * AU, dSunKm), rado = (a) => Math.min(1, Math.pow(a * AU / dSunKm, 1.5));      // rado: da lontano i puntini di una fascia si ammucchiano in pochi pixel; con meno luce ciascuno il Sole non diventa una palla bianca
    // fuori dalla Via Lattea il Sole e i pianeti non hanno più un segno loro: resta il nome della galassia
    const out = 1 - smoothstep(1.5e19, 5e19, dSunKm);
    const markFade = (imp) => (imp <= 2 ? out : imp <= 3 ? far(50, 70) : far(4, 6)) * (1 - this.piega.vic);      // guardando la piega della Via Lattea il Sole ha la sua targhetta, che gira con lui
    this.bodies.showOrbits = this.layers.orbits; this.bodies.showBelts = this.layers.belts && !this.gravity.on; this.bodies.showMarkers = this.layers.markers;
    this.bodies.esposizione = this.exposure + starPiu; this.bodies.giorno = day;
    this.bodies.update(view, { dt: this.dt || 0, dayDim: day, aria: this.sky && this.sky.onEarth ? this.R.main.back : null, suolo: this.sky && this.sky.obj, markFade, orbitLevel: this.layers.smallOrbits ? 3 : 2, orbitIds: this.orbitIds, orbitAlpha: 0.5, gravity: this.gravity, gravTarget: this.nav.target, gravDist: this.nav.dist, belts: { main: rado(14) * far(22, 48), trojan: rado(14) * far(22, 48), kuiper: near(2, 5) * rado(75) * far(400, 1500), oort: near(2e3, 6e3) * far(2e6, 5e6) } });
    const discs = this.bodies.items.filter((i) => i.rpx > 12 && i.body.visible && i.body.active !== false && i.body.kind !== 'star' && i.body.kind !== 'probe').sort((a, b) => b.rpx - a.rpx).slice(0, 2)
      .map((i) => { const v = vsub(i.body.dpos, view.cam), d = vlen(v); return { dir: vscale(v, 1 / d), ang: Math.asin(Math.min(1, i.body.drad / d)) }; });
    { const t = this.nav.flight ? this.nav.flight.target : this.nav.target, s = t && (t.root || t); this.stars.uniforms.uHero.value = !s ? -1 : s === this.world.sun ? this.bodies.sunIndex : s.hyg >= 0 ? s.hyg : -1; }      // la stella verso cui si vola, o quella del mondo verso cui si vola: tornando a casa il Sole spariva nel tratto più veloce
    this.stars.update(view, this.exposure + starPiu, starFade * (1 - day), this.bodies.starSkips, discs, this.dt);   // dopo i corpi: sa quali stelle sono già disegnate come corpi
    const tgt = this.nav.flight ? this.nav.flight.target : this.nav.target, mappa = tgt && tgt.app && tgt.app.tex;
    if (mappa) this.bodies.tex.get(mappa, tgt.app.kind !== 4);                     // appena si parte per un mondo se ne chiede la mappa: all'arrivo c'è già
    this.volumes.update(view, tgt && tgt.id, this.dt || 0.016, 1 - day);
    if (dSun > 3000 || (tgt && tgt.deep && tgt.deep.kind === 'galaxy') || this._pronta4 + 8000 < performance.now()) this.bodies.tex.get('galassie');      // Andromeda e le altre spirali vicine
    this.deepfield.update(view, 1 - day, this.stars.uniforms, this.bodies.tex.isReady('galassie') ? this.bodies.tex.get('galassie') : null, this.dt || 0.016);
    this.cosmos.update(view, this.dt || 0.016, this.R.quality, !!(tgt && tgt.deep && tgt.deep.far), this.nav.dist);
    // vicino a un buco nero (o a una stella di neutroni) il cielo lo disegna lui, deformato dalla gravità: quando lo copre tutto, il resto non si disegna
    const via = []; let copre = 0, chi = null, luce = 0;
    for (const m of this.modelli) {
      const k = m.update(view, this.playing || (m.film && m.film.via) ? this.dt || 0 : 0, view.jd, this.galaxy.viewInv); if (m.attivo !== m.era) { if (m.era) this.deepfield.setGlow(m.era.id, 1); m.era = m.attivo; }
      if (m.attivo) this.deepfield.setGlow(m.attivo.id, 1 - k); luce = Math.max(luce, m.bagliore * k); if (m.copre && k > copre) { copre = k; chi = m; }
    }
    if (copre > 0.999) for (const s of [this.R.sceneA, this.R.sceneB]) for (const o of s.children) if (o.visible && !chi.maglie.includes(o) && o !== this.quasar.getti) { o.visible = false; via.push(o); }
    this.R.render(Math.max(this.bodies.glare || 0, this.galaxy.glare || 0, 0.9 * this.cosmos.glow, luce));
    for (const o of via) o.visible = true;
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
    this.world.update(this.jd, this.mix);   // un corpo appena caricato (sistemi di esopianeti, sonde) non ha ancora la posizione: senza questo il volo partiva verso l'origine
    // una nebulosa in 3D si raggiunge dal lato della Terra, dove ha l'aspetto della fotografia; poi le si gira attorno
    if (t.deep && neb3d(t.id) && (!opts || opts.yaw === undefined)) {
      const an = this.nav.anglesFor(vnorm(vscale(t.dpos, -1)), t, (opts && opts.dist) || t.viewDist);
      opts = { ...opts, yaw: an.yaw + 0.09, pitch: (opts && opts.pitch) ?? an.pitch + 0.06 };
    }
    if (t.mod) { t.mod.foto = !!(opts && opts.foto); t.mod.strato.prepara(this.R); if (t.bh && t.bh !== t.mod) t.bh.strato.prepara(this.R); }
    if (t.mod && (!opts || opts.yaw === undefined)) { const v = t.mod.foto ? this.nav.anglesFor(vnorm(vscale(t.dpos, -1)), t, opts.dist) : t.mod.strato.vista(t, this.jd, this.R.cssW > this.R.cssH); opts = { ...opts, yaw: v.yaw, pitch: (opts && opts.pitch) ?? v.pitch }; }
    if (t.id === 'piega' && (!opts || opts.yaw === undefined)) opts = { ...this.piega.vista(), ...opts };                // quasi di taglio: dall'alto la piega non si vede
    if ((t.mod || (t.deep && t.deep.far)) && !(opts && opts.dist)) opts = { ...opts, dist: t.viewDist };
    if (t.ahead && (!opts || opts.yaw === undefined)) opts = { ...opts, ...this._versoStazione(t) };
    this.nav.flyTo(t, opts);
    return true;
  }
  // L'apertura mostrava la Stazione ingrandita. Chi prende i comandi la vede tornare in un attimo alla sua misura (un puntino); chi ci vola incontro invece non la perde mai di vista:
  // resta grande uguale sullo schermo, e si rimpicciolisce via via che ci si avvicina, finché basta la sua misura vera
  _misuraVera(st, dt) {
    const f = this.nav.flight, b = this.world.get('iss'), v = this.view;
    if (!f || f.target !== b || !v) { st.volte = Math.max(1, st.volte * Math.exp(-6 * dt)); return; }
    const d = vlen(vsub(this.nav.cam.pos, b.dpos)), vera = b.drad / d * v.proj[1] * v.height / 2;              // raggio sullo schermo senza ingrandimento
    f.rpx0 ??= vera * st.volte; const fine = Math.min(f.rpx0, 0.9 * vera * d / f.d1);
    st.volte = Math.max(1, (f.rpx0 + (fine - f.rpx0) * smoothstep(0, 0.7, f.t)) / vera);
  }
  // come si arriva alla Stazione Spaziale: dalla parte del Sole, di tre quarti e un poco dall'alto, con l'orizzonte della Terra dietro.
  // La sua posizione lungo l'orbita è indicativa (l'orbita no: quota, inclinazione e periodo sono veri): se sta per finire nell'ombra della Terra si comincia dal lato in luce
  _versoStazione(t) {
    const w = this.world, el = t.spec.el, sole = () => vnorm(vsub(w.sun.tpos, t.parent.tpos)), luce = () => vdot(vnorm(t.rel), sole()), passi = (n) => { let m = 1; for (let i = 0; i < n; i++) { const jd = this.jd + i * 4 / 1440; w.updateTrue(jd); m = Math.min(m, luce()); } w.updateTrue(this.jd); return m; };
    if (Math.abs(this.speed) > 60) { this.speed = 1; w.esatto(); }                                                                    // a un giorno al secondo le girerebbe la Terra sotto come una trottola
    if (!(t.screen && t.screen.onscreen && t.screen.rpx > 8)) for (let k = 0; k < 24 && passi(5) < 0.12; k++) el.M0 = (el.M0 + 15) % 360;      // se la si sta già guardando non si sposta
    w.update(this.jd, this.mix);
    const S = sole(), up = t.north, az = Math.atan2(vdot(S, vcross(up, t.ahead)), vdot(S, t.ahead)), pitch = 0.3; let yaw = 0, best = -9;
    for (let y = -Math.PI; y < Math.PI; y += 0.05) {                                                           // il Sole di lato (circa 50°) e la Stazione né di fronte né di taglio
      const d = Math.abs(Math.atan2(Math.sin(y - az), Math.cos(y - az))), v = 1 - Math.abs(d - 0.85) + 0.7 * Math.abs(Math.sin(2 * y)); if (v > best) { best = v; yaw = y; }
    }
    const th = Math.tan(this.nav.fovBase / 2);
    return { yaw, pitch, dist: t.drad * 1.48 / Math.min(th * this.nav.aspect, th * 1.3), ease: (x) => 0.5 - 0.5 * Math.cos(Math.PI * x), ...(this.nav.target && (this.nav.target === t.parent || this.nav.target.parent === t.parent) ? { duration: 7 } : {}) };
  }
  // camera sul lato illuminato dal Sole (prove e inquadrature iniziali); off = angolo laterale in radianti, elev = elevazione
  sunSide(id, dist, off = 0.5, elev = 0.25) {
    const t = typeof id === 'string' ? this.find(id) : id;
    if (!t) return false;
    this.world.update(this.jd, this.mix); this.updatePlaces();
    this.nav.jumpTo(t, dist);
    const dir = vnorm(vsub(this.world.sun.dposFlat, t.dposFlat || t.dpos));
    this.nav._setFromWorldDir(dir, t);
    this.nav.yaw += off; this.nav.pitch = elev;
    return true;
  }
  // gli angoli per guardare un corpo dalla parte illuminata dalla sua stella; niente per stelle, nebulose e Stazione Spaziale: là l'inquadratura la sceglie `fly`
  inLuce(t, dist, off = 0.5, elev = 0.25) {
    if (!t || t.kind === 'star' || t.ahead || this.world.get(t.id) !== t) return {};
    this.world.update(this.jd, this.mix);
    const s = t.root || this.world.sun, a = s && s.dposFlat, b = t.dposFlat || t.dpos; if (!a || !b || s === t) return {};
    return { yaw: this.nav.anglesFor(vnorm(vsub(a, b)), t, dist).yaw + off, pitch: elev };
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
      intro: {
        start: () => k.intro.start(), finish: (h = 'skip') => k.intro.finish(h), resume: () => k.intro.resume(), hold: () => k.intro.hold(),
        set: (e, m = 'hold') => k.intro.debugSet(e, m), get e() { return k.intro.e; }, get active() { return k.intro.active; }, get mode() { return k.intro.mode; },
      },
      saveState: () => k.saveState(), restoreState: () => k.restoreState(),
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
    window.__app = app; guardia(app);
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); app.installPrompt = e; if (app.ui) app.ui._buildSettings(); });
    await app.init();
    window.__k = app.debugApi();
  } catch (e) {
    console.error(e);
    const K = window.__kSW; if (msg) msg.classList.remove('done');
    if (pausa(e)) return;                                                      // la scheda grafica si è appena fermata (scudo.js)
    if (K && !/webgl/i.test(e && e.message) && await K.repair()) return;     // si ricarica con file tutti nuovi
    if (K) K.aiuto(e instanceof Error ? e : { message: String(e) });          // che cosa è successo, e «Riprova» (index.html)
  }
}
boot();
