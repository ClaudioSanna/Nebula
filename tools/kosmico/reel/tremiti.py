#!/usr/bin/env python3
"""Quello che l'occhio sente come uno scatto o un tremito, misurato sul video finito. Va insieme a salti.py, che cerca i lampi e gli stacchi.

  python3 tools/kosmico/reel/tremiti.py <video> [--largo] [--da secondo]     (--largo: video orizzontale)
  python3 tools/kosmico/reel/tremiti.py --giunte <cartella dei pezzi>        (la cartella con pezzi.txt: prima di montare)

- partenze e arresti: l'immagine correva e in uno o due fotogrammi sta ferma, o il contrario;
- tremito: la luce va su e giù da un fotogramma all'altro, in tutto il quadro o in una zona sola;
- gobbe in basso: la fascia dei sottotitoli che si schiarisce e si riscurisce in meno di un secondo (il velo che si toglie fra due frasi);
- giunte: fra la fine di un pezzo e l'inizio del successivo c'è più differenza che fra due fotogrammi qualunque lì vicino.

Sono segnalazioni, non condanne: ogni punto si guarda. Un anello che attraversa lo schermo fa scattare la misura anche quando è bello da vedere."""
import os, subprocess, sys
import numpy as np

FPS = 30
largo = '--largo' in sys.argv


def leggi(f, w, h, da=0.0):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', str(da), '-i', f, '-vf', f'scale={w}:{h}:flags=area,format=gray', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(w * h)
        if len(b) < w * h: break
        yield np.frombuffer(b, np.uint8).reshape(h, w).astype(np.float32)


def giunte(cartella):
    nomi = [r.split("'")[1] for r in open(os.path.join(cartella, 'pezzi.txt'), encoding='utf-8') if "'" in r]
    estremi, n = [], 0
    for nome in nomi:
        q = list(leggi(os.path.join(cartella, nome), 270, 480))
        estremi.append((n, q[0], q[1], q[-2], q[-1])); n += len(q)
    print(f'{len(nomi)} pezzi, {n} fotogrammi ({n / FPS:.2f} s). Nell\'ultima riga la fine contro l\'inizio: conta solo nei video che ricominciano da soli')
    for i in range(len(nomi)):
        a, b = estremi[i], estremi[(i + 1) % len(nomi)]
        g, prima, dopo = (float(np.abs(x - y).mean()) for x, y in ((b[1], a[4]), (a[4], a[3]), (b[2], b[1])))
        print(f'  {(b[0] or n) / FPS:7.2f}s  {nomi[i]} | {nomi[(i + 1) % len(nomi)]}  giunta {g:.2f}, prima {prima:.2f}, dopo {dopo:.2f}' + ('   <<< da guardare' if g > 1.35 * max(prima, dopo) + .6 else ''))


def tratti(s, soglia):
    R, i = [], 0
    while i < len(s):
        if s[i] > soglia:
            j = i
            while j < len(s) and s[j] > soglia * .6: j += 1
            R.append((i, j, float(s[i:j].max()))); i = j
        else: i += 1
    return R


def video(f, da):
    w, h, nx, ny = (480, 270, 6, 4) if largo else (270, 480, 4, 6)
    zone, passi, basso, prima = [], [], [], None
    for q in leggi(f, w, h, da):
        r = q[:h // ny * ny, :w // nx * nx]
        zone.append(np.concatenate([[q.mean()], r.reshape(ny, h // ny, nx, w // nx).mean((1, 3)).ravel()])); basso.append(float(q[int(h * .67):].mean()))
        p = q[:h // 2 * 2, :w // 2 * 2].reshape(h // 2, 2, w // 2, 2).mean((1, 3))
        if prima is not None: passi.append(float(np.abs(p - prima).mean()))
        prima = p
    n, d = len(zone), np.array(passi); print(f'{n} fotogrammi ({n / FPS:.2f} s)')

    # Partenze e arresti: la media di tre passi prima e di tre dopo
    R = []
    for i in range(3, len(d) - 3):
        u, v = d[i - 3:i].mean(), d[i:i + 3].mean(); alto, giu = max(u, v), min(u, v)
        if alto > .9 and alto / (giu + .12) > 3.2: R.append((alto / (giu + .12) * min(alto, 4), (i + 1) / FPS + da, u, v))
    scelti = []
    for r in sorted(R, reverse=True):
        if all(abs(r[1] - q[1]) > .3 for q in scelti): scelti.append(r)
    print('partenze e arresti bruschi:', len(scelti))
    for _, t, u, v in sorted(scelti[:24], key=lambda z: z[1]): print(f'  {t:7.2f}s  {"parte" if v > u else "si ferma"}, da {u:.1f} a {v:.1f}')

    # Tremito: in undici fotogrammi, la strada che la luce fa meno quella che le serviva. Quattro livelli di fondo: nel nero vero non si vede
    L = np.log(np.array(zone) + 4); T = np.zeros(L.shape); g = np.diff(L, axis=0)
    for i in range(n - 10): T[i + 5] = (np.abs(g[i:i + 10]).sum(0) - np.abs(g[i:i + 10].sum(0))) / 10
    print(f'tremito del quadro intero, per cento a fotogramma: mediana {100 * np.median(T[:, 0]):.2f}, massimo {100 * T[:, 0].max():.2f}')
    for nome, s, soglia in (('tutto il quadro', T[:, 0], .025), ('una zona', T[:, 1:].max(1), .05)):
        for a, b, m in tratti(s, soglia): print(f'  {a / FPS + da:7.2f}-{b / FPS + da:.2f}s  {nome}, fino a {100 * m:.1f}')

    if largo: return
    y, gobbe = np.array(basso), []
    for i in range(8, n - 8):
        fondo = max(y[max(0, i - 18):i + 1].min(), y[i:i + 19].min())
        if y[i] == y[i - 8:i + 9].max() and y[i] > 12 and (y[i] - fondo) / max(fondo, 4) > .1: gobbe.append((i / FPS + da, fondo, y[i]))
    print('gobbe in basso sotto il secondo:', len(gobbe))
    for t, a, b in gobbe: print(f'  {t:7.2f}s  luce da {a:.0f} a {b:.0f}')


if __name__ == '__main__':
    liberi = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and sys.argv[i - 1] != '--da']
    if not liberi: sys.exit(__doc__)
    if '--giunte' in sys.argv: giunte(liberi[0])
    else: video(liberi[0], float(sys.argv[sys.argv.index('--da') + 1]) if '--da' in sys.argv else 0.0)
