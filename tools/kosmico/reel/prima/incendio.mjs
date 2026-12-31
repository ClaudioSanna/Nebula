// 80–92 s · L'incendio. Un fuoco solo che cambia natura: la riga dove i due fogli si sono toccati brucia bassa da un bordo all'altro; poi il fuoco corre a raccogliersi in un punto e diventa una pira; dalla pira salgono le scintille, rallentano, si fermano, e ricadono in lunghi fili d'oro, come i salici dei fuochi d'artificio: la loro luce arriva sulla parete dell'affresco.
// Le fiamme sono aria calda calcolata davvero (fuoco.mjs), al rallentatore; qui le si colora. Due strati, uno davanti e uno dietro (lo stesso fuoco di poco prima, allo specchio), perché abbiano spessore.
import * as THREE from 'three';
import { Nuvola, Viva, Fili, PIANO, OVUNQUE, X, Y, fondale, vuota, scrivi, alone, pista, fra, lerp, clamp, liscio, dolce, mulberry32, gauss, TAU, W, H } from './base.mjs';
import { fuoco, rumore } from './fuoco.mjs';
const L = 480, A = 200, CELLA = 4, TERRA = 776, CX = 1240, RIGA = 760;      // la griglia dell'aria, larga quanto il quadro; dove poggia; il centro della pira; la quota della riga
const LEGNI = [[1062, 768, 1392, 764, 17], [1078, 752, 1322, 700, 15], [1404, 754, 1160, 690, 16], [1112, 740, 1376, 733, 14], [1172, 760, 1262, 640, 12], [1322, 758, 1226, 626, 13], [1034, 770, 1196, 752, 11], [1444, 771, 1286, 750, 12]];
const V = /* glsl */ `precision highp float; in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.5, 1.0); }`, F = /* glsl */ `precision highp float; precision highp int; layout(location = 0) out vec4 o;
uniform sampler2D uAria; uniform vec2 uMisura; uniform float uT, uFiamme, uBrace, uLegni, uRiga, uCielo; uniform vec4 uLegno[${LEGNI.length}]; uniform float uGrosso[${LEGNI.length}];
float caso(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float rumore(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(caso(i), caso(i + vec2(1.0, 0.0)), f.x), mix(caso(i + vec2(0.0, 1.0)), caso(i + 1.0), f.x), f.y); }
float nube(vec2 p){ return 0.56 * rumore(p) + 0.29 * rumore(p * 2.07 + 5.1) + 0.15 * rumore(p * 4.3 + 9.7); }
// il calore letto fra una casella e l'altra con una curva liscia: i contorni delle lingue vengono netti anche ingranditi
vec2 aria(vec2 q){ q -= 0.5; vec2 i = floor(q), f = q - i, w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3, n = vec2(${L}.0, ${A}.0); vec2 p0 = (i - 0.5 + w1 / a) / n, p1 = (i + 1.5 + w3 / b) / n;
  return (texture(uAria, p0).rg * a.x + texture(uAria, vec2(p1.x, p0.y)).rg * b.x) * a.y + (texture(uAria, vec2(p0.x, p1.y)).rg * a.x + texture(uAria, p1).rg * b.x) * b.y; }
// i colori di un corpo caldo, dal rosso scuro all'oro: mai il bianco
vec3 corpo(float t){ vec3 c = mix(vec3(0.0), vec3(0.085, 0.009, 0.002), smoothstep(0.03, 0.16, t)); c = mix(c, vec3(0.42, 0.066, 0.009), smoothstep(0.13, 0.34, t)); c = mix(c, vec3(0.86, 0.28, 0.035), smoothstep(0.3, 0.6, t)); return mix(c, vec3(0.98, 0.56, 0.16), smoothstep(0.56, 0.98, t)); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uMisura.y - gl_FragCoord.y) * vec2(${W}.0, ${H}.0) / uMisura, q = vec2(p.x, ${TERRA}.0 - p.y) / ${CELLA}.0; vec3 k = vec3(0.0);
  // il cielo della notte, sopra l'orizzonte
  k += uCielo * vec3(0.0018, 0.0032, 0.0075) * smoothstep(${RIGA}.0 + 6.0, ${RIGA}.0 - 2.0, p.y) * (0.45 + 0.9 * smoothstep(100.0, ${RIGA}.0, p.y));
  float su = smoothstep(${TERRA}.0 - 1.0, ${TERRA}.0 - 20.0, p.y); vec2 m = vec2(rumore(p / 26.0 + vec2(0.0, uT * 5.0)), rumore(p / 26.0 + vec2(40.0, uT * 5.0))) - 0.5; q += m * 0.9;
  float dietro = aria(vec2(${(2 * CX / CELLA).toFixed(1)} - q.x, q.y * 1.12)).g, davanti = aria(q).r;
  vec3 fuoco = corpo(dietro) * 0.42 * (1.0 - 0.7 * smoothstep(0.1, 0.5, davanti)) + corpo(davanti) * 0.9; k += fuoco * uFiamme * su;
  // la riga: brace viva, che respira piano
  float dx = p.x - ${CX}.0, d = abs(p.y - ${RIGA}.0), vivo = nube(vec2(p.x / 95.0, uT * 0.5)), r = uRiga * mix(0.62 + 0.75 * vivo, 0.12 + 1.5 * vivo * vivo, uFiamme), gr = mix(1.0, 0.5 + 2.6 * rumore(vec2(p.x / 38.0, 3.0 + uT * 0.4)), uFiamme); k += r * (vec3(0.95, 0.42, 0.09) * exp(-d * d / (6.5 * gr)) + vec3(0.30, 0.060, 0.010) * exp(-d * d / (160.0 * gr)));
  // la terra davanti prende luce, e sfuma nel buio
  float gx = 0.0; for (int i = -8; i <= 8; i++){ float j = float(i) / 3.4; gx += texture(uAria, vec2((p.x / ${CELLA}.0 + float(i) * 7.0) / ${L}.0, 7.5 / ${A}.0)).r * exp(-j * j) * 0.166; } float g = max(p.y - ${RIGA}.0, 0.0); k += (gx * uFiamme + 0.16 * uRiga) * vec3(0.30, 0.062, 0.010) * exp(-g / 60.0) * step(${RIGA}.0, p.y) * (0.45 + 0.9 * nube(p * vec2(0.012, 0.06)));
  // i legni: scuri contro la fiamma, con le crepe accese
  if (uLegni > 0.0 && abs(dx) < 260.0 && p.y > 590.0 && p.y < 800.0) for (int i = 0; i < ${LEGNI.length}; i++){ vec4 a = uLegno[i]; vec2 e = a.zw - a.xy, s = p - a.xy; float l = length(e), h = clamp(dot(s, e) / (l * l), 0.0, 1.0), v = (s.x * e.y - s.y * e.x) / l, gr = uGrosso[i] * (0.86 + 0.3 * rumore(vec2(h * 7.0, float(i) * 9.0))) , dd = length(s - e * h) - gr, c = smoothstep(1.6, -1.6, dd) * uLegni; if (c <= 0.0) continue;
    float buccia = nube(vec2(h * l / 15.0, v / 5.0 + float(i) * 13.0)), crepa = smoothstep(0.13, 0.0, abs(buccia - 0.5)) * smoothstep(0.44, 0.8, nube(vec2(h * l / 44.0 + float(i) * 5.0, uT * 0.35))), tondo = 1.0 - pow(abs(v) / gr, 2.0) * 0.6; vec3 legno = vec3(0.016, 0.005, 0.002) * tondo + vec3(0.30, 0.066, 0.010) * smoothstep(-7.0, 0.5, dd) * 0.42 * uBrace * smoothstep(0.35, 0.65, nube(p / 17.0 + vec2(0.0, uT * 0.8))) + corpo(0.6 * crepa) * 0.6 * uBrace; k = mix(k, legno, 0.93 * c); }
  o = vec4(k, 0.8 * uCielo * smoothstep(${RIGA}.0 - 2.0, ${RIGA}.0 + 8.0, p.y));
}`;
class Fuoco {      // un quadro grande quanto lo schermo
  constructor(s) { this.d = new Uint8Array(2 * L * A); this.tex = new THREE.DataTexture(this.d, L, A, THREE.RGFormat, THREE.UnsignedByteType); this.tex.wrapS = THREE.RepeatWrapping; this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.u = { uAria: { value: this.tex }, uMisura: { value: new THREE.Vector2() }, uLegno: { value: LEGNI.map((z) => new THREE.Vector4(...z.slice(0, 4))) }, uGrosso: { value: LEGNI.map((z) => z[4]) } }; for (const k of ['uT', 'uFiamme', 'uBrace', 'uLegni', 'uRiga', 'uCielo']) this.u[k] = { value: 0 };
    this.o = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: V, fragmentShader: F, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false })); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.visible = false; s.B.add(this.o); }
  via() { this.o.visible = false; }
  metti(R, q) { this.o.visible = true; this.u.uMisura.value.set(R.cssW * R.pix, R.cssH * R.pix); for (const k in q) this.u[k].value = q[k]; }
}

export default ({ m }) => {
  const CHI = m('Chi l’ha'), ECP = m('ecpirosi,'), VUOL = m('che vuol'), FUO = m('È il fuoco'), PIRA = m('pira'), PIRO = m('pirotecnico,'), PAR = m('ed era la'), T0 = Math.round((CHI - 0.7) * 30) / 30, DA = CHI - 0.42, ALLA = PAR + 0.05;
  const fot = (t) => (t - T0) * 30, RACC = [fot(CHI + 1.75), fot(ECP - 0.1)], MUORE = [fot(PIRA + 0.35), fot(PIRO + 0.5)], QUANTI = Math.ceil(fot(PIRO + 2.4));      // quando il fuoco corre a raccogliersi, e quando si abbassa
  const raccolto = (f) => dolce((f - RACC[0]) / (RACC[1] - RACC[0])), vivo = (f) => 1 - dolce((f - MUORE[0]) / (MUORE[1] - MUORE[0])), N = {}; let arie, salici, faville;
  // le scintille. Nascono dalla pira, salgono rallentando ognuna verso la sua corona, si fermano, e ricadono lente aprendosi appena: [quando parte, quanto sale, da dove, dove si ferma x e y, quanto si apre, quanto pesa, forza, quando si spegne]
  const dov = (z, t) => { const u = clamp((t - z[0]) / z[1], 0, 1), e = 1 - (1 - u) ** 2.05, s = Math.max(0, t - z[0] - z[1] * 0.92), a = 1 - Math.exp(-s / 0.9); return [lerp(z[2], z[3], dolce(u) ** 1.1) + z[8] * 20 * Math.sin(3.6 * u + z[8]) * (1 - u) * u * 4 + z[5] * a, lerp(RIGA - 70, z[4], e) - 24 * a * z[9] + z[6] * s * s / (0.8 + s)]; };
  return {
    nome: 'incendio', da: DA, a: ALLA, N, peso: (t) => liscio(CHI - 0.4, CHI + 0.2, t),
    crea(K, s) {
      const cel = CX / CELLA, r = mulberry32(88), largo = (f) => lerp(420, 50, raccolto(f) ** 0.5);
      arie = fuoco({ L, A, quanti: QUANTI, prima: 46, seme: 3, brucia: (x, f) => { const w = largo(f); return (1 - liscio(w * 0.72, w * 1.15, Math.abs(x - cel))) * lerp(0.6, 1, raccolto(f)) * vivo(f); }, forza: (f) => lerp(0.12, 0.13, raccolto(f)), freddo: (f) => lerp(0.066, 0.043, raccolto(f)) * lerp(1.5, 1, vivo(f)), alto: (f) => lerp(1, 5, raccolto(f)), tira: (f) => { const g = raccolto(f); return { v: lerp(0.95, 3.5, g), x: cel, w: lerp(700, 76, g ** 0.35), h: lerp(8, 60, g), m: lerp(0.55, 1, g), s: 0.2 * liscio(0, 0.25, g) }; } });
      N.fuoco = new Fuoco(s); N.stelle = new Nuvola(s, 260, 6); const S = vuota(260); for (let i = 0; i < 260; i++) scrivi(S, i, [X(W * r()), Y((RIGA - 40) * r() ** 1.15), 0], 0, r() < 0.7 ? [0.72, 0.82, 1] : [1, 0.86, 0.7], 0.12 + 0.5 * r() ** 5, null); N.stelle.forme(S);
      const CORONE = [[150, 265, 26], [400, 150, 44], [690, 230, 30], [905, 105, 46], [1130, 235, 30], [1330, 85, 48], [1560, 215, 34], [1790, 130, 42], [1010, 380, 18], [540, 345, 18], [1700, 400, 20]]; salici = []; CORONE.forEach(([x, y, n], c) => { const arriva = PIRO + 0.5 + (x < CX ? 0.62 : 0.22) * Math.abs(x - CX) / 900 + 0.3 * (r() - 0.5); for (let i = 0; i < n; i++) { const sale = 1.75 + 0.65 * r(), a = TAU * r(), q = Math.sqrt(r()); salici.push([arriva - sale + 0.2 * gauss(r), sale, CX + 62 * gauss(r), x + 62 * gauss(r), y + 40 * gauss(r), 190 * Math.cos(a) * (0.15 + 0.85 * q), 150 + 130 * r(), 0.3 + 0.7 * r() ** 1.4, gauss(r), 1.4 * Math.sin(a) + 0.8, r()]); } });
      N.salici = new Fili(s, salici.length, 36, { ordine: 9 }); faville = Array.from({ length: 90 }, () => [r(), 1.3 + 1.1 * r(), gauss(r), gauss(r), r(), r()]); N.faville = new Fili(s, faville.length, 7, { ordine: 9 });
    },
    posa(K, t) {
      const R = K.app.R, f = fot(t), g = raccolto(f), n = L * A; fondale(K, t, camera0, { fondo: 0.45 * (1 - liscio(PIRO + 0.1, PIRO + 1.3, t)) });
      // il fuoco di adesso, e quello di poco prima per lo strato di dietro
      const leggi = (ff, k) => { ff = clamp(ff, 0, QUANTI - 1); const i = Math.min(QUANTI - 2, Math.floor(ff)), u = ff - i, a = i * n, b = a + n, D = N.fuoco.d; if (u < 0.02) for (let o = 0; o < n; o++) D[2 * o + k] = arie[a + o]; else for (let o = 0; o < n; o++) D[2 * o + k] = arie[a + o] * (1 - u) + arie[b + o] * u; }; leggi(f, 0); leggi(f - 21, 1); N.fuoco.tex.needsUpdate = true;
      N.fuoco.metti(R, { uT: t, uFiamme: liscio(CHI - 0.35, CHI + 0.7, t) * (1 - liscio(PIRO + 0.1, PIRO + 1.05, t)), uBrace: 1 - liscio(PIRO + 0.1, PIRO + 1.0, t), uLegni: liscio(0.55, 0.95, g) * (1 - liscio(PIRO + 0.35, PIRO + 1.1, t)), uRiga: lerp(1, 0.0, liscio(CHI + 0.5, ECP - 0.1, t)), uCielo: 0.9 * fra(t, ECP - 0.4, FUO, PIRO + 0.2, PIRO + 1.4) });
      N.stelle.metti(R, PIANO, t, { alto: OVUNQUE, luce: 0.5 * fra(t, ECP, FUO + 0.6, PIRO + 0.2, PIRO + 1.3), grana: 3.4 });
      // le faville che ogni fuoco di legna manda su: poche, brevi
      const fa = liscio(ECP - 0.3, ECP + 1, t) * (1 - liscio(PIRO - 0.2, PIRO + 0.8, t)); if (fa > 0) { N.faville.scrivi((P, C) => faville.forEach(([h, vita, g1, g2, q, k], i) => { const giro = t / vita + h, c = Math.floor(giro), u = giro - c, r1 = Math.sin(c * 12.9 + i * 4.7) * 0.5, forza = liscio(0, 0.12, u) * (1 - liscio(0.55, 1, u)); for (let j = 0; j < 7; j++) { const w = Math.max(0, u - j * 0.016), o = i * 7 + j, x = CX + (g1 * 46 + r1 * 60) * (1 + 0.5 * w) + 26 * Math.sin(w * 5 + g2 * 3) * w, y = 700 - (330 + 260 * q) * w ** 0.85; P[4 * o] = X(x); P[4 * o + 1] = Y(y); P[4 * o + 2] = 0; P[4 * o + 3] = 1; C[4 * o] = 1; C[4 * o + 1] = lerp(0.62, 0.3, u); C[4 * o + 2] = 0.16; C[4 * o + 3] = forza * (1 - j / 6) * (0.4 + 0.6 * k); } })); N.faville.metti(R, PIANO, t, { alto: OVUNQUE, luce: 0.9 * fa, grosso: 2.6, minimo: 1.8 }); }
      // i salici
      if (t > PIRA - 0.6) { const M = 36, spegne = PIRO + 2.55; N.salici.scrivi((P, C) => salici.forEach((z, i) => {
        const ta = z[0] + z[1], cade = liscio(ta - 0.2, ta + 0.7, t), coda = lerp(0.13, 1.75, cade), da = lerp(t - coda, Math.max(t - coda, ta - 0.1), cade), forza = z[7] * liscio(z[0], z[0] + 0.35, t) * (1 - liscio(spegne - 1.0 + 0.7 * z[10], spegne + 0.1 + 0.6 * z[10], t));
        for (let j = 0; j < M; j++) { const u = j / (M - 1), tt = Math.max(z[0], lerp(t, da, u)), [x, y] = dov(z, tt), o = i * M + j, k = (1 - u) ** 1.35; P[4 * o] = X(x); P[4 * o + 1] = Y(y); P[4 * o + 2] = 0; P[4 * o + 3] = 1 - 0.35 * u; C[4 * o] = 1; C[4 * o + 1] = lerp(0.74, 0.34, u); C[4 * o + 2] = lerp(0.34, 0.07, u); C[4 * o + 3] = forza * k * (1 + 0.8 * Math.exp(-u * 26)); }
      })); N.salici.metti(R, PIANO, t, { alto: OVUNQUE, luce: 0.62, grosso: 2.7, minimo: 1.8 }); }
    },
    sopra(c, t) { const g = raccolto(fot(t)), a = g * lerp(0.25, 1, vivo(fot(t))) * (1 - liscio(PIRO + 0.4, PIRO + 1.6, t)); alone(c, 0.08 * a, CX, 540, 560, '255,120,40'); },
  };
};
const camera0 = { ...PIANO };
