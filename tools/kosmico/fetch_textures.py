#!/usr/bin/env python3
"""Scarica da Wikimedia Commons le mappe di pubblico dominio usate come texture
dei corpi celesti e le prepara in due risoluzioni (alta e leggera).

Si usa solo materiale con licenza compatibile con la pubblicazione: lo script
rifiuta qualunque file la cui licenza non sia "Public domain" o simile.
I crediti finiscono in kosmico/data/credits-images.json.

Uso:  python3 -I fetch_textures.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import commons  # noqa: E402
from PIL import Image  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "kosmico", "assets", "tex")
RAW = os.environ.get("KOSMICO_RAW", "/tmp/kosmico_raw")
CREDITS = os.path.join(ROOT, "kosmico", "data", "credits-images.json")

# chiave, titolo su Commons
JOBS = [
    ("earth", "File:Whole world - land and oceans.jpg"),
    ("moon", "File:Moonmap from clementine data.png"),
    ("mars", "File:Mars Viking MDIM21 ClrMosaic 1km.jpg"),
    ("mercury", "File:Mercury MESSENGER MDIS Basemap EnhancedColor Mosaic Global 32ppd.jpg"),
    ("jupiter", "File:Jupiter Cylindrical Map - Dec 2000 PIA07782.jpg"),
]
Image.MAX_IMAGE_PIXELS = 300_000_000  # file NASA noti; la mappa di Marte ha 228 Mpixel


def is_free(lic):
    l = lic.lower()
    return "public domain" in l or l.startswith("pd") or l in ("cc0", "cc0 1.0")


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(RAW, exist_ok=True)
    os.makedirs(os.path.dirname(CREDITS), exist_ok=True)
    todo = [(k, ti) for k, ti in JOBS
            if not (os.path.exists(os.path.join(OUT, f"{k}_hi.jpg")) and os.path.exists(os.path.join(OUT, f"{k}_lo.jpg")))]
    if not todo:
        print("tutto già presente"); return
    metas = commons.info_many([ti for _, ti in todo])  # una sola richiesta all'API
    for key, title in todo:
        hi = os.path.join(OUT, f"{key}_hi.jpg")
        lo = os.path.join(OUT, f"{key}_lo.jpg")
        try:
            meta = metas[title]
            if not is_free(meta["license"]):
                print(f"[{key}] SALTATO: licenza '{meta['license']}' non ammessa"); continue
            raw = os.path.join(RAW, key + os.path.splitext(meta["url"])[1].lower())
            m = commons.get(title, raw, credits=CREDITS, key=key, original=True, meta=meta)
            im = Image.open(raw)
            if im.format == "JPEG" and im.width > 4096:
                im.draft("RGB", (4096, 2048))  # decodifica già ridotta: poca memoria
            im = im.convert("RGB")
            if im.width > 4096:
                im = im.resize((4096, round(4096 * im.height / im.width)), Image.LANCZOS)
            im.save(hi, "JPEG", quality=84, optimize=True, progressive=True)
            lo_w = min(2048, im.width)
            im.resize((lo_w, round(lo_w * im.height / im.width)), Image.LANCZOS).save(
                lo, "JPEG", quality=84, optimize=True, progressive=True)
            print(f"[{key}] ok {m['license']} | {m['artist'][:50]} | {im.width}x{im.height} | "
                  f"hi={os.path.getsize(hi)//1024}KB lo={os.path.getsize(lo)//1024}KB", flush=True)
        except Exception as e:  # noqa: BLE001
            print(f"[{key}] ERRORE: {e}", flush=True)
    print("fine")


if __name__ == "__main__":
    main()
