// Camera e navigazione: orbita attorno a un bersaglio, zoom logaritmico continuo, voli, gesti di mouse e tocco.
import { AU, PC, DEG, TAU, clamp, lerp, smoothstep, vadd, vsub, vscale, vdot, vcross, vnorm, vlen, vrot } from './util.js';
import { ECL_NORTH, GAL_NORTH, GAL_CENTER_DIR } from './astro.js';

const easeLong = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);          // cubica
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const wrapAngle = (a) => { a = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a; };

export const DIST_MAX = 1.2e26;     // km — oltre l'universo osservabile (raggio 4,3 × 10²³ km), fino alle bolle-universo ipotizzate
export const DIST_MIN_ABS = 2e-3;   // km

export class Nav {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.target = null;                    // oggetto con dpos, drad, kind, north
    this.logDist = Math.log(1e9);
    this.logDistT = this.logDist;
    this.yaw = 0.6; this.pitch = 0.45;
    this.yawV = 0; this.pitchV = 0;
    this.skyZoom = 1; this.skyZoomT = 1;      // nel cielo da un luogo il pizzico cambia l'apertura dell'obiettivo (1 = normale)
    this.invertX = true;                   // asse orizzontale del trascinamento invertito (impostazione); vale per dito, inerzia e frecce
    this.drift = 0;                        // rad/s: una lenta rotazione continua della vista (contemplazione); si ferma al tocco
    this.fovBase = 50 * DEG;
    this.fov = this.fovBase; this.fovScale = 1;
    this.aspect = 1;
    this.flight = null;
    this.shift = [0, 0];                   // spostamento del centro di vista (frazione dello schermo), con animazione
    this.shiftT = [0, 0];
    this.cam = { pos: [0, 0, 1e9], right: [1, 0, 0], up: [0, 1, 0], back: [0, 0, 1], fov: this.fov };
    this.center = [0, 0, 0];
    this.listeners = {};
    this.userActive = false;
    this.lockUp = null;                    // vettore "alto" imposto (modalità tavola/sorgente), oppure null
    this.tavola = false;
    this.tavolaMix = 0;
    this.sky = null;                       // { lat, lon }: la camera sta sulla superficie del bersaglio e guarda il cielo
    this.upMode = 'auto';
    this._bind();
    // un pianeta o una luna con la mappa fotografica non si avvicina sotto 1,2 raggi: più vicino la mappa è così ingrandita che
    // un solo colore (una nuvola, un prato) riempie lo schermo, e sul telefono sembrava un lampo bianco o verde
    this.minDistOf = (t) => (t && t.drad ? t.drad * (t.ahead ? 1.35 : t.app && t.app.tex && t.kind !== 'star' ? 1.2 : 1.004) + (t.ahead ? 0 : 0.02) : 1);   // attorno alla Stazione Spaziale si gira appena fuori dalle ali
  }

  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, ...a) { for (const f of this.listeners[ev] || []) f(...a); }

  get dist() { return Math.exp(this.logDist); }
  set dist(d) { this.logDist = this.logDistT = Math.log(clamp(d, DIST_MIN_ABS, DIST_MAX)); }

  setTarget(t, keepCamera = true) {
    // cambia il centro di rotazione senza spostare la camera nello spazio
    if (keepCamera && this.target && t && t !== this.target) {
      const p = this.cam.pos;
      const nd = vlen(vsub(p, t.dpos));
      // direzione dalla nuova meta alla camera, nel riferimento corrente
      this._setFromWorldDir(vnorm(vsub(p, t.dpos)), t);
      this.logDist = this.logDistT = Math.log(clamp(nd, DIST_MIN_ABS, DIST_MAX));
    }
    this.target = t;
  }

  // gli angoli (yaw, pitch) per mettere la camera nella direzione mondiale data, vista dal bersaglio t
  anglesFor(dir, t, dist) {
    const fr = this._frame(t || this.target, dist ?? this.dist);
    return { pitch: Math.asin(clamp(vdot(dir, fr.up), -1, 1)), yaw: Math.atan2(vdot(dir, vcross(fr.up, fr.ref)), vdot(dir, fr.ref)) };
  }
  // ricava yaw/pitch dalla direzione mondiale camera←bersaglio
  _setFromWorldDir(dir, t) {
    const fr = this._frame(t || this.target, this.dist);
    const x = vdot(dir, fr.ref), y = vdot(dir, vcross(fr.up, fr.ref)), z = vdot(dir, fr.up);
    this.pitch = Math.asin(clamp(z, -1, 1));
    this.yaw = Math.atan2(y, x);
  }

  // ------------------------------------------------------------------------------------- riferimento (alto e zero di imbardata)
  _frame(t, dist) {
    const ld = Math.log(Math.max(dist, 1e-3));
    const R = t && t.drad ? t.drad : 0;
    // la Stazione Spaziale: da vicino la vista viaggia con lei (l'alto è lo zenit, la Terra resta sotto), da lontano è quella della Terra
    if (t && t.ahead && !this.lockUp) {
      const f = this._frame(t.parent, dist), w = 1 - smoothstep(Math.log(R * 18), Math.log(R * 5500), ld);      // da 1 a 300 km (con la scala vera)
      if (w <= 0) return f;
      const up = vnorm(vadd(vscale(t.north, w), vscale(f.up, 1 - w)));
      let ref = vadd(vscale(t.ahead, w), vscale(f.ref, 1 - w)); ref = vsub(ref, vscale(up, vdot(ref, up)));
      return { up, ref: vnorm(vlen(ref) < 1e-6 ? vcross(up, [0, 0, 1]) : ref) };
    }
    // pesi
    const lnAU = Math.log(AU);
    const wGal = smoothstep(lnAU + Math.log(3e3), lnAU + Math.log(6e5), ld);       // dalla zona di Oort in poi: piano galattico
    let up, ref;
    const eclUp = ECL_NORTH, eclRef = [1, 0, 0];
    const galUp = GAL_NORTH, galRef = GAL_CENTER_DIR;
    let base = eclUp, baseRef = eclRef;
    if (R > 0 && t.north && t.kind !== 'star') {
      const wBody = 1 - smoothstep(Math.log(R * 3.2), Math.log(R * 60), ld);
      base = vnorm(vadd(vscale(t.north, wBody), vscale(eclUp, 1 - wBody)));
      baseRef = eclRef;
    }
    up = vnorm(vadd(vscale(base, 1 - wGal), vscale(galUp, wGal)));
    ref = vadd(vscale(baseRef, 1 - wGal), vscale(galRef, wGal));
    if (this.lockUp) { up = this.lockUp; }
    // ref perpendicolare a up
    ref = vsub(ref, vscale(up, vdot(ref, up)));
    if (vlen(ref) < 1e-6) ref = vcross(up, [0, 0, 1]);
    ref = vnorm(ref);
    return { up, ref };
  }

  // ------------------------------------------------------------------------------------- voli
  // opts: {dist, yaw, pitch, duration, onDone, arc, keepAngles}
  flyTo(target, opts = {}) {
    const p0 = this.center.slice();
    const d0 = this.dist;
    let d1 = opts.dist ?? Math.max(this.minDistOf(target) * 3.2, 1);
    d1 = clamp(d1, Math.max(this.minDistOf(target), DIST_MIN_ABS), DIST_MAX);
    const pTarget = target.dpos;
    const L = vlen(vsub(pTarget, p0));
    const span = Math.abs(Math.log(d1 / d0)) + Math.log(1 + L / Math.max(Math.min(d0, d1), 1)) * 0.6;
    // verso l'universo (e ritorno) si attraversano fino a venti ordini di grandezza: più tempo e un passo più uguale, o le stelle passano a scatti
    const far = [target, this.target].some((o) => o && o.deep && o.deep.far);
    const long = opts.duration === undefined && (far || span > 20);
    const duration = opts.duration ?? clamp(1.4 + span * (far ? 0.75 : 0.55), 1.6, far ? 16 : long ? 12 : 9);
    const fr = this._frame(target, d1);
    // angoli finali
    let yaw1 = opts.yaw ?? this.yaw, pitch1 = opts.pitch ?? this.pitch;
    // profilo della distanza lungo il volo (in log, con l'arco che si allontana per vedere il contesto) e avanzamento del centro.
    // Il centro avanza in proporzione alla distanza della camera in quel momento: così ciò che si guarda scorre a velocità
    // angolare costante. Prima avanzava in linea retta: nei primi fotogrammi verso Alfa Centauri il centro saltava di
    // centinaia di milioni di km con la camera a 20 milioni di km dal Sole, che finiva dietro le spalle (scatto e lampo).
    // A metà strada la camera si allontana almeno fino a circa 0,6 volte la lunghezza del salto: così il tragitto intero sta in vista e
    // il centro scorre di poco più di una distanza di vista in tutto il volo, invece di decine per fotogramma (viaggi interstellari)
    // L'arco è in scala logaritmica (lo zoom si distribuisce su tutto il volo) con la cima piatta (radice del seno).
    const l0 = Math.log(d0), l1 = Math.log(d1), arc = opts.arc ?? 1;
    const bump = Math.max(Math.log(1 + L / Math.max(Math.max(d0, d1), 1)) * 0.55 * arc, L > 0 ? Math.log(0.6 * arc * L) - lerp(l0, l1, 0.5) : 0, 0);
    const ldAt = (s) => lerp(l0, l1, s) + bump * Math.sqrt(Math.max(0, Math.sin(Math.PI * clamp(s, 0, 1))));
    const N = 256, cum = new Float64Array(N + 1);
    let lref = Math.max(l0, l1); for (let i = 0; i <= 8; i++) lref = Math.max(lref, ldAt(i / 8));   // si sottrae in esponente per non uscire dal campo dei numeri
    for (let i = 1; i <= N; i++) { const a = (i - 1) / N, b = i / N; cum[i] = cum[i - 1] + 0.5 * (Math.exp(ldAt(a) - lref) + Math.exp(ldAt(b) - lref)) / N; }
    const tot = cum[N] > 0 ? cum[N] : 1;
    const prog = (s) => { const x = clamp(s, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)), f = x - i; return (cum[i] + (cum[i + 1] - cum[i]) * f) / tot; };
    this.flight = {
      t: 0, duration, p0, d0, d1, L, arc, ldAt, prog, target, from: this.target,
      yaw0: this.yaw, pitch0: this.pitch, yaw1, pitch1: clamp(pitch1, -1.5, 1.5), onDone: opts.onDone, easeFn: opts.ease || (long ? easeLong : ease),
      fov0: this.fovScale, fov1: opts.fovScale ?? 1,
    };
    this.yawV = this.pitchV = 0;
    this.emit('flightstart', target);
    return this.flight;
  }
  cancelFlight() { if (this.flight) { this.flight = null; } }
  // salto immediato
  jumpTo(target, dist, yaw, pitch) {
    this.target = target; this.flight = null;
    if (dist) this.dist = dist;
    if (yaw !== undefined) this.yaw = yaw;
    if (pitch !== undefined) this.pitch = clamp(pitch, -1.5, 1.5);
  }

  // ------------------------------------------------------------------------------------- aggiornamento
  update(dt, aspect, fovOverride) {
    this.aspect = aspect;
    // fov verticale per proporzioni: verticale più ampio sui telefoni
    const base = aspect < 1 ? lerp(70 * DEG, 50 * DEG, clamp((aspect - 0.4) / 0.6, 0, 1)) : 50 * DEG;
    this.fovBase = base;
    if (this.flight) this._stepFlight(dt);
    else {
      // inerzia
      if (!this.userActive) {
        this.yaw += this.yawV * dt; this.pitch += this.pitchV * dt;
        const k = Math.exp(-dt * 3.2);
        this.yawV *= k; this.pitchV *= k;
        if (this.drift) this.yaw += this.drift * dt;
      }
      this.pitch = clamp(this.pitch, -1.5, 1.5);
      // zoom fluido
      const kz = 1 - Math.exp(-dt * 14);
      this.logDist += (this.logDistT - this.logDist) * kz;
    }
    if (this.sky) this.skyZoom += (this.skyZoomT - this.skyZoom) * (1 - Math.exp(-dt * 10)); else this.skyZoom = this.skyZoomT = 1;
    // limiti sulla distanza. In volo no: a metà strada la meta diventa il bersaglio e, se è immensa (l'universo), la sua distanza minima spingeva la camera di colpo fuori
    if (this.target && !this.flight) {
      const mn = Math.max(this.minDistOf(this.target), DIST_MIN_ABS);
      const lmn = Math.log(mn), lmx = Math.log(DIST_MAX);
      if (this.logDist < lmn) { this.logDist = lmn; if (this.logDistT < lmn) this.logDistT = lmn; }
      if (this.logDist > lmx) { this.logDist = lmx; if (this.logDistT > lmx) this.logDistT = lmx; }
    }
    // spostamento del centro
    const ks = 1 - Math.exp(-dt * 6);
    this.shift[0] += (this.shiftT[0] - this.shift[0]) * ks; this.shift[1] += (this.shiftT[1] - this.shift[1]) * ks;
    // tavola: inclinazione fino alla vista dall'alto
    const tg = this.tavola ? 1 : 0;
    this.tavolaMix += (tg - this.tavolaMix) * (1 - Math.exp(-dt * 5));
    this._compute(fovOverride);
  }

  _stepFlight(dt) {
    const f = this.flight;
    f.t += dt / f.duration;
    const s = f.easeFn(clamp(f.t, 0, 1));
    const targetNow = f.target.dpos;
    // centro: dal punto di partenza alla posizione corrente della meta, al passo della distanza (vedi flyTo)
    const pc = f.prog(s);
    this.center = vadd(vscale(f.p0, 1 - pc), vscale(targetNow, pc));
    // distanza: log con arco (si allontana per vedere il contesto)
    const ld = f.ldAt(s);
    this.logDist = this.logDistT = clamp(ld, Math.log(DIST_MIN_ABS), Math.log(DIST_MAX));
    this.yaw = f.yaw0 + wrapAngle(f.yaw1 - f.yaw0) * s;
    this.pitch = lerp(f.pitch0, f.pitch1, s);
    this.fovScale = lerp(f.fov0, f.fov1, s);
    if (s > 0.5 && this.target !== f.target) this.target = f.target;
    if (f.t >= 1) {
      this.target = f.target; this.flight = null; this.fovScale = f.fov1;
      this.logDist = this.logDistT = Math.log(f.d1); this.yaw = f.yaw1; this.pitch = f.pitch1;
      f.onDone && f.onDone();
      this.emit('flightend', this.target);
    }
  }

  _computeSky(t, fovOverride) {
    const { lat, lon } = this.sky, la = lat * DEG, lo = lon * DEG, M = t.rotM;
    const mv = (v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
    const n = mv([Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]);
    const e = mv([-Math.sin(lo), Math.cos(lo), 0]);
    const nn = mv([-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la)]);
    const az = -this.yaw, alt = clamp(this.pitch, -1.5, 1.5);
    const fwd = vnorm(vadd(vadd(vscale(nn, Math.cos(alt) * Math.cos(az)), vscale(e, Math.cos(alt) * Math.sin(az))), vscale(n, Math.sin(alt))));
    const a = t.drad, b = a * (t.flat || 1), r = a * b / Math.sqrt(Math.pow(b * Math.cos(la), 2) + Math.pow(a * Math.sin(la), 2));
    const hgt = this.sky.alt ?? 0.8, pos = vadd(t.dpos, vscale(n, r + hgt));
    const right = vnorm(vcross(fwd, n)), up = vcross(right, fwd);
    this.center = t.dpos.slice(); this.flight = null;
    this.fov = fovOverride || this.fovBase * this.skyZoom;
    this.cam = { pos, right, up, back: vscale(fwd, -1), fov: this.fov, dist: r + hgt };
  }

  _compute(fovOverride) {
    const t = this.target;
    if (this.sky && t && t.rotM) { this._computeSky(t, fovOverride); return; }
    if (!this.flight && t) this.center = t.dpos.slice();
    const dist = this.dist;
    const fr = this._frame(t, dist);
    const side = vcross(fr.up, fr.ref);
    // la vista tavola alza l'inclinazione verso 90°
    let pitch = this.pitch;
    if (this.tavolaMix > 0.001) pitch = lerp(pitch, 1.5, ease(clamp(this.tavolaMix, 0, 1)));
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const dir = vadd(vadd(vscale(fr.ref, cp * Math.cos(this.yaw)), vscale(side, cp * Math.sin(this.yaw))), vscale(fr.up, sp));
    const pos = vadd(this.center, vscale(dir, dist));
    let fwd = vscale(dir, -1);
    let right = vcross(fwd, fr.up);
    if (vlen(right) < 1e-9) right = side;
    right = vnorm(right);
    let up = vcross(right, fwd);
    // spostamento del centro: ruota la direzione di vista
    if (this.shift[0] || this.shift[1]) {
      const th = Math.tan((fovOverride || this.fovBase * this.fovScale) / 2);
      const ay = Math.atan(this.shift[1] * th * 2), ax = Math.atan(this.shift[0] * th * 2 * this.aspect);
      fwd = vrot(fwd, right, -ay);
      fwd = vrot(fwd, up, -ax);
      right = vnorm(vcross(fwd, fr.up)); up = vcross(right, fwd);
    }
    this.fov = fovOverride || this.fovBase * this.fovScale;
    this.cam = { pos, right, up, back: vscale(fwd, -1), fov: this.fov, dist };
  }

  // ------------------------------------------------------------------------------------- input
  _bind() {
    const c = this.canvas;
    const pts = new Map();
    let pinch0 = null, moved = 0, downT = 0, downXY = null, lastTap = { t: 0, x: 0, y: 0 };
    const rect = () => c.getBoundingClientRect();
    c.style.touchAction = 'none';
    const dragK = () => (this.fov * this.aspect) / Math.max(1, rect().width) * 1.15;  // radianti per pixel
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { moved = 0; downT = performance.now(); downXY = [e.clientX, e.clientY]; this.userActive = true; this.yawV = this.pitchV = 0; this.cancelFlight(); }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { span: Math.hypot(a.x - b.x, a.y - b.y), ld: this.logDistT, sz: this.skyZoomT }; moved = 99; }
      this.emit('interact');
    });
    c.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 4) {
          const k = dragK();
          const sx = this.invertX ? -1 : 1;
          this.yaw -= sx * dx * k; this.pitch += dy * k;
          this.pitch = clamp(this.pitch, -1.5, 1.5);
          const dt = Math.max(1 / 120, (performance.now() - (this._lastMove || performance.now() - 16)) / 1000);
          this.yawV = lerp(this.yawV, -sx * dx * k / dt, 0.5); this.pitchV = lerp(this.pitchV, dy * k / dt, 0.5);
          this._lastMove = performance.now();
          if (this.tavola) { this.pitch = this.pitch; }
        }
      } else if (pts.size === 2 && pinch0) {
        const [a, b] = [...pts.values()];
        const span = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.sky) { this.skyZoomT = this.skyZoom = clamp(pinch0.sz * pinch0.span / Math.max(span, 1), 0.08, 1.6); this.emit('zoom'); return; }
        this.logDistT = this.logDist = clamp(pinch0.ld + Math.log(pinch0.span / Math.max(span, 1)) * 1.15, Math.log(DIST_MIN_ABS), Math.log(DIST_MAX));
        this.emit('zoom');
      }
    });
    const up = (e) => {
      const had = pts.delete(e.pointerId);
      if (!had) return;
      if (pts.size < 2) pinch0 = null;
      if (pts.size === 0) {
        this.userActive = false;
        const dtp = performance.now() - downT;
        if (moved <= 6 && dtp < 450 && e.type === 'pointerup') {
          const now = performance.now();
          const r = rect();
          const x = e.clientX - r.left, y = e.clientY - r.top;
          if (now - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 28) { this.emit('doubletap', x, y); lastTap.t = 0; }
          else { this.emit('tap', x, y); lastTap = { t: now, x, y }; }
        }
        // l'inerzia si smorza se il gesto è finito fermo
        if (performance.now() - (this._lastMove || 0) > 90) { this.yawV = this.pitchV = 0; }
      } else if (pts.size === 1) { moved = 99; }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.cancelFlight();
      const k = e.ctrlKey ? 0.01 : 0.0016;
      if (this.sky) { this.skyZoomT = clamp(this.skyZoomT * Math.exp(e.deltaY * k), 0.08, 1.6); this.emit('zoom'); this.emit('interact'); return; }
      this.logDistT = clamp(this.logDistT + e.deltaY * k, Math.log(DIST_MIN_ABS), Math.log(DIST_MAX));
      this.emit('zoom'); this.emit('interact');
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const k = e.key;
      if (k === '+' || k === '=') { if (this.sky) this.skyZoomT = clamp(this.skyZoomT * 0.8, 0.08, 1.6); else this.logDistT -= 0.25; this.emit('interact'); }
      else if (k === '-' || k === '_') { if (this.sky) this.skyZoomT = clamp(this.skyZoomT * 1.25, 0.08, 1.6); else this.logDistT += 0.25; this.emit('interact'); }
      else if (k === 'ArrowLeft') { this.yaw += (this.invertX ? -0.08 : 0.08); this.emit('interact'); }
      else if (k === 'ArrowRight') { this.yaw -= (this.invertX ? -0.08 : 0.08); this.emit('interact'); }
      else if (k === 'ArrowUp') { this.pitch = clamp(this.pitch + 0.06, -1.5, 1.5); this.emit('interact'); }
      else if (k === 'ArrowDown') { this.pitch = clamp(this.pitch - 0.06, -1.5, 1.5); this.emit('interact'); }
    });
  }
}
