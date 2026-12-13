#!/usr/bin/env node
// Registra con Gemini (voce «Iapetus») i testi che Kosmico dice ad alta voce, e li mette in kosmico/voce/ con un indice.
//   node tools/kosmico/voce/genera.mjs --elenco                 cosa c'è da registrare, quanto dura, quanto costa (non chiama nessuno)
//   node tools/kosmico/voce/genera.mjs [--pacchetto 1|2|tutti]  registra quello che manca (si può interrompere e riprendere)
// Le richieste vanno a Google in lotti (batch): niente limite al minuto, metà prezzo, risposta dopo qualche minuto.
// Opzioni: --stile normale|lenta · --lotto N (frammenti per lotto, 40) · --max N (si ferma dopo N registrazioni) · --senza-ascolto (salta la verifica per trascrizione) · --forza (rifà anche ciò che c'è)
// La chiave: variabile GEMINI_API_KEY (vedi gemini.mjs); nell'ambiente di sviluppo del progetto la mette il proxy di rete. Serve ffmpeg (con libmp3lame).
// Prezzo di Gemini Flash TTS: circa 1,35 centesimi per minuto di voce fino al 31/12/2026, poi il doppio: conviene registrare tutto prima.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { raccogli, DESCRIZIONE } from './testi.mjs'; import { ascolta, lancia, attendi, NOTE, MODELLO, VOCE } from './gemini.mjs'; import { pcmDaWav, wavDaPcm, pulisci, mp3 } from './audio.mjs';

const DEST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../kosmico/voce'), IDX = path.join(DEST, 'indice.json');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); if (i < 0) return d; const v = process.argv[i + 1]; return v && !v.startsWith('--') ? v : true; };
const lang = arg('lingua', 'it'), pacchetto = arg('pacchetto', '1') === 'tutti' ? 'tutti' : +arg('pacchetto', '1'), stile = NOTE[arg('stile', 'normale')] || NOTE.normale;
const LOTTO = +arg('lotto', 40), MAX = +arg('max', 1e9), senzaAscolto = !!arg('senza-ascolto', false), forza = !!arg('forza', false);
const dormi = (ms) => new Promise((r) => setTimeout(r, ms));
const min = (car) => car * 0.088 / 60, dollari = (m) => m * 1500 * 9 / 1e6 / 2;               // ≈ 11 caratteri al secondo; 25 token di audio al secondo, 9 $ per milione, metà prezzo in lotti

function leggi() { try { const j = JSON.parse(fs.readFileSync(IDX, 'utf8')); j.clip = j.clip || {}; j.clip[lang] = j.clip[lang] || {}; return j; } catch (e) { return { v: 1, voce: VOCE, modello: MODELLO, clip: { it: {}, en: {} } }; } }
function scrivi(ix) {                                                                       // una riga per frammento: le modifiche si leggono bene nei confronti di git
  const righe = Object.keys(ix.clip).sort().map((l) => `${JSON.stringify(l)}:{\n${Object.keys(ix.clip[l]).sort().map((k) => `${JSON.stringify(k)}:${ix.clip[l][k]}`).join(',\n')}\n}`);
  fs.writeFileSync(IDX, `{"v":${ix.v},"voce":${JSON.stringify(ix.voce)},"modello":${JSON.stringify(ix.modello)},"clip":{\n${righe.join(',\n')}\n}}\n`);
}
// le parole attese e quelle sentite: si confrontano solo le parole di almeno tre lettere (i numeri la voce li dice a parole e la trascrizione li scrive in cifre)
const parole = (s) => (String(s).toLowerCase().match(/[a-zà-ÿ]{3,}/g) || []);
function confronta(atteso, sentito) {
  const a = parole(atteso), s = parole(sentito), pool = new Map(); for (const w of s) pool.set(w, (pool.get(w) || 0) + 1);
  let tr = 0; for (const w of a) if (pool.get(w) > 0) { tr++; pool.set(w, pool.get(w) - 1); }
  const extra = [...pool.values()].reduce((x, y) => x + y, 0);
  return { recall: a.length ? tr / a.length : 1, extra, attese: a.length };
}

const { items, conta, gruppi } = await raccogli(lang, pacchetto);
const ix = leggi(); const fatti = ix.clip[lang];
if (arg('elenco', false)) {
  let car = 0, mancano = 0, carMancano = 0;
  for (const g of gruppi) { const l = items.filter((x) => x.gruppo === g), c = l.reduce((s, x) => s + x.testo.length, 0), m = l.filter((x) => !(x.key in fatti)); car += c; mancano += m.length; carMancano += m.reduce((s, x) => s + x.testo.length, 0);
    console.log(`${g.padEnd(15)} ${String(l.length).padStart(4)} frammenti ${String(c).padStart(7)} caratteri ≈ ${min(c).toFixed(1).padStart(5)} min · ancora da fare: ${m.length}   (${DESCRIZIONE[g] || ''})`); }
  console.log(`totale ${items.length} frammenti, ${car} caratteri ≈ ${min(car).toFixed(1)} min di voce; da fare ${mancano} (${min(carMancano).toFixed(1)} min ≈ ${(dollari(min(carMancano)) * 1.3).toFixed(2)} $ con qualche ripetizione)`);
  const rigel = items.filter((x) => /\bRigel\b/.test(x.base)); if (rigel.length) console.log(`«Rigel» compare in ${rigel.length} frammenti: si pronuncia «Righel» (vedi PRONUNCE in voci.js)`);
  process.exit(0);
}

fs.mkdirSync(path.join(DEST, lang), { recursive: true });
let nuovi = 0, token = 0; const dubbi = [], migliore = new Map(), prove = new Map();
const dormi2 = (ms) => new Promise((r) => setTimeout(r, ms));
// controlla una registrazione: durata, silenzi lunghi dentro, e per trascrizione che le parole siano quelle del testo e nient'altro
async function valuta(it, r) {
  if (r.err) return { it, problemi: ['non arrivata: ' + r.err] };
  token += r.token || 0;
  let lav; try { lav = pulisci(pcmDaWav(r.wav)); } catch (e) { return { it, problemi: [e.message] }; }
  if (!lav) return { it, problemi: ['audio vuoto'] };
  const problemi = [], car = it.testo.length, mc = lav.ms / car;
  if (car >= 12 && (mc < 45 || mc > 190)) problemi.push(`durata strana: ${lav.ms} ms per ${car} caratteri`);
  if (lav.maxInterno >= 1100) problemi.push(`silenzio di ${lav.maxInterno} ms dentro il frammento`);
  if (!senzaAscolto) {
    const a = await ascolta(wavDaPcm(lav.pcm));
    if (a.err) console.log(`   (ascolto non riuscito per «${it.testo.slice(0, 30)}»: ${a.err})`);
    else { const q = confronta(it.testo, a.testo);
      if (q.attese >= 2 && (q.recall < 0.8 || q.extra > 3)) problemi.push(`parole: ${Math.round(q.recall * 100)}% di quelle attese, ${q.extra} in più — «${a.testo.slice(0, 90)}»`);
      else if (q.attese === 1 && q.recall < 1) problemi.push(`parola non riconosciuta — «${a.testo.slice(0, 60)}»`); }
  }
  return { it, lav, problemi };
}
function salva(p) {
  fs.writeFileSync(path.join(DEST, lang, p.it.key + '.mp3'), mp3(p.lav.pcm)); fatti[p.it.key] = p.lav.ms; scrivi(ix); nuovi++;
  if (p.problemi.length) dubbi.push({ key: p.it.key, testo: p.it.base, problemi: p.problemi });
}
let daFare = items.filter((x) => forza || !(x.key in fatti)).slice(0, MAX); console.log(`da registrare: ${daFare.length} frammenti su ${items.length} (${min(daFare.reduce((s, x) => s + x.testo.length, 0)).toFixed(1)} min circa)`);
for (let giro = 1; daFare.length && giro <= 4; giro++) {
  console.log(`\n== giro ${giro}: ${daFare.length} frammenti in ${Math.ceil(daFare.length / LOTTO)} lotti`);
  const lotti = []; for (let i = 0; i < daFare.length; i += LOTTO) lotti.push(daFare.slice(i, i + LOTTO));
  const rifare = [];
  const lavora = async (lotto, n) => {
    let l; for (let t = 0; t < 5; t++) { l = await lancia(lotto.map((x) => ({ key: x.key, testo: x.testo })), { note: stile, nome: `kosmico-voce-${giro}-${n}` }); if (l.name) break; console.log(`   ! lotto ${n}: ${l.err}`); await dormi2(30000 * (t + 1)); }
    if (!l.name) { rifare.push(...lotto); return; }
    console.log(`   lotto ${n} (${lotto.length} frammenti) mandato: ${l.name}`);
    let ultimo = ''; const r = await attendi(l.name, { log: (st, b) => { const s = st + ' ' + JSON.stringify(b || {}); if (s !== ultimo) { ultimo = s; console.log(`   lotto ${n}: ${st} ${b && b.successfulRequestCount ? b.successfulRequestCount + '/' + b.requestCount : ''}`); } } });
    if (r.err) { console.log(`   ! lotto ${n}: ${r.err}`); rifare.push(...lotto); return; }
    console.log(`   lotto ${n} arrivato: controllo i frammenti…`);
    for (let k = 0; k < lotto.length; k += 4) {                                           // il controllo (trascrizione) va a quattro per volta
      const pezzo = lotto.slice(k, k + 4), vals = await Promise.all(pezzo.map((it) => valuta(it, r.risultati.get(it.key) || { err: 'mancante nei risultati' })));
      for (const p of vals) {
        prove.set(p.it.key, (prove.get(p.it.key) || 0) + 1);
        if (p.lav) { const m = migliore.get(p.it.key); if (!m || p.problemi.length < m.problemi.length || (p.problemi.length === m.problemi.length && p.lav.maxInterno < m.lav.maxInterno)) migliore.set(p.it.key, p); }
        if (p.problemi.length && prove.get(p.it.key) < 3) { console.log(`   ~ da rifare: «${p.it.testo.slice(0, 50)}» ${p.problemi.join('; ').slice(0, 160)}`); rifare.push(p.it); }
        else if (migliore.get(p.it.key)) salva(migliore.get(p.it.key));
        else { dubbi.push({ key: p.it.key, testo: p.it.base, problemi: p.problemi }); console.log(`   ✗ «${p.it.testo.slice(0, 50)}» non registrato: ${p.problemi.join('; ').slice(0, 120)}`); }
      }
    }
  };
  await Promise.all(lotti.map((l, n) => lavora(l, n + 1)));
  daFare = rifare;
}
for (const it of daFare) if (!(it.key in fatti)) dubbi.push({ key: it.key, testo: it.base, problemi: ['non registrato'] });
scrivi(ix);
const kb = Object.keys(fatti).reduce((s, k) => { try { return s + fs.statSync(path.join(DEST, lang, k + '.mp3')).size; } catch (e) { return s; } }, 0) / 1024;
console.log(`\nfatto: ${nuovi} nuovi, ${Object.keys(fatti).length} in tutto (${(kb / 1024).toFixed(1)} MB). Audio generato: ${(token / 25 / 60).toFixed(1)} min ≈ ${(token * 9 / 1e6 / 2).toFixed(2)} $ (prezzo dei lotti).`);
if (dubbi.length) { console.log(`DA CONTROLLARE A ORECCHIO (${dubbi.length}):`); for (const d of dubbi) console.log(` - ${d.key} «${d.testo.slice(0, 80)}» → ${d.problemi.join('; ')}`); }
