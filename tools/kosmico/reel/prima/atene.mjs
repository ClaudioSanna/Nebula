// La «Scuola di Atene» di Raffaello, tre volte. È la stanza delle idee antiche: sta sempre al buio, e la luce (calda, come di fuoco) si accende solo dove la voce indica. Le figure dipinte non si muovono mai: si muovono la luce e la camera.
// 89,5–110,2 s · `atene`: l'affresco intero; un orlo di brace lo attraversa e lo consuma; dalle braci torna, identico; la luce va su Socrate, su Platone, sugli amici, sulla città; poi si vola dentro la pittura fino al suo cielo.
// 154,9–165,9 s · `eraclito`: Eraclito scrive; dalla penna esce una riga di lettere d'oro che si chiude in un cerchio, e la prima lettera tocca l'ultima.
// 196,8–208,6 s · `pitagora`: dalla lira di Apollo scende una corda fino a Pitagora, e suona: intera, a metà (l'ottava), a due terzi (la quinta).
// Le misure sulla pittura sono in pixel di una copia larga 1920 della fotografia (u = 963, v = 804 è il punto di fuga, fra Platone e Aristotele).
import { nota, lume, alone, pista, fra, lerp, clamp, liscio, morbido, mulberry32, TAU, W, H } from './base.mjs';
const FOTO = '/tools/kosmico/reel/foto/', SFX = 963, SFY = 804;

// ------------------------------------------------------------------------------------------- il motore: una tela sua, con la fotografia come tessera
const TESTA = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 esce;
uniform vec2 uAmb, uSolo; uniform vec4 uLuci[8]; uniform float uForza[8], uAlto;
const vec3 FUOCO = vec3(1.0, 0.79, 0.545), NOTTE = vec3(0.42, 0.5, 0.86);
// la luce in un punto della pittura: un velo freddo dappertutto, e le macchie calde
vec3 luce(vec2 u) { float s = 0.0; for (int i = 0; i < 8; i++) { if (uForza[i] <= 0.0) continue; vec2 d = (u - uLuci[i].xy) / uLuci[i].zw; float q = dot(d, d); s += uForza[i] * exp(-q * (0.55 + 0.25 * q)); } return NOTTE * uAmb.x + FUOCO * s; }
vec3 pitta(vec3 c) { float g = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(vec3(g), c, 1.12); return c * mix(0.72, 1.06, smoothstep(0.0, 0.45, g)); }      // un poco più di corpo: i grigi della fotografia, alla luce del fuoco, sono più profondi
float dado(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void fine(vec3 c) { vec2 p = vec2(gl_FragCoord.x / 1920.0, gl_FragCoord.y / 1080.0) * 2.0 - 1.0; vec2 k = pow(abs(p), vec2(2.2)); float v = smoothstep(1.32, 0.42, pow(k.x + k.y, 1.0 / 2.2)); c *= mix(1.0, v, uAmb.y); c = c / (1.0 + max(c - 0.55, 0.0) * 0.9); c = clamp(c, 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); esce = vec4(c + (dado(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); }      // l'ultimo termine (sempre uguale) toglie i gradini dalle ombre
`;
// l'affresco guardato di fronte: la foto intera, e sopra fino a due dettagli più nitidi; l'incendio e il ritorno
const PITTURA = TESTA + `
uniform sampler2D uT0, uT1, uT2, uN; uniform vec4 uR0, uR1, uR2; uniform vec3 uInq; uniform vec2 uMoto; uniform int uPose; uniform vec3 uArso; uniform float uTorna, uBrace, uQui;
vec3 dett(sampler2D T, vec4 r, vec2 u, vec3 c, float lod) { vec2 q = (u - r.xy) / r.zw; vec2 b = min(q, 1.0 - q) * r.zw / 9.0; float a = clamp(min(b.x, b.y), 0.0, 1.0); return a > 0.0 ? mix(c, textureLod(T, q, lod).rgb, a * a * (3.0 - 2.0 * a)) : c; }
void main() {
  vec2 px = vec2(gl_FragCoord.x, 1080.0 - gl_FragCoord.y), u0 = uInq.xy + (px - vec2(960.0, 540.0)) / uInq.z; vec3 somma = vec3(0.0); float lod = max(0.0, log2(uR0.w / uInq.z) - 0.25);
  for (int i = 0; i < uPose; i++) { vec2 u = u0 + uMoto * ((float(i) + 0.5) / float(uPose) - 0.5); vec3 l = luce(u); if (max(l.r, max(l.g, l.b)) < 0.0012 && uArso.x < -0.5) continue; vec2 q = (u - uR0.xy) / uR0.z * vec2(1.0, 2880.0 / 1680.0); vec3 c = textureLod(uT0, q, lod).rgb; if (uR1.z > 0.0) c = dett(uT1, uR1, u, c, 0.0); if (uR2.z > 0.0) c = dett(uT2, uR2, u, c, 0.0); somma += pitta(c) * l; }
  vec3 c = somma / float(uPose);
  if (uArso.x > -0.5) {
    vec2 n = u0 / 1000.0; vec4 A = texture(uN, n * vec2(0.62, 0.5) + 0.13), B = texture(uN, n * vec2(1.9, 1.7) + 0.4), C = texture(uN, n * 5.3); float forma = clamp((px.x / 1920.0 - 0.5) * 2.0, -1.0, 1.0);
    float h = (1290.0 - u0.y) / 1080.0 + 0.4 * (A.x - 0.5) + 0.15 * (B.y - 0.5) + 0.035 * (C.z - 0.5), d = uArso.x - h;      // d > 0: il fuoco è già passato di qui
    float nero = smoothstep(-0.028, 0.004, d + 0.02 * (B.z - 0.5)), orlo = exp(-pow(d / 0.0052, 2.0)), alone = d < 0.0 ? exp(d / 0.045) : exp(-d / 0.02), E = 0.5 * (texture(uN, mat2(0.83, 0.56, -0.56, 0.83) * n * 5.7).x + texture(uN, mat2(0.36, -0.93, 0.93, 0.36) * n * 7.9 + 0.3).y), G = 0.5 * (texture(uN, mat2(0.6, 0.8, -0.8, 0.6) * n * 2.3).z + texture(uN, mat2(0.97, -0.26, 0.26, 0.97) * n * 3.1 + 0.6).w), grana = smoothstep(0.4, 0.66, E) * (0.3 + 0.7 * smoothstep(0.35, 0.7, B.w)), covo = smoothstep(0.545, 0.68, E) * smoothstep(0.46, 0.62, G);      // le braci: due disegni girati e sovrapposti, così non si ripetono a scacchiera
    float dentro = smoothstep(1.0, 0.78, abs(forma));      // ai lati, dove la pittura è già al buio, il fuoco è più basso
    vec3 fuoco = vec3(1.0, 0.6, 0.2) * orlo * 1.15 + vec3(1.0, 0.36, 0.07) * alone * 0.3 * (0.6 + 0.8 * B.z) + (d > 0.0 ? vec3(1.0, 0.27, 0.05) * (0.7 * grana * exp(-d / 0.034) + 1.0 * covo * exp(-d / 0.36)) : vec3(0.0));
    vec3 brucia = c * (1.0 - nero) * mix(vec3(1.0), vec3(1.0, 0.72, 0.45), smoothstep(-0.06, 0.0, d)) + c * nero * 0.007 * uBrace + fuoco * uArso.y * mix(0.25, 1.0, dentro);
    // il ritorno: comincia dove le braci hanno resistito di più, si allarga a chiazze, si salda
    float s = uTorna - (1.0 - (0.62 * smoothstep(0.32, 0.72, B.x + 0.22 * (A.z - 0.5)) + 0.38 * smoothstep(0.3, 0.7, A.y))) - 0.1 * (C.y - 0.5), ri = smoothstep(0.0, 0.16, s), bordo = exp(-pow((s - 0.015) / 0.028, 2.0));
    c = mix(brucia, c, ri) + vec3(1.0, 0.34, 0.07) * bordo * grana * 0.42 * uArso.z * mix(0.2, 1.0, dentro);
  }
  fine(c);
}`;
// il volo: la stessa pittura stesa su una stanza vera. Ogni cosa sta alla sua distanza (1 = la facciata dei pilastri): vicine le figure in basso e l'arco dipinto, poi Platone, Aristotele e gli altri, poi la prima volta, la cupola, la seconda volta, la parete con l'ultimo arco, e il cielo. Vista dal posto del pittore è identica alla pittura; muovendosi, si apre.
const VOLO = TESTA + `
uniform sampler2D uT0, uFondo, uMasc, uCielo; uniform vec3 uC[14]; uniform vec3 uG[14]; uniform int uPose; uniform vec3 uSera; uniform float uVicino, uSpec;
const float F = 300.0, Z1 = 1.0, Z2 = 1.54, Z3 = 2.13, Z4 = 2.91, ZA = 3.2, ZC = 3.5, SU = 1.37, GIU = -0.62;
vec2 su(vec3 P) { return vec2(963.0, 804.0) + F * vec2(P.x, -P.y) / P.z; }
vec2 qd(vec2 u) { return (u - vec2(0.0, 190.0)) / vec2(1920.0, 1120.0); }
bool dentro(vec2 p) { return p.y > GIU && abs(p.x) < 1.0 && (p.y < SU || length(p - vec2(0.0, SU)) < 1.0); }
// la parete in fondo è più larga di quanto se ne veda dal posto del pittore: il resto lì è coperto dalla volta e dai pilastri, che stanno davanti. Avanzando si scopre, e si continua con quello che c'è: il cielo della lunetta e il cornicione allo specchio, e sotto il muro liscio (se no restano un filo nero della volta appeso in aria e mezzo pilastro sul muro). Lo specchio entra piano mentre la camera parte (uSpec): da fermo si vede la pittura com'è
vec2 parete(vec2 u) {
  const vec2 B = vec2(963.0, 625.0); vec2 d = u - B; float x = abs(d.x);
  if (d.y < 0.0) { float l = max(length(d), 1e-3), e = -49.7 * d.y / l, r = sqrt(e * e + 10074.0) - e; return l > r ? B + d * abs(2.0 * r - l) / l : u; }
  if (x > 100.4) { float m = d.y < 39.0 ? 200.8 - x : 100.4 - abs(mod(x - 88.2, 24.4) - 12.2); u.x = B.x + sign(d.x) * m; }
  return u;
}
vec3 tinta(vec2 q) { vec4 m = texture(uMasc, q); return mix(texture(uFondo, q).rgb, texture(uT0, q).rgb, uVicino * (1.0 - max(m.r, m.g))); }
vec3 stanza(vec3 C, vec3 d) {
  float t; vec3 P;
  if (C.z < Z1) { t = Z1 - C.z; P = C + d * t; if (!dentro(P.xy)) { if (P.y < GIU) { t = (GIU - C.y) / d.y; P = C + d * t; } return P; } }
  float tw = d.x > 0.0 ? (1.0 - C.x) / d.x : d.x < 0.0 ? (-1.0 - C.x) / d.x : 1e6; vec3 Q = C + d * tw; float tf = d.y < 0.0 ? (GIU - C.y) / d.y : 1e6;
  if (Q.y > SU) { vec2 o = C.xy - vec2(0.0, SU); float a = dot(d.xy, d.xy), b = dot(o, d.xy), c = dot(o, o) - 1.0; tw = (-b + sqrt(max(b * b - a * c, 0.0))) / a; }
  t = min(tw, tf); P = C + d * t; if (P.z < Z2 || (tf < tw && P.z < ZA)) return P;
  if (C.z < Z3) { P = C + d * (Z3 - C.z); if (!dentro(P.xy)) return P; P = C + d * t; if (P.z < Z4) return P; } else if (P.z < Z4) return P;
  if (C.z < ZA) { P = C + d * (ZA - C.z); vec2 u = su(P); if (texture(uMasc, qd(u)).b < 0.5) return P; }
  return C + d * (ZC - C.z);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, 1080.0 - gl_FragCoord.y) - vec2(960.0, 540.0); vec3 somma = vec3(0.0);
  for (int i = 0; i < uPose; i++) {
    vec3 C = uC[i], d = vec3((uG[i].x + px.x / uG[i].z - 963.0) / F, -(uG[i].y + px.y / uG[i].z - 804.0) / F, 1.0), P = stanza(C, d); vec2 u = su(P), v = abs(P.z - ZA) < 1e-4 ? parete(u) : u; vec3 c, l = mix(luce(u), luce(v), uSpec);
    if (P.z > ZC - 0.01) { vec2 q = (vec2(u.x, u.y) - vec2(815.0, 650.0)) / vec2(300.0, 240.0); c = textureLod(uCielo, clamp(q, 0.002, 0.998), 0.0).rgb; c = pitta(mix(c, c * c * 1.35, uSolo.x)) * mix(l, uSera, uSolo.x); float g = dot(c, vec3(0.33)); c = mix(c, vec3(0.14, 0.24, 0.62) * g * 1.7, uSolo.y); }
    else { float vic = smoothstep(0.1, 0.5, length(P - C)); c = pitta(mix(tinta(qd(u)), tinta(qd(v)), uSpec)) * l * vic; }
    for (int k = 1; k >= 0; k--) { float z = k == 1 ? 0.88 : 0.6, t = z - C.z; if (t <= 0.02) continue; vec2 w = su(C + d * t), q = qd(w); if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) { if (k == 0) c *= 1.0 - smoothstep(0.05, 0.3, t); continue; } vec4 m = texture(uMasc, q); float a = (k == 1 ? m.g : m.r) * smoothstep(0.03, 0.34, t); if (a > 0.0) c = mix(c, pitta(texture(uT0, q).rgb) * luce(w), a); }
    somma += c;
  }
  fine(somma / float(uPose));
}`;
// la corda: una linea di luce verticale. Quando suona, si vede il fuso di tutte le posizioni per cui passa (linee sottili, più fitte ai bordi, dove la corda rallenta) e, più accesa, la corda di quell'istante
const CORDA = `#version 300 es
precision highp float; out vec4 esce; uniform vec4 uTratto; uniform vec3 uA, uFase, uVelo; uniform vec3 uDa, uAl; const float PI = 3.14159265;
void main() {
  float x = gl_FragCoord.x - uTratto.x, y = 1080.0 - gl_FragCoord.y, sposta = 0.0, fuso = 0.0, viva = smoothstep(uTratto.y - 2.0, uTratto.y + 60.0, y + 1.0) * smoothstep(uTratto.z + 2.0, uTratto.z - 60.0, y - 1.0);
  for (int i = 0; i < 3; i++) { float s = (y - uDa[i]) / (uAl[i] - uDa[i]); if (s <= 0.0 || s >= 1.0 || uA[i] < 0.3) continue; float A = uA[i] * sin(PI * s); sposta += A * cos(uFase[i]); if (abs(x) < A) { float n = 13.0, r = x / A, passo = A * PI / n * sqrt(max(1.0 - r * r, 0.0)), f = acos(clamp(r, -1.0, 1.0)) / PI * n, d = abs(f - floor(f + 0.5)) * passo, riga = exp(-pow(d / 1.25, 2.0)), piano = min(1.0, 2.2 / max(passo, 0.6)); fuso += uVelo[i] * smoothstep(1.0, 9.0, A) * (mix(riga, piano, smoothstep(7.0, 3.5, passo)) * (0.75 + 0.25 * r * r) + 0.16); } }
  float d = abs(x - sposta), l = exp(-pow(d / 2.1, 2.0)) * 0.95 + 0.2 * exp(-d / 7.0) + 0.07 * exp(-d / 34.0); vec3 c = (vec3(1.0, 0.84, 0.56) * l + vec3(1.0, 0.7, 0.36) * fuso * 0.42) * uTratto.w * viva; esce = vec4(c, 1.0);
}`;
let M = null; const LUCI = 8;
async function motore() {
  if (M) return M; const tela = Object.assign(document.createElement('canvas'), { width: W, height: H }), gl = tela.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true }); M = { tela, gl, T: {}, P: {} };
  const pezzo = (tipo, s) => { const o = gl.createShader(tipo); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('affresco: ' + gl.getShaderInfoLog(o)); return o; };
  for (const [n, f] of [['pittura', PITTURA], ['volo', VOLO], ['corda', CORDA]]) { const p = gl.createProgram(); gl.attachShader(p, pezzo(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }')); gl.attachShader(p, pezzo(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('affresco: ' + gl.getProgramInfoLog(p)); M.P[n] = { p, u: {} }; }
  gl.bindVertexArray(gl.createVertexArray());
  const tessera = (n, ripete) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, ripete ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, ripete ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, ripete ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); M.T[n] = t; };
  await Promise.all(['insieme', 'eraclito', 'apollo', 'pitagora', 'fondo', 'maschere', 'cielo'].map(async (n) => { const i = new Image(); i.src = `${FOTO}atene-${n}.webp`; await i.decode(); tessera(n); gl.texImage2D(gl.TEXTURE_2D, 0, n === 'maschere' ? gl.RGBA8 : gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); }));
  // il rumore dell'incendio: quattro disegni di macchie morbide, che si ripetono senza giunta
  const n = 512, D = new Float32Array(n * n * 4); for (let c = 0; c < 4; c++) { const r = mulberry32(71 + c); let forza = 0.5; for (let o = 0; o < 6; o++) { const g = 4 << o, V = Float32Array.from({ length: g * g }, r); for (let y = 0; y < n; y++) { const fy = y / n * g, iy = fy | 0, a = fy - iy, sy = a * a * (3 - 2 * a), r0 = iy * g, r1 = ((iy + 1) % g) * g; for (let x = 0; x < n; x++) { const fx = x / n * g, ix = fx | 0, b = fx - ix, sx = b * b * (3 - 2 * b), j = (ix + 1) % g; D[4 * (y * n + x) + c] += forza * lerp(lerp(V[r0 + ix], V[r0 + j], sx), lerp(V[r1 + ix], V[r1 + j], sx), sy); } } forza *= 0.5; } }
  tessera('rumore', true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n, n, 0, gl.RGBA, gl.FLOAT, D);
  const F = new FontFace('Garamond greco', `url(${FOTO}EBGaramond-greco.ttf)`); document.fonts.add(await F.load()); return M;
}
function dipingi(quale, V, T) {      // V: i valori (un numero, una lista, o { i: intero }); T: le tessere
  const { gl } = M, { p, u } = M.P[quale]; gl.useProgram(p); const dove = (n) => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)));
  Object.entries(T || {}).forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, M.T[t]); gl.uniform1i(dove(n), i); });
  for (const n in V) { const v = V[n], l = dove(n); if (typeof v === 'number') gl.uniform1f(l, v); else if (v.i !== undefined) gl.uniform1i(l, v.i); else if (v.di) gl[`uniform${v.di}fv`](l, v.v.flat()); else gl[`uniform${v.length}f`](l, ...v); }
  gl.drawArrays(gl.TRIANGLES, 0, 3); return M.tela;
}
const luci = (L) => { const l = L.filter((z) => z[4] > 0.0005).slice(0, LUCI); while (l.length < LUCI) l.push([0, 0, 1, 1, 0]); return { uLuci: { di: 4, v: l.map((z) => z.slice(0, 4)) }, uForza: { di: 1, v: l.map((z) => z[4]) } }; };
const INTERA = [0, 190, 1920, 1.5];
const affresco = (o) => dipingi('pittura', { uR0: INTERA, uR1: o.R1 || [0, 0, 0, 0], uR2: o.R2 || [0, 0, 0, 0], uInq: o.inq, uMoto: o.moto || [0, 0], uPose: { i: o.pose || 1 }, uAmb: [o.velo || 0, o.cornice === undefined ? 1 : o.cornice], uArso: o.arso || [-1, 0, 0], uTorna: o.torna || 0, uBrace: o.brace || 0, ...luci(o.luci) }, { uT0: 'insieme', uT1: o.T1 || 'insieme', uT2: o.T2 || 'insieme', uN: 'rumore' });
const corda = (o) => { const { gl } = M; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.enable(gl.SCISSOR_TEST); gl.scissor(o.x - 260, 0, 520, H); dipingi('corda', { uTratto: [o.x, o.da, o.a, o.luce], uA: o.A || [0, 0, 0], uFase: o.fase || [0, 0, 0], uVelo: o.velo || [1, 1, 1], uDa: o.Da || [0, 0, 0], uAl: o.Al || [1, 1, 1] }); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); return M.tela; };
const fiamma = (t, T0, P, j) => 1 + 0.02 * Math.sin(TAU * 2 * (t - T0) / P + j * 1.9) + 0.014 * Math.sin(TAU * 5 * (t - T0) / P + j * 3.1) + 0.009 * Math.sin(TAU * 9 * (t - T0) / P + j);      // il tremolio, minimo e lentissimo; torna uguale ogni P secondi

const atene = ({ m }) => {
  const SALE = m('ed era la') - 2.75, INC = m('grande incendio in'), FIN = m('finisce e riparte.'), DOPO = m('Dopo, dicevano,'), ID = m('>tutto identico:'), SOC = m('nuovo Socrate,') + 0.35, PLA = m('nuovo Platone,') + 0.35, AMICI = m('con gli stessi amici'), CIT = m('nella stessa città.'), VOLA = m('>stessa città.') - 0.35, FINE = m('Roger Penrose,') + 0.15;
  const T0 = INC - 1.2, P = ID - T0;      // a T0 e a ID la pittura è la stessa, tremolio compreso
  const sale = (t) => morbido((t - SALE) / 2.7), arde = pista([[INC - 0.4, -0.38], [INC + 0.1, -0.16], [FIN + 0.05, 0.71], [FIN + 0.65, 1.16], [DOPO + 1.6, 2.4]]), torna = pista([[DOPO - 0.05, -0.12], [DOPO + 1.1, 0.34], [ID - 1.9, 0.82], [ID - 0.5, 1.26], [ID + 1, 1.3]]);
  // due punti uguali prima di partire: con uno solo la camera passava da ferma a sette pixel per fotogramma, di colpo
  const raccolta = (t) => liscio(ID + 0.1, SOC + 0.05, t), socr = (t) => fra(t, ID + 0.35, SOC + 0.1, PLA - 0.85, PLA + 0.1), plat = (t) => liscio(PLA - 0.85, PLA + 0.1, t), amici = (t) => liscio(AMICI - 0.1, AMICI + 1.2, t), citta = (t) => liscio(AMICI + 0.9, VOLA + 0.1, t);
  const zoom = pista([[ID - 1.2, 1], [ID - 0.6, 1], [SOC + 0.25, 1.42], [PLA + 0.3, 1.56], [VOLA, 1.5], [VOLA + 3, 1.52]]), cx = pista([[ID, 960], [ID + 0.6, 958], [SOC + 0.2, 838], [PLA + 0.5, 902], [VOLA, 961], [VOLA + 3, 963]]), cy = pista([[ID, 748], [ID + 0.6, 748], [SOC + 0.2, 796], [PLA + 0.5, 812], [VOLA, 800], [VOLA + 3, 800]]);
  const lampade = (t) => { const f = (j) => fiamma(t, T0, P, j), s = sale(t), r = raccolta(t), a = amici(t), c = citta(t), via = morbido((t - VOLA + 0.15) / 1.35); return [[960, 890, 640, 250, 0.56 * s * (1 - r) * f(0) + 0.46 * a * (1 - 0.8 * via)], [960, 520, 430, 330, 0.4 * s * (1 - r) * f(1) + 0.35 * c * (1 - 0.74 * via)], [680, 858, 52, 76, 0.95 * socr(t) * f(2)], [905, 840, 56, 88, 0.72 * plat(t) * (1 - 0.7 * a) * f(3)], [965, 745, 95, 80, 0.12 * plat(t) + 0.2 * c]]; };
  const velo = (t) => 0.05 * sale(t) * (1 - 0.7 * raccolta(t)) + 0.035 * citta(t);
  // il volo: quanto cielo manca (cala in modo costante, come quando ci si avvicina davvero), e da lì dove si è
  const manca = pista([[VOLA - 0.25, 0], [VOLA + 0.25, 0.05], [VOLA + 0.65, 0.2], [VOLA + 1, 0.5], [VOLA + 1.3, 1.02], [VOLA + 1.6, 1.62], [VOLA + 1.95, 2], [VOLA + 2.4, 2.13], [FINE + 0.8, 2.22]]), posto = (t) => { const z = 3.5 * (1 - Math.exp(-manca(t) * morbido((t - VOLA + 0.25) / 1))), y = 0.8 * z / 3.05 + 0.13 * Math.sin(Math.PI * clamp(z / 3.05, 0, 1)), k = morbido((t - VOLA + 0.1) / 1.6), gx = lerp(cx(t), SFX, k), alto = lerp(SFY - cy(t), 300 * (0.805 - y) / (3.5 - z), k), s = lerp(zoom(t), 1.42, k); return { C: [0, y, z], G: [gx, SFY - alto, s] }; };
  const scintille = (() => { const r = mulberry32(8); return Array.from({ length: 70 }, () => ({ x: 180 + 1560 * r(), y: r(), v: 40 + 90 * r(), a: 12 + 26 * r(), f: 0.25 + 0.4 * r(), p: TAU * r(), d: 0.9 + 1.5 * r(), g: 1.3 + 1.7 * r() })); })();
  return {
    nome: 'atene', da: SALE - 0.1, a: FINE, peso: (t) => 1 - liscio(FINE - 0.95, FINE - 0.03, t), carica: motore,
    tela(K, t) {
      if (t > VOLA - 0.24) { const n = t < VOLA + 0.3 ? 3 : t < VOLA + 1.3 ? 14 : 7, S = Array.from({ length: n }, (_, j) => posto(t + ((j + 0.5) / n - 0.5) * 0.5 / 30)), notte = morbido((t - VOLA - 0.95) / 1.9); while (S.length < 14) S.push(S[0]);
        return dipingi('volo', { uC: { di: 3, v: S.map((s) => s.C) }, uG: { di: 3, v: S.map((s) => s.G) }, uPose: { i: n }, uAmb: [velo(t), lerp(1, 0.7, morbido((t - VOLA) / 1.3))], uSolo: [liscio(VOLA, VOLA + 0.9, t), 0.55 * notte], uSera: [lerp(0.42, 0.14, notte), lerp(0.38, 0.2, notte), lerp(0.38, 0.42, notte)], uVicino: 1, uSpec: liscio(VOLA + 0.1, VOLA + 0.6, t), ...luci(lampade(t)) }, { uT0: 'insieme', uFondo: 'fondo', uMasc: 'maschere', uCielo: 'cielo' }); }
      const arso = t > INC - 0.45 && t < ID, L = lampade(t); return affresco({ inq: [cx(t), cy(t), zoom(t)], luci: L, velo: velo(t), arso: arso ? [arde(t), liscio(INC - 0.4, INC + 0.15, t), fra(t, DOPO, DOPO + 0.6, ID - 1.6, ID - 0.6)] : null, torna: torna(t), brace: 1 });
    },
    sopra(c, t) {      // poche scintille che si staccano dall'orlo mentre passa, e salgono spegnendosi
      if (t < INC - 0.2 || t > DOPO + 1.4) return; c.globalCompositeOperation = 'lighter';
      for (const s of scintille) { const t0 = INC + 0.05 + 1.95 * s.y, e = t - t0; if (e < 0 || e > s.d) continue; const u = e / s.d, a = liscio(0, 0.3, e) * (1 - u) ** 1.4 * 0.8; lume(c, a, s.x + s.a * Math.sin(s.p + TAU * s.f * e) + 18 * e, 1100 - 1120 * s.y - s.v * e * (1 - 0.3 * u), 5 + 3.4 * s.g, '255,132,44'); }
    },
  };
};

const RIGA = 'ξυνὸν γὰρ ἀρχὴ καὶ πέρας ἐπὶ κύκλου περιφερείας';
const eraclito = ({ m }) => {
  const NOME = m('Eraclito l’aveva'), RIGHE = m('>in una riga:'), CER = m('nel cerchio, il'), PRI = m('il principio e'), INS = m('>stanno insieme.'), VIA = INS + 0.95, S = 3.54, OX = 830, OY = 1141, R = 265, CX = 1310, CY = 500, LUNGO = TAU * R, PEN = [W / 2 + (899.5 - OX) * S - 480, H / 2 + (1113 - OY) * S];
  const scrive = pista([[NOME + 1.25, 0], [NOME + 1.7, 0.03], [RIGHE - 0.3, 0.8], [CER + 0.15, 1], [CER + 9, 1]]), chiude = (t) => morbido((t - CER + 0.35) / (INS - 0.65 - CER + 0.35)), PX = 71;
  let L = null; const misura = (c) => { if (L) return L; c.save(); c.font = `${PX}px "Garamond greco"`; const A = [...RIGA].map((z, i) => ({ z, l: c.measureText(z).width })), k = (LUNGO - 10) / A.reduce((a, z) => a + z.l, 0); let s = 5; L = A.map((z) => { const o = { z: z.z, s: s + z.l * k / 2, k }; s += z.l * k; return o; }); c.restore(); return L; };
  // la striscia: si parte dalla punta della penna; ogni tratto ha la sua direzione, e chiudendosi le direzioni diventano quelle del cerchio (come una molla di carta che si arrotola)
  const N = 220, aperta = (u) => 0.1 + 0.72 * liscio(0, 0.16, u) - 3.75 * morbido((u - 0.02) / 1.08), striscia = (t) => { const e = chiude(t), x0 = lerp(PEN[0] + 16, CX - R, e), y0 = lerp(PEN[1] - 6, CY, e), P = [[x0, y0]]; for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, q = clamp(e * 1.25 - 0.25 * (1 - u), 0, 1), a = lerp(aperta(u), Math.PI / 2 - TAU * u, lerp(e, q, 0.6 * (1 - e))), h = LUNGO / N, p = P[i]; P.push([p[0] + h * Math.cos(a), p[1] - h * Math.sin(a), -a]); } return P; };
  const punto = (P, s) => { const f = clamp(s / LUNGO, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), a = P[i], b = P[i + 1]; return { x: lerp(a[0], b[0], f - i), y: lerp(a[1], b[1], f - i), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  return {
    nome: 'eraclito', da: NOME - 0.95, a: VIA + 1.4, carica: motore,
    tela(K, t) {
      const f = (j) => fiamma(t, NOME, 9, j), su = morbido((t - NOME + 0.75) / 2), giù = 1 - morbido((t - VIA + 0.15) / 1.2), a = su * giù, cal = 1 - 0.3 * chiude(t); return affresco({ inq: [OX + 480 / S + (t - NOME) * 0.16, OY, S * (1 + 0.0022 * (t - NOME))], T1: 'eraclito', R1: [665, 975, 350, 340], cornice: 0.55, velo: 0.012 * a, luci: [[900, 1111, 34, 27, 0.5 * a * f(1)], [862, 1044, 46, 42, 0.62 * a * f(0) * cal], [828, 1100, 62, 80, 0.2 * a * f(2) * cal], [815, 1205, 50, 60, 0.075 * a * f(0)]] });
    },
    sopra(c, t) {
      const A = misura(c), P = striscia(t), q = scrive(t) * (LUNGO + 90), sc = morbido((t - VIA) / 1.05); if (q <= 0) return; const spenta = 1 - liscio(VIA + 0.45, VIA + 1.25, t), tocca = fra(t, INS - 1.15, INS - 0.35, VIA + 0.1, VIA + 1.1);
      // il filo di inchiostro: c'è appena dopo la penna e sotto le ultime lettere scritte; poi diventa parola
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; const n = Math.min(N, Math.floor(q / LUNGO * N)), filo = 1 - liscio(CER, CER + 0.6, t); for (let i = 0; i < n; i++) { const da = q - i / N * LUNGO, a = filo * 0.75 * Math.exp(-da / 95) + 0.16 * filo; c.strokeStyle = `rgba(255,205,120,${a})`; c.lineWidth = 2.4; c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(P[i + 1][0], P[i + 1][1]); c.stroke(); } c.restore();
      if (filo > 0) { const z = punto(P, q); lume(c, 0.62 * filo * liscio(0, 40, q), z.x, z.y, 34); lume(c, 0.3 * filo * liscio(NOME + 1.1, NOME + 1.6, t), P[0][0] - 14, P[0][1] + 5, 30); }
      c.save(); c.font = `${PX}px "Garamond greco"`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; for (const l of A) { const v = liscio(-6, 66, q - l.s); if (v <= 0 || l.z === ' ') continue; const z = punto(P, l.s), estr = 0; c.save(); c.translate(z.x, z.y); c.rotate(z.a); c.scale(l.k, 1 - 0.97 * sc); const a = v * spenta * (1 - estr); c.globalAlpha = a; const u = 1 - v; c.fillStyle = `rgb(${Math.round(lerp(238, 255, u))},${Math.round(lerp(199, 236, u))},${Math.round(lerp(122, 190, u))})`; c.shadowColor = `rgba(255,176,84,${0.55 + 0.4 * u})`; c.shadowBlur = 12 + 14 * u; c.fillText(l.z, 0, lerp(16, 8, sc)); c.restore(); } c.restore();
      if (tocca > 0) { lume(c, 0.62 * tocca, CX - R, CY, 40); alone(c, 0.3 * tocca, CX - R, CY, 190, '255,176,92'); }      // il principio e la fine si toccano
    },
  };
};

const pitagora = ({ m }) => {
  const LIRE = m('>le lire.'), PIT = m('A Pitagora'), CHE = m('che una corda'), META = m('a metà dà'), DUE = m('a due terzi'), QUI = m('>terzi la quinta.'), PENS = m('Pensare il mondo'), SU = LIRE - 0.95, SCENDE = LIRE + 1.05, QUIETE = PIT + 1.75, VIA = QUI + 0.55;
  const corre = pista([[SCENDE - 0.35, 0], [SCENDE + 0.2, 0.05], [(SCENDE + QUIETE) / 2 - 0.05, 0.47], [QUIETE - 0.55, 0.9], [QUIETE + 0.05, 1], [QUIETE + 30, 1.0001]]), g = (t) => corre(t) * morbido((t - SCENDE + 0.35) / 0.8), inq = (t) => { const k = g(t), r = liscio(0, 1, k); return [lerp(472.6, 575, r), lerp(465.3, 1120, k), 7 * (4 / 7) ** r * (1 + 0.0025 * (t - LIRE))]; };
  // una corda pizzicata: la si tira di lato, la si lascia, e nell'istante in cui parte suona (colonna.mjs, 'm': gli stessi tre secondi). Prima l'intera, poi il punto di luce la ferma a metà, poi a due terzi
  const colpo = (P, A, h, via0, via1) => (t) => { const x = Math.max(0, t - P); return { A: A * liscio(P - 0.36, P, t) * Math.exp(-x / 3.4) * (1 - liscio(via0, via1, t)), fase: TAU * h * x, velo: liscio(0, 0.22, x) }; }, AMPIA = 82;
  const colpi = [colpo(CHE - 0.5, AMPIA, 1.5, META - 0.1, META + 0.3), colpo(META + 0.55, 0.76 * AMPIA, 3, DUE - 0.2, DUE + 0.2), colpo(DUE + 0.75, 0.88 * AMPIA, 2.25, QUI + 0.3, VIA + 0.9)], nodo = pista([[META, 540], [DUE - 0.2, 540], [DUE + 0.35, 360], [DUE + 30, 360]]);
  return {
    nome: 'pitagora', da: SU - 0.3, a: PENS - 0.12, peso: (t) => 1 - liscio(PENS - 1.75, PENS - 0.2, t), carica: motore,
    tela(K, t) {
      const f = (j) => fiamma(t, LIRE, 11, j), k = g(t), a0 = morbido((t - SU) / 1.6) * (1 - liscio(0.05, 0.55, k)), a1 = liscio(0.45, 1, k) * (1 - morbido((t - VIA + 0.1) / 1.25)), I = inq(t), J = inq(t + 1 / 60), I0 = inq(t - 1 / 60), v = [J[0] - I0[0], J[1] - I0[1]], n = clamp(Math.ceil(Math.hypot(...v) * I[2] * 0.55 / 3), 1, 14);
      affresco({ inq: I, T1: 'apollo', R1: [320, 310, 500, 1000], T2: 'pitagora', R2: [340, 940, 470, 340], moto: [0.55 * v[0], 0.55 * v[1]], pose: n, cornice: 0.8, velo: 0.012 * (a0 + a1), luci: [[474, 455, 26, 34, 0.5 * a0 * f(0)], [441, 424, 34, 34, 0.4 * a0 * f(1)], [430, 480, 60, 70, 0.1 * a0], [530, 1078, 44, 46, 0.42 * a1 * f(2)], [500, 1040, 40, 34, 0.24 * a1 * f(3)], [614, 1198, 26, 42, 0.3 * a1 * f(0)], [520, 1160, 130, 110, 0.06 * a1], [560, 760, 210, 330, 0.075 * Math.sin(Math.PI * clamp(k, 0, 1)) ** 2]] });
      // la corda: nasce dov'è la lira, si allunga fino ai due bordi, suona, si ferma
      const l = liscio(SCENDE - 1.1, SCENDE - 0.3, t), al = morbido((t - SCENDE + 0.45) / 1.35), v3 = colpi.map((q) => q(t)); return corda({ x: 960, da: lerp(300, -90, al), a: lerp(580, 1170, al), luce: 0.86 * l, A: v3.map((q) => q.A), fase: v3.map((q) => q.fase), velo: v3.map((q) => q.velo), Da: [0, 540, 360], Al: [1080, 1080, 1080] });
    },
    sopra(c, t) {
      const p = fra(t, META - 0.1, META + 0.35, QUI + 0.1, QUI + 0.75); if (p > 0) { const y = nodo(t); lume(c, 0.8 * p, 960, y, 46); }
      nota(c, fra(t, META + 0.1, META + 0.55, DUE - 0.35, DUE + 0.05), 1066, 536, '½', { px: 62 }); nota(c, fra(t, DUE + 0.25, DUE + 0.7, QUI + 0.35, QUI + 0.9), 1066, 356, '⅔', { px: 62 });
    },
  };
};
export default (aiuti) => [atene(aiuti), eraclito(aiuti), pitagora(aiuti)];
