// I testi dei reel: quando si dice ogni parola (dalle pause della registrazione), come si spezzano i sottotitoli, come si disegna tutto ciò che è scritto.
// Gira dentro la pagina dell'app: prende da lì caratteri, colori e marchio, così i video parlano la stessa lingua grafica di Kosmico.
import { LOGO_SVG } from '/kosmico/js/icons.js';
export let W = 1080, H = 1920;      // un video lungo per YouTube è orizzontale: regia.mjs lo dice prima di cominciare
export const formato = (w, h) => { W = w; H = h; };
const ORO = '#e8c46a', BIANCO = '#f6f4ee', FONT = 'Manrope, Inter, sans-serif';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// Nei titoli l'apostrofo di Manrope lascia un buco prima della lettera che segue: lo si stringe. `lunga` misura la riga, `scrivi` la scrive (px: il corpo del carattere)
const STRETTO = 0.075, pezzi = (s) => s.split(/(?<=’)(?=\p{L})/u);
export const lunga = (x, s, px) => pezzi(s).reduce((l, p) => l + x.measureText(p).width - STRETTO * px, STRETTO * px);
export const scrivi = (x, s, X, Y, px) => { const al = x.textAlign; if (al === 'center') X -= lunga(x, s, px) / 2; x.textAlign = 'left'; for (const p of pezzi(s)) { x.fillText(p, X, Y); X += x.measureText(p).width - STRETTO * px; } x.textAlign = al; };

// ------------------------------------------------------------------------------------------- quanto dura una parola
const UNO = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'], DECI = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];
export function inLettere(n) {
  if (n === 0) return 'zero'; if (n < 20) return UNO[n]; if (n < 100) return DECI[n / 10 | 0] + UNO[n % 10];
  if (n < 1000) return (n < 200 ? '' : UNO[n / 100 | 0]) + 'cento' + (n % 100 ? inLettere(n % 100) : ''); if (n < 1e6) return (n < 2000 ? 'mille' : inLettere(n / 1000 | 0) + 'mila') + (n % 1000 ? inLettere(n % 1000) : '');
  if (n < 1e9) return inLettere(n / 1e6 | 0) + 'milioni' + (n % 1e6 ? inLettere(n % 1e6) : ''); return inLettere(Math.floor(n / 1e9)) + 'miliardi' + (n % 1e9 ? inLettere(n % 1e9) : '');
}
// «a. C.» è una parola sola (a.C.), si dice «avanti Cristo» e il suo punto non chiude la frase
export const unisci = (s) => s.replace(/\b([ad])\. C\./g, '$1.C.');
const chiude = (p, segni = /[.!?…]$/) => segni.test(p) && !/\b[ad]\.C\.$/.test(p);
const parlata = (p) => p.replace('a.C.', 'avanticristo').replace('d.C.', 'dopocristo').replace(/\d[\d.]*(,\d+)?/g, (m) => { const [a, b] = m.replace(/\.(?=\d{3})/g, '').replace(/\.$/, '').split(','); return inLettere(+a) + (b ? 'virgola' + [...b].map((c) => inLettere(+c)).join('') : ''); });
// le sillabe, contando i gruppi di vocali (basta per stimare una durata)
export const sillabe = (p) => Math.max(1, (parlata(p).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[aeiouy]+/g) || []).reduce((s, g) => s + (g.length > 2 ? 2 : 1), 0));

// ------------------------------------------------------------------------------------------- quando si dice
// pcm: la registrazione (un canale), sr: i campioni al secondo. Le pause vere si agganciano alla punteggiatura; in mezzo, il tempo si divide secondo le sillabe
export function pause(pcm, sr) {
  const n = Math.round(sr / 100), N = Math.floor(pcm.length / n), e = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0; for (let j = i * n; j < (i + 1) * n; j++) s += pcm[j] * pcm[j]; e[i] = Math.sqrt(s / n); }
  const o = [...e].sort((a, b) => a - b), forte = o[Math.floor(N * 0.9)], soglia = Math.max(forte * 0.045, 1e-4), P = []; let da = 0; while (da < N && e[da] < soglia) da++; let fine = N; while (fine > da && e[fine - 1] < soglia) fine--;
  for (let i = da; i < fine; i++) if (e[i] < soglia) { let j = i; while (j < fine && e[j] < soglia) j++; if (j - i >= 9) P.push([i / 100, j / 100]); i = j; }
  return { da: da / 100, a: fine / 100, P };
}
export function parole(testo, pcm, sr) {
  const T = unisci(testo).trim().split(/\s+/), { da, a, P } = pause(pcm, sr), muto = P.reduce((s, [x, y]) => s + y - x, 0), parlato = a - da - muto, peso = T.map((p) => sillabe(p) + (chiude(p, /[.,;:!?…]$/) ? 0.55 : 0)), tot = peso.reduce((x, y) => x + y, 0), F = []; let c = 0; for (const q of peso) { c += q; F.push(c / tot * parlato); }
  const S = []; { let m = 0; for (const [x, y] of P) { S.push(x - da - m); m += y - x; } }
  // programmazione dinamica: ogni pausa va a un confine fra parole (meglio se c'è un segno) o si lascia perdere
  const nP = P.length, nT = T.length - 1, C = Array.from({ length: nP + 1 }, () => new Float64Array(nT + 1).fill(1e9)), B = Array.from({ length: nP + 1 }, () => new Int32Array(nT + 1)); C[0].fill(0); for (let i = 1; i <= nT; i++) C[0][i] = C[0][i - 1] + (chiude(T[i - 1], /[.:;!?…]$/) ? 1.1 : /,$/.test(T[i - 1]) ? 0.35 : 0);
  for (let j = 1; j <= nP; j++) for (let i = 0; i <= nT; i++) {
    const dur = P[j - 1][1] - P[j - 1][0]; let m = C[j - 1][i] + 0.25 + dur * 4, b = 0; if (i) { const segno = chiude(T[i - 1], /[.:;!?…]$/) ? 1.1 : /,$/.test(T[i - 1]) ? 0.35 : 0, x = C[j][i - 1] + segno; if (x < m) { m = x; b = 1; } const y = C[j - 1][i - 1] + Math.abs(S[j - 1] - F[i - 1]) / 0.35 + (segno ? 0 : 1.2); if (y < m) { m = y; b = 2; } } C[j][i] = m; B[j][i] = b;
  }
  const ancore = [[0, da, da]]; { const q = []; let j = nP, i = nT; while (j > 0) { const b = B[j][i]; if (b === 0) j--; else if (b === 1) i--; else { q.push([i, P[j - 1][0], P[j - 1][1]]); i--; j--; } } ancore.push(...q.reverse()); } ancore.push([T.length, a, a]);
  const out = []; for (let k = 1; k < ancore.length; k++) { const [i0, , t0] = ancore[k - 1], [i1, t1] = ancore[k]; let w = 0; const s = peso.slice(i0, i1).reduce((x, y) => x + y, 0) || 1; for (let i = i0; i < i1; i++) { const x = t0 + (t1 - t0) * w / s; w += peso[i]; out.push({ p: T[i], t0: x, t1: t0 + (t1 - t0) * w / s }); } }
  return { parole: out, da, a, ancore: ancore.length - 2, pause: nP };
}

// ------------------------------------------------------------------------------------------- i sottotitoli: una o due righe, spezzate dove si respira
const DEBOLI = /^(il|lo|la|i|gli|le|un|uno|una|di|a|da|in|con|su|per|tra|fra|del|dello|della|dei|degli|delle|al|allo|alla|ai|agli|alle|dal|dallo|dalla|dai|nel|nello|nella|nei|negli|nelle|sul|sulla|sui|e|ed|o|che|non|si|ci|se|più|è|ha|sono|come|ma|dove|quando|quanto|mezza|circa)$/i;
const nudo = (p) => p.replace(/[*]/g, '');
// coppie che non si separano fra una battuta e l'altra
const INSIEME = (a, b) => /\d$/.test(a) || /^(buco nero|buchi neri|anni luce|anno luce|soli|via lattea|sistema solare|mezza l)/i.test(a + ' ' + b) || /^(mila|cento|mille|milion[ei]|miliard[oi]|migliaia|decina|decine|centinai[ao])$/i.test(a) || /^(luce|soli|gradi|anni|chilometri|metri|secondi)[.,;:!?]?$/i.test(b);
export function battute(P, max = 24) {
  // P: [{ p, t0, t1 }]; ogni battuta sta in due righe da `max` caratteri. Si sceglie la divisione che costa meno
  const n = P.length, len = (i, j) => { let s = 0; for (let k = i; k < j; k++) s += nudo(P[k].p).length + 1; return s - 1; }, costo = new Float64Array(n + 1).fill(1e9), da = new Int32Array(n + 1); costo[0] = 0;
  const righe = (i, j) => { const L = len(i, j); if (L <= max) return [[i, j]]; let m = 1e9, r = null; for (let k = i + 1; k < j; k++) { const a = len(i, k), b = len(k, j); if (a > max || b > max) continue; const q = Math.abs(a - b) + (DEBOLI.test(nudo(P[k - 1].p)) ? 9 : 0) + (INSIEME(nudo(P[k - 1].p), nudo(P[k].p)) ? 10 : 0) - (/[.,;:]$/.test(P[k - 1].p) ? 5 : 0); if (q < m) { m = q; r = [[i, k], [k, j]]; } } return r; };
  for (let j = 1; j <= n; j++) for (let i = Math.max(0, j - 14); i < j; i++) {
    const r = righe(i, j); if (!r) continue; const u = nudo(P[j - 1].p), stacco = j < n ? P[j].t0 - P[j - 1].t1 : 1, d = P[j - 1].t1 - P[i].t0;
    let c = costo[i] + 10 + Math.abs(len(i, j) - 30) * 0.22 + (d < 0.9 ? 12 : 0); if (j < n) { if (chiude(u)) c -= 10; else if (/[,;:]$/.test(u)) c -= 6; else if (DEBOLI.test(u)) c += 14; else c += 3; if (INSIEME(u, nudo(P[j].p))) c += 16; c -= Math.min(6, stacco * 14); for (let k = i; k < j - 1; k++) if (chiude(nudo(P[k].p))) c += 9; }
    if (c < costo[j]) { costo[j] = c; da[j] = i; }
  }
  const out = []; for (let j = n; j > 0; j = da[j]) out.push({ righe: righe(da[j], j).map(([a, b]) => P.slice(a, b)), t0: P[da[j]].t0, t1: P[j - 1].t1 }); out.reverse();
  out.forEach((b, i) => { const dopo = out[i + 1]; b.t0 -= 0.06; b.t1 = dopo && dopo.t0 - b.t1 < 0.55 ? dopo.t0 - 0.06 : b.t1 + 0.35; }); return out;
}

// ------------------------------------------------------------------------------------------- la pagina: marchio e rubrica in alto, titolo, sottotitoli, firma
export class Testi {
  constructor(reel, tempi) {
    this.r = reel; this.q = tempi; this.tela = document.createElement('canvas'); this.tela.width = W; this.tela.height = H; this.x = this.tela.getContext('2d', { willReadFrequently: true }); this.logo = { b: new Image(), o: new Image() };
    const svg = (c, im) => new Promise((si) => { im.onload = im.onerror = si; im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(LOGO_SVG.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" color="${c}" `).replace('width="48" height="48"', 'width="480" height="480"')); });
    // in uno Short a giro continuo l'ultimo sottotitolo vale anche prima dell'inizio e il primo anche dopo la fine: alla giunta si passano la parola come tutti gli altri
    const B = tempi.battute, sposta = (b, s) => ({ ...b, t0: b.t0 + s, t1: b.t1 + s, righe: b.righe.map((R) => R.map((p) => ({ ...p, t0: p.t0 + s, t1: p.t1 + s }))) }); this.B = reel.giro && B.length ? [sposta(B[B.length - 1], -tempi.D), ...B, sposta(B[0], tempi.D)] : B;
    // il velo scuro dietro ai sottotitoli resta acceso fra due frasi vicine. Prima si toglieva e si rimetteva a ogni pausa, e sul cielo chiaro la parte bassa del quadro pulsava: su del 60 per cento e giù, in mezzo secondo. Ora si spegne solo se la pausa dura almeno due secondi, e piano
    // Nei giri la soglia è tre secondi: le pause sono poche, e un velo che va e viene una volta sola si nota ancora di più
    const pausa = reel.giro ? 3 : 2; this.V = this.B.reduce((l, z) => { const u = l[l.length - 1]; if (u && z.t0 - u[1] < pausa) u[1] = Math.max(u[1], z.t1); else l.push([z.t0, z.t1]); return l; }, []);
    // lo stesso in alto, nei giri: fra due scritte vicine (meno di due secondi) il velo non si toglie, passa da una all'altra; dopo l'ultima se ne va piano, e comincia mentre la scritta è ancora lì: se parte quando è già sparita sembra una luce che si accende. `velo` in una scritta, `invitoVelo` per l'invito: quanto si scurisce (su un cielo già scuro ne basta un terzo). Prima seguiva ogni scritta, e fra l'una e l'altra il cielo sbatteva le palpebre
    this.VA = null; if (reel.giro) { const D = tempi.D, L = [[-1.5, tempi.titoloFine + 0.45, 1], ...tempi.grandi.map((g) => [g.t0, g.t1, g.velo ?? 1]), ...(tempi.invito ? [[...tempi.invito, reel.invitoVelo ?? 0.7]] : []), [D - 1.5, D + tempi.titoloFine + 0.45, 1]].sort((a, b) => a[0] - b[0]), K = []; L.forEach(([da, a, f], i) => { const p = L[i - 1], n = L[i + 1]; if (!p || da - p[1] >= 2) K.push([da, 0], [Math.min(da + 0.45, a), f]); else K.push([Math.max(da + 0.35, p[1] + 0.05), f]); if (!n || n[0] - a >= 2) K.push([a - 0.55, f], [a + 1.25, 0]); else K.push([a - 0.2, f]); }); this.VA = (t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return x + (y - x) * dolce((t - a) / Math.max(b - a, 1e-3)); }; }
    this.pronto = Promise.all([svg(BIANCO, this.logo.b), svg(ORO, this.logo.o), ...[500, 600, 700, 750].map((p) => document.fonts.load(`${p} 60px Manrope`, 'Àèìòù «»’'))]);
  }
  _f(peso, px, sp = 0) { this.x.font = `${peso} ${px}px ${FONT}`; this.x.letterSpacing = sp + 'px'; }
  _ombra(b, a = 0.7) { this.x.shadowColor = `rgba(2,3,10,${a})`; this.x.shadowBlur = b; }
  _velo(y0, y1, a, giu) { const g = this.x.createLinearGradient(0, y0, 0, y1); for (let i = 0; i <= 8; i++) { const k = i / 8, v = dolce(giu ? k : 1 - k); g.addColorStop(k, `rgba(3,4,10,${(a * v).toFixed(4)})`); } this.x.globalAlpha = 1; this._ombra(0); this.x.fillStyle = g; this.x.fillRect(0, y0, W, y1 - y0); }
  // t: secondi dall'inizio
  disegna(t) {
    const { x, r, q } = this, D = q.D, firma = q.firma, f = dolce((t - firma) / 0.55), via = 1 - dolce((t - firma) / 0.3); x.clearRect(0, 0, W, H); x.textBaseline = 'alphabetic';
    const T = r.titolo.split('|'), tf = q.titoloFine, torna = r.giro ? dolce((t - D + 1.5) / 0.5) : 0, at = Math.max(1 - dolce((t - tf) / 0.45), torna) * via;      // nei giri il titolo torna un attimo prima della fine, così alla giunta c'è già
    // quanto si vede, adesso, ogni scritta grande
    const gr = q.grandi.map((g) => [g, dolce((t - g.t0) / 0.35) * (1 - dolce((t - g.t1 + 0.35) / 0.35)) * via]).filter(([, a]) => a > 0), iv = q.invito ? dolce((t - q.invito[0]) / 0.5) * (1 - dolce((t - q.invito[1] + 0.45) / 0.45)) : 0, su0 = this.VA ? this.VA(t) * via : Math.max(at, 0.7 * iv, ...gr.map(([, a]) => a)); if (su0 > 0) this._velo(0, 1000, 0.62 * su0, false);
    const b = this.B.find((z) => t >= z.t0 && t < z.t1), cv = this.V.reduce((m, [da, a]) => Math.max(m, dolce((t - da + 0.55) / 0.6) * (1 - dolce((t - a) / 0.7))), 0) * via; if (cv > 0) this._velo(1120, 1920, 0.6 * cv, true);
    // marchio e rubrica: piccoli, sempre presenti. Nelle scene di giorno (`velo` nel copione) il cielo in alto si scurisce un poco, se no sulle nuvole non si leggono
    const ve = typeof r.velo === 'function' ? r.velo(t) : r.velo || 0; if (ve > 0) this._velo(0, 640, ve * via * (1 - su0), false);
    const y0 = 292, vr = via * (r.rubricaFine ? 1 - dolce((t - r.rubricaFine) / 0.45) : 1); x.globalAlpha = 0.95 * vr; this._ombra(ve > 0 ? 24 : 14); x.drawImage(this.logo.o, 72, y0 - 38, 50, 50);
    // `rubricaTra`: fra quali secondi si leggono le parole accanto al marchio. Attaccate sopra un titolo sembrano la sua prima riga, e allora entrano quando il titolo se n'è andato. Su un cielo pieno di stelle hanno un'ombra doppia, che segue le lettere: una striscia scura dietro tutta la riga si vedeva
    const tra = r.rubricaTra, pa = tra ? dolce((t - tra[0]) / 0.5) * (1 - dolce((t - tra[1]) / 0.4)) : 1, riga = () => { this._f(650, 33, 0.3); x.globalAlpha = 0.95 * vr * pa; x.fillStyle = ORO; x.textAlign = 'left'; x.fillText(r.rubrica, 138, y0); if (r.nota) { const l = x.measureText(r.rubrica).width; this._f(500, 29, 0); x.fillStyle = BIANCO; x.globalAlpha = (tra ? 0.86 : 0.72) * vr * pa; x.fillText('· ' + r.nota, 138 + l + 14, y0 - 1); } };
    if (pa > 0) { if (tra) { this._ombra(30, 1); riga(); this._ombra(12, 1); } riga(); }
    // il titolo
    if (at > 0) {
      for (const [X, Y, R] of r.spegni || []) { const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(3,4,10,1)'); g.addColorStop(0.5, 'rgba(3,4,10,0.9)'); g.addColorStop(1, 'rgba(3,4,10,0)'); this._ombra(0); x.globalAlpha = 0.85 * at; x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R); }      // una stella che cade fra due parole del titolo sembrerebbe un punto: finché c'è il titolo si abbassa
      let px = r.corpo || 126; for (;;) { this._f(700, px, -px * 0.024); if (px < 50 || Math.max(...T.map((z) => lunga(x, z, px))) <= 930) break; px -= 2; }
      this._ombra(30, 0.75 * at); x.fillStyle = BIANCO; const lh = px * 1.07, su = (1 - at / Math.max(via, 1e-3)) * (torna > 0 ? 26 : -26); T.forEach((z, i) => { x.globalAlpha = at; scrivi(x, z, 70, y0 + 40 + lh * (i + 0.92) + su, px); });
    }
    // l'invito dei giri: non c'è una scheda finale, quindi si scrive sull'immagine, dove prima stava il titolo, e se ne va prima che il titolo torni
    if (iv > 0 && r.invitoCome) { this._ombra(26, 0.8); x.textAlign = 'left'; r.invito.forEach((z, i) => { const [peso, px, oro, dy] = r.invitoCome[i]; x.globalAlpha = (oro ? 1 : 0.94) * iv; x.fillStyle = oro ? ORO : BIANCO; this._f(peso, px, -px * 0.02); x.fillText(z, oro ? 70 : 72, y0 + dy); }); } else if (iv > 0) { this._ombra(26, 0.8); x.textAlign = 'left'; x.globalAlpha = 0.94 * iv; x.fillStyle = BIANCO; this._f(600, 54, -0.9); x.fillText(r.invito[0], 72, y0 + 104); x.globalAlpha = iv; x.fillStyle = ORO; this._f(700, 84, -1.9); x.fillText(r.invito[1], 70, y0 + 194); if (r.invito[2]) { x.globalAlpha = 0.86 * iv; x.fillStyle = BIANCO; this._f(550, 40, -0.2); x.fillText(r.invito[2], 72, y0 + 262); } }
    // i sottotitoli: la parola si accende quando Rigel la dice
    if (b && via > 0) {
      const px = 62, lh = 81, e = dolce((t - b.t0) / 0.14) * (1 - dolce((t - b.t1 + 0.1) / 0.1)) * via, n = b.righe.length, yb = 1424 + (b.giu || 0) + (n - 1) * lh / 2; x.textAlign = 'left'; this._f(650, px, -0.6);      // `giu`: quanto più in basso (lo dice il pezzo di voce, nel copione)
      b.righe.forEach((R, i) => { const sp = x.measureText(' ').width, L = R.map((p) => x.measureText(nudo(p.p)).width), tot = L.reduce((s, l) => s + l, 0) + sp * (R.length - 1); let X = W / 2 - tot / 2; const Y = yb - (n - 1 - i) * lh; R.forEach((p, k) => { const s = 0.4 + 0.6 * dolce((t - p.t0 + 0.08) / 0.16); this._ombra(16, 0.85); x.globalAlpha = e * s; x.fillStyle = p.oro ? ORO : BIANCO; x.fillText(nudo(p.p), X, Y); X += L[k] + sp; }); });
    }
    // scritte grandi a tempo: una data, una parola antica, una misura
    for (const [g, a] of gr) { const R = g.testo.split('|'); let px = g.px || 118; for (;;) { this._f(g.peso || 700, px, -px * 0.02); if (px < 40 || Math.max(...R.map((z) => x.measureText(z).width)) <= 920) break; px -= 2; } this._f(g.peso || 700, px, -px * 0.02); x.textAlign = 'center'; this._ombra(34, 0.8); x.fillStyle = g.oro === false ? BIANCO : ORO; x.globalAlpha = a; const y = g.y || 470; R.forEach((z, i) => x.fillText(z, W / 2, y + i * px * 1.12 + (1 - dolce((t - g.t0) / 0.6)) * 18)); if (g.sotto) { this._f(550, 40, 0); x.fillStyle = BIANCO; x.globalAlpha = a * 0.92; x.fillText(g.sotto, W / 2, y + (R.length - 1) * px * 1.12 + 66); } }
    if (f > 0) this._firma(t - firma, f);
    x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px';
  }
  // la copertina di uno Short, della stessa famiglia di quella dei film: marchio, titolo pesante, la riga d'oro lunga quanto il titolo. In basso niente: lì YouTube scrive le visualizzazioni e, in certe pagine, il titolo.
  // `foto`: il fotogramma pulito; `scena`: disegna i nomi e le linee che nel video si vedono sopra l'immagine
  copertina(foto, c, grado, scena) {
    const k = foto.width / W, tela = Object.assign(document.createElement('canvas'), { width: W * k, height: H * k }), era = this.x, x = this.x = tela.getContext('2d'), R = c.righe, X = 90, LARGO = W - 2 * X; x.imageSmoothingQuality = 'high'; x.scale(k, k); x.filter = grado || 'none'; x.drawImage(foto, 0, 0, W, H); x.filter = 'none';
    if (scena) { x.save(); scena(x); x.restore(); } x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    let px = 158; for (;; px--) { this._f(800, px, -px * 0.034); if (Math.max(...R.map((z) => lunga(x, z, px))) <= LARGO) break; } const l = Math.max(...R.map((z) => lunga(x, z, px))), lh = px * 0.99, lo = 104, Y = 132 + lo + 52 + px * 0.74, fine = Y + (R.length - 1) * lh + px * 0.34;
    this._velo(0, fine + 330, c.velo ?? 0.5, false); this._f(800, px, -px * 0.034); this._ombra(30 * k, 0.7); x.globalAlpha = 1; x.drawImage(this.logo.b, X, 132, lo, lo); x.fillStyle = BIANCO; for (let j = 0; j < 2; j++) { R.forEach((z, i) => scrivi(x, z, X - px * 0.045, Y + i * lh, px)); x.shadowBlur = 0; } x.fillStyle = ORO;      // due volte: prima le ombre, poi le lettere pulite, se no l'ombra di una riga sporca quella di sopra
     x.fillRect(X, fine, l - px * 0.075, 9); this.x = era; return { tela, px, fine };
  }
  // la firma. t: secondi da quando comincia; f: quanto si vede
  _firma(t, f) {
    const { x, r } = this;
    x.shadowBlur = 0; x.globalAlpha = 0.78 * f; x.fillStyle = '#03040a'; x.fillRect(0, 0, W, H); const a = dolce((t - 0.18) / 0.5), lo = 210, cy = 770; x.globalAlpha = a; x.drawImage(this.logo.b, (W - lo) / 2, cy - lo, lo, lo); x.textAlign = 'center'; x.fillStyle = BIANCO; this._f(700, 104, -2.2); x.fillText('Kosmico', W / 2, cy + 128);
    this._f(500, 46, 0); x.globalAlpha = 0.86 * a; x.fillText('Illùminati d’immenso', W / 2, cy + 204); const c = dolce((t - 0.55) / 0.45); x.globalAlpha = c; this._f(650, 40, 0.2); x.fillStyle = ORO; x.fillText(this.invito || r.invito || 'Esploralo gratis: il link è in bio', W / 2, cy + 330);
  }
}
