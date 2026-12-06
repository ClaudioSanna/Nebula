"""Mini libreria: cerchi della serie aurea -> booleane -> percorsi SVG fatti SOLO di archi esatti."""
import math
import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union

PHI = (1 + 5 ** 0.5) / 2
U = 1000.0


def R(n):
    """n-esimo raggio della serie aurea: U / phi^n"""
    return U / PHI ** n


class Circle:
    def __init__(self, name, cx, cy, r, n=None):
        self.name, self.cx, self.cy, self.r, self.n = name, float(cx), float(cy), float(r), n

    @property
    def c(self):
        return np.array([self.cx, self.cy])

    def pt(self, deg):
        a = math.radians(deg)
        return np.array([self.cx + self.r * math.cos(a), self.cy + self.r * math.sin(a)])

    def poly(self, N=1440):
        a = np.linspace(0, 2 * math.pi, N, endpoint=False)
        return Polygon(np.c_[self.cx + self.r * np.cos(a), self.cy + self.r * np.sin(a)])


def tangent_in(name, big, n, deg):
    """cerchio di raggio R(n), tangente internamente a 'big' nel punto a angolo deg (schermo, y verso il basso)"""
    r = R(n)
    a = math.radians(deg)
    d = big.r - r
    return Circle(name, big.cx + d * math.cos(a), big.cy + d * math.sin(a), r, n)


def through(name, n, p, q, side=+1):
    """cerchio di raggio R(n) passante per i punti p e q. side=+1: centro a destra di p->q (schermo), -1: a sinistra"""
    r = R(n)
    p, q = np.array(p, float), np.array(q, float)
    m = (p + q) / 2
    d = q - p
    L = np.hypot(*d)
    h = math.sqrt(max(r * r - (L / 2) ** 2, 0))
    nrm = np.array([-d[1], d[0]]) / L   # ruotato di +90° nello schermo (y giù) -> a destra di p->q
    c = m + side * h * nrm
    return Circle(name, c[0], c[1], r, n)


def inter(c1, c2):
    """punti di intersezione di due cerchi (lista di 0,1,2 punti)"""
    d = np.hypot(*(c2.c - c1.c))
    if d > c1.r + c2.r + 1e-9 or d < abs(c1.r - c2.r) - 1e-9 or d == 0:
        return []
    a = (c1.r ** 2 - c2.r ** 2 + d ** 2) / (2 * d)
    h2 = c1.r ** 2 - a ** 2
    h = math.sqrt(max(h2, 0))
    u = (c2.c - c1.c) / d
    p = c1.c + a * u
    nrm = np.array([-u[1], u[0]])
    if h < 1e-6:
        return [p]
    return [p + h * nrm, p - h * nrm]


def sector(c, deg1, deg2, N=600):
    a = np.radians(np.linspace(deg1, deg2, N))
    pts = [tuple(c.c)] + list(zip(c.cx + c.r * np.cos(a), c.cy + c.r * np.sin(a)))
    return Polygon(pts)


def lens(c1, c2):
    return c1.poly().intersection(c2.poly())


# ---------------------------------------------------------------- poligono -> archi esatti
def _unwrap_sweep(angs):
    d = np.diff(angs)
    d = (d + math.pi) % (2 * math.pi) - math.pi
    return d.sum()


def poly_to_arcs(geom, circles, tol=0.06, verbose=True):
    """Ritorna lista di anelli; ogni anello = lista di archi dict(circle, p0, p1, sweep_deg, ang0, ang1)"""
    if geom.geom_type == "Polygon":
        polys = [geom]
    else:
        polys = [g for g in geom.geoms if g.geom_type == "Polygon"]
    rings_out = []
    for pg in polys:
        for ring in [pg.exterior] + list(pg.interiors):
            pts = np.array(ring.coords)[:-1]
            n = len(pts)
            # insieme di cerchi su cui giace ogni vertice
            on = []
            for p in pts:
                s = set()
                for k, c in enumerate(circles):
                    if abs(math.hypot(p[0] - c.cx, p[1] - c.cy) - c.r) < tol:
                        s.add(k)
                on.append(s)
            # cerchio di ogni spigolo
            edge_c = []
            prev = None
            for i in range(n):
                common = on[i] & on[(i + 1) % n]
                if prev in common:
                    pick = prev
                elif common:
                    pick = sorted(common)[0]
                else:
                    pick = None
                edge_c.append(pick)
                prev = pick if pick is not None else prev
            if None in edge_c:
                bad = [i for i, e in enumerate(edge_c) if e is None]
                if verbose:
                    print("  ! spigoli non su cerchio:", len(bad), "es.", pts[bad[0]].round(1))
                # assegna al vicino
                for i in bad:
                    j = (i - 1) % n
                    while edge_c[j] is None:
                        j = (j - 1) % n
                    edge_c[i] = edge_c[j]
            # ruota l'indice di partenza in modo che inizi a un cambio di cerchio
            start = 0
            for i in range(n):
                if edge_c[i] != edge_c[i - 1]:
                    start = i
                    break
            order = [(start + i) % n for i in range(n)]
            runs = []
            for i in order:
                if runs and runs[-1]["k"] == edge_c[i]:
                    runs[-1]["idx"].append(i)
                else:
                    runs.append({"k": edge_c[i], "idx": [i]})
            # un anello con un solo run = cerchio intero
            arcs = []
            m = len(runs)
            for ri, run in enumerate(runs):
                c = circles[run["k"]]
                idx = run["idx"]
                vs = [pts[i] for i in idx] + [pts[(idx[-1] + 1) % n]]
                angs = np.array([math.atan2(v[1] - c.cy, v[0] - c.cx) for v in vs])
                sw = _unwrap_sweep(angs)
                arcs.append(dict(k=run["k"], circle=c, vs=vs, sweep=sw, p0=vs[0], p1=vs[-1]))
            # aggancia gli estremi alle intersezioni esatte
            if m > 1:
                for ri in range(m):
                    a, b = arcs[ri], arcs[(ri + 1) % m]
                    ps = inter(a["circle"], b["circle"])
                    if ps:
                        q = min(ps, key=lambda z: math.hypot(*(z - a["p1"])))
                        if math.hypot(*(q - a["p1"])) < 2.0:
                            a["p1"] = q
                            b["p0"] = q
                    else:
                        # tangenti numericamente: punto di tangenza lungo la linea dei centri
                        c1, c2 = a["circle"], b["circle"]
                        dvec = c2.c - c1.c
                        L = np.hypot(*dvec)
                        if L > 0:
                            uvec = dvec / L
                            q1 = c1.c + c1.r * uvec
                            q2 = c1.c - c1.r * uvec
                            q = min([q1, q2], key=lambda z: math.hypot(*(z - a["p1"])))
                            a["p1"] = q
                            b["p0"] = q
            for a in arcs:
                c = a["circle"]
                a["ang0"] = math.degrees(math.atan2(a["p0"][1] - c.cy, a["p0"][0] - c.cx))
                a["ang1"] = math.degrees(math.atan2(a["p1"][1] - c.cy, a["p1"][0] - c.cx))
                a["sweep_deg"] = math.degrees(a["sweep"])
            rings_out.append(arcs)
    return rings_out


def arcs_to_path(rings, nd=2):
    def f(v):
        t = f"{v:.{nd}f}"
        if "." in t:
            t = t.rstrip("0").rstrip(".")
        return "0" if t in ("-0", "") else t
    out = []
    for arcs in rings:
        if len(arcs) == 1 and abs(arcs[0]["sweep_deg"]) > 359:
            c = arcs[0]["circle"]
            out.append(f"M{f(c.cx - c.r)} {f(c.cy)}a{f(c.r)} {f(c.r)} 0 1 0 {f(2*c.r)} 0a{f(c.r)} {f(c.r)} 0 1 0 {f(-2*c.r)} 0Z")
            continue
        d = f"M{f(arcs[0]['p0'][0])} {f(arcs[0]['p0'][1])}"
        for a in arcs:
            large = 1 if abs(a["sweep_deg"]) > 180 else 0
            sweepflag = 1 if a["sweep_deg"] > 0 else 0
            d += f"A{f(a['circle'].r)} {f(a['circle'].r)} 0 {large} {sweepflag} {f(a['p1'][0])} {f(a['p1'][1])}"
        out.append(d + "Z")
    return "".join(out)
