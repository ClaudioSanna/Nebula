// Viaggi guidati: una sequenza di tappe (camera + breve testo), con pausa, avanti e indietro. Il testo è ciò che si legge; la scheda di ogni corpo dà il resto.
import { J2000, jdFromMs, el } from './util.js';
import { getLang, onLang } from './i18n.js';
import { ICONS } from './icons.js';
import { tr } from './i18n.js';
import { parts, FRASI } from './voci.js';

const S = (it, en) => ({ it, en });
const Y = (y) => J2000 + (y - 2000) * 365.25;

// k = moltiplicatore della distanza di inquadratura di default; year = anno (anche molto lontano); con = costellazioni accese in quella tappa
export const TOURS = [
  { id: 'dieci', intro: true, name: S('Potenze di dieci da Sassari', 'Powers of ten from Sassari'),
    blurb: S('Il volo che apre l’app: si parte da Monte d’Accoddi e si arriva a vedere tutta la Via Lattea.', 'The flight that opens the app: it starts from Monte d’Accoddi and ends with the whole Milky Way in view.'), steps: [] },
  // un'unica inquadratura: la camera non fa che allontanarsi (js/cosmos.js), fino alle ipotesi; poi torna a casa in un fiato
  { id: 'bordo', name: S('Fino al confine dell’infinito', 'To the edge of infinity'),
    blurb: S('Dalla Terra alla luce più antica che possiamo vedere, e poi ancora un po’ più in là.', 'From Earth to the oldest light we can see, and then a little further.'), steps: [
      { to: 'earth', k: 1.2, cap: S('Adesso', 'Now'), it: 'Partiamo da qui. Guardare lontano è guardare indietro: la luce ci mette il suo tempo ad arrivare. Allontaniamoci, e vediamo fino a quando.', en: 'We start from here. Looking far is looking back: light takes its time to arrive. Let us move away, and see how far back we can go.' },
      { to: 'sun', dist: 1.1e10, yaw: 0.9, pitch: 0.5, cap: S('8 minuti', '8 minutes'), it: 'La luce del Sole che vedi è partita otto minuti fa. Quella che torna da Nettuno, quattro ore fa.', en: 'The sunlight you see left eight minutes ago. The light coming back from Neptune, four hours ago.' },
      { to: 'sun', dist: 1.4e14, yaw: 1.1, pitch: 0.4, cap: S('4 anni', '4 years'), it: 'Le stelle vicine. Proxima Centauri la vediamo com’era quattro anni fa: se oggi si spegnesse, per quattro anni non lo sapremmo.', en: 'The nearby stars. We see Proxima Centauri as it was four years ago: if it went out today, for four years we would not know.' },
      { to: 'milkyway', dist: 1.6e18, yaw: 1.3, pitch: 0.55, cap: S('26 000 anni', '26,000 years'), it: 'La Via Lattea. La luce del suo centro è partita quando i nostri antenati dipingevano le grotte.', en: 'The Milky Way. The light from its centre left when our ancestors were painting caves.' },
      { to: 'localgroup', dist: 1.6e20, yaw: 1.5, pitch: 0.4, cap: S('2,5 milioni di anni', '2.5 million years'), it: 'Andromeda e le altre galassie vicine. Quando la sua luce è partita, in Africa qualcuno scheggiava pietre per farne utensili.', en: 'Andromeda and the other nearby galaxies. When its light left, someone in Africa was chipping stones into tools.' },
      { to: 'laniakea', yaw: 1.7, pitch: 0.35, cap: S('520 milioni di anni luce', '520 million light-years'), it: 'Laniakea, «cielo immenso» in hawaiano: centomila galassie che scorrono nella stessa direzione. Noi siamo quasi sul bordo.', en: 'Laniakea, “immense heaven” in Hawaiian: a hundred thousand galaxies flowing the same way. We are almost at the edge.' },
      { to: 'cosmicweb', yaw: 2.0, pitch: 0.35, cap: S('La rete cosmica', 'The cosmic web'), it: 'Ogni punto è una galassia. I più brillanti sono misurati uno per uno. Si raccolgono in fili e nodi, e in mezzo c’è il vuoto: è la forma più grande che la materia abbia preso.', en: 'Every point is a galaxy. The brightest were measured one by one. They gather in threads and knots, with emptiness in between: it is the largest shape matter has taken.' },
      { to: 'universe', dist: 7.6e23, yaw: 2.35, pitch: 0.3, cap: S('13,8 miliardi di anni', '13.8 billion years'), it: 'Più rosso, più antico. Poi le galassie finiscono, comincia il buio di quando le stelle non erano ancora nate, e dietro c’è la prima luce che abbia mai viaggiato.', en: 'The redder, the older. Then the galaxies end, there is the dark of when stars had not yet been born, and behind it is the first light that ever travelled.' },
      { to: 'universe', dist: 1.95e24, yaw: 2.7, pitch: 0.3, cap: S('Tutto ciò che possiamo vedere', 'Everything we can see'), it: 'Questo è l’universo osservabile. Il bordo non è un muro, è un orizzonte: chiunque, da qualunque galassia, sta al centro del proprio.', en: 'This is the observable universe. The edge is not a wall, it is a horizon: anyone, in any galaxy, is at the centre of their own.' },
      { to: 'oltre', yaw: 3.0, pitch: 0.3, cap: S('Da qui, ipotesi', 'From here, hypotheses'), it: 'Oltre l’orizzonte non abbiamo dati, solo ragionamenti: per questo i contorni sono tratteggiati. Quel puntino è tutto ciò che hai visto finora.', en: 'Beyond the horizon we have no data, only reasoning: that is why the outlines are dashed. That speck is everything you have seen so far.' },
      { to: 'multiverso', yaw: 3.4, pitch: 0.35, cap: S('Forse', 'Perhaps'), it: 'Forse il nostro universo è una bolla fra tante, ciascuna con le sue leggi. Forse no. Nessuno ne ha mai vista un’altra.', en: 'Perhaps our universe is one bubble among many, each with its own laws. Perhaps not. Nobody has ever seen another.' },
      { to: 'earth', k: 1.2, cap: S('Casa', 'Home'), it: 'E in tutto questo, per quanto ne sappiamo, il solo posto dove qualcuno si è chiesto che cosa ci sia là fuori è questo.', en: 'And in all of this, as far as we know, the only place where someone has wondered what is out there is this one.' },
    ] },
  { id: 'centro', name: S('Dal Sole al centro galattico', 'From the Sun to the galactic centre'),
    blurb: S('Sono ventiseimila anni luce. Noi li facciamo in sei tappe.', 'It is twenty-six thousand light-years away. We get there in six stops.'), steps: [
      { to: 'sun', k: 1.4, it: 'Il Sole: una stella ordinaria, una fra centinaia di miliardi nella Via Lattea. Da qui al centro della galassia ci sono circa 26 000 anni luce.', en: 'The Sun: an ordinary star, one of hundreds of billions in the Milky Way. From here to the centre of the galaxy it is about 26,000 light-years.' },
      { to: 's:65258', k: 1.2, it: 'Alfa Centauri, a 4,4 anni luce: il sistema stellare più vicino. Tra una stella e l’altra, nello spazio, c’è quasi solo vuoto.', en: 'Alpha Centauri, 4.4 light-years away: the nearest star system. Between one star and the next there is almost nothing but emptiness.' },
      { to: 'arm-orion', k: 1, it: 'Il Sole abita nel Braccio di Orione, un ramo minore della spirale: qualche migliaio di anni luce di larghezza, pieno di stelle giovani e di nebulose.', en: 'The Sun lives in the Orion Arm, a minor branch of the spiral: a few thousand light-years wide, full of young stars and nebulae.' },
      { to: 'milkyway', k: 1, pitch: 1.15, it: 'La Via Lattea vista dall’alto: un disco con bracci a spirale e una barra di stelle al centro. Il Sole ci gira intorno in circa 230 milioni di anni.', en: 'The Milky Way seen from above: a disc with spiral arms and a bar of stars at the centre. The Sun circles it in about 230 million years.' },
      { to: 'galcenter', k: 1, it: 'Verso il Sagittario le stelle si infittiscono. Il centro è nascosto dalla polvere: lo si vede solo con l’infrarosso e le onde radio.', en: 'Towards Sagittarius the stars thicken. The centre is hidden by dust: it can only be seen in infrared and radio waves.' },
      { to: 'sgra', k: 1, it: 'Al centro c’è Sagittarius A*, un buco nero di circa quattro milioni di masse solari. Alcune stelle gli girano intorno in meno di vent’anni.', en: 'At the centre sits Sagittarius A*, a black hole of about four million solar masses. Some stars circle it in under twenty years.' },
    ] },
  { id: 'orione', name: S('Orione da vicino', 'Orion up close'),
    blurb: S('Rigel, Betelgeuse, la Cintura e le nebulose.', 'Rigel, Betelgeuse, the Belt and the nebulae.'), steps: [
      { to: 'con:Ori', k: 1, con: true, it: 'Orione, il cacciatore: la costellazione più riconoscibile dell’inverno. Quasi tutte le sue stelle luminose sono giovani e molto calde.', en: 'Orion, the hunter: the most recognisable constellation of winter. Almost all of its bright stars are young and very hot.' },
      { to: 's:22576', k: 1.2, con: true, it: 'Rigel, una supergigante blu a circa 860 anni luce: decine di migliaia di volte più luminosa del Sole.', en: 'Rigel, a blue supergiant about 860 light-years away: tens of thousands of times brighter than the Sun.' },
      { to: 's:25821', k: 1.2, con: true, it: 'Betelgeuse, una supergigante rossa: se fosse al posto del Sole, la sua superficie arriverebbe oltre l’orbita di Marte. Prima o poi esploderà.', en: 'Betelgeuse, a red supergiant: if it stood where the Sun is, its surface would reach beyond the orbit of Mars. Sooner or later it will explode.' },
      { to: 's:24288', k: 1.6, con: true, it: 'La Cintura: Alnitak, Alnilam e Mintaka, tre stelle azzurre quasi in fila, tutte a oltre 700 anni luce da noi.', en: 'The Belt: Alnitak, Alnilam and Mintaka, three blue stars almost in a row, all over 700 light-years from us.' },
      { to: 'b33', k: 1, it: 'La Testa di Cavallo: una nube di polvere oscura, che si staglia contro il gas luminoso alle spalle di Alnitak.', en: 'The Horsehead: a cloud of dark dust, silhouetted against the glowing gas behind Alnitak.' },
      { to: 'm42', k: 1, it: 'La Nebulosa di Orione, a circa 1 350 anni luce: una fucina di stelle nuove, visibile a occhio nudo come una macchia sotto la Cintura.', en: 'The Orion Nebula, about 1,350 light-years away: a forge of new stars, visible to the naked eye as a smudge below the Belt.' },
      { to: 'ic2118', k: 1, it: 'La Testa di Strega: una nube debole, illuminata dalla luce di Rigel.', en: 'The Witch Head: a faint cloud lit by the light of Rigel.' },
    ] },
  { id: 'oceani', name: S('Le lune con un oceano', 'Moons with an ocean'),
    blurb: S('Europa, Encelado, Ganimede, Titano.', 'Europa, Enceladus, Ganymede, Titan.'), steps: [
      { to: 'europa', k: 1.4, it: 'Europa: sotto una crosta di ghiaccio c’è, con ogni probabilità, un oceano di acqua salata. La sonda Europa Clipper, lanciata nel 2024, la raggiungerà verso il 2030.', en: 'Europa: beneath a crust of ice there is, in all likelihood, an ocean of salt water. The Europa Clipper probe, launched in 2024, should reach it around 2030.' },
      { to: 'enceladus', k: 1.4, it: 'Encelado: dal polo sud escono getti di vapore e ghiaccio. La sonda Cassini li attraversò e vi trovò acqua, sali e molecole organiche.', en: 'Enceladus: jets of vapour and ice erupt from its south pole. The Cassini probe flew through them and found water, salts and organic molecules.' },
      { to: 'ganymede', k: 1.4, it: 'Ganimede, la luna più grande del Sistema Solare, più larga di Mercurio. Ha un campo magnetico proprio e indizi di un oceano nascosto sotto il ghiaccio.', en: 'Ganymede, the largest moon in the Solar System, wider than Mercury. It has a magnetic field of its own and hints of an ocean hidden under the ice.' },
      { to: 'titan', k: 1.4, it: 'Titano: laghi di metano e di etano in superficie, un’atmosfera più densa di quella terrestre e, forse, un oceano d’acqua più in basso.', en: 'Titan: lakes of methane and ethane on the surface, an atmosphere denser than Earth’s and, perhaps, an ocean of water deeper down.' },
    ] },
  { id: 'grandi', name: S('Le stelle più grandi', 'The biggest stars'),
    blurb: S('Dal Sole a Stephenson 2-18.', 'From the Sun to Stephenson 2-18.'), steps: [
      { to: 'sun', k: 1.6, it: 'Il Sole: un raggio di circa 700 000 chilometri. La Terra, in confronto, è un granello.', en: 'The Sun: a radius of about 700,000 kilometres. Earth, by comparison, is a grain of sand.' },
      { to: 's:25821', k: 1.6, it: 'Betelgeuse: centinaia di volte il raggio del Sole. È una supergigante rossa vicina alla fine della sua vita.', en: 'Betelgeuse: hundreds of times the radius of the Sun. A red supergiant near the end of its life.' },
      { to: 's:109402', k: 1.6, it: 'UY Scuti: una supergigante rossa, per anni indicata come la stella più grande. I raggi di queste stelle sono incerti e le stime cambiano.', en: 'UY Scuti: a red supergiant, for years named the biggest star. The radii of such stars are uncertain and the estimates keep changing.' },
      { to: 's:109401', k: 1.6, it: 'VY Canis Majoris: un’altra supergigante rossa gigantesca, circondata da una nebulosa di materia che ha perso nel tempo.', en: 'VY Canis Majoris: another gigantic red supergiant, wrapped in a nebula of the matter it has shed over time.' },
      { to: 's:109403', k: 1.6, it: 'Stephenson 2-18: fra le stelle più grandi che si conoscano, con un raggio stimato di oltre mille volte quello del Sole. Il valore esatto è discusso.', en: 'Stephenson 2-18: among the biggest stars known, with an estimated radius of more than a thousand times the Sun’s. The exact value is debated.' },
    ] },
  { id: 'prime', name: S('Le prime volte', 'The firsts'),
    blurb: S('Dalla prima pulsar ai pianeti visti dal telescopio Webb.', 'From the first pulsar to the planets seen by the Webb telescope.'), steps: [
      { to: 'psr1919', k: 1.2, it: 'Nel 1967 Jocelyn Bell trovò un segnale radio che pulsava con regolarità perfetta: la prima pulsar, una stella di neutroni che ruota su se stessa.', en: 'In 1967 Jocelyn Bell found a radio signal pulsing with perfect regularity: the first pulsar, a rotating neutron star.' },
      { to: 's:103171', k: 1.4, it: '51 Pegasi, 1995: Michel Mayor e Didier Queloz scoprono il primo pianeta attorno a una stella simile al Sole. Valse loro il Nobel nel 2019.', en: '51 Pegasi, 1995: Michel Mayor and Didier Queloz discover the first planet around a Sun-like star. It earned them the Nobel Prize in 2019.' },
      { to: 'exo:HD 209458', k: 1.4, it: 'HD 209458: il primo pianeta visto transitare davanti alla propria stella (1999), e poi il primo di cui si è studiata l’atmosfera.', en: 'HD 209458: the first planet seen to transit its star (1999), and later the first whose atmosphere was studied.' },
      { to: 'exo:TRAPPIST-1', k: 1.4, it: 'TRAPPIST-1, 2017: sette pianeti rocciosi attorno a una piccola stella rossa, a 40 anni luce. Tre di loro sono nella fascia in cui l’acqua liquida sarebbe possibile.', en: 'TRAPPIST-1, 2017: seven rocky planets around a small red star, 40 light-years away. Three of them lie in the zone where liquid water would be possible.' },
      { to: 'jwst', k: 1.6, it: 'Il telescopio spaziale James Webb, lanciato a Natale del 2021, studia la luce che attraversa le atmosfere degli esopianeti.', en: 'The James Webb Space Telescope, launched at Christmas 2021, studies the light that passes through the atmospheres of exoplanets.' },
      { to: 'exo:K2-18', k: 1.4, it: 'K2-18 b: nel 2023 Webb vi ha trovato metano e anidride carbonica. Altri segnali, proposti poi, sono ancora discussi.', en: 'K2-18 b: in 2023 Webb found methane and carbon dioxide there. Other signals proposed later are still debated.' },
    ] },
  { id: 'sfere', name: S('Musica delle sfere', 'Music of the spheres'), sound: true, note: true,
    blurb: S('Da Pitagora a TRAPPIST-1, ogni orbita ha la sua nota. Meglio con il suono acceso.', 'From Pythagoras to TRAPPIST-1, every orbit has its own note. Better with the sound on.'), steps: [
      { to: 'earth', k: 2, speed: 2629800, it: 'Per Pitagora i pianeti, muovendosi, suonavano. Noi possiamo dare una nota a ogni orbita: più il giro è lungo, più la nota è grave.', en: 'For Pythagoras the planets sounded as they moved. We can give every orbit a note: the longer the orbit, the lower the note.' },
      { to: 'jupiter', k: 1.4, speed: 86400, it: 'Giove e le sue lune. Io, Europa e Ganimede girano in rapporto 1:2:4, e tre note a un’ottava l’una dall’altra.', en: 'Jupiter and its moons. Io, Europa and Ganymede orbit in a ratio of 1:2:4, three notes an octave apart.' },
      { to: 'neptune', k: 1.4, speed: 315576000, it: 'Nettuno e Plutone: tre giri di Nettuno ogni due di Plutone. Fra le note, una quinta.', en: 'Neptune and Pluto: three turns of Neptune for every two of Pluto. Between the notes, a fifth.' },
      { to: 'exo:TRAPPIST-1', k: 1.4, speed: 86400, it: 'TRAPPIST-1: sette pianeti in una catena di risonanze, che dà una melodia fatta di quinte, quarte e seste.', en: 'TRAPPIST-1: seven planets in a chain of resonances, giving a melody of fifths, fourths and sixths.' },
      { to: 'vela-pulsar', k: 1.4, speed: 1, it: 'Le pulsar suonano da sole: quella delle Vele batte undici volte al secondo.', en: 'Pulsars play on their own: the Vela pulsar beats eleven times a second.' },
    ] },
  { id: 'stelle', name: S('Siamo fatti di stelle', 'We are made of stars'),
    blurb: S('Il ferro che hai nel sangue: da dove viene e come ci è arrivato.', 'The iron in your blood: where it comes from and how it got there.'), steps: [
      { to: 'm42', k: 1, it: 'Idrogeno ed elio nascono col Big Bang. Tutto il resto nasce dentro le stelle, che si formano in nubi come questa.', en: 'Hydrogen and helium were born in the Big Bang. Everything else is made inside stars, which form in clouds like this one.' },
      { to: 's:25821', k: 1.4, it: 'In una stella massiccia, il nucleo fonde elementi sempre più pesanti: carbonio, ossigeno, silicio, fino al ferro.', en: 'In a massive star, the core fuses ever heavier elements: carbon, oxygen, silicon, up to iron.' },
      { to: 'm1', k: 1, cap: S('1054 d.C.', '1054 AD'), it: 'Quando una stella massiccia esplode in supernova, spande questi elementi nello spazio. La Nebulosa del Granchio è il resto di una di queste esplosioni, vista nel 1054.', en: 'When a massive star explodes as a supernova, it scatters these elements into space. The Crab Nebula is the remnant of one such explosion, seen in 1054.' },
      { to: 'm57', k: 1, it: 'Anche le stelle come il Sole, morendo, restituiscono materia: la Nebulosa Anello è fatta degli strati esterni di una stella, ricchi di carbonio e azoto.', en: 'Stars like the Sun also give back matter as they die: the Ring Nebula is made of the outer layers of a star, rich in carbon and nitrogen.' },
      { to: 'sun', k: 1.6, it: 'Il Sole si è formato 4,6 miliardi di anni fa da una nube già arricchita da stelle precedenti.', en: 'The Sun formed 4.6 billion years ago from a cloud already enriched by earlier stars.' },
      { to: 'earth', k: 2, it: 'E la Terra: il calcio delle ossa, il ferro del sangue, l’ossigeno che respiriamo sono stati forgiati in altre stelle.', en: 'And Earth: the calcium in bones, the iron in blood, the oxygen we breathe were forged in other stars.' },
    ] },
  { id: 'toro', name: S('L’occhio del Toro', 'The eye of the Bull'),
    blurb: S('Dalle Pleiadi ad Aldebaran, fino a una supernova del 1054.', 'From the Pleiades to Aldebaran, to a supernova of 1054.'), steps: [
      { to: 'con:Tau', k: 1, con: true, it: 'Il Toro, una costellazione d’inverno tra Orione e le Pleiadi. Il suo occhio rosso è Aldebaran.', en: 'Taurus, a winter constellation between Orion and the Pleiades. Its red eye is Aldebaran.' },
      { to: 'm45', k: 1, cap: S('444 anni luce', '444 light-years'), it: 'Le Pleiadi: stelle giovani, nate insieme circa cento milioni di anni fa. A occhio nudo se ne contano sei o sette.', en: 'The Pleiades: young stars, born together about a hundred million years ago. To the naked eye you can count six or seven.' },
      { to: 's:19795', k: 1.6, cap: S('65 anni luce', '65 light-years'), it: 'Aldebaran viene dall’arabo al-dabarān, «colei che segue»: insegue le Pleiadi nel cielo. Sembra nel cuore delle Iadi, ma è molto più vicina. È una gigante arancione di massa quasi solare, con un raggio di circa 44 Soli.', en: 'Aldebaran comes from Arabic al-dabarān, “the follower”: it chases the Pleiades across the sky. It seems to sit in the heart of the Hyades, but it is much closer. It is an orange giant of nearly solar mass, with a radius of about 44 Suns.' },
      { to: 'm1', k: 1, cap: S('1054 d.C.', '1054 AD'), it: 'Nel 1054 gli astronomi cinesi videro nel Toro una «stella ospite», visibile anche di giorno per 23 giorni. Era una supernova: oggi resta la Nebulosa del Granchio, a 6 500 anni luce, con una pulsar al centro che gira 30 volte al secondo.', en: 'In 1054 Chinese astronomers saw a “guest star” in Taurus, visible even by day for 23 days. It was a supernova: what remains is the Crab Nebula, 6,500 light-years away, with a pulsar at its centre spinning 30 times a second.' },
      { to: 'sun', k: 1.6, cap: S('Fra 5 miliardi di anni', 'In 5 billion years'), it: 'Il Sole diventerà una gigante rossa come Aldebaran fra circa cinque miliardi di anni.', en: 'The Sun will become a red giant like Aldebaran in about five billion years.' },
    ] },
  { id: 'messaggi', name: S('Messaggi nel buio', 'Messages in the dark'),
    blurb: S('I saluti che abbiamo spedito nello spazio, sperando che qualcuno li trovi.', 'The greetings we have sent into space, hoping someone will find them.'), steps: [
      { to: 'pioneer10', k: 2, cap: S('1972', '1972'), it: 'Pioneer 10, 1972: sulla sonda c’è una targa d’alluminio con un uomo, una donna e la mappa del nostro posto nella galassia.', en: 'Pioneer 10, 1972: aboard the probe is an aluminium plaque with a man, a woman and a map of our place in the galaxy.' },
      { to: 'voyager1', k: 2, it: 'Le due Voyager portano un Disco d’oro: immagini, saluti in 55 lingue, suoni della Terra e musica, da Bach al blues. Voyager 1 è uscita dall’eliosfera nel 2012.', en: 'Both Voyagers carry a Golden Record: pictures, greetings in 55 languages, sounds of Earth and music, from Bach to blues. Voyager 1 left the heliosphere in 2012.' },
      { to: 'm13', k: 1, cap: S('1974', '1974'), it: 'Nel 1974 dal radiotelescopio di Arecibo partì un messaggio di 1 679 bit verso l’ammasso M13, a 25 000 anni luce. Fu soprattutto una dimostrazione tecnica.', en: 'In 1974 a message of 1,679 bits was sent from the Arecibo radio telescope towards the cluster M13, 25,000 light-years away. It was above all a technical demonstration.' },
      { to: 's:33152', k: 1.4, cap: S('2017', '2017'), it: 'La Stella di Luyten, a 12 anni luce: nel 2017 il festival Sónar le inviò musica e messaggi. Arriveranno nel 2030.', en: 'Luyten’s Star, 12 light-years away: in 2017 the Sónar festival sent it music and messages. They will arrive in 2030.' },
    ] },
  { id: 'vita', name: S('Dove potrebbe esserci vita', 'Where life might be'),
    blurb: S('I posti dove l’acqua liquida c’è, c’è stata o potrebbe esserci.', 'The places where there is, was or could be liquid water.'), steps: [
      { to: 'mars', k: 1.6, it: 'Marte: tracce di antichi fiumi e laghi. Oggi l’acqua è ghiaccio o sale nel suolo, ma in passato il clima era diverso.', en: 'Mars: traces of ancient rivers and lakes. Today water is ice or salt in the ground, but the climate was different in the past.' },
      { to: 'europa', k: 1.4, it: 'Europa: un oceano globale sotto il ghiaccio, riscaldato dalle maree di Giove.', en: 'Europa: a global ocean under the ice, warmed by Jupiter’s tides.' },
      { to: 'enceladus', k: 1.4, it: 'Encelado: un mare nascosto che sparge ciò che contiene nello spazio, e che una sonda può quindi assaggiare.', en: 'Enceladus: a hidden sea that spills its contents into space, so that a probe can taste them.' },
      { to: 'titan', k: 1.4, it: 'Titano: una chimica organica complessa, a meno 180 gradi. Una forma di vita diversa dalla nostra, se esiste, è solo un’ipotesi.', en: 'Titan: complex organic chemistry, at minus 180 degrees. A form of life unlike ours, if it exists, is only a hypothesis.' },
      { to: 'exo:Proxima Cen', k: 1.4, it: 'Proxima b: un pianeta di massa simile alla Terra nella fascia abitabile della stella più vicina. La stella ha brillamenti violenti: non sappiamo se abbia mantenuto un’atmosfera.', en: 'Proxima b: an Earth-mass planet in the habitable zone of the nearest star. The star flares violently: we do not know whether it has kept an atmosphere.' },
      { to: 'exop:TRAPPIST-1 e', k: 1.4, it: 'TRAPPIST-1 e: roccioso, di taglia terrestre, nella fascia abitabile. L’atmosfera, se c’è, la stanno cercando i telescopi.', en: 'TRAPPIST-1 e: rocky, Earth-sized, in the habitable zone. Telescopes are looking for an atmosphere, if there is one.' },
    ] },
  { id: 'futuro', name: S('Il futuro del cielo', 'The future of the sky'),
    blurb: S('Una stella polare nuova, Betelgeuse che esplode, Andromeda che arriva.', 'A new pole star, Betelgeuse exploding, Andromeda arriving.'), steps: [
      { to: 'earth', k: 2, year: 13700, con: true, it: 'Fra circa 11 700 anni, per effetto della precessione, il polo nord celeste punterà verso Vega: la stella polare non sarà più la stessa.', en: 'In about 11,700 years, because of precession, the north celestial pole will point towards Vega: the pole star will no longer be the same.' },
      { to: 's:25821', k: 1.6, year: 2026, it: 'Betelgeuse esploderà in supernova: non sappiamo quando, probabilmente entro centomila anni. Per qualche mese brillerà come la Luna piena.', en: 'Betelgeuse will explode as a supernova: we do not know when, probably within a hundred thousand years. For a few months it will shine like the full Moon.' },
      { to: 'sun', k: 1.6, year: 2026, it: 'Fra circa cinque miliardi di anni il Sole diventerà una gigante rossa, e poi una nana bianca. Molto prima, fra uno e due miliardi di anni, gli oceani terrestri evaporeranno.', en: 'In about five billion years the Sun will become a red giant, and then a white dwarf. Long before that, in one to two billion years, Earth’s oceans will evaporate.' },
      { to: 'm31', k: 1, year: 2026, it: 'Andromeda ci viene incontro a circa 110 chilometri al secondo. Le due galassie si fonderanno fra qualche miliardo di anni, ma gli studi recenti lasciano margini di incertezza.', en: 'Andromeda is approaching at about 110 kilometres per second. The two galaxies will merge in a few billion years, though recent studies leave room for uncertainty.' },
    ] },
  { id: 'viaggio', name: S('Il viaggio del Sole nella galassia', 'The Sun’s journey through the galaxy'),
    blurb: S('Anche il Sole gira. Per fare il giro della galassia ci mette 230 milioni di anni.', 'The Sun goes round too. One lap of the galaxy takes it 230 million years.'), steps: [
      { to: 'sun', k: 1.6, it: 'Il Sole non sta fermo: si muove attorno al centro della Via Lattea a circa 230 chilometri al secondo.', en: 'The Sun does not stand still: it moves around the centre of the Milky Way at about 230 kilometres per second.' },
      { to: 'sunpath', k: 1, it: 'Il suo percorso non è un cerchio perfetto: sale e scende attraverso il disco, e si sposta rispetto ai bracci.', en: 'Its path is not a perfect circle: it rises and falls through the disc, and drifts with respect to the arms.' },
      { to: 'milkyway', k: 1, pitch: 1.15, speed: -3.15576e14, it: 'Dalla nascita, il Sole ha compiuto circa venti giri. All’epoca dei dinosauri era in un’altra parte della sua orbita.', en: 'Since its birth the Sun has made about twenty turns. In the age of the dinosaurs it was in another part of its orbit.' },
      { to: 'galcenter', k: 1, speed: 1, it: 'Il centro attorno al quale tutto ruota è un buco nero supermassiccio, circondato da milioni di stelle.', en: 'The centre around which everything turns is a supermassive black hole, surrounded by millions of stars.' },
    ] },
];

const UI = {
  it: { title: 'Viaggi', guided: 'Viaggi guidati', next: 'Avanti', prev: 'Indietro', exit: 'Esci', card: 'Scheda', pause: 'Pausa', play: 'Continua', step: 'Tappa', of: 'di', sound: 'Con il suono acceso', start: 'Parti' },
  en: { title: 'Journeys', guided: 'Guided journeys', next: 'Next', prev: 'Back', exit: 'Exit', card: 'Card', pause: 'Pause', play: 'Resume', step: 'Stop', of: 'of', sound: 'With sound on', start: 'Start' },
};
const u = (k) => UI[getLang()][k];
const tx = (o) => o[getLang()] ?? o.it;

export class Tours {
  constructor(app) {
    this.app = app; this.tour = null; this.i = 0; this.auto = true; this.timer = 0; this.pn = null; this._giro = 0; this._giunta = false; this._muta = -1;
    this._build();
    app.on('frame', (view, dt) => this._frame(view, dt));
    onLang(() => { this._buildList(); this._refreshBar(); });
    // Il dito esplora e il viaggio continua: a fermarlo è «Pausa». Aspetta da solo soltanto se si parte per un altro posto (il percorso in alto, la ricerca, due tocchi su un altro corpo)
    app.nav.on('flightstart', () => { const f = app.nav.flight; if (this.tour && this.auto && f && !f.guida) this.ferma(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this._rientra(); });
  }
  get active() { return !!this.tour; }

  _build() {
    this.bar = el('div', { id: 'tourbar', hidden: true });
    document.getElementById('app').append(this.bar);
    // il mirino che inquadra ciò che stai per vedere, e la scritta grande (una data, una distanza) della tappa
    this.ret = el('div', { id: 'tour-ret' }, el('i'), el('i'), el('i'), el('i'));
    this.big = el('div', { id: 'tour-big', 'aria-hidden': 'true' });
    document.getElementById('app').append(this.ret, this.big);
    this._ent = null; this._retT = 0; this._arrived = 0;
  }
  // il mirino segue il corpo della tappa: resta mentre la camera arriva e per un paio di secondi dopo, poi si dissolve
  _frame(view, dt = 0.016) {
    const ret = this.ret; if (!ret) return;
    const e = this.tour && this._ent;
    let a = 0;
    if (e) {
      const sp = this.app.ui && this.app.ui._proj(e.dpos, view);
      if (sp && Math.abs(sp.nx) < 1.05 && Math.abs(sp.ny) < 1.05) {
        const rpx = e.screen ? e.screen.rpx : 0;
        const size = Math.max(54, Math.min(220, rpx * 2 + 34));
        ret.style.transform = `translate(${sp.x - size / 2}px, ${sp.y - size / 2}px)`; ret.style.width = ret.style.height = size + 'px';
        if (this.app.nav.flight) this._arrived = 0; else this._arrived += dt;
        const since = this._arrived;
        a = since > 2.2 ? Math.max(0, 1 - (since - 2.2) / 0.8) : 1;
      }
    }
    ret.style.opacity = a;
  }
  _buildList() { if (this.pn) { const b = this.pn.body, y = b.scrollTop; b.innerHTML = ''; b.classList.add('fermo'); this._fill(b); b.scrollTop = y; this.pn.setTitle(u('title')); } }
  _fill(box) {
    const L = getLang();
    box.append(el('p', { class: 'kp-note' }, L === 'it' ? 'Percorsi con tappe, testo e musica. Tocca per partire: mentre il viaggio va avanti puoi esplorare con il dito, e fermarti con «Pausa».' : 'Journeys with stops, text and music. Tap to start: explore with a finger while the journey goes on, and use “Pause” to stop.'));
    const HUE = [215, 160, 35, 285, 45, 18, 190, 330, 6, 150, 238, 205];
    const card = (i, icon, name, blurb, meta, run) => el('button', { class: 'tour-card', style: `--hue:${HUE[i % HUE.length]};--i:${i}`, onclick: run },
      el('span', { class: 'hc-i', html: ICONS[icon] }), el('span', { class: 'tc-n' }, name), el('span', { class: 'tc-b' }, blurb), el('span', { class: 'tc-m' }, ...meta.map((m) => el('span', {}, m))));
    // i viaggi costruiti da te, e il modo per costruirne uno: in cima se ne hai, se no in fondo
    const ed = this.app.editor, mine = !!ed && ed.list.length > 0;
    const miei = () => {
      box.append(el('h3', {}, L === 'it' ? 'I miei viaggi' : 'My journeys')); ed.cards(box);
      box.append(card(7, 'plus', L === 'it' ? 'Costruisci un viaggio' : 'Build a journey', L === 'it' ? 'Scegli dove andare, scrivi due righe per ogni tappa e mandalo a chi vuoi.' : 'Choose where to go, write a couple of lines for each stop and send it to anyone you like.', [L === 'it' ? 'tuo' : 'yours'], () => { this.closeList(); ed.open(); }));
    };
    if (mine) { miei(); box.append(el('h3', {}, u('guided'))); }
    box.append(card(0, 'swap', L === 'it' ? 'Confronti in scala' : 'Scale comparisons', L === 'it' ? 'Metti i corpi in fila alle dimensioni vere e scopri quanto peseresti.' : 'Line bodies up at true size and see what you would weigh.', [L === 'it' ? 'interattivo' : 'interactive'], () => { this.closeList(); this.app.compare.open(); }));
    TOURS.forEach((T, i) => {
      const n = T.steps.length, secs = T.steps.reduce((a, s) => a + Math.max(4.5, tx({ it: s.it, en: s.en }).split(/\s+/).length * 0.45) + 1.2, 0);      // il passo di Rigel, più il respiro fra una tappa e l'altra
      const meta = T.intro ? [L === 'it' ? '3 min' : '1 min'] : [`${n} ${L === 'it' ? 'tappe' : 'stops'}`, `${Math.max(1, Math.round(secs / 60))} min`];
      if (T.sound) meta.push(u('sound'));
      box.append(card(i + 1, T.intro ? 'eye' : 'route', tx(T.name), tx(T.blurb), meta, () => this.start(T.id)));
    });
    if (ed && !mine) miei();
  }
  openList() { this.pn = this.app.panels.open({ id: 'tours', title: u('title'), icon: 'route', hue: 215, build: (b) => this._fill(b), onClose: () => { this.pn = null; } }); }
  closeList() { if (this.pn) this.pn.close(); }

  start(id) {
    const ed = this.app.editor, mine = typeof id === 'string' && ed ? ed.get(id) : null;
    const T = (id && typeof id === 'object') ? id : (TOURS.find((x) => x.id === id) || (mine && ed.asTour(mine))); if (!T) return;
    if (!T.intro && T.steps && !T.steps.length) { if (mine) ed.edit(mine); return; }          // un viaggio tuo ancora senza tappe: si apre per aggiungerle (il volo d'apertura di tappe non ne ha, ed è giusto così)
    this.closeList();
    const app = this.app;
    if (T.intro) { if (this.tour) this.stop(); app.intro.start(); return; }
    if (this.tour) this.stop(true);
    if (app.studio) app.studio.lascia(); if (app.sky && app.sky.active) app.sky.exit(true);
    if (app.ui && app.ui.closeSheet) app.ui.closeSheet();
    this.tour = T; this.i = 0; this.auto = true;
    if (app.supernova) app.supernova.lascia(); this._saved = { layers: { ...app.layers }, jd: app.jd, speed: app.speed, playing: app.playing, tru: !!(app.ui && app.ui.s.scaleTrue), tav: !!app.nav.tavola };
    this._touched = false;
    this._suono = T.sound && app.sound ? app.sound.prestito() : null; if (this._suono) app.sound.enable(true);
    this.bar.hidden = false; document.getElementById('hud').classList.add('touring');
    if (!(app.studio && app.studio.busy)) app.panels.push('viaggio', () => this.stop(), true);      // mentre lo Studio lo registra, Indietro annulla la registrazione
    this._go(0);
  }
  stop(silent) {
    const app = this.app; clearTimeout(this.timer);
    if (!this.tour) return;
    const T = this.tour; this.tour = null; this._said = null; this._ent = null; this._cap(null); app.nav.lascia(true);
    if (app.rigel) app.rigel.stop();
    this.bar.hidden = true; document.getElementById('hud').classList.remove('touring'); app.panels.pop('viaggio');
    if (this._saved) {
      Object.assign(app.layers, { constellations: this._saved.layers.constellations });
      app.jd = jdFromMs(Date.now()); app.speed = 1; app.playing = true;
      if (T.custom) { if (app.ui) { app.ui.s.scaleTrue = this._saved.tru; app.mixTarget = this._saved.tru ? 1 : 0; } app.nav.tavola = this._saved.tav; }
      if (app.ui) { app.ui.updateTime(true); app.ui.updateFabs(); }
    }
    if (this._suono) { this._suono(); this._suono = null; }
    app.emit('tourend', T, !!silent);
  }
  ferma() { if (!this.tour || !this.auto) return; this.auto = false; clearTimeout(this.timer); this.app.nav.lascia(); if (this.app.rigel) this.app.rigel.stop(); this._refreshBar(); }
  // la voce, accesa o spenta anche a metà strada: dal tasto nella barra o dai comandi dell'audio (senza un viaggio in corso è solo la scelta per i prossimi)
  voce(v) {
    const s = this.tour && this.tour.steps[this.i]; this.app.rigel.setAuto(v); if (!s) return;
    clearTimeout(this.timer); this._said = null; this._refreshBar(); this._speak(s, this.i); this._riparti();
  }
  // dopo aver cambiato qualcosa a metà tappa si rifanno i conti di quando passare alla prossima; se si sta ancora volando ci pensa l'arrivo
  _riparti() { const f = this.app.nav.flight; if (this.auto && (this._giunta || !f || !f.guida)) this._after(); }
  // Fuori dall'app il viaggio aspetta, e tornando la voce riprende la tappa da capo. Prima andava avanti a tempo: Rigel ricominciava a parlare da solo, con il telefono in tasca
  _rientra() { const T = this.tour, s = T && T.steps[this.i]; if (!s || this._muta !== this.i) return; this._speak(s, this.i); this._riparti(); }
  // di nuovo l'inquadratura della tappa, dopo averla esplorata
  torna() { const T = this.tour, s = T && T.steps[this.i], e = this._ent; if (e && !this.app.nav.flight) this.app.fly(e, { ...this.viewOf(s, e, T.custom), guida: true }); }
  _go(i) {
    const T = this.tour; if (!T) return;
    i = Math.max(0, Math.min(T.steps.length - 1, i)); this.i = i;
    const s = T.steps[i], app = this.app;
    clearTimeout(this.timer); this._giro++; this._giunta = false; if (app.rigel) app.rigel.stop();
    if (s.year !== undefined) { app.jd = Y(s.year); app.speed = s.speed ?? 1; app.playing = true; this._touched = true; }
    else if (s.jd !== undefined) { app.jd = s.jd; app.speed = s.speed ?? 1; app.playing = true; this._touched = true; }
    else if (T.custom && this._touched) { app.jd = jdFromMs(Date.now()); app.speed = 1; app.playing = true; this._touched = false; }     // una tappa senza data torna all'adesso
    else if (s.speed !== undefined) { app.speed = s.speed; app.playing = true; }
    app.layers.constellations = !!s.con;
    if (T.custom) {                                                         // i viaggi costruiti da te ricordano anche scala vera e tavola
      if (app.ui) { app.ui.s.scaleTrue = !!s.tru; app.mixTarget = s.tru ? 1 : 0; app.ui.updateFabs(); }
      app.nav.tavola = !!s.tav;
    }
    const ent = app.find(s.to);
    if (!ent) { console.warn('tappa senza corpo', s.to); this._after(0); return; }
    if (app.ui) { app.ui.updateTime(true); app.ui.select(ent); }
    const fo = this.viewOf(s, ent, T.custom);
    this._ent = ent; this._arrived = 0;
    this._cap(s);
    app.fly(ent, { ...fo, guida: true, rientra: this.auto, onDone: () => this._after() });
    this._refreshBar();
    this._speak(s, i);
  }
  // da dove si guarda una tappa: la vista salvata o, se non c'è, quella che sceglie Kosmico
  viewOf(s, ent, custom) {
    const app = this.app, dist = s.dist ?? (app.ui ? app.ui.cat.viewDistFor(ent) * (s.k ?? 1) : undefined);
    // una costellazione: la camera si mette dalla parte opposta e guarda verso di lei, da lontano, così le linee fanno da sfondo
    if (s.dist === undefined && s.to.startsWith('con:')) { const c = app.constellations.centers.find((x) => x.abbr === s.to.slice(4)); if (c) { const a = app.nav.anglesFor(c.dir.map((x) => -x), ent, 4e8); return { dist: 4e8 * (s.k ?? 1), yaw: a.yaw, pitch: a.pitch }; } }
    return { dist, yaw: s.yaw, pitch: s.pitch, ...(custom && s.yaw === undefined ? app.inLuce(ent, dist) : {}) };      // una tappa aggiunta per nome si guarda dalla parte del Sole
  }
  _cap(s) {
    const b = this.big; if (!b) return;
    b.classList.remove('on');
    const t = s && s.cap ? tx(s.cap) : '';
    clearTimeout(this._capT);
    if (!t) { b.textContent = ''; return; }
    this._capT = setTimeout(() => this.scritta(s), 500);
  }
  // una riga sola: se è lunga si rimpicciolisce quanto basta
  scritta(s) {
    const b = this.big, t = s && s.cap ? tx(s.cap) : ''; b.textContent = t; b.style.fontSize = ''; b.classList.toggle('on', !!t);
    if (t && b.scrollWidth > b.clientWidth) b.style.fontSize = Math.floor(parseFloat(getComputedStyle(b).fontSize) * b.clientWidth / b.scrollWidth * 0.98) + 'px';
  }
  // la voce racconta la tappa (se l'hai accesa); `_said` dice quando ha finito, così il viaggio non va avanti a metà frase
  _speak(s, i) {
    const rg = this.app.rigel; this._said = null; this._muta = -1;
    if (!rg || !rg.auto) return;
    const node = this.bar.querySelector('.tour-txt'), text = tx({ it: s.it, en: s.en });
    this._saidAt = Date.now();
    this._said = rg.narrate(text, node, 'tour');                     // solo la tappa: la voce non si presenta
    if (this._said) this._said.then((ok) => { if (!ok && document.hidden && this.i === i) this._muta = i; });       // si è usciti dall'app a metà frase: la si ridice tornando
  }
  _after() {
    const T = this.tour; if (!T) return;
    const s = T.steps[this.i], words = tx({ it: s.it, en: s.en }).split(/\s+/).length;
    clearTimeout(this.timer); this._giunta = true; const giro = ++this._giro;                 // vale solo l'ultimo conto: spegnendo la voce a metà ne restavano due, e il viaggio saltava una tappa
    if (!this.auto) return;
    const go = () => {
      if (this.tour !== T || !this.auto || giro !== this._giro) return;
      if (this.app.nav.inMano || document.hidden) { this.timer = setTimeout(go, 300); return; }                  // il dito sta esplorando (il corpo non gli si toglie da sotto, si riparte appena si alza) o l'app è in secondo piano
      if (this.i < T.steps.length - 1) this._go(this.i + 1); else this._finish();
    };
    const minMs = Math.max(4500, words * 330) * (T.pace || 1);              // «adagio», «andante», «allegro»: lo sceglie chi costruisce il viaggio
    if (this._said) {
      const t0 = this._saidAt || Date.now();
      this._said.then((ok) => {
        if (this.tour !== T || giro !== this._giro || !this.auto) return;
        const spent = Date.now() - t0;
        this.timer = setTimeout(go, ok ? Math.max(1200, minMs * 0.55 - spent) : minMs * 0.5);         // la voce ha finito (o è stata fermata): una breve pausa e si prosegue
      });
      return;
    }
    this.timer = setTimeout(go, minMs);
  }
  // fine del viaggio: con la voce accesa, una frase di chiusura prima che la barra scompaia
  _finish() {
    const T = this.tour, rg = this.app.rigel;
    if (rg && rg.auto) { rg.say(parts(FRASI.fineViaggio[getLang()] || FRASI.fineViaggio.it), { id: 'tour' }).then(() => { if (this.tour === T) this.stop(); }); return; }
    this.stop();
  }
  _refreshBar() {
    const T = this.tour; if (!T) return;
    const s = T.steps[this.i], n = T.steps.length;
    this.bar.innerHTML = '';
    const rg = this.app.rigel, txt = el('p', { class: 'tour-txt' + (rg && rg.auto ? ' rg-live' : '') }, s[getLang()] ?? s.it);
    if (rg && rg.auto) rg.decorate(txt, s[getLang()] ?? s.it, 'tour');
    const meta = el('div', { class: 'tour-meta' }, el('span', {}, `${tx(T.name)} · ${u('step')} ${this.i + 1} ${u('of')} ${n}`));
    const prog = el('div', { class: 'tour-prog' }); const fill = el('i'); fill.style.width = ((this.i + 1) / n * 100) + '%'; prog.append(fill);
    const btns = el('div', { class: 'tour-btns' },
      el('button', { class: 'ib', html: ICONS.left, 'aria-label': u('prev'), onclick: () => { this.auto = false; this._go(this.i - 1); } }),
      el('button', { class: 'ib', html: this.auto ? ICONS.pause : ICONS.play, 'aria-label': this.auto ? u('pause') : u('play'), onclick: () => { if (this.auto) { this.ferma(); return; } this.auto = true; this._speak(s, this.i); this._riparti(); this._refreshBar(); } }),
      el('button', { class: 'ib', html: ICONS.right, 'aria-label': u('next'), onclick: () => { if (this.i < n - 1) this._go(this.i + 1); else this.stop(); } }),
      el('button', { class: 'btn', onclick: () => { const e = this.app.find(s.to); if (e && this.app.ui) { this.auto = false; clearTimeout(this.timer); this.app.ui.select(e); this.app.ui.openSheet(); this._refreshBar(); } } }, u('card')),
      this.app.editor && this.app.editor.get(T.id)                     // un viaggio tuo si ritocca da qui, alla tappa che stai guardando (il video si fa dalla sua scheda)
        ? el('button', { class: 'ib', html: ICONS.edit, 'aria-label': getLang() === 'it' ? 'Personalizza questo viaggio' : 'Customise this journey', onclick: () => this.app.editor.fromTour(T.id, this.i) })
        : el('button', { class: 'ib', html: ICONS.camera, 'aria-label': getLang() === 'it' ? 'Fai un video di questo viaggio' : 'Make a video of this journey', onclick: () => { if (T.id && this.app.features.studio) { const id = T.id; this.stop(true); this.app.studio.start({ move: 'tour:' + id }); } } }),
      el('button', { class: 'ib', html: ICONS.close, 'aria-label': u('exit'), onclick: () => this.stop() }));
    if (rg && rg.supported) {
      const on = rg.auto, vb = el('button', { class: 'ib' + (on ? ' rg-on' : ''), html: on ? ICONS.volume : ICONS.soundOff, 'aria-label': getLang() === 'it' ? (on ? 'Spegni la voce' : 'Accendi la voce') : (on ? 'Turn the voice off' : 'Turn the voice on'), title: getLang() === 'it' ? 'Voce' : 'Voice',
        onclick: () => this.voce(!rg.cfg.auto) });
      btns.insertBefore(vb, btns.lastChild);
    }
    this.bar.append(meta, txt, prog, btns);
  }
}
