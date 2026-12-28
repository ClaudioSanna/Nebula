// «Cielo da qui»: il cielo sopra un luogo (il tuo, o uno scelto), adesso o in un'altra data. Con la bussola e l'inclinazione del telefono lo tieni
// in mano come una finestra; «Trova» ti porta a un pianeta, a una stella o a una costellazione con un anello e una freccia.
// Tutto avviene sul dispositivo: la posizione non viene mandata a nessuno.
import { el, DEG, TAU, J2000, clamp, vdot, jdFromMs, msFromJd } from './util.js';
import { ICONS } from './icons.js';
import { getLang } from './i18n.js';
import { pill, awake } from './kit.js';
import { PLACE0, localFrame, altAz, wrapPi, windName, fmtLocal } from './sky.js';
import * as A from './astro.js';

const { Astronomy } = A;
const S = (it, en) => ({ it, en });
const pad2 = (n) => String(n).padStart(2, '0');
const jdNow = () => jdFromMs(Date.now());
const tx = (o, L = getLang()) => (typeof o === 'string' ? o : o[L] || o.it);

// [italiano, inglese, latitudine, longitudine est, fuso orario]
export const CITIES = [
  ['Monte d’Accoddi', 'Monte d’Accoddi', 40.7911, 8.4489, 'Europe/Rome'], ['Sassari', 'Sassari', 40.7259, 8.5556, 'Europe/Rome'], ['Cagliari', 'Cagliari', 39.2238, 9.1217, 'Europe/Rome'],
  ['Roma', 'Rome', 41.9028, 12.4964, 'Europe/Rome'], ['Milano', 'Milan', 45.4642, 9.19, 'Europe/Rome'], ['Napoli', 'Naples', 40.8518, 14.2681, 'Europe/Rome'], ['Torino', 'Turin', 45.0703, 7.6869, 'Europe/Rome'],
  ['Palermo', 'Palermo', 38.1157, 13.3615, 'Europe/Rome'], ['Bologna', 'Bologna', 44.4949, 11.3426, 'Europe/Rome'], ['Firenze', 'Florence', 43.7696, 11.2558, 'Europe/Rome'], ['Venezia', 'Venice', 45.4408, 12.3155, 'Europe/Rome'],
  ['Genova', 'Genoa', 44.4056, 8.9463, 'Europe/Rome'], ['Bari', 'Bari', 41.1171, 16.8719, 'Europe/Rome'], ['Trieste', 'Trieste', 45.6495, 13.7768, 'Europe/Rome'],
  ['Londra', 'London', 51.5074, -0.1278, 'Europe/London'], ['Parigi', 'Paris', 48.8566, 2.3522, 'Europe/Paris'], ['Madrid', 'Madrid', 40.4168, -3.7038, 'Europe/Madrid'], ['Berlino', 'Berlin', 52.52, 13.405, 'Europe/Berlin'],
  ['Atene', 'Athens', 37.9838, 23.7275, 'Europe/Athens'], ['Lisbona', 'Lisbon', 38.7223, -9.1393, 'Europe/Lisbon'], ['Reykjavík', 'Reykjavík', 64.1466, -21.9426, 'Atlantic/Reykjavik'], ['Tromsø', 'Tromsø', 69.6492, 18.9553, 'Europe/Oslo'],
  ['New York', 'New York', 40.7128, -74.006, 'America/New_York'], ['Los Angeles', 'Los Angeles', 34.0522, -118.2437, 'America/Los_Angeles'], ['Anchorage', 'Anchorage', 61.2181, -149.9003, 'America/Anchorage'],
  ['Città del Messico', 'Mexico City', 19.4326, -99.1332, 'America/Mexico_City'], ['Quito', 'Quito', -0.1807, -78.4678, 'America/Guayaquil'], ['San Paolo', 'São Paulo', -23.5505, -46.6333, 'America/Sao_Paulo'],
  ['Buenos Aires', 'Buenos Aires', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'], ['Santiago del Cile', 'Santiago', -33.4489, -70.6693, 'America/Santiago'], ['Ushuaia', 'Ushuaia', -54.8019, -68.303, 'America/Argentina/Ushuaia'],
  ['Il Cairo', 'Cairo', 30.0444, 31.2357, 'Africa/Cairo'], ['Nairobi', 'Nairobi', -1.2921, 36.8219, 'Africa/Nairobi'], ['Città del Capo', 'Cape Town', -33.9249, 18.4241, 'Africa/Johannesburg'],
  ['Dubai', 'Dubai', 25.2048, 55.2708, 'Asia/Dubai'], ['Mumbai', 'Mumbai', 19.076, 72.8777, 'Asia/Kolkata'], ['Nuova Delhi', 'New Delhi', 28.6139, 77.209, 'Asia/Kolkata'], ['Bangkok', 'Bangkok', 13.7563, 100.5018, 'Asia/Bangkok'],
  ['Singapore', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'], ['Pechino', 'Beijing', 39.9042, 116.4074, 'Asia/Shanghai'], ['Tokyo', 'Tokyo', 35.6762, 139.6503, 'Asia/Tokyo'],
  ['Sydney', 'Sydney', -33.8688, 151.2093, 'Australia/Sydney'], ['Auckland', 'Auckland', -36.8485, 174.7633, 'Pacific/Auckland'], ['Honolulu', 'Honolulu', 21.3069, -157.8583, 'Pacific/Honolulu'],
  ['Mauna Kea (osservatorio)', 'Mauna Kea (observatory)', 19.8207, -155.4681, 'Pacific/Honolulu'], ['Atacama (osservatorio Paranal)', 'Atacama (Paranal observatory)', -24.6275, -70.4044, 'America/Santiago'],
  ['Polo Nord', 'North Pole', 89.9, 0, 'UTC'], ['Polo Sud', 'South Pole', -89.9, 0, 'Pacific/Auckland'],
];
export const cityPlace = (c) => ({ lat: c[2], lon: c[3], name: { it: c[0], en: c[1] }, tz: c[4] });
export const deviceTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch (e) { return null; } };
export const hav = (la1, lo1, la2, lo2) => { const a = Math.sin((la2 - la1) * DEG / 2) ** 2 + Math.cos(la1 * DEG) * Math.cos(la2 * DEG) * Math.sin((lo2 - lo1) * DEG / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(a)); };

// ------------------------------------------------------------------------------------- ore a muro nei fusi orari
const tzParts = (ms, tz) => {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz || undefined, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p = {}; for (const x of f.formatToParts(new Date(ms))) if (x.type !== 'literal') p[x.type] = +x.value;
  return p;
};
const tzOffset = (ms, tz) => { const p = tzParts(ms, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
// ora a muro (nel fuso tz) → giorno giuliano
export function wallToJd(y, mo, d, h, mi, tz) { const g = Date.UTC(y, mo - 1, d, h, mi); let ms = g; for (let i = 0; i < 3; i++) ms = g - tzOffset(ms, tz); return jdFromMs(ms); }
export const wall = (jd, tz) => tzParts(msFromJd(jd), tz);
const inputValue = (jd, tz) => { try { const p = wall(jd, tz); return `${String(p.year).padStart(4, '0')}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour % 24)}:${pad2(p.minute)}`; } catch (e) { return ''; } };
export const clock = (jd, tz) => { try { return new Intl.DateTimeFormat(getLang() === 'it' ? 'it-IT' : 'en-GB', { timeZone: tz || undefined, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(msFromJd(jd))); } catch (e) { return ''; } };
export const dayFmt = (jd, tz) => { try { return new Intl.DateTimeFormat(getLang() === 'it' ? 'it-IT' : 'en-GB', { timeZone: tz || undefined, day: 'numeric', month: 'long' }).format(new Date(msFromJd(jd))); } catch (e) { return ''; } };
// «stasera alle 22» nel luogo: oggi alle 22 se sono tra le 5 e le 22, altrimenti adesso (è già notte)
export function tonightJd(place) {
  const now = jdNow(), p = wall(now, place.tz);
  return p.hour >= 5 && p.hour < 22 ? wallToJd(p.year, p.month, p.day, 22, 0, place.tz) : now;
}

// ------------------------------------------------------------------------------------- il Trova: l'anello e la freccia
class Finder {
  constructor(app, here) {
    this.app = app; this.here = here; this.target = null;
    this.ring = el('div', { class: 'fd-ring' });
    this.arrow = el('div', { class: 'fd-arrow', html: ICONS.up });
    this.tagName = el('b'); this.tagHint = el('span');
    this.x = el('button', { class: 'fd-x', html: ICONS.close, onclick: () => this.clear(), 'aria-label': 'Chiudi' });
    this.tag = el('div', { class: 'fd-tag' }, el('div', {}, this.tagName, this.tagHint), this.x);
    this.root = el('div', { id: 'finder', hidden: true }, this.ring, this.arrow, this.tag);
    document.getElementById('hud').append(this.root);
    app.on('frame', (view) => this._frame(view));
  }
  set(t) {
    this.target = t; this.tagName.textContent = tx(t.name); this.x.setAttribute('aria-label', getLang() === 'it' ? 'Chiudi' : 'Close'); this.root.hidden = false; this.root.classList.remove('hit');
    const con = t.id.startsWith('con:'); this.app.constellations.highlight(con ? t.id.slice(4) : null);
    this.here.sky.refreshBar();
  }
  clear() { if (!this.target) return; this.target = null; this.root.hidden = true; this.app.constellations && this.app.constellations.highlight(null); this.here.sky.refreshBar(); }
  _frame(view) {
    const t = this.target, sky = this.here.sky; if (!t) return;
    if (!sky.onEarth) { this.root.hidden = true; return; }
    const d = sky.dirOf(t.id), f = sky.frame; if (!d || !f) { this.root.hidden = true; return; }
    this.root.hidden = false;
    const L = getLang(), it = L === 'it', aa = altAz(f, d), v = sky.view, W = view.width, H = view.height;
    const z = vdot(d, view.back), x = vdot(d, view.right), y = vdot(d, view.up);
    const under = aa.alt < -0.5 * DEG;
    this.root.classList.toggle('below', under);
    let nx = 0, ny = 0, on = false;
    if (z < -1e-6) { nx = x * view.proj[0] / -z; ny = y * view.proj[1] / -z; on = Math.abs(nx) < 0.88 && Math.abs(ny) < 0.8; }
    const hit = -z > Math.cos(4 * DEG) && !under;
    this.root.classList.toggle('hit', hit);
    const con = t.id.startsWith('con:');
    if (under) {
      this.ring.style.opacity = 0; this.arrow.style.opacity = 0;
      const nowMs = performance.now();
      if (this._rk !== t.id || nowMs - (this._rt || 0) > 2500) { this._rk = t.id; this._rt = nowMs; this._rise = this.here.riseOf(t); }
      this.tagHint.textContent = (it ? ' · sotto l’orizzonte' : ' · below the horizon') + (this._rise ? (it ? `, sorge alle ${this._rise}` : `, rises at ${this._rise}`) : '');
      this.tag.style.transform = `translate(${W / 2}px, ${H * 0.2}px) translate(-50%, -50%)`; return;
    }
    if (on) {
      const px = (nx * 0.5 + 0.5) * W, py = (0.5 - ny * 0.5) * H;
      this.ring.style.opacity = con ? 0 : 1; this.arrow.style.opacity = 0;
      this.ring.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`;
      this.tagHint.textContent = hit ? (it ? ' · eccolo!' : ' · there it is!') : '';
      const ty = clamp(py - (con ? 0 : 46), 70, H * 0.66);
      this.tag.style.transform = `translate(${clamp(px, 90, W - 90)}px, ${ty}px) translate(-50%, -50%)`;
    } else {
      // fuori campo: una freccia sul bordo che indica da che parte girarsi
      let dx = x, dy = -y; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; if (m < 1e-6) { dx = 1; dy = 0; }
      const cx = W / 2, cy = H * 0.4, rx = W / 2 - 34, ry = H * 0.3 - 10;
      const k = Math.min(Math.abs(dx) > 1e-6 ? rx / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-6 ? ry / Math.abs(dy) : Infinity);
      const px = cx + dx * k, py = cy + dy * k;
      this.ring.style.opacity = 0; this.arrow.style.opacity = 1;
      this.arrow.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%) rotate(${Math.atan2(dx, -dy)}rad)`;
      const daz = wrapPi(aa.az - v.az) / DEG, dal = (aa.alt - v.alt) / DEG;
      let h = it ? ` · ${Math.round(Math.abs(daz))}° a ${daz > 0 ? 'destra' : 'sinistra'}` : ` · ${Math.round(Math.abs(daz))}° ${daz > 0 ? 'right' : 'left'}`;
      if (Math.abs(dal) >= 4) h += it ? `, ${Math.round(Math.abs(dal))}° in ${dal > 0 ? 'alto' : 'basso'}` : `, ${Math.round(Math.abs(dal))}° ${dal > 0 ? 'up' : 'down'}`;
      this.tagHint.textContent = h;
      this.tag.style.transform = `translate(${clamp(cx + dx * k * 0.55, 100, W - 100)}px, ${clamp(cy + dy * k * 0.55 + (dy >= 0 ? 46 : -46), 60, H * 0.66)}px) translate(-50%, -50%)`;
    }
  }
}

// ------------------------------------------------------------------------------------- la bussola del telefono
class Compass {
  constructor(app, here) {
    this.app = app; this.here = here; this.on = false; this.hasAbs = false; this.azR = null; this.altR = 0; this.azS = 0; this.altS = 0; this.offAz = 0; this.offAlt = 0; this.iosOff = null;
    this._abs = (e) => this._ev(e, true); this._rel = (e) => this._ev(e, false);
    app.on('frame', (v, dt) => this._frame(dt));
  }
  get supported() { return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window; }
  async start() {
    const T = (it, en) => this.app.panels.toast(S(it, en));
    if (this.on) return true;
    if (!this.supported) { T('Questo dispositivo non ha sensori di orientamento: guarda in giro trascinando il dito.', 'This device has no orientation sensors: look around by dragging.'); return false; }
    const D = window.DeviceOrientationEvent;
    if (typeof D.requestPermission === 'function') {          // iPhone: il permesso si chiede con un tocco
      try { if ((await D.requestPermission()) !== 'granted') { T('Senza il permesso per i sensori la bussola non funziona.', 'The compass needs permission to use the motion sensors.'); return false; } }
      catch (e) { T('Non riesco ad attivare i sensori di movimento.', 'I could not turn on the motion sensors.'); return false; }
    }
    this.on = true; this.hasAbs = false; this.azR = null; this.first = true; this.offAz = 0; this.offAlt = 0; this.iosOff = null;
    window.addEventListener('deviceorientationabsolute', this._abs, true);
    window.addEventListener('deviceorientation', this._rel, true);
    awake.hold('compass');
    clearTimeout(this._to);
    this._to = setTimeout(() => { if (this.on && this.azR === null) { this.stop(); T('Nessun sensore ha risposto: guarda in giro trascinando il dito.', 'No sensor answered: look around by dragging.'); } }, 2500);
    return true;
  }
  stop() {
    window.removeEventListener('deviceorientationabsolute', this._abs, true); window.removeEventListener('deviceorientation', this._rel, true);
    clearTimeout(this._to); if (this.on) awake.release('compass');
    this.on = false; this.azR = null;
    if (this.here.sky.active) this.here.sky.refreshBar();
  }
  async toggle() { if (this.on) { this.stop(); return false; } const ok = await this.start(); if (this.here.sky.active) this.here.sky.refreshBar(); return ok; }
  // il telefono è una finestra: il cielo si vede nella direzione in cui punta il suo dorso
  _ev(e, abs) {
    if (!this.on) return;
    if (abs) this.hasAbs = true; else if (this.hasAbs) return;
    if (e.alpha == null || e.beta == null || e.gamma == null) return;
    let a = e.alpha;
    if (!abs && typeof e.webkitCompassHeading === 'number') {          // iPhone: l'angolo è relativo; la bussola dà il Nord
      const o = wrapPi(((360 - e.webkitCompassHeading) - e.alpha) * DEG);
      this.iosOff = this.iosOff === null ? o : this.iosOff + wrapPi(o - this.iosOff) * 0.05;
      a = e.alpha + this.iosOff / DEG;
    }
    const al = a * DEG, be = e.beta * DEG, ga = e.gamma * DEG;
    const vx = -Math.cos(al) * Math.sin(ga) - Math.sin(al) * Math.sin(be) * Math.cos(ga);
    const vy = -Math.sin(al) * Math.sin(ga) + Math.cos(al) * Math.sin(be) * Math.cos(ga);
    const vz = -Math.cos(be) * Math.cos(ga);
    this.azR = Math.atan2(vx, vy); this.altR = Math.asin(clamp(vz, -1, 1));
  }
  _frame(dt) {
    if (!this.on || this.azR === null) return;
    const sky = this.here.sky, nav = this.app.nav; if (!sky.onEarth) return;
    if (this.first) { this.azS = this.azR; this.altS = this.altR; this.first = false; }
    const k = 1 - Math.exp(-dt / 0.09);
    this.azS += wrapPi(this.azR - this.azS) * k; this.altS += (this.altR - this.altS) * k;
    if (nav.userActive) { this.offAz = wrapPi(-nav.yaw - this.azS); this.offAlt = nav.pitch - this.altS; return; }    // il dito sposta il punto di vista
    nav.yaw = -(this.azS + this.offAz); nav.pitch = clamp(this.altS + this.offAlt, -1.5, 1.5); nav.yawV = nav.pitchV = 0;
  }
}

// ------------------------------------------------------------------------------------- Cielo da qui
export class Here {
  constructor(app) {
    this.app = app; this.sky = app.sky; this.finder = new Finder(app, this); this.compass = new Compass(app, this);
    this.sky.decorate = () => this._controls();
    this.sky.hooks.exit.push((o, quiet) => { this.compass.stop(); this.finder.clear(); this._restoreTime(quiet); });
  }

  // ----------------------------------------------------------------------------------- astronomia di appoggio
  _rot(jd) { const e = this.app.world.get('earth'); return A.bodyRotation(e.spec.rot.iau, jd).R; }
  altOfDir(D, jd, p) { return Math.asin(clamp(vdot(D, localFrame(this._rot(jd), p.lat, p.lon).n), -1, 1)); }
  sunAlt(jd, p) {
    const t = Astronomy.MakeTime(new Date(msFromJd(jd))), ob = new Astronomy.Observer(p.lat, p.lon, 0);
    const eq = Astronomy.Equator('Sun', t, ob, true, true);
    return Astronomy.Horizon(t, ob, eq.ra, eq.dec, 'normal').altitude * DEG;
  }
  // quando guardare una direzione fissa (costellazione, stella) da un luogo: adesso, stasera o in un'altra sera dell'anno
  bestTime(D, p, from) {
    const hNow = this.altOfDir(D, from, p);
    if (this.sunAlt(from, p) < -6 * DEG && hNow >= 25 * DEG) return { jd: from, kind: 'now', alt: hNow };
    const w0 = wall(from, p.tz);
    let best = null;
    for (let day = 0; day <= 366; day++) {
      const jd = wallToJd(w0.year, w0.month, w0.day + day, 22, 0, p.tz);        // le 22 sull'orologio del luogo
      if (jd < from - 2 / 24) continue;
      const h = this.altOfDir(D, jd, p);
      if (!best || h > best.alt) best = { jd, alt: h };
      if (h >= 35 * DEG && this.sunAlt(jd, p) < -6 * DEG) return { jd, alt: h, kind: day === 0 ? 'tonight' : 'later' };
    }
    return best && best.alt >= 12 * DEG ? { ...best, kind: 'low' } : null;
  }
  // il luogo più vicino a quello dato da cui una direzione sale almeno a 45°
  otherPlace(D, p) {
    const dec = Math.asin(clamp(D[2], -1, 1)) / DEG; let best = null;
    for (const c of CITIES) { if (90 - Math.abs(c[2] - dec) < 45) continue; const dist = hav(p.lat, p.lon, c[2], c[3]); if (!best || dist < best.dist) best = { c, dist }; }
    return best ? cityPlace(best.c) : null;
  }
  // a che ora sorge un bersaglio (testo breve), per i corpi che si muovono con la libreria astronomica
  riseOf(t) {
    const app = this.app, sky = this.sky, p = sky.place, from = app.jd;
    const BODY = { sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune' };
    try {
      if (BODY[t.id]) {
        const r = Astronomy.SearchRiseSet(BODY[t.id], new Astronomy.Observer(p.lat, p.lon, 0), +1, new Date(msFromJd(from)), 1.2);
        return r ? clock(r.ut + J2000, p.tz) : null;
      }
      const D = sky.dirOf(t.id); if (!D) return null;
      let prev = this.altOfDir(D, from, p);
      for (let i = 1; i <= 288; i++) { const jd = from + i / 288, h = this.altOfDir(D, jd, p); if (prev < 0 && h >= 0) return clock(jd, p.tz); prev = h; }
    } catch (e) { /* niente */ }
    return null;
  }

  // ----------------------------------------------------------------------------------- entrare nel cielo
  // il cielo di un'altra data non deve lasciare l'orologio dell'app là: all'uscita si rimette com'era (adesso, se andava in tempo reale)
  _rememberTime() { if (this.prev) return; const a = this.app; if (a.supernova) a.supernova.lascia(); this.prev = { live: a.playing && a.speed === 1 && Math.abs(a.jd - jdNow()) < 300 / 86400, jd: a.jd, speed: a.speed, playing: a.playing }; }
  _restoreTime(quiet) {
    const p = this.prev; this.prev = null; if (!p) return;
    const a = this.app, target = p.live ? jdNow() : p.jd, changed = Math.abs(a.jd - target) > 120 / 86400;
    if (p.live) { a.jd = target; a.speed = 1; a.playing = true; } else { a.jd = p.jd; a.speed = p.speed; a.playing = p.playing; }
    if (a.ui) a.ui.updateTime(true);
    if (changed && !quiet) a.panels.toast(S('Orologio rimesso com’era.', 'Clock put back as it was.'));
  }
  _setTime(jd) {
    const app = this.app; if (jd === undefined || jd === 'now') jd = jdNow();
    app.jd = jd; app.speed = 1; app.playing = true; if (app.ui) app.ui.updateTime(true);
  }
  // porta la camera sulla Terra, al luogo e alla data indicati. opts: {place, jd, az, alt (rad), note, keepTime}
  go(o = {}) {
    const app = this.app, earth = app.world.get('earth'); if (!earth) return false;
    if (app.tours && app.tours.active) app.tours.stop(true);
    if (!this.sky.active) this._rememberTime();
    if (o.jd !== undefined) this._setTime(o.jd); else if (!o.keepTime) this._setTime('now');
    if (this.sky.onEarth) {
      if (o.place) this.sky.setPlace(o.place, o.temp); else this.sky.backHome();
      this.sky.setNote(o.note || null);
      if (o.az !== undefined) this.sky.lookAt(o.az, o.alt ?? this.sky.view.alt);
    } else this.sky.enter(earth, { place: o.place, temp: o.temp, az: o.az, alt: o.alt, note: o.note });
    return true;
  }
  // «Orione»: ti porta a vederla dal tuo luogo, nel momento giusto, e la illumina
  showConstellation(abbr) {
    const app = this.app, c = app.constellations.centers.find((x) => x.abbr === abbr); if (!c) return false;
    const L = getLang(), it = L === 'it', name = it ? c.it : c.en, now = jdNow();
    let place = this.sky.home, t = this.bestTime(c.dir, place, now), moved = null;
    if (!t) { moved = this.otherPlace(c.dir, place); if (moved) { place = moved; t = this.bestTime(c.dir, place, now); } }
    if (!t) t = { jd: now, kind: 'now', alt: this.altOfDir(c.dir, now, place) };
    const pn = tx(place.name, L), deg = Math.round(t.alt / DEG);
    let note;
    if (moved) note = it ? `${name}: da qui non si vede. Ti porto a ${pn}, ${dayFmt(t.jd, place.tz)} alle ${clock(t.jd, place.tz)}.` : `${name}: you can’t see it from here. Taking you to ${pn}, ${dayFmt(t.jd, place.tz)} at ${clock(t.jd, place.tz)}.`;
    else if (t.kind === 'now') note = it ? `${name} è già nel cielo: eccola, evidenziata.` : `${name} is already up: there it is, highlighted.`;
    else if (t.kind === 'tonight') note = it ? `${name}: stasera alle ${clock(t.jd, place.tz)} è ben visibile da qui.` : `${name}: tonight at ${clock(t.jd, place.tz)} it is easy to see from here.`;
    else if (t.kind === 'later') note = it ? `${name}: ora non è ben visibile. Ti porto al ${dayFmt(t.jd, place.tz)}, alle ${clock(t.jd, place.tz)}, quando è alta nel cielo (${deg}°).` : `${name}: it isn’t well placed now. Taking you to ${dayFmt(t.jd, place.tz)}, ${clock(t.jd, place.tz)}, when it is high (${deg}°).`;
    else note = it ? `${name}: da qui resta vicina all’orizzonte (al massimo ${deg}°, il ${dayFmt(t.jd, place.tz)}).` : `${name}: from here it stays close to the horizon (at most ${deg}°, on ${dayFmt(t.jd, place.tz)}).`;
    // raggio angolare della costellazione, per farla entrare nell'inquadratura
    let rad = 0.2; const data = app.constellations.data[abbr];
    if (data) { rad = 0; for (const poly of data.lines) for (const q of poly) rad = Math.max(rad, Math.acos(clamp(vdot(A.raDecToVec(q[0], q[1]), c.dir), -1, 1))); }
    app.panels.fade(() => {
      this.go({ place: moved || undefined, temp: !!moved, jd: t.kind === 'now' ? now : t.jd, note });
      this.sky.lookAtDir(c.dir, { jd: this.app.jd, fitRadius: rad });
      this.finder.set({ id: 'con:' + abbr, name: { it: c.it, en: c.en } });
    });
    return true;
  }

  // ----------------------------------------------------------------------------------- comandi della barra
  _controls() {
    const it = getLang() === 'it', app = this.app;
    const btn = (icon, label, on, cls = '') => el('button', { class: 'sk ' + cls, onclick: on, 'aria-label': label }, el('span', { class: 'ski', html: ICONS[icon] }), el('span', { class: 'skl' }, label));
    return [
      btn('target', it ? 'Trova' : 'Find', () => this.openFinder(), this.finder.target ? 'on' : ''),
      btn('pin', it ? 'Luogo e ora' : 'Place & time', () => this.open()),
      btn('compass', it ? 'Bussola' : 'Compass', () => this.compass.toggle(), this.compass.on ? 'on' : ''),
      btn('camera', it ? 'Foto' : 'Photo', () => { if (app.studio) app.studio.start(); }),
    ];
  }

  // ----------------------------------------------------------------------------------- il pannello Luogo e ora
  open() {
    const app = this.app, it = getLang() === 'it', sky = this.sky;
    const draft = { place: { ...sky.place }, temp: sky.place !== sky.home, time: 'now', jd: null, compass: this.compass.on };
    app.panels.open({
      id: 'here', title: S('Cielo da qui', 'Sky from here'), sub: S('Il cielo sopra di te, adesso o un’altra sera', 'The sky above you, now or another evening'), icon: 'pin', hue: 160,
      build: (box, p) => {
        const card = (title, ...kids) => el('section', { class: 'here-card' }, el('h4', {}, title), ...kids);
        box.append(el('p', { class: 'kp-note' }, it ? 'Guarda il cielo come lo vedresti da un luogo, a un’ora a scelta. Con la bussola lo tieni in mano come una finestra.' : 'See the sky as you would from a place, at a time you choose. With the compass you hold it like a window.'));
        // luogo
        const nameEl = el('b'), coordEl = el('span'), updPlace = () => { const q = draft.place; nameEl.textContent = tx(q.name); coordEl.textContent = `${Math.abs(q.lat).toFixed(2)}° ${q.lat >= 0 ? 'N' : 'S'} · ${Math.abs(q.lon).toFixed(2)}° ${q.lon >= 0 ? 'E' : (it ? 'O' : 'W')}`; updTime(); };
        const setPlace = (q) => { draft.place = q; draft.temp = false; updPlace(); };
        const gps = pill(S('Usa la mia posizione', 'Use my location'), 'pin', () => {
          if (!navigator.geolocation) { app.panels.toast(S('Questo dispositivo non dà la posizione.', 'This device cannot give a location.')); return; }
          app.panels.toast(S('Cerco la tua posizione…', 'Finding your location…'), 6000);
          navigator.geolocation.getCurrentPosition((r) => {
            const la = r.coords.latitude, lo = r.coords.longitude; let near = null;
            for (const c of CITIES) { const d = hav(la, lo, c[2], c[3]); if (!near || d < near.d) near = { c, d }; }
            const nm = near && near.d < 60 ? { it: `Vicino a ${near.c[0]}`, en: `Near ${near.c[1]}` } : { it: 'La tua posizione', en: 'Your location' };
            setPlace({ lat: la, lon: lo, name: nm, tz: deviceTz() }); app.panels.toast(S('Fatto: il cielo sarà quello sopra di te.', 'Done: the sky will be the one above you.'));
          }, () => app.panels.toast(S('Non riesco a leggere la posizione (permesso negato o GPS spento).', 'I cannot read the location (permission denied or GPS off).')), { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
        }, 'primary');
        const sel = el('select', { class: 'kp-input', 'aria-label': it ? 'Scegli una città' : 'Pick a city' }, el('option', { value: '' }, it ? 'Oppure scegli una città…' : 'Or pick a city…'), ...CITIES.map((c, i) => el('option', { value: String(i) }, it ? c[0] : c[1])));
        sel.onchange = () => { if (sel.value !== '') setPlace(cityPlace(CITIES[+sel.value])); };
        const la = el('input', { class: 'kp-input', type: 'number', step: 'any', placeholder: it ? 'Latitudine (es. 40.79)' : 'Latitude (e.g. 40.79)', inputmode: 'decimal' });
        const lo = el('input', { class: 'kp-input', type: 'number', step: 'any', placeholder: it ? 'Longitudine (es. 8.45)' : 'Longitude (e.g. 8.45)', inputmode: 'decimal' });
        const okc = pill(S('Usa queste', 'Use these'), 'check', () => {
          const a = parseFloat(la.value), b = parseFloat(lo.value);
          if (!isFinite(a) || !isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180) { app.panels.toast(S('Latitudine da −90 a 90, longitudine da −180 a 180.', 'Latitude −90 to 90, longitude −180 to 180.')); return; }
          setPlace({ lat: a, lon: b, name: { it: 'Coordinate scelte', en: 'Chosen coordinates' }, tz: deviceTz() });
        });
        box.append(card(it ? 'Dove' : 'Where', el('div', { class: 'here-place' }, nameEl, coordEl), el('div', { class: 'kp-row' }, gps), sel,
          el('details', { class: 'here-coords' }, el('summary', {}, it ? 'Scrivi le coordinate' : 'Type coordinates'), el('div', { class: 'here-grid' }, la, lo), el('div', { class: 'kp-row' }, okc)),
          el('p', { class: 'kp-note' }, it ? 'La posizione resta sul tuo telefono: non viene mandata a nessuno.' : 'Your location stays on your phone: it is never sent anywhere.')));
        // quando
        const when = el('input', { class: 'kp-input', type: 'datetime-local', 'aria-label': it ? 'Data e ora' : 'Date and time' });
        const chips = el('div', { class: 'here-chips' });
        const setChip = () => { [...chips.children].forEach((b) => b.classList.toggle('on', b.dataset.k === draft.time)); };
        const jdOf = () => draft.time === 'tonight' ? tonightJd(draft.place) : draft.time === 'custom' ? draft.jd : jdNow();
        const updTime = () => { if (draft.time !== 'custom') when.value = inputValue(jdOf(), draft.place.tz); setChip(); };
        for (const [k, a, b] of [['now', 'Adesso', 'Now'], ['tonight', 'Stasera alle 22', 'Tonight at 10 pm']]) chips.append(el('button', { class: 'pill', 'data-k': k, onclick: () => { draft.time = k; updTime(); } }, it ? a : b));
        when.onchange = () => {
          const m = /^(-?\d{1,6})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(when.value); if (!m) return;
          draft.time = 'custom'; draft.jd = wallToJd(+m[1], +m[2], +m[3], +m[4], +m[5], draft.place.tz); setChip();
        };
        box.append(card(it ? 'Quando' : 'When', chips, when, el('p', { class: 'kp-note' }, it ? 'Prova la data in cui sei nato, o il giorno di un’eclissi: l’ora è quella del luogo.' : 'Try the day you were born, or the day of an eclipse: the time is the place’s local time.')));
        // bussola
        const sw = el('span', { class: 'sw' + (draft.compass ? ' on' : '') });
        const tg = el('button', { class: 'tg', role: 'switch', 'aria-checked': String(draft.compass) }, el('span', {}, it ? 'Muovi il telefono per guardarti intorno' : 'Move the phone to look around'), sw);
        tg.onclick = () => { draft.compass = !draft.compass; tg.setAttribute('aria-checked', String(draft.compass)); sw.classList.toggle('on', draft.compass); };
        box.append(card(it ? 'Bussola' : 'Compass', tg, el('p', { class: 'kp-note' }, it ? 'Punta il retro del telefono verso il cielo: la vista segue la bussola e l’inclinazione. Se la direzione sembra storta, muovi il telefono a forma di otto per calibrarla. Su iPhone chiede il permesso.' : 'Point the back of the phone at the sky: the view follows the compass and tilt. If the direction looks off, wave the phone in a figure of eight to calibrate. On iPhone it asks permission.')));
        // vai
        const go = el('button', { class: 'btn primary big', onclick: () => {
          const place = draft.place, jd = jdOf(); const wantCompass = draft.compass;
          if (wantCompass && !this.compass.on) this.compass.start();       // nel gesto del tocco, per il permesso su iPhone
          if (!wantCompass && this.compass.on) this.compass.stop();
          const temp = draft.temp; p.close(); app.panels.fade(() => this.go({ place, temp, jd }));
        } }, ICONS.eye ? el('span', { class: 'bi', html: ICONS.eye }) : '', it ? 'Guarda il cielo' : 'See the sky');
        box.append(go);
        updPlace();
      },
    });
  }

  // ----------------------------------------------------------------------------------- Trova
  _targets() {
    const app = this.app, sky = this.sky, st = app.stars;
    const bodies = [['moon', 'Luna', 'Moon'], ['venus', 'Venere', 'Venus'], ['mars', 'Marte', 'Mars'], ['jupiter', 'Giove', 'Jupiter'], ['saturn', 'Saturno', 'Saturn'], ['mercury', 'Mercurio', 'Mercury'], ['uranus', 'Urano', 'Uranus'], ['neptune', 'Nettuno', 'Neptune']];
    const stars = [['Polaris', 'Stella Polare', 'Polaris (North Star)'], ['Sirius', 'Sirio', 'Sirius'], ['Vega', 'Vega', 'Vega'], ['Betelgeuse', 'Betelgeuse', 'Betelgeuse'], ['Rigel', 'Rigel', 'Rigel'], ['Arcturus', 'Arturo', 'Arcturus'],
      ['Capella', 'Capella', 'Capella'], ['Altair', 'Altair', 'Altair'], ['Deneb', 'Deneb', 'Deneb'], ['Antares', 'Antares', 'Antares'], ['Aldebaran', 'Aldebaran', 'Aldebaran'], ['Procyon', 'Procione', 'Procyon'], ['Spica', 'Spica', 'Spica'], ['Regulus', 'Regolo', 'Regulus'], ['Canopus', 'Canopo', 'Canopus']];
    const cons = ['Ori', 'UMa', 'UMi', 'Cas', 'Sco', 'Leo', 'Cyg', 'Gem', 'Tau', 'Peg', 'Lyr', 'Aql', 'Sgr', 'Cru', 'Boo', 'Per', 'Aur', 'CMa', 'Vir', 'And', 'Cep', 'Cnc'];
    const out = { bodies: [], stars: [], cons: [] };
    for (const [id, a, b] of bodies) if (app.world.get(id)) out.bodies.push({ id, name: { it: a, en: b } });
    for (const [pr, a, b] of stars) { const r = st && st.named && st.named.find((x) => x.proper === pr); if (r) out.stars.push({ id: 's:' + r.i, name: { it: a, en: b } }); }
    for (const ab of cons) { const c = app.constellations.centers.find((x) => x.abbr === ab); if (c) out.cons.push({ id: 'con:' + ab, name: { it: c.it, en: c.en } }); }
    return out;
  }
  openFinder() {
    const app = this.app, sky = this.sky, it = getLang() === 'it'; if (!sky.onEarth) return;
    const f = sky.frame, groups = this._targets();
    app.panels.open({
      id: 'find', title: S('Trova nel cielo', 'Find in the sky'), sub: S('Scegli cosa cercare: ti guido con un anello e una freccia', 'Pick what to look for: an arrow and a ring will guide you'), icon: 'target', hue: 190,
      build: (box, p) => {
        const sect = (title, items) => {
          const rows = items.map((t) => { const d = sky.dirOf(t.id); const aa = d && f ? altAz(f, d) : null; return { t, aa }; });
          rows.sort((a, b) => (b.aa ? b.aa.alt : -9) - (a.aa ? a.aa.alt : -9));
          const grid = el('div', { class: 'find-grid' });
          for (const { t, aa } of rows) {
            const up = aa && aa.alt > 0, deg = aa ? Math.round(aa.alt / DEG) : 0;
            const st = !aa ? '' : up ? (it ? `${deg}° · ${windName(aa.az)}` : `${deg}° · ${windName(aa.az)}`) : (it ? 'sotto l’orizzonte' : 'below the horizon');
            grid.append(el('button', { class: 'find-chip' + (up ? '' : ' dim'), onclick: () => { p.close(); this.finder.set(t); app.panels.toast(it ? `Cerco: ${tx(t.name)}` : `Looking for: ${tx(t.name)}`); } }, el('b', {}, tx(t.name)), el('span', {}, st)));
          }
          box.append(el('h4', { class: 'find-h' }, title), grid);
        };
        sect(it ? 'Luna e pianeti' : 'Moon and planets', groups.bodies);
        sect(it ? 'Stelle' : 'Stars', groups.stars);
        sect(it ? 'Costellazioni' : 'Constellations', groups.cons);
        box.append(el('p', { class: 'kp-note' }, it ? 'Per qualsiasi altra cosa usa la lente in alto: cercando una costellazione ti porto a vederla.' : 'For anything else use the magnifier at the top: searching a constellation takes you to see it.'));
        if (this.finder.target) box.append(pill(S('Smetti di cercare', 'Stop looking'), 'close', () => { this.finder.clear(); sky.refreshBar(); p.close(); }));
      },
    });
  }
}
