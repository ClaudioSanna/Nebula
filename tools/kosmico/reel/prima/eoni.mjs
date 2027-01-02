// 109–156 s · Il cerchio di Penrose. La notte vera, e un buco nero quieto che piega le stelle finché una, passando proprio dietro, si apre in un cerchio. Poi le stelle si spengono, il buco nero evapora, e resta soltanto un anello di luce: perde le tacche (né orologi né metri), e dentro affiora una trama in cui le misure non contano. La stessa trama si accende dei colori dell'inizio: è un universo appena nato. Ci si passa dentro, e più avanti c'è un altro anello, e un altro: gli eoni, uno dentro l'altro come gli anelli di un tronco.
// Tutto si misura in pixel (vedi PIANO): un'unità è un pixel del video alla distanza LONTANO. Nel volo la camera corre lungo l'asse e gli anelli stanno fermi, larghi tutti uguali, uno ogni PASSO.
import * as THREE from 'three';
import { Viva, Fili, camera, PIANO, OVUNQUE, X, Y, fondale, quantePose, tinte, lume, pista, fra, lerp, clamp, liscio, dolce, morbido, mulberry32, gauss, TAU, W, H } from './base.mjs';
const LONTANO = 1728, R0 = 345, PASSO = 2700, CX = 960, CY = 540, CORSA = 1100;      // R0: quanto è grande l'anello quando è fermo; CORSA: pixel al secondo nel volo
const TE = 152, OMBRA = 0.5 * TE;      // il raggio dell'anello di Einstein, e quello dell'ombra del buco nero
const PALLIDO = [1, 0.86, 0.62], VIVO = 456, ULTIMO = 7;      // il colore dell'anello; il seme; quale anello resta alla fine

const MA = 97;      // quanti punti ha ogni arco di luce attorno al buco nero: con 25 l'anello intero, a grandezza piena, era un poligono

// ---- i teli: programmi che dipingono la luce morbida, un rettangolo per volta, dentro la scena dell'app (così prendono il suo bagliore)
const V_TELO = /* glsl */ `precision highp float; out vec2 vP; uniform vec4 uDove; void main(){ vP = uDove.xy + position.xy * uDove.zw; gl_Position = vec4(vP.x / 960.0 - 1.0, 1.0 - vP.y / 540.0, 0.0, 1.0); }`;
const RUMORE = /* glsl */ `float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`;
class Telo {
  constructor(scena, frag, valori, ordine = 5) {
    this.u = { uDove: { value: new THREE.Vector4() } }; for (const k in valori) this.u[k] = { value: valori[k] };
    this.o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: V_TELO, fragmentShader: 'precision highp float; in vec2 vP; layout(location = 0) out vec4 o;\n' + frag, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, toneMapped: false }));
    this.o.frustumCulled = false; this.o.renderOrder = ordine; this.o.matrixAutoUpdate = false; this.o.visible = false; scena.B.add(this.o);
  }
  via() { this.o.visible = false; }
  metti(x0, y0, x1, y1, q) { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1); this.o.visible = x1 > x0 && y1 > y0; this.u.uDove.value.set((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2); for (const k in q) { const v = this.u[k].value; if (v && v.set) v.set(...q[k]); else this.u[k].value = q[k]; } }
}
// la fascia lattiginosa del cielo, vista attraverso la lente: di ogni pixel si cerca da dove viene la luce (β = θ − θE²/θ); dentro l'ombra non ne arriva
const CIELO = RUMORE + /* glsl */ `uniform vec3 uBuco; uniform vec2 uLuce; uniform float uZoom;
void main(){ vec2 d = vP - uBuco.xy; float th = max(length(d), 1.0); vec2 p = uBuco.xy + d * (1.0 - uBuco.z * uBuco.z / (th * th)); p = (p - vec2(960.0, 540.0)) / uZoom;
  vec2 a = vec2(0.906, 0.423); p -= vec2(150.0, -40.0); float s = dot(p, a), q = dot(p, vec2(-a.y, a.x)); vec2 g = vec2(s, q) / 210.0; float n = 0.0, k = 0.5; for (int i = 0; i < 4; i++){ n += k * ru(g + 7.3); g = mat2(1.6, 1.2, -1.2, 1.6) * g; k *= 0.5; }
  float w = q + 150.0 * (n - 0.5), f = exp(-w * w / 52000.0), c = exp(-w * w / 9000.0), buio = smoothstep(0.42, 0.66, n + 0.10 * c) * exp(-w * w / 7000.0);
  vec3 col = (vec3(0.30, 0.40, 0.72) * f * (0.35 + 0.9 * n) * uLuce.x + vec3(0.62, 0.44, 0.34) * c * (0.3 + n) * uLuce.y) * (1.0 - 0.72 * buio);
  o = vec4(col * smoothstep(0.47 * uBuco.z, 0.56 * uBuco.z, th), 1.0); }`;
// la trama: il piano di Poincaré diviso in esagoni tutti uguali, quattro per vertice. Verso il bordo sembrano rimpicciolire, ma è solo il disegno. Ogni punto si ripiega nel primo esagono, ribaltandolo negli archi che fanno da specchio
const TRAMA = /* glsl */ `uniform vec3 uC; uniform float uTrama, uSale, uCaldo, uApre, uLuce; uniform vec2 uVa;
const float P6 = 6.0, Q4 = 4.0, PI = 3.14159265;
vec3 calore(float r){ vec3 c = mix(vec3(1.0, 0.90, 0.70), vec3(1.0, 0.66, 0.26), smoothstep(0.0, 0.26, r)); c = mix(c, vec3(0.95, 0.30, 0.09), smoothstep(0.22, 0.52, r)); c = mix(c, vec3(0.62, 0.13, 0.22), smoothstep(0.48, 0.72, r)); c = mix(c, vec3(0.34, 0.17, 0.62), smoothstep(0.66, 0.88, r)); return mix(c, vec3(0.24, 0.26, 0.86), smoothstep(0.86, 1.0, r)); }
void main(){
  vec2 w = (vP - uC.xy) / uC.z; float r2 = dot(w, w), r = sqrt(r2); if (r2 > 0.9999) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float sp = sin(PI / P6), cq = cos(PI / Q4), den = sqrt(cq * cq - sp * sp), cc = cq / den, ro = sp / den, pari = 0.0, passi = 0.0; vec2 cw = vec2(1.0 + uVa.x * w.x + uVa.y * w.y, uVa.x * w.y - uVa.y * w.x), z = vec2(dot(w + uVa, cw), (w.y + uVa.y) * cw.x - (w.x + uVa.x) * cw.y) / dot(cw, cw); float sc = (1.0 - dot(uVa, uVa)) / dot(cw, cw);      // ci si sposta dentro il disco: (w + a) / (1 + āw). È un passo nella geometria di quel mondo, e gli esagoni non finiscono mai
  for (int i = 0; i < 26; i++){ float a = atan(z.y, z.x), k = floor(a / (2.0 * PI / P6) + 0.5) * 2.0 * PI / P6, cs = cos(k), sn = sin(k); z = vec2(cs * z.x + sn * z.y, cs * z.y - sn * z.x); if (z.y < 0.0) { z.y = -z.y; pari += 1.0; } vec2 e = z - vec2(cc, 0.0); float d2 = dot(e, e); if (d2 >= ro * ro) break; float f = ro * ro / d2; z = vec2(cc, 0.0) + e * f; sc *= f; pari += 1.0; passi += 1.0; }
  float px = uC.z / sc, lato = abs(length(z - vec2(cc, 0.0)) - ro) * px, asse = abs(z.y) * px, diag = abs(z.y * cos(PI / P6) - z.x * sin(PI / P6)) * px, piccolo = (1.0 - r2) * uC.z * 0.66;      // distanze dalle righe, in pixel; quanto è grande qui un esagono
  float g = 5.2 * (1.0 - r2) * sqrt(uC.z / 345.0), g1 = max(g, 1.5), l = max(0.0, 1.0 - lato * lato / (g1 * g1)); l = l * l * min(1.0, g / g1); float h1 = max(0.6 * g, 1.4), f1 = max(0.0, 1.0 - asse * asse / (h1 * h1)), f2 = max(0.0, 1.0 - diag * diag / (h1 * h1)), fini = (f1 * f1 + f2 * f2) * min(1.0, 0.6 * g / h1);
  float vede = smoothstep(7.0, 24.0, piccolo), scacchi = mix(0.5, mod(pari, 2.0), smoothstep(9.0, 30.0, piccolo)), bordo = smoothstep(1.0, 0.985, r);
  float arriva = smoothstep(uSale - 0.45, uSale + 0.05, r), on = uTrama * arriva, cal = smoothstep(uCaldo, uCaldo - 0.42, r); vec3 ca = calore(r);
  float righe = mix(0.16, l + 0.22 * fini, vede), campo = 0.25 + 0.75 * scacchi;
  vec3 col = on * (1.0 - cal) * vec3(0.42, 0.60, 1.0) * (0.62 * righe + 0.055 * campo) + max(on, cal) * cal * ca * (0.60 * righe + (0.24 + 0.30 * exp(-r2 * 7.0)) * (0.35 + 0.65 * campo));
  o = vec4(col * uLuce * bordo * smoothstep(uApre - 0.34, uApre, r), 1.0); }`;
// il chiarore attorno all'anello: è fatto di luce, e un poco ne esce
const CHIARO = /* glsl */ `uniform vec4 uC; uniform vec3 uTinta; void main(){ float d = length(vP - uC.xy) - uC.z, a = abs(d); o = vec4(uTinta * uC.w * (0.75 * exp(-a / 11.0) + 0.25 * exp(-a / 46.0)) * smoothstep(230.0, 60.0, a), 1.0); }`;
// gli eoni: dentro ogni anello la luce dell'inizio, calda, che andando avanti si raffredda, fino al buio e all'anello dopo. `uE`: raggio, forza, quanto è sfumato il bordo. A sinistra, dove c'è la parola, sono più scuri: conta quanto un punto è lontano dal centro, non quale anello è, se no un anello che cresce perde mezza luce in un fotogramma
const NA = 12, EONI = RUMORE + /* glsl */ `uniform vec2 uC; uniform vec4 uE[${NA}]; uniform vec3 uA[${NA}], uB[${NA}]; uniform float uVena, uVelo; uniform vec2 uApre;
void main(){ vec2 d = vP - uC; float r = length(d), a = atan(d.y, d.x), sin_ = mix(1.0, smoothstep(-0.55, 0.6, d.x / max(r, 1.0)), uVelo); vec3 col = vec3(0.0);
  for (int k = 0; k < ${NA - 1}; k++){ float R = uE[k].x, S = uE[k + 1].x, s = uE[k].z, f = uE[k].y; if (f < 0.002 || r > R + s) continue; float dentro = smoothstep(R + s, R - s, r) * smoothstep(S - uE[k + 1].z, S + uE[k + 1].z, r); if (dentro <= 0.0) continue;
    float u = clamp((R - r) / max(R - S, 1.0), 0.0, 1.0), onda = 0.05 * sin(a * 3.0 + float(k) * 2.1) + 0.035 * sin(a * 5.0 - float(k) * 1.3), v = (u + onda * u * (1.0 - u) * 4.0) * 9.0 + float(k) * 13.7, vene = 0.45 + 1.1 * ru(vec2(v, 3.7)) * ru(vec2(v * 2.3, 9.1)) * 1.6;
    vec2 g = vec2(cos(a), sin(a)) * (7.0 + 9.0 * u) + float(k) * 5.3; float grumi = 0.62 * ru(g) + 0.38 * ru(g * 2.7 + 3.1), viva = mix(1.0, 0.55 + 0.9 * grumi, smoothstep(40.0, 200.0, R - S) * smoothstep(0.42, 0.2, u));
    float fine = smoothstep(16.0, 40.0, R - S); vec3 c = uA[k] * exp(-u * 7.0) + uA[k] * vec3(0.8, 0.25, 0.3) * 0.5 * exp(-(u - 0.16) * (u - 0.16) * 60.0) + uB[k] * 0.42 * smoothstep(0.04, 0.36, u) * exp(-u * 1.9); col += c * viva * f * dentro * mix(1.0, vene, uVena * fine) * mix(1.0, sin_, smoothstep(319.0, 401.0, r)); }
  o = vec4(col * (1.0 - smoothstep(uApre.x - 0.5, uApre.x - 0.14, r / uApre.y)), 1.0); }`;

// ---- il cielo: ogni stella ha un colore e una forza; si spengono per prime le azzurre, per ultime le nane rosse, dai bordi verso il centro
const TIPI = [[0.13, [0.52, 0.68, 1]], [0.2, [0.86, 0.91, 1]], [0.2, [1, 0.88, 0.6]], [0.21, [1, 0.68, 0.36]], [0.26, [1, 0.36, 0.2]]];
// ---- i colori degli eoni: com'è all'inizio, e com'è quando si raffredda
const TINTE = [[[1, 0.74, 0.36], [0.22, 0.42, 1]], [[1, 0.53, 0.44], [0.06, 0.54, 0.74]], [[1, 0.66, 0.3], [0.44, 0.32, 1]], [[1, 0.56, 0.42], [0.16, 0.5, 0.95]], [[1, 0.46, 0.6], [0.3, 0.38, 1]], [[1, 0.74, 0.38], [0.2, 0.44, 0.98]], [[1, 0.54, 0.5], [0.1, 0.58, 0.7]], [[1, 0.68, 0.32], [0.42, 0.32, 1]], [[1, 0.5, 0.58], [0.16, 0.5, 0.95]], [[1, 0.72, 0.36], [0.12, 0.56, 0.74]], [[1, 0.78, 0.44], [1, 0.52, 0.2]]];
const FERMI = [0, 0, 660, 520, 402, 318, 265, 213, 162, 112, 62];      // i raggi degli anelli quando si vedono tutti insieme (i primi due sono già alle spalle)

export default ({ m }) => {
  const ROGER = m('Roger Penrose'), CERCHIO = m('un cerchio per'), FRA = m('Fra un tempo'), SPENTE = m('spente'), EVAP = m('evaporati,'), SOLO = m('soltanto luce.'), LUCE = m('La luce non'), OROL = m('orologi'), PASSA = m('non passa'), COSI = m('Un universo così'), MINU = m('minuscolo'), NATO = m('>appena nato.'), UNERA = m('La fine di un’era'), CHIAMA = m('Penrose le chiama'), EONE = m('eoni,'), ETERNO = m('>eterno.'), ERA = m('Eraclito');
  const DA = ROGER - 1.3, A = ERA + 0.4;
  // il volo: la strada fatta dalla camera. Si parte da fermi, si corre a velocità costante, ci si ferma
  const va = (t, a, b) => { if (t <= a) return 0; if (t >= b) return (b - a) / 2 + t - b; const u = (t - a) / (b - a); return (b - a) * (u * u * u - u * u * u * u / 2); }, P0 = UNERA - 0.75, P1 = UNERA + 1.75, F0 = CHIAMA - 0.75, F1 = EONE + 0.95, strada = (t) => CORSA * (va(t, P0, P1) - va(t, F0, F1));
  const dist = (k, t) => LONTANO + k * PASSO - strada(t), ordina = (t) => morbido((t - CHIAMA + 0.4) / (EONE + 2.0 - CHIAMA)), raccolta = (t) => morbido((t - ETERNO + 0.1) / 1.6);
  // il buco nero: arriva da destra, rallenta, e si ferma con una stella proprio dietro
  const hx = pista([[DA - 1, 2260], [DA, 2130], [CERCHIO - 3.4, 1620], [CERCHIO - 1.6, 1330], [CERCHIO - 0.1, 1225], [CERCHIO + 0.8, 1210], [CERCHIO + 3, 1210], [CERCHIO + 9, 1210]]), hy = pista([[DA - 1, 214], [DA, 240], [CERCHIO - 3.4, 372], [CERCHIO - 1.6, 446], [CERCHIO - 0.1, 484], [CERCHIO + 0.8, 490], [CERCHIO + 3, 490], [CERCHIO + 9, 490]]), HX = 1210, HY = 490;
  const zoom = (t) => 1 - 0.13 * (1 - liscio(DA - 2.6, CERCHIO - 0.6, t));      // si continua a volare in avanti, sempre più piano
  const BUIO0 = FRA + 0.05, spegne = (tipo, x, y, h) => BUIO0 + 0.66 * tipo + 0.9 * (1 - Math.min(1, Math.hypot(x - CX, y - CY) / 1100)) + 0.3 * h, NIENTE = SPENTE + 0.75;
  // l'evaporazione: piano, poi sempre più in fretta, come la vera (il raggio va come la radice cubica del tempo che resta)
  const E0 = EVAP - 0.45, E1 = EVAP + 1.45, raggioB = (t) => OMBRA * Math.cbrt(1 - clamp((t - E0) / (E1 - E0), 0, 1)), BRACE = tinte([0, 0.62, 0.1, 0.035], [0.25, 0.85, 0.2, 0.06], [0.5, 1, 0.46, 0.16], [0.78, 1, 0.78, 0.46], [1, 1, 0.93, 0.8]);
  const N0 = E1 - 0.12, N1 = LUCE - 0.65, nasce = (t) => { const u = clamp((t - N0) / (N1 - N0), 0, 1); return R0 * lerp(1 - (1 - u) ** 3, morbido(u), 0.35); }, sposta = (t) => morbido((t - N0) / (N1 - N0));
  const centro = (t) => { const a = sposta(t), b = morbido((t - CHIAMA + 0.5) / (EONE + 1.0 - CHIAMA)); return [lerp(lerp(HX, CX, a), 1310, b), lerp(lerp(HY, CY, a), 500, b)]; };
  // «immenso», e l'anello arriva quasi ai bordi; «minuscolo», e sta in un palmo; appena nato, e ricomincia a crescere. Dentro la trama è sempre la stessa: senza metri non c'è modo di dire quale dei due è quello grande
  const respiro = pista([[COSI - 0.4, 1], [COSI + 2.5, 1.32], [MINU + 0.4, 0.42], [P0 - 0.03, 1], [P0 + 20, 1]]), passi = (t) => Math.tanh(0.881374 * morbido((t - COSI + 0.2) / (NATO - COSI + 0.1)));      // un passo intero da un esagono a quello accanto: alla fine la trama è di nuovo quella del principio
  const raggio = (k, t) => { if (t < P0) return k ? 0 : nasce(t) * respiro(t); const d = dist(k, t), v = d > 60 ? R0 * LONTANO / d : 9e3, f = FERMI[k]; if (!f) return v; const q = ordina(t), r = Math.exp(lerp(Math.log(v), Math.log(f), q)); return lerp(r, 265, raccolta(t)); };
  const iride = (t) => lerp(-0.02, 1.72, morbido((t - UNERA + 0.4) / 2.5)), aperto = (r, t) => 1 - liscio(iride(t) - 0.5, iride(t) - 0.14, r / Math.max(1, raggio(0, t)));      // la trama si apre dal centro, come una pupilla: di là si vede solo dove è già aperta
  const passa = (r, k) => lerp(1, 0.2, liscio(330, 1000, r) * (k < 2 ? 1 : 0));      // un anello che ci viene addosso si fa più scuro: se no, quando esce dal quadro, tutto lo schermo si accende per un attimo
  const T0 = OROL - 0.35, T1 = PASSA - 0.55, tacca = (i, t) => 1 - liscio(0, 0.5, t - T0 - i / 60 * (T1 - T0));
  const N = {}; let stelle, gal, grani, faville;
  return {
    nome: 'eoni', da: DA, a: A, N, peso: (t) => liscio(ROGER - 0.8, ROGER + 0.12, t) * (1 - liscio(ERA - 0.75, ERA + 0.38, t)),
    crea(K, s) {
      const r = mulberry32(VIVO); N.cielo = new Telo(s, CIELO, { uBuco: new THREE.Vector3(), uLuce: new THREE.Vector2(), uZoom: 1 }, 5); N.trama = new Telo(s, TRAMA, { uC: new THREE.Vector3(), uVa: new THREE.Vector2(), uTrama: 0, uSale: 0, uCaldo: 0, uApre: -1, uLuce: 1 }, 6);
      N.chiaro = new Telo(s, CHIARO, { uC: new THREE.Vector4(), uTinta: new THREE.Vector3() }, 6);
      const V = (T, n) => Array.from({ length: n }, () => new T()); N.eoni = new Telo(s, EONI, { uC: new THREE.Vector2(), uE: V(THREE.Vector4, NA), uA: V(THREE.Vector3, NA), uB: V(THREE.Vector3, NA), uVena: 0, uVelo: 0, uApre: new THREE.Vector2() }, 6);
      // le stelle: metà sparse, metà raccolte lungo una fascia che passa dietro al buco nero. La prima è quella che gli finirà proprio dietro
      stelle = [{ x: HX + 1.6, y: HY - 1.2, c: TIPI[3][1], f: 0.95, a: 6.2, via: spegne(3, HX, HY, 0.75) }]; const ax = 0.906, ay = 0.423; for (let i = 0; i < 11500; i++) {
        let x, y; const fascia = i % 5 < 3; if (fascia) { const u = (r() - 0.5) * 2700, v = gauss(r) * (70 + 90 * r()); x = 1110 + u * ax - v * ay; y = 500 + u * ay + v * ax; } else { x = CX + (r() - 0.5) * 2500; y = CY + (r() - 0.5) * 1500; }
        let h = r(), tipo = 0; while (tipo < 4 && h > TIPI[tipo][0]) h -= TIPI[tipo++][0]; const q = r(), f = clamp((fascia ? 0.05 : 0.06) + 0.9 * q ** (fascia ? 11 : 7) * (tipo === 4 ? 0.7 : 1), 0, 1); if (Math.hypot(x - HX, y - HY) < 34) continue; stelle.push({ x, y, c: TIPI[tipo][1].map((v) => v * (0.88 + 0.12 * r())), f, a: 1.0 + 3 * f, via: spegne(tipo, x, y, r()) }); }
      N.stelle = new Viva(s, stelle.length, 8); N.astri = new Viva(s, 900, 9); N.archi = new Fili(s, 1500, MA, { ordine: 8 });
      N.anelli = new Fili(s, NA, 241, { chiusi: true, ordine: 9 }); N.tacche = new Fili(s, 60, 2, { ordine: 9 });
      faville = Array.from({ length: 90 }, () => { const a = TAU * r(), d = 470 + 620 * r(); return [Math.cos(a) * d * 1.12, Math.sin(a) * d * 0.78, 0.1 + 0.3 * r() * r(), r(), TIPI[r() < 0.5 ? 1 : 3][1]]; }); N.faville = new Viva(s, 90, 8);
      // le galassie dei due eoni che si attraversano: piccole spirali, ognuna girata a modo suo, e una polvere di altre lontane. Al principio di un eone non ce ne sono ancora, e verso la fine non ce ne sono più: resta la luce
      gal = []; for (let e = 0; e < 2; e++) { const [ca, fr] = TINTE[e]; for (let g = 0; g < 60; g++) {
        let x = 0, y = 0; do { x = (r() - 0.5) * 2 * 1500; y = (r() - 0.5) * 2 * 900; } while (Math.hypot(x, y) < 190); const z = -PASSO * (e + 0.3 + 0.36 * r()), gr = 34 + 58 * r() * r() + 18 * r(), n = Math.round(120 + 3.2 * gr), i1 = TAU * r(), i2 = Math.acos(0.25 + 0.75 * r()), i3 = TAU * r(), braccia = r() < 0.7 ? 2 : 3, fredda = r() < 0.62, avv = 3 + 2.5 * r(), c1 = Math.cos(i1), s1 = Math.sin(i1), c2 = Math.cos(i2), s2 = Math.sin(i2);
        for (let i = 0; i < n; i++) { const nucleo = i < n * 0.24, q = nucleo ? 0.16 * Math.abs(gauss(r)) : 0.12 + 0.88 * Math.sqrt(r()), a = nucleo ? TAU * r() : i3 + TAU * Math.floor(r() * braccia) / braccia + avv * q + 0.32 * gauss(r), px = q * Math.cos(a) * gr, py = q * Math.sin(a) * gr, pz = 0.04 * gauss(r) * gr, u = py * c2 - pz * s2, w = py * s2 + pz * c2, b = nucleo ? ca : fredda ? fr : ca; const lu = nucleo ? 0.3 : 0.17 * (1.15 - q); gal.push([x + px * c1 - u * s1, y + px * s1 + u * c1, z + w, e, b.map((v) => 255 * lerp(v, 1, nucleo ? 0.45 : 0.3)), lu * (0.6 + 0.8 * r())]); } }
        for (let i = 0; i < 2600; i++) { const h = r(); gal.push([(r() - 0.5) * 3600, (r() - 0.5) * 2100, -PASSO * (e + 0.22 + 0.5 * r()), e, (h < 0.5 ? fr : ca).map((v) => 255 * lerp(v, 1, 0.4)), 0.05 + 0.26 * r() ** 4]); } }
      N.galassie = new Viva(s, gal.length, 8);
      grani = Array.from({ length: 9000 }, () => { const k = 2 + Math.floor(9 * r() ** 0.62), u = r() ** 0.75; return [k, u, TAU * r(), 0.04 + 0.34 * r() ** 6, r()]; }).map((g) => [Math.min(g[0], 10), ...g.slice(1)]); N.grani = new Viva(s, grani.length, 8);
    },
    posa(K, t) {
      const R = K.app.R, notte = t < NIENTE + 0.3, volo = t > P0, [cx, cy] = centro(t); fondale(K, t, camera({ y: 0.6, p: 0.1 }), { fondo: 0.45 * lerp(1, 0.35, fra(t, FRA + 1, SPENTE + 0.4, UNERA, UNERA + 2.5)) });
      if (notte) {
        const z = zoom(t), bx = CX + (hx(t) - CX) * z, by = CY + (hy(t) - CY) * z, te = TE * z, te2 = 4 * te * te; N.cielo.metti(0, 0, W, H, { uBuco: [bx, by, te], uLuce: [0.14 * (1 - liscio(FRA - 0.1, FRA + 2.3, t)), 0.15 * (1 - liscio(FRA + 0.6, SPENTE - 0.1, t))], uZoom: z });
        // l'equazione della lente: una stella a distanza β dal buco si vede a θ = (β + √(β² + 4θE²))/2, e una seconda volta, più debole, dall'altra parte. Una stella non è un punto: è un dischetto, e ogni sua fetta finisce al suo posto. Così gli archi, e il cerchio, vengono da soli
        const cart = fra(t, CERCHIO - 2.2, CERCHIO - 1.6, CERCHIO + 1.7, CERCHIO + 2.3); let nf = 0, na = 0; const P = N.archi.P, C = N.archi.C, pa = N.astri.p, ca = N.astri.c;
        const arco = (st, v, dx, dy, b, a, lu) => { const f0 = Math.atan2(dy, dx), fm = Math.asin(Math.min(1, a / b)) * (b > a ? 0.9999 : 1); for (let lato = 0; lato < 2; lato++) { if (nf >= 1500) return; for (let u = 0; u < MA; u++) { const w = (b > a ? fm : Math.PI / 2) * Math.sin(Math.PI / 2 * (2 * u / (MA - 1) - 1)) + lato * Math.PI, sb = b * Math.sin(w), h = Math.sqrt(Math.max(0, a * a - sb * sb)), bc = b * Math.cos(w), q = Math.sqrt(bc * bc + te2), th = (bc + q) / 2, dt = (1 + bc / q) / 2, o = nf * MA + u; P[4 * o] = X(bx + th * Math.cos(f0 + w)); P[4 * o + 1] = Y(by + th * Math.sin(f0 + w)); P[4 * o + 2] = 0; P[4 * o + 3] = Math.max(0.02, 2.5 * h * dt); C[4 * o] = st.c[0]; C[4 * o + 1] = st.c[1]; C[4 * o + 2] = st.c[2]; C[4 * o + 3] = lu * v * liscio(0.46 * te, 0.56 * te, th); } nf++; } };
        N.stelle.scrivi((p, c) => stelle.forEach((st, i) => {
          const o = 4 * i, v = 1 - liscio(st.via - 0.3, st.via + 0.3, t); c[o + 3] = 0; if (v <= 0) return; const sx = CX + (st.x - CX) * z, sy = CY + (st.y - CY) * z, dx = sx - bx, dy = sy - by, b = Math.hypot(dx, dy) || 1e-3, q = Math.sqrt(b * b + te2), th = (b + q) / 2, st_ = th / b, x = bx + dx * st_, y = by + dy * st_; if (x < -30 || x > W + 30 || y < -30 || y > H + 30) { if (st_ < 1.12) return; }
          const ar = liscio(1.12, 1.5, st_), zona = 1 - 0.7 * cart * liscio(1300, 1050, x) * liscio(720, 810, y), f = st.f * v * zona; if (ar > 0) arco(st, v * zona * ar * (i ? liscio(0.05, 0.36, b / te) : 1), dx, dy, b, st.a * z, 0.25 + 0.75 * Math.sqrt(st.f)); if (ar >= 1) return;      // una stella qualunque che passa proprio dietro si attenua: se no il suo arco salta da una parte all'altra del buco in pochi fotogrammi
          const grande = st.f > 0.42 && na < 900; if (grande) { const j = 4 * na++; pa[j] = X(x); pa[j + 1] = Y(y); pa[j + 2] = 0; for (let k = 0; k < 3; k++) ca[j + k] = 255 * st.c[k]; ca[j + 3] = 255 * f * (1 - ar) * 0.62; return; }
          p[o] = X(x); p[o + 1] = Y(y); p[o + 2] = 0; for (let k = 0; k < 3; k++) c[o + k] = 255 * st.c[k]; c[o + 3] = 255 * Math.min(1, 1.25 * f) * (1 - ar);
        })); N.stelle.metti(R, PIANO, t, { alto: OVUNQUE, luce: 1.1, grana: 3.3 }); for (let i = na; i < 900; i++) ca[4 * i + 3] = 0; N.astri.scrivi(() => {}); N.astri.metti(R, PIANO, t, { alto: OVUNQUE, luce: 1.0, grana: 7.4 });
        if (nf) { N.archi.scrivi(() => {}); N.archi.metti(R, PIANO, t, { alto: OVUNQUE, luce: 0.78, grosso: 1, minimo: 1.9, quanti: nf }); }
      }
      // gli anelli. In posizione 0 il primo, quello nato dal buco nero; in fondo l'orlo del buco nero che evapora
      const nel = volo ? strada(t) : 0, cam = (tt) => camera({ y: 0, p: 0, z: 3.2, D: LONTANO, G: [0, 0, 0], dove: [cx / CX - 1, 1 - cy / CY] }), velo = liscio(CHIAMA + 0.2, EONE - 0.1, t), rac = raccolta(t), ord = ordina(t), raggi = Array.from({ length: 11 }, (_, k) => raggio(k, t));
      if (t > E0 - 0.6) {
        const v = volo ? CORSA * (liscio(P0, P1, t) - liscio(F0, F1, t)) / 30 : 0, vede = (k) => (k === 0 ? liscio(N0 + 0.15, N0 + 0.9, t) : liscio(UNERA - 0.2, UNERA + 0.5, t) * aperto(raggi[k], t) * (k > 5 ? lerp(0.6, 1, ord) : 1)), nPose = Math.min(7, quantePose(v * 1.9, 7)), giri = (dx) => { N.anelli.scrivi((P, C) => {
          for (let k = 0; k < NA; k++) { const orlo = k === NA - 1, r = orlo ? raggioB(t) : raggi[k], ok = orlo ? liscio(E0 - 0.3, E0 + 0.5, t) * (1 - liscio(E1 - 0.35, E1, t)) * 0.8 : r < 8500 ? vede(k) : 0, d = LONTANO * R0 / Math.max(r, 0.5), cal = orlo ? BRACE(1 - r / OMBRA) : null, w = (orlo ? 3.6 : 4.2 * clamp(r / R0, 0.32, 5) ** 0.8) * (orlo ? 1 : d / LONTANO), A = k < NA - 1 ? TINTE[Math.min(k, 10)][0] : cal, tin = orlo ? 0 : volo ? lerp(0.55, 0, rac) * (k === 0 ? liscio(UNERA, UNERA + 1.2, t) : 1) : 0, fuori = velo * liscio(319, 401, r), somma = k >= 2 && k < NA - 1 ? lerp(1, k === ULTIMO - 1 ? 1 : 0, liscio(0.55, 1, rac)) : 1;
            for (let u = 0; u < 241; u++) { const q = TAU * u / 240, o = k * 241 + u, sx = cx + Math.cos(q) * r; if (orlo) { P[4 * o] = Math.cos(q) * r + (HX - cx); P[4 * o + 1] = Math.sin(q) * r - (HY - cy); P[4 * o + 2] = 0; } else { P[4 * o] = Math.cos(q) * R0; P[4 * o + 1] = Math.sin(q) * R0; P[4 * o + 2] = LONTANO - d; } P[4 * o + 3] = w; for (let j = 0; j < 3; j++) C[4 * o + j] = orlo ? cal[j] : lerp(PALLIDO[j], lerp(A[j] ** 1.4, 1, 0.12), tin); C[4 * o + 3] = ok * somma * (orlo ? 1 : lerp(1, passa(r, k), 0.7)) * (fuori ? lerp(1, liscio(-0.55, 0.6, Math.cos(q)) * lerp(0.8, 0.35, liscio(330, 660, r)), fuori) : 1); } }
        }); }; giri();
        const cams = nPose <= 1 ? cam(t) : Array.from({ length: nPose }, (_, j) => ({ ...cam(t), G: [0, 0, -v * 0.6 * ((j + 0.5) / nPose - 0.5)] }));
        N.anelli.metti(R, cams, t, { alto: OVUNQUE, luce: 0.72, grosso: 1, minimo: 1.8, vicino: [30, 260] });
        { const q = raggi[0], k = liscio(N0 + 0.2, N0 + 1.2, t) * (1 - liscio(UNERA + 0.4, UNERA + 1.5, t)) + liscio(0.7, 1, rac); if (k > 0) { const z = rac > 0 ? 265 : q; N.chiaro.metti(cx - z - 230, cy - z - 230, cx + z + 230, cy + z + 230, { uC: [cx, cy, z, 0.2 * k], uTinta: [1, 0.74, 0.42] }); } }
        // le tacche: sessanta, senza lancette e senza numeri. Si spengono una per una, girando
        const tk = liscio(N1 - 1.0, N1 + 0.35, t); if (tk > 0 && t < T1 + 0.6) { N.tacche.scrivi((P, C) => { for (let i = 0; i < 60; i++) { const a = TAU * i / 60, s = Math.sin(a), c = Math.cos(a), r1 = raggi[0] - 13, lungo = (i % 15 === 0 ? 58 : i % 5 === 0 ? 40 : 21) * lerp(0.2, 1, tk), k = tk * tacca(i, t); [r1, r1 - lungo].forEach((q, j) => { const o = 2 * i + j; P[4 * o] = s * q; P[4 * o + 1] = c * q; P[4 * o + 2] = 0; P[4 * o + 3] = i % 5 ? 0.8 : 1.15; C[4 * o] = 1; C[4 * o + 1] = 0.88; C[4 * o + 2] = 0.68; C[4 * o + 3] = k * (i % 5 ? 0.62 : 0.95); }); } }); N.tacche.metti(R, cam(t), t, { alto: OVUNQUE, luce: 0.62, grosso: 3.2, minimo: 1.8 }); }
        const fa = fra(t, N0 + 0.7, N1, PASSA - 1.6, PASSA + 0.6); if (fa > 0) { N.faville.scrivi((p, c) => faville.forEach(([x, y, f, h, col], i) => { const g = 1 + 0.012 * (t - N0), a = f * (1 - liscio(PASSA - 2.4 + 2 * h, PASSA - 1.6 + 2 * h, t)); p[4 * i] = x * g; p[4 * i + 1] = y * g; p[4 * i + 2] = 0; for (let j = 0; j < 3; j++) c[4 * i + j] = 255 * col[j]; c[4 * i + 3] = 255 * a; })); N.faville.metti(R, PIANO, t, { alto: OVUNQUE, luce: 1.3 * fa, grana: 3.4 }); }
      }
      // la trama dentro l'anello: prima fredda, poi dal centro sale il colore dell'inizio
      const tr = liscio(COSI - 0.45, COSI + 0.6, t), apre = iride(t), via = 1 - liscio(1.2, 1.34, apre); if (tr > 0 && via > 0) { const q = raggi[0]; N.trama.metti(cx - q, cy - q, cx + q, cy + q, { uC: [cx, cy, q], uVa: [passi(t), 0], uTrama: tr, uSale: lerp(1.0, -0.1, morbido((t - COSI + 0.45) / 2.9)), uCaldo: lerp(-0.02, 1.5, morbido((t - MINU + 0.35) / (NATO - MINU + 0.75))), uApre: apre, uLuce: 0.95 }); }
      // gli eoni e le loro galassie
      if (volo && t > UNERA - 0.4) {
        const E = N.eoni.u.uE.value, forza = (k) => (k === 0 ? 0.4 * liscio(UNERA - 0.2, UNERA + 0.6, t) : 0.6 * liscio(UNERA - 0.2, UNERA + 0.6, t)) * (1 - (k === 10 ? liscio(0, 0.2, rac) : liscio(0.05, 0.8, rac))), onda = fra(t, EONE + 0.9, EONE + 1.8, ETERNO - 0.6, ETERNO + 0.2), v = CORSA * (liscio(P0, P1, t) - liscio(F0, F1, t)) / 30;
        for (let k = 0; k < NA; k++) { const r = k < 11 ? Math.min(raggi[k], 9e3) : 0, d = R0 * LONTANO / Math.max(r, 1), luce = 1 + 0.5 * onda * Math.exp(-(((((t - EONE - 0.9) * 2.1) - (k - 1)) / 1.1) ** 2)); E[k].set(r, k < 11 ? forza(k) * luce * passa(raggi[k], k) * (k > 1 ? lerp(0.85, k < 5 ? 0.62 - 0.12 * (4 - k) : 0.95, ord) : 1) : 0, k < 11 ? 1.6 + 0.012 * r + 0.3 * r * v / Math.max(d, 200) : 0.5, 0); if (k < 11) { N.eoni.u.uA.value[k].set(...TINTE[k][0].map((v) => v ** 1.9)); N.eoni.u.uB.value[k].set(...TINTE[k][1].map((v) => v ** 1.9)); } }
        N.eoni.metti(0, 0, W, H, { uC: [cx, cy], uVena: ord, uVelo: velo, uApre: [iride(t), Math.max(1, raggi[0])] });
        const S = strada(t), g0 = liscio(UNERA + 0.2, UNERA + 1.6, t), g1 = liscio(UNERA + 1.2, UNERA + 2.4, t), basta = 1 - liscio(CHIAMA + 0.1, EONE + 0.5, t); if (basta > 0) {
          N.galassie.scrivi((p, c) => gal.forEach(([x, y, z, e, col, f], i) => { const o = 4 * i, d = LONTANO - S - z, porta = raggi[e], w = d > 40 ? Math.hypot(x, y) * LONTANO / d : 9e9, sx = cx + x * LONTANO / Math.max(d, 40), a = (e ? g1 : g0) * (1 - liscio(porta - 14 - 0.02 * porta, porta - 3, w)) * lerp(1, liscio(1000, 1250, sx), velo), av = t < UNERA + 2.1 ? aperto(w, t) : 1; p[o] = x; p[o + 1] = y; p[o + 2] = z + S; p[o + 3] = 0; c[o] = col[0]; c[o + 1] = col[1]; c[o + 2] = col[2]; c[o + 3] = 255 * f * a * av; }));
          const n = Math.min(5, quantePose(v * 1.3, 6)), cc = n <= 1 ? cam(t) : Array.from({ length: n }, (_, j) => ({ ...cam(t), G: [0, 0, -v * 0.4 * ((j + 0.5) / n - 0.5)] })); N.galassie.metti(R, cc, t, { alto: OVUNQUE, luce: 0.95 * basta, grana: 4.2, vicino: [420, 1050] }); }
        if (ord > 0) { const l = liscio(0.25, 1, ord) * (1 - liscio(0.1, 0.8, rac)); N.grani.scrivi((p, c) => grani.forEach(([k, u, a, f, h], i) => { const o = 4 * i, r = lerp(raggi[k], k < 10 ? raggi[k + 1] : 0, 0.06 + 0.9 * u), x = cx + r * Math.cos(a), col = TINTE[k][h < 0.35 ? 0 : 1], b = r > 318 ? liscio(-0.55, 0.6, Math.cos(a)) : 1; p[o] = X(x); p[o + 1] = Y(cy + r * Math.sin(a)); p[o + 2] = 0; p[o + 3] = 0; for (let j = 0; j < 3; j++) c[o + j] = 255 * lerp(col[j], 1, 0.45); c[o + 3] = 255 * f * b * (k === 10 ? 0.35 * (1 - liscio(0, 0.2, rac)) : 1); })); N.grani.metti(R, PIANO, t, { alto: OVUNQUE, luce: 0.8 * l, grana: 3.1 }); }
      }
    },
    sopra(c, t) {
      // dentro l'ombra è nero davvero: il bagliore del cerchio lì non deve arrivare
      const om = fra(t, CERCHIO - 1.4, CERCHIO - 0.4, SPENTE - 0.7, SPENTE); if (om > 0) { const z = zoom(t), x = CX + (hx(t) - CX) * z, y = CY + (hy(t) - CY) * z, r = 0.53 * TE * z, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(1,2,6,${0.85 * om})`); g.addColorStop(0.86, `rgba(1,2,6,${0.85 * om})`); g.addColorStop(1, 'rgba(1,2,6,0)'); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); }
      // il buco nero che evapora: un alone attorno all'orlo, mai dentro; alla fine una luce piccola, da cui parte l'anello
      const a = liscio(E0 - 0.3, E0 + 0.6, t) * (1 - liscio(E1 - 0.3, E1 + 0.1, t)); if (a > 0) { const r = raggioB(t), q = 1 - r / OMBRA, R1 = r + 60 + 60 * q, k = BRACE(q).map((v) => Math.round(255 * v)).join(','); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(HX, HY, r, HX, HY, R1); for (let i = 0; i <= 8; i++) { const u = i / 8; g.addColorStop(u, `rgba(${k},${a * lerp(0.2, 0.5, q) * (1 - u) ** 2.4})`); } c.fillStyle = g; c.beginPath(); c.arc(HX, HY, R1, 0, TAU); c.arc(HX, HY, r, 0, TAU, true); c.fill(); c.restore(); }
      const l = fra(t, E1 - 0.6, E1 + 0.02, E1 + 0.04, E1 + 0.85); if (l > 0) { const [x, y] = centro(t); lume(c, 0.92 * l, x, y, 120 + 1.1 * nasce(t), '255,206,140'); }
    },
  };
};
