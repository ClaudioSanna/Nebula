// «Si torna a noi»: l'ultimo capitolo del racconto (il copione, con la voce e i cartelli, sta in origini.mjs). Sotto il cielo di stanotte ci si allontana dalle quindici idee, si entra nell'unica che finora ha retto, e si torna sulla rampa di Monte d'Accoddi: chi la saliva cinquemila anni fa e chi oggi misura la prima luce guardano la stessa cosa.
// Poi c'è chi guarda il video, fatto degli stessi atomi. E alla fine la sera vera in cui il documentario esce: la Luna e Marte che spuntano da dietro le pietre.
// Le immagini dell'app e quelle del motore di luce (sempre/motore.mjs) si sommano qui dentro, in luce vera: ogni fotogramma passa dal motore, anche quando si vede solo l'altare. Così le dissolvenze non fanno gradini e i bui restano puliti.
import { dolce, nota } from './tela.mjs';
import { clamp, lerp } from './sculture.mjs';
export const noi = () => {
  let M, Q, N, I, B, fatto = null, tele; const TUTTO = [0, 0, 1920, 1080];
  // una tela dell'app diventa un'immagine del motore; con `piccola` si preparano anche le misure ridotte, per quando la si guarda da lontano
  const porta = (nome, tela, piccola = false) => { const o = (tele[nome] ||= M.immagine(tela)); M.cambia(o, tela); if (piccola) M.gl.generateMipmap(M.gl.TEXTURE_2D); return o; };
  const LAMPADA = { colore: [0.8, 0.9, 1.15], cuore: 1, alone: 0.5, velo: 0.04 };
  const LEVA = 9.8;      // da qui il cielo nel sedicesimo riquadro non si ridisegna più: è grande come un francobollo, e in un secondo si spegne
  const corsa = (t) => (t > 6 && t < 21.5 ? Q.corsa(t) : t > 24.5 && t < 27.3 ? 8 : t > 71.9 && t < 79.6 ? N.corsaSera(t) : 0);
  const BUIO = 112.3, tra = (t, da, a, su = 0.9, giu = 0.9) => dolce((t - da) / su) * (1 - dolce((t - a) / giu)), ZITTO = (t) => { if (t < 65) return [660, 200, 1160, 260, tra(t, 46.0, 60.9)]; const k = dolce((t - 88.6) / 1.8); return [-60, lerp(64, 36, k), lerp(1030, 1160, k), lerp(280, 480, k), tra(t, 70.6, BUIO, 0.9, 1.5)]; };      // dove ci sono delle scritte le stelle si velano piano: una stella sopra una parola sembra un accento. Fra l'orologio e i titoli di coda il velo non si toglie: si allarga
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
      if (tele.w !== K.app.R.canvas.width) { tele.w = K.app.R.canvas.width; tele.fermo = tele.cotto = null; }      // e lo stesso per i due cieli che si disegnano una volta sola: fatti in piccolo, restavano sfocati fino alla fine
      // prima le immagini dell'app che servono in questo fotogramma
      let cielo, rampa, sera, dentro; const posa0 = t - 0.3 / 30; if (t < 11.5) cielo = t <= LEVA || tele.fermo !== LEVA ? porta('cielo', N.cielo(K, Math.min(t, LEVA), dt), t > 6) : tele.cielo; if (t < 11.5) tele.fermo = Math.min(t, LEVA); if (t > 24.4 && t < 71.8) rampa = porta('rampa', N.rampa(K, t, dt, { zitto: t < 65 ? ZITTO(t) : null })); if (t > 60.8 && t < 69.8) { dentro = tele.cotto ? tele.dentro : porta('dentro', N.dentro(K, 61, 1 / 30)); tele.cotto = true; } if (t > 69.8) sera = porta('sera', N.sera(K, t, dt, posa0, ZITTO(t)));
      // poi si compone: una posa ogni pixel e mezzo di strada, l'otturatore aperto per sei decimi del fotogramma
      M.scatta(clamp(Math.ceil(0.6 * corsa(t) / 1.5), 1, 24), (j, q) => {
        const o = t + q * 0.6 / 30, R = sera ? N.stringe(posa0, o) : TUTTO, r = dolce((o - 24.5) / 2.6), s = dolce((o - 69.9) / 1.8); if (o < Q.LARGO[0]) M.tavola(cielo, TUTTO); else if (r < 1) Q.quadri(M, o, I, cielo || tele.cielo);
        if (rampa && s < 1) { M.tavola(rampa, TUTTO, { quanto: r }); if (N.pila && o > 32.5) { const [x, y, a] = N.pila; M.lume(x, y, 26, { ...LAMPADA, quanto: 0.85 * a * (1 - dolce((o - 69.8) / 1.0)) }); } }
        Q.riga(M, o, o > 24.4 ? N.fiamma(o) : null, o > 24.4 ? N.chi(o) : null); if (rampa && s < 1) B(o, dentro); if (sera) { M.tavola(sera, R, { quanto: s }); const a = N.spenta(o); if (a > 0) { const [x, y, m] = N.lume(o); M.lume(x, y, 26 * (m / 36) ** 0.7, { ...LAMPADA, quanto: 0.85 * a }); } }      // la lampada della rampa si spegne prima che in cima si accenda la sua: due insieme sarebbero due persone
      });
      M.sviluppa({ alone: 0.1, buio: t < 3 ? 1 - dolce((t - 0.3) / 2.2) : dolce((t - BUIO) / 1.9) }); return M.tela;      // si esce dal nero del capitolo prima, e alla fine ci si torna piano
    },
    sopra(K, c, t) { if (K.soloTesti || !N || !N.marte) return; const nome = (q, testo, da, a) => { const k = dolce((t - da) / 0.7) * (1 - dolce((t - a) / 0.7)); if (k > 0) nota(c, k, q[0] + 26, q[1] - 4, testo, { px: 42 }); }; nome(N.giove, 'Giove', 71.9, 74.3); nome(N.marte, 'Marte', 83.8, 88.9); },      // Marte prende il nome appena spunta: per due secondi sembrava un lumino ai piedi di chi guarda
  };
};
