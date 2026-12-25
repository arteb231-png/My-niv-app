"""«Торішній поїзд»: a grandpa furnishes a living room on the platform while the train is five minutes late.

One take of 48.6 s. The evening and the winter come inside it: `m.uniforms` eases storm, dawn and the snow cover.
Every time below is taken from words.json; the comment after a time names the word it belongs to.
"""

from functools import lru_cache
from math import atan2, cos, pi, sin

import numpy as np
from scipy.interpolate import PchipInterpolator

from engine import places, props
from engine.animation import mood, steps
from engine.camera import Shot
from engine.characters import measure, pose
from engine.characters.presets import cake_boy, myron, petro, teacher, zoriana
from engine.core import Mesh, V, ease, lerp, roll, rot, tilt, up
from engine.kit import CLOTH, GLOW, PLANKS, SHINY, Kit, shade
from engine.lips import Lips
from engine.scene import Scene

lips = Lips(__file__)
LENGTH = 48.6

# ---------- cast ----------
did = myron.remix("did", face={"extras": ["moustache", "wrinkles"]}, accessories=[{"type": "beanie", "color": "#c8452f", "pom": True}], clothes={"shoes": {"type": "shoes", "color": "#b8463a"}, "bottom": {"type": "trousers", "color": "#4a5a86"}})
ruda = zoriana.remix("ruda", accessories=[{"type": "glasses", "color": "#2b8c84", "tint": "#9fe3d6"}, {"type": "scarf", "color": "#3fb7a6"}])
ostap = teacher.remix("ostap", accessories=[{"type": "glasses", "style": "square", "color": "#211712"}])
pavlo = petro.remix("pavlo")
lad = cake_boy.remix("lad")
CAST = (did, ruda, ostap, pavlo, lad)


# ---------- small tools ----------
def tau(t, a, b):
    return ease(a, b, t)


def bump(t, a, b):
    """0 - 1 - 0 between two times."""
    return sin(pi * ease(a, b, t))


def pop(t, a, d=0.38):
    """0..1 with one overshoot, for things that spring up."""
    u = np.clip((t - a) / d, 0, 1)
    return float(1 - (1 - u) ** 2 * cos(2.2 * pi * u)) if u < 1 else 1.0


def wrap(a):
    return (a + pi) % (2 * pi) - pi


@lru_cache(None)
def stamp(name, **options):
    """A prop drawn once at the origin; put() copies it. Leaves and pleats are too many to rebuild in every exposure."""
    m = Mesh()
    f = globals().get(name) or getattr(props, name)
    f(m, V(0, 0, 0), **options)
    return (*m.pack(), m.solids)


def put(m, packed, o=(0, 0, 0), yaw=0.0, s=1.0, R=None):
    v, i, *solids = packed
    s = np.broadcast_to(np.asarray(s, float), 3)
    if R is None:
        R = rot(yaw)
        m.solids += [(n, np.asarray(o) + R @ (p * s), yaw + a, w * s[0], d * s[2], h * s[1]) for n, p, a, w, d, h in (solids[0] if solids else ())]
    a = v.copy()
    a[:, :3] = (v[:, :3] * s) @ R.T + np.asarray(o)
    n = (v[:, 3:6] / np.maximum(s, 1e-3)) @ R.T
    a[:, 3:6] = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    m.v.append(a)
    m.i.append(i + m.count)
    m.count += len(a)


# ---------- new props ----------
RED, GOLD, CREAM, INK, TEAL, BLUE = "#d23a2e", "#eab02e", "#fff3d6", "#211712", "#2f8f8a", "#2f4a7a"


def board(m, place, yaw=0.0):
    """The delay board over the platform: posts, a frame with rivets, a row of lamps, scrolls. The texts are drawn in signals()."""
    k = Kit(m, place, yaw)
    iron = "#3f6b62"
    for s in (-1, 1):
        k.can(2.15 * s, 0, 0, 0.1, 5.8, iron)
        k.turn(2.15 * s, 0, 0, [0.001, 0.3, 0.3, 0.2, 0.22, 0.12], [0, 0, 0.2, 0.35, 0.45, 0.7], iron)
        k.turn(2.15 * s, 3.5, 0, [0.1, 0.17, 0.14, 0.2, 0.1], [0, 0.06, 0.12, 0.2, 0.26], GOLD, SHINY)
        k.ball(2.15 * s, 5.9, 0, 0.16, GOLD, SHINY)
        k.path([(2.15 * s, 3.35, 0), (1.75 * s, 3.45, 0), (1.5 * s, 3.8, 0)], 0.045, iron, bend=True)
        k.solid(2.15 * s, 0, 0.24, 0.24, 6, name="board post")
    k.soft(0, 4.78, 0, 4.1, 2.0, 0.34, BLUE, SHINY, e=0.12, n=37, rows=15)
    k.box(0, 4.62, 0.17, 3.74, 1.46, 0.05, "#191c2c")
    for y in (3.86, 5.38, 5.72):
        k.box(0, y, 0.19, 3.84, 0.05, 0.05, GOLD, SHINY)
    for x in (-1.89, 1.89):
        k.box(x, 4.62, 0.19, 0.05, 1.5, 0.05, GOLD, SHINY)
    for x in np.linspace(-1.85, 1.85, 12):
        for y in (3.83, 5.73):
            k.ball(x, y, 0.18, (0.03, 0.03, 0.02), CREAM, SHINY, n=9, rows=6)
    k.label(0, 5.55, 0.185, 2.9, 0.27, "ПОЇЗД №1", BLUE)
    k.box(0, 5.84, 0, 4.4, 0.1, 0.6, iron)


def rug_roll(m, place, yaw=0.0, r=0.24, w=2.7):
    """A carpet rolled along X, its place is its middle: a spiral at both ends, stripes, two strings, a fringe."""
    k = Kit(m, place, yaw)
    R = roll(pi / 2)
    k.turn(0, 0, 0, [0.001, r, r, 0.001], [-w / 2, -w / 2, w / 2, w / 2], RED, CLOTH, R=R)
    for x, c in ((0.44, CREAM), (0.41, "#2f62c4"), (0.36, CREAM), (0.12, "#2f62c4"), (0.08, CREAM)):
        for s in (-1, 1):
            k.turn(x * w * s, 0, 0, [r + 0.004, r + 0.009, r + 0.009, r + 0.004], [-0.035, -0.03, 0.03, 0.035], c, CLOTH, R=R)
    for s in (-1, 1):
        a = np.linspace(0.6, 5.2 * pi, 60)
        k.path([(s * (w / 2 + 0.004), 0.9 * r * u / a[-1] * cos(u), 0.9 * r * u / a[-1] * sin(u)) for u in a], 0.014, CREAM, CLOTH, n=6)
        k.turn(0.27 * w * s, 0, 0, [r + 0.012, r + 0.03, r + 0.012], [-0.02, 0, 0.02], "#c9a46a", CLOTH, R=R)
        k.path([(0.27 * w * s, r + 0.02, 0), (0.27 * w * s - 0.07, r + 0.1, 0.03), (0.27 * w * s + 0.08, r + 0.1, -0.02), (0.27 * w * s, r + 0.02, 0)], 0.016, "#c9a46a", CLOTH, n=6, bend=True)
    for i in range(16):
        x = -w / 2 + w * (i + 0.5) / 16
        k.path([(x, -r * 0.55, r * 0.85), (x + 0.01, -r * 0.8, r * 0.95), (x, -r * 1.0, r * 0.93)], 0.012, CREAM, CLOTH, n=5)


def yolka(m, place, yaw=0.0, h=3.5):
    """A New Year fir: a garland of coloured lamps, balls, a star, a pot with a bow."""
    k = Kit(m, place, yaw)
    k.turn(0, 0, 0, [0.001, 0.34, 0.42, 0.45, 0.45, 0.001], [0, 0, 0.36, 0.38, 0.46, 0.46], RED, SHINY)
    k.turn(0, 0.2, 0, [0.385, 0.405], [0, 0.06], GOLD, SHINY)
    props.fir(m, k.at(0, 0.3, 0), yaw=yaw, h=h, seed=4)
    top = 0.3 + h
    cone = lambda y: max(0.05, 0.215 * (top - y))
    n = 46
    a = np.linspace(0, 9.5 * pi, 170)
    ys = np.linspace(1.05, top - 0.35, 170)
    k.path([(cone(y) * cos(u), y - 0.05 * sin(5 * u), cone(y) * sin(u)) for u, y in zip(a, ys)], 0.013, "#1c4a35", n=5)
    lamps = ("#ffd76a", "#ff7a5c", "#7fd0ff", "#ffb0e0", "#b6f08a")
    for i in range(n):
        u, y = a[int((i + 0.5) * 170 / n)], ys[int((i + 0.5) * 170 / n)]
        k.ball((cone(y) + 0.03) * cos(u), y - 0.05, (cone(y) + 0.03) * sin(u), 0.052, lamps[i % 5], GLOW, n=9, rows=7)
    for i in range(20):
        u, y = i * 2.4, 1.15 + (top - 1.75) * ((i * 0.618) % 1)
        c = (RED, GOLD, "#2f62c4", CREAM)[i % 4]
        k.ball((cone(y) + 0.06) * cos(u), y - 0.17, (cone(y) + 0.06) * sin(u), 0.1, c, SHINY, n=15, rows=10)
        k.can((cone(y) + 0.06) * cos(u), y - 0.08, (cone(y) + 0.06) * sin(u), 0.03, 0.04, GOLD, SHINY, n=9)
    q = k.sub(0, top + 0.1, 0)
    for i in range(5):
        u = i * 2 * pi / 5
        q.turn(0, 0, 0, [0.09, 0.05, 0.001], [0, 0.12, 0.3], GOLD, GLOW, R=roll(u), n=9, depth=0.6)
    q.ball(0, 0, 0, (0.11, 0.11, 0.08), "#ffe9a8", GLOW, n=13, rows=9)


def doorway(m, place, yaw=0.0, number="РЕЙС 2026"):
    """The open door of a carriage, front to +Z: warm light, steps, rails, a leaf slid aside, the number above."""
    k = Kit(m, place, yaw)
    steel = "#c9ccd6"
    k.box(0, 1.6, 0.02, 1.75, 3.1, 0.08, steel, SHINY)
    k.box(0, 1.56, 0.07, 1.45, 2.86, 0.03, "#7a4326")
    k.box(0, 1.72, 0.09, 1.3, 2.4, 0.02, "#f2b45c", GLOW)
    for x, w in ((-0.36, 0.42), (0.36, 0.42)):  # a corridor inside: two inner doors with windows
        k.box(x, 1.5, 0.105, w, 1.9, 0.015, "#8a5530")
        k.box(x, 1.95, 0.118, w - 0.12, 0.7, 0.012, "#ffd98a", GLOW)
        k.ball(x * 0.55, 1.35, 0.125, 0.035, GOLD, SHINY, n=9, rows=7)
    k.box(0, 2.78, 0.115, 0.5, 0.1, 0.03, "#fff2c8", GLOW)
    leaf = k.sub(1.42, 0, 0.1)
    leaf.soft(0, 1.6, 0, 1.0, 2.8, 0.09, "#2f62c4", SHINY, e=0.12, n=29, rows=13)
    leaf.soft(0, 2.15, 0.05, 0.62, 0.95, 0.05, "#31486b", props.GLASS, n=17, rows=9)
    leaf.path([(-0.36, 1.2, 0.06), (-0.36, 1.23, 0.15), (-0.36, 1.62, 0.15), (-0.36, 1.65, 0.06)], 0.025, steel, SHINY, bend=True)
    for s in (-1, 1):
        k.path([(0.83 * s, 0.75, 0.06), (0.83 * s, 0.8, 0.2), (0.83 * s, 2.2, 0.2), (0.83 * s, 2.25, 0.06)], 0.035, GOLD, SHINY, bend=True)
    k.box(0, 3.34, 0.08, 1.75, 0.36, 0.09, INK)
    k.label(0, 3.34, 0.13, 1.6, 0.3, number, "#191c2c")
    k.box(0, 0.0, 0.62, 1.5, 0.07, 1.2, "#8f939f", SHINY)
    for i in range(8):
        k.box(0, 0.042, 0.12 + 0.14 * i, 1.36, 0.02, 0.05, GOLD if i in (0, 7) else "#6d7180", SHINY)


def ticket(m, place, yaw=0.0, s=1.0, year="2025", pitch=0.0):
    """An old paper ticket, held at the bottom, front to +Z: a big year, a little train, a perforated stub."""
    k = Kit(m, place, s=s, R=rot(yaw) @ tilt(pitch))
    k.soft(0, 0.3, 0, 1.05, 0.62, 0.025, "#f3cf62", CLOTH, e=0.1, n=25, rows=9)
    k.box(0, 0.3, 0.013, 0.98, 0.55, 0.006, "#c98a2a")
    k.box(0, 0.3, 0.017, 0.95, 0.52, 0.006, "#f7dc84")
    k.label(-0.1, 0.24, 0.023, 0.68, 0.34, year, "#f7dc84")
    k.label(-0.1, 0.49, 0.023, 0.62, 0.12, "КВИТОК", "#c8452f")
    for i in range(9):
        k.ball(0.29, 0.07 + 0.057 * i, 0.021, (0.012, 0.014, 0.004), "#7a4a2c", n=9, rows=5)
    q = k.sub(0.4, 0.3, 0.022)
    q.soft(0, 0.02, 0, 0.13, 0.22, 0.02, "#2f62c4", SHINY, n=17, rows=9)
    q.box(0, 0.07, 0.012, 0.09, 0.07, 0.008, CREAM)
    for x in (-0.035, 0.035):
        q.ball(x, -0.035, 0.012, (0.014, 0.014, 0.006), GOLD, GLOW, n=9, rows=6)
        q.rod((x, -0.09, 0), (1.5 * x, -0.15, 0), 0.007, INK, n=6)
    for s_ in (-1, 1):
        k.ball(0.525 * s_, 0.3, 0.0, (0.05, 0.05, 0.02), "#a86f1f", n=13, rows=7)
    k.path([(-0.47, 0.6, 0.02), (-0.44, 0.55, 0.022), (-0.47, 0.5, 0.02)], 0.008, "#a86f1f", n=5)


def extension(m, place, yaw=0.0):
    """A coil of extension cord with a socket block and a plug; held at the top of the coil."""
    k = Kit(m, place, yaw)
    a = np.linspace(0, 8 * pi, 150)
    k.path([(0.24 * sin(u), -0.26 + 0.26 * cos(u) - 0.012 * sin(3 * u), 0.012 * (u - 4 * pi)) for u in a], 0.03, "#e8652f", CLOTH, n=7)
    k.turn(0, -0.02, 0, [0.05, 0.075, 0.075, 0.05], [-0.07, -0.05, 0.05, 0.07], INK, SHINY, R=tilt(pi / 2), n=15)
    k.path([(0.2, -0.4, 0.2), (0.36, -0.55, 0.22), (0.38, -0.74, 0.2)], 0.028, "#e8652f", CLOTH, bend=True)
    k.soft(0.38, -0.95, 0.2, 0.2, 0.46, 0.13, CREAM, SHINY, e=0.25)
    for i in range(3):
        k.turn(0.38, -0.8 - 0.14 * i, 0.262, [0.001, 0.05, 0.055, 0.045], [0, 0, 0.012, 0.018], "#d9d2c4", R=tilt(pi / 2), n=15)
        for x in (-0.018, 0.018):
            k.ball(0.38 + x, -0.8 - 0.14 * i, 0.28, 0.009, INK, n=7, rows=5)
    k.path([(-0.2, -0.4, -0.12), (-0.34, -0.5, -0.05), (-0.36, -0.3, 0.05), (-0.34, -0.14, 0.1)], 0.028, "#e8652f", CLOTH, bend=True)
    k.turn(-0.34, -0.14, 0.1, [0.03, 0.075, 0.085, 0.07, 0.001], [0, 0.05, 0.13, 0.19, 0.19], CREAM, SHINY, n=17)
    for x in (-0.03, 0.03):
        k.rod((-0.34 + x, 0.04, 0.1), (-0.34 + x, 0.15, 0.1), 0.013, "#c9ccd6", SHINY, n=8)


def borsch(m, place, yaw=0.0):
    """A pot full of red borsch with sour cream, dill and a ladle."""
    k = Kit(m, place, yaw)
    props.pot(m, place, yaw=yaw, s=1.0, lid=False)
    k.can(0, 0.34, 0, 0.355, 0.04, "#b3202c", SHINY)
    k.ball(0.08, 0.385, 0.05, (0.12, 0.035, 0.1), "#fffaf0", n=17, rows=9)
    for i in range(14):
        k.ball(0.27 * sin(2.4 * i) * (0.4 + 0.6 * (i % 3) / 2), 0.387, 0.27 * cos(2.4 * i) * (0.4 + 0.6 * (i % 3) / 2), (0.028, 0.01, 0.016), "#4f9a4a" if i % 3 else "#f0912a", R=rot(i), n=8, rows=5)
    k.path([(-0.12, 0.38, 0), (-0.28, 0.6, 0.0), (-0.42, 0.86, 0)], 0.022, "#c9ccd6", SHINY, bend=True)


# ---------- walking and sitting ----------
class Route:
    """From t0 to t1 along points; both feet stand still before and after, and a foot on the ground never slides."""

    def __init__(self, spec, t0, t1, points, yaw0, yaw1, step=0.8, run=False, back=False):
        self.t0, self.t1, self.run = t0, t1, run
        self.size = measure(spec).size
        p = np.array([(x, 0, z) for x, z in points], float)
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        u = np.linspace(0, d[-1], 240)
        self.way = PchipInterpolator(d, p)(u)
        self.arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(self.way, axis=0), axis=1))]
        self.stop = max(1, round(self.arc[-1] / (step * self.size)))
        self.n, self.stride = self.stop + 1, self.arc[-1] / self.stop
        tan = np.gradient(self.way, axis=0)
        yaw = np.unwrap(np.arctan2(tan[:, 0], tan[:, 2])) + (pi if back else 0)
        yaw += 2 * pi * round((yaw0 - yaw[0]) / (2 * pi))
        yaw1 = yaw[-1] + wrap(yaw1 - yaw[-1])
        j = self.arc / self.stride
        a, b = np.array([ease(0.0, 1.0, x) for x in j]), np.array([ease(self.stop - 1.0, self.stop, x) for x in j])
        self.yaw = lerp(lerp(yaw0, yaw, a), yaw1, b)

    def _at(self, table, j):
        s = np.clip(j, 0, self.stop) * self.stride
        return np.array([np.interp(s, self.arc, table[:, i]) for i in range(3)]) if table.ndim == 2 else float(np.interp(s, self.arc, table))

    def phase(self, t):
        u = np.clip((t - self.t0) / (self.t1 - self.t0), 0, 1)
        a = 0.16  # a soft start and stop
        v = 1 / (1 - a)
        p = v * u * u / (2 * a) if u < a else 1 - v * (1 - u) ** 2 / (2 * a) if u > 1 - a else v * (u - a / 2)
        return self.n * p

    def here(self, t):
        q = self.phase(t)
        j = q - np.logaddexp(0, 7 * (q - self.stop)) / 7
        return self._at(self.way, j), self._at(self.yaw, q - 0.4)

    def state(self, t):
        q = self.phase(t)
        o, yaw = self.here(t)

        def heading(j):
            return self._at(self.yaw, j + 0.5)

        def at(j, d):
            return self._at(self.way, j + 0.5) + rot(heading(j)) @ V(0.2 * self.size * d, 0, 0)

        moving = ease(0, 0.8, q) * (1 - ease(self.stop - 0.4, self.n, q))
        return dict(o=o, yaw=yaw, phase=q, moving=moving, feet=steps(q, at, heading, 0.69 if self.run and 0 < q < self.n else 1.0), run=self.run)


class Actor:
    """A character with routes one after another and with seats between them."""

    def __init__(self, spec, start, yaw, routes=(), seats=()):
        self.spec, self.b = spec, measure(spec)
        self.routes, p, y = [], start, yaw
        for r in routes:
            r = dict(r)
            to, y1 = r.pop("to"), r.pop("yaw")
            t0, t1 = r.pop("t")
            self.routes.append(Route(spec, t0, t1, [p, *to], y, y1, **r))
            p, y = to[-1], y1
        if not routes:
            self.routes.append(Route(spec, 1e3, 1e3 + 1, [p, (p[0] + 1e-3, p[1])], y, y))
        self.seats = seats  # (down start, down end, up start, up end, seat point)

    @staticmethod
    def front(spec, seat):
        """Where to stand to sit down on a seat that faces +Z."""
        b = measure(spec)
        return seat[0], seat[2] + 0.92 * b.thigh + 0.275 * b.shin

    def now(self, t):
        r = next((r for r in reversed(self.routes) if t >= r.t0 - 0.02), self.routes[0])
        s = r.state(t)
        s["sit"], s["seat"] = 0.0, None
        for a, b, c, d, seat in self.seats:
            u = ease(a, b, t) * (1 - ease(c, d, t))
            if u > 0:
                s["sit"], s["seat"] = u, seat
        return s

    def draw(self, m, t, face="neutral", left=None, right=None, lean=0.0, bank=0.0, bob=0.0, power=1.0, **kw):
        """left and right are (world point, weight) for the hands; returns head, axes and the two hands."""
        s, b, name = self.now(t), self.b, self.spec.name
        o, yaw, mv, q = s["o"], s["yaw"], s["moving"], s["phase"]
        A = rot(yaw)
        swing = cos(q * pi) * mv
        run = s["run"] * mv
        hands = [o + b.size * (A @ V(0.42 * d, 1.13 + 0.42 * run + 0.13 * swing**2, 0.12 + d * swing * (0.48 + 0.15 * run))) for d in (-1, 1)]
        feet = s["feet"]
        rise = (0.07 + 0.07 * run) * sin(q * pi) ** 2 * mv + bob
        lean += (0.043 + 0.15 * run) * mv
        if (u := s["sit"]) > 0:
            seat = V(*s["seat"])
            floor = max(0.0, seat[1] - 0.9 * b.shin)
            down = V(seat[0], 0, seat[2])
            ahead = np.linalg.norm((o - down) * V(1, 0, 1))
            if floor > 0.05:
                feet = [(lerp(p, down + A @ V(0.2 * d * b.size, floor, 0.92 * b.thigh + 0.2) + up * 0.55 * sin(pi * u) + A @ V(0, 0, 0.1 * d * sin(4 * t)), u), None, *r) for d, (p, _, *r) in zip((-1, 1), feet)]
            knees = [down + A @ V(d * 0.3 * b.size, seat[1] + 0.24, 0.72 * b.thigh) for d in (-1, 1)]
            hands = [lerp(h, k, u) for h, k in zip(hands, knees)]
            o = lerp(o, down, u)
            rise += u * (seat[1] + 0.17 * b.width - b.hip) / b.size
            rise += 0.45 * sin(pi * u) / b.size * (floor > 0.05)
            lean += 0.32 * sin(pi * u) * (1 if ahead > 0 else 0)
        for i, goal in enumerate((left, right)):
            if goal is not None:
                p = goal[0](o, A) if callable(goal[0]) else goal[0]
                hands[i] = lerp(hands[i], p, goal[1])
        head, H = pose(m, t, self.spec, o, yaw, feet=feet, hands=hands, bob=rise, lean=lean, bank=bank + 0.05 * swing, expression=lips(t, face, who=name, power=power), id=name, **kw)
        return head, H, hands


# ---------- the plan of the set ----------
SOFA = V(0, 0, -0.6)
SEAT_Z, SEAT_Y = -0.42, 0.97
SEAT = {n: V(x, SEAT_Y, SEAT_Z) for n, x in (("pavlo", -1.62), ("ruda", -0.55), ("did", 0.52), ("ostap", 1.6))}
SEAT["lad"] = V(-2.14, 1.42, -0.35)
LAMP, FRIDGE, TREE, TABLE = V(-3.0, 0, -0.75), V(3.2, 0, -0.75), V(3.0, 0, 1.55), V(-1.15, 0, 2.15)
BOARD = V(0, 0, -2.7)
DOOR_X, TRACK, SIDE = 5.6, 7.45, 6.15
CASES = dict(lad=(2.45, 3.35), ruda=(3.2, 3.6), ostap=(3.95, 3.75), pavlo=(4.75, 3.9))

F = Actor.front
E_ = pi / 2
DOWN = (22.0, 22.5)
dido = Actor(
    did, (-7.45, -0.6), E_,
    routes=[
        dict(t=(-1.3, 2.75), to=[(-3.2, -0.6)], yaw=E_, step=0.62),
        dict(t=(6.45, 7.8), to=[(-3.55, 0.5), (-3.1, 1.9)], yaw=E_, step=0.7),
        dict(t=(9.15, 10.25), to=[(-0.05, 1.75)], yaw=0.85),
        dict(t=(15.0, 16.9), to=[(-1.2, 1.2), (-2.25, 0.3)], yaw=-0.25),
        dict(t=(20.55, 21.95), to=[(-1.2, 0.95), F(did, SEAT["did"])], yaw=0),
        dict(t=(30.1, 31.2), to=[(1.35, 1.35), (2.4, 0.75)], yaw=2.4),
        dict(t=(31.95, 33.2), to=[(1.4, 1.55), (0.1, 1.6)], yaw=0.1),
        dict(t=(35.05, 35.85), to=[F(did, SEAT["did"])], yaw=0, back=True, step=0.6),
    ],
    seats=[(*DOWN, 29.7, 30.15, SEAT["did"]), (35.8, 36.3, 99, 100, SEAT["did"])],
)
rudka = Actor(
    ruda, (2.8, 2.2), -1.15,
    routes=[
        dict(t=(9.3, 10.2), to=[(1.5, 1.8)], yaw=-0.95),
        dict(t=(14.9, 15.7), to=[(1.75, 1.95)], yaw=-0.1),
        dict(t=(20.6, 22.2), to=[(1.2, 1.4), F(ruda, SEAT["ruda"])], yaw=0),
        dict(t=(37.05, 39.75), to=[(-0.2, 1.7), (0.9, 3.15), (3.0, 4.4), (4.35, 4.95)], yaw=-1.95, step=1.2, run=True),
    ],
    seats=[(22.2, 22.6, 36.7, 37.05, SEAT["ruda"])],
)
ostapko = Actor(
    ostap, (4.65, -0.3), -0.75,
    routes=[
        dict(t=(20.6, 21.9), to=[(3.0, 0.9), F(ostap, SEAT["ostap"])], yaw=0),
        dict(t=(36.9, 39.3), to=[(1.8, 1.8), (2.2, 3.3), (3.6, 4.4), (DOOR_X, 5.3), (DOOR_X, 7.3)], yaw=0, step=1.3, run=True),
    ],
    seats=[(21.95, 22.4, 36.6, 36.9, SEAT["ostap"])],
)
pavlyk = Actor(
    pavlo, (5.35, 1.2), -1.25,
    routes=[
        dict(t=(20.5, 22.75), to=[(3.5, 1.6), (0.6, 1.4), F(pavlo, SEAT["pavlo"])], yaw=0, step=0.95),
        dict(t=(37.2, 40.3), to=[(-2.5, 1.95), (-2.1, 3.25), (0.3, 3.5), (3.2, 4.2), (DOOR_X, 5.4), (DOOR_X, 7.3)], yaw=0, step=1.15, run=True),
    ],
    seats=[(22.8, 23.25, 36.85, 37.2, SEAT["pavlo"])],
)
ladko = Actor(
    lad, (5.0, 3.0), -1.3,
    routes=[
        dict(t=(20.4, 22.3), to=[(2.0, 3.1), (-2.3, 2.6), (-2.14, 0.72)], yaw=0, step=1.3, run=True),
        dict(t=(37.0, 39.2), to=[(-2.35, 1.6), (-1.7, 3.0), (-0.8, 3.45), (3.0, 4.3), (DOOR_X, 5.5), (DOOR_X, 7.3)], yaw=0, step=1.5, run=True),
    ],
    seats=[(22.35, 22.75, 36.7, 37.0, SEAT["lad"])],
)
PEOPLE = dict(ruda=rudka, ostap=ostapko, pavlo=pavlyk, lad=ladko)


def beard(m, place, yaw=0.0):
    """A combed white beard round the jaw, in three rows of locks; the place is the middle of the head."""
    k = Kit(m, place, yaw)
    for row, (n, wide, y0, r0, drop, fat) in enumerate(((13, 1.35, -0.16, 0.5, 0.32, 0.075), (11, 1.1, -0.24, 0.47, 0.38, 0.085), (7, 0.62, -0.28, 0.44, 0.44, 0.09))):
        for i in range(n):
            a = wide * (2 * i / (n - 1) - 1)
            x, z = sin(a), cos(a)
            y = y0 - 0.17 * cos(a) ** 3  # below the mouth in front, up to the ears at the sides
            low = drop * (0.62 + 0.38 * cos(a) ** 2)
            q = [(r0 * x * 0.98, y + 0.12 * abs(a) ** 1.5, r0 * z * 0.95), (0.52 * x, y - 0.45 * low, 0.53 * z), (0.4 * x, y - 0.85 * low, 0.5 * z), (0.27 * x + 0.02 * (-1) ** i, y - 1.1 * low, 0.46 * z)]
            k.path(q, [0.6 * fat, fat, 0.7 * fat, 0.012], shade("#d8d3c8", (0.55, 0.25, 0.7)[(i + row) % 3]), CLOTH, n=9, bend=True)


def _grab(name):
    """When does the runner pass his suitcase?"""
    r = PEOPLE[name].routes[-1]
    ts = np.linspace(r.t0, r.t1, 200)
    c = V(CASES[name][0], 0, CASES[name][1])
    return float(ts[np.argmin([np.linalg.norm(r.here(x)[0] - c) for x in ts])])


GRAB = {n: _grab(n) for n in CASES}


# ---------- the place ----------
def world(m):
    places.station(m, name="ЗАЧЕКАЙКИ")
    board(m, BOARD)


# ---------- time of day ----------
def weather(m, t):
    evening, winter = ease(20.9, 24.2, t), ease(27.4, 30.4, t)
    m.uniforms["dawn"] = 0.5 * ease(20.6, 22.6, t) * (1 - ease(25.0, 28.6, t))
    m.uniforms["storm"] = 0.62 * evening + 0.12 * winter
    m.uniforms["cover"] = winter
    m.uniforms["burst"] = (-1.9, 3.0, 1.4)
    m.uniforms["flash"] = 0.13 * evening + 0.02 * winter
    if (a := ease(27.35, 29.2, t)) > 0:  # snow falls everywhere but in the living room
        g = np.random.default_rng(128).random((5, 760))
        span, eye = 17, m.eye
        gust = 5.5 * ease(35.6, 37.0, t) * ease(39.6, 38.0, t)
        p = np.stack((g[0] * span + t * 0.53 - gust * (t - 36), g[1] * span - t * 1.7, g[2] * span + t * 0.13), 1)
        p = eye + (p - eye) % span - span * 0.5
        home = (np.abs(p[:, 0]) < 3.7) & (p[:, 2] > -7.5) & (p[:, 2] < 3.4) & (p[:, 1] < 5.2) | (p[:, 2] < -3.1) & (p[:, 2] > -8) & (p[:, 1] < 4.9)
        m.air.emit(p, 0.012 + 0.034 * g[3] ** 2, a * (0.55 + 0.43 * g[4]) * ~home, 0, g[4])


# ---------- the board and the horns ----------
FLIPS = [(-9, "ВЧАСНО", "ЧЕКАЙТЕ"), (4.06, "+5 ХВ", "ЗАПІЗНЕННЯ"), (22.2, "+5 ХВ", "ВЕЧІРНІХ"), (28.94, "+5 ХВ", "ЗИМОВИХ"), (36.05, "ПРИБУВ", "СПРАВЖНІЙ"), (47.35, "+365 ДІБ", "ТОРІШНІЙ")]


def signals(m, t):
    k = Kit(m, BOARD)
    i = max(j for j, f in enumerate(FLIPS) if t >= f[0] - 0.12)
    at, big, small = FLIPS[i]
    turned = 1.0
    if t < at + 0.12 and i:
        turned = abs(cos(pi * (t - at + 0.12) / 0.24))
        if t < at:
            _, big, small = FLIPS[i - 1]
    elif i:
        turned = 1 + 0.1 * bump(t, at + 0.12, at + 0.42)
    turned = max(turned, 0.04)
    hot = "#8c1f1c" if big.startswith("+") else "#1f5a3c"
    k.box(0, 4.92, 0.21, 3.5, 0.84 * turned, 0.03, hot)
    k.label(0, 4.92, 0.235, 3.2, 0.8 * turned, big, hot)
    k.box(0, 4.16, 0.21, 3.5, 0.5 * turned, 0.03, "#2b3050")
    k.label(0, 4.16, 0.235, 3.1, 0.46 * turned, small, "#2b3050")
    talk = lips.speaking(t, "dyktor")
    loud = lips._at(lips.open, t) * talk
    for s in (-1, 1):
        on = talk > 0.3 and (int(t * 5) + (s > 0)) % 2 == 0
        k.ball(1.7 * s, 5.55, 0.22, 0.12, "#ff5a3c" if on else "#7a2420", GLOW if on else SHINY, n=15, rows=10)
        k.can(1.2 * s, 5.88, 0.05, 0.05, 0.28, "#3f6b62", SHINY, n=11)
        put(m, stamp("megaphone"), k.at(1.2 * s, 6.12, 0.0), yaw=-E_ + 0.45 * s, s=1.15 + 0.14 * loud)
        for j in range(3):  # sound rings
            u = (t * 1.7 + j / 3) % 1
            if talk > 0.05:
                R = rot(0.45 * -s + 0.0)
                c = V(1.2 * s, 6.25, 0) + R @ V(0, 0, 1.0 + 0.9 * u)
                a = np.linspace(0, 2 * pi, 25)
                k.path([tuple(c + R @ V((0.3 + 0.5 * u) * cos(b), (0.3 + 0.5 * u) * sin(b), 0)) for b in a], 0.028 * (1 - u) * talk + 1e-4, "#ffe9b8", GLOW, n=6)


# ---------- furniture ----------
def sofa_x(t):
    return float(dido.routes[0].here(t)[0][0]) + 3.2 if t < 3 else 0.0


def furniture(m, t):
    sx = sofa_x(t)
    creak = 0.012 * sin(31 * t) * ease(2.7, 2.3, t)
    plump = 1 - 0.03 * bump(t, 22.3, 22.8) - 0.025 * bump(t, 36.1, 36.5) + 0.03 * bump(t, 37.1, 37.5)
    put(m, stamp("sofa", colour="#d9793a", w=4.6, pillows=(TEAL, GOLD)), SOFA + V(sx, creak, 0), s=(1, plump, 1))

    # The carpet: on the arm of the sofa, in his hands, on the platform.
    held = ease(6.05, 6.4, t)
    here, yaw = dido.routes[1].here(t)
    hold = here + rot(yaw) @ V(0, 1.3 + 0.04 * sin(9 * t), 0.78)
    rest = V(sx - 2.1, 1.66, -0.55)
    thrown = ease(8.28, 8.46, t)
    out = 1 - (1 - np.clip((t - 8.44) / 0.62, 0, 1)) ** 2
    p = lerp(rest, hold, held)
    if t < 8.46:
        p = lerp(p, V(-2.2, 0.26, 1.9), thrown) + up * 0.25 * sin(pi * thrown)
        put(m, stamp("rug_roll"), p, yaw=E_ + 0.0 * yaw)
    else:
        w = max(0.03, float(out))
        put(m, stamp("rug", w=4.8, d=2.7), V(-2.4 + 2.4 * w, 0.004, 1.9), s=(w, 1, 1))
        if out < 0.995:
            r = 0.26 * (1 - out) ** 0.5 + 0.03
            put(m, stamp("rug_roll"), V(-2.4 + 4.8 * w, r, 1.9), R=rot(E_) @ tilt(-14 * out), s=(1, r / 0.24, r / 0.24))

    # The lamp grows like a telescope, then "торшер" switches it on.
    if (g := pop(t, 18.08, 0.4)) > 0.01:
        put(m, stamp("floor_lamp", lit=t > 18.55, colour="#f2b84a", h=3.5), LAMP, s=(min(1, 0.4 + 0.6 * g), g, min(1, 0.4 + 0.6 * g)))
    # The fridge falls on "холодильник".
    if t > 18.7:
        u = np.clip((t - 18.78) / 0.5, 0, 1)
        y = 11 * (1 - u * u)
        sq = 1 - 0.2 * bump(t, 19.28, 19.5) + 0.06 * bump(t, 19.46, 19.8)
        door = 0.85 * ease(19.75, 20.1, t) * ease(21.6, 21.2, t) + 0.95 * ease(31.15, 31.5, t) * ease(32.5, 32.05, t)
        if door > 0.001:
            props.fridge(m, FRIDGE + up * y, yaw=-0.12, s=0.86, open=door)
        else:
            put(m, stamp("fridge"), FRIDGE + up * y, yaw=-0.12, s=(0.86, 0.86 * sq, 0.86))
        for d, j in ((0, 0), (0.05, 1), (0.1, 2)):
            m.air.powder(FRIDGE + V(0.7 * (j - 1), 0.1, 0.6), (t - 19.27 - d) / 0.8, 0.8)
    if t > 21.4:
        put(m, stamp("round_table", r=0.62, h=0.85, colour=CREAM), TABLE)
        for i, (x, z, c) in enumerate(((-0.38, 0.3, RED), (0.3, 0.12, TEAL))[: 1 if t > 33 else 2]):
            put(m, stamp("cup", colour=c), TABLE + V(x, 0.85, z), yaw=i)
    if (g := pop(t, 32.27, 0.5)) > 0.01:
        put(m, stamp("yolka"), TREE, yaw=0.3 + 0.5 * (1 - min(g, 1)), s=(g, g * (1 + 0.02 * sin(9 * t) * ease(34, 32.6, t)), g))


CAT = [  # time, place, yaw
    (-9, None, -0.7),
    (9.6, V(-1.35, 0.06, 1.15), -0.6),
    (21.3, V(0.0, 2.07, -1.4), -1.35),
    (38.35, V(-0.5, SEAT_Y, -0.3), -1.0),
]


def cat(m, t):
    spot = lambda i: V(sofa_x(t) + 1.0, SEAT_Y, -0.4) if CAT[i][1] is None else CAT[i][1]
    i = max(j for j, c in enumerate(CAT) if t >= c[0])
    p, yaw = spot(i), CAT[i][2]
    if i and t < CAT[i][0] + 0.5:
        u = ease(CAT[i][0], CAT[i][0] + 0.5, t)
        p = lerp(spot(i - 1), p, u) + up * 0.9 * sin(pi * u)
        yaw = lerp(CAT[i - 1][2], yaw, u)
    scare = bump(t, 19.3, 19.95)
    p = p + up * 1.25 * scare + up * 0.02 * abs(sin(16 * t)) * ease(2.7, 2.3, t)
    props.cat(m, p, yaw=yaw + 2 * pi * ease(19.3, 19.95, t), t=t * (1 + 2 * (scare > 0)), colour="#e39a4a")
    if (a := ease(47.0, 47.35, t)) > 0:  # the cat waits for last year's train too
        R = rot(yaw)
        ticket(m, p + R @ V(0.46, 0.42 + 0.3 * a, 0.0), yaw=yaw + E_ - 0.15, s=0.52 * a, pitch=-0.1)


# ---------- people ----------
def grandpa(m, t):
    push = ease(2.95, 2.65, t)
    sx = sofa_x(t)
    grip = [V(sx - 2.36, 1.32, -0.6 + 0.36 * d) for d in (1, -1)]
    left, right = (grip[0], push), (grip[1], push)
    lean, turn, nod = 0.3 * push, 0.0, 0.0
    s = dido.now(t)
    o, A = s["o"], rot(s["yaw"])
    if 2.7 < t < 6.0:  # he wipes his forehead and looks up at the board
        w = ease(3.0, 3.35, t) * ease(4.6, 4.2, t)
        right = (o + A @ V(0.35 + 0.12 * sin(9 * t), 2.45, 0.62), w)
        turn, nod = 0.55 * ease(3.2, 3.8, t), -0.3 * ease(3.6, 4.1, t) * ease(5.9, 5.5, t)
    if 5.9 < t < 9.1:  # the carpet
        w = ease(5.95, 6.35, t) * ease(8.7, 8.45, t)
        rug = lerp(V(-2.1, 1.66, -0.55), o + A @ V(0, 1.3, 0.78), ease(6.05, 6.4, t))
        fling = bump(t, 8.05, 8.6)
        left = right = None
        z = lambda d: rug + A @ V(0.55 * d, -0.1 + 0.25 * fling, -0.05 + 0.3 * fling)
        left, right = (z(-1), w), (z(1), w)
        lean = 0.35 * bump(t, 8.2, 8.95)
    if 9.1 <= t < 15:
        turn = lerp(0, 0.18, ease(10, 10.4, t))
        w = ease(12.95, 13.35, t) * ease(15.0, 14.75, t)
        nod = 0.12 * bump(t, 12.6, 13.0) + 0.04 * sin(7 * t) * lips.speaking(t, "did")
        hand = o + A @ V(-0.72, 2.0 + 0.04 * sin(4 * t), 0.8)
        left = (hand, w)
        if w > 0.02:
            put(m, stamp("extension"), hand, yaw=0.35, s=0.8 * w)
    if 15 <= t < 20.55:
        w = ease(17.0, 17.5, t) * ease(20.5, 20.1, t)
        tug = 0.12 * bump(t, 18.35, 18.75)
        right = None
        left = (V(-2.72, 2.15 - tug, -0.35), w)
        turn = lerp(-0.45, 0.95, ease(18.85, 19.15, t)) * ease(16.6, 17.1, t)
        nod = -0.35 * bump(t, 18.75, 19.45)
    cup = ease(22.5, 22.7, t) * ease(29.6, 29.4, t) + ease(36.3, 36.6, t)
    if t >= 20.55 and cup > 0:
        sip = bump(t, 24.6, 25.8) + bump(t, 39.9, 41.2)
        cheer = bump(t, 44.45, 45.55)
        hand = lerp(V(0.12, 1.75, 0.3), V(0.2, 2.18, 0.2), sip)
        hand = lerp(hand, V(-0.32, 2.25, 0.5), cheer)
        left = (hand, cup)
        put(m, stamp("cup", colour=RED), hand + V(0, -0.1, 0.07), yaw=2.6, s=1.25 * cup)
        m.air.smoke(hand + V(0, 0.15, 0.07), t, 0.16)
        turn = 0.25 * sin(1.3 * t) * ease(27.0, 26.5, t)
    if 31.1 < t < 35.1:  # the borsch travels from the fridge to the table
        inside = FRIDGE + V(-0.35, 1.75, 0.15)
        carry = o + A @ V(0, 1.12, 0.78)
        show = o + A @ V(0, 1.62, 0.95)
        p = lerp(lerp(inside, carry, ease(31.7, 32.05, t)), show, ease(33.2, 33.65, t))
        p = lerp(p, TABLE + V(0.12, 0.86, -0.12), ease(34.45, 34.9, t))
        w = ease(31.2, 31.6, t) * ease(35.08, 34.9, t)
        side = A[:, 0]
        left, right = (p - side * 0.45 + up * 0.38, w), (p + side * 0.45 + up * 0.38, w)
        lean = 0.25 * bump(t, 34.4, 35.1) + 0.12 * bump(t, 31.4, 32.0)
        if t > 31.3:
            put(m, stamp("borsch"), p, R=tilt(0.42 * ease(33.2, 33.65, t) * ease(34.6, 34.35, t)), s=0.92)
            m.air.smoke(p + up * 0.4, t, 0.34 * ease(31.6, 32.4, t))
    if t >= 35.1:
        put(m, stamp("borsch"), TABLE + V(0.12, 0.86, -0.12), s=0.92)
        m.air.smoke(TABLE + V(0, 1.3, 0), t, 0.3)
        turn = lerp(0.0, lerp(0.55, -0.42, ease(43.9, 44.4, t)), ease(41.4, 41.8, t))
        nod = 0.05 * sin(6 * t) * lips.speaking(t, "did")
        show = ease(45.85, 46.3, t)
        p = V(1.2, 1.95 + 0.02 * sin(5 * t), 0.42)
        right = (lerp(V(0.95, 1.5, 0.3), p, show), show)
        if show > 0.02:
            ticket(m, right[0] + V(0, 0.0, 0.08), yaw=-0.3 + 0.12 * sin(3 * t), s=1.0 * show)
    if 22.7 < t < 29.4:
        lean += 0.03 * sin(2.2 * t)
    face = mood(t, [(-1, "determined"), (2.8, "smile"), (4.3, "surprised"), (5.6, "smug"), (8.2, "determined"), (9.0, "joy"), (11.0, "neutral"), (12.55, "smug"), (15, "smile"), (18.55, "happy"), (20.0, "smug"), (24.4, "smile"), (25.2, "surprised"), (26.3, "happy"), (30.0, "happy"), (33.4, "joy"), (35.4, "smile"), (39.2, "neutral"), (41.6, "smile"), (44.4, "smile"), (45.75, "smug"), (47.1, "happy")],
                blinks=(1.6, 5.2, 7.4, 11.6, 14.3, 17.6, 23.9, 26.7, 28.6, 31.0, 37.1, 39.6, 40.7, 43.0, 45.7, 48.3))
    head, H, _ = dido.draw(m, t, face, left, right, lean=lean, turn=turn, nod=nod, power=1.35)
    put(m, stamp("beard"), head, R=H)
    return head, H


def luggage(m, t, name, hand):
    """Next to its owner, then in the row by the carpet, then in the hand that ran past."""
    colour, w = dict(ruda=("#2f8f8a", 1.15), ostap=("#8d5e31", 1.2), pavlo=("#b5543c", 1.35), lad=("#eab02e", 0.85))[name]
    x, z = CASES[name]
    row, yaw, k = V(x, 0.95, z), 0.12 * (x - 1), 0.8 if name == "lad" else 1.0
    if t < 21.5:
        a = PEOPLE[name]
        start = a.routes[0].way[0] + rot(a.routes[0].yaw[0]) @ V(0.95 * a.b.size, 0, 0.15)
        p, yaw = start + up * 0.95 * k, a.routes[0].yaw[0] + 0.3
    else:
        g = ease(GRAB[name] - 0.14, GRAB[name] + 0.1, t)
        if g > 0 and hand is not None:
            yaw = lerp(yaw, PEOPLE[name].now(t)["yaw"] + E_, g)
            p = lerp(row * V(1, k, 1), hand, g)
        else:
            p = row * V(1, k, 1)
    put(m, stamp("suitcase", colour=colour, w=w), p, yaw=yaw, s=k)


def passengers(m, t):
    cold = ease(28.2, 29.5, t)
    gone = 40.6
    look = 0.35 * ease(2.9, 3.3, t) * ease(6.0, 5.7, t)
    sigh = bump(t, 6.1, 7.8)
    shiver = 0.012 * sin(41 * t) * cold * ease(33.4, 32.4, t)
    # Ruda
    five = ease(11.0, 11.35, t) * ease(12.75, 12.45, t)
    wave = ease(41.35, 41.7, t)
    s = rudka.now(t)
    o, A = s["o"], rot(s["yaw"])
    right = None
    if five > 0:
        right = (o + A @ V(0.98, 2.35 + 0.06 * sin(14 * t) * five, 0.55), five)
    if wave > 0:
        right = (o + A @ V(0.75 + 0.3 * sin(11 * t), 2.95, 0.35), wave)
    left = None
    if 22.6 < t < 37.0:
        left = (V(-0.9, 1.72, 0.3), 1)
        put(m, stamp("cup", colour=TEAL), V(-0.9, 1.64, 0.37), yaw=2.6, s=1.2)
    head, H, hands = rudka.draw(
        m, t,
        mood(t, [(-1, "neutral"), (4.3, "shock"), (6.0, "sad"), (8.6, "surprised"), (13.6, "surprised"), (18.6, "shock"), (20.4, "neutral"), (23.0, "happy"), (27.6, "surprised"), (30.4, "smile"), (32.4, "joy"), (35.9, "shock"), (37.2, "determined"), (39.6, "joy"), (41.4, "scared")], blinks=(2.2, 8.0, 14.4, 25.1, 29.6, 34.2, 40.7, 43.2)),
        left, right, lean=0.1 * bump(t, 10.2, 12.7) + 0.12 * wave + 0.1 * sigh, turn=-0.12 * ease(10, 10.3, t) * ease(12.9, 12.6, t) + 0.3 * sin(1.1 * t) * ease(23, 24, t) * ease(35, 34, t)
        + (-0.8 * ease(17.8, 18.3, t) * ease(19.0, 18.8, t) + 1.1 * ease(18.95, 19.2, t)) * ease(20.6, 20.2, t),
        nod=-look + 0.25 * sigh + 0.06 * sin(8 * t) * lips.speaking(t, "ruda"), bank=0.05 * sin(2.1 * t) * ease(23, 23.6, t) * ease(36.8, 36.2, t) + shiver, power=1.1)
    if cold > 0.4 and t > 28.6:
        m.air.breath(head, H, t)
    luggage(m, t, "ruda", hands[0])

    # Ostap and Pavlo whisper: a palm beside the mouth, heads together.
    if t < gone:
        hush = ease(14.6, 15.0, t) * ease(17.6, 17.3, t)
        s = ostapko.now(t)
        o, A = s["o"], rot(s["yaw"])
        right = (o + A @ V(0.32, 2.5, 0.75), hush) if hush > 0 else None
        head, H, hands = ostapko.draw(
            m, t, mood(t, [(-1, "neutral"), (4.4, "shock"), (6.0, "sad"), (9.0, "surprised"), (14.8, "smug"), (16.2, "surprised"), (19.2, "shock"), (20.5, "neutral"), (23, "squint"), (24.6, "happy"), (28.0, "surprised"), (32.4, "joy"), (35.9, "shock"), (37.4, "scared")], blinks=(3.0, 7.5, 13, 18, 24.3, 31.4, 34.0)),
            None, right, lean=0.12 * hush + 0.12 * sigh, turn=1.15 * hush, nod=-look + 0.22 * sigh + 0.09 * sin(9 * t) * hush, bank=-0.06 * ease(23, 23.5, t) * ease(37, 36.6, t) + shiver)
        perch(m, t, head, H, 0.0, 0)
        if cold > 0.5:
            m.air.breath(head, H, t + 0.3)
        luggage(m, t, "ostap", hands[1])

        s = pavlyk.now(t)
        o, A = s["o"], rot(s["yaw"])
        spoon = None
        if 33.9 < t < 36:
            spoon = (V(-1.2, 2.0, 0.35), bump(t, 33.9, 35.9))
        jaw = ease(16.2, 16.5, t) * ease(17.8, 17.5, t)
        left = (o + A @ V(-0.35, 2.05, 0.75), jaw) if jaw > 0 else None
        head, H, hands = pavlyk.draw(
            m, t, mood(t, [(-1, "neutral"), (4.5, "surprised"), (6.0, "sad"), (9.0, "surprised"), (14.9, "neutral"), (16.25, "shock"), (18.6, "surprised"), (20.6, "smile"), (23, "joy"), (28.2, "surprised"), (32.5, "happy"), (33.8, "joy"), (36.0, "shock"), (37.2, "scared")], blinks=(2.6, 8.3, 12, 17.9, 25.6, 30.9)),
            left, spoon, lean=0.1 * sigh + 0.08 * hush, turn=0.35 * hush, nod=-look + 0.22 * sigh + 0.1 * jaw * sin(8 * t), bank=0.05 * sin(2.4 * t + 1) * ease(23, 23.5, t) * ease(37, 36.6, t) + shiver)
        perch(m, t, head, H, 0.35, 1)
        if cold > 0.5:
            m.air.breath(head, H, t + 0.7)
        luggage(m, t, "pavlo", hands[1])

        cheer = bump(t, 32.4, 34.3)
        s = ladko.now(t)
        o = s["o"]
        up2 = [(SEAT["lad"] + V(0.5 * d, 1.55 + 0.1 * sin(12 * t + d), 0.25), cheer) for d in (-1, 1)] if cheer > 0 else (None, None)
        head, H, hands = ladko.draw(
            m, t, mood(t, [(-1, "smile"), (4.4, "surprised"), (6.1, "sad"), (8.6, "joy"), (15.0, "surprised"), (18.6, "joy"), (23, "happy"), (28.2, "joy"), (35.9, "shock"), (37.2, "joy")], blinks=(1.9, 7.9, 12.4, 24.8, 30.5)),
            *up2, lean=0.1 * sigh, turn=-0.3 * hush, nod=-look + 0.2 * sigh, bob=0.09 * abs(sin(10 * t)) * bump(t, 8.6, 9.8))
        perch(m, t, head, H, 0.7, 2)
        if cold > 0.5:
            m.air.breath(head, H, t + 0.5)
        luggage(m, t, "lad", hands[1])


# ---------- pigeons ----------
def perch(m, t, head, H, late, seed):
    """The pigeons of the first second are back: there is no other room left, so they sit down on the heads."""
    a, b = 24.7 + late, 25.45 + late
    if not a < t < 38.5:
        return
    top = head + H @ V(0.0, 0.56, -0.05)
    u, go = ease(a, b, t), max(0.0, t - 36.4 - 0.5 * late)
    p = lerp(top + V(2.2 - 1.3 * seed, 2.6, 2.4), top, u) + up * 0.35 * sin(pi * u) + V(0.8 * seed - 1.0, 2.2, 1.0) * go * (1 + go)
    props.bird(m, p, yaw=-0.9 - 0.5 * seed + 0.25 * sin(1.7 * t + seed), t=t + seed if u < 0.97 or go > 0 else None, colour=("#8a92a8", "#c9c2b8", "#a7a2b0")[seed], s=1.1)


def pigeons(m, t):
    if t > 5:
        return
    g = np.random.default_rng(5).random((9, 5))
    for i, (a, b, c, d, e) in enumerate(g):
        start = V(-4.6 + 5.0 * a, 0, 0.9 + 1.9 * b)
        off = 0.15 + 0.16 * (start[0] + 4.6) + 0.2 * c
        u = max(0.0, t - max(0.0, off))
        p = start + V(1.6 * (d - 0.2), 2.5, 1.4 * (e - 0.6)) * u * (1 + 0.5 * u)
        props.bird(m, p, yaw=-0.5 + 1.4 * (d - 0.5) + (0.6 if u > 0 else 2.4 * e), t=t + i if u > 0 else None, colour=("#8a92a8", "#a7a2b0", "#c9c2b8")[i % 3], s=1.15)


# ---------- the train ----------
def train_x(t):
    u = np.clip((t - 34.5) / (38.1 - 34.5), 0, 1)
    return DOOR_X + 66 * (1 - u) ** 2


@lru_cache(None)
def _train():
    m = Mesh()
    places.train(m, V(0, -0.55, 0), yaw=pi, cars=3, colour="#c23b34")
    doorway(m, V(0, 0, SIDE - TRACK - 0.02), yaw=pi)
    k = Kit(m, V(0, 0, 0))
    for z in (-0.8, 0.8):  # round lamps with rims on the nose
        k.turn(-4.62, 1.05, z, [0.3, 0.33, 0.33, 0.28], [-0.05, -0.02, 0.06, 0.09], "#c9ccd6", SHINY, R=roll(pi / 2))
        k.ball(-4.62, 1.05, z, (0.1, 0.25, 0.25), "#fff2c8", GLOW)
    k.ball(-4.4, 3.2, 0, (0.12, 0.2, 0.2), "#fff2c8", GLOW)
    k.box(-4.66, 0.45, 0, 0.12, 0.34, 2.3, "#eab02e", SHINY)
    return m.pack()


def train(m, t):
    if t < 34.5:
        return
    x = train_x(t)
    v = max(0.0, (train_x(t - 0.05) - x) / 0.05)
    put(m, _train(), V(x, 0.02 * sin(23 * t) * min(1, v / 6), TRACK))
    nose = V(x - 4.7, 0.2, TRACK)
    for j in range(5):  # a whirl of snow in front of the nose and along the side
        u = (t * 1.35 + j / 5) % 1
        if v > 0.6 or t < 39.0:
            m.air.powder(nose + V(1.8 * j, 0.0, -1.5 + 0.3 * (j % 2)), u, 1.1 * min(1, 0.25 + v / 14) * ease(39.6, 38.2, t) + 1e-3)
    if t > 37.6:
        m.air.smoke(V(x - 3.2, -0.1, SIDE - 0.2), t, 0.8 * ease(37.6, 38.2, t) * ease(41.5, 40.0, t) + 1e-3)


def animate(m, t):
    weather(m, t)
    signals(m, t)
    furniture(m, t)
    cat(m, t)
    grandpa(m, t)
    passengers(m, t)
    pigeons(m, t)
    train(m, t)


SNOW = """
uniform float cover;
void deform(inout vec3 p,inout vec3 n){}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){
    if(cover<.002||k<80||k==82||k==83)return;
    float w=smoothstep(.3,.72,n.y);
    if(k==85||k==95)w=max(w,.75*smoothstep(-.1,.5,n.y));
    // Nothing falls under the canopy or on the carpet: the edge of the room is a soft uneven line.
    float edge=.5*(noise(p.xz*.23)-.5)+.12*(noise(p.xz*.9)-.5);
    if(p.z<-3.05&&p.z>-9.2&&abs(p.x)<15.2&&p.y<4.9)w*=.0;
    vec2 q=abs(p.xz-vec2(0.,.95))-vec2(3.35,2.35);
    float room=length(max(q,0.))+min(max(q.x,q.y),0.)+edge;
    if(p.z>-3.05&&p.y<4.7)w*=smoothstep(-.05,.45,room);
    float patch_=noise(p.xz*.11)*.6+noise(p.xz*.37)*.4;
    w*=smoothstep(patch_-.12,patch_+.1,cover*1.15);
    float lum=dot(col,vec3(.3,.59,.11));
    vec3 snow=mix(vec3(.56,.63,.92),vec3(1.1,1.08,1.05),smoothstep(.1,.62,lum))+.03*a;
    col=mix(col,snow,w*(p.z>5.&&p.y<-.3?.8:1.));
}
"""

take = Shot(
    "platform",
    0,
    [
        (-1.0, (0.3, 2.45, 8.2), (-4.3, 1.75, -0.5), 49),
        (0.0, (0.6, 2.45, 8.2), (-3.6, 1.75, -0.5), 49),  # "Дід": the sofa rides, the cat rides on it
        (2.3, (0.9, 2.5, 8.6), (-1.0, 1.9, -0.6), 49),
        (3.3, (0.9, 3.0, 7.2), (-0.1, 4.8, -2.7), 48),  # "Увага": the horns and the board
        (4.6, (0.35, 3.3, 5.9), (0.0, 5.0, -2.7), 45),
        (5.6, (0.4, 3.0, 7.8), (0.8, 3.7, -2.0), 48),
        (6.9, (1.4, 2.8, 10.9), (3.35, 2.0, 0.3), 50),  # everybody sighs
        (8.5, (-0.3, 2.9, 10.8), (-1.15, 1.6, 1.0), 50),  # "килим"
        (9.2, (-0.1, 2.8, 9.8), (-0.6, 1.6, 1.2), 49),
        (10.3, (0.45, 2.4, 7.9), (0.75, 1.85, 1.6), 45),
        (12.2, (0.65, 2.3, 7.4), (0.8, 1.95, 1.6), 44),  # "п'ять хвилин"
        (13.2, (0.75, 2.2, 5.8), (0.0, 2.1, 1.7), 42),  # "Ага"
        (14.5, (0.6, 2.2, 5.4), (-0.1, 2.1, 1.7), 41),
        (15.6, (1.7, 2.5, 6.4), (4.85, 2.1, 0.5), 44),  # they whisper
        (17.0, (1.9, 2.5, 6.1), (4.9, 2.1, 0.5), 43),
        (18.25, (-0.9, 2.7, 9.6), (-1.9, 2.05, -0.4), 48),  # "торшер"
        (19.3, (0.1, 2.9, 12.9), (0.75, 2.5, -0.5), 51),  # "холодильник"
        (20.2, (0.4, 3.0, 12.2), (0.6, 2.7, -0.7), 51),
        (21.4, (0.6, 4.4, 4.9), (0.05, 4.75, -2.7), 50),  # "Затримка"
        (22.7, (0.45, 4.3, 4.5), (0.0, 4.7, -2.7), 50),
        (24.0, (0.4, 2.3, 8.2), (0.0, 2.0, -0.4), 48),  # they squeeze on the sofa
        (26.6, (-0.3, 2.2, 7.6), (-0.1, 1.95, -0.4), 48),
        (28.4, (-0.7, 3.1, 12.0), (0.05, 3.1, -1.2), 51),  # "Зимових": the board and the snow
        (30.0, (-0.3, 3.1, 12.2), (0.2, 2.9, -1.0), 51),
        (32.4, (0.6, 3.0, 10.8), (0.75, 2.2, 0.3), 50),  # "ялинка"
        (34.1, (0.3, 3.0, 9.0), (0.7, 1.95, 0.8), 48),  # "борщ"
        (35.2, (-3.2, 2.7, 5.7), (4.6, 2.1, 5.0), 54),  # "Раптом"
        (36.3, (-5.0, 2.7, 4.3), (3.6, 2.2, 4.3), 56),
        (38.4, (-4.9, 2.6, 4.0), (3.0, 1.9, 4.0), 55),  # "біжать"
        (39.4, (-3.9, 2.35, 3.7), (0.6, 1.9, -0.2), 48),  # "А дід"
        (41.0, (-2.4, 2.2, 4.2), (0.3, 1.95, -0.3), 45),
        (42.0, (-2.2, 2.2, 3.3), (4.4, 1.95, 5.0), 43),  # "Діду, швидше"
        (43.7, (-1.8, 2.2, 3.3), (4.6, 1.95, 5.0), 41),
        (44.0, (-1.7, 2.2, 3.4), (4.4, 1.95, 5.0), 41),
        (44.8, (-1.3, 2.1, 4.3), (0.35, 1.95, -0.3), 45),  # "Це ваш"
        (46.4, (-0.5, 2.1, 4.4), (0.6, 2.0, -0.2), 45),  # "А мій поїзд"
        (47.2, (-0.3, 2.15, 4.5), (0.6, 2.15, -0.3), 45),
        (48.4, (0.0, 2.5, 6.6), (0.35, 3.0, -0.8), 47),  # "торішній": the ticket under the board
        (50.0, (0.0, 2.5, 6.8), (0.35, 3.0, -0.8), 47),
    ],
    light="day",
    shadow=((0, 0, 0), 20),
    sd=0.3,
)

scene = Scene(length=LENGTH, shots=[take], world=world, animate=animate, cast=CAST, music=0, cues=(), shader=SNOW)
