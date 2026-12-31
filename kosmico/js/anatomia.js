// Vicino a un buco nero il cartiglio ha tre tasti in più: «Anatomia» (i nomi delle parti, ciascuno con una linea fino al punto giusto), «Senza Doppler»
// (com'è il disco se si toglie quell'effetto) e «Come nella foto» (dalla Terra, sfocato quanto l'immagine vera dell'Event Horizon Telescope).
// Sotto, sempre, quanto dura davvero un giro del disco: qui il tempo è accelerato o rallentato, e va detto.
// I punti indicati non sono messi a occhio: per ciascuno si cerca il raggio di luce che arriva da lì (immagine() in buchidati.js), così restano giusti da qualunque parte si guardi.
import { el, clamp, smoothstep, vcross, vdot, vscale, vsub, vnorm } from './util.js';
import { tr, onLang } from './i18n.js';
import { ICONS } from './icons.js';
import { BUCHI } from './buchidati.js';
import { ALTRI, testoGiu, giu } from './estremi.js';
import { PIEGA } from './piega.js';

const $ = (s) => document.querySelector(s), S = (it, en) => ({ it, en });
// un segmento (x0, y0, x1, y1) attraversa un rettangolo [sinistra, sopra, destra, sotto]?
const taglia = ([x0, y0, x1, y1], [a, b, c, d]) => { let t0 = 0, t1 = 1; for (const [v, q, w] of [[x1 - x0, a - x0, c - x0], [y1 - y0, b - y0, d - y0]]) { if (Math.abs(v) < 1e-6) { if (q > 0 || w < 0) return false; continue; } t0 = Math.max(t0, Math.min(q / v, w / v)); t1 = Math.min(t1, Math.max(q / v, w / v)); } return t0 < t1; };
const PARTI = {
  ombra: [S('Ombra', 'Shadow'), S('da qui la luce non torna', 'no light returns from here')],
  anello: [S('Anello di fotoni', 'Photon ring'), S('luce che gli ha girato attorno', 'light that circled around it')],
  dietro: [S('Disco, dietro', 'Disc, far side'), S('la gravità ne piega la luce fin qui', 'gravity bends its light up to here')],
  sotto: [S('Disco, da sotto', 'Disc, from below'), S('la luce è passata sotto', 'its light went underneath')],
  davanti: [S('Disco, davanti', 'Disc, near side'), null],
  viene: [S('Ci viene incontro', 'Coming towards us'), S('più luminoso e azzurro', 'brighter and bluer')],
  va: [S('Si allontana', 'Moving away'), S('più fioco e rosso', 'dimmer and redder')],
  stella: [S('La stella compagna', 'The companion star'), null],
  stella2: [S('La stessa stella', 'The same star'), S('la luce ha preso un’altra strada', 'its light took another path')],
};
const NOTA = {
  sgra: S('Un giro al bordo interno del disco dura 33 minuti. Qui, 9 secondi.', 'One turn at the inner edge of the disc takes 33 minutes. Here, 9 seconds.'),
  m87bh: S('Un giro al bordo interno del disco dura 34 giorni. Qui, 12 secondi.', 'One turn at the inner edge of the disc takes 34 days. Here, 12 seconds.'),
  cygx1: S('Un giro al bordo interno del disco dura 10 millesimi di secondo. Qui, 7 secondi.', 'One turn at the inner edge of the disc takes 10 thousandths of a second. Here, 7 seconds.'),
  '3c273': S('Un giro al bordo interno del disco dura circa 17 ore. Qui, 10 secondi. È questo il motore del quasar.', 'One turn at the inner edge of the disc takes about 17 hours. Here, 10 seconds. This is the engine of the quasar.'),
  gaiabh3: S('Attorno non ha gas, quindi niente disco: si nota solo perché piega la luce delle stelle.', 'It has no gas around it, so no disc: you notice it only because it bends starlight.'),
};
const SENZA = S('Senza effetto Doppler i due lati sarebbero uguali. Nella realtà brilla di più il gas che ci viene incontro.', 'Without the Doppler effect the two sides would be alike. In reality the gas coming towards us shines brighter.');
const FOTO = {
  sgra: S('Vista dalla Terra e sfocata come la foto vera del 2022: di più, un telescopio grande quanto la Terra non distingue.', 'Seen from Earth and blurred like the real 2022 photo: a telescope as big as the Earth cannot see any sharper.'),
  m87bh: S('Vista dalla Terra e sfocata come la foto vera del 2019: di più, un telescopio grande quanto la Terra non distingue.', 'Seen from Earth and blurred like the real 2019 photo: a telescope as big as the Earth cannot see any sharper.'),
};
ALTRI.piega = PIEGA;                                                            // la piega della Via Lattea sta nel suo file

export class Anatomia {
  constructor(ui) {
    this.ui = ui; this.app = ui.app; this.it = null; this.on = false; this.senza = false; this.foto = false; this.a = 0; this.f = 0; this.k = '';
    const b = (id, t, fn) => el('button', { class: 'pill', id: 'bh-' + id, 'aria-pressed': 'false', onclick: fn }, tr(t));
    this.T = { nomi: S('Anatomia', 'Anatomy'), senza: S('Senza Doppler', 'No Doppler'), foto: S('Come nella foto', 'As in the photo') };
    this.b = { nomi: b('nomi', this.T.nomi, () => this.nomi(!this.on)), senza: b('senza', this.T.senza, () => { this.senza = !this.senza; if (this.senza && this.foto) this.scatta(false); }), foto: b('foto', this.T.foto, () => this.scatta(!this.foto)) };
    this.nota = el('p', { class: 'bh-nota' }); this.riga = el('div', { class: 'bh-riga' }, this.b.nomi, this.b.senza, this.b.foto);
    this.box = el('div', { id: 'chip-bh', hidden: true }, this.nota, this.riga); $('#chip .chip-act').before(this.box);
    for (const t in ALTRI) this.riga.append(...ALTRI[t].crea(this));                 // stelle di neutroni, supernove, quasar: i loro tasti e le loro note stanno in estremi.js
    onLang(() => { for (const k in this.b) this.b[k].textContent = tr(this.T[k]); this.k = ''; });
  }
  nomi(si) { this.on = si; if (si && this.foto) this.scatta(false); }
  // dalla Terra, con il nord in alto, come nelle immagini pubblicate
  scatta(si) {
    this.foto = si; const p = this.it && this.it.place; if (!p) return;
    if (si) { if (this.on) this.nomi(false); this.senza = false; const d = this.it.rs * 25; this.app.fly(p, { foto: true, dist: d, duration: 3, arc: 0 }); this.fermo = null; } else this.app.fly(p, { duration: 2.4, arc: 0 });
  }
  spegni() { this.on = this.senza = this.foto = false; }

  frame(view, dt) {
    const app = this.app, bn = app.buchi, ui = this.ui, c = document.body.classList, tour = app.tours && app.tours.tour;
    const via = c.contains('studio-on') || c.contains('calm-on') || c.contains('intro') || !!tour, mod = via ? null : app.modelli.find((m) => m.attivo && ui.sel === m.attivo.place && m.pronto(this.it === m.attivo)), it = mod ? mod.attivo : null, tipo = it ? it.tipo : '', buco = tipo === 'buco', altro = ALTRI[tipo];
    if (it !== this.it) {
      const era = this.it && ALTRI[this.it.tipo]; if (era) era.esci(); const nomi = this.on && it && this.it && it.place === this.it.place; this.spegni(); this.on = !!nomi; this.it = it; this.y = this.fermi = null; this.b.foto.hidden = !buco || !FOTO[it.id]; this.b.senza.hidden = !buco || !it.d.disco;       // scendendo dal quasar al suo buco nero, i nomi restano accesi
      for (const t in ALTRI) for (const b of ALTRI[t].b) b.hidden = t !== tipo; if (buco && it.place.mod !== it) { ALTRI.quasar.b[1].hidden = false; } ALTRI.quasar.b[1].textContent = testoGiu(this); if (altro && altro.entra) altro.entra(this, it); this.riga.classList.toggle('uno', buco && this.b.senza.hidden); this.box.dataset.tipo = tipo;
    }
    // se in «Come nella foto» si gira o si zooma, si torna nitidi e si resta dove si è
    const nav = app.nav; if (this.foto && !nav.flight) { const q = [nav.yaw, nav.pitch, Math.log(nav.dist)]; if (!this.fermo) this.fermo = q; else if (q.some((x, i) => Math.abs(x - this.fermo[i]) > 0.03)) this.foto = false; }
    ui.lati.libera(this.on || this.foto);                                  // i nomi (e la foto) hanno bisogno di posto: la scala e i bottoni rientrano, e poi tornano
    const verso = (x, si, s) => clamp(x + (si ? dt : -dt) / s, 0, 1);
    this.a = verso(this.a, this.on && !nav.flight && (ui.sheetState === 'closed' || innerWidth >= 900), 0.35); this.f = verso(this.f, this.foto && !nav.flight, 0.9);
    bn.doppler = verso(bn.doppler, !this.senza, 0.7); bn.foto = this.f * this.f * (3 - 2 * this.f);
    // la sfocatura: il telescopio distingue 20 milionesimi di secondo d'arco, e l'anello ne misura circa 50
    const sf = bn.foto > 0 ? (0.33 * bn.px * bn.foto).toFixed(1) : 0; if (sf !== this.sf) { this.sf = sf; $('#c').style.filter = sf > 0 ? `blur(${sf}px)` : ''; }
    for (const m of app.modelli) if (m !== mod && m.attivo && ALTRI[m.attivo.tipo]) ALTRI[m.attivo.tipo].riposa(m, verso); if (altro) altro.stato(this, it, dt, verso);
    const nota = altro ? altro.nota(this, it) : '', k = it ? it.id + tipo + this.on + this.senza + this.foto + nota : ''; if (k !== this.k || (it && this.box.hidden)) {
      this.k = k; this.box.hidden = !it; $('#chip').classList.toggle('bh', !!it);
      if (it) { this.nota.textContent = altro ? nota : tr(this.foto ? FOTO[it.id] : this.senza ? SENZA : NOTA[it.id]); for (const [n, v] of [['nomi', this.on], ['senza', this.senza], ['foto', this.foto]]) { this.b[n].classList.toggle('on', v); this.b[n].setAttribute('aria-pressed', String(v)); } }
    }
    this.dt = dt; if (it && this.a > 0) (altro ? this._altri(view, it, altro) : this._disegna(view, it)); else this.y = this.fermi = null;
  }

  // dove si vede ciascuna parte: [nome, direzione vista dalla camera]
  _parti(it, D) {
    const bn = this.app.buchi, u0 = 1 / D, c = vscale(bn.v, -1 / Math.hypot(...bn.v)), n0 = it.ax.n, h = vdot(c, n0), n = h < 0 ? vscale(n0, -1) : n0, alto = this.alto = Math.asin(clamp(Math.abs(h), 0, 1)), out = [], vedi = (p, r, giro) => bn.direzione(p, r, giro);      // c: dal buco nero verso di noi; alto: quanto si guarda il disco dall'alto (o da sotto)
    const su = vnorm(vsub(n, vscale(c, vdot(n, c)))), lato = vcross(c, su), orlo = Math.asin(Math.min(1, 2.598 * u0 * Math.sqrt(1 - u0))), bordo = (a) => [0, 1, 2].map((i) => (su[i] * Math.cos(a) - lato[i] * Math.sin(a)) * Math.sin(orlo) * 1.012 - c[i] * Math.cos(orlo));
    out.push(['ombra', vscale(c, -1)], ['anello', bordo(0.75)]);
    if (it.d.disco) {
      const f = vnorm(vsub(c, vscale(n, vdot(c, n)))), v = vcross(f, n0);                               // f: il punto del disco più vicino a noi; v: quello che ci viene incontro
      if (alto < 1.2) out.push(['viene', vedi(v, 5)], ['va', vedi(vscale(v, -1), 5)]);
      if (alto < 0.85) out.push(['dietro', vedi(vscale(f, -1), 4.6)], ['davanti', vedi(f, 6.5)]);
      if (alto < 0.3 && it.d.disco.r0 < 3) out.push(['sotto', vedi(vscale(f, -1), 4.5, true)]);
    }
    if (it.d.stella && bn.stella) { const s = vsub(bn.stella.da, bn.v), L = Math.hypot(...s), p = vscale(s, 1 / L); out.push(['stella', vedi(p, L / it.rs)], ['stella2', vedi(p, L / it.rs, true)]); }
    return out;
  }

  _disegna(view, it) {
    const bn = this.app.buchi, ui = this.ui, pr = this._pr(view, ui.W, ui.H);
    const P = new Map(this._parti(it, bn.D).map(([k, d]) => [k, pr(d)])), o = P.get('ombra'); if (!o) return;
    const px = bn.px, F = this._foglio(view, o, px), { cx, W, H, fUi, maiu, top, base, su, corto, fine, xs, xd } = F, capo = Math.sign((P.get('dietro') || [0, o[1] - 1])[1] - o[1]) || -1, giu = [fine(xs - 8, 90), fine(xd - 90, 90)].map((y) => y - o[1]), alt = (a, b, destra) => (b * capo < 0 ? o[1] - Math.min(a, su * 0.96) : o[1] + Math.min(a, giu[destra ? 1 : 0] * 0.9));      // capo: da che parte si vede piegato il retro del disco (sopra, o sotto se si guarda da sotto)
    const dx = (k) => (P.get(k) ? P.get(k)[0] > o[0] : false), posti = [];
    const metti = (k, destra, y) => { if (typeof y === 'function') y = y(destra); const p = P.get(k); if (p && p[0] > 4 && p[0] < W - 4 && p[1] > top - 10 && p[1] < base - 4) posti.push({ k, p, destra, y }); };
    // in ordine di importanza: se in una colonna non c'è posto per tutti, rinunciano gli ultimi
    for (const k of ['viene', 'va']) metti(k, dx(k), (d) => alt(Math.max(70, 0.95 * px), 1, d));
    metti('anello', dx('anello'), (d) => alt(Math.max(124, 1.75 * px), 1, d)); metti('dietro', !dx('anello'), (d) => alt(Math.max(178, 2.5 * px), 1, d));
    for (const [k, a] of [['stella', 1], ['stella2', -1]]) { const p = P.get(k); if (p) metti(k, p[0] > o[0], (d) => (it.d.disco ? alt(a > 0 ? Math.max(196, 2.7 * px) : Math.max(160, 2.3 * px), a, d) : p[1] + (p[1] < o[1] ? -46 : 46))); }
    metti('davanti', posti.some((q) => q.k === 'stella2') ? !dx('stella2') : !dx('anello'), (d) => alt(Math.max(104, 1.5 * px), -1, d)); metti('sotto', dx('anello'), (d) => alt(Math.max(150, 2.2 * px), -1, d));
    const testo = this._targhe(posti, F, (k) => { let [t, s] = PARTI[k].map((x) => (x ? tr(x) : '')); if (this.senza && (k === 'viene' || k === 'va')) s = ''; if (k === 'stella') t = it.d.stella.nome || t; if (k === 'anello' && !it.d.disco) s = tr(S('luce di stelle che gli ha girato attorno', 'starlight that circled around it')); return [t, s]; });
    if (px > 26) { let [t, s] = PARTI.ombra.map(tr); if (maiu) t = t.toUpperCase(); const ce = (a, f, y, col) => { cx.font = f; testo(a, o[0] - cx.measureText(a).width / 2, y, f, col, 1); }; const due = px > 78, yo = o[1] + (it.d.disco ? capo * 0.34 * px * (1 - smoothstep(0.15, 0.9, this.alto)) : 0); ce(t, `600 12.5px ${fUi}`, yo - (due ? 9 : 0.01), '#fff'); if (due) ce(s, `400 11px ${fUi}`, yo + 8, 'rgba(232,236,248,.9)'); }      // con il disco davanti, dell'ombra si vede soprattutto la metà lontana
    cx.globalAlpha = 1;
  }
  // il nome e la riga sotto, con le misure della targhetta che li contiene: sul cielo pieno di luce le sole lettere si confonderebbero
  _misura([t, s], { cx, fUi, maiu, corto }) {
    if (maiu) t = t.toUpperCase(); if (corto) s = ''; cx.font = `600 12.5px ${fUi}`; const w1 = cx.measureText(t).width; cx.font = `400 11px ${fUi}`; const w2 = s ? cx.measureText(s).width : 0; return { t, s, w1, w2, l: Math.max(w1, w2) + 16, h: s ? 37 : 23 };
  }
  // si disegnano: T = [{ p: il punto, destra, x0, y0, l, h, t, s, f: quanto si vede }]
  _scrivi(T, { cx, fUi, acc, targa, orloT, raggio, xs, xd }) {
    cx.textBaseline = 'middle'; cx.lineJoin = 'round'; const al = this.a * this.a * (3 - 2 * this.a), testo = (t, x, y, f, col, k) => { cx.font = f; cx.globalAlpha = al * k; cx.strokeStyle = 'rgba(3,5,12,.82)'; cx.lineWidth = 3.4; cx.strokeText(t, x, y); cx.fillStyle = col; cx.fillText(t, x, y); };
    // prima tutte le linee, poi i nomi: una linea non passa mai sopra una scritta. Esce dalla targhetta verso il punto (senza salti, mentre il punto si muove), e il punto ha un cerchietto
    for (const { p, f, x0, y0, l, h } of T) {
      const mx = clamp(p[0], x0 + 12, x0 + l - 12), my = y0 + h / 2, dx = p[0] - mx, dy = p[1] - my, t = Math.min(dx ? ((dx > 0 ? x0 + l : x0) - mx) / dx : 9, dy ? h / 2 / Math.abs(dy) : 9), ax = mx + dx * t, ay = my + dy * t, L = Math.hypot(p[0] - ax, p[1] - ay);
      cx.globalAlpha = 0.9 * al * f; if (L > 10 && t < 1) for (const [c, g] of [['rgba(3,5,12,.6)', 3], [acc, 1.1]]) { cx.strokeStyle = c; cx.lineWidth = g; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(p[0] - (p[0] - ax) / L * 4, p[1] - (p[1] - ay) / L * 4); cx.stroke(); }
      for (const [c, g] of [['rgba(3,5,12,.6)', 3.4], [acc, 1.5]]) { cx.strokeStyle = c; cx.lineWidth = g; cx.beginPath(); cx.arc(p[0], p[1], 3.6, 0, 7); cx.stroke(); }
    }
    for (const { destra, t, s, w1, w2, f, x0, y0, l, h } of T) {
      cx.globalAlpha = al * f; cx.fillStyle = targa; cx.strokeStyle = orloT; cx.lineWidth = 1; cx.beginPath(); if (cx.roundRect) cx.roundRect(x0, y0, l, h, raggio); else cx.rect(x0, y0, l, h); cx.fill(); cx.stroke();
      testo(t, destra ? xd - w1 : xs, y0 + 12, `600 12.5px ${fUi}`, '#fff', f); if (s) testo(s, destra ? xd - w2 : xs, y0 + 27, `400 11px ${fUi}`, 'rgba(232,236,248,.96)', f);
    }
    return testo;
  }
  // le targhette con i nomi: posti = [{ k, p: dove punta la linea, destra, y }], in ordine di importanza; testi(k) = [nome, riga sotto]
  _targhe(posti, F, testi) {
    const { top, corto, fine, xs, xd } = F, T = [], dt = this.dt || 0.016;
    posti.forEach((q, i) => { q.i = i; }); for (const q of posti.sort((a, b) => (corto ? a.p[1] - b.p[1] : a.y - b.y))) {
      const m = this._misura(testi(q.k), F), { l, h } = m, x0 = q.destra ? xd - l + 8 : xs - 8, dentro = q.p[0] > x0 - 6 && q.p[0] < x0 + l + 6;
      const bot = fine(x0, l); let y0 = clamp(q.y - 12, top - 4, bot - h); if (dentro && q.p[1] > y0 - 9 && q.p[1] < y0 + h + 9) y0 = q.p[1] - h - 12 > top - 4 ? q.p[1] - h - 12 : q.p[1] + 12;      // mai sopra il punto che indica
      for (const r of T) if (x0 < r.x0 + r.l && x0 + l > r.x0 && y0 < r.y0 + r.h + 4 && y0 + h + 4 > r.y0) y0 = r.y0 + r.h + 5; T.push({ q, p: q.p, destra: q.destra, ...m, x0, y0, bot });
    }
    // le targhette non si accavallano: si scende (sopra), e se in fondo il posto finisce si risale
    const incolonna = (a, b) => a !== b && a.x0 < b.x0 + b.l && a.x0 + a.l > b.x0, risali = () => { for (let i = T.length - 1; i >= 0; i--) { const a = T[i]; let fondo = a.bot; for (const b of T.slice(i + 1)) if (incolonna(a, b)) fondo = Math.min(fondo, b.y0 - 5); if (a.y0 + a.h > fondo) a.y0 = fondo - a.h; } };
    for (risali(); T.length;) { const a = T.find((x) => x.y0 < top - 5); if (!a) break; T.splice(T.indexOf(T.filter((b) => b === a || incolonna(a, b)).sort((x, y) => y.q.i - x.q.i)[0]), 1); for (const b of T) b.y0 = Math.max(b.y0, clamp(b.q.y - 12, top - 4, b.bot - b.h)); for (const b of T) for (const c of T) if (T.indexOf(c) < T.indexOf(b) && incolonna(b, c) && b.y0 < c.y0 + c.h + 4) b.y0 = c.y0 + c.h + 5; risali(); }
    // e non coprono nessuno dei punti indicati: se succede, si cerca il posto libero più vicino
    const libera = (a, y) => y >= top - 5 && y + a.h <= a.bot && T.every((b) => !incolonna(a, b) || y >= b.y0 + b.h + 4 || y + a.h <= b.y0 - 4) && posti.every(({ p }) => p[0] < a.x0 - 5 || p[0] > a.x0 + a.l + 5 || p[1] < y - 7 || p[1] > y + a.h + 7);
    for (const a of T) if (!libera(a, a.y0)) for (let d = 1; d < 160; d++) { const y = [a.y0 + d, a.y0 - d].find((v) => libera(a, v)); if (y !== undefined) { a.y0 = y; break; } }
    // girando la vista scivolano al loro posto, invece di saltarci. Se due si scambiano di posto non si attraversano: spariscono da dove sono e riaffiorano dove devono stare
    const prima = this.y, k = 1 - Math.exp(-14 * dt), nome = (a) => a.q.k + a.q.destra; this.y = {};
    for (const a of T) { const e = prima && prima[nome(a)]; a.va = a.y0; a.f = e ? Math.min(1, e.f + dt / 0.22) : prima ? 0 : 1; if (e && Math.abs(e.y - a.y0) > 0.3) a.y0 = e.y + (a.y0 - e.y) * k; }
    for (let i = 0, urti = true; urti && i < 6; i++) { urti = false; for (const a of T) for (const b of T) if (incolonna(a, b) && a.y0 < b.y0 + b.h + 1 && a.y0 + a.h + 1 > b.y0) for (const c of [a, b]) if (Math.abs(c.va - c.y0) > 0.3) { c.y0 = c.va; c.f = 0; urti = true; } }
    for (const a of T) this.y[nome(a)] = { y: a.y0, f: a.f };
    return this._scrivi(T, F);
  }
  // Ciò che gira da solo (una pulsar, un magnetar) muove di continuo i suoi punti: qui il nome sta fermo e si muove la linea. giro() dice dove passeranno i punti nel giro intero, così i nomi si mettono fuori strada (segno: quando cambia, il giro va rifatto). Un nome
  // cambia posto solo se non ci sta più, se copre a lungo un punto, o se il suo punto è finito lontano o dall'altra parte: di poco scivola, altrimenti sfuma e ricompare; due nomi non si attraversano mai.
  // chi: tutte le parti, in ordine di importanza (se lo spazio non basta rinunciano le ultime); ora = { parte: il suo punto }, solo quelle in vista
  _ferme(chi, ora, o, px, F, testi, giro, segno = '') {
    const { top, fine, xs, xd } = F, dt = this.dt || 0.016, primo = !this.fermi, M = this.fermi || (this.fermi = { nomi: new Map(), orme: new Set(), medi: {}, mosso: 0, eta: 0 }), punti = Object.values(ora), nav = this.app.nav, A = [];
    const v = [nav.yaw, nav.pitch, Math.log(nav.dist)], cambia = (da, q) => !da || v.some((x, i) => Math.abs(x - da[i]) > q); M.mosso = M.v && cambia(M.v, 0.2 * dt) ? 1.2 : M.mosso - dt; M.v = v;      // un dito gira o avvicina la vista: i nomi si rimettono a posto più in fretta
    if (M.mosso > 0) { M.orme.clear(); M.medi = {}; M.vista = null; }
    else if (giro && (cambia(M.vista, 0.05) || segno !== M.segno)) {                                       // le orme: le caselle di 12 pixel in cui passa un punto; medi: attorno a dove sta, in media, ciascuna parte; fissi: i punti che non girano
      M.vista = v; M.segno = segno; M.eta = 0; M.orme.clear(); M.medi = {}; const G = giro(), som = {}, segna = (p) => M.orme.add(Math.round(p[0] / 12) * 1000 + Math.round(p[1] / 12));
      G.forEach((g, i) => { const dopo = G[(i + 1) % G.length]; for (const k in g) { const p = g[k], q = dopo[k], s = som[k] || (som[k] = [0, 0, 0, p, 0]); s[0] += p[0]; s[1] += p[1]; s[2]++; s[4] = Math.max(s[4], Math.hypot(p[0] - s[3][0], p[1] - s[3][1])); const L = q ? Math.hypot(q[0] - p[0], q[1] - p[1]) : 0; for (let t = 0; t <= (L < 160 ? L : 0); t += 6) segna(L ? [p[0] + (q[0] - p[0]) * t / L, p[1] + (q[1] - p[1]) * t / L] : p); } });
      M.fissi = []; for (const k in som) { M.medi[k] = [som[k][0] / som[k][2], som[k][1] / som[k][2]]; if (som[k][4] < 6) M.fissi.push(M.medi[k]); } for (const a of M.nomi.values()) if (!a.vivo && !a.f) a.posto = false;
    }
    M.eta += dt; let gira = false; for (const k of chi) {
      let a = M.nomi.get(k); const p = ora[k], r = M.medi[k]; if (!p && !r && !a) continue; if (!a) M.nomi.set(k, a = { k, f: primo ? 1 : 0, male: 0, sotto: 0, attesa: 0 });
      if (p && a.vivo && Math.hypot(a.p[0] - p[0], a.p[1] - p[1]) > 0.5 * dt) gira = true; a.vivo = !!p; a.p = p || a.p || r; a.r = r || a.p; if (p || r) Object.assign(a, this._misura(testi(k), F)); if (p || a.f > 0 || r) A.push(a);      // finché la stella gira da sola chi è nascosto tiene il posto: tornerà tra poco
    }
    const X = (a, d = a.destra) => (d ? xd - a.l + 8 : xs - 8), alta = (b) => Math.min(b.y, b.y0), bassa = (b) => Math.max(b.y, b.y0) + b.h; for (const a of A) a.fondo = [fine(X(a, false), a.l), fine(X(a, true), a.l)];
    const vuoto = (a, d, y, y1) => { const x0 = X(a, d); return A.every((b) => b === a || !b.posto || x0 + a.l <= X(b) || x0 >= X(b) + b.l || y >= bassa(b) + 4 || y1 <= alta(b) - 4); }, dentro = (a, d, y) => y >= top - 5 && y + a.h <= a.fondo[+d] && vuoto(a, d, y, y + a.h);
    const copre = (a, d, y, m, P = punti) => { const x0 = X(a, d); return P.some((p) => p[0] > x0 - m && p[0] < x0 + a.l + m && p[1] > y - m && p[1] < y + a.h + m); }, storto = (a, d) => (d ? o[0] - a.r[0] : a.r[0] - o[0]);
    const linea = (a, d, y, p = M.vista ? a.r : a.p) => [clamp(p[0], X(a, d) + 12, X(a, d) + a.l - 12), y + a.h / 2, ...p], scatola = (a, d, y) => [X(a, d), y, X(a, d) + a.l, y + a.h];
    // quante caselle calpestate dai punti ci sono sotto una targhetta
    const orme = (a, d, y) => { if (!M.orme.size) return 0; const [x0, y0, x1, y1] = scatola(a, d, y); let n = 0; for (let u = Math.round(x0 / 12); u <= Math.round(x1 / 12); u++) for (let w = Math.round((y0 - 3) / 12); w <= Math.round((y1 + 3) / 12); w++) if (M.orme.has(u * 1000 + w)) n++; return n; };
    // il posto che costa meno: vicino al suo punto e dalla sua parte, dove non passano punti, non sopra la stella (px è il suo raggio), senza linee sotto altri nomi
    const fisso = (a, d, y) => { const st = storto(a, d), n = orme(a, d, y), sul = [0.1, 0.3, 0.5, 0.7, 0.9].filter((u) => Math.hypot(X(a, d) + a.l * u - o[0], y + a.h / 2 - o[1]) < px).length; return 40 * sul + (M.vista && copre(a, d, y, 5, M.fissi) ? 120 : 0) + Math.abs(y - clamp(a.r[1] + (a.r[1] < o[1] ? -58 : 58) - a.h / 2, top - 4, a.fondo[+d] - a.h)) + (st > 24 ? 60 + st : 0) + (n ? 50 + 12 * n : 0); }, costo = (a, d, y) => {
      let c = fisso(a, d, y); for (const b of A) if (b !== a && b.posto) c += (b.destra === d ? 8 : 0) + (taglia(linea(a, d, y), scatola(b, b.destra, b.y)) ? 50 : 0) + (b.vivo && taglia(linea(b, b.destra, b.y), scatola(a, d, y)) ? 30 : 0); return c;
    }, trova = (a, P = M.vista ? M.fissi : punti) => {      // P: i punti che non si possono coprire (di quelli che girano, se si conosce il giro, contano le orme)
      let m = null; for (const d of [false, true]) for (let y = top - 4; y <= a.fondo[+d] - a.h; y += 4) if (dentro(a, d, y) && !copre(a, d, y, 9, P)) { const c = costo(a, d, y); if (!m || c < m.c) m = { c, d, y }; } return m;
    }, sposta = (a, m) => { if (m && m.d === a.destra && Math.abs(m.y - a.y0) < 70 && vuoto(a, m.d, Math.min(a.y0, m.y), Math.max(a.y0, m.y) + a.h)) a.y = m.y; else a.esce = true; a.male = 0; }, prendi = (a) => { const m = trova(a); if (m) { a.destra = m.d; a.y = a.y0 = m.y; a.posto = true; a.male = 0; } return m; };
    for (const a of A) {
      if (!a.vivo) { a.f = Math.max(0, a.f - dt / 0.16); if (!a.f) { if (a.esce) a.esce = a.posto = false; if (!a.posto && M.vista && (a.attesa -= dt) <= 0 && !prendi(a)) a.attesa = 1; } continue; }
      if (a.posto && !a.f && (storto(a, a.destra) > 24 || !dentro(a, a.destra, a.y) || (!M.vista && copre(a, a.destra, a.y, 9)))) a.posto = a.esce = false;      // il suo punto era nascosto: torna dove stava, se va ancora bene
      if (a.posto && !a.esce) {
        const v = dt * (M.mosso > 0 ? 2.5 : 1), lontano = storto(a, a.destra) > 24 || Math.abs(a.y + a.h / 2 - a.r[1]) > 120 || orme(a, a.destra, a.y) > 0; a.sotto = copre(a, a.destra, a.y, 3) && !(M.vista && gira) ? a.sotto + v : 0; a.male = lontano ? a.male + v : 0;
        // un punto che gira passa sotto e se ne va: ci si sposta se resta lì (la vista si muove, o il tempo è fermo), o se c'è un posto davvero migliore. Conosciuto il giro, ci si sistema subito e poi non ci si muove più
        if (!dentro(a, a.destra, a.y)) sposta(a, trova(a)); else if (a.sotto > 0.8) { a.sotto = 0; const m = trova(a, punti); if (m) sposta(a, m); } else if (a.male > (M.vista ? 0.3 : 2)) { a.male = 0; const m = !(M.vista && M.eta > 2.5) && trova(a); if (m && m.c < costo(a, a.destra, a.y) - 25) sposta(a, m); }
      }
      if (a.esce) { a.f = Math.max(0, a.f - dt / 0.16); if (!a.f) a.esce = a.posto = false; }
      if (!a.posto && (a.attesa -= dt) <= 0 && !prendi(a)) {                       // non c'è posto: cede chi lo tiene senza essere in vista, o il meno importante degli altri
        a.attesa = 0.25; for (const b of [...A.filter((b) => !b.vivo && b.posto && !b.f), ...A.slice(A.indexOf(a) + 1).filter((b) => b.vivo && b.posto && !b.esce)].reverse()) {
          b.posto = false; const si = trova(a); if (!si) { b.posto = true; continue; } a.attesa = 0; b.attesa = 1; if (b.vivo) b.posto = b.esce = true; break;
        }
      }
      if (a.posto && !a.esce) a.f = Math.min(1, a.f + dt / 0.22); if (a.posto) a.y0 = Math.abs(a.y - a.y0) < 0.3 ? a.y : a.y0 + (a.y - a.y0) * (1 - Math.exp(-14 * dt));
    }
    return this._scrivi(A.filter((a) => a.posto && a.f > 0).map((a) => ({ ...a, x0: X(a) })), F);
  }
  // il foglio su cui si scrive: colori del tema, fin dove si può scendere, e da che parte stanno le due colonne di nomi
  _foglio(view, o, px) {
    const ui = this.ui, cx = ui.cx, W = ui.W, H = ui.H, css = getComputedStyle(document.documentElement), fUi = css.getPropertyValue('--f-ui').trim() || 'sans-serif', acc = css.getPropertyValue('--accent').trim() || '#e8c46a', maiu = css.getPropertyValue('--cap').trim() === 'uppercase', targa = css.getPropertyValue('--panel').trim() || 'rgba(10,12,24,.7)', orloT = css.getPropertyValue('--line2').trim() || 'rgba(255,255,255,.12)', raggio = parseFloat(css.getPropertyValue('--r-sm')) || 0;
    const chip = $('#chip'), cr = $('#crumbs'), top = (cr && cr.offsetHeight ? cr.offsetTop + cr.offsetHeight : 60) + 14, base = chip.offsetHeight ? chip.offsetTop : H - 80, su = o[1] - top, corto = su < 150;
    const fine = (x0, l) => Math.min(base, ...Object.values(ui.lati.tab).filter((e) => e.offsetHeight && x0 < e.offsetLeft + e.offsetWidth + 4 && x0 + l > e.offsetLeft - 4).map((e) => e.offsetTop)) - 12;      // fin dove può scendere una targhetta: il cartiglio, o la freccetta se le sta proprio sotto
    const m = W >= 600 ? 58 : 14, xs = Math.max(m, o[0] - 3.4 * px - 170), xd = Math.min(W - m, o[0] + 3.4 * px + 170);      // m: sugli schermi larghi le colonne stanno all'interno delle freccette laterali
    return { cx, W, H, fUi, acc, maiu, targa, orloT, raggio, top, base, su, corto, fine, xs, xd };
  }
  _pr(view, W, H) { return (d) => { const z = vdot(d, view.back); return z >= -0.02 * Math.hypot(...d) ? null : [(vdot(d, view.right) * view.proj[0] / -z * 0.5 + 0.5) * W, (0.5 - vdot(d, view.up) * view.proj[1] / -z * 0.5) * H]; }; }
  // stelle di neutroni, supernove, quasar: ogni parte ha la sua direzione (parti() in estremi.js, in ordine di importanza), e il nome le sta vicino
  _altri(view, it, altro) {
    const ui = this.ui, pr = this._pr(view, ui.W, ui.H), { centro, px, P } = altro.parti(this, it, view), o = pr(centro); if (!o) return; const F = this._foglio(view, o, clamp(px, 20, 90)), { W, top, base } = F; if (altro.sfondo) altro.sfondo(this, F, view);
    const punti = (P) => { const q = {}; for (const [k, d] of P) { const p = pr(d); if (p && p[0] > 4 && p[0] < W - 4 && p[1] > top - 10 && p[1] < base - 4) q[k] = p; } return q; };
    this._ferme(altro.chi, punti(P), o, px, F, (k) => altro.testi(it, k).map((x) => (x ? tr(x) : '')), altro.giro && (() => altro.giro(this, it, view).map(punti)), altro.segno && altro.segno(it)); F.cx.globalAlpha = 1;
  }
}

// «Buchi neri» nel menu Scopri: i quattro che si possono visitare, dal più piccolo al più grande
const QUATTRO = [
  { id: 'cygx1', hue: 205, t: S('Cygnus X-1', 'Cygnus X-1'), b: S('Il primo mai riconosciuto. L’orizzonte è largo 125 km: starebbe dentro la Sardegna. Una supergigante azzurra gli gira accanto e lo nutre.', 'The first ever recognised. Its horizon is 125 km wide: it would fit inside Sardinia. A blue supergiant circles beside it and feeds it.') },
  { id: 'gaiabh3', hue: 40, t: S('Gaia BH3', 'Gaia BH3'), b: S('Quello che dorme: nessun disco, nessuna luce. Si vede solo il cielo che gli si piega attorno, e la sua stella due volte.', 'The sleeping one: no disc, no light. You only see the sky bending around it, and its star twice.') },
  { id: 'sgra', hue: 26, t: S('Sagittarius A*', 'Sagittarius A*'), b: S('Il nostro, al centro della Via Lattea: 4,3 milioni di Soli. La sua ombra starebbe dentro l’orbita di Mercurio.', 'Ours, at the centre of the Milky Way: 4.3 million Suns. Its shadow would fit inside Mercury’s orbit.') },
  { id: 'm87bh', hue: 12, t: S('M87* (Pōwehi)', 'M87* (Pōwehi)'), b: S('6,5 miliardi di Soli: il primo di cui abbiamo visto l’ombra. Il Sistema Solare fino a Nettuno ci entrerebbe undici volte in fila.', '6.5 billion Suns: the first whose shadow we saw. The Solar System out to Neptune would fit across it eleven times.') },
];
export function scegliBuco(app) {
  app.buchi.prepara(app.R);
  app.panels.open({
    id: 'buchi', title: S('Buchi neri', 'Black holes'), sub: S('Come apparirebbero da vicino, calcolati raggio di luce per raggio di luce.', 'What they would look like up close, computed one light ray at a time.'), icon: 'buco', hue: 26, cls: 'buchi',
    build: (box, p) => {
      for (const q of QUATTRO) {
        const e = app.catalog.get(q.id), d = BUCHI[q.id].disco; if (!e) continue;
        box.append(el('button', { class: 'bh-card', style: `--hue:${q.hue}`, onclick: () => { p.close(); app.ui.goEntity(e); } }, el('span', { class: 'bh-ico' + (d ? '' : ' nudo'), 'aria-hidden': 'true' }), el('span', { class: 'bh-tx' }, el('b', {}, tr(q.t)), el('span', {}, tr(q.b))), el('span', { class: 'bh-va', html: ICONS.right || '' })));
      }
      if (app.inizio) box.append(el('button', { class: 'bh-card', style: '--hue:340', onclick: () => { p.close(); app.inizio.apri('bianco', true); } }, el('span', { class: 'bh-ico bianco', 'aria-hidden': 'true' }), el('span', { class: 'bh-tx' }, el('b', {}, tr(S('E se ci cadi dentro?', 'What if you fall in?'))), el('span', {}, tr(S('Ventotto secondi dall’orizzonte al centro di Sagittarius A*, contati davvero. E poi, forse, un altro cielo.', 'Twenty-eight seconds from the horizon to the centre of Sagittarius A*, counted in real time. And then, perhaps, another sky.')))), el('span', { class: 'bh-va', html: ICONS.right || '' })));
      box.append(el('p', { class: 'set-note' }, tr(S('È un modello: buchi neri che non ruotano, con i colori scelti in base alla temperatura. La luce vera di questi dischi è fatta soprattutto di onde radio e raggi X, che l’occhio non vede.', 'It is a model: black holes that do not spin, with colours chosen by temperature. The real light of these discs is mostly radio waves and X-rays, which the eye cannot see.'))));
    },
  });
}
