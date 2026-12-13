// Prova dei calcoli della voce (kosmico/js/voci.js), senza browser: come si pulisce e si taglia un testo per la sintesi vocale,
// quali voci del telefono suonano da uomo, quale si sceglie da sola (maschile, naturale, utilizzabile anche senza rete), pause e scelte salvate.
// Uso: node tools/kosmico/prova-voce.mjs
import { speakable, parts, gapAfter, voiceGender, voiceRank, sortVoices, pickVoice, voiceLabel, voiceId, describeVoice, summarizeVoices, migrateVoiceCfg, VOICE_DEFAULTS, chiave, recitabile, clipKeys, clipPath, FRASI } from '../../kosmico/js/voci.js';

let fail = 0;
const ok = (nome, cond, extra) => { console.log((cond ? 'ok   ' : 'FAIL ') + nome + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!cond) fail++; };
const V = (name, o = {}) => ({ name, voiceURI: o.uri || name, lang: o.lang || 'it-IT', localService: o.net ? false : true });

// ---- testo → parlato
{
  const s = speakable('Il Sole dista 149 600 000 km. Una luce di 10⁹ anni, a 25 °C, con il 50 % di nubi → bello. La «Via Lattea» — vasta (davvero) ✨');
  ok('numeri a gruppi di tre cifre uniti', /149600000 chilometri/.test(s), s);
  ok('potenze lette a parole', /10 alla nona/.test(s), s);
  ok('gradi, percentuali, frecce', /25 gradi Celsius/.test(s) && /50 per cento/.test(s) && /→/.test(s) === false && /verso/.test(s), s);
  ok('virgolette, trattini, parentesi ed emoji spariscono', !/[«»—()✨]/.test(s) && /Via Lattea, vasta, davvero/.test(s), s);
  ok('inglese: unità e potenze', speakable('10⁹ yr at 25 °C, 3 km/s', 'en') === '10 to the ninth yr at 25 degrees Celsius, 3 kilometres per second', speakable('10⁹ yr at 25 °C, 3 km/s', 'en'));
  ok('«1,5 UA» e «2.5» non si spezzano', speakable('a 1,5 UA, 2.5 volte') === 'a 1,5 unità astronomiche, 2.5 volte');
}
// ---- frasi: poche, intere, senza spezzare i numeri
{
  const t = 'Rigel è una supergigante blu a circa 860 anni luce. È decine di migliaia di volte più luminosa del Sole. Il suo nome viene dall’arabo «rijl», il piede.';
  const p = parts(t);
  ok('ogni frase è un pezzo (le brevi si uniscono alla vicina)', p.length >= 2 && p.length <= 3 && p.join(' ') === t.replace(/\s+/g, ' '), p);
  ok('«600.000» non è una fine di frase', parts('Sono 600.000 chilometri. Davvero lontano da qui, in mezzo al niente.').length <= 2 && parts('Sono 600.000 chilometri.')[0] === 'Sono 600.000 chilometri.');
  const lunga = 'Una frase molto lunga che continua, e continua ancora, con tante virgole e tante parole, perché il testo di una scheda può essere così, e la voce deve poter respirare, ' + 'senza fermarsi a metà di un numero come 1,5 o di un nome come Alpha Centauri, finché non arriva il punto finale della frase.';
  const pl = parts(lunga);
  ok('una frase molto lunga si taglia alle virgole, non nei numeri', pl.length >= 2 && pl.every((x) => x.length <= 200) && pl.join(' ') === lunga && pl.some((x) => /1,5 o/.test(x)), pl.map((x) => x.length));
  ok('una frase di 190 caratteri resta intera (prima si tagliava a 170)', parts('Questa è una frase che sta tutta in un pezzo solo, perché è lunga ma non troppo, e la voce la legge con il suo tono naturale dall’inizio alla fine senza fermarsi mai, nemmeno una volta, fino al punto.').length === 1);
  ok('testo vuoto: nessun pezzo', parts('').length === 0 && parts('   ').length === 0 && parts(null).length === 0);
  ok('due frasi brevissime si uniscono', parts('Sì. Davvero.').length === 1);
}
// ---- pause tra i pezzi
ok('pausa lunga a fine frase', [gapAfter('Fine.'), gapAfter('Davvero?'), gapAfter('Basta!»'), gapAfter('E poi…'), gapAfter('Chiuso.” ')].every((g) => g === 420));
ok('pausa breve dopo una virgola', [gapAfter('Siamo qui,'), gapAfter('Così:'), gapAfter('uno;'), gapAfter('senza segni')].every((g) => g === 170));

// ---- chi parla: uomo o donna
{
  const caso = (v, g) => ok(`«${v.name}${v.voiceURI !== v.name ? ' ' + v.voiceURI : ''}» → ${g || 'non lo dice'}`, voiceGender(v) === g, voiceGender(v));
  caso(V('Luca'), 'm'); caso(V('Alice'), 'f'); caso(V('Federica (Premium)'), 'f');
  caso(V('Microsoft Diego Online (Natural) - Italian (Italy)', { net: true }), 'm'); caso(V('Microsoft Elsa Online (Natural) - Italian (Italy)', { net: true }), 'f');
  caso(V('Google italiano', { net: true }), 'f');
  caso(V('Italian Italy', { uri: 'it-it-x-itc#male_1-local', lang: 'it_IT' }), 'm'); caso(V('Italian Italy', { uri: 'it-it-x-itb#female_2-network', lang: 'it_IT', net: true }), 'f');
  caso(V('it-IT-SMTf00'), 'f'); caso(V('it-IT-SMTm00'), 'm');
  caso(V('Italian Italy', { lang: 'it_IT' }), null); caso(V('Test Italiano'), null); caso(V('italiano (Italia)'), null);
  caso(V('Test Uomo'), 'm'); caso(V('Voce femminile 2'), 'f');
  caso(V('Google UK English Male', { lang: 'en-GB', net: true }), 'm'); caso(V('Google UK English Female', { lang: 'en-GB', net: true }), 'f');
  caso(V('Daniel', { lang: 'en-GB' }), 'm'); caso(V('Samantha', { lang: 'en-US' }), 'f');
  caso(V('Manuela'), null);                                          // «man» dentro un altro nome non conta
}
// ---- quale voce si sceglie da sola
{
  const donnaLocale = V('Italian Italy', { uri: 'it-it-x-itb#female_1-local', lang: 'it_IT' });
  const uomoRete = V('Italian Italy', { uri: 'it-it-x-itc#male_1-network', lang: 'it_IT', net: true });
  const uomoLocale = V('Italian Italy', { uri: 'it-it-x-ite#male_2-local', lang: 'it_IT' });
  const ignota = V('Italian Italy', { uri: 'it-it-x-itd-local', lang: 'it_IT' });
  const lista = [donnaLocale, ignota, uomoRete, uomoLocale];
  ok('la voce da uomo in rete vince quando c’è rete', voiceId(pickVoice(sortVoices(lista), '', { online: true })) === 'it-it-x-itc#male_1-network');
  ok('senza rete: la voce da uomo che funziona anche senza rete', voiceId(pickVoice(sortVoices(lista, { online: false }), '', { online: false })) === 'it-it-x-ite#male_2-local');
  ok('senza rete e solo voci in rete: le usa comunque (meglio un tentativo del silenzio)', voiceId(pickVoice([uomoRete], '', { online: false })) === 'it-it-x-itc#male_1-network');
  ok('tra donna e voce che non dice il genere, vince la seconda (potrebbe essere un uomo)', voiceId(pickVoice([donnaLocale, ignota], '')) === 'it-it-x-itd-local');
  ok('solo voci femminili: ne sceglie comunque una', pickVoice([donnaLocale], '') === donnaLocale);
  ok('la voce scelta dall’utente vince, per voiceURI', pickVoice(lista, 'it-it-x-itb#female_1-local') === donnaLocale);
  ok('la voce scelta in una versione precedente (per nome) si ritrova', pickVoice([V('Luca'), V('Alice')], 'Alice').name === 'Alice');
  ok('se la voce scelta non c’è più, torna la migliore', voiceId(pickVoice(lista, 'sparita')) === 'it-it-x-itc#male_1-network');
  ok('elenco vuoto: nessuna voce', pickVoice([], '') === null && pickVoice(null, '') === null);
  ok('«Natural» e «Premium» valgono più di «Compact»', voiceRank(V('Luca (Premium)')) > voiceRank(V('Luca')) && voiceRank(V('Luca')) > voiceRank(V('Luca compact')));
  ok('la lingua giusta pesa un poco', voiceRank(V('Luca', { lang: 'it-IT' })) > voiceRank(V('Luca', { lang: 'it-CH' })));
  const s = summarizeVoices(lista);
  ok('riepilogo: 4 voci, 2 uomini, 1 donna, 1 senza genere', s.n === 4 && s.male === 2 && s.female === 1 && s.unknown === 1 && s.hasMale && !s.allFemale, s);
  ok('riepilogo: solo donne', summarizeVoices([donnaLocale, V('Alice')]).allFemale === true && summarizeVoices([]).allFemale === false);
  ok('etichetta: nome, genere e dove sta', voiceLabel(V('Luca'), true) === 'Luca · maschile, sul telefono' && voiceLabel(V('Google italiano', { net: true }), true) === 'Google italiano · femminile, in rete' && voiceLabel(V('Italian Italy', { lang: 'it_IT' }), true, 2) === 'Italian Italy 2 · sul telefono' && voiceLabel(V('Daniel', { lang: 'en-GB' }), false) === 'Daniel · male, on the phone', voiceLabel(V('Luca'), true));
  ok('descrizione per la diagnostica', describeVoice(uomoRete) === 'Italian Italy [it-it-x-itc#male_1-network] · it_IT · in rete · m' && describeVoice(V('Luca')) === 'Luca · it-IT · sul telefono · m', describeVoice(uomoRete));
}
// ---- scelte salvate
{
  const d = VOICE_DEFAULTS;
  ok('calda e pacata: più lenta del normale, quasi al tono naturale', d.rate < 1 && d.rate >= 0.8 && d.pitch <= 1 && d.pitch >= 0.9, d);
  const m1 = migrateVoiceCfg({ auto: true, name: 'Alice', rate: 0.9, pitch: 0.8 });
  ok('scelte di prima non toccate: passano ai valori nuovi, il resto resta', m1.pitch === d.pitch && m1.rate === d.rate && m1.auto === true && m1.name === 'Alice' && m1.v === d.v, m1);
  const m2 = migrateVoiceCfg({ rate: 1.05, pitch: 0.7 });
  ok('scelte di prima cambiate a mano: restano', m2.rate === 1.05 && m2.pitch === 0.7 && m2.v === d.v, m2);
  const m3 = migrateVoiceCfg({ v: 2, rate: 0.9, pitch: 0.8 });
  ok('scelte già nel formato nuovo: non si toccano', m3.rate === 0.9 && m3.pitch === 0.8, m3);
  const m4 = migrateVoiceCfg(null);
  ok('niente di salvato: valori nuovi, voce spenta', m4.auto === false && m4.rate === d.rate && m4.pitch === d.pitch && m4.name === '', m4);
  ok('migrare due volte dà lo stesso risultato', JSON.stringify(migrateVoiceCfg(m1)) === JSON.stringify(m1));
}

// ---- la voce registrata: le chiavi, la copertura, la pronuncia
{
  const frase = 'Siamo qui. Un granello azzurro, appeso a un raggio di Sole.';
  ok('la chiave di un testo non cambia mai (i file registrati si chiamano così)', chiave(speakable(frase)) === 'g3shk8lhwl' && chiave(speakable('Prenditi un respiro: non c’è fretta.')) === '11zv71kq46a', [chiave(speakable(frase)), chiave(speakable('Prenditi un respiro: non c’è fretta.'))]);
  ok('chiavi corte, in base 36', /^[0-9a-z]{1,11}$/.test(chiave(frase)) && chiave('a') !== chiave('b') && chiave('') === chiave(null));
  ok('testi quasi uguali, chiavi diverse', new Set(['Il Sole.', 'Il Sole', 'il Sole.', 'Il  Sole.', 'Il Sole!'].map(chiave)).size === 5);
  const idx = { [chiave(speakable('Prima frase.'))]: 3000, [chiave(speakable('Seconda frase.'))]: 2500 };
  const c1 = clipKeys(['Prima frase.', 'Seconda frase.'], 'it', idx), c2 = clipKeys(['Prima frase.', 'Terza frase.'], 'it', idx);
  ok('tutti registrati: sì', c1.ok && c1.keys.length === 2 && c1.keys[0] === chiave('Prima frase.'), c1);
  ok('ne manca uno: no (si legge tutto con la voce del telefono, mai a metà)', !c2.ok);
  ok('niente indice o elenco vuoto: no', !clipKeys(['Prima frase.'], 'it', null).ok && !clipKeys([], 'it', idx).ok && !clipKeys(['Prima frase.'], 'it', undefined).ok);
  ok('un pezzo senza parole non ha bisogno di registrazione', clipKeys(['Prima frase.', '✨'], 'it', idx).ok && clipKeys(['Prima frase.', '✨'], 'it', idx).keys[1] === '');
  ok('i numeri sono quelli parlati: «26 000» e «26000» hanno la stessa chiave', clipKeys(['A 26 000 anni luce.'], 'it', {}).keys[0] === clipKeys(['A 26000 anni luce.'], 'it', {}).keys[0]);
  ok('«Rigel» si dice «Righel», ma la chiave resta quella del testo sullo schermo', recitabile('Rigel è una stella.') === 'Righel è una stella.' && speakable('Rigel è una stella.') === 'Rigel è una stella.' && recitabile('Rigelio e Orione.') === 'Rigelio e Orione.' && recitabile('Rigel is a star.', 'en') === 'Rigel is a star.');
  ok('il file di una registrazione', clipPath('abc', 'it') === 'voce/it/abc.mp3' && clipPath('abc', 'en') === 'voce/en/abc.mp3' && clipPath('abc') === 'voce/it/abc.mp3');
  ok('le frasi fisse hanno italiano e inglese e stanno in un pezzo solo', ['demo', 'fineViaggio'].every((k) => FRASI[k].it && FRASI[k].en && parts(FRASI[k].it).length >= 1 && parts(FRASI[k].it).length <= 2), FRASI.fineViaggio);
  ok('la voce registrata è accesa di serie, e chi la spegne resta spento', VOICE_DEFAULTS.rec === true && migrateVoiceCfg(null).rec === true && migrateVoiceCfg({ rec: false, v: 2 }).rec === false && migrateVoiceCfg({ auto: true, rate: 0.9, pitch: 0.8 }).rec === true);
}

console.log(fail ? `\n${fail} PROVE FALLITE` : '\nTUTTE LE PROVE SUPERATE');
process.exit(fail ? 1 : 0);
