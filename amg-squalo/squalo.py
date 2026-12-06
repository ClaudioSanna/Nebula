"""Squalo costruito solo con cerchi della serie aurea R(n) = 1000 / phi^n.

Uso:  python3 squalo.py        ->  scrive squalo-aureo.svg, squalo-aureo-costruzione.svg, cerchi-aurei.md
Servono: numpy, shapely
"""
import math
import numpy as np
from shapely.geometry import Point
from shapely.ops import unary_union

from goldlib import PHI, R, Circle, tangent_in, through, inter, sector, poly_to_arcs, arcs_to_path

# ------------------------------------------------------------------ parametri di disegno
# (coordinate di lavoro, y verso il basso; alla fine tutto viene riportato all'angolo in alto a sinistra del disegno)
P = dict(
    # dorso: catena di cerchi tangenti internamente  T(R1) - B1(R0) - B2(R1) - B3(R3)
    B1=(1100, 1195), thT=-116.6, th2=-85.4, th3=-80, n3=3,
    # ventre (R1) e bocca (R1)
    tail=(408, 508), throat=(845, 347), MoC=(1250, 905),
    # pinna dorsale
    finTip=(612, 68), finFront=(975, 181), finBack=(664, 268), finGap=8,
    # branchie: 7 cerchi R5 in fila, passi alternati R7 (bianco) / R8 (nero); lame tagliate R7 sotto la bocca
    gn=5, gw=7, gb=8, hang=7, g0=(958, 250), gang=-8,
    # occhio = vesica di due cerchi R4
    en=4, ed=274, eye=(1198, 252), eang=18,
    # pettorale: R4 e R0
    pecTip=(762, 452), pecBase=(890, 300), pn1=4, pn2=0,
    # mandibola: R3 e R0
    jawL=(963, 440), jawR=(1278, 346), jn1=3, jn2=0,
    # zanna: R5 e R3
    fangTip=(1290, 352), fn1=5, fn2=3,
)

ROLE = {}


def build(P):
    C = {}

    def add(c, role=""):
        C[c.name] = c
        ROLE[c.name] = role
        return c

    def rot(v, deg):
        a = math.radians(deg)
        return np.array([v[0] * math.cos(a) - v[1] * math.sin(a), v[0] * math.sin(a) + v[1] * math.cos(a)])

    def pick(g, p):
        if g.geom_type == "Polygon":
            return g
        for q in g.geoms:
            if q.contains(Point(p)):
                return q
        return max(g.geoms, key=lambda z: z.area)

    # ---------------- dorso
    B1 = add(Circle("B1", *P["B1"], R(0), 0), "dorso (curva grande)")
    T = add(tangent_in("T", B1, 1, P["thT"]), "dorso verso la coda, tangente a B1")
    B2 = add(tangent_in("B2", B1, 1, P["th2"]), "dorso verso la testa, tangente a B1")
    B3 = add(tangent_in("B3", B2, P["n3"], P["th3"]), "muso, tangente a B2")
    # ---------------- ventre e bocca (morsi)
    V = add(through("V", 1, P["tail"], P["throat"], +1), "ventre (bordo interno della mezzaluna)")
    M = add(Circle("M", P["MoC"][0], P["MoC"][1], R(1), 1), "linea della bocca")
    nose = max(inter(B3, M), key=lambda q: q[0])
    # ---------------- pinna dorsale
    FB = add(Circle("FB", B1.cx, B1.cy, R(0) + R(P["finGap"]), None), "base pinna: concentrico a B1, scostato di R8")
    FL = add(through("FL", 1, P["finTip"], P["finFront"], +1), "pinna: bordo d'attacco")
    FT = add(through("FT", 4, P["finTip"], P["finBack"], +1), "pinna: bordo di fuga")
    fin = pick(FL.poly().difference(FT.poly()).difference(FB.poly()), (780, 150))
    # ---------------- corpo
    parts = [sector(B1, P["thT"], P["th2"]), T.poly(), sector(B2, P["th2"], P["th3"]), B3.poly()]
    body = unary_union(parts).difference(V.poly()).difference(M.poly())
    # pettorale
    pP, pQ = np.array(P["pecTip"]), np.array(P["pecBase"])
    p1 = add(through("P1", P["pn1"], pP, pQ, -1), "pettorale: bordo curvo")
    p2 = add(through("P2", P["pn2"], pP, pQ, +1), "pettorale: bordo quasi dritto")
    body = unary_union([body, p1.poly().intersection(p2.poly())])
    # branchie
    rho = R(P["gn"])
    dirv = rot(np.array([1.0, 0.0]), P["gang"])
    steps = [R(P["gw"]), R(P["gb"])] * 3
    nvec = np.array([dirv[1], -dirv[0]])
    h = math.sqrt(rho ** 2 - steps[0] ** 2 / 4)
    c0 = np.array(P["g0"]) - dirv * steps[0] / 2 - nvec * h
    pos = [c0]
    for st in steps:
        pos.append(pos[-1] + dirv * st)
    G = [add(Circle(f"G{k}", *pos[k], rho, P["gn"]), "branchie: catena di 7 cerchi uguali") for k in range(7)]
    clip = add(Circle("Gt", M.cx, M.cy, M.r - R(P["hang"]), None), "taglio delle lame: concentrico a M, più piccolo di R7")
    slashes = [G[i].poly().difference(G[i + 1].poly()) for i in (1, 3, 5)]
    slashes = [s.difference(clip.poly()) for s in slashes]
    cuts = [G[i].poly().difference(G[i + 1].poly()) for i in (0, 2, 4)]
    body = unary_union([body] + slashes)
    for w in cuts:
        body = body.difference(w)
    # occhio
    er, ed = R(P["en"]), P["ed"]
    ec = np.array(P["eye"])
    nrm = rot(np.array([0, 1.0]), P["eang"])
    e1 = add(Circle("E1", *(ec + nrm * ed / 2), er, P["en"]), "occhio (vesica con E2)")
    e2 = add(Circle("E2", *(ec - nrm * ed / 2), er, P["en"]), "occhio (vesica con E1)")
    body = body.difference(e1.poly().intersection(e2.poly()))
    # ---------------- mandibola e zanna
    jA, jB = np.array(P["jawL"]), np.array(P["jawR"])
    j1 = add(through("J1", P["jn1"], jA, jB, -1), "mandibola: bordo inferiore")
    j2 = add(through("J2", P["jn2"], jA, jB, -1), "mandibola: bordo superiore")
    jaw = j1.poly().difference(j2.poly())
    fF = np.array(P["fangTip"])
    f1 = add(through("F1", P["fn1"], nose, fF, +1), "zanna: bordo esterno")
    f2 = add(through("F2", P["fn2"], nose, fF, +1), "zanna: bordo interno")
    fang = f1.poly().difference(f2.poly())

    shapes = {
        "pinna": fin,
        "corpo": pick(body, (800, 330)),
        "mandibola": pick(jaw, (1120, 400)),
        "zanna": pick(fang, (1340, 300)),
    }
    return shapes, C, nose


def finalize():
    shapes, C, nose = build(P)
    circles = list(C.values())
    rings = {k: poly_to_arcs(g, circles, verbose=True) for k, g in shapes.items()}
    xs, ys = [], []
    for k, g in shapes.items():
        b = g.bounds
        xs += [b[0], b[2]]
        ys += [b[1], b[3]]
    x0, y0 = min(xs), min(ys)
    return shapes, C, circles, rings, (x0, y0, max(xs) - x0, max(ys) - y0), nose


if __name__ == "__main__":
    shapes, C, circles, rings, bbox, nose = finalize()
    print("bbox", [round(v, 1) for v in bbox])
    for k, r in rings.items():
        print(k, "anelli:", len(r), "archi:", sum(len(x) for x in r))


# ====================================================================== uscite
LV = ["#1f4fd8", "#e03e36", "#12a06a", "#f2a100", "#8e44ad", "#00a3b4", "#d81b78", "#6b6f76", "#9c7a45", "#3a3f47"]
FONT = "Helvetica Neue, Helvetica, Arial, sans-serif"


class _C:  # cerchio trasformato (serve ad arcs_to_path)
    def __init__(self, cx, cy, r):
        self.cx, self.cy, self.r = cx, cy, r


def transform_rings(rings, fx, fy, k):
    out = []
    for arcs in rings:
        na = []
        for a in arcs:
            c = a["circle"]
            x0, y0 = fx(c.cx, c.cy)
            na.append(dict(circle=_C(x0, y0, c.r * k), p0=np.array(fx(*a["p0"])), p1=np.array(fx(*a["p1"])),
                           sweep_deg=a["sweep_deg"], ang0=a["ang0"], ang1=a["ang1"], k=a["k"], orig=c))
        out.append(na)
    return out


def svg_clean(rings, bbox, pad=60):
    x0, y0, w, h = bbox
    fx = lambda x, y: (x - x0, y - y0)
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {w + 2 * pad:.2f} {h + 2 * pad:.2f}" width="{w + 2 * pad:.0f}" height="{h + 2 * pad:.0f}">\n'
    s += "<title>Squalo - costruzione aurea (solo archi di cerchio)</title>\n"
    for name, rg in rings.items():
        d = arcs_to_path(transform_rings(rg, fx, fx, 1.0))
        s += f'<g id="{name}"><path d="{d}" fill="#111111" fill-rule="evenodd"/></g>\n'
    return s + "</svg>\n"


def golden_squares(w=1618.034, h=1000.0, n=9):
    """suddivisione del rettangolo aureo: lista di (livello, quadrato, centro, inizio, fine) dell'arco di spirale"""
    x, y = 0.0, 0.0
    out = []
    for i in range(n):
        s = min(w, h)
        side = i % 4
        if side == 0:      # quadrato a sinistra
            sq = (x, y); c = (x + s, y + s); a = (x, y + s); b = (x + s, y); x += s; w -= s
        elif side == 1:    # in alto
            sq = (x, y); c = (x, y + s); a = (x, y); b = (x + s, y + s); y += s; h -= s
        elif side == 2:    # a destra
            sq = (x + w - s, y); c = (x + w - s, y); a = (x + w, y); b = (x + w - s, y + s); w -= s
        else:              # in basso
            sq = (x, y + h - s); c = (x + s, y + h - s); a = (x + s, y + h); b = (x, y + h - s); h -= s
        out.append((i, sq, s, c, a, b))
    return out


USO = [
    "dorso B1 · pettorale P2 · mandibola J2",
    "coda T · testa B2 · ventre V · bocca M · pinna FL",
    "distanza fra i centri della catena del dorso",
    "muso B3 · mandibola J1 · zanna F2",
    "occhio E1+E2 · pinna FT · pettorale P1",
    "branchie G0–G6 · zanna F1",
    "passo delle branchie (R7 + R8)",
    "passo bianco · taglio delle lame",
    "passo nero · fessura pinna/dorso",
    "—",
]


def svg_sheet(circles, C, rings, bbox, nose):
    SW, SH = 2000, 1330
    K = 1.5
    x0, y0, w, h = bbox
    OX, OY = (SW - w * K) / 2, 205
    fx = lambda x, y: (OX + (x - x0) * K, OY + (y - y0) * K)
    CL = (0, 150, SW, 790)   # zona di costruzione (clip)
    lvcol = lambda c: LV[c.n] if c.n is not None else "#7a7f88"
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SW} {SH}" width="{SW}" height="{SH}" font-family="{FONT}">\n'
    s += f'<rect width="{SW}" height="{SH}" fill="#ffffff"/>\n'
    s += f'<defs><clipPath id="zona"><rect x="{CL[0]}" y="{CL[1]}" width="{CL[2]}" height="{CL[3]}"/></clipPath></defs>\n'
    # titolo
    s += f'<text x="80" y="82" font-size="46" font-weight="700" fill="#111">Squalo · costruzione aurea</text>\n'
    s += f'<text x="80" y="122" font-size="23" fill="#444">Ogni curva è un arco di cerchio. Ogni raggio è R(n) = 1000 ÷ φⁿ, con φ = 1,618034</text>\n'
    s += '<g clip-path="url(#zona)">\n'
    # cerchi interi (tenui)
    s += '<g fill="none" stroke-width="1.3" opacity="0.42">\n'
    for c in circles:
        cx, cy = fx(c.cx, c.cy)
        s += f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{c.r * K:.1f}" stroke="{lvcol(c)}"/>\n'
    s += '</g>\n'
    # linee dei centri della catena del dorso
    s += '<g stroke="#222" stroke-width="1.2" stroke-dasharray="7 6" opacity="0.55" fill="none">\n'
    b1 = C["B1"]
    for nm in ("T", "B2"):
        c = C[nm]
        v = c.c - b1.c
        v = v / np.hypot(*v)
        p = b1.c + v * b1.r
        a, b = fx(*b1.c), fx(*p)
        s += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}"/>\n'
    b2, b3 = C["B2"], C["B3"]
    v = (b3.c - b2.c) / np.hypot(*(b3.c - b2.c))
    p = b2.c + v * b2.r
    a, b = fx(*b2.c), fx(*p)
    s += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}"/>\n'
    s += '</g>\n'
    # forme (velo) + archi usati (spessi, a colori)
    for name, rg in rings.items():
        tr = transform_rings(rg, fx, fx, K)
        d = arcs_to_path(tr)
        s += f'<path d="{d}" fill="#111" fill-opacity="0.20" fill-rule="evenodd" stroke="none"/>\n'
    for name, rg in rings.items():
        for arcs in transform_rings(rg, fx, fx, K):
            for a in arcs:
                col = lvcol(a["orig"])
                large = 1 if abs(a["sweep_deg"]) > 180 else 0
                sw = 1 if a["sweep_deg"] > 0 else 0
                r = a["circle"].r
                s += (f'<path d="M{a["p0"][0]:.2f} {a["p0"][1]:.2f}A{r:.2f} {r:.2f} 0 {large} {sw} {a["p1"][0]:.2f} {a["p1"][1]:.2f}" '
                      f'fill="none" stroke="{col}" stroke-width="3.6" stroke-linecap="round"/>\n')
    # punti di tangenza della catena del dorso
    for nm, other in (("T", "B1"), ("B2", "B1"), ("B3", "B2")):
        big, small = C[other], C[nm]
        v = (small.c - big.c) / np.hypot(*(small.c - big.c))
        p = big.c + v * big.r
        q = fx(*p)
        s += f'<circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="7" fill="#fff" stroke="#111" stroke-width="2.4"/>\n'
    # centri visibili
    for c in circles:
        cx, cy = fx(c.cx, c.cy)
        if CL[0] + 5 < cx < CL[0] + CL[2] - 5 and CL[1] + 5 < cy < CL[1] + CL[3] - 5 and c.name not in ("G1", "G2", "G3", "G4", "G5", "G6"):
            col = lvcol(c)
            s += (f'<g stroke="{col}" stroke-width="2"><line x1="{cx-7:.1f}" y1="{cy:.1f}" x2="{cx+7:.1f}" y2="{cy:.1f}"/>'
                  f'<line x1="{cx:.1f}" y1="{cy-7:.1f}" x2="{cx:.1f}" y2="{cy+7:.1f}"/></g>\n')
    # etichette (una per cerchio, sull'arco usato più lungo)
    best = {}
    for name, rg in rings.items():
        for arcs in transform_rings(rg, fx, fx, K):
            for a in arcs:
                o = a["orig"]
                L = abs(a["sweep_deg"]) * a["circle"].r
                if o.name not in best or L > best[o.name][0]:
                    best[o.name] = (L, a)
    custom = {"G0": "G0–G6 · R5 = 90", "E1": "E1+E2 · R4 = 146"}
    MANUAL = {"B1": (900, 478), "G0": (1270, 628), "M": (1445, 586), "J1": (1350, 836)}
    skip = {"G1", "G2", "G3", "G4", "G5", "G6", "E2", "P2", "J2", "F2", "FB"}
    for nm, (L, a) in best.items():
        if nm in skip:
            continue
        o = a["orig"]
        mid = a["ang0"] + a["sweep_deg"] / 2
        if o.name == "Gt":
            continue
        ca = a["circle"]
        if nm in MANUAL:
            txt = custom.get(nm) or f"{nm} · R{o.n} = {o.r:.0f}"
            s += (f'<text x="{MANUAL[nm][0]}" y="{MANUAL[nm][1]}" font-size="21" font-weight="700" fill="{lvcol(o)}" text-anchor="middle" '
                  f'stroke="#fff" stroke-width="6" paint-order="stroke" stroke-linejoin="round">{txt}</text>\n')
            continue
        dirx, diry = math.cos(math.radians(mid)), math.sin(math.radians(mid))
        off = 20 if L > 80 else 28
        lx, ly = ca.cx + (ca.r + off) * dirx, ca.cy + (ca.r + off) * diry
        if not (CL[0] + 90 < lx < CL[0] + CL[2] - 140 and CL[1] + 20 < ly < CL[1] + CL[3] - 10):
            continue
        txt = custom.get(nm) or (f"{nm} · R{o.n} = {o.r:.0f}" if o.n is not None else nm)
        anchor = "middle"
        s += (f'<text x="{lx:.1f}" y="{ly:.1f}" font-size="21" font-weight="700" fill="{lvcol(o)}" text-anchor="{anchor}" '
              f'stroke="#fff" stroke-width="6" paint-order="stroke" stroke-linejoin="round">{txt}</text>\n')
    s += '</g>\n'
    # ---------- legenda
    ly0 = 975
    s += f'<line x1="80" y1="{ly0-30}" x2="{SW-80}" y2="{ly0-30}" stroke="#ddd" stroke-width="2"/>\n'
    # rettangolo aureo + spirale
    sc = 0.21
    ax, ay = 80, ly0 + 22
    s += f'<text x="{ax}" y="{ly0+4}" font-size="22" font-weight="700" fill="#111">Rettangolo aureo 1,618 : 1</text>\n'
    s += f'<rect x="{ax}" y="{ay}" width="{1618.034*sc:.1f}" height="{1000*sc:.1f}" fill="none" stroke="#999" stroke-width="1.6"/>\n'
    for i, sq, side, c, a, b in golden_squares(n=9):
        col = LV[i]
        s += f'<rect x="{ax+sq[0]*sc:.1f}" y="{ay+sq[1]*sc:.1f}" width="{side*sc:.1f}" height="{side*sc:.1f}" fill="{col}" fill-opacity="0.10" stroke="{col}" stroke-width="1.1"/>\n'
        r = side * sc
        s += (f'<path d="M{ax+a[0]*sc:.2f} {ay+a[1]*sc:.2f}A{r:.2f} {r:.2f} 0 0 1 {ax+b[0]*sc:.2f} {ay+b[1]*sc:.2f}" '
              f'fill="none" stroke="{col}" stroke-width="3"/>\n')
    s += f'<text x="{ax}" y="{ay+1000*sc+34:.0f}" font-size="19" fill="#555">il lato di ogni quadrato = un raggio della serie</text>\n'
    # tabella raggi
    tx = 560
    s += f'<text x="{tx}" y="{ly0+4}" font-size="22" font-weight="700" fill="#111">La scala dei raggi e dove si usano</text>\n'
    for n in range(10):
        yy = ly0 + 44 + n * 28.5
        s += f'<circle cx="{tx+10}" cy="{yy-7:.1f}" r="8" fill="{LV[n]}"/>\n'
        s += f'<text x="{tx+30}" y="{yy:.1f}" font-size="20" font-weight="700" fill="{LV[n]}">R{n}</text>\n'
        s += f'<text x="{tx+86}" y="{yy:.1f}" font-size="20" font-weight="700" fill="#222">{R(n):.1f}</text>\n'
        s += f'<text x="{tx+176}" y="{yy:.1f}" font-size="19" fill="#444">{USO[n]}</text>\n'
    # regole
    rx = 1310
    s += f'<text x="{rx}" y="{ly0+4}" font-size="22" font-weight="700" fill="#111">Le regole usate</text>\n'
    rules = [
        "1 · R(n) − R(n+1) = R(n+2)",
        "     1000 − 618 = 382 · 618 − 382 = 236",
        "2 · Il dorso è una sola curva: T, B1, B2, B3",
        "     tangenti, centri sempre a R2 = 382",
        "3 · Branchie: R7 + R8 = R6  (34 + 21 = 56)",
        "4 · Occhio = vesica di due cerchi R4",
        "5 · Pinna e dorso: vuoto di R8 = 21",
        "6 · Ogni forma = cerchi sommati,",
        "     sottratti o intersecati (Geometria)",
    ]
    for i, t in enumerate(rules):
        s += f'<text x="{rx}" y="{ly0+46+i*30}" font-size="20" fill="#222" xml:space="preserve">{t}</text>\n'
    s += "</svg>\n"
    return s


def md_table(circles, bbox):
    x0, y0, w, h = bbox
    rows = []
    for c in circles:
        lv = f"R{c.n}" if c.n is not None else "—"
        cx, cy = c.cx - x0, c.cy - y0
        rows.append(f"| {c.name} | {lv} | {c.r:.1f} | {cx:.1f} | {cy:.1f} | {cx - c.r:.1f} | {cy - c.r:.1f} | {ROLE.get(c.name, '')} |")
    return "\n".join(rows)


def leggimi(circles, bbox):
    x0, y0, w, h = bbox
    serie = " · ".join(f"{R(n):.0f}" for n in range(10))
    t = f"""# Squalo · costruzione aurea

Ricostruzione dello squalo del logo (senza scritte e senza onda rossa) fatta **solo con archi di cerchio**,
tutti con raggio nella serie aurea. Non è un ricalco: ho misurato l'andatura delle curve dell'originale
(il dorso è quasi un unico arco di raggio ~750 px, il bordo della pinna ~600 px, le branchie archi piccoli e concentrici)
e l'ho rifatta con cerchi della serie, quindi pinna, testa, branchie e mandibola sono diverse dall'originale.

## File
- `squalo-aureo.svg` — lo squalo pulito: 4 tracciati (`pinna`, `corpo`, `mandibola`, `zanna`), nero, solo comandi ad arco. Si apre in Affinity con File › Apri.
- `squalo-aureo.png` — anteprima.
- `squalo-aureo-costruzione.svg` / `.png` — la tavola: cerchi, centri, punti di tangenza, scala dei raggi.
- `squalo.py` + `goldlib.py` — lo script che genera tutto (`python3 squalo.py`, servono `numpy` e `shapely`). I parametri sono in cima a `squalo.py`.

## La regola
**R(n) = 1000 ÷ φⁿ**, con φ = (1 + √5) ÷ 2 = 1,618034…

Serie dei raggi: **{serie}**

Si ottiene dividendo per φ oppure sottraendo: **R(n) − R(n+1) = R(n+2)** (1000 − 618 = 382, 618 − 382 = 236…).
Per questo due cerchi tangenti di livelli consecutivi hanno i centri distanti esattamente quanto il raggio successivo.

*Etimologia:* la lettera φ fu scelta ai primi del Novecento in onore di Fidia (Φειδίας), lo scultore del Partenone
(che lui abbia davvero usato questo rapporto è però discusso). «Aurea» e «sezione aurea» vengono dal latino *sectio aurea*;
Luca Pacioli la chiamò *Divina proportione* (1509).

## Come è costruito
- **Dorso**: una sola curva continua fatta da 4 cerchi tangenti internamente, T (R1) → B1 (R0) → B2 (R1) → B3 (R3). I loro centri distano sempre R2 = 382.
- **Mezzaluna del corpo**: dorso meno due «morsi» uguali, il ventre V (R1) e la bocca M (R1).
- **Pinna**: FL (R1) bordo d'attacco, FT (R4) bordo di fuga, FB concentrico al dorso e scostato di R8 = 21 (è la fessura bianca fra pinna e dorso).
- **Branchie**: 7 cerchi uguali (R5) in fila; i passi alternati sono R7 (bianco) e R8 (nero), e R7 + R8 = R6. Le lame nere sono tagliate da un cerchio concentrico alla bocca, più piccolo di R7.
- **Occhio**: vesica piscis, l'intersezione di due cerchi R4.
- **Pettorale**: R4 con R0. **Mandibola**: R3 con R0. **Zanna**: R5 con R3.

Gli angoli di tangenza (−116,6° · −85,4° · −80°) e i punti da cui passano gli archi (punta della pinna, coda, ecc.)
sono scelte di disegno: la serie aurea decide i raggi e i rapporti fra i cerchi, non ogni singola posizione.

## Tabella dei cerchi
Unità: px. Origine = angolo in alto a sinistra del disegno ({w:.0f} × {h:.0f}), y verso il basso.
In Affinity: ellisse con L = A = 2R, poi in Trasforma imposta X e Y (colonne «alto-sx»), oppure scegli il punto di riferimento al centro e usa il centro.

| Cerchio | Livello | Raggio R | Centro X | Centro Y | X alto-sx | Y alto-sx | Ruolo |
|---|---|---|---|---|---|---|---|
{md_table(circles, bbox)}

## Ricette (Geometria › Aggiungi / Sottrai / Interseca, oppure Costruttore di forme)
- **Pinna** = FL − FT − FB (tieni il pezzo fra i tre archi)
- **Mandibola** = J1 − J2 · **Zanna** = F1 − F2
- **Corpo** = (fetta di B1 fra T e B2) ∪ T ∪ (fetta di B2) ∪ B3 − V − M, poi:
  + pettorale (P1 ∩ P2) + lame (G1−G2, G3−G4, G5−G6, ognuna meno Gt) − tagli (G0−G1, G2−G3, G4−G5) − occhio (E1 ∩ E2)
- Il file SVG contiene già il risultato esatto: puoi sovrapporlo ai cerchi per controllare.
"""
    return t


def scrivi(out="."):
    import os
    shapes, C, circles, rings, bbox, nose = finalize()
    open(os.path.join(out, "squalo-aureo.svg"), "w").write(svg_clean(rings, bbox))
    open(os.path.join(out, "squalo-aureo-costruzione.svg"), "w").write(svg_sheet(circles, C, rings, bbox, nose))
    open(os.path.join(out, "LEGGIMI.md"), "w").write(leggimi(circles, bbox))
    return bbox


if __name__ == "__main__" and True:
    print("scritto", [round(v, 1) for v in scrivi(".")])
