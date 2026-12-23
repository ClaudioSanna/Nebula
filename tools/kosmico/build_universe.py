#!/usr/bin/env python3
"""Costruisce kosmico/assets/univ/galassie.bin: le galassie oltre il Gruppo Locale, fino al bordo dell'universo osservabile.

Fonti (da scaricare a mano, non stanno nel repository):
- DESI Data Release 1, cataloghi LSS «clustering» v1.5 (CC BY 4.0): BGS_BRIGHT, LRG, QSO, calotte NGC e SGC (~800 MB)
  https://desidata.s3.us-west-2.amazonaws.com/dr1/survey/catalogs/dr1/LSS/iron/LSScats/v1.5/<nome>_clustering.dat.fits
- OpenNGC, dal pacchetto PyPI «pyongc» (dati CC BY-SA 4.0): ongc.db, circa 10.000 galassie vicine su tutto il cielo.

Dove DESI non ha guardato (due terzi abbondanti del cielo) e oltre i quasar più lontani si aggiunge un RIEMPIMENTO CALCOLATO: punti spostati con
l'approssimazione di Zel'dovich, che dà una rete di filamenti e vuoti con le proporzioni giuste. Non sono galassie vere: hanno la classe 4,
nell'app sono più tenui e i crediti lo dicono.

Uso: python3 build_universe.py CARTELLA_FITS ongc.db uscita.bin      (serve numpy e scipy)

Formato: 4 × uint16 per punto, little endian: direzione ottaedrica (2), distanza (log10 dei parsec comoventi, 5–10,5 → 0–65535),
classe × 256 + peso (0–255). Classi: 0 OpenNGC, 1 DESI BGS, 2 DESI LRG, 3 DESI quasar, 4 riempimento, 5 Via Lattea.
I punti sono mescolati: disegnandone solo una parte (qualità bassa) il cielo si dirada in modo uniforme. Le OpenNGC vengono per prime.
"""
import re
import sqlite3
import sys
import time

import numpy as np
from scipy.spatial import cKDTree

T0 = time.time()
rng = np.random.default_rng(20261222)
H0, OM = 67.7, 0.311                 # Planck 2018
C = 299792.458
LOG0, LOG1 = 5.0, 10.5
say = lambda *a: print(f'[{time.time() - T0:5.1f}s]', *a, flush=True)

# ------------------------------------------------------------------------------------------------ cosmologia
_z = np.concatenate([np.linspace(0, 4, 4001), np.geomspace(4.001, 1200, 4000)])
_E = np.sqrt(OM * (1 + _z) ** 3 + 9.1e-5 * (1 + _z) ** 4 + 1 - OM - 9.1e-5)
_D = np.concatenate([[0], np.cumsum(0.5 * (1 / _E[1:] + 1 / _E[:-1]) * np.diff(_z))]) * C / H0      # Mpc comoventi
dist_of_z = lambda z: np.interp(z, _z, _D)
z_of_dist = lambda d: np.interp(d, _D, _z)


def fits_table(path):
    """Legge la prima tabella binaria di un FITS senza astropy."""
    f = open(path, 'rb')

    def head():
        h = {}
        while True:
            b = f.read(2880)
            for i in range(0, 2880, 80):
                c = b[i:i + 80].decode('latin1')
                if c.startswith('END '):
                    return h
                if '=' in c[:10]:
                    h[c[:8].strip()] = c[10:].split('/')[0].strip().strip("'").strip()
    head()
    h = head()
    T = {'D': '>f8', 'E': '>f4', 'K': '>i8', 'J': '>i4', 'I': '>i2', 'B': 'u1', 'L': 'u1'}
    dt = []
    for i in range(1, int(h['TFIELDS']) + 1):
        m = re.match(r'(\d*)([A-Z])', h[f'TFORM{i}'])
        n, c, name = int(m.group(1) or 1), m.group(2), h[f'TTYPE{i}']
        dt.append((name, f'S{n}') if c == 'A' else (name, T[c]) if n == 1 else (name, T[c], (n,)))
    return np.memmap(path, dtype=np.dtype(dt), mode='r', offset=f.tell(), shape=(int(h['NAXIS2']),))


def unit(ra, dec):
    ra, dec = np.radians(ra), np.radians(dec)
    return np.stack([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)], 1)


def squash_fingers(u, d, perp=0.9, par=9.0, keep=0.12, chunk=60000):
    """Le galassie di un ammasso si muovono a centinaia di km/s: se la distanza viene dal redshift, l'ammasso si allunga in un «dito» che punta verso di noi.
    Si raccolgono i vicini (entro perp Mpc di lato e par Mpc in profondità) e si riporta ciascuna galassia verso la distanza mediana del suo gruppo."""
    p = u * d[:, None]
    tree = cKDTree(p)
    out = d.copy()
    for s in range(0, len(d), chunk):
        q = slice(s, min(len(d), s + chunk))
        nb = tree.query_ball_point(p[q], par, workers=-1, return_sorted=False)
        n = np.fromiter((len(x) for x in nb), int, len(nb))
        j = np.concatenate([np.asarray(x, int) for x in nb])
        i = np.repeat(np.arange(q.start, q.stop), n)
        side = np.linalg.norm(u[i] - u[j], axis=1) * d[i]
        ok = side < perp
        i, j = i[ok], j[ok]
        cnt = np.bincount(i - q.start, minlength=q.stop - q.start)
        mean = np.bincount(i - q.start, weights=d[j], minlength=q.stop - q.start) / np.maximum(cnt, 1)
        rich = cnt >= 6
        k = np.where(rich)[0]
        out[k + q.start] = mean[k] + (d[k + q.start] - mean[k]) * keep
    return out


def crowding(u, d, cell):
    """Quante galassie nella stessa cella e nelle vicine, rispetto alla media di quella distanza: alto nei nodi e nei filamenti, basso nei vuoti."""
    p = np.floor(u * (d / cell)[:, None]).astype(np.int64) + 4096
    key = p[:, 0] * 8192 * 8192 + p[:, 1] * 8192 + p[:, 2]
    uk, inv, cnt = np.unique(key, return_inverse=True, return_counts=True)
    tot = np.zeros(len(uk))
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                k2 = uk + dx * 8192 * 8192 + dy * 8192 + dz
                i = np.clip(np.searchsorted(uk, k2), 0, len(uk) - 1)
                tot += np.where(uk[i] == k2, cnt[i], 0) * (1.0 if dx == dy == dz == 0 else 0.5)
    n = tot[inv]
    b = np.floor(np.log(d) / 0.05).astype(int)
    b -= b.min()
    mean = np.bincount(b, weights=n) / np.maximum(np.bincount(b), 1)
    return n / mean[b]


def pick(u, d, dens, n, sel):
    """n galassie dalla selezione, quasi uniformi nel logaritmo della distanza e più facilmente là dove sono fitte: così pochi punti disegnano la rete."""
    i = np.where(sel)[0]
    b = np.floor(np.log10(d[i]) / 0.03).astype(int)
    b -= b.min()
    w = np.clip(dens[i], 0.05, 6) ** 1.1
    w /= np.bincount(b, weights=w)[b]
    # a ogni intervallo di distanza la sua quota; dove le galassie non bastano si prendono tutte
    p = np.minimum(1, w * n / (b.max() + 1))
    for _ in range(12):
        k = n / p.sum()
        if abs(k - 1) < 0.01:
            break
        p = np.minimum(1, p * k)
    return i[rng.random(len(i)) < p]


def zeldovich(n=160, box=640.0):
    """Campo di spostamento (Mpc, oggi) con lo spettro della materia (BBKS), in una scatola periodica."""
    k1 = np.fft.fftfreq(n, box / n) * 2 * np.pi
    kz = np.fft.rfftfreq(n, box / n) * 2 * np.pi
    kx, ky, kzz = np.meshgrid(k1, k1, kz, indexing='ij')
    k2 = kx ** 2 + ky ** 2 + kzz ** 2
    k2[0, 0, 0] = 1
    k = np.sqrt(k2)
    q = k / (OM * 0.677 ** 2) * np.exp(0.0)
    T = np.log(1 + 2.34 * q) / (2.34 * q) * (1 + 3.89 * q + (16.1 * q) ** 2 + (5.46 * q) ** 3 + (6.71 * q) ** 4) ** -0.25
    amp = np.sqrt(k ** 0.965) * T * np.exp(-(k * 2.2) ** 2 / 2)
    g = np.fft.rfftn(rng.standard_normal((n, n, n))) * amp
    g[0, 0, 0] = 0
    # normalizzazione: spostamento quadratico medio ≈ 6 Mpc per asse, un po' sotto quello lineare perché i filamenti non si incrocino
    psi = np.stack([np.fft.irfftn(1j * kk / k2 * g, s=(n, n, n)) for kk in (kx, ky, kzz)], -1)
    psi *= 6.2 / psi.std()
    # densità finale su griglia, per scegliere i punti nei filamenti
    a = (np.stack(np.meshgrid(*[np.arange(n)] * 3, indexing='ij'), -1) + 0.5) * box / n
    x = np.floor((a + psi) / box * n).astype(int) % n
    rho = np.bincount((x[..., 0] * n * n + x[..., 1] * n + x[..., 2]).ravel(), minlength=n ** 3).reshape(n, n, n).astype(np.float32)
    return psi.astype(np.float32), rho, box, n


def main(folder, ongc, out):
    parts = []                        # (direzioni, distanza Mpc, peso 0..1, classe)

    # ---------------------------------------------------------------- galassie vicine, su tutto il cielo (OpenNGC)
    db = sqlite3.connect(ongc)
    rows = db.execute("select name, ra, dec, redshift, bmag, vmag, messier from objects where type='G' and redshift is not null and ra is not null").fetchall()
    # distanze misurate (Mpc) delle galassie più note: per le vicine il redshift inganna, perché il moto proprio pesa più dell'espansione
    near = {'NGC3031': 3.63, 'NGC3034': 3.53, 'NGC5128': 3.8, 'NGC0253': 3.5, 'NGC5236': 4.6, 'NGC5457': 6.4, 'NGC5194': 8.6, 'NGC5195': 8.6, 'NGC4594': 9.55, 'NGC4826': 5.3,
            'NGC4736': 4.7, 'NGC5055': 8.9, 'NGC4258': 7.6, 'NGC2403': 3.2, 'NGC0300': 1.9, 'NGC0055': 2.0, 'NGC0247': 3.7, 'NGC4945': 3.7, 'NGC6946': 7.7, 'NGC0628': 9.8, 'NGC1068': 14.0,
            'NGC0891': 9.1, 'NGC4565': 12.0, 'NGC2903': 9.2, 'NGC3623': 12.8, 'NGC3627': 11.1, 'NGC3628': 11.3, 'NGC3351': 10.0, 'NGC3368': 11.2, 'NGC3379': 11.1, 'NGC1365': 18.1,
            'NGC1316': 20.8, 'NGC1300': 19.0, 'NGC2841': 14.6, 'NGC7331': 14.5, 'NGC3521': 11.2, 'NGC4244': 4.3, 'NGC4449': 4.0, 'NGC4214': 2.9, 'NGC4631': 7.4, 'NGC2683': 9.4, 'IC0342': 3.3}
    skip = {'NGC0224', 'NGC0598', 'NGC0221', 'NGC0205', 'NGC6822'}       # già disegnate dall'app con la loro forma
    ra = np.degrees([r[1] for r in rows]); dec = np.degrees([r[2] for r in rows])
    u = unit(ra, dec)
    z = np.array([r[3] for r in rows], float)
    # velocità rispetto al Gruppo Locale (apice l = 93°, b = −4°, 316 km/s: Karachentsev & Makarov 1996), poi legge di Hubble
    apex = unit(np.array([334.5]), np.array([51.3]))[0]
    zlg = z + 316 / C * (u @ apex)
    d = dist_of_z(np.maximum(zlg, 0))
    d = squash_fingers(u, np.maximum(d, 0.5), perp=0.8)
    # ammassi vicini: tutti i membri alla distanza dell'ammasso
    for (cra, cdec, rad, vmax, dm, sc) in [(187.7, 12.4, 7.0, 3000, 16.5, 1.3), (54.6, -35.45, 3.5, 2600, 19.3, 0.9), (192.2, -41.3, 3.0, 5500, 46.0, 2.0), (159.2, -27.5, 2.5, 5200, 50.0, 1.6)]:
        c = unit(np.array([cra]), np.array([cdec]))[0]
        inn = (u @ c > np.cos(np.radians(rad))) & (z * C < vmax)
        d[inn] = dm + rng.normal(0, sc, inn.sum()) 
    for i, r in enumerate(rows):
        if r[0] in near:
            d[i] = near[r[0]]
    ok = np.array([r[0] not in skip for r in rows]) & (d < 400)
    low = ok & (d < 2.2) & np.array([r[0] not in near for r in rows])    # velocità quasi nulla o negativa e distanza ignota: si tolgono (poche decine)
    ok &= ~low
    mag = np.array([r[4] or (r[5] or 14) + 0.7 for r in rows], float)
    M = mag - 5 * np.log10(d * 1e5)
    w = np.clip(0.35 + (-17.5 - M) / 6, 0.2, 1)
    parts.append((u[ok], d[ok], w[ok], 0))
    parts.append((unit(np.array([266.4]), np.array([-28.9])), np.array([0.1]), np.array([1.0]), 5))      # la Via Lattea vista da lontano: «noi»
    say('OpenNGC', ok.sum(), 'tolte', low.sum())

    # ---------------------------------------------------------------- DESI
    seen = np.zeros((360, 180), bool)                       # celle di cielo di un grado già osservate
    quota = {'BGS_BRIGHT': 1, 'LRG': 2, 'QSO': 3}
    for name, cls in quota.items():
        us, zs = [], []
        for cap in ('NGC', 'SGC'):
            t = fits_table(f'{folder}/{name}_{cap}.fits')
            us.append(unit(np.asarray(t['RA'], float), np.asarray(t['DEC'], float))); zs.append(np.asarray(t['Z'], float))
            if cls == 1:
                h = np.histogram2d(np.asarray(t['RA'], float) % 360, np.asarray(t['DEC'], float), bins=[np.arange(361), np.arange(-90, 91)])[0]
                area = np.cos(np.radians(np.arange(-90, 90) + 0.5))
                seen |= h > 60 * area
        u, z = np.concatenate(us), np.concatenate(zs)
        d = dist_of_z(z)
        if cls == 1:
            lo = d < 460
            d[lo] = squash_fingers(u[lo], d[lo])
            say('dita accorciate', lo.sum())
            dens = crowding(u, d, 7.0)
            far = crowding(u, d, 13.0)
            dens = np.where(d < 450, dens, far)
            i = np.concatenate([pick(u, d, dens, 42000, d < 230), pick(u, d, dens, 46000, (d >= 230) & (d < 620)), pick(u, d, dens, 26000, d >= 620)])
        elif cls == 2:
            dens = crowding(u, d, 24.0)
            i = pick(u, d, dens, 22000, d > 1850)
        else:
            dens = np.ones(len(d))
            i = pick(u, d, dens, 22000, d > 3300)
        w = np.clip(0.35 + 0.22 * np.log2(np.maximum(dens[i], 0.5) + 1), 0.25, 1) if cls < 3 else 0.55 + 0.45 * rng.random(len(i))
        parts.append((u[i], d[i], w, cls))
        say(name, len(d), '→', len(i))

    # ---------------------------------------------------------------- riempimento calcolato
    psi, rho, box, n = zeldovich()
    say('Zel’dovich pronta')
    want, got = 130000, []
    have = 0
    zz = np.linspace(0, 12, 200)
    # crescita delle strutture D(z)/D(0) (Carroll, Press & Turner 1992): più lontano = più giovane = meno raggrumato
    oz = OM * (1 + zz) ** 3 / (OM * (1 + zz) ** 3 + 1 - OM)
    gz = 2.5 * oz / (oz ** (4 / 7) - (1 - oz) + (1 + oz / 2) * (1 + (1 - oz) / 70))
    grow = gz / (1 + zz) / gz[0]
    while have < want:
        m = 400000
        v = rng.normal(size=(m, 3)); v /= np.linalg.norm(v, axis=1)[:, None]
        r = 10 ** rng.uniform(np.log10(70), np.log10(10350), m)
        q = v * r[:, None]
        g = np.interp(np.interp(r, _D, _z), zz, grow)
        cell = np.floor(q / box * n).astype(int) % n
        disp = psi[cell[:, 0], cell[:, 1], cell[:, 2]]
        x = q + disp * (0.25 + 0.75 * g)[:, None]
        c2 = np.floor(x / box * n).astype(int) % n
        dn = rho[c2[:, 0], c2[:, 1], c2[:, 2]]
        d = np.linalg.norm(x, axis=1); u = x / d[:, None]
        # densità di punti per distanza: sfuma dentro i 120 Mpc (lì ci sono le galassie vere) e si dirada oltre z ≈ 6, verso le età oscure
        z = z_of_dist(d)
        fade = np.clip((d - 80) / 90, 0, 1) * np.clip((15.5 - z) / 9, 0, 1) ** 0.8 * np.where(d > 2500, 1.25, 1)
        ra = np.degrees(np.arctan2(u[:, 1], u[:, 0])) % 360; dec = np.degrees(np.arcsin(np.clip(u[:, 2], -1, 1)))
        cover = seen[np.clip(ra.astype(int), 0, 359), np.clip((dec + 90).astype(int), 0, 179)]
        fade = np.where(cover, fade * np.clip((d - 5600) / 1300, 0, 1), fade)
        p = np.clip(dn / 4.5, 0.02, 1) ** 1.15 * fade
        k = rng.random(m) < p
        got.append((u[k], d[k], np.clip(0.3 + 0.12 * dn[k], 0.25, 1)))
        have += k.sum()
    u, d, w = (np.concatenate([g[i] for g in got])[:want] for i in range(3))
    parts.append((u, d, w, 4))
    say('riempimento', len(d), 'cielo già osservato', round(float((seen * np.cos(np.radians(np.arange(-90, 90) + .5))).sum() / 41253), 3))

    # ---------------------------------------------------------------- scrittura
    U = np.concatenate([p[0] for p in parts]); Dm = np.concatenate([p[1] for p in parts]); W = np.concatenate([p[2] for p in parts])
    K = np.concatenate([np.full(len(p[1]), p[3]) for p in parts])
    n0 = len(parts[0][1]) + 1
    order = np.concatenate([rng.permutation(n0), n0 + rng.permutation(len(U) - n0)])
    U, Dm, W, K = U[order], Dm[order], W[order], K[order]
    s = np.abs(U).sum(1)
    o = U[:, :2] / s[:, None]
    neg = U[:, 2] < 0
    sg = np.where(o >= 0, 1, -1)
    o[neg] = ((1 - np.abs(o[neg][:, ::-1])) * sg[neg])
    rec = np.empty((len(U), 4), '<u2')
    rec[:, :2] = np.round((o * 0.5 + 0.5) * 65535)
    rec[:, 2] = np.round(np.clip((np.log10(Dm * 1e6) - LOG0) / (LOG1 - LOG0), 0, 1) * 65535)
    rec[:, 3] = K * 256 + np.round(np.clip(W, 0, 1) * 255)
    rec.tofile(out)
    say('scritto', out, len(rec), 'punti', round(rec.nbytes / 1e6, 2), 'MB', {int(k): int((K == k).sum()) for k in np.unique(K)})
    say('orizzonte (z = 1090):', round(dist_of_z(1090)), 'Mpc')


if __name__ == '__main__':
    main(*sys.argv[1:4])
