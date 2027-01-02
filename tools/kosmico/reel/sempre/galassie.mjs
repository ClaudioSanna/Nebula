// Le galassie del capitolo «Da sempre?». Sono dodici, grandi, e si possono contare: ognuna ha una carta vista dall'alto (stelle vecchie, stelle giovani, polvere, nubi accese), calcolata una volta sola,
// e quando si disegna la carta diventa un disco con il suo spessore: dodici strati, la polvere nel mezzo che copre quello che ha dietro, e il nucleo che sporge. Così un disco visto di taglio ha la sua riga scura, come quelli veri.
// Nessuna è la fotografia di una galassia vera; i tipi sì: a spirale, barrate, ad anello, ellittiche, irregolari.

export const LATO = 768, ORLO = 1.25;      // la carta arriva a 1,25 raggi
// rami: quanti; passo: quanto sono aperti (gradi); forza: quanto staccano dal disco; barra: metà lunghezza; anello: [raggio, larghezza, quanto]; fiocchi: quanto sono a ciuffi; polv: polvere; rosa: nubi accese; rd: scala del disco; nuc: [raggio, luce, schiacciamento]; h: spessore
export const TIPI = [
  { nome: 'oro', rami: 2, passo: 17, forza: 1, barra: 0, fiocchi: 0.5, polv: 0.9, rosa: 0.3, rd: 0.36, nuc: [0.085, 1.5, 0.75], h: 0.03, seme: 3, tinta: 'oro' },
  { nome: 'vortice', rami: 2, passo: 19, forza: 1.15, barra: 0, fiocchi: 0.55, polv: 1.05, rosa: 0.9, rd: 0.38, nuc: [0.07, 1.25, 0.8], h: 0.028, seme: 11 },
  { nome: 'taglio', rami: 3, passo: 14, forza: 0.6, barra: 0, fiocchi: 0.6, polv: 2.1, rosa: 0.25, rd: 0.34, nuc: [0.12, 1.0, 0.7], h: 0.036, seme: 5 },
  { nome: 'barrata', rami: 2, passo: 15, forza: 1.2, barra: 0.34, fiocchi: 0.4, polv: 0.8, rosa: 0.5, rd: 0.36, nuc: [0.07, 1.25, 0.8], h: 0.028, seme: 21 },
  { nome: 'ellittica', rami: 0, passo: 20, forza: 0, barra: 0, fiocchi: 0, polv: 0, rosa: 0, rd: 0.3, nuc: [0.17, 2.1, 0.8], h: 0.2, seme: 8, liscia: true },
  { nome: 'girandola', rami: 4, passo: 24, forza: 0.9, barra: 0, fiocchi: 0.95, polv: 0.6, rosa: 1.0, rd: 0.44, nuc: [0.045, 0.95, 0.85], h: 0.026, seme: 34 },
  { nome: 'cappello', rami: 2, passo: 7, forza: 0.25, barra: 0, fiocchi: 0.2, polv: 2.3, rosa: 0, rd: 0.34, nuc: [0.2, 1.25, 0.72], h: 0.03, seme: 9, cinta: [0.74, 0.1] },
  { nome: 'anello', rami: 5, passo: 30, forza: 0.3, barra: 0, fiocchi: 0.8, polv: 0.25, rosa: 0.5, rd: 0.24, nuc: [0.1, 1.3, 0.9], h: 0.03, seme: 41, anello: [0.72, 0.115, 1.0] },
  { nome: 'grande', rami: 2, passo: 10, forza: 0.75, barra: 0, fiocchi: 0.55, polv: 1.3, rosa: 0.45, rd: 0.4, nuc: [0.11, 1.25, 0.75], h: 0.026, seme: 55 },
  { nome: 'irregolare', rami: 1, passo: 34, forza: 0.45, barra: 0.3, fiocchi: 1.3, polv: 0.45, rosa: 1.4, rd: 0.4, nuc: [0.07, 0.35, 0.7], h: 0.06, seme: 62, storta: 0.22 },
  { nome: 'barra e cerchio', rami: 2, passo: 12, forza: 0.9, barra: 0.26, fiocchi: 0.55, polv: 0.9, rosa: 0.6, rd: 0.34, nuc: [0.075, 1.3, 0.8], h: 0.028, seme: 77, anello: [0.56, 0.12, 0.45] },
  { nome: 'ciuffi', rami: 6, passo: 21, forza: 0.5, barra: 0, fiocchi: 1.15, polv: 1.0, rosa: 0.75, rd: 0.37, nuc: [0.06, 1.0, 0.8], h: 0.03, seme: 90 },
];

const RUMORE = `
float dado(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float rum(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(mix(dado(i), dado(i + vec3(1, 0, 0)), f.x), mix(dado(i + vec3(0, 1, 0)), dado(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dado(i + vec3(0, 0, 1)), dado(i + vec3(1, 0, 1)), f.x), mix(dado(i + vec3(0, 1, 1)), dado(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float nuvole(vec3 p, int n) { float a = 0.5, s = 0.0, t = 0.0; for (int i = 0; i < n; i++) { s += a * rum(p); t += a; a *= 0.55; p = p * 2.03 + vec3(17.1, 9.2, 5.7); } return s / t; }
`;
// la carta: r = stelle giovani, g = stelle vecchie, b = polvere, a = nubi accese (idrogeno)
export const CARTA = `#version 300 es
precision highp float; out vec4 esce; uniform vec4 uA, uB, uC, uD, uE; uniform float uSeme, uLato;
${RUMORE}
// punti sparsi: in ogni cella uno, con la sua luce; torna la luce nel punto p
float semi(vec2 p, float s, float grande, float rari) { vec2 i = floor(p), f = fract(p); float o = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec3 k = vec3(i + g, s); vec2 c = g + 0.15 + 0.7 * vec2(dado(k), dado(k + 7.7)) - f; float l = dado(k + 3.3); if (l < rari) continue; l = (l - rari) / (1.0 - rari); o += (0.25 + l * l * 1.6) * exp(-dot(c, c) / (grande * grande * (0.5 + l))); } return o; }
void main() {
  vec2 p = (gl_FragCoord.xy / uLato * 2.0 - 1.0) * ${ORLO.toFixed(2)}; float rami = uA.x, tg = uA.y, forza = uA.z, barra = uA.w, fiocchi = uB.x, polv = uB.y, rosa = uB.z, rd = uB.w, storta = uD.w;
  p += storta * (vec2(nuvole(vec3(p * 1.3, uSeme + 4.0), 3), nuvole(vec3(p * 1.3, uSeme + 9.0), 3)) - 0.5) * 2.0;
  float r = length(p), th = atan(p.y, p.x), r0 = max(barra, 0.1), lr = log(max(r, 0.02) / r0), gira = max(lr, 0.0) / tg, fine = smoothstep(1.2, 0.72, r);
  // il rumore sta sulla spirale srotolata: così ciuffi e polvere si allungano lungo i rami
  float tt = th - gira, k = 1.0 + 2.4 * fiocchi; vec3 q = vec3(cos(tt) * 1.5, sin(tt) * 1.5, lr * 1.9) + uSeme; vec3 c = vec3(p * 5.0, uSeme * 1.7);
  float N1 = nuvole(q * 1.6, 5), N2 = nuvole(q * 3.4 + 20.0, 5), N3 = nuvole(c * 1.5, 5), N4 = nuvole(vec3(cos(tt) * 2.6, sin(tt) * 2.6, lr * 7.0) + uSeme + 50.0, 5);
  float fi = rami * tt + (N1 - 0.5) * 2.6 * k * 0.55 + (N3 - 0.5) * 1.1, on = 0.5 + 0.5 * cos(fi), ramo = pow(on, 2.6), dentro = smoothstep(r0 * 0.75, r0 * 1.5, r), A = mix(0.35, ramo, dentro);
  float disco = exp(-r / (rd * 0.53)), largo = exp(-r / (rd * 1.55)) * fine;
  // la barra, e l'anello
  float br = barra > 0.0 ? exp(-pow(abs(p.x) / barra, 3.2) - pow(p.y / (barra * 0.2), 2.0)) : 0.0, an = uC.z * exp(-pow((r - uC.x) / max(uC.y, 0.01), 2.0));
  float ciuffi = mix(1.0, smoothstep(0.3, 0.78, N2) * 1.9, clamp(fiocchi, 0.0, 1.0)), grumi = smoothstep(0.35, 0.8, N4);
  float giovani = largo * (0.03 + 2.1 * forza * A * A) * (0.16 + 1.15 * ciuffi) * (0.35 + 1.25 * grumi) * smoothstep(0.03, 0.26, r) * 0.9 + an * (0.25 + 1.0 * ciuffi) * (0.35 + 1.2 * grumi) * 0.5;
  float vecchie = (disco * (0.72 + 0.9 * forza * A) + 0.02 * largo) * fine * (1.0 - 0.75 * step(0.01, uC.z) * smoothstep(0.1, 0.3, r)) + br * 0.42 + an * 0.05;
  // ammassi: punti azzurri lungo i rami; nubi rosa, più rade e più grandi
  float dove = largo * forza * A * A * dentro + an * 0.55; giovani += dove * semi(p * 19.0, uSeme, 0.17, 0.5) * 3.4 + dove * semi(p * 37.0, uSeme + 2.0, 0.19, 0.35) * 1.9;
  float nubi = rosa * dove * semi(p * 14.0, uSeme + 5.0, 0.17, 0.55) * 4.6;
  // la polvere: sul bordo interno dei rami, a filamenti, e qualche sperone che li attraversa. Dentro la barra quasi niente, tranne le sue due righe: a chiazze sembrava la faccia della Luna
  float pf = 0.5 + 0.5 * cos(fi + 1.15), filo = pow(pf, 4.0) * (0.3 + 1.9 * smoothstep(0.38, 0.68, N2)) + 1.1 * smoothstep(0.52, 0.7, N4) * smoothstep(0.35, 0.65, N1), po = polv * (exp(-r / (rd * 1.9)) * fine * mix(barra > 0.0 ? 0.04 : 0.35, 1.0, dentro) * (0.1 + 2.6 * filo * max(forza, 0.35)) + (barra > 0.0 ? 0.9 * exp(-pow((p.y - 0.045 * sign(p.x)) / 0.018, 2.0)) * smoothstep(barra, barra * 0.5, abs(p.x)) * smoothstep(0.03, 0.1, abs(p.x)) : 0.0));
  if (uD.y > 0.0) po += polv * 1.5 * exp(-pow((r - uD.x) / uD.y, 2.0)) * (0.55 + 0.7 * N4);
  esce = vec4(max(giovani, 0.0), max(vecchie, 0.0), max(po, 0.0), max(nubi, 0.0)) * smoothstep(${ORLO.toFixed(2)}, 1.12, r);
  if (uE.x > 0.5) esce = vec4(0.0);      // le ellittiche sono solo nucleo
}`;
export const valori = (T) => ({ uA: [T.rami, Math.tan(T.passo * Math.PI / 180), T.forza, T.barra], uB: [T.fiocchi, T.polv, T.rosa, T.rd], uC: [...(T.anello || [0, 0, 0]), 0], uD: [...(T.cinta || [0, 0]), 0, T.storta || 0], uE: [T.liscia ? 1 : 0, 0, 0, 0], uSeme: T.seme });

// il disegno di una galassia: un riquadro per ognuna (20 numeri), e per ogni punto dodici strati. `uTaglio`: il quadro che la contiene (centro, mezzi lati, raggio dell'angolo)
export const VEDI_V = `#version 300 es
precision highp float; layout(location=0) in vec4 aP; layout(location=1) in vec4 aI; layout(location=2) in vec4 aN; layout(location=3) in vec4 aT; layout(location=4) in vec4 aS; uniform vec2 uTela;
out vec2 q; flat out vec4 I, N, T, Q; out vec2 px;
void main() { vec2 a = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; a *= 1.5; float c = cos(aP.w), s = sin(aP.w); px = aP.xy + aP.z * vec2(a.x * c - a.y * s, a.x * s + a.y * c); q = a; I = aI; N = aN; T = aT; Q = aS; gl_Position = vec4(px.x / uTela.x * 2.0 - 1.0, 1.0 - px.y / uTela.y * 2.0, 0.0, 1.0); }`;
export const VEDI_F = `#version 300 es
precision highp float; precision highp sampler2DArray; in vec2 q; in vec2 px; flat in vec4 I, N, T, Q; out vec4 esce; uniform sampler2DArray uCarte; uniform vec4 uTaglio; uniform float uAngolo, uForte;
float stanza(vec2 p) { vec2 d = abs(p - uTaglio.xy) - uTaglio.zw + uAngolo; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - uAngolo; }
// I: cos e sin dell'inclinazione, giro, quale carta. N: raggio del nucleo, luce, schiacciamento, spessore. T: tinta, luce. Q: caldo (0 colori veri, 1 oro), dettaglio, velo di polvere, età (0 com'è oggi; poi si spengono le stelle grandi e azzurre, poi le gialle, e a 1 non resta che brace)
void main() {
  float dentro = clamp(0.5 - stanza(px), 0.0, 1.0); if (dentro <= 0.0) discard; float ci = I.x, si = I.y, h = N.w, g = I.z, cg = cos(g), sg = sin(g);
  vec3 caldo = mix(vec3(1.0, 0.76, 0.46), vec3(1.0, 0.70, 0.27), Q.x), vecchie = mix(vec3(1.0, 0.80, 0.55), vec3(1.0, 0.64, 0.22), Q.x), giovani = mix(vec3(0.42, 0.63, 1.0), vec3(1.0, 0.74, 0.32), Q.x), rosa = mix(vec3(1.0, 0.24, 0.36), vec3(1.0, 0.55, 0.18), Q.x);
  if (Q.w > 0.0) { giovani = mix(giovani, vec3(0.95, 0.9, 0.82), smoothstep(0.02, 0.3, Q.w)) * (1.0 - smoothstep(0.06, 0.46, Q.w)); rosa *= 1.0 - smoothstep(0.0, 0.22, Q.w); vec3 oro = vec3(1.0, 0.60, 0.22), brace = vec3(0.78, 0.17, 0.035); vecchie = mix(mix(vecchie, oro, smoothstep(0.22, 0.56, Q.w)), brace, smoothstep(0.52, 0.86, Q.w)); caldo = mix(mix(caldo, oro, smoothstep(0.22, 0.56, Q.w)), brace, smoothstep(0.56, 0.9, Q.w)); }
  const float Z[6] = float[6](0.12, 0.42, 0.85, 1.45, 2.2, 3.3), P[6] = float[6](0.26, 0.24, 0.2, 0.15, 0.09, 0.06), G[6] = float[6](0.8, 0.2, 0.0, 0.0, 0.0, 0.0), D[6] = float[6](0.34, 0.13, 0.03, 0.0, 0.0, 0.0);
  float corto = 1.0 / max(ci, 0.2);      // di taglio la luce e la polvere si sommano su un cammino più lungo
  // un disco visto di taglio ha righe più strette di un pixel, e dove una riga attraversa le file dei pixel si vedeva un pettine: lì si guarda in quattro punti, su due pixel di altezza, e i due in mezzo contano tre volte tanto
  bool taglio = ci < 0.42; int quanti = taglio ? 4 : 1; float uno = Q.y * ${(2 * ORLO / 0.8).toFixed(4)}; vec2 gx = vec2(cg, -sg) * Q.y, gy = vec2(sg, cg) * Q.y / ci * (taglio ? 0.63 : 1.0);      // quanto della carta copre un pixel: di taglio, in altezza, molto di più
  vec3 tutta = vec3(0.0); for (int e = 0; e < quanti; e++) {
    vec3 somma = vec3(0.0), vede = vec3(1.0), meta = vec3(1.0); vec2 v = vec2(q.x, q.y + (taglio ? (float(e) - 1.5) * 0.5 * uno : 0.0));
    if (N.w < 0.15) for (int j = 0; j < 12; j++) {      // dal più vicino a noi al più lontano
      int k = j < 6 ? 5 - j : j - 6; float z = (j < 6 ? -1.0 : 1.0) * Z[k] * h, s = (z + v.y * si) / ci; vec2 X = vec2(v.x, v.y * ci + s * si), R = vec2(X.x * cg + X.y * sg, -X.x * sg + X.y * cg); if (j == 6) meta = vede; if (dot(R, R) > 1.5) continue;
      vec4 m = textureGrad(uCarte, vec3(R / ${(2 * ORLO).toFixed(2)} + 0.5, I.w), gx, gy); vec3 l = (giovani * m.r * 0.74 + rosa * m.a * 0.8) * G[k] + vecchie * m.g * 0.95 * P[k]; somma += vede * l * mix(1.0, corto, 0.45); vede *= exp(-vec3(0.62, 0.84, 1.1) * m.b * D[k] * 2.6 * Q.z * corto);
    }
    float a = sqrt(N.z * N.z * si * si + ci * ci), ro = length(vec2(v.x, v.y / mix(a, 1.0, 0.0))) / N.x, b = N.y * (1.15 * exp(-2.3 * pow(ro, 0.62)) * 2.6 + 0.9 * exp(-ro * ro * 2.2)), avanti = 0.5 + 0.5 * tanh(clamp(v.y * si / ci / (0.9 * N.x), -6.0, 6.0)); b *= smoothstep(1.5, 1.05, length(v));
    somma += caldo * b * (avanti * mix(meta, vec3(1.0), 0.6) + (1.0 - avanti) * vede) * 0.62; tutta += somma * (taglio ? (e == 0 || e == 3 ? 0.125 : 0.375) : 1.0);
  }
  esce = vec4(tutta * T.rgb * T.a * dentro * uForte, 0.0);
}`;
// i venti numeri di una galassia. x, y: pixel; r: raggio in pixel; rollio, incl: gradi; giro: radianti; luce
export function numeri(g, o, i, scala = 1) { const T = TIPI[g.tipo], a = g.incl * Math.PI / 180, passo = 0.8 / (2 * ORLO) / Math.max(1, g.r * scala); o.set([g.x, g.y, g.r, (g.rollio || 0) * Math.PI / 180, Math.cos(a), Math.sin(a), g.giro || 0, g.tipo, T.nuc[0], T.nuc[1], T.nuc[2], T.h, ...(g.tinta || [1, 1, 1]), g.luce === undefined ? 1 : g.luce, g.oro === undefined ? (T.tinta === 'oro' ? 1 : 0) : g.oro, passo, 1, g.eta || 0], i * 20); }
