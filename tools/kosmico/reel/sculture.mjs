// Le sculture di luce del racconto: nuvole di punti fitte (fino a duecentomila), disegnate dentro la scena dell'app, con il suo bagliore.
// Nell'app le «forme del tempo» (kosmico/js/inizioforme.js) sono fatte per stare in un angolo del telefono. Qui riempiono uno schermo orizzontale: linee sottili e continue, punti piccoli, la parete di dietro più scura di quella davanti.
// Una nuvola passa da una forma all'altra punto per punto. Tutto dipende dal secondo e da nient'altro: niente moti che si sommano, così i pezzi girati in parallelo combaciano.
import * as THREE from 'three';
import { mulberry32, gauss, TAU } from '/kosmico/js/util.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, liscio = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const gira3 = (y, p) => { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(p), d = Math.sin(p); return [a, 0, b, -b * d, c, a * d, -b * c, -d, a * c]; };      // destra, su, indietro (come in inizio.js). y = 90°: si guarda da -x; p > 0: si guarda da sotto

// ------------------------------------------------------------------------------------------- la camera
// { y, p: giro e alzo; G: dove mira; D: quanto è lontana; z: quanto è lungo l'obiettivo (1/tan di mezzo angolo in altezza); dove: [x, y] = di quanto si sposta il centro sullo schermo (1 = mezzo schermo) }
export const camera = (c) => ({ dove: [0, 0], G: [0, 0, 0], z: 3.2, ...c, R: gira3(c.y, c.p) });
// un punto del mondo sullo schermo (in pixel del video) e quanto è lontano
export function proietta(c, q, W, H) { const [x, y, z] = [q[0] - c.G[0], q[1] - c.G[1], q[2] - c.G[2]], R = c.R, d = c.D - (R[6] * x + R[7] * y + R[8] * z), k = c.z / Math.max(d, 1e-3); return { x: W / 2 * (1 + (R[0] * x + R[1] * y + R[2] * z) * k * H / W + c.dove[0]), y: H / 2 * (1 - (R[3] * x + R[4] * y + R[5] * z) * k - c.dove[1]), d, k: k * H / 2 }; }      // k: quanti pixel misura un'unità a quella distanza

// ------------------------------------------------------------------------------------------- la nuvola
const VERTICI = /* glsl */ `precision highp float; precision highp int;
#define TAU 6.2831853
in vec4 aA, aB, aCa, aCb; in vec3 aNa, aNb; in float aS; out vec3 vC;
uniform mat3 uR; uniform vec2 uP, uDove; uniform vec3 uG, uSole; uniform vec4 uAlto, uScola, uFronti, uTinge; uniform float uPx, uD, uT, uMorf, uAlea, uArco, uTrema, uOra, uFut, uLargo, uFronte, uImp, uDa, uLuce, uGrana, uDietro, uGiorno, uOrlo, uOnda, uFine, uPelle, uScala; uniform vec2 uVicino, uAsse; uniform vec3 uCollo, uLente;
void main(){
  float m = smoothstep(0.0, 1.0, clamp(uMorf * (1.0 + uAlea) - aS * uAlea, 0.0, 1.0)), arco = sin(3.14159 * m); vec3 u = fract(sin(vec3(aS * 91.7 + 0.3, aS * 157.3 + 1.7, aS * 53.9 + 4.1)) * vec3(4375.85, 2257.81, 1964.23)) - 0.5;
  vec3 p = mix(aA.xyz, aB.xyz, m) + (u + vec3(-aB.z, 0.0, aB.x) * 0.6) * arco * uArco, N = mix(aNa, aNb, m); float tau = mix(aA.w, aB.w, m); vec4 c = mix(aCa, aCb, m);
  if (uTrema > 0.0) p += uTrema * vec3(sin(uT * 1.7 + aS * 251.0) + 0.6 * sin(uT * 3.1 + aS * 97.0), sin(uT * 1.9 + aS * 173.0) + 0.6 * sin(uT * 2.7 + aS * 61.0), sin(uT * 1.5 + aS * 311.0));
  if (uScola.z > 0.0){      // la sfera scivola via dentro il suo polo sud, restando sulla sua superficie: prima chi è più vicino
    vec3 q = p - vec3(0.0, uScola.x, 0.0); float ra = length(q), th = acos(clamp(-q.y / max(ra, 1e-5), -1.0, 1.0)), k = smoothstep(0.0, 1.0, clamp(uScola.z * 1.7 - 0.7 * th / 3.14159, 0.0, 1.0)), t2 = th * (1.0 - k), lo = atan(q.z, q.x) + uScola.w * k * k * (1.0 - 0.6 * t2);
    p = vec3(0.0, uScola.x, 0.0) + ra * vec3(sin(t2) * cos(lo), -cos(t2), sin(t2) * sin(lo)); c.a *= 1.0 - smoothstep(0.72, 0.98, k);
  }
  vec3 v = uR * (p - uG) * uScala, n = uR * N; float z = uD - v.z, ln = length(N), coperta = 1.0;
  if (uLente.x > 0.0 && v.z < 0.0 && z > 0.05){ float b = length(v.xy) / z, e2 = 4.0 * uLente.x * -v.z / (uD * z), th = 0.5 * (b + sqrt(b * b + 4.0 * e2)); v.xy *= th / max(b, 1e-6); coperta = smoothstep(uLente.y, uLente.z, th * uD / uLente.x); }      // il buco nero sta nel punto a cui si mira
  gl_Position = vec4(v.xy * uP + uDove * z, (z - 0.02) * 0.999, z);
  float faccia = ln > 0.1 ? dot(n / ln, normalize(vec3(-v.xy, z))) : 1.0, luce = mix(uDietro, 1.0, smoothstep(-0.22, 0.22, faccia)) * mix(1.0, smoothstep(0.0, 0.5, abs(faccia)), uOrlo);
  luce *= mix(1.0, 0.1 + 0.9 * smoothstep(-0.2, 0.75, dot(N, uSole)), uGiorno * step(0.1, ln)) * smoothstep(uAlto.x, uAlto.y, p.y) * (1.0 - smoothstep(uAlto.z, uAlto.w, p.y)) * coperta;
  if (uAsse.y > 0.0){ float q = length(p.xz) * uScala / (uD * uAsse.x); luce *= mix(1.0, q * q / (1.0 + q * q), uAsse.y); }      // chi guarda lungo un imbuto vede i punti del fondo tutti uno sull'altro: più sono vicini all'asse, meno luce fanno
  if (uCollo.y > 0.0){      // da una parte del collo l'altra si vede solo attraverso il foro: dove il raggio che va dall'occhio al punto passa per il piano y = 0
    vec3 o = uG + vec3(0.0, 0.0, uD / uScala) * uR; if (o.y * p.y < 0.0) luce *= mix(1.0, 1.0 - smoothstep(uCollo.x * (1.0 - uCollo.z), uCollo.x * (1.0 + uCollo.z), length(mix(o.xz, p.xz, o.y / (o.y - p.y)))), uCollo.y);
  }
  float visto = mix(uFut, 1.0, smoothstep(uOra + uLargo, uOra - uLargo, tau)); vec4 f4 = (vec4(tau) - uFronti) / uOnda; float fronte = uFronte * dot(exp(-f4 * f4), vec4(1.0)) * (1.0 - smoothstep(uFine - 0.12, uFine, tau));
  float imp = uImp * pow(0.5 + 0.5 * cos(TAU * (tau * 1.6 - uT * 0.14 + floor(aS * 7.0) / 7.0)), 30.0) * smoothstep(uDa, uDa + 0.06, tau) * smoothstep(uOra + uLargo, uOra - uLargo, tau);
  float pelle = 1.0 + (uPelle - 1.0) * (step(c.a, 0.062) + 0.35 * step(0.2, c.a));      // il mare e la terraferma: puntini più larghi e meno accesi, che si fondono in una pelle; le righe restano sottili
  float px = uPx * uGrana * (0.6 + 0.8 * c.a) * pelle / max(z, 0.05), s = clamp(px, 1.9, 30.0);      // mai più piccolo di due pixel (e allora meno acceso): sotto, muovendosi scintilla
  vC = mix(c.rgb, uTinge.rgb, uTinge.a) * (0.07 + 1.93 * c.a) * smoothstep(0.0, 0.012, c.a) / (pelle * pelle) * uLuce * luce * (visto + fronte + imp) * min(1.0, px * px / (s * s)) * smoothstep(uVicino.x, uVicino.y, z);
  gl_PointSize = s; if (z < 0.05 || vC.r + vC.g + vC.b < 0.0015) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const PUNTO = /* glsl */ `precision highp float; in vec3 vC; layout(location = 0) out vec4 o; void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float r = dot(c, c); if (r > 1.0) discard; o = vec4(vC * (1.0 - r) * (1.0 - r) * 1.6, 1.0); }`;
const SOMMA = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };

// quello che vale se non si dice altro. grana: quanto è grande un punto; pelle: di quanto si allargano i punti della Terra che non sono righe, perché si fondano invece di scintillare uno per uno; fut: quanta luce resta a ciò che viene dopo `ora`; fronti: dove passano le onde di luce, larghe `onda`, che si spengono prima dell'istante `fine`; vicino: a che distanza dalla camera un punto comincia a vedersi, e da dove si vede per intero; imp: gli impulsi che risalgono (il tempo che scorre), sopra `da`; alto: dove si accende e dove si spegne in altezza; scala: di quanto si ingrandisce il mondo attorno al punto a cui si mira (cadendo dentro una forma grande un centesimo si passa 1/distanza: grana, vicino e largo restano quelli di sempre; la camera si scrive nelle misure vere); collo: [raggio, quanto nasconde, morbidezza] del foro nel piano y = 0; lente: [massa, da, a] piega attorno al punto a cui si mira la luce di chi ci sta dietro, e la nasconde fino a tante masse dal centro (l'ombra e il disco); asse: [raggio, quanto] spegne chi sta vicino all'asse y (il raggio è in proporzione alla distanza da cui si guarda)
// La mossa. Dove si corre, un fotogramma è la somma di più istanti, come in una cinepresa: a `metti` si può dare, invece di una camera, un elenco di camere (quelle da cui si passa mentre l'otturatore è aperto). La luce si divide fra tutte e si somma prima del bagliore. `scala` e `grosso` possono essere funzioni della camera
const copia = (o, scena, nuove) => { const m = o.material.clone(); m.uniforms = nuove; const c = new o.constructor(o.geometry, m); c.frustumCulled = false; c.renderOrder = o.renderOrder; c.matrixAutoUpdate = false; c.visible = false; scena.B.add(c); return c; };
const nuovi = (u) => { const o = {}; for (const k in u) { const v = u[k].value; o[k] = { value: v && v.clone ? v.clone() : v }; } return o; };
function ognuna(chi, cam, v, scrivi) { const L = Array.isArray(cam) ? cam : [cam]; chi.mosse ||= [[chi.o, chi.u]]; while (chi.mosse.length < L.length) { const u = nuovi(chi.u); chi.mosse.push([copia(chi.o, chi.scena, u), u]); } chi.mosse.forEach(([o, u], j) => { o.visible = j < L.length && v.luce > 0.002; if (!o.visible) return; const z = { ...v, luce: v.luce / L.length }; for (const k of ['scala', 'grosso', 'grana']) if (typeof z[k] === 'function') z[k] = z[k](L[j]); scrivi(o, u, L[j], z); }); }
const DI_SOLITO = { morf: 1, alea: 0.55, arco: 0, trema: 0, ora: 2, fut: 0, largo: 0.004, fronti: [-9, -9, -9, -9], fronte: 2.4, onda: 0.0125, fine: 9, vicino: [0.05, 0.3], imp: 0, da: 0, luce: 1, grana: 0.0042, pelle: 1, dietro: 1, giorno: 0, orlo: 0, sole: [0, 0, 1], alto: [-9, -8, 8, 9], scola: [0, 1, 0, 0], tinge: [1, 1, 1, 0], scala: 1, collo: [1, 0, 0.1], asse: [1, 0], lente: [0, 8.5, 10.5] };
export class Nuvola {
  constructor(scena, n, ordine = 8) {
    const g = new THREE.BufferGeometry(), at = (k, c, T, nor) => { const a = new THREE.BufferAttribute(new T(n * c), c, nor); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, r = mulberry32(n + 5); this.n = n; this.scena = scena;
    this.a = { A: at('aA', 4, Float32Array), B: at('aB', 4, Float32Array), Ca: at('aCa', 4, Uint8Array, true), Cb: at('aCb', 4, Uint8Array, true), Na: at('aNa', 3, Int8Array, true), Nb: at('aNb', 3, Int8Array, true), S: at('aS', 1, Float32Array) }; for (let i = 0; i < n; i++) this.a.S.array[i] = r(); this.a.S.needsUpdate = true;
    g.setAttribute('position', this.a.B); g.setDrawRange(0, n); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); const f = (v) => ({ value: v }), V4 = () => f(new THREE.Vector4()), V3 = () => f(new THREE.Vector3()), V2 = () => f(new THREE.Vector2());
    this.u = { uR: f(new THREE.Matrix3()), uP: V2(), uDove: V2(), uG: V3(), uSole: V3(), uAlto: V4(), uScola: V4(), uFronti: V4(), uTinge: V4(), uVicino: V2(), uAsse: V2() }; for (const k of ['uPx', 'uD', 'uT', 'uMorf', 'uAlea', 'uArco', 'uTrema', 'uOra', 'uFut', 'uLargo', 'uFronte', 'uImp', 'uDa', 'uLuce', 'uGrana', 'uDietro', 'uGiorno', 'uOrlo', 'uOnda', 'uFine', 'uPelle', 'uScala']) this.u[k] = f(0); this.u.uCollo = V3(); this.u.uLente = V3();
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTICI, fragmentShader: PUNTO, uniforms: this.u, ...SOMMA, toneMapped: false })); this.o.frustumCulled = false; this.o.renderOrder = ordine; this.o.matrixAutoUpdate = false; this.o.visible = false; scena.B.add(this.o);
  }
  // le due forme fra cui si muove. Si caricano solo quando cambiano
  forme(A, B = A) {
    const met = (lato, F, p, c, n) => { if (this[lato] === F) return; this[lato] = F; p.array.set(F.p); c.array.set(F.c); if (F.n) n.array.set(F.n); else n.array.fill(0); p.needsUpdate = c.needsUpdate = n.needsUpdate = true; };
    const { a } = this; met('fA', A, a.A, a.Ca, a.Na); met('fB', B, a.B, a.Cb, a.Nb); return this;
  }
  via() { for (const [o] of this.mosse || [[this.o]]) o.visible = false; }
  // R: chi disegna (la sua misura in pixel); cam: vedi `camera`, o un elenco di camere (la mossa); t: il secondo
  metti(R, cam, t, q = {}) {
    const h = R.cssH * R.pix; ognuna(this, cam, { ...DI_SOLITO, ...q }, (o, u, cam, v) => {
      u.uR.value.set(...cam.R); u.uP.value.set(cam.z * R.cssH / R.cssW, cam.z); u.uDove.value.set(...cam.dove); u.uG.value.set(...cam.G); u.uD.value = cam.D * v.scala; u.uScala.value = v.scala; u.uCollo.value.set(...v.collo); u.uLente.value.set(v.lente[0] * v.scala, v.lente[1], v.lente[2]); u.uPx.value = cam.z * h / 2; u.uT.value = t; u.uSole.value.set(...v.sole).normalize(); u.uAlto.value.set(...v.alto); u.uScola.value.set(...v.scola); u.uFronti.value.set(...v.fronti); u.uTinge.value.set(...v.tinge);
      u.uMorf.value = v.morf; u.uAlea.value = v.alea; u.uArco.value = v.arco; u.uTrema.value = v.trema; u.uOra.value = v.ora; u.uFut.value = v.fut; u.uLargo.value = v.largo; u.uFronte.value = v.fronte; u.uImp.value = v.imp; u.uDa.value = v.da; u.uLuce.value = v.luce; u.uGrana.value = v.grana; u.uDietro.value = v.dietro; u.uGiorno.value = v.giorno; u.uOrlo.value = v.orlo; u.uOnda.value = v.onda; u.uFine.value = v.fine; u.uPelle.value = v.pelle; u.uVicino.value.set(...v.vicino); u.uAsse.value.set(...v.asse);
    });
  }
}

// Una nuvola i cui punti si riscrivono a ogni posa, tutti, partendo dal secondo: per le cose che non si riducono a passare da una forma a un'altra (fogli che si increspano, stelle dietro a un buco nero, un corridore). `scrivi(fa)`: fa(p, c) riempie i due vettori, p = x, y, z, istante e c = rosso, verde, blu, forza (da 0 a 255), quattro numeri per punto
export class Viva extends Nuvola {
  constructor(scena, n, ordine) { super(scena, n, ordine); this.p = this.a.A.array; this.c = this.a.Ca.array; }
  scrivi(fa) { fa(this.p, this.c); this.a.A.needsUpdate = this.a.Ca.needsUpdate = true; this.fA = null; return this; }
  metti(R, cam, t, q) { super.metti(R, cam, t, { morf: 0, alea: 0, ...q }); }
}

// ------------------------------------------------------------------------------------------- le forme
// una forma: p = x, y, z, istante; c = colore e forza; n = da che parte guarda la superficie (serve a scurire la parete di dietro)
export const vuota = (n) => ({ p: new Float32Array(4 * n), c: new Uint8Array(4 * n), n: new Int8Array(3 * n) }), byte = (x) => clamp(Math.round(x * 255), 0, 255), segno = (x) => clamp(Math.round(x * 127), -127, 127);
export const scrivi = (F, i, p, tau, c, k, N) => { F.p[4 * i] = p[0]; F.p[4 * i + 1] = p[1]; F.p[4 * i + 2] = p[2]; F.p[4 * i + 3] = tau; F.c[4 * i] = byte(c[0]); F.c[4 * i + 1] = byte(c[1]); F.c[4 * i + 2] = byte(c[2]); F.c[4 * i + 3] = byte(k); if (N) { F.n[3 * i] = segno(N[0]); F.n[3 * i + 1] = segno(N[1]); F.n[3 * i + 2] = segno(N[2]); } };
// una nuvola con le stesse posizioni di un'altra ma con altri colori, o spostata: fa(i, p, c) cambia i due vettori
export const ritocca = (F, fa) => { const Q = { p: F.p.slice(), c: F.c.slice(), n: F.n && F.n.slice() }, n = F.p.length / 4; for (let i = 0; i < n; i++) fa(i, Q.p.subarray(4 * i, 4 * i + 4), Q.c.subarray(4 * i, 4 * i + 4), Q.n && Q.n.subarray(3 * i, 3 * i + 3)); return Q; };
// la stessa forma, con i punti presi in un altro ordine: il punto i va dove stava ordine[i]
export const riordina = (F, ordine) => { const n = ordine.length, Q = vuota(n); for (let i = 0; i < n; i++) { const j = ordine[i]; Q.p.set(F.p.subarray(4 * j, 4 * j + 4), 4 * i); Q.c.set(F.c.subarray(4 * j, 4 * j + 4), 4 * i); if (F.n) Q.n.set(F.n.subarray(3 * j, 3 * j + 3), 3 * i); } return Q; };

// I punti di una superficie che gira attorno a un asse, scelti una volta sola: gli stessi punti (stesso istante, stesso angolo) si posano poi su più forme, e quando una forma diventa l'altra ognuno sa dove andare.
// `R`: quanto è larga a ogni istante; `h`: a che altezza sta (servono solo a spargere i punti in modo uniforme). `anelli`: gli istanti disegnati con una riga; `mer`: quanti meridiani; `gal`: da quale istante ci sono galassie, dentro.
// Un punto: [istante, angolo, quanto è lontano dall'asse (1 = sulla parete), forza, tipo (0 riga, 1 meridiano, 2 pelle, 3 galassia), tinta]
export function semina(n, { R, h, anelli, mer = 24, gal = 0.42, seme = 7, a = 0, b = 1, quote = [0.17, 0.17, 0.48, 0.18] }) {
  const r = mulberry32(seme), N = 600, T = (i) => a + (b - a) * i / N, arco = new Float64Array(N + 1), area = new Float64Array(N + 1); for (let i = 1; i <= N; i++) { const ds = Math.hypot(R(T(i)) - R(T(i - 1)), h(T(i)) - h(T(i - 1))); arco[i] = arco[i - 1] + ds; area[i] = area[i - 1] + ds * (0.02 + R(T(i))); }
  const pesca = (c, u) => { u *= c[N]; let l = 0, k = N; while (l < k - 1) { const m = (l + k) >> 1; if (c[m] < u) l = m; else k = m; } return T(l + (u - c[l]) / (c[k] - c[l] || 1)); }, out = [], [q0, q1, q2] = quote.map((q) => Math.round(q * n));
  { const L = anelli.map(([t]) => 0.05 + R(t)), S = L.reduce((x, y) => x + y, 0); anelli.forEach(([t, k = 0.3], j) => { const m = j === anelli.length - 1 ? q0 - out.length : Math.round(q0 * L[j] / S); for (let i = 0; i < m; i++) out.push([t, TAU * (i + 0.5) / m, 1, k, 0, 0]); }); }
  for (let i = 0; i < q1; i++) { const j = i % mer, k = Math.floor(i / mer) + 0.5; out.push([pesca(arco, k / Math.ceil(q1 / mer)), j / mer * TAU, 1, 0.2, 1, 0]); }
  for (let i = 0; i < q2; i++) { let m = -9, t = 0, g = 0; for (let j = 0; j < 3; j++) { const tt = pesca(area, r()), gg = TAU * r(), w = Math.sin(gg * 7 + tt * 21) + Math.sin(gg * 11 - tt * 33 + 1.3) + Math.sin(gg * 17 + tt * 57 + 0.7) + Math.sin(gg * 4 - tt * 45); if (w > m) { m = w; t = tt; g = gg; } } out.push([t, g, 1, 0.05 + 0.075 * Math.max(0, m), 2, 0]); }
  const nidi = Array.from({ length: 150 }, () => [Math.sqrt(r()) * 0.93, TAU * r(), r()]), lo = Math.max(a, gal);
  while (out.length < n) { const s = nidi[Math.floor(r() * nidi.length)], nodo = r() < 0.4; let t = lo + (b - lo) * Math.pow(r(), 0.75); if (nodo) t = lo + (b - lo) * (Math.round((t - lo) / (b - lo) * 7 + s[2]) - s[2]) / 7 + 0.011 * gauss(r); t = clamp(t, lo, b); const f = Math.abs(s[0] + (nodo ? 0.035 : 0.006) * gauss(r)), g = s[1] + (nodo ? 0.035 : 0.008) * gauss(r) / Math.max(0.2, s[0]); out.push([t, g, Math.min(0.97, f), nodo ? 0.4 + 0.35 * s[2] : 0.05, 3, s[2] < 0.5 ? 1 : 2]); }
  return out;
}
const DORO = [1, 0.78, 0.46], BLU = [0.55, 0.72, 1];
// posa i punti seminati su una forma: R(t) e h(t) come sopra; C(t) il colore; K(t) quanto è forte; `asse`: 'y' (il tempo in altezza) o 'x' (il tempo in lungo); `verso`: -1 per averla allo specchio
export function posa(semi, { R, h, C, K = () => 1, asse = 'y', verso = 1, tau = (t) => t, dentro = 1 }) {
  const F = vuota(semi.length), e = 1e-3; semi.forEach(([t, g, f, k, tipo, tin], i) => {
    const ra = R(t) * f, y = h(t) * verso, dR = (R(t + e) - R(t - e)), dh = (h(t + e) - h(t - e)), l = Math.hypot(dR, dh) || 1, cg = Math.cos(g), sg = Math.sin(g), N = tipo === 3 ? null : [cg * dh / l, -dR / l * verso, sg * dh / l]; let c = C(t), q = k * K(t); if (tipo === 3) { const m = Math.max(...c), d = tin === 1 ? DORO : BLU; c = d.map((x, j) => lerp(x * Math.min(1, m * 1.15), c[j], 0.3)); q *= dentro; }
    const p = [ra * cg, y, ra * sg]; if (asse === 'x') scrivi(F, i, [p[1], p[0], p[2]], tau(t), c, q, N && [N[1], N[0], N[2]]); else scrivi(F, i, p, tau(t), c, q, N);
  }); return F;
}
// gli stessi punti su una sfera di raggio r, alta c: `lat(t)` dice a che latitudine finisce ogni istante
export function posaSfera(semi, { r, c, lat, C, K = () => 1 }) { const F = vuota(semi.length); semi.forEach(([t, g, , k, tipo], i) => { const l = lat(t), a = Math.cos(l), N = [a * Math.cos(g), Math.sin(l), a * Math.sin(g)]; scrivi(F, i, [r * N[0], c + r * N[1], r * N[2]], t, C(t), tipo === 3 ? 0 : k * K(t), N); }); return F; }

// la Terra, un punto per ogni casella di una spirale che copre la sfera in modo uniforme: terre color sabbia e bosco, ghiacci chiari, mari appena accennati, coste un poco più accese. La mappa è quella dell'app (rosso: terraferma; verde: quota e aridità; blu: profondità del mare)
export async function terra(n, { r, c, giro = 0 }) {
  const im = new Image(); im.src = '/kosmico/assets/tex/earth.png'; await im.decode(); const W = 2048, H = 1024, t = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, leggi = (lon, lat) => { const X = ((Math.floor((lon / TAU + 0.5) * W) % W) + W) % W, Y = clamp(Math.floor((0.5 - lat / Math.PI) * H), 0, H - 1), i = 4 * (Y * W + X); return [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]; };
  const F = vuota(n), oro = Math.PI * (3 - Math.sqrt(5)), righe = Math.round(n * 0.12), m = n - righe; let i = 0;
  const DG = Math.PI / 180; for (; i < m; i++) {
    const y = 1 - 2 * (i + 0.5) / m, lat = Math.asin(y), lon = (i * oro) % TAU, a = Math.sqrt(1 - y * y), [q, sec, mare] = leggi(lon, lat), terra_ = q > 0.45, e = 0.55 * DG, bordo = [[e, 0], [-e, 0], [0, e], [0, -e]].some(([v, w]) => (leggi(lon + w / Math.max(a, 0.1), lat + v)[0] > 0.45) !== terra_), gl = lat < -60 * DG || (lat > 59.5 * DG && lon > 0 && (lon - TAU) / DG > -74 && (lon - TAU) / DG < -17) || lat > 80 * DG;
    let col, k; if (terra_) { col = gl ? [0.8, 0.92, 1] : [lerp(0.3, 1, liscio(0.05, 0.75, sec)), lerp(0.62, 0.76, liscio(0.05, 0.75, sec)), lerp(0.36, 0.42, sec)]; k = (gl ? 0.34 : 0.26) + (bordo ? 0.2 : 0); } else { col = [0.1, lerp(0.42, 0.24, clamp((mare - 0.2) * 2.5, 0, 1)), 0.85]; k = bordo ? 0.16 : 0.055; }
    const g = lon + giro, N = [a * Math.cos(g), y, -a * Math.sin(g)]; scrivi(F, i, [r * N[0], c + r * N[1], r * N[2]], 0, col, k, N);
  }
  const L = []; for (let j = -5; j <= 5; j++) L.push([0, j * 15 * DG, j ? 0.09 : 0.15]); for (let j = 0; j < 24; j++) L.push([1, j * 15 * DG, 0.07]); const S = L.map(([q, v]) => (q ? 0.5 : Math.cos(v))), tot = S.reduce((z, y) => z + y, 0); let fatti = 0;
  L.forEach(([q, v, k], j) => { const u = j === L.length - 1 ? righe - fatti : Math.round(righe * S[j] / tot); for (let s = 0; s < u; s++, i++) { const w = (s + 0.5) / u, lat = q ? (w - 0.5) * Math.PI : v, g = q ? v : w * TAU, a = Math.cos(lat), N = [a * Math.cos(g), Math.sin(lat), -a * Math.sin(g)]; scrivi(F, i, [r * N[0], c + r * N[1], r * N[2]], 0, [0.62, 0.74, 1], k, N); } fatti += u; });
  return F;
}

// un segno scritto (una cifra, una formula) fatto di punti: si disegna su una tela e si semina dove c'è inchiostro. `carattere`: uno per tutti, o uno per pezzo (in una formula le lettere sono in corsivo e le cifre dritte); `alto`: quanto è alta una lettera maiuscola; `C`: colore. Restituisce anche dove comincia e finisce ogni pezzo
export function glifi(n, { pezzi, carattere, alto, x: X0 = 0, y: Y0 = 0, C = [1, 0.93, 0.8], k = 0.34, seme = 3, spessore = 0.012 }) {
  const px = 420, t = document.createElement('canvas'), x = t.getContext('2d', { willReadFrequently: true }), f = (i = 0) => { x.font = (Array.isArray(carattere) ? carattere[i] : carattere).replace('PX', px + 'px'); x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; }; const larghi = pezzi.map((p, i) => { f(i); return x.measureText(p).width; }); f(); const tot = larghi.reduce((a, b) => a + b, 0), m = x.measureText('H'), alt = m.actualBoundingBoxAscent; t.width = Math.ceil(tot) + 80; t.height = px * 2;
  const z = alto / alt, base = px * 1.35, F = vuota(n), r = mulberry32(seme), lati = []; let cx = 40; const dove = pezzi.map((p, i) => { f(i); x.clearRect(0, 0, t.width, t.height); x.fillText(p, cx, base); const d = x.getImageData(0, 0, t.width, t.height).data, Q = []; for (let j = 3, l = d.length; j < l; j += 4) if (d[j] > 127) Q.push((j - 3) / 4); lati.push([(cx - t.width / 2) * z + X0, (cx + larghi[i] - t.width / 2) * z + X0]); cx += larghi[i]; return Q; });
  const S = dove.reduce((a, q) => a + q.length, 0); let i = 0; const inizio = []; dove.forEach((Q, j) => { inizio.push(i); const u = j === dove.length - 1 ? n - i : Math.round(n * Q.length / S); for (let s = 0; s < u; s++, i++) { const q = Q.length ? Q[Math.floor((s + r()) / u * Q.length) % Q.length] : 0, gx = q % t.width + r() - 0.5, gy = Math.floor(q / t.width) + r() - 0.5; scrivi(F, i, [(gx - t.width / 2) * z + X0, (base - gy) * z + Y0, spessore * gauss(r)], 0, C, Q.length ? k * (0.6 + 0.8 * r()) : 0, null); } });
  inizio.push(n); return Object.assign(F, { lati, inizio });
}
// un ovale di luce, in piedi, con un velo dentro: lo zero, e poi lo specchio. `quanti`: che parte dei punti fa il bordo
export function ovale(n, { a, b, quanti = 0.62, C = [1, 0.95, 0.86], k = 0.5, velo = 0.05, seme = 5, grosso = 0.006 }) {
  const F = vuota(n), r = mulberry32(seme), m = Math.round(n * quanti); for (let i = 0; i < n; i++) { const g = TAU * (i < m ? (i + 0.5) / m : r()), f = i < m ? 1 + grosso * gauss(r) : Math.sqrt(r()); scrivi(F, i, [a * f * Math.cos(g), b * f * Math.sin(g), i < m ? grosso * 0.6 * gauss(r) : 0], 0, C, i < m ? k * (0.5 + r()) : velo * (0.4 + 1.2 * r()), null); } return F;
}
// polvere sparsa in una scatola (o in una sfera, se `palla`)
export function polvere(n, { largo = [1, 1, 1], centro = [0, 0, 0], palla = 0, vuoto = 0, C = (r) => (r() < 0.5 ? [0.7, 0.8, 1] : [1, 0.86, 0.68]), k = 0.2, seme = 9 }) {
  const F = vuota(n), r = mulberry32(seme); for (let i = 0; i < n; i++) { let p; if (palla) { const y = 2 * r() - 1, g = TAU * r(), s = Math.sqrt(1 - y * y), q = Math.cbrt(lerp((vuoto / palla) ** 3, 1, r())) * palla; p = [q * s * Math.cos(g), q * y, q * s * Math.sin(g)]; } else p = largo.map((l) => l * (r() - 0.5) * 2); const h = r(); scrivi(F, i, p.map((v, j) => v + centro[j]), 0, C(r), k * (0.25 + 1.5 * h * h), null); } return F;
}

// ------------------------------------------------------------------------------------------- le scie: linee dritte percorse da una luce, che attraversano tutto senza fermarsi (i neutrini)
// Una scia è un nastro sottile, sempre rivolto a chi guarda, con un punto di luce in testa. (Fatta di punti in fila, quando passava vicino alla camera si vedeva la fila.)
const V_SCIA = /* glsl */ `precision highp float; precision highp int;
in vec4 aDa, aA; in vec3 aC; in vec2 aS; out vec3 vC; out float vL; uniform mat3 uR; uniform vec2 uP, uDove, uMisura; uniform vec3 uG; uniform vec4 uCorpo; uniform float uPx, uD, uT, uLuce, uCoda, uGrana, uTesta;
// un corpo pieno (centro e raggio): dentro la scia si vede a un terzo, dietro quasi niente
float velo(vec3 p){ if (uCorpo.w <= 0.0) return 1.0; vec3 o = vec3(0.0, 0.0, uD), d = uR * (p - uG) - o, c = uR * (uCorpo.xyz - uG) - o; float L = length(d), h = dot(c, d / L), q = uCorpo.w * uCorpo.w - (dot(c, c) - h * h); if (q <= 0.0) return 1.0; float s = sqrt(q), e = 0.05 * uCorpo.w, m = smoothstep(0.0, 4.0 * e * e, q); return mix(1.0, mix(1.0, mix(0.3, 0.06, smoothstep(h + s - e, h + s + e, L)), smoothstep(h - s - e, h - s + e, L)), m); }
vec4 dove(vec3 p){ vec3 v = uR * (p - uG); float z = uD - v.z; return vec4(v.xy * uP + uDove * z, (z - 0.02) * 0.999, z); }
void main(){
  float s = fract(uT * aA.w + aDa.w) * (1.0 + uCoda) - aS.x * uCoda, c = clamp(s, 0.0, 1.0), q = 1.0 - aS.x; vec3 d = aA.xyz - aDa.xyz; vec4 a = dove(aDa.xyz + d * c), b = dove(aDa.xyz + d * (c + 0.001)); float z = a.w;
  float px = uPx * uGrana * (1.0 - 0.6 * aS.x) / max(z, 0.05) * mix(1.0, 2.6, uTesta), g = clamp(px, 1.5, 26.0); vL = aS.y;
  vC = aC * uLuce * velo(aDa.xyz + d * c) * mix(0.62 * q * q, 1.7, uTesta) * step(0.0, s) * step(s, 1.0) * smoothstep(0.0, 0.08, s) * smoothstep(1.0, 0.92, s) * min(1.0, mix(px / g, px * px / (g * g), uTesta)) * smoothstep(0.25, 0.8, z);
  vec2 v = (b.xy / max(b.w, 0.02) - a.xy / max(a.w, 0.02)) * uMisura; v = length(v) > 1e-6 ? normalize(v) : vec2(1.0, 0.0); gl_Position = a; gl_Position.xy += vec2(-v.y, v.x) * aS.y * (1.0 - uTesta) * g / uMisura * a.w;
  gl_PointSize = g; if (uTesta > 0.5 && (z < 0.05 || vC.r + vC.g + vC.b < 0.0015)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`, NASTRO = /* glsl */ `precision highp float; in vec3 vC; in float vL; layout(location = 0) out vec4 o; void main(){ float k = 1.0 - vL * vL; o = vec4(vC * k * k * 1.6, 1.0); }`;
export class Scie {
  // linee: [{ da, a, ritardo (0…1), passo (attraversamenti al secondo), c: colore }]; ognuna è un nastro di `m` pezzi
  constructor(scena, linee, m = 60, ordine = 9) {
    const f = (v) => ({ value: v }), V2 = () => f(new THREE.Vector2()), comuni = { uR: f(new THREE.Matrix3()), uP: V2(), uDove: V2(), uMisura: V2(), uG: f(new THREE.Vector3()), uPx: f(1), uD: f(1), uT: f(0), uLuce: f(0), uCoda: f(0.3), uGrana: f(0.004), uCorpo: f(new THREE.Vector4()) }; this.u = comuni;
    const fai = (testa) => { const L = testa ? [[0, 0]] : Array.from({ length: 2 * (m + 1) }, (_, i) => [(i >> 1) / m, i % 2 ? 1 : -1]), n = linee.length * L.length, g = new THREE.BufferGeometry(), at = (k, c) => { const a = new THREE.BufferAttribute(new Float32Array(n * c), c); g.setAttribute(k, a); return a.array; }, D = at('aDa', 4), A = at('aA', 4), C = at('aC', 3), S = at('aS', 2), I = [];
      linee.forEach((l, j) => L.forEach((z, i) => { const q = j * L.length + i; D.set([...l.da, l.ritardo], 4 * q); A.set([...l.a, l.passo], 4 * q); C.set(l.c, 3 * q); S.set(z, 2 * q); if (!testa && i < 2 * m) I.push(...(i % 2 ? [q, q + 2, q + 1] : [q, q + 1, q + 2])); })); if (!testa) g.setIndex(I); g.setAttribute('position', g.getAttribute('aDa')); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
      const o = new (testa ? THREE.Points : THREE.Mesh)(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: V_SCIA, fragmentShader: testa ? PUNTO : NASTRO, uniforms: { ...comuni, uTesta: f(testa ? 1 : 0) }, ...SOMMA, side: THREE.DoubleSide, toneMapped: false })); o.frustumCulled = false; o.renderOrder = ordine; o.matrixAutoUpdate = false; o.visible = false; scena.B.add(o); return o; };
    this.o = [fai(false), fai(true)];
  }
  via() { for (const o of this.o) o.visible = false; }
  metti(R, cam, t, { luce = 1, coda = 0.3, grana = 0.004, corpo = [0, 0, 0, 0] } = {}) { const u = this.u, h = R.cssH * R.pix; for (const o of this.o) o.visible = luce > 0.002; u.uR.value.set(...cam.R); u.uP.value.set(cam.z * R.cssH / R.cssW, cam.z); u.uDove.value.set(...cam.dove); u.uMisura.value.set(R.cssW * R.pix, h); u.uG.value.set(...cam.G); u.uD.value = cam.D; u.uPx.value = cam.z * h / 2; u.uT.value = t; u.uLuce.value = luce; u.uCoda.value = coda; u.uCorpo.value.set(...corpo); u.uGrana.value = grana; }
}

// ------------------------------------------------------------------------------------------- i fili: linee di luce continue, che restano intere anche da molto vicino (anelli, corde, meridiani, una maglia)
// Ogni filo è un nastro sottile sempre rivolto a chi guarda, con i bordi sfumati come i punti delle nuvole. `scrivi(fa)`: fa(P, C, N) riempie i vettori, un punto per volta: P = x, y, z, grossezza (1 = quella chiesta in `metti`); C = rosso, verde, blu, forza (forza 1 = una riga piena); N = da che parte guarda la parete a cui il filo appartiene (0, 0, 0 se non serve)
const V_FILO = /* glsl */ `precision highp float; precision highp int;
in vec4 aP, aC; in vec3 aV, aN; in float aL; out vec3 vC; out float vL; uniform mat3 uR; uniform vec2 uP, uDove, uMisura, uVicino; uniform vec3 uG, uCollo; uniform vec4 uAlto, uTinge; uniform float uPx, uD, uScala, uLuce, uGrosso, uDietro, uMinimo;
void main(){
  vec3 p = aP.xyz, v = uR * (p - uG) * uScala, w = uR * aV, n = uR * aN; float z = uD - v.z, zz = max(z, 0.02); vec2 d = (w.xy * zz + v.xy * w.z) * uP * uMisura; d = length(d) > 1e-12 ? normalize(d) : vec2(1.0, 0.0);
  float px = uPx * uGrosso * aP.w / zz, g = clamp(px, uMinimo, 60.0), ln = length(aN), faccia = ln > 0.1 ? dot(n / ln, normalize(vec3(-v.xy, z))) : 1.0, luce = mix(uDietro, 1.0, smoothstep(-0.22, 0.22, faccia)) * smoothstep(uAlto.x, uAlto.y, p.y) * (1.0 - smoothstep(uAlto.z, uAlto.w, p.y));
  if (uCollo.y > 0.0){ vec3 o = uG + vec3(0.0, 0.0, uD / uScala) * uR; if (o.y * p.y < 0.0) luce *= mix(1.0, 1.0 - smoothstep(uCollo.x * (1.0 - uCollo.z), uCollo.x * (1.0 + uCollo.z), length(mix(o.xz, p.xz, o.y / (o.y - p.y)))), uCollo.y); }
  vL = aL; vC = mix(aC.rgb, uTinge.rgb, uTinge.a) * aC.a * uLuce * luce * min(1.0, px / g) * smoothstep(uVicino.x, uVicino.y, z);
  gl_Position = vec4(v.xy * uP + uDove * z, (z - 0.02) * 0.999, z); gl_Position.xy += vec2(-d.y, d.x) * aL * g / uMisura * zz;
}`;
const FILO = { grosso: 0.0045, luce: 1, vicino: [0.05, 0.3], dietro: 1, alto: [-9, -8, 8, 9], tinge: [1, 1, 1, 0], scala: 1, collo: [1, 0, 0.1], minimo: 1.8 };
export class Fili {
  // L: quanti fili; M: di quanti punti è fatto ognuno; chiusi: l'ultimo punto coincide con il primo (serve a dare la direzione giusta alla giunta)
  constructor(scena, L, M, { chiusi = false, ordine = 8 } = {}) {
    this.scena = scena; const n = L * M, g = new THREE.BufferGeometry(), at = (k, c) => { const a = new THREE.BufferAttribute(new Float32Array(2 * n * c), c); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, f = (v) => ({ value: v }), V2 = () => f(new THREE.Vector2()), V3 = () => f(new THREE.Vector3()), V4 = () => f(new THREE.Vector4()); this.L = L; this.M = M; this.chiusi = chiusi;
    this.a = { P: at('aP', 4), C: at('aC', 4), V: at('aV', 3), N: at('aN', 3), L: at('aL', 1) }; this.P = new Float32Array(4 * n); this.C = new Float32Array(4 * n); this.N = new Float32Array(3 * n); for (let i = 0; i < 2 * n; i++) this.a.L.array[i] = i % 2 ? 1 : -1;
    const I = new Uint32Array(6 * L * (M - 1)); let j = 0; for (let l = 0; l < L; l++) for (let i = 0; i < M - 1; i++) { const q = 2 * (l * M + i); I[j++] = q; I[j++] = q + 1; I[j++] = q + 2; I[j++] = q + 1; I[j++] = q + 3; I[j++] = q + 2; } g.setIndex(new THREE.BufferAttribute(I, 1)); g.setAttribute('position', this.a.P); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    this.u = { uR: f(new THREE.Matrix3()), uP: V2(), uDove: V2(), uMisura: V2(), uVicino: V2(), uG: V3(), uCollo: V3(), uAlto: V4(), uTinge: V4() }; for (const k of ['uPx', 'uD', 'uScala', 'uLuce', 'uGrosso', 'uDietro', 'uMinimo']) this.u[k] = f(0);
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: V_FILO, fragmentShader: NASTRO, uniforms: this.u, ...SOMMA, side: THREE.DoubleSide, toneMapped: false })); this.o.frustumCulled = false; this.o.renderOrder = ordine; this.o.matrixAutoUpdate = false; this.o.visible = false; scena.B.add(this.o);
  }
  scrivi(fa) {
    const { L, M, P, C, N, a, chiusi } = this, p = a.P.array, c = a.C.array, v = a.V.array, n = a.N.array; fa(P, C, N);
    for (let l = 0; l < L; l++) for (let i = 0; i < M; i++) {
      const q = l * M + i, su = i < M - 1 ? q + 1 : chiusi ? l * M + 1 : q, giu = i > 0 ? q - 1 : chiusi ? l * M + M - 2 : q; let x = P[4 * su] - P[4 * giu], y = P[4 * su + 1] - P[4 * giu + 1], z = P[4 * su + 2] - P[4 * giu + 2]; const k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); x *= k; y *= k; z *= k;
      for (let s = 0; s < 2; s++) { const o = 2 * q + s; for (let j = 0; j < 4; j++) { p[4 * o + j] = P[4 * q + j]; c[4 * o + j] = C[4 * q + j]; } for (let j = 0; j < 3; j++) n[3 * o + j] = N[3 * q + j]; v[3 * o] = x; v[3 * o + 1] = y; v[3 * o + 2] = z; }
    }
    for (const k of ['P', 'C', 'V', 'N']) a[k].needsUpdate = true; return this;
  }
  via() { for (const [o] of this.mosse || [[this.o]]) o.visible = false; }
  // quanti: quanti fili si disegnano, a partire dal primo (gli altri non costano niente)
  metti(R, cam, t, q = {}) {
    const h = R.cssH * R.pix, v0 = { ...FILO, ...q }; this.o.geometry.setDrawRange(0, 6 * (this.M - 1) * Math.min(this.L, v0.quanti ?? this.L)); ognuna(this, cam, v0, (o, u, cam, v) => {
      u.uR.value.set(...cam.R); u.uP.value.set(cam.z * R.cssH / R.cssW, cam.z); u.uDove.value.set(...cam.dove); u.uMisura.value.set(R.cssW * R.pix, h); u.uVicino.value.set(...v.vicino); u.uG.value.set(...cam.G); u.uCollo.value.set(...v.collo); u.uAlto.value.set(...v.alto); u.uTinge.value.set(...v.tinge);
      u.uPx.value = cam.z * h / 2; u.uD.value = cam.D * v.scala; u.uScala.value = v.scala; u.uLuce.value = v.luce; u.uGrosso.value = v.grosso; u.uDietro.value = v.dietro; u.uMinimo.value = v.minimo;
    });
  }
}

// una curva liscia fra pochi punti, uguale a quella delle sculture dell'app: serve per il profilo delle forme
export const profilo = (...k) => (t) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, x] = k[i - 1], [b, y] = k[i], m = (j) => { const p = k[Math.max(0, j - 1)], q = k[Math.min(k.length - 1, j + 1)]; return (q[1] - p[1]) / (q[0] - p[0] || 1); }, h = b - a, u = (t - a) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * m(i - 1) + (3 * u2 - 2 * u3) * y + (u3 - u2) * h * m(i); } return k[k.length - 1][1]; };
export { clamp, lerp, liscio };
