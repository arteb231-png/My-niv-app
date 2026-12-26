"""Build props in local coordinates with plain colours: +Y up, the front of an object faces +Z.

Sizes are engine units: a grown-up is about 3 units tall, a seat 0.95, a table 1.6, a door 3.5.
"""

from functools import lru_cache

import numpy as np
from PIL import ImageColor
from scipy.interpolate import CubicSpline, PchipInterpolator

from .core import V, align, eye3, lathe, rot, roundmesh, unit

MATTE, SHINY, GLOW, LABEL, GROUND, LEAF, BRICK, TILES, PLANKS, GLASS, WATER, CLOTH, CEILING, WOODEN, METAL, BLADE, PAPER, PLASTER, SPACE = range(80, 99)
GROUNDS = "grass paving cobble asphalt sand dirt boards tiles soil floor".split()
MAX_LABELS = 256
LABELS = {}
WOODS = {"#b9804a", "#7a4a2c"}  # these colours and their shades get wood grain, the next ones look like metal
METALS = {"#4a4d5c", "#8f939f", "#c9ccd6", "#b9bdc9", "#a9adba"}


@lru_cache(None)
def ink(value):
    """A colour travels in the vertex seed: 24 bits are exact in a float32."""
    r, g, b = ImageColor.getrgb(value)[:3]
    return float(r << 16 | g << 8 | b)


@lru_cache(None)
def shade(value, k):
    """The same colour, darker (k<0) or lighter (k>0)."""
    c = np.array(ImageColor.getrgb(value)[:3], float)
    c = c * (1 + k) if k < 0 else c + (255 - c) * k
    new = "#%02x%02x%02x" % tuple(int(x + 0.5) for x in c)
    for family in (WOODS, METALS):
        if value in family:
            family.add(new)
    return new


def stuff(colour, k):
    """Wooden and metal colours choose their own material."""
    return (WOODEN if colour in WOODS else METAL if colour in METALS else k) if k in (MATTE, SHINY) else k


@lru_cache(None)
def _soft(n, m, e):
    q = roundmesh(n, m)
    q = np.where(np.abs(q) < 1e-9, 0, q)  # a rounding error to a small power is a visible dent
    q = np.sign(q) * np.abs(q) ** e
    return q


@lru_cache(None)
def _bevelled(radii, heights):
    """Round the sharp corners of a turned profile a little. Repeated points give flat caps their own crisp normals."""
    p = np.stack((radii, heights), 1)
    out = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, w = a - b, c - b
        lu, lw = np.hypot(*u), np.hypot(*w)
        if lu < 1e-3 or lw < 1e-3:
            out.append(b)
            continue
        if u @ w / (lu * lw) < -0.92:  # almost straight
            out.append(b)
            continue
        e = min(0.03, 0.22 * lu, 0.22 * lw)
        s, t = b + u / lu * e, b + w / lw * e
        out += [b + u / lu * e * 1.3, s, 0.25 * s + 0.5 * b + 0.25 * t, t, b + w / lw * e * 1.3]
    out.append(p[-1])
    q = np.array(out)
    return tuple(q[:, 0]), tuple(q[:, 1])


class Kit:
    """A pen that draws into a mesh at a place, an angle and a size."""

    def __init__(self, m, o=(0, 0, 0), yaw=0.0, s=1.0, R=None):
        self.m, self.o, self.s = m, np.asarray(o, float), s
        self.R = rot(yaw) if R is None else R

    def at(self, x, y=0.0, z=0.0):
        return self.o + self.R @ V(x, y, z) * self.s

    def sub(self, x, y=0.0, z=0.0, yaw=0.0, s=1.0, R=None):
        return Kit(self.m, self.at(x, y, z), s=self.s * s, R=self.R @ (rot(yaw) if R is None else R))

    def box(self, x, y, z, a, b, c, colour, k=MATTE, R=eye3):
        """A box around its centre, full sizes, with a fine bevel. Wood grain runs along its longest side."""
        k = stuff(colour, k)
        size = V(a, b, c) * self.s
        long = int(np.argmax(size))
        order = [(long + 1) % 3, long, (long + 2) % 3]
        shift = 0.0 if k != WOODEN else V(0.31 * x, 2.7 * x + 1.9 * y + 3.3 * z, 0.23 * z)
        self.m.block(self.at(x, y, z), size, k, ink(colour), self.R @ R, min(0.035 * self.s, 0.24 * size.min()), (lambda q: q[:, order] + shift) if k == WOODEN else None)

    def soft(self, x, y, z, a, b, c, colour, k=MATTE, R=eye3, e=0.3, n=21, rows=11):
        """A box with rounded edges, full sizes."""
        k = stuff(colour, k)
        size = V(a, b, c) * self.s
        q = _soft(n, rows, e) * size * 0.5
        long = int(np.argmax(size))
        uv = q[:, :, [(long + 1) % 3, long, (long + 2) % 3]] + V(0.31 * x, 2.7 * x + 1.9 * y + 3.3 * z, 0.23 * z) if k == WOODEN else q
        self.m.add(q @ (self.R @ R).T + self.at(x, y, z), k, ink(colour), uv=uv)

    def ball(self, x, y, z, r, colour, k=MATTE, R=eye3, n=25, rows=15):
        r = np.broadcast_to(np.asarray(r, float), 3) * self.s
        self.m.ball(self.at(x, y, z), r, k, ink(colour), self.R @ R, n, rows)

    def rod(self, a, b, r, colour, k=MATTE, n=12):
        k = stuff(colour, k)
        a, b = self.at(*a), self.at(*b)
        q = lathe([r * self.s] * 2, [0, np.linalg.norm(b - a)], n)
        self.m.add(q @ align(b - a).T + a, k, ink(colour), uv=q)

    def turn(self, x, y, z, radii, heights, colour, k=MATTE, R=eye3, n=33, depth=1.0, round=False):
        """A turned shape: radii against heights. End with a tiny radius to close it. round=True bends the profile smoothly."""
        if round:
            u = np.linspace(0, len(radii) - 1, 5 * len(radii))
            radii, heights = (PchipInterpolator(np.arange(len(radii)), v)(u) for v in (radii, heights))
        else:
            radii, heights = _bevelled(tuple(map(float, radii)), tuple(map(float, heights)))
        k = stuff(colour, k)
        q = lathe(np.array(radii, float), np.array(heights, float), n) * self.s
        q[:, :, 2] *= depth
        self.m.add(q @ (self.R @ R).T + self.at(x, y, z), k, ink(colour), uv=q)

    def can(self, x, y, z, r, h, colour, k=MATTE, R=eye3, n=33, top=None):
        """A closed cylinder standing on y, or a cone with another top radius."""
        t = r if top is None else top
        self.turn(x, y, z, [0.001, r, t, 0.001], [0, 0, h, h], colour, k, R, n)

    def path(self, points, r, colour, k=MATTE, n=11, bend=False):
        """A tube through points; bend=True rounds its corners. r is one radius or one per point."""
        k = stuff(colour, k)
        p = np.array([self.at(*q) for q in points])
        r = np.broadcast_to(np.asarray(r, float), len(p)) * self.s
        if bend:
            u = np.linspace(0, len(p) - 1, 6 * (len(p) - 1) + 1)
            p, r = (CubicSpline(np.arange(len(p)), v)(u) for v in (p, r))
        keep = np.r_[True, np.linalg.norm(np.diff(p, axis=0), axis=1) > 1e-6]
        p, r = p[keep], r[keep]
        if len(p) < 2:
            return
        way = unit(np.diff(p, axis=0))
        if (way[1:] * way[:-1]).sum(1).min(initial=1) > 0.8:
            return self._sweep(p, r, way, k, colour, n)
        for i in range(len(p) - 1):
            q = lathe([r[i], r[i + 1]], [0, np.linalg.norm(p[i + 1] - p[i])], n)
            self.m.add(q @ align(p[i + 1] - p[i]).T + p[i], k, ink(colour), uv=q)
            if i:
                self.m.ball(p[i], r[i], k, ink(colour), n=n, m=7)

    def _sweep(self, p, r, way, k, colour, n):
        """One smooth skin along a line without sharp corners, closed at both ends."""
        ring = lathe([1.0, 1.0], [0.0, 1.0], n)[0]
        frame = align(way[0])
        along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        rows, normals, uv = [], [], []
        for i, o in enumerate(p):
            t = unit(way[max(0, i - 1)] + way[min(i, len(way) - 1)])
            x = unit(frame[:, 0] - t * (frame[:, 0] @ t))
            frame = np.column_stack((x, t, np.cross(x, t)))
            out = ring @ frame.T
            end = -t if i == 0 else t
            cap = ((np.repeat(o[None], n, 0), end), (o + r[i] * out, end)) if i in (0, len(p) - 1) else ()
            for q, d in (*cap, (o + r[i] * out, out)) if i == 0 else ((o + r[i] * out, out), *cap[::-1]):
                rows.append(q)
                normals.append(np.broadcast_to(d, q.shape))
                uv.append(ring * r[i] + V(0, along[i], 0))
        self.m.add(np.stack(rows), k, ink(colour), n=np.stack(normals), uv=np.stack(uv))

    def leaves(self, x, y, z, r, colour, n=90, size=0.3, seed=0, lift=0.5):
        """A crown of loose leaves around a ball: each is a folded diamond that stands off the surface."""
        g = np.random.default_rng(seed)
        r = np.broadcast_to(np.asarray(r, float), 3) * self.s
        i = np.arange(n) + 0.5
        h = 1 - 2 * i / n
        a = i * 2.399963 + g.uniform(0, 6.28)
        out = np.stack((np.sqrt(1 - h * h) * np.cos(a), h, np.sqrt(1 - h * h) * np.sin(a)), 1)
        side = unit(np.cross(out, unit(g.normal(size=(n, 3)))))
        along = np.cross(side, out)
        root = out * r * g.uniform(0.9, 1.04, (n, 1))
        L = (size * self.s * g.uniform(0.75, 1.25, n))[:, None]
        tip = root + L * unit(along + lift * out + V(0, -0.25, 0))
        mid = root + 0.45 * (tip - root) + 0.1 * L * out
        p = np.stack((root, mid - 0.34 * L * side - 0.09 * L * out, tip, mid + 0.34 * L * side - 0.09 * L * out, mid), 1)
        normal = np.repeat(unit(out / r)[:, None], 5, 1)
        uv = np.broadcast_to(np.array([[0, 0, 0], [-1, 0.45, 0], [0, 1, 0], [1, 0.45, 0], [0, 0.5, 0]], float), p.shape)
        tone = np.array([ink(shade(colour, t)) for t in (-0.16, -0.05, 0.05, 0.16)])[g.integers(4, size=n)]
        index = (np.arange(n)[:, None] * 5 + np.array([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4])).ravel()
        self.m.raw(p.reshape(-1, 3) @ self.R.T + self.at(x, y, z), normal.reshape(-1, 3) @ self.R.T, uv.reshape(-1, 3), BLADE, np.repeat(tone, 5), index)

    def crown(self, x, y, z, r, colour, leaf=0.32, thick=1.0, seed=0):
        """A lump of foliage: a dark uneven body under loose leaves."""
        r = np.broadcast_to(np.asarray(r, float), 3)
        self.ball(x, y, z, r * 0.95, shade(colour, -0.12), LEAF, n=17, rows=11)
        area = 4 * np.pi * float(np.mean(r)) ** 2
        self.leaves(x, y, z, r, colour, max(12, int(thick * 1.5 * area / leaf**2)), leaf, seed)

    def sheet(self, points, colour, k=CLOTH):
        """A rows x columns x 3 surface in local coordinates. CLOTH is lit from both sides."""
        q = np.asarray(points, float) * self.s
        self.m.add(q @ self.R.T + self.o, k, ink(colour), uv=q, closed=False)

    def label(self, x, y, z, w, h, text, colour="#fff3d6", R=eye3):
        """A flat board with text (Ukrainian works), facing +Z. Dark boards get light letters, light boards dark ones."""
        key = (str(text), round(w / h * 4) / 4)
        if key not in LABELS:
            if len(LABELS) >= MAX_LABELS:
                raise ValueError(f"At most {MAX_LABELS} different labels in one film")
            LABELS[key] = len(LABELS)
        q = np.array([[[-w, -h, 0], [w, -h, 0]], [[-w, h, 0], [w, h, 0]]], float) / 2 * self.s
        uv = np.array([[[0, 1, 0], [1, 1, 0]], [[0, 0, 0], [1, 0, 0]]], float) + V(0, 0, LABELS[key])
        n = np.broadcast_to((self.R @ R)[:, 2], q.shape)
        self.m.add(q @ (self.R @ R).T + self.at(x, y, z), LABEL, ink(colour), n=n, uv=uv, closed=False)

    def solid(self, x, z, w, d, h, y=0.0, name="object"):
        """Tell the checks that nobody may stand here: a box w x d x h from height y."""
        yaw = float(np.arctan2(self.R[0, 2], self.R[2, 2]))
        self.m.solids.append((name, self.at(x, y, z), yaw, w / 2 * self.s, d / 2 * self.s, h * self.s))


def inside(solid, p, pad=0.0):
    """Horizontal depth of a point inside a footprint (negative outside)."""
    _, o, yaw, w, d, _ = solid
    q = rot(yaw).T @ (np.asarray(p) - o)
    return min(w - abs(q[0]), d - abs(q[2])) + pad
