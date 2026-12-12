// Costruisci un viaggio: ti muovi nel cielo, tocchi «Aggiungi tappa» e Kosmico ricorda dove sei (corpo, distanza, angolo, data); poi scrivi le didascalie.
// Il viaggio si salva sul telefono, si prova, si registra nello Studio e si manda a un amico con un link (tutto nell'indirizzo, senza server).
import { el } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { pill } from './kit.js';
import { composeCard } from './cards.js';

const KEY = 'kosmico.mytours';
const S = (it, en) => ({ it, en });
const T = (it, en) => (getLang() === 'it' ? it : en);
const uid = () => 'my-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
const b64 = {
  enc: (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))),
};
const sig = (x, n) => +Number(x).toPrecision(n);

export class Editor {
  constructor(app) {
    this.app = app; this.list = this._load(); this.draft = null; this.bar = null; this.panel = null; this.listPanel = null;
    onLang(() => { if (this.bar) this._barRender(); if (this.panel) this._renderEdit(); });
    app.on('tourend', (tour) => { if (tour && tour._preview && this.draft) { this._showBar(true); } });
    window.addEventListener('hashchange', () => { const t = this.parseLink(location.hash); if (t) { this._clearHash(); this.offer(t); } });
  }
  // ------------------------------------------------------------------------------------- archivio sul telefono
  _load() { try { const j = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(j) ? j.filter((t) => t && t.id && Array.isArray(t.steps)) : []; } catch (e) { return []; } }
  _save() { try { localStorage.setItem(KEY, JSON.stringify(this.list)); } catch (e) { this.app.panels.toast(S('Non riesco a salvare: la memoria del browser è piena.', 'Cannot save: browser storage is full.')); } }
  get(id) { return this.list.find((t) => t.id === id) || null; }
  tours() { return this.list.map((t) => this.asTour(t)); }
  // il viaggio nel formato di quelli guidati (nome bilingue, testo di ogni tappa)
  asTour(t) { return { id: t.id, custom: true, name: { it: t.name, en: t.name }, blurb: { it: `${t.steps.length} tappe`, en: `${t.steps.length} stops` }, steps: t.steps.map((s) => ({ ...s, it: s.it ?? s.en ?? '', en: s.en ?? s.it ?? '' })) }; }

  // ------------------------------------------------------------------------------------- elenco dei miei viaggi
  open() {
    const app = this.app;
    this.listPanel = app.panels.open({
      id: 'editor', title: S('Costruisci un viaggio', 'Build a journey'), sub: S('Le tue tappe, le tue parole, il tuo cielo', 'Your stops, your words, your sky'), icon: 'edit', hue: 330, cls: 'ed',
      onClose: () => { this.listPanel = null; },
      build: (box) => this._renderList(box),
    });
  }
  _renderList(box) {
    box.innerHTML = '';
    const it = getLang() === 'it';
    box.append(el('p', { class: 'ed-intro' }, it
      ? 'Muoviti nel cielo fin dove vuoi e tocca «Aggiungi tappa»: Kosmico si ricorda dove sei, a che distanza e da che angolo. Poi scrivi due righe per ogni tappa e il viaggio è pronto: lo guardi, lo registri come video o lo mandi a un amico con un link.'
      : 'Move through the sky wherever you like and tap “Add stop”: Kosmico remembers where you are, how far and from which angle. Then write a line or two for each stop and the journey is ready: watch it, record it as a video or send it to a friend with a link.'));
    box.append(el('div', { class: 'kp-row' }, pill(S('Nuovo viaggio', 'New journey'), 'plus', () => this.build(), 'primary')));
    if (!this.list.length) { box.append(el('p', { class: 'kp-note' }, it ? 'Non hai ancora nessun viaggio: il primo è a due tocchi da qui.' : 'You have no journeys yet: the first is two taps away.')); return; }
    box.append(el('h3', {}, it ? 'I miei viaggi' : 'My journeys'));
    for (const t of this.list) {
      const n = t.steps.length;
      const card = el('article', { class: 'ed-card' },
        el('div', { class: 'ed-h' }, el('b', {}, t.name), el('span', {}, `${n} ${it ? (n === 1 ? 'tappa' : 'tappe') : (n === 1 ? 'stop' : 'stops')}`)),
        el('div', { class: 'kp-row' },
          pill(S('Guarda', 'Watch'), 'play', () => { if (this.listPanel) this.listPanel.close(); this.app.tours.start(this.asTour(t)); }, 'primary'),
          pill(S('Modifica', 'Edit'), 'edit', () => { this.draft = JSON.parse(JSON.stringify(t)); this.draft.isNew = false; if (this.listPanel) this.listPanel.close(); this.edit(); }),
          pill(S('Condividi', 'Share'), 'share', () => this.shareTour(t)),
          pill(S('Registra', 'Record'), 'camera', () => this.recordSaved(t)),
          el('button', { class: 'ib small', 'aria-label': it ? 'Elimina' : 'Delete', html: ICONS.trash, onclick: () => { this.list = this.list.filter((x) => x.id !== t.id); this._save(); this._renderList(box); } })));
      box.append(card);
    }
  }

  // ------------------------------------------------------------------------------------- costruire
  build(fromTour) {
    const app = this.app;
    if (this.listPanel) this.listPanel.close();
    if (app.sky && app.sky.active) app.sky.exit(true);
    this.draft = fromTour || { id: uid(), name: T('Il mio viaggio', 'My journey'), steps: [], isNew: true };
    this._showBar(true);
    app.panels.toast(T('Vola dove vuoi e tocca «Aggiungi tappa».', 'Fly wherever you like and tap “Add stop”.'), 3600);
  }
  _showBar(on) {
    const hud = document.getElementById('hud');
    if (hud) hud.classList.toggle('editing', !!on);
    if (!on) { if (this.bar) { this.bar.remove(); this.bar = null; } return; }
    if (!this.bar) { this.bar = el('div', { id: 'edbar', role: 'group' }); document.getElementById('app').append(this.bar); }
    this._barRender();
  }
  _barRender() {
    const d = this.draft, bar = this.bar; if (!d || !bar) return;
    const n = d.steps.length, it = getLang() === 'it';
    bar.innerHTML = '';
    bar.append(
      el('div', { class: 'ed-t' }, el('b', {}, d.name), el('span', {}, it ? `${n} ${n === 1 ? 'tappa' : 'tappe'}` : `${n} ${n === 1 ? 'stop' : 'stops'}`)),
      el('div', { class: 'ed-b' },
        el('button', { class: 'btn primary', onclick: () => this.addStop() }, el('span', { html: ICONS.plus }), it ? 'Aggiungi tappa' : 'Add stop'),
        el('button', { class: 'btn', onclick: () => this.edit() }, it ? 'Elenco' : 'List'),
        el('button', { class: 'btn', disabled: n ? null : '', onclick: () => this.preview() }, it ? 'Prova' : 'Try'),
        el('button', { class: 'btn', onclick: () => this.finish() }, it ? 'Fine' : 'Done')));
  }
  // la vista di adesso, come tappa
  capture() {
    const app = this.app, st = app.share.state(); if (!st) return null;
    const o = app.find(st.id);
    const s = { to: st.id, dist: st.dist, yaw: st.yaw, pitch: st.pitch, nm: o ? tr(o.name) : st.id };
    if (st.jd !== undefined) s.jd = st.jd; if (st.con) s.con = 1; if (st.tru) s.tru = 1; if (st.tav) s.tav = 1;
    return s;
  }
  async addStop() {
    const app = this.app;
    if (app.sky && app.sky.active) { app.panels.toast(T('Dal cielo di un luogo non si può ancora aggiungere una tappa: esci dal cielo e vola nello spazio.', 'You cannot add a stop from a place’s sky yet: leave the sky and fly through space.'), 4200); return; }
    const s = this.capture(); if (!s) { app.panels.toast(T('Qui non c’è niente da ricordare: scegli un corpo.', 'Nothing to remember here: pick a body.')); return; }
    s[getLang()] = await this.suggest(s.to);
    this.draft.steps.push(s); this._barRender();
    app.panels.toast(T(`Tappa ${this.draft.steps.length} aggiunta: ${s.nm}`, `Stop ${this.draft.steps.length} added: ${s.nm}`), 2200);
  }
  // una didascalia di partenza: il riassunto della scheda del corpo (si può riscrivere)
  async suggest(id) {
    try {
      const app = this.app, ui = app.ui, same = ui && ui.sel && ui.sel.id === id;
      const obj = same ? ui.sel : app.find(id); if (!obj) return '';
      const ent = (same && ui.selEnt) || app.catalog.get(id) || { id, name: obj.name };
      const card = await composeCard(app, ent, obj), lead = card && card.lead ? tr(card.lead) : '';
      return lead.length > 260 ? lead.slice(0, 260).replace(/[^.!?]*$/, '').trim() || lead.slice(0, 260) : lead;
    } catch (e) { return ''; }
  }
  preview() {
    const d = this.draft; if (!d || !d.steps.length) return;
    this._showBar(false); if (this.panel) this.panel.close();
    const t = this.asTour(d); t._preview = true;
    this.app.tours.start(t);
  }
  finish(quiet) {
    const d = this.draft; if (!d) return;
    if (!d.steps.length) { this._showBar(false); this.draft = null; if (this.panel) this.panel.close(); return; }
    const { isNew, ...t } = d;
    const i = this.list.findIndex((x) => x.id === t.id);
    if (i >= 0) this.list[i] = t; else this.list.push(t);
    this._save(); this._showBar(false); this.draft = null;
    if (this.panel) this.panel.close();
    if (quiet) return;
    this.app.panels.toast(T('Viaggio salvato nei tuoi viaggi.', 'Journey saved in your journeys.'), 3000);
    this.open();
  }

  // ------------------------------------------------------------------------------------- modifica le tappe
  edit() {
    const app = this.app;
    if (!this.draft) return;
    if (!this.bar) this._showBar(true);
    this.panel = app.panels.open({
      id: 'editor-edit', title: S('Le tappe', 'The stops'), sub: S('Scrivi, riordina, ritocca', 'Write, reorder, adjust'), icon: 'edit', hue: 330, cls: 'ed',
      onClose: () => { this.panel = null; },
      build: (box) => { this.box = box; this._renderEdit(); },
    });
  }
  _renderEdit() {
    const box = this.box, d = this.draft; if (!box || !d) return;
    const it = getLang() === 'it', app = this.app, lang = getLang();
    box.innerHTML = '';
    const nm = el('input', { class: 'kp-input ed-name', type: 'text', value: d.name, maxlength: 60, 'aria-label': it ? 'Nome del viaggio' : 'Journey name', oninput: (e) => { d.name = e.target.value; this._barRender(); } });
    box.append(el('label', { class: 'ed-lab' }, el('span', {}, it ? 'Nome del viaggio' : 'Journey name'), nm));
    if (!d.steps.length) box.append(el('p', { class: 'kp-note' }, it ? 'Nessuna tappa: chiudi questo elenco, vola dove vuoi e tocca «Aggiungi tappa».' : 'No stops yet: close this list, fly wherever you like and tap “Add stop”.'));
    d.steps.forEach((s, i) => {
      const ta = el('textarea', { class: 'ed-ta', rows: 3, maxlength: 600, placeholder: it ? 'Scrivi qui cosa vuoi dire in questa tappa…' : 'Write here what you want to say at this stop…', oninput: (e) => { s[lang] = e.target.value; } }, s[lang] ?? (lang === 'it' ? s.en : s.it) ?? '');
      const ib = (label, icon, off, run) => el('button', { class: 'ib small', 'aria-label': label, title: label, html: ICONS[icon], disabled: off ? '' : null, onclick: run });
      const card = el('article', { class: 'ed-step' },
        el('div', { class: 'ed-sh' }, el('span', { class: 'ed-n' }, String(i + 1)), el('b', {}, s.nm || s.to), s.jd !== undefined ? el('em', {}, it ? 'con data' : 'dated') : '',
          el('span', { class: 'ed-mv' },
            ib(it ? 'Su' : 'Up', 'up', i === 0, () => { [d.steps[i - 1], d.steps[i]] = [d.steps[i], d.steps[i - 1]]; this._renderEdit(); }),
            ib(it ? 'Giù' : 'Down', 'down', i === d.steps.length - 1, () => { [d.steps[i + 1], d.steps[i]] = [d.steps[i], d.steps[i + 1]]; this._renderEdit(); }),
            ib(it ? 'Elimina tappa' : 'Delete stop', 'trash', false, () => { d.steps.splice(i, 1); this._renderEdit(); this._barRender(); }))),
        ta,
        el('div', { class: 'ed-sa' },
          el('button', { class: 'btn', onclick: () => this.goStop(s) }, it ? 'Vai' : 'Go'),
          el('button', { class: 'btn', onclick: async () => { ta.value = s[lang] = await this.suggest(s.to); } }, it ? 'Suggerisci' : 'Suggest'),
          el('button', { class: 'btn', onclick: () => { const c = this.capture(); if (c) { c[lang] = s[lang]; d.steps[i] = c; this._renderEdit(); app.panels.toast(T('Tappa aggiornata alla vista di adesso.', 'Stop updated to the current view.')); } } }, it ? 'Vista attuale' : 'Current view')));
      box.append(card);
    });
    box.append(el('div', { class: 'kp-row' },
      pill(S('Prova il viaggio', 'Try the journey'), 'play', () => this.preview(), 'primary'),
      pill(S('Salva e chiudi', 'Save and close'), 'check', () => this.finish()),
      pill(S('Condividi', 'Share'), 'share', () => this.shareTour(d)),
      pill(S('Registra come video', 'Record as video'), 'camera', () => this.record())));
    box.append(el('p', { class: 'kp-note' }, it
      ? 'Il testo che scrivi sta nella lingua che stai usando ora: se cambi lingua, puoi scriverne anche un’altra versione per la stessa tappa.'
      : 'The text you write is stored in the language you are using now: switch language and you can write another version for the same stop.'));
  }
  goStop(s) {
    if (this.panel) this.panel.close();
    const app = this.app, ent = app.find(s.to); if (!ent) return;
    if (s.jd !== undefined) { app.jd = s.jd; app.playing = true; app.speed = 1; }
    app.layers.constellations = !!s.con;
    if (app.ui) { app.ui.s.scaleTrue = !!s.tru; app.mixTarget = s.tru ? 1 : 0; app.ui.updateFabs(); app.ui.updateTime(true); app.ui.select(ent); }
    app.nav.tavola = !!s.tav;
    app.fly(ent, { dist: s.dist, yaw: s.yaw, pitch: s.pitch });
  }
  // registrare: salva il viaggio, poi apre lo Studio con quel viaggio già scelto
  record() {
    const d = this.draft; if (!d || !d.steps.length) { this.app.panels.toast(T('Aggiungi almeno una tappa.', 'Add at least one stop.')); return; }
    const id = d.id; this.finish(true);
    this._toStudio(id);
  }
  recordSaved(t) { if (this.listPanel) this.listPanel.close(); this._toStudio(t.id); }
  _toStudio(id) {
    const st = this.app.studio; st.st.move = 'tour:' + id; st.st.mode = 'real';
    setTimeout(() => st.start(), 200);
  }

  // ------------------------------------------------------------------------------------- link
  link(t) {
    const steps = t.steps.map((s) => [s.to, sig(s.dist, 4), +s.yaw.toFixed(3), +s.pitch.toFixed(3), s.jd !== undefined ? +s.jd.toFixed(4) : 0, (s.con ? 1 : 0) | (s.tru ? 2 : 0) | (s.tav ? 4 : 0), s.it ?? '', s.en ?? '', s.nm || '']);
    return location.origin + location.pathname + '#t=' + b64.enc(JSON.stringify({ n: t.name, s: steps }));
  }
  parseLink(hash) {
    const m = /^#?t=([A-Za-z0-9_-]+)$/.exec(hash || ''); if (!m) return null;
    try {
      const j = JSON.parse(b64.dec(m[1])); if (!j || !Array.isArray(j.s) || !j.s.length || j.s.length > 60) return null;
      const steps = j.s.map((r) => {
        const [to, dist, yaw, pitch, jd, fl, it, en, nm] = r;
        if (typeof to !== 'string' || !isFinite(dist) || dist <= 0 || !isFinite(yaw) || !isFinite(pitch)) throw new Error('tappa');
        const s = { to, dist, yaw, pitch, nm: String(nm || '').slice(0, 80) };
        if (jd) s.jd = jd; if (fl & 1) s.con = 1; if (fl & 2) s.tru = 1; if (fl & 4) s.tav = 1;
        if (it) s.it = String(it).slice(0, 600); if (en) s.en = String(en).slice(0, 600);
        return s;
      });
      return { id: uid(), name: String(j.n || 'Viaggio').slice(0, 60), steps };
    } catch (e) { return null; }
  }
  _clearHash() { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* niente */ } }
  hasLink() { return !!this.parseLink(location.hash); }
  // un viaggio arrivato da un amico: lo guardi o lo tieni
  offer(t) {
    const app = this.app, it = getLang() === 'it';
    app.panels.open({
      id: 'editor-offer', title: S('Un viaggio per te', 'A journey for you'), sub: { it: t.name, en: t.name }, icon: 'route', hue: 330, cls: 'ed',
      build: (box, p) => {
        box.append(el('p', { class: 'ed-intro' }, it ? `Qualcuno ha costruito per te «${t.name}»: ${t.steps.length} tappe nel cielo di Kosmico.` : `Someone built “${t.name}” for you: ${t.steps.length} stops in the Kosmico sky.`));
        box.append(el('div', { class: 'kp-row' },
          pill(S('Guardalo', 'Watch it'), 'play', () => { p.close(); app.tours.start(this.asTour(t)); }, 'primary'),
          pill(S('Tienilo tra i miei viaggi', 'Keep it in my journeys'), 'plus', () => {
            const dup = this.list.some((x) => this.link(x) === this.link(t));
            if (!dup) { this.list.push(t); this._save(); }
            app.panels.toast(dup ? T('È già tra i tuoi viaggi.', 'It is already in your journeys.') : T('Salvato tra i tuoi viaggi.', 'Saved in your journeys.')); p.close();
          })));
      },
    });
  }
  shareTour(t) {
    const app = this.app, it = getLang() === 'it';
    if (!t.steps.length) { app.panels.toast(T('Aggiungi almeno una tappa.', 'Add at least one stop.')); return; }
    const url = this.link(t);
    app.panels.open({
      id: 'editor-share', title: S('Manda il viaggio', 'Send the journey'), sub: { it: t.name, en: t.name }, icon: 'share', hue: 330, cls: 'ed',
      build: (box) => {
        const input = el('input', { class: 'kp-input', type: 'text', readonly: '', value: url, onfocus: (e) => e.target.select(), 'aria-label': 'link' });
        box.append(el('p', { class: 'kp-note' }, it ? 'Chi apre il link vede il viaggio sul suo Kosmico, senza account. Le tappe e le tue parole stanno tutte nell’indirizzo: niente passa da un server.' : 'Whoever opens the link sees the journey in their Kosmico, no account needed. The stops and your words are all in the address: nothing goes through a server.'), input);
        const row = el('div', { class: 'kp-row' });
        if (navigator.share) row.append(pill(S('Invia…', 'Send…'), 'share', async () => { try { await navigator.share({ title: 'Kosmico', text: it ? `«${t.name}» — un viaggio nel cielo, su Kosmico` : `“${t.name}” — a journey through the sky, on Kosmico`, url }); } catch (e) { /* annullato */ } }, 'primary'));
        row.append(pill(S('Copia il link', 'Copy link'), 'copy', async () => { try { await navigator.clipboard.writeText(url); app.panels.toast(T('Link copiato', 'Link copied')); } catch (e) { input.select(); try { document.execCommand('copy'); app.panels.toast(T('Link copiato', 'Link copied')); } catch (x) { /* niente */ } } }, navigator.share ? '' : 'primary'));
        box.append(row);
        if (url.length > 1800) box.append(el('p', { class: 'kp-note' }, it ? `Il link è lungo (${url.length} caratteri): alcune app di messaggi potrebbero tagliarlo. Con meno tappe o didascalie più corte è più sicuro.` : `The link is long (${url.length} characters): some messaging apps may cut it. Fewer stops or shorter captions are safer.`));
      },
    });
  }
}
