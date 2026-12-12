# Kosmico · stato a fine lavoro (12 dicembre 2026)

## Cosa c'è
- **Motore multi-scala** (Three.js r187, WebGL2): zoom continuo da pochi chilometri a oltre il Gruppo Locale, tempo reale con effemeridi, quattro livelli di qualità.
- **Apertura da Monte d'Accoddi**, con scheda del luogo (solo ciò che è documentato; fonti da riverificare).
- **Sistema Solare completo**, stelle vicine, circa 120.000 stelle, oltre 6.000 esopianeti, galassia, nebulose, ammassi, oggetti estremi, galassie vicine.
- **275 schede scritte a mano**, in italiano e inglese (analogie, etimologie con grado di certezza, pensiero, fonti); tutto il resto ha una scheda automatica costruita dai dati e dichiarata come tale.
- **12 viaggi guidati** con testo bilingue, pausa, avanti e indietro (il primo è l'apertura), e un **editor**: aggiungi tappe dalla vista corrente, scrivi le didascalie, salva e manda il viaggio a un amico con un link.
- **Musica delle sfere**, ora armonica: una nota per ogni orbita su una pentatonica di Re (maggiore o minore), atmosfera a strati, scintillii, battito morbido per le pulsar; «fedele» conserva i rapporti esatti. Spenta all'apertura.
- **Voce** (sintesi vocale del telefono, nessun file audio): legge i viaggi, le schede e «dove siamo». È solo una voce: non si presenta e non parla di sé. Sceglie da sola una voce **maschile** e naturale se il telefono ne ha una, ed è calda e pacata (un filo più lenta del normale, tono quasi naturale, pausa più lunga tra le frasi). In Impostazioni → Voce si sceglie un'altra voce dall'elenco (con genere e «sul telefono / in rete») e la si ascolta subito. Le voci però sono quelle installate sul telefono: l'app non può crearne di nuove.
- **Interfaccia più chiara**: hub «Scopri» con le schede delle funzioni, pulsanti con etichetta, tasto Indietro che chiude i pannelli, primo avvio guidato, tre identità grafiche, italiano e inglese. Il trascinamento orizzontale col dito è invertito (interruttore in Impostazioni → Vista).
- **Link condivisibili**: la vista (corpo, distanza, data, livelli) sta nell'indirizzo; pulsante Condividi.
- **Calendario del cielo**: fasi lunari, eclissi, stagioni, opposizioni ed elongazioni, sciami meteorici; calcolato sul dispositivo per qualsiasi anno.
- **Atlante dei nomi**: da quale lingua viene il nome di ogni stella, con etimologie e filtri; le stelle si colorano per lingua d'origine.
- **Cielo da qui**: luogo scelto o preso dal telefono, giroscopio e bussola, «Trova», cielo di una data, costellazioni evidenziate.
- **Laboratorio delle orbite**: trascini un pianeta e senti cambiare la nota; comete, risonanze, sistemi veri (Kepler-16, TRAPPIST-1) e la figura a otto.
- **Il Sole nel tempo** e **Origine**: due viaggi da scorrere con il dito, dal collasso della nube e dall'urto che fece la Luna fino alla nana bianca, con la sorte dei pianeti e una riga su «cosa succede sulla Terra».
- **Contemplazione**: Kosmico vola da solo con musica armonica e una voce calma, tenendo lo schermo acceso.
- **Tempo profondo**: salti nel tempo (da 2700 a.C. a un miliardo di anni dopo) e velocità fino a 10 milioni di anni al secondo.
- **Cielo da un altro mondo**: la camera si posa sulla superficie di Terra, Luna, Marte, Titano, Europa e altri corpi solidi.
- **Confronti in scala** con cerchi concentrici e il peso che avresti.
- **Studio per i social**: cornici 9:16, 4:5, 1:1, 16:9 con margini sicuri, foto HD e 4K, video in tempo reale (720 px) o render perfetto fotogramma per fotogramma (MP4, 1080 o 4K, 30 o 60 fps), movimenti di camera, registrazione dei viaggi con il testo stampato nel video. **La musica delle sfere finisce nel file** (AAC se il telefono sa codificarlo, altrimenti Opus); la voce no.
- **Diagnostica** (Scopri → Diagnostica, o `?diag`): fps, qualità, errori e che cosa offre davvero il browser (inclusi i codificatori audio), con un rapporto da copiare.
- **Installabile come app** (Android: menu di Chrome › Installa app) e utilizzabile senza rete già dopo la prima visita (service worker, versione `kosmico-4`).

## Cosa non c'è, detto chiaramente
- **Non provato su un Galaxy S24 FE** né su un iPhone: le prove sono state fatte con un Chromium senza scheda grafica (software). Non sono stati provati con hardware vero: giroscopio e bussola (taratura compresa), il GPS, le **voci** di sintesi (nelle prove c'era un motore finto), l'uscita audio vera (note del laboratorio, contemplazione, Sole nel tempo; nelle prove c'erano note finte o un Chromium senza altoparlanti), il volume sul telefono, il blocco dello schermo acceso, la luminosità a luce del giorno, Safari su iOS (`webkitCompassHeading`). I 60 fotogrammi al secondo sono un obiettivo, non una misura; il render perfetto è lento in quell'ambiente e dovrebbe essere molto più veloce su un telefono.
- **La voce maschile, calda e «realistica» non è garantita**: il browser usa le voci del telefono e non può crearne. Chrome per Android di solito offre soltanto le voci del motore di sintesi vocale scelto nelle impostazioni di sistema (sui Samsung spesso è quello di Samsung, non verificato); le voci di «Servizi vocali di Google» in genere sono più naturali e ce ne sono di maschili. Il genere di una voce lo si riconosce dal nome (per esempio `#male_1`, `SMTf00`, «Luca»); se il telefono non lo dice, l'app non può saperlo: Scopri → Diagnostica elenca le voci che il telefono offre (con il rapporto da copiare). Mai ascoltate qui: le prove hanno usato un motore finto.
- **Audio nei video**: provato con file veri (ffprobe/ffmpeg: video + audio, durate allineate, livello) ma con il Chromium di prova, che non sa codificare AAC: il percorso AAC (quello che userà il telefono) è scritto e provato con un codificatore finto, non con uno vero. La voce **non** si può registrare: il browser non lascia catturare la sintesi vocale.
- **Il Sole nel tempo** e l'**Origine** sono modelli semplici per far vedere la forma della storia: i numeri (raggio, luce, temperatura, tempi) sono arrotondati da modelli classici, l'Origine è un disegno didattico e non una simulazione fisica. Il tempo in alto mostra l'ora UTC, la barra del cielo da qui l'ora locale.
- Schede a mano mancanti, con scheda automatica: Nebulosa Nord America, Westerlund 1, Archi, Rosetta, SS 433, Geminga (non erano nel piano); Tarantola e R136a1 sono trattate dentro la scheda della Grande Nube di Magellano.
- Il **cielo da un altro mondo** è semplificato: niente atmosfera, orizzonte ricostruito da una texture a bassa risoluzione.
- Dati approssimati: distanze e masse di molte stelle e di quasi tutti gli esopianeti sono stime; le posizioni dei pianeti sono buone per qualche secolo, poi sono un modello.
- Le **fonti** (rivista, volume, pagina) sono scritte a memoria e non sono state riverificate online: i siti science.nasa.gov, solarsystem.nasa.gov, Wikipedia/Wikimedia, montedaccoddi.cultura.gov.it e sardegnaversounesco.org non erano raggiungibili dall'ambiente di lavoro.
- Fatti successivi a metà 2026 sono formulati con cautela.
- Texture di solarsystemscope: approvate ma non usate.

## Come provarlo
- **Anteprima**: https://claude.ai/artifact/5vQsC4dcLmjSKiLrfUX9eZ. È una pagina privata; l'Artifact non può scaricare file, quindi foto e video dello Studio vanno provati dalla versione pubblicata.
- **In locale**: servire la cartella `kosmico/` con un server statico qualsiasi (`python3 -m http.server`) e aprire `index.html`. Parametri utili: `?intro` (rivede l'apertura), `?nointro` (salta tutto), `?nocoach` (niente primo avvio guidato), `?diag` (contatore di fps), `?sw` (attiva il service worker anche in locale), `?nosw`.
- **Prove senza browser** (Node): `node tools/kosmico/prova-armonia.mjs` (suono consonante), `prova-orbite.mjs` (integratore e risonanze), `prova-sole.mjs` (modello del Sole), `prova-audiovideo.mjs` (taglio, dissolvenze e codifica dell'audio dei video), `prova-voce.mjs` (pulizia e taglio del testo, quale voce del telefono è maschile e quale si sceglie da sola, pause, scelte salvate). Ognuna scrive `ok`/`FAIL` e termina con un riepilogo.
- **Schede**: `node` con il validatore delle schede controlla struttura e lunghezza; non è nel repository.

## Pubblicazione
Il repository ha GitHub Pages attivo sul ramo principale e la radice con `index.html`. Dopo la fusione della richiesta #24 il flusso «pages build and deployment» è andato a buon fine e GitHub indica come indirizzo del sito `https://claudiosanna.github.io/Nebula/`: Kosmico sta nella sottocartella `/kosmico/`, quindi **`https://claudiosanna.github.io/Nebula/kosmico/`**. Le maiuscole contano: con `nebula` minuscolo Pages risponde 404. Dall'ambiente di lavoro non riesco ad aprire il sito, quindi l'indirizzo è ricavato dall'esito della pubblicazione e non da una visita; le impostazioni di Pages (Settings › Pages) non erano leggibili. Ho provato l'app servita da una sottocartella, anche senza rete, e funziona. Su Android: apri l'indirizzo in Chrome › menu › Installa app. Dopo un cambio di icona, Android non aggiorna da solo quella dell'app già installata: va disinstallata e reinstallata.

## Icona
L'icona dell'app è il **pittogramma piatto**: la K di Inter (peso 620, la stessa del wordmark in identità B) dentro un anello, in un solo colore, senza sfumature, con la stessa forma del logo nella barra in alto (cambia solo il margine intorno). La versione con le sfumature (effetto sfera) è conservata in `docs/archivio/icona-sfumata/`.

Gli **script che la generano** sono in `tools/kosmico/icona/` (leggi il `LEGGIMI.md` lì): `node genera.mjs --versione piatta --out ../../../kosmico/assets --png` riscrive i quattro file dell'app e dà gli stessi byte di quelli committati; i numeri del disegno sono in `parametri.json`, i contorni della K di Inter in `dati/`.
