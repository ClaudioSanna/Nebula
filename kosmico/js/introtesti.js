// I testi dell'apertura da Monte d'Accoddi: la didascalia che compare a ogni scala e ciò che la voce racconta (è lo stesso testo).
// Senza dipendenze: li legge anche tools/kosmico/voce/ per registrare la voce.
export const E0 = 2.1, E_END = 21.35;                    // log10 dell'altezza dello schermo (m): da qui a qui, in tutto il volo

// Prima di partire Rigel si presenta, con la sua stella nello schermo (Rigel, dall'arabo «rijl», piede: è il piede di Orione), e dice perché si comincia da Monte d'Accoddi.
// Ogni voce è una frase detta e la didascalia che le sta sotto: [titolo, testo] o solo testo.
export const SALUTO = [
  { it: ['Ciao, sono Rigel', 'Porto il nome di una stella, il piede di Orione, e sarò la tua guida.'], en: ['Hello, I’m Rigel', 'I am named after a star, the foot of Orion, and I will be your guide.'] },
  { it: 'Ti accompagnerò in questo meraviglioso viaggio nell’universo conosciuto, e attraverso i misteri ancora da scoprire.', en: 'I will be with you on this wonderful journey through the known universe, and through the mysteries still waiting to be discovered.' },
  { it: 'Partiamo dalla Sardegna, la terra di chi ha immaginato questo viaggio, e da uno dei luoghi più antichi che l’uomo vi ha lasciato.', en: 'We start from Sardinia, the homeland of the person who imagined this journey, and from one of the oldest places people have left there.' },
];

// ciò che si vede (o ciò che c'è) a quella scala
export const CAP = {
  start: { it: ['Monte d’Accoddi', 'Sassari, Sardegna. Un altare preistorico di 37 × 30 metri con una rampa di 42, costruito tra seimila e quattromila anni fa.'], en: ['Monte d’Accoddi', 'Sassari, Sardinia. A prehistoric altar of 37 × 30 metres with a 42-metre ramp, built between six and four thousand years ago.'] },
  3: { it: 'La campagna della Nurra, nel nord-ovest della Sardegna.', en: 'The countryside of the Nurra, in north-west Sardinia.' },
  4: { it: 'Porto Torres e il Golfo dell’Asinara. Sassari è a undici chilometri.', en: 'Porto Torres and the Gulf of Asinara. Sassari is eleven kilometres away.' },
  5: { it: 'La Sardegna settentrionale e, oltre il mare, la Corsica.', en: 'Northern Sardinia and, across the sea, Corsica.' },
  6: { it: 'Il Mediterraneo occidentale, dalla Provenza alla Tunisia.', en: 'The western Mediterranean, from Provence to Tunisia.' },
  7: { it: 'La Terra intera: 12.742 chilometri di diametro.', en: 'The whole Earth: 12,742 kilometres across.' },
  8: { it: 'A 36.000 chilometri d’altezza orbitano i satelliti geostazionari.', en: 'Geostationary satellites orbit 36,000 kilometres up.' },
  9: { it: 'La Luna gira attorno alla Terra a 384.000 chilometri.', en: 'The Moon circles the Earth at 384,000 kilometres.' },
  10: { it: 'Terra e Luna sono ormai un puntino; il Sole è ancora a 150 milioni di chilometri.', en: 'Earth and Moon are now a speck; the Sun is still 150 million kilometres away.' },
  11: { it: 'L’orbita della Terra: 150 milioni di chilometri dal Sole, una unità astronomica.', en: 'The Earth’s orbit: 150 million kilometres from the Sun, one astronomical unit.' },
  12: { it: 'Il Sistema Solare interno: Mercurio, Venere, Terra, Marte e la fascia degli asteroidi.', en: 'The inner Solar System: Mercury, Venus, Earth, Mars and the asteroid belt.' },
  13: { it: 'I pianeti giganti: Giove, Saturno, Urano e Nettuno, a 4,5 miliardi di chilometri.', en: 'The giant planets: Jupiter, Saturn, Uranus and Neptune, 4.5 billion kilometres out.' },
  14: { it: 'Oltre Nettuno: la fascia di Kuiper e le due Voyager, uscite dall’eliosfera.', en: 'Beyond Neptune: the Kuiper belt and the two Voyagers, out of the heliosphere.' },
  15: { it: 'Qui, a migliaia di unità astronomiche dal Sole, comincia la nube di Oort, il serbatoio delle comete.', en: 'Here, thousands of astronomical units from the Sun, the Oort cloud begins: the reservoir of comets.' },
  16: { it: 'Un anno luce: la strada che la luce percorre in un anno, 9.461 miliardi di chilometri.', en: 'One light-year: the distance light travels in a year, 9,461 billion kilometres.' },
  17: { it: 'Le stelle più vicine: Proxima Centauri è a 4,2 anni luce.', en: 'The nearest stars: Proxima Centauri is 4.2 light-years away.' },
  18: { it: 'Sirio, Vega, Arturo: molte delle stelle che vediamo a occhio nudo vivono qui, entro cento anni luce.', en: 'Sirius, Vega, Arcturus: many of the stars we see with the naked eye live here, within a hundred light-years.' },
  19: { it: 'Mille anni luce: la Bolla Locale, e le Pleiadi a 444 anni luce.', en: 'A thousand light-years: the Local Bubble, and the Pleiades at 444 light-years.' },
  20: { it: 'Un tratto del Braccio di Orione. Il centro della galassia è a circa 26.000 anni luce.', en: 'A stretch of the Orion Arm. The galactic centre is about 26,000 light-years away.' },
  21: { it: 'La Via Lattea: un disco di centinaia di miliardi di stelle, largo circa centomila anni luce.', en: 'The Milky Way: a disc of hundreds of billions of stars, about a hundred thousand light-years across.' },
  end: { it: ['Questa è la nostra galassia', 'Il Sole è un punto di questo disco, a metà strada tra il centro e il bordo.'], en: ['This is our galaxy', 'The Sun is a point in this disc, about halfway between the centre and the edge.'] },
};

// I tratti del volo, nell'ordine: da quale scala a quale vale ciascuna didascalia. Servono al ritmo: il volo dura quanto la voce che racconta il tratto.
// (La didascalia cambia con round(e): 3 da 2,7 a 3,5, poi una a ogni decade; la 21 resta fino a E_END − 0,55, dove comincia la chiusa.)
export const SEGS = (() => {
  const s = [{ id: 'start', from: E0, to: 2.7 }];
  for (let k = 3; k <= 21; k++) s.push({ id: k, from: k === 3 ? 2.7 : k - 0.5, to: k === 21 ? E_END - 0.55 : k + 0.5 });
  s.push({ id: 'end', from: E_END - 0.55, to: E_END });
  return s;
})();
// il tratto in cui si trova la scala e
export const segAt = (e) => { for (let i = 0; i < SEGS.length; i++) if (e < SEGS[i].to) return i; return SEGS.length - 1; };
// il testo che la voce dice per un tratto: il titolo e la didascalia (o la sola didascalia)
const detto = (c) => (Array.isArray(c) ? c[0] + '. ' + c[1] : c || '');
export function narrazione(id, lang = 'it') { return detto(CAP[id] && (CAP[id][lang] || CAP[id].it)); }
export const saluto = (lang = 'it') => SALUTO.map((c) => detto(c[lang] || c.it));
