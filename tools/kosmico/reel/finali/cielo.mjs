// Non la vedremmo arrivare: il cielo quieto sopra l'altare di Monte d'Accoddi com'è oggi, di notte. Non succede niente, ed è questo che si deve vedere. È la sera del 24 gennaio 2027, un'ora prima che sorga la Luna (che è del capitolo dopo): buio pieno, le stelle al loro posto.
// Si guarda a nord dal fondo della rampa, e non ci si muove: gira solo il cielo, di un grado in dodici secondi. È una scena dell'app, non del nostro motore: la tela la dà `posa`.
import { apriAltare, notte, CIELO } from '../altare.mjs';
const DA = 152.7, A = 166, ORE = 19.05;      // ora solare vera: in Sardegna l'orologio segna circa quaranta minuti in più
export default () => ({
  nome: 'cielo', da: DA, a: 167.6, app: true,
  corsa: () => 0,
  prepara: (K) => apriAltare(K, 'oggi', 'arrivo'),
  posa: (K, t, dt) => notte(K, 'cielo', t, dt, { ...CIELO, ora: ORE + 0.07 * (t - DA) / (A - DA) }),
});
