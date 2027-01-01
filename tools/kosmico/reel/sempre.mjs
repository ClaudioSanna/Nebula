// «Da sempre?»: il quinto capitolo del racconto (il copione, con la voce e i cartelli, sta in origini.mjs). Una figura sola, un quadro con dentro dodici galassie, che non esce mai di scena:
// è l'universo immobile di Einstein, poi si svuota, si riempie da sé, diventa uno schermo del cinema, una stella, una bolla fra le bolle, e la stanza in cima al palazzo di Leibniz. Alla fine è di nuovo il quadro dell'inizio, fotogramma per fotogramma.
// Qui l'app non si vede: le scene, nella cartella sempre/, si disegnano con un motore loro (sempre/motore.mjs), in luce lineare, sempre a grandezza piena.
import { W, H } from './testi.mjs';
import { NERO, dolce } from './tela.mjs';
import { clamp } from './sculture.mjs';
export const SCENE = ['quadro', 'cinema', 'nuclei', 'bolle'];
export const sempre = () => () => {
  let M, fatto = null; const parti = [], scena = (t) => parti.find((p) => t >= p.da && t < p.a) || parti[t < parti[0].a ? 0 : parti.length - 1];
  return {
    senzaRincorsa: true,
    async prepara(K) {
      if (K.soloTesti) return; const a = K.app; a.paused = true; a.rigel.stop(); document.getElementById('app').style.visibility = 'hidden';
      const { motore } = await import('./sempre/motore.mjs'); M = await motore({ scala: 1 }); for (const n of SCENE) parti.push((await import(`./sempre/${n}.mjs`)).default()); for (const p of parti) if (p.carica) await p.carica(M); await document.fonts.load('600 46px Manrope', 'carbonio-12');
    },
    corsa: (K, t) => scena(t).corsa(t),
    disegna(K, t) {
      if (K.soloTesti) return K.app.R.canvas; if (t === fatto) return M.tela; const s = scena(t), n = clamp(Math.ceil(0.6 * s.corsa(t) / 1.5), 1, 24);      // l'otturatore sta aperto per sei decimi del fotogramma; una posa ogni pixel e mezzo di strada
      M.scatta(n, (j, q) => s.disegna(M, t + q * 0.6 / 30)); M.sviluppa({ alone: s.alone }); fatto = t; return M.tela;
    },
    sopra(K, c, t) {
      if (K.soloTesti) return; const s = scena(t); if (s.sopra) { c.save(); s.sopra(c, t, K); c.restore(); }
      const b = 1 - dolce((t - 0.6) / 2.6); if (b > 0) { c.save(); c.globalAlpha = b; c.fillStyle = NERO; c.fillRect(0, 0, W, H); c.restore(); }
    },
  };
};
