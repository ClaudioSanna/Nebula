// Lingue: italiano e inglese fin dall'inizio. Le stringhe dell'interfaccia stanno qui; i testi delle schede hanno la forma {it, en}.
const STORE = 'kosmico.lang';
let lang = 'it';
try {
  const s = localStorage.getItem(STORE);
  if (s === 'it' || s === 'en') lang = s;
  else lang = (navigator.language || 'it').toLowerCase().startsWith('it') ? 'it' : 'en';
} catch (e) { lang = (navigator.language || 'it').toLowerCase().startsWith('it') ? 'it' : 'en'; }

if (typeof document !== 'undefined') document.documentElement.lang = lang;      // chi legge lo schermo a voce alta usa la pronuncia giusta anche al primo avvio

const listeners = [];
export const getLang = () => lang;
export function setLang(l) {
  if (l !== 'it' && l !== 'en') return;
  lang = l;
  try { localStorage.setItem(STORE, l); } catch (e) { /* niente */ }
  document.documentElement.lang = l;
  for (const f of listeners) f(l);
}
export const onLang = (f) => listeners.push(f);

// testo {it, en} (o stringa) nella lingua corrente
export const tr = (o) => (o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.it ?? o.en ?? ''));

const D = {
  it: {
    app: 'Kosmico', tagline: 'La Via Lattea, in scala continua',
    loading: 'Accendo le stelle…', loadErr: 'Kosmico non riesce a partire', cardWait: 'Apro la scheda…',
    search: 'Cerca un corpo, una stella, un luogo…', searchHint: 'Prova: Rigel, Titano, TRAPPIST-1, Sagittarius A*',
    go: 'Vai', sheetLower: 'Abbassa la scheda', sheetRaise: 'Riapri la scheda', rgListen: 'Ascolta', rgStop: 'Ferma', micStart: 'Cerca con la voce', micStop: 'Smetti di ascoltare', micListening: 'Ti ascolto… di’ il nome di un corpo o di un luogo', micHeard: 'Ho sentito:', micDenied: 'Il microfono è bloccato: consentilo dalle impostazioni del sito (lucchetto accanto all’indirizzo).', micNoSpeech: 'Non ho sentito nulla. Riprova.', micOffline: 'La ricerca vocale ha bisogno della rete.', micFail: 'La ricerca vocale non è partita. Riprova.', card: 'Scheda', close: 'Chiudi', more: 'Approfondisci', less: 'Meno', back: 'Indietro',
    settings: 'Impostazioni', graphics: 'Grafica', language: 'Lingua', scale: 'Scala', scaleReadable: 'Leggibile', scaleTrue: 'Vera',
    scaleHelpReadable: 'Corpi ingranditi e distanze compresse, per vedere tutto insieme.', scaleHelpTrue: 'Dimensioni e distanze reali: quasi tutto è vuoto.',
    layers: 'Livelli', lOrbits: 'Orbite', lGravity: 'Telo di gravità', lLabels: 'Nomi', lConst: 'Costellazioni', lBelts: 'Fasce e nubi', lMarkers: 'Segnaposto', lSmall: 'Orbite di piccoli corpi e sonde', lExo: 'Stelle con pianeti',
    acceso: 'Schermo sempre acceso', accesoNote: 'Finché Kosmico è aperto il telefono non spegne lo schermo da solo. Consuma più batteria: qui puoi tornare allo spegnimento normale.',
    dragInvert: 'Inverti il trascinamento orizzontale', dragInvertNote: 'Con questa opzione accesa, trascinando il dito verso destra la vista gira verso sinistra. Spegnila se preferisci il contrario.',
    hub: 'Scopri', shareView: 'Condividi', fabTours: 'Viaggi', fabScale: 'Scala', fabPlate: 'Tavola', fabPhoto: 'Foto', goFrom: 'Da qui puoi andare', view: 'Vista', view3d: '3D', viewTavola: 'Tavola', sound: 'Suono', soundOff: 'Silenzio', soundOn: 'Musica delle sfere', tuning: 'Intonazione', tuneHarm: 'Armonica', tuneTrue: 'Fedele', soundAtm: 'Atmosfera e stelle che brillano', soundOrb: 'Le note delle orbite', soundCue: 'Suoni dei tocchi', soundColor: 'Colore', colLight: 'Luminoso', colDeep: 'Profondo', soundVol: 'Volume', timbre: 'Timbro', tb_arpa: 'Arpa', tb_crystal: 'Cristallo', tb_pure: 'Pura', tb_organ: 'Organo', soundNote: 'Ogni orbita ha la sua nota: più il giro è corto, più la nota è acuta. «Armonica» appoggia le note su una pentatonica di Re, così suonano bene insieme; «Fedele» conserva i rapporti esatti fra i periodi e può suonare più strana.',
    identity: 'Identità', idA: 'A · Inchiostro', idB: 'B · Svizzero', idC: 'C · Spettro', credits: 'Crediti', studio: 'Studio', install: 'Installa', fullscreen: 'Schermo intero',
    q_essenziale: 'Essenziale', q_equilibrata: 'Equilibrata', q_cinema: 'Cinema', q_ultra: 'Ultra',
    qHelp: 'Se i fotogrammi calano, abbassa il livello.', qFermo: 'La scheda grafica si era fermata, così Kosmico è ripartito leggero. Se vuoi, puoi alzare il livello.',
    now: 'Ora', play: 'Avvia', pause: 'Pausa', date: 'Data', speed: 'Velocità',
    s_1: '1 s/s', s_60: '1 min/s', s_3600: '1 ora/s', s_86400: '1 giorno/s', s_604800: '1 sett./s', s_2629800: '1 mese/s', s_31557600: '1 anno/s', s_315576000: '10 anni/s', s_3155760000: '100 anni/s', s_31557600000: '1000 anni/s', s_31557600000000: '1 milione di anni/s', s_315576000000000: '10 milioni di anni/s',
    realtime: 'tempo reale', paused: 'in pausa',
    ruler: 'Scala', scaleStops: { surface: 'Superficie', body: 'Corpo', planet: 'Pianeta', system: 'Sistema', oort: 'Nube di Oort', stars: 'Stelle vicine', arm: 'Braccio', galaxy: 'Galassia', group: 'Gruppo Locale', cluster: 'Laniakea', web: 'Rete cosmica', universe: 'Universo visibile', theory: 'Ipotesi' },
    distance: 'Distanza', fromSun: 'dal Sole', fromEarth: 'dalla Terra', here: 'qui', ly: 'anni luce', pc: 'parsec', au: 'UA', km: 'km', m: 'm',
    kind: { star: 'Stella', planet: 'Pianeta', dwarf: 'Pianeta nano', moon: 'Luna', asteroid: 'Asteroide', comet: 'Cometa', interstellar: 'Visitatore interstellare', probe: 'Sonda', galaxy: 'Galassia', place: 'Luogo', exoplanet: 'Esopianeta', system: 'Sistema stellare', cluster: 'Ammasso', nebula: 'Nebulosa', extreme: 'Oggetto estremo', structure: 'Struttura', cosmic: 'Universo', theory: 'Ipotesi', ring: 'Anelli e fasce', belt: 'Fascia', region: 'Regione' },
    sec: { origin: 'Origine', principle: 'Principio', rhythm: 'Ritmo', numbers: 'Numeri', story: 'Come lo abbiamo scoperto', etym: 'Etimologia', analogy: 'Analogia', thought: 'Pensiero', image: 'Immagine', sources: 'Fonti', data: 'Dati', shape: 'Forma in 3D', here: 'Dove si trova' },
    thought: { greeks: 'Antichi Greci', revolution: 'Rivoluzione scientifica', modern: 'Scienza moderna', east: 'Sguardo orientale, laico' },
    conf: { certa: 'certa', probabile: 'probabile', discussa: 'discussa' },
    compare: 'Per confronto', auto: 'Scheda generata dai dati', autoNote: 'Questa scheda è composta in automatico dai dati del catalogo; la scrittura a mano arriva per i corpi principali.',
    credit: 'Immagine', license: 'Licenza',
    tour: 'Viaggi guidati', tours: 'Viaggi', compareScales: 'Confronti', skyFrom: 'Cielo da qui', deepTime: 'Tempo profondo',
    intro: 'Parti da Monte d’Accoddi', skipIntro: 'Salta', introResume: 'Continua', introPause: 'Pausa', introStay: 'Resta qui', introHint: 'Esplora con il dito', introGo: 'Tocca per cominciare', introGoSub: 'Il viaggio è raccontato dalla voce di Rigel.', introNoVoice: 'Senza voce', introVoiceOn: 'Voce di Rigel accesa', introVoiceOff: 'Voce di Rigel spenta', replayIntro: 'Rivedi l’apertura', replayIntroNote: 'Da Monte d’Accoddi fino alla Via Lattea, raccontata dalla voce di Rigel.',
    tap: 'Tocca un corpo per conoscerlo', resultNone: 'Nessun risultato',
    share: 'Condividi', copied: 'Copiato', recording: 'Registrazione', stop: 'Stop', frame: 'Formato', still: 'Fotografia', record: 'Registra',
    madeBy: 'Kosmico · Illùminati d’immenso', scrivi: 'Scrivi a',
    noWebgl: 'Questo dispositivo non riesce ad aprire la grafica 3D (WebGL 2). Prova con Chrome o Samsung Internet aggiornati.',
    nothingSel: 'Niente di selezionato',
    inactive: 'Non ancora lanciata o traiettoria non più nota in questa data',
  },
  en: {
    app: 'Kosmico', tagline: 'The Milky Way, at continuous scale',
    loading: 'Lighting the stars…', loadErr: 'Kosmico cannot start', cardWait: 'Opening the card…',
    search: 'Search a body, a star, a place…', searchHint: 'Try: Rigel, Titan, TRAPPIST-1, Sagittarius A*',
    go: 'Go', sheetLower: 'Lower the card', sheetRaise: 'Reopen the card', rgListen: 'Listen', rgStop: 'Stop', micStart: 'Search by voice', micStop: 'Stop listening', micListening: 'Listening… say the name of a body or place', micHeard: 'I heard:', micDenied: 'The microphone is blocked: allow it in the site settings (padlock next to the address).', micNoSpeech: 'I heard nothing. Try again.', micOffline: 'Voice search needs a connection.', micFail: 'Voice search did not start. Try again.', card: 'Card', close: 'Close', more: 'Learn more', less: 'Less', back: 'Back',
    settings: 'Settings', graphics: 'Graphics', language: 'Language', scale: 'Scale', scaleReadable: 'Readable', scaleTrue: 'True',
    scaleHelpReadable: 'Bodies enlarged and distances compressed, to see everything together.', scaleHelpTrue: 'Real sizes and distances: almost everything is empty.',
    layers: 'Layers', lOrbits: 'Orbits', lGravity: 'Gravity sheet', lLabels: 'Names', lConst: 'Constellations', lBelts: 'Belts and clouds', lMarkers: 'Markers', lSmall: 'Orbits of small bodies and probes', lExo: 'Stars with planets',
    acceso: 'Keep the screen on', accesoNote: 'While Kosmico is open the phone will not switch the screen off by itself. It uses more battery: here you can go back to normal.',
    dragInvert: 'Invert horizontal drag', dragInvertNote: 'With this on, dragging your finger to the right turns the view to the left. Switch it off if you prefer the opposite.',
    hub: 'Discover', shareView: 'Share', fabTours: 'Journeys', fabScale: 'Scale', fabPlate: 'Plate', fabPhoto: 'Photo', goFrom: 'From here you can go to', view: 'View', view3d: '3D', viewTavola: 'Plate', sound: 'Sound', soundOff: 'Silence', soundOn: 'Music of the spheres', tuning: 'Tuning', tuneHarm: 'Harmonic', tuneTrue: 'Faithful', soundAtm: 'Atmosphere and twinkling stars', soundOrb: 'The notes of the orbits', soundCue: 'Touch sounds', soundColor: 'Colour', colLight: 'Bright', colDeep: 'Deep', soundVol: 'Volume', timbre: 'Timbre', tb_arpa: 'Harp', tb_crystal: 'Crystal', tb_pure: 'Pure', tb_organ: 'Organ', soundNote: 'Every orbit has its own note: the shorter the orbit, the higher the note. “Harmonic” lays the notes on a D pentatonic scale so they always sound good together; “Faithful” keeps the exact ratios between the periods and can sound stranger.',
    identity: 'Identity', idA: 'A · Ink', idB: 'B · Swiss', idC: 'C · Spectrum', credits: 'Credits', studio: 'Studio', install: 'Install', fullscreen: 'Fullscreen',
    q_essenziale: 'Essential', q_equilibrata: 'Balanced', q_cinema: 'Cinema', q_ultra: 'Ultra',
    qHelp: 'If the frame rate drops, lower the level.', qFermo: 'The graphics card had stopped, so Kosmico restarted lighter. You can raise the level if you like.',
    now: 'Now', play: 'Play', pause: 'Pause', date: 'Date', speed: 'Speed',
    s_1: '1 s/s', s_60: '1 min/s', s_3600: '1 hr/s', s_86400: '1 day/s', s_604800: '1 wk/s', s_2629800: '1 mo/s', s_31557600: '1 yr/s', s_315576000: '10 yr/s', s_3155760000: '100 yr/s', s_31557600000: '1000 yr/s', s_31557600000000: '1 million yr/s', s_315576000000000: '10 million yr/s',
    realtime: 'real time', paused: 'paused',
    ruler: 'Scale', scaleStops: { surface: 'Surface', body: 'Body', planet: 'Planet', system: 'System', oort: 'Oort cloud', stars: 'Nearby stars', arm: 'Arm', galaxy: 'Galaxy', group: 'Local Group', cluster: 'Laniakea', web: 'Cosmic web', universe: 'Visible universe', theory: 'Hypothesis' },
    distance: 'Distance', fromSun: 'from the Sun', fromEarth: 'from Earth', here: 'here', ly: 'light-years', pc: 'parsecs', au: 'AU', km: 'km', m: 'm',
    kind: { star: 'Star', planet: 'Planet', dwarf: 'Dwarf planet', moon: 'Moon', asteroid: 'Asteroid', comet: 'Comet', interstellar: 'Interstellar visitor', probe: 'Probe', galaxy: 'Galaxy', place: 'Place', exoplanet: 'Exoplanet', system: 'Star system', cluster: 'Cluster', nebula: 'Nebula', extreme: 'Extreme object', structure: 'Structure', cosmic: 'Universe', theory: 'Hypothesis', ring: 'Rings and belts', belt: 'Belt', region: 'Region' },
    sec: { origin: 'Origin', principle: 'Principle', rhythm: 'Rhythm', numbers: 'Numbers', story: 'How we found it', etym: 'Etymology', analogy: 'Analogy', thought: 'Thought', image: 'Image', sources: 'Sources', data: 'Data', shape: '3D shape', here: 'Where it is' },
    thought: { greeks: 'Ancient Greeks', revolution: 'Scientific revolution', modern: 'Modern science', east: 'Eastern view, secular' },
    conf: { certa: 'certain', probabile: 'probable', discussa: 'debated' },
    compare: 'For comparison', auto: 'Card generated from data', autoNote: 'This card is composed automatically from catalogue data; hand-written text is being added for the main bodies.',
    credit: 'Image', license: 'License',
    tour: 'Guided journeys', tours: 'Journeys', compareScales: 'Comparisons', skyFrom: 'Sky from here', deepTime: 'Deep time',
    intro: 'Start from Monte d’Accoddi', skipIntro: 'Skip', introResume: 'Continue', introPause: 'Pause', introStay: 'Stay here', introHint: 'Explore with a finger', introGo: 'Tap to begin', introGoSub: 'The journey is narrated by Rigel’s voice (in Italian).', introNoVoice: 'Without voice', introVoiceOn: 'Rigel’s voice on', introVoiceOff: 'Rigel’s voice off', replayIntro: 'Watch the opening again', replayIntroNote: 'From Monte d’Accoddi to the Milky Way, narrated by Rigel (in Italian).',
    tap: 'Tap a body to get to know it', resultNone: 'No results',
    share: 'Share', copied: 'Copied', recording: 'Recording', stop: 'Stop', frame: 'Format', still: 'Photo', record: 'Record',
    madeBy: 'Kosmico · Illùminati d’immenso', scrivi: 'Write to',
    noWebgl: 'This device cannot open 3D graphics (WebGL 2). Try an up-to-date Chrome or Samsung Internet.',
    nothingSel: 'Nothing selected',
    inactive: 'Not launched yet, or trajectory no longer known at this date',
  },
};

// t('kind.star') → stringa nella lingua corrente; t('s_60'); se manca, ritorna la chiave
export function t(key, vars) {
  const parts = key.split('.');
  let v = D[lang];
  for (const p of parts) { v = v && v[p]; }
  if (v === undefined) { v = D.it; for (const p of parts) v = v && v[p]; }
  if (typeof v !== 'string') return key;
  if (vars) for (const k of Object.keys(vars)) v = v.replace(`{${k}}`, vars[k]);
  return v;
}
export const DICT = D;

// nomi italiani delle 88 costellazioni: [sigla, nome latino, genitivo, nome italiano]
export const CONSTELLATIONS = {
  And: ['Andromeda', 'Andromedae', 'Andromeda'], Ant: ['Antlia', 'Antliae', 'Macchina Pneumatica'], Aps: ['Apus', 'Apodis', 'Uccello del Paradiso'], Aqr: ['Aquarius', 'Aquarii', 'Acquario'],
  Aql: ['Aquila', 'Aquilae', 'Aquila'], Ara: ['Ara', 'Arae', 'Altare'], Ari: ['Aries', 'Arietis', 'Ariete'], Aur: ['Auriga', 'Aurigae', 'Auriga'], Boo: ['Boötes', 'Boötis', 'Boote'],
  Cae: ['Caelum', 'Caeli', 'Bulino'], Cam: ['Camelopardalis', 'Camelopardalis', 'Giraffa'], Cnc: ['Cancer', 'Cancri', 'Cancro'], CVn: ['Canes Venatici', 'Canum Venaticorum', 'Cani da Caccia'],
  CMa: ['Canis Major', 'Canis Majoris', 'Cane Maggiore'], CMi: ['Canis Minor', 'Canis Minoris', 'Cane Minore'], Cap: ['Capricornus', 'Capricorni', 'Capricorno'], Car: ['Carina', 'Carinae', 'Carena'],
  Cas: ['Cassiopeia', 'Cassiopeiae', 'Cassiopea'], Cen: ['Centaurus', 'Centauri', 'Centauro'], Cep: ['Cepheus', 'Cephei', 'Cefeo'], Cet: ['Cetus', 'Ceti', 'Balena'], Cha: ['Chamaeleon', 'Chamaeleontis', 'Camaleonte'],
  Cir: ['Circinus', 'Circini', 'Compasso'], Col: ['Columba', 'Columbae', 'Colomba'], Com: ['Coma Berenices', 'Comae Berenices', 'Chioma di Berenice'], CrA: ['Corona Australis', 'Coronae Australis', 'Corona Australe'],
  CrB: ['Corona Borealis', 'Coronae Borealis', 'Corona Boreale'], Crv: ['Corvus', 'Corvi', 'Corvo'], Crt: ['Crater', 'Crateris', 'Cratere'], Cru: ['Crux', 'Crucis', 'Croce del Sud'], Cyg: ['Cygnus', 'Cygni', 'Cigno'],
  Del: ['Delphinus', 'Delphini', 'Delfino'], Dor: ['Dorado', 'Doradus', 'Dorado'], Dra: ['Draco', 'Draconis', 'Dragone'], Equ: ['Equuleus', 'Equulei', 'Cavallino'], Eri: ['Eridanus', 'Eridani', 'Eridano'],
  For: ['Fornax', 'Fornacis', 'Fornace'], Gem: ['Gemini', 'Geminorum', 'Gemelli'], Gru: ['Grus', 'Gruis', 'Gru'], Her: ['Hercules', 'Herculis', 'Ercole'], Hor: ['Horologium', 'Horologii', 'Orologio'],
  Hya: ['Hydra', 'Hydrae', 'Idra'], Hyi: ['Hydrus', 'Hydri', 'Idra Maschio'], Ind: ['Indus', 'Indi', 'Indiano'], Lac: ['Lacerta', 'Lacertae', 'Lucertola'], Leo: ['Leo', 'Leonis', 'Leone'],
  LMi: ['Leo Minor', 'Leonis Minoris', 'Leone Minore'], Lep: ['Lepus', 'Leporis', 'Lepre'], Lib: ['Libra', 'Librae', 'Bilancia'], Lup: ['Lupus', 'Lupi', 'Lupo'], Lyn: ['Lynx', 'Lyncis', 'Lince'],
  Lyr: ['Lyra', 'Lyrae', 'Lira'], Men: ['Mensa', 'Mensae', 'Mensa'], Mic: ['Microscopium', 'Microscopii', 'Microscopio'], Mon: ['Monoceros', 'Monocerotis', 'Unicorno'], Mus: ['Musca', 'Muscae', 'Mosca'],
  Nor: ['Norma', 'Normae', 'Regolo'], Oct: ['Octans', 'Octantis', 'Ottante'], Oph: ['Ophiuchus', 'Ophiuchi', 'Ofiuco'], Ori: ['Orion', 'Orionis', 'Orione'], Pav: ['Pavo', 'Pavonis', 'Pavone'],
  Peg: ['Pegasus', 'Pegasi', 'Pegaso'], Per: ['Perseus', 'Persei', 'Perseo'], Phe: ['Phoenix', 'Phoenicis', 'Fenice'], Pic: ['Pictor', 'Pictoris', 'Pittore'], Psc: ['Pisces', 'Piscium', 'Pesci'],
  PsA: ['Piscis Austrinus', 'Piscis Austrini', 'Pesce Australe'], Pup: ['Puppis', 'Puppis', 'Poppa'], Pyx: ['Pyxis', 'Pyxidis', 'Bussola'], Ret: ['Reticulum', 'Reticuli', 'Reticolo'], Sge: ['Sagitta', 'Sagittae', 'Freccia'],
  Sgr: ['Sagittarius', 'Sagittarii', 'Sagittario'], Sco: ['Scorpius', 'Scorpii', 'Scorpione'], Scl: ['Sculptor', 'Sculptoris', 'Scultore'], Sct: ['Scutum', 'Scuti', 'Scudo'], Ser: ['Serpens', 'Serpentis', 'Serpente'],
  Sex: ['Sextans', 'Sextantis', 'Sestante'], Tau: ['Taurus', 'Tauri', 'Toro'], Tel: ['Telescopium', 'Telescopii', 'Telescopio'], Tri: ['Triangulum', 'Trianguli', 'Triangolo'], TrA: ['Triangulum Australe', 'Trianguli Australis', 'Triangolo Australe'],
  Tuc: ['Tucana', 'Tucanae', 'Tucano'], UMa: ['Ursa Major', 'Ursae Majoris', 'Orsa Maggiore'], UMi: ['Ursa Minor', 'Ursae Minoris', 'Orsa Minore'], Vel: ['Vela', 'Velorum', 'Vele'], Vir: ['Virgo', 'Virginis', 'Vergine'],
  Vol: ['Volans', 'Volantis', 'Pesce Volante'], Vul: ['Vulpecula', 'Vulpeculae', 'Volpetta'],
};
export const conName = (abbr, l = lang) => { const c = CONSTELLATIONS[abbr]; return c ? (l === 'it' ? c[2] : c[0]) : abbr; };
export const conGen = (abbr) => { const c = CONSTELLATIONS[abbr]; return c ? c[1] : abbr; };

export const GREEK = { alp: 'α', bet: 'β', gam: 'γ', del: 'δ', eps: 'ε', zet: 'ζ', eta: 'η', the: 'θ', iot: 'ι', kap: 'κ', lam: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', omi: 'ο', pi: 'π', rho: 'ρ', sig: 'σ', tau: 'τ', ups: 'υ', phi: 'φ', chi: 'χ', psi: 'ψ', ome: 'ω' };
