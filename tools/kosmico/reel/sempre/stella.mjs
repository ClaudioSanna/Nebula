// La luce che illuminava lo schermo diventa una stella: un rettangolo di luce bianca si arrotonda, si stringe, e comincia a bruciare. La superficie è rumore che ribolle su una sfera (i granuli), più scura verso l'orlo come nel Sole.
import { dolce } from '../tela.mjs';
import { lerp } from '../sculture.mjs';
import { TESTA_F, FORMA } from './motore.mjs';
import { piano } from './quadro.mjs';
const S = TESTA_F + FORMA + `in vec2 px; uniform vec4 uF, uK; uniform vec2 uM;
float dado(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float rum(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(mix(dado(i), dado(i + vec3(1, 0, 0)), f.x), mix(dado(i + vec3(0, 1, 0)), dado(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dado(i + vec3(0, 0, 1)), dado(i + vec3(1, 0, 1)), f.x), mix(dado(i + vec3(0, 1, 1)), dado(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// uF: centro, mezzo lato largo, mezzo lato alto. uK: raggio degli angoli, quanto è stella, secondi, luce. uM: quanto copre, respiro
void main() {
  vec2 d = px - uF.xy; float s = stanza(px, uF, uK.x), R = uF.w, dentro = clamp(0.5 - s, 0.0, 1.0), u = uK.y; vec2 q = d / uF.zw; vec3 telo = vec3(0.56, 0.535, 0.48) * (1.0 - 0.34 * dot(q, q) * 0.5), c = telo;
  vec3 st = vec3(0.0); if (u > 0.001) {
    float r = length(d) / R, m = sqrt(max(1.0 - r * r, 0.0)); vec3 n = vec3(d / R, m); float a = uK.z * 0.05, ca = cos(a), sa = sin(a); n = vec3(ca * n.x + sa * n.z, n.y, ca * n.z - sa * n.x);
    float g1 = rum(n * 9.0 + vec3(0.0, uK.z * 0.10, 0.0)), g2 = rum(n * 21.0 + vec3(g1 * 2.0, 0.0, uK.z * 0.17)), g3 = rum(n * 4.0 + 11.0), g = 0.55 * g2 + 0.3 * g1 + 0.35 * g3; float lim = 0.22 + 0.78 * pow(m, 0.7);
    vec3 col = mix(vec3(1.0, 0.27, 0.05), vec3(1.0, 0.66, 0.27), smoothstep(0.15, 1.0, lim)); st = col * lim * max(0.45 + 1.5 * (g - 0.28), 0.12) * 1.5; }
  c = mix(telo, st, u) * uK.w * dentro; float fuori = max(s, 0.0), orlo = 1.0 - smoothstep(300.0, 540.0, fuori); c += u * uK.w * orlo * (vec3(1.0, 0.42, 0.12) * 0.55 * exp(-fuori / (R * 0.1)) + vec3(1.0, 0.5, 0.18) * 0.17 * exp(-fuori / (R * 0.42)) + vec3(0.9, 0.42, 0.18) * 0.045 * exp(-fuori / (R * 1.5))) * (1.0 - dentro) * (1.0 + 0.1 * uM.y);
  c *= mix(vec3(1.0), vec3(1.0, 0.55, 0.3), (1.0 - uM.x) * u);
  esce = vec4(c * uM.x, dentro * uM.x);
}`;
export const preparaStella = (M) => M.programma('stella', null, S);
// si stringe da 101,2 a 102,9 e sale al suo posto; poi, piano, cresce
export const POSTO = [960, 262]; const STRINGE = piano([[101.15, 0], [102.95, 1]]), BRUCIA = piano([[101.7, 0], [103.1, 1]]), CRESCE = piano([[103, 74], [107.6, 96], [113.6, 96], [116.2, 92]]);
export function stella(M, t, R, quanto = 1) {
  const u = STRINGE(t), r = CRESCE(t), tondo = dolce(u / 0.55), a = R ? R.w / 2 : r, b = R ? R.h / 2 : r, hw = lerp(a, r, u), hh = lerp(b, r, u), w = hh + (hw - hh) * (1 - tondo) ** 1.5, x = lerp(R ? R.x : POSTO[0], POSTO[0], u), y = lerp(R ? R.y : POSTO[1], POSTO[1], u), m = Math.max(w, hh) + 560, vivo = piano([[111.1, 0], [111.9, 1], [113.4, 0.25]])(t);
  M.riquadro('stella', { uF: [x, y, w, hh], uK: [Math.min(w, hh) * tondo, BRUCIA(t), t, 1 + 0.35 * vivo], uM: [quanto, vivo] }, [x - m, y - m, 2 * m, 2 * m]);
}
