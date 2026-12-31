# L'indirizzo di Kosmico: https://kosmico.app

Il dominio è stato comprato il 26 dicembre 2026 e si rinnova ogni anno. Prima l'app stava solo su GitHub Pages, a un indirizzo con il nome di chi l'ha fatta.

## Come si pubblica

- `wrangler.jsonc` dice a Cloudflare che cosa pubblicare: la cartella `kosmico/`, così com'è, alla radice di `kosmico.app`. Nessun programma da eseguire: solo file, e le visite ai file sono gratuite e senza limiti.
- A ogni unione sul ramo principale Cloudflare pubblica da solo, in qualche minuto. GitHub Pages continua a pubblicare lo stesso al vecchio indirizzo.
- `api/` («Chiedi a Rigel») resta su Vercel e accetta le chiamate da `kosmico.app` (elenco in `api/_comune.js`).
- **Su Vercel va solo quello che serve lì**: `api/` e le pagine Nebula e Blaze, 0,7 MB in tutto. Vercel si copia il progetto a ogni salvataggio, su ogni ramo; con la voce di Rigel dentro ogni copia pesava 484 MB, e il 27 dicembre 2026 i 10 GB gratuiti («Deployment Storage») sono finiti dopo 409 copie. Ora `.vercelignore` lascia fuori `kosmico/`, `tools/` e `docs/`, e `vercel.json` manda `/kosmico/` su `kosmico.app` e non pubblica i rami di lavoro `ccr-…`. Quando lo spazio finisce Vercel cancella da solo le copie vecchie, ma tiene quella in uso e l'ultima di ogni ramo ancora esistente: per questo i rami già uniti conviene cancellarli ([Deployment Storage](https://vercel.com/docs/deployment-storage), [quante ne tiene](https://vercel.com/changelog/hobby-projects-now-retain-fewer-deployments-to-free-up-storage)).

## Collegamento, una volta sola (dal sito di Cloudflare)

1. «Workers & Pages», «Create application», «GitHub»: si autorizza il solo repository.
2. Nome del progetto: `kosmico`. Deve essere uguale a `name` in `wrangler.jsonc`, altrimenti la pubblicazione fallisce. Nessun comando di build; il comando di pubblicazione resta `npx wrangler deploy`.
3. Il dominio si aggancia da solo, perché è scritto in `wrangler.jsonc`: deve stare nello stesso account Cloudflare.

4. «Enable Preview builds» spento: servirebbe solo a pubblicare anche le bozze.

Fatto il 26 dicembre 2026. Sul sito vero sono stati provati: prima visita, installazione, voce, uso senza rete, `www`, un vecchio link con i viaggi dentro, il permesso di chiamare «Chiedi a Rigel».

## Niente contatori

Cloudflare aggiunge da solo alla pagina un suo script che conta le visite (Web Analytics), per chi apre da fuori dell'Unione Europea. Kosmico non traccia nessuno: `kosmico/_headers` dà alla pagina `no-transform`, e così Cloudflare la lascia com'è. Le visite totali si leggono lo stesso nel pannello di Cloudflare, senza script. Controllato sul sito vero il 26 dicembre 2026, da fuori Europa: la pagina arriva identica al file. Dalla versione 34 uno script estraneo che non arriva (un contatore, un'estensione del browser) non fa più dire a Kosmico che manca un suo pezzo.

## Limiti da ricordare

Al massimo 20.000 file (oggi sono circa 4.650) e 25 MB per file. Provare prima di unire, dalla cartella del progetto: `npx wrangler deploy --dry-run`, poi `npx wrangler dev` per vederlo sul computer.

`/index.html` rimanda a `/`: il service worker non deve mai mettere in cache `index.html`, solo `./`.

## I link dei canali (versione 37)

`kosmico.app/youtube`, `kosmico.app/instagram` e `kosmico.app/facebook` portano ai tre canali. Servono per l'anteprima: quella di un link la decide il sito che lo ospita, e YouTube mostra solo la foto profilo (`og:image` del canale). Passando da qui, su WhatsApp e altrove si vede l'immagine dell'app.

- Sono tre paginette (`kosmico/youtube.html` e le altre) con i tag dell'anteprima e un rimando immediato. L'indirizzo d'arrivo è scritto una volta sola, nel link in fondo: se un canale cambia, si cambia lì e il link che gira resta lo stesso.
- Il service worker non le tocca e non stanno in `CORE`: vanno sempre in rete. Ognuna ha la sua riga in `kosmico/_headers` (senza contatori).
- Non si usa un rimando del server (301 o 302): chi prepara l'anteprima lo seguirebbe e leggerebbe quella del canale.
- Prove: `node tools/kosmico/prova-og.mjs` e, con l'app installata, `node tools/kosmico/prova-aggiornamento.mjs`.

## Dal vecchio indirizzo al nuovo (versione 33)

Su un altro indirizzo la memoria del telefono riparte da zero: per questo non basta un rimando. Lo script in cima a `kosmico/index.html` fa tutto da solo, e finché `kosmico.app` non risponde non cambia niente.

- **Chi apre un vecchio link** nel browser passa a `kosmico.app` nello stesso punto del link, con i suoi viaggi, la lingua e le impostazioni. I dati viaggiano dopo il «#», che non viene mai inviato a un server.
- **Chi ha l'app installata** dal vecchio indirizzo resta dov'è e riceve un avviso con il tasto «Apri»: si apre Chrome sul nuovo indirizzo, con i dati, e poco dopo si propone di tenerlo fra le app. La vecchia icona si toglie a mano. Provato il 26 dicembre 2026 su un Galaxy S24 FE vero: i viaggi sono arrivati tutti.
- Al nuovo indirizzo si aggiunge soltanto: ciò che c'è già non si tocca, e un viaggio cancellato non ritorna.
- Con `www` si passa a `kosmico.app`.
- La prova: `node tools/kosmico/prova-casa.cjs` (due minuti; una parte sola con `spenta`, `passa`, `unisce`, `rovinati`, `installata`).
