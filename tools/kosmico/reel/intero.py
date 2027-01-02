#!/usr/bin/env python3
"""Il documentario intero: i capitoli già montati («gira.cjs monta») diventano un film solo.

  python3 intero.py suono       <elenco.json> <uscita.wav>
  python3 intero.py unisci      <elenco.json> <suono.wav> <uscita.mp4> [--alto 1440] [--crf 20] [--tetto 20] [--preset medium] [--da s] [--fino s] [--fili n]
  python3 intero.py confronta   <elenco.json> <pezzo.mp4> [--da s]
  python3 intero.py sottotitoli <elenco.json> <uscita.srt>
  python3 intero.py dividi      <film.mp4> <cartella> [--mega 31]

L'elenco, nell'ordine del film:
  [{"video": "/…/origini-1.mp4", "mix": "/…/lavoro/origini-1/mix.wav32", "srt": "/…/origini-1.srt", "toppa": {"video": "/…/rigirato.mp4", "dove": [[763, 793], …]}}, …]
Basta "video": "mix" e "srt", se mancano, si cercano accanto al video come li lascia «monta». "toppa" serve quando solo alcuni
fotogrammi di un capitolo sono stati rigirati: in quelli (compresi i due estremi) l'immagine si prende dall'altro file.

suono        i missaggi uno dopo l'altro, lunghi esattamente quanto le immagini, e li confronta con il suono già dentro ai video.
unisci       una sola compressione per tutto il film. --tetto è il massimo di megabit al secondo (0 = nessuno); --da e --fino ne fanno un pezzo, per provare.
confronta    ogni fotogramma del pezzo unito contro quello che dovrebbe essere, e contro i due vicini: nessuno deve somigliare di più a un vicino.
sottotitoli  un file solo, con i tempi del film intero, scritto come lo leggono tutti i programmi (UTF-8 con intestazione, a capo di Windows).
dividi       il film in pezzi piccoli, con peso e impronta di ognuno: è così che entra nella pagina privata da cui si scarica."""
import hashlib, json, os, re, subprocess, sys

FPS, A = 30, sys.argv
SUONO = 'aresample=192000,alimiter=limit=0.80:attack=4:release=80:level=false,aresample=48000'  # lo stesso limitatore di «monta»


def arg(n, d):
    return type(d)(A[A.index('--' + n) + 1]) if '--' + n in A else d


def elenco(f):
    E = json.load(open(f, encoding='utf-8'))
    for e in E:
        d, n = os.path.split(e['video']); n = n[:-4]
        e.setdefault('mix', f'{d}/lavoro/{n}/mix.wav32'); e.setdefault('srt', f'{d}/{n}.srt'); e['n'] = foto(e['video'])
    return E


def foto(v):
    return int(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', v]).decode().strip().strip(','))


def suono(E, uscita):
    import numpy as np
    def pcm(x): return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', *x, '-f', 'f32le', '-ar', '48000', '-ac', '2', '-']), dtype='<f4').reshape(-1, 2)
    L, t = [], 0
    for e in E:
        n = e['n'] * 48000 // FPS
        a = pcm(['-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', e['mix'], '-af', SUONO]); b = pcm(['-i', e['video'], '-map', '0:a'])
        m = min(len(a), len(b), n); x, y = a[:m].mean(1), b[:m].mean(1)
        r = float((x * y).sum() / np.sqrt((x * x).sum() * (y * y).sum())); d = 20 * np.log10(np.sqrt(((x - y) ** 2).mean()) / np.sqrt((x * x).mean()))
        c = np.zeros((n, 2), '<f4'); c[:min(n, len(a))] = a[:n]; L.append(c)
        print(f"{os.path.basename(e['video'])}: {e['n']} fotogrammi, da {t / 48000:.3f} s; uguale al suono del video: {r:.5f} (differenza {d:.1f} dB); primo {abs(c[:480]).max():.4f}, ultimo {abs(c[-480:]).max():.4f}")
        assert r > 0.995, 'il missaggio non è quello del video'
        t += n
    T = np.concatenate(L)
    w = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', uscita], stdin=subprocess.PIPE)
    w.communicate(T.tobytes()); print(f'in tutto {len(T) / 48000:.3f} s, picco {float(abs(T).max()):.3f}')


def unisci(E, wav, uscita):
    alto, da, fino, tetto = arg('alto', 1440), round(arg('da', 0.0) * FPS), arg('fino', 0.0), arg('tetto', 20)
    I, F, N, t, tutto = [], [], [], 0, sum(e['n'] for e in E)
    for e in E:
        a, b = max(0, da - t), min(e['n'], (round(fino * FPS) if fino else 10 ** 9) - t); t += e['n']
        if b <= a: continue
        def entra(f):
            I.extend(['-ss', f'{max(0, a - 0.5) / FPS:.5f}', '-t', f'{(b - a) / FPS:.5f}', '-i', f]); return sum(x == '-i' for x in I) - 1
        k = entra(e['video']); nome = f'a{k}'; F.append(f'[{k}:v]setpts=PTS-STARTPTS,setsar=1[a{k}]')
        if 'toppa' in e:
            d = entra(e['toppa']['video']); dove = '+'.join(f'between(n+{a},{x},{y})' for x, y in e['toppa']['dove'])
            F.append(f'[{d}:v]setpts=PTS-STARTPTS,setsar=1[a{d}]'); F.append(f"[a{k}][a{d}]overlay=enable='{dove}',format=yuv420p[b{k}]"); nome = f'b{k}'
        N.append(nome)
    tot = (min(t, round(fino * FPS)) if fino else t) - da; k = sum(x == '-i' for x in I)
    F.append(''.join(f'[{n}]' for n in N) + f'concat=n={len(N)}:v=1:a=0[v]')
    F.append(f'[v]scale=-2:{alto}:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p[o]' if alto != 1080 else '[v]null[o]')
    c = ['nice', '-n', '10', 'ffmpeg', '-v', 'error', '-stats', '-y', *I, '-ss', f'{da / FPS:.5f}', '-t', f'{tot / FPS:.5f}', '-i', wav,
         '-filter_complex', ';'.join(F), '-map', '[o]', '-map', f'{k}:a', '-frames:v', str(tot),
         '-c:v', 'libx264', '-preset', arg('preset', 'medium'), '-crf', str(arg('crf', 20.0)), *(['-maxrate', f'{tetto}M', '-bufsize', f'{2 * tetto}M'] if tetto else []),
         '-profile:v', 'high', '-aq-mode', '3', '-g', str(2 * FPS), '-bf', '2', '-threads', str(arg('fili', 0)),
         '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', uscita]
    print(f'{tot} fotogrammi, {tot / FPS:.2f} s, {len(N)} capitoli', flush=True); r = subprocess.run(c, stderr=subprocess.PIPE)
    print(r.stderr.decode().replace('\r', '\n').strip().split('\n')[-1][:300]); assert r.returncode == 0 and foto(uscita) == tot
    p = os.path.getsize(uscita); print(f'{p / 1e6:.1f} MB, {p * 8 / (tot / FPS) / 1e6:.1f} megabit al secondo; a questo passo il film intero peserebbe {p / tot * tutto / 1e9:.2f} GB')


def confronta(E, pezzo):
    import numpy as np
    da = round(arg('da', 0.0) * FPS); w, h, blocco = 480, 270, 600
    def leggi(v, a, n):
        b = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', f'{max(0, a - 0.5) / FPS:.5f}', '-i', v, '-frames:v', str(n), '-vf', f'scale={w}:{h}:flags=area,format=gray', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'])
        return np.frombuffer(b, np.uint8).reshape(-1, h, w).astype(np.float32)
    Q, t, tot, toppe = [], 0, foto(pezzo), 0
    for c, e in enumerate(E, 1):
        a, b = max(0, da - t), min(e['n'], da + tot - t)
        for i in range(a, b, blocco):  # a blocchi, perché il film intero non entra in memoria
            n = min(blocco, b - i); P, V = leggi(pezzo, t + i - da, n), leggi(e['video'], i, n); assert len(P) == len(V) == n, (c, i, len(P), len(V), n)
            T = leggi(e['toppa']['video'], i, n) if 'toppa' in e and any(x < i + n and y >= i for x, y in e['toppa']['dove']) else None
            for j in range(n):
                dentro = T is not None and any(x <= i + j <= y for x, y in e['toppa']['dove']); toppe += dentro; R = T if dentro else V
                g = float(np.abs(P[j] - R[j]).mean()); vicini = [float(np.abs(P[j] - R[z]).mean()) for z in (j - 1, j + 1) if 0 <= z < n]
                Q.append((g, c, i + j, min(vicini) if vicini else 99))
        t += e['n']
    Q.sort(reverse=True); print(f'{len(Q)} fotogrammi ({toppe} presi dai file rigirati), differenza media {sum(q[0] for q in Q) / len(Q):.3f} livelli su 255')
    print('i più diversi (differenza, capitolo, fotogramma del capitolo, contro il vicino):', [tuple(round(x, 2) for x in q) for q in Q[:4]])
    male = [q for q in Q if q[3] < q[0] - 0.02]; print(f'fotogrammi più simili a un vicino che al proprio: {len(male)}', male[:6]); return not male


def sottotitoli(E, uscita):
    def s(x): h, m, r = x.split(':'); return int(h) * 3600 + int(m) * 60 + float(r.replace(',', '.'))
    def f(t): ms = round(t * 1000); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'
    V, t = [], 0
    for e in E:
        for b in re.split(r'\n\s*\n', open(e['srt'], encoding='utf-8-sig').read().replace('\r', '').strip()):
            r = b.split('\n'); a, z = map(s, r[1].split(' --> ')); V.append([t + a, t + min(z, e['n'] / FPS), r[2:]])
        t += e['n'] / FPS
    for i in range(len(V) - 1): V[i][1] = min(V[i][1], V[i + 1][0] - 0.04)  # almeno quattro centesimi fra uno e l'altro: YouTube non li vuole sovrapposti
    assert all(z - a > 0.3 for a, z, _ in V), [v for v in V if v[1] - v[0] <= 0.3]
    assert all(1 <= len(T) <= 2 and max(map(len, T)) <= 42 for *_, T in V), [v for v in V if len(v[2]) > 2 or max(map(len, v[2])) > 42]
    open(uscita, 'w', encoding='utf-8-sig', newline='').write('\r\n\r\n'.join(f'{i}\r\n{f(a)} --> {f(z)}\r\n' + '\r\n'.join(T) for i, (a, z, T) in enumerate(V, 1)) + '\r\n')
    print(f'{len(V)} sottotitoli, da {f(V[0][0])} a {f(V[-1][1])}, film lungo {f(t)}')


def dividi(film, cartella):
    os.makedirs(cartella + '/film', exist_ok=True); N, pezzi, tutto = arg('mega', 31) * 1024 * 1024, [], hashlib.sha256()
    with open(film, 'rb') as h:
        while b := h.read(N):
            n = f'film/{len(pezzi) + 1:02d}.bin'; open(f'{cartella}/{n}', 'wb').write(b); tutto.update(b); pezzi.append([n, len(b), hashlib.sha256(b).hexdigest()])
    peso = os.path.getsize(film); assert sum(p[1] for p in pezzi) == peso
    json.dump({'peso': peso, 'impronta': tutto.hexdigest(), 'pezzi': pezzi}, open(cartella + '/film.json', 'w')); print(f'{len(pezzi)} pezzi, {peso} byte')


if __name__ == '__main__':
    if len(A) < 4: sys.exit(__doc__)
    if A[1] == 'dividi': dividi(A[2], A[3])
    else:
        E = elenco(A[2])
        if A[1] == 'suono': suono(E, A[3])
        elif A[1] == 'unisci': unisci(E, A[3], A[4])
        elif A[1] == 'confronta': sys.exit(0 if confronta(E, A[3]) else 1)
        elif A[1] == 'sottotitoli': sottotitoli(E, A[3])
        else: sys.exit(__doc__)
