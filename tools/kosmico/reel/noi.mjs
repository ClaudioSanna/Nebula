// «Si torna a noi»: l'ultimo capitolo del racconto (il copione, con la voce e i cartelli, sta in origini.mjs). Sotto il cielo di stanotte ci si allontana dalle quindici idee, si entra nell'unica che finora ha retto, e si torna sulla rampa di Monte d'Accoddi: chi la saliva cinquemila anni fa e chi oggi misura la prima luce guardano la stessa cosa.
// Poi c'è chi guarda il video, fatto degli stessi atomi. E alla fine la sera vera in cui il documentario esce: la Luna e Marte che spuntano da dietro le pietre.
// Le immagini dell'app e quelle del motore di luce (sempre/motore.mjs) si sommano qui dentro, in luce vera: ogni fotogramma passa dal motore, anche quando si vede solo l'altare. Così le dissolvenze non fanno gradini e i bui restano puliti.
import { dolce, nota } from './tela.mjs';
import { clamp } from './sculture.mjs';
export const noi = () => {
  let M, Q, N, I, B, fatto = null, tele; const TUTTO = [0, 0, 1920, 1080];
  // una tela dell'app diventa un'immagine del motore; con `piccola` si preparano anche le misure ridotte, per quando la si guarda da lontano
  const porta = (nome, tela, piccola = false) => { const o = (tele[nome] ||= M.immagine(tela)); M.cambia(o, tela); if (piccola) M.gl.generateMipmap(M.gl.TEXTURE_2D); return o; };
  const LEVA = 9.8;      // da qui il cielo nel sedicesimo riquadro non si ridisegna più: è grande come un francobollo, e in un secondo si spegne
  const corsa = (t) => (t > 6 && t < 21.5 ? Q.corsa(t) : t > 24.5 && t < 27.3 ? 8 : 0);
  return {
    senzaRincorsa: true,
    async prepara(K) {
      if (K.soloTesti) return; const a = K.app; a.paused = true; a.rigel.stop(); const { motore } = await import('./sempre/motore.mjs'); M = await motore({ scala: 1 }); tele = {}; [Q, N] = [await import('./noi/quadri.mjs'), await import('./noi/notti.mjs')]; await N.prepara(K); I = await Q.immagini(M);
      const { busto } = await import('./noi/busto.mjs'), n = new Image(); n.src = new URL('./foto/nebbia.webp', import.meta.url).href; await n.decode(); B = await busto(M, M.immagine(n));
    },
    corsa: (K, t) => corsa(t),
    // la fotografia per la copertina (noi/copertina.mjs): il profilo con il contorno d'oro, sotto la Via Lattea che c'era su quella rampa quasi cinquemila anni fa
    posa(K, c) { const r = porta('rampa', N.rampa(K, 30.3, 1 / 30, c)); fatto = null; M.scatta(1, () => { M.tavola(r, TUTTO); B(66.9); }); M.sviluppa({ alone: c.alone ?? 0.12, buio: 0 }); return M.tela; },
    disegna(K, t, dt) {
      if (K.soloTesti) return K.app.R.canvas; const ora = t + ' ' + K.app.R.canvas.width; if (ora === fatto) return M.tela; fatto = ora;      // anche la grandezza: la prova iniziale disegna in piccolo, e il primo fotogramma restava sfocato
      // prima le immagini dell'app che servono in questo fotogramma
      let cielo, rampa, sera; if (t < 11.5) cielo = t <= LEVA || tele.fermo !== LEVA ? porta('cielo', N.cielo(K, Math.min(t, LEVA), dt), t > 6) : tele.cielo; if (t < 11.5) tele.fermo = Math.min(t, LEVA); if (t > 24.4 && t < 71.8) rampa = porta('rampa', N.rampa(K, t, dt)); if (t > 69.8) sera = porta('sera', N.sera(K, t, dt));
      // poi si compone: una posa ogni pixel e mezzo di strada, l'otturatore aperto per sei decimi del fotogramma
      M.scatta(clamp(Math.ceil(0.6 * corsa(t) / 1.5), 1, 24), (j, q) => {
        const o = t + q * 0.6 / 30, r = dolce((o - 24.5) / 2.6), s = dolce((o - 69.9) / 1.8); if (o < Q.LARGO[0]) M.tavola(cielo, TUTTO); else if (r < 1) Q.quadri(M, o, I, cielo || tele.cielo);
        if (rampa && s < 1) M.tavola(rampa, TUTTO, { quanto: r }); Q.riga(M, o, o > 24.4 ? N.fiamma(o) : null); if (rampa && s < 1) B(o); if (sera) M.tavola(sera, TUTTO, { quanto: s });
      });
      M.sviluppa({ alone: 0.1, buio: t < 3 ? 1 - dolce((t - 0.3) / 2.2) : dolce((t - 109.5) / 1.9) }); return M.tela;      // si esce dal nero del capitolo prima, e alla fine ci si torna piano
    },
    sopra(K, c, t) { if (K.soloTesti || !N || !N.marte) return; const a = dolce((t - 85.2) / 0.8) * (1 - dolce((t - 88.9) / 0.7)); if (a > 0) nota(c, a, N.marte[0] + 26, N.marte[1] - 4, 'Marte', { px: 42 }); },
  };
};
