// Il cielo da un luogo: la camera si posa sulla superficie di un corpo solido e guarda in su. Da un altro mondo l'orizzonte è una ricostruzione
// semplificata (niente atmosfera); dalla Terra il colore del cielo segue l'altezza del Sole e le stelle si spengono di giorno.
import { el, DEG, TAU, clamp, lerp, vdot, vlen, vnorm, vsub, vadd, vscale, vcross, smoothstep, msFromJd, fmtDate, coperto } from './util.js';
import { getLang, onLang } from './i18n.js';
import { ICONS } from './icons.js';
import * as A from './astro.js';

const GAS = new Set(['jupiter', 'saturn', 'uranus', 'neptune']);
// [latitudine, longitudine est, luogo italiano, luogo inglese]
const SITES = {
  moon: [0, 0, 'Faccia visibile, al centro', 'Near side, centre'], mars: [18.4, 77.5, 'Cratere Jezero', 'Jezero crater'],
  titan: [-10.6, 192.3, 'Sito di Huygens', 'Huygens site'], europa: [0, 0, 'Il lato verso Giove', 'The side facing Jupiter'], io: [0, 0, 'Il lato verso Giove', 'The side facing Jupiter'],
  ganymede: [0, 0, 'Il lato verso Giove', 'The side facing Jupiter'], callisto: [0, 0, 'Il lato verso Giove', 'The side facing Jupiter'], enceladus: [0, 0, 'Il lato verso Saturno', 'The side facing Saturn'],
  pluto: [0, 180, 'Il lato opposto a Caronte', 'The side away from Charon'], charon: [0, 0, 'Il lato verso Plutone', 'The side facing Pluto'], mercury: [0, 0, 'Sull’equatore', 'On the equator'], venus: [0, 0, 'Sull’equatore', 'On the equator'],
};
export const canSky = (o) => !!(o && o.R > 0 && o.rotM && ['planet', 'moon', 'dwarf'].includes(o.kind) && !GAS.has(o.id));

// il luogo di partenza (Monte d'Accoddi) e dove si ricorda l'ultimo scelto
export const PLACE0 = { lat: 40.7911, lon: 8.4489, name: { it: 'Monte d’Accoddi', en: 'Monte d’Accoddi' }, tz: 'Europe/Rome' };
const PLACE_KEY = 'kosmico.place';
const loadPlace = () => {
  try { const j = JSON.parse(localStorage.getItem(PLACE_KEY) || 'null'); if (j && isFinite(j.lat) && isFinite(j.lon) && j.name) return j; } catch (e) { /* niente */ }
  return { ...PLACE0 };
};

// ------------------------------------------------------------------------------------- geometria del luogo
// riferimento locale in coordinate equatoriali: n = zenit, e = est, nn = nord; R = matrice corpo → equatoriale
export function localFrame(R, lat, lon) {
  const la = lat * DEG, lo = lon * DEG;
  const mv = (v) => [R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]];
  return {
    n: mv([Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]),
    e: mv([-Math.sin(lo), Math.cos(lo), 0]),
    nn: mv([-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la)]),
  };
}
// altezza e azimut (radianti, azimut da Nord verso Est) di una direzione equatoriale
export const altAz = (f, d) => ({ alt: Math.asin(clamp(vdot(d, f.n), -1, 1)), az: ((Math.atan2(vdot(d, f.e), vdot(d, f.nn)) % TAU) + TAU) % TAU });
export const fromAltAz = (f, az, alt) => vnorm(vadd(vadd(vscale(f.nn, Math.cos(alt) * Math.cos(az)), vscale(f.e, Math.cos(alt) * Math.sin(az))), vscale(f.n, Math.sin(alt))));
export const wrapPi = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const WIND = { it: ['Nord', 'Nord-Est', 'Est', 'Sud-Est', 'Sud', 'Sud-Ovest', 'Ovest', 'Nord-Ovest'], en: ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'] };
export const windName = (az, lang = getLang()) => (WIND[lang] || WIND.it)[Math.round((((az % TAU) + TAU) % TAU) / (TAU / 8)) % 8];

// ora locale di un luogo, nel suo fuso orario
export function fmtLocal(jd, tz, lang = getLang()) {
  try { return new Intl.DateTimeFormat(lang === 'it' ? 'it-IT' : 'en-GB', { timeZone: tz || undefined, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(msFromJd(jd))); }
  catch (e) { return fmtDate(jd, lang); }
}

// ------------------------------------------------------------------------------------- colori del cielo (seguono l'altezza del Sole, in gradi)
const lerpKeys = (keys, x) => {
  if (x <= keys[0][0]) return keys[0][1].slice(); if (x >= keys[keys.length - 1][0]) return keys[keys.length - 1][1].slice();
  let i = 1; while (keys[i][0] < x) i++;
  const [x0, a] = keys[i - 1], [x1, b] = keys[i], t = (x - x0) / (x1 - x0);
  return a.map((v, k) => v + (b[k] - v) * t);
};
const BACK = [[-18, [0, 0, 0]], [-12, [0.004, 0.008, 0.03]], [-6, [0.02, 0.04, 0.13]], [0, [0.11, 0.2, 0.42]], [6, [0.2, 0.42, 0.76]], [25, [0.24, 0.5, 0.88]]];
const HORIZON = [[-19, [0, 0, 0, 0]], [-14, [30, 40, 100, 0.22]], [-8, [90, 70, 140, 0.42]], [-3, [235, 120, 90, 0.6]], [1, [255, 160, 90, 0.7]], [8, [205, 205, 240, 0.6]], [25, [175, 212, 255, 0.55]]];

export class Sky {
  constructor(app) {
    this.app = app; this.obj = null; this.home = loadPlace(); this.place = this.home; this.day = 0; this.sunAlt = -90;     // home = il luogo scelto (si ricorda); place = quello in uso, che può essere una meta di passaggio
    this.hooks = { enter: [], exit: [] };
    this.decorate = null;                      // una funzione che dà i comandi in più della barra (li aggiunge «Cielo da qui» per la Terra)
    this.note = null;
    this.bar = el('div', { id: 'skybar', hidden: true });
    this.glow = el('div', { id: 'skyglow', hidden: true, 'aria-hidden': 'true' });
    const c = document.getElementById('c'); if (c) c.after(this.glow); else document.getElementById('app').prepend(this.glow);
    document.getElementById('app').append(this.bar);
    onLang(() => this._bar());
    app.on('frame', (view, dt) => this._tick(view, dt));
  }
  get active() { return !!this.obj; }
  get onEarth() { return !!this.obj && this.obj.id === 'earth'; }

  // ----------------------------------------------------------------------------------- entrare e uscire
  // opts: {place, az, alt (radianti), note}
  enter(obj, opts = {}) {
    const app = this.app, nav = app.nav; if (!canSky(obj)) return false;
    if (this.obj) this.exit(true, true);
    if (app.ui) { app.ui.closeSheet(); app.ui.clearSel(); }
    if (obj.id === 'earth') { if (opts.place) this._storePlace(opts.place, !!opts.temp); else if (this.place !== this.home) this.place = this.home; }
    let s;
    if (obj.id === 'earth') { const p = this.place; s = [p.lat, p.lon, p.name.it, p.name.en]; }
    else s = SITES[obj.id] || [0, 0, 'Sull’equatore', 'On the equator'];
    this.obj = obj; this.site = s; this.note = opts.note || null; this.segui(null);
    this.saved = { mix: app.mixTarget, cons: app.layers.constellations, orbits: app.layers.orbits, belts: app.layers.belts, smallOrbits: app.layers.smallOrbits };
    app.mix = app.mixTarget = 1; app.world.update(app.jd, 1); app.layers.constellations = true;      // si atterra di colpo: anche la scala vera c'è subito, o per un secondo i pianeti scivolano nel cielo
    if (obj.id === 'earth') { app.layers.orbits = false; app.layers.belts = false; app.layers.smallOrbits = false; }     // dalla Terra le orbite e le fasce sono solo righe sul cielo
    const az = opts.az ?? (obj.id === 'earth' && s[0] < 0 ? 0 : (obj.id === 'earth' ? Math.PI : 0));
    nav.flight = null; nav.target = obj; nav.sky = { lat: s[0], lon: s[1] }; nav.skyZoom = nav.skyZoomT = 1;
    nav.yaw = -az; nav.pitch = opts.alt ?? 0.32; nav.yawV = nav.pitchV = 0;
    document.getElementById('hud').classList.add('sky'); app.panels.push('cielo', () => this.exit(), true);
    this._bar();
    for (const f of this.hooks.enter) f(obj);
    return true;
  }
  exit(quiet, resta) {
    const app = this.app, nav = app.nav, o = this.obj; if (!o) return;
    for (const f of this.hooks.exit) f(o, quiet);
    nav.sky = null; this.obj = null; this.note = null; this.segui(null); nav.skyZoom = nav.skyZoomT = 1; this.place = this.home;      // una meta di passaggio non resta
    app.mixTarget = this.saved.mix; if (!resta) { app.mix = app.mixTarget; app.world.update(app.jd, app.mix); }      // la scala torna subito quella di prima: se no il pianeta, crescendo, arrivava addosso alla camera
    app.layers.constellations = this.saved.cons; app.layers.orbits = this.saved.orbits; app.layers.belts = this.saved.belts; app.layers.smallOrbits = this.saved.smallOrbits;
    if (app.constellations) app.constellations.highlight(null);
    app.R.setBackdrop(0, 0, 0); this.day = 0; this.eclissi = 0; this.sunAlt = -90; this.glow.hidden = true; this.glow.style.background = this._gs = '';        // se no la foschia di oggi pomeriggio restava sul cielo di stasera
    document.getElementById('hud').classList.remove('sky'); this.bar.hidden = true; if (!resta) app.panels.pop('cielo');
    if (!quiet) { nav.jumpTo(o, app.ui ? app.ui.cat.viewDistFor(o) : undefined, 0.6, 0.4); if (app.ui) app.ui.updateFabs(); }
  }

  // ----------------------------------------------------------------------------------- il luogo
  // temp: una meta di passaggio (dove si vede un'eclissi, dove sale una costellazione): si guarda, ma non diventa il tuo luogo
  _storePlace(p, temp) {
    const q = { lat: clamp(+p.lat, -90, 90), lon: ((+p.lon + 540) % 360) - 180, name: p.name || { it: 'Luogo scelto', en: 'Chosen place' }, tz: p.tz || null };
    this.place = q;
    if (!temp) { this.home = q; try { localStorage.setItem(PLACE_KEY, JSON.stringify(q)); } catch (e) { /* niente */ } }
  }
  backHome() {      // dalla meta di passaggio al tuo luogo
    if (this.place === this.home) return;
    this.place = this.home; if (this.onEarth) { const q = this.place; this.app.nav.sky = { lat: q.lat, lon: q.lon }; this.site = [q.lat, q.lon, q.name.it, q.name.en]; this._bar(); }
  }
  setPlace(p, temp) {
    this._storePlace(p, temp);
    if (this.onEarth) { const q = this.place; this.app.nav.sky = { lat: q.lat, lon: q.lon }; this.site = [q.lat, q.lon, q.name.it, q.name.en]; this._bar(); }
  }
  // la matrice corpo → equatoriale a un dato giorno giuliano (esatta, senza aspettare il fotogramma)
  rotAt(jd) {
    const o = this.obj, r = o && o.spec && o.spec.rot;
    return r && r.iau ? A.bodyRotation(r.iau, jd).R : (o ? o.rotM : null);
  }
  frameAt(jd) { const R = this.rotAt(jd), n = this.app.nav.sky; return R && n ? localFrame(R, n.lat, n.lon) : null; }
  get frame() { const o = this.obj, n = this.app.nav.sky; return o && o.rotM && n ? localFrame(o.rotM, n.lat, n.lon) : null; }

  // direzione equatoriale (versore) di un oggetto visto dal luogo: pianeta o luna per id, «con:Ori», «s:NNN» (stella HYG)
  dirOf(id) {
    const app = this.app, o = this.obj; if (!o || !id) return null;
    if (id.startsWith('con:')) { const c = app.constellations.centers.find((x) => x.abbr === id.slice(4)); return c ? c.dir : null; }
    if (id.startsWith('dir:')) { const [ra, dec] = id.slice(4).split(',').map(Number); return isFinite(ra) && isFinite(dec) ? A.raDecToVec(ra, dec) : null; }     // un punto fisso del cielo (gradi): il radiante di uno sciame
    if (id.startsWith('s:')) { const f = app.stars && app.stars.data && app.stars.data.f, q = +id.slice(2) * 8; return f && f[q + 2] !== undefined ? vnorm([f[q], f[q + 1], f[q + 2]]) : null; }
    const b = app.world.get(id); if (!b || !b.tpos || b === o) return null;
    const f = this.frame;                                                                     // dalla superficie, non dal centro: per la Luna la parallasse vale fino a quasi 1°
    return vnorm(vsub(b.tpos, f && o.R > 0 ? vadd(o.tpos, vscale(f.n, o.R)) : o.tpos));
  }
  // dove sta guardando la camera: azimut (da Nord verso Est) e altezza, in radianti
  get view() { const n = this.app.nav; return { az: (((-n.yaw) % TAU) + TAU) % TAU, alt: n.pitch }; }
  // gira la camera verso azimut e altezza (radianti)
  lookAt(az, alt) { const n = this.app.nav; n.yaw = -az; n.pitch = clamp(alt, -1.5, 1.5); n.yawV = n.pitchV = 0; }
  // gira la camera verso una direzione equatoriale al giorno giuliano jd; fitRadius = raggio angolare (rad) da far stare in campo
  lookAtDir(d, { jd, fitRadius } = {}) {
    const nav = this.app.nav, f = this.frameAt(jd ?? this.app.jd); if (!f) return null;
    const { az, alt } = altAz(f, d);
    let zoom = 1;
    if (fitRadius) {
      const asp = Math.max(0.3, nav.aspect || 0.5), fv0 = nav.fovBase || 60 * DEG, fh0 = 2 * Math.atan(Math.tan(fv0 / 2) * asp);
      zoom = clamp((2 * fitRadius * 1.15) / Math.min(fh0, fv0 * 0.7), 0.05, 1.3);
    }
    nav.skyZoomT = zoom; this.segui(null);
    this.lookAt(az, alt - 0.1 * (nav.fovBase || 1) * zoom);     // un po' sotto il centro: la barra copre il fondo
    return { az, alt, zoom };
  }
  // resta su un corpo mentre il tempo corre (un'eclissi, la Luna): la vista si sposta con lui e il dito può sempre muoverla. Quando tramonta, o se lo si lascia fuori dallo schermo, non lo segue più
  segui(id) { this.seguito = id || null; this._seg = null; }
  insegui() {
    const n = this.app.nav, f = this.frame, d = f && this.dirOf(this.seguito); if (!d) return;
    const { az, alt } = altAz(f, d), p = this._seg, giro = (x) => x - TAU * Math.round(x / TAU); this._seg = [az, alt]; if (!p) return;
    if (alt < -0.02 || Math.abs(alt - p[1]) > 0.5) { this.segui(null); return; }
    n.yaw -= giro(az - p[0]); n.pitch = clamp(n.pitch + alt - p[1], -1.5, 1.5);
    if (Math.hypot(giro(az + n.yaw) * Math.cos(alt), alt - n.pitch) > (n.fov || 1) * 0.8) this.segui(null);
  }
  setNote(text) { this.note = text || null; this._bar(); }

  // ----------------------------------------------------------------------------------- ogni fotogramma
  _tick(view, dt) {
    if (!this.obj) return;
    this._clock = (this._clock || 0) + dt;
    if (this._clock > 0.2) { this._clock = 0; this._stat(); }
  }
  // il cielo visto dalla Terra: lo chiama main.js a ogni passo, prima del disegno
  _atmosphere(view) {
    const app = this.app, o = this.obj, sun = app.world.sun, f = this.frame; if (!sun || !f) return;
    const d = vnorm(vsub(sun.tpos, o.tpos)), sa = altAz(f, d), sd = sa.alt / DEG;
    // Eclissi di Sole: quanto ne copre la Luna, da qui. L'occhio si adatta, quindi il cielo cambia davvero solo quando ne resta meno di un decimo; nella totalità è un crepuscolo profondo, con le stelle
    // più luminose e un'alba tutto attorno all'orizzonte
    const luna = app.find('moon'), a = vsub(sun.dpos, view.cam), m = luna && vsub(luna.dpos, view.cam), da = vlen(a), dm = m ? vlen(m) : 1;
    const cop = m && sd > -7 ? coperto(Math.asin(Math.min(1, sun.drad / da)), Math.asin(Math.min(1, luna.drad / dm)), Math.acos(clamp(vdot(a, m) / (da * dm), -1, 1))) : 0;
    const buio = smoothstep(0, 3.2, -Math.log10(Math.max(1 - cop, 1e-4))), sv = buio > 0 ? Math.min(sd, lerp(25, -4.2, buio)) : sd;      // l'altezza che il Sole avrebbe in un cielo così scuro
    this.sunAlt = sd; this.eclissi = cop; this.day = smoothstep(-14, -1, sd) * (1 - 0.3 * smoothstep(0.7, 1, buio));
    const b = lerpKeys(BACK, sv); app.R.setBackdrop(b[0], b[1], b[2]);
    // alone dell'orizzonte: striscia colorata sopra la linea, più viva dalla parte del Sole
    const g = this.glow, W = view.width, H = view.height;
    if (sd < -19) { if (this._gs !== '') { g.style.background = ''; this._gs = ''; } g.hidden = false; return; }
    g.hidden = false;
    const yh = clamp((0.5 + 0.5 * Math.tan(app.nav.pitch + 0.016) * view.proj[1]) * H, -4 * H, 5 * H);
    const hz = lerpKeys(HORIZON, buio > 0 ? Math.max(sv, Math.min(sd, -2.5)) : sd), col = `${Math.round(hz[0])},${Math.round(hz[1])},${Math.round(hz[2])}`;
    // dove cade, in orizzontale, il punto dell'orizzonte sotto il Sole
    const pd = fromAltAz(f, sa.az, 0), z = vdot(pd, view.back);
    let sx = W / 2;
    if (z < 0) sx = (vdot(pd, view.right) * view.proj[0] / -z * 0.5 + 0.5) * W; else sx = vdot(pd, view.right) >= 0 ? 2.5 * W : -1.5 * W;
    sx = clamp(sx, -1.5 * W, 2.5 * W);
    const near = 1 - smoothstep(0, 22, Math.abs(sd + 2));
    const css = `radial-gradient(ellipse ${Math.round(W * 0.95)}px ${Math.round(H * 0.34)}px at ${Math.round(sx)}px ${Math.round(yh)}px, rgba(255,170,100,${(0.65 * near).toFixed(3)}) 0%, rgba(255,170,100,0) 100%),`
      + `linear-gradient(to bottom, rgba(${col},0) ${Math.round(yh - 0.5 * H)}px, rgba(${col},${(hz[3] * 0.5).toFixed(3)}) ${Math.round(yh - 0.1 * H)}px, rgba(${col},${hz[3].toFixed(3)}) ${Math.round(yh)}px, rgba(${col},0) ${Math.round(yh + 0.05 * H)}px)`;
    if (css !== this._gs) { g.style.background = css; this._gs = css; }
  }

  // ----------------------------------------------------------------------------------- la barra
  _stat() {
    if (!this.statEl || !this.obj) return;
    const L = getLang(), v = this.view, deg = Math.round(v.alt / DEG), it = L === 'it';
    const dir = windName(v.az, L);
    const h = deg >= 3 ? (it ? `${deg}° sull’orizzonte` : `${deg}° above the horizon`) : deg <= -3 ? (it ? `${-deg}° sotto l’orizzonte` : `${-deg}° below the horizon`) : (it ? 'all’altezza dell’orizzonte' : 'at the horizon');
    const txt = (it ? 'Verso ' : 'Facing ') + dir + ' · ' + h;
    if (txt !== this._st) { this._st = txt; this.statEl.textContent = txt; }
    if (this.metaEl && this.onEarth) { const m = this._meta(); if (m !== this._mt) { this._mt = m; this.metaEl.textContent = m; } }
  }
  _meta() {
    const L = getLang(), o = this.obj, it = L === 'it', nm = o.name[L] || o.name.it || o.name;
    if (o.id === 'earth') return (it ? ('Cielo da ' + this.site[2]).replace('da Punto', 'dal punto') : 'Sky from ' + this.site[3].replace('Point', 'the point')) + ' · ' + fmtLocal(this.app.jd, this.place.tz, L);
    return (it ? 'Cielo da ' : 'Sky from ') + nm + ' · ' + (it ? this.site[2] : this.site[3]);
  }
  _bar() {
    const o = this.obj; if (!o) return;
    const L = getLang(), it = L === 'it', earth = o.id === 'earth';
    this.bar.innerHTML = ''; this._st = this._mt = null;
    this.metaEl = el('div', { class: 'tour-meta' }, this._meta());
    this.statEl = el('p', { class: 'sky-stat' });
    this.bar.append(this.metaEl);
    if (earth) {
      this.bar.append(this.statEl);
      if (this.note) this.bar.append(el('p', { class: 'tour-txt sky-note' }, this.note));
      const ctl = el('div', { class: 'sky-ctl' });
      if (this.decorate) for (const b of this.decorate()) ctl.append(b);
      ctl.append(el('button', { class: 'sk', onclick: () => this.exit(), 'aria-label': it ? 'Torna su' : 'Back up' }, el('span', { class: 'ski', html: ICONS.close }), el('span', { class: 'skl' }, it ? 'Esci' : 'Exit')));
      this.bar.append(ctl);
    } else {
      this.bar.append(
        el('p', { class: 'tour-txt' }, it ? 'Trascina per guardarti intorno; accelera il tempo per vedere ruotare il cielo. Orizzonte semplificato, senza atmosfera.' : 'Drag to look around; speed up time to watch the sky turn. Simplified horizon, no atmosphere.'),
        el('div', { class: 'tour-btns' }, el('button', { class: 'btn primary', onclick: () => this.exit() }, it ? 'Torna su' : 'Back up')));
    }
    this.bar.hidden = false; this._stat();
  }
  refreshBar() { this._bar(); }
}
