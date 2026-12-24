// Origine del Sistema Solare — una scena guidata da un cursore (u da 0 a 1): la nube che crolla, il disco, la stella che si accende, la polvere che si fa sasso,
// i pianeti, l'urto che fece la Luna. La scena è una funzione di `u` (più un tempo per i piccoli moti): si scorre avanti e indietro quanto si vuole.
// Le particelle sono sempre le stesse (generatore con seme fisso). Le distanze del disco sono in scala logaritmica: altrimenti i pianeti rocciosi
// starebbero tutti in un punto. I numeri dei testi sono quelli della letteratura (meteoriti, modelli di disco, simulazioni dell'urto), sempre «circa».

const TAU = Math.PI * 2;
const S = (it, en) => ({ it, en });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, s) => a + (b - a) * s;
const ss = (a, b, x) => { const s = clamp((x - a) / (b - a), 0, 1); return s * s * (3 - 2 * s); };
const wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

export const STAGES = [
  {
    id: 'cloud', u0: 0.00, u1: 0.16, hue: 268, name: S('La nube', 'The cloud'), short: S('La nube', 'The cloud'),
    text: S('Tutto comincia con una nube fredda di gas e polvere: quasi tutta idrogeno ed elio, più un pizzico di ciò che altre stelle, prima del Sole, avevano cotto e disperso: carbonio, ossigeno, ferro. Siamo fatti di quel pizzico. A un certo punto, forse per l’onda d’urto di una supernova vicina (nei meteoriti restano tracce di alluminio-26 e ferro-60, che nascono così), un grumo largo meno di un anno luce comincia a cadere su se stesso.',
      'Everything starts with a cold cloud of gas and dust: almost all hydrogen and helium, plus a pinch of what stars before the Sun had cooked and scattered: carbon, oxygen, iron. We are made of that pinch. At some point, perhaps from the shock wave of a nearby supernova (meteorites still hold traces of aluminium-26 and iron-60, which are born that way), a clump less than a light-year wide begins to fall in on itself.'),
    word: S('Si chiama «nube molecolare» perché è così fredda, circa −260 °C, che gli atomi si legano in molecole. «Molecola» viene dal latino moles, «massa»: una piccola massa di atomi legati.',
      'It is called a “molecular cloud” because it is so cold, about −260 °C, that atoms bind into molecules. “Molecule” comes from Latin moles, “mass”: a little mass of bound atoms.'),
    facts: [[S('Temperatura', 'Temperature'), S('circa −260 °C', 'about −260 °C')], [S('Composizione', 'Made of'), S('98% idrogeno ed elio', '98% hydrogen and helium')]],
  },
  {
    id: 'collapse', u0: 0.16, u1: 0.36, hue: 24, name: S('Il collasso', 'The collapse'), short: S('Il collasso', 'Collapse'),
    text: S('Il grumo si contrae e, come chi pattina sul ghiaccio e stringe le braccia al corpo, gira sempre più in fretta: si conserva il momento angolare. La rotazione impedisce che tutto cada al centro, e la nube si schiaccia in un disco. Al centro c’è una protostella; attorno, un disco di gas e polvere. Tutto questo in appena un centinaio di migliaia di anni.',
      'The clump shrinks and, like a skater drawing the arms in, spins faster and faster: angular momentum is conserved. The spin keeps everything from falling to the centre, and the cloud flattens into a disc. At the centre sits a protostar; around it, a disc of gas and dust. All of this in barely a hundred thousand years.'),
    word: S('«Collasso» viene dal latino collapsus, «caduto insieme»: tutta la materia cade verso lo stesso punto.',
      '“Collapse” comes from Latin collapsus, “fallen together”: all the matter falls toward the same point.'),
    facts: [[S('Durata', 'Duration'), S('circa 100.000 anni', 'about 100,000 years')], [S('Rotazione', 'Spin'), S('sempre più veloce', 'faster and faster')]],
  },
  {
    id: 'star', u0: 0.36, u1: 0.56, hue: 46, name: S('Si accende il Sole', 'The Sun switches on'), short: S('Si accende', 'Ignition'),
    text: S('La protostella accumula materia dal disco, si contrae e si scalda; quando il centro supera i dieci milioni di gradi si accende la fusione dell’idrogeno: nasce il Sole come lo conosciamo. Intanto, giovane e irrequieto, soffia via gas con due getti dai poli, a centinaia di chilometri al secondo.',
      'The protostar gathers matter from the disc, shrinks and heats up; when its centre passes ten million degrees hydrogen fusion ignites: the Sun is born as we know it. Meanwhile, young and restless, it blows gas away in two jets from its poles, at hundreds of kilometres per second.'),
    word: S('Sole in latino è sol, in greco hélios, in inglese sun: parole parenti, nate da una stessa radice indoeuropea.',
      'Sun in Latin is sol, in Greek hélios, in Italian sole: related words, born from one Indo-European root.'),
    facts: [[S('Al centro', 'At the centre'), S('10 milioni di gradi', '10 million degrees')], [S('Getti', 'Jets'), S('centinaia di km/s', 'hundreds of km/s')]],
  },
  {
    id: 'dust', u0: 0.56, u1: 0.72, hue: 200, name: S('Dalla polvere ai sassi', 'From dust to rocks'), short: S('Polvere e sassi', 'Dust to rocks'),
    text: S('Nel disco i granelli di polvere si urtano e si attaccano: diventano ciottoli, poi massi, poi planetesimi larghi chilometri. I primi solidi del Sistema Solare, minuscoli grani ricchi di calcio e alluminio, si formarono 4,567 miliardi di anni fa: è il nostro «anno zero», e su di essi si misura l’età di tutto. Oltre circa 2,7 UA, la linea del ghiaccio, fa abbastanza freddo perché l’acqua sia ghiaccio e i granelli crescano molto di più.',
      'In the disc, dust grains collide and stick: they become pebbles, then boulders, then planetesimals kilometres wide. The first solids of the Solar System, tiny grains rich in calcium and aluminium, formed 4.567 billion years ago: our “year zero”, against which everything is dated. Beyond about 2.7 AU, the frost line, it is cold enough for water to be ice and grains grow much bigger.'),
    word: S('«Planetesimo» è «pianeta» più «infinitesimo»: un pianeta in miniatura. E «pianeta» viene dal greco planétes, «errante»: una stella che non sta ferma.',
      '“Planetesimal” is “planet” plus “infinitesimal”: a planet in miniature. And “planet” comes from Greek planétes, “wanderer”: a star that does not stay still.'),
    facts: [[S('Linea del ghiaccio', 'Frost line'), S('circa 2,7 UA', 'about 2.7 AU')], [S('Primi solidi', 'First solids'), S('4,567 miliardi di anni fa', '4.567 billion years ago')]],
  },
  {
    id: 'planets', u0: 0.72, u1: 0.88, hue: 150, name: S('I pianeti', 'The planets'), short: S('I pianeti', 'Planets'),
    text: S('Vicino al Sole fa troppo caldo perché il ghiaccio resista: restano roccia e metalli, e nascono piccoli pianeti rocciosi: Mercurio, Venere, Terra, Marte. Oltre la linea del ghiaccio c’è molto più materiale: i nuclei crescono in fretta, catturano il gas del disco prima che sparisca e diventano Giove e Saturno, poi Urano e Nettuno. In pochi milioni di anni il vento del Sole spazza via il gas rimasto. Ai pianeti rocciosi servono ancora decine di milioni di anni di urti per finire.',
      'Near the Sun it is too hot for ice to survive: only rock and metal remain, and small rocky planets form: Mercury, Venus, Earth, Mars. Beyond the frost line there is far more material: cores grow fast, capture the disc’s gas before it vanishes and become Jupiter and Saturn, then Uranus and Neptune. Within a few million years the Sun’s wind sweeps away the leftover gas. The rocky planets still need tens of millions of years of collisions to finish.'),
    word: S('Fra Marte e Giove restano i sassi che non sono mai diventati un pianeta: gli asteroidi. «Asteroide» vuol dire «simile a una stella»: William Herschel li battezzò così perché al telescopio sono puntini, come le stelle.',
      'Between Mars and Jupiter remain the rocks that never became a planet: the asteroids. “Asteroid” means “star-like”: William Herschel named them so because in a telescope they are points, like stars.'),
    facts: [[S('Il gas del disco', 'The disc’s gas'), S('sparisce in 3–10 milioni di anni', 'gone in 3–10 million years')], [S('Pianeti rocciosi', 'Rocky planets'), S('finiti in 30–100 milioni di anni', 'finished in 30–100 million years')]],
  },
  {
    id: 'moon', u0: 0.88, u1: 1.00, hue: 36, name: S('L’urto che fece la Luna', 'The impact that made the Moon'), short: S('La Luna', 'The Moon'),
    text: S('Circa 4,5 miliardi di anni fa una Terra giovane e rovente fu colpita da un corpo grande come Marte, che gli astronomi chiamano Theia, come la titanide madre di Selene, la Luna. L’urto scagliò in orbita un anello di roccia fusa che in poco tempo si raccolse in un solo corpo: la Luna. Allora era a poche decine di migliaia di chilometri dalla Terra e riempiva il cielo; oggi è a 384.400 km e si allontana di 3,8 centimetri l’anno.',
      'About 4.5 billion years ago a young, red-hot Earth was struck by a body the size of Mars, which astronomers call Theia, after the Titan mother of Selene, the Moon. The impact flung a ring of molten rock into orbit that soon gathered into a single body: the Moon. Back then it was only a few tens of thousands of kilometres away and filled the sky; today it is 384,400 km away and drifts off by 3.8 centimetres a year.'),
    word: S('«Luna» viene dal latino lucna, «la luminosa», dalla stessa radice di «luce»; il greco Selene viene da sélas, «chiarore».',
      '“Moon” is luna in Latin, from lucna, “the bright one”, from the same root as “light”; the Greek Selene comes from sélas, “brightness”.'),
    facts: [[S('Theia', 'Theia'), S('come Marte: circa metà della Terra', 'Mars-sized: about half of Earth')], [S('La Luna oggi', 'The Moon today'), S('384.400 km, +3,8 cm l’anno', '384,400 km, +3.8 cm a year')]],
  },
];
export function stageOf(u) { u = clamp(u, 0, 1); for (const s of STAGES) if (u < s.u1) return s; return STAGES[STAGES.length - 1]; }

// quanti miliardi di anni fa, nei punti della scena (i valori sono «circa»: l'inizio del collasso non si conosce al milione di anni)
const AGO = [[0, 4.60], [0.36, 4.58], [0.56, 4.567], [0.72, 4.565], [0.88, 4.52], [1, 4.51]];
export function agoAt(u) {
  u = clamp(u, 0, 1);
  for (let i = 1; i < AGO.length; i++) if (u <= AGO[i][0]) { const a = AGO[i - 1], b = AGO[i]; return lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])); }
  return AGO[AGO.length - 1][1];
}

// ------------------------------------------------------------------------------------------------------------------ il disco
const N = 1400, A0 = 0.2, A1 = 45, LOGR = Math.log(A1 / A0);
const xOfA = (a) => Math.log(a / A0) / LOGR;
export const FROST = xOfA(2.7);
const PL = [
  { id: 'mercury', a: 0.387, col: '#b9b2a8', r: 2.0, w0: 0.80, w1: 0.88 },
  { id: 'venus', a: 0.723, col: '#ecd9a4', r: 3.2, w0: 0.80, w1: 0.88 },
  { id: 'earth', a: 1.0, col: '#58a4ec', r: 3.4, w0: 0.80, w1: 0.88, lab: S('Terra', 'Earth') },
  { id: 'mars', a: 1.524, col: '#d9704f', r: 2.6, w0: 0.79, w1: 0.87 },
  { id: 'jupiter', a: 5.2, col: '#dcb88c', r: 7.2, w0: 0.66, w1: 0.76, lab: S('Giove', 'Jupiter') },
  { id: 'saturn', a: 9.54, col: '#ead7a6', r: 6.2, w0: 0.68, w1: 0.78 },
  { id: 'uranus', a: 19.2, col: '#92d9e6', r: 4.6, w0: 0.70, w1: 0.80 },
  { id: 'neptune', a: 30.1, col: '#6288ee', r: 4.6, w0: 0.72, w1: 0.82, lab: S('Nettuno', 'Neptune') },
];
PL.forEach((p, i) => { p.x = xOfA(p.a); p.phi = (i * 2.399963) % TAU; });             // gli angoli di partenza: l'angolo aureo, così non si allineano mai

const COL = { dust: [205, 120, 82], gas: [128, 104, 196], rock: [238, 192, 140], ice: [176, 220, 248], gasLate: [96, 128, 176] };
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rgb = (c, k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;

function sprite(r, g, b) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const c = cv.getContext('2d'), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.35, `rgba(${r},${g},${b},.45)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  c.fillStyle = gr; c.fillRect(0, 0, 32, 32); return cv;
}


// scrive un'etichetta accanto a un oggetto; se uscirebbe dal bordo la mette dall'altra parte
function tag(c, text, px, py, r, W) {
  const w = c.measureText(text).width;
  if (px + r + 4 + w > W - 4) { c.textAlign = 'right'; c.fillText(text, px - r - 4, py - r - 2); }
  else { c.textAlign = 'left'; c.fillText(text, px + r + 4, py - r - 2); }
}

export class OriginScene {
  constructor() {
    const R = rng(0x5eed1), n = N;
    this.x0 = new Float32Array(n); this.y0 = new Float32Array(n); this.z0 = new Float32Array(n);
    this.X = new Float32Array(n); this.phi = new Float32Array(n); this.zd = new Float32Array(n);
    this.kind = new Uint8Array(n); this.bk = new Uint8Array(n); this.cap = new Int8Array(n); this.side = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const th = Math.acos(2 * R() - 1), ph = R() * TAU, rho = Math.pow(R(), 0.6) * 0.96;           // la nube: una sfera, più densa al centro
      this.x0[i] = rho * Math.sin(th) * Math.cos(ph); this.y0[i] = rho * Math.sin(th) * Math.sin(ph); this.z0[i] = rho * Math.cos(th);
      const X = R() < 0.5 ? 0.03 + 0.97 * Math.sqrt(R()) : 0.03 + 0.97 * R();                       // il disco
      this.X[i] = X; this.phi[i] = R() * TAU; this.zd[i] = (R() - 0.5) * 0.05;
      this.kind[i] = R() < 0.4 ? 1 : 0; this.bk[i] = Math.floor(R() * 6); this.side[i] = X > FROST ? 1 : 0;
      let best = -1, bd = 0.045;
      PL.forEach((p, j) => { const dd = Math.abs(X - p.x); if (dd < bd) { bd = dd; best = j; } });
      this.cap[i] = best >= 0 && R() < 0.72 ? best : -1;
    }
    this.bg = []; for (let i = 0; i < 70; i++) this.bg.push([R(), R(), 0.25 + 0.5 * R(), 0.6 + R() * 0.9]);
    // la scena dell'urto: i frammenti
    this.deb = []; for (let i = 0; i < 240; i++) this.deb.push({ rho: 1.3 + 2.2 * Math.pow(R(), 0.8), th: R() * TAU, a: (R() - 0.5) * 2.2, len: 0.5 + R() * 1.6, h: R() });
    this.crust = []; for (let i = 0; i < 12; i++) this.crust.push([R() * TAU, R() * 0.8, 0.12 + R() * 0.22]);
    this.spr = null;
  }
  _sprites() { if (!this.spr) this.spr = { warm: sprite(214, 132, 88), violet: sprite(130, 104, 200), blue: sprite(104, 140, 190) }; return this.spr; }

  draw(c, W, H, u, ts) {
    c.clearRect(0, 0, W, H);
    for (const b of this.bg) { c.globalAlpha = b[2] * 0.7; c.fillStyle = '#cfe0ff'; c.fillRect(b[0] * W, b[1] * H, b[3], b[3]); }
    c.globalAlpha = 1;
    const disc = 1 - ss(0.86, 0.9, u), moon = ss(0.86, 0.9, u);
    if (disc > 0.01) this._disc(c, W, H, u, ts, disc);
    if (moon > 0.01) this._moon(c, W, H, u, ts, moon);
  }

  _disc(c, W, H, u, ts, A) {
    const cx = W / 2, cy = H / 2 + 6, Sc = Math.min(W, H) / 2 - 8, sp = this._sprites();
    const d = ss(0.22, 0.52, u), k1 = ss(0.02, 0.26, u), sc = 1 - 0.5 * k1;
    const el = 0.55 + 0.6 * ss(0.2, 0.7, u), sinE = Math.sin(el), cosE = Math.cos(el);
    const spin = 1.2 * u + 26 * u * u * u, cs = Math.cos(spin), sn = Math.sin(spin);
    const gasFade = 1 - ss(0.76, 0.9, u);
    c.save(); c.globalAlpha = A; c.globalCompositeOperation = 'lighter';
    // il nucleo denso della nube: si scalda mentre cade
    const core = k1 * (1 - ss(0.34, 0.5, u));
    if (core > 0.01) { const g = c.createRadialGradient(cx, cy, 0, cx, cy, Sc * 0.34); g.addColorStop(0, `rgba(255,150,90,${0.5 * core})`); g.addColorStop(1, 'rgba(255,120,70,0)'); c.fillStyle = g; c.fillRect(cx - Sc, cy - Sc, Sc * 2, Sc * 2); }
    // colori delle particelle: la nube è bruna e viola; quando il disco si scalda dentro e si gela fuori, i granelli si dividono in rocciosi e ghiacciati
    const sep = ss(0.52, 0.66, u), late = ss(0.7, 0.9, u);
    const pal = [[], []];
    for (let side = 0; side < 2; side++) for (let b = 0; b < 6; b++) pal[side][b] = rgb(mixc(COL.dust, side ? COL.ice : COL.rock, sep), 0.8 + 0.04 * b);
    const dust = 0.34 + 0.3 * ss(0.4, 0.7, u);
    const wasPlanet = []; PL.forEach((p, j) => { wasPlanet[j] = 1 + d * (Math.pow(0.25 / (p.x + 0.12), 1.5) - 1); });
    for (let i = 0; i < N; i++) {
      const j = this.cap[i]; let Xi = this.X[i], al = 1, capc = 0;
      if (j >= 0) { capc = ss(PL[j].w0, PL[j].w1, u); Xi = lerp(Xi, PL[j].x, capc); al = 1 - 0.94 * capc * capc; }
      const gas = this.kind[i] === 1; if (gas) al *= gasFade; if (al < 0.03) continue;
      const om = 1 + d * (Math.pow(0.25 / (Xi + 0.12), 1.5) - 1);
      let th = this.phi[i] + spin * om;
      if (capc > 0) th += wrap(PL[j].phi + spin * wasPlanet[j] - th) * capc * capc;           // chi viene catturato scivola verso il suo pianeta
      const xd = Xi * Math.cos(th), yd = Xi * Math.sin(th), zz = this.zd[i] * (0.4 + Xi);
      const xc = (this.x0[i] * cs - this.y0[i] * sn) * sc, yc = (this.x0[i] * sn + this.y0[i] * cs) * sc, zc = this.z0[i] * sc;
      const x = xc + (xd - xc) * d, y = yc + (yd - yc) * d, z = zc + (zz - zc) * d;
      const px = cx + x * Sc, py = cy + (y * sinE - z * cosE) * Sc;
      if (gas) {
        const s = 9 + 3 * this.bk[i];
        c.globalAlpha = A * al * 0.13 * (1 - late); c.drawImage(sp.violet, px - s / 2, py - s / 2, s, s);
        if (late > 0.02) { c.globalAlpha = A * al * 0.13 * late; c.drawImage(sp.blue, px - s / 2, py - s / 2, s, s); }
      } else {
        c.globalAlpha = A * al * dust; c.fillStyle = pal[this.side[i]][this.bk[i]]; const s = 1.2 + (this.bk[i] > 3 ? 0.7 : 0); c.fillRect(px - s / 2, py - s / 2, s, s);
      }
    }
    c.globalAlpha = A; c.globalCompositeOperation = 'source-over';
    // le corsie dei pianeti e la linea del ghiaccio
    const ring = (x, a, dash) => { c.beginPath(); c.ellipse(cx, cy, x * Sc, x * Sc * sinE, 0, 0, TAU); c.globalAlpha = A * a; if (dash) c.setLineDash(dash); c.stroke(); c.setLineDash([]); };
    const lanes = ss(0.52, 0.62, u);
    if (lanes > 0.01) { c.lineWidth = 1; c.strokeStyle = 'rgba(180,200,255,1)'; for (const p of PL) ring(p.x, 0.08 * lanes + 0.1 * ss(p.w0, p.w1, u)); }
    const fl = ss(0.54, 0.62, u) * (1 - ss(0.86, 0.9, u));
    if (fl > 0.01) {
      c.lineWidth = 1.3; c.strokeStyle = 'rgba(160,225,255,1)'; ring(FROST, 0.55 * fl, [4, 5]);
      // il nome sta nell'angolo, come in una legenda: accanto alla linea ci passavano sopra Giove e Nettuno
      c.globalAlpha = A * 0.8 * fl; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(14, H - 14); c.lineTo(32, H - 14); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#bfe6ff'; c.font = '600 10px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText(this.lang === 'en' ? 'frost line' : 'linea del ghiaccio', 38, H - 10.5);
    }
    // i getti della stella giovane (lungo l'asse del disco)
    const jet = ss(0.34, 0.42, u) * (1 - ss(0.58, 0.66, u));
    if (jet > 0.01) {
      const L = Sc * 0.95 * jet;
      for (const sgn of [-1, 1]) {
        const g = c.createLinearGradient(cx, cy, cx, cy + sgn * L * cosE); g.addColorStop(0, 'rgba(190,225,255,.85)'); g.addColorStop(1, 'rgba(190,225,255,0)');
        c.globalAlpha = A * jet; c.strokeStyle = g; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(ts * 3 + sgn) * 1.5, cy + sgn * L * cosE); c.stroke();
      }
    }
    // la stella: da bagliore rosso di protostella a Sole giallo-bianco, con un lampo all'accensione
    const star = ss(0.14, 0.4, u), lit = ss(0.4, 0.56, u), flash = Math.exp(-Math.pow((u - 0.545) / 0.018, 2));
    if (star > 0.01) {
      const col = mixc([255, 96, 56], [255, 236, 190], lit), r = lerp(3, 7, lit) * (1 + 0.5 * flash), halo = Sc * (0.06 + 0.1 * lit + 0.5 * flash);
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, halo); g.addColorStop(0, rgb(col)); g.addColorStop(0.25, `rgba(${col.map(Math.round).join(',')},.35)`); g.addColorStop(1, `rgba(${col.map(Math.round).join(',')},0)`);
      c.globalAlpha = A * star; c.fillStyle = g; c.fillRect(cx - halo, cy - halo, halo * 2, halo * 2);
      c.globalAlpha = A * star; c.fillStyle = rgb(mixc(col, [255, 255, 255], 0.5)); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
      c.globalCompositeOperation = 'source-over';
    }
    // i pianeti
    for (let j = 0; j < PL.length; j++) {
      const p = PL[j], g = ss(p.w0 + 0.01, p.w1 + 0.02, u); if (g < 0.03) continue;
      const th = p.phi + spin * wasPlanet[j], x = Math.cos(th) * p.x, y = Math.sin(th) * p.x;
      const px = cx + x * Sc, py = cy + y * sinE * Sc, r = p.r * (0.3 + 0.7 * g);
      c.globalAlpha = A * g; c.fillStyle = p.col; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(px - r * 0.3, py - r * 0.3, r * 0.4, 0, TAU); c.fill();
      if (p.lab && W > 300 && g > 0.7) { c.globalAlpha = A * 0.85; c.fillStyle = '#e8eefc'; c.font = '600 10px system-ui, sans-serif'; tag(c, this.lang === 'en' ? p.lab.en : p.lab.it, px, py, r, W); }
    }
    c.restore();
  }

  // l'urto: Theia arriva, il lampo, i frammenti si dispongono in anello e si raccolgono nella Luna
  _moon(c, W, H, u, ts, A) {
    const s = clamp((u - 0.86) / 0.14, 0, 1), U = Math.min(W, H), Re = U * 0.16, E = { x: W * 0.4, y: H * 0.52 }, tilt = 0.4;
    const ang = -0.6, Rt = Re * 0.53, dist = Re + Rt, P0 = { x: E.x + Math.cos(ang) * dist, y: E.y + Math.sin(ang) * dist };
    c.save(); c.globalAlpha = A;
    // la Terra primordiale: roccia fusa che si raffredda
    const hot = 1 - 0.55 * ss(0.5, 1, s), pulse = 0.04 * Math.sin(ts * 2);
    const ball = (x, y, r, k) => {
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      g.addColorStop(0, `rgb(255,${Math.round(205 * k)},${Math.round(120 * k)})`); g.addColorStop(0.6, `rgb(${Math.round(220 * k + 20)},${Math.round(90 * k)},${Math.round(40 * k)})`); g.addColorStop(1, `rgb(${Math.round(90 * k)},20,16)`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    };
    const halo = c.createRadialGradient(E.x, E.y, Re * 0.9, E.x, E.y, Re * 1.6); halo.addColorStop(0, `rgba(255,120,60,${0.35 * hot})`); halo.addColorStop(1, 'rgba(255,120,60,0)');
    c.fillStyle = halo; c.fillRect(E.x - Re * 2, E.y - Re * 2, Re * 4, Re * 4);
    ball(E.x, E.y, Re, hot + pulse);
    c.save(); c.beginPath(); c.arc(E.x, E.y, Re, 0, TAU); c.clip(); c.fillStyle = `rgba(40,12,10,${0.55 * ss(0.4, 1, s)})`;
    for (const k of this.crust) { c.beginPath(); c.ellipse(E.x + Math.cos(k[0]) * k[1] * Re, E.y + Math.sin(k[0]) * k[1] * Re, k[2] * Re, k[2] * Re * 0.7, k[0], 0, TAU); c.fill(); }
    c.restore();
    // Theia
    const arrive = ss(0, 0.3, s), tx = lerp(W * 1.02, P0.x, arrive), ty = lerp(P0.y - H * 0.28, P0.y, arrive), tg = 1 - ss(0.3, 0.36, s);
    if (tg > 0.01) { c.globalAlpha = A * tg; ball(tx, ty, Rt * (0.7 + 0.3 * tg), 0.55); c.fillStyle = '#e8eefc'; c.font = '600 10px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Theia', Math.max(20, Math.min(W - 20, tx)), ty - Rt - 6); c.globalAlpha = A; }
    // il lampo
    const fl = Math.exp(-Math.pow((s - 0.34) / 0.07, 2));
    if (fl > 0.02) { const r = Re * (0.6 + 1.6 * ss(0.3, 0.5, s)); const g = c.createRadialGradient(P0.x, P0.y, 0, P0.x, P0.y, r); g.addColorStop(0, `rgba(255,250,220,${0.95 * fl})`); g.addColorStop(0.4, `rgba(255,170,90,${0.5 * fl})`); g.addColorStop(1, 'rgba(255,120,60,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(P0.x - r, P0.y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; }
    // frammenti → anello → Luna
    const burst = clamp((s - 0.32) / 0.3, 0, 1), ringK = ss(0.32, 0.64, s), acc = ss(0.64, 0.92, s);
    const rhoM = lerp(3.0, 3.5, ss(0.9, 1, s)), thM = 0.5 + (s - 0.3) * 9;
    if (s > 0.32) {
      c.globalCompositeOperation = 'lighter';
      for (const q of this.deb) {
        const th = q.th + (s - 0.32) * 11 / Math.pow(q.rho, 1.5);
        let rho = q.rho, tt = th;
        if (acc > 0) { rho = lerp(rho, rhoM, acc); tt = th + wrap(thM - th) * acc; }
        const rx = E.x + Math.cos(tt) * rho * Re, ry = E.y + Math.sin(tt) * rho * Re * tilt;
        const ox = P0.x + Math.cos(ang + q.a) * q.len * Re * Math.sin(burst * Math.PI * 0.5) * 1.6, oy = P0.y + Math.sin(ang + q.a) * q.len * Re * Math.sin(burst * Math.PI * 0.5) * 1.6;
        const px = lerp(ox, rx, ringK), py = lerp(oy, ry, ringK), al = (1 - acc * acc) * (0.35 + 0.5 * (1 - ss(0.5, 1, s)) * 0.8);
        c.globalAlpha = A * al; c.fillStyle = q.h > 0.5 ? 'rgb(255,176,100)' : 'rgb(230,130,90)'; const z = 1.4 + q.h * 1.4; c.fillRect(px - z / 2, py - z / 2, z, z);
      }
      c.globalCompositeOperation = 'source-over';
    }
    // la Luna
    const mg = ss(0.62, 0.92, s);
    if (mg > 0.02) {
      const mx = E.x + Math.cos(thM) * rhoM * Re, my = E.y + Math.sin(thM) * rhoM * Re * tilt, mr = Re * 0.27 * mg;
      c.globalAlpha = A * 0.25 * mg; c.strokeStyle = '#bcd0f0'; c.lineWidth = 1; c.setLineDash([3, 5]); c.beginPath(); c.ellipse(E.x, E.y, rhoM * Re, rhoM * Re * tilt, 0, 0, TAU); c.stroke(); c.setLineDash([]);
      const g = c.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr); g.addColorStop(0, '#f2efe8'); g.addColorStop(1, '#8c8a86');
      c.globalAlpha = A * mg; c.fillStyle = g; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
      if (W > 300 && s > 0.94) { c.fillStyle = '#e8eefc'; c.font = '600 10px system-ui, sans-serif'; tag(c, this.lang === 'en' ? 'Moon' : 'Luna', mx, my, mr + 1, W); }
    }
    if (W > 300 && s > 0.1) { c.globalAlpha = A * 0.85; c.fillStyle = '#e8eefc'; c.font = '600 10px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(this.lang === 'en' ? 'Earth' : 'Terra', E.x, E.y + Re + 15); }
    c.restore();
  }
}
