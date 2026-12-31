// «Un inizio, ma diverso»: le scene del terzo capitolo del racconto (il copione, con la voce e i cartelli, sta in origini.mjs).
// Due idee: l'universo senza bordo di Hawking e Hartle, che in fondo al tempo si chiude come la Terra al Polo Sud; e l'universo allo specchio di Boyle, Finn e Turok, con un gemello dove il tempo va al contrario.
// Non sono scene dell'app: le sculture sono fatte apposta (sculture.mjs) e si disegnano dentro il motore dell'app, con la sua luce.
// Un filo solo lega tutto: la campana del Big Bang si arrotonda in fondo → il fondo è la Terra vista dal Polo Sud → la Terra scola via nel polo → dal niente nasce un universo piccolo → un «1» che si sbriciola → la polvere si raduna nella formula
// → della formula resta lo zero → lo zero è la cornice dello specchio → da lì escono i due universi → si gira attorno, e si torna davanti allo specchio, che è quello di Alice → di là, la Terra attraversata dai neutrini.
import { curva } from './regia.mjs';
import { W, H } from './testi.mjs';
import { EPOCHE } from '/kosmico/js/inizioforme.js';
import { Nuvola, Scie, camera, proietta, semina, posa, posaSfera, terra, glifi, ovale, polvere, ritocca, riordina, profilo, clamp, lerp, liscio } from './sculture.mjs';
const ORO = '#e8c46a', BIANCO = '#f6f4ee', NERO = '#03040a', DEG = Math.PI / 180, TAU = Math.PI * 2;
const dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, morbido = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const pista = (P) => { const S = [...P].sort((a, b) => a[0] - b[0]); for (let i = 1; i < S.length; i++) if (S[i][0] - S[i - 1][0] < 1e-3) throw new Error(`due punti allo stesso secondo: ${S[i][0]}`); const g = curva(S), t0 = S[0][0], t1 = S[S.length - 1][0]; return (t) => g(clamp(t, t0, t1))[0]; };
const fra = (t, a, b, c, d) => liscio(a, b, t) * (1 - liscio(c, d, t));      // si accende fra a e b, si spegne fra c e d

// ------------------------------------------------------------------------------------------- le forme
const R0 = 0.3, YC = -0.65, T0 = 2 * R0 / 1.9 / 2;      // il fondo tondo è mezza sfera di raggio R0 col centro in YC; sopra (dall'istante T0) la parete parte dritta e poi si allarga
const alt = (t) => -0.95 + 1.9 * t, SU = [[0.26, 0.319], [0.42, 0.388], [0.62, 0.487], [0.82, 0.592], [1, 0.74]];
const TONDA = (() => { const su = profilo([T0, R0], [T0 + 0.03, R0 + 0.0012], ...SU); return (t) => (t < T0 ? Math.sqrt(Math.max(0, R0 * R0 - (alt(t) - YC) ** 2)) : su(t)); })();
const PUNTA = profilo([0, 0], [0.08, 0.108], [T0, 0.212], ...SU);      // la stessa campana, ma in fondo c'è un punto: l'istante zero
const epoca = (t) => EPOCHE(clamp((t - 0.13) / 0.87, 0, 1));
const GHIACCIO = [0.76, 0.9, 1], VIOLA = [0.66, 0.5, 1];
const ANELLI = [30, 60, 90].map((g) => [(1 - Math.cos(g * DEG)) * T0, 0.24]).concat([0.225, 0.295, 0.365, 0.435, 0.505, 0.575, 0.645, 0.715, 0.785, 0.857, 0.929].map((t) => [t, 0.3]), [[1, 0.62]]);
// i due universi allo specchio: la stessa campana, coricata, una volta verso destra e una verso sinistra
const GEMELLO = profilo([0, 0.003], [0.04, 0.1], [0.1, 0.17], [0.5, 0.34], [1, 0.62]), LUNGO = (t) => 0.95 * t, GIRI = [0.03, 0.07, 0.12, 0.18, 0.25, 0.33, 0.41, 0.5, 0.59, 0.68, 0.77, 0.86, 0.94].map((t) => [t, 0.3]).concat([[1, 0.62]]);
const OVALE = [0.52, 0.68];      // lo zero, che è anche la cornice dello specchio: mezza larghezza e mezza altezza

// lungo la parete, dal polo in su: a che istante si è dopo aver camminato `s`
const ARCO = (() => { const n = 800, A = [0]; for (let i = 1; i <= n; i++) A.push(A[i - 1] + Math.hypot(TONDA(i / n) - TONDA((i - 1) / n), 1.9 / n)); return (s) => { if (s <= 0) return 0; let i = 1; while (i < n && A[i] < s) i++; return (i - 1 + clamp((s - A[i - 1]) / (A[i] - A[i - 1]), 0, 1)) / n; }; })();
const parete = (t, g, R = TONDA) => [R(t) * Math.cos(g), alt(t), R(t) * Math.sin(g)];
const sfera = (th, g) => [R0 * Math.sin(th) * Math.cos(g), YC - R0 * Math.cos(th), R0 * Math.sin(th) * Math.sin(g)];      // th: quanto si è lontani dal polo sud

// ------------------------------------------------------------------------------------------- le scritte dentro la scena
const lettere = (c, peso, px, sp = 0) => { c.font = `${peso} ${px}px Manrope, sans-serif`; c.letterSpacing = sp + 'px'; }, ombra = (c, b = 12, a = 0.9) => { c.shadowColor = `rgba(2,3,10,${a})`; c.shadowBlur = b; };
function nota(c, a, X, Y, testo, { px = 46, peso = 600, colore = BIANCO, lato = 'left' } = {}) { if (a <= 0.004) return; c.save(); c.globalAlpha = a; lettere(c, peso, px); ombra(c); c.textAlign = lato; c.textBaseline = 'middle'; c.fillStyle = colore; c.fillText(testo, X, Y); c.restore(); }
function linea(c, a, P, { colore = BIANCO, largo = 4, punta = 0, alone = 0.5 } = {}) {      // una linea lungo punti dello schermo, con la punta di freccia se serve
  if (a <= 0.004 || P.length < 2) return; c.save(); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = colore; c.lineWidth = largo; ombra(c, 10, 0.8);
  const [p, q] = [P[P.length - 2], P[P.length - 1]], L = P.slice(); let k = P.length - 2; while (k > 0 && Math.hypot(P[k].x - q.x, P[k].y - q.y) < punta * 1.2) k--; const d = Math.atan2(q.y - P[k].y, q.x - P[k].x); if (punta) L[L.length - 1] = { x: q.x - Math.cos(d) * punta * 0.8, y: q.y - Math.sin(d) * punta * 0.8 };
  c.beginPath(); L.forEach((z, i) => (i ? c.lineTo(z.x, z.y) : c.moveTo(z.x, z.y))); c.stroke(); if (punta) { c.beginPath(); c.moveTo(q.x, q.y); for (const s of [2.65, -2.65]) c.lineTo(q.x + Math.cos(d + s) * punta, q.y + Math.sin(d + s) * punta); c.closePath(); c.fill(); }
  if (alone) { c.shadowBlur = 0; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * alone * 0.35; c.lineWidth = largo * 3.2; c.beginPath(); L.forEach((z, i) => (i ? c.lineTo(z.x, z.y) : c.moveTo(z.x, z.y))); c.stroke(); } c.restore();
}
function macchia(c, a, X, Y, rx, ry) { if (a <= 0.004) return; c.save(); c.translate(X, Y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(3,4,10,${a})`); g.addColorStop(0.55, `rgba(3,4,10,${0.8 * a})`); g.addColorStop(1, 'rgba(3,4,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }      // un'ombra morbida dietro a una scritta
function lume(c, a, X, Y, r, colore = '255,226,168') { if (a <= 0.004) return; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,252,244,${a})`); g.addColorStop(0.12, `rgba(${colore},${0.85 * a})`); g.addColorStop(0.4, `rgba(${colore},${0.18 * a})`); g.addColorStop(1, `rgba(${colore},0)`); c.fillStyle = g; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); c.restore(); }

// ------------------------------------------------------------------------------------------- la scena
export const diverso = () => (K0) => {
  const m = (z) => { const [s, piu = 0] = Array.isArray(z) ? z : [z]; return (typeof s === 'string' && s[0] === '>' ? K0.quando(s.slice(1), 1) : K0.quando(s)) + piu; }, via = (P) => pista(P.map(([z, v]) => [m(z), v]));

  // ---- 1 · la campana del Big Bang, che in fondo si arrotonda, e la Terra vista dal Polo Sud
  const POLO = m('al Polo'), BORDO = m('>un bordo.'), FINE1 = m('>del Polo Sud.'), VUOTO1 = FINE1 + 2.9;
  const C1 = {
    y: via([[0, -0.5], [FINE1 + 3, 1.05]]), p: via([[0, -0.2], ['ma che non', -0.16], ['>primo istante.', 0.02], ['Stephen', 0.03], ['andando indietro,', -0.1], ['smetta', 0.18], ['le altre.', 0.42], ['come la Terra', 0.62], ['al Polo', 1.1], ['>un bordo.', 1.2], ['Chiedere', 1.3], ['più a sud', 1.5], [FINE1 + 3, 1.52]]),
    gy: via([[0, -0.02], ['ma che non', -0.1], ['>primo istante.', -0.82], ['Stephen', -0.8], ['andando indietro,', -0.42], ['smetta', -0.6], ['le altre.', -0.68], ['come la Terra', -0.65], [FINE1 + 3, -0.65]]), D: via([[0, 4.5], ['ma che non', 3.9], ['>primo istante.', 1.45], ['Stephen', 1.5], ['andando indietro,', 2.75], ['smetta', 1.9], ['le altre.', 1.5], ['come la Terra', 1.5], ['al Polo', 1.42], ['>un bordo.', 1.3], ['più a sud', 1.2], [FINE1 + 3, 1.05]]),
    x: via([[0, 0.4], ['un inizio', 0.4], ['>primo istante.', 0.16], ['Stephen', 0.2], ['andando indietro,', 0.24], ['le altre.', 0.16], ['al Polo', 0], [FINE1 + 3, 0]]),
  };
  const cam1 = (t) => camera({ y: C1.y(t), p: C1.p(t), G: [0, C1.gy(t), 0], D: C1.D(t), z: 3.2, dove: [C1.x(t), 0] });
  const MORF = via([['>primo istante.', 0], [['>primo istante.', 1.7], 1]]), GLOBO = via([['>le altre.', 0], [['come la Terra', 0.5], 1]]), ORA = via([['andando indietro,', 1.03], ['a un certo punto', 0.42], ['smetta', T0]]), FRECCE = via([[['andando indietro,', -0.5], 1.05], ['a un certo punto', 0.62], ['smetta', 0.44], ['da tempo', 0.3], ['>le altre.', 0.2]]);
  const TRONCO = via([[0, 0], [2.4, 1], [['>le altre.', 0.6], 1], [['come la Terra', 0.7], 0]]), TERRA = via([['>le altre.', 0], [['>si chiuderebbe', 0.6], 1], [FINE1 + 3, 1]]), SCOLA = via([[FINE1 + 0.3, 0], [VUOTO1, 1]]);

  // ---- 2 · dal niente nasce un universo piccolo; la parola «nulla»; la polvere che diventa una formula, e della formula lo zero
  const NATO = m('nato'), NULLA = m('Nulla è'), QUI = m('Qui però'), LEGGI = m('le leggi'), ZERO = m('>lo sa dire.'), ALTRA = m('Un’altra idea'), PASSI = [[NULLA - 1.1, 1.9], [m('>piccolo uno»') - 0.05, 2.2], [LEGGI - 1.1, 1.9], [m('nessuno') - 0.45, 1.15], [ZERO + 0.75, 2.1]];      // PASSI: quando i punti cominciano a passare alla forma dopo, e in quanti secondi
  const C2 = { gy: pista([[NATO - 0.4, -0.93], [NATO + 2.6, 0], [ALTRA + 40, 0]]), x: pista([[NULLA - 1.6, 0], [NULLA + 0.6, 0.48], [QUI - 0.3, 0.48], [LEGGI, 0], [ALTRA + 40, 0]]) };

  // ---- 3 · lo specchio. Il giro completo: si parte davanti allo zero, si gira di lato (il nostro universo a destra, il gemello a sinistra), si va a vedere «da là» e, dall'altra parte, il quadro è lo stesso con i ruoli scambiati; poi si torna davanti allo specchio
  const BANG = m('Il Big Bang sarebbe'), SPECCHIO = m('uno specchio.'), LA = m('Dall’altra parte'), CORRE = m('dove il tempo'), VISTI = m('>opposto al nostro.'), INDIETRO = m('>vanno all’indietro.'), LIBRO = m('Nel libro'), OLTRE = m('oltre lo specchio,'), REGINA = m('la Regina'), SOLO = m('solo all’indietro.'), QUESTA = m('Questa teoria');
  const C3 = {
    y: pista([[ALTRA - 1.2, -90], [ALTRA + 2.4, -52], [BANG + 0.3, -9], [CORRE, -3], [VISTI + 0.1, 3], [VISTI + 2.3, 90], [VISTI + 4.5, 176], [INDIETRO + 0.1, 183], [LIBRO + 1.1, 270], [K0.D, 270]].map(([t, g]) => [t, g * DEG])), p: pista([[ALTRA - 1.2, 0], [ALTRA + 2, -0.14], [BANG + 0.6, -0.1], [VISTI, -0.08], [VISTI + 2.3, -0.05], [VISTI + 5, -0.08], [LIBRO + 1.1, 0], [K0.D, 0]]),
    D: pista([[NATO - 0.4, 1.7], [NATO + 2.8, 4.1], [QUI, 4.1], [LEGGI + 1, 3.7], [ZERO - 0.4, 3.5], [ZERO + 0.7, 3.36], [ALTRA + 0.7, 2.7], [BANG, 3.02], [LA, 3.1], [VISTI, 3.08], [VISTI + 2.3, 3.65], [VISTI + 4.7, 3.12], [INDIETRO + 0.4, 3.02], [LIBRO + 1.1, 2.55], [SOLO, 2.35], [K0.D, 2.35]]), x: pista([[INDIETRO + 0.1, 0], [LIBRO + 1.2, 0.2], [SOLO + 0.8, 0.2], [QUESTA + 0.1, 0.3], [K0.D, 0.3]]), y2: pista([[SOLO + 0.8, 0], [QUESTA + 0.1, 0.06], [K0.D, 0.06]]),
  };
  const occhio = (t, y) => camera({ y, p: C3.p(t), D: C3.D(t), z: 3.2, dove: [C3.x(t), C3.y2(t)] }), cam3 = (t) => occhio(t, C3.y(t)), davanti = (t) => occhio(t, C3.y(t) + Math.PI / 2);      // davanti: la stessa camera, vista da chi ha lo specchio di fronte invece che di taglio (la formula, lo zero e la cornice sono disegnati così)
  const cam2 = (t) => (t < ALTRA - 1.2 ? camera({ y: 0, p: 0, G: [0, C2.gy(t), 0], D: C3.D(t), z: 3.2, dove: [C2.x(t), 0] }) : davanti(t));
  const fronti = (t) => { const f = (t - CORRE - 0.2) * 0.42, d = 0.52, L = []; for (let k = 0; k < 60; k++) { const q = f - k * d; if (q > -0.16 && q < 1.05) L.push(q); } while (L.length < 4) L.push(-9); return L.slice(0, 4); };
  // quanto corre lo sguardo: girando in fretta un fotogramma è la media di più pose, come in una ripresa vera
  const pose = (t) => clamp(Math.ceil(Math.abs(C3.y(t + 0.02) - C3.y(t - 0.02)) / 0.04 / 0.16), 1, 7);

  // ---- 4 · dentro lo specchio: le incisioni di John Tenniel. [quale, da quando, in quanti secondi arriva]; dopo «solo all'indietro» il film torna sui suoi passi e si esce da dove si era entrati
  const QUADRI = [['qui', LIBRO + 0.45, 0.8], ['la', OLTRE - 0.3, 0.6], ['regina', REGINA - 0.05, 0.6], ['la', SOLO - 0.35, 0.6], ['qui', SOLO + 0.35, 0.6], [null, SOLO + 1.1, 0.7]];
  // di ogni incisione: dove guarda all'inizio e alla fine (centro e altezza, in parti dell'immagine), e la tinta: oro di qua, azzurro di là, come i due universi
  const VISTE = { qui: { file: 'alice-qui', a: [0.5, 0.475, 0.95], b: [0.5, 0.43, 0.86], t: [LIBRO + 0.3, OLTRE + 0.6], c: [246, 226, 190] }, la: { file: 'alice-di-la', a: [0.575, 0.4, 0.8], b: [0.565, 0.375, 0.72], t: [OLTRE - 0.4, REGINA + 0.8], c: [198, 214, 250] }, regina: { file: 'regina-bianca', a: [0.53, 0.42, 0.8], b: [0.5, 0.315, 0.55], t: [REGINA - 0.1, SOLO], c: [206, 219, 250] } };
  const indietro = (t) => (t < SOLO ? t : SOLO - (t - SOLO) * 5);      // la memoria che torna indietro: anche lo sguardo sulle incisioni

  // ---- 5 · la Terra, e i neutrini che la attraversano. La cornice dello specchio si stringe fino a diventare il suo contorno
  const D5 = pista([[QUESTA - 2, 1.75], [QUESTA + 0.8, 1.75], [K0.D, 2.25]]), cam5 = (t) => camera({ y: lerp(-2.5, -2.16, clamp((t - QUESTA + 2) / (K0.D - QUESTA + 2), 0, 1)), p: -0.5, G: [0, YC, 0], D: D5(t), z: 3.2, dove: [0.3, 0.06] }), CERCHIO = R0 / Math.sqrt(1.75 * 1.75 - R0 * R0) * 2.35;
  const cielo = (t) => (t < VUOTO1 + 0.2 ? cam1(t) : t < ALTRA - 1.2 ? cam2(t) : t < QUESTA ? davanti(t) : camera({ ...davanti(t), y: C3.y(t) + Math.PI / 2 + 0.012 * (t - QUESTA) ** 2 / (1 + (t - QUESTA)) }));      // il fondo e la polvere girano con lo sguardo, senza salti fra una scena e l'altra

  let N = {}, F = {}, tela, x, vetro, v;
  return {
    senzaRincorsa: true,
    prepara: async (K) => {
      if (K.soloTesti) return; const a = K.app, ini = a.inizio; tela = Object.assign(document.createElement('canvas'), { width: W, height: H }); x = tela.getContext('2d', { alpha: false });
      await ini._moduli(); a.paused = false; await ini.apri('bigbang', false); for (let i = 0; i < 300 && !(ini.attivo && ini.s); i++) await new Promise((y) => setTimeout(y, 100)); if (!ini.attivo) throw new Error('la scena dell’universo non si apre');
      a.R.bloom.threshold = 0.6; a.R.bloom.highPassUniforms.smoothWidth.value = 0.6;      // nell'app l'alone comincia di colpo a 0,9: una riga che ci sta vicino, muovendosi, lo accende e lo spegne. Qui comincia piano, attorno allo stesso valore
      await ini.pronto; a.paused = true; ini.ripresa = true; a.rigel.stop(); ini.root.style.display = 'none'; document.getElementById('app').style.visibility = 'hidden';
      for (const k in VISTE) { const i = new Image(); i.src = `/tools/kosmico/reel/foto/${VISTE[k].file}.webp`; await i.decode(); VISTE[k].im = i; } vetro = document.createElement('canvas'); v = vetro.getContext('2d');
      const s = ini.s, semi = semina(170000, { R: TONDA, h: alt, anelli: ANELLI }), cap = (t) => { const u = clamp(t / T0, 0, 1); return [0, 1, 2].map((j) => lerp(GHIACCIO[j], VIOLA[j], u * u)); };
      F.tonda = posa(semi, { R: TONDA, h: alt, C: (t) => { const e = epoca(t), w = liscio(T0 - 0.02, T0 + 0.05, t), c = cap(t); return c.map((v, j) => lerp(v, e[j], w)); }, K: (t) => (t < T0 ? 1.15 : 1) }); F.punta = posa(semi, { R: PUNTA, h: alt, C: (t) => (t < 0.05 ? [1, 0.9, 0.82] : epoca(t)), K: (t) => 1 + 0.6 * Math.exp(-t / 0.03) });
      F.globo = posaSfera(semi, { r: R0, c: YC, lat: (t) => (t < T0 ? Math.asin((alt(t) - YC) / R0) : Math.PI / 2 * Math.pow((t - T0) / (1 - T0), 0.8)), C: () => [0.5, 0.66, 1], K: () => 0.7 });
      N.campana = new Nuvola(s, semi.length, 8); N.campana.forme(F.punta, F.tonda); N.terra = new Nuvola(s, 190000, 9); N.terra.forme(await terra(190000, { r: R0 * 1.001, c: YC, giro: 0.6 })); N.polvere = new Nuvola(s, 2600, 6); N.polvere.forme(polvere(2600, { palla: 7, vuoto: 1.6, k: 0.32 }));
      // la polvere che cambia segno: l'universo piccolo → «1» → polvere → formula → soltanto lo zero → l'ovale dello specchio
      const n = 56000, passo = semi.length / n, piccola = { p: new Float32Array(4 * n), c: new Uint8Array(4 * n), n: new Int8Array(3 * n) }; for (let i = 0; i < n; i++) { const j = Math.floor(i * passo); piccola.p.set(F.tonda.p.subarray(4 * j, 4 * j + 4), 4 * i); piccola.c.set(F.tonda.c.subarray(4 * j, 4 * j + 4), 4 * i); piccola.n.set(F.tonda.n.subarray(3 * j, 3 * j + 3), 3 * i); }
      await Promise.all(['400 100px FreeSerif', 'italic 400 100px FreeSerif'].map((f) => document.fonts.load(f, 'ĤΨ=01'))); const formula = glifi(n, { pezzi: ['Ĥ', '\u200aΨ', ' = ', '0'], carattere: ['italic 400 PX FreeSerif', 'italic 400 PX FreeSerif', '400 PX FreeSerif', '400 PX FreeSerif'], alto: 0.52, y: -0.24, k: 0.3 }), soloZero = ritocca(formula, (i, p, c) => { if (i < formula.inizio[3]) c[3] = 0; });
      // lo zero si apre e diventa la cornice: ogni suo punto va, sull'ovale, dalla parte dove già si trova. I punti delle altre lettere, ormai spenti, si mettono sotto lo zero e si accendono mentre si allarga
      const cornice = ovale(n, { a: OVALE[0], b: OVALE[1], velo: 0.03 }), z0 = formula.inizio[3], bordo = Math.round(n * 0.62), giro = (x, y) => (Math.atan2(y, x) + TAU) % TAU, X = [], Y = []; for (let i = z0; i < n; i++) { X.push(formula.p[4 * i]); Y.push(formula.p[4 * i + 1]); } const est = (v) => { const s = [...v].sort((a, b) => a - b), a = s[Math.floor(s.length * 0.002)], b = s[Math.floor(s.length * 0.998)]; return [(a + b) / 2, (b - a) / 2]; }, [cx, lx] = est(X), [cy, ly] = est(Y), zero = X.map((x, j) => [giro((x - cx) / lx, (Y[j] - cy) / ly), z0 + j]).sort((a, b) => a[0] - b[0]), ordine = new Int32Array(n), presi = new Uint8Array(n);
      zero.forEach(([, i], j) => { const s = Math.floor((j + 0.5) / zero.length * bordo); ordine[i] = s; presi[s] = 1; }); { let i = 0; for (let s = 0; s < n; s++) if (!presi[s]) ordine[i++] = s; if (i !== z0) throw new Error('lo zero ha più punti del bordo'); }
      const aperto = ritocca(soloZero, (i, p) => { if (i >= z0) return; const s = ordine[i], g = s < bordo ? (s + 0.5) / bordo : giro(cornice.p[4 * s] / OVALE[0], cornice.p[4 * s + 1] / OVALE[1]) / TAU, j = zero[Math.min(zero.length - 1, Math.floor(g * zero.length))][1]; for (let k = 0; k < 3; k++) p[k] = formula.p[4 * j + k]; });
      F.segni = [piccola, glifi(n, { pezzi: ['1'], carattere: '400 PX FreeSerif', alto: 0.62, y: -0.3, k: 0.26 }), polvere(n, { largo: [2.6, 1.45, 0.7], k: 0.2, C: (r) => (r() < 0.6 ? [0.62, 0.7, 1] : [1, 0.9, 0.78]) }), formula, soloZero, riordina(cornice, ordine)]; F.aperto = aperto; N.segni = new Nuvola(s, n, 8); F.cerchio = riordina(ovale(n, { a: CERCHIO, b: CERCHIO, velo: 0.03, grosso: 0.004 }), ordine);
      const due = semina(130000, { R: GEMELLO, h: LUNGO, anelli: GIRI, gal: 0.45, seme: 11 }), qui = { R: GEMELLO, h: LUNGO, asse: 'x', C: (t) => EPOCHE(t) }; N.nostro = new Nuvola(s, due.length, 8); N.nostro.forme(posa(due, qui)); N.gemello = new Nuvola(s, due.length, 8); N.gemello.forme(posa(due, { ...qui, verso: -1, C: (t) => { const c = EPOCHE(t); return [c[2], c[1] * 0.85, c[0]]; } }));
      const caso = ((q) => () => { q = (q * 16807) % 2147483647; return q / 2147483647; })(4711), linee = []; for (let i = 0; i < 84; i++) { const y = 2 * caso() - 1, g = TAU * caso(), k = Math.sqrt(1 - y * y), d = [k * Math.cos(g), y * 0.7, k * Math.sin(g)], l = Math.hypot(...d), v = d.map((q) => q / l), b = [0, 1, 2].map(() => 2 * caso() - 1), pr = b[0] * v[0] + b[1] * v[1] + b[2] * v[2], o = b.map((q, j) => q - pr * v[j]), lo = Math.hypot(...o) || 1, dist = i < 34 ? 0.26 * Math.sqrt(caso()) : 0.35 + 1.3 * caso(), c = o.map((q) => q / lo * dist); c[1] += YC; linee.push({ da: c.map((q, j) => q - v[j] * 4), a: c.map((q, j) => q + v[j] * 4), ritardo: caso(), passo: 0.11 + 0.05 * caso(), c: i % 3 ? [0.62, 0.78, 1] : [1, 0.8, 0.5] }); } N.scie = new Scie(s, linee);
    },
    // un istante della scena, sulla tela dell'app
    posa: (K, t) => {
      const a = K.app, R = a.R, s = a.inizio.s; for (const k in N) N[k].via();
      const quale = t < VUOTO1 + 0.2 ? 1 : t < ALTRA - 1.2 ? 2 : t < QUESTA - 0.7 ? 3 : 5, cam = [0, cam1, cam2, cam3, 0, cam5][quale](t), sfondo = cielo(t), inf = fra(t, QUI - 0.6, QUI + 1.6, ZERO - 0.6, ZERO + 1.2), stacco = 1 - fra(t, VUOTO1 - 0.6, VUOTO1 + 0.1, VUOTO1 + 0.3, VUOTO1 + 1.2);
      s.via = [1.24, 1.76, 2.08]; s.cam = [0.31, 0.44, 0.52]; s.u.uT.value = t; s.scultura.luce = 0; s.passo({ ...a.inizio.sc.VUOTO, fondo: 0.45 * stacco, vel: 0, inf: 0.3 * inf, trem: inf, zoom: 0.2 }, { R: sfondo.R, Ro: sfondo.R, P: [sfondo.z * R.cssH / R.cssW, sfondo.z], h: R.cssH * R.pix, dt: 1e-4, q: 2, max: R.maxPointHW, alto: 0, calmo: false, gl: R.gl });
      if (quale === 1) {
        const g = GLOBO(t), ora = ORA(t), su = liscio(1.05, 1.0, ora); if (g > 0) N.campana.forme(F.tonda, F.globo); else N.campana.forme(F.punta, F.tonda);
        N.campana.metti(R, cam, t, { morf: g > 0 ? g : MORF(t), alea: g > 0 ? 0.35 : 0.25, luce: 0.62 * TRONCO(t), grana: 0.0046, dietro: 0.42, ora: su > 0 ? ora : 2, fut: lerp(1, 0.1, su), fronti: [ora, -9, -9, -9], fronte: 1.5 * su * liscio(T0 - 0.001, T0 + 0.05, ora), onda: 0.045, imp: 0.55 * (1 - liscio(m('smetta') - 1, m('smetta'), t)), da: T0 });
        N.terra.metti(R, cam, t, { luce: 0.85 * TERRA(t) * (1 - 0.45 * SCOLA(t)), grana: 0.0036, pelle: 2.1, dietro: 0, orlo: 0.75, scola: [YC, R0, SCOLA(t), 2.2] });
      }
      if (quale === 2 || quale === 3) {
        // l'universo piccolo cresce dal polo in su, con la luce di «adesso» in cima
        const ora = lerp(-0.1, 1.08, morbido((t - NATO + 0.2) / 2.7)), giri = camera({ ...cam, y: 0.5 + 0.12 * (t - NATO), p: -0.14 }), va = PASSI.reduce((k, [q]) => (t >= q ? k + 1 : k), 0);
        if (t < PASSI[0][0] + 0.6 && t > NATO - 0.3) { N.campana.forme(F.tonda, F.tonda); N.campana.metti(R, giri, t, { luce: 0.62 * (1 - liscio(PASSI[0][0], PASSI[0][0] + 0.6, t)), grana: 0.0046, dietro: 0.42, ora: ora > 1.07 ? 2 : ora, fut: 0, largo: 0.06, fronti: [ora, -9, -9, -9], fronte: 1.1 * (1 - liscio(0.9, 1.06, ora)), onda: 0.055, fine: 1, imp: 0.4, da: T0 }); }
        if (va > 0 && t < SOLO + 0.9) {
          const [q, dura] = PASSI[va - 1], u = clamp((t - q) / dura, 0, 1), taglio = quale === 3 ? Math.abs(Math.cos(C3.y(t))) : 0, filo = quale === 3 ? 1 - 0.32 * Math.exp(-((Math.sin(C3.y(t)) / 0.04) ** 2)) : 1; N.segni.forme(va === 5 ? F.aperto : F.segni[va - 1], F.segni[va]);      // taglio: lo specchio visto di lato è una riga, e i suoi punti si sommano
          const L = [0, 0.2, 0.95, 0.95, 0.95, 1 / (1.05 + 3.2 * dolce(u) + 2.4 * dolce(u) ** 4)][va] * lerp(1, 0.4, taglio) * filo;
          N.segni.metti(R, va === 1 ? camera({ ...cam, y: giri.y * (1 - morbido(u)), p: giri.p * (1 - morbido(u)) }) : cam2(t), t, { morf: u, alea: va === 5 ? 0 : 0.7, arco: [0, 0.5, 0.35, 0.3, 0, 0][va], luce: va === 1 ? lerp(0.62, L, u) * liscio(0, 0.25, u) : va === 2 ? lerp(0.2, L, dolce(u * 1.5)) : L, grana: va === 3 || va === 4 ? 0.0044 : va === 5 ? lerp(0.0044, 0.005, dolce(u)) : 0.005, trema: va === 2 ? 0.012 * liscio(0.2, 0.9, u) : va === 3 ? 0.012 * (1 - liscio(0.1, 0.8, u)) + 0.0012 : va === 4 ? 0.0012 : 0 });
        }
      }
      if (quale === 3 && t < LIBRO + 1.3) {
        // i due universi. Visti dalla bocca (a metà del giro) i punti si ammucchiano uno dietro l'altro: si abbassa la luce, se no il centro diventa una macchia bianca
        const nasce = morbido((t - ALTRA - 0.6) / 4.6), gem = morbido((t - SPECCHIO) / 2.6), fine = 1 - liscio(INDIETRO + 0.5, LIBRO + 1, t), f = fronti(t), luce = 0.56 * fine * lerp(0.4, 1, liscio(0.05, 0.75, Math.abs(Math.cos(C3.y(t))))), comune = { grana: 0.0044, dietro: 0.5, fut: 0, largo: 0.06, fronte: 0.85 * fine, onda: 0.052, fine: 1 };
        N.nostro.metti(R, cam, t, { ...comune, luce, ora: nasce > 0.995 ? 2 : lerp(-0.16, 1.08, nasce), fronti: nasce < 1 ? [lerp(-0.16, 1.08, nasce), ...f.slice(0, 3)] : f }); N.gemello.metti(R, cam, t, { ...comune, luce: luce * liscio(SPECCHIO - 0.05, SPECCHIO + 0.2, t), ora: gem > 0.995 ? 2 : lerp(-0.16, 1.08, gem), fronti: gem < 1 ? [lerp(-0.16, 1.08, gem), ...f.slice(0, 3)] : f });
      }
      if (t >= SOLO + 0.9 && t < QUESTA + 1.4) { N.segni.forme(F.segni[5], F.cerchio); const u = clamp((t - SOLO - 0.9) / (QUESTA - SOLO - 0.8), 0, 1); N.segni.metti(R, davanti(t), t, { morf: u, alea: 0, luce: lerp(0.15, 0.15 * CERCHIO / 0.6, dolce(u)) * (1 - liscio(QUESTA + 0.1, QUESTA + 1.4, t)), grana: 0.005 }); }
      if (quale === 5) { const e = liscio(QUESTA - 0.5, QUESTA + 1.2, t); N.terra.metti(R, cam, t, { luce: 0.85 * e, grana: 0.0036, pelle: 2.1, dietro: 0, orlo: 0.75, giorno: 0.8, sole: [0.62, 0.42, 0.66] }); N.scie.metti(R, cam, t, { luce: 1.25 * liscio(QUESTA + 0.6, QUESTA + 3, t), coda: 0.3, grana: 0.005, corpo: [0, YC, 0, R0] }); }
      N.polvere.metti(R, sfondo, t, { luce: 0.5 * stacco * (quale === 2 ? 0.4 : 1), grana: 0.006, vicino: [0.9, 2.2] }); R.render(0);
    },
    disegna(K, t, dt) {
      const R = K.app.R; if (K.soloTesti) return R.canvas; const n = pose(t); if (n === 1) { this.posa(K, t); return R.canvas; }
      for (let j = 0; j < n; j++) { this.posa(K, t + ((j + 0.5) / n - 0.5) * 0.6 / 30); x.globalAlpha = 1 / (j + 1); x.drawImage(R.canvas, 0, 0, W, H); } x.globalAlpha = 1; return tela;
    },
    // quello che si vede dentro la cornice
    specchio: (c, t) => {
      const T = indietro(t), da = QUADRI[0][1], fino = QUADRI[5][1] + QUADRI[5][2]; if (t < da || t > fino) return; const cam = davanti(t), o = proietta(cam, [0, 0, 0], W, H), giro = Math.abs(Math.cos(C3.y(t) + Math.PI / 2)), rx = OVALE[0] * o.k * 0.985 * giro, ry = OVALE[1] * o.k * 0.985, w = 780, h = Math.round(w * OVALE[1] / OVALE[0]); if (vetro.width !== w) { vetro.width = w; vetro.height = h; }
      v.globalCompositeOperation = 'source-over'; v.globalAlpha = 1; v.fillStyle = '#000'; v.fillRect(0, 0, w, h); v.imageSmoothingQuality = 'high';
      QUADRI.forEach(([k, q, dura], i) => { const a = dolce((t - q) / dura); if (a <= 0 || (QUADRI[i + 1] && t > QUADRI[i + 1][1] + QUADRI[i + 1][2])) return; v.globalAlpha = a; if (!k) { v.fillStyle = '#000'; v.fillRect(0, 0, w, h); return; } const z = VISTE[k], u = dolce((T - z.t[0]) / (z.t[1] - z.t[0])), [cx, cy, al] = z.a.map((n, j) => lerp(n, z.b[j], u)), W0 = z.im.naturalWidth, H0 = z.im.naturalHeight, sh = al * H0, sw = sh * w / h; v.fillStyle = '#000'; v.fillRect(0, 0, w, h); v.drawImage(z.im, cx * W0 - sw / 2, cy * H0 - sh / 2, sw, sh, 0, 0, w, h); v.globalCompositeOperation = 'multiply'; v.fillStyle = `rgb(${z.c})`; v.fillRect(0, 0, w, h); v.globalCompositeOperation = 'source-over'; });
      // la nebbia d'argento («a bright silvery mist», scrive Carroll): il vetro si scioglie e lascia passare
      const neb = 0.9 * fra(t, OLTRE - 0.7, OLTRE - 0.02, OLTRE + 0.02, OLTRE + 0.75) + 0.45 * fra(t, SOLO + 0.1, SOLO + 0.6, SOLO + 0.7, SOLO + 1.2); if (neb > 0.004) { v.globalCompositeOperation = 'screen'; v.globalAlpha = 1; for (let i = 0; i < 46; i++) { const X = w * (0.5 + 0.56 * Math.sin(i * 2.399 + 0.35 * t * (1 + (i % 3) * 0.4))), Y = h * (0.5 + 0.56 * Math.cos(i * 1.713 + 0.27 * t * (1 + (i % 4) * 0.3))), r = 110 + 150 * ((i * 0.618) % 1), g = v.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(214,224,246,${0.2 * neb})`); g.addColorStop(1, 'rgba(214,224,246,0)'); v.fillStyle = g; v.fillRect(X - r, Y - r, 2 * r, 2 * r); } }
      // un riflesso di traverso, e l'orlo che sfuma nella cornice
      v.globalCompositeOperation = 'screen'; v.globalAlpha = 1; { const s = w * (0.2 + 0.05 * (t - da)), g = v.createLinearGradient(s - 170, 0, s + 170, 120); g.addColorStop(0, 'rgba(190,205,240,0)'); g.addColorStop(0.5, 'rgba(190,205,240,.09)'); g.addColorStop(1, 'rgba(190,205,240,0)'); v.fillStyle = g; v.fillRect(0, 0, w, h); }
      v.globalCompositeOperation = 'destination-in'; v.save(); v.translate(w / 2, h / 2); v.scale(w / 2, h / 2); { const g = v.createRadialGradient(0, 0, 0.6, 0, 0, 1); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.86)'); g.addColorStop(0.85, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); v.fillStyle = g; v.fillRect(-1, -1, 2, 2); } v.restore();
      c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.86 * liscio(0.8, 0.97, giro); c.imageSmoothingQuality = 'high'; c.drawImage(vetro, o.x - rx, o.y - ry, 2 * rx, 2 * ry); c.restore();
    },
    sopra(K, c, t) {
      this.specchio(c, t);
      if (t < FINE1 + 3) {
        const c1 = cam1(t), P = (q) => proietta(c1, q, W, H);
        // in cima oggi, in fondo l'inizio
        { const a = fra(t, 5.6, 6.6, m('>primo istante.') - 1.8, m('>primo istante.') - 1), z = P([0, 0.95, 0]); nota(c, a, z.x + 0.74 * z.k + 26, z.y, 'oggi', { colore: ORO }); }
        { const a = fra(t, m('un inizio') - 0.2, m('un inizio') + 0.6, m('>primo istante.') - 1.2, m('>primo istante.') - 0.4), z = P([0, -0.95, 0]); nota(c, a, z.x + 0.07 * z.k + 24, z.y + 4, 'l’inizio', { colore: ORO }); }
        // le due frecce: scendono lungo la parete, e sul fondo tondo quella del tempo diventa una direzione come l'altra
        const a = fra(t, m('andando indietro,') - 0.5, m('andando indietro,') + 0.3, m('>le altre.') + 0.7, m('>le altre.') + 1.5), davantiA = Math.PI / 2 + C1.y(t); if (a > 0) {
          const s = FRECCE(t), g0 = davantiA + 0.1, l = 0.2, w = dolce((t - m('una direzione') + 0.2) / 1.2), t1 = ARCO(s), V = [], O = []; for (let i = 0; i <= 24; i++) { const u = i / 24 * l; V.push(P(parete(ARCO(s + u), g0))); O.push(P(parete(t1, g0 - 1.25 * i / 24))); }
          const oro = `rgb(${Math.round(lerp(232, 246, w))},${Math.round(lerp(196, 244, w))},${Math.round(lerp(106, 238, w))})`; linea(c, a, O, { punta: 22, largo: 5 }); linea(c, a, V, { punta: 22, largo: 5, colore: oro }); const v = V[24], o = O[24];
          const asse = P([0, alt(t1), 0]), fuori = Math.max(o.x + 26, asse.x + Math.max(TONDA(t1), t1 < T0 ? R0 : 0) * asse.k + 34); nota(c, a, fuori, o.y + 2, 'spazio'); macchia(c, 0.6 * a, v.x + 4, v.y - 36, 110, 40); nota(c, a * (1 - w), v.x + 4, v.y - 36, 'tempo', { colore: ORO, lato: 'center' }); nota(c, a * w, v.x + 4, v.y - 36, 'spazio', { lato: 'center' });
        }
        // al polo: una luce scende verso sud, passa di là e risale, senza trovare nessun bordo
        const g1 = davantiA, pl = P(sfera(0, 0)), ap = fra(t, POLO, POLO + 0.6, FINE1 + 0.3, FINE1 + 1); lume(c, 0.75 * ap, pl.x, pl.y, 26, '200,230,255'); { const o = P([0, YC, 0]), X = o.x - R0 / Math.sqrt(o.d * o.d - R0 * R0) * c1.z * H / 2 - 24; linea(c, 0.8 * ap, [{ x: pl.x - 16, y: pl.y }, { x: X, y: pl.y }], { largo: 2.5, alone: 0 }); nota(c, ap, X - 14, pl.y + 1, 'Polo Sud', { lato: 'right' }); }
        const u = clamp((t - m('finito eppure') + 0.5) / (BORDO + 1.5 - m('finito eppure') + 0.5), 0, 1), th = lerp(1.25, -1.1, u), al = fra(t, m('finito eppure') - 0.5, m('finito eppure'), BORDO + 1.1, BORDO + 1.9); if (al > 0) { const T = []; for (let q = 1.25; q > th; q -= 0.02) T.push(P(sfera(q, g1))); const z = P(sfera(th, g1)); T.push(z); linea(c, 0.5 * al, T, { colore: ORO, largo: 3, alone: 0.6 }); lume(c, al, z.x, z.y, 46); }
        // «più a sud del Polo Sud»: da lì ogni direzione è nord
        for (let i = 0; i < 8; i++) { const nata = m('sarebbe come') + 0.2 + 0.34 * i, an = fra(t, nata, nata + 0.5, FINE1 + 0.4, FINE1 + 1.1); if (an <= 0) continue; const g = g1 - (i + 0.5) * TAU / 8, q = lerp(0.16, 0.42, dolce((t - nata) / 1)), L = []; for (let j = 0; j <= 10; j++) L.push(P(sfera(lerp(0.14, q, j / 10), g))); linea(c, 0.9 * an, L, { punta: 16, largo: 3.5, colore: ORO }); const z = P(sfera(q + 0.1, g)); nota(c, an, z.x, z.y, 'nord', { px: 42, peso: 700, lato: 'center' }); }
      }
      // le parole scritte nell'aria accanto ai due universi: stanno su un piano, e girandoci attorno si leggono al contrario. Dall'altra parte sono le loro a leggersi dritte
      if (t > ALTRA && t < LIBRO + 2) {
        const c3 = cam3(t), P = (q) => proietta(c3, q, W, H), fine = 1 - liscio(INDIETRO + 0.1, INDIETRO + 0.9, t), piatto = (a, x0, y0, testo, o = {}) => {      // il testo sta nel piano di fronte (z = 0); `o.gira`: è l'immagine allo specchio
          const v = o.gira ? -1 : 1, A = P([x0, y0, 0]), X = P([x0 + 0.01 * v, y0, 0]), Y = P([x0, y0 - 0.01, 0]), k = 100 * (o.alto || 0.09) / 100, q = Math.abs(X.x - A.x) / 0.01 / A.k; a *= liscio(0.18, 0.42, q); if (a <= 0.004) return; c.save(); c.globalAlpha = a; c.setTransform(c.getTransform().multiply(new DOMMatrix([(X.x - A.x) * k, (X.y - A.y) * k, (Y.x - A.x) * k, (Y.y - A.y) * k, A.x, A.y]))); lettere(c, 600, 1); c.font = '600 100px Manrope, sans-serif'; c.scale(1, 1); ombra(c, 14); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.colore || BIANCO; c.fillText(testo, 0, 0); c.restore(); };
        const an = fine * liscio(BANG - 1.2, BANG - 0.2, t), ag = fine * liscio(SPECCHIO + 0.9, SPECCHIO + 1.9, t), am = fine * liscio(m('di antimateria,') - 0.1, m('di antimateria,') + 0.8, t) * (1 - liscio(VISTI + 0.2, VISTI + 1.2, t)), at = fine * liscio(CORRE, CORRE + 0.9, t);
        piatto(am, 0.62, 0.66, 'materia'); piatto(am, -0.62, 0.66, 'antimateria', { gira: true, colore: '#a9c0ff' }); for (const v of [1, -1]) { piatto(at, 0.42 * v, -0.77, 'tempo', { gira: v < 0, colore: ORO }); const A = P([0.58 * v, -0.77, 0]), B = P([0.92 * v, -0.77, 0]), q = Math.abs(B.x - A.x) / (0.34 * A.k); linea(c, at * liscio(0.2, 0.42, q), [A, { x: lerp(A.x, B.x, 0.5), y: lerp(A.y, B.y, 0.5) }, B], { punta: 26, largo: 5.5, colore: ORO }); }
        // il Big Bang è la cornice: sta fra i due
        nota(c, liscio(BANG + 0.1, BANG + 1, t) * (1 - liscio(VISTI - 0.1, VISTI + 0.6, t)), P([0, 0, 0]).x, P([0, -0.77, 0]).y, 'Big Bang', { colore: ORO, lato: 'center' });
        const z = P([0.95, 0, 0]), n = fine * liscio(LA - 0.9, LA, t), lato = Math.cos(c3.y) >= 0 ? 1 : -1, bocca = Math.max(...[1, -1].map((q) => lato * (P([0.95, 0, 0.62 * q]).x - z.x))) + 22, si = n * liscio(0.55, 0.85, Math.abs(Math.cos(c3.y))); lume(c, n, z.x, z.y, 34); linea(c, 0.8 * si, [{ x: z.x + lato * 16, y: z.y }, { x: z.x + lato * bocca, y: z.y }], { largo: 2.5, colore: ORO, alone: 0 }); nota(c, si, z.x + lato * (bocca + 14), z.y, 'noi, oggi', { colore: ORO, lato: lato > 0 ? 'left' : 'right' });
      }
      nota(c, fra(t, QUESTA + 1.3, QUESTA + 2.1, QUESTA + 4.2, QUESTA + 4.9), 420, 330, 'neutrini', { colore: '#bcd4ff' });
      // sotto il cartello della previsione le scie si fanno più scure, se no attraversano le parole
      macchia(c, 0.72 * liscio(QUESTA + 1.4, QUESTA + 2.6, t) * (1 - liscio(K0.D - 3.4, K0.D - 2.4, t)), 520, H - 150, 760, 210);
      const b = 1 - dolce((t - 0.6) / 2.6); if (b > 0) { c.save(); c.globalAlpha = b; c.fillStyle = NERO; c.fillRect(0, 0, W, H); c.restore(); }
    },
  };
};
