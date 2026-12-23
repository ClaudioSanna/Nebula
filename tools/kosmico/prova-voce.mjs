// Prova dei calcoli della voce (kosmico/js/voci.js), senza browser: come si pulisce e si taglia un testo per la voce, pause, scelte salvate
// e chiavi delle registrazioni (l'unica voce è Rigel, quella registrata: nessuna voce del telefono).
// Uso: node tools/kosmico/prova-voce.mjs
import { readdirSync, readFileSync } from 'node:fs';
import { speakable, parts, gapAfter, migrateVoiceCfg, VOICE_DEFAULTS, chiave, recitabile, clipKeys, clipPath, FRASI, passo, silenzio } from '../../kosmico/js/voci.js';

let fail = 0;
const ok = (nome, cond, extra) => { console.log((cond ? 'ok   ' : 'FAIL ') + nome + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!cond) fail++; };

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

// ---- scelte salvate
{
  const d = VOICE_DEFAULTS;
  ok('calda e pacata: più lenta del normale', d.rate < 1 && d.rate >= 0.8, d);
  const m1 = migrateVoiceCfg({ auto: true, rate: 0.9 });
  ok('scelte di prima non toccate: passano ai valori nuovi, il resto resta', m1.rate === d.rate && m1.auto === true && m1.v === d.v, m1);
  const m2 = migrateVoiceCfg({ rate: 1.05 });
  ok('scelte di prima cambiate a mano: restano', m2.rate === 1.05 && m2.v === d.v, m2);
  const m3 = migrateVoiceCfg({ v: 2, rate: 0.9 });
  ok('scelte già nel formato 2: la velocità non si tocca', m3.rate === 0.9 && m3.v === d.v, m3);
  const m4 = migrateVoiceCfg(null);
  ok('niente di salvato: valori nuovi, viaggi a voce spenti, apertura a voce accesa', m4.auto === false && m4.rate === d.rate && m4.introVoice === true, m4);
  const m5 = migrateVoiceCfg({ v: 2, name: 'Alice', pitch: 0.8, rec: false, auto: true });
  ok('le scelte della voce del telefono (nome, tono, «voce registrata» spenta) non esistono più', !('name' in m5) && !('pitch' in m5) && !('rec' in m5) && m5.auto === true, m5);
  ok('migrare due volte dà lo stesso risultato', JSON.stringify(migrateVoiceCfg(m1)) === JSON.stringify(m1));
}

// ---- il silenzio che sblocca il lettore e la velocità: la voce deve uscire com'è nel file (il suono vero lo controlla prova-uscita-voce.cjs)
{
  const b = Buffer.from(silenzio().split(',')[1], 'base64'), dir = new URL('../../kosmico/js/', import.meta.url), altri = readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'voci.js' && readFileSync(new URL(f, dir), 'utf8').includes('data:audio'));
  ok('silenzio di sblocco: un WAV vero, a un canale, mai più basso delle registrazioni', b.toString('latin1', 0, 4) === 'RIFF' && b.readUInt32LE(4) === b.length - 8 && b.readUInt16LE(22) === 1 && b.readUInt32LE(24) >= 44100 && b.readUInt32LE(40) === b.length - 44 && b.subarray(44).every((x) => x === 0), { hz: b.readUInt32LE(24) });
  ok('nessun altro suono scritto nel codice', altri.length === 0, altri);
  ok('vicino alla velocità naturale la voce non si rielabora, più lontano sì', [0.86, 0.88, 0.9].every((r) => passo(r) === 1) && passo(1) > 1.1 && passo(0.6) === 0.75 && passo(1.2) === 1.3, [0.86, 0.9, 1, 0.6, 1.2].map((r) => +passo(r).toFixed(2)));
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
  ok('ne manca uno: no (non si legge a metà: o tutto registrato, o niente)', !c2.ok);
  ok('niente indice o elenco vuoto: no', !clipKeys(['Prima frase.'], 'it', null).ok && !clipKeys([], 'it', idx).ok && !clipKeys(['Prima frase.'], 'it', undefined).ok);
  ok('un pezzo senza parole non ha bisogno di registrazione', clipKeys(['Prima frase.', '✨'], 'it', idx).ok && clipKeys(['Prima frase.', '✨'], 'it', idx).keys[1] === '');
  ok('i numeri sono quelli parlati: «26 000» e «26000» hanno la stessa chiave', clipKeys(['A 26 000 anni luce.'], 'it', {}).keys[0] === clipKeys(['A 26000 anni luce.'], 'it', {}).keys[0]);
  ok('«Rigel» si dice «Righel», ma la chiave resta quella del testo sullo schermo', recitabile('Rigel è una stella.') === 'Righel è una stella.' && speakable('Rigel è una stella.') === 'Rigel è una stella.' && recitabile('Rigelio e Orione.') === 'Rigelio e Orione.' && recitabile('Rigel is a star.', 'en') === 'Rigel is a star.');
  ok('il file di una registrazione', clipPath('abc', 'it') === 'voce/it/abc.mp3' && clipPath('abc', 'en') === 'voce/en/abc.mp3' && clipPath('abc') === 'voce/it/abc.mp3');
  ok('le frasi fisse hanno italiano e inglese e stanno in un pezzo solo', ['demo', 'fineViaggio'].every((k) => FRASI[k].it && FRASI[k].en && parts(FRASI[k].it).length >= 1 && parts(FRASI[k].it).length <= 2), FRASI.fineViaggio);
  ok('non esistono più voci del telefono: nessuna scelta di nome, tono o «voce registrata» nelle impostazioni', !('rec' in VOICE_DEFAULTS) && !('name' in VOICE_DEFAULTS) && !('pitch' in VOICE_DEFAULTS));
}

console.log(fail ? `\n${fail} PROVE FALLITE` : '\nTUTTE LE PROVE SUPERATE');
process.exit(fail ? 1 : 0);
