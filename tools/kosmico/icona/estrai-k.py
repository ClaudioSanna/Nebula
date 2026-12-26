#!/usr/bin/env python3
"""Stampa gli undici punti della K di Manrope, il carattere della scritta «Kosmico», al peso dato (650 = quello della scritta).

    python3 estrai-k.py        # peso 650
    python3 estrai-k.py 700

Servono fontTools e brotli (per leggere il .woff2):  pip install fonttools brotli
I punti vanno nella costante K di lettera.mjs. Unità del font: 2000 per em, maiuscole alte 1440.
"""
import sys
from pathlib import Path

from fontTools.pens.recordingPen import RecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

FONT = Path(__file__).resolve().parents[3] / "kosmico" / "fonts" / "manrope-latin-wght-normal.woff2"

peso = int(sys.argv[1]) if len(sys.argv) > 1 else 650
font, penna = instancer.instantiateVariableFont(TTFont(FONT), {"wght": peso}), RecordingPen()
font.getGlyphSet()["K"].draw(penna)
print([[round(v, 1) for v in a[0]] for op, a in penna.value if op in ("moveTo", "lineTo")])
