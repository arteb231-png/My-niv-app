"""Staging for a long take: things that spring up, props drawn once and copied, characters with routes and seats.

    from engine.staging import Actor, bump, pop, put, stamp

    boy = Actor(spec, (0, 0), 0.0, routes=[dict(t=(1, 2.5), to=[(2, 1), (3, 0)], yaw=pi)], lips=lips)
    head, axes, hands = boy.draw(m, t, face, left=(point, weight), right=None)
    put(m, stamp("cup", colour="#d23a2e"), hands[1])
"""

from functools import lru_cache
from math import cos, pi, sin

import numpy as np
from scipy.interpolate import PchipInterpolator

from . import props
from .animation import steps
from .characters import measure, pose
from .core import Mesh, V, ease, lerp, rot, up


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
def stamp(prop, **options):
    """A prop drawn once at the origin; put() copies it. Leaves and pleats are too many to rebuild in every exposure."""
    m = Mesh()
    (getattr(props, prop) if isinstance(prop, str) else prop)(m, V(0, 0, 0), **options)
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

    def __init__(self, spec, start, yaw, routes=(), seats=(), lips=None):
        self.spec, self.b, self.lips = spec, measure(spec), lips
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
        head, H = pose(m, t, self.spec, o, yaw, feet=feet, hands=hands, bob=rise, lean=lean, bank=bank + 0.05 * swing, expression=self.lips(t, face, who=name, power=power) if self.lips else face, id=name, **kw)
        return head, H, hands


class Dash:
    """A run along where(t) -> (x, z) at any changing speed, for a chase. Goes into Actor.routes like a Route.

    The feet are planted by the distance covered, so they never slide, whatever the speed does.
    """

    def __init__(self, spec, t0, t1, where, yaw0=0.0, yaw1=0.0, step=1.5):
        self.t0, self.t1, self.size = t0, t1, measure(spec).size
        self.T = np.linspace(t0, t1, int((t1 - t0) * 60) + 2)
        p = np.array([(x, 0, z) for x, z in map(where, self.T)], float)
        self.d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        self.stop = max(1, round(self.d[-1] / (step * self.size)))
        self.stride = self.d[-1] / self.stop
        self.arc = np.linspace(0, self.d[-1], max(60, self.stop * 24))
        own = self.d + np.arange(len(self.d)) * 1e-9
        self.way = np.stack([np.interp(self.arc, own, p[:, i]) for i in range(3)], 1)
        tan = np.gradient(self.way, axis=0)
        yaw = np.unwrap(np.arctan2(tan[:, 0], tan[:, 2]))
        yaw += 2 * pi * round((yaw0 - yaw[0]) / (2 * pi))
        j = self.arc / self.stride
        a, b = np.array([ease(0.0, 1.0, x) for x in j]), np.array([ease(self.stop - 1.0, self.stop, x) for x in j])
        self.yaw = lerp(lerp(yaw0, yaw, a), yaw[-1] + wrap(yaw1 - yaw[-1]), b)
        self.speed = np.gradient(self.d, self.T)

    _at = Route._at

    def phase(self, t):
        return float(np.interp(t, self.T, self.d)) / self.stride + ease(self.t1, self.t1 + 0.28, t)

    def here(self, t):
        j = float(np.interp(t, self.T, self.d)) / self.stride
        return self._at(self.way, j), self._at(self.yaw, j)

    def state(self, t):
        q = self.phase(t)
        o, yaw = self.here(t)

        def heading(j):
            return self._at(self.yaw, j + 0.5)

        def at(j, d):
            return self._at(self.way, j + 0.5) + rot(heading(j)) @ V(0.2 * self.size * d, 0, 0)

        fast = float(np.clip(np.interp(t, self.T, self.speed) / 2.5, 0, 1)) if t <= self.t1 else 1.0
        moving = ease(0, 0.6, q) * (1 - ease(self.stop - 0.3, self.stop + 1, q)) * fast
        return dict(o=o, yaw=yaw, phase=q, moving=moving, feet=steps(q, at, heading, 0.69 if 0 < q < self.stop + 1 else 1.0), run=True)
