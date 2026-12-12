// I sistemi del laboratorio delle orbite. Dati veri (periodi, semiassi, eccentricità, masse); le fasi iniziali sono scelte per la scena.
// Unità della simulazione: G = 1, lunghezze in «unità» del sistema, tempo tale che a r = 1 attorno a massa 1 un giro duri 2π.
// `time.k` e `len.k` riportano tempo e lunghezza a unità vere (giorni o anni; milioni di km o UA).
import { fromElements } from './orbit.js';

const S = (it, en) => ({ it, en });
const TAU = Math.PI * 2;
const yr = 1 / TAU;          // un anno in unità di simulazione, con masse solari e UA

// la posizione e la velocità di un corpo in un sistema doppio, attorno al baricentro
function doppia(m1, m2, a, e, w, M0) {
  const s = fromElements(m1 + m2, a, e, w, M0, 1), M = m1 + m2;
  return [{ x: -s.x * m2 / M, y: -s.y * m2 / M, vx: -s.vx * m2 / M, vy: -s.vy * m2 / M }, { x: s.x * m1 / M, y: s.y * m1 / M, vx: s.vx * m1 / M, vy: s.vy * m1 / M }];
}

// periodi veri (giorni) → raggi in unità di simulazione, con la terza legge di Keplero (r ∝ T^(2/3)) rispetto al primo corpo
const raggi = (T) => T.map((t) => Math.pow(t / T[0], 2 / 3));

const TRAPPIST_T = [1.510826, 2.421937, 4.049219, 6.101013, 9.207540, 12.352446, 18.772866];
const TRAPPIST_R = raggi(TRAPPIST_T);

export const PRESETS = [
  { id: 'solare', hue: 205, icon: 'sun',
    name: S('Sistema solare interno', 'Inner Solar System'), short: S('Sistema solare', 'Solar System'),
    blurb: S('I quattro pianeti rocciosi, ognuno con la sua nota: più è vicino al Sole, più gira in fretta e più la nota è acuta.', 'The four rocky planets, each with its own note: the closer to the Sun, the faster it moves and the higher the note.'),
    view: 1.75, rmin: 0.16, pace: 3.4, rhythm: 4, trigger: 'angle', time: { k: yr, unit: 'y' }, len: { k: 1, unit: 'AU' }, Mc: 1,
    bodies: [
      { id: 'sun', star: true, m: 1, hue: 42, r: 11, name: S('Sole', 'Sun') },
      { id: 'mercury', m: 1.66e-7, hue: 28, sat: 8, r: 3.2, name: S('Mercurio', 'Mercury'), orbit: { a: 0.387, e: 0.2056, w: 1.3, M0: 0.4 } },
      { id: 'venus', m: 2.45e-6, hue: 48, sat: 60, r: 4.6, name: S('Venere', 'Venus'), orbit: { a: 0.723, e: 0.0068, w: 2.3, M0: 2.2 } },
      { id: 'earth', m: 3.0e-6, hue: 210, sat: 78, r: 4.9, name: S('Terra', 'Earth'), orbit: { a: 1, e: 0.0167, w: 1.8, M0: 4.3 } },
      { id: 'mars', m: 3.2e-7, hue: 14, sat: 78, r: 3.8, name: S('Marte', 'Mars'), orbit: { a: 1.524, e: 0.0934, w: 5.8, M0: 1.1 } },
    ] },
  { id: 'giove', hue: 35, icon: 'orbit',
    name: S('Le lune di Giove in risonanza', 'Jupiter’s resonant moons'), short: S('Lune di Giove', 'Jupiter’s moons'),
    blurb: S('Per ogni giro di Ganimede, Europa ne compie due e Io quattro: la risonanza di Laplace. Sono tre note a distanza di ottava, un accordo che non si può stonare.', 'For every turn of Ganymede, Europa makes two and Io four: the Laplace resonance. Three notes an octave apart, a chord that cannot go out of tune.'),
    view: 3.0, rmin: 0.2, pace: 2.6, rhythm: 4, trigger: 'angle', time: { k: 1.769138 / TAU, unit: 'd' }, len: { k: 421.7, unit: 'thousand km' }, Mc: 1,
    bodies: [
      { id: 'jupiter', star: true, glow: false, m: 1, hue: 30, sat: 55, r: 11, name: S('Giove', 'Jupiter') },
      { id: 'io', m: 4.7e-5, hue: 52, sat: 85, r: 4.2, name: S('Io', 'Io'), orbit: { a: 1, e: 0, w: 0, M0: 0.2 } },
      { id: 'europa', m: 2.5e-5, hue: 190, sat: 40, r: 4.0, name: S('Europa', 'Europa'), orbit: { a: Math.pow(3.551181 / 1.769138, 2 / 3), e: 0, w: 0, M0: 2.8 } },
      { id: 'ganymede', m: 7.8e-5, hue: 28, sat: 30, r: 5.2, name: S('Ganimede', 'Ganymede'), orbit: { a: Math.pow(7.154553 / 1.769138, 2 / 3), e: 0, w: 0, M0: 4.9 } },
    ] },
  { id: 'trappist', hue: 330, icon: 'star',
    name: S('TRAPPIST-1: sette note', 'TRAPPIST-1: seven notes'), short: S('TRAPPIST-1', 'TRAPPIST-1'),
    blurb: S('Sette pianeti attorno a una piccola stella rossa, a 40 anni luce. I periodi stanno in rapporti semplici (8:5, 5:3, 3:2, 3:2, 4:3, 3:2): una catena di risonanze, e le note fanno intervalli puri.', 'Seven planets around a small red star 40 light-years away. The periods sit in simple ratios (8:5, 5:3, 3:2, 3:2, 4:3, 3:2): a chain of resonances, and the notes make pure intervals.'),
    view: 5.9, rmin: 0.45, pace: 1.7, rhythm: 1, tol: 0.015, trigger: 'angle', time: { k: 1.510826 / TAU, unit: 'd' }, len: { k: 0.01154, unit: 'AU' }, Mc: 1,
    bodies: [
      { id: 'star', star: true, m: 1, hue: 8, sat: 85, r: 8, name: S('TRAPPIST-1', 'TRAPPIST-1') },
      ...['b', 'c', 'd', 'e', 'f', 'g', 'h'].map((n, i) => ({ id: n, m: 3e-5, hue: [350, 22, 48, 142, 186, 222, 280][i], sat: 72, r: 3.6, name: S('TRAPPIST-1 ' + n, 'TRAPPIST-1 ' + n), orbit: { a: TRAPPIST_R[i], e: 0, w: 0, M0: i * 0.9 + 0.3 } })),
    ] },
  { id: 'plutone', hue: 215, icon: 'compass',
    name: S('Nettuno e Plutone', 'Neptune and Pluto'), short: S('Nettuno e Plutone', 'Neptune & Pluto'),
    blurb: S('Ogni tre giri di Nettuno, Plutone ne compie due: una risonanza 3:2, come una quinta. Disegnate così le orbite sembrano incrociarsi, ma la risonanza li tiene sempre lontani.', 'For every three turns of Neptune, Pluto makes two: a 3:2 resonance, like a fifth. Drawn like this the orbits seem to cross, but the resonance keeps them far apart.'),
    view: 1.85, rmin: 0.2, pace: 7.5, rhythm: 12, trigger: 'angle', time: { k: 164.79 * yr, unit: 'y' }, len: { k: 30.07, unit: 'AU' }, Mc: 1,
    bodies: [
      { id: 'sun', star: true, m: 1, hue: 42, r: 8, name: S('Sole', 'Sun') },
      { id: 'neptune', m: 5.15e-5, hue: 218, sat: 82, r: 5, name: S('Nettuno', 'Neptune'), orbit: { a: 1, e: 0.009, w: 0, M0: 4.712 } },
      { id: 'pluto', m: 6.6e-9, hue: 28, sat: 24, r: 3.4, name: S('Plutone', 'Pluto'), orbit: { a: 39.48 / 30.07, e: 0.2488, w: 0, M0: 0 } },
    ] },
  { id: 'cometa', hue: 175, icon: 'sparkle',
    name: S('Una cometa e la Terra', 'A comet and the Earth'), short: S('Una cometa', 'A comet'),
    blurb: S('La cometa di Encke, la più veloce a tornare, su un’orbita molto allungata: corre vicino al Sole e rallenta lontano (seconda legge di Keplero). Senti il ritmo che accelera.', 'Comet Encke, the quickest to return, on a very stretched orbit: it races near the Sun and slows down far away (Kepler’s second law). Hear the rhythm speed up.'),
    view: 4.4, rmin: 0.12, pace: 11, rhythm: 12, trigger: 'angle', time: { k: yr, unit: 'y' }, len: { k: 1, unit: 'AU' }, Mc: 1,
    bodies: [
      { id: 'sun', star: true, m: 1, hue: 42, r: 8, name: S('Sole', 'Sun') },
      { id: 'earth', m: 3.0e-6, hue: 210, sat: 78, r: 4.2, name: S('Terra', 'Earth'), orbit: { a: 1, e: 0.0167, w: 1.8, M0: 1.2 } },
      { id: 'encke', comet: true, m: 1e-14, hue: 170, sat: 65, r: 3.2, name: S('Cometa di Encke', 'Comet Encke'), orbit: { a: 2.217, e: 0.848, w: 3.7, M0: 5.4 } },
    ] },
  { id: 'doppia', hue: 18, icon: 'eclipse',
    name: S('Due stelle e un pianeta', 'Two stars and a planet'), short: S('Due soli', 'Two suns'),
    blurb: S('Come Kepler-16, scoperto nel 2011: un pianeta che gira attorno a due stelle. Con due soli la gravità si mescola, e l’orbita non è più un’ellisse perfetta. Prova a spostare il pianeta.', 'Like Kepler-16, discovered in 2011: a planet orbiting two stars. With two suns gravity blends, and the orbit is no longer a perfect ellipse. Try moving the planet.'),
    view: 0.95, rmin: 0.06, pace: 8.5, rhythm: 4, trigger: 'angle', time: { k: yr, unit: 'y' }, len: { k: 1, unit: 'AU' }, Mc: 0.892,
    bodies: [
      { id: 'a', star: true, m: 0.6897, hue: 38, sat: 90, r: 9, name: S('Kepler-16 A', 'Kepler-16 A'), state: doppia(0.6897, 0.2026, 0.2243, 0.159, 0.4, 0)[0] },
      { id: 'b', star: true, m: 0.2026, hue: 8, sat: 85, r: 6, name: S('Kepler-16 B', 'Kepler-16 B'), state: doppia(0.6897, 0.2026, 0.2243, 0.159, 0.4, 0)[1] },
      { id: 'p', m: 3.2e-4, hue: 205, sat: 70, r: 4.6, name: S('Kepler-16 b', 'Kepler-16 b'), orbit: { a: 0.7048, e: 0.007, w: 0, M0: 2.0 } },
    ] },
  { id: 'otto', hue: 285, icon: 'wave',
    name: S('La figura a otto', 'The figure eight'), short: S('Figura a otto', 'Figure eight'),
    blurb: S('Tre masse uguali che si inseguono lungo un otto: scoperta al computer da Cris Moore nel 1993 e dimostrata nel 2000 da Chenciner e Montgomery. È rarissima: sposta un corpo e la danza si rompe.', 'Three equal masses chasing each other along a figure eight: found by computer by Cris Moore in 1993 and proved in 2000 by Chenciner and Montgomery. It is very rare: move one body and the dance breaks.'),
    view: 1.55, rmin: 0.05, pace: 4.2, rhythm: 1, trigger: 'axis', fixed: [0, 2, 3], time: null, len: null, Mc: 0, heavy: false,
    bodies: [
      { id: 'o1', play: true, m: 1, hue: 20, sat: 85, r: 5.5, name: S('Corpo 1', 'Body 1'), state: { x: 0.97000436, y: -0.24308753, vx: 0.466203685, vy: 0.43236573 } },
      { id: 'o2', play: true, m: 1, hue: 190, sat: 80, r: 5.5, name: S('Corpo 2', 'Body 2'), state: { x: 0, y: 0, vx: -0.93240737, vy: -0.86473146 } },
      { id: 'o3', play: true, m: 1, hue: 300, sat: 70, r: 5.5, name: S('Corpo 3', 'Body 3'), state: { x: -0.97000436, y: 0.24308753, vx: 0.466203685, vy: 0.43236573 } },
    ] },
  { id: 'libero', hue: 150, icon: 'plus',
    name: S('Il tuo sistema', 'Your own system'), short: S('Il tuo sistema', 'Your own'),
    blurb: S('Una stella e un pianeta. Aggiungine altri, spostali, lanciali, e cerca le risonanze: due orbite il cui rapporto è 2:1 suonano un’ottava.', 'One star and one planet. Add more, move them, launch them, and look for resonances: two orbits with a 2:1 ratio sound an octave.'),
    view: 4.2, rmin: 0.2, pace: 4.2, rhythm: 4, trigger: 'angle', time: { k: yr, unit: 'y' }, len: { k: 1, unit: 'AU' }, Mc: 1,
    bodies: [
      { id: 'sun', star: true, m: 1, hue: 42, r: 10, name: S('Stella', 'Star') },
      { id: 'p1', m: 3.0e-6, hue: 205, sat: 78, r: 4.6, name: S('Pianeta 1', 'Planet 1'), orbit: { a: 1, e: 0, w: 0, M0: 0 } },
    ] },
];
export const byId = (id) => PRESETS.find((p) => p.id === id) || PRESETS[0];

// colori di scorta per i pianeti aggiunti dall'utente
export const HUES = [205, 18, 142, 285, 48, 330, 186, 100];
export const PLANET_MASS = 3.0e-6;
