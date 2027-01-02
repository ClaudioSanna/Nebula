// Il piano della pagina Instagram: in che ordine escono i reel e che cosa c'è scritto sotto. Regole e lavoro della settimana: docs/kosmico-instagram.md
// `fermo`: non si pubblica ancora, e perché. `testo` è già pronto da pubblicare (la prima riga è quella che si legge prima di «altro»); `alt` descrive il video a chi non lo vede; `crediti` si aggiunge in fondo quando la licenza lo chiede.
// Il racconto sta in `testo` e non chiede niente a nessuno; le cose pratiche (dove si trova Kosmico, la voce, i crediti) stanno nel piede, uguali per tutti. Come si scrive: docs/kosmico-instagram.md, «Come si scrive»
const PIEDE = { instagram: 'Kosmico è gratis. I due link sono in bio.', facebook: 'Kosmico è gratis, il link è in cima alla pagina.', youtube: 'Kosmico è gratis e si apre dal browser: kosmico.app' }, VOCE = 'La voce è fatta con l’IA.';
// Ogni video breve è una tappa della strada del film, e lo dice: così da un canale si arriva all'altro (il trailer il film lo nomina già nel testo)
const TAPPA = { instagram: 'Questa è solo una tappa. Il viaggio intero, fino al confine dell’infinito, è su YouTube, e Kosmico è gratis: i link sono in bio.', facebook: 'Questa è solo una tappa. Il viaggio intero, fino al confine dell’infinito, è su YouTube, sul canale kosmico_app. Kosmico è gratis, il link è in cima alla pagina.', youtube: 'Questa è solo una tappa. Il viaggio intero, fino al confine dell’infinito, è qui sul canale. Kosmico è gratis e si apre dal browser: kosmico.app' };
// le parole che cambiano da una pagina all'altra: dove si vede il film
const DOVE = { film: { instagram: 'è su YouTube.', facebook: 'è su YouTube: https://www.youtube.com/watch?v=nzFC3ObGE8I', youtube: 'è qui sul canale.' },
  // il documentario «Come è nato l'universo»: «dal 24 gennaio» resta vero anche dopo l'uscita, così il testo non scade
  doc: { instagram: 'è su YouTube dal 24 gennaio.', facebook: 'è su YouTube dal 24 gennaio, sul canale kosmico_app.', youtube: 'è qui sul canale dal 24 gennaio 2027.' },
  uscito: { instagram: 'è su YouTube.', facebook: 'è su YouTube, sul canale kosmico_app.', youtube: 'è qui sul canale.' } };      // `uscito`: per i video che escono dopo il documentario
// Una strada sola: lo stesso video esce la stessa sera su Instagram, Facebook e YouTube, nell'ordine del viaggio, da casa ad Andromeda. `esce`: il giorno e l'ora dati a Buffer per Instagram e Facebook. `youtube`: solo quando lì il giorno o l'ora sono diversi. Dal 29 dicembre 2026 Buffer gratuito su YouTube non pubblica più: gli Short si caricano a mano e si programmano da YouTube Studio, alla stessa ora degli altri due. `online`: su YouTube c'è già, caricato a mano il 26 dicembre 2026
export const ORARI = { zona: 'Europe/Rome', ora: '19:30' };
export const PIANO = [
  { id: 'trailer', esce: '2026-12-27T21:05', youtube: '2026-12-27T18:03', testo: `Nel 1990, su proposta di Carl Sagan, la sonda Voyager 1 si voltò indietro e fotografò la Terra da sei miliardi di chilometri. Nella foto siamo un puntino. «Guarda ancora quel puntino», scrisse lui. «È qui. È casa. Siamo noi.»

In questo viaggio si parte da sopra la Sardegna e si va ancora più lontano, finché dentro un puntino ci sta tutto quello che riusciamo a vedere, galassie comprese. Poi si torna a casa.

Il film intero {film}`, tag: '#carlsagan #universo #spazio #sardegna #kosmico', alt: 'La Terra vista da sopra la Sardegna si allontana sempre più in fretta: passano la Luna, Saturno, le stelle, la Via Lattea e Andromeda, fino alla sfera arancione della prima luce, che diventa un puntino. Alla fine la copertina del film «Fino al confine dell’infinito».' },
  { id: 'ombra', esce: '2026-12-27T18:30', youtube: '2027-01-10T19:30', testo: `Un buco nero non si può vedere, perché la luce che ci cade dentro non esce più. Si può vedere però il buio che lascia in mezzo alla luce che gli gira attorno, e gli astronomi quel buio lo chiamano ombra.

La prima l’abbiamo vista nel 2019, grazie a una rete di radiotelescopi sparsi per il mondo, dalle Hawaii alla Spagna, che hanno lavorato come se fossero uno solo, grande quanto la Terra. È proprio quella di questo buco nero, M87*, che sta a 54 milioni di anni luce da noi.

Nel video è ricostruito al computer, e in Kosmico ci puoi girare attorno col dito.`, tag: '#buconero #universo #astronomia #scienza #kosmico', alt: 'Simulazione del buco nero M87*: un cerchio nero circondato da un anello di luce, con un disco di gas arancione che gli ruota attorno.' },
  { id: 'altare', esce: '2026-12-28T19:30', youtube: '2026-12-28T19:10', testo: `Quando costruirono quest’altare, le piramidi di Giza non c’erano ancora. Si chiama Monte d’Accoddi e sta in mezzo alla campagna, fra Sassari e Porto Torres.

Kosmico comincia da lì perché è la mia terra, e quello è uno dei luoghi più antichi che abbiamo.

Si può visitare, e dal vivo è bellissimo.`, tag: '#montedaccoddi #sardegna #sassari #archeologia #kosmico', crediti: 'Terreno: Terrain Tiles, con dati Copernicus.', alt: 'Monte d’Accoddi com’è oggi, un rilievo di pietre nell’erba; poi le pietre si ricompongono e appare l’altare a gradoni con la sua rampa, com’era quasi cinquemila anni fa.' },
  { id: 'croce', esce: '2026-12-29T19:30', testo: `Oggi per vedere bene la Croce del Sud bisogna fare le valigie e arrivare almeno ai Tropici. Chi ha costruito Monte d’Accoddi, quasi cinquemila anni fa, la vedeva da casa.

È la Terra che si è mossa, non lei. Oscilla piano, come una trottola, e per completare un giro ci mette circa ventiseimila anni. Così, un poco alla volta, dalla Sardegna quelle stelle sono scese sotto l’orizzonte.`, tag: '#sardegna #crocedelsud #montedaccoddi #cielo #kosmico', crediti: 'Terreno: Terrain Tiles, con dati Copernicus.', alt: 'Notte di quasi cinquemila anni fa dalla cima di Monte d’Accoddi: la rampa illuminata dalle torce e, sopra l’orizzonte, la costellazione della Croce del Sud.' },
  { id: 'polare', esce: '2026-12-30T19:30', online: true, testo: `Monte d’Accoddi è più vecchio della Stella Polare. La stella c’era già, naturalmente, ma il nord lo indicava un’altra.

L’asse della Terra si sposta pianissimo, e ogni tanto cambia stella. Fra circa dodicimila anni toccherà a Vega, una delle più luminose del cielo, e chi ci sarà avrà una Polare molto più bella della nostra.`, tag: '#stellapolare #cielo #sardegna #astronomia #kosmico', crediti: 'Terreno: Terrain Tiles, con dati Copernicus.', alt: 'Cielo notturno di quasi cinquemila anni fa sopra Monte d’Accoddi: le stelle lasciano scie circolari attorno a Thuban.' },
  { id: 'albe', esce: '2026-12-31T17:00', testo: `Sulla Stazione Spaziale anche il Capodanno funziona a modo suo. Samantha Cristoforetti ha raccontato che quello del 2015 lo festeggiarono tre volte: a mezzanotte di Mosca, a mezzanotte nostra e a mezzanotte di Greenwich, che è l’ora della Stazione.

Di albe, domani, ne vedranno sedici. Noi una sola, quindi conviene godersela. Buon anno!`, tag: '#iss #spazio #sardegna #astronomia #kosmico', crediti: 'Modello della Stazione e mappa della Terra: NASA.', alt: 'Il Sole sorge dietro la Terra e accende di rosso e poi d’oro i pannelli della Stazione Spaziale Internazionale; alla fine tramonta e tutto torna buio.' },
  { id: 'terra', esce: '2027-01-01T19:30', testo: `Carl Sagan diceva che la superficie della Terra è la riva dell’oceano cosmico, e che noi ci siamo appena bagnati i piedi.

Il nome sembra scelto apposta. In origine «terra» voleva dire la parte asciutta, quella che comincia dove finisce il mare.

Poi abbiamo chiamato così un pianeta intero, che è coperto d’acqua per più di due terzi. Del resto il nome gliel’ha dato chi ci camminava sopra.`, tag: '#etimologia #terra #parole #carlsagan #kosmico', crediti: 'Mappa della Terra: NASA.', alt: 'La Terra vista dallo spazio, con gli oceani e le nuvole, che gira lentamente su uno sfondo di stelle.' },
  { id: 'corona', esce: '2027-01-02T19:30', testo: `Il Sole è quattrocento volte più largo della Luna, ma è anche quattrocento volte più lontano. Per questo, quando si mettono in fila, lei riesce a coprirlo tutto, e attorno resta soltanto la corona.

Succederà lunedì 2 agosto 2027. Dal sud della Spagna fino alla Mecca farà notte in pieno giorno, e a Luxor il buio durerà più di sei minuti. In Italia ne vedremo sparire una bella fetta: il 62 per cento a Milano, il 74 a Roma, l’88 a Cagliari, quasi tutto a Lampedusa.

Per guardarla servono gli occhiali da eclissi, quelli certificati, e conviene procurarseli per tempo. Se invece non ti va di aspettare, nel Calendario del cielo di Kosmico c’è già.`, tag: '#eclissi #eclissi2027 #sole #etimologia #kosmico', alt: 'Simulazione dell’eclissi totale di Sole del 2 agosto 2027: la Luna copre il Sole, il cielo diventa blu notte e attorno al disco nero si apre la corona, con lunghi raggi bianchi.' },
  { id: 'pianeta', esce: '2027-01-03T19:30', online: true, testo: `«Abbiamo cominciato come vagabondi, e vagabondi siamo ancora», scriveva Carl Sagan. Parlava di noi esseri umani, ma vale anche per il pianeta che ci porta in giro: pianeta, in greco, vuol dire proprio vagabondo.

Nel tempo che ci hai messo a leggere fin qui, la Terra ha già fatto più di trecento chilometri attorno al Sole. Oggi, poi, corre più del solito, perché è il giorno dell’anno in cui gli passa più vicino. E magari tu sei sul divano.`, tag: '#etimologia #pianeti #copernico #carlsagan #kosmico', alt: 'Il Sistema Solare visto dall’alto con le orbite disegnate: Mercurio, Venere, la Terra e Marte girano attorno al Sole.' },
  { id: 'anelli', esce: '2027-01-04T19:30', testo: `Nel 1610 Galileo puntò il cannocchiale su Saturno e credette di vedere tre corpi in fila. Due anni dopo i due ai lati erano spariti, e non riusciva a spiegarselo.

Erano gli anelli, visti di taglio. Per farsi un’idea, un foglio di carta con le stesse proporzioni sarebbe largo quasi tre chilometri: se lo guardi dal bordo, non c’è più.

Alla fine del video succede anche a te.`, tag: '#saturno #spazio #astronomia #pianeti #kosmico', crediti: 'Mappa e anelli di Saturno: Solar System Scope, CC BY 4.0.', alt: 'Saturno con i suoi anelli visti dall’alto; la camera scende fino a guardarli di taglio, e gli anelli diventano una linea sottile.' },
  { id: 'betelgeuse', esce: '2027-01-05T19:30', online: true, testo: `D’inverno Orione è facile da trovare, per via delle tre stelle in fila. Quella arancione, in alto a sinistra, è Betelgeuse.

Il nome, probabilmente, è nato da una svista. In arabo voleva dire «la mano di al-Jawzāʾ», una figura del cielo antico; poi qualcuno, copiando, perse un puntino, e la y diventò una b.

Quanto all’esplosione non c’è fretta: potrebbero mancare centomila anni, ed è abbastanza lontana da non farci niente. Stasera puoi guardarla con calma.`, tag: '#betelgeuse #orione #stelle #astronomia #kosmico', alt: 'Betelgeuse, una stella arancione enorme con la superficie che ribolle.' },
  { id: 'nurra', esce: '2027-01-06T19:30', online: true, testo: `Quando una stella molto più grande del Sole finisce il combustibile, crolla su se stessa e può restare una palla come questa. Si chiama stella di neutroni, e un cucchiaino della sua materia peserebbe più di un miliardo di tonnellate.

Sono così piccole che trovarle è un’impresa. Giovanni Bignami e Patrizia Caraveo ne inseguirono una per quasi vent’anni. Lui la chiamò Geminga: gemin perché sta nei Gemelli, ga perché all’inizio si vedeva soltanto nei raggi gamma.

Diceva che averle trovato il nome era il suo più grande contributo all’astrofisica.`, tag: '#stelladineutroni #astronomia #sardegna #universo #kosmico', alt: 'Simulazione di una stella di neutroni: una sfera blu brillante con le linee del campo magnetico che escono ad arco e lo spazio attorno piegato dalla gravità.' },
  { id: 'polvere', esce: '2027-01-07T19:30', testo: `Carl Sagan diceva che per fare una torta di mele partendo da zero bisogna prima inventare l’universo. Margherita Hack la faceva più breve: siamo figli delle stelle.

All’inizio c’erano quasi soltanto idrogeno ed elio, e con quelli non ci fai né le mele né le ossa. Il resto lo hanno cucinato le stelle, che morendo lo hanno sparso in giro.

Nella Nebulosa di Orione, quella del video, stanno nascendo stelle nuove con gli avanzi di quelle vecchie.`, tag: '#margheritahack #carlsagan #stelle #universo #kosmico', crediti: 'Immagine: NASA, ESA, M. Robberto (STScI/ESA).', alt: 'La Nebulosa di Orione in tre dimensioni, una nuvola rosa e rossa con stelle azzurre; la camera ci entra lentamente.' },
  { id: 'galassia', esce: '2027-01-08T19:30', online: true, testo: `Non tutti ci hanno visto del latte. Nel deserto del Kalahari c’è un popolo che la Via Lattea la chiama la spina dorsale della notte, come se il cielo fosse un grande animale e noi ci vivessimo dentro. Lo raccontava Carl Sagan.

Dalle nostre città quasi non si vede più, ma basta una notte senza Luna, lontano dai lampioni, e la ritrovi. Stasera, per esempio, la Luna è già tramontata.

Nel video invece la guardi da fuori, come non l’ha mai vista nessuno: è una ricostruzione.`, tag: '#vialattea #etimologia #carlsagan #astronomia #kosmico', alt: 'La Via Lattea vista da fuori, una spirale di stelle con il centro luminoso, che gira lentamente.' },
  { id: 'disastro', esce: '2027-01-09T19:30', testo: `Ogni volta che diciamo «che disastro» stiamo dando la colpa a una stella. Per secoli si è creduto che le sventure fossero scritte in cielo, e la parola ci è rimasta.

Margherita Hack, che le stelle le ha studiate per tutta la vita, degli oroscopi rideva. Quando le chiedevano di che segno fosse, rispondeva: «E chi lo sa?».

La stella del video è esplosa sul serio, e da qui la vedemmo nel febbraio del 1987. Non ha fatto male a nessuno, perché era a più di 160.000 anni luce.

Se c’è una parola di cui vorresti conoscere l’origine, scrivila nei commenti.`, tag: '#margheritahack #etimologia #parole #supernova #kosmico', alt: 'Una stella azzurra esplode in una palla di luce e lascia attorno a sé anelli di gas luminoso: è la supernova 1987A ricostruita in 3D.' },
  { id: 'andromeda', esce: '2027-01-10T19:30', online: true, testo: `Se ti allontani dalle luci della città, nelle sere d’inverno Andromeda si vede a occhio nudo. È una macchiolina chiara, niente di che, ed è forse la cosa più lontana che vedrai mai senza strumenti.

Il primo che ne scrisse, per quanto ne sappiamo, fu un astronomo persiano, al-Sufi, nel 964. La chiamò «piccola nube». Ci sono voluti quasi mille anni per capire che era un’altra galassia, più grande della nostra.`, tag: '#andromeda #galassia #universo #astronomia #kosmico', alt: 'La galassia di Andromeda, una spirale inclinata con il centro dorato, che si avvicina.' },
  { id: 'piega', esce: '2027-01-12T19:30', testo: `Hai presente un vinile dimenticato in macchina d’estate? Un bordo va su e l’altro va giù. La nostra galassia è messa più o meno così, e gli inglesi usano la stessa parola per tutti e due: warp. Mille anni fa voleva dire lanciare.

I primi ad accorgersene furono i radioastronomi, nel 1957. Nel 2019 un gruppo di astronomi l’ha disegnata in tre dimensioni misurando 1.339 stelle che pulsano.

Nel video la piega è ingrandita tre volte, altrimenti si vedrebbe appena. Chi l’abbia fatta, per certo, non lo sa ancora nessuno.`, tag: '#vialattea #galassia #universo #astronomia #kosmico', alt: 'La Via Lattea vista da fuori, quasi di taglio: il disco è piegato, da un lato sale e dall’altro scende, e una linea d’oro ne segue il bordo. Accanto si vedono due galassie più piccole.' },
  // I buchi neri e i buchi bianchi (bianchi.mjs). `teoria`: il film di questa idea è dentro Kosmico, e il piede lo dice
  { id: 'madre', esce: '2027-01-14T19:30', teoria: 'bucomadre', testo: `Da piccoli l’abbiamo chiesto quasi tutti. Va bene il Big Bang, ma prima che cosa c’era?

Per il fisico Lee Smolin forse c’era una stella, in un altro universo. Se è andata così il nostro universo ha una madre, e siccome di buchi neri ne sono nati tanti anche qui, lei a quest’ora sarebbe già nonna.

Smolin ci ha ragionato come Darwin. I figli somigliano alla madre ma non del tutto, e dopo molte generazioni gli universi più comuni sarebbero quelli bravi a fare stelle, perché sono le stelle a lasciare i buchi neri.

Da dentro non c’è modo di guardare fuori, e quindi per ora nessuno sa se è vero.`, tag: '#buconero #bigbang #universo #scienza #kosmico', alt: 'Una stella arancione crolla su se stessa e diventa un buco nero. Ci si cade dentro, e nel buio una sfera di materia incandescente si stringe in un punto, rimbalza e si apre come una finestra su una nebbia rosa e viola, in cui poi si accendono le galassie. Poi un altro buco nero, con il suo disco di luce, e dietro il buio di nuovo la stella dell’inizio.' },
  // Il trailer del documentario, in verticale (`origini-verticale` in origini.mjs). `annuncio`: non è una tappa del viaggio, quindi in fondo ha il piede semplice. Esce domenica 17 gennaio 2027, una settimana prima del documentario (deciso il 30 dicembre); su YouTube lo Short e il trailer orizzontale si caricano a mano per la stessa ora
  { id: 'origini-verticale', esce: '2027-01-17T19:30', youtube: '2027-01-17T19:30', annuncio: true, testo: `Per secoli è sembrata una collina qualsiasi, in mezzo ai campi fra Sassari e Porto Torres. Nel 1952 hanno cominciato a scavare, e sotto c’era un altare a gradoni di quasi cinquemila anni fa. Si chiama Monte d’Accoddi.

Chi saliva quella rampa aveva sopra la testa un cielo un poco diverso dal nostro. La stella attorno a cui gira tutto, nel video, è Thuban, nel Drago. La Polare, allora, girava come tutte le altre.

Da lì parte il racconto di come è cominciato l’universo, e di come potrebbe finire. Il documentario intero {doc}`, tag: '#universo #montedaccoddi #sardegna #astronomia #kosmico', alt: 'Al tramonto si sale la rampa di un grande altare di pietra, fino al focolare acceso in cima. Poi la Via Lattea sopra l’altare, e le stelle che girano attorno al polo mentre compare la parola greca kósmos, ordine. La Terra si allontana sempre più in fretta, fino alla sfera della prima luce. Alla fine il titolo, «Come è nato l’universo», e la scritta «Dal 24 gennaio su YouTube».' },
  { id: 'ventotto', esce: '2027-01-19T19:30', teoria: 'bianco', testo: `Più un buco nero è grande, più tempo ti lascia. In quello di M87, il primo che siamo riusciti a fotografare, dall’orizzonte al centro passerebbero quasi dodici ore. Faresti in tempo a dormire.

Chi ti guarda da lontano, intanto, non ti vede mai entrare. Ti vede rallentare vicino al bordo, farti sempre più rosso e poi spegnerti, come una brace.

La caduta è calcolata con le formule di Einstein, per un buco nero che non ruota. Quello al centro della Via Lattea quasi certamente ruota, e i secondi sarebbero meno. Il rimbalzo invece, per ora, è un’idea.`, tag: '#buconero #vialattea #einstein #scienza #kosmico', alt: 'Si cade dentro il buco nero al centro della Via Lattea. Il cielo si stringe in un anello di luce attorno al buio, un contatore scende da 28 secondi a zero, e sotto c’è scritto quanto pesa lo strappo sui piedi: pochi grammi, poi etti, poi tonnellate. Allo zero compare una trama di anelli dorati e azzurri. Poi il buio si riapre su un altro cielo, con le sue stelle e un altro buco nero.' },
  // Il video breve della sera in cui esce il documentario: quattro frasi dell'ultimo capitolo, in giro (atomi.mjs). Il cielo è quello vero di quella sera, alle nove
  { id: 'atomi', esce: '2027-01-24T19:30', annuncio: true, testo: `Nel tuo corpo sei atomi su dieci sono idrogeno. I nuclei di quegli atomi si sono formati nei primi istanti dell’universo, quando di stelle non ce n’era ancora nessuna. Quasi tutti gli altri, dall’ossigeno che respiri al ferro del sangue, li hanno fatti le stelle.

La sera del 24 gennaio, se è sereno, esci dopo le nove e guarda verso est. La Luna è quasi piena, Marte le sta accanto, a sinistra, e Giove è più in alto. Nel video la Luna e Marte sono al loro posto, sopra Monte d’Accoddi. Se ci fai caso, la stellina rossa, che è il ferro, diventa Marte. Anche Marte è rosso per il ferro, quello arrugginito della sua polvere.

Il racconto intero, da come è cominciato l’universo a come potrebbe finire, dura diciannove minuti ed {uscito}`, crediti: 'La frase di Carl Sagan viene dalla prima puntata di «Cosmos», del 1980.', tag: '#universo #atomi #carlsagan #sardegna #kosmico', alt: 'Una persona di profilo, controluce davanti alla Via Lattea, guarda il cielo. Dentro la sua sagoma si accendono centinaia di piccole luci, prima bianche, poi dentro una nebbia dorata, poi azzurre, arancioni e una rossa. Una riga d’oro segue il contorno del viso, e dentro compare la sera del 24 gennaio sopra l’altare di Monte d’Accoddi, con la Luna, Marte e una persona piccola in cima. Ci si avvicina alla sua schiena, e dentro c’è di nuovo la Via Lattea, con chi la guarda.' },
  { id: 'contrario', esce: '2027-01-28T19:30', teoria: 'bianco', testo: `I latini per dire bianco avevano due parole, albus per il bianco spento e candidus per quello che brilla. La nostra arriva dai popoli germanici, che con blank volevano dire lucente. A un buco bianco sta bene, perché è un posto da cui la luce può soltanto uscire.

Nel 1964 il fisico sovietico Igor Novikov provò a spiegarci i quasar, le luci lontanissime che gli astronomi avevano appena scoperto. Forse, pensava, sono pezzi di Big Bang rimasti indietro, che si aprono più tardi degli altri. Poi si è capito che al centro di ogni quasar c’è proprio il contrario, un buco nero.`, tag: '#bucobianco #buconero #bigbang #etimologia #kosmico', alt: 'Un buco bianco: una palla di luce da cui escono raggi dorati, dentro un disco di gas. La luce si spegne e resta un buco nero, ripreso come da un telefono, mentre una stella gli gira attorno e ci cade dentro. Poi il video torna indietro e la stella esce. Compare l’equazione di Einstein, con una freccia del tempo che si gira. Il buco bianco si allontana e sparisce, un punto di luce scoppia, arrivano le galassie, e tutto si riavvolge fino alla palla di luce dell’inizio.' },
  { id: 'dante', esce: '2027-03-25T19:30', fermo: 'il giorno lo decide chi ha creato Kosmico (proposto il 25 marzo, giornata dedicata a Dante), e prima deve essere pubblicato Kosmico 43', teoria: 'bianco', testo: `Quando Dante esce dall’Inferno manca poco all’alba. Si trova su un’isola, dall’altra parte del mondo rispetto a Gerusalemme, e le stelle del video sono quelle che si vedevano da lì nella primavera del 1300. Le abbiamo rimesse al loro posto, e accanto al dito di Virgilio è comparsa la Croce del Sud.

Al centro della Terra il basso diventa l’alto, e Dante lo scrive quasi quattrocento anni prima di Newton. Quando ci passa lui, però, resta confuso e deve farselo spiegare da Virgilio.`, crediti: 'Il disegno di Dante e Virgilio è di Gustave Doré, inciso da Héliodore Pisan nel 1861.', tag: '#dante #divinacommedia #bucobianco #stelle #kosmico', alt: 'Dante e Virgilio, in un’incisione di Gustave Doré, su una rupe davanti al mare. Sopra di loro il cielo vero, con la Via Lattea e la Croce del Sud. Poi la Terra disegnata a righe e tagliata a metà, con l’imbuto dell’Inferno: due luci scendono fino al centro, la Terra si capovolge, e le due luci risalgono per una galleria verso un buco rotondo pieno di stelle. Il viaggio ricomincia dentro un buco nero: una trama di anelli, un cerchio di stelle che si apre, e di nuovo Dante e Virgilio sotto lo stesso cielo.' },
  { id: 'luna', fermo: 'il disegno dello scontro è troppo semplice, e a ogni pezzo del video la scena riparte da capo: prima va rifatta', testo: `La storia più probabile è questa. Quattro miliardi e mezzo di anni fa un corpo grande come Marte ci venne addosso, e con i pezzi rimasti in giro si formò la Luna.

Gli astronomi quel corpo lo chiamano Theia, come la madre di Selene, che per i greci era la Luna. Il resto di Theia, probabilmente, ce l’abbiamo sotto i piedi.`, tag: '#luna #terra #origini #astronomia #kosmico', alt: 'Disegno animato: Theia colpisce la giovane Terra rovente, i detriti formano un anello e dall’anello nasce la Luna.' },
];
// il piede di chi racconta una teoria: il film è nell'app, e del tema si parla nel documentario
const TEORIA = { instagram: (t, d) => `Il film di questa idea è in Kosmico, gratis, e il link è in bio. Il documentario su come è nato l’universo ${DOVE[d].instagram}`, facebook: (t, d) => `Il film di questa idea è in Kosmico, gratis: https://kosmico.app/#nascita=${t}\nIl documentario su come è nato l’universo ${DOVE[d].facebook}`, youtube: (t, d) => `Il film di questa idea è in Kosmico, gratis, e si apre dal browser: kosmico.app\nIl documentario su come è nato l’universo ${DOVE[d].youtube}` };
export const didascalia = (p, pagina = 'instagram') => [p.testo.replace(/\{(\w+)\}/g, (_, k) => DOVE[k][pagina]), (p.teoria ? TEORIA[pagina](p.teoria, p.esce > '2027-01-24' ? 'uscito' : 'doc') : (p.id === 'trailer' || p.annuncio ? PIEDE : TAPPA)[pagina]) + '\n' + [VOCE, p.crediti].filter(Boolean).join(' '), p.tag].join('\n\n');
// Le frasi da spot, che non si scrivono più (docs/kosmico-instagram.md, «Come si scrive»). «minga» in Sardegna è ambiguo: di Geminga si dice gemin, i Gemelli, e ga, i raggi gamma, e il nome non va nei video, nei titoli e nelle etichette
const VIETATE = [/una sola ripresa|senza (mai )?staccare|bordo di tutto/i, /\bminga\b/i, /a chi lo racconti|mandalo a|tagga|lo sapevi/i, /(?<!\p{L})non è [^.:]{1,60}: è(?!\p{L})/iu, /link in bio!/i];
export const spot = (d) => VIETATE.map((r) => d.match(r)?.[0]).filter(Boolean);
// `node tools/kosmico/reel/piano.mjs [reel]`: i testi pronti da copiare, con i controlli (lunghezza, etichette, prima riga)
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) for (const p of PIANO.filter((q) => !process.argv[2] || q.id === process.argv[2])) { const d = didascalia(p), riga = p.testo.split(/(?<=[.!?])\s/)[0]; console.log(`--- ${p.id}${p.fermo ? '  FERMO: ' + p.fermo : ''}  ${d.length} caratteri, prima frase ${riga.length}, etichette ${p.tag.split(' ').length}${d.length > 2200 || p.tag.split(' ').length > 5 || riga.length > 125 ? '  DA ACCORCIARE' : ''}${/@(?!kosmico\.app)/.test(d) ? '  LA CHIOCCIOLA CHIAMA UN ALTRO PROFILO: su Instagram il nostro è @kosmico.app' : ''}${spot(d).length ? '  FRASE DA SPOT: ' + spot(d).join(', ') : ''}\n${process.argv[2] ? d + '\n\nalt: ' + p.alt + '\n' : ''}`); }
// `node tools/kosmico/reel/piano.mjs calendario`: il calendario unico dei tre canali, dal primo giorno all'ultimo
export const suYoutube = (p) => (p.online ? null : p.youtube || p.esce);
if (process.argv[2] === 'calendario' && import.meta.url.endsWith(process.argv[1].split('/').pop())) for (const p of PIANO.filter((q) => q.esce && !q.fermo)) { const y = suYoutube(p); console.log(`${p.esce.replace('T', ' ')}  ${p.id.padEnd(11)} Instagram, Facebook${y ? (y === p.esce ? ', YouTube' : `; YouTube ${y.replace('T', ' ')}`) : '; su YouTube c’è già'}`); }
