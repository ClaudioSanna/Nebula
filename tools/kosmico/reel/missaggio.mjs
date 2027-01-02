// Voce e musica, dosate a misura. Prima i volumi erano due numeri fissi e la musica copriva Rigel: nel primo film stava 2 decibel sotto la voce, e nelle pause la superava.
// La regola: la voce ha un volume solo in tutti i video; la musica le sta 18 dB sotto (il minimo consigliato per chi sente poco è 20), nelle pause vere risale restando sotto la voce, e fra due frasi vicine non si muove.
// Modulo puro: gira nella pagina (regia.mjs) e in Node (guarda.mjs).
export const SR = 48000; const PASSO = 480;      // un blocco: un centesimo di secondo
const F = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];
const dolce = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const lufs = (p) => -0.691 + 10 * Math.log10(Math.max(p, 1e-12));

// la potenza di un canale, blocco per blocco, pesata come l'orecchio sente il volume (curva K, ITU-R BS.1770 a 48 kHz). `salto` 2 legge un canale solo da un suono intrecciato
export function potenza(x, salto = 1, da = 0) {
  const q = Math.floor(x.length / salto / PASSO), P = new Float64Array(q), [a, b] = F; let a1 = 0, a2 = 0, b1 = 0, b2 = 0;
  for (let k = 0, i = da; k < q; k++) { let s = 0; for (let j = 0; j < PASSO; j++, i += salto) { const u = x[i], y = a[0] * u + a1; a1 = a[1] * u - a[3] * y + a2; a2 = a[2] * u - a[4] * y; const z = b[0] * y + b1; b1 = b[1] * y - b[3] * z + b2; b2 = b[2] * y - b[4] * z; s += z * z; } P[k] = s / PASSO; }
  return P;
}
// i secondi in cui si parla. Due suoni a meno di 0,35 secondi sono la stessa frase
export function tratti(pv, soglia = -45) {
  const s = 10 ** ((soglia + 0.691) / 10), T = []; for (let i = 0; i < pv.length; i++) { let m = 0; for (let j = -2; j <= 2; j++) m += pv[i + j] || 0; if (m / 5 <= s) continue; const u = T[T.length - 1]; if (u && i - u[1] <= 35) u[1] = i; else T.push([i, i]); }
  return T.filter(([a, z]) => z - a > 8).map(([a, z]) => [a / 100, (z + 1) / 100]);
}
const media = (P, si) => { let s = 0, k = 0; for (let b = 0; b < P.length; b++) if (si(b)) { s += P[b]; k++; } return k ? s / k : 0; };
const dentro = (T, n) => { const d = new Uint8Array(n); for (const [a, z] of T) d.fill(1, Math.round(a * 100), Math.round(z * 100)); return d; };

// musica (due canali intrecciati) e voce (un canale) → il suono finito. `sotto` e `pause` sono decibel sotto la voce; `cala`, al posto di `sotto`, dice di quanto scende la musica quando si parla (per una colonna che ha già i suoi silenzi).
// `risalti`: [da, a, decibel in più], i momenti in cui la musica è ciò di cui si parla (una corda che suona) o ciò che resta da sola fra due scene: sale in mezzo secondo e in mezzo secondo torna al suo posto
export function missa(M, voce, { sotto = 18, pause = 6, cala = null, minima = 3, volume = -14.5, scende = 0.9, sale = 1.6, dopo = 0.25, risalti = [] } = {}) {
  const n = voce.length, D = n / SR, m = new Float32Array(2 * n); m.set(M.subarray(0, 2 * n)); const pv = potenza(voce).map((p) => 2 * p), l = potenza(m, 2, 0), pm = potenza(m, 2, 1).map((p, i) => p + l[i]), T = tratti(pv), B = [];
  for (const [a, z] of T) { const u = B[B.length - 1]; if (u && a - u[1] < minima) u[1] = z; else B.push([a, z]); }
  const giu = (t) => B.reduce((s, [a, z]) => Math.max(s, Math.min(dolce((t - a + scende + 0.1) / scende), 1 - dolce((t - z - dopo) / sale))), 0), G = Float64Array.from(pv, (_, b) => giu((b + 0.5) / 100)), d = dentro(T, pv.length), liberi = G.reduce((s, x) => s + (x < 0.02), 0);
  const V = lufs(media(pv, (b) => d[b])), db = (x) => 10 ** (x / 20); let gp = liberi > 100 ? db(V - pause - lufs(media(pm, (b) => G[b] < 0.02))) : 0, gs = cala !== null && gp ? gp * db(-cala) : db(V - sotto - lufs(media(pm, (b) => d[b]))); if (!gp) gp = gs * db(sotto - pause);
  const risalta = (t) => risalti.reduce((s, [a, z, d]) => s + d * dolce((t - a) / 0.5) * (1 - dolce((t - z) / 0.5)), 0), alza = db(volume - V), forza = (t) => { const k = giu(t); return alza * db(risalta(t)) * gp ** (1 - k) * gs ** k * Math.min(1, t / 0.05) * dolce((D - t) / 1.3); }, L = new Float32Array(n), R = new Float32Array(n); let g = 0, passo = 0;
  for (let i = 0; i < n; i++) { if (i % 48 === 0) passo = (forza((i + 48) / SR) - g) / 48; g += passo; const v = voce[i] * alza; L[i] = m[2 * i] * g + v; R[i] = m[2 * i + 1] * g + v; }
  return { L, R, misure: { voce: +V.toFixed(1), sotto: +gs.toFixed(3), pause: +gp.toFixed(3), tratti: B.map(([a, z]) => `${a.toFixed(1)}–${z.toFixed(1)}`).join(' ') } };
}

// il controllo, sul video finito: la voce sta al centro, uguale nei due canali, quindi ciò che li distingue è solo musica. Da lì si ricava quanta ce n'è, momento per momento, e per differenza la voce
export function confronta(M, X) {
  // il limitatore e la compressione spostano il suono di qualche millesimo di secondo: prima si riallineano i due, là dove la musica del video si sente di più
  const lati = (x) => Float32Array.from({ length: x.length >> 1 }, (_, i) => x[2 * i] - x[2 * i + 1]), lm = lati(M), lx = lati(X), c1 = SR; let dove = 0, forte = -1, rit = 0, meglio = -Infinity; for (let i = 4800; i + c1 + 4800 < lx.length; i += c1 / 2) { let e = 0; for (let j = 0; j < c1; j += 4) e += lx[i + j] ** 2; if (e > forte) { forte = e; dove = i; } }
  for (let r = -480; r <= 2880; r++) { let c = 0; for (let j = 0; j < c1; j += 2) c += lm[dove + j] * (lx[dove + j + r] || 0); if (c > meglio) { meglio = c; rit = r; } } X = X.subarray(2 * Math.max(0, rit)); if (rit < 0) M = M.subarray(-2 * rit);
  const n = Math.min(M.length, X.length) >> 1, w = 2400, k = Math.floor(n / w), f = new Float64Array(k); let prima = 0;
  for (let b = 0; b < k; b++) { let e = 0, c = 0; for (let i = b * w; i < (b + 1) * w; i++) { const m = M[2 * i] - M[2 * i + 1]; e += m * m; c += m * (X[2 * i] - X[2 * i + 1]); } f[b] = prima = e / w > 1e-8 ? c / e : prima; }
  const mu = new Float32Array(2 * n), vo = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / w - 0.5, b = Math.max(0, Math.min(k - 2, Math.floor(t))), u = Math.max(0, Math.min(1, t - b)), g = f[b] * (1 - u) + f[b + 1] * u; mu[2 * i] = M[2 * i] * g; mu[2 * i + 1] = M[2 * i + 1] * g; vo[i] = (X[2 * i] + X[2 * i + 1] - mu[2 * i] - mu[2 * i + 1]) / 2; }
  const pv = potenza(vo).map((p) => 2 * p), l = potenza(mu, 2, 0), pm = potenza(mu, 2, 1).map((p, i) => p + l[i]), d = dentro(tratti(pv), pv.length), V = lufs(media(pv, (b) => d[b])), S = lufs(media(pm, (b) => d[b])); let pieno = -99; for (let b = 0; b + 100 <= pm.length; b += 20) pieno = Math.max(pieno, lufs(media(pm.subarray(b, b + 100), () => true)));
  return { voce: V, stacco: V - S, pause: V - lufs(media(pm, (b) => !d[b])), pieno: V - pieno, ritardo: rit / SR * 1000 };      // `pieno`: il secondo in cui la musica è più forte, dovunque sia
}
