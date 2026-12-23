#!/usr/bin/env node
// Registra con Gemini (voce «Iapetus») i testi che Kosmico dice ad alta voce, e li mette in kosmico/voce/ con un indice.
//   node tools/kosmico/voce/genera.mjs --elenco                 cosa c'è da registrare, quanto dura, quanto costa (non chiama nessuno)
//   node tools/kosmico/voce/genera.mjs [--pacchetto 1|2|tutti]  registra quello che manca (si può interrompere e riprendere)
// Pacchetto 1 = ciò che serve subito (viaggi, contemplazione, apertura…) → indice.json; pacchetto 2 = le schede (molte ore) → indice-schede.json.
// Le schede si estraggono dall'app con estrai-schede.mjs (→ schede.json); si possono registrare per sezioni (--sezioni title,lead,origin,principle).
// Le richieste vanno a Google in lotti (batch): niente limite al minuto, metà prezzo, risposta dopo qualche minuto. Anche il controllo (trascrizione) va in lotti.
// Opzioni: --stile normale|lenta · --lotto N (frammenti per lotto, al massimo 40) · --secondi S (voce per lotto, 420) · --paralleli N (lotti insieme, 6)
//          --recupera [--ore H] [--lotti RE] (prima riprende i lotti rimasti sul server senza processo: quelli ancora in corso e quelli finiti nelle ultime H ore, 3;
//                      con --lotti solo quelli il cui nome corrisponde all'espressione, es. 'g1-(6[1-9]|7[0-2])/72': utile per non ricontrollare lotti già elaborati)
//          --max N (si ferma dopo N registrazioni) · --kbps N (MP3: 64 per il pacchetto 1, 48 per le schede) · --senza-ascolto (salta la verifica) · --senza-prova (salta le tre frasi di prova prima di un lavoro lungo) · --forza (rifà anche ciò che c'è)
// La chiave: variabile GEMINI_API_KEY (vedi gemini.mjs); nell'ambiente di sviluppo del progetto la mette il proxy di rete. Serve ffmpeg (con libmp3lame).
// Prezzo di Gemini Flash TTS: circa 1,35 centesimi per minuto di voce fino al 31/12/2026, poi il doppio: conviene registrare tutto prima.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { raccogli, DESCRIZIONE } from './testi.mjs'; import { lancia, lanciaAscolto, ascoltaMp3, sonda, attendi, elencaLotti, NOTE, MODELLO, VOCE } from './gemini.mjs'; import { pcmDaWav, pulisci, mp3 } from './audio.mjs';

const DEST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../kosmico/voce'), FILE = { 1: 'indice.json', 2: 'indice-schede.json' };
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); if (i < 0) return d; const v = process.argv[i + 1]; return v && !v.startsWith('--') ? v : true; };
const lang = arg('lingua', 'it'), pacchetto = arg('pacchetto', '1') === 'tutti' ? 'tutti' : +arg('pacchetto', '1'), stile = NOTE[arg('stile', 'normale')] || NOTE.normale;
const LOTTO = +arg('lotto', 40), SECONDI = +arg('secondi', 420), PAR = +arg('paralleli', 6), MAX = +arg('max', 1e9), senzaAscolto = !!arg('senza-ascolto', false), forza = !!arg('forza', false);
const sezioni = typeof arg('sezioni', false) === 'string' ? arg('sezioni').split(',') : null;
const kbpsDi = (p) => +arg('kbps', p === 2 ? 48 : 64);
const dormi = (ms) => new Promise((r) => setTimeout(r, ms));
const sec = (car) => car * 0.088, min = (car) => sec(car) / 60, dollari = (m) => m * 1500 * 9 / 1e6 / 2;       // ≈ 11 caratteri al secondo; 25 token di audio al secondo, 9 $ per milione, metà prezzo in lotti

// ------------------------------------------------------------------------------------- gli indici (uno per pacchetto)
const file = (p) => path.join(DEST, FILE[p]);
function leggi(p) { try { const j = JSON.parse(fs.readFileSync(file(p), 'utf8')); j.clip = j.clip || {}; j.clip[lang] = j.clip[lang] || {}; return j; } catch (e) { return { v: 1, voce: VOCE, modello: MODELLO, clip: { it: {}, en: {} } }; } }
const ixs = { 1: leggi(1), 2: leggi(2) };
function scriviFile(p) {                                                                    // una riga per frammento: le modifiche si leggono bene nei confronti di git
  const ix = ixs[p], righe = Object.keys(ix.clip).sort().map((l) => `${JSON.stringify(l)}:{\n${Object.keys(ix.clip[l]).sort().map((k) => `${JSON.stringify(k)}:${ix.clip[l][k]}`).join(',\n')}\n}`);
  fs.writeFileSync(file(p), `{"v":${ix.v},"voce":${JSON.stringify(ix.voce)},"modello":${JSON.stringify(ix.modello)},"clip":{\n${righe.join(',\n')}\n}}\n`);
}
const sporchi = new Set(); let timer = null;
function svuota() { clearTimeout(timer); timer = null; for (const p of sporchi) scriviFile(p); sporchi.clear(); }
const rimanda = (p) => { sporchi.add(p); if (!timer) timer = setTimeout(svuota, 3000); };
process.on('exit', svuota); for (const sg of ['SIGINT', 'SIGTERM']) process.on(sg, () => { svuota(); process.exit(130); });
const fatto = (k) => k in ixs[1].clip[lang] || k in ixs[2].clip[lang];

// ------------------------------------------------------------------------------------- l'elenco
const { items, conta, gruppi } = await raccogli(lang, pacchetto, { sezioni });
if (arg('elenco', false)) {
  let car = 0, mancano = 0, carMancano = 0;
  for (const g of gruppi) {
    const l = items.filter((x) => x.gruppo === g), c = l.reduce((s, x) => s + x.testo.length, 0), m = l.filter((x) => !fatto(x.key)), cm = m.reduce((s, x) => s + x.testo.length, 0);
    car += c; mancano += m.length; carMancano += cm;
    console.log(`${g.padEnd(15)} ${String(l.length).padStart(5)} frammenti ${String(c).padStart(8)} caratteri ≈ ${(min(c) / 60).toFixed(1).padStart(5)} ore · da fare: ${String(m.length).padStart(5)} (${(min(cm) / 60).toFixed(1)} ore ≈ ${(dollari(min(cm)) * 1.25).toFixed(2)} $, ${Math.round(sec(cm) * kbpsDi(g === 'schede' ? 2 : 1) / 8 / 1024)} MB)   ${DESCRIZIONE[g] || ''}`);
    if (g === 'schede') for (const f of [1, 2, 3]) { const lf = m.filter((x) => x.fase === f), cf = lf.reduce((s, x) => s + x.testo.length, 0); console.log(`   fase ${f}: ancora ${String(lf.length).padStart(5)} frammenti ≈ ${(min(cf) / 60).toFixed(1)} ore ≈ ${(dollari(min(cf)) * 1.25).toFixed(2)} $`); }
  }
  console.log(`totale ${items.length} frammenti, ${(min(car) / 60).toFixed(1)} ore di voce; da fare ${mancano} (${(min(carMancano) / 60).toFixed(1)} ore ≈ ${(dollari(min(carMancano)) * 1.25).toFixed(2)} $ con qualche ripetizione)`);
  const rigel = items.filter((x) => /\bRigel\b/.test(x.base)); if (rigel.length) console.log(`«Rigel» compare in ${rigel.length} frammenti: si pronuncia «Righel» (vedi PRONUNCE in voci.js)`);
  process.exit(0);
}

// ------------------------------------------------------------------------------------- il controllo
// le parole attese e quelle sentite: si confrontano solo le parole di almeno tre lettere (i numeri la voce li dice a parole e la trascrizione li scrive in cifre)
// il trascrittore, ogni tanto, premette una riga in inglese («The transcription of the audio input is:», «Rules: …», «get_audio_gcs_path»): non è parlato, si toglie
const METARIGA = /^\s*(?:the transcription|transcription|here(?:'s| is)|using |rules?:|- (?:write|use|do)|get_audio|okay|sure|output|note:)[^\n]*$/gim;
const parole = (s) => (String(s).replace(METARIGA, ' ').toLowerCase().replace(/righel/g, 'rigel').match(/[a-zà-ÿ]{3,}/g) || []);
// un numero scritto a lettere, anche attaccato («dodicimilasettecentoquarantadue»): se nel testo c'erano le cifre, non conta come parola in più
const NUMERO = /^(?:zero|uno|una|un|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette|diciotto|diciannove|vent[ie]?|trent[ae]?|quarant[ae]?|cinquant[ae]?|sessant[ae]?|settant[ae]?|ottant[ae]?|novant[ae]?|cento|cent|mille|mila|milion[ei]|miliard[oi]|bilion[ei]|trilion[ei]|virgola|punto)+$/;
function confronta(atteso, sentito) {
  const a = parole(atteso), s = parole(sentito), pool = new Map(); for (const w of s) pool.set(w, (pool.get(w) || 0) + 1);
  let tr = 0; for (const w of a) if (pool.get(w) > 0) { tr++; pool.set(w, pool.get(w) - 1); }
  const cifre = /\d/.test(atteso); let extra = 0; for (const [w, n] of pool) if (n > 0 && !(cifre && NUMERO.test(w))) extra += n;
  return { recall: a.length ? tr / a.length : 1, extra, attese: a.length };
}
let nuovi = 0, token = 0; const dubbi = [], nonControllati = [], migliore = new Map(), prove = new Map(); let totale = 0;
// controllo locale: durata e silenzi; poi l'MP3 (quello che finirà nell'app)
function analisi(it, r) {
  if (!r || r.err) return { it, problemi: ['non arrivata: ' + (r && r.err)] };
  token += r.token || 0;
  let lav; try { lav = pulisci(pcmDaWav(r.wav)); } catch (e) { return { it, problemi: [e.message] }; }
  if (!lav) return { it, problemi: ['audio vuoto'] };
  const problemi = [], car = it.testo.length, mc = lav.ms / car;
  if (car >= 12 && (mc < 45 || mc > 190)) problemi.push(`durata strana: ${lav.ms} ms per ${car} caratteri`);
  if (lav.maxInterno >= 1100) problemi.push(`silenzio di ${lav.maxInterno} ms dentro il frammento`);
  return { it, lav, mp3: mp3(lav.pcm, kbpsDi(it.pacchetto)), problemi };
}
// controllo per trascrizione: le parole sono quelle del testo, e non c'è altro. Nei frammenti lunghi una frase saltata pesa meno, quindi si è più severi.
function giudica(p, a) {
  const q = confronta(p.it.testo, a.testo), n = q.attese, lungo = n >= 25, minR = lungo ? 0.9 : 0.8, maxE = lungo ? Math.max(3, Math.round(n * 0.06)) : 3;
  if (n >= 2 && (q.recall < minR || q.extra > maxE)) p.problemi.push(`parole: ${Math.round(q.recall * 100)}% di quelle attese, ${q.extra} in più — «${a.testo.slice(0, 90)}»`);
  else if (n === 1 && q.recall < 1) p.problemi.push(`parola non riconosciuta — «${a.testo.slice(0, 60)}»`);
}
// Il controllo un frammento alla volta, qualche richiesta insieme: pochi secondi invece dei minuti (o dell'attesa a vuoto) di un lotto. Se troppi falliscono, si ricade sul lotto.
// Se Google ha chiuso il rubinetto (credito finito, tetto di spesa) ci si ferma subito, salvando l'indice: i lotti già pagati restano sul server e si riprendono con --recupera.
function fermaSeChiuso(messaggio) { console.log(`\n!! FERMO: ${messaggio}\n   (credito: https://ai.studio/projects · tetto di spesa mensile: https://ai.studio/spend; poi si riprende con --recupera, vedi docs/kosmico-stato.md)`); svuota(); process.exit(3); }
let ascoltiInCorso = 0;
async function ascoltaDiretto(pezzi) {
  const out = new Map(); let i = 0, guasti = 0;
  const lavora = async () => {
    while (i < pezzi.length) {
      const p = pezzi[i++]; let r = { err: 'non provato' };
      for (let t = 0; t < 3; t++) {
        while (ascoltiInCorso >= 8) await dormi(200);
        ascoltiInCorso++; try { r = await ascoltaMp3(p.mp3); } finally { ascoltiInCorso--; }
        if (r.testo !== undefined) break;
        if (r.fatale) fermaSeChiuso(r.err);
        await dormi(4000 * (t + 1));
      }
      if (r.testo !== undefined) out.set(p.it.key, r); else { guasti++; out.set(p.it.key, { err: r.err }); }
    }
  };
  await Promise.all(Array.from({ length: 4 }, lavora));
  if (guasti > pezzi.length * 0.25) { console.log(`   ! controllo diretto: ${guasti} su ${pezzi.length} non riusciti: provo col lotto`); return null; }
  return out;
}
async function ascoltaLotto(pezzi, nome) {
  const diretto = await ascoltaDiretto(pezzi); if (diretto) return diretto;
  for (let t = 0; t < 3; t++) {
    const l = await lanciaAscolto(pezzi.map((p) => ({ key: p.it.key, mp3: p.mp3 })), { nome });
    if (l.name) { const r = await attendi(l.name, { tipo: 'testo', ogni: 15000 }); if (!r.err) return r.risultati; console.log(`   ! ${nome}: ${r.err}`); } else console.log(`   ! ${nome}: ${l.err}`);
    await dormi(20000 * (t + 1));
  }
  return null;
}
let ultimoSalvataggio = Date.now();
function salva(p) {
  fs.writeFileSync(path.join(DEST, lang, p.it.key + '.mp3'), p.mp3); ixs[p.it.pacchetto].clip[lang][p.it.key] = p.lav.ms; rimanda(p.it.pacchetto); nuovi++; ultimoSalvataggio = Date.now();
  if (p.problemi.length) dubbi.push({ key: p.it.key, testo: p.it.base, problemi: p.problemi });
}
// la guardia: se per 12 minuti non si salva nulla, si chiede a Google una cosa minuscola per sapere se ha chiuso il rubinetto (credito finito, tetto di spesa) e, se sì, ci si ferma subito
setInterval(async () => {
  if (Date.now() - ultimoSalvataggio < 12 * 60000) return;
  const s = await sonda(); if (s.chiuso) fermaSeChiuso(s.messaggio);
}, 120000).unref();

// ------------------------------------------------------------------------------------- il lavoro
fs.mkdirSync(path.join(DEST, lang), { recursive: true });
let daFare = items.filter((x) => forza || !fatto(x.key)).slice(0, MAX); totale = daFare.length;
console.log(`da registrare: ${daFare.length} frammenti su ${items.length} (${(min(daFare.reduce((s, x) => s + x.testo.length, 0)) / 60).toFixed(1)} ore circa)`);
// i risultati di un lotto (arrivati ora, o recuperati dal server): controllo locale, controllo per trascrizione, salvataggio; ciò che non va finisce in `rifare`
const elabora = async (lotto, r, etichetta, t0, rifare) => {
  const pezzi = lotto.map((it) => analisi(it, r.risultati.get(it.key)));
  const buoni = pezzi.filter((p) => p.lav);
  let ascolto = null;
  if (!senzaAscolto && buoni.length) ascolto = await ascoltaLotto(buoni, `kosmico-ascolto-${etichetta}`);
  if (!senzaAscolto && buoni.length && !ascolto) console.log(`   ! lotto ${etichetta}: il controllo per trascrizione non è riuscito: i frammenti si salvano senza`);
  let ok = 0, ripeti = 0, dub = 0;
  for (const p of pezzi) {
    if (p.lav && ascolto) { const a = ascolto.get(p.it.key); if (a && a.testo !== undefined) giudica(p, a); else if (a && a.err) console.log(`   (ascolto non riuscito per «${p.it.testo.slice(0, 30)}»: ${a.err})`); }
    if (p.lav && !ascolto && !senzaAscolto) nonControllati.push(p.it.key);
    prove.set(p.it.key, (prove.get(p.it.key) || 0) + 1);
    if (p.lav) { const m = migliore.get(p.it.key); if (!m || p.problemi.length < m.problemi.length || (p.problemi.length === m.problemi.length && p.lav.maxInterno < m.lav.maxInterno)) migliore.set(p.it.key, p); }
    if (p.problemi.length && prove.get(p.it.key) < 3) { rifare.push(p.it); ripeti++; if (ripeti <= 3) console.log(`   ~ da rifare: «${p.it.testo.slice(0, 50)}» ${p.problemi.join('; ').slice(0, 160)}`); }
    else if (migliore.get(p.it.key)) { const m = migliore.get(p.it.key); salva(m); if (m.problemi.length) dub++; else ok++; migliore.delete(p.it.key); }
    else { dubbi.push({ key: p.it.key, testo: p.it.base, problemi: p.problemi }); console.log(`   ✗ «${p.it.testo.slice(0, 50)}» non registrato: ${p.problemi.join('; ').slice(0, 120)}`); }
  }
  console.log(`   lotto ${etichetta}: ${lotto.length} frammenti in ${Math.round((Date.now() - t0) / 60000)} min → salvati ${ok + dub}${dub ? ` (di cui ${dub} con dubbi)` : ''}, da rifare ${ripeti} · fatti ${nuovi}/${totale}`);
};
// --recupera: i lotti che stanno ancora sul server (per 48 ore) e il cui processo non c'è più (interrotto, o rimasto senza credito): se hanno finito, se ne salvano i risultati
if (arg('recupera', false)) {
  const ore = +arg('ore', 3), solo = typeof arg('lotti', false) === 'string' ? new RegExp(arg('lotti')) : null;                              // --lotti RE: solo i lotti il cui nome corrisponde (es. 'g1-(6[5-9]|7[01])/72')
  const sul = (await elencaLotti()).filter((b) => (/RUNNING|PENDING/.test(b.stato) || (/SUCCEEDED/.test(b.stato) && Date.parse(b.creato) > Date.now() - ore * 3600e3)) && (!solo || solo.test(b.nome)));
  const perChiave = new Map(items.map((x) => [x.key, x])), rifatti = [];
  console.log(`\n== recupero: ${sul.length} lotti sul server`);
  // pochi lotti per volta: scaricarli tutti insieme (ognuno porta decine di MB di audio) li fa scadere, e controllarli uno dopo l'altro costa ore
  let prossimo = 0;
  const lavoratore = async () => {
    while (prossimo < sul.length) {
      const b = sul[prossimo++], r = await attendi(b.name, { ogni: 10000, maxMs: /SUCCEEDED/.test(b.stato) ? 300000 : 25000 });                  // quelli ancora in corso si guardano un momento solo
      if (r.err) { console.log(`   ! ${b.nome}: ${r.err}`); continue; }
      const lotto = [...r.risultati.keys()].map((k) => perChiave.get(k)).filter((x) => x && (forza || !fatto(x.key)));
      if (!lotto.length) { console.log(`   ${b.nome}: niente di nuovo`); continue; }
      await elabora(lotto, r, b.nome, Date.now(), rifatti);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, sul.length) }, lavoratore));
  daFare = items.filter((x) => forza || !fatto(x.key)).slice(0, MAX); totale = daFare.length;
}
for (let giro = 1; daFare.length && giro <= 4; giro++) {
  // i lotti: al massimo LOTTO frammenti e circa SECONDI secondi di voce ciascuno
  const lotti = []; let cur = [], s = 0;
  for (const it of daFare) { if (cur.length && (cur.length >= LOTTO || s + sec(it.testo.length) > SECONDI)) { lotti.push(cur); cur = []; s = 0; } cur.push(it); s += sec(it.testo.length); }
  if (cur.length) lotti.push(cur);
  console.log(`\n== giro ${giro}: ${daFare.length} frammenti in ${lotti.length} lotti, ${PAR} per volta`);
  const rifare = [];
  const lavora = async (lotto, n) => {
    const etichetta = `g${giro}-${n}/${lotti.length}`;
    try {
      let l; for (let t = 0; t < 5; t++) { l = await lancia(lotto.map((x) => ({ key: x.key, testo: x.testo })), { note: stile, nome: `kosmico-voce-${etichetta}` }); if (l.name) break; console.log(`   ! lotto ${etichetta}: ${l.err}`); await dormi(30000 * (t + 1)); }
      if (!l.name) { rifare.push(...lotto); return; }
      const t0 = Date.now(); const r = await attendi(l.name, { ogni: 15000 });
      if (r.err) { console.log(`   ! lotto ${etichetta}: ${r.err}`); rifare.push(...lotto); return; }
      await elabora(lotto, r, etichetta, t0, rifare);
    } catch (e) { console.log(`   ! lotto ${etichetta}: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); rifare.push(...lotto.filter((x) => !fatto(x.key))); }
  };
  // La prova: prima di un lavoro lungo si registrano tre frasi sole. Dal dicembre 2026 il modello legge ad alta voce anche le note di regia che precedono il testo:
  // se le frasi di prova escono sbagliate ci si ferma qui, invece di pagare tutto per tre giri (è successo il 23 dicembre 2026: 1,46 $ per 25 minuti utili).
  if (giro === 1 && daFare.length > 6 && !arg('senza-prova', false)) {
    const prova = daFare.filter((x) => x.testo.length >= 30).slice(0, 3);
    if (prova.length === 3) {
      console.log('   prova con tre frasi…'); await lavora(prova, 'prova');
      const male = prova.filter((x) => !fatto(x.key)).length;
      if (male >= 2) { console.log(`\n!! FERMO: ${male} frasi di prova su 3 sono sbagliate (vedi sopra): la voce non dice solo il testo. Va cambiato il modo di chiederla (battuta() in gemini.mjs) prima di registrare il resto.\n   Le registrazioni già pagate restano 48 ore sul server; per proseguire comunque: --senza-prova.`); svuota(); process.exit(4); }
      for (const l of lotti) for (let i = l.length - 1; i >= 0; i--) if (fatto(l[i].key)) l.splice(i, 1);
      rifare.length = 0; rifare.push(...prova.filter((x) => !fatto(x.key))); for (const l of lotti) for (let i = l.length - 1; i >= 0; i--) if (rifare.includes(l[i])) l.splice(i, 1);
    }
  }
  const coda = lotti.map((l, i) => [l, i + 1]).filter(([l]) => l.length);
  await Promise.all(Array.from({ length: Math.min(PAR, coda.length) }, async () => { while (coda.length) { const [l, i] = coda.shift(); await lavora(l, i); } }));
  daFare = rifare.filter((x, i, a) => !fatto(x.key) && a.findIndex((y) => y.key === x.key) === i);
}
for (const it of daFare) if (!fatto(it.key)) dubbi.push({ key: it.key, testo: it.base, problemi: ['non registrato'] });
svuota();
let kb = 0; for (const p of [1, 2]) for (const k of Object.keys(ixs[p].clip[lang])) { try { kb += fs.statSync(path.join(DEST, lang, k + '.mp3')).size; } catch (e) { /* niente */ } }
console.log(`\nfatto: ${nuovi} nuovi, ${Object.keys(ixs[1].clip[lang]).length + Object.keys(ixs[2].clip[lang]).length} in tutto (${(kb / 1048576).toFixed(1)} MB). Audio generato: ${(token / 25 / 60).toFixed(1)} min ≈ ${(token * 9 / 1e6 / 2).toFixed(2)} $ (prezzo dei lotti).`);
if (nonControllati.length) console.log(`NON CONTROLLATI per trascrizione: ${nonControllati.length}`);
if (dubbi.length) { console.log(`DA CONTROLLARE A ORECCHIO (${dubbi.length}):`); for (const d of dubbi) console.log(` - ${d.key} «${d.testo.slice(0, 80)}» → ${d.problemi.join('; ')}`); }
