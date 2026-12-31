// Kosmico — l'apertura. Si parte dall'altare preistorico di Monte d'Accoddi (Sassari), visto dall'alto su una mappa
// disegnata in vettori, e ci si allontana una potenza di dieci alla volta: la Sardegna, la Terra, il Sistema Solare,
// le stelle vicine, la Via Lattea intera. Un tocco ferma il volo; "Salta" porta direttamente alla galassia.
//
// La scala è una sola variabile, e = log10 dell'altezza dello schermo in metri. Fino a e ≈ 7 la vista è una mappa 2D
// (proiezione azimutale equidistante centrata sul sito, con anelli a distanza nota); poi si dissolve nel globo 3D e
// la camera del motore prende il comando, con il fuoco che passa dal sito alla Terra, al Sole, al centro della galassia.
// Il volo è raccontato dalla voce di Rigel (registrata, in italiano): ogni didascalia ha la sua voce, e il volo dura quanto la voce che racconta il tratto
// (introtesti.js: i tratti e i testi). Il browser lascia parlare solo dopo un tocco: se non c'è ancora stato, l'apertura aspetta un «Tocca per cominciare».
// Senza registrazione (inglese, voce spenta, file che non arriva) il volo è quello di sempre, muto.
// Prima del volo Rigel si presenta (il saluto): nello schermo c'è Orione visto dal Sole, si raggiunge la sua stella e da lì si scende sulla Sardegna, fino all'altare.
// Arrivati, la pianta disegnata sulla mappa diventa pietra: è la ricostruzione in tre dimensioni di com'era l'altare (introaltare.js), che poi torna a essere una carta.
import { clamp, lerp, smoothstep, vscale, vsub, vadd, vnorm, vdot, vcross, vlen, vrot, DEG, PC } from './util.js';
import { invito } from './ospite.js';
import { tr, getLang, t, onLang } from './i18n.js';
import { parts } from './voci.js';
import { ICONS } from './icons.js';
import { Place } from './place.js';
import { CAP, SEGS, SALUTO, segAt, narrazione, saluto, E0, E_END } from './introtesti.js';
import { AltareApertura } from './introaltare.js';
import { BASE, RAMPA_O, RAMPA_E, GRADONI, SCALA, SALA, ASSE, contorno } from './accoddipianta.js';

export const SITE = { lat: 40.7911, lon: 8.4489 };          // Monte d'Accoddi, 40°47′28″ N 8°26′56″ E
const RE = 6371008.8;                                          // raggio medio della Terra (m)
const LN10 = Math.LN10;
const E_MIN = 1.5;                                             // log10 dell'altezza dello schermo (m): si parte (E0) con l'altare intero nello schermo
const E_OUT0 = 6.5, E_OUT1 = 7.1;                              // dissolvenza dalla mappa al globo
const FINAL = { yaw: 0.9, pitch: 0.62 };                        // inquadratura finale (nel riferimento galattico)
export const STORE_SEEN = 'kosmico.introSeen';
const STELLA = 's:22576';                                      // Rigel, il piede di Orione: 860 anni luce
const E_SARD = 5.75;                                           // la Sardegna intera nello schermo: da qui si scende sull'altare
const ISS_VOLTE = 25000, ISS_E0 = 6.4, ISS_E = 7.06, ISS_E1 = 8.9, ISS_PAUSA = 3, ALTARE_PAUSA = 3;       // il passaggio della Stazione Spaziale: quanto è ingrandita, fra quali scale, a quale scala sta sopra il sito, e i secondi di silenzio per guardarla

// velocità del volo (decadi al secondo): piano sull'altare, spedita dove la mappa è vuota, di nuovo piano in vista della galassia
const rate = (e) => {
  const base = 0.17 + 0.13 * smoothstep(2.4, 3.0, e) + 0.05 * smoothstep(7, 9, e) + 0.12 * Math.exp(-Math.pow((e - 19.8) / 0.6, 2));
  return base * (0.5 + 0.5 * (1 - smoothstep(20.4, E_END, e)));
};

// ------------------------------------------------------------------------------------------ testi
const UNIT = {
  it: ['1 metro', '10 metri', '100 metri', '1 chilometro', '10 chilometri', '100 chilometri', '1.000 chilometri', '10.000 chilometri', '100.000 chilometri', '1 milione di km', '10 milioni di km', '100 milioni di km', '1 miliardo di km', '10 miliardi di km', '100 miliardi di km', '1.000 miliardi di km', 'circa 1 anno luce', 'circa 10 anni luce', 'circa 100 anni luce', 'circa 1.000 anni luce', 'circa 10.000 anni luce', 'circa 100.000 anni luce'],
  en: ['1 metre', '10 metres', '100 metres', '1 kilometre', '10 kilometres', '100 kilometres', '1,000 kilometres', '10,000 kilometres', '100,000 kilometres', '1 million km', '10 million km', '100 million km', '1 billion km', '10 billion km', '100 billion km', '1 trillion km', 'about 1 light-year', 'about 10 light-years', 'about 100 light-years', 'about 1,000 light-years', 'about 10,000 light-years', 'about 100,000 light-years'],
};
// ciò che si vede (o ciò che c'è) a quella scala, e ciò che la voce racconta: i testi stanno in introtesti.js (li usa anche lo strumento che registra la voce)

// ------------------------------------------------------------------------------------------ luoghi sulla mappa
// h0–h1: altezze dello schermo (m) entro cui il nome compare. imp: 1 grande città … 3 piccolo centro; kind: city | region | sea
const N = (it, en) => ({ it, en: en ?? it });
const PLACES = [
  { n: N('Sassari'), lat: 40.7259, lon: 8.5556, h0: 6e3, h1: 1.6e6, imp: 1, k: 'city' },
  { n: N('Porto Torres'), lat: 40.8408, lon: 8.4020, h0: 3e3, h1: 3.5e5, imp: 2, k: 'city' },
  { n: N('Sorso'), lat: 40.7967, lon: 8.5778, h0: 4e3, h1: 5e4, imp: 3, k: 'city' },
  { n: N('Stintino'), lat: 40.9356, lon: 8.2214, h0: 1.5e4, h1: 2.5e5, imp: 3, k: 'city' },
  { n: N('Alghero'), lat: 40.5580, lon: 8.3190, h0: 1.5e4, h1: 1.2e6, imp: 2, k: 'city' },
  { n: N('Castelsardo'), lat: 40.9125, lon: 8.7140, h0: 2.5e4, h1: 3e5, imp: 3, k: 'city' },
  { n: N('Olbia'), lat: 40.9235, lon: 9.4964, h0: 6e4, h1: 2.5e6, imp: 2, k: 'city' },
  { n: N('Nuoro'), lat: 40.3210, lon: 9.3300, h0: 6e4, h1: 2.5e6, imp: 2, k: 'city' },
  { n: N('Oristano'), lat: 39.9060, lon: 8.5880, h0: 1.5e5, h1: 3e6, imp: 2, k: 'city' },
  { n: N('Cagliari'), lat: 39.2238, lon: 9.1217, h0: 2e5, h1: 6e6, imp: 1, k: 'city' },
  { n: N('Ajaccio'), lat: 41.9192, lon: 8.7386, h0: 3e5, h1: 3e6, imp: 2, k: 'city' },
  { n: N('Bastia'), lat: 42.7026, lon: 9.4500, h0: 4e5, h1: 3e6, imp: 3, k: 'city' },
  { n: N('Genova', 'Genoa'), lat: 44.4056, lon: 8.9463, h0: 5e5, h1: 6e6, imp: 2, k: 'city' },
  { n: N('Roma', 'Rome'), lat: 41.9028, lon: 12.4964, h0: 5e5, h1: 8e6, imp: 1, k: 'city' },
  { n: N('Napoli', 'Naples'), lat: 40.8518, lon: 14.2681, h0: 1e6, h1: 8e6, imp: 2, k: 'city' },
  { n: N('Palermo'), lat: 38.1157, lon: 13.3615, h0: 1e6, h1: 8e6, imp: 2, k: 'city' },
  { n: N('Tunisi', 'Tunis'), lat: 36.8065, lon: 10.1815, h0: 7e5, h1: 8e6, imp: 1, k: 'city' },
  { n: N('Marsiglia', 'Marseille'), lat: 43.2965, lon: 5.3698, h0: 7e5, h1: 8e6, imp: 1, k: 'city' },
  { n: N('Barcellona', 'Barcelona'), lat: 41.3874, lon: 2.1686, h0: 2e6, h1: 8e6, imp: 1, k: 'city' },
  { n: N('Algeri', 'Algiers'), lat: 36.7538, lon: 3.0588, h0: 2e6, h1: 8e6, imp: 1, k: 'city' },
  { n: N('Nurra'), lat: 40.72, lon: 8.28, h0: 4e3, h1: 1.5e5, imp: 3, k: 'region' },
  { n: N('Golfo dell’Asinara', 'Gulf of Asinara'), lat: 41.06, lon: 8.52, h0: 1.5e4, h1: 4e5, imp: 2, k: 'sea' },
  { n: N('Sardegna', 'Sardinia'), lat: 40.05, lon: 9.0, h0: 1e5, h1: 6e6, imp: 1, k: 'region' },
  { n: N('Corsica'), lat: 42.1, lon: 9.1, h0: 2.5e5, h1: 4e6, imp: 2, k: 'region' },
  { n: N('Sicilia', 'Sicily'), lat: 37.6, lon: 14.2, h0: 1e6, h1: 8e6, imp: 2, k: 'region' },
  { n: N('Italia', 'Italy'), lat: 42.9, lon: 12.2, h0: 2e6, h1: 9e6, imp: 1, k: 'region' },
  { n: N('Mar Tirreno', 'Tyrrhenian Sea'), lat: 39.8, lon: 12.2, h0: 6e5, h1: 6e6, imp: 2, k: 'sea' },
  { n: N('Mar Mediterraneo', 'Mediterranean Sea'), lat: 37.9, lon: 5.0, h0: 2e6, h1: 9e6, imp: 1, k: 'sea' },
];

// ------------------------------------------------------------------------------------------ geometria della mappa
// proiezione azimutale equidistante centrata sul sito → metri (x verso est, y verso nord)
const lat0 = SITE.lat * DEG, lon0 = SITE.lon * DEG, sinL0 = Math.sin(lat0), cosL0 = Math.cos(lat0);
function ae(latDeg, lonDeg) {
  const la = latDeg * DEG, dl = lonDeg * DEG - lon0;
  const cosc = clamp(sinL0 * Math.sin(la) + cosL0 * Math.cos(la) * Math.cos(dl), -1, 1);
  const c = Math.acos(cosc), s = Math.sin(c);
  const k = s < 1e-9 ? 1 : c / s;
  return [RE * k * Math.cos(la) * Math.sin(dl), RE * k * (cosL0 * Math.sin(la) - sinL0 * Math.cos(la) * Math.cos(dl))];
}
function hex(c) {
  c = (c || '#000').trim();
  if (c[0] !== '#') return [0, 0, 0];
  if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
function fmtLen(m, lang) {
  const f = (x) => (lang === 'it' ? x.toLocaleString('it-IT') : x.toLocaleString('en-US'));
  if (m < 1000) return f(m) + ' m';
  return f(m / 1000) + ' km';
}

export class Intro {
  constructor(app) {
    this.app = app;
    this.active = false;
    this.mode = 'idle';          // play | hold
    this.e = E0;
    this.mapAlpha = 0;
    this.focus = new Place('intro-focus', { kind: 'focus', name: { it: '', en: '' }, drad: 1e-9 });
    this.lods = null;
    this.places = PLACES.map((p) => ({ ...p, xy: ae(p.lat, p.lon) }));
    this._k = null;
    this._loaded = false;
    this._endT = 0; this._endBy = '';
    this._timeSave = null;
    this.iss = null;                             // il passaggio della Stazione Spaziale sopra la Sardegna, finché dura (il nome lo scrive ui.js)
    this.m = this._fermo();                      // ciò che il dito ha aggiunto alla vista (vedi `_mano`)
    this.ciao = null; this.orione = null;        // il saluto di Rigel, finché dura; e la figura di Orione che si disegna nel cielo (la legge main.js)
    this._nar = null; this._narTok = 0;          // la voce: null = volo muto; altrimenti { i: tratto in corso, busy: sta parlando, free: da quando si può passare oltre, D: secondi del tratto, tok }
    this.alt = new AltareApertura(app);          // l'altare com'era, in tre dimensioni, sotto la mappa
    this._buildDom();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this._rientra(); });
    window.addEventListener('hashchange', () => { if (this.active && location.hash.length > 1) this.finish('skip'); });      // un link toccato durante l'apertura: la si lascia, e chi lo sa leggere (ascolta dopo) porta lì
    onLang(() => { if (this.active) { this._texts(); this._caption(true); if (this._nar && getLang() !== 'it') this._noNar(); } });
  }

  // ----------------------------------------------------------------------------------------- la mano
  // Il dito esplora e il viaggio continua, con la voce. Sulla mappa la si trascina e la si ingrandisce; attorno all'altare si gira; dal globo in poi si gira attorno a ciò che c'è nello schermo e lo si avvicina.
  // Quando il dito si alza la vista resta lì un poco, poi torna con calma a quella della regia. A fermare è il tasto «Pausa»; da lì, oltre la mappa, si può anche restare («Resta qui»).
  // m: oy, op = angoli; x, y = di quanto è spostata la mappa (pixel); zo = zoom, in potenze di dieci (zoT: dove sta andando)
  _fermo() { return { oy: 0, op: 0, x: 0, y: 0, zo: 0, zoT: 0 }; }
  get ev() { return clamp(this.e + this.m.zo, E_MIN, E_END); }              // la scala che si vede; `e` è quella del racconto
  _mano(a, b, q) {                                                          // la chiama nav.js: angoli, e distanza in logaritmo
    const m = this.m, nav = this.app.nav, ev = this.ev; if (this.mode === 'wait') return;
    this._toccata = true;
    if (this.ciao) { const w = this.ciao.vicino || 0; m.oy += a * w; m.op = clamp(m.op + b * w, -1.2, 1.2); return; }          // nel saluto, solo quando si è arrivati alla stella
    if (this.e < E_OUT0) { const k = nav.passoDito(), w = this.alt.w; m.oy += a / k * 0.0052 * w; m.op += b / k * 0.0052 * w; m.x += a / k * (nav.invertX ? 1 : -1) * (1 - w); m.y += b / k * (1 - w); } else { const w = smoothstep(7, E_OUT1 + 0.02, ev), p = this._angles(ev).pitch; m.oy += a * w; m.op = clamp(p + m.op + b * w, -1.5, 1.5) - p; }
    m.zoT += q / LN10;
  }
  // fino a dove arriva lo zoom: sulla mappa, dall'altare al Mediterraneo; mentre la mappa diventa il globo, niente (le due immagini devono combaciare); poi tre potenze di dieci in qua o in là
  _limiti(e) { return e < E_OUT0 ? [lerp(E_MIN, e, smoothstep(5.9, E_OUT0, e)) - e, E_OUT0 - e] : e < E_OUT1 + 0.02 ? [0, 0] : [Math.max(-3, E_OUT1 + 0.02 - e), Math.min(3, E_END - e)]; }
  _manoStep(dt) {
    const m = this.m, nav = this.app.nav, [lo, hi] = this._limiti(this.e);
    if (this.mode === 'play' && !nav.userActive) {
      const k = Math.exp(-dt * 1.2 * smoothstep(2.5, 4, Math.min(nav.fermoDa, (performance.now() - this._daT) / 1000)));
      m.oy = Math.atan2(Math.sin(m.oy), Math.cos(m.oy)) * k; m.op *= k; m.x *= k; m.y *= k; m.zoT *= k;
    }
    if (this.e < E_OUT0 && !this.alt.w && (m.oy || m.op)) { const k = Math.exp(-dt * 3); m.oy *= k; m.op *= k; }          // sulla carta non si gira
    m.zoT = clamp(m.zoT, lo, hi); m.zo = clamp(m.zo + (m.zoT - m.zo) * (1 - Math.exp(-dt * 14)), lo, hi);
    const land = this.W > this.H, r = 0.45 * Math.min(this.W, this.H) * (1 - smoothstep(land ? 5.6 : 6, land ? 6.2 : 6.45, this.ev)), d = Math.hypot(m.x, m.y); if (d > r) { const k = d ? r / d : 0; m.x *= k; m.y *= k; }
  }
  // Gira la vista attorno a ciò che si guarda. Finché al centro c'è ancora la Sardegna (e non il centro della Terra) gira tutto attorno al centro della Terra, o la camera finirebbe dentro il globo
  _gira(a, ev) {
    const m = this.m, nav = this.app.nav, fr = nav._frame(this.focus, nav.dist), est = vcross(fr.up, fr.ref);
    const verso = (y, p) => vadd(vscale(vadd(vscale(fr.ref, Math.cos(y)), vscale(est, Math.sin(y))), Math.cos(p)), vscale(fr.up, Math.sin(p)));
    nav.yaw = a.yaw + m.oy; nav.pitch = clamp(a.pitch + m.op, -1.5, 1.5);
    if (ev > 9) return;
    const A = verso(a.yaw, a.pitch), B = verso(nav.yaw, nav.pitch), x = vcross(A, B), s = vlen(x); if (s < 1e-9) return;
    const C = this.app.world.get('earth').dpos; this.focus.dpos = vadd(C, vrot(vsub(this.focus.dpos, C), vscale(x, 1 / s), Math.atan2(s, vdot(A, B))));
  }
  // durante l'apertura un tocco non sceglie niente
  swallow() { return this.active || (this._endBy === 'user' && performance.now() - this._endT < 500); }
  // … a meno che sotto il dito non ci sia la Stazione Spaziale che passa: allora il viaggio finisce lì, e si vola da lei (lo fa ui.js)
  tocca(x, y) {
    const b = this.app.world.get('iss'), s = b && b.screen;
    if (!s || !(this.iss || (this._conIss && performance.now() - this._endT < 500)) || Math.hypot(x - s.sx, y - s.sy) > Math.max(s.rpx, 26)) return null;
    this.finish('user'); return b;
  }

  // ----------------------------------------------------------------------------------------- dati
  async load(url = './data/map-coste.json') {
    try {
      const j = await (await fetch(url)).json();
      const q = j.q;
      this.lods = j.lods.map((L) => {
        const rings = L.rings.map((flat) => {
          const n = flat.length / 2;
          const xy = new Float32Array(flat.length), ll = new Float64Array(flat.length);
          let x = 0, y = 0, minX = 1e12, maxX = -1e12, minY = 1e12, maxY = -1e12;
          for (let i = 0; i < n; i++) {
            if (i === 0) { x = flat[0]; y = flat[1]; } else { x += flat[2 * i]; y += flat[2 * i + 1]; }
            const p = ae(y / q, x / q);
            xy[2 * i] = p[0]; xy[2 * i + 1] = p[1]; ll[2 * i] = x / q; ll[2 * i + 1] = y / q;
            if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
          }
          // dove i dati finiscono (il bordo del ritaglio) la terra si chiude con lati dritti che non sono costa: si riempiono ma non si tracciano
          let cut = null;
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n, on = (k, v) => Math.abs(ll[2 * i + k] - v) < 1e-3 && Math.abs(ll[2 * j + k] - v) < 1e-3;
            if (on(0, L.bbox[0]) || on(0, L.bbox[2]) || on(1, L.bbox[1]) || on(1, L.bbox[3])) (cut || (cut = new Uint8Array(n)))[i] = 1;
          }
          // distanza minima dall'origine al rettangolo dell'anello (per scartare quelli fuori vista)
          const dx = Math.max(minX, 0, -maxX) , dy = Math.max(minY, 0, -maxY);
          return { xy, n, cut, near: Math.hypot(minX > 0 ? minX : maxX < 0 ? -maxX : 0, minY > 0 ? minY : maxY < 0 ? -maxY : 0) };
        });
        const [w, s, e, n] = L.bbox;
        const rcover = Math.min((n - SITE.lat) * 111195, (SITE.lat - s) * 111195, (e - SITE.lon) * 111195 * Math.cos(lat0), (SITE.lon - w) * 111195 * Math.cos(lat0));
        return { name: L.name, tolM: L.tol * 111195, rings, rcover };
      }).sort((a, b) => b.tolM - a.tolM);          // dal più grossolano al più fine
      this._loaded = true;
    } catch (err) { console.warn('mappa non disponibile', err); this.lods = []; }
  }

  // ----------------------------------------------------------------------------------------- DOM
  _buildDom() {
    const app = document.getElementById('app');
    const labels = document.getElementById('labels');
    this.map = document.createElement('canvas'); this.map.id = 'map'; this.map.setAttribute('aria-hidden', 'true');
    app.insertBefore(this.map, labels);
    this.mctx = this.map.getContext('2d');
    const ui = document.createElement('div'); ui.id = 'intro-ui'; ui.hidden = true;
    ui.innerHTML = `
      <div id="is-top"><div id="is-exp" aria-hidden="true"></div><div id="is-unit"></div><div id="is-ric"></div></div>
      <div id="is-cap" aria-live="polite"><div id="is-title"></div><p id="is-text"></p></div>
      <div id="is-hint"></div>
      <div id="is-btns"><button id="is-qui" class="btn" hidden></button><button id="is-voice" class="btn" hidden></button><button id="is-pausa" class="btn" hidden></button><button id="is-skip" class="btn"></button></div>
      <div id="is-bar"><i></i></div>
      <div id="is-gate" hidden><div class="gate-in"><h2 class="gate-t"></h2><p class="gate-s"></p><button id="is-go" class="btn primary"></button><button id="is-nogo" class="btn quiet"></button></div><div id="is-ospite" hidden></div></div>`;
    app.appendChild(ui);
    this.ui = ui;
    this.$ = (s) => ui.querySelector(s);
    this.$('#is-skip').onclick = () => this.finish('skip');
    this.$('#is-pausa').onclick = () => (this.mode === 'hold' ? this.resume() : this.hold());
    this.$('#is-qui').onclick = () => {
      if (!this._davanti()) { this.finish('user'); return; } const q = this.alt.cedi(); this.finish('skip');                    // nella ricostruzione completa si entra senza stacco: le scritte svaniscono, l'altare resta dov'è
      ui.hidden = false; ui.classList.add('via'); setTimeout(() => { ui.classList.remove('via'); ui.hidden = !this.active; }, 420); this.app.altare.apri(null, q);
    };
    this.$('#is-voice').onclick = () => this._toggleVoice();
    this.$('#is-go').onclick = () => this._goVoice(true);
    this.$('#is-nogo').onclick = () => this._goVoice(false);
  }

  _texts() {
    this.$('#is-skip').textContent = t('skipIntro') + ' ›';
    const fermo = this.mode === 'hold', pb = this.$('#is-pausa'), nome = t(fermo ? 'introResume' : 'introPause');
    pb.hidden = !!this.ciao || this.mode === 'wait'; pb.classList.toggle('primary', fermo); pb.innerHTML = fermo ? ICONS.play : ICONS.pause; pb.setAttribute('aria-label', nome); pb.title = nome;
    const dav = this._davanti(); this.$('#is-qui').hidden = !(fermo && (this.e > E_OUT1 + 0.05 || dav)); this.$('#is-qui').textContent = dav ? tr({ it: 'Esplora l’altare', en: 'Explore the altar' }) : t('introStay');
    this.$('#is-ric').textContent = tr({ it: 'Ricostruzione, circa 2800 a.C.', en: 'Reconstruction, about 2800 BC' });
    this.$('#is-hint').textContent = this.mode === 'wait' || this.ciao || !this.$('#is-qui').hidden ? '' : t('introHint');
    this.$('#is-gate .gate-t').textContent = 'Kosmico'; this.$('#is-gate .gate-s').textContent = t('introGoSub');
    this.$('#is-go').textContent = t('introGo') + ' ▶'; this.$('#is-nogo').textContent = t('introNoVoice');
    this._voiceBtn();
    if (this.active) this._measure();
  }

  _davanti() { return this.alt.k > 0.9 && this.alt.w > 0.3; }              // si è davanti all'altare ricostruito

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    if (this.W === w && this.H === h && this.dpr === dpr) return;
    this.W = w; this.H = h; this.dpr = dpr;
    this.map.width = Math.round(w * dpr); this.map.height = Math.round(h * dpr);
    this.mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.active) this._measure();
  }

  _colors() {
    const cs = getComputedStyle(document.documentElement);
    const g = (k) => cs.getPropertyValue(k).trim();
    const bg = hex(g('--bg')), ink = hex(g('--ink')), ink2 = hex(g('--ink2')), acc = hex(g('--accent'));
    const sea = [bg[0] + 5, bg[1] + 9, bg[2] + 16].map((v) => clamp(v, 0, 255));
    return { bg, ink, ink2, acc, sea, fUi: g('--f-ui') || 'sans-serif', fDisp: g('--f-disp') || 'serif', fMono: g('--f-mono') || 'monospace', cap: g('--cap') === 'uppercase', identity: document.documentElement.dataset.identity };
  }

  // ----------------------------------------------------------------------------------------- avvio e fine
  async start() {
    const app = this.app;
    if (!this._loaded) await this.load();
    if (app.studio) app.studio.lascia(); if (app.sky && app.sky.active) app.sky.exit(true);
    if (app.ready) app.panels.push('apertura', () => this.finish('skip'), true);          // rivista dall'elenco: Indietro la salta (la prima volta è la prima schermata, e Indietro esce)
    this._resize();
    this.colors = this._colors();
    this.active = true; this.mode = this._wantVoice() ? 'wait' : 'play'; this.e = E0; this._k = null;       // 'wait': il volo parte quando si sa se la voce può parlare
    document.body.classList.add('intro');
    this.ui.hidden = false;
    app.mix = app.mixTarget = 1;                 // l'apertura usa le dimensioni e le distanze vere
    this.map.style.transition = '';
    if (app.ui) { app.ui.closeSettings(); app.ui.closeSearch(); app.ui.closeSheet(); app.ui.clearSel(); }
    // il tempo scorre in tempo reale per tutta l'apertura (la Terra gira, ma piano); poi si rimette com'era
    if (!this._timeSave) this._timeSave = { speed: app.speed, playing: app.playing };
    app.speed = 1; app.playing = true;
    this._pickDaylight();
    this._setupHandoff();
    this._ciaoSetup(); if (this.alt.su) this.alt.smonta(); this.alt.prepara();
    this.m = this._fermo(); this._daT = 0; this._toccata = this._ridetto = false; app.nav.yawV = app.nav.pitchV = 0; app.nav.presa = (a, b, q) => this._mano(a, b, q);
    this._texts();
    this._caption(true);
    this.update(0);
    this._hintT = 6; this.$('#is-hint').classList.remove('off');
    if (this.mode === 'wait') this._narSetup();
  }

  // ----------------------------------------------------------------------------------------- il saluto
  // Rigel si presenta con la sua stella nello schermo: è il cielo vero di Orione visto dal Sole, e la figura si disegna fino al piede; poi la si raggiunge,
  // e dalla stella si passa alla Sardegna intera e giù fino all'altare, dove comincia il volo. La vista segue la voce: u = numero della frase + quanto ne è passato.
  _ciaoSetup() {
    const app = this.app, s = app.find(STELLA);
    this._ciaoOff();
    if (!s) return;                                                           // senza catalogo si parte subito dall'altare, come prima
    app.world.update(app.jd, app.mix);
    this.ciao = { s, dir: vnorm(vscale(s.dpos, -1)), d0: vlen(s.dpos) - 0.02 * PC, i: 0, k: 0, u: 0, on: false, fine: 0, lock: app.nav.lockUp };
  }
  _ciaoOff() { if (this.ciao) { const nav = this.app.nav; nav.lockUp = this.ciao.lock; nav.shift[0] = nav.shift[1] = nav.shiftT[0] = nav.shiftT[1] = 0; } this.ciao = null; this.orione = null; }
  // comincia (o ricomincia, se si riaccende la voce) dalla frase in corso
  _ciaoGo() {
    const c = this.ciao, rg = this.app.rigel, L = getLang(), list = saluto(L), from = c.i;
    c.on = true; c.D = list.map((x) => 0.8 + x.length / 20); c.t0 = 0; this._caption(true);
    if (!this._nar) return;                                                   // in silenzio: le frasi restano il tempo di leggerle
    if (!rg.planMs(list, L)) { this.$('#is-voice').hidden = true; return; }
    c.D = list.map((x) => rg.planMs([x], L) / 1000 + 0.4); c.t0 = performance.now(); const giro = c.giro = {};
    rg.say(list.slice(from), { id: 'intro', onPart: (j) => { if (this.ciao !== c) return; c.i = from + j; c.k = 0; c.t0 = performance.now(); this._caption(true); } })
      .then((ok) => {
        if (this.ciao !== c || c.giro !== giro) return;
        if (ok !== false) { c.i = list.length - 1; c.k = 1; c.fine = performance.now() + 450; } else c.t0 = 0;      // l'ha fermata il telefono (una chiamata, le cuffie staccate, l'app in secondo piano): il saluto va avanti in silenzio. Prima aspettava per sempre una frase che non finiva
      });
  }
  _ciaoStep(dt) {
    const app = this.app, nav = app.nav, c = this.ciao, last = SALUTO.length - 1;
    if (this.mode === 'wait') c.on = false; else if (!c.on) this._ciaoGo();
    if (c.on && !c.fine) {
      if (this._nar && c.t0) c.k = clamp((performance.now() - c.t0) / 1000 / c.D[c.i], 0, 1);
      else {
        c.k += dt / c.D[c.i];
        if (c.k >= 1) { if (c.i < last) { c.i++; c.k = 0; this._caption(true); } else { c.k = 1; c.fine = performance.now() + 450; } }
      }
    }
    // la vista insegue la voce senza scatti e non torna mai indietro, anche se una frase non parte
    c.u += clamp((c.i + c.k - c.u) * (1 - Math.exp(-dt * 5)), 0, dt / 3.2);
    const u = c.u;
    if (c.fine && performance.now() > c.fine && u > 2.97) { this._ciaoOff(); this.m = this._fermo(); this._k = null; this._texts(); this.update(0); this._caption(true); return; }
    // la camera: dal Sole verso la stella, prima appena, poi di corsa (le stelle vicine scorrono ai lati), e un quarto di giro piano attorno a lei
    const th = Math.tan(nav.fovBase * (nav.fovScale || 1) / 2), d1 = c.s.drad / (0.5 * Math.min(th, th * nav.aspect));
    const w = clamp((u - 0.74) / 1.31, 0, 1), go = 1 - Math.pow(1 - w * w, 1.6), near = smoothstep(0.35, 0.95, go);
    const L0 = Math.log(c.d0) + Math.log(1 - 0.05 * clamp(u, 0, 0.9)), ld = lerp(L0, Math.log(d1), go) - 0.06 * smoothstep(1.9, 3, u);
    nav.lockUp = [0, 0, 1];                                                   // il nord in alto: Orione in piedi, come si vede dalla Sardegna
    nav.target = c.s; nav.flight = null; nav.tavolaMix = 0; nav.logDist = nav.logDistT = ld;
    const a = nav.anglesFor(vrot(c.dir, [0, 0, 1], 0.5 * near + 0.12 * Math.max(0, u - 1.8)), c.s, Math.exp(ld));
    c.vicino = near; nav.yaw = a.yaw + this.m.oy; nav.pitch = clamp(a.pitch + this.m.op, -1.5, 1.5);
    const land = nav.aspect > 1, back = smoothstep(0.05, 0.6, go);
    nav.shift[0] = nav.shiftT[0] = lerp(land ? -0.1 : -0.2, 0, back); nav.shift[1] = nav.shiftT[1] = lerp(land ? -0.2 : -0.07, land ? 0 : 0.06, back);
    // la figura di Orione: le righe corrono verso il piede mentre Rigel dice il suo nome, e si spengono partendo
    this.orione = { abbr: 'Ori', dir: vscale(c.dir, -1), k: 0.62 * smoothstep(0.16, 0.3, u) * (1 - smoothstep(0.02, 0.2, go)), r: lerp(0.62, -0.06, smoothstep(0.16, 0.62, u)) };
    // la mappa: la Sardegna intera, poi giù fino all'altare
    const e = lerp(E_SARD, E0, smoothstep(2.32, 2.95, u));
    this.mapAlpha = smoothstep(2.04, 2.3, u);
    document.body.classList.toggle('map-on', this.mapAlpha > 0.35);
    this.map.style.opacity = this.mapAlpha > 0.003 ? String(this.mapAlpha) : '0';
    if (this.mapAlpha > 0.003) this._carta(dt, e, 0);
    this._caption(false);
  }

  // ----------------------------------------------------------------------------------------- la voce
  // si vuole la voce? Italiano, voce di Rigel accesa e l'apertura raccontata (Impostazioni)
  _wantVoice() { const rg = this.app.rigel; return !!(rg && rg.audio && rg.cfg.introVoice !== false && getLang() === 'it'); }
  // c'è la registrazione di questo tratto?
  _hasVoice(id) { const rg = this.app.rigel; return !!(rg && rg.planMs(parts(narrazione(id, 'it')), 'it')); }
  // si controlla che le registrazioni ci siano, si scaricano, e si vede se il browser lascia parlare: se sì parte il volo con la voce, se no si chiede un tocco
  async _narSetup() {
    const rg = this.app.rigel, tok = ++this._narTok;
    let ok = false;
    try { await rg.whenReady(2500); ok = this._hasVoice('start'); } catch (err) { /* niente */ }
    if (tok !== this._narTok || !this.active) return;
    if (!ok) { this._nar = null; this.mode = 'play'; this._texts(); return; }                  // senza la registrazione si vola in silenzio, come prima
    this._nar = { i: -1, busy: false, free: 0, D: 0, tok: 0 };
    if (this.ciao) rg.prefetch(saluto('it'), 'it');
    for (const sg of SEGS) rg.prefetch(parts(narrazione(sg.id, 'it')), 'it');                  // tutte le registrazioni dell'apertura (circa un megabyte), prima che servano
    let go = false; try { go = await rg.probe(); } catch (err) { /* niente */ }
    if (tok !== this._narTok || !this.active) return;
    if (go) { this.mode = 'play'; this._texts(); } else this._gate(true);                      // il browser vuole un tocco prima di far parlare
  }
  _gate(show) { this.$('#is-gate').hidden = !show; if (show) { this.mode = 'wait'; this._texts(); invito(this.$('#is-ospite')); } }
  // il tocco su «Tocca per cominciare» (con la voce) o su «Senza voce»
  async _goVoice(yes) {
    if (this.mode !== 'wait') return;
    const rg = this.app.rigel;
    if (!yes) { this._noNar(); return; }
    this.$('#is-gate').hidden = true;
    try { await rg.unlockNow(); } catch (err) { /* niente */ }
    if (!this.active) return;
    this.mode = 'play'; this._texts();
  }
  // il pulsante dell'altoparlante: voce accesa o spenta (si ricorda)
  _toggleVoice() {
    const rg = this.app.rigel; if (!rg) return;
    if (this._nar) { rg.set('introVoice', false); this._noNar(); return; }
    rg.set('introVoice', true);
    if (this.mode === 'hold') { this._nar = { i: -1, busy: false, free: 0, D: 0, tok: 0 }; this._voiceBtn(); return; }
    this._nar = null; this.mode = 'wait'; this._narSetup(); this._voiceBtn();
  }
  _voiceBtn() {
    const b = this.$('#is-voice'), rg = this.app.rigel, can = !!(rg && rg.audio && getLang() === 'it' && this._hasVoice('start'));
    b.hidden = !can; if (!can) return;
    const on = !!this._nar || (this.mode === 'wait' && rg.cfg.introVoice !== false);
    b.classList.toggle('off', !on); b.innerHTML = on ? ICONS.volume : ICONS.soundOff; b.setAttribute('aria-label', t(on ? 'introVoiceOn' : 'introVoiceOff')); b.title = t(on ? 'introVoiceOn' : 'introVoiceOff');
  }
  // niente voce (per questo volo): si tace e il volo riprende al passo di sempre
  _noNar() {
    const rg = this.app.rigel; this._narTok++;
    if (rg && rg._cur && rg._cur.id === 'intro') rg.stop();
    this._nar = null; this.$('#is-gate').hidden = true;
    if (this.active && this.mode === 'wait') this.mode = 'play';
    this._texts();
  }
  // al passo del volo si toglie ciò che la voce non può seguire: ogni tratto dura quanto la sua voce, e dal tratto dopo non si passa finché quella di prima non ha finito
  _pace(step, dt) {
    const nv = this._nar, now = performance.now();
    let i = segAt(this.e);
    if (nv.i !== i) {                                                         // si è entrati in un tratto nuovo
      if (nv.i >= 0 && (nv.busy || now < nv.free)) return Math.max(0, Math.min(step, SEGS[nv.i].to - 1e-4 - this.e));      // la voce di prima non ha finito: il volo aspetta qui
      this._startVoice(i); i = segAt(this.e);
    }
    const sg = SEGS[nv.i];
    if (nv.D > 0) step = Math.min(step, (sg.to - sg.from) / (nv.D + 0.5 + (sg.id === 7 ? ISS_PAUSA : sg.id === 'start' && this.alt.su ? ALTARE_PAUSA : 0)) * dt);       // il tratto dura quanto la voce (più mezzo secondo di respiro, e una pausa davanti all'altare e quando passa la Stazione Spaziale)
    if (nv.busy) step = Math.min(step, Math.max(0, sg.to - 1e-4 - this.e));          // finché parla, da questo tratto non si esce
    return step;
  }
  _startVoice(i) {
    const rg = this.app.rigel, nv = this._nar, list = parts(narrazione(SEGS[i].id, 'it')), ms = rg.planMs(list, 'it'), tok = ++nv.tok;
    nv.i = i; nv.D = ms / 1000; nv.busy = false;
    if (!ms) return;                                                          // questo tratto non ha la registrazione: si va avanti in silenzio, al passo di sempre
    nv.busy = true; nv.muta = false;
    rg.say(list, { id: 'intro' }).then((ok) => { if (nv.tok === tok) { nv.busy = false; nv.muta = !ok; nv.free = performance.now() + 350; } });
  }
  // si torna nell'app dopo esserne usciti: se la voce era stata interrotta, riprende la frase del saluto o il tratto in corso
  _rientra() { const rg = this.app.rigel; if (!this.active || this.mode !== 'play' || !this._nar || rg.speaking) return; if (this.ciao) { if (!this.ciao.fine) this.ciao.on = false; } else if (this._nar.muta) { this._nar.i = -1; this._nar.free = 0; } }
  // fermi o finiti: la voce tace
  _stopVoice() { const rg = this.app.rigel; if (rg && rg._cur && rg._cur.id === 'intro') rg.stop(); if (this._nar) this._nar.busy = false; }

  // se al sito è notte, si sposta l'orologio alla prossima mattina: sul globo si vedrà il lato illuminato
  _pickDaylight() {
    const app = this.app, w = app.world;
    const light = (jd) => { w.update(jd, 1); app.updatePlaces(); return vdot(this._normal(), vnorm(vsub(w.sun.dpos, w.get('earth').dpos))); };
    if (light(app.jd) > 0.35) return;
    for (let k = 1; k <= 48; k++) { const jd = app.jd + k / 48; if (light(jd) > 0.55) { app.jd = jd; break; } }
    w.update(app.jd, app.mix);
  }

  // versore verso l'alto sulla superficie al sito, in coordinate equatoriali
  _normal() {
    const R = this.app.world.get('earth').rotM, la = SITE.lat * DEG, lo = SITE.lon * DEG;
    const v = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
    return vnorm([R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]]);
  }
  _surfacePoint() { const eth = this.app.world.get('earth'); return vadd(eth.dpos, vscale(this._normal(), eth.drad)); }

  // angoli della camera perché guardi dritto giù sul sito, e rotazione della mappa che combacia con il globo
  _setupHandoff() {
    const app = this.app, nav = app.nav;
    app.world.update(app.jd, app.mix); app.updatePlaces();
    this.focus.dpos = this._surfacePoint();
    this._tavolaSave = nav.tavola;
    nav.target = this.focus; nav.flight = null; nav.tavola = false; nav.tavolaMix = 0;
    nav.logDist = nav.logDistT = Math.log(3000);
    this._align();
    this.mw = app.find('milkyway');
  }

  // la camera guarda dritto giù sul sito: gli angoli che lo realizzano nel riferimento del motore, e di quanto
  // il "su" dello schermo si discosta dal nord locale (la mappa si ruota di quell'angolo per combaciare con il globo)
  _align() {
    const nav = this.app.nav, eth = this.app.world.get('earth');
    const n = this._normal();
    nav._setFromWorldDir(n, this.focus);
    this.yaw0 = nav.yaw; this.pitch0 = clamp(nav.pitch, -1.5, 1.5); nav.pitch = this.pitch0;
    nav._compute();
    const up = nav.cam.up;
    const Nn = vnorm(vsub(eth.north, vscale(n, vdot(eth.north, n)))), Ee = vcross(Nn, n);
    this.theta = Math.atan2(vdot(up, Ee), vdot(up, Nn));
  }

  resume() { if (!this.active) return; this.mode = 'play'; this._daT = performance.now(); if (this._nar) { this._nar.i = -1; this._nar.free = 0; } this._texts(); }       // la voce riprende il tratto da capo
  hold() {
    if (!this.active || this.mode !== 'play' || this.ciao) return;
    this.mode = 'hold'; this._stopVoice(); this._texts();
  }

  // fine del viaggio: 'end' (arrivato), 'skip' (salta alla galassia), 'user' (resta dov'è)
  finish(how) {
    if (!this.active) return;
    const app = this.app, nav = app.nav, m = this.m, e = this.ev; app.panels.pop('apertura');
    this.active = false; this.mode = 'idle'; nav.presa = null; this.m = this._fermo(); this.alt.smonta();
    this._narTok++; this._stopVoice(); this._nar = null; this._ciaoOff(); this.$('#is-gate').hidden = true;
    this._conIss = !!this.iss; this.iss = null; if (how !== 'user' && app.bodies.stazione) app.bodies.stazione.volte = 1;
    this._endT = performance.now(); this._endBy = how;
    document.body.classList.remove('intro', 'map-on');
    this.map.style.transition = how === 'user' ? 'opacity .35s' : ''; this.ui.hidden = true; this.map.style.opacity = 0; this.mapAlpha = 0;
    app.mixTarget = app.ui ? (app.ui.s.scaleTrue ? 1 : 0) : 0;
    if (this._timeSave) { app.speed = this._timeSave.speed; app.playing = this._timeSave.playing; this._timeSave = null; app.ui && app.ui.updateTime(true); }
    const mw = this.mw || app.find('milkyway');
    if (how === 'skip') nav.jumpTo(mw, this._dist(E_END), FINAL.yaw, FINAL.pitch);
    else if (how === 'end' && m.zo > -0.03) nav.jumpTo(mw, this._dist(e), FINAL.yaw + m.oy, FINAL.pitch + m.op);                     // con la vista girata come l'ha lasciata il dito
    else {
      // Chi resta dov'è prende i comandi da lì, senza salti: al centro va il corpo che si stava guardando. Nella scala leggibile il sistema della Terra è ingrandito in blocco:
      // da vicino lo si ingrandisce subito e ci si allontana altrettanto (l'immagine resta identica), da più lontano a poco a poco
      const real = e < 12.2 ? app.find('earth') : e < 19.3 ? app.find('sun') : mw, v = vsub(nav.center, real.dpos), R0 = real.drad;
      if (e < 9.6) { app.mix = app.mixTarget; app.world.update(app.jd, app.mix); }
      if (vlen(v) > 2.5 * nav.dist) nav.flyTo(real, { dist: real === mw ? Math.max(nav.dist, 2e17) : nav.dist, duration: 2.6 });      // tra le stelle e il cuore della galassia al centro c'è il vuoto: si torna al Sole, o si prosegue
      else nav.slideTo(real, v, real.drad > 0 ? real.drad / R0 : 1);
      if (e >= 9.6 && e < 12.2) nav.segui = { t: real, R: real.drad, w: 1 - smoothstep(9.6, 11.6, e) };
    }
    nav.yawV = nav.pitchV = 0;
    if (this._tavolaSave !== undefined) { nav.tavola = this._tavolaSave; nav.tavolaMix = this._tavolaSave && how !== 'user' ? 1 : 0; }
    try { localStorage.setItem(STORE_SEEN, '1'); } catch (err) { /* niente */ }
    app.emit('introend', how);
    app.saveState && app.saveState();
  }

  // ----------------------------------------------------------------------------------------- camera
  _dist(e) {
    const nav = this.app.nav;
    const fov = nav.fovBase * (nav.fovScale || 1);
    return Math.pow(10, e - 3) / (2 * Math.tan(fov / 2));          // km dal fuoco perché lo schermo copra 10^e metri
  }

  _focusPos(e) {
    const app = this.app, w = app.world;
    const eth = w.get('earth');
    const w1 = smoothstep(7.1, 8.3, e), w2 = smoothstep(11.0, 13.4, e);   // il fuoco resta sulla Terra finché si vede la Luna, poi scivola al Sole
    // e dal Sole al centro della Galassia solo quando la Galassia entra nello schermo: fino a lì il Sole non si allontana più di un quarto di schermo. Prima il fuoco partiva
    // troppo presto, la camera finiva in un punto senza stelle in catalogo e per una decina di secondi restava il nero
    const w3 = lerp(Math.min(1, 0.25 * smoothstep(19.2, 20.2, e) * Math.pow(10, e - 3) / vlen(vsub(this.mw.dpos, w.sun.dpos))), 1, smoothstep(20.1, 21.0, e));
    let F = vadd(vscale(this._surfacePoint(), 1 - w1), vscale(eth.dpos, w1));
    if (w2 > 0) F = vadd(vscale(F, 1 - w2), vscale(w.sun.dpos, w2));
    if (w3 > 0) { const mw = this.mw; F = vadd(vscale(F, 1 - w3), vscale(mw.dpos, w3)); }
    return F;
  }

  _angles(e) {
    // dalla vista dall'alto sul sito, passando per un'inclinazione che mostra le orbite come ellissi, fino alla galassia
    const s1 = smoothstep(6.8, 10.5, e), s2 = smoothstep(14.0, 21.0, e);
    const wrap = (a) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const yawMid = this.yaw0 + 0.55, pitchMid = 0.78;
    let yaw = this.yaw0 + wrap(yawMid - this.yaw0) * s1;
    let pitch = lerp(this.pitch0, pitchMid, s1);
    yaw = yaw + wrap(FINAL.yaw - yaw) * s2;
    pitch = lerp(pitch, FINAL.pitch, s2);
    pitch += 0.42 * Math.exp(-Math.pow((e - 19.9) / 0.75, 2));      // uscendo dal disco si guarda più dall'alto: niente sprite vicini sfocati attorno alla camera
    return { yaw, pitch };
  }

  // ----------------------------------------------------------------------------------------- aggiornamento (prima della camera)
  update(dt) {
    if (!this.active) return;
    const app = this.app, nav = app.nav;
    if (this._loaded === false) return;
    this._resize();
    if (this.ciao) { this._ciaoStep(dt); return; }
    // avanzamento della scala
    if (this.mode === 'play') this.e += this._nar ? this._pace(rate(this.e) * dt, dt) : rate(this.e) * (1 - 0.5 * smoothstep(6.6, 6.8, this.e) * (1 - smoothstep(7.4, 7.6, this.e))) * (this.alt.su ? lerp(0.26, 1, smoothstep(2.85, 3.35, this.e)) : 1) * dt;       // in silenzio si rallenta davanti all'altare e mentre passa la Stazione
    if (this.e >= E_END) { this.e = E_END; this.finish('end'); return; }
    this._manoStep(dt);
    const e = this.ev;                              // ciò che si vede: la scala del racconto più lo zoom del dito
    // fuoco e camera del motore
    this.focus.dpos = this._focusPos(e);
    nav.target = this.focus; nav.flight = null; nav.shift[0] = nav.shift[1] = nav.shiftT[0] = nav.shiftT[1] = 0;
    nav.logDist = nav.logDistT = Math.log(Math.max(this._dist(e), 0.02));
    nav.frT = null;                                                           // qui la vista gira già piano, per regia: il freno alla rotazione dello zoom a mano non serve
    nav.tavolaMix = 0;
    if (e < 8) this._align();                       // finché guarda il sito, la camera ne segue la rotazione con la Terra
    const a = this._angles(e);
    this._gira(a, e);
    this._passaggio(this.e);
    // mappa
    this.mapAlpha = 1 - smoothstep(E_OUT0, E_OUT1, e);
    const on = this.mapAlpha > 0.003;
    document.body.classList.toggle('map-on', this.mapAlpha > 0.35);
    this.map.style.opacity = on ? String(this.mapAlpha) : '0';
    if (on) this._carta(dt, e, this.theta * smoothstep(2.0, 6.4, e));
    // testi
    this._caption(false);
    this.$('#is-bar').firstElementChild.style.width = (100 * (this.e - E0) / (E_END - E0)).toFixed(2) + '%';
    if (!this._ridetto && this.e > E_OUT1 + 0.05) { this._ridetto = true; if (!this._toccata) { this._hintT = 6; this.$('#is-hint').classList.remove('off'); } }          // arrivati al globo lo si ridice, a chi non ha ancora provato
    if (this._hintT > 0) { this._hintT -= dt; if (this._hintT <= 0) this.$('#is-hint').classList.add('off'); }
  }

  // Mentre la mappa diventa il globo, la Stazione Spaziale passa sopra la Sardegna, da sud-ovest a nord-est. La sua orbita è quella vera (quota, inclinazione, verso);
  // il momento del passaggio lo sceglie il racconto, e la si mostra ingrandita (c'è scritto accanto al nome): poi rimpicciolisce con tutto il resto.
  _passaggio(e) {
    const app = this.app, b = app.world.get('iss'), st = app.bodies.stazione;
    if (!b || !st) return;
    if (e < ISS_E0 || e > ISS_E1) { if (this.iss) { this.iss = null; st.volte = 1; } return; }
    const el = b.spec.el;
    if (!this.iss) {
      const n = this._normal(), ci = Math.cos(el.i * DEG), u0 = Math.asin(clamp(n[2] / Math.sin(el.i * DEG), -1, 1));      // l'angolo lungo l'orbita, dal nodo, a cui sta sopra il sito
      el.node = (Math.atan2(n[1], n[0]) - Math.atan2(ci * Math.sin(u0), Math.cos(u0))) / DEG; this.iss = { u0: u0 / DEG };
    }
    el.epoch = app.jd; el.M0 = this.iss.u0 - el.peri + (e - ISS_E) * 52;
    st.volte = ISS_VOLTE;
    this.iss.sub = b.screen && b.screen.rpx > 7 ? (getLang() === 'it' ? 'ingrandita ' : 'enlarged ') + ISS_VOLTE.toLocaleString(getLang() === 'it' ? 'it-IT' : 'en-US') + (getLang() === 'it' ? ' volte · toccala' : ' times · tap it') : '';
  }

  _caption(force) {
    const e = this.e, lang = getLang();
    if (this.ciao) {                                                    // il saluto: niente potenze di dieci, solo ciò che Rigel sta dicendo
      const c = this.ciao, key = 'ciao' + (c.on ? c.i : '') + lang; if (!force && key === this._k) return; this._k = key;
      const x = c.on ? SALUTO[c.i][lang] || SALUTO[c.i].it : '', two = Array.isArray(x);
      this.ui.classList.remove('swap'); void this.ui.offsetWidth; this.ui.classList.add('swap');
      this.$('#is-exp').textContent = this.$('#is-unit').textContent = ''; this.$('#is-title').textContent = two ? x[0] : ''; this.$('#is-text').textContent = two ? x[1] : x;
      this._measure(); return;
    }
    const k = clamp(Math.round(e), 2, 21);                              // l'ordine di grandezza che si legge in alto
    const mode = e < 2.7 ? 'start' : e > E_END - 0.55 ? 'end' : 'mid';
    const key = (mode === 'mid' ? k : mode) + lang, kv = this.alt.w > 0.02 ? clamp(Math.round(this.alt.scala), 1, 21) : Math.abs(this.m.zo) > 0.3 ? clamp(Math.round(this.ev), 1, 21) : k;           // il numero dice la scala di ciò che si vede, anche se il dito l'ha cambiata o se si è davanti all'altare; le parole seguono il racconto
    if (force || kv !== this._kv || key !== this._k) { this._kv = kv; this.$('#is-exp').innerHTML = `10<sup>${kv}</sup> m`; this.$('#is-unit').textContent = UNIT[lang][kv] || ''; }
    if (!force && key === this._k) return;
    this._k = key;
    const blk = this.ui;
    blk.classList.remove('swap'); void blk.offsetWidth; blk.classList.add('swap');
    const title = this.$('#is-title'), text = this.$('#is-text');
    if (mode === 'mid') { title.textContent = ''; text.textContent = CAP[k][lang]; }
    else { const c = CAP[mode][lang]; title.textContent = c[0]; text.textContent = c[1]; }
    this._measure();
  }

  // gli ingombri dei testi dell'interfaccia: sulla mappa i nomi e le quote non ci finiscono sotto
  _measure() {
    const pad = 8, out = [];
    for (const id of ['#is-top', '#is-cap', '#is-btns']) {
      const n = this.$(id);
      if (!n || n.hidden) continue;
      const r = n.getBoundingClientRect();
      if (r.width > 0) out.push({ x: r.left - pad, y: r.top - pad, w: r.width + 2 * pad, h: r.height + 2 * pad });
    }
    this.reserved = out;
  }
  _blocked(r) {
    for (const p of this.reserved || []) if (r.x < p.x + p.w && r.x + r.w > p.x && r.y < p.y + p.h && r.y + r.h > p.y) return true;
    return false;
  }

  // ----------------------------------------------------------------------------------------- disegno della mappa
  _pickLod(mpp, rv) {
    const L = this.lods;
    if (!L || !L.length) return null;
    // il più grossolano la cui tolleranza regge a questa scala (≤ ~0,9 pixel) e che copre la vista
    let i = L.length - 1;
    for (let k = 0; k < L.length; k++) if (L[k].tolM <= 0.9 * mpp) { i = k; break; }
    while (i > 0 && L[i].rcover < rv) i--;
    return L[i];
  }

  // la carta e, sotto, l'altare ricostruito: finché lui la sostituisce la carta svanisce, ma la pianta resta disegnata sul terreno (alt.linee) e le pietre salgono da lì
  _carta(dt, e, rot) {
    const g = this.mctx, W = this.W, H = this.H, al = this.alt, prima = al.k; al.passo(dt, { e: this.ciao ? e : this.e, ev: e, rot, ...this._centro(e), opaca: this.mapAlpha > 0.995, saluto: !!this.ciao, m: this.m, libera: this._libera(), W, H });
    const k = al.k, li = al.linee, dav = this._davanti(); if (k < 1) this._drawMap(e, rot); else if (li > 0.003 || prima < 1 || !this._vuota) g.clearRect(0, 0, W, H); this._vuota = k >= 1 && li <= 0.003;
    if (k > 0 && k < 1) { g.save(); g.globalCompositeOperation = 'destination-in'; g.fillStyle = rgba([0, 0, 0], 1 - k); g.fillRect(0, 0, W, H); g.restore(); }
    if (li > 0.003) this._pianta(g, (x, y) => al.punto(x, y), H / Math.pow(10, e), li, this.colors, 0.55);
    if (dav !== this._dav) { this._dav = dav; this._texts(); } this.$('#is-ric').classList.toggle('on', al.k > 0.6 && !this.ciao);
  }
  // dove sta il centro della carta. Sui primi metri è l'insieme altare + rampa (che va da +15 a −57 m) a stare al centro dello schermo, non il suo punto zero; salendo, il sito va al centro esatto: è lì che lo tiene il globo
  _centro(e) { return { cx: this.W / 2 + this.m.x, cy: this.H * lerp(0.46, 0.5, smoothstep(3.2, 6.2, e)) + this.m.y, oy: -21 * (1 - smoothstep(2.6, 4.2, e)) }; }
  // la parte di schermo libera dalle scritte: [sinistra, alto, destra, basso]
  _libera() { const W = this.W, H = this.H, [su, giu] = this.reserved || []; if (W > H * 1.1) return [giu ? Math.min(W * 0.42, (giu.x + giu.w) * 0.7) : 0, 0, W, H]; return [0, su ? su.y + su.h : 0, W, giu ? Math.max(H * 0.5, giu.y + 14) : H]; }

  _drawMap(e, rot) {
    const g = this.mctx, W = this.W, H = this.H, C = this.colors;
    const h = Math.pow(10, e), mpp = h / H, { cx, cy, oy } = this._centro(e), cx0 = cx - this.m.x, cy0 = cy - this.m.y;
    const cr = Math.cos(rot), sr = Math.sin(rot);
    // da lontano la Terra è una sfera vista in prospettiva: le distanze dal sito si accorciano come sul globo, e in dissolvenza le coste combaciano (q: distanza al quadrato, in raggi terrestri)
    const RD = 6371 / this._dist(e), K = e < 4.5 ? () => 1 : (m2) => { const q = m2 / 4.0589641e13; return (1 - q / 6 + q * q / 120) / (1 + RD * (q / 2 - q * q / 24 + q * q * q / 720)); };
    const X = (mx, my) => { const k = K(mx * mx + my * my) / mpp, sx = mx * k, sy = -(my - oy) * k; return cx + sx * cr + sy * sr; };
    const Y = (mx, my) => { const k = K(mx * mx + my * my) / mpp, sx = mx * k, sy = -(my - oy) * k; return cy - sx * sr + sy * cr; };
    const px0 = X(0, 0), py0 = Y(0, 0);                 // dov'è il sito sullo schermo
    // mare
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = rgba(C.sea, 1); g.fillRect(0, 0, W, H);
    const vg = g.createRadialGradient(cx0, cy0, 0, cx0, cy0, Math.hypot(W, H) * 0.62);
    vg.addColorStop(0, 'rgba(255,255,255,0.04)'); vg.addColorStop(1, 'rgba(0,0,0,0.38)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // costa
    const rv = (0.5 * Math.hypot(W, H) + Math.hypot(this.m.x, this.m.y)) * mpp * 1.06;
    const lod = this._pickLod(mpp, rv);
    if (lod) {
      const smooth = mpp < lod.tolM * 12;
      g.save();
      const riga = new Path2D(), terra = new Path2D();                       // la riga di costa, e la terra da riempire
      let drawn = 0;
      for (const r of lod.rings) {
        if (r.near > rv || r.n < 3) continue;
        const n = r.n, xy = r.xy, need = n * 2;
        drawn++;
        if (this._buf === undefined || this._buf.length < need) this._buf = new Float32Array(Math.max(need, 4096));
        const b = this._buf, mx = (i, j) => (b[2 * i] + b[2 * j]) / 2, my = (i, j) => (b[2 * i + 1] + b[2 * j + 1]) / 2;
        for (let i = 0; i < n; i++) { b[2 * i] = X(xy[2 * i], xy[2 * i + 1]); b[2 * i + 1] = Y(xy[2 * i], xy[2 * i + 1]); }
        const chiuso = new Path2D();
        if (smooth) {
          chiuso.moveTo(mx(n - 1, 0), my(n - 1, 0));
          for (let i = 0; i < n; i++) { const j = (i + 1) % n; chiuso.quadraticCurveTo(b[2 * i], b[2 * i + 1], mx(i, j), my(i, j)); }
        } else {
          chiuso.moveTo(b[0], b[1]);
          for (let i = 1; i < n; i++) chiuso.lineTo(b[2 * i], b[2 * i + 1]);
        }
        chiuso.closePath(); terra.addPath(chiuso);
        if (!r.cut) { riga.addPath(chiuso); continue; }
        // un anello tagliato dal bordo dei dati: la costa si interrompe lì
        for (let i = 0, giu = false; i < n; i++) {
          const p = (i + n - 1) % n, j = (i + 1) % n;
          if (r.cut[p]) { riga.moveTo(b[2 * i], b[2 * i + 1]); giu = true; } else if (!giu) { riga.moveTo(mx(p, i), my(p, i)); giu = true; }
          if (r.cut[i]) riga.lineTo(b[2 * i], b[2 * i + 1]);
          else if (smooth) riga.quadraticCurveTo(b[2 * i], b[2 * i + 1], mx(i, j), my(i, j));
          else { riga.lineTo(b[2 * i], b[2 * i + 1]); riga.lineTo(mx(i, j), my(i, j)); }
        }
      }
      if (drawn) {
        const pieno = 1 - (W > H ? smoothstep(6.2, 6.5, e) : smoothstep(6.5, 6.75, e));      // il chiaro della terraferma si spegne prima che nello schermo entri il bordo dei dati
        if (pieno > 0.01) { g.fillStyle = rgba(C.ink, (C.identity === 'B' ? 0.1 : 0.075) * pieno); g.fill(terra, 'evenodd'); }
        g.lineJoin = 'round';
        g.strokeStyle = rgba(C.ink, 0.045); g.lineWidth = 9; g.stroke(riga);
        g.strokeStyle = rgba(C.ink, 0.07); g.lineWidth = 4.5; g.stroke(riga);
        g.strokeStyle = rgba(C.ink, 0.82); g.lineWidth = 1.15; g.stroke(riga);
      }
      g.restore();
    }
    this._occ = [];                                     // ingombri già disegnati: i nomi non ci finiscono sopra
    // anelli di distanza
    this._rings(g, px0, py0, mpp, W, H, C, K, 6.18e6 * Math.acos(RD / (1 + RD)));      // non oltre l'orizzonte
    // schema dell'altare
    this._altar(g, px0, py0, mpp, cr, sr, C);
    // il sito
    this._pin(g, px0, py0, mpp, C);
    // nomi
    this._names(g, e, X, Y, W, H, C);
    // nord
    this._north(g, W, H, rot, C);
  }

  _rings(g, cx, cy, mpp, W, H, C, K, rmax) {
    const lang = getLang();
    const maxPx = Math.hypot(W, H) * 0.62;
    const ringA = 1 - smoothstep(2.5, 5, 1 / mpp);          // sull'altare bastano le quote: gli anelli si spengono
    if (ringA < 0.02) return;
    const j0 = Math.floor(Math.log10(mpp * 22)), j1 = Math.ceil(Math.log10(mpp * maxPx));
    g.save();
    g.globalAlpha = ringA;
    g.font = `500 10.5px ${C.fMono}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let j = j0; j <= j1; j++) {
      for (const m of [1, 2, 5]) {
        const r = m * Math.pow(10, j), px = r / mpp * K(r * r);
        if (px < 22 || px > maxPx || r > rmax) continue;
        const major = m === 1;
        g.beginPath(); g.arc(cx, cy, px, 0, Math.PI * 2);
        g.setLineDash(major ? [] : [2, 5]);
        g.strokeStyle = rgba(C.ink2, major ? 0.30 : 0.13); g.lineWidth = major ? 1 : 0.8; g.stroke();
        if (major) {
          const lx = cx, ly = cy - px;
          const txt = fmtLen(r, lang);
          const tw = g.measureText(txt).width + 10;
          if (ly > 8 && ly < H - 8 && !this._blocked({ x: lx - tw / 2, y: ly - 8, w: tw, h: 16 })) {
            g.setLineDash([]);
            g.fillStyle = rgba(C.sea, 0.95); g.fillRect(lx - tw / 2, ly - 8, tw, 16);
            g.fillStyle = rgba(C.ink, 0.78); g.fillText(txt, lx, ly + 0.5);
            this._occ.push({ x: lx - tw / 2 - 3, y: ly - 11, w: tw + 6, h: 22 });
          }
        }
      }
    }
    g.restore();
  }

  // la pianta sulla carta: il monumento è girato di tredici gradi rispetto al nord, e il segnaposto sta al centro della piattaforma
  _altar(g, cx, cy, mpp, cr, sr, C) {
    const ppm = 1 / mpp, c = Math.cos(ASSE * DEG), s = Math.sin(ASSE * DEG); if (ppm < 0.3 || ppm > 60) return;
    this._pianta(g, (x, y) => { const sx = (x * c + (y - 15) * s) * ppm, sy = (x * s - (y - 15) * c) * ppm; return [cx + sx * cr + sy * sr, cy - sx * sr + sy * cr]; }, ppm, smoothstep(0.3, 1.0, ppm) * (1 - smoothstep(30, 60, ppm)), C, 1);
  }
  // P: da un punto del monumento (metri) allo schermo; ppm: pixel per metro; a: quanto si vede; pieno: quanto è campita
  _pianta(g, P, ppm, a, C, pieno) {
    const D = this._disegno ||= { base: contorno(BASE, true), rampa: [...contorno(RAMPA_O), ...contorno(RAMPA_E)], su: [...GRADONI, SALA].map(({ x, y }) => [[x[1], y[0]], [x[1], y[1]], [x[0], y[1]], [x[0], y[0]]]), scala: [SCALA.x0, SCALA.x1].map((x) => [[x, SCALA.y0], [x, SCALA.y0 + SCALA.n * SCALA.pedata]]) };
    g.save(); g.globalAlpha = a; g.lineJoin = 'round';
    const linea = (L, chiusa = true) => { g.beginPath(); L.forEach((p, i) => { const q = P(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); if (chiusa) g.closePath(); };
    linea(D.rampa); g.fillStyle = rgba(C.acc, 0.10 * pieno); g.fill(); g.strokeStyle = rgba(C.acc, 0.85); g.lineWidth = 1.2; g.stroke();
    linea(D.base); g.fillStyle = rgba(C.acc, 0.16 * pieno); g.fill(); g.strokeStyle = rgba(C.acc, 0.95); g.lineWidth = 1.6; g.stroke();
    // ciò che stava sopra lo dice il disegno degli archeologi: a tratteggio
    g.setLineDash([3, 4]); g.lineWidth = 1; D.su.forEach((q, i) => { linea(q); g.strokeStyle = rgba(C.acc, i === D.su.length - 1 ? 0.7 : 0.42); g.stroke(); }); for (const q of D.scala) { linea(q, false); g.strokeStyle = rgba(C.acc, 0.5); g.stroke(); } g.setLineDash([]);
    // le quote
    const dimA = smoothstep(3.5, 6, ppm);
    if (dimA > 0.01) {
      g.globalAlpha = a * dimA;
      const dim = (a, b, off, label) => {
        // linea di quota tra due punti (metri) spostata di 'off' metri sul lato (normale a sinistra di a→b)
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
        const A = P(a[0] + nx * off, a[1] + ny * off), B = P(b[0] + nx * off, b[1] + ny * off);
        g.strokeStyle = rgba(C.ink, 0.8); g.fillStyle = rgba(C.ink, 0.95); g.lineWidth = 1;
        g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
        for (const [S, T] of [[A, B], [B, A]]) { const ux = S[0] - T[0], uy = S[1] - T[1], ul = Math.hypot(ux, uy) || 1; const tx = ux / ul, ty = uy / ul; g.beginPath(); g.moveTo(S[0], S[1]); g.lineTo(S[0] + (-ty) * 4 - tx * 7, S[1] + tx * 4 - ty * 7); g.lineTo(S[0] + ty * 4 - tx * 7, S[1] - tx * 4 - ty * 7); g.closePath(); g.fill(); }
        g.font = `600 11.5px ${C.fMono}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, tw = g.measureText(label).width + 10;
        g.fillStyle = rgba(C.sea, 0.92); g.fillRect(mx - tw / 2, my - 8, tw, 16); g.fillStyle = rgba(C.ink, 0.98); g.fillText(label, mx, my + 0.5);
      };
      dim([-18.4, 31.4], [18.9, 30.5], 4.5, '37 m');
      dim([18.9, 30.5], [17.8, 0], 4.5, '30 m');
      dim([-4.6, -41.4], [-6.3, 0], 5, '42 m');
      g.font = `500 10px ${C.fMono}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = rgba(C.ink2, 0.9);
      const q = P(9, -10); (getLang() === 'it' ? ['tratteggio:', 'ricostruzione'] : ['dashed:', 'reconstruction']).forEach((x, i) => g.fillText(x, q[0], q[1] + i * 13));
    }
    g.restore();
  }

  _pin(g, cx, cy, mpp, C) {
    const lang = getLang();
    const ppm = 1 / mpp;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 420);
    const big = smoothstep(2.2, 0.6, ppm);        // a scale grandi il sito è un punto; da vicino lo schema dell'altare
    if (big <= 0.01) return;
    g.save();
    g.globalAlpha = big;
    g.beginPath(); g.arc(cx, cy, 11 + 4 * pulse, 0, Math.PI * 2); g.strokeStyle = rgba(C.acc, 0.35 + 0.25 * (1 - pulse)); g.lineWidth = 1.2; g.stroke();
    g.beginPath(); g.arc(cx, cy, 4.2, 0, Math.PI * 2); g.fillStyle = rgba(C.acc, 1); g.fill();
    let name = "Monte d’Accoddi"; if (C.cap) name = name.toUpperCase();
    g.font = `600 13px ${C.fUi}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    const tw = g.measureText(name).width;
    g.lineWidth = 3; g.strokeStyle = rgba(C.sea, 0.9); g.strokeText(name, cx + 17, cy + 1);
    g.fillStyle = rgba(C.ink, 0.98); g.fillText(name, cx + 17, cy + 1);
    g.restore();
    this._occ.push({ x: cx - 18, y: cy - 18, w: 38 + tw, h: 36 });
  }

  _names(g, e, X, Y, W, H, C) {
    const lang = getLang();
    const placed = [];
    const hit = (r) => { if (this._blocked(r)) return true; for (const p of this._occ) if (r.x < p.x + p.w && r.x + r.w > p.x && r.y < p.y + p.h && r.y + r.h > p.y) return true; for (const p of placed) if (r.x < p.x + p.w && r.x + r.w > p.x && r.y < p.y + p.h && r.y + r.h > p.y) return true; return false; };
    // al di sotto del livello "regione" i nomi di mare e regione ingrandiscono con la scala
    const list = this.places.filter((p) => e >= Math.log10(p.h0) - 0.2 && e <= Math.log10(p.h1) + 0.2).sort((a, b) => a.imp - b.imp);
    g.save();
    g.textBaseline = 'middle';
    for (const p of list) {
      const a = Math.min(smoothstep(Math.log10(p.h0) - 0.2, Math.log10(p.h0) + 0.1, e), 1 - smoothstep(Math.log10(p.h1) - 0.1, Math.log10(p.h1) + 0.2, e));
      if (a <= 0.02) continue;
      const x = X(p.xy[0], p.xy[1]), y = Y(p.xy[0], p.xy[1]);
      if (x < -80 || x > W + 80 || y < -20 || y > H + 20) continue;
      let name = tr(p.n);
      if (p.k === 'city') {
        if (C.cap) name = name.toUpperCase();
        const size = p.imp === 1 ? 13 : p.imp === 2 ? 12 : 11;
        g.font = `${p.imp === 1 ? 600 : 500} ${size}px ${C.fUi}`; g.textAlign = 'left';
        const w = g.measureText(name).width;
        const spots = [[x + 8, y - size / 2], [x - 8 - w, y - size / 2], [x - w / 2, y - 18], [x - w / 2, y + 7]];
        let spot = null;
        for (const [tx, ty] of spots) { const r = { x: tx - 2, y: ty - 1, w: w + 4, h: size + 3 }; if (!hit(r)) { spot = r; break; } }
        if (!spot) continue;
        placed.push(spot);
        g.globalAlpha = a;
        g.beginPath(); g.arc(x, y, p.imp === 1 ? 3 : 2.4, 0, Math.PI * 2); g.fillStyle = rgba(C.ink, 0.95); g.fill();
        g.lineWidth = 3; g.strokeStyle = rgba(C.sea, 0.85); g.strokeText(name, spot.x + 2, spot.y + size / 2 + 1);
        g.fillStyle = rgba(C.ink, 0.95); g.textAlign = 'left'; g.fillText(name, spot.x + 2, spot.y + size / 2 + 1);
      } else {
        // regioni e mari: lettere spaziate, corsivo di visualizzazione
        if (C.cap) name = name.toUpperCase();
        const size = p.k === 'sea' ? 15 : 17;
        g.font = `italic 400 ${size}px ${C.fDisp}`;
        try { g.letterSpacing = (p.k === 'sea' ? 5 : 3) + 'px'; } catch (err) { /* niente */ }
        const w = g.measureText(name).width;
        const r = { x: x - w / 2, y: y - size / 2, w, h: size + 4 };
        if (hit(r)) { try { g.letterSpacing = '0px'; } catch (err) { /* niente */ } continue; }
        placed.push(r);
        g.globalAlpha = a * (p.k === 'sea' ? 0.62 : 0.75);
        g.fillStyle = rgba(p.k === 'sea' ? C.ink2 : C.ink, 1); g.textAlign = 'center'; g.fillText(name, x, y);
        try { g.letterSpacing = '0px'; } catch (err) { /* niente */ }
      }
    }
    g.restore();
  }

  _north(g, W, H, rot, C) {
    // freccia del nord in alto a destra, ruotata con la mappa
    const x = W - 36, y = 58;
    g.save();
    g.translate(x, y); g.rotate(-rot);
    g.globalAlpha = 0.8;
    g.beginPath(); g.moveTo(0, -13); g.lineTo(5, 5); g.lineTo(0, 1.5); g.lineTo(-5, 5); g.closePath();
    g.fillStyle = rgba(C.ink, 0.9); g.fill();
    g.rotate(rot);
    g.font = `600 10px ${C.fUi}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = rgba(C.ink2, 1);
    const off = 22; g.fillText('N', Math.sin(rot) * -off * -1 * 0 + Math.sin(rot) * off, -Math.cos(rot) * off);
    g.restore();
  }

  // ----------------------------------------------------------------------------------------- comandi di prova
  debugSet(e, mode = 'hold') { this._ciaoOff(); this.e = e; this.mode = mode; this.m = this._fermo(); this._texts(); this._caption(true); }
}
