// L'inflazione eterna: la trama viola che scorre in fuori da ogni parte (è la stessa del secondo capitolo, e dell'app); dove si ferma si apre una bolla calma, con dentro un universo. Poi le bolle si raddrizzano e diventano le stanze del palazzo di Leibniz:
// una piramide che non ha fondo, vista dall'alto in prospettiva, con la nostra stanza in cima. Alla fine si torna al quadro dell'inizio.
import { dolce, morbido, pista } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
import { TESTA_F } from './motore.mjs';
import { Q0, GAL, mondo, piano } from './quadro.mjs';
const CASA = [1240, 500];      // dove si apre la nostra bolla, e da dove tutto si allontana
const TRAMA = TESTA_F + `precision highp sampler3D; in vec2 px; uniform sampler3D uGrana; uniform vec4 uG; uniform vec2 uC;
void main() {      // le ottave: la più larga sfuma mentre ne nasce una più fine, e lo zoom non finisce mai (è la scala di Shepard, fatta con le immagini). Dal film dell'app (kosmico/js/inizioscena.js)
  vec3 d = vec3((px.x - uC.x) / 960.0, (uC.y - px.y) / 960.0, -1.0); float iz = floor(uG.y), fz = uG.y - iz, tr = 1.0; vec3 s = vec3(0.0);
  for (int i = 0; i < 12; i++) { float t = 0.42 + float(i) * 0.085, v = 0.0, r = 0.0, W = 0.0; vec3 p = d * t;
    for (int k = 0; k < 4; k++) { float q = float(k) - fz, w = smoothstep(-1.0, 0.3, q) * smoothstep(3.0, 1.2, q), n = iz + float(k); vec4 g = texture(uGrana, p * exp2(q) * 0.5 + fract(vec3(n * 0.371, n * 0.617, n * 0.283))); float rd = 1.0 - abs(2.0 * g.r - 1.0); v += w * g.g; r += w * rd * rd * rd; W += w; }
    v /= W; r /= W; float e = smoothstep(0.24, 0.86, r) * smoothstep(0.2, 0.62, v), a = 0.34 * e + 0.012; vec3 c = mix(vec3(0.010, 0.005, 0.07), vec3(0.17, 0.035, 0.62), smoothstep(0.05, 0.62, e)); c = mix(c, vec3(0.46, 0.27, 1.15), 0.85 * smoothstep(0.55, 1.0, e)); s += tr * a * c * 0.85; tr *= 1.0 - a; }
  float l = dot(s, vec3(0.3, 0.3, 0.4)); s *= smoothstep(-0.02, 0.16, l); if (uG.z > 0.5) { l = dot(s, vec3(0.3, 0.3, 0.4)); s = mix(vec3(0.5, 0.17, 0.035), vec3(1.3, 0.82, 0.36), smoothstep(0.08, 0.42, l)) * (0.07 + 2.1 * l); }      // uG.z: la stessa trama, ma calda e calma
  esce = vec4(s * uG.x, 1.0);
}`;
// Lo spazio che si gonfia. Tre immagini ferme della trama, una dentro l'altra, che si ingrandiscono tutte insieme: quando una è diventata sei volte più grande se ne va, e dal fondo ne arriva una nuova. Così si vede crescere, e non ribollire:
// se la trama cambiasse mentre cresce, l'occhio perderebbe il filo. Le tre si danno il cambio un terzo di giro l'una dall'altra, e la somma dei pesi (e dei contrasti) resta sempre la stessa: non c'è un respiro
const CORRE = TESTA_F + `in vec2 px; uniform sampler2D uA, uB, uD; uniform vec3 uZ, uW; uniform vec2 uC; uniform vec4 uG;
vec3 prendi(sampler2D s, float z) { vec2 p = (px - uC) / z + uC; return texture(s, vec2(p.x / 1920.0, 1.0 - p.y / 1080.0)).rgb; }
void main() { vec3 s = prendi(uA, uZ.x) * uW.x + prendi(uB, uZ.y) * uW.y + prendi(uD, uZ.z) * uW.z; float l = dot(s, vec3(0.3, 0.3, 0.4)); s *= uG.y * smoothstep(uG.z, uG.w, l); esce = vec4(s * uG.x, uG.x); }`;
const VOLTE = 6, VA = piano([[119.5, 0.105], [121.5, 0.85], [126.4, 0.85], [133.8, 0.105]]), STRADA = [0]; for (let i = 1; i <= 3200; i++) STRADA.push(STRADA[i - 1] + 0.01 * VA(114 + (i - 0.5) * 0.01));      // `VA`: di quanto si allarga in un secondo (un logaritmo: 0,85 vuol dire più del doppio). Corre su «crescita furiosa», e quando nascono le altre bolle va piano come loro
const strada = (t) => { const u = clamp((t - 114) * 100, 0, 3199.999), i = u | 0; return lerp(STRADA[i], STRADA[i + 1], u - i) / Math.log(VOLTE); };
const SEMI = [23, 104, 1, 143, 7, 76, 18, 159, 31, 109, 128, 15, 132, 98, 9, 70, 141, 158, 0, 65, 103];      // quali trame, in fila: scelte fra centosessanta perché attorno al centro hanno la stessa luce, a ogni ingrandimento. Prese a caso, il viola si accendeva e si spegneva della metà
const FORZA = [0.8, -0.01, 0.1]; let turno = 0;
let seme = 11; const ca = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
// ------------------------------------------------------------------------------------------- le bolle: dove stanno quando sono al massimo (secondo 140,6), quanto sono grandi, quando nascono
const FINO = 140.6, CRESCITA = 0.105, largo = (t) => Math.exp(CRESCITA * (Math.min(t, 142) - FINO)), NOSTRA = piano([[127.45, 0], [130.9, 168], [140.6, 186]]);
const BOLLE = (() => {
  const L = [{ x: 690, y: 330, r: 128, nasce: 134.3, dentro: 2 }], ok = (b) => b.x > -b.r * 0.2 && b.x < 1920 + b.r * 0.2 && b.y > 40 && b.y < 1060 && Math.hypot(b.x - CASA[0], b.y - CASA[1]) > b.r + 186 + 34 && L.every((z) => Math.hypot(z.x - b.x, z.y - b.y) > z.r + b.r + 30);
  for (const r of [118, 108, 100, 94, 88, 82, 76, 70, 66, 62, 58, 54, 50, 46, 43, 40, 38, 36, 34]) for (let k = 0; k < 400; k++) { const b = { x: 1920 * ca(), y: 1080 * ca(), r }; if (ok(b)) { L.push(b); break; } }
  const D = [6, 3, 4, 1, 7, 8, 5, 2, 9, 3, 6, 1, 4, 7, 8, 2]; L.slice(1).forEach((b, i) => { b.nasce = 136.35 + 3.1 * (i / (L.length - 2)) ** 0.9; b.dentro = D[i % D.length]; }); return L;
})();
// ------------------------------------------------------------------------------------------- le stanze: la fila n è n volte più lontana, e ne ha n + 1. In fondo c'è l'orizzonte, e non ci si arriva mai
const CIMA = 150, FONDO = 1078, LARGA = 200, PASSO = 236, LONTANO = 0.19, FILE = 56;
const STANZE = []; for (let n = 0; n < FILE; n++) { const z = 1 + LONTANO * n; for (let i = 0; i <= n; i++) STANZE.push({ n, i, z, x: CASA[0] + (i - n / 2) * PASSO / z, y: FONDO - (FONDO - CIMA) / z, w: LARGA / z, h: LARGA / z * 9 / 16 }); }
STANZE.forEach((s, k) => { if (k) { const h = Math.sin(s.n * 12.9898 + s.i * 78.233) * 43758.5453; s.dentro = 1 + Math.floor((h - Math.floor(h)) * 9); } });
// due stanze vicine non hanno mai lo stesso universo, e anche quando torna lo si vede da un'altra parte: più da vicino, spostato, capovolto, di un altro colore
const TINTE = [[1, 1, 1], [0.78, 0.95, 1.25], [1.22, 0.98, 0.72], [1.05, 0.86, 1.2]], varia = (s) => { const r = (k) => { const h = Math.sin(s.n * 41.37 + s.i * 17.91 + k * 7.77) * 24634.6345; return h - Math.floor(h); }, g = 1.12 + 0.5 * r(1), m = (1 - 1 / g) / 2; return { ingrandito: r(2) < 0.5 ? g : -g, sposta: [(2 * r(3) - 1) * m, (2 * r(4) - 1) * m], tinta: TINTE[Math.floor(r(5) * 4)] }; };
const distingui = () => { const A = (n, i) => (n < 1 || n >= FILE || i < 0 || i > n ? null : STANZE[n * (n + 1) / 2 + i]); for (let giro = 0; giro < 12; giro++) for (let n = 1; n < FILE; n++) for (let i = 0; i <= n; i++) { const s = A(n, i), V = [A(n, i - 1), A(n, i + 1), A(n - 1, i - 1), A(n - 1, i), A(n + 1, i), A(n + 1, i + 1)].filter(Boolean).map((q) => q.dentro); if (s.bolla !== BOLLE[0]) for (let k = 0; k < 9 && V.includes(s.dentro); k++) s.dentro = 1 + s.dentro % 9; } for (const s of STANZE) if (s.n) Object.assign(s, varia(s)); };
// ogni bolla va nella stanza che le costa meno strada
(() => { const n = BOLLE.length, P = STANZE.slice(1, n + 1).map((_, k) => k + 1), tocca = (b, k) => { let v = 0; for (let j = 1; j < 12; j++) { const m = j / 12, x = lerp(b.x, STANZE[k].x, m), y = lerp(b.y, STANZE[k].y, m), X = lerp(CASA[0], STANZE[0].x, m), Y = lerp(CASA[1], STANZE[0].y, m), w = (lerp(2 * b.r, STANZE[k].w, m) + lerp(372, LARGA, m)) / 2 + 12, h = (lerp(2 * b.r, STANZE[k].h, m) + lerp(372, LARGA * 9 / 16, m)) / 2 + 8; v += Math.max(0, 1 - Math.abs(x - X) / w) * Math.max(0, 1 - Math.abs(y - Y) / h); } return v; }, c = (b, k) => Math.hypot(b.x - STANZE[k].x, b.y - STANZE[k].y) ** 1.5 + 6e4 * tocca(b, k); for (let g = 0; g < 60; g++) for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (c(BOLLE[a], P[b]) + c(BOLLE[b], P[a]) < c(BOLLE[a], P[a]) + c(BOLLE[b], P[b])) [P[a], P[b]] = [P[b], P[a]]; BOLLE.forEach((b, i) => { b.stanza = P[i]; STANZE[P[i]].bolla = b; STANZE[P[i]].dentro = b.dentro; }); distingui(); })();
const SPINTA = 154.3, ENTRA = (t) => 1 - (1 - 0.05 * morbido((t - SPINTA) / 7.85)) * (1 - morbido((t - 157.9) / 4.25)), ESCE = (t) => morbido((t - 162.35) / 3.8), ZM = 1920 / LARGA, F = [(CASA[0] * ZM - 960) / (ZM - 1), (CIMA * ZM - 540) / (ZM - 1)];      // ci si avvicina alla stanza in cima: uno zoom attorno a un punto solo, fino a quando il suo filo è il bordo dello schermo
const nebbia = (z) => Math.exp(-(z - 1) / 6) * (1 - liscio(640, 945, FONDO - (FONDO - CIMA) / z)) ** 1.6;      // verso il basso le file si infittiscono: se non si spegnessero, in fondo ci sarebbe un bordo. Un palazzo senza fondo non ce l'ha
export default () => {
  let grana, pozzo;
  const gonfia = (M, t, quanto) => {      // le tre immagini si dipingono una volta sola, quando servono
    const Z = [], W = [], T = [], f = strada(t); for (let i = 0; i < 3; i++) { const c = f + i / 3 + 0.18, n = Math.floor(c), u = c - n, id = 3 * n + i; Z.push(VOLTE ** u); W.push(2 / 3 * Math.sin(Math.PI * u) ** 2); let p = pozzo.find((q) => q.id === id); if (!p) { p = pozzo.reduce((a, b) => (b.usata < a.usata ? b : a)); p.id = id; M.altrove(p.f, () => M.riquadro('trama', { uGrana: grana, uG: [1, 3.3 + 5 * SEMI[id % SEMI.length], 0, 0], uC: CASA }, [0, 0, 1920, 1080])); } p.usata = ++turno; T.push(p.f); }
    M.riquadro('corre', { uA: T[0], uB: T[1], uD: T[2], uZ: Z, uW: W, uC: CASA, uG: [quanto, ...FORZA] }, [0, 0, 1920, 1080]);
  };
  // i nove universi che non sono il nostro: uno rado, uno fitto, uno di un altro colore, uno di sola luce, uno con qualche stella sparsa e nient'altro, uno con una galassia sola, uno dove tutto è lontanissimo, uno di gas azzurro, uno dove le galassie si sono scontrate tutte
  const dipingi = (M) => (i) => {
    const q = { x: 960, y: 540, w: 1920, h: 1080, angolo: 0 }, G = (n, rm, rM, oltre, t, lontane = 1.25) => { const L = []; for (let k = 0; k < 4000 && L.length < n; k++) { const r = rm + (rM - rm) * ca() ** 1.6, g = { x: 1920 * ca(), y: 1080 * ca(), r, tipo: Math.floor(ca() * 12), rollio: 360 * ca(), incl: 15 + 62 * ca(), giro: 6.28 * ca(), oro: 0, tinta: t }; if (L.every((z) => Math.hypot(z.x - g.x, z.y - g.y) > (z.r + r) * lontane * 0.8)) L.push(g); } M.galassie(L, q, oltre); };
    if (i === 1) M.galassie([{ x: 800, y: 400, r: 150, tipo: 1, rollio: 25, incl: 40, giro: 1, tinta: [0.95, 1, 1.1] }, { x: 1140, y: 700, r: 110, tipo: 4, rollio: 0, incl: 20, giro: 0, tinta: [1, 1, 1] }], q, 1.15); if (i === 2) G(64, 60, 130, 1.0, [1.05, 1, 0.95], 1.0);
    if (i === 3) { M.lume(960, 500, 1300, { colore: [0.05, 0.012, 0.075], quanto: 1, cuore: 0, alone: 0.3, velo: 0.9 }); G(13, 110, 190, 1.2, [1.0, 0.5, 1.5], 1.15); } if (i === 4) M.riquadro('trama', { uGrana: grana, uG: [0.62, 2.3, 1, 0], uC: [700, 420] }, [0, 0, 1920, 1080]);
    if (i === 5) { M.lume(1180, 1000, 1500, { colore: [0.03, 0.045, 0.1], quanto: 1, cuore: 0, alone: 0.2, velo: 0.9 }); for (let k = 0; k < 130; k++) { const g = ca() ** 5; M.lume(1920 * ca(), 1080 * ca(), 34 + 60 * g, { colore: [[1, 0.86, 0.68], [0.78, 0.88, 1], [1, 0.7, 0.45]][Math.floor(3 * ca())], quanto: 0.5 + 1.1 * g, cuore: 1, alone: 0.22, velo: 0.02 }); } }
    if (i === 6) M.galassie([{ x: 950, y: 550, r: 370, tipo: 5, rollio: -14, incl: 38, giro: 0.6, tinta: [0.85, 1, 1.2] }], q, 1.1); if (i === 7) G(230, 15, 40, 1.5, [1, 1, 1], 1.5);
    if (i === 8) { for (const [x, y, r, k] of [[620, 420, 820, 0.9], [1290, 660, 900, 0.8], [1010, 300, 560, 0.7], [380, 800, 520, 0.6], [1600, 330, 480, 0.7]]) M.lume(x, y, r, { colore: [0.02, 0.085, 0.15], quanto: k, cuore: 0, alone: 0.3, velo: 0.9, schiaccia: 0.72 }); G(5, 60, 110, 1.0, [0.8, 1.05, 1.2], 1.6); }
    if (i === 9) { M.lume(960, 540, 900, { colore: [0.16, 0.07, 0.02], quanto: 0.8, cuore: 0, alone: 0.5, velo: 0.5 }); M.galassie([{ x: 870, y: 500, r: 250, tipo: 3, rollio: 30, incl: 48, giro: 2.2, tinta: [1.15, 0.95, 0.75] }, { x: 1110, y: 610, r: 210, tipo: 9, rollio: -42, incl: 30, giro: 0.4, tinta: [1.1, 0.95, 0.85] }], q, 1.1); }
  };
  const stanza = (t, s) => {      // una stanza del palazzo, e la bolla che era
    let x = s.x, y = s.y, w = s.w, h = s.h, angolo = 0, filo = 1; const k = dolce((t - 143.2 - 0.028 * s.n) / 0.9), lontana = nebbia(s.z); let c = k * lontana, luce = k * 0.42 * lontana, pieno = dolce((t - 143.2 - 0.028 * s.n) / 0.28), nebbiosa = 1 - lontana, ingrandito = s.ingrandito;
    if (s.bolla) { const b = s.bolla, m = morbido((t - 140.75 - 0.035 * s.n) / 3.1), e = largo(t), g = dolce((t - b.nasce) / 1.5), r = b.r * e * (1 - (1 - g) ** 1.6); if (t < b.nasce) return null; x = lerp(CASA[0] + (b.x - CASA[0]) * e, s.x, m); y = lerp(CASA[1] + (b.y - CASA[1]) * e, s.y, m); h = lerp(2 * r, s.h, m); w = lerp(2 * r, s.w, m); angolo = lerp(r, 0, dolce((m - 0.12) / 0.8)) * (1 - m) ** 0.25; c = lerp(Math.min(1, g * 2.2), lontana, m); luce = lerp(g, 0.42 * lontana, m); pieno = Math.min(1, g * 3.3); nebbiosa *= m; ingrandito *= (b.r / Math.max(r, 0.5)) ** (1 - m); }      // mentre una bolla cresce le galassie non si stirano: restano della stessa misura, ed è il bordo che le scopre
    const spenta = dolce((t - 147.5 - 0.012 * s.n) / 1.3), on = dolce((t - 151.75 - 0.105 * s.n ** 0.8) / 0.75); luce = lerp(luce * (1 - spenta), lontana, on); filo = c * lerp(1, 0.62, spenta) + (lontana - c * 0.62) * on * (spenta > 0 ? 1 : 0); return { x, y, w, h, angolo, universo: s.dentro, ingrandito, sposta: s.sposta, tinta: s.tinta, luce, filo: Math.max(0, filo), pieno, nebbia: nebbiosa, spesso: Math.min(3, Math.max(0.5, 3 * (w / 120) ** 0.7)) };
  };
  const nostra = (t) => {
    const r = NOSTRA(t), m = morbido((t - 140.75) / 3.1); let q = { x: lerp(CASA[0], STANZE[0].x, m), y: lerp(CASA[1], STANZE[0].y, m), w: lerp(2 * r, LARGA, m), h: lerp(2 * r, LARGA * 9 / 16, m) }; q.angolo = lerp(r, 0, dolce((m - 0.12) / 0.8)) * (1 - m) ** 0.25;
    if (t > SPINTA) { const z = ZM ** ENTRA(t), e = ESCE(t); q = { x: F[0] + (STANZE[0].x - F[0]) * z, y: F[1] + (STANZE[0].y - F[1]) * z, w: LARGA * z, h: LARGA * z * 9 / 16, angolo: 0 }; if (e > 0) q = { x: lerp(960, Q0.x, e), y: lerp(540, Q0.y, e), w: lerp(1920, Q0.w, e), h: lerp(1080, Q0.h, e), angolo: 0 }; } return q;
  };
  return {
    nome: 'bolle', da: 116.5, a: 1e4, alone: 0.1, nostra,
    async carica(M) { const { grana: g } = await import('/kosmico/js/inizioscena.js'), i = g(); let r; while (!(r = i.next()).done); grana = M.volume(r.value.image.data, 64); pozzo = [0, 1, 2, 3].map(() => ({ id: -1, usata: 0, f: M.tessera(1920, 1080) })); M.programma('trama', null, TRAMA); M.programma('corre', null, CORRE); M.universi(10, 1024, dipingi(M)); },
    corsa(t) { const d = 1 / 30, a = nostra(t - d / 2), b = nostra(t + d / 2), P = (q) => [[q.x - q.w / 2, q.y - q.h / 2], [q.x + q.w / 2, q.y + q.h / 2]], [p, q] = [P(a), P(b)]; let m = Math.max(Math.hypot(p[0][0] - q[0][0], p[0][1] - q[0][1]), Math.hypot(p[1][0] - q[1][0], p[1][1] - q[1][1])); if (t > 134 && t < 144.6) for (const s of STANZE) if (s.bolla) { const A = stanza(t - d / 2, s), B = stanza(t + d / 2, s); if (A && B) m = Math.max(m, Math.hypot(A.x - B.x, A.y - B.y) + 0.5 * Math.hypot(A.w - B.w, A.h - B.h)); } if (t > 116 && t < 143.5) m = Math.max(m, VA(t) / 30 * 1369); if (t > SPINTA && t < 162.15) m = Math.max(m, Math.abs(ENTRA(t + d / 2) - ENTRA(t - d / 2)) * Math.log(ZM) * 1500); return m; },
    disegna(M, t) {
      M.fondo(1); const tr = dolce((t - 116.55) / 2.3) * (1 - dolce((t - 140.5) / 2.9)); if (tr > 0.002) gonfia(M, t, tr);
      const q = nostra(t), z = t > SPINTA ? ZM ** ENTRA(t) : 1;
      if (t > 134 && t < 162.3) { const L = []; for (const s of STANZE) { if (!s.n || (!s.bolla && t < 143.1)) continue; const c = stanza(t, s); if (!c || c.w < 1 || (c.filo < 0.004 && c.luce < 0.004 && s.z > 9)) continue; if (z > 1) { c.x = F[0] + (c.x - F[0]) * z; c.y = F[1] + (c.y - F[1]) * z; c.w *= z; c.h *= z; c.spesso = Math.min(3, c.spesso * z); if (c.y - c.h / 2 > 1090 || c.x + c.w / 2 < -10 || c.x - c.w / 2 > 1930) continue; } L.push(c); } L.reverse(); M.stanze(L); }
      if (q.w > 1) { const a = Math.min(1, q.w / 30); M.stanze([{ ...q, pieno: a }], { solo: 1 }); mondo(M, t, q, { luce: a * dolce((q.h - 40) / 120), k: (t < 140.75 ? 372 : q.h) / Q0.h }); M.stanze([{ ...q, filo: a, pieno: 0 }], { solo: 2 }); }
    },
  };
};
