// «C'era un prima?»: il quarto capitolo del racconto (il copione, con la voce e i cartelli, sta in origini.mjs). Qui si mettono in fila le scene, che stanno nella cartella prima/.
// Due fili le legano. Il cerchio: ogni idea passa dentro un anello. E la stanza: le idee di oggi sono sculture di luce fatte della stessa polvere, quelle antiche stanno nella «Scuola di Atene» di Raffaello, accesa solo dove serve.
import { W, H } from './testi.mjs';
import { NERO, dolce, pista } from './tela.mjs';
import { orologio } from './orologio.mjs';
export const SCENE = ['rimbalzo', 'zenone', 'membrane', 'incendio', 'atene', 'eoni', 'corde', 'figli'];
export const prima = () => (K0) => {
  const O = orologio('origini-4', K0.quando), m = (z) => { const [s, piu = 0] = Array.isArray(z) ? z : [z]; return O.parola(s) + piu; }, via = (P) => pista(P.map(([z, v]) => [m(z), v])), aiuti = { m, via, D: K0.D };
  const nuova = () => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); return [c, c.getContext('2d', { alpha: false, colorType: 'float16' })]; };      // a 16 bit: sommando due scene a 8 bit il nero di tutto il quadro salirebbe di un livello, all'inizio e alla fine di ogni passaggio
  let parti = [], tela, x, media, y;
  const vive = (t) => parti.filter((p) => t >= p.da && t <= p.a && (!p.peso || p.peso(t) > 0.002));
  return {
    senzaRincorsa: true,
    prepara: async (K) => {
      if (K.soloTesti) return; const chi = new URLSearchParams(location.search).get('parti'), a = K.app, ini = a.inizio; [tela, x] = nuova(); [media, y] = nuova();
      for (const n of chi ? chi.split(',') : SCENE) parti.push(...[(await import(`./prima/${n}.mjs`)).default(aiuti)].flat()); await document.fonts.load('600 46px Manrope', 'tempo½⅔ł');
      await ini._moduli(); a.paused = false; await ini.apri('bigbang', false); for (let i = 0; i < 300 && !(ini.attivo && ini.s); i++) await new Promise((v) => setTimeout(v, 100)); if (!ini.attivo) throw new Error('la scena dell’universo non si apre');
      a.R.bloom.threshold = 0.6; a.R.bloom.highPassUniforms.smoothWidth.value = 0.6;      // l'alone comincia piano (vedi diverso.mjs)
      await ini.pronto; a.paused = true; ini.ripresa = true; a.rigel.stop(); ini.root.style.display = 'none'; document.getElementById('app').style.visibility = 'hidden'; for (const p of parti) if (p.carica) await p.carica(K);
    },
    disegna(K, t) {
      const R = K.app.R; if (K.soloTesti) return R.canvas; t = O.scena(t); const V = vive(t); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      for (const p of V) {
        if (!p.fatta) { if (p.crea) p.crea(K, K.app.inizio.s); p.fatta = true; } let base;
        if (p.tela) base = p.tela(K, t); else { const n = p.pose ? p.pose(t) : 1, scatta = (tt) => { for (const q of parti) if (q.N) for (const k in q.N) q.N[k].via(); p.posa(K, tt); R.render(0); return R.canvas; }; if (n === 1) base = scatta(t); else { for (let j = 0; j < n; j++) { const c = scatta(t + ((j + 0.5) / n - 0.5) * 0.6 / 30); y.globalAlpha = 1 / (j + 1); y.drawImage(c, 0, 0, W, H); } y.globalAlpha = 1; base = media; } }
        if (!base) continue; x.globalAlpha = p.peso ? Math.min(1, p.peso(t)) : 1; x.drawImage(base, 0, 0, W, H);
      }
      x.globalAlpha = 1; return tela;
    },
    sopra(K, c, t) {
      if (K.soloTesti) return; t = O.scena(t); for (const p of vive(t)) if (p.sopra) { c.save(); p.sopra(c, t, K); c.restore(); }
      const b = 1 - dolce((t - 0.6) / 2.6); if (b > 0) { c.save(); c.globalAlpha = b; c.fillStyle = NERO; c.fillRect(0, 0, W, H); c.restore(); }
    },
  };
};
