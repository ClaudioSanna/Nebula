#!/usr/bin/env python3
"""Trasforma modelli 3D (STL, OBJ, VTK) e fotografie di nebulose nei volumi leggeri di kosmico/assets/neb/.

Uso:  python3 -I bake_nebulose.py MODELLI FOTO USCITA [id ...]
  MODELLI  cartella con i file scaricati da chandra.si.edu/deadstar e science.nasa.gov/3d-resources
  FOTO     cartella con le fotografie <id>.img (titoli e licenze in kosmico/js/nebulae.js)
Richiede numpy, scipy, pillow.

Ogni volume è una griglia N×N×N in un'immagine: fette affiancate, metà alta = colore (o densità, se c'è la foto),
metà bassa = opacità, polvere o densità del modello interno. I valori sono salvati come radice quadrata.
Assi: x = ovest, y = nord, z = verso la Terra."""
import os
import re
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

MOD, FOTO, OUT = sys.argv[1:4]
ONLY = set(sys.argv[4:])
N0 = 96
Image.MAX_IMAGE_PIXELS = None


# ---------------------------------------------------------------- lettura dei modelli: triangoli (n, 3, 3)
def stl(name):
    with open(os.path.join(MOD, name), 'rb') as f:
        d = f.read()
    n = int(np.frombuffer(d[80:84], '<u4')[0])
    return np.frombuffer(d[84:84 + 50 * n], np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]))['v'].astype(np.float32)


def obj(name):
    v, f = [], []
    with open(os.path.join(MOD, name), errors='replace') as fh:
        for l in fh:
            if l.startswith('v '):
                v.append([float(x) for x in l.split()[1:4]])
            elif l.startswith('f '):
                i = [int(x.split('/')[0]) - 1 for x in l.split()[1:]]
                f += [(i[0], i[k], i[k + 1]) for k in range(1, len(i) - 1)]
    return np.array(v, np.float32)[np.array(f)]


def vtk(name):
    with open(os.path.join(MOD, name), errors='replace') as fh:
        s = fh.read()
    n = int(re.search(r'POINTS (\d+)', s)[1])
    v = np.array(s[s.index('float') + 5:].split(maxsplit=3 * n)[:3 * n], np.float32).reshape(-1, 3)
    m = re.search(r'TRIANGLE_STRIPS (\d+) (\d+)\n', s)
    a = np.array(s[m.end():].split(maxsplit=int(m[2]))[:int(m[2])], int)
    t, i = [], 0
    while i < len(a):
        k = a[i]; p = a[i + 1:i + 1 + k]; i += k + 1
        t.append(np.stack([p[:-2], p[1:-1], p[2:]], 1))
    return v[np.concatenate(t)]


# superficie → griglia: punti sparsi sui triangoli in proporzione all'area
def surf(t, half, n=N0, m=1_500_000, seed=1, normals=False):
    r = np.random.default_rng(seed)
    cr = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); ar = np.linalg.norm(cr, axis=1)
    i = r.choice(len(t), m, p=ar / ar.sum())
    a, b = r.random((2, m, 1)).astype(np.float32); fl = (a + b) > 1; a = np.where(fl, 1 - a, a); b = np.where(fl, 1 - b, b)
    p = t[i, 0] + a * (t[i, 1] - t[i, 0]) + b * (t[i, 2] - t[i, 0])
    q = np.floor((p / half * .5 + .5) * n).astype(int); ok = ((q >= 0) & (q < n)).all(1)
    k = q[ok] @ np.array([1, n, n * n])
    g = np.bincount(k, minlength=n ** 3).reshape(n, n, n).astype(np.float32)       # indici [z, y, x]
    if not normals:
        return g
    nn = (cr / np.maximum(ar, 1e-12)[:, None])[i][ok]
    return g, [np.bincount(k, nn[:, c], minlength=n ** 3).reshape(n, n, n) for c in range(3)]


def norm(g, p=99.7):
    v = g[g > g.max() * 1e-4]
    return np.clip(g / max(np.percentile(v, p), 1e-9), 0, 1)


def noise(n, scales, seed):
    r = np.random.default_rng(seed); s = np.zeros((n, n, n), np.float32)
    for k, a in scales:
        x = nd.gaussian_filter(r.standard_normal((n, n, n)).astype(np.float32), k, mode='wrap'); s += a * x / x.std()
    return s / s.std()


def axes(n=N0):
    c = (np.arange(n, dtype=np.float32) + .5) / n * 2 - 1
    return np.meshgrid(c, c, c, indexing='ij')          # z, y, x


def save(id, top, low, n=N0, cols=10, q=82):
    rows = -(-n // cols)
    im = np.zeros((2 * rows * n, cols * n, 3), np.uint8)
    top = top if top.ndim == 4 else np.repeat(top[..., None], 3, 3)
    low = np.repeat(low[..., None], 3, 3)
    for h, v in ((0, top), (1, low)):
        v = (np.sqrt(np.clip(v, 0, 1)) * 255 + .5).astype(np.uint8)[:, ::-1]
        for z in range(n):
            y, x = z // cols * n + h * rows * n, z % cols * n
            im[y:y + n, x:x + n] = v[z]
    f = os.path.join(OUT, id + '.webp'); Image.fromarray(im).save(f, quality=q, method=4)
    print(id, os.path.getsize(f) // 1024, 'KB', flush=True)


# ---------------------------------------------------------------- volumi dai modelli
def parts(id, layers, half, n=N0, cols=10, blur=.8, opac=.35, seed=1):
    """layers: (triangoli già orientati, colore lineare, peso)"""
    rgb = np.zeros((n, n, n, 3), np.float32); tot = np.zeros((n, n, n), np.float32)
    for t, c, w in layers:
        g = norm(nd.gaussian_filter(surf(t, half, n, seed=seed), blur)) * w
        rgb += g[..., None] * np.array(c, np.float32); tot += g
    save(id, (rgb / max(rgb.max(), 1)) ** 1.35, np.clip(tot * opac, 0, 1), n, cols)


def casa():
    F = np.array([-1, 1, -1], np.float32)               # il modello ha x = est e z = lontano da noi
    L = [('newsi-ascii.vtk', (.25, .95, .45), .8), ('fekcorr-ascii.vtk', (.35, .4, 1.), .9), ('newar-ascii.vtk', (1., .28, .16), .9),
         ('newopt-ascii.vtk', (1., .8, .3), .8), ('newjets-ascii.vtk', (1., .55, .2), .6)]
    parts('casa', [(vtk(f) * F, c, w) for f, c, w in L], 68)


def sn1572():
    M = np.array([1, 1, -1], np.float32); lay = []
    for part, c, w in (('outer', (.2, .4, 1.), .45), ('inner', (1., .5, .22), .9)):
        for side, m in (('left', 1), ('right', M)):
            t = stl(f'tycho_{part}_{side}.stl'); v = t.reshape(-1, 3); cen = (v.min(0) + v.max(0)) / 2; cen[2] = 0
            lay.append(((t - cen) * m, c, w))
    parts('sn1572', lay, 45)


def veil():
    t = stl('cygnus.stl'); c = t.mean(1)
    # la stampa ha un quarto tagliato via per mostrare l'interno: lo si ricostruisce ruotando il quarto opposto (la simulazione è simmetrica)
    flat = lambda k: (np.abs(t[:, :, k]).max(1) < .12)
    t = t[~(flat(0) | flat(1))]; c = t.mean(1)
    add = t[(c[:, 0] < 0) & (c[:, 1] < 0)] * np.array([-1, -1, 1], np.float32)
    t = np.concatenate([t, add]); z = t.mean(1)[:, 2]; r = np.linalg.norm(t.mean(1), axis=1)
    parts('veil', [(t[r > 10], (.25, .6, 1.), .8), (t[r <= 10], (1., .32, .25), .8)], 13.6)


def ngc7293():
    t = stl('helix.stl'); n = N0; half = 52
    g = norm(nd.gaussian_filter(surf(t, half, n), .9)); Z, Y, X = axes(n)
    r = np.hypot(X, Y * 1.35)
    ins = np.clip(1 - np.abs(Z) / np.interp(r, [0, .25, .5, .75, 1], [.25, .22, .16, .07, .01]), 0, 1)
    h = nd.gaussian_filter((np.abs(Z) * (g > .04)).max(0), .6)            # le creste del modello brillano di più, gli avvallamenti meno
    ridge = h - nd.gaussian_filter(h, 4); ridge = np.clip(ridge / (ridge.std() + 1e-6), -2.2, 2.2)
    g = (g * .8 + ins * .16) * np.exp(.75 * ridge + .35 * noise(n, ((1.5, .8), (4, 1)), 3))
    k = np.interp(r, [0, .3, .48, .62, 1], [0, .15, .55, 1, 1])[..., None]
    col = np.array([.12, .62, .95]) * (1 - k) + np.array([1., .24, .10]) * k
    fall = np.interp(r, [0, .2, .42, .6, .8, 1], [.10, .28, 1, .9, .35, .1])
    e = g * fall; save('ngc7293', norm(e, 99.6)[..., None] * col, np.clip(e * .25, 0, 1))


def pillars():
    n = 128; half = 41
    t = np.concatenate([stl(f) for f in ('pillar1A.stl', 'pillar1B.stl', 'pillar2.stl', 'pillar3.stl')])
    v = t.reshape(-1, 3); cen = (v.min(0) + v.max(0)) / 2
    t = (t - cen)[:, :, [0, 2, 1]] * np.array([1, 1, -1], np.float32)    # x = destra, z del modello = alto, −y = verso di noi
    s, nn = surf(t, half, n, 3_000_000, normals=True)
    s = nd.gaussian_filter(s, .6); nn = [nd.gaussian_filter(c, .9) for c in nn]
    le = np.sqrt(sum(c * c for c in nn)) + 1e-6
    shell = s > np.percentile(s[s > 0], 25)
    solid = nd.binary_fill_holes(nd.binary_closing(np.pad(shell, 4), iterations=4)[4:-4, 4:-4, 4:-4])
    L = np.array([.25, .80, .35]); L /= np.linalg.norm(L)
    nn = [c / le for c in nn]
    up = np.clip(nn[0] * L[0] + nn[1] * L[1] + nn[2] * L[2], 0, 1); fr = np.clip(nn[2] * .8 + .35, 0, 1)
    Z, Y, X = axes(n); tex = .8 + .36 * noise(n, ((1.0, .8), (2.2, 1), (5, 1)), 5)
    h = np.clip((Y + 1) / 1.7, 0, 1)
    a = nd.gaussian_filter(solid.astype(np.float32), .7)
    light = a * np.clip(tex, .2, 1.5) * (.05 + 1.0 * up ** 2 + .10 * fr) * (.2 + .9 * h)
    rim = np.clip(nd.gaussian_filter(solid.astype(np.float32), 2.2) - .02, 0, 1) * (1 - a) * (.3 + .7 * h)
    light = light ** 1.45; warm = h[..., None]
    rgb = light[..., None] * (np.array([1., .34, .16]) * (1 - warm) + np.array([1., .62, .30]) * warm) + rim[..., None] * np.array([.10, .34, .42]) * .5
    fog = np.exp(.8 * noise(n, ((2.5, .7), (6, 1), (14, 1)), 6)) * np.exp(-((Y + .52) / .24) ** 2) * np.exp(-(X ** 2 + Z ** 2) * 3)
    rgb += fog[..., None] * np.array([.30, .13, .16]) * .10
    base = np.clip((Y + .86) / .6, 0, 1) ** 1.3 * np.where(Z > .45, np.clip((Y + .16) / .24, 0, 1), 1)  # la base sfuma nella nube
    save('pillars', rgb / np.percentile(rgb.max(3), 99.95) * np.maximum(base, .35 * (fog > 0) * np.clip((Y + 1) * 5, 0, 1))[..., None], a * base, n, 12)


# ---------------------------------------------------------------- volumi dalle fotografie
def photo(id, cx=.5, cy=.5, side=1., sky=3., stars=(5, 11, 21), thr=.10, gain=1., edge=.9, box=None):
    """ritaglio quadrato (frazioni della larghezza), senza cielo e senza stelle, sfumato ai bordi. Restituisce la foto lineare 512×512."""
    im = Image.open(os.path.join(FOTO, id + '.img')).convert('RGB'); w, h = im.size; s = side * w
    im = im.crop((int(cx * w - s / 2), int(cy * h - s / 2), int(cx * w + s / 2), int(cy * h + s / 2))).resize((512, 512), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255
    for k in stars:
        f = 1 if k < 9 else 2
        b = a[::f, ::f]; med = np.stack([nd.median_filter(b[..., c], k // f | 1) for c in range(3)], 2)
        if f > 1: med = nd.zoom(med, (f, f, 1), order=1)
        m = nd.binary_dilation((a.max(2) - med.max(2)) > thr, iterations=2)
        m = np.clip(nd.gaussian_filter(m.astype(np.float32), 1.2) * 1.6, 0, 1)[..., None]
        a = a * (1 - m) + med * m
    a = np.clip(a - np.percentile(a.reshape(-1, 3), sky, axis=0), 0, 1) ** 2.2
    c = np.linspace(-1, 1, 512); X, Y = np.meshgrid(c, c); r = (np.abs(X) ** 2.6 + np.abs(Y) ** 2.6) ** (1 / 2.6)
    r = r + .10 * nd.zoom(noise(16, ((1.5, 1),), 7)[0], 32, order=1)      # bordo irregolare, non una cornice
    e = np.clip((edge - r) / (edge * .45), 0, 1); photo.full = np.clip(a * gain, 0, 1); a = a * (e * e * (3 - 2 * e))[..., None]
    a = np.clip(a * gain, 0, 1)
    f = os.path.join(OUT, id + '-foto.webp'); Image.fromarray((a ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(f, quality=84, method=5)
    print(id, 'foto', os.path.getsize(f) // 1024, 'KB', flush=True)
    return a


def lum(a, n=N0):
    L = a @ np.array([.3, .5, .2]); im = Image.fromarray(L.astype(np.float32)).resize((n, n), Image.BOX)
    return np.asarray(im)[::-1]                          # riga 0 = sud


def finish(id, g, low=None):
    """la somma lungo la linea di vista vale 1 ovunque: dalla Terra si vede esattamente la fotografia"""
    n = N0; g = g / (g.sum(0, keepdims=True) * 2 / n + 1e-6); gm = float(np.percentile(g, 99.8))
    save(id, np.clip(g / gm, 0, 1), np.zeros_like(g) if low is None else low); print('   gain', id, round(gm, 2), flush=True)


def cloud(id, seed, bowl=.5, thick=.2, rough=.75, dust=0., **kw):
    """nube interpretata: una conca di gas aperta verso di noi, più profonda dove è più luminosa, con grumi"""
    a = photo(id, **kw); L = lum(a); Lb = nd.gaussian_filter(L, 5); Lb = Lb / Lb.max(); Z, Y, X = axes()
    r2 = X * X + Y * Y; low = noise(N0, ((9, 1),), seed + 50)[N0 // 2]
    z0 = -.35 * Lb + bowl * (r2 - .35) * .7 + .16 * low
    sg = thick * (.55 + .9 * Lb + .35 * np.clip(1 - r2, 0, 1))
    g = np.exp(-((Z - z0) / sg) ** 2) * np.exp(rough * noise(N0, ((1.6, .6), (3.5, 1), (8, 1)), seed)) + 1e-4 * np.exp(-Z * Z * 4)
    d = None
    if dust:
        k = np.clip(1 - L / (nd.gaussian_filter(L, 7) + .015), 0, 1) * np.clip(Lb * 3, 0, 1)
        d = np.clip(k * dust * np.exp(-((Z - z0 - .22) / .10) ** 2), 0, 1)
    finish(id, g, d)


def shell(id, seed, rx, ry, rot=0., rz=None, thick=.10, fill=.12, rough=.5, extra=None, **kw):
    """guscio interpretato: un ellissoide cavo che dalla Terra ha il contorno della fotografia"""
    photo(id, **kw); Z, Y, X = axes(); c, s = np.cos(np.radians(rot)), np.sin(np.radians(rot))
    U, V = (X * c + Y * s) / rx, (-X * s + Y * c) / ry; rz = rz or (rx + ry) / 2
    nz = noise(N0, ((1.6, .7), (4, 1), (9, .8)), seed)
    R = np.sqrt(U * U + V * V + (Z / rz) ** 2) + .05 * nz
    g = np.exp(-((R - .88) / thick) ** 2) + fill * (R < .9) + 2e-3 * np.exp(-(Z / .25) ** 2)
    g = g * np.exp(rough * nz)
    finish(id, g, extra)


def m1():
    t = obj('crab.obj'); v = t.reshape(-1, 3); t = t - (v.min(0) + v.max(0)) / 2
    inner = norm(nd.gaussian_filter(surf(t, 6.05 / .0157, N0), .7)) * .9    # disco e getti in raggi X, in scala dentro la nebulosa
    shell('m1', 11, .95, .66, 38, .72, .20, .10, .9, inner, stars=(5,), thr=.3, sky=8, edge=1.05)


def b33():
    a = photo('b33', cy=.485, side=.96, stars=(5, 11, 21, 35), thr=.07, sky=.5, edge=.9, gain=.8)
    L = lum(photo.full); Z, Y, X = axes(); nz = noise(N0, ((1.6, .6), (4, 1), (9, 1)), 21)   # la polvere si legge sulla foto non ancora sfumata ai bordi
    k = np.clip(1 - L / .16, 0, 1); k = nd.gaussian_filter(k, 1.0)
    w = np.clip(nd.distance_transform_edt(k > .3) / N0 * 2, 0, .3)        # la testa è spessa quanto è larga
    head = np.exp(-(Z / (w + .06)) ** 2) * k * np.clip((1 - np.maximum(np.abs(X), np.abs(Y))) / .3, 0, 1)
    glow = np.exp(-((Z + .62 + .05 * nz) / .16) ** 2) * np.exp(.5 * nz)   # il bagliore rosso di IC 434 sta dietro
    kk = np.clip(k * 1.4, 0, 1)
    finish('b33', glow * (1 - kk) + head * kk + 1e-4, np.clip(head * np.exp(.35 * nz) * np.clip((1 - L / .10) * 2 - .5, 0, 1), 0, 1))


def barnardloop():
    Z, Y, X = axes(); nz = noise(N0, ((2, .7), (5, 1), (12, 1)), 31); R = np.sqrt(X ** 2 + Y ** 2 + (Z * 1.1) ** 2) / .8 + .05 * nz
    g = np.exp(-((R - .95) / .06) ** 2) * np.exp(.7 * nz) * np.clip(.25 - X * .9 + .3 * -Y, .02, 1) * (R < 1.2)
    g = norm(g, 99.5); save('barnardloop', g[..., None] * np.array([1., .16, .12]), g * .1)


def coalsack():
    Z, Y, X = axes(); nz = noise(N0, ((2, .5), (5, 1), (12, 1.2)), 41); R = np.sqrt((X / .8) ** 2 + (Y / .62) ** 2 + (Z / .6) ** 2)
    g = np.clip((1 - R + .28 * nz) * 1.6, 0, 1) * np.clip((1 - R) * 4 + .6, 0, 1)
    save('coalsack', g[..., None] * np.array([.05, .032, .02]), g)


JOBS = {
    'casa': casa, 'sn1572': sn1572, 'veil': veil, 'ngc7293': ngc7293, 'pillars': pillars, 'm1': m1, 'b33': b33, 'barnardloop': barnardloop, 'coalsack': coalsack,
    'm42': lambda: cloud('m42', 1, .8, .2, dust=.5, sky=4, gain=1.5),
    'm8': lambda: cloud('m8', 2, .5, .24, dust=.5, cx=.5, side=.68, sky=6, gain=1.2),
    'm20': lambda: cloud('m20', 3, .3, .26, dust=.8, cx=.5, cy=.62, side=.98, sky=5, gain=1.1),
    'm16': lambda: cloud('m16', 4, .7, .22, dust=.4, cx=.46, cy=.60, side=.8, sky=6),
    'ngc3372': lambda: cloud('ngc3372', 5, .5, .26, dust=.7, sky=8, gain=1.1),
    'ngc7000': lambda: cloud('ngc7000', 6, .2, .22, dust=.6, cx=.345, cy=.5, side=.68, sky=6, stars=(5, 7, 11, 21, 35), thr=.05),
    'ic2118': lambda: cloud('ic2118', 7, .1, .16, cx=.53, cy=.47, side=.86, sky=30, stars=(5, 11, 21, 41), thr=.05, gain=2.2, edge=.85),
    'tarantula': lambda: cloud('tarantula', 8, .3, .26, dust=.4, cx=.53, cy=.52, side=.8, sky=25, stars=(5, 11, 21), thr=.07, gain=1.6),
    'ngc2244': lambda: shell('ngc2244', 9, .85, .8, 0, .75, .3, .12, .8, sky=15, stars=(5, 11, 21), thr=.08, side=.69, gain=1.3),
    'm57': lambda: shell('m57', 10, .52, .70, 18, .85, .16, .10, .4, sky=4, stars=(5, 9), thr=.25, edge=1.0),
    'ngc6543': lambda: shell('ngc6543', 12, .50, .68, -20, .56, .2, .3, .4, side=.50, sky=1, stars=(), edge=.95),
    'sn1604': lambda: shell('sn1604', 13, .84, .84, 0, .84, .14, .15, .6, cx=.5, cy=.5, sky=10, stars=(), edge=1.02),
}
if __name__ == '__main__':
    for k, f in JOBS.items():
        if ONLY and k not in ONLY: continue
        try: f()
        except FileNotFoundError as e: print(k, 'manca', e.filename)
