# Kosmico su Instagram: come lavora la pagina

Questo foglio serve a chi porta avanti la pagina senza ricordare le conversazioni passate (anche a una sessione automatica di Claude). Chi ha creato Kosmico ha deciso così, il 25 dicembre 2026: «Dovrai essere pienamente autonomo», per piano, testi, video e pubblicazione. Restano a chi l’ha creato: i profili e le password, le risposte a commenti e messaggi, dire di no.

## La pagina

- **Nome**: «Kosmico - Illùminati d'immenso» (scelto da chi ha creato Kosmico). **Utente**: `kosmico.app`, aperto il 26 dicembre 2026: https://www.instagram.com/kosmico.app
- **Biografia**: «Esplora l’universo, gratis ↓», ridotta all’essenziale da chi ha creato Kosmico: non si allunga. Sotto, il link all’app: `https://kosmico.app` (funziona dal 26 dicembre 2026).
- **Foto**: il logo (K dentro l’anello) su blu notte.
- **Tono**: quello di chi racconta il cielo a un amico. Si dice che cosa è certo, che cosa è un’ipotesi, che cosa è una simulazione. Le regole sono in «Come si scrive».
- **Tre rubriche**: «Da vicino» (le meraviglie), «Com’era» (le origini, Monte d’Accoddi), «Da dove viene» (le parole). Si alternano.
- **Ritmo**: martedì, giovedì e domenica sera, ora di Roma.

## Come si scrive

Il 27 dicembre 2026 chi ha creato Kosmico ha detto che testi e titoli erano spesso «molto artificiali e poco umani». Da allora si fa così, per i post, i titoli, le copertine e le scritte dentro i video.

- **Come si parla a una persona seduta accanto.** Frasi intere, legate fra loro, con «tu» o «noi». Si comincia da una cosa vicina (una valigia, una torta di mele, la mezzanotte di Capodanno) e da lì si apre. È il modo di Carl Sagan; da tenere a mente anche Margherita Hack, schietta e allegra, e Giovanni Bignami.
- **Il testo aggiunge qualcosa.** Prima di scriverlo si rilegge che cosa dice Rigel nel video: se il testo lo ripete, si cambia.
- **I titoli** sono quelli che una persona direbbe a voce o scriverebbe nella ricerca: «Come si fa a vedere un buco nero», «Perché la Terra si chiama Terra».
- **Da non scrivere**: «Non è questo: è quello»; i due punti che fanno il rullo di tamburi; tre frasi mozze di fila; la domanda finale messa per forza; «mandalo a…»; il gergo di chi monta («una sola ripresa», «senza staccare»); «il bordo di tutto»; «incredibile», le maiuscole gridate, le file di faccine. `piano.mjs` e `canale.mjs` cercano le più riconoscibili e scrivono «FRASE DA SPOT».
- **In fondo le cose pratiche**: il link, la voce fatta con l’IA, i crediti. Mai in mezzo alla storia.
- **Il viaggio, il film e il trailer** si chiamano «Fino al confine dell’infinito» (scelto da chi ha creato Kosmico).
- **Geminga**, nei post e nei video, si spiega soltanto così: *gemin* dai Gemelli, *ga* dai raggi gamma. Il gioco di parole milanese sta nella scheda dell’app e lì resta: in Sardegna quella parola si capisce in un altro modo.
- **Kósmos**, nei post e nei video, si spiega con la sua origine: «ordine», il contrario del caos. Non con la parentela con «cosmetico» (detto da chi ha creato Kosmico, 27 dicembre 2026).
- **Citazioni**: poche, corte, con il nome di chi le ha dette e una fonte sicura, tradotte in un italiano che si possa dire a voce.

Citazioni e aneddoti già controllati:

- Carl Sagan: [il puntino azzurro](https://www.planetary.org/worlds/pale-blue-dot), [la torta di mele](https://organism.earth/library/document/cosmos-9), [la riva dell’oceano cosmico](https://www.planetary.org/articles/20131014-cosmos-with-comos-the-shores-of-the-cosmic-ocean), [la spina dorsale della notte](https://organism.earth/library/document/cosmos-7). **Non è sua** «Da qualche parte, qualcosa di incredibile aspetta di essere scoperto» ([ricerca](https://quoteinvestigator.com/2013/03/18/incredible/)).
- Margherita Hack: [«siamo veramente figli delle stelle»](https://www.fisica.unimib.it/sites/st08/files/Allegati/News/hack.pdf), [gli oroscopi e «E chi lo sa?»](https://www.meer.com/it/93214-margherita-delle-stelle).
- Giovanni Bignami: [il nome di Geminga](https://www.media.inaf.it/2022/05/24/giovanni-fabrizio-bignami-cosmo/).
- [Il Capodanno festeggiato tre volte sulla Stazione](https://www.focus.it/scienza/spazio/quando-festeggiano-capodanno-gli-astronauti-della-iss), [Galileo e i tre corpi di Saturno](https://catalogue.museogalileo.it/multimedia/SaturnsSystemBis.html), [il primo buco nero fotografato](https://www.nsf.gov/news/astronomers-capture-first-image-black-hole), [l’età di Monte d’Accoddi](https://cultura.gov.it/luogo/santuario-preistorico-di-monte-daccoddi).

## Regole che non si saltano

1. **Etichetta IA accesa su ogni reel.** La voce di Rigel è sintetica e realistica: Instagram chiede l’etichetta, e dal dicembre 2026 toglie dai consigliati chi non la mette. In Buffer è l’opzione «AI-generated» del post. Se non si riesce a metterla, il reel non si pubblica: lo si scrive nel rapporto. **Non va invece accesa sul profilo**: «Profilo generato dall’IA» è per chi mostra una persona inventata dall’IA, e comparirebbe accanto a ogni post, anche a quelli disegnati da noi (era acceso, spento il 26 dicembre 2026).
2. **Crediti**: quelli scritti nel piano restano nel testo (lo chiedono le licenze).
3. **Voce**: solo registrazioni che ci sono già in `kosmico/voce/it/`. Per registrarne di nuove serve il sì di chi ha creato Kosmico, con il costo.
4. **Fatti**: ogni numero nei testi deve stare già nell’app, oppure avere una fonte sicura. Nel dubbio si toglie.
5. **Riservatezza**: mai nomi di persona, e-mail private o altri progetti nei testi. Le password e le chiavi non passano mai dalla chat.
6. **Niente commenti finti, niente seguaci comprati, niente messaggi automatici a sconosciuti.**

## I video

Li gira `tools/kosmico/reel/` direttamente dall’app: 1080×1920, 30 fotogrammi al secondo, voce, musica dell’app, sottotitoli. Servono `node`, il Chromium di Playwright e `ffmpeg` (se manca: `apt-get install -y ffmpeg`).

```
export NODE_PATH=$(npm root -g)
node tools/kosmico/reel/gira.cjs provini <reel> 8 --fuori <cartella>    # un foglio con otto fotogrammi: da guardare sempre prima
node tools/kosmico/reel/gira.cjs tutto <reel> --fuori <cartella>        # il video finito (da 10 a 40 minuti, in secondo piano)
node tools/kosmico/reel/guarda.mjs <reel> --fuori <cartella>            # misure, salti, e il foglio con otto fotogrammi: da guardare sempre dopo
node tools/kosmico/reel/piano.mjs <reel>                                # testo, crediti, etichette e descrizione pronti
node tools/kosmico/reel/voci.mjs <parole>                               # le frasi di Rigel già registrate, con chiave e durata
```

- `reel.mjs`: i copioni (scena, camera, voce, titolo); `giri.mjs` e `bianchi.mjs`: quelli dei video che ricominciano da soli, cioè tutti i nuovi (in `bianchi.mjs` i buchi neri e i buchi bianchi). `piano.mjs`: ordine di uscita e testi. `testi.mjs`: scritte e sottotitoli. `regia.mjs`: camera, tempi, suono.
- Un reel nuovo: si cerca una frase già registrata (`voci.mjs`), si scrive il copione, si guardano i provini, si gira, si passa il video finito sotto `guarda.mjs` e se ne guarda il foglio.
- `guarda.mjs` segnala i salti fra un fotogramma e l'altro. Quelli voluti (il lampo della supernova in «disastro») si dichiarano nel copione con `lampi`, in secondi. Un salto non voluto quasi sempre è un difetto dell'app: si corregge lì, poi si rigira solo quel pezzo.
- I provini vanno a scatti (tre passi al secondo): dove qualcosa si trasforma (pietre, epoche, esplosioni) si guardano con `--passi 20 --a <secondi, separati da virgole>`, che dura alcuni minuti ma mostra i tempi veri.
- Se da rifare è un pezzo solo: `gira <reel> --solo 8,3 --fuori <cartella>` e poi `monta <reel> --fuori <cartella>`.
- `--radice <cartella>` gira da un'altra copia di `kosmico/`: con una copia ferma si può continuare a lavorare sull'app mentre i video girano (se i file cambiano a metà, i pezzi non combaciano). Un lavoro in sottofondo si ferma dopo due ore: due o tre reel per volta.
- Scene pronte in `reel.mjs`: `altare` (Monte d'Accoddi), `supernova`, `cielo` (un'eclissi, un corpo sempre al centro visto da un luogo della Terra) `stazione` (alba e tramonto dalla Stazione Spaziale) e `spirale` (una galassia vicina, da come la vediamo noi fin sopra il disco); per tutto il resto c'è `K.piano` con le righe di camera.
- `velo` nel copione scurisce la fascia dietro alla riga in alto (serve dove ci sono nuvole chiare).
- `bagliore` nel copione abbassa (o alza) l’alone delle luci in quel reel soltanto. `fermo` nel piano dice che un reel non va ancora pubblicato, e perché.
- **Guardare che la storia succeda davvero.** Il primo reel dell’altare aveva volume, giunte e scritte perfetti, ma le pietre restavano quelle di oggi mentre gli anni tornavano al 2800 a.C.: lo si vede solo confrontando le parole con l’immagine.
- **Quanto sta forte la musica si misura.** Il primo film aveva il volume giusto e la musica 2 decibel sotto la voce, più forte nelle pause: Rigel si sentiva a fatica. Ora la regola sta in `missaggio.mjs`: la voce ha lo stesso volume in tutti i video, la musica le sta 18 decibel sotto, nelle pause vere risale restando sotto la voce, e fra due frasi vicine non si muove. `guarda.mjs` lo ricontrolla sul video finito.
- Per cambiare solo il suono: `gira.cjs suono <reel> --fuori <cartella>` (con `--youtube` per lo Short). Pochi secondi, le immagini restano identiche.
- Controlli prima di pubblicare: durata fra 12 e 60 secondi (il trailer del documentario ne dura 77, apposta: `guarda.mjs … --fino 90`), meno di 100 MB, titolo leggibile nel fotogramma a 0,9 secondi (è la copertina), niente scritte coperte, voce e sottotitoli insieme.
- **Una media di più istanti deve avere sempre la stessa luce.** Nelle corse veloci ogni fotogramma è la media di molte pose, sommate una sull'altra. Il browser conta la trasparenza in duecentocinquantacinquesimi: quaranta pose da un quarantesimo sommano 0,94, trentanove sommano 1,07, e quando il numero cambia l'immagine fa un gradino di luce. Il peso giusto lo dà `quota(i, n)`, in `tela.mjs`.
- **Niente parte o si ferma di scatto.** Una curva (`pista`) comincia già in corsa, se prima del primo punto non ce n'è un altro uguale, e lo stesso vale alla fine. In `dante` la Terra passava da ferma a cinquanta pixel per fotogramma: due punti uguali prima della partenza e due dopo l'arrivo, e parte piano.
- **Quello che passa davanti deve restare lo stesso da un fotogramma all'altro.** Nella galleria di `dante` si correva così forte che la roccia, a ogni fotogramma, era un'altra: la luce di tutto il quadro andava su e giù del 20 per cento, e all'occhio tremava. Una macchia che attraversa il quadro in meno di tre o quattro fotogrammi non si disegna: si rallenta, e mentre si corre restano solo strisce lunghe (`roccioso` in `dante.mjs`). Le macchie piccole tornano quando si va piano.
- **Le righe fitte vanno guardate mentre si muovono.** Se in un fotogramma fanno circa mezzo passo (la distanza da una riga all'altra), sembrano tremare o girare all'indietro, come le ruote dei carri nei vecchi film. Il rimedio è lo stesso della cinepresa: l'otturatore resta aperto più a lungo, un fotogramma e mezzo quando si va piano (`otturatore` in `dante.mjs`), e dove si corre troppo le righe si sciolgono da sole.
- **Una stella che si muove vuole una posa ogni pixel e mezzo, al massimo.** Con meno pose diventa una fila di puntini, e se le pose passano di colpo da una a due ogni stella si sdoppia. Il numero cresce da uno insieme alla velocità, e nella velocità va contato tutto: in `dante` si contava solo lo sguardo che si alza, ma all'uscita dal buco bianco il cielo si muove anche perché ci si allontana (`allarga`). Dove si corre di più la posa si accorcia, così bastano venti pose.
- **Niente compare prima che la voce lo nomini, e niente di troppo mentre ne nomina un altro.** Mentre Rigel diceva «i buchi bianchi», sullo schermo stava già crescendo il buco nero: chi guarda capisce che quello è un buco bianco. Ora il buco nero spunta quando la frase è finita.
- **Quello che sta sulla Terra si disegna con la curva della Terra.** La montagna del Purgatorio aveva la base dritta, e sul bordo tondo sembrava appoggiata in aria. Lo stesso vale per i cerchi piccoli: il numero dei punti si decide da quanto la corda si stacca dall'arco, non da quanto è lunga, se no vicino al centro si vedono i poligoni.
- **Chi si allontana non prende la scia del paesaggio.** In `dante` la camera arretra di corsa e i due di Doré avevano la stessa scia della roccia: il tratteggio si disfaceva in ondine, e in tre decimi di secondo restava un ciuffo grigio. Ma chi guarda segue loro con gli occhi, non la roccia: ora hanno una posa tutta loro, lunga due pixel al massimo, e si riconoscono finché sono piccolissimi. Una figura a tratteggio si rimpicciolisce sommando la luce vera (`copie`), non i numeri dei colori, se no diventa scura.
- **Quello che deve arrivare in un posto ci arriva piano, insieme al posto.** Le due luci aspettavano ferme in mezzo al cielo che l'uscita le raggiungesse, e poi scattavano sul bordo in sei fotogrammi, una dopo l'altra. Ora stanno sul bordo da quando il buco, allargandosi, le tocca, e si allargano con lui.
- **Il velo dietro ai sottotitoli resta acceso fra due frasi vicine** (`testi.mjs`). Si toglieva e si rimetteva a ogni pausa: su un cielo chiaro e fermo la parte bassa del quadro saliva del 60 per cento e riscendeva, in mezzo secondo. Ora si spegne solo se la pausa dura almeno due secondi.
- **Un limite è un muro: chi ci arriva di corsa si ferma in un fotogramma.** Nel secondo capitolo del documentario la nebbia correva e poi, di colpo, stava ferma. La distanza da cui comincia nello shader è `max(1.0, …)`: quando il valore tocca l'uno, il limite lo blocca lì. Un massimo arrotondato (`bordo` in `origini.mjs`, `oltre` in `dante.mjs`) fa la stessa cosa rallentando, in otto fotogrammi invece di uno. Questi punti li trova `python3 tools/kosmico/reel/tremiti.py <video>`, che cerca le partenze e gli arresti bruschi, la luce che trema e il velo dei sottotitoli che si toglie e si rimette; con `--giunte <cartella dei pezzi>` confronta i capi dei pezzi prima di montare.
- **Un anello sottile che si allarga in fretta vuole delle pose in mezzo**, fatte ingrandendo la stessa immagine: se no al posto del bordo si vede una scaletta di cerchi (`passetto` in `dante.mjs`).
- **Una nota `//` in mezzo a una riga lunga nasconde tutto quello che viene dopo**, senza nessun errore. È successo due volte: le note stanno su una riga loro, o in fondo.
- **Una tela che cambia misura può diventare nera.** Nel settimo capitolo del documentario metà delle scene usciva nera, e nei fogli di prova non si vedeva: lì la tela ha sempre la stessa misura, mentre nella ripresa vera si scalda piccola e poi diventa grande. Le copie rimpicciolite dell'immagine restavano quelle di prima, e la scheda grafica, quando le misure non tornano, disegna nero. Ora si rifanno insieme all'immagine (`cambia` in `sempre/motore.mjs`). Prima di una ripresa lunga se ne gira sempre una corta, **vera**, di ogni scena: `gira <reel> --largo --muto --da <secondo> --fino <secondo>`.
- **Una riga sottile, quando si corre, si spegne.** Mossa di venti pixel per fotogramma, una riga di due diventa una fascia grigia larga come il tragitto. Si abbassa la sua luce insieme alla velocità (`quieto` in `noi/quadri.mjs`), e torna quando ci si ferma.
- I video non vanno nel repository: pesano.

### I video che ricominciano da soli

Chiesto il 28 dicembre 2026, dopo aver visto [«Chi ha piegato la Via Lattea?»](https://www.youtube.com/shorts/2c0mr1aVmJI) del canale Principium: finisce dove comincia, e sembra un video solo che continua. In più si vuole che anche la voce riporti all'inizio. **Vale per ogni video breve nuovo, dal 12 gennaio 2027, sui tre canali. Non vale per i film.** Quelli già usciti o in coda fino al 10 gennaio restano come sono.

I copioni stanno in `giri.mjs` e in `bianchi.mjs`, con `giro: true`. Non c'è la scheda finale con il marchio.

- **La voce** comincia a metà di una frase e finisce con le prime parole della stessa frase. In `piega` si parte da «il disco non è più piatto: da un lato si alza…» e si arriva a «Ai confini della galassia». Si taglia dentro una pausa della registrazione: `taglia: [da, a]`, in secondi. La frase con cui si parte deve reggersi da sola per chi il video lo vede una volta: il titolo dice di che cosa si parla.
- **Le immagini**: la camera di `K.piano` si chiude da sola. Ciò che gira fa giri interi: nella Galassia di `piega` i bracci ne fanno uno, le stelle più interne due, tre o quattro. Dalla versione 39 la piega la fa l'app stessa (`kosmico/js/piega.js`): `pieghevole` in `giri.mjs` le dice solo quanto ingrandirla e di quanto girarla, e non riscrive più gli shader.
- **La musica** è la colonna `giro`: quattro accordi, e l'ultimo resta in sospeso finché il video non riparte.
- **Il titolo** c'è dal primo fotogramma, se ne va, e torna un secondo e mezzo prima della fine. **L'invito** (`invito`, `invitoDa`) sono tre righe sull'immagine verso la fine, uguali per tutti i canali: «il link è nel profilo». Così il video è uno solo.
- **Per controllare**: `guarda.mjs` misura la giunta, immagini e suono. `gira.cjs giri <reel> --fuori <cartella>` mette due giri di fila in un file solo: è quello da vedere e ascoltare. Dove il video riparte, l'app che lo mostra può aggiungere un attimo di silenzio che non dipende da noi: per questo il taglio sta in una pausa.
- Su YouTube ogni ripartenza di uno Short conta come una visualizzazione ([regola](https://support.google.com/youtube/answer/10059070?hl=it)).

Le frasi da richiudere si cercano fra quelle già registrate, e non costa niente: `node tools/kosmico/reel/voci.mjs <parole> --giro` mostra solo quelle che si possono tagliare, con il secondo in cui farlo e quanto è lunga la pausa.

Quelle già trovate, con la pausa misurata (prima del taglio, dopo il taglio):

- **Il film che finisce dove comincia** (l'universo stazionario): «Tre amici vanno al cinema: / il film finisce dove era cominciato. E se l'universo fosse così, senza un inizio?» (`2dxxkg2cuzr`, a 1,53 s). In mezzo `12yfj28qwfl`, `53yu9b921o`, `rdqcnjlox6`. È la più adatta di tutte: il video fa quello che racconta. È l'aneddoto che si racconta di Hoyle, Bondi e Gold dopo aver visto *Dead of Night*, un film del 1945 ([fonte](https://telescoper.blog/tag/dead-of-night/)): nel testo va detto così, come un aneddoto.
- **La fine è l'inizio** (gli eoni di Penrose): «E la storia riparte: / prima luce, stelle, galassie…» (`nsqa5wg21q`, a 1,50 s). In mezzo `z8605bddpd`, `7njz5ipkzv`, `1f4xszwgd0z`.
- **Il Sole è bianco**: «Visto dallo spazio, il Sole è bianco: / il giallo è un effetto dell'atmosfera…» (`596tvo7n8b`, a 3,40 s).
- **Il Sole su una giostra**: «Oltre a girare attorno al centro, / il Sole oscilla su e giù…» (`1mr5clwqfcd`, a 2,26 s).
- **Due ballerini** (Sirio e la sua compagna): «Quando due ballerini girano tenendosi per mano, / anche il più pesante si muove…» (`i1i3dj0tta`, a 3,33 s).
- **Capovolti** (l'universo specchio): «Per chi vivesse laggiù, / saremmo noi quelli capovolti» (`2en5uom68f1`, a 1,41 s).

La nota di Betelgeuse (`vdzpidlnb3`) e l'accordo di TRAPPIST-1 (`9dbkqcu8ft`) sarebbero belle, ma lì Rigel non prende fiato: per tagliarle andrebbero registrate di nuovo.

### Il video breve della sera del documentario

`atomi` (in `atomi.mjs`), «Una parte di te è più vecchia delle stelle»: 32,6 secondi, in giro. Esce domenica 24 gennaio 2027 alle 19:30 su Instagram, Facebook e come Short, mentre su YouTube esce il documentario. È fatto con quattro frasi dell'ultimo capitolo, già registrate.

- Si va sempre avanti verso un punto solo. Dentro una persona di profilo, controluce sulla Via Lattea, si accendono i suoi atomi. Poi il buio di dentro diventa un vetro, e dietro c'è la sera di quel giorno sopra Monte d'Accoddi. In cima all'altare c'è una persona piccola che guarda la Luna: ci si avvicina, e dentro il suo mantello c'è di nuovo il primo cielo.
- **Il cielo della seconda metà è quello vero delle nove di sera del 24 gennaio**, calcolato con le stesse formule dell'app: la Luna quasi piena, Marte alla sua sinistra, Giove più in alto. In tutta Italia è così, con pochi gradi di differenza: «a est, dopo le nove» si può dire a chiunque.
- I nomi sulle stelle (idrogeno, ossigeno, carbonio, ferro) dicono di che atomo è ogni colore. L'idrogeno è circa sei atomi su dieci del corpo, e i suoi nuclei sono dei primi istanti; quasi tutti gli altri li hanno fatti le stelle.
- **La stellina rossa è il ferro, e diventa Marte**: si spegne nel punto esatto dove, dietro il vetro, c'è il pianeta. Marte è rosso per la polvere di ossidi di ferro: è lo stesso elemento. Il testo lo dice, così chi legge ha un motivo per riguardare il video.
- Per questo video `regia.mjs` e `testi.mjs` hanno qualche possibilità in più, che serve a tutti i video in giro: `rubricaTra` (fra quali secondi si leggono le parole accanto al marchio), `invitoCome` (quanto è grande e di che colore è ogni riga dell'invito finale), `invitoVelo` e `velo` dentro una scritta grande (quanto si scurisce il cielo dietro: su una notte già scura ne basta un terzo), `giu` (di quanto si abbassano i sottotitoli di una frase, se coprono qualcosa che si deve vedere).
- Il video è stato riguardato due volte da altre istanze di Claude, a occhi freschi, con un verificatore che tornava sui fotogrammi. Dalla seconda volta vengono queste correzioni, che valgono per tutti i video in giro:
  - **La riga «Il documentario» attaccata sopra il titolo sembrava la sua prima riga**, e il titolo del video breve quello del documentario. Nei primi secondi adesso c'è solo il marchio; le parole entrano quando il titolo se n'è andato, e alla fine lasciano il posto all'invito, che dice dove: «su YouTube, sul canale Kosmico».
  - **Un velo scuro non deve accendersi e spegnersi da solo.** In basso resta anche nelle pause di due secondi e mezzo; in alto comincia ad andarsene mentre la scritta è ancora lì, e ci mette quasi due secondi.
  - **Una striscia scura dietro una riga, su un cielo chiaro, si vede.** Al suo posto c'è un'ombra che segue le lettere.
  - **Una stella ferma vicino al viso diventa un'altra cosa**: sotto il naso sembrava una goccia. Lì il cielo è senza stelle (`zitto` in `altare.mjs`), e segue il profilo mentre si ingrandisce.
  - **La persona piccola è la stessa del profilo grande**, con lo stesso contorno (`contorno` in `noi/persona.mjs`). Prima era una sagoma di spalle con la crocchia di lato, e da vicino la crocchia sembrava un muso.

### I video sui buchi bianchi

Dal tema «Buchi bianchi» di Kosmico 43. Stanno in `bianchi.mjs`; la voce è registrata apposta, e i testi sono in `voce/testi.json`.

| Video | Titolo | Quando | A che punto è |
|---|---|---|---|
| `madre` | E se fossimo nati dentro un buco nero? | giovedì 14 gennaio 2027 | girato, in bozza su Buffer |
| `ventotto` | Che cosa vedresti cadendo in un buco nero | martedì 19 gennaio | girato, in bozza su Buffer |
| `contrario` | Che cos'è un buco bianco | giovedì 28 gennaio | girato, in bozza su Buffer |
| `dante` | Come si esce dall'Inferno (e da un buco nero) | proposto giovedì 25 marzo, il Dantedì: lo decide chi ha creato Kosmico | girato, montato e consegnato il 1° gennaio, 42 secondi; dice che il film è nell'app, perciò esce solo dopo Kosmico 43 |
| `lavandino` | Il buco bianco che hai nel lavandino | da decidere | voce pronta, manca la ripresa dell'acqua |

- **`ventotto` e `contrario` escono solo quando Kosmico 43 è pubblicato**: dicono che il film è nell'app, e su Facebook il link lo apre (`#nascita=bianco`).
- Ogni teoria che ha un film nell'app si dichiara in `piano.mjs` con `teoria`: il piede del testo porta lì e al documentario. Dopo il 24 gennaio 2027 non dice più «dal 24 gennaio» ma «è su YouTube» (`DOVE.uscito`).
- Mai due di seguito sullo stesso tema.
- Due cose da non dire: che l'universo nuovo è un'idea di Rovelli (la sua è un'altra: uscire nel nostro stesso universo, molto più tardi), e che un buco bianco respinge. Attira come un buco nero, ma dentro non si può entrare.
- **`dante`** (in `dante.mjs`) tiene separate due cose: quello che è di Dante è inciso, a righe color avorio sul nero, e quello che è cielo è vero. Le stelle sono quelle del catalogo HYG riportate alla primavera del 1300 e viste dagli antipodi di Gerusalemme, prima dell'alba. Il buco rotondo da cui esce Dante e il cerchio di stelle del buco bianco si aprono con la stessa curva. Virgilio è la luce d'argento, davanti; Dante quella d'oro, dietro. Il cielo che si vede uscendo dal buco bianco è ancora il nostro, perché l'idea di Rovelli è questa. Da non dire: che Rovelli abbia paragonato il buco bianco al «pertugio tondo» (non c'è una fonte), e che le «quattro stelle» del Purgatorio siano la Croce del Sud (è un'ipotesi discussa).
- In `ventotto` il conto alla rovescia cambia cifra a ogni secondo, e `guarda.mjs` lo segnala come un salto: non lo è.

## Una strada sola

Deciso il 27 dicembre 2026. I video uscivano un po' da Buffer e un po' a mano, in giorni diversi sui tre canali: chi ha creato Kosmico l'ha chiamata confusione, e non deve più succedere.

- **Il film è la strada intera, ogni video breve è una tappa.** Le tappe escono nell'ordine del viaggio, dalla più vicina a casa alla più lontana. Ogni testo finisce dicendo dov'è il viaggio intero (`TAPPA` in `piano.mjs`): dal video breve si passa al film su YouTube, dal film a Kosmico.
- **Lo stesso video, la stessa sera, sui tre canali**, alle 19:30. Giorni e ore stanno in un posto solo: `node tools/kosmico/reel/piano.mjs calendario`.
- **Pubblica una mano sola.** Instagram e Facebook: Buffer, da questa chat. YouTube: dal 29 dicembre 2026 Buffer gratuito non ci pubblica più, quindi gli Short si caricano a mano in una seduta sola e si programmano da YouTube Studio, che li fa uscire da sé alla stessa ora degli altri due (il perché è in `docs/kosmico-youtube.md`). A mano resta anche ciò che Buffer non sa fare: i film, le copertine, il «Video correlato» degli Short, il link in bio, la storia con l'adesivo del link. Attenzione ai doppioni: un reel caricato a mano dall'app di Instagram, con la condivisione automatica accesa, finisce anche su Facebook.
- **Uno alla volta.** I sei Short caricati a mano tutti insieme il 26 dicembre dopo un giorno stavano così: betelgeuse 1.072 visualizzazioni, gli altri cinque 25 in tutto. Non è una prova, ma il trailer, uscito da solo su Instagram, ne aveva fatte 1.258.
- **Quando esce un film nuovo**: il trailer e una storia lo annunciano, il film esce all'ora detta, il trailer va sugli altri canali appena il film si può vedere, poi il link in bio, nella storia e nel «Video correlato».

## La pubblicazione

Buffer, collegato a claude.ai come connettore. Canale: solo `kosmico.app` su Instagram. Il calendario vero è quello di Buffer; in `piano.mjs` ci sono le date che gli sono state date (`esce` per Instagram e Facebook, `youtube` quando lì l'ora è diversa, `online` se su YouTube c'è già).

- **Dieci in coda, il resto in bozza.** Il piano gratuito tiene dieci reel programmati per canale. Gli altri si salvano come bozze, già complete (testo, video, copertina, etichetta, data): appena si libera un posto si programmano. Provato: `edit_post` con `saveToDraft: false`, `mode: customScheduled` e `dueAt` porta una bozza in coda senza perdere niente.
- **Mandare un video**: `upload_asset` con nome e byte esatti, poi un solo `curl -X PUT --data-binary @file` all’indirizzo ricevuto (`uploads.buffer.com`, vale 30 minuti). Il video resta in Buffer: è anche la copia di riserva, perché il computer di Claude si svuota.
- **Creare il post**: `create_post` con `schedulingType: automatic`, `mode: customScheduled`, `dueAt` con il fuso (+01:00 d’inverno, +02:00 d’estate), `thumbnailOffset: 900`, e in `metadata.instagram`: `type: reel`, `shouldShareToFeed: true`, `isAiGenerated: true`.
- **Il peso al secondo.** Instagram rifiuta oltre 25 megabit al secondo, e conta il secondo più pieno: il primo video dell’altare arrivava a 29. Ora `gira.cjs` si tiene sotto e `guarda.mjs` lo controlla.
- **Pubblicare subito**: `edit_post` con `saveToDraft: false` e `mode: shareNow` su una bozza già pronta. Provato il 26 dicembre 2026 con tre immagini: funziona anche con la coda piena, esce in una decina di secondi, ma `sent` e il link si leggono dopo circa 45. Se l’ordine conta, si aspetta `sent` prima di mandare il successivo.
- Un post uscito non si ritira da Buffer: si può solo cancellare a mano su Instagram.

## La pagina Facebook

Aperta il 26 dicembre 2026 e collegata a Buffer la sera stessa. Riceve gli stessi video, negli stessi giorni e alle stesse ore di Instagram, come canale a sé (il terzo dei tre gratuiti): si collega la Pagina, non il profilo personale. Il primo trailer è uscito il 26 dicembre; gli altri video seguono il calendario unico («Una strada sola»).

- **L'automatismo di Instagram non porta i video di Buffer.** Provato il 26 dicembre: con «Condividi automaticamente su Facebook» acceso, il trailer uscito da Buffer su Instagram alle 20:30 alle 21:07 sulla Pagina non c'era. Vale solo per ciò che si pubblica a mano dall'app.
- **Video**: quelli degli Shorts, che finiscono con «su kosmico.app» (il trailer invece è quello di Instagram). In `create_post`: `metadata.facebook.type: reel`.
- **Testi**: `node tools/kosmico/reel/canale.mjs facebook <reel>`. Nessun indirizzo, solo «il link è in cima alla pagina»: chi non paga Meta One ha pochi link al mese (otto, secondo Meta) e Meta consiglia comunque di tenerli fuori dalla didascalia. Solo il trailer porta i link, al film e all'app: per questo su Facebook esce dopo che il film si può vedere (un post uscito non si corregge da Buffer).
- **Etichetta «IA»**: Meta la chiede anche per le voci realistiche create con l'IA. Buffer la mette su Instagram ma non ha ancora il comando per Facebook (Meta l'ha aperto alle app il 4 novembre 2026), e nemmeno Metricool: la voce sintetica è dichiarata nel testo, l'etichetta si aggiunge a mano dall'app. Senza, Meta può smettere di consigliare il video: appena Buffer ha il comando, va messo a tutti.
- **Copertina** (1702×630; le scritte restano intere anche nei tagli del telefono). Da una cartella con `scaricati/via8k.jpg`: `node scritte.cjs '{"W":1702,"H":630,"B1":697,"B2":1002.8,"base":296.6,"riga":335,"claimY":413.3,"claimLargo":0.75}'` e poi `python3 -I componi.py '{"u":0.302,"b0":-0.03,"terra":0.86,"buio":1.75,"quiete":1,"anteprima":"copertina-facebook.png","misura":[1702,630]}'`.

Fonti (26 dicembre 2026): [Buffer e l'automatismo](https://support.buffer.com/articles/scheduling-instagram-posts-reels-stories-and-notifications-3XA98S9Q5p), [collegare una Pagina](https://support.buffer.com/article/569-connecting-your-facebook-page-to-buffer), [link al mese](https://www.meta.com/en-gb/meta-one-plans/), [link nelle didascalie](https://www.jckonline.com/editorial-article/the-latest-news-meta-june-25/), [etichetta IA](https://transparency.meta.com/enforcement/taking-action/transparency-for-ai-generated-media/), [misure della copertina](https://www.facebook.com/help/125379114252045).

## I tre post fissati

In cima al profilo la parola «Kosmico» si compone in tre post, **Ko · smi · co**, su un cielo stellato, con una linea d’oro lunga quanto la parola e il claim «Illùminati d’immenso» **tutto intero nel post di mezzo**: chi ha creato Kosmico non lo vuole spezzato ai due lati.

- **Come si rifanno**: `tools/kosmico/fissati/scritte.cjs` (lettere) e poi `tools/kosmico/fissati/componi.py` (cielo, luce, linea). Escono tre JPEG da 1080×1350: l’API di Instagram arriva a 4:5, non a 3:4.
- **La stessa scena per l’anteprima del link** (`kosmico/assets/og-orizzonte.jpg`, 1200×630, claim largo tre quarti della parola): `node scritte.cjs '{"H":1630,"base":832,"riga":959,"claimY":1218,"claimLargo":0.75}'` e poi `python3 -I componi.py '{"b0":-0.16,"anteprima":"og-orizzonte.jpg"}'`.
- **Perché combaciano**: la griglia del profilo mostra il centro 3:4 di ogni post, cioè toglie circa 34 pixel per lato. I tre riquadri si sovrappongono di quella misura e i bordi cadono fra «o» e «s» e fra «i» e «c»: nessuna lettera è tagliata.
- **Che cosa è vero**: le stelle del catalogo HYG sono al loro posto guardando verso il centro della Via Lattea (che cade dentro la «m»). Colori, polvere di stelle fine e alba sulla linea sono disegnati: la didascalia lo dice.
- **Ordine**: si pubblicano **da destra a sinistra** (co, smi, Ko) e si fissano nello stesso ordine. Fissare si può solo dal telefono: post aperto, tre puntini, «Fissa». Al massimo tre.
- **Visto sul telefono vero** (26 dicembre 2026): griglia 3:4 centrata, linea alla stessa altezza nei tre riquadri, ordine giusto fissando co, smi, Ko.
- **Usciti il 26 dicembre 2026**: [Ko](https://www.instagram.com/p/DhZ5BPSFl0Z/), [smi](https://www.instagram.com/p/DhZ4564HHuI/), [co](https://www.instagram.com/p/DhZ4zQpG1ot/). Sono i primi post della pagina.
- **Crediti nel testo**: Via Lattea di Solar System Scope (CC BY 4.0), stelle del catalogo HYG (CC BY-SA 4.0). Etichetta IA non serve: sono immagini disegnate, senza voce.

## I giri automatici

Un’attività programmata di claude.ai sveglia la chat di Kosmico **il 4 e il 18 di ogni mese**, alle 9:54. Con tre video a settimana due volte bastano: i dieci posti in coda coprono più di tre settimane. Dal 28 dicembre 2026 al 10 gennaio 2027 però ne esce uno al giorno, e le scorte finiscono lì: il 4 gennaio si mettono in coda le sei bozze che restano (polvere, galassia, disastro, andromeda, piega, madre). `ventotto` e `contrario` si mettono in coda il 18, se Kosmico 43 è pubblicato.

- **Il 4**: che cosa è uscito e com’è andato, errori da rimediare, bozze in coda.
- **Il 18**: le stesse cose, poi i video del mese dopo, tutti insieme: costa meno che farne pochi alla volta, e si decide con i numeri in mano. Il primo giro di video si è anticipato al 31 dicembre 2026, con i tre sui buchi neri e i buchi bianchi.

Nel giro dei video: leggere le statistiche (visualizzazioni, secondi guardati in media, salvataggi, condivisioni, seguaci nuovi), capire che cosa ha funzionato (rubrica, prima frase, durata), cambiare **una cosa alla volta**, girare, guardare i fogli, caricare in coda o come bozze con la data.

Il giro sta nella chat e non in una sessione nuova per un motivo pratico: a una sessione nuova, da qui, il connettore Buffer non si riesce ad agganciare (provato il 26 dicembre 2026). Se la chat viene archiviata, i giri si fermano: ciò che è in coda esce lo stesso, le bozze no.

## Idee pronte (le frasi sono già registrate)

Le chiavi sono quelle di `kosmico/voce/it/`; fra parentesi i secondi. Per leggerne il testo: `voci.mjs`.

- **Dalla pietra alla galassia**, da fissare in cima al profilo: l’apertura dell’app. `26sxet1hf4i` (3,8), `15bf0w6v8rb` (4,6), `1o380ee07e` (5,2), `15y8md0es8d` (4,5), `2b7tgfttm3e` (8,2), `1jmjct7hvmc` (7,7), `25x9ii6980b` (5,3), `14dl3aiqtmh` (6,7), `1h8mouwohvn` (2), `1sdid3q2z0y` (5,1). La scena si comanda con `__k.intro.set(e)`.
- **Il ferro del tuo sangue** (supernova): `1nb9al1awt0` (15,5) e `282ijjyr332` (6,2).
- **Tre note** (le lune di Giove): `1q0qyvsv2i9` (11,1).
- **Il bordo dell’universo**: `1gs3d87q9u5`, `wjj385ne28`, `20kmyx76rkf`, `29v0tvicslf`, `1x7ywiv1n8p`, `u8cnd0nov8`, `1dhrxjqzqs3`, `3l3xh8cfgc`, `v2x8tcjx6f`, `8h794d1f07`.
- **La nota più grave del pianoforte** (pulsar del Granchio): `1z3l3pxow19` (31,8).
- **Gli anelli che spariranno** (Saturno): `14kx4rqyfhq` (32). **Crono**: `17996bsksiy` (23,2).
- **Il Big Bang a capitoli**: le tredici frasi `bigbang#1`–`bigbang#13`.
- **Lucifero vuol dire «porta la luce»** (Venere): `ydws5ogqlb` (25,9).
- **Luna vuol dire «la luminosa»**: `1vdcv1yv9ml` (18,5). **Il calendario nasce dalla Luna**: `1znvk5stduq` (18,5). **Stazione viene da «stare fermi»**, e la ISS corre a 28.000 all’ora: `hhnzug4yfr` (24,3).
- **Eclissi e relatività**: `26z7wkj5rrm` (29,7); **perché le eclissi totali finiranno**: `n0demzm9gw` (33,4).
- **L’altare, altre frasi**: `esn0jlzf2s` (9,3), `k2v6vrz7y8` (12,8), `9lcapga2bv` (13,4).
- **`luna`** è già girato ma fermo: prima va rifatta la scena dello scontro.

## Diario

| Data | Reel | Visualizzazioni | Salvataggi | Condivisioni | Nota |
|---|---|---|---|---|---|
| 26 dicembre 2026 | trailer (titolo vecchio) | 1.258 | 5 | 0 | Dopo 12 ore: 19 mi piace, 1.054 persone, 12,45 secondi guardati in media su 27,7. Resta dov'è |
| 27 dicembre 2026 | ombra | 1.290 | 3 | 0 | Dopo 14 ore: 26 mi piace, 1.129 persone, 15,58 secondi guardati in media. Su YouTube esce il 10 gennaio |
| 27 dicembre 2026 | storia «Stasera alle 21 si parte» | | | | Immagine ferma, senza adesivo: su Facebook in pochi secondi, su Instagram dopo sei minuti e mezzo di `sending` |
| 27 dicembre 2026 | trailer nuovo | 1.267 | 6 | 0 | Dopo 11 ore: 14 mi piace, 1.021 persone, 12,29 secondi in media. Alle 21:09, otto minuti dopo il film; YouTube Shorts alle 18:03 |
| 27 dicembre 2026 | storia con il reel del trailer | | | | Fatta a mano, con il link che porta al film su YouTube: Buffer pubblica le storie, ma senza reel condivisi e senza link |
| 28 dicembre 2026 | il conto dei primi due giorni | 3.877 | 14 | 0 | Instagram, nove post: 59 mi piace, 3.246 persone, 12 ore guardate in tutto, nessun commento. Facebook (dati della sera del 27): 702 volte sullo schermo, 555 persone, 5 reazioni, un clic. YouTube alle 11:30: 10 iscritti, circa 3.280 visualizzazioni (trailer e Betelgeuse 1.100 l'uno, Andromeda 607, Nurra 147, pianeti 144, galassia 91, Polare 88; il film 6). Gli iscritti a Instagram e a Facebook da qui non si vedono |
| 28 dicembre 2026 | altare | | | | Prima tappa della strada sola, uscita sui tre canali: YouTube Shorts alle 19:12 (`7m_BNG0VzRE`), Facebook alle 19:32, Instagram alle 19:36. YouTube alle 20:00: 11 iscritti; i video sommati fanno 4.033 visualizzazioni (Betelgeuse 1.176, trailer 1.137, Andromeda 653, Nurra 354, pianeti 329, galassia 217, Polare 160; il film 7), il contatore del canale, più lento, ne dice 3.456. Dalle 11:30 gli Short hanno preso circa 750 visualizzazioni, il film una: gli Short girano, ma quasi nessuno passa al film. Su Instagram i numeri del trailer nuovo sono ancora quelli del mattino (1.267): Buffer li rinfresca una volta al giorno |
| 29 dicembre 2026 | croce | | | | Uscito su Facebook alle 19:32 e su Instagram alle 19:36. Su YouTube no: Buffer l'ha rifiutato, perché da quella sera il piano gratuito non pubblica più da solo su YouTube (il limite al giorno è sceso a zero). Video, copertina e testi consegnati la sera stessa per caricarlo a mano. Gli otto Short ancora in programma su YouTube sono passati in bozza su Buffer: si programmano da YouTube Studio, con la pagina «Da caricare su YouTube» |
| 30 dicembre 2026 | polare | 115 | 1 | 0 | Facebook alle 19:32, Instagram alle 19:35; su YouTube c'era già. Instagram la mattina dopo: 105 persone, 4,38 secondi guardati in media su 18, un mi piace. Facebook il pomeriggio dopo: 268 volte sullo schermo, 238 persone, una condivisione |
| 31 dicembre 2026 | albe | | | | Facebook alle 17:08, Instagram alle 17:17, YouTube alle 18:09, caricato a mano (`WZXZXwzRfDc`): titolo e testo sono quelli del piano. Quella sera su YouTube: Monte d'Accoddi 1.224 visualizzazioni in tre giorni, Croce del Sud 615 in due |
| 31 dicembre 2026 | i primi cinque giorni, con le durate | | | | Instagram (mattina del 31), visualizzazioni e secondi guardati in media: trailer vecchio, 27,7 s: 1.258 e 12,5; ombra, 42,5 s: 1.341 e 15,6; trailer nuovo, 27,7 s: 1.449 e 13,7; altare, 35 s: 352 e 12,9, con 6 condivisioni, le prime; croce, 19,1 s: 155 e 6,2; polare, 18,3 s: 115 e 4,4. Facebook (pomeriggio del 31), volte sullo schermo: ombra 2.685 (35 reazioni, 3 commenti, 2 condivisioni, 18 clic), trailer nuovo 452, trailer vecchio 429, altare 282, polare 268, croce 228. La sera la «Dashboard per creator» di Facebook diceva: «i reel da 30 a 45 secondi ottengono in media 2.686 visualizzazioni», contro le 452 di quelli da 15 a 30. Non sono medie: sono il video migliore di ogni fascia, ombra e trailer. Monte d'Accoddi sta nella stessa fascia di ombra e ne ha fatte 282, quindi a tirare è stato il buco nero, non la durata. È vero però che i più corti, 18 e 19 secondi, sono anche quelli lasciati prima. Fra il 1° e il 14 gennaio escono quattro reel fra 30 e 45 secondi (corona, galassia, disastro, piega) e otto più corti: il confronto si fa nel giro del 18 |
