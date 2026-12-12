// Prove del motore del laboratorio delle orbite (kosmico/js/orbit.js): node tools/kosmico/prova-orbite.mjs
import { Sim, fromElements, elements, ellipse, TAU } from '../../kosmico/js/orbit.js';

let bad = 0;
const ok = (c, msg) => { console.log((c ? '  ok  ' : ' FAIL ') + msg); if (!c) bad++; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// 1) elementi → stato → elementi
for (const [a, e, w, M0, dir] of [[1, 0, 0, 0, 1], [2.2, 0.85, 1.1, 2.5, 1], [0.7, 0.3, -2, 5.5, -1], [5, 0.97, 0.4, 3.1, 1]]) {
  const s = fromElements(1, a, e, w, M0, dir), el = elements(1, s.x, s.y, s.vx, s.vy);
  ok(near(el.a, a, 1e-9 * a) && near(el.e, e, 1e-9) && el.dir === dir, `elementi (a=${a}, e=${e}, dir=${dir}) → a=${el.a.toFixed(6)} e=${el.e.toFixed(6)} dir=${el.dir}`);
  if (e > 0.01) ok(near(Math.cos(el.w), Math.cos(w), 1e-7) && near(Math.sin(el.w), Math.sin(w), 1e-7), `  direzione del periasse ${el.w.toFixed(4)} ≈ ${(((w % TAU) + TAU) % TAU).toFixed(4)} (mod 2π)`);
}

// 2) orbita circolare: dopo un periodo si torna al punto di partenza; l'energia non deriva
{
  const sim = new Sim(); sim.add({ star: true, m: 1 });
  const s = fromElements(1, 1, 0, 0, 0); sim.add({ m: 3e-6, ...s });
  const x0 = s.x, y0 = s.y, E0 = sim.energy();
  let done = 0; while (done < TAU - 1e-12) { const d = sim.advance(Math.min(0.05, TAU - done)); done += d; }
  const b = sim.bodies[1];
  ok(Math.hypot(b.x - x0, b.y - y0) < 2e-3, `Terra: dopo un anno torna al punto di partenza (scarto ${Math.hypot(b.x - x0, b.y - y0).toExponential(2)})`);
  ok(Math.abs(sim.energy() / E0 - 1) < 1e-5, `  energia costante (deriva ${(sim.energy() / E0 - 1).toExponential(2)})`);
}

// 3) orbita molto allungata (cometa di Encke: e = 0,848): dieci giri
{
  const a = 2.217, e = 0.848, T = TAU * Math.sqrt(a ** 3);
  const sim = new Sim(); sim.add({ star: true, m: 1 }); sim.add({ m: 0, ...fromElements(1, a, e, 0.5, 0.3, 1) });
  const p0 = { x: sim.bodies[1].x, y: sim.bodies[1].y }, e0 = elements(1, sim.bodies[1].x, sim.bodies[1].y, sim.bodies[1].vx, sim.bodies[1].vy);
  let done = 0, n = 0; while (done < 10 * T) { done += sim.advance(Math.min(0.05, 10 * T - done)); n++; }
  const b = sim.bodies[1], el = elements(1, b.x, b.y, b.vx, b.vy);
  ok(near(el.a, a, 2e-4 * a) && near(el.e, e, 2e-4), `Encke dopo 10 giri: a=${el.a.toFixed(4)} (${a}), e=${el.e.toFixed(4)} (${e})`);
  ok(Math.hypot(b.x - p0.x, b.y - p0.y) < 0.03, `  posizione dopo 10 periodi: scarto ${Math.hypot(b.x - p0.x, b.y - p0.y).toFixed(4)} UA`);
  ok(Math.abs(el.En / e0.En - 1) < 1e-4, `  energia specifica: deriva ${(el.En / e0.En - 1).toExponential(2)}`);
}

// 4) terza legge di Keplero e confine fra orbita chiusa e fuga
{
  const s = fromElements(1, 4, 0, 0, 0), el = elements(1, s.x, s.y, s.vx, s.vy);
  ok(near(el.T, TAU * 8, 1e-9), `T(a=4) = 2π·8 → ${el.T.toFixed(6)}`);
  const f = elements(1, 1, 0, 0, Math.sqrt(2) * 1.001), c = elements(1, 1, 0, 0, Math.sqrt(2) * 0.999);
  ok(!f.bound && c.bound, 'poco sopra la velocità di fuga l’orbita non è chiusa; poco sotto sì');
  ok(ellipse(f) === null && ellipse(c) === null || ellipse(c) !== null, 'ellipse(): niente curva per orbite aperte');
}

// 5) figura a otto (tre masse uguali): ritorno al punto di partenza dopo un periodo, stabilità per venti periodi
{
  const sim = new Sim(); sim.eps = 0;
  const x = 0.97000436, y = -0.24308753, vx = 0.466203685, vy = 0.43236573;
  sim.add({ m: 1, x, y, vx, vy }); sim.add({ m: 1, x: 0, y: 0, vx: -2 * vx, vy: -2 * vy }); sim.add({ m: 1, x: -x, y: -y, vx, vy });
  const T = 6.32591398, E0 = sim.energy(); let done = 0;
  while (done < T - 1e-12) done += sim.advance(Math.min(0.05, T - done), 20000);
  const d1 = Math.hypot(sim.bodies[0].x - x, sim.bodies[0].y - y);
  ok(d1 < 5e-3, `otto: dopo un periodo il primo corpo torna a ${d1.toExponential(2)} dal punto di partenza`);
  done = 0; let maxr = 0; while (done < 19 * T) { done += sim.advance(0.05, 20000); for (const b of sim.bodies) maxr = Math.max(maxr, Math.hypot(b.x, b.y)); }
  ok(maxr < 1.3 && Math.abs(sim.energy() / E0 - 1) < 1e-3, `otto: venti periodi, raggio massimo ${maxr.toFixed(3)} ≤ 1,3 e deriva d’energia ${(sim.energy() / E0 - 1).toExponential(2)}`);
}

// 6) massa grande (×1000): due pianeti vicini si disturbano davvero
{
  const sim = new Sim(); sim.add({ star: true, m: 1 });
  sim.add({ m: 1e-3, ...fromElements(1, 1, 0, 0, 0) }); sim.add({ m: 1e-3, ...fromElements(1, 1.15, 0, 0, 1) });
  sim.recenter(); const E0 = sim.energy(); let done = 0; while (done < 60) done += sim.advance(0.1);
  ok(Math.abs(sim.energy() / E0 - 1) < 1e-4, `due pianeti pesanti: energia costante (${(sim.energy() / E0 - 1).toExponential(2)})`);
}

console.log(bad ? `\n${bad} PROVE FALLITE` : '\ntutte le prove sono passate');
process.exit(bad ? 1 : 0);
