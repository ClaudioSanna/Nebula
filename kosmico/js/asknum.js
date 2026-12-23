// «Chiedi a Rigel», le domande con un numero: «quanto è grande la Luna?», «quanto è lontano Marte?», «quanto pesa Giove?».
// Si capisce quale grandezza si chiede e la si dice in una frase, con un paragone. I numeri non si inventano: sono quelli del corpo (misure() in cardsauto.js)
// o i dati chiave della scheda. Nessuna dipendenza dal browser: si prova da Node (tools/kosmico/prova-domande.mjs).
import { norm } from './askcore.js';

const QUALE = [
  ['grav', /\b(peserei|pesere\w*|peserebbe|gravita)\b/],
  ['dist', /\b(lontan\w*|distan\w*|dista|vicin[oaie]|anni luce|quanti (km|chilometri) (ci sono|mancano|da|dalla|dal|per))\b/],
  ['temp', /\b(cald\w*|fredd\w*|temperatur\w*|gradi)\b/],
  ['age', /\b(quanti anni|vecchi\w*|antic\w*|giovan\w*|eta)\b/],
  ['mass', /\b(pes[ao]|pesano|pesant\w*|massicc\w*|massa)\b/],
  ['lum', /\b(luminos\w*|magnitudine)\b/],
  ['speed', /\b(veloc\w*)\b/],
  ['size', /\b(grand\w*|piccol\w*|gross\w*|diametr\w*|raggio|dimension\w*|largh\w*|larg[oa]|estes\w*|misura)\b/],
];
export function quantita(q) { const n = norm(q).replace(/'/g, ' '); for (const [k, re] of QUALE) if (re.test(n)) return k; return null; }

// ------------------------------------------------------------------------------------- le parole
const LA = /^(Luna|Terra|Via Lattea|Nebulosa|Galassia|Cometa|Grande Nube|Piccola Nube|Nube|Stella|Stazione|Fascia|Supernova|Pulsar|Cintura|Ruota|Testa)\b/, IL = /^(Sole|Gruppo|Quintetto|Telescopio|Vuoto|Superammasso|Buco|Sistema|Centro)\b/, ELLE = /^(Ammasso|Universo|Orizzonte|Occhio)\b/;
const PREP = { '': ['', 'il ', 'la ', 'l’'], di: ['di ', 'del ', 'della ', 'dell’'], a: ['a ', 'al ', 'alla ', 'all’'], su: ['su ', 'sul ', 'sulla ', 'sull’'], da: ['da ', 'dal ', 'dalla ', 'dall’'], con: ['con ', 'con il ', 'con la ', 'con l’'] };
export const breve = (nome) => String(nome).replace(/\s*\([^)]*\)\s*$/, '');           // «Nebulosa di Orione (M42)» → «Nebulosa di Orione»
export const con = (p, nome) => PREP[p][IL.test(nome) ? 1 : LA.test(nome) ? 2 : ELLE.test(nome) ? 3 : 0] + nome;
const Maiu = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const NB = '\u00a0';
const giro = (x, sig) => { const p = Math.pow(10, sig - 1 - Math.floor(Math.log10(Math.abs(x)))); return Math.round(x * p) / p; };
const cifre = (x) => { const [i, d] = String(x).split('.'); return (i.length > 4 ? i.replace(/\B(?=(\d{3})+$)/g, NB) : i) + (d ? ',' + d : ''); };
// un numero da leggere: «3475», «384 000», «228 milioni», «1,43 miliardi»; `di` = la parola che segue («228 milioni di km», «3475 km»)
export function numero(x, sig = 3, di = '') {
  const v = giro(x, sig), g = v >= 1e9 ? [1e9, 'miliard'] : v >= 1e6 ? [1e6, 'milion'] : null;
  if (g) { const k = giro(v / g[0], sig); return `${cifre(k)}${NB}${g[1]}${k === 1 ? (g[1] === 'milion' ? 'e' : 'o') : 'i'}${di ? ' di ' + di : ''}`; }
  return cifre(v) + (di ? NB + di : '');
}
// una frazione detta a parole: 0,273 → «poco più di un quarto»
const FRAZ = [[1 / 2, 'la metà'], [1 / 3, 'un terzo'], [1 / 4, 'un quarto'], [1 / 5, 'un quinto'], [1 / 6, 'un sesto'], [1 / 10, 'un decimo'], [2 / 3, 'due terzi'], [3 / 4, 'tre quarti']];
export function frazione(r) {
  const [f, t] = FRAZ.slice().sort((a, b) => Math.abs(Math.log(r / a[0])) - Math.abs(Math.log(r / b[0])))[0], k = r / f;
  if (k > 0.985 && k < 1.015) return t; if (k >= 1.015 && k < 1.1) return 'poco più ' + (t === 'la metà' ? 'della metà' : 'di ' + t); if (k <= 0.985 && k > 0.91) return 'poco meno ' + (t === 'la metà' ? 'della metà' : 'di ' + t);
  const pc = Math.round(r * 100); return `${pc === 8 || pc === 11 || (pc >= 80 && pc < 90) ? 'l’' : pc === 1 ? 'l’' : 'il '}${pc}${NB}%`;
}
function tempo(s) {                                                                         // quanto ci mette la luce
  if (s < 90) return `${numero(s, 2)} second${giro(s, 2) === 1 ? 'o' : 'i'}`;
  const m = Math.round(s / 60); if (s < 600) { const q = Math.round(s), r = q % 60; return `${Math.floor(q / 60)} minuti${r ? ` e ${r} second${r === 1 ? 'o' : 'i'}` : ''}`; }
  if (m < 60) return `${m} minuti`;
  const h = Math.floor(m / 60), r = m % 60, g = Math.floor(h / 24); if (g >= 2) return `${g} giorni`;
  return `${h === 1 ? 'un’ora' : h + ' ore'}${r ? ` e ${r} minut${r === 1 ? 'o' : 'i'}` : ''}`;
}

// ------------------------------------------------------------------------------------- le frasi per i corpi del Sistema Solare
// `numeri` = i numeri scritti a mano nella scheda: se c'è già il peso di chi ne pesa 70, vale quello (così la scheda e Rigel dicono la stessa cosa)
// m = { id, kind, R (km), m (kg), g (m/s²), a (km), per (giorni), par (nome del pianeta, per le lune), dSole, dTerra (km, all'istante mostrato), ora (l'istante è adesso), gas }
const RT = 6371, MT = 5.9722e24, GT = 9.80665, UA = 149597870.7, C = 299792.458;
export function risposta(che, m, nome, numeri) {
  const Nome = Maiu(con('', nome)), quando = m.ora ? 'In questo momento' : 'Alla data che stai guardando';
  if (m.id === 'iss' && che !== 'speed') {                                                  // una casa, non un mondo: le sue misure sono quelle della scheda (fonti NASA)
    if (che === 'size') return [`${Nome} è larga 109 metri da un’ala all’altra: un poco più di un campo di calcio.`, 'Dentro c’è più spazio che in una casa con sei camere da letto.'];
    if (che === 'mass') return [`${Nome} ha una massa di circa 420 tonnellate: più o meno trecento automobili.`];
    if (che === 'dist') return [`${Nome} è a circa ${numero(m.dTerra > 200 && m.dTerra < 700 ? m.dTerra : 420, 2, 'km')} sopra la Terra: più vicina di quanto si creda.`, 'Se una strada salisse dritta fin lassù, in automobile ci vorrebbero poco più di tre ore.'];
    if (che === 'grav') return ['Lassù una bilancia segnerebbe zero: la Stazione cade insieme a chi ci vive.', 'Eppure la gravità c’è ancora: è l’88% di quella che sentiamo a terra.'];
    if (che === 'age') return ['Il primo pezzo, Zarja, è partito il 20 novembre 1998.', 'A bordo c’è sempre qualcuno dal 2 novembre 2000.'];
    return null;
  }
  if (che === 'size' && m.R > 0) {
    const r = m.R / RT, D = numero(m.R * 2, m.R > 1000 && m.R < 5e5 ? 4 : 3, 'km'), chi = m.kind === 'comet' ? 'Il nucleo misura circa ' + D : `Il diametro ${con('di', nome)} è di circa ${D}`;
    if (m.id === 'earth') return [chi + '.', `Per farne il giro all’equatore ci vogliono circa ${numero(40075, 2, 'km')}.`];
    if (r >= 1.1) return [`${chi}: ${numero(r, r > 20 ? 3 : 2)} volte quello della Terra.`, `Al suo interno, per volume, ci starebbero circa ${numero(r ** 3, 2, 'Terre')}.`];
    if (r >= 0.9) return [`${chi}: appena meno di quello della Terra.`];
    if (r >= 0.1) return [`${chi}: ${frazione(r)} di quello della Terra.`, `Dentro la Terra, per volume, ce ne starebbero circa ${numero(r ** -3, 2)}.`];
    return [`${chi}: la Terra è larga circa ${numero(1 / r, 2)} volte tanto.`];
  }
  if (che === 'dist') {
    const luce = (d) => tempo(d / C);
    if (m.id === 'earth') return [`La Terra è in media a ${numero(UA, 3, 'km')} dal Sole: la luce ci mette 8 minuti e 19 secondi.`, `${quando} è a ${numero(m.dSole, 3, 'km')}.`];
    if (m.id === 'moon') return [`La Luna è in media a ${numero(384400, 4, 'km')} da noi: in fila ci starebbero 30 Terre.`, `${quando} è a ${numero(m.dTerra, 3, 'km')}, e la sua luce ci mette ${luce(m.dTerra)}.`];
    const noi = m.dTerra > 0 ? `${quando} ${con('', nome)} è a ${numero(m.dTerra, 3, 'km')} dalla Terra: ${m.kind === 'probe' ? 'un suo segnale' : 'la sua luce'} ci mette ${luce(m.dTerra)} ad arrivare.` : '';
    if (m.id === 'sun') return noi ? [noi] : null;
    if (m.par && m.a > 0) return [`${Nome} gira attorno ${con('a', m.par)} a circa ${numero(m.a, 3, 'km')} di distanza.`, ...(noi ? [noi.replace(` ${con('', nome)} è`, ' è')] : [])];
    if (m.a > 0 && m.kind !== 'comet' && m.kind !== 'probe') return [...(noi ? [noi] : []), `Dal Sole dista in media ${numero(m.a, 3, 'km')}, ${m.a / UA >= 1 ? `${numero(m.a / UA, 2)} volte la Terra` : `${frazione(m.a / UA)} della distanza della Terra`}.`];
    return noi ? [noi, `Dal Sole dista ${numero(m.dSole, 3, 'km')}.`] : null;
  }
  if (che === 'mass' && m.m > 0) {
    const r = m.m / MT;
    if (m.id === 'earth') return ['La Terra pesa circa 6000 miliardi di miliardi di tonnellate.'];
    if (r >= 1.1) return [`${Nome} pesa circa ${numero(r, 3)} volte la Terra.`];
    if (r >= 0.5) return [`${Nome} pesa un po’ meno della Terra: la sua massa è l’${Math.round(r * 100)}${NB}% della nostra.`];
    return [`${Nome} pesa circa ${numero(1 / r, 2)} volte meno della Terra.`];
  }
  if (che === 'grav' && m.g > 0) {
    const x = (numeri || []).find((y) => /^il peso.*\b70\b/.test(y.l) && /^[\d\s\u00a0]+(,\d+)?\s*kg$/.test(y.v)), kg = x ? +x.v.replace(/[^\d,]/g, '').replace(',', '.') : 70 * m.g / GT, r = kg / 70, peso = kg < 1 ? numero(kg * 1000, 2, 'grammi') : numero(kg, 3, 'kg'), dove = `${Maiu(con('su', nome))}${m.gas ? ', al livello delle nubi,' : ''}`;
    if (m.id === 'earth') return ['Sulla Terra la gravità è di 9,8 metri al secondo, ogni secondo: un sasso che cade accelera così.'];
    return [`${dove} chi da noi pesa 70${NB}kg ne segnerebbe ${peso}.`, r > 0.95 && r < 1.05 ? 'La gravità è quasi come la nostra.' : r >= 1.05 ? `La gravità è ${numero(r, 2)} volte la nostra.` : r >= 0.1 ? `La gravità è ${frazione(r)} della nostra.` : `La gravità è circa ${numero(1 / r, 2)} volte più debole della nostra.`];
  }
  if (che === 'temp' && m.id === 'sun') return ['La superficie del Sole è a circa 5500 °C.', 'Al centro, dove si accende la fusione, si arriva a 15 milioni di gradi.'];
  if (che === 'speed' && m.a > 0 && m.per > 0 && m.kind !== 'comet') {
    const v = 2 * Math.PI * m.a / (m.per * 86400);
    return [`${Nome} corre attorno ${m.par ? con('a', m.par) : 'al Sole'} a circa ${numero(v, 3)}${NB}km al secondo: ${numero(v * 3600, 3)}${NB}km all’ora.`, ...(m.id === 'iss' ? ['Dalla Sardegna a New York le basta un quarto d’ora.'] : [])];
  }
  return null;
}

// ------------------------------------------------------------------------------------- i dati chiave della scheda (stelle, nebulose, galassie, esopianeti…)
const VOCE = { size: /^(diametro|raggio|dimension|larghezza|estensione)/i, dist: /^distanza/i, mass: /^massa/i, temp: /temperatura/i, age: /^(l’)?età/i, lum: /^(luminosità|magnitudine apparente)/i, speed: /^(la )?velocità|^avvicinamento/i, grav: /^il peso|^gravità/i };
const UNITA = [[/\s*R☉/, ' volte il raggio del Sole'], [/\s*L☉/, ' volte la luce del Sole'], [/\s*M☉/, ' volte la massa del Sole'], [/\s*R⊕/, ' volte il raggio della Terra'], [/\s*M⊕/, ' volte la massa della Terra'], [/\bmld di anni/, 'miliardi di anni'], [/^[≈~]\s*/, 'circa '], [/\s+pc$/, ' parsec']];
// un dato chiave detto con una frase: «Diametro» «circa 100 000 anni luce» → «La Via Lattea ha un diametro di circa 100 000 anni luce.»
function frase(l, v, nome) {
  const [, e, p] = /^(.*?)(?:\s*\(([^)]*)\))?$/.exec(l), nota = p ? ` (${p.replace(/, M·sin i/, '')})` : '', Nome = Maiu(con('', nome)), quello = (t) => v.replace(t, 'quell' + (/^la /.test(t) ? 'a' : 'o')), ua = /^([\d,]+)\s*UA$/.exec(v);
  if (/^Distanza( dal Sole| da noi)?$/.test(e)) return `${Nome} è a ${v} da noi${nota}.`;
  if (e === 'Distanza dalla stella') return `Dalla sua stella dista ${ua ? numero(+ua[1].replace(',', '.') * UA, 3, 'km') : v}${nota}.`;
  if (e === 'Diametro') return `${Nome} ha un diametro di ${v}${nota}.`; if (/^Dimension[ei]$/.test(e)) return `${Nome} si estende per ${v}${nota}.`;
  if (e === 'Raggio') return `Il raggio ${con('di', nome)} è ${quello('il raggio')}${nota}.`; if (e === 'Massa') return `La massa ${con('di', nome)} è ${quello('la massa')}${nota}.`;
  if (e === 'Età') return `${Nome} ha ${v}${nota}.`; if (e === 'Temperatura superficiale') return `La superficie ${con('di', nome)} è a ${v}${nota}.`;
  if (e === 'Luminosità' && /luce del Sole/.test(v)) return `${Nome} fa ${v}${nota}.`;
  return `${Maiu(l)} ${con('di', nome)}: ${v}.`;
}
// fatti e numeri = [{ v, l }] già in italiano. Ritorna le frasi, o null se la scheda non ha quella grandezza.
export function daiDati(che, fatti, numeri, nome) {
  const re = VOCE[che]; if (!re) return null;
  const buoni = (l) => (l || []).filter((x) => x && x.v && re.test(x.l) && !/—/.test(x.v));
  // tra i numeri «di racconto» si pescano solo temperatura, età, velocità e peso: gli altri parlano spesso d'altro (il diametro di un cratere, la massa degli altri pianeti…)
  const veri = buoni(fatti).sort((a, b) => /da noi/.test(b.l) - /da noi/.test(a.l)), l = veri.length ? veri : /temp|age|speed|grav/.test(che) ? buoni(numeri) : []; if (!l.length) return null;
  const out = l.slice(0, 2).map((x) => {
    let v = x.v; for (const [a, b] of UNITA) v = v.replace(a, b);
    const k = che === 'temp' && /^(circa )?([\d\s.]+)\s*K$/.exec(v.replace(/\u00a0/g, ' ')); if (k) v = `${k[1] || ''}${cifre(giro(+k[2].replace(/[\s.]/g, '') - 273.15, 2))}${NB}°C`;
    return veri.length ? frase(x.l, v, nome) : `${Maiu(con(che === 'age' ? 'di' : 'su', nome))}: ${v}, ${x.l.replace(/[.;]\s*$/, '')}.`;
  });
  if (che === 'dist' && veri.length) { const a = /^(circa )?([\d\s.,]+(?:\s(?:mila|milioni|miliardi))?)(\sdi)?\sanni luce$/.exec(l[0].v.replace(/^[≈~]\s*/, 'circa ').replace(/\u00a0/g, ' ')); if (a && /^Distanza( dal Sole| da noi)?$/.test(l[0].l)) out.splice(1, 9, `La luce che ne vediamo adesso è partita ${a[1] || ''}${a[2]}${a[3] || ''} anni fa.`); }
  return out;
}
// se il numero non c'è, il paragrafo della scheda che ne parla (di solito ha anche la voce registrata). `nodes` = [{sec, text}]
// (nelle schede «gradi» è quasi sempre una latitudine o un'altezza sull'orizzonte: quelli non sono una temperatura)
const PARLA = { size: /\b(diametro|raggio|largh?[oa]|grande (come|quanto)|volte più (grande|piccol))/gi, dist: /\b(distanza|lontan|anni luce|chilometri da)/gi, temp: /°C|\bgradi\b(?!,?\s*(?:a\s)?(?:nord|sud|est|ovest)\b|\s(?:sull.|sopra l.orizzont|dal|dalla|dall.|da\s|d.altezza|di (?:altezza|latitudine|inclinazione)|rispetto|al solstizio|su orbite))|temperatur|\b\d+ K\b/gi, age: /(miliard|milion)\w* di anni/gi, mass: /\bmassa\b|\bpesa\b|massicci/gi, lum: /luminos|magnitudine/gi, speed: /velocità|\bkm\/s|chilometri (al secondo|all’ora)/gi, grav: /gravità|\bpeso\b/gi };
export function paragrafo(che, nodes) {
  const re = PARLA[che]; if (!re) return null;
  const l = nodes.filter((x) => !/^(title|etym|thought)$/.test(x.sec)).map((x, i) => ({ x, s: !(/\d/.test(x.text) && x.text.match(re)) ? -9 : che === 'age' && x.sec === 'origin' ? 99 : x.text.match(re).length - i * 0.01 })).filter((y) => y.s >= 0.9).sort((a, b) => b.s - a.s);
  return l.length ? l[0].x : null;
}
