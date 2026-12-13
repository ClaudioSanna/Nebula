// La voce di Kosmico, senza dipendenze (si prova anche da Node: tools/kosmico/prova-voce.mjs).
// Il browser non inventa voci: usa quelle che il telefono ha. Qui si decide come si legge un testo (numeri, unità, frasi, pause),
// quale delle voci del telefono è «maschile, calda e naturale» e come si riconoscono quelle che non lo sono.

// ------------------------------------------------------------------------------------- testo → parlato
const SUPD = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
const ORD_IT = ['', '', 'seconda', 'terza', 'quarta', 'quinta', 'sesta', 'settima', 'ottava', 'nona', 'decima', 'undicesima', 'dodicesima', 'tredicesima', 'quattordicesima', 'quindicesima'];
const ORD_EN = ['', '', 'squared', 'cubed', 'to the fourth', 'to the fifth', 'to the sixth', 'to the seventh', 'to the eighth', 'to the ninth', 'to the tenth', 'to the eleventh', 'to the twelfth', 'to the thirteenth', 'to the fourteenth', 'to the fifteenth'];
// ripulisce ciò che le voci sintetiche leggono male: unità, gradi, potenze, numeri a gruppi di tre cifre
export function speakable(text, lang = 'it') {
  const it = lang === 'it';
  let s = String(text || '').replace(/[   ]/g, ' ');
  s = s.replace(/(\d+)\s?([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m, n, sup) => { const p = +[...sup].map((c) => SUPD[c]).join(''); return it ? `${n} alla ${ORD_IT[p] || 'potenza di ' + p}` : `${n} ${ORD_EN[p] || 'to the power of ' + p}`; });
  s = s.replace(/(\d{1,3})(?: (\d{3}))+(?![\d])/g, (m) => m.replace(/ /g, ''));                  // «181 000» → «181000»
  s = s.replace(/°\s?C\b/g, it ? ' gradi Celsius' : ' degrees Celsius').replace(/(\d)\s?°/g, it ? '$1 gradi' : '$1 degrees');
  s = s.replace(/\bkm\/s\b/g, it ? 'chilometri al secondo' : 'kilometres per second').replace(/\bkm\/h\b/g, it ? 'chilometri all’ora' : 'kilometres per hour').replace(/\bm\/s\b/g, it ? 'metri al secondo' : 'metres per second');
  s = s.replace(/\bkm\b/g, it ? 'chilometri' : 'kilometres').replace(/\b(UA|AU)\b/g, it ? 'unità astronomiche' : 'astronomical units').replace(/\bly\b/g, it ? 'anni luce' : 'light-years').replace(/(\d)\s?pc\b/g, it ? '$1 parsec' : '$1 parsecs');
  s = s.replace(/M☉/g, it ? 'masse solari' : 'solar masses').replace(/\bMyr\b/g, it ? 'milioni di anni' : 'million years').replace(/\bGyr\b/g, it ? 'miliardi di anni' : 'billion years');
  s = s.replace(/(\d)\s?%/g, it ? '$1 per cento' : '$1 percent').replace(/×/g, it ? ' per ' : ' times ').replace(/[≈~]/g, it ? 'circa ' : 'about ').replace(/→/g, it ? ' verso ' : ' to ');
  s = s.replace(/([^\w])[−–]\s?(?=\d)/g, it ? '$1meno ' : '$1minus ').replace(/\s[—–]\s/g, ', ').replace(/[«»“”"‹›]/g, '').replace(/[()\[\]]/g, ', ').replace(/[*_#]/g, '');
  s = s.replace(/\p{Extended_Pictographic}/gu, '').replace(/\s*,\s*,/g, ',').replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1');
  return s.trim();
}

// il testo diviso in frasi (lo stesso taglio serve alla voce e alla riga evidenziata mentre parla). Si spezza a metà frase solo se è molto lunga:
// ogni pezzo che la voce legge da solo finisce con un tono «di chiusura», e troppi pezzi fanno suonare il parlato a scatti.
export function parts(text, max = 200) {
  const s = String(text || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').replace(/(\d)\.(\d)/g, '$1\u0001$2').trim(); if (!s) return [];     // «600.000» non è una fine di frase
  const raw = (s.match(/[^.!?…]+(?:[.!?…]+["»”’)]*|$)\s*/g) || [s]).map((x) => x.trim().replace(/\u0001/g, '.')).filter(Boolean);
  const out = [];
  for (const x of raw) {
    if (out.length && (out[out.length - 1].length < 28 || x.length < 14) && out[out.length - 1].length + x.length < max) { out[out.length - 1] += ' ' + x; continue; }
    if (x.length <= max) { out.push(x); continue; }
    let cur = '';
    const bits = x.split(/([,;:])\s+/), frag = [];                  // si taglia dopo una virgola solo se segue uno spazio: «1,5» resta intero
    for (let k = 0; k < bits.length; k += 2) { const w = (bits[k] + (bits[k + 1] || '')).trim(); if (w) frag.push(w); }
    for (const w of frag) { if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
    if (cur) out.push(cur);
  }
  return out;
}
// I pezzi che la voce REGISTRATA legge d'un fiato (le schede): frasi intere, unite fino a `max` caratteri. Una registrazione più lunga ha un ritmo più
// naturale di tante frasi incollate, e i file sono meno. Si taglia sempre a fine frase; solo una frase lunghissima si spezza alle virgole.
export function blocchi(text, max = 450) {
  const out = []; let cur = '';
  for (const f of parts(text, 1e9).flatMap((x) => (x.length > 700 ? parts(x, 360) : [x]))) {
    if (cur && cur.length + 1 + f.length > max) { out.push(cur); cur = f; } else cur = cur ? cur + ' ' + f : f;
  }
  if (cur) out.push(cur);
  return out;
}
// L'atlante dei nomi: ciò che si legge aprendo la scheda di un nome (il nome, che cosa significa, la nota), com'è sullo schermo.
// `r` = { name, m: {it,en}, note: {it,en} }. Lo usa l'atlante e lo strumento che registra: così le registrazioni trovano lo stesso testo.
export function nomeDaLeggere(r, lang = 'it') {
  const it = lang === 'it', meaning = (r.m && (r.m[lang] || r.m.it)) || '';
  const note = (r.note && (r.note[lang] || r.note.it)) || (it ? 'Nome ufficiale approvato dall’IAU.' : 'Official name approved by the IAU.');
  return [r.name + '.', meaning ? (it ? 'Significa «' + meaning + '».' : 'Means “' + meaning + '”.') : '', note].filter(Boolean).join(' ');
}
// la pausa dopo un pezzo: lunga dove la frase finisce, breve dove era solo una virgola (una voce pacata respira tra una frase e l'altra)
export const gapAfter = (txt) => (/[.!?…]["»”’)]*\s*$/.test(String(txt || '')) ? 420 : 170);

// ------------------------------------------------------------------------------------- chi parla: uomo, donna, e quanto suona bene
const norm = (v) => `${(v && v.name) || ''} ${(v && v.voiceURI) || ''}`.toLowerCase();
export const voiceId = (v) => (v && (v.voiceURI || v.name)) || '';
const words = (list) => new RegExp('(?:^|[^a-zà-ÿ])(?:' + list.join('|') + ')(?![a-zà-ÿ])');
// nomi con cui le voci si presentano su telefoni e computer: Apple, Microsoft, Google, Samsung e simili
const NAMES_M = words(['luca', 'cosimo', 'diego', 'giorgio', 'riccardo', 'marco', 'roberto', 'stefano', 'matteo', 'nicola', 'paolo', 'alessio', 'davide', 'fabio', 'giovanni', 'francesco', 'benigno', 'calimero', 'cataldo', 'gianni', 'lisandro', 'rinaldo',
  'eddy', 'reed', 'rocko', 'grandpa', 'daniel', 'arthur', 'oliver', 'thomas', 'fred', 'alex', 'aaron', 'rishi', 'george', 'david', 'mark', 'guy', 'ryan', 'eric', 'roger', 'brian', 'christopher', 'andrew', 'james', 'ralph', 'bruce', 'gordon', 'evan', 'nathan', 'tom']);
const NAMES_F = words(['alice', 'federica', 'paola', 'emma', 'elsa', 'isabella', 'fabiola', 'fiamma', 'imelda', 'irma', 'palmira', 'pierina', 'silvia', 'carla', 'chiara', 'giulia', 'lucia', 'elena', 'sara', 'alessandra', 'francesca', 'valentina', 'bianca',
  'flo', 'sandy', 'shelley', 'grandma', 'samantha', 'serena', 'kate', 'martha', 'susan', 'hazel', 'zira', 'libby', 'sonia', 'maisie', 'karen', 'moira', 'tessa', 'fiona', 'victoria', 'allison', 'ava', 'joanna', 'jenny', 'aria', 'michelle', 'kathy', 'vicki', 'amy', 'jessica']);
const F_WORD = /(?:^|[^a-z])(?:female|femminile|femmina|donna|woman)(?![a-z])/, M_WORD = /(?:^|[^a-z])(?:male|maschile|maschio|uomo)(?![a-z])/;
// 'm' (voce da uomo), 'f' (da donna) o null (il telefono non lo dice)
export function voiceGender(v) {
  const s = norm(v);
  if (F_WORD.test(s)) return 'f';                                   // «…#female_1», «Google UK English Female»
  if (M_WORD.test(s)) return 'm';                                   // «…#male_1», «Google UK English Male»
  const smt = /smt([fm])\d/.exec(s); if (smt) return smt[1];       // la voce di serie dei Samsung: «it-IT-SMTf00»
  if (/google (italiano|us english|español|français|deutsch)/.test(s)) return 'f';   // le voci di Google per computer
  const f = NAMES_F.test(s), m = NAMES_M.test(s);
  return f && !m ? 'f' : m && !f ? 'm' : null;
}
const GOOD = /neural|natural|wavenet|studio|premium|enhanced|migliorat|alta qualit|high quality|siri/, POOR = /espeak|pico|flite|festival|mbrola|sapi|eloquence|compact|compatt|robot/;
// punteggio di una voce: prima chi suona da uomo, poi le voci «naturali» e quelle in rete (se c'è rete), in fondo le voci da sintetizzatore d'altri tempi
export function voiceRank(v, o = {}) {
  const online = o.online !== false, g = voiceGender(v), s = norm(v);
  let r = g === 'm' ? 30 : g === 'f' ? 0 : 12;                     // chi non dice se è uomo o donna sta in mezzo
  if (GOOD.test(s)) r += 4; if (POOR.test(s)) r -= 6;
  r += v.localService ? 1 : (online ? 2 : -8);                     // in rete di solito suona meglio; senza rete non parla affatto
  if (/^(it[-_]it|en[-_](gb|us))/i.test(v.lang || '')) r += 1;
  return r;
}
export const sortVoices = (list, o) => list.slice().sort((a, b) => voiceRank(b, o) - voiceRank(a, o) || String(a.name).localeCompare(String(b.name)));
// la voce da usare: quella scelta (se il telefono ce l'ha ancora), altrimenti la migliore. Senza rete si scartano quelle che hanno bisogno della rete.
export function pickVoice(list, saved, o = {}) {
  if (!list || !list.length) return null;
  if (saved) { const mine = list.find((v) => voiceId(v) === saved) || list.find((v) => v.name === saved); if (mine) return mine; }
  const usable = o.online === false ? list.filter((v) => v.localService) : list;
  return sortVoices(usable.length ? usable : list, o)[0];
}
// «Luca · maschile, sul telefono»; se due voci hanno lo stesso nome si numerano
export function voiceLabel(v, it = true, n = 0) {
  const g = voiceGender(v);
  const tags = [g === 'm' ? (it ? 'maschile' : 'male') : g === 'f' ? (it ? 'femminile' : 'female') : '', v.localService ? (it ? 'sul telefono' : 'on the phone') : (it ? 'in rete' : 'online')].filter(Boolean);
  return `${v.name}${n ? ' ' + n : ''} · ${tags.join(', ')}`;
}
// per il rapporto di diagnostica: tutto ciò che il telefono dice della voce
export function describeVoice(v) { return `${v.name}${v.voiceURI && v.voiceURI !== v.name ? ' [' + v.voiceURI + ']' : ''} · ${v.lang} · ${v.localService ? 'sul telefono' : 'in rete'} · ${voiceGender(v) || '?'}`; }
export function summarizeVoices(list) {
  const n = list.length, g = list.map(voiceGender), male = g.filter((x) => x === 'm').length, female = g.filter((x) => x === 'f').length;
  return { n, male, female, unknown: n - male - female, hasMale: male > 0, allFemale: n > 0 && female === n };
}

// ------------------------------------------------------------------------------------- la voce registrata
// Ogni frammento che l'app dice ad alta voce può avere una registrazione, fatta in anticipo (tools/kosmico/voce/). Il file si chiama come
// l'impronta del testo parlato (speakable): lo stesso calcolo serve al browser e allo strumento che registra, quindi i due si incontrano
// senza elenchi da tenere allineati. Se il testo cambia cambia l'impronta, e il frammento torna alla voce del telefono finché non lo si registra di nuovo.
export function chiave(text) {                                       // cyrb53 in base 36 (al massimo 11 caratteri)
  const s = String(text || ''); let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
// Parole che la voce registrata leggerebbe a modo suo (all'inglese). Valgono solo per ciò che si manda alla voce: sullo schermo, e nella chiave, il testo resta com'è.
const PRONUNCE = { it: [[/\bRigel\b/g, 'Righel']], en: [] };
export function recitabile(text, lang = 'it') { let s = speakable(text, lang); for (const [re, to] of PRONUNCE[lang] || []) s = s.replace(re, to); return s; }
// le frasi fisse che l'app dice (stanno qui perché le registrazioni le trovino dallo stesso testo)
export const FRASI = {
  demo: { it: 'La luce del Sole impiega otto minuti per arrivare fino a noi. Quella della stella più vicina, più di quattro anni.', en: 'Sunlight takes eight minutes to reach us. Light from the nearest star takes more than four years.' },
  fineViaggio: { it: 'Il viaggio finisce qui. Il cielo, invece, resta.', en: 'The journey ends here. The sky stays.' },
};
// le chiavi di un elenco di frammenti, e se sono tutti registrati (un frammento senza parole non ha bisogno di registrazione); `index` è {chiave: millisecondi}
export function clipKeys(list, lang, index) {
  const keys = (list || []).map((t) => { const s = speakable(t, lang); return s ? chiave(s) : ''; });
  const ok = !!index && keys.some(Boolean) && keys.every((k) => !k || Object.prototype.hasOwnProperty.call(index, k));
  return { keys, ok };
}
export const clipPath = (key, lang = 'it') => `voce/${lang}/${key}.mp3`;                // relativo alla cartella di kosmico/

// ------------------------------------------------------------------------------------- le scelte salvate
// Calda e pacata: un filo più lenta del normale e quasi al tono naturale della voce (abbassarlo molto la rende metallica).
export const VOICE_DEFAULTS = { auto: false, name: '', rate: 0.88, pitch: 0.95, v: 2, rec: true, introVoice: true };       // rec: dove c'è, la voce registrata (Rigel); altrimenti quella del telefono. introVoice: l'apertura è raccontata a voce
export function migrateVoiceCfg(saved) {
  const c = Object.assign({}, VOICE_DEFAULTS, saved || {});
  if (!saved || !saved.v) {                                        // scelte di prima: voce più grave e più rapida; se non le hai toccate passano ai valori nuovi
    if (!saved || saved.pitch === undefined || saved.pitch === 0.8) c.pitch = VOICE_DEFAULTS.pitch;
    if (!saved || saved.rate === undefined || saved.rate === 0.9) c.rate = VOICE_DEFAULTS.rate;
    c.v = VOICE_DEFAULTS.v;
  }
  return c;
}
