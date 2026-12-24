// Stelle di neutroni, supernove e quasar: i nomi delle parti, le note e i tasti che compaiono nel cartiglio quando ci si è vicini (il resto lo fa anatomia.js, come per i buchi neri), e i tre pannelli di «Scopri».
import { el, clamp, smoothstep, vadd, vcross, vdot, vnorm, vscale, vsub, jdFromMs } from './util.js';
import { tr, onLang, getLang } from './i18n.js';
import { ICONS } from './icons.js';
import { NEUTRONI, SN, PC_KM, compatta, visibile, vistoDa, palla, giornoDa, rigaDa, urtoSN } from './estremidati.js';

const S = (it, en) => ({ it, en }), UA = 1.495978707e8, num = (x, c = 0) => x.toLocaleString(getLang(), { maximumFractionDigits: c, minimumFractionDigits: 0 });
const tasto = (id, t, fn) => el('button', { class: 'pill', id, 'aria-pressed': 'false', hidden: true, onclick: fn }, tr(t));
const segna = (b, v) => { b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); };

// ------------------------------------------------------------------------------------------------ stelle di neutroni
const GIRI = {
  j0030: S('Un giro dura 4,9 millesimi di secondo. Qui, 9 secondi. Le macchie sono dove le ha trovate la NASA.', 'One turn takes 4.9 thousandths of a second. Here, 9 seconds. The spots are where NASA found them.'),
  'crab-pulsar': S('Un giro dura 34 millesimi di secondo. Qui, 3 secondi.', 'One turn takes 34 thousandths of a second. Here, 3 seconds.'),
  'vela-pulsar': S('Un giro dura 89 millesimi di secondo. Qui, 4 secondi.', 'One turn takes 89 thousandths of a second. Here, 4 seconds.'),
  psr1748ad: S('Un giro dura 1,4 millesimi di secondo. Qui, 2,4 secondi. Gira così in fretta che è schiacciata.', 'One turn takes 1.4 thousandths of a second. Here, 2.4 seconds. It spins so fast that it is flattened.'),
  psr1919: S('Gira in tempo reale: un giro ogni 1,34 secondi, come nel 1967.', 'It turns in real time: once every 1.34 seconds, as in 1967.'),
  sgr1806: S('Gira in tempo reale: un giro ogni 7,55 secondi. Le crepe sono i terremoti della crosta.', 'It turns in real time: once every 7.55 seconds. The cracks are quakes in its crust.'),
  geminga: S('Un giro dura 237 millesimi di secondo. Qui, 5 secondi.', 'One turn takes 237 thousandths of a second. Here, 5 seconds.'),
};
const T_CAMPO = { sgr1806: S('il più forte che si conosca', 'the strongest known') };
const NS = {                                                              // in ordine di importanza: se sullo schermo non c'è posto per tutti i nomi, rinunciano gli ultimi
  macchia: (it) => [S('Macchia calda', 'Hot spot'), S(`${num(it.d.macchie[0][3], 1)} milioni di gradi`, `${num(it.d.macchie[0][3], 1)} million degrees`)],
  dietro: () => [S('Il dietro della stella', 'The far side of the star'), S('la gravità ne porta la luce fin qui', 'gravity brings its light round to here')],
  arco: () => [S('Seconda macchia', 'Second spot'), S('un arco, non un cerchio', 'an arc, not a circle')],
  fascio: () => [S('Fascio', 'Beam'), S('onde radio, raggi X e gamma', 'radio waves, X-rays and gamma rays')],
  campo: (it) => [S('Campo magnetico', 'Magnetic field'), T_CAMPO[it.id] || null],
  polo: () => [S('Asse di rotazione', 'Rotation axis'), null],
};

// ------------------------------------------------------------------------------------------------ supernova
const FASI = [
  [-1e9, S('Prima: una supergigante azzurra di venti masse solari. Nel nucleo il silicio è diventato ferro, e il ferro non dà più energia.', 'Before: a blue supergiant of twenty solar masses. In its core silicon has become iron, and iron gives no more energy.')],
  [0, S('Il nucleo è crollato in meno di un secondo. I neutrini sono già usciti; la superficie non sa ancora niente.', 'The core has collapsed in less than a second. The neutrinos are already out; the surface knows nothing yet.')],
  [0.1, S('Due o tre ore dopo l’onda d’urto buca la superficie: un lampo di luce ultravioletta.', 'Two or three hours later the shock wave breaks through the surface: a flash of ultraviolet light.')],
  [0.4, S('La palla di fuoco si allarga a decine di migliaia di chilometri al secondo e, allargandosi, si raffredda.', 'The fireball swells at tens of thousands of kilometres per second and, as it swells, it cools.')],
  [14, S('Ora la scaldano dall’interno il nichel e il cobalto radioattivi nati nell’esplosione.', 'Now it is heated from within by radioactive nickel and cobalt born in the explosion.')],
  [62, S('Maggio 1987: è al massimo, cento milioni di Soli. Dalla Terra si vede a occhio nudo.', 'May 1987: it is at its peak, a hundred million Suns. From Earth it is visible to the naked eye.')],
  [112, S('Il gas diventa trasparente. Intanto il lampo raggiunge gli anelli: dalla Terra li vediamo accendersi un pezzo alla volta.', 'The gas turns transparent. Meanwhile the flash reaches the rings: from Earth we see them light up piece by piece.')],
  [450, S('Si spegne al ritmo del cobalto 56: metà ogni 77 giorni. Nel gas che si raffredda nasce polvere.', 'It fades at the pace of cobalt-56: half every 77 days. Dust is born in the cooling gas.')],
  [2900, S('L’onda d’urto raggiunge l’anello e ne accende i grumi, uno dopo l’altro, come perle.', 'The shock wave reaches the ring and lights up its clumps, one after another, like pearls.')],
  [6500, S('Tutto l’anello brilla, scaldato a milioni di gradi.', 'The whole ring glows, heated to millions of degrees.')],
  [9500, S('L’urto ha superato l’anello, che si va spegnendo. Al centro, una luce azzurra tradisce la stella di neutroni appena nata.', 'The shock has passed the ring, which is fading. At the centre a blue glow betrays the newborn neutron star.')],
];
export const fase = (T) => { let i = 0; while (i < FASI.length - 1 && FASI[i + 1][0] <= T) i++; return FASI[i][1]; };
const uno = (n, a, b, c, d) => S(`${num(n)} ${n === 1 ? a : b}`, `${num(n)} ${n === 1 ? c : d}`);
export function quando(T) {
  if (T < 0) { const g = Math.ceil(-T); return S(`${tr(uno(g, 'giorno', 'giorni', 'day', 'days'))} prima`, `${tr(uno(g, 'giorno', 'giorni', 'day', 'days'))} before`); }
  const m = T * 1440; if (m < 1) return S('il crollo', 'the collapse'); if (m < 60) { const n = Math.round(m); return S(`${n} ${n === 1 ? 'minuto' : 'minuti'} dopo`, `${n} ${n === 1 ? 'minute' : 'minutes'} later`); }
  const h = T * 24; if (h < 48) { const n = Math.round(h); return S(`${n} ${n === 1 ? 'ora' : 'ore'} dopo`, `${n} ${n === 1 ? 'hour' : 'hours'} later`); } if (T < 730) { const n = Math.round(T); return S(`${n} giorni dopo`, `${n} days later`); }
  const n = Math.floor(T / 365.25); return S(`${n} anni dopo`, `${n} years later`);
}
const data = (jd) => new Date((jd - 2440587.5) * 864e5).toLocaleDateString(getLang(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const SNP = {
  stella: () => [S('Sanduleak −69 202', 'Sanduleak −69 202'), S('46 volte più larga del Sole', '46 times wider than the Sun')],
  palla: (it, T) => { const p = palla(T), r = 2 * p.R / UA, K = Math.round(p.K / 100) * 100; return [S('Palla di fuoco', 'Fireball'), r < 1 ? S(`${num(K)} gradi`, `${num(K)} degrees`) : S(`larga ${num(r)} volte Terra–Sole, ${num(K)} gradi`, `${num(r)} Earth–Sun distances wide, ${num(K)} degrees`)]; },
  resti: () => [S('Resti della stella', 'Remains of the star'), S('due lobi, a migliaia di km al secondo', 'two lobes, at thousands of km per second')],
  anello: () => [S('Anello interno', 'Inner ring'), S('gas perso ventimila anni prima', 'gas shed twenty thousand years before')],
  esterni: () => [S('Anelli esterni', 'Outer rings'), S('uno davanti, uno dietro', 'one in front, one behind')],
  perla: () => [S('Perle', 'Pearls'), S('grumi investiti dall’urto', 'clumps hit by the shock')],
  urto: () => [S('Fronte d’urto', 'Shock front'), S('brilla nei raggi X', 'it shines in X-rays')],
  centro: () => [S('Stella di neutroni', 'Neutron star'), S('la si indovina dall’argon attorno', 'betrayed by the argon around it')],
};
const COLORI = 'linear-gradient(90deg, #5b7cff 0 7%, #fff 11%, #cfe0ff 20%, #ffd9a0 30%, #ff9a4a 41%, #7de8e0 52%, #ff5a4e 66%, #c23a55 80%, #ffd2b8 88%, #8f7bff 100%)';

// ------------------------------------------------------------------------------------------------ quasar
const Q = {
  getto: () => [S('Getto', 'Jet'), S('lungo trecentomila anni luce', 'three hundred thousand light-years long')],
  contro: () => [S('Getto opposto', 'Counter-jet'), S('si allontana: appare più debole', 'moving away: it looks fainter')],
  toro: () => [S('Toro di polvere', 'Dust torus'), S('oltre i 1.500 gradi evapora', 'above 1,500 degrees it evaporates')],
  nubi: (it, v) => [S('Nubi veloci', 'Fast clouds'), v ? S('blu: verso di noi · rosso: via da noi', 'blue: towards us · red: away') : S('girano a 3.000 km al secondo', 'orbiting at 3,000 km per second')],
  disco: () => [S('Disco', 'Disc'), S('qui nasce quasi tutta la luce', 'almost all the light is born here')],
};
const NOTA_Q = S('Qui un secondo vale quattro anni. Il contrasto fra i due getti è ridotto: dal vero, uno dei due quasi non si vedrebbe.', 'Here one second is worth four years. The contrast between the jets is reduced: in reality one of them would hardly be seen.');
const COPERTO = S('Di taglio la polvere nasconde il centro: è lo stesso oggetto, ma da qui lo chiameremmo con un altro nome.', 'Edge-on, the dust hides the centre: it is the same object, but from here we would give it another name.');
const BLAZAR = S('Il getto punta verso di te. Visto così, un quasar si chiama blazar.', 'The jet is pointing at you. Seen like this, a quasar is called a blazar.');
const VEL = S('I colori dicono la velocità, come nella misura del 2018: blu il gas che si avvicina, rosso quello che si allontana. Da qui si pesa il buco nero.', 'The colours show the speed, as in the 2018 measurement: blue for approaching gas, red for receding gas. This is how the black hole is weighed.');

// Per ogni tipo: crea (i tasti), stato (che cosa cambia a ogni fotogramma), nota, parti (dove si vede ciascuna parte: direzioni dalla camera) ed esci
export const ALTRI = {
  neutroni: {
    crea(an) {
      this.senza = false; this.campo = true; const g = S('Senza gravità', 'No gravity'), c = S('Campo magnetico', 'Magnetic field');
      this.b = [tasto('ns-gravita', g, () => { this.senza = !this.senza; }), tasto('ns-campo', c, () => { this.campo = !this.campo; })]; onLang(() => { this.b[0].textContent = tr(g); this.b[1].textContent = tr(c); }); return this.b;
    },
    esci() { this.senza = false; this.campo = true; },
    stato(an, it, dt, vai) { const m = it.strato; m.gravita = vai(m.gravita, !this.senza, 1.1); m.griglia = vai(m.griglia, this.senza || (an.on && !this.senza && this.vista), 0.6); m.campo = vai(m.campo, this.campo && !this.senza, 0.5); m.freno = vai(m.freno, an.on, 0.8); segna(this.b[0], this.senza); segna(this.b[1], this.campo && !this.senza); },
    riposa(m, vai) { if (m.gravita < 1) m.gravita = vai(m.gravita, true, 0.8); if (m.griglia) m.griglia = vai(m.griglia, false, 0.6); if (m.campo < 1) m.campo = vai(m.campo, true, 0.5); if (m.freno) m.freno = vai(m.freno, false, 0.8); },
    nota(an, it) { if (!this.senza) return tr(GIRI[it.id]); const v = Math.round(visibile(compatta(it.d)) * 100); return tr(S(`Se la gravità non piegasse la luce vedresti metà della stella, e più piccola. Con la gravità se ne vede il ${v} per cento.`, `If gravity did not bend light you would see half of the star, and smaller. With gravity you see ${v} per cent of it.`)); },
    chi: Object.keys(NS), testi(it, k) { return NS[k](it); },
    parti(an, it, view) {
      const m = it.strato, D = m.D, c = vscale(m.v, -1 / Math.hypot(...m.v)), x = m.x, P = [], M = m.M, n = vdot(it.ax.n, c) < 0 ? vscale(it.ax.n, -1) : it.ax.n;
      const vedi = (u, r) => { const q = clamp(vdot(u, c), -1, 1), e = vnorm(vsub(u, vscale(c, q))), v = vistoDa(r, Math.acos(q), x, D); return v.nascosto ? null : vadd(vscale(e, Math.sin(v.ang)), vscale(c, -Math.cos(v.ang))); }, metti = (k, d) => { if (d) P.push([k, d]); };
      const sf = (co, lo) => { const a = co * Math.PI / 180, b = lo * Math.PI / 180; return m.fuori(it, [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)]); }, ma = it.d.macchie, Mv = vdot(M, c) < 0 ? vscale(M, -1) : M;
      if (ma[0][4] === 'polo') metti('macchia', vedi(Mv, 1.001)); else { metti('macchia', vedi(sf(ma[0][0], ma[0][1]), 1.001)); if (ma[1]) metti('arco', vedi(sf(ma[1][0] - ma[1][2], ma[1][1]), 1.001)); }
      if (m.campo > 0.5) { metti('fascio', vedi(Mv, 3)); metti('campo', it.d.cariche ? vedi(vnorm(vadd(vscale(it.ax.n, -1), vscale(view.right, -0.5))), 1.6) : vedi(vnorm(vadd(vscale(view.right, -0.9), vscale(view.up, -0.42))), 2.2)); }      // il campo è tutt'attorno (in J0030, attorno al polo sud): se ne indica un punto che non gira
      metti('polo', vedi(n, 1.001)); const e = vnorm(vadd(view.right, vscale(view.up, 0.55))), f = m.gravita > 0.9 ? 1.83 : 0; if (f) metti('dietro', vedi(vadd(vscale(c, Math.cos(f)), vscale(e, Math.sin(f))), 1.001));
      return { centro: vscale(c, -1), px: m.px, P };
    },
    // le stesse parti in un giro intero della stella, passo dopo passo: serve a mettere i nomi dove non passa nessun punto
    giro(an, it, view, n = 36) { const m = it.strato, f = it.fase, M = m.M, G = []; for (let i = 0; i < n; i++) { it.fase = f + i / n * Math.PI * 2; m.M = m.fuori(it, it.m0); G.push(this.parti(an, it, view).P); } it.fase = f; m.M = M; return G; },
    segno(it) { return `${Math.round(it.strato.gravita * 5)} ${it.strato.campo > 0.5}`; },
  },
  supernova: {
    crea(an) {
      const app = this.app = an.app, riga = this.riga = el('div', { class: 'sn-tempo', hidden: true }), t = { film: S('Rivedi l’esplosione', 'Replay the explosion'), pausa: S('Pausa', 'Pause'), avanti: S('Continua', 'Continue'), oggi: S('Torna a oggi', 'Back to today') }; this.t = t; this.k = '';
      this.range = el('input', { class: 'sl-range', id: 'sn-tempo', type: 'range', min: 0, max: 1000, step: 1, value: 1000, style: `--track:${COLORI};--hue:22`, 'aria-label': tr(S('Il tempo della supernova', 'The supernova’s time')) }); this.quando = el('p', { class: 'sn-quando' });
      this.range.addEventListener('input', () => app.supernova.vai(+this.range.value / 1000)); riga.append(this.quando, this.range); an.nota.after(riga);
      this.b = [tasto('sn-film', t.film, () => { const s = app.supernova; if (s.film && s.film.via) s.ferma(); else s.rivedi(app); }), tasto('sn-oggi', t.oggi, () => app.supernova.oggi())]; onLang(() => { this.k = ''; }); return this.b;
    },
    entra() { this.riga.hidden = false; this.k = ''; }, esci() { if (this.riga) this.riga.hidden = true; if (this.app) this.app.supernova.lascia(); },
    stato(an, it) {
      const s = it.strato, T = s.T, f = s.film, u = f ? f.u : rigaDa(T, s.adesso()), k = tr(quando(T)) + data(s.jd) + (f ? f.via : ''); if (document.activeElement !== this.range || !f || f.via) { const v = String(Math.round(u * 1000)); if (this.range.value !== v) this.range.value = v; }
      if (k !== this.k) { this.k = k; this.quando.innerHTML = ''; this.quando.append(el('b', {}, tr(quando(T))), el('span', {}, data(s.jd))); this.b[0].textContent = tr(f && f.via ? this.t.pausa : f && f.u < 0.995 ? this.t.avanti : this.t.film); this.b[1].textContent = tr(this.t.oggi); this.b[1].hidden = Math.abs(T - s.adesso()) < 2 && !f; this.range.setAttribute('aria-valuetext', tr(quando(T))); }
    },
    riposa() {},
    nota(an, it) { return tr(fase(it.strato.T)); },
    chi: Object.keys(SNP), testi(it, k) { return SNP[k](it, it.strato.T); },
    parti(an, it, view) {
      const m = it.strato, T = m.T, v = m.v, P = [], an0 = it.an, R = view.right, U = view.up, metti = (k, p) => P.push([k, vadd(v, p)]), sull = (f, r = 1, z = 0) => vscale(vadd(vadd(vscale(an0.x, r * Math.cos(f)), vscale(an0.y, r * Math.sin(f))), vscale(an0.n, z)), SN.a);
      // il punto dell'anello (raggio r, altezza z) che sullo schermo sta più da una parte
      const verso = (d, r = 1, z = 0) => { let b = null, q = -Infinity; for (let i = 0; i < 48; i++) { const p = sull(i / 48 * Math.PI * 2, r, z), s = vdot(p, d); if (s > q) { q = s; b = p; } } return b; }, dir = (x, y) => vadd(vscale(R, x), vscale(U, y)), kpx = view.proj[1] * view.height / 2 / Math.hypot(...v);
      if (T < 0.1) { metti('stella', vscale(dir(0.6, 0.62), SN.R0)); return { centro: v, px: SN.R0 * kpx, P }; }
      if (T < 112) { const r = palla(T).R; metti('palla', vscale(dir(0.62, 0.6), r)); if (T > 77) metti('anello', verso(dir(0, 1))); return { centro: v, px: r * kpx, P }; }
      metti('resti', vscale(dir(-0.3, -0.2), Math.min(0.42 * SN.a, 1.6e8 * T))); if (T > 200) metti('anello', verso(dir(-1, -0.2))); if (T > 420) metti('esterni', verso(dir(0.2, 1), 2.2, vdot(an0.n, U) > 0 ? 1.6 : -1.6));
      if (T > 3300) metti('perla', sull(m.angolo(T > 6500 ? 300 : 29))); if (T > 1500) metti('urto', vscale(verso(dir(1, 0.25)), urtoSN(T) * 1.02)); if (T > 9500) metti('centro', [0, 0, 0]); return { centro: v, px: SN.a * kpx * 0.9, P };
    },
  },
  quasar: {
    crea(an) {
      this.vel = false; const v = S('Velocità', 'Speeds'), g = this.g = [S('Fino al buco nero', 'Down to the black hole'), S('Torna al quasar', 'Back to the quasar')]; this.b = [tasto('qs-vel', v, () => { this.vel = !this.vel; const p = an.it && an.it.place; if (this.vel && p && an.app.quasar.D > 0.9) an.app.fly(p, { dist: 0.62 * PC_KM, yaw: an.app.nav.yaw, pitch: clamp(an.app.nav.pitch, -0.95, 0.95) || 0.8, duration: 3.2, arc: 0 }); }), tasto('qs-giu', g[0], () => giu(an))]; onLang(() => { this.b[0].textContent = tr(v); }); return this.b;
    },
    esci() { this.vel = false; },
    stato(an, it, dt, vai) { const m = an.app.quasar; m.velocita = vai(m.velocita, this.vel, 0.7); segna(this.b[0], this.vel); },
    riposa(m, vai) { if (m.velocita) m.velocita = vai(m.velocita, false, 0.7); },
    nota(an, it) { const m = it.strato, s = Math.abs(vdot(m.v, it.ax.n)) / Math.hypot(...m.v); return tr(this.vel ? VEL : s > 0.985 ? BLAZAR : m.coperto > 0.9 && m.D > 1.6 ? COPERTO : NOTA_Q); },
    chi: Object.keys(Q), testi(it, k) { return Q[k](it, this.vel); },
    parti(an, it, view) {
      const m = it.strato, D = m.D, v = vscale(m.v, 1 / PC_KM), n = it.ax.n, c = vscale(v, -1 / D), P = [], metti = (k, p) => P.push([k, vadd(v, p)]), su = vdot(n, c) < 0 ? vscale(n, -1) : n, lato = vnorm(vcross(su, c)), via = vnorm(vsub(vscale(su, vdot(su, c)), c)), kpx = view.proj[1] * view.height / 2 / D;      // su: il getto che viene verso chi guarda; via: nel piano, lontano da noi
      const z = Math.min(0.17 * D, 40); if (Math.abs(vdot(n, c)) < 0.98) { metti('getto', vscale(su, z)); metti('contro', vscale(su, -1.25 * z)); }      // quello che viene verso di noi, per la prospettiva, sullo schermo si allunga di più
      if (D > 0.9) metti('toro', vadd(vscale(lato, -0.95), vscale(via, 0.35))); if (D < 5 && m.coperto < 0.7) metti('nubi', vadd(vscale(lato, 0.13), vscale(su, 0.02))); if (D < 1.4) metti('disco', vscale(via, Math.min(0.012, 0.05 * D)));
      return { centro: v, px: D > 1 ? 0.75 * kpx : D > 0.25 ? 0.14 * kpx : 0.02 * kpx, P };
    },
  },
};
// dal quasar intero al suo buco nero, e ritorno
export function giu(an) {
  const app = an.app, p = an.it && an.it.place; if (!p || !p.bh) return; const dentro = an.it.tipo === 'buco', q = p.mod.d.vista, b = p.bh; app.buchi.prepara(app.R);
  if (dentro) app.fly(p, { dist: q.k * PC_KM, yaw: q.yaw, pitch: q.pitch, duration: 6.5, arc: 0 }); else app.fly(p, { dist: b.rs * b.d.vista.k, yaw: app.nav.yaw + 0.5, pitch: b.d.vista.pitch, duration: 9, arc: 0 });
}
export const testoGiu = (an) => tr(ALTRI.quasar.g[an.it && an.it.tipo === 'buco' ? 1 : 0]);

// ------------------------------------------------------------------------------------------------ i pannelli di «Scopri»
const carta = (app, p, q, cls, fai) => { const e = app.catalog.get(q.id); if (!e) return null; return el('button', { class: 'bh-card', 'data-id': q.id, style: `--hue:${q.hue}`, onclick: () => { p.close(); (fai || (() => app.ui.goEntity(e)))(e); } }, el('span', { class: 'bh-ico ' + cls + (q.cls || ''), 'aria-hidden': 'true' }), el('span', { class: 'bh-tx' }, el('b', {}, tr(q.t)), el('span', {}, tr(q.b))), el('span', { class: 'bh-va', html: ICONS.right || '' })); };
const STELLE = [
  { id: 'j0030', hue: 214, t: S('PSR J0030+0451', 'PSR J0030+0451'), b: S('La prima di cui abbiamo una mappa: la NASA ne ha ricostruito le macchie dai raggi X, e non stanno dove tutti le aspettavano.', 'The first one we have mapped: NASA rebuilt its spots from X-rays, and they are not where everyone expected them.') },
  { id: 'psr1919', hue: 262, t: S('PSR B1919+21', 'PSR B1919+21'), b: S('La prima mai scoperta, nel 1967. Un colpo ogni 1,34 secondi: qui batte in tempo reale.', 'The first ever discovered, in 1967. One beat every 1.34 seconds: here it beats in real time.') },
  { id: 'crab-pulsar', hue: 192, t: S('Pulsar del Granchio', 'Crab Pulsar'), b: S('La più giovane di queste: nata nella supernova del 1054, vista a occhio nudo di giorno.', 'The youngest of these: born in the supernova of 1054, seen by naked eye in daylight.') },
  { id: 'vela-pulsar', hue: 206, t: S('Pulsar delle Vele', 'Vela Pulsar'), b: S('Undici giri al secondo. Ogni tanto accelera di colpo: qualcosa si muove sotto la crosta.', 'Eleven turns per second. Now and then it suddenly speeds up: something moves beneath the crust.') },
  { id: 'psr1748ad', hue: 200, cls: ' piatta', t: S('PSR J1748−2446ad', 'PSR J1748−2446ad'), b: S('La più veloce: 716 giri al secondo. All’equatore corre a un quinto della velocità della luce.', 'The fastest: 716 turns per second. At its equator it runs at a fifth of the speed of light.') },
  { id: 'sgr1806', hue: 300, cls: ' magnetar', t: S('SGR 1806−20', 'SGR 1806−20'), b: S('Una magnetar. Nel 2004 un terremoto della sua crosta disturbò l’atmosfera della Terra.', 'A magnetar. In 2004 a quake in its crust disturbed Earth’s atmosphere.') },
  { id: 'geminga', hue: 226, t: S('Geminga', 'Geminga'), b: S('Quella che per vent’anni nessuno riuscì a vedere. In milanese il nome vuol dire «non c’è».', 'The one nobody could see for twenty years. In Milanese dialect its name means “it isn’t there”.') },
];
export function scegliStella(app) {
  app.neutroni.prepara(app.R);
  app.panels.open({ id: 'neutroni', title: S('Stelle di neutroni', 'Neutron stars'), sub: S('Più di un Sole intero in una palla larga venticinque chilometri.', 'More than a whole Sun in a ball twenty-five kilometres wide.'), icon: 'neutroni', hue: 214, cls: 'buchi',
    build: (box, p) => { for (const q of STELLE) { const c = carta(app, p, q, 'ns'); if (c) box.append(c); } box.append(el('p', { class: 'set-note' }, tr(S('È un modello: massa, raggio, giro e macchie vengono dalle misure quando ci sono. Le linee del campo e i fasci sono un disegno. I colori dicono la temperatura: a occhio sarebbero tutte di un azzurro accecante.', 'It is a model: mass, radius, spin and spots come from measurements when they exist. The field lines and the beams are a drawing. The colours show temperature: to the eye they would all be a blinding blue.')))); } });
}
const RESTI = [
  { id: 'casa', hue: 190, t: S('Cassiopea A', 'Cassiopeia A'), b: S('Circa 340 anni. Nessuno la vide scoppiare con certezza.', 'About 340 years old. Nobody is certain to have seen it explode.') },
  { id: 'sn1604', hue: 28, t: S('Supernova di Keplero', 'Kepler’s Supernova'), b: S('Più di 420 anni. L’ultima vista a occhio nudo nella nostra Galassia.', 'More than 420 years old. The last one seen by naked eye in our Galaxy.') },
  { id: 'sn1572', hue: 210, t: S('Supernova di Tycho', 'Tycho’s Supernova'), b: S('Più di 450 anni. Mostrò che anche il cielo cambia.', 'More than 450 years old. It showed that even the sky changes.') },
  { id: 'm1', hue: 205, t: S('Nebulosa del Granchio', 'Crab Nebula'), b: S('Quasi mille anni: scoppiò nel 1054, e in mezzo c’è la sua pulsar.', 'Almost a thousand years old: it exploded in 1054, and its pulsar sits in the middle.') },
  { id: 'veil', hue: 170, t: S('Nebulosa Velo', 'Veil Nebula'), b: S('Migliaia di anni: resta un velo largo più di cento anni luce.', 'Thousands of years old: what remains is a veil more than a hundred light-years wide.') },
];
export function scegliSupernova(app) {
  app.supernova.prepara(app.R); const va = (film) => (e) => { app.supernova.poi = film; app.ui.goEntity(e); };
  app.panels.open({ id: 'supernove', title: S('Supernove', 'Supernovae'), sub: S('La morte di una stella, giorno per giorno. E quello che ne resta.', 'The death of a star, day by day. And what remains of it.'), icon: 'nova', hue: 22, cls: 'buchi',
    build: (box, p) => {
      const a = carta(app, p, { id: 'sn1987a', hue: 34, t: S('Rivedi l’esplosione', 'Replay the explosion'), b: S('SN 1987A, con le date vere: la stella, il lampo, la palla di fuoco, gli anelli che si accendono uno dopo l’altro.', 'SN 1987A, with the real dates: the star, the flash, the fireball, the rings lighting up one after another.') }, 'sn', va(true)), b = carta(app, p, { id: 'sn1987a', hue: 350, cls: ' oggi', t: S('SN 1987A, oggi', 'SN 1987A, today'), b: S('L’anello di perle, i resti che lo raggiungono, e al centro una stella di neutroni appena nata.', 'The ring of pearls, the remains catching up with it, and at the centre a newborn neutron star.') }, 'sn', va(false));
      if (a) box.append(a, b); box.append(el('h3', { class: 'bh-tit' }, tr(S('Che cosa resta, dalla più giovane alla più vecchia', 'What remains, from the youngest to the oldest')))); for (const q of RESTI) { const c = carta(app, p, q, 'sn', null); if (c) { c.querySelector('.bh-ico').classList.add('velo'); box.append(c); } }
      box.append(el('p', { class: 'set-note' }, tr(S('Raggio, temperatura, anelli e date di SN 1987A sono misurati; la forma dei grumi è disegnata. La luminosità è compensata: oggi è decine di migliaia di volte più fioca che nel 1987.', 'Radius, temperature, rings and dates of SN 1987A are measured; the shape of the clumps is drawn. The brightness is compensated: today it is tens of thousands of times fainter than in 1987.'))));
    } });
}
export function scegliQuasar(app) {
  app.quasar.prepara(app.R); app.buchi.prepara(app.R); const bh = (e) => { const o = app.catalog.ensure(e.id), b = o.bh; app.ui.select(o, e); app.fly(o, { dist: b.rs * b.d.vista.k, yaw: b.d.vista.yaw, pitch: b.d.vista.pitch }); };
  app.panels.open({ id: 'quasar', title: S('Quasar', 'Quasars'), sub: S('Un buco nero che mangia, più luminoso di tutta la galassia che lo ospita.', 'A feeding black hole, brighter than the whole galaxy that hosts it.'), icon: 'quasar', hue: 226, cls: 'buchi',
    build: (box, p) => {
      for (const c of [carta(app, p, { id: '3c273', hue: 24, t: S('3C 273', '3C 273'), b: S('Il primo riconosciuto, a oltre due miliardi di anni luce: il toro di polvere, le nubi veloci, i due getti.', 'The first one recognised, over two billion light-years away: the dust torus, the fast clouds, the two jets.') }, 'qs'), carta(app, p, { id: '3c273', hue: 212, t: S('Il suo buco nero', 'Its black hole'), b: S('Il motore, da vicino: trecento milioni di Soli e un disco a decine di migliaia di gradi.', 'The engine, up close: three hundred million Suns and a disc at tens of thousands of degrees.') }, '', bh)]) if (c) box.append(c);
      box.append(el('p', { class: 'set-note' }, tr(S('È un modello: le distanze dal centro, la massa e le velocità sono misurate, le nubi una per una sono disegnate. La polvere calda brilla nell’infrarosso: qui ha il colore delle braci.', 'It is a model: the distances from the centre, the mass and the speeds are measured, the individual clouds are drawn. The hot dust shines in the infrared: here it has the colour of embers.'))));
    } });
}
