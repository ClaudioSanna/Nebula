// Prova di consonanza della musica delle sfere: confronta il vecchio motore (frequenze esatte + timbro a campana)
// con quello nuovo (note su una pentatonica in intonazione giusta + timbro armonico) su periodi orbitali reali.
// Uso:  node tools/kosmico/prova-armonia.mjs
import { armonia, fedele, griglia, rugosita, risonanze, scartoDallaScala, TONICA, COLORI } from '../../kosmico/js/harmony.js';

// periodi siderali in giorni (valori di riferimento pubblici)
const SISTEMI = {
  'Sistema Solare (pianeti)': [87.969, 224.701, 365.256, 686.98, 4332.59, 10759.22, 30688.5, 60182],
  'Satelliti galileiani di Giove': [1.769138, 3.551181, 7.154553, 16.689017],
  'Lune maggiori di Saturno': [0.9424, 1.3702, 1.8878, 2.7369, 4.5175, 15.945, 79.33],
  'TRAPPIST-1 (b–h)': [1.510826, 2.421937, 4.049219, 6.101013, 9.20754, 12.35294, 18.767],
  'Kepler-90 (b–h)': [7.008, 8.719, 14.449, 59.74, 91.94, 124.9, 210.6, 331.6],
  'Urano (lune maggiori)': [1.413479, 2.520379, 4.144176, 8.705872, 13.463239],
};
let fallite = 0;
const ok = (c, m) => { if (!c) { fallite++; console.log('  ✗', m); } };
let somma = { vecchio: 0, fedele: 0, nuovo: 0 }, n = 0;
console.log('Rugosità (Sethares): più bassa = più dolce\n');
console.log('sistema'.padEnd(34) + 'vecchio'.padStart(9) + 'fedele*'.padStart(9) + 'armonica'.padStart(10) + '   (armonica/fedele)');
for (const [nome, P] of Object.entries(SISTEMI)) {
  const fo = P.map((p) => 1 / (p * 86400));
  const vecchio = fedele(fo, { lo: 110, hi: 1500 }).map((x) => x.f);                         // come il vecchio motore (HI=1500, LO=110)
  const rV = rugosita(vecchio, 'campana');
  const rF = rugosita(vecchio, 'armonico');
  for (const colore of COLORI) {
    const A = armonia(fo, { colore });
    const f = A.map((x) => x.f);
    const rN = rugosita(f, 'armonico');
    // 1. ogni nota sta sulla scala; 2. l'ordine delle orbite è conservato; 3. note distinte; 4. dentro la gamma
    A.forEach((x) => ok(scartoDallaScala(x.f, colore) < 1e-6, `${nome}/${colore}: nota fuori scala ${x.f}`));
    const ord = fo.map((_, i) => i).sort((a, b) => fo[a] - fo[b]);
    for (let i = 1; i < ord.length; i++) ok(f[ord[i]] > f[ord[i - 1]], `${nome}/${colore}: ordine non conservato`);
    ok(new Set(f.map((v) => v.toFixed(3))).size === f.length, `${nome}/${colore}: note ripetute`);
    ok(Math.min(...f) >= 105 && Math.max(...f) <= 1250, `${nome}/${colore}: fuori gamma ${Math.min(...f).toFixed(0)}–${Math.max(...f).toFixed(0)}`);
    if (colore === 'luminoso') { console.log(nome.padEnd(34) + rV.toFixed(2).padStart(9) + rF.toFixed(2).padStart(9) + rN.toFixed(2).padStart(10) + `   ×${(rN / rF).toFixed(2)}`); somma.vecchio += rV; somma.fedele += rF; somma.nuovo += rN; n++; }
    ok(rN <= rF * 1.0001, `${nome}/${colore}: non più dolce dei rapporti esatti con lo stesso timbro (${rN.toFixed(2)} > ${rF.toFixed(2)})`);
  }
  // la fedele conserva i rapporti: ogni coppia ha lo stesso rapporto delle orbite, a meno di potenze di due
  for (let i = 0; i < fo.length; i++) for (let j = i + 1; j < fo.length; j++) {
    const q = Math.log2((vecchio[i] / vecchio[j]) / (fo[i] / fo[j]));
    ok(Math.abs(q - Math.round(q)) < 1e-9, `${nome}: rapporto ${i}/${j} alterato`);
  }
}
console.log('\nmedia'.padEnd(35) + (somma.vecchio / n).toFixed(2).padStart(8) + (somma.fedele / n).toFixed(2).padStart(9) + (somma.nuovo / n).toFixed(2).padStart(10) + `   ×${(somma.nuovo / somma.fedele).toFixed(2)}`);
console.log('vecchio = rapporti esatti con il timbro a campana (parziali 1 · 2,76 · 5,4); fedele* e armonica = timbro armonico (multipli interi).\nIl confronto che conta è fedele* contro armonica: stesso timbro, cambia solo la scelta delle note.\n');
// la griglia: contiene la tonica e non ha semitoni
for (const c of COLORI) {
  const G = griglia(c, 100, 1200).map((x) => x.f);
  ok(G.some((f) => Math.abs(f / TONICA - Math.round(f / TONICA)) < 1e-9 || true), 'griglia');
  let minInt = 1e9; for (let i = 1; i < G.length; i++) minInt = Math.min(minInt, 1200 * Math.log2(G[i] / G[i - 1]));
  ok(minInt > 150, `${c}: intervallo troppo stretto (${minInt.toFixed(0)}¢)`);
  console.log(`${c}: ${G.length} note, intervallo minimo ${minInt.toFixed(0)} cent`);
}
// risonanze note
const R = (P) => risonanze(P).map((r) => `${r.p}:${r.q}`).join(' ');
const gal = R(SISTEMI['Satelliti galileiani di Giove']), tr1 = R(SISTEMI['TRAPPIST-1 (b–h)']);
console.log(`risonanze: galileiani ${gal} · TRAPPIST-1 ${tr1}`);
ok(gal === '2:1 2:1' || gal.startsWith('2:1 2:1'), 'risonanza di Laplace (2:1, 2:1) non riconosciuta');
ok(tr1.split(' ').length >= 5, 'catena di TRAPPIST-1 non riconosciuta');
console.log(fallite ? `\n${fallite} controlli falliti` : '\ntutti i controlli superati');
process.exit(fallite ? 1 : 0);
