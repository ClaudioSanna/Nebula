#!/usr/bin/env node
/* Estrae dalle coste di Natural Earth 1:10 milioni (pubblico dominio, pacchetto npm "world-atlas") i contorni del Mediterraneo
 * in più livelli di dettaglio, per la mappa dell'apertura di Kosmico (da Monte d'Accoddi verso l'alto).
 *
 * Uso:  ATLAS_DIR=/cartella/con/node_modules node make-map.mjs [--out ../../kosmico/data/map-coste.json]
 * (ATLAS_DIR deve contenere node_modules/world-atlas e node_modules/topojson-client: npm i world-atlas@2 topojson-client@3)
 *
 * Formato:  { v: 1, q: 1e4, lods: [ { bbox:[w,s,e,n], tol: gradi, rings: [ [x0, y0, dx1, dy1, …] ] } ] }
 * con coordinate in decimillesimi di grado, la prima coppia assoluta e le altre come differenze.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(here, opt('out', '../../kosmico/data/map-coste.json'));
const ATLAS = process.env.ATLAS_DIR || process.cwd();
const req = createRequire(path.join(ATLAS, 'node_modules', 'x.js'));
const topojson = req('topojson-client');
const topo = JSON.parse(fs.readFileSync(path.join(ATLAS, 'node_modules', 'world-atlas', 'land-10m.json'), 'utf8'));
const land = topojson.feature(topo, topo.objects.land);

// livelli: dal più fine al più grossolano. tol in gradi; il bbox è la zona coperta dal livello
const LODS = [
  { name: 'A', bbox: [7.6, 40.15, 9.4, 41.35], tol: 0.00025 },     // nord-ovest della Sardegna (~25 m)
  { name: 'B', bbox: [6.2, 38.6, 10.8, 42.6], tol: 0.0018 },       // Sardegna e Corsica (~200 m)
  { name: 'C', bbox: [2.0, 34.0, 17.0, 48.0], tol: 0.009 },        // Mediterraneo occidentale e centrale (~1 km)
  { name: 'D', bbox: [-32.0, 10.0, 66.0, 68.0], tol: 0.05 },       // Europa, Africa del nord, Medio Oriente (~5 km)
];

// ---------------------------------------------------------------------------------------------- geometria
// taglio di un poligono contro un rettangolo (Sutherland–Hodgman)
function clip(ring, [w, s, e, n]) {
  const edges = [
    (p) => p[0] >= w, (p) => p[0] <= e, (p) => p[1] >= s, (p) => p[1] <= n,
  ];
  const inter = [
    (a, b) => { const t = (w - a[0]) / (b[0] - a[0]); return [w, a[1] + t * (b[1] - a[1])]; },
    (a, b) => { const t = (e - a[0]) / (b[0] - a[0]); return [e, a[1] + t * (b[1] - a[1])]; },
    (a, b) => { const t = (s - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), s]; },
    (a, b) => { const t = (n - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), n]; },
  ];
  let pts = ring;
  for (let k = 0; k < 4 && pts.length; k++) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i], prev = pts[(i + pts.length - 1) % pts.length];
      const ci = edges[k](cur), pi = edges[k](prev);
      if (ci) { if (!pi) out.push(inter[k](prev, cur)); out.push(cur); } else if (pi) out.push(inter[k](prev, cur));
    }
    pts = out;
  }
  return pts;
}
// Ramer–Douglas–Peucker iterativo; la distanza è misurata con la longitudine scalata (lat. media ~41°)
const KX = Math.cos(41 * Math.PI / 180);
function simplify(pts, tol) {
  const n = pts.length;
  if (n < 4) return pts;
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  const t2 = tol * tol;
  while (stack.length) {
    const [a, b] = stack.pop();
    let dmax = 0, im = -1;
    const ax = pts[a][0] * KX, ay = pts[a][1], bx = pts[b][0] * KX, by = pts[b][1];
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const px = pts[i][0] * KX - ax, py = pts[i][1] - ay;
      let d2;
      if (L2 === 0) d2 = px * px + py * py;
      else { const t = Math.max(0, Math.min(1, (px * dx + py * dy) / L2)); const qx = px - t * dx, qy = py - t * dy; d2 = qx * qx + qy * qy; }
      if (d2 > dmax) { dmax = d2; im = i; }
    }
    if (dmax > t2) { keep[im] = 1; stack.push([a, im], [im, b]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i]);
  return out;
}
const bboxOf = (r) => { let w = 1e9, s = 1e9, e = -1e9, n = -1e9; for (const p of r) { if (p[0] < w) w = p[0]; if (p[0] > e) e = p[0]; if (p[1] < s) s = p[1]; if (p[1] > n) n = p[1]; } return [w, s, e, n]; };
const hit = (a, b) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);

// ---------------------------------------------------------------------------------------------- estrazione
const rings = [];
for (const f of land.features) {
  const g = f.geometry;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  for (const poly of polys) for (const r of poly) rings.push(r);
}
// un anello che passa il 180° meridiano (l'Eurasia, con la Čukotka) si srotola e si prova nei tre giri: se no il taglio lo chiude con un lato finto che attraversa tutta l'Europa
const srotola = (r) => { let k = 0; return r.map((p, i) => { if (i) { const d = p[0] - r[i - 1][0]; if (d > 180) k -= 360; else if (d < -180) k += 360; } return k ? [p[0] + k, p[1]] : p; }); };
for (let i = 0, n = rings.length; i < n; i++) {
  const r = srotola(rings[i]); if (r.every((p, j) => p === rings[i][j])) continue;
  rings[i] = r; for (const g of [-360, 360]) rings.push(r.map((p) => [p[0] + g, p[1]]));
}
console.log('anelli totali:', rings.length, 'punti:', rings.reduce((s, r) => s + r.length, 0));

const Q = 1e4;
const result = { v: 1, q: Q, lods: [] };
let total = 0;
for (const L of LODS) {
  const out = [];
  let pts = 0;
  for (const r of rings) {
    const bb = bboxOf(r);
    if (!hit(bb, L.bbox)) continue;
    let c = (bb[0] >= L.bbox[0] && bb[2] <= L.bbox[2] && bb[1] >= L.bbox[1] && bb[3] <= L.bbox[3]) ? r.slice() : clip(r, L.bbox);
    if (c.length < 3) continue;
    // isole più piccole di qualche tolleranza: si perdono
    const cb = bboxOf(c);
    if (Math.max(cb[2] - cb[0], cb[3] - cb[1]) < L.tol * 3) continue;
    c = simplify(c, L.tol);
    if (c.length < 3) continue;
    // quantizzazione e differenze
    const flat = [];
    let px = 0, py = 0;
    for (let i = 0; i < c.length; i++) {
      const x = Math.round(c[i][0] * Q), y = Math.round(c[i][1] * Q);
      if (i === 0) flat.push(x, y); else flat.push(x - px, y - py);
      px = x; py = y;
    }
    out.push(flat); pts += c.length;
  }
  result.lods.push({ name: L.name, bbox: L.bbox, tol: L.tol, rings: out });
  total += pts;
  console.log(`livello ${L.name}: ${out.length} anelli, ${pts} punti`);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(result));
console.log(`scritto ${OUT}  (${(fs.statSync(OUT).size / 1024).toFixed(0)} kB, ${total} punti)`);
