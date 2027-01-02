# Kosmico su YouTube

Canale aperto il 26 dicembre 2026: `youtube.com/@kosmico_app`. Dal 27 dicembre il nome è «Kosmico - Illùminati d'immenso», lo stesso di Instagram e Facebook. Qui vanno i racconti più lunghi, in orizzontale; i reel di Instagram ([kosmico-instagram.md](kosmico-instagram.md)) ci vanno anche come Shorts.

## Aspetto

- **Banner** (2560×1440, sotto i 6 MB; le scritte stanno nella fascia centrale di 1544×423, l'unica che si vede sul telefono): la stessa scena dei tre post fissati. Da una cartella con `scaricati/via8k.jpg`: `node scritte.cjs '{"W":2560,"H":1440,"B1":1066.2,"B2":1490.9,"base":728.7,"riga":782,"claimY":890.8,"claimLargo":0.75}'` e poi `python3 -I componi.py '{"u":0.42,"b0":-0.03,"terra":0.86,"buio":1.75,"quiete":1,"anteprima":"banner.jpg","misura":[2560,1440],"q":93}'` (script in `tools/kosmico/fissati`).
- **Link**: «Esplora l'universo, gratis!» → `https://kosmico.app`.
- **Descrizione** (al massimo 1.000 caratteri; si cambia solo a mano, da YouTube Studio). Questa è online dal 27 dicembre 2026, ore 23, riletta sul canale. Riscritta il 27 dicembre 2026 secondo [«Come si scrive»](kosmico-instagram.md#come-si-scrive), per tutto il canale e non per un film solo; la prima riga è quella che si legge in cima alla pagina, senza toccare «altro». *Kósmos* vuol dire «ordine», opposto a caos ([Treccani](https://www.treccani.it/vocabolario/cosmo_(Sinonimi-e-Contrari)/)); che Pitagora sia stato il primo a chiamare così l'universo lo scrive [Diogene Laerzio](http://penelope.uchicago.edu/Thayer/E/Roman/Texts/Diogenes_Laertius/Lives_of_the_Eminent_Philosophers/8/Pythagoras*.html), che riporta anche i nomi di Parmenide e di Esiodo: per questo il testo dice «si racconta». Più indietro c'è forse una radice indoeuropea, *ḱens-*, «annunciare, mettere in ordine», la stessa del latino *censere* ([Wiktionary](https://en.wiktionary.org/wiki/%CE%BA%CF%8C%CF%83%CE%BC%CE%BF%CF%82)):

> Qui si viaggia nell’universo per capire da dove viene tutto quanto, noi compresi.
>
> Certe volte si va lontanissimo, fino alle ultime galassie che si riescono a vedere, o indietro nel tempo, a quando l’universo era appena nato. Altre volte si sceglie un posto solo, un pianeta, una stella o un buco nero, e ci si resta il tempo che serve. E siccome anche le parole vengono da qualche parte, raccontiamo pure quelle, a cominciare dal nostro nome. Kosmico viene da kósmos, che per i greci voleva dire ordine, il contrario del caos. Si racconta che il primo a chiamare così l’universo sia stato Pitagora.
>
> Le immagini sono disegnate a partire da misure vere. Dove le misure finiscono e cominciano le ipotesi, te lo diciamo.
>
> Se vuoi viaggiare per conto tuo, alla velocità che preferisci, Kosmico è gratis e si apre dal browser: https://kosmico.app
>
> La voce che racconta si chiama Rigel, come la stella, ed è fatta con l’IA.
>
> Illùminati d’immenso.

## La fabbrica dei video lunghi

La stessa dei reel (`tools/kosmico/reel`), con un'altra grammatica: orizzontale 1920×1080, niente sottotitoli stampati (escono a parte, in `.srt`), poche scritte grandi, la camera che non stacca mai. I copioni sono in `lunghi.mjs`.

```
export NODE_PATH=$(npm root -g)
node tools/kosmico/reel/gira.cjs provini bordo --largo --fuori <cartella> --passi 1 --a 18,21,34     # i fotogrammi che si vogliono, in un foglio
node tools/kosmico/reel/gira.cjs tutto bordo --largo --bozza 3 --pezzi 6 --fuori <cartella>         # bozza intera, tre volte più piccola: per ritmo e salti
node tools/kosmico/reel/gira.cjs gira bordo --largo --pezzi 12 --solo 11,0,1 --fuori <cartella>     # il video vero, a gruppi di pezzi; poi «monta»
node tools/kosmico/reel/gira.cjs monta bordo --largo --fuori <cartella>                              # voce, musica, scritte: esce l'originale da archivio (pesante) con i due .srt
node tools/kosmico/reel/guarda.mjs bordo --largo --fuori <cartella>                                  # misure, salti, foglio
node tools/kosmico/reel/gira.cjs riduci bordo --largo --mega 98 --fuori <cartella>                   # il file da consegnare, dentro i 100 MB di Buffer
node tools/kosmico/reel/gira.cjs copertina bordo --largo --fuori <cartella>                          # la copertina 1280×720 (da caricare a mano)
```

Per la versione vera conviene `--bozza 0.75`: le immagini si disegnano a 2560×1440 e si rimpiccioliscono, così le stelle in movimento tremolano meno.

**La posa.** Dove la camera corre, un fotogramma fatto di un solo istante mostra le stelle come file di puntini. Lì il fotogramma si gira come in una cinepresa, con l'otturatore aperto per tre quarti del tempo:

- è la media di più istanti. Quanti ne servono lo decide la velocità: `corsa` la misura secondo per secondo, `scie` in `lunghi.mjs` dice dove accendere la posa, fino a quanti istanti e quanti punti di schermo fra l'uno e l'altro (è la parte lenta);
- fra un istante e l'altro ogni stella non è un punto ma il **segmento** che ha percorso: lo fa `scie.mjs`, che modifica gli shader solo mentre si gira. L'app sul telefono resta com'è;
- la media si fa sulla luce vera, prima che l'app la adatti allo schermo. Fatta sulle immagini finite, le scie sottili si spegnevano e le stelle forti lasciavano una riga di nodi.

```
node tools/kosmico/reel/gira.cjs corsa bordo --largo --fuori <cartella>                              # di quanti punti si sposta il bordo dell'immagine in un fotogramma, ogni mezzo secondo
node tools/kosmico/reel/gira.cjs gira bordo --largo --bozza 0.75 --pezzi 48 --solo 44,43 --svelto --muto --fuori <cartella>   # rigirare solo un passaggio: rincorsa breve, senza rifare la musica
```

**La musica.** Nell'app è un accordo solo che respira: va bene lì, perché chi guarda si muove; in un film di tre minuti e mezzo assilla. I video lunghi hanno una colonna scritta apposta in `colonna.mjs` (`colonna: 'bordo'` nel copione), suonata con gli strumenti di Kosmico: un accordo per tappa, silenzi veri quando Rigel dice le cose più importanti, e alla fine il ritorno all'accordo di partenza. Si riscrive senza rigirare niente: `gira.cjs suono bordo --largo --fuori <cartella>`, un paio di minuti.

Senza scheda grafica il film intero chiede circa quattro ore di macchina: conviene girarlo a pezzi, tre alla volta, e rigirare solo ciò che cambia. I pezzi di due divisioni diverse si possono mescolare: `lavoro/bordo/pezzi.txt` è l'elenco che `monta` segue.

**Gli Shorts** sono i reel già girati, rimontati con un'altra chiusa: su YouTube non c'è «link in bio», quindi la riga finale dice «Esploralo gratis su kosmico.app». Escono la stessa sera di Instagram e Facebook: la regola e il perché sono in «Una strada sola» (`docs/kosmico-instagram.md`), i giorni in `piano.mjs calendario`. Sei (nurra, pianeta, galassia, andromeda, betelgeuse, polare) sono usciti il 26 dicembre, caricati a mano, così il canale non partiva vuoto: su YouTube non vanno programmati di nuovo, e in Buffer le loro bozze non ci sono più. Se esce un video lungo, lo Short si sposta: vedi il limite delle 24 ore in «Pubblicare».

```
node tools/kosmico/reel/gira.cjs monta anelli --youtube --fuori <cartella dei reel>                  # esce in <cartella>/youtube/
node tools/kosmico/reel/canale.mjs anelli                                                             # titolo e descrizione
```

**Le copertine degli Short** (`copertine.mjs`) sono della stessa famiglia di quella del film: la K, il titolo grande, la riga d'oro lunga quanto il titolo. Due regole, chieste il 27 dicembre 2026:

- **il titolo è quello pubblicato**, parola per parola: lo dà `canale.mjs`, e se le due versioni non coincidono la copertina non si fa;
- **lo sfondo è una scena di quel video**: lo stesso istante, rigirato in grande e senza sottotitoli, con il soggetto un poco più in basso per lasciare posto al titolo.

```
node tools/kosmico/reel/gira.cjs copertina anelli --bozza 4 --fuori <cartella>                       # prova piccola, dieci secondi; con --a 5,6.6,8 più istanti fra cui scegliere
node tools/kosmico/reel/gira.cjs copertina anelli --fuori <cartella>                                 # quella vera: 2160×3840, sotto i 2 MB
```

Quella vera si guarda sempre: la bozza è a metà misura, e un video che disegna con una tela sua (`atomi`) può venire giusto nella bozza e occupare un quarto del quadro in grande. Chi scrive una scena così fa la tela grande quanto serve (`K.grande`).

Un articolo non resta mai da solo in fondo a una riga («spessi / gli anelli», non «spessi gli / anelli»). Nel quinto più basso niente di importante: lì YouTube scrive le visualizzazioni. Si guarda sempre larga un dito, accanto alle altre: è così che si vede sul canale. Si caricano a mano, da YouTube Studio: Buffer non lo sa fare.

Dove si caricano: YouTube Studio → «Contenuti» → «Shorts» → lo Short → «Miniatura» → «Salva» (diretto: `https://studio.youtube.com/video/<id>/edit`). Per gli Short ancora in programma si aspetta che escano. Che cosa dicono le fonti, lette il 27 dicembre 2026:

- dal 25 novembre 2026 le copertine degli Short sono aperte a tutti i canali, da computer e da telefono ([Tubefilter](https://www.tubefilter.com/2026/11/25/youtube-shorts-thumbnails-all-creators/)); a luglio erano solo per il Programma partner;
- la [pagina di aiuto](https://support.google.com/youtube/answer/72431?hl=it) dice ancora «solo da computer»; consiglia 2160×3840, almeno 640 px, JPG o PNG, e vuole il canale verificato;
- c'è un limite al giorno: se compare «Hai raggiunto il limite giornaliero», si riprende dopo 24 ore.

Provato la notte del 28 dicembre 2026: funziona anche per gli Short già usciti, sette copertine una dietro l'altra. Per controllare da fuori basta la pagina `/@kosmico_app/shorts`: dove la copertina è stata caricata l'immagine si chiama `sardefault.jpg`, dove YouTube usa un fotogramma suo si chiama `oar2.jpg` o `oardefault.jpg`.

**Il trailer** è la strada del film rifatta di corsa, in verticale (`trailer.mjs`): in mezzo Rigel tace e parla un contagiri, che dice dove siamo e quanto ci mette la luce a tornare a casa. Si gira una volta sola e si monta due: per Instagram chiude con «Il viaggio intero è su YouTube», con `--youtube` diventa uno Short e chiude con «è qui, sul canale». La copertina del film nella chiusa è un file della cartella dei video (`copertina-bordo.jpg`, la fa `copertina`).

```
node tools/kosmico/reel/gira.cjs gira trailer --pezzi 9 --insieme 3 --svelto --fuori <cartella>      # le immagini e la musica
node tools/kosmico/reel/gira.cjs monta trailer --fuori <cartella>                                    # per Instagram
node tools/kosmico/reel/gira.cjs monta trailer --youtube --fuori <cartella>                          # per gli Short, in <cartella>/youtube/
```

La scena `linea` è una ripresa sola: `rotta` dice quanto si è lontani a ogni secondo (o a ogni parola di Rigel), `giri` da che parte, `sfiora` accanto a che cosa si passa, `fili` quando la luce parte da un corpo e torna a casa, `cerchi` i confini che non si vedono, `conta` che cosa dice il contatore in basso. Le orbite sono solo quelle degli otto pianeti, e le fasce lontane si spengono prima che i loro puntini si ammucchino attorno al Sole.

## Pubblicare

- Titoli, descrizioni, capitoli e crediti sono in `tools/kosmico/reel/canale.mjs`: `node tools/kosmico/reel/canale.mjs bordo` li stampa pronti e li controlla. Ogni descrizione ha tre cose fisse: l'indirizzo dell'app nelle prime righe, da dove viene una parola, che cosa è vero e che cosa è disegnato. Titolo, descrizione e copertina di un video già uscito si possono cambiare da YouTube Studio senza perdere visualizzazioni, mi piace e commenti; le scritte dentro il video no.
- **Dal 29 dicembre 2026 su YouTube non si passa più da Buffer.** Quella sera il piano gratuito ha smesso di pubblicarci da solo: «Quando dalla Sardegna si vedeva la Croce del Sud» è fallito alle 19:30 con l'avviso del «limite giornaliero», e a ogni tentativo di riprogrammare Buffer risponde che la pubblicazione automatica su YouTube nel piano gratuito non c'è, o che il massimo di post al giorno è **0**. Non era l'orario: Monte d'Accoddi era uscito 24 ore e 18 minuti prima. Dal 26 al 28 dicembre ne lasciava passare uno ogni 24 ore ([la regola di allora](https://support.buffer.com/articles/temporary-youtube-shorts-limits-Ao73PFhXaG)): il film il 26, il trailer il 27 al secondo tentativo, Monte d'Accoddi il 28. **Adesso gli Short si caricano a mano e si programmano da YouTube** («Visibilità» → «Programma»): in una seduta sola si mettono tutti, e YouTube li fa uscire da sé nel giorno e all'ora del calendario, la stessa di Instagram e Facebook. Che cosa caricare sta nella pagina «Da caricare su YouTube» (un Artifact privato): per ogni video il link per scaricarlo, il giorno e l'ora, il titolo e la descrizione da copiare; le copertine si mandano in chat in un file solo. Gli otto Short che erano in programma su Buffer (albe, terra, corona, anelli, polvere, disastro, ombra, piega) sono stati messi **in bozza**, perché nessuno fallisca né esca doppio: testi e video restano lì. Un video non sta mai insieme in programma su Buffer e su YouTube. Per tornare a pubblicare da Buffer serve un piano a pagamento: a dicembre 2026 sono 6 dollari al mese per canale ([prezzi](https://buffer.com/pricing)), e allora le bozze si rimettono in programma con `edit_post` (`mode: customScheduled` e `dueAt`). Via Buffer il file può pesare al massimo **100 MB**.
- **Che cosa c'è nella pagina «Da caricare su YouTube»** (31 dicembre 2026): quattordici video, ognuno con il giorno, il file, il titolo e il testo da copiare. Alla Croce del Sud e agli otto di prima si sono aggiunti i due del trailer (17 gennaio) e i tre sui buchi neri e i buchi bianchi (14, 19 e 28 gennaio). Gli ultimi due non si programmano finché Kosmico 43 non è pubblicato: nella pagina c'è scritto.
- Si passa da Buffer, come per Instagram: il piano gratuito permette tre canali. I video lunghi passano, anche se le pagine di aiuto di Buffer dicono ancora «solo Shorts»: `type: "regularVideo"`, fino a 15 minuti. Il primo, «Fino al confine dell'infinito» (allora «Dalla Terra al bordo dell'universo, in una sola ripresa»), è uscito così il 26 dicembre 2026; la sera stessa è stato rifatto con la musica più bassa e ricaricato a mano, e il primo cancellato. Dal 27 dicembre 2026 alle 21:01 quello buono è [youtube.com/watch?v=nzFC3ObGE8I](https://www.youtube.com/watch?v=nzFC3ObGE8I), col titolo e la copertina nuovi (2560×1440 in HEVC, 98 MB); quello del 26 (`x9VPnnDzO1o`) resta «Non in elenco», perché i vecchi link continuino ad aprirsi. Al prossimo film cambia anche `DOVE.film.facebook` in `piano.mjs`.
- L'account Google che si collega deve essere il proprietario del canale. Un canale appena nato può dover aspettare un giorno o due.
- Buffer su YouTube non mette le copertine: si caricano a mano da YouTube Studio, dopo aver verificato il telefono (`youtube.com/verify`).
- **A mano** si può caricare quanto si vuole (dal computer fino a 15 file per volta), senza il limite delle 24 ore né dei 100 MB. **Dal telefono si sceglie un file solo**: se se ne toccano di più, l'app li cuce in un unico Short (successo il 26 dicembre con «galassia»: 2:06 invece di 0:38). Dopo un caricamento si controllano titoli e testi nel feed (`/feeds/videos.xml?channel_id=UCcgwThriRhdXtPYtZLyFF7A`) e le durate nella lista di tutti i video (`/playlist?list=UUcgwThriRhdXtPYtZLyFF7A`). Un video già uscito non si può sostituire: quello nuovo ha un altro indirizzo. Prima si carica il nuovo, poi si cambia il link in bio, e solo alla fine si cancella il vecchio.
- L'handle non può somigliare a un indirizzo web.
- **I link nelle descrizioni** si possono toccare solo quando il canale ha le «funzionalità avanzate»: prima si verifica il telefono, poi si verifica l'identità (documento o video) oppure si aspetta che il canale abbia un po' di storia. Il canale le ha: servono anche per il «Video correlato», che il 27 dicembre si è potuto mettere.
- **Un testo sul canale resta per sempre**, quello di un post no: niente «oggi» o «stasera» che valgano solo la sera in cui esce. Il 27 dicembre, sotto due Short già online, erano finite le frasi scritte per il 3 gennaio (il perielio) e per l'8 gennaio (la Luna tramontata). Ora `canale.mjs` le toglie dai testi di YouTube e avvisa con «vale un giorno solo».
- **Per controllare** se i testi online sono quelli del piano: titoli e descrizioni stanno nel feed del canale, da confrontare con `node tools/kosmico/reel/canale.mjs <video>`. Fatto il 27 dicembre alle 23:15, dopo che i sei Short caricati a mano hanno avuto titoli e testi nuovi.
- **Da YouTube all'app** si arriva da tre punti che si toccano: il link in cima al canale («kosmico.app», c'è), la prima riga della descrizione di ogni film (sotto finisce dietro «altro»: nel primo film stava al quarto paragrafo) e un commento di Kosmico messo in primo piano. Descrizione e commento si fanno a mano. Sotto gli Short i link non si toccano mai, per nessuno: di lì si passa dal nome del canale. Dagli Short di gennaio, che ricominciano da soli e non hanno più la scheda finale ([come si fanno](kosmico-instagram.md#i-video-che-ricominciano-da-soli)), l'invito è scritto sull'immagine: «kosmico.app», «il link è nel profilo». Il bottone con un sito nella schermata finale c'è solo col Programma partner.
- **Dallo Short al film** si passa con il «Video correlato»: si aggiunge a mano da YouTube Studio, nella modifica dello Short, dopo averlo pubblicato. Sul trailer è stato messo il 27 dicembre alle 22, quando lo Short aveva 391 visualizzazioni e il film, online da un'ora, una sola; subito dopo su Betelgeuse, che ne aveva 1.062. Da qui si vede quanto portano.

## Che cosa pubblicare

Due video lunghi al mese, pochi e curati: YouTube non premia i canali fatti con lo stampino. La voce è già tutta registrata (minuti di sola voce):

- **I viaggi**: «Fino al confine dell'infinito» 2,0; «Come è nato l'universo» 2,7; l'altare di Monte d'Accoddi 3,7; le altre teorie sull'universo, in tutto 10,5.
- **Un mondo alla volta**: ogni pianeta fra 7 e 9 minuti; la Luna 9,2; il Sole 9,1; Plutone 8,0; Halley 6,7; Sagittarius A* 5,4. In tutto le schede hanno 20,6 ore di voce.
- **Contemplazione**: 3,3 minuti di voce sopra la musica, per un video lungo e lento.

## Il documentario «Come è nato l'universo» (proposta del 29 dicembre 2026)

Titolo proposto: «Come è nato l'universo, e come potrebbe finire». Circa 18 minuti, in orizzontale, per domenica 24 gennaio 2027. La voce è tutta registrata (13,2 minuti dai film delle teorie, 2,5 dalle schede): nessuna spesa. Prima del film intero si fa una prova di un minuto, anche per sentire se le due riprese (`film` e `teorie`) hanno lo stesso timbro. Aspetta il sì sulla scaletta.

| Da | Capitolo | Che cosa c'è |
|---|---|---|
| 0:00 | Che cosa ci fosse qui non lo sa nessuno | la prima frase del film del Big Bang, poi il titolo |
| 0:30 | Il racconto che regge: il Big Bang | il film, la prima luce (1965), la parola «bang» |
| 4:00 | Un inizio, ma diverso | senza bordo, l'universo specchio |
| 6:00 | C'era un prima? | rimbalzo, due mondi (ecpirosi e gli Stoici), eoni (Eraclito), corde, buco nero (materia, da mater) |
| 11:30 | Da sempre? | stazionario (l'idea nata al cinema), immobile, inflazione eterna |
| 14:30 | E come finirà? | gelo (entropia, Eliot), strappo, crollo, vuoto |
| 18:00 | Si torna a noi | l'ultima frase del Big Bang: ogni protone del tuo corpo c'era già |

### Il racconto unico (richiesta del 29 dicembre, dopo il sì alla scaletta)

Un racconto solo, alla Carl Sagan, al posto dei pezzi cuciti: stessa strada della scaletta, un filo che parte da Monte d'Accoddi e ci ritorna, testo nuovo e **voce nuova di Rigel**. La registrazione costa e ogni volta aspetta il sì. L'apertura:

> Quasi cinquemila anni fa, nella campagna della Nurra, qualcuno salì la rampa di un grande altare di pietra per stare un poco più vicino al cielo. Non sappiamo che cosa gli chiedesse. Forse quello che ci chiediamo anche noi, in una notte limpida, quando le stelle sembrano non finire mai: da dove viene tutto questo?
>
> I Greci chiamarono kósmos tutto ciò che esiste, e la parola vuol dire ordine. Avevano visto che le stelle ritornano, che le stagioni si ripetono, che il mondo, un poco alla volta, si lascia capire. Da allora abbiamo imparato a leggere la sua luce. La luce ci mette del tempo ad arrivare: più guardiamo lontano, più guardiamo indietro. Proviamo allora a guardare il più lontano possibile.

**La voce dell'apertura è registrata** (sì del 30 dicembre): due riprese in un lotto solo, 3.055 gettoni. Si tiene la prima (59 secondi): le parole tornano tutte (chi trascrive scrive «cosmos» per «kósmos», che ha lo stesso suono) e contro le schede la voce è la stessa, fra 0,79 e 0,89 (il minimo è 0,73). Sono cinque file in `tools/kosmico/reel/voce/`, con i testi in `testi.json`: è voce fatta solo per i video, nell'app non entra, e la fabbrica la serve da lì. Come tutte le frasi registrate, non si ritocca. Il resto del racconto è stato registrato lo stesso giorno: com'è andata sta in `docs/kosmico-documentario.md`.

### Il trailer (30 dicembre: «il minuto di prova lo userò come trailer»)

Il minuto di prova e il trailer sono lo stesso video: l'apertura del documentario, che finisce con «Proviamo allora a guardare il più lontano possibile». Dura 1:17, in orizzontale. Si vede: la salita sulla rampa del grande altare mentre il Sole va giù; la Via Lattea sopra le pietre; il cielo che gira attorno al polo di allora, con la parola «κόσμος» quando Rigel la dice; poi, da «Da allora», la Terra dallo spazio e una corsa di quattordici secondi fino alla prima luce, con il contatore «Da qui a casa la luce ci mette». In fondo una locandina: marchio, titolo, «Il documentario», «Dal 24 gennaio su YouTube».

- **I copioni** sono in `tools/kosmico/reel/origini.mjs`: `origini-trailer` e `origini-1`, la stessa apertura come primo capitolo (la voce entra un secondo dopo, e in fondo c'è solo il titolo, che si spegne). Quasi tutti i tempi sono parole di Rigel: se la voce si sposta, le immagini la seguono.
- **Le riprese a Monte d'Accoddi** sono funzioni del tempo (dove sta la camera, dove guarda, che ora è, quante ore di scia hanno le stelle) e si passano il posto con una dissolvenza incrociata; poi comincia il volo del film (`linea`). Lo fa `racconto()`. Le scritte (`Racconto`): la parola greca, il contatore, il titolo e, solo nel trailer, la locandina (`uscita`).
- **La data** è scritta in un posto solo, `uscita.testo` nel copione. Se cambia: si corregge lì e si rimonta (`monta`, due minuti), senza girare di nuovo.
- **La musica** è scritta per l'apertura (`origini` in `colonna.mjs`): Re e La senza terza sulla rampa, Si minore per la domanda, Sol per «kósmos», La sospeso alla partenza, e il Re pieno solo sul titolo.

```
node tools/kosmico/reel/gira.cjs provini origini-trailer 12 --largo --fuori <cartella>             # un foglio di fotogrammi, per vedere prima di girare
node tools/kosmico/reel/gira.cjs gira origini-trailer --largo --muto --pezzi 9 --insieme 3 --fuori <cartella>
node tools/kosmico/reel/gira.cjs monta origini-trailer --largo --fuori <cartella>
node tools/kosmico/reel/guarda.mjs origini-trailer --largo --fuori <cartella>
```

Senza `--svelto`: le nuvole e il fuoco dell'altare vanno avanti con il tempo trascorso, e con la rincorsa corta i pezzi non combacerebbero. Per questo ogni pezzo ricomincia da capo in formato francobollo, e la ripresa è lenta.

**Com'è andata (30 dicembre).** Girato in 52 minuti (nove pezzi, tre alla volta), montato in due. `guarda.mjs`: 76,5 secondi, 2.296 fotogrammi, nessun salto; alle giunte fra i pezzi la differenza tra un fotogramma e l'altro è la stessa di prima e di dopo. Voce a −14,5 LUFS, musica 20 dB sotto mentre Rigel parla e 10,6 nelle pause, mai sopra. Al primo montaggio, finita la voce, la musica quasi spariva per un secondo e mezzo, proprio durante la corsa (un accordo si spegneva e il successivo non era ancora entrato): ora il La entra sotto le ultime parole. Il file intero pesa 221 MB, troppo per consegnarlo: a chi ha creato Kosmico è andato un file leggero per guardarlo (H.264, 47 MB). Quello da caricare su YouTube si fa con `riduci` quando il trailer è approvato. Tutto girato in Chromium con SwiftShader; il suono è misurato, non ascoltato.

**Approvato il 30 dicembre** («Sì, mi piace, prepara il file per YouTube e il verticale»): il trailer va bene così, e la data scritta in fondo resta il 24 gennaio.

**Il mare che si accendeva.** Guardando la copertina è saltato fuori un difetto dell'altare: di notte, all'orizzonte verso nord-ovest, il mare era una striscia chiara come un neon. Nel trailer si vedeva in basso a sinistra fra 0:29 e 0:44, piccola. Era un errore dell'app (il colore dell'acqua seguiva l'esposizione), corretto in Kosmico 41: vedi `docs/kosmico-stato.md`. Si sono rigirati solo i tre pezzi dove si vedeva (`gira … --solo 3,4,5`) e si è rimontato.

**Per pubblicarlo su YouTube** (video normale, non uno Short; si carica a mano con YouTube Studio):

- il file: `node tools/kosmico/reel/gira.cjs riduci origini-trailer --largo --fuori <cartella>` → `origini-trailer-1440.mp4` (HEVC, 2560×1440, sotto i 100 MB);
- la copertina: `node tools/kosmico/reel/gira.cjs copertina origini-trailer --largo --fuori <cartella>` → `copertina-origini-trailer.jpg`, 1280×720. Non è un fotogramma del video: la scena si mette in posa (`POSA` in `origini.mjs`, e `K.copertina` in `regia.mjs`), con il cielo che gira sopra il tempio a destra e il titolo a sinistra, sotto la riga «Trailer». È diversa da quella del film, che ha la sfera della prima luce;
- titolo e descrizione: `node tools/kosmico/reel/canale.mjs origini-trailer`. Niente capitoli (dura poco più di un minuto: in `canale.mjs` ora `capitoli` si può lasciare fuori). La prima riga dice che il documentario è sul canale dal 24 gennaio; quel giorno le si aggiunge il link;
- i sottotitoli: `origini-trailer.srt`, che esce dal montaggio.

**Il trailer in verticale** (`origini-verticale`, nello stesso file): un video solo per Instagram, Facebook e gli Short di YouTube. Voce, musica e durata sono quelle dell'orizzontale (la musica è proprio lo stesso file: si copia `musica.wav32` nella cartella di lavoro e si gira con `--muto`). Cambia tutto il resto, perché non è un ritaglio:

- **le riprese all'altare** mirano in un altro modo. In basso ci sono i sottotitoli: sulla rampa lo sguardo resta dritto, con il Sole a sinistra e il focolare a destra, e il fuoco sta sopra le parole invece che dietro; finché è giorno l'immagine si scurisce verso il fondo (`basso`), perché sulle pietre al sole le parole non ancora dette non si leggevano. Il cielo che gira si guarda dalla stessa linea dell'app, ma da più indietro e mirando più in basso: il tempio sopra i sottotitoli, il polo a un terzo dello schermo;
- **nello spazio** si guarda da più lontano, perché lo schermo è stretto: la Terra parte a 35.000 km, la Galassia si ferma fra 1,7 e 3,5 × 10¹⁸ km, e la sfera della prima luce si guarda da 4,1 × 10²⁴ km, spostata verso il basso. A quella distanza l'app disegnerebbe anche gli altri universi dell'ipotesi, che qui non c'entrano: `soloNoi` li spegne;
- **le scritte** sono quelle dei reel (`RaccontoAlto`, che estende `Testi`): in alto il marchio con «Il documentario · dal 24 gennaio su YouTube», i sottotitoli dentro l'immagine, la parola greca, il contatore e, in fondo, la locandina.

```
node tools/kosmico/reel/gira.cjs provini origini-verticale 12 --fuori <cartella>
node tools/kosmico/reel/gira.cjs gira origini-verticale --muto --pezzi 9 --insieme 3 --fuori <cartella>
node tools/kosmico/reel/gira.cjs monta origini-verticale --fuori <cartella>
node tools/kosmico/reel/guarda.mjs origini-verticale --fino 90 --fuori <cartella>
node tools/kosmico/reel/gira.cjs copertina origini-verticale --fuori <cartella>      # la copertina dello Short
```

I testi: `node tools/kosmico/reel/piano.mjs origini-verticale` (Instagram e Facebook) e `node tools/kosmico/reel/canale.mjs origini-verticale` (lo Short). In `piano.mjs` esce domenica 17 gennaio 2027 alle 19:30, una settimana prima del documentario.

**A che punto è (30 dicembre):** l'orizzontale è rimontato e consegnato con il mare corretto (file per YouTube da 97,8 MB, HEVC 2560×1440, 2.296 fotogrammi; giunte fra i pezzi lisce, suono identico a prima). Il verticale è montato e consegnato: 1080×1920, 76,5 secondi, 84,2 MB, 19,3 megabit nel secondo più pieno, 2.296 fotogrammi, giunte lisce, suono uguale all'orizzontale secondo per secondo. Dura apposta più di un minuto (è la voce dell'apertura, intera), quindi si controlla con `--fino 90`: Facebook prende reel fino a 90 secondi, Instagram e gli Short di più. Lo Short ha un titolo suo, «Arriva il documentario su come è nato l'universo», perché sul canale non ci siano due video con lo stesso nome; la copertina (`copertina-origini-verticale.jpg`, 2160×3840) porta lo stesso titolo sopra il cielo che gira.

**Sottotitoli in tempo (2 gennaio 2027).** Con i tempi veri delle parole (`voce/tempi.py`) si è visto che nel trailer qualche riga arrivava prima della voce, una di un secondo e sei. Il verticale li ha dentro: rimontato dalle stesse riprese (82,9 MB; fuori dalle scritte e dal velo sotto i sottotitoli l'immagine è la stessa) e sostituito nei post di Instagram e Facebook già in programma per il 17 gennaio, che hanno tenuto testo, giorno e ora. L'orizzontale non li ha dentro: chi lo carica su YouTube usa il file «Sottotitoli del trailer, corretti.srt» al posto di quello del 30 dicembre. I sottotitoli di un video si possono cambiare anche dopo averlo caricato, da YouTube Studio («Sottotitoli», poi il video): il video non si tocca.

**Il testo intero del racconto** è in `docs/kosmico-documentario.md`, approvato il 30 dicembre («il testo mi piace»). **La voce è registrata dal 30 dicembre**: 15 minuti e 27 secondi con l'apertura, 35 file in `tools/kosmico/reel/voce/`; com'è andata, e che cosa si è tenuto di ogni capitolo, è scritto lì in fondo. Il video starà fra i 17 e i 18 minuti. Ora si gira un capitolo alla volta; chi ha creato Kosmico deve ancora dire com'è la voce all'ascolto.

**Quando esce (deciso il 30 dicembre, «Sì per tutto»):** domenica 17 gennaio 2027 alle 19:30, sui tre canali insieme.

- **Instagram e Facebook**: il verticale è in coda su Buffer dal 30 dicembre, come reel, con un video solo caricato una volta. Con questi i reel programmati sono nove per canale, su dieci. Su Facebook l'etichetta dell'IA si mette a mano dopo l'uscita.
- **YouTube**: si carica a mano con YouTube Studio e «Programma» per le 19:30 dello stesso giorno. Sono due video: il trailer orizzontale (video normale, con la sua copertina e i sottotitoli) e il verticale come Short. I titoli sono diversi apposta: «Come è nato l'universo: il trailer» e «Arriva il documentario su come è nato l'universo».
- **Dove sono i file da caricare**: nella pagina privata «Da caricare su YouTube», la stessa degli altri Short da caricare a mano, in fondo, sotto «Domenica 17 gennaio: il trailer del documentario». Lì ci sono i due video, le due copertine, i titoli e le descrizioni da copiare. I file stanno in Buffer come copie da scaricare, tenuti da due «idee» (da lì non si pubblica niente): il trailer orizzontale, la sua copertina, la copertina dello Short; il verticale è lo stesso file dei due reel. I sottotitoli (il file `.srt`) sono stati consegnati in chat il 30 dicembre: su YouTube si aggiungono da «Sottotitoli», «Carica file», «Con codici di tempo».
- **Dallo Short al trailer, e poi al documentario**: quando sono usciti tutti e due, sullo Short si mette come «Video correlato» il trailer orizzontale (prima dell'uscita YouTube non lo lascia scegliere). Va ricordato nel giro del 18 gennaio.
- **Il 24 gennaio**, quando esce il documentario: il suo link va nella prima riga della descrizione del trailer, e nella descrizione dello Short; il «Video correlato» dello Short passa dal trailer al documentario. La stessa sera, alle 19:30, esce anche lo Short «Una parte di te è più vecchia delle stelle» (`atomi`), con il documentario come «Video correlato».

## Guadagni

Dal 1° febbraio 2027 un canale nuovo può chiedere la pubblicità con 1.000 iscritti e 8.000 ore di visione in un anno, oppure 20 milioni di visualizzazioni degli Shorts in novanta giorni.

Fonti dei link (27 dicembre 2026): [quali si toccano](https://support.google.com/youtube/answer/13748639?hl=it), [funzionalità avanzate](https://support.google.com/youtube/answer/9890437?hl=it), [prime righe della descrizione](https://support.google.com/youtube/answer/12948449?hl=it), [commento in primo piano](https://support.google.com/youtube/answer/6000976?hl=it), [schermata finale](https://support.google.com/youtube/answer/6388789?hl=it).

Fonti (26 dicembre 2026): [soglie dal 2027](https://support.google.com/youtube/answer/12843009?hl=en), [banner](https://support.google.com/youtube/answer/10456525?hl=en&co=GENIE.Platform%3DAndroid), [profilo del canale](https://support.google.com/youtube/answer/2657964?hl=en&co=GENIE.Platform%3DAndroid), [handle](https://support.google.com/youtube/answer/11585688?hl=en), [verifica del telefono](https://support.google.com/youtube/answer/171664?hl=en), [link nelle descrizioni](https://support.google.com/youtube/answer/13748639?hl=en), [video correlato negli Short](https://support.google.com/youtube/answer/14075157?hl=en), [collegare i canali a Buffer](https://support.buffer.com/article/564-connecting-your-channels-to-buffer), [Buffer e YouTube](https://support.buffer.com/article/562-using-youtube-shorts-with-buffer).
