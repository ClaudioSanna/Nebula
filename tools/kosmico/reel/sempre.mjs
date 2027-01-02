// «Da sempre?»: il quinto capitolo del racconto (il copione, con la voce e i cartelli, sta in origini.mjs). Una figura sola, un quadro con dentro dodici galassie, che non esce mai di scena:
// è l'universo immobile di Einstein, poi si svuota, si riempie da sé, diventa uno schermo del cinema, una stella, una bolla fra le bolle, e la stanza in cima al palazzo di Leibniz. Alla fine è di nuovo il quadro dell'inizio, fotogramma per fotogramma.
// Qui l'app non si vede: le scene, nella cartella sempre/, si disegnano con un motore loro (sempre/motore.mjs), in luce lineare, sempre a grandezza piena. Lo stesso motore, e la stessa fila di scene, li usa il sesto capitolo (finali.mjs).
import { dolce } from './tela.mjs';
import { clamp } from './sculture.mjs';
export const SCENE = ['quadro', 'cinema', 'nuclei', 'bolle'];
// `cartella`, `scene`: dove stanno e in che ordine. `apre`: [da, in quanto] si esce dal nero, all'inizio; senza, si comincia accesi. `nero`: da quel secondo in poi lo schermo è nero, di colpo.
// Una scena con `app` la disegna l'app (`prepara`, `posa`): arriva in dissolvenza sopra la fine di quella prima.
export const fila = ({ cartella, scene, apre = null, nero = 1e9 }) => () => {
  let M, fatto = null, tela, x, ultima; const parti = [], scena = (t) => parti.find((p) => t >= p.da && t < p.a) || parti[t < parti[0].a ? 0 : parti.length - 1];
  const nostra = (s, t) => {      // l'otturatore sta aperto per sei decimi del fotogramma; una posa ogni pixel e mezzo di strada. Una scena `morbida` si apre e si chiude piano, e le scie finiscono sfumate; con `tinta` la grana toglie i gradini anche dal colore
    const o = s.morbida ? 0.96 : 0.6, n = clamp(Math.ceil(o * s.corsa(t) / 1.5), 1, 24); M.scatta(n, (j, q) => s.disegna(M, t + q * o / 30), s.morbida && n > 3); M.sviluppa({ alone: s.alone, tinta: s.tinta || 0, buio: apre ? 1 - dolce((t - apre[0]) / apre[1]) : 0 }); return M.tela;      // si parte dal nero
  };
  return {
    senzaRincorsa: true,
    async prepara(K) {
      if (K.soloTesti) return; const a = K.app; a.paused = true; a.rigel.stop(); document.getElementById('app').style.visibility = 'hidden';
      const { motore } = await import('./sempre/motore.mjs'); M = await motore({ scala: 1 }); for (const n of scene) parti.push((await import(`./${cartella}/${n}.mjs`)).default()); for (const p of parti) if (p.carica) await p.carica(M); await document.fonts.load('600 46px Manrope', 'carbonio-12');
      for (const p of parti) if (p.app) await p.prepara(K); tela = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 }); x = tela.getContext('2d', { alpha: false });
    },
    corsa: (K, t) => scena(t).corsa(t),
    disegna(K, t, dt) {
      if (K.soloTesti) return K.app.R.canvas; if (t === fatto) return ultima; fatto = t; const s = scena(t), dopo = parti.find((p) => p.app && p !== s && t >= p.da && t < p.a);
      if (t < nero && !s.app && !dopo) return (ultima = nostra(s, t));
      x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, 1920, 1080); if (t < nero) { x.drawImage(s.app ? s.posa(K, t, dt) : nostra(s, t), 0, 0, 1920, 1080); if (dopo) { const c = dopo.posa(K, t, dt); x.globalAlpha = dolce((t - dopo.da) / (s.a - dopo.da)); x.drawImage(c, 0, 0, 1920, 1080); x.globalAlpha = 1; } } return (ultima = tela);
    },
    sopra(K, c, t) {
      if (K.soloTesti || t >= nero) return; const s = scena(t); if (s.sopra) { c.save(); s.sopra(c, t, K); c.restore(); }
    },
  };
};
export const sempre = () => fila({ cartella: 'sempre', scene: SCENE, apre: [0.6, 2.6] });
