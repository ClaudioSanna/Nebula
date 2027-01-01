// La base comune delle scene di «C'era un prima?» (prima.mjs le mette in fila). Ogni scena è un file di questa cartella e consegna una o più parti.
// Una parte: { nome, da, a: i secondi in cui si vede; peso(t): quanto si vede, da 0 a 1 (nelle dissolvenze la somma delle due parti fa 1); carica(K): immagini e caratteri; crea(K, s): costruisce le nuvole, una volta sola, al primo fotogramma che serve;
//   pose(t): quante pose fanno un fotogramma dove si corre (la media, come in una cinepresa); posa(K, t): mette le nuvole e il fondo di quel secondo; oppure tela(K, t): un'immagine già pronta (l'affresco); sopra(c, t, K): scritte e linee, in pixel su 1920×1080 }
// Tutto dipende dal secondo e da nient'altro: niente Math.random e niente valori che si sommano da un fotogramma all'altro, così i pezzi girati in parallelo combaciano.
import { mulberry32, gauss } from '/kosmico/js/util.js';
import { W, H } from '../testi.mjs';
import { camera, gira3, proietta, lerp, clamp } from '../sculture.mjs';
export * from '../sculture.mjs';
export * from '../tela.mjs';
export { W, H, mulberry32, gauss };

const per = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[3 * i] * B[j] + A[3 * i + 1] * B[3 + j] + A[3 * i + 2] * B[6 + j]); return o; };
// inclina la camera sul suo asse (a > 0: il mondo ruota in senso antiorario sullo schermo)
export const rotola = (c, a) => { const s = Math.sin(a), k = Math.cos(a); return { ...c, R: per([k, -s, 0, s, k, 0, 0, 0, 1], c.R) }; };
// una camera messa in un punto preciso (E) invece che attorno a quello che guarda: y, p come in `camera`; D serve solo a dire a che distanza stanno le cose che si guardano
export const occhio = (E, y, p, o = {}) => { const D = o.D || 1, R = gira3(y, p); return camera({ y, p, D, ...o, G: [E[0] - R[6] * D, E[1] - R[7] * D, E[2] - R[8] * D] }); };
// una camera in E che guarda G
export const mira = (E, G, o = {}) => { const d = [0, 1, 2].map((i) => E[i] - G[i]), D = Math.hypot(...d) || 1e-6; return camera({ y: Math.atan2(-d[0], d[2]), p: -Math.asin(clamp(d[1] / D, -1, 1)), D, G, ...o }); };
export const mescola = (A, B, t) => A.map((v, i) => lerp(v, B[i], t));
// un colore che cambia lungo una scala: tinte([x0, r, g, b], [x1, r, g, b], …)
export const tinte = (...k) => (x) => { if (x <= k[0][0]) return k[0].slice(1); for (let i = 1; i < k.length; i++) if (x <= k[i][0]) { const u = (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return [1, 2, 3].map((j) => lerp(k[i - 1][j], k[i][j], u)); } return k[k.length - 1].slice(1); };
// il fondo dell'app dietro alle nuvole: quasi nero, con un velo azzurro (`fondo`) e, se serve, la trama dei quanti (`inf`, `trem`, `zoom`). Va chiamato in ogni `posa`, prima di mettere le nuvole
export const fondale = (K, t, cam, o = {}) => { const a = K.app, R = a.R, s = a.inizio.s; s.via = [1.24, 1.76, 2.08]; s.cam = [0.31, 0.44, 0.52]; s.u.uT.value = t; s.scultura.luce = 0; s.passo({ ...a.inizio.sc.VUOTO, fondo: 0.45, vel: 0, ...o }, { R: cam.R, Ro: cam.R, P: [cam.z * R.cssH / R.cssW, cam.z], h: R.cssH * R.pix, dt: 1e-4, q: 2, max: R.maxPointHW, alto: 0, calmo: false, gl: R.gl }); };
// quante pose servono perché una riga sottile non salti: `px` è di quanti pixel si sposta in un fotogramma il punto più veloce
export const quantePose = (px, massimo = 9) => clamp(Math.ceil(px * 0.6 / 3.2), 1, massimo);
// di quanti pixel si sposta in un fotogramma ciò che si vede: nove punti del quadro, alla distanza di ciò che si guarda (`vicino` = 0.5: a metà strada), e dove finiscono un sessantesimo di secondo prima e dopo. Conta tutto: zoom, giri e spostamenti di lato
export const corsaPx = (cam, t, vicino = 1) => {
  const a = cam(t - 1 / 60), b = cam(t + 1 / 60), c = cam(t), R = c.R, d = c.D * vicino, k = c.z / d; let m = 0;
  for (const u of [-0.8, 0, 0.8]) for (const v of [-0.8, 0, 0.8]) { const x = (u - c.dove[0]) * W / H / k, y = (v - c.dove[1]) / k, z = c.D - d, q = [0, 1, 2].map((j) => c.G[j] + R[j] * x + R[3 + j] * y + R[6 + j] * z), A = proietta(a, q, W, H), B = proietta(b, q, W, H); m = Math.max(m, Math.hypot(A.x - B.x, A.y - B.y)); }
  return m;
};
// pose fitte: fra una e l'altra non più di due pixel e mezzo, se no i rami sottili si vedono in tante copie, come i denti di un pettine
export const poseFitte = (cam, massimo = 17, vicino = 1) => (t) => clamp(Math.ceil(corsaPx(cam, t, vicino) * 0.6 / 2.5), 1, massimo);
// la mossa: le camere da cui si passa mentre l'otturatore è aperto (n istanti attorno a t). Si dà a `metti` al posto della camera: costa molto meno di `pose`, e la luce si somma prima del bagliore. Vale quando a muoversi è la camera
export const mossa = (cam, t, n) => (n <= 1 ? cam(t) : Array.from({ length: n }, (_, j) => cam(t + ((j + 0.5) / n - 0.5) * 0.6 / 30)));
// una camera senza prospettiva apprezzabile, in cui un'unità è un pixel del video: (X(x), Y(y), 0) sta nel punto (x, y) dello schermo. `grana` e `grosso` sono allora in pixel, e a `metti` va dato anche `alto: OVUNQUE` (se no si vedono solo i nove pixel attorno allo zero)
export const PIANO = camera({ y: 0, p: 0, D: 1728, z: 3.2 }), X = (x) => x - W / 2, Y = (y) => H / 2 - y;
export const OVUNQUE = [-9e5, -8e5, 8e5, 9e5];
// un alone di un colore solo, senza il cuore bianco di `lume`
export const alone = (c, a, x, y, r, colore) => { if (a <= 0.004) return; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); for (let i = 0; i <= 8; i++) { const u = i / 8; g.addColorStop(u, `rgba(${colore},${a * (1 - u * u) ** 2})`); } c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); };
