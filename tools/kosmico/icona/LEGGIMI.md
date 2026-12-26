# Il pittogramma di Kosmico

Una **K dentro un cerchio a contorno**. La K è quella della scritta «Kosmico» (Manrope, peso 650), appoggiata sulla sfera di cui il cerchio è il contorno.

## Come nasce

1. **La lettera.** Undici punti, tutte linee dritte.
2. **La lente.** La lettera piatta si proietta dal centro della sfera (proiezione gnomonica) e la sfera si guarda da davanti. Ogni linea dritta diventa un **cerchio massimo**, la «linea retta» di una superficie curva: è il percorso della luce in uno spazio incurvato, come in una lente gravitazionale. Il gambo si piega tutto, su tutti e due i lati.
3. **Gli spessori.** La lente ingrandisce il centro e farebbe le braccia più grosse del gambo. Si assottigliano prima, così sul disegno finito tornano le proporzioni della scritta: gambo 15,6 % dell'altezza, braccia 14,2 %.
4. **Il taglio.** Un cerchio concentrico a quello disegnato taglia le quattro punte: finiscono tutte a 16 px dal bordo interno e ne seguono la curva.
5. **Il centro.** La K si sposta in orizzontale finché la media fra il centro del rettangolo che la contiene e il suo baricentro cade su `centratura`.
6. **La rotazione.** Tutta la K gira di 5 gradi verso destra: prende slancio e si capisce che è voluto (fino a 3-4 gradi sembrerebbe storta per sbaglio). Il cerchio non cambia e le punte restano alla stessa distanza.

Il contorno ha **dodici nodi**: uno per ogni angolo della lettera e uno sul lato sinistro, nel punto più sporgente. Sono curve di Bézier vere, quindi in Affinity si apre pulito.

L'icona, il logo accanto alla scritta e la firma dei video sono **lo stesso disegno**, a grandezze diverse. Su fondo chiaro si fa tutto nero.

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
node genera.mjs --calcola          # ricalcola x, gambo e braccia e li scrive in parametri.json: serve dopo aver cambiato gli altri numeri
node genera.mjs --out CARTELLA --prova '{"sfera":210,"taglio":150}'   # prova una variante senza toccare niente
```

## I parametri

Misure su un'icona di 512 px.

| Parametro | Valore | Cosa fa |
|---|---|---|
| `raggio` | 190 | Bordo esterno del cerchio. |
| `anello` | 20 | Spessore del cerchio, che cresce verso l'interno. |
| `sfera` | 190 | Raggio della sfera, uguale al cerchio. Più è grande, più la lente è leggera. |
| `taglio` | 154 | Raggio del cerchio che taglia le punte: 170 (il bordo interno) meno 16. |
| `scala` | 0,32 | Grandezza della lettera piatta (px per unità del font): decide quanto si aprono le braccia. |
| `centratura` | −5 | Centratura ottica voluta, in px, misurata a lettera dritta. |
| `gira` | 5 | Gradi verso destra, attorno al centro. |
| `x` | −44,85 | Dove sta il lato destro del gambo, sulla lettera piatta. Lo ricava `--calcola`. |
| `gambo`, `braccia` | 0,909 e 0,718 | Spessori della lettera piatta, prima della lente (1 = com'è). Li ricava `--calcola`. |

Colori: `#06070b` il fondo, `#eef0f6` cerchio e K.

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
