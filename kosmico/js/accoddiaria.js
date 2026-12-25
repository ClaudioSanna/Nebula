// L'aria sopra la Nurra: il colore del cielo e la luce del Sole a ogni ora, calcolati da come le molecole e il pulviscolo diffondono la luce (Rayleigh, Mie, ozono; rimbalzi successivi alla maniera di Hillaire, 2020).
// Si calcola sul processore una tabella piccola (32 direzioni per 32 altezze, due strati): costa pochi millisecondi e si rifà solo quando il Sole si muove.
import { clamp, lerp } from './util.js';

const RG = 6360, RT = 6460, BR = [5.802e-3, 13.558e-3, 33.1e-3], BMS = 5.2e-3, BME = 5.8e-3, BO = [0.65e-3, 1.881e-3, 0.085e-3], PI = Math.PI, E0 = [1.02, 1, 0.96];
export const N = 32;
const den = (h) => [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(0, 1 - Math.abs(h - 25) / 15)];
const alto = (r, mu) => -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RT * RT)), suolo = (r, mu) => { const d = r * r * (mu * mu - 1) + RG * RG; return mu < 0 && d > 0 ? -r * mu - Math.sqrt(d) : -1; };
const NH = 20, NM = 72; let T = null, MS = null;

function prepara() {
  T = new Float32Array(NH * NM * 3);
  for (let i = 0; i < NH; i++) for (let j = 0; j < NM; j++) {
    const h = 100 * (i / (NH - 1)) ** 2, mu = -0.2 + 1.2 * (j / (NM - 1)) ** 2, r = RG + h; if (suolo(r, mu) > 0) continue;
    const L = alto(r, mu), t = [0, 0, 0], K = 28; for (let k = 0; k < K; k++) { const a = L * (k / K) ** 2, b = L * ((k + 1) / K) ** 2, s = (a + b) / 2, q = Math.sqrt(r * r + s * s + 2 * r * mu * s) - RG, [x, y, z] = den(q); for (let c = 0; c < 3; c++) t[c] += (BR[c] * x + BME * y + BO[c] * z) * (b - a); }
    for (let c = 0; c < 3; c++) T[(i * NM + j) * 3 + c] = Math.exp(-t[c]);
  }
  // la luce che rimbalza più volte: per ogni quota e altezza del Sole, quanta ne arriva da tutte le direzioni dopo il primo rimbalzo
  const A = 10, B = 24, dir = []; MS = { A, B, d: new Float32Array(A * B * 3) }; for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const y = 1 - (i + 0.5) / 3, a = (j + 0.5) / 8 * PI, s = Math.sqrt(1 - y * y); dir.push([s * Math.cos(a), y]); }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) {
    const h = 0.05 + 60 * (i / (A - 1)) ** 2, ms = -0.3 + 1.3 * j / (B - 1), r = RG + h, ss = Math.sqrt(Math.max(0, 1 - ms * ms)), L2 = [0, 0, 0], F = [0, 0, 0];
    for (const [dx, dy] of dir) { const g = suolo(r, dy), L = g > 0 ? g : alto(r, dy), K = 12, tr = [1, 1, 1]; for (let k = 0; k < K; k++) { const a = L * (k / K) ** 2, b = L * ((k + 1) / K) ** 2, dt = b - a, s = (a + b) / 2, py = r + s * dy, px = s * dx, q = Math.hypot(px, py), hq = q - RG, [x, y, z] = den(hq), S = luce(hq, (px * ss + py * ms) / q); for (let c = 0; c < 3; c++) { const sc = BR[c] * x + BMS * y, ex = sc + (BME - BMS) * y + BO[c] * z, tt = Math.exp(-ex * dt), w = tr[c] * (1 - tt) / Math.max(1e-9, ex) * sc; L2[c] += w * S[c] / (4 * PI); F[c] += w; tr[c] *= tt; } }
      if (g > 0) { const S = luce(0, ms); for (let c = 0; c < 3; c++) L2[c] += tr[c] * S[c] * Math.max(0, ms) * 0.2 / PI; } }
    for (let c = 0; c < 3; c++) MS.d[(i * B + j) * 3 + c] = L2[c] / dir.length / (1 - Math.min(0.92, F[c] / dir.length));
  }
}
const O = [0, 0, 0], O2 = [0, 0, 0];
// quanta luce del Sole arriva alla quota h se il Sole ha coseno mu rispetto alla verticale
function luce(h, mu, o = O) {
  const a = Math.sqrt(clamp(h, 0, 100) / 100) * (NH - 1), b = mu < -0.2 ? 0 : Math.sqrt((mu + 0.2) / 1.2) * (NM - 1), i = Math.min(NH - 2, a | 0), j = Math.min(NM - 2, b | 0), f = a - i, g = b - j, p = (i * NM + j) * 3, q = p + NM * 3;
  for (let c = 0; c < 3; c++) o[c] = lerp(lerp(T[p + c], T[p + 3 + c], g), lerp(T[q + c], T[q + 3 + c], g), f) * E0[c]; return o;
}
function multi(h, mu, o = O2) { const { A, B, d } = MS, a = Math.sqrt(clamp(h, 0, 60) / 60) * (A - 1), b = clamp((mu + 0.3) / 1.3, 0, 1) * (B - 1), i = Math.min(A - 2, a | 0), j = Math.min(B - 2, b | 0), f = a - i, g = b - j, p = (i * B + j) * 3, q = p + B * 3; for (let c = 0; c < 3; c++) o[c] = lerp(lerp(d[p + c], d[p + 3 + c], g), lerp(d[q + c], d[q + 3 + c], g), f); return o; }

// alt: altezza del Sole (radianti). Restituisce la tabella (strato sotto: Rayleigh e rimbalzi; sopra: pulviscolo senza la sua fase), la luce diretta e quella che piove dal cielo (armoniche di primo grado)
export function aria(alt) {
  if (!T) prepara(); const r = RG + 0.07, ms = Math.sin(alt), ss = Math.cos(alt), tab = new Float32Array(N * N * 2 * 4), S = 16;
  for (let j = 0; j < N; j++) {
    const el = (j / (N - 1)) ** 2 * PI / 2, mu = Math.sin(el), ce = Math.cos(el), g = suolo(r, mu), L = Math.min(g > 0 ? g : 1e9, alto(r, mu)), st = []; const tr = [1, 1, 1];
    for (let k = 0; k < S; k++) { const a = L * (k / S) ** 2, b = L * ((k + 1) / S) ** 2, dt = b - a, s = (a + b) / 2, py = r + s * mu, px = s * ce, q = Math.hypot(px, py), h = q - RG, [x, y, z] = den(h), w = []; for (let c = 0; c < 3; c++) { const ex = BR[c] * x + BME * y + BO[c] * z, t = Math.exp(-ex * dt); w.push(tr[c] * (1 - t) / Math.max(1e-9, ex)); tr[c] *= t; } st.push([px, py, q, h, x, y, w]); }
    for (let i = 0; i < N; i++) {
      const ca = Math.cos(i / (N - 1) * PI), o = (j * N + i) * 4, u = o + N * N * 4, ph = 3 / (16 * PI) * (1 + (mu * ms + ce * ss * ca) ** 2);
      for (const [px, py, q, h, x, y, w] of st) { const m = (px * ca * ss + py * ms) / q, l = luce(h, m), v = multi(h, m); for (let c = 0; c < 3; c++) { tab[o + c] += w[c] * (BR[c] * x * (l[c] * ph + v[c]) + BMS * y * v[c]); tab[u + c] += w[c] * BMS * y * l[c]; } }
    }
  }
  const sole = [...luce(0.07, ms)]; for (let c = 0; c < 3; c++) sole[c] *= clamp((alt + 0.012) / 0.02, 0, 1);
  // quanta luce scende dal cielo, e da che parte ne arriva di più
  const sh = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], NE = 10, NA = 12; let W = 0;       // media, verso il Sole (in piano), verso l'alto
  for (let j = 0; j < NE; j++) { const y = (j + 0.5) / NE, el = Math.asin(y), c0 = Math.cos(el); for (let i = 0; i < NA; i++) { const a = (i + 0.5) / NA * PI, v = guarda(tab, a, el, y * ms + c0 * Math.cos(a) * ss); W++; for (let c = 0; c < 3; c++) { sh[0][c] += v[c]; sh[1][c] += v[c] * c0 * Math.cos(a); sh[2][c] += v[c] * y; } } }
  for (const v of sh) for (let c = 0; c < 3; c++) v[c] /= W;                      // medie sulla semisfera di cielo
  return { tab, sole, sh };
}
const mie = (c, g = 0.78) => 3 / (8 * PI) * (1 - g * g) * (1 + c * c) / ((2 + g * g) * (1 + g * g - 2 * g * c) ** 1.5);
export function guarda(tab, az, el, c) { const a = clamp(az / PI, 0, 1) * (N - 1), b = Math.sqrt(clamp(el, 0, PI / 2) / (PI / 2)) * (N - 1), i = Math.min(N - 2, a | 0), j = Math.min(N - 2, b | 0), f = a - i, g = b - j, p = (j * N + i) * 4, k = N * N * 4, m = Math.min(mie(c), 6), o = [0, 0, 0]; for (let q = 0; q < 3; q++) { const l = (z) => lerp(lerp(tab[z + p + q], tab[z + p + 4 + q], f), lerp(tab[z + p + N * 4 + q], tab[z + p + N * 4 + 4 + q], f), g); o[q] = l(0) + l(k) * m; } return o; }

// il cielo per gli shader: `cielo(d)` dà il colore in una direzione, `aria(c, p)` spegne i colori con la distanza
export const ARIA = /* glsl */ `uniform sampler2D uCielo; uniform vec3 uSole; uniform vec2 uSoleAz; uniform float uLume; uniform vec3 uNotte;
float mie(float c){ const float g = 0.78; return 0.119366 * (1.0 - g * g) * (1.0 + c * c) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * c, 1.5)); }
vec3 cielo(vec3 d, float tetto){
  float el = asin(clamp(d.y, 0.0, 1.0)), az = acos(clamp(dot(normalize(d.xz + vec2(1e-6)), uSoleAz), -1.0, 1.0)); vec2 q = vec2(az / 3.14159265, sqrt(el / 1.5707963)) * ${(1 - 1 / N).toFixed(5)} + ${(0.5 / N).toFixed(6)};
  return (textureLod(uCielo, vec2(q.x, q.y * 0.5), 0.0).rgb + textureLod(uCielo, vec2(q.x, q.y * 0.5 + 0.5), 0.0).rgb * min(mie(dot(d, uSole)), tetto)) * uLume + uNotte * (1.0 + 1.5 * exp(-max(d.y, 0.0) * 5.0));
}
vec3 aria(vec3 c, vec3 d, float l){ vec3 t = exp(-l * vec3(1.15e-5, 2.05e-5, 3.9e-5)); return c * t + cielo(normalize(vec3(d.x, max(d.y, 0.012), d.z)), 1.6) * (1.0 - t); }`;
