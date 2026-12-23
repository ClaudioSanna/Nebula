#!/usr/bin/env python3
"""Riporta gli acuti delle registrazioni «ovattate» al livello tipico delle altre, senza rifarle con Gemini.

  python3 tools/kosmico/voce/schiarisci.py [--pacchetto 1|2] [--fai] [chiave …]     (serve ffmpeg e numpy; senza --fai misura soltanto)

La sintesi, a volte, esce «chiusa»: le consonanti (s, f, z, t) hanno 5–15 dB in meno delle altre registrazioni. Si misura quanto sono forti le sibilanti
(4,5–11 kHz) e l'aria (7–11 kHz) rispetto alle vocali, e si alza solo quanto manca con due filtri a mensola (3 e 6,2 kHz); poi si torna al volume di prima.
Le registrazioni già chiare non si toccano. Ogni passaggio ricodifica l'MP3: non ripeterlo. Il nome del file non cambia, ma i telefoni tengono in memoria
quelle già sentite: le chiavi rifatte vanno aggiunte a RIFATTE in kosmico/sw.js (lo strumento le stampa).
"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
VOCE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../kosmico/voce'))
BERSAGLIO = (-7.0, -16.5, -11.5)            # sibilanti, presenza, aria: la mediana delle registrazioni che suonano aperte
OVATTATA = lambda m: m[0] < -9.0 and m[2] < -14.0
KBPS = {1: 80, 2: 64}

def pcm(p, *filtri):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *(['-af', ','.join(filtri)] if filtri else []), '-f', 's16le', '-ar', '24000', '-ac', '1', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.int16) / 32768

def misura(p):
    x, n = pcm(p), 512
    if len(x) < n + 240 * 40: return None                                   # troppo corta per dire qualcosa
    f = np.lib.stride_tricks.sliding_window_view(x, n)[::240] * np.hanning(n); q = np.fft.rfftfreq(n, 1 / 24000); P = np.abs(np.fft.rfft(f, axis=1)) ** 2
    d = lambda a, b, pc: 10 * np.log10(np.percentile(P[:, (q >= a) & (q < b)].sum(1), pc) + 1e-9)
    v = d(100, 3000, 85); return d(4500, 11000, 96) - v, d(2500, 4500, 92) - v, d(7000, 11000, 96) - v

def volume(p):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(e[e.rfind('Summary'):].split('I:')[1].split()[0])

def schiarisci(p, kbps, fai):
    m = misura(p)
    if not m or not OVATTATA(m): return m, None
    aria = float(np.clip(BERSAGLIO[2] - m[2], 0, 11)); pres = float(np.clip(BERSAGLIO[0] - m[0] - aria * 0.55, 0, 4))
    if not fai: return m, (pres, aria)
    t = p + '.tmp.wav'; u = p + '.tmp.mp3'
    try:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-af', f'aresample=48000,highshelf=f=3000:t=s:w=0.7:g={pres:.1f},highshelf=f=6200:t=s:w=0.7:g={aria:.1f},aresample=24000', '-c:a', 'pcm_f32le', t], check=True)
        # i primi 1105 campioni sono il ritardo del codificatore: si scartano, altrimenti si sommerebbe
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t, '-af', f'atrim=start_sample=1105,volume={volume(p) - volume(t):.2f}dB,alimiter=limit=0.82:attack=2:release=40:level=disabled', '-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', u], check=True)
        os.replace(u, p)
    finally:
        for f in (t, u):
            if os.path.exists(f): os.remove(f)
    return m, misura(p)

if __name__ == '__main__':
    a = sys.argv[1:]; fai = '--fai' in a; pac = int(a[a.index('--pacchetto') + 1]) if '--pacchetto' in a else 1
    scelte = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or a[i - 1] != '--pacchetto')]
    clip = json.load(open(os.path.join(VOCE, {1: 'indice.json', 2: 'indice-schede.json'}[pac])))['clip']['it']
    ks = [k for k in sorted(clip) if not scelte or k in scelte]
    with ThreadPoolExecutor(8) as ex: R = list(zip(ks, ex.map(lambda k: schiarisci(os.path.join(VOCE, 'it', k + '.mp3'), KBPS[pac], fai), ks)))
    toccate = [(k, m, d) for k, (m, d) in R if d]
    for k, m, d in toccate: print(k.ljust(12), 'sibilanti %.1f aria %.1f' % (m[0], m[2]), '→ %.1f %.1f' % (d[0], d[2]) if fai else '→ mensole +%.1f +%.1f dB' % d)
    print(f'{len(toccate)} ovattate su {len(ks)}' + ('' if fai else '  (solo misura: --fai per correggere)'))
    if fai and toccate: print('da aggiungere a RIFATTE in kosmico/sw.js:', ' '.join(k for k, _, _ in toccate))
