// Prova del modello «Il Sole nel tempo» (kosmico/js/sundata.js): valori ai punti fermi, continuità fra le fasi, ordine in cui i pianeti vengono inghiottiti,
// zona abitabile, raffreddamento della nana bianca, testi in entrambe le lingue.   Uso: node tools/kosmico/prova-sole.mjs
import * as D from '../../kosmico/js/sundata.js';

let bad = 0;
const ok = (name, cond, extra = '') => { if (!cond) bad++; console.log(`${cond ? 'ok  ' : 'MALE'} ${name}${extra ? '  ' + extra : ''}`); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const f = (x, d = 3) => (Math.abs(x) >= 1000 ? x.toFixed(0) : x.toPrecision(d));

// 1. oggi
const now = D.at(D.U_NOW);
ok('oggi: t = 0', near(now.t, 0, 1e-9), `t=${now.t}`);
ok('oggi: R = 1 R☉, L = 1 L☉, M = 1', near(now.R, 1, 1e-6) && near(now.L, 1, 1e-6) && now.M === 1, `R=${now.R} L=${now.L}`);
ok('oggi: temperatura 5772 K', near(now.T, 5772, 1), `T=${f(now.T)}`);
ok('oggi: fase = sequenza principale', now.ph === 'ms');
const zams = D.at(0);
ok('accensione: L ≈ 0,70 e R ≈ 0,89', near(zams.L, 0.70, 0.01) && near(zams.R, 0.89, 0.01), `L=${zams.L} R=${zams.R}`);
ok('accensione: temperatura fra 5.400 e 5.700 K', zams.T > 5400 && zams.T < 5700, `T=${f(zams.T)}`);

// 2. punti fermi
const tams = D.at(D.PHASES[0].u1);
ok('fine dell’idrogeno: 5,4 Gyr, L ≈ 2,2', near(tams.t, 5.4, 1e-6) && near(tams.L, 2.2, 0.05), `t=${tams.t} L=${tams.L}`);
const tip = D.at(D.PHASES[2].u1 - 1e-9);
ok('punta delle giganti: R = 256, L = 2730, M = 0,668', near(tip.R, 256, 0.5) && near(tip.L, 2730, 5) && near(tip.M, 0.668, 0.001), `R=${f(tip.R)} L=${f(tip.L)} M=${tip.M.toFixed(3)}`);
ok('punta delle giganti: t = 7,59 Gyr, raggio 1,19 UA', near(tip.t, 7.59, 1e-3) && near(tip.rAU, 1.19, 0.01), `t=${tip.t.toFixed(4)} rAU=${tip.rAU.toFixed(3)}`);
const hb = D.at(0.664);
ok('ramo orizzontale: R ≈ 11–13, L ≈ 44–55', hb.R > 10.5 && hb.R < 13.5 && hb.L > 43 && hb.L < 56, `R=${f(hb.R)} L=${f(hb.L)}`);
const agb = D.at(D.PHASES[4].u1 - 1e-9);
ok('fine del ramo asintotico: R ≈ 180, L ≈ 3500', near(agb.R, 180, 2) && near(agb.L, 3500, 20), `R=${f(agb.R)} L=${f(agb.L)}`);
const pn = D.at(0.80);
ok('nebulosa: centro fra 3.300 e 110.000 K, nebulosa di meno di 3 anni luce', pn.T > 3300 && pn.T <= 110000 && pn.neb < 3 && pn.neb > 0, `T=${f(pn.T)} neb=${pn.neb.toFixed(2)} al`);
const wdE = D.at(1), wdM = D.at(0.9), wdS = D.at(0.84);
ok('nana bianca: raggio costante di 0,0125 R☉ (circa 8.700 km)', wdE.R === D.R_WD && wdM.R === D.R_WD);
ok('nana bianca: massa 0,54', wdE.M === 0.54);
ok('nana bianca a 10 miliardi di anni: temperatura fra 3.000 e 4.800 K', wdE.T > 3000 && wdE.T < 4800, `T=${f(wdE.T)}`);
const wd8 = D.at(D.PHASES[5].u1 + (1 - D.PHASES[5].u1) * (8 - 4.48) / (10 - 4.48));
ok('nana bianca a 100 milioni di anni: temperatura fra 8.000 e 14.000 K', wd8.T > 8000 && wd8.T < 14000, `T=${f(wd8.T)} y=${f(wd8.y)}`);
ok('nana bianca appena nata: oltre 80.000 K', wdS.T > 80000, `T=${f(wdS.T)}`);

// 3. continuità e monotonia
let tPrev = -Infinity, mPrev = 2, monoT = true, monoM = true, lWD = Infinity, monoL = true, maxJump = 0, jumpAt = 0;
let prev = D.at(0);
for (let k = 1; k <= 20000; k++) {
  const u = k / 20000, st = D.at(u);
  if (st.t < tPrev - 1e-12) monoT = false; tPrev = st.t;
  if (st.M > mPrev + 1e-12) monoM = false; mPrev = st.M;
  if (st.ph === 'wd') { if (st.L > lWD + 1e-12) monoL = false; lWD = st.L; }
  const j = Math.max(Math.abs(Math.log(st.R / prev.R)), Math.abs(Math.log(st.L / prev.L)));
  if (j > maxJump && !(u > 0.62 && u < 0.6275)) { maxJump = j; jumpAt = u; }       // il lampo dell'elio è un salto vero
  prev = st;
}
ok('il tempo non torna mai indietro', monoT);
ok('la massa non cresce mai', monoM);
ok('la nana bianca si raffredda sempre', monoL);
ok('nessun salto brusco di R o L fra due passi del cursore (escluso il lampo)', maxJump < 0.9, `max=${maxJump.toFixed(2)} a u=${jumpAt.toFixed(4)}`);
const bounds = D.PHASES.slice(0, -1).map((p) => [p.id, D.at(p.u1 - 1e-9), D.at(p.u1 + 1e-9)]);
for (const [id, a, b] of bounds) {
  const rr = Math.max(a.R / b.R, b.R / a.R), ll = Math.max(a.L / b.L, b.L / a.L);
  ok(`confine dopo «${id}»: R e L continui (entro un fattore 2,5)`, rr < 2.5 && ll < 2.5, `R ${f(a.R)}→${f(b.R)}  L ${f(a.L)}→${f(b.L)}`);
}

// 4. pianeti
const P = Object.fromEntries(D.PLANETS.map((p) => [p.id, p]));
const sw = Object.fromEntries(D.PLANETS.map((p) => [p.id, D.swallowU(p)]));
const R_at = (u) => D.at(u).R;
console.log('     inghiottiti a u:', Object.entries(sw).map(([k, v]) => `${k}=${isFinite(v) ? v.toFixed(4) + ' (R=' + f(R_at(v)) + ', t=' + D.at(v).t.toFixed(3) + ')' : '—'}`).join('  '));
ok('Mercurio viene inghiottito per primo, a circa 100 raggi solari', isFinite(sw.mercury) && near(R_at(sw.mercury), 100, 12), `R=${f(R_at(sw.mercury))}`);
ok('poi Venere, a circa 200–240 raggi solari', isFinite(sw.venus) && sw.venus > sw.mercury && R_at(sw.venus) > 195 && R_at(sw.venus) < 245, `R=${f(R_at(sw.venus))}`);
ok('poi la Terra, appena prima della punta', isFinite(sw.earth) && sw.earth > sw.venus && sw.earth <= D.PHASES[2].u1 && R_at(sw.earth) > 235, `R=${f(R_at(sw.earth))} t=${D.at(sw.earth).t.toFixed(4)}`);
ok('Marte e Giove si salvano', !isFinite(sw.mars) && !isFinite(sw.jupiter));
ok('«vivo» prima, non più dopo', D.alive(P.mercury, 0.3) && !D.alive(P.mercury, 0.7) && D.alive(P.mars, 1));
ok('senza la marea la Terra si salverebbe (1,19 UA contro 1,50 UA)', tip.rAU < D.planetA(P.earth, tip), `a=${D.planetA(P.earth, tip).toFixed(3)} UA`);
ok('Marte a fine vita: 2,8 UA (1,524 / 0,54)', near(D.planetA(P.mars, wdE), 2.822, 0.01), `a=${D.planetA(P.mars, wdE).toFixed(3)}`);
ok('Terra alla punta: a = 1,50 UA', near(D.planetA(P.earth, tip), 1.497, 0.005));

// 5. zona abitabile
const h0 = D.hz(1);
ok('zona abitabile oggi: da 0,95 a 1,67 UA', near(h0.inner, 0.95, 0.01) && near(h0.outer, 1.676, 0.01), `${h0.inner.toFixed(3)}–${h0.outer.toFixed(3)}`);
let tHz = null; for (let k = 0; k <= 4000; k++) { const st = D.at(D.PHASES[0].u1 * k / 4000); if (D.hz(st.L).inner > 1) { tHz = st.t; break; } }
ok('la Terra esce dalla zona abitabile fra 0,9 e 1,4 miliardi di anni', tHz !== null && tHz > 0.9 && tHz < 1.4, `t=${tHz && tHz.toFixed(2)} Gyr`);
ok('alla punta la zona abitabile è oltre 49 UA (dove sta Plutone)', D.hz(tip.L).inner > 49, `${D.hz(tip.L).inner.toFixed(1)}–${D.hz(tip.L).outer.toFixed(1)} UA`);

// 6. testi
const langs = ['it', 'en'];
for (const id of Object.keys(D.INFO)) for (const k of ['name', 'short', 'blurb', 'word']) for (const l of langs) if (!D.INFO[id][k] || !D.INFO[id][k][l] || D.INFO[id][k][l].length < 3) { bad++; console.log(`MALE testo mancante ${id}.${k}.${l}`); }
ok('ogni fase ha nome, sigla, testo e nota di parola in italiano e inglese', true);
ok('tutte le fasi hanno un testo', D.PHASES.every((p) => D.INFO[p.id]));
ok('i bottoni delle fasi sono ordinati e dentro 0…1', D.JUMPS.every((j, i) => j.u >= 0 && j.u <= 1 && (i === 0 || j.u > D.JUMPS[i - 1].u)));
const lines = new Set();
for (let k = 0; k <= 400; k++) { const st = D.at(k / 400), L = D.earthLine(st); if (!L || !L.it || !L.en) { bad++; console.log('MALE riga Terra vuota a u=' + k / 400); } else lines.add(L.it); }
ok(`la riga «e sulla Terra?» cambia lungo la strada (${lines.size} righe diverse)`, lines.size >= 17);
ok('Terra a −4,3 Gyr: parla degli oceani', /oceani/.test(D.earthLine(D.at(D.uOfT(-4.3))).it));
ok('Terra a +1,3 Gyr: parla di oceani che evaporano', /evaporare/.test(D.earthLine(D.at(D.uOfT(1.3))).it));
const eE = D.earthLine(D.at(0.619)).it;
ok('alla punta la Terra viene trascinata dentro', /trascinata/.test(eE), eE.slice(0, 60));

console.log(bad ? `\n${bad} PROVE FALLITE` : '\nTUTTE LE PROVE SUPERATE');
process.exit(bad ? 1 : 0);
