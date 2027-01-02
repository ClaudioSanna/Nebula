// Il piano del canale YouTube: che cosa c'è scritto attorno a ogni video lungo. Regole e consegna: docs/kosmico-youtube.md
// `titolo` al massimo 100 caratteri (sul telefono se ne leggono una cinquantina); le prime due righe del `testo` sono quelle che si vedono prima di «altro»; `capitoli`: secondi e nome, il primo a zero, ognuno di almeno dieci secondi; `parola`: da dove viene una parola del video; `vero`: che cosa è misurato e che cosa è disegnato, con i crediti che le licenze chiedono.
import { PIANO, didascalia, spot } from './piano.mjs';
const CHIUSA = 'La voce è fatta con l’IA, la musica la compone Kosmico.\n\nIllùminati d’immenso.', INVITO = 'Se vuoi rifare il viaggio per conto tuo, alla velocità che preferisci, Kosmico è gratis e si apre dal browser: https://kosmico.app';          // sempre in cima alla descrizione, una volta sola: più sotto finisce dietro «altro»
export const CANALE = [
  { id: 'bordo', titolo: 'Fino al confine dell’infinito: un viaggio nell’universo', categoria: '28', testo: `${INVITO}

Si parte da sopra la Sardegna e ci si allontana. Prima la Luna, poi Saturno, le stelle vicine, la Via Lattea, Andromeda, e avanti così fino alla luce più antica che si possa vedere.

Da lì in poi nessuno sa che cosa ci sia. Il film prova a immaginarlo, e lo dice. Poi si torna a casa.

Il numero in basso a sinistra è il tempo che ci mette la luce a fare la stessa strada.`,
    capitoli: [[0, 'Si parte da casa'], [13, 'La Luna'], [25, 'Il Sole, Saturno, Nettuno'], [47, 'Le stelle vicine'], [66, 'La Via Lattea'], [80, 'Andromeda'], [97, 'Laniakea, che in hawaiano vuol dire cielo immenso'], [114, 'La rete cosmica'], [134, 'La luce più antica'], [150, 'Tutto quello che possiamo vedere'], [167, 'Da qui in poi si immagina'], [182, 'Forse altri universi'], [195, 'Si torna a casa']],
    dietro: ['Perché proprio quel momento', 'Nel film sono le 15:44 dell’11 febbraio 2027. In quell’istante la galassia di Andromeda passa quasi esattamente sopra la Sardegna, e così, salendo dritti da casa, si va verso di lei.'],
    parola: 'Confine e infinito sono parenti: in tutti e due c’è il latino finis, il limite. Il confine è il limite che hai in comune con qualcun altro, l’infinito è quello che un limite non ce l’ha. Andare fino al confine dell’infinito, a rigor di parola, è impossibile. Però è bello provarci.',
    vero: 'I pianeti e la Luna sono dove li mette il calcolo delle orbite (NASA/JPL, Astronomy Engine), e le stelle vicine sono al loro posto (catalogo HYG v4.1, CC BY-SA 4.0). Le galassie più luminose sono misurate una per una (DESI Data Release 1, DESI Collaboration 2025, CC BY 4.0; OpenNGC, CC BY-SA 4.0), le più deboli sono aggiunte col calcolo. La luce più antica è la mappa vera del satellite WMAP (NASA / WMAP Science Team). La Via Lattea e Andromeda sono disegni fatti sulle misure pubblicate. Oltre l’orizzonte nessuno ha mai visto niente, quindi lì ci sono solo ipotesi, e i contorni sono tratteggiati apposta. Superfici della Terra e della Luna: NASA 3D Resources. Saturno e i suoi anelli: Solar System Scope (CC BY 4.0).',
    tag: '#universo #astronomia #spazio' },
  // Il trailer del documentario (orizzontale: su YouTube è un video normale, non uno Short). Niente capitoli: dura poco più di un minuto. La prima riga resta vera anche dopo l'uscita; quel giorno le si aggiunge il link al documentario
  { id: 'origini-trailer', titolo: 'Come è nato l’universo: il trailer', categoria: '28', testo: `Il documentario intero è qui sul canale dal 24 gennaio 2027.
L’altare del video, intanto, si può visitare com’era allora dentro Kosmico, che è gratis e si apre dal browser: https://kosmico.app

Per secoli è sembrata una collina qualsiasi, in mezzo ai campi fra Sassari e Porto Torres. Nel 1952 hanno cominciato a scavare, e sotto c’era un altare a gradoni di quasi cinquemila anni fa. Si chiama Monte d’Accoddi.

Chi saliva quella rampa aveva sopra la testa un cielo un poco diverso dal nostro. La stella attorno a cui gira tutto, nel video, è Thuban, nel Drago. La Polare, allora, girava come tutte le altre.

Da lì parte il racconto di come è cominciato l’universo, di come è diventato quello che vediamo e di come potrebbe finire.`,
    parola: 'Kósmos, in greco, è l’ordine. Omero usa la stessa radice per le schiere messe in fila prima della battaglia. Secondo una tradizione antica fu Pitagora il primo a chiamare così l’universo, per l’ordine che ci vedeva. Il contrario è cháos, che all’inizio voleva dire voragine, bocca spalancata, e solo molto più tardi confusione.',
    vero: 'L’altare è Monte d’Accoddi com’era quasi cinquemila anni fa. La base e la rampa hanno le misure degli scavi, il resto è la ricostruzione che propongono gli archeologi; fuochi, torce e capanne servono a immaginare il luogo, non sono reperti. Il cielo sopra è calcolato per quell’epoca. Nel volo le stelle vicine sono al loro posto (catalogo HYG v4.1, CC BY-SA 4.0), le galassie più luminose sono misurate una per una (DESI Data Release 1, DESI Collaboration 2025, CC BY 4.0; OpenNGC, CC BY-SA 4.0) e le più deboli sono aggiunte col calcolo. La luce più antica è la mappa vera del satellite WMAP (NASA / WMAP Science Team). La Via Lattea è un disegno fatto sulle misure pubblicate. Superficie della Terra: NASA 3D Resources.',
    tag: '#universo #bigbang #astronomia' },
  // Il documentario. I minuti dei capitoli sono le durate dei sette pezzi, sommate: se un pezzo cambia, si cambiano qui. Le sezioni in fondo prendono il posto di `vero`
  { id: 'origini', titolo: 'Come è nato l’universo, e come potrebbe finire', categoria: '28', testo: `Si parte da un altare in Sardegna, in una notte di quasi cinquemila anni fa, e alla fine ci si torna. In mezzo ci sono quindici idee su come è nato l’universo e su come potrebbe finire. Una sola ha retto a tutte le misure, e anche quella, andando indietro, si ferma a un passo dall’inizio.
Le stesse idee si possono guardare con calma, una per una, dentro Kosmico, che è gratis e si apre dal browser: https://kosmico.app`,
    elenco: 'I CAPITOLI', capitoli: [[0, 'Da dove viene tutto questo?'], [75, 'Il racconto che regge'], [341, 'Un inizio, ma diverso'], [459, 'C’era un prima?'], [717, 'Da sempre?'], [889, 'E come finirà?'], [1056, 'Si torna a noi']],
    sezioni: [
      ['Chi ha avuto queste idee', `Il Big Bang: Georges Lemaître 1931, George Gamow 1948, Alan Guth 1981
Un inizio senza bordo: Alexander Vilenkin 1982, James Hartle e Stephen Hawking 1983
L’universo specchio: Latham Boyle, Kieran Finn e Neil Turok 2018
Il grande rimbalzo: Martin Bojowald 2001; Ashtekar, Pawłowski e Singh 2006
Due mondi che si urtano, in fisica «universo ecpirotico»: Khoury, Ovrut, Steinhardt e Turok 2001–2002
Eone dopo eone: Roger Penrose 2006
Prima, le corde, in fisica «pre-Big Bang»: Gabriele Veneziano 1991, con Maurizio Gasperini 1993
Nato in un buco nero: Raj Pathria 1972, Lee Smolin 1992, Nikodem Popławski 2010
L’universo immobile: Albert Einstein 1917
Lo stato stazionario: Hermann Bondi, Thomas Gold e Fred Hoyle 1948
L’inflazione eterna: Alexander Vilenkin 1983, Andrei Linde 1986
Il grande gelo: William Thomson 1852, Fred Adams e Gregory Laughlin 1997
Il grande strappo: Caldwell, Kamionkowski e Weinberg 2003
Il grande crollo: Aleksandr Friedmann 1922; Luu, Qiu e Tye 2025
Il vuoto che cambia: Sidney Coleman 1977, con Frank De Luccia 1980`],
      ['Che cosa è vero e che cosa no', 'L’altare è Monte d’Accoddi: la base e la rampa hanno le misure degli scavi, il resto è la ricostruzione che propongono gli archeologi. La luce più antica è la mappa vera del satellite WMAP. Le stelle vicine sono al loro posto, le galassie più luminose sono misurate una per una. Le idee, invece, nessuno le ha mai viste: quelle sono disegni, fatti per capire che cosa dicono. Le stelle dentro la persona di profilo contano gli atomi di un corpo umano: su cento, sessantadue sono di idrogeno. Quella rossa è il ferro, e in proporzione dovrebbe essere molto più piccola. Il cielo dell’ultima scena è quello vero del 24 gennaio 2027, visto dall’altare verso le nove meno un quarto di sera, con la Luna e Marte appena sorti.'],
      ['Otto cose che nel video non c’era tempo di dire', `La riga in greco sotto la parola «sta» è di Parmenide, e intera fa così: «Non era e non sarà, perché adesso è, tutto insieme». Quella che si chiude in cerchio è di Eraclito.
I venti minuti dopo il Big Bang sono quelli in cui si è formato l’elio. Più caldo del cuore del Sole, l’universo è rimasto per più di una settimana.
Il film visto dai tre amici che pensarono l’universo senza inizio è «Incubi notturni», del 1945. La strada con la casa che si vede sullo schermo l’abbiamo immaginata noi: dal film non viene niente.
Che l’universo accelera si è capito nel 1998, guardando stelle che esplodono molto lontano: erano più deboli del previsto.
Prima però ha rallentato, per quasi otto miliardi di anni dopo il Big Bang: è quello il «presente che rallenta» nell’idea di Veneziano.
Perché tre nuclei di elio riescano a diventare carbonio, disse Hoyle nel 1953, al carbonio serve un livello di energia ben preciso. Andarono a cercarlo in laboratorio, e c’era.
Il ferro delle stelle, appena nasce, è nichel: quattordici nuclei di elio messi insieme. Diventa ferro da solo, in qualche mese.
Nel grande strappo la Via Lattea si scioglierebbe sessanta milioni di anni prima della fine, i pianeti lascerebbero il Sole tre mesi prima, gli atomi si romperebbero un istante prima.`],
      ['Da dove vengono le immagini', 'Stelle: catalogo HYG v4.1 (CC BY-SA 4.0). Galassie: DESI Data Release 1, DESI Collaboration 2025 (CC BY 4.0) e OpenNGC (CC BY-SA 4.0). Prima luce: NASA / WMAP Science Team. Antenna di Holmdel, superficie della Terra e della Luna: NASA. La sala del cinema è calcolata al computer, un raggio di luce alla volta: non è una fotografia. Alice: disegni di John Tenniel, incisi dai fratelli Dalziel, 1871. «Scuola di Atene» di Raffaello: fotografie di Wilfredor (CC0) e di Richard Mortel (CC BY 2.0, modificata). Carattere delle scritte antiche: EB Garamond.']
    ],
    tag: '#universo #bigbang #documentario' },
];
// Gli Shorts: gli stessi reel della pagina Instagram, rimontati con la chiusa di YouTube (`gira.cjs monta <reel> --youtube`). Qui il titolo; la descrizione è quella del piano, senza «link in bio». Negli Shorts gli indirizzi non si possono toccare: kosmico.app deve essere facile da scrivere
export const CORTI = { trailer: 'Dalla Sardegna al confine dell’infinito', ombra: 'Come si fa a vedere un buco nero', corona: 'L’eclissi di Sole del 2 agosto 2027', altare: 'Com’era Monte d’Accoddi quasi cinquemila anni fa', albe: 'Un’alba vista dalla Stazione Spaziale', disastro: 'Da dove viene la parola «disastro»', croce: 'Quando dalla Sardegna si vedeva la Croce del Sud', anelli: 'Quanto sono spessi gli anelli di Saturno?', terra: 'Perché la Terra si chiama Terra', polvere: 'Il ferro che hai nel sangue viene dalle stelle', nurra: 'Una stella larga come da Sassari ad Alghero', pianeta: 'Perché i pianeti si chiamano così', galassia: 'Che cosa c’entra il latte con la Via Lattea', andromeda: 'Andromeda, la galassia che si vede a occhio nudo', betelgeuse: 'Betelgeuse, la stella che prima o poi esploderà', polare: 'Quando la Stella Polare era un’altra', piega: 'La Via Lattea è storta', madre: 'E se fossimo nati dentro un buco nero?', ventotto: 'Che cosa vedresti cadendo in un buco nero', contrario: 'Che cos’è un buco bianco', atomi: 'Una parte di te è più vecchia delle stelle', dante: 'Come si esce dall’Inferno (e da un buco nero)', luna: 'Com’è nata la Luna', 'origini-verticale': 'Arriva il documentario su come è nato l’universo' };
// In YouTube Studio, a mano, al trailer e agli Short più visti si collega il film: Short, Modifica, Video correlato
// Sul canale un testo si legge anche fra un anno: qui cadono le frasi vere solo il giorno in cui il video esce su Instagram e Facebook. `GIORNO` avvisa se ne arriva un'altra (nei tre di `SEMPRE` «oggi», «domani» e «stasera» vanno bene ogni giorno)
const SOLO_OGGI = [' Oggi, poi, corre più del solito, perché è il giorno dell’anno in cui gli passa più vicino.', ' Stasera, per esempio, la Luna è già tramontata.'];
const GIORNO = /(^|[^\p{L}])(oggi|stasera|stanotte|domani|ieri)(?=[^\p{L}]|$)/iu, SEMPRE = ['albe', 'croce', 'betelgeuse'];
export const corto = (id) => ({ id, titolo: CORTI[id], testo: SOLO_OGGI.reduce((t, f) => t.replace(f, ''), didascalia(PIANO.find((q) => q.id === id), 'youtube')) });
// La pagina Facebook: gli stessi video degli Shorts (il trailer è quello di Instagram) con le parole di Instagram. Niente indirizzi nel testo: Meta regala pochi link al mese e consiglia di tenerli fuori; il link sta in cima alla pagina. Fa eccezione il trailer, che porta dritto al film (`DOVE.film.facebook` in piano.mjs): su Facebook esce quando il film si può già vedere
export const facebook = (id) => didascalia(PIANO.find((q) => q.id === id), 'facebook');
const min = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const descrizione = (v) => [v.testo, v.capitoli && (v.elenco || 'LE TAPPE') + '\n' + v.capitoli.map(([s, n]) => `${min(s)} ${n}`).join('\n'), ...(v.sezioni || []).map(([a, b]) => a.toUpperCase() + '\n' + b), v.dietro && v.dietro[0].toUpperCase() + '\n' + v.dietro[1], v.parola && 'DA DOVE VENGONO LE PAROLE\n' + v.parola, v.vero && 'CHE COSA È VERO E CHE COSA NO\n' + v.vero, CHIUSA, v.tag].filter(Boolean).join('\n\n');
// `node tools/kosmico/reel/canale.mjs [video]`: titolo e descrizione pronti da copiare, con i controlli
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) for (const v of CANALE.filter((q) => !process.argv[2] || q.id === process.argv[2])) { const d = descrizione(v), c = v.capitoli, no = [v.titolo.length > 100 && 'titolo lungo', d.length > 5000 && 'descrizione lunga', /[<>]/.test(d + v.titolo) && 'segni < > vietati', c && (c[0][0] !== 0 || c.length < 3 || c.some(([s], i) => i && s - c[i - 1][0] < 10)) && 'capitoli', ...spot(v.titolo + '\n' + d)].filter(Boolean); console.log(`--- ${v.id}  titolo ${v.titolo.length}, descrizione ${d.length} caratteri${no.length ? '  DA CORREGGERE: ' + no.join(', ') : '  a posto'}\n${process.argv[2] ? v.titolo + '\n\n' + d + '\n' : ''}`); }
// `node tools/kosmico/reel/canale.mjs facebook [reel]`: i testi per la pagina Facebook
if (process.argv[2] === 'facebook' && import.meta.url.endsWith(process.argv[1].split('/').pop())) for (const id of Object.keys(CORTI).filter((q) => !process.argv[3] || q === process.argv[3])) { const d = facebook(id), no = [/ bio\b/.test(d) && 'bio', id !== 'trailer' && /https?:|\w\.app\b/.test(d) && 'indirizzo nel testo', /@/.test(d.replace(/https?:\S+/g, '')) && 'chiocciola', ...spot(d)].filter(Boolean); console.log(`--- facebook ${id}  ${d.length} caratteri${no.length ? '  DA CORREGGERE: ' + no.join(', ') : ''}${process.argv[3] ? '\n' + d : ''}`); }
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) for (const id of Object.keys(CORTI).filter((q) => !process.argv[2] || q === process.argv[2])) { const c = corto(id), no = [c.titolo.length > 60 && 'titolo lungo', / bio\b/.test(c.testo) && 'bio', !SEMPRE.includes(id) && GIORNO.test(c.testo) && 'vale un giorno solo', /[<>]/.test(c.testo + c.titolo) && 'segni < > vietati', ...spot(c.titolo + '\n' + c.testo)].filter(Boolean); console.log(`--- short ${id}  titolo ${c.titolo.length}, testo ${c.testo.length}${no.length ? '  DA CORREGGERE: ' + no.join(', ') : ''}  ${c.titolo}${process.argv[2] ? '\n' + c.testo : ''}`); }
