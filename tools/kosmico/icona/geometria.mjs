// Geometria 2D dell'icona di Kosmico: taglio di un poligono con un cerchio e conversione in percorso SVG.
// Coordinate: origine al centro, y verso l'alto (matematica); nel percorso SVG la y viene ribaltata.
export const RC = 134;   // raggio del cerchio che taglia le estremità, nel disegno a 512 (prima della riduzione `c`)

// Rende più fitto un poligono chiuso (un punto ogni `step`), così le trasformazioni curve restano lisce.
export const dense = (poly, step = 1.2) => { const o = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let k = 0; k < n; k++) o.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); return o; };
// Semplifica una poligonale (Douglas–Peucker) con tolleranza eps.
export const rdp = (a, eps) => { if (a.length < 3) return a; const [p, q] = [a[0], a[a.length - 1]], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1; let m = 0, im = 0;
  for (let i = 1; i < a.length - 1; i++) { const d = Math.abs(dy * (a[i][0] - p[0]) - dx * (a[i][1] - p[1])) / L; if (d > m) { m = d; im = i; } }
  return m > eps ? [...rdp(a.slice(0, im + 1), eps).slice(0, -1), ...rdp(a.slice(im), eps)] : [p, q]; };
// Taglia un poligono con un semipiano (Sutherland–Hodgman): `inside` dice se un punto resta, `cut` calcola l'intersezione di un lato.
export const half = (poly, inside, cut) => { const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = inside(p), b = inside(q); if (a) out.push(p); if (a !== b) out.push(cut(p, q)); }); return out; };
export const atY = (y) => (p, q) => { const t = (y - p[1]) / (q[1] - p[1]); return [p[0] + (q[0] - p[0]) * t, y]; };
// Orienta il poligono in senso antiorario (serve a clipToDisc).
export const ccw = (poly) => { let a = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a >= 0 ? poly : [...poly].reverse(); };
export const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

// Ritaglia un poligono (antiorario) con il disco di raggio R: restituisce le catene di punti che stanno dentro;
// fra la fine di una catena e l'inizio della successiva il contorno segue l'arco del cerchio (in senso antiorario).
export function clipToDisc(poly, R) {
  const chains = []; let cur = null;
  const inside = ([x, y]) => x * x + y * y <= R * R + 1e-9;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const p = poly[i], q = poly[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1];
    const A = dx * dx + dy * dy, B = 2 * (p[0] * dx + p[1] * dy), C = p[0] * p[0] + p[1] * p[1] - R * R, D = B * B - 4 * A * C;
    const ts = [0];
    if (D > 0) for (const t of [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)]) if (t > 1e-12 && t < 1 - 1e-12) ts.push(t);
    ts.push(1);
    for (let k = 0; k < ts.length - 1; k++) {
      const a0 = [p[0] + dx * ts[k], p[1] + dy * ts[k]], a1 = [p[0] + dx * ts[k + 1], p[1] + dy * ts[k + 1]];
      const mid = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2];
      if (inside(mid)) { if (!cur) { cur = [a0]; chains.push(cur); } cur.push(a1); } else cur = null;
    }
  }
  // se la prima e l'ultima catena si toccano (partenza dentro il cerchio) vanno unite
  if (chains.length > 1) { const f = chains[0], l = chains[chains.length - 1]; if (Math.hypot(f[0][0] - l[l.length - 1][0], f[0][1] - l[l.length - 1][1]) < 1e-6) { l.push(...f.slice(1)); chains.shift(); } }
  return chains;
}
// Contorno campionato di una forma ritagliata (catene + archi ogni mezzo grado), per misure e riempimenti.
export function polyOf(chains) { const pts = []; chains.forEach((c, i) => { pts.push(...c); const e = c[c.length - 1], n = chains[(i + 1) % chains.length][0]; let a0 = Math.atan2(e[1], e[0]), a1 = Math.atan2(n[1], n[0]); while (a1 < a0) a1 += 2 * Math.PI; for (let a = a0; a < a1; a += Math.PI / 360) pts.push([RC * Math.cos(a), RC * Math.sin(a)]); }); return pts; }
// Percorso SVG (M … L … A … Z) di una forma ritagliata; cx, cy = centro nel disegno, k = scala, dp = decimali.
export function pathOf(chains, { cx = 256, cy = 256, k = 1, dp = 2 } = {}) {
  const f = (v) => +v.toFixed(dp);
  const c0 = chains[0], closed = chains.length === 1 && Math.hypot(c0[0][0] - c0[c0.length - 1][0], c0[0][1] - c0[c0.length - 1][1]) < 1e-6;
  if (closed) {   // forma tutta dentro il cerchio: contorno chiuso, niente archi
    const c = c0.slice(0, -1); let im = 0, m = 0; c.forEach((p, i) => { const dd = Math.hypot(p[0] - c[0][0], p[1] - c[0][1]); if (dd > m) { m = dd; im = i; } });
    const pts = [...rdp(c.slice(0, im + 1), 0.3).slice(0, -1), ...rdp([...c.slice(im), c[0]], 0.3).slice(0, -1)];
    return 'M' + pts.map((p) => `${f(cx + p[0] * k)} ${f(cy - p[1] * k)}`).join('L') + 'Z';
  }
  const ch = chains.map((c) => rdp(c, 0.3)); let d = '';
  ch.forEach((c, i) => { d += i ? '' : `M${f(cx + c[0][0] * k)} ${f(cy - c[0][1] * k)}`; for (let j = 1; j < c.length; j++) d += `L${f(cx + c[j][0] * k)} ${f(cy - c[j][1] * k)}`;
    const e = c[c.length - 1], n = ch[(i + 1) % ch.length][0]; let sw = Math.atan2(n[1], n[0]) - Math.atan2(e[1], e[0]); while (sw < 0) sw += 2 * Math.PI;
    d += `A${f(RC * k)} ${f(RC * k)} 0 ${sw > Math.PI ? 1 : 0} 0 ${f(cx + n[0] * k)} ${f(cy - n[1] * k)}`; });
  return d + 'Z'; }
