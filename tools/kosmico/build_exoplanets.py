#!/usr/bin/env python3
"""Scarica dal NASA Exoplanet Archive la tabella dei pianeti confermati
(parametri compositi, un pianeta per riga) e la salva in forma compatta.

Archivio: https://exoplanetarchive.ipac.caltech.edu  (TAP, tabella pscomppars)
I dati sono pubblici; si cita l'archivio e la data di scarico.

Uso:  python3 -I build_exoplanets.py
"""
import csv
import datetime
import io
import json
import os
import ssl
import urllib.parse
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "kosmico", "data", "exoplanets.json")
UA = "KosmicoDataBuild/0.1 (non-commercial educational project)"
URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"

COLS = ["pl_name", "hostname", "pl_letter", "sy_snum", "sy_pnum", "discoverymethod", "disc_year",
        "disc_facility", "pl_orbper", "pl_orbsmax", "pl_orbeccen", "pl_orbincl", "pl_orblper",
        "pl_rade", "pl_bmasse", "pl_bmassprov", "pl_dens", "pl_eqt", "pl_insol", "st_spectype",
        "st_teff", "st_rad", "st_mass", "st_lum", "st_age", "st_met", "sy_dist", "sy_vmag",
        "sy_kmag", "ra", "dec", "hd_name", "hip_name", "gaia_dr3_id", "pl_controv_flag"]
TEXT = {"pl_name", "hostname", "pl_letter", "discoverymethod", "disc_facility", "pl_bmassprov",
        "st_spectype", "hd_name", "hip_name", "gaia_dr3_id"}
INT = {"sy_snum", "sy_pnum", "disc_year", "pl_controv_flag"}


def cell(col, s):
    if s == "" or s is None:
        return None
    if col in TEXT:
        return s
    if col in INT:
        return int(float(s))
    return float("%.6g" % float(s))


def main():
    q = "select " + ",".join(COLS) + " from pscomppars order by pl_name"
    url = URL + "?" + urllib.parse.urlencode({"query": q, "format": "csv"})
    ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or "/root/.ccr/ca-bundle.crt")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    raw = urllib.request.urlopen(req, timeout=180, context=ctx).read().decode("utf-8")
    rows = []
    for r in csv.DictReader(io.StringIO(raw)):
        rows.append([cell(c, r[c]) for c in COLS])
    out = {"meta": {"source": "NASA Exoplanet Archive, tabella pscomppars",
                    "url": "https://exoplanetarchive.ipac.caltech.edu",
                    "retrieved": datetime.date.today().isoformat(), "count": len(rows),
                    "note": "pl_bmasse = massa (o massa minima, vedi pl_bmassprov) in masse terrestri; "
                            "pl_rade in raggi terrestri; pl_orbsmax in UA; pl_orbper in giorni; "
                            "st_lum = log10(L/Lsole); sy_dist in parsec"},
           "cols": COLS, "rows": rows}
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    hosts = len({r[1] for r in rows})
    print(f"pianeti: {len(rows)}  stelle ospiti: {hosts}  file: {os.path.getsize(OUT)/1e6:.2f} MB")


if __name__ == "__main__":
    main()
