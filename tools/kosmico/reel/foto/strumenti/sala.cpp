// La sala del cinema del capitolo «Da sempre?», vista da chi siede dietro a tre amici. L'unica luce è quella dello schermo, e qui la si segue davvero, raggio per raggio (path tracing):
// l'immagine che ne esce dice quanta luce arriva in ogni punto quando lo schermo è tutto bianco; nel video la si moltiplica per la luce di quello che si sta proiettando.
// g++ -O3 -march=native -ffast-math -pthread sala.cpp -o sala && ./sala <larghezza> <campioni> <sala|teste> uscita.raw      (float, rosso verde blu quanto-copre, riga per riga)
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <thread>
#include <vector>
#include <atomic>
#include <algorithm>
struct V { float x, y, z; }; static inline V v(float x, float y, float z) { return {x, y, z}; }
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; } static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; } static inline V operator*(V a, float k) { return {a.x * k, a.y * k, a.z * k}; } static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } static inline float len(V a) { return sqrtf(dot(a, a)); } static inline V uni(V a) { return a * (1.f / len(a)); } static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; } static inline float sm(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); } static inline float mx(float a, float b, float t) { return a + (b - a) * t; }
static inline float smin(float a, float b, float k) { float h = fmaxf(k - fabsf(a - b), 0.f) / k; return fminf(a, b) - h * h * k * 0.25f; }
static inline float scat(V p, V b, float r) { V q = {fabsf(p.x) - b.x + r, fabsf(p.y) - b.y + r, fabsf(p.z) - b.z + r}; V m = {fmaxf(q.x, 0), fmaxf(q.y, 0), fmaxf(q.z, 0)}; return len(m) + fminf(fmaxf(q.x, fmaxf(q.y, q.z)), 0) - r; }
static inline float uovo(V p, V r) { float k0 = len(v(p.x / r.x, p.y / r.y, p.z / r.z)), k1 = len(v(p.x / (r.x * r.x), p.y / (r.y * r.y), p.z / (r.z * r.z))); return k1 < 1e-5f ? -fminf(r.x, fminf(r.y, r.z)) : k0 * (k0 - 1) / k1; }
static inline float stecca(V p, V a, V b, float r0, float r1) { V pa = p - a, ba = b - a; float h = cl(dot(pa, ba) / dot(ba, ba), 0, 1); return len(pa - ba * h) - mx(r0, r1, h); }
static inline float hs(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) / 16777215.f; }
static float rum(V p) { int i = (int)floorf(p.x), j = (int)floorf(p.y), k = (int)floorf(p.z); float x = p.x - i, y = p.y - j, z = p.z - k; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z); return mx(mx(mx(hs(i, j, k), hs(i + 1, j, k), x), mx(hs(i, j + 1, k), hs(i + 1, j + 1, k), x), y), mx(mx(hs(i, j, k + 1), hs(i + 1, j, k + 1), x), mx(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), x), y), z); }

// misure in metri. Lo schermo sta a z = 0, largo 8 e alto 4,5; chi guarda sta a z = 10
const float SY = 3.60f, SW = 4.f, SH = 2.25f, EY = 2.36f; const float FILA = 8.5f, PASSO = 0.64f;
static inline float terra(float z) { return z < 2 ? 0 : (z - 2) * 0.135f; }
static bool CONTESTE = true;
// la poltrona vista da dietro: lo schienale imbottito, con gli angoli alti tondi, e i braccioli
static float poltrona(V p) { float t = p.z * 0.97f - p.y * 0.16f; V q = v(p.x, p.y, t); float s = scat(q - v(0, 0.62f, 0), v(0.27f, 0.33f, 0.055f), 0.055f); float top = len(v(fmaxf(fabsf(q.x) - 0.13f, 0), fmaxf(q.y - 0.81f, 0), 0)) - 0.14f; s = fmaxf(s, -fmaxf(-top, 0) - 1e3f); float a = scat(v(fabsf(p.x) - PASSO / 2, p.y - 0.5f, p.z + 0.17f), v(0.035f, 0.03f, 0.2f), 0.025f), g = scat(v(fabsf(p.x) - PASSO / 2, p.y - 0.25f, p.z + 0.1f), v(0.02f, 0.26f, 0.12f), 0.015f); return 0.85f * fminf(s, fminf(a, g)); }
// le tre persone. p: rispetto al centro della testa; chi: 0 Hoyle, 1 Bondi, 2 Gold. Torna la distanza, e che cos'è (5 capelli, 6 pelle, 7 stoffa)
static float persona(V p, int chi, int &che) {
  const float incl[3] = {0.05f, -0.03f, 0.13f}, gira[3] = {-0.05f, 0.1f, 0.34f}; float c = cosf(incl[chi]), s = sinf(incl[chi]); V h = v(p.x, p.y + 0.12f, p.z); h = v(h.x * c - h.y * s, h.x * s + h.y * c, h.z); h.y -= 0.12f; float cg = cosf(gira[chi]), sg = sinf(gira[chi]); h = v(h.x * cg + h.z * sg, h.y, -h.x * sg + h.z * cg);
  // il cranio, la mascella appena, il collo, le orecchie
  float testa = smin(uovo(h - v(0, 0.01f, 0.012f), v(0.076f, 0.105f, 0.095f)), uovo(h - v(0, -0.055f, -0.02f), v(0.06f, 0.075f, 0.07f)), 0.03f); float collo = stecca(p, v(0, -0.07f, 0.012f), v(0, -0.2f, 0.03f), chi == 2 ? 0.05f : 0.056f, chi == 2 ? 0.055f : 0.064f);
  float orec = uovo(v(fabsf(h.x) - 0.08f, h.y + 0.012f, h.z + 0.012f), v(0.012f, 0.031f, 0.019f)); float pelle = smin(smin(testa, collo, 0.02f), orec, 0.008f);
  // i capelli: un guscio più grande del cranio, fino alla nuca, con il suo disegno
  V k = h; float n1 = rum(k * 26.f + v(3.1f * chi, 0, 7)), n2 = rum(k * 62.f + v(9, 2.f * chi, 1)), g; V rr; V dove;
  if (chi == 0) { rr = v(0.09f, 0.112f, 0.106f); dove = v(0.002f, 0.026f, 0.014f); float onda = sinf(k.x * 55.f + 4 * n1 + k.y * 20.f) * 0.0028f + sinf(k.y * 70.f + k.x * 30.f + 3 * n1) * 0.002f; g = uovo(k - dove, rr) - onda - (n2 - 0.5f) * 0.006f; g = smin(g, uovo(k - v(0.028f, 0.118f, 0.0f), v(0.055f, 0.026f, 0.06f)) - onda, 0.03f); }
  else if (chi == 1) { rr = v(0.088f, 0.104f, 0.104f); dove = v(0, 0.032f, 0.014f); float ric = 0; for (int i = 0; i < 2; i++) { float f = i ? 110.f : 64.f; V q = k * f; V c0 = v(floorf(q.x + 0.5f), floorf(q.y + 0.5f), floorf(q.z + 0.5f)); ric += (0.5f - len(q - c0)) / f * (i ? 0.4f : 0.62f) * (0.6f + 0.6f * hs((int)c0.x + 50, (int)c0.y + 50, (int)c0.z + 50 * i)); } g = uovo(k - dove, rr) - ric - (n1 - 0.5f) * 0.01f; }
  else { rr = v(0.083f, 0.1f, 0.102f); dove = v(0, 0.03f, 0.013f); float riga = sinf((k.x + 0.25f * k.y) * 210.f + 5 * n1) * 0.0008f; g = uovo(k - dove, rr) - riga - (n2 - 0.5f) * 0.003f; }
  float giu = sm(0.0f, chi == 1 ? -0.085f : -0.1f, k.y + 0.008f * (n1 - 0.5f)); g += 0.03f * giu * giu; g = fmaxf(g, (-(k.z + 0.058f) + 0.35f * fmaxf(k.y - 0.05f, 0)) * 0.8f);      // davanti la fronte è libera
  // giacca: spalle, colletto
  float sp = smin(stecca(p, v(-0.155f, -0.31f, 0.03f), v(0.155f, -0.31f, 0.03f), 0.072f, 0.072f), uovo(p - v(0, -0.46f, 0.03f), v(0.215f, 0.22f, 0.125f)), 0.07f); sp = smin(sp, stecca(p, v(-0.05f, -0.235f, 0.035f), v(0.05f, -0.235f, 0.035f), 0.05f, 0.05f), 0.06f); { float an = len(v(p.x * 0.95f, 0, p.z - 0.03f)) - 0.069f, al = p.y + 0.178f - 0.22f * (p.z - 0.03f); sp = smin(sp, sqrtf(an * an + al * al * 0.55f) - 0.0125f, 0.022f); }
  float d = pelle; che = 6; if (g < d) { d = g; che = 5; } if (sp < d) { d = sp; che = 7; } return d;
}
static const V TE[3] = {{-PASSO + 0.03f, 2.205f, FILA}, {0.012f, 2.16f, FILA + 0.02f}, {PASSO - 0.055f, 2.175f, FILA - 0.03f}};
struct H { float d; int m; };
static H mondo(V p) {
  H o = {1e9f, 0}; auto u = [&](float d, int m) { if (d < o.d) { o.d = d; o.m = m; } };
  u((p.y - terra(p.z)) * 0.985f, 1); u(p.z + 0.25f, 2); u(9.2f - p.y, 3);
  float ax = fabsf(p.x); { float pil = scat(v(ax - 10.3f, p.y - 4.5f, fmodf(p.z + 31.5f, 3.f) - 1.5f), v(0.28f, 4.6f, 0.42f), 0.04f); u(fminf(10.4f - ax, pil), 2); }
  u(scat(v(p.x, p.y - 0.5f, p.z - 0.55f), v(7.4f, 0.5f, 0.95f), 0.05f), 4);      // il palco
  // il boccascena: una cornice con due scanalature
  { float q = fmaxf(ax - 7.25f, p.y - 6.75f), fuori = scat(v(p.x, p.y - 3.9f, p.z - 0.45f), v(8.15f, 3.75f, 0.35f), 0.05f); float sc = 0.05f * (sm(0.1f, 0.16f, q) - sm(0.3f, 0.36f, q) + sm(0.45f, 0.5f, q) - sm(0.62f, 0.68f, q)); u(fmaxf(fuori + sc, -q), 8); }
  // le tende: pieghe che cadono dritte, più strette in alto
  if (p.z < 1.6f) { float fase = p.x * 12.5f + 0.7f * sinf(p.x * 3.1f) + 0.18f * sinf(p.y * 1.7f + p.x * 2), z = 0.36f + 0.1f * sinf(fase) + 0.03f * sinf(fase * 2.3f + 1); float t = fmaxf((p.z - z) * 0.6f, fmaxf(4.38f + 0.05f * sinf(p.y * 2.2f) - ax, fmaxf(ax - 7.3f, 0.98f - p.y))); u(t, 9);
    float su = cl((p.y - 6.f) * 1.2f, 0, 1), fv = p.x * 13.f + 0.6f * sinf(p.x * 2.3f), zv = 0.68f + (0.085f - 0.035f * su) * sinf(fv) + 0.012f * sinf(fv * 2.7f), orlo = 6.17f - 0.13f * fabsf(sinf(p.x * 1.18f)); u(fmaxf((fabsf(p.z - zv) - 0.012f) * 0.55f, fmaxf((orlo - p.y) * 0.9f, ax - 7.3f)), 12); } else u(p.z - 0.95f, 9);
  // le poltrone, in file, e quelle della nostra
  { const float passo = 0.94f; float kk = (p.z - 3.3f) / passo, k0 = cl(roundf(kk), 0, 4), K[2] = {k0, cl(k0 + (kk > k0 ? 1.f : -1.f), 0, 4)}; for (int a = 0; a < (K[1] == K[0] ? 1 : 2); a++) { float zf = 3.3f + K[a] * passo, xf = p.x - PASSO * 0.5f * fmodf(K[a], 2), i0 = cl(roundf(xf / PASSO), -12, 12), I[2] = {i0, i0 + (xf > i0 * PASSO ? 1.f : -1.f)}; for (float i : I) u(poltrona(v(xf - i * PASSO, p.y - terra(zf), p.z - zf)), 10); } }
  if (CONTESTE) { const float Q = 0.585f; float i0 = cl(roundf(p.x / Q), -4, 4), I[2] = {i0, i0 + (p.x > i0 * Q ? 1.f : -1.f)}; for (float i : I) u(poltrona(v(p.x - i * Q, p.y - terra(FILA) - 0.25f, p.z - FILA - 0.19f)), 11); for (int c = 0; c < 3; c++) { V q = p - TE[c]; float b = len(q - v(0, -0.25f, 0)) - 0.52f; if (b > 0.1f) { u(b, 7); continue; } int che; float d = persona(q, c, che) * 0.72f; u(d, che); } }
  return o;
}
static V colore(int m, V p) { switch (m) { case 1: return v(0.16f, 0.10f, 0.08f); case 2: return v(0.25f, 0.18f, 0.13f); case 3: return v(0.3f, 0.25f, 0.2f); case 4: return v(0.2f, 0.12f, 0.07f); case 5: return v(0.05f, 0.042f, 0.036f); case 6: return v(0.42f, 0.27f, 0.2f); case 7: return v(0.07f, 0.07f, 0.078f); case 8: return v(0.52f, 0.37f, 0.16f); case 9: return v(0.42f, 0.045f, 0.045f); case 12: return v(0.3f, 0.034f, 0.034f); case 10: case 11: return v(0.27f, 0.045f, 0.04f); } return v(0.1f, 0.1f, 0.1f); }
struct R { unsigned s; float f() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s & 0xffffff) / 16777216.f; } };
// cammina lungo un raggio; torna la distanza, o -1. Lo schermo (un rettangolo a z = 0) lo si controlla a parte
static float cammina(V o, V d, float fin, int &m) { float t = 0.002f; for (int i = 0; i < 260 && t < fin; i++) { H h = mondo(o + d * t); m = h.m; if (h.d < 0.0006f + 0.00025f * t) return t; t += h.d; } return t < fin ? t : -1; }
static V normale(V p) { const float e = 0.0012f; float d = mondo(p).d; V n = {mondo(p + v(e, 0, 0)).d - d, mondo(p + v(0, e, 0)).d - d, mondo(p + v(0, 0, e)).d - d}; return uni(n); }
static float schermo(V o, V d) { if (d.z >= -1e-5f) return -1; float t = (0.02f - o.z) / d.z; if (t <= 0) return -1; V p = o + d * t; return fabsf(p.x) < SW && fabsf(p.y - SY) < SH ? t : -1; }
// la luce che arriva dallo schermo in un punto (un punto a caso dello schermo per volta)
// (la si fa partire da mezzo metro davanti alla tela: così le tende ai lati la prendono di striscio, e le pieghe si vedono)
static float diretta(V p, V n, R &r, float avvolge) { V q = v((r.f() * 2 - 1) * SW, SY + (r.f() * 2 - 1) * SH, p.z < 1.5f && (fabsf(p.x) > SW || p.y > SY + SH) ? 1.25f : 0.02f), l = q - p; float d = len(l); l = l * (1 / d); float a = dot(n, l), b = l.z * -1.f; a = (a + avvolge) / (1 + avvolge); if (a <= 0 || b <= 0) return 0; int m; if (cammina(p + n * 0.006f, l, d - 0.05f, m) > 0) return 0; return a * b * (4 * SW * SH) / (d * d) / 3.14159f; }
int main(int c, char **a) {
  int W = atoi(a[1]), N = atoi(a[2]), HH = W * 9 / 16; bool teste = !strcmp(a[3], "teste"); CONTESTE = teste; std::vector<float> O(W * HH * 4, 0.f); std::atomic<int> riga{0}; float f = 1125.f * W / 1920.f;
  int X0 = 0, Y0 = 0, X1 = W, Y1 = HH; if (c > 8) { X0 = atoi(a[5]); Y0 = atoi(a[6]); X1 = atoi(a[7]); Y1 = atoi(a[8]); } riga = Y0;      // un riquadro solo, per le prove
  auto lavora = [&](int id) { for (int y; (y = riga++) < Y1;) for (int x = X0; x < X1; x++) { R r{(unsigned)(y * 7919 + x * 104729 + 1) * 2654435761u | 1u}; for (int i = 0; i < 6; i++) r.f(); V S = {0, 0, 0}; float al = 0;
    for (int s = 0; s < N; s++) { V o = v(0, EY, 10), d = uni(v((x + r.f() - W / 2.f) / f, -(y + r.f() - HH / 2.f) / f, -1)), T = v(1, 1, 1), L = {0, 0, 0}; bool dentro = true;
      for (int b = 0; b < 4; b++) { int m = 0; float ts = schermo(o, d), t = cammina(o, d, ts > 0 ? ts : 40.f, m); if (t < 0) { if (b == 0) dentro = false; break; } V p = o + d * t; if (b == 0 && teste && !(m >= 5 && m <= 7) && m != 11) { dentro = false; break; }
        V n = normale(p), al = colore(m, p); float avv = m == 5 ? 0.3f : m == 7 || m >= 9 ? 0.12f : 0.f; L = L + T * al * diretta(p, n, r, avv);
        if (m == 5 || m == 7 || m >= 9) { float g = 1 - fabsf(dot(n, d)); g = g * g * g * g; L = L + T * (al * 0.6f + v(0.02f, 0.02f, 0.02f)) * g * diretta(p, n, r, 0.55f) * (m == 5 ? 3.2f : 1.3f); }      // la peluria dei capelli e del velluto si accende di taglio
        T = T * al; float u1 = r.f() * 6.28318f, u2 = r.f(), q = sqrtf(u2); V w = fabsf(n.x) > 0.5f ? v(0, 1, 0) : v(1, 0, 0), e1 = uni(cross(n, w)), e2 = cross(n, e1); d = uni(e1 * (cosf(u1) * q) + e2 * (sinf(u1) * q) + n * sqrtf(1 - u2)); o = p + n * 0.006f; }
      float mx3 = fmaxf(L.x, fmaxf(L.y, L.z)); if (mx3 > 3) L = L * (3 / mx3); S = S + L; al += dentro; }
    float *z = &O[4 * (y * W + x)]; z[0] = S.x / N; z[1] = S.y / N; z[2] = S.z / N; z[3] = al / N; } };
  std::vector<std::thread> th; for (int i = 0; i < 4; i++) th.emplace_back(lavora, i); for (auto &t : th) t.join(); FILE *q = fopen(a[4], "wb"); fwrite(O.data(), 4, O.size(), q); fclose(q);
}
