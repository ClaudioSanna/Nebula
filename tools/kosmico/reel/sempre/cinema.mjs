// «L'idea venne loro al cinema». Il quadro era uno schermo: si arretra, e ci si trova in sala, dietro a tre persone. La luce della sala è calcolata a parte, raggio per raggio (foto/strumenti/sala.cpp), per uno schermo tutto bianco;
// qui la si moltiplica per la luce di quello che si sta proiettando: con le galassie la sala è quasi buia, con la fotografia del 1962 il velluto si accende.
// Il film è una tavola sola (foto/strumenti/casa.cpp): una strada di notte, una casa, una finestra accesa larga un sedicesimo dell'immagine, con la sua stessa forma. Ci si avvicina, e nella finestra c'è la stessa strada.
import { dolce, pista } from '../tela.mjs';
import { clamp, liscio } from '../sculture.mjs';
import { TESTA_F } from './motore.mjs';
import { Q0, mondo, piano } from './quadro.mjs';
import { stella, preparaStella } from './stella.mjs';
// la camera arretra da 7,76 a 10 metri dallo schermo, che è largo 8 metri; intanto lo sguardo scivola verso il centro della sala, quel tanto che basta perché la tavola copra sempre tutto il quadro. Poi, lentissima, torna un poco avanti
const Z0 = 9000 / Q0.w, Z = piano([[79.15, Z0], [83.1, 10], [83.2, 10], [100.5, 9.72]]), VERSO = (t) => { if (t >= 83.1) return 1; const v = clamp((9600 / Z0 - 9600 / Z(t)) / (9600 / Z0 - 960), 0, 1); return v + 0.14 * v * (1 - v); }, OCCHIO = 1.24;
export const sala = (t) => { const z = Z(t), k = 1125 / z, v = VERSO(t), px = 1240 + (960 - 1240) * v, y0 = Q0.y + OCCHIO * 1125 / Z0, py = y0 + (540 - y0) * v; return { z, px, py, R: { x: px, y: py - OCCHIO * k, w: 8 * k, h: 4.5 * k, angolo: 0 }, s: k / 112.5 }; };
// il film: quante volte si è entrati nella finestra (0, 1, 2)
const ENTRA = piano([[85.55, 0], [88.05, 1], [88.55, 1], [91.3, 2]]), PF = [0.572044, 0.553358], TAVOLE = [[1, 0, 0], [1 / 4, 2.2, 4], [1 / 11, 6, 11]], B = 16;
const FASCIO = TESTA_F + 'in vec2 px; uniform vec4 uS, uC; void main() { vec2 h = vec2(960.0, 540.0) + (px - uS.xy) / uS.z; float su = 653.0 - h.y, b = 450.0 + 0.2035 * su, d = b - abs(h.x - 960.0), a = smoothstep(-10.0, 90.0, d) * smoothstep(0.0, 420.0, su) * (0.55 + 0.45 * smoothstep(0.0, 700.0, su)); esce = vec4(uC.rgb * a * uC.a, 0.0); }';
export default () => {
  let T = {}; const carica1 = async (M, n, o) => { const i = new Image(); i.src = `/tools/kosmico/reel/foto/${n}`; await i.decode(); let c = i; if (o) { c = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 }); const x = c.getContext('2d'); x.filter = o.grado; x.drawImage(i, ...o.taglio, 0, 0, 1920, 1080); } return M.immagine(c); };
  const tavola = (M, R, z, quanto) => { for (const [s, a, b] of TAVOLE) { const q = s === 1 ? 1 : liscio(a, b, z), v = z * s; if (q <= 0.002 || (s === 1 && z > 4.2) || (s === 1 / 4 && z > 11.2)) continue; const w = R.w * v, h = R.h * v; M.tavola(T.casa[TAVOLE.findIndex((k) => k[0] === s)], [R.x - R.w / 2 + PF[0] * (R.w - w), R.y - R.h / 2 + PF[1] * (R.h - h), w, h], { in: R, quanto: q * quanto, sfoca: Math.max(0, Math.log2(1920 / w) - 0.25) }); } };
  const film = (M, R, t, quanto) => {
    const n = ENTRA(t), k = Math.min(1, Math.floor(n + 1e-6)), z = B ** (n - k), a = z / B; tavola(M, R, z, quanto); const v = quanto * liscio(0.1, 0.62, a); if (v <= 0.002) return;
    const w = R.w * a, h = R.h * a, q = { x: R.x - R.w / 2 + PF[0] * (R.w - w) + w / 2, y: R.y - R.h / 2 + PF[1] * (R.h - h) + h / 2, w, h, angolo: 0 }; if (k === 0) tavola(M, q, 1, v); else { M.stanze([{ ...q, pieno: v }], { solo: 1 }); mondo(M, t, q, { luce: v }); }
  };
  const proietta = (M, t, R) => {      // che cosa c'è sullo schermo
    const f = dolce((t - 83.45) / 0.75) * (t < 91.3 ? 1 : 0), g = t < 84.25 || t > 91.25 ? 1 : 0, foto = dolce((t - 95.85) / 0.9), luce = dolce((t - 100.5) / 0.7);      // il film finisce di netto: in quell'istante la finestra è grande come lo schermo, e dentro ci sono già le galassie. La luce bianca copre tutta la fotografia prima di cominciare a stringersi (stella.mjs)
    if (g && foto < 1) { M.stanze([{ ...R, pieno: 1 }], { solo: 1 }); mondo(M, t, R, { luce: 1 - foto }); } if (f > 0) film(M, R, t, f); if (foto > 0 && luce < 1) M.tavola(T.antenna, [R.x - R.w / 2, R.y - R.h / 2, R.w, R.h], { quanto: foto, sfoca: 0.85 }); if (luce > 0) stella(M, t, R, luce);
  };
  return {
    nome: 'cinema', da: 79.15, a: 103.2, alone: 0.1,
    async carica(M) { const [a, b, c, s, p, f] = await Promise.all([carica1(M, 'casa-1.jpg'), carica1(M, 'casa-2.jpg'), carica1(M, 'casa-3.jpg'), carica1(M, 'sala.jpg'), carica1(M, 'sala-teste.png'), carica1(M, 'holmdel.jpg', { taglio: [0, 250, 2793, 1571], grado: 'brightness(0.92) contrast(1.06)' })]); T = { casa: [a, b, c], sala: s, teste: p, antenna: f }; M.programma('fascio', null, FASCIO); preparaStella(M); },
    corsa(t) { const d = 1 / 30, A = sala(t - d / 2), C = sala(t + d / 2), e = [A, C].map((q) => [[q.R.x - q.R.w / 2, q.R.y - q.R.h / 2], [q.R.x + q.R.w / 2, q.R.y + q.R.h / 2]]); let m = Math.max(...e[0].map((p, i) => Math.hypot(e[1][i][0] - p[0], e[1][i][1] - p[1]))); if (A.z > 8.75 && t < 83.2) { const h = (q) => [q.px - 430 * 1.5 / (q.z - 8.5), q.py + 120 * 1.5 / (q.z - 8.5)], a = h(A), b = h(C); m = Math.max(m, 0.5 * Math.hypot(b[0] - a[0], b[1] - a[1])); } if (t > 83.4 && t < 91.4) m = Math.max(m, Math.abs(ENTRA(t + d / 2) - ENTRA(t - d / 2)) * Math.log(B) * 430); return m; },
    disegna(M, t) {
      const q = sala(t), { R, s } = q; const L = M.luceDi(R, () => proietta(M, t, R)), m = 0.3 * L[0] + 0.59 * L[1] + 0.11 * L[2] + 1e-5, via = 1 - dolce((t - 101.45) / 1.15), accesa = dolce((q.z - 8.3) / 1.2) * via, E = 1.45 * m ** 0.6 / m * accesa, luce = L.map((v) => (v * 0.75 + m * 0.25) * E);
      const nero = 1 - dolce((t - 102.35) / 0.75); M.fondo(1 - accesa * 0.9); M.tavola(T.sala, [q.px - 960 * s, q.py - 540 * s, 1920 * s, 1080 * s], { luce, sfoca: Math.max(0, -Math.log2(s)), quanto: accesa > 0 ? 1 : 0, sopra: true });
      M.riquadro('fascio', { uS: [q.px, q.py, s, 0], uC: [...luce, 0.045] }, [0, 0, 1920, 1080]); proietta(M, t, R); const filo = 1 - dolce((t - 100.7) / 0.7); if (filo > 0) M.stanze([{ ...R, pieno: 0, filo }], { solo: 2 });
      if (q.z > 8.62 && nero > 0) { const k = 1.5 / (q.z - 8.5), y = 540; M.tavola(T.teste, [q.px - 960 * k, q.py + (y - 540) * k, 1920 * k, 540 * k], { luce, sfoca: 0.6, quanto: nero }); }
    },
  };
};
