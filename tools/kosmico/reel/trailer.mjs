// Il trailer di un film lungo, in verticale: la stessa strada del film, ma di corsa. Si gira una volta e si monta due: per Instagram («è su YouTube») e, con --youtube, per gli Short («è qui, sul canale»).
// In mezzo Rigel tace e, al posto del titolo, gira un contagiri: dove siamo, e quanto ci mette la luce a tornare a casa. Nella chiusa c'è la copertina del film, così su YouTube la si riconosce: `foto` è un file della cartella dei video (la fa `gira.cjs copertina bordo --largo`)
import { Testi, W, H, scrivi } from './testi.mjs';
import { Largo, linea, posto, quanto, luce, BORDO } from './lunghi.mjs';
const ORO = '#e8c46a', BIANCO = '#f6f4ee', clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// il centro della Sardegna: l'altare è nell'angolo a nord-ovest, da lì 82 km a sud e 51 a est
export const isola = (app) => { const A = app.find('accoddi').dpos, T = app.find('earth').dpos, u = A.map((c, i) => c - T[i]), r = Math.hypot(...u), [x, y, z] = u.map((c) => c / r), h = Math.hypot(x, y), est = [-y / h, x / h, 0], nord = [-z * x / h, -z * y / h, h]; return A.map((c, i) => c - 82 * nord[i] + 51 * est[i]); };

class Trailer extends Testi {
  constructor(r, q) { super(r, q); this.foto = new Image(); this.pronto = Promise.all([this.pronto, new Promise((si, no) => { this.foto.onload = si; this.foto.onerror = () => no(new Error('manca la copertina: ' + r.foto)); this.foto.src = '/__reel/fuori/' + r.foto; })]); }
  disegna(t, K) {
    if (this.invito && this.r.short) this.r = { ...this.r, ...this.r.short, short: null };      // montato per gli Short: altre parole
    super.disegna(t); const { x, q } = this, V = K && K.app.view, via = 1 - dolce((t - q.firma) / 0.3); if (V && via > 0) { this._casa(t, K, V, via); this._contagiri(t, K, V, via); this._puntino(t, K, V, via); } x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px'; x.textAlign = 'left';
  }
  // da dove si parte: un cerchio attorno all'isola
  _casa(t, K, V, via) {
    const { x, r } = this, [t0, t1, nome] = r.casa, a = dolce((t - t0) / 0.4) * (1 - dolce((t - t1) / 0.4)) * via, p = a > 0 && posto(V, isola(K.app)); if (!p) return; const R = 40 + 26 * (1 - dolce((t - t0) / 0.6));
    x.globalAlpha = a; this._ombra(12, 0.9); x.strokeStyle = ORO; x.lineWidth = 4; x.beginPath(); x.arc(p.X, p.Y, R, 0, 7); x.stroke(); x.textAlign = 'left'; this._f(700, 44, 0); x.fillStyle = ORO; x.fillText(nome, p.X + R + 16, p.Y + 15);
  }
  _contagiri(t, K, V, via) {
    const { x, r } = this, L = r.luoghi, a = dolce((t - L[0][0]) / 0.3) * (1 - dolce((t - r.contaFine) / 0.3)) * via; if (a <= 0) return; let i = L.length - 1; while (i > 0 && t < L[i][0]) i--;
    const [t0, nome, sopra = 'Da qui a casa la luce ci mette', testo] = L[i], T = K.app.find('earth'), km = Math.max(0, Math.hypot(...V.cam.map((c, j) => c - T.dpos[j])) - T.drad), g = testo || quanto(luce(Math.min(km, BORDO))), e = dolce((t - t0) / 0.18), X = 70;
    this._macchia(X + 330, 470, 900, 340, 0.62 * a); this._ombra(16, 0.85); x.textAlign = 'left'; x.globalAlpha = a * e; this._f(700, 62, -0.8); x.fillStyle = ORO; x.fillText(nome, X + (1 - e) * 26, 396); x.globalAlpha = a * 0.88; this._f(500, 40, 0); x.fillStyle = BIANCO; x.fillText(sopra, X, 464);
    let px = 108; for (;;) { this._f(700, px, -px * 0.02); if (px < 50 || x.measureText(g).width <= 900) break; px -= 2; } x.globalAlpha = a; x.fillText(g, X - 4, 572);
  }
  // un cerchio che si stringe su ciò che la voce chiama «quel puntino»
  _puntino(t, K, V, via) {
    const { x, r } = this, t0 = this.q.quando(r.puntino), a = dolce((t - t0) / 0.35) * via, p = a > 0 && posto(V, K.app.find('sun').dpos); if (!p) return; const R = Math.max(44, 1.2 * BORDO / p.z * V.proj[1] * H / 2);
    x.globalAlpha = a; this._ombra(12, 0.9); x.strokeStyle = ORO; x.lineWidth = 4.5; x.beginPath(); x.arc(p.X, p.Y, R + 190 * (1 - dolce((t - t0) / 0.8)), 0, 7); x.stroke();
  }
  _firma(t, f) {
    const { x, r } = this, a = dolce((t - 0.1) / 0.5), b = dolce((t - 0.4) / 0.45), c = dolce((t - 0.75) / 0.45), l = 900, h = l * 9 / 16, X = (W - l) / 2, Y = 474 + (1 - a) * 46; x.shadowBlur = 0; x.globalAlpha = 0.86 * f; x.fillStyle = '#03040a'; x.fillRect(0, 0, W, H);
    this._f(700, 62, -1.2); const w = x.measureText('Kosmico').width, lo = 78, X0 = (W - lo - 20 - w) / 2; x.globalAlpha = a; x.drawImage(this.logo.b, X0, 344, lo, lo); x.textAlign = 'left'; x.fillStyle = BIANCO; x.fillText('Kosmico', X0 + lo + 20, 405);
    x.save(); x.beginPath(); x.roundRect(X, Y, l, h, 30); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(this.foto, X, Y, l, h); this._f(600, 32, 0); const d = x.measureText(r.dura).width; x.fillStyle = 'rgba(3,4,10,0.82)'; x.beginPath(); x.roundRect(X + l - d - 54, Y + h - 72, d + 28, 48, 9); x.fill(); x.fillStyle = BIANCO; x.fillText(r.dura, X + l - d - 40, Y + h - 37); x.restore(); x.strokeStyle = 'rgba(246,244,238,0.28)'; x.lineWidth = 2; x.beginPath(); x.roundRect(X, Y, l, h, 30); x.stroke();
    x.textAlign = 'center'; x.globalAlpha = b; x.fillStyle = BIANCO; this._f(700, 88, -2); r.chiude.forEach((z, i) => x.fillText(z, W / 2, 1112 + i * 98)); x.globalAlpha = c; x.fillStyle = ORO; this._f(700, 50, 0); scrivi(x, r.dove, W / 2, 1300, 50); x.globalAlpha = 0.86 * c; x.fillStyle = BIANCO; this._f(500, 40, 0); x.fillText(r.riga, W / 2, 1366);
  }
}
Trailer.prototype._macchia = Largo.prototype._macchia;

export const TRAILER = [
  // «Fino al confine dell’infinito»: tre minuti e mezzo in una ventina di secondi. L'ora è quella del film; la Luna e Saturno si sfiorano passandoci sopra, perché lo schermo è stretto e alto
  { id: 'trailer', testi: Trailer, missaggio: { pause: 3 }, foto: 'copertina-bordo.jpg', dura: '3:39', rubrica: 'Nuovo su YouTube', titolo: 'Fino al confine|dell’infinito', titoloFine: 3, rubricaFine: 3, chiude: ['Il viaggio intero', 'è su YouTube'], dove: '@kosmico_app', riga: 'Andata e ritorno in tre minuti e mezzo', short: { rubrica: 'Il trailer', chiude: ['Il viaggio intero', 'è qui, sul canale'], dove: 'Fino al confine dell’infinito' },
    voci: [{ k: 'wjj385ne28', a: 0.35 }, { k: '1dhrxjqzqs3', a: 19.4 }], oro: ['tutto ciò che hai visto'], coda: 0.8, chiusa: 3.9, livelli: { orbits: true }, scie: [[3, 19.6, 32, 5]], casa: [0.1, 2.6, 'Sardegna'], puntino: 'Quel puntino', contaFine: 18.5,
    luoghi: [[3.5, 'Terra'], [4.25, 'Luna'], [6.1, 'Sole'], [7.9, 'Saturno'], [9.9, 'Nettuno'], [10.8, 'Le stelle vicine'], [12, 'Via Lattea'], [13.7, 'Andromeda'], [15, 'Laniakea'], [15.8, 'La rete cosmica'], [17, 'La prima luce']],
    scena: linea({ ora: '2027-02-11T14:44:00Z', nubi: 460000, accanto: 9e17, fasce: 0.5, sfiora: { L: ['moon', 'earth', 3300, 78], S: ['saturn', 'sun', 2.3e5, 74] },
      rotta: [[0, 1.75e4], [1.6, 2.1e4], [3.1, 4.6e4], [4, 'L', -9e4], [4.4, 'L', 2000], [4.8, 'L', 9000], [5.4, 'L', 1.9e4], [5.9, 'L', 7e4], [6.5, 6e6], [7, 1.6e8], [7.6, 8e8], [8, 'S', 1.5e5], [8.35, 'S', 5.6e5], [9.1, 'S', 1.1e6], [9.6, 'S', 5e6], [10, 2.6e9], [10.5, 1.4e10], [11, 5e13], [11.8, 2e16], [12.5, 5.5e17], [13.3, 1.3e18], [14, 2.7e19], [14.5, 3.3e19], [14.9, 1.2e20], [15.5, 2.8e21], [16.2, 1.4e22], [17, 7e22], [18, 4.3e23], [18.7, 7e23], [19.7, 7e24], [21, 1.5e25], [23, 2.4e25], [27.5, 3.4e25]],
      giri: [[0, 'A'], [2.4, 'A'], [4.6, 'L'], [5.8, 'L'], [8.2, 'S'], [9.5, 'S'], [11.2, 'A'], [12.6, 'A', 0, -9], [13.8, 'P'], [14.7, 'P'], [16.2, 60, 25], [18, 38, 22], [23, 24, 18], [27.5, 18, 20]],
      sposta: [[0, 0, 0], [3, 0, 0], [5, 0, -0.06], [18, 0, -0.06], [19.4, 0, 0.04], [27.5, 0, 0.04]], orbite: [[0, 0], [6, 0], [6.8, 1], [7.6, 1], [8.1, 0], [9.3, 0], [9.8, 1], [27.5, 1]],
      andata: [['earth'], ['sun', 0.25 * 1.496e8, 1.6 * 1.496e8], ['milkyway', 1.5e17, 1.8e18], ['laniakea', 1e21, 5.5e21], ['universe', 8e21, 5e22]] }) },
];
