// «Come si esce dall'Inferno (e da un buco nero)». Uno Short a giro continuo: l'ultima immagine è la prima (vedi giri.mjs).
// Tutto quello che è di Dante è inciso: righe chiare su nero, fitte o larghe secondo la luce, come nella tavola di Gustave Doré (incisa nel legno da Héliodore Pisan) che apre e chiude il video.
// Tutto quello che è cielo è vero: le stelle del catalogo HYG fino alla settima grandezza e mezza, riportate al 1300, viste dagli antipodi di Gerusalemme un'ora e venti prima dell'alba del 10 aprile, con la Via Lattea al suo posto.
// È calcolato anche come la gravità piega quella luce attorno al buco nero, e per chi ci cade dentro (kosmico/js/iniziocaduta.js). Il rimbalzo e l'uscita sono immaginati: è l'idea di Rovelli.
import * as THREE from 'three';
import { caduta } from './bianchi.mjs';
import { W, H } from './testi.mjs';
import { pista, dolce, morbido, lume, macchia, quota, fra, TAU, DEG } from './tela.mjs';
import { clamp, lerp, liscio } from './sculture.mjs';
const FOTO = '/tools/kosmico/reel/foto/', AVORIO = '246,236,217', NERO = '#04050a';
const inLog = (P) => { const g = pista(P.map(([t, v]) => [t, Math.log(v)])); return (t) => Math.exp(g(t)); };

// ------------------------------------------------------------------------------------------- dove si guarda
// Il centro della lente sta a 864 pixel dall'alto; all'inizio l'orizzonte della tavola è a 1245. La lente è larga 28 pixel per grado
const LENTE = 1.065, CX = W / 2, CY = 864, ALTO = 1 - CY / (H / 2), MARE = 1245, K0 = 0.15785 * LENTE / (W / 2);
const giu = (gradi) => Math.tan(gradi * DEG / 2) / K0, ALT0 = 2 * Math.atan((MARE - CY) * K0) / DEG, AZ0 = 223.2;      // a quanti pixel dal centro cade l'orizzonte se si guarda alti tanti gradi
const QUANDO = Date.UTC(1300, 3, 18, 14, 39, 52), LUOGO = [-31.778, -144.771], ANNI = 1300.3 - 2000;      // il 10 aprile di Dante è il 18 del calendario di oggi; il Sole è 18 gradi sotto l'orizzonte
const CIELO = { B: null, centro: [0, 0] };      // B: nord, ovest e zenit di quel luogo, in coordinate galattiche; centro: dove sta il centro della Galassia (azimut, altezza)
async function orienta() {
  const { Astronomy, eqToGal } = await import('/kosmico/js/astro.js'), t = Astronomy.MakeTime(new Date(QUANDO)), R = Astronomy.InverseRotation(Astronomy.Rotation_EQJ_HOR(t, new Astronomy.Observer(LUOGO[0], LUOGO[1], 0)));
  const B = CIELO.B = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((h) => { const v = Astronomy.RotateVector(R, new Astronomy.Vector(h[0], h[1], h[2], t)); return eqToGal([v.x, v.y, v.z]); });
  CIELO.centro = [(Math.atan2(-B[1][0], B[0][0]) / DEG + 360) % 360, Math.asin(B[2][0]) / DEG]; return eqToGal;
}
// la matrice che dallo schermo porta in cielo: le colonne sono la destra, l'alto e il dietro di chi guarda verso quell'azimut e a quell'altezza, con l'orizzonte dritto
function verso(az, alt) {
  const a = az * DEG, h = alt * DEG, B = CIELO.B, f = [Math.cos(h) * Math.cos(a), -Math.cos(h) * Math.sin(a), Math.sin(h)], u = [-Math.sin(h) * Math.cos(a), Math.sin(h) * Math.sin(a), Math.cos(h)], r = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];
  const g = (v) => [0, 1, 2].map((i) => B[0][i] * v[0] + B[1][i] * v[1] + B[2][i] * v[2]), [R, U, D] = [g(r), g(u), g(f.map((z) => -z))]; return [R[0], U[0], D[0], R[1], U[1], D[1], R[2], U[2], D[2]];
}

// ------------------------------------------------------------------------------------------- le stelle vere al posto di quelle inventate
// Il cielo dell'app, dentro la caduta, ha stelle sparse a caso. Qui sono quelle del catalogo: ogni casella di un cubo attorno a noi tiene le sue, e chi sta sul bordo sta anche nella casella accanto.
// Due cubi: caselle larghe per le più luminose, così si riconoscono anche quando tutto il cielo sta in un cerchio piccolo; caselle strette per le altre
const CUBI = [{ nome: 'uVere1', K: 12, N: 18, da: -9, a: 4.3 }, { nome: 'uVere2', K: 56, N: 28, da: 4.3, a: 7.5 }];
async function catalogo(eqToGal) {
  const f = new Float32Array(await (await fetch('/kosmico/data/stars.bin')).arrayBuffer()), S = []; let perse = 0;
  for (let o = 0; o < f.length; o += 8) { const d0 = Math.hypot(f[o], f[o + 1], f[o + 2]); if (d0 < 0.01) continue; const m = f[o + 6] + 5 * Math.log10(d0 / 10); if (m > 7.5) continue; const p = [0, 1, 2].map((i) => f[o + i] + f[o + 3 + i] * ANNI), d = Math.hypot(...p); S.push([eqToGal(p.map((z) => z / d)), m, f[o + 7]]); }
  S.sort((a, b) => a[1] - b[1]);      // se una casella si riempie, restano le più luminose
  const T = CUBI.map((c) => {
    const { K, N } = c, D = new Float32Array(6 * K * K * N * 4), q = new Uint8Array(6 * K * K), e = 0.014;
    for (const [g, m, bv] of S) {
      if (m < c.da || m >= c.a) continue; const w = Math.floor(Math.min(4.2, 3 * Math.pow(10, -0.26 * (m - 1))) * 1000) + 0.02 + 0.96 * clamp((bv + 0.4) / 2.6, 0, 1);
      for (let j = 0; j < 6; j++) {
        const as = j >> 1, l = g[as] * (j & 1 ? -1 : 1); if (l < 0.4) continue; const c1 = g[as === 0 ? 1 : 0] / l, c2 = g[as === 2 ? 1 : 2] / l; if (Math.max(Math.abs(c1), Math.abs(c2)) > 1 + e) continue;
        const ix = (z) => clamp(Math.floor((z * 0.5 + 0.5) * K), 0, K - 1), X = new Set([ix(c1 - e), ix(c1), ix(c1 + e)]), Y = new Set([ix(c2 - e), ix(c2), ix(c2 + e)]);
        for (const x of X) for (const y of Y) { const k = (j * K + x) + y * 6 * K; if (q[k] >= N) { perse++; continue; } const o = ((j * K + x) + (y * N + q[k]++) * 6 * K) * 4; D[o] = g[0]; D[o + 1] = g[1]; D[o + 2] = g[2]; D[o + 3] = w; }
      }
    }
    const t = new THREE.DataTexture(D, 6 * K, K * N, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
  }); if (perse > 40) throw new Error('caselle del cielo troppo piene: ' + perse); return T;
}
function stellato(c, T) {      // lo shader della caduta, con il catalogo. Il centro della Via Lattea sta da una parte sola, come si vede dalla Terra
  const m = c.mesh.material; if (m.uniforms.uVere1) return; c.u.uPieno = m.uniforms.uPieno = { value: 0 }; CUBI.forEach((q, i) => { m.uniforms[q.nome] = { value: T[i] }; });
  const giro = (q) => `  { const float KS = ${q.K}.0; ivec2 cc = ivec2(clamp(floor((c * 0.5 + 0.5) * KS), 0.0, KS - 1.0)); float fit = 1.0 - smoothstep(0.12, 0.42, largo * KS);
    if (fit > 0.0) for (int n = 0; n < ${q.N}; n++){ vec4 e = texelFetch(${q.nome}, ivec2(f * ${q.K} + cc.x, cc.y * ${q.N} + n), 0); if (e.w <= 0.0) break;
      float F = floor(e.w) * 0.001 * mu * fit * quieta(st, length(cross(e.xyz, asse))); vec3 tv = bvColor((fract(e.w) - 0.02) / 0.96 * 2.6 - 0.4);
      col += mix(vec3(dot(tv, vec3(0.333))), tv, 1.25) * uCielo.y * F * (punto(e.xyz - d, oa, ob, om, 0.6) + 0.085 * min(F, 3.5) * punto(e.xyz - d, oa, ob, om, 0.1)); } }\n`;
  for (const [a, b] of [
    ['uniform vec4 uStella, uStella2;', `uniform highp sampler2D ${CUBI.map((q) => q.nome).join(', ')}; uniform float uPieno; uniform vec4 uStella, uStella2;`],
    ['  for (int l = 0; l < 4; l++){\n    float K = l == 0', CUBI.map(giro).join('') + '  for (int l = 4; l < 4; l++){\n    float K = l == 0'],
    ['vec4(uCielo.xyz, 1.0) : vec4(1.0, 1.5, 1.5, 1.0)', 'vec4(uCielo.xyz, 0.0) : vec4(1.0, uCielo.yz, 0.0)'],
    ['orl = smoothstep(0.0, 2.4, lon)', 'orl = max(uPieno, smoothstep(0.0, 2.4, lon))'],      // un buco nero più piccolo di un pixel non deve lasciare un puntino nel cielo
  ]) { if (!m.fragmentShader.includes(a)) throw new Error('shader cambiato: ' + a); m.fragmentShader = m.fragmentShader.replace(a, b); } m.needsUpdate = true;
}

// ------------------------------------------------------------------------------------------- i tempi: quasi tutti vengono dalle parole
let P = null;      // una curva parte e arriva a passo svelto se il primo e l'ultimo punto sono soli: dove il movimento comincia o finisce da fermo ci vuole un punto uguale prima e uno dopo
function tempi(K) {
  if (P) return P; const q = K.quando, D = K.D, finisce = q('Finisce'), scesi = q('sono scesi'), basso = q('il punto più basso'), girano = q('Lì si girano'), quella = q('e quella che era'), sembra = q('A Dante sembra'), invece = q('Invece sta'), buco = q('e da un buco'), rotondo = q('rotondo'), cade = q('Si cade'), lo = q('lo spazio'), rimb = q('rimbalza'), risale = q('si risale'), nel = q('e nel buio'), cerchio = q('cerchio'), ora = q('Per ora'), ultimo = q('ma l’ultimo'), quindi = q('E quindi');
  const lR = [[-1.7, 20000], [0, 19750], [1.25, 18300], [2.1, 9600], [3.2, 1500], [4.25, 410], [5.4, 410], [6.7, 440], [7.7, 560], [girano - 0.1, 735], [quella - 0.2, 765], [quella + 1.6, 830], [sembra, 980], [sembra + 0.9, 4200], [invece - 0.35, 66000]];
  return P = { D, finisce, basso, girano, quella, sembra, invece, buco, cade, lo, rimb, risale, nel, cerchio, ora, ultimo,
    R: inLog(lR), giro: pista([[2.5, 0], [2.95, 0], [4.9, Math.PI], [girano, Math.PI], [quella - 0.05, TAU], [quella + 0.4, TAU]]), strada: pista([[scesi - 0.25, 0], [scesi + 0.8, 0.17], [basso + 0.9, 0.94], [basso + 1.5, 1], [quella - 0.15, 1], [quella + 0.9, 1.12], [sembra + 0.1, 1.6], [invece, 1.645]]),
    // quanto è lontana l'uscita, in larghezze della galleria. Il cerchio di stelle alla fine del buco bianco si apre allo stesso modo: è la stessa curva, spostata
    esce: inLog([[-4.6, 190], [-2.9, 70], [-1.0, 13], [0.25, 3.5], [1.3, 1.02], [2.15, 0.36]]), rotondo,
    // in galleria però si va piano, nove larghezze al secondo: di più, a ogni fotogramma la roccia sarebbe un'altra, e la luce tremerebbe
    sale: inLog([[-4.9, 45.6], [-4, 37.5], [-3, 28.5], [-2, 19.5], [-1.5, 15], [-1, 10.5], [0.25, 3.5], [1.3, 1.02], [2.15, 0.36]]),
    china: [rotondo + 1.25, rotondo + 4.4],      // appena fuori, la camera si china dallo zenit alla Via Lattea
    // il buco nero si fa vedere quando i buchi bianchi sono già stati nominati, su «si è messo in viaggio con Dante»
    r: inLog([[rotondo + 4.3, 1e7], [rotondo + 4.8, 6e5], [rotondo + 5.3, 3e4], [rotondo + 6, 320], [cade - 0.8, 40], [cade + 0.25, 13], [cade + 0.95, 5], [cade + 1.5, 1.9], [cade + 1.85, 0.8], [cade + 2.15, 0.1], [lo + 0.1, 0.003]]),
    via: pista([[lo - 0.45, 0], [lo + 0.05, 1], [risale + 0.05, 1], [risale + 0.68, 0]]), maglia: inLog([[lo - 0.45, 15], [lo + 0.1, 8.5], [rimb + 0.12, 2.45], [rimb + 0.38, 2.42], [risale + 0.2, 6.5], [nel + 0.05, 16]]), volta: rimb + 0.25,
    dopo: null, alza: [ora + 0.55, ultimo + 3.2], guarda: null };
}

// ------------------------------------------------------------------------------------------- il cielo, in ogni istante
const stato = (da) => (t, K) => {
  const p = tempi(K); if (!p.guarda) {
    const [a, h] = CIELO.centro, [x, y] = p.alza; const az = pista([[x - 1, a], [x, a], [y - 2.04, AZ0 + 2.5], [y, AZ0], [y + 1, AZ0]]), alt = pista([[x - 1, h], [x, h], [x + 1.33, h - 9], [y - 1.59, ALT0 + 11], [y - 1.12, ALT0 + 5.2], [y - 0.72, ALT0 + 1.9], [y - 0.37, ALT0 + 0.42], [y, ALT0], [y + 1, ALT0]]), [u, v] = p.china;
    p.guarda = (s) => (s <= p.invece - 0.35 || s >= y ? [AZ0, ALT0] : s < x ? [a, lerp(90, h, morbido((s - u) / (v - u)))] : [az(s), alt(s)]);      // azimut e altezza
    // a che distanza dal centro del buco bianco si è, perché il cerchio sia grande così: la formula va dal raggio al cerchio, e qui si torna indietro
    const cerchia = (r) => Math.tan(da.bordi(r)[0] / 2) / K0, inv = (px) => { let a0 = 1, b0 = 1.5; for (let i = 0; i < 40; i++) { const m = (a0 + b0) / 2; cerchia(m) < px ? (a0 = m) : (b0 = m); } return (a0 + b0) / 2; }, s = p.cerchio - 0.05, L = [[p.volta + 0.05, 0.004], [p.risale + 0.1, 0.3], [s - 1.75, 0.985]];
    // il cerchio nasce da un punto, quando la maglia di anelli si è già spenta
    for (let u = -1.6; u <= 1.01; u += 0.15) L.push([s + u, inv(620 / p.esce(u) * liscio(-1.66, -0.55, u))]); L.push([s + 1.55, 1.95], [s + 2.3, 6.5], [s + 3.1, 200], [s + 4.1, 2e5], [s + 5, 1e7]); p.dopo = inLog(L); p.fuori = s + 5;
  }
  const dentro = t >= p.volta && t < p.fuori, r = dentro ? p.dopo(t) : t > p.fuori ? 1e7 : p.r(t), Q = verso(...p.guarda(t));
  // usciti dal buco bianco, alle spalle si vedrebbe ancora la luce del cielo da cui si è caduti: un arco in fondo al quadro, che nessuno saprebbe leggere. Si tiene spenta (è la quarta misura di uCielo): fuori dal cerchio di stelle c'è solo buio
  return { alto: ALTO, cad: 1, cadd: 0, cadn: 0, cads: p.via(t), cadz: p.maglia(t), r, oltre: dentro, lente: LENTE, rollio: 0, cielo: 1, vero: 1, vivo: 1, ora: t, spento: 0.8, poi: (c) => { c.u.uPieno.value = 1 - liscio(0.3, 1.5, 4200 / r); c.u.uCielo.value.w = dentro ? 0 : 1; c.u.uCielo.value.y = 2.3; c.u.uCielo.value.z = 0.62; c.u.uGal.value.set(...Q); c.u.uGal2.value.set(...Q); } };
};

// ------------------------------------------------------------------------------------------- l'incisione
// un caso che non cambia mai, e liscio; `per`: si ripete dopo tanti passi (attorno a una galleria il giro si chiude)
const caso = (x, y) => { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function rum(x, y, per) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), i0 = per ? ((i % per) + per) % per : i, i1 = per ? (i0 + 1) % per : i + 1; return lerp(lerp(caso(i0, j), caso(i1, j), a), lerp(caso(i0, j + 1), caso(i1, j + 1), a), b); }
// la grana della roccia: a qualunque ingrandimento S (pixel per raggio della Terra) ha macchie larghe da 40 a 1000 pixel, e restano attaccate alla roccia mentre ci si avvicina
const grana = (x, y, S) => { let s = 0, w = 0; for (let o = Math.max(0, Math.floor(Math.log2(S / 1200))); o < 30; o++) { const k = 2 ** o, px = S / k; if (px < 36) break; const f = liscio(36, 90, px) * (1 - liscio(480, 1200, px)); if (f <= 0) continue; s += f * rum(x * k + 17.3 * o, y * k - 9.1 * o); w += f; } return w ? s / w : 0.5; };
// una riga incisa. L: [x, y, mezza larghezza]: dove c'è luce la riga si allarga, dove è buio si assottiglia fino a sparire
function solco(p, L) {
  const n = L.length; if (n < 2) return; const B = new Float64Array(2 * n); for (let i = 0; i < n; i++) { const a = L[i ? i - 1 : 0], b = L[i < n - 1 ? i + 1 : i]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1, w = L[i][2] / l; dx *= w; dy *= w; if (i) p.lineTo(L[i][0] - dy, L[i][1] + dx); else p.moveTo(L[i][0] - dy, L[i][1] + dx); B[2 * i] = L[i][0] + dy; B[2 * i + 1] = L[i][1] - dx; }
  for (let i = n - 1; i >= 0; i--) p.lineTo(B[2 * i], B[2 * i + 1]); p.closePath();
}
// quante righe ci stanno: il passo è una potenza di due, e fra un raddoppio e l'altro le righe nuove nascono sottili in mezzo alle vecchie, mentre la luce totale resta la stessa
const PASSO = 4, fitte = (S) => { const n = Math.floor(Math.log2(S / PASSO)), passo = S / 2 ** n, g = passo / PASSO - 1; return { n, passo, g, w: passo / (1 + g) }; };
// ogni riga sta un soffio più in qua o più in là del posto giusto, come quando si incide a mano (e così, a guardarle da lontano, le righe non fanno disegni fra loro). Una riga tiene il suo posto anche quando ne nascono altre in mezzo
const mano = (j, n) => { while (j && !(j & 1)) { j >>= 1; n--; } return (caso(j, n + 300) - 0.5) * 0.62 * PASSO; };

// ------------------------------------------------------------------------------------------- la Terra di Dante, tagliata a metà
// Coordinate in raggi terrestri: u a destra, v verso l'isola del Purgatorio, s dietro il taglio. Il dietro si disegna spostato verso Gerusalemme, come nelle assonometrie: il taglio resta un cerchio perfetto
const OB = 0.42, GIRONI = 9, A0 = 0.6, H0 = 0.8, HF = 0.03, largo = (i) => lerp(A0, 0.02, i / GIRONI), cima = (i) => lerp(H0, HF, i / GIRONI), piede = (i) => lerp(cima(i), cima(i + 1), 0.3);      // nove cerchi, sempre più stretti e più profondi: ognuno è un gradino (da cima a piede) e un ripiano che scende verso il prossimo
const serpe = (v) => 0.013 * Math.sin(8.2 * v + 0.4) * liscio(0, 0.16, v) * liscio(1, 0.82, v), TANA = 0.0085;      // il «cammino ascoso» dal centro all'altra parte, mezza larghezza compresa
// la strada: giù per i nove cerchi, sempre verso sinistra e senza mai fare un giro intero (lo dice Virgilio nel canto XIV), fino al centro; poi su per la galleria
const STRADA = (() => {
  let L = [[0.72, -Math.sqrt(1 - 0.72 * 0.72)], [0.66, -Math.sqrt(1 - 0.66 * 0.66)], [0.6, -H0]]; const th = (i) => lerp(0.04, 0.78, i / GIRONI) * Math.PI;      // chi scende tenendo sempre la sinistra gira in senso orario, visto dall'alto
  for (let i = 0; i < GIRONI; i++) { const a = lerp(largo(i), largo(i + 1), 0.55), h = lerp(piede(i), cima(i + 1), 0.55); for (let j = 0; j <= 5; j++) { const k = lerp(th(i), th(i + 1), 0.08 + 0.84 * j / 5); L.push([a * Math.cos(k), -h - OB * a * Math.sin(k)]); } } L.push([0.006, -0.02], [0, 0]);
  for (let g = 0; g < 2; g++) { const N = [L[0]]; for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]]; N.push([lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)], [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]); } N.push(L[L.length - 1]); L = N; }
  const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return { L, S, lunga: S[S.length - 1] };
})();
function dove(p) { if (p >= 1) { const v = p - 1; return [serpe(v), v]; } const s = clamp(p, 0, 1) * STRADA.lunga; let a = 0, b = STRADA.S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; STRADA.S[m] <= s ? (a = m) : (b = m); } const k = (s - STRADA.S[a]) / (STRADA.S[b] - STRADA.S[a]); return [lerp(STRADA.L[a][0], STRADA.L[b][0], k), lerp(STRADA.L[a][1], STRADA.L[b][1], k)]; }

// la roccia: cerchi uno dentro l'altro attorno al centro. mx, my, mr: il pezzo che si vede, in pixel; luci: i due che camminano, che rischiarano la roccia vicina
function roccia(R, mx, my, mr, luci) {
  const p = new Path2D(), { n, passo, g, w } = fitte(R), dm = Math.hypot(mx, my), am = Math.atan2(my, mx), j0 = Math.max(1, Math.floor((dm - mr) / passo)), j1 = Math.min(2 ** n, Math.ceil((dm + mr) / passo));
  for (let j = j0; j <= j1; j++) {
    const r = j / 2 ** n, rp = r * R + mano(j, n), c = (rp * rp + dm * dm - mr * mr) / (2 * rp * Math.max(dm, 1e-6)); if (c >= 1) continue; const tutto = c <= -1, meta = tutto ? Math.PI : Math.acos(c), N = Math.max(10, Math.ceil(2 * meta * rp / Math.min(12, Math.sqrt(rp) * 0.7))), nuova = j % 2 ? g : 1; if (nuova < 0.02) continue; let L = [];
    for (let i = 0; i <= N; i++) {
      let a = (tutto ? Math.PI / 2 : am) - meta + 2 * meta * i / N; const u = r * Math.cos(a), v = -r * Math.sin(a); let gi = Math.atan2(u, v);      // gi: 0 verso il Purgatorio, ±π verso Gerusalemme
      const x = gi * Math.max(r, 0.12) * 0.8, y = r * 2.1, q = clamp(0.5 + (grana(x, y, R) - 0.5) * 2.2, 0, 1), on = (grana(x * 0.7 + 40, y * 0.8 - 7, R) - 0.5) * 11;
      const h = -v, parete = h > 0 ? Math.abs(u) - Math.max(0, 0.02 + 0.7532 * (h - HF)) : 1; if (h > 0.03 && parete < -0.03) { if (L.length) { solco(p, L); L = []; } continue; }      // dentro l'imbuto non c'è roccia
      let T = lerp(0.13, 0.42, r * r) * (0.36 + 1.3 * q * q) * (0.5 + 0.5 * liscio(-0.02, 0.1, parete)); for (const z of luci) T += z[2] * Math.exp(-((u - z[0]) ** 2 + (v - z[1]) ** 2) * R * R / 5200);
      const k = Math.min(0.47 * w, clamp(T, 0, 0.9) * w * 0.5 * 2 * 0.72) * nuova; L.push([(rp + on) * Math.cos(a), (rp + on) * Math.sin(a), k]);
    } solco(p, L);
  } return p;
}
// l'imbuto: il vuoto nero, e dietro le nove pareti tonde con i loro gradini
function imbuto(R) {
  const nero = new Path2D(), p = new Path2D(), M = (u, h, s = 0) => [u * R, (h + OB * s) * R], el = (a, h, N = 64) => Array.from({ length: N + 1 }, (_, i) => { const k = Math.PI * i / N; return M(a * Math.cos(k), h, a * Math.sin(k)); }), fini = liscio(520, 900, R), gr = R / 560;      // fini: da vicino, fra una riga e l'altra ne nasce una nuova
  const E = el(A0, H0, 90), lato = (v) => { const L = []; for (let i = 0; i < GIRONI; i++) L.push(M(v * largo(i), cima(i)), M(v * largo(i), piede(i))); L.push(M(v * largo(GIRONI), HF), M(0, -0.004)); return L; }, des = lato(1), sin = lato(-1);
  [...E, ...sin, ...des.slice().reverse()].forEach((q, i) => (i ? nero.lineTo(...q) : nero.moveTo(...q))); nero.closePath();
  for (let i = 0; i < GIRONI; i++) {
    const a = largo(i), prof = lerp(1, 0.5, i / GIRONI), N = 2 * Math.max(8, Math.round(Math.PI * a * 410 / 4.6)), alto = (cima(i) - piede(i)) * R;
    for (let j = 1; j < N; j++) { const nuova = j % 2 ? fini : 1; if (nuova < 0.02) continue; const k = Math.PI * j / N, y1 = (cima(i) + OB * a * Math.sin(k)) * R, x = a * Math.cos(k) * R, w = Math.PI * a * R / N * Math.max(0.3, Math.sin(k)) * (2 - fini) * 0.5 * (0.2 + 0.16 * caso(j, i)) * prof * nuova; solco(p, [[x, y1 - alto * 0.04, w], [x, y1 - alto * 0.5, 0.7 * w], [x, y1 - alto * 0.86, 0.1 * w]]); }      // il gradino è in ombra, e più scuro dove poggia
    const n = 16; for (let m = 1; m <= n; m++) {      // il ripiano prende luce da sopra: buio contro il gradino, chiaro sul ciglio
      const nuova = m % 2 ? fini : 1; if (nuova < 0.02) continue; const q = m / n, b = lerp(a, largo(i + 1), q), h = lerp(piede(i), cima(i + 1), q), w = (m === n ? 1.5 : (0.3 + 1.0 * Math.pow(q, 0.9)) * (1 - 0.4 * fini) * 1.02) * gr * prof * nuova; solco(p, el(b, h).map((z, l) => { const k = Math.PI * l / 64; return [z[0], z[1], w * (0.5 + 0.5 * Math.pow(Math.sin(k), 0.7)) * (0.72 + 0.28 * Math.cos(k - 1.9)) * (0.62 + 0.76 * rum(l * 0.19 + i * 9, i * 4 + q * 3))]; }));
    }
  }
  const o = Math.min(1.5, 1.25 * gr + 0.3); solco(p, E.map((z) => [...z, o])); for (const q of [[M(-A0, H0), ...sin], [M(A0, H0), ...des]]) for (let i = 0; i < q.length - 1; i++) if (Math.hypot(q[i][0] - q[i + 1][0], q[i][1] - q[i + 1][1]) > 0.01) solco(p, [[...q[i], o], [...q[i + 1], o]]); return { nero, righe: p };
}
// la metà di dietro della Terra: dalla parte di Gerusalemme se ne vede una falce, perché la si guarda un poco dall'alto
function falce(R) { const nero = new Path2D(), p = new Path2D(), Z = Math.sqrt(1 + OB * OB), arco = (q) => Array.from({ length: 161 }, (_, i) => { const u = Math.cos(Math.PI * i / 160); return [u * R, lerp(1, Z, q) * Math.sqrt(Math.max(0, 1 - u * u)) * R]; }); arco(1).forEach((q, i) => (i ? nero.lineTo(...q) : nero.moveTo(...q))); nero.closePath(); for (let m = 1; m <= 5; m++) solco(p, arco(m / 5).map((q, i) => [...q, (m === 5 ? 1.05 : 0.75) * (0.25 + 0.75 * Math.sin(Math.PI * i / 160)) * (0.6 + 0.6 * rum(i * 0.11, m * 5))])); return { nero, righe: p }; }
// la montagna del Purgatorio, tagliata come il resto: poggia sulla Terra ed è fatta della stessa roccia, a cerchi. In basso la scogliera, poi sette cornici e il giardino in cima
const SAGOMA = (() => { const L = [[1, 0], [0.86, 0.034]]; for (let j = 0; j < 7; j++) { const a = lerp(0.8, 0.2, j / 6.4), h = 0.034 + j * 0.0185; L.push([a, h], [a - 0.035, h + 0.0185]); } return L; })(), MONTE = { u: 0.093, b: 0.079 };
function monte(R) {
  const M = (x, h) => { const f = MONTE.u + MONTE.b * x, r = (1 + h) * R; return [r * Math.sin(f), -r * Math.cos(f)]; }, nero = new Path2D(), p = new Path2D(), { n, g, w } = fitte(R), gr = Math.min(1.5, 1.25 * R / 560 + 0.3), cima = SAGOMA[SAGOMA.length - 1];
  const largo = (h) => { for (let i = 1; i < SAGOMA.length; i++) { const [a, y] = SAGOMA[i - 1], [b, z] = SAGOMA[i]; if (h >= y && h < z) return lerp(a, b, (h - y) / (z - y)); } return 0; }, lato = (v) => SAGOMA.map(([x, h]) => M(v * x, h));
  const giro = [...lato(-1), ...lato(1).reverse()]; for (let i = 0; i <= 12; i++) giro.push(M(lerp(1, -1, i / 12), -0.002)); giro.forEach((q, i) => (i ? nero.lineTo(...q) : nero.moveTo(...q))); nero.closePath();
  for (let j = 2 ** n + 1; j < (1 + cima[1]) * 2 ** n; j++) { const nuova = j % 2 ? g : 1; if (nuova < 0.02) continue; const h = j / 2 ** n - 1, l = largo(h) - 2.5 / (MONTE.b * R); if (l <= 0) continue; const N = Math.max(4, Math.ceil(2 * l * MONTE.b * R / 7)); solco(p, Array.from({ length: N + 1 }, (_, i) => { const x = lerp(-l, l, i / N); return [...M(x, h), 0.5 * w * nuova * clamp(lerp(0.66, 0.2, liscio(-0.8, 0.9, x / Math.max(0.3, l))) * (0.7 + 0.6 * rum(x * 9 + 40, j * 0.31)), 0, 0.92)]; })); }      // la luce viene da sinistra
  const orlo = [...lato(-1), ...lato(1).reverse()]; for (let i = 1; i < orlo.length; i++) solco(p, [[...orlo[i - 1], gr], [...orlo[i], gr]]);
  for (let i = 0; i < 5; i++) { const x = lerp(-0.78, 0.78, i / 4) * cima[0], h = [0.011, 0.015, 0.013, 0.016, 0.01][i]; solco(p, [0, 0.3, 0.6, 1].map((k) => [...M(x, cima[1] + h * k), [0.5, 2.1, 1.5, 0.2][Math.round(k * 3)] * gr])); }      // gli alberi del giardino
  return [{ nero, righe: p }];
}
function galleriaPiana(R, v0, v1, b0 = TANA) { const nero = new Path2D(), p = new Path2D(), N = 90, S = [], D = []; for (let i = 0; i <= N; i++) { const v = lerp(v0, v1, i / N), u = serpe(v), b = b0 * (v < 0.03 ? 0.6 + 0.4 * v / 0.03 : 1); S.push([(u - b) * R, -v * R]); D.push([(u + b) * R, -v * R]); } [...S, ...D.slice().reverse()].forEach((q, i) => (i ? nero.lineTo(...q) : nero.moveTo(...q))); nero.closePath(); const o = clamp(R / 700, 0.55, 1.5); solco(p, S.map((q) => [...q, o])); solco(p, D.map((q) => [...q, o])); return { nero, righe: p }; }

// il verso sta scritto in un cerchio attorno al punto di cui parla, come sulle mappe antiche: «'l punto / al qual si traggon d'ogne parte i pesi» (Inferno XXXIV, 110-111)
const VERSO = '’l punto al qual si traggon d’ogne parte i pesi', LETTERE = '"Garamond di Dante"';
function cartiglio(x, R, a, letti, su) {
  if (a <= 0.004) return; const r = 0.405 * R, m = 0.05 * R, px = 0.071 * R; x.save(); x.globalAlpha = a; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.lineWidth = 2 * m; x.strokeStyle = 'rgba(4,5,10,0.94)'; x.stroke(); x.strokeStyle = `rgba(${AVORIO},0.9)`; for (const [q, l] of [[r - m, 1.9], [r + m, 1.9], [r - m + 6, 0.8], [r + m - 6, 0.8]]) { x.beginPath(); x.arc(0, 0, q, 0, TAU); x.lineWidth = l; x.stroke(); }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const riga = (s, px, al, verso, sp) => { x.font = `italic 500 ${px}px ${LETTERE}`; x.fillStyle = `rgba(${AVORIO},1)`; const q = [0]; for (let i = 1; i <= s.length; i++) q.push(x.measureText(s.slice(0, i)).width + sp * i); const tot = q[s.length] - sp; for (let i = 0; i < s.length; i++) { const k = ((q[i] + q[i + 1] - sp) / 2 - tot / 2) / r * verso; x.save(); x.globalAlpha = a * al(i); x.rotate(su + k); x.translate(0, verso < 0 ? r + px * 0.3 : -r + px * 0.3); x.fillText(s[i], 0, 0); x.restore(); } };
  riga(VERSO, px, letti, 1, px * 0.05); riga('Inferno XXXIV', px * 0.62, () => 0.8, -1, px * 0.05); x.restore();
}
// i pesi che cadono verso il centro da ogni parte: per chi sta agli antipodi il basso è dall'altra parte
const PESI = Array.from({ length: 210 }, (_, i) => ({ a: TAU * (i * 0.61803 % 1), da: caso(i, 3) * 2.1, r: 0.62 + 0.4 * caso(i, 7), l: 1.25 + 0.5 * caso(i, 9) }));
function pesi(x, R, t) { x.save(); x.lineCap = 'round'; for (const z of PESI) { const q = (t - z.da) / z.l; if (q <= 0 || q >= 1) continue; const r = z.r - (z.r - 0.04) * q * q, l = (0.008 + 0.075 * q) * z.r, a = dolce(q / 0.25) * (1 - dolce((q - 0.82) / 0.18)); x.globalAlpha = 0.85 * a; x.strokeStyle = 'rgb(255,222,160)'; x.lineWidth = 2; x.beginPath(); x.moveTo(r * R * Math.cos(z.a), r * R * Math.sin(z.a)); x.lineTo((r + l) * R * Math.cos(z.a), (r + l) * R * Math.sin(z.a)); x.stroke(); } x.restore(); }

// ------------------------------------------------------------------------------------------- dentro la galleria, guardando in su
// Le righe corrono lungo la galleria, nella direzione in cui ci si muove: così restano nitide anche di corsa. d: quanto manca all'uscita, in larghezze; luci: [quanto sono avanti, x, y]
// La roccia è a macchie di tre misure: [quante in una larghezza, quante attorno, quanto pesano]. `passo`: quante larghezze si fanno in un fotogramma. Quelle che passerebbero in due o tre fotogrammi si spengono, e al loro posto restano strisce lunghe: la grana torna quando si rallenta
const MACCHIE = [[0.62, 7, 0.5, 0], [1.35, 16, 0.3, 9], [3.1, 37, 0.2, 4]];
const roccioso = (a, z, passo) => { let s = 0.3 * liscio(0.12, 0.3, passo) * (rum(a * 29, z * 0.2 + 3, 29) - 0.5); for (const [f, g, k, o] of MACCHIE) { const w = k * liscio(0.42, 0.2, f * passo); if (w > 0) s += w * (rum(a * g, z * f + o, g) - 0.5); } return clamp(s * 2.7 + 0.5, 0, 1); }, orlo = (a) => 1 + 0.022 * (rum(a * 5, 1.5, 5) - 0.5) + 0.02 * (rum(a * 13, 7.7, 13) - 0.5) + 0.016 * (rum(a * 41, 3.1, 41) - 0.5);
// i due che salgono: quanto sono avanti, dove stanno (in larghezze della galleria), colore, grandezza, da che parte dell'orlo si fermano, quanta luce fanno sulla roccia.
// Arrivati all'uscita si fermano sull'orlo, uno di qua e uno di là, a guardare il cielo: `fin_` è la distanza, che prima è fissa e poi è quella dell'uscita.
// Sull'orlo però ci stanno da quando il buco, allargandosi, li raggiunge: da lì in poi si allargano con lui (`oltre`: il più grande dei due raggi, con il passaggio smussato). Se aspettassero di arrivarci davvero resterebbero fermi in mezzo al cielo, e poi scatterebbero di lato in sei fotogrammi
const oltre = (a, b, w) => Math.max(a, b) + Math.max(w - Math.abs(a - b), 0) ** 2 / (4 * w);
const DUE = [[2.3, -0.3, 0.2, '255,206,120', 34, -0.97, 0.5], [3.0, 0.34, 0.1, '214,228,255', 26, 0.97, 0.32]], fin_ = (av, q) => q - 0.22 * Math.log(1 + Math.exp((q - av) / 0.22));
const FUOCO = 620, LARGO = Math.hypot(CX, H - CY) + 12;
function galleria(x, d, luci, passo) {
  const E = FUOCO / d, p = new Path2D(), NM = 11, NG = NM; x.fillStyle = NERO; x.fillRect(0, 0, W, H);
  for (let m = 0; m < 2 ** NM; m++) {
    let l = NM; if (!m) l = 4; else { let z = m; while (!(z & 1) && l > 4) { z >>= 1; l--; } } const a = m / 2 ** NM, k = a * TAU, C = Math.cos(k), S = Math.sin(k), sb = mano(m, NG), rim = E * orlo(a), da = Math.max(2 ** l * PASSO / TAU, rim), fine = Math.min(C ? (C > 0 ? W - CX : CX) / Math.abs(C) : 1e9, S ? (S > 0 ? H - CY : CY) / Math.abs(S) : 1e9) + 14; if (da >= fine) continue; const L = [];
    for (let q = da; ; ) { const f = fitte(TAU * q), nuova = f.n === l ? f.g : 1, dist = FUOCO / q, e = Math.max(0, d - dist), roc = roccioso(a, e, passo); let T = (0.05 + 0.8 * roc * roc) * (0.10 + 0.95 * Math.exp(-e / 2.4)) + (0.12 + 0.3 * roc) * Math.exp(-e / 0.7) + 0.75 * Math.exp(-e / 0.035); for (const z of luci) T += z[3] * (0.1 + roc) * Math.exp(-(((dist - z[0]) / (0.34 * z[0] + 0.2)) ** 2)); L.push([CX + C * q - S * sb, CY + S * q + C * sb, Math.min(0.46, clamp(T, 0, 1) * 0.5) * f.w * nuova]); if (q >= fine) break; q = Math.min(fine, q + clamp(q * 0.06, 5, 24)); } solco(p, L);
  } x.fillStyle = `rgba(${AVORIO},0.92)`; x.fill(p);
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath(); for (let i = 0; i <= 240; i++) { const a = i / 240, q = E * orlo(a); x[i ? 'lineTo' : 'moveTo'](CX + Math.cos(a * TAU) * q, CY + Math.sin(a * TAU) * q); } x.closePath(); x.fill(); x.globalCompositeOperation = 'source-over';
}

// ------------------------------------------------------------------------------------------- la tavola da lontano
// La tavola rimpicciolita per bene: ogni copia è metà della precedente, e la luce si somma com'è davvero (i numeri dei colori no: righe bianche e righe nere a metà fanno un grigio chiaro, non un grigio medio). Così, quando i due si allontanano, il tratteggio diventa un tono pieno e le sagome restano
const LUCE = Float64Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4)), numero = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
function copie(c, quante = 5) {
  const L = [c]; while (L.length < quante) {
    const q = L[L.length - 1], w = q.width >> 1, h = q.height >> 1, A = q.getContext('2d').getImageData(0, 0, 2 * w, 2 * h).data, o = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = o.getContext('2d'), I = x.createImageData(w, h), B = I.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let a = 0; const s = [0, 0, 0], k = 4 * (j * w + i); for (const [m, n] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const z = 4 * ((2 * j + n) * 2 * w + 2 * i + m), b = A[z + 3]; a += b; for (let e = 0; e < 3; e++) s[e] += b * LUCE[A[z + e]]; } if (a > 0) for (let e = 0; e < 3; e++) B[k + e] = Math.round(numero(s[e] / a)); B[k + 3] = Math.round(a / 4); }
    x.putImageData(I, 0, 0); L.push(o);
  } return L;
}

// ------------------------------------------------------------------------------------------- la scena
// `otturatore(va)`: per quanti secondi ogni fotogramma raccoglie luce, se l'immagine si sposta di `va` pixel a fotogramma. Quando si corre, tre quarti di fotogramma. Quando si va piano, uno e mezzo: le righe dell'incisione sono fitte, in un fotogramma farebbero circa mezzo passo, e sembrerebbero tremare
const tela = (o = {}) => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d', o); x.imageSmoothingQuality = 'high'; return [c, x]; }, POSA = 0.75 / 30, otturatore = (va) => lerp(1.5, 0.75, liscio(8, 24, va)) / 30;
const dante = () => {
  const st = { f: null }, base = caduta((t, K) => st.f(t, K), { alto: ALTO })(); let dore, poggio, dori, poggi, fin, X, som, Y, una, Z, largo1, V, cop, fermi = {}; const ORLO = 72;
  // la tavola: z quanto è grande (1: come all'inizio), X e Y dove cade il punto del mare sotto ai due
  // q: quanto del mare e degli scogli se n'è già andato. Resta il poggio con i due, in piedi sull'orlo della Terra, e gira con lei
  const tavola = (x, z, px, py, a, q = 0, giro = 0) => { if (a <= 0.004) return; const s = 0.7 * z, C = Math.cos(giro) * s, S = Math.sin(giro) * s; x.save(); x.transform(C, S, -S, C, px, py); for (const [P, f] of q > 0 ? [[poggi, a], [dori, a * (1 - q)]] : [[dori, a]]) {
      if (f <= 0.004) continue; const v = clamp(Math.log2(0.85 / z), 0, P.length - 1), i = Math.floor(v), k = v - i, posa = (l, o) => { const im = P[l], m = 2 ** l; x.globalAlpha = o; x.drawImage(im, -1087, -922, im.width * m, im.height * m); }; posa(i, k > 0 ? f * (1 - k) / (1 - f * k) : f); if (k > 0) posa(i + 1, f * k);      // fra una copia e l'altra si sfuma
    } x.restore(); };
  // dove sta la Terra: finché ci si allontana comanda l'uscita, che all'inizio è sulla riga del mare; poi il centro; quando risalgono, loro
  const posto = (p, t) => { const R = p.R(t), q = dolce(Math.log(20000 / R) / Math.log(20000 / 410)), giro = p.giro(t), s = p.strada(t); let cx = CX, cy = 830; if (t < 4.25) { cx = lerp(600, CX, q); cy = lerp(MARE, 420, q) + R; } else if (s > 1) { const [u, v] = dove(s); cx = CX - u * R; cy = 830 + v * R + 130 * liscio(12.3, 13.9, t) * (1 - liscio(p.sembra + 0.1, p.sembra + 1.5, t)); } return { R, giro: giro >= TAU - 1e-6 ? 0 : giro, cx, cy, s }; };
  function terra(x, p, t, dis, orlo = 0) {      // un istante; `dis`: i disegni già fatti per questo fotogramma
    const g = posto(p, t), k = g.R / dis.R, C = Math.cos(g.giro), S = Math.sin(g.giro), metti = (q, colore) => { x.fillStyle = NERO; x.fill(q.nero); x.fillStyle = colore || `rgba(${AVORIO},0.86)`; x.fill(q.righe); }; x.save(); x.setTransform(C * k, S * k, -S * k, C * k, g.cx + orlo, g.cy + orlo);
    if (dis.falce) metti(dis.falce); x.beginPath(); x.arc(0, 0, dis.R, 0, TAU); x.fillStyle = NERO; x.fill(); x.fillStyle = `rgba(${AVORIO},0.86)`; x.fill(dis.roccia); x.beginPath(); x.arc(0, 0, dis.R, 0, TAU); x.strokeStyle = `rgba(${AVORIO},0.95)`; x.lineWidth = 2.6; x.stroke(); if (dis.imbuto) metti(dis.imbuto); metti(dis.tana);
    if (dis.monte) for (const q of dis.monte) metti(q);
    const sc = liscio(p.scende0, p.scende0 + 0.4, t); if (sc > 0) {      // la strada già fatta, un filo d'oro, e i due lumi
      const R = dis.R, M = (q) => { const [u, v] = dove(q); return [u * R, -v * R]; }, N = 220, a = sc * (1 - liscio(p.sembra + 0.5, p.sembra + 1.2, t)); x.lineJoin = x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= N; i++) { const q = M(g.s * i / N); x[i ? 'lineTo' : 'moveTo'](...q); } for (const [l, b] of [[7, 0.12], [2.4, 0.75]]) { x.globalAlpha = a * b; x.lineWidth = l; x.strokeStyle = 'rgb(232,196,106)'; x.stroke(); } x.globalAlpha = 1;
      if (dis.pesi !== null) pesi(x, R, t - p.basso + 0.5); if (dis.cart > 0) cartiglio(x, R, dis.cart, (i) => dolce((t - p.basso + 0.05 - i * 0.027) / 0.25), Math.PI);
      const mezzo = lerp(12, 17, liscio(p.basso + 0.7, p.basso + 1.5, t) * (1 - liscio(p.quella + 0.2, p.quella + 1.2, t))) / R, qui = g.s < 1 ? g.s * STRADA.lunga : STRADA.lunga + g.s - 1, [a1, a2] = [qui + mezzo, qui - mezzo].map((z) => (z < STRADA.lunga ? z / STRADA.lunga : 1 + z - STRADA.lunga)), f = sc * (1 - liscio(p.sembra + 0.95, p.sembra + 1.55, t));      // Virgilio davanti e Dante dietro, a 24 pixel lungo la strada; al centro restano uno di qua e uno di là, e girano col quadro
      for (const [q, c, r] of [[a1, '206,222,255', 22], [a2, '255,196,96', 24]]) { const [u, v] = M(q); lume(x, 0.95 * f, u, v, r, c); lume(x, 0.3 * f, u, v, r * 3.1, c); }
    } x.restore();
  }
  // i due sul poggio, sopra la bocca della galleria: rimpiccioliscono con la Terra, e spariscono quando sono alti venti pixel
  const sopra = (x, p, s) => { const g = posto(p, s), z = g.R / 20000, q = liscio(0.93, 0.5, z), r = g.R - 50 * z * q; tavola(x, z, g.cx + Math.sin(g.giro) * r, g.cy - Math.cos(g.giro) * r, liscio(0.045, 0.12, z), q, g.giro); };      // il piede del poggio sfuma nel nero: senza il mare intorno va messo un poco più giù, se no resta sospeso sopra il bordo
  // la Terra che corre: un disegno solo, con un margine attorno, posato in tante pose (ogni posa è lo stesso disegno girato, ingrandito e spostato)
  const corsa = (n, t, p, dis, posa) => {
    const M = (s) => { const g = posto(p, s), k = g.R, C = Math.cos(g.giro) * k, S = Math.sin(g.giro) * k; return [C, S, -S, C, g.cx, g.cy]; }, tm = t - posa / 2, [a, b, , , e, f] = M(tm), D2 = a * a + b * b; V.setTransform(1, 0, 0, 1, 0, 0); V.globalAlpha = 1; V.clearRect(0, 0, largo1.width, largo1.height); terra(V, p, tm, dis, ORLO);
    Y.clearRect(0, 0, W, H); Y.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { Y.globalAlpha = quota(i, n); const [A, B, , , E, F] = M(t - posa * i / (n - 1)), c = (A * a + B * b) / D2, s = (B * a - A * b) / D2; Y.setTransform(c, s, -s, c, E - c * e + s * f, F - s * e - c * f); Y.drawImage(largo1, -ORLO, -ORLO); } Y.setTransform(1, 0, 0, 1, 0, 0); Y.globalAlpha = 1;
  };
  const medie = (n, t, f, posa = POSA) => { Y.clearRect(0, 0, W, H); Y.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { Z.setTransform(1, 0, 0, 1, 0, 0); Z.globalAlpha = 1; Z.globalCompositeOperation = 'source-over'; Z.clearRect(0, 0, W, H); f(Z, t - posa * (n > 1 ? i / (n - 1) : 0)); Y.globalAlpha = quota(i, n); Y.drawImage(una, 0, 0); } Y.globalAlpha = 1; X.drawImage(som, 0, 0); };
  // dopo il rimbalzo il cielo si muove anche senza girare la testa: il cerchio si allarga, e poi le stelle si stringono a mano a mano che si rallenta. Di quanti pixel, fra la prima posa e l'ultima
  const allarga = (p, t) => {
    if (t < p.volta || t - POSA >= p.fuori) return 0; const v = st.v, r1 = p.dopo(t), r0 = p.dopo(Math.max(p.volta, t - POSA)), bordo = (r) => (r <= 1 ? 0 : v.bordi(r)[r > 1.5 ? 1 : 0]), px = (a) => Math.tan(a / 2) / K0, R1 = px(bordo(r1)); if (r0 <= 1.0005) return R1;
    let m = R1 < 1120 ? R1 - px(bordo(r0)) : 0; for (const q of [300, 600, 900]) { if (q > R1 * 0.85) break; const f = v.giro(r1, 2 * Math.atan(q * K0), true, 2); let a = 0, b = bordo(r0); for (let i = 0; i < 30; i++) { const c = (a + b) / 2; v.giro(r0, c, true, 2) < f ? (a = c) : (b = c); } m = Math.max(m, Math.abs(q - px(a))); } return m;      // la stessa stella, un attimo prima: a che distanza dal centro stava
  };
  // quando il cerchio si allarga, fra una posa e l'altra il suo anello più esterno, sottile, fa una riga per ogni posa, come i solchi di un disco. La stessa immagine un soffio più larga e un soffio più stretta riempie i vuoti: di quanto, in proporzione
  const passetto = (p, t, breve, n) => {
    if (t < p.volta || t - POSA >= p.fuori || n < 2) return 0; const v = st.v, bordo = (r) => (r <= 1 ? 0 : v.bordi(r)[r > 1.5 ? 1 : 0]), px = (a) => Math.tan(a / 2) / K0, R1 = px(bordo(p.dopo(t))), R0 = px(bordo(p.dopo(Math.max(p.volta, t - breve))));
    return (R1 < 1120 ? (R1 - R0) / Math.max(R1, 1) : allarga(p, t) * breve / POSA / 900) / (n - 1) / 3;
  };
  return {
    senzaRincorsa: true,
    prepara: async (K) => {
      [fin, X] = tela({ alpha: false, colorType: 'float16' }); [som, Y] = tela({ colorType: 'float16' }); [una, Z] = tela(); largo1 = Object.assign(document.createElement('canvas'), { width: W + 2 * ORLO, height: H + 2 * ORLO }); V = largo1.getContext('2d'); if (K.soloTesti) return base.prepara(K);
      const [eq, im, font] = await Promise.all([orienta(), (async () => { const i = new Image(); i.src = FOTO + 'dante-dore.webp'; await i.decode(); return i; })(), new FontFace('Garamond di Dante', `url(${FOTO}EBGaramond-dante.ttf)`, { style: 'italic', weight: '500' }).load()]); document.fonts.add(font);
      dore = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }); { const x = dore.getContext('2d'), w = im.width, h = im.height; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'destination-in'; for (const [a, b, c, d] of [[0, 0, 215, 0], [w, 0, w - 265, 0], [0, h, 0, h - 480]]) { const g = x.createLinearGradient(a, b, c, d); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(0,0,0,${dolce(i / 10)})`); x.fillStyle = g; x.fillRect(0, 0, w, h); } }      // i bordi della carta sfumano: quando ci si allontana non si vede un foglio
      poggio = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }); { const x = poggio.getContext('2d'); x.drawImage(dore, 0, 0); x.globalCompositeOperation = 'destination-in'; for (const [a, b, c, d] of [[790, 0, 930, 0], [1830, 0, 1470, 0], [0, 950, 0, 790]]) { const g = x.createLinearGradient(a, b, c, d); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(0,0,0,${dolce(i / 10)})`); x.fillStyle = g; x.fillRect(0, 0, im.width, im.height); } } dori = copie(dore); poggi = copie(poggio);
      await base.prepara(K); st.v = await import('/kosmico/js/cadutadati.js'); st.f = stato(st.v); stellato(K.app.inizio.s.cad, await catalogo(eq)); const p = tempi(K); p.scende0 = K.quando('sono scesi') - 0.45;
    },
    disegna: (K, t, dt) => {
      if (K.soloTesti) return fin; const p = tempi(K), D = p.D; st.f(t, K);
      if (K.posa) {      // la copertina: il cielo e la tavola, grandi quanto servono, un poco più in basso per far posto al titolo
        const g = base.disegna(K, t, dt), f = g.width / W; if (!cop || cop.width !== g.width) cop = Object.assign(document.createElement('canvas'), { width: g.width, height: g.height }); const x = cop.getContext('2d', { alpha: false }); x.imageSmoothingQuality = 'high'; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(g, 0, 0); x.setTransform(f, 0, 0, f, 0, f * K.posa.giu * H); tavola(x, 1, 600, MARE, 1); return cop;
      }
      // il cielo: dove sta fermo si disegna una volta sola (e di nuovo se cambia la misura: la fabbrica scalda la scena in formato francobollo, e quel cielo lì è una macchia)
      const zona = t <= p.invece - 0.35 || t >= Math.max(p.alza[1], p.fuori) + 0.05 ? 'rupe' : t > p.invece - 0.35 && t < p.china[0] ? 'tana' : null, [az1, al1] = p.guarda(t), [az0, al0] = zona ? [az1, al1] : p.guarda(t - POSA), vola = Math.hypot(al1 - al0, (az1 - az0) * Math.cos(al1 * DEG)) * 29 + allarga(p, t), breve = POSA * Math.min(1, 28 / Math.max(vola, 1)), n = vola < 0.25 ? 1 : clamp(1 + Math.ceil(Math.min(vola, 28) / 1.5), 2, 20);      // una posa ogni pixel e mezzo: con meno, ogni stella diventa una fila di puntini. Dove si corre di più la posa si accorcia
     
      X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; if (!zona) { if (n === 1) X.drawImage(base.disegna(K, t, dt), 0, 0, W, H); else { X.fillStyle = '#000'; X.fillRect(0, 0, W, H); X.globalCompositeOperation = 'lighter'; const mez = passetto(p, t, breve, n); for (let i = 0; i < n; i++) { const z = base.disegna(K, t - breve * i / (n - 1), 1 / 300); if (!mez) { X.globalAlpha = quota(i, n); X.drawImage(z, 0, 0, W, H); } else for (let j = 0; j < 3; j++) { const k = 1 + (1 - j) * mez; X.globalAlpha = quota(3 * i + j, 3 * n); X.drawImage(z, CX * (1 - k), CY * (1 - k), W * k, H * k); } } X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; } }
      else { const px = K.app.R.canvas.width; if (!fermi[zona] || fermi[zona].px !== px) { const [c, x] = tela({ alpha: false, colorType: 'float16' }); x.drawImage(base.disegna(K, zona === 'rupe' ? 0 : p.invece + 1, 1 / 30), 0, 0, W, H); fermi[zona] = Object.assign(c, { px }); } X.drawImage(fermi[zona], 0, 0); if (zona === 'rupe' && t < p.invece) { const b = 0.45 * liscio(2.2, 4.6, t); if (b > 0) { X.globalAlpha = b; X.fillStyle = '#02030a'; X.fillRect(0, 0, W, H); X.globalAlpha = 1; } } }
      if (t > p.alza[0]) {      // la rupe torna su dal basso mentre si abbassa lo sguardo
        const y = (s) => CY + giu(p.guarda(s)[1]), z = (s) => p.R(s - D) / 20000, va = Math.abs(y(t) - y(t - 1 / 30)), posa = otturatore(va), m = clamp(Math.ceil(va * posa * 30 / 0.9), 1, 40); if (y(t) < H + 640) medie(m, t, (x, s) => tavola(x, z(s), 600, y(s), 1), posa); return fin;
      }
      if (t < p.invece - 0.35) {
        const g = posto(p, t), g0 = posto(p, t - 1 / 30), zo = g.R / 20000, va = Math.max(Math.abs(Math.log(g.R / g0.R)) * 1000, Math.abs(g.giro - g0.giro) % TAU * Math.min(g.R, 980)), posa = otturatore(va), m = clamp(Math.ceil(va * posa * 30 / 1.1), 1, 40); let dis = null;
        if (t > 4 || zo < 0.985) {
          const tm = m > 1 ? t - posa / 2 : t, c = posto(p, tm), C = Math.cos(c.giro), S = Math.sin(c.giro), vx = CX - c.cx, vy = H / 2 - c.cy, mx = C * vx + S * vy, my = -S * vx + C * vy, mr = Math.hypot(W, H) / 2 * (m > 1 ? 1.09 : 1.02) + 30, R = c.R, v = t > p.scende0 ? dove(c.s) : null, lu = v ? liscio(p.scende0, p.scende0 + 0.6, t) * (1 - liscio(p.sembra + 0.8, p.sembra + 1.5, t)) : 0;
          const giuH = R < 2600; dis = { R, roccia: roccia(R, mx, my, mr, lu > 0 ? [[v[0], v[1], 0.34 * lu]] : []), imbuto: giuH ? imbuto(R) : null, falce: giuH ? falce(R) : null, monte: t > 3.7 ? monte(R) : null, tana: galleriaPiana(R, R > 3000 ? Math.max(0, c.s - 1 - 1500 / R) : 0, R > 3000 ? Math.min(1, Math.max(c.s, 1) - 1 + 1500 / R) : 1), cart: liscio(p.basso - 0.15, p.basso + 0.35, t) * (1 - liscio(p.quella - 0.5, p.quella + 0.15, t)), pesi: t > p.basso - 0.5 && t < p.girano + 1.2 ? 1 : null };
          if (R > 3000 && c.s <= 1) dis.tana = galleriaPiana(R, Math.max(0, 1 - 2100 / R), 1, TANA * Math.pow(3000 / R, 0.6) * 0.62); else if (c.s <= 1) dis.tana = galleriaPiana(R, 0, 1, TANA * (1 - 0.38 * liscio(1000, 3000, R)));
        }
        if (dis && zo < 0.48 && m > 6) { corsa(m, t, p, dis, posa); X.drawImage(som, 0, 0); } else if (dis) medie(m, t, (x, s) => terra(x, p, s, dis), posa);
        // i due hanno una posa tutta loro, lunga al massimo due pixel: chi guarda li segue con gli occhi, e con la scia della roccia il tratteggio si disferebbe in ondine
        if (t < 4) { const capo = (s) => { const q = posto(p, s), z = q.R / 20000, a = Math.sin(q.giro), b = Math.cos(q.giro), x = q.cx + a * q.R, y = q.cy - b * q.R; return [x, y, x + a * 560 * z, y - b * 560 * z]; }, A = capo(t), B = capo(t - 1 / 30), vf = Math.max(Math.hypot(A[0] - B[0], A[1] - B[1]), Math.hypot(A[2] - B[2], A[3] - B[3])), pf = Math.min(otturatore(vf), 2 / Math.max(vf, 0.01) / 30); medie(clamp(Math.ceil(vf * pf * 30 / 0.7), 1, 4), t, (x, s) => sopra(x, p, s), pf); }
        const monti = fra(t, 6, 6.4, 8.1, 8.6); macchia(X, 0.62 * liscio(2.6, 4, t), 385, 283, 420, 66); macchia(X, (0.32 + 0.3 * Math.max(liscio(3.3, 2.9, t), monti)) * liscio(1.9, 2.3, t) * (1 - liscio(p.invece - 0.9, p.invece - 0.5, t)), CX, 1422, 430, 92 + 34 * monti); return fin;      // dietro alla riga in alto e ai sottotitoli un'ombra morbida: le righe dell'incisione non si confondono con le lettere
      }
      // da lontano, a chi viene dal buio, il cielo sembra più chiaro: più verso il basso che in alto, e con le stelle più accese. Avvicinandosi torna com'è
      const d = (s) => p.sale(s - p.rotondo), passo = (d(t - 1 / 30) - d(t + 1 / 30)) / 2, blu = liscio(1, 12, d(t)); if (blu > 0.003 && t < p.cade) { const r = Math.min(600, FUOCO / d(t)), v = X.createLinearGradient(0, CY - r, 0, CY + r); v.addColorStop(0, 'rgb(5,8,22)'); v.addColorStop(1, 'rgb(17,27,55)'); X.globalCompositeOperation = 'lighter'; X.globalAlpha = blu; X.drawImage(fermi[zona], 0, 0); X.fillStyle = v; X.fillRect(0, 0, W, H); X.globalAlpha = 0.8 * blu; X.drawImage(fermi[zona], 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; } if (t < p.cade && FUOCO / d(t) < LARGO * 1.12) { const m = clamp(Math.ceil(Math.abs(FUOCO / d(t) - FUOCO / d(t - POSA)) / 1.2), 2, 18), nasce = liscio(p.invece - 0.35, p.invece + 0.35, t); medie(m, t, (x, s) => { const q = d(s), L = DUE.map(([av, , , , , , g]) => [fin_(av, q), 0, 0, g * lerp(0.3, 1, liscio(0, 0.6, q - av))]); galleria(x, q, L, passo); if (nasce < 1) { x.globalAlpha = 1 - nasce; x.fillStyle = NERO; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } for (const [av, a0, b0, c, r0, a1] of DUE) { const z = fin_(av, q), e = liscio(9.5, 3.2, q), b = b0 + Math.sin(s * 5 + a0 * 9) * 0.02 * (1 - e), g = lerp(Math.atan2(b, Math.abs(a0)), Math.atan2(0.25, Math.abs(a1)), e), l = oltre(Math.hypot(a0, b) * FUOCO / av, Math.hypot(a1, 0.25) * FUOCO / q, 16), u = CX + Math.sign(a1) * Math.cos(g) * l, v = CY + Math.sin(g) * l, r = r0 * clamp(av / z, 1, 1.7); lume(x, 0.9 * nasce, u, v, r, c); lume(x, 0.28 * nasce, u, v, r * 3.4, c); } }); macchia(X, 0.6 * nasce * (1 - liscio(0.82, 1.06, FUOCO / d(t) / (CY - 283))), 385, 283, 420, 66); }
      return fin;
    },
  };
};

export const DANTE = [
  { id: 'dante', giro: true, rubrica: 'Buchi bianchi', nota: 'un’idea, per ora senza prove', titolo: 'Come si esce|dall’Inferno', titoloFine: 3.3, colonna: 'dante', invito: ['Il film è nell’app', 'kosmico.app', 'È gratis: il link è nel profilo'], invitoDa: 'Per ora',
    voci: [{ k: 'dante4', taglia: [6.3, 7.69], dopo: 0.7 }, { k: 'dante1', dopo: 0.79 }, { k: 'dante2', dopo: 0.91 }, { k: 'dante3', dopo: 0.65 }, { k: 'dante4', taglia: [0, 6.3] }], oro: ['testa in giù', 'buco rotondo', 'Rovelli', 'cerchio di stelle', 'a riveder le stelle'],
    grandi: [{ a: 'per raccontare', testo: '«Buchi bianchi»', sotto: 'il libro di Carlo Rovelli, 2023', dura: 2.6, px: 92, y: 470 }], velo: 0.5, spegni: [[431, 394, 20]],
    scena: dante },
];
