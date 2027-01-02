// «E come finirà?»: il sesto capitolo del racconto (il copione, con la voce e i cartelli, sta in origini.mjs). Una figura sola, una riga d'oro: è la grandezza dell'universo, da sinistra a destra, con un punto acceso dove c'è scritto «oggi».
// Nasce dal quadro del capitolo prima, che si gira di lato. Poi si assottiglia e continua (il grande gelo), si impenna e si spezza (lo strappo), rallenta e torna giù (il crollo); il quarto finale, il vuoto che cambia, non ha riga.
// Le scene stanno nella cartella finali/, e si disegnano con il motore del quinto capitolo (sempre/motore.mjs). Le curve sono calcolate: finali/curve.mjs. Il nero e il silenzio arrivano una volta sola, al secondo 166.
import { fila } from './sempre.mjs';
export const finali = () => fila({ cartella: 'finali', scene: ['storia', 'gelo', 'parola', 'strappo', 'fili', 'crollo', 'vuoto', 'cielo'], nero: 166 });
