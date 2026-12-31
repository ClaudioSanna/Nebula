#!/usr/bin/env python3
"""Dove la voce sale davvero molto in alto. Chi trascrive non se ne accorge: le parole ci sono tutte, ma la nota schizza su per un decimo di secondo e sembra una stecca.
Si guarda la nota della voce ogni centesimo di secondo; una salita conta solo se sotto la nota non c'è la sua metà (se c'è, è un errore di misura: la voce è un'ottava sotto).

Uso:  python3 tools/kosmico/voce/squilli.py file.mp3 [file2.mp3 …] [--muto]
Una riga per ogni file con salite oltre i 270 Hz (dove, per quanto, fino a che nota) e in fondo il conto al minuto; --muto scrive solo il conto.
Per regolarsi: 140 schede dell'app (66 minuti), che sono il riferimento della voce, hanno 0,57 salite al minuto oltre i 270 Hz e 0,24 oltre i 300.
Una ripresa che ne ha molte di più, o due in un secondo dentro la stessa frase, va riascoltata lì (`riascolta.mjs`) e confrontata con l'altra ripresa.
Nel documentario «Come è nato l'universo» una ripresa saliva a 340 e a 380 Hz su «l'ottava… la quinta»: si è preso il paragrafo dall'altra.
Serve numpy e praat-parselmouth (pip)."""
import sys, os, numpy as np, parselmouth
def salite(p, soglia=215):
    s = parselmouth.Sound(p); sr = s.sampling_frequency; x = s.values[0]; pt = s.to_pitch(time_step=0.01, pitch_floor=60, pitch_ceiling=520); F = pt.selected_array['frequency']; t = pt.xs(); out = []; i = 0
    while i < len(F):
        if F[i] > soglia:
            j = i
            while j < len(F) and F[j] > soglia: j += 1
            if j - i >= 5:
                vere = 0
                for c in range(i, j, 2):                                 # ogni 20 ms: la metà della nota c'è o no?
                    w = int(0.08 * sr); a = max(0, int(t[c] * sr) - w // 2); y = x[a:a + w]
                    if len(y) < w: continue
                    S = np.abs(np.fft.rfft(y * np.hanning(w), n=8 * w)); fr = np.fft.rfftfreq(8 * w, 1 / sr); f = F[c]
                    liv = lambda q: S[(fr > q * 0.92) & (fr < q * 1.08)].max()
                    if 20 * np.log10(liv(f / 2) / liv(f) + 1e-9) < -28 and 20 * np.log10(liv(f / 3) / liv(f) + 1e-9) < -28: vere += 1
                if vere * 2 >= (j - i + 1) // 2: out.append((float(t[i]), float(t[j - 1]), float(np.max(F[i:j])), float(np.median(F[i:j]))))
            i = j
        else: i += 1
    v = F[F > 0]; return out, s.get_total_duration(), float(np.median(v)) if len(v) else 0
FILE = [q for q in sys.argv[1:] if q.endswith('.mp3')]
if not FILE: print('nessun file .mp3 fra gli argomenti. Uso: python3 tools/kosmico/voce/squilli.py file.mp3 [file2.mp3 …] [--muto]'); sys.exit(2)
tot = 0; n = 0; dur = 0
for p in FILE:
    o, d, med = salite(p); dur += d; alte = [a for a in o if a[2] >= 270]; tot += len(alte); n += len(o)
    if alte and '--muto' not in sys.argv: print(f"{os.path.basename(os.path.dirname(p))}/{os.path.basename(p)[:-4]:12} {d:5.1f} s  " + ' · '.join('%.2f s per %.0f ms fino a %.0f Hz' % (a[0], 1000 * (a[1] - a[0]) + 10, a[2]) for a in alte))
print(f"in tutto {len(FILE)} file, {dur / 60:.1f} minuti: {n} salite vere oltre 215 Hz ({n / (dur / 60):.1f} al minuto), di cui {tot} oltre 270 Hz ({tot / (dur / 60):.2f} al minuto)")
