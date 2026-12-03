#!/usr/bin/env python3
"""Dati del Sistema Solare da JPL per Kosmico → kosmico/data/solar.json

 * Piccoli corpi (pianeti nani, comete, visitatori interstellari, asteroidi): elementi osculatori e parametri fisici
   dall'API SBDB (https://ssd-api.jpl.nasa.gov/sbdb.api).
 * Lune: elementi medi ricavati con una regressione su una serie di elementi osculatori dell'API Horizons
   (https://ssd.jpl.nasa.gov/api/horizons.api): a, e, i medi; nodo, periasse e longitudine media con tassi lineari.
 * Sonde: tavole di stato (posizione e velocità eliocentriche, equatoriale J2000) da Horizons.

Uso:  python3 build_solar.py [--only moons|small|probes]  (le risposte restano in cache, in /tmp/kosmico_cache)
Licenza dei dati: JPL/NASA, pubblico dominio; si cita la fonte nelle schede.
"""
import json, math, os, sys, time, hashlib, urllib.parse, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "kosmico", "data", "solar.json")
CACHE = "/tmp/kosmico_cache"
os.makedirs(CACHE, exist_ok=True)
UA = "kosmico-data-builder/1.0 (educational project)"


def get(url, tries=4):
    key = hashlib.sha1(url.encode()).hexdigest()
    path = os.path.join(CACHE, key)
    if os.path.exists(path):
        return open(path, "rb").read().decode("utf-8")
    err = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            open(path, "wb").write(data)
            time.sleep(0.25)
            return data.decode("utf-8")
        except Exception as e:  # noqa
            err = e
            time.sleep(2 + 3 * k)
    raise RuntimeError(f"{url}: {err}")


def q(d):
    return urllib.parse.urlencode(d, quote_via=urllib.parse.quote)


# ------------------------------------------------------------------------------------------------ Horizons
def horizons(params):
    base = {"format": "text", "OBJ_DATA": "'NO'", "MAKE_EPHEM": "'YES'", "CSV_FORMAT": "'YES'"}
    base.update(params)
    return get("https://ssd.jpl.nasa.gov/api/horizons.api?" + q(base))


def parse_table(txt):
    """righe CSV tra $$SOE e $$EOE → liste di campi"""
    if "$$SOE" not in txt:
        raise RuntimeError("tabella assente: " + txt[:400].replace("\n", " | "))
    body = txt.split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()
    rows = []
    for ln in body:
        f = [x.strip() for x in ln.split(",")]
        rows.append(f)
    return rows


def unwrap(deg):
    out = [deg[0]]
    for v in deg[1:]:
        d = v - out[-1] % 360.0
        d = (d + 180.0) % 360.0 - 180.0
        out.append(out[-1] + d)
    return out


def linfit(t, y):
    n = len(t)
    mt = sum(t) / n
    my = sum(y) / n
    sxx = sum((a - mt) ** 2 for a in t)
    sxy = sum((a - mt) * (b - my) for a, b in zip(t, y))
    s = sxy / sxx if sxx else 0.0
    return my - s * mt, s  # valore a t=0, pendenza


# lune: id Horizons, genitore (id Horizons del centro), nome in Kosmico, intervallo di regressione (anni) e passo (giorni)
MOONS = [
    # id kosmico, spkid, centro, passo (d)
    ("phobos", "401", "500@499", 0.5), ("deimos", "402", "500@499", 2),
    ("amalthea", "505", "500@599", 0.5),
    ("mimas", "601", "500@699", 0.5), ("enceladus", "602", "500@699", 0.5), ("tethys", "603", "500@699", 1),
    ("dione", "604", "500@699", 1), ("rhea", "605", "500@699", 2), ("titan", "606", "500@699", 4),
    ("hyperion", "607", "500@699", 5), ("iapetus", "608", "500@699", 10), ("phoebe", "609", "500@699", 20),
    ("miranda", "705", "500@799", 1), ("ariel", "701", "500@799", 1.5), ("umbriel", "702", "500@799", 2),
    ("titania", "703", "500@799", 4), ("oberon", "704", "500@799", 5),
    ("triton", "801", "500@899", 2), ("nereid", "802", "500@899", 30), ("proteus", "808", "500@899", 1),
    ("charon", "901", "500@999", 2), ("nix", "902", "500@999", 3), ("hydra", "903", "500@999", 5),
    ("dysnomia", "120136199", "500@20136199", 5),
    ("hiiaka", "120136108", "500@136108", 20), ("namaka", "220136108", "500@136108", 20),
    ("dimorphos", "120065803", "500@20065803", 0.1),
]


def moon_elements(mid, spk, center, step_d, y0=2020, y1=2040):
    # una finestra di 20 anni, campionata abbastanza fitta da seguire l'orbita ma al massimo 900 righe
    span_d = (y1 - y0) * 365.25
    step = max(step_d, span_d / 900.0)
    if step_d <= 0.2:           # orbite di poche ore (Dimorphos): finestra più corta
        y1 = y0 + 2
        step = step_d
    txt = horizons({"COMMAND": f"'{spk}'", "CENTER": f"'{center}'", "EPHEM_TYPE": "'ELEMENTS'", "START_TIME": f"'{y0}-01-01'", "STOP_TIME": f"'{y1}-01-01'",
                    "STEP_SIZE": f"'{step:.4f} d'" if step < 1 else f"'{int(round(step))} d'"})
    rows = parse_table(txt)
    # colonne: JDTDB, data, EC, QR, IN, OM, W, Tp, N, MA, TA, A, AD, PR
    jd = [float(r[0]) for r in rows]
    EC = [float(r[2]) for r in rows]; IN = [float(r[4]) for r in rows]
    OM = [float(r[5]) for r in rows]; W = [float(r[6]) for r in rows]
    MA = [float(r[9]) for r in rows]; A = [float(r[11]) for r in rows]
    yrs = [(x - 2451545.0) / 365.25 for x in jd]
    om_u, w_u = unwrap(OM), unwrap(W)
    varpi = [a + b for a, b in zip(om_u, w_u)]
    L = unwrap([(a + b + c) % 360.0 for a, b, c in zip(om_u, w_u, MA)])
    # per un'orbita molto inclinata il nodo può essere mal definito, ma qui basta una retta
    om0, omr = linfit(yrs, om_u)
    vp0, vpr = linfit(yrs, varpi)
    L0, Lr = linfit(yrs, L)
    a = sum(A) / len(A); e = sum(EC) / len(EC); inc = sum(IN) / len(IN)
    t0 = 0.0  # J2000
    om_t0 = om0 % 360.0
    w_t0 = (vp0 - om0) % 360.0
    M0 = (L0 - vp0) % 360.0
    n_deg_day = (Lr - vpr) / 365.25   # M = L − ϖ
    # qualità: residuo medio della longitudine media
    res = sum(abs((L0 + Lr * t) - l) for t, l in zip(yrs, L)) / len(L)
    return {"a": a, "e": e, "i": inc, "node": om_t0, "peri": w_t0, "M0": M0, "epoch": 2451545.0, "n": n_deg_day,
            "nodeRate": omr, "periRate": vpr - omr, "frame": "ecl", "fitYears": [y0, y1], "fitResidualDeg": round(res, 3), "rows": len(rows)}


# ------------------------------------------------------------------------------------------------ SBDB
SMALL = [
    # id, interrogazione SBDB, tipo
    ("ceres", "1", "dwarf"), ("haumea", "136108", "dwarf"), ("makemake", "136472", "dwarf"), ("eris", "136199", "dwarf"), ("sedna", "90377", "dwarf"),
    ("gonggong", "225088", "dwarf"), ("quaoar", "50000", "dwarf"), ("orcus", "90482", "dwarf"),
    ("halley", "1P", "comet"), ("hale-bopp", "C/1995 O1", "comet"), ("encke", "2P", "comet"), ("67p", "67P", "comet"),
    ("neowise", "C/2020 F3", "comet"), ("tsuchinshan-atlas", "C/2023 A3", "comet"), ("sl9", "D/1993 F2", "comet"),
    ("oumuamua", "1I", "interstellar"), ("borisov", "2I", "interstellar"), ("atlas3i", "3I", "interstellar"),
    ("vesta", "4", "asteroid"), ("pallas", "2", "asteroid"), ("psyche", "16", "asteroid"), ("eros", "433", "asteroid"), ("bennu", "101955", "asteroid"),
    ("ryugu", "162173", "asteroid"), ("apophis", "99942", "asteroid"), ("didymos", "65803", "asteroid"), ("arrokoth", "486958", "asteroid"), ("chariklo", "10199", "asteroid"),
]


def sbdb(sstr):
    d = json.loads(get("https://ssd-api.jpl.nasa.gov/sbdb.api?" + q({"sstr": sstr, "full-prec": "1", "phys-par": "1", "discovery": "1"})))
    if "orbit" not in d:
        raise RuntimeError("SBDB senza orbita per " + sstr + ": " + json.dumps(d)[:300])
    o = d["orbit"]
    el = {e["name"]: e.get("value") for e in o.get("elements", [])}
    f = lambda k: float(el[k]) if el.get(k) is not None else None  # noqa
    AU = 149597870.7
    e = f("e")
    a = f("a")
    q_au = f("q")
    out = {"a": (a if a is not None else q_au / (1 - e)) * AU, "e": e, "q": q_au * AU, "i": f("i"), "node": f("om"), "peri": f("w"), "M0": f("ma"),
           "epoch": float(o["epoch"]), "n": f("n"), "frame": "ecl"}
    phys = {}
    for p in d.get("phys_par", []) or []:
        try:
            phys[p["name"]] = {"value": p.get("value"), "units": p.get("units"), "ref": p.get("ref")}
        except Exception:  # noqa
            pass
    obj = d.get("object", {})
    return {"el": out, "phys": phys, "discovery": d.get("discovery"), "object": {"fullname": obj.get("fullname"), "kind": obj.get("kind"), "des": obj.get("des"),
            "orbit_class": (obj.get("orbit_class") or {}).get("name"), "spkid": obj.get("spkid")}, "orbit": {"moid": o.get("moid"), "rms": o.get("rms"), "data_arc": o.get("data_arc"), "n_obs_used": o.get("n_obs_used"), "producer": o.get("producer"), "source": o.get("source")}}


# ------------------------------------------------------------------------------------------------ sonde
PROBES = [
    # id, spkid, inizio, fine, passo (d)
    ("voyager1", "-31", "1977-09-06", "2030-01-01", 20), ("voyager2", "-32", "1977-08-21", "2030-01-01", 20),
    ("pioneer10", "-23", "1972-03-04", "2030-01-01", 30), ("pioneer11", "-24", "1973-04-07", "2030-01-01", 30),
    ("newhorizons", "-98", "2006-01-20", "2032-01-01", 15),
    ("jwst", "-170", "2021-12-26", "2032-01-01", 4),
    ("europaclipper", "-159", "2024-10-15", "2032-01-01", 4),
    ("juice", "-121", "2023-04-15", "2032-01-01", 4),
    ("parker", "-96", "2018-08-13", "2026-12-20", 0.05),
]


def probe_table(spk, t0, t1, step):
    txt = horizons({"COMMAND": f"'{spk}'", "CENTER": "'500@10'", "EPHEM_TYPE": "'VECTORS'", "VEC_TABLE": "'2'", "REF_SYSTEM": "'ICRF'", "REF_PLANE": "'FRAME'", "OUT_UNITS": "'KM-S'",
                    "START_TIME": f"'{t0}'", "STOP_TIME": f"'{t1}'", "STEP_SIZE": f"'{step} d'" if step >= 1 else f"'{int(step * 1440)} m'"})
    rows = parse_table(txt)
    jd = [float(r[0]) for r in rows]
    p, v = [], []
    for r in rows:
        p += [float(r[2]), float(r[3]), float(r[4])]
        v += [float(r[5]), float(r[6]), float(r[7])]
    return jd, p, v


def sig(x, n=8):
    return float(f"{x:.{n}g}")


def main():
    only = None
    if "--only" in sys.argv:
        only = sys.argv[sys.argv.index("--only") + 1]
    data = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}
    data.setdefault("meta", {})
    data["meta"].update({"built": time.strftime("%Y-%m-%d"), "source": "NASA/JPL Solar System Dynamics (SBDB, Horizons)", "license": "dominio pubblico (NASA/JPL)"})
    if only in (None, "moons"):
        moons = {}
        for mid, spk, center, step in MOONS:
            try:
                moons[mid] = moon_elements(mid, spk, center, step)
                print("luna", mid, "ok", moons[mid]["rows"], "righe, residuo", moons[mid]["fitResidualDeg"], "°")
            except Exception as e:  # noqa
                print("luna", mid, "ERRORE", str(e)[:200])
        data["moons"] = moons
    if only in (None, "small"):
        small = {}
        for sid, sstr, kind in SMALL:
            try:
                r = sbdb(sstr)
                r["kind"] = kind
                small[sid] = r
                print("piccolo", sid, "ok", r["object"].get("fullname"))
            except Exception as e:  # noqa
                print("piccolo", sid, "ERRORE", str(e)[:200])
        data["small"] = small
    if only in (None, "probes"):
        probes = {}
        for pid, spk, t0, t1, step in PROBES:
            ok = False
            for end in (t1, "2028-01-01", "2026-12-31", "2026-06-01"):
                try:
                    jd, p, v = probe_table(spk, t0, end, step)
                    ok = True
                    break
                except Exception as e:  # noqa
                    last = str(e)[:160]
            if not ok:
                print("sonda", pid, "ERRORE", last)
                continue
            probes[pid] = {"jd": [sig(x, 10) for x in jd], "p": [sig(x) for x in p], "v": [sig(x, 7) for x in v], "span": [t0, end], "stepDays": step}
            print("sonda", pid, "ok", len(jd), "punti", t0, "→", end)
        data["probes"] = probes
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
    print("scritto", OUT, os.path.getsize(OUT) // 1024, "KB")


if __name__ == "__main__":
    main()
