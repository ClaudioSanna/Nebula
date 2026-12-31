#!/usr/bin/env node
/* «Come è nato l'universo», senza browser: i numeri della storia vera contro quelli pubblicati e contro quelli scritti nei testi; i film provati a ogni fotogramma (niente salti, tempo di leggere);
 * le sedici teorie complete nelle due lingue, con le fonti; le sculture del tempo. Il disegno e l'interfaccia li prova prova-inizio-schermo.cjs, le domande a Rigel prova-domande.mjs.
 * Uso: node tools/kosmico/prova-inizio.mjs
 */
import * as D from '../../kosmico/js/iniziodati.js'; import { FORME, scolpisci } from '../../kosmico/js/inizioforme.js'; import { VUOTO } from '../../kosmico/js/iniziostato.js'; import { blocchi, speakable, chiave } from '../../kosmico/js/voci.js'; import fs from 'node:fs';
const CODA = +/CODA = (\d+)/.exec(fs.readFileSync(new URL('../../kosmico/js/iniziovideo.js', import.meta.url), 'utf8'))[1];      // i secondi della firma, in fondo ai video
let male = 0; const ok = (c, m, nota) => { if (!c) male++; console.log(`${c ? '  ok  ' : '  NO  '}${m}${c || nota === undefined ? '' : '  → ' + JSON.stringify(nota).slice(0, 600)}`); };
const { storia, ANNO, montaggio, TEORIE, GRUPPI, STATI, METODO, teoria } = D, G = 1e9 * ANNO, vicino = (x, a, t) => Math.abs(x / a - 1) <= t;
const quando = (z) => { let a = 1e-40 * G, b = 14 * G; for (let i = 0; i < 200; i++) { const m = Math.sqrt(a * b); if (storia(m).a < 1 / (1 + z)) a = m; else b = m; } return a; };       // a che età si era a quel redshift

console.log('La storia vera');
{
  const eta = D.ETA / G, ric = quando(1089.9) / ANNO, z1 = quando(1) / G, z14 = quando(14.44) / G * 1000;
  ok(vicino(eta, 13.787, 0.003), `l’età di oggi è quella di Planck 2018: ${eta.toFixed(3)} miliardi di anni invece di 13,787`, eta);
  ok(vicino(ric, 372900, 0.02), `la prima luce parte a ${Math.round(ric)} anni (Planck: 372.900)`, ric); ok(vicino(storia(ric * ANNO).T, 2973, 0.01), `ed era a ${Math.round(storia(ric * ANNO).T)} gradi`, storia(ric * ANNO));
  ok(vicino(z1, 5.86, 0.02) && vicino(z14, 281, 0.03), `metà della grandezza di oggi a ${z1.toFixed(2)} miliardi di anni; la galassia MoM-z14 a ${Math.round(z14)} milioni`, [z1, z14]);
  const uno = storia(1).T, tre = storia(180).T; ok(uno > 0.9e10 && uno < 1.1e10 && tre > 0.8e9 && tre < 1.2e9, `dieci miliardi di gradi dopo un secondo (${(uno / 1e10).toFixed(2)} × 10¹⁰), un miliardo dopo tre minuti (${(tre / 1e9).toFixed(2)} × 10⁹)`, [uno, tre]);
  let salto = 0, p = null; for (let l = -43; l < 17.6; l += 0.01) { const h = storia(10 ** l); if (p && (h.a <= p.a || h.T > p.T * 1.0001)) salto++; p = h; } ok(!salto, 'nel tempo lo spazio cresce sempre e si raffredda sempre', salto);
}

console.log('I numeri scritti nel film del Big Bang');
{
  const m = montaggio(teoria('bigbang').film), cap = (n) => m.cap.find((c) => c.c.it === n), dentro = (n, s) => { const e = cap(n).c.eta; return s >= e[0] && s <= e[1]; }, testo = (n) => cap(n).c.tit;
  for (const [n, scritto, s] of [['Protoni e neutroni', 'Venti milionesimi di secondo', 2e-5], ['I primi nuclei', 'una ventina di minuti', 1200], ['La nebbia che suona', '380.000 anni', 3.6e5 * ANNO], ['Le prime stelle', 'cento o duecento milioni', 1.5e8 * ANNO], ['Il Sole', 'Nove miliardi e duecento milioni', 9.2 * G]])
    ok(testo(n).includes(scritto) && dentro(n, s), `«${n}»: ${scritto} cade dentro il capitolo`, [testo(n), cap(n).c.eta.map((e) => D.scriviEta(e))]);
  const q = (n) => cap(n).c.eta.map((e) => storia(e).T); ok(testo('La prima luce').startsWith('A tremila gradi') && q('La prima luce')[0] > 2950 && q('La prima luce')[1] < 3050, '«La prima luce»: tremila gradi, dall’inizio alla fine', q('La prima luce'));
  ok(q('I primi nuclei')[1] > 1.5e7, '«I primi nuclei»: per tutto il capitolo è più caldo del cuore del Sole', q('I primi nuclei')); ok(testo('Oggi').startsWith('Tredici miliardi e ottocento milioni') && Math.abs(cap('Oggi').c.eta[1] / G - 13.8) < 0.05, '«Oggi»: 13,8 miliardi di anni', cap('Oggi').c.eta);
  // come si leggono: mai «0,98 miliardi di gradi» o «1.000 milioni di km», che sono 980 milioni e un miliardo
  const brutti = new Set(); for (let l = -32; l < 17.638; l += 0.004) for (const L of ['it', 'en']) { const h = storia(10 ** l); for (const n of [D.scriviEta(10 ** l, L), D.scriviT(h.T, L), D.scriviL(h.a * D.VISIBILE, L)]) if ((/^0[.,]/.test(n) && !/anni luce|light-years/.test(n)) || /^1[.,]000 (mil|bil|tril)/.test(n)) brutti.add(n); } ok(!brutti.size, 'i numeri si leggono bene, con l’unità giusta', [...brutti].slice(0, 9));
  let p = -1, giu = 0, buchi = 0; m.cap.forEach((c, i) => { if (i && c.c.eta[0] !== m.cap[i - 1].c.eta[1]) buchi++; }); for (let x = 0; x < m.durata; x += 0.1) { const e = m.stato(x).eta; if (e < p) giu++; p = e; } ok(!giu && !buchi, 'l’orologio va sempre avanti, senza buchi fra un capitolo e l’altro', [giu, buchi]);
}

console.log('I film');
{
  // il colore della nebbia oltre i 40.000 gradi non cambia più; lo prende dalla temperatura anche la mappa della prima luce, finché non ha i colori forzati. Un lampo può accendersi di colpo, non spegnersi.
  // Della nebbia si guardano i rapporti: è fitta, e da 1 a 0,9 non cambia niente, da 0,1 a 0 tutto. Quanto sono legati quark e nuclei conta per quanto si vedono le particelle: quando sono spente non c'è niente che possa saltare
  // quanto può cambiare, in un fotogramma (1/30 di secondo), ciò che si vede: le luci in mezzo secondo circa, le grandezze che corrono di più secondo la loro scala
  const SCALA = { neb: 0.16, zoom: 0.6, muro: 0.2, vuor: 0.2, S: 0.12, oggd: 0.12, cadw: 0.12, cadl: 0.45, cadz: 0.25, cadg: 0.09, cadd: 0.12, cled: 0.12, clef: 0.12, cler: 0.12 }, oro = (w) => Math.sign(w) * Math.log(1 + Math.abs(w) / 0.01), salti = [], strani = [], svelti = [];       // l'orologio della caduta corre in proporzione a quanto manca
   let fot = 0, tot = 0, capitoli = 0;
  for (const t of TEORIE) {
    const m = montaggio(t.film); let p = null, sc = 0; tot += m.durata; capitoli += m.cap.length;
    for (let x = 0; x < m.durata; x += 1 / 30) {
      const q = m.stato(x); fot++; for (const k in q.s) if (!Number.isFinite(q.s[k]) || !(k in VUOTO)) strani.push([t.id, x.toFixed(1), k]);
      if (p) { const quanto = (k) => k === 'cadw' ? Math.abs(oro(q.s.cadw) - oro(p.s.cadw)) * Math.min(q.s.cad, p.s.cad) : k === 'neb' ? Math.abs(Math.log((q.s.neb + 0.02) / (p.s.neb + 0.02))) : Math.abs(q.s[k] - p.s[k]) * (k === 'legq' || k === 'legn' ? Math.min(q.s.part, p.s.part) : /^cad./.test(k) ? Math.min(q.s.cad, p.s.cad) : /^cle./.test(k) ? Math.min(q.s.cle, p.s.cle) : 1); for (const k in q.s) if (k !== 'lampo' && k !== 'T' && quanto(k) > (SCALA[k] || 0.055)) salti.push([t.id, x.toFixed(2), k, p.s[k], q.s[k]]); const col = (s) => Math.log(Math.min(s.T, 4e4)); if ((q.s.neb > 0.02 || q.s.cmb * q.s.cmbr > 0.02) && Math.abs(col(q.s) - col(p.s)) > 0.25) salti.push([t.id, x.toFixed(2), 'T', p.s.T, q.s.T]); if (p.s.lampo - q.s.lampo > 0.15) salti.push([t.id, x.toFixed(2), 'lampo che si spegne di colpo', p.s.lampo, q.s.lampo]); if (q.i < p.i || q.i > p.i + 1) salti.push([t.id, x, 'capitolo']); }
      p = q; sc = Math.max(sc, q.i);
    }
    for (const c of m.cap) for (const L of ['tit', 'ten']) { const v = c.c[L].split(/\s+/).length / (c.d - 0.6); if (v > 3.2) svelti.push([t.id, c.c.it, L, v.toFixed(2)]); }
    if (sc !== m.cap.length - 1) strani.push([t.id, 'non arriva in fondo']);
  }
  ok(!strani.length, `${fot} fotogrammi, tutti con numeri buoni`, strani.slice(0, 5)); ok(!salti.length, 'fra un fotogramma e il seguente niente salta', salti.slice(0, 5));
  ok(!svelti.length, `${capitoli} capitoli in ${Math.round(tot / 60)} minuti, tutti con il tempo di leggere`, svelti); ok(TEORIE.every((t) => { const d = montaggio(t.film).durata; return ['bigbang', 'bianco'].includes(t.id) ? d + CODA <= 180 : d >= 35 && d <= 60; }), 'il Big Bang e i buchi bianchi, con la firma, stanno in tre minuti (quanto dura al massimo un Reel), gli altri in uno');
  // la voce: le durate scritte accanto ai film sono quelle delle registrazioni, e in ogni capitolo c'è il tempo di dire la frase intera
  const clip = JSON.parse(fs.readFileSync(new URL('../../kosmico/voce/indice.json', import.meta.url))).clip.it, lunga = (c) => blocchi(c.tit).reduce((a, x) => a + (clip[chiave(speakable(x, 'it'))] || NaN), 0) / 1000, stonati = [], stretti = [];
  for (const t of TEORIE) montaggio(t.film).cap.forEach((k) => { if (!(Math.abs(k.c.voce - lunga(k.c)) < 0.02)) stonati.push([t.id, k.c.it, k.c.voce, lunga(k.c)]); if (k.d < k.aria + k.c.voce + D.RESPIRO - 1e-6) stretti.push([t.id, k.c.it, k.d, k.c.voce]); });
  ok(!stonati.length, 'ogni capitolo sa quanto dura la sua frase, misurata sulla registrazione', stonati.slice(0, 5)); ok(!stretti.length, 'e dura abbastanza per dirla tutta, con un respiro prima e uno dopo', stretti.slice(0, 5));
}

console.log('Le particelle');
{
  // Dalla 28 alla 41 quark, protoni e nuclei sono rimasti fermi: le due istruzioni che li muovono erano finite, sulla stessa riga, dietro un commento. Qui si legge il sorgente senza i commenti.
  const src = fs.readFileSync(new URL('../../kosmico/js/inizioscena.js', import.meta.url), 'utf8').split('\n').map((r) => r.replace(/\/\/.*$/, '')).join('\n');
  ok(/this\.up\.uF\.value\.set\(this\.fase/.test(src) && /this\.up\.uC\.value\.set\(\.\.\.this\.cam\)/.test(src), 'volano, girano e seguono la camera: a ogni passo la scena aggiorna il loro tempo e il punto di vista');
}

console.log('Le sedici teorie');
{
  const vuoti = [], dritti = [], due = (x, dove) => { for (const L of ['it', 'en']) if (!x || !x[L] || !String(x[L]).trim()) vuoti.push(`${dove}.${L}`); else if (/['"]|  | [,.;:]|\.\.\.|\u00a0\u00a0/.test(x[L])) dritti.push([dove, L, x[L].slice(0, 80)]); };
  for (const t of TEORIE) {
    if (!t.chi.it || (!t.chi.en && / e /.test(t.chi.it))) vuoti.push(`${t.id}.chi`); for (const k of ['nome', 'in', 'stato', 'eco']) due(t[k], `${t.id}.${k}`); for (const k of ['dice', 'pro', 'contro']) { if (!t[k].length) vuoti.push(`${t.id}.${k}`); t[k].forEach((x, i) => due(x, `${t.id}.${k}[${i}]`)); } due(t.parola[1], `${t.id}.parola`);
    t.film.forEach((c, i) => { due({ it: c.it, en: c.en }, `${t.id}.film[${i}].titolo`); due({ it: c.tit, en: c.ten }, `${t.id}.film[${i}].testo`); });
    if (!GRUPPI.some((g) => g.id === t.g) || !STATI[t.st] || !FORME[t.id] || !t.corto || t.fonti.length < 1 || !t.fonti.every((f) => /^https:\/\//.test(f.u) && f.t)) vuoti.push(`${t.id}: gruppo, stato, scultura o fonti`);
  }
  for (const k in METODO) due(METODO[k], `metodo.${k}`); for (const g of GRUPPI) due(g, `gruppo ${g.id}`); for (const k in STATI) due(STATI[k], `stato ${k}`);
  ok(TEORIE.length === 16 && new Set(TEORIE.map((t) => t.id)).size === 16, 'sono sedici, tutte diverse'); ok(!vuoti.length, 'in italiano e in inglese c’è tutto: idea, prove, dubbi, parola, fonti, film', vuoti.slice(0, 8)); ok(!dritti.length, 'apostrofi, virgolette e spazi scritti bene', dritti.slice(0, 5));
  const di = (s) => TEORIE.filter((t) => t.st === s).map((t) => t.id).join(); ok(di('rif') === 'bigbang,gelo' && di('sme') === 'stazionario,statico', 'di riferimento il Big Bang e la fine che ne segue; smentite le due che gli si opponevano', TEORIE.map((t) => [t.id, t.st]));
}

console.log('Le sculture del tempo');
{
  const male1 = [], N = 6000; for (const t of TEORIE) {
    const s = scolpisci(t.id, N); let R = 0, luce = 0, nan = 0, t0 = 9, t1 = -9; for (let i = 0; i < N; i++) { const [x, y, z, w] = s.p.subarray(4 * i, 4 * i + 4); if (![x, y, z, w].every(Number.isFinite)) nan++; R = Math.max(R, Math.hypot(x, z)); t0 = Math.min(t0, w); t1 = Math.max(t1, w); luce += s.c[4 * i + 3]; if (Math.abs(y) > 1.35) nan++; }
    if (nan || R > 2 || !(luce > N * 10) || t0 < -0.01 || t1 > 1.6 || !(s.raggio > 0.2) || s.segni.length < 2 || !s.segni.every((q) => q.it && q.en && q.p.every(Number.isFinite))) male1.push([t.id, nan, R, luce / N, t0, t1, s.raggio, s.segni.length]);
  }
  ok(!male1.length, 'tutte intere, dentro il loro spazio, con le scritte', male1);
}
console.log(male ? `\n${male} cose non tornano` : '\nTutto a posto'); process.exit(male ? 1 : 0);
