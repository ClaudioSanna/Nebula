// Schede: il testo scritto a mano (data/cards/*.js, caricato quando serve) fuso con la scheda composta dai dati.
// Una scheda ha: lead, facts, origin, principle, rhythm, numbers, story, etym, analogy, thought{greeks,revolution,modern,east}, image, sources.
// Ogni testo è {it, en}; "more" è un approfondimento facoltativo che si apre al tocco.
import { t, tr, getLang } from './i18n.js';
import { el } from './util.js';
import { autoCard } from './cardsauto.js';
import { neb3d, LEVEL } from './nebulae.js';

// importazioni con percorso scritto per intero: così il pacchettatore le riconosce e ne fa pezzi a parte
const GROUPS = {
  solar: [() => import('./cards/solar.js'), () => import('./cards/solar-earth.js'), () => import('./cards/solar-outer.js'), () => import('./cards/solar-moons.js'), () => import('./cards/solar-small.js'), () => import('./cards/solar-saturn-minor.js'), () => import('./cards/solar-uranus-moons.js'), () => import('./cards/solar-far-moons.js'), () => import('./cards/solar-minor.js'), () => import('./cards/solar-comets.js'), () => import('./cards/solar-probes.js')],
  stars: [() => import('./cards/stars.js'), () => import('./cards/exo.js')],
  deep: [() => import('./cards/deep.js'), () => import('./cards/cosmo.js'), () => import('./cards/buchi.js'), () => import('./cards/estremi.js')],
  galaxy: [() => import('./cards/galaxy.js')],
};
const loaded = {};

// quale gruppo contiene la scheda dell'entità
function groupOf(ent, obj) {
  if (!ent) return 'solar';
  if (ent.id === 'sun') return 'solar';
  if (ent.id === 'milkyway') return 'galaxy';
  if (ent.kind === 'star' || ent.kind === 'system' || ent.kind === 'exoplanet') return 'stars';
  if (ent.deep) return ent.kind === 'structure' ? 'galaxy' : 'deep';
  return 'solar';
}

async function loadGroup(g) {
  if (loaded[g]) return loaded[g];
  const out = {};
  // più file per gruppo: si caricano insieme e si fondono (se una voce è scritta in due file, le sue parti si sommano); un file che manca non blocca gli altri
  await Promise.all(GROUPS[g].map(async (f) => {
    try { const m = await f(); for (const [id, c] of Object.entries(m.default || m.CARDS || {})) out[id] = typeof c === 'object' && typeof out[id] === 'object' ? { ...out[id], ...c } : c; } catch (e) { /* file assente: le schede restano automatiche */ }
  }));
  loaded[g] = out;
  return out;
}

// compone la scheda: dati automatici + testo scritto a mano (che prevale)
export async function composeCard(app, ent, obj) {
  const auto = autoCard(app, ent, obj) || {};
  const g = await loadGroup(groupOf(ent, obj));
  // una voce può rimandare a un'altra con una stringa: per esempio il sistema dell'archivio dei pianeti che è la stessa stella del catalogo
  let hand = g[ent.id] || null, aliasOf = null;
  if (typeof hand === 'string') { aliasOf = hand; hand = g[hand] || null; }
  const card = { id: ent.id, auto: !hand, ...auto };
  if (ent.deep) card.shape = neb3d(ent.id);
  // con un rimando la scheda prende anche il nome della voce a cui rimanda (es. "Epsilon Eridani" invece di "eps Eri")
  // solo i sistemi dell'archivio degli esopianeti prendono il nome della stella; le compagne (61 Cygni B) tengono il proprio
  if (aliasOf && hand && String(ent.id).startsWith('exo:') && app.catalog && app.catalog.get) { const te = app.catalog.get(aliasOf); if (te) card.title = te.name; }
  if (hand) {
    for (const [k, v] of Object.entries(hand)) {
      // i numeri scritti a mano vengono prima di quelli calcolati; i dati chiave scritti a mano sostituiscono quelli automatici
      // autoNumbers: false → i numeri calcolati dal catalogo si tolgono (per esempio quando la distanza del catalogo è superata)
      if (k === 'autoNumbers') continue;
      if (k === 'numbers') { card[k] = hand.autoNumbers === false ? [...(v || [])] : [...(v || []), ...(card[k] || [])]; continue; }
      card[k] = v;
    }
  }
  return card;
}

// ------------------------------------------------------------------------------------------ disegno della scheda
// spazi non separabili: "181 000 km" o "10 g/cm³" non devono spezzarsi a fine riga
const NBSP = ' ';
const nb = (s) => (typeof s === 'string'
  ? s.replace(/([\d⁰¹²³⁴-⁹]) (?=\d{3}(?![\d]))/g, '$1' + NBSP)
    .replace(/([\d⁰¹²³⁴-⁹]) (?=(?:km|kg|g|m|K|UA|AU|ly|ore|giorni|anni|hours|days|years)(?![\p{L}\d]))/gu, '$1' + NBSP)
  : s);
const T = (o) => nb(tr(o));
function para(text, more) {
  const frag = [];
  const s = T(text);
  if (!s) return frag;
  frag.push(...s.split('\n\n').map((p) => el('p', { html: inline(p) })));
  const m = T(more);
  if (m) {
    const d = el('details', { class: 'more' }, el('summary', {}, t('more')), ...m.split('\n\n').map((p) => el('p', { html: inline(p) })));
    frag.push(d);
  }
  return frag;
}
// *corsivo* e **grassetto** minimi; il resto è testo
function inline(s) {
  const esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/(Sagittarius|Sgr) A\*/g, '$1 A&#42;'); // l’asterisco del nome non è corsivo
  return esc.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
}
const section = (key, title, ...kids) => {
  const body = kids.flat().filter(Boolean);
  if (!body.length) return null;
  return el('section', { class: 'sec', 'data-sec': key }, el('h3', {}, title), ...body);
};

export function renderCard(card, opts = {}) {
  const lang = getLang();
  const root = el('article', { class: 'card', 'data-kind': card.kind || '' });
  // intestazione
  const head = el('header', { class: 'card-head' });
  if (card.crumb) head.append(el('div', { class: 'card-crumb' }, T(card.crumb)));
  head.append(el('h2', { class: 'card-title' }, T(card.title)));
  if (card.subtitle) head.append(el('p', { class: 'card-sub' }, T(card.subtitle)));
  root.append(head);
  if (card.lead) root.append(el('p', { class: 'card-lead' }, T(card.lead)));
  if (card.image) root.append(imageBlock(card.image));
  // numeri chiave
  if (card.facts && card.facts.length) {
    const g = el('div', { class: 'facts' });
    for (const f of card.facts) {
      g.append(el('div', { class: 'fact' }, el('b', {}, T(f.v)), el('span', {}, T(f.l)), f.c ? el('em', {}, T(f.c)) : null));
    }
    root.append(g);
  }
  const S = (k) => t('sec.' + k), vista = card.shape && card.shape.title;                 // con un titolo suo («Che cosa stai vedendo») questo blocco viene per primo, e Rigel lo legge
  const out = [
    vista ? section('vista', T(vista), shapeBlock(card.shape)) : null,
    section('origin', S('origin'), para(card.origin, card.originMore)),
    section('principle', S('principle'), para(card.principle, card.principleMore)),
    section('rhythm', S('rhythm'), para(card.rhythm, card.rhythmMore)),
    card.numbers && card.numbers.length ? section('numbers', S('numbers'), el('ul', { class: 'nums' }, ...card.numbers.map((n) => el('li', {}, el('b', {}, T(n.v)), ' ', el('span', {}, T(n.l)), n.c ? el('em', {}, ' · ' + T(n.c)) : null)))) : null,
    section('story', S('story'), para(card.story, card.storyMore)),
    card.etym ? section('etym', S('etym'), etymBlock(card.etym)) : null,
    card.analogy ? section('analogy', S('analogy'), para(card.analogy, card.analogyMore)) : null,
    card.thought ? section('thought', S('thought'), thoughtBlock(card.thought)) : null,
    card.shape && !vista ? section('shape', S('shape'), shapeBlock(card.shape)) : null,
    card.data && card.data.length ? section('data', S('data'), el('dl', { class: 'dl' }, ...card.data.flatMap((d) => [el('dt', {}, T(d.l)), el('dd', {}, T(d.v))]))) : null,
    card.sources && card.sources.length ? section('sources', S('sources'), el('ul', { class: 'src' }, ...card.sources.map((s) => el('li', {}, s.url ? el('a', { href: s.url, target: '_blank', rel: 'noopener' }, T(s.t)) : T(s.t))))) : null,
  ];
  for (const s of out) if (s) root.append(s);
  if (card.auto) root.append(el('p', { class: 'auto-note' }, t('autoNote')));
  return root;
}

// da dove viene la forma tridimensionale: misurata, modello scientifico o interpretazione, con i crediti
function shapeBlock(n) {
  return [el('p', {}, el('span', { class: 'badge shape-' + n.level }, T(LEVEL[n.level]))), ...(n.title ? para(n.note, n.more) : [el('p', {}, T(n.note))]),
    n.src.length ? el('ul', { class: 'src' }, ...n.src.map((s) => el('li', {}, el('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.credit), s.lic ? ' · ' + (s.lic.startsWith('CC') ? s.lic : T({ it: s.lic, en: 'public domain' })) : ''))) : null];
}
function etymBlock(e) {
  const rows = Array.isArray(e) ? e : [e];
  return rows.map((x) => el('div', { class: 'etym' },
    el('div', { class: 'etym-word' }, el('b', {}, x.word), x.lang ? el('span', { class: 'etym-lang' }, ' · ' + T(x.lang)) : null,
      x.conf ? el('span', { class: 'badge conf-' + x.conf }, t('conf.' + x.conf)) : null),
    el('p', {}, T(x.gloss))));
}
function thoughtBlock(th) {
  const keys = ['greeks', 'revolution', 'modern', 'east'];
  return keys.filter((k) => th[k]).map((k) => el('div', { class: 'thought' }, el('h4', {}, t('thought.' + k)), ...para(th[k])));
}
function imageBlock(img) {
  const fig = el('figure', { class: 'hero' });
  if (img.src) fig.append(el('img', { src: img.src, alt: T(img.alt || img.caption || ''), loading: 'lazy' }));
  const cap = el('figcaption', {}, T(img.caption || ''), img.credit ? el('span', { class: 'credit' }, ` — ${t('credit')}: ${T(img.credit)}${img.license ? ' · ' + T(img.license) : ''}`) : null);
  fig.append(cap);
  return fig;
}
