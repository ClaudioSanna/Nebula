// Le nebulose che hanno una forma tridimensionale (file in assets/neb/, prodotti da tools/kosmico/bake_nebulose.py).
// level dice con onestà da dove viene la forma:
//   'data'   = ricostruita da misure (posizione e velocità del gas);
//   'model'  = modello scientifico: simulazione o scultura guidata dalle osservazioni;
//   'mixed'  = una parte viene da un modello scientifico, il resto è interpretato;
//   'interp' = interpretazione di Kosmico: la fotografia è vera, la profondità è immaginata.
// halfLy: semilato della griglia in anni luce; gain: luminosità (per le foto, il valore «gain» stampato dallo script); abs: opacità; wide: ci si può entrare; warp: increspatura della foto vista di lato; pa: rotazione (gradi, verso est).
const S = (it, en) => ({ it, en });
const CH = 'https://chandra.si.edu/deadstar/';
const PHOTO = S('La fotografia è vera: dalla Terra si vede così. La profondità invece non è mai stata misurata in modo completo e qui è immaginata, a partire dalla luce e dal tipo di nebulosa.',
  'The photograph is real: this is how it looks from Earth. Its depth, though, has never been fully measured, and here it is imagined from the light and the type of nebula.');
const commons = (credit, file, lic) => ({ credit, url: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file.replace(/ /g, '_')), lic });
const PD = 'pubblico dominio', BY = 'CC BY 4.0';

export const NEB3D = [
  { id: 'casa', level: 'data', halfLy: 10.3, gain: 3, abs: 3,
    note: S('Forma misurata: l’effetto Doppler dice quanto corre verso di noi o via da noi ogni grumo di gas, e da lì si ricava la profondità. I colori distinguono gli elementi: verde il silicio, blu il ferro, rosso l’argon, giallo il gas che si vede in luce visibile.',
      'Measured shape: the Doppler effect tells how fast each clump of gas moves towards or away from us, and depth follows from that. Colours mark the elements: green for silicon, blue for iron, red for argon, yellow for gas seen in visible light.'),
    src: [{ credit: 'NASA/CXC/MIT/T. DeLaney et al.; Smithsonian', url: CH + 'deadstar.html' }] },
  { id: 'pillars', level: 'model', n: 128, cols: 12, halfLy: 2.35, gain: 16, abs: 34, pa: -38,
    note: S('Scultura digitale dello Space Telescope Science Institute, guidata dalle osservazioni di Hubble e Webb: le colonne sono quattro e stanno a distanze diverse da noi. I colori sono di Kosmico.',
      'A digital sculpture by the Space Telescope Science Institute, guided by Hubble and Webb observations: there are four columns, at different distances from us. The colours are Kosmico’s.'),
    src: [{ credit: 'NASA/STScI/L. Hustak, R. Crawford', url: 'https://science.nasa.gov/3d-resources/pillars-of-creation/' }] },
  { id: 'ngc7293', level: 'model', halfLy: 1.75, gain: 6, abs: 2,
    note: S('Modello ricavato dalle immagini di Hubble in più filtri, nella versione per la stampa 3D. I colori sono di Kosmico.',
      'Model derived from Hubble images in several filters, in its 3D-print version. The colours are Kosmico’s.'),
    src: [{ credit: 'INAF/S. Orlando; NASA/CXC/SAO', url: CH + 'helix.html' }] },
  { id: 'sn1572', level: 'model', halfLy: 9.8, gain: 1.7, abs: 3,
    note: S('Simulazione al computer dell’esplosione e dei suoi primi secoli, molto simile a ciò che vede il telescopio Chandra. Non è una misura punto per punto. In blu l’onda d’urto, in arancio i resti della stella.',
      'Computer simulation of the explosion and its first centuries, closely resembling what the Chandra telescope sees. It is not a point-by-point measurement. Blue is the shock wave, orange the debris of the star.'),
    src: [{ credit: 'RIKEN/G. Ferrand et al.; NASA/CXC/SAO', url: CH + 'tycho.html' }] },
  { id: 'veil', level: 'model', halfLy: 66, gain: 3, abs: 4,
    note: S('Simulazione di un’onda d’urto che investe una nube di gas. Il modello pubblicato ha un quarto tagliato via per mostrarne l’interno: Kosmico lo completa per simmetria. I colori sono di Kosmico.',
      'Simulation of a shock wave hitting a gas cloud. The published model has a quarter cut away to show the inside: Kosmico completes it by symmetry. The colours are Kosmico’s.'),
    src: [{ credit: 'INAF/S. Orlando; NASA/CXC/SAO/A. Wolk', url: CH + 'cygnus.html' }] },
  { id: 'm1', level: 'mixed', photo: true, halfLy: 6.05, gain: 3.96, abs: 1, extra: [0.8, 1.7, 5], warp: 0.02,
    note: S('Il disco e i due getti azzurri al centro sono il modello NASA costruito sui dati in raggi X. I filamenti attorno hanno i colori della fotografia di Hubble e una profondità immaginata da Kosmico.',
      'The disc and the two blue jets at the centre are NASA’s model built on X-ray data. The filaments around them have the colours of Hubble’s photograph and a depth imagined by Kosmico.'),
    src: [{ credit: 'NASA/STScI/F. Summers et al.; NASA/Caltech/IPAC/R. Hurt; NASA/CXC/SAO/N. Wolk et al., A. Jubett et al.', url: CH + 'crab.html' }, commons('NASA, ESA, J. Hester, A. Loll (ASU)', 'Crab Nebula.jpg', PD)] },
  ...[
    { id: 'm42', halfLy: 5.9, gain: 6.45, src: [commons('NASA, ESA, M. Robberto (STScI/ESA)', 'Orion Nebula - Hubble 2006 mosaic 18000.jpg', PD)] },
    { id: 'm57', halfLy: 0.84, gain: 3.38, warp: 0.02, src: [commons('Hubble Heritage Team (AURA/STScI/NASA)', 'M57 The Ring Nebula.JPG', PD)] },
    { id: 'm16', halfLy: 22.4, gain: 5.83, wide: true, src: [commons('ESO', 'Eagle Nebula from ESO.jpg', BY)] },
    { id: 'm8', halfLy: 23, gain: 5.45, src: [commons('ESO/VPHAS+', 'VST images the Lagoon Nebula.jpg', BY)] },
    { id: 'm20', halfLy: 9.3, gain: 5.28, src: [commons('ESO', 'ESO-Trifid Nebula.jpg', 'CC BY 3.0')] },
    { id: 'ngc3372', halfLy: 37, gain: 5.33, src: [commons('ESO', 'Carina Nebula by ESO.jpg', BY)] },
    { id: 'b33', halfLy: 1.31, gain: 4.38, abs: 22, warp: 0.04, src: [commons('ESO', 'A reproduction of a composite colour image of the Horsehead Nebula and its immediate surroundings - Eso0202a.jpg', BY)] },
    { id: 'ngc6543', halfLy: 0.29, gain: 3.3, warp: 0.02, src: [commons('NASA, ESA, HEIC, Hubble Heritage Team (STScI/AURA)', 'Catseye-big.jpg', PD)] },
    { id: 'ngc7000', halfLy: 45, gain: 5.9, src: [commons('KPNO/NOIRLab/NSF/AURA/A. Block', 'NGC 7000- The North America Nebula and the Pelican Nebula (noao-n7000mosblock).jpg', BY)] },
    { id: 'ic2118', halfLy: 22, gain: 7.38, src: [commons('NASA/STScI Digitized Sky Survey/N. Carboni', 'Witch Head Nebula.jpg', PD)] },
    { id: 'tarantula', halfLy: 560, gain: 5.38, src: [commons('ESO', 'ESO-Tarantula Nebula-phot-14a-02-hires.jpg', BY)] },
    { id: 'sn1604', halfLy: 11.2, gain: 3.51, warp: 0.025, src: [commons('NASA/ESA/JHU/R. Sankrit, W. Blair', 'Keplers supernova.jpg', PD)] },
  ].map((o) => ({ level: 'interp', photo: true, note: PHOTO, abs: 6, ...o })),
  { id: 'barnardloop', level: 'interp', halfLy: 170, gain: 2.2, wide: true, solo: true, abs: 1, on: 0.4, note: S('Disegno di Kosmico: un guscio di idrogeno incompleto attorno a Orione. Non c’è un modello tridimensionale pubblico da cui partire.', 'Drawn by Kosmico: an incomplete shell of hydrogen around Orion. There is no public three-dimensional model to start from.'), src: [] },
  { id: 'coalsack', level: 'interp', halfLy: 38, gain: 1, abs: 9, on: 0.24, note: S('Disegno di Kosmico: una nube di polvere che spegne le stelle dietro di sé. La forma precisa è immaginata.', 'Drawn by Kosmico: a dust cloud that blots out the stars behind it. The exact shape is imagined.'), src: [] },
];
export const neb3d = (id) => NEB3D.find((n) => n.id === id) || null;
export const LEVEL = {
  data: S('Forma misurata', 'Measured shape'), model: S('Modello scientifico', 'Scientific model'),
  mixed: S('Modello e interpretazione', 'Model and interpretation'), interp: S('Interpretazione', 'Interpretation'),
};
