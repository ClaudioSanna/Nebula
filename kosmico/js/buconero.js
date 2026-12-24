// Buchi neri: la ricostruzione teorica, calcolata raggio per raggio.
// Per ogni punto dello schermo si segue la luce all'indietro nello spazio curvo attorno a un buco nero che non ruota (metrica di Schwarzschild).
// Con u = raggio dell'orizzonte / distanza e φ = angolo percorso attorno al centro, la luce obbedisce a u″ = −u + 3/2 u²: il primo termine da solo è una retta, il secondo è la gravità.
// Se il raggio arriva a u = 1 è caduto dentro (l'ombra); se torna a u = 0 è fuggito e mostra il cielo da cui veniva; ogni volta che attraversa il piano del disco ne raccoglie la luce.
// L'arco sopra l'ombra, l'anello sottile e il cielo deformato non sono disegnati: escono da quella formula.
import * as THREE from 'three';
import { COMMON, SKY_VERT } from './shaders.js';
import { CIELO, rumore, liscio, quadro, STRATO } from './lente.js';
import * as A from './astro.js';
import { AU, TAU, smoothstep, clamp, vnorm, vcross, vdot, vscale, vadd, vsub } from './util.js';
import { BUCHI, R_SOLE, rs, assi, compagna, immagine } from './buchidati.js';

const B_OMBRA = 2.598076;                         // l'ombra appare grande 2,6 volte l'orizzonte: 3√3/2
const FOGLI = { essenziale: 1, equilibrata: 3, cinema: 5, ultra: 5 };
const CICLO = 26;                                 // s: ogni quanto il disegno del gas si rinnova (se no si avvolgerebbe all'infinito, perché dentro gira più in fretta che fuori)

const FRAG = /* glsl */ `${COMMON}
in vec3 vDir;
uniform vec3 uC, uN, uX, uY;     // spazio della vista: verso il buco nero, asse del disco, due direzioni nel piano del disco
uniform mat3 uGal;               // vista → coordinate galattiche
uniform float uU0, uMix, uDop, uPxA, uFoto, uFotoK;   // orizzonte / distanza della camera; opacità dello strato; effetto Doppler; angolo di un pixel; quanto somiglia all'immagine dell'Event Horizon Telescope e quanto è esposta
uniform vec4 uDisco, uLuce;      // r0, r1, spessore, opacità · temperatura, forza, tipo, velocità angolare sul bordo interno
uniform vec4 uEta;               // le due età del disegno del gas e i loro semi
uniform vec4 uMacchie[2];        // punti caldi: raggio, angolo, età, forza
uniform vec4 uStella, uStellaC, uStellaP; uniform vec2 uScala;   // la stella compagna: posizione rispetto al buco nero e raggio; colore e quanto è piena; luce di quando è un punto e sua distanza da chi guarda · distanza della camera e raggio dell'orizzonte, nella stessa unità
uniform vec4 uPunto;             // il buco nero quando è più piccolo di un pixel: colore, quanto
uniform vec4 uCielo;             // stelle: quante, quanto; fascia: quanto, tipo
uniform int uFogli;
uniform sampler2D uRum, uSky;
const float CURVA = 0.6;         // la luce vera cambia di cento volte da un lato all'altro del disco: nessuno schermo la contiene, quindi si comprime (come farebbe una pellicola)
layout(location = 0) out vec4 outColor;

// il gas: un disegno di filamenti che gira più in fretta all'interno (Keplero). Due copie sfasate si danno il cambio, così non si avvolge mai troppo
float gas(float az, float r, float z, float lod){
  float w = uLuce.w * pow(3.0 / max(r, 2.0), 1.5), lr = log(r), s = 0.0;
  for (int a = 0; a < 2; a++){
    float e = a == 0 ? uEta.x : uEta.y, k = a == 0 ? uEta.z : uEta.w;
    float x = (az - w * (e + 0.3) * ${CICLO.toFixed(1)}) / TAU;
    float n = textureLod(uRum, vec2(x * 2.0 + k, lr * 0.62 + k * 5.0 + z), lod).r;
    float m = textureLod(uRum, vec2(x * 5.0 - k, lr * 1.9 + k * 3.0 - z), lod + 1.0).g;
    s += (1.0 - abs(2.0 * e - 1.0)) * (0.62 * n + 0.38 * m);
  }
  return s;
}
// la luce raccolta attraversando un foglio del disco: colore già smorzato, opacità
vec4 foglio(vec3 p, float u, float v, float b, float Lz, float cammino, float z, float ord){
  float r = 1.0 / u; if (r < uDisco.x || r > uDisco.y) return vec4(0.0);
  float az = atan(dot(p, uY), dot(p, uX)), n = gas(az, r, z, ord);
  // quanto cambia l'energia della luce (e il colore): il gas che viene verso di noi è più azzurro e luminoso, quello che si allontana più rosso e fioco; la gravità arrossa tutto
  float g;
  if (r >= 3.0) g = sqrt(1.0 - 1.5 * u) / (1.0 - uDop * sqrt(0.5 * u * u * u) * Lz);
  else { float q = 1.0 - u, ur = -sqrt(max(0.0, 0.8888889 - q * (1.0 + 3.0 * u * u))); g = q / max(0.02, 0.9428090 - uDop * (Lz * 1.7320508 * u * u * q + v * b * ur)); }      // sotto l'ultima orbita stabile il gas cade a spirale
  g /= sqrt(1.0 - uU0);
  float T, d;
  if (uLuce.z < 0.5){ // disco sottile: temperatura di Shakura e Sunyaev, nulla sul bordo interno
    T = uLuce.x * pow(max(1e-5, u * u * u * (1.0 - sqrt(3.0 * u))) / 0.0020999, 0.25);
    d = smoothstep(3.0, 3.5, r) * (0.22 + 1.6 * n * n + 0.3 * n);
  } else {            // gas rado e caldissimo, che continua fin quasi all'orizzonte
    T = uLuce.x * pow(3.4 / max(r, 2.2), 0.46);
    d = smoothstep(1.05, 2.6, r) * pow(4.0 / max(r, 3.0), 0.9) * (0.1 + 2.1 * n * n);
  }
  d *= (1.0 - smoothstep(0.45 * uDisco.y, uDisco.y, r + 5.0 * (n - 0.5))) * (1.0 - smoothstep(0.78 * uDisco.y, 0.99 * uDisco.y, r));
  float luce = uLuce.z < 0.5 ? (0.16 + 2.3 * n * n) * pow(4.0 / r, 0.35) : 0.32 + 1.9 * n * n;
  for (int i = 0; i < 2; i++){ vec4 m = uMacchie[i]; if (m.w <= 0.0) continue;    // un punto caldo, stirato via via dalla rotazione
    float da = az - m.y - uLuce.w * (pow(3.0 / max(r, 2.0), 1.5) - pow(3.0 / m.x, 1.5)) * m.z; da -= TAU * floor(da / TAU + 0.5);
    float k = m.w * exp(-pow((r - m.x) / 0.55, 2.0) - pow(da / 0.42, 2.0)); luce += 3.2 * k; d += 0.9 * k; T *= 1.0 + 0.16 * k; }
  luce *= 1.0 - 0.94 * uFoto * smoothstep(2.6, 6.5, r);      // nelle onde radio della foto brilla quasi solo il gas più vicino
  float al = 1.0 - exp(-uDisco.w * d * cammino);
  float Tg = clamp(T * g, 900.0, 60000.0); vec3 c = blackbody(Tg) * pow(planckRatio(Tg, uLuce.x).y, CURVA);
  return vec4(c * luce * uLuce.y * al, al);
}

${CIELO}

// segue un raggio: colore raccolto, quanta luce passa (T), verso che punto del cielo è fuggito (o) e dopo quanto giro (fine; −1 = caduto dentro)
// Il disco ha uno spessore. Visto dall'alto bastano pochi fogli a latitudini fisse, nitidi, che scorrono uno sull'altro; di taglio il raggio resta dentro lo spessore e si raccoglie la luce a piccoli passi (taglio)
vec3 raggio(vec3 d, bool taglio, out vec3 o, out vec3 p0, out float T, out float fine){
  vec3 er = -uC; float ct = dot(d, uC); vec3 et = d + uC * -ct; float st = max(length(et), 1e-6); et /= st;
  float u = uU0, v = u * sqrt(1.0 - u) * ct / st, b = st / (u * sqrt(1.0 - u));          // b: a che distanza passerebbe il raggio se andasse dritto
  float an = dot(uN, er), bn = dot(uN, et), R = max(sqrt(an * an + bn * bn), 1e-5), sg = an >= 0.0 ? 1.0 : -1.0, f1 = atan(abs(an), -sg * bn);
  if (b > 150.0 && uU0 < 0.0066){       // passa lontano: la gravità lo piega appena, e basta la formula di Einstein per la deviazione
    T = 1.0; fine = atan(st, -ct) + (1.0 + ct) * (1.0 + 1.4726 / b) / b; o = cos(fine) * er + sin(fine) * et; p0 = b * (sin(fine) * er - cos(fine) * et); return vec3(0.0); }
  float Lz = -b * dot(cross(er, et), uN);
  float fi = 0.0; vec3 col = vec3(0.0); T = 1.0; fine = -1.0;
  bool disco = uDisco.y > 0.0; int k = 0, j = -1, n = taglio ? 14 : uFogli; float bersaglio = -1.0, a = 0.0, z = 0.0, hd = uDisco.z, da = 2.0 * asin(min(1.0, 2.3 * hd / R)) / float(n);
  float tremo = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < 110; i++){
    if (disco && bersaglio <= fi) for (int q = 0; q < 16; q++){       // il prossimo punto, dentro lo spessore del disco, in cui il raggio ne raccoglie la luce
      j++; if (j >= n){ j = 0; k++; }
      if (taglio) a = da * (float(j) + tremo - 0.5 * float(n)); else { z = n == 1 ? 0.0 : 2.0 * float(j) / float(n - 1) - 1.0; a = asin(clamp(1.3 * hd * z / R, -0.999, 0.999)); }
      bersaglio = f1 + PI * float(k) + a; if (bersaglio > fi + 1e-5) break;
    }
    float h = 0.2; bool arriva = disco && bersaglio - fi <= h; if (arriva) h = bersaglio - fi;
    float a1 = u * (1.5 * u - 1.0), p2 = u + 0.5 * h * v + 0.125 * h * h * a1, a2 = p2 * (1.5 * p2 - 1.0), p3 = u + h * v + 0.5 * h * h * a2, a3 = p3 * (1.5 * p3 - 1.0);
    float un = u + h * v + h * h * (a1 + 2.0 * a2) / 6.0, vn = v + h * (a1 + 4.0 * a2 + a3) / 6.0;      // un passo di Runge-Kutta-Nyström
    if (un <= 0.0){ float C = v * v + u * u - u * u * u, w = sqrt(max(1e-9, C - u * u)); fine = fi + atan(u, w) - 0.5 * (w + C / w - 2.0 * sqrt(C)); break; }   // fuggito verso il cielo: l'angolo che manca, con la prima correzione della gravità
    fi += h; u = un; v = vn;
    if (u >= 1.0) break;                                                                               // caduto oltre l'orizzonte
    if (arriva){
      float lat = R * sin(a), S = min(sqrt(1.0 + v * v / (u * u * (1.0 - u))), 30.0), F = S / max(R * cos(a), 0.12);
      float cammino = taglio ? exp(-0.5 * lat * lat / (hd * hd)) * da * S / (2.507 * hd) : min(F, 9.0) * exp(-1.2 * z * z) * (n == 1 ? 1.0 : n == 3 ? 0.62 : 0.4);
      vec4 q = foglio(cos(fi) * er + sin(fi) * et, u, v, b, Lz, cammino, (k % 2 == 0 ? -sg : sg) * lat / hd * 0.07, max(0.0, log2(uPxA / uU0 * F * u * 159.0)) + (k == 0 ? 0.0 : k == 1 ? 2.2 : 6.0));
      col += T * q.rgb; T *= 1.0 - q.a; if (T < 0.012) disco = false;       // il gas ha già coperto tutto: il raggio prosegue solo per sapere dove va (serve ai pixel vicini)
    }
  }
  o = fine >= 0.0 ? cos(fine) * er + sin(fine) * et : vec3(0.0); p0 = fine >= 0.0 ? b * (sin(fine) * er - cos(fine) * et) : vec3(0.0);       // il raggio che esce è una retta: direzione, e punto in cui passerebbe più vicino al centro
  return col;
}

void main(){
  vec3 d = normalize(vDir), o, p0; float T, fine;
  vec3 te = normalize(d - uC * dot(d, uC) + 1e-7); float alto = length(vec2(dot(uN, uC), dot(uN, te))) / (1.3 * uDisco.z + 1e-6), q0 = uDisco.y > 0.0 ? smoothstep(1.08, 1.9, alto) : 1.0;       // quanto è inclinato il piano del raggio rispetto allo spessore del disco
  vec3 col = raggio(d, q0 < 0.5, o, p0, T, fine); if (q0 > 0.004 && q0 < 0.996){ float t2; vec3 c2 = raggio(d, q0 >= 0.5, o, p0, t2, fine); float w = q0 < 0.5 ? q0 : 1.0 - q0; col = mix(col, c2, w); T = mix(T, t2, w); }
  vec3 dx = dFdx(o), dy = dFdy(o), gx = dFdx(vDir), gy = dFdy(vDir);
  float lato = length(cross(d, uC)), orlo = 2.598076 * uU0 * sqrt(1.0 - uU0), px = (lato - orlo) / uPxA;                 // quanti pixel dal bordo dell'ombra
  if (dot(d, uC) > 0.0 && px > -2.0 && px < 3.5){
    vec3 q, p2; float t2, f2, tt = T, nn = 1.0; for (int i = 0; i < 5; i++){ float a = float(i) * 2.399963 + 0.7, r = 0.6 * sqrt((float(i) + 0.8) / 5.0); col += raggio(normalize(vDir + gx * r * cos(a) + gy * r * sin(a)), q0 < 0.5, q, p2, t2, f2); tt += f2 >= 0.0 ? t2 : 0.0; nn += 1.0; }
    col /= nn; T = fine >= 0.0 ? tt / nn : 0.0;
  }
  col *= 1.0 - uPunto.w;
  // la stella compagna è una sfera vera, a una distanza vera: il raggio può incontrarla prima di arrivare al buco nero, o dopo che la gravità lo ha piegato
  vec3 C = -uC * uScala.x; float tc = dot(d, uC) * uScala.x; bool prima = tc > 0.0 && dot(uStella.xyz - C, d) < tc;
  vec3 P = tc <= 0.0 || prima ? C : p0 * uScala.y, V = prima ? d : o, S = uStella.xyz - P; float L = max(length(S), 1e-9); S /= L;
  vec3 e = V - S, ex = dFdx(e), ey = dFdy(e), astro = vec3(0.0); float pieno = 0.0;
  if (uStella.w > 0.0 && dot(V, S) > 0.0 && (prima || fine >= 0.0)){
    float ew = max(length(ex), length(ey)), ca = 2.0 * asin(min(1.0, 0.5 * length(e))), ro = asin(min(1.0, uStella.w / L)); if (ew > 0.3) ew = 1.0;
    float x = min(1.0, sin(ca) / sin(ro)), mu = sqrt(1.0 - x * x), al = max(0.0, ca - ro), fuori = min(1.0, 0.3 / ew);
    pieno = uStellaC.w * (1.0 - smoothstep(ro - ew, ro + ew, ca)) * min(1.0, ro * ro / (ew * ew));
    if (pieno > 0.0){ vec3 n = (V * (dot(S, V) * L - uStella.w * mu) - S * L) / uStella.w; astro = mix(uStellaC.rgb * vec3(0.3, 0.55, 1.1), uStellaC.rgb * vec3(2.5, 2.3, 2.1), pow(mu, 0.7)) * (0.72 + 0.56 * fbm3(n * 13.0 + 3.0)) * pieno; }
    astro += uStellaC.w * uStellaC.rgb * vec3(0.5, 0.7, 1.0) * fuori * smoothstep(0.004, 0.05, ro) * (0.5 * exp(-al / (0.084 * ro)) + 0.16 * exp(-al / (0.37 * ro)));       // l'alone, largo in proporzione
    float pp = uPxA * uStellaP.w / L; if (ew < 0.3){ vec3 oa, ob; vec4 om = orma(V, ex, ey, pp, oa, ob); astro += uStellaP.rgb * pp * pp / sqrt(om.w) * (prima ? 1.0 : smoothstep(6.4, 5.2, fine) * quieta(lato, length(cross(uStella.xyz, uC)) / uStellaP.w)) * (1.0 - smoothstep(0.012, 0.03, ro)) * (0.4 * punto(e, oa, ob, om, 0.35) + 0.02 * punto(e, oa, ob, om, 0.03)); }
  }
  if (fine >= 0.0 && T > 0.012){
    float w = max(length(dx), length(dy)); if (w > 0.3){ dx = vec3(0.3, 0.0, 0.0); dy = vec3(0.0, 0.3, 0.0); }        // sul bordo dell'ombra un pixel vicino guarda da tutt'altra parte, o è caduto dentro: lì niente stelle
    vec3 sf = cielo(uGal * o, uGal * dx, uGal * dy, fine, uGal * uC, lato);
    if (!prima) sf = sf * (1.0 - pieno) + astro;
    col += T * sf * (1.0 - uFoto);
  }
  if (uPunto.w > 0.0 && dot(d, uC) > 0.0){ float q = lato / uPxA; q *= q; col += uPunto.w * uPunto.rgb * (exp(-q * 0.16) + 0.05 * exp(-q * 0.012)); }
  if (prima) col = col * (1.0 - pieno) + astro;
  if (uFoto > 0.0){ float L = dot(col, vec3(0.3, 0.5, 0.2)) * uFotoK; col = mix(col, clamp(vec3(2.0 * L, 2.0 * L - 0.5, 2.0 * L - 1.0), 0.0, 1.0) * vec3(1.5, 1.3, 1.1), uFoto); }      // i colori con cui quelle immagini sono state pubblicate: nero, rosso, arancio, giallo
  outColor = vec4(min(col, vec3(40.0)) * uMix, uMix);
}`;

export class BuchiNeri {
  constructor(scene, skyTex) {
    this.scene = scene; this.skyTex = skyTex; this.items = []; this.mix = 0; this.attivo = null; this.t = 0; this.doppler = 1; this.foto = 0; this.v = [1, 0, 0]; this.stella = null; this.quality = 'equilibrata'; this.mesh = this.prep = null; this.entra = 1; this.ora = 0; this.bagliore = 0.5; this.copre = true; this.maglie = [];
  }
  pronto(era) { return this.px > (era ? 7 : 10); }                            // abbastanza vicino da mostrare i nomi e i tasti nel cartiglio
  // chiamato dal catalogo quando un buco nero diventa un luogo dello spazio
  aggiungi(place) {
    const d = BUCHI[place.id]; if (!d || this.items.some((i) => i.place === place)) return;
    const dir = vnorm(place.dpos), it = { id: place.id, place, d, rs: rs(place.id), ax: assi(dir, ...d.asse) };
    this.items.push(it); place.bh = place.mod = it; it.strato = this; it.tipo = 'buco'; it.vicino = 2; place.north = vdot(it.ax.n, A.GAL_NORTH) < 0 ? vscale(it.ax.n, -1) : it.ax.n;      // l'asse ha due versi: per la vista si prende quello più vicino al nord della Galassia, così allontanandosi non ci si capovolge
    place.drad = it.rs * 2.6; place.sizeKm = it.rs * 5.2; place.viewDist = it.rs * d.vista.k;
    it.sistema = d.stella ? d.stella.ua * (1 + d.stella.e) * AU + d.stella.R * R_SOLE : 0; it.lontano = Math.max(60 * place.drad, 2.5 * it.sistema);      // km: quanto è largo tutto (buco nero e stella compagna), e fin dove l'alto della vista è l'asse del disco
  }
  // da che parte ci si arriva: di tre quarti, un po' sopra il disco. Se c'è una stella compagna la si tiene dietro al buco nero, un poco di lato: così si vede la gravità piegarne la luce
  vista(place, jd, largo = false) {
    const it = place.bh, v = it.d.vista; if (v.oltre === undefined) return { yaw: v.yaw, pitch: v.pitch };
    const s = compagna(it.d.stella, it.ax, jd).dir, x = it.ax.x, y = vcross(place.north, x), [oltre, pitch] = largo && v.largo ? v.largo : [v.oltre, v.pitch];
    return { yaw: Math.atan2(vdot(s, y), vdot(s, x)) + Math.PI + oltre, pitch };
  }
  // in che direzione (da chi guarda) si vede un punto che sta a r raggi dell'orizzonte dal buco nero attivo, dalla parte p. Con `giro` è la seconda immagine: la luce passata dall'altro lato
  direzione(p, r, giro = false) {
    const c = vscale(this.v, -1 / Math.hypot(...this.v)), q = clamp(vdot(p, c), -1, 1), e = vnorm(vsub(p, vscale(c, q))), f = Math.acos(q), x = immagine(1 / this.D, r, giro ? TAU - f : f), s = giro ? -Math.sin(x) : Math.sin(x);
    return [0, 1, 2].map((i) => e[i] * s - c[i] * Math.cos(x));
  }
  // Il disegno del gas e la traduzione della formula per la scheda grafica prendono quasi un secondo: fatti all'arrivo sarebbero uno scatto in mezzo al volo.
  // Si fanno quindi appena si parte, a pezzetti e in parallelo; se all'arrivo non fossero ancora pronti, il buco nero compare in dissolvenza un attimo dopo
  async prepara(R) {
    if (this.mesh || this.prep) return; const q = this.prep = { t: performance.now() }, g = rumore(); let r;
    try {
      for (;;) { const t = performance.now(); do r = g.next(); while (!r.done && performance.now() - t < 5); if (r.done) break; await new Promise((y) => setTimeout(y, 0)); if (this.prep !== q) return; }
      this._crea(r.value); await R.gl.compileAsync(this.mesh, R.camera, this.scene);
      // molte schede grafiche finiscono il lavoro solo al primo disegno: lo si fa subito, su un quadratino che nessuno vede
      const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), s = new THREE.Scene(), m = this.mesh.clone(), prima = R.gl.getRenderTarget(); m.visible = true; s.add(m); R.gl.setRenderTarget(t); R.gl.render(s, R.camera); R.gl.setRenderTarget(prima); t.dispose();
    } catch (e) { /* si farà all'arrivo */ }
    if (this.prep === q) this.prep = null;
  }
  _crea(rum) {
    if (this.mesh) return; if (!rum) { const g = rumore(); let r; do r = g.next(); while (!r.done); rum = r.value; }
    const V3 = () => ({ value: new THREE.Vector3() }), V4 = () => ({ value: new THREE.Vector4() });
    this.u = { uLogFc: { value: 0 }, uProj: { value: new THREE.Vector2() }, uC: V3(), uN: V3(), uX: V3(), uY: V3(), uGal: { value: new THREE.Matrix3() }, uU0: { value: 0 }, uMix: { value: 0 }, uDop: { value: 1 }, uPxA: { value: 0.001 }, uFoto: { value: 0 }, uFotoK: { value: 1 }, uDisco: V4(), uLuce: V4(), uEta: V4(),
      uMacchie: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uStella: V4(), uStellaC: V4(), uStellaP: V4(), uScala: { value: new THREE.Vector2(1, 0) }, uPunto: V4(), uCielo: V4(), uFogli: { value: 3 }, uRum: { value: rum }, uSky: { value: liscio(this.skyTex) } };
    this.mesh = new THREE.Mesh(quadro(), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SKY_VERT, fragmentShader: FRAG, uniforms: this.u, ...STRATO })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 50; this.mesh.visible = false; this.scene.add(this.mesh); this.maglie = [this.mesh];
  }
  // dt: secondi passati (0 se il tempo è in pausa). Restituisce quanto lo strato copre il resto del cielo
  update(view, dt, jd, viewGalInv) {
    let best = null; const ln = Math.log, kpx = view.proj[1] * view.height / 2;
    for (const it of this.items) {
      const v = view.da && view.da.t === it.place ? vscale(view.da.v, -1) : [it.place.dpos[0] - view.cam[0], it.place.dpos[1] - view.cam[1], it.place.dpos[2] - view.cam[2]], D = Math.hypot(...v), px = B_OMBRA * it.rs / D * kpx;
      // si vede da quando l'ombra è grande un pixel; se attorno c'è una stella, da quando si distinguono lei e il buco nero
      const ap = it.d.appare || [0.3, 1.6], vicino = smoothstep(ln(ap[0]), ln(ap[1]), ln(px)), mix = Math.max(vicino, it.sistema ? smoothstep(ln(8), ln(24), ln(it.sistema / D * kpx)) : 0);
      if (!best || mix > best.mix || (mix === best.mix && px > best.px)) best = { it, v, D, px, mix, vicino };
    }
    const ora = performance.now(), passo = Math.min(0.1, (ora - this.ora) / 1000) || 0; this.ora = ora; if (this.prep && ora - this.prep.t > 6000) this.prep = null;
    if (best && best.mix > 0 && this.prep) { best = null; this.entra = 0; } else if (this.entra < 1) this.entra = Math.min(1, this.entra + passo / 0.6);
    if (best) best.mix *= this.entra * this.entra * (3 - 2 * this.entra);
    this.mix = best ? best.mix : 0; this.px = best ? best.px : 0; this.attivo = this.mix > 0 ? best.it : null;
    if (!this.attivo) { if (this.mesh) this.mesh.visible = false; return 0; }
    this._crea();
    this.t += dt;
    const { it, v, D } = best, u = this.u, d = it.d, R = view.right, U = view.up, B = view.back, vis = (a) => [vdot(a, R), vdot(a, U), vdot(a, B)], set = (n, a) => u[n].value.set(...vis(a));
    set('uC', vscale(v, 1 / D)); set('uN', it.ax.n); set('uX', it.ax.x); set('uY', it.ax.y); this.D = D / it.rs; this.v = v;
    u.uProj.value.set(view.proj[0], view.proj[1]); u.uGal.value.copy(viewGalInv); u.uU0.value = it.rs / D; u.uMix.value = this.mix; u.uDop.value = this.doppler; u.uFoto.value = this.foto; u.uFotoK.value = d.foto || 1; u.uPxA.value = 2 / (view.proj[1] * view.height * view.pix); u.uFogli.value = FOGLI[this.quality] || 3;
    const k = d.disco, w = d.giro ? TAU / d.giro : 0;
    if (k) { u.uDisco.value.set(k.r0, k.r1, k.h, k.tau); u.uLuce.value.set(k.T, k.luce, k.tipo, w); } else u.uDisco.value.set(0, 0, 0, 0);
    const c = this.t / CICLO, seme = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); }, i0 = Math.floor(c), i1 = Math.floor(c + 0.5);
    u.uEta.value.set(c - i0, c + 0.5 - i1, seme(2 * i0), seme(2 * i1 + 1));
    // punti caldi: nascono, girano un paio di volte e si spengono (nel 2018 GRAVITY ne ha visti girare attorno a Sagittarius A* in circa 45 minuti)
    for (let n = 0; n < 2; n++) { const m = u.uMacchie.value[n]; if (n >= d.macchie) { m.set(0, 0, 0, 0); continue; } const L = 23, q = this.t / L + n * 0.5, i = Math.floor(q), e = q - i, r = 3.5 + 1.5 * seme(i * 3 + n), om = w * Math.pow(3 / r, 1.5); m.set(r, (TAU * seme(i * 5 + n + 0.5) + om * e * L) % TAU, e * L, Math.pow(Math.sin(Math.PI * e), 1.5)); }
    // la stella: posizione e raggio in un'unità che va bene sia da vicino sia da lontano. Se ci si finisce dentro diventa trasparente
    this.stella = null;
    if (d.stella) {
      const s = d.stella, q = compagna(s, it.ax, jd), dist = q.ua * AU, pos = vscale(q.dir, dist), R = s.R * R_SOLE, un = Math.max(D, dist), da = vadd(pos, v), lon = Math.hypot(...da), c = s.T > 10000 ? [0.5, 0.68, 1] : [1, 0.74, 0.46];
      u.uStella.value.set(...vis(vscale(pos, 1 / un)), R / un); u.uScala.value.set(D / un, it.rs / un); u.uStellaC.value.set(...vscale(c, s.luce), smoothstep(1.02, 1.5, lon / R));
      u.uStellaP.value.set(...vscale(c, s.punto * Math.pow(Math.min(1, dist / lon), 0.3)), lon / un); this.stella = { da, lon, R };
    } else { u.uStella.value.set(0, 0, 0, 0); u.uScala.value.set(1, it.rs / D); }
    u.uPunto.value.set(...(k ? k.tipo ? [2.6, 1.7, 0.8] : [1.5, 1.8, 2.4] : [0, 0, 0]), 1 - best.vicino);
    u.uCielo.value.set(d.cielo.stelle, d.cielo.luce, d.cielo.fascia, d.cielo.tipo);
    this.mesh.visible = true; return this.mix;
  }
}
