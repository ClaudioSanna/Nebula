#!/usr/bin/env python3
"""Il paesaggio vero attorno a Monte d'Accoddi, dai dati altimetrici pubblici (Terrain Tiles su AWS: SRTM, EU-DEM Copernicus, GMTED, ETOPO1).
Scrive kosmico/assets/accoddi/orizzonte.png: due fasce una sopra l'altra, 3072 colonne (azimut da nord verso est) per 96 righe (altezza da +1,9° a -0,5°)
  sopra: R distanza (logaritmica, da 1,5 a 220 km), G e B pendenza verso est e verso nord · sotto: R quanto c'è di terra (0 cielo), G mare, B quota
e kosmico/assets/accoddi/rilievo.png: 129 x 129 quote su 4,8 km di lato (centro sull'altare, nord in alto): R*256+G in decimetri, meno 1000, rispetto all'altare; B mare
Uso: python3 tools/kosmico/build_accoddi.py [cartella dei riquadri]   (serve numpy e Pillow)"""
import math, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

LAT, LON, R = 40.7908, 8.44888, 6371000.0
QUI = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(QUI, '../../kosmico/assets/accoddi'); D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(QUI, '.dem'); os.makedirs(D, exist_ok=True); os.makedirs(OUT, exist_ok=True)


def xy(z, la, lo): n = 2 ** z; return (np.asarray(lo) + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n


def riquadri(z, km):
    x, y = (float(v) for v in xy(z, LAT, LON)); r = km / (40075.0 / 2 ** z * math.cos(math.radians(LAT))); return [(z, i, j) for i in range(int(x - r), int(x + r) + 1) for j in range(int(y - r), int(y + r) + 1)]


def scarica(t):
    f = os.path.join(D, '%d_%d_%d.png' % t)
    for _ in range(4):
        if os.path.exists(f) and os.path.getsize(f) > 100: return
        subprocess.run(['curl', '-sf', '-m', '30', '-A', 'terrain-fetch/1.0', '-o', f, 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png' % t])
    raise SystemExit('riquadro mancante %s' % (t,))


def carica(z, km):
    F = riquadri(z, km)
    with ThreadPoolExecutor(6) as p: list(p.map(scarica, F))
    i0, i1, j0, j1 = min(f[1] for f in F), max(f[1] for f in F), min(f[2] for f in F), max(f[2] for f in F); M = np.zeros(((j1 - j0 + 1) * 256, (i1 - i0 + 1) * 256), np.float32)
    for t in F: a = np.asarray(Image.open(os.path.join(D, '%d_%d_%d.png' % t)).convert('RGB')).astype(np.float32); M[(t[2] - j0) * 256:(t[2] - j0 + 1) * 256, (t[1] - i0) * 256:(t[1] - i0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return M, i0, j0


T = {9: carica(9, 215), 12: carica(12, 34), 14: carica(14, 3.2)}


def quota(la, lo, z):
    M, i0, j0 = T[z]; x, y = xy(z, la, lo); u, v = (x - i0) * 256 - 0.5, (y - j0) * 256 - 0.5; a, b = np.clip(np.floor(u).astype(int), 0, M.shape[1] - 2), np.clip(np.floor(v).astype(int), 0, M.shape[0] - 2); fu, fv = u - a, v - b
    return (M[b, a] * (1 - fu) + M[b, a + 1] * fu) * (1 - fv) + (M[b + 1, a] * (1 - fu) + M[b + 1, a + 1] * fu) * fv


def dest(az, d):
    la, s, A = math.radians(LAT), d / R, np.radians(az); l2 = np.arcsin(math.sin(la) * np.cos(s) + math.cos(la) * np.sin(s) * np.cos(A))
    return np.degrees(l2), np.degrees(math.radians(LON) + np.arctan2(np.sin(A) * np.sin(s) * math.cos(la), np.cos(s) - math.sin(la) * np.sin(l2)))


def terra(az, d):
    la, lo = dest(az, d); return np.where(d < 3000, quota(la, lo, 14), np.where(d < 32000, quota(la, lo, 12), quota(la, lo, 9)))


q0 = float(quota(np.array(LAT), np.array(LON), 14)); W, H, SU, GIU = 3072, 96, 1.9, -0.5; SOPRA = 3           # si disegna a righe triple e poi si media: il profilo dei monti viene morbido
d = np.geomspace(1500, 220000, 1500); az = (np.arange(W * 2) + 0.5) / (W * 2) * 360; el = SU - (np.arange(H * SOPRA) + 0.5) / (H * SOPRA) * (SU - GIU)
ist = {k: np.zeros((H * SOPRA, W * 2), np.float32) for k in ('c', 't', 'e', 'n', 'm', 'q')}
for b in range(0, W * 2, 256):
    A, DD = np.meshgrid(az[b:b + 256], d, indexing='ij'); h = terra(A, DD); mare = h <= 0.6; h = np.maximum(h, 0); ang = np.degrees(np.arctan((h - q0 - 8) / DD - DD * 0.87 / (2 * R))); m = np.maximum.accumulate(ang, 1); e = 30 + DD * 0.004
    gx = (terra(A, DD + e) - h) / e; t = (terra(A + np.degrees(e / DD), DD) - h) / e; s, c = np.sin(np.radians(A)), np.cos(np.radians(A)); ge, gn = gx * s + t * c, gx * c - t * s                                    # pendenza verso est e verso nord
    for k in range(A.shape[0]):
        i = np.searchsorted(m[k], el[::-1])[::-1]; v = i < len(d); j = np.minimum(i, len(d) - 1); x = b + k
        ist['c'][:, x] = v; ist['t'][:, x] = np.log(d[j] / 1500) / math.log(220000 / 1500); ist['e'][:, x] = np.where(mare[k, j], 0, ge[k, j]); ist['n'][:, x] = np.where(mare[k, j], 0, gn[k, j]); ist['m'][:, x] = mare[k, j]; ist['q'][:, x] = np.clip(h[k, j] / 700, 0, 1)
P = ist['c'].reshape(H, SOPRA, W, 2).sum((1, 3)); med = lambda k: np.where(P > 0, (ist[k] * ist['c']).reshape(H, SOPRA, W, 2).sum((1, 3)) / np.maximum(P, 1), np.nan)


def riempi(a):            # sopra il profilo si ripete il valore più vicino, così la sfumatura del bordo non prende colori estranei
    for x in range(a.shape[1]):
        c = a[:, x]; i = np.flatnonzero(~np.isnan(c)); c[:i[0]] = c[i[0]] if len(i) else 0
    return np.nan_to_num(a)


ot = np.zeros((H * 2, W, 3), np.uint8); f = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8)
ot[:H, :, 0] = f(riempi(med('t'))); ot[:H, :, 1] = f(0.5 + riempi(med('e'))); ot[:H, :, 2] = f(0.5 + riempi(med('n'))); ot[H:, :, 0] = f(P / (SOPRA * 2)); ot[H:, :, 1] = f(riempi(med('m'))); ot[H:, :, 2] = f(riempi(med('q')))
Image.fromarray(ot).save(os.path.join(OUT, 'orizzonte.png'), optimize=True)
N, L = 129, 4800.0; g = (np.arange(N) / (N - 1) - 0.5) * L; X, Y = np.meshgrid(g, -g); la = LAT + np.degrees(Y / R); lo = LON + np.degrees(X / R / math.cos(math.radians(LAT))); h = quota(la, lo, 14); v = np.clip(np.round((np.maximum(h, 0) - q0) * 10) + 1000, 0, 65535).astype(int)
Image.fromarray(np.dstack([v // 256, v % 256, (h <= 0.6) * 255]).astype(np.uint8)).save(os.path.join(OUT, 'rilievo.png'), optimize=True)
print('quota dell\'altare %.1f m; dintorni da %.0f a %.0f m' % (q0, h.min() - q0, h.max() - q0), {n: os.path.getsize(os.path.join(OUT, n)) for n in ('orizzonte.png', 'rilievo.png')})
