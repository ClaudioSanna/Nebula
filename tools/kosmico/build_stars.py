#!/usr/bin/env python3
"""Costruisce i file delle stelle di Kosmico a partire dal catalogo HYG v4.1
(David Nash, licenza CC BY-SA 4.0; deriva da Hipparcos, Yale Bright Star e Gliese).

Produce, in kosmico/data/:
  stars.bin        Float32 × 8 per stella: x y z (pc, equatoriale J2000, eliocentrico),
                   vx vy vz (pc/anno), magnitudine assoluta, indice di colore B-V
  stars-names.json elenco compatto delle stelle con nome proprio, magnitudine <= 6.5
                   o distanza <= 10 pc (le vicine deboli, con la loro sigla Gliese)
  stars.meta.json  conteggi, versione e licenza

Le stelle senza parallasse (distanza segnaposto di 100000 pc) sono escluse dal 3D.

Uso:  python3 -I build_stars.py /percorso/hygdata_v41.csv
"""
import csv
import json
import os
import re
import struct
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "kosmico", "data")

# B-V approssimato dalla classe spettrale, solo quando il catalogo non lo dà
CI_BY_CLASS = {"O": -0.30, "B": -0.15, "A": 0.10, "F": 0.42, "G": 0.68, "K": 1.05, "M": 1.60,
               "L": 2.0, "T": 2.0, "D": 0.0, "W": -0.2, "C": 1.8, "S": 1.6}


def num(s, default=None):
    try:
        v = float(s)
        return v if v == v else default
    except (TypeError, ValueError):
        return default


def main(src):
    os.makedirs(OUT, exist_ok=True)
    buf = bytearray()
    names = []
    n_total = n_skipped = 0
    for r in csv.DictReader(open(src, encoding="utf-8")):
        n_total += 1
        if r["id"] == "0":  # il Sole è un corpo a sé
            continue
        dist = num(r["dist"])
        if dist is None or not (0 < dist < 99999):
            n_skipped += 1
            continue
        x, y, z = num(r["x"]), num(r["y"]), num(r["z"])
        absmag = num(r["absmag"])
        if None in (x, y, z) or absmag is None:
            n_skipped += 1
            continue
        vx, vy, vz = (num(r[k], 0.0) for k in ("vx", "vy", "vz"))
        ci = num(r["ci"])
        if ci is None:
            # "dM5.5e" e "sdM1" sono nane rosse (d = nana, sd = subnana), non nane bianche di classe D
            sp = re.sub(r"^(sd|d)(?=[OBAFGKM])", "", (r["spect"] or "M").strip())
            ci = CI_BY_CLASS.get(sp[:1].upper(), 0.9)
        idx = len(buf) // 32
        buf += struct.pack("<8f", x, y, z, vx, vy, vz, absmag, ci)
        mag = num(r["mag"], 99)
        if r["proper"] or mag <= 6.5 or dist <= 10:
            names.append([idx, r["proper"], r["bayer"], r["flam"], r["con"], r["hd"], r["hip"],
                          r["hr"], r["gl"], r["spect"], round(mag, 2)])
    count = len(buf) // 32
    open(os.path.join(OUT, "stars.bin"), "wb").write(buf)
    json.dump({"cols": ["i", "proper", "bayer", "flam", "con", "hd", "hip", "hr", "gl", "spect", "mag"],
               "rows": names},
              open(os.path.join(OUT, "stars-names.json"), "w", encoding="utf-8"),
              ensure_ascii=False, separators=(",", ":"))
    json.dump({"count": count, "rowsInSource": n_total, "skippedNoDistance": n_skipped,
               "namedOrBright": len(names), "record": "float32[8]: x,y,z,vx,vy,vz,absmag,ci",
               "units": "pc, pc/yr", "frame": "equatorial J2000, heliocentric",
               "source": "HYG Database v4.1 (astronexus), https://github.com/astronexus/HYG-Database",
               "license": "CC BY-SA 4.0"},
              open(os.path.join(OUT, "stars.meta.json"), "w", encoding="utf-8"), indent=1)
    print(f"stelle scritte: {count}  (escluse senza distanza: {n_skipped})  con nome o brillanti: {len(names)}")
    print(f"stars.bin: {len(buf)/1e6:.2f} MB")


if __name__ == "__main__":
    main(sys.argv[1])
