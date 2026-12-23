#!/usr/bin/env python3
"""Dalla mappa di WMAP (NASA / WMAP Science Team, pubblico dominio: File:Ilc 9yr moll4096.png su Commons), in proiezione di Mollweide,
alla mappa in toni di grigio in coordinate galattiche usata dall'app: kosmico/assets/univ/cmb.jpg.
Il grigio è la temperatura (da −200 a +200 milionesimi di grado attorno a 2,725 K, ricavata dalla scala di colori); la tinta la dà lo shader.
Colonna 0 = l 180°, centro = centro galattico (l 0°), l cresce verso sinistra, come nel cielo visto dall'interno.

Uso: python3 build_cmb.py ilc.png uscita.jpg     (serve numpy e Pillow)
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1:3]
W, H = 1024, 512
im = np.asarray(Image.open(src).convert('RGB').resize((2048, 1024), Image.LANCZOS)).astype(float) / 255
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx, mn = im.max(-1), im.min(-1)
d = np.maximum(mx - mn, 1e-6)
hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60       # 240 blu … 0 rosso
hue = np.where(hue > 300, 0, hue)
t = 1 - np.clip(hue, 0, 240) / 240
t = np.where(hue > 225, t - 0.12 * np.clip((1 - mx) * 2, 0, 1), t)                     # blu scuro: il freddo estremo
t = np.where(hue < 12, t + 0.12 * np.clip((1 - mx) * 2, 0, 1), t)                      # rosso scuro: il caldo estremo
t = (t + 0.12) / 1.24
b_ = np.radians(90 - (np.arange(H) + 0.5) * 180 / H)
lon = np.radians(180 - (np.arange(W) + 0.5) * 360 / W)                                 # l da +180 a −180, verso destra decresce
th = b_.copy()
for _ in range(60):
    f = 2 * th + np.sin(2 * th) - np.pi * np.sin(b_)
    th -= f / np.maximum(2 + 2 * np.cos(2 * th), 1e-6)
    th = np.clip(th, -np.pi / 2, np.pi / 2)
hh, ww = t.shape
x = 0.5 - lon[None, :] / np.pi * np.cos(th)[:, None] * 0.5 * 0.986
y = np.repeat((0.5 - np.sin(th) * 0.5 * 0.986)[:, None], W, 1)
px, py = x * ww - 0.5, y * hh - 0.5
x0, y0 = np.clip(np.floor(px).astype(int), 0, ww - 2), np.clip(np.floor(py).astype(int), 0, hh - 2)
fx, fy = np.clip(px - x0, 0, 1), np.clip(py - y0, 0, 1)
o = (t[y0, x0] * (1 - fx) + t[y0, x0 + 1] * fx) * (1 - fy) + (t[y0 + 1, x0] * (1 - fx) + t[y0 + 1, x0 + 1] * fx) * fy
# i due bordi (l = 180°) sono lo stesso punto del cielo: si sfumano l'uno nell'altro; ai poli ogni riga è quasi un punto solo
for i in range(10):
    k = 0.5 * (1 - i / 10)
    a, b2 = o[:, i].copy(), o[:, -1 - i].copy()
    o[:, i], o[:, -1 - i] = a * (1 - k) + b2 * k, b2 * (1 - k) + a * k
for i in range(14):
    k = (1 - i / 14) ** 0.7
    for j in (i, H - 1 - i):
        o[j] = o[j] * (1 - k) + o[j].mean() * k
Image.fromarray(np.uint8(np.clip(o, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(0.6)).save(out, quality=82, optimize=True)
print(out, W, H, 'media', round(float(o.mean()), 3), 'dev', round(float(o.std()), 3))
