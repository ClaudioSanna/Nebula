// Armonia — dalle frequenze delle orbite alle note di una scala consonante.
// Modulo puro (nessun accesso al browser): si prova anche da Node (tools/kosmico/prova-armonia.mjs).
//
// Idea: ogni orbita ha una frequenza 1/periodo. «Fedele» la porta in gamma udibile solo con salti d'ottava (i rapporti restano esatti);
// «Armonica» ne conserva l'ordine (orbita più veloce = nota più acuta) ma la appoggia su una pentatonica in intonazione giusta,
// così qualunque combinazione di note suona bene insieme: la pentatonica non contiene semitoni né tritoni.

export const TONICA = 440 * Math.pow(2, -7 / 12);        // Re3 ≈ 146,83 Hz
export const SCALE = {
  luminoso: { r: [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3], terza: 5 / 4, nomi: ['Re', 'Mi', 'Fa♯', 'La', 'Si'] },   // pentatonica maggiore giusta
  profondo: { r: [1, 6 / 5, 4 / 3, 3 / 2, 9 / 5], terza: 6 / 5, nomi: ['Re', 'Fa', 'Sol', 'La', 'Do'] },   // pentatonica minore giusta
};
export const COLORI = Object.keys(SCALE);

const NOTE = { it: ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'], en: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] };
// nome della nota più vicina (temperamento equabile, La = 440) e scarto in centesimi
export function nomeNota(f, lang = 'it') {
  const m = 69 + 12 * Math.log2(f / 440), r = Math.round(m);
  return { name: NOTE[lang === 'en' ? 'en' : 'it'][((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1), cents: Math.round((m - r) * 100) };
}

// tutte le note della scala fra lo e hi (Hz), in ordine crescente
export function griglia(colore = 'luminoso', lo = 98, hi = 1200, tonica = TONICA) {
  const r = (SCALE[colore] || SCALE.luminoso).r, out = [];
  for (let o = -4; o <= 6; o++) for (let d = 0; d < r.length; d++) {
    const f = tonica * r[d] * Math.pow(2, o);
    if (f >= lo * 0.999 && f <= hi * 1.001) out.push({ f, d, o });
  }
  return out.sort((a, b) => a.f - b.f);
}

// «Fedele»: i rapporti esatti fra le orbite. Tutte le frequenze si spostano insieme di un numero intero di ottave (la più acuta sotto hi);
// quelle che restano sotto lo salgono ancora di ottave (la classe di nota non cambia).
export function fedele(fo, { lo = 110, hi = 1500 } = {}) {
  if (!fo.length) return [];
  const n = Math.floor(Math.log2(hi / Math.max(...fo)));
  return fo.map((f) => { let g = f * Math.pow(2, n); while (g < lo) g *= 2; return { f: g, f0: g }; });
}

// «Armonica»: ordine conservato, note appoggiate sulla scala, mai due orbite sulla stessa nota.
// L'estensione si comprime a `span` ottave al massimo: dieci ottave di periodi diventano una melodia che sta in una voce.
export function armonia(fo, { colore = 'luminoso', tonica = TONICA, lo = 110, hi = 1175, span = 3.2 } = {}) {
  const n = fo.length; if (!n) return [];
  const G = griglia(colore, lo / 1.06, hi * 1.06, tonica);
  // distanza minima fra note vicine: due note della scala (di norma una seconda) bastano a far battere l'accordo, quindi se c'è posto se ne salta una
  const gap = (n - 1) * 2 + 1 <= G.length ? 2 : 1;
  const x = fo.map((f) => Math.log2(f));
  const ord = [...x.keys()].sort((a, b) => x[a] - x[b]);
  const xmin = x[ord[0]], xmax = x[ord[n - 1]], rng = xmax - xmin;
  const c = rng > span ? span / rng : 1;
  const centro = Math.log2(Math.sqrt(lo * hi));
  const y = x.map((v) => centro + (v - (xmax + xmin) / 2) * c);
  const idx = new Array(n);
  let prev = -1;
  for (const i of ord) {                             // dal grave all'acuto: la nota più vicina, ma sopra la precedente
    let best = 0, bd = Infinity;
    for (let k = 0; k < G.length; k++) { const d = Math.abs(Math.log2(G[k].f) - y[i]); if (d < bd) { bd = d; best = k; } }
    idx[i] = Math.max(best, prev + gap); prev = idx[i];
  }
  let next = G.length - 1 + gap;
  for (let j = n - 1; j >= 0; j--) {                  // se si è sforato in alto, si ridiscende
    const i = ord[j]; idx[i] = Math.min(idx[i], next - gap); next = idx[i];
  }
  const f0 = fedele(fo, { lo, hi });
  return idx.map((k, i) => {
    const g = G[Math.max(0, Math.min(G.length - 1, k))];
    return { f: g.f, f0: f0[i].f, d: g.d, o: g.o };
  });
}

// quanto una nota qualunque dista dalla scala (in centesimi)
export function scartoDallaScala(f, colore = 'luminoso', tonica = TONICA) {
  const r = (SCALE[colore] || SCALE.luminoso).r;
  const c = 1200 * Math.log2(f / tonica); let best = 1e9;
  for (const q of r) for (let o = -6; o <= 6; o++) best = Math.min(best, Math.abs(c - 1200 * (Math.log2(q) + o)));
  return best;
}

// ----------------------------------------------------------------------------------------------- rugosità (Plomp–Levelt, parametri di Sethares)
// Somma, su tutte le coppie di parziali, del battimento che l'orecchio sente come ruvido. Più è bassa, più l'insieme suona «dolce».
function sethares(P) {
  let D = 0;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const [fa, aa] = P[i], [fb, ab] = P[j];
    const f1 = Math.min(fa, fb), df = Math.abs(fb - fa), s = 0.24 / (0.0207 * f1 + 18.96);
    D += aa * ab * (Math.exp(-3.5 * s * df) - Math.exp(-5.75 * s * df));
  }
  return D;
}
export const TIMBRI_PROVA = {
  armonico: [[1, 1], [2, 0.5], [3, 0.28], [4, 0.14]],                              // arpa dopo i primi istanti: multipli interi
  campana: [[1, 1], [2.76, 0.42], [5.4, 0.2]],                                     // il vecchio timbro «bell»
};
export function rugosita(freqs, timbro = 'armonico') {
  const P = [];
  for (const f of freqs) for (const [m, a] of TIMBRI_PROVA[timbro]) P.push([f * m, a]);
  return sethares(P);
}

// ----------------------------------------------------------------------------------------------- risonanze
// Coppie di orbite vicine nell'elenco (ordinate per periodo) il cui rapporto è quasi un rapporto di interi piccoli: 2:1, 3:2, 5:3…
// Sono le stesse proporzioni degli intervalli musicali (2:1 ottava, 3:2 quinta, 4:3 quarta).
export function risonanze(P, { tol = 0.008, max = 8 } = {}) {
  const ord = [...P.keys()].sort((a, b) => P[a] - P[b]), out = [];
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  for (let k = 0; k + 1 < ord.length; k++) {
    const i = ord[k], j = ord[k + 1], r = P[j] / P[i];
    for (let q = 1; q < max; q++) {
      const p = Math.round(r * q);
      if (p > q && p <= max && gcd(p, q) === 1 && Math.abs(r * q / p - 1) < tol) { out.push({ i, j, p, q, err: r * q / p - 1 }); break; }
    }
  }
  return out;
}
