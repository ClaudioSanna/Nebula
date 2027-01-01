// L'orologio delle scene: a che punto è la scena quando il film è al secondo t (vedi voce/orologi.mjs). Dove non c'è un orologio, scena e film vanno insieme.
import { OROLOGI } from './voce/orologi.mjs';
export const orologio = (id, quando) => {
  const O = OROLOGI[id]; if (!O) return { scena: (t) => t, parola: quando };
  const { passo, scarti: S, agganci } = O, n = S.length, v = (i) => S[Math.min(n - 1, Math.max(0, i))];
  const scena = (t) => { const x = Math.min(n - 1, Math.max(0, t / passo)), i = Math.min(n - 2, Math.floor(x)), f = x - i, a = v(i - 1), b = v(i), c = v(i + 1), d = v(i + 2); return t + b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
  return { scena, parola: (s) => (typeof s !== 'string' ? s : s in agganci ? agganci[s] : scena(s[0] === '>' ? quando(s.slice(1), 1) : quando(s))) };
};
