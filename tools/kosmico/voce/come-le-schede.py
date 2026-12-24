#!/usr/bin/env python3
"""Porta una registrazione nuova al timbro delle schede, che è il riferimento della voce di Rigel.

Le frasi che si ascoltano di seguito si registrano TUTTE in UNA richiesta sola: ogni richiesta fa nascere una voce un po' diversa, e nel punto in cui si
passa dall'una all'altra sembrano due persone. Se ne possono fare più versioni («ciak»). Questo strumento taglia ogni ciak alle pause, sceglie quello più
vicino alle schede e lo rifinisce dal WAV: 1) altezza e passo: le frasi troppo acute si abbassano (al più del 12%) e quelle dette di fretta si allungano (al più
del 20%) con PSOLA, che lascia fermo il timbro; 2) equalizzazione dolce da 60 Hz a 12 kHz verso il profilo medio delle schede; 3) livello e MP3 (80 kbps, o quanto detto con --kbps). Alla fine si controlla con stessa-voce.py.
Due errori già fatti, da non rifare: guardare SOLO la chiarezza (i medi, gli acuti): frasi senza bassi suonano «al telefono» anche se sono chiare; e abbassare la
voce rallentando il nastro: anche solo del 7% sposta il timbro e sembra un'altra persona (somiglianza con le schede da 0,90 a 0,68).

Uso:  python3 tools/kosmico/voce/come-le-schede.py lavoro.json cartella-di-uscita [--misura] [--kbps 80]     (80 per il pacchetto 1, 64 per una scheda)
lavoro.json = [{ "frasi": [{ "k": "chiave", "t": "testo", "ms": 2660 (se nota), "da": 119.58 (solo per correggere un taglio: secondi) }, …], "ciak": ["a.wav", "b.wav"] }, …]
Il lavoro si prepara, si registra e si controlla con ripresa.mjs.
I tagli si controllano riascoltando i pezzi UNO PER UNO (la prima e l'ultima parola devono essere quelle del testo): nella registrazione intera un taglio sbagliato non si sente.
Serve ffmpeg, numpy e praat-parselmouth (pip). Scrive <chiave>.mp3 e durate.json ({chiave: millisecondi}, da riportare in voce/indice.json)."""
import sys, json, os, subprocess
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


def taglia(x, frasi):
    """divide la registrazione alle pause, scegliendo (programmazione dinamica) quelle lunghe che rispettano le durate attese; ritorna i pezzi e l'errore massimo"""
    e = livelli(x); on = np.where(e > -46)[0]; a, b = on[0], on[-1]; P = [(a, 0)]; r = 0
    for k in range(a, b + 1):
        if e[k] < -42: r += 1
        else:
            if r >= 22: P.append((k - r / 2, r * 10))
            r = 0
    P.append((b, 0)); P += [(100 * f['da'], 0) for f in frasi if f.get('da') and min(abs(q[0] / 100 - f['da']) for q in P) > 0.25]; P.sort()      # un respiro troppo breve per essere una pausa: vale il punto scritto a mano
    n, m = len(P), len(frasi); at = np.array([f.get('ms') or len(f['t']) * 72 for f in frasi], float); at *= (b - a) / at.sum()
    fissi = {i: int(np.argmin([abs(q[0] / 100 - f['da']) for q in P])) for i, f in enumerate(frasi) if f.get('da')}; C = np.full((m + 1, n), np.inf); D = np.zeros((m + 1, n), int); C[0, 0] = 0
    for i in range(1, m + 1):
        for j in [fissi[i]] if i in fissi else range(i, n):
            c = C[i - 1, :j] + np.array([((P[j][0] - P[h][0]) / at[i - 1] - 1) ** 2 for h in range(j)]) - 0.5 * min(P[j][1], 900) / 900
            D[i, j] = int(np.argmin(c)); C[i, j] = c[D[i, j]]
    j, best = n - 1, []
    for i in range(m, 0, -1): best.insert(0, j); j = D[i, j]
    best = [None, [P[j] for j in best[:-1]], None]; d = np.diff([a] + [p[0] for p in best[1]] + [b]); best[2] = np.abs(d / at - 1).max()
    t = [0] + [int(p[0] * 240) for p in best[1]] + [len(x)]; out = []
    for i in range(len(frasi)):
        y = x[t[i]:t[i + 1]]; l = livelli(y); o = np.where(l > -28)[0]; a, b = o[0], o[-1]                     # dalla prima all'ultima parola: respiri e scatti di bocca nelle pause restano fuori
        while a and l[a - 1] > -46 and o[0] - a < 5: a -= 1
        while b + 1 < len(l) and l[b + 1] > -46 and b - o[-1] < 20: b += 1
        out.append(y[max(0, a - 3) * 240:(b + 10) * 240])
    return out, float(best[2])


def eq(x, g):
    n = len(x) + 4096; q = np.fft.rfftfreq(n, 1 / HZ); return np.fft.irfft(np.fft.rfft(x, n) * 10 ** (np.interp(np.log2(np.maximum(q, 40)), np.log2(CE), g) / 20))[:len(x)]


def esamina(a):
    ciak, frasi = a; ys, err = taglia(pcm(ciak), frasi); h, _ = altezza(np.concatenate(ys)); ys, giu, lento = zip(*[ritocca(y, f['t']) for y, f in zip(ys, frasi)]); z = np.concatenate(ys); h2, b2 = altezza(z)
    voto = scarto(z) + 12 * abs(np.log2(h2 / ALTEZZA)) + 5 * abs(np.log2(b2 / BASSA)) + 4 * max(0, err - 0.4)      # il più vicino alle schede prima di correggere: meno si corregge, più è naturale
    return voto, ciak, giu, h, h2, b2, err, ys


def lufs(p): t = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(t[t.rindex('I:') + 2:].split()[0])


def salva(k, y, cart):
    n = int(HZ * .006); y = y.copy(); y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n); y *= .5 / np.abs(y).max(); w, o = os.path.join(cart, k + '.wav'), os.path.join(cart, k + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(HZ), '-ac', '1', '-i', '-', '-c:a', 'pcm_f32le', w], input=y.astype('<f4').tobytes(), check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'volume={-18.4 - lufs(w):.2f}dB,alimiter=limit=0.84:attack=2:release=40:level=disabled', '-ar', str(HZ), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', KBPS + 'k', o], check=True)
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
            r = SCHEDE - profilo(eq(y, q)); r = np.convolve(np.pad(r, 1, 'edge'), [.25, .5, .25], 'valid'); o = salva(f['k'], eq(y, q + np.clip(0.4 * r, -2.5, 2.5)), cart)      # …e un ritocco leggero per frase
            x = pcm(o); ms[f['k']] = round(len(y) / HZ * 1000); print(f"  {f['k']:12} {ms[f['k']]:5} ms  {len(f['t']) / ms[f['k']] * 1000:4.1f} car/s  altezza {altezza(x)[0]:.0f}  scarto {scarto(x):.1f}  {lufs(o)} LUFS  {f['t'][:40]}")
    json.dump(ms, open(os.path.join(cart, 'durate.json'), 'w'))
