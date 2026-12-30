// La colonna sonora dei video lunghi: un'armonia che cammina. A ogni tappa l'accordo cambia, sotto la voce si ritira, ogni tanto tace, e alla fine torna a casa.
// La musica dell'app è un accordo solo che respira: nell'app va bene, perché chi guarda si muove; in un film di tre minuti e mezzo assilla.
// Gli strumenti sono quelli di Kosmico (synth.js), le note sono in intonazione giusta: rapporti semplici con il Re dell'app.
import { TONICA } from '/kosmico/js/harmony.js';
import { creaRig, pluck, rng } from '/kosmico/js/synth.js';

// le note, come rapporti con Re3. Il Mi è doppio: sopra il La è 9/8, nell'accordo di Mi minore è 10/9 (così ogni accordo è puro)
const N = { re: 1, mi: 9 / 8, mim: 10 / 9, fa: 6 / 5, fad: 5 / 4, sol: 4 / 3, la: 3 / 2, sib: 8 / 5, si: 5 / 3, dod: 15 / 8 };
const nota = (s) => { const m = /^([a-z]+)(\d)$/.exec(s); return TONICA * N[m[1]] * 2 ** (+m[2] - 3); };      // l'ottava cambia sul Re: «la2» è il La sotto il Re3

// «Come è nato l'universo», l'apertura (origini.mjs). I secondi seguono la voce del capitolo: se si sposta una frase nel copione, si sposta anche qui.
// Nel trailer la voce entra `via` secondi prima, e la musica con lei; in fondo il Re del titolo resta finché si legge la locandina, e l'arpa torna a casa
const origini = (via) => { const T = via > 0, s = (t) => Math.max(0.2, t - via); return {
  accordi: [
    [0.3, 13.2, 're2 la2 re3 la3', 0.5, T ? 2.0 : 3.2],         // la rampa al tramonto: Re e La, senza terza. Non è né lieto né triste: è antico
    [15.0, 27.6, 'si2 fad3 la3 re4', 0.52, 1.8],                // la notte, e la domanda: Si minore settima
    [29.6, 45.2, 'sol2 re3 si3 fad4 la4', 0.54, 1.8],           // kósmos, l'ordine: Sol, largo e caldo
    [46.9, 57.4, 'la2 mi3 la3 re4 mi4', 0.6, 2.0],              // si parte: La sospeso, aspetta
    [58.9, 62.6, 'fad2 dod3 la3 mi4', 0.68, 1.4, 2.4],          // più lontano, più indietro: Fa diesis minore
    [62.4, 67.3, 'la2 mi3 dod4 la4 mi5', 0.74, 2.4, 2.4],       // la prima luce: La maggiore. Entra sotto le ultime parole, così quando la voce tace la musica c'è già e cresce durante la corsa (partendo dopo, lì restava un secondo e mezzo di vuoto)
    [67.9, T ? 73.9 : 70.6, 're2 la2 re3 la3 fad4 mi5', 0.74, 1.5, T ? 3.6 : 4.2],      // il titolo: Re, il più largo di tutti, e finalmente con la terza
  ].map(([a, b, ...x]) => [s(a), s(b), ...x]),
  note: [
    [1.1, 're3', 8], [2.3, 'la3', 7], [14.7, 're4', 6],
    [19.3, 'si3', 7], [20.7, 'fad4', 6], [22.7, 'la4', 5, 'c'], [25.0, 're5', 5, 'c'],      // le stelle, una per volta
    [30.0, 'sol3', 8], [31.4, 're4', 7], [33.2, 'si4', 6], [36.8, 'fad4', 6], [40.2, 'la4', 5, 'c'], [43.4, 're5', 5, 'c'],
    [47.2, 'la3', 8], [48.5, 'mi4', 7], [52.9, 'la4', 6], [55.6, 're5', 5, 'c'],
    [59.2, 'fad3', 7], [61.1, 'dod5', 5, 'c'],
    [64.4, 'la3', 7], [65.1, 'mi4', 7], [65.9, 'dod5', 7], [67.9, 're3', 9], [68.3, 'la4', 6], [69.0, 're4', 8], [69.8, 'fad4', 8], [70.7, 'la4', 7],
    ...(T ? [[72.4, 're5', 6, 'c'], [74.0, 're3', 8]] : []),
  ].map(([t, ...x]) => [s(t), ...x]),
}; };

// accordi: [inizio, fine (poi si spegne piano), note dal basso, quanto riverbero, salita in secondi, discesa (4,6 se non è scritta)]
// note: [quando, nota, forza, timbro]: 'a' arpa, 'c' cristallo
export const COLONNE = {
  // per gli Short a giro continuo, lunghi D secondi: Re, Si minore, Sol, La sospeso. L'ultima nota è il Do diesis, la sensibile: chiama il Re, e il Re è l'inizio del video
  giro: (D) => { const q = D / 4, su = (k, L) => L.map(([t, ...x]) => [k * q + t * q / 8.1, ...x]); return {
    accordi: [[0, q - 0.6, 're3 la3 re4 fad4', 0.44, 1.1, 3.4], [q, 2 * q - 0.5, 'si2 fad3 la3 re4', 0.48, 1.6, 3.6], [2 * q, 3 * q - 0.5, 'sol2 re3 si3 fad4 la4', 0.52, 1.6, 3.6], [3 * q, 4 * q - 0.7, 'la2 mi3 la3 re4 mi4', 0.5, 1.6, 2.6]],
    note: [...su(0, [[0.05, 're3', 9], [1.1, 'la3', 8], [2.3, 'mi4', 7], [3.7, 'fad4', 7], [5.6, 'la4', 5, 'c']]), ...su(1, [[0.4, 'si3', 8], [1.7, 'fad4', 7], [3.4, 'la4', 6], [5.4, 're5', 5, 'c']]), ...su(2, [[0.4, 'sol3', 8], [1.6, 're4', 7], [3.0, 'si4', 7], [4.9, 'fad4', 6]]), ...su(3, [[0.4, 'la3', 8], [1.9, 'mi4', 7], [3.6, 're4', 7], [5.2, 'mi4', 6], [6.7, 'dod4', 7]])],
  }; },
  bordo: {
    accordi: [
      [0, 8.5, 're3 la3 re4 fad4', 0.42, 1.8],                    // la Terra: casa
      [16.6, 27.5, 'si2 fad3 la3 re4', 0.46, 1.6],                // la Luna: Si minore settima
      [29.3, 41.5, 'sol2 re3 si3 fad4 la4', 0.5, 1.7],            // il Sole e Saturno: Sol, largo e caldo
      [43.1, 51.5, 'mim2 si2 sol3 re4 fad4', 0.54, 1.5],          // Nettuno e le stelle vicine: Mi minore, più freddo
      [57.5, 71, 'la2 mi3 la3 re4 mi4', 0.6, 2.0],                // verso la Via Lattea: La sospeso, aspetta
      [74.7, 85, 'fad2 re3 la3 re4 fad4', 0.62, 1.7],             // Andromeda: di nuovo Re, ma appoggiato sul Fa diesis
      [89.9, 102.5, 'sol2 re3 si3 fad4 dod5', 0.68, 2.0],         // Laniakea: Sol con la quarta aumentata, la meraviglia
      [109.4, 119.5, 'si2 fad3 re4 la4 dod5', 0.7, 1.7],          // i fili di galassie: Si minore nona
      [129.1, 134.5, 'fad2 dod3 la3 mi4', 0.72, 1.6],             // più rosso, più antico: Fa diesis minore, poi il buio, senza musica
      [142.7, 148.9, 'la2 mi3 dod4 la4 mi5', 0.74, 3.6, 2.6],          // la prima luce: La maggiore, che nasce piano
      [149.4, 163.6, 're2 la2 re3 la3 fad4 mi5', 0.74, 1.4],      // l'universo osservabile: Re, il più largo di tutti
      [164.2, 172, 'sol2 re3 sib3 re4 la4', 0.74, 1.8],           // oltre l'orizzonte: Sol minore, una luce diversa
      [178.3, 186, 'sib2 fa3 re4 fa4 la4', 0.72, 1.6],            // le bolle: Si bemolle, la tonalità di qualcun altro; poi silenzio
      [191.9, 194.9, 'la2 mi3 re4 la4', 0.62, 1.4, 1.6],          // il ritorno: La sospeso…
      [195.8, 198.2, 'la2 mi3 dod4 la4', 0.56, 1.1, 2],           // …che si scioglie
      [198.5, 203.5, 're3 la3', 0.46, 1.6],                       // casa, appena accennata sotto le ultime parole
      [207.7, 213.4, 're2 re3 la3 re4 fad4', 0.5, 1.6],           // e l'accordo dell'inizio, intero
    ],
    note: [
      [0.7, 're3', 9], [1.6, 'la3', 8], [2.6, 'mi4', 7], [3.7, 'fad4', 7],
      [17.2, 'si3', 8], [18.5, 'fad4', 7], [20.3, 'la4', 5, 'c'], [21.6, 're5', 7, 'c'], [23.4, 'fad4', 5],      // 21,6: la luce della Luna tocca la Terra
      [29.4, 'fad5', 6, 'c'], [30.2, 'sol3', 8], [31.4, 're4', 7], [33.0, 'si4', 7], [35.2, 'fad4', 6], [36.9, 'la4', 6],
      [43.6, 'mim5', 7, 'c'], [44.6, 'si3', 7], [45.9, 'sol4', 6],
      [57.9, 'la3', 8], [59.2, 'mi4', 7], [61.0, 'la4', 7], [62.7, 're5', 6], [64.6, 'mi5', 5, 'c'],
      [75.1, 'fad3', 8], [76.3, 're4', 7], [77.7, 'la4', 7], [79.2, 'fad5', 5, 'c'],
      [90.4, 'sol3', 8], [91.7, 'fad4', 7], [93.4, 'dod5', 7], [95.4, 'si4', 5, 'c'],
      [109.8, 'si3', 7], [111.1, 'fad4', 7], [112.8, 'dod5', 6, 'c'],
      [129.6, 'fad3', 7], [131.4, 'mi4', 5],
      [143.5, 'mi5', 4, 'c'], [146.9, 'la3', 7], [147.7, 'mi4', 7], [148.5, 'dod5', 7], [149.5, 're3', 9], [149.9, 'la4', 6],
      [162.8, 'fad4', 7], [163.7, 're5', 6], [165.2, 'sib4', 7], [166.3, 'la4', 5, 'c'],
      [178.8, 'sib3', 7], [180.0, 'fa4', 7], [181.3, 'la4', 5, 'c'],
      [192.3, 'la3', 7], [193.3, 're4', 7], [194.5, 'la4', 6], [196.4, 'dod5', 7], [197.5, 'mi5', 5, 'c'],
      [198.8, 're3', 7],
      [208.0, 're3', 9], [208.6, 'la3', 8], [209.3, 're4', 8], [210.2, 'fad4', 8], [211.4, 'la4', 7], [213.0, 'mi5', 6, 'c'], [214.9, 're5', 6, 'c'],
    ],
  },
  'origini-1': origini(0), 'origini-trailer': origini(1),
};

// una voce dell'accordo: un'onda morbida (sette parziali) con due compagne appena scostate, una per lato. Poche: due onde uguali e scordate, sommate, pulsano — ed era il ronzio
function canto(rig, r, t0, t1, f, g, sale, pan, scende = 4.6) {
  const ctx = rig.ctx, fine = t1 + scende, onda = ctx.createPeriodicWave(new Float32Array(8), Float32Array.from([0, 1, 0.4, 0.18, 0.09, 0.05, 0.028, 0.016]));
  const inv = ctx.createGain(), flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.Q.value = 0.2; inv.gain.value = 0;
  const su = Float32Array.from({ length: 64 }, (_, i) => g * (0.5 - 0.5 * Math.cos(Math.PI * i / 63))), giu = Float32Array.from({ length: 64 }, (_, i) => g * (0.5 + 0.5 * Math.cos(Math.PI * i / 63)) ** 1.4);
  inv.gain.setValueCurveAtTime(su, t0, sale); inv.gain.setValueCurveAtTime(giu, Math.max(t1, t0 + sale + 0.01), scende);
  const alto = Math.min(2400, 420 + f * 3.2); flt.frequency.setValueAtTime(Math.min(alto, 300 + f * 1.2), t0); flt.frequency.linearRampToValueAtTime(alto, t0 + sale * 1.5); flt.frequency.linearRampToValueAtTime(260 + f, fine);
  for (const [cent, amp, lato] of [[0, 1, 0], [-2.2, 0.17, -0.6], [2.7, 0.17, 0.6]]) {
    const o = ctx.createOscillator(), a = ctx.createGain(), p = ctx.createStereoPanner(), l = ctx.createOscillator(), lg = ctx.createGain(); o.setPeriodicWave(onda); o.frequency.value = f; o.detune.value = cent; a.gain.value = amp; p.pan.value = Math.max(-1, Math.min(1, pan + lato));
    l.frequency.value = 0.05 + 0.06 * r(); lg.gain.value = 1.1; l.connect(lg); lg.connect(o.detune);      // respira: un centesimo in su e in giù, lentissimo e mai uguale
    o.connect(a); a.connect(p); p.connect(flt); for (const x of [o, l]) { x.start(t0); x.stop(fine + 0.1); }
  }
  flt.connect(inv); inv.connect(rig.bus);
}

// `giro`: la colonna si suona tre volte di fila e si tiene quella di mezzo, che comincia con la coda della precedente e finisce dove comincia la successiva
export async function suona(id, D, SR = 48000, giro = false) {
  const C = typeof COLONNE[id] === 'function' ? COLONNE[id](D) : COLONNE[id], n = Math.round(D * SR), ctx = new OfflineAudioContext(2, giro ? 3 * n : n, SR), rig = creaRig(ctx, { volume: 0.8 }); let r;
  for (let g = 0; g < (giro ? 3 : 1); g++) { r = rng(20261226); const da = g * n / SR;
  for (const [t0, t1, note, riv, sale, scende] of C.accordi) {
    const F = note.split(' ').map(nota); rig.mood(da + t0, { cut: 5200, send: riv });
    F.forEach((f, i) => canto(rig, r, da + t0 + i * 0.09, da + t1, f, 0.062 * Math.min(1.35, (330 / f) ** 0.42), sale, F.length > 1 ? (i % 2 ? 1 : -1) * 0.12 * i : 0, scende));
  }
  for (const [t, nt, forza, timbro] of C.note) pluck(rig, da + t, nota(nt), { gain: forza / 100, timbre: timbro === 'c' ? 'cristallo' : 'arpa', dur: timbro === 'c' ? 4.4 : 3.6, pan: r() * 0.9 - 0.45 });
  }
  const b = await ctx.startRendering(); return [0, 1].map((c) => (giro ? b.getChannelData(c).slice(n, 2 * n) : b.getChannelData(c)));
}
