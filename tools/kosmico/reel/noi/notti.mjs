// Le tre notti dell'ultimo capitolo, tutte a Monte d'Accoddi e tutte disegnate dall'app: il cielo sopra l'altare di oggi, dove il capitolo comincia (è la stessa inquadratura che chiude quello prima); la rampa, che a metà racconto passa da cinquemila anni fa a oggi mentre qualcuno la sale;
// e la sera del 24 gennaio 2027, quando dietro le pietre spuntano la Luna e, otto minuti dopo, Marte.
// Ogni fotogramma dipende solo dal suo secondo: anche il vento nell'erba e le nuvole, che l'app fa andare da sé, qui seguono l'orologio del video. Così i pezzi girati a parte si attaccano.
import * as THREE from 'three';
import { apriAltare, notte as posa, verso, CIELO } from '../altare.mjs';
import { dolce, morbido } from '../tela.mjs';
import { clamp, lerp } from '../sculture.mjs';
import { Cava, masso } from '/kosmico/js/accoddimuri.js';
import { sorgono } from './luna.mjs';
import { persona, fiammella, mano, LUME } from './persona.mjs';
import { volta } from './mappa.mjs';
import { minuto } from './orologio.mjs';
const DEG = Math.PI / 180, GIRA = 0.07 / 13.3;      // di quante ore avanza il cielo in un secondo di video, dove non serve di più: si vede appena che gira
let al, s, luna, gente, mappa, bordo, era = null; const alti = {};

export async function prepara(K) {
  await apriAltare(K, 'oggi', 'arrivo'); al = K.app.altare; s = al.s; await al.pietre('grande'); al._occupato = true; for (const m of [s.stati.grande.pe.m, s.stati.grande.pe.o]) { const v = m.vertexShader; m.vertexShader = v.replace('* 2.5 * step(0.001, a)', '* (vM == 5 || vM == 6 ? -1.6 : 2.5) * step(0.001, a)'); if (m.vertexShader === v) throw Error('tetto'); m.needsUpdate = true; }      // nell'app, quando l'altare cambia, ogni pezzo sale di due metri mentre sparisce: per le pietre va bene, ma il tetto di legno e paglia sembrava crescere. Qui cede, e va giù
 
  luna = await sorgono(K); gente = persona(K); mappa = await volta(K);
  // l'altezza della rampa dove si cammina, nelle due epoche: lisciata, perché chi sale non sobbalzi a ogni pietra
  for (const id of ['grande', 'oggi']) { s.mostra(id, true); const A = Array.from({ length: 169 }, (_, i) => s._alti(1.5, i / 4 - 2, true)); alti[id] = A.map((_, i) => { let q = 0, n = 0; for (let j = -5; j <= 5; j++) { const p = 6 - Math.abs(j), a = A[clamp(i + j, 0, A.length - 1)]; q += p * a; n += p; } return q / n; }); } era = null;
  // la mappa della prima luce segue il cielo di oggi, anche quando affiora sopra quello antico: se cambiasse insieme all'ora, farebbe un salto
  epoca(9); s.luce(RAMPA.oggi, 304.3); mappa.o.material.uniforms.uGal = { value: s.u.uGal.value.clone() };
}
// che altare si vede: tau = secondi da quando comincia a cambiare (prima: quello antico; da 5,4 in poi: quello di oggi). In mezzo le pietre scendono e salgono una a una, come nell'app
const TAU = 5.4; function epoca(tau) {
  const v = tau <= 0 ? 'grande' : tau < TAU ? 'passa' : 'oggi'; if (v !== era) { s.mostra(v === 'oggi' ? 'oggi' : 'grande', true); if (v === 'passa') s.mostra('oggi', false); s.cambia = false; al.epoca = v === 'grande' ? 'grande' : 'oggi'; era = v; }
  if (v === 'passa') { s.stati.oggi.cresci = Math.min(1, tau / TAU); s.stati.grande.cresci = Math.max(0, 1 - tau / 3.2); s.misto = Math.min(1, tau / 2.4); s._scrivi(); }
}
const spegni = (K) => { if (bordo) bordo.visible = false; luna.o.visible = false; gente.nascondi(); mappa.quanto(0); fiammella(K, null, 0); };
// quanti pixel è lunga la distanza focale: l'app, su uno schermo largo, stringe un poco il campo che le si chiede (tanK)
const focale = (fov) => 540 / (Math.tan(fov * DEG / 2) * al.tanK);
// dove cade sullo schermo un punto della scena (o una direzione, se `lontano`)
const schermo = ({ p, a, b, fov }, P, lontano = false) => { const F = focale(fov), d = lontano ? P : P.map((v, i) => v - p[i]), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), av = d[0] * sa * cb + d[1] * sb - d[2] * ca * cb; return [960 + F * (d[0] * ca + d[2] * sa) / av, 540 - F * (-d[0] * sa * sb + d[1] * cb + d[2] * ca * sb) / av]; };

// ------------------------------------------------------------------------------------------- 1 · il cielo di stanotte, sopra l'altare com'è oggi. Comincia dove finiva il capitolo prima
export function cielo(K, t, dt) { epoca(9); s.epoca(2027); spegni(K); return posa(K, 'cielo', t, dt, { ...CIELO, ora: 19.12 + GIRA * t }); }

// ------------------------------------------------------------------------------------------- 2 · la rampa, da est. La camera non si muove mai; chi sale ci mette quarantacinque secondi
export const RAMPA = { p: [46, 2, 16], a: -Math.PI / 2, b: 12.5 * DEG, fov: 40, allora: 20.5, oggi: 1.3 }, PARTE = 25, PASSO = 0.644, CAMBIA = [29.6, 35.4];      // le prime pietre si muovono quando Rigel dice «oggi» (31,3)
// chi sale si ferma in alto, prima dell'ultimo gradone, a piedi uniti: lì la rampa di oggi è più bassa di quella antica, e andando avanti camminava per aria
const RALLENTA = 64.377, dove = (t) => { const x = clamp(t - RALLENTA, 0, 3); return 30 - PASSO * (Math.min(t, RALLENTA) - PARTE + x - x * x / 6); }, passo = (z) => (((30 - z) / 1.3) % 1 + 1) % 1, cresce = (t) => TAU * clamp((t - CAMBIA[0]) / (CAMBIA[1] - CAMBIA[0]), 0, 1) ** 1.15, alto = (id, z) => { const q = clamp((z + 2) * 4, 0, 167.99), i = q | 0; return lerp(alti[id][i], alti[id][i + 1], q - i) - 0.3; };      // l'app misura le altezze con un margine: i piedi vanno un poco più giù, dietro il bordo della rampa
// le stelle si spengono per lasciare il posto alla prima luce, e tornano quando Rigel dice «è rimasta la stessa»: nel frattempo sono passati quasi cinquemila anni
const SOLE2 = 304.3, accese = (t) => 1 - dolce((t - 31) / 3.4) + dolce((t - 39.3) / 2.6), prima = (t) => dolce((t - 31.8) / 2.6) * (1 - dolce((t - 39.1) / 2.6));
// `chi` e il resto servono solo alla copertina: la persona in un punto della salita e il cielo di un altro momento, con le stelle più forti
export function rampa(K, t, dt, { chi = t, via = 0.14, grandi = 1.45, forza = 1, scuro = 0.75, zitto = null } = {}) {
  const tau = cresce(t), z = dove(chi), P = [1.5, lerp(alto('grande', z), alto('oggi', z), dolce((tau - 0.4) / 3.6)), z], ieri = t < 34.9, q = accese(t); epoca(tau); s.epoca(ieri ? -2800 : 2027); luna.o.visible = false; mappa.quanto(prima(t)); if (bordo) bordo.visible = false;
  // la luce in mano: una fiamma finché l'altare è quello antico; quando diventa quello di oggi, una lampada
  const fuoco = dolce((t - 26.7) / 0.6) * (1 - dolce((t - 32.5) / 1.3)), q1 = gente.cammina(P, RAMPA.p, passo(z), fuoco, lampada(t)); fiammella(K, q1, fuoco); pila = [...schermo(RAMPA, [q1[0], q1[1] + 0.02, q1[2]]), lampada(t)];
  return posa(K, 'rampa', t, dt, { ...RAMPA, ora: (ieri ? RAMPA.allora : RAMPA.oggi) + GIRA * (t - (ieri ? 30 : 55)), st: SOLE2, esposta: 1.9, grandi, forti: forza * q, via: via * q, scuro, zitto });
}
export let pila = null; const lampada = (t) => dolce((t - 32.6) / 1.3);      // dov'è la lampada sullo schermo, e quanto è accesa (la disegna noi.mjs)
// dov'è la fiammella sullo schermo, mentre la riga diventa la rampa (l'altare è ancora quello antico)
export const chi = (t) => { const z = dove(t), y = alto('grande', z), [x, su] = schermo(RAMPA, [1.5, y + 1.7, z]), [, giu] = schermo(RAMPA, [1.5, y, z]); return [x, su, giu]; };      // e chi sale: x, la testa, i piedi
export const fiamma = (t) => { const z = dove(t), q = mano([1.5, alto('grande', z), z], RAMPA.p, passo(z)); return schermo(RAMPA, [q[0], q[1] + 0.1, q[2]]); };

// ------------------------------------------------------------------------------------------- 3 · stasera, da novanta metri. In cima all'altare c'è qualcuno di spalle; il tempo va più in fretta (orologio.mjs)
// «Stanotte, se il cielo è limpido»: si comincia larghi, con l'altare intero e sopra il cielo vero di quella sera (Giove, e sotto Regolo); poi ci si stringe piano sulla persona e sulla Luna che spunta, fino al teleobiettivo
const CIMA = [0.5, 8.5, -12], SERA = { az: 78, lontano: 90, fov: [36, 14], x: 0.42, y: [0.74, 0.5], stringe: [72.0, 7.4], esposta: 1.8, grandi: 1.7, forti: [3.4, 2.4], marte: 2.6, scuro: 0.55 }; export { minuto };
const stretta = (t) => morbido((t - SERA.stringe[0]) / SERA.stringe[1]); let qui = null;
// dove si guarda al secondo t. La persona sta sempre alla stessa distanza dal bordo sinistro
const vista = (t) => { if (!qui) { const g = (SERA.az - 13) * DEG; qui = [CIMA[0] - SERA.lontano * Math.sin(g), 0, CIMA[2] + SERA.lontano * Math.cos(g)]; qui[1] = s.quota(qui[0], qui[2]) + 1.7; } const q = stretta(t), F = Math.exp(lerp(Math.log(focale(SERA.fov[0])), Math.log(focale(SERA.fov[1])), q)), [a, b] = verso(qui, [CIMA[0], CIMA[1] + 0.8, CIMA[2]]); return { p: qui, a: a - Math.atan((SERA.x - 0.5) * 1920 / F), b: b + Math.atan((lerp(SERA.y[0], SERA.y[1], q) - 0.5) * 1080 / F), fov: 2 * Math.atan(540 / (F * al.tanK)) / DEG }; };
// mentre ci si stringe, le pose di un fotogramma sono la stessa immagine ingrandita attorno alla persona: dove va a finire, al secondo `o`, l'immagine disegnata per il secondo `t0`
export const stringe = (t0, o) => { const A = vista(t0), B = vista(o), k = focale(B.fov) / focale(A.fov), [x0, y0] = schermo(A, CIMA), [x1, y1] = schermo(B, CIMA); return [x1 - x0 * k, y1 - y0 * k, 1920 * k, 1080 * k]; };
export const corsaSera = (t) => { const r = stringe(t - 1 / 60, t + 1 / 60); return Math.max(Math.hypot(r[0], r[1]), Math.hypot(r[0] + r[2] - 1920, r[1] + r[3] - 1080), Math.hypot(r[0] + r[2] - 1920, r[1]), Math.hypot(r[0], r[1] + r[3] - 1080)); };
// da vicino, sull'orlo della rampa, fra una pietra e l'altra si vedono lembi di terra sottili come ganci: dietro si mette un muretto scuro, alto quanto loro, e le pietre poggiano su qualcosa. I punti sono sullo schermo, nell'inquadratura finale
const ORLO = [[1535, 806], [1632, 810], [1685, 814], [1730, 818], [1765, 819], [1795, 824], [1850, 831], [1925, 839]];
function muretto() {
  const v = vista(99), F = focale(v.fov), ca = Math.cos(v.a), sa = Math.sin(v.a), cb = Math.cos(v.b), sb = Math.sin(v.b), V = [], I = []; ORLO.forEach(([X, Y], i) => { const x = (X - 960) / F, y = (540 - Y) / F, d = [sa * cb + x * ca - y * sa * sb, sb + y * cb, -ca * cb + x * sa + y * ca * sb], k = -v.p[0] / d[0], P = v.p.map((q, j) => q + d[j] * k); V.push(...P, P[0], P[1] - 1.5, P[2]); if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x010102, side: THREE.DoubleSide })); o.frustumCulled = false; o.renderOrder = 1; return o;
}
// e più in alto, a destra di chi guarda, resta scoperta la terra di riempimento: da vicino era un rettangolo nero con lo spigolo vivo contro il cielo. Ci si appoggia qualche masso della stessa pietra: [x, y, mezza larghezza, mezza altezza, quanto è chiaro] sullo schermo, nell'inquadratura finale
const SASSI = [[1124, 615, 17, 12, 0.35], [1143, 624, 11, 13, 0.8], [1103, 625, 14, 11, 0.6], [1128, 637, 15, 11, 0.5], [1106, 642, 12, 9, 0.25], [1083, 607, 15, 11, 0.7], [1060, 602, 14, 12, 0.3], [1084, 625, 12, 9, 0.45], [1060, 620, 12, 10, 0.65]];
function sassi() {
  const v = vista(99), F = focale(v.fov), ca = Math.cos(v.a), sa = Math.sin(v.a), cb = Math.cos(v.b), sb = Math.sin(v.b), C = new Cava(4000, 12000);
  SASSI.forEach(([X, Y, l, h, r], n) => { const x = (X - 960) / F, y = (540 - Y) / F, d = [sa * cb + x * ca - y * sa * sb, sb + y * cb, -ca * cb + x * sa + y * ca * sb], k = (-5 - v.p[0]) / d[0], m = k / F; masso(C, v.p.map((q, j) => q + d[j] * k), [m * l, m * h, m * l * 0.8], { p: 3, N: 7, amp: 0.13, r, seme: 3.1 * n + 1, giri: [0.35 * Math.sin(5 * n) - v.a, 0.16 * Math.sin(3 * n + 1), 0.2 * Math.cos(4 * n)], tagli: 4 }); });      // k: quanto è lontano il masso; m: metri per pixel a quella distanza
  const o = new THREE.Mesh(s._geo(C.fine(true)), s.stati.oggi.pe.m); o.frustumCulled = false; o.renderOrder = 1; return o;
}
export let marte = null, giove = null, largo = 1;      // dove sono Marte e Giove sullo schermo, per i loro nomi; e di quanto si vede più largo che alla fine
// È la stessa persona che saliva: ha ancora la lampada in mano, e quando Rigel dice «esci a guardarlo» la spegne, perché per vedere il cielo serve il buio. Un istante dopo spunta la Luna
export const spenta = (t) => dolce((t - 70.9) / 0.9) * (1 - dolce((t - 74.2) / 0.9));
// dove sta quella lampada sullo schermo, e quanti pixel è lungo un metro lì
export const lume = (t) => { const v = vista(t), a = Math.atan2(v.p[0] - CIMA[0], v.p[2] - CIMA[2]), [q, su] = LUME; return [...schermo(v, [CIMA[0] + q * Math.cos(a), CIMA[1] + su, CIMA[2] - q * Math.sin(a)]), focale(v.fov) / SERA.lontano]; };
// `t0`: il secondo della prima posa (la più larga), con cui si disegna; `t`: il secondo del fotogramma, che decide l'ora
export function sera(K, t, dt, t0 = t, zitto = null) {
  epoca(9); s.epoca(2027); spegni(K); if (!bordo) { bordo = new THREE.Group(); bordo.add(muretto(), sassi()); s.B.add(bordo); } bordo.visible = true; const v = vista(t0), q = luna.metti(minuto(t), { fov: v.fov, giove: 1, marte: SERA.marte }); luna.u.uPx.value = focale(v.fov); gente.ferma(CIMA, v.p, t, 0.5 * dolce((minuto(t) - 37) / 4), 'tutta', spenta(t), 1 - dolce((t - 74.7) / 1.1)); marte = schermo(v, q.marte, true); giove = schermo(vista(t), q.giove, true); largo = focale(SERA.fov[1]) / focale(v.fov);
  return posa(K, 'sera', t, dt, { ...v, ora: q.ora, st: q.st, esposta: SERA.esposta, grandi: SERA.grandi, forti: lerp(SERA.forti[0], SERA.forti[1], stretta(t)), scuro: SERA.scuro, zitto });
}

// ------------------------------------------------------------------------------------------- il cielo dentro chi guarda, mentre Rigel cita Carl Sagan: la Via Lattea
export const DENTRO = { az: 255, alt: 62, fov: 56, ora: 21.2, st: 200, esposta: 1.9, grandi: 1.6, forti: 1.9, via: 0.5, scuro: 0.75 };      // una sera d'autunno, con la Via Lattea quasi dritta
export function dentro(K, t, dt, c = DENTRO) { epoca(9); s.epoca(2027); spegni(K); return posa(K, 'dentro', t, dt, { p: [15.2, 1.7, 47], a: (c.az - 13) * DEG, b: c.alt * DEG, fov: c.fov, ora: c.ora + GIRA * (t - 61), st: c.st, esposta: c.esposta, grandi: c.grandi, forti: c.forti, via: c.via, scuro: c.scuro }); }
export { SERA, CIMA };
