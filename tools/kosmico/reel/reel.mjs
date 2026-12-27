// I reel: che cosa si vede, che cosa dice Rigel (registrazioni già pronte, per chiave), che cosa c'è scritto. Una riga di camera è [secondo o parola, distanza, giro, altezza].
// Tre rubriche: «Da dove viene» (le parole), «Da vicino» (le meraviglie), «Com'era» (le origini).
import { curva } from './regia.mjs';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// Monte d'Accoddi. La camera gira attorno all'altare: camera = [secondo o parola, distanza, giro, altezza] attorno al punto di vista scelto. Dove invece si guarda il cielo da fermi: [secondo, apertura, giro, altezza]. `scorri`: la notte corre e le stelle lasciano la scia. `poi` = [parola, epoca]: a quella parola le pietre tornano com'erano, e gli anni scorrono all'indietro. `nomi`: da che secondo si leggono i nomi delle stelle (non sopra il titolo); `lati`: da che parte sta un nome (-1 a sinistra), se girando dovrebbe cambiare lato
const altare = ({ epoca, momento = 'arrivo', camera, poi = null, scorri = 0, nomi = 0, lati = {} }) => () => ({
  prepara: async (K) => {
    const a = K.app, al = a.altare; a.paused = false; al.cfg.voce = false; await al.apri([epoca, momento]); for (let i = 0; i < 400 && !al.pronto; i++) await new Promise((y) => setTimeout(y, 100)); if (poi) await al.pietre(poi[1]); a.paused = true; clearTimeout(al._td); a.rigel.stop();
    al._occupato = true; al.solo = true; al._misura(true); al.volo = null; al.s.stati[epoca].cresci = 1; K.c = curva(camera.map(([s, ...x]) => [Math.min(K.D, K.quando(s)), ...x])); K.v0 = { ...al.v }; K.poi = poi && K.quando(poi[0]); document.getElementById('app').style.visibility = 'hidden'; if (scorri) { al.vel = scorri; al.scia0 = 0; al.corre = true; }
  },
  passo: (K, t) => {
    const al = K.app.altare, v = al.v, [r, yaw, pit] = K.c(t); if (v.tipo === 'gira') { v.r = K.v0.r * r; v.yaw = K.v0.yaw + yaw; v.pit = K.v0.pit + pit; al.quieto = 0; } else { v.z = r; v.a = K.v0.a + yaw; v.b = K.v0.b + pit; }
    if (K.poi && t >= K.poi && al.epoca !== poi[1]) { const s = al.s, E = al.da.EPOCHE.find((e) => e.id === poi[1]); al.epoca = poi[1]; s.mostra(poi[1], false); al.annoV = { da: s.anno, a: E.anno, t: 0, d: 4.4 }; al._chips(); al.vai('arrivo', { fermo: true, muto: true }); }
  },
  sopra: (K, x, t) => {
    const al = K.app.altare, y = al.annoV, vede = nomi ? dolce((t - nomi) / 0.6) : 1; x.save(); x.shadowColor = 'rgba(2,3,10,.85)';
    // le stelle da indicare: linee sottili e nomi
    for (const [, i, j] of al.L || []) { const a = al.Z[i], b = al.Z[j]; if (!a.s || !b.s) continue; const o = Math.min(a.o, b.o) * 1.3, dx = b.s[0] - a.s[0], dy = b.s[1] - a.s[1], r = 5 / (Math.hypot(dx, dy) || 1); x.globalAlpha = clamp(o, 0, 0.85) * vede; x.strokeStyle = '#e8c46a'; x.lineWidth = 3; x.beginPath(); x.moveTo((a.s[0] + dx * r) * 3, (a.s[1] + dy * r) * 3); x.lineTo((b.s[0] - dx * r) * 3, (b.s[1] - dy * r) * 3); x.stroke(); }
    x.shadowBlur = 16; x.textAlign = 'left'; for (const z of al.Z || []) { if (!z.s || z.o <= 0.02) continue; const X = z.s[0] * 3, Y = z.s[1] * 3, n = z.polo ? 'il polo' : z.e && z.e.textContent; x.globalAlpha = clamp(z.o * 1.5, 0, 1) * vede; if (z.polo) { x.strokeStyle = '#e8c46a'; x.lineWidth = 3; x.beginPath(); x.arc(X, Y, 30, 0, 7); x.stroke(); } if (!n || X < 30) continue; x.fillStyle = '#e8c46a'; x.font = '650 38px Manrope, sans-serif'; const l = x.measureText(n).width, sin = lati[n] ? lati[n] < 0 : X + 40 + l > 1030; x.textAlign = sin ? 'right' : 'left'; x.fillText(n, X + (sin ? -1 : 1) * (z.polo ? 48 : 26), Y + (z.polo ? 48 : 12)); }
    // gli anni che scorrono all'indietro
    if (y && K.poi) { const k = dolce(y.t), n = Math.round((y.da + (y.a - y.da) * k) / 10) * 10; x.textAlign = 'center'; x.globalAlpha = dolce(y.t / 0.08) * (1 - dolce((y.t - 0.9) / 0.1)); x.shadowBlur = 30; x.fillStyle = '#e8c46a'; x.font = '700 150px Manrope, sans-serif'; x.fillText(n > 0 ? String(n) : `${Math.abs(n)} a.C.`, 540, 560); } x.restore();
  },
});

// Una spirale inclinata: si parte da come la vediamo da qui e ci si alza sopra il disco. punti = [secondo o parola, distanza, quanto ci si alza (0 = da qui, 1 = dall'alto), giro attorno al suo asse]
const spirale = (id, punti) => () => ({
  prepara: async (K) => {
    const a = K.app, M = a.find(id), g = a.deepfield.points.geometry, i = 4 * a.deepfield.index.get(id), asse = (q) => { const w = g.getAttribute(q); return [w.getX(i), w.getY(i), w.getZ(i)]; };
    const uno = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, per = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], sc = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const noi = uno(a.find('sun').dpos.map((x, c) => x - M.dpos[c])); let n = uno(per(asse('aE1'), asse('aE2'))); if (sc(n, noi) < 0) n = n.map((x) => -x);
    let y0 = null; K.piano(id, punti.map(([s, d, q, giro]) => { let v = uno(noi.map((x, c) => x * (1 - q) + n[c] * q)); const co = Math.cos(giro), si = Math.sin(giro), w = per(n, v), k = sc(n, v) * (1 - co); v = v.map((x, c) => x * co + w[c] * si + n[c] * k); const r = a.nav.anglesFor(v, M, M.viewDist); if (y0 != null) while (Math.abs(r.yaw - y0) > Math.PI) r.yaw += r.yaw > y0 ? -2 * Math.PI : 2 * Math.PI; y0 = r.yaw; return [Math.min(K.D, K.quando(s)), d, r.yaw, r.pitch]; }));
  },
});

// La supernova 1987A: la riga del tempo (0 = la stella prima, 0,11 = l'esplosione, 1 = oggi) scorre secondo le parole di Rigel. La distanza la sceglie l'app, che conosce la misura della nube giorno per giorno
const supernova = (tempo, camera) => () => ({
  prepara: async (K) => { const n = K.app.supernova; await n.prepara(K.app.R); const v = n.vista(), f = (P) => curva(P.map(([s, ...x]) => [Math.min(K.D, K.quando(s)), ...x])); K.u = f(tempo); K.c = f(camera); K.v = v; n.vai(tempo[0][1], K.app); K.app.step(1e-3); K.nav.jumpTo(K.app.find('sn1987a'), n.it.place.viewDist, v.yaw, v.pitch); },
  passo: (K, t) => { const n = K.app.supernova, [k, gy, gp] = K.c(t); n.vai(clamp(K.u(t)[0], 0, 1), K.app); n.tempo(K.app); K.nav.flight = K.nav.segui = null; K.nav.logDist = K.nav.logDistT = Math.log(n.it.place.viewDist * k); K.nav.yaw = K.v.yaw + gy; K.nav.pitch = clamp(K.v.pitch + gp, -1.5, 1.5); },
});

// Il cielo visto dalla Terra, con un corpo sempre al centro (un'eclissi). tempi = [secondo o parola, minuti dal momento `ora`]; vista = [secondo o parola, quanto è stretta (1 = come a occhio nudo), a che altezza sta il corpo sullo schermo (0 in cima, 1 in fondo)]
const cielo = ({ corpo = 'sun', ora, luogo, tempi, vista }) => () => ({
  prepara: (K) => { const a = K.app, f = (P) => curva(P.map(([s, ...x]) => [Math.min(K.D, K.quando(s)), ...x])); K.j0 = Date.parse(ora) / 864e5 + 2440587.5; K.m = f(tempi); K.v = f(vista); a.jd = K.j0 + K.m(0)[0] / 1440; a.step(1e-3); a.sky.enter(a.find('earth'), {}); a.sky.setPlace({ lat: luogo[0], lon: luogo[1], name: { it: 'x', en: 'x' }, tz: 'UTC' }, true); a.layers.constellations = false; a.playing = false; },
  passo: (K, t) => { const a = K.app, n = a.nav, [z, h] = K.v(t); a.jd = K.j0 + K.m(t)[0] / 1440; a.world.update(a.jd, 1); const { az, alt } = a.sky.lookAtDir(a.sky.dirOf(corpo), { jd: a.jd }), fov = n.fovBase * z; n.skyZoom = n.skyZoomT = z; a.sky.lookAt(az, alt - Math.atan((1 - 2 * h) * Math.tan(fov / 2))); },
});

// Dalla Stazione Spaziale, con la Terra davanti al Sole: un'alba, poi (dalla parola `taglio`) un tramonto. tempi = [secondo o parola, minuti dall'alba, o dal tramonto dopo il taglio];
// camera = [secondo o parola, distanza in raggi della Stazione, quanto sta più in alto di lei, giro]: a giro 0 la Stazione è fra noi e il Sole
const stazione = ({ ora, taglio, tempi, camera }) => () => {
  const v3 = (f) => [0, 1, 2].map(f), uno = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  return {
    prepara: (K) => {
      const a = K.app, iss = K.iss = a.find('iss'), terra = a.find('earth'), sole = a.find('sun'), parte = (P, da) => curva(P.filter(([s]) => (K.quando(s) >= K.T) === da).map(([s, ...x]) => [Math.min(K.D, K.quando(s)), ...x])); K.T = K.quando(taglio);
      K.posto = (jd) => { a.world.update(jd, a.mix); const su = v3((i) => iss.tpos[i] - terra.tpos[i]), r = Math.hypot(...su); return { su: uno(su), so: uno(v3((i) => sole.tpos[i] - iss.tpos[i])), r }; };
      const alto = (jd) => { const { su, so, r } = K.posto(jd); return Math.acos(-v3((i) => su[i] * so[i]).reduce((x, y) => x + y)) - Math.asin(6371 / r); }, cerca = (da, verso) => { let j = da; for (; !(alto(j) * verso < 0 && alto(j + 0.2 / 1440) * verso >= 0); j += 0.2 / 1440); let b = j + 0.2 / 1440; for (let i = 0; i < 20; i++) { const m = (j + b) / 2; if (alto(m) * verso < 0) j = m; else b = m; } return b; };
      const alba = cerca(Date.parse(ora) / 864e5 + 2440587.5, 1), sera = cerca(alba + 20 / 1440, -1), P = [false, true].map((d) => [parte(tempi, d), parte(camera, d)]); a.playing = false; K.dove = (t) => { const d = t >= K.T ? 1 : 0; return [(d ? sera : alba) + P[d][0](t)[0] / 1440, ...P[d][1](t)]; }; a.jd = K.dove(0)[0]; a.step(1e-3); K.raggio = iss.drad; K.nav.jumpTo(iss, K.raggio * 4);
    },
    passo: (K, t) => {      // su = in fuori dalla Terra, av = verso l'orizzonte opposto al Sole, la = di lato
      const n = K.nav, [jd, dist, sopra, giro] = K.dove(t); K.app.jd = jd; const { su, so } = K.posto(jd), k = su[0] * so[0] + su[1] * so[1] + su[2] * so[2], av = uno(v3((i) => k * su[i] - so[i])), la = [su[1] * av[2] - su[2] * av[1], su[2] * av[0] - su[0] * av[2], su[0] * av[1] - su[1] * av[0]], h = sopra - Math.asin(clamp(k, -1, 1)) * clamp(1 - Math.abs(giro) / 1.2, 0, 1);
      n.flight = null; n.yawV = n.pitchV = 0; n.logDist = n.logDistT = Math.log(K.raggio * dist); n._setFromWorldDir(v3((i) => (av[i] * Math.cos(giro) + la[i] * Math.sin(giro)) * Math.cos(h) + su[i] * Math.sin(h)), K.iss);
    },
    sopra: (K, x, t) => { const o = 1 - Math.abs(t - K.T) / 0.32; if (o > 0) { x.save(); x.fillStyle = `rgba(3,4,12,${dolce(o * 1.5)})`; x.fillRect(0, 0, 1080, 1920); x.restore(); } },
  };
};

// I nomi accanto ai corpi, scritti nel video. `oro` = { corpo: [parola, 0|1] }: da quella parola il nome diventa d'oro (1: compare solo allora)
const nomi = (ids, oro = {}) => (K, x, t) => {
  const [y0, y1] = K.fascia || [380, 1330];      // sotto il titolo e sopra i sottotitoli; in una copertina i sottotitoli non ci sono
  for (const id of new Set([...ids, ...Object.keys(oro)])) {
    const b = K.app.find(id), s = b && b.screen; if (!s || !s.front) continue; const o = oro[id], k = o ? dolce((t - K.quando(o[0])) / 0.5) : 0, a = o && o[1] ? k : Math.max(0.78, k), X = s.sx * 3, Y = s.sy * 3; if (a <= 0 || X < -80 || X > 1160 || Y < y0 || Y > y1) continue; const c = b.color || [1, 1, 1], so = K.app.find('sun').screen, vic = id === 'sun' || k > 0 ? 1 : dolce((Math.hypot(s.sx - so.sx, s.sy - so.sy) - 34) / 26); if (vic <= 0) continue;      // accanto al Sole i nomi si accavallano: spariscono
    x.save(); x.globalAlpha = a * vic * dolce((Y - y0) / 60) * dolce((y1 - Y) / 60); if (id !== 'sun') { x.fillStyle = `rgb(${c.map((v) => Math.round(120 + 135 * v)).join()})`; x.beginPath(); x.arc(X, Y, 8 + 4 * k, 0, 7); x.fill(); } x.font = `${k > 0.5 ? 700 : 550} ${Math.round((33 + 9 * k) * (K.corpo || 1))}px Manrope, sans-serif`; x.shadowColor = 'rgba(2,3,10,.9)'; x.shadowBlur = 14; x.fillStyle = k > 0.5 ? '#e8c46a' : '#f6f4ee'; x.fillText(b.name.it, X + 22, Y + 11); x.restore();
  }
};

export const REEL = [
  // ---------------------------------------------------------------- da vicino
  { id: 'ombra', rubrica: 'Da vicino', nota: 'M87*, simulazione', titolo: 'Questa è|l’ombra di un|buco nero', bagliore: 0.35, voci: ['ulnjzo5cvv', '28nt5ydfor3'], oro: ['6,5 miliardi di Soli', 'anello di fotoni,'],
    scena: () => ({ prepara: async (K) => { await K.app.buchi.prepara(K.app.R); for (const i of K.app.buchi.items) i.d = { ...i.d, cielo: { ...i.d.cielo, luce: i.d.cielo.luce * 3 } }; K.piano('m87bh', [[0, 0.92, 1.9, 0.15], ['ci starebbero', 1.22, 2.2, 0.17], ['La zona nera', 0.86, 2.45, 0.2], ['Attorno corre', 0.58, 2.75, 0.28], [K.D, 0.46, 3.0, 0.36]]); } }) },
  { id: 'anelli', rubrica: 'Da vicino', nota: 'Saturno', titolo: 'Quanto sono|spessi gli anelli|di Saturno?', titoloFine: 3.4, voci: [{ k: '1bz7mkup4o0', dopo: 0.7 }, '1hadj6no7xf'], coda: 1.4, oro: ['una decina di metri.', 'sottilissimi.'],
    scena: () => ({ prepara: async (K) => { K.data(2017, 9, 15); const L = K.luce('saturn', 1, 0.55, 0.42); K.piano('saturn', [[0, 1.25, L.yaw, 0.46], ['ma in', 1.05, L.yaw + 0.22, 0.34], ['una decina', 0.92, L.yaw + 0.4, 0.09], ['sottilissimi.', 0.86, L.yaw + 0.56, 0.0], [K.D, 0.84, L.yaw + 0.66, -0.012]]); } }) },
  { id: 'albe', lampi: [20.3], rubrica: 'Da vicino', nota: 'Stazione Spaziale', titolo: 'Qui il Sole|sorge sedici volte|al giorno', voci: ['1nkpl3h3u32'], oro: ['sedici albe', 'Sardegna compresa.'], livelli: {},
    scena: stazione({ ora: '2027-03-27T17:20:00Z', taglio: 'A occhio nudo', tempi: [[0, -0.05], [3.6, 0.06], [5.5, 0.32], ['L’orbita è', 1.3], ['giro dopo giro,', 6], [20, 12.5], ['A occhio nudo', -8], ['che attraversa', -2.6], ['o prima', -0.35], [1e3, 0.6]], camera: [[0, 4.8, 0.1, 0], [5.5, 4.6, 0.12, 0.03], ['L’orbita è', 4.7, 0.2, 0.2], ['giro dopo giro,', 4.6, 0.5, 1.1], [20, 4.4, 0.62, 2], ['A occhio nudo', 4.8, 0.3, -0.5], ['che attraversa', 4.6, 0.16, -0.12], ['o prima', 4.7, 0.1, 0], [1e3, 5, 0.09, 0.04]] }) },
  { id: 'nurra', rubrica: 'Da vicino', nota: 'stella di neutroni, simulazione', titolo: 'Una stella larga|da Sassari|ad Alghero', voci: ['coorunemig'], oro: ['da Sassari ad Alghero.', '450000 Terre'],
    scena: () => ({ prepara: async (K) => { await K.app.neutroni.prepara?.(K.app.R); K.piano('j0030', [[0, 0.8, 0.4, 0.22], [K.D * 0.55, 0.62, 1.1, 0.12], [K.D, 0.95, 1.7, 0.3]]); } }) },
  { id: 'betelgeuse', rubrica: 'Da vicino', nota: 'Betelgeuse', titolo: 'Un giorno|questa stella|esploderà', voci: ['269brq26o5q', 'fd8yjqwbrd'], coda: 1.2, oro: ['come la Luna piena.'],
    scena: () => ({ prepara: async (K) => K.piano('s:25821', [[0, 0.75, 0.2, 0.1], ['arriverebbe', 0.24, 0.6, 0.17], ['Un giorno', 0.19, 0.75, 0.18], [K.D, 0.21, 1, 0.2]]) }) },
  { id: 'andromeda', rubrica: 'Da vicino', nota: 'Andromeda', titolo: 'Questa luce|è partita prima|di noi', voci: ['18gcybitqb7', '2bcibp21a6k'], coda: 1.2, oro: ['due milioni e mezzo di anni fa.'],
    scena: spirale('m31', [[0, 0.74, 0, 0], [5, 0.58, 0.06, 0.05], [1e3, 0.43, 0.42, 0.5]]) },
  // ---------------------------------------------------------------- com'era
  { id: 'altare', velo: 0.62, rubrica: 'Com’era', nota: 'Monte d’Accoddi, Sardegna', titolo: 'Per secoli|sembrò solo|una collina', titoloFine: 4, voci: [{ k: 'gsr6zipiio', dopo: 1.1 }, '21n0z34l6b5'], coda: 1.4, oro: ['Quasi cinquemila anni fa', 'una collina.'],
    scena: altare({ epoca: 'oggi', camera: [[0, 0.92, -0.5, 0.02], ['Quasi', 0.8, -0.12, 0.1], ['trentasette', 0.8, 0.06, 0.14], [1e3, 0.92, 0.5, 0.22]], poi: ['Quasi cinquemila', 'grande'] }) },
  { id: 'croce', grado: 'brightness(1.7) contrast(1.04)', rubrica: 'Com’era', nota: 'Monte d’Accoddi, 2800 a.C.', titolo: 'La Croce del Sud|si vedeva|dalla Sardegna', titoloFine: 3.8, inizio: 1.2, voci: ['10sakpvhzfd'], coda: 1.4, oro: ['la Croce del Sud', 'non sorge più.'],
    scena: altare({ epoca: 'grande', momento: 'croce', camera: [[0, 1.12, -0.16, 0.1], ['la Croce', 0.86, 0, -0.01], ['oggi dalla', 0.8, 0.03, -0.02], [1e3, 0.95, 0.1, 0.06]] }) },
  { id: 'polare', grado: 'brightness(1.6) contrast(1.04)', rubrica: 'Com’era', nota: 'Monte d’Accoddi, 2800 a.C.', titolo: 'La Stella Polare|un tempo era|un’altra', titoloFine: 3.3, inizio: 1.2, voci: ['y3x9uz39jc'], coda: 1.4, oro: ['Thuban,', 'le gira attorno.'],
    scena: altare({ epoca: 'grande', momento: 'polo', scorri: 0.32, nomi: 3.6, lati: { Polare: -1 }, camera: [[0, 0.98, 0.1, -0.06], [1e3, 1.08, -0.06, 0.04]] }) },
  { id: 'polvere', rubrica: 'Com’era', nota: 'Nebulosa di Orione', titolo: 'Di che cosa|sei fatto?', voci: [{ k: '1hivc0j241e', dopo: 0.7 }, '149veeqyq2i'], coda: 1.4, oro: ['Il calcio delle tue ossa,', 'il ferro del tuo sangue:'],
    scena: () => ({ prepara: async (K) => K.piano('m42', [[0, 0.98, 0, 0.05], [K.D, 0.44, 0.5, 0.16]]) }) },
  { id: 'luna', rubrica: 'Com’era', nota: '4,5 miliardi di anni fa', titolo: 'La Luna è nata|da uno scontro', voci: ['qn958za8kl', '1pnsm4gwyys', '2g77vwiidhg'], oro: ['Theia,', 'riempiva il cielo;'],
    scena: () => { let S; return { prepara: async (K) => { const m = await import('/kosmico/js/origin.js'); S = K.S = new m.OriginScene(); const s = m.STAGES.find((q) => q.id === 'moon'), i = m.STAGES.indexOf(s); K.u0 = i ? m.STAGES[i - 1].u1 : 0; K.u1 = s.u1; K.tela = document.createElement('canvas'); K.tela.width = 1080; K.tela.height = 1920; }, disegna: (K, t) => {      // si guarda da vicino finché c'è lo scontro, poi ci si allontana con la Luna
      const c = K.tela.getContext('2d'), z = 1.5 - 0.5 * dolce((t - K.quando('si raccolse') + 2) / 9); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#05060b'; c.fillRect(0, 0, 1080, 1920); c.setTransform(3 * z, 0, 0, 3 * z, 540 * (1 - z), 990 * (1 - z)); S.draw(c, 360, 640, K.u0 + (K.u1 - K.u0) * clamp(0.12 + 0.88 * t / K.D, 0, 0.999), t); return K.tela; } }; } },
  // ---------------------------------------------------------------- da dove viene
  { id: 'disastro', lampi: [4.67], rubrica: 'Da dove viene', nota: 'supernova 1987A', titolo: 'Che cosa|vuol dire|«disastro»?', titoloFine: 3.0, voci: ['16hl7sfjrqd'], oro: ['cattiva stella:'], grandi: [{ a: 'il prefisso', fino: 'è la stella.', testo: 'dis + astro', sotto: 'storto · stella', y: 540 }],
    scena: supernova([[0, 0.03], ['una cattiva', 0.085], ['stella:', 0.118], ['il prefisso', 0.2], ['La parola,', 0.34], ['Porta in', 0.6], [1e3, 0.93]], [[0, 1, 0, 0], ['La parola,', 1.05, 0.25, 0.05], [1e3, 0.95, 0.6, 0.12]]) },
  { id: 'terra', rubrica: 'Da dove viene', nota: 'il nome della Terra', titolo: 'Che cosa|vuol dire|«Terra»?', titoloFine: 3.0, voci: ['2dvuom1b05y'], oro: ['l’asciutto:'], grandi: [{ a: 'la parte asciutta,', fino: 'al mare:', testo: 'tersa', sotto: 'la parte asciutta', y: 520 }, { a: 'inglese thirst,', fino: 'sete.', testo: 'thirst', sotto: 'sete', y: 520 }],
    scena: () => ({ prepara: async (K) => { K.data(2026, 6, 21, 11); K.app.speed = 900; const L = K.luce('earth', 1, 0.5, 0.3); K.piano('earth', [[0, 1.0, L.yaw, 0.36], [K.D * 0.6, 0.78, L.yaw + 0.3, 0.12], [K.D, 1.05, L.yaw + 0.55, -0.1]]); } }) },
  { id: 'corona', rubrica: 'Da dove viene', nota: 'eclissi del 2 agosto 2027, simulazione', titolo: 'Perché|si chiama|«corona»?', titoloFine: 3.2, voci: [{ k: '1vh9tggvycb', testo: 'In latino corona era la ghirlanda o la corona da portare in testa; viene dal greco koróne, che indicava qualcosa di ricurvo, come la punta di un arco o il becco della cornacchia. La corona del Sole, visibile a occhio nudo solo durante le eclissi totali, sembra davvero una ghirlanda di luce. Dalla stessa parola vengono l’inglese crown e il nome dei coronavirus, con le punte a raggiera.' }], coda: 1.6, oro: ['la ghirlanda', 'una ghirlanda di luce.'], grandi: [{ a: 'visibile a occhio', fino: 'eclissi totali,', testo: '2 agosto 2027', sotto: 'la prossima eclissi totale di Sole', y: 500 }],
    scena: cielo({ ora: '2027-08-02T10:03:55Z', luogo: [25.5, 33.2], tempi: [[0, 2.6], ['o la corona', -0.5], ['viene dal greco', -25], ['qualcosa di ricurvo', -19], ['come la punta', -9], ['La corona del', -0.12], ['Dalla stessa', 4.4], ['a raggiera.', 6.55], [1e3, 7.6]], vista: [[0, 0.05, 0.545], ['viene dal greco', 0.055, 0.47], ['La corona del', 0.047, 0.46], [1e3, 0.036, 0.46]] }) },
  { id: 'pianeta', rubrica: 'Da dove viene', nota: 'la parola «pianeta»', titolo: 'Che cosa|vuol dire|«pianeta»?', titoloFine: 'gli antichi', voci: [{ k: '1rvsfb1xlyj', prima: 1.2 }], oro: ['Vagabondo:', 'nel 1543', 'una stella.'], livelli: { orbits: true, belts: false },
    scena: () => ({ prepara: async (K) => { K.data(1543, 5, 24); K.app.speed = 86400 * 9; K.app.exposure = 4.6; K.piano('sun', [[0, 5.2e8, 0.2, 1.05], ['La Terra', 6.2e8, 0.42, 0.95], ['nel 1543', 9e8, 0.7, 0.9], [1e3, 2.2e9, 1.0, 1.1]].map((p) => [Math.min(K.D, K.quando(p[0])), ...p.slice(1)]), { assoluta: true }); }, sopra: nomi(['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn'], { earth: ['La Terra', 0], sun: ['nel 1543', 1] }) }) },
  { id: 'galassia', bagliore: 0.6, rubrica: 'Da dove viene', nota: 'la Via Lattea', titolo: 'Perché|si chiama|«galassia»?', titoloFine: 2.9, voci: ['26ofrcc7m26', { k: '187630ouk07', prima: 0.2, testo: 'Da gála, gálaktos, latte: galaxías kýklos, il cerchio di latte. Il mito raccontava che Ermes avesse attaccato il piccolo Eracle al seno di Era addormentata, e che il latte, sprizzato quando la dea si svegliò, avesse disegnato la striscia nel cielo. I latini la chiamarono via lactea. Per secoli galassia indicò solo lei; il nome passò alle altre quando si scoprì che esistevano.' }], oro: ['latte.', 'via lactea.'],
    scena: () => ({ prepara: async (K) => K.piano('milkyway', [[0, 0.62, 0.2, 0.7], [K.D * 0.5, 0.8, 0.7, 1.0], [K.D, 1.05, 1.2, 1.25]]) }) },
];
