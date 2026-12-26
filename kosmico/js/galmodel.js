// Modello della Via Lattea: densità analitiche, generatore di punti e cielo "cotto" visto dal Sole.
// Non dipende da three.js, così si può provare in Node.
//
// Frame galattico centrato sul centro: X dal Sole verso il centro, Y verso l = 90°, Z verso il polo nord galattico.
// Il Sole è a (−R0, 0, z0). Unità: parsec.
//
// Riferimenti scientifici (valori usati):
//   R0 = 8,18 kpc (Gravity Collaboration 2019), z0 = 20,8 pc (Bennett & Bovy 2019), velocità circolare 220 km/s;
//   quattro bracci a spirale logaritmica con angolo di avvolgimento ≈ 13° (Reid et al. 2019: 12–14°),
//   che intersecano la semiretta centro→Sole a circa 4,6 · 6,6 · 9,5 · 13,7 kpc (Scudo–Centauro, Sagittario–Carena, Perseo, Esterno);
//   barra lunga con asse a ≈ 27° dalla direzione Sole–centro, semilunghezza ≈ 4 kpc (Wegg et al. 2015, Bland-Hawthorn & Gerhard 2016);
//   disco sottile (scala radiale 2,6 kpc, altezza ≈ 300 pc), disco spesso (3,6 kpc, ≈ 900 pc).
import { mulberry32, gauss, TAU, clamp, smoothstep } from './util.js';

export const R0 = 8180;
export const Z0 = 20.8;
export const K_ARM = 0.232;                  // tan(angolo di avvolgimento)
export const ARM_R_PI = 4600;                // raggio del primo braccio sulla semiretta centro→Sole (φ = π)
export const BAR_ANGLE = 27 * Math.PI / 180;
const LN_RPI = Math.log(ARM_R_PI);
const ARM_PERIOD = K_ARM * Math.PI / 2;      // distanza in ln R tra bracci consecutivi (a φ fisso)

// distanza (in ln R) dal braccio più vicino, con segno
export function armDelta(R, phi) {
  const d = Math.log(Math.max(R, 1)) - K_ARM * (phi - Math.PI) - LN_RPI;
  return ((d % ARM_PERIOD) + ARM_PERIOD * 1.5) % ARM_PERIOD - ARM_PERIOD / 2;
}
// peso del braccio in (R, φ): gaussiana nella distanza trasversale
export function armWeight(R, phi, sigma = 420, shift = 0) {
  const dl = armDelta(R, phi) - shift;
  const dperp = R * dl * 0.975;
  return Math.exp(-0.5 * (dperp / sigma) * (dperp / sigma)) * smoothstep(2500, 4200, R) * (1 - smoothstep(13500, 17500, R));
}

// ---------------------------------------------------------------------------------------------------- densità
export function dens(x, y, z) {
  const R = Math.hypot(x, y), phi = Math.atan2(y, x), az = Math.abs(z);
  const trunc = 1 - smoothstep(13000, 19000, R);
  const thin = Math.exp(-R / 2600) * Math.exp(-az / 300) * trunc;
  const thick = 0.035 * Math.exp(-R / 3600) * Math.exp(-az / 800) * trunc;
  const arm = armWeight(R, phi) * Math.exp(-R / 3600) * Math.exp(-az / 260) * 1.6;
  // barra: ellissoide ruotato
  const cb = Math.cos(Math.PI - BAR_ANGLE), sb = Math.sin(Math.PI - BAR_ANGLE);
  const xb = x * cb + y * sb, yb = -x * sb + y * cb;
  const s2 = (xb / 3300) ** 2 + (yb / 950) ** 2 + (z / 420) ** 2;
  const bar = 7.0 * Math.exp(-Math.pow(s2, 1.1) * 1.6) * (1 - smoothstep(3200, 4400, Math.abs(xb)));
  const r3 = Math.hypot(x, y, z * 1.4);
  const bulge = 12.0 * Math.exp(-Math.pow(r3 / 400, 0.7) * 2.6);
  const halo = 0.0008 * Math.pow(Math.max(Math.hypot(x, y, z), 500) / 3000, -3.2);
  return { thin, thick, arm, bar, bulge, halo };
}
export function dustDens(x, y, z) {
  const R = Math.hypot(x, y), phi = Math.atan2(y, x), az = Math.abs(z);
  const disk = Math.exp(-(R - R0) / 4200) * Math.exp(-az / 95) * (1 - smoothstep(14000, 18000, R));
  const arm = armWeight(R, phi, 300, 0.07) * Math.exp(-az / 80) * 1.6;
  return disk * (0.55 + arm) * smoothstep(300, 1200, R);
}

// rumore a valori per la polvere
function h3(x, y, z) { let s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(xi, yi, zi), h3(xi + 1, yi, zi), fx), l(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), fx), fy),
           l(l(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), fx), l(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), fx), fy), fz);
}
export function dustClumps(x, y, z) {
  const a = vn(x / 380, y / 380, z / 160), b = vn(x / 130 + 9, y / 130, z / 60 + 4);
  return Math.pow(clamp(a * 0.7 + b * 0.5 - 0.15, 0, 1.4), 1.6) * 2.0;
}

// ---------------------------------------------------------------------------------------------------- cielo cotto
// Integra emissione e assorbimento lungo ogni direzione, dal Sole. Restituisce RGBA 8 bit (sRGB) larghezza×altezza, l da +π a −π.
export function bakeSky(W = 512, H = 256, opts = {}) {
  const out = new Uint8ClampedArray(W * H * 4);
  const lin = new Float32Array(W * H * 3);
  const S = [-R0, 0, Z0];
  const tauK = opts.dustK ?? 0.0011;         // opacità per parsec alla densità locale
  const gain = opts.gain ?? 0.05;
  const nsteps = opts.steps ?? 80;
  const floorV = opts.floor ?? 0.015, gammaV = opts.gamma ?? 1.35, mul = opts.mul ?? 1.0;
  for (let j = 0; j < H; j++) {
    const b = ((j + 0.5) / H - 0.5) * Math.PI;
    const cb = Math.cos(b), sbb = Math.sin(b);
    for (let i = 0; i < W; i++) {
      const l = (0.5 - (i + 0.5) / W) * TAU;     // coerente con SKY_FRAG: u = 0.5 − l/2π
      const dx = cb * Math.cos(l), dy = cb * Math.sin(l), dz = sbb;
      let tr = 1, tg = 1, tb = 1;               // trasmissione per canale
      let Lr = 0, Lg = 0, Lb = 0;
      let t = 20;
      for (let s = 0; s < nsteps; s++) {
        const dt = Math.max(12, t * 0.045);
        const tm = t + dt * 0.5;
        const x = S[0] + dx * tm, y = S[1] + dy * tm, z = S[2] + dz * tm;
        const R = Math.hypot(x, y);
        if (R > 26000 || Math.abs(z) > 12000) break;
        const d = dens(x, y, z);
        const dd = dustDens(x, y, z) * (opts.dBase ?? 0.12 + 0) * 0 + dustDens(x, y, z) * ((opts.dBase ?? 0.12) + (opts.dClump ?? 1.0) * dustClumps(x, y, z));
        // colori delle popolazioni (lineari)
        const old = d.thin + d.thick * 0.9 + d.halo;
        const young = d.arm;
        const core = d.bar + d.bulge;
        const er = old * 1.0 + young * 0.78 + core * 1.25;
        const eg = old * 0.92 + young * 0.86 + core * 0.95;
        const eb = old * 0.78 + young * 1.15 + core * 0.62;
        Lr += er * tr * dt; Lg += eg * tg * dt; Lb += eb * tb * dt;
        const tau = dd * tauK * dt;
        tr *= Math.exp(-tau * 0.80); tg *= Math.exp(-tau * 1.0); tb *= Math.exp(-tau * 1.45);
        t += dt;
      }
      const k = (j * W + i) * 3;
      lin[k] = Lr * gain * 0.01; lin[k + 1] = Lg * gain * 0.01; lin[k + 2] = Lb * gain * 0.01;
    }
  }
  // leggera sfocatura e grana per evitare l'aspetto liscio
  const blurred = blur3(lin, W, H, 1);
  const rnd = mulberry32(77);
  for (let p = 0; p < W * H; p++) {
    for (let c = 0; c < 3; c++) {
      let v = blurred[p * 3 + c];
      v *= 0.92 + 0.16 * rnd();
      v = Math.max(0, v * mul - floorV) / (1 - floorV);
      v = Math.pow(clamp(v, 0, 1), gammaV);
      out[p * 4 + c] = Math.round(255 * Math.pow(v, 1 / 2.2));
    }
    out[p * 4 + 3] = 255;
  }
  return out;
}
function blur3(src, W, H, r) {
  const tmp = new Float32Array(src.length), dst = new Float32Array(src.length);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let c = 0; c < 3; c++) {
    let s = 0, n = 0;
    for (let d = -r; d <= r; d++) { const ii = (i + d + W) % W; s += src[(j * W + ii) * 3 + c]; n++; }
    tmp[(j * W + i) * 3 + c] = s / n;
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let c = 0; c < 3; c++) {
    let s = 0, n = 0;
    for (let d = -r; d <= r; d++) { const jj = Math.min(H - 1, Math.max(0, j + d)); s += tmp[(jj * W + i) * 3 + c]; n++; }
    dst[(j * W + i) * 3 + c] = s / n;
  }
  return dst;
}

// ---------------------------------------------------------------------------------------------------- punti
// Restituisce array piatti: pos (x,y,z,dimensione pc) e col (r,g,b,luminosità), più polvere (pos, opacità) e nebulose HII.
// I bracci non sono mai perfetti: questa li sposta fino a trecento parsec, meno vicino al Sole, dove i loro nomi hanno un posto preciso. È la stessa di tools/kosmico/build_galassia.py: punti e mappa devono combaciare
export function storta(x, y) {
  const m = 1 - 0.85 * Math.exp(-((x + R0) ** 2 + y * y) / (2 * 2600 ** 2)), { sin } = Math;
  return [x + m * (210 * sin(x / 1900 + 1.7 * sin(y / 2600) + 0.6) + 120 * sin(y / 1150 + 2.1 + 0.8 * sin(x / 1700))), y + m * (210 * sin(y / 2050 + 1.5 * sin(x / 2400) + 2.9) + 120 * sin(x / 1230 + 4.4 + 0.9 * sin(y / 1500)))];
}
// due bracci sono più ricchi di stelle (Scudo-Centauro e Perseo), due sono fatti soprattutto di gas e stelle giovani
const PESI = [0.31, 0.51, 0.82, 1], braccio = (r) => PESI.findIndex((p) => r < p);

export function generateGalaxy(N = 300000, seed = 42) {
  const rnd = mulberry32(seed);
  const pos = new Float32Array(N * 4), col = new Float32Array(N * 4);
  let n = 0;
  const put = (x, y, z, size, r, g, b, lum) => {
    if (n >= N) return;
    const o = n * 4; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = size;
    col[o] = r; col[o + 1] = g; col[o + 2] = b; col[o + 3] = lum; n++;
  };
  const expo = () => -Math.log(1 - rnd());
  const lum = () => Math.exp(gauss(rnd) * 0.55);
  const nBulge = Math.floor(N * 0.22), nDisk = Math.floor(N * 0.34), nArm = Math.floor(N * 0.30), nHalo = Math.floor(N * 0.03), nYoung = Math.floor(N * 0.07);
  // rigonfiamento + barra
  const cb = Math.cos(Math.PI - BAR_ANGLE), sb = Math.sin(Math.PI - BAR_ANGLE);
  for (let i = 0; i < nBulge; i++) {
    const inBar = rnd() < 0.55;
    let x, y, z;
    if (inBar) {
      let xb = gauss(rnd) * 1500; const yb = gauss(rnd) * 420, zb = gauss(rnd) * 220;
      while (Math.abs(xb) > 3300 + 900 * rnd()) xb = gauss(rnd) * 1500;        // la barra sfuma: prima le stelle in più finivano tutte sulla stessa riga, e in fondo c'era una tacca bianca
      x = xb * cb - yb * sb; y = xb * sb + yb * cb; z = zb;
    } else {
      const r = Math.pow(rnd(), 1.6) * 1500 + gauss(rnd) * 60;
      const th = Math.acos(1 - 2 * rnd()), ph = rnd() * TAU;
      x = r * Math.sin(th) * Math.cos(ph); y = r * Math.sin(th) * Math.sin(ph); z = r * Math.cos(th) * 0.7;
    }
    const t = rnd();
    put(x, y, z, 55 + 70 * rnd(), 1.0, 0.78 + 0.1 * t, 0.50 + 0.15 * t, 0.7 * lum());
  }
  // disco liscio
  for (let i = 0; i < nDisk; i++) {
    const R = Math.min(17000, 2600 * (expo() + expo()) * 0.62 + 600);
    const phi = rnd() * TAU;
    const thick = rnd() < 0.14;
    const z = (thick ? 900 : 300) * expo() * (rnd() < 0.5 ? -1 : 1);
    put(R * Math.cos(phi), R * Math.sin(phi), z, -70 - 110 * rnd(), 1.0, 0.9 + 0.05 * rnd(), 0.78 + 0.1 * rnd(), 0.55 * lum());      // raggio negativo: gira al suo passo, non con i bracci
  }
  // bracci
  for (let i = 0; i < nArm; i++) {
    const arm = braccio(rnd());
    const R = 3200 + 12600 * Math.pow(rnd(), 1.35);
    // φ sull'arm: ln(R/R_pi) = K (φ−π) con R_pi del braccio
    const rpi = ARM_R_PI * Math.exp(K_ARM * Math.PI / 2 * arm);
    let phi = Math.PI + Math.log(R / rpi) / K_ARM;
    const w = 330 + 0.055 * R;                       // larghezza trasversale che cresce col raggio
    const dperp = gauss(rnd) * w;
    const Rp = R + dperp * 0.975;
    phi += (dperp * 0.222) / R * 0;                  // lo scarto è già nel raggio
    const z = 240 * expo() * (rnd() < 0.5 ? -1 : 1) * (1 + R / 16000);
    const young = rnd() < 0.55;
    const c = young ? [0.68 + 0.1 * rnd(), 0.80 + 0.08 * rnd(), 1.0] : [1.0, 0.92, 0.78];
    // la densità cala con il raggio, fino a zero: senza, i bracci finivano tagliati di netto lungo una linea retta
    if (rnd() > Math.exp(-(R - 3200) / 9500) * (1 - smoothstep(10500, 15800, R))) { i--; continue; }
    const q = storta(Rp * Math.cos(phi), Rp * Math.sin(phi));
    put(q[0], q[1], z, 70 + 120 * rnd(), c[0], c[1], c[2], (young ? 0.95 : 0.6) * lum() * smoothstep(3200, 4800, R));      // i bracci nascono sfumati dai due capi della barra
  }
  // alone
  for (let i = 0; i < nHalo; i++) {
    const r = 2000 * Math.pow(1 - rnd() * 0.97, -1 / 2.2);
    if (r > 45000) { i--; continue; }
    const th = Math.acos(1 - 2 * rnd()), ph = rnd() * TAU;
    put(r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), r * Math.cos(th), 60 + 80 * rnd(), 1.0, 0.88, 0.7, 0.35 * lum());
  }
  // regioni di formazione stellare: ciuffi rosa e azzurri lungo i bracci
  const nH = nYoung;
  for (let i = 0; i < nH; i++) {
    const arm = Math.floor(rnd() * 4);
    const R = 4200 + 10000 * Math.pow(rnd(), 1.3); if (rnd() < smoothstep(9500, 14200, R)) { i--; continue; }
    const rpi = ARM_R_PI * Math.exp(K_ARM * Math.PI / 2 * arm);
    const phi = Math.PI + Math.log(R / rpi) / K_ARM;
    const Rp = R + gauss(rnd) * (230 + 0.04 * R);
    const z = gauss(rnd) * 70;
    const pink = rnd() < 0.55;
    const q = storta(Rp * Math.cos(phi), Rp * Math.sin(phi));
    put(q[0], q[1], z, pink ? 120 + 200 * rnd() : 80 + 90 * rnd(), pink ? 1.0 : 0.6, pink ? 0.38 + 0.15 * rnd() : 0.78, pink ? 0.58 : 1.0, pink ? 0.65 : 1.0);
  }
  // polvere: lungo il lato interno dei bracci e nel disco sottile
  const nDust = Math.floor(N * 0.12);
  const dpos = new Float32Array(nDust * 4), dop = new Float32Array(nDust);
  for (let i = 0; i < nDust; i++) {
    let x, y, z, a;
    if (rnd() < 0.55) {
      const arm = Math.floor(rnd() * 4);
      const R = 3300 + 11000 * Math.pow(rnd(), 1.2); if (rnd() < smoothstep(9500, 14300, R)) { i--; continue; }
      const rpi = ARM_R_PI * Math.exp(K_ARM * Math.PI / 2 * arm);
      const phi = Math.PI + Math.log(R / rpi) / K_ARM;
      const Rp = R - 150 - Math.abs(gauss(rnd)) * (160 + 0.02 * R) + gauss(rnd) * 120;
      [x, y] = storta(Rp * Math.cos(phi), Rp * Math.sin(phi)); z = gauss(rnd) * 55;
      a = (0.4 + 0.5 * rnd()) * smoothstep(3300, 4800, R);
    } else {
      const R = Math.min(15500, 2400 * (expo() + expo()) * 0.62 + 900);
      const ph = rnd() * TAU;
      x = R * Math.cos(ph); y = R * Math.sin(ph); z = gauss(rnd) * 70;
      a = 0.25 + 0.4 * rnd();
    }
    dpos[4 * i] = x; dpos[4 * i + 1] = y; dpos[4 * i + 2] = z; dpos[4 * i + 3] = 130 + 330 * rnd();
    dop[i] = a * (1 - smoothstep(8500, 14500, Math.hypot(x, y)));      // verso il bordo la polvere si dirada: di taglio era una sbarra nera, tagliata di netto
  }
  return { count: n, nucleo: nBulge, pos, col, dust: { count: nDust, pos: dpos, op: dop } };
}

// quanto gira la Galassia, in radianti ogni milione di anni (1 km/s = 1,0227 parsec ogni milione di anni)
const KMS = 1.02271;
export const OM_SOLE = 220 * KMS / R0;         // il Sole, e con lui ciò che gli sta attorno: un giro in 228 milioni di anni
export const OM_BRACCI = 28 * KMS / 1000;      // i bracci e la barra sono onde, girano tutti insieme: 28 km/s per ogni kiloparsec (Dias e altri 2019), un giro in 219 milioni di anni

// posizione del Sole nel frame galattico al tempo t (milioni di anni), orbita circolare (+ oscillazione verticale)
export function sunGalPos(tMyr) {
  const a = -OM_SOLE * tMyr;
  const x0 = -R0, y0 = 0;
  const c = Math.cos(a), s = Math.sin(a);
  const nu = 2 * Math.PI / 85;                 // oscillazione verticale: periodo ≈ 85 Myr
  const z = Z0 * Math.cos(nu * tMyr) + (7.2 * 1.0227 / nu) * Math.sin(nu * tMyr);   // W⊙ ≈ 7,2 km/s = 7,4 pc/Myr
  return [x0 * c - y0 * s, x0 * s + y0 * c, z];
}
