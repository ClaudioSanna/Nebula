// I video lunghi, in orizzontale (1920×1080), per il canale YouTube. Stessa fabbrica dei reel, altra grammatica: niente sottotitoli stampati (escono a parte, in .srt),
// poche scritte, la camera che non si ferma mai. Note e piano: docs/kosmico-youtube.md
import { curva } from './regia.mjs';
import { W, H, battute, lunga, scrivi } from './testi.mjs';
import { LOGO_SVG } from '/kosmico/js/icons.js';
import { GAL_NORTH, eqToGal, galToEqVec } from '/kosmico/js/astro.js';
const ORO = '#e8c46a', BIANCO = '#f6f4ee', FONT = 'Manrope, Inter, sans-serif', DEG = Math.PI / 180, AU = 1.495978707e8, PC = 3.0856775814913673e13; export const BORDO = 1.3874e10 * PC;      // BORDO: la superficie della prima luce, in chilometri di oggi
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const piu = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], per = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lungo = (a) => Math.hypot(a[0], a[1], a[2]), uno = (a) => { const l = lungo(a); return a.map((x) => x / l); };

// ------------------------------------------------------------------------------------------- quanto ci mette la luce
// Vicino è distanza diviso velocità. Lontanissimo no: mentre la luce viaggiava lo spazio si è allargato. La prima luce è in cammino da 13,8 miliardi di anni, ma il punto da cui è partita oggi sta a 45 miliardi di anni luce.
// Universo piatto, misure di Planck 2018; per ogni distanza di oggi (km) la tabella dice che parte di «distanza diviso velocità» è durato davvero il viaggio
const C = 299792.458, ANNO = 365.25 * 86400, TAB = (() => { const H0 = 67.66 / (PC * 1e6), M = 0.3111, R = 9.1e-5, n = 4000, l = Math.log(1091) / n, T = [[0, 1]]; let x = 0, t = 0; for (let i = 0; i < n; i++) { const a = Math.exp(-(i + 0.5) * l), h = H0 * Math.sqrt(M / a ** 3 + R / a ** 4 + 1 - M - R); x += C * l / (a * h); t += l / h; T.push([x, t * C / x]); } return T; })();
export function luce(km) { let a = 0, b = TAB.length - 1; if (km >= TAB[b][0]) return TAB[b][0] * TAB[b][1] / C; while (b - a > 1) { const m = (a + b) >> 1; if (TAB[m][0] <= km) a = m; else b = m; } const u = (km - TAB[a][0]) / (TAB[b][0] - TAB[a][0]); return km / C * (TAB[a][1] + (TAB[b][1] - TAB[a][1]) * u); }
const cifre = (x, n) => { if (!(x > 0)) return 0; const p = 10 ** (Math.floor(Math.log10(x)) - n + 1); return Math.round(x / p) * p; }, num = (x, d = 0) => x.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }), uni = (n, s, p) => `${num(n)} ${n === 1 ? s : p}`;
export function quanto(s) {
  if (s < 0.1) return 'meno di un battito di ciglia'; if (s < 9.95) return num(s, 1) + ' secondi'; if (s < 59.5) return uni(Math.round(s), 'secondo', 'secondi'); if (s < 3570) return uni(Math.round(s / 60), 'minuto', 'minuti'); if (s < 9000) { const m = Math.round(s / 60), h = m / 60 | 0; return uni(h, 'ora', 'ore') + (m % 60 ? ' e ' + uni(m % 60, 'minuto', 'minuti') : ''); } if (s < 169200) return uni(Math.round(s / 3600), 'ora', 'ore'); if (s < 60 * 86400) return uni(Math.round(s / 86400), 'giorno', 'giorni');
  const y = s / ANNO; if (y < 1.96) return uni(Math.round(y * 12), 'mese', 'mesi'); if (y < 99.5) return uni(Math.round(y), 'anno', 'anni'); const q = cifre(y, 2); if (q < 1e6) return num(q) + ' anni';
  const [u, uno_, tanti] = q < 1e9 ? [1e6, 'milione', 'milioni'] : [1e9, 'miliardo', 'miliardi'], v = u === 1e9 ? Math.round(y / 1e8) / 10 : q / u; return `${num(v, v < 10 || u === 1e9 ? 1 : 0).replace(',0', '')} ${v === 1 ? uno_ : tanti} di anni`;
}

// ------------------------------------------------------------------------------------------- una ripresa sola: ci si allontana senza mai staccare, e poi si torna
// rotta: [secondo o parola, distanza in km]. giri: da che parte sta la camera, [secondo o parola, longitudine e latitudine galattica]; «A» è la verticale della Sardegna, che nell'ora scelta punta ad Andromeda; «P» le passa accanto; ['E', lon, lat] è una direzione rispetto al piano dei pianeti.
// sfiora: { lettera: [corpo, da dove si parte, a quanti km gli si passa, da che parte (gradi)] }: la lettera vale come direzione nei giri, e nella rotta come distanza ([secondo, lettera, quanti km oltre]). orbite: [secondo, quanto si vedono]
// centri: che cosa sta in mezzo, [corpo, distanza a cui comincia a entrare, distanza a cui c'è]: fra l'uno e l'altro si scivola. sposta: [secondo o parola, quanto a destra, quanto in alto] (1 = mezzo schermo)
const eclittica = (lon, lat) => { const l = lon * DEG, b = lat * DEG, e = 23.4392911 * DEG, y = Math.cos(b) * Math.sin(l), z = Math.sin(b); return [Math.cos(b) * Math.cos(l), y * Math.cos(e) - z * Math.sin(e), y * Math.sin(e) + z * Math.cos(e)]; };
export const linea = ({ ora, rotta, giri, sposta, andata, ritorno = andata, svolta = 1e9, sfiora = {}, orbite = [[0, 1]], nubi = null, accanto = 2.4e18, vera = 1, fasce = 1 }) => () => ({
  corsa: (K, t) => Math.max(W, H) / 2 * Math.abs(K.r(t)[0] - K.r(Math.max(0, t - 1 / 30))[0]),      // allontanarsi è rimpicciolire: un punto al bordo dell'immagine si sposta così, in un fotogramma
  prepara: async (K) => {
    const a = K.app, n = K.nav, f = (P, g) => curva(P.map(([s, ...x]) => [Math.min(K.D, K.quando(s)), ...g(x)])); a.jd = Date.parse(ora) / 864e5 + 2440587.5; a.mix = a.mixTarget = vera; a.world.update(a.jd, a.mix); a.updatePlaces();
    // tutto ciò che si incontra per strada dev'essere già qui: chi arriva mentre si gira compare di colpo
    a.cosmos._load(); const mappe = ['galassia', 'galassie', 'earth', 'moon', 'saturn']; for (const m of mappe) a.bodies.tex.get(m, m !== 'earth'); for (let i = 0; i < 400 && !(a.cosmos.state === 'ready' && mappe.every((m) => a.bodies.tex.isReady(m))); i++) await new Promise((y) => setTimeout(y, 50)); a.cosmos.fade = 1;
    const M = a.find('m31'), g = a.deepfield.points.geometry, i = 4 * a.deepfield.index.get('m31'), asse = (q) => { const w = g.getAttribute(q); return [w.getX(i), w.getY(i), w.getZ(i)]; }, gal = (v) => { const [x, y, z] = eqToGal(uno(v)); return [(Math.atan2(y, x) / DEG + 360) % 360, Math.asin(z) / DEG]; };
    const T = a.find('earth').dpos, u = uno(piu(M.dpos, T, -1)), nor = uno(per(asse('aE1'), asse('aE2'))), lato = uno(piu(nor, u, -sc(nor, u))), s = sc(u, nor) < 0 ? -1 : 1;      // si passa dalla parte da cui il suo disco si vede più aperto
    const Q = { A: gal(u), P: gal(piu(piu(M.dpos, lato, s * accanto), a.find('milkyway').dpos, -1)) }, oltre = {}; K.assi = Q;
    for (const [q, [id, da, km, gradi]] of Object.entries(sfiora)) { const w = piu(a.find(id).dpos, a.find(da).dpos, -1), v = uno(w), r = uno(per(v.map((x) => -x), GAL_NORTH)), h = per(r, v.map((x) => -x)); Q[q] = gal(piu(piu(w, r, -km * Math.cos(gradi * DEG)), h, km * Math.sin(gradi * DEG))); oltre[q] = lungo(w); }
    K.r = f(rotta, ([d, km]) => [Math.log(typeof d === 'string' ? oltre[d] + km : d)]); K.o = f(orbite, (x) => x); K.g = f(giri, ([l, b, dl = 0, db = 0]) => (l === 'E' ? gal(eclittica(b, dl)) : typeof l === 'string' ? [Q[l][0] + (b || 0), Q[l][1] + (dl || 0)] : [l, b])); K.s = f(sposta, (x) => x); const via = (P) => P.map(([id, d0, d1]) => ({ t: a.find(id), a: Math.log(d0 || 1), b: Math.log(d1 || 2) })), V = [via(andata), via(ritorno)], Ts = K.quando(svolta), bodies = a.bodies, disegna = bodies.update.bind(bodies);
    // solo le orbite degli otto pianeti, e dove servono. Le fasce lontane si spengono prima che i loro puntini si ammucchino in pochi pixel: facevano del Sole una palla bianca
    const via_ = (x, p, q) => 1 - dolce(Math.log(x / p) / Math.log(q / p)); bodies.update = (v, o) => { const ua = lungo(piu(v.cam, a.find('sun').dpos, -1)) / AU; return disegna(v, { ...o, orbitLevel: 1, orbitIds: null, orbitAlpha: 0.62 * clamp(K.o(K.t || 0)[0], 0, 1), belts: { ...o.belts, main: 0.6 * fasce * via_(ua, 11, 24), trojan: 0.5 * fasce * via_(ua, 12, 28), kuiper: (K.t < Ts ? 0.6 : 0.34) * fasce * clamp((ua - 2) / 3, 0, 1) * via_(ua, 260, 1300), oort: 0.5 * o.belts.oort * via_(ua, 2.5e5, 8e5) } }); };
    if (nubi !== null) { const w = a.world, scorri = w.scorri.bind(w); w.scorri = (...x) => { scorri(...x); w.nubi = nubi + 250 * ((K.t || 0) < Ts ? K.t || 0 : K.t - Ts); }; }      // le nuvole scelte: all'andata e al ritorno lasciano scoperta la Sardegna
    n.update = function (dt, aspect) {
      const t = K.t || 0, ld = K.r(t)[0], d = Math.exp(ld), P = V[t < Ts ? 0 : 1]; let j = 0, c = [0, 0, 0]; for (let q = 1; q < P.length; q++) if (ld > (P[q].a + P[q].b) / 2) j = q; const B = P[j].t;      // tutto si conta dal corpo più vicino, così da vicino non trema
      for (let q = 1; q <= j; q++) { const w = dolce((ld - P[q].a) / (P[q].b - P[q].a)); c = piu(c, piu(P[q].t.dpos, P[q - 1].t.dpos, -1), w - 1); } for (let q = j + 1; q < P.length; q++) { const w = dolce((ld - P[q].a) / (P[q].b - P[q].a)); if (w > 0) c = piu(c, piu(P[q].t.dpos, P[q - 1].t.dpos, -1), w); }
      const [l, b] = K.g(t), dir = galToEqVec(l, b), v = piu(c, dir, d); let fwd = dir.map((x) => -x), rgt = uno(per(fwd, GAL_NORTH)), su = per(rgt, fwd); this.fovBase = 50 * DEG; const [dx, dy] = K.s(t), th = Math.tan(this.fovBase / 2);
      if (dx || dy) { fwd = uno(piu(piu(fwd, rgt, -dx * th * aspect), su, -dy * th)); rgt = uno(per(fwd, GAL_NORTH)); su = per(rgt, fwd); }
      Object.assign(this, { aspect, flight: null, glide: null, target: B, logDist: ld, logDistT: ld, center: piu(B.dpos, c), fov: this.fovBase, fovScale: 1 }); this.cam = { pos: piu(B.dpos, v), right: rgt, up: su, back: fwd.map((x) => -x), fov: this.fov, dist: d, da: { t: B, v } };
    };
  },
});

// ------------------------------------------------------------------------------------------- le scritte
// dove cade sullo schermo un punto dello spazio
export const posto = (V, P) => { const r = piu(P, V.cam, -1), z = -sc(r, V.back); return z > 0 ? { X: W / 2 * (1 + sc(r, V.right) * V.proj[0] / z), Y: H / 2 * (1 - sc(r, V.up) * V.proj[1] / z), z } : null; };
export class Largo {
  constructor(r, q) {
    this.r = r; this.q = q; this.tela = Object.assign(document.createElement('canvas'), { width: W, height: H }); this.x = this.tela.getContext('2d', { willReadFrequently: true }); this.logo = new Image();
    this.pronto = Promise.all([new Promise((si) => { this.logo.onload = this.logo.onerror = si; this.logo.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(LOGO_SVG.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" color="${BIANCO}" `).replace('width="48" height="48"', 'width="480" height="480"')); }), ...[500, 600, 700].map((p) => document.fonts.load(`${p} 60px Manrope`, 'Àèìòù «»’'))]);
    const f = (z, d) => (z === undefined ? d : q.quando(z)); this.nomi = (r.nomi || []).map((n) => ({ ...n, da: f(n.da, 0), a: f(n.a, q.D), oro: n.oro === undefined ? null : f(n.oro, 0) })); this.cerchi = (r.cerchi || []).map((z) => ({ ...z, da: q.quando(z.da), a: q.quando(z.a) })); this.fili = (r.fili || []).map((z) => ({ ...z, t0: q.quando(z.t0), t1: q.quando(z.t1), fine: q.quando(z.fine) })); this.conta = (r.conta || []).map((z) => ({ ...z, da: f(z.da, 0), a: f(z.a, q.D) }));
  }
  _f(peso, px, sp = 0) { this.x.font = `${peso} ${px}px ${FONT}`; this.x.letterSpacing = sp + 'px'; }
  _ombra(b, a = 0.8) { this.x.shadowColor = `rgba(2,3,10,${a})`; this.x.shadowBlur = b; }
  // un'ombra morbida dietro una scritta, perché si legga anche fra le stelle
  _macchia(X, Y, rx, ry, a) { const x = this.x, g = x.createRadialGradient(0, 0, 0, 0, 0, 1); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(3,4,10,${(a * (1 - dolce(i / 8))).toFixed(4)})`); x.save(); x.globalAlpha = 1; x.shadowBlur = 0; x.translate(X, Y); x.scale(rx, ry); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
  disegna(t, K) {
    const { x, r, q } = this, V = K && K.app.view, firma = q.firma, via = 1 - dolce((t - firma) / 0.5), f = dolce((t - firma) / 0.9); x.clearRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    if (V && via > 0) { this._cerchi(t, K, V, via); this._fili(t, K, V, via); this._nomi(t, K, V, via); this._conta(t, K, V, via); } this._titolo(t); if (f > 0) this._firma(t - firma, f); x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px';
  }
  _titolo(t) {
    const { x, r } = this, [t0, t1] = r.quandoTitolo || [0.9, 5.4], a = dolce((t - t0) / 0.9) * (1 - dolce((t - t1) / 0.7)); if (a <= 0) return; const [X, Y] = r.doveTitolo || [120, 520], R = r.titolo.split('|'), px = r.corpo || 128; this._f(700, px, -px * 0.024); const l = Math.max(...R.map((z) => lunga(x, z, px))), lh = px * 1.08;
    this._macchia(X + l / 2, Y + (R.length - 1) * lh / 2, l * 0.95, 330, 0.55 * a); this._f(700, px, -px * 0.024); this._ombra(26, 0.7); x.fillStyle = BIANCO; x.globalAlpha = a; R.forEach((z, i) => scrivi(x, z, X, Y + i * lh, px)); const y = Y + (R.length - 1) * lh + 46; x.fillStyle = ORO; x.shadowBlur = 0; x.fillRect(X + 4, y, (l - 8) * dolce((t - t0 - 0.35) / 1.5), 4);
    if (r.sottotitolo) { this._f(500, 38, 0); this._ombra(16, 0.8); x.globalAlpha = a * dolce((t - t0 - 0.9) / 0.8); x.fillStyle = BIANCO; x.fillText(r.sottotitolo, X + 4, y + 62); }
  }
  // un confine che non si vede: un cerchio tratteggiato attorno al suo centro, grande quanto è davvero (km)
  _cerchi(t, K, V, via) {
    const { x } = this; for (const c of this.cerchi) {
      const a = dolce((t - c.da) / 1.2) * (1 - dolce((t - c.a) / 0.9)) * via, p = a > 0 && posto(V, K.app.find(c.chi).dpos); if (!p) continue; const R = c.km / p.z * V.proj[1] * H / 2; if (R < 20 || R > 3000) continue; x.save(); x.globalAlpha = 0.95 * a; this._ombra(8, 0.9); x.strokeStyle = ORO; x.lineWidth = 4; x.setLineDash([22, 16]); x.beginPath(); x.arc(p.X, p.Y, R, 0, 7); x.stroke(); x.restore();
      const g = (c.gradi ?? -38) * DEG, X = p.X + R * Math.cos(g) + 20, Y = p.Y + R * Math.sin(g) - 8; if (X > W - 40 || Y < 50) continue; x.globalAlpha = a * dolce((W - 250 - X) / 80) * dolce((Y - 40) / 40); this._ombra(12, 0.9); this._f(700, 46, 0); x.fillStyle = ORO; x.fillText(c.nome, X, Y);
    }
  }
  // un filo di luce che parte da un corpo e viaggia verso casa: la testa va a velocità costante nello spazio, non sullo schermo
  _fili(t, K, V, via) {
    const { x } = this; for (const f of this.fili) {
      const a = dolce((t - f.t0) / 0.25) * (1 - dolce((t - f.fine) / 0.6)) * via; if (a <= 0) continue; const A = K.app.find(f.da).dpos, B = K.app.find(f.a).dpos, u = clamp((t - f.t0) / (f.t1 - f.t0), 0, 1), p = posto(V, A), q = posto(V, piu(A, piu(B, A, -1), u)); if (!p || !q) continue; const l = Math.hypot(q.X - p.X, q.Y - p.Y); if (l < 1) continue;
      const g = x.createLinearGradient(p.X, p.Y, q.X, q.Y); g.addColorStop(0, 'rgba(232,196,106,0.10)'); g.addColorStop(0.6, 'rgba(232,196,106,0.55)'); g.addColorStop(1, 'rgba(255,232,170,0.95)'); x.globalAlpha = a; x.shadowBlur = 0; x.strokeStyle = g; x.lineWidth = f.spesso || 3.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(p.X, p.Y); x.lineTo(q.X, q.Y); x.stroke();
      const R = 26, s = x.createRadialGradient(q.X, q.Y, 0, q.X, q.Y, R), viva = 1 - dolce((t - f.t1) / 0.6); if (viva > 0) { x.globalAlpha = a * viva; s.addColorStop(0, 'rgba(255,246,214,1)'); s.addColorStop(0.22, 'rgba(255,224,150,0.75)'); s.addColorStop(1, 'rgba(232,196,106,0)'); x.fillStyle = s; x.fillRect(q.X - R, q.Y - R, 2 * R, 2 * R); }
    }
  }
  // un nome accanto a ciò che indica: `sotto` è quanto ci mette la sua luce; `oro`: da quella parola diventa d'oro
  _nomi(t, K, V, via) {
    const { x } = this, sole = posto(V, K.app.find('sun').dpos);
    for (const n of this.nomi) {
      let a = dolce((t - n.da) / 0.5) * (1 - dolce((t - n.a) / 0.5)) * via; if (a <= 0) continue; const b = typeof n.chi === 'string' ? K.app.find(n.chi) : null, p = posto(V, b ? b.dpos : n.chi(K)); if (!p) continue; const m = 60; a *= dolce((p.X - 10) / m) * dolce((W - 10 - p.X) / m) * dolce((p.Y - 10) / m) * dolce((H - 10 - p.Y) / m); if (n.lungi && sole) a *= dolce((Math.hypot(p.X - sole.X, p.Y - sole.Y) - n.lungi) / 40); if (a <= 0) continue;
      const k = n.oro === null ? 0 : dolce((t - n.oro) / 0.5), c = b && b.color || [1, 1, 1], R = (n.km || b && b.drad || 0) / p.z * V.proj[1] * H / 2, raggio = Math.max(n.raggio || 0, R * (n.per || 1)), sx = n.lato === 'sinistra' ? -1 : 1; x.globalAlpha = a; this._ombra(12, 0.9);
      if (n.punto && R < 5) { x.fillStyle = k > 0.5 ? ORO : `rgb(${c.map((v) => Math.round(130 + 125 * v)).join()})`; x.beginPath(); x.arc(p.X, p.Y, 5 + 1.5 * k, 0, 7); x.fill(); } if (n.anello) { x.strokeStyle = ORO; x.lineWidth = 2.5; x.beginPath(); x.arc(p.X, p.Y, typeof n.anello === 'number' ? n.anello : 15, 0, 7); x.stroke(); }
      const X = p.X + sx * ((typeof n.anello === 'number' ? n.anello : n.anello ? 15 : Math.min(raggio, 400)) + 16), Y = p.Y + (n.giu || 0); x.textAlign = sx < 0 ? 'right' : 'left'; this._f(k > 0.5 || n.forte ? 700 : 600, n.px || 42, 0); x.fillStyle = k > 0.5 || n.forte ? ORO : BIANCO; x.fillText(n.nome, X, Y + (n.sotto ? 2 : 14)); if (n.sotto) { this._f(500, 33, 0); x.globalAlpha = a * 0.88; x.fillStyle = BIANCO; x.fillText(n.sotto, X, Y + 44); }
    } x.textAlign = 'left';
  }
  // in basso a sinistra: quanto ci mette la luce, da dove siamo a casa. Oltre il bordo non c'è più niente da misurare
  _conta(t, K, V, via) {
    const { x } = this, T = K.app.find('earth'), km = Math.max(0, lungo(piu(V.cam, T.dpos, -1)) - T.drad); for (const z of this.conta) {
      const a = dolce((t - z.da) / 0.7) * (1 - dolce((t - z.a) / 0.5)) * via; if (a <= 0) continue; const X = 96, Y = H - 104, g = z.testo || quanto(luce(Math.min(km, BORDO))); this._macchia(X + 290, Y - 34, 840, 260, 0.6 * a); this._ombra(14, 0.85); x.globalAlpha = a * 0.88; this._f(500, 39, 0); x.fillStyle = BIANCO; x.fillText(z.sopra, X, Y - 86); x.globalAlpha = a; this._f(700, 84, -1.6); x.fillStyle = z.oro ? ORO : BIANCO; x.fillText(g, X - 3, Y);
    }
  }
  // la copertina: si legge larga un dito, quindi poche parole enormi. In basso a destra niente: lì YouTube scrive la durata
  copertina(foto, c) {
    const { x } = this, R = c.testo.split('|'), px = c.px || 210, lh = px * 0.98, [X, Y] = c.dove || [90, 330]; x.clearRect(0, 0, W, H); x.globalAlpha = 1; x.shadowBlur = 0; x.filter = c.grado || 'none'; x.drawImage(foto, 0, 0, W, H); x.filter = 'none'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    this._f(800, px, -px * 0.034); const l = Math.max(...R.map((z) => lunga(x, z, px))); if (c.buio !== 0) this._macchia(X + l * 0.45, Y + (R.length - 1.4) * lh / 2, l * 1.05, R.length * lh * 1.05, c.buio ?? 0.72); this._f(800, px, -px * 0.034); this._ombra(c.buio === 0 ? 0 : 34, 0.75); x.fillStyle = BIANCO; R.forEach((z, i) => scrivi(x, z, X, Y + i * lh, px)); x.shadowBlur = 0; x.fillStyle = ORO; x.fillRect(X + 6, Y + (R.length - 1) * lh + px * 0.3, lunga(x, R[R.length - 1], px) - 12, 12);
    if (c.sopra) { this._f(700, 66, 10); this._ombra(18, 0.8); x.fillStyle = ORO; x.fillText(c.sopra.toUpperCase(), X + 8, Y - px * 0.96); x.shadowBlur = 0; }      // che cos'è, in piccolo sopra il titolo: «trailer»
    x.drawImage(this.logo, W - 90 - 130, 70, 130, 130); x.letterSpacing = '0px'; return this.tela;
  }
  _firma(t, f) {
    const { x, r } = this, a = dolce((t - 0.35) / 0.8), c = dolce((t - 1.1) / 0.7), lo = 190, cy = 470; x.shadowBlur = 0; x.globalAlpha = 0.8 * f; x.fillStyle = '#03040a'; x.fillRect(0, 0, W, H); x.globalAlpha = a; x.drawImage(this.logo, (W - lo) / 2, cy - lo, lo, lo); x.textAlign = 'center'; x.fillStyle = BIANCO; this._f(700, 116, -2.6); x.fillText('Kosmico', W / 2, cy + 128); this._f(500, 48, 0); x.globalAlpha = 0.88 * a; x.fillText('Illùminati d’immenso', W / 2, cy + 206); x.globalAlpha = c; this._f(650, 42, 0.2); x.fillStyle = ORO; x.fillText(r.invito || 'Esploralo gratis su kosmico.app', W / 2, cy + 330); x.textAlign = 'left';
  }
}

// i sottotitoli da caricare a parte: due righe da 42 caratteri al massimo. Quando due pezzi di voce sono vicini, il primo sottotitolo se ne va appena comincia l'altro: accavallati YouTube li mostrerebbe uno sull'altro
const ora = (s) => { const m = Math.max(0, Math.round(s * 1000)), z = (v, n = 2) => String(v).padStart(n, '0'); return `${z(m / 36e5 | 0)}:${z((m / 6e4 | 0) % 60)}:${z((m / 1e3 | 0) % 60)},${z(m % 1000, 3)}`; };
export const srt = (q) => q.voci.flatMap((v) => battute(v.P, 42)).map((b, i, L) => (L[i + 1] && b.t1 > L[i + 1].t0 ? { ...b, t1: L[i + 1].t0 } : b)).map((b, i) => `${i + 1}\n${ora(b.t0)} --> ${ora(b.t1)}\n${b.righe.map((R) => R.map((p) => p.p).join(' ')).join('\n')}\n`).join('\n');

// gli stessi sottotitoli in un'altra lingua: ogni frase dura quanto quella che Rigel dice, e dentro il tempo si divide secondo la lunghezza
const aCapo = (s, n) => s.split(/\s+/).reduce((R, p) => { const u = R[R.length - 1]; if (u && (u + ' ' + p).length <= n) R[R.length - 1] = u + ' ' + p; else R.push(p); return R; }, []), pari = (s, n) => { const k = aCapo(s, n).length; let l = Math.ceil(s.length / k); while (l < n && aCapo(s, l).length > k) l++; return aCapo(s, l); };
export const srtAltra = (q, testi) => q.voci.flatMap((v) => { const s = testi[v.k]; if (!s) return []; const R = pari(s, 42), t0 = v.P[0].t0, D = v.P[v.P.length - 1].t1 - t0, tot = R.join('').length; let n = 0; return Array.from({ length: Math.ceil(R.length / 2) }, (_, i) => { const r = R.slice(2 * i, 2 * i + 2), a = n / tot; n += r.join('').length; return [t0 + D * a, t0 + D * n / tot, r]; }); }).map(([a, b, r], i) => `${i + 1}\n${ora(a)} --> ${ora(b)}\n${r.join('\n')}\n`).join('\n');

export const LUNGHI = [
  // Dalla Sardegna al bordo dell'universo e ritorno, senza stacchi. L'11 febbraio alle 15:44 Andromeda passa allo zenit di Sassari: chi sale in verticale le va incontro. Per strada si sfiorano la Luna, dal lato che da casa non si vede, e Saturno in controluce
  { id: 'bordo', largo: true, colonna: 'bordo', missaggio: { pause: 8, cala: 13, scende: 1, sale: 1.3, dopo: 0.1 }, titolo: 'Fino al confine|dell’infinito', sottotitolo: 'un viaggio di Kosmico', quandoTitolo: [0.7, 4.9], chiusa: 6.5, coda: 4.2, livelli: { orbits: true }, scie: [[41.7, 48, 16, 5], [56, 62.5, 8, 6], [62.5, 67, 14, 4], [89.3, 98, 8, 6], [193, 196.4, 32, 4], [196.4, 197.6, 24, 6], [197.6, 200, 10, 12], [200, 201.3, 24, 4], [201.3, 202.75, 48, 4], [202.75, 203.7, 20, 10], [203.7, 206.6, 40, 5], [206.6, 210, 8, 5]], copertina: { t: 154, testo: 'Fino al|confine|dell’infinito', sposta: [0.44, 0], buio: 0, grado: 'brightness(1.16) contrast(1.05) saturate(1.12)' },
    voci: [['1gs3d87q9u5', 4.8], ['wjj385ne28', 13.2], ['1ph966wuuyy', 25.8], ['xvqb0m6sns', 39.5], ['f7ykws5vt0', 47.5], ['j5mrffus0o', 67], ['26xx6l24ad2', 80.5], ['279585e0duk', 84.1], ['1mrb4eo4uge', 97.5], ['1gh0vidsght', 107.3], ['4wkcnf4p2i', 114.5], ['k3qx0qgztf', 120.9], ['20kmyx76rkf', 134], ['29v0tvicslf', 150.5], ['1x7ywiv1n8p', 153.9], ['u8cnd0nov8', 167], ['1dhrxjqzqs3', 174.5], ['3l3xh8cfgc', 182.5], ['v2x8tcjx6f', 189.7], ['8h794d1f07', 199]].map(([k, a]) => ({ k, a })),
    conta: [[5.4, 24.4], [25.4, 30.6, 'Dal Sole a casa la luce ci mette', '8 minuti'], [33.2, 38.4], [39.4, 45, 'Da Nettuno a casa la luce ci mette', '4 ore'], [46, 49.6], ['Proxima Centauri', 57.4, 'Da Proxima Centauri a casa la luce ci mette', '4 anni'], [58, 68.6], ['del suo centro', 75.6, 'Dal centro della Via Lattea a casa la luce ci mette', '26.000 anni'], [76.2, 79.9], ['Andromeda e', 89.4, 'Da Andromeda a casa la luce ci mette', '2,5 milioni di anni'], [90, 'abbia mai viaggiato.'],
      ['Questo è', 165, 'Da qui nessuna luce', 'è mai arrivata'], ['Oltre l’orizzonte', 193, 'Da qui in poi', 'ipotesi', true], [195.5, 206.9]].map(([da, a, sopra = 'Da qui a casa la luce ci mette', testo, oro]) => ({ da, a, sopra, testo, oro })),
    nomi: [
      { chi: 'moon', nome: 'Luna', sotto: 'il lato che da casa non si vede', da: 19, a: 22.2 }, { chi: 'sun', nome: 'Sole', da: 25.2, a: 30.8, oro: 'La luce del Sole', raggio: 60 }, { chi: 'earth', nome: 'Terra', da: 26, a: 30.8, punto: true, lungi: 90, px: 35 }, { chi: 'saturn', nome: 'Saturno', sotto: 'come lo vide la sonda Cassini', da: 35, a: 37.7, per: 2.35 },
      ...[['jupiter', 'Giove'], ['saturn', 'Saturno'], ['uranus', 'Urano']].map(([chi, nome]) => ({ chi, nome, da: 40, a: 45, punto: true, lungi: 70, px: 35 })), { chi: 'neptune', nome: 'Nettuno', da: 40, a: 45.4, punto: true, oro: 'Nettuno,', lungi: 70 },
      { chi: 'sun', nome: 'Sole', da: 49, a: 57.4, anello: 12 }, { chi: 's:64547', nome: 'Proxima Centauri', da: 'Proxima Centauri', a: 57.4, anello: 12, oro: 'Proxima Centauri' },
      { chi: 'sun', nome: 'noi', da: 66, a: 79, anello: 12 }, { chi: 'milkyway', nome: 'Via Lattea', da: 80, a: 89.4, raggio: 34 }, { chi: 'm31', nome: 'Andromeda', da: 'Andromeda e', a: 88.4, oro: 'Andromeda e', km: 4.9e17 },
      { chi: 'sun', nome: 'noi', da: 98.5, a: 129.5, anello: 13 }, { chi: 'sun', nome: 'tutto ciò che hai visto finora', da: 'Quel puntino', a: 181.5, anello: 64, forte: true },
    ],
    cerchi: [{ chi: 'laniakea', km: 2.47e21, nome: 'Laniakea', da: 'Laniakea, cielo', a: 112.5 }],
    // la luce che torna a casa: dalla Luna ci mette 1,3 secondi anche qui, in tempo vero
    fili: [{ da: 'moon', a: 'earth', t0: 20.3, t1: 21.58, fine: 21.9 }, { da: 'sun', a: 'earth', t0: 26.6, t1: 29.4, fine: 30.2 }, { da: 'neptune', a: 'earth', t0: 'Nettuno,', t1: 43.6, fine: 44.4 }, { da: 's:64547', a: 'sun', t0: 'Proxima Centauri', t1: 56.4, fine: 57 }, { da: 'milkyway', a: 'sun', t0: 'del suo centro', t1: 74.4, fine: 75.2 }, { da: 'm31', a: 'milkyway', t0: 'Andromeda e', t1: 87.4, fine: 88.4 }],
    scena: linea({ ora: '2027-02-11T14:44:00Z', svolta: 193.5, nubi: 460000, accanto: 1.6e18, sfiora: { L: ['moon', 'earth', 4600, 12], S: ['saturn', 'sun', 2.6e5, 10] },
      rotta: [[0, 1.72e4], [5, 1.9e4], [11, 2.3e4], ['Allontaniamoci,', 3.1e4], ['fino a quando.', 1.7e5], [17, 'L', -9000], [17.7, 'L', 2200], [18.5, 'L', 5200], [19.5, 'L', 1.05e4], [20.7, 'L', 2.4e4], [21.9, 'L', 7.5e4], [22.9, 'L', 3.4e5], [23.9, 4.5e6], [24.9, 6e7], ['La luce del', 1.35e8], ['otto minuti', 1.9e8], [29.3, 2.6e8], [30.6, 7.5e8], [32, 'S', -7e5], [32.8, 'S', 4e4], [33.6, 'S', 2.1e5], [34.9, 'S', 3.9e5], [36.4, 'S', 8.5e5], [37.4, 'S', 2.6e6], [38.4, 'S', 3e7], [39.5, 2e9], ['Nettuno,', 9.5e9], ['quattro ore fa.', 1.35e10],
        ['Le stelle', 1.1e13], ['quattro anni', 4e13], ['non lo sapremmo.', 1.5e14], ['La Via Lattea.', 5.5e17], ['le grotte.', 1.15e18], ['Andromeda e', 2.58e19], ['utensili.', 3.06e19], ['Laniakea, cielo', 2.8e21], ['sul bordo.', 7.4e21], ['Ogni punto', 1.3e22], ['abbia preso.', 4e22], ['Più rosso,', 7e22], ['mai viaggiato.', BORDO], ['Questo è', 7e23], ['del proprio.', 1.5e24], ['Oltre l’orizzonte', 3e24], ['tratteggiati.', 1.05e25], ['Quel puntino', 1.35e25], ['visto finora.', 2.4e25], ['Forse il', 5e25], ['un’altra.', 9.5e25],
        [193, 1e26], [196.5, 1.4e24], [200, 6e19], [201.9, 9e17], [204.1, 3e10], [205.9, 1.1e6], ['è questo.', 2.3e4], [218, 1.8e4]],
      giri: [[0, 'A'], [11.5, 'A'], [17.3, 'L'], [21.6, 'L'], [27, 'E', 26, 24], [29, 'E', 20, 22], [32.6, 'S'], [36.8, 'S'], [47, 'A'], ['La Via Lattea.', 'A', 0, -9], ['Andromeda e', 'P'], ['utensili.', 'P'], ['sul bordo.', 60, 25], ['abbia preso.', 48, 30], ['mai viaggiato.', 38, 22], ['del proprio.', 30, 16], ['visto finora.', 18, 20], ['un’altra.', 5, 18], [200.5, 'A', -14, 6], [204.5, 'A'], [218, 'A', 2, -1]],
      sposta: [[0, 0.42, 0], [5, 0.38, 0], [12.2, 0.1, 0], [16.6, -0.42, 0.22], [20.5, -0.36, 0.18], [24, 0, 0], [30.6, 0, 0], [33, -0.5, 0.2], [36, -0.38, 0.14], [39.5, 0, 0], [218, 0, 0]],
      orbite: [[0, 0], [24.2, 0], [26.2, 1], [30.8, 1], [32, 0], [37, 0], [39.8, 1], [204.3, 1], [205.5, 0], [218, 0]],
      andata: [['earth'], ['sun', 0.25 * AU, 1.6 * AU], ['milkyway', 1.5e17, 1.8e18], ['laniakea', 1e21, 5.5e21], ['universe', 8e21, 5e22], ['oltre', 3e24, 1.6e25], ['multiverso', 2.8e25, 9e25]], ritorno: [['earth'], ['sun', 0.6 * AU, 8 * AU], ['milkyway', 1.5e17, 1.8e18], ['multiverso', 4e18, 1e20]] }) },
];
