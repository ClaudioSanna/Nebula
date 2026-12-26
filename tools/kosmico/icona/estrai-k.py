#!/usr/bin/env python3
"""Estrae dal font Inter (quello dell'app) il contorno della lettera K a un dato peso e lo salva in dati/k-inter-<peso>.json.

    python3 estrai-k.py 620          # il peso dell'icona
    python3 estrai-k.py 700 620      # più pesi (700 = quello del wordmark)

Servono fontTools e brotli (per leggere il .woff2):  pip install fonttools brotli
Le curve del font sono quadratiche: qui diventano poligonali, 12 punti per tratto.
Il file contiene i tre contorni della K (arm = braccio, stem = gambo, leg = gamba), i bordi del gambo
(stemL, stemR) e l'altezza delle maiuscole (cap). Unità del font: 2048 per em.
"""
import json
import sys
from pathlib import Path

from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.recordingPen import RecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

QUI = Path(__file__).resolve().parent
FONT = QUI.parents[2] / "kosmico" / "fonts" / "inter-latin-wght-normal.woff2"
ALTEZZA_MAIUSCOLE = 1490   # altezza della K in Inter (le maiuscole sono 1490/2048 em)
PUNTI_PER_CURVA = 12


def contorni(peso):
    """I tre contorni della K al peso dato, come liste di punti (x, y)."""
    font = instancer.instantiateVariableFont(TTFont(FONT), {"wght": peso})
    pen = RecordingPen()
    font.getGlyphSet()["K"].draw(pen)
    risultato, cur, pt = [], None, None
    for op, a in pen.value:
        if op == "moveTo":
            cur, pt = [a[0]], a[0]
        elif op == "lineTo":
            cur.append(a[0]); pt = a[0]
        elif op == "qCurveTo":
            for off, on in decomposeQuadraticSegment(a):
                for k in range(1, PUNTI_PER_CURVA + 1):
                    t = k / PUNTI_PER_CURVA
                    cur.append(((1 - t) ** 2 * pt[0] + 2 * (1 - t) * t * off[0] + t * t * on[0],
                                (1 - t) ** 2 * pt[1] + 2 * (1 - t) * t * off[1] + t * t * on[1]))
                pt = on
        elif op == "closePath":
            risultato.append(cur)
    return risultato


def main(pesi):
    (QUI / "dati").mkdir(exist_ok=True)
    for peso in pesi:
        braccio, gambo, gamba = contorni(peso)   # nell'ordine del font: braccio, gambo, gamba
        xs = [q[0] for q in gambo]
        stemL, stemR = min(xs), max(xs)
        uscita = QUI / "dati" / f"k-inter-{peso}.json"
        json.dump({"arm": braccio, "stem": gambo, "leg": gamba, "stemL": stemL, "stemR": stemR, "cap": ALTEZZA_MAIUSCOLE}, open(uscita, "w"))
        print(f"peso {peso}: gambo {stemR - stemL:.1f} unità → {uscita.relative_to(QUI)}")


if __name__ == "__main__":
    try:
        pesi = [int(a) for a in sys.argv[1:]] or [620]
    except ValueError:
        sys.exit(__doc__)
    main(pesi)
