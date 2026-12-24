// «Chiedi a Rigel» (logica): domande libere, scritte o dette a voce. Rigel non inventa: risponde con i testi scritti a mano delle schede
// (e, dove la registrazione c'è, li dice con la sua voce). Se la domanda esce da ciò che le schede raccontano, lo dice.
// Questo file capisce la domanda (soggetto, tipo di domanda, paragrafo giusto): non ha dipendenze e si prova da Node (tools/kosmico/prova-domande.mjs). L'interfaccia è in ask.js.

const STOP = new Set(('il lo la i gli le un uno una di a da in con su per tra fra e o ma che chi cosa cos come perche perché quando dove quanto quanta quanti quante '
  + 'e è sono era mi ti ci si dimmi dammi parlami raccontami spiegami vorrei voglio sapere puo può potresti fa fanno del dello della dei degli delle al allo alla ai agli alle '
  + 'dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle rigel ha hanno sta stanno fatto fatta fatti fatte molto poco ancora anche '
  + 'quale quali questo questa quello quella ogni mai solo sempre poi dopo prima del suo sua suoi sue loro lui lei essere avere stato').split(/\s+/));

export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘ʼ`]/g, "'").replace(/[^a-z0-9'*+\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
const stem = (w) => (w.length > 5 ? w.slice(0, 5) : w);

// che cosa chiede: la sezione della scheda che di solito risponde
const INTENTS = [
  ['numbers', /\b(quanto (e |sono |fa |va )?(grand|piccol|gross|lontan|vicin|distan|pes[aoe]|massicc|cald|fredd|vecchi|antic|giovan|alt|lung|larg|estes|luminos|veloc|misura)\w*|quanti anni|quanti gradi|che temperatura|che eta|l eta|quanta gravita|che gravita|che massa|che raggio|il raggio|la velocita|a che velocita|quanti km|quanti chilometri|quante volte|che dimension|di che dimension|diametro|la massa|la distanza|la temperatura|la gravita|a che distanza|quanto dista|quanto e distante)/],
  ['etym', /\b(come si chiama|perche si chiama|perche e chiamat\w*|da dove viene il nome|da dove deriva|che nome|il nome|etimolog\w*|significa|significato|vuol dire|cosa vuol dire|origine del nome|deriva da|derivazione)\b/],
  ['rhythm', /\b(quanto (tempo )?(ci mette|impiega|dura|ci vuole)|ogni quanto|periodo|quanto gira|come gira|ruota|rotazione|rivoluzione|orbita|quanto dura|un giorno su|un anno su|ciclo|cicli)\b/],
  ['story', /\b(chi (l |lo |la )?(ha )?(scopr\w*|inventat\w*|visto|vide|osserv\w*)|scopert\w*|scopri\w*|quando fu (scopert|vist|osserv)\w*|(chi|quando|come) .*costruit\w*|storia|e stato visitat\w*|missione|missioni|chi ci e andat\w*|chi l ha)\b/],
  ['origin', /\b(come (si e |e )?(formato|formata|nato|nata|nasce|si forma|si e formato|si e formata|ha avuto origine)|come si sono formati|come sono nat\w*|origine|nascita|da dove (viene|vengono|arriva)|quando (e )?nat\w*|come e nat\w*|come ha avuto)\b/],
  ['analogy', /\b(somiglia|paragone|analogia|come se|per capire|facendo un esempio|un esempio|fammi un esempio|esempio)\b/],
  ['thought', /\b(filosof\w*|pensier\w*|che senso|cosa ci insegna|che significato ha per)\b/],
  ['principle', /\b(perche|come mai|come funziona|funziona|come fa|come fanno|come e fatto|di cosa e fatto|di che cosa e fatto|di cosa sono fatt\w*|di che cosa sono fatt\w*|com e fatto|come mai|composizione|cosa c e dentro|cosa c e dentro)\b/],
  ['what', /\b(cos e|che cos e|che cosa e|cosa sono|che cosa sono|chi e|chi sono|parlami|raccontami|dimmi di|dimmi qualcosa|spiegami|cos'e|che cos'e|che cosa)\b/],
];
export function intentOf(q) {
  const n = norm(q).replace(/'/g, ' ');
  for (const [k, re] of INTENTS) if (re.test(n)) return k;
  return null;
}

// concetti generali che non hanno una scheda a nome loro: Rigel li racconta con la scheda di un esempio.
// [parole, schede, come si chiama, sezione]: con la sezione, la risposta sta lì (e queste espressioni si cercano prima dei nomi: «l'anello di Einstein» non è la nebulosa Anello)
const BN = "buc[oh]i? ner[oi]";
export const CONCETTI = [
  [/\borizzonte degli eventi\b/, ['cygx1'], 'l’orizzonte degli eventi', 'etym'], [/\banell\w* di fotoni\b/, ['sgra'], 'l’anello di fotoni', 'vista'], [/\bdisc\w* di accrescimento\b|\bdisco\b.*\bombra\b/, ['sgra'], 'il disco di accrescimento', 'vista'],
  [/\banell\w* di einstein\b/, ['gaiabh3'], 'l’anello di Einstein', 'vista'], [/\beffetto doppler\b/, ['m87bh'], 'l’effetto Doppler', 'analogy'], [/\bfoton[ei]\b/, ['m87bh'], 'un fotone', 'etym'],
  [new RegExp(`\\bdentro\\b.*\\b${BN}\\b|\\b${BN}\\b.*\\bdentro\\b`), ['m87bh'], 'che cosa c’è dentro un buco nero', 'thought'],
  [new RegExp(`\\bombra\\b.*\\b${BN}\\b|\\b${BN}\\b.*\\bombra\\b`), ['sgra'], 'l’ombra di un buco nero', 'vista'], [new RegExp(`\\b(foto|immagine)\\w*\\b.*\\b${BN}\\b`), ['m87bh'], 'la foto di un buco nero', 'principle'],
  [new RegExp(`\\b(chiama\\w*|nome|significa|scopert\\w*|scopri\\w*|inventat\\w*)\\b.*\\b${BN}\\b`), ['m87bh'], 'un buco nero', ''],
  [/\bbuc[oh]i? ner[oi]\b/, ['cygx1', 'sgra'], 'un buco nero'], [/\bpulsar\b/, ['psr1919', 'crab-pulsar'], 'una pulsar'], [/\bmagnetar\b/, ['sgr1806'], 'un magnetar'],
  [/\bstell\w* di neutroni\b/, ['j0030', 'crab-pulsar'], 'una stella di neutroni'], [/\bneutrin[oi]\b/, ['sn1987a'], 'un neutrino', 'principle'], [/\bsupernov\w*\b/, ['sn1987a', 'sn1604'], 'una supernova'], [/\bquasar\b/, ['3c273'], 'un quasar'], [/\bcomet\w*\b/, ['halley', '67p'], 'una cometa'], [/\bnebulos\w*\b/, ['m42', 'm57'], 'una nebulosa'],
  [/\bammass\w* globular\w*\b/, ['m13'], 'un ammasso globulare'], [/\bmateria oscura\b/, ['darkhalo'], 'la materia oscura'], [/\bgalassi\w*\b/, ['milkyway', 'm31'], 'una galassia'],
  [/\b(astronaut\w*|cosmonaut\w*|galleggia\w*|microgravita|assenza di (gravita|peso)|passeggiat\w* spazial\w*)\b/, ['iss'], 'la vita nello spazio'],
  [/\b(esopianet\w*|pianet\w* extrasolar\w*)\b/, ['exop:Proxima Cen b', 'exop:TRAPPIST-1 e'], 'un esopianeta'], [/\bvia lattea\b/, ['milkyway'], 'la Via Lattea'],
  [/\bsistema solare\b/, ['sun'], 'il Sistema Solare'], [/\bluce\b.*\b(sole|impiega)\b/, ['sun'], 'la luce del Sole'], [/\bcentro (della )?galassia\b/, ['galcenter', 'sgra'], 'il centro della galassia'],
];

// le sequenze di parole della domanda, dalla più lunga alla più corta (fino a 4 parole): sono i possibili nomi del soggetto
export function ngrams(q, max = 4) {
  const w = norm(q).split(' ').filter(Boolean), out = [];
  for (let n = Math.min(max, w.length); n >= 1; n--) for (let i = 0; i + n <= w.length; i++) {
    const g = w.slice(i, i + n);
    if (g.every((x) => STOP.has(x)) || STOP.has(g[0]) || STOP.has(g[g.length - 1])) continue;       // un nome non comincia né finisce con «di», «il»…
    if (n === 1 && g[0].length < 3) continue;
    out.push(g.join(' '));
  }
  return out;
}
// le parole che contano nella domanda (senza le parole vuote e senza quelle del soggetto)
export function keywords(q, subject = '') {
  const sub = new Set(norm(subject).split(' '));
  return norm(q).replace(/'/g, ' ').replace(/\bsatellit[ei]\b/g, 'lune').split(' ').filter((x) => x.length > 2 && !STOP.has(x) && !sub.has(x));       // le schede chiamano «lune» i satelliti dei pianeti
}

// frasi dei paragrafi: si dà il paragrafo intero (le registrazioni sono fatte così) ma si sceglie guardando le parole
const VOTE = (par, kws) => { const t = ' ' + norm(par).replace(/'/g, ' ') + ' '; let s = 0; for (const k of kws) if (t.includes(' ' + stem(k)) || (k.length > 5 && t.includes(stem(k)))) s++; return s; };

// sceglie i paragrafi che rispondono. `nodes` = [{sec, text}] nell'ordine della scheda (title, lead, origin…).
// Ritorna { kind: 'answer'|'weak'|'none', paras: [{sec,text}], why }. Con `sec` si risponde da quella sezione (vedi CONCETTI).
export function pick(nodes, question, subject, intent, sec = '') {
  const body = nodes.filter((x) => x.sec !== 'title');
  const lead = body.find((x) => x.sec === 'lead');
  const kws = keywords(question, subject);
  const inSec = (s) => body.filter((x) => x.sec === s);
  // dentro una sezione, i paragrafi in ordine: prima quello con più parole in comune (di solito il primo)
  // (di un'etimologia conta anche la parola che spiega: «che cosa significa Zarja?»)
  const nq = ` ${norm(question).replace(/'/g, ' ')} `, sua = (x) => !!x.word && norm(x.word).split(' ').some((w) => w.length > 3 && nq.includes(` ${w} `));
  const ordina = (s) => inSec(s).map((x, i) => ({ x, s: VOTE(x.text, kws) * 2 - i * 0.1 + (sua(x) ? 9 : 0) })).sort((a, b) => b.s - a.s);
  if (sec && intent !== 'numbers' && inSec(sec).length) return { kind: 'answer', paras: [ordina(sec)[0].x], why: sec };
  if (intent === 'what' || (!intent && !kws.length)) {
    const more = inSec('principle')[0] || inSec('origin')[0];
    return { kind: 'answer', paras: [lead, more].filter(Boolean), why: 'what' };
  }
  if (intent && intent !== 'numbers' && inSec(intent).length) {
    const first = ordina(intent)[0].x, paras = [first];
    // «che cosa stai vedendo» (buchi neri): se risponde meglio della sezione, risponde lei
    const v = intent === 'principle' && ordina('vista')[0]; if (v && VOTE(v.x.text, kws) >= 2 && VOTE(v.x.text, kws) > VOTE(first.text, kws)) return { kind: 'answer', paras: [v.x], why: 'vista' };
    const nxt = inSec(intent).find((x) => x !== first && VOTE(x.text, kws) > 0); if (nxt && VOTE(first.text, kws) === 0) paras.push(nxt);
    return { kind: 'answer', paras, why: intent };
  }
  if (intent === 'numbers') return { kind: 'numbers', paras: [], why: 'numbers' };
  // nessun tipo di domanda: conta solo cosa dice il testo
  const scored = body.filter((x) => x.sec !== 'etym' || /nome|chiam/.test(norm(question))).map((x) => ({ x, s: VOTE(x.text, kws) })).sort((a, b) => b.s - a.s);
  const need = kws.length >= 3 ? 2 : 1;
  if (scored.length && scored[0].s >= need) return { kind: 'answer', paras: [scored[0].x], why: 'words' };
  return { kind: 'none', paras: lead ? [lead] : [], why: 'nothing' };
}

