// I due lati dello schermo: a sinistra la scala delle distanze, a destra i bottoni. Una freccetta li fa rientrare e li riporta fuori; la scelta resta anche riaprendo l'app.
// Qui si decide anche dove stanno: sempre nello spazio libero, sopra ciò che c'è in basso (tempo, cartiglio, viaggio, scheda) e sotto ciò che c'è in alto.
// Prima avevano posti fissi: il cartiglio o il testo di un viaggio coprivano l'ultimo bottone, e con il telefono coricato i nomi della scala si accavallavano.
import { el } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang } from './i18n.js';

const $ = (s) => document.querySelector(s);
const FRECCIA = 36, SOPRA = 10, TRA = 8, SPAZIO = 5;                  // altezza della freccetta, distanza da ciò che sta sotto, dal pannello, e tra un bottone e l'altro (px)
const NOMI = { scala: { it: ['Nascondi la scala', 'Mostra la scala'], en: ['Hide the scale', 'Show the scale'] }, bottoni: { it: ['Nascondi i bottoni', 'Mostra i bottoni'], en: ['Hide the buttons', 'Show the buttons'] } };

export class Lati {
  constructor(ui) {
    this.ui = ui; this.app = ui.app; this.hud = ui.hud; this.box = $('#app'); this.scala = $('#ruler'); this.fabs = $('#fabs'); this.t = 0; this.v = {};
    this.tab = { scala: this._tab('scala', 'sx', 'ruler'), bottoni: this._tab('bottoni', 'dx', 'fabs') };
    this.tab.scala.append($('#rl-read'));                                // la distanza di adesso si legge accanto alla freccetta, sotto la scala
    onLang(() => { this._scrivi(); setTimeout(() => this.larghezza(), 0); });          // dopo che i nomi sono stati riscritti
    if (document.fonts) { document.fonts.ready.then(() => this.larghezza()); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => this.larghezza()); }
    window.addEventListener('resize', () => this.misura(true));
    this._scrivi(); this.larghezza(); this.misura(true);
  }
  _tab(k, lato, id) {
    const b = el('button', { class: 'lato ' + lato, id: 'lato-' + k, 'aria-controls': id, onclick: () => this.gira(k) }, el('i'));
    this.hud.append(b); return b;
  }
  via(k) { return !this.guida && (!!this.fuori || !!this.ui.s['via_' + k]); }
  libera(si) { if (!!this.fuori === !!si) return; this.fuori = !!si; this._scrivi(); this.misura(true); }      // fa posto per un po' (i nomi delle parti di un buco nero), senza toccare la scelta di chi usa l'app
  mostra(si) { if (!!this.guida === !!si) return; this.guida = !!si; this._scrivi(); this.misura(true); }      // la guida del primo avvio li vuole tutti e due in vista
  gira(k, via = !this.via(k)) { this.fuori = false; this.ui.s['via_' + k] = via; this.ui._save(); this._scrivi(); this.misura(true); }
  _scrivi() {
    for (const [k, b] of Object.entries(this.tab)) {
      const via = this.via(k), t = NOMI[k][getLang()][via ? 1 : 0]; this.hud.classList.toggle('via-' + k, via);
      b.querySelector('i').innerHTML = ICONS[(k === 'scala') === via ? 'right' : 'left']; b.setAttribute('aria-expanded', String(!via)); b.setAttribute('aria-label', t); b.title = t;
    }
  }
  // la scala è larga quanto serve al suo nome più lungo (cambia con la lingua e con i caratteri)
  larghezza() {
    const n = [...this.scala.querySelectorAll('.rl-tk span')].map((s) => s.scrollWidth), w = Math.ceil(28 + Math.max(60, ...n) + 9);
    this.larg = w; this.scala.style.setProperty('--rl-w', w + 'px'); this.tab.scala.style.setProperty('--rl-w', w + 'px'); this.h = 0; this.misura(true);
  }
  // guarda che cosa c'è sullo schermo e sistema i due lati (qualche volta al secondo; scrive solo se qualcosa è cambiato). Le misure sono quelle di arrivo, non quelle a metà di un'animazione
  misura(subito) {
    const now = performance.now(); if (!subito && now - this.t < 160) return; this.t = now;
    const W = window.innerWidth, H = window.innerHeight, coric = H <= 560 && W > H, ui = this.ui, tours = this.app.tours, viaggio = !!(tours && tours.tour);
    const c = (e) => e && e.offsetHeight > 0, tempo = $('#timebar'), basso0 = c(tempo) ? H - tempo.offsetTop : 8, scheda = W < 900 && ui.sheetState && ui.sheetState !== 'closed';
    let sch = 0; if (scheda) { const h = $('#sheet').offsetHeight; sch = { peek: 210, half: h * 0.54, full: h, mini: 64 }[ui.sheetState] || 0; }
    const giu = [$('#chip'), $('#tourbar'), $('#edbar')].filter(c), tocca = (e, a, b) => e.offsetLeft < b && e.offsetLeft + e.offsetWidth > a;
    const basso = (a, b) => Math.round(Math.max(basso0, sch, ...giu.filter((e) => tocca(e, a, b)).map((e) => H - e.offsetTop)));
    // in alto: il percorso, la scritta grande di un viaggio
    const cr = $('#crumbs'), riga1 = (c(cr) ? cr.offsetTop + cr.offsetHeight : 86) + 10; let alto = riga1;
    const grande = viaggio && !coric && W < 900 && tours.tour.steps.some((s) => s.cap); if (grande) alto = Math.max(alto, riga1 + parseFloat(getComputedStyle(tours.big).fontSize) * 1.05 + 6);
    const quota = SOPRA + FRECCIA + TRA, fermo = !coric && W < 900 && H >= 622 ? 222 : 0;      // con posto a sufficienza si sta già all'altezza del cartiglio: quando compare, niente si sposta
    // a destra: una colonna; se non ci sta, bottoni più piccoli, poi due colonne, poi una riga
    const angolo = W >= 900 && ui.sheetState === 'mini' ? 78 : 0;                                // sul computer la scheda ridotta sta nell'angolo in basso a destra
    let low = Math.max(fermo, angolo, basso(W - 74, W)), A = H - low - quota - alto, f = Math.floor(Math.min(56, (A - 4 * SPAZIO) / 5)), modo = '';
    if (coric || f < 44) { modo = !coric && A >= 3 * 46 + 2 * SPAZIO ? 'due' : 'riga'; f = 46; }
    if (modo === 'riga') { low = basso(W - 302, W); if (H - low - SOPRA - f < (coric ? 52 : riga1 - 4)) modo = 'no'; }
    // a sinistra: con la scheda aperta, in viaggio o coricati lo spazio è poco e la scala si stringe (i nomi tornano mentre la si usa)
    let stretta = coric || viaggio || !!scheda; let lowS = Math.max(fermo, basso(0, stretta && coric ? 60 : this.larg + 12), modo === 'riga' && !coric && !this.via('bottoni') ? low + SOPRA + f : 0), h = H - lowS - quota - alto; if (h < 240) stretta = true;
    // il corridoio libero fra i due lati (ci sta il nome della musica) e la linguetta dell'audio: accanto al percorso o, se i bottoni in riga arrivano fin lassù, sotto di loro
    const su = modo === 'riga' && H - low - SOPRA - f < riga1 - 10, aperta = W >= 900 && this.hud.classList.contains('sheet-open') ? $('#sheet').offsetWidth + 20 : 0;
    const cl = this.via('scala') || h < 104 ? 0 : stretta ? 40 : this.larg + 8, cd = this.via('bottoni') || modo === 'no' || (modo === 'riga' && !su) ? 0 : su ? 5 * f + 64 : (modo === 'due' ? 2 * f + SPAZIO : f) + 14;
    const au = su ? Math.max(riga1 - 42, H - low - SOPRA + 6) : riga1 - 42;
    const v = { via: [this.via('scala'), this.via('bottoni')], '--low-r': low + 'px', '--fab': f + 'px', '--low-l': lowS + 'px', '--alto': Math.round(alto) + 'px', modo, piccoli: f < 46, su, '--cor-l': cl + 'px', '--cor-r': cd + aperta + 'px', '--au': Math.round(au) + 'px', stretta, poca: h < 104, riga1: Math.round(riga1) };
    const k = JSON.stringify(v); if (k !== this.k) {
      this.k = k; for (const p of ['--low-r', '--fab', '--low-l', '--alto', '--cor-l', '--cor-r', '--au']) this.box.style.setProperty(p, v[p]); this.box.style.setProperty('--riga1', v.riga1 + 'px');
      this.box.style.setProperty('--sx', (this.via('scala') ? 40 : this.larg + 6) + 'px'); this.box.style.setProperty('--dx', (this.via('bottoni') ? 62 : 5 * f + 78) + 'px');      // coricato, ciò che sta in mezzo comincia dopo la scala e finisce prima dei bottoni
      this.fabs.classList.toggle('due', modo === 'due'); this.hud.classList.toggle('lati-riga', modo === 'riga'); this.hud.classList.toggle('no-bottoni', modo === 'no'); this.hud.classList.toggle('lati-su', v.su); this.fabs.classList.toggle('piccoli', v.piccoli); this.fabs.classList.toggle('stretti', f < 54);
      this.hud.classList.toggle('scala-stretta', stretta); this.hud.classList.toggle('no-scala', v.poca);
    }
    const alt = Math.round(h) - 26; if (alt !== this.h) { this.h = alt; this._diradaNomi(alt); }
    const th = $('#rl-thumb'), tx = $('#rl-read').textContent; if (th && th.getAttribute('aria-valuetext') !== tx) th.setAttribute('aria-valuetext', tx);
  }
  // quando la scala è corta restano i nomi più importanti, mai uno sull'altro
  _diradaNomi(h) {
    const ui = this.ui, passo = h / (ui.rlMax - ui.rlMin), messi = [];
    for (const m of [...(ui.rlMarks || [])].sort((a, b) => a.p - b.p)) { const ok = messi.every((x) => Math.abs(x - m.v) * passo >= 11.5); m.el.classList.toggle('muta', !ok); if (ok) messi.push(m.v); }
  }
}
