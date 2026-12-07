# Kosmico · stato a fine lavoro (6 dicembre 2026)

## Cosa c'è
- **Motore multi-scala** (Three.js r187, WebGL2): zoom continuo da pochi chilometri a oltre il Gruppo Locale, tempo reale con effemeridi, quattro livelli di qualità.
- **Apertura da Monte d'Accoddi**, con scheda del luogo (solo ciò che è documentato; fonti da riverificare).
- **Sistema Solare completo**, stelle vicine, circa 120.000 stelle, oltre 6.000 esopianeti, galassia, nebulose, ammassi, oggetti estremi, galassie vicine.
- **275 schede scritte a mano**, in italiano e inglese (analogie, etimologie con grado di certezza, pensiero, fonti); tutto il resto ha una scheda automatica costruita dai dati e dichiarata come tale.
- **12 viaggi guidati**, con testo bilingue, pausa, avanti e indietro (il primo è l'apertura).
- **Musica delle sfere**: una nota per ogni orbita, tre timbri, intonazione pura o temperata. Il suono è spento all'apertura.
- **Tempo profondo**: salti nel tempo (da 2700 a.C. a un miliardo di anni dopo) e velocità fino a 10 milioni di anni al secondo.
- **Cielo da un altro mondo**: la camera si posa sulla superficie di Terra, Luna, Marte, Titano, Europa e altri corpi solidi.
- **Confronti in scala** con cerchi concentrici e il peso che avresti.
- **Studio per i social**: cornici 9:16, 4:5, 1:1, 16:9 con margini sicuri, foto HD e 4K, video in tempo reale (720 px) o render perfetto fotogramma per fotogramma (MP4, 1080 o 4K, 30 o 60 fps), movimenti di camera, registrazione dei viaggi con il testo stampato nel video.
- **Tre identità grafiche**, italiano e inglese, installabile come app (Android: menu di Chrome › Installa app) e utilizzabile senza rete dopo la prima visita (service worker).

## Cosa non c'è, detto chiaramente
- **Tempo profondo, racconto «Origine»** (la nube che collassa, la Luna che si forma): non fatto. Il racconto «Futuro» è nel viaggio *Il futuro del cielo*, ma il motore non mostra l'evoluzione del Sole.
- Schede a mano mancanti, con scheda automatica: Nebulosa Nord America, Westerlund 1, Archi, Rosetta, SS 433, Geminga (non erano nel piano); Tarantola e R136a1 sono trattate dentro la scheda della Grande Nube di Magellano.
- **Il video non ha audio**: la musica delle sfere non finisce nel file.
- Il **cielo da un altro mondo** è semplificato: niente atmosfera, orizzonte ricostruito da una texture a bassa risoluzione.
- **Non provato su un Galaxy S24 FE**: le prove sono state fatte con un Chromium senza scheda grafica (software). I 60 fotogrammi al secondo in «Equilibrata» sono un obiettivo, non una misura. Il render perfetto è lento in quell'ambiente (circa mezzo secondo a fotogramma a 1080×1920) e dovrebbe essere molto più veloce su un telefono.
- Dati approssimati: distanze e masse di molte stelle e di quasi tutti gli esopianeti sono stime; le posizioni dei pianeti sono buone per qualche secolo, poi sono un modello.
- Le **fonti** (rivista, volume, pagina) sono scritte a memoria e non sono state riverificate online: i siti science.nasa.gov, solarsystem.nasa.gov, Wikipedia/Wikimedia, montedaccoddi.cultura.gov.it e sardegnaversounesco.org non erano raggiungibili dall'ambiente di lavoro.
- Fatti successivi a metà 2026 sono formulati con cautela.
- Texture di solarsystemscope: approvate ma non usate.

## Come provarlo
- **Anteprima**: https://claude.ai/artifact/5vQsC4dcLmjSKiLrfUX9eZ. È una pagina privata; l'Artifact non può scaricare file, quindi foto e video dello Studio vanno provati dalla versione pubblicata.
- **In locale**: servire la cartella `kosmico/` con un server statico qualsiasi (`python3 -m http.server`) e aprire `index.html`. Parametri utili: `?intro` (rivede l'apertura), `?nointro` (salta tutto), `?sw` (attiva il service worker anche in locale).
- **Schede**: `node` con il validatore delle schede controlla struttura e lunghezza; non è nel repository.

## Pubblicazione
Il repository ha GitHub Pages attivo sul ramo principale e la radice con `index.html`. Dopo la fusione della richiesta #24 il flusso «pages build and deployment» è andato a buon fine e GitHub indica come indirizzo del sito `https://claudiosanna.github.io/Nebula/`: Kosmico sta nella sottocartella `/kosmico/`, quindi **`https://claudiosanna.github.io/Nebula/kosmico/`**. Le maiuscole contano: con `nebula` minuscolo Pages risponde 404. Dall'ambiente di lavoro non riesco ad aprire il sito, quindi l'indirizzo è ricavato dall'esito della pubblicazione e non da una visita; le impostazioni di Pages (Settings › Pages) non erano leggibili. Ho provato l'app servita da una sottocartella, anche senza rete, e funziona. Su Android: apri l'indirizzo in Chrome › menu › Installa app. Dopo un cambio di icona, Android non aggiorna da solo quella dell'app già installata: va disinstallata e reinstallata.

## Icona
L'icona dell'app è il **pittogramma piatto**: la K di Inter (peso 620, la stessa del wordmark in identità B) dentro un anello, in un solo colore, senza sfumature, con la stessa forma del logo nella barra in alto (cambia solo il margine intorno). La versione con le sfumature (effetto sfera) è conservata in `docs/archivio/icona-sfumata/`.

Gli **script che la generano** sono in `tools/kosmico/icona/` (leggi il `LEGGIMI.md` lì): `node genera.mjs --versione piatta --out ../../../kosmico/assets --png` riscrive i quattro file dell'app e dà gli stessi byte di quelli committati; i numeri del disegno sono in `parametri.json`, i contorni della K di Inter in `dati/`.
