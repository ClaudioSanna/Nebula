#!/usr/bin/env python3
"""Converte le costellazioni di d3-celestial (BSD-3-Clause, Olaf Frohn) in un file
compatto per Kosmico: abbreviazione, nomi, centro e linee in ascensione retta e
declinazione (gradi, J2000).

Uso:  python3 -I build_sky.py /percorso/d3-celestial/data
"""
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "kosmico", "data", "constellations.json")


def ra_of(lon):
    return round(lon % 360.0, 3)


def main(d):
    names = json.load(open(os.path.join(d, "constellations.json"), encoding="utf-8"))["features"]
    lines = {f["id"]: f for f in json.load(open(os.path.join(d, "constellations.lines.json"), encoding="utf-8"))["features"]}
    out = {}
    for f in names:
        k = f["id"]
        p = f["properties"]
        ln = lines.get(k)
        segs = []
        if ln:
            for poly in ln["geometry"]["coordinates"]:
                segs.append([[ra_of(a), round(b, 3)] for a, b in poly])
        cx, cy = f["geometry"]["coordinates"]
        out[k] = {"la": p.get("la") or p.get("name"), "en": p.get("en") or p.get("name"),
                  "it": p.get("it") or p.get("name"), "gen": p.get("gen"),
                  "ar": p.get("ar"), "el": p.get("el"),
                  "center": [ra_of(cx), round(cy, 3)], "lines": segs}
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    n_it = sum(1 for v in out.values() if v["it"] and v["it"] != v["la"])
    print(f"costellazioni: {len(out)}, con nome italiano distinto dal latino: {n_it}, file {os.path.getsize(OUT)/1e3:.0f} KB")


if __name__ == "__main__":
    main(sys.argv[1])
