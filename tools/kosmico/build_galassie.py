#!/usr/bin/env python3
"""Le mappe delle spirali vicine, viste dall'alto: quattro riquadri in un file solo (kosmico/assets/tex/galassie.webp).

  0 Andromeda (M31): grande centro giallo, bracci stretti, l'anello di stelle giovani a 10 kiloparsec, molta polvere
  1 Vortice (M51): due bracci netti e aperti, polvere sul bordo interno, tante zone rosa (la usano anche le spirali a due bracci)
  2 Girandola (M101): molti bracci azzurri, spezzati e un po' fuori centro (anche il Triangolo e lo Scultore)
  3 Bode (M81): un gran centro liscio e giallo, due bracci sottili

Sono disegni, come la Via Lattea di build_galassia.py: seguono la forma e le misure vere, non sono foto. Gli angoli crescono in senso orario per chi guarda dalla Terra, come nell'app
(js/deepfield.js, `diskBasis`): da qui i bracci di M51, M101 e M31 si aprono in senso orario.
Uso: python3 tools/kosmico/build_galassie.py [lato di un riquadro=1024] [uscita]
"""
import sys
import numpy as np
from build_galassia import MEZZO, f4, fbm2, piume, salva, sfuma, ss

ORO, AVORIO, CREMA, AZZURRO = (1.0, 0.72, 0.40), (1.0, 0.81, 0.59), (1.0, 0.88, 0.73), (0.32, 0.58, 1.0)


def spirale(n, K, bracci, da, a, seme, vecchio=(0.42, 3300), giovane=(0.9, 9000), corsie=2.0, piumoso=1.0, chiaz=1.0, anelli=(), rosa=900, grappoli=3500, centro=(0.8, 1300), storto=1.0, fuori=0.0, largo=1.0, raggio_max=70, fine_disco=(4500, 16000)):
    """K: tangente dell'angolo dei bracci; bracci: (angolo, peso stelle vecchie, peso stelle giovani); da, a: dove cominciano e finiscono (il riquadro è largo 2 × 16.500 unità)"""
    rng = np.random.default_rng(seme); k0 = seme * 7919.0
    c = ((np.arange(n, dtype=f4) + 0.5) / n * 2 - 1) * MEZZO
    X, Y = np.meshgrid(c, -c); X, Y = X.astype(f4), Y.astype(f4)
    nubi, grana = fbm2(X + k0, Y - k0, 1500, 6), fbm2(X + 4000 - k0, Y - 900 + k0, 420, 5)
    cr = fbm2(X + 700 * (nubi - 0.5) + k0, Y + 700 * (grana - 0.5), 620, 5, 0.55, cresta=True)
    lar = fbm2(X * 0.9 + 3 * k0, Y * 0.9, 5200, 2); lar2 = fbm2(X * 0.9, Y * 0.9 + 5 * k0, 5200, 2)
    qx, qy = X + storto * 1500 * (lar - 0.5) + storto * 420 * (nubi - 0.5), Y + storto * 1500 * (lar2 - 0.5) + storto * 420 * (fbm2(X - 2 * k0, Y + k0, 1500, 4) - 0.5)
    r3 = np.hypot(X, Y); qx, qy = qx - fuori * r3 * 0.6, qy + fuori * r3 * 0.35            # il centro non sta nel mezzo
    R, phi = np.maximum(np.hypot(qx, qy), 1.0), np.arctan2(qy, qx); lr = np.log(R)
    fil, fil2 = piume(R, phi, 1.9 * K + 0.1, 7.0, 5.0, 5), piume(R, phi, 1.2 * K + 0.06, 15.0, 9.0, 4)
    ini, fin = ss(da, da * 1.7, R), 1 - ss(a * 0.62, a, R)
    vecchi, giovani, polvere = (np.zeros_like(R) for _ in range(3)); giro = 2 * np.pi * K
    for ang, pv, pg in bracci:
        d = lr - K * (phi - ang) - np.log(da); d = R * ((d + giro / 2) % giro - giro / 2) / np.hypot(1, K)
        vecchi += pv * np.exp(-0.5 * (d / (largo * (430 + 0.055 * R))) ** 2) * ini * fin
        si, se = largo * (150 + 0.013 * R), largo * (260 + 0.045 * R)
        giovani += pg * np.exp(-0.5 * (d / np.where(d < 0, si, se)) ** 2) * ini * fin
        dp = d + largo * (150 + 0.022 * R) + 240 * (nubi - 0.5); sp = 80 + 0.010 * R
        polvere += np.exp(-0.5 * (dp / np.where(dp < 0, sp * 0.8, sp * 1.5)) ** 2) * ini * (1 - ss(a * 0.6, a * 0.92, R))
    for ra, la, f in anelli:
        giovani += f * np.exp(-0.5 * ((R - ra) / la) ** 2); polvere += 0.9 * f * np.exp(-0.5 * ((R - ra + 0.85 * la + 300 * (nubi - 0.5)) / (0.42 * la)) ** 2)
    bordo = 1 - ss(*fine_disco, r3 + 1200 * (nubi - 0.5)); chiazze = ss(0.30, 0.74, 0.62 * nubi + 0.38 * grana)
    L = np.zeros((n, n, 3), f4)
    def luce(m, col, k):
        for j in range(3): L[..., j] += (m * (col[j] * k)).astype(f4)
    luce(np.exp(-(r3 / centro[1]) ** 1.1), ORO, centro[0])
    d = np.exp(-R / vecchio[1]) * bordo * (0.75 + 0.32 * nubi + 0.2 * (1 - fil)); lontano = ss(2500, 10500, R)      # verso il bordo le stelle sono più giovani: dal giallo all'azzurro
    luce(d * (1 - lontano), AVORIO, vecchio[0]); luce(d * lontano, (0.72, 0.80, 1.0), vecchio[0])
    luce(vecchi * (0.7 + 0.6 * nubi) * np.exp(-R / (1.8 * vecchio[1])), CREMA, 0.42)
    luce(giovani * (0.16 + 1.25 * chiazze ** (1.35 * chiaz)) * (0.55 + 0.9 * (1 - fil)) * np.exp(-R / giovane[1]), AZZURRO, giovane[0])
    luce(bordo * np.exp(-R / 6500) * (0.3 + nubi) * ss(2500, 6000, R), (0.55, 0.70, 1.0), 0.05)
    dens = np.maximum(giovani * np.exp(-R / giovane[1]) * (0.12 + chiazze ** 2), 0) ** 1.2
    cum = np.cumsum(dens.ravel().astype(np.float64)); cum /= cum[-1]
    px = 2 * MEZZO / n
    def timbra(quanti, base, esp, tetto, col, forza, grumi=0.0, quota=1.0):
        k = np.searchsorted(cum, rng.random(quanti)); rr = np.minimum(base * (1 - rng.random(quanti)) ** esp, tetto) * quota
        for y, x, r in zip(k // n, k % n, rr):
            s = max(0.6, r / px); m = int(np.ceil(3 * s)) + 1; y0, y1, x0, x1 = max(0, y - m), min(n, y + m + 1), max(0, x - m), min(n, x + m + 1)
            yy, xx = np.ogrid[y0:y1, x0:x1]; g = np.exp(-0.5 * ((yy - y) ** 2 + (xx - x) ** 2) / s ** 2)
            if grumi: g = g * np.clip(1 + grumi * (cr[y0:y1, x0:x1] * 2 - 1.1), 0, 3)
            f = forza(r)
            for j in range(3): L[y0:y1, x0:x1, j] += (g * (f * col[j])).astype(f4)
    timbra(rosa, 13, -0.52, raggio_max, (1.0, 0.22, 0.36), lambda r: 0.48 * (r / 30) ** 0.3, 1.2)
    timbra(rosa // 2, 9, -0.5, raggio_max * 0.45, (0.75, 0.88, 1.0), lambda r: 0.6)
    timbra(grappoli, 9, -0.45, 60, (0.52, 0.74, 1.0), lambda r: 0.34 * rng.random() ** 1.5 + 0.05)
    corsia = polvere * ss(0.18, 0.62, 0.55 * cr + 0.45 * nubi + 0.10); dentro = ss(da * 0.45, da * 1.5, R) * (1 - ss(0.55 * a, 0.88 * a, R))
    tau = corsie * corsia + piumoso * (1.05 * ss(0.56, 0.86, fil) * (0.25 + np.clip(vecchi + giovani, 0, 1.3)) * (0.4 + 0.8 * cr) + 0.42 * ss(0.60, 0.90, fil2)) * dentro
    tau = np.maximum(sfuma(tau, 0.6), 0)
    for j, e in enumerate((0.60, 0.92, 1.30)): L[..., j] *= np.exp(-tau * e)
    for s, k in ((5, 0.10), (20, 0.07)):
        for j in range(3): L[..., j] += k * sfuma(L[..., j], s * n / 1024)
    L = np.maximum(L, 0) * ss(0, 0.06, np.maximum(0, 0.985 - r3 / MEZZO))[..., None]
    M = L.max(-1, keepdims=True); return np.maximum(L * ((1 - np.exp(-1.25 * M)) / np.maximum(M, 1e-6)) - 0.0012, 0)


def quattro(n):
    pi = np.pi
    m31 = spirale(n, 0.165, [(0.4, 0.8, 0.34), (0.4 + pi, 0.7, 0.28)], 2100, 15500, 3, vecchio=(0.62, 4300), giovane=(0.62, 14000), corsie=1.9, piumoso=0.8, anelli=((6600, 640, 1.25), (9900, 760, 0.36)), rosa=1100, grappoli=3800, centro=(0.75, 1700), storto=0.6, largo=0.85, raggio_max=52, fine_disco=(6000, 16300))
    m51 = spirale(n, 0.36, [(0.2, 1.0, 1.0), (0.2 + pi, 0.95, 1.0)], 1500, 16000, 5, vecchio=(0.40, 4600), giovane=(1.0, 14000), corsie=2.5, piumoso=1.15, rosa=1500, grappoli=4200, centro=(0.9, 1100), storto=0.55, largo=1.15, raggio_max=80)
    m101 = spirale(n, 0.34, [(0.0, 0.6, 1.0), (1.7, 0.45, 0.75), (3.0, 0.6, 0.95), (4.9, 0.4, 0.7)], 1700, 16000, 8, vecchio=(0.27, 4300), giovane=(1.15, 15000), corsie=0.9, piumoso=0.9, chiaz=1.5, rosa=1300, grappoli=5600, centro=(0.6, 850), storto=1.5, fuori=0.16, largo=0.95, raggio_max=120)
    m81 = spirale(n, 0.235, [(0.9, 0.8, 0.9), (0.9 + pi, 0.8, 0.9)], 4300, 16000, 13, vecchio=(0.55, 4300), giovane=(0.75, 16000), corsie=1.5, piumoso=0.55, rosa=900, grappoli=3200, centro=(1.0, 1900), storto=0.45, largo=0.8, raggio_max=60)
    return np.vstack([np.hstack([m31, m51]), np.hstack([m101, m81])])


if __name__ == '__main__':
    salva(quattro(int(sys.argv[1]) if len(sys.argv) > 1 else 1024), sys.argv[2] if len(sys.argv) > 2 else 'kosmico/assets/tex/galassie.webp')
