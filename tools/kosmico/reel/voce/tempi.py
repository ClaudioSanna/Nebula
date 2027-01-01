# A che secondo Rigel dice ogni parola, misurato sul suono.
#
# Una voce sintetica italiana (espeak-ng) legge lo stesso testo, e di lei si sa quando comincia ogni parola. Poi si confrontano i due suoni (MFCC, un attimo ogni centesimo) e si cerca il
# percorso che li fa somigliare di più, dall'inizio alla fine: così si sa dove sta ogni parola anche nella registrazione vera. Le pause vere stanno sempre fra due parole.
# Il conto vecchio (parole() in testi.mjs) divide il tempo secondo le sillabe: va bene finché Rigel non prende fiato. Un respiro lo scambiava per parole, e da lì tutto slittava, anche di tre secondi.
#
#   apt-get install espeak-ng                                   (serve solo la sua libreria; python3 con numpy, e ffmpeg)
#   python3 tools/kosmico/reel/voce/tempi.py                    tutte le registrazioni di questa cartella → tempi.json
#   python3 tools/kosmico/reel/voce/tempi.py <chiave> …         solo queste (le altre restano com'erano)
#   python3 tools/kosmico/reel/voce/tempi.py --dubbi            i posti da guardare: pause dentro una parola, punti senza pausa
import ctypes as C, json, os, re, subprocess, sys
import numpy as np
QUI = os.path.dirname(os.path.abspath(__file__)); ESCE = os.path.join(QUI, 'tempi.json'); SR = 16000

# ------------------------------------------------------------------------------------------- la voce sintetica, con i tempi delle sue parole
class Id(C.Union): _fields_ = [('number', C.c_int), ('name', C.c_char_p), ('string', C.c_char * 8)]
class Evento(C.Structure): _fields_ = [('type', C.c_int), ('uid', C.c_uint), ('text_position', C.c_int), ('length', C.c_int), ('audio_position', C.c_int), ('sample', C.c_int), ('user_data', C.c_void_p), ('id', Id)]
L = C.CDLL('libespeak-ng.so.1'); onda, eventi = [], []
def _arriva(w, n, e):
    if w and n > 0: onda.append(np.ctypeslib.as_array(w, (n,)).copy())
    i = 0
    while e[i].type != 0:
        if e[i].type == 1: eventi.append((e[i].text_position, e[i].audio_position))
        i += 1
    return 0
_cb = C.CFUNCTYPE(C.c_int, C.POINTER(C.c_short), C.c_int, C.POINTER(Evento))(_arriva)
SS = L.espeak_Initialize(1, 0, None, 0); L.espeak_SetSynthCallback(_cb); L.espeak_SetVoiceByName(b'it')
def sintetica(testo, velocita):
    onda.clear(); eventi.clear(); L.espeak_SetParameter(1, int(velocita), 0); b = testo.encode('utf8') + b'\0'; L.espeak_Synth(b, len(b), 0, 1, 0, 1, None, None); L.espeak_Synchronize(); return np.concatenate(onda).astype(np.float32) / 32768, list(eventi)

# ------------------------------------------------------------------------------------------- l'impronta di un suono, ogni centesimo di secondo
mel = lambda f: 1127 * np.log(1 + f / 700)
def impronta(x, sr, nb=26, nc=13):
    x = np.append(x[0], x[1:] - 0.97 * x[:-1]); n = int(sr * 0.025); N = int((len(x) - n) / (sr * 0.01)); idx = (np.arange(N) * sr * 0.01).astype(int); P = np.stack([x[i:i + n] for i in idx]); X = np.abs(np.fft.rfft(P * np.hamming(n), 1024)) ** 2
    f = mel(np.fft.rfftfreq(1024, 1 / sr)); b = np.linspace(mel(80), mel(7000), nb + 2); F = np.maximum(0, np.minimum((f[None] - b[:-2, None]) / (b[1:-1] - b[:-2])[:, None], (b[2:, None] - f[None]) / (b[2:] - b[1:-1])[:, None]))
    return np.log(X @ F.T + 1e-9) @ np.cos(np.pi * (np.arange(nb) + 0.5)[None] * np.arange(nc)[:, None] / nb).T, np.sqrt((P ** 2).mean(1))
def variazione(M): P = np.pad(M, ((2, 2), (0, 0)), 'edge'); return (2 * (P[4:] - P[:-4]) + (P[3:-1] - P[1:-3])) / 10
norma = lambda M: (M - M.mean(0)) / (M.std(0) + 1e-6)
tratti = lambda M, V: np.hstack([norma(M[V])[:, 1:], 0.7 * norma(M[V])[:, :1], 0.8 * norma(variazione(M)[V])[:, 1:9]])

# ------------------------------------------------------------------------------------------- dove c'è voce davvero
def energia(pcm): n = SR // 100; N = len(pcm) // n; e = np.sqrt((pcm[:N * n].reshape(N, n) ** 2).mean(1)); return e, np.sort(e)[int(N * 0.9)]
def dove_parla(e, forte):
    # un tratto sonoro (buchi fino a 3 centesimi compresi) che non arriva mai al 20 per cento del forte è un respiro, non una parola
    zitto = e < max(forte * 0.045, 1e-4); voce = np.zeros(len(e), bool); i = 0
    while i < len(e):
        if zitto[i]: i += 1; continue
        j = u = i
        while j < len(e) and j - u <= 3:
            if not zitto[j]: u = j
            j += 1
        if e[i:u + 1].max() >= forte * 0.2: voce[i:u + 1] = ~zitto[i:u + 1]
        i = u + 1
    return voce

# ------------------------------------------------------------------------------------------- il percorso migliore fra i due suoni
def allinea(testo, pcm):
    T = re.sub(r'\b([ad])\. C\.', r'\1.C.', testo).strip().split(); pulite = [re.sub('[«»*“”]', '', p) for p in T]; e, forte = energia(pcm); Mr, _ = impronta(pcm, SR); n = min(len(Mr), len(e)); Mr = Mr[:n]; voce = dove_parla(e, forte)[:n]; frase = ' '.join(pulite); pos = np.cumsum([0] + [len(p) + 1 for p in pulite])[:-1]; v = 175
    for _ in range(3):      # la sintetica va alla stessa velocità di Rigel
        w, ev = sintetica(frase, v); Ms, es = impronta(w, SS); vs = es > np.sort(es)[int(len(es) * 0.9)] * 0.03; r = vs.sum() / voce.sum()
        if abs(r - 1) < 0.04: break
        v = int(np.clip(v * r, 90, 320))
    st = [None] * len(T)
    for p, a in ev:
        k = max(0, int(np.searchsorted(pos, p - 0.5, 'right')) - 1)
        if st[k] is None: st[k] = a / 1000
    for k in range(len(T)): st[k] = st[k] if st[k] is not None else (st[k - 1] + 0.01 if k else 0)
    di = np.clip(np.searchsorted(np.array(st) + 1e-6, np.arange(len(Ms)) * 0.01 + 0.0125, 'right') - 1, 0, len(T) - 1)[vs]; A, B, iA = tratti(Mr, voce), tratti(Ms, vs), np.nonzero(voce)[0]; nA, nB = len(A), len(B)
    D = np.sqrt(np.maximum((A ** 2).sum(1)[:, None] + (B ** 2).sum(1)[None] - 2 * A @ B.T, 0) / A.shape[1]); q = np.arange(nB); conf = np.concatenate([[0], np.nonzero(np.diff(di))[0] + 1, [nB]]); lont = np.minimum(np.abs(q[:, None] - conf[None]).min(1), 25) * 0.25; buco = np.diff(iA)
    G = np.full(nB, 1e9); G[:25] = D[0, :25] + np.arange(25) * 0.3; W = np.zeros((nA, nB), np.int8); inf = 1e9
    for i in range(1, nA):
        Z = np.stack([G + 0.28, np.concatenate([[inf], G[:-1]]), np.concatenate([[inf] * 2, G[:-2]]) + 0.28, np.concatenate([[inf] * 3, G[:-3]]) + 0.9]); W[i] = Z.argmin(0); G = Z[W[i], q] + D[i]
        if buco[i - 1] >= 10: G = G + lont * min(1, buco[i - 1] / 20)      # dopo una pausa vera si comincia una parola
    j = nB - 1 - int(np.argmin(G[::-1][:25])); costo = G[j] / nA; cam = np.zeros(nA, int)
    for i in range(nA - 1, -1, -1): cam[i] = j; j -= int(W[i, j])
    ini = np.array([np.searchsorted(di[np.clip(cam, 0, nB - 1)], k) for k in range(len(T) + 1)], float); ini[0] = 0; ini[-1] = nA
    # i confini di parola vicini a una pausa vera si mettono sulla pausa; gli altri restano dove li ha messi il suono
    pau = [(i, iA[i - 1] + 1, iA[i]) for i in range(1, nA) if iA[i] - iA[i - 1] - 1 >= 9]; presi, usate = {}, set()
    for d, k, p in sorted((abs(ini[k] - a), k, p) for p, (a, _, _) in enumerate(pau) for k in range(1, len(T)) if abs(ini[k] - a) <= 32):
        if k in presi or p in usate or any((k2 < k) != (p2 < p) for k2, p2 in presi.items()): continue
        presi[k] = p; usate.add(p)
    fissi = [(0, 0)] + [(k, pau[p][0]) for k, p in sorted(presi.items())] + [(len(T), nA)]; x = np.zeros(len(T) + 1)
    for (k0, p0), (k1, p1) in zip(fissi, fissi[1:]):
        u = ini[k0:k1 + 1].copy(); u[0], u[-1] = p0, p1
        for m in range(1, len(u) - 1): u[m] = min(max(u[m], u[m - 1] + 4), p1 - 4 * (len(u) - 1 - m))
        x[k0:k1 + 1] = u
    x = np.clip(np.round(x).astype(int), 0, nA); dette = [[round(iA[min(x[k], nA - 1)] / 100, 2), round((iA[min(max(x[k] + 1, x[k + 1]), nA) - 1] + 1) / 100, 2)] for k in range(len(T))]
    return T, dette, float(costo), [(pau[p][1] / 100, pau[p][2] / 100, next((k for k, y in presi.items() if y == p), None)) for p in range(len(pau))]

def leggi(k): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(QUI, k + '.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
if __name__ == '__main__':
    V = json.load(open(os.path.join(QUI, 'testi.json'), encoding='utf8')); O = json.load(open(ESCE)) if os.path.exists(ESCE) else {}; dubbi = '--dubbi' in sys.argv; chi = [a for a in sys.argv[1:] if not a.startswith('--')] or [k for k in V if os.path.exists(os.path.join(QUI, k + '.mp3'))]
    for k in chi:
        T, P, c, pau = allinea(V[k], leggi(k)); O[k] = P; strani = [f'pausa dentro «{T[max(i for i in range(len(T)) if P[i][0] <= a + 0.005)]}» {a:.2f}–{b:.2f}' for a, b, q in pau if q is None and b - a >= 0.14] + [f'niente pausa dopo «{T[i - 1]}» ({P[i - 1][1]:.2f})' for i in range(1, len(T)) if re.search(r'[.:;!?]»?$', T[i - 1]) and P[i][0] - P[i - 1][1] < 0.2]
        if not dubbi or strani: print(f'{k}  {len(T)} parole  {c:.3f}' + (('  ' + ' · '.join(strani)) if dubbi else ''), flush=True)
    if not dubbi: open(ESCE, 'w').write('{\n' + ',\n'.join(f'"{k}": ' + json.dumps(O[k], separators=(',', ':')) for k in O) + '\n}\n'); print(len(O), 'registrazioni in', ESCE)
