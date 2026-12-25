// Kosmico — l'altare nell'apertura. Scendendo sulla Sardegna, la pianta di Monte d'Accoddi disegnata sulla mappa diventa un luogo vero: sotto la mappa la camera guarda a picco,
// alla stessa scala, con lo stesso centro e lo stesso nord; la carta svanisce, la camera si inclina e le pietre salgono dal disegno mentre il Sole tramonta. Quando il racconto riparte
// si torna a picco e la carta riprende il suo posto, senza che nulla salti. La scena è quella dell'attività «Monte d'Accoddi com'era» (accoddi.js, accoddiscena.js).
// Le pietre si preparano mentre Rigel si presenta. Se non fanno in tempo, o se il telefono è poco potente, resta la mappa con la pianta: l'apertura non aspetta mai.
import { clamp, lerp, smoothstep, DEG } from './util.js';
import { E0 } from './introtesti.js';
import { ASSE } from './accoddipianta.js';
import * as THREE from 'three';

const E_SU = 2.6, E_VIA0 = 2.9, E_VIA1 = 3.2;          // fin qui si sta inclinati; fra queste due scale la carta riprende il suo posto
const ORE = [17.5, 18.8], STAGIONE = 35;               // un pomeriggio di fine aprile: si arriva con la luce d'oro, si riparte dopo il tramonto, con i fuochi accesi
const VISTA = { g: [0, 4, 3], r: [106, 92], fov: 46, giro: [8, 36], alto: [26, 12] };          // attorno a che cosa si gira; da quanto lontano, da quale verso e da quale altezza (all'inizio e alla fine; gli angoli in gradi)
const dolce = (t) => t * t * t * (t * (6 * t - 15) + 10), giro = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class AltareApertura {
  constructor(app) { this.app = app; this.pronto = this.su = false; this.k = this.p = this.vp = this.w = this.scala = 0; this._v = new THREE.Vector3(); }
  get linee() { return this.su && this.k > 0 ? this.k * (1 - smoothstep(0.24, 0.62, this.cresci)) : 0; }          // la pianta resta disegnata sul terreno finché le pietre non la coprono
  get cresci() { const s = this.app.altare.s; return s && s.stati.grande ? s.stati.grande.cresci : 0; }
  // le pietre si mettono in cantiere, a pezzetti così piccoli che il saluto non se ne accorge
  prepara() {
    const al = this.app.altare; this.pronto = this.finito = false; this.k = this.p = this.vp = this.w = 0; if (!al || this.app.R.quality === 'essenziale') return; const giro = this._giro = {}; al.tieni(); al.giusta();
    al.fretta = 4; al.pietre('grande').then(() => this._giro === giro && al.compila()).then(() => { if (this._giro === giro) this.pronto = true; }).catch(() => { /* resta la mappa */ });
  }
  _monta() {
    const al = this.app.altare, s = al.s; this.su = true; this.caldo = 2; this.T = []; this.cen = null; al.monta(); s.dentro = 0; s.vuole = false; s.fuoco = 1; s.corre = false; s.u.uScia.value = 0; s.epoca(-2800); s.luce(ORE[0], STAGIONE); s.mostra('grande', true); s.stati.grande.cresci = 0; s.cambia = false; s._scrivi();
  }
  // «Esplora l'altare»: la scena resta sullo schermo e passa all'attività con il punto di vista di questo istante
  cedi() { const s = this.app.altare.s, c = s.cam; this.su = false; return { p: c.position.toArray(), a: -c.rotation.y, b: c.rotation.x, f: VISTA.fov, g: this._g, cen: [...s.centro], tanK: Math.tan(c.fov * DEG / 2) / Math.tan(VISTA.fov * DEG / 2) }; }
  smonta() { this._giro = null; this.pronto = false; this.finito = true; this.k = this.p = this.vp = this.w = 0; const al = this.app.altare; if (this.su) { this.su = false; al.smonta(); } if (al) al.riponi(); }
  // e: la scala del racconto; ev: quella che si vede; rot, cx, cy, oy: come sta la carta; opaca: la carta copre tutto; saluto: Rigel si sta ancora presentando
  passo(dt, { e, ev, rot, cx, cy, oy, opaca, saluto, m, libera, W, H }) {
    const al = this.app.altare; if (!this.su) { if (!this.finito && this.pronto && opaca && (saluto || e < E0 + 0.2)) this._monta(); else return; }
    if (this.k === 0 && !saluto && Math.min(e, ev) > E_VIA1 + 0.1 || e > 6) { this.smonta(); return; }
    // quanto è inclinata la camera (w) e quanto la ricostruzione ha preso il posto della carta (k). La carta torna solo quando si è di nuovo a picco: le due immagini combaciano sempre
    const v = !saluto && ev < E_SU ? 1 / 5.4 : -1 / lerp(4, 1.3, smoothstep(3, 3.5, ev)); this.vp += (v - this.vp) * (1 - Math.exp(-dt * 3)); this.p += this.vp * dt; if (this.p <= 0 || this.p >= 1) { this.p = clamp(this.p, 0, 1); this.vp = 0; } const w = this.w = dolce(this.p);
    const kT = w > 0.003 ? 1 : 1 - smoothstep(E_VIA0, E_VIA1, ev); this.k = kT > this.k ? Math.min(kT, this.k + dt / 0.9) : Math.max(kT, this.k - dt / 1.1); if (this.caldo > 0) this.caldo--; else if (!this.k) return;
    const s = al.s, R = this.app.R, q = saluto ? 0 : clamp((e - E0) / (2.72 - E0), 0, 1); if (!s.cambia && this.p > 0.1 && s.stati.grande.cresci < 1) s.cambia = true;
    const ora = lerp(ORE[0], ORE[1], q), corre = Math.abs(ora - s.ora) > 1e-4; if (corre) s.luce(ora, STAGIONE); s.continua = corre || s.cambia;
    // lo spazio lasciato libero dalle scritte
    const [x0, y0, x1, y1] = libera, lw = x1 - x0, lh = y1 - y0, qu = Math.max(0.72 * H / lw, H / lh * (lw / lh > 1.1 ? 0.9 : 1)), cT = [(x0 + x1) / W - 1, 1 - (y0 + y1) / H]; if (!this.cen) { this.cen = cT; this.qu = qu; } const f = 1 - Math.exp(-dt * 2); this.qu += (qu - this.qu) * f; for (const i of [0, 1]) this.cen[i] += (cT[i] - this.cen[i]) * f;
    const tan = Math.tan(VISTA.fov * DEG / 2) * this.qu;
    // a picco, come la carta; e inclinata, attorno all'altare
    const c = Math.cos(ASSE * DEG), n = Math.sin(ASSE * DEG), hV = 10 ** Math.min(ev, 4) / (2 * tan), aV = rot - ASSE * DEG, el0 = lerp(...VISTA.alto, q) * DEG; m.op = w > 0 ? clamp(m.op, 2 * DEG - el0, 80 * DEG - el0) : m.op;
    const rT = clamp(lerp(...VISTA.r, q) * 10 ** (0.8 * m.zo), 27, 220), aT = lerp(...VISTA.giro, q) * DEG + m.oy, G = [lerp(-oy * n, VISTA.g[0], w), VISTA.g[1] * w, lerp(-15 - oy * c, VISTA.g[2], w)], d = Math.exp(lerp(Math.log(hV), Math.log(rT), w)), a = aV + (giro(aT - m.oy - aV) + m.oy) * w, el = lerp(Math.PI / 2, el0 + m.op, w); this._g = G; this.scala = Math.log10(2 * tan * d);         // quanto è alto lo schermo, lì
    const x = G[0] - Math.sin(a) * Math.cos(el) * d, z = G[2] + Math.cos(a) * Math.cos(el) * d; let y = G[1] + Math.sin(el) * d, b = -el; if (w > 0.5) { y = lerp(y, al._sopra(x, y, z), smoothstep(0.5, 0.9, w)); b = Math.atan2(G[1] - y, Math.hypot(G[0] - x, G[2] - z)); }
    s.centro[0] = lerp(2 * cx / W - 1, this.cen[0], w); s.centro[1] = lerp(1 - 2 * cy / H, this.cen[1], w); s.cam.fov = Math.atan(tan) * 2 / DEG; s.cam.position.set(x, y, z); s.cam.rotation.set(b, -a, 0, 'YXZ'); s.passo(dt, R.cssW, R.cssH, R.pix); this.disegnare = true;
    // se il telefono fatica si disegna un poco meno fine
    if (w > 0.2 && dt > 0) { this.T.push(dt); if (this.T.length >= 45) { const t = this.T.sort((a, b) => a - b)[22]; this.T = []; if (t > 0.027 && R.pix > 0.85) R.autoScale *= 0.8; } }
  }
  // la chiama il ciclo principale, al posto del cielo
  disegna() { if (!this.disegnare) return; this.disegnare = false; this.app.R.render(lerp(0.65, 0.4, this.app.altare.s.u.uBuio.value)); }
  // un punto della pianta (metri, x est e y nord del monumento, h di altezza) sullo schermo
  punto(x, y, h = 0) { const v = this._v.set(x, h, -y).project(this.app.altare.s.cam), R = this.app.R; return [(v.x + 1) / 2 * R.cssW, (1 - v.y) / 2 * R.cssH]; }
}
