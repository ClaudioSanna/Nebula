#!/usr/bin/env python3
"""Prepara le texture dei corpi del Sistema Solare a partire dalle immagini del repository
NASA-3D-Resources (https://github.com/nasa/NASA-3D-Resources, "free and without copyright").

Cosa fa:
- ridimensiona e salva in JPEG leggero in kosmico/assets/tex/;
- per le lune con mappe incomplete (zone mai fotografate, nere o bianche) riempie i vuoti con una
  media locale più grana, così sulla sfera non restano macchie piatte;
- per la Terra la mappa NASA è ipsometrica (colori = quota): ne ricava tre canali
  R = terraferma, G = aridità/quota, B = profondità del mare, che lo shader poi ricolora;
- aggiorna kosmico/data/credits-images.json.

Uso:  python3 -I prep_nasa_textures.py /percorso/nasa-3d-resources
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "kosmico", "assets", "tex")
CREDITS = os.path.join(ROOT, "kosmico", "data", "credits-images.json")

# chiave, cartella NASA, larghezza massima, tipo di vuoto: "white" | "black" | None
JOBS = [
    ("mars", "Mars", 1440, None),
    ("saturn", "Saturn", 720, None),
    ("neptune", "Neptune", 720, None),
    ("pluto", "Pluto", 720, None),
    ("venus", "Venus", 1440, None),
    ("io", "Jupiter - Io (A)", 1440, "black"),
    ("europa", "Jupiter - Europa", 1440, None),
    ("ganymede", "Jupiter - Ganymede", 1440, "white"),
    ("callisto", "Jupiter - Callisto", 1440, "white"),
    ("enceladus", "Saturn - Enceladus", 1440, "white"),
    ("rhea", "Saturn - Rhea", 1440, "white"),
    ("dione", "Saturn - Dione", 1440, "white"),
    ("tethys", "Saturn - Tethys", 1440, "white"),
    ("iapetus", "Saturn - Iapetus", 1440, None),
    ("mimas", "Saturn - Mimas", 1440, "white"),
    ("ariel", "Uranus - Ariel", 1440, "black"),
    ("umbriel", "Uranus - Umbriel", 1440, "black"),
    ("titania", "Uranus - Titania", 1440, "black"),
    ("oberon", "Uranus - Oberon", 1440, "black"),
    ("miranda", "Uranus - Miranda", 1440, "black"),
    ("phobos", "Mars - Phobos", 1440, None),
    ("deimos", "Mars - Deimos", 1440, None),
    ("charon", "Pluto - Charon", 720, None),
]


def blur(a, s):
    """Sfocatura gaussiana di un array float 2D (via PIL, in due passate per precisione)."""
    im = Image.fromarray(np.clip(a * 255.0, 0, 255).astype(np.uint8)) if a.max() <= 1.0 else Image.fromarray(a.astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(s))).astype(np.float32) / 255.0


def fill_gaps(rgb, kind):
    """rgb: float32 HxWx3 in [0,1]. Riempie le zone sconosciute (nere o bianche piatte)."""
    g = rgb.mean(axis=2)
    unk = (g >= 0.985) if kind == "white" else (g <= 0.012)
    # solo aree estese: erosione e dilatazione per scartare i pixel isolati
    m = Image.fromarray((unk * 255).astype(np.uint8))
    m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(9))
    unk = np.asarray(m) > 127
    if unk.mean() < 0.002:
        return rgb, 0.0
    valid = (~unk).astype(np.float32)
    out = rgb.copy()
    est = np.zeros_like(rgb)
    wsum = np.zeros(valid.shape, np.float32)
    # convoluzione normalizzata a scale crescenti: ogni pixel vuoto prende la scala più piccola che ha dati
    filled = np.zeros(valid.shape, bool)
    for s in (6, 16, 40, 100):
        w = blur(valid, s)
        ok = (w > 0.04) & unk & ~filled
        for c in range(3):
            num = blur(rgb[..., c] * valid, s)
            est[..., c] = np.where(ok, num / np.maximum(w, 1e-4), est[..., c])
        filled |= ok
    still = unk & ~filled
    mean = rgb[valid > 0].mean(axis=0)
    for c in range(3):
        est[..., c] = np.where(still, mean[c], est[..., c])
    # grana: alta frequenza della zona nota, ricampionata con spostamento casuale
    hp = rgb - np.stack([blur(rgb[..., c], 3) for c in range(3)], axis=-1)
    sd = hp[valid > 0].std()
    rng = np.random.default_rng(7)
    noise = rng.normal(0, 1, valid.shape).astype(np.float32)
    noise = blur(np.clip(noise * 0.25 + 0.5, 0, 1), 0.8) - 0.5
    noise *= sd * 3.0
    est += noise[..., None]
    # sfumatura del bordo
    soft = blur(unk.astype(np.float32), 3)
    for c in range(3):
        out[..., c] = rgb[..., c] * (1 - soft) + est[..., c] * soft
    return np.clip(out, 0, 1), float(unk.mean())


def save_jpg(arr, path, q=86):
    Image.fromarray(np.clip(arr * 255 + 0.5, 0, 255).astype(np.uint8)).save(path, "JPEG", quality=q, optimize=True, progressive=True)


def earth(src, dst):
    """Mappa ipsometrica → R terraferma, G aridità/quota, B profondità."""
    im = Image.open(src).convert("RGB").resize((2048, 1024), Image.BICUBIC)
    a = np.asarray(im).astype(np.float32) / 255.0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    ocean = (b - r) > 0.045
    land = (~ocean).astype(np.float32)
    # quota: verde = bassa, giallo/arancio/marrone = alta; r/(g+r) cresce con la quota
    arid = np.clip((r - g * 0.55 - b * 0.15 + 0.05) / 0.62, 0, 1)
    arid = arid * land
    depth = np.clip(1.0 - (r + g + b) / 3.0 / 0.55, 0, 1) * (1 - land)   # mare profondo = scuro
    # morbidezza della costa
    land_s = blur(land, 1.1)
    arid_s = blur(arid, 1.5) * (land_s > 0.05)
    out = np.stack([land_s, arid_s, depth], axis=-1)
    Image.fromarray((out * 255 + 0.5).astype(np.uint8)).save(dst, "PNG", optimize=True)


def main(base):
    os.makedirs(OUT, exist_ok=True)
    tex = os.path.join(base, "Images and Textures")
    cred = json.load(open(CREDITS, encoding="utf-8")) if os.path.exists(CREDITS) else {}
    for key, folder, maxw, kind in JOBS:
        src = os.path.join(tex, folder, folder + ".jpg")
        if not os.path.exists(src):
            print(f"[{key}] manca {src}")
            continue
        im = Image.open(src).convert("RGB")
        if im.width > maxw:
            im = im.resize((maxw, round(maxw * im.height / im.width)), Image.LANCZOS)
        arr = np.asarray(im).astype(np.float32) / 255.0
        frac = 0.0
        if kind:
            arr, frac = fill_gaps(arr, kind)
        dst = os.path.join(OUT, key + ".jpg")
        save_jpg(arr, dst)
        cred[key] = {"title": f"NASA-3D-Resources · Images and Textures · {folder}", "page": "https://github.com/nasa/NASA-3D-Resources",
                     "license": "NASA — pubblico dominio (senza copyright)", "licenseUrl": "https://www.nasa.gov/nasa-brand-center/images-and-media/",
                     "artist": "NASA / JPL-Caltech", "credit": "NASA 3D Resources", "savedAs": key + ".jpg", "bytes": os.path.getsize(dst),
                     "width": im.width, "height": im.height}
        print(f"[{key}] {im.width}x{im.height} vuoti riempiti {frac*100:.1f}% → {os.path.getsize(dst)//1024} KB")
    src = os.path.join(tex, "Earth (A)", "Earth (A).jpg")
    earth(src, os.path.join(OUT, "earth.png"))
    cred["earth"] = {"title": "NASA-3D-Resources · Images and Textures · Earth (A)", "page": "https://github.com/nasa/NASA-3D-Resources",
                     "license": "NASA — pubblico dominio (senza copyright)", "licenseUrl": "https://www.nasa.gov/nasa-brand-center/images-and-media/",
                     "artist": "NASA", "credit": "NASA 3D Resources (mappa ipsometrica, rielaborata in terraferma/aridità/profondità)",
                     "savedAs": "earth.png", "bytes": os.path.getsize(os.path.join(OUT, "earth.png")), "width": 2048, "height": 1024}
    json.dump(cred, open(CREDITS, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    print("fatto")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/home/user/nasa/nasa-3d-resources")
