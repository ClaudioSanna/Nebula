// La regia, dentro la pagina: calcola i tempi dalla voce, muove la camera, consegna i fotogrammi (gira) e poi scritte e suono (monta).
// L'orologio della pagina è finto: ogni fotogramma vale un trentesimo di secondo, qualunque sia il tempo che ci vuole a disegnarlo. Così niente scatti e niente sfarfallii.
import { Testi, parole, battute, unisci, formato, W, H } from './testi.mjs';
import { REEL } from './reel.mjs';
import { LUNGHI, Largo, srt, srtAltra } from './lunghi.mjs';
import { TRAILER } from './trailer.mjs';
import { scie } from './scie.mjs';
import { prepare, silence } from '/kosmico/js/studioaudio.js';
export const FPS = 30, FIRMA = 3.1; const SR = 48000, PRE = 5, GIORNO = Date.UTC(2026, 11, 21, 12), BASE = 3e5;      // giorno e ora uguali per tutti: i pezzi si girano in parallelo e devono combaciare
const app = window.__app, k = window.__k, vero = performance.now.bind(performance), oggi = Date.now.bind(Date); let finto = null; performance.now = () => (finto === null ? vero() : finto); Date.now = () => (finto === null ? oggi() : GIORNO + finto);
const attesa = (ms = 0) => new Promise((y) => setTimeout(y, ms)), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const manda = async (dove, corpo) => { const r = await fetch('/__reel/' + dove, { method: 'POST', body: corpo }); if (!r.ok) throw new Error(dove + ' ' + r.status); return r.text(); };
export const trova = (id) => { const r = LUNGHI.find((q) => q.id === id && location.search.includes('largo')) || [...REEL, ...TRAILER].find((q) => q.id === id); if (!r) throw new Error('reel sconosciuto: ' + id); formato(...(r.largo ? [1920, 1080] : [1080, 1920])); return r; };

const scritte = (r, q) => new (r.testi || (r.largo ? Largo : Testi))(r, q);      // un reel può portarsi le sue: vedi trailer.mjs

// ------------------------------------------------------------------------------------------- i tempi
const semplice = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export async function tempi(r) {
  const V = await (await fetch('/__reel/voci.json')).json(), ctx = new OfflineAudioContext(1, 1, SR), voci = []; let t = r.inizio ?? 0.5;
  for (const v of r.voci) {      // il carattere dell'app non ha la «a» lunga: nei sottotitoli diventa una a. I numeri lunghi prendono i punti: 450.000
    const q = typeof v === 'string' ? { k: v } : v, testo = unisci(q.testo || V[q.k] || '').replace(/ā/g, 'a'); if (!testo) throw new Error('voce sconosciuta: ' + q.k); const f = await fetch(`/kosmico/voce/it/${q.k}.mp3`), a = await ctx.decodeAudioData(await f.arrayBuffer()), pcm = a.getChannelData(0), m = parole(V[q.k], pcm, a.sampleRate);
    t = q.a ?? t + (q.prima || 0); const da = t - m.da, mostra = testo.replace(/(?<![\d.,])\d{5,}(?![\d.,]*\d)/g, (n) => n.replace(/\B(?=(\d{3})+$)/g, '.')).trim().split(/\s+/); if (mostra.length !== m.parole.length) throw new Error(`«${q.k}»: ${mostra.length} parole scritte, ${m.parole.length} dette`);
    const P = m.parole.map((p, i) => ({ p: mostra[i], t0: p.t0 + da, t1: p.t1 + da })); voci.push({ k: q.k, pcm, da, t0: t, t1: m.a + da, P, muta: q.muta }); t = m.a + da + (q.dopo ?? 0.5);
  }
  const fineVoce = voci.length ? voci[voci.length - 1].t1 : t, firma = r.durata ? r.durata - FIRMA : fineVoce + (r.coda ?? 0.9), D = firma + (r.chiusa ?? FIRMA), tutte = voci.flatMap((v) => v.P);
  // «quando»: a che secondo Rigel dice quella parola (o quel gruppo di parole)
  const cerca = (s, da = 0) => { const q = s.split(/\s+/).map(semplice), L = tutte.map((p) => semplice(p.p)); for (let i = da; i <= L.length - q.length; i++) if (q.every((w, j) => L[i + j] === w || (j === q.length - 1 && L[i + j].endsWith(w)) || (j === 0 && L[i].endsWith(w)))) return i; throw new Error(`«${s}» non c’è`); };
  const quando = (s, bordo = 0) => (typeof s === 'number' ? s : bordo ? tutte[cerca(s) + s.split(/\s+/).length - 1].t1 : tutte[cerca(s)].t0);
  for (const s of r.oro || []) { const i = cerca(s); for (let j = 0; j < s.split(/\s+/).length; j++) tutte[i + j].oro = true; }
  const grandi = (r.grandi || []).map((g) => { const t0 = quando(g.a) + (g.piu || 0); return { ...g, t0, t1: g.fino !== undefined ? quando(g.fino, 1) + 0.3 : t0 + (g.dura || 3) }; });
  return { voci, D, firma, fineVoce, titoloFine: r.titoloFine === undefined ? 3.6 : quando(r.titoloFine), battute: voci.filter((v) => !v.muta).flatMap((v) => battute(v.P)), grandi, quando };
}

// ------------------------------------------------------------------------------------------- la camera
// punti: [secondo, distanza, giro, altezza]; in mezzo una curva liscia (anche in partenza e all'arrivo: il video comincia già in movimento)
export function curva(punti) {
  const P = [...punti].sort((a, b) => a[0] - b[0]), n = P.length, d = P[0].length - 1, M = P.map((p, i) => Array.from({ length: d }, (_, c) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; if (i > 0 && i < n - 1) { const s0 = (p[c + 1] - a[c + 1]) / (p[0] - a[0]), s1 = (b[c + 1] - p[c + 1]) / (b[0] - p[0]); return s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1); } return b[0] > a[0] ? (b[c + 1] - a[c + 1]) / (b[0] - a[0]) : 0; }));
  return (t) => { if (n === 1) return P[0].slice(1); let i = 0; while (i < n - 2 && t > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], h = b[0] - a[0], u = (t - a[0]) / h; return Array.from({ length: d }, (_, c) => { if (u <= 0) return a[c + 1] + M[i][c] * h * u; if (u >= 1) return b[c + 1] + M[i + 1][c] * h * (u - 1); const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[c + 1] + (u3 - 2 * u2 + u) * h * M[i][c] + (3 * u2 - 2 * u3) * b[c + 1] + (u3 - u2) * h * M[i + 1][c]; }); };
}
export class Regia {
  constructor(r, q) { this.app = app; this.nav = app.nav; this.k = k; this.r = r; this.q = q; this.D = q.D; this.quando = q.quando; this.i = 0; }
  // inquadra un corpo e lascia che `passo` lo segua con una curva; dist in multipli della distanza di inquadratura
  piano(id, punti, o = {}) { const t = app.find(id); if (!t) throw new Error('corpo sconosciuto: ' + id); const D = o.assoluta ? 1 : app.ui.cat.viewDistFor(t); this._c = { t, f: curva(punti.map(([s, d, y, p]) => [this.quando(s), Math.log(d * D), y, p])) }; const [d, y, p] = this._c.f(this.t || 0); this.nav.jumpTo(t, Math.exp(d), y, p); }
  segui(t) { const c = this._c; if (!c) return; const [d, y, p] = c.f(t), n = this.nav; n.flight = null; n.yawV = n.pitchV = 0; n.logDist = n.logDistT = d; n.yaw = y; n.pitch = clamp(p, -1.5, 1.5); }
  data(anno, mese = 1, giorno = 1, ora = 0) { app.jd = Date.UTC(anno, mese - 1, giorno, ora) / 864e5 + 2440587.5; }
  luce(id, dist, giro = 0.5, alto = 0.25) { return app.inLuce(app.find(id), dist, giro, alto); }
}

// ------------------------------------------------------------------------------------------- set pulito: niente scritte dell'app, niente orbite, qualità alta
const misura = (w, h) => { app.R.forceSize = { w, h }; app.R.resize(true); };
async function allestisci(r, w, h) {
  if (app.intro && app.intro.active && !r.apertura) app.intro.finish('skip'); app.paused = true; app.rigel.cfg.introVoice = false; app.sound.keepAwake = true;
  Object.assign(app.layers, { constellations: false, orbits: false, labels: false, belts: true, markers: false, smallOrbits: false, gravity: false }, r.livelli || {});
  app.setQuality(r.qualita || 'cinema'); if (r.bagliore != null) { const q = { ...app.R.q, bloom: app.R.q.bloom * r.bagliore }; Object.defineProperty(app.R, 'q', { get: () => q, configurable: true }); } misura(w, h); app.jd = GIORNO / 864e5 + 2440587.5; app.playing = true; app.speed = 1; app.mix = app.mixTarget = r.vera ? 1 : 0;
}
// prima di girare: le mappe arrivano, le dissolvenze finiscono. Il tempo del cielo intanto sta fermo, e i passi sono sempre gli stessi, così ogni processo parte uguale
async function scalda(K, n = 26) {
  const jd = app.jd, sp = app.speed, pronte = () => [...app.bodies.tex.map.values()].every((r) => r.ready); app.speed = 0; K.segui(0); app.step(1e-3); for (let i = 0; i < 80 && !pronte(); i++) await attesa(100);
  for (let i = 0; i < n; i++) { if (K.scena.passo) K.scena.passo(K, 0, 0); K.segui(0); if (K.scena.disegna) K.scena.disegna(K, 0, 0); else app.step(0.05); await attesa(40); } app.speed = sp; app.jd = jd;
}

// un fotogramma: la scena, poi la tela da cui si copia
function scatto(K, t, dt) { K.t = t; if (K.scena.passo) K.scena.passo(K, t, dt); K.segui(t); if (K.scena.disegna) return K.scena.disegna(K, t, dt); app.step(dt); return app.R.canvas; }

// la posa: dove si corre (`scie`: [da, a, quanti istanti al massimo, quanti pixel fra l'uno e l'altro]) un fotogramma è la media di più istanti, come in una cinepresa vera con l'otturatore aperto per tre quarti del tempo. Se la scena sa quanto corre (`corsa`: di quanti pixel si sposta il bordo dell'immagine in un fotogramma), gli istanti sono quelli che servono perché una stella lasci una riga e non una fila di punti.
// La media si fa sulla luce vera, prima che l'app la adatti allo schermo (vedi scie.mjs): fatta sulle immagini finite, le scie sottili si spegnevano e le stelle forti facevano i nodi
const OTTURATORE = 0.75;
function posa(K, r, x, t, dt) {
  const s = (r.scie || []).find(([a, b]) => t >= K.quando(a) && t < K.quando(b)), m = !s ? 1 : K.scena.corsa ? clamp(Math.ceil(K.scena.corsa(K, t) * OTTURATORE / (s[3] || 4)), 1, s[2]) : s[2], metti = (f) => { x.filter = r.grado || 'none'; x.drawImage(f, 0, 0, W, H); x.filter = 'none'; };      // «grado»: più luce alle scene di notte, che sul telefono si guardano di giorno
  const T = r.scie && (posa.T ||= scie(app)); if (T) T.segna(s ? (1 - OTTURATORE) / (1 - OTTURATORE * (1 - 1 / m)) : null, 1, m);      // i punti, dove si corre, sono segmenti: cominciano quando l'otturatore si apre
  if (m === 1) { metti(scatto(K, t, dt)); return m; }
  let prima = t - dt, tela; for (let j = 1; j <= m; j++) { const ora = t - dt * OTTURATORE * (1 - j / m); if (j > 1) T.segna(0, j, m); tela = scatto(K, ora, Math.max(1e-4, ora - prima)); prima = ora; }
  T.segna(null, 1, 1); metti(tela); return m;
}
// quanto si corre, ogni mezzo secondo: per scegliere le `scie`
export async function corsa(id) {
  const r = trova(id), q = await tempi(r); await allestisci(r, W / 10, H / 10); const K = new Regia(r, q); K.scena = r.scena(K); if (K.scena.prepara) await K.scena.prepara(K); return Array.from({ length: Math.floor(q.D * 2) }, (_, i) => { const t = i / 2 + 0.25; return `${t}:${Math.round(K.scena.corsa(K, t))}`; }).join(' ');
}

// le scritte della scena (nomi, linee, anni) se ne vanno quando arriva la firma, se no restano come un'ombra dietro al marchio
function sopra(K, x, t) {
  if (!K.scena.sopra) return; const v = 1 - dolce((t - K.q.firma) / 0.3); if (v >= 1) return K.scena.sopra(K, x, t); if (v <= 0) return;
  const c = sopra.c ||= Object.assign(document.createElement('canvas'), { width: W, height: H }), y = c.getContext('2d'); y.clearRect(0, 0, W, H); K.scena.sopra(K, y, t); x.save(); x.globalAlpha = v; x.drawImage(c, 0, 0); x.restore();
}

// provini: n fotogrammi piccoli con le scritte sopra, tutti in un foglio
export async function provini(id, { n = 12, passi = 3, tempiFissi = null, pulito = false } = {}) {
  const r = trova(id), q = await tempi(r), T = scritte(r, q), [w, h] = r.largo ? [960, 540] : [360, 640]; await T.pronto; await allestisci(r, w, h); const K = new Regia(r, q); K.scena = r.scena(K); if (K.scena.prepara) await K.scena.prepara(K); await scalda(K);
  const S = tempiFissi || Array.from({ length: n }, (_, i) => (i === 0 ? 0.1 : (q.D - 0.4) * i / (n - 1))), col = Math.min(r.largo ? 3 : 4, S.length), rig = Math.ceil(S.length / col), [pw, ph] = r.largo ? [640, 360] : [360, 640], foglio = document.createElement('canvas'); foglio.width = col * pw; foglio.height = rig * ph; const x = foglio.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, foglio.width, foglio.height);
  finto = BASE; const base = finto; let i = 0; for (let t = 0, dt = 1 / passi; i < S.length; ) { const s = S[i], ora = Math.min(t, s); finto = base + ora * 1000; const tela = scatto(K, ora, Math.max(1e-4, ora - (K.ultimo ?? 0))); K.ultimo = ora; if (ora >= s - 1e-6) { const X = (i % col) * pw, Y = (i / col | 0) * ph; x.filter = r.grado || 'none'; x.drawImage(tela, X, Y, pw, ph); x.filter = 'none'; if (K.scena.sopra) { x.save(); x.beginPath(); x.rect(X, Y, pw, ph); x.clip(); x.translate(X, Y); x.scale(pw / W, ph / H); sopra(K, x, s); x.restore(); } if (!pulito) { T.disegna(s, K); x.drawImage(T.tela, X, Y, pw, ph); } x.font = '600 15px sans-serif'; x.fillStyle = '#7fd'; x.fillText(s.toFixed(1) + 's', X + 8, Y + 20); i++; if (t < s) continue; } t += dt; await attesa(0); }
  finto = null; const b = await new Promise((y) => foglio.toBlob(y, 'image/jpeg', 0.88)); await manda('foto?nome=provini-' + id + '.jpg', b); return { D: +q.D.toFixed(2), battute: q.battute.map((z) => `${z.t0.toFixed(1)}–${z.t1.toFixed(1)} ${z.righe.map((R) => R.map((p) => p.p).join(' ')).join(' / ')}`) };
}

// prima passata: le immagini pulite. Il video si divide in `pezzi`, uno per processo: ognuno corre da capo in formato francobollo fino al suo primo fotogramma, così tutto (gas, stelle, onde) è al punto giusto e i pezzi combaciano.
// L'ultimo pezzo attraversa l'intero video, e quindi registra anche la musica che l'app suona intanto
export async function gira(id, { p = 0, pezzi = 1, da = 0, a = 0, bozza = 1, svelto = false, muto = false } = {}) {
  const r = trova(id), q = await tempi(r), N0 = Math.round(da * FPS), N1 = Math.round((a || q.D) * FPS), L = N1 - N0, i0 = N0 + Math.round(L * p / pezzi), i1 = N0 + Math.round(L * (p + 1) / pezzi), suona = p === pezzi - 1 && !muto; await allestisci(r, W / 10, H / 10); const K = new Regia(r, q); K.scena = r.scena(K); if (K.scena.prepara) await K.scena.prepara(K);
  if (suona) { app.sound.enable(true); if (r.suono) Object.assign(app.sound.S, r.suono); if (K.scena.muto) app.sound.setQuiet(true); } await scalda(K);
  const tela = document.createElement('canvas'); tela.width = W; tela.height = H; const x = tela.getContext('2d', { alpha: false, willReadFrequently: true }); if (suona) app.sound.frame(0.3); const cap = suona ? app.sound.beginCapture() : null; finto = BASE; let coda = Promise.resolve(), grande = false, prima = 0; const lento = svelto && !suona ? i0 - 8 * FPS : 0;      // `svelto`: la rincorsa va a mezzi secondi e solo gli ultimi otto secondi a passo vero. Va bene per le scene che non hanno memoria (nei video lunghi tutto dipende dall'ora); chi registra la musica corre sempre tutto
  for (let i = 0; i < i1; i += i < lento ? Math.min(FPS / 2, lento - i) : 1) {
    finto = BASE + i * 1000 / FPS; if (i >= i0 - 3 && !grande) { grande = true; misura(W / bozza, H / bozza); if (!i0) for (let j = 0; j < 3; j++) scatto(K, 0, 1e-4); }
    const dt = i ? (i - prima) / FPS : 1e-4; prima = i; if (i < i0) scatto(K, i / FPS, dt); else posa(K, r, x, i / FPS, dt);
    if (suona) app.sound.frame(1 / FPS); window.__passo = `${i - i0}/${i1 - i0}`; await attesa(0); if (i < i0) continue;
    sopra(K, x, i / FPS); const dati = x.getImageData(0, 0, W, H).data; await coda; coda = manda('f?p=' + p, dati);
  }
  await coda; finto = null; const out = { D: +q.D.toFixed(2), da: i0, a: i1 }; if (!suona) return out; const sec = i1 / FPS; let pcm; try { const rec = cap && app.sound.endCapture(); pcm = rec ? prepare(await app.sound.renderAudio(rec, SR, PRE), sec, { skip: PRE, fadeIn: 0.02, fadeOut: 0.05 }) : silence(sec); } catch (e) { console.warn('musica', e); pcm = silence(sec); }
  await manda('wav?nome=musica', onda(pcm.data)); return { ...out, musica: +pcm.peak.toFixed(3) };
}
// la copertina di un video lungo: il fotogramma scelto, senza le scritte del film, col titolo enorme. YouTube la vuole 1280×720 e sotto i 2 MB, e si carica a mano
export async function copertina(id, { a = null, pulito = false } = {}) {
  const r = trova(id), q = await tempi(r), T = new Largo(r, q), C = r.copertina || {}, S = a || [C.t]; await T.pronto; await document.fonts.load('800 200px Manrope', 'Fino al bordo'); await allestisci(r, W / 10, H / 10); const K = new Regia(r, q); K.scena = r.scena(K); if (K.scena.prepara) await K.scena.prepara(K); await scalda(K);
  const poi = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }), x = poi.getContext('2d'); x.imageSmoothingQuality = 'high'; let t = 0, grande = false; K.ultimo = 0; if (C.sposta && !pulito) K.s = () => C.sposta;      // per far posto al titolo il soggetto si può mettere da una parte
  for (const s of S) { for (let fine = false; !fine; ) { if (s - t < 1.6 && !grande) { grande = true; misura(W, H); } fine = t >= s - 1e-6; finto = BASE + t * 1000; const tela = scatto(K, t, Math.max(1e-4, t - K.ultimo)); K.ultimo = t; if (fine && pulito) { const g = Object.assign(document.createElement('canvas'), { width: W, height: H }); g.getContext('2d').drawImage(tela, 0, 0, W, H); await manda(`foto?nome=foto-${id}-${s}.jpg`, await new Promise((y) => g.toBlob(y, 'image/jpeg', 0.95))); } else if (fine) { const dopo = T.copertina(tela, C); x.drawImage(dopo, 0, 0, 1280, 720); await manda(`foto?nome=copertina-${id}${S.length > 1 ? '-' + s : ''}.jpg`, await new Promise((y) => poi.toBlob(y, 'image/jpeg', 0.92))); } else t = Math.min(s, t + (s - t > 2.6 ? 1 : s - t > 1.6 ? 0.25 : 1 / FPS)); await attesa(0); } if (S.length > 1) { grande = false; misura(W / 10, H / 10); } }
  finto = null; return { secondi: S };
}
const onda = (C) => { const n = C[0].length, o = new Float32Array(n * 2); for (let i = 0; i < n; i++) { o[2 * i] = C[0][i]; o[2 * i + 1] = (C[1] || C[0])[i]; } return new Blob([o]); };

// seconda passata: le scritte (trasparenti) e il suono finito
export async function monta(id, { invito } = {}) {
  const r = trova(id), q = await tempi(r), T = scritte(r, q); T.invito = invito; await T.pronto; const N = Math.round(q.D * FPS); let coda = Promise.resolve(), K = null;
  if (r.largo || r.testi) { await allestisci(r, W / 10, H / 10); K = new Regia(r, q); K.scena = r.scena(K); if (K.scena.prepara) await K.scena.prepara(K); await scalda(K, 2); finto = BASE; }      // i nomi seguono i corpi: la scena si rifà, senza disegnarla
  app.draw = () => {};      // qui servono solo le scritte: l'app dietro non deve disegnarsi, o il montaggio dura tre volte tanto
  if (r.largo) { await manda('foto?nome=' + id + '.srt', srt(q)); const en = await fetch('/__reel/voci-en.json').then((f) => (f.ok ? f.json() : null)).catch(() => null); if (en) await manda('foto?nome=' + id + '.en.srt', srtAltra(q, en)); }
  for (let i = 0; i < N; i++) { if (K) { finto = BASE + i * 1000 / FPS; scatto(K, i / FPS, i ? 1 / FPS : 1e-4); } T.disegna(i / FPS, K); const d = T.x.getImageData(0, 0, W, H).data; await coda; coda = manda('f?p=0', d); if (i % 30 === 0) { window.__passo = `${i}/${N}`; await attesa(0); } } await coda; finto = null;
  const b = await (await fetch('/__reel/musica.wav32')).arrayBuffer(), M = new Float32Array(b), n = Math.round(q.D * SR), L = new Float32Array(n), R = new Float32Array(n), piano = r.sotto ?? 0.36, pieno = r.musica ?? 0.95; let g = pieno;
  const parla = (t) => q.voci.some((v) => t > v.t0 - 0.3 && t < v.t1 + 0.25), kg = 1 - Math.exp(-1 / (SR * 0.22)); for (let i = 0; i < n; i++) { const t = i / SR; if (i % 64 === 0) var meta = parla(t) ? piano : pieno; g += (meta - g) * kg; const f = g * Math.min(1, t / 0.05) * dolce((q.D - t) / 1.3); L[i] = (M[2 * i] || 0) * f; R[i] = (M[2 * i + 1] || 0) * f; }
  for (const v of q.voci) { const s = Math.round(v.da * SR), vol = r.voce ?? 1; for (let i = 0; i < v.pcm.length; i++) { const j = s + i; if (j >= 0 && j < n) { L[j] += v.pcm[i] * vol; R[j] += v.pcm[i] * vol; } } }
  await manda('wav?nome=mix', onda([L, R])); return { D: q.D, titoloFine: q.titoloFine, firma: q.firma };
}
window.__reel = { provini, gira, copertina, monta, corsa, REEL, LUNGHI };
