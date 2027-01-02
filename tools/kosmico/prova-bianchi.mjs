#!/usr/bin/env node
/* «Buchi bianchi», senza browser: la caduta in un buco nero e l'uscita dall'altra parte, contro conti rifatti da capo per un'altra strada.
 * La luce: gli angoli usati dal disegno (integrali chiusi, cadutadati.js) contro l'equazione del raggio seguita passo per passo. I secondi, quanto cielo è nero, quanto ci si stira: contro le formule scritte qui.
 * Il film: dall'orizzonte al centro un secondo dura un secondo; il conto non salta; i numeri detti da Rigel sono quelli che si vedono; le note della caduta tornano al contrario.
 * Uso: node tools/kosmico/prova-bianchi.mjs
 */
import * as C from '../../kosmico/js/cadutadati.js'; import * as D from '../../kosmico/js/iniziodati.js'; import fs from 'node:fs';
let male = 0; const ok = (c, m, nota) => { if (!c) male++; console.log(`${c ? '  ok  ' : '  NO  '}${m}${c || nota === undefined ? '' : '  → ' + JSON.stringify(nota).slice(0, 600)}`); };
const vicino = (x, a, t) => Math.abs(x - a) <= t, G = 6.6743e-11, c = 299792458, SOLE = 1.98847e30, gradi = (x) => x * 180 / Math.PI;

console.log('Il buco nero');
{
  const rs = 2 * G * 4.3e6 * SOLE / c ** 2; ok(Math.abs(rs / 1000 / C.SGRA.rs - 1) < 0.002, `Sagittarius A*, 4,3 milioni di Soli: orizzonte a ${(rs / 1e9).toFixed(2)} milioni di km`, rs);
  ok(Math.abs(rs / c / C.SGRA.unita - 1) < 0.002, `la luce lo percorre in ${(rs / c).toFixed(2)} secondi`); const T = 2 / 3 * rs / c; ok(vicino(C.OROLOGIO(1) * C.SGRA.unita, T, 0.05) && vicino(T, 28.24, 0.03), `dall’orizzonte al centro ${T.toFixed(2)} secondi, sull’orologio di chi cade`, T);
  // chi cade, seguito passo per passo: dr/dτ = -√(1/r), partendo dall'orizzonte
  let r = 1, t = 0; const h = 1e-6; while (r > 1e-3) { const k1 = -Math.sqrt(1 / r), k2 = -Math.sqrt(1 / (r + k1 * h / 2)); r += k2 * h; t += h; } ok(vicino(t, 2 / 3 - C.OROLOGIO(r), 2e-4), 'lo stesso tempo seguendo la caduta passo per passo', [t, r]);
  let giu = 0; for (let w = -90; w < 90; w += 0.01) if (Math.abs(C.OROLOGIO(C.RAGGIO(w)) - Math.abs(w)) > 1e-9 * (1 + Math.abs(w))) giu++; ok(!giu, 'orologio e distanza vanno d’accordo, prima e dopo il centro', giu);
}

console.log('Che cosa si vede');
{
  // un raggio che arriva all'occhio dalla direzione a, seguito all'indietro: u = 1/r, u'' = -u + 3/2 u². Quanto gira prima di venire da lontanissimo; infinito se viene dal buco
  const segui = (r, a) => {
    const be = Math.sqrt(1 / r), b = r * Math.sin(a) / (1 - be * Math.cos(a)), u0 = 1 / r; let u = u0, v = Math.sqrt(Math.max(0, 1 / (b * b) - u0 * u0 + u0 ** 3)) * (Math.cos(a) > be ? 1 : -1), f = 0; const A = (x) => -x + 1.5 * x * x;
    if (1 - be * Math.cos(a) <= 0) return Infinity;                                                                       // dentro l'orizzonte: da lì la luce del nostro cielo non può venire (energia negativa)
    for (let i = 0; i < 4e6; i++) { const h = Math.min(2e-3, 2e-3 / Math.max(1, u)), k1 = v, l1 = A(u), k2 = v + h / 2 * l1, l2 = A(u + h / 2 * k1), k3 = v + h / 2 * l2, l3 = A(u + h / 2 * k2), k4 = v + h * l3, l4 = A(u + h * k3), nu = u + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); if (nu <= 0) return f + h * u / (u - nu); if (nu > 1e4 || f > 60) return Infinity; v += h / 6 * (l1 + 2 * l2 + 2 * l3 + l4); u = nu; f += h; } return NaN;
  };
  const scarti = [], n = []; for (const r of [20, 6, 3, 1.6, 1.4, 1, 0.6, 0.3, 0.1]) { const [q] = C.regioni(r, false), da = q.c; for (const k of [0.02, 0.1, 0.3, 0.6, 0.9, 0.99]) { const a = da + (Math.PI - da) * k, x = segui(r, a), y = C.giro(r, a, false, 1); n.push(1); if (!(Math.abs(x - y) < 4e-3 * (1 + x))) scarti.push([r, k, x, y]); } if (Number.isFinite(segui(r, da * 0.97))) scarti.push([r, 'il nero non è nero']); }
  ok(!scarti.length, `${n.length} raggi di luce, da venti raggi di distanza fino quasi al centro: girano quanto dicono i conti, e dove è nero la luce non arriva`, scarti.slice(0, 5));
  const ang = (T) => { const r = C.RAGGIO(T / C.SGRA.unita), [a, b] = C.bordi(r); return gradi(r > 1.5 ? a : b); }; ok(vicino(ang(28.24), 42.1, 0.1) && vicino(ang(10), 53.25, 0.1) && vicino(ang(1), 71.6, 0.1) && vicino(gradi(C.bordi(1e-7)[1]), 90, 0.2), `il nero si apre: ${ang(28.24).toFixed(1)}° all’orizzonte, ${ang(10).toFixed(1)}° a dieci secondi, ${ang(1).toFixed(1)}° a uno, metà del cielo al centro`, [ang(28.24), ang(10), ang(1)]);
  // quanta parte del cielo è nera, contata tirando raggi in tutte le direzioni
  const conta = (r, dopo) => { let k = 0; const N = 20000, R = C.regioni(r, dopo); for (let i = 0; i < N; i++) { const a = Math.acos(1 - 2 * (i + 0.5) / N); if (!R.some((q) => q.f > q.c ? a > q.c : a < q.c)) k++; } return k / N; }, S = []; for (const r of [8, 2, 1.45, 1.1, 1, 0.5, 0.1]) for (const dopo of [false, true]) if (!vicino(conta(r, dopo), C.nero(r, dopo), 2e-4)) S.push([r, dopo, conta(r, dopo), C.nero(r, dopo)]); ok(!S.length, 'quanto cielo è nero: il numero sotto la didascalia è quello del disegno', S);
  // al centro si passa senza strappi: il cielo vecchio un attimo prima e un attimo dopo è lo stesso
  let salto = 0; for (const a of [1.7, 2, 2.5, 3]) salto = Math.max(salto, Math.abs(C.giro(1e-5, a, false, 1) - C.giro(1e-5, a, true, 1))); ok(salto < 0.03, `passando per il centro il cielo di partenza non salta (${salto.toExponential(1)})`, salto);
  // il buco bianco è largo quanto l'ombra del buco nero: stesso raggio critico, 3√3/2
  const largo = (r) => gradi(C.regioni(r, true).find((q) => q.cielo === 1).c), ombra = (r) => gradi(Math.asin(1.5 * Math.sqrt(3) / r * Math.sqrt(1 - 1 / r))); ok(vicino(C.BC, 1.5 * Math.sqrt(3), 1e-12) && vicino(ombra(12), 11.96, 0.02), `da dodici raggi, per chi sta fermo, è largo ${ombra(12).toFixed(2)}° come l’ombra del buco nero`, [ombra(12), largo(12)]);
}

console.log('Quanto ci si stira');
{
  // una sbarra di 1,80 e 70 chili, in caduta: la tensione a metà è la somma di ciò che tira ogni fetta, dal centro ai piedi. La marea è 4/9 / T² per ogni metro
  const conto = (T) => { let s = 0; const N = 2000, L = 1.8, m = 70; for (let i = 0; i < N; i++) { const x = (i + 0.5) / N * L / 2; s += 4 / 9 / (T * T) * x * m / L * (L / 2 / N); } return s / 9.81; }; ok([28.24, 10, 1, 0.1].every((T) => Math.abs(conto(T) / D.appeso(T) - 1) < 1e-6), `come avere appesi ai piedi ${(conto(28.24) * 1000).toFixed(1)} grammi all’orizzonte, ${(conto(1) * 1000).toFixed(0)} a un secondo, ${conto(0.1).toFixed(0)} chili a un decimo, ${(conto(0.01) / 1000).toFixed(0)} tonnellate a un centesimo`, conto(1));
  // la marea non dipende dal buco nero, se si contano i secondi: 2GM/r³ quando mancano T secondi
  const marea = (M, T) => { const r = Math.cbrt(4.5 * G * M) * T ** (2 / 3); return 2 * G * M / r ** 3; }; ok(Math.abs(marea(4.3e6 * SOLE, 1) / marea(10 * SOLE, 1) - 1) < 1e-9 && vicino(marea(10 * SOLE, 1), 4 / 9, 1e-9), 'ed è lo stesso per tutti i buchi neri, contando i secondi che mancano');
}

console.log('Il film');
{
  const t = D.teoria('bianco'), m = D.montaggio(t.film), U = C.SGRA.unita, s = (x) => m.stato(x), cad = m.cap.filter((k) => s(k.t0 + k.d / 2).s.cad > 0.9), zero = m.cap[4].t0 + m.cap[4].d;
  let storto = 0, giu = 0, p = null; for (let x = zero - 28.24; x < zero - 0.03; x += 1 / 30) { const T = -s(x).s.cadw * U; storto = Math.max(storto, Math.abs(T - (zero - x))); if (p !== null && T >= p) giu++; p = T; } ok(storto < 0.05 && !giu, `dall’orizzonte al centro un secondo del film è un secondo vero (scarto massimo ${storto.toFixed(3)} s)`, [storto, giu]);
  const i = s(zero - 28.24).i; ok(m.cap[i].c.it === 'L’orizzonte' && /ventotto secondi/.test(m.cap[i].c.tit), 'si passa l’orizzonte nel capitolo in cui Rigel dice «ventotto secondi»', m.cap[i].c.it);
  let w0 = null, back = 0; for (const k of cad) for (let x = k.t0 + 1.8; x < k.t0 + k.d; x += 1 / 30) { const w = s(x).s.cadw; if (w0 !== null && w < w0 - 1e-3) back++; w0 = w; } ok(!back, 'il tempo va sempre avanti, dalla caduta all’uscita', back);
  const lente = []; for (let r = 30; r > 0.01; r *= 0.99) { const q = Math.tan(C.bordi(r)[r > 1.5 ? 0 : 1] / 2) / (0.158 * C.LENTE(-C.OROLOGIO(r))); lente.push([r, q]); } const L = lente.map((q) => q[1]), cala = lente.filter((q, j) => j && q[0] < 1 && q[1] < lente[j - 1][1] - 1e-4); ok(!cala.length && Math.max(...L) < 1, `il cerchio nero dopo l’orizzonte cresce sempre, dal ${Math.round(100 * lente.find((q) => q[0] < 1)[1])} al ${Math.round(100 * Math.max(...L))} per cento della larghezza dello schermo, senza uscirne`, [cala.slice(0, 3), Math.max(...L)]);
  const N = C.MELODIA, penta = [1, 6 / 5, 4 / 3, 3 / 2, 9 / 5]; ok(N.every((q, j) => (!j || q[0] < N[j - 1][0]) && penta.some((x) => [1, 2, 4].some((o) => Math.abs(q[1] - x * o) < 1e-9))) && N.at(-1)[1] === 1, `${N.length} note, una per distanza, tutte nella scala dei film; l’ultima, vicino al centro, è la tonica`);
  const num = (x) => s(x).i && m.cap[s(x).i].c.num ? m.cap[s(x).i].c.num(s(x).s, 'it').map((q) => q.join(' ')).join(' · ') : ''; ok(/28 secondi/.test(num(zero - 28)) && /13 milioni di km/.test(num(zero - 28)) && /500 grammi|48\d grammi|7\d\d grammi/.test(num(zero - 1)), 'i numeri sotto la didascalia dicono le stesse cose', [num(zero - 28), num(zero - 1)]);
  const sw = fs.readFileSync(new URL('../../kosmico/sw.js', import.meta.url), 'utf8'); ok(['js/iniziocaduta.js', 'js/cadutadati.js'].every((f) => sw.includes(`'${f}'`)), 'i file nuovi si scaricano con l’app, quindi va anche senza rete');
}
console.log(male ? `\n${male} cose non tornano` : '\nTutto a posto'); process.exit(male ? 1 : 0);
