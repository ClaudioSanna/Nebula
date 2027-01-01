// La copertina del documentario (1920×1080, da caricare a mano su YouTube): il profilo fatto di stelle guarda la Via Lattea sopra la rampa di Monte d'Accoddi, e accanto c'è il titolo intero.
// Non è un fotogramma del film: la persona e il cielo vengono da due momenti diversi del settimo capitolo, messi in posa da noi.mjs (`posa`). Quella del trailer è un'altra, con le scie delle stelle: le due non si devono confondere.
import { LOGO_SVG } from '/kosmico/js/icons.js';
const BIANCO = '#f6f4ee', ORO = '#e8c46a', RIGHE = ['Come è nato', 'l’universo,', 'e come potrebbe', 'finire'];
export async function copertina(K, scena, { taglio = [0, 0, 1730, 973], colori = 'contrast(1.08) brightness(1.08) saturate(1.14)', titolo = [800, 216, 132], posa = { chi: 63.2, via: 0.6, grandi: 1.9, forza: 2.2, scuro: 0.6 } } = {}) {
  const c = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 }), x = c.getContext('2d'), logo = new Image(), [X, Y, px] = titolo; x.imageSmoothingQuality = 'high';
  await document.fonts.load(`800 ${px}px Manrope`, RIGHE.join(' ')); await new Promise((si) => { logo.onload = logo.onerror = si; logo.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(LOGO_SVG.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" color="${BIANCO}" `).replace('width="48" height="48"', 'width="480" height="480"')); });
  x.filter = colori; x.drawImage(scena.posa(K, posa), ...taglio, 0, 0, 1920, 1080); x.filter = 'none';
  // un'ombra larga dietro le parole, poi le lettere pulite: due passate, se no l'ombra di una riga sporca quella di sopra
  x.font = `800 ${px}px Manrope`; x.letterSpacing = -px * 0.034 + 'px'; x.fillStyle = BIANCO; for (const forza of [0.8, 0]) { x.shadowColor = `rgba(2,4,12,${forza})`; x.shadowBlur = forza ? 50 : 0; RIGHE.forEach((r, i) => x.fillText(r, X, Y + i * px)); }
  x.fillStyle = ORO; x.fillRect(X + px * 0.04, Y + 3 * px + px * 0.3, x.measureText(RIGHE[3]).width - px * 0.08, 10); x.letterSpacing = '0px'; x.shadowColor = 'rgba(2,4,12,0.6)'; x.shadowBlur = 24; x.drawImage(logo, 1726, 64, 122, 122); return c;
}
