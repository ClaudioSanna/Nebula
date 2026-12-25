// I comandi dell'audio sullo schermo: una linguetta sul bordo destro, con le barrette che si muovono con ciò che suona, e sotto di lei un piccolo mixer.
// Due righe, la musica e la voce di Rigel, ciascuna con il suo interruttore e il suo volume; in fondo le note che stanno suonando.
// Rientra da solo quando non lo si usa, appena si tocca il cielo, o con «indietro». Un volume a zero vuol dire spento: riaccendendo torna quello di prima.
// È lo stesso ovunque: sul cielo, nei viaggi, in Contemplazione (dai due tasti in alto) e nei pannelli che suonano (laboratorio, Sole nel tempo).
import { el } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang } from './i18n.js';

const T = (it, en) => (getLang() === 'it' ? it : en);
const RIENTRO = 8000, PASSO = 90;                                          // dopo quanto rientra se non lo si usa; ogni quanto si muovono le barrette (ms)
const QUIETE = [0.34, 0.72, 0.5, 0.26];                                    // le barrette ferme, nel silenzio
const APRE = '#audio-tab, .au-k, .calm-b[data-k="music"], .calm-b[data-k="voice"]';      // chi lo apre: toccarlo non è un tocco «fuori»
const barre = () => el('span', { class: 'eq', 'aria-hidden': 'true' }, ...QUIETE.map((h) => el('b', { style: `transform:scaleY(${h})` })));

export class Mixer {
  constructor(app) {
    this.app = app; this.aperto = false; this.t = 0; this.giu = false; this.moto = 0;
    this.lento = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.tab = el('button', { class: 'lato au', id: 'audio-tab', 'aria-controls': 'audio-box', onclick: () => this.gira() }, barre(), el('i', { html: ICONS.right }));
    document.getElementById('hud').append(this.tab);
    this.r = { musica: this._riga('musica'), voce: this._riga('voce') };
    this.note = el('div', { class: 'snd-f au-f' });
    this.box = el('section', { id: 'audio-box', role: 'group' }, this.r.musica.box, this.r.voce.box, this.note);
    document.getElementById('app').append(this.box);
    this.box.addEventListener('pointerdown', () => { this.giu = true; this.resta(); });
    for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { if (this.giu) { this.giu = false; this.resta(); } });
    this.box.addEventListener('keydown', () => this.resta());
    document.addEventListener('pointerdown', (e) => { const q = e.target; if (this.aperto && !this.box.contains(q) && !(q.closest && q.closest(APRE))) this.chiudi(); }, true);
    window.addEventListener('resize', () => { if (this.aperto) this.chiudi(); });
    document.addEventListener('visibilitychange', () => this._moto());
    app.on('audio', () => this.rinfresca());
    onLang(() => this.rinfresca());
    this.rinfresca();
  }
  _riga(k) {
    const r = { nome: el('b'), stato: el('span', { class: 'au-s' }) };
    r.vol = el('input', { type: 'range', class: 'au-v', min: 0, max: 1, step: 0.01, oninput: () => this._volume(k, +r.vol.value), onchange: () => { if (k === 'voce' && this.acceso(k)) this._prova(); } });
    r.sw = el('button', { class: 'au-b', role: 'switch', onclick: () => this.accendi(k, !this.acceso(k)) });
    r.box = el('div', { class: 'au-r au-' + k }, el('div', { class: 'au-t' }, el('div', { class: 'au-n' }, r.nome, r.stato), r.vol), r.sw);
    return r;
  }
  // il tasto da mettere nell'intestazione di un pannello che suona
  tasto() { return el('button', { class: 'ib au-k', 'aria-label': T('Musica e voce', 'Music and voice'), onclick: (e) => this.gira(e.currentTarget) }, barre()); }

  // ------------------------------------------------------------------------------------- acceso, spento, volume
  get calma() { const c = this.app.calm; return !!(c && c.on); }
  get nascita() { const n = this.app.inizio; return n && n.attivo ? n : null; }                 // «Come è nato l'universo» e «Monte d'Accoddi com'era»: lì la voce ha il suo interruttore
  get altare() { const a = this.app.altare; return a && a.attivo ? a : null; }
  get luogo() { return this.nascita || this.altare; }
  acceso(k) {
    const a = this.app; if (k === 'musica') return a.sound.on;
    return a.rigel.speaking || !!(this.calma ? a.calm.cfg.voice : this.luogo ? this.luogo.voceAccesa : a.rigel.cfg.auto);
  }
  accendi(k, v, prova = true) {
    const a = this.app;
    if (k === 'musica') { if (this.calma) a.calm.musica(v); else a.sound.enable(v); }
    else {
      if (!v) a.rigel.stop();                                              // tace subito, anche se stava leggendo una scheda
      if (this.calma) a.calm.voce(v); else if (this.luogo) this.luogo.voce(v); else a.tours.voce(v);
      if (v && prova) this._prova();
    }
    this.rinfresca(); this.resta();
  }
  _volume(k, v) {
    const a = this.app, si = v > 0.005;
    if (si) { if (k === 'musica') a.sound.setVolume(v); else a.rigel.set('vol', v); }
    if (si !== this.acceso(k)) this.accendi(k, si, false); else this.rinfresca();
  }
  // quando non c'è un racconto in corso, una frase fa sentire com'è la voce a quel volume
  _prova() { const a = this.app, n = this.nascita; if (!this.calma && !a.tours.tour && !a.rigel.speaking && !(n && n.va)) a.rigel.demo(); }

  // ------------------------------------------------------------------------------------- aprire e far rientrare
  gira(da = null) { if (this.aperto) this.chiudi(); else this.apri(da); }
  // `da`: il tasto da cui si apre, se non è la linguetta (il mixer si mette sotto di lui)
  apri(da = null) {
    const b = this.box; this.aperto = true;
    b.style.top = da ? Math.round(da.getBoundingClientRect().bottom + 10) + 'px' : ''; b.classList.toggle('sopra', !!(da && da.closest('.kp')));
    this.app.panels.push('audio', () => this.chiudi());
    this.rinfresca(); b.scrollTop = 0; b.classList.add('on'); this.resta();
  }
  chiudi() {
    if (!this.aperto) return;
    const rg = this.app.rigel; this.aperto = this.giu = false; clearTimeout(this.t); this.box.classList.remove('on');
    if (rg._cur && rg._cur.id === 'demo') rg.stop();
    this.app.panels.pop('audio'); this.rinfresca();
  }
  // resta fuori finché lo si usa (il dito su un volume, la frase di prova, la tastiera, il mouse sopra); poi rientra da solo
  resta() {
    clearTimeout(this.t); if (!this.aperto) return;
    this.t = setTimeout(() => {
      const rg = this.app.rigel, b = this.box;
      if (this.giu || (rg._cur && rg._cur.id === 'demo') || b.querySelector(':focus-visible') || (matchMedia('(hover: hover)').matches && b.matches(':hover'))) this.resta(); else this.chiudi();
    }, RIENTRO);
  }

  // ------------------------------------------------------------------------------------- ciò che si vede
  _statoVoce() {
    const a = this.app, si = this.acceso('voce'); if (a.rigel.speaking) return T('sta parlando', 'speaking');
    if (this.calma) return si ? T('racconta le tappe', 'tells the stops') : T('spenta', 'off');
    if (this.nascita) return si ? T('racconta i film', 'tells the films') : T('spenta nei film', 'off in films');
    if (this.altare) return si ? T('racconta l’altare', 'tells about the altar') : T('spenta sull’altare', 'off at the altar');
    if (a.tours.tour) return si ? T('racconta il viaggio', 'tells the journey') : T('spenta', 'off');
    return si ? T('racconta i viaggi', 'tells the journeys') : T('spenta nei viaggi', 'off in journeys');
  }
  rinfresca() {
    const a = this.app, so = a.sound, rg = a.rigel, mus = so.on, parla = rg.speaking;
    document.body.classList.toggle('au-m', mus);
    this.tab.setAttribute('aria-expanded', String(this.aperto)); this.tab.classList.toggle('aperta', this.aperto);
    this.tab.title = T('Musica e voce', 'Music and voice'); this.tab.setAttribute('aria-label', this.tab.title);
    this._moto();
    if (!this.aperto) return;
    this.box.setAttribute('aria-label', this.tab.title);
    const righe = [['musica', T('Musica', 'Music'), mus ? T('accesa', 'on') : T('spenta', 'off'), ICONS.note, ICONS.noteOff, +so.S.soundVol, true], ['voce', T('Voce di Rigel', 'Rigel’s voice'), this._statoVoce(), ICONS.volume, ICONS.soundOff, rg.cfg.vol, rg.supported]];
    for (const [k, nome, stato, ic, icNo, vol, ce] of righe) {
      const r = this.r[k], si = this.acceso(k), v = si ? vol : 0; r.box.hidden = !ce; if (!ce) continue;
      r.nome.textContent = nome; r.stato.textContent = stato; r.sw.innerHTML = si ? ic : icNo; r.sw.setAttribute('aria-checked', String(si)); r.sw.setAttribute('aria-label', nome);
      if (Math.abs(+r.vol.value - v) > 0.004) r.vol.value = v;
      r.vol.style.setProperty('--v', v); r.vol.setAttribute('aria-label', T('Volume: ', 'Volume: ') + nome); r.vol.setAttribute('aria-valuetext', Math.round(v * 100) + '%');
    }
    this.note.textContent = ''; this.note.hidden = !mus || !!so.quiet; if (!this.note.hidden) this.note.append(...so.foglio());       // nel laboratorio le note le scrive lui
    if (parla) this.resta();
  }
  // Le barrette: con la musica seguono le note vere (quattro fasce, dalle gravi alle acute); mentre Rigel parla si muovono da sole, nel suo azzurro (kosmico.css)
  _moto() {
    const va = this.app.sound.on && !this.lento && document.visibilityState === 'visible';
    if (va && !this.moto) this.moto = setInterval(() => this._barre(this.app.sound.livelli()), PASSO);
    else if (!va && this.moto) { clearInterval(this.moto); this.moto = 0; }
    if (!va) this._barre(null);
  }
  _barre(l) {
    for (const e of document.querySelectorAll('.eq')) if (!l || e.offsetParent) [...e.children].forEach((b, i) => { b.style.transform = `scaleY(${(l ? 0.16 + 0.84 * l[i] : QUIETE[i]).toFixed(2)})`; });
  }
}
