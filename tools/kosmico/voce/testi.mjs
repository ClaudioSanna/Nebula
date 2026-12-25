// Tutto ciò che l'app dice ad alta voce e che si può registrare in anticipo, raccolto dagli stessi moduli che l'app usa (tours, calm, sundata, origin,
// le schede) e tagliato dalle stesse funzioni (parts → speakable → chiave): così le registrazioni e l'app si incontrano sullo stesso testo.
// I testi che dipendono da dove sei o da che ora è (dove siamo, il tempo del Sole, le schede di stelle ed esopianeti generate al volo) non si possono
// registrare: li legge la voce del telefono.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const JS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../kosmico/js');
// Il pacchetto 1 è ciò che serve subito (viaggi, contemplazione, apertura…): sta in indice.json, si può scaricare tutto per l'uso senza rete.
// Il pacchetto 2 sono le schede dei corpi (molte ore di voce): sta in indice-schede.json e si scarica una scheda alla volta, quando la si ascolta.
export const PACCHETTI = { 1: ['contemplazione', 'viaggi', 'demo', 'sole', 'origine', 'apertura', 'film', 'altare'], 2: ['schede', 'nomi', 'teorie', 'certo'] };
export const DESCRIZIONE = { altare: 'Monte d’Accoddi com’era: il testo di ogni punto di vista', certo: 'Monte d’Accoddi com’era: la scheda «Che cosa è certo»', nomi: 'atlante dei nomi (nome, significato e nota di ogni stella)', demo: 'frase di prova in Impostazioni', contemplazione: 'modalità contemplazione', viaggi: 'viaggi guidati', sole: 'Il Sole nel tempo (nomi e testi delle fasi)', origine: 'Origine del Sistema Solare (nomi e testi)', apertura: 'apertura da Monte d’Accoddi (la didascalia di ogni scala)', schede: 'schede dei corpi scritte a mano: titolo, riassunto e testo', film: 'Come è nato l’universo: i film (una didascalia per capitolo)', teorie: 'Come è nato l’universo: l’idea e la scheda di ogni teoria, e le risposte di «Chiedi a Rigel»' };
// le sezioni di una scheda, in tre tempi: prima ciò che si ascolta per primo, poi il resto (si registrano in quest'ordine)
export const FASI = { title: 1, lead: 1, vista: 1, origin: 1, principle: 1, rhythm: 2, story: 2, analogy: 2, etym: 3, thought: 3 };
export const pacchettoDi = (g) => +Object.keys(PACCHETTI).find((p) => PACCHETTI[p].includes(g));

// i moduli dei testi non toccano la pagina quando si caricano, ma importano cose che la nominano: si danno loro dei finti
function finti() {
  const stub = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : stub), apply: () => stub, construct: () => stub, set: () => true });
  const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  def('window', globalThis); def('document', stub); def('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
  def('navigator', { language: 'it-IT', onLine: true, userAgent: 'node' }); def('location', { search: '', hash: '' });
}
const carica = (f) => import(pathToFileURL(path.join(JS, f)).href);

// `sezioni`: solo per le schede, quali sezioni (title, lead, origin…) prendere; senza, tutte
export async function raccogli(lang = 'it', pacchetto = 1, { sezioni = null } = {}) {
  finti();
  const { parts, blocchi, speakable, recitabile, chiave, FRASI } = await carica('voci.js');
  const per = new Map(), conta = {};
  const add = (gruppo, fonte, testo, { spezza = parts, fase = 1 } = {}) => {
    for (const p of spezza(testo)) {
      const base = speakable(p, lang); if (!base) continue;
      const key = chiave(base); let it = per.get(key);
      if (!it) { it = { key, gruppo, fase, pacchetto: pacchettoDi(gruppo), base, testo: recitabile(p, lang), fonti: [] }; per.set(key, it); conta[gruppo] = (conta[gruppo] || 0) + 1; }
      it.fonti.push(fonte);
    }
  };
  const gruppi = pacchetto === 'tutti' ? [].concat(...Object.values(PACCHETTI)) : PACCHETTI[pacchetto];
  for (const g of gruppi) {
    if (g === 'demo') add('demo', 'demo', FRASI.demo[lang]);
    if (g === 'contemplazione') { const { SCENES, BYE } = await carica('calm.js'); SCENES.forEach((s, i) => add(g, `calm#${i + 1}`, s[lang] ?? s.it)); add(g, 'calm#fine', BYE[lang] ?? BYE.it); }
    if (g === 'viaggi') { const { TOURS } = await carica('tours.js'); for (const t of TOURS) t.steps.forEach((s, i) => add(g, `${t.id}#${i + 1}`, s[lang] ?? s.it)); add(g, 'viaggio#fine', FRASI.fineViaggio[lang]); }
    if (g === 'sole') { const { INFO } = await carica('sundata.js'); for (const [id, x] of Object.entries(INFO)) { add(g, id + ':nome', x.name[lang] ?? x.name.it); add(g, id + ':testo', x.blurb[lang] ?? x.blurb.it); } }
    if (g === 'origine') { const { STAGES } = await carica('origin.js'); for (const s of STAGES) { add(g, s.id + ':nome', s.name[lang] ?? s.name.it); add(g, s.id + ':testo', s.text[lang] ?? s.text.it); } }
    if (g === 'apertura') { const { SEGS, narrazione, saluto } = await carica('introtesti.js'); saluto(lang).forEach((x, i) => add(g, `apertura#saluto${i + 1}`, x)); for (const sg of SEGS) add(g, `apertura#${sg.id}`, narrazione(sg.id, lang)); }
    if (g === 'film' && lang === 'it') { const { TEORIE } = await carica('iniziodati.js'); for (const t of TEORIE) t.film.forEach((c, i) => add(g, `${t.id}#${i + 1}`, c.tit, { spezza: blocchi })); }
    if (g === 'teorie' && lang === 'it') { const { TEORIE, letture } = await carica('iniziodati.js'); for (const t of TEORIE) for (const x of letture(t)) add(g, `${t.id}:${x.sec}${x.i}`, x.t, { spezza: blocchi, fase: 3 }); const { paragrafiNascita } = await carica('askcore.js'); for (const [f, x] of paragrafiNascita(TEORIE)) add(g, `chiedi#${f}`, x, { spezza: blocchi, fase: 3 }); }
    if (g === 'altare' && lang === 'it') { const { MOMENTI } = await carica('accoddidati.js'); for (const [ep, M] of Object.entries(MOMENTI)) for (const m of M) add(g, `altare#${ep}.${m.id}`, m.testo.it, { spezza: blocchi }); }
    if (g === 'certo' && lang === 'it') { const { letture } = await carica('accoddidati.js'); for (const x of letture()) add(g, `altare:${x.sec}${x.i}`, x.t, { spezza: blocchi, fase: 3 }); }
    if (g === 'schede') for (const x of await schede(lang, sezioni)) add(g, x.fonte, x.testo, { spezza: blocchi, fase: FASI[x.sezione] || 3 });
    if (g === 'nomi') for (const x of await nomi(lang)) add(g, x.fonte, x.testo, { spezza: blocchi, fase: 3 });
  }
  const ordine = (g) => gruppi.indexOf(g);
  return { items: [...per.values()].sort((a, b) => ordine(a.gruppo) - ordine(b.gruppo) || a.fase - b.fase), conta, gruppi };
}
// I testi delle schede scritte a mano, ciascuno com'è sullo schermo (titolo, riassunto, paragrafi delle sezioni che raccontano): li ha tirati fuori
// dall'app aperta in un browser estrai-schede.mjs, che usa lo stesso disegno della scheda; qui si leggono dal file schede.json.
async function schede(lang, sezioni) {
  if (lang !== 'it') return [];                                                          // solo in italiano
  let j; try { j = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'schede.json'), 'utf8')); } catch (e) { return []; }
  const ok = sezioni ? new Set(sezioni) : null, out = [];
  for (const c of j.schede) c.n.forEach(([sezione, testo], i) => { if (!ok || ok.has(sezione)) out.push({ fonte: `${c.id}:${sezione}${i}`, sezione, testo }); });
  return out;
}
// L'atlante dei nomi: per ogni nome, ciò che si legge aprendone la scheda (nome, significato, nota), composto dalla stessa funzione dell'app
async function nomi(lang) {
  if (lang !== 'it') return [];                                                          // solo in italiano
  const { nomeDaLeggere } = await carica('voci.js');
  let j; try { j = JSON.parse(fs.readFileSync(path.join(JS, '../data/names.json'), 'utf8')); } catch (e) { return []; }
  return j.rows.map((r) => ({ fonte: 'nome:' + r[0], testo: nomeDaLeggere({ name: r[1], m: { it: r[6], en: r[7] }, note: { it: r[8], en: r[9] } }, lang) }));
}
