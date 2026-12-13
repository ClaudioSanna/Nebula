// Tutto ciò che l'app dice ad alta voce e che si può registrare in anticipo, raccolto dagli stessi moduli che l'app usa (tours, calm, sundata, origin,
// le schede) e tagliato dalle stesse funzioni (parts → speakable → chiave): così le registrazioni e l'app si incontrano sullo stesso testo.
// I testi che dipendono da dove sei o da che ora è (dove siamo, il tempo del Sole, le schede di stelle ed esopianeti generate al volo) non si possono
// registrare: li legge la voce del telefono.
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const JS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../kosmico/js');
export const PACCHETTI = { 1: ['contemplazione', 'viaggi', 'demo', 'sole', 'origine'], 2: ['schede'] };
export const DESCRIZIONE = { demo: 'frase di prova in Impostazioni', contemplazione: 'modalità contemplazione', viaggi: 'viaggi guidati', sole: 'Il Sole nel tempo (nomi e testi delle fasi)', origine: 'Origine del Sistema Solare (nomi e testi)', schede: 'schede dei corpi: titolo e riassunto' };

// i moduli dei testi non toccano la pagina quando si caricano, ma importano cose che la nominano: si danno loro dei finti
function finti() {
  const stub = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : stub), apply: () => stub, construct: () => stub, set: () => true });
  const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  def('window', globalThis); def('document', stub); def('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
  def('navigator', { language: 'it-IT', onLine: true, userAgent: 'node' }); def('location', { search: '', hash: '' });
}
const carica = (f) => import(pathToFileURL(path.join(JS, f)).href);

export async function raccogli(lang = 'it', pacchetto = 1) {
  finti();
  const { parts, speakable, recitabile, chiave, FRASI } = await carica('voci.js');
  const per = new Map(), conta = {};
  const add = (gruppo, fonte, testo) => {
    for (const p of parts(testo)) {
      const base = speakable(p, lang); if (!base) continue;
      const key = chiave(base); let it = per.get(key);
      if (!it) { it = { key, gruppo, base, testo: recitabile(p, lang), fonti: [] }; per.set(key, it); conta[gruppo] = (conta[gruppo] || 0) + 1; }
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
    if (g === 'schede') for (const x of await schede(lang)) add(g, x.fonte, x.testo);
  }
  const ordine = (g) => gruppi.indexOf(g);
  return { items: [...per.values()].sort((a, b) => ordine(a.gruppo) - ordine(b.gruppo)), conta, gruppi };
}
// i titoli e i riassunti delle schede scritte a mano (le stesse righe che la scheda mostra in cima): nel pacchetto 2
async function schede(lang) { return []; }
