// Dinamica di pochi corpi in due dimensioni, per il laboratorio delle orbite. Modulo puro (nessun accesso al browser): si prova anche da Node.
// Unità: G = 1; le lunghezze sono relative a una distanza di riferimento, il tempo è tale che un'orbita circolare di raggio 1 attorno a massa 1 dura 2π.
export const TAU = Math.PI * 2;

// elementi kepleriani → posizione e velocità rispetto al corpo centrale (massa M).
// a = semiasse maggiore, e = eccentricità, w = direzione del periasse, M0 = anomalia media, dir = +1 antiorario, −1 orario
export function fromElements(M, a, e, w = 0, M0 = 0, dir = 1) {
  let E = e < 0.8 ? M0 : Math.PI;
  for (let i = 0; i < 60; i++) { const d = (E - e * Math.sin(E) - M0) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-13) break; }
  const cE = Math.cos(E), sE = Math.sin(E), b = a * Math.sqrt(1 - e * e);
  const n = Math.sqrt(M / (a * a * a)), den = 1 - e * cE;
  let x = a * (cE - e), y = b * sE, vx = -a * n * sE / den, vy = b * n * cE / den;
  if (dir < 0) { y = -y; vy = -vy; }
  const cw = Math.cos(w), sw = Math.sin(w);
  return { x: x * cw - y * sw, y: x * sw + y * cw, vx: vx * cw - vy * sw, vy: vx * sw + vy * cw };
}

// elementi osculatori di un corpo rispetto a un centro fermo di massa M
export function elements(M, x, y, vx, vy) {
  const r = Math.hypot(x, y), v2 = vx * vx + vy * vy, En = v2 / 2 - M / r, h = x * vy - y * vx;
  const ex = vy * h / M - x / r, ey = -vx * h / M - y / r, e = Math.hypot(ex, ey);
  const bound = En < 0, a = bound ? -M / (2 * En) : Infinity;
  return { r, v: Math.sqrt(v2), En, h, e, a, bound, w: Math.atan2(ey, ex), dir: h < 0 ? -1 : 1, T: bound ? TAU * Math.sqrt(a * a * a / M) : Infinity, peri: bound ? a * (1 - e) : (h * h / M) / (1 + e), apo: bound ? a * (1 + e) : Infinity };
}

// punti dell'ellisse osculatrice (per disegnarla); null se l'orbita non è chiusa
export function ellipse(el, n = 96) {
  if (!el || !el.bound || el.e >= 0.995 || !isFinite(el.a)) return null;
  const b = el.a * Math.sqrt(1 - el.e * el.e), cw = Math.cos(el.w), sw = Math.sin(el.w), s = el.dir < 0 ? -1 : 1, pts = [];
  for (let i = 0; i <= n; i++) {
    const E = (i / n) * TAU, x = el.a * (Math.cos(E) - el.e), y = s * b * Math.sin(E);
    pts.push([x * cw - y * sw, x * sw + y * cw]);
  }
  return pts;
}

export class Sim {
  constructor() { this.bodies = []; this.t = 0; this.eps = 0.002; }
  add(b) { const o = { x: 0, y: 0, vx: 0, vy: 0, m: 0, held: false, ...b }; o.ax = 0; o.ay = 0; this.bodies.push(o); return o; }
  clear() { this.bodies = []; this.t = 0; }
  // massa totale dei corpi che fanno da centro (le stelle)
  centerMass() { let M = 0; for (const b of this.bodies) if (b.star) M += b.m; return M; }
  // baricentro a riposo
  recenter() {
    let M = 0, X = 0, Y = 0, VX = 0, VY = 0;
    for (const b of this.bodies) { M += b.m; X += b.m * b.x; Y += b.m * b.y; VX += b.m * b.vx; VY += b.m * b.vy; }
    if (!M) return;
    for (const b of this.bodies) { b.x -= X / M; b.y -= Y / M; b.vx -= VX / M; b.vy -= VY / M; }
  }
  _acc() {
    const B = this.bodies, e2 = this.eps * this.eps;
    for (const b of B) { b.ax = 0; b.ay = 0; }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const p = B[i], q = B[j], dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy + e2, inv = 1 / (d2 * Math.sqrt(d2));
      if (!p.held) { p.ax += q.m * dx * inv; p.ay += q.m * dy * inv; }
      if (!q.held) { q.ax -= p.m * dx * inv; q.ay -= p.m * dy * inv; }
    }
  }
  // un passo di velocity Verlet (simplettico: l'energia non deriva, sta solo un poco «a respiro»)
  step(h) {
    const B = this.bodies; this._acc();
    for (const b of B) if (!b.held) { b.vx += b.ax * h / 2; b.vy += b.ay * h / 2; b.x += b.vx * h; b.y += b.vy * h; }
    this._acc();
    for (const b of B) if (!b.held) { b.vx += b.ax * h / 2; b.vy += b.ay * h / 2; }
    this.t += h;
  }
  // il passo più grande che resta preciso: una frazione del tempo dinamico più breve (più vicina la coppia, più piccolo il passo)
  hmax(frac = 0.006) {
    const B = this.bodies; let tdyn = Infinity;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const d = Math.hypot(B[j].x - B[i].x, B[j].y - B[i].y) + this.eps, m = B[i].m + B[j].m;
      if (m > 0) tdyn = Math.min(tdyn, Math.sqrt(d * d * d / m));
    }
    return isFinite(tdyn) ? frac * tdyn : 0.01;
  }
  // avanza di dt (tempo della simulazione) con passi che si adattano alla distanza (una cometa al perielio vuole passi piccoli);
  // maxSteps protegge dai telefoni lenti: in quel caso il tempo scorre un po' più piano e advance dice quanto ne è passato davvero
  advance(dt, maxSteps = 600) {
    let rem = dt, n = 0;
    while (rem > 1e-12 && n < maxSteps) { const h = Math.min(this.hmax(), rem); this.step(h); rem -= h; n++; }
    return dt - rem;
  }
  energy() {
    const B = this.bodies; let K = 0, U = 0;
    for (const b of B) K += 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy);
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) U -= B[i].m * B[j].m / (Math.hypot(B[j].x - B[i].x, B[j].y - B[i].y) + 1e-12);
    return K + U;
  }
}

// «risonanza» in forma di intervallo musicale: il rapporto fra due periodi è il rapporto fra le due frequenze
export const INTERVALLI = {
  '2:1': { it: 'un’ottava', en: 'an octave' }, '3:2': { it: 'una quinta', en: 'a fifth' }, '4:3': { it: 'una quarta', en: 'a fourth' },
  '5:4': { it: 'una terza maggiore', en: 'a major third' }, '6:5': { it: 'una terza minore', en: 'a minor third' }, '5:3': { it: 'una sesta maggiore', en: 'a major sixth' },
  '8:5': { it: 'una sesta minore', en: 'a minor sixth' }, '3:1': { it: 'una dodicesima', en: 'a twelfth' }, '5:2': { it: 'una decima', en: 'a tenth' }, '4:1': { it: 'due ottave', en: 'two octaves' },
  '7:4': { it: 'una settima (naturale)', en: 'a (natural) seventh' }, '7:5': { it: 'un tritono', en: 'a tritone' }, '7:6': { it: 'una terza minore stretta', en: 'a narrow minor third' }, '7:3': { it: 'una decima minore', en: 'a minor tenth' }, '8:3': { it: 'un’undicesima', en: 'an eleventh' }, '6:1': { it: 'ottave e quinta', en: 'octaves and a fifth' }, '5:1': { it: 'due ottave e una terza', en: 'two octaves and a third' },
};
