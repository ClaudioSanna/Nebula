// «Una parte di te è più vecchia delle stelle»: il video breve del 24 gennaio, la sera in cui esce il documentario. È fatto con quattro frasi dell'ultimo capitolo («Si torna a noi») e gira su sé stesso.
// Si va sempre avanti, verso un punto solo (C). C'è chi guarda il cielo, grande, controluce sulla Via Lattea: dentro si accendono i suoi atomi. Quando Rigel dice «un modo che il cosmo ha per conoscere sé stesso» il buio di dentro diventa un vetro, e dietro al vetro c'è la sera vera di quel giorno: la Luna e Marte sopra Monte d'Accoddi, e in cima all'altare una persona piccola.
// Ci si entra, ci si avvicina a quella persona finché il suo mantello copre tutto, e dentro il suo buio c'è di nuovo il primo cielo, con chi lo guarda: è il primo fotogramma.
// Si disegna come l'ultimo capitolo (noi.mjs): l'app fa le notti, il motore di luce (sempre/motore.mjs, qui in verticale) le mette insieme. Il profilo e la persona si ridisegnano a ogni fotogramma alla misura giusta: restano nitidi anche quando si ingrandiscono sessanta volte.
import { dolce, morbido, nota } from './tela.mjs';
import { clamp, lerp } from './sculture.mjs';
import { notte } from './altare.mjs';
import { COLORI } from './sempre/nuclei.mjs';
const DEG = Math.PI / 180, W = 1080, H = 1920, C = [440, 1290];
// ------------------------------------------------------------------------------------------- quanto si va avanti
// PROFILO: di quanto è ingrandito il profilo al secondo `s` del suo orologio (0 = il primo fotogramma; prima di zero è quello che affiora alla fine del giro). SERA: lo stesso per la sera del 24 (1 = com'è quando si legge «a est, dopo le nove»)
const V0 = 0.010, V1 = 0.018, ENTRA = [17.4, 4.0, Math.log(6)], ESCE = [28.9, 3.6, Math.log(60)], LONTANO = Math.log(3.2), SFONDO = 0.35;
const fuga = (s, D) => V0 * s + ENTRA[2] * morbido((s - ENTRA[0]) / ENTRA[1]) - LONTANO * (1 - morbido((s + D - ESCE[0]) / ESCE[1])), dentro = (t) => V1 * (t - 24) - 1.08 * (1 - morbido((t - 17) / 4.6)) + ESCE[2] * morbido((t - ESCE[0]) / ESCE[1]);
const FOCALE_A = 1300, FOCALE_B = 6832, LONTANA = 90, ALTA = 0.95;      // lunghezze focali in pixel; quanti metri c'è fino alla persona; a che altezza della sua schiena sta il punto fermo
// ------------------------------------------------------------------------------------------- le due notti
const CIELO = { az: 250, alt: 30, ora: 21.2, st: 200, gira: 0.07 / 13.3, esposta: 1.9, grandi: 1.7, forti: 1.9, via: 0.3 };      // una sera d'autunno, con la Via Lattea in piedi
const MARTE = 2.6, SERA = { az: 83.7, esposta: 1.8, scuro: 0.65, forti: 2.2 }, CIMA = [0.5, 8.5, -12], minuto = (t) => 60 + 0.12 * (t - 24);      // le nove, poi il tempo va sette volte più in fretta del vero
// la camera che mette la direzione (azimut, alzo) esattamente nel punto C, con quella focale
const mira = (az, alt, F) => { const X = (C[0] - W / 2) / F, Y = (H / 2 - C[1]) / F, b = Math.asin(Math.sin(alt) * Math.sqrt(1 + X * X + Y * Y) / Math.sqrt(1 + Y * Y)) - Math.atan(Y); return [az - Math.atan2(X, Math.cos(b) - Y * Math.sin(b)), b]; };
const VETRO = [15.5, 2.4];      // quando il buio di dentro diventa un vetro, e in quanto tempo: poco prima del tuffo, perché finché è piccola la collina nel collo sembra un colletto
const COLLO = [378, 712];      // il punto del profilo (nelle sue misure, noi/busto.mjs) che sta in C

const TUTTO = `in vec2 px; uniform sampler2D uCielo, uSera, uProfilo, uPersona, uNebbia; uniform vec2 uTela; uniform vec4 uC, uS, uN, uQ;
vec2 da(float k) { return (uC.xy + (px - uC.xy) * k) / uTela; }
// la nebbia è un fotogramma largo 1280 punti, qui ingrandito cinque volte: letta così com'è mostra i quadretti della compressione
vec3 soffice(vec2 u) { vec3 s = vec3(0.0); for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0) * 3.2; s += textureLod(uNebbia, u + vec2(cos(a), sin(a)) * r / vec2(1280.0, 720.0), 0.0).rgb; } return s / 12.0; }
void main() { float mp = uS.y > 0.5 ? textureLod(uPersona, da(uS.x), 0.0).a : step(0.0001, uS.z); vec3 c = vec3(0.0);
  if (mp > 0.0 && uS.z > 0.0) { float m = textureLod(uProfilo, da(uC.z), 0.0).a; if (m < 1.0) { vec2 q = (px - uC.xy) * uQ.z + vec2(378.0, 712.0) - vec2(206.0, 655.0); c = textureLod(uCielo, da(uC.w), 0.0).rgb * (1.0 - m) * mix(vec3(1.0), vec3(0.30, 0.36, 0.50), exp(-dot(q, q) / 5200.0)); }      // fra la crocchia e la nuca c'è un pezzetto di Via Lattea chiuso tutto attorno: chiaro com'è sembrava pelle
    if (m > 0.0) { vec3 d = vec3(0.0009, 0.0012, 0.0030); if (uS.w > 0.0) d = mix(d, textureLod(uSera, da(uS.x), 0.0).rgb * uQ.y, uS.w); if (uQ.x > 0.0) { vec2 u = da(uC.z); float f = mix(textureLod(uProfilo, u, 6.0).a, textureLod(uProfilo, u, 7.0).a, 0.5); vec3 n = soffice(uN.xy + u * uN.zw); d += n * (0.45 + 1.1 * n.r) * vec3(1.0, 0.9, 0.76) * uQ.x * (0.5 + 0.5 * smoothstep(0.40, 1.02, f)); } c += d * m; } c *= uS.z; }
  if (mp < 1.0) c = mix(textureLod(uSera, da(uS.x), 0.0).rgb, c, mp);
  esce = vec4(c, 1.0); }`;

export const atomi = () => {
  let M, P, B, al, s, luna, gente, mascA, mascP, nebbia, telaA, telaP, stelle, nomi, pieno, contorno, lungo, vista, fatto = null, marte = null; const tele = {};
  const porta = (nome, tela) => { const o = (tele[nome] ||= M.immagine(tela)); M.cambia(o, tela); return o; };
  const campo = (F) => 2 * Math.atan(H / 2 / (F * al.tanK)) / DEG, suo = (t, D) => (t < 24 ? t : t - D);
  const corsa = (t, D) => { const d = 1 / 60, v = (f) => Math.exp(Math.abs(f(t + d) - f(t - d))) - 1; return Math.max(t < 22 ? 900 * v((x) => fuga(x, D)) : 0, t > 14 ? 1000 * v(dentro) : 0, t > 30 ? 900 * v((x) => fuga(x - D, D)) : 0); };
  // la sagoma del profilo, ingrandita `k` volte attorno a C: sotto si allunga in un mantello, perché da lontano non si veda dove finisce
  const disegnaA = (k) => { const x = telaA.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(k, 0, 0, k, C[0] - COLLO[0] * k, C[1] - COLLO[1] * k); x.fillStyle = '#fff'; x.fill(pieno); B.ciocche(x); return telaA; };
  const disegnaP = (m, t) => { const x = telaP.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(m, 0, 0, -m, C[0], C[1] + ALTA * m); x.fillStyle = '#000'; P.ferma(x, t, 0, 'corpo'); return telaP; };
  return {
    senzaRincorsa: true,
    async prepara(K) {
      if (K.soloTesti) return; const a = K.app; a.paused = true; a.rigel.stop(); const [{ motore, TESTA_F }, { apriAltare }, { sorgono }] = await Promise.all([import('./sempre/motore.mjs'), import('./altare.mjs'), import('./noi/luna.mjs')]); M = await motore({ largo: W, alto: H, scala: K.grande || 1 }); P = await import('./noi/persona.mjs'); B = await import('./noi/busto.mjs'); M.programma('atomi', null, TESTA_F + TUTTO);
      await apriAltare(K, 'oggi', 'arrivo'); al = a.altare; s = al.s; s.mostra('oggi', true); s.cambia = false; s.epoca(2027); luna = await sorgono(K); gente = P.persona(K); P.fiammella(K, null, 0);
      const n = new Image(); n.src = new URL('./foto/nebbia.webp', import.meta.url).href; await n.decode(); nebbia = M.immagine(n);
      [telaA, telaP] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: W, height: H })); const L = B.CONTORNO, f = L[L.length - 1]; contorno = [[-250, 1740], [-160, 1480], ...L]; lungo = [0]; for (let i = 1; i < contorno.length; i++) lungo.push(lungo[i - 1] + Math.hypot(contorno[i][0] - contorno[i - 1][0], contorno[i][1] - contorno[i - 1][1]));
      pieno = new Path2D(); [[-900, 3600], ...contorno, [800, 1700], [1180, 3600]].forEach(([x, y], i) => (i ? pieno.lineTo(x, y) : pieno.moveTo(x, y))); pieno.closePath();
      // le stelle di dentro: gli atomi. Si seminano su una sagoma grande quanto serve, e poi si riportano alle misure del profilo
      const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1420 }), x = c.getContext('2d'); x.translate(240, -110); x.fillStyle = '#fff'; x.fill(pieno); stelle = B.semina(c, { quante: [70, 240, 880], ferro: [547, 532] }); for (const q of stelle) { q.x -= 240; q.y += 110; }
      // quattro hanno un nome, come le stelle di una carta del cielo
      const presso = (x, y) => stelle.reduce((m, q) => (Math.hypot(q.x - x, q.y - y) < Math.hypot(m.x - x, m.y - y) ? q : m)), cb = presso(402, 406), ih = presso(292, 549), fe = stelle.find((q) => q.chi === 'fe'); Object.assign(fe, { x: 292.6, y: 642.5 }); Object.assign(cb, { chi: 'c', c: COLORI.carbonio, r: 3.9, a: 0.14 }); Object.assign(ih, { r: 3.6, a: 0.08 }); nomi = [[ih, 'idrogeno', 1.0, 3.5], [presso(304, 252), 'ossigeno', 8.3, 13.3], [cb, 'carbonio', 9.3, 13.3], [fe, 'ferro', 11.8, 13.6]];      // il ferro sta dove dietro al vetro c'è Marte: la stella rossa si spegne sopra di lui e diventa lui, che è rosso proprio di ferro
      const g = (SERA.az - 13) * DEG, p = [CIMA[0] - LONTANA * Math.sin(g), 0, CIMA[2] + LONTANA * Math.cos(g)]; p[1] = s.quota(p[0], p[2]) + 1.7; vista = { p, az: g, alt: Math.atan2(CIMA[1] + ALTA - p[1], LONTANA), d: Math.hypot(LONTANA, CIMA[1] + ALTA - p[1]) };
      mascA = M.immagine(disegnaA(1)); mascP = M.immagine(disegnaP(80, 0));
    },
    corsa: (K, t) => corsa(t, K.D),
    disegna(K, t, dt) {
      if (K.soloTesti) return K.app.R.canvas; const ora = t + ' ' + K.app.R.canvas.width; if (ora === fatto) return M.tela; fatto = ora; C[1] = 1290 + (K.posa?.giu || 0) * H; const D = K.D, o = suo(t, D), t0 = t - 0.3 / 30, o0 = o - 0.3 / 30;      // tutto si disegna com'è alla prima posa, la più larga: le altre ingrandiscono soltanto, e ai bordi non manca niente
      const A = t < 21.6 || t > 30.2, S = t > VETRO[0] - 0.2 && t < 31.9, persona = t > 22 && S, kA = Math.exp(fuga(o0, D)), kB = Math.exp(dentro(t0)), FA = FOCALE_A * Math.exp(SFONDO * fuga(o0, D)), FB = FOCALE_B * kB, m = FB / vista.d; let cielo = tele.cielo, sera = tele.sera;
      if (A) { const [a, b] = mira((CIELO.az - 13) * DEG, CIELO.alt * DEG, FA); luna.o.visible = false; gente.nascondi(); cielo = porta('cielo', notte(K, 'atomi-a', o, dt, { p: [15.2, 1.7, 47], a, b, fov: campo(FA), ora: CIELO.ora + CIELO.gira * o, st: CIELO.st, esposta: CIELO.esposta, grandi: CIELO.grandi, forti: CIELO.forti, via: CIELO.via, zitto: [C[0] + (630 - 30 - COLLO[0]) * kA, C[1] + (455 - 30 - COLLO[1]) * kA, 60 * kA, 60 * kA, 1, 14 * kA] })); }      // sotto la punta del naso una stella sembra una goccia
      if (S) { const [a, b] = mira(vista.az, vista.alt, FB), z = clamp(1 + dentro(t) / 1.08, 0, 1), q = luna.metti(minuto(t), { giove: 1, marte: MARTE }); luna.u.uPx.value = FB; gente.ferma(CIMA, vista.p, t, 0, persona ? 'gambe' : 'tutta'); marte = [q.marte, a, b, FB]; sera = porta('sera', notte(K, 'atomi-b', t, dt, { p: vista.p, a, b, fov: campo(FB), ora: q.ora, st: q.st, esposta: SERA.esposta, grandi: lerp(1.5, 1.7, z), forti: lerp(1.8, SERA.forti, z), scuro: SERA.scuro })); }
      const neb = 0.55 * (dolce((o - 3.2) / 1.25) * (1 - dolce((o - 6.1) / 1.4))) ** 2; if (A) { M.cambia(mascA, disegnaA(kA)); if (neb > 0) M.gl.generateMipmap(M.gl.TEXTURE_2D); } if (persona) M.cambia(mascP, disegnaP(m, t));
      const vetro = t < 24 ? dolce((t - VETRO[0]) / VETRO[1]) : 0, affiora = t < 24 ? 1 : dolce((t - 30.2) / 1.1) ** 2;
      M.scatta(clamp(Math.ceil(0.6 * corsa(t, D) / 1.5), 1, 24), (j, h) => {
        const e = h * 0.6 / 30, v = o + e, fa = Math.exp(fuga(v, D) - fuga(o0, D)), fb = Math.exp(dentro(t + e) - dentro(t0)), fc = Math.exp(SFONDO * (fuga(v, D) - fuga(o0, D)));
        M.riquadro('atomi', { uCielo: cielo || mascA, uSera: sera || mascA, uProfilo: mascA, uPersona: mascP, uNebbia: nebbia, uC: [...C, 1 / fa, 1 / fc], uS: [1 / fb, persona ? 1 : 0, A ? affiora : 0, vetro], uN: [0.3 + 0.004 * v, 0, 0.26, 0.8], uQ: [neb, 1 + 0.15 * (1 - dolce((t - 18) / 3.2)), 1 / (kA * fa), 0] }, [0, 0, W, H]);
        if (t < 22) dipingi(v, kA * fa); if (persona && t > 24.8) bordo(t + e, t, m * fb, 1 - 0.55 * dolce((corsa(t, D) - 14) / 60));
      });
      M.sviluppa({ alone: 0.11 }); return M.tela;
    },
    sopra(K, c, t) {
      if (K.soloTesti) return; const k = Math.exp(fuga(suo(t, K.D), K.D)); if (t < 14.5) for (const [q, nome, da, a] of nomi) { const l = dolce((t - da) / 0.45) * (1 - dolce((t - a) / 0.5)); if (l > 0) nota(c, l, C[0] + (q.x - COLLO[0]) * k + 22, C[1] + (q.y - COLLO[1]) * k - 2, nome, { px: 38 }); }
      if (!marte) return; const a = dolce((t - 22) / 0.7) * (1 - dolce((t - 25.9) / 0.6)); if (a > 0) { const [x, y] = schermo(...marte); nota(c, a, x + 24, y - 3, 'Marte', { px: 38 }); }
    },
  };
  // la stessa riga d'oro, attorno alla persona piccola: «è la stessa storia». `f`: il secondo del fotogramma (il mantello si muove col fotogramma, non con la posa); `m`: pixel per metro; `quieto`: quanto si abbassa quando corre
  function bordo(v, f, m, quieto) {
    const z = dolce((v - 24.9) / 3.5), via = (1 - dolce((v - 30.9) / 0.8)) * quieto; if (z <= 0 || via <= 0) return; const Q = P.contorno(f), T = []; let l = 0; const tot = Q.reduce((n, q, i) => n + (i ? Math.hypot(q[0] - Q[i - 1][0], q[1] - Q[i - 1][1]) : 0), 0), sp = 2.1 * (m / 76) ** 0.3;
    for (let i = 0; i < Q.length; i++) { const d = i ? Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]) : 0; if (i && l + d > z * tot) { const u = (z * tot - l) / d; T.push([C[0] + lerp(Q[i - 1][0], Q[i][0], u) * m, C[1] - (lerp(Q[i - 1][1], Q[i][1], u) - ALTA) * m, sp, via]); break; } l += d; T.push([C[0] + Q[i][0] * m, C[1] - (Q[i][1] - ALTA) * m, sp, via]); }
    if (T.length < 2) return; M.fili([{ P: T, alone: 0.14 }]); const [x, y] = T[T.length - 1], q = dolce((v - 24.9) / 0.3) * (1 - dolce((z - 0.94) / 0.06)) * via; if (q > 0) M.lume(x, y, 30, { colore: [1, 0.78, 0.42], quanto: 0.8 * q, cuore: 1, alone: 0.4, velo: 0.05 });
  }
  // quello che sta dentro il profilo e sul suo bordo: gli atomi, uno a uno, e la riga d'oro. `v`: il secondo; `k`: l'ingrandimento
  function dipingi(v, k) {
    const X = (x) => C[0] + (x - COLLO[0]) * k, Y = (y) => C[1] + (y - COLLO[1]) * k, g = k ** 0.55, via = 1 - dolce((v - 19.6) / 1.8), L = [], quando = (q) => (q.chi === 'h' ? 0.15 + 2.7 * q.a : q.chi === 'fe' ? 11.55 : (q.chi === 'o' ? 7.9 : 8.6) + 3.0 * q.a), colorate = dolce((v - 7.8) / 2.6), vetro = dolce((v - VETRO[0]) / VETRO[1]), scritta = dolce((v - 14.4) / 0.8) * (1 - dolce((v - 19.0) / 0.5)), sotto = (x, y) => 1 - 0.72 * scritta * clamp((y - 1365) / 60, 0, 1) * clamp((1590 - y) / 60, 0, 1) * clamp((x - 130) / 80, 0, 1) * clamp((950 - x) / 80, 0, 1);      // `sotto`: dove passa dietro ai sottotitoli la riga d'oro si abbassa, se no ci passa in mezzo
    if (via > 0) for (const q of stelle) { const a = dolce((v - quando(q)) / 0.7), resta = q.chi === 'fe' ? 1 - dolce((v - 15.9) / 2.0) : lerp(1, lerp(0.10, 1, dolce((Math.hypot(q.x - COLLO[0], q.y - COLLO[1]) - 120) / 190)), vetro);      // dove dietro al vetro ci sono la Luna e chi la guarda gli atomi si abbassano: sono stelle in mezzo alle stelle, e la Luna ci si perdeva
      if (a <= 0 || resta <= 0) continue; const x = X(q.x), y = Y(q.y); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue; const h = q.chi === 'h', lampo = 1 + 0.9 * Math.exp(-(((v - quando(q) - 0.5) / 0.28) ** 2)), l = via * resta * a * lampo * (1 + 0.16 * Math.sin(v * q.batte * 2 + q.fase)) * lerp(0.34, 1.05, clamp((q.r - 0.9) / 2.9, 0, 1)) * (h ? lerp(1, 0.62, colorate) : 1.25) * lerp(1, 0.5, vetro), R = (h ? q.r : q.r * 1.12) * g * 1.1 * lerp(0.25, 1, via * resta); L.push({ P: [[x, y, R, l], [x + 0.02, y, R, l]], colore: q.c, alone: h ? 0.26 : 0.42, largo: (h ? 1.2 + R * 1.5 : 2 + R * 2.1) }); }
    if (L.length) M.fili(L, { unito: false });
    const z = dolce((v - 14.0) / 4.0); if (z <= 0 || via <= 0) return; const l = lungo[lungo.length - 1] * z, T = [], sp = 3.4 * k ** 0.4; let i = 0; for (; i < contorno.length && lungo[i] <= l; i++) { const x = X(contorno[i][0]), y = Y(contorno[i][1]); T.push([x, y, sp, via * sotto(x, y)]); } if (T.length < 2) return; M.fili([{ P: T, alone: 0.12 }]);
    const [x, y] = T[T.length - 1], q = dolce((v - 14) / 0.5) * (1 - dolce((z - 0.94) / 0.06)) * via * sotto(x, y); if (q > 0) { M.lume(x, y, 54, { colore: [1, 0.78, 0.42], quanto: 0.8 * q, cuore: 1, alone: 0.4, velo: 0.05 }); M.disco(x, y, 6, [1, 0.8, 0.45], q); }
  }
};
// dove cade sullo schermo una direzione della scena
const schermo = (d, a, b, F) => { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), av = d[0] * sa * cb + d[1] * sb - d[2] * ca * cb; return [W / 2 + F * (d[0] * ca + d[2] * sa) / av, H / 2 - F * (-d[0] * sa * sb + d[1] * cb + d[2] * ca * sb) / av]; };

export const ATOMI = [
  { id: 'atomi', giro: true, rubrica: 'Il documentario', nota: 'su YouTube dal 24 gennaio', titolo: 'Una parte di te|è più vecchia|delle stelle', titoloFine: 3.3, corpo: 116, colonna: 'atomi', invito: ['Tutta la storia, in 19 minuti', 'Come è nato l’universo,', 'e come potrebbe finire', 'su YouTube, sul canale Kosmico'], invitoCome: [[600, 46, false, 96], [700, 78, true, 186], [700, 78, true, 274], [600, 46, false, 350]], invitoDa: 'È la stessa storia', rubricaTra: [3.85, 26.1], invitoVelo: 0.35,
    voci: [{ k: '1izer1lckya', taglia: [6.25, 12.95], dopo: 0.5, giu: 60 }, { k: '1izer1lckya', taglia: [13.1, 18.5], dopo: 0.9, giu: 60 }, { k: '1izer1lckya', taglia: [18.6, 24.41], dopo: 1.4, giu: 60 }, { k: '18m3uhwg3ch', taglia: [0, 3.9], dopo: 1.6, giu: 60 }, { k: '18m3uhwg3ch', taglia: [3.95, 7.7], dopo: 2.6, giu: 90 }],
    oro: ['dentro le stelle', 'conoscere sé stesso', 'ancora leggendo'],
    grandi: [{ a: 'quella nebbia', piu: 0.3, testo: 'la nebbia|del Big Bang', sotto: 'i primi 380 mila anni', dura: 3.2, px: 88, y: 440 }, { a: 'limpido', testo: 'a est, dopo le nove', sotto: 'la sera del 24 gennaio 2027', dura: 4.3, px: 84, y: 440, velo: 0.35 }],
    scena: atomi },
];
