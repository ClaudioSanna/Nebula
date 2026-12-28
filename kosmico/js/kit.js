// Kit di interfaccia: pannelli a tutto schermo con titolo e icona, la cronologia del browser (il tasto Indietro di Android chiude il pannello
// invece di uscire dall'app) e gli avvisi brevi. Ogni funzione nuova di Kosmico apre il suo pannello da qui, così si somigliano tutti.
import { el } from './util.js';
import { ICONS } from './icons.js';
import { tr, getLang } from './i18n.js';

// Le file di tasti che scorrono di lato: sul telefono si trascinano col dito; con un mouse le muove la rotella (prima, su un computer, i tasti oltre il bordo non si raggiungevano)
const FILE = '#crumbs, .cal-filters, .nm-filters, .nm-chips, .lab-chips, .sl-chips, .in-chips, .ac-chips';
const rotella = (e) => {
  if (e.ctrlKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;      // Ctrl ingrandisce la pagina, Maiusc e i touchpad vanno già di lato da soli
  const f = e.target && e.target.closest && e.target.closest(FILE); if (!f || f.scrollWidth <= f.clientWidth + 1) return;
  const prima = f.scrollLeft; f.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? f.clientWidth : 1);
  if (f.scrollLeft !== prima) e.preventDefault();      // arrivata in fondo, la rotella torna a scorrere il pannello
};

export class Panels {
  constructor(app) {
    this.app = app; this.stack = []; this.byId = new Map(); this._quiet = 0; this._after = null;
    window.addEventListener('popstate', () => this._pop());
    document.addEventListener('wheel', rotella, { passive: false });
    this.toastEl = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite', hidden: true });
    document.getElementById('app').append(this.toastEl); this._salta();
  }
  get top() { return this.stack[this.stack.length - 1] || null; }
  get any() { return this.stack.length > 0; }

  // Il tasto Indietro di Android chiude l'ultima cosa aperta: ciò che non passa da qui, con Indietro farebbe uscire dall'app.
  // Registra qualcosa che si apre per conto suo (ricerca, impostazioni, scheda…): `close` lo chiude.
  // `modo`: non un pannello ma uno stato dell'app (un viaggio in corso, il cielo di un luogo, lo Studio): Indietro lo chiude, closeAll() lo lascia stare
  push(id, close, modo = false) {
    if (this.stack.some((p) => p.id === id)) return;
    this.stack.push({ id, close, modo });
    this._poi(() => { try { history.pushState({ kp: id }, ''); } catch (e) { /* niente */ } });
  }
  // si è chiuso (con la X, con Esc, a mano): si toglie dall'elenco e dalla cronologia. Se sopra c'è altro, il suo passo resta nella cronologia, vuoto, e se ne va insieme a quello di sopra
  pop(id) {
    const i = this.stack.findIndex((p) => p.id === id); if (i < 0) return;
    if (i < this.stack.length - 1) { this.stack[i] = { id: null, vuoto: true }; return; }
    this._torna(this._cima(), id);
  }
  // toglie ciò che sta in cima, con i passi vuoti che ha sotto: dice quanti passi sono in tutto
  _cima() { let n = 1; this.stack.pop(); while (this.stack.length && this.top.vuoto) { this.stack.pop(); n++; } return n; }
  // se un «indietro» è ancora in corso, il resto aspetta: due di fila il browser li confonde
  _poi(f) { if (this._quiet > 0) (this._after ||= []).push(f); else f(); }
  _torna(n, id) {
    this._poi(() => {
      const s = history.state; if (!s || !s.kp || (id && s.kp !== id)) return;
      this._quiet++; history.go(-n);
      clearTimeout(this._qt); this._qt = setTimeout(() => { this._quiet = 0; this._flush(); }, 600);     // rete di sicurezza
    });
  }
  // ciò che aspettava, uno alla volta: se uno torna indietro, gli altri aspettano ancora
  _flush() { const q = this._after || []; this._after = null; while (q.length && !this._quiet) q.shift()(); if (q.length) this._after = [...q, ...(this._after || [])]; }
  // l'utente ha premuto Indietro: si chiude ciò che sta in cima
  _pop() {
    if (this._quiet) { this._quiet--; if (!this._quiet) this._flush(); this._salta(); return; }
    const p = this.top; if (!p) { this._salta(); return; }
    const n = this._cima() - 1; if (n) this._torna(n);
    p.close();
  }
  // un passo rimasto nella cronologia da qualcosa che non c'è più (si è aperto un link, si è ricaricata la pagina): lo si salta, o il tasto Indietro andrebbe premuto a vuoto
  _salta() { if (!this._quiet && !this._after && !this.stack.length && history.state && history.state.kp) this._torna(1); }
  closeTop() { const p = this.top; if (!p) return false; p.close(); return true; }
  // via tutti i pannelli in un colpo (si torna al cielo): la cronologia torna indietro di altrettanti passi
  closeAll() {
    const via = [], id = this.top && this.top.id; let n = 0;
    while (this.stack.length && !this.top.modo) { const p = this.stack.pop(); n++; if (!p.vuoto) via.push(p); }
    if (!n) return;
    for (const p of via) p.close();
    this._torna(n, id);
  }

  // pannello con intestazione: {id, title, sub, icon, hue, build(body, panel), foot(piede, panel), onClose, cls}; il piede resta fermo mentre il resto scorre
  open(spec) {
    const old = this.byId.get(spec.id); if (old) old.close();
    const box = el('section', { class: 'kp ' + (spec.cls || ''), role: 'dialog', 'aria-label': tr(spec.title) });
    const inn = el('div', { class: 'kp-in', style: `--hue:${spec.hue ?? 215}` });
    const titleEl = el('h2', {}, tr(spec.title)), subEl = el('p', {}, spec.sub ? tr(spec.sub) : '');
    const head = el('header', { class: 'kp-h' },
      spec.icon ? el('span', { class: 'kp-i', html: ICONS[spec.icon] || '' }) : '',
      el('div', { class: 'kp-t' }, titleEl, subEl),
      el('button', { class: 'ib', html: ICONS.close, 'aria-label': getLang() === 'it' ? 'Chiudi' : 'Close', onclick: () => p.close() }));
    if (!spec.sub) subEl.hidden = true;
    const body = el('div', { class: 'kp-b' }), foot = spec.foot ? el('footer', { class: 'kp-f' }) : null;
    inn.append(head, body); if (foot) inn.append(foot); box.append(inn);
    box.addEventListener('pointerdown', (e) => { if (e.target === box) p.close(); });
    document.getElementById('app').append(box);
    let closed = false;
    const p = {
      id: spec.id, el: box, body, head,
      look: (icon, hue) => { inn.style.setProperty('--hue', hue); const i = head.querySelector('.kp-i'); if (i) i.innerHTML = ICONS[icon] || ''; },      // simbolo e colore, dal vivo
      setTitle: (t, s) => { titleEl.textContent = tr(t); if (s !== undefined) { subEl.textContent = tr(s); subEl.hidden = !s; } },
      close: () => {
        if (closed) return; closed = true;
        this.pop(spec.id); this.byId.delete(spec.id);
        box.classList.add('out'); setTimeout(() => box.remove(), 180);
        if (spec.onClose) spec.onClose();
      },
    };
    this.byId.set(spec.id, p);
    this.push(spec.id, () => p.close());
    spec.build && spec.build(body, p);
    if (foot) spec.foot(foot, p);
    return p;
  }
  isOpen(id) { return this.byId.has(id); }

  // dissolvenza attraverso il nero: nasconde un cambio di scena brusco (entrare nel cielo, saltare a un'altra data)
  fade(fn, ms = 190) {
    let f = this.fadeEl;
    if (!f) { f = this.fadeEl = el('div', { id: 'kfade', 'aria-hidden': 'true' }); document.getElementById('app').append(f); }
    f.classList.add('on');
    setTimeout(() => { try { fn(); } finally { setTimeout(() => f.classList.remove('on'), 140); } }, ms);
  }

  // un avviso che resta finché non lo si tocca (per esempio «nuova versione pronta»)
  banner(text, onTap, id = 'banner') {
    let b = document.getElementById(id);
    if (!b) { b = el('button', { id, class: 'pill banner' }); document.getElementById('app').append(b); }
    b.onclick = () => onTap(); b.textContent = tr(text); b.hidden = false;
    return b;
  }

  // `act` ({label, run}) aggiunge un tasto: serve per «Annulla» dopo un'eliminazione
  toast(text, ms = 2600, act = null) {
    const t = this.toastEl, mio = this._tn = (this._tn || 0) + 1, via = () => { if (this._tn !== mio) return; t.classList.remove('show'); clearTimeout(this._tt); clearTimeout(this._th); this._th = setTimeout(() => { t.hidden = true; }, 250); };      // via() toglie questo avviso, non quello che nel frattempo ne ha preso il posto
    t.textContent = ''; t.append(el('span', {}, tr(text))); t.classList.toggle('act', !!act);
    if (act) t.append(el('button', { onclick: () => { via(); act.run(); } }, tr(act.label)));
    clearTimeout(this._tt); clearTimeout(this._th); t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    this._tt = setTimeout(via, ms);
    return via;      // chi l'ha mostrato può toglierlo prima del tempo (un avviso d'attesa, quando l'attesa finisce)
  }
}

// un pulsante-etichetta tondo (pillola)
export const pill = (label, icon, on, cls = '') => el('button', { class: 'pill ' + cls, onclick: on }, icon ? el('span', { class: 'pi', html: ICONS[icon] || '' }) : '', tr(label));
// tempo in forma breve per una durata in secondi
export const mins = (s) => { const m = Math.max(1, Math.round(s / 60)); return getLang() === 'it' ? `${m} min` : `${m} min`; };

// Lo schermo resta acceso finché qualcuno lo chiede: l'app intera (Impostazioni › «Schermo sempre acceso») e, anche senza, contemplazione, film, altare e bussola.
// Il telefono può riprendersi la parola quando vuole (pagina nascosta, risparmio energia): la si richiede appena la pagina torna in vista, e al primo tocco
export const awake = {
  who: new Set(), lock: null, chiede: false,
  async _get() {
    if (!this.who.size || this.lock || this.chiede || !navigator.wakeLock || document.visibilityState !== 'visible') return;
    this.chiede = true;
    try {
      const l = await navigator.wakeLock.request('screen');
      if (!this.who.size) l.release(); else { this.lock = l; l.addEventListener('release', () => { if (this.lock === l) this.lock = null; setTimeout(() => this._get(), 1500); }); }
    } catch (e) { /* batteria agli sgoccioli: si riprova al prossimo tocco */ }
    this.chiede = false;
  },
  hold(who) { this.who.add(who); this._get(); },
  release(who) { this.who.delete(who); if (!this.who.size && this.lock) { const l = this.lock; this.lock = null; try { l.release(); } catch (e) { /* niente */ } } },
};
document.addEventListener('visibilitychange', () => awake._get());
document.addEventListener('pointerdown', () => awake._get(), { capture: true, passive: true });
