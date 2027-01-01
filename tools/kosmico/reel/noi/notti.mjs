// Le tre notti dell'ultimo capitolo, tutte a Monte d'Accoddi e tutte disegnate dall'app: il cielo sopra l'altare di oggi, dove il capitolo comincia (è la stessa inquadratura che chiude quello prima); la rampa, che a metà racconto passa da cinquemila anni fa a oggi mentre qualcuno la sale;
// e la sera del 24 gennaio 2027, quando dietro le pietre spuntano la Luna e, otto minuti dopo, Marte.
// Ogni fotogramma dipende solo dal suo secondo: anche il vento nell'erba e le nuvole, che l'app fa andare da sé, qui seguono l'orologio del video. Così i pezzi girati a parte si attaccano.
import { apriAltare, notte as posa, verso, CIELO } from '../altare.mjs';
import { dolce } from '../tela.mjs';
import { clamp, lerp } from '../sculture.mjs';
import { sorgono } from './luna.mjs';
import { persona, fiammella, mano } from './persona.mjs';
import { volta } from './mappa.mjs';
import { minuto } from './orologio.mjs';
const DEG = Math.PI / 180, GIRA = 0.07 / 13.3;      // di quante ore avanza il cielo in un secondo di video, dove non serve di più: si vede appena che gira
let al, s, luna, gente, mappa, era = null; const alti = {};

export async function prepara(K) {
  await apriAltare(K, 'oggi', 'arrivo'); al = K.app.altare; s = al.s; await al.pietre('grande'); al._occupato = true;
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
const spegni = (K) => { luna.o.visible = false; gente.nascondi(); mappa.quanto(0); fiammella(K, null, 0); };
// quanti pixel è lunga la distanza focale: l'app, su uno schermo largo, stringe un poco il campo che le si chiede (tanK)
const focale = (fov) => 540 / (Math.tan(fov * DEG / 2) * al.tanK);
// dove cade sullo schermo un punto della scena (o una direzione, se `lontano`)
const schermo = ({ p, a, b, fov }, P, lontano = false) => { const F = focale(fov), d = lontano ? P : P.map((v, i) => v - p[i]), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), av = d[0] * sa * cb + d[1] * sb - d[2] * ca * cb; return [960 + F * (d[0] * ca + d[2] * sa) / av, 540 - F * (-d[0] * sa * sb + d[1] * cb + d[2] * ca * sb) / av]; };

// ------------------------------------------------------------------------------------------- 1 · il cielo di stanotte, sopra l'altare com'è oggi. Comincia dove finiva il capitolo prima
export function cielo(K, t, dt) { epoca(9); s.epoca(2027); spegni(K); return posa(K, 'cielo', t, dt, { ...CIELO, ora: 19.12 + GIRA * t }); }

// ------------------------------------------------------------------------------------------- 2 · la rampa, da est. La camera non si muove mai; chi sale ci mette quarantacinque secondi
export const RAMPA = { p: [46, 2, 16], a: -Math.PI / 2, b: 12.5 * DEG, fov: 40, allora: 20.5, oggi: 1.3 }, PARTE = 25, PASSO = 0.644, CAMBIA = [30.6, 36.4];
const dove = (t) => 30 - PASSO * (t - PARTE), passo = (z) => (((30 - z) / 1.3) % 1 + 1) % 1, cresce = (t) => TAU * clamp((t - CAMBIA[0]) / (CAMBIA[1] - CAMBIA[0]), 0, 1) ** 1.15, alto = (id, z) => { const q = clamp((z + 2) * 4, 0, 167.99), i = q | 0; return lerp(alti[id][i], alti[id][i + 1], q - i) - 0.3; };      // l'app misura le altezze con un margine: i piedi vanno un poco più giù, dietro il bordo della rampa
// le stelle si spengono per lasciare il posto alla prima luce, e tornano quando Rigel dice «è rimasta la stessa»: nel frattempo sono passati quasi cinquemila anni
const SOLE2 = 304.3, accese = (t) => 1 - dolce((t - 31) / 3.4) + dolce((t - 39.3) / 2.6), prima = (t) => dolce((t - 31.8) / 2.6) * (1 - dolce((t - 39.1) / 2.6));
// `chi` e il resto servono solo alla copertina: la persona in un punto della salita e il cielo di un altro momento, con le stelle più forti
export function rampa(K, t, dt, { chi = t, via = 0.14, grandi = 1.45, forza = 1, scuro = 0.75 } = {}) {
  const tau = cresce(t), z = dove(chi), P = [1.5, lerp(alto('grande', z), alto('oggi', z), dolce((tau - 0.4) / 3.6)), z], ieri = t < 34.9, q = accese(t); epoca(tau); s.epoca(ieri ? -2800 : 2027); luna.o.visible = false; mappa.quanto(prima(t));
  fiammella(K, gente.cammina(P, RAMPA.p, passo(z), 1), dolce((t - 26) / 1.2));
  return posa(K, 'rampa', t, dt, { ...RAMPA, ora: (ieri ? RAMPA.allora : RAMPA.oggi) + GIRA * (t - (ieri ? 30 : 55)), st: SOLE2, esposta: 1.9, grandi, forti: forza * q, via: via * q, scuro });
}
// dov'è la fiammella sullo schermo, mentre la riga diventa la rampa (l'altare è ancora quello antico)
export const fiamma = (t) => { const z = dove(t), q = mano([1.5, alto('grande', z), z], RAMPA.p, passo(z)); return schermo(RAMPA, [q[0], q[1] + 0.1, q[2]]); };

// ------------------------------------------------------------------------------------------- 3 · stasera: con il teleobiettivo, da novanta metri. In cima all'altare c'è qualcuno di spalle; il tempo va più in fretta (orologio.mjs)
const CIMA = [0.5, 8.5, -12], SERA = { az: 78, lontano: 90, fov: 14, x: 0.42, y: 0.5, esposta: 1.8, grandi: 1.7, forti: 4, scuro: 0.55 }; export { minuto };
let vistaSera = null; const daDove = () => { if (vistaSera) return vistaSera; const g = (SERA.az - 13) * DEG, p = [CIMA[0] - SERA.lontano * Math.sin(g), 0, CIMA[2] + SERA.lontano * Math.cos(g)]; p[1] = s.quota(p[0], p[2]) + 1.7; const F = focale(SERA.fov), [a, b] = verso(p, [CIMA[0], CIMA[1] + 0.8, CIMA[2]]); return (vistaSera = { p, a: a - Math.atan((SERA.x - 0.5) * 1920 / F), b: b + Math.atan((SERA.y - 0.5) * 1080 / F), fov: SERA.fov }); };
export let marte = null;      // dov'è Marte sullo schermo, per il suo nome
export function sera(K, t, dt) {
  epoca(9); s.epoca(2027); spegni(K); const v = daDove(), q = luna.metti(minuto(t), { fov: v.fov }); gente.ferma(CIMA, v.p, t, 0.5 * dolce((minuto(t) - 37) / 4)); marte = schermo(v, q.marte, true);
  return posa(K, 'sera', t, dt, { ...v, ora: q.ora, st: q.st, esposta: SERA.esposta, grandi: SERA.grandi, forti: SERA.forti, scuro: SERA.scuro });
}
export { SERA, CIMA };
