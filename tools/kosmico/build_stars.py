#!/usr/bin/env python3
"""Costruisce i file delle stelle di Kosmico a partire dal catalogo HYG v4.1
(David Nash, licenza CC BY-SA 4.0; deriva da Hipparcos, Yale Bright Star e Gliese).

Produce, in kosmico/data/:
  stars.bin        Float32 × 8 per stella: x y z (pc, equatoriale J2000, eliocentrico),
                   vx vy vz (pc/anno), magnitudine assoluta, indice di colore B-V
  stars-names.json elenco compatto delle stelle con nome proprio, magnitudine <= 6.5
                   o distanza <= 10 pc (le vicine deboli, con la loro sigla Gliese)
  stars.meta.json  conteggi, versione e licenza

Le stelle senza parallasse (distanza segnaposto di 100000 pc) sono escluse dal 3D,
tranne alcune stelle celebri (EXTRA) aggiunte in coda con una distanza dalla letteratura:
stanno dopo tutte le altre, così gli indici delle stelle HYG non cambiano.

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


# Stelle celebri che HYG non colloca (parallasse assente o inaffidabile) o non contiene.
# ra in ore, dec in gradi, distanza in pc; mag = magnitudine visuale osservata; ci = B-V indicativo.
# Distanze: Eta Carinae 2,3 kpc (Smith 2006); VY CMa 1,2 kpc (maser, Zhang et al. 2012);
# UY Scuti ~1,7 kpc (Gaia, incerta); Stephenson 2-18 5,8 kpc (ammasso Stephenson 2, Davies et al. 2007).
EXTRA = [
    dict(proper="", bayer="Eta", con="Car", hd="93308", hip="", spect="pec", ra=10.751, dec=-59.68416667, dist=2300, mag=4.3, ci=0.4),
    dict(proper="VY Canis Majoris", bayer="", con="CMa", hd="58061", hip="35793", spect="M3/M4II", ra=7.38287, dec=-25.767548, dist=1200, mag=7.95, ci=1.8),
    dict(proper="UY Scuti", bayer="", con="Sct", hd="", hip="", spect="M4Ia", ra=18.46015, dec=-12.46636, dist=1700, mag=9.5, ci=1.8),
    dict(proper="Stephenson 2-18", bayer="", con="Sct", hd="", hip="", spect="M6", ra=18.65066, dec=-6.08625, dist=5800, mag=15.0, ci=1.8),
]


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
        if r["proper"] == "Cygnus X-1": r["proper"] = "HDE 226868"      # Cygnus X-1 è il buco nero (deepsky.js); questa è la supergigante che gli gira accanto
        if r["proper"] or mag <= 6.5 or dist <= 10:
            names.append([idx, r["proper"], r["bayer"], r["flam"], r["con"], r["hd"], r["hip"],
                          r["hr"], r["gl"], r["spect"], round(mag, 2)])
    import math
    for e in EXTRA:
        ra, dec, d = math.radians(e["ra"] * 15), math.radians(e["dec"]), e["dist"]
        x, y, z = d * math.cos(dec) * math.cos(ra), d * math.cos(dec) * math.sin(ra), d * math.sin(dec)
        absmag = e["mag"] - 5 * math.log10(d / 10)
        idx = len(buf) // 32
        buf += struct.pack("<8f", x, y, z, 0.0, 0.0, 0.0, absmag, e["ci"])
        names.append([idx, e["proper"], e["bayer"], "", e["con"], e["hd"], e["hip"], "", "", e["spect"], e["mag"]])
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
               "license": "CC BY-SA 4.0", "extra": [e["proper"] or e["bayer"] + " " + e["con"] for e in EXTRA]},
              open(os.path.join(OUT, "stars.meta.json"), "w", encoding="utf-8"), indent=1)
    print(f"stelle scritte: {count}  (escluse senza distanza: {n_skipped})  con nome o brillanti: {len(names)}")
    print(f"stars.bin: {len(buf)/1e6:.2f} MB")


if __name__ == "__main__":
    main(sys.argv[1])
