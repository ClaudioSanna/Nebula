// Schede composte in automatico dai dati: numeri, confronti, classificazioni e frasi di contesto, in italiano e in inglese.
// Non inventano nulla: dove un valore manca lo dicono, dove è stimato lo segnano.
import { AU, PC, LY, DEG, J2000, C_KMS, fmtDist } from './util.js';
import * as A from './astro.js';
import { conName, conGen } from './i18n.js';
import { SPECT_CLASS } from './catalog.js';
import { hostDisp } from './exo.js';

// ------------------------------------------------------------------------------------------ formattazione bilingue
const NF = {};
const nf = (lang, o) => { const k = lang + JSON.stringify(o); return NF[k] || (NF[k] = new Intl.NumberFormat(lang === 'it' ? 'it-IT' : 'en-GB', o)); };
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export function num(x, sig = 3, lang = 'it') {
  if (x === null || x === undefined || !isFinite(x)) return '—';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e7 || a < 1e-3) {
    const e = Math.floor(Math.log10(a)), m = x / Math.pow(10, e);
    return `${nf(lang, { maximumSignificantDigits: sig }).format(m)} × 10${String(e).split('').map((c) => SUP[c]).join('')}`;
  }
  return nf(lang, { maximumSignificantDigits: sig }).format(x);
}
const both = (fn) => ({ it: fn('it'), en: fn('en') });
const L = (it, en) => ({ it, en });
const N2 = (x, sig = 3) => both((l) => num(x, sig, l));
// confronto "k volte" con un riferimento
const times = (x, refIt, refEn, sig = 2) => both((l) => {
  const v = num(x, sig, l);
  return l === 'it' ? `${v} × ${refIt}` : `${v} × ${refEn}`;
});

export function fmtDuration(days, lang) {
  const it = lang === 'it';
  const a = Math.abs(days);
  // unità con singolare e plurale: «1 anno», «2 anni»
  const u = (v, one, many) => { const t = num(v, 3, lang); return `${t} ${Math.abs(+String(t).replace(',', '.')) === 1 ? one : many}`; };
  if (a < 1 / 24) return u(days * 1440, it ? 'minuto' : 'minute', it ? 'minuti' : 'minutes');
  if (a < 2) return u(days * 24, it ? 'ora' : 'hour', it ? 'ore' : 'hours');
  if (a < 200) return u(days, it ? 'giorno' : 'day', it ? 'giorni' : 'days');
  return u(days / 365.25, it ? 'anno' : 'year', it ? 'anni' : 'years');
}
export function fmtSeconds(s, lang) {
  const it = lang === 'it';
  if (s < 1) return `${num(s * 1000, 3, lang)} ms`;
  if (s < 90) return `${num(s, 3, lang)} s`;
  if (s < 5400) return `${num(s / 60, 3, lang)} min`;
  if (s < 172800) return `${num(s / 3600, 3, lang)} ${it ? 'ore' : 'hours'}`;
  if (s < 86400 * 400) return `${num(s / 86400, 3, lang)} ${it ? 'giorni' : 'days'}`;
  return `${num(s / 31557600, 3, lang)} ${it ? 'anni' : 'years'}`;
}
const distText = (km, lang) => {
  const it = lang === 'it';
  if (km < 1e7) return `${num(km, 3, lang)} km`;
  if (km < AU * 2e3) return `${num(km / AU, 3, lang)} ${it ? 'UA' : 'AU'}`;
  if (km < LY * 1e4) return `${num(km / LY, 3, lang)} ${it ? 'anni luce' : 'light-years'}`;
  return `${num(km / LY, 3, lang)} ${it ? 'anni luce' : 'light-years'}`;
};

const KIND = {
  star: L('Stella', 'Star'), planet: L('Pianeta', 'Planet'), dwarf: L('Pianeta nano', 'Dwarf planet'), moon: L('Luna', 'Moon'), asteroid: L('Asteroide', 'Asteroid'),
  comet: L('Cometa', 'Comet'), interstellar: L('Visitatore interstellare', 'Interstellar visitor'), probe: L('Sonda spaziale', 'Spacecraft'),
};
const MEARTH = 5.9722e24, REARTH = 6371.0, G = 6.6743e-11, MSUN = 1.98847e30;

// ------------------------------------------------------------------------------------------ entrata
export function autoCard(app, ent, obj) {
  if (!ent) return null;
  if (ent.deep) return deepCard(app, ent);
  if (ent.id === 'sun') return sunCard(app, ent, (obj && obj.spec ? obj : app.world.get('sun')));
  if (ent.kind === 'star') return starCard(app, ent, obj);
  if (ent.kind === 'system') return systemCard(app, ent);
  if (ent.kind === 'exoplanet') return exoplanetCard(app, ent);
  if (ent.kind === 'constellation') return { kind: 'constellation', title: ent.name, subtitle: L('Costellazione', 'Constellation') };
  if (obj && obj.spec) return bodyCard(app, ent, obj);
  return { kind: ent.kind, title: ent.name };
}

// il Sole è una stella, ma non sta nel catalogo delle stelle (lì la distanza è dal Sole): i suoi numeri sono quelli di un corpo, più temperatura e distanza da noi
function sunCard(app, ent, b) {
  const card = bodyCard(app, ent, b), t = app.world.get('earth'), d = t ? Math.hypot(...b.tpos.map((x, i) => x - t.tpos[i])) : 0;
  card.facts.push({ v: both((l) => `${num(5772, 4, l)} K`), l: L('Temperatura superficiale', 'Surface temperature'), c: both((l) => `${num(5500, 2, l)} °C`) });
  if (d > 0) card.facts.push({ v: both((l) => `${num(d / 1e6, 3, l)} ${l === 'it' ? 'milioni di km' : 'million km'}`), l: L('Distanza dalla Terra, adesso', 'Distance from Earth, now'), c: both((l) => `${l === 'it' ? 'luce:' : 'light:'} ${fmtSeconds(d / C_KMS, l)}`) });
  return card;
}

// I numeri nudi di un corpo del Sistema Solare, per le risposte di «Chiedi a Rigel» (asknum.js): raggio, massa, gravità, orbita, distanze all'istante mostrato
export function misure(app, ent, b) {
  if (!b || !b.spec || !/^(planet|dwarf|moon|asteroid|comet|interstellar|probe)$/.test(b.kind) && ent.id !== 'sun') return null;
  const w = app.world, s = b.spec, R = b.kind === 'probe' ? 0 : s.Rm || b.R, t = w.get('earth'), par = b.parent && b.parent.kind !== 'star' ? b.parent : null;
  const m = { id: ent.id, kind: b.kind, R, m: b.gm > 0 ? b.gm * 1e9 / G : 0, g: b.gm > 0 && R > 0 ? b.gm * 1e3 / (R * R) : 0, a: 0, per: 0, par: par ? par.name.it : '', gas: /^(jupiter|saturn|uranus|neptune)$/.test(ent.id) };
  m.dSole = Math.hypot(...b.tpos); m.dTerra = t && t !== b ? Math.hypot(...b.tpos.map((x, i) => x - t.tpos[i])) - (b.ahead ? 6378 : 0) : 0;      // della Stazione Spaziale conta la quota
  m.ora = Math.abs(app.jd - (Date.now() / 86400000 + 2440587.5)) < 1;
  if (b.parent && ent.id !== 'sun') { const o = w.orbitOf(b, app.jd); if (o && isFinite(o.a) && o.e < 1) { m.a = o.a; m.per = o.period / 86400; } }
  return m;
}

// ------------------------------------------------------------------------------------------ corpi del Sistema Solare
function bodyCard(app, ent, b) {
  const w = app.world;
  const s = b.spec;
  const R = s.Rm || b.R;                       // raggio medio (per i pianeti il raggio usato per disegnarli è quello equatoriale)
  const card = { kind: b.kind, title: b.name, facts: [], numbers: [], data: [], sources: [] };
  const par = b.parent && b.parent.kind !== 'star' ? b.parent : null;
  card.subtitle = par ? both((l) => `${KIND[b.kind][l]} ${l === 'it' ? 'di' : 'of'} ${par.name[l]}`) : KIND[b.kind];
  card.crumb = both((l) => ['Sistema Solare'.replace('Sistema Solare', l === 'it' ? 'Sistema Solare' : 'Solar System'), ...(par ? [par.name[l]] : [])].join(' › '));
  const mass = b.gm > 0 ? b.gm * 1e9 / G : 0;
  // masse mal vincolate (Notte, Idra, Disnomia, Hiʻiaka, Namaka…): poche cifre e un «≈», perché non si finga una precisione che non c’è
  const sig = s.approx || 3, ap = s.approx ? '≈ ' : '';
  const est = (it, en) => (s.approx ? L(it + ' (stima)', en + ' (estimate)') : L(it, en));
  const gsurf = b.gm > 0 && R > 0 ? b.gm * 1e3 / (R * R) : 0;                 // m/s² (GM in km³/s², R in km → km/s² → ×1000)
  // distanza dal Sole in questo istante
  const rSun = Math.hypot(...b.tpos);
  // una sonda non ha un «raggio medio»: al suo posto la velocità rispetto al Sole in questo istante
  if (R > 0 && b.kind !== 'probe') card.facts.push({ v: both((l) => `${num(R, R >= 1000 ? 4 : 3, l)} km`), l: L('Raggio medio', 'Mean radius'), c: times(R / REARTH, 'la Terra', 'Earth', R / REARTH > 100 ? 3 : 2) });
  if (b.ahead && b.active !== false) {                                          // la Stazione Spaziale: contano la quota e la velocità attorno alla Terra
    const v = Math.hypot(...b.relVel), q = Math.hypot(...b.rel) - 6378;
    card.facts.push({ v: both((l) => `${num(q, 2, l)} km`), l: L('Quota', 'Altitude'), c: L('sopra le nostre teste', 'above our heads') }, { v: both((l) => `${num(v, 3, l)} km/s`), l: L('Velocità attorno alla Terra', 'Speed around the Earth'), c: both((l) => `${num(v * 3600, 3, l)} km/h`) });
  } else if (b.kind === 'probe' && b.active !== false) {
    const vSun = Math.hypot(...b.tvel);
    if (vSun > 0) card.facts.push({ v: both((l) => `${num(vSun, 3, l)} km/s`), l: L('Velocità rispetto al Sole, adesso', 'Speed relative to the Sun, now'), c: both((l) => `${num(vSun * 3600, 3, l)} km/h`) });
  }
  if (mass > 0) card.facts.push({ v: both((l) => `${ap}${num(mass, sig, l)} kg`), l: est('Massa', 'Mass'), c: times(mass / MEARTH, 'la Terra', 'Earth', mass / MEARTH < 0.01 ? 2 : 3) });
  if (gsurf > 0) card.facts.push({ v: both((l) => `${ap}${num(gsurf, sig, l)} m/s²`), l: est('Gravità in superficie', 'Surface gravity'), c: times(gsurf / 9.80665, 'la Terra', 'Earth') });
  // orbita
  if (b.parent && b.kind !== 'star') {
    const orb = w.orbitOf(b, app.jd);
    if (orb && isFinite(orb.a) && orb.e < 1) {
      let per = orb.period / 86400;
      // con elementi adattati alle effemeridi il periodo siderale viene dal moto della longitudine media (n + precessioni),
      // più fedele della terza legge applicata a un semiasse medio (Disnomia: 15,79 giorni misurati, non 15,7);
      // vale anche per le orbite strettissime con n ≈ 0 e precessione rapida (Dimorphos)
      const fit = s.el;
      if (fit && fit.n !== undefined) {
        const lr = fit.n + ((fit.periRate || 0) + (fit.nodeRate || 0)) / 365.25;   // gradi al giorno
        if (Math.abs(lr) > 1e-6) per = 360 / Math.abs(lr);
      }
      card.facts.push({ v: both((l) => (b.ahead ? `${num(per * 1440, 2, l)} ${l === 'it' ? 'minuti' : 'minutes'}` : fmtDuration(per, l))), l: L('Periodo orbitale', 'Orbital period'), c: par ? both((l) => (par.id === 'earth' ? (l === 'it' ? 'attorno alla Terra' : 'around the Earth') : `${l === 'it' ? 'attorno a' : 'around'} ${par.name[l]}`)) : null });
      if (!b.ahead) card.numbers.push({ v: both((l) => distText(orb.a, l)), l: par ? L(`semiasse maggiore attorno a ${par.name.it}`, `semi-major axis around ${par.name.en}`) : L('semiasse maggiore dell’orbita', 'semi-major axis of the orbit'), c: L(`eccentricità ${num(orb.e, 2, 'it')}`, `eccentricity ${num(orb.e, 2, 'en')}`) });
      if (!par) {
        const inc = Math.acos(Math.max(-1, Math.min(1, orb.h[0] * A.ECL_NORTH[0] + orb.h[1] * A.ECL_NORTH[1] + orb.h[2] * A.ECL_NORTH[2]))) / DEG;
        card.numbers.push({ v: both((l) => `${num(inc, 3, l)}°`), l: L('inclinazione sull’eclittica', 'inclination to the ecliptic'), c: null });
      }
    } else if (orb && orb.e >= 1) {
      card.numbers.push({ v: both((l) => `${num(orb.e, 3, l)}`), l: L('eccentricità: orbita aperta (iperbolica)', 'eccentricity: open (hyperbolic) orbit'), c: L('non tornerà', 'will not return') });
    }
  }
  if (!par && b.kind !== 'star') {
    card.facts.push({ v: both((l) => distText(rSun, l)), l: L('Distanza dal Sole, adesso', 'Distance from the Sun, now'), c: both((l) => `${l === 'it' ? 'luce:' : 'light:'} ${fmtSeconds(rSun / C_KMS, l)}`) });
  }
  if (b.gm > 0 && R > 0) {
    const rho = mass / (4 / 3 * Math.PI * Math.pow(R * 1000, 3));
    card.numbers.push({ v: both((l) => `${ap}${num(rho / 1000, sig, l)} g/cm³`), l: est('densità media', 'mean density'), c: times(rho / 5514, 'la Terra', 'Earth') });
    const vesc = Math.sqrt(2 * b.gm / R);
    card.numbers.push({ v: both((l) => `${ap}${num(vesc, sig, l)} km/s`), l: est('velocità di fuga', 'escape velocity'), c: times(vesc / 11.186, 'la Terra', 'Earth') });
  }
  if (s.rot && s.rot.period) card.numbers.push({ v: both((l) => fmtDuration(s.rot.period, l)), l: L('periodo di rotazione', 'rotation period'), c: null });
  // dati SBDB
  const sb = s.sbdb;
  if (sb) {
    const d = sb.discovery;
    if (d && d.date) card.data.push({ l: L('Scoperta', 'Discovery'), v: L(`${d.date}${d.who ? ' · ' + d.who : ''}${d.site ? ' · ' + d.site : ''}`, `${d.date}${d.who ? ' · ' + d.who : ''}${d.site ? ' · ' + d.site : ''}`) });
    const ph = sb.phys || {};
    if (ph.diameter) card.data.push({ l: L('Diametro (JPL)', 'Diameter (JPL)'), v: L(`${ph.diameter.value} km`, `${ph.diameter.value} km`) });
    if (ph.extent) card.data.push({ l: L('Dimensioni', 'Extent'), v: L(`${ph.extent.value} km`, `${ph.extent.value} km`) });
    if (ph.albedo) card.data.push({ l: L('Albedo', 'Albedo'), v: L(`${ph.albedo.value}`, `${ph.albedo.value}`) });
    if (ph.rot_per) card.data.push({ l: L('Rotazione', 'Rotation'), v: L(`${ph.rot_per.value} h`, `${ph.rot_per.value} h`) });
    if (sb.object && sb.object.orbit_class) card.data.push({ l: L('Classe orbitale', 'Orbit class'), v: L(sb.object.orbit_class, sb.object.orbit_class) });
    if (sb.object && sb.object.fullname) card.data.push({ l: L('Designazione', 'Designation'), v: L(sb.object.fullname, sb.object.fullname) });
    card.sources.push({ t: L('NASA/JPL Small-Body Database', 'NASA/JPL Small-Body Database'), url: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html' });
  }
  if (!b.ahead) card.sources.push({ t: L('NASA/JPL Solar System Dynamics', 'NASA/JPL Solar System Dynamics'), url: 'https://ssd.jpl.nasa.gov/' });
  // lead e testi di contesto per tipo
  const rEarth = R / REARTH;
  card.lead = both((l) => {
    const it = l === 'it';
    const nm = b.name[l];
    const size = R > 0 ? (rEarth >= 0.03 ? `${num(R, 3, l)} km${it ? ' di raggio' : ' radius'} (${num(rEarth, 2, l)} × ${it ? 'la Terra' : 'Earth'})` : `${num(R * 1000, 3, l)} m ${it ? 'di raggio' : 'radius'}`) : '';
    if (b.kind === 'probe') return it ? `${nm}: sonda costruita dall’uomo.` : `${nm}: a spacecraft built by humans.`;
    if (par) return it ? `${KIND[b.kind].it} di ${par.name.it}, ${size}.` : `${KIND[b.kind].en} of ${par.name.en}, ${size}.`;
    if (b.kind === 'comet') return it ? `Cometa: nucleo di ghiaccio e polvere di circa ${num(R * 2, 2, l)} km.` : `Comet: a nucleus of ice and dust about ${num(R * 2, 2, l)} km across.`;
    if (b.kind === 'interstellar') return it ? 'Un corpo nato attorno a un’altra stella e passato di qui.' : 'A body born around another star, passing through.';
    return it ? `${KIND[b.kind].it}, ${size}.` : `${KIND[b.kind].en}, ${size}.`;
  });
  const generic = GENERIC[b.kind];
  if (generic) { card.origin = generic.origin; card.principle = generic.principle; }
  if (b.kind === 'moon' && s.rot && s.rot.sync) card.rhythm = L('Mostra sempre la stessa faccia al suo pianeta: il tempo che impiega a ruotare su sé stessa è uguale a quello che serve per un giro attorno a lui.', 'It always shows the same face to its planet: its rotation takes exactly as long as one trip around it.');
  if (s.activeFrom) {
    // la traiettoria comincia poco dopo il lancio: la data vera, se c’è, viene dalle specifiche
    const lj = s.launch ? Date.parse(s.launch + 'T12:00:00Z') / 86400000 + 2440587.5 : s.activeFrom;
    card.data.push({ l: L('Lancio', 'Launch'), v: both((l) => dateText(lj, l)) });
  }
  if (!b.active) card.data.push({ l: L('Nota', 'Note'), v: L('Non ancora lanciata (o traiettoria non più nota) alla data della simulazione.', 'Not yet launched (or trajectory no longer known) at the simulation date.') });
  return card;
}

function dateText(jd, l) {
  const d = new Date((jd - 2440587.5) * 86400000);
  return d.toLocaleDateString(l === 'it' ? 'it-IT' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

const GENERIC = {
  asteroid: {
    origin: L('Residuo della nascita del Sistema Solare, 4,6 miliardi di anni fa: materiale che non è mai riuscito a diventare un pianeta, per lo più per l’influenza di Giove.', 'A leftover from the birth of the Solar System 4.6 billion years ago: material that never managed to become a planet, mostly because of Jupiter’s pull.'),
    principle: L('Un corpo roccioso o metallico troppo piccolo per essere arrotondato dalla propria gravità (se non è molto grande): la forma irregolare racconta le collisioni subite.', 'A rocky or metallic body too small to be rounded by its own gravity (unless it is large): its irregular shape records the collisions it has suffered.'),
  },
  comet: {
    origin: L('Nata nelle regioni fredde e lontane del Sistema Solare, dove il ghiaccio non si scioglie: una "palla di neve sporca" avanzata dalla formazione dei pianeti.', 'Born in the cold, distant parts of the Solar System where ice does not melt: a “dirty snowball” left over from planet formation.'),
    principle: L('Avvicinandosi al Sole il ghiaccio sublima: il gas libera polvere e forma una chioma e due code, una di gas (azzurra, dritta, spinta dal vento solare) e una di polvere (gialla, curva). Le code puntano sempre lontano dal Sole.', 'As it nears the Sun its ice sublimates: the gas frees dust and forms a coma and two tails — a gas tail (blue, straight, pushed by the solar wind) and a dust tail (yellow, curved). The tails always point away from the Sun.'),
  },
  interstellar: {
    origin: L('Nato attorno a un’altra stella e scagliato via, forse da un incontro con un pianeta gigante: viaggia da milioni di anni nello spazio tra le stelle.', 'Born around another star and flung out, perhaps by an encounter with a giant planet: it has travelled for millions of years between the stars.'),
    principle: L('La sua orbita è un’iperbole (eccentricità maggiore di 1): ha troppa energia per restare legato al Sole. Passa una volta sola e non torna.', 'Its orbit is a hyperbola (eccentricity above 1): it has too much energy to stay bound to the Sun. It passes once and never returns.'),
  },
  probe: {
    origin: L('Costruita dall’uomo per andare dove noi non possiamo ancora andare di persona.', 'Built by humans to go where we cannot yet go in person.'),
    principle: L('Segue una traiettoria calcolata con le leggi di Keplero e di Newton, piegata da spinte e da incontri ravvicinati con i pianeti (fionda gravitazionale).', 'It follows a trajectory computed with Kepler’s and Newton’s laws, bent by thrusts and close planetary flybys (gravity assists).'),
  },
};

// ------------------------------------------------------------------------------------------ stelle
function parseSpect(sp) {
  if (!sp) return {};
  // prefissi vecchio stile: "dM5.5e" = nana, "sdM1" = subnana
  const pre = /^(sd|d)(?=[OBAFGKM])/.exec(sp.trim());
  if (pre) { const r = parseSpect(sp.trim().slice(pre[1].length)); return { ...r, lc: r.lc || (pre[1] === 'sd' ? 'VI' : 'V') }; }
  const m = /^([OBAFGKMLTDW])(\d(?:\.\d)?)?/.exec(sp.trim());
  const cls = m ? m[1] : null;
  const lc = /(Ia\+|Iab|Ia|Ib|III|II|IV|V|VI|VII|I)(?![A-Za-z])/.exec(sp.replace(/^[A-Z]\d(?:\.\d)?/, ''));
  return { cls, sub: m && m[2], lc: lc ? lc[1] : (sp[0] === 'D' ? 'D' : null) };
}
const LUM_TEXT = {
  V: { it: 'nana (sequenza principale)', en: 'dwarf (main sequence)' }, IV: { it: 'subgigante', en: 'subgiant' }, III: { it: 'gigante', en: 'giant' }, II: { it: 'gigante luminosa', en: 'bright giant' },
  I: { it: 'supergigante', en: 'supergiant' }, Ia: { it: 'supergigante luminosa', en: 'luminous supergiant' }, Iab: { it: 'supergigante', en: 'supergiant' }, Ib: { it: 'supergigante', en: 'supergiant' },
  'Ia+': { it: 'ipergigante', en: 'hypergiant' }, VI: { it: 'subnana', en: 'subdwarf' }, D: { it: 'nana bianca', en: 'white dwarf' },
};

function starCard(app, ent, b) {
  const st = app.stars;
  const i = ent.hyg;
  const f = st.data.f, o = i * 8;
  const row = ent.row || {};
  const ph = (b && b.phys) || app.catalog._starBody(i);
  const dpc = ph.dpc, dLy = dpc * PC / LY;
  const sp = parseSpect(row.spect);
  const clsTxt = sp.cls ? SPECT_CLASS[sp.cls] : null;
  const lumTxt = sp.lc ? LUM_TEXT[sp.lc] : null;
  const vkms = Math.hypot(f[o + 3], f[o + 4], f[o + 5]) * 977792;             // moto proprio spaziale rispetto al Sole, km/s
  const card = { kind: 'star', title: ent.name, facts: [], numbers: [], data: [], sources: [] };
  card.subtitle = both((l) => `${lumTxt ? lumTxt[l] + ' · ' : ''}${row.spect ? (l === 'it' ? 'tipo ' : 'type ') + row.spect : (l === 'it' ? 'Stella' : 'Star')}`);
  card.crumb = both((l) => `${l === 'it' ? 'Via Lattea' : 'Milky Way'}${row.con ? ' › ' + conName(row.con, l) : ''}`);
  card.facts.push({ v: both((l) => `${num(dLy, 3, l)} ${l === 'it' ? 'anni luce' : 'ly'}`), l: L('Distanza dal Sole', 'Distance from the Sun'), c: both((l) => `${num(dpc, 3, l)} pc`) });
  card.facts.push({ v: both((l) => `${num(ph.T, 3, l)} K`), l: L('Temperatura superficiale', 'Surface temperature'), c: times(ph.T / 5772, 'il Sole', 'the Sun', 2) });
  card.facts.push({ v: both((l) => `${num(ph.L, 3, l)} L☉`), l: L('Luminosità', 'Luminosity'), c: L('rispetto al Sole', 'relative to the Sun') });
  card.facts.push({ v: both((l) => `${num(ph.R, 3, l)} R☉`), l: L('Raggio (stimato)', 'Radius (estimated)'), c: both((l) => `${num(ph.R * 695700 / REARTH, 3, l)} × ${l === 'it' ? 'la Terra' : 'Earth'}`) });
  card.facts.push({ v: both((l) => `${num(row.mag ?? ph.mApp, 3, l)}`), l: L('Magnitudine apparente', 'Apparent magnitude'), c: L(ph.mApp < 6.5 ? 'visibile a occhio nudo' : 'serve un binocolo o un telescopio', ph.mApp < 6.5 ? 'visible to the naked eye' : 'needs binoculars or a telescope') });
  card.facts.push({ v: both((l) => `${num(ph.absmag, 3, l)}`), l: L('Magnitudine assoluta', 'Absolute magnitude'), c: L('luminosità a 10 parsec', 'brightness at 10 parsecs') });
  card.lead = both((l) => {
    const it = l === 'it';
    const cls = clsTxt ? clsTxt[l] : '';
    const where = row.con ? (it ? `nella costellazione ${conName(row.con, 'it')}` : `in the constellation ${conName(row.con, 'en')}`) : '';
    return it ? `Stella ${cls} a ${num(dLy, 3, 'it')} anni luce${where ? ', ' + where : ''}.` : `A ${cls} star ${num(dLy, 3, 'en')} light-years away${where ? ', ' + where : ''}.`;
  });
  // principio per classe di luminosità
  const lc = sp.lc;
  if (lc === 'V' || (!lc && sp.cls)) card.principle = L('Brilla perché nel nucleo fonde idrogeno in elio: è la fase più lunga della vita di una stella, la "sequenza principale". Più è massiccia, più brucia in fretta.', 'It shines because its core fuses hydrogen into helium: the longest phase of a star’s life, the “main sequence”. The more massive, the faster it burns.');
  else if (lc === 'III' || lc === 'II' || lc === 'IV') card.principle = L('Ha esaurito l’idrogeno al centro: il nucleo si è contratto e gli strati esterni si sono gonfiati e raffreddati, per questo la stella è molto più grande e luminosa di una nana della stessa massa.', 'It has run out of hydrogen at its centre: the core contracted and the outer layers swelled and cooled, which is why the star is much larger and brighter than a dwarf of the same mass.');
  else if (lc && lc.startsWith('I')) card.principle = L('Stella massiccia in una fase avanzata: luminosissima, gonfia, destinata a finire come supernova entro qualche milione di anni.', 'A massive star in an advanced phase: extremely luminous and swollen, destined to end as a supernova within a few million years.');
  else if (lc === 'D') card.principle = L('Il nucleo spento di una stella come il Sole: grande quanto la Terra ma con la massa di una stella. Si raffredda lentamente, per miliardi di anni.', 'The spent core of a Sun-like star: as large as the Earth but with a star’s mass. It cools slowly over billions of years.');
  card.numbers.push({ v: both((l) => `${num(vkms, 3, l)} km/s`), l: L('velocità rispetto al Sole', 'speed relative to the Sun'), c: L('moto proprio da catalogo', 'catalogue proper motion') });
  card.numbers.push({ v: both((l) => fmtSeconds(dpc * PC / C_KMS, l)), l: L('tempo che la sua luce impiega a raggiungerci', 'time its light takes to reach us'), c: null });
  // designazioni
  const des = [];
  if (row.hd) des.push('HD ' + row.hd); if (row.hip) des.push('HIP ' + row.hip); if (row.hr) des.push('HR ' + row.hr); if (row.gl) des.push(row.gl); if (row.flam && row.con) des.push(`${row.flam} ${conGen(row.con)}`);
  if (des.length) card.data.push({ l: L('Designazioni', 'Designations'), v: L(des.join(' · '), des.join(' · ')) });
  card.data.push({ l: L('Posizione (J2000)', 'Position (J2000)'), v: both((l) => { const v = A.vecToRaDec([f[o], f[o + 1], f[o + 2]]); return `AR ${num(v.ra / 15, 4, l)} h · Dec ${num(v.dec, 4, l)}°`; }) });
  // pianeti noti
  if (b && b.exoLink && app.catalog.exo) {
    const h = app.catalog.exo.hosts.get(b.exoLink);
    if (h) card.data.push({ l: L('Pianeti noti', 'Known planets'), v: L(h.planets.map((p) => p.pl_name).join(', '), h.planets.map((p) => p.pl_name).join(', ')) });
  }
  card.sources.push({ t: L('Catalogo HYG v4.1 (CC BY-SA 4.0)', 'HYG catalogue v4.1 (CC BY-SA 4.0)'), url: 'https://github.com/astronexus/HYG-Database' });
  return card;
}

// ------------------------------------------------------------------------------------------ sistemi con pianeti e esopianeti
// la distanza di un sistema in anni luce, pronta da scrivere («≈» se la misura è grossolana); null se nessuno l'ha misurata: mai «0 anni luce»
const distHost = (h) => (h.dist > 0 ? both((l) => `${h.distCirca ? '≈ ' : ''}${num(h.dist * PC / LY, h.distCirca ? 2 : 3, l)}`) : null);
const aParole = (t) => t.replace('≈', 'circa'), inWords = (t) => t.replace('≈', 'about');       // dentro una frase
const fonteDist = (h) => (h.distFonte ? [{ t: L(`Distanza: ${h.distFonte}`, `Distance: ${h.distFonte}`) }] : []);
function systemCard(app, ent) {
  const h = ent.host;
  const dT = distHost(h);
  const card = { kind: 'system', title: ent.name, facts: [], numbers: [], data: [], sources: [] };
  card.subtitle = both((l) => `${l === 'it' ? 'Sistema con' : 'System with'} ${h.planets.length} ${l === 'it' ? (h.planets.length === 1 ? 'pianeta noto' : 'pianeti noti') : (h.planets.length === 1 ? 'known planet' : 'known planets')}`);
  card.crumb = both((l) => `${l === 'it' ? 'Via Lattea' : 'Milky Way'}`);
  if (dT) card.facts.push({ v: both((l) => `${dT[l]} ${l === 'it' ? 'anni luce' : 'ly'}`), l: L('Distanza dal Sole', 'Distance from the Sun'), c: both((l) => `${h.distCirca ? '≈ ' : ''}${num(h.dist, h.distCirca ? 2 : 3, l)} pc`) });
  const s = h.star;
  if (s.teff) card.facts.push({ v: both((l) => `${num(s.teff, 3, l)} K`), l: L('Temperatura della stella', 'Star temperature'), c: times(s.teff / 5772, 'il Sole', 'the Sun', 2) });
  if (s.rad) card.facts.push({ v: both((l) => `${num(s.rad, 3, l)} R☉`), l: L('Raggio della stella', 'Star radius'), c: null });
  if (s.mass) card.facts.push({ v: both((l) => `${num(s.mass, 3, l)} M☉`), l: L('Massa della stella', 'Star mass'), c: null });
  if (s.age) card.facts.push({ v: both((l) => `${num(s.age, 3, l)} ${l === 'it' ? 'mld di anni' : 'Gyr'}`), l: L('Età', 'Age'), c: null });
  if (s.spect) card.data.push({ l: L('Tipo spettrale', 'Spectral type'), v: L(s.spect, s.spect) });
  card.lead = both((l) => l === 'it'
    ? `Una stella ${dT ? `a ${aParole(dT.it)} anni luce` : 'di cui non è ancora misurata la distanza'}, con ${h.planets.length} ${h.planets.length === 1 ? 'pianeta noto' : 'pianeti noti'}.`
    : `A star ${dT ? `${inWords(dT.en)} light-years away` : 'whose distance has not been measured yet'}, with ${h.planets.length} known ${h.planets.length === 1 ? 'planet' : 'planets'}.`);
  card.data.push({ l: L('Pianeti', 'Planets'), v: L(h.planets.map((p) => p.pl_name).join(', '), h.planets.map((p) => p.pl_name).join(', ')) });
  card.sources.push({ t: L('NASA Exoplanet Archive', 'NASA Exoplanet Archive'), url: 'https://exoplanetarchive.ipac.caltech.edu' }, ...fonteDist(h));
  return card;
}

const METHOD = {
  'Transit': { it: 'transito: il pianeta passa davanti alla sua stella e ne attenua per un istante la luce', en: 'transit: the planet crosses its star and briefly dims its light' },
  'Radial Velocity': { it: 'velocità radiale: la stella oscilla avanti e indietro, tirata dal pianeta, e lo spettro cambia colore a ritmo regolare', en: 'radial velocity: the star wobbles back and forth, pulled by the planet, and its spectrum shifts colour rhythmically' },
  'Microlensing': { it: 'microlensing: la gravità del sistema ingrandisce per qualche giorno la luce di una stella più lontana', en: 'microlensing: the system’s gravity magnifies the light of a more distant star for a few days' },
  'Imaging': { it: 'immagine diretta: il pianeta è stato fotografato, schermando la luce della stella', en: 'direct imaging: the planet was photographed, blocking out its star’s light' },
  'Transit Timing Variations': { it: 'variazioni dei tempi di transito: un altro pianeta anticipa o ritarda i transiti', en: 'transit timing variations: another planet makes the transits early or late' },
  'Eclipse Timing Variations': { it: 'variazioni dei tempi di eclisse', en: 'eclipse timing variations' },
  'Pulsar Timing': { it: 'cronometraggio di una pulsar: i suoi impulsi arrivano con un lieve anticipo o ritardo', en: 'pulsar timing: its pulses arrive slightly early or late' },
  'Astrometry': { it: 'astrometria: la posizione della stella oscilla leggermente nel cielo', en: 'astrometry: the star’s position wobbles slightly on the sky' },
  'Orbital Brightness Modulation': { it: 'modulazione della luce orbitale', en: 'orbital brightness modulation' },
  'Disk Kinematics': { it: 'cinematica del disco', en: 'disk kinematics' },
};

function classify(rE, period) {
  if (rE < 0.8) return L('mondo più piccolo della Terra', 'world smaller than Earth');
  if (rE < 1.25) return L('mondo di taglia terrestre', 'Earth-sized world');
  if (rE < 1.75) return L('super-Terra (probabilmente rocciosa)', 'super-Earth (probably rocky)');
  if (rE < 3.5) return L('mini-Nettuno (con un’atmosfera spessa)', 'mini-Neptune (with a thick atmosphere)');
  if (rE < 6) return L('mondo di tipo Nettuno', 'Neptune-like world');
  if (rE < 9) return period < 10 ? L('Saturno caldo', 'hot Saturn') : L('gigante gassoso, taglia Saturno', 'gas giant, Saturn-sized');
  return period < 10 ? L('Giove caldo', 'hot Jupiter') : L('gigante gassoso, taglia Giove', 'gas giant, Jupiter-sized');
}

function exoplanetCard(app, ent) {
  const p = ent.planet, h = ent.host;
  const ex = app.catalog.exo;
  const dT = distHost(h);
  const idx = h.planets.indexOf(p);
  const { a, P, est } = ex.orbitParams(p, h, idx);
  let rE = p.pl_rade, rEst = false;
  if (!rE && p.pl_bmasse) { rE = ex ? require_radius(p.pl_bmasse) : 2; rEst = true; }
  const card = { kind: 'exoplanet', title: ent.name, facts: [], numbers: [], data: [], sources: [] };
  const hn = hostDisp(h.name);
  const cls = rE ? classify(rE, P) : L('esopianeta', 'exoplanet');
  card.subtitle = both((l) => `${cls[l]} · ${hn[l]}`);
  card.crumb = both((l) => `${l === 'it' ? 'Via Lattea' : 'Milky Way'} › ${hn[l]}`);
  // fuori dai transiti il raggio dell'archivio non è misurato ma ricavato (dalla massa o dai modelli)
  const rCalc = !rEst && p.pl_rade && !/Transit/.test(p.discoverymethod || '');
  if (rE) card.facts.push({ v: both((l) => `${num(rE, 3, l)} R⊕`), l: L(`Raggio${rEst ? ' (stimato dalla massa)' : rCalc ? ' (stimato, non misurato)' : ''}`, `Radius${rEst ? ' (estimated from mass)' : rCalc ? ' (estimated, not measured)' : ''}`), c: times(rE / 11.2, 'Giove', 'Jupiter', 2) });
  if (p.pl_bmasse) card.facts.push({ v: both((l) => `${num(p.pl_bmasse, 3, l)} M⊕`), l: L(`Massa${p.pl_bmassprov && p.pl_bmassprov !== 'Mass' ? ' (minima, M·sin i)' : ''}`, `Mass${p.pl_bmassprov && p.pl_bmassprov !== 'Mass' ? ' (minimum, M·sin i)' : ''}`), c: times(p.pl_bmasse / 317.8, 'Giove', 'Jupiter', 2) });
  card.facts.push({ v: both((l) => fmtDuration(P, l)), l: L(`Durata dell’anno${p.pl_orbper ? '' : ' (stimata)'}`, `Length of the year${p.pl_orbper ? '' : ' (estimated)'}`), c: null });
  card.facts.push({ v: both((l) => `${num(a, 3, l)} ${l === 'it' ? 'UA' : 'AU'}`), l: L(`Distanza dalla stella${p.pl_orbsmax ? '' : ' (stimata)'}`, `Distance from the star${p.pl_orbsmax ? '' : ' (estimated)'}`), c: times(a, 'la Terra', 'Earth', 2) });
  if (p.pl_eqt) card.facts.push({ v: both((l) => `${num(p.pl_eqt, 3, l)} K`), l: L('Temperatura di equilibrio', 'Equilibrium temperature'), c: both((l) => `${num(p.pl_eqt - 273.15, 3, l)} °C`) });
  if (p.pl_insol) card.facts.push({ v: both((l) => `${num(p.pl_insol, 3, l)} S⊕`), l: L('Luce ricevuta dalla stella', 'Starlight received'), c: L('1 = come la Terra dal Sole', '1 = as Earth from the Sun') });
  if (dT) card.facts.push({ v: both((l) => `${dT[l]} ${l === 'it' ? 'anni luce' : 'ly'}`), l: L('Distanza da noi', 'Distance from us'), c: null });
  card.lead = both((l) => l === 'it' ? `${cls.it[0].toUpperCase() + cls.it.slice(1)} attorno a ${hn[l]}, ${dT ? `a ${aParole(dT.it)} anni luce` : 'a una distanza non ancora misurata'}.` : `${cls.en[0].toUpperCase() + cls.en.slice(1)} around ${hn[l]}, ${dT ? `${inWords(dT.en)} light-years away` : 'at a distance not measured yet'}.`);
  const m = METHOD[p.discoverymethod];
  if (m) card.principle = both((l) => (l === 'it' ? 'Scoperto con il metodo del ' : 'Found with the method of ') + m[l] + '.');
  card.story = both((l) => l === 'it'
    ? `Scoperto nel ${p.disc_year}${p.disc_facility ? ` da ${p.disc_facility}` : ''}.`
    : `Discovered in ${p.disc_year}${p.disc_facility ? ` by ${p.disc_facility}` : ''}.`);
  if (p.pl_insol && p.pl_insol > 0.32 && p.pl_insol < 1.5 && rE && rE < 2) {
    card.numbers.push({ v: L('zona temperata', 'temperate zone'), l: L('riceve una luce vicina a quella che la Terra riceve dal Sole: se avesse acqua e un’atmosfera adatta, potrebbe restare liquida. Non sappiamo se le abbia.', 'it receives light close to what Earth gets from the Sun: with water and a suitable atmosphere it could stay liquid. We do not know whether it has them.'), c: null });
  }
  if (est || rEst) card.data.push({ l: L('Nota', 'Note'), v: L('Alcuni valori orbitali o di raggio sono stimati (terza legge di Keplero, relazione massa–raggio) e nella scena l’orientamento dell’orbita è convenzionale.', 'Some orbital or radius values are estimated (Kepler’s third law, mass–radius relation), and the orbit orientation in the scene is conventional.') });
  if (p.pl_controv_flag) card.data.push({ l: L('Attenzione', 'Caution'), v: L('Esistenza controversa.', 'Existence disputed.') });
  card.sources.push({ t: L('NASA Exoplanet Archive', 'NASA Exoplanet Archive'), url: 'https://exoplanetarchive.ipac.caltech.edu' }, ...fonteDist(h));
  return card;
}
function require_radius(m) { if (m < 2) return Math.pow(m, 0.28); if (m < 130) return 0.93 * Math.pow(m, 0.59); return 11; }

// ------------------------------------------------------------------------------------------ cielo profondo
function deepCard(app, ent) {
  const d = ent.deep;
  const card = { kind: d.kind, title: d.name, facts: [], numbers: [], data: [], sources: [] };
  card.subtitle = ent.sub;
  card.crumb = d.id === 'localgroup' ? L('Universo vicino', 'Nearby universe') : d.kind === 'theory' ? L('Oltre l’orizzonte', 'Beyond the horizon') : d.far ? L('Universo osservabile', 'Observable universe') : d.kind === 'galaxy' ? L('Gruppo Locale', 'Local Group') : both((l) => l === 'it' ? 'Via Lattea' : 'Milky Way');
  const dLy = d.dLy ?? (d.dPc ? d.dPc * PC / LY : 0);
  if (dLy > 0) card.facts.push({ v: both((l) => dLy >= 1e6 ? fmtDist(dLy * LY, l) : `${num(dLy, 3, l)} ${l === 'it' ? 'anni luce' : 'ly'}`), l: L('Distanza dal Sole', 'Distance from the Sun'), c: null });
  if (d.sizeLy) card.facts.push({ v: both((l) => d.sizeLy >= 1e6 ? fmtDist(d.sizeLy * LY, l) : `${num(d.sizeLy, 3, l)} ${l === 'it' ? 'anni luce' : 'ly'}`), l: L('Dimensione', 'Size'), c: null });
  if (dLy > 0 && dLy < 5e8 && d.id !== 'piega') card.numbers.push({ v: both((l) => fmtSeconds(dLy * LY / C_KMS, l)), l: L('tempo che la sua luce impiega a raggiungerci', 'time its light takes to reach us'), c: null });
  card.lead = ent.sub;
  return card;
}
