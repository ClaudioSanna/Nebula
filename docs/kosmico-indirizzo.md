# L'indirizzo di Kosmico: https://kosmico.app

Il dominio è stato comprato il 26 dicembre 2026 e si rinnova ogni anno. Prima l'app stava solo su GitHub Pages, a un indirizzo con il nome di chi l'ha fatta.

## Come si pubblica

- `wrangler.jsonc` dice a Cloudflare che cosa pubblicare: la cartella `kosmico/`, così com'è, alla radice di `kosmico.app`. Nessun programma da eseguire: solo file, e le visite ai file sono gratuite e senza limiti.
- A ogni unione sul ramo principale Cloudflare pubblica da solo, in qualche minuto. GitHub Pages continua a pubblicare lo stesso al vecchio indirizzo.
- `api/` («Chiedi a Rigel») resta su Vercel e accetta le chiamate da `kosmico.app` (elenco in `api/_comune.js`).

## Collegamento, una volta sola (dal sito di Cloudflare)

1. «Workers & Pages», «Create application», «GitHub»: si autorizza il solo repository.
2. Nome del progetto: `kosmico`. Deve essere uguale a `name` in `wrangler.jsonc`, altrimenti la pubblicazione fallisce. Nessun comando di build; il comando di pubblicazione resta `npx wrangler deploy`.
3. Il dominio si aggancia da solo, perché è scritto in `wrangler.jsonc`: deve stare nello stesso account Cloudflare.

## Limiti da ricordare

Al massimo 20.000 file (oggi sono circa 4.650) e 25 MB per file. Provare prima di unire, dalla cartella del progetto: `npx wrangler deploy --dry-run`, poi `npx wrangler dev` per vederlo sul computer.

`/index.html` rimanda a `/`: il service worker non deve mai mettere in cache `index.html`, solo `./`.

## Da fare quando l'indirizzo risponde

- `kosmico/index.html`: `canonical`, `og:url`, `og:image` e `twitter:image` con il nuovo indirizzo (e `tools/kosmico/prova-og.mjs`).
- Chi apre il vecchio link passa al nuovo, portando con sé i viaggi salvati e le impostazioni: su un altro indirizzo la memoria del telefono riparte da zero.
