// «Come è nato l'universo»: un racconto unico, in orizzontale, per il canale YouTube. Un capitolo per copione: l'apertura, che fa anche da trailer (`origini-trailer`),
// e, in verticale, da trailer per Instagram, Facebook e gli Short (`origini-verticale`: stessa voce e stessa musica, inquadrature e scritte rifatte per lo schermo alto); e «Il racconto che regge» (`origini-2`), con il film del Big Bang dell'app.
// La voce è registrata apposta e non sta nell'app: tools/kosmico/reel/voce/ (i file e i testi). Testo del racconto, voce e riprese: docs/kosmico-documentario.md; il trailer: docs/kosmico-youtube.md
// Un capitolo può mettere in fila più riprese con una dissolvenza incrociata: quelle a Monte d'Accoddi (ognuna dice dov'è la camera, dove guarda e che ora è, secondo per secondo)
// e poi il volo nello spazio, che è lo stesso del film (`linea` in lunghi.mjs).
import { linea, Largo, BORDO, quanto, luce } from './lunghi.mjs';
import { curva } from './regia.mjs';
import { Testi, W, H, lunga, scrivi } from './testi.mjs';
import { diverso } from './diverso.mjs';
import { prima } from './prima.mjs';
import { sempre } from './sempre.mjs';
import { finali } from './finali.mjs';
import { noi } from './noi.mjs';
import { minuto } from './noi/orologio.mjs';
const ORO = '#e8c46a', BIANCO = '#f6f4ee', NERO = '#03040a', DEG = Math.PI / 180, AU = 1.495978707e8;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
// si cammina a passo uguale e ci si ferma piano: fino a `c` la velocità è costante, poi cala fino a zero senza scatti
const arriva = (u, c = 0.7) => { u = clamp(u, 0, 1); const v = 2 / (1 + c); return u < c ? v * u : 1 - v / (2 * (1 - c)) * (1 - u) ** 2; };
// da dove si è (p) a che cosa si guarda (g): giro e alzo come li vuole l'altare (0 = nord, +x = est)
const verso = (p, g) => { const dx = g[0] - p[0], dy = g[1] - p[1], dz = g[2] - p[2]; return [Math.atan2(dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))]; };
const giro = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// un momento: un secondo, una parola di Rigel (quando comincia a dirla; con «>» davanti, quando ha finito), oppure [momento, secondi in più o in meno]
const momento = (quando) => (z) => { const [s, piu = 0] = Array.isArray(z) ? z : [z]; return (typeof s === 'string' && s[0] === '>' ? quando(s.slice(1), 1) : quando(s)) + piu; };

// ------------------------------------------------------------------------------------------- le riprese
// riprese: [{ da, a, stato(u, K) }]: `da` e `a` sono momenti (vedi sopra); u va da 0 a 1 dentro la ripresa.
// Lo stato: { p: dove sta la camera, a e b: giro e alzo, fov, ora, st: stagione, scia: ore di scia dietro le stelle, corre: le nuvole corrono }.
// Una ripresa comincia prima che la precedente finisca: in quel tratto si disegnano tutte e due e si sfumano. `parte`: da quando si vede lo spazio; l'ultima ripresa dell'altare finisce `sf` secondi dopo.
// Ogni stato dipende solo dal secondo: così i pezzi girati in parallelo combaciano.
// `soloNoi`: oltre una certa distanza l'app disegna anche gli altri universi dell'ipotesi; dove non c'entrano si spengono. `basso`: { fino, forza } = finché è giorno l'immagine si scurisce verso il fondo, dove in verticale stanno i sottotitoli (sulle pietre al sole non si leggevano)
const racconto = ({ epoca = 'grande', riprese, parte, sf = 2, spazio, buio = 2.4, soloNoi = false, basso = null }) => (K0) => {
  const f = momento(K0.quando), tempi = (P) => P.map(([s, ...v]) => [f(s), ...v]), L = linea({ ...spazio, rotta: tempi(spazio.rotta), giri: tempi(spazio.giri), sposta: tempi(spazio.sposta), orbite: tempi(spazio.orbite) })(); let R, T0, T1, tela, x;
  const altare = (K, st, dt) => {
    const a = K.app, al = a.altare, s = al.s; if (!al._sotto) al.monta(); al.attivo = true;
    al.v = { tipo: 'guarda', p: st.p, a: st.a, b: st.b, fov: st.fov, z: 1, vy: 0, vp: 0 }; al.volo = al.tm = al.annoV = null; al.corre = false; al.quieto = 0; al.m = st.scia ? K.mScia : K.mFermo; al.scia0 = st.scia || 0; s.corre = !!st.corre;
    al._ora(st.ora, st.st ?? 35); s.u.uScia.value = (st.scia || 0) * 15 * DEG; a.step(dt);      // la scia si scrive ogni volta: nella dissolvenza le due riprese si alternano, e una non deve prendere quella dell'altra
  };
  const cielo = (K, dt) => { const al = K.app.altare; if (al._sotto) al.smonta(); al.attivo = false; K.app.step(dt); };
  return {
    corsa: (K, t) => (t > T1 ? L.corsa(K, t) : 0),
    prepara: async (K) => {
      const a = K.app, al = a.altare; await L.prepara(K);
      T0 = f(parte); T1 = T0 + sf; R = riprese.map((r) => ({ ...r, da: f(r.da), a: r.a === undefined ? T1 : f(r.a) })); K.parte = T0; tela = Object.assign(document.createElement('canvas'), { width: W, height: H }); x = tela.getContext('2d', { alpha: false });
      if (K.soloTesti) return;      // nel montaggio servono solo le scritte: l'altare non si apre nemmeno
      if (soloNoi) { const c = a.cosmos, agg = c.update.bind(c); c.update = (...z) => { const v = agg(...z); if (c.bub) c.bub.visible = false; return v; }; }
      a.paused = false; al.cfg.voce = false; await al.apri([epoca, 'lattea']); for (let i = 0; i < 400 && !al.pronto; i++) await new Promise((y) => setTimeout(y, 100)); a.paused = true; clearTimeout(al._td); a.rigel.stop();
      al._occupato = true; al.solo = true; al._misura(true); al.volo = null; al.s.stati[epoca].cresci = 1; const M = al.da.MOMENTI[epoca]; K.mFermo = M.find((m) => m.id === 'lattea'); K.mScia = M.find((m) => m.id === 'polo'); K.salita = al._cammino(epoca); document.getElementById('app').style.visibility = 'hidden';
    },
    disegna: (K, t, dt) => {
      const a = K.app; if (K.soloTesti) { if (t >= T0) a.step(dt); return a.R.canvas; }
      if (K.copertina && K.copertina.stato) { altare(K, K.copertina.stato, dt); return a.R.canvas; }      // la copertina ha la sua posa: una ripresa ferma, pensata per starci col titolo accanto
      const V = R.filter((r) => t >= r.da && t <= r.a), fuori = t >= T0; if (!V.length || (V.length === 1 && !fuori)) { if (V.length) altare(K, V[0].stato(clamp((t - V[0].da) / (V[0].a - V[0].da), 0, 1), K), dt); else cielo(K, dt); return a.R.canvas; }
      // due riprese insieme: quella che arriva sta sopra, e si scopre piano
      x.globalAlpha = 1; let prima = true; for (let i = 0; i < V.length; i++) { const r = V[i], w = i ? dolce((t - r.da) / (V[i - 1].a - r.da)) : 1; altare(K, r.stato(clamp((t - r.da) / (r.a - r.da), 0, 1), K), prima ? dt : 1e-4); prima = false; x.globalAlpha = w; x.drawImage(a.R.canvas, 0, 0, W, H); }
      if (fuori) { cielo(K, dt); x.globalAlpha = dolce((t - T0) / sf); x.drawImage(a.R.canvas, 0, 0, W, H); } x.globalAlpha = 1; return tela;
    },
    // si esce dal buio; in fondo al capitolo di prova ci si torna (lo fanno le scritte, che stanno sopra a tutto)
    sopra: (K, c, t) => {
      if (K.copertina) return;
      const o = basso ? basso.forza * (1 - dolce((t - f(basso.fino)) / 1.6)) : 0; if (o > 0) { const y0 = H * 0.54, g = c.createLinearGradient(0, y0, 0, H * 0.75); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(3,4,10,${(o * dolce(i / 8)).toFixed(4)})`); c.save(); c.fillStyle = g; c.fillRect(0, y0, W, H - y0); c.restore(); }
      const b = 1 - dolce(t / buio); if (b <= 0) return; c.save(); c.globalAlpha = b; c.fillStyle = NERO; c.fillRect(0, 0, W, H); c.restore();
    },
  };
};

// ------------------------------------------------------------------------------------------- il film del Big Bang, guidato dalla voce
// Le immagini sono quelle di «Come è nato l'universo» dentro l'app (kosmico/js/inizio*.js): la nebbia, la prima luce, la rete delle galassie, le particelle, l'inflazione.
// Nell'app il film ha tredici capitoli, dall'istante zero a oggi. Qui si dice a che punto del film si è in ogni momento, e la voce lo manda avanti e indietro.
// `film`: [momento, posizione, stacco]. La posizione è «capitolo + quanta parte»: 0 Prima di tutto · 1 L'inflazione · 2 L'energia diventa materia · 3 Il brodo di quark · 4 Protoni e neutroni · 5 I primi nuclei
// · 6 La nebbia che suona · 7 La prima luce · 8 L'età oscura · 9 Le prime stelle · 10 Le galassie · 11 Il Sole · 12 Oggi (13 è adesso). Fra un momento e l'altro si scorre, come con la manopola di una moviola;
// con `stacco` (secondi) si salta da un punto all'altro in dissolvenza (0: di colpo, da usare dove un lampo o una fotografia coprono il salto).
// `per`: valori del film moltiplicati ({ onde: [[momento, quanto], …] }); `metti`: valori messi al posto di quelli del film. `bianco`: [[momento, forza], …] = i lampi, un velo chiaro steso sul fotogramma finito (`lampo` e `vampa`, più sotto); quello dell'app è spento: nel film dura un attimo, e scorrendo in fretta sarebbe un solo fotogramma bianco.
// `vista`: dove si guarda (fy giro, fp alzo, fz zoom). `buio`: [da, a] = quando si esce dal nero dell'inizio. `foto`: { file, da, a, entra, esce, taglio: [[x, y, largo] all'inizio, [x, y, largo] alla fine] } = una fotografia sopra le immagini, che si avvicina piano.
// Ogni fotogramma dipende solo dal suo secondo: la strada della camera e il moto delle particelle, che nell'app si sommano passo dopo passo, qui si calcolano prima. Così i pezzi girati in parallelo combaciano.
const FPS = 30, gira3 = (y, p) => { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(p), d = Math.sin(p); return [a, 0, b, -b * d, c, a * d, -b * c, -d, a * c]; };      // come in inizio.js: destra, su, indietro
const pista = (P) => { const S = [...P].sort((a, b) => a[0] - b[0]), g = curva(S), t0 = S[0][0], t1 = S[S.length - 1][0]; return (t) => g(clamp(t, t0, t1))[0]; };      // liscia fra i punti, ferma prima e dopo
const nascita = ({ film, per = {}, metti = {}, vista = {}, fermo = [], strati = 1, foto = null, buio = [0, 2.2], bianco = [] }) => (K0) => {
  const f = momento(K0.quando), piste = (O) => Object.fromEntries(Object.entries(O).map(([k, P]) => [k, pista(P.map(([m, v]) => [f(m), v]))]));
  const Z = []; for (const [m, p, st] of film) { const t = f(m); if (st !== undefined || !Z.length) Z.push({ t, st: st || 0, P: [] }); Z[Z.length - 1].P.push([t, p]); } for (const z of Z) z.p = pista(z.P);
  const PER = piste(per), METTI = piste({ lampo: [[0, 0]], ogg: [[0, 0]], ...metti }), VISTA = piste({ fy: [[0, 0.4], [K0.D, 0.4 + 0.012 * K0.D]], fp: [[0, 0.06]], fz: [[0, 1]], lente: [[0, 0]], ...vista }), VELO = pista([[0, 0], ...bianco].map(([m, v]) => [f(m), v])), F0 = foto ? f(foto.da) : 0, F1 = foto ? f(foto.a) : 0;
  let da, m, tela, x, tela2, y, img, via, fase, giro, N;
  const tinge = (s) => s.neb >= 0.01 || s.cmb * s.cmbr > 0.01, dirada = (a, b, w) => Math.exp(lerp(Math.log(a + 0.004), Math.log(b + 0.004), w)) - 0.004;      // come nell'app: la nebbia che se ne va tiene il suo colore, e si dirada a rapporti uguali
  const legami = (a, b) => (b.part < 0.01 ? [a, { ...b, legq: a.legq, legn: a.legn }] : a.part < 0.01 ? [{ ...a, legq: b.legq, legn: b.legn }, b] : [a, b]);      // e le particelle appaiono e svaniscono come sono, già legate o ancora sciolte: a metà dissolvenza non si montano
  const alFilm = (p) => { const i = clamp(Math.floor(p), 0, m.cap.length - 1), c = m.cap[i], q = m.stato(c.t0 + clamp(p - i, 0, 0.9995) * c.d); return { s: q.s, eta: q.eta, i, u: clamp(p - i, 0, 1) }; };
  const pezzo = (t) => { let j = 0; while (j < Z.length - 1 && t >= Z[j + 1].t - Z[j + 1].st / 2) j++; return j; }, avanti = (t) => { const j = pezzo(t); return Z[j].p(t + 0.06) >= Z[j].p(t - 0.06); };
  const grezzo = (t) => {
    const j = pezzo(t); let q = alFilm(Z[j].p(t));
    if (j && Z[j].st > 0 && t < Z[j].t + Z[j].st / 2) {      // attorno a uno stacco: un po' del pezzo che finisce, un po' di quello che comincia
      const w = dolce((t - Z[j].t) / Z[j].st + 0.5), A = alFilm(Z[j - 1].p(t)), s = { ...q.s }, [a, b] = legami(A.s, q.s); for (const n in s) if (n !== 'T') s[n] = (n === 'neb' ? dirada : lerp)(a[n], b[n], w);
      s.T = tinge(A.s) && tinge(q.s) ? Math.exp(lerp(Math.log(A.s.T), Math.log(q.s.T), w)) : tinge(A.s) ? A.s.T : q.s.T; q = { s, eta: Math.exp(lerp(Math.log(A.eta), Math.log(q.eta), w)), i: w < 0.5 ? A.i : q.i, u: w < 0.5 ? A.u : q.u };
    }
    return q;
  };
  // Quando il film scorre in fretta (tre capitoli al secondo, nei riavvolgimenti) i passaggi fra un capitolo e l'altro, che nell'app durano quasi due secondi, durerebbero un fotogramma: sarebbero scatti.
  // Perciò ogni valore è la media di sei decimi di secondo, un campione per fotogramma (con sette campioni soltanto, a ogni stacco la media saliva a gradini di tre fotogrammi).
  // Dove il film va piano non cambia niente; dove corre, le immagini si sciolgono una nell'altra.
  const MEDIA = Array.from({ length: 19 }, (_, i) => [(i - 9) / FPS, 1 + Math.cos(Math.PI * (i - 9) / 10)]);
  // Il bordo della nebbia (`muro`) si allontana o ci viene incontro; quando arriva a noi (1) l'app lo ferma lì, di colpo: la nebbia correva e, un fotogramma dopo, stava ferma. Qui ci arriva rallentando, e riparte piano
  const bordo = (z) => { const u = z - 1, w = 0.8; return u <= -w || u >= w ? z : 1 + (u + w) ** 2 / (4 * w); };
  const stato = (t) => {
    const q = grezzo(t), s = {}; let tot = 0, neb = 0, T = 0, wT = 0, wP = 0, lq = 0, ln = 0; for (const n in q.s) s[n] = 0;
    for (const [d, w] of MEDIA) { const a = grezzo(t + d).s; tot += w; for (const n in s) if (n !== 'T' && n !== 'neb') s[n] += w * a[n]; neb += w * Math.log(a.neb + 0.004); if (tinge(a)) { T += w * Math.log(a.T); wT += w; } wP += w * a.part; lq += w * a.part * a.legq; ln += w * a.part * a.legn; }
    for (const n in s) s[n] /= tot; s.neb = Math.max(0, Math.exp(neb / tot) - 0.004); s.T = wT ? Math.exp(T / wT) : q.s.T; if (wP > 1e-3) { s.legq = lq / wP; s.legn = ln / wP; }      // quanto sono legate lo dicono i fotogrammi in cui si vedono
    s.muro = bordo(s.muro); for (const k in PER) s[k] *= PER[k](t); for (const k in METTI) s[k] = METTI[k](t); return { s, eta: q.eta, i: q.i, u: q.u };
  };
  // `lente`: di quante volte si è raddoppiato l'ingrandimento (uno zoom vero: l'immagine cresce dal centro, e resta la stessa). `fermo`: i tratti in cui la camera smette di girare, perché a forte ingrandimento anche un giro lento farebbe scappare tutto di lato.
  // `strati`: dopo tre raddoppi in una trama non resta più niente da vedere; perciò ogni due raddoppi e mezzo ne affiora un'altra, fine, che prende il suo posto (fino a `strati` trame). Ogni trama resta rigida: cresce soltanto.
  // Ingrandita, una trama mostra la grana con cui l'app la disegna (un retino fisso sullo schermo, che di solito si perde nei dettagli): la si scioglie con una sfocatura leggera, che cresce con l'ingrandimento
  const I3 = (z) => { z = clamp(z, 0, 1); return z * z * z * (1 - z / 2); }, FERMO = fermo.map(([a, b]) => [f(a), f(b)]), persi = (t) => FERMO.reduce((n, [A, B]) => n + 2 * I3((t - A) / 2 + 1) + clamp(t, A, B) - A + 2 * (clamp((t - B) / 2, 0, 1) - I3((t - B) / 2)), 0);
  const guarda = (t) => ({ fy: VISTA.fy(t) - 0.012 * persi(t), fp: VISTA.fp(t), fz: VISTA.fz(t), L: VISTA.lente(t) }), PASSO = 2.5, SFUMA = 1.5, tab = (A, t, n = 1, k = 0) => { const z = clamp(t * FPS, 0, N - 1.001), i = Math.floor(z); return lerp(A[n * i + k], A[n * (i + 1) + k], z - i); };
  const strada = () => {
    N = Math.ceil(K0.D * FPS) + 2; via = new Float64Array(3 * N); fase = new Float64Array(N); giro = new Float64Array(N); let c = [0.31, 0.44, 0.52], fa = 0, gi = 0;
    for (let i = 0; i < N; i++) { via.set(c, 3 * i); fase[i] = fa; giro[i] = gi; const t = i / FPS, s = stato(t).s, v = guarda(t), R = gira3(v.fy, v.fp), k = s.vel / FPS / Math.max(s.S, 0.25); c = [c[0] - R[6] * k, c[1] - R[7] * k, c[2] - R[8] * k]; fa += 0.05 * s.pvel / FPS; gi += Math.min(2, s.pvel) / FPS; }
  };
  return {
    senzaRincorsa: true,      // verificato con due fogli di provini girati in ordine opposto: gli stessi secondi danno gli stessi fotogrammi
    prepara: async (K) => {
      const a = K.app, ini = a.inizio; await ini._moduli(); da = ini.da; m = da.montaggio(da.teoria('bigbang').film); strada(); if (K.soloTesti) return;      // nel montaggio servono solo i numeri del contatore: il film non si apre nemmeno
      tela = Object.assign(document.createElement('canvas'), { width: W, height: H }); x = tela.getContext('2d', { alpha: false }); tela2 = Object.assign(document.createElement('canvas'), { width: W, height: H }); y = tela2.getContext('2d', { alpha: false }); if (foto) { img = new Image(); img.src = foto.file; await img.decode(); }
      a.paused = false; await ini.apri('bigbang', false); for (let i = 0; i < 300 && !(ini.attivo && ini.s); i++) await new Promise((y) => setTimeout(y, 100)); if (!ini.attivo) throw new Error('il film del Big Bang non si apre');
      await ini.pronto; if (ini.povera) throw new Error('la rete delle galassie o la mappa della prima luce non si sono caricate'); a.paused = true; ini.ripresa = true; a.rigel.stop();
      // nella mappa della prima luce le zone più fredde sono tagliate di netto, tutte a zero: nell'azzurro non si nota, nel color brace erano chiazze marroni piatte col bordo duro. Qui il fondo della scala sale piano, e si perdono nel resto
      { const q = ini.s.F.children[0].material, c = 'uCaldo * (0.45 + 1.1 * x)'; if (!q.fragmentShader.includes(c)) throw new Error('la mappa della prima luce è cambiata nell\'app'); q.fragmentShader = q.fragmentShader.replace(c, 'uCaldo * (0.45 + 0.55 * (x + 0.16 + sqrt((x - 0.16) * (x - 0.16) + 0.004)))'); q.needsUpdate = true; }
      ini.root.style.display = 'none'; document.getElementById('app').style.visibility = 'hidden';
    },
    disegna: (K, t, dt) => {
      const a = K.app, q = stato(t), e = q.eta; K.nascita = { eta: da.scriviEta(e), gradi: e >= 1e-32 ? da.scriviT(da.storia(e).T).replace(/^(\d{3} gradi)$/, '$1 sopra lo zero assoluto') : '', raddoppi: q.i === 1 && avanti(t) && q.u >= 1 / 170 ? Math.round(85 * q.u) : null, p: q.i + q.u }; if (K.soloTesti) return a.R.canvas;
      const R = a.R, s = a.inizio.s, c = [0, 1, 2].map((k) => tab(via, t, 3, k)), st = { ...q.s, vel: 0 };
      const posa = (v, L, piu) => {
        const py = 2 ** L / Math.tan(0.475 * v.fz), px = py * R.cssH / R.cssW; s.via = c; s.cam = c.map((z) => ((z % 1) + 1) % 1); s.fase = tab(fase, t) - dt * 0.05 * st.pvel; s.giro = tab(giro, t) - dt * Math.min(2, st.pvel); s.u.uT.value = (((t - dt) % 3600) + 3600) % 3600; s.scultura.luce = 0;
        s.passo(piu ? { ...st, zoom: st.zoom + piu } : st, { R: gira3(v.fy, v.fp), Ro: gira3(v.fy * 1.2 + t * 0.06, -0.52 - v.fp * 0.6), P: [px, py], h: R.cssH * R.pix, dt, q: 2, max: R.maxPointHW, alto: 0.12, calmo: false, gl: R.gl }); R.render(0);
      };
      const ripresa = (tt) => {      // una posa: la trama che si vede e, se sta affiorando, quella dopo
        const v = guarda(tt), i = clamp(Math.floor(v.L / PASSO), 0, strati - 1), L0 = v.L - PASSO * i, w = i + 1 < strati ? dolce((L0 - PASSO) / SFUMA + 1) : 0, z = W / R.canvas.width * clamp(0.7 * 2 ** L0 - 0.7, 0, 3.5);
        posa(v, L0, 4 * i); if (w <= 0 && z < 0.3) return R.canvas;
        y.globalAlpha = 1; y.filter = z < 0.3 ? 'none' : `blur(${z.toFixed(2)}px)`; y.drawImage(R.canvas, 0, 0, W, H); y.filter = 'none'; if (w > 0) { posa(v, L0 - PASSO, 4 * (i + 1)); y.globalAlpha = w; y.drawImage(R.canvas, 0, 0, W, H); y.globalAlpha = 1; } return tela2;
      };
      // quando la lente corre, il fotogramma è la media di più pose prese lungo il suo trentesimo di secondo: la scia che lascerebbe una cinepresa. Senza, le linee sottili ai bordi salterebbero di decine di pixel da un fotogramma all'altro
      const pose = clamp(Math.ceil(Math.abs(VISTA.lente(t + 0.5 / FPS) - VISTA.lente(t - 0.5 / FPS)) * 110), 1, 12); let base; x.filter = 'none';
      if (pose > 1) { for (let j = 0; j < pose; j++) { const b = ripresa(t + ((j + 0.5) / pose - 0.5) / FPS); x.globalAlpha = 1 / (j + 1); x.drawImage(b, 0, 0, W, H); } x.globalAlpha = 1; base = tela; } else base = ripresa(t);
      // la luce dei lampi: un velo chiaro steso sul fotogramma finito. Il lampo dell'app qui non serve: l'app mette un alone attorno alle luci forti, con una soglia netta, e quando un lampo che riempie lo schermo scende sotto la soglia
      // l'alone sparisce dappertutto nello stesso fotogramma (la luce cala di un decimo di colpo, e ai bordi, dove l'alone è più debole, resta una cornice grigia). Un velo sfuma e basta; e dove è pieno nasconde gli stacchi
      const velo = VELO(t); if (velo > 0.003) { if (base !== tela) { x.globalAlpha = 1; x.drawImage(base, 0, 0, W, H); base = tela; } const v1 = Math.min(1, velo), fr = Math.pow(1 - v1, 1.5); x.globalAlpha = v1; x.fillStyle = `rgb(255,${Math.round(250 - 88 * fr)},${Math.round(240 - 155 * fr)})`; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
      // (il velo è bianco caldo quando è pieno e si fa più ambrato via via che cala, come una brace che si raffredda: a mezza forza, su un cielo buio, un velo bianco sarebbe un grigio piatto)
      const w = foto ? dolce((t - F0) / foto.entra) * (1 - dolce((t - F1) / foto.esce)) : 0; if (w <= 0) return base;
      const u = clamp((t - F0) / (F1 + foto.esce - F0), 0, 1), [X, Y, L] = foto.taglio[0].map((z, i) => lerp(z, foto.taglio[1][i], u)), g = x.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 1.04);
      x.globalAlpha = 1; if (base !== tela) x.drawImage(base, 0, 0, W, H); x.globalAlpha = w; x.filter = foto.grado || 'none'; x.drawImage(img, X, Y, L, L * H / W, 0, 0, W, H); x.filter = 'none';
      g.addColorStop(0, 'rgba(3,4,10,0)'); g.addColorStop(1, 'rgba(3,4,10,0.74)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; return tela;
    },
    sopra: (K, c, t) => { if (K.copertina) return; const b = 1 - dolce((t - buio[0]) / (buio[1] - buio[0])); if (b <= 0) return; c.save(); c.globalAlpha = b; c.fillStyle = NERO; c.fillRect(0, 0, W, H); c.restore(); },      // si esce dal buio
  };
};

// ------------------------------------------------------------------------------------------- le scritte
// Come nel film, ma senza la firma in fondo (un capitolo non chiude il racconto) e con le parole da mostrare: `parole` = [{ da, a, greco, sotto: [testo, da che parola] , dove }].
// `quandoTitolo`: [secondi dopo l'ultima parola, secondi prima della fine]. `buioFine`: in quanti secondi si spegne tutto, alla fine.
// `uscita` (solo nel trailer): { sopra, testo, dopo } = sotto al titolo, dopo `dopo` secondi, che cos'è e da quando si vede; e in alto il marchio. Così l'ultima immagine è una locandina.
class Racconto extends Largo {
  constructor(r, q) {
    const f = momento(q.quando); super({ ...r, conta: (r.conta || []).map((z) => ({ ...z, da: f(z.da), a: f(z.a) })) }, q); this.parole = (r.parole || []).map((p) => ({ ...p, da: f(p.da), a: f(p.a), dentro: p.dentro && [p.dentro[0], f(p.dentro[1])], viaSotto: p.viaSotto && f(p.viaSotto), poi: p.sotto.map(([s, z, bianco]) => [s, z === undefined ? null : f(z), bianco]) }));
    const [a, b] = r.quandoTitolo; this.col = Object.create(this, { r: { value: { ...r, quandoTitolo: [q.fineVoce + a, q.D - b] } } }); this.pronto = Promise.all([this.pronto, document.fonts.load(`700 100px Manrope`, 'κόσμος'), ...this.parole.filter((p) => p.font).map((p) => document.fonts.load(`600 100px ${p.font}`, p.greco))]);
  }
  disegna(t, K) {
    const { x, r, q } = this, V = K && K.app.view; x.clearRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    if (V && K.parte !== undefined && t >= K.parte) { this._nomi(t, K, V, 1); this._conta(t, K, V, 1); } this._parole(t); this._titolo.call(this.col, t);
    const b = r.buioFine ? dolce((t - (q.D - r.buioFine - 0.15)) / r.buioFine) : 0; if (b > 0) { x.globalAlpha = b; x.shadowBlur = 0; x.fillStyle = NERO; x.fillRect(0, 0, W, H); } x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px';
  }
  // il titolo del racconto: come nel film, con la seconda riga abbastanza grande da leggersi anche sul telefono
  _titolo(t) {
    const { x, r } = this, [t0, t1] = r.quandoTitolo, a = dolce((t - t0) / 1.1) * (1 - dolce((t - t1) / 0.8)); if (a <= 0) return; const [X, Y] = r.doveTitolo || [120, 500], R = r.titolo.split('|'), px = r.corpo || 132, lh = px * 1.08; this._f(700, px, -px * 0.024); const l = Math.max(...R.map((z) => lunga(x, z, px)));
    this._macchia(X + l / 2, Y + (R.length - 1) * lh / 2, l * 0.95, 340, 0.5 * a); this._f(700, px, -px * 0.024); this._ombra(26, 0.7); x.fillStyle = BIANCO; x.globalAlpha = a; R.forEach((z, i) => scrivi(x, z, X, Y + i * lh, px)); const y = Y + (R.length - 1) * lh + 50; x.fillStyle = ORO; x.shadowBlur = 0; x.fillRect(X + 4, y, (l - 8) * dolce((t - t0 - 0.4) / 1.6), 4);
    if (r.sottotitolo) { this._f(500, 50, 0); this._ombra(16, 0.8); x.globalAlpha = 0.92 * a * dolce((t - t0 - 1.1) / 0.9); x.fillStyle = BIANCO; x.fillText(r.sottotitolo, X + 4, y + 78); }
    const u = r.uscita, b = u ? a * dolce((t - t0 - u.dopo) / 0.9) : 0; if (b <= 0) return;
    this._f(600, 32, 7); this._ombra(14, 0.85); x.globalAlpha = 0.86 * b; x.fillStyle = BIANCO; x.fillText(u.sopra.toUpperCase(), X + 4, y + 200); this._f(700, 58, -0.6); x.globalAlpha = b; x.fillStyle = ORO; x.fillText(u.testo, X + 2, y + 270);
    x.shadowBlur = 0; x.drawImage(this.logo, X, 84, 76, 76); this._f(700, 50, -1); this._ombra(14, 0.85); x.fillStyle = BIANCO; x.fillText('Kosmico', X + 96, 140);
  }
  // una parola antica, grande, e sotto come si legge e che cosa vuol dire: il significato arriva quando Rigel lo dice.
  // `font`: un altro carattere (il chi di Manrope sembra una ics, e gli spiriti del greco antico non ce li ha). `dentro`: [quante lettere, da quando] = la parola che sta dentro la parola: quelle lettere restano accese e le altre se ne vanno
  // la riga sotto non resta mai a metà: niente virgole o due punti in attesa del seguito (un «in spagnolo» rimasto solo, mentre Rigel diceva «in latino», faceva capire il contrario). `viaSotto`: quando la riga se ne va prima della parola
  _parole(t) {
    const { x } = this; for (const p of this.parole) {
      const a = dolce((t - p.da) / 0.8) * (1 - dolce((t - p.a) / 0.9)); if (a <= 0) continue; const [X, Y] = p.dove || [150, 420], px = p.corpo || 170, f = () => { this._f(700, px, -px * 0.01); if (p.font) x.font = `600 ${px}px ${p.font}`; }; f(); const l = x.measureText(p.greco).width;
      this._macchia(X + l / 2, Y - px * 0.1, l * 0.95, px * 1.7, 0.62 * a); f(); this._ombra(24, 0.75); x.globalAlpha = a; x.fillStyle = ORO;
      if (p.dentro) { const [n, z] = p.dentro, w = p.greco.slice(0, n), d = x.measureText(w).width; x.fillText(w, X, Y); x.globalAlpha = a * (1 - dolce((t - z) / 0.6)); x.fillText(p.greco.slice(n), X + d, Y); } else x.fillText(p.greco, X, Y);
      this._f(500, 50, 0); this._ombra(14, 0.85); const as = a * (p.viaSotto ? 1 - dolce((t - p.viaSotto) / 0.5) : 1); let cx = X + 6; for (const [s, z, bianco] of p.poi) { x.globalAlpha = as * (z === null ? 0.92 : dolce((t - z) / 0.7)); x.fillStyle = z === null || bianco ? BIANCO : ORO; x.fillText(s, cx, Y + 84); cx += x.measureText(s).width; }
    }
  }
}

// In verticale le scritte sono quelle dei reel (`Testi`): la riga in alto, il titolo all'inizio, i sottotitoli dentro l'immagine, con la parola che si accende quando Rigel la dice.
// In più: la parola antica e il contatore, che qui stanno in alto perché in basso ci sono i sottotitoli; e al posto della firma la locandina, in colonna, con la prima luce in mezzo.
// `velo` scurisce il cielo in alto finché è giorno (`veloFino`), se no sulle nuvole la riga in alto non si legge.
class RaccontoAlto extends Testi {
  constructor(r, q) {
    super(r, q); const f = momento(q.quando); this.base = r; this.conta = (r.conta || []).map((z) => ({ ...z, da: f(z.da), a: f(z.a) })); this.parole = (r.parole || []).map((p) => ({ ...p, da: f(p.da), a: f(p.a), poi: p.sotto.map(([s, z]) => [s, z === undefined ? null : f(z)]) }));
    this.tt = q.fineVoce + r.quandoTitolo[0]; this.giorno = r.veloFino === undefined ? 1e9 : f(r.veloFino); this.pronto = Promise.all([this.pronto, document.fonts.load(`700 100px Manrope`, 'κόσμος')]);
  }
  disegna(t, K) {
    this.r = { ...this.base, velo: (this.base.velo || 0) * (1 - dolce((t - this.giorno + 2) / 2)) }; super.disegna(t); const { x, r, q } = this, V = K && K.app.view; x.textAlign = 'left';
    if (V && K.parte !== undefined && t >= K.parte) this._conta(t, K, V); this._parole(t);
    const b = r.buioFine ? dolce((t - (q.D - r.buioFine - 0.15)) / r.buioFine) : 0; if (b > 0) { x.globalAlpha = b; x.shadowBlur = 0; x.fillStyle = NERO; x.fillRect(0, 0, W, H); } x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px';
  }
  _conta(t, K, V) {
    const { x } = this, T = K.app.find('earth'), km = Math.max(0, Math.hypot(...V.cam.map((c, j) => c - T.dpos[j])) - T.drad); for (const z of this.conta) {
      const a = dolce((t - z.da) / 0.7) * (1 - dolce((t - z.a) / 0.5)); if (a <= 0) continue; const X = 72, g = z.testo || quanto(luce(Math.min(km, BORDO))); this._macchia(X + 330, 452, 900, 290, 0.6 * a); this._ombra(16, 0.85); x.globalAlpha = a * 0.88; this._f(500, 40, 0); x.fillStyle = BIANCO; x.fillText(z.sopra, X, 416);
      let px = 86; for (;;) { this._f(700, px, -px * 0.02); if (px < 50 || x.measureText(g).width <= W - 2 * X) break; px -= 2; } x.globalAlpha = a; x.fillStyle = z.oro ? ORO : BIANCO; x.fillText(g, X - 3, 512);
    }
  }
  _parole(t) {
    const { x } = this; for (const p of this.parole) {
      const a = dolce((t - p.da) / 0.8) * (1 - dolce((t - p.a) / 0.9)); if (a <= 0) continue; const [X, Y] = p.dove, px = p.corpo || 176; this._f(700, px, -px * 0.01); const l = x.measureText(p.greco).width;
      this._macchia(X + l / 2, Y - px * 0.1, l * 0.95, px * 1.7, 0.62 * a); this._f(700, px, -px * 0.01); this._ombra(24, 0.75); x.globalAlpha = a; x.fillStyle = ORO; x.fillText(p.greco, X, Y);
      this._f(500, 52, 0); this._ombra(14, 0.85); let cx = X + 6; for (const [s, z] of p.poi) { x.globalAlpha = a * (z === null ? 0.92 : dolce((t - z) / 0.7)); x.fillStyle = z === null ? BIANCO : ORO; x.fillText(s, cx, Y + 88); cx += x.measureText(s).width; }
    }
  }
  // la locandina. t: secondi dalla firma, che qui non c'è: l'immagine resta, e le scritte le si mettono sopra e sotto
  _firma(t) {
    const { x, r, q } = this, s = t + q.firma - this.tt, a = dolce(s / 1.1); if (a <= 0) return; const X = 72, R = r.titolo.split('|'), px = 126, lh = px * 1.07, Y = 540; x.textAlign = 'left';
    x.globalAlpha = a; x.shadowBlur = 0; x.drawImage(this.logo.b, X, 298, 76, 76); this._f(700, 58, -1.2); this._ombra(14, 0.85); x.fillStyle = BIANCO; x.fillText('Kosmico', X + 94, 356);
    this._f(700, px, -px * 0.024); const l = Math.max(...R.map((z) => lunga(x, z, px))); this._ombra(26, 0.7); R.forEach((z, i) => scrivi(x, z, X, Y + i * lh, px)); const y = Y + (R.length - 1) * lh + 52; x.fillStyle = ORO; x.shadowBlur = 0; x.fillRect(X + 4, y, (l - 8) * dolce((s - 0.4) / 1.6), 5);
    if (r.sottotitolo) { this._f(500, 50, 0); this._ombra(16, 0.8); x.globalAlpha = 0.92 * a * dolce((s - 1.1) / 0.9); x.fillStyle = BIANCO; x.fillText(r.sottotitolo, X + 4, y + 82); }
    const u = r.uscita, b = u ? a * dolce((s - u.dopo) / 0.9) : 0; if (b <= 0) return; this._f(600, 34, 7); this._ombra(14, 0.85); x.globalAlpha = 0.86 * b; x.fillStyle = BIANCO; x.fillText(u.sopra.toUpperCase(), X + 4, 1392);
    let p2 = 66; for (;;) { this._f(700, p2, -0.6); if (p2 < 44 || x.measureText(u.testo).width <= W - 2 * X) break; p2 -= 2; } x.globalAlpha = b; x.fillStyle = ORO; x.fillText(u.testo, X + 2, 1468);
  }
}
RaccontoAlto.prototype._macchia = Largo.prototype._macchia;

// Le scritte di un capitolo del racconto. Il titolo sta all'inizio (`quandoTitolo`: [da, a], momenti). In basso a sinistra, un posto solo per due cose che non si vedono mai insieme:
// il contatore del film (`eta`: [[da, a], …] = quando si vede), cioè l'età dell'universo e i gradi di quel punto del film, calcolati come nell'app con i dati di Planck; dentro l'inflazione conta invece i raddoppi dello spazio;
// e i cartelli (`cartelli`: [{ da, a, sopra, testo, sotto }]; `alto`: in cima invece che in fondo; `y`: a un'altezza scelta): un nome e un anno, o un numero. In più le parole grandi di `Racconto`.
// Gli esponenti: in Manrope ¹²³ hanno il loro disegno e gli altri mancano (li presta un altro carattere), e in «10⁻⁴⁰» le cifre ballavano. Si scrivono con le cifre normali, più piccole e alzate tutte uguali (`_riga`).
const ALTI = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻', BASSI = '0123456789−';
class Capitolo extends Racconto {
  constructor(r, q) {
    super(r, q); const f = momento(q.quando); this.col = Object.create(this, { r: { value: { ...r, quandoTitolo: r.quandoTitolo.map(f) } } }); this.eta = (r.eta || []).map((z) => z.map(f)); this.cartelli = (r.cartelli || []).map((c) => ({ ...c, da: f(c.da), a: f(c.a) }));
    this.pronto = Promise.all([this.pronto, document.fonts.load('700 80px Manrope', '0123456789−')]);
  }
  disegna(t, K) {
    const { x, r, q } = this; x.clearRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.textAlign = 'left'; this._eta(t, K); for (const c of this.cartelli) this._blocco(dolce((t - c.da) / 0.7) * (1 - dolce((t - c.a) / 0.6)), c.sopra, c.testo, c.sotto, c.px || 66, 0, c.y ?? (c.alto ? 226 : H - 170), c.nudo); this._parole(t); this._titolo.call(this.col, t);
    const b = r.buioFine ? dolce((t - (q.D - r.buioFine - 0.15)) / r.buioFine) : 0; if (b > 0) { x.globalAlpha = b; x.shadowBlur = 0; x.fillStyle = NERO; x.fillRect(0, 0, W, H); } x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px';
  }
  _eta(t, K) {
    const n = K && K.nascita; if (!n) return; let a = 0; for (const [da, fino] of this.eta) a = Math.max(a, dolce((t - da) / 0.6) * (1 - dolce((t - fino) / 0.5)));
    if (n.raddoppi !== null) this._blocco(a, 'Lo spazio è raddoppiato', n.raddoppi === 1 ? '1 volta' : `${n.raddoppi} volte`, `quando l’universo aveva ${n.eta}`, 80, 760); else this._blocco(a, 'Età dell’universo', n.eta, n.gradi, 80, 760);
  }
  _riga(s, X, Y, peso, px, sp) {
    const { x } = this; for (const z of s.split(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/)) { if (!z) continue; const su = ALTI.includes(z[0]), q = su ? [...z].map((c) => BASSI[ALTI.indexOf(c)]).join('') : z; this._f(su ? Math.min(800, peso + 100) : peso, su ? px * 0.6 : px, su ? 0 : sp); if (su) X += px * 0.03; x.fillText(q, X, su ? Y - px * 0.36 : Y); X += x.measureText(q).width; }
  }
  // tre righe: che cos'è, il numero o il nome, e sotto una cosa in più, in oro. `l`: quanto è larga l'ombra dietro (se no si misura il testo; il contatore cambia a ogni fotogramma, e l'ombra deve stare ferma)
  _blocco(a, sopra, testo, sotto, px, l, Y = H - 170, nudo = false) {
    if (a <= 0) return; const { x } = this, X = 96, R = testo.split('|'), su = (R.length - 1) * px * 1.1; this._f(700, px, -px * 0.018); if (!l) l = Math.max(480, ...R.map((z) => x.measureText(z).width)); if (!nudo) this._macchia(X + l * 0.4, Y + 10 - su / 2, l * 0.85 + 340, 400 + su, 0.72 * a); this._ombra(14, 0.85);
    if (sopra) { x.globalAlpha = a * 0.88; this._f(500, 38, 0); x.fillStyle = BIANCO; x.fillText(sopra, X, Y - su - px - 8); } x.globalAlpha = a; x.fillStyle = BIANCO; R.forEach((z, i) => this._riga(z, X - 3, Y - su + i * px * 1.1, 700, px, -px * 0.018));
    if (sotto) { x.globalAlpha = a * 0.95; x.fillStyle = ORO; this._riga(sotto, X, Y + 62, 500, 40, 0); }
  }
}

// Le scritte del quinto capitolo (e una del sesto). In latino «stare» vuol dire restare in piedi, fermi: la stessa sillaba, «sta», è dentro «costante», «resta» e «stanza» (`fermi`). Qui è scritta in oro, sempre nello stesso punto dello schermo, e le altre lettere le crescono attorno.
// `note`: una o due righe piccole vicino a un disegno.
const STA = [221, 566], CORPO = 104;
class Fermo extends Capitolo {
  constructor(r, q) { super(r, q); const f = momento(q.quando), m = (L) => (L || []).map((c) => ({ ...c, da: f(c.da), a: f(c.a) })); this.fermi = m(r.fermi); this.note = m(r.note); this.pronto = Promise.all([this.pronto, document.fonts.load('500 46px Inter', 'νῦν ἔστιν ὁμοῦ πᾶν')]); }
  disegna(t, K) {
    super.disegna(t, K); const { x } = this, [X, Y] = STA, e = (c, da, a) => dolce((t - da) / 0.7) * (1 - dolce((t - a) / 0.6));
    for (const c of this.fermi) {
      const a = e(c, c.da, c.a); if (a <= 0) continue; if (c.ombra) this._macchia(X + 90, Y - 10, 900, 460, 0.6 * a); this._f(700, CORPO, -CORPO * 0.018); this._ombra(18, 0.8); const l = (z) => x.measureText(z).width; x.globalAlpha = a; x.fillStyle = ORO; x.fillText('sta', X, Y); x.fillStyle = BIANCO; if (c.prima) x.fillText(c.prima, X - l(c.prima), Y); if (c.dopo) x.fillText(c.dopo, X + l('sta'), Y);
      if (c.sopra) { this._f(500, 38, 0); x.globalAlpha = 0.88 * a; x.fillStyle = BIANCO; x.fillText(c.sopra, 96, Y - CORPO - 4); } (c.sotto || []).forEach(([s, oro, greco], i) => { this._f(500, 40, 0); if (greco) x.font = '500 44px Inter, sans-serif'; x.globalAlpha = 0.95 * a; x.fillStyle = oro ? ORO : BIANCO; x.fillText(s, 96, Y + 78 + i * 62); });
    }
    // `parti`: una parola per volta, ognuna con il suo colore e il suo secondo
    for (const c of this.note) { const a = e(c, c.da, c.a); if (a <= 0) continue; this._ombra(14, 0.85); this._f(600, c.px || 46, 0); let X = c.dove[0]; for (const [z, colore = ORO, da = c.da] of c.parti || [[c.testo]]) { x.globalAlpha = e(c, da, c.a); x.fillStyle = colore; x.fillText(z, X, c.dove[1]); X += x.measureText(z).width; } this._f(500, 40, 0); x.globalAlpha = 0.9 * e(c, c.poi ?? c.da, c.a); x.fillStyle = BIANCO; if (c.sotto) x.fillText(c.sotto, c.dove[0], c.dove[1] + 54); }      // `poi`: la riga sotto arriva dopo
    x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px';
  }
}

// ------------------------------------------------------------------------------------------- i capitoli
// 1 · L'apertura. Si sale la rampa del grande altare mentre il Sole va giù; poi la Via Lattea sopra le pietre; poi la notte che gira attorno al polo di allora (Thuban), ed è lì che Rigel dice «kósmos».
// Da «Da allora» si lascia la Terra, e si arriva alla prima luce: il punto più lontano che si possa guardare. Lì compare il titolo.
const SU = [1.9, 11.2, -16];      // in cima alla scala: dove guarda chi sale (come nell'app)
// In verticale (`alto`) lo schermo è stretto, e l'altare allarga da solo la vista in altezza. Le riprese sono le stesse, ma si mira in un altro modo: in basso ci sono i sottotitoli, e quello che conta deve restare sopra
const salita = (alto) => (u, K) => {      // dalla metà della rampa alla cima, a passo d'uomo; sugli ultimi gradini ci si volta verso il tramonto e si alza lo sguardo (prima che il tempio riempia l'immagine). Si arriva quando il Sole tocca l'orizzonte. In verticale lo sguardo resta dritto: il Sole a sinistra, il focolare a destra, e il fuoco sopra i sottotitoli invece che dietro
  const C = K.salita, s = lerp(0.5, 1, arriva(u / 0.8)), i = s * (C.P.length - 1), j = Math.min(C.P.length - 2, i | 0), p = C.P[j].map((v, k) => lerp(v, C.P[j + 1][k], i - j)); p[1] += 1.62;
  const [a0, b0] = verso(p, SU), k = dolce((s - 0.8) / 0.17); return { p, a: a0 + giro((alto ? -92 : -74) * DEG - a0) * k, b: lerp(b0, (alto ? -1 : 14) * DEG, k), fov: alto ? 66 : 60, ora: lerp(18.25, 18.98, dolce(u / 0.8)) + 0.5 * dolce((u - 0.75) / 0.25) };
};
const lattea = (alto) => (u) => {      // da nord, in basso: l'altare contro la Via Lattea. Si avanza di qualche passo, e il cielo si muove appena. In verticale si mira un poco a sinistra dell'altare, dove la Via Lattea sale
  const p = [1.2 + 2.5 * u, 1.9 + 0.5 * u, -66 + 7 * u], [a, b] = verso(p, alto ? [8, 26 + 3 * u, 0] : [0, 27 + 3 * u, 0]); return { p, a, b, fov: 72, ora: 22.75 + 0.3 * u };
};
const polo = (alto) => (u) => {      // da sud, ai piedi della rampa: cinque ore di cielo in diciotto secondi, e le stelle lasciano la scia attorno al polo. Da lì il polo sta proprio sopra il tempio (l'altare non è allineato al nord: è il punto di vista dell'app). In verticale si guarda lungo la stessa linea, ma da più indietro e più in basso: il tempio sopra i sottotitoli, e il polo a un terzo dello schermo
  const p = alto ? [17.2 - 1.2 * u, 1.7, 55.6 - 5 * u] : [15.2 - 3 * u, 1.7, 47 - 4 * u], [a, b] = verso(p, alto ? [0.2, 31 + 3 * dolce((u - 0.55) / 0.45), -18] : [0.2, 38 + 7 * dolce((u - 0.55) / 0.45), -18]), h = 5.4 * u; return { p, a, b, fov: alto ? 84 : 72, ora: 21 + h, scia: Math.min(9, h), corre: true };
};
// La copertina del trailer: la notte che gira sopra il tempio, a destra; a sinistra resta il cielo per il titolo. Si guarda dalla linea del polo, girati di una ventina di gradi a sinistra
const POSA = (() => { const p = [15.2, 1.7, 47], [a, b] = verso(p, [0.2, 30, -18]); return { p, a: a - 23 * DEG, b, fov: 60, ora: 26.4, scia: 5.4, corre: true }; })();
const T = { via: ['Da allora', -1.3], luna: 'La luce ci', sole: 'arrivare:', stelle: '>guardiamo indietro.', galassia: 'Proviamo', fine: '>lontano possibile.' };
// La stessa apertura in due vesti. Come capitolo: dopo il titolo si spegne, e il racconto continua. Come trailer: si entra un secondo prima, e in fondo il titolo resta con «Il documentario» e la data, come una locandina.
// Quasi tutti i tempi sono parole di Rigel, e seguono la voce da soli; quelli scritti in secondi (`scie`, e la musica in colonna.mjs) si spostano con `via`.
// `alto`: il trailer in verticale. Voce, musica e durata sono le stesse; cambiano le scritte e, nello spazio, le distanze: lo schermo è stretto, e per far stare intera la Terra, la Galassia o la prima luce bisogna guardarle da più lontano.
const apertura = (trailer, alto = false) => {
  const via = trailer ? 1 : 0, fin = trailer ? 14.2 : 11.4;      // `fin`: quanto dura il video dopo l'ultima parola (coda + chiusa)
  return { id: alto ? 'origini-verticale' : trailer ? 'origini-trailer' : 'origini-1', largo: !alto, testi: alto ? RaccontoAlto : Racconto, colonna: trailer ? 'origini-trailer' : 'origini-1', missaggio: { pause: 8, cala: 13, scende: 1, sale: 1.3, dopo: 0.1 }, livelli: { orbits: true }, coda: 1, chiusa: fin - 1, buioFine: 1.3,
    titolo: 'Come è nato|l’universo', sottotitolo: 'e come potrebbe finire', quandoTitolo: [4.6, trailer ? 0 : 1.9], doveTitolo: trailer ? [120, 470] : [120, 500], uscita: trailer ? { sopra: 'Il documentario', testo: 'Dal 24 gennaio su YouTube', dopo: 2.6 } : null,
    ...(alto ? { rubrica: 'Il documentario', nota: 'dal 24 gennaio su YouTube', titoloFine: 4.4, velo: 0.55, veloFino: ['Forse quello', 1.9], oro: ['da dove viene tutto questo?', 'kósmos'] } : {}),
    copertina: trailer && !alto ? { t: 2, testo: 'Come è nato|l’universo', sopra: 'Trailer', px: 176, dove: [96, 420], stato: POSA } : null,
    voci: [['1d8eha8zo13', 3], ['2dgfxif6ya2', 16], ['1o8m29r4cvb', 30.6], ['z3ixieazcd', 48], ['2dchw2dz486', 59.8]].map(([k, a]) => ({ k, a: a - via })),
    parole: [{ da: 'kósmos', a: ['>dire ordine.', 1.5], greco: 'κόσμος', sotto: [['kósmos'], ['  ·  ordine', 'ordine.']], dove: alto ? [72, 470] : [150, 430] }],
    conta: [[[T.luna, 0.2], [T.fine, 2.7]], [[T.fine, 2.7], [T.fine, 4.1], 'Da qui a casa la luce ci mette', '13,8 miliardi di anni', true]].map(([da, a, sopra = 'Da qui a casa la luce ci mette', testo, oro]) => ({ da, a, sopra, testo, oro })),
    scie: [[52.6 - via, 66.6 - via, 16, 5]],      // dove si corre i fotogrammi sono mossi, come in una cinepresa: da quando si lascia la Terra a quando si arriva alla prima luce
    scena: racconto({ parte: T.via, sf: 2.2, buio: trailer ? 1.3 : 2.4, soloNoi: alto, basso: alto ? { fino: ['Forse quello', 0.4], forza: 0.56 } : null,
      riprese: [{ da: 0, a: ['Forse quello', 1.9], stato: salita(alto) }, { da: ['Forse quello', -0.3], a: ['I Greci', 1.3], stato: lattea(alto) }, { da: ['I Greci', -0.7], stato: polo(alto) }],
      spazio: { ora: '2027-02-11T14:44:00Z', nubi: 460000 - 250 * (47 - via), accanto: 1.6e18,
        // ci si allontana a passo quasi costante, una potenza di dieci e mezza al secondo (come nel ritorno del film); ci si ferma un attimo sulla Via Lattea, e si corre dove non c'è niente da vedere
        rotta: [[0, alto ? 3.5e4 : 1.72e4], [T.via, alto ? 3.5e4 : 1.72e4], ['Da allora', alto ? 3.6e4 : 1.78e4], [T.luna, alto ? 6e4 : 3.2e4], [[T.luna, 1.3], 8e5], [[T.luna, 2.6], 8e7], [[T.luna, 3.9], 8e9], [[T.luna, 5.3], 1e12], [T.stelle, 8e13],
          [[T.fine, -4], alto ? 4e16 : 3e16], [[T.fine, -3.2], alto ? 1.7e18 : 5e17], [[T.fine, -2.3], alto ? 3.5e18 : 1.2e18], [[T.fine, -1.4], alto ? 1e20 : 6e19], [[T.fine, -0.7], 2e21], [T.fine, 2.5e22], [[T.fine, 1.3], 2e23], [[T.fine, 2.6], BORDO], [[T.fine, 4.5], alto ? 3.4e24 : 1.2e24], [[T.fine, fin], alto ? 4.1e24 : 1.5e24]],
        giri: [[0, 'A'], [[T.fine, -4], 'A'], [[T.fine, -3.2], 'A', 0, -9], [[T.fine, -1.6], 'P'], [[T.fine, -0.5], 60, 25], [[T.fine, 2.6], 38, 22], [[T.fine, fin], 30, 16]],
        sposta: alto ? [[0, 0, 0], [[T.fine, 1.9], 0, 0], [[T.fine, 4.5], 0, -0.135], [[T.fine, fin], 0, -0.135]] : [[0, 0.16, 0], [T.luna, 0.16, 0], [[T.luna, 2.6], 0, 0], [[T.fine, 1.9], 0, 0], [[T.fine, 4.5], 0.46, 0], [[T.fine, fin], 0.47, 0]],      // in fondo la prima luce si mette a destra, e a sinistra c'è posto per il titolo; in verticale scende un poco, fra il titolo e la data
        orbite: [[0, 0], [[T.luna, 1.6], 0], [[T.luna, 2.6], 1], [[T.luna, 4.3], 1], [[T.luna, 5.3], 0], [[T.fine, fin], 0]],
        andata: [['earth'], ['sun', 0.25 * AU, 1.6 * AU], ['milkyway', 1.5e17, 1.8e18], ['laniakea', 1e21, 5.5e21], ['universe', 8e21, 5e22]] } }) };
};

// 2 · Il racconto che regge. Si parte dalla mappa vera della prima luce (WMAP), e poi è il film del Big Bang dell'app, che la voce manda avanti e indietro:
// la nebbia e la luce che ci resta prigioniera, le onde di suono, le galassie che si allontanano, il film riavvolto da Lemaître fino al lampo, il nome dato da Hoyle,
// l'antenna di Holmdel (fotografia NASA del 1962: foto/LEGGIMI.md), l'elio dei primi venti minuti, l'inflazione, e in fondo l'istante di cui non si sa niente.
// Quasi tutti i tempi sono parole di Rigel; la musica (colonna.mjs) è scritta in secondi e segue le stesse frasi.
// La luce dei due lampi, per il velo (`bianco`): 0 niente, 1 tutto bianco; sopra 1 resta bianco (è il tratto in cui sotto si può cambiare scena). Salita in mezzo secondo, discesa lunga.
const lampo = (m, piu) => [[-0.8, 0], [-0.5, 0.55], [-0.3, 0.88], [-0.15, 1], [0, 1.15], [0.35, 1.15], [0.6, 1], [0.9, 0.8], [1.3, 0.56], [1.8, 0.36], [2.4, 0.2], [3, 0.09], [3.6, 0]].map(([d, v]) => [[m, piu + d], v]);      // la discesa rallenta: su una scena buia un velo a metà è un grigio piatto, e conviene passarci in fretta
const vampa = (m, piu) => [[-0.35, 0], [-0.05, 0.5], [0.15, 0.85], [0.3, 1], [0.42, 1.15], [0.95, 1.15], [1.2, 1], [1.6, 0.84], [2.2, 0.6], [2.8, 0.3], [3.4, 0]].map(([d, v]) => [[m, piu + d], v]);
const regge = () => ({ id: 'origini-2', largo: true, testi: Capitolo, colonna: 'origini-2', missaggio: { pause: 8, cala: 13, scende: 1, sale: 1.3, dopo: 0.1 }, coda: 1, chiusa: 3.4, buioFine: 1.8,
  titolo: 'Il racconto|che regge', quandoTitolo: [1.2, 5.6], doveTitolo: [120, 480], corpo: 112,
  voci: [['1iavgf7l7yh', { a: 6.8 }], ['1rnw66ed297', { prima: 0.9 }], ['20ady63vubl', { prima: 3.1 }], ['j70j42225j', { prima: 2.5 }], ['3b57fbx0iy', { prima: 1.3 }], ['ejulna872e', { prima: 2.1 }], ['15i0atfdh6a', { prima: 2.1 }], ['dzzkn2cveh', { prima: 2.7 }], ['36dfcy334y', { prima: 1.9 }], ['7elp5ilff5', { prima: 2.1 }]].map(([k, o]) => ({ k, ...o })),
  parole: [{ da: 'big bang', a: ['>è rimasto.', 1.2], greco: 'Big Bang', sotto: [['il grande botto', 'il grande botto.', true]], dove: [150, 470] }],
  // il contatore si vede quando il film scorre; dove si guarda la mappa com'è oggi, o una fotografia, tace. E tace anche dopo «trecentottantamila anni»: lì la voce torna indietro a raccontare le onde, e l'orologio che correva all'indietro sembrava un errore
  eta: [[['perché prima', 0.2], ['>tremila gradi,', 0.9]], [['Che le cose', -1], ['Georges Lemaître', -0.4]], [['provò a riavvolgere', 0], ['>immaginò un inizio.', -0.6]], [['Per una ventina', -0.6], ['>di fila.', -0.45]], [['Questa storia regge', 0.3], ['>non vuol dire niente.', 0.4]]],
  cartelli: [
    { da: ['È partita', -0.2], a: ['Più in là', -0.2], sopra: 'La mappa vera della prima luce', testo: '13,8 miliardi di anni fa', sotto: 'misurata dal satellite WMAP della NASA' },
    { da: ['si è diradata,', 0.7], a: ['>dappertutto insieme.', 1.4], testo: 'Da qui la luce viaggia libera', px: 60 },
    { da: ['Georges Lemaître', 0.1], a: ['provò a riavvolgere', -0.5], testo: 'Georges Lemaître', sotto: '1931 · l’ipotesi dell’atomo primitivo' },
    { da: ['Fred Hoyle', 0], a: ['big bang', -0.5], testo: 'Fred Hoyle', sotto: '1949, alla radio della BBC' },
    { da: ['Arno Penzias', -0.3], a: ['Sentivano un fruscio', 2.2], y: 150, px: 50, sopra: 'L’antenna di', testo: 'Arno Penzias e Robert Wilson', sotto: 'Holmdel, 1962 · foto NASA' },      // nel cielo sopra l'antenna: in basso i nomi finivano addosso ai due uomini della foto, che forse non sono loro
    { da: ['a meno di tre gradi', 0], a: ['>zero assoluto.', 2.3], sopra: 'La prima luce, oggi', testo: '2,7 gradi', sotto: 'sopra lo zero assoluto' },
    { da: ['>è diventato elio.', -0.5], a: ['>dovunque guardiamo.', 0], alto: true, testo: 'Elio', sotto: 'due protoni (arancio) e due neutroni (azzurri)' },
  ],
  scena: nascita({
    film: [[0, 8], [3.5, 8], [6.4, 8.25], ['Più in là', 8.25], ['perché prima', 8.02], ['>era una nebbia.', 7],      // all'inizio color brace, come la sfera che chiude l'apertura; sotto il titolo diventa la mappa di oggi; poi torna brace, e torna la nebbia
      ['Era tutto più vicino', 7], ['>non andava lontano.', 6.5], ['È rimasta prigioniera', 6.5], ['>trecentottantamila anni.', 7.23], ['>tremila gradi,', 7.23], ['>dappertutto insieme.', 8],      // più indietro è più caldo; poi avanti fino a 7,23, dove il contatore dice «380.000 anni» e «3.000 gradi» come la voce; e la nebbia si dirada
      [['In quella nebbia', -1.9], 8], [['In quella nebbia', -0.2], 6.3], ['>canna d’organo.', 6.95], ['Le macchie', 7.3], ['nella prima luce', 8], ['>hanno lasciato.', 8.25],      // di nuovo dentro, con le onde; e la mappa con le sue macchie
      [['Che le cose', -1.2], 8.25], ['Per prima cosa', 12], ['>che lievita.', 13], [['provò a riavvolgere', -0.5], 13], [['provò a riavvolgere', 0.1], 12.5], [['provò a riavvolgere', 0.7], 10.4], [['provò a riavvolgere', 1.3], 9.5], [['provò a riavvolgere', 1.9], 8.7], [['provò a riavvolgere', 2.5], 7.9], [['provò a riavvolgere', 3.1], 7], [['>immaginò un inizio.', 0.2], 6.4],
      // avanti fino a oggi, lo spazio che cresce; e Lemaître riavvolge. Un aspetto ogni sei decimi di secondo (le galassie, le prime stelle, il buio, la prima luce, la nebbia) e non a capitoli uguali: i capitoli dal 13 al 10 si somigliano, quelli dal 9 al 3 no,
      // e a passo uniforme sei immagini diverse passavano in un secondo. Dalla nebbia calda si entra nel lampo
      [['>immaginò un inizio.', 0.2], 12.35, 0], ['>i soli.', 12.9], ['Fred Hoyle', 13], [['Non c’era stato', -0.4], 13],      // sotto il lampo si salta: i fuochi d'artificio sono finiti, e restano i soli
      [['Non c’era stato', 0.5], 2.45, 1.8], [['>è rimasto.', 0.6], 2.6], ['Due radioastronomi', 2.7],      // nessun botto in un punto: tutto lo spazio, caldo dappertutto
      ['Sentivano un fruscio', 8, 0], ['stirata dal viaggio', 8], ['>microonde,', 8.25], [['Un’altra prova', -0.7], 8.25],      // sotto la fotografia si salta alla prima luce: color brace, poi come la vede un'antenna
      [['Un’altra prova', 0.4], 5, 2.2], ['Per una ventina', 5], ['>è diventato elio.', 5.975], ['>dovunque guardiamo.', 5.9995],      // i primi venti minuti: protoni e neutroni si legano
      ['La versione di oggi', 5.9995], ['In una frazione', 3.35], [['In una frazione', 2.2], 3.22],      // indietro fino al brodo di quark (più indietro, da 3 a 2,2, c'è la nebbia fitta e chiara del primo istante: la si vedrà dopo, in avanti)
      [['In una frazione', 1.1], 1.6, 2], ['lo spazio sarebbe', 1], [['>di fila.', -0.9], 1.955], ['>di fila.', 1.985], [['>di fila.', 0.65], 1.995],      // di lì si sfuma, in due secondi, nella trama dell'inflazione (passandoci dentro col film, la nebbia fitta sparirebbe in cinque fotogrammi); poi l'inflazione in avanti, fino al bianco
      [['>di fila.', 0.65], 2.2, 0], ['Spiega perché', 2.27], ['>in ogni direzione,', 2.36], ['>non c’è.', 2.42],      // sotto il bianco si salta nella nebbia calda già fatta: nel film nasce in mezzo secondo, e uscendo dal bianco si vedrebbe uno schermo vuoto
      [['>non c’è.', 0.3], 2.42], [['>non c’è.', 1.4], 3], [['>non c’è.', 2.5], 3.9], [['>non c’è.', 3.6], 5], [['>non c’è.', 4.6], 6.1], [['>non c’è.', 5.5], 7], [['>non c’è.', 6.4], 7.9], [['>non c’è.', 7.2], 8.7], [['>non c’è.', 8], 9.5], [['>non c’è.', 8.8], 10.4], [['>non c’è.', 9.8], 12.2],      // tutta la storia in avanti: un aspetto ogni otto, nove decimi di secondo
      ['l’energia oscura,', 12.25], ['>che cosa siano.', 13], ['E c’è un punto', 12.3], [['E c’è un punto', 0.7], 10.4], [['E c’è un punto', 1.4], 9.5], [['E c’è un punto', 2.1], 8.7], [['E c’è un punto', 2.8], 7.9], [['E c’è un punto', 3.5], 7], [['Lì le nostre', -0.2], 6.45], [['Lì le nostre', 1.5], 6.4],      // e un'ultima volta indietro, fino alla nebbia
      [['Lì le nostre', 0.55], 0.5, 1.8], [['Lì le nostre', 1.5], 0.45], ['>si contraddicono.', 0.3], ['>non vuol dire niente.', 0.05], ['>a immaginarlo.', 0]],      // dalla nebbia si sfuma in «Prima di tutto», dove la storia si ferma
    per: { onde: [[0, 0], [['In quella nebbia', -1.9], 0], [['In quella nebbia', 0.2], 1]], ion: [[0, 0.4]],      // le bolle delle prime stelle: qui il loro capitolo passa in un secondo e mezzo, e a piena luce sarebbe una vampata rosa
      trem: [[0, 0], [['Lì le nostre', -0.35], 0], [['Lì le nostre', 1.45], 1]],      // la trama trema soltanto alla fine, in «Prima di tutto»
      gal: [[0, 1], [['la materia oscura', 0.1], 1], [['la materia oscura', 1.6], 0.25], [['l’energia oscura,', 1.1], 0.25], [['>che cosa siano.', -0.3], 1]] },      // la materia oscura: restano i fili, le galassie si abbassano
    metti: {
      // quanta trama dell'inflazione si vede lo si decide qui, non il film: affiora in due secondi sul brodo di quark, resta piena per tutto lo zoom (nel film, all'inizio del capitolo, sarebbe ancora a metà), se ne va sotto il bianco della vampa, e torna alla fine
      inf: [[0, 0], [['In una frazione', 0.1], 0], [['In una frazione', 2.1], 1], [['>di fila.', 0.35], 1], [['>di fila.', 0.75], 0], [['Lì le nostre', -0.35], 0], [['Lì le nostre', 1.45], 0.45], ['>a immaginarlo.', 0.45]],
      // la trama dell'inflazione qui sta ferma. Nel film dell'app cambia scala di un'ottava al secondo, e ogni fotogramma è un'altra immagine: a trenta fotogrammi al secondo è neve da televisore.
      // Il raddoppio dello spazio lo fa la lente (più sotto, in `vista`): uno zoom vero, dentro tre trame una dopo l'altra
      zoom: [[0, 0.7], ['>che cosa siano.', 0.7], [['Lì le nostre', -0.35], 0.33], ['>si contraddicono.', 0.21], ['>non vuol dire niente.', 0.04], ['>a immaginarlo.', 0]],
      dop: [[0, 0], ['tanto più in fretta', 0], ['>sono lontane.', 0.5], ['Georges Lemaître', 0.5], [['Georges Lemaître', 2.2], 0], ['provò a riavvolgere', 0], [['provò a riavvolgere', 0.8], -0.8], [['>immaginò un inizio.', 0], -0.8], [['>immaginò un inizio.', 0.5], 0],
        ['l’energia oscura,', 0], ['>che cosa siano.', 0.6], [['>che cosa siano.', 0.9], -0.8], [['Lì le nostre', -0.6], -0.8], ['Lì le nostre', 0]],
      vecchie: [[0, 0], ['noi, in piedi', 0], [['>i soli.', 1], 0.85], ['Molti non', 0.85], ['Fred Hoyle', 0]],
      buio: [[0, 0], ['>non lo sa nessuno,', 0], ['>a immaginarlo.', 0.5]] },
    // l'inflazione: la lente raddoppia l'ingrandimento sette volte in quattro secondi, dentro tre trame una dopo l'altra; alla fine le pieghe sono così stirate che lo schermo è liscio (è quello che l'inflazione fa allo spazio). Poi la vampa, e sotto il bianco la lente torna a posto
    vista: { fz: [[0, 1.1], ['Più in là', 0.96], ['>era una nebbia.', 1]], lente: [[0, 0], [['lo spazio sarebbe', -0.5], 0], [['lo spazio sarebbe', 0.9], 0.7], [['lo spazio sarebbe', 2.2], 3], [['>di fila.', -0.1], 7], [['>di fila.', 0.3], 9.6], [['>di fila.', 0.52], 10], [['>di fila.', 0.6], 0]] },
    strati: 3,
    bianco: [...lampo('>immaginò un inizio.', 0.2), ...vampa('>di fila.', 0)],      // il lampo di Lemaître (sotto, lo stacco ai soli) e la vampa che chiude l'inflazione (sotto: la lente torna a posto, la trama se ne va, si salta nella nebbia)
    fermo: [[['lo spazio sarebbe', -0.5], ['>di fila.', 0.6]]],
    buio: [1.4, 6.4],
    foto: { file: '/tools/kosmico/reel/foto/holmdel.jpg', da: ['La prova è arrivata', 0.9], a: ['Era la prima luce,', -0.6], entra: 1.8, esce: 1.8, taglio: [[0, 250, 2793], [1050, 240, 1743]], grado: 'brightness(0.92) contrast(1.06)' },      // dall'antenna intera, piano, fino alla bocca della tromba. Non verso i due uomini sulla piattaforma: la foto è del 1962, e non è detto che siano loro
  }) });
// 3 · «Un inizio, ma diverso». Le immagini non vengono dal film dell'app: sono sculture fatte apposta (diverso.mjs). Le tre registrazioni si tagliano dentro le pause, che si allungano dove l'immagine ha bisogno di tempo:
// la luce che passa sopra il Polo Sud, l'universo che nasce dal nulla, il giro attorno allo specchio.
const altro = () => ({ id: 'origini-3', largo: true, testi: Capitolo, colonna: 'origini-3', missaggio: { pause: 8, cala: 13, scende: 1, sale: 1.3, dopo: 0.1 }, coda: 1, chiusa: 3.4, buioFine: 1.8,
  titolo: 'Un inizio,|ma diverso', quandoTitolo: [1.2, 5.6], doveTitolo: [120, 480], corpo: 112,
  voci: [{ k: 'nba8sya0rd', taglia: [0, 19.8], a: 6.8, dopo: 0.5 }, { k: 'nba8sya0rd', taglia: [19.8, 26.6], dopo: 0.9 }, { k: 'nba8sya0rd', taglia: [26.6, 33.81] },
    { k: 'wh4v7huq2n', taglia: [0, 3.57], prima: 2.8, dopo: 1.4 }, { k: 'wh4v7huq2n', taglia: [3.57, 10.09], dopo: 0.5 }, { k: 'wh4v7huq2n', taglia: [10.09, 18.71] },
    { k: '11dfoohoky4', taglia: [0, 4.3], prima: 2.6, dopo: 0.5 }, { k: '11dfoohoky4', taglia: [4.3, 6.97], dopo: 0.5 }, { k: '11dfoohoky4', taglia: [6.97, 15.6], dopo: 1.3 }, { k: '11dfoohoky4', taglia: [15.6, 19.57], dopo: 2.2 }, { k: '11dfoohoky4', taglia: [19.57, 30.67], dopo: 0.9 }, { k: '11dfoohoky4', taglia: [30.67, 39.95] }],
  cartelli: [
    { da: ['Stephen', -0.1], a: ['>da tempo', 0.3], sopra: 'Stephen Hawking e James Hartle, 1983', testo: 'L’universo senza bordo' },
    { da: ['le leggi', 0.1], a: ['>lo sa dire.', 0.5], sopra: 'John Wheeler e Bryce DeWitt, 1967', testo: 'Una formula senza il tempo' },
    { da: ['di Lewis Carroll,', 0.5], a: ['che funziona', 0.2], sopra: 'Lewis Carroll, 1871', testo: 'Attraverso lo specchio', sotto: 'disegni di John Tenniel', px: 56 },
    { da: ['previsione precisa', 0.1], a: ['>darle torto.', 1.2], sopra: 'L’universo specchio prevede:', testo: 'il neutrino più leggero non pesa nulla', sotto: 'Boyle, Finn e Turok, 2018', px: 60 },
  ],
  parole: [{ da: ['Nulla è', -0.1], a: ['>piccolo uno»', 0.9], greco: 'nulla', sotto: [['dal latino ne, «non», e ullus, '], ['«un piccolo uno»', 'un piccolo']], dove: [150, 520], corpo: 190 }],
  scena: diverso() });
// 4 · «C'era un prima?». Sei registrazioni, tagliate dentro le pause: ogni idea ha bisogno del tempo che ci mette l'immagine a cambiare. Le scene sono in prima.mjs e nella cartella prima/.
const pezzi = (k, ...T) => T.map(([da, a, dopo = 0]) => ({ k, taglia: [da, a], dopo }));
const cera = () => { const voci = [...pezzi('1dl6px05zbv', [0, 4.55, 0.6], [4.55, 6.81, 1.1]),
    ...pezzi('207n1cwu7mu', [0, 2.75, 0.5], [2.75, 9.4, 0.9], [9.4, 26.6, 1.6], [26.6, 34.8, 0.9], [34.8, 40.37, 1.4]),
    ...pezzi('2177ho1ps2o', [0, 7.25, 0.8], [7.25, 17.85, 1.0], [17.85, 27.5, 1.8], [27.5, 43.35, 1.8]),
    ...pezzi('dspf61ylzg', [0, 6.25, 0.7], [6.25, 15.0, 1.1], [15.0, 21.95, 0.9], [21.95, 28.85, 0.7], [28.85, 32.7, 0.9], [32.7, 41.6, 1.2], [41.6, 48.63, 1.8]),
    ...pezzi('e9vojnzh2y', [0, 4.85, 0.6], [4.85, 15.95, 0.9], [15.95, 24.1, 1.3], [24.1, 30.1, 0.9], [30.1, 37.35, 1.6], [37.35, 42.91, 1.5]),
    ...pezzi('136478h20k0', [0, 2.1, 0.8], [2.1, 8.75, 0.7], [8.75, 13.45, 0.7], [13.45, 17.5, 1.0], [17.5, 29.0, 1.4], [29.0, 33.71])]; voci[0].a = 6.8; return { id: 'origini-4', largo: true, testi: Capitolo, colonna: 'origini-4', missaggio: { pause: 8, cala: 13, scende: 1, sale: 1.3, dopo: 0.1, risalti: [[42.7, 44.5, 6], [90.2, 91.6, 7], [107.95, 109.3, 7], [163.85, 165.2, 6], [197.95, 199.5, 9], [201.3, 208.2, 10], [234.75, 236.0, 6], [247.25, 249.0, 6]] }, coda: 1, chiusa: 3.4, buioFine: 1.8,      // risalti: dove Rigel tace e qualcosa nasce; e la corda di Pitagora, che qui è il soggetto
  titolo: 'C’era|un prima?', quandoTitolo: [1.2, 5.6], doveTitolo: [120, 480], corpo: 112, voci,
  cartelli: [
    { da: ['>rimbalzato,', 0], a: ['Zenone', -1.4], sopra: 'Martin Bojowald, 2001', testo: 'Il grande rimbalzo' },
    { da: ['Zenone', 0.3], a: ['e Achille', -0.4], alto: true, sopra: 'Zenone di Elea, V secolo a.C.', testo: 'La dicotomia', sotto: 'in greco, «taglio in due»' },
    { da: ['>si allontanano,', 0.1], a: ['>ricominciano.', 0.4], sopra: 'Khoury, Ovrut, Steinhardt e Turok, 2001–2002', testo: 'Due mondi che si urtano' },
    { da: ['>pirotecnico,', 0.3], a: ['ed era la parola', 1.0], sopra: 'Raffaello, 1509–1511', testo: 'La Scuola di Atene' },
    { da: ['>sui buchi neri,', -0.4], a: ['>per un’altra strada.', 1.3], sopra: 'Roger Penrose, 2006', testo: 'Eone dopo eone', sotto: 'la cosmologia ciclica conforme' },
    { da: ['Gabriele Veneziano,', -0.2], a: ['>dalle corde.', 1.3], sopra: 'Veneziano 1991 · con Maurizio Gasperini 1993', testo: 'Prima, le corde' },
    { da: ['presente che rallenta.', 0.2], a: ['Corda, in greco,', -0.5], testo: 'ha rallentato per quasi otto miliardi di anni', px: 46 },      // poi ha ripreso a correre: lo racconta il capitolo dopo
    { da: ['Pensare il mondo', 0.3], a: ['molto antica.', 0.9], testo: 'Le figure di Chladni', sotto: 'sabbia su una lastra che suona, 1787' },
    { da: ['Universi che nascono', -0.2], a: ['>come figli.', 1.2], sopra: 'Lee Smolin 1992 · Nikodem Popławski 2010', testo: 'Nato in un buco nero' },
  ],
  // sotto ogni parola c'è una cosa che la voce non dice: in Omero aión è la vita (Iliade XVI, 453); i liutai chiamano minugia le corde di budello; in spagnolo il legno è rimasto madera
  parole: [
    { da: ['ecpirosi,', -0.1], a: ['pirotecnico,', -0.95], greco: 'ἐκπύρωσις', font: 'Inter', sotto: [['ekpýrosis'], ['  ·  da pyr, «fuoco»', ['incendio.', 0.1]]], dove: [150, 450], corpo: 150 },
    { da: ['eoni,', -0.1], a: ['>ed eterno.', 0.1], greco: 'αἰών', font: 'Inter', sotto: [['aión'], ['  ·  in Omero era la vita', 'il tempo lunghissimo,']], dove: [150, 450], corpo: 190 },
    { da: ['Corda, in greco,', 0.1], a: ['si facevano le lire.', -0.1], greco: 'χορδή', font: 'Inter', sotto: [['chordé'], ['  ·  per i liutai è «minugia»', ['Corda, in greco,', 0.9]]], dove: [150, 450], corpo: 180 },
    { da: ['materia,', -0.1], a: ['>madre.', 1.0], greco: 'materia', dentro: [5, ['mater,', -0.1]], viaSotto: ['mater,', -0.35], sotto: [['in spagnolo il legno è ancora ', 'il legno vivo', true], ['madera', ['il legno vivo', 0.45]]], dove: [150, 450], corpo: 170 },
  ],
  scena: prima() }; };
// 5 · «Da sempre?». Quattro registrazioni; ogni pezzo ha il suo secondo (`a`), perché qui le immagini hanno un ritmo loro. I tagli cadono a metà delle pause. Le scene sono in sempre.mjs e nella cartella sempre/.
const daSempre = () => { const P = (k, ...T) => T.map(([da, fino, a]) => ({ k, taglia: [da, fino], a })); return { id: 'origini-5', largo: true, testi: Fermo, colonna: 'origini-5', missaggio: { pause: 8, cala: 13, scende: 1, sale: 1.3, dopo: 0.1, risalti: [[56.7, 60.3, 5]] }, coda: 1, chiusa: 5.32,      // dopo «adesso» resta una nota sola: sale un poco, perché si senta che c'è
 
  titolo: 'Da|sempre?', quandoTitolo: [1.2, 5.6], doveTitolo: [120, 480], corpo: 112,
  voci: [...P('fl5ifmzypj', [0, 2.73, 6.4]), ...P('thf1868w7e', [0, 17.95, 11.4], [17.95, 21.3, 30.35], [21.3, 31.9, 34.5], [31.9, 42.24, 46.1]), ...P('sqg503sprd', [0, 18.75, 61.3], [18.75, 21.0, 79.7], [21.0, 29.8, 83.1], [29.8, 37.5, 93.1], [37.5, 48.21, 101.6]), ...P('11olu7jmerm', [0, 9.95, 116.7], [9.95, 14.2, 126.55], [14.2, 19.0, 131.3], [19.0, 23.05, 136.3], [23.05, 32.5, 141.15], [32.5, 35.25, 151.0], [35.25, 46.68, 154.75])],
  cartelli: [
    { da: 12.0, a: 16.6, nudo: true, sopra: 'Albert Einstein, 1917', testo: 'L’universo|immobile' },
    { da: 43.5, a: 46.1, nudo: true, sopra: 'energia oscura', testo: 'quasi il 70%|di tutto' },
    { da: 66.5, a: 71.4, nudo: true, sopra: 'Bondi, Gold e Hoyle, 1948', testo: 'Lo stato|stazionario' },
    { da: 83.3, a: 88.3, sopra: 'un film del 1945', testo: 'Incubi notturni', sotto: 'qui la scena è immaginata' },
    { da: 120.0, a: 126.9, sopra: 'Vilenkin 1983 · Linde 1986', testo: 'L’inflazione|eterna', sotto: 'inflare, in latino: soffiare dentro' },
  ],
  // νῦν ἔστιν ὁμοῦ πᾶν: Parmenide, frammento 8, verso 5
  fermi: [
    { da: 27.6, a: 30.5, prima: 'co', dopo: 'nte' },
    { da: 53.4, a: 60.4, sopra: 'Parmenide, V secolo a.C.', sotto: [['νῦν ἔστιν ὁμοῦ πᾶν', false, true], ['adesso è, tutto insieme', true]] },
    { da: 72.1, a: 78.0, prima: 're' },
    { da: 144.5, a: 150.6, dopo: 'nza', sopra: 'Leibniz, 1710', sotto: [['il posto dove si sta', true]] },
  ],
  note: [{ da: 28.4, a: 32.4, testo: 'Λ, lambda', sotto: 'oggi si scrive così', dove: [1420, 152] }],
  scena: sempre() }; };
// 6 · «E come finirà?». I finali dell'universo sono i modi in cui finisce una musica: si spegne (morendo), si rompe (strappando), ricomincia (da capo); il quarto non avverte. Una riga sola per tutto il capitolo. Le scene sono in finali.mjs e nella cartella finali/.
// Le scritte che stanno sul disegno (oggi, le indicazioni della musica, entropia, il verso di Eliot) le mettono le scene; qui ci sono il titolo, «finis», i nomi dei quattro finali e «stabile».
const comeFinira = () => { const P = (k, ...T) => T.map(([da, fino, a]) => ({ k, taglia: [da, fino], a })); return { id: 'origini-6', largo: true, testi: Fermo, colonna: 'origini-6', missaggio: { pause: 8, cala: 13, scende: 1, sale: 1.3, dopo: 0.1, risalti: [[74.7, 78.2, 4]] }, coda: 1, chiusa: 4.09,      // su «un lamento» il basso scende di una quarta: lì la musica è ciò di cui si parla
  titolo: 'E come|finirà?', quandoTitolo: [0.7, 5.2], doveTitolo: [120, 250], corpo: 112,
  voci: [...P('2iyrfg4zhw', [0, 6.46, 5.6]), ...P('1jz0fxo9a4u', [0, 3.65, 14.6], [3.65, 11.9, 18.65], [11.9, 17.9, 30.1], [17.9, 26.1, 38.3], [26.1, 29.45, 48.0], [29.45, 42.2, 52.85], [42.2, 50.9, 67.6], [50.9, 55.6, 76.5]), ...P('d86k5blf1l', [0, 3.15, 83.5], [3.15, 9.4, 87.15], [9.4, 17.25, 94.3], [17.25, 29.65, 105.05], [29.65, 34.5, 118.05], [34.5, 42.49, 123.7]), ...P('22r877onrlr', [0, 2.9, 134.6], [2.9, 6.85, 137.9], [6.85, 17.25, 142.35], [17.25, 26.3, 153.45])],
  parole: [{ da: 11.7, a: 14.3, greco: 'finis', sotto: [['il confine', 12.6, true]], dove: [1180, 430], corpo: 150 }],
  cartelli: [
    { da: 14.7, a: 18.3, alto: true, nudo: true, sopra: 'Adams e Laughlin, 1997', testo: 'Il grande gelo' },
    { da: 90.5, a: 94.0, alto: true, nudo: true, sopra: 'Robert Caldwell, 2003', testo: 'Il grande strappo' },
    { da: 110.0, a: 114.0, alto: true, nudo: true, sopra: 'Aleksandr Friedmann, 1922', testo: 'Il grande crollo' },
    { da: 135.2, a: 139.0, alto: true, nudo: true, sopra: 'Sidney Coleman, 1977', testo: 'Il vuoto che cambia' },
    { da: 155.2, a: 160.3, y: 870, px: 50, nudo: true, testo: 'Monte d’Accoddi, oggi', sotto: 'l’altare da cui siamo partiti' },      // le stelle lì dietro le spegne la scena (finali/cielo.mjs)
  ],
  note: [{ da: 6.6, a: 11.2, px: 40, testo: 'quanto è grande l’universo', dove: [96, 640] }],      // che cosa misura la linea d'oro: si dice una volta sola
  fermi: [{ da: 140.9, a: 144.0, dopo: 'bile' }],
  scena: finali() }; };

// Le scritte dell'ultimo capitolo: la sera vera, con l'orologio che corre (`orologio`: [minuti dopo le 20, secondo del video, quanti minuti passano in un secondo]), i crediti a gruppi (`crediti`: una riga bianca e, sotto, da dove viene) e il marchio, tutto nella colonna di sinistra, sopra le pietre. In basso resta libero per i riquadri finali di YouTube.
class Coda extends Fermo {
  disegna(t, K) {
    super.disegna(t, K); const { x, r } = this, X = 96, e = (da, a, su = 0.8, giu = 0.6) => dolce((t - da) / su) * (1 - dolce((t - a) / giu)), riga = (a, peso, px, colore, testo, y) => { if (a <= 0.003) return; this._ombra(12, 0.8); x.globalAlpha = a; this._f(peso, px, 0); x.fillStyle = colore; x.fillText(testo, X, y); };
    { const c = r.orologio, a = e(c.da, c.a), m = Math.floor(c.minuto(t)); riga(a, 600, 46, ORO, c.sopra, 190); riga(0.92 * a, 500, 40, BIANCO, `ore 20:${String(m).padStart(2, '0')}`, 246); }
    for (const g of r.crediti) { const a = e(g.da, g.a, 0.6, 0.5); let y = 150; for (const [su, giu] of g.righe) { for (const z of su.split('|')) { riga(0.95 * a, 600, 40, BIANCO, z, y); y += 52; } if (giu) for (const z of giu.split('|')) { riga(0.92 * a, 500, 34, ORO, z, y - 4); y += 44; } y += 26; } }
    { const giu = 1 - dolce((t - r.spento) / 1.7), a = dolce((t - r.marchio) / 1.2) * giu, b = dolce((t - r.marchio - 0.9) / 1.0) * giu; if (a > 0) { x.globalAlpha = a; x.shadowBlur = 0; x.drawImage(this.logo, X - 6, 128, 120, 120); this._f(700, 104, -2.2); this._ombra(14, 0.7); x.fillStyle = BIANCO; x.fillText('Kosmico', X + 138, 224); riga(0.92 * a, 500, 44, BIANCO, 'Illùminati d’immenso', 318); riga(b, 650, 44, ORO, 'kosmico.app', 386); } }
    x.globalAlpha = 1; x.shadowBlur = 0; x.letterSpacing = '0px';
  }
}
// 7 · «Si torna a noi». Dalle quindici idee si torna sulla rampa di Monte d'Accoddi, poi a chi guarda, e alla fine alla sera vera in cui il documentario esce. Le scene sono in noi.mjs e nella cartella noi/
const siTorna = () => { const P = (k, ...T) => T.map(([da, fino, a]) => ({ k, taglia: [da, fino], a })); return { id: 'origini-7', largo: true, testi: Coda, colonna: 'origini-7', missaggio: { pause: 8, cala: 13, scende: 1, sale: 1.3, dopo: 0.1 }, coda: 35.0, chiusa: 0.4,
  titolo: 'Si torna|a noi', quandoTitolo: [1.5, 5.3], doveTitolo: [120, 250], corpo: 112,
  voci: [...P('1gjlhytxcot', [0, 5.0, 7.0], [5.0, 9.3, 12.5], [9.3, 15.8, 17.2], [15.8, 21.25, 24.9], [21.25, 28.15, 30.45]), ...P('1izer1lckya', [0, 2.6, 39.4], [2.6, 13.1, 42.5], [13.1, 18.6, 54.5], [18.6, 24.48, 61.4]), ...P('18m3uhwg3ch', [0, 4.1, 70.5], [4.1, 7.75, 75.6])],
  note: [
    { da: 46.7, a: 53.2, parti: [['idrogeno', '#eef3ff']], sotto: 'sei atomi su dieci', dove: [760, 330] },
    { da: 55.0, a: 61.0, poi: 58.3, parti: [['ossigeno', '#7cc4ff'], [', ', '#f6f4ee', 55.7], ['carbonio', '#ffc463', 55.7], [', ', '#f6f4ee', 56.5], ['azoto', '#c79dff', 56.5], [', ', '#f6f4ee', 57.8], ['un po’ di ferro', '#ff7d4c', 57.8]], sotto: 'quasi tutti gli altri', dove: [760, 330] },      // ogni parola ha il colore delle sue stelle, e arriva con loro
  ],
  orologio: { da: 71.2, a: 88.9, sopra: 'Monte d’Accoddi, 24 gennaio 2027', minuto },
  crediti: [
    { da: 89.9, a: 93.7, righe: [['La voce è fatta|con l’intelligenza artificiale.']] },
    { da: 94.3, a: 101.9, righe: [['Le immagini le ha calcolate Kosmico,|tranne quelle di Raffaello,|di John Tenniel e della NASA.'], ['Le fonti sono nella descrizione.']] },
    { da: 102.5, a: 107.6, righe: [['Grazie a Ercole Contu e a Santo Tinè,|che hanno riportato alla luce|Monte d’Accoddi.']] },
  ],
  marchio: 108.2, spento: 112.3,
  scena: noi }; };
export const ORIGINI = [apertura(false), apertura(true), apertura(true, true), regge(), altro(), cera(), daSempre(), comeFinira(), siTorna()];
