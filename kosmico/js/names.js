// L'atlante dei nomi: da quale lingua viene il nome di ogni stella.
// Un elenco da sfogliare (per lingua, per nome, per significato) e una modalità che colora le stelle nel cielo secondo l'origine del nome:
// così si vede che il cielo è scritto in arabo, greco, latino, ma anche in cinese, persiano, sanscrito, maori, hawaiano…
// I dati stanno in data/names.json (generato da tools/kosmico/build_names.mjs) e si scaricano solo alla prima apertura.
import { el } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, conName } from './i18n.js';
import { pill } from './kit.js';
import { tonightJd } from './here.js';
import { nomeDaLeggere, blocchi } from './voci.js';

const S = (it, en) => ({ it, en });
const T = (it, en) => (getLang() === 'it' ? it : en);
const LANG_ATTR = { ar: 'ar', gr: 'el', zh: 'zh', pe: 'fa', sa: 'sa' };
const CHUNK = 40;
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export class Names {
  constructor(app) {
    this.app = app;
    this.data = null; this.loading = null;
    this.byStar = new Map();        // indice HYG → riga
    this.colorMode = false;         // le stelle nel cielo prendono il colore della lingua d'origine
    this.focus = null;              // con la legenda: una sola lingua in evidenza
    this.filter = null;             // nel pannello: una sola lingua nell'elenco
    this.q = '';
    this.open_ = null;
    onLang(() => { this._legendRebuild(); if (this.panel) this.render(); });
  }

  // ------------------------------------------------------------------------------------- dati
  load() {
    if (this.data) return Promise.resolve(this.data);
    if (this.loading) return this.loading;
    this.loading = fetch(new URL('../data/names.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error('names.json ' + r.status); return r.json(); }).then((d) => {
      this.langs = new Map(d.langs.map((l) => [l[0], { code: l[0], it: l[1], en: l[2], color: l[3] }]));
      this.rows = d.rows.map((r) => ({ i: r[0], name: r[1], con: r[2], mag: r[3], lang: r[4], orig: r[5], m: S(r[6], r[7]), note: S(r[8], r[9]) }));
      this.counts = new Map();
      for (const r of this.rows) { this.byStar.set(r.i, r); this.counts.set(r.lang, (this.counts.get(r.lang) || 0) + 1); }
      this.data = d; return d;
    });
    this.loading.catch(() => { this.loading = null; });
    return this.loading;
  }
  langName(code) { const l = this.langs.get(code); return l ? l[getLang()] || l.it : code; }

  // ------------------------------------------------------------------------------------- colori nel cielo (usato da ui.js)
  // { color, dim } per la stella con quell'indice, oppure null se non ha un nome di cui conosciamo l'origine
  tint(index) {
    if (!this.colorMode || !this.data) return null;
    const r = this.byStar.get(index); if (!r) return null;
    const l = this.langs.get(r.lang);
    return { color: l.color, dim: !!this.focus && this.focus !== r.lang };
  }
  get active() { return this.colorMode && !!this.data; }

  setColor(on) {
    if (on === this.colorMode) return;
    this.colorMode = !!on;
    if (!on) this.focus = null;
    if (on) {
      this.load().then(() => { if (!this.colorMode) return; this._legendBuild(); this.app.panels.toast(T('Le stelle col nome ora hanno il colore della loro lingua.', 'Named stars now wear the colour of their language.'), 3200); }).catch(() => { this.colorMode = false; this.app.panels.toast(T('Non riesco a caricare i nomi. Riprova.', 'Could not load the names. Try again.'), 3000); });
    } else this._legendRemove();
    if (on) this.app.layers.labels = true;                      // i nomi colorati sono etichette: servono accese
  }

  _legendBuild() {
    this._legendRemove();
    const hud = document.getElementById('hud'); if (!hud) return;
    const it = getLang() === 'it';
    const chips = el('div', { class: 'nm-chips' });
    const mk = (code, label, color, n) => {
      const b = el('button', { class: 'nm-chip' + (this.focus === code ? ' on' : ''), 'data-lang': code, 'aria-pressed': String(this.focus === code), style: `--c:${color}`, onclick: () => { this.focus = this.focus === code ? null : code; this._legendRefresh(); } },
        el('i'), el('span', {}, label), n != null ? el('em', {}, String(n)) : '');
      return b;
    };
    for (const l of this.langs.values()) if (this.counts.get(l.code)) chips.append(mk(l.code, l[getLang()] || l.it, l.color, this.counts.get(l.code)));
    const x = el('button', { class: 'nm-x', 'aria-label': it ? 'Torna ai colori normali' : 'Back to normal colours', html: ICONS.close, onclick: () => this.setColor(false) });
    this.legend = el('div', { id: 'nm-legend', role: 'group', 'aria-label': it ? 'Lingua d’origine dei nomi' : 'Language of origin of the names' },
      el('span', { class: 'nm-lt' }, it ? 'Origine dei nomi' : 'Origin of names'), chips, x);
    hud.append(this.legend);
  }
  _legendRefresh() { if (!this.legend) return; for (const b of this.legend.querySelectorAll('.nm-chip')) { const on = b.dataset.lang === this.focus; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } }
  _legendRebuild() { if (this.legend && this.data) this._legendBuild(); }
  _legendRemove() { if (this.legend) { this.legend.remove(); this.legend = null; } }

  // ------------------------------------------------------------------------------------- azioni su una stella
  fly(r) {
    const app = this.app; if (this.panel) this.panel.close();
    if (app.sky && app.sky.active) app.sky.exit(true);
    if (r.name === 'Cygnus X-1') { app.ui.goEntity(app.catalog.get('cygx1')); return; }      // è il nome del buco nero, non della stella che gli gira accanto
    const id = 's:' + r.i, obj = app.catalog.ensure(id), ent = app.catalog.get(id);
    if (!obj) return;
    app.ui.select(obj, ent); app.ui.go(obj);
  }
  // stasera, dal tuo luogo: il cielo si apre all'ora giusta e una freccia indica la stella (se sta sotto l'orizzonte dice a che ora sorge)
  findTonight(r) {
    const app = this.app; if (this.panel) this.panel.close();
    const p = app.sky.home;
    app.panels.fade(() => { app.here.go({ place: p, jd: tonightJd(p) }); app.here.finder.set({ id: 's:' + r.i, name: r.name }); });
  }

  // ------------------------------------------------------------------------------------- pannello
  open() {
    const app = this.app;
    this.panel = app.panels.open({
      id: 'names', title: S('Atlante dei nomi', 'Atlas of names'), sub: S('Da quale lingua viene il nome di ogni stella', 'Which language each star’s name comes from'), icon: 'book', hue: 285, cls: 'nm',
      onClose: () => { this.panel = null; this.open_ = null; const rg = this.app.rigel; if (rg && rg._cur && rg._cur.id.startsWith('nome-')) rg.stop(); },
      build: (box, p) => { this.box = box; this.panel = p; this.render(); },
    });
  }
  async render() {
    const box = this.box; if (!box || !this.panel) return;
    const it = getLang() === 'it', key = (this._rk = (this._rk || 0) + 1);
    box.innerHTML = '';
    if (!this.data) {
      box.append(el('p', { class: 'kp-note nm-busy' }, it ? 'Apro l’atlante…' : 'Opening the atlas…'));
      try { await this.load(); } catch (e) {
        if (key === this._rk && this.panel) { box.innerHTML = ''; box.append(el('p', { class: 'kp-note' }, it ? 'Non riesco a caricare i nomi (serve la rete la prima volta). Riprova.' : 'Could not load the names (the network is needed the first time). Try again.'), pill(S('Riprova', 'Try again'), 'swap', () => this.render(), 'primary')); }
        return;
      }
      if (key !== this._rk || !this.panel) return;
      box.innerHTML = '';
    }
    const total = this.rows.length;
    box.append(el('p', { class: 'nm-intro' }, it
      ? `Quasi ogni nome ha viaggiato: dal greco all’arabo, dall’arabo al latino, e poi fino alle nostre carte del cielo. Qui ce ne sono ${total}, ognuno con la sua lingua d’origine.`
      : `Almost every name has travelled: from Greek to Arabic, from Arabic to Latin, then onto our sky charts. Here are ${total}, each with its language of origin.`));
    // barra delle proporzioni (un tocco sceglie la lingua)
    const bar = el('div', { class: 'nm-bar', role: 'group', 'aria-label': it ? 'Quante stelle per lingua' : 'How many stars per language' });
    const order = [...this.langs.values()].filter((l) => this.counts.get(l.code)).sort((a, b) => this.counts.get(b.code) - this.counts.get(a.code));
    for (const l of order) {
      const n = this.counts.get(l.code);
      bar.append(el('button', { class: 'nm-seg' + (this.filter === l.code ? ' on' : ''), style: `flex:${n} 1 0;--c:${l.color}`, 'aria-label': `${l[getLang()]}: ${n}`, title: `${l[getLang()] || l.it} · ${n}`, onclick: () => { this.filter = this.filter === l.code ? null : l.code; this.render(); } }));
    }
    box.append(bar);
    // lingue
    const chips = el('div', { class: 'nm-filters', role: 'tablist' });
    chips.append(el('button', { class: 'nm-f' + (!this.filter ? ' on' : ''), role: 'tab', 'aria-selected': String(!this.filter), style: '--c:#fff', onclick: () => { this.filter = null; this.render(); } }, el('span', {}, it ? 'Tutte' : 'All'), el('em', {}, String(total))));
    for (const l of order) chips.append(el('button', { class: 'nm-f' + (this.filter === l.code ? ' on' : ''), role: 'tab', 'aria-selected': String(this.filter === l.code), style: `--c:${l.color}`, onclick: () => { this.filter = this.filter === l.code ? null : l.code; this.render(); } }, el('i'), el('span', {}, l[getLang()] || l.it), el('em', {}, String(this.counts.get(l.code)))));
    box.append(chips);
    // azioni
    const acts = el('div', { class: 'kp-row' });
    acts.append(pill(S('Colora le stelle nel cielo', 'Colour the stars in the sky'), 'sparkle', () => this.showInSky(), 'primary'));
    acts.append(pill(S('Una a caso', 'Surprise me'), 'swap', () => this.randomOne()));
    box.append(acts);
    // cerca
    const inp = el('input', { class: 'kp-input nm-q', type: 'search', placeholder: it ? 'Cerca un nome o un significato…' : 'Search a name or a meaning…', value: this.q, 'aria-label': it ? 'Cerca' : 'Search', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    inp.addEventListener('input', () => { this.q = inp.value; clearTimeout(this._qt); this._qt = setTimeout(() => this.fillList(), 120); });
    box.append(inp);
    this.listBox = el('div', { class: 'nm-list' });
    box.append(this.listBox);
    box.append(el('p', { class: 'kp-note nm-src' }, it
      ? 'I nomi sono quelli approvati dall’Unione Astronomica Internazionale (WGSN). Le etimologie sono scritte a mano: dove l’origine di una parola è incerta, qui non c’è un significato inventato.'
      : 'The names are those approved by the International Astronomical Union (WGSN). The etymologies are hand-written: where the origin of a word is uncertain, no meaning is made up here.'));
    this.fillList();
  }

  matches() {
    const q = norm(this.q.trim()), f = this.filter, out = [];
    for (const r of this.rows) {
      if (f && r.lang !== f) continue;
      if (q) {
        const hay = r._h || (r._h = norm([r.name, r.orig, r.m.it, r.m.en, r.note.it, r.note.en, conName(r.con, 'it'), conName(r.con, 'en'), this.langs.get(r.lang).it, this.langs.get(r.lang).en].join(' ')));
        if (!hay.includes(q)) continue;
      }
      out.push(r);
    }
    return out;
  }
  fillList(shown = CHUNK) {
    const box = this.listBox; if (!box) return;
    const it = getLang() === 'it';
    const all = this.matches(); this._shown = shown;
    box.innerHTML = '';
    if (!all.length) { box.append(el('p', { class: 'kp-note' }, it ? 'Nessun nome trovato: prova con un’altra parola.' : 'No name found: try another word.')); return; }
    const show = all.slice(0, this._shown);
    box.append(el('p', { class: 'nm-count' }, it ? `${all.length} ${all.length === 1 ? 'nome' : 'nomi'}` : `${all.length} ${all.length === 1 ? 'name' : 'names'}`));
    for (const r of show) box.append(this.card(r));
    if (all.length > show.length) box.append(el('div', { class: 'kp-row nm-more' }, pill(S(`Mostra altri ${Math.min(CHUNK, all.length - show.length)}`, `Show ${Math.min(CHUNK, all.length - show.length)} more`), 'plus', () => this.fillList(this._shown + CHUNK))));
  }
  // «Ascolta»: la voce di Rigel legge il nome, che cosa significa e la nota (registrati, in italiano). Il tasto compare solo dove c'è la registrazione (lo si sa quando arriva l'elenco)
  _listen(r) {
    const rg = this.app.rigel; if (!rg || !rg.audio) return '';
    const id = 'nome-' + r.i, list = blocchi(nomeDaLeggere(r, getLang()));
    const b = el('button', { class: 'btn rg-listen', hidden: true, style: 'margin: 2px 0 12px', 'data-rg-listen': id, onclick: () => { if (rg._speaking && rg._cur && rg._cur.id === id) rg.stop(); else rg.say(list, { id }); } });
    b.innerHTML = ICONS.volume + `<span>${T('Ascolta', 'Listen')}</span>`;
    rg.cardsReady().then(() => { if (rg.hasRecording(list)) b.hidden = false; });
    return b;
  }
  card(r) {
    const it = getLang() === 'it', l = this.langs.get(r.lang), meaning = r.m[getLang()] || r.m.it;
    const sub = [meaning, conName(r.con), r.mag < 11 ? (it ? 'mag ' : 'mag ') + r.mag.toFixed(2).replace('.', it ? ',' : '.') : ''].filter(Boolean).join(' · ');
    const orig = r.orig ? el('span', { class: 'nm-orig', dir: 'auto', lang: LANG_ATTR[r.lang] || '' }, r.orig) : '';
    const head = el('button', { class: 'nm-row', 'aria-expanded': 'false' },
      el('span', { class: 'nm-dot', style: `--c:${l.color}` }, el('b', {}, r.name.replace(/[^A-Za-zÀ-ž]/g, '').slice(0, 1).toUpperCase())),
      el('span', { class: 'nm-t' }, el('b', {}, r.name), el('span', { class: 'nm-s' }, sub)),
      orig, el('span', { class: 'cal-chev', html: ICONS.down || '' }));
    const more = el('div', { class: 'nm-more-box', hidden: true });
    const card = el('article', { class: 'nm-card', style: `--c:${l.color}`, 'data-i': String(r.i) }, head, more);
    const fill = () => {
      const note = r.note[getLang()] || r.note.it || (it ? 'Nome ufficiale approvato dall’IAU.' : 'Official name approved by the IAU.');
      more.append(
        el('div', { class: 'nm-tags' }, el('span', { class: 'nm-tag', style: `--c:${l.color}` }, el('i'), l[getLang()] || l.it), r.orig ? el('span', { class: 'nm-tag plain', dir: 'auto', lang: LANG_ATTR[r.lang] || '' }, r.orig) : ''),
        meaning ? el('p', { class: 'nm-mean' }, it ? 'Significa ' : 'Means ', el('b', {}, '«' + meaning + '»')) : '',
        el('p', { class: 'nm-note' }, note),
        this._listen(r),
        el('div', { class: 'kp-row' }, pill(S('Vai alla stella', 'Fly to the star'), 'target', () => this.fly(r), 'primary'), pill(S('Trovala nel cielo di stasera', 'Find it in tonight’s sky'), 'eye', () => this.findTonight(r))));
    };
    head.onclick = () => {
      const open = card.classList.toggle('open'); head.setAttribute('aria-expanded', String(open)); more.hidden = !open;
      if (open) {
        if (this._card && this._card !== card) { this._card.classList.remove('open'); this._card.querySelector('.nm-row').setAttribute('aria-expanded', 'false'); this._card.querySelector('.nm-more-box').hidden = true; }
        this._card = card; if (!more.firstChild) fill();
        setTimeout(() => card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
      } else this._card = null;
    };
    card._open = () => { if (!card.classList.contains('open')) head.click(); };
    return card;
  }
  randomOne() {
    this.filter = null; this.q = '';
    const r = this.rows[Math.floor(Math.random() * this.rows.length)];
    this.render().then(() => {
      // la stella scelta sta in cima all'elenco, già aperta
      const c = this.card(r), first = this.listBox.querySelector('.nm-count');
      const old = this.listBox.querySelector(`.nm-card[data-i="${r.i}"]`); if (old) old.remove();
      first ? first.after(c) : this.listBox.prepend(c);
      c._open(); this.box.scrollTo({ top: Math.max(0, this.listBox.offsetTop - 70), behavior: 'smooth' });
    });
  }
  // dal pannello al cielo: le stelle col nome prendono il colore della loro lingua (e compare la legenda in alto)
  showInSky() { if (this.panel) this.panel.close(); this.setColor(true); }
}
