// Come è nato l'universo: sedici teorie, ognuna con la sua «forma del tempo» (una scultura di punti che si gira con il dito) e il suo film.
// Il film non è un video: è calcolato mentre lo guardi, si ferma, si scorre avanti e indietro e ci si gira dentro. Testi, conti e montaggio in iniziodati.js,
// le sculture in inizioforme.js, il disegno in inizioscena.js: si caricano solo quando si apre questa parte.
import * as THREE from 'three';
import { el, clamp, lerp, smoothstep, TAU } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { awake, pill } from './kit.js';
import { blocchi } from './voci.js';
import { TONICA } from './harmony.js';

const S = (it, en) => ({ it, en }), T = (it, en) => (getLang() === 'it' ? it : en), KEY = 'kosmico.inizio', GRANI = 60000;
const gira = (y, p) => { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(p), d = Math.sin(p); return [a, 0, b, -b * d, c, a * d, -b * c, -d, a * c]; };      // righe: destra, su, indietro
const attesa = () => new Promise((y) => requestAnimationFrame(() => y()));
const minuti = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

// dalle schede: di quale film, e di quale capitolo, si parla partendo da lì
export const DALLE_SCHEDE = { universe: ['bigbang', true], cmb: ['bigbang', [7]], cosmicweb: ['bigbang', [10]], momz14: ['bigbang', [9]], multiverso: ['multi', true] };

export class Inizio {
  constructor(app) {
    this.app = app; this.attivo = false; this.inFilm = false; this.x = 0; this.va = false; this.grande = false; this.g = 0; this.quieta = 0; this.vita = 0; this.forme = {}; this.cose = {}; this.r = null;
    this.vista = { gy: 0.4, gp: 0.2, gz: 1, fy: 0, fp: 0.06, fz: 1, vy: 0, vp: 0 };                       // orientamento e zoom della scultura (g) e di chi guarda il film (f); velocità residue (v)
    this.lento = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let c = {}; try { c = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { /* niente */ } this.cfg = Object.assign({ id: 'bigbang', musica: true, girata: false }, c); this._cv = -1;
    onLang(() => { if (this.attivo) this._testi(); }); document.addEventListener('visibilitychange', () => { this._cv = -1; });       // tornando all'app la voce riprende da dove il film è arrivato
    window.addEventListener('hashchange', () => { const l = this.dalLink(location.hash); if (l) { app.share._clearHash(); this.apri(l); } });
  }
  // «#nascita=bigbang»: il link che porta un amico davanti a una teoria
  dalLink(h) { const m = /^#?nascita=([a-z]+)$/.exec(h || ''); return m && m[1]; }
  link() { return this.app.share.appLink() + '#nascita=' + this.t.id; }
  async manda() {
    const url = this.link(), nome = tr(this.t.nome); if (navigator.share) { try { await navigator.share({ title: 'Kosmico', text: T(`${nome}: guarda il film, su Kosmico`, `${nome}: watch the film, on Kosmico`), url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); this.app.panels.toast(T('Link copiato', 'Link copied')); } catch (e) { this.app.panels.toast(url, 8000); }
  }
  _salva() { try { localStorage.setItem(KEY, JSON.stringify(this.cfg)); } catch (e) { /* niente */ } }
  _moduli() { return this._M ||= Promise.all([import('./inizioscena.js'), import('./inizioforme.js'), import('./iniziodati.js')]).then(([a, b, c]) => { this.sc = a; this.fo = b; this.da = c; }).catch((e) => { this._M = null; throw e; }); }

  // ------------------------------------------------------------------------------------- entrare e uscire
  // film: false apre la galleria, true il film dall'inizio, un numero il film da quel secondo
  async apri(id = this.cfg.id, film = false) {
    const app = this.app, R = app.R, x = film === true ? 0 : film; if (this.attivo) { if (id !== this.t.id) this.scegli(id); if (film !== false) this.gioca(x); return; } if (this._apro) { this._poi = [id, film]; return; }      // ci si sta ancora preparando: si apre subito dopo, senza perdere il tocco
    if (app.paused) { app.panels.toast(T('Chiudi prima ciò che è aperto.', 'Close what is open first.')); return; }
    this._apro = true; try { await Promise.all([this._moduli(), app.rigel.whenReady()]); } catch (e) { app.panels.toast(T('La prima volta questa parte va scaricata: serve la rete.', 'The first time, this part must be downloaded: you need a connection.'), 4200); this._apro = false; this._poi = null; return; }
    if (app.studio) app.studio.lascia(); if (app.tours && app.tours.active) app.tours.stop(true); if (app.sky && app.sky.active) app.sky.exit(true); app.ui.closeSheet(); app.ui.clearSel(); if (app.rigel) { app.rigel.hideBubble && app.rigel.hideBubble(); app.rigel.stop(); app.rigel.cardsReady().then(() => this._altoparlante()); }
    if (!this.root) this._build(); this.d.tit.textContent = T('Come è nato l’universo?', 'How was the universe born?'); this.b.esci.setAttribute('aria-label', T('Chiudi', 'Close'));      // la testata si vede già mentre si carica: titolo e tasto per uscire
    this.t = this.da.teoria(id); this._suono = app.sound.prestito(); app.sound.setQuiet(true);
    document.body.classList.add('inizio-on'); this.root.hidden = false; void this.root.offsetWidth; this.root.className = 'on carica'; awake.hold('inizio'); app.panels.push('inizio', () => this.chiudi());
    if (!this.s) { const s = new this.sc.Scena(); for (const g = s.crea(); !g.next().done;) await attesa(); this.s = s; this._scarica(); }
    if (!this.root.classList.contains('on')) { this._apro = false; const q = this._poi; this._poi = null; return q && this.apri(...q); }       // chiuso mentre si preparava
    this._sotto = { A: R.main.sceneA, B: R.main.sceneB, prima: R.main.prima }; R.main.sceneA = this.s.A; R.main.sceneB = this.s.B; R.main.prima = null; R.setBackdrop(0, 0, 0);
    this.s.scu.vuota = true; this.r = null; this.grande = false; this.g = 0; this.attivo = true; this._apro = false; this._scolpisci(this.t.id, true); this._testi(); this._modo(false);
    try { const b = R.gl.getRenderTarget(); R.gl.setRenderTarget(R.composer.readBuffer); const p = R.gl.compileAsync(this.s.B, R.camera); R.gl.setRenderTarget(b); await Promise.race([p, new Promise((y) => setTimeout(y, 3500))]); } catch (e) { /* si compilano al primo uso */ }
    this.root.classList.remove('carica'); this._poi = null; if (film !== false && this.attivo) this.gioca(x);
  }
  chiudi() {
    this._poi = null; if (!this.root || this.root.hidden) return; const app = this.app, R = app.R; if (this.inFilm) this.cfg.musica = app.sound.on; this._salva(); this._zitto(); this._taci();
    if (this.attivo) { R.main.sceneA = this._sotto.A; R.main.sceneB = this._sotto.B; R.main.prima = this._sotto.prima; } this.attivo = false; this.inFilm = false; this.va = false;
    app.sound.setQuiet(false); if (this._suono) this._suono(); this._suono = null; awake.release('inizio'); document.body.classList.remove('inizio-on'); this.root.classList.remove('on'); app.panels.pop('inizio-film'); app.panels.pop('inizio');
    clearTimeout(this._via); this._via = setTimeout(() => { if (!this.root.classList.contains('on')) this.root.hidden = true; }, 420); app.emit('audio');
  }
  // la rete simulata e la mappa della prima luce arrivano mentre si guarda la galleria
  _scarica() {
    const { leggiRete, retePovera, leggiFili } = this.sc; this.povera = false;
    const rete = fetch('./assets/univ/rete.bin').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => this.s.rete(leggiRete(b))).catch(() => { this.povera = true; this.s.rete(retePovera()); });
    const mappa = new THREE.TextureLoader().loadAsync('./assets/univ/cmb.jpg').then((t) => { t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; this.s.mappa(t); }).catch(() => { this.povera = true; });
    const fili = leggiFili('./assets/univ/fili').then((t) => this.s.fili(t)).catch(() => {});       // senza, restano i punti
    return this.pronto = Promise.all([rete, mappa, fili]);
  }

  // ------------------------------------------------------------------------------------- la struttura
  _build() {
    const tasto = (icona, cls, on) => el('button', { class: cls, html: ICONS[icona] || '', onclick: (e) => { e.stopPropagation(); this.sveglia(); on(e); } });
    this.b = { indietro: tasto('back', 'calm-b in-ind', () => this.app.panels.closeTop()), esci: tasto('close', 'calm-b', () => this.chiudi()), prima: tasto('left', 'in-pn', () => this.scorri(-1)), dopo: tasto('right', 'in-pn', () => this.scorri(1)),
      film: el('button', { class: 'btn primary in-via', onclick: () => this.gioca() }), scheda: el('button', { class: 'btn in-sc', onclick: () => this.scheda() }), va: tasto('play', 'calm-b in-va', () => this.pausa()), capP: tasto('left', 'in-cp', () => this.capitolo(-1)), capD: tasto('right', 'in-cp', () => this.capitolo(1)) };
    this.audio = this.app.mixer.tasto(); this.audio.className = 'calm-b au-k'; this.audio.addEventListener('click', () => this.sveglia());
    this.d = { tit: el('h2', { class: 'in-tit' }), nome: el('h3', { class: 'in-nome' }), chi: el('p', { class: 'in-chi' }), st: el('span', { class: 'in-st' }), gr: el('span', { class: 'in-gr' }), testo: el('p', { class: 'in-in' }), ascolta: el('span', { class: 'in-asc' }), aiuto: el('p', { class: 'in-aiuto' }), chips: el('div', { class: 'in-chips' }),
      capN: el('p', { class: 'in-capn' }), capT: el('p', { class: 'in-capt', 'aria-live': 'polite' }), dati: el('dl', { class: 'in-dati' }), fine: el('div', { class: 'in-fine', hidden: true }), tacche: el('div', { class: 'in-tacche', 'aria-hidden': 'true' }), ora: el('span', { class: 'in-ora' }) };
    this.cielo = el('div', { class: 'in-cielo' }); this.qui = el('div', { class: 'in-qui' }); this.segni = el('div', { class: 'in-segni via', 'aria-hidden': 'true' }); this.conto = el('div', { class: 'in-conto', 'aria-hidden': 'true' }, this.contoN = el('b'), this.contoT = el('span'));
    this.mini = el('button', { class: 'in-mini', onclick: (e) => { e.stopPropagation(); this.sveglia(); this.grande = !this.grande; this.root.classList.toggle('grande', this.grande); this._misura(); } }, this.minicv = el('canvas', { width: 132, height: 132, 'aria-hidden': 'true' }));
    this.barra = el('input', { type: 'range', class: 'sl-range in-barra', min: 0, max: 1, step: 0.01, value: 0 });
    this.barra.addEventListener('input', () => { this.sveglia(); if (this._pr === undefined) this._pr = this.va; this.va = false; this.vai(+this.barra.value); }); for (const e of ['change', 'pointerup', 'pointercancel']) this.barra.addEventListener(e, () => { if (this._pr !== undefined) { this.va = this._pr && this.x < this.m.durata - 0.05; this._pr = undefined; this._tasti(); } });
    this.gal = el('div', { class: 'in-gal' }, el('div', { class: 'in-riga' }, this.b.prima, el('div', { class: 'in-chie' }, this.d.nome, this.d.chi), this.b.dopo), el('div', { class: 'in-sts' }, this.d.st, this.d.gr, this.d.ascolta), this.d.testo, el('div', { class: 'in-az' }, this.b.film, this.b.scheda), this.d.chips);
    this.fil = el('div', { class: 'in-fil' }, el('div', { class: 'in-cap' }, this.d.capN, this.d.capT), this.d.dati, this.d.fine, el('div', { class: 'in-com' }, el('div', { class: 'in-lin' }, this.barra, this.d.tacche), el('div', { class: 'in-tas' }, this.d.ora, el('div', { class: 'in-tre' }, this.b.capP, this.b.va, this.b.capD), el('button', { class: 'lnk in-app', onclick: () => this.scheda() }))));
    this.root = el('div', { id: 'inizio', hidden: true, role: 'dialog' }, this.cielo, this.conto, this.segni, el('header', { class: 'in-top' }, this.b.indietro, this.d.tit, this.audio, this.b.esci), this.mini, this.qui, this.d.aiuto, this.gal, this.fil, el('div', { class: 'in-att', 'aria-hidden': 'true' }, el('i')));
    document.getElementById('app').append(this.root); this._dita(); this._chips();
    window.addEventListener('resize', () => { if (this.attivo) this._misura(); });
    document.addEventListener('keydown', (e) => {
      if (!this.attivo || this.app.panels.top?.id !== (this.inFilm ? 'inizio-film' : 'inizio')) return; const k = e.key;
      if (k === 'Escape') { if (!(this.app.mixer && this.app.mixer.aperto)) this.app.panels.closeTop(); } else if (k === ' ' && this.inFilm) { e.preventDefault(); this.pausa(); } else if ((k === 'ArrowLeft' || k === 'ArrowRight') && e.target !== this.barra) { const v = k === 'ArrowLeft' ? -1 : 1; if (this.inFilm) this.capitolo(v); else this.scorri(v); } else return; this.sveglia();
    });
  }
  // un dito gira, due allargano; un tocco nel film mostra o nasconde i comandi
  _dita() {
    const c = this.cielo, P = new Map(); let mossa = 0, apertura = 0, tocco = 0;
    c.addEventListener('pointerdown', (e) => { try { c.setPointerCapture(e.pointerId); } catch (x) { /* niente */ } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { mossa = 0; tocco = performance.now(); this.vista.vy = this.vista.vp = 0; } else apertura = 0; this.giu = true; });
    c.addEventListener('pointermove', (e) => {
      const p = P.get(e.pointerId), v = this.vista; if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; mossa += Math.abs(dx) + Math.abs(dy); if (mossa < 5) return; const scu = !this.inFilm || this.grande;
      if (P.size > 1) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (apertura) { const q = d / apertura; if (scu) v.gz = clamp(v.gz * q, 0.7, 3); else v.fz = clamp(v.fz / q, 0.45, 1.25); } apertura = d; return; }
      const k = 0.0055 * (scu ? 1 : v.fz), sx = this.app.nav.invertX ? -1 : 1, ay = (scu ? sx : -sx) * dx * k, ap = dy * k; this._ruota(ay, ap); v.vy = lerp(v.vy, ay * 60, 0.4); v.vp = lerp(v.vp, ap * 60, 0.4);
      if (!this.cfg.girata) { this.cfg.girata = true; this._salva(); this.d.aiuto.classList.add('via'); }
    });
    const su = (e) => { if (!P.delete(e.pointerId)) return; apertura = 0; this.giu = P.size > 0; if (!P.size && mossa < 6 && performance.now() - tocco < 450 && this.inFilm && e.type === 'pointerup') { if (this.quieta > 4) this.sveglia(); else if (this.va) this.quieta = 9; } };
    c.addEventListener('pointerup', su); c.addEventListener('pointercancel', su);
    c.addEventListener('wheel', (e) => { e.preventDefault(); const q = Math.exp(-e.deltaY * 0.001), v = this.vista; if (!this.inFilm || this.grande) v.gz = clamp(v.gz * q, 0.7, 3); else v.fz = clamp(v.fz / q, 0.45, 1.25); }, { passive: false });
  }
  _ruota(ay, ap) { const v = this.vista; if (!this.inFilm || this.grande) { v.gy += ay; v.gp = clamp(v.gp + ap, -1.35, 1.35); } else { v.fy += ay; v.fp = clamp(v.fp + ap, -1.3, 1.3); } }
  sveglia() { this.quieta = 0; }

  // ------------------------------------------------------------------------------------- la galleria
  _chips() {
    const { TEORIE, GRUPPI } = this.da, c = this.d.chips; c.textContent = ''; this.chip = {}; const disegni = [];
    for (const g of GRUPPI) { c.append(el('span', { class: 'in-cg' }, tr(g))); for (const t of TEORIE.filter((q) => q.g === g.id)) { const cv = el('canvas', { width: 132, height: 132 }); this.chip[t.id] = el('button', { class: 'in-ch', onclick: () => this.scegli(t.id), 'aria-label': tr(t.nome) }, cv, el('span', {}, tr(t.corto))); c.append(this.chip[t.id]); if (!this.icone?.[t.id]) disegni.push([t.id, cv]); else cv.getContext('2d').drawImage(this.icone[t.id], 0, 0); } }
    const un = () => { const q = disegni.shift(); if (!q) return; this._icona(...q); setTimeout(un, 16); }; setTimeout(un, 60);
  }
  // la stessa scultura, in piccolo e di profilo; con `ora` si accende solo ciò che è già successo (è la mappa nell'angolo del film)
  _icona(id, cv, ora = 2) {
    const N = 2600, d = (this.piccole ||= {})[id] ||= this.fo.scolpisci(id, N), W = 132, x = cv.getContext('2d'), I = x.createImageData(W, W), A = new Float32Array(W * W * 3), k = Math.min(61, 61 / d.raggio), cp = Math.cos(0.24), sp = Math.sin(0.24);
    for (let i = 0; i < N; i++) {
      const X = Math.round(W / 2 + d.p[4 * i] * k), Y = Math.round(W / 2 - (d.p[4 * i + 1] * cp - d.p[4 * i + 2] * sp) * 60), dt = ora - d.p[4 * i + 3], f = (0.35 + d.c[4 * i + 3] / 170) * (dt < 0 ? 0.22 : ora < 1 && dt < 0.022 ? 3 : 1);
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const a = X + u, b = Y + v; if (a < 0 || b < 0 || a >= W || b >= W) continue; const q = f * (u && v ? 0.18 : u || v ? 0.42 : 0.9), j = 3 * (b * W + a); for (let m = 0; m < 3; m++) A[j + m] += d.c[4 * i + m] * q; }
    }
    for (let i = 0; i < W * W; i++) { let M = 0; for (let m = 0; m < 3; m++) M = Math.max(M, I.data[4 * i + m] = 255 * (1 - Math.exp(-A[3 * i + m] / 190))); I.data[4 * i + 3] = Math.min(255, M * 1.5); } x.putImageData(I, 0, 0); if (ora > 1.5) (this.icone ||= {})[id] = cv;
  }
  scorri(v) { const L = this.da.TEORIE, i = L.indexOf(this.t); this.scegli(L[(i + v + L.length) % L.length].id); }
  scegli(id) { if (id === this.t.id && !this.inFilm) return; this._taci(); this.t = this.da.teoria(id); this.cfg.id = id; this._salva(); this.vista.gz = 1; this._scolpisci(id); this._testi(); this.app.sound.cue('select'); }
  async _forma(id) { if (this.forme[id]) return this.forme[id]; const g = this.fo.scalpello(id, GRANI); let r; while (!(r = g.next()).done) await attesa(); return this.forme[id] = r.value; }
  async _scolpisci(id, subito) { const f = await this._forma(id); if (this.t.id !== id || !this.s) return; this.forma = f; this.s.cambia(this.s.scu, f, subito); this.vita = subito ? 0 : -1.2; this._segni(); this._misura(); const L = this.da.TEORIE, i = L.indexOf(this.t); setTimeout(() => { if (this.attivo && !this.inFilm) this._forma(L[(i + 1) % L.length].id); }, 1900); }
  _segni() { this.segni.classList.add('via'); this.segni.textContent = ''; this.S = this.forma.segni.map((q, i) => { const e = el('span', { class: 'in-s' + (i % 2 ? ' sx' : '') }, el('b', {}, tr(q))); this.segni.append(e); return { q, e, sx: i % 2 }; }); }
  _testi() {
    const { STATI, GRUPPI, montaggio, METODO } = this.da, t = this.t, d = this.d, b = this.b, st = STATI[t.st]; this.root.setAttribute('aria-label', T('Come è nato l’universo?', 'How was the universe born?')); if (this._lin && this._lin !== getLang()) { this._chips(); if (this.forma) this._segni(); } this._lin = getLang(); this.m = montaggio(t.film);
    d.nome.textContent = tr(t.nome); d.chi.textContent = tr(t.chi).replace(/ /g, '\u00a0').replace(/([,·])\u00a0/g, '$1 ').replace(/\u00a0(e|and)\u00a0/g, ' $1\u00a0'); d.st.textContent = tr(st); d.st.style.setProperty('--hue', st.h); d.gr.textContent = tr(GRUPPI.find((g) => g.id === t.g)); d.testo.textContent = tr(t.in); this._altoparlante(); d.aiuto.textContent = T('In altezza il tempo, in larghezza lo spazio. Girala con il dito.', 'Height is time, width is space. Turn it with a finger.'); d.aiuto.classList.toggle('via', this.cfg.girata);
    b.film.innerHTML = `${ICONS.play}<span>${T('Guarda il film', 'Watch the film')} · ${minuti(this.m.durata)}</span>`; b.scheda.textContent = T('Approfondisci', 'Learn more'); this.fil.querySelector('.in-app').textContent = T('Approfondisci', 'Learn more');
    for (const [k, l] of Object.entries({ indietro: T('Torna alle teorie', 'Back to the theories'), esci: T('Chiudi', 'Close'), prima: T('Teoria precedente', 'Previous theory'), dopo: T('Teoria successiva', 'Next theory'), capP: T('Capitolo precedente', 'Previous chapter'), capD: T('Capitolo successivo', 'Next chapter') })) b[k].setAttribute('aria-label', l); this.mini.setAttribute('aria-label', T('La forma del tempo', 'The shape of time')); this.barra.setAttribute('aria-label', T('Scorri il film', 'Scrub the film'));
    for (const k in this.chip) { const on = k === t.id; this.chip[k].classList.toggle('on', on); this.chip[k].setAttribute('aria-current', on); } const c = this.chip[t.id], f = d.chips; f.scrollTo({ left: c.offsetLeft - (f.clientWidth - c.offsetWidth) / 2, behavior: this._mai ? 'smooth' : 'auto' }); this._mai = true;
    d.tit.textContent = this.inFilm ? tr(t.nome) : T('Come è nato l’universo?', 'How was the universe born?'); this.barra.max = this.m.durata; this._striscia(); this._cap = -1; if (this.inFilm) this._didascalia(this.m.stato(this.x)); this._tasti(); this._misura();
  }
  // dove può stare la scultura: lo spazio libero nella galleria, l'angolo nel film
  _misura() { if (this._mis) return; this._mis = requestAnimationFrame(() => { this._mis = 0; if (this.inFilm) this._posto(); const m = (e) => { const r = e.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height }; }; this.rQui = m(this.qui); this.rMini = m(this.mini); if (!this.r) this.r = { ...(this.inFilm ? this.rMini : this.rQui) }; }); }

  // ------------------------------------------------------------------------------------- il film
  _modo(film) { this.inFilm = film; this.root.classList.toggle('film', film); this.root.classList.remove('grande'); this.grande = false; this.sveglia(); this.d.tit.textContent = film ? tr(this.t.nome) : T('Come è nato l’universo?', 'How was the universe born?'); this._misura(); }
  // da dove: un secondo del film, oppure [n], l'inizio del capitolo n
  gioca(x = 0) {
    if (Array.isArray(x)) x = this.m.cap[x[0]].t0 + 0.01;
    const app = this.app; if (!this.attivo) return; app.rigel.stop(); const v = this.vista; v.fy = 0; v.fp = 0.06; v.fz = 1; v.gz = 1; v.vy = v.vp = 0; if (!this.inFilm) { this._modo(true); app.panels.push('inizio-film', () => this.galleria()); if (this.cfg.musica && !app.sound.on) { app.sound.enable(true); app.emit('audio'); } }
    if (this.t.fermo && !this.s.cad) { this._cadi().then(() => { if (this.attivo && this.inFilm && this.t.fermo) this.gioca(x); }); return; } if (this.t.fermo) v.fp = 0;
    this.va = true; this.vai(x); this._prepara(this.m.stato(this.x).i); this._tasti(); const cose = [...new Set(this.t.film.flatMap((c) => c.og || []))]; const una = () => { const k = cose.shift(); if (k) { this._cosa(k); setTimeout(una, 120); } }; setTimeout(una, 500);
    if (this.povera) app.panels.toast(T('Senza rete: la rete delle galassie qui è solo disegnata.', 'Offline: the web of galaxies here is only drawn.'), 4000);
  }
  // il film della caduta ha bisogno di uno shader suo: si prepara la prima volta, mentre si vede già la schermata del film
  async _cadi() {
    if (this.s.cad) return; if (this._pc) return this._pc; this.root.classList.add('carica'); const R = this.app.R;
    return this._pc = (async () => { for (const g = this.s.prepara(this.app.galaxy.skyTex); !g.next().done;) await attesa(); const c = this.s.cad; try { const b = R.gl.getRenderTarget(); R.gl.setRenderTarget(R.composer.readBuffer); c.mesh.visible = c.sabbia.visible = true; const p = R.gl.compileAsync(this.s.B, R.camera); R.gl.setRenderTarget(b); await Promise.race([p, new Promise((y) => setTimeout(y, 6000))]); } catch (e) { /* si compila al primo uso */ } c.mesh.visible = c.sabbia.visible = false; this.root.classList.remove('carica'); this._pc = null; })();
  }
  galleria() { if (!this.inFilm) return; this.app.panels.pop('inizio-film'); this.va = false; this.cfg.musica = this.app.sound.on; this._salva(); this._zitto(); this._taci(); this._modo(false); this._testi(); }
  _cosa(k) { return this.cose[k] ||= this.sc.OGGETTI[k](30000); }
  vai(x) { this._muto(); this.x = clamp(x, 0, this.m.durata); this._didascalia(this.m.stato(this.x)); this._linea(); }
  pausa() { if (this.x >= this.m.durata - 0.05) { this.va = true; this.vai(0); } else this.va = !this.va; this._tasti(); }
  capitolo(v) { const C = this.m.cap, i = this.m.stato(this.x).i, k = v < 0 && this.x - C[i].t0 > 2.5 ? i : clamp(i + v, 0, C.length - 1); if (v > 0 && i === C.length - 1) { this.vai(this.m.durata); this.va = false; } else this.vai(C[k].t0); this._tasti(); }
  _tasti() { const fine = this.inFilm && this.x >= this.m.durata - 0.05, b = this.b.va; b.innerHTML = this.va ? ICONS.pause : fine ? ICONS.replay || ICONS.play : ICONS.play; b.setAttribute('aria-label', this.va ? T('Pausa', 'Pause') : fine ? T('Rivedi', 'Watch again') : T('Riprendi', 'Play'));
    this.root.classList.toggle('finito', fine); if (fine === !this.d.fine.hidden) return; this.d.fine.hidden = !fine; this.d.dati.hidden = fine; if (fine) { const L = this.da.TEORIE, n = L[(L.indexOf(this.t) + 1) % L.length]; this.d.fine.textContent = ''; this.d.fine.append(pill(S('Che cosa la sostiene?', 'What supports it?'), 'book', () => this.scheda()), this._tondo('download', T('Salva il film', 'Save the film'), () => this.salva()), this._tondo('share', T('Condividi', 'Share'), () => this.manda()), pill(S(`Poi: ${tr(n.nome)}`, `Next: ${tr(n.nome)}`), 'right', () => { this.scegli(n.id); this.d.fine.hidden = true; this.d.dati.hidden = false; this.gioca(); }, 'primary')); } }
  _tondo(icona, nome, on) { return el('button', { class: 'pill in-ico', 'aria-label': nome, title: nome, html: ICONS[icona], onclick: on }); }
  async salva() { if (this.va) this.pausa(); try { (await import('./iniziovideo.js')).salvaVideo(this); } catch (e) { this.app.panels.toast(T('Non riesco ad aprirlo adesso.', 'I cannot open it now.')); } }
  _didascalia(st) {
    const c = this.m.cap[st.i].c, d = this.d; if (this._cap !== st.i) { const prima = this._cap; this._cap = st.i; if (this.t.fermo) this._torna = 2.8; const metti = () => { d.capN.textContent = getLang() === 'it' ? c.it : c.en; d.capT.textContent = getLang() === 'it' ? c.tit : c.ten; this._posto(); this.fil.classList.remove('out'); this._misura(); this._dt = 9; }; clearTimeout(this._tc); if (prima < 0) metti(); else { if (!this.fil.classList.contains('out')) this._te = performance.now() + 280; this.fil.classList.add('out'); this._tc = setTimeout(metti, 260); if (this.va && !c.num) this._accordo(c.grado ?? st.i); } }
    if (this.fil.classList.contains('out') && performance.now() < this._te) return;                          // i numeri nuovi entrano con la didascalia nuova
    this._dt = (this._dt || 0) + 1; if (this._dt < 6) return; this._dt = 0;                                   // i numeri si riscrivono dieci volte al secondo: bastano
    const v = this._dati(c, st), k = JSON.stringify(v); if (k === this._kd) return; this._kd = k; d.dati.textContent = ''; for (const [a, b] of v) d.dati.append(el('div', {}, el('dt', {}, a), el('dd', {}, b)));
  }
  // i numeri più lunghi che ogni colonna farà vedere in un capitolo, e il posto che chiedono: si tiene da subito, così la didascalia non sale di colpo quando un valore va a capo
  tuttiDati(i) {
    const c = this.m.cap[i], C = []; for (let j = 0; j <= 240; j++) this._dati(c.c, this.m.stato(c.t0 + c.d * Math.min(0.9999, j / 240))).forEach(([a, b], k) => (C[k] = C[k] || [a, new Set()])[1].add(b));
    const m = this._metro ||= el('canvas').getContext('2d'); m.font = `650 20px ${getComputedStyle(document.documentElement).getPropertyValue('--f-ui') || 'sans-serif'}`;       // lunghi sullo schermo, non per numero di lettere: «960 million» è più largo di «9.4 billion»
    const L = C.map((q) => [...q[1]].map((x) => [m.measureText(x).width, x]).sort((x, y) => y[0] - x[0]).map((x) => x[1])); return C.length ? [0, 1, 2, 3, 4, 5].map((n) => C.map((q, k) => [q[0], L[k][Math.min(n, L[k].length - 1)]])) : [];
  }
  _posto() {
    const d = this.d.dati, w = d.clientWidth, k = [this.t.id, this._cap, getLang(), w, window.innerHeight].join(); if (!w || this._cap < 0 || k === this._kp) return; this._kp = k;
    const q = el('div', { style: `position:absolute;visibility:hidden;left:0;top:0;width:${w}px`, 'aria-hidden': 'true' }, ...this.tuttiDati(this._cap).map((v) => el('dl', { class: 'in-dati' }, ...v.map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))))); d.parentNode.append(q); const alto = Math.max(0, ...[...q.children].map((e) => e.offsetHeight)); q.remove(); d.style.minHeight = `${alto}px`;
  }
  // i numeri di quel momento: età, temperatura, grandezza, o quelli che servono alla teoria
  _dati(c, st) {
    const { scriviEta, scriviT, scriviL, storia, VISIBILE } = this.da, L = getLang(), v = [], ns = T('non si sa', 'unknown');
    if (c.eta) { const e = st.eta, h = storia(e), sa = e >= 1e-32; v.push([T('Età', 'Age'), scriviEta(e, L)]); if (c.conta) v.push([T('Raddoppi dello spazio', 'Doublings of space'), String(Math.round(lerp(...c.conta, st.u)))]); else v.push([T('Temperatura', 'Temperature'), sa ? scriviT(h.T, L) : ns]); v.push([T('Ciò che oggi vediamo era largo', 'What we see today was'), sa ? scriviL(h.a * VISIBILE, L) : ns]); }
    if (c.num) v.push(...c.num(st.s, L)); for (const [a, b, q, w] of c.l || []) v.push([T(a, b), T(q, w)]); return v;
  }
  // cadendo oltre l'orizzonte: quanti secondi mancano al centro sull'orologio di chi cade. Si contano davvero, dentro il cerchio nero
  secondi(st) { const t = this.t.fermo && st && st.s.cad > 0.5 && st.s.cadw < 0 ? -st.s.cadw * this.da.SGRA.unita : 99; return t > 28.24 ? null : { t: t.toFixed(1).replace('.', getLang() === 'it' ? ',' : '.'), a: smoothstep(28.24, 27.5, t) * smoothstep(0, 0.3, t) }; }
  _conta(st, alto) {
    const v = this.vista, q = this.secondi(st), a = q ? q.a * smoothstep(0.93, 0.985, Math.cos(v.fy) * Math.cos(v.fp)) : 0, e = this.conto; if (a < 0.004) { if (this._co) { this._co = 0; e.style.opacity = 0; } return; }
    if (Math.abs(a - (this._co || 0)) > 0.003) e.style.opacity = this._co = a; if (this._ct !== q.t) this.contoN.textContent = this._ct = q.t; const y = `${(50 * (1 - alto)).toFixed(2)}%`; if (this._cy !== y) { this._cy = y; e.style.top = y; } const k = T('secondi', 'seconds'); if (this._ck !== k) this.contoT.textContent = this._ck = k;
  }
  _linea() { this.barra.value = this.x; this.d.ora.textContent = `${minuti(this.x)} / ${minuti(this.m.durata)}`; const c = this.m.cap[this.m.stato(this.x).i].c; this.barra.setAttribute('aria-valuetext', (getLang() === 'it' ? c.it : c.en)); }
  // la striscia del film: ogni tratto ha il colore di ciò che si vede in quel momento
  _striscia() {
    const n = 48, D = this.m.durata, { tinte } = this.sc, q = [], f = (o, ...c) => c.map((x) => x * o), pal = { inf: [0.42, 0.3, 0.95], rete: [0.24, 0.32, 0.66], gal: [0.42, 0.34, 0.2], part: [0.75, 0.42, 0.75], ogg: [0.7, 0.55, 0.32], bolle: [0.3, 0.75, 0.85], brane: [0.45, 0.62, 1], vuo: [0.2, 0.8, 0.62], fondo: [0.04, 0.05, 0.14], cle: [0.75, 0.55, 0.3] };
    // la caduta nel buco nero va verso il nero, l'uscita verso la luce
    for (let i = 0; i <= n; i++) { const s = this.m.stato(D * i / n).s, c = [0.07, 0.08, 0.15], piu = (v, w) => { for (let k = 0; k < 3; k++) c[k] += v[k] * Math.max(0, w); }; for (const k in pal) piu(pal[k], Math.min(1, s[k])); const [t] = tinte(s.T), M = Math.max(...t); piu(f(0.95 / M, ...t), Math.min(1, s.neb * (s.part ? 4 : 1))); piu(s.cmbr > 0.5 ? [0.95, 0.5, 0.18] : [0.4, 0.62, 0.8], s.cmb); piu([1, 1, 1], s.lampo * 0.6); if (s.cad > 0.01) { const z = Math.min(1, Math.sqrt(this.da.RAGGIO(s.cadw) / 6)); piu(s.cadw < 0 ? [0.66 * z, 0.45 * z, 0.2 * z] : [1.05 * z, 0.9 * z, 0.62 * z], Math.min(1, s.cad)); } const m = Math.max(1, ...c); q.push(`rgb(${c.map((x) => Math.round(255 * x / m)).join(' ')}) ${(100 * i / n).toFixed(1)}%`); }
    this.barra.style.setProperty('--track', `linear-gradient(90deg, ${q.join(', ')})`); this.d.tacche.textContent = ''; for (const c of this.m.cap.slice(1)) this.d.tacche.append(el('i', { style: `left:${(100 * c.t0 / D).toFixed(2)}%` }));
  }

  // ------------------------------------------------------------------------------------- la scheda
  scheda() {
    const t = this.t, { STATI, METODO, letture } = this.da, st = STATI[t.st], era = this.va, rg = this.app.rigel; this.va = false; this._muto(); this._tasti(); const P = (x) => el('p', {}, tr(x)), V = (x) => el('li', {}, tr(x));
    this.app.panels.open({ id: 'inizio-scheda', title: t.nome, sub: t.chi, icon: 'inizio', hue: st.h, cls: 'in-p', onClose: () => { this._taci(); if (era && this.inFilm) { this.va = true; this._tasti(); } }, build: (b, p) => {
      const h = (it, en) => el('h3', {}, T(it, en)), H = { dice: h('Che cosa dice', 'What it says'), pro: h('Che cosa la sostiene', 'What supports it'), contro: h('Che cosa non torna', 'What does not add up'), parola: h('La parola', 'The word'), eco: h('Un’eco', 'An echo') };
      const N = { nome: [el('p', { class: 'in-stato' }, el('span', { class: 'in-st', style: `--hue:${st.h}` }, tr(st)), ' ', tr(t.stato))], dice: t.dice.map(P), pro: t.pro.map(V), contro: t.contro.map(V), parola: [el('p', { class: 'in-parola' }, el('b', {}, t.parola[0]), ' ', tr(t.parola[1]))], eco: [P(t.eco)] }, tutta = el('div', { class: 'in-asc' });
      b.append(...N.nome, tutta, H.dice, ...N.dice, H.pro, el('ul', { class: 'in-pc pro' }, ...N.pro), H.contro, el('ul', { class: 'in-pc con' }, ...N.contro), H.parola, ...N.parola, H.eco, ...N.eco);
      rg.cardsReady().then(() => { if (!b.isConnected) return; const L = letture(t, getLang()).filter((x) => N[x.sec]).map((x) => ({ sec: x.sec, t: x.t, n: N[x.sec][x.i] })); tutta.append(rg.tasto(L, 'in-scheda', true)); for (const k in H) H[k].append(rg.tasto(L.filter((x) => x.sec === k), 'in-' + k)); rg._syncButtons(); });       // «Ascolta» legge tutta la scheda, l'altoparlante accanto a un titolo solo quella parte
      b.append(el('h3', {}, T('Il film, capitolo per capitolo', 'The film, chapter by chapter')), el('ol', { class: 'in-cc' }, ...this.m.cap.map((c) => el('li', {}, el('button', { onclick: () => { p.close(); this.gioca(c.t0 + 0.01); } }, el('b', {}, getLang() === 'it' ? c.c.it : c.c.en), el('span', {}, minuti(c.t0)))))));
      b.append(el('div', { class: 'kp-row in-porta' }, pill(S('Salva il film', 'Save the film'), 'download', () => { p.close(); this.salva(); }), pill(S('Condividi', 'Share'), 'share', () => this.manda())));
      if (t.vicine) b.append(el('h3', {}, T('Idee vicine', 'Neighbouring ideas')), el('div', { class: 'kp-row' }, ...t.vicine.map((k) => pill(this.da.teoria(k).nome, 'inizio', () => { p.close(); this.scegli(k); }))));
      b.append(el('p', { class: 'kp-note' }, tr(t.id === 'bigbang' ? METODO.film : t.fermo ? METODO.caduta : METODO.idea)), el('p', { class: 'kp-note' }, tr(METODO.forma)), el('h3', {}, T('Per andare alla fonte', 'Go to the source')), el('ul', { class: 'src' }, ...t.fonti.map((f) => el('li', {}, el('a', { href: f.u, target: '_blank', rel: 'noopener' }, T(f.t, f.en))))));
    } });
  }

  // ------------------------------------------------------------------------------------- la voce: Rigel legge la didascalia di ogni capitolo
  // Per il film la registrazione è una traccia: comincia poco dopo il capitolo, si ferma in pausa, e dopo un salto riprende dalla parola giusta. Accesa da subito, tranne per chi ha già zittito Rigel all'apertura
  get voceAccesa() { return this.cfg.voce ?? this.app.rigel.cfg.introVoice !== false; }
  voce(v) { this.cfg.voce = v; this._salva(); this._muto(); this.app.emit('audio'); }
  _muto() { this._cv = -1; if (this.app.rigel.legge('in-film')) this.app.rigel.stop(); }
  _taci() { const rg = this.app.rigel; this._cv = -1; if (this._pre) rg.lascia(this._pre); this._pre = null; if (rg.speaking && rg._cur && /^in-/.test(rg._cur.id)) rg.stop(); }       // tutto ciò che si ascolta da qui: il film, l'idea, la scheda
  // la prossima frase (il capitolo i) si scarica mentre si ascolta questa; restano pronte solo loro due, così la pausa e la ripresa sono immediate
  _prepara(i) { const rg = this.app.rigel, due = [i - 1, i].flatMap((j) => (this.m.cap[j] ? blocchi(this.m.cap[j].c.tit) : [])); if (this._pre) rg.lascia(this._pre.filter((x) => !due.includes(x))); this._pre = due; if (this.voceAccesa) rg.prefetch(due); }
  // A ogni fotogramma: la fa partire quando tocca a lei e dice a che passo va il film. Un capitolo è già lungo quanto la sua frase; se però la registrazione tarda ad arrivare,
  // o nelle Impostazioni la voce è più lenta, il film rallenta un poco e l'aspetta: una frase non resta mai a metà. Se è il disegno a restare indietro (telefono affaticato), il film la raggiunge.
  _narra(st) {
    const rg = this.app.rigel, k = this.m.cap[st.i], x = this.x - k.t0 - k.aria; if (!this.va || !this.voceAccesa || !k.c.voce || getLang() !== 'it') { this._muto(); return 1; }
    if (this._cv !== st.i && x >= 0) {
      this._cv = st.i; const b = blocchi(k.c.tit); if (x < k.c.voce - 0.4 && rg.hasRecording(b)) { this._da = x > 0.3 ? x : 0; rg.say(b, { id: 'in-film', da: this._da }); } this._prepara(st.i + 1);
    }
    if (this._cv !== st.i || !rg.legge('in-film')) return 1; const p = rg.punto, v = rg.andatura, indietro = p === null ? 0 : p / Math.max(1, v) - x;
    return indietro > 0.15 ? Math.min(2, 1 + indietro) : clamp((k.t0 + k.d - 0.4 - this.x) * v / Math.max(0.05, k.c.voce - (p ?? this._da)), 0.5, 1);
  }
  // accanto all'idea della teoria: un altoparlante, se c'è la registrazione
  _altoparlante() { if (!this.attivo) return; const rg = this.app.rigel; this.d.ascolta.replaceChildren(rg.tasto([{ t: tr(this.t.in) }], 'in-idea')); rg._syncButtons(); }

  // ------------------------------------------------------------------------------------- il suono: un accordo a ogni capitolo, una salita senza fine nell'inflazione, gli armonici nella nebbia
  _accordo(i) { const s = this.app.sound; if (!s.on) return; const G = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3], f = TONICA * G[(i * 2) % 5]; [1, 1.5, 2].forEach((k, j) => s.nota(f * k, 0.075, (j - 1) * 0.5, j * 0.11)); }
  _voce(id, f, g) { const s = this.app.sound, k = 'n' + id; if (s.layers.has(k)) s._set(k, 0, f, g); else if (g > 0.0006) s._start(k, 0, f, g, { alto: 0.1 }); }
  _zitto() { const s = this.app.sound; for (const k of [...s.layers.keys()]) if (k[0] === 'n') s._stop(k); }
  _suona(st, dt) {
    const s = this.app.sound; if (!s.on) return; this._ts = (this._ts || 0) + dt; if (this._ts < 0.1) return; this._ts = 0; const c = this.m.cap[st.i], q = this.va ? c.c.suono : null, x = this.x - c.t0, lega = (j) => !!this.m.cap[j] && this.m.cap[j].c.suono === q, busta = q ? (lega(st.i - 1) ? 1 : smoothstep(0, 1.5, x)) * (lega(st.i + 1) ? 1 : smoothstep(0, 2, c.d - x)) : 0; if (this.t.fermo) this._canto(st.s);
    if (q === 'glissando') for (let k = 0; k < 7; k++) { const o = (k + x * 0.17) % 7; this._voce('g' + k, 41.2 * Math.pow(2, o), 0.05 * busta * Math.exp(-(((o - 3) / 1.45) ** 2))); }         // Shepard e Risset: ogni voce sale, e quando sparisce in alto rinasce in basso
    else if (q === 'armoniche') for (let n = 1; n < 7; n++) this._voce('a' + n, TONICA / 2 * n, 0.075 / n * busta * smoothstep((n - 1) * 0.12, (n - 1) * 0.12 + 0.2, x / c.d) * (0.75 + 0.25 * Math.sin(x * (0.9 + 0.23 * n))));
    else if (q === 'bordone') { const z = Math.min(1, this.da.RAGGIO(st.s.cadw)); this._voce('b0', TONICA / 2, 0.055 * busta * (1.2 - 0.5 * z)); this._voce('b1', TONICA * 0.75, 0.034 * busta * (0.85 + 0.15 * Math.sin(x * 0.7))); }
    else if ([...s.layers.keys()].some((k) => k[0] === 'n')) this._zitto();
  }
  // cadendo nel buco nero si passa per certe distanze, e a ognuna suona una nota (MELODIA); all'uscita le distanze sono le stesse al contrario, e così la melodia. Vale anche scorrendo la barra con il dito, avanti e indietro
  _canto(q) {
    const z = Math.sign(q.cadw) * this.da.RAGGIO(q.cadw), p = this._zp; this._zp = z; if (p === undefined || q.cad < 0.4 || z === p) return; let n = 0;
    for (const [r, k] of this.da.MELODIA) for (const l of [-r, r]) if ((p < l && z >= l || p >= l && z < l) && n < 2) this.app.sound.nota(TONICA * k, 0.13, clamp(l / 12, -0.6, 0.6), 0.09 * n++);
  }

  // ------------------------------------------------------------------------------------- un fotogramma (al posto del cielo)
  passo(dt) {
    const app = this.app, R = app.R, s = this.s, v = this.vista, w = R.cssW, h = R.cssH, a = w / h; if (!this.r || !this.rQui) this._misura();
    if (!this.giu) { this._ruota(v.vy * dt, v.vp * dt); const f = Math.exp(-dt * 2.6); v.vy *= f; v.vp *= f; } v.gy += dt * 0.1 * (this.giu ? 0 : 1); if (!this.giu && this.inFilm && !this.t.fermo) v.fy += dt * 0.012;
    if (this.giu) this._torna = 0; else if (this._torna > 0) { this._torna -= dt; const k = 1 - Math.exp(-dt * 1.9); v.fy -= (v.fy - TAU * Math.round(v.fy / TAU)) * k; v.fp -= v.fp * k; v.fz += (1 - v.fz) * k; }       // nel film della caduta si guarda dove si vuole, e a ogni capitolo lo sguardo torna piano sul racconto
    this.vita += dt; this.g += ((this.inFilm && this.grande ? 1 : 0) - this.g) * (1 - Math.exp(-dt * 5));
    let st = null, q;
    if (this.inFilm) {
      if (this.ripresa) this._linea(); else if (this.va && !document.hidden) { const prima = this.m.stato(this.x), k = this.m.cap[prima.i]; this.x += dt * this._narra(prima); if (this.app.rigel.legge('in-film')) this.x = Math.min(this.x, k.t0 + k.d - 0.01); if (this.x >= this.m.durata) { this.x = this.m.durata; this.va = false; this.sveglia(); this._tasti(); } this._linea(); } else if (this._cv >= 0) this._muto(); st = this.m.stato(this.x); this._didascalia(st); this._suona(st, dt); this._tm = (this._tm || 0) + dt; if (this._tm > 0.16) { this._tm = 0; const o = Math.round(st.tau * 400) / 400, k = this.t.id + o; if (k !== this._km) { this._km = k; this._icona(this.t.id, this.minicv, Math.min(o, 1.4)); } } q = st.s; q.buio = Math.max(q.buio, 0.86 * this.g);
      if (st.og && st.og !== this._og) { const c = this._cosa(st.og); s.cambia(s.ogg, c, (this._lo || 0) < 0.02); this._og = st.og; } this._lo = q.ogg;
      this.quieta += this.va && !this.giu && !(app.mixer && app.mixer.aperto) && !app.panels.isOpen('inizio-scheda') ? dt : 0; if (!this.va) this.quieta = 0;
    } else { q = this._fermo ||= { ...this.sc.VUOTO, gal: 0.3, fondo: 0.4, S: 1.05, vel: 0.006 }; this._og = null; }
    this.root.classList.toggle('quieta', this.quieta > 4);
    // la scultura
    const fov = (a > 1 ? 0.95 : 1.2) * (this.inFilm ? v.fz : 1), py = 1 / Math.tan(fov / 2), px = py / a, D = 4, sc = s.scultura;
    if (this.r && this.rQui && this.forma) {
      const t = this.inFilm && !this.grande ? this.rMini : this.rQui, k = 1 - Math.exp(-dt * 5.5); for (const c in t) this.r[c] += (t[c] - this.r[c]) * k; const r = this.r, cp = Math.abs(Math.cos(v.gp)), sp = Math.abs(Math.sin(v.gp)), alt = 0.95 * cp + this.forma.raggio * sp;
      const scala = Math.min(r.h / h * D / (py * alt * 1.08), r.w / w * D / (px * this.forma.raggio * 1.12)) * (this.inFilm && !this.grande ? 1 : v.gz); sc.posto = [2 * r.cx / w - 1, 1 - 2 * r.cy / h, scala, D]; sc.R = gira(v.gy, -v.gp); const onda = (this.vita % 9) / 6.5;
      sc.ora = st ? st.tau : this.vita < 0 ? 1.2 : onda; sc.futuro = st ? 0.16 : this.vita < 0 ? 1 : 0.6; sc.luce = 0.5 * (st ? this.g : 1); this._posaSegni(sc, px, py, w, h, st);
    }
    const alto = this._alto = this.ripresa && this.t.fermo ? (a > 1.25 ? 0.2 : a > 0.9 ? 0.3 : 0.22) : a > 1.25 && h < 520 ? 0.42 : a > 1 ? (this.t.fermo ? clamp(147 / h, 0.12, 0.3) : 0.12) : this.t.fermo ? 0.18 : 0.15; this._conta(st, alto);          // il cerchio nero sta un poco più su, lontano dalle parole; in una finestra bassa sale di più, perché le parole occupano sempre gli stessi punti; nel video salvato non dipende dallo schermo di chi lo salva
    s.passo(q, { R: gira(v.fy, v.fp), Ro: gira(v.fy * 1.2 + this.vita * 0.06, -0.52 - v.fp * 0.6), P: [px, py], h: h * R.pix, dt, q: this.ripresa ? 2 : R.quality === 'essenziale' ? 0 : R.quality === 'equilibrata' ? 1 : 2, max: R.maxPointHW, alto, calmo: this.lento, gl: R.gl, fy: v.fy, fp: v.fp, corto: Math.min(1, a) * Math.tan((a > 1 ? 0.95 : 1.2) / 2) });
    app.sound.frame(dt); R.render(0, q.cad && s.cad ? s.cad.spento : 0);
  }
  _posaSegni(sc, px, py, w, h, st) {
    const vis = !this.inFilm || this.g > 0.6, R = sc.R, [X, Y, k, D] = sc.posto; this.segni.classList.toggle('via', !vis || this.vita < 0); if (!vis || !this.S) return;
    for (const { q, e, sx } of this.S) { const p = q.p, x = R[0] * p[0] + R[1] * p[1] + R[2] * p[2], y = R[3] * p[0] + R[4] * p[1] + R[5] * p[2], z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2], f = k / (D - z), cx = (x * px * f + X + 1) * w / 2, cy = (1 - (y * py * f + Y)) * h / 2, r = q.r * px * f * w / 2 + 6, lw = e._w ||= e.offsetWidth || 90;
      let l = sx ? cx - r - lw : cx + r; l = clamp(l, 8, w - lw - 8); e.style.transform = `translate(${l.toFixed(1)}px, ${cy.toFixed(1)}px) translateY(-50%)`; e.classList.toggle('dopo', !!st && q.t > st.tau + 0.02); }
  }
}
