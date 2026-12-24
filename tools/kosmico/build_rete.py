#!/usr/bin/env python3
"""Costruisce kosmico/assets/univ/rete.bin: la rete cosmica che cresce, dal quasi uniforme di 50 milioni di anni dopo il Big Bang fino a oggi.

È una simulazione vera, fatta per Kosmico: N³ particelle di materia in un cubo che si ripete ai bordi, mosse soltanto dalla gravità mentre lo spazio si espande.
- Partenza (z = 49): campo gaussiano con lo spettro della materia oscura fredda (Eisenstein e Hu 1998, senza oscillazioni), approssimazione di Lagrange al secondo ordine (2LPT).
- Gravità: particelle su griglia (PM), potenziale con la trasformata di Fourier, passi «kick-drift-kick» uguali in scala del tempo cosmico.
- Cosmologia: Planck 2018 (H0 67,7; materia 0,311; energia oscura costante; sigma8 0,81; ns 0,965).
Dalle particelle se ne scelgono poche decine di migliaia: la trama (a caso, un po' più fitte dove la materia si addensa) e le galassie (sui picchi di densità, distanziate fra loro).
Quando si accende ogni galassia NON lo dice la simulazione, che le prime stelle non può vederle: si mettono in fila i picchi, dal più denso, e si segue la storia della formazione
delle stelle misurata dai telescopi (Madau e Dickinson 2014). Nell'app è dichiarato.

Uso: 1) python3 build_rete.py simulazione [N] [lato in Mpc/h]      (serve numpy, scipy e gcc; con N = 256 circa 10 minuti su quattro processori: scrive simulazione.npz, 2 GB)
     2) python3 build_rete.py --scegli simulazione.npz kosmico/assets/univ/rete.bin      (un minuto: sceglie i punti e li impacchetta)
     3) python3 build_rete.py --fili simulazione.npz kosmico/assets/univ/fili            (un minuto, serve anche Pillow: scrive fili0.webp … fili3.webp)

I fili (terzo passo) sono la densità della materia, contata su una griglia di 128³ caselle in quattro istanti (a = 0,11; 0,25; 0,45; 1). Ogni istante è un'immagine grigia di 2048×1024:
128 fette da 128×128, sedici per riga; il grigio è il logaritmo della densità rispetto alla media (0 = 10^-0,6; 255 = 10^2,6). L'app ne fa un volume e lo attraversa con lo sguardo.

Formato (little endian): «RETE», versione u8, numero di istanti u8, riservato u16, punti della trama u32, galassie u32, lato in Mpc f32; per ogni istante a f32 e scala degli spostamenti f32;
poi posizioni finali u16×3 per tutti i punti (prima la trama, poi le galassie); poi, dall'ultimo istante all'indietro, gli spostamenti i8×3; poi per ogni punto della trama la luce u8 (quanta
materia rappresenta) e quanto è fitta la materia intorno, alla fine, u8 (logaritmo); infine per ogni galassia: fattore di scala a cui si accende u8 (a×255), luce u8, tipo u8 (0 spirale … 255 ellittica), seme u8.
"""
import sys, struct, time, os
import numpy as np
from scipy import fft as sf

T0 = time.time(); say = lambda *a: print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)
OM, OL, H, S8, NS, OB, TCMB = 0.311, 0.689, 0.677, 0.81, 0.965, 0.049, 2.7255
ISTANTI = [0.02, 0.06, 0.11, 0.17, 0.25, 0.34, 0.45, 0.6, 0.78, 1.0]


# ================================================================ secondo passo: scegliere i punti e impacchettarli
def scegli(npz, out, NT=72000, NG=8000):
    from scipy.spatial import cKDTree
    Z = np.load(npz); L, N = float(Z['L']), int(Z['N']); F = Z['s9']; lin = Z['lin']; rng = np.random.default_rng(1927); M = N; tot = len(F)
    c = np.minimum((F * (M / L)).astype(np.int32), M - 1); idx = (c[:, 0] * M + c[:, 1]) * M + c[:, 2]; conta = np.bincount(idx, minlength=M**3).astype(np.float32).reshape(M, M, M)
    den = sf.irfftn(sf.rfftn(conta, workers=4) * np.exp(-0.5 * ((np.fft.fftfreq(M)[:, None, None]**2 + np.fft.fftfreq(M)[None, :, None]**2 + (np.arange(M // 2 + 1) / M)[None, None, :]**2) * (2 * np.pi * 0.8)**2)), s=(M, M, M), workers=4).ravel()[idx]
    den = np.maximum(den, 0.02).astype(np.float32); say('densità finale: mediana', float(np.median(den)), ' 99%', float(np.percentile(den, 99)))
    # la trama: dei nuclei degli ammassi bastano pochi punti, più luminosi; dei fili ne servono di più, meno luminosi. Così la luce totale resta proporzionale alla materia
    p = np.interp(np.log10(den), [-1.5, -0.3, 0.3, 1.0, 1.7, 2.5, 3.5], [0.8, 0.9, 1.5, 1.9, 1.2, 0.45, 0.2]); p /= p.mean(); u = rng.random(tot) < p * NT / tot * 1.02
    tr = rng.permutation(np.nonzero(u)[0])[:NT]; peso = 1 / p[tr]; say('trama:', len(tr), 'peso da', float(peso.min()), 'a', float(peso.max()))
    # le galassie: dove la materia è fitta, una per volta, mai due troppo vicine
    cand = np.nonzero(den > 14)[0]; cand = cand[np.argsort(-(np.log(den[cand]) + rng.gumbel(size=len(cand)) * 1.15))][:400000]; T = cKDTree(F[cand] % L, boxsize=L); presa = np.ones(len(cand), bool); ga = []
    for i in range(len(cand)):
        if not presa[i]: continue
        ga.append(cand[i]); presa[T.query_ball_point(F[cand[i]] % L, 0.62)] = False
        if len(ga) == NG: break
    ga = np.array(ga); say('galassie:', len(ga))
    r = np.empty(len(ga)); r[np.argsort(-(lin[ga] + 0.35 * lin.std() * rng.standard_normal(len(ga))))] = (np.arange(len(ga)) + 0.5) / len(ga)       # in fila, dal picco più alto
    # a che età si accende ogni frazione delle galassie (miliardi di anni), seguendo Madau e Dickinson 2014; poi dall'età al fattore di scala
    eta = np.interp(r, [0, 0.01, 0.04, 0.10, 0.25, 0.50, 0.80, 1.0], [0.10, 0.19, 0.32, 0.55, 1.2, 2.6, 5.2, 9.5])
    x = np.geomspace(1e-4, 1, 6000); t = np.concatenate([[0], np.cumsum(np.diff(x) * 0.5 * (1 / (x[1:] * np.sqrt(OM / x[1:]**3 + OL)) + 1 / (x[:-1] * np.sqrt(OM / x[:-1]**3 + OL))))]) * 977.8 / (H * 100) ; acc = np.interp(eta, t, x)
    luce = np.clip(0.16 + 0.5 * rng.exponential(0.45, len(ga)) + 0.10 * np.log10(den[ga] / 14), 0.12, 1); tipo = np.clip((np.log10(den[ga]) - 1.75) * 1.1 + 0.33 * rng.standard_normal(len(ga)), 0, 1); seme = rng.integers(0, 256, len(ga))
    o = np.argsort(-luce + 0.9 * rng.random(len(ga))); ga, acc, luce, tipo, seme = ga[o], acc[o], luce[o], tipo[o], seme[o]                       # in un ordine quasi casuale, le luminose un po' prima: se ne può disegnare una parte
    sc = np.concatenate([tr, ga]); R = [np.asarray(Z[f's{j}'][sc]) / L % 1 for j in range(len(ISTANTI))]; say('letti gli istanti')
    fin = np.round(R[-1] * 65536).astype(np.int64) % 65536; cur = fin / 65536; pac, scale = [], [0.0] * len(ISTANTI); errm = 0
    for j in range(len(ISTANTI) - 2, -1, -1):                                  # si torna indietro, partendo ogni volta da ciò che l'app avrà davvero: gli arrotondamenti non si sommano
        d = R[j] - cur; d -= np.round(d); q = float(np.percentile(np.abs(d).max(1), 99.97)) / 127; i8 = np.clip(np.round(d / q), -127, 127).astype(np.int8); cur = (cur + i8 * q) % 1; scale[j] = q; pac.append(i8); e = R[j] - cur; e -= np.round(e); errm = max(errm, float(np.percentile(np.abs(e), 99.9)))
    say('errore (Mpc/h, 99,9%):', errm * L)
    with open(out, 'wb') as f:
        f.write(b'RETE' + struct.pack('<BBHIIf', 1, len(ISTANTI), 0, len(tr), len(ga), L / H)); f.write(b''.join(struct.pack('<ff', a, q) for a, q in zip(ISTANTI, scale)))
        f.write(fin.astype('<u2').tobytes()); [f.write(b.tobytes()) for b in pac]
        f.write(np.clip(np.round(peso / 6 * 255), 1, 255).astype(np.uint8).tobytes()); f.write(np.clip(np.round((np.log10(den[tr]) + 1.5) / 5 * 255), 0, 255).astype(np.uint8).tobytes())
        for v in (acc * 255, luce * 255, tipo * 255, seme): f.write(np.clip(np.round(v), 0, 255).astype(np.uint8).tobytes())
    say('scritto', out, os.path.getsize(out), 'byte')


# ================================================================ terzo passo: i fili, cioè quanta materia c'è in ogni casella
def fili(npz, out, M=128, quali=(2, 4, 6, 9)):
    from PIL import Image
    Z = np.load(npz); L = float(Z['L'])
    for k, j in enumerate(quali):
        q = (np.mod(Z[f's{j}'], L) / L * M).astype(np.float32) - 0.5; i = np.floor(q).astype(np.int32); f = q - i; g = np.zeros(M**3)
        for c in range(8):                                                     # ogni particella si divide fra le otto caselle vicine (CIC)
            b = [(c >> n) & 1 for n in range(3)]; w = np.prod([f[:, n] if b[n] else 1 - f[:, n] for n in range(3)], axis=0); g += np.bincount((((i[:, 2] + b[2]) % M) * M + (i[:, 1] + b[1]) % M) * M + (i[:, 0] + b[0]) % M, weights=w, minlength=M**3)
        g = (g / g.mean()).reshape(M, M, M).astype(np.float32); h = np.exp(-2 * (np.pi * 0.55)**2 * (np.fft.fftfreq(M)[:, None, None]**2 + np.fft.fftfreq(M)[None, :, None]**2 + np.fft.rfftfreq(M)[None, None, :]**2)); g = sf.irfftn(sf.rfftn(g, workers=4) * h, s=(M, M, M), workers=4)
        b = np.round(np.clip((np.log10(np.maximum(g, 1e-3)) + 0.6) / 3.2, 0, 1) * 255).astype(np.uint8); A = np.zeros((M * 8, M * 16), np.uint8)
        for s in range(M): A[(s // 16) * M:(s // 16 + 1) * M, (s % 16) * M:(s % 16 + 1) * M] = b[s]
        Image.fromarray(A).convert('RGB').save(f'{out}{k}.webp', quality=58, method=6); say('scritto', f'{out}{k}.webp', os.path.getsize(f'{out}{k}.webp'), 'byte, istante a =', ISTANTI[j])


if sys.argv[1] == '--scegli': scegli(sys.argv[2], sys.argv[3]); sys.exit()
if sys.argv[1] == '--fili': fili(sys.argv[2], sys.argv[3]); sys.exit()
OUT = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 256; L = float(sys.argv[3]) if len(sys.argv) > 3 else 110.0
W = 4; rng = np.random.default_rng(1927)                                    # 1927: l'anno in cui Lemaître pubblicò l'espansione
A0 = 1 / 50
rfft, irfft = (lambda x: sf.rfftn(x, workers=W)), (lambda x, n: sf.irfftn(x, s=(n, n, n), workers=W))

# ---------------------------------------------------------------- cosmologia
E = lambda a: np.sqrt(OM / a**3 + OL)
def cresci(a):                                                              # fattore di crescita lineare, D(1) = 1
    f = lambda a: (lambda x: 2.5 * OM * E(a) * np.trapezoid(1 / (x * E(x))**3, x))(np.linspace(1e-5, a, 4000))
    return f(a) / f(1.0)
def T_EH(k):                                                                # funzione di trasferimento senza oscillazioni (Eisenstein e Hu 1998), k in h/Mpc
    om, ob, th = OM * H * H, OB * H * H, TCMB / 2.7
    s = 44.5 * np.log(9.83 / om) / np.sqrt(1 + 10 * ob**0.75); al = 1 - 0.328 * np.log(431 * om) * ob / om + 0.38 * np.log(22.3 * om) * (ob / om)**2
    g = OM * H * (al + (1 - al) / (1 + (0.43 * k * H * s)**4)); q = k * th * th / np.maximum(g, 1e-9)
    l, c = np.log(2 * np.e + 1.8 * q), 14.2 + 731 / (1 + 62.5 * q); return l / (l + c * q * q)
def pk_norm():
    k = np.geomspace(1e-4, 1e2, 6000); w = 3 * (np.sin(8 * k) - 8 * k * np.cos(8 * k)) / (8 * k)**3; p = k**NS * T_EH(k)**2
    return S8**2 / np.trapezoid(p * w * w * k**3 / (2 * np.pi**2), np.log(k))

# ---------------------------------------------------------------- le condizioni iniziali
kf = 2 * np.pi / L; k1 = (np.fft.fftfreq(N) * N * kf).astype(np.float32); k3 = (np.arange(N // 2 + 1) * kf).astype(np.float32)
KX, KY, KZ = k1[:, None, None], k1[None, :, None], k3[None, None, :]; K2 = KX**2 + KY**2 + KZ**2; K2[0, 0, 0] = 1
wn = rng.standard_normal((N, N, N), dtype=np.float32); dk = rfft(wn); del wn
k = np.sqrt(K2); dk *= np.sqrt(pk_norm() * k**NS * T_EH(k)**2 * (N / L)**3).astype(np.float32); dk[0, 0, 0] = 0; del k
lin = irfft(dk * np.exp(-0.5 * K2 * 1.2**2), N).astype(np.float32)          # la densità di partenza, lisciata: dirà quali picchi si accendono per primi
say('campo iniziale: sigma', float(lin.std()))
psi = [irfft(1j * KK * dk / K2, N).astype(np.float32) for KK in (KX, KY, KZ)]
sec = np.zeros((N, N, N), np.float32); D = lambda A, B: irfft(-A * B * (-dk) / K2, N).astype(np.float32)      # derivate seconde del potenziale (phi = -d/k²)
fxx, fyy, fzz = D(KX, KX), D(KY, KY), D(KZ, KZ); sec += fxx * fyy + fxx * fzz + fyy * fzz; del fxx, fyy, fzz
for a, b in ((KX, KY), (KX, KZ), (KY, KZ)): t = D(a, b); sec -= t * t
sk = rfft(sec); sk[0, 0, 0] = 0; del sec; psi2 = [irfft(-1j * KK * sk / K2, N).astype(np.float32) for KK in (KX, KY, KZ)]; del sk, dk
Da = cresci(A0); f1 = (OM / A0**3 / E(A0)**2)**0.55; f2 = 2 * (OM / A0**3 / E(A0)**2)**(6 / 11); D2 = -3 / 7 * Da * Da
g = ((np.arange(N, dtype=np.float32) + 0.5) * L / N); Q = np.stack(np.meshgrid(g, g, g, indexing='ij'), -1).reshape(-1, 3)
P = np.empty_like(Q); V = np.empty_like(Q)
for i in range(3):
    a, b = psi[i].ravel() * Da, psi2[i].ravel() * D2; P[:, i] = Q[:, i] + a + b; V[:, i] = (a * f1 + b * f2) * A0 * A0 * E(A0)      # V = a² dx/dt, in unità di H0
del psi, psi2, Q; np.mod(P, L, out=P); lin = lin.ravel(); say('partenza pronta: spostamento medio', float(np.abs(V).mean()))

# ---------------------------------------------------------------- la gravità sulla griglia
import ctypes, subprocess, tempfile, os
C = r'''
#include <math.h>
#include <string.h>
#include <stdlib.h>
#include <omp.h>
// deposito e lettura «nuvola nella cella» (CIC). Il deposito si divide in fette, una per processore, con una griglia ciascuno
void deposita(const float* p, long n, float* g, int m, float L){ long M=(long)m*m*m; int T=omp_get_max_threads(); float** G=malloc(T*sizeof(float*));
  #pragma omp parallel
  { int t=omp_get_thread_num(); float* h=G[t]=calloc(M,4); float s=m/L;
    #pragma omp for schedule(static)
    for(long q=0;q<n;q++){ float x=p[3*q]*s-0.5f+m,y=p[3*q+1]*s-0.5f+m,z=p[3*q+2]*s-0.5f+m; int i=(int)x,j=(int)y,k=(int)z; float a=x-i,b=y-j,c=z-k; i%=m;j%=m;k%=m; int i1=(i+1)%m,j1=(j+1)%m,k1=(k+1)%m;
      long A=(long)i*m*m,B=(long)i1*m*m,J=(long)j*m,J1=(long)j1*m; float a0=1-a,b0=1-b,c0=1-c;
      h[A+J+k]+=a0*b0*c0; h[A+J+k1]+=a0*b0*c; h[A+J1+k]+=a0*b*c0; h[A+J1+k1]+=a0*b*c; h[B+J+k]+=a*b0*c0; h[B+J+k1]+=a*b0*c; h[B+J1+k]+=a*b*c0; h[B+J1+k1]+=a*b*c; }
    #pragma omp for schedule(static)
    for(long i=0;i<M;i++){ float v=0; for(int u=0;u<T;u++) v+=G[u][i]; g[i]=v; }
  } for(int t=0;t<T;t++) free(G[t]); free(G); }
void leggi(const float* p, long n, const float* g, int m, float L, float* o, int passo){ float s=m/L;
  #pragma omp parallel for schedule(static)
  for(long q=0;q<n;q++){ float x=p[3*q]*s-0.5f+m,y=p[3*q+1]*s-0.5f+m,z=p[3*q+2]*s-0.5f+m; int i=(int)x,j=(int)y,k=(int)z; float a=x-i,b=y-j,c=z-k; i%=m;j%=m;k%=m; int i1=(i+1)%m,j1=(j+1)%m,k1=(k+1)%m;
    long A=(long)i*m*m,B=(long)i1*m*m,J=(long)j*m,J1=(long)j1*m; float a0=1-a,b0=1-b,c0=1-c;
    o[passo*q]=a0*(b0*(c0*g[A+J+k]+c*g[A+J+k1])+b*(c0*g[A+J1+k]+c*g[A+J1+k1]))+a*(b0*(c0*g[B+J+k]+c*g[B+J+k1])+b*(c0*g[B+J1+k]+c*g[B+J1+k1])); } }
'''
d = tempfile.mkdtemp(); open(d + '/c.c', 'w').write(C); subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', d + '/c.c', '-o', d + '/c.so', '-lm']); lib = ctypes.CDLL(d + '/c.so')
fp = ctypes.POINTER(ctypes.c_float); ptr = lambda x: x.ctypes.data_as(fp); n = ctypes.c_long(N**3); LL = ctypes.c_float(L)
def deposita(p, m): g = np.empty((m, m, m), np.float32); lib.deposita(ptr(p), ctypes.c_long(len(p)), ptr(g), m, LL); return g
def leggi(p, g): o = np.empty(len(p), np.float32); lib.leggi(ptr(p), ctypes.c_long(len(p)), ptr(np.ascontiguousarray(g, np.float32)), g.shape[0], LL, ptr(o), 1); return o
M = 2 * N if N <= 256 else N; q1 = (np.fft.fftfreq(M) * M * kf).astype(np.float32); q3 = (np.arange(M // 2 + 1) * kf).astype(np.float32); QX, QY, QZ = q1[:, None, None], q1[None, :, None], q3[None, None, :]
def green():                                                                 # -1/k², con la finestra del CIC tolta due volte e un taglio dolce alla scala della griglia
    q2 = QX**2 + QY**2 + QZ**2; q2[0, 0, 0] = 1; hc = L / M / 2; s = np.sinc(QX * hc / np.pi) * np.sinc(QY * hc / np.pi) * np.sinc(QZ * hc / np.pi); G = -np.exp(-q2 * (0.9 * L / M)**2) / q2 / s**4; G[0, 0, 0] = 0; return G.astype(np.float32)
GR = green(); acc = np.empty_like(P)
def forza(a):                                                                # accelerazione in unità di H0²: -(3/2) OM/a grad(∇⁻² delta)
    d = deposita(P, M); d *= (M**3 / N**3); d -= 1; f = rfft(d); del d; f *= GR * np.float32(1.5 * OM / a)
    for i, KK in enumerate((QX, QY, QZ)): acc[:, i] = -leggi(P, irfft(1j * KK * f, M))
A = np.concatenate([np.geomspace(A0, 0.12, 22)[:-1], np.linspace(0.12, 1.0, 62)]); A = np.unique(np.concatenate([A, ISTANTI])); A = A[np.concatenate([[True], np.diff(A) > 1e-4])]
kick = lambda a, b: (lambda x: np.trapezoid(1 / (x * E(x)), x))(np.linspace(a, b, 64)); drift = lambda a, b: (lambda x: np.trapezoid(1 / (x**3 * E(x)), x))(np.linspace(a, b, 64))
# scelta dei punti: serve la fine della simulazione, quindi si salvano tutte le particelle negli istanti voluti
salva = {}; forza(A[0]); salva[0] = P.copy(); say('passi:', len(A) - 1, 'griglia', M)
for i in range(len(A) - 1):
    a, b = A[i], A[i + 1]; m = 0.5 * (a + b)
    V += acc * np.float32(kick(a, m)); P += V * np.float32(drift(a, b)); np.mod(P, L, out=P); forza(b); V += acc * np.float32(kick(m, b))
    for j, s in enumerate(ISTANTI):
        if abs(b - s) < 1e-6: salva[j] = P.copy(); d = deposita(P, N) - 1; say(f'a = {b:.3f}  sigma(cella) = {d.std():.2f}  massimo {d.max():.0f}')
np.savez(OUT + '.npz', lin=lin, L=L, N=N, **{f's{j}': v for j, v in salva.items()}); say('fine della simulazione')
