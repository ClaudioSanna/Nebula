// Costanti, matematica di base e formattazione dei numeri per Kosmico.
// Tutte le posizioni del mondo sono in chilometri, in doppia precisione, nel sistema
// equatoriale J2000 con origine nel Sole (asse x verso l'equinozio, z verso il polo nord celeste).

export const AU = 149597870.7;                 // km
// quanta parte di un disco di raggio angolare r è coperta da uno di raggio R, con i centri a distanza d (0..1)
export const coperto = (r, R, d) => {
  if (d >= r + R) return 0; if (d <= R - r) return 1; if (d <= r - R) return (R / r) ** 2;
  const f = (a, b) => { const x = Math.acos(Math.max(-1, Math.min(1, (d * d + a * a - b * b) / (2 * d * a)))); return a * a * (x - Math.sin(2 * x) / 2); };
  return (f(r, R) + f(R, r)) / (Math.PI * r * r);
};
export const PC = 3.0856775814913673e13;       // km
export const LY = 9.4607304725808e12;          // km
export const C_KMS = 299792.458;               // km/s
export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export const J2000 = 2451545.0;                // giorno giuliano
export const DAY_S = 86400;
export const YEAR_D = 365.25;

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
export const sign = (x) => (x < 0 ? -1 : 1);

// generatore pseudo-casuale riproducibile
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function gauss(rnd) {
  let u = 0, v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
}

// vettori come array [x, y, z]
export const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vscale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
export const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function vnorm(a) {
  const l = vlen(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
export const vlerp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// ruota v attorno all'asse unitario k di un angolo (Rodrigues)
export function vrot(v, k, ang) {
  const c = Math.cos(ang), s = Math.sin(ang), d = vdot(k, v) * (1 - c), x = vcross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d];
}
// interpolazione sferica tra due direzioni unitarie
export function vslerp(a, b, t) {
  const d = clamp(vdot(a, b), -1, 1);
  if (d > 0.9995) return vnorm(vlerp(a, b, t));
  const th = Math.acos(d), s = Math.sin(th);
  const w1 = Math.sin((1 - t) * th) / s, w2 = Math.sin(t * th) / s;
  return vnorm([a[0] * w1 + b[0] * w2, a[1] * w1 + b[1] * w2, a[2] * w1 + b[2] * w2]);
}

export const jdFromMs = (ms) => ms / 86400000 + 2440587.5;
export const msFromJd = (jd) => (jd - 2440587.5) * 86400000;
export const yearsFromJ2000 = (jd) => (jd - J2000) / YEAR_D;

// ---------------------------------------------------------------- formattazione
let _lang = 'it';
export function setNumLang(l) { _lang = l; }
const nf = {};
function fmt(opts) {
  const key = _lang + JSON.stringify(opts);
  return nf[key] || (nf[key] = new Intl.NumberFormat(_lang === 'it' ? 'it-IT' : 'en-GB', opts));
}
export function fmtInt(x) { return fmt({ maximumFractionDigits: 0 }).format(x); }
export function fmtSig(x, sig = 3) {
  if (!isFinite(x)) return '—';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-3) return fmtSci(x, sig);
  return fmt({ maximumSignificantDigits: sig }).format(x);
}
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export function fmtSci(x, sig = 3) {
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  const m = x / Math.pow(10, e);
  const ms = fmt({ maximumSignificantDigits: sig }).format(m);
  return `${ms} × 10${String(e).split('').map((c) => SUP[c]).join('')}`;
}

// distanza in km → testo con l'unità più naturale
export function fmtDist(km, lang = _lang) {
  const it = lang === 'it';
  const a = Math.abs(km);
  if (a < 1) return `${fmtSig(km * 1000, 3)} m`;
  if (a < 1e7) return `${fmtSig(km, 3)} km`;
  if (a < 1.5e8 * 0.1) return `${fmtSig(km / 1e6, 3)} ${it ? 'milioni di km' : 'million km'}`;
  if (a < 1.5e8 * 1e4) return `${fmtSig(km / AU, 3)} ${it ? 'UA' : 'AU'}`;
  if (a < LY * 1e4) return `${fmtSig(km / LY, 3)} ${it ? 'anni luce' : 'light-years'}`;
  if (a < PC * 1e5) return `${fmtSig(km / PC, 3)} pc`;
  const ly = a / LY, s = Math.sign(km) || 1;
  if (ly < 9.995e5) return `${fmtSig(km / LY / 1e3, 3)} ${it ? 'migliaia di anni luce' : 'thousand ly'}`;
  if (ly < 9.995e8) return `${fmtSig(s * ly / 1e6, 3)} ${it ? 'milioni di anni luce' : 'million ly'}`;
  return `${fmtSig(s * ly / 1e9, 3)} ${it ? 'miliardi di anni luce' : 'billion ly'}`;
}
// ordine di grandezza della scala, per la riga "Potenze di dieci"
export function powerOfTen(km) {
  return Math.round(Math.log10(Math.max(km, 1e-3)));
}

// Oltre ventimila anni da noi il giorno e l'ora non dicono più niente: si dice quanto manca, o quanto è passato
export function fmtDate(jd, lang = _lang) {
  const it = lang === 'it', da = (jd - jdFromMs(Date.now())) / YEAR_D, a = Math.abs(da), d = new Date(msFromJd(jd)), y = d.getUTCFullYear();
  if (a > 2e4 || !isFinite(y)) {
    const [k, u] = a < 9.995e5 ? [1, it ? ['anni', 'anni'] : ['years', 'years']] : a < 9.995e8 ? [1e6, it ? ['milione di anni', 'milioni di anni'] : ['million years', 'million years']] : [1e9, it ? ['miliardo di anni', 'miliardi di anni'] : ['billion years', 'billion years']];
    const n = fmt({ maximumSignificantDigits: 3 }).format(a / k), t = `${n} ${u[n === '1' ? 0 : 1]}`;
    return da > 0 ? `${it ? 'fra' : 'in'} ${t}` : `${t} ${it ? 'fa' : 'ago'}`;
  }
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const yy = y < 1 ? `${-y + 1} ${it ? 'a.C.' : 'BCE'}` : String(y);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${yy} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

// un file che serve per partire: se non arriva, o arriva a metà, si riprova due volte; poi l'errore dice che è stata la rete (`rete`), e index.html lo spiega
export async function prendi(url, come = 'json') {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, i ? { cache: 'reload' } : undefined); if (!r.ok) throw new Error(`${url} ${r.status}`); return await r[come](); }
    catch (e) { if (i > 1) { e.rete = true; throw e; } await new Promise((y) => setTimeout(y, 600 * (i + 1) ** 2)); }
  }
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
  return n;
}

// luminosità superficiale HDR (il Sole = 5,5): cresce con la temperatura ma resta tra 0,8 e 22 per non bruciare lo schermo
export const starHDR = (T) => 5.5 * Math.min(4, Math.max(0.15, Math.pow(T / 5772, 2)));
// tinta di una stella dalla temperatura (corpo nero approssimato, sRGB)
export function starTint(T) {
  const t = T / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; } else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); }
  if (t >= 66) b = 255; else if (t <= 19) b = 0; else b = 138.52 * Math.log(t - 10) - 305.04;
  const c = (x) => Math.pow(Math.max(0, Math.min(255, x)) / 255, 2.2);
  return [c(r), c(g), c(b)];
}

// la versione del codice: è la stessa del service worker (sw.js, VERSION); la diagnostica la mostra, così si sa quale versione gira sul telefono
export const BUILD = 'kosmico-34';
