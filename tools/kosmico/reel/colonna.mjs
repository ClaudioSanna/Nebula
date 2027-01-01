// La colonna sonora dei video lunghi: un'armonia che cammina. A ogni tappa l'accordo cambia, sotto la voce si ritira, ogni tanto tace, e alla fine torna a casa.
// La musica dell'app è un accordo solo che respira: nell'app va bene, perché chi guarda si muove; in un film di tre minuti e mezzo assilla.
// Gli strumenti sono quelli di Kosmico (synth.js), le note sono in intonazione giusta: rapporti semplici con il Re dell'app.
import { TONICA } from '/kosmico/js/harmony.js';
import { creaRig, pluck, rng } from '/kosmico/js/synth.js';

// le note, come rapporti con Re3. Il Mi è doppio: sopra il La è 9/8, nell'accordo di Mi minore è 10/9 (così ogni accordo è puro)
const N = { re: 1, mi: 9 / 8, mim: 10 / 9, fa: 6 / 5, fad: 5 / 4, sol: 4 / 3, la: 3 / 2, sib: 8 / 5, si: 5 / 3, do: 9 / 5, dod: 15 / 8 };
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
// note: [quando, nota, forza, timbro, durata]: 'a' arpa, 'c' cristallo, 'm' monocordo (una corda vera, al centro: quella che si vede). La durata serve a lei, e all'arpa quando una nota deve spegnersi prima del solito
export const COLONNE = {
  // per gli Short a giro continuo, lunghi D secondi: Re, Si minore, Sol, La sospeso. L'ultima nota è il Do diesis, la sensibile: chiama il Re, e il Re è l'inizio del video
  giro: (D) => { const q = D / 4, su = (k, L) => L.map(([t, ...x]) => [k * q + t * q / 8.1, ...x]); return {
    accordi: [[0, q - 0.6, 're3 la3 re4 fad4', 0.44, 1.1, 3.4], [q, 2 * q - 0.5, 'si2 fad3 la3 re4', 0.48, 1.6, 3.6], [2 * q, 3 * q - 0.5, 'sol2 re3 si3 fad4 la4', 0.52, 1.6, 3.6], [3 * q, 4 * q - 0.7, 'la2 mi3 la3 re4 mi4', 0.5, 1.6, 2.6]],
    note: [...su(0, [[0.05, 're3', 9], [1.1, 'la3', 8], [2.3, 'mi4', 7], [3.7, 'fad4', 7], [5.6, 'la4', 5, 'c']]), ...su(1, [[0.4, 'si3', 8], [1.7, 'fad4', 7], [3.4, 'la4', 6], [5.4, 're5', 5, 'c']]), ...su(2, [[0.4, 'sol3', 8], [1.6, 're4', 7], [3.0, 'si4', 7], [4.9, 'fad4', 6]]), ...su(3, [[0.4, 'la3', 8], [1.9, 'mi4', 7], [3.6, 're4', 7], [5.2, 'mi4', 6], [6.7, 'dod4', 7]])],
  }; },
  // «Come si esce dall'Inferno»: una nota per ogni cerchio, giù per la scala pentatonica di Re minore. In fondo i due si capovolgono, e si capovolge anche la scala:
  // gli stessi passi, presi dal basso, fanno la pentatonica di Re maggiore. Nessuna nota nuova: la tristezza di prima, guardata dall'altra parte. Il buco nero rifà lo stesso cammino di corsa, e il rimbalzo lo rimanda indietro.
  // I secondi dei cerchi e della salita vengono dalla strada disegnata in dante.mjs (li calcola la scena): se cambia la voce, cambiano anche qui
  'dante': {
    accordi: [
      [0, 1.5, 're2 la2 re3 la3 fad4', 0.62, 0.9, 1.8],           // «a riveder le stelle»: Re
      [3.1, 8.1, 're2 la2 re3 fa3 la3', 0.5, 1.6, 2.2],           // l'Inferno: Re minore
      [9.4, 11.2, 're2 la2 re3 la3', 0.6, 1.0, 1.5],              // si girano: Re e La, senza terza. Né minore né maggiore
      [11.8, 14.3, 're2 la2 re3 fad3 la3', 0.6, 1.0, 1.5],        // la salita: la terza è diventata maggiore
      [14.9, 16.2, 'si2 fad3 si3 re4', 0.55, 1.0, 1.3],           // gli sembra di tornare indietro: Si minore
      [17.0, 19.2, 'sol2 re3 sol3 si3 re4', 0.6, 1.2, 1.5],       // invece sta uscendo: Sol
      [19.9, 21.9, 're2 la2 re3 la3 fad4 la4', 0.74, 1.3, 1.5],   // il buco rotondo, e il cielo: Re, largo
      [22.9, 27.2, 'sib2 fa3 sib3 re4', 0.6, 1.4, 1.4],           // il libro di Rovelli: Si bemolle. Lo stesso Re, in un'altra casa
      [28.0, 29.9, 're2 la2 re3 fa3', 0.45, 1.3, 0.6],            // si cade: di nuovo Re minore, poi niente
      [31.0, 32.3, 're2 la2 re3', 0.7, 0.35, 1.4],                // il rimbalzo
      [33.4, 35.3, 're2 la2 re3 la3 fad4 la4', 0.74, 1.2, 1.5],   // il cerchio di stelle
      [35.9, 37.3, 'si2 fad3 la3 re4', 0.55, 1.1, 1.2],           // soltanto un'idea
      [38.0, 39.7, 'sol2 re3 si3 re4', 0.55, 1.1, 1.5],           // l'ultimo verso è già scritto
      [40.1, 41.3, 'la2 mi3 la3 mi4', 0.6, 1.0, 1.4],             // La, e il Re che le sta sopra scende al Do diesis: aspetta il Re che apre il video
    ],
    note: [
      [0.35, 'la4', 6, 'c'], [0.9, 're5', 6, 'c'],
      [5.23, 'la4', 12], [5.69, 'sol4', 12], [6.04, 'fa4', 12], [6.36, 're4', 12], [6.65, 'do4', 12], [6.94, 'la3', 12], [7.23, 'sol3', 12], [7.53, 'fa3', 12], [7.93, 're3', 12], [8.51, 're2', 15],      // i nove cerchi, e il centro
      [11.87, 're3', 12], [12.31, 'mi3', 12], [12.75, 'fad3', 12], [13.06, 'la3', 12], [13.37, 'si3', 12], [13.66, 're4', 12], [13.97, 'mi4', 12], [14.33, 'fad4', 11], [14.84, 'la4', 10],      // su: gli stessi passi
      [17.5, 'sol3', 8], [18.4, 're4', 8], [20.0, 're4', 8], [20.5, 'la4', 7], [20.95, 're5', 6, 'c'], [21.35, 'fad5', 6, 'c'], [21.75, 'la5', 5, 'c'],
      [24.3, 'sib3', 7], [25.9, 're4', 7], [26.9, 'fa4', 6],
      [28.3, 'la4', 11, 'a', 1.5], [28.66, 'sol4', 11, 'a', 1.4], [28.98, 'fa4', 11, 'a', 1.3], [29.25, 're4', 11, 'a', 1.2], [29.48, 'do4', 11, 'a', 1.1], [29.67, 'la3', 11, 'a', 1.0], [29.83, 'sol3', 11, 'a', 0.9], [29.95, 'fa3', 11, 'a', 0.8], [30.05, 're3', 12, 'a', 0.9],      // di corsa, sempre più in fretta
      [31.07, 're2', 16], [31.27, 're3', 12], [31.38, 'mi3', 11], [31.52, 'fad3', 11], [31.7, 'la3', 11], [31.92, 'si3', 11], [32.18, 're4', 11], [32.48, 'mi4', 10], [32.82, 'fad4', 10], [33.2, 'la4', 9],      // e al contrario, rallentando
      [34.2, 're5', 6, 'c'], [34.5, 'fad5', 6, 'c'], [34.85, 'la5', 5, 'c'],
      [36.1, 'si3', 7], [36.7, 'fad4', 6, 'a', 1.6], [38.5, 'sol3', 7], [39.2, 're4', 7], [40.2, 'la3', 7], [40.7, 're4', 8, 'a', 0.9], [41.36, 'dod4', 8],      // la sensibile: chiama il Re
    ],
  },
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
  // «Il racconto che regge», il secondo capitolo (origini.mjs). I secondi seguono la voce: se nel copione si sposta una frase, si sposta anche qui.
  // Si parte dal La maggiore della prima luce, e ci si torna quando l'antenna di Holmdel la sente. In mezzo: le onde di suono sono gli armonici di un Re, come in una canna d'organo;
  // i raddoppi dell'inflazione sono ottave; mentre si ascolta il fruscio la musica tace; e in fondo non si torna a casa, perché il capitolo finisce su una domanda.
  'origini-2': {
    accordi: [
      [0.6, 10.6, 'la2 mi3 la3 dod4 mi4', 0.6, 2.6],              // la prima luce: La maggiore, che nasce piano
      [11.6, 19.6, 'fad2 dod3 la3 mi4', 0.62, 1.8],               // è partita 13,8 miliardi di anni fa: Fa diesis minore, più antico
      [20.2, 27.3, 'si2 fad3 la3 re4', 0.6, 1.6],                 // più in là, la nebbia: Si minore
      [28.1, 41.6, 'sol2 re3 si3 fad4', 0.62, 1.8],               // più vicino, più denso, più caldo: Sol, largo
      [42.7, 47.6, 'mim2 si2 sol3 re4', 0.6, 1.6],                // la luce prigioniera: Mi minore
      [48.2, 54.6, 'la2 mi3 la3 re4 mi4', 0.6, 1.8],              // lo spazio si allarga: La sospeso, aspetta…
      [55.2, 62.4, 're2 la2 re3 fad3 la3 re4', 0.62, 1.8],        // …e la nebbia si dirada: Re
      [63.6, 69.1, 're2 la2 re3 la3', 0.7, 1.4],                  // le onde di suono: quinte vuote, la canna d'organo
      [69.0, 75.4, 're2 la2 fad3 la3 dod4 mi4', 0.7, 1.6],        // le macchie che hanno lasciato: lo stesso Re, con i suoi colori
      [77.3, 82.9, 'si2 fad3 re4 la4', 0.6, 1.6],                 // l'abbiamo capito un poco alla volta
      [83.6, 90, 'sol2 re3 si3 fad4 la4', 0.64, 1.8],             // le galassie si allontanano: Sol, che si apre
      [90.6, 97, 'la2 mi3 dod4 la4', 0.6, 1.6],                   // lo spazio che cresce
      [97.8, 104.2, 'fad2 dod3 la3 mi4', 0.62, 1.5],              // Lemaître riavvolge il film
      [105.7, 112.4, 're2 la2 re3 la3 fad4 mi5', 0.74, 0.5, 5],   // un inizio: Re, il più largo, che arriva con il lampo
      [112.4, 118.4, 'si2 fad3 la3 re4', 0.66, 1.8, 5],           // i soli che si spengono piano
      [119.2, 126.8, 'sol2 re3 sib3 re4', 0.6, 1.5],              // chi non ci credeva: Sol minore
      [127, 131.6, 'la2 mi3 la3 re4', 0.58, 1.4],                 // per farsi capire… La sospeso
      [131.9, 135.2, 're3 la3 re4 fad4', 0.5, 0.6, 3],            // …due parole
      [135.5, 139.6, 'si2 fad3 re4 fad4', 0.6, 1.4],              // nessun botto, nessuna esplosione in un punto
      [139.8, 142.4, 'sol2 re3 si3 re4', 0.58, 1.2, 3.4],         // ma il nome è rimasto
      [143.3, 149, 're3 la3 mi4 fad4', 0.56, 1.6],                // la prova, per caso
      [149.4, 158.6, 'mim2 si2 sol3 re4', 0.6, 1.8],              // l'antenna che non voleva stare zitta; poi silenzio: si ascolta il fruscio
      [166.3, 172.4, 'la2 mi3 sol3 dod4', 0.56, 1.5],             // un guasto, i piccioni: La settima, leggero
      [172.6, 183.4, 'la2 mi3 dod4 la4 mi5', 0.74, 2.4, 5],       // era la prima luce: il La dell'inizio
      [184.7, 190.9, 'fad2 re3 la3 re4 fad4', 0.62, 1.6],         // un'altra prova, nella materia
      [191.1, 198.3, 'sol2 re3 si3 fad4 la4', 0.64, 1.6],         // il forno dei primi venti minuti: Sol, caldo
      [198.4, 203.6, 'la2 mi3 la3 dod4', 0.58, 1.4, 3.5],         // la quantità che misuriamo
      [204.7, 211.8, 'si2 fad3 la3 re4', 0.6, 1.6],               // un capitolo in più
      [212.2, 216.1, 'sol2 re3 si3 re4 la4', 0.7, 3.5, 2.5],      // l'inflazione: cresce per tutto lo zoom
      [216.1, 222.6, 're2 la2 re3 la3 fad4', 0.72, 0.5, 4],       // la vampa: Re, largo; e resta sotto «il cielo uguale in ogni direzione»
      [222.7, 226, 'la2 mi3 la3 re4', 0.6, 1.2, 3.5],             // ma una prova ancora non c'è: La sospeso, non si scioglie
      [226.8, 231, 're3 la3 re4 fad4 la4', 0.56, 1.4],            // la storia regge: Re
      [231.2, 240, 'sol2 re3 sib3 re4 la4', 0.7, 1.8],            // la materia oscura e l'energia oscura: Sol minore, una luce che non conosciamo
      [240.4, 244.4, 'mim2 si2 sol3 re4 fad4', 0.66, 1.4],        // indietro, fino all'inizio
      [244.6, 250.6, 'sib2 fa3 re4 fa4 la4', 0.72, 1.6],          // le due teorie che si contraddicono: Re-La contro Si bemolle-Fa
      [250.8, 257.4, 'la2 mi3 re4 la4', 0.62, 1.4, 2.2],          // non lo sa nessuno
      [259.4, 263, 're3 la3 mi4', 0.5, 1.4, 3],                   // chi ha provato a immaginarlo: quinte aperte, una domanda
    ],
    note: [
      [0.8, 'la3', 8], [1.8, 'mi4', 7], [2.9, 'dod5', 6], [4.1, 'mi5', 5, 'c'], [5.4, 'la4', 5],
      [27.3, 'fad4', 5], [47.5, 'sol4', 5],
      [60.9, 're4', 7], [61.7, 'la4', 6], [62.6, 're5', 6, 'c'],
      [63.9, 're3', 8], [64.9, 're4', 7], [65.9, 'la4', 7], [66.9, 're5', 6], [67.9, 'fad5', 5, 'c'],      // gli armonici del Re, uno dopo l'altro: 1, 2, 3, 4, 5
      [75.2, 'la4', 6], [76.2, 'mi5', 5, 'c'], [96.9, 'dod5', 5, 'c'],
      [105.95, 're3', 9], [106.3, 'la3', 8], [106.8, 're4', 8], [107.5, 'fad4', 7], [108.6, 'la4', 6], [110.2, 'mi5', 5, 'c'],
      [117.6, 'fad4', 6], [118.5, 'si3', 6],
      [131.9, 're3', 8], [141.6, 'si4', 5, 'c'], [142.5, 're4', 6],
      [172.8, 'la3', 7], [173.8, 'mi4', 7], [175.0, 'dod5', 6], [176.6, 'mi5', 5, 'c'], [182.4, 'la4', 5, 'c'], [183.6, 'dod5', 4, 'c'],      // le note dell'inizio
      [203.2, 'mi4', 6], [204.0, 'la4', 5],
      [212.4, 're3', 7], [213.3, 're4', 7], [214.2, 're5', 6, 'c'], [215.1, 're6', 5, 'c'],      // raddoppiare è salire di un'ottava
      [216.3, 're3', 8], [216.75, 'la3', 7], [217.4, 're4', 6], [219.2, 'la3', 6], [220.0, 'fad4', 5], [221.0, 'la4', 5, 'c'],
      [225.1, 're4', 6], [226.0, 'mi4', 5], [240.3, 'si3', 6],
      [262.0, 'la3', 6], [263.0, 'mi4', 5], [264.2, 'la4', 4, 'c'],
    ],
  },
  // «Un inizio, ma diverso», il terzo capitolo. Due metà che si guardano: finché si parla di Hawking le armonie restano aperte (il tempo si ferma: La sospeso); nello specchio tutto è scritto due volte, in avanti e all'indietro.
  // «Specchio»: dal Re4 due note alla volta, una quinta sopra e una quinta sotto, un'ottava sopra e una sotto. Nel mezzo giro la melodia sale in avanti, e di là scende con le stesse note alla rovescia. Il carillon di Alice, quando la memoria torna indietro, si suona dal fondo
  'origini-3': {
    accordi: [
      [0.4, 9.57, 're2 la2 re3 mi3 la3', 0.6, 2.8],                // la campana del Big Bang: quinte aperte
      [10.46, 13.8, 'si2 fad3 la3 re4', 0.62, 1.6],                // la punta: un primo istante
      [14.02, 19.58, 'sol2 re3 si3 fad4', 0.62, 1.6],               // …che si arrotonda: Sol, largo
      [19.89, 26.26, 'la2 mi3 la3 re4 mi4', 0.66, 2.0],             // il tempo smette di comportarsi da tempo: La sospeso, non va da nessuna parte
      [26.98, 34.31, 're2 la2 fad3 la3 re4', 0.62, 1.7],            // la Terra: Re, a casa
      [35.16, 41.86, 'sol2 re3 si3 re4 la4', 0.64, 1.6, 3.0],       // più a sud del Polo Sud
      [46.04, 49.68, 're2 la2 re3 fad3 la3', 0.7, 2.2, 3.4],        // nato dal nulla: cresce con lui
      [50.31, 56.44, 'si2 fad3 la3 re4', 0.6, 1.6],                 // nulla, una parola latina
      [57.05, 62.34, 'sib2 fa3 re4 la4', 0.72, 2.0],                // il nulla che non è proprio nulla: Si bemolle, un altro paese
      [62.64, 66.04, 'la2 mi3 la3 re4', 0.66, 1.4, 3.0],            // nessuno lo sa dire: sospeso
      [67.44, 72.67, 'sol2 re3 la3 re4', 0.62, 2.0],                // lo zero che diventa una cornice
      [73.07, 76.09, 'sol2 re3 la3 mi4', 0.66, 1.4],                // uno specchio: quinte sopra e quinte sotto
      [76.49, 84.22, 'sol2 re3 si3 fad4 la4', 0.68, 1.8],           // il gemello
      [84.62, 91.81, 'si2 fad3 re4 la4', 0.74, 2.4, 4],             // la vertigine: si gira attorno
      [92.63, 98.68, 're3 la3 re4 fad4', 0.6, 1.6],                 // il libro di Alice
      [98.99, 103.86, 'la2 mi3 la3 re4', 0.62, 1.4, 3.0],           // la memoria della Regina: La sospeso, così il carillon può passarci sopra in un verso e nell'altro
      [104.69, 110.38, 're2 la2 fad3 la3 mi4', 0.66, 2.0],          // la Terra e i neutrini: Re, con una nona che brilla
      [110.87, 113.7, 'sol2 re3 si3 la4', 0.64, 1.6, 4.6],         // potranno darle torto: non si chiude
    ],
    note: [
      [0.7, 're3', 8], [1.79, 'la3', 7], [2.99, 'mi4', 6], [4.39, 'la4', 5, 'c'], [5.59, 're4', 5],
      [13.16, 're5', 5, 'c'], [13.69, 'si4', 5, 'c'],
      [26.13, 'mi4', 5], [26.56, 're4', 6], [33.76, 'fad4', 6], [34.42, 'la4', 5, 'c'],
      [42.28, 're5', 6], [42.64, 'la4', 6], [42.97, 'fad4', 6], [43.28, 're4', 6], [43.55, 'la3', 6], [43.8, 'fad3', 6], [44.05, 're3', 7],      // la Terra che scola via: si scende
      [46.2, 're3', 9], [48.4, 'la3', 7], [48.99, 're4', 7], [49.58, 'fad4', 6],
      [56.24, 'la4', 5, 'c'], [56.59, 're4', 5, 'c'], [56.95, 'la3', 5],      // solo note che stanno in tutti e due gli accordi: il Fa diesis, rimasto in aria, urterebbe il Fa del nulla
      [65.54, 're4', 6], [66.34, 'la4', 6, 'c'], [67.14, 're5', 6, 'c'],
      [72.47, 're4', 5],
      [74.83, 're4', 8], [75.29, 'la4', 7], [75.29, 'sol3', 7], [75.74, 're5', 7, 'c'], [75.74, 're3', 7],      // specchio: la stessa distanza sopra e sotto
      [84.52, 're4', 7], [84.97, 'fad4', 7], [85.42, 'la4', 7], [85.87, 're5', 7, 'c'], [86.76, 'fad5', 6, 'c'], [87.66, 're5', 7, 'c'], [88.11, 'la4', 7], [88.57, 'fad4', 7], [89.03, 're4', 7],      // la melodia che al giro di boa torna indietro
      [89.97, 'la3', 6], [90.95, 're4', 6], [91.91, 'mi4', 5, 'c'],
      [92.82, 're5', 5, 'c'], [94.31, 'la4', 5, 'c'], [95.41, 're5', 5, 'c'], [95.66, 'mi5', 5, 'c'], [95.91, 'fad5', 5, 'c'], [98.53, 'mi5', 5, 'c'], [98.79, 'la4', 5, 'c'],
      [103.14, 'la4', 5, 'c'], [103.4, 'mi5', 5, 'c'], [103.66, 'fad5', 5, 'c'], [103.91, 'mi5', 5, 'c'], [104.17, 're5', 5, 'c'], [104.48, 're4', 7],      // il carillon, dal fondo
      [107.16, 'la4', 4, 'c'], [107.85, 'mi5', 4, 'c'], [110.28, 're5', 4, 'c'], [110.67, 'si4', 4, 'c'],
      [113.89, 'la3', 6], [114.77, 'mi4', 5], [115.85, 'la4', 4, 'c'],
    ],
  },
  // «C'era un prima?» (origini.mjs, prima.mjs). Le idee di oggi stanno in Re maggiore e attorno; le parole antiche e l'affresco in Re minore (Si bemolle, Fa, Sol minore): fra un mondo e l'altro c'è sempre un respiro, perché il Fa e il Fa diesis insieme urtano.
  // Tre cose si sentono più che spiegarsi. Zenone: a ogni metà della strada l'arpa sale di un'ottava, ed è quello che poi Pitagora dice della corda. L'affresco che torna «tutto identico» ha lo stesso accordo e le stesse quattro note di prima. E mentre si parla di Pitagora la musica tace: suona solo la sua corda, intera (Re), a metà (il Re sopra), a due terzi (il La)
  'origini-4': {
    accordi: [
      [0.4, 9.4, 're2 la2 re3 fad3 la3', 0.6, 2.8],               // il nostro universo, e il punto in fondo: casa
      [10.3, 14.6, 'si2 fad3 la3 re4', 0.64, 1.6, 2.2],           // un passaggio, e prima dell'altro
      [15.2, 21.06, 'mim2 si2 sol3 re4', 0.6, 1.9],                // un universo che si stringe: più freddo
      [21.54, 24.98, 'la2 mi3 sol3 re4', 0.66, 1.6, 3.0],           // senza fine: non trova dove posarsi
      [26.42, 34.57, 'si2 fad3 re4 la4', 0.7, 2.0],                 // i grani
      [35.28, 39.44, 'la2 mi3 la3 re4 mi4', 0.74, 1.8, 2.6],        // il limite: La sospeso, si ferma e aspetta
      [40.06, 43.99, 're2 la2 re3 fad3 la3 re4', 0.68, 1.3],        // il rimbalzo: tutto si riapre
      [45.58, 52.62, 'sol2 re3 la3 re4', 0.5, 2.0],                 // la corsa
      [54.5, 60.0, 're2 la2 re3 la3', 0.54, 1.8],                 // la divisione finisce
      [61.12, 68.24, 'si2 fad3 re4 la4 dod5', 0.72, 2.2],           // la membrana
      [69.07, 70.71, 'la2 mi3 la3 re4', 0.66, 1.5, 1.8],            // si avvicinano
      [71.11, 75.81, 're2 la2 fad3 la3 re4', 0.74, 1.4, 4.0],       // si toccano: un inizio. Poi il vuoto, senza musica
      [81.09, 86.26, 're2 la2 re3 fa3 la3', 0.6, 2.2, 1.8],         // ecpirosi: Re minore, una parola antica
      [86.88, 89.23, 'sol2 re3 sib3 re4', 0.62, 1.6, 2.2],          // la pira
      [89.82, 93.57, 'sib2 fa3 re4 fa4', 0.66, 1.4, 2.6],           // la parete si illumina
      [94.53, 97.56, 'sol2 re3 sib3 re4', 0.6, 1.4, 1.8],           // il grande incendio
      [98.84, 101.43, 'sib2 fa3 re4 fa4', 0.66, 1.4, 2.6],          // tutto identico
      [102.76, 106.86, 'fa2 do3 la3 do4 fa4', 0.6, 1.8, 1.6],       // Socrate, Platone, gli amici: Fa, il più umano
      [107.91, 115.85, 'sol2 re3 si3 re4 la4', 0.74, 2.0],         // si vola dentro il cielo dipinto, e l'accordo sale con noi: la notte vera, il cerchio
      [117, 120.3, 'mim2 si2 sol3 re4', 0.7, 1.8, 3.0],         // le stelle si spengono. Poi buio e silenzio
      [123.27, 126.44, 'la2 mi3 la3 mi4', 0.74, 2.0],               // soltanto luce
      [127.24, 133.18, 're3 la3 mi4 la4', 0.74, 2.4],               // né orologi né metri: sta sospesa in alto
      [134.6, 137.71, 're2 la2 fad3 la3', 0.72, 1.8],              // immenso…
      [138.57, 140.93, 're3 la3 fad4 la4', 0.72, 1.6, 2.4],         // …e minuscolo: lo stesso accordo, un'ottava sopra
      [142.26, 146.28, 'sol2 re3 si3 fad4 la4', 0.7, 1.6],          // la fine di uno è l'inizio dell'altro
      [147.18, 151.24, 'si2 re3 la3 re4', 0.68, 1.8, 3.0],           // gli eoni
      [151.7, 154.96, 'mim2 si2 sol3 re4', 0.68, 1.6, 2.0],
      [157.4, 159.3, 'sib2 fa3 re4 fa4', 0.66, 1.4, 1.5],         // Eraclito: l'accordo dell'affresco
      [160.06, 163.6, 're2 la2 re3 fa3 la3', 0.64, 1.6, 2.2],      // il cerchio si chiude
      [165.95, 171.08, 're3 la3 re4 la4', 0.6, 1.8],                // le corde: solo quinte e ottave
      [172.23, 178.65, 'sol2 re3 si3 re4', 0.6, 1.9],
      [179.17, 182.16, 'la2 mi3 la3 re4', 0.68, 1.8, 2.6],          // non era un punto
      [183.43, 188.37, 'si2 fad3 re4 la4', 0.74, 3.0, 2.0],         // accelera
      [189.09, 191.06, 're2 la2 re3 fad3 la3', 0.74, 1.2, 2.2],     // la svolta
      [193.75, 195.87, 'fa2 do3 la3 re4', 0.58, 1.6, 1.8],          // corda, in greco
      [196.18, 197.91, 'sol2 re3 sib3 re4', 0.58, 1.6, 2.0],        // il budello ritorto. Poi tace: suona la corda
      [208.61, 212.84, 're2 re3 la3 re4 fad4', 0.66, 2.0, 2.2],     // il mondo che risuona: gli armonici del Re
      [215.23, 217.03, 'sib2 fa3 re4 la4', 0.72, 1.6, 2.4],         // l'idea più strana
      [218.43, 222.23, 're2 la2 re3 fa3', 0.74, 2.0, 2.2],          // dentro, nel nero
      [224.43, 229.83, 'sol2 re3 si3 fad4 la4', 0.72, 2.2],         // lo spazio si apre
      [231.03, 234.83, 'si2 fad3 la3 re4', 0.7, 1.8, 2.2],          // come figli
      [236.33, 239.83, 'sol2 re3 si3 re4', 0.62, 1.8],              // materia
      [240.23, 244.23, 'la2 mi3 la3 re4 mi4', 0.64, 1.8, 2.6],      // il legno vivo, che cresce
      [245.64, 248.44, 're2 la2 re3 fad3 la3 re4', 0.72, 1.6, 2.8],      // mater, madre: il più largo di tutti
      [249.64, 253.03, 'sol2 re3 la3 re4', 0.7, 2.0, 4.0],          // senza prove: resta aperto
    ],
    note: [
      [0.7, 're3', 8], [2.0, 'la3', 7], [3.4, 'fad4', 6], [5.0, 'la4', 5, 'c'], [6.0, 're5', 4, 'c'], [11.3, 're5', 5, 'c'], [14.3, 're4', 6], [14.8, 'si3', 6],
      [21.25, 'si3', 6], [23.39, 'sol3', 6], [25.08, 'mi3', 6], [25.69, 're3', 6],      // cadendo si scende
      [29.47, 're5', 4, 'c'], [30.02, 'fad5', 4, 'c'], [30.5, 'la4', 4, 'c'], [30.92, 're5', 4, 'c'], [32.61, 'fad5', 4, 'c'], [33.22, 'la4', 4, 'c'], [33.8, 're5', 4, 'c'], [34.35, 'fad5', 4, 'c'], [34.87, 'la5', 4, 'c'],      // i grani, uno per uno
      [37.61, 'mi4', 6], [38.69, 're4', 6], [39.14, 'la3', 7],
      [40.15, 're3', 9], [40.48, 'la3', 8], [40.82, 're4', 8], [41.17, 'fad4', 8], [41.52, 'la4', 7], [41.98, 're5', 6, 'c'], [43.21, 'la5', 4, 'c'],      // e rimbalzando si sale
      [45.68, 're3', 8], [47.78, 're4', 8], [49.78, 're5', 7], [50.93, 're6', 5, 'c'], [52.05, 're6', 4, 'c'],      // metà, e ancora metà: ogni volta un'ottava
      [58.59, 'la3', 6], [59.34, 're3', 7], [59.34, 're4', 9],      // l'ultimo passo
      [62.24, 'si3', 6], [63.76, 'fad4', 6], [66.06, 'la4', 5, 'c'], [68.24, 'dod5', 5, 'c'],
      [71.11, 're3', 9], [71.16, 'la3', 8], [73.65, 'fad4', 6], [74.24, 'la4', 5, 'c'], [75.51, 're5', 5, 'c'],
      [76.69, 'la4', 4, 'c'], [77.39, 'mi4', 4, 'c'], [78.09, 're4', 4, 'c'], [80.03, 'la3', 5],      // gli ultimi lumi
      [81.03, 're3', 9], [84.06, 'la3', 6], [85.33, 'fa4', 6], [88.45, 're4', 5], [88.94, 'sib4', 4, 'c'], [89.42, 're5', 4, 'c'],
      [90.21, 're4', 6], [90.76, 'fa4', 6], [91.3, 'sib4', 6], [92.12, 'la4', 6],      // l'affresco
      [99.17, 're4', 6], [99.59, 'fa4', 6], [99.98, 'sib4', 6], [100.53, 'la4', 6],      // di nuovo, uguale
      [103.33, 'fa4', 6], [104.65, 'la4', 6], [105.96, 'do5', 5],
      [108.31, 'sol3', 7], [108.66, 're4', 7], [109.01, 'la4', 6], [109.46, 're5', 5, 'c'], [112.15, 'la4', 5, 'c'], [114.58, 'si4', 5, 'c'], [115.0, 're5', 5, 'c'], [116.06, 'sol4', 5, 'c'],
      [117.72, 're5', 4, 'c'], [118.72, 'si4', 4, 'c'], [119.51, 'sol4', 4, 'c'], [120.4, 'mi4', 4, 'c'],      // si spengono anche le note
      [123.57, 'la5', 4, 'c'], [124.16, 'mi5', 4, 'c'], [125.45, 'la4', 5, 'c'], [133.59, 'mi5', 4, 'c'],
      [134.7, 're3', 8], [136.46, 'la3', 6], [139.44, 're5', 5, 'c'], [140.22, 'la5', 4, 'c'],
      [142.48, 'sol3', 8], [143.76, 're4', 7], [145.27, 'si4', 6], [147.39, 'si3', 7], [148.21, 'fad4', 6], [149.08, 'la4', 5], [151.93, 'mi4', 6], [152.85, 'si4', 6], [153.78, 're5', 5, 'c'],
      [157.68, 're4', 6], [158.01, 'fa4', 6], [158.32, 'sib4', 6], [158.77, 'la4', 6],
      [160.26, 're4', 7], [161.17, 'la4', 6], [162.18, 'fa4', 6], [163.29, 're4', 7], [163.9, 're5', 5, 'c'],      // comincia e finisce sulla stessa nota
      [166.06, 're3', 8], [167.35, 'la3', 7], [168.88, 're4', 7], [170.86, 'la4', 6], [176.24, 'si3', 6], [177.47, 're4', 6], [179.65, 're5', 5, 'c'], [182.27, 'la4', 6],
      [183.67, 're4', 5], [184.97, 'fad4', 5], [186.09, 'la4', 5], [186.95, 're5', 5], [187.66, 'fad5', 4, 'c'], [188.23, 'la5', 4, 'c'], [189.16, 're3', 9], [189.23, 'la3', 8], [190.22, 'fad4', 6], [191.47, 're4', 6], [192.91, 'la3', 6],      // sempre più fitte, poi sempre più rade
      [194.36, 'la3', 6], [195.06, 're4', 6], [196.43, 'sol3', 6],
      [198.14, 're4', 7], [198.26, 'fa4', 7], [198.38, 'sol4', 7], [198.51, 'la4', 7], [198.65, 'do5', 7], [198.78, 're5', 7], [199.51, 're3', 8],      // la lira; poi ne resta una
      [201.74, 're3', 17, 'm', 7], [203.98, 're4', 18, 'm', 5.5], [205.98, 'la3', 18, 'm', 6], [207.11, 're3', 26, 'm', 8], [207.15, 'la3', 24, 'm', 7], [207.19, 're4', 24, 'm', 6],      // la corda di Pitagora, nell'istante in cui la si vede partire: intera, a metà, a due terzi; e tutte insieme
      [209.11, 're4', 6], [210.66, 'la4', 6], [212.24, 'fad5', 5, 'c'], [215.93, 'fa4', 6], [217.43, 'la4', 5, 'c'],
      [219.03, 're4', 6], [221.93, 're3', 8], [223.73, 're4', 5], [224.63, 'si4', 6], [225.53, 're5', 6, 'c'], [227.03, 'fad4', 6], [228.63, 'la4', 5, 'c'], [230.23, 're5', 5, 'c'],
      [231.33, 'si3', 7], [232.23, 'fad4', 6], [233.03, 're5', 6], [233.63, 'la4', 5], [235.03, 'fad5', 4, 'c'],
      [236.63, 'sol3', 7], [238.43, 're4', 6], [240.33, 'la3', 7], [241.63, 'mi4', 6], [243.03, 'la4', 6], [244.43, 'dod5', 5, 'c'],
      [245.84, 're3', 9], [246.34, 'la3', 8], [246.94, 're4', 8], [247.54, 'fad4', 7], [248.24, 'la4', 6, 'c'],
      [250.14, 're4', 5], [251.73, 'sol4', 5], [253.92, 'la4', 5], [254.92, 're5', 4, 'c'], [256.01, 'mi5', 4, 'c'],
    ],
  },
  // Capitolo 5, «Da sempre?». Sotto tutto c'è un Re che non smette mai, come il «tumbu», la canna delle launeddas che fa una nota sola: è ciò che sta. Ogni accordo lo contiene, e lo ripensa: Re, Sol, Si minore, Si bemolle.
  // Tace soltanto durante l'inflazione, quando niente è fermo; torna quando si apre la nostra bolla. I primi e gli ultimi secondi hanno le stesse note, come hanno le stesse immagini
  'origini-5': {
    bordoni: [[0.3, 115.4, 're2', 0.05, 2.8, 1.6], [0.3, 115.4, 're3', 0.013, 3.6, 1.6], [127.45, 171.2, 're2', 0.05, 2.2, 1.3], [127.45, 171.2, 're3', 0.013, 2.8, 1.3]],
    accordi: [
      [0.5, 9.4, 'la2 fad3 la3', 0.6, 2.8],                       // il quadro: casa
      [11.2, 15.6, 'si2 fad3 la3', 0.56, 1.8, 1.8],               // Einstein
      [17.2, 19.0, 'sol2 si2 sol3', 0.56, 1.5, 1.6],              // le equazioni
      [19.5, 21.0, 'sol2 si3 fad4 la4', 0.7, 1.2, 1.4],           // o si allarga…
      [21.5, 22.9, 'mim3 sol3 si3', 0.5, 1.2, 1.0],               // …o si stringe: l'accordo fa lo stesso
      [24.1, 26.2, 'la2 mi3 la3', 0.56, 1.4, 1.0],                // un numero, apposta
      [26.9, 29.6, 'la2 fad3 la3', 0.6, 0.8, 2.4],                // appeso: fermo
      [30.3, 33.4, 'si2 fad3 la3', 0.6, 1.4, 2.4],                // le galassie se ne vanno. Resta il Re
      [37.1, 40.3, 'la2 fad3 la3 re4', 0.64, 0.7, 1.8],           // quel numero è tornato
      [40.9, 45.0, 'la2 mi3 la3 mi4', 0.74, 2.2, 2.2],            // accelera, e tutto si allontana
      [46.6, 52.4, 'la2 fad3 la3', 0.62, 2.4, 1.6],               // Parmenide: il quadro di prima. Poi «sta», e resta una nota sola
      [61.2, 65.6, 'sol2 si3 fad4', 0.58, 1.8, 2.2],              // Hoyle
      [66.2, 70.6, 'si2 fad3 la3', 0.6, 1.8, 2.2],                // con due amici
      [71.2, 74.6, 'sol2 si3 fad4', 0.6, 1.6, 2.0],
      [75.2, 78.4, 'la2 fad3 la3 re4', 0.6, 1.6, 2.0],            // sempre uguale
      [79.6, 82.3, 'si2 fad3 la3', 0.62, 1.6, 1.3],               // al cinema
      [83.5, 85.4, 'sib2 fa3 sib3', 0.66, 1.3, 1.1],              // il film: la terza si fa minore
      [86.4, 87.5, 'la2 fa3 la3', 0.66, 0.9, 1.0],
      [88.2, 90.1, 'sib2 fa3 sib3', 0.66, 0.9, 1.1],              // dov'era cominciato
      [91.2, 92.6, 'la2 fad3 la3 re4', 0.68, 0.9, 1.4],           // così
      [93.3, 95.2, 'sol2 si3 fad4 la4', 0.62, 1.2, 1.3],          // elegante
      [96.0, 98.3, 'si2 fad3 la3', 0.6, 1.0, 1.8],                // caduta. Poi niente: il fruscio
      [102.2, 106.2, 'sol2 si3 re4', 0.62, 2.0, 1.8],             // la stella
      [106.9, 110.4, 'la2 fad3 la3', 0.64, 1.5, 1.8],             // carbonio, ossigeno, ferro
      [111.0, 114.2, 'sol2 si3 fad4 la4', 0.72, 1.6, 2.4],        // dentro le stelle
      [117.6, 120.6, 'mim2 si2 mim3 si3', 0.74, 2.4, 1.4],        // l'inflazione: senza il Re, senza terra
      [122.0, 125.4, 'la2 mi3 la3 dod4', 0.74, 1.8, 1.9],         // il Do diesis chiama il Re…
      [127.5, 133.3, 'la2 fad3 la3 re4', 0.72, 1.6, 2.2],         // …e il Re torna: la nostra bolla
      [134.2, 139.8, 'sol2 si3 fad4 la4', 0.72, 1.6, 2.2],        // le altre
      [141.2, 146.2, 'si2 fad3 la3', 0.64, 1.8, 2.0],             // Leibniz
      [147.0, 150.1, 'la2 fad3 la3 re4 fad4', 0.7, 1.4, 1.8],     // in cima
      [151.5, 155.8, 'sol2 si3 fad4 la4', 0.74, 1.3, 2.2],        // tutte accese
      [156.8, 161.0, 'mim3 sol3 si3', 0.64, 1.8, 1.8],            // non si potrà mai vedere
      [162.9, 165.4, 'la2 mi3 la3', 0.6, 1.6, 1.3],               // non ancora
      [166.2, 170.9, 'la2 fad3 la3', 0.6, 1.8, 1.6],              // di nuovo il quadro
    ],
    note: [
      [0.8, 're3', 8], [2.4, 'la3', 7], [4.0, 'fad4', 6], [5.6, 're4', 6], [9.5, 'la4', 5, 'c'], [10.3, 're5', 5, 'c'],
      [11.5, 'si3', 7], [14.0, 'fad4', 6], [15.9, 'la4', 5, 'c'], [17.7, 'sol3', 7],
      [19.5, 're4', 6], [19.9, 'la4', 6], [20.35, 're5', 5], [20.8, 'fad5', 5, 'c'], [21.35, 'si4', 5], [21.8, 'sol4', 5], [22.3, 'mim4', 5], [22.8, 'si3', 6],      // le note si aprono e si richiudono
      [24.3, 'la4', 5], [25.3, 'mi4', 5],
      [26.86, 're3', 20, 'm', 6], [26.88, 'la3', 12, 'm', 5], [27.7, 're4', 6], [28.6, 're4', 6], [29.5, 're4', 6],      // la cordicella si tende; poi la stessa nota, tre volte: costante
      [31.0, 'la4', 6], [31.7, 'fad4', 6], [32.35, 're4', 6], [33.05, 'la3', 6], [33.9, 'fad3', 6],      // escono una dopo l'altra
      [37.03, 're3', 22, 'm', 6], [37.05, 'la3', 14, 'm', 5], [37.09, 're4', 10, 'm', 4],      // la stessa corda
      [38.6, 're4', 6], [39.7, 'fad4', 6], [40.6, 'la4', 6], [41.3, 're5', 6, 'c'], [41.85, 'mi5', 5, 'c'], [42.25, 'la5', 5, 'c'], [42.55, 're6', 4, 'c'], [42.8, 'mi6', 4, 'c'],      // accelera
      [47.0, 're3', 7], [48.6, 'la3', 6], [50.2, 'fad4', 6], [51.8, 're4', 6], [53.4, 're4', 8],      // le note dell'inizio, con lo stesso passo; l'ultima su «sta»
      [61.5, 'sol3', 7], [63.2, 'si3', 6], [64.6, 're4', 6], [66.4, 'fad4', 6], ...senzafine(67.235, 78.3, 0.6, 6),
      [79.9, 'si3', 6], [81.1, 'fad4', 6], [82.5, 'la4', 5, 'c'],
      [83.8, 're4', 6], [84.5, 'fa4', 6], [85.2, 'sib4', 5, 'a', 1.3], [85.9, 'fa4', 5], [86.6, 'la4', 5], [87.3, 'fa4', 5], [88.2, 're4', 6], [88.9, 'fa4', 6], [89.6, 'sib4', 5], [90.3, 'fa4', 5, 'a', 1.2],      // dentro la finestra la melodia ricomincia, uguale
      [91.3, 're4', 7], [91.6, 'fad4', 7], [91.9, 'la4', 6], [92.3, 're5', 5, 'c'], [93.5, 'sol3', 7], [94.3, 're4', 6], [95.1, 'si4', 5, 'c'],
      [96.0, 'la4', 6], [96.3, 'fad4', 6], [96.65, 're4', 6], [97.05, 'si3', 7],      // cade
      [101.2, 're5', 5, 'c'], [102.6, 'sol3', 7], [104.0, 're4', 6], [104.6, 'sol4', 5, 'c'], [105.2, 'si4', 5, 'c'],      // tre nuclei di elio, uno per volta…
      [107.75, 're5', 5, 'c'], [107.9, 'fad5', 5, 'c'], [108.05, 'la5', 5, 'c'],      // …che si stringono: carbonio
      [108.7, 'si4', 5, 'c'], [108.85, 're5', 5, 'c'], [109.0, 'fad5', 5, 'c'], [109.15, 'la5', 5, 'c'],      // quattro: ossigeno
      ...'re3 la3 si3 re4 mi4 fad4 la4 si4 re5 mi5 fad5 la5 si5 re6'.split(' ').map((n, i) => [110.0 + 0.13 * i, n, i < 8 ? 6 : 4, i < 8 ? undefined : 'c']),      // quattordici: ferro
      [112.9, 'si3', 6], [113.7, 'la4', 5, 'c'], [114.6, 'fad5', 4, 'c'],
      [119.4, 'si4', 4, 'c'], [120.8, 'mim5', 4, 'c'], [124.4, 'mi5', 4, 'c'], [126.2, 'la4', 5, 'c'],
      [127.45, 're3', 10], [127.5, 'la3', 8], [128.2, 're4', 7], [128.9, 'fad4', 7], [129.6, 'la4', 6], [130.6, 're5', 6, 'c'], [134.3, 'si4', 7, 'c'],
      [136.35, 'mi5', 4, 'c'], [136.85, 'la4', 4, 'c'], [137.25, 're5', 4, 'c'], [137.6, 'fad5', 4, 'c'], [137.95, 'si4', 4, 'c'], [138.3, 'la5', 4, 'c'], [138.6, 'mi5', 4, 'c'], [138.9, 're5', 4, 'c'], [139.2, 'si5', 4, 'c'], [139.45, 'fad5', 4, 'c'],      // una nota per bolla
      [141.5, 'si3', 7], [142.9, 'fad4', 6], [143.4, 'la3', 5], [143.8, 're4', 5], [144.2, 'fad4', 5], [144.6, 'la4', 5], [145.0, 're5', 5, 'c'],      // le stanze si impilano
      [147.7, 're5', 6, 'c'], [148.3, 'fad5', 5, 'c'], [149.8, 're4', 7], [149.85, 'la4', 6],
      [151.8, 're6', 4, 'c'], [151.95, 'la5', 4, 'c'], [152.1, 'fad5', 5, 'c'], [152.3, 're5', 5, 'c'], [152.5, 'si4', 6], [152.75, 'la4', 6], [153.0, 're4', 7], [153.3, 'si3', 7], [153.65, 'la3', 7], [154.1, 're3', 8],      // si accendono dall'alto in basso
      [157.2, 'mim4', 6], [158.6, 'si3', 6], [160.0, 'sol3', 6], [163.1, 'la3', 6], [164.7, 'mi4', 6],
      [166.4, 're3', 8], [168.0, 'la3', 7], [169.6, 'fad4', 6], [171.2, 're4', 5],
    ],
  },
  // «E come finirà?»: i finali dell'universo sono i modi in cui finisce una musica, e qui la musica li fa davvero. Si spegne (morendo): la stessa nota a distanze che raddoppiano, e l'accordo perde una voce per volta finché resta solo il bordone.
  // Si rompe (strappando): una corda che sale a intervalli sempre più stretti, poi si strappa. Ricomincia (da capo): le prime due note dell'apertura. Il quarto finale non avverte: la melodia si ferma a una nota dalla fine, di colpo (`chiudi`); la nota che manca suona sul titolo del capitolo dopo.
  'origini-6': {
    chiudi: 166,
    bordoni: [[0.3, 50.4, 're2', 0.05, 2.8, 2.6], [0.3, 37.0, 're3', 0.013, 3.6, 3.0], [53.0, 73.6, 're2', 0.05, 2.6, 0.8], [54.5, 73.6, 're3', 0.013, 2.8, 0.8], [78.7, 93.2, 're2', 0.05, 1.0, 0.7], [78.7, 93.2, 're3', 0.013, 1.4, 0.7], [105.0, 133.2, 're2', 0.05, 2.0, 1.2], [105.0, 133.2, 're3', 0.013, 2.4, 1.2], [153.0, 165.9, 're2', 0.05, 2.2, 1.0], [153.4, 165.9, 're3', 0.013, 2.6, 1.0]],
    accordi: [
      [0.5, 4.2, 'la2 fad3 la3', 0.6, 2.4, 1.6],                  // il quadro del capitolo prima: casa
      [6.2, 11.2, 'la2 mi3 la3', 0.56, 1.8, 1.8],                 // avrà anche una fine? Sospeso
      [14.5, 22.6, 'fad4', 0.6, 2.2, 3.0],                        // il gelo: quattro voci entrano insieme, e ognuna se ne va per conto suo
      [14.6, 29.2, 'la3', 0.6, 2.2, 3.4],
      [14.7, 37.2, 'fad3', 0.6, 2.2, 3.8],
      [14.8, 45.2, 'la2', 0.6, 2.2, 4.6],
      [54.4, 59.8, 'si2 fad3 la3', 0.58, 1.6, 1.5],               // entropia
      [60.6, 62.8, 'la2 mi3 la3', 0.62, 0.7, 1.3],                // trop, la svolta
      [63.5, 66.3, 'sol2 si3 re4', 0.62, 1.2, 1.8],               // il Sole si volta
      [67.6, 70.4, 'la2 mi3 la3', 0.56, 1.8, 1.8],                // Eliot
      [71.3, 73.5, 'si2 fad3 la3', 0.56, 1.4, 0.7],
      [74.82, 75.24, 'fa3 la3 re4', 0.62, 0.22, 0.34],            // un lamento: il basso scende di una quarta, re do si bemolle la. È il basso del lamento, quello di Monteverdi
      [75.46, 75.84, 'mi3 la3 do4', 0.62, 0.22, 0.34],
      [76.06, 76.44, 'fa3 sib3 re4', 0.62, 0.22, 0.34],
      [76.66, 78.1, 'mi3 la3 dod4', 0.66, 0.3, 0.7],              // e resta lì, ad aspettare il Re
      [78.7, 82.0, 'la2 fad3 la3 re4', 0.68, 0.8, 1.4],           // bang: il Re arriva
      [83.3, 86.3, 'sol2 si2 re3', 0.6, 1.4, 1.5],                // gli altri finali
      [87.2, 90.2, 'la2 mi3 la3', 0.62, 1.4, 1.6],                // la spinta cresce
      [91.2, 93.2, 'la2 mi3 la3 mi4', 0.72, 1.8, 0.25],           // vincerebbe su tutto: si gonfia, e si strappa
      [94.3, 96.15, 'si2 fad3 la3', 0.6, 1.0, 0.35],              // finché i fili tengono l'accordo c'è; quando cedono non c'è più. Quattro volte
      [96.75, 97.74, 'la2 mi3 la3', 0.6, 0.6, 0.3],
      [98.3, 99.3, 'sol2 si3 re4', 0.6, 0.6, 0.3],
      [100.0, 101.25, 'la2 mi3 la3', 0.6, 0.9, 0.3],
      [105.1, 109.8, 'la2 fad3 la3', 0.6, 1.8, 1.4],              // il crollo: sale
      [110.4, 111.4, 'sol2 si3 re4', 0.6, 0.8, 1.0],              // si ferma
      [112.2, 115.7, 'la2 fad3 la3 re4', 0.72, 1.8, 0.5],         // e torna giù
      [116.5, 122.6, 're2 la2 re3 la3', 0.5, 2.0, 1.4],           // da capo: l'accordo dell'apertura, Re e La senza terza
      [123.8, 127.0, 'la2 fa3 la3', 0.6, 1.4, 1.6],               // Anassimandro
      [127.9, 130.4, 'sol2 sib2 re3', 0.6, 1.2, 1.0],
      [130.9, 133.2, 'la2 re3 la3', 0.6, 0.9, 1.2],               // là da dove sono nate
      [133.5, 146.7, 'la3 mi4', 0.82, 2.6, 1.0],                  // il vuoto: una quinta alta e ferma. Senza il Re, senza il bordone: non c'è niente sotto
      [147.0, 152.4, 'sib2 fa3 re4', 0.82, 1.7, 1.2],             // dentro la bolla la musica è in un altro tono
      [152.9, 165.9, 'la2 fad3 la3', 0.6, 2.2, 1.0],              // il cielo di sempre
    ],
    note: [
      [0.9, 're3', 8], [2.5, 'la3', 7],
      [4.72, 'fad5', 4], [4.76, 'la4', 4], [4.8, 'mi4', 5], [4.84, 're4', 5], [4.89, 'si3', 5], [4.93, 'la3', 5], [4.97, 'fad3', 5], [5.05, 'mi3', 5], [5.09, 're3', 5], [5.17, 'si2', 6], [5.26, 'la2', 6], [5.38, 'fad2', 6], [5.51, 'mi2', 6], [5.67, 're2', 9],      // i fotogrammi visti di lato sono le corde di un'arpa: la più corta è la più vecchia, l'ultima è oggi. L'altezza delle note è la lunghezza delle corde
      [7.7, 'mi4', 5], [8.7, 'la4', 5, 'c'], [9.9, 'si3', 6], [11.0, 'mi4', 5], [12.0, 'la3', 8],      // la punta cerca; e «finis», una nota sola
      [14.7, 're4', 9], [15.0, 're4', 8], [15.6, 're4', 8], [16.8, 're4', 7], [19.2, 're4', 7], [23.4, 'la5', 3, 'c'], [24.0, 're4', 6], [24.7, 'fad5', 3, 'c'], [25.7, 're5', 3, 'c'], [26.5, 'la4', 4, 'c'], [27.2, 'fad4', 4, 'c'],      // morendo: 0,3 · 0,6 · 1,2 · 2,4 · 4,8 · 9,6 · 19,2 secondi. In mezzo, le galassie lontane che se ne vanno
      [33.6, 're4', 6], [34.4, 'la2', 6], [35.3, 'la3', 5], [52.8, 're4', 7],
      [54.7, 'si3', 7], [56.3, 'fad4', 6], [57.7, 'la4', 5, 'c'], [60.7, 'la4', 6], [60.75, 'mi5', 5, 'c'], [61.75, 'mi4', 5],
      [63.3, 're4', 4], [63.79, 'mi4', 4], [64.02, 'fad4', 4], [64.24, 'la4', 4], [64.47, 'si4', 4], [64.96, 're5', 6], [65.45, 'si4', 4], [65.68, 'la4', 4], [65.9, 'fad4', 4], [66.13, 'mi4', 4], [66.62, 're4', 5],      // un anno di Sole: attorno al solstizio le note si diradano da sole
      [67.8, 'la3', 6], [69.0, 'mi4', 5], [70.2, 'la4', 5, 'c'], [71.7, 'si3', 6], [73.96, 're2', 16, 'm', 4],      // il botto
      [74.9, 're3', 16, 'm', 1.7], [75.5, 'do3', 16, 'm', 1.7], [76.1, 'sib2', 16, 'm', 1.7], [76.7, 'la2', 18, 'm', 3.4],      // il lamento
      [78.65, 're3', 10], [78.68, 're4', 7], [78.72, 'la4', 6], [80.55, 'fad5', 5, 'c'], [80.9, 'la5', 4, 'c'],      // bang; Big
      [83.5, 'sol3', 7], [84.7, 'si3', 6], [85.9, 're4', 6], [87.5, 'mi4', 5],
      [88.9, 'la2', 7, 'm', 2.4], [89.55, 'si2', 7, 'm', 2.4], [90.1, 're3', 7, 'm', 2.4], [90.57, 'mi3', 7, 'm', 2.4], [90.97, 'fad3', 7, 'm', 2.4], [91.32, 'la3', 7, 'm', 2.4], [91.61, 'si3', 7, 'm', 2.4], [91.86, 're4', 7, 'm', 2.4], [92.08, 'mi4', 6, 'a', 1.6], [92.26, 'fad4', 6, 'a', 1.6], [92.42, 'la4', 6, 'a', 1.6], [92.56, 'si4', 6, 'a', 1.6], [92.67, 're5', 6, 'a', 1.6], [92.77, 'mi5', 6, 'a', 1.6], [92.85, 'fad5', 6, 'a', 1.6], [92.93, 'la5', 5, 'c', 3.4], [92.99, 'si5', 5, 'c', 3.4], [93.04, 're6', 5, 'c', 3.4], [93.08, 'mi6', 4, 'c', 3.4], [93.12, 'fad6', 4, 'c', 3.4], [93.16, 'la6', 4, 'c', 3.4],      // strappando
      [96.2, 're3', 7], [96.28, 'fad3', 7], [96.36, 'si3', 6], [96.44, 'mi4', 6], [96.5, 'la4', 6], [96.58, 're5', 6],      // sei fili, sei note. Lo stesso disegno, ogni volta più in alto: le cose sono più piccole
      [97.78, 'la3', 7], [97.84, 're4', 6], [97.9, 'fad4', 6], [97.98, 'si4', 6], [98.06, 'mi5', 5], [98.12, 'la5', 5],
      [99.34, 'mi4', 6], [99.42, 'la4', 6], [99.5, 're5', 6], [99.58, 'fad5', 5], [99.66, 'si5', 5], [99.74, 'mi6', 4],
      [101.3, 'si4', 6], [101.4, 'mi5', 5], [101.5, 'la5', 5], [101.62, 're6', 4], [102.12, 're2', 24, 'm', 8], [102.13, 'la2', 13, 'm', 6.5],      // gli ultimi due fili sono uno solo: la corda grossa
      [105.4, 're3', 7], [107.9, 're3', 6], [108.15, 'mi3', 6], [108.45, 'fad3', 6], [108.8, 'la3', 6], [109.2, 'si3', 6], [109.65, 're4', 6], [110.2, 'mi4', 7],      // rallenta, si ferma
      [111.95, 're4', 6], [112.86, 'si3', 6], [113.56, 'la3', 6], [114.1, 'fad3', 7], [114.53, 'mi3', 7], [114.85, 're3', 7], [115.11, 'si2', 7], [115.3, 'la2', 7], [115.46, 'fad2', 7], [115.57, 'mi2', 7], [115.98, 're2', 14, 'm', 4],      // e torna indietro, sempre più in fretta
      [116.1, 're3', 8], [117.3, 'la3', 7], [119.3, 'la4', 4, 'c'], [120.3, 'si4', 4, 'c'], [121.3, 'la4', 4, 'c'], [122.3, 'si4', 4, 'c'],      // da capo; poi due note vicine: le due strade di DESI
      [123.9, 're3', 7], [124.6, 'la3', 6], [125.3, 're4', 6], [126.0, 'fa4', 6], [126.8, 'sol4', 6], [127.7, 'fa4', 5], [128.5, 're4', 5], [129.7, 'sib3', 5], [130.9, 're3', 8],      // un arco: finisce sulla nota da cui era partito
      [131.7, 'la3', 6], [132.05, 're4', 6], [132.4, 'mi4', 6],      // i tre finali, uno dopo l'altro
      [144.75, 'do5', 6, 'c'], [145.45, 'sol4', 4, 'c'], [145.8, 're5', 4, 'c'], [146.15, 'do5', 4, 'c'],      // se ne corica una; poi le vicine
      [147.91, 're5', 4, 'c', 2.2], [148.42, 'sib4', 4, 'c', 2.2], [148.78, 'fa5', 4, 'c', 2.2], [149.08, 'do5', 4, 'c', 2.2], [149.33, 'sol4', 4, 'c', 2.2], [149.56, 're5', 4, 'c', 2.2], [149.77, 'fa4', 4, 'c', 2.2], [149.97, 'sib5', 4, 'c', 2.2], [150.15, 'do5', 4, 'c', 2.2], [150.33, 'sol5', 4, 'c', 2.2], [150.49, 're5', 4, 'c', 2.2], [150.65, 'fa5', 4, 'c', 2.2],
      [150.8, 'sib4', 4, 'c', 2.2], [150.94, 'do6', 4, 'c', 2.2], [151.08, 'sol5', 4, 'c', 2.2], [151.21, 're6', 4, 'c', 2.2], [151.34, 'fa5', 4, 'c', 2.2], [151.47, 'sib5', 4, 'c', 2.2], [151.59, 'do5', 4, 'c', 2.2], [151.71, 'sol5', 4, 'c', 2.2], [151.82, 're5', 4, 'c', 2.2], [151.94, 'fa6', 3, 'c', 2.2], [152.05, 'sib5', 3, 'c', 2.2], [152.16, 'do6', 3, 'c', 2.2],      // una nota ogni volta che la bolla si è allargata della stessa area
      [154.8, 're3', 8], [156.4, 'la3', 7], [158.0, 'fad4', 6], [159.6, 're4', 6], [161.2, 're3', 8], [162.8, 'la3', 7], [164.4, 'fad4', 6],      // un giro intero, poi un altro: il Re dovrebbe suonare a 166,0
    ],
  },
  // «Si torna a noi»: suona la nota che mancava alla fine del capitolo prima, e un pezzo alla volta torna la melodia dell'apertura, che alla fine si sente tutta, da sola, sotto la Luna
  // «Una parte di te è più vecchia delle stelle», il video breve del 24 gennaio (atomi.mjs): gli accordi e la melodia dell'ultimo capitolo, in giro. Il La sospeso della fine porta al Sol dell'inizio
  atomi: {
    bordoni: [[20.6, 26.4, 're2', 0.042, 1.6, 2.2], [20.9, 26.4, 're3', 0.011, 1.8, 2.2]],      // le launeddas, sotto la sera vera
    accordi: [
      [0.1, 3.0, 'sol2 re3 si3 fad4', 0.56, 1.4, 1.8],           // l'idrogeno
      [3.5, 6.7, 'la2 mi3 la3 re4 mi4', 0.6, 1.4, 1.5],          // la nebbia
      [7.7, 10.1, 'fad2 dod3 la3 mi4', 0.6, 1.3, 1.3],           // e tutto il resto
      [10.9, 13.0, 'si2 fad3 la3 re4', 0.56, 1.3, 1.6],          // dentro le stelle
      [13.6, 17.0, 'sol2 re3 si3 fad4 la4', 0.58, 1.5, 1.7],     // Carl Sagan
      [17.5, 20.0, 'la2 mi3 la3 re4 mi4', 0.6, 1.3, 1.8],
      [20.7, 25.6, 're2 la2 re3 la3', 0.56, 1.7, 2.0],           // stanotte: Re e La, l'accordo dell'altare
      [26.2, 28.8, 'si2 fad3 la3 re4', 0.56, 1.4, 1.7],          // è la stessa storia
      [29.3, 31.9, 'la2 mi3 la3 re4 mi4', 0.62, 1.4, 1.8],       // la stiamo ancora leggendo: non si chiude
    ],
    note: [
      [0.4, 'si3', 7], [1.3, 'fad4', 6], [2.2, 'la4', 5, 'c'], [3.0, 're5', 5, 'c'],      // le prime, una per volta
      [3.8, 'la3', 7], [4.7, 'mi4', 6], [6.0, 'la4', 5, 'c'],
      [8.0, 'fad3', 6], [8.9, 'dod4', 6], [9.9, 'mi4', 5], [11.1, 'fad4', 5, 'c'], [12.1, 'si2', 9, 'm', 4],      // il ferro è una corda grave, una volta sola
      [14.2, 'sol3', 7], [15.3, 're4', 6], [16.4, 'si4', 5], [17.7, 'mi4', 6], [18.8, 'la4', 5, 'c'],
      [20.8, 're3', 9], [21.9, 'la3', 8], [23.0, 're4', 7], [24.4, 'la4', 5, 'c'],      // la melodia, con Marte
      [26.5, 'si3', 8], [27.6, 'fad4', 6], [28.5, 're5', 5, 'c'],
      [29.5, 'la3', 7], [30.3, 'mi4', 6], [31.0, 'la4', 5, 'c'], [31.8, 'mi5', 4, 'c'],
    ],
  },
  'origini-7': {
    bordoni: [[24.4, 33.4, 're2', 0.045, 2.8, 2.4], [24.8, 33.4, 're3', 0.012, 3.0, 2.4], [39.0, 41.9, 're2', 0.045, 1.6, 2.2], [39.2, 41.9, 're3', 0.012, 1.6, 2.2], [69.9, 74.2, 're2', 0.04, 2.6, 2.0], [80.6, 112.2, 're2', 0.045, 3.2, 2.2], [81.4, 112.2, 're3', 0.011, 3.4, 2.2]],      // le launeddas: sotto l'altare, e sotto la sera
    accordi: [
      [2.0, 5.0, 're2 la2 re3 la3', 0.62, 1.8, 2.2],               // il titolo
      [6.4, 11.4, 'la2 mi3 la3 re4', 0.58, 1.8, 1.8],             // quindici idee, e di sicuro ne manca qualcuna: sospeso
      [12.6, 16.6, 'sol2 re3 si3 fad4', 0.56, 1.5, 1.6],          // una sola ha retto: l'accordo di kósmos, l'ordine
      [17.3, 23.0, 'la2 mi3 la3', 0.54, 1.4, 2.0],                // indietro, fino a un passo dall'inizio
      [24.5, 29.9, 're2 la2 re3 la3', 0.5, 2.2, 2.4],             // la rampa: Re e La, senza terza. È l'accordo con cui comincia il racconto
      [30.6, 33.6, 'si2 fad3 la3 re4', 0.54, 1.6, 1.8],           // chi oggi misura
      [34.1, 38.3, 'la2 mi3 dod4 la4 mi5', 0.68, 1.6, 1.8],       // la prima luce, com'era nell'apertura
      [39.1, 41.6, 're2 la2 re3 la3', 0.5, 1.2, 2.2],             // la domanda è rimasta la stessa, e anche l'accordo
      [42.6, 48.4, 'sol2 re3 si3 fad4', 0.56, 1.8, 2.0],          // ne facciamo parte
      [49.2, 52.8, 'la2 mi3 la3 re4 mi4', 0.6, 1.6, 2.0],         // la nebbia
      [54.3, 57.2, 'fad2 dod3 la3 mi4', 0.6, 1.4, 1.6],           // dentro le stelle
      [57.9, 60.5, 'si2 fad3 la3 re4', 0.56, 1.4, 1.8],
      [61.5, 65.2, 'sol2 re3 si3 fad4 la4', 0.58, 1.6, 1.8],      // Carl Sagan
      [65.8, 68.4, 'la2 mi3 la3 re4 mi4', 0.6, 1.4, 2.0],
      [69.9, 74.1, 'si2 fad3 la3 re4', 0.54, 2.0, 2.0],           // la notte, e la domanda: stanotte
      [75.0, 79.8, 'la2 mi3 la3 re4 mi4', 0.6, 1.6, 2.0],         // la stiamo ancora leggendo: non si chiude
      [81.0, 85.8, 're2 la2 re3 la3', 0.6, 2.0, 2.4],             // e poi la melodia, intera
      [86.3, 91.6, 'si2 fad3 la3 re4', 0.6, 1.8, 1.4],
      [92.6, 101.0, 'sol2 re3 si3 fad4 la4', 0.62, 1.8, 2.4],
      [102.0, 107.0, 'la2 mi3 la3 re4 mi4', 0.64, 1.6, 1.6],
      [108.2, 112.2, 're2 la2 re3 la3 fad4 mi5', 0.74, 1.4, 2.4],      // a casa
    ],
    note: [
      [1.5, 're4', 12], [3.4, 're3', 7],      // eccola
      [7.42, 're3', 5], [7.50, 'mi3', 5], [7.58, 'fad3', 5], [8.16, 'la3', 5], [8.24, 'si3', 5], [8.32, 're4', 4], [8.40, 'mi4', 4], [8.48, 'fad4', 4], [8.66, 'la4', 4], [8.73, 'si4', 4], [8.80, 're5', 4, 'c'], [8.88, 'mi5', 4, 'c'], [8.96, 'fad5', 4, 'c'], [9.05, 'la5', 4, 'c'], [9.15, 'si5', 4, 'c'],      // quindici note, una per riquadro. La sedicesima sarebbe il Re
      [12.7, 'si3', 6], [14.9, 'la3', 6], [15.5, 're4', 6], [16.1, 'fad4', 6], [16.75, 'la4', 5, 'c'],      // la riga
      [18.5, 'la4', 5], [18.95, 'fad4', 5], [19.4, 're4', 6], [19.75, 'si3', 6], [19.95, 'la3', 6], [20.05, 'fad3', 6], [20.15, 'mi3', 9], [20.75, 'mi3', 7], [21.45, 'mi3', 5],      // torna indietro, e si ferma un tono sopra il Re: «a un passo» anche per la musica
      [25.2, 're3', 9], [26.4, 'la3', 8], [30.9, 'si3', 6], [32.3, 'fad4', 5], [34.3, 'la3', 7], [35.0, 'mi4', 6], [35.8, 'dod5', 6],
      [39.5, 're3', 8], [40.7, 'la3', 7],
      [43.0, 'sol3', 7], [46.4, 'si3', 6], [47.6, 'fad4', 6], [48.8, 'la4', 5, 'c'], [50.0, 're5', 5, 'c'],      // le stelle, una per volta, come nell'apertura
      [54.9, 'fad3', 6], [55.8, 'dod4', 5], [56.7, 'mi4', 5], [58.1, 'si2', 9, 'm', 4], [59.3, 'fad4', 5, 'c'],      // il ferro è una corda grave, una volta sola
      [62.2, 'sol3', 7], [63.3, 're4', 6], [64.4, 'si4', 5], [65.6, 'fad4', 5], [66.6, 'la4', 5, 'c'],
      [70.2, 're4', 6], [71.5, 'si3', 6], [72.8, 'fad4', 5], [75.3, 'la3', 7], [76.6, 'mi4', 6], [78.2, 'la4', 5, 'c'],
      [81.2, 're3', 9], [82.4, 'la3', 8], [84.4, 're4', 8], [86.5, 'si3', 8], [87.9, 'fad4', 7], [89.5, 'la4', 6, 'c'], [91.2, 're5', 6, 'c'],
      [93.1, 'sol3', 8], [94.3, 're4', 7], [95.5, 'si4', 7], [97.1, 'fad4', 7], [98.7, 'la4', 6, 'c'], [100.0, 're5', 6, 'c'],
      [102.3, 'la3', 8], [103.5, 'mi4', 7], [104.9, 'la4', 6], [106.3, 're5', 5, 'c'], [108.2, 're3', 10], [108.6, 'la4', 6], [109.3, 're4', 8], [110.1, 'fad4', 8], [111.0, 'la4', 7], [112.3, 're5', 6, 'c'],
    ],
  },
};

// «si allarga da sempre e resta sempre uguale»: una scala che sale e non arriva mai (Shepard). Ogni passo suona in più ottave insieme: quelle in alto si spengono, quelle in basso nascono, e dopo cinque passi è tutto com'era
function senzafine(t0, t1, passo, forza) {
  const S = ['re', 'mi', 'fad', 'la', 'si'], L = []; for (let k = 0; t0 + k * passo <= t1; k++) for (let o = 3; o <= 6; o++) { const f = forza * Math.exp(-(((k % 5 + 5 * (o - 3) - 8) / 4.2) ** 2)); if (f >= 0.8) L.push([t0 + k * passo, S[k % 5] + o, +f.toFixed(1)]); } return L;
}

// la canna del bordone: un tubo dritto con un'ancia, come il clarinetto. Gli armonici dispari sono forti, i pari quasi muti. Chi suona le launeddas respira mentre soffia, e la nota non si ferma mai: cambia solo, appena, il fiato
function canna(rig, r, t0, t1, f, g, sale, scende) {
  const ctx = rig.ctx, fine = t1 + scende, onda = ctx.createPeriodicWave(new Float32Array(12), Float32Array.from([0, 1, 0.05, 0.3, 0.04, 0.17, 0.03, 0.09, 0.02, 0.05, 0.01, 0.025])), inv = ctx.createGain(), fiato = ctx.createGain(), flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.Q.value = 0.3; flt.frequency.value = Math.min(1500, 300 + 3.4 * f); inv.gain.value = 0;
  inv.gain.setValueCurveAtTime(Float32Array.from({ length: 64 }, (_, i) => g * (0.5 - 0.5 * Math.cos(Math.PI * i / 63))), t0, sale); inv.gain.setValueCurveAtTime(Float32Array.from({ length: 64 }, (_, i) => g * (0.5 + 0.5 * Math.cos(Math.PI * i / 63)) ** 1.2), t1, scende);
  for (const [hz, q] of [[0.11, 0.05], [0.29, 0.035], [0.67, 0.015]]) { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = hz * (0.9 + 0.2 * r()); a.gain.value = q; l.connect(a); a.connect(fiato.gain); l.start(t0); l.stop(fine + 0.1); }
  for (const [cent, amp, lato] of [[0, 1, 0], [-1.1, 0.16, -0.7], [1.3, 0.16, 0.7]]) { const o = ctx.createOscillator(), a = ctx.createGain(), p = ctx.createStereoPanner(); o.setPeriodicWave(onda); o.frequency.value = f; o.detune.value = cent; a.gain.value = amp; p.pan.value = lato; o.connect(a); a.connect(p); p.connect(flt); o.start(t0); o.stop(fine + 0.1); }
  flt.connect(fiato); fiato.connect(inv); inv.connect(rig.bus);
}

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

// il monocordo: una corda sola, pizzicata a un quinto della sua lunghezza. Gli armonici sono multipli esatti (appena tirati in su, come in una corda vera), ognuno più piano e più breve di quello sotto
function monocordo(rig, t, f, forza, dura = 6) {
  const ctx = rig.ctx; for (let n = 1; n <= 14; n++) {
    const a = forza * Math.abs(Math.sin(Math.PI * n * 0.21)) / n ** 1.15 / (1 + (n * f / 1900) ** 2), d = dura / (1 + 0.32 * (n - 1)), o = ctx.createOscillator(), g = ctx.createGain(); if (a < 1e-5) continue;
    o.frequency.value = n * f * Math.sqrt(1 + 1.2e-4 * n * n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.005); g.gain.exponentialRampToValueAtTime(a * 0.001, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.04); o.connect(g); g.connect(rig.bus); o.start(t); o.stop(t + d + 0.06);
  }
}

// `giro`: la colonna si suona tre volte di fila e si tiene quella di mezzo, che comincia con la coda della precedente e finisce dove comincia la successiva
export async function suona(id, D, SR = 48000, giro = false) {
  const C = typeof COLONNE[id] === 'function' ? COLONNE[id](D) : COLONNE[id], n = Math.round(D * SR), ctx = new OfflineAudioContext(2, giro ? 3 * n : n, SR), rig = creaRig(ctx, { volume: 0.8 }); let r;
  for (let g = 0; g < (giro ? 3 : 1); g++) { r = rng(20261226); const da = g * n / SR;
  for (const [t0, t1, note, riv, sale, scende] of C.accordi) {
    const F = note.split(' ').map(nota); rig.mood(da + t0, { cut: 5200, send: riv });
    F.forEach((f, i) => canto(rig, r, da + t0 + i * 0.09, da + t1, f, 0.062 * Math.min(1.35, (330 / f) ** 0.42), sale, F.length > 1 ? (i % 2 ? 1 : -1) * 0.12 * i : 0, scende));
  }
  for (const [t0, t1, nt, g, sale, scende] of C.bordoni || []) canna(rig, r, da + t0, da + t1, nota(nt), g, sale, scende);
  for (const [t, nt, forza, timbro, dura] of C.note) if (timbro === 'm') monocordo(rig, da + t, nota(nt), forza / 100, dura); else pluck(rig, da + t, nota(nt), { gain: forza / 100, timbre: timbro === 'c' ? 'cristallo' : 'arpa', dur: dura || (timbro === 'c' ? 4.4 : 3.6), pan: r() * 0.9 - 0.45 });
  }
  const b = await ctx.startRendering(); if (C.chiudi) for (let c = 0; c < 2; c++) { const x = b.getChannelData(c), q = Math.round(C.chiudi * SR), w = Math.round(0.025 * SR); for (let i = q - w; i < x.length; i++) x[i] *= i >= q ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * (i - q + w) / w); }      // `chiudi`: a quel secondo finisce tutto, riverbero compreso, in venticinque millesimi (di meno farebbe uno schiocco)
  return [0, 1].map((c) => (giro ? b.getChannelData(c).slice(n, 2 * n) : b.getChannelData(c)));
}
