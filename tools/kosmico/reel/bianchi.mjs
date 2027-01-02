// Gli Short sul rimbalzo e sui buchi bianchi. Sono giri continui (vedi giri.mjs): l'ultima immagine è la prima.
// Le immagini vengono dallo stesso motore di «Come è nato l'universo» (kosmico/js/inizioscena.js) e dalla caduta calcolata nel buco nero (iniziocaduta.js, cadutadati.js). Qui si aggiunge una stella che crolla.
// Vero, secondo Einstein: come la gravità piega la luce attorno alla stella e poi attorno al buco nero, a ogni distanza, per chi ci cade dentro. Immaginato: il rimbalzo, e tutto quello che viene dopo.
import { curva } from './regia.mjs';
import { W, H } from './testi.mjs';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const gira3 = (y, p) => { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(p), d = Math.sin(p); return [a, 0, b, -b * d, c, a * d, -b * c, -d, a * c]; };      // come in inizio.js: destra, su, indietro
// una pista: liscia fra i punti [secondo, valore], ferma prima e dopo. `ln`: i valori si muovono a rapporti uguali
// gli istanti dipendono dalle parole: se con una voce più svelta due si scavalcano, la scena si ferma qui invece di girare storta
const pista = (P, ln) => { const S = P.map(([t, v]) => [t, ln ? Math.log(v) : v]); S.forEach((q, i) => { if (!isFinite(q[0]) || !isFinite(q[1]) || (i && q[0] - S[i - 1][0] < 0.015)) throw new Error('istanti scavalcati al punto ' + i + ': ' + P.map((z) => z.map((y) => +(+y).toFixed(3)).join(' → ')).join(' | ')); }); const g = curva(S), t0 = S[0][0], t1 = S[S.length - 1][0]; return (t) => { const v = g(clamp(t, t0, t1))[0]; return ln ? Math.exp(v) : v; }; };

// ------------------------------------------------------------------------------------------- la stella, aggiunta allo shader della caduta
// uStella: quanto è luminosa, quanto è larga (tangente di mezzo angolo), di che colore si vede (kelvin), il suo raggio vero (in orizzonti: quando è piccolo la luce piegata mostra anche un po' del dietro).  uStella2: ora, alone, giro, quanto si vede il cielo
const STELLA = /* glsl */ `
uniform vec4 uPorta;          // la palla di materia al rimbalzo: x incandescente (le macchie scure spariscono), y quanto è aperta (dentro si vede quello che c'è dietro, la nebbia del nuovo universo), z quanto è sottile l'orlo che resta acceso (l'esponente), w quanto è già sfumata (dietro ricompare quello che copriva)
vec3 superficie(vec3 n, float mu, float T, float ora, float passo){
  float f1 = smoothstep(0.55, 0.12, passo * 3.0), f2 = smoothstep(0.55, 0.12, passo * 11.0), f3 = smoothstep(0.55, 0.12, passo * 40.0);          // quando la stella è piccola i particolari più fini di un pixel si sfumano
  float a = mix(0.5, fbm(n * 2.3 + vec3(0.0, ora * 0.10, 4.0)), f1), b = mix(0.5, fbm(n * 6.5 + 2.6 * a + vec3(ora * 0.13, 0.0, 1.0)), f2), c = mix(0.5, vnoise(n * 30.0 + 5.0 * b + vec3(0.0, 0.0, ora * 0.35)), f3), v = pow(1.0 - abs(2.0 * b - 1.0), 5.0) * f2;
  float g = 0.24 * a + 0.46 * b + 0.30 * c, s = pow(1.0 - abs(2.0 * a - 1.0), 6.0) * f1; g = mix(g, 0.58 + 0.4 * (g - 0.5), uPorta.x); s *= 1.0 - uPorta.x;
  return blackbody(clamp(T * (0.66 + 0.68 * g + 0.10 * v - 0.10 * s), 700.0, 40000.0)) * mix(0.42 + 0.58 * pow(mu, 0.6), 1.0, 0.7 * uPorta.x) * (0.2 + 2.6 * g * g + 0.5 * v) * (1.0 - 0.35 * s);
}
vec4 stella(float a, float st, float ct, vec3 et, float px){
  float t = tan(min(a, 3.0) * 0.5), ts = uStella.y, orlo = 2.0 * atan(ts), min1 = 1.6 * px, ra = max(orlo, min1), q = clamp(t / max(ts, 1e-6), 0.0, 1.0), dentro = 1.0 - smoothstep(-0.7, 0.7, (a - ra) / px);
  float ca = sqrt(max(0.0, 1.0 - q * q)), cp = 1.0 - (1.0 - ca) / (1.0 - 1.0 / max(uStella.w, 1.6)), sp = sqrt(max(0.0, 1.0 - cp * cp)); vec3 n = vec3(et.xy * sp, cp); float gi = uStella2.z, cg = cos(gi), sg = sin(gi); n = vec3(cg * n.x + sg * n.z, n.y, cg * n.z - sg * n.x); n = vec3(n.x, 0.94 * n.y + 0.34 * n.z, 0.94 * n.z - 0.34 * n.y);
  vec3 tinta = blackbody(uStella.z), s = superficie(n, ca, uStella.z, uStella2.x, px / max(orlo, px)); float punto = smoothstep(5.0, 1.0, orlo / px); s += tinta * 0.62 * uStella2.y * pow(1.0 - ca, 2.2); s = mix(s, tinta * 1.5, punto);
  float fuori = max(a - ra, 0.0), l1 = max(0.10 * orlo, 2.2 * px), l2 = max(0.55 * orlo, 16.0 * px); vec3 al = tinta * uStella2.y * (0.55 * exp(-fuori / l1) + 0.12 * exp(-fuori / l2));
  return vec4(mix(al, s, dentro) * uStella.x, dentro);
}
`;
function accendi(c) {      // una volta sola: aggiunge la stella allo shader che c'è già
  if (c.uStella) return; const m = c.mesh.material; m.uniforms.uVero = c.u.uVero = { value: 0 }; m.uniforms.uStella = c.uStella = { value: m.uniforms.uStato.value.clone().set(0, 0.01, 4000, 30) }; m.uniforms.uPorta = c.uPorta = { value: m.uniforms.uStato.value.clone().set(0, 0, 6, 0) }; m.uniforms.uStella2 = c.uStella2 = { value: m.uniforms.uStato.value.clone().set(0, 1, 0, 1) };
  for (const [a, b] of [
    ['uniform highp sampler2D uTab', 'uniform vec4 uStella, uStella2; uniform float uVero; uniform highp sampler2D uTab'],
    ['c += l * mix(vec3(1.42, 0.8, 0.62), vec3(1.05, 0.98, 0.9), smoothstep(0.15, 0.9, l)) * (1.0 - velo);', 'c += mix(l * mix(vec3(1.42, 0.8, 0.62), vec3(1.05, 0.98, 0.9), smoothstep(0.15, 0.9, l)), q, uVero) * (1.0 - velo);'],      // `uVero`: le stelle dell'altro universo, dall'ambra ai colori veri
    ['float lo = atan(d.y, d.x) / TAU, la = asin(clamp(d.z, -1.0, 1.0)) / PI, L = log2(max(41.0', 'vec3 dn = d.yzx; float lo = atan(dn.y, dn.x) / TAU, la = asin(clamp(dn.z, -1.0, 1.0)) / PI, L = log2(max(41.0'],      // la nebbia del nuovo universo: il suo polo, dove il disegno si stringe a raggiera, va fuori dallo schermo
    ['void main(){\n  vec2 q0', STELLA + 'void main(){\n  float apre = 0.0; vec2 q0'],
    ['outColor = vec4(col * uStato.z, uStato.z);', 'outColor = vec4(col * uStato.z, uStato.z) * (1.0 - apre);'],
    ['  if (uAria.z > 0.003) col', '  col *= uStella2.w; if (uStella.x > 0.0005){ vec4 s = stella(a, st, ct, et, px) * (1.0 - uPorta.w); col = col * (1.0 - s.a) + s.rgb; if (uPorta.y > 0.0005){ float q = tan(min(a, 3.0) * 0.5) / max(uStella.y, 1e-6); apre = uPorta.y * s.a * (1.0 - pow(clamp(q, 0.0, 1.0), uPorta.z)); } }\n  if (uAria.z > 0.003) col'],
  ]) { if (!m.fragmentShader.includes(a)) throw new Error('shader cambiato: ' + a); m.fragmentShader = m.fragmentShader.replace(a, b); } m.needsUpdate = true;
}

// la nebbia del Big Bang: nell'app un raggio la attraversa in venti passi, e fra un passo e l'altro si vede una trama sottile. In un video c'è tempo di farne il doppio, lunghi la metà
function infittisci(s) {
  let fatto = false; s.F.traverse((o) => { const m = o.material; if (!m || !m.fragmentShader || !m.fragmentShader.includes('dt *= 1.17') || m.fragmentShader.includes('uN * 2')) return; for (const [a, b] of [['i < uN; i++', 'i < uN * 2 + 4; i++'], ['dt = uNeb.w;', 'dt = uNeb.w * 0.45;'], ['dt *= 1.17', 'dt *= 1.082']]) { if (!m.fragmentShader.includes(a)) throw new Error('nebbia cambiata: ' + a); m.fragmentShader = m.fragmentShader.replace(a, b); } m.needsUpdate = true; fatto = true; }); if (!fatto) throw new Error('nebbia non trovata');
}

// ------------------------------------------------------------------------------------------- la scena
// stato(t, K): che cosa si vede in quel secondo, e basta: niente memoria, così i pezzi girati in parallelo combaciano e il giro si chiude.
// Torna { ...valori della scena (iniziostato.js), r: a che distanza dal buco nero siamo (in orizzonti), f: quanto è grande il cerchio nero (parte di mezzo schermo; se manca lo decide l'app), lente: oppure quanto è larga la lente,
//   stella: { luce, f (parte di mezzo schermo), T, R, ora, alone, giro, piena (incandescente, senza macchie), aperta (dentro si vede quello che c'è dietro), orlo (quanto è sottile il bordo acceso), sfuma (da 0, piena, a 1, sparita) }, cielo: quanto si vede il cielo di stelle, rollio: di quanto è girato il cielo attorno al centro, ora: l'orologio del gas, avanti: strada fatta fra le galassie, fy, fp, verso: [giro, altezza] del cielo di stelle, spento: quanto bagliore togliere }
const V = { BC: 1.5 * Math.sqrt(3) };      // le funzioni di cadutadati.js, quando la scena è pronta; largo(r, f): quanto è larga la lente perché il cerchio nero prenda la parte f di mezzo schermo
export const caduta = (stato, { oggetto = null, alto = -0.01, sopra, scintille } = {}) => () => {
  let da, V0, G0;
  return {
    sopra, senzaRincorsa: true,
    prepara: async (K) => {
      const a = K.app, ini = a.inizio; await ini._moduli(); da = ini.da; V0 = await import('/kosmico/js/cadutadati.js'); Object.assign(V, V0, { largo: (r, f) => Math.tan(V0.bordi(r)[r > 1.5 ? 0 : 1] / 2) / (0.158 * f) }); if (K.soloTesti) return;
      a.paused = false; await ini.apri('bianco', false); for (let i = 0; i < 300 && !(ini.attivo && ini.s); i++) await new Promise((y) => setTimeout(y, 100)); if (!ini.attivo) throw new Error('il film non si apre');
      await ini.pronto; if (ini.povera) throw new Error('la rete delle galassie o la mappa della prima luce non si sono caricate'); if (!ini.s.cad) await ini._cadi(); for (let i = 0; i < 300 && !ini.s.cad; i++) await new Promise((y) => setTimeout(y, 100));
      const s = ini.s, c = s.cad; accendi(c); if (scintille) riavvolgi(c); infittisci(s); G0 = c.u.uGal.value.clone(); if (oggetto) s.cambia(s.ogg, ini._cosa(oggetto), true); s.ogg.morf = 1;
      a.paused = true; ini.ripresa = true; a.rigel.stop(); ini.root.style.display = 'none'; document.getElementById('app').style.visibility = 'hidden';
    },
    disegna: (K, t, dt) => {
      const a = K.app; if (K.soloTesti) return a.R.canvas; const R = a.R, s = a.inizio.s, c = s.cad, q = stato(t, K), py = 1 / Math.tan(0.475 * 1.2 / 0.95), px = py * R.cssH / R.cssW, corto = 1 / px;
      const st = { ...a.inizio.sc.VUOTO, vel: 0 }; for (const k in q) if (k in st) st[k] = q[k];
      const r = q.w === undefined ? q.r || 30 : Math.max(4e-4, V0.RAGGIO(q.w)); st.cadw = q.w ?? (q.oltre ? 1 : -1) * V0.OROLOGIO(r); K.r = r; c.u.uVero.value = q.vero || 0; c.u.uCielo.value.y = lerp(1.25, 1.5, q.vivo || 0); c.u.uCielo.value.z = lerp(1.1, 1.5, q.vivo || 0); st.cadl = q.lente || (q.f ? V.largo(r, q.f) : V0.LENTE(st.cadw)); if (K.posa) st.cadl /= K.posa.zoom || 1; K.lente = st.cadl;      // `K.posa`: si sta facendo la copertina (copertine.mjs), il soggetto si ingrandisce e scende per far posto al titolo
      const S = q.stella; c.uStella.value.set(S ? S.luce : 0, S ? Math.max(1e-5, S.an !== undefined ? Math.tan(S.an / 2) : S.f * 0.158 * st.cadl) : 0.01, S ? S.T : 3000, S ? S.R || 99 : 99); c.uStella2.value.set(S ? S.ora || 0 : 0, S ? S.alone ?? 1 : 0, S ? S.giro || 0 : 0, q.cielo ?? 1); c.uPorta.value.set(S ? S.piena || 0 : 0, S ? S.aperta || 0 : 0, S ? S.orlo || 6 : 6, S ? S.sfuma || 0 : 0);
      { const w = q.rollio || 0, C = Math.cos(w), Z = Math.sin(w), g = q.verso ? gira3(...q.verso) : null, e = g ? [g[0], g[3], g[6], g[1], g[4], g[7], g[2], g[5], g[8]] : G0.elements; c.u.uGal.value.set(e[0] * C + e[3] * Z, e[3] * C - e[0] * Z, e[6], e[1] * C + e[4] * Z, e[4] * C - e[1] * Z, e[7], e[2] * C + e[5] * Z, e[5] * C - e[2] * Z, e[8]); if (q.stesso) c.u.uGal2.value.copy(c.u.uGal.value); }      // il cielo gira attorno alla direzione in cui si va, come quando si inclina la testa
      const fy = q.fy ?? 0.4, fp = q.fp ?? 0.06, M = gira3(fy, fp), L = q.avanti || 0, via = [0.31, 0.44, 0.52].map((z, i) => z - M[6 + i] * L); s.via = via; s.cam = via.map((z) => ((z % 1) + 1) % 1); s.fase = 0; s.giro = 0; s.u.uT.value = 40 + t - dt; c.ora = (q.ora ?? t) + 40 - dt; c.trema = t; s.scultura.luce = 0; s.ogg.morf = 1;
      s.passo(st, { R: M, Ro: gira3(q.oy ?? fy * 1.2, q.op ?? -0.55), P: [px, py], h: R.cssH * R.pix, dt, q: 2, max: R.maxPointHW, alto: (q.alto ?? alto) - 2 * (K.posa ? K.posa.giu || 0 : 0), corto, fy: 0, fp: 0, calmo: false, gl: R.gl }); if (q.poi) q.poi(c);
      R.render(0, clamp(q.spento ?? 0.92 * st.cad, 0, 1)); return R.canvas;
    },
  };
};

// ------------------------------------------------------------------------------------------- «E se fossimo nati dentro un buco nero?»
// La voce è quella del film «Nato in un buco nero», già nell'app. Comincia a metà frase, e l'altra metà arriva in fondo: «In un universo più grande del nostro | una stella enorme crolla su se stessa…»
const madre = () => {
  // i secondi sono quelli della voce. `u` è il secondo contato dall'inizio del giro: negli ultimi istanti è negativo, perché la stella che nasce in fondo al video è la stessa che crolla all'inizio
  const r1 = pista([[-2.8, 9000], [-2.2, 1700], [-1.3, 300], [-0.4, 118], [0.3, 88], [1.2, 64], [2.2, 38], [3.2, 24], [4.5, 16], [6.0, 10.5], [6.8, 4.6], [7.3, 1.7], [7.8, 0.7], [8.6, 0.16], [9.8, 0.02], [14.8, 0.01]], true), R1 = pista([[0.95, 30], [1.5, 25], [2.05, 12], [2.5, 4.2], [2.85, 1.95], [3.2, 1.2], [3.7, 1.03]], true);
  const f1 = pista([[3.2, 0.155], [4.5, 0.2], [6.0, 0.28], [6.7, 0.5], [7.2, 0.95], [7.7, 1.7], [8.2, 2.4]], true);
  // la materia, vista da dentro: è ancora lì. Si stringe, si ferma, torna indietro e diventa lo spazio in cui siamo
  const ts = pista([[-2.8, 2350], [0.9, 2350], [1.6, 3000], [2.0, 5200], [2.35, 9500], [2.65, 6400], [2.95, 2900], [3.2, 1750], [3.6, 1100]], true), mf = pista([[8.2, 0.86], [9.6, 0.66], [11.2, 0.48], [12.3, 0.38], [12.9, 0.14], [13.35, 0.035], [13.72, 0.02], [13.95, 0.055], [14.25, 0.2], [14.65, 0.62], [15.05, 1.7], [15.5, 5], [16, 12]], true), mt = pista([[8.2, 1450], [10, 2100], [12, 3300], [13, 7500], [13.5, 11500], [13.75, 10500], [14.05, 6800], [14.5, 4600], [15.1, 3600]], true), ml = pista([[8.1, 0], [9.4, 0.55], [12, 0.95], [13.4, 1.7], [13.8, 2.1], [14.2, 2], [15.5, 1.9]]), bo = pista([[13.9, 1.2], [14.2, 2.6], [14.5, 6], [15, 10], [15.5, 14]], true);
  const T = pista([[13.8, 1e27], [14.3, 1e18], [14.8, 1e14], [15.3, 2e11], [15.8, 1.5e9], [16.5, 6e6], [17.2, 2e5], [17.8, 1.6e4], [18.4, 6500], [19.2, 3600], [20, 2950], [20.8, 2700]], true), muro = pista([[18.9, 0], [19.6, 1.6], [20.8, 5.5]]), nebbia = pista([[14.4, 1], [15.4, 0.75], [16.5, 0.4], [18.2, 0.36], [19.1, 0.6]]), rs = pista([[14.4, 0.05], [19.2, 0.46]]), eta = pista([[19.6, 0.05], [21, 0.32], [22, 0.6]], true), via = pista([[13.7, 0], [14.5, 0.09], [15.3, 0.17], [16.2, 0.235], [17.5, 0.3], [19, 0.365], [20, 0.43], [21, 0.56], [22, 0.7]]);
  const r2 = pista([[20.6, 38], [21.5, 22], [22.4, 12], [23.1, 5.6], [23.55, 2.6], [23.95, 1.05], [24.4, 0.32], [25, 0.05]], true), f2 = pista([[20.6, 0.135], [21.5, 0.18], [22.4, 0.25], [23.1, 0.42], [23.55, 0.72], [23.95, 1.3], [24.4, 2.4]], true);
  return (t, K) => {
    const u = t > 25 ? t - K.D : t;
    if (u < 15.7) {
      const r = r1(u), R = R1(u), g = 1 - Math.sqrt(1 / R), b = R > 1.5 ? R / Math.sqrt(1 - 1 / R) : V.BC, k = b / r, h = k / Math.sqrt(r), an = Math.atan2(1, h) - Math.acos(Math.min(1, k / Math.hypot(1, h))), q = { cad: 1 - dolce((u - 15.1) / 0.5), cadd: 0, r, cielo: dolce((u + 2.2) / 1.7), rollio: -0.045 * u, ora: u };
      const w = dolce((u - 3) / 1.6); q.lente = Math.exp(lerp(Math.log(2.05), Math.log(V.largo(r, f1(u))), w)); if (u > 8) q.cielo = 0;
      if (u < 4.2) q.stella = { luce: dolce((u + 2.6) / 0.5) * Math.min(1, Math.pow(g / 0.29, 1.7)) * 1.1, an, T: ts(u), R: Math.max(R, 1.6), ora: u + 10, alone: 1, giro: 0.05 * u };
      else if (u > 8) q.stella = { luce: ml(u), f: mf(u), T: mt(u), R: 99, ora: u * 1.5, alone: lerp(1, 0.7, dolce((u - 14.1) / 0.6)), giro: 0.1 * u, piena: dolce((u - 12.8) / 0.9), aperta: dolce((u - 13.9) / 0.45), orlo: bo(u) };
      if (u > 13.7) Object.assign(q, { neb: nebbia(u), T: T(u), onde: 0.6 * dolce((u - 15.2) / 1.6), rs: rs(u), avanti: via(u) });
      return q;
    }
    // il nuovo universo si raffredda, la nebbia si apre, si accendono le galassie. Poi un buco nero, e dentro di nuovo il buio
    const c = dolce((t - 20.7) / 0.75);
    return { neb: nebbia(t) * (1 - dolce((t - 19.1) / 1.3)), T: T(t), muro: muro(t), onde: 0.6 * dolce((t - 15.2) / 1.6) * (1 - dolce((t - 18.8) / 0.8)), rs: rs(t), cmb: 0.9 * dolce((t - 18.6) / 0.6) * (1 - dolce((t - 19.7) / 1.1)), cmbr: 1, rete: dolce((t - 19.6) / 0.9), gal: dolce((t - 19.7) / 0.8), a: eta(t), S: lerp(0.7, 1, dolce((t - 19.6) / 2.4)), avanti: via(t),
      cad: c, cadd: 1, r: r2(t), f: f2(t), ora: t, verso: [2.3, -0.5], rollio: 0.05 * t, cielo: 1 - dolce((t - 24.1) / 0.5) };
  };
};

// ------------------------------------------------------------------------------------------- «Che cosa vedresti cadendo in un buco nero»
// I ventotto secondi sono veri: si passa l'orizzonte del buco nero al centro della Via Lattea appena Rigel ha detto «hai ventotto secondi», e l'orologio corre come correrebbe al polso di chi cade dritto. Lo zero cade sulla parola «mezzanotte». Poi il rimbalzo, l'altro universo, e un altro buco nero: si ricomincia davanti al suo orizzonte
const CADI = 42.3625, SECONDI = CADI * 2 / 3, PESO = 0.7138;      // raggio dell'orizzonte diviso la velocità della luce, in secondi (4,30 milioni di Soli); quanto pesa la marea, come un peso appeso ai piedi: PESO/T² chili, per una persona di 70 chili alta 1,80
const PARTE = 1.27, ZERO = PARTE + SECONDI;      // quando si passa l'orizzonte e quando si arriva al centro (secondi del video)
const STR = 1.18;      // il cerchio nero un poco più piccolo che nell'app: sopra ci sta il titolo e sotto i sottotitoli
// quanto è grande il cerchio nero (pixel, su 1080) e dov'è il suo centro: l'anello di luce sta appoggiato sempre alla stessa altezza e crescendo sale, così non finisce mai dietro le parole
const nero = (t) => { const w = (Math.min(t, ZERO) - ZERO) / CADI; return Math.tan(V.bordi(Math.max(4e-4, V.RAGGIO(w)))[1] / 2) / (0.158 * STR * V.LENTE(w)) * 540; }, centro = (t) => { const n = nero(t); return 1302 - n - 14 - 0.24 * (420 - n); };
const ventotto = () => {
  let P; const prepara = (K) => { const q = K.quando, rim = q('rimbalzi,'), esce = q('da un’altra'), nuovo = q('in un universo'), stelle = q('con le sue'), buchi = q('e i suoi'), cade = q('E se cadi'), D = K.D;
    P = { esce, D, su: pista([[ZERO + 1.2, 1 - centro(ZERO) / 960], [rim, 1 - centro(0) / 960]]), buchi: buchi + 0.1, r: pista([[rim + 0.55, 0.004], [esce, 0.3], [esce + 0.7, 1], [nuovo + 0.5, 2.6], [stelle + 0.1, 20], [buchi + 0.1, 3000], [buchi + 0.9, 420], [cade, 46], [lerp(cade, D - 1.4, 0.52), 8], [D - 1.4, 2], [D - 0.75, 1.19], [D - 0.35, 1.055], [D, V.RAGGIO(ZERO / CADI)]], true), lente: pista([[ZERO, 6.811 * STR], [rim + 0.5, 6.811 * STR], [esce, 4.7], [esce + 0.7, 4.3], [nuovo + 0.5, 3.2], [stelle, 2.3], [buchi, 1.909]], true),
      maglia: pista([[ZERO - 0.15, 0], [ZERO + 0.9, 1], [rim + 0.7, 1], [esce + 0.1, 0]]), grana: pista([[ZERO, 13], [ZERO + 2, 6.5], [rim - 1.2, 2.7], [rim + 0.1, 2.25], [rim + 0.9, 5], [esce + 0.4, 12]], true), nebbia: pista([[esce, 0.86], [nuovo, 0.78], [stelle - 0.3, 0.52], [lerp(stelle, buchi, 0.45), 0.2], [buchi - 0.2, 0]]), vero: pista([[buchi - 0.9, 0], [buchi, 1]]), rollio: pista([[esce, 1.1], [buchi, 0.95], [D, 0]]), vivo: pista([[buchi + 0.1, 1], [D - 1, 0]]) }; };
  const su = (t) => (t < ZERO ? 1 - centro(t) / 960 : P.su(t));
  return { stato: (t, K) => {
    if (!P) prepara(K); const giu = t < ZERO, dentro = t < P.buchi, r = giu ? 0 : P.r(t), w = giu ? (t - ZERO) / CADI : (dentro ? 1 : -1) * V.OROLOGIO(r), g = P.maglia(t);
    return { alto: su(t), cad: 1, cadd: 1, w: !giu && t < P.esce && r < 0.0042 ? 0 : w, lente: giu ? STR * V.LENTE(w) : dentro ? P.lente(t) : r > 26 ? 1.909 : V.LENTE(w) * lerp(STR, 1, clamp(Math.log(r / 4) / Math.log(26 / 4), 0, 1)), cads: g, cadz: P.grana(t), cadn: giu || !dentro ? 0 : P.nebbia(t), vero: P.vero(t), vivo: dentro ? 0 : P.vivo(t), rollio: giu ? 0 : P.rollio(t), stesso: true, ora: giu ? t : t - P.D, spento: 0.92 };
  }, sopra: (K, x, t) => {
    const T = Math.min(SECONDI, ZERO - t), via = 1 - dolce((t - ZERO + 0.02) / 0.35), a = dolce((t - 0.05) / 0.35) * via; if (a <= 0 || !K.r) return;
    const cy = 960 * (1 - su(t)) + (K.posa ? K.posa.giu || 0 : 0) * 1920, R = Math.tan(V.bordi(K.r)[1] / 2) / (0.158 * K.lente) * 540, n = clamp(Math.ceil(T - 1e-6), 0, 28), kg = PESO / Math.max(T, 0.004) ** 2, F = 'Manrope, system-ui, sans-serif';
    x.save(); x.globalAlpha = a; x.shadowColor = 'rgba(2,3,10,.8)'; x.shadowBlur = 16; x.textAlign = 'center'; x.lineCap = 'round';
    x.lineWidth = 7; x.strokeStyle = 'rgba(232,196,106,.2)'; x.beginPath(); x.arc(540, cy, R * 0.9, 0, 7); x.stroke(); x.strokeStyle = '#e8c46a'; x.beginPath(); x.arc(540, cy, R * 0.9, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.max(0, T / SECONDI)); x.stroke();
    x.fillStyle = '#f6f4ee'; x.font = '700 ' + 270 + 'px ' + F; x.letterSpacing = '-8px'; x.fillText(String(n), 536, cy + 22); x.letterSpacing = '0px'; x.font = '600 40px ' + F; x.fillText(n === 1 ? 'secondo al centro' : 'secondi al centro', 540, cy + 88);
    const b = dolce((t - K.quando('Il buco nero')) / 0.5); if (b > 0) { x.globalAlpha = a * b; x.font = '500 34px ' + F; x.fillStyle = 'rgba(246,244,238,.78)'; x.fillText('come un peso ai piedi di', 540, cy + 176); x.fillStyle = '#e8c46a'; x.font = '700 62px ' + F; x.fillText(peso(kg), 540, cy + 246); }
    const m = dolce((t - 4.2) / 0.5) * (1 - dolce((t - K.quando('Il buco nero') + 0.6) / 0.5)); if (m > 0) { x.globalAlpha = a * m; x.font = '500 30px ' + F; x.fillStyle = 'rgba(246,244,238,.72)'; x.fillText('se cadi dritto, in un buco nero', 540, cy + 170); x.fillText('che non ruota', 540, cy + 210); }
    x.restore();
  } };
};
const peso = (k) => { const n = (z, d) => z.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }); return k < 0.01 ? n(k * 1000, 1) + ' g' : k < 1 ? n(k * 1000, 0) + ' g' : k < 10 ? n(k, 1) + ' kg' : k < 1000 ? n(k, 0) + ' kg' : n(k / 1000, 0) + ' tonnellate'; };
const V28 = ventotto();

// ------------------------------------------------------------------------------------------- «Che cos'è un buco bianco»
// Un buco nero ripreso col telefono, e poi lo stesso video all'indietro. Il tempo della scena (`tau`) va avanti e torna indietro: gas, scintille e stella dipendono solo da lui, quindi il ritorno è proprio la stessa ripresa al contrario.
// Vero, secondo Einstein: la luce piegata e la strada di chi cade (una geodetica). Immaginato: la luce che esce dal buco bianco.
const COSE = 14, DURA = 5.2, SCIA = 16;      // la stella e tredici scintille; quanto ci mette una a cadere, in secondi della ripresa; di quanti punti è fatta la coda della stella
const POLVERE = /* glsl */ `
uniform vec4 uCose[${COSE}], uCose2[${COSE}], uFlusso, uScia[${SCIA}], uTesta;      // uScia: la stella e la strada che ha appena fatto, già proiettate sullo schermo (posto, luce, larghezza).  uTesta: colore (kelvin), luce
           // uCose: giro, logaritmo del raggio, luce, larghezza in pixel.  uCose2: di quanto cresce il logaritmo del raggio tornando indietro di un radiante, quanto è lunga la coda (radianti), colore (kelvin).  uFlusso: quanto in fretta il gas scivola verso il centro, luce che esce, il suo orologio, quanto si vedono i raggi attorno
vec4 jLoc;      // come cambiano angolo e logaritmo del raggio da un pixel all'altro, lì dove si guarda: così una scintilla è tonda sullo schermo, anche se il disco si vede quasi di taglio
vec3 cose(float az, float r, float ord){
  vec3 c = vec3(0.0); float de = jLoc.x * jLoc.w - jLoc.y * jLoc.z; if (ord > 1.5 || abs(de) < 1e-12) return c; float lr = log(r), pic = ord > 0.5 ? 0.6 : 1.0;
  for (int i = 0; i < ${COSE}; i++){ vec4 k = uCose[i], h = uCose2[i]; if (k.z < 0.002 || (i == 0 && ord < 0.5)) continue; float w = k.w * pic, da = mod(az - k.x + PI, TAU) - PI, dl = lr - k.y; vec2 d = vec2(jLoc.w * da - jLoc.y * dl, jLoc.x * dl - jLoc.z * da) / de; float d2 = dot(d, d) / (w * w), s = mod(k.x - az, TAU);
    float q = (dl - h.x * s) / max(length(jLoc.zw + h.x * jLoc.xy), 1e-6), f = s / h.y, lw = w * mix(0.7, 0.25, clamp(f * 0.35, 0.0, 1.0)); vec3 t = blackbody(h.z);
    c += k.z * pic * (mix(t, vec3(1.0), 0.5) * 3.4 * exp(-d2) + t * 0.6 * exp(-sqrt(d2) * 0.75) + t * 1.6 * exp(-f * 1.5) * exp(-q * q / (lw * lw)) * smoothstep(4.0, 2.4, s)); }
  return c;
}
vec3 scia(vec2 q){
  if (uTesta.y < 0.002) return vec3(0.0); float m = 0.0, s = 0.0; for (int i = 0; i < ${SCIA - 1}; i++){ vec4 a = uScia[i], b = uScia[i + 1]; vec2 ab = b.xy - a.xy, aq = q - a.xy; float h = clamp(dot(aq, ab) / max(dot(ab, ab), 1e-12), 0.0, 1.0), w = mix(a.w, b.w, h), l = mix(a.z, b.z, h), d = length(aq - ab * h) / w; m = max(m, l * exp(-d * d)); s = max(s, l * exp(-d * 0.8)); }
  float d = length(q - uScia[0].xy) / uScia[0].w; vec3 t = blackbody(uTesta.x); return uTesta.y * (mix(t, vec3(1.0), 0.6) * 4.0 * exp(-d * d * 0.8) + t * (0.8 * exp(-d * 0.62) + 0.14 * exp(-d * 0.16)) + t * (1.25 * m + 0.22 * s));
}
float raggi(vec3 et, float l){ float an = atan(et.y, et.x) / TAU, o = uFlusso.z; return 0.55 * textureLod(uRum, vec2(an * 7.0 + 0.1, l * 0.05 - o * 0.035), 1.0).r + 0.45 * textureLod(uRum, vec2(an * 19.0, l * 0.09 - o * 0.08 + 0.4), 0.5).g; }
vec3 nucleo(float q, vec3 et){      // la luce che esce: bianca al centro, dorata verso il bordo, a raggi che scorrono verso fuori
  float n = raggi(et, log(max(q, 0.04))), k = smoothstep(0.30, 1.12, q + 0.55 * (0.5 - n)); return mix(vec3(1.0, 0.985, 0.95) * 3.2, vec3(1.0, 0.72, 0.38) * 1.35, k) * mix(1.0, 0.55 + 0.9 * n, smoothstep(0.15, 0.8, q));
}
`;
function riavvolgi(c) {
  if (c.uFlusso) return; const m = c.mesh.material, V4 = m.uniforms.uStato.value, quattro = () => Array.from({ length: COSE }, () => V4.clone().set(0, 0, 0, 1)); m.uniforms.uCose = c.uCose = { value: quattro() }; m.uniforms.uCose2 = c.uCose2 = { value: quattro() }; m.uniforms.uScia = c.uScia = { value: Array.from({ length: SCIA }, () => V4.clone().set(0, 0, 0, 1)) }; m.uniforms.uTesta = c.uTesta = { value: V4.clone().set(6000, 0, 0, 0) }; m.uniforms.uFlusso = c.uFlusso = { value: V4.clone().set(0, 0, 0, 0) };
  for (const [a, b] of [
    ['float gas(float az, float r, float z, vec2 orma, float lod){', POLVERE + 'float gas(float az, float r, float z, vec2 orma, float lod){'],
    ['float n = textureLod(uRum, vec2(x * 2.0 + k, lr * 0.62', 'float lq = lr + uFlusso.x * (e + 0.3) * 12.0, n = textureLod(uRum, vec2(x * 2.0 + k, lq * 0.62'],
    ['vec2(x * 5.0 - k, lr * 1.9', 'vec2(x * 5.0 - k, lq * 1.9'],
    ['if (r < uFoglio.x || r > uFoglio.y) return vec4(0.0);', 'if (r < 1.01 || r > uFoglio.y) return vec4(0.0);'],
    ['* (0.32 + 1.9 * n * n) * uLuce.y * al, al);', '* (0.32 + 1.9 * n * n) * uLuce.y * al + cose(atan(dot(p, uY), dot(p, uX)), r, ord), al);'],
    ['vec2 q[4], om[4];', 'vec2 q[4], om[4]; vec4 jo[4];'],
    ['length(vec2(dFdx(lr), dFdy(lr)))); }', 'length(vec2(dFdx(lr), dFdy(lr)))); vec3 tp = cross(uN, p); jo[k] = vec4(dot(dFdx(p), tp), dot(dFdy(p), tp), dFdx(lr), dFdy(lr)); }'],
    ['vec4 w = giu ? vec4(0.0) : foglio(', 'jLoc = jo[k]; vec4 w = giu ? vec4(0.0) : foglio('],
    ['  if (uAria.z > 0.003) col', '  col += scia(q0);\n  if (uFlusso.w > 0.001){ float q = a / max(uReg[2].x, 1e-4); if (q > 1.0) col += uFlusso.w * vec3(1.0, 0.77, 0.48) * (0.9 * exp(-(a - uReg[2].x) / px * 0.5) + 0.5 * exp(-(q - 1.0) * 6.0) + 0.3 * exp(-(q - 1.0) * 1.1) * (0.25 + 1.5 * raggi(et, log(q)))); }      // la luce che esce rischiara tutto intorno\n  if (uAria.z > 0.003) col'],
    ['col += c * (j == 0 ? uCielo.w : 1.0);', 'if (j == 2 && uFlusso.y > 0.001) { float b = uFlusso.y, qb = aj[2] / max(uReg[2].x, 1e-4) / (0.16 + 0.84 * b); c += Tr * smoothstep(0.0, 0.2, b) * nucleo(qb, et) * smoothstep(mix(1.3, 3.0, b), mix(0.45, 2.0, b), qb) * mix(smoothstep(0.0, 1.6, lon), 1.0, b); }\n    col += c * (j == 0 ? uCielo.w : 1.0);'],
  ]) { if (!m.fragmentShader.includes(a)) throw new Error('shader cambiato: ' + a); m.fragmentShader = m.fragmentShader.replace(a, b); } m.needsUpdate = true;
}
// La strada di chi arriva da lontano, quasi da fermo e con un po' di giro (geodetica con E = 1 e L = 1,9, in orizzonti): [raggio, angolo] a passi di tempo uguali. Vicino gira una volta in fretta e poi cade
const STRADA = (() => { const L = 1.9, h = 0.02, T = []; let r = 14.6, f = 0; while (r > 1.012 && T.length < 9000) { T.push([r, f]); const v = Math.sqrt(Math.max(1e-6, 1 - (1 - 1 / r) * (1 + L * L / (r * r)))); r -= v * h; f += L / (r * r) * h; } return T; })();
// La stella fa la stessa strada da dieci orizzonti in giù; l'ultimo giro è rallentato, se no in mezzo secondo non si vede
const GIRO = (() => { const A = STRADA.filter((q) => q[0] <= 10.4), n = A.length - 1, f0 = A[0][1], f1 = A[n][1], w = A.map((q, i) => 0.5 * i / n + 0.5 * (q[1] - f0) / (f1 - f0)), B = []; for (let i = 0, k = 0; i <= 600; i++) { while (k < n - 1 && w[k + 1] < i / 600) k++; const e = clamp((i / 600 - w[k]) / Math.max(1e-9, w[k + 1] - w[k]), 0, 1); B.push([lerp(A[k][0], A[k + 1][0], e), lerp(A[k][1], A[k + 1][1], e) - f0]); } return B; })();
const lungo = (T, x) => { const p = clamp(x, 0, 1) * (T.length - 1), i = Math.min(Math.floor(p), T.length - 2), k = p - i, a = T[i], b = T[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }, caso = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// Dove si vede un punto del disco da chi guarda a r0 orizzonti, in caduta libera: si segue la luce piegata (u'' = 1,5 u² − u) e si cerca, dimezzando, il raggio che passa proprio di lì. È la prima immagine, quella che arriva per la strada più corta; il risultato è sul piano della lente
const quanto = (F, b, u0) => { let u = u0, v = Math.sqrt(Math.max(0, 1 / (b * b) - u0 * u0 * (1 - u0))); const N = Math.max(12, Math.ceil(F / 0.05)), h = F / N, a = (x) => 1.5 * x * x - x; for (let i = 0; i < N; i++) { const l1 = a(u), k2 = v + h / 2 * l1, l2 = a(u + h / 2 * v), k3 = v + h / 2 * l2, l3 = a(u + h / 2 * k2), k4 = v + h * l3, l4 = a(u + h * k3); u += h / 6 * (v + 2 * k2 + 2 * k3 + k4); v += h / 6 * (l1 + 2 * l2 + 2 * l3 + l4); if (u > 1.2) return 9; } return u; };
const vedi = (c, r, az, r0) => { const X = c.u.uX.value, Y = c.u.uY.value, C = Math.cos(az), Z = Math.sin(az), x = C * X.x + Z * Y.x, y = C * X.y + Z * Y.y, z = C * X.z + Z * Y.z, s = Math.max(1e-6, Math.hypot(x, y)), F = Math.atan2(s, z), u0 = 1 / r0; let a = 1e-4, b = 0.99999 / (u0 * Math.sqrt(1 - u0)); for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (quanto(F, m, u0) > 1 / r) a = m; else b = m; }
  const k = (a + b) / 2 / r0, q = k / Math.sqrt(r0), t = Math.tan((Math.atan2(1, q) - Math.acos(Math.min(1, k / Math.hypot(1, q)))) / 2); return [x / s * t, y / s * t]; };
// Dove sono, al tempo `tau`, la stella e le scintille. La stella entra a −0,5 e sparisce a 5,5: vicino all'orizzonte la sua luce arriva sempre più rossa e più fioca
const spargi = (c, tau, luce, grande, r0 = 30) => {
  for (let i = 1; i < COSE; i++) { const z = tau / DURA + i / (COSE - 1), n = Math.floor(z), x = z - n, [r, f] = lungo(STRADA, x), [r1, f1] = lungo(STRADA, Math.max(0, x - 0.05)), s = Math.max(0.004, f - f1), g = caso(i * 3.7 + n * 5.3);
    c.uCose.value[i].set((((TAU * caso(i + 31 * n) + f) % TAU) + TAU) % TAU, Math.log(r), luce * dolce((13.6 - r) / 2.2) * Math.pow(Math.max(0, 1 - 1.012 / r), 0.8) * (0.22 + 0.3 * g), (5 + 2.5 * g) * grande); c.uCose2.value[i].set(Math.log(r1 / r) / s, s, 2300 + 2600 * g * g, 0); }
  const x = (tau + 0.5) / 6, vista = luce * dolce(x / 0.05) * dolce((1 - x) / 0.03), px = c.u.uLente.value.z * Math.tan(0.6) / 1920, [r, f] = lungo(GIRO, x), rosso = Math.sqrt(Math.max(0.02, 1 - 1 / r)), az = -0.72 + f; c.uTesta.value.set(12500 * rosso, vista > 0.002 ? vista * Math.pow(rosso, 1.6) : 0, 0, 0); if (vista <= 0.002) { c.uCose.value[0].z = 0; return; }
  for (let j = 0; j < SCIA; j++) { const y = x - 0.011 * j, [a, b] = lungo(GIRO, y), v = vedi(c, a, -0.72 + b, r0), e = 1 - j / (SCIA - 1); c.uScia.value[j].set(v[0], v[1], e * e * dolce(y / 0.05), px * grande * lerp(2.5, 11, e)); }
  const [r1, f1] = lungo(GIRO, Math.max(0, x - 0.08)), s = Math.max(0.004, f - f1); c.uCose.value[0].set(((az % TAU) + TAU) % TAU, Math.log(r), vista * Math.pow(rosso, 1.6) * 0.9, 9 * grande); c.uCose2.value[0].set(Math.log(r1 / r) / s, s, 12500 * rosso, 0);      // le sue altre immagini, quelle che la luce porta girando attorno al buco
};

const contrario = () => {
  const M = madre(); let P;
  const prepara = (K) => { const q = K.quando, D = K.D, im = q('Immagina'), gua = q('e poi di guardare'), luce = q('nemmeno la luce'), form = q('Le formule'), fun = q('perché funzionano'), altro = q('nell’altro senso'), ness = q('Nessuno, però'), forse = q('e forse non'), epp = q('Eppure'), big = q('Big Bang'), usc = q('Vedresti uscire'), fuori = q('Da lì è venuto'), torna = q('e indietro non'), qual = q('E qualcuno pensa'), iniz = q('all’inizio'), questo = q('sia stato questo');
    P = { D, im, gua, luce, form, fun, altro, ness, forse, epp, big, fuori, torna, qual, iniz, questo, via: epp + 1.9, cambio: questo + 0.25,
      tau: pista([[-1, 4.1], [0, 3.2], [im + 0.15, 0], [gua - 0.35, 6.2], [gua + 0.55, 6.4], [gua + 1.1, 6.15], [usc - 0.1, 5.6], [luce + 0.9, 0], [form + 0.7, -0.5], [altro - 0.1, 2.6], [altro + 1.6, 1.6], [ness + 3.4, -3]]), tau2: pista([[questo - 1, 5.5], [D - 1, 4.1], [D, 3.2], [D + 1, 2.3]]),
      bianco: pista([[0, 1], [im - 0.5, 1], [im + 0.7, 0], [gua + 1.6, 0], [luce, 0.85], [luce + 0.7, 1], [form + 0.2, 1], [form + 1.4, 0], [altro + 0.2, 0], [altro + 1.7, 1]]), r: pista([[ness - 0.2, 30], [forse + 0.2, 1500], [forse + 1.2, 9000]], true),
      u: pista([[epp + 1.9, 12.9], [big - 0.2, 13.72], [big + 0.75, 15.1], [fuori + 0.4, 17.2], [torna, 19.5], [qual, 21.4], [qual + 0.9, 21.9], [iniz - 0.6, 19.9], [iniz - 0.02, 17.0], [iniz + 0.32, 15.4], [questo - 0.1, 14.62], [questo + 0.25, 14.4], [questo + 1, 14.33]]), gg: pista([[qual + 0.9, 0], [iniz - 0.6, 13.1], [iniz - 0.2, 13.8], [questo + 1, 13.8]]) }; };
  return { stato: (t, K) => {
    if (!P) prepara(K); const D = P.D, dopo = t >= P.cambio;
    if (t < P.via || dopo) {      // il buco nero, e lo stesso buco nero all'indietro
      const tau = dopo ? P.tau2(t) : P.tau(t), r = dopo || t < P.ness - 0.2 ? 30 : P.r(t), pic = 30 / r, b = dopo ? 1 : P.bianco(t), acc = dopo ? dolce((t - P.cambio - 0.05) / 0.75) : 1 - dolce((t - P.ness - 1.1) / 1.3), palla = dopo ? 1 - dolce((t - P.cambio) / 0.55) : 0;
      return { alto: 0.012, cad: 1, cadd: Math.max(0.004, acc), r, lente: V.largo(30, 0.3), ora: tau * 1.6, rollio: 0.022 * (dopo ? t - D : t), cielo: dopo ? dolce((t - P.cambio) / 0.7) : 1 - dolce((t - P.epp) / 1.6), stella: palla > 0 ? sfera(t, palla) : null, spento: 0.86,
        poi: (c) => { c.u.uFoglio.value.w = 0.42; c.u.uLuce.value.x = 3700; c.u.uLuce.value.y *= 0.62; { const l = b * (dopo ? 1 : dolce(pic / 0.02)); c.uFlusso.value.set(0.05, l, -tau, l * (dopo ? dolce((t - P.cambio) / 0.7) : 1)); } spargi(c, tau, acc, Math.min(1, Math.pow(pic, 0.7)), r); } };
    }
    // il Big Bang, e poi il suo film che torna indietro fino alla palla di luce da cui era uscito
    const u = P.u(t), q = M(u, K), chiude = t > P.qual + 1 ? dolce((t - P.questo + 0.6) / 0.6) : 0; q.alto = 0.012; q.cad = u > 16 ? 0 : q.cad; q.poi = (c) => { c.u.uFoglio.value.w = 1.3; c.uFlusso.value.set(0, 0, 0, 0); spargi(c, 0, 0, 1); };
    if (q.stella) { q.stella.luce *= dolce((t - P.via) / 1.1); if (chiude > 0) { const z = sfera(t, 1), S = q.stella; S.aperta *= 1 - chiude; S.piena = 1; S.luce = lerp(S.luce, z.luce, chiude); S.T = Math.exp(lerp(Math.log(S.T), Math.log(z.T), chiude)); S.alone = lerp(S.alone, z.alone, chiude); S.f = Math.exp(lerp(Math.log(S.f), Math.log(z.f), dolce((t - P.questo + 0.35) / 0.55))); S.ora = z.ora; S.giro = z.giro; } }
    return q;
  }, sopra: (K, x, t) => sopraContrario(K, x, t, P) };
};
const sfera = (t, k) => ({ luce: 1.9, sfuma: 1 - k, f: 0.3, T: 6200, R: 99, ora: t * 1.5, alone: 0.9, giro: 0.1 * t, piena: 1, aperta: 0, orlo: 6 });

// le scritte: la ripresa del telefono, la barra che torna indietro, la formula che resta la stessa mentre la freccia del tempo si gira, gli anni che si riavvolgono
function sopraContrario(K, x, t, P) {
  if (!P) return; const F = 'Manrope, system-ui, sans-serif', ORO = '#e8c46a', BIANCO = '#f6f4ee', fra2 = (a, b, s = 0.35) => dolce((t - a) / s) * (1 - dolce((t - b + s) / s)), Y = 1262, A = 150, B = 930; x.save(); x.lineCap = x.lineJoin = 'round'; x.shadowColor = 'rgba(2,3,10,.85)'; x.shadowBlur = 14; x.textBaseline = 'alphabetic';
  const tri = (cx, cy, l, v) => { x.beginPath(); x.moveTo(cx + v * l * 0.6, cy); x.lineTo(cx - v * l * 0.4, cy - l * 0.62); x.lineTo(cx - v * l * 0.4, cy + l * 0.62); x.closePath(); x.fill(); };
  const barra = (p, icona, testo, a) => { x.globalAlpha = a; x.lineWidth = 9; x.strokeStyle = 'rgba(246,244,238,.32)'; x.beginPath(); x.moveTo(A, Y); x.lineTo(B, Y); x.stroke(); x.strokeStyle = ORO; x.beginPath(); x.moveTo(A, Y); x.lineTo(lerp(A, B, p), Y); x.stroke(); x.fillStyle = BIANCO; x.beginPath(); x.arc(lerp(A, B, p), Y, 17, 0, 7); x.fill();
    if (icona === 'ferma') { x.fillRect(A, Y - 78, 11, 38); x.fillRect(A + 21, Y - 78, 11, 38); } else { tri(A + 14, Y - 59, 32, -1); tri(A + 42, Y - 59, 32, -1); } x.font = '600 38px ' + F; x.textAlign = 'right'; x.fillText(testo, B, Y - 46); };
  const min = (s) => '0:0' + Math.max(0, Math.floor(s + 1e-3)), rec = fra2(3.95, P.gua - 0.05), film = fra2(P.gua + 0.05, P.form - 0.05), freccia = fra2(P.form + 0.1, P.ness - 0.1, 0.45), anni = fra2(P.qual + 0.7, P.questo + 0.2, 0.4);
  if (rec > 0) { const l = 74, [a, b, c, d] = [84, 620, 996, 1306]; x.globalAlpha = 0.92 * rec; x.strokeStyle = BIANCO; x.lineWidth = 6; for (const [px, py, sx, sy] of [[a, b, 1, 1], [c, b, -1, 1], [a, d, 1, -1], [c, d, -1, -1]]) { x.beginPath(); x.moveTo(px + sx * l, py); x.lineTo(px + sx * 16, py); x.quadraticCurveTo(px, py, px, py + sy * 16); x.lineTo(px, py + sy * l); x.stroke(); }
    x.fillStyle = '#ff453a'; x.beginPath(); x.arc(136, 682, 15, 0, 7); x.fill(); x.fillStyle = BIANCO; x.font = '700 38px ' + F; x.textAlign = 'left'; x.fillText('REC', 166, 696); x.font = '600 38px ' + F; x.textAlign = 'right'; x.fillText(min(P.tau(t)), 948, 696); }
  if (film > 0) { const p = clamp(P.tau(t) / 6.4, 0, 1); barra(p, t < P.gua + 0.9 ? 'ferma' : 'indietro', min(p * 6.4), film); }
  if (freccia > 0) { const v = lerp(1, -1, dolce((t - P.altro + 0.05) / 0.5)), m = (A + B) / 2, h = 300; x.globalAlpha = freccia; x.strokeStyle = x.fillStyle = ORO; x.lineWidth = 7; x.beginPath(); x.moveTo(m - h, Y); x.lineTo(m + h, Y); x.stroke(); const cx = m + v * h; x.beginPath(); x.moveTo(cx - v * 34, Y - 28); x.lineTo(cx + v * 4, Y); x.lineTo(cx - v * 34, Y + 28); x.stroke(); x.fillStyle = BIANCO; x.font = '600 40px ' + F; x.textAlign = 'center'; x.fillText('tempo', m, Y - 34); formula(x, 540, 520, freccia); }
  if (anni > 0) { const s = P.gg(t); barra(1 - s / 13.8, 'indietro', s < 0.05 ? 'oggi' : s.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' miliardi di anni fa', anni); }
  x.restore();
}
// l'equazione di Einstein, senza il termine cosmologico: a sinistra come si piega lo spaziotempo, a destra quello che c'è dentro. Cambiando segno al tempo resta la stessa
function formula(x, cx, y, a) {
  const S = '"Liberation Serif", "Times New Roman", serif', pezzi = [['G', 'i', 128, 0], ['μν', 'i', 64, 34], [' = ', 'n', 112, 0], ['/', '8πG', 'c⁴'], [' ', 'n', 40, 0], ['T', 'i', 128, 0], ['μν', 'i', 64, 34]]; x.globalAlpha = a; x.fillStyle = '#f6f4ee'; x.strokeStyle = '#f6f4ee'; x.textAlign = 'left';
  const f = (st, px) => { x.font = (st === 'i' ? 'italic ' : '') + `400 ${px}px ${S}`; }, larga = (p) => { if (p[0] === '/') { f('i', 78); return Math.max(x.measureText(p[1]).width, x.measureText('c4').width) + 20; } f(p[1], p[2]); return x.measureText(p[0]).width; }; let X = cx - pezzi.reduce((s, p) => s + larga(p), 0) / 2;
  for (const p of pezzi) { const l = larga(p); if (p[0] === '/') { x.textAlign = 'center'; f('i', 78); x.fillText(p[1], X + l / 2, y - 58); x.fillText('c', X + l / 2 - 12, y + 52); f('n', 46); x.fillText('4', X + l / 2 + 22, y + 22); x.lineWidth = 5; x.beginPath(); x.moveTo(X + 4, y - 36); x.lineTo(X + l - 4, y - 36); x.stroke(); x.textAlign = 'left'; } else { f(p[1], p[2]); x.fillText(p[0], X, y + p[3]); } X += l; }
}
const VCO = contrario();

export const BIANCHI = [
  { id: 'madre', giro: true, rubrica: 'Come è nato l’universo', nota: 'un’ipotesi, per ora senza prove', titolo: 'E se fossimo nati|dentro un buco nero?', titoloFine: 3.7, colonna: 'giro', invito: ['Il film è nell’app', 'kosmico.app', 'È gratis: il link è nel profilo'], invitoDa: 20.9,
    voci: [{ k: 'ci5w78p3eu', taglia: [2.15, 6.24], dopo: 0.4 }, { k: '1asm5p5h5b2', taglia: [0, 11.88], dopo: 0.4 }, { k: 'vxivqn60zc', taglia: [0, 8.41], dopo: 0.41 }, { k: 'ci5w78p3eu', taglia: [0, 2.15] }], oro: ['buco nero.', 'rimbalza', 'altro universo.'], velo: pista([[14.6, 0], [15.3, 0.5], [19.8, 0.5], [20.7, 0]]),
    scena: caduta(madre()) },
  { id: 'ventotto', giro: true, rubrica: 'Buchi bianchi', nota: 'la caduta è calcolata, l’uscita è un’ipotesi', titolo: 'Se cadi qui dentro|hai 28 secondi', titoloFine: 3.7, colonna: 'giro', invito: ['La caduta è nell’app', 'kosmico.app', 'È gratis: il link è nel profilo'], invitoDa: 'C’è chi pensa',
    voci: [{ k: 'ventotto5', taglia: [2.7, 4.23], dopo: 0.55 }, { k: 'ventotto1', dopo: 0.6 }, { k: 'ventotto3', dopo: 0.9 }, { k: 'ventotto2', dopo: 0.9 }, { k: 'ventotto4', dopo: 0.5 }, { k: 'ventotto5', taglia: [0, 2.7] }], oro: ['Lattea,', 'mezzanotte.', 'elefante.', 'rimbalzi,', 'nuovo,'],
    velo: 0.55,
    scena: caduta(V28.stato, { sopra: V28.sopra }) },
  { id: 'contrario', giro: true, rubrica: 'Buchi bianchi', nota: 'le formule lo permettono, nessuno l’ha visto', titolo: 'Che cos’è|un buco bianco', titoloFine: 3.4, colonna: 'giro', invito: ['Il film è nell’app', 'kosmico.app', 'È gratis: il link è nel profilo'], invitoDa: 'Da lì è venuto',
    voci: [{ k: 'contrario4', taglia: [5.3, 8.3], dopo: 0.5 }, { k: 'contrario1', dopo: 0.6 }, { k: 'contrario2', dopo: 0.7 }, { k: 'contrario3', dopo: 0.7 }, { k: 'contrario4', taglia: [0, 5.3] }], oro: ['all’indietro.', 'Bang.', 'contrario.'],
    velo: 0.5,
    scena: caduta(VCO.stato, { sopra: VCO.sopra, scintille: true }) },
];
