# Icona di Kosmico — script di generazione

L'icona dell'app è una **K dentro un anello**. La K ha il disegno della K di **Inter** (il carattere del wordmark, identità B) a peso 620, con tre effetti:

- il **gambo** è avvolto su una sfera, come un meridiano che sporge verso chi guarda;
- il **braccio** e la **gamba** restano dritti, allargati del 30% in orizzontale e prolungati lungo i loro bordi;
- tutte le estremità sono **tagliate da un cerchio concentrico con l'anello**, così finiscono alla stessa distanza da esso (≈ 30 px su 512).

Questi script la ricostruiscono da zero e producono **gli stessi byte** dei file che stanno in `kosmico/assets/`.

## Cosa c'è

| File | A cosa serve |
|---|---|
| `parametri.json` | Tutti i numeri del disegno attuale (vedi la tabella sotto). |
| `genera.mjs` | Programma da lanciare: scrive SVG, PNG e logo. |
| `k-inter.mjs` | La K: gambo sferico, diagonali, taglio col cerchio, SVG dell'icona e del logo, gradienti della versione sfumata. |
| `geometria.mjs` | Geometria di base: taglio di un poligono con un cerchio, semplificazione, percorsi SVG con archi. |
| `estrai-k.py` | Estrae dal font la K a un dato peso e la salva in `dati/`. |
| `dati/k-inter-620.json`, `k-inter-700.json` | I contorni della K di Inter (unità del font, 2048 per em). 620 = icona, 700 = wordmark. |

## Come si usa

Servono **Node 22** e, per i PNG, **Playwright con Chromium** (`NODE_PATH` deve puntare ai moduli globali). Per `estrai-k.py` servono `fonttools` e `brotli`.

Dalla cartella `tools/kosmico/icona/`:

```bash
# Icona attuale (piatta): riscrive i quattro file dell'app
node genera.mjs --versione piatta --out ../../../kosmico/assets --png

# Logo accanto al wordmark (tinta unita, viewBox 48): scrive logo.svg
node genera.mjs --versione piatta --out /tmp/icona --logo

# Versione sfumata (archiviata in docs/archivio/icona-sfumata/)
node genera.mjs --versione sfumata --prefisso icona-sfumata --out /tmp/sfumata --png

# Ricalcolo della centratura ottica (stampa xs, non scrive file)
node genera.mjs --centra
```

Opzioni: `--versione piatta|sfumata`, `--out CARTELLA`, `--prefisso NOME`, `--png`, `--logo`, `--parametri FILE`, `--centra`.
Escono `NOME.svg` (con gli angoli arrotondati), `NOME-192.png`, `NOME-512.png` (quadrati) e `NOME-maskable-512.png` (la stessa figura scalata a 0,73 per la maschera di Android).

**Logo nell'app.** `logo.svg` è il contenuto della costante `LOGO_SVG` in `kosmico/js/icons.js` (riga 36, fra gli apici inversi). Dopo aver cambiato il disegno, rigeneralo e incollalo lì.

**Altro peso del font.** `python3 estrai-k.py 650` crea `dati/k-inter-650.json`; poi metti `"peso": 650` in `parametri.json`. Cambia lo spessore delle aste, quindi `xL`, `q` e `xs` vanno rimessi a punto (`--centra` ricalcola `xs`).

## I parametri

Le misure sono su un'icona di 512 px. «Prima di `q`» vuol dire che il numero viene moltiplicato per `q` (l'ingrandimento) quando la K viene costruita.

| Parametro | Valore | Cosa fa |
|---|---|---|
| `peso` | 620 | Peso (`wght`) di Inter usato per la K. Il wordmark è a 700. |
| `f` | 0,14 | Scala di base: pixel per unità del font. |
| `ax` | 1,3 | Allargamento orizzontale di braccio e gamba (+30%). |
| `sa` | 1,3333 | Allargamento dello spessore del gambo (+⅓). `null` = come `ax`. |
| `Rs` | 160 | Raggio della sfera su cui si avvolge il gambo (prima di `q`). Più è piccolo, più il gambo è bombato. |
| `g` | 1,12 | Esagerazione della curvatura del meridiano. |
| `xL` | −101,41 | Bordo sinistro del gambo all'equatore (prima di `q`). |
| `q` | 1,2 | Ingrandimento della K; il cerchio di taglio resta fermo. |
| `xs` | 16,04 | Spostamento orizzontale della K dopo l'ingrandimento. Lo ricava `--centra`. |
| `trim` | false | `false`: anche le estremità del gambo sono tagliate dal cerchio. |
| `c` | 0,95 | Riduzione di K e disco attorno al centro: lascia ≈ 30 px fra le punte e l'anello. |
| `anello` | 33 | Spessore dell'anello. Il bordo interno resta a 157 px dal centro: cresce verso l'esterno. |
| `anelloLogo` | 3,3 | Lo stesso, sul logo a 48. |
| `mediaFinale` | −3,8 | Centratura ottica voluta, in px finali: media fra il centro del rettangolo che contiene la K e il suo baricentro. |

Restano fissi nel codice: raggio del cerchio di taglio 134 (`geometria.mjs`), bordo interno dell'anello 157, colori `#06070b` (fondo) e `#eef0f6` (anello e K), angoli arrotondati `rx=112` nell'SVG (i PNG sono quadrati).

## Come funziona, in breve

1. **Dal font.** Il braccio e la gamba di Inter sono già diagonali: li prolungo lungo i bordi (così il taglio lo fa il cerchio) e li allargo di `ax`. Il gambo si ridisegna da zero.
2. **Gambo.** Un rettangolo largo `SW·f·sa` viene avvolto su una sfera di raggio `Rs`: `[Rs·cos(g·v/Rs)·sin(u/Rs), Rs·sin(v/Rs)]`. Il contorno diventa un arco di meridiano.
3. **Altezza.** Braccio e gamba si spostano in verticale di `d` (cercato per bisezione) finché le due punte arrivano alla stessa distanza dall'anello.
4. **Taglio.** Ogni pezzo viene ritagliato dal disco di raggio 134; fra una catena di punti e la successiva il contorno segue l'arco del cerchio (comando SVG `A`).
5. **Centratura.** `xs` sposta la K in orizzontale finché la media fra il centro del rettangolo e il baricentro cade su `mediaFinale`.
6. **Versione sfumata.** Due gradienti radiali con il fuoco in alto a sinistra: uno sulla K, uno su un disco scuro sotto la K.

## Verifica

Rigenerando con i parametri attuali, `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` e `LOGO_SVG` risultano identici a quelli del repository, e la versione sfumata a quella in `docs/archivio/icona-sfumata/` (confronto fatto con `cmp`). Un PNG può differire di qualche pixel se cambia la versione di Chromium.

## Se cambi l'icona

`kosmico/sw.js` serve manifest e `assets/icon*` prima dalla rete, quindi non occorre cambiare `VERSION`. Android però **non aggiorna da solo l'icona di un'app già installata**: disinstalla l'app, in Chrome › Impostazioni › Impostazioni sito › Tutti i siti › claudiosanna.github.io › «Cancella e reimposta», poi reinstalla da `https://claudiosanna.github.io/Nebula/kosmico/` (menu › Installa app).
