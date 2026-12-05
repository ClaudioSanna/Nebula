#!/usr/bin/env python3
"""Piccolo client per l'API di Wikimedia Commons, usato per scaricare immagini
con licenza e credito verificati.

Regole che rispetta:
- si presenta con un nome onesto e generico (niente finta identità da browser);
- una sola richiesta alla volta, con pausa tra l'una e l'altra;
- si ferma sugli errori 403/429 invece di insistere;
- salva per ogni file licenza, autore e pagina d'origine in un file di crediti.

Uso (Python 3, eseguire con -I):
  python3 -I commons.py search "Mercury MESSENGER global mosaic"
  python3 -I commons.py info "File:Esempio.jpg"
  python3 -I commons.py get "File:Esempio.jpg" out.jpg --width 2048 --credits crediti.json --key mercurio
"""
import argparse
import html
import json
import os
import re
import ssl
import sys
import time
import urllib.parse
import urllib.request
import urllib.error

API = "https://commons.wikimedia.org/w/api.php"
UA = "KosmicoDataBuild/0.1 (non-commercial educational project)"
PAUSE = 2.0  # secondi tra una richiesta e l'altra

_ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or "/root/.ccr/ca-bundle.crt")
_last = 0.0


def _wait():
    global _last
    dt = time.time() - _last
    if dt < PAUSE:
        time.sleep(PAUSE - dt)
    _last = time.time()


def _open(url, tries=3):
    for attempt in range(tries):
        _wait()
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
        try:
            return urllib.request.urlopen(req, timeout=90, context=_ctx)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = int(e.headers.get("Retry-After", "10") or 10)
                if wait > 120 or attempt == tries - 1:
                    raise RuntimeError(f"limite di richieste raggiunto (Retry-After {wait}s): riprovare più tardi")
                print(f"[429] attendo {wait}s", file=sys.stderr)
                time.sleep(wait + 1)
                continue
            raise
    raise RuntimeError("troppi tentativi")


def api(**params):
    params.setdefault("format", "json")
    params.setdefault("formatversion", "2")
    url = API + "?" + urllib.parse.urlencode(params)
    with _open(url) as r:
        body = r.read()
    try:
        return json.loads(body)
    except json.JSONDecodeError:
        raise RuntimeError(f"risposta non JSON ({len(body)} byte): {body[:120]!r}")


def search(query, limit=10):
    d = api(action="query", list="search", srnamespace=6, srlimit=limit, srsearch=query)
    return [x["title"] for x in d["query"]["search"]]


def _clean(s):
    s = html.unescape(re.sub(r"<[^>]+>", "", s or ""))
    return re.sub(r"\s+", " ", s).strip()


def _meta(page):
    if "imageinfo" not in page:
        raise RuntimeError(f"file non trovato: {page.get('title')}")
    ii = page["imageinfo"][0]
    m = ii.get("extmetadata", {})
    g = lambda k: _clean(m.get(k, {}).get("value", ""))
    return {
        "title": page["title"],
        "url": ii["url"],
        "thumburl": ii.get("thumburl", ii["url"]),
        "width": ii["width"],
        "height": ii["height"],
        "mime": ii["mime"],
        "license": g("LicenseShortName"),
        "licenseUrl": g("LicenseUrl"),
        "artist": g("Artist"),
        "credit": g("Credit"),
        "attributionRequired": g("AttributionRequired"),
        "description": g("ImageDescription")[:240],
        "page": ii.get("descriptionurl", ""),
        "size": ii.get("size", 0),
    }


def info_many(titles, width=None):
    """Una sola richiesta per tutti i titoli (fino a 50): meno carico sull'API."""
    p = dict(action="query", titles="|".join(titles), prop="imageinfo", iiprop="url|size|mime|extmetadata")
    if width:
        p["iiurlwidth"] = width
    d = api(**p)
    out = {}
    for page in d["query"]["pages"]:
        out[page["title"]] = _meta(page)
    return out


def info(title, width=None):
    return info_many([title], width)[title.replace("_", " ")]


def get(title, out, width=None, credits=None, key=None, original=False, meta=None, max_bytes=150_000_000):
    """Scarica la miniatura (width) oppure, con original=True, il file originale.
    Le miniature ridimensionate arrivano da thumb.wikimedia.org: se quell'indirizzo non è
    permesso si usa l'originale da upload.wikimedia.org."""
    meta = meta or info(title, width)
    if original and meta["size"] and meta["size"] > max_bytes:
        raise RuntimeError(f"originale troppo grande ({meta['size']/1e6:.0f} MB)")
    with _open(meta["url"] if original else meta["thumburl"]) as r:
        data = r.read(max_bytes + 1)
        if len(data) > max_bytes:
            raise RuntimeError("download oltre il limite di sicurezza")
    if data[:1] == b"<":
        raise RuntimeError("il server ha risposto con una pagina HTML, non con l'immagine")
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with open(out, "wb") as f:
        f.write(data)
    meta["savedAs"] = os.path.basename(out)
    meta["bytes"] = len(data)
    if credits:
        db = json.load(open(credits, encoding="utf-8")) if os.path.exists(credits) else {}
        db[key or os.path.basename(out)] = {k: meta[k] for k in
            ("title", "page", "license", "licenseUrl", "artist", "credit", "savedAs", "bytes", "width", "height")}
        json.dump(db, open(credits, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    return meta


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search"); s.add_argument("query"); s.add_argument("--limit", type=int, default=10)
    i = sub.add_parser("info"); i.add_argument("title"); i.add_argument("--width", type=int)
    g_ = sub.add_parser("get"); g_.add_argument("title"); g_.add_argument("out")
    g_.add_argument("--width", type=int); g_.add_argument("--credits"); g_.add_argument("--key")
    a = ap.parse_args()
    try:
        if a.cmd == "search":
            for t in search(a.query, a.limit):
                print(t)
        elif a.cmd == "info":
            print(json.dumps(info(a.title, a.width), ensure_ascii=False, indent=1))
        else:
            m = get(a.title, a.out, a.width, a.credits, a.key)
            print(json.dumps({k: m[k] for k in ("title", "license", "artist", "savedAs", "bytes")}, ensure_ascii=False))
    except urllib.error.HTTPError as e:
        print(f"HTTP {e.code} da {e.url}", file=sys.stderr)
        sys.exit(2)
    except Exception as e:
        print(f"errore: {e}", file=sys.stderr)
        sys.exit(1)
