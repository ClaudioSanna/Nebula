// Shader GLSL ES 3.00 di Kosmico.
// Convenzioni:
//  - spazio "vista": x destra, y alto, la camera guarda lungo −z; le posizioni arrivano già relative alla
//    camera (calcolate in doppia precisione sulla CPU), quindi non servono matrici modello/vista;
//  - uProj = (1/(aspect·tan(fov/2)), 1/tan(fov/2));
//  - profondità logaritmica scritta a mano in gl_FragDepth: depth = log2(1+w)·uLogFc·0.5, con uLogFc = 2/log2(far+1).

export const COMMON = /* glsl */ `
precision highp float;
precision highp int;
uniform float uLogFc;
float logDepth(float w){ return clamp(log2(1.0 + w) * uLogFc * 0.5, 0.0, 1.0); }
const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float hash11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
vec3 hash33(vec3 p3){ p3 = fract(p3 * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yxx) * p3.zyx); }
float vnoise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f);
  return mix(mix(mix(hash13(i), hash13(i+vec3(1,0,0)), f.x), mix(hash13(i+vec3(0,1,0)), hash13(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash13(i+vec3(0,0,1)), hash13(i+vec3(1,0,1)), f.x), mix(hash13(i+vec3(0,1,1)), hash13(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + vec3(17.1, 3.7, 9.2); a *= .5; } return s; }
float fbm3(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++){ s += a * vnoise(p); p = p * 2.03 + vec3(17.1, 3.7, 9.2); a *= .5; } return s; }
// colore di corpo nero approssimato (T in kelvin) → rgb lineare, normalizzato al massimo
vec3 blackbody(float T){
  T = clamp(T, 1000.0, 40000.0);
  float t = T / 100.0, r, g, b;
  if (t <= 66.0){ r = 1.0; g = clamp(0.39008157876 * log(t) - 0.63184144378, 0.0, 1.0); }
  else { r = clamp(1.29293618606 * pow(t - 60.0, -0.1332047592), 0.0, 1.0); g = clamp(1.12989086089 * pow(t - 60.0, -0.0755148492), 0.0, 1.0); }
  if (t >= 66.0) b = 1.0; else if (t <= 19.0) b = 0.0; else b = clamp(0.54320678911 * log(t - 10.0) - 1.19625408914, 0.0, 1.0);
  return pow(vec3(r, g, b), vec3(2.2));
}
// quanto brilla nelle tre bande (610, 550, 465 nm) un gas a temperatura T rispetto a uno a temperatura Te: è la legge di Planck
vec3 planckRatio(float T, float Te){ vec3 k = vec3(23587.0, 26160.0, 30942.0); return (exp(k / Te) - 1.0) / (exp(k / T) - 1.0); }
// indice di colore B−V → colore lineare (rampa a tratti, da O blu a M rossa)
vec3 bvColor(float bv){
  bv = clamp(bv, -0.4, 2.0);
  vec3 c;
  if (bv < 0.0)       c = mix(vec3(0.55, 0.70, 1.00), vec3(0.72, 0.82, 1.00), (bv + 0.4) / 0.4);
  else if (bv < 0.4)  c = mix(vec3(0.72, 0.82, 1.00), vec3(1.00, 0.97, 0.92), bv / 0.4);
  else if (bv < 0.8)  c = mix(vec3(1.00, 0.97, 0.92), vec3(1.00, 0.88, 0.62), (bv - 0.4) / 0.4);
  else if (bv < 1.4)  c = mix(vec3(1.00, 0.88, 0.62), vec3(1.00, 0.66, 0.36), (bv - 0.8) / 0.6);
  else                c = mix(vec3(1.00, 0.66, 0.36), vec3(1.00, 0.48, 0.24), (bv - 1.4) / 0.6);
  return pow(c, vec3(2.2));
}
`;

// ------------------------------------------------------------------------------------------ stelle (passaggio A, parsec)
export const STARS_VERT = /* glsl */ `${COMMON}
in vec3 aPos;      // pc, eliocentrico equatoriale J2000
in vec3 aVel;      // pc/anno
in vec2 aAttr;     // magnitudine assoluta, indice di colore B-V
uniform vec3 uCam;          // pc
uniform mat3 uView;         // mondo → vista
uniform vec2 uProj;
uniform float uYears;       // anni dal J2000
uniform float uExposure;    // spostamento di magnitudine (più alto = più stelle)
uniform float uPix;         // pixel ratio
uniform float uMaxPoint;
uniform float uFade;        // dissolvenza globale
uniform vec4  uSkipI;        // indici di stelle disegnate anche come corpi (-1 nessuna)
uniform vec4  uSkipF;        // quanto del punto resta per ciascuna (0 = nulla)
uniform vec4  uOcc[2];        // i due dischi più grandi davanti alle stelle: direzione (vista) e raggio angolare
uniform float uStep;         // quanto si è spostata la camera nell'ultimo fotogramma (pc)
uniform vec3 uCorsa, uGira;   // quanto si sposta (pc, vista) e quanto gira (radianti, assi della vista) la camera in un ottavo di secondo
uniform float uHero;         // la stella verso cui si vola (indice, -1 nessuna)
out vec3 vCol;
out float vAlpha;
out float vBright;
void main(){
  vec3 p = aPos + aVel * uYears - uCam;
  float r = max(length(p), 1e-5);
  vec3 v = uView * p;
  float m = aAttr.x + 5.0 * log2(r / 10.0) * 0.30103;    // magnitudine apparente
  float x = pow(10.0, -0.4 * (m - uExposure));           // flusso relativo alla soglia
  float vis = smoothstep(0.35, 1.0, x);
  float sz = (1.0 + 1.9 * log2(1.0 + x)) * uPix;
  vBright = min(x, 40.0);
  vCol = bvColor(aAttr.y);
  float vid = float(gl_VertexID);
  float keep = vid == uSkipI.x ? uSkipF.x : (vid == uSkipI.y ? uSkipF.y : (vid == uSkipI.z ? uSkipF.z : (vid == uSkipI.w ? uSkipF.w : 1.0)));
  // La scheda grafica butta via un punto appena il suo centro esce dallo schermo: per una stella luminosa spariva di colpo anche il suo bagliore (lampo
  // al bordo girando la vista). La si spegne poco prima, su un margine più largo quanto più è brillante e quanto più corre verso il bordo: in volo una stella
  // brillante attraversa mezzo schermo in cinque fotogrammi, e con un margine fisso si accendeva o si spegneva in uno o due, un lampo.
  float forte = clamp(log2(1.0 + x) / 5.0, 0.0, 1.0), pz = max(-v.z, 1e-9); vec2 nd = v.xy * uProj / pz; vec3 dv = cross(uGira, v) - uCorsa;
  vec2 largo = 1.0 - min(mix(0.03, 0.3, forte) + forte * abs(dv.xy * uProj + nd * dv.z) / pz, 0.75), ed = smoothstep(largo, vec2(1.0), abs(nd));
  float edge = 1.0 - max(ed.x, ed.y);
  // in volo, una stella che si attraversa in due o tre fotogrammi è solo un lampo: non si disegna
  float pass = uStep > 0.0 && vid != uHero ? smoothstep(2.0, 9.0, r / uStep) : 1.0;      // (la meta del volo no: spariva a metà strada sui telefoni lenti)
  // dietro un pianeta: una stella brillante che spunta dal bordo si accende in un piccolo tratto, non in un colpo solo con tutto il suo bagliore
  float limb = 1.0;
  for (int i = 0; i < 2; i++) if (uOcc[i].w > 0.0) limb *= smoothstep(uOcc[i].w, uOcc[i].w * 1.08 + 0.03, acos(clamp(dot(v / r, uOcc[i].xyz), -1.0, 1.0)));
  keep *= edge * pass * limb;
  vAlpha = vis * uFade * keep;
  gl_PointSize = clamp(sz, 1.0, uMaxPoint);
  if (v.z >= -1e-6 || vis <= 0.0 || keep <= 0.002){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
  gl_Position = vec4(v.xy * uProj, 0.0, -v.z);
}`;
export const STARS_FRAG = /* glsl */ `${COMMON}
in vec3 vCol; in float vAlpha; in float vBright;
layout(location = 0) out vec4 outColor;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = length(q);
  if (d > 1.0) discard;
  float core = exp(-d * d * 7.0);
  float halo = pow(max(1.0 - d, 0.0), 2.5) * 0.35;
  float inten = (core + halo) * vAlpha;
  float boost = 0.55 + 0.9 * sqrt(vBright);
  outColor = vec4(vCol * inten * boost, 1.0);
}`;

// ------------------------------------------------------------------------------------------ punti generici (galassia, fasce)
// Il disco non è piatto: oltre i 7.720 parsec dal centro, da una parte sale e dall'altra scende. La stessa formula, con le fonti, sta in js/piega.js: se cambia una cambia anche l'altra
const PIEGA = /* glsl */ `
uniform vec3 uPiega;         // quante volte il vero (1: com'è), coseno e seno della direzione da cui sale
float piega(vec2 p){ float R = max(length(p), 1.0); return uPiega.x * 60.0 * pow(max(min(R * 0.001, 17.0) - 7.72, 0.0), 1.33) * (p.y * uPiega.y + p.x * uPiega.z) / R; }
`;
export const GALAXY_VERT = /* glsl */ `${COMMON}${PIEGA}
const float MEZZO_MAPPA = 16500.0;
in vec4 aPos;      // x,y,z in pc (frame galattico centrato sul centro), w: raggio fisico in pc (negativo per le stelle del disco liscio)
in vec4 aCol;      // rgb + luminosità
uniform vec3 uCam;          // pc, nel frame galattico (centro galattico = origine)
uniform mat3 uView;         // frame galattico → vista
uniform vec2 uProj;
uniform float uLato;        // 0: tutti i punti · −1: solo quelli più lontani del centro della Galassia · 1: solo i più vicini
uniform float uHalfH;       // metà altezza dello schermo in pixel dispositivo
uniform float uMinPx, uRefPx, uMaxPoint, uFade, uGain, uTime, uGiro;  // uTime: milioni di anni; uGiro: di quanto sono girati i bracci
uniform vec2 uAvanti;       // «Falla girare» (js/piega.js): di quanti milioni di anni è avanti la Galassia, e quanta parte del giro resta da disfare quando torna a oggi (1: tutto)
uniform vec3 uHideC;        // regione del Sole da attenuare (pc, frame galattico)
uniform float uHideR;
uniform sampler2D uMappa;   // la mappa del disco (galassia.webp): i punti prendono da lei nubi, corsie scure e colori
uniform float uTinta;
out vec4 vCol;
void main(){
  vec3 q = aPos.xyz;
  // Bracci, barra e polvere sono onde: girano tutti insieme, e così non si arrotolano mai. Le stelle del disco vanno ciascuna al suo passo, 220 km/s (225 parsec ogni milione di anni):
  // più vicine al centro, più svelte dei bracci. In senso orario, viste dal polo nord galattico
  float k0 = -225.0 / max(length(q.xy), 400.0), a = aPos.w < 0.0 ? k0 * uTime + uAvanti.y * (mod(k0 * uAvanti.x + PI, TAU) - PI) : uGiro;
  float c = cos(a), s = sin(a);
  q.xy = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  q.z += piega(q.xy);
  vec3 p = q - uCam;
  vec3 v = uView * p;
  float r = max(length(p), 1.0);
  float near = smoothstep(uHideR * 0.5, uHideR, length(q - uHideC));
  float szRaw = 2.0 * abs(aPos.w) / r * uProj.y * uHalfH;
  float sz0 = clamp(szRaw, uMinPx, uMaxPoint), sz = max(sz0, 3.0);          // mai meno di tre pixel veri: con uno solo, vista da lontano, il centro della Galassia si accendeva e si spegneva a ogni fotogramma
  float k = uRefPx / max(sz0, uRefPx) * sz0 / sz;          // conserva il flusso: gli sprite grandi, o allargati, sono più tenui
  float big = 1.0 - smoothstep(0.16 * uHalfH, 0.44 * uHalfH, szRaw);   // gli sprite vicinissimi, enormi sullo schermo, svaniscono: niente "bolle"
  vCol = vec4(aCol.rgb * aCol.a * uGain * near * uFade * k * k * big, 1.0);
  if (uTinta > 0.0){
    float cg = cos(uGiro), sg = sin(uGiro);
    vec3 t = textureLod(uMappa, (aPos.w < 0.0 ? vec2(cg * q.x + sg * q.y, cg * q.y - sg * q.x) : aPos.xy) / (2.0 * MEZZO_MAPPA) + 0.5, 2.5).rgb;
    vCol.rgb *= mix(vec3(1.0), 0.3 + 2.3 * mix(vec3(dot(t, vec3(0.3, 0.5, 0.2))), t, 0.6), uTinta);
  }
  if (uLato != 0.0){ float vicino = smoothstep(-400.0, 400.0, v.z + (uView * uCam).z), copre = min(1.0, szRaw / sz0); vCol.rgb *= (uLato > 0.0 ? vicino : 1.0 - vicino) * copre * copre; }   // la polvere allargata al minimo copre di più: da lontano nascondeva tutta la Galassia
  gl_PointSize = sz;
  if (v.z >= -1e-3 || vCol.r + vCol.g + vCol.b <= 1e-5){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
  gl_Position = vec4(v.xy * uProj, 0.0, -v.z);
}`;
export const GALAXY_FRAG = /* glsl */ `${COMMON}
in vec4 vCol;
layout(location = 0) out vec4 outColor;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(q, q);
  if (d2 > 1.0) discard;
  float f = exp(-d2 * 3.2);
  outColor = vec4(vCol.rgb * f, 1.0);
}`;
// La mappa stesa sul disco: la luce di tutte le stelle troppo piccole per essere punti, la polvere, le zone rosa dove nascono le stelle. È un foglio: dove lo si guarda di taglio svanisce, e restano i punti a fare lo spessore; dove la piega lo mostra di faccia, si vede
export const DISCO_VERT = /* glsl */ `${COMMON}${PIEGA}
const float MEZZO_MAPPA = 16500.0;
in vec2 aCorner;
uniform vec3 uCam;
uniform mat3 uView;
uniform vec2 uProj;
uniform float uGiro;
out vec3 vP;
out vec3 vN;                // verso dove guarda il foglio in quel punto
out vec2 vUv;
void main(){
  vec2 m = aCorner * MEZZO_MAPPA; float c = cos(uGiro), s = sin(uGiro);
  vec3 q = vec3(c * m.x - s * m.y, s * m.x + c * m.y, 0.0); q.z = piega(q.xy); vec3 p = q - uCam, v = uView * p;
  vec2 e = vec2(60.0, 0.0); vN = vec3(piega(q.xy - e) - piega(q.xy + e), piega(q.xy - e.yx) - piega(q.xy + e.yx), 120.0);
  vP = p; vUv = aCorner * 0.5 + 0.5;
  gl_Position = vec4(v.xy * uProj, 0.0, -v.z);
}`;
export const DISCO_FRAG = /* glsl */ `${COMMON}
in vec3 vP;
in vec3 vN;
in vec2 vUv;
uniform sampler2D uMappa;
uniform float uGain;
layout(location = 0) out vec4 outColor;
void main(){
  outColor = vec4(texture(uMappa, vUv).rgb * uGain * smoothstep(0.05, 0.34, abs(dot(normalize(vN), vP)) / max(length(vP), 1.0)), 1.0);
}`;
// polvere: oscura senza sommare
export const DUST_FRAG = /* glsl */ `${COMMON}
in vec4 vCol;
layout(location = 0) out vec4 outColor;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(q, q);
  if (d2 > 1.0) discard;
  float f = exp(-d2 * 2.6);
  float a = clamp(vCol.r * f, 0.0, 0.9);      // r = opacità
  outColor = vec4(min(a * vec3(0.74, 0.94, 1.12), 0.95), a);          // usato con blend (0, 1−colore): toglie più azzurro che rosso, come la polvere vera
}`;

// ------------------------------------------------------------------------------------------ cielo profondo: nebulose, ammassi, galassie
export const DEEP_VERT = /* glsl */ `${COMMON}
in vec2 aCorner;  // angolo del rettangolo (±1, ±1)
in vec4 aPos;     // pc (equatoriale, eliocentrico); w = raggio fisico in pc
in vec4 aCol;     // tinta rgb; a = stile
in vec4 aE1;      // asse maggiore del disco (equatoriale); w = seme
in vec4 aE2;      // asse minore del disco (equatoriale); w = luminosità
in vec4 aMisc;    // x: puntiforme (1) o esteso (0); y: disco inclinato (1); z: sta nel disco della nostra Galassia (1)
uniform vec3 uCam;
uniform mat3 uView;
uniform vec2 uProj;
uniform float uHalfH, uPix, uMaxPoint, uFade;
uniform vec3 uCorsa, uGira;   // come per le stelle: spostamento e giro della camera in un ottavo di secondo
uniform mat3 uGiro; uniform vec3 uSu, uCentro;     // fra milioni di anni: ciò che sta nel disco è girato con il Sole, il resto è fermo rispetto al centro della Galassia
uniform vec4 uVicino;   // l'oggetto a cui si sta girando attorno: posizione rispetto a chi guarda (pc) e numero; a migliaia di parsec la differenza fra due posizioni grandi sbaglierebbe di miliardi di km
out vec4 vCol;
out vec4 vGeo;     // asse maggiore sullo schermo (xy), rapporto degli assi, seme
out vec2 vInt;     // intensità, diametro dello sprite in pixel
out mat2 vMi;      // schermo → piano del disco (per i bracci)
out vec2 vC;       // coordinate dentro lo sprite, −1…1
flat out vec4 vTes; // spirali disegnate: di quanto si allontanano da chi guarda i due assi del disco, riquadro della mappa e grandezza del centro (−1: nessuna mappa)
void main(){
  vec3 p = gl_VertexID / 4 == int(uVicino.w) ? uVicino.xyz : (aMisc.z > 0.5 ? uGiro * aPos.xyz + uSu * smoothstep(500.0, 5000.0, length(aPos.xyz)) : aPos.xyz + uCentro) - uCam;
  float r = max(length(p), 1e-9);
  vec3 v = uView * p;
  float phys = 2.0 * aPos.w / r * uProj.y * uHalfH;           // diametro reale in pixel dispositivo
  float szA = max(phys * 1.3, (aMisc.x > 0.5 ? 26.0 : 9.0) * uPix);
  float sz = min(szA, 8.0 * uHalfH);
  float big = 1.0 - smoothstep(1.1 * uHalfH, 3.4 * uHalfH, szA);   // dentro l'oggetto lo sprite svanisce
  float small = aMisc.x > 0.5 ? 1.0 : smoothstep(0.7 * uPix, 3.0 * uPix, phys);
  // gli oggetti puntiformi (buchi neri, pulsar, ipergiganti) si vedono solo da dentro la Galassia
  float rng = aMisc.x > 0.5 ? 1.0 - smoothstep(12000.0, 40000.0, r) : 1.0;
  // Una nebulosa che la camera sfiora in pieno volo compariva accesa al massimo e attraversava lo schermo in cinque fotogrammi, un lampo: la si vede man mano che rallenta. Conta lo spostamento della
  // camera, e solo se l'oggetto corre davvero sullo schermo: né girando la vista col dito, né girandogli attorno
  vec2 nd = v.xy * uProj, sc = vec2(uProj.y / uProj.x, 1.0); float pz = max(-v.z, 1e-12); vec3 dv = cross(uGira, v) - uCorsa;
  float corre = min(length((dv.xy * uProj + nd / pz * dv.z) * sc), length((uCorsa.xy * uProj + nd / pz * uCorsa.z) * sc)) / pz;
  vCol = aCol;
  vInt = vec2(aE2.w * big * small * rng * uFade * (1.0 - smoothstep(0.15, 1.2, corre)), sz);
  vec2 u = vec2(1.0, 0.0); float q = 1.0; mat2 Mi = mat2(1.0);
  if (aMisc.y > 0.5){
    vec3 rh = v / max(length(v), 1e-9);
    vec3 e1 = uView * aE1.xyz, e2 = uView * aE2.xyz;
    vec3 s1 = e1 - rh * dot(e1, rh), s2 = e2 - rh * dot(e2, rh);
    float det = s1.x * s2.y - s2.x * s1.y;
    q = clamp(abs(det), 0.16, 1.0);
    float pp = s1.x * s1.x + s2.x * s2.x, ss = s1.y * s1.y + s2.y * s2.y, rr = s1.x * s1.y + s2.x * s2.y;
    float phi = 0.5 * atan(2.0 * rr, pp - ss);
    u = vec2(cos(phi), sin(phi));
    float dr = det >= 0.0 ? max(det, 0.02) : min(det, -0.02);
    Mi = mat2(s2.y, -s1.y, -s2.x, s1.x) / dr;
  }
  vGeo = vec4(u, q, aE1.w);
  vMi = Mi;
  vC = aCorner;
  vTes = vec4(dot(uView * aE1.xyz, v), dot(uView * aE2.xyz, v), 0.0, 0.0) / max(length(v), 1e-9); vTes.zw = vec2(floor(aMisc.w), fract(aMisc.w));
  if (v.z >= -1e-4 * length(v) || vInt.x <= 0.002){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }      // dietro a chi guarda. Con una soglia fissa il bagliore di una stella di neutroni spariva a trentamila km, prima che si vedesse la stella
  float halfW = uHalfH * uProj.y / uProj.x;
  gl_Position = vec4(v.xy * uProj + aCorner * 0.5 * sz * vec2(1.0 / halfW, 1.0 / uHalfH) * (-v.z), 0.0, -v.z);
}`;
export const DEEP_FRAG = /* glsl */ `${COMMON}
in vec4 vCol; in vec4 vGeo; in vec2 vInt; in mat2 vMi; in vec2 vC; flat in vec4 vTes;
uniform sampler2D uSpirali;     // le spirali vicine viste dall'alto, quattro riquadri (galassie.webp)
uniform float uDisegno;         // 0: la mappa non c'è ancora
layout(location = 0) out vec4 outColor;

// stelle sparse su una griglia di celle (una al più per cella); k: concentrazione verso il centro
float starLayer(vec2 p, float cells, float seed, float k, float cellPx){
  vec2 pc = p * cells; vec2 g = floor(pc), f = fract(pc);
  float kk = min(70.0, 1.2 * cellPx * cellPx);               // le stelle più piccole di un pixel si allargano e si attenuano
  float amp = kk / 70.0;
  float s = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
    vec2 o = vec2(float(i), float(j));
    vec2 cell = g + o;
    vec3 h = hash33(vec3(cell, seed));
    vec2 cc = (cell + 0.5) / cells;
    if (h.z > exp(-dot(cc, cc) * k)) continue;
    vec2 sp = o + h.xy - f;
    s += exp(-dot(sp, sp) * kk) * (0.35 + 2.2 * h.x * h.y * h.y) * amp;
  }
  return s;
}

void main(){
  vec2 c = vC;
  vec2 abm = vMi * c * (vTes.z == 0.0 ? 1.7333 : 1.3), abx = dFdx(abm), aby = dFdy(abm);      // il riquadro di Andromeda copre tre quarti del suo raggio: il resto è troppo fioco
  float R2 = dot(c, c);
  if (R2 >= 1.0) discard;
  float rr = sqrt(R2);
  float seed = vGeo.w;
  float edge = smoothstep(1.0, 0.8, rr);
  int st = int(vCol.a + 0.5);
  vec3 tint = vCol.rgb;
  vec3 col = vec3(0.0);
  float cellPx = vInt.y / 18.0;                               // lato di una cella di stelle in pixel (18 celle su tutto lo sprite)
  float ang = seed * TAU;
  vec2 cr = vec2(cos(ang) * c.x - sin(ang) * c.y, sin(ang) * c.x + cos(ang) * c.y);   // coordinate ruotate a caso (oggetti senza inclinazione)

  if (st == 0){            // nebulosa a emissione
    float n1 = fbm3(vec3(cr * 3.0 + seed * 7.0, seed * 3.1));
    float n2 = fbm3(vec3(cr * 7.5 - seed * 5.0, seed * 1.9 + 3.0));
    float env = exp(-R2 * 4.2);
    float cloud = pow(smoothstep(0.22, 0.78, n1), 1.6);
    float I = env * (0.12 + 1.9 * cloud) * (0.7 + 0.6 * n2);
    I *= 1.0 - 0.6 * smoothstep(0.55, 0.78, n2) * env;                           // corsie di polvere
    col = tint * I * 0.62 + mix(tint, vec3(0.75, 0.88, 1.0), 0.65) * exp(-R2 * 34.0) * 0.8;
    col += vec3(1.0, 0.95, 0.9) * starLayer(c, 9.0, seed, 4.0, cellPx) * 0.8;
  } else if (st == 1){     // ammasso aperto
    float s = starLayer(c, 9.0, seed, 5.0, cellPx) + 0.7 * starLayer(c, 15.0, seed + 11.0, 5.5, cellPx * 0.6);
    col = mix(tint, vec3(1.0), 0.45) * s * 1.35 + tint * exp(-R2 * 7.0) * 0.10;
  } else if (st == 2){     // ammasso globulare
    float core = 1.0 / (1.0 + R2 * 90.0);
    float halo = exp(-R2 * 6.0) * 0.22;
    float s = starLayer(c, 10.0, seed, 3.5, cellPx) + 0.8 * starLayer(c, 20.0, seed + 5.0, 4.5, cellPx * 0.5);
    col = tint * (core * 1.2 + halo * 0.7) + vec3(1.0, 0.95, 0.85) * s * 0.55;
  } else if (st == 3){     // nebulosa planetaria
    vec2 pc2 = vec2(cr.x, cr.y * 1.25);
    float rp = length(pc2);
    float n = fbm3(vec3(cr * 6.0 + seed * 3.0, 1.0));
    float ring = exp(-pow((rp - 0.48) / 0.13, 2.0));
    float fillv = exp(-R2 * 9.0) * 0.32;
    float outer = exp(-pow((rp - 0.64) / 0.12, 2.0));
    col = 0.75 * (tint * (ring * (0.65 + 0.9 * n) + fillv) + vec3(1.0, 0.36, 0.30) * outer * 0.38) + vec3(0.9, 0.95, 1.0) * exp(-R2 * 170.0) * 1.6;
  } else if (st == 4){     // resto di supernova
    float n = fbm(vec3(cr * 5.5 + seed * 4.0, seed));
    float fil = pow(smoothstep(0.42, 0.85, n), 2.0);
    float shell = exp(-pow((rr - 0.56) / 0.17, 2.0));
    float inner = exp(-R2 * 7.0);
    vec3 fcol = mix(tint, vec3(1.0, 0.5, 0.25), 0.55);
    col = fcol * shell * fil * 1.7 + tint * inner * 0.32 * (0.7 + 0.6 * n);
  } else if (st == 5){     // nebulosa oscura (con il suo bagliore di sfondo)
    float n = fbm3(vec3(cr * 4.0 + seed * 2.0, 4.0));
    col = tint * exp(-R2 * 3.2) * 0.16 * (0.5 + 1.0 * n);
  } else if (st == 6){     // galassia a spirale (piano del disco inclinato)
    vec2 cc = c * 1.3;
    float cu = dot(cc, vGeo.xy), cw = dot(cc, vec2(-vGeo.y, vGeo.x));
    float rho = sqrt(cu * cu + cw * cw / (vGeo.z * vGeo.z));
    vec2 ab = vMi * cc;
    float th = atan(ab.y, ab.x);
    float disk = exp(-rho * 3.6);
    float bulge = exp(-rho * rho * 60.0) * 1.7 + exp(-rho * 9.0) * 0.45;
    float arm = 0.5 + 0.5 * cos(2.0 * (th - 2.4 * log(rho + 0.06)) + seed * 6.0);
    float face = smoothstep(0.12, 0.45, vGeo.z);               // i bracci si vedono solo se il disco non è di taglio
    float armI = pow(arm, 2.5) * smoothstep(0.08, 0.3, rho) * smoothstep(1.02, 0.7, rho) * face;
    float n = fbm3(vec3(ab * 8.0 + seed * 5.0, 2.0));
    float I = disk * (0.35 + 1.5 * armI) * (0.75 + 0.5 * n) * smoothstep(1.0, 0.78, rho);
    float knots = pow(max(n - 0.56, 0.0) * 3.0, 2.0) * armI * 2.0 * disk;
    float lane = exp(-pow(cw / (0.05 + 0.05 * vGeo.z), 2.0)) * (1.0 - vGeo.z) * 0.7;   // corsia di polvere se è inclinata
    col = 0.8 * (tint * (I + bulge * smoothstep(1.0, 0.7, rho)) + vec3(0.65, 0.8, 1.0) * knots * 0.55) * (1.0 - lane);
    if (vTes.z >= 0.0 && uDisegno > 0.0){       // la mappa vera e propria. Il centro è una palla, non un disegno sul disco: si aggiunge qui, e le corsie di polvere del lato vicino gli passano davanti
      vec2 uv = vec2(mod(vTes.z, 2.0), vTes.z < 1.5 ? 1.0 : 0.0) * 0.5 + (clamp(abm, -1.0, 1.0) * 0.497 + 0.5) * 0.5;
      vec3 m = textureGrad(uSpirali, uv, abx * 0.2485, aby * 0.2485).rgb * step(dot(abm, abm), 0.97);
      float k = max(vTes.w, 0.02), lr = length(vec2(cu, cw / (0.72 + 0.28 * vGeo.z))) / k, pal = exp(-pow(lr, 1.1) * 3.0) * 1.1 + exp(-lr * lr * 60.0) * 0.8;
      float vicino = smoothstep(0.02, -0.10, dot(abm, vTes.xy)), liscio = dot(textureLod(uSpirali, uv, 4.5).rgb, vec3(0.4, 0.4, 0.2)), lume = dot(m, vec3(0.4, 0.4, 0.2));
      vec3 dallalto = 1.35 * m + pal * vec3(1.0, 0.80, 0.52) * mix(1.0, clamp(lume / max(liscio, 0.01), 0.25, 1.0), vicino * smoothstep(0.02, 0.12, rho));
      // di taglio la mappa si schiaccia in una riga: al suo posto un disco sottile, giallo dentro e azzurro fuori, con la sua corsia di polvere
      // (il Sombrero, che ha il centro più grande di tutte, resta giallo fino al bordo e la polvere è un anello: la metà davanti gli attraversa il centro)
      float grande = step(0.4, vTes.w), stretto = vTes.z == 0.0 ? 1.3333 : 1.0, au = abs(cu) * stretto, al = cw * stretto, giro = length(abm);
      float corsia = max(exp(-pow(al / 0.013, 2.0)) * smoothstep(0.82, 0.3, au) * (0.55 + 0.5 * vnoise(vec3(cu * 22.0, cw * 30.0, seed))) * (1.0 - 0.7 * grande), grande * vicino * smoothstep(0.46, 0.60, giro) * smoothstep(0.93, 0.80, giro));
      vec3 ditaglio = (mix(vec3(1.0, 0.82, 0.60), mix(vec3(0.55, 0.70, 1.0), vec3(1.0, 0.88, 0.72), grande), smoothstep(0.15, 0.7, au)) * exp(-au * 3.3) * smoothstep(1.0, 0.7, au) * exp(-abs(al) / (0.028 + 0.022 * au)) * 1.25 + pal * vec3(1.0, 0.80, 0.52)) * (1.0 - 0.85 * clamp(corsia, 0.0, 1.0) * vec3(0.75, 0.92, 1.0));
      col = mix(col, mix(ditaglio, dallalto, smoothstep(0.08, 0.205, 1.0 / max(abs(determinant(vMi)), 1.0))) * mix(vec3(1.0), tint, 0.35), uDisegno);
    }
  } else if (st == 7){     // galassia irregolare
    // una barra di stelle vecchie un po' fuori centro, un disco storto e a chiazze, gli ammassi azzurri, e da una parte una grande culla di stelle rosa (la Tarantola, nella Grande Nube)
    vec2 g = cr + 0.16 * vec2(fbm3(vec3(cr * 2.2 + seed, 1.0)) - 0.5, fbm3(vec3(cr * 2.2 - seed, 2.0)) - 0.5);
    vec2 e = vec2(g.x, g.y * 1.3 + 0.12 * g.x * g.x);
    float d2 = dot(e, e), n = fbm3(vec3(g * 4.5 + seed * 6.0, 5.0)), n2 = fbm3(vec3(g * 11.0 - seed * 3.0, 7.0));
    float corpo = exp(-d2 * 7.0), nubi = smoothstep(0.34, 0.78, 0.6 * n + 0.4 * n2);
    vec2 ba = vec2(g.x - 0.03, g.y + 0.05 - 0.10 * g.x); float bar = exp(-pow(ba.x / 0.34, 2.0) - pow(ba.y / 0.085, 2.0));
    float ammassi = pow(max(n2 - 0.5, 0.0) * 3.2, 2.0) * exp(-d2 * 4.5);
    vec2 ta = g - vec2(0.27, 0.13); float culla = exp(-dot(ta, ta) * 420.0) + 0.35 * exp(-dot(ta, ta) * 90.0) * (0.4 + n2);
    col = vec3(0.62, 0.74, 1.0) * corpo * (0.10 + 0.85 * nubi) + vec3(1.0, 0.86, 0.66) * bar * (0.35 + 0.5 * n2) + vec3(0.6, 0.78, 1.0) * ammassi * 0.8;
    col += vec3(1.0, 0.36, 0.5) * (culla * 0.9 + pow(max(n - 0.62, 0.0) * 4.0, 2.0) * exp(-d2 * 5.0) * 0.5);
    col = 0.62 * col * tint + vec3(0.9, 0.95, 1.0) * starLayer(c, 15.0, seed, 7.0, cellPx * 1.2) * 0.28 * exp(-d2 * 5.0);
  } else if (st == 8){     // buco nero
    col = tint * (exp(-R2 * 30.0) * 1.5 + exp(-R2 * 7.0) * 0.45 + exp(-R2 * 2.0) * 0.05);
  } else if (st == 9){     // pulsar / magnetar
    float spikes = exp(-abs(c.x) * 34.0) * exp(-abs(c.y) * 3.2) + exp(-abs(c.y) * 34.0) * exp(-abs(c.x) * 3.2);
    col = tint * (exp(-R2 * 60.0) * 1.8 + exp(-R2 * 10.0) * 0.4 + exp(-R2 * 2.5) * 0.04 + spikes * 0.6);
  } else if (st == 11){    // galassia ellittica: solo stelle vecchie, un alone che sfuma piano
    vec2 e = vec2(cr.x, cr.y * 1.12); float q = sqrt(dot(e, e));
    col = tint * (exp(-q * 8.5) * 1.25 + exp(-q * 3.6) * 0.26 + exp(-q * q * 900.0) * 1.2) * smoothstep(1.0, 0.6, rr);
  } else {                 // ipergigante
    float spikes = exp(-abs(c.x) * 40.0) * exp(-abs(c.y) * 4.0) + exp(-abs(c.y) * 40.0) * exp(-abs(c.x) * 4.0);
    col = tint * (exp(-R2 * 30.0) * 1.7 + exp(-R2 * 7.0) * 0.55 + exp(-R2 * 2.0) * 0.05 + spikes * 0.45);
  }
  outColor = vec4(col * vInt.x * edge, 1.0);
}`;

// ------------------------------------------------------------------------------------------ cielo di fondo: Via Lattea cotta
export const SKY_VERT = /* glsl */ `in vec2 aCorner;
uniform vec2 uProj;
out vec3 vDir;
void main(){
  gl_Position = vec4(aCorner, 0.9999, 1.0);
  vDir = vec3(aCorner / uProj, -1.0);
}`;
export const SKY_FRAG = /* glsl */ `${COMMON}
in vec3 vDir;
uniform mat3 uViewInv;       // vista → galattico
uniform sampler2D uSky;      // equirettangolare in coordinate galattiche (l,b)
uniform float uFade, uGain;
uniform float uTint;
layout(location = 0) out vec4 outColor;
// la mappa ha un punto ogni terzo di grado: mescolando i sedici vicini (spline cubica, quattro letture) la foschia è liscia; coi soli quattro si vedeva la trama a quadretti
vec3 liscia(vec2 uv){
  vec2 n = vec2(textureSize(uSky, 0)), p = uv * n - 0.5, i = floor(p), f = p - i, g = 1.0 - f;
  vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, a = g * g * g / 6.0 + w1, w3 = f * f * f / 6.0, b = 1.0 - a, u = (i - 0.5 + w1 / a) / n, v = (i + 1.5 + w3 / b) / n;
  return (texture(uSky, u).rgb * a.x + texture(uSky, vec2(v.x, u.y)).rgb * b.x) * a.y + (texture(uSky, vec2(u.x, v.y)).rgb * a.x + texture(uSky, v).rgb * b.x) * b.y;
}
void main(){
  vec3 d = normalize(uViewInv * normalize(vDir));      // direzione in coordinate galattiche
  float l = atan(d.y, d.x);                            // −π..π, 0 verso il centro
  float b = asin(clamp(d.z, -1.0, 1.0));
  vec2 uv = vec2(0.5 - l / TAU, 0.5 + b / PI);         // l cresce verso sinistra (cielo visto da dentro)
  vec3 c = liscia(uv);
  outColor = vec4(c * uGain * uFade, 1.0);
}`;

// ------------------------------------------------------------------------------------------ linee e punti nel cielo (costellazioni)
export const SKYLINE_VERT = /* glsl */ `${COMMON}
in vec2 aCorner;    // x: 0..1 lungo il segmento, y: −1..1 trasversale
in vec3 aA; in vec3 aB;       // direzioni unitarie equatoriali degli estremi
in float aId;       // numero della costellazione
uniform mat3 uView;
uniform vec2 uProj;
uniform vec2 uRes;  // risoluzione in pixel
uniform float uWidth;
uniform float uHi;  // costellazione da evidenziare (-1 = nessuna)
uniform vec4 uFoot; // nel saluto di Rigel la figura si disegna verso la sua stella: direzione della stella, e raggio entro cui non è ancora arrivata
out float vHi; out float vSide; out float vRev;
void main(){
  vHi = abs(aId - uHi) < 0.5 ? 1.0 : 0.0;
  vRev = (distance(mix(aA, aB, aCorner.x), uFoot.xyz) - uFoot.w) / 0.05;
  vec3 a = uView * aA, b = uView * aB;
  // la parte dietro la telecamera si taglia: prima l'estremo nascosto finiva in un angolo dello schermo e tirava una riga attraverso il cielo
  float nz = -0.05;
  if (a.z > nz && b.z > nz){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (a.z > nz) a = mix(a, b, (nz - a.z) / (b.z - a.z));
  else if (b.z > nz) b = mix(b, a, (nz - b.z) / (a.z - b.z));
  vec2 sa = a.xy * uProj / -a.z * uRes * 0.5, sb = b.xy * uProj / -b.z * uRes * 0.5;
  vec2 dir = sb - sa; float len = length(dir);
  dir = len > 1e-4 ? dir / len : vec2(1.0, 0.0);
  vec2 sp = mix(sa, sb, aCorner.x) + vec2(-dir.y, dir.x) * aCorner.y * (uWidth * 0.5 + 1.0);
  gl_Position = vec4(sp / (uRes * 0.5), 0.0, 1.0);
  vSide = aCorner.y * (uWidth * 0.5 + 1.0);
}`;
export const SKYLINE_FRAG = /* glsl */ `${COMMON}
uniform vec4 uColor;
uniform float uWidth;
uniform float uSolo;   // da 0 in su: si vede solo la costellazione evidenziata, con questa forza (-1 = tutte, come sempre)
in float vHi; in float vSide; in float vRev;
layout(location = 0) out vec4 outColor;
void main(){
  vec4 c = mix(uColor, vec4(1.0, 0.86, 0.52, min(1.0, uColor.a * 4.0 + 0.25)), vHi);
  if (uSolo >= 0.0) c.a = vHi * uSolo * clamp(vRev, 0.0, 1.0);
  outColor = vec4(c.rgb * c.a * clamp(uWidth * 0.5 + 0.5 - abs(vSide), 0.0, 1.0), 1.0);
}`;

// ------------------------------------------------------------------------------------------ corpi sferici (passaggio B)
export const BODY_VERT = /* glsl */ `${COMMON}
in vec2 aCorner;
uniform vec3 uC;          // centro, spazio vista, km
uniform float uExtR;      // raggio massimo da coprire (atmosfera, anelli)
uniform vec2 uProj;
out vec3 vP;
void main(){
  float d = length(uC);
  float s = uExtR;
  float cone = asin(clamp(s / d, 0.0, 1.0));
  float axis = acos(clamp(-uC.z / d, -1.0, 1.0));
  float maxAng = axis + atan(1.4143 * tan(min(cone, 1.4))) * 1.05;
  if (d < s * 1.6 || maxAng > 1.40){
    gl_Position = vec4(aCorner, 0.0, 1.0);
    vP = vec3(aCorner / uProj, -1.0);
  } else {
    vec3 n = uC / d;
    vec3 u = normalize(cross(n, abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 v = cross(n, u);
    float k = s * d / sqrt(max(d * d - s * s, 1e-12)) * 1.03;
    vec3 pv = uC + (aCorner.x * u + aCorner.y * v) * k;
    gl_Position = vec4(pv.xy * uProj, 0.0, -pv.z);
    vP = pv;
  }
}`;

export const BODY_FRAG = /* glsl */ `${COMMON}
in vec3 vP;
layout(location = 0) out vec4 outColor;

uniform vec3  uC;            // centro (vista)
uniform float uR;            // raggio equatoriale
uniform float uFlat;         // polare/equatoriale
uniform mat3  uRot;          // corpo → vista
uniform vec3  uSunC;         // centro del Sole (vista)
uniform float uSunR;         // raggio del Sole
uniform int   uKind;         // 0 texture, 1 roccia procedurale, 2 gigante gassoso, 3 stella, 4 Terra, 5 Venere, 6 gigante di ghiaccio, 7 nube densa arancio (Titano)
uniform sampler2D uTex;
uniform sampler2D uTex2;
uniform float uHasTex;       // quanto si vede la mappa: 0 finché non è arrivata, poi sale a 1
uniform vec3  uColA, uColB, uColC;
uniform vec4  uParam;        // x: contrasto della mappa (i suoi colori li converte già la scheda grafica: qui se ne ravviva solo un poco il chiaroscuro), y: densità crateri, z: seme, w: tempo (s)
uniform vec3  uAtmCol;
uniform vec3  uAtmH;         // x: altezza (frazione di R), y: intensità, z: quanto si è vicini (0..1: di notte il velo d'aria si spegne)
uniform float uRingIn, uRingOut;
uniform sampler2D uRingTex;   // 1024×1 con mipmap
uniform float uPxA;           // ampiezza di un pixel (rad)
uniform vec4  uOcc[4];       // occultatori: xyz centro (vista), w raggio (0 = vuoto)
uniform float uStarT;        // temperatura (K) per kind 3
uniform float uStarL;        // luminosità HDR per kind 3
uniform vec3  uStarC;        // colore della stella (kind 3), scelto dalla temperatura in bodies.js
uniform float uOpacity;
uniform vec3 uAria;
uniform float uClouds;       // 0..1

float craters(vec3 p, float scale, float seed){
  vec3 q = p * scale; vec3 i = floor(q), f = fract(q);
  float h = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){
    vec3 g = vec3(float(x), float(y), float(z));
    vec3 o = hash33(i + g + seed);
    vec3 r = g + o * 0.8 + 0.1 - f;
    float rad = 0.16 + 0.30 * hash13(i + g + seed + 7.7);
    float t = length(r) / rad;
    h += -smoothstep(1.0, 0.1, t) * 0.55 + exp(-pow((t - 1.05) * 5.0, 2.0)) * 0.32;
  }
  return h;
}

float eclipseVis(vec3 p){
  // frazione di luce solare che arriva al punto p (spazio vista) tenendo conto degli occultatori
  vec3 ls = uSunC - p; float ds = length(ls); ls /= ds;
  float as = asin(clamp(uSunR / ds, 0.0, 1.0));
  float vis = 1.0;
  for (int i = 0; i < 4; i++){
    vec4 o = uOcc[i];
    if (o.w <= 0.0) continue;
    vec3 lo = o.xyz - p; float dO = length(lo);
    if (dO < o.w * 1.0001) { vis = 0.0; continue; }
    lo /= dO;
    float ao = asin(clamp(o.w / dO, 0.0, 1.0));
    float sep = acos(clamp(dot(ls, lo), -1.0, 1.0));
    if (dot(ls, lo) < 0.0) continue;
    float cover = clamp((as + ao - sep) / (2.0 * min(as, ao)), 0.0, 1.0);
    cover = cover * cover * (3.0 - 2.0 * cover);
    float frac = (ao >= as) ? cover : cover * (ao * ao) / (as * as);
    vis *= 1.0 - frac;
  }
  return vis;
}

vec3 uvOf(vec3 n, out vec3 uvc){
  float lon = atan(n.y, n.x);
  float lat = asin(clamp(n.z, -1.0, 1.0));
  float u = lon / TAU + 0.5, v = lat / PI + 0.5;
  uvc = vec3(u, v, 0.0);
  return vec3(u, v, 0.0);
}
vec3 texSample(sampler2D t, vec3 n){
  float lon = atan(n.y, n.x);
  float lat = asin(clamp(n.z, -1.0, 1.0));
  vec2 uv = vec2(lon / TAU + 0.5, lat / PI + 0.5);
  vec2 uv2 = vec2(fract(lon / TAU + 1.0), uv.y);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  vec2 dx2 = dFdx(uv2), dy2 = dFdy(uv2);
  // evita la cucitura: usa le derivate della versione senza salto
  vec2 ddx = (abs(dx.x) < abs(dx2.x)) ? dx : dx2, ddy = (abs(dy.x) < abs(dy2.x)) ? dy : dy2;
  return textureGrad(t, uv, ddx, ddy).rgb;
}

// particolari che compaiono solo da vicino: ottave di rumore sempre più fini, finché restano più grandi di un pixel («foot»: quanto misura un pixel sulla sfera di raggio 1)
float fini(vec3 p, float f, float foot){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++){ float k = 1.0 - smoothstep(0.2, 0.6, f * foot); if (k <= 0.0) break; s += a * k * (vnoise(p * f + float(i) * 7.3) - 0.5); f *= 2.1; a *= 0.62; }
  return s;
}

void main(){
  vec3 rd = normalize(vP);
  vec3 oc = -uC;                                     // camera rispetto al centro (vista)
  mat3 Rt = transpose(uRot);
  vec3 o = Rt * oc, d = Rt * rd;                     // in assi del corpo
  float sz = 1.0 / uFlat;
  vec3 os = vec3(o.xy, o.z * sz), ds = vec3(d.xy, d.z * sz);   // sfera di raggio uR nello spazio scalato
  float A = dot(ds, ds), B = dot(os, ds), Cc = dot(os, os) - uR * uR;
  if (Cc > 0.0 && B > 0.0) discard;                  // camera vicina alla superficie: i raggi che si allontanano dal corpo non lo colpiscono
  // quanto il raggio passa dentro la sfera: raggio al quadrato meno distanza dal centro al quadrato. Scritto come B² - A·C, da lontano erano due numeri enormi quasi uguali: l'orlo della Luna, ingrandito dalla Terra, tremava a ogni fotogramma
  vec3 passa = cross(os, ds); float disc = A * uR * uR - dot(passa, passa);
  float fw = max(fwidth(disc), 1e-12);
  float cov = clamp(0.5 + disc / fw, 0.0, 1.0);
  float discC = max(disc, 0.0);
  float tHit = (-B - sqrt(discC)) / A;               // lungo rd (rd è unitario nello spazio vista, e Rt ortogonale)
  // tHit è in unità del parametro dello spazio scalato: il parametro t è lo stesso perché la scala è lineare e applicata anche a d
  vec3 hitB = o + d * tHit;                           // in assi corpo (non scalato)
  vec3 hitV = rd * tHit;                              // in vista, relativo alla camera
  vec3 nB = normalize(vec3(hitB.x, hitB.y, hitB.z / (uFlat * uFlat)));
  vec3 nV = uRot * nB;
  vec3 Lv = normalize(uSunC);                         // direzione verso il Sole dal corpo (approssimata dal centro)
  vec3 lvp = normalize(uSunC - hitV);                 // dal punto
  float mu = max(dot(nV, -rd), 0.0);
  float foot = uPxA * tHit / (uR * max(mu, 0.2));

  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float depthW = -hitV.z;
  float lit = 1.0;

  // anelli: ricerca dell'intersezione con il piano equatoriale
  float ringA = 0.0; vec3 ringC = vec3(0.0); float tRing = 1e30;
  bool hasRing = uRingOut > 0.0;
  if (hasRing && abs(d.z) > 1e-9){
    float tr = -o.z / d.z;
    if (tr > 0.0){
      vec3 rp = o + d * tr;
      float rr = length(rp.xy);
      if (rr > uRingIn && rr < uRingOut){
        float u = (rr - uRingIn) / (uRingOut - uRingIn);
        // quanto raggio copre un pixel: visti di taglio o da lontano gli anelli sottili si mediano, altrimenti sfarfallano
        vec2 vd = normalize(d.xy + 1e-9), er = rp.xy / rr;
        float foot = uPxA * tr * length(vec2(dot(er, vd) / max(abs(d.z), 1e-4), er.x * vd.y - er.y * vd.x));
        vec4 rt = textureLod(uRingTex, vec2(u, 0.5), max(log2(foot * 1024.0 / (uRingOut - uRingIn)), 0.0));
        ringA = rt.a; ringC = rt.rgb; tRing = tr;
        // lato illuminato o in controluce
        vec3 Lb = Rt * Lv;
        float side = sign(o.z) * sign(Lb.z);
        // ombra del pianeta sull'anello
        vec3 rs = vec3(rp.xy, rp.z * sz);
        vec3 ls = vec3(Lb.xy, Lb.z * sz);
        float bb = dot(rs, ls), soft = max(uR * 0.008, uPxA * tr);
        float axis = sqrt(max(dot(rs, rs) - bb * bb / dot(ls, ls), 0.0));       // distanza dall'asse dell'ombra
        float shadow = bb < 0.0 ? mix(0.04, 1.0, smoothstep(uR - soft, uR + soft, axis)) : 1.0;
        float shade = side > 0.0 ? 1.0 : (0.12 + 0.9 * (1.0 - rt.a) * 0.6);
        ringC *= shade * shadow;
        ringC *= eclipseVis(uRot * rp + uC);
      }
    }
  }

  if (cov > 0.0){
    // ---------------------------------------------------------------------------- superficie
    vec3 albedo = vec3(0.5);
    float emissive = 0.0;
    vec3 spec = vec3(0.0);
    float nightLights = 0.0;
    if (uKind == 0){
      albedo = mix(uColB, pow(texSample(uTex, nB), vec3(uParam.x)), uHasTex);      // finché la mappa non arriva, il suo colore di lontano
      float dn = vnoise(nB * 220.0) * 0.6 + vnoise(nB * 900.0) * 0.4;
      albedo *= 0.82 + 0.36 * dn;
    } else if (uKind == 1){
      float c = craters(nB, 3.5, uParam.z) * uParam.y + craters(nB, 9.0, uParam.z + 13.0) * uParam.y * 0.7;
      float f = fbm(nB * 6.0 + uParam.z);
      float v = clamp(0.5 + 0.35 * (f - 0.5) * 2.0 + c * 0.18, 0.0, 1.0);
      albedo = mix(uColA, uColB, v);
      albedo = mix(albedo, uColC, smoothstep(0.7, 1.0, fbm(nB * 14.0 + 3.0)) * 0.5);
    } else if (uKind == 2 || uKind == 6){
      float lat = nB.z;
      float swirl = fbm(vec3(nB.xy * 4.0, lat * 18.0) + vec3(0.0, 0.0, uParam.w * 0.0));
      float turb = fbm3(vec3(nB.xy * 7.0, lat * 40.0 + swirl * 2.0));
      vec3 base;
      if (uHasTex < 1.0){
        float band = 0.5 + 0.5 * sin(lat * (uKind == 2 ? 26.0 : 9.0) + swirl * 2.5 + uParam.z);
        base = mix(uColA, uColB, band);
        base = mix(base, uColC, turb * 0.7);
      }
      if (uHasTex > 0.0){
        vec3 tv = pow(texSample(uTex, nB), vec3(uParam.x)) * (0.85 + 0.3 * vnoise(vec3(nB.xy * 60.0, lat * 160.0)));
        base = uHasTex < 1.0 ? mix(base, tv, uHasTex) : tv;
      }
      albedo = base;
    } else if (uKind == 3){
      float g = fbm(nB * 14.0 + vec3(uParam.z - 1.0, 0.0, uParam.w * 0.0004));
      float g2 = fbm(nB * 40.0 + vec3(2.0 + uParam.z, 1.0, uParam.w * 0.0009));
      float hot = smoothstep(6500.0, 9000.0, uStarT);      // le stelle calde non ribollono in superficie: niente macchie, e granuli appena accennati
      float spots = smoothstep(0.64, 0.72, fbm3(nB * 5.0 + 10.0 + uParam.z)) * (1.0 - hot);
      // La superficie è gas a temperature diverse: al bordo lo sguardo si ferma negli strati alti, più freddi (Eddington), i granuli che salgono sono più caldi
      // di quelli che scendono, le macchie più fredde. Da lì vengono da soli il bordo più scuro e più rosso, i granuli e le macchie, con il contrasto giusto per ogni stella.
      float T = uStarT * pow(0.75 * (mu + 0.667), 0.25) * (1.0 + (0.34 * (g - 0.48) + 0.16 * (g2 - 0.48)) * (1.0 - 0.35 * hot)) * (1.0 - 0.16 * spots);
      albedo = uStarC * planckRatio(T, uStarT);
      emissive = uStarL;
    } else if (uKind == 4){
      // mappa dati: R terraferma, G quota/aridità, B profondità del mare
      vec3 dm = mix(vec3(0.0, 0.0, 0.4), texSample(uTex, nB), uHasTex);      // finché la mappa non arriva è tutta oceano; poi le terre affiorano
      float dett = fini(nB, 520.0, foot);
      float landM = smoothstep(0.30, 0.62, dm.r + dett * 0.30);
      float ar = dm.g;
      float lat = abs(nB.z);
      float v = fbm(nB * 70.0);
      float v2 = fbm3(nB * 260.0);
      vec3 ocean = mix(vec3(0.014, 0.085, 0.22), vec3(0.003, 0.018, 0.07), clamp(dm.b * 2.4, 0.0, 1.0));
      vec3 lowC = mix(vec3(0.040, 0.095, 0.020), vec3(0.095, 0.165, 0.040), v);
      vec3 midC = mix(vec3(0.17, 0.165, 0.055), vec3(0.29, 0.22, 0.10), v);
      vec3 highC = mix(vec3(0.40, 0.31, 0.16), vec3(0.54, 0.44, 0.29), v);
      vec3 landC = mix(lowC, midC, smoothstep(0.18, 0.55, ar));
      landC = mix(landC, highC, smoothstep(0.55, 0.85, ar));
      landC *= (0.85 + 0.3 * v2) * (1.0 + 0.9 * dett);
      float snow = smoothstep(0.80, 0.90, lat + (v - 0.5) * 0.10);
      snow = max(snow, smoothstep(0.72, 0.9, ar) * smoothstep(0.60, 0.78, lat));
      landC = mix(landC, vec3(0.80, 0.84, 0.90), snow);
      albedo = mix(ocean, landC, landM);
      float ice = smoothstep(0.88, 0.95, lat + (vnoise(nB * 40.0) - 0.5) * 0.05);
      albedo = mix(albedo, vec3(0.80, 0.86, 0.92), ice * (1.0 - landM));
      spec = (landM < 0.5 && ice < 0.5) ? vec3(0.8, 0.9, 1.0) : vec3(0.0);
    } else if (uKind == 5){
      float sw = fbm(vec3(nB.xy * 5.0, nB.z * 10.0));
      float band = 0.5 + 0.5 * sin(nB.z * 12.0 + sw * 5.0);
      albedo = mix(vec3(0.78, 0.68, 0.45), vec3(0.93, 0.86, 0.66), band) * (0.9 + 0.2 * fbm3(nB * 14.0));
    } else {
      float sw = fbm(nB * 6.0);
      albedo = mix(uColA, uColB, smoothstep(0.35, 0.7, sw));
    }
    float ndl = dot(nV, lvp);
    float vis = eclipseVis(hitV);
    // ombra degli anelli sul pianeta
    if (hasRing){
      vec3 Lb = Rt * lvp;
      if (abs(Lb.z) > 1e-6){
        float ts = -hitB.z / Lb.z;
        if (ts > 0.0){
          vec3 q = hitB + Lb * ts;
          float rq = length(q.xy);
          if (rq > uRingIn && rq < uRingOut){
            float u = (rq - uRingIn) / (uRingOut - uRingIn);
            vis *= 1.0 - 0.92 * textureLod(uRingTex, vec2(u, 0.5), max(log2(uPxA * -hitV.z * 2.0 / max(abs(Lb.z), 0.1) * 1024.0 / (uRingOut - uRingIn)), 0.0)).a;
          }
        }
      }
    }
    float diff = max(ndl, 0.0) * vis;
    float term = smoothstep(-0.08, 0.18, ndl);           // terminatore morbido
    vec3 amb = vec3(0.0035);
    vec3 c = albedo * (diff * 1.55 + amb) + emissive * albedo;
    if (uKind == 4){
      // nubi procedurali
      vec3 cp = nB * 3.2;
      float cl = fbm(cp * 2.0 + vec3(uParam.w * 0.00002, 0.0, 0.0));
      float cl2 = fbm(cp * 5.0 + cl * 2.0);
      vec3 lb = Rt * lvp;
      float fc = fini(nB + cl * 0.02, 420.0, foot), ril = fc - fini(nB + cl * 0.02 + (lb - nB * dot(lb, nB)) * 0.0011, 420.0, foot);     // da vicino le nubi hanno grana e rilievo, con la luce che arriva di lato
      float cd = cl * 0.75 + cl2 * 0.45 - abs(nB.z) * 0.10 + fc * 0.26, cloud = smoothstep(0.50, 0.74, cd) * uClouds;
      // nubi bianche ma non bruciate: le più spesse riflettono quasi tutto, i veli meno, e sotto il Sole a picco si vede ancora la loro forma
      c = mix(c, vec3(0.97, 0.985, 1.0) * (diff * mix(0.62, 0.98, smoothstep(0.52, 0.84, cd + (cl2 - 0.5) * 0.35)) * clamp(1.0 + 1.5 * ril, 0.35, 1.5) + 0.004), cloud * 0.88);
      // riflesso speculare sull'oceano
      vec3 h = normalize(lvp - rd);
      // il mare increspato rompe l'immagine del Sole in un chiarore largo e dorato, più vivo al centro: non una palla bianca
      float nh = max(dot(nV, h), 0.0), sp = (pow(nh, 26.0) * 0.16 + pow(nh, 160.0) * 0.22) * (1.0 - cloud);
      c += spec * vec3(1.0, 0.90, 0.74) * mix(vec3(1.0, 0.6, 0.34), vec3(1.0), smoothstep(0.0, 0.2, ndl)) * sp * vis * smoothstep(0.0, 0.04, ndl);      // col Sole basso la scia sul mare si arrossa e si spegne piano
      // luci notturne grezze (centri abitati) sulla terra ferma: solo un accenno
      float night = smoothstep(0.02, -0.12, ndl);
      c += vec3(1.0, 0.72, 0.35) * 0.0 * night;
    }
    if (uAtmH.y > 0.0){
      // schiarita al bordo e velo atmosferico
      float rim = pow(1.0 - mu, 3.0);
      c += uAtmCol * rim * uAtmH.y * (mix(0.15, 0.02, uAtmH.z) + 1.6 * mix(term, smoothstep(-0.14, 0.52, ndl), 0.8) * vis);      // l'aria si spegne piano verso la notte: niente taglio netto sul bordo
      c = mix(c, c + uAtmCol * 0.12 * term, 0.5 * (1.0 - mu));
    }
    // le parti più chiare si comprimono piano invece di bruciarsi: Venere resta crema, Saturno oro pallido (le stelle abbagliano davvero, e la Terra ha già la sua luce)
    if (uKind != 3 && uKind != 4){ float m = max(c.r, max(c.g, c.b)); if (m > 0.6) c *= (0.6 + 0.36 * (1.0 - exp(-(m - 0.6) / 0.5))) / m; }
    // dalla Stazione Spaziale, verso mezzogiorno, nubi, aria e riflesso del Sole si sommavano sull'orizzonte: il bagliore diventava una nebbia bianca che copriva tutto. Da vicino il chiaro si ferma prima
    if (uKind == 4){ float m = max(c.r, max(c.g, c.b)); if (m > 0.66) c *= mix(1.0, (0.66 + 0.26 * (1.0 - exp(-(m - 0.66) / 0.42))) / m, uAtmH.z); }
    col = c;
    alpha = cov;
  }

  // ---------------------------------------------------------------------------- alone atmosferico per i raggi che sfiorano il limbo
  float glow = 0.0; vec3 glowCol = vec3(0.0);
  if (uAtmH.y > 0.0 && cov < 1.0){
    float tc = dot(uC, rd);
    vec3 q = rd * tc - uC;
    float dmin = length(q);
    vec3 qn = q / dmin, qp = Rt * qn;
    float h = dmin - uR / length(vec3(qp.xy, qp.z / uFlat));      // sopra la superficie vera, schiacciata ai poli: prima, su Saturno, l'aria era una calotta grigia staccata dal pianeta
    float H = max(uAtmH.x * uR, 1.0);
    float ndl = dot(qn, normalize(uSunC - uC));
    float g = exp(-max(h, 0.0) / H) * smoothstep(-0.25, 0.45, ndl) * uAtmH.y;
    g *= (h < 0.0) ? (1.0 - cov) : 1.0;
    glow = g * (1.0 - cov);
    glowCol = uAtmCol * glow;
    // di notte, da vicino, resta la luminescenza dell'aria: un filo verde a un centinaio di chilometri d'altezza, come si vede dalla Stazione Spaziale
    float ag = exp(-pow((h / uR - 0.0148) / 0.0030, 2.0)) * 0.045 * uAtmH.z * (1.0 - smoothstep(-0.25, 0.1, ndl)) * (1.0 - cov);
    glow += ag; glowCol += vec3(0.30, 0.66, 0.26) * ag;
    depthW = max(depthW, tc);
  }

  // ---------------------------------------------------------------------------- composizione: pianeta, anello, alone
  vec3 outC = col * alpha;
  float outA = alpha;
  bool ringFront = ringA > 0.0 && (cov <= 0.0 || tRing < tHit);
  if (ringFront){
    float ra = ringA * (1.0 - 0.0);
    outC = outC * (1.0 - ra) + ringC * ra;
    outA = outA + ra * (1.0 - outA);
    depthW = min(depthW, -rd.z * tRing * 1.0);
    // profondità dell'anello: punto in vista
    depthW = -(rd * (tRing)).z;
  }
  outC += glowCol * (1.0 - outA);
  outA = max(outA, min(glow * 0.0, 1.0));
  if (outA <= 0.0 && glow <= 0.0) discard;
  outC += uAria * outA;                                 // dalla Terra, di giorno, l'aria luminosa sta davanti anche ai corpi: la parte buia della Luna sparisce nell'azzurro
  outColor = vec4(outC * uOpacity, outA * uOpacity);
  gl_FragDepth = logDepth(max(depthW, 1e-6));
}`;

// ------------------------------------------------------------------------------------------ marcatori di punto
export const MARK_VERT = /* glsl */ `${COMMON}
in vec3 aPos;      // spazio vista
in vec4 aCol;      // rgb + dimensione px
in float aKind;
in float aAlpha;
uniform vec2 uProj;
uniform float uPix;
out vec4 vCol; out float vKind; out float vAlpha;
void main(){
  vec3 v = aPos;
  vCol = aCol; vKind = aKind; vAlpha = aAlpha;
  if (v.z >= -1e-6){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
  gl_Position = vec4(v.xy * uProj, 0.0, -v.z);
  gl_PointSize = aCol.a * uPix;
}`;
export const MARK_FRAG = /* glsl */ `${COMMON}
in vec4 vCol; in float vKind; in float vAlpha;
layout(location = 0) out vec4 outColor;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = length(q);
  float a;
  if (vKind < 0.5){ a = smoothstep(1.0, 0.7, d); }                       // punto pieno
  else if (vKind < 1.5){ a = smoothstep(1.0, 0.85, d) * smoothstep(0.55, 0.7, d); } // anello
  else if (vKind < 2.5){ a = smoothstep(1.0, 0.0, d) * 0.9; }              // alone morbido
  else { float m = abs(q.x) + abs(q.y); a = smoothstep(1.0, 0.85, m) * smoothstep(0.5, 0.68, m); } // rombo (sonde)
  if (a <= 0.0) discard;
  outColor = vec4(vCol.rgb * a, a * vAlpha);     // alfa ridotto con il colore: prima l'anello sbiadito restava opaco e diventava un cerchietto nero
}`;

// ------------------------------------------------------------------------------------------ linee larghe (orbite, traiettorie)
// Gli estremi arrivano già proiettati e ritagliati sullo schermo (OrbitLine.trace, in doppia precisione): vicino a un corpo la sua orbita ha punti a
// miliardi di chilometri e punti accanto alla telecamera, e in precisione singola la scheda grafica disegnava righe a caso.
export const LINE_VERT = /* glsl */ `${COMMON}
in vec2 aCorner;         // x: 0..1 lungo il segmento, y: −1..1 trasversale
in vec3 aA; in vec3 aB;  // estremi: x, y in pixel dal centro dello schermo, z = distanza lungo la vista (km)
in vec2 aP; in vec2 aN;  // punto prima di aA e punto dopo aB (uguali ad aA e aB se la linea comincia o finisce lì)
in vec2 aU;              // parametro di dissolvenza agli estremi
uniform vec2 uRes;       // risoluzione in pixel
uniform float uWidth;    // spessore in pixel
out vec2 vPx; out vec2 vInv;       // pixel; (1/w, u/w)
flat out vec2 vA; flat out vec2 vDir;
void main(){
  bool end = aCorner.x > 0.5;
  vec2 dir = aB.xy - aA.xy; float len = length(dir);
  if (len < 1e-3){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  dir /= len;
  vec2 nrm = vec2(-dir.y, dir.x);
  float hw = uWidth * 0.5 + 1.0;
  vec2 here = end ? aB.xy : aA.xy;
  // giunto ad angolo: i due segmenti vicini condividono gli stessi vertici, senza sovrapporsi (prima ogni giunto era un puntino più chiaro)
  vec2 od = end ? aN - aB.xy : aA.xy - aP;
  float ol = length(od);
  vec2 off = nrm;
  if (ol > 1e-3){ vec2 m = nrm + vec2(-od.y, od.x) / ol; float q = dot(m, nrm); if (q > 1.0) off = m / q; }
  vec2 sp = here + off * aCorner.y * hw;
  gl_Position = vec4(sp / (uRes * 0.5), 0.0, 1.0);
  float iw = 1.0 / (end ? aB.z : aA.z);
  vInv = vec2(iw, (end ? aU.y : aU.x) * iw);
  vPx = sp; vA = aA.xy; vDir = dir;
}`;
export const LINE_FRAG = /* glsl */ `${COMMON}
in vec2 vPx; in vec2 vInv;
flat in vec2 vA; flat in vec2 vDir;
uniform vec4 uColor;
uniform float uWidth;
uniform vec2 uFade;      // x: alfa al capo (u=0), y: alfa in coda (u=1)
layout(location = 0) out vec4 outColor;
void main(){
  vec2 q = vPx - vA;
  float d = abs(q.x * vDir.y - q.y * vDir.x);
  float a = clamp(uWidth * 0.5 + 0.5 - d, 0.0, 1.0);
  float f = mix(uFade.x, uFade.y, clamp(vInv.y / vInv.x, 0.0, 1.0));
  a *= f * uColor.a;
  if (a <= 0.003) discard;
  outColor = vec4(uColor.rgb * a, a);
  gl_FragDepth = logDepth(1.0 / vInv.x);
}`;

// ------------------------------------------------------------------------------------------ punti nel sistema solare (fasce, nube di Oort)
export const BELT_VERT = /* glsl */ `${COMMON}
in vec4 aEl0;     // a (km), e, i, Ω  (rad)
in vec4 aEl1;     // ω, M0 (rad), dimensione, tinta
uniform vec3 uCamRel;        // posizione del Sole rispetto alla camera (vista, km)
uniform mat3 uViewFromEq;    // equatoriale → vista
uniform vec2 uProj;
uniform float uDays;         // giorni dal J2000
uniform float uGiri;         // i Troiani: tutti con lo stesso passo, i giri fatti da Giove dal J2000 (-1: ognuno con il suo)
uniform float uPix, uMaxPoint;
uniform float uPxR;          // pixel per radiante
uniform float uMu;
uniform float uWarp;         // 0..1 compressione delle distanze
uniform float uGain;
uniform vec3 uColor;
uniform float uPeri0;        // raggio di riferimento per la compressione (km)
out vec4 vCol;
float warpR(float r){
  if (uWarp <= 0.0) return r;
  float r0 = uPeri0;
  float p = mix(1.0, 0.5, uWarp);
  float lr = log(max(r, 1.0) / r0);
  float s = smoothstep(log(2.0e4 * 1.496e8 / r0), log(1.0e5 * 1.496e8 / r0), lr);   // oltre 2e4..1e5 UA si torna lineari
  float k = (p - 1.0) * lr * (1.0 - s);
  return r * exp(k);
}
void main(){
  float a = aEl0.x, e = aEl0.y, inc = aEl0.z, Om = aEl0.w, w = aEl1.x;
  float n = sqrt(uMu / (a * a * a));
  float M = aEl1.y + (uGiri > -1.0 ? TAU * uGiri : n * uDays * 86400.0);
  M = mod(M, TAU);
  float E = M;
  for (int k = 0; k < 6; k++) E -= (E - e * sin(E) - M) / (1.0 - e * cos(E));
  float x = a * (cos(E) - e), y = a * sqrt(1.0 - e * e) * sin(E);
  float cO = cos(Om), sO = sin(Om), ci = cos(inc), si = sin(inc), cw = cos(w), sw = sin(w);
  vec3 P = vec3(cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si);
  vec3 Q = vec3(-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si);
  vec3 pe = P * x + Q * y;                      // eclittica
  // eclittica → equatoriale
  const float cE = 0.9174820621, sE = 0.3977771559;
  vec3 pq = vec3(pe.x, cE * pe.y - sE * pe.z, sE * pe.y + cE * pe.z);
  float rr = length(pq);
  pq *= warpR(rr) / max(rr, 1.0);
  vec3 v = uViewFromEq * pq + uCamRel;
  // un puntino di un pixel si accende e si spegne secondo dove cade fra un pixel e l'altro. Sparsi non si nota; da lontano, raccolti a migliaia attorno al Sole, pulserebbero tutti insieme:
  // lì diventano più larghi e sfumati, con la stessa luce in tutto
  float s0 = clamp(aEl1.z * uPix, 1.0, uMaxPoint), s = mix(max(3.0, s0), s0, smoothstep(20.0, 90.0, length(pq) * uPxR / max(-v.z, 1.0)));
  vCol = vec4(uColor * (0.5 + aEl1.w), uGain * s0 * s0 / (s * s));
  gl_PointSize = s;
  if (v.z >= -1e-3){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
  gl_Position = vec4(v.xy * uProj, 0.0, -v.z);
}`;
export const BELT_FRAG = /* glsl */ `${COMMON}
in vec4 vCol;
layout(location = 0) out vec4 outColor;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(q, q);
  if (d2 > 1.0) discard;
  float f = exp(-d2 * 2.5);
  outColor = vec4(vCol.rgb * vCol.a * f, 1.0);
}`;

// ------------------------------------------------------------------------------------------ alone del Sole e delle stelle (sprite grande)
export const GLOW_VERT = /* glsl */ `${COMMON}
in vec2 aCorner;
uniform vec3 uC;
uniform float uSize;       // raggio dell'alone in km
uniform vec2 uProj;
out vec2 vQ;
out vec3 vP;
void main(){
  float d = length(uC);
  vec3 n = uC / d;
  vec3 u = normalize(cross(n, abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 v = cross(n, u);
  vec3 pv = uC + (aCorner.x * u + aCorner.y * v) * uSize;
  vQ = aCorner; vP = pv / d;
  if (pv.z >= -1e-6){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  gl_Position = vec4(pv.xy * uProj, 0.0, -pv.z) / d;      // diviso per la distanza: oltre i 400 miliardi di chilometri la scheda grafica deformava il rettangolo
}`;
export const GLOW_FRAG = /* glsl */ `${COMMON}
in vec2 vQ;
in vec3 vP;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uCore;      // raggio della stella rispetto all'alone
uniform float uAdapt;     // 1 = la stella è vicina e se ne vede la superficie: l'alone le sta attorno, non davanti
uniform float uAbb;       // più di 0: non è l'alone, è il bagliore che la stella aveva da punto (stesso profilo di STARS_FRAG), con questa forza. Meno di 0: è la corona del Sole in un'eclissi totale
uniform float uAsse;      // direzione dell'asse del Sole, per la corona
uniform vec4 uOrlo;       // chi copre il Sole: direzione, e seno del suo raggio visto da qui
uniform float uPxA;       // quanto è largo un pixel, in radianti
uniform float uSopra;     // 1 = si disegna davanti al disco della sua stella: ne schiarisce solo l'orlo
layout(location = 0) out vec4 outColor;
void main(){
  float d = length(vQ);
  if (d > 1.0) discard;
  if (uAbb > 0.0){ outColor = vec4(uColor * uAbb * (exp(-d * d * 7.0) + 0.35 * pow(1.0 - d, 2.5)), 1.0); return; }
  if (uAbb < 0.0){      // brillante vicino all'orlo, strisce lunghe verso l'equatore, pennacchi corti ai poli, e qualche protuberanza rosa (idrogeno)
    float h = max(d / uCore - 1.0, 0.0), th = atan(vQ.y, vQ.x) - uAsse; vec2 q = vec2(cos(th), sin(th));
    float s1 = vnoise(vec3(q * 2.3, 4.0)), s2 = vnoise(vec3(q * 7.0, 9.0)), s3 = vnoise(vec3(q * 24.0, 2.0)), l = mix(0.55, 1.6, q.y * q.y * (0.35 + 0.9 * s1));
    float k = (0.85 * exp(-h * 5.0) + 0.5 * exp(-h * 1.35 / l) * (0.3 + 1.1 * s1 * s2 + 0.3 * s3)) * smoothstep(1.0, 0.7, d);
    // contro una luce così forte l'orlo della Luna veniva a gradini, che si muovevano con lei: la corona comincia un pixel più in là, sfumando
    float orlo = smoothstep(-0.1, 1.3, (length(cross(normalize(vP), uOrlo.xyz)) - uOrlo.w) / uPxA); orlo *= orlo;
    outColor = vec4(-uAbb * orlo * (uColor * k + vec3(1.0, 0.16, 0.26) * smoothstep(0.62, 0.86, vnoise(vec3(q * 5.0, 1.0))) * exp(-h * 38.0)), 1.0); return;
  }
  float g = exp(-d * d * 9.0) * 0.9 + pow(max(1.0 - d, 0.0), 6.0) * 0.5 + exp(-d * 28.0) * 1.8;
  float e = (d - uCore) / uCore, f = max(e, 0.0);
  g = mix(g, 0.62 * g + 0.12 * exp(-f * 20.0) + 0.26 * exp(-f * 4.0), uAdapt);      // un orlo di luce che sfuma: la corona. Resta sotto la luce del disco, se no l'orlo sembra scuro
  if (e < 0.0) g *= mix(1.0, exp(e * 12.0), uSopra);
  outColor = vec4(uColor * g * uIntensity, 1.0);
}`;
