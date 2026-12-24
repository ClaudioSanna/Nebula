#!/usr/bin/env python3
"""Costruisce kosmico/assets/univ/rete.bin: la rete cosmica che cresce, dal quasi uniforme di 50 milioni di anni dopo il Big Bang fino a oggi.

È una simulazione vera, fatta per Kosmico: N³ particelle di materia in un cubo che si ripete ai bordi, mosse soltanto dalla gravità mentre lo spazio si espande.
- Partenza (z = 49): campo gaussiano con lo spettro della materia oscura fredda (Eisenstein e Hu 1998, senza oscillazioni), approssimazione di Lagrange al secondo ordine (2LPT).
- Gravità: particelle su griglia (PM), potenziale con la trasformata di Fourier, passi «kick-drift-kick» uguali in scala del tempo cosmico.
- Cosmologia: Planck 2018 (H0 67,7; materia 0,311; energia oscura costante; sigma8 0,81; ns 0,965).
Dalle particelle se ne scelgono poche decine di migliaia: la trama (a caso, un po' più fitte dove la materia si addensa) e le galassie (sui picchi di densità, distanziate fra loro).
Quando si accende ogni galassia NON lo dice la simulazione, che le prime stelle non può vederle: si mettono in fila i picchi, dal più denso, e si segue la storia della formazione
delle stelle misurata dai telescopi (Madau e Dickinson 2014). Nell'app è dichiarato.

Uso: python3 build_rete.py uscita.bin [N] [lato in Mpc/h]      (serve numpy e scipy; con N = 256 circa 10 minuti su quattro processori)

Formato (little endian): «RETE», versione u8, numero di istanti u8, riservato u16, punti della trama u32, galassie u32, lato in Mpc f32; per ogni istante a f32 e scala degli spostamenti f32;
poi posizioni finali u16×3 per tutti i punti (prima la trama, poi le galassie); poi, dall'ultimo istante all'indietro, gli spostamenti i8×3; infine per ogni galassia: fattore di scala a cui
si accende u8 (a×255), luce u8, tipo u8 (0 spirale … 255 ellittica), seme u8.
"""
import sys, struct, time
import numpy as np
from scipy import fft as sf

T0 = time.time(); say = lambda *a: print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)
OUT = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 256; L = float(sys.argv[3]) if len(sys.argv) > 3 else 110.0
OM, OL, H, S8, NS, OB, TCMB = 0.311, 0.689, 0.677, 0.81, 0.965, 0.049, 2.7255
W = 4; rng = np.random.default_rng(1927)                                    # 1927: l'anno in cui Lemaître pubblicò l'espansione
A0, ISTANTI = 1 / 50, [0.02, 0.06, 0.11, 0.17, 0.25, 0.34, 0.45, 0.6, 0.78, 1.0]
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
