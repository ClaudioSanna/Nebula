// Le copertine degli Short: verticali, 2160×3840. Lo sfondo è un fotogramma del video, rigirato pulito e più grande; sopra c'è il titolo che si legge su YouTube, parola per parola (`canale.mjs`: se cambia là, qui la prova si ferma).
// t: a che secondo del video. giu: di quanto scende il soggetto, in altezze dello schermo, per far posto al titolo; lato: di quanto va a destra. zoom: quanto ci si avvicina. righe: dove il titolo va a capo.
// velo: quanto si scurisce il cielo dietro al titolo. nomi: false toglie le scritte della scena; fascia: fra quali altezze si leggono i nomi dei corpi; corpo: quanto si ingrandiscono. cerchio: segna la Sardegna, come all'inizio del trailer. fili: le linee sottili tornano larghe come nel video
export const COPERTINE = {
  trailer: { t: 1.4, giu: 0.13, righe: ['Dalla Sardegna', 'al confine', 'dell’infinito'], cerchio: 'Sardegna' },
  betelgeuse: { t: 6.4, giu: 0.15, righe: ['Betelgeuse,', 'la stella', 'che prima o poi', 'esploderà'] },
  piega: { t: 6.4, giu: 0.1, righe: ['La Via Lattea', 'è storta'] },
  madre: { t: 22.2, giu: 0.1, zoom: 1.12, righe: ['E se fossimo', 'nati dentro', 'un buco nero?'] },
  ventotto: { t: 0.6, giu: 0.1, righe: ['Che cosa', 'vedresti cadendo', 'in un buco nero'] },
  contrario: { t: 0.02, giu: 0.1, zoom: 1.15, righe: ['Che cos’è', 'un buco bianco'] },
  atomi: { t: 13.0, giu: 0.1, righe: ['Una parte di te', 'è più vecchia', 'delle stelle'] },
  dante: { t: 0.05, giu: 0.1, righe: ['Come si esce', 'dall’Inferno', '(e da un buco nero)'] },
  galassia: { t: 12.6, giu: 0.12, righe: ['Che cosa', 'c’entra il latte', 'con la Via Lattea'] },
  pianeta: { t: 11.8, giu: 0.14, lato: -0.025, righe: ['Perché', 'i pianeti', 'si chiamano', 'così'], fascia: [960, 1760], corpo: 1.4 },
  nurra: { t: 8.4, giu: 0.16, righe: ['Una stella', 'larga come', 'da Sassari', 'ad Alghero'] },
  polare: { t: 13.6, giu: 0.08, fili: true, righe: ['Quando', 'la Stella Polare', 'era un’altra'] },
  andromeda: { t: 12.4, giu: 0.14, zoom: 1.35, righe: ['Andromeda,', 'la galassia', 'che si vede', 'a occhio nudo'] },
  altare: { t: 24, giu: 0.13, righe: ['Com’era', 'Monte d’Accoddi', 'quasi cinquemila', 'anni fa'], velo: 0.62 },
  ombra: { t: 34, giu: 0.14, righe: ['Come si fa', 'a vedere', 'un buco nero'] },
  corona: { t: 24.4, giu: 0.19, zoom: 1.12, righe: ['L’eclissi', 'di Sole', 'del 2 agosto', '2027'] },
  disastro: { t: 14.6, giu: 0.13, righe: ['Da dove viene', 'la parola', '«disastro»'] },
  albe: { t: 7, giu: 0.11, zoom: 1.12, righe: ['Un’alba vista', 'dalla Stazione', 'Spaziale'] },
  croce: { t: 1.2, giu: 0.1, righe: ['Quando', 'dalla Sardegna', 'si vedeva', 'la Croce del Sud'] },
  anelli: { t: 6.6, giu: 0.18, righe: ['Quanto sono', 'spessi', 'gli anelli', 'di Saturno?'] },
  terra: { t: 10.6, giu: 0.19, zoom: 0.94, righe: ['Perché', 'la Terra', 'si chiama', 'Terra'] },
  polvere: { t: 14, giu: 0.12, righe: ['Il ferro che hai', 'nel sangue viene', 'dalle stelle'] },
  'origini-verticale': { t: 41, giu: 0.1, righe: ['Arriva il', 'documentario', 'su come è nato', 'l’universo'], velo: 0.55 },      // il trailer del documentario: il cielo che gira sopra il tempio, come nella copertina orizzontale
};
