// Il Sole nel tempo — un modello semplice della vita del Sole e della sorte dei suoi pianeti. Modulo puro (nessun accesso al browser):
// si prova anche da Node (tools/kosmico/prova-sole.mjs).
//
// I numeri vengono dai modelli classici di evoluzione solare (Sackmann, Boothroyd e Kraemer 1993; Schröder e Smith 2008), arrotondati e collegati
// fra pochi punti fermi: servono a far vedere la forma della storia, non a sostituire un calcolo di struttura stellare.
// Il tempo è in miliardi di anni da oggi (negativo = passato). La posizione `u` del cursore (0…1) corre su tutta la vita ma non è un tempo
// lineare: ogni fase ha il suo tratto, così anche le più brevi (il lampo dell'elio, la nebulosa) si possono guardare.

const S = (it, en) => ({ it, en });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, s) => a + (b - a) * s;
const ss = (a, b, x) => { const s = clamp((x - a) / (b - a), 0, 1); return s * s * (3 - 2 * s); };
const ln = Math.log, ex = Math.exp;

export const AU_R = 0.00465047;          // il raggio del Sole (695.700 km) in UA
export const T_SUN = 5772;               // temperatura efficace del Sole (K)
export const R_WD = 0.0125;              // raggio di una nana bianca di 0,54 masse solari: circa 8.700 km, in raggi solari
export const R_EARTH = 0.009168;         // raggio della Terra in raggi solari
export const T0 = -4.57;                 // quando la fusione dell'idrogeno comincia (Gyr da oggi)
export const T_TAMS = 5.4;               // quando finisce l'idrogeno nel nucleo
export const T_TIP = 7.59;               // la punta del ramo delle giganti rosse: il Sole è al massimo del raggio
export const M_RGB_LOSS = 0.332;         // massa persa salendo il ramo delle giganti rosse (Schröder e Smith 2008)
export const M_WD = 0.54;                // la massa finale

export const PHASES = [
  { id: 'ms', u0: 0.00, u1: 0.44 },     // sequenza principale
  { id: 'sub', u0: 0.44, u1: 0.50 },    // sottogigante
  { id: 'rgb', u0: 0.50, u1: 0.62 },    // gigante rossa
  { id: 'hb', u0: 0.62, u1: 0.69 },     // lampo dell'elio e ramo orizzontale
  { id: 'agb', u0: 0.69, u1: 0.76 },    // gigante pulsante (ramo asintotico)
  { id: 'pn', u0: 0.76, u1: 0.84 },     // nebulosa planetaria
  { id: 'wd', u0: 0.84, u1: 1.00 },     // nana bianca
];
export const U_NOW = PHASES[0].u1 * (0 - T0) / (T_TAMS - T0);
export function phaseOf(u) { u = clamp(u, 0, 1); for (const p of PHASES) if (u < p.u1) return p.id; return 'wd'; }
export function phaseInfo(id) { return PHASES.find((p) => p.id === id); }

// (tempo, raggio R☉, luminosità L☉) fino alla punta delle giganti rosse; interpolati in scala logaritmica
const TAB = [
  [-4.57, 0.89, 0.70], [-3.57, 0.91, 0.76], [-2.57, 0.94, 0.82], [-1.57, 0.96, 0.88], [-0.57, 0.99, 0.95],
  [0, 1.00, 1.00], [1, 1.04, 1.10], [2, 1.09, 1.21], [3, 1.15, 1.36], [4, 1.22, 1.55], [5, 1.35, 1.82], [5.4, 1.55, 2.2],
  [6.2, 2.1, 2.9], [6.9, 2.8, 4.0],
  [7.2, 7, 22], [7.4, 16, 95], [7.5, 40, 380], [7.56, 100, 1400], [7.59, 256, 2730],
];
const I_RGB = TAB.findIndex((r) => r[0] === 6.9);
const T_RGB0 = TAB[I_RGB][0], LN_R0 = ln(TAB[I_RGB][1]), LN_RTIP = ln(TAB[TAB.length - 1][1]);
function tab(t) {
  if (t <= TAB[0][0]) return { R: TAB[0][1], L: TAB[0][2] };
  for (let i = 1; i < TAB.length; i++) {
    if (t <= TAB[i][0]) { const a = TAB[i - 1], b = TAB[i], s = (t - a[0]) / (b[0] - a[0]); return { R: ex(lerp(ln(a[1]), ln(b[1]), s)), L: ex(lerp(ln(a[2]), ln(b[2]), s)) }; }
  }
  const z = TAB[TAB.length - 1]; return { R: z[1], L: z[2] };
}
// sul ramo delle giganti rosse il cursore segue il logaritmo del raggio (così la salita si vede tutta); il tempo se ne ricava dalla tabella
function rgbT(lnR) {
  for (let i = I_RGB + 1; i < TAB.length; i++) {
    const a = TAB[i - 1], b = TAB[i];
    if (lnR <= ln(b[1]) + 1e-12) { const s = (lnR - ln(a[1])) / (ln(b[1]) - ln(a[1])); return lerp(a[0], b[0], s); }
  }
  return T_TIP;
}
// nane bianche: (log10 degli anni dalla nascita della nebulosa, luminosità L☉), interpolate in log-log
const WD_TAB = [[4.48, 15], [5, 5], [6, 0.4], [7, 0.02], [8, 2e-3], [9, 3e-4], [10, 3.6e-5]];
function wdL(logy) {
  for (let i = 1; i < WD_TAB.length; i++) if (logy <= WD_TAB[i][0]) { const a = WD_TAB[i - 1], b = WD_TAB[i], s = (logy - a[0]) / (b[0] - a[0]); return ex(lerp(ln(a[1]), ln(b[1]), s)); }
  return WD_TAB[WD_TAB.length - 1][1];
}
export const tempOf = (R, L) => T_SUN * Math.pow(L / (R * R), 0.25);
export const rAU = (R) => R * AU_R;

// lo stato del Sole nel punto `u` del cursore
export function at(u) {
  u = clamp(u, 0, 1);
  const ph = phaseOf(u), p = phaseInfo(ph), s = (u - p.u0) / (p.u1 - p.u0);
  let t, R, L, M = 1, T, y = 0, neb = 0;
  if (ph === 'ms') { t = lerp(T0, T_TAMS, s); ({ R, L } = tab(t)); }
  else if (ph === 'sub') { t = lerp(T_TAMS, T_RGB0, s); ({ R, L } = tab(t)); }
  else if (ph === 'rgb') { t = rgbT(lerp(LN_R0, LN_RTIP, s)); ({ R, L } = tab(t)); M = 1 - M_RGB_LOSS * s * s * s; }
  else if (ph === 'hb') {
    // i primi tratti sono il lampo: in un attimo il raggio crolla da 256 a 11 R☉
    if (s < 0.1) { const f = s / 0.1; R = ex(lerp(ln(256), ln(11), f)); L = ex(lerp(ln(2730), ln(44), f)); t = T_TIP + 0.0001 * f; M = 1 - M_RGB_LOSS; }
    else { const g = (s - 0.1) / 0.9; R = ex(lerp(ln(11), ln(13), g)); L = ex(lerp(ln(44), ln(55), g)); t = T_TIP + 0.0001 + 0.1299 * g; M = 1 - M_RGB_LOSS - 0.028 * g; }
  } else if (ph === 'agb') {
    R = ex(lerp(ln(13), ln(180), Math.pow(s, 1.8))); L = ex(lerp(ln(55), ln(3500), Math.pow(s, 1.5)));
    t = T_TIP + 0.13 + 0.02 * s; M = 0.64 - 0.09 * s * s;
  } else if (ph === 'pn') {
    y = 30000 * s; t = T_TIP + 0.15 + y / 1e9; M = M_WD;
    T = ex(lerp(ln(3300), ln(110000), ss(0, 0.7, s)));
    L = s < 0.55 ? 3500 : 3500 * ex(lerp(0, ln(30 / 3500), (s - 0.55) / 0.45));
    R = Math.sqrt(L) * Math.pow(T_SUN / T, 2);
    neb = 8.34e-5 * y;                          // anni luce: 25 km/s per y anni
  } else {
    const logy = lerp(4.48, 10, s); y = Math.pow(10, logy); t = T_TIP + 0.15 + y / 1e9; M = M_WD;
    L = wdL(logy); R = R_WD; neb = 8.34e-5 * Math.min(y, 1e5);
  }
  if (T === undefined) T = tempOf(R, L);
  return { u, ph, s, t, R, L, T, M, y, neb, rAU: rAU(R) };
}
// il cursore per un dato tempo (solo per ciò che va dall'accensione alla fine dell'idrogeno)
export const uOfT = (t) => PHASES[0].u1 * clamp((t - T0) / (T_TAMS - T0), 0, 1);

// la zona abitabile (acqua liquida in superficie per un pianeta come la Terra), in UA: Kopparapu e colleghi 2013, stime prudenti
export function hz(L) { return { inner: Math.sqrt(L / 1.107), outer: Math.sqrt(L / 0.356) }; }

export const PLANETS = [
  { id: 'mercury', a: 0.387, px: 2.3, hue: 28, sat: 12, lum: 64, name: S('Mercurio', 'Mercury') },
  { id: 'venus', a: 0.723, px: 3.4, hue: 46, sat: 70, lum: 76, name: S('Venere', 'Venus') },
  { id: 'earth', a: 1.0, px: 3.6, hue: 208, sat: 82, lum: 62, tide: 1.3, maybe: true, name: S('Terra', 'Earth') },
  { id: 'mars', a: 1.524, px: 2.8, hue: 12, sat: 72, lum: 56, name: S('Marte', 'Mars') },
  { id: 'jupiter', a: 5.203, px: 6.2, hue: 32, sat: 55, lum: 72, name: S('Giove', 'Jupiter') },
];
export const planetA = (p, st) => p.a / st.M;                                  // allargando l'orbita man mano che il Sole perde massa (a·M = costante)
// quando un pianeta viene inghiottito: il primo punto del cursore in cui il Sole arriva alla sua orbita
// (per la Terra conta anche la marea: la stella la tira dentro prima di toccarla, `tide` è un fattore empirico)
const _swal = new Map();
export function swallowU(p) {
  if (_swal.has(p.id)) return _swal.get(p.id);
  let r = Infinity;
  for (let k = 0; k <= 4000; k++) { const u = k / 4000 * PHASES[4].u1, st = at(u); if (rAU(st.R) * (p.tide || 1) >= planetA(p, st)) { r = u; break; } }
  _swal.set(p.id, r); return r;
}
export const alive = (p, u) => u < swallowU(p);
export const swallowT = (p) => { const u = swallowU(p); return isFinite(u) ? at(u).t : Infinity; };

// ------------------------------------------------------------------------------------------------------------------ testi
export const INFO = {
  ms: {
    name: S('Sequenza principale', 'Main sequence'), short: S('Si accende', 'Switch-on'), hue: 46,
    blurb: S('Per circa dieci miliardi di anni il Sole fa una cosa sola: fonde idrogeno in elio nel nucleo, a quindici milioni di gradi, circa seicento milioni di tonnellate al secondo. La gravità schiaccia, la fusione spinge, e nessuna delle due vince: è l’equilibrio di una stella adulta. Intanto il Sole si scalda piano piano, di circa l’1% ogni cento milioni di anni.',
      'For some ten billion years the Sun does one thing only: it fuses hydrogen into helium in its core, at fifteen million degrees, about six hundred million tonnes every second. Gravity squeezes, fusion pushes, and neither wins: that is the balance of an adult star. Meanwhile the Sun brightens very slowly, by about 1% every hundred million years.'),
    word: S('L’elio prende il nome dal Sole (in greco hélios): fu riconosciuto nella sua luce, nel 1868, prima che qualcuno lo trovasse sulla Terra.',
      'Helium is named after the Sun (Greek hélios): it was first recognised in sunlight, in 1868, before anyone found it on Earth.'),
  },
  sub: {
    name: S('Sottogigante', 'Subgiant'), short: S('Sottogigante', 'Subgiant'), hue: 38,
    blurb: S('Il nucleo ha finito l’idrogeno: ora è una palla di elio inerte, e la fusione continua in un guscio attorno ad esso. Il nucleo si contrae e si scalda, l’involucro si gonfia e si raffredda: il Sole diventa più largo, più rosso e più luminoso. Comincia a lasciare la strada principale.',
      'The core has run out of hydrogen: it is now a ball of inert helium, with fusion carrying on in a shell around it. The core shrinks and heats up while the envelope swells and cools: the Sun grows wider, redder and brighter. It starts to leave the main road.'),
    word: S('Il nome dice dove sta: appena sotto le giganti nel diagramma di Hertzsprung e Russell, il grafico che ordina le stelle per luminosità e colore.',
      'The name says where it sits: just below the giants in the Hertzsprung–Russell diagram, the chart that sorts stars by brightness and colour.'),
  },
  rgb: {
    name: S('Gigante rossa', 'Red giant'), short: S('Gigante rossa', 'Red giant'), hue: 14,
    blurb: S('Il Sole si gonfia fino a 256 volte il raggio di oggi, quasi 1,2 UA, e brilla 2.700 volte di più, ma la sua superficie è fredda e rossa. Il vento stellare gli porta via un terzo della massa: la sua attrazione cala e i pianeti si allontanano. Mercurio e Venere vengono inghiottiti. La Terra, a 1,5 UA, sfiora il bordo: le stime più accurate dicono che la marea la trascinerà dentro.',
      'The Sun swells to 256 times today’s radius, nearly 1.2 AU, and shines 2,700 times brighter, but its surface is cool and red. The stellar wind strips away a third of its mass: its pull weakens and the planets drift outward. Mercury and Venus are swallowed. Earth, at 1.5 AU, grazes the edge: the most careful estimates say the tides will drag it in.'),
    word: S('Nel cielo c’è già chi ci è arrivato: Aldebaran, l’occhio del Toro, è una gigante di massa quasi solare. Il suo nome viene dall’arabo al-dabarān, «colei che segue»: insegue le Pleiadi.',
      'Someone up there has already made it: Aldebaran, the eye of the Bull, is a giant of nearly solar mass. Its name comes from Arabic al-dabarān, “the follower”: it chases the Pleiades.'),
  },
  hb: {
    name: S('Lampo e ramo orizzontale', 'Helium flash and horizontal branch'), short: S('Ramo orizzontale', 'Horizontal branch'), hue: 34,
    blurb: S('Il nucleo di elio, compresso fino a una tonnellata per centimetro cubo, si accende all’improvviso: per pochi secondi sviluppa la potenza di un’intera galassia, ma l’involucro la assorbe tutta e da fuori non si vede nulla. Il Sole si sgonfia a una decina di raggi solari e per cento milioni di anni brucia elio in carbonio e ossigeno: è la sua seconda, breve vita tranquilla.',
      'The helium core, squeezed to a tonne per cubic centimetre, ignites all at once: for a few seconds it releases the power of a whole galaxy, but the envelope swallows it all and from outside nothing shows. The Sun shrinks back to about ten solar radii and for a hundred million years burns helium into carbon and oxygen: its second, brief, quiet life.'),
    word: S('Gli astronomi la chiamano «red clump», il grumo rosso: in questa fase tante stelle si ammassano nello stesso punto del diagramma.',
      'Astronomers call it the “red clump”: in this phase so many stars pile up at the same spot of the diagram.'),
  },
  agb: {
    name: S('Gigante pulsante', 'Pulsing giant'), short: S('Pulsante', 'Pulsing'), hue: 6,
    blurb: S('Finito anche l’elio nel nucleo, il Sole si gonfia di nuovo: dentro c’è un nucleo di carbonio e ossigeno che non si accenderà mai, attorno due gusci che bruciano a turno, a scatti. Ogni scatto spinge via strati di gas: la stella pulsa, respira, e perde quasi tutto ciò che le resta dell’involucro.',
      'With the helium in its core spent too, the Sun swells again: inside lies a carbon–oxygen core that will never ignite, wrapped by two shells that burn in turns, in bursts. Each burst pushes off layers of gas: the star pulses, breathes, and loses almost all that is left of its envelope.'),
    word: S('Una stella così, nella Balena, si chiama Mira: in latino «la meravigliosa». Nel 1596 la si vide sparire e riapparire, e nessuno capiva perché.',
      'One such star, in the Whale, is called Mira: Latin for “the wonderful”. In 1596 it was seen to vanish and return, and nobody knew why.'),
  },
  pn: {
    name: S('Nebulosa planetaria', 'Planetary nebula'), short: S('Nebulosa', 'Nebula'), hue: 170,
    blurb: S('L’involucro, ormai staccato, si allontana a circa 25 km/s e forma una conchiglia di gas larga alcuni anni luce. Il nucleo scoperto, oltre i 100.000 gradi, la illumina di luce ultravioletta: per qualche decina di migliaia di anni la conchiglia brilla di verde e di rosa. Poi si disperde e si mescola al gas della Galassia: con quel gas nasceranno altre stelle.',
      'The envelope, now detached, drifts away at about 25 km/s and forms a shell of gas several light-years wide. The bare core, above 100,000 degrees, lights it with ultraviolet: for a few tens of thousands of years the shell glows green and pink. Then it disperses and mixes with the gas of the Galaxy: other stars will be born from it.'),
    word: S('Il nome è un equivoco: William Herschel, lo scopritore di Urano, le vide come dischi tondi e verdi come pianeti e le chiamò «nebulose planetarie». Non c’entrano nulla con i pianeti. «Nebula» è la nebbia, in latino; «pianeta» è l’errante, in greco.',
      'The name is a mix-up: William Herschel, who found Uranus, saw them as round green discs like planets and called them “planetary nebulae”. They have nothing to do with planets. “Nebula” is mist in Latin; “planet” is the wanderer in Greek.'),
  },
  wd: {
    name: S('Nana bianca', 'White dwarf'), short: S('Nana bianca', 'White dwarf'), hue: 205,
    blurb: S('Resta il nucleo: circa 0,54 masse solari in una sfera grande come la Terra. Un cucchiaino della sua materia pesa circa due tonnellate. Non fonde più nulla: brilla solo del calore che ha e si raffredda per sempre, da bianca a gialla, arancione, rossa… fino a spegnersi, in teoria, in una «nana nera». Ma l’Universo, con i suoi 13,8 miliardi di anni, non è abbastanza vecchio perché ne esista una. E il Sole non esploderà: per una supernova ci vogliono almeno otto volte la sua massa.',
      'The core is what remains: about 0.54 solar masses in a sphere the size of the Earth. A teaspoon of its matter weighs about two tonnes. It fuses nothing any more: it shines only with the heat it has and cools for ever, from white to yellow, orange, red… to go out, in theory, as a “black dwarf”. But the Universe, at 13.8 billion years, is not old enough for one to exist. And the Sun will not explode: a supernova needs at least eight times its mass.'),
    word: S('Non serve aspettare: ne esistono già, e non sono rare. Sirio B, la compagna della stella più brillante del cielo, a 8,6 anni luce, è una nana bianca: fu vista nel 1862.',
      'No need to wait: they exist already, and they are not rare. Sirius B, the companion of the brightest star in the sky, 8.6 light-years away, is a white dwarf: it was first seen in 1862.'),
  },
};

// i punti del cursore a cui portano i bottoni delle fasi
export const JUMPS = [
  { id: 'start', u: 0, label: S('Si accende', 'Switch-on') },
  { id: 'now', u: U_NOW, label: S('Oggi', 'Today') },
  { id: 'sub', u: 0.46, label: S('Sottogigante', 'Subgiant') },
  { id: 'rgb', u: 0.617, label: S('Gigante rossa', 'Red giant') },
  { id: 'hb', u: 0.664, label: S('Ramo orizzontale', 'Horizontal branch') },
  { id: 'agb', u: 0.74, label: S('Pulsante', 'Pulsing') },
  { id: 'pn', u: 0.80, label: S('Nebulosa', 'Nebula') },
  { id: 'wd', u: 0.93, label: S('Nana bianca', 'White dwarf') },
];

// che cosa succede sulla Terra nel punto in cui si trova il cursore
const EARTH_PAST = [
  [-4.57, S('Il Sole si è appena acceso. I pianeti non sono finiti: la Terra è un grumo che cresce a forza di urti.', 'The Sun has just switched on. The planets are not finished: Earth is a lump still growing by collisions.')],
  [-4.51, S('La Terra è un mare di roccia fusa e la Luna, appena nata, è vicinissima: vista da qui sarebbe enorme.', 'Earth is a sea of molten rock and the Moon, just born, is very close: from here it would look enormous.')],
  [-4.3, S('Si forma la crosta, poi i primi oceani. Il Sole è più debole di circa un quarto, eppure l’acqua non gela: l’aria è piena di gas serra.', 'The crust forms, then the first oceans. The Sun is about a quarter fainter, yet the water does not freeze: the air is full of greenhouse gases.')],
  [-3.6, S('Compaiono i primi microbi. Le tracce più antiche, nelle rocce, hanno circa 3,5 miliardi di anni.', 'The first microbes appear. The oldest traces, in rocks, are about 3.5 billion years old.')],
  [-2.4, S('L’ossigeno dei batteri che fanno fotosintesi cambia l’aria: è la «grande ossidazione». Per molti microbi diventa un veleno.', 'The oxygen from photosynthesising bacteria changes the air: the “Great Oxidation”. For many microbes it becomes a poison.')],
  [-1.0, S('È il «miliardo noioso»: cambia poco, ma cellule complesse imparano a stare insieme.', 'This is the “boring billion”: little changes, but complex cells learn to stay together.')],
  [-0.54, S('Esplosione del Cambriano: in pochi milioni di anni nascono quasi tutti i grandi tipi di animali.', 'The Cambrian explosion: in a few million years nearly all the great kinds of animals appear.')],
  [-0.066, S('Un asteroide chiude l’era dei dinosauri, 66 milioni di anni fa: ai mammiferi si apre il mondo.', 'An asteroid ends the age of dinosaurs, 66 million years ago: the world opens up for mammals.')],
  [-0.0003, S('Compare Homo sapiens, circa 300.000 anni fa: nella vita del Sole è un battito di ciglia.', 'Homo sapiens appears, some 300,000 years ago: in the Sun’s life it is the blink of an eye.')],
];
const EARTH_FUTURE = [
  [0, S('Oggi. Il Sole ha 4,6 miliardi di anni ed è quasi a metà della sua vita da stella adulta. Tu sei qui.', 'Today. The Sun is 4.6 billion years old and nearly halfway through its adult life. You are here.')],
  [0.2, S('Il Sole si scalda di circa l’1% ogni cento milioni di anni: troppo poco per accorgersene, abbastanza per cambiare il clima.', 'The Sun brightens by about 1% every hundred million years: too little to notice, enough to change the climate.')],
  [0.6, S('Fra circa 600 milioni di anni l’anidride carbonica dell’aria sarà troppo scarsa per la fotosintesi di gran parte delle piante (le stime vanno da 0,5 a 1 miliardo).', 'In about 600 million years the carbon dioxide in the air will be too scarce for the photosynthesis of most plants (estimates range from 0.5 to 1 billion).')],
  [1.1, S('Con il 10% di luce in più gli oceani cominciano a evaporare: il vapore è un gas serra potentissimo e il processo si autoalimenta. La Terra esce dalla zona abitabile.', 'With 10% more light the oceans begin to evaporate: vapour is a powerful greenhouse gas and the process feeds itself. Earth leaves the habitable zone.')],
  [2.5, S('Gli oceani sono quasi spariti, l’acqua sale e si disperde nello spazio: la Terra somiglia a Venere. Forse un po’ di vita si rifugia sottoterra.', 'The oceans are nearly gone, the water rises and escapes into space: Earth looks like Venus. Perhaps some life shelters underground.')],
  [4.0, S('Un deserto rovente, senz’acqua e senz’aria respirabile.', 'A scorching desert, with no water and no breathable air.')],
];
const EARTH_LATE = {
  sub: S('Il Sole è più del doppio più luminoso di oggi: la Terra è una roccia arida e rovente.', 'The Sun is more than twice as bright as today: Earth is a dry, scorching rock.'),
  rgb0: S('Il Sole cresce di giorno in giorno nel cielo di una Terra ormai morta.', 'The Sun grows by the day in the sky of an Earth long dead.'),
  rgbM: S('Mercurio è appena stato inghiottito. Visto dalla Terra il Sole è largo decine di gradi: oggi è mezzo grado.', 'Mercury has just been swallowed. From Earth the Sun is tens of degrees wide: today it is half a degree.'),
  rgbV: S('Anche Venere è sparita. Il Sole è largo circa novanta gradi: copre mezzo cielo.', 'Venus is gone too. The Sun is about ninety degrees wide: it covers half the sky.'),
  rgbE: S('Anche la Terra, o ciò che ne resta, viene trascinata dentro dalla marea. Marte resta in orbita, a distanza di sicurezza.', 'Earth too, or what is left of it, is dragged in by the tides. Mars stays in orbit, at a safe distance.'),
  hb: S('Il Sole è tornato piccolo, una decina di raggi solari, ma quaranta volte più luminoso di oggi: Marte, ora a 2,3 UA, riceve otto volte la luce che la Terra riceve oggi.', 'The Sun is small again, about ten solar radii, but forty times brighter than today: Mars, now at 2.3 AU, gets eight times the light Earth gets today.'),
  agb: S('Marte riceve centinaia di volte la luce di oggi: la sua superficie diventa un forno. Il Sole pulsa e perde il suo involucro.', 'Mars gets hundreds of times today’s light: its surface becomes an oven. The Sun pulses and sheds its envelope.'),
  pn: S('I pianeti rimasti sono dentro una conchiglia di gas che si espande. Al centro, il Sole scoperto è un punto piccolo e bianchissimo.', 'The remaining planets sit inside an expanding shell of gas. At the centre, the bare Sun is a small, dazzling white point.'),
  wd: S('Intorno a una piccola stella bianca che si spegne piano girano i pianeti sopravvissuti: forse Marte, poi Giove, Saturno, Urano, Nettuno, più lontani di prima.', 'Around a small white star that slowly goes out circle the surviving planets: perhaps Mars, then Jupiter, Saturn, Uranus, Neptune, farther out than before.'),
};
// la riga «e sulla Terra?» per lo stato del Sole `st`
export function earthLine(st) {
  const ph = st.ph;
  if (ph === 'ms') {
    const list = st.t < 0 ? EARTH_PAST : EARTH_FUTURE; let cur = list[0];
    if (st.t >= 0) { for (const r of EARTH_FUTURE) if (st.t >= r[0]) cur = r; return cur[1]; }
    for (const r of EARTH_PAST) if (st.t >= r[0]) cur = r; return cur[1];
  }
  if (ph === 'sub') return EARTH_LATE.sub;
  if (ph === 'rgb') {
    const P = Object.fromEntries(PLANETS.map((p) => [p.id, alive(p, st.u)]));
    if (!P.earth) return EARTH_LATE.rgbE; if (!P.venus) return EARTH_LATE.rgbV; if (!P.mercury) return EARTH_LATE.rgbM; return EARTH_LATE.rgb0;
  }
  if (ph === 'hb' && st.s < 0.1) return EARTH_LATE.rgbE;
  return EARTH_LATE[ph];
}
