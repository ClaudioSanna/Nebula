// La K dell'icona: il contorno della K di Inter (il carattere del wordmark) con gli effetti dell'icona.
//  • il gambo è avvolto su una sfera, come un meridiano (proiezione ortografica);
//  • braccio e gamba restano dritti, prolungati lungo i loro bordi e tagliati da un cerchio concentrico con l'anello:
//    così tutte le estremità sono alla stessa distanza dall'anello;
//  • in versione sfumata, due gradienti radiali (sul disco e sulla K) con la luce da in alto a sinistra.
// I contorni della K stanno in dati/k-inter-<peso>.json (si ricavano dal font con estrai-k.py). Unità del font: 2048 per em.
import fs from 'fs';
import { RC, dense, half, atY, ccw, inPoly, clipToDisc, polyOf, pathOf } from './geometria.mjs';

export function loadK(peso) {
  const f = new URL(`./dati/k-inter-${peso}.json`, import.meta.url);
  if (!fs.existsSync(f)) throw new Error(`Mancano i contorni della K a peso ${peso}: lancia  python3 estrai-k.py ${peso}`);
  return JSON.parse(fs.readFileSync(f));
}

// Le due diagonali, prolungate lungo i loro bordi oltre l'altezza delle maiuscole, così il taglio lo fa il cerchio.
function extend(G, T = 1.4) {
  const arm = G.arm.map((p) => [...p]), leg = G.leg.map((p) => [...p]);
  const ext = (poly, i, j) => [poly[i][0] + (poly[i][0] - poly[j][0]) * T, poly[i][1] + (poly[i][1] - poly[j][1]) * T];
  const extremes = (poly, y) => { const ix = poly.map((p, i) => [p, i]).filter(([p]) => Math.abs(p[1] - y) < 0.6).sort((a, b) => a[0][0] - b[0][0]); return [ix[0][1], ix[ix.length - 1][1]]; };
  const [ia, ib] = extremes(arm, G.cap), [ja, jb] = extremes(leg, 0);
  const a1 = ext(arm, ia, ia - 1), b1 = ext(arm, ib, ib + 1), c1 = ext(leg, ja, ja + 1), d1 = ext(leg, jb, jb - 1);
  arm[ia] = a1; arm[ib] = b1; leg[ja] = c1; leg[jb] = d1;
  return { arm, leg };
}

// Costruisce le tre forme (gambo, braccio, gamba) già tagliate dal cerchio.
//  f   scala di base (px per unità del font)         ax  allargamento orizzontale di braccio e gamba
//  sa  allargamento dello spessore del gambo (null = come ax)
//  q   ingrandimento della K (scala anche Rs e xL)    Rs  raggio della sfera su cui si avvolge il gambo
//  g   esagerazione della curvatura del meridiano     xL  bordo sinistro del gambo all'equatore (prima di q)
//  xs  spostamento orizzontale dopo l'ingrandimento    trim  true = gambo ridotto all'altezza delle diagonali
export function build(P, G) {
  const { f: f0, ax, sa = null, xL: xL0, Rs: Rs0, g, q = 1, trim = true, xs = 0, dv = null } = P;
  const SW = G.stemR - G.stemL, XG = (G.stemL + G.stemR) / 2, YG = G.cap / 2, EXT = extend(G);
  const f = f0 * q, xL = xL0 * q + xs, Rs = Rs0 * q;
  const s = SW * f * (sa ?? ax), uL = Rs * Math.asin(xL / Rs), us = uL + s / 2, xS = Rs * Math.sin(us / Rs);
  const toScr = (poly, d) => ccw(poly.map(([x, y]) => [xS + f * ax * (x - XG), f * (y - YG) + d]));
  const reach = (d) => { const arm = clipToDisc(dense(toScr(EXT.arm, d)), RC), leg = clipToDisc(dense(toScr(EXT.leg, d)), RC);
    const top = Math.max(...arm.flat().filter((p) => p[0] > xS + 25).map((p) => p[1])), bot = -Math.min(...leg.flat().filter((p) => p[0] > xS + 25).map((p) => p[1])); return { top, bot }; };
  let d = dv;   // spostamento verticale di braccio e gamba: le due punte arrivano alla stessa altezza
  if (d === null) { let lo = -40, hi = 40; for (let k = 0; k < 40; k++) { d = (lo + hi) / 2; const r = reach(d); if (r.top - r.bot > 0) hi = d; else lo = d; } }
  const r = reach(d), Hd = (r.top + r.bot) / 2, Y = Math.min(300, Math.PI / 2 * Rs / g - 0.5);
  const stem = dense([[us - s / 2, -Y], [us + s / 2, -Y], [us + s / 2, Y], [us - s / 2, Y]]).map(([u, v]) => [Rs * Math.cos(g * v / Rs) * Math.sin(u / Rs), Rs * Math.sin(v / Rs)]);
  const stemT = trim ? half(half(stem, (p) => p[1] <= Hd + 1e-9, atY(Hd)), (p) => p[1] >= -Hd - 1e-9, atY(-Hd)) : stem;
  const arm = dense(toScr(EXT.arm, d)), leg = dense(toScr(EXT.leg, d));
  return { xS, s, d, Hd, reach: r, pieces: [stemT, arm, leg].map((poly) => clipToDisc(poly, RC)) };
}

// Misure sulla K tagliata (campionata ogni 2 px): rettangolo che la contiene, baricentro, e la loro media (centratura ottica).
export function metrics(P, G) { const polys = build(P, G).pieces.map((c) => polyOf(c)); let n = 0, sx = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let y = -136; y <= 136; y += 2) for (let x = -136; x <= 136; x += 2) if (polys.some((pl) => inPoly([x, y], pl))) { n++; sx += x; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const bb = (x0 + x1) / 2, cen = sx / n; return { bb, cen, mean: (bb + cen) / 2, x0, x1, y0, y1 }; }

// Trova lo spostamento xs che porta la centratura ottica (in px finali, dopo la riduzione c) al valore voluto.
export function solveXs(P, G, mediaFinale) { const target = mediaFinale / P.c; let lo = 0, hi = 25;
  for (let k = 0; k < 30; k++) { const xs = (lo + hi) / 2; if (metrics({ ...P, xs }, G).mean < target) lo = xs; else hi = xs; }
  return +((lo + hi) / 2).toFixed(2); }

// Gradienti della versione sfumata: gk sulla K, gs sul disco scuro sotto la K; il fuoco è spostato in alto a sinistra.
export const DEFS_SFUMATA = `<defs><radialGradient id="gk" gradientUnits="userSpaceOnUse" cx="256" cy="256" r="${RC}" fx="208" fy="198"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#f3f5fb"/><stop offset=".55" stop-color="#b4bad0"/><stop offset=".82" stop-color="#686f8a"/><stop offset="1" stop-color="#363b52"/></radialGradient>
<radialGradient id="gs" gradientUnits="userSpaceOnUse" cx="256" cy="256" r="${RC}" fx="208" fy="198"><stop offset="0" stop-color="#343a56"/><stop offset=".55" stop-color="#12141f"/><stop offset="1" stop-color="#050609"/></radialGradient></defs>`;

// SVG dell'icona su 512×512. opz: bg 'rx' (angoli arrotondati) o 'sq' (quadrato); scale (maschera: 0,73);
// anello = spessore dell'anello (il bordo interno resta a 157); flat = true: pittogramma in un solo colore, senza gradienti.
export function svg(P, G, { bg = 'rx', scale = 1, anello = 22, flat = false } = {}) {
  const { pieces } = build(P, G), c = P.c || 1;
  const gk = c === 1 ? '' : ` transform="translate(256 256) scale(${c}) translate(-256 -256)"`, gt = scale === 1 ? '' : ` transform="translate(256 256) scale(${scale}) translate(-256 -256)"`;
  const rect = bg === 'rx' ? '<rect width="512" height="512" rx="112" fill="#06070b"/>' : '<rect width="512" height="512" fill="#06070b"/>';
  const ring = `<circle cx="256" cy="256" r="${157 + anello / 2}" fill="none" stroke="#eef0f6" stroke-width="${anello}"/>`;
  const paths = (fill) => pieces.map((q) => `<path d="${pathOf(q)}"/>`).join('');
  if (flat) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${rect}<g${gt}>${ring}<g${gk} fill="#eef0f6">${paths()}</g></g></svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${DEFS_SFUMATA}${rect}<g${gt}>${ring}<g${gk}><circle cx="256" cy="256" r="${RC}" fill="url(#gs)"/><g fill="url(#gk)">${paths()}</g></g></g></svg>`;
}

// Logo dell'app (LOGO_SVG, viewBox 48): la stessa figura in tinta unita, con `currentColor`. anelloLogo = spessore dell'anello su 48.
export function logoSvg(P, G, anelloLogo = 3.3) {
  const k = (19.4 - 2.2 * 23 / 22) / RC * (P.c || 1), d = build(P, G).pieces.map((c) => pathOf(c, { cx: 24, cy: 24, k })).join('');
  return `<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="${anelloLogo}" stroke-linecap="round" stroke-linejoin="round" aria-label="Kosmico"><circle cx="24" cy="24" r="${+(19.4 + anelloLogo / 2).toFixed(2)}"/><path fill="currentColor" stroke="none" d="${d}"/></svg>`;
}
