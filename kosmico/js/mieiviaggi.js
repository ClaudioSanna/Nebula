// I viaggi costruiti da chi usa l'app: com'è fatto un viaggio (nome, descrizione, colore, simbolo, passo, musica, tappe), come si rilegge dalla memoria del telefono
// e come sta tutto dentro un link. Solo dati, niente schermo: così si prova senza browser (tools/kosmico/prova-viaggi.mjs).

export const MAX = { nome: 60, desc: 140, testo: 600, scritta: 28, tappe: 60 };
// i simboli tra cui scegliere (nomi in icons.js); il primo è quello di partenza
export const SIMBOLI = ['rocket', 'star', 'sparkle', 'moon', 'sun', 'orbit', 'globe', 'eclipse', 'compass', 'eye', 'heart', 'infinity', 'seed', 'wave', 'note', 'clock', 'book', 'route'];
// quanto si resta a ogni tappa, con le parole della musica: «ad agio», «camminando», «allegro»
export const PASSI = { adagio: 1.6, andante: 1, allegro: 0.6 };
const TINTE = [330, 212, 160, 40, 275, 14, 190, 100, 240, 300];
const PREDEF = new Set(['Il mio viaggio', 'My journey']);                 // il nome che fino alla versione 24 avevano tutti: non l'ha scelto nessuno

let ultimo = 0;                                                         // l'ora dell'ultimo codice dato: due viaggi nati nello stesso millesimo di secondo non possono averlo uguale
export const uid = () => 'my-' + (ultimo = Math.max(Date.now(), ultimo + 1)).toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');
const num = (x) => typeof x === 'number' && isFinite(x);
const testo = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');
const riga = (x, n) => testo(x, n * 2).replace(/\s+/g, ' ').trim().slice(0, n);
const sig = (x, n) => +Number(x).toPrecision(n);

// il primo colore non ancora usato dagli altri viaggi
export const tintaNuova = (list) => TINTE.find((h) => !list.some((t) => t.hue === h)) ?? TINTE[list.length % TINTE.length];

function tappa(s) {
  if (!s || typeof s.to !== 'string' || !s.to) return null;
  const o = { to: s.to.slice(0, 120), nm: riga(s.nm, 80) };
  if (num(s.dist) && s.dist > 0 && num(s.yaw) && num(s.pitch)) { o.dist = s.dist; o.yaw = s.yaw; o.pitch = s.pitch; }      // senza, l'inquadratura la sceglie Kosmico
  if (num(s.jd)) o.jd = s.jd;
  for (const k of ['con', 'tru', 'tav']) if (s[k]) o[k] = 1;
  for (const k of ['it', 'en']) if (typeof s[k] === 'string') o[k] = testo(s[k], MAX.testo);
  const cap = riga(s.cap, MAX.scritta); if (cap) o.cap = cap;
  return o;
}
// un viaggio come deve essere, qualunque cosa arrivi dalla memoria o da un link (null se non è un viaggio)
export function pulisci(t) {
  if (!t || typeof t !== 'object' || !Array.isArray(t.steps)) return null;
  const nome = riga(t.name, MAX.nome), o = { v: 2, id: testo(t.id, 60) || uid(), name: !t.v && PREDEF.has(nome) ? '' : nome, steps: t.steps.slice(0, MAX.tappe).map(tappa).filter(Boolean) };
  const desc = riga(t.desc, MAX.desc); if (desc) o.desc = desc;
  if (num(t.hue)) o.hue = ((Math.round(t.hue) % 360) + 360) % 360;
  if (SIMBOLI.includes(t.icon)) o.icon = t.icon;
  if (t.pace !== 'andante' && Object.hasOwn(PASSI, t.pace ?? '')) o.pace = t.pace;
  if (t.music) o.music = 1;
  return o;
}
export function rileggi(json) {
  let j = null; try { j = JSON.parse(json || '[]'); } catch (e) { /* niente */ }
  const out = []; for (const t of Array.isArray(j) ? j : []) { const o = t && t.id && pulisci(t); if (o) out.push(o); }
  for (const t of out) { t.hue ??= tintaNuova(out); t.icon ??= SIMBOLI[0]; }        // i viaggi salvati prima della versione 25 prendono un colore ciascuno
  return out;
}

// il nome che si vede: quello scelto, o in mancanza la prima e l'ultima tappa
export function nomeAuto(steps, lang) {
  const n = steps.map((s) => s.nm || s.to), a = n[0], z = n[n.length - 1];
  if (!n.length) return lang === 'it' ? 'Nuovo viaggio' : 'New journey';
  if (n.length === 1) return a;
  return a === z ? (lang === 'it' ? `${a}, andata e ritorno` : `${a} and back`) : `${a} → ${z}`;
}
export const nomeDi = (t, lang) => (t.name || '').trim() || nomeAuto(t.steps, lang);
// le tappe in fila, per chi non ha scritto una descrizione: «Terra · Luna · Saturno»
export function tappeInFila(steps, max = 4) { const n = steps.map((s) => s.nm || s.to); return n.slice(0, max).join(' · ') + (n.length > max ? ` · +${n.length - max}` : ''); }
// quanto dura, in secondi: il tempo di leggere ogni tappa, per il passo scelto
export const durata = (steps, lang, pace) => steps.reduce((a, s) => a + Math.max(4.5, String(s[lang] ?? s.it ?? s.en ?? '').split(/\s+/).length * 0.33), 0) * (PASSI[pace] || 1);

// ---------------------------------------------------------------- tutto il viaggio in un link, senza server
const b64 = {
  enc: (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))),
};
// Chi riceve il link può avere ancora una versione vecchia: legge le prime nove caselle di ogni tappa e il nome, e ignora il resto. Per lei anche una tappa
// a inquadratura automatica ha numeri veri (`dist` dice da quanto lontano si guarda quel corpo); il bit 8 dice alle versioni nuove di non usarli.
export function codifica(t, nome, dist = () => 1e7) {
  const s = t.steps.map((x) => {
    const auto = x.dist === undefined, r = [x.to, sig(auto ? dist(x) : x.dist, 4), auto ? 0.6 : +x.yaw.toFixed(3), auto ? 0.25 : +x.pitch.toFixed(3), x.jd !== undefined ? +x.jd.toFixed(4) : 0,
      (x.con ? 1 : 0) | (x.tru ? 2 : 0) | (x.tav ? 4 : 0) | (auto ? 8 : 0), x.it ?? '', x.en ?? '', x.nm || ''];
    if (x.cap) r.push(x.cap);
    return r;
  });
  const j = { n: nome, s }; if (t.desc) j.d = t.desc; if (num(t.hue)) j.h = t.hue; if (t.icon) j.i = t.icon; if (t.pace) j.p = t.pace; if (t.music) j.m = 1;
  return b64.enc(JSON.stringify(j));
}
export function decodifica(hash) {
  const m = /^#?t=([A-Za-z0-9_-]+)$/.exec(hash || ''); if (!m) return null;
  try {
    const j = JSON.parse(b64.dec(m[1])); if (!j || !Array.isArray(j.s) || !j.s.length || j.s.length > MAX.tappe) return null;
    const steps = j.s.map((r) => {
      const [to, dist, yaw, pitch, jd, fl, it, en, nm, cap] = r;
      if (typeof to !== 'string' || !to || !num(dist) || dist <= 0 || !num(yaw) || !num(pitch)) throw new Error('tappa');
      return { to, nm, cap, ...(fl & 8 ? {} : { dist, yaw, pitch }), ...(jd ? { jd } : {}), con: fl & 1, tru: fl & 2, tav: fl & 4, ...(it ? { it } : {}), ...(en ? { en } : {}) };
    });
    return pulisci({ id: uid(), name: j.n, desc: j.d, hue: j.h, icon: j.i, pace: j.p, music: j.m, steps });
  } catch (e) { return null; }
}
