// La voce di Kosmico, senza dipendenze (si prova anche da Node: tools/kosmico/prova-voce.mjs).
// Qui si decide come si legge un testo (numeri, unità, frasi, pause) e come si trovano le sue registrazioni.
// C'è una voce sola, quella registrata (Rigel): nessuna voce del telefono.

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

// ------------------------------------------------------------------------------------- la voce registrata
// Ogni frammento che l'app dice ad alta voce può avere una registrazione, fatta in anticipo (tools/kosmico/voce/). Il file si chiama come
// l'impronta del testo parlato (speakable): lo stesso calcolo serve al browser e allo strumento che registra, quindi i due si incontrano
// senza elenchi da tenere allineati. Se il testo cambia cambia l'impronta, e il frammento resta senza voce finché non lo si registra di nuovo.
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
// Un istante di silenzio (WAV, un canale), per sbloccare il lettore prima che Rigel parli. La frequenza conta: su Android Chrome apre l'uscita audio con la frequenza
// del primo suono e, finché quel lettore resta aperto, ci fa passare anche tutti gli altri. Fino alla versione 23 qui c'era un silenzio a 8.000 campioni al secondo:
// l'inizio dell'apertura usciva tagliato a 4.000 Hz, «come da una telefonata», con registrazioni perfette. Mai sotto la frequenza delle registrazioni (24.000).
export function silenzio(hz = 48000, sec = 0.04) {
  const n = Math.round(hz * sec) * 2, le = (v, b) => { let o = ''; for (let i = 0; i < b; i++) o += String.fromCharCode((v >> (8 * i)) & 255); return o; };
  return 'data:audio/wav;base64,' + btoa('RIFF' + le(36 + n, 4) + 'WAVEfmt ' + le(16, 4) + le(1, 2) + le(1, 2) + le(hz, 4) + le(hz * 2, 4) + le(2, 2) + le(16, 2) + 'data' + le(n, 4) + '\0'.repeat(n));
}

// ------------------------------------------------------------------------------------- le scelte salvate
// Calda e pacata: un filo più lenta del normale (0,88 = la velocità a cui sono registrate, 1 sarebbe più svelta).
export const VOICE_DEFAULTS = { auto: false, rate: 0.88, vol: 1, v: 3, introVoice: true };       // auto: i viaggi guidati a voce. vol: il volume (0–1). introVoice: l'apertura è raccontata a voce
// di quanto accelerare o rallentare una registrazione. Vicino alla velocità naturale vale 1: così il browser la suona com'è, senza rielaborarla (allungare o accorciare una voce le lascia un'ombra metallica)
export const passo = (rate, k = 1) => { const f = Math.max(0.75, Math.min(1.3, rate * k / VOICE_DEFAULTS.rate)); return Math.abs(f - 1) < 0.04 ? 1 : f; };
export function migrateVoiceCfg(saved) {
  const c = Object.assign({}, VOICE_DEFAULTS, saved || {});
  for (const k of ['name', 'pitch', 'rec']) delete c[k];           // scelte di quando c'era anche la voce del telefono: non servono più
  if (!saved || !saved.v) { if (!saved || saved.rate === undefined || saved.rate === 0.9) c.rate = VOICE_DEFAULTS.rate; }       // scelte di prima: voce più rapida; se non l'hai toccata passa al valore nuovo
  c.v = VOICE_DEFAULTS.v;
  return c;
}
