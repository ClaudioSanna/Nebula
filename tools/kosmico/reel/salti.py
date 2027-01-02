#!/usr/bin/env python3
"""I salti di un video, un fotogramma dopo l'altro: lampi di un fotogramma (l'immagine cambia e torna com'era) e stacchi.
Serve dopo le riprese, prima di consegnare: quello che l'occhio vede come uno sfarfallio qui è un numero.

  python3 tools/kosmico/reel/salti.py <video> [--da s] [--fino s] [--quanti 12]
  python3 tools/kosmico/reel/salti.py <video> --scintilla x,y,larghezza,altezza [--da s] [--fino s]      lo scintillio, a grandezza piena (un tratto di uno o due secondi)

Il video si legge rimpicciolito (320x180, grigio) con ffmpeg. Per ogni fotogramma si misura quanto è diverso dal precedente (d1)
e quanto sono diversi fra loro il precedente e il seguente (d2), in livelli di grigio su 255.
  lampo:   d1 alto qui e al fotogramma dopo, d2 basso: l'immagine è andata e tornata. Non ce ne devono essere.
  stacco:  d1 molto più alto dei fotogrammi intorno. Vanno bene solo quelli voluti (e nei racconti stanno sotto un lampo o una fotografia).
  picco:   la luce media di uno o più fotogrammi si stacca da quella dei fotogrammi intorno. Prende i lampeggi di due o tre fotogrammi, che ai primi due controlli sfuggono.
  guizzo:  lo stesso, ma in proporzione alla luce che c'è. In un quadro quasi nero un lampeggio che si vede benissimo vale due livelli su 255, e i controlli di sopra lo lasciano passare.
  scatto:  una parte sola del quadro (un dodicesimo) cambia luce in un fotogramma, fra fotogrammi fermi: di solito è una soglia nel programma che si accende o si spegne.
I guizzi e gli scatti vanno guardati uno per uno: qualcuno è una cosa che passa davvero.
Stampa anche i punti dove l'immagine cambia più in fretta, e i gradini di luce più alti, per andarli a guardare.
Lo scintillio è un'altra cosa: puntini di un pixel che muovendosi si accendono e si spengono. Rimpicciolendo sparisce, perciò si misura a parte:
quanto ogni punto dello schermo va avanti e indietro da un fotogramma all'altro. Un disegno di puntini fitti stava a 5,7; allargati e attenuati, a 1,7.
"""
import subprocess
import sys

import numpy as np

W, H = 320, 180


def arg(nome, pred):
    return type(pred)(sys.argv[sys.argv.index('--' + nome) + 1]) if '--' + nome in sys.argv else pred


def scintilla(video, da, fino, zona):
    x, y, w, h = map(int, zona.split(','))
    taglio = (['-ss', str(da)] if da else []) + (['-t', str(fino - da)] if fino else [])
    b = subprocess.run(['ffmpeg', '-v', 'error', *taglio, '-i', video, '-vf', f'crop={w}:{h}:{x}:{y},format=gray', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE).stdout
    f = np.frombuffer(b, np.uint8).reshape(-1, h, w).astype(np.int16)
    d1, d2 = np.abs(f[1:] - f[:-1]), np.abs(2 * f[1:-1] - f[:-2] - f[2:]) / 2
    print(f'{len(f)} fotogrammi, luce media {f.mean():.1f}. Fra un fotogramma e il dopo ogni punto cambia in media di {d1.mean():.2f}; avanti e indietro {d2.mean():.2f} (novantanovesimo centile {np.percentile(d2, 99):.0f})')


def picchi(luce, fps):
    fuori = []
    for i in range(6, len(luce) - 6):
        m = float(np.mean(np.concatenate([luce[i - 6:i - 2], luce[i + 3:i + 7]])))
        if abs(luce[i] - m) > max(2.2, 0.045 * m):
            if fuori and i - fuori[-1][-1][0] < 0.12 * fps:
                fuori[-1].append((i, luce[i] - m, m))
            else:
                fuori.append([(i, luce[i] - m, m)])
    return [(*max(g, key=lambda z: abs(z[1])), len(g)) for g in fuori]


def guizzi(luce, soglia=0.07, base=3.0):
    fuori = {}
    for w in (1, 2, 3):      # mezza larghezza: si confronta con la retta tirata fra poco prima e poco dopo
        k = w + 1
        if len(luce) <= 2 * k:
            continue
        a, b, c = luce[:-2 * k], luce[2 * k:], luce[k:-k]
        m = np.maximum(a, b) + base
        d, piano = (c - (a + b) / 2) / m, np.abs(a - b) / m
        for i in np.where((np.abs(d) > soglia) & (np.abs(d) > 1.6 * piano))[0]:
            if abs(d[i]) > abs(fuori.get(i + k, (0, 0))[0]):
                fuori[i + k] = (d[i], 2 * w - 1)
    gruppi = []
    for i in sorted(fuori):
        if gruppi and i - gruppi[-1][-1][0] <= 3:
            gruppi[-1].append((i, *fuori[i]))
        else:
            gruppi.append([(i, *fuori[i])])
    return [max(g, key=lambda z: abs(z[1])) for g in gruppi]


def scatti(Q, soglia=0.12, base=4.0):
    fuori = []
    D = np.diff(Q, axis=0)
    for i in range(6, len(D) - 6):
        intorno = np.median(np.abs(np.concatenate([D[i - 6:i - 1], D[i + 2:i + 7]])), axis=0)
        r = np.abs(D[i]) / (np.maximum(Q[i], Q[i + 1]) + base)
        r[np.abs(D[i]) < 5 * intorno + 0.5] = 0
        if r.max() > soglia:
            j = int(r.argmax())
            fuori.append((i + 1, float(r[j]), j, float(Q[i, j]), float(Q[i + 1, j])))
    return fuori


def main():
    video, da, fino, quanti = sys.argv[1], arg('da', 0.0), arg('fino', 0.0), arg('quanti', 12)
    if '--scintilla' in sys.argv:
        return scintilla(video, da, fino, arg('scintilla', ''))
    fps = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', video], capture_output=True, text=True).stdout.strip()
    fps = eval(fps.replace('/', '.0/')) if fps else 30.0
    taglio = (['-ss', str(da)] if da else []) + (['-t', str(fino - da)] if fino else [])
    p = subprocess.Popen(['ffmpeg', '-v', 'error', *taglio, '-i', video, '-vf', f'scale={W}:{H}:flags=area,format=gray', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    prima2 = prima = None
    d1, d2, luce, parti = [], [], [], []
    while True:
        b = p.stdout.read(W * H)
        if len(b) < W * H:
            break
        a = np.frombuffer(b, np.uint8).astype(np.int16)
        luce.append(float(a.mean()))
        parti.append(a.reshape(3, H // 3, 4, W // 4).mean((1, 3)).ravel())
        d1.append(float(np.abs(a - prima).mean()) if prima is not None else 0.0)
        d2.append(float(np.abs(a - prima2).mean()) if prima2 is not None else 0.0)      # questo fotogramma contro quello di due prima
        prima2, prima = prima, a
    d1, d2, luce = np.array(d1), np.array(d2), np.array(luce)
    n = len(d1)
    t = lambda i: f'{da + i / fps:7.2f}s'
    # il passo normale intorno a ogni fotogramma: la mediana di un secondo
    k = int(fps // 2)
    norma = np.array([np.median(d1[max(0, i - k):i + k + 1]) for i in range(n)])
    lampi = [i for i in range(1, n - 1) if d1[i] > 1.5 and d1[i + 1] > 1.5 and d2[i + 1] < 0.5 * min(d1[i], d1[i + 1]) and d1[i] > 3 * norma[i] + 0.8]
    stacchi = [i for i in range(1, n) if d1[i] > 6 and d1[i] > 5 * norma[i] and i not in lampi and i - 1 not in lampi]
    print(f'{n} fotogrammi a {fps:g} al secondo ({n / fps:.1f} s). Passo fra due fotogrammi: mediana {np.median(d1):.2f}, novantanovesimo centile {np.percentile(d1, 99):.2f}, massimo {d1.max():.2f}')
    print(f'lampi di un fotogramma: {len(lampi)}' + ''.join(f'\n  {t(i)}  va {d1[i]:.1f}, torna {d1[i + 1]:.1f}, prima e dopo distano {d2[i + 1]:.1f}' for i in lampi[:quanti]))
    print(f'stacchi: {len(stacchi)}' + ''.join(f'\n  {t(i)}  salto {d1[i]:.1f} (intorno {norma[i]:.2f}), luce da {luce[i - 1]:.0f} a {luce[i]:.0f}' for i in stacchi[:quanti]))
    piu = sorted(range(n), key=lambda i: -d1[i])
    visti, righe = [], []
    for i in piu:
        if all(abs(i - j) > fps for j in visti):
            visti.append(i)
            righe.append(f'  {t(i)}  {d1[i]:.1f} (intorno {norma[i]:.2f}), luce {luce[i]:.0f}')
        if len(visti) >= quanti:
            break
    print('dove cambia più in fretta:\n' + '\n'.join(righe))
    P = sorted(picchi(luce, fps), key=lambda z: -abs(z[1]))
    print(f'picchi di luce: {len(P)}' + ''.join(f'\n  {t(i)}  {d:+.1f} su {m:.0f} ({q} fotogrammi)' for i, d, m, q in P[:quanti]))
    Z = sorted(guizzi(luce), key=lambda z: -abs(z[1]))
    print(f'guizzi nel buio: {len(Z)}' + ''.join(f'\n  {t(i)}  {100 * d:+.0f}%, largo {q}, luce {luce[i]:.1f}' for i, d, q in Z[:quanti]))
    Z = sorted(scatti(np.array(parti)), key=lambda z: -z[1])
    print(f'scatti in una parte del quadro: {len(Z)}' + ''.join(f'\n  {t(i)}  {["in alto", "a metà", "in basso"][j // 4]}, colonna {j % 4 + 1} di 4: luce da {a:.1f} a {b:.1f}' for i, d, j, a, b in Z[:quanti]))
    G = sorted(range(1, n), key=lambda i: -abs(luce[i] - luce[i - 1]))[:6]
    print('gradini di luce più alti: ' + '; '.join(f'{t(i).strip()} {luce[i - 1]:.0f}→{luce[i]:.0f}' for i in G))
    sys.exit(1 if lampi else 0)


if __name__ == '__main__':
    main()
