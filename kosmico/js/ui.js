// Interfaccia di Kosmico: nomi sul cielo, tocco per scegliere, cartiglio, scheda, percorso, riga della scala, barra del tempo, ricerca, impostazioni.
import { Lati } from './lati.js';
import { PC, LY, AU, DEG, J2000, jdFromMs, msFromJd, vlen, vsub, clamp, smoothstep, fmtDist, fmtDate, setNumLang, el } from './util.js';
import { t, tr, getLang, setLang, onLang, conName, DICT } from './i18n.js';
import { CASA, ANDROID, apriInChrome, installa } from './ospite.js';
import { ICONS, LOGO_SVG } from './icons.js';
import { anniStelle } from './astro.js';
import { awake } from './kit.js';
import { norm } from './catalog.js';
import { DALLE_SCHEDE } from './inizio.js';
import { composeCard, renderCard } from './cards.js';
import { canSky } from './sky.js';
import { Anatomia } from './anatomia.js';
import { QUALITY, QUALITY_ORDER } from './render.js';
import { SUONO_DEFAULT } from './sound.js';
import { leggero, livello, dimentica } from './scudo.js';

const $ = (s, r = document) => r.querySelector(s);
const STORE = 'kosmico.settings';
const SPEEDS = [1, 60, 3600, 86400, 604800, 2629800, 31557600, 315576000, 3155760000, 31557600000, 31557600000000, 315576000000000];
// salti nel tempo: [anno, italiano, inglese]. Le posizioni dei pianeti lontano dal presente sono un modello, non una previsione.
const DEEP = [[-2699, '2700 a.C. · Thuban, vicina al polo nord celeste', '2700 BCE · Thuban near the north celestial pole'], [1054.5, '1054 · esplode la supernova del Granchio', '1054 · the Crab supernova explodes'],
  [1572.85, '1572 · la supernova di Tycho', '1572 · Tycho’s supernova'], [1604.78, '1604 · la supernova di Keplero', '1604 · Kepler’s supernova'], [1969.55, '1969 · Apollo 11 sulla Luna', '1969 · Apollo 11 on the Moon'],
  [2061.57, '2061 · ritorno della cometa di Halley', '2061 · Halley’s comet returns'], [13727, '13 727 · Vega, stella polare', '13,727 · Vega, the pole star'],
  [1002000, '+1 milione di anni', '+1 million years'], [100002000, '+100 milioni di anni', '+100 million years'], [230002000, '+230 milioni di anni · un giro del Sole nella galassia', '+230 million years · one turn of the Sun around the galaxy'], [1000002000, '+1 miliardo di anni', '+1 billion years']];
const LN10 = Math.LN10;

const PIEGATE = ['milkyway', 'arm-outer'];                                    // le schede da cui si va a vedere la piega della Via Lattea
export class UI {
  constructor(app) {
    this.app = app;
    this.cat = app.catalog;
    this.nav = app.nav;
    this.sel = null;            // oggetto selezionato (corpo o luogo)
    this.selEnt = null;
    this.items = [];            // candidati dell'ultimo fotogramma (per il tocco)
    this.sheetState = 'closed';
    this.cardToken = 0;
    this.s = { quality: 'equilibrata', scaleTrue: false, invertX: true, acceso: true, identity: 'A', ...SUONO_DEFAULT, layers: { constellations: false, orbits: true, labels: true, belts: true, markers: true, smallOrbits: false, gravity: false, exo: false } };
    this.lastCrumb = 0; this.lastTime = 0;
    this._load();
  }

  // ------------------------------------------------------------------------------------- avvio
  init() {
    const app = this.app;
    this.cv = $('#labels'); this.cx = this.cv.getContext('2d');
    this.hud = $('#hud');
    // icone
    document.querySelectorAll('[data-i]').forEach((n) => { n.innerHTML = ICONS[n.dataset.i] || ''; });
    $('#logo').innerHTML = LOGO_SVG; $('#msg-logo').innerHTML = LOGO_SVG;
    this._bindHud();
    this._buildRuler();
    this._bindSheet();
    this._bindSearch();
    this._buildSettings();
    // preferenze → motore
    document.documentElement.dataset.identity = this.s.identity;
    if (leggero(this.s.mia)) this.s.quality = 'essenziale';                 // la scheda grafica si era fermata, o non c'è (scudo.js)
    app.setQuality(this.s.quality);
    Object.assign(app.layers, this.s.layers);
    app.mixTarget = this.s.scaleTrue ? 1 : 0;
    this.nav.invertX = this.s.invertX !== false;
    if (this.s.acceso !== false) awake.hold('app');                         // lo schermo non si spegne finché Kosmico è aperto
    setNumLang(getLang());
    onLang(() => { setNumLang(getLang()); this.applyLang(); });
    this.applyLang();
    app.on('frame', (view, dt) => this.frame(view, dt));
    this.nav.on('tap', (x, y) => this.onTap(x, y));
    this.nav.on('doubletap', (x, y) => this.onDouble(x, y));
    this.nav.on('interact', () => { this.closePops(); });
    this.nav.on('zoom', () => { this.ruler.classList.add('open'); clearTimeout(this._rt); this._rt = setTimeout(() => this.ruler.classList.remove('open'), 1600); });
    window.addEventListener('resize', () => this._resizeLabels());
    this._resizeLabels();
    window.addEventListener('keydown', (e) => this._key(e));
    this.hud.hidden = false;
    this.updateFabs(); this.lati = new Lati(this); this.anat = new Anatomia(this);
  }

  _load() {
    try { const j = JSON.parse(localStorage.getItem(STORE) || 'null'); if (j) { Object.assign(this.s, j); this.s.layers = Object.assign({ constellations: false, orbits: true, labels: true, belts: true, markers: true, smallOrbits: false, gravity: false, exo: false }, j.layers || {}); } } catch (e) { /* niente */ }
  }
  _save() { try { localStorage.setItem(STORE, JSON.stringify(this.s)); } catch (e) { /* niente */ } }

  applyLang() {
    const L = getLang();
    $('#chip-go').textContent = t('go'); $('#chip-card').textContent = t('card');
    $('#chip-x').setAttribute('aria-label', t('close')); $('#sheet-x').setAttribute('aria-label', t('close')); $('#sheet').setAttribute('aria-label', t('card')); $('#ruler').setAttribute('aria-label', t('scale')); $('#crumbs').setAttribute('aria-label', L === 'it' ? 'Percorso' : 'Path');      // i nomi letti da chi usa lo schermo a voce: in inglese restavano in italiano
    $('#q').placeholder = t('search'); $('#q-hint').textContent = t('searchHint');
    $('#btn-search').setAttribute('aria-label', t('search')); $('#btn-ask').setAttribute('aria-label', getLang() === 'en' ? 'Ask Rigel' : 'Chiedi a Rigel'); $('#btn-ask').title = $('#btn-ask').getAttribute('aria-label'); $('#sheet-zitto').setAttribute('aria-label', t('rgStop')); $('#sheet-min').setAttribute('aria-label', t('sheetLower')); $('#mini-up').setAttribute('aria-label', t('sheetRaise')); if (!this._rec) $('#q-mic').setAttribute('aria-label', t('micStart')); $('#btn-share').setAttribute('aria-label', t('shareView')); $('#btn-share').title = t('shareView'); $('#btn-settings').setAttribute('aria-label', t('settings'));
    $('#btn-tavola').title = t('viewTavola'); $('#btn-scale').title = t('scale'); $('#btn-tours').title = t('tours'); $('#btn-studio').title = t('studio'); $('#btn-hub').title = t('hub');
    for (const [id, k] of [['hub', 'hub'], ['tours', 'fabTours'], ['scale', 'fabScale'], ['tavola', 'fabPlate'], ['studio', 'fabPhoto']]) { const f = $('#btn-' + id + ' .fl'); if (f) f.textContent = t(k); }
    { let seen = false; try { seen = !!localStorage.getItem('kosmico.hubSeen'); } catch (e) { /* niente */ } $('#btn-hub').classList.toggle('seen', seen); }
    $('#t-now').title = t('now'); $('#msg-sub').textContent = t('loading');
    this._buildRulerTicks();
    this._buildSettings();
    this._refreshChip();
    if (this.sheetState !== 'closed' && this.selEnt) this.renderSheet();
    this.updateTime(true);
    if (this.cx) this._crumbs(true);
  }

  // ------------------------------------------------------------------------------------- comandi in alto e a destra
  _bindHud() {
    const app = this.app;
    $('#btn-search').onclick = () => this.openSearch();
    $('#btn-ask').onclick = () => { if (app.ask) app.ask.open(null, true); };         // il microfono in alto: apre «Chiedi a Rigel» e si mette subito ad ascoltare
    $('#btn-settings').onclick = () => this.openSettings();
    $('#btn-brand').onclick = () => this.openSettings('credits');
    $('#btn-hub').onclick = () => app.hub.open();
    $('#btn-share').onclick = () => app.share.share();
    $('#btn-tours').onclick = () => app.tours.openList();
    $('#btn-studio').onclick = () => app.studio.start();
    $('#btn-tavola').onclick = () => { this.nav.tavola = !this.nav.tavola; this.updateFabs(); };
    $('#btn-scale').onclick = () => { this.s.scaleTrue = !this.s.scaleTrue; app.mixTarget = this.s.scaleTrue ? 1 : 0; this.nav.scala(); this._save(); this.updateFabs(); this._buildSettings(); };
    $('#chip-go').onclick = () => { if (this.sel) this.go(this.sel); };
    $('#chip-card').onclick = () => { if (this.selEnt) this.openSheet(); };
    const cv = el('button', { id: 'chip-video', class: 'btn' }, 'Video'); $('#chip-go').before(cv); cv.onclick = () => { if (this.sel && app.features.studio) app.studio.start({ move: 'scheda' }); };
    $('#chip-x').onclick = () => this.clearSel();
    const sk = el('button', { id: 'chip-sky', class: 'btn', hidden: true }); $('#chip-go').before(sk); sk.onclick = () => { if (this.sel) app.sky.enter(this.sel); };
    const pg = el('button', { id: 'chip-piega', class: 'btn', hidden: true }); $('#chip-go').before(pg); pg.onclick = () => this.goEntity(this.cat.get('piega'));      // dalla Via Lattea alla sua piega
    $('#chip .chip-main').onclick = () => { if (this.selEnt) this.openSheet(); };
    // barra del tempo
    $('#t-play').onclick = () => { app.playing = !app.playing; this.updateTime(true); };
    $('#t-now').onclick = () => { app.jd = jdFromMs(Date.now()); app.speed = 1; app.playing = true; this.updateTime(true); };
    $('#t-date').onclick = () => { const i = $('#t-input'); i.value = this._jdToLocalInput(app.jd); try { i.showPicker ? i.showPicker() : i.focus(); } catch (e) { i.focus(); } };
    $('#t-input').onchange = (e) => { const v = e.target.value; if (v) { const ms = Date.parse(v + 'Z'); if (isFinite(ms)) { app.jd = jdFromMs(ms); this.updateTime(true); } } };
    $('#t-speed').onclick = (e) => { e.stopPropagation(); this._speedPop(); };
    document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#t-pop') && !e.target.closest('#t-speed')) this.closePops(); });
  }
  _jdToLocalInput(jd) { const d = new Date(msFromJd(jd)), y = d.getUTCFullYear(); return y > 0 && y < 1e4 ? d.toISOString().slice(0, 16) : ''; }      // il calendario del telefono va dall'anno 1 al 9999: fuori si apre su oggi
  closePops() { $('#t-pop').hidden = true; $('#timebar').classList.remove('su'); this.app.panels.pop('velocita'); }
  _speedPop() {
    const pop = $('#t-pop');
    if (!pop.hidden) { this.closePops(); return; }
    pop.innerHTML = ''; pop.className = 'pop'; pop.scrollTop = 0;
    const cur = Math.abs(this.app.speed), sgn = this.app.speed < 0 ? -1 : 1;
    for (const sp of SPEEDS) {
      const b = el('button', { class: Math.abs(cur - sp) < 1e-6 ? 'on' : '' }, (sgn < 0 ? '− ' : '') + t('s_' + sp));
      b.onclick = () => { this.app.speed = sp * sgn; this.app.playing = true; this.updateTime(true); this.closePops(); };
      pop.append(b);
    }
    const full = el('div', { class: 'full' });
    const rev = el('button', {}, sgn < 0 ? '▶ ' + t('play') : '◀ −'); rev.onclick = () => { this.app.speed = -this.app.speed; this.updateTime(true); this.closePops(); };
    const deep = el('button', {}, t('deepTime')); deep.onclick = (e) => { e.stopPropagation(); this._deepPop(); };
    full.append(rev, deep); pop.append(full);
    pop.hidden = false; $('#timebar').classList.add('su'); this.app.panels.push('velocita', () => this.closePops());
  }
  _deepPop() {
    const pop = $('#t-pop'), L = getLang(); pop.innerHTML = ''; pop.className = 'pop uno'; pop.scrollTop = 0;
    for (const [yr, it, en] of DEEP) { const b = el('button', {}, L === 'it' ? it : en); b.onclick = () => { this.app.jd = J2000 + (yr - 2000) * 365.25; this.updateTime(true); this.closePops(); }; pop.append(b); }
    pop.append(el('p', { class: 'set-note' }, L === 'it' ? 'Lontano dal presente le posizioni sono un modello, non una previsione.' : 'Far from the present the positions are a model, not a forecast.'));
    pop.hidden = false;
  }
  updateFabs() {
    $('#btn-tavola').classList.toggle('on', !!this.nav.tavola);
    $('#btn-scale').classList.toggle('on', this.s.scaleTrue);
    $('#btn-scale').title = this.s.scaleTrue ? t('scaleTrue') : t('scaleReadable');
    $('#btn-tours').hidden = !this.app.features.tours; $('#btn-studio').hidden = !this.app.features.studio;
  }
  updateTime(force) {
    const app = this.app, now = performance.now();
    if (!force && now - this.lastTime < 120) return;
    this.lastTime = now;
    const s = fmtDate(app.jd), q = $('#t-date-txt'); if (s !== this._data) {                       // «25/12/2026 06:02 UTC», «fra 230 milioni di anni»: in due pezzi, se non ci stanno in fila il secondo va sotto
      this._data = s; const i = s.endsWith('UTC') ? s.length - 10 : s.search(/ (di anni|anni|years)/); q.textContent = ''; q.append(el('span', {}, s.slice(0, i)), ' ', el('span', {}, s.slice(i + 1))); q.style.setProperty('--n', Math.max(i, s.length - i - 1));
    }
    const sp = Math.abs(app.speed);
    const sgn = app.speed < 0 ? '− ' : '';
    $('#t-speed-txt').textContent = !app.playing ? t('paused') : (sp === 1 ? (sgn ? sgn + t('s_1') : t('realtime')) : sgn + (SPEEDS.includes(sp) ? t('s_' + sp) : `${sp}×`));
    $('#t-play').innerHTML = app.playing ? ICONS.pause : ICONS.play;
  }

  // ------------------------------------------------------------------------------------- riga della scala
  _buildRuler() {
    this.ruler = $('#ruler');
    this.rlMin = -1.7; this.rlMax = 26.08;
    this._buildRulerTicks();
    const track = this.ruler.querySelector('.rl-track');
    // un tocco porta lì con dolcezza (su un nome, proprio a quella scala); trascinando si va insieme al dito
    const setFrom = (e, tocco) => {
      const r = track.getBoundingClientRect(), passo = r.height / (this.rlMax - this.rlMin);
      let v = this.rlMax - clamp((e.clientY - r.top) / r.height, 0, 1) * (this.rlMax - this.rlMin);
      if (tocco) { const m = this.rlMarks.filter((x) => !x.el.classList.contains('muta')).reduce((a, b) => (Math.abs(b.v - v) < Math.abs(a.v - v) ? b : a)); if (Math.abs(m.v - v) * passo < 9) v = m.v; }
      this.nav.portaA(v * LN10, !tocco);
      this.ruler.classList.add('open');
    };
    let drag = null;
    this.ruler.addEventListener('pointerdown', (e) => { drag = { y: e.clientY, via: false }; this.ruler.setPointerCapture(e.pointerId); setFrom(e, true); e.preventDefault(); });
    this.ruler.addEventListener('pointermove', (e) => { if (!drag) return; if (!drag.via && Math.abs(e.clientY - drag.y) < 5) return; drag.via = true; setFrom(e); });
    const up = () => { drag = null; clearTimeout(this._rt); this._rt = setTimeout(() => this.ruler.classList.remove('open'), 1400); };
    this.ruler.addEventListener('pointerup', up); this.ruler.addEventListener('pointercancel', up);
    this.ruler.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { this.nav.toccoT = performance.now(); this.nav.zooma(e.key === 'ArrowUp' ? 0.5 : -0.5); } });
  }
  _buildRulerTicks() {
    const box = $('#rl-ticks'); if (!box) return;
    box.innerHTML = '';
    const stops = DICT[getLang()].scaleStops;
    // [log10 della distanza in km, nome, importanza: se la scala è corta restano i primi]
    const marks = [[-1, stops.surface, 5], [3.8, stops.planet, 3], [9.7, stops.system, 1], [13.3, stops.oort, 10], [14.6, stops.stars, 6], [16.6, stops.arm, 9], [18.0, stops.galaxy, 0], [19.6, stops.group, 7], [21.3, stops.cluster, 11], [22.6, stops.web, 8], [24.0, stops.universe, 2], [25.7, stops.theory, 4]];
    this.rlMarks = []; this.rlQui = null;
    const pos = (v) => (1 - (v - this.rlMin) / (this.rlMax - this.rlMin)) * 100;
    for (let d = Math.ceil(this.rlMin); d <= Math.floor(this.rlMax); d++) {
      const tk = el('div', { class: 'rl-tk' }); tk.style.top = pos(d) + '%'; box.append(tk);
    }
    for (const [v, label, p] of marks) {
      if (!label) continue;
      const tk = el('div', { class: 'rl-tk major' }, el('span', {}, label)); tk.style.top = pos(v) + '%'; box.append(tk); this.rlMarks.push({ v, p, el: tk });
    }
  }
  _updateRuler() {
    const v = this.nav.logDist / LN10;
    const f = 1 - (clamp(v, this.rlMin, this.rlMax) - this.rlMin) / (this.rlMax - this.rlMin);
    if (!this.lati.via('scala')) {
      $('#rl-thumb').style.top = (f * 100) + '%';
      const qui = this.rlMarks.reduce((a, b) => (Math.abs(b.v - v) < Math.abs(a.v - v) ? b : a));       // il nome della scala in cui sei
      if (qui !== this.rlQui) { if (this.rlQui) this.rlQui.el.classList.remove('qui'); qui.el.classList.add('qui'); this.rlQui = qui; }
    }
    // oltre l'orizzonte un numero di anni luce non misura più niente
    $('#rl-read').textContent = this.nav.logDist > Math.log(8e24) ? (getLang() === 'it' ? 'oltre l’orizzonte' : 'beyond the horizon') : fmtDist(Math.exp(this.nav.logDist));
  }

  // ------------------------------------------------------------------------------------- percorso (breadcrumb)
  // full: l'indirizzo completo (lo racconta Rigel); altrimenti i livelli più esterni compaiono solo quando la vista è abbastanza larga da contenerli
  _lineage(target, full = false) {
    const l = this._lineage0(target), UNI = { id: 'universe', name: { it: 'Universo osservabile', en: 'Observable universe' }, size: 8.6e23, dist: 1.9e24, goto: 'universe' }, LAN = { id: 'laniakea', name: { it: 'Laniakea', en: 'Laniakea' }, size: 4e21, dist: 8e21, goto: 'laniakea' };
    if (!full && this.nav.dist < 6e19 && !(target && target.deep && target.deep.far)) return l;
    if (!l.some((n) => n.id === 'lg') && !(target && target.deep && target.deep.far)) l.unshift({ id: 'lg', name: { it: 'Gruppo Locale', en: 'Local Group' }, size: 2e19, dist: 1e20, goto: 'm31', view: 2.2e20 });
    const id = target && target.id, d = target && target.deep;
    if (d && d.kind === 'theory') return [...l, UNI];
    return [...(id === 'universe' ? [] : [UNI]), ...(id === 'laniakea' || (d && d.far && !d.lan) ? [] : [LAN]), ...l];
  }
  _lineage0(target) {
    const app = this.app, cat = this.cat;
    const SS = { id: 'sun', name: { it: 'Sistema Solare', en: 'Solar System' }, size: 3e10, dist: 9e9, goto: 'sun' };
    const MW = { id: 'milkyway', name: { it: 'Via Lattea', en: 'Milky Way' }, size: 9e17, dist: 1.5e18, goto: 'milkyway' };
    const LG = { id: 'lg', name: { it: 'Gruppo Locale', en: 'Local Group' }, size: 2e19, dist: 1e20, goto: 'm31', view: 2.2e20 };
    const ARM = { id: 'arm-orion', name: { it: 'Braccio di Orione', en: 'Orion Arm' }, size: 3e16, dist: 9e16, goto: 'arm-orion' };
    const out = [];
    if (!target) return [MW];
    const tid = target.id;
    const own = { id: tid, name: target.name, size: Math.max((target.drad || 1) * 3, 1), dist: cat.viewDistFor(target), goto: tid };
    if (tid === 'localgroup') return [LG];
    if (tid === 'm87bh') { const g = cat.ensure('m87'); return [{ id: 'm87', name: g.name, size: g.sizeKm, dist: g.viewDist, goto: 'm87' }, own]; }
    if (target.deep && target.deep.far) return [{ ...own, size: target.sizeKm || own.size }];
    if (target.deep && target.deep.kind === 'galaxy' && target.deep.id !== 'milkyway') return [LG, { ...own, size: target.sizeKm || own.size }];
    if (target.deep) { out.push(MW); if ((target.deep.dLy || (target.deep.dPc || 0) * 3.26) < 3000) out.push(ARM); out.push({ ...own, size: target.sizeKm || own.size, dist: target.viewDist || own.dist }); return out; }
    if (tid === 'milkyway') return [LG, MW];
    // sistema solare
    let b = target; const chain = [];
    while (b) { chain.unshift(b); b = b.parent; }
    const root = chain[0];
    if (root && root.id === 'sun') {
      out.push(MW, ARM, SS);
      for (const c of chain) { if (c.id === 'sun' && chain.length > 1) continue; out.push({ id: c.id, name: c.name, size: c.kind === 'planet' || c.kind === 'dwarf' ? Math.max((c.children.length ? 6e7 : c.R * 12), c.R * 8) : Math.max(c.R * 6, 1), dist: cat.viewDistFor(c), goto: c.id }); }
      // le dimensioni dei sistemi planetari: usa l'orbita più larga dei figli, se ci sono
      return out;
    }
    // stella extrasolare e suoi pianeti
    out.push(MW);
    for (const c of chain) out.push({ id: c.id, name: c.name, size: c.kind === 'star' ? Math.max(c.R * 4, 1e9) : Math.max(c.R * 8, 1), dist: cat.viewDistFor(c), goto: c.id });
    return out;
  }
  _crumbs(force) {
    const now = performance.now();
    if (!force && now - this.lastCrumb < 250) return;
    this.lastCrumb = now;
    const nav = this.nav;
    const nodes = this._lineage(nav.target);
    // sistemi planetari: se il corpo è un pianeta con lune, la sua dimensione è quella del sistema
    const dist = nav.dist;
    let best = 0, bd = 1e9;
    nodes.forEach((n, i) => { const d = Math.abs(Math.log(n.size / dist)); if (d < bd) { bd = d; best = i; } });
    // la scala di visione più piccola è sempre l'ultimo elemento (il bersaglio)
    const box = $('#crumbs'), largo = box.clientWidth; if (!largo) return;                   // non si vede ancora: si scrive appena compare, quando si può misurare
    const key = nodes.map((n) => n.id).join('|') + '#' + best + '#' + getLang() + '#' + largo;
    if (box.dataset.key === key) return;
    box.dataset.key = key; box.innerHTML = '';
    nodes.forEach((n, i) => {
      if (i) box.append(el('span', { class: 'sep' }, '›'));
      const b = el('button', { class: 'cr' + (i === best ? ' on' : '') }, tr(n.name));
      b.onclick = () => this._goCrumb(n);
      box.append(b);
    });
    // la voce attiva resta in vista: di solito è l'ultima, ma allontanandosi è una delle prime
    const on = box.querySelector('.on'); box.scrollLeft = on ? on.offsetLeft + on.offsetWidth - largo + Math.max(largo * 0.12 + 4, best < nodes.length - 1 ? 60 : 0) : box.scrollWidth;      // fuori dalla sfumatura a destra
  }
  _goCrumb(n) {
    const app = this.app; if (app.sky && app.sky.active) { app.sky.exit(true); n = this._lineage(app.nav.target).find((x) => x.id === n.id) || n; }        // da terra si esce prima dal cielo; le distanze scritte lì erano quelle della scala vera
    let o = null;
    if (n.id === 'lg') o = this.cat.ensure('localgroup') || this.cat.ensure('m31');
    else o = this.cat.ensure(n.goto) || app.find(n.goto);
    if (!o) return;
    app.fly(o, { dist: n.view || n.dist });
  }

  // ------------------------------------------------------------------------------------- fotogramma: nomi sul cielo
  _resizeLabels() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.W = w; this.H = h;
  }

  _proj(pos, view) {
    const c = view.cam, R = view.right, U = view.up, B = view.back;
    const dx = pos[0] - c[0], dy = pos[1] - c[1], dz = pos[2] - c[2];
    const z = dx * B[0] + dy * B[1] + dz * B[2];
    if (z >= 0) return null;
    const x = dx * R[0] + dy * R[1] + dz * R[2], y = dx * U[0] + dy * U[1] + dz * U[2];
    const nx = x * view.proj[0] / -z, ny = y * view.proj[1] / -z;
    return { x: (nx * 0.5 + 0.5) * view.width, y: (0.5 - ny * 0.5) * view.height, z: -z, nx, ny };
  }

  frame(view, dt) {
    const app = this.app;
    this.view = view;
    const intro = app.intro && app.intro.active;
    this._updateRuler(); if (!intro) this._crumbs(); this.updateTime(); this.lati.misura();
    this._updateSheetShift();
    const cx = this.cx;
    cx.clearRect(0, 0, this.W, this.H);
    if (intro && app.intro.mapAlpha > 0.35) return;      // sulla mappa dell'apertura non ci sono nomi del cielo
    const cands = [];
    const mk = intro ? 2 : app.fades ? (app.fades.dSun * PC < 5 * AU ? 9 : app.fades.dSun * PC < 60 * AU ? 3 : 2) : 9;
    const W = view.width, H = view.height;
    const itemOf = intro ? new Map(app.bodies.items.map((i) => [i.body, i])) : null;
    const skyEarth = !!(app.sky && app.sky.onEarth), bn = app.buchi, bh = bn && bn.mix > 0.5 ? bn.attivo : null, vm = bh ? bn : (app.modelli || []).find((m) => m.attivo && m.pronto(true) && (m.vic ?? m.mix) > 0.5), vi = this._vicino = vm ? vm.attivo : null;      // accanto a un buco nero il cielo è deformato: i nomi del cielo vero sarebbero fuori posto. E accanto a stelle di neutroni, supernova e quasar coprirebbero ciò che si è venuti a vedere
    // corpi del mondo
    for (const it of app.bodies.items) {
      const b = it.body;
      if (vi || !it.front || !b.visible || b.active === false) continue;
      if (it.sx < -40 || it.sx > W + 40 || it.sy < -20 || it.sy > H + 20) continue;
      if (skyEarth && !(b.id === 'sun' || b.id === 'moon' || b.kind === 'planet' || b.kind === 'star')) continue;      // dalla Terra, a occhio nudo: niente sonde, comete, lune di altri pianeti
      if (skyEarth && b.kind === 'star' && b.id !== 'sun' && app.sky.day > 0.5) continue;      // di giorno le stelle non si vedono: niente nomi
      if (intro && app.intro.ciao && (b !== app.intro.ciao.s || it.rpx > 6)) continue;
      const iss = b.ahead && it.rpx > 7, pass = iss && intro && app.intro.iss ? app.intro.iss.sub : '';       // la Stazione Spaziale quando se ne vede la forma: il nome le sta sopra, non addosso
      let show = b.importance <= mk || !!pass;
      if (app.fades && app.fades.dSun * PC > 5e19) continue;          // fuori dal Gruppo Locale il Sole e i pianeti sono tutti nello stesso punto: basta il nome della Via Lattea
      if (intro) {                                    // in apertura: niente nomi che si accavallano sul genitore
        const pi = b.parent && itemOf.get(b.parent);
        if (pi && !pass && Math.hypot(it.sx - pi.sx, it.sy - pi.sy) < 46) show = false;
      } else if (b.sat && b.parent && b.parent.screen && b.parent.screen.rpx < 9 && b !== this.sel) show = false;
      if (b.kind === 'star' && b.id !== 'sun') show = true;
      if (it.rpx > Math.min(W, H) * 0.9 && b !== this.sel) show = false;     // già immenso sullo schermo
      cands.push({ obj: b, d: it.d, x: it.sx, y: it.sy, r: it.rpx, pri: (b === this.sel ? 1000 : 0) + 100 - b.importance * 9, show: show || b === this.sel, kind: 'body', sopra: iss, sub: pass });
    }
    // luoghi del cielo profondo
    const ciao = intro && app.intro.ciao;                // il saluto di Rigel: nel cielo c'è un nome solo, il suo
    if (app.layers.labels && !ciao) {
      for (const p of app.places.values()) {
        const home = p.id === 'milkyway';
        if ((!p.deep && !home) || (vi && p !== vi.place)) continue;
        if (p.id === 'multiverso') this._bubbleLabel(p, view);
        const sp = this._proj(p.labelPos || p.dpos, view); if (!sp) continue;
        if (sp.x < -260 || sp.x > W + 260 || sp.y < -160 || sp.y > H + 160) continue;               // oltre il bordo il nome si dissolve, non si taglia
        const dcam = Math.hypot(p.dpos[0] - view.cam[0], p.dpos[1] - view.cam[1], p.dpos[2] - view.cam[2]);
        const size = home ? 9e17 : p.sizeKm || 1, sunKm = app.fades ? app.fades.dSun * PC : 0;
        const ang = size / Math.max(dcam, 1);
        let show = false;
        if (home) show = sunKm > 5e19 && sunKm < 2.4e24;                                        // da lontano: noi siamo lì
        else if (p.deep.lab) show = sunKm > p.deep.lab[0] && sunKm < p.deep.lab[1];                // ogni nome dell'universo lontano ha la sua scala
        else if (p.deep.kind === 'structure') show = ang > 0.03 && ang < 5 && (app.fades ? app.fades.dSun > 20 : true);
        else if (p.deep.kind === 'galaxy') show = dcam > size * 0.8 && dcam < 4e20;
        else if (p.deep.kind === 'extreme') show = p.importance <= 4 && dcam > 3e12 && dcam < 5e19;
        else show = ang > 0.004 && dcam > size * 0.3 && dcam < size * 3e4;
        if (p === this.sel) show = true;
        if (vi) show = vm.px < 14;                                                              // da vicino lo si riconosce da sé, e il nome sta nel cartiglio
        if (sp.x < -40 || sp.x > W + 40 || sp.y < -20 || sp.y > H + 20) show = false;
        cands.push({ obj: p, d: dcam, x: sp.x, y: sp.y, r: Math.min(size / dcam * view.proj[1] * H / 2, p.labelPos || (p.deep && p.deep.lab) ? 9 : 400), pri: (p === this.sel ? 1000 : 0) + 70 - (p.importance || 5) * 7, show, kind: 'place' });
      }
    }
    // stelle con nome
    const starBodyIds = new Set();
    if (bh && bn.stella && !this.anat.on && !intro) { const s = bn.stella, p = s.da.map((x, i) => x - bn.v[i]), L = Math.hypot(...p), da = bn.D < 2e4 ? bn.direzione(p.map((x) => x / L), L / bh.rs).map((x) => x * s.lon) : s.da, sp = this._proj([0, 1, 2].map((i) => view.cam[i] + da[i]), view), r = s.R / s.lon * view.proj[1] * H / 2; if (sp && r < 60) cands.push({ obj: { id: 'compagna', name: bh.d.stella.nome ? { it: bh.d.stella.nome, en: bh.d.stella.nome } : { it: 'la sua stella', en: 'its star' } }, d: s.lon, x: sp.x, y: sp.y, r, pri: 60, show: r > 14 || L / s.lon * view.proj[1] * H / 2 > 12, kind: 'muto', sopra: true }); }
    if (!vi && app.fades && app.fades.starFade * (1 - ((skyEarth && app.sky.day) || 0)) > 0.1 && app.layers.labels && !(intro && app.intro.e < 15.8)) this._starCands(view, cands, !!intro);
    for (const b of app.world.bodies) if (b.kind === 'star' && b.hyg !== undefined) starBodyIds.add('s:' + b.hyg);
    // una stella che è anche un corpo nel mondo si etichetta una volta sola (con il corpo)
    for (let i = cands.length - 1; i >= 0; i--) if (cands[i].kind === 'star' && starBodyIds.has('s:' + cands[i].starIndex)) cands.splice(i, 1);
    // ciò che sta dietro una sfera più vicina non si etichetta. Si confrontano gli angoli, non i cerchi sullo schermo: da vicino (la Terra vista dalla Stazione)
    // una sfera non si proietta più in un cerchio, e il suo centro può stare anche alle nostre spalle
    const k = view.proj[1] * H / 2, discs = [];
    for (const it of app.bodies.items) if (it.rpx > 4 && it.body.visible && it.body.active !== false) discs.push({ c: it.c, d: it.d, b: it.body, cos: Math.cos(Math.min(Math.PI / 2, Math.asin(Math.min(1, it.rpx / k)) + 1.5 / k)) });
    if (discs.length) for (const c of cands) {
      if (c.obj === this.sel) continue;
      const vx = ((c.x / W) * 2 - 1) / view.proj[0], vy = (1 - (c.y / H) * 2) / view.proj[1], v = Math.hypot(vx, vy, 1);
      for (const q of discs) if (q.b !== c.obj && q.d < c.d && (vx * q.c[0] + vy * q.c[1] - q.c[2]) > q.cos * v * q.d) { c.show = false; break; }
    }
    // dalla Terra, ciò che sta sotto l'orizzonte è nascosto dal suolo: niente nomi lì (la direzione di ogni nome si ricava dalla sua posizione sullo schermo)
    if (skyEarth) {
      const fr = app.sky.frame;
      if (fr) {
        const R = view.right, U = view.up, B = view.back, pr = view.proj;
        for (const c of cands) {
          if (c.obj === this.sel) continue;
          const nx = (c.x / W) * 2 - 1, ny = 1 - (c.y / H) * 2, a = nx / pr[0], b = ny / pr[1];
          const dx = R[0] * a + U[0] * b - B[0], dy = R[1] * a + U[1] * b - B[1], dz = R[2] * a + U[2] * b - B[2];
          if ((dx * fr.n[0] + dy * fr.n[1] + dz * fr.n[2]) / Math.hypot(dx, dy, dz) < -0.012) c.show = false;
        }
      }
    }
    this.items = cands;
    // disegno con collisioni
    this._drawLabels(cands, view, dt);
    this.anat.frame(view, dt);
  }

  // «Multiverso» sta accanto a una bolla qualunque fra le più grandi: la tiene finché resta in vista, poi ne sceglie un'altra
  _bubbleLabel(p, view) {
    const L = this.app.cosmos ? this.app.cosmos.list : [], at = (b) => b.c.map((x) => x * PC), inside = (s) => s && s.x > view.width * 0.12 && s.x < view.width * 0.68 && s.y > view.height * 0.16 && s.y < view.height * 0.8;
    if (p._b && inside(this._proj(at(p._b), view))) return;
    p._b = L.find((b, i) => i && b.phase < 0 && b.r > 2e11 && inside(this._proj(at(b), view))) || p._b || L[2];
    if (p._b) p.labelPos = at(p._b);
  }

  _starCands(view, cands, calm) {
    const app = this.app, st = app.stars, f = st.data.f;
    const years = anniStelle(view.jd);
    const cam = view.cam;
    const fovDeg = view.fov / DEG;
    const paint = app.names && app.names.active;                    // atlante dei nomi: le stelle col nome proprio prendono il colore della loro lingua
    const lim = 3.1 + 2.2 * Math.log2(Math.max(1, 55 / fovDeg)) + (app.fades ? Math.min(2.5, Math.max(0, Math.log10(Math.max(1e-3, 30 / Math.max(app.fades.dSun, 1e-3))) * 1.5)) : 0) + (paint ? 1.4 : 0);
    const out = [];
    for (const n of st.named) {
      if (paint && !n.proper) continue;
      const o = n.i * 8;
      const px = (f[o] + f[o + 3] * years) * PC, py = (f[o + 1] + f[o + 4] * years) * PC, pz = (f[o + 2] + f[o + 5] * years) * PC;
      const dx = px - cam[0], dy = py - cam[1], dz = pz - cam[2];
      const d = Math.hypot(dx, dy, dz);
      const dpc = Math.max(d / PC, 1e-6);
      const m = f[o + 6] + 5 * Math.log10(dpc / 10);
      if (m > lim) continue;
      const z = dx * view.back[0] + dy * view.back[1] + dz * view.back[2];
      if (z >= 0) continue;
      const x = dx * view.right[0] + dy * view.right[1] + dz * view.right[2], y = dx * view.up[0] + dy * view.up[1] + dz * view.up[2];
      const nx = x * view.proj[0] / -z, ny = y * view.proj[1] / -z;
      if (Math.abs(nx) > 1.05 || Math.abs(ny) > 1.05) continue;
      out.push({ n, m, sx: (nx * 0.5 + 0.5) * view.width, sy: (0.5 - ny * 0.5) * view.height, d, i: n.i });
    }
    out.sort((a, b) => a.m - b.m);
    let k = 0;
    for (const s of out) {
      const ent = this.cat.get('s:' + s.i);
      if (!ent) continue;
      const famous = !!s.n.proper;
      if (calm && !famous) continue;                  // in apertura solo le stelle con un nome proprio
      if (!famous && s.m > lim - 1.2) continue;
      cands.push({ ent, d: s.d, x: s.sx, y: s.sy, r: 0, m: s.m, pri: 60 - s.m * 5 + (famous ? 10 : 0), show: true, kind: 'star', starIndex: s.i, small: true });
      if (++k > (calm ? 7 : paint ? 70 : 26)) break;
    }
  }

  // Ogni nome ha una memoria (this._lb): compare e scompare in dissolvenza, resta sul lato dove sta e ha la precedenza su chi arriva dopo.
  // Senza, muovendo la vista i nomi si rubavano il posto a ogni fotogramma e lampeggiavano.
  _drawLabels(cands, view, dt = 0.016) {
    const mem = this._lb || (this._lb = new Map()), keyOf = (c) => c.kind === 'star' ? 's:' + c.starIndex : c.obj.id;
    for (const m of mem.values()) m.on = false;
    const cx = this.cx, W = this.W, H = this.H;
    const app = this.app;
    const labelsOn = app.layers.labels;
    cx.textBaseline = 'middle';
    const placed = [];
    const css = getComputedStyle(document.documentElement);
    const fUi = css.getPropertyValue('--f-ui').trim() || 'sans-serif';
    const capUpper = css.getPropertyValue('--cap').trim() === 'uppercase';
    const list = cands.filter((c) => c.show).sort((a, b) => b.pri + (mem.has(keyOf(b)) ? 14 : 0) - a.pri - (mem.has(keyOf(a)) ? 14 : 0));
    const hit = (r) => { for (const p of placed) if (r.x < p.x + p.w && r.x + r.w > p.x && r.y < p.y + p.h && r.y + r.h > p.y) return true; return false; };
    // atlante dei nomi: un anello e un'etichetta del colore della lingua d'origine (la legenda occupa la fascia in alto)
    const nm = app.names && app.names.active ? app.names : null;
    const tintOf = (c) => {
      if (!nm) return null;
      if (c.kind === 'star') return nm.tint(c.starIndex);
      const id = c.obj && c.obj.kind === 'star' && typeof c.obj.id === 'string' && c.obj.id.startsWith('s:') ? +c.obj.id.slice(2) : -1;
      return id >= 0 ? nm.tint(id) : null;
    };
    if (nm) {
      for (const c of list) {
        const t = c._tint = tintOf(c); if (!t) continue;
        cx.strokeStyle = t.color; cx.lineWidth = t.dim ? 1 : 1.8; cx.globalAlpha = t.dim ? 0.3 : 0.95;
        cx.beginPath(); cx.arc(c.x, c.y, t.dim ? 4 : 7, 0, Math.PI * 2); cx.stroke();
        if (!t.dim) { cx.lineWidth = 5; cx.globalAlpha = 0.18; cx.beginPath(); cx.arc(c.x, c.y, 7, 0, Math.PI * 2); cx.stroke(); }
      }
      cx.globalAlpha = 1;
    }
    // evita la barra in alto e le zone dei comandi
    const top = nm ? 132 : 100;
    const safe = (r) => r.x > 6 && r.x + r.w < W - 6 && r.y > top && r.y + r.h < H - 150;
    let count = 0;
    for (const c of list) {
      const isSel = c.obj === this.sel || (c.ent && this.selEnt && c.ent.id === this.selEnt.id);
      if (!labelsOn && !isSel) continue;
      const name = c.obj ? tr(c.obj.name) : tr(c.ent.name);
      const text = capUpper ? name.toUpperCase() : name;
      const size = c.small ? 12 : (c.kind === 'place' ? 12.5 : 13.5);
      cx.font = `${isSel ? 600 : 500} ${size}px ${fUi}`;
      const tw = cx.measureText(text).width, h1 = size + 6, sf = `400 11.5px ${fUi}`; let sw = 0;
      if (c.sub) { const f0 = cx.font; cx.font = sf; sw = cx.measureText(c.sub).width; cx.font = f0; }
      const w = Math.max(tw, sw), h = h1 + (c.sub ? 15 : 0);
      const off = c.sopra ? Math.min(c.r * 0.72 + 8, H * 0.3) : Math.max(8, Math.min(app.nav.sky ? W * 0.36 : 40, c.r + 8));      // dalla Terra, con la vista stretta su Luna e Sole, il nome sta fuori dal disco
      const opts = [[c.x + off, c.y - h / 2], [c.x - off - w, c.y - h / 2], [c.x - w / 2, c.y - off - h], [c.x - w / 2, c.y + off]];
      const key = keyOf(c), was = mem.get(key), base = c.sopra ? [2, 3, 0, 1] : [0, 1, 2, 3], order = was ? [was.side, ...base.filter((k) => k !== was.side)] : base;
      let spot = null, side = 0;
      // il nome scelto si vede sempre: vicino alla barra in alto e ai comandi in basso si scosta di poco e resta dal suo lato, invece di saltare dall'altra parte o di finirci sopra
      const dentro = (k) => ({ x: clamp(opts[k][0] - 2, 7, Math.max(7, W - 11 - w)), y: clamp(opts[k][1], top + 1, H - 151 - h), w: w + 4, h });
      if (isSel && was) { const k = was.side, r = dentro(k); if (Math.hypot(r.x + 2 - opts[k][0], r.y - opts[k][1]) < 30 && !hit(r)) { spot = r; side = k; } }
      if (!spot) for (const k of order) { const [tx, ty] = opts[k], r = { x: tx - 2, y: ty, w: w + 4, h }; if (safe(r) && !hit(r)) { spot = r; side = k; break; } }
      if (!spot && !isSel) continue;
      if (!spot) { side = was ? was.side : 0; spot = c.x > 0 && c.x < W && c.y > 0 && c.y < H ? dentro(side) : { x: opts[side][0] - 2, y: opts[side][1], w: w + 4, h }; }
      placed.push(spot);
      const tn = c._tint, jump = was && was.side !== side && !isSel, m = was && !jump ? was : { a: 0 };
      if (jump) mem.set(key + '~' + (this._lbN = ((this._lbN || 0) + 1) % 9), was);                              // cambia lato: il vecchio si spegne dov'era, il nuovo compare in dissolvenza
      Object.assign(m, { on: true, side, text, sub: c.sub || '', sf, dt: side > 1 ? (w - tw) / 2 : 0, ds: side > 1 ? (w - sw) / 2 : 0, h1, font: cx.font, vx: m.text ? spot.x - m.x : 0, vy: m.text ? spot.y - m.y : 0, x: spot.x, y: spot.y, h, k: tn && tn.dim && !isSel ? 0.4 : 1,
        col: isSel ? '#fff' : tn ? tn.color : (c.kind === 'star' ? 'rgba(220,230,255,.9)' : 'rgba(240,242,250,.92)') });
      if (isSel) m.a = 1;
      mem.set(key, m);
      if (++count > (nm ? 90 : 48)) break;
    }
    cx.lineWidth = 3.2; cx.strokeStyle = 'rgba(0,0,0,.75)'; cx.lineJoin = 'round';
    for (const [key, m] of mem) {
      if (m.on) m.a = Math.min(1, m.a + dt / 0.35);
      else { m.a -= dt / 0.2; m.x += m.vx; m.y += m.vy; if (m.a <= 0 || !labelsOn) { mem.delete(key); continue; } }     // chi esce si spegne continuando il suo moto
      cx.globalAlpha = m.a * m.a * m.k; cx.font = m.font; cx.fillStyle = m.col;
      cx.strokeText(m.text, m.x + 2 + m.dt, m.y + m.h1 / 2); cx.fillText(m.text, m.x + 2 + m.dt, m.y + m.h1 / 2);
      if (m.sub) { cx.font = m.sf; cx.globalAlpha *= 0.82; cx.strokeText(m.sub, m.x + 2 + m.ds, m.y + m.h1 + 7); cx.fillText(m.sub, m.x + 2 + m.ds, m.y + m.h1 + 7); }
    }
    cx.globalAlpha = 1;
    // anello di selezione
    if (this.sel && !this.sel.labelPos && !(this._vicino && this._vicino.place === this.sel)) {                      // un nome senza un corpo (la rete, le ipotesi) non si cerchia, e nemmeno ciò che da vicino si vede da sé
      const c = cands.find((x) => x.obj === this.sel) || (this.selEnt && cands.find((x) => x.ent && x.ent.id === this.selEnt.id));
      let p = c && { x: c.x, y: c.y, r: c.r || 0 };
      if (!p && this.sel.dpos) { const sp = this._proj(this.sel.dpos, view); if (sp) p = { x: sp.x, y: sp.y, r: 0 }; }
      if (p && p.x > -50 && p.x < W + 50) {
        const r = Math.max(14, Math.min(p.r + 10, Math.max(W, H)));
        const acc = css.getPropertyValue('--accent').trim() || '#e8c46a';
        cx.strokeStyle = acc; cx.lineWidth = 1.4; cx.globalAlpha = 0.9 * (this.sel.ahead ? 1 - smoothstep(26, 60, p.r) : this.sel.mod ? 1 - smoothstep(5, 14, p.r) : 1);      // la Stazione Spaziale e un buco nero da vicino si vedono da sé: il cerchio li coprirebbe
        cx.beginPath(); cx.arc(p.x, p.y, r, 0, Math.PI * 2); cx.stroke();
        if (cx.globalAlpha > 0) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; cx.beginPath(); cx.moveTo(p.x + Math.cos(a) * (r + 3), p.y + Math.sin(a) * (r + 3)); cx.lineTo(p.x + Math.cos(a) * (r + 9), p.y + Math.sin(a) * (r + 9)); cx.stroke(); }
        cx.globalAlpha = 1;
      }
    }
  }

  // ------------------------------------------------------------------------------------- tocco
  onTap(x, y) {
    const st = this.app.intro && this.app.intro.tocca(x, y); if (st) { this.select(st); this.go(st); return; }
    if (!this.view || (this.app.intro && this.app.intro.swallow()) || (this.app.calm && this.app.calm.swallow())) return;
    const f = this.nav.flight; if (f && !f.guida) this.nav.cancelFlight();                    // un tocco (non un trascinamento) ferma il volo, dove si è; quello di un viaggio no
    const hit = this._pick(x, y);
    if (hit) this.pick(hit); else if (this.sel && !(this.app.tours && this.app.tours.active)) this.clearSel();
  }
  onDouble(x, y) {
    const st = this.app.intro && this.app.intro.tocca(x, y); if (st) { this.select(st); this.go(st); return; }
    if ((this.app.intro && this.app.intro.swallow()) || (this.app.calm && this.app.calm.swallow())) return;
    const hit = this._pick(x, y), T = this.app.tours;
    if (hit) { this.pick(hit); if (this.sel && T && T.active && this.sel === T._ent) T.torna(); else if (this.sel && !(this.app.sky && this.app.sky.active)) this.go(this.sel); }        // nel cielo di un luogo due tocchi scelgono e basta: per partire c'è la ricerca. In viaggio, due tocchi sul corpo della tappa rimettono l'inquadratura; su un altro si parte per lui, e il viaggio aspetta
  }
  // trova l'elemento sotto il dito: prima i corpi (dentro il disco), poi quelli vicini, poi qualunque stella del catalogo
  _pick(x, y) {
    const view = this.view, app = this.app;
    let best = null, bd = 1e9;
    for (const c of this.items) {
      if (c.kind === 'muto' || (!c.show && c.kind !== 'body')) continue;
      if (c.kind === 'body' && !c.show && c.r < 6) continue;
      const d = Math.hypot(c.x - x, c.y - y);
      const reach = Math.max(c.r, 22);
      if (d > reach) continue;
      // più importante e più vicino al dito vincono; un corpo grande sotto il dito vince sulle stelle
      const score = d - (c.pri || 0) * 0.12 - (c.r > 22 && d < c.r ? 40 : 0);
      if (score < bd) { bd = score; best = c; }
    }
    if (best) return best;
    // stelle senza etichetta (tutto il catalogo HYG)
    const st = app.stars; if (!st || !app.fades || app.fades.starFade < 0.08) return null;
    const f = st.data.f, years = anniStelle(view.jd), cam = view.cam;
    let bi = -1, bm = 99, bdist = 28;
    for (let i = 0; i < st.data.count; i++) {
      const o = i * 8;
      const dx = (f[o] + f[o + 3] * years) * PC - cam[0], dy = (f[o + 1] + f[o + 4] * years) * PC - cam[1], dz = (f[o + 2] + f[o + 5] * years) * PC - cam[2];
      const z = dx * view.back[0] + dy * view.back[1] + dz * view.back[2];
      if (z >= 0) continue;
      const nx = (dx * view.right[0] + dy * view.right[1] + dz * view.right[2]) * view.proj[0] / -z, ny = (dx * view.up[0] + dy * view.up[1] + dz * view.up[2]) * view.proj[1] / -z;
      const sx = (nx * 0.5 + 0.5) * view.width, sy = (0.5 - ny * 0.5) * view.height;
      const d = Math.hypot(sx - x, sy - y);
      if (d > 28) continue;
      const dpc = Math.hypot(dx, dy, dz) / PC;
      const m = f[o + 6] + 5 * Math.log10(Math.max(dpc, 1e-6) / 10);
      if (m > 8) continue;
      // pesa la luminosità: una stella luminosa un po' più lontana batte una debole vicinissima
      const sc = d + m * 3.2;
      if (sc < bdist + bm * 3.2 && (bi < 0 || sc < bdist + bm * 3.2)) { bi = i; bm = m; bdist = d; }
    }
    if (bi >= 0) return { kind: 'star', starIndex: bi, ent: this.cat.get('s:' + bi) || null };
    return null;
  }

  pick(c) {
    let obj = null, ent = null;
    if (c.kind === 'star' && c.starIndex === this.app.starData.sunIndex) { obj = this.app.world.sun; ent = this.cat.get('sun'); }
    else if (c.kind === 'star') { ent = c.ent || { id: 's:' + c.starIndex }; obj = this.cat.ensure('s:' + c.starIndex); ent = this.cat.get('s:' + c.starIndex) || ent; }
    else { obj = c.obj; ent = this.cat.get(obj.id) || null; }
    if (!obj) return;
    this.select(obj, ent);
  }

  select(obj, ent) {
    // accetta anche una voce di catalogo: la trasforma nell'oggetto del mondo
    if (obj && !obj.dpos && obj.id) { ent = ent || obj; obj = this.cat.ensure(obj.id); }
    if (!obj) return;
    this.sel = obj; this.selEnt = ent || this.cat.get(obj.id) || null;
    const app = this.app;
    app.orbitIds.clear(); if (obj.parent) app.orbitIds.add(obj.id);
    this._refreshChip(true);
    $('#chip').hidden = this.sheetState !== 'closed';
    if (this.sheetState !== 'closed') this.renderSheet();
  }
  clearSel() { this.sel = null; this.selEnt = null; this.app.orbitIds.clear(); $('#chip').hidden = true; if (this.sheetState === 'peek') this.closeSheet(); }

  async _refreshChip(first) {
    if (!this.sel || !this.selEnt) { return; }
    const ent = this.selEnt, obj = this.sel;
    const nm = tr(ent.name || obj.name);
    $('#chip-name').textContent = nm;
    const kindKey = ent.deep ? ent.kind : obj.kind;
    const sub = ent.sub ? tr(ent.sub) : t('kind.' + (kindKey || 'place'));
    $('#chip-kind').textContent = sub;
    { const sk = $('#chip-sky'); if (sk) { sk.hidden = !canSky(obj); sk.textContent = t('skyFrom'); } const pg = $('#chip-piega'); pg.hidden = !PIEGATE.includes(ent.id); pg.textContent = tr({ it: 'La piega', en: 'The warp' }); }
    const token = ++this.cardToken;
    $('#chip-lead').textContent = '';
    try {
      const card = await composeCard(this.app, ent, obj);
      if (token !== this.cardToken) return;
      $('#chip-lead').textContent = card.lead ? tr(card.lead) : '';
      this._card = card;
    } catch (e) { console.warn(e); }
  }

  // viaggio: la camera raggiunge l'oggetto
  go(obj) {
    const app = this.app; if (app.sky && app.sky.active) app.sky.exit(true);        // dal cielo di un luogo non si vola: prima se ne esce (e solo dopo si calcola a che distanza fermarsi)
    app.fly(obj, { dist: this.cat.viewDistFor(obj) });
    if (this.sheetState === 'full') this._setSheet('half');
  }

  // ------------------------------------------------------------------------------------- scheda
  _bindSheet() {
    $('#sheet-x').onclick = () => this.closeSheet();
    $('#sheet-min').onclick = () => this.lowerSheet();
    $('#sheet-zitto').onclick = () => this._stopReading();
    this.app.on('audio', () => { $('#sheet-zitto').hidden = !this._reading(); if (this.sheetState === 'mini') this._syncMini(); });
    $('#mini-up').onclick = () => this.raiseSheet();
    $('#mini-title').onclick = () => this.raiseSheet();
    $('#mini-listen').onclick = () => {
      const r = this.app.rigel; if (!r) return;
      if (this._reading()) r.stop(); else r.readCard($('#sheet-body .card'), 'card');
      this._syncMini();
    };
    const sheet = $('#sheet'), grab = $('#sheet-grab');
    let drag = null;
    const H = () => sheet.getBoundingClientRect().height;
    const fy = { mini: () => H() - 64, peek: () => H() - 210, half: () => H() * 0.46, full: () => 0, closed: () => H() + 6 };
    const start = (e) => {
      if (window.innerWidth >= 900) return;
      drag = { y0: e.clientY, t0: performance.now(), base: fy[this.sheetState] ? fy[this.sheetState]() : fy.closed(), last: e.clientY, lt: performance.now(), v: 0 };
      sheet.classList.add('dragging'); e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId);
    };
    grab.addEventListener('pointerdown', start);
    $('#sheet-body').addEventListener('pointerdown', (e) => { if (this.sheetState === 'peek' && window.innerWidth < 900) { this._setSheet('half'); } });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dy = e.clientY - drag.y0;
      const now = performance.now(); drag.v = (e.clientY - drag.last) / Math.max(1, now - drag.lt); drag.last = e.clientY; drag.lt = now;
      sheet.style.setProperty('--giu', clamp(drag.base + dy, 0, H()) + 'px');
    });
    const end = (e) => {
      if (!drag) return;
      sheet.classList.remove('dragging');
      const cur = clamp(drag.base + (e.clientY - drag.y0), 0, H());
      sheet.style.removeProperty('--giu');
      const h = H();
      const pts = [['full', 0], ['half', h * 0.46], ['peek', h - 210], ['mini', h - 64], ['closed', h + 6]];
      let target = pts.reduce((a, b) => (Math.abs(b[1] - (cur + drag.v * 140)) < Math.abs(a[1] - (cur + drag.v * 140)) ? b : a))[0];
      drag = null;
      if (target === 'closed') this.closeSheet(); else this._setSheet(target);
    };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  }
  _setSheet(state) {
    this.sheetState = state;
    $('#sheet').dataset.state = state;
    if (state === 'half' || state === 'full' || state === 'mini') this.app.panels.push('sheet', () => this.closeSheet()); else this.app.panels.pop('sheet');
    this.hud.classList.toggle('sheet-open', state !== 'closed' && state !== 'mini' && window.innerWidth >= 900);
    clearInterval(this._miniT); if (state === 'mini') { this._syncMini(true); this._miniT = setInterval(() => this._syncMini(), 400); }
    $('#chip').hidden = state !== 'closed' || !this.sel;       // con la scheda aperta il cartiglio non serve
    this._updateSheetShift(true);
  }
  _updateSheetShift(force) {
    // con la scheda aperta il bersaglio si sposta al centro della parte di schermo che resta libera
    const wide = window.innerWidth >= 900, st = this.sheetState, bh = st === 'closed' && this.anat && this.anat.it ? $('#chip').offsetTop : 0;       // un buco nero sta in mezzo fra il percorso in alto e il cartiglio, e fra la scala e i bottoni se sono fuori
    const c = this.hud.classList, lato = bh > 0 && !wide && this.lati ? [c.contains('no-scala') || this.lati.via('scala') ? 0 : c.contains('scala-stretta') ? 44 : this.lati.larg + 12, c.contains('no-bottoni') || c.contains('lati-riga') || this.lati.via('bottoni') ? 0 : this.lati.fabs.classList.contains('due') ? 112 : 70] : [0, 0];
    const key = `${st}|${window.innerWidth}x${window.innerHeight}|${bh}|${lato}`;
    if (!force && key === this._shiftKey) return;
    this._shiftKey = key;
    let sx = (lato[1] - lato[0]) / 2 / window.innerWidth, sy = bh > 0 ? clamp(0.5 - (86 + bh) / 2 / window.innerHeight, 0, 0.2) : 0;
    if (st !== 'closed') {
      const sheet = $('#sheet'), W = window.innerWidth, H = window.innerHeight;
      if (wide) sx = st === 'mini' ? 0 : Math.min(0.3, ((sheet.offsetWidth + 14) / 2) / W);
      else {
        const sh = sheet.offsetHeight;
        const top = H - sh + (st === 'half' ? sh * 0.46 : st === 'peek' ? sh - 210 : st === 'mini' ? sh - 64 : 0);
        sy = Math.max(0, 0.5 - top / (2 * H));
      }
    }
    this.nav.shiftT = [sx, sy]; if (this.lati) this.lati.misura(true);
  }
  async openSheet() {
    if (!this.selEnt) return;
    let via = null; const attesa = setTimeout(() => { via = this.app.panels.toast(t('cardWait'), 20000); }, 700);      // i testi delle schede arrivano a parte: al primo ingresso, con la rete lenta, tardano. Lo dice, invece di restare muta
    try { await this.renderSheet(); } finally { clearTimeout(attesa); if (via) via(); }
    this._setSheet(window.innerWidth >= 900 ? 'full' : 'half');
  }
  async renderSheet() {
    if (!this.selEnt || !this.sel) return;
    this._stopReading();
    const token = ++this.cardToken;
    const card = await composeCard(this.app, this.selEnt, this.sel);
    if (token !== this.cardToken) return;
    const body = $('#sheet-body');
    body.innerHTML = '';
    body.append(renderCard(card));
    body.scrollTop = 0;
    // la scheda propone di arrivare lì, se non ci siamo già
    const goBtn = el('button', { class: 'btn primary', style: 'margin: 6px 0 22px' }, t('go'));
    goBtn.onclick = () => this.go(this.sel);
    body.querySelector('.card-head').append(goBtn);
    if (this.app.features.studio) body.querySelector('.card-head').append(el('button', { class: 'btn', style: 'margin: 6px 0 22px 8px', onclick: () => { this.closeSheet(); this.app.studio.start({ move: 'scheda' }); } }, getLang() === 'it' ? 'Video' : 'Video'));
    const film = this.app.inizio && DALLE_SCHEDE[this.selEnt.id];                                   // dall'universo, dalla prima luce o dalla rete delle galassie: il film di come sono nati
    // la voce di Rigel legge la scheda (il tasto compare solo se qualcosa è registrato: lo si sa quando arriva l'elenco)
    if (this.app.rigel && this.app.rigel.supported) {
      const lb = el('button', { class: 'btn rg-listen', hidden: true, style: 'margin: 6px 0 22px 8px', 'data-rg-listen': 'card', onclick: () => this.app.rigel.readCard(body.querySelector('.card'), 'card') });
      body.querySelector('.card-head').append(lb); this.app.rigel._syncButtons();
      this.app.rigel.decorateCard(body.querySelector('.card'), lb);                        // e un altoparlante accanto alle sezioni che hanno la voce registrata
    }
    if (this.selEnt.id === 'accoddi' && this.app.altare) body.querySelector('.card-head').append(el('button', { class: 'btn da-film', html: ICONS.altare + `<span>${getLang() === 'it' ? 'Com’era: guardalo in 3D' : 'As it was: see it in 3D'}</span>`, onclick: () => { this.closeSheet(); this.app.altare.apri(); } }));
    if (PIEGATE.includes(this.selEnt.id)) body.querySelector('.card-head').append(el('button', { class: 'btn da-film', html: ICONS.piega + `<span>${getLang() === 'it' ? 'Guarda la piega del disco' : 'See the warp of the disc'}</span>`, onclick: () => { this.closeSheet(); this.goEntity(this.cat.get('piega')); } }));
    if (film) body.querySelector('.card-head').append(el('button', { class: 'btn da-film', html: ICONS.inizio + `<span>${getLang() === 'it' ? 'Guarda come è nato' : 'See how it was born'}</span>`, onclick: () => { this.closeSheet(); this.app.inizio.apri(...film); } }));
    const rel = this._relatives(this.sel);
    if (rel.length) {
      const row = el('div', { class: 'goto-row' }, el('h4', {}, t('goFrom')), el('div', { class: 'goto-chips' }, ...rel.map((o) => el('button', { onclick: () => { this.select(o); this.go(o); } }, tr(o.name)))));
      body.querySelector('.card-head').after(row);
    }
    if (this.sheetState === 'mini') this._syncMini(true);
  }
  // dove si può andare da un corpo: il suo «genitore», i suoi corpi maggiori o, se non ne ha, i suoi vicini
  _relatives(o) {
    const out = [], ok = (b) => b && b !== o && b.id && b.name && !out.includes(b) && !['intro-focus'].includes(b.id);
    const KIND = ['planet', 'moon', 'dwarf'];
    const big = (arr, n) => arr.filter((c) => KIND.includes(c.kind)).sort((a, b) => (b.R || 0) - (a.R || 0)).slice(0, n);
    if (o.parent && ok(o.parent)) out.push(o.parent);
    for (const c of big(o.children || [], 6)) if (ok(c)) out.push(c);
    if (out.length < 3 && o.parent) for (const c of big(o.parent.children || [], 5)) if (ok(c) && out.length < 6) out.push(c);
    return out.slice(0, 7);
  }
  closeSheet() { this._stopReading(); this._setSheet('closed'); }
  // abbassa la scheda a una barra sottile: la scena si vede tutta e Rigel continua a parlare
  lowerSheet() { if (this.sheetState !== 'closed') this._setSheet('mini'); }
  raiseSheet() { if (this.sheetState === 'mini') this._setSheet(window.innerWidth >= 900 ? 'full' : 'half'); }
  _reading() { const r = this.app.rigel; return !!(r && r._speaking && r._cur && /^(card|sec-)/.test(r._cur.id)); }
  // la barra abbassata: titolo, e il tasto della voce (solo se la scheda ha qualcosa di registrato)
  _syncMini(first) {
    const lb = $('#sheet-body .rg-listen[data-rg-listen="card"]'), b = $('#mini-listen');
    if (first) { const ti = $('#sheet-body .card-title'); $('#mini-title').textContent = ti ? ti.textContent : ''; }
    b.hidden = !lb || lb.hidden;
    const on = this._reading();
    b.classList.toggle('on', on); b.innerHTML = on ? ICONS.pause : ICONS.volume;
    b.setAttribute('aria-label', on ? t('rgStop') : t('rgListen'));
  }
  _stopReading() { const r = this.app.rigel; if (r && r._cur && /^(card|sec-)/.test(r._cur.id)) r.stop(); }

  // ------------------------------------------------------------------------------------- ricerca
  _bindSearch() {
    const q = $('#q');
    const run = () => this._results(q.value);
    q.addEventListener('input', run);
    q.addEventListener('keydown', (e) => {
      const li = [...$('#q-res').children]; let i = li.findIndex((x) => x.classList.contains('on'));
      if (e.key === 'ArrowDown') { e.preventDefault(); li[i]?.classList.remove('on'); li[Math.min(li.length - 1, i + 1)]?.classList.add('on'); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); li[i]?.classList.remove('on'); li[Math.max(0, i - 1)]?.classList.add('on'); }
      else if (e.key === 'Enter') { (li[Math.max(0, i)] || li[0])?.click(); }
      else if (e.key === 'Escape') this.closeSearch();
    });
    $('#q-x').onclick = () => this.closeSearch();
    this._bindMic();
    $('#search').addEventListener('pointerdown', (e) => { if (e.target.id === 'search') this.closeSearch(); });
  }
  // ricerca vocale: il riconoscimento del browser (Chrome su Android lo fa con la rete); si nasconde se il browser non ce l'ha
  _bindMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $('#q-mic');
    if (!SR) return;
    mic.hidden = false; mic.innerHTML = ICONS.mic;
    const st = el('div', { class: 'q-status', hidden: true, role: 'status', 'aria-live': 'polite' }); $('#q-hint').before(st);
    this._micStatus = (txt) => { st.hidden = !txt; st.textContent = txt || ''; };
    mic.onclick = () => { if (this._rec) this._stopMic(); else this._startMic(SR); };
  }
  _stopMic() { const r = this._rec; this._rec = null; const m = $('#q-mic'); if (m) { m.classList.remove('on'); m.setAttribute('aria-label', t('micStart')); } if (r) { try { r.abort(); } catch (e) { /* niente */ } } }
  _startMic(SR) {
    const mic = $('#q-mic'), q = $('#q');
    if (this.app.rigel) this.app.rigel.stop();                    // la voce di Rigel non deve finire nel microfono
    if (navigator.onLine === false) { this._micStatus(t('micOffline')); return; }
    const r = new SR();
    r.lang = getLang() === 'en' ? 'en-US' : 'it-IT'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
    let final = null, err = null;
    r.onresult = (ev) => {
      const res = ev.results[ev.results.length - 1];
      q.value = res[0].transcript; this._results(q.value);
      if (res.isFinal) final = [...res].map((a) => a.transcript);
    };
    r.onerror = (ev) => { err = ev.error; };
    r.onend = () => {
      if (this._rec !== r) return;
      this._stopMic();
      if (final) { this._micDone(final); return; }
      this._micStatus(err === 'not-allowed' || err === 'service-not-allowed' ? t('micDenied') : err === 'network' ? t('micOffline') : err && err !== 'no-speech' && err !== 'aborted' ? t('micFail') : t('micNoSpeech'));
    };
    try { r.start(); } catch (e) { this._micStatus(t('micFail')); return; }
    this._rec = r; mic.classList.add('on'); mic.setAttribute('aria-label', t('micStop'));
    this._micStatus(t('micListening'));
  }
  // la frase detta: si tolgono le formule («vai a», «portami su») e si prova ogni alternativa del riconoscimento
  _micDone(alts) {
    const lead = /^(?:cerca|trova|mostrami|mostra|portami (?:a|su|da|verso|al|alla|allo|in)|portami|andiamo (?:a|su|da|verso|al|alla|in)|vai (?:a|su|da|verso|al|alla|allo|in)|vai|voglio vedere|fammi vedere|show me|take me to|go to|find|search for|search|show|where is)\s+(?:(?:il|lo|la|l'|i|gli|le|un|una|the|a)\s+)?/i;
    const clean = (s) => s.trim().replace(lead, '').replace(/[.?!,]+$/g, '').trim();
    let pick = null;
    for (const a of alts) { const c = clean(a); if (!c) continue; const ents = this.cat.search(c, 12); if (ents.length) { pick = { c, ents }; break; } }
    if (!pick) { $('#q').value = clean(alts[0]); this._results($('#q').value); this._micStatus(`${t('micHeard')} «${alts[0].trim()}»${$('#q-res .q-altare') ? '' : ' · ' + t('resultNone')}`); return; }
    $('#q').value = pick.c; this._results(pick.c);
    this._micStatus(`${t('micHeard')} «${alts[0].trim()}»`);
    const exact = pick.ents.find((e) => norm(tr(e.name)) === norm(pick.c));
    if (exact || pick.ents.length === 1) this.goEntity(exact || pick.ents[0]);        // un nome preciso: ci si va subito; se è ambiguo resta l'elenco da toccare
  }
  openSearch() { if (this.app.inizio) import('./iniziodati.js').catch(() => {}); this._stopMic(); this._micStatus && this._micStatus(''); $('#search').hidden = false; this._hideSettings(); const q = $('#q'); q.value = ''; this._results(''); setTimeout(() => q.focus(), 30); this.app.panels.push('search', () => this._hideSearch()); }
  _hideSearch() { this._stopMic(); $('#search').hidden = true; $('#q').blur(); }
  closeSearch() { this._hideSearch(); this.app.panels.pop('search'); }
  _results(text) {
    const ul = $('#q-res'); ul.innerHTML = '';
    let ents;
    if (!text.trim()) ents = ['earth', 'moon', 'saturn', 's:22576', 'sgra', 'm31', 'tarantula', 'jupiter'].map((id) => this.cat.get(id)).filter(Boolean).concat(this.cat.search('rigel', 1)).slice(0, 8);
    else ents = this.cat.search(text, 12);
    $('#q-hint').hidden = !!text.trim(); ul.dataset.q = text; const altare = this._altare(text, !ents.length); if (altare && !ents.length) ul.append(altare); this._teorie(text, ul);
    if (text.trim() && !ents.length && !altare) { ul.append(el('li', {}, el('span', { class: 'rn' }, t('resultNone')))); return; }
    ents.forEach((e, i) => {
      const sub = e.sub ? tr(e.sub) : t('kind.' + e.kind);
      const li = el('li', { class: i === 0 && text.trim() ? 'on' : '' }, el('span', { class: 'rn' }, tr(e.name)), el('span', { class: 'rs' }, sub));
      li.onclick = () => this.goEntity(e);
      ul.append(li); if (altare && e.id === 'accoddi') ul.append(altare);
    });
    if (altare && !altare.isConnected) ul.append(altare);
  }
  // l'altare com'era si trova per nome o per parola («ziggurat», «tempio rosso»): sta subito sotto il luogo
  _altare(text, solo) {
    const w = norm(text).split(' ').filter(Boolean), it = getLang() === 'it', p = 'monte d accoddi com era altare ricostruzione tempio rosso ziggurat preistoria nuragico prenuragico altar reconstruction red temple'.split(' ');
    if (!this.app.altare || norm(text).length < 3 || !w.every((x) => p.some((y) => y.startsWith(x)))) return null;
    return el('li', { class: 'q-altare' + (solo ? ' on' : ''), onclick: () => { this.closeSearch(); this.app.altare.apri(); } }, el('span', { class: 'rn' }, it ? 'Monte d’Accoddi com’era' : 'Monte d’Accoddi as it was'), el('span', { class: 'rs' }, it ? 'Ricostruzione in 3D' : '3D reconstruction'));
  }
  // anche le teorie sulla nascita dell'universo si trovano per nome, per autore o per parola: stanno in fondo ai risultati, o da sole se nel cielo non c'è niente con quel nome
  async _teorie(text, ul) {
    const app = this.app, n = norm(text); if (n.length < 3 || !app.inizio) return; let D; try { D = await import('./iniziodati.js'); } catch (e) { return; } if (ul.dataset.q !== text) return;
    const w = n.split(' '), sta = (...v) => { const p = norm(v.join(' ')).split(' '); return w.every((x) => p.some((y) => y.startsWith(x))); }, voci = [];
    if (sta('come è nato l universo nascita origine inizio cosmo creazione teorie how was the universe born origin birth theories')) voci.push([getLang() === 'it' ? 'Come è nato l’universo?' : 'How was the universe born?', getLang() === 'it' ? 'Il film e sedici teorie' : 'The film and sixteen theories', undefined, false]);
    for (const t of D.TEORIE) if (sta(t.nome.it, t.nome.en, t.corto.it, t.corto.en, t.chi.it, t.id === 'bigbang' ? 'inflazione inflation' : t.id === 'multi' ? 'universi paralleli bolle' : t.id === 'corde' ? 'stringhe strings' : t.id === 'bianco' ? 'cadere dentro un buco nero wormhole rovelli' : '')) voci.push([tr(t.nome), getLang() === 'it' ? 'Nascita dell’universo · film' : 'Birth of the universe · film', t.id, true]);
    if (!voci.length) return; const vuoto = !this.cat.search(text, 1).length && !ul.querySelector('.q-altare'); if (vuoto) { ul.innerHTML = ''; this._micStatus && this._micStatus(''); }
    voci.slice(0, 5).forEach(([nome, sub, id, film], i) => ul.append(el('li', { class: vuoto && !i ? 'on' : '', onclick: () => { this.closeSearch(); app.inizio.apri(id, film); } }, el('span', { class: 'rn' }, nome), el('span', { class: 'rs' }, sub))));
  }
  goEntity(e) {
    this.closeSearch();
    let o = this.cat.ensure(e.id);
    if (!o) return;
    if (e.kind === 'constellation') { this._lookAtConstellation(e); return; }
    this.select(o, e);
    this.go(o);
  }
  // una costellazione cercata o toccata: si va a vederla nel cielo del tuo luogo, evidenziata (o, senza «Cielo da qui», alla Terra)
  _lookAtConstellation(e) {
    const app = this.app;
    if (app.here && app.here.showConstellation(e.id.slice(4))) return;
    const o = this.cat.ensure(e.id); if (o) { this.select(o, e); this.go(o); }
  }

  // ------------------------------------------------------------------------------------- impostazioni
  openSettings(section) { $('#settings').hidden = false; this._hideSearch(); this.app.panels.pop('search'); this._buildSettings(); if (section === 'credits') { const c = $('#set-credits'); c && c.scrollIntoView(); } this.app.panels.push('settings', () => this._hideSettings()); }
  _hideSettings() { $('#settings').hidden = true; }
  closeSettings() { this._hideSettings(); this.app.panels.pop('settings'); }
  _buildSettings() {
    const box = $('#settings-body'); if (!box) return;
    const app = this.app, s = this.s;
    box.innerHTML = '';
    const head = el('div', { class: 'set-h' }, el('h2', {}, t('settings')), el('button', { class: 'ib', html: ICONS.close, onclick: () => this.closeSettings(), 'aria-label': t('close') }));
    box.append(head);
    const seg = (items, cur, on) => { const d = el('div', { class: 'seg' }); for (const [k, label] of items) d.append(el('button', { class: k === cur ? 'on' : '', onclick: () => on(k) }, label)); return d; };
    const grp = (title, ...kids) => el('div', { class: 'set-g' }, el('h4', {}, title), ...kids);
    const toggle = (label, on, fn) => { const sw = el('span', { class: 'sw' + (on ? ' on' : '') }); const r = el('button', { class: 'tg', role: 'switch', 'aria-checked': String(on), onclick: () => fn(!on) }, el('span', {}, label), sw); return r; };
    // grafica
    box.append(grp(t('graphics'), seg(QUALITY_ORDER.map((q) => [q, t('q_' + q)]), s.quality, (q) => { s.quality = q; s.mia = true; dimentica(); app.setQuality(q); this._save(); this._buildSettings(); }), el('p', { class: 'set-note' }, livello() ? t('qFermo') : t('qHelp'))));
    // suono
    const so = app.sound, sset = (k, v) => { so.set(k, v); this._buildSettings(); };
    const rowl = (label, node) => el('div', { class: 'set-r' }, el('span', {}, label), node);
    const vol = el('input', { type: 'range', min: 0, max: 1, step: 0.01, value: s.soundVol, 'aria-label': t('soundVol'), oninput: (e) => so.setVolume(+e.target.value) });
    box.append(grp(t('sound'), toggle(t('soundOn'), so.on, (v) => { so.enable(v); this._buildSettings(); }),
      ...(so.on ? [
        toggle(t('soundAtm'), s.soundAtm, (v) => sset('soundAtm', v)), toggle(t('soundOrb'), s.soundOrb, (v) => sset('soundOrb', v)), toggle(t('soundCue'), s.soundCue, (v) => sset('soundCue', v)),
        rowl(t('tuning'), seg([['armonica', t('tuneHarm')], ['fedele', t('tuneTrue')]], s.soundTune, (k) => sset('soundTune', k))),
        rowl(t('soundColor'), seg([['luminoso', t('colLight')], ['profondo', t('colDeep')]], s.soundColor, (k) => sset('soundColor', k))),
        rowl(t('timbre'), seg([['arpa', t('tb_arpa')], ['cristallo', t('tb_crystal')], ['pura', t('tb_pure')], ['organo', t('tb_organ')]], s.soundTimbre, (k) => sset('soundTimbre', k))),
        rowl(t('soundVol'), vol)] : []),
      el('p', { class: 'set-note' }, t('soundNote'))));
    // la voce
    if (app.rigel) box.append(app.rigel.settingsGroup({ grp, toggle, seg, rowl, rebuild: () => this._buildSettings() }));
    // lingua
    box.append(grp(t('language'), seg([['it', 'Italiano'], ['en', 'English']], getLang(), (l) => setLang(l))));
    // scala
    box.append(grp(t('scale'), seg([['r', t('scaleReadable')], ['t', t('scaleTrue')]], s.scaleTrue ? 't' : 'r', (k) => { s.scaleTrue = k === 't'; app.mixTarget = s.scaleTrue ? 1 : 0; this.nav.scala(); this._save(); this.updateFabs(); this._buildSettings(); }), el('p', { class: 'set-note' }, s.scaleTrue ? t('scaleHelpTrue') : t('scaleHelpReadable'))));
    // vista
    box.append(grp(t('view'), seg([['3d', t('view3d')], ['tav', t('viewTavola')]], this.nav.tavola ? 'tav' : '3d', (k) => { this.nav.tavola = k === 'tav'; this.updateFabs(); this._buildSettings(); }),
      toggle(t('dragInvert'), s.invertX !== false, (v) => { s.invertX = v; this.nav.invertX = v; this._save(); this._buildSettings(); }), el('p', { class: 'set-note' }, t('dragInvertNote')),
      toggle(t('acceso'), s.acceso !== false, (v) => { s.acceso = v; if (v) awake.hold('app'); else awake.release('app'); this._save(); this._buildSettings(); }), el('p', { class: 'set-note' }, t('accesoNote'))));
    // livelli
    const lays = [['orbits', 'lOrbits'], ['labels', 'lLabels'], ['constellations', 'lConst'], ['belts', 'lBelts'], ['markers', 'lMarkers'], ['smallOrbits', 'lSmall'], ['gravity', 'lGravity']];
    box.append(grp(t('layers'), ...lays.map(([k, lab]) => toggle(t(lab), !!app.layers[k], (v) => { app.layers[k] = v; s.layers[k] = v; this._save(); this._buildSettings(); }))));
    // identità
    box.append(grp(t('identity'), seg([['A', t('idA')], ['B', t('idB')], ['C', t('idC')]], s.identity, (k) => { s.identity = k; document.documentElement.dataset.identity = k; this._save(); this._buildSettings(); this.lati.larghezza(); })));
    // schermo intero e installazione
    const act = el('div', { class: 'seg' });
    act.append(el('button', { onclick: () => this._fullscreen() }, t('fullscreen')));
    if (this.app.installPrompt) act.append(el('button', { onclick: () => installa(this.app) }, t('install')));
    if (CASA && ANDROID) act.append(el('button', { onclick: () => apriInChrome((x) => app.panels.toast(x, 7000)) }, getLang() === 'it' ? 'Apri in Chrome' : 'Open in Chrome'));
    box.append(grp('', act));
    // apertura
    if (app.intro) box.append(grp(t('intro'), el('div', { class: 'seg' }, el('button', { onclick: () => app.intro.start() }, t('replayIntro'))), el('p', { class: 'set-note' }, t('replayIntroNote'))));
    // crediti
    box.append(this._credits());
  }
  _fullscreen() { const d = document, e = d.documentElement; try { if (!d.fullscreenElement) e.requestFullscreen && e.requestFullscreen(); else d.exitFullscreen(); } catch (x) { /* niente */ } }
  _credits() {
    const L = getLang();
    const g = el('div', { class: 'set-g credits', id: 'set-credits' }, el('h4', {}, t('credits')));
    const P = (it, en) => el('p', { html: L === 'it' ? it : en });
    g.append(el('p', { class: 'sig' }, t('madeBy')));
    // l'indirizzo si compone qui: scritto intero, finirebbe negli elenchi di chi manda pubblicità
    const posta = ['kosmico.app', 'gmail.com'].join('@');
    g.append(el('p', {}, 'Instagram: ', el('a', { href: 'https://www.instagram.com/kosmico.app', target: '_blank', rel: 'noopener' }, '@kosmico.app')));
    g.append(el('p', {}, t('scrivi') + ' ', el('a', { href: 'mailto:' + posta }, posta)));
    g.append(P('Stelle: catalogo <a href="https://github.com/astronexus/HYG-Database" target="_blank" rel="noopener">HYG v4.1</a> (CC BY-SA 4.0). Costellazioni: <a href="https://github.com/ofrohn/d3-celestial" target="_blank" rel="noopener">d3-celestial</a> (BSD-3). Esopianeti: <a href="https://exoplanetarchive.ipac.caltech.edu" target="_blank" rel="noopener">NASA Exoplanet Archive</a>.',
      'Stars: <a href="https://github.com/astronexus/HYG-Database" target="_blank" rel="noopener">HYG v4.1</a> catalogue (CC BY-SA 4.0). Constellations: <a href="https://github.com/ofrohn/d3-celestial" target="_blank" rel="noopener">d3-celestial</a> (BSD-3). Exoplanets: <a href="https://exoplanetarchive.ipac.caltech.edu" target="_blank" rel="noopener">NASA Exoplanet Archive</a>.'));
    g.append(P('Orbite e posizioni: NASA/JPL (Horizons, Small-Body Database) e <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noopener">Astronomy Engine</a> (MIT). Texture dei corpi: <a href="https://github.com/nasa/NASA-3D-Resources" target="_blank" rel="noopener">NASA 3D Resources</a> (pubblico dominio), per Mercurio, Saturno e i suoi anelli, e per la Via Lattea nell’immagine di anteprima del link, <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a> (CC BY 4.0). Nebulose in 3D: modelli NASA/CXC/SAO, NASA/STScI, INAF (S. Orlando) e RIKEN (G. Ferrand); fotografie NASA, ESA, ESO e NOIRLab, ritagliate e senza stelle. I crediti di ognuna sono nella sua scheda, alla voce «Forma in 3D».',
      'Orbits and positions: NASA/JPL (Horizons, Small-Body Database) and <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noopener">Astronomy Engine</a> (MIT). Body textures: <a href="https://github.com/nasa/NASA-3D-Resources" target="_blank" rel="noopener">NASA 3D Resources</a> (public domain), and for Mercury, Saturn and its rings, and for the Milky Way in the link preview image, <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a> (CC BY 4.0). 3D nebulae: models by NASA/CXC/SAO, NASA/STScI, INAF (S. Orlando) and RIKEN (G. Ferrand); photographs by NASA, ESA, ESO and NOIRLab, cropped and with stars removed. Credits for each are in its card, under “3D shape”.'));
    g.append(P('Universo lontano: galassie misurate da <a href="https://data.desi.lbl.gov/doc/releases/dr1/" target="_blank" rel="noopener">DESI, Data Release 1</a> (CC BY 4.0, <a href="https://arxiv.org/abs/2503.14745" target="_blank" rel="noopener">DESI Collaboration 2025</a>), galassie vicine da <a href="https://github.com/mattiaverga/OpenNGC" target="_blank" rel="noopener">OpenNGC</a> (CC BY-SA 4.0), radiazione cosmica di fondo NASA / WMAP Science Team (pubblico dominio). Dove nessuno ha ancora misurato, i punti più tenui sono un riempimento calcolato, non galassie vere. Le bolle oltre l’orizzonte sono un’ipotesi disegnata. La Via Lattea vista da fuori e le spirali vicine sono disegni fatti per Kosmico su misure pubblicate, non fotografie.',
      'Distant universe: galaxies measured by <a href="https://data.desi.lbl.gov/doc/releases/dr1/" target="_blank" rel="noopener">DESI, Data Release 1</a> (CC BY 4.0, <a href="https://arxiv.org/abs/2503.14745" target="_blank" rel="noopener">DESI Collaboration 2025</a>), nearby galaxies from <a href="https://github.com/mattiaverga/OpenNGC" target="_blank" rel="noopener">OpenNGC</a> (CC BY-SA 4.0), cosmic microwave background NASA / WMAP Science Team (public domain). Where nobody has measured yet, the fainter points are a computed filling, not real galaxies. The bubbles beyond the horizon are a drawn hypothesis. The Milky Way seen from outside and the nearby spirals are drawings made for Kosmico from published measurements, not photographs.'));
    g.append(P('Come è nato l’universo: tempi, temperature e distanze sono calcolati con le misure del satellite <a href="https://arxiv.org/abs/1807.06209" target="_blank" rel="noopener">Planck</a> (2018); la rete cosmica è una simulazione fatta per Kosmico, sedici milioni di punti che si attirano per 13,8 miliardi di anni; la prima luce è la mappa vera di WMAP (NASA). Per ogni teoria sono scritti gli articoli da cui viene. Stelle di neutroni, SN 1987A e 3C 273: modelli costruiti sui numeri pubblicati (missione NICER della NASA, telescopio Hubble, osservatorio Chandra, strumento GRAVITY dell’ESO); le fonti sono nelle schede.',
      'How the universe was born: times, temperatures and distances are computed from the measurements of the <a href="https://arxiv.org/abs/1807.06209" target="_blank" rel="noopener">Planck</a> satellite (2018); the cosmic web is a simulation made for Kosmico, sixteen million points attracting one another for 13.8 billion years; the first light is the real WMAP map (NASA). Each theory lists the papers it comes from. Neutron stars, SN 1987A and 3C 273: models built on published numbers (NASA’s NICER mission, the Hubble telescope, the Chandra observatory, ESO’s GRAVITY instrument); the sources are in the cards.'));
    g.append(P('Grafica 3D: <a href="https://threejs.org" target="_blank" rel="noopener">three.js</a> (MIT). Caratteri: Manrope, Inter, JetBrains Mono (SIL OFL 1.1).',
      '3D graphics: <a href="https://threejs.org" target="_blank" rel="noopener">three.js</a> (MIT). Typefaces: Manrope, Inter, JetBrains Mono (SIL OFL 1.1).'));
    g.append(P('Nomi delle stelle: elenco approvato dall’Unione Astronomica Internazionale (WGSN); le etimologie sono scritte a mano. Eventi del cielo (fasi, eclissi, stagioni, opposizioni, elongazioni) calcolati sul dispositivo con Astronomy Engine; sciami meteorici dal calendario dell’International Meteor Organization.',
      'Star names: list approved by the International Astronomical Union (WGSN); the etymologies are hand-written. Sky events (phases, eclipses, seasons, oppositions, elongations) are computed on the device with Astronomy Engine; meteor showers follow the International Meteor Organization calendar.'));
    g.append(P('Laboratorio delle orbite: dati veri di Kepler-16 e TRAPPIST-1 (periodi: Agol e colleghi 2021) e la figura a otto di Moore (1993), dimostrata da Chenciner e Montgomery (2000). Il Sole nel tempo: modelli di evoluzione solare (Sackmann, Boothroyd e Kraemer 1993; Schröder e Smith 2008), numeri arrotondati; zona abitabile secondo Kopparapu e colleghi (2013). Origine: età dei primi solidi (4,567 miliardi di anni) e dell’urto che formò la Luna (circa 4,5), dalla cosmochimica meteoritica e dalle simulazioni dell’impatto gigante.',
      'Orbit lab: real data for Kepler-16 and TRAPPIST-1 (periods: Agol et al. 2021) and Moore’s figure-eight (1993), proved by Chenciner and Montgomery (2000). The Sun in time: solar-evolution models (Sackmann, Boothroyd and Kraemer 1993; Schröder and Smith 2008), rounded numbers; habitable zone after Kopparapu et al. (2013). Origin: age of the first solids (4.567 billion years) and of the Moon-forming impact (about 4.5), from meteorite cosmochemistry and giant-impact simulations.'));
    g.append(P('Voce: sintetica, generata con l’intelligenza artificiale di Google (Gemini, voce «Iapetus») e registrata in anticipo sui testi dell’app. Non c’è nessun’altra voce: dove manca la registrazione, il testo resta da leggere.',
      'Voice: synthetic, generated with Google’s AI (Gemini, voice “Iapetus”) and recorded in advance from the app’s texts. There is no other voice: where there is no recording, the text stays to read.'));
    return g;
  }

  _key(e) {
    if (e.target.tagName === 'INPUT' && e.target.id === 'q') return;
    if (e.key === '/') { e.preventDefault(); this.openSearch(); }
    else if (e.key === 'Escape') { if (this.app.panels.closeTop()) return; if (!$('#search').hidden) this.closeSearch(); else if (!$('#settings').hidden) this.closeSettings(); else if (this.sheetState !== 'closed') this.closeSheet(); else if (this.sel) this.clearSel(); }
    else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); this.app.playing = !this.app.playing; this.updateTime(true); }
    else if (e.key === 't' || e.key === 'T') { this.nav.tavola = !this.nav.tavola; this.updateFabs(); }
  }
}
