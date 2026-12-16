// Prova del telo di gravità (kosmico/js/gravity.js): pozzi, profondità, spostamento lungo la normale, spegnimento.
import { Gravity } from '../../kosmico/js/gravity.js';

let fail = 0;
const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fail++; };
const AU = 1.496e8;

const sun = { id: 'sun', kind: 'star', R: 695700, drad: 2087100, gm: 1.327e11, dposFlat: [0, 0, 0], dpos: [0, 0, 0] };
const mk = (id, kind, parent, gm, R, x, y, z) => ({ id, kind, parent, gm, R, drad: R * 20, dposFlat: [x, y, z], dpos: [x, y, z], visible: true, active: true, root: sun });
const earth = mk('earth', 'planet', sun, 3.986e5, 6371, AU, 0, 0);
const jup = mk('jupiter', 'planet', sun, 1.267e8, 69911, 5.2 * AU, 0, 0);
const moon = mk('moon', 'moon', earth, 4903, 1737, AU + 4e6, 0, 0);
const world = { sun, bodies: [sun, earth, jup, moon] };

const G = new Gravity();
G.build(world);
const s = G.sys.get(sun);
ok(!!s, 'il Sole ha un sistema');
ok(s.wells.length === 4 && s.wells[0].star, 'un pozzo per la stella, uno per ogni pianeta e luna', s && s.wells.length);

// la normale è il polo dell'eclittica (per il Sole)
ok(Math.abs(Math.hypot(...s.n) - 1) < 1e-9, 'normale unitaria');

const hSun = G.depth(s, [0, 0, 0]), h1 = G.depth(s, [AU, 0, 0]), h5 = G.depth(s, [5 * AU, 0, 0]), h30 = G.depth(s, [30 * AU, 0, 0]);
ok(hSun > h1 && h1 > h5 && h5 > h30 && h30 > 0, 'la profondità cala con la distanza dalla stella', [hSun, h1, h5, h30].map((x) => +(x / AU).toFixed(3)));
ok(Math.abs(hSun - s.depthMax) < s.depthMax * 0.12, 'il fondo del pozzo della stella è la profondità massima (più i pianeti)', [hSun / s.depthMax]);

// un pianeta scava un suo pozzo: sul pianeta è più profondo che a distanza di qualche raggio di Hill
const wj = s.wells.find((q) => q.c === jup.dposFlat);
const on = G.depth(s, jup.dposFlat), off = G.depth(s, [5.2 * AU + 20 * wj.w, 0, 0]);
ok(on - off > 0.5 * wj.d, 'Giove scava un pozzo proprio (più profondo che a 20 larghezze)', [+(on / AU).toFixed(3), +(off / AU).toFixed(3), +(wj.d / AU).toFixed(3)]);

// spostamento: lungo −n, proporzionale a g
G.g = 1;
const p = [3 * AU, 0, 0], q = G.point(s, p), h = G.depth(s, p);
const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
const along = -(d[0] * s.n[0] + d[1] * s.n[1] + d[2] * s.n[2]);
ok(Math.abs(along - h) < 1e-3 * h && Math.abs(Math.hypot(...d) - h) < 1e-3 * h, 'il punto scende lungo −n di esattamente la profondità', [along / AU, h / AU]);
G.g = 0.5;
const q2 = G.point(s, p);
ok(Math.abs(Math.hypot(q2[0] - p[0], q2[1] - p[1], q2[2] - p[2]) - 0.5 * h) < 1e-3 * h, 'a metà accensione scende la metà');

// apply: i corpi scendono, dposFlat resta, e spento torna uguale
G.g = 1; G.apply(world);
ok(earth.dpos[2] < earth.dposFlat[2] || earth.dpos[1] !== earth.dposFlat[1], 'la Terra scende nel pozzo');
ok(earth.dposFlat[0] === AU && earth.dposFlat[1] === 0 && earth.dposFlat[2] === 0, 'dposFlat non cambia');
ok(sun.dpos[1] !== 0 || sun.dpos[2] !== 0, 'anche il Sole scende');
const hE = Math.hypot(...earth.dpos.map((v, i) => v - earth.dposFlat[i])), hS = Math.hypot(...sun.dpos);
ok(hS > hE, 'il Sole scende più della Terra', [hS / AU, hE / AU]);

// accensione e spegnimento graduali
const G2 = new Gravity(); G2.set(true);
let t = 0; while (G2.g < 0.99 && t < 20) { G2.step(1 / 30); t += 1 / 30; }
ok(G2.g > 0.99 && t > 0.5 && t < 6, 'si accende in pochi secondi', [+t.toFixed(2)]);
G2.set(false); t = 0; while (G2.on && t < 20) { G2.step(1 / 30); t += 1 / 30; }
ok(!G2.on && G2.g === 0, 'si spegne del tutto', [+t.toFixed(2)]);

console.log(fail ? `\n${fail} PROVE FALLITE` : '\nTUTTE LE PROVE SUPERATE');
process.exit(fail ? 1 : 0);
