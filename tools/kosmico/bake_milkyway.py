#!/usr/bin/env python3
"""Converte l'uscita di bake_milkyway.mjs in kosmico/assets/tex/milkyway.jpg (1024x512, sRGB)."""
import os, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
src = sys.argv[1] if len(sys.argv) > 1 else "/tmp/milkyway.rgba"
a = np.fromfile(src, dtype=np.uint8).reshape(512, 1024, 4)[..., :3]
dst = os.path.join(ROOT, "kosmico", "assets", "tex", "milkyway.jpg")
Image.fromarray(a).save(dst, "JPEG", quality=92, optimize=True)
print("salvato", dst, os.path.getsize(dst) // 1024, "KB")
