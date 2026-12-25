#!/usr/bin/env python3
"""Porta una registrazione nuova al timbro delle schede, che è il riferimento della voce di Rigel.

Le frasi che si ascoltano di seguito si registrano TUTTE in UNA richiesta sola: ogni richiesta fa nascere una voce un po' diversa, e nel punto in cui si
passa dall'una all'altra sembrano due persone. Se ne possono fare più versioni («ciak»). Questo strumento taglia ogni ciak, sceglie quello più
vicino alle schede e lo rifinisce dal WAV. Il taglio non si fida della pausa più lunga (una frase può averne una lunga in mezzo): mette in fila tutte le
mezze frasi, fra una virgola e l'altra, con tutte le pause della ripresa, e cerca l'accordo migliore (allinea); in fondo a un pezzo lascia le sillabe deboli. Poi: 1) altezza e passo: le frasi troppo acute si abbassano (al più del 12%) e quelle dette di fretta si allungano (al più
del 20%) con PSOLA, che lascia fermo il timbro; 2) equalizzazione dolce da 60 Hz a 12 kHz verso il profilo medio delle schede; 3) livello e MP3 (80 kbps, o quanto detto con --kbps). Alla fine si controlla con stessa-voce.py.
Due errori già fatti, da non rifare: guardare SOLO la chiarezza (i medi, gli acuti): frasi senza bassi suonano «al telefono» anche se sono chiare; e abbassare la
voce rallentando il nastro: anche solo del 7% sposta il timbro e sembra un'altra persona (somiglianza con le schede da 0,90 a 0,68).

Uso:  python3 tools/kosmico/voce/come-le-schede.py lavoro.json cartella-di-uscita [--misura] [--kbps 80]     (80 per il pacchetto 1, 64 per una scheda)
lavoro.json = [{ "frasi": [{ "k": "chiave", "t": "testo", "ms": 2660 (se nota), "da": 119.58 (solo per correggere un taglio: secondi), "kbps": 64 (solo se diverso) }, …], "ciak": ["a.wav", "b.wav"] }, …]
Il lavoro si prepara, si registra e si controlla con ripresa.mjs.
I tagli si controllano riascoltando i pezzi UNO PER UNO (la prima e l'ultima parola devono essere quelle del testo): nella registrazione intera un taglio sbagliato non si sente.
Serve ffmpeg, numpy e praat-parselmouth (pip). Scrive <chiave>.mp3 e durate.json ({chiave: millisecondi}, da riportare in voce/indice.json)."""
import sys, json, os, re, subprocess
from concurrent.futures import ProcessPoolExecutor
import numpy as np
HZ = 24000; KBPS = sys.argv[sys.argv.index('--kbps') + 1] if '--kbps' in sys.argv else '80'
E = [60, 100, 150, 220, 330, 500, 750, 1100, 1600, 2400, 3500, 5000, 7000, 9000, 10500, 11900]             # bande (Hz)
PESO = np.array([.4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, .8, .6, .3]); CE = np.sqrt(np.array(E[:-1]) * np.array(E[1:]))
# le schede: media di 110 frammenti lunghi del pacchetto 2 (dB per banda rispetto al totale; altezza mediana e nota bassa in Hz; sillabe al secondo)
SCHEDE = np.array([-10.3, -6.2, -8.3, -7.4, -8.1, -14.6, -18.7, -17.1, -20.7, -19.3, -19.4, -18.6, -18.8, -23.8, -32.4]); ALTEZZA, BASSA, SILLABE = 114.3, 81.5, 6.0


def pcm(p):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ar', str(HZ), '-ac', '1', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)


def ritocca(y, testo):
    """una frase più acuta delle schede scende verso la loro altezza, una detta di fretta si allunga (PSOLA: cambiano le note e il passo, non il timbro)"""
    h = altezza(y)[0]; k = float(np.clip((ALTEZZA * 1.01 / h) ** 0.8, 0.88, 1.0)); passo = (len(testo) + 3 * sum(c.isdigit() for c in testo)) / (len(y) / HZ - 0.13); w = float(np.clip(passo / 16.5, 1.0, 1.2))
    if k > 0.985 and w < 1.03: return y, 1.0, 1.0
    import parselmouth; from parselmouth.praat import call
    snd = parselmouth.Sound(y, HZ); m = call(snd, 'To Manipulation', 0.01, 65, 280); t = call(m, 'Extract pitch tier'); call(t, 'Multiply frequencies', snd.xmin, snd.xmax, k); call([t, m], 'Replace pitch tier')
    d = call(m, 'Extract duration tier'); call(d, 'Add point', (snd.xmin + snd.xmax) / 2, w); call([d, m], 'Replace duration tier'); return call(m, 'Get resynthesis (overlap-add)').values[0], k, w


def profilo(x):
    P = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x, 1024)[::512] * np.hanning(1024))) ** 2
    e = P.sum(1); M = P[e > np.percentile(e, 95) * 1e-3].mean(0); q = np.fft.rfftfreq(1024, 1 / HZ)
    return 10 * np.log10(np.array([M[(q >= a) & (q < b)].sum() for a, b in zip(E, E[1:])]) / M.sum() + 1e-12)


def scarto(x): d = profilo(x) - SCHEDE; return float(np.sqrt((PESO * d ** 2).sum() / PESO.sum()))


def altezza(x):
    """altezza della voce (mediana e nota bassa, Hz) per autocorrelazione"""
    n = 1200; F = np.lib.stride_tricks.sliding_window_view(x, n)[::240]; e = (F ** 2).mean(1); w = np.hanning(n); F = (F - F.mean(1, keepdims=True)) * w
    A = np.fft.irfft(np.abs(np.fft.rfft(F, 4096)) ** 2)[:, :601]; W = np.fft.irfft(np.abs(np.fft.rfft(w, 4096)) ** 2)[:601]
    A = A / np.maximum(A[:, :1], 1e-9) / (W / W[0]); lo, hi = HZ // 260, HZ // 62; B = A[:, lo:hi]; m = B.max(1); i = np.argmax(B >= 0.88 * m[:, None], 1)
    for r in range(len(i)):
        while i[r] + 1 < B.shape[1] and B[r, i[r] + 1] > B[r, i[r]]: i[r] += 1
    f = HZ / (i[(m > 0.55) & (e > np.percentile(e, 60) * 0.05)] + lo); return float(np.median(f)), float(np.percentile(f, 10))


def livelli(x): n = len(x) // 240; return 10 * np.log10((x[:n * 240].reshape(n, 240) ** 2).mean(1) + 1e-12)       # dB ogni 10 ms


def mezze(frasi):
    """le mezze frasi, separate dalla punteggiatura: (quanto è lunga, come finisce: v virgola, d due punti, p punto, B passaggio al pezzo dopo; di che pezzo è)"""
    U, voc = [], 'aeiouyàèéìíòóùúâêîôûäëïöü'
    for i, f in enumerate(frasi):
        P = [c for c in re.split(r'(?<=[,;:.!?…])\s+', f['t'].strip()) if c]
        for n, c in enumerate(P):
            sill = sum((1 if len(g) == 1 or (len(g) == 2 and g[0] in 'iu') else 2 if len(g) <= 3 else 3) for w in re.findall(r'[^\W\d_]+', c.lower()) for g in (re.findall(f'[{voc}]+', w) or ['a']))
            U.append((.5 * sill * .165 + .5 * len(re.sub(r'\W', '', c)) * .074, 'B' if n == len(P) - 1 else {',': 'v', ';': 'd', ':': 'd'}.get(c[-1], 'p'), i))
    return U


def allinea(x, frasi):
    """dove cambia il pezzo (secondi, a metà della pausa). Allinea ogni mezza frase a un tratto di voce fra due pause (programmazione dinamica): conta quanto è lunga e che pausa le
    tocca, breve a una virgola e lunga da un pezzo all'altro; le pause tipiche si imparano dalla ripresa stessa. Guardare solo quanto è lungo un pezzo intero sbagliava un taglio su cinque."""
    U = mezze(frasi); N = len(U); e = livelli(x); on = np.where(e > -46)[0]; a, b = on[0], on[-1]; P = [[a, a]]; r = 0
    for k in range(a, b + 1):
        if e[k] < -42: r += 1; continue
        if r >= 8: P.append([k - r, k])
        r = 0
    P.append([b + 1, b + 1]); Q = P[:1]
    for p in P[1:]:                                                                                             # un respiro o uno scatto di bocca in mezzo a una pausa non è una parola
        if len(Q) > 1 and p[0] < b and p[0] - Q[-1][1] < 45 and e[Q[-1][1]:p[0]].max() < -30: Q[-1][1] = p[1]
        else: Q.append(p)
    ini, fin = np.array(Q, float).T; lun = (fin - ini) * 10; M = len(Q); st = {'v': (230, .6), 'd': (430, .5), 'p': (620, .4), 'B': (950, .35)}; salto = {'v': 1.6, 'd': 4.5, 'p': 9, 'B': 16}
    W = np.array([u[0] for u in U]); W *= ((b - a) * .01 - lun[lun >= 200].sum() / 1000) / W.sum(); cw = np.r_[0, np.cumsum(W)]; dentro = np.r_[0, np.cumsum(np.where(lun >= 200, lun / 1000, 0))]
    pena = np.r_[0, np.cumsum(np.where(lun >= 200, (np.maximum(lun - 120, 0) / 170) ** 1.2, 0))]                # una pausa lunga in mezzo a una mezza frase è improbabile
    for _ in range(4):
        C, D = np.full((N + 1, M), 1e9), {}; C[0, 0] = 0
        for i in range(1, N + 1):
            t = U[i - 1][1]; mu, sg = st[t]; g = lambda m, s: np.exp(-.5 * ((np.log(np.maximum(lun, 1)) - np.log(m)) / s) ** 2) / s; cp = -np.log(.9 * g(mu, sg) + .1 * g(400, .6) + 1e-9)      # di rado una pausa è fuori dal solito
            for j in ([M - 1] if i == N else range(1, M - 1)):
                q = np.arange(max(0, j - 9), j); d = np.maximum((ini[j] - fin[q]) * .01 - dentro[j] + dentro[q + 1], .03); sk = 0
                for k in range(i - 1, max(-1, i - 6), -1):                                                      # le mezze frasi da k a i−1, dette d'un fiato
                    if k < i - 1: sk += salto[U[k][1]]
                    w = cw[i] - cw[k]; c = C[k, q] + .5 * (np.log(d / w) / (.13 + .16 / np.sqrt(max(w, .15)))) ** 2 + pena[j] - pena[q + 1] + sk + (0 if i == N else cp[j]); m = int(np.argmin(c))
                    if c[m] < C[i, j]: C[i, j], D[i, j] = c[m], (k, int(q[m]))
        i, j, via = N, M - 1, {}
        while i: k, q = D[i, j]; via[k] = q; i, j = k, q
        for t in st:
            v = np.log([lun[q] for k, q in via.items() if k and U[k - 1][1] == t] or [1])
            if len(v) >= 5: st[t] = (float(np.exp(np.median(v))), float(np.clip(1.25 * np.median(np.abs(v - np.median(v))) + .08, .18, .6)))
    testa = [next(k for k, u in enumerate(U) if u[2] == i) for i in range(1, len(frasi))]
    return [(ini[via[k]] + fin[via[k]]) / 200 if k in via else float('nan') for k in testa]


def taglia(x, frasi):
    """divide la registrazione nei pezzi; dove c'è `da` (secondi) vale quello. Ritorna i pezzi e l'errore massimo sulle durate attese"""
    fissi = [0] + [i for i, f in enumerate(frasi) if i and f.get('da')] + [len(frasi)]; t = []
    for a, b in zip(fissi, fissi[1:]):
        da, fino = frasi[a]['da'] if a else 0, frasi[b]['da'] if b < len(frasi) else len(x) / HZ; t += [da] + ([da + c for c in allinea(x[int(da * HZ):int(fino * HZ)], frasi[a:b])] if b - a > 1 else [])
    for i, c in enumerate(t):
        if np.isnan(c): sys.exit(f"«{frasi[i]['t'][:40]}» è attaccata alla frase prima: scrivi in `da` dove comincia")
    t = [round(c * 100) * 240 for c in t] + [len(x)]; out = []; d = np.diff(t); at = np.array([len(f['t']) for f in frasi], float); err = np.abs(d / d.sum() / (at / at.sum()) - 1).max()
    for i in range(len(frasi)):
        y = np.r_[np.zeros(0 if i else 960), x[t[i]:t[i + 1]], np.zeros(2880 if i == len(frasi) - 1 else 0)]       # la ripresa comincia e finisce a filo della voce: un respiro di silenzio prima della prima frase e dopo l'ultima
        l = livelli(y); o = np.where(l > -28)[0]; a, b = o[0], o[-1]                     # dalla prima all'ultima parola: respiri e scatti di bocca nelle pause restano fuori…
        for k in range(a, max(-1, a - 15), -1):
            if l[k] > -46 and a - k <= 4: a = k                                                                 # …ma una «s» all'inizio e l'ultima sillaba, che sono deboli, restano dentro
        for k in range(b, min(len(l), b + 60)):
            if l[k] > -46 and k - b <= 9: b = k
        out.append(y[max(0, a - 3) * 240:(b + 10) * 240])
    return out, float(err)


def eq(x, g):
    n = len(x) + 4096; q = np.fft.rfftfreq(n, 1 / HZ); return np.fft.irfft(np.fft.rfft(x, n) * 10 ** (np.interp(np.log2(np.maximum(q, 40)), np.log2(CE), g) / 20))[:len(x)]


def esamina(a):
    ciak, frasi = a; ys, err = taglia(pcm(ciak), frasi); h, _ = altezza(np.concatenate(ys)); ys, giu, lento = zip(*[ritocca(y, f['t']) for y, f in zip(ys, frasi)]); z = np.concatenate(ys); h2, b2 = altezza(z)
    voto = scarto(z) + 12 * abs(np.log2(h2 / ALTEZZA)) + 5 * abs(np.log2(b2 / BASSA)) + 4 * max(0, err - 0.4)      # il più vicino alle schede prima di correggere: meno si corregge, più è naturale
    return voto, ciak, giu, h, h2, b2, err, ys


def lufs(p): t = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(t[t.rindex('I:') + 2:].split()[0])


def salva(k, y, cart, kbps=KBPS):
    n = int(HZ * .006); y = y.copy(); y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n); y *= .5 / np.abs(y).max(); w, o = os.path.join(cart, k + '.wav'), os.path.join(cart, k + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(HZ), '-ac', '1', '-i', '-', '-c:a', 'pcm_f32le', w], input=y.astype('<f4').tobytes(), check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'volume={-18.4 - lufs(w):.2f}dB,alimiter=limit=0.84:attack=2:release=40:level=disabled', '-ar', str(HZ), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', o], check=True)
    os.remove(w); return o


if __name__ == '__main__':
    lavoro, cart = json.load(open(sys.argv[1])), sys.argv[2]; os.makedirs(cart, exist_ok=True); ms = {}
    with ProcessPoolExecutor() as ex: R = list(ex.map(esamina, [(c, g['frasi']) for g in lavoro for c in g['ciak']]))
    for g in lavoro:
        mine = sorted((r for r in R if r[1] in g['ciak']), key=lambda r: r[0]); print('\n' + ' · '.join(f['t'][:22] for f in g['frasi']))
        for v, c, giu, h, h2, b2, err, _ in mine: print(f'  {os.path.basename(c):14} voto {v:4.1f}  altezza {h:.0f} → {h2:.0f}  bassa {b2:.0f}  abbassata al più di {100 - 100 * min(giu):.0f}%  tagli ±{err:.2f}')
        if '--misura' in sys.argv: continue
        ys = mine[0][-1]; z = np.concatenate(ys); q = np.zeros(len(CE))
        for _ in range(2): q = np.clip(q + SCHEDE - profilo(eq(z, q)), -7, 7)                                          # un filtro solo per tutto il ciak…
        print('  filtro (dB)', *[f'{x:.0f}' for x in q])
        for f, y in zip(g['frasi'], ys):
            r = SCHEDE - profilo(eq(y, q)); r = np.convolve(np.pad(r, 1, 'edge'), [.25, .5, .25], 'valid'); o = salva(f['k'], eq(y, q + np.clip(0.4 * r, -2.5, 2.5)), cart, f.get('kbps', KBPS))      # …e un ritocco leggero per frase
            x = pcm(o); ms[f['k']] = round(len(y) / HZ * 1000); print(f"  {f['k']:12} {ms[f['k']]:5} ms  {len(f['t']) / ms[f['k']] * 1000:4.1f} car/s  altezza {altezza(x)[0]:.0f}  scarto {scarto(x):.1f}  {lufs(o)} LUFS  {f['t'][:40]}")
    json.dump(ms, open(os.path.join(cart, 'durate.json'), 'w'))
