#!/usr/bin/env python3
"""La mappa della Via Lattea vista dall'alto, da stendere sul disco nell'app (kosmico/assets/tex/galassia.webp).

Non è una foto: nessuno ha mai visto la Galassia da fuori. È disegnata qui, da zero, con le misure che si conoscono:
  barra lunga a 27° dalla direzione Sole-centro (Wegg e altri 2015); quattro bracci a spirale logaritmica con angolo di circa 13° (Reid e altri 2019),
  due più ricchi di stelle vecchie, Scudo-Centauro e Perseo (Churchwell e altri 2009), e due segnati soprattutto da gas e stelle giovani;
  lo Sperone di Orione, dove sta il Sole; la polvere sul bordo interno dei bracci, che arrossa la luce; le regioni dove nascono le stelle, rosa per l'idrogeno.
  La grana (nubi, piume di polvere, ammassi) è inventata: segue le regole, non i luoghi.

Le stesse costanti e la stessa funzione `storta` stanno in kosmico/js/galmodel.js: i punti e la mappa devono combaciare.
Uso: python3 tools/kosmico/build_galassia.py [lato=2048] [uscita]
"""
import os
import sys
import numpy as np
from PIL import Image

MEZZO = 16500.0                               # la mappa copre ±16.500 parsec
R0, K, R_PI, BARRA = 8180.0, 0.232, 4600.0, np.deg2rad(27)
f4 = np.float32
rng = np.random.default_rng(1610)             # l'anno in cui Galileo vide che la Via Lattea è fatta di stelle


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ------------------------------------------------------------------ rumore a valori, su reticoli che si ripetono
RET2 = rng.random((8, 256, 256), dtype=f4)
RET3 = rng.random((4, 64, 64, 64), dtype=f4)


def liscia(t):
    return t * t * t * (t * (t * 6 - 15) + 10)


def n2(x, y, i=0):
    a = RET2[i % 8]
    X, Y = np.floor(x), np.floor(y)
    u, v = liscia((x - X).astype(f4)), liscia((y - Y).astype(f4))
    X, Y = X.astype(np.int32) & 255, Y.astype(np.int32) & 255
    X1, Y1 = (X + 1) & 255, (Y + 1) & 255
    return (a[Y, X] * (1 - u) + a[Y, X1] * u) * (1 - v) + (a[Y1, X] * (1 - u) + a[Y1, X1] * u) * v


def n3(x, y, z, i=0):
    a = RET3[i % 4]
    X, Y, Z = np.floor(x), np.floor(y), np.floor(z)
    u, v, w = liscia((x - X).astype(f4)), liscia((y - Y).astype(f4)), liscia((z - Z).astype(f4))
    X, Y, Z = X.astype(np.int32) & 63, Y.astype(np.int32) & 63, Z.astype(np.int32) & 63
    X1, Y1, Z1 = (X + 1) & 63, (Y + 1) & 63, (Z + 1) & 63
    p = lambda zz: (a[zz, Y, X] * (1 - u) + a[zz, Y, X1] * u) * (1 - v) + (a[zz, Y1, X] * (1 - u) + a[zz, Y1, X1] * u) * v
    return p(Z) * (1 - w) + p(Z1) * w


def fbm2(x, y, passo, ottave=5, g=0.5, cresta=False):
    s = np.zeros_like(x, dtype=f4); a = 1.0; tot = 0.0; f = 1.0 / passo
    for o in range(ottave):
        n = n2(x * f + 17.3 * o, y * f + 9.1 * o, o)
        s += a * ((1 - np.abs(2 * n - 1)) if cresta else n); tot += a; a *= g; f *= 2.03
    return s / tot


def piume(R, phi, passo, giri, lungo, ottave=4, g=0.55, cresta=True):
    """filamenti che seguono una spirale più aperta dei bracci (tangente dell'angolo = passo); `giri`: quanti per radiante, `lungo`: quanto sono spezzati"""
    lr = np.log(np.maximum(R, 200.0)); th = phi - lr / passo
    s = np.zeros_like(R, dtype=f4); a = 1.0; tot = 0.0
    for o in range(ottave):
        A = giri * 2.0 ** o
        n = n3(A * np.cos(th) + 5.1 * o, A * np.sin(th) + 2.7 * o, lr * lungo * 1.8 ** o + 3.3 * o, o)
        s += a * ((1 - np.abs(2 * n - 1)) if cresta else n); tot += a; a *= g
    return s / tot


def sfuma(a, s):
    """sfocatura gaussiana di `s` pixel, con la trasformata di Fourier"""
    h, w = a.shape[:2]; fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.rfftfreq(w)[None]
    H = np.exp(-2 * np.pi ** 2 * s * s * (fx * fx + fy * fy))
    return np.fft.irfft2(np.fft.rfft2(a) * H, s=(h, w)).astype(f4)


def storta(x, y):
    """bracci mai perfetti: li sposta fino a trecento parsec, meno vicino al Sole (dove i loro nomi hanno un posto preciso). Uguale in galmodel.js"""
    m = 1 - 0.85 * np.exp(-((x + R0) ** 2 + y * y) / (2 * 2600.0 ** 2))
    return (m * (210 * np.sin(x / 1900 + 1.7 * np.sin(y / 2600) + 0.6) + 120 * np.sin(y / 1150 + 2.1 + 0.8 * np.sin(x / 1700))),
            m * (210 * np.sin(y / 2050 + 1.5 * np.sin(x / 2400) + 2.9) + 120 * np.sin(x / 1230 + 4.4 + 0.9 * np.sin(y / 1500))))


def salva(L, uscita, qualita=86):
    """dalla luce ai colori dello schermo, con un filo di rumore che toglie le righe nelle sfumature scure"""
    srgb = np.where(L <= 0.0031308, 12.92 * L, 1.055 * np.power(np.maximum(L, 1e-9), 1 / 2.4) - 0.055) * 255
    srgb = srgb + (rng.random(srgb.shape) - 0.5) * (srgb > 1)
    img = Image.fromarray(np.clip(np.round(srgb), 0, 255).astype(np.uint8))
    img.save(uscita, quality=qualita, method=6) if uscita.endswith('.webp') else img.save(uscita)
    print(uscita, img.size, os.path.getsize(uscita) // 1024, 'KB  luce media', round(float(srgb.mean()), 1))


def via_lattea(LATO):
    # ------------------------------------------------------------------ le coordinate
    c = ((np.arange(LATO, dtype=f4) + 0.5) / LATO * 2 - 1) * MEZZO
    X, Y = np.meshgrid(c, -c)                      # riga 0 in alto = Y positiva
    X, Y = X.astype(f4), Y.astype(f4)
    qx, qy = X.copy(), Y.copy()
    for _ in range(3):
        dx, dy = storta(qx, qy); qx, qy = (X - dx).astype(f4), (Y - dy).astype(f4)
    R, phi = np.hypot(qx, qy), np.arctan2(qy, qx)
    R = np.maximum(R, 1.0)
    P = K * np.pi / 2
    lr = np.log(R)
    base = lr - K * (phi - np.pi) - np.log(R_PI)

    # rumori condivisi
    nubi = fbm2(X, Y, 1500, 6)                      # grandi nubi di stelle
    grana = fbm2(X + 4000, Y - 900, 420, 5)
    fil = piume(R, phi, 0.62, 7.0, 5.0, 5)          # piume di polvere, più aperte dei bracci
    fil2 = piume(R, phi, 0.36, 15.0, 9.0, 4)
    cr = fbm2(X + 700 * (nubi - 0.5), Y + 700 * (grana - 0.5), 620, 5, 0.55, cresta=True)

    vecchi = np.zeros_like(R); giovani = np.zeros_like(R); polvere = np.zeros_like(R)
    inizio = ss(2700, 4300, R)
    PESO_V, PESO_G = (1.0, 0.42, 1.0, 0.40), (1.0, 0.85, 1.0, 0.75)
    for i in range(4):
        d = base - i * P
        d = (d + 2 * P) % (4 * P) - 2 * P                       # distanza da questo braccio, in ln R
        d = R * d * 0.975                                       # in parsec, attraverso il braccio
        fine = 1 - ss(8800 + 700 * (i % 2), 15800, R)
        sv = 470 + 0.050 * R
        vecchi += PESO_V[i] * np.exp(-0.5 * (d / sv) ** 2) * inizio * fine
        si, se = 170 + 0.012 * R, 300 + 0.040 * R               # il bordo interno è netto, quello esterno sfuma
        giovani += PESO_G[i] * np.exp(-0.5 * (d / np.where(d < 0, si, se)) ** 2) * inizio * fine
        dp = d + 190 + 0.022 * R + 260 * (nubi - 0.5)
        sp = 95 + 0.0105 * R
        polvere += np.exp(-0.5 * (dp / np.where(dp < 0, sp * 0.8, sp * 1.5)) ** 2) * inizio * (1 - ss(9500, 14500, R))

    # lo Sperone di Orione: un ramo fra Sagittario e Perseo, col Sole vicino al bordo interno
    az = np.where(phi > 0, phi - np.pi, phi + np.pi)              # azimut contato dal Sole
    ds = R * (lr - np.log(8380.0) - np.tan(np.deg2rad(11.4)) * az) * 0.98
    sper = np.exp(-0.5 * (ds / 330) ** 2) * ss(-0.42, -0.10, az) * (1 - ss(0.45, 0.95, az))
    giovani += 0.62 * sper; vecchi += 0.22 * sper
    polvere += 0.55 * np.exp(-0.5 * ((ds + 290) / 120) ** 2) * ss(-0.35, -0.05, az) * (1 - ss(0.4, 0.8, az))

    # ------------------------------------------------------------------ la luce
    cb, sb = np.cos(np.pi - BARRA), np.sin(np.pi - BARRA)
    xb, yb = X * cb + Y * sb, -X * sb + Y * cb
    s2 = (np.abs(xb) / 3900) ** 2.6 + (np.abs(yb) / np.maximum(420, 820 - 0.05 * np.abs(xb))) ** 1.8
    barra = np.exp(-1.7 * s2) * (1 - ss(3600, 5000, np.abs(xb)))
    r3 = np.hypot(X, Y)
    nucleo = np.exp(-(r3 / 720) ** 0.9 * 1.7)
    rig = np.exp(-(np.hypot(xb / 1.5, yb) / 1050) ** 1.15)
    anello = np.exp(-0.5 * ((np.hypot(xb / 1.18, yb / 0.86) - 3900) / 420) ** 2)      # i bracci dei tre kiloparsec, attorno alla barra
    bordo = 1 - ss(12500, 16200, r3 + 900 * (nubi - 0.5))
    disco = np.exp(-R / 2900) * bordo * (0.72 + 0.35 * nubi + 0.22 * (1 - fil))

    chiazze = ss(0.30, 0.74, 0.62 * nubi + 0.38 * grana)
    giov = giovani * (0.18 + 1.25 * chiazze ** 1.35) * (0.55 + 0.9 * (1 - fil) ** 1.0)
    vecc = vecchi * (0.7 + 0.6 * nubi)

    oro, avorio, crema, azzurro = (1.0, 0.71, 0.38), (1.0, 0.80, 0.57), (1.0, 0.87, 0.72), (0.30, 0.56, 1.0)
    L = np.zeros((LATO, LATO, 3), f4)
    def luce(m, col, k):
        for j in range(3): L[..., j] += (m * (col[j] * k)).astype(f4)
    luce(nucleo, (1.0, 0.86, 0.62), 2.0); luce(rig, oro, 0.80); luce(barra * (0.8 + 0.4 * grana), oro, 0.92)
    luce(disco, avorio, 0.44); luce(anello * (0.4 + nubi), crema, 0.075)
    luce(vecc * np.exp(-R / 5400), crema, 0.40)
    luce(giov * np.exp(-R / 9000), azzurro, 0.95); luce(bordo * np.exp(-R / 5200) * (0.3 + nubi) * ss(3500, 7000, R), (0.55, 0.70, 1.0), 0.05)

    # stelle giovani a grappoli e regioni rosa: più fitte dove i bracci sono più ricchi
    dens = giovani * np.exp(-R / 9000) * (0.15 + chiazze ** 2) + 0.10 * anello
    dens = np.maximum(dens, 0) ** 1.2
    cum = np.cumsum(dens.ravel().astype(np.float64)); cum /= cum[-1]
    def posti(n):
        k = np.searchsorted(cum, rng.random(n)); return k // LATO, k % LATO
    px = 2 * MEZZO / LATO                                      # parsec per pixel
    def timbra(dove, col, raggi, forza, grumi=0.0):
        for (y, x), r, f in zip(zip(*dove), raggi, forza):
            s = max(0.62, r / px); m = int(np.ceil(3 * s)) + 1
            y0, y1, x0, x1 = max(0, y - m), min(LATO, y + m + 1), max(0, x - m), min(LATO, x + m + 1)
            yy, xx = np.ogrid[y0:y1, x0:x1]
            g = np.exp(-0.5 * ((yy - y) ** 2 + (xx - x) ** 2) / s ** 2)
            if grumi: g = g * np.clip(1 + grumi * (cr[y0:y1, x0:x1] * 2 - 1.1), 0, 3)
            for j in range(3): L[y0:y1, x0:x1, j] += (g * (f * col[j])).astype(f4)
    n = 2600; raggi = 11 * (1 - rng.random(n)) ** (-0.52); raggi = np.minimum(raggi, 66)
    rosa = np.zeros_like(L); chi = posti(n)
    timbra(chi, (1.0, 0.20, 0.34), raggi, 0.46 * (raggi / 30) ** 0.3, 1.2)
    timbra(chi, (0.75, 0.88, 1.0), raggi * 0.42, 0.6 * np.ones(n))
    n = 9000; raggi = 8 * (1 - rng.random(n)) ** (-0.45); raggi = np.minimum(raggi, 60)
    timbra(posti(n), (0.52, 0.74, 1.0), raggi, 0.34 * rng.random(n) ** 1.5 + 0.05)

    # ------------------------------------------------------------------ la polvere: toglie più azzurro che rosso
    corsia = polvere * ss(0.18, 0.62, 0.55 * cr + 0.45 * nubi + 0.10)
    piuma = ss(0.56, 0.86, fil) * (0.25 + 1.0 * np.clip(vecchi + giovani, 0, 1.3)) * ss(1800, 4200, R) * (1 - ss(9000, 14000, R))
    sottile = ss(0.60, 0.90, fil2) * ss(1500, 4000, R) * (1 - ss(8500, 13500, R))
    # due corsie lungo la barra, sul lato che va avanti (la Galassia, vista da nord, gira in senso orario), come in quasi tutte le spirali barrate
    lb = np.exp(-0.5 * ((yb + np.sign(xb) * (170 + 330 * (np.abs(xb) / 3800) ** 1.6 + 420 * (grana - 0.5) + 260 * (nubi - 0.5))) / 130) ** 2) * ss(350, 1500, np.abs(xb)) * (1 - ss(3300, 4600, np.abs(xb)))
    tau = 2.3 * corsia + 1.05 * piuma * (0.4 + 0.8 * cr) + 0.42 * sottile + 0.62 * lb * ss(0.25, 0.75, 0.6 * cr + 0.4 * grana)
    tau = np.maximum(sfuma(tau, 0.7), 0)
    for j, e in enumerate((0.60, 0.92, 1.30)): L[..., j] *= np.exp(-tau * e)

    # una luce diffusa attorno a ciò che è chiaro, poi la curva: niente bianchi piatti al centro
    al = 0
    for s, k in ((6, 0.10), (26, 0.07)):
        for j in range(3): L[..., j] += k * sfuma(L[..., j], s * LATO / 2048)
    L = np.maximum(L, 0) * (ss(0, 0.035, np.maximum(0, 1 - r3 / MEZZO)))[..., None]
    M = L.max(-1, keepdims=True); T = 1 - np.exp(-1.25 * M); L = L * (T / np.maximum(M, 1e-6))
    L = np.maximum(L - 0.0012, 0)
    return L


if __name__ == '__main__':
    lato = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
    salva(via_lattea(lato), sys.argv[2] if len(sys.argv) > 2 else 'kosmico/assets/tex/galassia.webp')
