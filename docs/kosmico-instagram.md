# Kosmico su Instagram: come lavora la pagina

Questo foglio serve a chi porta avanti la pagina senza ricordare le conversazioni passate (anche a una sessione automatica di Claude). Chi ha deciso: Claudio, 25 dicembre 2026: «Dovrai essere pienamente autonomo», per piano, testi, video e pubblicazione. Restano a lui: creare i profili e le password, rispondere ai messaggi privati, dire di no.

## La pagina

- **Nome**: Kosmico. **Utente**: `kosmico.app`, aperto da Claudio il 26 dicembre 2026: https://www.instagram.com/kosmico.app
- **Biografia**: «Dalla pietra alla galassia. / Da dove vengono le stelle, le parole, noi. / Esplora l’universo, gratis ↓» e il link all’app: `https://kosmico.app` (dopo il collegamento descritto in `docs/kosmico-indirizzo.md`; prima di allora il campo resta vuoto).
- **Foto**: il logo (K dentro l’anello) su blu notte.
- **Tono**: parole semplici, frasi corte, meraviglia senza esagerare. Si dice che cosa è certo, che cosa è un’ipotesi, che cosa è una simulazione. Niente «incredibile», niente maiuscole gridate, niente file di faccine.
- **Tre rubriche**: «Da vicino» (le meraviglie), «Com’era» (le origini, Monte d’Accoddi), «Da dove viene» (le parole). Si alternano.
- **Ritmo**: martedì, giovedì e domenica sera, ora di Roma.

## Regole che non si saltano

1. **Etichetta IA accesa su ogni reel.** La voce di Rigel è sintetica e realistica: Instagram chiede l’etichetta, e dal dicembre 2026 toglie dai consigliati chi non la mette. In Buffer è l’opzione «AI-generated» del post. Se non si riesce a metterla, il reel non si pubblica: si avvisa Claudio.
2. **Crediti**: quelli scritti nel piano restano nel testo (lo chiedono le licenze).
3. **Voce**: solo registrazioni che ci sono già in `kosmico/voce/it/`. Per registrarne di nuove serve il sì di Claudio, con il costo.
4. **Fatti**: ogni numero nei testi deve stare già nell’app, oppure avere una fonte sicura. Nel dubbio si toglie.
5. **Riservatezza**: mai il nome di Claudio, la sua e-mail o i suoi progetti nei testi, salvo che lo chieda lui. Le password e le chiavi non passano mai dalla chat.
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

- `reel.mjs`: i copioni (scena, camera, voce, titolo). `piano.mjs`: ordine di uscita e testi. `testi.mjs`: scritte e sottotitoli. `regia.mjs`: camera, tempi, suono.
- Un reel nuovo: si cerca una frase già registrata (`voci.mjs`), si scrive il copione, si guardano i provini, si gira, si passa il video finito sotto `guarda.mjs` e se ne guarda il foglio.
- `guarda.mjs` segnala i salti fra un fotogramma e l'altro. Quelli voluti (il lampo della supernova in «disastro») si dichiarano nel copione con `lampi`, in secondi. Un salto non voluto quasi sempre è un difetto dell'app: si corregge lì, poi si rigira solo quel pezzo.
- I provini vanno a scatti (tre passi al secondo): dove qualcosa si trasforma (pietre, epoche, esplosioni) si guardano con `--passi 20 --a <secondi, separati da virgole>`, che dura alcuni minuti ma mostra i tempi veri.
- Se da rifare è un pezzo solo: `gira <reel> --solo 8,3 --fuori <cartella>` e poi `monta <reel> --fuori <cartella>`.
- `--radice <cartella>` gira da un'altra copia di `kosmico/`: con una copia ferma si può continuare a lavorare sull'app mentre i video girano (se i file cambiano a metà, i pezzi non combaciano). Un lavoro in sottofondo si ferma dopo due ore: due o tre reel per volta.
- Scene pronte in `reel.mjs`: `altare` (Monte d'Accoddi), `supernova`, `cielo` (un'eclissi, un corpo sempre al centro visto da un luogo della Terra) `stazione` (alba e tramonto dalla Stazione Spaziale) e `spirale` (una galassia vicina, da come la vediamo noi fin sopra il disco); per tutto il resto c'è `K.piano` con le righe di camera.
- `velo` nel copione scurisce la fascia dietro alla riga in alto (serve dove ci sono nuvole chiare).
- `bagliore` nel copione abbassa (o alza) l’alone delle luci in quel reel soltanto. `fermo` nel piano dice che un reel non va ancora pubblicato, e perché.
- **Guardare che la storia succeda davvero.** Il primo reel dell’altare aveva volume, giunte e scritte perfetti, ma le pietre restavano quelle di oggi mentre gli anni tornavano al 2800 a.C.: lo si vede solo confrontando le parole con l’immagine.
- Controlli prima di pubblicare: durata fra 12 e 60 secondi, meno di 100 MB, titolo leggibile nel fotogramma a 0,9 secondi (è la copertina), niente scritte coperte, voce e sottotitoli insieme.
- I video non vanno nel repository: pesano.

## La pubblicazione

Buffer, collegato a claude.ai come connettore. Il piano gratuito tiene **dieci** reel in coda. Per ogni reel: tipo reel, pubblicazione automatica, etichetta IA, testo dal piano, descrizione (`alt`) se c’è il campo, copertina a 900 millisecondi (`thumbnailOffset`).

## Il giro della settimana

1. Leggere le statistiche dei reel usciti (visualizzazioni, salvataggi, condivisioni, seguaci nuovi).
2. Capire che cosa ha funzionato: rubrica, prima frase, durata. Cambiare **una cosa alla volta**.
3. Girare i reel che mancano per tenere la coda piena, guardarli, metterli in coda.
4. Aggiornare la tabella qui sotto e scrivere a Claudio tre righe: che cosa è uscito, com’è andata, che cosa esce.

## Diario

| Data | Reel | Visualizzazioni | Salvataggi | Condivisioni | Nota |
|---|---|---|---|---|---|
