#!/usr/bin/env node
// Una ripresa sola: tutte le frasi che si ascoltano di seguito (una scheda intera, l'apertura) si registrano in UNA richiesta, così la voce è la stessa dall'inizio alla fine.
//   node tools/kosmico/voce/ripresa.mjs --scheda iss lavoro.json       prepara il lavoro: i pezzi della scheda nell'ordine di lettura, con le chiavi dell'app (non chiama nessuno).
//                                                                      Con --nuovi solo i pezzi che non hanno ancora la registrazione (un testo aggiunto a una scheda già registrata).
//                                                                      Poi si ritocca a mano il campo `t`, che è ciò che la voce legge: numeri e date in lettere, accenti sui nomi stranieri («Zarià»). `k` non si tocca.
//   node tools/kosmico/voce/ripresa.mjs lavoro.json voce.wav [--costo]  registra e scrive il WAV nel lavoro (con --costo dice solo quanto si spende)
//   node tools/kosmico/voce/ripresa.mjs --lotto lavoro1.json lavoro2.json …       tante riprese insieme, in un lotto: metà prezzo, pronte in qualche minuto. Il WAV va accanto al lavoro (lavoro1.wav);
//                                                                      se ci si ferma, si rilancia con --nome batches/… (lo dice appena parte) e non si paga di nuovo
//   python3 tools/kosmico/voce/come-le-schede.py lavoro.json cartella --kbps 64       taglia, porta al timbro delle schede, salva gli MP3 e durate.json
//   node tools/kosmico/voce/ripresa.mjs lavoro.json --controlla cartella [--solo k,k]   riascolta i pezzi uno per uno e mostra le parole diverse. Una frase finita nel pezzo accanto è un taglio
//                                                                      sbagliato: si scrive in `da` (secondi nel WAV) dove comincia davvero quel pezzo e si rifà il passo prima. Un trascrittore sbaglia spesso
//                                                                      i nomi e le vocali finali: prima di registrare di nuovo si riascolta solo quel punto.
// Alla fine: gli MP3 in kosmico/voce/it/, le durate in indice-schede.json (o indice.json), poi prova-voce-registrata.mjs. La chiave di Google: vedi gemini.mjs.
import fs from 'node:fs'; import { blocchi, speakable, chiave } from '../../../kosmico/js/voci.js'; import { parla, ascoltaMp3, lancia, attendi, NOTE } from './gemini.mjs';
const A = process.argv.slice(2), opz = (n) => { const i = A.indexOf('--' + n); return i < 0 ? null : A[i + 1] || ''; }, leggi = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const scheda = opz('scheda'), cart = opz('controlla'), file = scheda ? A[A.indexOf('--scheda') + 2] : A[0];
if (!file) { console.log('uso: vedi in testa al file'); process.exit(1); }
if (file === '--lotto') {
  const L = A.slice(1).filter((x) => x.endsWith('.json')), nome = opz('nome') || (await (async () => { const r = await lancia(L.map((f) => ({ key: f, testo: leggi(f).flatMap((g) => g.frasi).map((x) => x.t).join('\n\n') })), { note: NOTE.normale, nome: 'kosmico-riprese' }); if (r.err) { console.log('non partito: ' + r.err); process.exit(1); } return r.name; })());
  console.log(`${L.length} riprese nel lotto ${nome}`); let era = ''; const r = await attendi(nome, { ogni: 15000, log: (st) => { if (st !== era) console.log(new Date().toISOString().slice(11, 19), era = st); } }); if (r.err) { console.log(r.err); process.exit(1); } let tot = 0;
  for (const [f, x] of r.risultati) { if (x.err) { console.log(`${f}: ${x.err}`); continue; } const w = f.replace(/\.json$/, '.wav'), l = leggi(f); fs.writeFileSync(w, x.wav); l[0].ciak = [w]; fs.writeFileSync(f, JSON.stringify(l, null, 1)); tot += x.token; console.log(`${w}: ${(x.wav.length / 48000).toFixed(1)} s, ${x.token} gettoni`); }
  console.log(`in tutto ${tot} gettoni ≈ ${(tot * 4.5 / 1e6).toFixed(4)} $`);
} else if (scheda) {
  const c = leggi(new URL('./schede.json', import.meta.url)).schede.find((x) => x.id === scheda); if (!c) { console.log('scheda non trovata in schede.json: ' + scheda); process.exit(1); }
  const gia = A.includes('--nuovi') ? leggi(new URL('../../../kosmico/voce/indice-schede.json', import.meta.url)).clip.it : {};
  const frasi = c.n.flatMap(([, t]) => blocchi(t)).map((p) => speakable(p, 'it')).map((t) => ({ k: chiave(t), t })).filter((f) => !(f.k in gia));
  fs.writeFileSync(file, JSON.stringify([{ frasi, ciak: [] }], null, 1)); console.log(`${frasi.length} pezzi → ${file}; da scrivere in lettere: ${(frasi.map((f) => f.t).join(' ').match(/\S*\d\S*/g) || []).join(' ') || 'niente'}`);
} else if (cart !== null) {
  const solo = (opz('solo') || '').split(',').filter(Boolean), F = leggi(file).flatMap((g) => g.frasi).filter((f) => !solo.length || solo.includes(f.k)), par = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+/g) || [];
  const diverse = (a, b) => {                                                                     // le parole in meno (−) e in più (+), nell'ordine
    const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1)), o = []; let i = 0, j = 0;
    for (let p = a.length - 1; p >= 0; p--) for (let q = b.length - 1; q >= 0; q--) L[p][q] = a[p] === b[q] ? L[p + 1][q + 1] + 1 : Math.max(L[p + 1][q], L[p][q + 1]);
    while (i < a.length || j < b.length) { if (i < a.length && j < b.length && a[i] === b[j]) { i++; j++; } else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) o.push('−' + a[i++]); else o.push('+' + b[j++]); } return o;
  };
  let n = 0, male = 0; const righe = [];
  await Promise.all(Array.from({ length: 6 }, async () => { while (n < F.length) { const i = n++, f = F[i]; let r; for (let t = 0; t < 3; t++) { r = await ascoltaMp3(fs.readFileSync(`${cart}/${f.k}.mp3`)); if (r.testo || r.fatale) break; await new Promise((y) => setTimeout(y, 4000)); }
    const d = r.testo ? diverse(par(f.t), par(r.testo)) : ['nessuna trascrizione: ' + r.err]; if (d.length) male++; righe[i] = `${d.length ? '?  ' : 'ok '} ${f.k.padEnd(12)} ${f.t.slice(0, 40)}${d.length ? '\n      ' + d.join(' ') + '\n      sentito: ' + (r.testo || '') : ''}`; } }));
  console.log(righe.join('\n') + `\n${F.length} pezzi riascoltati, ${male} da guardare`);
} else {
  const L = leggi(file), testo = L.flatMap((g) => g.frasi).map((f) => f.t).join('\n\n'), sec = testo.length / 13.2;
  console.log(`${testo.length} caratteri ≈ ${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')} di voce ≈ ${(sec * 25 * 9 / 1e6).toFixed(3)} $ (il doppio dal 2027)`); if (A.includes('--costo')) process.exit(0);
  const r = await parla(testo, { note: NOTE.normale }); if (r.err) { console.log('non registrato: ' + r.err); process.exit(1); }
  fs.writeFileSync(A[1], r.wav); L[0].ciak = [A[1]]; fs.writeFileSync(file, JSON.stringify(L, null, 1)); console.log(`${(r.wav.length / 48000).toFixed(1)} s → ${A[1]} · ${r.token} gettoni ≈ ${(r.token * 9 / 1e6).toFixed(4)} $`);
}
