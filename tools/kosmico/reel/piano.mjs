// Il piano della pagina Instagram: in che ordine escono i reel e che cosa c'è scritto sotto. Regole e lavoro della settimana: docs/kosmico-instagram.md
// `fermo`: non si pubblica ancora, e perché. `testo` è già pronto da pubblicare (la prima riga è quella che si legge prima di «altro»); `alt` descrive il video a chi non lo vede; `crediti` si aggiunge in fondo quando la licenza lo chiede.
const CHIUSA = 'La voce di Rigel è generata con l’IA.';
export const ORARI = { zona: 'Europe/Rome', giorni: [['martedì', '19:30'], ['giovedì', '19:30'], ['domenica', '18:30']], apertura: 3 };      // i primi tre escono nei primi tre giorni, poi tre alla settimana. `esce`: il giorno e l'ora dati a Buffer
export const PIANO = [
  { id: 'trailer', esce: '2026-12-26T20:30', testo: `Dalla Sardegna al bordo dell’universo, senza staccare mai.

La luce ci mette poco più di un secondo dalla Luna, un’ora e 23 minuti da Saturno, 26.000 anni dal centro della Via Lattea. La prima luce, quella che si vede alla fine, è in viaggio da 13,8 miliardi di anni.

Il viaggio intero dura tre minuti e mezzo ed è su YouTube: cerca «kosmico_app».

«Trailer» viene dall’inglese to trail, «venire dietro»: i primi si proiettavano in coda al film, non prima.

Per fare il viaggio col dito, alla velocità che vuoi, c’è Kosmico. È gratis, il link è in bio.`, tag: '#universo #spazio #sardegna #astronomia #kosmico', alt: 'La Terra vista da sopra la Sardegna si allontana sempre più in fretta: passano la Luna, Saturno, le stelle, la Via Lattea e Andromeda, fino alla sfera arancione della prima luce, che diventa un puntino. Alla fine la copertina del video «Fino al bordo di tutto».' },
  { id: 'ombra', esce: '2026-12-27T18:30', testo: `Non è il buco nero: è la sua ombra.

M87* pesa quanto 6,5 miliardi di Soli. La luce che gli passa troppo vicino cade dentro, e in mezzo resta il nero. L’anello attorno è luce che ha fatto il giro prima di arrivare a noi.

È una simulazione: in Kosmico puoi girarle attorno col dito. Gratis, il link è in bio.`, tag: '#buconero #universo #astronomia #scienza #kosmico', alt: 'Simulazione del buco nero M87*: un cerchio nero circondato da un anello di luce, con un disco di gas arancione che gli ruota attorno.' },
  { id: 'corona', esce: '2026-12-28T19:30', testo: `Il 2 agosto 2027 la Luna spegnerà il Sole.

Sarà totale dal sud della Spagna alla Mecca: a Luxor il buio durerà più di sei minuti. In Italia sarà parziale ma profonda: 62 per cento a Milano, 74 a Roma, 88 a Cagliari, quasi tutto a Lampedusa.

Attorno al disco nero si apre la corona, dal greco koróne: qualcosa di ricurvo. Una ghirlanda di luce.

Segnati la data, e non guardare mai il Sole senza filtri certificati. In Kosmico la vedi già adesso: Scopri, Calendario del cielo, Eclissi. Gratis, il link è in bio.`, tag: '#eclissi #eclissi2027 #sole #etimologia #kosmico', alt: 'Simulazione dell’eclissi totale di Sole del 2 agosto 2027: la Luna copre il Sole, il cielo diventa blu notte e attorno al disco nero si apre la corona, con lunghi raggi bianchi.' },
  { id: 'altare', esce: '2026-12-29T19:30', testo: `Per secoli è sembrato una collina.

Sotto c’era Monte d’Accoddi: un altare a gradoni di quasi cinquemila anni fa, nella campagna di Sassari. Base e rampa le hanno misurate gli scavi di Ercole Contu e Santo Tinè; il resto è ciò che propongono gli archeologi.

L’hai mai visto da vicino?

Il viaggio di Kosmico comincia da qui. È gratis, il link è in bio.`, tag: '#montedaccoddi #sardegna #sassari #archeologia #kosmico', crediti: 'Terreno: Terrain Tiles, con dati Copernicus.', alt: 'Monte d’Accoddi com’è oggi, un rilievo di pietre nell’erba; poi le pietre si ricompongono e appare l’altare a gradoni con la sua rampa, com’era quasi cinquemila anni fa.' },
  { id: 'albe', esce: '2026-12-31T17:00', testo: `Sedici albe al giorno.

La Stazione Spaziale fa il giro della Terra in 93 minuti, e passa anche sopra la Sardegna. A occhio nudo è una luce bianca che non lampeggia, e attraversa il cielo in pochi minuti dopo il tramonto o prima dell’alba. L’hai mai vista passare?

A noi, per cominciare l’anno nuovo, di albe ne basta una. Auguri!`, tag: '#iss #spazio #sardegna #astronomia #kosmico', crediti: 'Modello della Stazione e mappa della Terra: NASA.', alt: 'Il Sole sorge dietro la Terra e accende di rosso e poi d’oro i pannelli della Stazione Spaziale Internazionale; alla fine tramonta e tutto torna buio.' },
  { id: 'disastro', esce: '2027-01-03T18:30', testo: `«Disastro» è una parola che viene dal cielo.

Dis + astro: sotto una cattiva stella. È nata in italiano nel Cinquecento ed è arrivata fino all’inglese disaster.

La stella del video è esplosa davvero: è la supernova 1987A, vista dalla Terra nel febbraio del 1987.

Quale altra parola vuoi che Rigel smonti? Scrivila qui sotto.`, tag: '#etimologia #parole #supernova #astronomia #kosmico', alt: 'Una stella azzurra esplode in una palla di luce e lascia attorno a sé anelli di gas luminoso: è la supernova 1987A ricostruita in 3D.' },
  { id: 'croce', esce: '2027-01-05T19:30', testo: `Quasi cinquemila anni fa, dalla Sardegna si vedeva la Croce del Sud.

Oggi non sorge più. L’asse della Terra gira piano come quello di una trottola, un giro ogni 26.000 anni circa: il cielo che vedevano loro non è quello che vediamo noi.

Che l’altare guardasse proprio lei è un’ipotesi, non una certezza.

Quel cielo lo ritrovi in Kosmico: il link è in bio.`, tag: '#sardegna #crocedelsud #montedaccoddi #cielo #kosmico', crediti: 'Terreno: Terrain Tiles, con dati Copernicus.', alt: 'Notte di quasi cinquemila anni fa dalla cima di Monte d’Accoddi: la rampa illuminata dalle torce e, sopra l’orizzonte, la costellazione della Croce del Sud.' },
  { id: 'anelli', esce: '2027-01-07T19:30', testo: `Larghi centinaia di migliaia di chilometri. Spessi, in certi punti, una decina di metri.

In proporzione, un disco largo un chilometro sarebbe più sottile di un foglio di carta.

A chi lo racconti stasera?

Saturno ti aspetta in Kosmico: gratis, il link è in bio.`, tag: '#saturno #spazio #astronomia #pianeti #kosmico', crediti: 'Mappa e anelli di Saturno: Solar System Scope, CC BY 4.0.', alt: 'Saturno con i suoi anelli visti dall’alto; la camera scende fino a guardarli di taglio, e gli anelli diventano una linea sottile.' },
  { id: 'terra', esce: '2027-01-10T18:30', testo: `Terra vuol dire «asciutta».

È la stessa radice di torrido e dell’inglese thirst, sete. Curioso, per un pianeta coperto d’acqua per più di due terzi.

Come lo avresti chiamato tu?

Ogni nome del cielo ha una storia: in Kosmico Rigel te la racconta. Il link è in bio.`, tag: '#etimologia #terra #parole #curiosità #kosmico', crediti: 'Mappa della Terra: NASA.', alt: 'La Terra vista dallo spazio, con gli oceani e le nuvole, che gira lentamente su uno sfondo di stelle.' },
  { id: 'polvere', esce: '2027-01-12T19:30', testo: `Di che cosa sei fatto? Di stelle, alla lettera.

Il calcio delle tue ossa e il ferro del tuo sangue li hanno forgiati stelle che non ci sono più. Nella Nebulosa di Orione, a più di mille anni luce da qui, la storia ricomincia adesso.

Mandalo a qualcuno che oggi ha bisogno di ricordarselo.`, tag: '#stelle #universo #nebulosa #astronomia #kosmico', crediti: 'Immagine: NASA, ESA, M. Robberto (STScI/ESA).', alt: 'La Nebulosa di Orione in tre dimensioni, una nuvola rosa e rossa con stelle azzurre; la camera ci entra lentamente.' },
  { id: 'nurra', esce: '2027-01-14T19:30', testo: `Andrebbe quasi da Sassari ad Alghero. E peserebbe come 450.000 Terre.

È una stella di neutroni: ciò che resta quando una stella enorme crolla su se stessa. Un cucchiaino della sua materia pesa qualche miliardo di tonnellate.

Le linee blu sono il suo campo magnetico, calcolato.

Per girarle attorno: Kosmico, gratis, link in bio.`, tag: '#stelladineutroni #sardegna #fisica #universo #kosmico', alt: 'Simulazione di una stella di neutroni: una sfera blu brillante con le linee del campo magnetico che escono ad arco e lo spazio attorno piegato dalla gravità.' },
  { id: 'pianeta', esce: '2027-01-17T18:30', testo: `Pianeta vuol dire «vagabondo».

Per gli antichi erano i punti di luce che non stavano mai fermi. La Terra non era fra loro. Poi, nel 1543, Copernico la mise in moto: da allora siamo vagabondi anche noi.

Tu ti senti più stella fissa o più vagabondo?`, tag: '#etimologia #copernico #pianeti #parole #kosmico', alt: 'Il Sistema Solare visto dall’alto con le orbite disegnate: Mercurio, Venere, la Terra e Marte girano attorno al Sole.' },
  { id: 'galassia', esce: '2027-01-19T19:30', testo: `C’è del latte nella parola «galassia».

Gála, in greco, è il latte: per il mito quella striscia nel cielo era caduta dal seno di Era. I latini la chiamarono via lactea, e noi la chiamiamo ancora così.

Quando l’hai vista l’ultima volta?

La nostra Galassia intera sta in Kosmico: il link è in bio.`, tag: '#vialattea #etimologia #mitologia #astronomia #kosmico', alt: 'La Via Lattea vista da fuori, una spirale di stelle con il centro luminoso, che gira lentamente.' },
  // ------------------------------------------------------------ di riserva, per le settimane dopo
  { id: 'andromeda', esce: '2027-01-21T19:30', testo: `Questa luce è partita prima di noi.

Due milioni e mezzo di anni fa, quando l’Homo sapiens non c’era ancora. È la cosa più lontana che puoi vedere a occhio nudo, in una notte senza luci.

E ci sta venendo incontro. Se ci toccheremo davvero, dicono gli studi più recenti, è quasi un testa o croce.`, tag: '#andromeda #galassia #universo #astronomia #kosmico', alt: 'La galassia di Andromeda, una spirale inclinata con il centro dorato, che si avvicina.' },
  { id: 'betelgeuse', esce: '2027-01-24T18:30', testo: `Un giorno questa stella esploderà.

Betelgeuse è la spalla di Orione: la trovi d’inverno, è quella arancione. Al posto del Sole arriverebbe oltre l’orbita di Marte. Quando esploderà, per qualche mese brillerà come la Luna piena. Può succedere fra centomila anni.

La cerchi stasera?`, tag: '#betelgeuse #orione #stelle #astronomia #kosmico', alt: 'Betelgeuse, una stella arancione enorme con la superficie che ribolle.' },
  { id: 'polare', esce: '2027-01-26T19:30', testo: `La Stella Polare un tempo era un’altra.

Quasi cinquemila anni fa il cielo girava attorno a Thuban, nel Drago. L’asse della Terra si sposta piano, e cambia stella: fra dodicimila anni toccherà a Vega.

La notte del video è quella di Monte d’Accoddi, in Sardegna, nel 2800 a.C.`, tag: '#stellapolare #cielo #sardegna #astronomia #kosmico', crediti: 'Terreno: Terrain Tiles, con dati Copernicus.', alt: 'Cielo notturno di quasi cinquemila anni fa sopra Monte d’Accoddi: le stelle lasciano scie circolari attorno a Thuban.' },
  { id: 'luna', fermo: 'il disegno dello scontro è troppo semplice, e a ogni pezzo del video la scena riparte da capo: prima va rifatta', testo: `La Luna è nata da uno scontro.

Quattro miliardi e mezzo di anni fa un corpo grande come Marte colpì la Terra. Gli astronomi lo chiamano Theia, come la madre di Selene, la Luna. È la spiegazione più accettata, non l’unica.

Stasera, quando la guardi, pensaci.`, tag: '#luna #terra #origini #astronomia #kosmico', alt: 'Disegno animato: Theia colpisce la giovane Terra rovente, i detriti formano un anello e dall’anello nasce la Luna.' },
];
export const didascalia = (p) => [p.testo, [p.crediti, CHIUSA].filter(Boolean).join(' '), p.tag].join('\n\n');
// `node tools/kosmico/reel/piano.mjs [reel]`: i testi pronti da copiare, con i controlli (lunghezza, etichette, prima riga)
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) for (const p of PIANO.filter((q) => !process.argv[2] || q.id === process.argv[2])) { const d = didascalia(p), riga = p.testo.split('\n')[0]; console.log(`--- ${p.id}${p.fermo ? '  FERMO: ' + p.fermo : ''}  ${d.length} caratteri, prima riga ${riga.length}, etichette ${p.tag.split(' ').length}${d.length > 2200 || p.tag.split(' ').length > 5 || riga.length > 95 ? '  DA ACCORCIARE' : ''}${/@(?!kosmico\.app)/.test(d) ? '  LA CHIOCCIOLA CHIAMA UN ALTRO PROFILO: su Instagram il nostro è @kosmico.app' : ''}\n${process.argv[2] ? d + '\n\nalt: ' + p.alt + '\n' : ''}`); }
