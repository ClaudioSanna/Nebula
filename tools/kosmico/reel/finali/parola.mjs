// La parola «entropia», e dove porta: dentro c'è «trop», la svolta, la stessa di «tropico». La riga sotto la parola diventa il cammino del Sole, che sale di giorno in giorno, si ferma e torna indietro;
// poi si distende ed è la riga di una radio: la muove la voce di Rigel, quella vera, misurata venticinque volte al secondo. Un colpo, un lamento; e il verso di Eliot, dove «bang» c'è davvero.
import { dolce, morbido, nota, ombra, ORO, BIANCO, DEG } from '../tela.mjs';
import { clamp, lerp, liscio } from '../sculture.mjs';
import { CORSIVO, carattere } from './scritte.mjs';

// ------------------------------------------------------------------------------------------- il cammino del Sole sull'orizzonte di Monte d'Accoddi (40,79 gradi nord), guardando a sud: 7,4 pixel per ogni grado di lato, 6,2 per ogni grado d'altezza
const LAT = 40.79 * DEG, ECL = 23.44, TERRA = 940, N = 240, FILA = 620, SOTTO = 650;
const cammino = (dec, n = N) => { const d = dec * DEG, h0 = Math.acos(-Math.tan(LAT) * Math.tan(d)); return Array.from({ length: n }, (_, i) => { const h = lerp(-h0, h0, i / (n - 1)), s = Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(h), az = Math.atan2(Math.sin(h) * Math.cos(d), Math.cos(h) * Math.cos(d) * Math.sin(LAT) - Math.sin(d) * Math.cos(LAT)) / DEG; return [960 + 7.4 * az, TERRA - 6.2 * Math.asin(clamp(s, -1, 1)) / DEG]; }); };
// un anno in tre secondi e un terzo, sempre alla stessa velocità: parte dal solstizio d'inverno, a «si volta» è a quello d'estate, e ridiscende
const PARTE = 63.3, SVOLTA = 64.96, MEZZO = SVOLTA - PARTE, dec = (t) => ECL * Math.sin(Math.PI * (clamp((t - PARTE) / MEZZO, 0, 2) - 0.5));
const TRACCE = Array.from({ length: 13 }, (_, k) => { const a = -Math.PI / 2 + Math.PI * (k + 0.5) / 13; return { da: PARTE + MEZZO * (k + 0.5) / 13, P: cammino(ECL * Math.sin(a), 120) }; });

// ------------------------------------------------------------------------------------------- la radio. `VOCE`: quanto è forte la voce di Rigel da 67,6 a 76,8, due cifre ogni quaranta millesimi
const VOCE = '000000000000000103040405050606050623466469615167939999947058647782817667564845433625131012121005041836526060586785989995827060544944404148525045424342372920152128303027252217182224211405000000011328476983847663544432324144393236414038475964625959606163656666635543292840515553494650555860637084969889704729192532353431292724222631312514050311192423170902010101010100010822374646506581908983808077695538231003030813151410040101010000000000000000000000000000000000', SUONA = 67.6;
const forte = (t) => { const k = (t - SUONA) / 0.04, i = Math.floor(k), v = (j) => (j < 0 || 2 * j + 2 > VOCE.length ? 0 : +VOCE.slice(2 * j, 2 * j + 2) / 99); return lerp(v(i), v(i + 1), k - i); };
const CORRE = 560, BOTTO = 73.96, LAMENTO = 75.36;
function onda(x, t) {
  const r = Math.hypot(x - 960, 46), s = t - (r - 46) / CORRE; if (s < SUONA) return 0; const via = Math.exp(-r / 1100); let y = 0;
  y += 42 * forte(s) * (1 - liscio(73.1, 73.7, s)) * via * Math.sin(2 * Math.PI * 2.1 * (s - SUONA));
  const b = s - BOTTO; if (b > -0.4) y += 150 * Math.exp(-r / 2400) * Math.exp(-(((b - 0.1) / 0.13) ** 2)) - 34 * Math.exp(-r / 2400) * Math.exp(-(((b - 0.42) / 0.15) ** 2));      // un colpo solo, e il suo rimbalzo
  const l = s - LAMENTO; if (l > 0) y += 30 * via * liscio(0, 0.25, l) * Math.exp(-l / 1.05) * Math.sin(2 * Math.PI * (3.4 * l + 0.5 * l * l));      // la coda: trema, e si assottiglia
  return y;
}
// che cos'è l'entropia, detto dalla riga: il calore parte da un capo, si sparge, e non torna più a raccogliersi. È la legge del calore in una sbarra (le due immagini in più sono i capi, che lo rimandano indietro); alla fine è tiepida tutta uguale
function calore(t) { const a = dolce((t - 55.5) / 0.7) * (1 - dolce((t - 61) / 1.5)); if (a <= 0.002) return null; const S0 = 36, s = Math.sqrt(S0 * S0 + 43800 * Math.max(0, t - 56.1)), g = (x, c) => Math.exp(-(((x - c) / s) ** 2) / 2); return (x) => a * 1.6 * S0 / s * (g(x, 572) + g(x, 508) + g(x, 2188) + g(x, 2252)); }
// la riga, a ogni istante: N punti, con lo spessore e la luce
const RADIO = (i) => lerp(-40, 1960, i / (N - 1));
export function riga(t) {
  const nasce = morbido((t - 52.7) / 2), arco = morbido((t - 63.05) / 0.95), radio = morbido((t - 66.45) / 1.35), C = arco > 0 && radio < 1 ? cammino(dec(t)) : null;
  return Array.from({ length: N }, (_, i) => {
    const u = 2 * i / (N - 1) - 1; let x = 960 + 420 * nasce * u, y = SOTTO, sp = 4, lu = 1; if (C) { x = lerp(x, C[i][0], arco); y = lerp(y, C[i][1], arco); } if (radio > 0) { const X = RADIO(i); x = lerp(C ? C[i][0] : X, X, radio); y = lerp(C ? C[i][1] : FILA, FILA, radio) - radio * onda(x, t); const coda = liscio(75.4, 77.2, t - Math.abs(x - 960) / CORRE); sp = lerp(4, 2.4, coda); lu = lerp(1, 0.72, coda); } return [x, y, sp, lu];
  });
}

// ------------------------------------------------------------------------------------------- la parola: «en-trop-i-a», poi «trop-i-co». Le lettere in comune non si muovono da sole: si sposta tutta la parola
function parola(c, t) {
  const a = dolce((t - 54.7) / 0.6) * (1 - dolce((t - 66.3) / 0.7)); if (a <= 0.004) return; const su = morbido((t - 63.25) / 1.05), px = lerp(176, 124, su), Y = lerp(568, 268, su); c.save(); c.font = `700 ${px}px Manrope, sans-serif`; c.letterSpacing = -px * 0.018 + 'px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const l = (s) => c.measureText(s).width;
  const X = lerp(960 - l('entropia') / 2 + l('en'), 960 - l('tropico') / 2, su), oro = dolce((t - 60.7) / 0.45), via = 1 - dolce((t - 62.85) / 0.45), poi = dolce((t - 63.35) / 0.45), scrivi = (s, x, q, col) => { if (q <= 0.004) return; c.globalAlpha = a * q; c.fillStyle = col; c.fillText(s, x, Y); };
  ombra(c, 20, 0.8); scrivi('en', X - l('en'), via, BIANCO); scrivi('trop', X, 1, BIANCO); scrivi('i', X + l('trop'), 1, BIANCO); scrivi('a', X + l('tropi'), via, BIANCO); scrivi('co', X + l('tropi'), poi, BIANCO); if (oro > 0) { c.shadowColor = 'rgba(232,196,106,0.55)'; c.shadowBlur = 34; scrivi('trop', X, oro, ORO); } c.restore();
  const g = dolce((t - 60.8) / 0.5) * (1 - dolce((t - 62.8) / 0.5)), h = dolce((t - 61.75) / 0.4); if (g > 0.004) { c.save(); ombra(c); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = g; c.fillStyle = ORO; c.font = '600 62px Inter, sans-serif'; c.fillText('τροπή', X + 4, 756); const w = c.measureText('τροπή').width; c.globalAlpha = g * h; c.fillStyle = BIANCO; c.font = '500 58px Manrope, sans-serif'; c.fillText('  ·  svolta', X + 4 + w, 756); c.restore(); }
}
// il verso di Eliot: su «bang» la parola si accende; su «Hoyle» le altre se ne vanno, e davanti a «bang» torna «Big»
export function verso(c, t) {
  const a = dolce((t - 76.5) / 0.7) * (1 - dolce((t - 81.95) / 0.55)); if (a <= 0.004) return; c.save(); const px = 104, Y = 470; c.font = `italic 500 ${px}px "${CORSIVO}"`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; ombra(c, 18, 0.85); const l = (s) => c.measureText(s).width, X = 960 - l('Not with a bang but a whimper') / 2, oro = dolce((t - 78.65) / 0.4), via = 1 - dolce((t - 79.9) / 0.6), big = dolce((t - 80.55) / 0.5), xb = X + l('Not with a ');
  const scrivi = (s, x, q, col) => { if (q <= 0.004) return; c.globalAlpha = a * q; c.fillStyle = col; c.fillText(s, x, Y); }; scrivi('Not with a ', X, via, BIANCO); scrivi('bang', xb, 1, BIANCO); scrivi(' but a whimper', xb + l('bang'), via, BIANCO); scrivi('Big ', xb - l('Big '), big, ORO); if (oro > 0) { c.shadowColor = 'rgba(232,196,106,0.5)'; c.shadowBlur = 30; scrivi('bang', xb, oro, ORO); } c.restore();
}
export default () => ({
  nome: 'parola', da: 52.2, a: 82.2, alone: 0.1,
  async carica() { await carattere(); await Promise.all([document.fonts.load('700 170px Manrope', 'entropico'), document.fonts.load('600 62px Inter', 'τροπή'), document.fonts.load('500 58px Manrope', 'svolta')]); },
  corsa(t) { const a = riga(t - 1 / 60), b = riga(t + 1 / 60); let m = 0; for (let i = 0; i < N; i += 6) m = Math.max(m, Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1])); return m; },
  disegna(M, t) {
    M.fondo(lerp(0.62, 1, dolce((t - 52.2) / 3))); const n = dolce((t - 52.6) / 0.6), cielo = dolce((t - 63.6) / 0.6) * (1 - dolce((t - 66.3) / 0.8));
    if (cielo > 0) { M.fili([{ P: [[-40, TERRA, 2, cielo], [1960, TERRA, 2, cielo]], colore: [0.2, 0.22, 0.3], alone: 0 }], { unito: false }); for (const z of TRACCE) { const q = cielo * dolce((t - Math.max(63.85, z.da)) / 0.35); if (q > 0.003) M.fili([{ P: z.P.map(([x, y]) => [x, y, 1.6, q]), colore: [0.17, 0.12, 0.045], alone: 0 }]); } }
    const caldo = calore(t); if (n > 0) M.fili([{ P: riga(t).map(([x, y, s, l]) => { const h = caldo ? caldo(x) : 0; return [x, y, s + 2.4 * h, l * n * (1 + 0.9 * h), Math.min(1, h)]; }), colore2: [1.25, 0.86, 0.45], alone: 0.11 }]);
    const s = dolce((t - 63.75) / 0.5) * (1 - dolce((t - 66.3) / 0.7)); if (s > 0) { const P = riga(t), p = P[N / 2], q = P[N / 2 - 1], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; M.lume(x, y, 190, { colore: [1, 0.7, 0.34], quanto: 0.85 * s, cuore: 0.9, alone: 0.5, velo: 0.1 }); M.disco(x, y, 19, [1.5, 1.08, 0.52], s, 1); }
  },
  sopra(c, t) {
    parola(c, t); const g = 1 - dolce((t - 66.2) / 0.6); nota(c, dolce((t - 63.9) / 0.4) * g, 960, 852, 'inverno', { px: 42, peso: 500, lato: 'center' }); nota(c, dolce((t - 64.55) / 0.4) * g, 960, 424, 'estate', { px: 42, peso: 500, lato: 'center' });      // ogni arco è il cammino di un giorno: in basso il più corto dell'anno, in alto il più lungo
    nota(c, dolce((t - 68.6) / 0.7) * (1 - dolce((t - 75.8) / 0.6)), 960, 812, 'T. S. Eliot, 1925', { px: 46, peso: 500, lato: 'center' }); verso(c, t);
  },
});
