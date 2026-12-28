// La piega della Via Lattea: lontano dal centro il disco non è piatto, da una parte sale e dall'altra scende. Nell'app lo è sempre, nella misura vera; quando si va a vederla
// («La piega della Via Lattea», in catalogo) si ingrandisce tre volte, e c'è scritto. Qui ci sono la sua forma, quanto la si ingrandisce, il giro che le si può far fare, il racconto di Rigel,
// e ciò che compare nel cartiglio e sul cielo: anatomia.js lo tratta come i buchi neri e le stelle di neutroni.
// Forma: altezza = 60 pc · (R − 7,72 kpc)^1,33 · sen(θ + 17,5°), θ contato dal centro della Galassia (Chen e colleghi 2019, Nature Astronomy 3, 320: 1339 Cefeidi). La stessa formula sta in shaders.js.
// Giro: 10,86 km/s per kiloparsec, nel verso in cui gira la Galassia (Poggio e colleghi 2020, Nature Astronomy 4, 590). Huang e colleghi 2024 trovano il verso opposto: si discute ancora, e la nota lo dice.
import { el, clamp, smoothstep, vscale, DEG, PC } from './util.js';
import { tr, onLang, getLang } from './i18n.js';
import { galToEq } from './astro.js';
import { sunGalPos, OM_SOLE } from './galmodel.js';
import { blocchi } from './voci.js';

const S = (it, en) => ({ it, en }), GIRO = 2 * Math.PI, dolce = (x) => smoothstep(0, 1, x), avvolto = (a) => a - GIRO * Math.round(a / GIRO);
export const OM_PIEGA = 10.86 * 1.02271 / 1000;                               // radianti ogni milione di anni: un giro in 566 milioni
const ORLO = 14000, N = 120, VOLTE = 3, PASSO = 10;                            // il filo d'oro sta a 14 mila parsec dal centro; «Falla girare»: dieci milioni di anni al secondo
export const altezza = (R) => 60 * Math.pow(Math.max(0, Math.min(R / 1000, 17) - 7.72), 1.33);      // parsec, dove sale (o scende) di più

// Le inquadrature del racconto: [quale brano, da che secondo, gradi attorno al centro (180: dalla parte del Sole), quanto dall'alto, quanto più lontano]
const SCENE = [[0, 0, 174, 0.09, 1], [0, 6.2, 178, 0.12, 1], [1, 0, 184, 0.26, 1], [1, 4.6, 174, 0.66, 1.08], [2, 0, 140, 0.5, 1.2], [2, 3.2, 114, 0.42, 1.34], [2, 14.6, 174, 0.09, 1]];      // finisce dove comincia

export class Piega {
  constructor(app) {
    this.app = app; this.it = this.attivo = null; this.px = 100; this.mix = this.vic = 0; this.bagliore = 0; this.copre = false; this.maglie = [];        // i campi che main.js, ui.js e anatomia.js leggono da ogni modello
    this.volte = 1; this.u = 0; this.vera = false;                                // quante volte il vero; vera: l'ha chiesta «Com'è davvero»
    this.fase = 17.5 * DEG; this.t = 0; this.gira = false; this.corsa = 0; this.resto = this.r = 1; this.v = 0;       // corsa: di quanti milioni di anni la Galassia è avanti; resto: quanta parte di quel giro resta, mentre torna a oggi
    this.voce = null; this.parte = -1; this.detta = false; this.guida = null; this.su = this.giu = 0; this.eta = 0; this.brano = -1; this.punto = 0; this.segue = false;
  }
  aggiungi(p) {
    this.it = { id: 'piega', tipo: 'piega', place: p, strato: this, d: {} };
    Object.defineProperty(p, 'viewDist', { get: () => this.vista().dist, set() { /* dipende dallo schermo */ }, configurable: true });
  }
  pronto() { return true; }
  update() { return 0; }                                                       // non disegna niente di suo: la Galassia la disegna galaxy.js
  // quanto è girato in più un moto di `om` radianti ogni milione di anni. Tornando a oggi si disfa per la strada più corta
  inPiu(om) { return this.resto * avvolto(om * this.corsa); }
  // un punto dell'orlo, in parsec dal centro: f = 0 dove comincia a salire, un quarto di giro dopo è il più alto, tre quarti il più basso
  orlo(f, volte = this.volte, R = ORLO) { const th = f - this.fase; return [R * Math.cos(th), R * Math.sin(th), volte * altezza(R) * Math.sin(f)]; }
  sole() { const s = sunGalPos(this.t), a = this.inPiu(-OM_SOLE), c = Math.cos(a), d = Math.sin(a); return [c * s[0] - d * s[1], d * s[0] + c * s[1], s[2]]; }

  // da dove la si guarda arrivando: quasi di taglio e un po' dalla parte del Sole, con l'orlo che va da un bordo all'altro dello schermo
  vista() {
    const nav = this.app.nav, tx = Math.tan((nav.fovBase || 50 * DEG) / 2) * Math.min(nav.aspect || 1, 1.25), dist = Math.max(1.25e18, ORLO * PC * Math.sqrt(1 + 1 / (0.9 * tx) ** 2)), vicino = nav.target && (nav.target === this.it.place || nav.target.id === 'milkyway') && nav.dist > 3e17;
    return { ...this._angoli(SCENE[0], dist), dist, ...(vicino ? { duration: 3.4, arc: 0 } : {}) };
  }
  _angoli([, , f, pitch], dist) { return { yaw: this.app.nav.anglesFor(galToEq([Math.cos(f * DEG), Math.sin(f * DEG), 0]), this.it.place, dist).yaw, pitch }; }

  // prima di disegnare la Galassia: le si dice quanto è piegata e di quanto è girata
  passo(dt, tMyr) {
    const app = this.app, nav = app.nav, ui = app.ui, p = this.it && this.it.place, c = document.body.classList, via = c.contains('intro') || c.contains('calm-on') || !!(app.tours && app.tours.tour), qui = !!p && !!ui && ui.sel === p && nav.target === p && !via && nav.dist > 3e17 && nav.dist < 1.2e19;
    this.t = tMyr; this.attivo = qui ? this.it : null; if (!p) return;
    const arrivo = nav.flight ? nav.flight.t : 1, verso = (x, si, s) => clamp(x + (si ? dt : -dt) / s, 0, 1);
    this.vic = verso(this.vic, qui, 0.4); this.u = verso(this.u, qui && !this.vera && arrivo > 0.8 && !c.contains('studio-on'), qui && !c.contains('studio-on') ? 2.4 : 1.4); this.volte = 1 + (VOLTE - 1) * dolce(this.u);       // nelle foto e nei video è com'è: lì nessuno direbbe che è ingrandita
    if (!qui) this.gira = false;
    // il giro: parte piano, e per tornare a oggi si disfa in due secondi e mezzo
    if (this.corsa && (!this.gira || this.r < 1)) { this.r = Math.max(0, this.r - dt / 2.5); this.v = 0; if (!this.r) { this.corsa = 0; this.r = 1; } } else if (this.gira) { this.v = Math.min(1, this.v + dt / 1.2); this.corsa += PASSO * dt * dolce(this.v); }
    this.resto = dolce(this.r); this.fase = 17.5 * DEG + (OM_PIEGA * tMyr) % GIRO + this.inPiu(OM_PIEGA);
    const a = this.orlo(GIRO / 4), s = this.sole(), q = galToEq([a[0] - s[0], a[1] - s[1], a[2] - s[2]]); p.labelPos = vscale(q, PC);                  // sulla mappa il suo nome sta dove il disco è più alto
    this._racconto(dt, qui && arrivo >= 1);
  }

  // ------------------------------------------------------------------------------------- il racconto di Rigel
  // sono tre brani già registrati della scheda del Braccio Esterno: la piega, il suo giro, la causa
  async _brani() { const C = (await import('./cards/galaxy.js')).default['arm-outer'], L = getLang(); return [C.origin[L].split('\n\n')[1], ...C.principle[L].split('\n\n')]; }
  // voce: null da cercare, undefined mentre si cerca, false se questa lingua non ha registrazioni
  async _cerca() {
    const rg = this.app.rigel, L = this.lingua = getLang(); let T = false; this.voce = undefined;
    try { if (rg && rg.supported) { await rg.cardsReady(); T = (await this._brani()).map((x) => blocchi(x)); if (!rg.hasRecording(T.flat(), L)) T = false; } } catch (e) { T = false; /* niente voce: restano i nomi e la scheda */ }
    if (this.lingua === L) this.voce = T;
  }
  get parla() { const rg = this.app.rigel; return !!rg && rg.legge('piega'); }
  // la prima volta, se la voce è accesa, comincia da solo (appena arrivati: dopo, chi sta guardando in giro non va interrotto)
  get daSolo() { const rg = this.app.rigel; return !this.detta && rg.auto && this.eta < 6 && !this.app.nav.inMano && this.app.ui.sheetState === 'closed' && !(navigator.userActivation && !navigator.userActivation.hasBeenActive); }
  racconta() {
    const rg = this.app.rigel, T = this.voce; if (!T || !rg) return; const di = T.flatMap((b, i) => b.map(() => i)), G = this.guida = { fa: 'racconto', da: performance.now(), v: [0, 0, 0], base: this.vista().dist };
    this.detta = this.segue = true; this.vera = this.gira = false; this.parte = 0;
    // finito il racconto la vista arriva da sola all'ultima inquadratura; se invece lo si ferma, rallenta e resta lì
    rg.say(T.flat(), { id: 'piega', onPart: (i) => { this.parte = di[i]; } }).then((tutto) => { if (G !== this.guida && this.parla) return; this.parte = -1; if (!this.app.nav.inMano) G.da = performance.now(); if (!tutto) { G.fa = 'frena'; this.gira = false; } });
  }
  zitto() { if (this.parla) this.app.rigel.stop(); }
  // «Falla girare» e «Torna a oggi». Di taglio il giro si vede poco: la vista si alza, e poi torna com'era (se intanto nessuno l'ha toccata)
  falla(gira) {
    const nav = this.app.nav, G = this.guida; this.gira = gira; this.segue = false; this.detta = true; if (this.parla) return;
    if (gira && Math.abs(nav.pitch) < 0.4) this.guida = { fa: 'alza', da: performance.now(), v: [0, 0, 0], prima: nav.pitch, su: 0.62 }; else if (!gira && G && G.fa === 'alza') G.su = G.prima;
  }
  _racconto(dt, qui) {
    const app = this.app, nav = app.nav, rg = app.rigel, verso = (x, si, s) => clamp(x + (si ? dt : -dt) / s, 0, 1); this.eta = qui ? this.eta + dt : 0;
    if (!this.attivo) { this.zitto(); this.guida = null; this.su = this.giu = 0; return; }
    if (this.voce === null || this.lingua !== getLang()) this._cerca();
    if (this.eta > 0.7 && this.voce && this.daSolo && !rg.speaking) this.racconta();
    const i = this.parte; if (i !== this.brano) { this.brano = i; this.punto = 0; } const t = this.punto = i < 0 ? 0 : Math.min(rg.punto ?? this.punto, this.punto + 0.5);        // a che secondo del brano si è (al cambio di brano, per un attimo, potrebbe arrivare quello di prima)
    this.su = verso(this.su, i === 0 && t > 3.8 && (t < 6.3 || t > 8.6), 0.5); this.giu = verso(this.giu, i === 0 && t > 6.3, 0.5);      // il lato di cui sta parlando si accende
    if (this.segue && i === 1 && t > 4.6) this.gira = true; if (this.segue && i === 2) this.gira = false;
    // la vista: una molla senza rimbalzi, parte e arriva piano. Il dito comanda sempre: il racconto intanto va avanti, e riprende la vista quando la si lascia
    const G = this.guida; if (!G || !qui || nav.flight) return; if (i >= 0 && G.fa === 'racconto' ? nav.inMano : nav.toccoT > G.da) { if (i >= 0) G.v = [0, 0, 0]; else this.guida = null; return; }
    let k = SCENE[SCENE.length - 1]; if (i >= 0) { k = SCENE[0]; for (const s of SCENE) if (s[0] < i || (s[0] === i && s[1] <= t)) k = s; }
    const d = (G.base || 1) * k[4], a = this._angoli(k, d), x = G.fa === 'racconto' ? [avvolto(nav.yaw - a.yaw), nav.pitch - a.pitch, Math.log(nav.dist / d)] : [0, G.fa === 'alza' ? nav.pitch - G.su : 0, 0], om = G.fa === 'frena' ? 2.4 : 0.85, e = Math.exp(-om * dt);
    const y = x.map((x, j) => { const c = (G.v[j] + om * x) * dt, n = (x + c) * e; G.v[j] = (G.v[j] - om * c) * e; return n - x; }); nav.yaw += y[0]; nav.pitch += y[1]; nav.dist *= Math.exp(y[2]);
    if (i < 0 && G.fa !== 'alza' && Math.hypot(...G.v) < 1e-4 && Math.hypot(...x) < 1e-3) this.guida = null;
  }
  get lenta() { return !this.guida || Math.hypot(...this.guida.v) < 0.03; }

  // ------------------------------------------------------------------------------------- il disegno sul cielo
  // in oro l'orlo com'è, tratteggiato dove starebbe se il disco fosse piatto, e fra i due un velo; nei due punti estremi un'asticella dice quanto
  disegna(cx, { W, H, acc }, view, al) {
    const g = this.app.galaxy, M = g.viewGal.elements, q = g.starU.uCam.value, kx = view.proj[0] * W / 2, ky = view.proj[1] * H / 2, vede = (p) => { const x = p[0] - q.x, y = p[1] - q.y, z = p[2] - q.z, d = -(M[2] * x + M[5] * y + M[8] * z); return d < 300 ? null : [W / 2 + (M[0] * x + M[3] * y + M[6] * z) * kx / d, H / 2 - (M[1] * x + M[4] * y + M[7] * z) * ky / d, d]; };
    const A = [], B = []; for (let i = 0; i <= N; i++) { const o = this.orlo(i / N * GIRO); A.push(vede(o)); B.push(vede([o[0], o[1], 0])); }
    const cen = Math.hypot(q.x, q.y, q.z), davanti = (i) => (A[i] && A[i + 1] ? Math.round(5 * dolce((cen - (A[i][2] + A[i + 1][2]) / 2) / 26000 + 0.5)) : -1);       // la metà vicina è più viva di quella che sta dietro al disco
    cx.save(); cx.lineJoin = 'round'; cx.lineCap = 'butt';
    for (const [da, luce] of [[0, this.su], [N / 2, this.giu]]) { const P = []; for (let i = da; i <= da + N / 2; i++) P.push(A[i]); for (let i = da + N / 2; i >= da; i--) P.push(B[i]); if (P.some((x) => !x)) continue; cx.globalAlpha = al * (0.13 + 0.2 * dolce(luce)); cx.fillStyle = acc; cx.beginPath(); P.forEach((x, i) => cx[i ? 'lineTo' : 'moveTo'](x[0], x[1])); cx.fill(); }
    cx.strokeStyle = '#f2efe6'; cx.lineWidth = 1.1; for (let l = 0; l <= 5; l++) { cx.globalAlpha = al * (0.2 + 0.075 * l); cx.beginPath(); for (let i = 0; i < N; i += 2) if (davanti(i) === l && B[i] && B[i + 1]) { cx.moveTo(B[i][0], B[i][1]); cx.lineTo(B[i + 1][0], B[i + 1][1]); } cx.stroke(); }
    for (const [col, w, k] of [['rgba(3,5,12,.7)', 4.4, 0.8], [acc, 1.9, 1]]) { cx.strokeStyle = col; cx.lineWidth = w; for (let i = 0; i < N;) { const l = davanti(i); let j = i + 1; while (j < N && davanti(j) === l) j++; if (l >= 0) { cx.globalAlpha = al * k * (0.4 + 0.12 * l); cx.beginPath(); cx.moveTo(A[i][0], A[i][1]); for (let n = i + 1; n <= j; n++) cx.lineTo(A[n][0], A[n][1]); cx.stroke(); } i = j; } }
    for (const i of [N / 4, 3 * N / 4]) if (A[i] && B[i] && Math.hypot(A[i][0] - B[i][0], A[i][1] - B[i][1]) > 7) for (const [col, w] of [['rgba(3,5,12,.7)', 3.4], ['#fff', 1.3]]) { cx.globalAlpha = al * 0.9; cx.strokeStyle = col; cx.lineWidth = w; cx.beginPath(); cx.moveTo(A[i][0], A[i][1]); cx.lineTo(B[i][0], B[i][1]); for (const [x, y] of [A[i], B[i]]) { cx.moveTo(x - 4, y); cx.lineTo(x + 4, y); } cx.stroke(); }
    cx.restore();
  }
}

// ------------------------------------------------------------------------------------------------ nel cartiglio
const NOTE = {
  tre: S('In oro l’orlo della Galassia, tratteggiato dove starebbe se fosse piatta. Qui la piega è ingrandita tre volte.', 'In gold, the rim of the Galaxy; dashed, where it would be if it were flat. Here the warp is enlarged three times.'),
  vera: S('Così com’è davvero: l’orlo si sposta di duemila anni luce, su un disco che ne misura centomila.', 'As it really is: the rim shifts by two thousand light-years, on a disc a hundred thousand across.'),
  0: S('Da un lato il disco sale, dall’altro scende. Qui la piega è ingrandita tre volte.', 'On one side the disc rises, on the other it dips. Here the warp is enlarged three times.'),
  1: S('In inglese si chiama warp, e non sta ferma: gira anche lei, piano piano, attorno al centro.', 'It is called a warp, and it does not stay still: it too goes round the centre, very slowly.'),
  2: S('Forse è stata una galassia vicina: passando ha tirato l’orlo, dove le stelle sono poche e più libere di muoversi.', 'Perhaps it was a nearby galaxy: passing by, it pulled the rim, where stars are few and freer to move.'),
  gira: (n) => S(`Fra ${n} milioni di anni. Un giro della piega ne dura circa seicento, ma su quanto corra si discute ancora.`, `In ${n} million years. The warp takes about six hundred for one turn, but how fast it goes is still debated.`),
};
const PARTI = {                                                                 // in ordine di importanza: se lo spazio non basta rinunciano le ultime
  su: [S('Da questa parte sale', 'This side rises'), S('più di 2000 anni luce', 'over 2,000 light-years')],
  giu: [S('Da questa parte scende', 'This side dips'), S('quasi altrettanto', 'almost as much')],
  sole: [S('Il Sole', 'The Sun'), S('qui il disco è ancora piatto', 'here the disc is still flat')],
  esterno: [S('Braccio Esterno', 'Outer Arm'), S('segue la piega', 'follows the warp')],
  sgrdwarf: [S('Nana del Sagittario', 'Sagittarius Dwarf'), S('forse è stata lei', 'perhaps it was this one')],
  lmc: [S('Grande Nube di Magellano', 'Large Magellanic Cloud'), S('o forse lei', 'or perhaps this one')],
};
export const PIEGA = {
  crea(an) {
    this.an = an; const m = this.m = an.app.piega, b = (id, fn) => el('button', { class: 'pill', id, 'aria-pressed': 'false', hidden: true, onclick: fn }); this.k = '';
    this.t = { voce: [S('Ascolta', 'Listen'), S('Ferma', 'Stop')], gira: [S('Falla girare', 'Make it turn'), S('Torna a oggi', 'Back to today')], vera: [S('Com’è davvero', 'As it really is')] };
    this.b = [b('pg-voce', () => { if (m.parla) m.zitto(); else m.racconta(); }), b('pg-gira', () => m.falla(!m.gira)), b('pg-vera', () => { m.vera = !m.vera; m.detta = true; })];
    onLang(() => { this.k = ''; }); return this.b;
  },
  entra(an) { an.on = true; an.b.nomi.hidden = true; this.k = ''; },              // i nomi e il filo d'oro ci sono da subito: senza, la piega non si nota
  esci() { this.an.b.nomi.hidden = false; this.m.gira = this.m.vera = false; this.m.zitto(); },
  stato() {
    const m = this.m, [voce, gira, vera] = this.b, k = [getLang(), !!m.voce, m.parla, m.gira, m.vera].join(); if (k === this.k) return; this.k = k; const segna = (b, v) => { b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); };
    voce.hidden = !m.voce; voce.textContent = tr(this.t.voce[+m.parla]); gira.textContent = tr(this.t.gira[+m.gira]); vera.textContent = tr(this.t.vera[0]); segna(voce, m.parla); segna(gira, m.gira); segna(vera, m.vera);
  },
  riposa() { /* niente da rimettere a posto: ci pensa passo() */ },
  nota() { const m = this.m, n = Math.round(m.corsa / 10) * 10; return tr(m.gira && n ? NOTE.gira(n.toLocaleString(getLang())) : m.parte >= 0 ? NOTE[m.parte] : m.vera ? NOTE.vera : NOTE.tre); },
  chi: Object.keys(PARTI), testi(it, k) { return PARTI[k]; },
  parti(an, it, view) {
    const m = this.m, app = an.app, q = app.galaxy.starU.uCam.value, P = [], metti = (k, p) => P.push([k, galToEq([p[0] - q.x, p[1] - q.y, p[2] - q.z])]), i = m.parte, t = m.punto, zitto = i < 0;
    // mentre Rigel racconta c'è solo il nome di ciò di cui parla; mentre la Galassia gira, solo il Sole; se il racconto sta per cominciare, ancora niente
    const presto = zitto && m.eta < 2 && m.voce !== false && m.daSolo, tutti = zitto && !presto && !m.corsa && m.lenta;
    const E = i === 0 && t > 11.2; if (tutti || (i === 0 && t > 3.3 && !E)) metti('su', m.orlo(GIRO / 4)); if (tutti || (i === 0 && t > 5.9 && !E)) metti('giu', m.orlo(GIRO * 3 / 4)); if (tutti || (m.corsa > 25 && m.lenta)) metti('sole', m.sole()); if (E) metti('esterno', m.orlo(Math.PI + m.fase, m.volte, 13500));
    // le due galassie sospettate: quando se ne parla, o da abbastanza lontano da averle attorno. Fra decine di milioni di anni saranno altrove: allora niente nomi
    if (Math.abs(m.t) < 5 && !m.corsa) for (const [k, da] of [['sgrdwarf', 4.5], ['lmc', 6.2]]) { const o = app.places.get(k); if (o && (i === 2 ? t > da && t < 14.6 : tutti && app.nav.dist > 2.1e18)) P.push([k, [0, 1, 2].map((j) => o.dpos[j] - view.cam[j])]); }
    return { centro: galToEq([-q.x, -q.y, -q.z]), px: 44, P };
  },
  sfondo(an, F, view) { this.m.disegna(F.cx, F, view, dolce(an.a)); },
};
