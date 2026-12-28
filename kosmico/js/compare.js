// Confronti in scala: corpi messi in fila alle dimensioni vere (cerchi concentrici) e quanto peseresti su ciascuno.
import { el } from './util.js';
import { getLang, onLang } from './i18n.js';
import { ICONS } from './icons.js';
import { num } from './cardsauto.js';

const P = (id, it, en, ids) => ({ id, it, en, ids });
const PRESETS = [
  P('tg', 'Terra e Giove', 'Earth and Jupiter', ['earth', 'jupiter']),
  P('tlm', 'Terra, Luna e Marte', 'Earth, Moon and Mars', ['earth', 'moon', 'mars']),
  P('st', 'Sole e Terra', 'Sun and Earth', ['sun', 'earth']),
  P('gig', 'Il Sole e due supergiganti', 'The Sun and two supergiants', ['sun', 's:25821', 's:109403']),
  P('vic', 'Il Sole, Sirio e Proxima', 'The Sun, Sirius and Proxima', ['sun', 's:29785', 's:64547']),
  P('tra', 'Giove, TRAPPIST-1 e il Sole', 'Jupiter, TRAPPIST-1 and the Sun', ['jupiter', 'exo:TRAPPIST-1', 'sun']),
  P('lune', 'Le lune maggiori', 'The largest moons', ['ganymede', 'titan', 'mercury', 'moon']),
  P('nani', 'Plutone, la Luna e la Terra', 'Pluto, the Moon and Earth', ['pluto', 'moon', 'earth']),
];
const COL = ['#e6c06a', '#8fb8ff', '#ff8f7a', '#7fd6a6', '#c9a0ff'];
const T = {
  it: { title: 'Confronti in scala', add: 'Aggiungi il corpo selezionato', none: 'Tocca un corpo sul cielo, poi torna qui.', gia: 'C’è già, qui sopra.', max: 'Qui ne stanno cinque: prima togline uno.', radius: 'Raggio', ratio: 'rispetto al primo', weight: 'Il tuo peso', kg: 'kg', note: 'Cerchi concentrici alle dimensioni vere. Il peso è quello che segnerebbe una bilancia in superficie; nelle stelle è un valore teorico, e dove la massa non è nota non lo calcolo.', close: 'Chiudi', rm: 'Togli' },
  en: { title: 'Scale comparisons', add: 'Add the selected body', none: 'Tap a body in the sky, then come back.', gia: 'It is already here, above.', max: 'Five fit here: remove one first.', radius: 'Radius', ratio: 'relative to the first', weight: 'Your weight', kg: 'kg', note: 'Concentric circles at true size. The weight is what a scale would read at the surface; for stars it is a theoretical value, and where the mass is unknown I do not compute it.', close: 'Close', rm: 'Remove' },
};
const u = (k) => T[getLang()][k];

export class Compare {
  constructor(app) {
    this.app = app; this.ids = PRESETS[0].ids.slice(); this.mass = 70;
    this.panel = el('section', { id: 'compare', class: 'panel', hidden: true });
    this.box = el('div', { class: 'panel-in' }); this.panel.append(this.box);
    document.getElementById('app').append(this.panel);
    onLang(() => { if (!this.panel.hidden) this.render(); });
  }
  open() { this.panel.hidden = false; this.app.panels.push('confronto', () => this.close()); this.render(); }
  close() { this.panel.hidden = true; this.app.panels.pop('confronto'); }
  bodies() { return this.ids.map((id) => this.app.find(id)).filter((o) => o && o.R > 0); }
  render() {
    const L = getLang(), B = this.bodies(), box = this.box; box.innerHTML = '';
    box.append(el('div', { class: 'set-h' }, el('h2', {}, u('title')), el('button', { class: 'ib', html: ICONS.close, onclick: () => this.close(), 'aria-label': u('close') })));
    const pre = el('div', { class: 'cmp-pre' });
    for (const p of PRESETS) pre.append(el('button', { class: 'btn' + (p.ids.join() === this.ids.join() ? ' primary' : ''), onclick: () => { this.ids = p.ids.slice(); this.render(); } }, p[L]));
    box.append(pre);
    if (B.length) {
      const sorted = B.map((b, i) => ({ b, i })).sort((a, b) => b.b.R - a.b.R), Rmax = sorted[0].b.R;
      const svg = ['<svg viewBox="0 0 320 320" class="cmp-svg" role="img">'];
      for (const { b, i } of sorted) { const r = Math.max(1.6, 150 * b.R / Rmax); svg.push(`<circle cx="160" cy="160" r="${r.toFixed(2)}" fill="${COL[i % 5]}" fill-opacity="${i === 0 ? 0.1 : 0.2}" stroke="${COL[i % 5]}" stroke-width="1.4"/>`); }
      svg.push('</svg>');
      box.append(el('div', { class: 'cmp-fig', html: svg.join('') }));
      const first = B[0];
      const rows = el('div', { class: 'cmp-rows' });
      B.forEach((b, i) => {
        const Rg = (b.spec && b.spec.Rm) || b.R, g = b.gm > 0 ? (b.gm / (Rg * Rg)) * 1000 / 9.80665 : 0;     // g di superficie in unità terrestri (km³/s² / km² = km/s²)
        const nm = b.name[L] || b.name.it;
        rows.append(el('div', { class: 'cmp-row' },
          el('i', { style: `background:${COL[i % 5]}` }),
          el('div', { class: 'cmp-n' }, el('b', {}, nm), el('span', {}, `${u('radius')} ${num(b.R, 3, L)} km${i ? ' · ' + num(b.R / first.R, 3, L) + ' × (' + u('ratio') + ')' : ''}`)),
          el('div', { class: 'cmp-w' }, g > 0 ? `${num(this.mass * g, 2, L)} ${u('kg')}` : '—'),
          B.length > 1 ? el('button', { class: 'ib small', html: ICONS.close, 'aria-label': u('rm'), onclick: () => { this.ids = this.ids.filter((x) => x !== b.id); this.render(); } }) : el('span')));
      });
      box.append(rows);
    }
    const add = el('button', { class: 'btn', onclick: () => { const s = this.app.ui && this.app.ui.sel, dici = (k) => this.app.panels.toast(u(k), 3200); if (!s || !(s.R > 0)) dici('none'); else if (this.ids.includes(s.id)) dici('gia'); else if (this.ids.length >= 5) dici('max'); else { this.ids.push(s.id); this.render(); } } }, u('add'));      // se non può aggiungere, dice perché (prima restava muto)
    const w = el('label', { class: 'cmp-m' }, u('weight') + ' ', el('input', { type: 'number', min: 1, max: 300, value: this.mass, onchange: (e) => { this.mass = Math.max(1, Math.min(300, Number(e.target.value) || 70)); this.render(); } }), ' ' + u('kg'));
    box.append(el('div', { class: 'cmp-act' }, add, w), el('p', { class: 'set-note' }, u('note')));
  }
}
