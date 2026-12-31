#!/usr/bin/env node
// Prova «Chiedi a Rigel» senza browser: capisce la domanda (tipo, parole) e sceglie il paragrafo giusto sulle schede di tools/kosmico/voce/schede.json.
//   node tools/kosmico/prova-domande.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { intentOf, ngrams, keywords, pick, norm, CONCETTI, NASCITA, pickNascita } from '../../kosmico/js/askcore.js'; import BUCHI from '../../kosmico/js/cards/buchi.js'; import GALASSIA from '../../kosmico/js/cards/galaxy.js'; import { teoria } from '../../kosmico/js/iniziodati.js';
import { quantita, risposta, daiDati, paragrafo, numero, frazione, con } from '../../kosmico/js/asknum.js';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const S = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(AQUI, 'voce/schede.json'), 'utf8')).schede.map((c) => [c.id, c.n.map(([sec, text]) => ({ sec, text }))]));
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗', m); } };
// [domanda, id scheda, nome del soggetto, tipo atteso, sezione attesa ('' = nessuna risposta, 'numbers')]
const T = [
  ['Perché il Sole brilla?', 'sun', 'sole', 'principle', 'principle'],
  ['Come si è formata la Luna?', 'moon', 'luna', 'origin', 'origin'],
  ['Che cosa significa Betelgeuse?', 's:25821', 'betelgeuse', 'etym', 'etym'],
  ['Chi scoprì Nettuno?', 'neptune', 'nettuno', 'story', 'story'],
  ['Quanto è grande Giove?', 'jupiter', 'giove', 'numbers', 'numbers'],
  ['Cos’è Saturno?', 'saturn', 'saturno', 'what', 'lead'],
  ['Quanto tempo ci mette la Terra a girare intorno al Sole?', 'earth', 'terra', 'rhythm', 'rhythm'],
  ['Perché Marte è rosso?', 'mars', 'marte', 'principle', 'principle'],
  ['Che prezzo ha la pizza su Marte?', 'mars', 'marte', null, ''],
  ['Chi ha costruito la stazione spaziale?', 'iss', 'stazione spaziale', 'story', 'story'],
  ['Perché gli astronauti sulla Stazione Spaziale galleggiano?', 'iss', 'stazione spaziale', 'principle', 'principle'],
  ['Quante persone vivono sulla Stazione Spaziale?', 'iss', 'stazione spaziale', null, 'lead'],
];
for (const [q, id, sub, want, sec] of T) {
  const it = intentOf(q); ok(it === want, `${q}: tipo ${it}, atteso ${want}`);
  ok(ngrams(q).some((g) => g.includes(sub)), `${q}: soggetto «${sub}» non tra ${ngrams(q).slice(0, 6)}`);
  const nodes = S[id]; if (!nodes) { ok(false, `${id}: manca la scheda`); continue; }
  const r = pick(nodes, q, sub, it);
  const got = r.kind === 'numbers' ? 'numbers' : r.kind === 'none' ? '' : r.paras[0] && r.paras[0].sec;
  ok(got === sec, `${q}: risposta da «${got}», attesa «${sec}»`);
  console.log(`${got === sec && it === want ? '✓' : '✗'} ${q} → ${r.kind}/${got}${r.paras[0] ? ' · ' + r.paras[0].text.slice(0, 70) + '…' : ''}`);
}
// la piega della Via Lattea: si legge dalla scheda com'è scritta (in schede.json entra quando è registrata)
if (!S.piega) S.piega = ['lead', 'origin', 'principle', 'rhythm', 'story', 'analogy'].flatMap((sec) => GALASSIA.piega[sec].it.split('\n\n').map((text) => ({ sec, text }))).concat(GALASSIA.piega.etym.map((e) => ({ sec: 'etym', text: e.gloss.it, word: e.word })), Object.values(GALASSIA.piega.thought).map((t) => ({ sec: 'thought', text: t.it })));
// i buchi neri: l'espressione porta alla scheda e alla sezione giusta (dalle schede come le legge Rigel; le parole spiegate dalle etimologie stanno in cards/buchi.js)
const PEZZI = (id) => (S[id] || []).map((x) => { const e = x.sec === 'etym' && ((BUCHI[id] || {}).etym || []).find((y) => y.gloss.it === x.text); return e ? { ...x, word: e.word } : x; });
for (const [q, id, sec, dice] of [['Che cos’è l’orizzonte degli eventi?', 'cygx1', 'etym', 'confine'], ['Che cos’è l’anello di fotoni?', 'sgra', 'vista', 'anello di fotoni'], ['Perché il disco si vede sopra l’ombra?', 'sgra', 'vista', 'piega la luce'], ['Che cos’è un anello di Einstein?', 'gaiabh3', 'vista', 'anello di Einstein'],
  ['Che cos’è l’effetto Doppler?', 'm87bh', 'analogy', 'corno'], ['Che cosa significa fotone?', 'm87bh', 'etym', 'granello di luce'], ['Perché si chiama buco nero?', 'm87bh', 'etym', 'Calcutta'], ['Chi ha scoperto i buchi neri?', 'm87bh', 'story', 'Michell'], ['Chi ha fotografato il buco nero?', 'm87bh', 'principle', 'fotografa'],
  ['Che cosa c’è dentro un buco nero?', 'm87bh', 'thought', 'singolarità'], ['Che cos’è un buco nero?', 'cygx1', 'lead', 'buco nero'], ['Come nasce un buco nero?', 'cygx1', 'origin', 'collasso'],
  ['La Via Lattea è piatta?', 'piega', 'lead', 'storta'], ['Perché la Via Lattea è storta?', 'piega', 'origin', 'sospettato'], ['Chi ha piegato la galassia?', 'piega', 'origin', 'sospettato'], ['Chi ha scoperto la piega della Via Lattea?', 'piega', 'story', 'Burke'], ['Che cosa significa warp?', 'piega', 'etym', 'Weorpan'], ['Che cos’è la Via Lattea?', 'milkyway', 'lead', 'La nostra galassia']]) {
  const n = norm(q), c = CONCETTI.find((x) => x.length > 3 && x[0].test(n)) || CONCETTI.find((x) => x[0].test(n)), r = c && pick(PEZZI(c[1][0]), q, '', intentOf(q), c[3]), p = r && r.paras[0];
  const bene = !!p && c[1][0] === id && p.sec === sec && p.text.includes(dice); ok(bene, `${q}: ${c && c[1][0]}/${p && p.sec}, atteso ${id}/${sec} con «${dice}»`); console.log(`${bene ? '✓' : '✗'} ${q} → ${c && c[1][0]}/${p && p.sec}`);
}
for (const q of ['Quante stelle ci sono nella Via Lattea?', 'Che forma ha la Via Lattea?', 'Quanto è grande la Via Lattea?', 'Perché la luce si piega vicino a un buco nero?', 'Come è nata la galassia?']) ok(!(CONCETTI.find((x) => x.length > 3 && x[0].test(norm(q))) || [0, []])[1].includes('piega'), `${q}: non parla della piega`);
// le domande con un numero: quale grandezza si chiede
for (const [q, che] of [['Quanto è grande la luna', 'size'], ['Quanto è lontano Marte?', 'dist'], ['A che distanza è Giove dal Sole?', 'dist'], ['Quanto pesa Saturno?', 'mass'], ['Quanto peserei su Marte?', 'grav'], ['Che temperatura c’è su Venere?', 'temp'], ['Quanto fa caldo su Mercurio?', 'temp'],
  ['Quanti anni ha il Sole?', 'age'], ['Quanto è vecchia la Via Lattea?', 'age'], ['Quanto è luminosa Sirio?', 'lum'], ['Quanto va veloce la Terra?', 'speed'], ['Qual è il diametro di Io?', 'size'], ['Quanto dista Andromeda?', 'dist'], ['Quanto è vicina Proxima?', 'dist'], ['Quanto è piccolo Plutone?', 'size']]) {
  ok(intentOf(q) === 'numbers', `${q}: tipo ${intentOf(q)}, atteso numbers`); ok(quantita(q) === che, `${q}: grandezza ${quantita(q)}, attesa ${che}`);
}
// e le frasi: numeri giusti e italiano giusto (masse, raggi e gravità veri)
const LUNA = { id: 'moon', kind: 'moon', R: 1737.4, m: 7.346e22, g: 1.624, a: 386000, per: 27.5, par: 'Terra', dSole: 1.47e8, dTerra: 357595, ora: true }, GIOVE = { id: 'jupiter', kind: 'planet', R: 69911, m: 1.8986e27, g: 25.92, a: 7.783e8, per: 4332.6, par: '', dSole: 7.98e8, dTerra: 6.6e8, ora: true, gas: true };
const ISS = { id: 'iss', kind: 'probe', R: 0, m: 0, g: 0, a: 6793, per: 0.06449, par: 'Terra', dSole: 1.47e8, dTerra: 423, ora: true };
const piano = (l) => (l || []).join(' ').replace(/\u00a0/g, ' ');
for (const [t, atteso] of [
  [piano(risposta('size', LUNA, 'Luna')), 'Il diametro della Luna è di circa 3475 km: poco più di un quarto di quello della Terra. Dentro la Terra, per volume, ce ne starebbero circa 49.'],
  [piano(risposta('mass', LUNA, 'Luna')), 'La Luna pesa circa 81 volte meno della Terra.'],
  [piano(risposta('grav', LUNA, 'Luna')), 'Sulla Luna chi da noi pesa 70 kg ne segnerebbe 11,6 kg. La gravità è un sesto della nostra.'],
  [piano(risposta('dist', LUNA, 'Luna')), 'La Luna è in media a 384 400 km da noi: in fila ci starebbero 30 Terre. In questo momento è a 358 000 km, e la sua luce ci mette 1,2 secondi.'],
  [piano(risposta('size', GIOVE, 'Giove')), 'Il diametro di Giove è di circa 139 800 km: 11 volte quello della Terra. Al suo interno, per volume, ci starebbero circa 1300 Terre.'],
  [piano(risposta('mass', GIOVE, 'Giove')), 'Giove pesa circa 318 volte la Terra.'],
  [piano(risposta('dist', GIOVE, 'Giove')), 'In questo momento Giove è a 660 milioni di km dalla Terra: la sua luce ci mette 37 minuti ad arrivare. Dal Sole dista in media 778 milioni di km, 5,2 volte la Terra.'],
  [piano(risposta('speed', GIOVE, 'Giove')), 'Giove corre attorno al Sole a circa 13,1 km al secondo: 47 000 km all’ora.'],
  [piano(risposta('size', ISS, 'Stazione Spaziale Internazionale')), 'La Stazione Spaziale Internazionale è larga 109 metri da un’ala all’altra: un poco più di un campo di calcio. Dentro c’è più spazio che in una casa con sei camere da letto.'],
  [piano(risposta('dist', ISS, 'Stazione Spaziale Internazionale')), 'La Stazione Spaziale Internazionale è a circa 420 km sopra la Terra: più vicina di quanto si creda. Se una strada salisse dritta fin lassù, in automobile ci vorrebbero poco più di tre ore.'],
  [piano(risposta('speed', ISS, 'Stazione Spaziale Internazionale')), 'La Stazione Spaziale Internazionale corre attorno alla Terra a circa 7,66 km al secondo: 27 600 km all’ora. Dalla Sardegna a New York le basta un quarto d’ora.'],
  [piano(daiDati('dist', [{ v: '≈ 1350 anni luce', l: 'Distanza' }], [], 'Nebulosa di Orione')), 'La Nebulosa di Orione è a circa 1350 anni luce da noi. La luce che ne vediamo adesso è partita circa 1350 anni fa.'],
  [piano(daiDati('temp', [{ v: '≈ 3600 K', l: 'Temperatura superficiale' }], [], 'Betelgeuse')), 'La superficie di Betelgeuse è a circa 3300 °C.'],
]) { ok(t === atteso, `frase:\n    «${t}»\n    attesa «${atteso}»`); }
const peso = [{ v: '177 kg', l: 'il peso, al livello di 1 bar delle nubi, di chi ne pesa 70 sulla Terra' }];
ok(/ne segnerebbe 177 kg\. La gravità è 2,5 volte la nostra/.test(piano(risposta('grav', GIOVE, 'Giove', peso))), 'il peso su Giove è quello scritto nella scheda');
ok(piano(daiDati('size', [{ v: '≈ 750 R☉', l: 'Raggio' }], [], 'Betelgeuse')) === 'Il raggio di Betelgeuse è circa 750 volte quello del Sole.', 'raggio di una stella');
ok(paragrafo('age', [{ sec: 'principle', text: 'Minerali di 4,4 miliardi di anni e 2 miliardi di anni.' }, { sec: 'origin', text: 'Nacque 4,5 miliardi di anni fa.' }]).sec === 'origin', 'l’età si cerca prima nella nascita');
ok(pick([{ sec: 'etym', text: 'Statio è lo stare fermi.', word: 'stazione' }, { sec: 'etym', text: 'Si chiama «alba».', word: 'Zarja' }], 'Che cosa significa Zarja?', 'zarja', 'etym').paras[0].word === 'Zarja' && con('con', 'Stazione Spaziale Internazionale') === 'con la Stazione Spaziale Internazionale', 'l’etimologia della parola chiesta');
ok(paragrafo('temp', [{ sec: 'lead', text: 'Sta a 45 gradi nord.' }, { sec: 'rhythm', text: 'L’orbita è inclinata di 51,6 gradi sull’equatore.' }]) === null && paragrafo('temp', [{ sec: 'lead', text: 'Sta a 45 gradi nord.' }, { sec: 'principle', text: 'La superficie è a 3300 gradi.' }]).sec === 'principle', 'una latitudine non è una temperatura');
ok(daiDati('size', [], [{ v: '1385 km', l: 'il diametro della sfera in cui starebbe tutta l’acqua del pianeta' }], 'Terra') === null, 'il diametro di un’altra cosa non è il diametro del corpo');
ok(con('di', 'Ammasso globulare') === 'dell’Ammasso globulare' && con('su', 'Marte') === 'su Marte' && numero(149597870, 3, 'km').replace(/\u00a0/g, ' ') === '150 milioni di km' && frazione(0.5) === 'la metà', 'articoli e numeri');
// la nascita dell'universo: ogni domanda alla sua teoria (e, dopo i due punti, al suo pezzo); quelle su altre cose restano alle schede
const COSMO = {
  'nulla:prima': ['Cosa c’era prima del Big Bang?', 'Che cosa c’era prima dell’universo?', 'Cosa c’era prima di tutto?'], 'nulla:': ['L’universo è nato dal nulla?'],
  'bigbang:': ['Come è nato l’universo?', 'Com’è nato l’universo?', 'Come nasce l’universo', 'Qual è l’origine dell’universo?', 'Che cos’è il Big Bang?', 'Chi ha inventato il Big Bang?', 'Perché si chiama Big Bang?', 'Quali prove ci sono del Big Bang?', 'Il Big Bang è vero?', 'Come è cominciato tutto?'],
  'bigbang:perche': ['Chi ha creato l’universo?', 'Perché esiste l’universo?', 'Perché c’è qualcosa invece del nulla?'], 'bigbang:dove': ['Dove è avvenuto il Big Bang?'], 'bigbang:centro': ['Qual è il centro dell’universo?'], 'bigbang:scoppio': ['Il Big Bang è stata un’esplosione?'],
  'bigbang:incosa': ['In che cosa si espande l’universo?', 'Dove si espande l’universo?'], 'bigbang:quando': ['Quando è nato l’universo?', 'Quando è avvenuto il Big Bang?'], 'bigbang:dice:1': ['Che cos’è l’inflazione cosmica?'], 'bigbang:dice:0': ['L’universo si espande?'],
  'bigbang:film': ['Che cosa sono i quark?', 'Quando sono nate le prime stelle?', 'Come si sono formati i primi atomi?'], 'bucomadre:': ['Viviamo dentro un buco nero?', 'L’universo è nato da un buco nero?'], 'multi:': ['Che cos’è l’inflazione eterna?', 'Esistono universi paralleli?', 'Ci sono altri universi?'],
  'rimbalzo:': ['Che cos’è il Big Bounce?'], 'crollo:': ['Che cos’è il Big Crunch?', 'L’universo si richiuderà?'], 'strappo:': ['Che cos’è il Big Rip?'], 'gelo:': ['Come finirà l’universo?', 'L’universo morirà?', 'Che cos’è la morte termica?'], 'vuoto:': ['Che cos’è il falso vuoto?'], 'corde:': ['Che cos’è la teoria delle stringhe?'],
  'eoni:': ['Chi è Penrose?'], 'ciclico:': ['L’universo è ciclico?'], 'specchio:': ['Che cos’è l’universo specchio?'], 'stazionario:': ['L’universo è sempre esistito?', 'L’universo è eterno?'], 'statico:': ['Che cos’è la costante cosmologica?'], 'statico:energia': ['Che cos’è l’energia oscura?', 'Perché l’universo accelera?'],
  'bianco:': ['Dove porta un buco nero?', 'Dove va a finire quello che cade in un buco nero?', 'Dove vanno le cose che cadono in un buco nero?', 'Un buco nero porta in un altro universo?', 'I buchi neri creano nuovi universi?', 'Da un buco nero può nascere un universo?', 'Cosa c’è dall’altra parte di un buco nero?', 'Se cado in un buco nero dove vado a finire?', 'Un buco nero diventa un buco bianco?', 'Come si forma un buco bianco?', 'Cosa succede se cado in un buco bianco?', 'L’universo è nato da un buco bianco?', 'Il Big Bang è un buco bianco?', 'Parlami dei buchi bianchi'],
  'bianco:dice:0': ['Che cos’è un buco bianco?', 'Che cosa sono i buchi bianchi?'], 'bianco:film:9': ['Esistono i buchi bianchi?', 'Qualcuno ha mai visto un buco bianco?', 'I buchi bianchi sono veri?'],
  'bianco:cado': ['Cosa succede se cado in un buco nero?', 'Che cosa succederebbe se cadessi in un buco nero?', 'Cosa vede chi cade in un buco nero?', 'Che succede cadendo in un buco nero?', 'Cosa succede a chi entra in un buco nero?', 'Se ci si butta in un buco nero cosa succede?', 'Si può entrare in un buco nero?', 'Si può sopravvivere in un buco nero?', 'Quanto dura la caduta in un buco nero?', 'Che cosa vedrebbe un astronauta che cade in un buco nero?', 'Che cos’è la spaghettificazione?'],
  '': ['Quanti buchi neri si formano nell’universo?', 'Come si formano i buchi neri nell’universo?', 'Quanto tempo deve passare perché un buco nero evapori?', 'Entro quanto tempo evapora un buco nero?', 'Entro quale distanza una stella viene distrutta da un buco nero?', 'Che cos’è la nebulosa Spaghetti?', 'Parlami della Spaghetti Nebula', 'Dove va il Sole rispetto al buco nero della galassia?', 'Dove si trova il buco nero più vicino?', 'Qual è il passo successivo dopo la foto del buco nero?', 'La Terra finirà in un buco nero?', 'Perché la Terra non cade nel buco nero al centro della galassia?', 'Cosa succede quando una stella cade in un buco nero?', 'Perché il gas che cade in un buco nero brilla?', 'I buchi neri hanno creato le galassie dell’universo?', 'Un buco nero può portarci in un altro punto dell’universo?', 'Quando è nato il primo buco nero dell’universo?', 'Un buco nero può morire?', 'Che cos’è una nana bianca?',
    'Quanto è grande l’universo?', 'Quanti anni ha l’universo?', 'Che cosa significa universo?', 'Qual è l’origine della parola universo?', 'Dove finisce l’universo?', 'Che forma ha l’universo?', 'Quante galassie ci sono nell’universo?', 'Quanti buchi neri ci sono nell’universo?', 'Che cosa c’è dentro un buco nero?', 'Che cos’è un buco nero?', 'Che cos’è il multiverso?',
    'Perché il Sole brilla?', 'Come si è formata la Luna?', 'Come è nato il Sole?', 'Come nasce una stella?', 'Che cos’è la materia oscura?', 'Che cos’è la Via Lattea?', 'Quando morirà il Sole?', 'Perché il cielo è nero?', 'Che cosa significa Betelgeuse?', 'Che cos’è la radiazione cosmica di fondo?', 'Quanto è lontano Marte?', 'Chi scoprì Nettuno?', 'Come finirà il Sole?', 'Il vuoto dello spazio è freddo?', 'Perché Andromeda si avvicina?', 'Che cos’è un quasar?', 'Il Sole si espande?'],
};
let nq = 0, prima = bad; for (const [atteso, domande] of Object.entries(COSMO)) for (const q of domande) {
  nq++; const h = NASCITA.find((x) => x[0].test(norm(q))), g = h ? `${h[1]}:${h[2] || ''}` : ''; ok(g === atteso, `${q}: ${g || 'alle schede'}, atteso ${atteso || 'alle schede'}`); if (!h) continue;
  const t = teoria(h[1]), r = pickNascita(t, q, h[2]); ok(r.length && r.every((x) => x.text && x.text.length > 6 && !/undefined/.test(x.text) && (x.i === undefined || t.film[x.i])) && (h[3] || []).every((k) => teoria(k)), `${q}: risposta vuota o capitolo che non c’è`);
}
console.log(`${bad === prima ? '✓' : '✗'} ${nq} domande sulla nascita dell’universo, ognuna alla sua teoria o alle schede`);
console.log(bad ? `${bad} problemi` : 'tutto ok'); process.exit(bad ? 1 : 0);
