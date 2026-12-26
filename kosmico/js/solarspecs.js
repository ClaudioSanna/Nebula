// Corpi del Sistema Solare oltre ai pianeti principali: lune, pianeti nani, asteroidi, comete, visitatori interstellari e sonde.
// Le orbite arrivano da data/solar.json (JPL: SBDB e Horizons); qui stanno raggi, aspetto e rotazioni.
import { DEG } from './util.js';

const N = (it, en) => ({ it, en: en ?? it });
const KM = 1;
const ECL_POLE = { ra: 270, dec: 66.56 };   // polo dell'eclittica (equatoriale)

// colori in lineare (da sRGB approssimato)
const L = (r, g, b) => [Math.pow(r, 2.2), Math.pow(g, 2.2), Math.pow(b, 2.2)];
const ROCK = (a, b, c, crat = 1, seed = 1) => ({ kind: 1, colA: L(...a), colB: L(...b), colC: L(...c), crat, seed });

// lune: id, nome, genitore, raggio medio (km) o semiassi, GM (km³/s²), aspetto, importanza, sincrona
// (le lune con una mappa vera sono: io, europa, ganymede, callisto sono già tra i corpi base)
const MOONS = [
  { id: 'phobos', n: N('Fobos', 'Phobos'), p: 'mars', R: 11.27, axes: [13.0, 11.4, 9.1], gm: 7.1e-4, app: { kind: 0, tex: 'phobos' }, imp: 4, c: [0.6, 0.5, 0.45] },
  { id: 'deimos', n: N('Deimos', 'Deimos'), p: 'mars', R: 6.2, axes: [7.8, 6.0, 5.1], gm: 9.8e-5, app: { kind: 0, tex: 'deimos' }, imp: 4, c: [0.6, 0.55, 0.5] },
  { id: 'amalthea', n: N('Amaltea', 'Amalthea'), p: 'jupiter', R: 83.5, axes: [125, 73, 64], gm: 0.138, app: ROCK([0.38, 0.2, 0.14], [0.6, 0.32, 0.2], [0.5, 0.3, 0.2], 0.6, 5), imp: 5, c: [0.8, 0.4, 0.3] },
  { id: 'mimas', n: N('Mimante', 'Mimas'), p: 'saturn', R: 198.2, gm: 2.50, app: { kind: 0, tex: 'mimas', gam: 2 }, imp: 4, c: [0.8, 0.8, 0.8] },
  { id: 'enceladus', n: N('Encelado', 'Enceladus'), p: 'saturn', R: 252.1, gm: 7.21, app: { kind: 0, tex: 'enceladus', gam: 2.6 }, imp: 3, c: [0.95, 0.97, 1.0] },
  { id: 'tethys', n: N('Teti', 'Tethys'), p: 'saturn', R: 531.1, gm: 41.2, app: { kind: 0, tex: 'tethys', gam: 2 }, imp: 4, c: [0.9, 0.9, 0.9] },
  { id: 'dione', n: N('Dione', 'Dione'), p: 'saturn', R: 561.4, gm: 73.1, app: { kind: 0, tex: 'dione' }, imp: 4, c: [0.88, 0.88, 0.88] },
  { id: 'rhea', n: N('Rea', 'Rhea'), p: 'saturn', R: 763.8, gm: 153.9, app: { kind: 0, tex: 'rhea', gam: 2.2 }, imp: 3, c: [0.85, 0.85, 0.85] },
  { id: 'titan', n: N('Titano', 'Titan'), p: 'saturn', R: 2574.7, gm: 8978.1, app: { kind: 7, colA: L(0.74, 0.44, 0.14), colB: L(0.9, 0.62, 0.26), colC: L(0.8, 0.5, 0.2), atm: [0.95, 0.58, 0.2, 0.03, 1.1] }, imp: 2, c: [0.95, 0.65, 0.3] },
  { id: 'hyperion', n: N('Iperione', 'Hyperion'), p: 'saturn', R: 135, axes: [180.1, 133.0, 102.7], gm: 0.37, app: ROCK([0.4, 0.34, 0.28], [0.62, 0.55, 0.47], [0.5, 0.42, 0.35], 1.8, 9), imp: 5, c: [0.8, 0.7, 0.6] },
  { id: 'iapetus', n: N('Giapeto', 'Iapetus'), p: 'saturn', R: 734.5, gm: 120.5, app: { kind: 0, tex: 'iapetus', gam: 1.7 }, imp: 4, c: [0.75, 0.7, 0.65] },
  { id: 'phoebe', n: N('Febe', 'Phoebe'), p: 'saturn', R: 106.5, gm: 0.55, app: ROCK([0.14, 0.13, 0.13], [0.32, 0.3, 0.3], [0.25, 0.24, 0.24], 1.4, 11), imp: 5, c: [0.6, 0.6, 0.6] },
  { id: 'miranda', n: N('Miranda', 'Miranda'), p: 'uranus', R: 235.8, gm: 4.4, app: { kind: 0, tex: 'miranda' }, imp: 4, c: [0.8, 0.82, 0.85] },
  { id: 'ariel', n: N('Ariel', 'Ariel'), p: 'uranus', R: 578.9, gm: 83.5, app: { kind: 0, tex: 'ariel' }, imp: 4, c: [0.85, 0.85, 0.85] },
  { id: 'umbriel', n: N('Umbriel', 'Umbriel'), p: 'uranus', R: 584.7, gm: 85.1, app: { kind: 0, tex: 'umbriel' }, imp: 4, c: [0.55, 0.55, 0.58] },
  { id: 'titania', n: N('Titania', 'Titania'), p: 'uranus', R: 788.9, gm: 228.2, app: { kind: 0, tex: 'titania' }, imp: 4, c: [0.8, 0.78, 0.75] },
  { id: 'oberon', n: N('Oberon', 'Oberon'), p: 'uranus', R: 761.4, gm: 192.4, app: { kind: 0, tex: 'oberon' }, imp: 4, c: [0.72, 0.68, 0.65] },
  { id: 'triton', n: N('Tritone', 'Triton'), p: 'neptune', R: 1353.4, gm: 1427.6, app: { kind: 1, colA: L(0.62, 0.56, 0.54), colB: L(0.92, 0.86, 0.84), colC: L(0.78, 0.6, 0.55), crat: 0.25, seed: 17, atm: [0.8, 0.85, 1.0, 0.004, 0.08] }, imp: 3, c: [0.9, 0.82, 0.8] },
  { id: 'nereid', n: N('Nereide', 'Nereid'), p: 'neptune', R: 170, gm: 2.06, approx: 2, app: ROCK([0.3, 0.3, 0.32], [0.55, 0.55, 0.58], [0.45, 0.45, 0.5], 1.2, 21), imp: 6, c: [0.7, 0.7, 0.75] },
  { id: 'proteus', n: N('Proteo', 'Proteus'), p: 'neptune', R: 210, axes: [218, 208, 201], gm: 2.6, approx: 2, app: ROCK([0.2, 0.2, 0.21], [0.42, 0.42, 0.43], [0.32, 0.32, 0.33], 1.6, 23), imp: 5, c: [0.55, 0.55, 0.55] },
  { id: 'charon', n: N('Caronte', 'Charon'), p: 'pluto', R: 606, gm: 105.9, app: { kind: 0, tex: 'charon' }, imp: 3, c: [0.7, 0.68, 0.66] },
  { id: 'nix', n: N('Notte', 'Nix'), p: 'pluto', R: 18.6, axes: [24.9, 16.6, 15.5], gm: 0.003, approx: 1, app: ROCK([0.5, 0.48, 0.46], [0.8, 0.78, 0.75], [0.65, 0.62, 0.6], 0.8, 25), imp: 6, c: [0.8, 0.78, 0.75] },
  { id: 'hydra', n: N('Idra', 'Hydra'), p: 'pluto', R: 19.2, axes: [25.5, 18.0, 15.5], gm: 0.0032, approx: 1, app: ROCK([0.5, 0.5, 0.5], [0.82, 0.82, 0.82], [0.65, 0.65, 0.65], 0.8, 27), imp: 6, c: [0.85, 0.85, 0.85] },
  { id: 'dysnomia', n: N('Disnomia', 'Dysnomia'), p: 'eris', R: 307, gm: 5.5, approx: 1, app: ROCK([0.14, 0.14, 0.15], [0.3, 0.3, 0.32], [0.22, 0.22, 0.24], 1, 29), imp: 6, c: [0.5, 0.5, 0.55] },
  { id: 'hiiaka', n: N('Hiʻiaka', 'Hiʻiaka'), p: 'haumea', R: 160, gm: 1.2, approx: 1, app: ROCK([0.6, 0.62, 0.65], [0.9, 0.92, 0.95], [0.78, 0.8, 0.84], 0.4, 31), imp: 6, c: [0.9, 0.92, 0.95] },
  { id: 'namaka', n: N('Namaka', 'Namaka'), p: 'haumea', R: 85, gm: 0.12, approx: 1, app: ROCK([0.6, 0.62, 0.65], [0.9, 0.92, 0.95], [0.78, 0.8, 0.84], 0.4, 33), imp: 7, c: [0.9, 0.92, 0.95] },
  { id: 'dimorphos', n: N('Dimorphos', 'Dimorphos'), p: 'didymos', R: 0.0755, axes: [0.0885, 0.087, 0.058], gm: 2.9e-10, app: ROCK([0.25, 0.24, 0.22], [0.5, 0.47, 0.43], [0.4, 0.37, 0.34], 1, 35), imp: 8, c: [0.7, 0.65, 0.6] },
];

// piccoli corpi con orbita eliocentrica: nome, tipo, raggio/semiassi (km), GM, aspetto, importanza, rotazione, colore del marcatore
const SMALL = [
  // pianeti nani
  { id: 'ceres', n: N('Cerere', 'Ceres'), k: 'dwarf', R: 469.7, flat: 0.925, gm: 62.63, app: ROCK([0.13, 0.125, 0.12], [0.3, 0.29, 0.28], [0.22, 0.21, 0.2], 1.2, 41), imp: 3, rot: { period: 9.074 / 24, ra: 291.4, dec: 66.8 }, c: [0.75, 0.72, 0.68] },
  { id: 'haumea', n: N('Haumea', 'Haumea'), k: 'dwarf', R: 798, axes: [1161, 852, 513], gm: 267.4, app: ROCK([0.62, 0.64, 0.68], [0.9, 0.92, 0.95], [0.8, 0.82, 0.86], 0.15, 43), imp: 3, rot: { period: 3.9155 / 24, ra: 283, dec: 13 }, c: [0.9, 0.92, 0.98] },
  { id: 'makemake', n: N('Makemake', 'Makemake'), k: 'dwarf', R: 715, gm: 206.9, app: ROCK([0.36, 0.2, 0.12], [0.66, 0.42, 0.28], [0.52, 0.3, 0.2], 0.4, 45), imp: 3, rot: { period: 22.83 / 24, ...ECL_POLE }, c: [0.8, 0.5, 0.35] },
  { id: 'eris', n: N('Eris', 'Eris'), k: 'dwarf', R: 1163, gm: 1108, app: ROCK([0.62, 0.62, 0.64], [0.88, 0.88, 0.9], [0.76, 0.76, 0.8], 0.3, 47), imp: 3, rot: { period: 15.8 / 24, ...ECL_POLE }, c: [0.9, 0.9, 0.95] },
  { id: 'sedna', n: N('Sedna', 'Sedna'), k: 'dwarf', R: 497, gm: 0, app: ROCK([0.34, 0.08, 0.04], [0.62, 0.2, 0.1], [0.48, 0.14, 0.07], 0.5, 49), imp: 4, rot: { period: 10.3 / 24, ...ECL_POLE }, c: [0.9, 0.3, 0.2] },
  { id: 'gonggong', n: N('Gonggong', 'Gonggong'), k: 'dwarf', R: 615, gm: 116.8, app: ROCK([0.32, 0.16, 0.1], [0.6, 0.34, 0.22], [0.46, 0.25, 0.16], 0.6, 51), imp: 4, rot: { period: 22.4 / 24, ...ECL_POLE }, c: [0.8, 0.45, 0.3] },
  { id: 'quaoar', n: N('Quaoar', 'Quaoar'), k: 'dwarf', R: 555, gm: 80, app: ROCK([0.3, 0.16, 0.1], [0.58, 0.34, 0.22], [0.44, 0.25, 0.16], 0.6, 53), imp: 4, rot: { period: 17.7 / 24, ...ECL_POLE }, c: [0.75, 0.45, 0.3] },
  { id: 'orcus', n: N('Orco', 'Orcus'), k: 'dwarf', R: 458, gm: 42, app: ROCK([0.24, 0.24, 0.26], [0.45, 0.45, 0.5], [0.34, 0.34, 0.4], 0.8, 55), imp: 4, rot: { period: 10.5 / 24, ...ECL_POLE }, c: [0.6, 0.6, 0.7] },
  // asteroidi e altri piccoli
  { id: 'vesta', n: N('Vesta', 'Vesta'), k: 'asteroid', R: 262.7, axes: [286.3, 278.6, 223.2], gm: 17.29, app: ROCK([0.2, 0.19, 0.18], [0.48, 0.46, 0.43], [0.35, 0.33, 0.31], 1.4, 61), imp: 4, rot: { period: 5.342 / 24, ra: 309.0, dec: 42.2 }, c: [0.75, 0.72, 0.68] },
  { id: 'pallas', n: N('Pallade', 'Pallas'), k: 'asteroid', R: 256, axes: [275, 258, 238], gm: 13.6, app: ROCK([0.2, 0.2, 0.22], [0.42, 0.42, 0.46], [0.3, 0.3, 0.34], 1.3, 63), imp: 5, rot: { period: 7.813 / 24, ra: 33, dec: -3 }, c: [0.7, 0.7, 0.75] },
  { id: 'psyche', n: N('Psiche', 'Psyche'), k: 'asteroid', R: 113, axes: [139, 119, 85.5], gm: 1.5, app: ROCK([0.22, 0.22, 0.24], [0.5, 0.5, 0.54], [0.36, 0.36, 0.4], 1.2, 65), imp: 5, rot: { period: 4.196 / 24, ra: 32, dec: -7 }, c: [0.75, 0.75, 0.8] },
  { id: 'eros', n: N('Eros', 'Eros'), k: 'asteroid', R: 8.4, axes: [17.2, 5.6, 5.6], gm: 4.46e-4, app: ROCK([0.3, 0.25, 0.2], [0.58, 0.5, 0.4], [0.45, 0.38, 0.3], 1.6, 67), imp: 5, rot: { period: 5.27 / 24, ra: 11.4, dec: 17.2 }, c: [0.85, 0.7, 0.5] },
  { id: 'bennu', n: N('Bennu', 'Bennu'), k: 'asteroid', R: 0.246, gm: 4.9e-9, app: ROCK([0.05, 0.05, 0.05], [0.14, 0.14, 0.14], [0.1, 0.1, 0.1], 2, 69), imp: 6, rot: { period: 4.296 / 24, ra: 86.6, dec: -65.1 }, c: [0.6, 0.6, 0.6] },
  { id: 'ryugu', n: N('Ryugu', 'Ryugu'), k: 'asteroid', R: 0.45, gm: 3e-8, app: ROCK([0.05, 0.05, 0.05], [0.13, 0.13, 0.13], [0.09, 0.09, 0.09], 2, 71), imp: 6, rot: { period: 7.63 / 24, ra: 96.4, dec: -66.4 }, c: [0.6, 0.6, 0.6] },
  { id: 'apophis', n: N('Apophis', 'Apophis'), k: 'asteroid', R: 0.17, gm: 3.6e-9, app: ROCK([0.2, 0.19, 0.18], [0.4, 0.38, 0.35], [0.3, 0.28, 0.26], 1, 73), imp: 6, rot: { period: 30.4, ...ECL_POLE }, c: [0.8, 0.7, 0.6] },
  { id: 'didymos', n: N('Didymos', 'Didymos'), k: 'asteroid', R: 0.39, gm: 3.5e-8, app: ROCK([0.22, 0.21, 0.2], [0.45, 0.43, 0.4], [0.34, 0.32, 0.3], 1, 75), imp: 6, rot: { period: 2.26 / 24, ra: 310, dec: -84 }, c: [0.8, 0.75, 0.7] },
  { id: 'arrokoth', n: N('Arrokoth', 'Arrokoth'), k: 'asteroid', R: 8.5, axes: [17.9, 9.95, 7.45], gm: 0, app: ROCK([0.3, 0.13, 0.08], [0.6, 0.3, 0.18], [0.46, 0.2, 0.12], 0.15, 77), imp: 5, rot: { period: 15.92 / 24, ra: 317.5, dec: -24.9 }, c: [0.85, 0.4, 0.3] },
  { id: 'chariklo', n: N('Cariclo', 'Chariklo'), k: 'asteroid', R: 125, gm: 0, app: ROCK([0.08, 0.08, 0.09], [0.2, 0.2, 0.22], [0.14, 0.14, 0.16], 1, 79), imp: 6, rot: { period: 7.004 / 24, ...ECL_POLE }, c: [0.55, 0.55, 0.6] },
  // comete: il nucleo è molto scuro; la chioma e la coda sono disegnate a parte
  { id: 'halley', n: N('Cometa di Halley', "Halley's Comet"), k: 'comet', R: 5.5, axes: [7.65, 4.65, 3.6], gm: 0, app: ROCK([0.04, 0.04, 0.04], [0.1, 0.1, 0.1], [0.07, 0.07, 0.07], 1.2, 81), imp: 4, rot: { period: 2.2, ...ECL_POLE }, c: [0.6, 0.85, 1.0], tail: 1.0 },
  { id: 'hale-bopp', n: N('Hale-Bopp', 'Hale-Bopp'), k: 'comet', R: 30, gm: 0, app: ROCK([0.04, 0.04, 0.04], [0.1, 0.1, 0.1], [0.07, 0.07, 0.07], 1.2, 83), imp: 4, rot: { period: 0.5, ...ECL_POLE }, c: [0.6, 0.85, 1.0], tail: 2.2 },
  { id: 'encke', n: N('Cometa di Encke', 'Comet Encke'), k: 'comet', R: 2.4, gm: 0, app: ROCK([0.04, 0.04, 0.04], [0.1, 0.1, 0.1], [0.07, 0.07, 0.07], 1.2, 85), imp: 5, rot: { period: 0.45, ...ECL_POLE }, c: [0.6, 0.85, 1.0], tail: 0.5 },
  { id: '67p', n: N('67P/Čuryumov–Gerasimenko', '67P/Churyumov–Gerasimenko'), k: 'comet', R: 1.65, axes: [2.4, 1.6, 1.2], gm: 6.67e-7, app: ROCK([0.04, 0.04, 0.04], [0.11, 0.11, 0.11], [0.07, 0.07, 0.07], 1.4, 87), imp: 4, rot: { period: 0.5, ra: 69.3, dec: 64.1 }, c: [0.6, 0.85, 1.0], tail: 0.6 },
  { id: 'neowise', n: N('NEOWISE', 'NEOWISE'), k: 'comet', R: 2.5, gm: 0, app: ROCK([0.04, 0.04, 0.04], [0.1, 0.1, 0.1], [0.07, 0.07, 0.07], 1.2, 89), imp: 5, rot: { period: 0.3, ...ECL_POLE }, c: [0.6, 0.85, 1.0], tail: 1.2 },
  { id: 'tsuchinshan-atlas', n: N('Tsuchinshan–ATLAS', 'Tsuchinshan–ATLAS'), k: 'comet', R: 1.0, gm: 0, app: ROCK([0.04, 0.04, 0.04], [0.1, 0.1, 0.1], [0.07, 0.07, 0.07], 1.2, 91), imp: 5, rot: { period: 0.3, ...ECL_POLE }, c: [0.6, 0.85, 1.0], tail: 1.4 },
  // visitatori interstellari
  { id: 'oumuamua', n: N('ʻOumuamua', 'ʻOumuamua'), k: 'interstellar', R: 0.1, axes: [0.4, 0.05, 0.05], gm: 0, app: ROCK([0.22, 0.1, 0.07], [0.45, 0.24, 0.16], [0.34, 0.17, 0.11], 0.5, 93), imp: 4, rot: { period: 7.3 / 24, ...ECL_POLE }, c: [1.0, 0.55, 0.4] },
  { id: 'borisov', n: N('Borisov', 'Borisov'), k: 'interstellar', R: 0.2, gm: 0, app: ROCK([0.04, 0.04, 0.04], [0.1, 0.1, 0.1], [0.07, 0.07, 0.07], 1, 95), imp: 4, rot: { period: 0.3, ...ECL_POLE }, c: [0.6, 0.85, 1.0], tail: 0.6 },
  { id: 'atlas3i', n: N('3I/ATLAS', '3I/ATLAS'), k: 'interstellar', R: 1.5, gm: 0, app: ROCK([0.04, 0.04, 0.04], [0.1, 0.1, 0.1], [0.07, 0.07, 0.07], 1, 97), imp: 4, rot: { period: 0.3, ...ECL_POLE }, c: [0.6, 0.85, 1.0], tail: 1.0 },
];

// sonde: tabella di stato (traj) oppure elementi (el). activeFrom/To: giorni giuliani; launch: data del lancio (UTC), da mostrare nella scheda
const PROBES = [
  { id: 'voyager1', n: N('Voyager 1', 'Voyager 1'), from: 2443392.5, launch: '1977-09-05', c: [0.45, 1.0, 0.7], imp: 3 },
  { id: 'voyager2', n: N('Voyager 2', 'Voyager 2'), from: 2443376.5, launch: '1977-08-20', c: [0.45, 1.0, 0.7], imp: 3 },
  { id: 'pioneer10', n: N('Pioneer 10', 'Pioneer 10'), from: 2441379.5, launch: '1972-03-03', c: [0.45, 1.0, 0.7], imp: 4 },
  { id: 'pioneer11', n: N('Pioneer 11', 'Pioneer 11'), from: 2441778.5, launch: '1973-04-06', c: [0.45, 1.0, 0.7], imp: 4 },
  { id: 'newhorizons', n: N('New Horizons', 'New Horizons'), from: 2453754.5, launch: '2006-01-19', c: [0.45, 1.0, 0.7], imp: 3 },
  { id: 'parker', n: N('Parker Solar Probe', 'Parker Solar Probe'), from: 2458342.5, launch: '2018-08-12', c: [0.45, 1.0, 0.7], imp: 4 },
  { id: 'jwst', n: N('Telescopio James Webb', 'James Webb Space Telescope'), from: 2459574.5, launch: '2021-12-25', c: [0.45, 1.0, 0.7], imp: 3 },
  { id: 'europaclipper', n: N('Europa Clipper', 'Europa Clipper'), from: 2460597.5, launch: '2024-10-14', c: [0.45, 1.0, 0.7], imp: 4 },
  { id: 'juice', n: N('Juice', 'Juice'), from: 2460048.5, launch: '2023-04-14', c: [0.45, 1.0, 0.7], imp: 4 },
];

// Costruisce le specifiche dei corpi da aggiungere al mondo di base.
export function buildSolarSpecs(solar) {
  const out = [];
  const moonsEl = (solar && solar.moons) || {};
  const smallEl = (solar && solar.small) || {};
  const probesEl = (solar && solar.probes) || {};

  // pianeti nani e piccoli corpi prima delle lune che li hanno come genitori
  for (const s of SMALL) {
    const rec = smallEl[s.id];
    if (!rec || !rec.el) continue;
    const spec = {
      id: s.id, kind: s.k === 'dwarf' ? 'dwarf' : s.k, name: s.n, R: s.R, flat: s.flat, axes: s.axes, gm: s.gm || 0, parent: 'sun', el: rec.el,
      rot: s.rot, importance: s.imp, color: s.c, app: s.app, comet: s.tail ? { tail: s.tail } : undefined, sbdb: rec,
    };
    out.push(spec);
  }
  for (const m of MOONS) {
    const el = moonsEl[m.id];
    if (!el) continue;
    out.push({
      id: m.id, kind: 'moon', name: m.n, R: m.R, axes: m.axes, gm: m.gm, approx: m.approx, parent: m.p, el, rot: { sync: true }, importance: m.imp, color: m.c, app: m.app,
    });
  }
  for (const p of PROBES) {
    const t = probesEl[p.id];
    if (!t) continue;
    const spec = { id: p.id, kind: 'probe', name: p.n, R: 0.004, parent: 'sun', importance: p.imp, color: p.c, activeFrom: p.from, launch: p.launch, app: { kind: 1, colA: [0.5, 0.5, 0.5], colB: [0.8, 0.8, 0.8], colC: [0.6, 0.6, 0.6], crat: 0, seed: 1 } };
    if (t.jd) spec.traj = { jd: t.jd, p: t.p, v: t.v };
    else if (t.el) spec.el = t.el;
    else continue;
    out.push(spec);
  }
  // la Stazione Spaziale Internazionale: orbita attorno alla Terra, descritta con elementi kepleriani (periodo 92,9 min, 51,64°, quota ≈ 420 km)
  out.push({
    id: 'iss', kind: 'probe', name: N('Stazione Spaziale Internazionale', 'International Space Station'), R: 0.055, tipo: N('Stazione spaziale', 'Space station'), aliases: ['Stazione spaziale', 'Stazione orbitante', 'Space station', 'Zarja', 'Zarya'], parent: 'earth', importance: 4, color: [0.45, 1.0, 0.7], activeFrom: 2451137.5,
    el: { a: 6378.137 + 420, e: 0.0005, i: 51.64, node: 120, peri: 60, M0: 0, epoch: 2461373.5, frame: 'eq' }, rot: { lvlh: true }, app: { kind: 1, colA: [0.5, 0.5, 0.5], colB: [0.8, 0.8, 0.8], colC: [0.6, 0.6, 0.6], crat: 0, seed: 1 },
  });
  return out;
}

export const SOLAR_LISTS = { MOONS, SMALL, PROBES };
