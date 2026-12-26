// Il calendario del cielo: i prossimi eventi (fasi lunari, eclissi, pianeti, stagioni, stelle cadenti), calcolati qui sul telefono.
// Toccane uno: ti dice cosa succede, se si vede dal tuo luogo, e ti porta a guardarlo nel cielo del momento giusto.
import { el, DEG, TAU, clamp, vnorm, jdFromMs, msFromJd } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang } from './i18n.js';
import { pill } from './kit.js';
import { CITIES, cityPlace, wall, wallToJd, clock, dayFmt, tonightJd, hav } from './here.js';
import { windName } from './sky.js';
import * as SE from './skyevents.js';

const S = (it, en) => ({ it, en });
const T = (it, en) => (getLang() === 'it' ? it : en);
const jdNow = () => jdFromMs(Date.now());
const PL = { Mercury: S('Mercurio', 'Mercury'), Venus: S('Venere', 'Venus'), Mars: S('Marte', 'Mars'), Jupiter: S('Giove', 'Jupiter'), Saturn: S('Saturno', 'Saturn'), Uranus: S('Urano', 'Uranus'), Neptune: S('Nettuno', 'Neptune'), Moon: S('la Luna', 'the Moon') };
const plName = (b) => PL[b][getLang()] || PL[b].it;
const PLC = { Mercury: S('Mercurio', 'Mercury'), Venus: S('Venere', 'Venus'), Mars: S('Marte', 'Mars'), Jupiter: S('Giove', 'Jupiter'), Saturn: S('Saturno', 'Saturn'), Uranus: S('Urano', 'Uranus'), Neptune: S('Nettuno', 'Neptune'), Moon: S('Luna', 'Moon') };
const plCap = (b) => PLC[b][getLang()] || PLC[b].it;
const CON = {
  Boo: [S('dal Boote', 'from Boötes'), S('nel Boote', 'in Boötes')], Lyr: [S('dalla Lira', 'from Lyra'), S('nella Lira', 'in Lyra')], Aqr: [S('dall’Acquario', 'from Aquarius'), S('nell’Acquario', 'in Aquarius')],
  Per: [S('da Perseo', 'from Perseus'), S('in Perseo', 'in Perseus')], Dra: [S('dal Drago', 'from Draco'), S('nel Drago', 'in Draco')], Ori: [S('da Orione', 'from Orion'), S('in Orione', 'in Orion')],
  Tau: [S('dal Toro', 'from Taurus'), S('nel Toro', 'in Taurus')], Leo: [S('dal Leone', 'from Leo'), S('nel Leone', 'in Leo')], Gem: [S('dai Gemelli', 'from Gemini'), S('nei Gemelli', 'in Gemini')],
  UMi: [S('dall’Orsa Minore', 'from Ursa Minor'), S('nell’Orsa Minore', 'in Ursa Minor')],
};
const conFrom = (a) => CON[a][0][getLang()], conIn = (a) => CON[a][1][getLang()];
const PCOL = { Mercury: '#b9b3a8', Venus: '#f3dfa6', Mars: '#d8643f', Jupiter: '#d9b48a', Saturn: '#e8d39a', Uranus: '#9fe3e6', Neptune: '#6f8df0', Moon: '#f1ead6' };

// ------------------------------------------------------------------------------------- testi
const SHW = {
  QUA: { n: S('Quadrantidi', 'Quadrantids'), par: S('dall’asteroide 2003 EH1', 'asteroid 2003 EH1'), ety: S('Dal Quadrante Murale (Quadrans Muralis), una costellazione dell’Ottocento oggi soppressa: stava dove ora c’è il Boote.', 'From the Mural Quadrant (Quadrans Muralis), a 19th-century constellation no longer in use: it sat where Boötes is now.') },
  LYR: { n: S('Liridi', 'Lyrids'), par: S('dalla cometa Thatcher (C/1861 G1)', 'comet Thatcher (C/1861 G1)'), ety: S('Dalla Lira (Lyra): il radiante è vicino a Vega. Sono le meteore più antiche mai registrate: i cinesi le annotarono nel 687 a.C.', 'From Lyra, near the bright star Vega. They are the oldest meteors ever recorded: Chinese astronomers noted them in 687 BCE.') },
  ETA: { n: S('η-Aquaridi', 'η-Aquariids'), par: S('dalla cometa di Halley', 'Halley’s comet'), ety: S('Dall’Acquario, dalla stella eta (η). È polvere della cometa di Halley, la stessa delle Orionidi.', 'From Aquarius, near the star eta (η). It is dust from Halley’s comet, the same as the Orionids.') },
  PER: { n: S('Perseidi', 'Perseids'), par: S('dalla cometa Swift–Tuttle (109P)', 'comet Swift–Tuttle (109P)'), ety: S('Da Perseo, la costellazione da cui sembrano partire. In Italia sono le «lacrime di San Lorenzo», il 10 agosto.', 'From Perseus, the constellation they seem to come from. In Italy they are “Saint Lawrence’s tears”, on 10 August.') },
  DRA: { n: S('Draconidi', 'Draconids'), par: S('dalla cometa Giacobini–Zinner (21P)', 'comet Giacobini–Zinner (21P)'), ety: S('Dal Drago (Draco). Sono lente e quasi sempre scarse, ma ogni tanto ci sono vere tempeste.', 'From Draco, the Dragon. They are slow and usually scarce, but now and then there are real storms.') },
  ORI: { n: S('Orionidi', 'Orionids'), par: S('dalla cometa di Halley', 'Halley’s comet'), ety: S('Da Orione: il radiante è vicino alla sua clava. Polvere della cometa di Halley, come le η-Aquaridi di maggio.', 'From Orion: the radiant lies near his club. Dust from Halley’s comet, like May’s η-Aquariids.') },
  STA: { n: S('Tauridi del Sud', 'Southern Taurids'), par: S('dalla cometa Encke (2P)', 'comet Encke (2P)'), ety: S('Dal Toro (Taurus). Poche meteore ma spesso grandi e lente: i «bolidi», palle di fuoco.', 'From Taurus, the Bull. Few meteors but often big and slow: “fireballs”.') },
  NTA: { n: S('Tauridi del Nord', 'Northern Taurids'), par: S('dalla cometa Encke (2P)', 'comet Encke (2P)'), ety: S('Dal Toro (Taurus). Come le Tauridi del Sud: poche, ma con bolidi luminosi.', 'From Taurus, the Bull. Like the Southern Taurids: few, but with bright fireballs.') },
  LEO: { n: S('Leonidi', 'Leonids'), par: S('dalla cometa Tempel–Tuttle (55P)', 'comet Tempel–Tuttle (55P)'), ety: S('Dal Leone (Leo). Ogni 33 anni circa possono diventare tempeste di migliaia di meteore l’ora: l’ultima nel 2001.', 'From Leo, the Lion. Every ~33 years they can become storms of thousands an hour: the last was in 2001.') },
  GEM: { n: S('Geminidi', 'Geminids'), par: S('dall’asteroide 3200 Phaethon', 'asteroid 3200 Phaethon'), ety: S('Dai Gemelli (Gemini): il radiante è accanto a Castore. È l’unico grande sciame che nasce da un asteroide e non da una cometa.', 'From Gemini, the Twins: the radiant sits by Castor. It is the one great shower that comes from an asteroid, not a comet.') },
  URS: { n: S('Ursidi', 'Ursids'), par: S('dalla cometa Tuttle (8P)', 'comet Tuttle (8P)'), ety: S('Dall’Orsa Minore (Ursa Minor), vicino alla Stella Polare. Poche meteore, nel cuore dell’inverno.', 'From Ursa Minor, close to the Pole Star. Few meteors, in midwinter.') },
};
const MOONQ = [S('Luna nuova', 'New Moon'), S('Primo quarto', 'First quarter'), S('Luna piena', 'Full Moon'), S('Ultimo quarto', 'Last quarter')];

const pad2 = (n) => String(n).padStart(2, '0');
const lng = () => (getLang() === 'it' ? 'it-IT' : 'en-GB');
const num = (x, d = 1) => x.toLocaleString(lng(), { minimumFractionDigits: d, maximumFractionDigits: d });
const int = (x) => Math.round(x).toLocaleString(lng());
const durMin = (m) => { m = Math.round(m); return m >= 60 ? `${Math.floor(m / 60)} h ${pad2(m % 60)} min` : `${m} min`; };
const lightTime = (au) => durMin(au * 8.3167);

// ------------------------------------------------------------------------------------- disegni
// la Luna con la sua fase: angle = elongazione in gradi (0 nuova, 90 primo quarto, 180 piena, 270 ultimo quarto)
export function moonSvg(angle, size = 40, red = false) {
  const ph = ((angle % 360) + 360) % 360, p = ph > 180 ? 360 - ph : ph, tr = 16 * Math.abs(Math.cos(p * DEG)), sweep = p < 90 ? 0 : 1;
  const lit = red ? '#c4553a' : '#f3ecd2', dark = red ? '#3a1d1a' : '#2b3046';
  const path = p < 0.5 ? '' : `<path d="M20 4A16 16 0 0 1 20 36A${tr.toFixed(2)} 16 0 0 ${sweep} 20 4Z" fill="${lit}"/>`;
  const g = ph > 180 ? `<g transform="translate(40 0) scale(-1 1)">${path}</g>` : path;
  return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="${dark}" stroke="rgba(255,255,255,.28)" stroke-width="1"/>${g}</svg>`;
}
const planetDot = (n, cx, r) => `<circle cx="${cx}" cy="20" r="${r}" fill="${PCOL[n]}"/>${n === 'Jupiter' ? `<path d="M${cx - r + 1} ${20 - r / 3}h${2 * r - 2}M${cx - r + 1} ${20 + r / 2.4}h${2 * r - 2}" stroke="#a5784a" stroke-width="${r / 6}" opacity=".6"/>` : ''}${n === 'Saturn' ? `<ellipse cx="${cx}" cy="20" rx="${r * 1.7}" ry="${r * 0.5}" fill="none" stroke="#e8d39a" stroke-width="${r / 5}" transform="rotate(-18 ${cx} 20)"/>` : ''}`;
const planetSvg = (n, size = 38) => `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${planetDot(n, 20, n === 'Saturn' ? 8 : 11)}</svg>`;
const pairSvg = (a, b, size = 38) => `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${planetDot(a, 12, a === 'Moon' ? 8 : 6.5)}${planetDot(b, 29, b === 'Saturn' ? 6 : 7.5)}</svg>`;
const METEOR = '<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><path d="M31 7L11 27" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M31 7L21 17" stroke="#ffe9a8" stroke-width="3.2" stroke-linecap="round"/><path d="M33 18L25 26M22 9L16 15" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/><circle cx="31" cy="7" r="2.4" fill="#fff"/></svg>';
const SVGI = (k) => `<span class="cal-svg">${ICONS[k] || ''}</span>`;

// ------------------------------------------------------------------------------------- date
const tzOf = (p) => p.tz || undefined;
const fmtWhen = (jd, p, withYear) => { try { return new Intl.DateTimeFormat(lng(), { timeZone: tzOf(p), weekday: 'short', day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(msFromJd(jd))); } catch (e) { return ''; } };
const fmtDay = (jd, p) => { try { return new Intl.DateTimeFormat(lng(), { timeZone: tzOf(p), weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(msFromJd(jd))); } catch (e) { return ''; } };
const monthName = (jd, p) => { try { return new Intl.DateTimeFormat(lng(), { timeZone: tzOf(p), month: 'long', year: 'numeric' }).format(new Date(msFromJd(jd))); } catch (e) { return ''; } };
const ymOf = (jd, p) => { const w = wall(jd, p.tz); return w.year * 12 + w.month; };
const dayIdx = (jd, p) => { const w = wall(jd, p.tz); return Math.round(Date.UTC(w.year, w.month - 1, w.day) / 86400000); };
function relTime(jd, p) {
  try {
    const rtf = new Intl.RelativeTimeFormat(lng(), { numeric: 'auto' }), dd = dayIdx(jd, p) - dayIdx(jdNow(), p);
    if (Math.abs(dd) < 45) return rtf.format(dd, 'day');
    if (Math.abs(dd) < 700) return rtf.format(Math.round(dd / 30.44), 'month');
    return rtf.format(Math.round(dd / 365.25), 'year');
  } catch (e) { return ''; }
}
// cerca il momento in [a, b] che dà il punteggio più alto (−Infinity = vietato)
const best = (a, b, stepMin, score) => { let bj = null, bs = -Infinity; for (let j = a; j <= b + 1e-9; j += stepMin / 1440) { const s = score(j); if (s > bs) { bs = s; bj = j; } } return bj === null ? null : { jd: bj, s: bs }; };

// ------------------------------------------------------------------------------------- il calendario
export class Calendar {
  constructor(app) {
    this.app = app; this.cat = 'top'; this.days = { top: 365, all: 365, moon: 365, eclipse: 365 * 8, planet: 365, season: 365 * 2, meteor: 365 };
    this.cache = {}; this.panel = null; this.openEv = null;
    onLang(() => { if (this.panel) this.render(); });
  }
  get place() { return this.app.sky.home; }                  // il tuo luogo (non una meta di passaggio)

  // ----------------------------------------------------------------------------------- calcolo
  async ensure(cat) {
    const cats = cat === 'top' || cat === 'all' ? SE.CATS : [cat], from = this._from || (this._from = Math.floor(jdNow()) - 0.5);
    for (const c of cats) {
      const want = from + this.days[cat === 'top' ? 'all' : cat === 'all' ? 'all' : c];
      const have = this.cache[c] || (this.cache[c] = { to: from, ev: [] });
      if (have.to >= want - 1e-6) continue;
      const ev = await SE.computeEvents(have.to - 1e-6, want, [c], () => new Promise((r) => setTimeout(r, 0)));
      have.ev.push(...ev.filter((e) => e.jd >= have.to - 1e-6 && !have.ev.some((x) => x.id === e.id))); have.to = want;
    }
  }
  list() {
    const from = this._from, cat = this.cat, lim = from + this.days[cat], p = this.place;
    const cats = cat === 'top' || cat === 'all' ? SE.CATS : [cat];
    let ev = [];
    for (const c of cats) if (this.cache[c]) ev.push(...this.cache[c].ev);
    ev = ev.filter((e) => e.jd >= jdNow() - 2 / 24 && e.jd <= lim).sort((a, b) => a.jd - b.jd);
    // luna blu: la seconda piena dello stesso mese (nel fuso del luogo)
    let lastY = null;
    for (const e of this.cache.moon ? this.cache.moon.ev : []) if (e.type === 'phase' && e.q === 2) { const y = ymOf(e.jd, p); e.blue = lastY === y; lastY = y; e.super = e.dist < 361500; } else if (e.type === 'phase') { e.super = false; e.blue = false; }
    for (const e of ev) e.lvl = this.level(e);
    return cat === 'top' ? ev.filter((e) => e.lvl >= 2) : ev;
  }
  level(e) {
    const v = this.vis(e);
    switch (e.type) {
      case 'phase': return e.super || e.blue ? 3 : e.q === 2 ? 2 : 1;
      case 'lunar': { const b = e.kind === 'total' ? 3 : e.kind === 'partial' ? 2 : 1; return v && v.ok === 'no' ? Math.min(b, 1) : b; }
      case 'solar': return v && v.ok === 'yes' ? 3 : e.kind === 'partial' ? 1 : 2;
      case 'opposition': return ['Mars', 'Jupiter', 'Saturn'].includes(e.body) ? 3 : 1;
      case 'elong': return e.body === 'Venus' ? 3 : 2;
      case 'peakmag': return 2;
      case 'conj': return e.a === 'Moon' ? (e.sep < 0.9 ? 3 : e.sep < 2.5 && (e.b === 'Venus' || e.b === 'Jupiter') ? 2 : 1) : (e.sep < 1 ? 3 : 2);
      case 'season': return 2;
      case 'apsis': return 1;
      case 'shower': { const big = SE.showerOf(e.sh).zhr >= 50; return e.moon < 0.5 ? (big ? 3 : 2) : (big ? 2 : 1); }
    }
    return 1;
  }
  // visibile dal luogo scelto? (solo eclissi)
  vis(e) {
    if (e.type !== 'lunar' && e.type !== 'solar') return null;
    const p = this.place, k = `${p.lat.toFixed(2)},${p.lon.toFixed(2)}`;
    if (e._vk === k) return e._v;
    let v = null;
    try {
      if (e.type === 'lunar') { const l = SE.localLunar(e, p); v = { ok: l.all ? 'yes' : l.any ? 'part' : 'no', l }; }
      else { const l = SE.localSolar(e, p); v = { ok: !l ? 'no' : l.alt > 0 ? 'yes' : 'no', l }; }
    } catch (x) { v = null; }
    e._vk = k; e._v = v; return v;
  }

  // ----------------------------------------------------------------------------------- testi di un evento
  info(e) {
    const p = this.place, it = getLang() === 'it', south = p.lat < 0;
    const r = { title: '', sub: '', body: [], ety: '', warn: '', icon: '', hue: 215, badge: null };
    switch (e.type) {
      case 'phase': {
        const q = MOONQ[e.q]; r.title = q[getLang()]; r.hue = 225;
        r.icon = moonSvg([0, 90, 180, 270][e.q], 40);
        if (e.q === 2 && e.super) r.title += T(' · superluna', ' · supermoon');
        if (e.q === 2 && e.blue) r.title += T(' · luna blu', ' · blue moon');
        r.body.push([T('Il Sole e la Luna sono dalla stessa parte: la Luna ci mostra la faccia in ombra e non si vede. È la notte più buia del mese: la migliore per le stelle e per la Via Lattea.', 'The Sun and Moon are on the same side: the Moon shows us its dark face and cannot be seen. It is the darkest night of the month: the best one for stars and the Milky Way.'),
          T('Prima del primo quarto la Luna è «crescente»: ogni sera sorge un po’ più tardi e si illumina un po’ di più. Qui è mezza Luna: vista di lato, la linea tra luce e ombra (il terminatore) mostra i crateri con ombre lunghe: ottima per un binocolo.', 'The Moon is “waxing”: each evening it rises a little later and grows brighter. It is a half Moon: seen from the side, the line between light and shadow (the terminator) shows craters with long shadows: great with binoculars.'),
          T('La Luna è opposta al Sole: sorge al tramonto e tramonta all’alba, tutta illuminata. La sua luce cancella le stelle più deboli e le meteore.', 'The Moon is opposite the Sun: it rises at sunset and sets at dawn, fully lit. Its light washes out the fainter stars and meteors.'),
          T('Luna «calante»: l’altra metà del disco è illuminata. Sorge verso mezzanotte e la vedi alta al mattino.', 'The “waning” Moon: the other half of the disc is lit. It rises around midnight and stands high in the morning.')][e.q]);
        if (e.q === 2 && e.dist) r.body.push(T(`Distanza dalla Terra: ${int(e.dist)} km (la media è 384 400).`, `Distance from Earth: ${int(e.dist)} km (the mean is 384,400).`));
        if (e.q === 2 && e.super) r.body.push(T('Superluna: è piena mentre è vicina al perigeo, così appare fino al 14 % più grande e al 30 % più luminosa di una piena all’apogeo. A occhio la differenza è sottile: il nome lo coniò un astrologo, Richard Nolle, nel 1979.', 'Supermoon: it is full while near perigee, so it looks up to 14% bigger and 30% brighter than a full Moon at apogee. By eye the difference is subtle: the name was coined by an astrologer, Richard Nolle, in 1979.'));
        if (e.q === 2 && e.blue) r.body.push(T('Luna blu: la seconda piena dello stesso mese, ogni 2,7 anni circa. Non è azzurra: «una volta ogni luna blu» vuol dire «quasi mai».', 'Blue moon: the second full Moon in a calendar month, about every 2.7 years. It is not blue: “once in a blue moon” means “almost never”.'));
        r.ety = [T('novilunio: dal latino novus «nuovo» + luna. «Luna» viene da una radice che significa «luce, brillare»: la luminosa.', 'new moon: Latin novus “new” + luna. “Luna” comes from a root meaning “light, to shine”: the bright one.'),
          T('Il «quarto» non è un quarto di disco (vedi mezza Luna!): è un quarto del mese lunare, cioè del ciclo di 29,5 giorni.', 'The “quarter” is not a quarter of the disc (you see half!): it is a quarter of the lunar month, the 29.5-day cycle.'),
          T('plenilunio: dal latino plenus «pieno» + luna.', 'plenilunio (full moon): Latin plenus “full” + luna.'),
          T('Ultimo quarto: l’ultimo dei quattro quarti del mese lunare, prima della luna nuova.', 'Last quarter: the last of the lunar month’s four quarters, before the new Moon.')][e.q];
        if (e.q === 2 && e.super) r.ety += T(' perigeo: dal greco peri «vicino» + gê «Terra»; apogeo: apo «lontano da» + gê.', ' perigee: Greek peri “near” + gê “Earth”; apogee: apo “away from” + gê.');
        r.badge = e.super ? T('superluna', 'supermoon') : e.blue ? T('luna blu', 'blue moon') : null;
        break;
      }
      case 'lunar': {
        const k = e.kind, v = this.vis(e); r.hue = 8; r.icon = moonSvg(180, 40, k !== 'penumbral');
        r.title = k === 'total' ? T('Eclissi totale di Luna', 'Total lunar eclipse') : k === 'partial' ? T('Eclissi parziale di Luna', 'Partial lunar eclipse') : T('Eclissi di Luna di penombra', 'Penumbral lunar eclipse');
        r.body.push(k === 'total' ? T(`La Luna entra nell’ombra della Terra e, invece di spegnersi, diventa color rame: è la luce rossa di tutti i tramonti del mondo, filtrata dall’atmosfera, che arriva fin lì. Totalità: ${durMin(2 * e.sdTot)}; fase parziale: ${durMin(2 * e.sdPart)}.`, `The Moon enters Earth’s shadow and, instead of vanishing, turns copper: it is the red light of every sunset on Earth, filtered by the atmosphere, reaching it. Totality: ${durMin(2 * e.sdTot)}; partial phase: ${durMin(2 * e.sdPart)}.`)
          : k === 'partial' ? T(`Una parte della Luna scivola nell’ombra della Terra e sembra morsa. Al massimo ne è oscurato il ${Math.round(e.obsc * 100)} %; la fase parziale dura ${durMin(2 * e.sdPart)}.`, `Part of the Moon slides into Earth’s shadow and looks bitten. At most ${Math.round(e.obsc * 100)}% is darkened; the partial phase lasts ${durMin(2 * e.sdPart)}.`)
          : T(`La Luna attraversa solo la penombra della Terra: un lieve ingrigimento, quasi impercettibile a occhio nudo (la fase dura ${durMin(2 * e.sdPen)}).`, `The Moon crosses only Earth’s penumbra: a faint greying, nearly impossible to notice by eye (the phase lasts ${durMin(2 * e.sdPen)}).`));
        r.body.push(T('Si vede da tutta la metà di Terra dove è notte, ed è sicura da guardare a occhio nudo, col binocolo o col telescopio.', 'It is seen from the whole night half of the Earth, and it is safe to watch with the naked eye, binoculars or a telescope.'));
        r.ety = T('eclissi: dal greco ékleipsis «abbandono, mancanza» (ek-leípein, «lasciare, venir meno»): il Sole o la Luna «vengono a mancare». Penombra: dal latino paene «quasi» + umbra.', 'eclipse: Greek ékleipsis “abandonment, failing” (ek-leípein, “to leave, to fail”): the Sun or Moon “fails”. Penumbra: Latin paene “almost” + umbra “shadow”.');
        if (v) { const l = v.l; r.vis = v.ok === 'yes' ? T(`Da ${this._pn()} si vede tutta: la Luna è a ${Math.round(l.peak)}° al massimo.`, `From ${this._pn()} you see all of it: the Moon is ${Math.round(l.peak)}° up at maximum.`) : v.ok === 'part' ? T(`Da ${this._pn()} si vede solo in parte: la Luna ${l.begin < 0 ? 'sorge' : 'tramonta'} durante l’eclissi.`, `From ${this._pn()} you see only part of it: the Moon ${l.begin < 0 ? 'rises' : 'sets'} during the eclipse.`) : T(`Da ${this._pn()} non si vede: la Luna è sotto l’orizzonte. Tocca «Guarda il cielo» e ti porto dove si vede.`, `From ${this._pn()} you cannot see it: the Moon is below the horizon. Tap “See the sky” and I will take you where it is visible.`); r.badge = v.ok; }
        break;
      }
      case 'solar': {
        const k = e.kind, v = this.vis(e); r.hue = 28; r.icon = `<span class="cal-svg">${ICONS.eclipse}</span>`;
        r.title = k === 'total' ? T('Eclissi totale di Sole', 'Total solar eclipse') : k === 'annular' ? T('Eclissi anulare di Sole', 'Annular solar eclipse') : T('Eclissi parziale di Sole', 'Partial solar eclipse');
        r.body.push(k === 'total' ? T('La Luna copre del tutto il Sole: per pochi minuti, lungo una striscia stretta di Terra, il giorno diventa crepuscolo, compaiono stelle e pianeti e intorno al disco nero si apre la corona del Sole. Fuori dalla striscia si vede parziale.', 'The Moon covers the Sun completely: for a few minutes, along a narrow strip of Earth, day turns to dusk, stars and planets appear and the Sun’s corona opens around the black disc. Outside the strip it looks partial.')
          : k === 'annular' ? T('La Luna è un po’ troppo lontana per coprire tutto il Sole: resta un anello di fuoco. Lungo una striscia stretta di Terra si vede anulare; altrove è parziale.', 'The Moon is a bit too far away to cover the whole Sun: a ring of fire remains. Along a narrow strip of Earth it looks annular; elsewhere it is partial.')
          : T('La Luna copre solo una parte del Sole, che sembra morsicato. È visibile da una regione della Terra, ma da nessun luogo è totale.', 'The Moon covers only part of the Sun, which looks bitten. It is visible from one region of Earth, but total from nowhere.'));
        if (e.lat !== undefined && isFinite(e.lat)) r.body.push(T(`Il punto del massimo è a ${num(Math.abs(e.lat))}° ${e.lat >= 0 ? 'N' : 'S'}, ${num(Math.abs(e.lon))}° ${e.lon >= 0 ? 'E' : 'O'}.`, `The point of greatest eclipse is at ${num(Math.abs(e.lat))}° ${e.lat >= 0 ? 'N' : 'S'}, ${num(Math.abs(e.lon))}° ${e.lon >= 0 ? 'E' : 'W'}.`));
        r.warn = T('Non guardare mai il Sole senza filtri certificati (norma ISO 12312-2): nemmeno durante un’eclissi parziale. Gli occhiali da sole non bastano.', 'Never look at the Sun without certified filters (ISO 12312-2): not even during a partial eclipse. Sunglasses are not enough.');
        r.ety = T('anulare: dal latino anulus «anello». Corona: dal greco korónē «ghirlanda, cosa curva».', 'annular: Latin anulus “ring”. Corona: Greek korónē “garland, something curved”.');
        if (v) { const l = v.l; r.vis = !l ? T(`Da ${this._pn()} non si vede.`, `From ${this._pn()} you cannot see it.`) : l.alt <= 0 ? T(`Da ${this._pn()} il Sole è sotto l’orizzonte al massimo: non si vede (o solo il finale).`, `From ${this._pn()} the Sun is below the horizon at maximum: you cannot see it (or only the end).`) : T(`Da ${this._pn()}: ${l.kind === 'total' ? 'TOTALE' : l.kind === 'annular' ? 'anulare' : 'parziale'} (copertura ${Math.round(l.obsc * 100)} %), massimo alle ${clock(l.peak, p.tz)} con il Sole a ${Math.round(l.alt)}°.`, `From ${this._pn()}: ${l.kind === 'total' ? 'TOTAL' : l.kind}, ${Math.round(l.obsc * 100)}% covered, maximum at ${clock(l.peak, p.tz)} with the Sun ${Math.round(l.alt)}° high.`); r.badge = v.ok; }
        break;
      }
      case 'season': {
        const nm = [[T('Equinozio di primavera', 'Spring equinox'), T('Solstizio d’estate', 'Summer solstice'), T('Equinozio d’autunno', 'Autumn equinox'), T('Solstizio d’inverno', 'Winter solstice')],
          [T('Equinozio d’autunno', 'Autumn equinox'), T('Solstizio d’inverno', 'Winter solstice'), T('Equinozio di primavera', 'Spring equinox'), T('Solstizio d’estate', 'Summer solstice')]][south ? 1 : 0];
        r.title = nm[e.k]; r.hue = 140; r.icon = SVGI(e.k % 2 === 0 ? 'globe' : 'sun');
        r.body.push(e.k % 2 === 0 ? T('Il Sole attraversa l’equatore celeste: giorno e notte durano quasi uguale su tutta la Terra. Quel giorno il Sole sorge esattamente a est e tramonta a ovest.', 'The Sun crosses the celestial equator: day and night last almost the same everywhere on Earth. That day the Sun rises exactly in the east and sets in the west.')
          : (e.k === 1) !== south ? T('Il Sole raggiunge il punto più a nord del suo percorso: è il giorno più lungo e la notte più corta dell’anno, per chi vive a nord dell’equatore. Dopo, le giornate cominciano ad accorciarsi.', 'The Sun reaches the northernmost point of its path: the longest day and shortest night of the year, for those north of the equator. After this, days start to shorten.')
          : T('Il Sole raggiunge il punto più a sud del suo percorso: è il giorno più corto e la notte più lunga, per chi vive a nord dell’equatore. Dopo, le giornate tornano ad allungarsi.', 'The Sun reaches the southernmost point of its path: the shortest day and longest night, for those north of the equator. After this, days lengthen again.'));
        r.body.push(T('Le stagioni non dipendono dalla distanza dal Sole, ma dall’inclinazione dell’asse terrestre (23,4°).', 'The seasons do not come from the distance to the Sun, but from the tilt of Earth’s axis (23.4°).'));
        r.ety = e.k % 2 === 0 ? T('equinozio: dal latino aequus «uguale» + nox «notte».', 'equinox: Latin aequus “equal” + nox “night”.') : T('solstizio: dal latino sol «Sole» + sistere «fermarsi»: il Sole sembra fermarsi, prima di tornare indietro.', 'solstice: Latin sol “Sun” + sistere “to stand still”: the Sun seems to stop before turning back.');
        break;
      }
      case 'apsis': {
        r.title = e.peri ? T('La Terra al perielio', 'Earth at perihelion') : T('La Terra all’afelio', 'Earth at aphelion'); r.hue = 150; r.icon = SVGI('orbit');
        r.body.push(e.peri ? T(`La Terra è nel punto più vicino al Sole: ${int(e.km / 1e3)} mila km. Eppure da noi è inverno: le stagioni non dipendono dalla distanza.`, `Earth is at its closest to the Sun: ${int(e.km / 1e3)} thousand km. Yet it is winter in the north: seasons do not depend on distance.`)
          : T(`La Terra è nel punto più lontano dal Sole: ${int(e.km / 1e3)} mila km. Da noi è piena estate: le stagioni non dipendono dalla distanza.`, `Earth is at its farthest from the Sun: ${int(e.km / 1e3)} thousand km. It is high summer in the north: seasons do not depend on distance.`));
        r.ety = e.peri ? T('perielio: dal greco peri «vicino» + hélios «Sole».', 'perihelion: Greek peri “near” + hélios “Sun”.') : T('afelio: dal greco apó «lontano da» + hélios «Sole».', 'aphelion: Greek apó “away from” + hélios “Sun”.');
        break;
      }
      case 'opposition': {
        const b = e.body, nm = plCap(b); r.hue = 38; r.icon = planetSvg(b); r.title = T(`${nm} all’opposizione`, `${nm} at opposition`);
        r.body.push(T(`La Terra passa tra il Sole e ${nm}: il pianeta è alla distanza minima dell’anno (${num(e.dist, 2)} UA, la sua luce impiega ${lightTime(e.dist)}), tutto illuminato. Sorge al tramonto, è alto a mezzanotte e tramonta all’alba: visibile tutta la notte. Magnitudine ${num(e.mag)}.`, `Earth passes between the Sun and ${nm}: the planet is at its closest this year (${num(e.dist, 2)} AU, its light takes ${lightTime(e.dist)}), fully lit. It rises at sunset, is high at midnight and sets at dawn: visible all night. Magnitude ${num(e.mag)}.`));
        if (b === 'Uranus' || b === 'Neptune') r.body.push(b === 'Uranus' ? T('Urano è al limite della vista in un cielo molto buio; con un binocolo si trova.', 'Uranus is at the edge of naked-eye visibility in a very dark sky; binoculars will find it.') : T('Nettuno si vede solo con un telescopio.', 'Neptune needs a telescope.'));
        r.ety = T('opposizione: dal latino oppositio «il porsi di fronte»: il pianeta sta dalla parte opposta al Sole.', 'opposition: Latin oppositio “placing against”: the planet sits opposite the Sun.');
        break;
      }
      case 'elong': {
        const b = e.body, nm = plCap(b), ev = e.vis === 'evening'; r.hue = 38; r.icon = planetSvg(b);
        r.title = T(`${nm}: massima elongazione ${ev ? 'serale' : 'mattutina'}`, `${nm}: greatest ${ev ? 'evening' : 'morning'} elongation`);
        r.body.push(T(`${nm} si allontana al massimo dal Sole nel cielo (${num(e.deg, 0)}°): è il momento migliore per vederlo, ${ev ? 'basso a ovest, dopo il tramonto' : 'basso a est, prima dell’alba'}.`, `${nm} swings as far from the Sun as it ever gets (${num(e.deg, 0)}°): the best time to spot it, ${ev ? 'low in the west, after sunset' : 'low in the east, before dawn'}.`));
        if (b === 'Venus') r.body.push(T('Venere è la «stella della sera» (Vespero) o «del mattino» (Lucifero): non è una stella ma il pianeta più luminoso.', 'Venus is the “evening star” (Hesperus) or “morning star” (Lucifer): not a star, but the brightest planet.'));
        r.ety = T('elongazione: dal latino elongare «allontanare, allungare». ' + (b === 'Venus' ? 'Vespero: dal greco hésperos «sera»; Lucifero: dal latino lux «luce» + ferre «portare».' : ''), 'elongation: Latin elongare “to lengthen, move away”. ' + (b === 'Venus' ? 'Hesperus: Greek hésperos “evening”; Lucifer: Latin lux “light” + ferre “to carry”.' : ''));
        break;
      }
      case 'peakmag': {
        r.title = T('Venere al massimo splendore', 'Venus at peak brightness'); r.hue = 38; r.icon = planetSvg('Venus');
        r.body.push(T(`Venere raggiunge la magnitudine ${num(e.mag)}: più luminosa di ogni stella, visibile ${e.vis === 'evening' ? 'dopo il tramonto' : 'prima dell’alba'} e perfino di giorno, se sai dove guardare.`, `Venus reaches magnitude ${num(e.mag)}: brighter than any star, visible ${e.vis === 'evening' ? 'after sunset' : 'before dawn'} and even in daylight if you know where to look.`));
        r.ety = T('magnitudine: dal latino magnitudo «grandezza»: i greci classificarono le stelle dalla prima (la più luminosa) alla sesta grandezza.', 'magnitude: Latin magnitudo “greatness”: the Greeks ranked stars from first (brightest) to sixth magnitude.');
        break;
      }
      case 'conj': {
        const moon = e.a === 'Moon', nb = plCap(e.b), na = plCap(e.a); r.hue = 38; r.icon = pairSvg(e.a, e.b);
        r.title = moon ? T(`Luna vicina a ${nb}`, `Moon near ${nb}`) : T(`${na} e ${nb} vicini`, `${na} and ${nb} close together`);
        r.body.push(moon ? T(`La Luna passa a ${num(e.sep)}° da ${nb} (circa ${num(e.sep / 0.52)} diametri lunari), ${e.vis === 'evening' ? 'nel cielo della sera' : 'nel cielo del mattino'}.`, `The Moon passes ${num(e.sep)}° from ${nb} (about ${num(e.sep / 0.52)} Moon diameters), ${e.vis === 'evening' ? 'in the evening sky' : 'in the morning sky'}.`)
          : T(`${na} e ${nb} si avvicinano fino a ${num(e.sep)}° ${e.sep < 0.52 ? '(meno del diametro della Luna piena)' : ''}, ${e.vis === 'evening' ? 'nel cielo della sera' : 'nel cielo del mattino'}.`, `${na} and ${nb} come within ${num(e.sep)}° ${e.sep < 0.52 ? '(less than the diameter of a full Moon)' : ''}, ${e.vis === 'evening' ? 'in the evening sky' : 'in the morning sky'}.`));
        r.body.push(moon ? T(`Sembrano vicini solo per prospettiva: la Luna è a 380 000 km, ${nb} a centinaia di milioni.`, `They look close only by perspective: the Moon is 380,000 km away, ${nb} hundreds of millions.`) : T('Sembrano vicini solo per prospettiva: tra loro ci sono milioni di chilometri.', 'They look close only by perspective: millions of kilometres lie between them.'));
        if (moon && e.sep < 0.9) r.body.push(T('Da alcune zone della Terra la Luna potrebbe passare davanti al pianeta e nasconderlo: un’occultazione.', 'From some parts of the Earth the Moon may pass in front of the planet and hide it: an occultation.'));
        r.ety = T('congiunzione: dal latino coniunctio, da con- «insieme» + iungere «unire» (lo stesso «giogo» dei buoi). Occultazione: da occultare «nascondere».', 'conjunction: Latin coniunctio, from con- “together” + iungere “to join” (the same “yoke” as oxen). Occultation: from occultare “to hide”.');
        break;
      }
      case 'shower': {
        const s = SE.showerOf(e.sh), d = SHW[e.sh]; r.hue = 275; r.icon = METEOR; r.title = T(d.n.it, d.n.en);
        const rate = e.moon < 0.3 ? T('Luna quasi assente: cielo buio, condizioni ottime.', 'Hardly any Moon: a dark sky, excellent conditions.') : e.moon < 0.65 ? T(`Luna illuminata al ${Math.round(e.moon * 100)} %: condizioni discrete, cerca di tenerla alle spalle.`, `Moon ${Math.round(e.moon * 100)}% lit: so-so conditions, keep it behind you.`) : T(`Luna illuminata al ${Math.round(e.moon * 100)} %: disturba molto, vedrai solo le meteore più luminose.`, `Moon ${Math.round(e.moon * 100)}% lit: it will spoil the sky, you will see only the brightest meteors.`);
        r.body.push(T(`Picco delle ${d.n.it}: fino a ${s.zhr} meteore l’ora con cielo perfetto, che sembrano uscire ${conFrom(s.con)} (il radiante). Entrano nell’atmosfera a ${s.v} km/s: sono granelli di polvere lasciati ${d.par.it}.`, `The ${d.n.en} peak: up to ${s.zhr} meteors an hour in a perfect sky, seeming to come ${conFrom(s.con)} (the radiant). They hit the atmosphere at ${s.v} km/s: grains of dust left by ${d.par.en}.`), rate,
          T('Non serve niente: lontano dalle luci, sdraiati, aspetta 20 minuti che gli occhi si abituino e guarda in alto, non verso il radiante. Il meglio è dopo mezzanotte.', 'You need nothing: away from lights, lie back, wait 20 minutes for your eyes to adapt and look up, not at the radiant. The best part is after midnight.'));
        r.ety = T(`${d.n.it}: ${d.ety.it} Meteora: dal greco metéōros «sospeso in alto».`, `${d.n.en}: ${d.ety.en} Meteor: Greek metéōros “raised high”.`);
        r.badge = e.moon < 0.3 ? 'dark' : e.moon < 0.65 ? 'mid' : 'moon';
        break;
      }
    }
    return r;
  }
  _pn() { const p = this.place; return p.name[getLang()] || p.name.it; }

  // ----------------------------------------------------------------------------------- dove e quando guardare
  // il piano per «Guarda il cielo»: {place, jd, dir, fit, find, note, az, alt}
  plan(e, la) {
    const p0 = this.place, it = getLang() === 'it', south = p0.lat < 0;
    const alt = (n, j, p = p0) => SE.altAzOf(n, j, p).alt / DEG, sunA = (j, p = p0) => SE.sunAltOf(j, p) / DEG;
    const wd = (n, j, p = p0) => windName(SE.altAzOf(n, j, p).az);
    const pnm = (p) => p.name[getLang()] || p.name.it;
    const night = (j0, step, score, p = p0, span = 0.6) => best(j0 - span, j0 + span, step, score);
    // una città da cui si vede: dove `score` è massimo (preferendo le più vicine a p0)
    const cityFor = (score, minScore) => {
      let b = null; for (const c of CITIES) { const pl = cityPlace(c), s = score(pl); if (s < minScore) continue; const d = hav(p0.lat, p0.lon, c[2], c[3]); if (!b || d < b.d) b = { pl, d, s }; }
      if (!b) for (const c of CITIES) { const pl = cityPlace(c), s = score(pl); if (!b || s > b.s) b = { pl, s, d: 0 }; }
      return b ? b.pl : null;
    };
    switch (e.type) {
      case 'phase': {
        if (e.q === 0) {
          const r = night(e.jd, 30, (j) => (sunA(j) < -14 ? -Math.abs(j - e.jd) : -Infinity), p0, 0.7), jd = r ? r.jd : e.jd;
          return { jd, az: south ? 0 : Math.PI, alt: 0.95, note: T('Luna nuova: la Luna è vicina al Sole e non si vede. È la notte più buia del mese: guarda quante stelle in più.', 'New Moon: the Moon sits close to the Sun and cannot be seen. It is the darkest night of the month: look how many more stars there are.') };
        }
        const r = night(e.jd, 20, (j) => (sunA(j) < -3 && alt('Moon', j) >= 12 ? -Math.abs(j - e.jd) : -Infinity), p0, 0.8) || night(e.jd, 20, (j) => (alt('Moon', j) >= 8 ? -Math.abs(j - e.jd) : -Infinity), p0, 0.6), jd = r ? r.jd : e.jd, a = alt('Moon', jd);
        return { jd, dir: SE.topoDir('Moon', jd, p0), fit: 0.075, segue: 'moon', note: a >= 8 ? T(`${MOONQ[e.q].it}: alle ${clock(jd, p0.tz)} la Luna è a ${Math.round(a)}° verso ${wd('Moon', jd)}.`, `${MOONQ[e.q].en}: at ${clock(jd, p0.tz)} the Moon is ${Math.round(a)}° up towards ${wd('Moon', jd)}.`) : T(`${MOONQ[e.q].it}: in quel momento da qui la Luna è sotto l’orizzonte.`, `${MOONQ[e.q].en}: at that moment the Moon is below the horizon from here.`) };
      }
      case 'lunar': {
        const half = (e.kind === 'penumbral' ? e.sdPen : e.sdPart) / 1440;
        let place = p0, r = best(e.jd - half, e.jd + half, 10, (j) => alt('Moon', j, p0) - Math.abs(j - e.jd) * 20);
        let a = r ? alt('Moon', r.jd, p0) : -90, jd = r ? r.jd : e.jd, moved = false;
        if (a < 4) { const pl = cityFor((q) => alt('Moon', e.jd, q), 25); if (pl) { place = pl; jd = e.jd; a = alt('Moon', jd, pl); moved = true; } }
        const name = this.info(e).title;
        return { place: moved ? place : undefined, jd, dir: SE.topoDir('Moon', jd, place), fit: 0.02, segue: 'moon', note: moved ? T(`${name}: da ${pnm(p0)} non si vede. Ti porto a ${pnm(place)}, dove alle ${clock(jd, place.tz)} la Luna è a ${Math.round(a)}°.`, `${name}: it isn’t visible from ${pnm(p0)}. Taking you to ${pnm(place)}, where at ${clock(jd, place.tz)} the Moon is ${Math.round(a)}° up.`) : T(`${name}: massimo alle ${clock(jd, place.tz)}, la Luna è a ${Math.round(a)}° verso ${wd('Moon', jd)}.`, `${name}: maximum at ${clock(jd, place.tz)}, the Moon is ${Math.round(a)}° up towards ${wd('Moon', jd)}.`) };
      }
      case 'solar': {
        const l = SE.localSolar(e, p0), name = this.info(e).title;
        if (!la && l && l.alt > 2) { const jd = l.peak; return { jd, dir: SE.geoDir('Sun', jd), fit: 0.013, segue: 'sun', note: T(`${name}: da ${pnm(p0)} il massimo è alle ${clock(jd, p0.tz)}, ${l.kind === 'total' ? 'totale' : l.kind === 'annular' ? 'anulare' : 'parziale'} (copertura ${Math.round(l.obsc * 100)} %). Non guardare il Sole senza filtri certificati!`, `${name}: from ${pnm(p0)} the maximum is at ${clock(jd, p0.tz)}, ${l.kind} at ${Math.round(l.obsc * 100)}%. Never look at the Sun without certified filters!`) }; }
        let place = null;
        if (e.lat !== undefined && isFinite(e.lat)) place = { lat: e.lat, lon: e.lon, name: { it: 'Punto di massima eclissi', en: 'Point of greatest eclipse' }, tz: 'UTC' };
        else place = cityFor((q) => { const x = SE.localSolar(e, q); return x && x.alt > 5 ? x.obsc : -1; }, 0.2);
        if (!place) return { jd: e.jd, note: T('Questa eclissi non è visibile dalle città dell’elenco.', 'This eclipse is not visible from the cities in the list.') };
        const x = place.tz === 'UTC' ? null : SE.localSolar(e, place), jd = x ? x.peak : e.jd;
        const film = e.kind !== 'partial' && place.tz === 'UTC', j0 = film ? jd - 6 / 1440 : jd, corre = film ? 30 : 0;      // si arriva sei minuti prima, col tempo che corre: si vedono l'ultimo spicchio, il buio che scende e la corona che si apre
        if (la) return { place, jd: j0, corre, dir: SE.geoDir('Sun', j0), fit: 0.013, segue: 'sun', note: T(`${name}: sei nel punto del massimo, alle ${clock(jd, place.tz)} (UTC). Il tempo corre trenta volte più in fretta. Dal vero, non guardare mai il Sole senza filtri certificati!`, `${name}: you are at the point of greatest eclipse, at ${clock(jd, place.tz)} (UTC). Time runs thirty times faster. In real life, never look at the Sun without certified filters!`) };
        return { place, jd: j0, corre, dir: SE.geoDir('Sun', j0), fit: 0.013, segue: 'sun', note: T(`${name}: da ${pnm(p0)} non si vede. Ti porto ${place.tz === 'UTC' ? 'al punto di massima eclissi (orari in UTC)' : 'a ' + pnm(place)}, massimo alle ${clock(jd, place.tz)}. Non guardare il Sole senza filtri certificati!`, `${name}: from ${pnm(p0)} it isn’t visible. Taking you to ${place.tz === 'UTC' ? 'the point of greatest eclipse (times in UTC)' : pnm(place)}, maximum at ${clock(jd, place.tz)}. Never look at the Sun without certified filters!`) };
      }
      case 'opposition': {
        const b = e.body, d0 = wallToJd(wall(e.jd, p0.tz).year, wall(e.jd, p0.tz).month, wall(e.jd, p0.tz).day, 0, 0, p0.tz);
        const r = best(d0 - 0.25, d0 + 0.75, 30, (j) => (sunA(j) < -8 ? alt(b, j) : -Infinity)), jd = r ? r.jd : e.jd, a = alt(b, jd);
        return { jd, dir: SE.geoDir(b, jd), fit: 0.2, find: { id: SE.bodyId(b), name: PLC[b] }, note: T(`${plCap(b)} all’opposizione: alle ${clock(jd, p0.tz)} è a ${Math.round(a)}° verso ${wd(b, jd)}.`, `${plCap(b)} at opposition: at ${clock(jd, p0.tz)} it is ${Math.round(a)}° up towards ${wd(b, jd)}.`) };
      }
      case 'elong': case 'peakmag': {
        const b = e.body, r = best(e.jd - 1.2, e.jd + 1.2, 10, (j) => { const s = sunA(j), a = alt(b, j); return s < -3 && s > -14 && a > 4 ? -Math.abs(j - e.jd) : -Infinity; }), jd = r ? r.jd : e.jd, a = alt(b, jd);
        return { jd, dir: SE.geoDir(b, jd), fit: 0.2, find: { id: SE.bodyId(b), name: PLC[b] }, note: r ? T(`${plCap(b)}: alle ${clock(jd, p0.tz)} è a ${Math.round(a)}° verso ${wd(b, jd)}, nel crepuscolo.`, `${plCap(b)}: at ${clock(jd, p0.tz)} it is ${Math.round(a)}° up towards ${wd(b, jd)}, in the twilight.`) : T(`${plCap(b)}: da qui, in quei giorni, non sale abbastanza sopra l’orizzonte nel crepuscolo.`, `${plCap(b)}: from here, in those days, it doesn’t climb high enough in the twilight.`) };
      }
      case 'conj': {
        // il momento migliore da qui: il più vicino (come lo vedi tu, con la parallasse della Luna) tra quelli con tutti e due sopra l’orizzonte e il cielo scuro
        const top = (n, j) => SE.topoDir(n, j, p0), sepAt = (j) => SE.sepDeg(top(e.a, j), top(e.b, j));
        const pick = (sunMax) => best(e.jd - 0.9, e.jd + 0.9, 15, (j) => (sunA(j) < sunMax && alt(e.a, j) > 4 && alt(e.b, j) > 4 ? -sepAt(j) : -Infinity));
        const r = pick(-5) || pick(-2), jd = r ? r.jd : e.jd;
        const da = top(e.a, jd), db = top(e.b, jd), mid = vnorm([da[0] + db[0], da[1] + db[1], da[2] + db[2]]), sep = SE.sepDeg(da, db);
        const fit = clamp(0.6 * sep * DEG + 0.03, 0.05, 0.4), moon = e.a === 'Moon', far = r && sep > e.sep + 0.4;
        const tail = far ? T(` Il momento di massima vicinanza (${num(e.sep)}°) è alle ${clock(e.jd, p0.tz)}.`, ` Closest approach (${num(e.sep)}°) is at ${clock(e.jd, p0.tz)}.`) : '';
        return { jd, dir: mid, fit, find: { id: SE.bodyId(e.b), name: PLC[e.b] }, note: r ? T(`${moon ? 'Luna' : plCap(e.a)} e ${plCap(e.b)}: alle ${clock(jd, p0.tz)} sono a ${Math.round(alt(e.b, jd))}° verso ${wd(e.b, jd)}, a ${num(sep)}° di distanza.${tail}`, `${moon ? 'Moon' : plCap(e.a)} and ${plCap(e.b)}: at ${clock(jd, p0.tz)} they are ${Math.round(alt(e.b, jd))}° up towards ${wd(e.b, jd)}, ${num(sep)}° apart.${tail}`) : T('Da qui, in quel momento, i due non sono visibili insieme sopra l’orizzonte.', 'From here, at that moment, the two are not both above the horizon.') };
      }
      case 'season': {
        const w = wall(e.jd, p0.tz), d0 = wallToJd(w.year, w.month, w.day, 0, 0, p0.tz), up = SE.riseSet('Sun', p0, d0, +1, 1), jd = up || e.jd, az = SE.altAzOf('Sun', jd, p0).az / DEG;
        const info = this.info(e);
        return { jd, dir: SE.geoDir('Sun', jd), fit: 0, az: undefined, note: T(`${info.title}, ${dayFmt(e.jd, p0.tz)}: il Sole sorge alle ${clock(jd, p0.tz)} a ${Math.round(az)}° (${windName(az * DEG)}).${e.k % 2 === 0 ? ' È quasi esattamente a est.' : (e.k === 1) !== south ? ' È il punto più a nord dell’anno.' : ' È il punto più a sud dell’anno.'}`, `${info.title}, ${dayFmt(e.jd, p0.tz)}: the Sun rises at ${clock(jd, p0.tz)} at ${Math.round(az)}° (${windName(az * DEG)}).${e.k % 2 === 0 ? ' That is almost exactly east.' : (e.k === 1) !== south ? ' It is the northernmost point of the year.' : ' It is the southernmost point of the year.'}`) };
      }
      case 'shower': {
        const s = SE.showerOf(e.sh), d = SHW[e.sh], rd = SE.raDecDir(s.ra, s.dec);
        const rr = best(e.jd - 0.8, e.jd + 0.8, 30, (j) => (sunA(j) > -12 ? -Infinity : SE.altAzFixed(s.ra, s.dec, j, p0).alt / DEG - 15 * Math.abs(j - e.jd))), jd = rr ? rr.jd : e.jd;
        const a = rr ? Math.round(SE.altAzFixed(s.ra, s.dec, jd, p0).alt / DEG) : null;
        return { jd, dir: rd, fit: 0, find: { id: `dir:${s.ra},${s.dec}`, name: { it: `Radiante delle ${d.n.it}`, en: `${d.n.en} radiant` } }, note: a !== null ? T(`${d.n.it}: alle ${clock(jd, p0.tz)} il radiante (${conIn(s.con)}) è a ${a}° sull’orizzonte. Guarda in alto, non verso il radiante.`, `${d.n.en}: at ${clock(jd, p0.tz)} the radiant (${conIn(s.con)}) is ${a}° up. Look up, not at the radiant.`) : T('Da qui il radiante non si alza abbastanza di notte.', 'From here the radiant doesn’t rise high enough at night.') };
      }
    }
    return null;
  }
  // ----------------------------------------------------------------------------------- azioni
  // la: non dal tuo luogo ma dove l'eclissi è totale (o anulare)
  watch(e, la) {
    const app = this.app, here = app.here; if (!here) return;
    const pl = this.plan(e, la); if (!pl) return;
    if (this.panel) this.panel.close();
    app.panels.fade(() => {
      here.finder.clear();                                                // il bersaglio di prima non c’entra più
      here.go({ place: pl.place, temp: !!pl.place, jd: pl.jd, note: pl.note, az: pl.az, alt: pl.alt });      // una meta lontana è di passaggio: non diventa il tuo luogo
      if (pl.dir && app.sky.onEarth) app.sky.lookAtDir(pl.dir, { jd: pl.jd, fitRadius: pl.fit || undefined });
      if (pl.segue && app.sky.onEarth) app.sky.segui(pl.segue);
      if (pl.corre) { app.speed = pl.corre; app.playing = true; if (app.ui) app.ui.updateTime(true); }
      if (pl.find) here.finder.set(pl.find);
    });
  }
  space(e) {
    const app = this.app, ui = app.ui, nav = app.nav;
    if (app.sky && app.sky.active) app.sky.exit(true);
    app.jd = e.jd; app.playing = false; app.speed = 1; if (ui) ui.updateTime(true);
    if (this.panel) this.panel.close();
    const planet = { opposition: e.body, elong: e.body, peakmag: e.body, conj: e.b }[e.type];
    app.mixTarget = 0; app.layers.labels = true;
    if (planet || e.type === 'apsis') {
      // dall'alto, con il Sole al centro: si vede dove sono i pianeti in quel giorno (per il perielio, la Terra vicinissima al Sole)
      const b = planet ? app.world.get(SE.bodyId(planet)) : null, sun = app.world.sun;
      const r = b && sun ? Math.hypot(b.tpos[0] - sun.tpos[0], b.tpos[1] - sun.tpos[1], b.tpos[2] - sun.tpos[2]) : 1.5e8;
      nav.tavola = true; app.layers.orbits = true;
      app.fly('sun', { dist: clamp(r * 2.6, 2.5e8, 1.8e10) });
    } else {
      // le stagioni: la Terra vista di lato, con il Sole che la illumina da un fianco: si vede l’asse inclinato rispetto alla luce
      nav.tavola = false;
      app.panels.fade(() => { app.sunSide('earth', 5.5e5, 1.3, 0.12); if (ui) ui.updateFabs(); });
    }
    if (ui) ui.updateFabs();
    app.panels.toast(T(`Data impostata: ${fmtDay(e.jd, this.place)}. Tocca «Adesso» per tornare a oggi.`, `Date set: ${fmtDay(e.jd, this.place)}. Tap “Now” to return to today.`), 4200);
  }
  ics(e) {
    const info = this.info(e), z = (jd) => new Date(msFromJd(jd)).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const len = e.type === 'shower' ? 4 / 24 : e.type === 'lunar' ? (2 * (e.sdPart || e.sdPen)) / 1440 : e.type === 'solar' ? 2.5 / 24 : 1 / 24;
    const start = e.type === 'lunar' ? e.jd - len / 2 : e.jd, desc = [info.body.join(' '), info.vis || '', info.warn || '', T('Dall’app Kosmico (orari in UTC: il calendario li mostra nel tuo fuso).', 'From the Kosmico app (times in UTC: your calendar shows them in your time zone).')].filter(Boolean).join('\n\n');
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kosmico//Calendario del cielo//IT', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${e.id}@kosmico`, `DTSTAMP:${z(jdNow())}`, `DTSTART:${z(start)}`, `DTEND:${z(start + len)}`, `SUMMARY:${esc(info.title)}`, `DESCRIPTION:${esc(desc)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(info.title)}`, 'TRIGGER:-PT1H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' }));
    const a = el('a', { href: url, download: `kosmico-${e.type}-${Math.round(e.jd)}.ics` }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    this.app.panels.toast(T('Evento pronto: aprilo per aggiungerlo al calendario del telefono.', 'Event ready: open it to add it to your phone’s calendar.'), 3600);
  }

  // ----------------------------------------------------------------------------------- Stasera
  tonight() {
    const p = this.place, it = getLang() === 'it', ref = tonightJd(p), now = Math.abs(ref - jdNow()) < 1 / 24 * 0.5 || ref <= jdNow() + 1e-6;
    const w = wall(ref, p.tz), noon = wallToJd(w.year, w.month, w.day, 12, 0, p.tz);
    const ph = SE.moonPhaseAt(ref), a = ph.angle;
    const names = a < 5 || a > 355 ? T('Luna nuova', 'New Moon') : a < 85 ? T('Luna crescente', 'Waxing crescent') : a < 95 ? T('Primo quarto', 'First quarter') : a < 175 ? T('Luna gibbosa crescente', 'Waxing gibbous') : a < 185 ? T('Luna piena', 'Full Moon') : a < 265 ? T('Luna gibbosa calante', 'Waning gibbous') : a < 275 ? T('Ultimo quarto', 'Last quarter') : T('Luna calante', 'Waning crescent');
    const rise = SE.riseSet('Moon', p, noon, +1, 1.1), set = SE.riseSet('Moon', p, noon, -1, 1.1), dusk = SE.sunCross(p, noon, -1, -18, 1.1);
    const hhmm = (j) => (j ? clock(j, p.tz) : '—');
    const planets = ['Venus', 'Jupiter', 'Mars', 'Saturn', 'Mercury'].map((b) => { const x = SE.altAzOf(b, ref, p); return { b, alt: x.alt / DEG, az: x.az }; }).filter((x) => x.alt > 4).sort((x, y) => y.alt - x.alt);
    const card = el('section', { class: 'cal-tonight' });
    const top = el('div', { class: 'cal-tn-top' }, el('span', { class: 'cal-moon', html: moonSvg(a, 54) }),
      el('div', { class: 'cal-tn-t' }, el('h3', {}, (now ? T('Adesso', 'Right now') : T('Stasera', 'Tonight')) + ' · ' + dayFmt(ref, p.tz)),
        el('b', {}, `${names} · ${Math.round(ph.frac * 100)} %`),
        el('span', {}, T(`Sorge ${hhmm(rise)} · tramonta ${hhmm(set)}`, `Rises ${hhmm(rise)} · sets ${hhmm(set)}`) + (dusk ? T(` · buio completo dalle ${hhmm(dusk)}`, ` · fully dark from ${hhmm(dusk)}`) : ''))));
    card.append(top);
    const row = el('div', { class: 'cal-pl' });
    if (planets.length) for (const x of planets) row.append(el('button', { class: 'cal-plc', onclick: () => this.watchBody(x.b, ref) }, el('span', { html: planetSvg(x.b, 22) }), el('b', {}, plCap(x.b)), el('span', {}, `${Math.round(x.alt)}° · ${windName(x.az)}`)));
    else row.append(el('span', { class: 'cal-none' }, T('Nessun pianeta luminoso nel cielo a quell’ora.', 'No bright planet in the sky at that hour.')));
    card.append(el('div', { class: 'cal-pl-h' }, T(`Pianeti visibili alle ${clock(ref, p.tz)}`, `Planets up at ${clock(ref, p.tz)}`)), row, pill(S('Guarda il cielo di stasera', 'See tonight’s sky'), 'eye', () => { this.panel && this.panel.close(); this.app.panels.fade(() => this.app.here.go({ place: p, jd: ref })); }, 'primary'));
    return card;
  }
  watchBody(b, ref) {
    const app = this.app, p = this.place; if (this.panel) this.panel.close();
    app.panels.fade(() => { app.here.go({ place: p, jd: ref }); app.sky.lookAtDir(SE.geoDir(b, ref), { jd: ref, fitRadius: 0.25 }); app.here.finder.set({ id: SE.bodyId(b), name: PLC[b] }); });
  }

  // ----------------------------------------------------------------------------------- il pannello
  open() {
    const app = this.app;
    this.panel = app.panels.open({
      id: 'calendar', title: S('Calendario del cielo', 'Sky calendar'), sub: S('Fasi lunari, eclissi, pianeti, stagioni e stelle cadenti', 'Moon phases, eclipses, planets, seasons and meteor showers'), icon: 'calendar', hue: 35, cls: 'cal',
      onClose: () => { this.panel = null; },
      build: (box, p) => { this.box = box; this.panel = p; this.render(); },
    });
  }
  async render() {
    const box = this.box; if (!box || !this.panel) return;
    const it = getLang() === 'it', p = this.place, app = this.app, myKey = (this._rk = (this._rk || 0) + 1);
    box.innerHTML = '';
    // luogo
    const sel = el('select', { class: 'kp-input', 'aria-label': it ? 'Luogo' : 'Place' });
    const cur = CITIES.findIndex((c) => Math.abs(c[2] - p.lat) < 0.02 && Math.abs(c[3] - p.lon) < 0.02);
    if (cur < 0) sel.append(el('option', { value: 'cur' }, p.name[getLang()] || p.name.it));
    CITIES.forEach((c, i) => sel.append(el('option', { value: String(i) }, it ? c[0] : c[1])));
    sel.value = cur < 0 ? 'cur' : String(cur);
    sel.onchange = () => { if (sel.value === 'cur') return; app.sky.setPlace(cityPlace(CITIES[+sel.value])); for (const c of Object.values(this.cache)) for (const e of c.ev) e._vk = null; this.render(); };
    box.append(el('label', { class: 'cal-head' }, el('span', {}, it ? 'Orari e visibilità per' : 'Times and visibility for'), sel));
    try { box.append(this.tonight()); } catch (x) { console.warn('tonight', x); }
    // filtri
    const F = [['top', S('In evidenza', 'Highlights')], ['all', S('Tutto', 'Everything')], ['moon', S('Luna', 'Moon')], ['eclipse', S('Eclissi', 'Eclipses')], ['planet', S('Pianeti', 'Planets')], ['season', S('Stagioni', 'Seasons')], ['meteor', S('Stelle cadenti', 'Meteor showers')]];
    const fb = el('div', { class: 'cal-filters', role: 'tablist' });
    for (const [k, n] of F) fb.append(el('button', { class: 'pill' + (this.cat === k ? ' on' : ''), role: 'tab', 'aria-selected': String(this.cat === k), onclick: () => { this.cat = k; this.openEv = null; this.render(); } }, n[getLang()]));
    box.append(fb);
    const listBox = el('div', { class: 'cal-list' }, el('p', { class: 'kp-note cal-busy' }, it ? 'Calcolo il cielo…' : 'Computing the sky…'));
    box.append(listBox);
    try { await this.ensure(this.cat); } catch (x) { console.warn('calendar', x); }
    if (myKey !== this._rk || !this.panel) return;
    listBox.innerHTML = '';
    const ev = this.list(); let ym = null, lastBlock = null;
    if (!ev.length) listBox.append(el('p', { class: 'kp-note' }, it ? 'Niente in questo periodo: prova «Mostra altri 12 mesi».' : 'Nothing in this period: try “Show 12 more months”.'));
    const year0 = wall(jdNow(), p.tz).year;
    for (const e of ev) {
      const m = ymOf(e.jd, p);
      if (m !== ym) { ym = m; listBox.append(el('h3', { class: 'cal-mo' }, monthName(e.jd, p))); }
      listBox.append(this.row(e, wall(e.jd, p.tz).year !== year0));
    }
    // altri mesi
    const more = pill(this.cat === 'eclipse' ? S('Mostra altri 8 anni', 'Show 8 more years') : S('Mostra altri 12 mesi', 'Show 12 more months'), 'plus', async () => { this.days[this.cat] += this.cat === 'eclipse' ? 365 * 8 : 365; if (this.cat === 'top') this.days.all += 365; this.render(); });
    box.append(el('div', { class: 'kp-row cal-more-row' }, more));
    const until = this._from + this.days[this.cat];
    box.append(el('p', { class: 'kp-note' }, it
      ? `Fino al ${dayFmt(until, p.tz)} ${new Date(msFromJd(until)).getUTCFullYear()}. Gli orari sono nel fuso di ${p.name.it}. Calcolati sul telefono con la libreria Astronomy Engine: i tempi di Luna, pianeti ed eclissi sono precisi a pochi secondi; i picchi delle stelle cadenti sono previsioni medie (± qualche ora).`
      : `Until ${dayFmt(until, p.tz)} ${new Date(msFromJd(until)).getUTCFullYear()}. Times are in ${p.name.en}’s time zone. Computed on your phone with the Astronomy Engine library: Moon, planet and eclipse times are accurate to seconds; meteor shower peaks are mean predictions (± a few hours).`));
  }
  row(e, withYear) {
    const p = this.place, info = this.info(e), it = getLang() === 'it';
    const badge = (txt, cls) => el('span', { class: 'cal-b ' + cls }, txt);
    const bs = el('div', { class: 'cal-bs' });
    if (e.type === 'lunar' || e.type === 'solar') { const v = e._v; if (v) bs.append(v.ok === 'yes' ? badge(it ? 'si vede da qui' : 'visible from here', 'ok') : v.ok === 'part' ? badge(it ? 'in parte da qui' : 'partly from here', 'mid') : badge(it ? 'non si vede da qui' : 'not visible from here', 'no')); }
    if (e.type === 'shower') bs.append(info.badge === 'dark' ? badge(it ? 'cielo buio' : 'dark sky', 'ok') : info.badge === 'mid' ? badge(it ? 'Luna discreta' : 'some Moon', 'mid') : badge(it ? 'disturbata dalla Luna' : 'moon-washed', 'no'));
    if (e.type === 'phase' && info.badge) bs.append(badge(info.badge, 'ok'));
    const head = el('button', { class: 'cal-row', 'aria-expanded': 'false' },
      el('span', { class: 'cal-ic', html: info.icon }),
      el('span', { class: 'cal-t' }, el('b', {}, info.title), el('span', { class: 'cal-d' }, fmtWhen(e.jd, p, withYear) + ' · ' + relTime(e.jd, p)), bs),
      el('span', { class: 'cal-chev', html: ICONS.down || '' }));
    const more = el('div', { class: 'cal-more', hidden: true });
    const card = el('article', { class: 'cal-ev l' + e.lvl, style: `--hue:${info.hue}`, 'data-id': e.id }, head, more);
    head.onclick = () => {
      const open = card.classList.toggle('open'); head.setAttribute('aria-expanded', String(open)); more.hidden = !open;
      if (open) {
        if (this._openCard && this._openCard !== card) { this._openCard.classList.remove('open'); this._openCard.querySelector('.cal-row').setAttribute('aria-expanded', 'false'); this._openCard.querySelector('.cal-more').hidden = true; }
        this._openCard = card; if (!more.firstChild) this.fill(more, e); setTimeout(() => card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
      } else this._openCard = null;
    };
    return card;
  }
  fill(more, e) {
    const info = this.info(e), it = getLang() === 'it';
    for (const t of info.body) more.append(el('p', { class: 'cal-p' }, t));
    if (info.vis) more.append(el('p', { class: 'cal-p cal-vis' }, info.vis));
    if (info.warn) more.append(el('p', { class: 'cal-p cal-warn' }, info.warn));
    if (info.ety) more.append(el('p', { class: 'cal-ety' }, el('span', { html: ICONS.book || '' }), el('span', {}, info.ety)));
    const acts = el('div', { class: 'kp-row' });
    if (e.type !== 'apsis') acts.append(pill(S('Guarda il cielo', 'See the sky'), 'eye', () => this.watch(e), 'primary'));
    if (e.type === 'solar' && e.kind !== 'partial' && isFinite(e.lat)) { const v = this.vis(e); if (v && v.ok === 'yes' && v.l.kind !== e.kind) acts.append(pill(e.kind === 'total' ? S('Vai dove è totale', 'Go where it is total') : S('Vai dove è anulare', 'Go where it is annular'), 'eclipse', () => this.watch(e, true))); }
    if (['opposition', 'elong', 'peakmag', 'conj', 'season', 'apsis'].includes(e.type)) acts.append(pill(e.type === 'season' || e.type === 'apsis' ? S('Vedi la Terra dallo spazio', 'See Earth from space') : S('Vedi dallo spazio', 'See from space'), 'orbit', () => this.space(e)));
    acts.append(pill(S('Aggiungi al calendario', 'Add to calendar'), 'calendar', () => this.ics(e)));
    more.append(acts);
  }
}
