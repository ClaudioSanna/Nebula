#!/usr/bin/env python3
"""Il documentario intero: i capitoli già montati («gira.cjs monta») diventano un film solo.

  python3 intero.py suono       <elenco.json> <uscita.wav>
  python3 intero.py comprimi    <elenco.json> <cartella> [--solo 1,2] [--alto 1440] [--crf 20] [--preset fast] [--tetto 20] [--fili n]
  python3 intero.py cuci        <elenco.json> <cartella> <suono.wav> <uscita.mp4>
  python3 intero.py confronta   <elenco.json> <pezzo.mp4> [--da s]
  python3 intero.py sottotitoli <elenco.json> <uscita.srt>
  python3 intero.py pezzi       <film.mp4> <cartella> [--mega 31]

L'elenco, nell'ordine del film:
  [{"video": "/…/origini-1.mp4", "mix": "/…/lavoro/origini-1/mix.wav32", "srt": "/…/origini-1.srt", "toppa": {"video": "/…/rigirato.mp4", "dove": [[763, 793], …]}}, …]
Basta "video": "mix" e "srt", se mancano, si cercano accanto al video come li lascia «monta». "toppa" serve quando solo alcuni
fotogrammi di un capitolo sono stati rigirati: in quelli (compresi i due estremi) l'immagine si prende dall'altro file.

suono        i missaggi uno dopo l'altro, lunghi esattamente quanto le immagini, e li confronta con il suono già dentro ai video.
comprimi     ogni capitolo in un tratto a sé, «tratto-N.mp4», solo immagini: HEVC a 10 bit, come gli altri film per YouTube (nei cieli scuri fa
             meno gradini). I tratti già fatti si saltano, così i capitoli finiti si comprimono mentre gli altri si stanno ancora girando.
             --tetto è il massimo di megabit al secondo. Un capitolo può avere la sua qualità («crf» nell'elenco): le scene scure e lente pesano
             poco, e si possono comprimere meno. Senza «sao», il filtro che liscia i contorni: spegneva un poco le stelle più piccole.
cuci         i tratti uno dopo l'altro, senza ricomprimerli, e tutto il suono in una volta sola.
confronta    ogni fotogramma (di un tratto, con --da, o del film) contro quello che dovrebbe essere, e contro i due vicini: nessuno deve somigliare di più a un vicino.
sottotitoli  un file solo, con i tempi del film intero, scritto come lo leggono tutti i programmi (UTF-8 con intestazione, a capo di Windows).
pezzi        il film in filmati di pochi secondi, sotto i 32 MB, che si aprono anche da soli. Tolta a ognuno la sua intestazione e rimessa davanti
             quella del film («testa.json»), in fila ridanno il film preciso, byte per byte: è così che entra nella pagina privata da cui si scarica."""
import base64, hashlib, json, os, re, struct, subprocess, sys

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


def comprimi(E, cartella):
    alto, tetto, solo = arg('alto', 1440), arg('tetto', 20), [int(x) for x in arg('solo', '').split(',') if x]
    os.makedirs(cartella, exist_ok=True)
    for c, e in enumerate(E, 1):
        u = f'{cartella}/tratto-{c}.mp4'
        if solo and c not in solo: continue
        if os.path.exists(u): print(f'tratto {c}: c\'è già', flush=True); continue
        I, F, k = ['-i', e['video']], '[0:v]setsar=1[a]', 'a'
        if 'toppa' in e:
            I += ['-i', e['toppa']['video']]; dove = '+'.join(f'between(n,{x},{y})' for x, y in e['toppa']['dove'])
            F += f";[1:v]setsar=1[t];[a][t]overlay=enable='{dove}',format=yuv420p[b]"; k = 'b'
        F += f'; [{k}]' + (f'scale=-2:{alto}:flags=lanczos+accurate_rnd+full_chroma_int,' if alto != 1080 else '') + 'format=yuv420p10le[o]'
        x = f'log-level=error:info=0:aq-mode=3:no-sao=1:deblock=-1,-1:keyint={4 * FPS}:open-gop=0:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited:vbv-maxrate={tetto}000:vbv-bufsize={2 * tetto}000' + (f":pools={arg('fili', 0)}" if arg('fili', 0) else '')
        r = subprocess.run(['nice', '-n', str(arg('calma', 10)), 'ffmpeg', '-v', 'error', '-y', *I, '-filter_complex', F, '-map', '[o]', '-frames:v', str(e['n']), '-c:v', 'libx265', '-preset', arg('preset', 'fast'), '-crf', str(e.get('crf', arg('crf', 20.0))), '-tag:v', 'hvc1', '-x265-params', x,
                            '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-video_track_timescale', '15360', u + '.parte.mp4'])
        assert r.returncode == 0 and foto(u + '.parte.mp4') == e['n'], (c, foto(u + '.parte.mp4'), e['n'])
        os.rename(u + '.parte.mp4', u); p = os.path.getsize(u); print(f"tratto {c}: {e['n']} fotogrammi, {p / 1e6:.1f} MB, {p * 8 / (e['n'] / FPS) / 1e6:.1f} megabit al secondo", flush=True)


def cuci(E, cartella, wav, uscita):
    T, tot = [f'{cartella}/tratto-{c}.mp4' for c in range(1, len(E) + 1)], sum(e['n'] for e in E); assert [foto(t) for t in T] == [e['n'] for e in E]
    teste = {subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_data_hash', 'sha256', '-show_entries', 'stream=extradata_hash,width,height,pix_fmt,time_base', '-of', 'csv=p=0', t]).decode().strip() for t in T}
    assert len(teste) == 1, ('i tratti non sono compressi allo stesso modo', teste); open(cartella + '/tratti.txt', 'w').write(''.join(f"file '{os.path.abspath(t)}'\n" for t in T))
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', cartella + '/tratti.txt', '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-tag:v', 'hvc1', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', uscita])
    assert r.returncode == 0 and foto(uscita) == tot
    P = sorted(round(float(x.strip().strip(',')) * FPS, 3) for x in subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', uscita]).decode().split())
    male = [i for i, x in enumerate(P) if abs(x - i) > 0.02]; assert not male, ('fotogrammi fuori posto', male[:5])
    p = os.path.getsize(uscita); print(f'{tot} fotogrammi, tutti al loro posto; {tot / FPS:.2f} s, {p / 1e6:.1f} MB, {p * 8 / (tot / FPS) / 1e6:.1f} megabit al secondo')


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


# dove non si va a capo: dopo un articolo, una preposizione, un ausiliare; fra due parole che si dicono insieme
DEBOLI = set("il lo la i gli le l un uno una di a da in con su per tra fra del dello della dei degli delle dell al allo alla ai agli alle all dal dallo dalla dai dagli dalle dall nel nello nella nei negli nelle nell sul sullo sulla sui sugli sulle sull e o ma che se come non si ci mi ti vi ne è ha hanno sono era sarebbe più molto poco nostro nostra nostre questa questo quella quello ogni proprio quasi mai prima ben potrebbe doveva potremo chi dove quando cui".split())
BUONE = set("e o ma che di del dello della dei degli delle da dal dallo dalla dai dagli dalle in nel nello nella nei negli nelle con per come dove quando se sono è ha hanno non a al allo alla ai agli alle fra tra su sul sulla sui sulle fino si".split())
INSIEME = {('Hermann', 'Bondi'), ("dell'energia", 'oscura'), ('prete', 'belga'), ('crescita', 'furiosa'), ('mai', 'fermata'), ('visto', 'giusto'), ('così', 'uguale'), ('ventina', 'di'), ('prossimi', 'anni'), ("l'universo", 'di'), ('film', "dell'orrore"), ("un'altra", 'bolla'), ('andate', 'così')}


def a_capo(righe):
    """una riga sola finché ci sta; altrimenti il punto migliore per andare a capo, e si cambia solo se ne vale la pena"""
    t, M = ' '.join(righe), None; P = t.split(' ')
    if len(t) <= 42: return [t]
    for i in range(1, len(P)):
        a, b, u, p = ' '.join(P[:i]), ' '.join(P[i:]), P[i - 1], P[i]; c = abs(len(a) - len(b)) * 0.6 + max(0, max(len(a), len(b)) - 42) * 12 - 12 * ([a, b] == righe)
        if re.sub(r'\W', '', u.lower()) in DEBOLI: c += 26
        c -= 16 if re.search(r'[,;:.»]$', u) else 10 if re.sub(r"[^\w']", '', p.lower()) in BUONE or re.match(r"(dell|nell|all|dall|sull|c|d)'", p) else 0
        if (u.strip(','), p.strip(',.')) in INSIEME: c += 40
        if M is None or c < M[0]: M = (c, [a, b])
    return M[1]


def sottotitoli(E, uscita):
    def s(x): h, m, r = x.split(':'); return int(h) * 3600 + int(m) * 60 + float(r.replace(',', '.'))
    def f(t): ms = round(t * 1000); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'
    V, t = [], 0
    for e in E:
        for b in re.split(r'\n\s*\n', open(e['srt'], encoding='utf-8-sig').read().replace('\r', '').strip()):
            r = b.split('\n'); a, z = map(s, r[1].split(' --> ')); V.append([t + a, t + min(z, e['n'] / FPS), a_capo(r[2:])])
        t += e['n'] / FPS
    for i in range(len(V) - 1): V[i][1] = min(V[i][1], V[i + 1][0] - 0.04)  # almeno quattro centesimi fra uno e l'altro: YouTube non li vuole sovrapposti
    assert all(z - a > 0.3 for a, z, _ in V), [v for v in V if v[1] - v[0] <= 0.3]
    assert all(1 <= len(T) <= 2 and max(map(len, T)) <= 44 for *_, T in V), [v for v in V if len(v[2]) > 2 or max(map(len, v[2])) > 44]
    open(uscita, 'w', encoding='utf-8-sig', newline='').write('\r\n\r\n'.join(f'{i}\r\n{f(a)} --> {f(z)}\r\n' + '\r\n'.join(T) for i, (a, z, T) in enumerate(V, 1)) + '\r\n')
    print(f'{len(V)} sottotitoli, da {f(V[0][0])} a {f(V[-1][1])}, film lungo {f(t)}')


def atomi(b, a, z):
    """gli atomi di un MP4 fra a e z: {tipo: [(inizio del contenuto, fine)]}"""
    R = {}
    while a < z:
        n, t = struct.unpack('>I4s', b[a:a + 8]); h = 8
        if n == 1: n, h = struct.unpack('>Q', b[a + 8:a + 16])[0], 16
        R.setdefault(t.decode('latin1'), []).append((a + h, a + (n or z - a))); a += n or z - a
    return R


def tracce(m):
    """le tabelle di «moov», un campione per riga: dove sta, quanto pesa, quando si decodifica, di quanto si sposta, se è un fotogramma chiave"""
    R = []
    for a, z in atomi(m, 0, len(m))['trak']:
        t = atomi(m, a, z); me = atomi(m, *t['mdia'][0]); mi = atomi(m, *me['minf'][0]); st = atomi(m, *mi['stbl'][0])
        def num(k, f='I', salta=4): x, y = st[k][0]; x += salta; return struct.unpack(f">{(y - x) // struct.calcsize('>' + f)}{f}", m[x:y])
        q = num('stsz'); pesi = list(q[2:]) if not q[0] else [q[0]] * q[1]; dove = num('stco')[1:] if 'stco' in st else struct.unpack(f">{(st['co64'][0][1] - st['co64'][0][0] - 8) // 8}Q", m[st['co64'][0][0] + 8:st['co64'][0][1]])
        sc = num('stsc')[1:]; sc = [sc[i:i + 3] for i in range(0, len(sc), 3)]; O, i = [], 0
        for k, x in enumerate(sc):
            for c in range(x[0], sc[k + 1][0] if k + 1 < len(sc) else len(dove) + 1):
                o = dove[c - 1]
                for _ in range(x[1]): O.append(o); o += pesi[i]; i += 1
        assert i == len(pesi)
        q = num('stts')[1:]; D = [d for k in range(0, len(q), 2) for d in [q[k + 1]] * q[k]]; q = num('ctts', 'i')[1:] if 'ctts' in st else (); C = [d for k in range(0, len(q), 2) for d in [q[k + 1]] * q[k]] or [0] * i
        chiavi = set(num('stss')[1:]) if 'stss' in st else None; assert len(D) == len(C) == i
        x = me['mdhd'][0][0]; assert m[x] == 0; T = [0]
        for d in D: T.append(T[-1] + d)
        R.append({'video': m[me['hdlr'][0][0] + 8:me['hdlr'][0][0] + 12] == b'vide', 'passo': struct.unpack('>I', m[x + 12:x + 16])[0], 'dove': O, 'pesi': pesi, 'dura': D, 'quando': T, 'sposta': C, 'chiave': [chiavi is None or k + 1 in chiavi for k in range(i)],
                  'capo': {k: m[v[0][0]:v[0][1]] for k, v in [('tkhd', t['tkhd']), ('mdhd', me['mdhd']), ('hdlr', me['hdlr']), ('dinf', mi['dinf']), ('stsd', st['stsd']), *[(k, mi[k]) for k in ('vmhd', 'smhd') if k in mi]]}, 'inizio': struct.unpack('>i', m[(e := atomi(m, *t['edts'][0])['elst'][0][1]) - 8:e - 4])[0] if 'edts' in t else 0})
    return R


def scatola(t, *x): x = b''.join(x); return struct.pack('>I4s', len(x) + 8, t.encode()) + x


def moov(m, R, a, z, salta):
    """l'intestazione di un filmato fatto con i soli campioni che nel film stanno fra a e z; «salta»: dove comincia il suo contenuto"""
    def corre(L): r = []; [r.append([x, 1]) if not r or r[-1][0] != x else r[-1].__setitem__(1, r[-1][1] + 1) for x in L]; return r
    def metti(b, k, v): return b[:k] + struct.pack('>I', v) + b[k + 4:]
    mille = struct.unpack('>I', m[(h := atomi(m, 0, len(m))['mvhd'][0])[0] + 12:h[0] + 16])[0]; assert m[h[0]] == 0
    V = next(t for t in R if t['video']); k0 = next(i for i, o in enumerate(V['dove']) if a <= o < z); via = (V['quando'][k0] + V['sposta'][k0] - V['inizio']) / V['passo']; U, lungo = [], 0
    for t in R:
        I = [i for i, o in enumerate(t['dove']) if a <= o < z]
        if not I: continue
        i, j = I[0], I[-1] + 1; assert I == list(range(i, j)); dura = t['quando'][j] - t['quando'][i]; L = t['sposta'][i:j]; primo = t['sposta'][i] if t['video'] else 0
        ritardo = (t['quando'][i] + primo - t['inizio']) / t['passo'] - via; taglia = primo + (round(-ritardo * t['passo']) if ritardo < 0 else 0); vuoto = round(max(0, ritardo) * mille); resta = round((dura + primo - taglia) / t['passo'] * mille); lungo = max(lungo, vuoto + resta); c = t['capo']
        elst = ([struct.pack('>IiI', vuoto, -1, 65536)] if vuoto else []) + [struct.pack('>IiI', resta, taglia, 65536)]; stts, ctts = corre(t['dura'][i:j]), corre(L)
        stbl = [scatola('stsd', c['stsd']), scatola('stts', struct.pack('>II', 0, len(stts)), *[struct.pack('>II', n, d) for d, n in stts])]
        if any(L): stbl.append(scatola('ctts', struct.pack('>II', 0, len(ctts)), *[struct.pack('>Ii', n, d) for d, n in ctts]))
        if t['video']: ch = [n + 1 for n in range(j - i) if t['chiave'][i + n]]; stbl.append(scatola('stss', struct.pack(f'>II{len(ch)}I', 0, len(ch), *ch)))
        stbl += [scatola('stsc', struct.pack('>5I', 0, 1, 1, 1, 1)), scatola('stsz', struct.pack(f'>III{j - i}I', 0, 0, j - i, *t['pesi'][i:j])), scatola('stco', struct.pack(f'>II{j - i}I', 0, j - i, *[o - a + salta for o in t['dove'][i:j]]))]
        g = 'vmhd' if t['video'] else 'smhd'
        U.append(scatola('trak', scatola('tkhd', metti(c['tkhd'], 20, vuoto + resta)), scatola('edts', scatola('elst', struct.pack('>II', 0, len(elst)), *elst)), scatola('mdia', scatola('mdhd', metti(c['mdhd'], 16, dura)), scatola('hdlr', c['hdlr']), scatola('minf', scatola(g, c[g]), scatola('dinf', c['dinf']), scatola('stbl', *stbl)))))
    return scatola('moov', scatola('mvhd', metti(m[h[0]:h[1]], 16, lungo)), *U)


def pezzi(film, cartella):
    os.makedirs(cartella, exist_ok=True); massimo, peso = arg('mega', 31) * 1024 * 1024, os.path.getsize(film)
    with open(film, 'rb') as h:
        def leggi(a, z): h.seek(a); return h.read(z - a)
        su, t = 0, {}
        while su < peso:
            x = leggi(su, su + 16); n = struct.unpack('>I', x[:4])[0]; c = 8
            if n == 1: n, c = struct.unpack('>Q', x[8:16])[0], 16
            t[x[4:8].decode()] = (su, su + c, su + n); su += n
        assert su == peso and t['moov'][0] < t['mdat'][0] and t['mdat'][2] == peso, 'serve un film con «faststart»'
        ftyp, m, da = leggi(t['ftyp'][0], t['ftyp'][2]), leggi(t['moov'][1], t['moov'][2]), t['mdat'][1]; R = tracce(m); V = next(r for r in R if r['video'])
        assert sum(sum(r['pesi']) for r in R) == peso - da, 'fra un campione e l\'altro c\'è qualcosa che non conosco'
        buoni = [o for o, k in zip(V['dove'], V['chiave']) if k and o > da] + [peso]; tagli = [da]
        while tagli[-1] < peso: tagli.append(max(o for o in buoni if tagli[-1] < o <= tagli[-1] + massimo - 300000))
        tutto, P = hashlib.sha256(), []; testa = leggi(0, da); tutto.update(testa)
        for i, (a, z) in enumerate(zip(tagli, tagli[1:]), 1):
            capo = scatola('moov', b'')
            for _ in range(2): salta = len(ftyp) + len(capo) + 8; capo = moov(m, R, a, z, salta)
            salta = len(ftyp) + len(capo) + 8; corpo = leggi(a, z); tutto.update(corpo); b = ftyp + capo + struct.pack('>I4s', len(corpo) + 8, b'mdat') + corpo; assert len(b) <= massimo and b[salta:] == corpo
            n = f'{i:02d}.mp4'; open(f'{cartella}/{n}', 'wb').write(b); P.append({'nome': n, 'salta': salta, 'peso': len(b), 'impronta': hashlib.sha256(b).hexdigest()})
    json.dump({'peso': peso, 'impronta': tutto.hexdigest(), 'testa': base64.b64encode(testa).decode(), 'pezzi': P}, open(cartella + '/testa.json', 'w'))
    fa = [foto(f"{cartella}/{p['nome']}") for p in P]; assert sum(fa) == foto(film), (sum(fa), foto(film))
    print(f"{len(P)} pezzi, {sum(p['peso'] for p in P) / 1e6:.1f} MB in tutto, il più grande {max(p['peso'] for p in P) / 1e6:.1f}; l'intestazione del film {len(testa) / 1e6:.2f} MB; {sum(fa)} fotogrammi; impronta {tutto.hexdigest()[:16]}…")


if __name__ == '__main__':
    if len(A) < 4: sys.exit(__doc__)
    if A[1] == 'pezzi': pezzi(A[2], A[3])
    else:
        E = elenco(A[2])
        if A[1] == 'suono': suono(E, A[3])
        elif A[1] == 'comprimi': comprimi(E, A[3])
        elif A[1] == 'cuci': cuci(E, A[3], A[4], A[5])
        elif A[1] == 'confronta': sys.exit(0 if confronta(E, A[3]) else 1)
        elif A[1] == 'sottotitoli': sottotitoli(E, A[3])
        else: sys.exit(__doc__)
