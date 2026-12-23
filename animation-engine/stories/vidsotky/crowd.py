"""Townspeople: baked once in a few poses, then bent and moved as whole meshes."""
from math import cos, pi, sin

import numpy as np

from engine.core import Mesh, V, eye3, lerp, rot, tilt, unit, up
from people import *

SK = ("#c8977a", "#b8876a", "#d5a88a", "#a87a5e", "#cfa184", "#bf8f74")
LOOKS = [
    look(skin=SK[0], top="#6b4a36", legs="#3c3a44", hat=hood("#54392c"), beard=dict(c="#3a2a20", long=0.05), wrinkles=0.6, dirt=0.4),
    look(skin=SK[2], s=0.95, wide=0.96, top="#6a3f3d", skirt=1.34, belt="#c0a476", hat=kerchief("#c9b896"), nose=0.85, jaw=0.92, brow=0.7),
    look(skin=SK[1], top="#7c6a48", legs="#4a3a30", hat=straw_hat(), beard=dict(c="#7a5a3a", long=0.09), belly=0.05, wide=1.08, dirt=0.5),
    look(skin=SK[4], s=1.03, top="#3f4d56", legs="#332c30", hat=coif("#4e6470"), stubble=0.7, nose=1.3, wrinkles=0.4),
    look(skin=SK[5], s=0.93, wide=1.02, top="#55603f", skirt=1.32, belt="#3a2a1c", hat=kerchief("#8d5a4a"), wrinkles=1.0, nose=1.2, jaw=0.95, brow=0.7),
    look(skin=SK[3], s=1.05, wide=1.12, top="#8a6a44", legs="#403236", hair=dict(c="#2a201c", thick=0.03), beard=dict(c="#2a201c", long=0.03), dirt=0.6, extra=(apron("#5a4a3a"),)),
    look(skin=SK[0], s=0.98, top="#5a3a4a", legs="#2f3038", hat=hood("#3d2f3a"), stubble=0.5, w=0.96, eye=0.95),
    look(skin=SK[2], s=0.94, wide=0.95, top="#41586a", skirt=1.34, belt="#c0a476", hat=hood("#6d2e33"), nose=0.85, jaw=0.9, brow=0.7),
    look(skin=SK[4], s=1.0, wide=1.05, top="#94754a", legs="#51403a", hair=dict(c="#9a6a3c", thick=0.04), stubble=0.3, mouth=1.1),
    look(skin=SK[1], s=1.02, wide=1.2, belly=0.13, top="#5e4a5a", legs="#2c2526", hat=coif("#7a3a30"), beard=dict(c="#8a8078", long=0.08), wrinkles=0.8),
]
N = len(LOOKS)
SLOT0 = 8  # face rows 8..17 belong to the crowd


def _side(s, R, e):
    return np.column_stack((np.cross(s, R), s, R))


def pose_args(kind, k, u=0.0):
    """Arguments of person() for one pose at the origin, looking along +z."""
    s = k.s
    H = lambda x, y, z: V(x, y, z) * s
    down = lambda e: (H(0.42 * e, 1.42, 0.16), None, dict(curl=0.4))
    if kind == "idle":
        return dict(lean=0.03, hands=(down(-1), down(1)))
    if kind == "torch":  # right hand holds a torch up in front
        d = unit(V(0.10, 1, 0.12))
        return dict(lean=0.05, hands=((H(-0.42, 2.62, 0.52), grip(d, V(-0.4, 0, 1)), dict(curl=1.0)), down(1)), head=(0, 0.02, 0))
    if kind == "fist":
        return dict(lean=0.10, bank=-0.05, hands=((H(-0.50, 3.22, 0.36), rot(-0.3) @ tilt(0.1), dict(curl=1.0)), (H(0.45, 1.75, 0.42), None, dict(curl=0.9))), head=(0, 0.06, 0.05))
    if kind == "point":
        d = unit(V(0.1, 0.10, 1))
        return dict(lean=0.10, hands=((H(-0.20, 2.42, 1.00), np.column_stack((np.cross(d, up), d, up)), dict(curl=0.2, point=1.0)), down(1)))
    if kind == "recoil":  # shrinks from the light behind raised hands
        return dict(lean=-0.24, drop=0.10, shift=(0, -0.10), hands=((H(-0.20, 2.60, 0.44), tilt(0.35) @ rot(0.4), dict(curl=0.15, spread=0.8)), (H(0.28, 2.46, 0.50), tilt(0.35) @ rot(-0.4), dict(curl=0.15, spread=0.8))), head=(0.25, -0.10, 0.10))
    if kind == "up":  # looks at the sky, a palm out
        return dict(lean=-0.08, hands=((H(-0.42, 2.20, 0.62), tilt(pi / 2) @ rot(pi), dict(curl=0.15)), down(1)), head=(0, 0.62, 0))
    if kind == "warm":  # sits on the ground, hands to the fire
        return dict(lean=0.28, sit=0.42 * s, feet=((H(-0.26, 0, 0.78), 0.2), (H(0.24, 0, 0.72), -0.15)), hands=((H(-0.22, 1.28, 0.80), tilt(pi / 2 - 0.4), dict(curl=0.2, spread=0.6)), (H(0.24, 1.32, 0.78), tilt(pi / 2 - 0.4), dict(curl=0.2, spread=0.6))), head=(0, -0.05, 0))
    if kind == "seat":  # on a bench at the table
        return dict(lean=0.12, sit=0.98 * s, feet=((H(-0.2, 0, 0.62), 0), (H(0.2, 0, 0.58), 0)), hands=((H(-0.30, 1.72, 0.62), None, dict(curl=0.8)), (H(0.34, 1.70, 0.60), None, dict(curl=0.4))))
    if kind == "kneel":
        return dict(lean=0.22, drop=0.70, feet=((H(-0.18, 0, 0.34), 0), (H(0.18, 0.02, -0.72), 0, 0.9)), hands=((H(-0.10, 2.0, 0.50), tilt(0.3), dict(curl=0.1)), (H(0.10, 2.0, 0.50), tilt(0.3), dict(curl=0.1))), head=(0, -0.10, 0))
    if kind == "run":
        return run_args(s, u)
    raise ValueError(kind)


STRIDE = 3.5  # ground covered by one full cycle of the run, for s = 1


def run_args(s, u, lean=0.30, arms=True):
    feet = []
    for i in (0, 1):
        q = (u + 0.5 * i) % 1
        x = (-1, 1)[i] * 0.10 * s
        if q < 0.36:
            z, y, pitch = lerp(0.63, -0.63, q / 0.36), 0.0, max(0, (q - 0.22) / 0.14) * 0.55
        else:
            w = (q - 0.36) / 0.64
            z, y, pitch = lerp(-0.63, 0.63, w * w * (3 - 2 * w)), 0.62 * sin(pi * w) ** 0.8 * (1 - 0.35 * w), lerp(1.1, -0.30, w)
        feet.append((V(x, y * s, z * s), 0.0, pitch))
    sw = cos(2 * pi * u)
    hands = [(V(0.36 * e, 1.86 + 0.34 * max(0, e * sw), 0.18 + 0.55 * e * sw) * s, None, dict(curl=0.9)) for e in (-1, 1)] if arms else None
    return dict(lean=lean, drop=0.16 - 0.10 * abs(sin(2 * pi * u + 0.5)), feet=feet, hands=hands, twist=-0.22 * sw, head=(0.15 * sw, 0.18, 0.04 * sw), sway=-0.9)


class Baked:
    """Vertices of every look in every pose, and where the torch hand is."""

    def __init__(self, poses, cycle=8):
        self.v, self.i, self.grip = {}, {}, {}
        for j, k in enumerate(LOOKS):
            for name in poses:
                for u in range(cycle) if name == "run" else (0,):
                    m = Mesh()
                    m.table = None
                    J = person(m, k, V(0, 0, 0), 0.0, face={}, slot=SLOT0 + j, low=True, **pose_args(name, k, u / cycle))
                    v, i = m.pack()
                    key = (j, name, u) if name == "run" else (j, name)
                    self.v[key], self.i[j], self.grip[key] = v, i, J.hands[0]
        self.cycle = cycle

    def put(self, m, j, a, b=None, w=0.0, p=(0, 0, 0), yaw=0.0, s=1.0, pitch=0.0):
        v = self.v[(j, *a)] if isinstance(a, tuple) else self.v[(j, a)]
        if b is not None and w > 0.002:
            v = v + (self.v[(j, *b) if isinstance(b, tuple) else (j, b)] - v) * np.float32(w)
        R = (rot(yaw) @ tilt(pitch)).astype("f4")
        out = v.copy()
        out[:, :3] = v[:, :3] @ (R.T * np.float32(s)) + np.asarray(p, "f4")
        out[:, 3:6] = v[:, 3:6] @ R.T
        m.v.append(out)
        m.i.append(self.i[j] + m.count)
        m.count += len(out)

    def run(self, m, j, u, **a):
        x = (u % 1) * self.cycle
        k = int(x)
        self.put(m, j, ("run", k), ("run", (k + 1) % self.cycle), x - k, **a)

    def hold(self, j, a, b, w, p, yaw, s=1.0):
        """The torch hand of a placed person: position and frame."""
        (x, R), (y, _) = self.grip[(j, a)], self.grip[(j, b)]
        A = rot(yaw)
        return np.asarray(p) + A @ (lerp(x, y, w) * s), A @ R


def faces(m, mood, t):
    """One expression for each crowd look, slightly out of step."""
    for j, k in enumerate(LOOKS):
        m.table[SLOT0 + j, :9] = face_row(k, mood(j, t))
