// Le scie. Con la posa (vedi regia.mjs) un fotogramma è la media di più istanti: le cose grandi si sfumano bene, ma una stella vicina fra un istante e l'altro salta di dieci o cento pixel e lascia una fila di puntini.
// Qui ogni punto (stelle, galassie lontane, fasce) si disegna come il segmento che ha percorso dall'istante di prima: due conti nello shader, uno con la camera di adesso e uno con quella di prima, e la media esatta lungo il tratto. I segmenti si attaccano senza nodi.
// L'app non cambia: gli shader si modificano solo qui, mentre si gira. Anche la media degli istanti si fa qui, nella scheda grafica, sulla luce prima dei toni: come sulla pellicola.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VISTA = [['uCam', 'vec3'], ['uView', 'mat3'], ['uCamRel', 'vec3'], ['uViewFromEq', 'mat3']], LUNGO = 260;
const VERTICI = (nomi) => `
uniform vec2 uMezzi; flat out vec4 vTratto;
void main(){
  ${nomi.map((n) => `${n}_ = ${n}P;`).join(' ')} istante(); vec4 A = gl_Position; bool nascosto = A.z == 2.0;
  ${nomi.map((n) => `${n}_ = ${n};`).join(' ')} istante(); vec4 B = gl_Position; vTratto = vec4(0.0); if (B.z == 2.0) return;
  vec2 h = nascosto ? vec2(0.0) : (B.xy / B.w - A.xy / A.w) * uMezzi * 0.5; h *= min(1.0, ${LUNGO / 2}.0 / max(length(h), 1e-6));
  float s = gl_PointSize, t = s + 2.0 * length(h); vTratto = vec4(h.x, -h.y, s, t); gl_PointSize = t; gl_Position.xy = B.xy - h / uMezzi * B.w;
}`;
const COLORI = `
uniform vec2 uMezzi; uniform float uSpinta, uIstanti; flat in vec4 vTratto;
void main(){
  float s = vTratto.z, R = s * 0.5, l = length(vTratto.xy); vec2 q = (gl_PointCoord - 0.5) * vTratto.w;
  if (l < 0.2){ PC = q / s + 0.5; istante(); outColor = V_; return; }
  vec2 u = vTratto.xy / l; float x = dot(q, u); if (abs(dot(q, vec2(-u.y, u.x))) > R || abs(x) > l + R) discard;
  float a = max(-l, x - R), b = min(l, x + R); int N = clamp(int(ceil((b - a) / max(0.18 * s, 0.4))), 1, 12); float d = (b - a) / float(N); vec4 S = vec4(0.0);
  for (int i = 0; i < N; i++){ PC = (q - u * (a + (float(i) + 0.5) * d)) / s + 0.5; istante(); S += V_; }
  float riga = 2.0 * l * uIstanti; riga /= 1.0 + riga * 4.5 / uMezzi.y;      // la scia intera; quelle lunghissime crescono sempre meno, se no nel punto più veloce lo schermo diventa bianco
  outColor = S * d / (2.0 * l) * pow(1.0 + riga / (0.4 * s), uSpinta);
}`;
const lega = (P, C, K, f) => { const p = P.elements || P, c = C.elements || C, k = K.elements || K; for (const i of P.elements ? P.elements.keys() : ['x', 'y', 'z']) p[i] = k[i] + (c[i] - k[i]) * f; };

// `spinta`: quanto una scia resta viva mentre si allunga. 0 = la luce della stella si spalma tutta sul tratto, come sulla pellicola; 1 = la riga è chiara come la stella ferma
export function scie(app, { stelle = 0.5, altre = 0.2 } = {}) {
  const punti = [], luce = somma(app), nebbia = new Set([app.galaxy.points, ...app.galaxy.strati]); let numero = 0, da = null, istanti = 1;      // la Via Lattea a punti è una nebbia, non una folla di stelle: i suoi punti si toccano già, e farne segmenti costa dieci volte tanto senza che si veda
  for (const scena of [app.R.sceneA, app.R.sceneB]) scena.traverse((o) => {
    const m = o.material; if (nebbia.has(o) || !o.isPoints || !m || !m.uniforms || m.uniforms.uMezzi) return; const nomi = VISTA.filter(([n, t]) => new RegExp(`uniform ${t} ${n};`).test(m.vertexShader)).map(([n]) => n); if (nomi.length !== 2) return;
    let V = m.vertexShader, F = m.fragmentShader; for (const [n, t] of VISTA) if (nomi.includes(n)) V = V.replace(new RegExp(`\\b${n}\\b`, 'g'), n + '_').replace(`uniform ${t} ${n}_;`, `uniform ${t} ${n}, ${n}P; ${t} ${n}_;`);
    F = F.replace(/\boutColor\b/g, 'V_').replace('out vec4 V_;', 'out vec4 outColor; vec2 PC; vec4 V_;').replace(/gl_PointCoord/g, 'PC').replace(/discard;/g, '{ V_ = vec4(0.0); return; }');
    m.vertexShader = V.replace('void main(){', 'void istante(){') + VERTICI(nomi); m.fragmentShader = F.replace('void main(){', 'void istante(){') + COLORI;
    const u = m.uniforms, prima = {}; u.uMezzi = { value: [1, 1] }; u.uSpinta = { value: o === app.stars.points ? stelle : altre }; u.uIstanti = { value: 1 }; for (const n of nomi) { u[n + 'P'] = { value: u[n].value.clone() }; prima[n] = u[n].value.clone(); } m.needsUpdate = true; let ultimo = -1;
    o.onBeforeRender = (gl) => { if (ultimo === numero) return; const c = gl.getContext(), acceso = da !== null && ultimo === numero - 1; u.uMezzi.value = [c.drawingBufferWidth / 2, c.drawingBufferHeight / 2]; ultimo = numero; u.uIstanti.value = istanti; for (const n of nomi) { const P = u[n + 'P'].value; if (acceso) lega(P, u[n].value, prima[n], da); else P.copy(u[n].value); prima[n].copy(u[n].value); } };
    punti.push(o);
  });
  // prima di ogni disegno: `f` dice da che punto del tragitto, fra l'istante di prima (0) e questo (1), l'otturatore è aperto; null = niente scia. Poi: che istante è, e di quanti
  return { punti, segna: (f, j = 1, m = 1) => { numero++; da = f; istanti = m; luce.j = j; luce.m = m; } };
}
// la pellicola: ogni istante aggiunge la sua luce, e solo l'ultimo passa ai toni dello schermo
function somma(app) {
  const out = app.R.out, disegna = out.render.bind(out), q = new FullScreenQuad(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { t: { value: null }, k: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'in vec3 position; in vec2 uv; out vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; in vec2 p; uniform sampler2D t; uniform float k; layout(location = 0) out vec4 o; void main(){ o = vec4(min(max(texture(t, p).rgb, 0.0), 60.0) * k, 1.0); }' })), S = { j: 1, m: 1 }; let pellicola = null;
  out.render = (gl, scrivi, leggi, ...x) => {
    if (S.m === 1) return disegna(gl, scrivi, leggi, ...x); if (!pellicola) pellicola = new THREE.WebGLRenderTarget(leggi.width, leggi.height, { type: THREE.HalfFloatType, depthBuffer: false }); if (pellicola.width !== leggi.width || pellicola.height !== leggi.height) pellicola.setSize(leggi.width, leggi.height);
    const toni = gl.toneMapping, sfondo = gl.getClearColor(new THREE.Color()), alfa = gl.getClearAlpha(); gl.setRenderTarget(pellicola); if (S.j === 1) { gl.setClearColor(0, 0); gl.clear(true, false, false); gl.setClearColor(sfondo, alfa); } gl.toneMapping = THREE.NoToneMapping; q.material.uniforms.t.value = leggi.texture; q.material.uniforms.k.value = 1 / S.m; q.render(gl); gl.toneMapping = toni;
    if (S.j === S.m) disegna(gl, scrivi, pellicola, ...x);
  };
  return S;
}
