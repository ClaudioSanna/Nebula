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
const BN = "buc[oh]i? ner[oi]", BB = "buc[oh]i? bianc[oh]i?";
const VL = '\\b(?:via lattea|galassia|milky way)\\b', STORTA = '\\b(?:stort|pieg|deforma|piatt|incurvat|flat|warp|bent)\\w*', PIEGA = `(?:${VL}.*${STORTA}|${STORTA}.*${VL})`;
export const CONCETTI = [
  [/\borizzonte degli eventi\b/, ['cygx1'], 'l’orizzonte degli eventi', 'etym'], [/\banell\w* di fotoni\b/, ['sgra'], 'l’anello di fotoni', 'vista'], [/\bdisc\w* di accrescimento\b|\bdisco\b.*\bombra\b/, ['sgra'], 'il disco di accrescimento', 'vista'],
  [/\banell\w* di einstein\b/, ['gaiabh3'], 'l’anello di Einstein', 'vista'], [/\beffetto doppler\b/, ['m87bh'], 'l’effetto Doppler', 'analogy'], [/\bfoton[ei]\b/, ['m87bh'], 'un fotone', 'etym'],
  [new RegExp(`\\bdentro\\b.*\\b${BN}\\b|\\b${BN}\\b.*\\bdentro\\b`), ['m87bh'], 'che cosa c’è dentro un buco nero', 'thought'],
  [new RegExp(`\\bombra\\b.*\\b${BN}\\b|\\b${BN}\\b.*\\bombra\\b`), ['sgra'], 'l’ombra di un buco nero', 'vista'], [new RegExp(`\\b(foto|immagine)\\w*\\b.*\\b${BN}\\b`), ['m87bh'], 'la foto di un buco nero', 'principle'],
  [new RegExp(`\\b(chiama\\w*|nome|significa|scopert\\w*|scopri\\w*|inventat\\w*)\\b.*\\b${BN}\\b`), ['m87bh'], 'un buco nero', ''],
  [new RegExp(`\\b(?:perche|come mai|chi|cos\\w* ha|causa|why|who)\\b(?!.*\\bscop).*${PIEGA}`), ['piega'], 'chi ha piegato la Via Lattea', 'origin'], [new RegExp(`${PIEGA}|\\bwarp\\b`), ['piega'], 'la piega della Via Lattea', ''],
  [/\bbuc[oh]i? ner[oi]\b/, ['cygx1', 'sgra'], 'un buco nero'], [/\bpulsar\b/, ['psr1919', 'crab-pulsar'], 'una pulsar'], [/\bmagnetar\b/, ['sgr1806'], 'un magnetar'],
  [/\bstell\w* di neutroni\b/, ['j0030', 'crab-pulsar'], 'una stella di neutroni'], [/\bneutrin[oi]\b/, ['sn1987a'], 'un neutrino', 'principle'], [/\bsupernov\w*\b/, ['sn1987a', 'sn1604'], 'una supernova'], [/\bquasar\b/, ['3c273'], 'un quasar'], [/\bcomet\w*\b/, ['halley', '67p'], 'una cometa'], [/\bnebulos\w*\b/, ['m42', 'm57'], 'una nebulosa'],
  [/\bammass\w* globular\w*\b/, ['m13'], 'un ammasso globulare'], [/\bmateria oscura\b/, ['darkhalo'], 'la materia oscura'], [/\bgalassi\w*\b/, ['milkyway', 'm31'], 'una galassia'],
  [/\b(astronaut\w*|cosmonaut\w*|galleggia\w*|microgravita|assenza di (gravita|peso)|passeggiat\w* spazial\w*)\b/, ['iss'], 'la vita nello spazio'],
  [/\b(esopianet\w*|pianet\w* extrasolar\w*)\b/, ['exop:Proxima Cen b', 'exop:TRAPPIST-1 e'], 'un esopianeta'], [/\bvia lattea\b/, ['milkyway'], 'la Via Lattea'],
  [/\bsistema solare\b/, ['sun'], 'il Sistema Solare'], [/\bluce\b.*\b(sole|impiega)\b/, ['sun'], 'la luce del Sole'], [/\bcentro (della )?galassia\b/, ['galcenter', 'sgra'], 'il centro della galassia'],
];

// La nascita dell'universo: a queste domande non risponde una scheda ma una teoria della sezione «Come è nato l'universo?» (iniziodati.js).
// [parole, teoria, da dove risponde, altre teorie da guardare]. Prima i casi precisi, in fondo quelli larghi; le domande su nome, età e grandezza dell'universo restano alla sua scheda.
// «da dove risponde»: una risposta di RISPOSTE, un paragrafo ('dice:1'), un capitolo ('film:9'), 'film' (il capitolo che ne parla); se manca si sceglie dalla domanda (pickNascita)
const UNI = "(?:universo|cosmo)";
export const NASCITA = [
  [/\bprima (?:del|di) (?:big ?bang|tutto)\b|\bprima (?:dell'|del )(?:universo|cosmo|inizio)/, 'nulla', 'prima', ['rimbalzo', 'ciclico', 'eoni', 'bucomadre']],
  [new RegExp(`\\bqualcosa\\b.*\\b(?:nulla|niente)\\b|\\b(?:chi|perche)\\b.*\\b(?:creat\\w*|esiste|fatto|c'e)\\b.*\\b${UNI}\\b`), 'bigbang', 'perche', ['nulla', 'multi']],
  [/\bbig ?bang\b.*\b(?:esplosione|esplos[ao]|scoppi\w*)\b/, 'bigbang', 'scoppio'], [/\bdove\b.*\bbig ?bang\b/, 'bigbang', 'dove'], [new RegExp(`\\bcentro (?:dell'|del )${UNI}\\b|\\b${UNI}\\b.*\\bcentro\\b`), 'bigbang', 'centro'],
  [new RegExp(`\\b(?:dove|in (?:che )?cosa|dentro (?:che )?cosa|verso (?:che )?cosa)\\b.*\\b(?:espand|allarg)\\w*`), 'bigbang', 'incosa'],
  [new RegExp(`^(?!.*\\bbuc[oh]).*(?:\\bquando\\b.*\\b(?:nat[oa]|iniziat\\w*|cominciat\\w*|avvenut\\w*|succ\\w*)\\b.*\\b(?:${UNI}|big ?bang|tutto)\\b|\\bquando\\b.*\\b(?:${UNI}|big ?bang)\\b.*\\b(?:nat[oa]|iniziat\\w*|cominciat\\w*|avvenut\\w*)\\b)`), 'bigbang', 'quando'],
  // i buchi bianchi, e che cosa succede a chi cade in un buco nero (la Terra, le stelle e la luce che ci cadono hanno la loro risposta nelle schede)
  [new RegExp(`\\b(?:esist\\w*|ver[oi]|real[ei]|vist[oi]?|osservat\\w*|trovat\\w*)\\b.*\\b${BB}\\b|\\b${BB}\\b.*\\b(?:esist\\w*|ver[oi]|real[ei]|vist[oi]?|osservat\\w*|trovat\\w*)\\b`), 'bianco', 'film:9'],
  [new RegExp(`\\bcos(?:a|')?[^?]{0,12}\\b${BB}\\b`), 'bianco', 'dice:0', ['bucomadre', 'rimbalzo']], [new RegExp(`\\b${BB}\\b|\\bwhite holes?\\b`), 'bianco', '', ['bucomadre', 'rimbalzo']],
  [new RegExp(`\\b${BN}\\b.*\\b(?:nasc\\w*|crea\\w*|genera\\w*|form\\w*|port\\w*|finisc\\w*|sbuc\\w*|arriv\\w*|and\\w*|c'e)\\b.* univers[oi]\\b|\\b(?:altra parte|oltre) d?(?:un|il|i|l|di|dei|del|el|ei|ello|egli)?(?: un)? ?${BN}\\b|\\bdove (?:finisc\\w*|esc\\w*|sbuc\\w*|port\\w*|v(?:a|ado|anno) (?:a finire|quell\\w*|chi|cio|le cose|la (?:materia|luce)))\\b.*\\b${BN}\\b|\\b${BN}\\b.*\\bdove (?:finisc\\w*|port\\w*|si (?:va|finisce|esce)|vado|esco)\\b`), 'bianco', '', ['bucomadre', 'multi']],
  [new RegExp(`^(?!.*\\b(?:terra|sole|luna|pianet\\w*|stell\\w*|luce|nebul\\w*|gas|materia)\\b).*(?:\\b(?:cado|cadi|cadiamo|cadess\\w*|cadere|cadendo|cadrei|casc\\w*|entrare|entrando|entriamo|entrass\\w*|finiamo|finiss\\w*|buttar\\w*|tuffar\\w*|(?:chi|si|ci|uno|qualcuno|persona|astronaut\\w*|spaziale|navicella|sonda|razzo)(?: che)? (?:cade|entra|butta|tuffa|finisce)|(?:se|io|mi|ci) (?:entro|entri|butto|butti|tuffo|tuffi|passo)|passare (?:attraverso|dentro|oltre)|attraversa(?:re|ndo|ss\\w*)|caduta|sopravviv\\w*|morire[im]\\w*|ultimi (?:secondi|istanti|attimi))\\b.*\\b${BN}\\b|\\bspaghett\\w*)`), 'bianco', 'cado'],
  [new RegExp(`\\b(?:viviamo|siamo|stiamo|${UNI}|nati)\\b.*\\b(?:dentro|in|da)\\b.*\\b${BN}\\b`), 'bucomadre'],
  [/\binflazion\w* etern\w*|\bunivers[oi] (?:parallel\w*|a bolle|bolla|figli[oa]?)\b|\b(?:altri|piu|molti|infiniti) universi\b/, 'multi'],
  [/\binflazion\w*\b/, 'bigbang', 'dice:1', ['multi']],
  [/\bbig ?bounce\b|\brimbalz\w*|\bgravita quantistica\b|\bgravita a loop\b/, 'rimbalzo'],
  [new RegExp(`\\bbig ?crunch\\b|\\bgrande crollo\\b|^(?!.*\\bbuc[oh]).*\\b${UNI}\\b.*\\b(?:richiud\\w*|contra\\w*|croll\\w*|collass\\w*|implod\\w*)\\b`), 'crollo'],
  [/\bbig ?rip\b|\bgrande strappo\b/, 'strappo'], [/\bbig ?(?:freeze|chill)\b|\bgrande gelo\b|\bmorte termica\b|\bentropia\b/, 'gelo'],
  [new RegExp(`^(?!.*\\b(?:dove|quando finisce il)\\b).*(?:\\b(?:fine|finir\\w*|finisc\\w*|muor\\w*|morir\\w*|morte|spegner\\w*)\\b.*\\b${UNI}\\b|\\b${UNI}\\b.*\\b(?:finir\\w*|finisc\\w*|fine|muore|morir\\w*|morte|spegner\\w*)\\b)`), 'gelo', '', ['strappo', 'crollo', 'vuoto']],
  [/\bfalso vuoto\b|\bvuoto\b.*\b(?:instabil\w*|cambi\w*|decad\w*|metastabil\w*)\b|\bdecadimento del vuoto\b/, 'vuoto'],
  [/\b(?:super)?stringhe\b|\bteoria delle corde\b|\bveneziano\b/, 'corde'], [/\bpenrose\b|\beon[ei]\b|\bcosmologia ciclica\b/, 'eoni'], [/\becpiro\w*|\bmembran[ae]\b|\bbrane\b|\bunivers[oi]\b.*\bciclic\w*|\bcicl\w* (?:dell'|del )(?:universo|cosmo)\b/, 'ciclico', '', ['rimbalzo', 'eoni']],
  [new RegExp(`\\bstato stazionario\\b|\\b${UNI}\\b.*\\b(?:sempre esistit\\w*|stazionari\\w*|etern\\w*|c'e sempre stat\\w*|da sempre)\\b|\\bsempre esistit\\w*\\b.*\\b${UNI}\\b`), 'stazionario', '', ['statico', 'multi', 'eoni']],
  [new RegExp(`\\b${UNI} (?:e )?(?:statico|immobile|fermo)\\b|\\bluce stanca\\b|\\bcostante cosmologica\\b`), 'statico'], [new RegExp(`\\benergia oscura\\b|\\bperche\\b.*\\b(?:${UNI}|espansione)\\b.*\\bacceler\\w*`), 'statico', 'energia', ['strappo', 'crollo']],
  [/\bsenza bordo\b|\bhartle\b|\bhawking\b.*\b(?:universo|inizio|big ?bang)\b|\b(?:universo|nato|nasce\w*)\b.*\bdal nulla\b/, 'nulla'], [new RegExp(`\\b${UNI} (?:specchio|gemello)\\b|\\bantiuniverso\\b`), 'specchio'],
  [/\b(?:quark|nucleosintesi|primi (?:atomi|nuclei)|prime (?:stelle|galassie)|eta oscura)\b/, 'bigbang', 'film'], [/\bbig ?bang\b/, 'bigbang'],
  [new RegExp(`\\b${UNI}\\b.*\\b(?:espand\\w*|espansione|allarg\\w*|gonfi\\w*|acceler\\w*)\\b|\\b(?:espansione|allargamento) (?:dell'|del )${UNI}\\b`), 'bigbang', 'dice:0', ['strappo', 'crollo']],
  [new RegExp(`^(?!.*\\b(?:parola|nome|significa|etimologia|buc[oh]i?)\\b).*(?:\\b(?:nat[oa]|nasc\\w*|origin\\w*|inizi\\w*|cominci\\w*|format[oa]|da dove viene)\\b.*\\b(?:${UNI}|tutto quanto)\\b|\\b${UNI}\\b.*\\b(?:nat[oa]|nasc\\w*|inizi\\w*|cominci\\w*|format[oa])\\b)|\\bcome\\b.*\\b(?:iniziat[oa]|cominciat[oa])\\b.*\\btutto\\b`), 'bigbang', '', ['nulla', 'rimbalzo', 'multi']],
];
const RISPOSTE = {
  cado: ['Se il buco nero è grande, all’inizio non succede niente. Passi l’orizzonte senza accorgertene, ma da lì non si torna più. Nel buco nero al centro della nostra galassia avresti ancora ventotto secondi, sul tuo orologio, prima di arrivare in fondo.', 'Intanto la gravità ti tira i piedi un po’ più della testa. A un secondo dal fondo è come averci appeso un libro, nell’ultimo decimo di secondo il peso arriva alle tonnellate, e nessun corpo resiste. I fisici la chiamano spaghettificazione. In un buco nero piccolo comincia prima ancora dell’orizzonte.'],
  prima: ['Nessuno lo sa.', 'C’è chi pensa che la domanda non abbia senso, perché anche il tempo sarebbe cominciato lì: come chiedere che cosa c’è a nord del Polo Nord. E c’è chi pensa che un prima ci fosse: un universo che si contraeva, un mondo accanto al nostro, un buco nero di un universo più grande.'],
  perche: ['La fisica racconta come l’universo è cambiato da un istante caldissimo in poi, non perché ci sia. Del primo istante non sappiamo ancora nulla.', 'Leibniz mise la domanda per iscritto nel 1714: perché c’è qualcosa, invece di niente? È ancora aperta, e non è soltanto dei fisici.'],
  dove: ['Dappertutto. Era lo spazio intero a essere caldo e denso, anche quello in cui sei adesso.', 'Per questo l’universo non ha un centro, e la prima luce ci arriva da ogni direzione.'],
  centro: ['Non ce l’ha. Da qualunque galassia si guardi, le altre si allontanano allo stesso modo: ognuna sembra il centro, e nessuna lo è.'],
  scoppio: ['No, anche se il nome lo fa pensare. Non ci fu uno scoppio in un punto, con le galassie scagliate in un vuoto già pronto: era lo spazio intero a essere caldo e denso, e poi si è allargato.'],
  incosa: ['Non si allarga dentro qualcosa. Non c’è un vuoto già pronto che l’universo riempie: è la distanza fra le galassie che cresce, dappertutto insieme.'],
  quando: ['Circa 13,8 miliardi di anni fa. Lo dicono le misure del satellite Planck, con un errore dello 0,2 per cento.'],
  energia: ['È il nome che diamo a ciò che fa accelerare l’espansione dello spazio: circa il 68 per cento di tutto. Che cosa sia, non lo sa nessuno.', 'La descrizione più semplice è una costante, la stessa che Einstein aggiunse alle sue equazioni e poi tolse. Se invece cambiasse nel tempo, cambierebbe anche il finale dell’universo.'],
};
const etimo = (t) => `${t.parola[0].charAt(0).toUpperCase()}${t.parola[0].slice(1)}. ${t.parola[1].it}`, firme = (t) => `Le firme: ${t.chi.it.replace(/ (\d{4})/g, ' ($1)').replace(/ · /g, ', ')}.`;
// tutti i paragrafi con cui si può rispondere, per registrarli: `T` sono le teorie. I capitoli dei film hanno già la loro voce
export const paragrafiNascita = (T) => [...Object.entries(RISPOSTE).flatMap(([k, v]) => v.map((t, i) => [`${k}${i}`, t])), ...T.flatMap((t) => [['firme', firme(t)], ['etimo', etimo(t)], ...[t.in, t.stato, ...t.dice, ...t.pro, ...t.contro].map((x, i) => [i, x.it])].map(([k, x]) => [`${t.id}:${k}`, x]))];
// Ritorna i paragrafi [{ text, i? }]; `i` è il capitolo del film che ne parla. `t` è una teoria di iniziodati.js
export function pickNascita(t, q, da = '') {
  const n = norm(q).replace(/'/g, ' '), kws = keywords(q), par = (...v) => v.filter(Boolean).map((text) => ({ text })), it = (x) => x.it, tipo = intentOf(q), voti = (v) => v.map((text, k) => ({ text, s: VOTE(text, kws) - k * 0.01 })).sort((a, b) => b.s - a.s);
  if (RISPOSTE[da]) return par(...RISPOSTE[da]);
  if (/:/.test(da)) { const [k, i] = da.split(':'); return k === 'film' ? [{ text: t.film[+i].tit, i: +i }] : par(it(t[k][+i])); }
  if (da === 'film') { const kws = keywords(q).filter((x) => !/^prim[ie]$/.test(x)), c = t.film.map((x, i) => ({ text: x.tit, i, s: VOTE(`${x.it} ${x.it} ${x.tit}`, kws) + VOTE(x.it, kws) - i * 0.01 })).sort((a, b) => b.s - a.s)[0]; return [{ text: c.text, i: c.i }]; }
  if (/\b(prov[ae]|dimostra\w*|ver[oa]|sicur\w*|certezz\w*|conferm\w*|sostien\w*|indizi\w*|come (lo )?sappiamo)\b/.test(n)) return par(it(t.stato), ...t.pro.map(it));
  if (/\b(problem\w*|dubb\w*|critic\w*|smentit\w*|sbagliat\w*|contro)\b/.test(n)) return par(it(t.stato), ...t.contro.map(it));
  if (tipo === 'etym') return par(etimo(t));
  if (tipo === 'story' || /\bchi\b/.test(n)) return par(firme(t), it(t.in));
  const meglio = voti([...t.dice, ...t.pro, ...t.contro].map(it))[0]; return par(it(t.in), meglio.s >= 2 ? meglio.text : it(t.dice[0]));
}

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

