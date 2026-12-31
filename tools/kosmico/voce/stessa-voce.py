#!/usr/bin/env python3
"""È la stessa persona? Confronta delle registrazioni con la voce delle schede (il riferimento di Rigel) usando due riconoscitori di voci, come quelli dei telefoni.

Le misure di altezza, bassi e chiarezza non bastano: due registrazioni possono avere numeri uguali e sembrare due persone. Qui si misura la somiglianza (da −1 a 1):
le schede fra loro stanno in media a 0,83 e 0,79 (due riconoscitori), mai sotto 0,76 e 0,72 su frasi di cinque secondi o più; una frase breve vale meno, per tutti.

Uso:  python3 tools/kosmico/voce/stessa-voce.py cartella-dei-modelli file.mp3 [file2.mp3 …] [--tutti]
      --tutti scrive ogni passaggio fra un file e il successivo, non solo il peggiore; i primi due e gli ultimi due, che possono avere meno di 18 secondi da una parte, si leggono e basta, senza verdetto (serve quando si mettono in fila riprese diverse: capitoli, paragrafi presi da un'altra ripresa)
Serve ffmpeg, numpy e sherpa-onnx (pip). I due modelli, 55 MB in tutto, si scaricano una volta da
https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/ : wespeaker_en_voxceleb_CAM++.onnx e 3dspeaker_speech_eres2net_sv_en_voxceleb_16k.onnx"""
import sys, os, json, random, subprocess
import numpy as np, sherpa_onnx
VOCE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../kosmico/voce/'); MODELLI = ('wespeaker_en_voxceleb_CAM++.onnx', '3dspeaker_speech_eres2net_sv_en_voxceleb_16k.onnx')


def suono(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)


def carica(cart): return [sherpa_onnx.SpeakerEmbeddingExtractor(sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=os.path.join(cart, m), num_threads=os.cpu_count() or 2)) for m in MODELLI]


def impronta(R, x):
    out = []
    for r in R: s = r.create_stream(); s.accept_waveform(16000, x); s.input_finished(); e = np.array(r.compute(s)); out.append(e / np.linalg.norm(e))
    return out


def media(E): return [(lambda v: v / np.linalg.norm(v))(np.mean([e[i] for e in E], 0)) for i in range(2)]
def somiglianza(a, b): return [float(a[i] @ b[i]) for i in range(2)]


if __name__ == '__main__':
    FILE = [a for a in sys.argv[2:] if not a.startswith('--')]; R = carica(sys.argv[1]); j = json.load(open(VOCE + 'indice-schede.json')); c = j.get('clip', j); c = c.get('it', c); ks = sorted(c); random.Random(5).shuffle(ks)
    lunghe = [impronta(R, suono(f'{VOCE}it/{k}.mp3')) for k in [k for k in ks if 5000 < c[k] < 9000][:24]]; rif = media(lunghe)
    brevi = [somiglianza(impronta(R, suono(f'{VOCE}it/{k}.mp3')), rif) for k in [k for k in ks if 1500 < c[k] < 3500][:24]]; ml, mb = np.min([somiglianza(e, media(lunghe[:i] + lunghe[i + 1:])) for i, e in enumerate(lunghe)], 0), np.min(brevi, 0)
    print('schede, il minimo: frasi lunghe %.2f %.2f · brevi %.2f %.2f' % (*ml, *mb)); E, male = [], 0
    for f in FILE:
        x = suono(f); e = impronta(R, x); E.append(e); s = somiglianza(e, rif); lim = ml if len(x) > 80000 else mb; ok = np.mean(np.array(s) - lim) > -0.03; male += not ok; print('%s %5.1f s  %.2f %.2f  %s' % ('ok  ' if ok else 'NO  ', len(x) / 16000, *s, os.path.basename(f)))
    if len(E) > 5: a, b = media(E[:len(E) // 2]), media(E[len(E) // 2:]); print('tutte insieme contro le schede %.2f %.2f · prima metà contro seconda %.2f %.2f' % (*somiglianza(media(E), rif), *somiglianza(a, b)))
    # frasi che si ascoltano di seguito (nell'ordine dato): 18 secondi prima e 18 dopo ogni passaggio. In una ripresa sola sta fra 0,91 e 0,95; un salto fa sentire due persone
    X, N, q = [suono(f) for f in FILE], len(E), []
    def lato(i, v):
        y, k = [], i if v > 0 else i - 1
        while 0 <= k < N and sum(map(len, y)) < 288000: y.append(X[k]); k += v
        return impronta(R, np.concatenate(y[::v]))
    tutti = '--tutti' in sys.argv
    for i in range(1, N) if tutti else range(3, N - 2):
        v, n, orlo = float(np.mean(somiglianza(lato(i, -1), lato(i, 1)))), os.path.basename(FILE[i]), not 3 <= i < N - 2
        if tutti: print('  %.2f prima di %s%s' % (v, n, '  (vicino a un capo: senza verdetto)' if orlo else ''))
        if not orlo: q.append((v, n))
    if q: m = min(q); male += m[0] < 0.88; print('continuità: media %.2f, il passaggio peggiore %.2f prima di %s' % (np.mean([v for v, _ in q]), *m), '' if m[0] >= 0.88 else '← QUI SEMBRANO DUE VOCI')
    print('fuori soglia:', male); sys.exit(1 if male else 0)
