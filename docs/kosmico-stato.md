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
Il repository ha già GitHub Pages attivo e la radice con `index.html`: quando questo ramo sarà fuso nel ramo principale, Kosmico dovrebbe comparire nella sottocartella `/kosmico/` dell'indirizzo del sito (per esempio `https://claudiosanna.github.io/nebula/kosmico/`). Non ho potuto leggere le impostazioni di Pages, quindi l'indirizzo esatto e la sorgente (ramo o GitHub Actions) vanno controllati dopo la fusione: GitHub › Settings › Pages. Ho provato l'app servita da una sottocartella, anche senza rete, e funziona. Su Android: apri l'indirizzo in Chrome › menu › Installa app.
