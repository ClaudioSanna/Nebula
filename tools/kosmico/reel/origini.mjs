// «Come è nato l'universo»: un racconto unico, in orizzontale, per il canale YouTube. Un capitolo per copione; qui l'apertura, che fa anche da trailer (`origini-trailer`)
// e, in verticale, da trailer per Instagram, Facebook e gli Short (`origini-verticale`: stessa voce e stessa musica, inquadrature e scritte rifatte per lo schermo alto).
// La voce è registrata apposta e non sta nell'app: tools/kosmico/reel/voce/ (i file e i testi). Note, scaletta e testo: docs/kosmico-youtube.md
// Un capitolo può mettere in fila più riprese con una dissolvenza incrociata: quelle a Monte d'Accoddi (ognuna dice dov'è la camera, dove guarda e che ora è, secondo per secondo)
// e poi il volo nello spazio, che è lo stesso del film (`linea` in lunghi.mjs).
import { linea, Largo, BORDO, quanto, luce } from './lunghi.mjs';
import { Testi, W, H, lunga, scrivi } from './testi.mjs';
const ORO = '#e8c46a', BIANCO = '#f6f4ee', NERO = '#03040a', DEG = Math.PI / 180, AU = 1.495978707e8;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
// si cammina a passo uguale e ci si ferma piano: fino a `c` la velocità è costante, poi cala fino a zero senza scatti
const arriva = (u, c = 0.7) => { u = clamp(u, 0, 1); const v = 2 / (1 + c); return u < c ? v * u : 1 - v / (2 * (1 - c)) * (1 - u) ** 2; };
// da dove si è (p) a che cosa si guarda (g): giro e alzo come li vuole l'altare (0 = nord, +x = est)
const verso = (p, g) => { const dx = g[0] - p[0], dy = g[1] - p[1], dz = g[2] - p[2]; return [Math.atan2(dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))]; };
const giro = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// un momento: un secondo, una parola di Rigel (quando comincia a dirla; con «>» davanti, quando ha finito), oppure [momento, secondi in più o in meno]
const momento = (quando) => (z) => { const [s, piu = 0] = Array.isArray(z) ? z : [z]; return (typeof s === 'string' && s[0] === '>' ? quando(s.slice(1), 1) : quando(s)) + piu; };

// ------------------------------------------------------------------------------------------- le riprese
// riprese: [{ da, a, stato(u, K) }]: `da` e `a` sono momenti (vedi sopra); u va da 0 a 1 dentro la ripresa.
// Lo stato: { p: dove sta la camera, a e b: giro e alzo, fov, ora, st: stagione, scia: ore di scia dietro le stelle, corre: le nuvole corrono }.
// Una ripresa comincia prima che la precedente finisca: in quel tratto si disegnano tutte e due e si sfumano. `parte`: da quando si vede lo spazio; l'ultima ripresa dell'altare finisce `sf` secondi dopo.
// Ogni stato dipende solo dal secondo: così i pezzi girati in parallelo combaciano.
// `soloNoi`: oltre una certa distanza l'app disegna anche gli altri universi dell'ipotesi; dove non c'entrano si spengono. `basso`: { fino, forza } = finché è giorno l'immagine si scurisce verso il fondo, dove in verticale stanno i sottotitoli (sulle pietre al sole non si leggevano)
const racconto = ({ epoca = 'grande', riprese, parte, sf = 2, spazio, buio = 2.4, soloNoi = false, basso = null }) => (K0) => {
  const f = momento(K0.quando), tempi = (P) => P.map(([s, ...v]) => [f(s), ...v]), L = linea({ ...spazio, rotta: tempi(spazio.rotta), giri: tempi(spazio.giri), sposta: tempi(spazio.sposta), orbite: tempi(spazio.orbite) })(); let R, T0, T1, tela, x;
  const altare = (K, st, dt) => {
    const a = K.app, al = a.altare, s = al.s; if (!al._sotto) al.monta(); al.attivo = true;
    al.v = { tipo: 'guarda', p: st.p, a: st.a, b: st.b, fov: st.fov, z: 1, vy: 0, vp: 0 }; al.volo = al.tm = al.annoV = null; al.corre = false; al.quieto = 0; al.m = st.scia ? K.mScia : K.mFermo; al.scia0 = st.scia || 0; s.corre = !!st.corre;
    al._ora(st.ora, st.st ?? 35); s.u.uScia.value = (st.scia || 0) * 15 * DEG; a.step(dt);      // la scia si scrive ogni volta: nella dissolvenza le due riprese si alternano, e una non deve prendere quella dell'altra
  };
  const cielo = (K, dt) => { const al = K.app.altare; if (al._sotto) al.smonta(); al.attivo = false; K.app.step(dt); };
  return {
    corsa: (K, t) => (t > T1 ? L.corsa(K, t) : 0),
    prepara: async (K) => {
      const a = K.app, al = a.altare; await L.prepara(K);
      T0 = f(parte); T1 = T0 + sf; R = riprese.map((r) => ({ ...r, da: f(r.da), a: r.a === undefined ? T1 : f(r.a) })); K.parte = T0; tela = Object.assign(document.createElement('canvas'), { width: W, height: H }); x = tela.getContext('2d', { alpha: false });
      if (K.soloTesti) return;      // nel montaggio servono solo le scritte: l'altare non si apre nemmeno
      if (soloNoi) { const c = a.cosmos, agg = c.update.bind(c); c.update = (...z) => { const v = agg(...z); if (c.bub) c.bub.visible = false; return v; }; }
      a.paused = false; al.cfg.voce = false; await al.apri([epoca, 'lattea']); for (let i = 0; i < 400 && !al.pronto; i++) await new Promise((y) => setTimeout(y, 100)); a.paused = true; clearTimeout(al._td); a.rigel.stop();
      al._occupato = true; al.solo = true; al._misura(true); al.volo = null; al.s.stati[epoca].cresci = 1; const M = al.da.MOMENTI[epoca]; K.mFermo = M.find((m) => m.id === 'lattea'); K.mScia = M.find((m) => m.id === 'polo'); K.salita = al._cammino(epoca); document.getElementById('app').style.visibility = 'hidden';
    },
    disegna: (K, t, dt) => {
      const a = K.app; if (K.soloTesti) { if (t >= T0) a.step(dt); return a.R.canvas; }
      if (K.copertina && K.copertina.stato) { altare(K, K.copertina.stato, dt); return a.R.canvas; }      // la copertina ha la sua posa: una ripresa ferma, pensata per starci col titolo accanto
      const V = R.filter((r) => t >= r.da && t <= r.a), fuori = t >= T0; if (!V.length || (V.length === 1 && !fuori)) { if (V.length) altare(K, V[0].stato(clamp((t - V[0].da) / (V[0].a - V[0].da), 0, 1), K), dt); else cielo(K, dt); return a.R.canvas; }
      // due riprese insieme: quella che arriva sta sopra, e si scopre piano
      x.globalAlpha = 1; let prima = true; for (let i = 0; i < V.length; i++) { const r = V[i], w = i ? dolce((t - r.da) / (V[i - 1].a - r.da)) : 1; altare(K, r.stato(clamp((t - r.da) / (r.a - r.da), 0, 1), K), prima ? dt : 1e-4); prima = false; x.globalAlpha = w; x.drawImage(a.R.canvas, 0, 0, W, H); }
      if (fuori) { cielo(K, dt); x.globalAlpha = dolce((t - T0) / sf); x.drawImage(a.R.canvas, 0, 0, W, H); } x.globalAlpha = 1; return tela;
    },
    // si esce dal buio; in fondo al capitolo di prova ci si torna (lo fanno le scritte, che stanno sopra a tutto)
    sopra: (K, c, t) => {
      if (K.copertina) return;
      const o = basso ? basso.forza * (1 - dolce((t - f(basso.fino)) / 1.6)) : 0; if (o > 0) { const y0 = H * 0.54, g = c.createLinearGradient(0, y0, 0, H * 0.75); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(3,4,10,${(o * dolce(i / 8)).toFixed(4)})`); c.save(); c.fillStyle = g; c.fillRect(0, y0, W, H - y0); c.restore(); }
      const b = 1 - dolce(t / buio); if (b <= 0) return; c.save(); c.globalAlpha = b; c.fillStyle = NERO; c.fillRect(0, 0, W, H); c.restore();
    },
  };
};

// ------------------------------------------------------------------------------------------- le scritte
// Come nel film, ma senza la firma in fondo (un capitolo non chiude il racconto) e con le parole da mostrare: `parole` = [{ da, a, greco, sotto: [testo, da che parola] , dove }].
// `quandoTitolo`: [secondi dopo l'ultima parola, secondi prima della fine]. `buioFine`: in quanti secondi si spegne tutto, alla fine.
// `uscita` (solo nel trailer): { sopra, testo, dopo } = sotto al titolo, dopo `dopo` secondi, che cos'è e da quando si vede; e in alto il marchio. Così l'ultima immagine è una locandina.
class Racconto extends Largo {
  constructor(r, q) {
    const f = momento(q.quando); super({ ...r, conta: (r.conta || []).map((z) => ({ ...z, da: f(z.da), a: f(z.a) })) }, q); this.parole = (r.parole || []).map((p) => ({ ...p, da: f(p.da), a: f(p.a), poi: p.sotto.map(([s, z]) => [s, z === undefined ? null : f(z)]) }));
    const [a, b] = r.quandoTitolo; this.col = Object.create(this, { r: { value: { ...r, quandoTitolo: [q.fineVoce + a, q.D - b] } } }); this.pronto = Promise.all([this.pronto, document.fonts.load(`700 100px Manrope`, 'κόσμος')]);
  }
  disegna(t, K) {
    const { x, r, q } = this, V = K && K.app.view; x.clearRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    if (V && K.parte !== undefined && t >= K.parte) { this._nomi(t, K, V, 1); this._conta(t, K, V, 1); } this._parole(t); this._titolo.call(this.col, t);
    const b = r.buioFine ? dolce((t - (q.D - r.buioFine - 0.15)) / r.buioFine) : 0; if (b > 0) { x.globalAlpha = b; x.shadowBlur = 0; x.fillStyle = NERO; x.fillRect(0, 0, W, H); } x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px';
  }
  // il titolo del racconto: come nel film, con la seconda riga abbastanza grande da leggersi anche sul telefono
  _titolo(t) {
    const { x, r } = this, [t0, t1] = r.quandoTitolo, a = dolce((t - t0) / 1.1) * (1 - dolce((t - t1) / 0.8)); if (a <= 0) return; const [X, Y] = r.doveTitolo || [120, 500], R = r.titolo.split('|'), px = r.corpo || 132, lh = px * 1.08; this._f(700, px, -px * 0.024); const l = Math.max(...R.map((z) => lunga(x, z, px)));
    this._macchia(X + l / 2, Y + (R.length - 1) * lh / 2, l * 0.95, 340, 0.5 * a); this._f(700, px, -px * 0.024); this._ombra(26, 0.7); x.fillStyle = BIANCO; x.globalAlpha = a; R.forEach((z, i) => scrivi(x, z, X, Y + i * lh, px)); const y = Y + (R.length - 1) * lh + 50; x.fillStyle = ORO; x.shadowBlur = 0; x.fillRect(X + 4, y, (l - 8) * dolce((t - t0 - 0.4) / 1.6), 4);
    if (r.sottotitolo) { this._f(500, 50, 0); this._ombra(16, 0.8); x.globalAlpha = 0.92 * a * dolce((t - t0 - 1.1) / 0.9); x.fillStyle = BIANCO; x.fillText(r.sottotitolo, X + 4, y + 78); }
    const u = r.uscita, b = u ? a * dolce((t - t0 - u.dopo) / 0.9) : 0; if (b <= 0) return;
    this._f(600, 32, 7); this._ombra(14, 0.85); x.globalAlpha = 0.86 * b; x.fillStyle = BIANCO; x.fillText(u.sopra.toUpperCase(), X + 4, y + 200); this._f(700, 58, -0.6); x.globalAlpha = b; x.fillStyle = ORO; x.fillText(u.testo, X + 2, y + 270);
    x.shadowBlur = 0; x.drawImage(this.logo, X, 84, 76, 76); this._f(700, 50, -1); this._ombra(14, 0.85); x.fillStyle = BIANCO; x.fillText('Kosmico', X + 96, 140);
  }
  // una parola antica, grande, e sotto come si legge e che cosa vuol dire: il significato arriva quando Rigel lo dice
  _parole(t) {
    const { x } = this; for (const p of this.parole) {
      const a = dolce((t - p.da) / 0.8) * (1 - dolce((t - p.a) / 0.9)); if (a <= 0) continue; const [X, Y] = p.dove || [150, 420], px = p.corpo || 170; this._f(700, px, -px * 0.01); const l = x.measureText(p.greco).width;
      this._macchia(X + l / 2, Y - px * 0.1, l * 0.95, px * 1.7, 0.62 * a); this._f(700, px, -px * 0.01); this._ombra(24, 0.75); x.globalAlpha = a; x.fillStyle = ORO; x.fillText(p.greco, X, Y);
      this._f(500, 50, 0); this._ombra(14, 0.85); let cx = X + 6; for (const [s, z] of p.poi) { x.globalAlpha = a * (z === null ? 0.92 : dolce((t - z) / 0.7)); x.fillStyle = z === null ? BIANCO : ORO; x.fillText(s, cx, Y + 84); cx += x.measureText(s).width; }
    }
  }
}

// In verticale le scritte sono quelle dei reel (`Testi`): la riga in alto, il titolo all'inizio, i sottotitoli dentro l'immagine, con la parola che si accende quando Rigel la dice.
// In più: la parola antica e il contatore, che qui stanno in alto perché in basso ci sono i sottotitoli; e al posto della firma la locandina, in colonna, con la prima luce in mezzo.
// `velo` scurisce il cielo in alto finché è giorno (`veloFino`), se no sulle nuvole la riga in alto non si legge.
class RaccontoAlto extends Testi {
  constructor(r, q) {
    super(r, q); const f = momento(q.quando); this.base = r; this.conta = (r.conta || []).map((z) => ({ ...z, da: f(z.da), a: f(z.a) })); this.parole = (r.parole || []).map((p) => ({ ...p, da: f(p.da), a: f(p.a), poi: p.sotto.map(([s, z]) => [s, z === undefined ? null : f(z)]) }));
    this.tt = q.fineVoce + r.quandoTitolo[0]; this.giorno = r.veloFino === undefined ? 1e9 : f(r.veloFino); this.pronto = Promise.all([this.pronto, document.fonts.load(`700 100px Manrope`, 'κόσμος')]);
  }
  disegna(t, K) {
    this.r = { ...this.base, velo: (this.base.velo || 0) * (1 - dolce((t - this.giorno + 2) / 2)) }; super.disegna(t); const { x, r, q } = this, V = K && K.app.view; x.textAlign = 'left';
    if (V && K.parte !== undefined && t >= K.parte) this._conta(t, K, V); this._parole(t);
    const b = r.buioFine ? dolce((t - (q.D - r.buioFine - 0.15)) / r.buioFine) : 0; if (b > 0) { x.globalAlpha = b; x.shadowBlur = 0; x.fillStyle = NERO; x.fillRect(0, 0, W, H); } x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px';
  }
  _conta(t, K, V) {
    const { x } = this, T = K.app.find('earth'), km = Math.max(0, Math.hypot(...V.cam.map((c, j) => c - T.dpos[j])) - T.drad); for (const z of this.conta) {
      const a = dolce((t - z.da) / 0.7) * (1 - dolce((t - z.a) / 0.5)); if (a <= 0) continue; const X = 72, g = z.testo || quanto(luce(Math.min(km, BORDO))); this._macchia(X + 330, 452, 900, 290, 0.6 * a); this._ombra(16, 0.85); x.globalAlpha = a * 0.88; this._f(500, 40, 0); x.fillStyle = BIANCO; x.fillText(z.sopra, X, 416);
      let px = 86; for (;;) { this._f(700, px, -px * 0.02); if (px < 50 || x.measureText(g).width <= W - 2 * X) break; px -= 2; } x.globalAlpha = a; x.fillStyle = z.oro ? ORO : BIANCO; x.fillText(g, X - 3, 512);
    }
  }
  _parole(t) {
    const { x } = this; for (const p of this.parole) {
      const a = dolce((t - p.da) / 0.8) * (1 - dolce((t - p.a) / 0.9)); if (a <= 0) continue; const [X, Y] = p.dove, px = p.corpo || 176; this._f(700, px, -px * 0.01); const l = x.measureText(p.greco).width;
      this._macchia(X + l / 2, Y - px * 0.1, l * 0.95, px * 1.7, 0.62 * a); this._f(700, px, -px * 0.01); this._ombra(24, 0.75); x.globalAlpha = a; x.fillStyle = ORO; x.fillText(p.greco, X, Y);
      this._f(500, 52, 0); this._ombra(14, 0.85); let cx = X + 6; for (const [s, z] of p.poi) { x.globalAlpha = a * (z === null ? 0.92 : dolce((t - z) / 0.7)); x.fillStyle = z === null ? BIANCO : ORO; x.fillText(s, cx, Y + 88); cx += x.measureText(s).width; }
    }
  }
  // la locandina. t: secondi dalla firma, che qui non c'è: l'immagine resta, e le scritte le si mettono sopra e sotto
  _firma(t) {
    const { x, r, q } = this, s = t + q.firma - this.tt, a = dolce(s / 1.1); if (a <= 0) return; const X = 72, R = r.titolo.split('|'), px = 126, lh = px * 1.07, Y = 540; x.textAlign = 'left';
    x.globalAlpha = a; x.shadowBlur = 0; x.drawImage(this.logo.b, X, 298, 76, 76); this._f(700, 58, -1.2); this._ombra(14, 0.85); x.fillStyle = BIANCO; x.fillText('Kosmico', X + 94, 356);
    this._f(700, px, -px * 0.024); const l = Math.max(...R.map((z) => lunga(x, z, px))); this._ombra(26, 0.7); R.forEach((z, i) => scrivi(x, z, X, Y + i * lh, px)); const y = Y + (R.length - 1) * lh + 52; x.fillStyle = ORO; x.shadowBlur = 0; x.fillRect(X + 4, y, (l - 8) * dolce((s - 0.4) / 1.6), 5);
    if (r.sottotitolo) { this._f(500, 50, 0); this._ombra(16, 0.8); x.globalAlpha = 0.92 * a * dolce((s - 1.1) / 0.9); x.fillStyle = BIANCO; x.fillText(r.sottotitolo, X + 4, y + 82); }
    const u = r.uscita, b = u ? a * dolce((s - u.dopo) / 0.9) : 0; if (b <= 0) return; this._f(600, 34, 7); this._ombra(14, 0.85); x.globalAlpha = 0.86 * b; x.fillStyle = BIANCO; x.fillText(u.sopra.toUpperCase(), X + 4, 1392);
    let p2 = 66; for (;;) { this._f(700, p2, -0.6); if (p2 < 44 || x.measureText(u.testo).width <= W - 2 * X) break; p2 -= 2; } x.globalAlpha = b; x.fillStyle = ORO; x.fillText(u.testo, X + 2, 1468);
  }
}
RaccontoAlto.prototype._macchia = Largo.prototype._macchia;

// ------------------------------------------------------------------------------------------- i capitoli
// 1 · L'apertura. Si sale la rampa del grande altare mentre il Sole va giù; poi la Via Lattea sopra le pietre; poi la notte che gira attorno al polo di allora (Thuban), ed è lì che Rigel dice «kósmos».
// Da «Da allora» si lascia la Terra, e si arriva alla prima luce: il punto più lontano che si possa guardare. Lì compare il titolo.
const SU = [1.9, 11.2, -16];      // in cima alla scala: dove guarda chi sale (come nell'app)
// In verticale (`alto`) lo schermo è stretto, e l'altare allarga da solo la vista in altezza. Le riprese sono le stesse, ma si mira in un altro modo: in basso ci sono i sottotitoli, e quello che conta deve restare sopra
const salita = (alto) => (u, K) => {      // dalla metà della rampa alla cima, a passo d'uomo; sugli ultimi gradini ci si volta verso il tramonto e si alza lo sguardo (prima che il tempio riempia l'immagine). Si arriva quando il Sole tocca l'orizzonte. In verticale lo sguardo resta dritto: il Sole a sinistra, il focolare a destra, e il fuoco sopra i sottotitoli invece che dietro
  const C = K.salita, s = lerp(0.5, 1, arriva(u / 0.8)), i = s * (C.P.length - 1), j = Math.min(C.P.length - 2, i | 0), p = C.P[j].map((v, k) => lerp(v, C.P[j + 1][k], i - j)); p[1] += 1.62;
  const [a0, b0] = verso(p, SU), k = dolce((s - 0.8) / 0.17); return { p, a: a0 + giro((alto ? -92 : -74) * DEG - a0) * k, b: lerp(b0, (alto ? -1 : 14) * DEG, k), fov: alto ? 66 : 60, ora: lerp(18.25, 18.98, dolce(u / 0.8)) + 0.5 * dolce((u - 0.75) / 0.25) };
};
const lattea = (alto) => (u) => {      // da nord, in basso: l'altare contro la Via Lattea. Si avanza di qualche passo, e il cielo si muove appena. In verticale si mira un poco a sinistra dell'altare, dove la Via Lattea sale
  const p = [1.2 + 2.5 * u, 1.9 + 0.5 * u, -66 + 7 * u], [a, b] = verso(p, alto ? [8, 26 + 3 * u, 0] : [0, 27 + 3 * u, 0]); return { p, a, b, fov: 72, ora: 22.75 + 0.3 * u };
};
const polo = (alto) => (u) => {      // da sud, ai piedi della rampa: cinque ore di cielo in diciotto secondi, e le stelle lasciano la scia attorno al polo. Da lì il polo sta proprio sopra il tempio (l'altare non è allineato al nord: è il punto di vista dell'app). In verticale si guarda lungo la stessa linea, ma da più indietro e più in basso: il tempio sopra i sottotitoli, e il polo a un terzo dello schermo
  const p = alto ? [17.2 - 1.2 * u, 1.7, 55.6 - 5 * u] : [15.2 - 3 * u, 1.7, 47 - 4 * u], [a, b] = verso(p, alto ? [0.2, 31 + 3 * dolce((u - 0.55) / 0.45), -18] : [0.2, 38 + 7 * dolce((u - 0.55) / 0.45), -18]), h = 5.4 * u; return { p, a, b, fov: alto ? 84 : 72, ora: 21 + h, scia: Math.min(9, h), corre: true };
};
// La copertina del trailer: la notte che gira sopra il tempio, a destra; a sinistra resta il cielo per il titolo. Si guarda dalla linea del polo, girati di una ventina di gradi a sinistra
const POSA = (() => { const p = [15.2, 1.7, 47], [a, b] = verso(p, [0.2, 30, -18]); return { p, a: a - 23 * DEG, b, fov: 60, ora: 26.4, scia: 5.4, corre: true }; })();
const T = { via: ['Da allora', -1.3], luna: 'La luce ci', sole: 'arrivare:', stelle: '>guardiamo indietro.', galassia: 'Proviamo', fine: '>lontano possibile.' };
// La stessa apertura in due vesti. Come capitolo: dopo il titolo si spegne, e il racconto continua. Come trailer: si entra un secondo prima, e in fondo il titolo resta con «Il documentario» e la data, come una locandina.
// Quasi tutti i tempi sono parole di Rigel, e seguono la voce da soli; quelli scritti in secondi (`scie`, e la musica in colonna.mjs) si spostano con `via`.
// `alto`: il trailer in verticale. Voce, musica e durata sono le stesse; cambiano le scritte e, nello spazio, le distanze: lo schermo è stretto, e per far stare intera la Terra, la Galassia o la prima luce bisogna guardarle da più lontano.
const apertura = (trailer, alto = false) => {
  const via = trailer ? 1 : 0, fin = trailer ? 14.2 : 11.4;      // `fin`: quanto dura il video dopo l'ultima parola (coda + chiusa)
  return { id: alto ? 'origini-verticale' : trailer ? 'origini-trailer' : 'origini-1', largo: !alto, testi: alto ? RaccontoAlto : Racconto, colonna: trailer ? 'origini-trailer' : 'origini-1', missaggio: { pause: 8, cala: 13, scende: 1, sale: 1.3, dopo: 0.1 }, livelli: { orbits: true }, coda: 1, chiusa: fin - 1, buioFine: 1.3,
    titolo: 'Come è nato|l’universo', sottotitolo: 'e come potrebbe finire', quandoTitolo: [4.6, trailer ? 0 : 1.9], doveTitolo: trailer ? [120, 470] : [120, 500], uscita: trailer ? { sopra: 'Il documentario', testo: 'Dal 24 gennaio su YouTube', dopo: 2.6 } : null,
    ...(alto ? { rubrica: 'Il documentario', nota: 'dal 24 gennaio su YouTube', titoloFine: 4.4, velo: 0.55, veloFino: ['Forse quello', 1.9], oro: ['da dove viene tutto questo?', 'kósmos'] } : {}),
    copertina: trailer && !alto ? { t: 2, testo: 'Come è nato|l’universo', sopra: 'Trailer', px: 176, dove: [96, 420], stato: POSA } : null,
    voci: [['1d8eha8zo13', 3], ['2dgfxif6ya2', 16], ['1o8m29r4cvb', 30.6], ['z3ixieazcd', 48], ['2dchw2dz486', 59.8]].map(([k, a]) => ({ k, a: a - via })),
    parole: [{ da: 'kósmos', a: ['>dire ordine.', 1.5], greco: 'κόσμος', sotto: [['kósmos'], ['  ·  ordine', 'ordine.']], dove: alto ? [72, 470] : [150, 430] }],
    conta: [[[T.luna, 0.2], [T.fine, 2.7]], [[T.fine, 2.7], [T.fine, 4.1], 'Da qui a casa la luce ci mette', '13,8 miliardi di anni', true]].map(([da, a, sopra = 'Da qui a casa la luce ci mette', testo, oro]) => ({ da, a, sopra, testo, oro })),
    scie: [[52.6 - via, 66.6 - via, 16, 5]],      // dove si corre i fotogrammi sono mossi, come in una cinepresa: da quando si lascia la Terra a quando si arriva alla prima luce
    scena: racconto({ parte: T.via, sf: 2.2, buio: trailer ? 1.3 : 2.4, soloNoi: alto, basso: alto ? { fino: ['Forse quello', 0.4], forza: 0.56 } : null,
      riprese: [{ da: 0, a: ['Forse quello', 1.9], stato: salita(alto) }, { da: ['Forse quello', -0.3], a: ['I Greci', 1.3], stato: lattea(alto) }, { da: ['I Greci', -0.7], stato: polo(alto) }],
      spazio: { ora: '2027-02-11T14:44:00Z', nubi: 460000 - 250 * (47 - via), accanto: 1.6e18,
        // ci si allontana a passo quasi costante, una potenza di dieci e mezza al secondo (come nel ritorno del film); ci si ferma un attimo sulla Via Lattea, e si corre dove non c'è niente da vedere
        rotta: [[0, alto ? 3.5e4 : 1.72e4], [T.via, alto ? 3.5e4 : 1.72e4], ['Da allora', alto ? 3.6e4 : 1.78e4], [T.luna, alto ? 6e4 : 3.2e4], [[T.luna, 1.3], 8e5], [[T.luna, 2.6], 8e7], [[T.luna, 3.9], 8e9], [[T.luna, 5.3], 1e12], [T.stelle, 8e13],
          [[T.fine, -4], alto ? 4e16 : 3e16], [[T.fine, -3.2], alto ? 1.7e18 : 5e17], [[T.fine, -2.3], alto ? 3.5e18 : 1.2e18], [[T.fine, -1.4], alto ? 1e20 : 6e19], [[T.fine, -0.7], 2e21], [T.fine, 2.5e22], [[T.fine, 1.3], 2e23], [[T.fine, 2.6], BORDO], [[T.fine, 4.5], alto ? 3.4e24 : 1.2e24], [[T.fine, fin], alto ? 4.1e24 : 1.5e24]],
        giri: [[0, 'A'], [[T.fine, -4], 'A'], [[T.fine, -3.2], 'A', 0, -9], [[T.fine, -1.6], 'P'], [[T.fine, -0.5], 60, 25], [[T.fine, 2.6], 38, 22], [[T.fine, fin], 30, 16]],
        sposta: alto ? [[0, 0, 0], [[T.fine, 1.9], 0, 0], [[T.fine, 4.5], 0, -0.135], [[T.fine, fin], 0, -0.135]] : [[0, 0.16, 0], [T.luna, 0.16, 0], [[T.luna, 2.6], 0, 0], [[T.fine, 1.9], 0, 0], [[T.fine, 4.5], 0.46, 0], [[T.fine, fin], 0.47, 0]],      // in fondo la prima luce si mette a destra, e a sinistra c'è posto per il titolo; in verticale scende un poco, fra il titolo e la data
        orbite: [[0, 0], [[T.luna, 1.6], 0], [[T.luna, 2.6], 1], [[T.luna, 4.3], 1], [[T.luna, 5.3], 0], [[T.fine, fin], 0]],
        andata: [['earth'], ['sun', 0.25 * AU, 1.6 * AU], ['milkyway', 1.5e17, 1.8e18], ['laniakea', 1e21, 5.5e21], ['universe', 8e21, 5e22]] } }) };
};
export const ORIGINI = [apertura(false), apertura(true), apertura(true, true)];
