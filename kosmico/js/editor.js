// Costruisci un viaggio: ti muovi nel cielo, tocchi «Aggiungi tappa» e Kosmico ricorda dove sei (corpo, distanza, angolo, data), oppure cerchi la tappa per nome.
// Gli dai un nome, un colore, un simbolo e le tue parole quando vuoi: ogni modifica si salva da sola. Il viaggio resta sul telefono, si registra nello Studio
// e si manda a un amico con un link (tutto nell'indirizzo, senza server). Com'è fatto un viaggio: mieiviaggi.js.
import { el } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { pill } from './kit.js';
import { composeCard } from './cards.js';
import { MAX, SIMBOLI, PASSI, uid, tintaNuova, rileggi, nomeAuto, nomeDi, tappeInFila, durata, codifica, decodifica } from './mieiviaggi.js';

const KEY = 'kosmico.mytours';
const S = (it, en) => ({ it, en });
const T = (it, en) => (getLang() === 'it' ? it : en);
const quante = (n) => T(`${n} ${n === 1 ? 'tappa' : 'tappe'}`, `${n} ${n === 1 ? 'stop' : 'stops'}`);
const copia = (o) => JSON.parse(JSON.stringify(o));

export class Editor {
  constructor(app) {
    this.app = app; this.list = this._load();
    // draft: il viaggio aperto (lo stesso oggetto che sta nell'elenco); orig: com'era quando l'hai aperto; mode: «add» aggiungi tappe in volo, «frame» rifai la vista di una tappa (at)
    this.draft = null; this.orig = null; this.mode = null; this.at = -1; this.bar = null; this.panel = null; this.listPanel = null;
    onLang(() => { if (this.bar) this._barRender(); if (this.panel) this._renderEdit(); if (this.listPanel) this._renderList(); });
    app.on('tourend', (tour, silent) => this._endPreview(tour, silent));
    window.addEventListener('hashchange', () => { const t = this.parseLink(location.hash); if (t) { this._clearHash(); this.offer(t); } });
  }
  // ------------------------------------------------------------------------------------- archivio sul telefono
  _load() {
    let was = null; try { was = localStorage.getItem(KEY); } catch (e) { /* niente */ }
    const l = rileggi(was), now = JSON.stringify(l);
    if (l.length && now !== was) { try { localStorage.setItem(KEY, now); } catch (e) { /* niente */ } }      // i colori dati ai viaggi di prima restano gli stessi
    return l;
  }
  _save() { try { localStorage.setItem(KEY, JSON.stringify(this.list)); } catch (e) { this.app.panels.toast(S('Non riesco a salvare: la memoria del browser è piena.', 'Cannot save: browser storage is full.')); } }
  get(id) { return this.list.find((t) => t.id === id) || null; }
  nome(t) { return nomeDi(t, getLang()); }
  tours() { return this.list.filter((t) => t.steps.length).map((t) => this.asTour(t)); }
  // il viaggio nel formato di quelli guidati (nome bilingue, testo di ogni tappa)
  asTour(t) {
    const n = this.nome(t), d = t.desc || tappeInFila(t.steps);
    return { id: t.id, custom: true, name: { it: n, en: n }, blurb: { it: d, en: d }, pace: PASSI[t.pace] || 1, sound: !!t.music,
      steps: t.steps.map((s) => ({ ...s, it: s.it ?? s.en ?? '', en: s.en ?? s.it ?? '', ...(s.cap ? { cap: { it: s.cap, en: s.cap } } : {}) })) };
  }

  // ------------------------------------------------------------------------------------- i miei viaggi: le stesse schede in «Viaggi» e in «Costruisci un viaggio»
  cards(box) {
    this.list.forEach((t, i) => {
      const min = Math.max(1, Math.round(durata(t.steps, getLang(), t.pace) / 60)), n = this.nome(t);
      const act = (label, icon, run, cls = '') => el('button', { class: 'mt-a ' + cls, 'aria-label': `${label}: ${n}`, onclick: run }, el('span', { html: ICONS[icon] }), label);
      box.append(el('article', { class: 'mt-card', 'data-id': t.id, style: `--hue:${t.hue};--i:${i}` },
        el('button', { class: 'mt-go', onclick: () => this.watch(t) },
          el('span', { class: 'hc-i', html: ICONS[t.icon] }), el('span', { class: 'tc-n' }, n), el('span', { class: 'tc-b' }, t.desc || tappeInFila(t.steps) || T('Ancora senza tappe: tocca per aggiungerle.', 'No stops yet: tap to add them.')),
          el('span', { class: 'tc-m' }, el('span', {}, quante(t.steps.length)), t.steps.length ? el('span', {}, `${min} min`) : null, t.music ? el('span', {}, T('con musica', 'with music')) : null),
          el('span', { class: 'mt-play', html: ICONS[t.steps.length ? 'play' : 'plus'] })),
        el('div', { class: 'mt-acts' },
          act(T('Personalizza', 'Customise'), 'edit', () => this.edit(t)), act(T('Invia', 'Send'), 'share', () => this.shareTour(t)),
          act('Video', 'camera', () => this.record(t)), act(T('Elimina', 'Delete'), 'trash', () => this.remove(t), 'via'))));
    });
  }
  watch(t) { if (!t.steps.length) { this.edit(t); return; } this.app.panels.closeAll(); this.app.tours.start(this.asTour(t)); }
  _refresh() { if (this.listPanel) this._renderList(); if (this.app.tours) this.app.tours._buildList(); }
  // eliminare è immediato, ma per qualche secondo si può tornare indietro
  remove(t) {
    const i = this.list.indexOf(t), n = this.nome(t); if (i < 0) return;
    if (this.draft === t) { this._close(); this._showBar(false); this.draft = this.mode = null; }
    this.list.splice(i, 1); this._save(); this._refresh();
    this.app.panels.toast(T(`«${n}» eliminato`, `“${n}” deleted`), 7000, { label: S('Annulla', 'Undo'), run: () => { this.list.splice(Math.min(i, this.list.length), 0, t); this._save(); this._refresh(); } });
  }
  removeAll() {
    const was = this.list; if (!was.length) return;
    this._close(); this._showBar(false); this.draft = this.mode = null; this.list = []; this._save(); this._refresh();
    this.app.panels.toast(T(`Eliminati tutti i tuoi viaggi (${was.length})`, `All your journeys deleted (${was.length})`), 9000, { label: S('Annulla', 'Undo'), run: () => { this.list = was.concat(this.list); this._save(); this._refresh(); } });
  }
  open() {
    this.app.panels.open({
      id: 'editor', title: S('Costruisci un viaggio', 'Build a journey'), sub: S('Le tue tappe, le tue parole, il tuo cielo', 'Your stops, your words, your sky'), icon: 'edit', hue: 330, cls: 'ed',
      onClose: () => { this.listPanel = null; },
      build: (box, p) => { this.listPanel = p; this._renderList(true); },
    });
  }
  _renderList(first) {
    const box = this.listPanel && this.listPanel.body, it = getLang() === 'it'; if (!box) return;
    const y = box.scrollTop; box.innerHTML = ''; box.classList.toggle('fermo', !first);
    box.append(el('p', { class: 'ed-intro' }, it
      ? 'Muoviti nel cielo fin dove vuoi e tocca «Aggiungi tappa»: Kosmico si ricorda dove sei, a che distanza e da che angolo. Poi dai al viaggio un nome, un colore e le tue parole: li cambi quando vuoi. Lo guardi, lo registri come video o lo mandi a un amico con un link.'
      : 'Move through the sky wherever you like and tap “Add stop”: Kosmico remembers where you are, how far and from which angle. Then give the journey a name, a colour and your own words: change them whenever you like. Watch it, record it as a video or send it to a friend with a link.'));
    box.append(el('div', { class: 'kp-row' }, pill(S('Nuovo viaggio', 'New journey'), 'plus', () => this.build(), 'primary')));
    if (!this.list.length) { box.append(el('p', { class: 'kp-note' }, it ? 'Non hai ancora nessun viaggio: il primo è a due tocchi da qui.' : 'You have no journeys yet: the first is two taps away.')); return; }
    box.append(el('h3', {}, it ? 'I miei viaggi' : 'My journeys'));
    this.cards(box);
    if (this.list.length > 1) box.append(el('div', { class: 'kp-row' }, pill(S('Elimina tutti', 'Delete all'), 'trash', () => this.removeAll())));
    box.scrollTop = y;
  }

  // ------------------------------------------------------------------------------------- costruire: la barra in basso mentre voli
  _take(t, isNew) { this.draft = t; this.orig = isNew ? null : JSON.stringify(t); this.at = -1; }
  // ogni modifica va subito in memoria (un viaggio nuovo entra nell'elenco con la prima tappa, o con il nome)
  _keep() {
    const d = this.draft; if (!d) return;
    if (!this.list.includes(d)) { if (!d.steps.length && !d.name.trim()) return; this.list.unshift(d); }
    this._save();
  }
  build() {
    const app = this.app;
    this._away(); if (app.sky && app.sky.active) app.sky.exit(true);
    this._take({ v: 2, id: uid(), name: '', hue: tintaNuova(this.list), icon: SIMBOLI[0], steps: [] }, true);
    this.mode = 'add'; this._showBar(true);
    app.panels.toast(T('Vola dove vuoi e tocca «Aggiungi tappa».', 'Fly wherever you like and tap “Add stop”.'), 3600);
  }
  // via i pannelli per tornare al cielo, senza chiudere il viaggio aperto
  _away() { this._busy = true; this.app.panels.closeAll(); this._busy = false; }
  _close() { if (!this.panel) return; this._busy = true; this.panel.close(); this._busy = false; }
  _showBar(on) {
    const hud = document.getElementById('hud');
    if (hud) hud.classList.toggle('editing', !!on);
    if (!on) { if (this.bar) { this.bar.remove(); this.bar = null; } this.app.panels.pop('costruisci'); return; }
    if (this.app.studio) this.app.studio.lascia(); this.app.panels.push('costruisci', () => (this.mode === 'frame' ? this._backToEdit() : this.finish()), true);      // Indietro vale «Fine», o «Lascia com’era» mentre si rifà un'inquadratura
    if (!this.bar) { this.bar = el('div', { id: 'edbar', role: 'group' }); document.getElementById('app').append(this.bar); }
    this._barRender();
  }
  _barRender() {
    const d = this.draft, bar = this.bar; if (!d || !bar) return;
    const n = d.steps.length, b = (label, run, cls = '', icon = '', off = false) => el('button', { class: 'btn ' + cls, disabled: off, onclick: run }, icon ? el('i', { html: ICONS[icon] }) : null, label);
    bar.innerHTML = ''; bar.style.setProperty('--hue', d.hue);
    if (this.mode === 'frame' && d.steps[this.at]) {
      const s = d.steps[this.at];
      bar.append(
        el('div', { class: 'ed-t' }, el('div', {}, el('b', {}, `${T('Tappa', 'Stop')} ${this.at + 1} · ${s.nm || s.to}`), el('p', {}, T('Avvicinati, gira, cambia corpo o data. Quando ti piace, tieni la vista.', 'Get closer, turn, change body or date. When you like it, keep the view.')))),
        el('div', { class: 'ed-b' }, b(T('Tieni la vista', 'Keep the view'), () => this.keepView(), 'primary', 'check'), b(T('Lascia com’era', 'Leave as it was'), () => this._backToEdit())));
      return;
    }
    bar.append(
      el('div', { class: 'ed-t' }, el('button', { class: 'ed-nm', 'aria-label': T('Nome, colore e tappe', 'Name, colour and stops'), onclick: () => this.edit() }, el('b', {}, this.nome(d)), el('i', { html: ICONS.edit })), el('span', {}, quante(n))),
      el('div', { class: 'ed-b' }, b(T('Aggiungi tappa', 'Add stop'), () => this.addStop(), 'primary', 'plus'), b(T('Prova', 'Try'), () => this.preview('bar'), '', '', !n), b(T('Fine', 'Done'), () => this.finish())));
  }
  _room() { if (this.draft.steps.length < MAX.tappe) return true; this.app.panels.toast(T(`Un viaggio arriva a ${MAX.tappe} tappe.`, `A journey can have up to ${MAX.tappe} stops.`)); return false; }
  // la vista di adesso, come tappa
  capture() {
    const app = this.app;
    if (app.sky && app.sky.active) { app.panels.toast(T('Dal cielo di un luogo non si può ancora aggiungere una tappa: esci dal cielo e vola nello spazio.', 'You cannot add a stop from a place’s sky yet: leave the sky and fly through space.'), 4200); return null; }
    const st = app.share.state(); if (!st) { app.panels.toast(T('Qui non c’è niente da ricordare: scegli un corpo.', 'Nothing to remember here: pick a body.')); return null; }
    const o = app.find(st.id), s = { to: st.id, dist: st.dist, yaw: st.yaw, pitch: st.pitch, nm: o ? tr(o.name) : st.id };
    if (st.jd !== undefined) s.jd = st.jd; if (st.con) s.con = 1; if (st.tru) s.tru = 1; if (st.tav) s.tav = 1;
    return s;
  }
  async addStop() {
    const d = this.draft, s = d && this._room() && this.capture(); if (!s) return;
    d.steps.push(s); this._keep(); this._barRender();
    this.app.panels.toast(T(`Tappa ${d.steps.length} aggiunta: ${s.nm}`, `Stop ${d.steps.length} added: ${s.nm}`), 2200);
    s[getLang()] = await this.suggest(s.to); this._keep();
  }
  // una didascalia di partenza: il riassunto della scheda del corpo (si può riscrivere)
  async suggest(id) {
    try {
      const app = this.app, ui = app.ui, same = ui && ui.sel && ui.sel.id === id;
      if (id.startsWith('con:')) { const e = app.catalog.get(id), n = e ? tr(e.name) : ''; return T(`${n}. Una costellazione è una prospettiva: stelle a distanze molto diverse che, viste da qui, disegnano una figura.`, `${n}. A constellation is a perspective: stars at very different distances which, seen from here, draw a figure.`); }
      const obj = same ? ui.sel : app.find(id); if (!obj) return '';
      const ent = (same && ui.selEnt) || app.catalog.get(id) || { id, name: obj.name };
      const card = await composeCard(app, ent, obj), lead = card && card.lead ? tr(card.lead) : '';
      return lead.length > 260 ? lead.slice(0, 260).replace(/[^.!?]*$/, '').trim() || lead.slice(0, 260) : lead;
    } catch (e) { return ''; }
  }
  // guardarlo com'è adesso; alla fine si torna da dove si era partiti (il pannello o la barra)
  preview(from) {
    const d = this.draft; if (!d) return;
    if (!d.steps.length) { this.app.panels.toast(T('Aggiungi almeno una tappa.', 'Add at least one stop.')); return; }
    this.from = from; this._showBar(false); this._away();
    const t = this.asTour(d); t._preview = true; this.app.tours.start(t);
  }
  _endPreview(tour, silent) {
    const d = this.draft; if (!tour || !tour._preview || !d || d.id !== tour.id) return;
    const i = this.app.tours.i, from = this.from; this.from = null;
    if (this.mode === 'add') this._showBar(true);
    if (from === 'edit' && !silent) this.edit(d, i < tour.steps.length - 1 ? { at: i } : {});
    else if (this.mode !== 'add') this.draft = null;
  }
  // la matita nella barra di un viaggio che stai guardando: si apre alla tappa che hai davanti
  fromTour(id, i) {
    const d = this.draft, o = this.orig; this.app.tours.stop(true);
    if (d && d.id === id) { this.draft = d; this.orig = o; }
    this.edit(id, { at: i });
  }
  finish() {
    const d = this.draft; this._showBar(false); this.mode = null; if (!d) return;
    if (!this.list.includes(d)) { this.draft = null; return; }                                  // niente tappe e niente nome: non c'è niente da tenere
    if (!d.name.trim()) { this.edit(d, { fresh: true }); return; }                              // appena finito, è il momento di dargli un nome
    this.draft = null; this.app.panels.toast(T('Viaggio salvato nei tuoi viaggi.', 'Journey saved in your journeys.'), 3000);
    this.open();
  }

  // ------------------------------------------------------------------------------------- personalizza: nome, parole, colore, simbolo, passo, musica, tappe
  edit(t, { at = -1, fresh = false } = {}) {
    t = typeof t === 'string' ? this.get(t) : t || this.draft; if (!t) return;
    this._close();
    if (this.draft !== t) { this.mode = null; this._showBar(false); this._take(t); }
    this.fresh = fresh;
    this.app.panels.open({
      id: 'editor-edit', title: S(this.nome(t), this.nome(t)), sub: S(' ', ' '), icon: t.icon, hue: t.hue, cls: 'ed',
      build: (box, p) => { this.panel = p; this._renderEdit(); },
      foot: (f, p) => f.append(pill(S('Guarda', 'Watch'), 'play', () => this.preview('edit')), pill(S('Fatto', 'Done'), 'check', () => p.close(), 'primary')),
      onClose: () => { this.panel = null; if (this._busy) return; if (this.mode === 'add') this._showBar(true); else this.draft = null; this._refresh(); },
    });
    if (at >= 0) this._toStop(at);
    if (fresh) setTimeout(() => { if (this.panel && this.nameIn) this.nameIn.focus(); }, 420);
  }
  _toStop(i) { const c = this.panel && this.panel.body.querySelectorAll('.ed-step')[i]; if (c) this.panel.body.scrollTop += c.getBoundingClientRect().top - this.panel.body.getBoundingClientRect().top - 8; }
  _changed() { return this.orig !== null && JSON.stringify(this.draft) !== this.orig; }
  // titolo, simbolo e colore del pannello sono l'anteprima del viaggio: cambiano mentre li scegli
  _head() {
    const d = this.draft, p = this.panel; if (this.bar) this._barRender(); if (!p || !d) return;
    const min = Math.max(1, Math.round(durata(d.steps, getLang(), d.pace) / 60)), n = this.nome(d);
    p.setTitle(n, this.fresh ? T('È salvato. Dagli un nome e un colore: li cambi quando vuoi.', 'It is saved. Give it a name and a colour: change them whenever you like.')
      : `${quante(d.steps.length)}${d.steps.length ? ` · ${min} min` : ''} · ${T('si salva da solo', 'saves itself')}`);
    p.look(d.icon, d.hue);
    if (this.nameIn) this.nameIn.placeholder = nomeAuto(d.steps, getLang());
    if (this.undoB) this.undoB.hidden = !this._changed();
  }
  _renderEdit() {
    const box = this.panel && this.panel.body, d = this.draft; if (!box || !d) return;
    const it = getLang() === 'it', y = box.scrollTop, set = (k, v) => { if (v === undefined || v === '') delete d[k]; else d[k] = v; this._keep(); this._head(); };
    const lab = (tag, txt, ...k) => el(tag, { class: 'ed-lab', ...(tag === 'div' ? { role: 'group', 'aria-label': txt } : {}) }, el('span', {}, txt), ...k);
    box.innerHTML = '';
    this.nameIn = el('input', { class: 'kp-input ed-name', type: 'text', value: d.name, maxlength: MAX.nome, enterkeyhint: 'done', autocomplete: 'off', oninput: (e) => { d.name = e.target.value; this._keep(); this._head(); }, onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
    const sym = el('div', { class: 'ed-sym' }), symbols = () => { sym.innerHTML = ''; SIMBOLI.forEach((k, i) => sym.append(el('button', { 'aria-pressed': String(d.icon === k), 'aria-label': `${it ? 'Simbolo' : 'Symbol'} ${i + 1}`, html: ICONS[k], onclick: () => { set('icon', k); symbols(); } }))); }; symbols();
    const pace = el('div', { class: 'seg ed-seg' }), NOTE = { adagio: S('con calma', 'at ease'), andante: S('camminando', 'walking'), allegro: S('svelto', 'lively') };
    const paces = () => { pace.innerHTML = ''; for (const k of Object.keys(PASSI)) pace.append(el('button', { class: k === (d.pace || 'andante') ? 'on' : '', 'aria-pressed': String(k === (d.pace || 'andante')), onclick: () => { set('pace', k === 'andante' ? undefined : k); paces(); } }, k[0].toUpperCase() + k.slice(1), el('small', {}, tr(NOTE[k])))); }; paces();
    const sw = el('span', { class: 'sw' + (d.music ? ' on' : '') }), tg = el('button', { class: 'tg', role: 'switch', 'aria-checked': String(!!d.music), onclick: () => { set('music', d.music ? undefined : 1); sw.classList.toggle('on', !!d.music); tg.setAttribute('aria-checked', String(!!d.music)); } }, el('span', {}, it ? 'Con la musica delle sfere' : 'With the music of the spheres'), sw);
    box.append(
      lab('label', it ? 'Nome del viaggio' : 'Journey name', this.nameIn),
      lab('label', it ? 'Due parole per raccontarlo, se vuoi' : 'A few words about it, if you like', el('textarea', { class: 'ed-ta', rows: 2, style: 'min-height: 62px; margin-top: 4px', maxlength: MAX.desc, placeholder: tappeInFila(d.steps) || (it ? 'Un giro tra i miei cieli preferiti…' : 'A tour of my favourite skies…'), oninput: (e) => set('desc', e.target.value) }, d.desc || '')),
      lab('label', it ? 'Colore' : 'Colour', el('input', { class: 'sl-range ed-hue', type: 'range', min: 0, max: 359, step: 1, value: d.hue, oninput: (e) => set('hue', +e.target.value) })),
      lab('div', it ? 'Simbolo' : 'Symbol', sym),
      lab('div', it ? 'Passo: quanto ti fermi a ogni tappa' : 'Pace: how long you stay at each stop', pace), tg,
      el('h3', {}, it ? 'Tappe' : 'Stops'), this.stops = el('div'), this._addBox());
    this._renderStops();
    this.undoB = pill(S('Annulla le modifiche', 'Undo changes'), 'back', () => this.revert());
    box.append(el('h3', {}, it ? 'Altro' : 'More'), el('div', { class: 'kp-row' },
      pill(S('Invia a un amico', 'Send to a friend'), 'share', () => this.shareTour(d)), pill(S('Registra come video', 'Record as video'), 'camera', () => this.record(d)), pill(S('Fanne una copia', 'Make a copy'), 'copy', () => this.duplicate()), this.undoB,
      pill(S('Elimina il viaggio', 'Delete the journey'), 'trash', () => { const p = this.panel; if (this.list.includes(d)) this.remove(d); else { this.draft = this.mode = null; this._showBar(false); if (p) p.close(); } })));
    box.append(el('p', { class: 'kp-note' }, it
      ? 'Le parole che scrivi stanno nella lingua che usi ora: se cambi lingua puoi scriverne un’altra versione. Rigel legge a voce solo i testi già registrati: i tuoi restano da leggere.'
      : 'The words you write are stored in the language you are using now: switch language and you can write another version.'));
    this._head(); box.scrollTop = y;
  }
  _renderStops() {
    const box = this.stops, d = this.draft, body = this.panel && this.panel.body; if (!box || !d || !body) return;
    const it = getLang() === 'it', l = getLang(), y = body.scrollTop, N = d.steps.length;
    box.innerHTML = ''; if (!N) box.append(el('p', { class: 'kp-note' }, it ? 'Ancora nessuna tappa: cercane una qui sotto, o vola dove vuoi.' : 'No stops yet: search for one below, or fly wherever you like.'));
    const move = (i, j) => { [d.steps[i], d.steps[j]] = [d.steps[j], d.steps[i]]; this._keep(); this._renderStops(); this._head(); };
    const ib = (label, icon, off, run) => el('button', { class: 'ib small', 'aria-label': label, title: label, html: ICONS[icon], disabled: off, onclick: run });
    d.steps.forEach((s, i) => {
      const ta = el('textarea', { class: 'ed-ta', rows: 3, maxlength: MAX.testo, 'aria-label': `${it ? 'Testo della tappa' : 'Text of stop'} ${i + 1}`, placeholder: it ? 'Scrivi qui cosa vuoi dire in questa tappa…' : 'Write here what you want to say at this stop…', oninput: (e) => { s[l] = e.target.value; this._keep(); this._head(); } }, s[l] ?? (l === 'it' ? s.en : s.it) ?? '');
      box.append(el('article', { class: 'ed-step' },
        el('div', { class: 'ed-sh' }, el('span', { class: 'ed-n' }, String(i + 1)), el('b', {}, s.nm || s.to), s.jd !== undefined ? el('em', {}, it ? 'con data' : 'dated') : null,
          el('span', { class: 'ed-mv' }, ib(it ? 'Su' : 'Up', 'up', i === 0, () => move(i, i - 1)), ib(it ? 'Giù' : 'Down', 'down', i === N - 1, () => move(i, i + 1)), ib(it ? 'Elimina tappa' : 'Delete stop', 'trash', false, () => this.dropStop(i)))),
        ta,
        el('input', { class: 'kp-input ed-cap', type: 'text', value: s.cap || '', maxlength: MAX.scritta, 'aria-label': `${it ? 'Scritta grande della tappa' : 'Big caption of stop'} ${i + 1}`, placeholder: it ? 'Scritta grande: una data, un nome…' : 'Big caption: a date, a name…', autocomplete: 'off', oninput: (e) => { const v = e.target.value.trim(); if (v) s.cap = v; else delete s.cap; this._keep(); this._head(); } }),
        el('div', { class: 'ed-sa' },
          el('button', { class: 'btn', onclick: () => this.goStop(i) }, it ? 'Vai e cambia la vista' : 'Go and change the view'),
          el('button', { class: 'btn', onclick: async () => { ta.value = s[l] = await this.suggest(s.to); this._keep(); this._head(); } }, it ? 'Suggerisci' : 'Suggest'))));
    });
    body.scrollTop = y;
  }
  dropStop(i) {
    const d = this.draft, [s] = d.steps.splice(i, 1); this._keep(); this._renderStops(); this._head();
    this.app.panels.toast(T(`Tappa «${s.nm || s.to}» eliminata`, `Stop “${s.nm || s.to}” deleted`), 7000, { label: S('Annulla', 'Undo'), run: () => { d.steps.splice(Math.min(i, d.steps.length), 0, s); this._save(); if (this.draft === d) { this._keep(); this._renderStops(); this._head(); } } });
  }
  // una tappa per nome (l'inquadratura la sceglie Kosmico), oppure volando
  _addBox() {
    const it = getLang() === 'it', res = el('ul', { class: 'ed-res' });
    const find = () => {
      res.innerHTML = ''; const v = q.value.trim(); if (!v) return;
      const E = this.app.catalog.search(v, 6); if (!E.length) res.append(el('li', { class: 'kp-note' }, it ? 'Non lo trovo: prova con un altro nome.' : 'I can’t find it: try another name.'));
      for (const e of E) res.append(el('li', {}, el('button', { onclick: () => { q.value = ''; res.innerHTML = ''; this.addEntity(e); } }, el('i', { html: ICONS.plus }), el('b', {}, tr(e.name)), el('span', {}, e.sub ? tr(e.sub) : ''))));
    };
    const q = el('input', { class: 'kp-input ed-q', type: 'search', 'aria-label': it ? 'Cerca una tappa per nome' : 'Search a stop by name', placeholder: it ? 'Saturno, Orione, Andromeda…' : 'Saturn, Orion, Andromeda…', autocomplete: 'off', enterkeyhint: 'search', oninput: find });
    return el('div', { class: 'ed-add' }, el('b', {}, it ? 'Aggiungi una tappa: scrivi un nome' : 'Add a stop: type a name'), q, res,
      el('div', { class: 'ed-sa' }, el('button', { class: 'btn', onclick: () => { this.mode = 'add'; this._away(); this._showBar(true); } }, it ? 'Oppure vola e scegli tu la vista' : 'Or fly there and pick the view')));
  }
  async addEntity(e) {
    const d = this.draft, app = this.app; if (!d || !this._room()) return;
    if (!app.catalog.ensure(e.id)) { app.panels.toast(T('Lì non si può ancora volare.', 'You cannot fly there yet.')); return; }
    const s = { to: e.id, nm: tr(e.name), ...(e.kind === 'constellation' ? { con: 1 } : {}) }, l = getLang(), i = d.steps.push(s) - 1;
    this._keep(); this._renderStops(); this._head(); this._toStop(i);
    const t = await this.suggest(e.id); if (s[l] === undefined) s[l] = t;
    this._save(); const ta = this.draft === d && this.stops && this.stops.querySelectorAll('.ed-step .ed-ta')[d.steps.indexOf(s)]; if (ta && !ta.value) ta.value = s[l];
    this._head();
  }
  // si vola alla tappa e si sceglie un'altra vista; la barra in basso la tiene o la lascia com'era
  goStop(i) {
    const app = this.app, d = this.draft, s = d && d.steps[i], ent = s && app.find(s.to); if (!ent) return;
    this.prev = this.mode; this.mode = 'frame'; this.at = i; this._away(); this._showBar(true);
    if (s.jd !== undefined) { app.jd = s.jd; app.playing = true; app.speed = 1; }
    app.layers.constellations = !!s.con;
    if (app.ui) { app.ui.s.scaleTrue = !!s.tru; app.mixTarget = s.tru ? 1 : 0; app.ui.updateFabs(); app.ui.updateTime(true); app.ui.select(ent); }
    app.nav.tavola = !!s.tav;
    app.fly(ent, app.tours.viewOf(s, ent, true));
  }
  async keepView() {
    const d = this.draft, i = this.at, s = d && d.steps[i], c = s && this.capture(), l = getLang(); if (!c) return;
    for (const k of ['it', 'en', 'cap']) if (s[k] !== undefined) c[k] = s[k];
    if (s.to.startsWith('con:') && c.to === (this.app.find(s.to) || {}).id) { c.to = s.to; c.nm = s.nm; c.con = 1; }      // una costellazione si guarda dalla Terra: resta lei
    if (c.to !== s.to && (!s[l] || s[l] === await this.suggest(s.to))) { delete c.it; delete c.en; c[l] = await this.suggest(c.to); }      // un altro corpo: cambia anche il testo suggerito, non quello scritto da te
    d.steps[i] = c; this._save();
    this.app.panels.toast(T(`Tappa ${i + 1} aggiornata: ${c.nm}`, `Stop ${i + 1} updated: ${c.nm}`)); this._backToEdit();
  }
  _backToEdit() {
    const i = this.at; this.at = -1; this.mode = this.prev === 'add' ? 'add' : null; this.prev = null;
    if (this.mode !== 'add') this._showBar(false); else this._barRender();
    this.edit(this.draft, { at: i });
  }
  duplicate() {
    const d = this.draft, c = copia(d); if (!this.list.includes(d)) return;
    c.id = uid(); c.name = this.nome(d).slice(0, MAX.nome - 8) + T(' (copia)', ' (copy)'); c.hue = tintaNuova(this.list);
    this.list.splice(this.list.indexOf(d), 0, c); this._save(); this.edit(c);
    this.app.panels.toast(T('Ecco la copia: ora stai cambiando questa.', 'Here is the copy: you are now changing this one.'), 3200);
  }
  revert() {
    const d = this.draft; if (!d || this.orig === null) return;
    const now = copia(d), put = (o) => { for (const k of Object.keys(d)) delete d[k]; Object.assign(d, o); this._save(); if (this.draft === d && this.panel) this._renderEdit(); else this._refresh(); };
    put(JSON.parse(this.orig));
    this.app.panels.toast(T('Tutto com’era quando l’hai aperto.', 'Everything as it was when you opened it.'), 6000, { label: S('Ripristina', 'Restore'), run: () => put(now) });
  }
  // registrare: apre lo Studio con quel viaggio già scelto
  record(t) {
    if (!t.steps.length) { this.app.panels.toast(T('Aggiungi almeno una tappa.', 'Add at least one stop.')); return; }
    this._keep(); this._away(); this._showBar(false); this.draft = this.mode = null;
    const st = this.app.studio; st.st.move = 'tour:' + t.id; st.st.mode = 'real';
    setTimeout(() => st.start(), 200);
  }

  // ------------------------------------------------------------------------------------- link
  link(t) {
    const app = this.app, far = (s) => { const o = app.find(s.to); return (o && app.catalog.viewDistFor(o)) || 1e7; };
    return location.origin + location.pathname + '#t=' + codifica(t, this.nome(t), far);
  }
  parseLink(hash) { return decodifica(hash); }
  _clearHash() { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* niente */ } }
  hasLink() { return !!this.parseLink(location.hash); }
  // un viaggio arrivato da un amico: lo guardi o lo tieni
  offer(t) {
    const app = this.app, it = getLang() === 'it', n = this.nome(t);
    t.hue ??= tintaNuova(this.list); t.icon ??= SIMBOLI[0];
    app.panels.open({
      id: 'editor-offer', title: S('Un viaggio per te', 'A journey for you'), sub: S(n, n), icon: t.icon, hue: t.hue, cls: 'ed',
      build: (box, p) => {
        box.append(el('p', { class: 'ed-intro' }, it ? `Qualcuno ha costruito per te «${n}»: ${quante(t.steps.length)} nel cielo di Kosmico.` : `Someone built “${n}” for you: ${quante(t.steps.length)} in the Kosmico sky.`));
        if (t.desc) box.append(el('p', { class: 'ed-intro' }, t.desc));
        box.append(el('div', { class: 'kp-row' },
          pill(S('Guardalo', 'Watch it'), 'play', () => { p.close(); app.tours.start(this.asTour(t)); }, 'primary'),
          pill(S('Tienilo tra i miei viaggi', 'Keep it in my journeys'), 'plus', () => {
            const l = this.link(t), dup = this.list.some((x) => this.link(x) === l);
            if (!dup) { this.list.unshift(t); this._save(); this._refresh(); }
            app.panels.toast(dup ? T('È già tra i tuoi viaggi.', 'It is already in your journeys.') : T('Salvato tra i tuoi viaggi.', 'Saved in your journeys.')); p.close();
          })));
      },
    });
  }
  shareTour(t) {
    const app = this.app, it = getLang() === 'it', n = this.nome(t);
    if (!t.steps.length) { app.panels.toast(T('Aggiungi almeno una tappa.', 'Add at least one stop.')); return; }
    const url = this.link(t);
    app.panels.open({
      id: 'editor-share', title: S('Manda il viaggio', 'Send the journey'), sub: S(n, n), icon: 'share', hue: t.hue, cls: 'ed',
      build: (box) => {
        const input = el('input', { class: 'kp-input', type: 'text', readonly: '', value: url, onfocus: (e) => e.target.select(), 'aria-label': 'link' });
        box.append(el('p', { class: 'kp-note' }, it ? 'Chi apre il link vede il viaggio sul suo Kosmico, senza account. Le tappe e le tue parole stanno tutte nell’indirizzo: niente passa da un server.' : 'Whoever opens the link sees the journey in their Kosmico, no account needed. The stops and your words are all in the address: nothing goes through a server.'), input);
        const row = el('div', { class: 'kp-row' });
        if (navigator.share) row.append(pill(S('Invia…', 'Send…'), 'share', async () => { try { await navigator.share({ title: 'Kosmico', text: it ? `«${n}» — un viaggio nel cielo, su Kosmico` : `“${n}” — a journey through the sky, on Kosmico`, url }); } catch (e) { /* annullato */ } }, 'primary'));
        row.append(pill(S('Copia il link', 'Copy link'), 'copy', async () => { try { await navigator.clipboard.writeText(url); app.panels.toast(T('Link copiato', 'Link copied')); } catch (e) { input.select(); try { document.execCommand('copy'); app.panels.toast(T('Link copiato', 'Link copied')); } catch (x) { /* niente */ } } }, navigator.share ? '' : 'primary'));
        box.append(row);
        if (url.length > 1800) box.append(el('p', { class: 'kp-note' }, it ? `Il link è lungo (${url.length} caratteri): alcune app di messaggi potrebbero tagliarlo. Con meno tappe o didascalie più corte è più sicuro.` : `The link is long (${url.length} characters): some messaging apps may cut it. Fewer stops or shorter captions are safer.`));
      },
    });
  }
}
