// Kit di interfaccia: pannelli a tutto schermo con titolo e icona, la cronologia del browser (il tasto Indietro di Android chiude il pannello
// invece di uscire dall'app) e gli avvisi brevi. Ogni funzione nuova di Kosmico apre il suo pannello da qui, così si somigliano tutti.
import { el } from './util.js';
import { ICONS } from './icons.js';
import { tr, getLang } from './i18n.js';

export class Panels {
  constructor(app) {
    this.app = app; this.stack = []; this.byId = new Map(); this._quiet = 0;
    window.addEventListener('popstate', () => this._pop());
    this.toastEl = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite', hidden: true });
    document.getElementById('app').append(this.toastEl);
  }
  get top() { return this.stack[this.stack.length - 1] || null; }
  get any() { return this.stack.length > 0; }

  // registra un pannello che si apre per conto suo (ricerca, impostazioni, scheda…): `close` lo chiude
  push(id, close) {
    if (this.stack.some((p) => p.id === id)) return;
    this.stack.push({ id, close });
    const go = () => { try { history.pushState({ kp: id }, ''); } catch (e) { /* niente */ } };
    if (this._quiet > 0) (this._after ||= []).push(go); else go();      // se un «indietro» è ancora in corso, il nuovo stato aspetta
  }
  // il pannello si è chiuso (con la X, con Esc, a mano): si toglie dall'elenco e dalla cronologia
  pop(id) {
    const i = this.stack.findIndex((p) => p.id === id); if (i < 0) return;
    const top = i === this.stack.length - 1;
    this.stack.splice(i, 1);
    if (!top) return;
    const via = () => {
      if (!history.state || history.state.kp !== id) return;
      this._quiet++; history.back();
      clearTimeout(this._qt); this._qt = setTimeout(() => { this._quiet = 0; this._flush(); }, 600);     // rete di sicurezza
    };
    if (this._quiet > 0) (this._after ||= []).push(via); else via();       // se si chiudono due cose di fila, la seconda aspetta il primo «indietro»
  }
  // ciò che aspettava, uno alla volta: se uno torna indietro, gli altri aspettano ancora
  _flush() { const q = this._after || []; this._after = null; while (q.length && !this._quiet) q.shift()(); if (q.length) this._after = [...q, ...(this._after || [])]; }
  // l'utente ha premuto Indietro: si chiude il pannello in cima
  _pop() {
    if (this._quiet) { this._quiet--; if (!this._quiet) this._flush(); return; }
    const p = this.stack.pop();
    if (p) p.close();
  }
  closeTop() { const p = this.top; if (!p) return false; p.close(); return true; }
  // via tutti i pannelli in un colpo (si torna al cielo): la cronologia torna indietro di altrettanti passi, o il tasto Indietro andrebbe premuto a vuoto
  closeAll() {
    const all = this.stack.splice(0), n = all.length; if (!n) return;
    for (const p of all.reverse()) p.close();
    if (history.state && history.state.kp) { this._quiet++; history.go(-n); clearTimeout(this._qt); this._qt = setTimeout(() => { this._quiet = 0; this._flush(); }, 600); }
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
    const t = this.toastEl, via = () => { t.classList.remove('show'); clearTimeout(this._tt); clearTimeout(this._th); this._th = setTimeout(() => { t.hidden = true; }, 250); };
    t.textContent = ''; t.append(el('span', {}, tr(text))); t.classList.toggle('act', !!act);
    if (act) t.append(el('button', { onclick: () => { via(); act.run(); } }, tr(act.label)));
    clearTimeout(this._tt); clearTimeout(this._th); t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    this._tt = setTimeout(via, ms);
  }
}

// un pulsante-etichetta tondo (pillola)
export const pill = (label, icon, on, cls = '') => el('button', { class: 'pill ' + cls, onclick: on }, icon ? el('span', { class: 'pi', html: ICONS[icon] || '' }) : '', tr(label));
// tempo in forma breve per una durata in secondi
export const mins = (s) => { const m = Math.max(1, Math.round(s / 60)); return getLang() === 'it' ? `${m} min` : `${m} min`; };

// tiene lo schermo acceso finché qualcuno lo chiede (bussola, contemplazione…); si ripristina da solo se la pagina torna visibile
export const awake = {
  who: new Set(), lock: null,
  async _get() {
    if (!this.who.size || this.lock || !navigator.wakeLock) return;
    try { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener('release', () => { this.lock = null; }); } catch (e) { /* niente */ }
  },
  hold(who) { this.who.add(who); this._get(); },
  release(who) { this.who.delete(who); if (!this.who.size && this.lock) { try { this.lock.release(); } catch (e) { /* niente */ } this.lock = null; } },
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') awake._get(); });
