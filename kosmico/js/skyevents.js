// Gli eventi del cielo: fasi lunari, eclissi, stagioni, opposizioni e massime elongazioni dei pianeti, congiunzioni e sciami meteorici.
// Tutto è calcolato sul dispositivo con la libreria astronomica (nessun elenco da scaricare, nessuna rete): per questo vale per qualsiasi anno.
// Questo file non tocca la pagina, così si può provare anche fuori dal browser.
import { Astronomy as AE } from './astro.js';
import { J2000, DEG, msFromJd, clamp } from './util.js';

const AU_KM = 149597870.7;
export const timeOf = (jd) => AE.MakeTime(new Date(msFromJd(jd)));
export const jdOf = (t) => t.ut + J2000;
const PLANETS5 = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const OUTER = ['Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
export const bodyId = (name) => name.toLowerCase();

// ------------------------------------------------------------------------------------- sciami meteorici
// lam = longitudine solare del massimo (J2000, calendario IMO); ra/dec = radiante (gradi); v = velocità (km/s); zhr = meteore l'ora con cielo perfetto
export const SHOWERS = [
  { id: 'QUA', lam: 283.16, near: [1, 4], ra: 230, dec: 49, zhr: 110, v: 41, con: 'Boo' },
  { id: 'LYR', lam: 32.32, near: [4, 22], ra: 271, dec: 34, zhr: 18, v: 49, con: 'Lyr' },
  { id: 'ETA', lam: 45.5, near: [5, 6], ra: 338, dec: -1, zhr: 50, v: 66, con: 'Aqr' },
  { id: 'PER', lam: 140.0, near: [8, 12], ra: 48, dec: 58, zhr: 100, v: 59, con: 'Per' },
  { id: 'DRA', lam: 195.4, near: [10, 8], ra: 262, dec: 54, zhr: 10, v: 20, con: 'Dra' },
  { id: 'ORI', lam: 208.0, near: [10, 21], ra: 95, dec: 16, zhr: 20, v: 66, con: 'Ori' },
  { id: 'STA', lam: 223.0, near: [11, 5], ra: 52, dec: 13, zhr: 5, v: 27, con: 'Tau' },
  { id: 'NTA', lam: 230.0, near: [11, 12], ra: 58, dec: 22, zhr: 5, v: 29, con: 'Tau' },
  { id: 'LEO', lam: 235.27, near: [11, 17], ra: 152, dec: 22, zhr: 15, v: 71, con: 'Leo' },
  { id: 'GEM', lam: 262.2, near: [12, 14], ra: 112, dec: 33, zhr: 150, v: 35, con: 'Gem' },
  { id: 'URS', lam: 270.7, near: [12, 22], ra: 217, dec: 76, zhr: 10, v: 33, con: 'UMi' },
];
export const showerOf = (id) => SHOWERS.find((s) => s.id === id);

// ------------------------------------------------------------------------------------- l'elenco
function phases(from, to, out) {
  let q = AE.SearchMoonQuarter(timeOf(from));
  for (let i = 0; i < 800; i++) {
    const jd = jdOf(q.time); if (jd > to) break;
    const ev = { id: `ph${q.quarter}:${Math.round(jd * 24)}`, type: 'phase', cat: 'moon', jd, q: q.quarter };
    if (q.quarter === 0 || q.quarter === 2) ev.dist = AE.GeoVector('Moon', q.time, false).Length() * AU_KM;
    if (jd >= from) out.push(ev);
    q = AE.NextMoonQuarter(q);
  }
}
function eclipses(from, to, out) {
  let e = AE.SearchLunarEclipse(timeOf(from));
  for (let i = 0; i < 80; i++) {
    const jd = jdOf(e.peak); if (jd > to) break;
    out.push({ id: `lun:${Math.round(jd * 24)}`, type: 'lunar', cat: 'eclipse', jd, kind: e.kind, obsc: e.obscuration, sdPen: e.sd_penum, sdPart: e.sd_partial, sdTot: e.sd_total });
    e = AE.NextLunarEclipse(e.peak);
  }
  let g = AE.SearchGlobalSolarEclipse(timeOf(from));
  for (let i = 0; i < 80; i++) {
    const jd = jdOf(g.peak); if (jd > to) break;
    out.push({ id: `sol:${Math.round(jd * 24)}`, type: 'solar', cat: 'eclipse', jd, kind: g.kind, obsc: g.obscuration, lat: g.latitude, lon: g.longitude, dist: g.distance });
    g = AE.NextGlobalSolarEclipse(g.peak);
  }
}
function seasons(from, to, out) {
  const y0 = new Date(msFromJd(from)).getUTCFullYear(), y1 = new Date(msFromJd(to)).getUTCFullYear();
  for (let y = y0; y <= y1; y++) {
    const s = AE.Seasons(y);
    [s.mar_equinox, s.jun_solstice, s.sep_equinox, s.dec_solstice].forEach((t, k) => { const jd = jdOf(t); if (jd >= from && jd <= to) out.push({ id: `sea${k}:${y}`, type: 'season', cat: 'season', jd, k }); });
  }
  let a = AE.SearchPlanetApsis('Earth', timeOf(from));
  for (let i = 0; i < 40; i++) {
    const jd = jdOf(a.time); if (jd > to) break;
    out.push({ id: `aps${a.kind}:${Math.round(jd * 24)}`, type: 'apsis', cat: 'season', jd, peri: a.kind === 0, km: a.dist_km });
    a = AE.NextPlanetApsis('Earth', a);
  }
}
// congiunzioni: stessa longitudine eclittica vista dalla Terra. Si campiona ogni giorno e si raffina con la bisezione dove la differenza cambia segno
function conjunctions(from, to, out) {
  const names = ['Moon', ...PLANETS5], n = Math.ceil(to - from) + 2, L = {};
  const eclLon = (b, t) => AE.Ecliptic(AE.GeoVector(b, t, false)).elon;
  for (const b of names) { const a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = eclLon(b, timeOf(from + i)); L[b] = a; }
  const wrap = (x) => (((x % 360) + 540) % 360) - 180;
  for (let ia = 0; ia < names.length; ia++) for (let ib = ia + 1; ib < names.length; ib++) {
    const a = names[ia], b = names[ib], moon = a === 'Moon', lim = moon ? 30 : 10;
    for (let i = 0; i < n - 1; i++) {
      const d0 = wrap(L[a][i] - L[b][i]), d1 = wrap(L[a][i + 1] - L[b][i + 1]);
      if (Math.abs(d0) > lim || Math.abs(d1) > lim) continue;
      if (moon ? !(d0 < 0 && d1 >= 0) : !((d0 < 0 && d1 >= 0) || (d0 > 0 && d1 <= 0))) continue;
      let lo = from + i, hi = from + i + 1;
      const s0 = d0 < 0 ? -1 : 1, f = (jd) => { const t = timeOf(jd); return wrap(eclLon(a, t) - eclLon(b, t)); };
      for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (f(mid) * s0 > 0) lo = mid; else hi = mid; }
      const jd = (lo + hi) / 2, t = timeOf(jd);
      if (jd < from || jd > to) continue;
      const va = AE.GeoVector(a, t, true), vb = AE.GeoVector(b, t, true);
      const sep = Math.acos(clamp((va.x * vb.x + va.y * vb.y + va.z * vb.z) / (va.Length() * vb.Length()), -1, 1)) / DEG;
      if (sep > (moon ? 5 : 3.5)) continue;
      const ea = AE.AngleFromSun(a, t), eb = AE.AngleFromSun(b, t);
      if (Math.min(ea, eb) < 12) continue;            // troppo vicini al Sole: li copre la luce
      const brighter = moon ? b : (ea > eb ? a : b);
      const vis = AE.PairLongitude(brighter, 'Sun', t) < 180 ? 'evening' : 'morning';
      out.push({ id: `con:${a}${b}:${Math.round(jd * 24)}`, type: 'conj', cat: 'planet', jd, a, b, sep, vis });
    }
  }
}
function planets(from, to, out) {
  // opposizioni: la Terra passa tra il Sole e il pianeta
  for (const b of OUTER) {
    let t = timeOf(from);
    for (let i = 0; i < 12; i++) {
      const o = AE.SearchRelativeLongitude(b, 0, t), jd = jdOf(o); if (jd > to) break;
      if (jd >= from) out.push({ id: `opp:${b}:${Math.round(jd * 24)}`, type: 'opposition', cat: 'planet', jd, body: b, dist: AE.GeoVector(b, o, true).Length(), mag: AE.Illumination(b, o).mag });
      t = o.AddDays(30);
    }
  }
  // massime elongazioni di Mercurio e Venere
  for (const b of ['Mercury', 'Venus']) {
    let t = timeOf(from);
    for (let i = 0; i < 60; i++) {
      const e = AE.SearchMaxElongation(b, t), jd = jdOf(e.time); if (jd > to) break;
      if (jd >= from) out.push({ id: `elo:${b}:${Math.round(jd * 24)}`, type: 'elong', cat: 'planet', jd, body: b, vis: e.visibility, deg: e.elongation });
      t = e.time.AddDays(20);
    }
  }
  // Venere al massimo splendore
  let t = timeOf(from);
  for (let i = 0; i < 8; i++) {
    const p = AE.SearchPeakMagnitude('Venus', t), jd = jdOf(p.time); if (jd > to) break;
    if (jd >= from) out.push({ id: `pkm:${Math.round(jd * 24)}`, type: 'peakmag', cat: 'planet', jd, body: 'Venus', mag: p.mag, vis: AE.PairLongitude('Venus', 'Sun', p.time) < 180 ? 'evening' : 'morning' });
    t = p.time.AddDays(100);
  }
  conjunctions(from, to, out);
}
function showers(from, to, out) {
  const y0 = new Date(msFromJd(from)).getUTCFullYear(), y1 = new Date(msFromJd(to)).getUTCFullYear();
  for (const s of SHOWERS) for (let y = y0; y <= y1; y++) {
    const lam = s.lam + 0.013969 * (y - 2000);        // dal J2000 alla data: precessione degli equinozi
    const t = AE.SearchSunLongitude(lam, AE.MakeTime(new Date(Date.UTC(y, s.near[0] - 1, s.near[1] - 12, 0))), 28);
    if (!t) continue;
    const jd = jdOf(t); if (jd < from || jd > to) continue;
    out.push({ id: `shw:${s.id}:${y}`, type: 'shower', cat: 'meteor', jd, sh: s.id, moon: AE.Illumination('Moon', t).phase_fraction });
  }
}

export const CATS = ['moon', 'eclipse', 'planet', 'season', 'meteor'];
const MAKERS = { moon: phases, eclipse: eclipses, season: seasons, planet: planets, meteor: showers };
// gli eventi tra from e to (giorni giuliani), in ordine di tempo. `tick` (facoltativo) lascia respirare l'interfaccia fra una famiglia e l'altra
export async function computeEvents(from, to, cats = CATS, tick = null) {
  const out = [];
  for (const c of cats) {
    try { MAKERS[c](from, to, out); } catch (e) { console.warn('skyevents', c, e); }
    if (tick) await tick();
  }
  out.sort((a, b) => a.jd - b.jd);
  return out;
}

// ------------------------------------------------------------------------------------- il cielo di un luogo
export const observer = (p) => new AE.Observer(p.lat, p.lon, 0);
// versore equatoriale J2000 di un corpo visto dal centro della Terra
export function geoDir(name, jd) { const v = AE.GeoVector(name, timeOf(jd), true), m = v.Length(); return [v.x / m, v.y / m, v.z / m]; }
// direzione J2000 vista dal luogo, con la parallasse (conta per la Luna: da un luogo all'altro può spostarsi di quasi 1°)
export function topoDir(name, jd, p) { const e = AE.Equator(name, timeOf(jd), observer(p), false, true); return raDecDir(e.ra * 15, e.dec); }
export const sepDeg = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / DEG;
export function raDecDir(raDeg, decDeg) { const a = raDeg * DEG, d = decDeg * DEG; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; }
// altezza (rad, con rifrazione) e azimut (rad da nord verso est) di un corpo dal luogo p
export function altAzOf(name, jd, p) {
  const t = timeOf(jd), ob = observer(p), eq = AE.Equator(name, t, ob, true, true), h = AE.Horizon(t, ob, eq.ra, eq.dec, 'normal');
  return { alt: h.altitude * DEG, az: h.azimuth * DEG };
}
// come altAzOf, ma per un punto fisso del cielo (ascensione retta e declinazione in gradi, quasi J2000)
export function altAzFixed(raDeg, decDeg, jd, p) { const h = AE.Horizon(timeOf(jd), observer(p), raDeg / 15, decDeg, 'normal'); return { alt: h.altitude * DEG, az: h.azimuth * DEG }; }
export const sunAltOf = (jd, p) => altAzOf('Sun', jd, p).alt;
// alba/tramonto/sorgere/tramonto di un corpo: giorno giuliano o null
export function riseSet(name, p, jd, dir, limitDays = 1) { try { const r = AE.SearchRiseSet(name, observer(p), dir, timeOf(jd), limitDays); return r ? jdOf(r) : null; } catch (e) { return null; } }
// quando il Sole scende (dir −1) o sale (+1) a una certa altezza in gradi (−18 = fine del crepuscolo astronomico)
export function sunCross(p, jd, dir, deg, limitDays = 1) { try { const r = AE.SearchAltitude('Sun', observer(p), dir, timeOf(jd), limitDays, deg); return r ? jdOf(r) : null; } catch (e) { return null; } }
// fase della Luna: angolo Sole–Luna in gradi (0 nuova, 90 primo quarto, 180 piena, 270 ultimo quarto) e frazione illuminata
export function moonPhaseAt(jd) { const a = AE.MoonPhase(timeOf(jd)); return { angle: a, frac: (1 - Math.cos(a * DEG)) / 2 }; }

// eclisse solare vista da un luogo (null se da lì non c'è)
export function localSolar(ev, p) {
  try {
    const l = AE.SearchLocalSolarEclipse(timeOf(ev.jd - 3), observer(p)), pk = jdOf(l.peak.time);
    if (Math.abs(pk - ev.jd) > 1) return null;
    const j = (e) => (e ? jdOf(e.time) : null);
    return { kind: l.kind, obsc: l.obscuration, peak: pk, alt: l.peak.altitude, begin: j(l.partial_begin), end: j(l.partial_end), altBegin: l.partial_begin.altitude, altEnd: l.partial_end.altitude, totBegin: j(l.total_begin), totEnd: j(l.total_end) };
  } catch (e) { return null; }
}
// eclisse lunare vista da un luogo: altezza della Luna all'inizio, al massimo e alla fine della fase visibile
export function localLunar(ev, p) {
  const half = (ev.kind === 'penumbral' ? ev.sdPen : ev.sdPart) / 1440;
  const at = [ev.jd - half, ev.jd, ev.jd + half].map((j) => altAzOf('Moon', j, p).alt / DEG);
  return { begin: at[0], peak: at[1], end: at[2], any: at.some((x) => x > 0), all: at.every((x) => x > 0) };
}
