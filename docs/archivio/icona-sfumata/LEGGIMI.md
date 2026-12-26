# Icona di Kosmico con le sfumature (archivio)

Questa è la versione dell'icona con effetto sfera: la K dentro un anello, con una sfumatura sulla K (luce da in alto a sinistra) e un disco scuro sotto. È lo stato dell'icona alla fusione della richiesta #27 (commit `723e226`, ramo `ccr-c12cc5d1-r8w80a`). Dopo, l'icona dell'app è diventata il **pittogramma piatto** (stessa forma, un solo colore, nessuna sfumatura).

## File
- `icona-sfumata.svg`: vettoriale con angoli arrotondati (si apre in Affinity).
- `icona-sfumata-192.png`, `icona-sfumata-512.png`: PNG quadrati.
- `icona-sfumata-maskable-512.png`: la stessa figura ridotta a 0,73 per la maschera di Android.

## Disegno
- K di Inter (il carattere del wordmark, identità B) a peso 620, con il gambo avvolto su una sfera (effetto «meridiano»), diagonali dritte e tutte le estremità tagliate da un cerchio concentrico, a 30 px dall'anello (su 512).
- Anello `#eef0f6`, spessore 33, bordo interno a 157 px dal centro; fondo `#06070b`.
- Le sfumature sono due gradienti radiali: uno sul disco (`gs`) e uno sulla K (`gk`), con il fuoco spostato in alto a sinistra.

## Per rigenerarla
Gli script sono nella storia di git, al commit `d2bdc71`, nella cartella `tools/kosmico/icona/`: `node genera.mjs --versione sfumata --prefisso icona-sfumata --out <cartella> --png`. Oggi quella cartella disegna il pittogramma nuovo.

## Per rimetterla come icona dell'app
Copia i file in `kosmico/assets/` con i nomi `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`. Il logo nell'app (`LOGO_SVG` in `kosmico/js/icons.js`) è sempre stato piatto e non cambia. Per farla arrivare a chi ha già l'app: `tools/kosmico/icona/LEGGIMI.md`, «Se cambi il disegno».
