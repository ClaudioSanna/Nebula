// «Una strada di campagna, di notte, e in fondo una casa con una finestra accesa»: l'inquadratura del film che si vede al cinema nel capitolo «Da sempre?».
// Non è presa da «Incubi notturni» (1945): è dipinta qui, in bianco e nero, controluce, con la luna dietro le nuvole. La finestra è larga un sedicesimo dell'immagine e ha la sua stessa forma:
// avvicinandosi, dentro la finestra ci può stare di nuovo la stessa strada.
// g++ -O3 -march=native -ffast-math -pthread casa.cpp -o casa && ./casa <larghezza> <x0> <y0> <lato> uscita.raw      (x0, y0, lato: il pezzo da dipingere, in frazioni dell'immagine; float, luce e quanto è finestra)
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>
#include <atomic>
#include <algorithm>
typedef float F; static inline F cl(F x, F a, F b) { return x < a ? a : x > b ? b : x; } static inline F sm(F a, F b, F x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); } static inline F mx(F a, F b, F t) { return a + (b - a) * t; } static inline F ex(F x) { return expf(-x * x); }
static inline F hs(int x, int y) { unsigned h = x * 374761393u + y * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) / 16777215.f; }
static F rum(F x, F y) { int i = (int)floorf(x), j = (int)floorf(y); x -= i; y -= j; x = x * x * x * (x * (6 * x - 15) + 10); y = y * y * y * (y * (6 * y - 15) + 10); return mx(mx(hs(i, j), hs(i + 1, j), x), mx(hs(i, j + 1), hs(i + 1, j + 1), x), y); }
static F nuv(F x, F y, int n, F g = 0.5f) { F a = 0.5f, s = 0, t = 0; for (int i = 0; i < n; i++) { s += a * rum(x, y); t += a; a *= g; F u = x * 1.6f + y * 1.2f, w = -x * 1.2f + y * 1.6f; x = u + 13.7f; y = w + 5.3f; } return s / t; }
// la camera: a un metro e settanta da terra, in mezzo alla strada. Metri; z è la distanza. L'immagine è larga W e alta 9/16 W; f = 1,2071 W (45 gradi)
const F FO = 1.20711f, OR = 0.605f, EY = 1.7f;      // OR: dove sta l'orizzonte, in altezze d'immagine
const F ZC = 42, LARG = ZC / FO, FW = LARG / 16, FH = FW * 9 / 16;      // la casa a 42 metri; la finestra
const F XF = 2.35f;      // la finestra, in metri a destra del centro
// il terreno, e la strada che ci serpeggia
static F via(F z) { return 1.9f * sinf(z * 0.085f - 0.25f) * sm(2, 16, z) * (1 - 0.45f * sm(20, 42, z)) + XF * 0.62f * sm(18, 44, z) + 0.35f * ex((z - 4) / 3); }
static F piano(F x, F z) { F b = 1.15f * sm(12, 46, z) + 0.9f * sm(48, 140, z) + 0.55f * (nuv(x * 0.07f + 3, z * 0.07f, 3) - 0.5f) * sm(3, 14, fabsf(x - via(z))); return b; }
struct T { F h, strada, solco; };
static T suolo(F x, F z, bool fine) { F d = x - via(z), a = fabsf(d), la = 1.55f, st = 1 - sm(la - 0.25f, la + 0.3f, a + 0.35f * (nuv(x * 1.3f, z * 1.3f, 2) - 0.5f)), so = ex((a - 0.72f) / 0.23f) * st, h = piano(x, z);
  h += 0.16f * sm(la, la + 1.2f, a) - 0.075f * so + 0.03f * ex(d / 0.35f) * st; if (fine) { h += (nuv(x * 5.5f, z * 5.5f, 4, 0.6f) - 0.5f) * (0.055f * st + 0.17f * (1 - st)) * (1 - 0.6f * so); h += (1 - st) * 0.16f * sm(0.35f, 0.8f, nuv(x * 2.1f + 9, z * 2.1f, 3)); } return {h, st, so}; }
// i rami: pezzi di linea con il loro spessore, messi a una distanza e proiettati
struct B { F x0, y0, r0, x1, y1, r1, z, z1; }; static std::vector<B> RAMI; static unsigned sm0 = 12345; static F ca() { sm0 ^= sm0 << 13; sm0 ^= sm0 >> 17; sm0 ^= sm0 << 5; return (sm0 & 0xffffff) / 16777216.f; }
static void ramo(F x, F y, F z, F an, F l, F r, int liv, F vento) { int n = 5 + (liv < 2 ? 4 : 0); F px = x, py = y, a = an, rr = r; for (int i = 0; i < n; i++) { a += (ca() - 0.5f) * 0.34f + vento * 0.035f; a = mx(a, 1.5708f, liv > 1 ? 0.03f : 0.05f); F q = l / n, nx = px + cosf(a) * q, ny = py + sinf(a) * q, nr = rr * (i == n - 1 ? 0.72f : 0.94f); RAMI.push_back({px, py, rr, nx, ny, nr, z, z}); px = nx; py = ny; rr = nr;
    if (liv < 7 && rr > 0.0035f && (i > 0 || liv > 0) && ca() < (liv < 2 ? 0.75f : 0.62f)) { F lato = ca() < 0.5f ? -1 : 1; ramo(px, py, z, a + lato * (0.45f + 0.65f * ca()), l * (0.5f + 0.3f * ca()), rr * (0.45f + 0.25f * ca()), liv + 1, vento); } }
  if (liv < 7 && rr > 0.003f) { ramo(px, py, z, a + 0.3f + 0.25f * ca(), l * 0.72f, rr * 0.78f, liv + 1, vento); ramo(px, py, z, a - 0.3f - 0.25f * ca(), l * 0.66f, rr * 0.7f, liv + 1, vento); } }
static void albero(F x, F z, F alto, F r, F storto, unsigned seme, F vento) { sm0 = seme * 7919u + 1; for (int i = 0; i < 8; i++) ca(); ramo(x, piano(x, z) - 0.2f, z, 1.5708f + storto, alto * 0.34f, r, 0, vento); }
static void palo(F x, F z) { F b = piano(x, z), h = 6.2f; RAMI.push_back({x, b - 0.2f, 0.1f, x + 0.05f, b + h, 0.075f, z, z}); RAMI.push_back({x - 0.62f, b + h - 0.45f, 0.045f, x + 0.68f, b + h - 0.42f, 0.045f, z, z}); for (int k = -1; k < 2; k += 2) RAMI.push_back({x + 0.02f + k * 0.55f, b + h - 0.42f, 0.03f, x + 0.02f + k * 0.55f, b + h - 0.24f, 0.035f, z, z}); }
static void filo(F xa, F za, F xb, F zb) { F ya = piano(xa, za) + 5.95f, yb = piano(xb, zb) + 5.95f; for (int k = -1; k < 2; k += 2) { F ox = 0.02f + k * 0.55f, px = xa + ox, py = ya, pz = za; for (int i = 1; i <= 40; i++) { F t = i / 40.f, x = mx(xa, xb, t) + ox, z = mx(za, zb, t), y = mx(ya, yb, t) - 2.2f * t * (1 - t); RAMI.push_back({px, py, 0.009f, x, y, 0.009f, pz, z}); px = x; py = y; pz = z; } } }
// la luna dietro le nuvole, e il cielo
const F LX = 0.335f, LY = 0.215f;
static F cielo(F u, F w) { F dx = (u - LX) * 1.7778f, dy = w - LY, r = sqrtf(dx * dx + dy * dy); F p = 1.0f / (OR + 0.06f - w * 0.9f), X = (u - 0.5f) * 1.7778f * p, q = nuv(X * 1.5f + 2.f, p * 2.1f + 1, 6, 0.55f), q2 = nuv(X * 3.1f + 20, p * 4.4f, 5, 0.55f); F d = sm(0.34f, 0.72f, 0.72f * q + 0.28f * q2); F luce = 0.85f * expf(-r / 0.13f) + 0.42f * expf(-r / 0.34f) + 0.06f, orlo = sm(0.05f, 0.45f, d) * (1 - sm(0.45f, 0.95f, d)); F c = luce * (0.2f + 1.05f * orlo + 0.18f * (1 - d)); c += 2.1f * ex(fmaxf(r - 0.018f, 0) / 0.006f) * (1 - 0.8f * sm(0.3f, 0.8f, d)); return c + 0.035f * sm(OR - 0.35f, OR, w); }
static F nebbia(F z, F u) { return 1 - expf(-powf(z / 62.f, 1.25f)); } static F colnebbia(F u) { return 0.13f + 0.2f * ex((u - LX) / 0.24f); }
int main(int c, char **a) {
  int W = atoi(a[1]), H = W * 9 / 16; F x0 = atof(a[2]), y0 = atof(a[3]), la = atof(a[4]); std::vector<F> O(W * H * 2, 0.f), AL(W * H, 0.f), AF(W * H, 0.f);
  albero(-4.35f, 9.5f, 9.4f, 0.24f, -0.1f, 5, 1.0f); albero(5.9f, 15.5f, 8.2f, 0.19f, 0.07f, 23, -0.6f); albero(-7.2f, 27, 8.5f, 0.2f, 0.05f, 71, 0.5f); albero(8.9f, 45, 9.5f, 0.24f, -0.03f, 104, -0.3f); albero(-3.9f, 52, 8.0f, 0.18f, 0.02f, 133, 0.2f); albero(11.8f, 34, 7.5f, 0.17f, -0.06f, 155, -0.2f); albero(-13.5f, 44, 9.0f, 0.2f, 0.04f, 177, 0.4f);
  { F z[6] = {7.5f, 16.5f, 26, 36, 47, 60}, X[6]; for (int i = 0; i < 6; i++) { X[i] = via(fminf(z[i], 20)) - 3.6f - 0.155f * z[i]; if (i) palo(X[i], z[i]); } for (int i = 0; i < 5; i++) filo(X[i], z[i], X[i + 1], z[i + 1]); filo(-3.6f, 1.2f, X[0], z[0]); }
  // i rami prima, ognuno nella sua velatura di nebbia: si tiene il più vicino
  std::vector<F> ZR(W * H, 1e9f); F sc = W / la; std::sort(RAMI.begin(), RAMI.end(), [](const B &p, const B &q) { return p.z > q.z; });
  for (auto &b : RAMI) { F k = FO * sc / b.z, k1 = FO * sc / b.z1, px = (0.5f - x0) * sc + b.x0 * k, qx = (0.5f - x0) * sc + b.x1 * k1, py = (OR * 0.5625f - y0 * 0.5625f) * sc - (b.y0 - EY) * k, qy = (OR * 0.5625f - y0 * 0.5625f) * sc - (b.y1 - EY) * k1, r0 = b.r0 * k, r1 = b.r1 * k1, m = fmaxf(r0, r1) + 1.5f; int X0 = (int)cl(fminf(px, qx) - m, 0, W), X1 = (int)cl(fmaxf(px, qx) + m + 1, 0, W), Y0 = (int)cl(fminf(py, qy) - m, 0, H), Y1 = (int)cl(fmaxf(py, qy) + m + 1, 0, H); F dx = qx - px, dy = qy - py, L = dx * dx + dy * dy + 1e-9f, fo = nebbia(b.z, 0);
    for (int y = Y0; y < Y1; y++) for (int x = X0; x < X1; x++) { F t = cl(((x + 0.5f - px) * dx + (y + 0.5f - py) * dy) / L, 0, 1), d = hypotf(x + 0.5f - px - dx * t, y + 0.5f - py - dy * t), r = mx(r0, r1, t), al = cl(r - d + 0.5f, 0, 1) * (r < 0.5f ? r * 2 : 1); if (al <= 0) continue; int i = y * W + x; AF[i] = (AF[i] * AL[i] * (1 - al) + fo * al) / fmaxf(AL[i] * (1 - al) + al, 1e-6f); AL[i] = AL[i] * (1 - al) + al; ZR[i] = fminf(ZR[i], b.z); } }
  std::atomic<int> riga{0}; auto lavora = [&]() { for (int y; (y = riga++) < H;) for (int x = 0; x < W; x++) { F so = 0, fi = 0; const int N = 9; for (int s = 0; s < N; s++) {
    F u = x0 + (x + (s % 3 + 0.5f) / 3) / W * la, w = y0 + (y + (s / 3 + 0.5f) / 3) / H * la, X = (u - 0.5f) / FO, Y = (OR - w) * 0.5625f / FO, L, fin = 0; 
    L = cielo(u, w); F or1 = OR - 0.028f - 0.05f * nuv(u * 2.3f + 4, 1, 4), or2 = OR - 0.012f - 0.07f * nuv(u * 5.f + 11, 3, 5) * (0.4f + 0.6f * sm(0.15f, 0, fabsf(u - 0.56f) - 0.05f)); if (w > or1) L = mx(0.012f, colnebbia(u), 0.8f) * (0.9f + 0.2f * nuv(u * 40, w * 60, 3)); if (w > or2 - 0.006f * nuv(u * 130, w * 130, 3)) L = mx(0.006f, colnebbia(u), 0.62f) * 0.85f;
    // il terreno: si cammina lungo il raggio
    F zs = -1, z = 1.2f, pz = z, pd = 1; for (int i = 0; i < 260 && z < 130; i++) { F h = EY + Y * z - suolo(X * z, z, false).h; if (h < 0.13f) h = EY + Y * z - suolo(X * z, z, true).h; if (h < 0) { F A = pz, Q = z; for (int k = 0; k < 12; k++) { F m = (A + Q) / 2; if (EY + Y * m - suolo(X * m, m, true).h < 0) Q = m; else A = m; } zs = Q; break; } pz = z; z += fmaxf(0.012f * z, h * 0.55f); }
    F zk = ZC - 0.0f; bool casa = false; 
    // la casa: una facciata con il tetto a due falde, il comignolo, la porta, la finestra
    { F k = zk, hx = X * k - XF, hy = EY + Y * k - piano(XF, ZC) - 0.05f; const F ME = 4.6f, GR = 2.95f, CO = 6.3f, cx = -1.5f; F lx = hx - cx, tetto = CO - (CO - GR) * fabsf(lx) / ME; bool mu = fabsf(lx) < ME - 0.35f && hy < tetto - 0.12f && hy > -1.5f, te = fabsf(lx) < ME + 0.25f && hy < tetto + 0.14f && hy >= tetto - 0.12f && hy > GR - 0.4f, cm = fabsf(lx - 1.9f) < 0.38f && hy > 4 && hy < 6.9f; bool ta = fabsf(lx - 1.9f) < 0.46f && hy > 6.75f && hy < 6.93f;
      if ((zs < 0 || zs > ZC - 0.3f) && (mu || te || cm || ta)) { casa = true; F fx = hx, fy = hy - 1.62f; F pie = nuv(hx * 3.1f, hy * 4.6f, 3) * 0.55f + 0.45f * sm(0.25f, 0.6f, nuv(floorf(hx * 1.9f + 0.5f * fmodf(floorf(hy * 3.3f), 2)) * 7.1f, floorf(hy * 3.3f) * 3.7f, 1)); F b = 0.011f + 0.011f * pie; if (te || ta) b = 0.03f + 0.05f * sm(tetto + 0.02f, tetto + 0.13f, hy) * (lx < 0 ? 1.5f : 0.6f); if (cm && !mu) b = 0.02f + 0.03f * sm(0.15f, -0.38f, lx - 1.9f);
        // la luce della finestra sul muro, sul davanzale, sulla cornice
        F ox = fmaxf(fabsf(fx) - FW / 2, 0), oy = fmaxf(fabsf(fy) - FH / 2, 0), od = hypotf(ox, oy); if (mu) { b += 0.05f * expf(-od / 0.35f) * (0.6f + 0.8f * pie); if (od < 0.13f) b = 0.05f + 0.035f * (fy > FH / 2 ? 0.3f : 1); if (fabsf(fx) < FW / 2 + 0.24f && fy < -FH / 2 - 0.02f && fy > -FH / 2 - 0.15f) b = 0.11f + 0.07f * sm(-FH / 2 - 0.1f, -FH / 2 - 0.03f, fy); F px = hx + 3.25f; if (fabsf(px) < 0.5f && hy < 2.1f) b = 0.006f + 0.006f * (fabsf(fmodf(px + 5, 0.25f) - 0.125f) < 0.012f); if (fabsf(px) < 0.6f && hy < 2.22f && !(fabsf(px) < 0.5f && hy < 2.1f)) b = 0.028f; }
        if (fabsf(fx) < FW / 2 && fabsf(fy) < FH / 2) { b = 1.15f; fin = 1; } L = b; F ne = nebbia(ZC, u) * 0.3f; if (!fin) L = mx(L, colnebbia(u), ne); } }
    if (zs > 0 && !(casa)) { F px = X * zs, e = 0.02f + 0.004f * zs; T g = suolo(px, zs, true); F hx = (suolo(px + e, zs, true).h - g.h) / e, hz = (suolo(px, zs + e, true).h - g.h) / e, nl = 1 / sqrtf(1 + hx * hx + hz * hz), nx = -hx * nl, ny = nl, nz = -hz * nl;
      // la luna sta davanti, in alto a sinistra: illumina di striscio, e sul bagnato si specchia verso di noi
      F lx = -0.2f, ly = 0.34f, lz = 0.92f, vx = -X, vy = -Y, vz = -1, vl = 1 / sqrtf(vx * vx + vy * vy + 1); vx *= vl; vy *= vl; vz *= vl; F hxx = lx + vx, hyy = ly + vy, hzz = lz + vz, hl = 1 / sqrtf(hxx * hxx + hyy * hyy + hzz * hzz), nh = (nx * hxx + ny * hyy + nz * hzz) * hl, di = fmaxf(nx * lx + ny * ly + nz * lz, 0), ba = g.strada * (0.25f + 0.75f * g.solco), sp = powf(fmaxf(nh, 0), mx(14, 60, ba)) * mx(0.13f, 1.05f, ba); F al = mx(0.05f, 0.13f, g.strada); F b = al * (0.1f + 0.75f * di) + sp * 0.55f; b *= 0.55f + 0.45f * sm(0.9f, 0.1f, fabsf(u - LX - 0.08f));
      // la luce della finestra che cade sull'erba davanti alla casa
      F dx = px - XF, dz = ZC - zs, r2 = dx * dx + dz * dz + 2.6f; if (dz > 0) b += 2.6f * FW * FH * dz * 1.6f / (r2 * r2) * (al * 4 + 0.5f * ba) * 1.6f * 3; 
      F ne = nebbia(zs, u) * 0.85f + 0.12f * sm(10, 34, zs) * (0.4f + 1.1f * nuv(px * 0.16f + 7, zs * 0.11f, 4)); L = mx(b, colnebbia(u), cl(ne, 0, 1)); }
    F za = zs > 0 ? zs : 1e9f; (void)za; so += L; fi += fin; }
    so /= N; fi /= N; int i = y * W + x; F A = AL[i]; if (A > 0) { F zt = ZR[i]; (void)zt; F u = x0 + (x + 0.5f) / W * la, r = mx(0.004f, colnebbia(u) * 0.9f, AF[i] * 0.8f); bool dietro = fi > 0.01f || ZR[i] > ZC; if (ZR[i] > ZC) { F hx = ((u - 0.5f) / FO) * ZC - XF + 1.5f, hy = EY + (OR - (y0 + (y + 0.5f) / H * la)) * 0.5625f / FO * ZC - piano(XF, ZC); dietro = fabsf(hx) < 4.85f && hy < 6.44f - 3.35f * fabsf(hx) / 4.6f; if (fabsf(hx - 1.9f) < 0.46f && hy < 6.93f) dietro = true; } else dietro = false; if (!dietro) { so = mx(so, r, A); fi *= 1 - A; } }
    O[2 * i] = so; O[2 * i + 1] = fi; } };
  std::vector<std::thread> th; for (int i = 0; i < 4; i++) th.emplace_back(lavora); for (auto &t : th) t.join(); FILE *q = fopen(a[5], "wb"); fwrite(O.data(), 4, O.size(), q); fclose(q);
  F hy = piano(XF, ZC) + 0.05f + 1.62f; printf("finestra: centro %.6f %.6f, lato %.6f; rami %zu\n", 0.5f + XF / ZC * FO, OR - (hy - EY) / ZC * FO / 0.5625f, 1 / 16.f, RAMI.size());
}
