#!/usr/bin/env python3
"""Dalle luci calcolate (sala.cpp, casa.cpp) alle tavole che usa il video: toglie la grana del calcolo e salva in colori da schermo.
  tavole.py sala <sala.raw> <teste.raw> <cartella>      sala.jpg e sala-teste.png (1920 x 1080; delle teste solo la metà bassa)
  tavole.py casa <casa.raw> <x0> <y0> <lato> <uscita.jpg>      la pellicola: contrasto, e i bordi dell'inquadratura più scuri"""
import sys
import numpy as np
from PIL import Image
rng = np.random.default_rng(3)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
PELLICOLA = 16      # quanto si rischiara la sala: il velluto rimanda pochissima luce, e l'occhio al buio si abitua. Le parti più chiare si piegano senza bruciarsi
def posa(c): l = (c @ np.array([0.3, 0.59, 0.11]))[..., None] * PELLICOLA; return c * PELLICOLA / (1 + 1.9 * l)
def otto(c): return np.clip(c * 255 + rng.random(c.shape), 0, 255.99).astype(np.uint8)      # con un filo di rumore, se no nelle ombre si vedono i gradini
def liscia(c, guida, giri=4, forza=0.05):
    """media pesata fra vicini simili, a maglie sempre più larghe (à trous): toglie la grana e tiene i bordi"""
    k = [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16]; x = np.sqrt(np.maximum(c, 0)).astype(np.float32)
    for g in range(giri):
        p = 2 ** g; s = np.zeros_like(x); w = np.zeros(x.shape[:2] + (1,), np.float32); f = forza * 0.62 ** g
        m = x.copy()
        for i in range(-2, 3):
            for j in range(-2, 3):
                y = np.roll(x, (i * p, j * p), (0, 1)); d = ((y - m) ** 2).sum(-1, keepdims=True) / (f * f); q = k[i + 2] * k[j + 2] * np.exp(-d)
                if guida is not None: q = q * np.exp(-((np.roll(guida, (i * p, j * p), (0, 1)) - guida) ** 2) * 200)
                s += y * q; w += q
        x = s / w
    return x * x
def scorre(x, n, asse, f):      # massimo o minimo su una finestra di 2n+1 punti
    o = x.copy()
    for k in range(1, n + 1): o = f(o, f(np.roll(x, k, asse), np.roll(x, -k, asse)))
    return o
def ritocca(c, n, asse, soglia, zona):
    """chiude le fessure nere più strette di 2n punti (dove il raggio è passato fra una piega e l'altra): le riempie con quello che c'è ai lati"""
    l = c @ np.array([0.3, 0.59, 0.11]); chiuso = scorre(scorre(l, n, asse, np.maximum), n, asse, np.minimum); buchi = (l < soglia * chiuso) & zona; m = scorre(buchi.astype(np.float32), 3, asse, np.maximum)
    for _ in range(3): m = (np.roll(m, 1, asse) + m + np.roll(m, -1, asse)) / 3
    pieno = np.stack([scorre(scorre(c[:, :, k], n, asse, np.maximum), n, asse, np.minimum) for k in range(3)], -1); print('fessure chiuse: %d punti' % buchi.sum()); return c * (1 - m[..., None]) + pieno * m[..., None]
def mediana(x, n, asse):
    w = np.lib.stride_tricks.sliding_window_view(np.pad(x, [(n, n) if k == asse else (0, 0) for k in range(x.ndim)], mode='edge'), 2 * n + 1, asse); return np.median(w, -1).astype(np.float32)
def pulisci(c):
    """gli ultimi errori del calcolo, dove si sa che cosa c'è: i tendaggi e le pareti cambiano piano in verticale, il legno sotto e sopra lo schermo in orizzontale. Ogni zona si sfuma in quella accanto"""
    def zona(x0, y0, x1, y1, f, orlo=10):
        t = c[y0:y1, x0:x1].copy(); y, x = np.mgrid[y0:y1, x0:x1]; d = np.minimum(np.minimum(np.where(x0 > 0, x - x0, 99), np.where(x1 < 1920, x1 - 1 - x, 99)), np.minimum(y - y0, y1 - 1 - y)); m = np.clip(d / orlo, 0, 1)[..., None]; c[y0:y1, x0:x1] = t * (1 - m) + f(t) * m
    apri = lambda t, n, asse: np.stack([scorre(scorre(t[:, :, k], n, asse, np.minimum), n, asse, np.maximum) for k in range(3)], -1)
    chiudi = lambda t, n, asse: np.stack([scorre(scorre(t[:, :, k], n, asse, np.maximum), n, asse, np.minimum) for k in range(3)], -1)
    for x0, x1 in ((118, 482), (1438, 1812)): zona(x0, 112, x1, 690, lambda t: mediana(t, 45, 0))
    for x0, x1 in ((0, 76), (1844, 1920)): zona(x0, 20, x1, 706, lambda t: mediana(mediana(chiudi(t, 16, 1), 30, 0), 5, 1))
    for y0, y1 in ((655, 692), (98, 146)): zona(486, y0, 1436, y1, lambda t: mediana(apri(t, 3, 0), 12, 1), 3)
    return c
def sala(a, b, fuori):
    S = np.fromfile(a, np.float32).reshape(1080, 1920, 4)[:, :, :3]; T = np.fromfile(b, np.float32).reshape(1080, 1920, 4); med = S.copy()
    for im in (med,):      # i punti isolati molto più chiari dei vicini (le lucciole) si riportano alla mediana
        v = np.stack([np.roll(im, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)]); mm = np.median(v, 0); im[:] = np.where(im > mm * 1.8 + 0.01, mm, im)
    y = np.arange(1080)[:, None]; s = liscia(med, None); s = ritocca(s, 18, 1, 0.62, y < 735); s = ritocca(s, 4, 0, 0.72, y > 735); s = pulisci(s.astype(np.float32)); print('sala: media %.4f, 99%% %.3f, massimo %.3f' % (s.mean(), np.percentile(s, 99), s.max())); Image.fromarray(otto(srgb(posa(s)))).save(f'{fuori}/sala.jpg', quality=95, subsampling=0)
    al = T[:, :, 3:]; c = T[:, :, :3] / np.maximum(al, 1e-3); v = np.stack([np.roll(c, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)]); mm = np.median(v, 0); c = np.where(c > mm * 1.8 + 0.01, mm, c); c = liscia(c, al, 3, 0.045)
    print('teste: media %.4f, 99%% %.3f' % (c[al[:, :, 0] > 0.5].mean(), np.percentile(c[al[:, :, 0] > 0.5], 99))); o = np.concatenate([otto(srgb(posa(c))), np.clip(al * 255 + 0.5, 0, 255).astype(np.uint8)], -1); o[al[:, :, 0] <= 0] = 0; Image.fromarray(o[540:], 'RGBA').save(f'{fuori}/sala-teste.png', optimize=True)
def casa(a, x0, y0, la, fuori):
    A = np.fromfile(a, np.float32); W = int(round((A.size / 2 * 16 / 9) ** 0.5)); H = W * 9 // 16; A = A.reshape(H, W, 2); c = A[:, :, 0]; y, x = np.mgrid[0:H, 0:W]; u = x0 + (x + .5) / W * la - .5; v = y0 + (y + .5) / H * la - .5
    vig = np.clip(1.08 - 1.15 * (u * u * 1.5 + v * v * 1.35), 0, 1) ** 1.6; f = A[:, :, 1]; c = c * vig * (1 - f) + c * f; c = np.maximum(c, 0) ** 1.28 * 1.32; c = c / (1 + np.maximum(c - 0.6, 0) * 0.8); c = c * (1 - f) + np.minimum(c, 1) * f
    Image.fromarray(otto(srgb(c))).save(fuori, quality=93)
if sys.argv[1] == 'sala': sala(*sys.argv[2:5])
else: casa(sys.argv[2], *map(float, sys.argv[3:6]), sys.argv[6])
