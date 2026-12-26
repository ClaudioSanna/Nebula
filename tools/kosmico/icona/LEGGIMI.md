# Il pittogramma di Kosmico

Una **K dentro un anello**. La K è quella della scritta «Kosmico» (Manrope, peso 650), vista sulla sfera che riempie l'anello.

## Come nasce

1. **La lettera.** Undici punti, tutte linee dritte. Non è ritoccata: le punte sono solo prolungate, perché le tagli il cerchio.
2. **La lente.** La lettera piatta si proietta dal centro della sfera (proiezione gnomonica) e la sfera si guarda da davanti. Ogni linea dritta diventa un **cerchio massimo**, la «linea retta» di una superficie curva: è il percorso della luce in uno spazio incurvato, come in una lente gravitazionale. Il gambo è un meridiano; il centro si gonfia, le punte si stringono.
3. **Il taglio.** Un cerchio concentrico con l'anello taglia tutte le punte alla stessa distanza (30 px su 512).
4. **Il centro.** `x` sposta la K in orizzontale finché la media fra il centro del rettangolo che la contiene e il suo baricentro cade su `centratura`.

Il contorno ha **dodici nodi**: uno per ogni angolo della lettera e uno sul lato sinistro, nel punto più sporgente. Sono curve di Bézier vere (scarto massimo 1,4 millesimi di px), quindi in Affinity si apre pulito.

## I file

| File | A cosa serve |
|---|---|
| `parametri.json` | I numeri del disegno (tabella sotto). |
| `lettera.mjs` | La geometria: punti della K, lente, taglio, curve, misure, SVG dell'icona e del logo. |
| `genera.mjs` | Il programma da lanciare. |
| `estrai-k.py` | Stampa i punti della K dal font (servono `fonttools` e `brotli`). |

## Come si usa

Servono Node 22 e, per i PNG, Playwright con Chromium.

```bash
node genera.mjs --app              # riscrive le icone in kosmico/assets e LOGO_SVG in kosmico/js/icons.js
node genera.mjs --out CARTELLA     # gli stessi file altrove, più logo.svg, pittogramma.svg (fondo trasparente) e profilo-1080.png
node genera.mjs --centra           # ricalcola x e lo scrive in parametri.json
node genera.mjs --out CARTELLA --prova '{"braccia":"dritte","scala":0.19,"gambo":1.08}'   # prova una variante senza toccare niente
```

## I parametri

Misure su un'icona di 512 px.

| Parametro | Valore | Cosa fa |
|---|---|---|
| `sfera` | 157 | Raggio della sfera, uguale al bordo interno dell'anello. Più è piccolo, più la lettera è bombata. |
| `taglio` | 127 | Raggio del cerchio che taglia le punte. |
| `scala` | 0,23 | Grandezza della lettera piatta (px per unità del font): decide anche lo spessore. |
| `x` | 33,09 | Spostamento orizzontale; lo ricava `--centra`. |
| `gambo` | 1 | Spessore del gambo rispetto alla lettera (1 = com'è). |
| `braccia` | `curve` | `curve`: tutta la lettera sulla sfera. `dritte`: sulla sfera solo il gambo, come nel pittogramma di prima. |
| `anello` | 33 | Spessore dell'anello, che cresce verso l'esterno. |
| `anelloLogo` | 3,3 | Lo stesso nel logo su 48, più sottile perché sta accanto alla scritta. |
| `centratura` | −3,8 | Centratura ottica voluta, in px. |

Colori: `#06070b` il fondo, `#eef0f6` anello e K.

## Se cambi il disegno

1. `node genera.mjs --app`.
2. Alza il numero dopo `?v=` nel manifest e nei due `<link>` di `index.html`. Da Chrome 144 l'icona di un'app già installata si aggiorna solo se cambia il suo indirizzo, e Chrome la propone invece di cambiarla da solo ([blog di Chrome](https://developer.chrome.com/blog/improvements-to-web-app-updates)). I **nomi** dei file restano gli stessi: il vecchio indirizzo controlla `assets/icon-192.png` per sapere se il sito nuovo è vivo.
3. Cambia insieme `VERSION` in `sw.js` e `BUILD` in `js/util.js`.
4. Le foto dei profili (Instagram, YouTube, Facebook) si cambiano a mano, con `profilo-1080.png`.
5. **Mai consigliare di cancellare i dati del sito** per vedere l'icona nuova: si perderebbero «I miei viaggi».

## Le versioni di prima

- La K di Inter con il gambo sulla sfera: `docs/archivio/icona-k-inter/`.
- La stessa con le sfumature: `docs/archivio/icona-sfumata/`.

I loro script sono nella storia di git: `git show d2bdc71:tools/kosmico/icona/genera.mjs` (e `k-inter.mjs`, `geometria.mjs`, `parametri.json`, `dati/`).
