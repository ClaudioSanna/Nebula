// Gli Short che ricominciano senza che si veda: l'ultima immagine è la prima, la frase con cui Rigel finisce continua in quella con cui comincia, la musica alla fine resta in sospeso e si scioglie da capo.
// Solo gli Short (e gli stessi video su Instagram e Facebook), non i film. `giro: true`: niente scheda finale; la voce si taglia dentro una pausa (`taglia`, in secondi della registrazione); la camera si chiude da sola.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// La Via Lattea piegata. La forma è quella misurata con le Cefeidi (Chen e altri 2019, Nature Astronomy 3, 320): piatta fino a 7,7 mila parsec dal centro, poi da una parte sale e dall'altra scende, circa mille parsec a sedicimila.
// `volte` la ingrandisce, e nel video si scrive. Si piega tutto: le stelle, la polvere, la mappa dei bracci
const PIEGA = `uniform float uPiega, uFase, uGiri;
float piega(vec2 p){ return uPiega * 60.0 * pow(max(min(length(p) / 1000.0, 17.0) - 7.72, 0.0), 1.33) * sin(atan(p.y, p.x) + 0.305 - uFase); }
`;
const alta = (K, R, f) => K.U.uPiega.value * 60 * Math.max(Math.min(R / 1000, 17) - 7.72, 0) ** 1.33 * Math.sin(f + 0.305 - K.U.uFase.value), GRADI = Math.PI / 180;
// Nello Short il disco fa un giro solo, esatto: i bracci uno, le stelle più interne due, tre o quattro (sono più svelte). Così alla fine ogni stella è dove stava all'inizio
async function pieghevole(K) {
  const g = K.app.galaxy, U = K.U = { uPiega: { value: 0 }, uFase: { value: 0 }, uGiri: { value: 0 } }, T = await import('three'), cambia = (m, vert, frag) => { Object.assign(m.uniforms, U); for (const [che, L] of [['vertexShader', vert], ['fragmentShader', frag || []]]) for (const [a, b] of L) { if (!m[che].includes(a)) throw new Error('shader cambiato: ' + a); m[che] = m[che].replace(a, b); } m.needsUpdate = true; };
  for (const o of [g.points, ...g.strati]) cambia(o.material, [['void main(){', PIEGA + 'void main(){'], ['-225.0 * uTime / max(length(q.xy), 400.0)', 'uGiri * clamp(floor(7857.0 / max(length(q.xy), 1.0) + 0.5), 1.0, 4.0)'], ['vec3 p = q - uCam;', 'q.z += piega(q.xy); vec3 p = q - uCam;']]);
  const n = 180, P = new Float32Array(2 * (n + 1) ** 2), I = new Uint32Array(6 * n * n); for (let i = 0, k = 0; i <= n; i++) for (let j = 0; j <= n; j++) { P[k++] = 2 * j / n - 1; P[k++] = 2 * i / n - 1; } for (let i = 0, k = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; for (const q of [a, a + 1, b + 1, a, b + 1, b]) I[k++] = q; }
  const G = new T.BufferGeometry(); G.setAttribute('aCorner', new T.BufferAttribute(P, 2)); G.setAttribute('position', G.getAttribute('aCorner')); G.setIndex(new T.BufferAttribute(I, 1)); G.boundingSphere = new T.Sphere(new T.Vector3(), 1e30); g.disco.geometry = G;
  cambia(g.disco.material, [['void main(){', PIEGA + 'out vec3 vN;\nvoid main(){'], ['0.0), p = q - uCam, v = uView * p;', '0.0); q.z = piega(q.xy); vec2 e = vec2(60.0, 0.0); vN = vec3(piega(q.xy - e) - piega(q.xy + e), piega(q.xy - e.yx) - piega(q.xy + e.yx), 120.0); vec3 p = q - uCam, v = uView * p;']],
    [['in vec3 vP;', 'in vec3 vP;\nin vec3 vN;'], ['abs(vP.z)', 'abs(dot(normalize(vN), vP))']]);
  const era = g.update; g.update = function (...x) { const r = era.apply(this, x), a = U.uGiri.value % (2 * Math.PI); for (const o of [g.points, ...g.strati, g.disco]) o.material.uniforms.uGiro.value = a; return r; };
}
// da che parte si guarda la Galassia: `f` gradi attorno al centro (180: dalla parte del Sole, 90: da dove il Sole sta andando). Torna il giro della camera
async function attorno(K) { const { galToEq } = await import('/kosmico/js/astro.js'), M = K.app.find('milkyway'), y = (f) => K.nav.anglesFor(galToEq([Math.cos(f * GRADI), Math.sin(f * GRADI), 0]), M, M.viewDist).yaw, y0 = y(160), d = Math.sin(y(170) - y0) > 0 ? 1 : -1; return (f) => y0 + d * (f - 160) * GRADI; }
// un punto della Galassia (parsec, dal centro) sullo schermo
const vede = (K, x, y, z) => { const u = K.app.galaxy.starU, M = u.uView.value.elements, c = u.uCam.value, p = [x - c.x, y - c.y, z - c.z], v = [0, 1, 2].map((i) => M[i] * p[0] + M[i + 3] * p[1] + M[i + 6] * p[2]); return v[2] < 0 ? [540 * (1 - v[0] * u.uProj.value.x / v[2]), 960 * (1 + v[1] * u.uProj.value.y / v[2]), -v[2]] : null; };
// l'orlo: in oro com'è, tratteggiato dove sarebbe se il disco fosse piatto. In mezzo un velo d'oro, che si accende dalla parte di cui parla Rigel (`su`, `giu`)
function orlo(K, x, o, su = 0, giu = 0, R = 14000) {
  if (o <= 0) return; const n = 180, F = Array.from({ length: n + 1 }, (_, i) => i * 2 * Math.PI / n), A = F.map((f) => vede(K, R * Math.cos(f), R * Math.sin(f), alta(K, R, f))), B = F.map((f) => vede(K, R * Math.cos(f), R * Math.sin(f), 0)), cen = vede(K, 0, 0, 0)[2];
  x.save(); x.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = A[i], b = A[i + 1], p = B[i], q = B[i + 1], v = 0.3 + 0.7 * dolce((cen - a[2]) / 9000 + 0.5), z = alta(K, R, (F[i] + F[i + 1]) / 2), k = z > 0 ? su : giu; x.shadowBlur = 0;
    if (k > 0) { x.fillStyle = '#e8c46a'; x.globalAlpha = o * v * k * 0.3; x.beginPath(); for (const [j, c] of [a, b, q, p].entries()) x[j ? 'lineTo' : 'moveTo'](c[0], c[1]); x.fill(); }
    x.shadowColor = 'rgba(2,3,10,.8)'; x.shadowBlur = 8; x.strokeStyle = '#e8c46a'; x.globalAlpha = o * v; x.lineWidth = 3.6; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); if (i % 2 === 0) { x.strokeStyle = '#f6f4ee'; x.globalAlpha = o * v * 0.6; x.lineWidth = 2.4; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }
  }
  x.restore();
}
// un nome sotto a una galassia vicina, o a noi: un punto (o un cerchietto) d'oro e la scritta, sempre dentro lo schermo
function nome(K, x, p, testo, o, { raggio = 0, sopra = false } = {}) {
  if (!p || o <= 0) return; x.save(); x.globalAlpha = o; x.shadowColor = 'rgba(2,3,10,.95)'; x.shadowBlur = 14; x.font = '700 40px Manrope, sans-serif'; x.fillStyle = x.strokeStyle = '#e8c46a'; if (raggio) { x.lineWidth = 3.4; x.beginPath(); x.arc(p[0], p[1], raggio, 0, 7); x.stroke(); } else { x.beginPath(); x.arc(p[0], p[1], 9, 0, 7); x.fill(); }
  const R = testo.split('|'), l = Math.max(...R.map((r) => x.measureText(r).width)), X = clamp(p[0], 60 + l / 2, 1020 - l / 2), Y = sopra ? p[1] - (raggio || 9) - 22 - (R.length - 1) * 46 : p[1] + (raggio || 9) + 48; x.textAlign = 'center'; for (let j = 0; j < 2; j++) R.forEach((r, i) => x.fillText(r, X, Y + i * 46)); x.restore();
}
const fra = (t, a, b, d = 0.5) => dolce((t - a) / d) * (1 - dolce((t - b) / d));
const SGR = [16900, 2460, -6340], LMC = [-540, -41300, -27200];      // le due galassie vicine, in parsec dal centro (le distanze e le direzioni sono quelle dell'app)

export const GIRI = [
  { id: 'piega', giro: true, rubrica: 'Da vicino', nota: 'la piega è ingrandita 3 volte', titolo: 'La Via Lattea|è storta', titoloFine: 3.4, bagliore: 0.42, colonna: 'giro', invito: ['Esplora la Galassia', 'kosmico.app', 'È gratis: il link è nel profilo'], invitoDa: 27,
    voci: [{ k: '9nd3cajk7i', taglia: [1.68, 11.1] }, { k: '2dutfit5ln', taglia: [0, 6.85] }, { k: 'cv3tj9ckv6', taglia: [0, 14.6] }, { k: '9nd3cajk7i', taglia: [0, 1.68] }], oro: ['da un lato', 'dall’altro', 'warp,'],
    scena: () => ({
      prepara: async (K) => { await pieghevole(K); K.U.uPiega.value = 3; const g = await attorno(K); K.piano('milkyway', [[0, 0.92, g(162.5), 0.085], [6.7, 0.9, g(170), 0.1], ['La piega', 0.93, g(182), 0.24], ['e non è', 1.0, g(172), 0.64], ['come la Nana', 1.22, g(116), 0.42], ['che tira', 1.24, g(111), 0.44], ['e legate', 1.02, g(146), 0.17]]); },
      passo: (K, t) => { K.U.uGiri.value = -2 * Math.PI * t / K.D; },
      sopra: (K, x, t) => { const q = K.quando, su = q('da un lato'), giu = q('dall’altro'), via = q('La causa'); orlo(K, x, Math.max(fra(t, 1.2, via - 0.6, 0.8), 0.85 * fra(t, q('il disco esterno') + 0.5, q('più debolmente'), 0.7)), 0.45 * dolce((t - su) / 0.5) + 0.55 * fra(t, su, giu), 0.45 * dolce((t - giu) / 0.5) + 0.55 * fra(t, giu, q('come la tesa'))); nome(K, x, vede(K, ...SGR), 'Nana del Sagittario', fra(t, q('come la Nana'), q('il disco esterno'), 0.6), { raggio: 58 }); nome(K, x, vede(K, ...LMC), 'Grande Nube di Magellano', fra(t, q('la Grande'), q('il disco esterno'), 0.6), { raggio: 74 }); },
    }) },
];
