"""Through the Earth in one flight of the camera. Scene time equals narration time (words.json).

The four takes below are one move: they meet inside a glow, a cloud or a wall of lava, never on a cut.
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from engine.animation import gesture, mood
from engine.characters import _tube, measure
from engine.characters.presets import granny, hero, kozak, petro
from engine.core import V, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from engine.lighting import SUNS
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from kit import cube, orb, person, placed
from props import CORE, RP, SEA, SIGNS, SPACE, moon, on_wall, radius, stamp, turned, world
from rig import K, Take, track

END = 61.4
T1, T2, T3 = 28.3, 36.6, 49.1  # where the takes meet
PETRO = kozak
OLGA = granny.remix("granny-well", accessories=[a for a in granny.data["accessories"] if a["type"] != "cane"])
FISHER = petro.remix("fisher")
BOY = hero
GRAN = V(0.0, 0, -3.65)
BOAT = SEA + V(4.6, 0, 0.6)
SUNS["evening"] = ((-0.62, 0.52, 0.58), 0.8, 0.0)
SUNS["below"] = (SUNS["evening"][0], 0.0, 0.0)
SUNS["ocean"] = ((-0.45, 0.62, 0.64), 0.0, 0.0)

# ---------- where Petro is ----------
deep = track([(0, -1.95), (3.72, -1.95), (4.3, -8), (5, -20), (8, -28), (9, -45), (10, -62), (11.1, -86), (12.2, -112), (13.6, -146),
              (15.3, -188), (16.4, -222), (17.2, -243), (18.3, -250), (19.6, -251.5), (20.6, -253), (21.15, -257), (21.7, -272), (22.3, -296), (24, -372),
              (26, -462), (28.3, -566), (28.9, -594)], 0.1)
sea_y = track([(36, -40), (37.8, -34), (38.3, -9), (38.75, 1.5), (39.2, 3.6), (39.8, 4.3), (42, 4.35), (44.6, 4.1), (45.3, 3.6), (45.8, 1.0),
               (46.3, -9), (47, -32), (48.2, -88), (49.2, -160), (50, -225)], 0.1)
home_y = track([(48.6, -190), (49.1, -165), (49.5, -130), (50.2, -70), (50.7, -26), (51.05, -3), (51.4, 3.4), (51.9, 4.6), (55, 4.5), (58.6, 4.2),
                (59.3, 3.9), (59.8, 1), (60.3, -8), (61, -26), (62.5, -60)], 0.1)
dot_y = track([(28.2, -0.9), (28.6, -5), (29.05, -9.1), (29.5, -8.9), (30.7, 9.2), (31.1, 9.0), (32.5, 0), (34.7, -9.3), (37, -9.5)], 0.16)
small = track([(28.35, 0.30), (29.6, 1.25), (33.9, 1.25), (35.4, 0.8)], 0.2)
dot_spin = track([(28.2, 3.1), (29.05, 3.1), (29.6, 2 * pi), (30.6, 2 * pi), (31.3, 3 * pi), (37, 3 * pi)], 0.12)
sea_spin = track([(36, 2.6, 0, 0), (38.6, 3.3, 0, 0), (39.8, 3.9, 0.05, 0), (40.4, 2.2, 0, 0), (42.3, 1.75, 0, 0), (43.0, 1.2, 0, 0), (44.8, 1.3, 0, 0),
                  (45.5, 1.7, 0.2, 0.1), (46.2, 2.6, 1.2, 0), (47.0, 5.2, 1.7, 0.1), (48.0, 7.4, pi, 0), (49.2, 8.4, pi, 0)], 0.14)
home_spin = track([(48.6, 0.1, 0, 0), (49.4, 0.45, 0, 0), (50.2, 0.7, 0, 0.1), (51.4, 2.2, 0, 0), (52.4, 3.0, 0, 0), (54.8, 3.2, 0, 0),
                   (55.5, 6.8, 0, 0), (56.8, 8.2, 0, 0), (57.5, 9.42, 0, 0), (62.5, 9.6, 0, 0)], 0.16)


def sway(t, y):
    """A little drift off the axis where the shaft is wide."""
    k = np.clip((-np.asarray(y) - 12) / 40, 0, 1)
    k = 0.75 * k**4 * (35 - 84 * k + 70 * k**2 - 20 * k**3)  # no kink, or the camera would jolt
    return k * np.sin(1.9 * t), k * np.sin(1.4 * t + 1)


def line(f, o):
    def at(t):
        t = np.asarray(t, float)
        y = f(t)[..., 0]
        x, z = sway(t, y)
        return np.stack((x + o[0], y + o[1], z + o[2]), -1)

    return at


def fixed(o):
    return lambda t: np.broadcast_to(np.asarray(o, float), (*np.shape(t), 3))


fall, dive, climb = line(deep, V(0, 0, 0)), line(sea_y, SEA), line(home_y, V(0, 0, 0))
dot = lambda t: np.stack((0 * np.asarray(t, float) + SPACE[0], dot_y(t)[..., 0], 0 * np.asarray(t, float)), -1)

# ---------- the camera ----------
D = 180
down = Take("down", 0.0, [
    K(-0.6, "W", (0, -1.7, 0), -0.2, 1.42, 8.2, 56),
    K(0.0, "W", (0, -1.7, 0), 0.25, 1.32, 7.6, 56),
    K(0.8, "W", (0, 0.2, 0), 1.1, 0.72, 7.6, 64, 5),
    K(1.6, "W", (0.2, 1.0, -1.5), 2.0, 0.24, 7.6, 64, 6),
    K(2.25, "W", (0, 0.6, 0), 3.0, 0.85, 7.4, 64, 0),
    K(2.85, "P", (0, 0.7, 0), 3.7, 0.95, 3.4, 66, -6),
    K(3.6, "P", (0, 0.65, 0), 4.3, 0.70, 2.75, 66, -4),
    K(4.05, "W", (0, -1.0, 0.4), 4.7, 1.42, 6, 66, 0, 1),
    K(4.75, "W", (0, -1.7, 1.2), 6.25, -0.72, 5, 56, 0, 1),
    K(6.0, "W", (0.2, -1.1, 1.1), 6.4, -0.66, 4.4, 48, 5, 1),
    K(7.35, "W", (-0.1, -1.7, 1.2), 6.55, -0.72, 5, 48, -5, 1),
    K(7.9, "W", (0, -7, 0.6), 6.9, 0.7, 6, 64, 0, 1),
    K(8.5, "P", (0, 0, 0), 7.2, 1.30, 9.0, 68),
    K(9.4, "P", (0, 0.2, 0), 7.9, 0.95, 4.8, 66, 8),
    K(10.4, "P", (0, 0, 0), 8.8, 0.0, 4.4, 66, 0),
    K(11.3, "P", (0, 0, 0), 9.5, -0.85, 4.7, 66, -10),
    K(12.3, "P", (0, 0, 0), 10.2, -0.55, 4.5, 66, 6),
    K(13.3, "P", (0, 0.55, 0), 10.75, -0.18, 2.9, 60, 4),
    K(14.3, "P", (0, 0.6, 0), 11.15, 0.05, 2.7, 60, -4),
    K(15.3, "P", (0, 0, 0), 11.6, 1.05, 6.5, 72),
    K(16.5, "P", (0, 0, 0), 12.1, 1.22, 7.0, 74),
    K(17.1, "P", (0, 0, 0), 12.25, 1.12, 5.8, 72),
    K(17.7, "P", (0, 1.0, 0), 12.4, 0.25, 10.5, 68),
    K(18.7, "P", (0, 1.9, -1), 12.5, -0.06, 8.6, 66, -3),
    K(19.8, "P", (0, 1.3, 0), 12.65, -0.12, 6.4, 62, 3),
    K(20.7, "P", (0, 0.6, 0), 12.9, -0.02, 3.2, 58, 0),
    K(21.15, "P", (0, 0.5, 0), 13.05, 0.25, 3.5, 62),
    K(21.65, "P", (0, 0, 0), 13.4, 1.05, 11.0, 74),
    K(22.5, "P", (0, 0, 0), 13.6, 1.55, 6.0, 68, 8),
    K(23.6, "P", (0, 0, 0), 13.95, 2.65, 5.0, 66, -4),
    K(24.8, "P", (0, 0, 0), 14.35, 3.35, 4.6, 66, 6),
    K(25.8, "P", (0, 0, 0), 14.65, 2.75, 4.4, 66, -6),
    K(26.9, "P", (0, -0.75, 0), 14.95, 3.12, 2.5, 58, 3),
    K(27.7, "P", (0, -0.6, 0), 15.2, 3.20, 2.7, 60, -4),
    K(28.3, "P", (0, 0, 0), 15.35, pi, 4.4, 62, 0),
    K(29.0, "P", (0, 0, 0), 15.45, pi, 6.0, 62, 0),
], end=T1, sd=0.13, light="evening", shadow=((0, 0, 0), 34), anchors=dict(P=fall, W=fixed((0, 0, 0))),
    fast=((3.6, 5.2), (7.4, T1)), rush=((3.7, 5.0), (21.2, 26.4), (27.7, T1)))

F0 = 15.35 - 5 * pi  # the same side of Petro, seen upside down
space = Take("space", T1, [
    K(27.7, "Q", (0, 0, 0), F0 - 0.4, 0.0, 0.85, 62, D),
    K(28.3, "Q", (0, 0, 0), F0, 0.0, 1.32, 62, D),
    K(28.65, "Q", (0, 0, 0), F0 + 0.05, 0.02, 4.0, 62, D + 15),
    K(28.95, "Q", (0, 0.6, 0), F0 + 0.08, 0.06, 8.5, 64, D + 50),
    K(29.4, "S", (0, 0.5, 0), F0 + 0.12, 0.10, 19, 64, D + 130),
    K(29.85, "S", (0, 4.0, 0.5), 0.05, 0.02, 25, 62, 2 * D),
    K(30.8, "S", (0, 3.9, 0.5), 0.42, 0.14, 28, 62, 2 * D + 4),
    K(32.3, "S", (0, 3.6, 0.5), -0.05, 0.05, 27, 62, 2 * D),
    K(33.6, "S", (0, 1.5, 0), -0.48, -0.16, 24, 62, 2 * D - 4),
    K(34.6, "Q", (0, 0, 0), -0.55, -0.55, 12, 62, 2 * D + 50),
    K(35.5, "Q", (0, 0, 0), -0.1, -1.0, 9.0, 62, 3 * D),
    K(36.2, "Q", (0, 0, 0), 0.5, -1.35, 5.0, 64, 3 * D),
    K(36.9, "Q", (0, 0, 0), 0.9, -1.45, 1.6, 66, 3 * D),
], end=T2, sd=0.13, light="below", shadow=((SPACE[0], 0, 0), 14), anchors=dict(Q=dot, S=fixed(SPACE)), fast=((T1, 30.4), (33.8, T2)), rush=((T1, 29.4),))

ocean = Take("ocean", T2, [
    K(36.2, "W", (0, 0, 0), 0.5, 1.42, 66, 66),
    K(36.6, "W", (0, 0, 0), 0.75, 1.36, 54, 66),
    K(37.3, "W", (0, 0, 0), 1.4, 0.75, 25, 66, 8),
    K(38.0, "W", (0, 2.0, 0), 2.15, 0.10, 8.6, 68, 4),
    K(38.6, "W", (0, 3.4, 0), 2.75, -0.24, 7.2, 70, -6),
    K(39.6, "P", (0, 0.2, 0), 3.7, 0.18, 5.0, 64, 0),
    K(40.35, "W", (2.2, 3.1, 0.0), 4.12, 0.20, 8.2, 62, 4),
    K(40.95, "W", (3.8, 2.8, 0.3), 4.16, 0.08, 5.4, 60, 2),
    K(41.4, "W", (4.2, 2.55, 0.5), 4.22, 0.02, 3.7, 58, 0),
    K(42.3, "W", (4.4, 2.6, 0.6), 4.42, 0.0, 3.2, 56, -3),
    K(42.95, "P", (0.6, 0.4, 0), 6.5, 0.06, 4.2, 60, 5),
    K(43.6, "P", (0, 0.5, 0), 7.15, -0.02, 3.5, 58, 0),
    K(44.7, "P", (0, 0.5, 0), 7.65, -0.10, 3.1, 56, -4),
    K(45.35, "P", (0, 0.2, 0), 8.0, 0.35, 4.6, 62),
    K(45.95, "W", (0, 0.2, 0), 8.45, 1.28, 6.0, 66),
    K(46.35, "P", (0, 0, 0), 8.8, 1.46, 8.5, 68),
    K(46.95, "P", (0, 0, 0), 9.15, 1.70, 6.0, 68, 8),
    K(47.6, "P", (0, 0, 0), 9.5, 2.60, 4.8, 66, -5),
    K(48.25, "P", (0, 0, 0), 9.85, 3.25, 4.4, 66, 4),
    K(49.1, "P", (0, 0, 0), 10.2, pi, 3.6, 64, 0),
    K(49.6, "P", (0, 0, 0), 10.4, pi, 3.6, 64, 0),
], end=T3, sd=0.13, light="ocean", shadow=(SEA, 26), anchors=dict(P=dive, W=fixed(SEA)), fast=((T2, 40), (42.3, 43.4), (45, T3)), rush=((46, T3), (38.0, 38.9)))

home = Take("home", T3, [
    K(48.6, "P", (0, 0, 0), -0.4, 0.0, 3.6, 64),
    K(49.1, "P", (0, 0.1, 0), 0.0, 0.0, 3.5, 64),
    K(49.55, "P", (0, 0.6, 0), 0.45, -0.08, 2.6, 58, -4),
    K(49.95, "P", (0, 0.6, 0), 0.85, 0.08, 2.7, 60, 4),
    K(50.25, "P", (0, 0, 0), 1.1, 1.15, 8.0, 68),
    K(50.55, "P", (0, 0, 0), 1.4, 1.50, 22.0, 72),
    K(50.95, "W", (0, -1.5, 0), 1.8, 1.42, 13.5, 72, 4),
    K(51.75, "P", (0, -0.3, 0), 2.7, 0.30, 8.0, 66, 4),
    K(52.45, "W", (0, 2.6, -2.2), 4.1, 0.10, 6.6, 62, 0),
    K(53.4, "W", (0, 2.05, -2.9), 5.2, 0.02, 3.7, 56, -4),
    K(54.75, "W", (0, 2.05, -2.9), 5.45, 0.05, 3.3, 54, 3),
    K(55.1, "W", (0, 3.3, -1.2), 6.05, 0.06, 5.4, 60, 0),
    K(55.55, "P", (0, 0.4, 0), 6.95, -0.08, 4.0, 60, -3),
    K(56.7, "P", (0, 0.4, 0), 8.0, -0.02, 3.7, 58, 3),
    K(57.45, "W", (0, 3.1, -1.95), 10.35, 0.10, 7.6, 62, 0),
    K(58.6, "W", (0, 3.25, -1.85), 11.0, 0.03, 7.0, 62, -3),
    K(59.25, "P", (0, 0.2, 0), 11.4, 0.18, 5.2, 62, 0),
    K(59.85, "W", (0, 0.3, 0), 11.9, 1.05, 7.0, 62, 0),
    K(60.4, "W", (0, -1.4, 0), 12.35, 1.40, 8.0, 60, 0),
    K(61.4, "W", (0, -1.6, 0), 12.75, 1.44, 8.2, 58, 0),
    K(62.2, "W", (0, -1.7, 0), 13.1, 1.46, 8.6, 58, 0),
], end=END, sd=0.13, light="evening", shadow=((0, 0, 0), 34), anchors=dict(P=climb, W=fixed((0, 0, 0))), fast=((T3, 52.6), (54.9, 55.6), (56.9, 57.6), (58.9, 60.6)), rush=((T3, 51.2),))


# ---------- helpers ----------
def facing(take, t, late=0.3):
    """In free fall Petro keeps turning after the camera, a little late: yaw, pitch, roll."""
    k = len(take.anchors)
    a, b = take.dials(np.array([t - late, t]))[:, k + 3 : k + 5]
    return a[0] + 0.45 * sin(1.3 * t), -(0.5 * a[1] + 0.5 * b[1]) + 0.12 * sin(1.7 * t + 1), 0.16 * sin(2.1 * t)


def turned_body(a):
    return rot(a[0]) @ tilt(a[1]) @ roll(a[2])


def body(m, t, p, R, hands, face, s=1.0, kick=0.0, spread=0.24, bend=0.0, turn=0.0, nod=0.0, spec=PETRO, id="petro"):
    """Petro in the air: p is the middle of his body, R turns all of him."""
    z = measure(spec).size
    w = 9 * t
    feet = [(z * V(-spread, 0.10 + bend + 0.13 * kick * sin(w), -0.12 - 0.5 * bend + 0.36 * kick * sin(w)), None),
            (z * V(spread, 0.10 + bend - 0.13 * kick * sin(w), -0.12 - 0.5 * bend - 0.36 * kick * sin(w)), None)]
    return placed(m, R * s, np.asarray(p, float) - R @ V(0, 1.5 * z * s, 0), lambda n: person(n, t, spec, (0, 0, 0), 0.0, id, hands, feet=feet, expression=face, turn=turn, nod=nod))


def wings(t, k=1.0, y=2.05):
    """Arms spread and flapping in the wind."""
    return [V(-1.0, y + 0.22 * k * sin(13 * t), 0.15 + 0.15 * k * cos(11 * t)), V(1.0, y + 0.22 * k * sin(13 * t + 1.7), 0.15 + 0.15 * k * cos(11 * t + 1))]


def mix(a, b, u):
    return [lerp(np.asarray(x, float), np.asarray(y, float), u) for x, y in zip(a, b)]


def dust(m, t, p, way, n=44, seed=4, tall=26.0):
    """Bright specks and wind lines standing still in the shaft while we rush past."""
    a = np.random.default_rng(seed).random((4, n))
    y = (a[0] * tall - p[1]) % tall - tall / 2 + p[1]
    y = p[1] + ((a[0] * tall - p[1]) % tall) - tall / 2
    r = 1.5 + 3.2 * a[1]
    q = np.stack((p[0] * 0 + m.axis[0] + r * np.sin(6.28 * a[2]), y, m.axis[2] + r * np.cos(6.28 * a[2])), 1)
    m.air.emit(q, 0.022 + 0.03 * a[3], 0.85, 0, a[3])


def smoking(m, t, head, H, back, k=1.0):
    """The ends of the moustache glow, and smoke trails behind."""
    for d in (-1, 1):
        tip = head + H @ V(0.31 * d, -0.20, 0.52)
        orb(m, tip, 0.045 + 0.012 * sin(31 * t + d), "#ff7a1c", n=9)
        for i in range(9):
            u = (2.1 * t + i / 9 + 0.21 * d) % 1
            m.air.emit(tip + back * (2.6 * u) + 0.12 * V(sin(9 * u + i), 0, cos(8 * u + 2 * i)) * u, 0.07 + 0.34 * u, 0.75 * k * (1 - u) * min(1, 8 * u), 3, 0.3 + 0.1 * i)


def depth_light(m, y, seed, warm=1.0):
    """Air under the ground by the depth of the camera: brown, blue-grey, red."""
    lay = (-84, -112) if seed == 0 else (-34, -66)
    k = ease(1.0, -9, y)
    c = lerp(V(0.12, 0.065, 0.05), V(0.085, 0.09, 0.17), ease(lay[0] + 6, lay[0] - 6, y))
    c = lerp(c, V(0.36, 0.075, 0.035), ease(lay[1] + 4, lay[1] - 12, y))
    m.uniforms["murk"] = (*c, k)
    return k


def dusk(m, k):
    m.uniforms.update(dawn=0.8 * (1 - k))


def glow(m, p, a):
    m.uniforms.update(flash=a, burst=tuple(p))


def veil(m, colour, a):
    m.uniforms["veil"] = (*colour, float(sat(a)))


GOLD, WHITE = (1.12, 0.82, 0.40), (1.02, 1.03, 1.05)


def babusia(m, t, face, lean=0.0, hands=None, **kw):
    return person(m, t, OLGA, GRAN, 0.0, "granny", hands, lean=lean, expression=face, **kw)


# ---------- 1 down the well ----------
SIDE = 1  # which side of Petro the bullet flies on
FLOOR = -3.46
CRACK, BREAK = 3.05, 3.74


def pit(m, t):
    """Clay floor of the well: cracks, then falls."""
    if t < BREAK:
        a = np.linspace(0, 2 * pi, 33)
        r = np.linspace(0, 2.62, 6)[:, None]
        h = 0.06 * np.sin(3 * a + 4 * r) * r
        m.add(np.stack((r * np.sin(a), FLOOR + h, r * np.cos(a)), 2)[::-1], 80, 0, uv=np.stack((a + 0 * r, FLOOR + 3 * r + 0 * a, r + 0 * a), 2))
        u = ease(CRACK, BREAK, t)
        for i in range(6):
            b = i * 1.05 + 0.4
            p = [V(0.12 * sin(b), FLOOR + 0.09, 0.12 * cos(b))]
            for j in range(1, 4):
                c = b + 0.35 * (-1) ** (i + j)
                p.append(V(0.8 * j * u * sin(c), FLOOR + 0.12, 0.8 * j * u * cos(c)))
            if u > 0.03:
                _tube(m, p, np.array([0.07, 0.06, 0.045, 0.01]) * u, 52, 0, n=6)
    else:
        s = t - BREAK
        rng = np.random.default_rng(6)
        for i in range(16):
            b, r, w = rng.uniform(0, 2 * pi), rng.uniform(0.3, 2.2), rng.uniform(0.3, 0.7)
            y = FLOOR - 15 * s * s * rng.uniform(0.8, 1.2) - 1.5 * s
            if y > -60:
                orb(m, V(r * sin(b), y, r * cos(b)), (w, 0.6 * w, w), ("#8a5233", "#74432a", "#9c6240")[i % 3], roll(5 * s + i) @ tilt(3 * s), n=9)


def dig(m, t):
    """Petro in the pit, shovelling."""
    w = 2 * pi * 1.35 * t
    push = 0.5 + 0.5 * sin(w)
    yaw = lerp(0.35, 4.0, ease(0.9, 2.7, t))
    feet = [(V(0, FLOOR, 0) + rot(yaw) @ V(0.24 * d, 0.02, 0.1 * d), None, rot(yaw)) for i, d in enumerate((-1, 1))]
    scoop = V(0.28, lerp(0.35, 1.25, push), lerp(0.75, 0.55, push))
    R = roll(-0.35) @ tilt(lerp(0.45, 1.15, push))
    grip = [scoop + R @ V(0, 1.45, 0), scoop + R @ V(0, 0.8, 0)]
    look = 1 - ease(0.7, 1.5, t)
    crash = ease(CRACK, CRACK + 0.3, t)
    if crash > 0:
        grip = mix(grip, [V(-0.8, 1.9, 0.5), V(0.8, 1.9, 0.5)], crash)
    face = mood(t, [(0, "happy"), (1.5, "determined"), (CRACK, "surprised"), (3.6, "shock")], blinks=(1.1,))
    person(m, t, PETRO, (0, FLOOR, 0), yaw, "petro", grip, feet=feet, bob=-0.10 * push * (1 - crash), lean=0.30 * push * (1 - crash), nod=-0.95 * look - 0.1 - 0.35 * ease(2.3, 2.9, t), expression=face)
    A = rot(yaw)
    z = measure(PETRO).size
    s = scoop if crash == 0 else V(0.8, 0.9, 0.6)
    stamp(m, "shovel", V(0, FLOOR, 0) + z * (A @ s), A @ R)
    rng = np.random.default_rng(9)  # clay flying out of the well
    for i in range(34):
        t0, a, r, v = i * 0.092 - 0.6, rng.uniform(0, 2 * pi), rng.uniform(1.2, 3.4), rng.uniform(9.5, 12.0)
        s = t - t0
        if 0 < s < 2.6 and t0 < CRACK:
            y = -2.4 + v * s - 5.5 * s * s
            if y > -2.6 and (y > 1.0 or r * s < 1.6):
                orb(m, V(r * s * sin(a), y, r * s * cos(a)), 0.10 + 0.10 * rng.uniform(), ("#8a5233", "#74432a", "#9c6240")[i % 3], rot(5 * s), n=9)


def act_down(m, t):
    y = float(m.eye[1])
    k = depth_light(m, y, 0)
    dusk(m, k)
    m.axis = V(0, 0, 0)
    p = fall(t)
    if t < 9.4:
        lean = 0.10 + 0.75 * ease(3.9, 4.5, t)
        shout = gesture(t, 4.7, 7.9)
        hands = [V(-0.62 - 0.1 * shout, 1.22 + 0.12 * shout * sin(9 * t), 1.02), V(0.62 + 0.1 * shout, 1.22 + 0.12 * shout * sin(9 * t + 2), 1.02)]
        face = mood(t, [(0, "happy"), (3.1, "surprised"), (4.0, "shock"), (6.4, "scared")], blinks=(1.2, 5.9, 7.2))
        babusia(m, t, face, lean=lean, hands=hands, nod=0.30 + 0.12 * sin(8 * t) * shout, turn=0.12 * sin(3 * t))
    if t < 7.4:
        pit(m, t)
    if t < BREAK:
        dig(m, t)
        return
    # ---- falling ----
    a = np.array(facing(down, max(t, 8.6))) if t > 5.2 else np.array([3.9 + 0.8 * (t - 3.7), -0.5 * ease(3.8, 4.4, t), 0])
    R = turned_body(a)
    arms = wings(t)
    face = mood(t, [(3.6, "shock"), (9.5, "scared"), (10.9, "surprised"), (12.2, "fear"), (13.5, "squint"), (15.2, "surprised"), (18.0, "smile"),
                    (19.4, "happy"), (20.6, "joy"), (21.05, "shock"), (23.2, "scared"), (24.3, "smug"), (25.3, "fear"), (26.7, "surprised"), (27.6, "smug")],
                blinks=(10.4, 14.0, 17.0, 19.0, 26.95, 27.4))
    kick, nod, turn = 1.0, 0.0, 0.0
    fan = gesture(t, 13.0, 15.1)
    if fan > 0:  # fans the smoking moustache
        arms = mix(arms, [V(-0.42 + 0.14 * sin(24 * t), 2.35, 0.95), V(0.42 + 0.14 * sin(24 * t), 2.35, 0.95)], fan)
    calm = ease(17.6, 18.8, t) - ease(21.05, 21.3, t)
    if calm > 0:  # hovers, arms folded behind the head: finally some rest
        arms = mix(arms, [V(-0.62, 2.45, -0.10), V(0.62, 2.45, -0.10)], ease(19.4, 20.2, t) * calm) if t > 19.4 else mix(arms, [V(-0.95, 1.65, 0.3), V(0.95, 1.65, 0.3)], calm)
        kick = 1 - 0.85 * calm
    brake = gesture(t, 25.1, 26.6)
    if brake > 0:
        arms = mix(arms, [V(-0.55, 2.0, 1.1), V(0.55, 2.0, 1.1)], brake)
    shrug = gesture(t, 26.8, 28.6)
    if shrug > 0:
        arms = mix(arms, [V(-0.92, 1.75, 0.55), V(0.92, 1.75, 0.55)], shrug)
        kick, turn = 1 - 0.6 * shrug, 0.18 * sin(5 * t) * shrug
    head, H = body(m, t, p, R, arms, face, kick=kick, nod=nod, turn=turn)
    if 12.6 < t < 17:
        smoking(m, t, head, H, V(0, 1, 0), ease(12.6, 13.2, t) - ease(15.8, 17, t))
    dust(m, t, p, 1)
    lava = ease(-108, -122, p[1])
    glow(m, p + V(1.5, -5, 2.5), 0.30 * lava * (1 + 0.2 * sin(17 * t)))
    if 20.9 < t < 22.2:  # shoots through the centre
        for i in range(12):
            u = t - 21.15 - 0.02 * i
            if 0 < u < 0.7:
                b = i * 2.4
                m.air.emit(CORE + V((1 + 8 * u) * sin(b), 3 - 6 * u, (1 + 8 * u) * cos(b)), 0.5 + 2.4 * u, 0.7 * (1 - u / 0.7), 2, 0.1 * i)
    if 22.0 < t < 26.6:  # overtakes a bullet
        e = unit((m.eye - p) * V(1, 0, 1) + V(0, 1e-6, 0))
        side = V(-e[2], 0, e[0])
        ahead = lerp(9.0, 1.4, ease(22.3, 23.5, t)) - 2.6 * ease(23.4, 24.9, t) - 13 * ease(24.6, 25.9, t)
        q = p - up * ahead + side * 1.55 * SIDE + e * 0.5
        stamp(m, "bullet", q, rot(6 * t) @ roll(0.05 * sin(30 * t)), 1.35)
        for i in range(5):
            m.air.emit(q + V(0, 1.1 + 0.6 * i, 0), 0.12 + 0.06 * i, 0.4 - 0.07 * i, 2, 0.2 * i)
    veil(m, (0.95, 0.30, 0.07), 0.86 * ease(28.10, 28.28, t))


# ---------- 2 why: a swing ----------
PIVOT = SPACE + V(0, 15.4, 4.0)


def act_space(m, t):
    m.uniforms.update(space=1.0)
    p = dot(t)
    s = float(small(t)[0])
    v = float(dot_y(t, 1)[0]) if False else float((dot_y(t + 0.02)[0] - dot_y(t - 0.02)[0]) / 0.04)
    a = float(dot_spin(t)[0])
    if s < 0.6:
        R = turned_body((F0 + pi + 0.02, pi, 0)) if t < 29.0 else rot(a + F0) @ tilt(a)
    R = rot(a + F0) @ tilt(a)
    face = mood(t, [(28, "smug"), (28.9, "joy"), (31.2, "shock"), (32.6, "surprised"), (34.2, "smile"), (35.0, "happy")])
    arms = wings(t, 1.0, 2.5) if t > 28.9 else mix([V(-0.92, 1.75, 0.55), V(0.92, 1.75, 0.55)], wings(t, 1.0, 2.5), ease(28.4, 28.9, t))
    body(m, t, p, R, arms, face, s=s, kick=0.8)
    if abs(v) > 1.5 and t > 28.6:  # a tail that shows the speed
        L = min(5.5, 0.42 * abs(v)) * ease(28.6, 29.0, t)
        b = p - V(0, np.sign(v) * 1.35 * s, 0)
        for d in (-0.42, 0, 0.42):
            w = (1.0 if d == 0 else 0.62) * L
            _tube(m, [b + V(d * s, 0, 0.1), b + V(d * s, -np.sign(v) * w * 0.5, 0.1), b + V(d * s, -np.sign(v) * w, 0.1)], np.array([0.12, 0.09, 0.01]) * s, 52, 1, n=7)
    # The swing keeps the same beat.
    moon(m, PIVOT + V(0, 1.6, 0))
    q = float(np.clip(dot_y(t)[0] / 9.2, -1, 1))
    th = -0.80 * q
    L = 5.2
    S = roll(th)
    F = rot(pi / 2)
    seat = PIVOT + S @ V(0, -L, 0)
    for d in (-1, 1):
        m.rod(PIVOT + V(0, 0, 0.8 * d), seat + S @ V(0, 0, 0.8 * d), 0.065, 18, 0xF6EFE2)
    turned(m, S, seat, lambda n: cube(n, V(0, 0, 0), (1.0, 0.14, 1.9), "#b5512e"))
    z = measure(BOY).size
    W = S @ F
    feet = [(V(0.2 * d, 0.72, 1.0 + 0.25 * abs(q)), None) for d in (-1, 1)]
    placed(m, W * 1.45, seat - W @ V(0, 1.45 * 1.42 * z, 0), lambda n: person(n, t, BOY, (0, 0, 0), 0.0, "boy", [V(-0.55, 2.35, 0.12), V(0.55, 2.35, 0.12)], feet=feet, bob=0.0, turn=-0.75,
                                                             expression=mood(t, [(28, "joy"), (32, "laugh"), (34, "joy")])))
    # Flying into the clouds of the other side.
    k = ease(35.6, 36.5, t)
    if k > 0:
        rng = np.random.default_rng(3)
        d = unit(p - m.eye)
        for i in range(26):
            o = p + V(0, -1.2 - 2.4 * rng.uniform(), 0) + 2.6 * (rng.random(3) - 0.5) * V(1, 0.6, 1)
            m.air.emit(o, 0.7 + 0.9 * rng.uniform(), 0.8 * k, 2, rng.uniform())
    veil(m, WHITE, ease(36.12, 36.5, t))
    if t < T1 + 0.4:
        veil(m, (0.95, 0.30, 0.07), 0.86 * (1 - ease(T1 + 0.02, T1 + 0.26, t)))


# ---------- 3 the other side ----------
def gulls(m, t):
    for i in range(5):
        a = 0.5 * t + i * 1.3
        o = SEA + V((9 + 2 * i) * cos(a), 8 + 1.6 * i + 0.5 * sin(2 * t + i), (9 + 2 * i) * sin(a))
        R = rot(-a)
        stamp(m, "gull", o, R, 1.3)
        f = 0.5 * sin(7 * t + i)
        for d in (-1, 1):
            _tube(m, [o, o + R @ V(0.75 * d, 0.35 * f + 0.15, 0), o + R @ V(1.6 * d, 0.9 * f, -0.12)], np.array([0.12, 0.15, 0.03]), 18, 0xFBFBF0, n=7, flat=0.35)


def fisher(m, t):
    rock = 0.05 * sin(1.7 * t)
    B = rot(-0.12) @ roll(rock) @ tilt(0.04 * sin(1.3 * t + 1))
    o = BOAT + V(0, 0.10 * sin(1.5 * t), 0)
    stamp(m, "boat", o, B)
    Y = rot(-pi / 2 - 0.1)
    talk = gesture(t, 40.3, 42.7)
    wave = 0.3 * sin(10 * t) * talk
    hands = [V(-0.35, 1.5, 0.75), lerp(V(0.35, 1.35, 0.6), V(0.95, 2.2 + wave, 0.35), talk)]
    face = mood(t, [(36, "neutral"), (38.5, "shock"), (40.3, "surprised"), (41.5, "smile"), (43.2, "happy"), (45.2, "surprised")], blinks=(37.6, 40.9, 42.2, 44.4))

    def draw(n):
        out = person(n, t, FISHER, (0, 0, 0), 0.0, "fisher", hands, expression=face, nod=-0.18, turn=0.08 * sin(3 * t))
        z = measure(FISHER).size
        a = z * V(-0.35, 1.5, 0.75)
        tip = a + V(-1.5, 2.1, 0.9)
        _tube(n, [a - V(-0.25, 0.4, 0.15), lerp(a, tip, 0.5) + V(0, 0.18, 0), tip], np.array([0.05, 0.038, 0.018]), 18, 0x9A6236, n=8)
        n.rod(tip, tip + V(-0.15, -4.0, 0.1), 0.010, 18, 0xF6EFE2, n=5)
        return out

    placed(m, B @ Y, o + B @ V(-0.35, 0.68, 0), draw)
    hop = abs(sin(5 * t)) * 0.12 * gesture(t, 38.3, 45)
    stamp(m, "penguin", o + B @ V(1.35, 0.62 + hop, 0.05), B @ Y @ rot(0.25 * sin(2.2 * t)), 1.0)


def splash(m, t, t0, o, k=1.0):
    s = t - t0
    if 0 < s < 1.2:
        rng = np.random.default_rng(int(10 * t0))
        for i in range(34):
            a, r, v = rng.uniform(0, 2 * pi), rng.uniform(1.5, 5), rng.uniform(6, 13) * k
            y = 1.0 + v * s - 9 * s * s
            if y > 0:
                orb(m, o + V((1.6 + r * s) * sin(a), y, (1.6 + r * s) * cos(a)), rng.uniform(0.06, 0.17), ("#fbfbf0", "#bfe8fb")[i % 2], n=7)


def act_ocean(m, t):
    y = float(m.eye[1])
    k = depth_light(m, y, 1)
    m.axis = SEA
    p = dive(t)
    if t < 47.2:
        fisher(m, t)
        gulls(m, t)
        splash(m, t, 38.42, SEA)
    u = ease(45.5, 46.3, t)
    a = lerp(sea_spin(min(t, 45.4)), np.array(facing(ocean, max(t, 45.5))), u)
    R = turned_body(a) @ roll(0.05 * sin(2.3 * t))
    face = mood(t, [(36, "scared"), (38.7, "surprised"), (40.2, "happy"), (42.9, "joy"), (44.5, "happy"), (45.1, "surprised"), (45.5, "shock"), (47.2, "scared"), (48.6, "squint")],
                blinks=(39.7, 41.3, 43.5, 44.9))
    up_arms = [V(-0.55, 2.95, 0.1), V(0.55, 2.95, 0.1)]
    arms = mix(up_arms, wings(t, 0.4, 1.7), ease(38.6, 39.4, t))
    hail = gesture(t, 42.8, 44.8)
    if hail > 0:  # points down at the water
        arms = mix(arms, [V(-0.8, 1.35, 0.6), V(0.62, 2.5 + 0.22 * sin(11 * t), 0.5)], hail)
    arms = mix(arms, wings(t, 1.2, 2.4), ease(45.0, 45.5, t))
    body(m, t, p, R, arms, face, kick=0.35 + 0.65 * ease(45, 45.5, t), nod=0.35 * gesture(t, 44.8, 45.6))
    if k > 0.02:
        dust(m, t, p, -1)
    lava = ease(-62, -78, p[1])
    glow(m, p + V(1.5, 5, 2.5), 0.30 * lava)
    if t < 37.6:
        rng = np.random.default_rng(5)
        for i in range(22):
            o = SEA + V(9 * (rng.uniform() - 0.5), 34 + 14 * rng.uniform(), 9 * (rng.uniform() - 0.5)) + V(5, 0, 8)
            m.air.emit(o, 2.0 + 2.5 * rng.uniform(), 0.6, 2, rng.uniform())
    veil(m, WHITE, 1 - ease(36.7, 37.15, t))
    if t > 47.8:
        m.ball(SEA + V(0, -190, 0), V(9, 9, 9), 52, 1, n=33, m=21)
        veil(m, GOLD, ease(48.72, 49.05, t))


# ---------- 4 home again ----------
def act_home(m, t):
    y = float(m.eye[1])
    k = depth_light(m, y, 0)
    dusk(m, k)
    m.axis = V(0, 0, 0)
    p = climb(t)
    a = home_spin(t)
    R = turned_body(a) @ roll(0.05 * sin(2.3 * t))
    face = mood(t, [(48, "squint"), (50.4, "surprised"), (51.4, "happy"), (55.1, "joy"), (56.9, "happy"), (57.7, "surprised"), (58.7, "shock"), (59.6, "smile")], blinks=(49.6, 52.3, 54.0, 56.2, 58.2))
    arms = mix([V(-0.55, 2.95, 0.1), V(0.55, 2.95, 0.1)], wings(t, 0.4, 1.7), ease(51.0, 51.8, t))
    fan = gesture(t, 48.6, 50.4)
    arms = mix(arms, [V(-0.42 + 0.14 * sin(24 * t), 2.35, 0.95), V(0.42 + 0.14 * sin(24 * t), 2.35, 0.95)], fan)
    big = gesture(t, 55.0, 57.3)
    arms = mix(arms, [V(-1.15, 2.35 + 0.12 * sin(7 * t), 0.35), V(1.15, 2.35 + 0.12 * sin(7 * t + 1), 0.35)], big)
    THROW, LAND = 58.72, 59.0
    arms = mix(arms, wings(t, 1.1, 2.4), ease(59.2, 59.6, t))
    head, H = body(m, t, p, R, arms, face, kick=0.35 + 0.65 * ease(59.2, 59.6, t), nod=0.30 * gesture(t, 57.4, 59.4), turn=0.55 * ease(57.2, 57.6, t))
    if t < 51.3:
        smoking(m, t, head, H, V(0, -1, 0), 1 - ease(50.4, 51.3, t))
    if k > 0.02:
        dust(m, t, p, 1)
    glow(m, p + V(1.5, -5, 2.5), 0.30 * ease(-108, -122, p[1]))
    if t > 50.3:
        ask = gesture(t, 52.2, 55.0)
        show = ease(57.0, 57.5, t)
        throw = ease(THROW - 0.22, THROW, t)
        base = [V(-0.55, 1.25, 0.8), V(0.55, 1.25, 0.8)]
        hands = mix(base, [V(-0.75, 1.75, 0.6), V(0.75, 1.75 + 0.12 * sin(9 * t), 0.6)], ask)
        lift = lerp(V(0, 1.75 + 0.06 * sin(8 * t), 1.0), V(0, 2.7, 1.15), throw)
        hands = mix(hands, [lift + V(-0.36, 0.3, 0), lift + V(0.36, 0.3, 0)], show * (1 - ease(LAND, LAND + 0.4, t)))
        face = mood(t, [(50, "surprised"), (52.0, "happy"), (53.4, "squint"), (55.2, "surprised"), (56.9, "smug"), (59.1, "laugh")], blinks=(52.8, 54.3, 56.6, 58.1))
        babusia(m, t, face, lean=0.06 + 0.45 * ease(59.4, 60.2, t), hands=hands, nod=-0.28 + 0.55 * ease(59.4, 60.2, t), turn=0.06 * sin(3 * t))
        # The bucket: at her feet, in her hands, on his head.
        z = measure(OLGA).size
        floor = GRAN + V(1.25, 0, 0.35)
        held = GRAN + z * lift - V(0, 0.15, 0)
        crown = head + H @ V(0, 0.98, -0.02)
        if t < THROW:
            stamp(m, "bucket", lerp(floor, held, ease(56.7, 57.3, t)), rot(0.4))
        elif t < LAND:
            u = (t - THROW) / (LAND - THROW)
            stamp(m, "bucket", lerp(held, crown, u) + up * 1.5 * 4 * u * (1 - u) * 0.35, H @ roll(pi * u), 1.0 + 0.75 * u)
        else:
            stamp(m, "bucket", crown, H @ roll(pi), 1.75)
    veil(m, GOLD, 1 - ease(49.12, 49.42, t))


ACTS = dict(down=act_down, space=act_space, ocean=act_ocean, home=act_home)


def animate(m, t):
    m.uniforms.update(space=0.0, murk=(0.0, 0.0, 0.0, 0.0), veil=(0.0, 0.0, 0.0, 0.0))
    ACTS[m.shot](m, t)


CUES = [
    (0.05, "wind"), (0.30, "step"), (1.05, "step"), (1.75, "step"), (0.75, "pass"), (3.05, "crack"), (3.74, "thump"), (3.78, "crack"), (4.6, "pass"), (7.75, "pass"),
    (8.3, "wind"), (9.6, "pass"), (10.4, "pass"), (11.3, "pass"), (12.3, "rumble"), (13.5, "pass"), (15.3, "wind"), (17.6, "chime"), (20.3, "chime"),
    (21.2, "thump"), (21.25, "pass"), (21.4, "rumble"), (22.6, "pass"), (24.4, "pass"), (25.6, "wind"), (26.95, "click"), (28.2, "pass"), (29.6, "chime"),
    (30.8, "pass"), (32.5, "pass"), (34.9, "click"), (35.6, "wind"), (36.4, "pass"), (37.4, "pass"), (38.4, "thump"), (38.45, "pass"), (39.7, "chime"),
    (42.7, "pass"), (45.4, "click"), (45.8, "pass"), (46.4, "wind"), (47.2, "pass"), (48.0, "rumble"), (48.95, "thump"), (49.4, "pass"), (50.2, "pass"),
    (50.85, "thump"), (51.4, "chime"), (55.2, "pass"), (57.1, "step"), (58.75, "pass"), (59.0, "thump"), (59.05, "click"), (59.7, "pass"), (60.3, "wind"),
]

scene = Scene(length=END, fps=30, shots=[down, space, ocean, home], world=world, animate=animate, cast=(PETRO, OLGA, FISHER, BOY), cues=CUES,
              signs=SIGNS, shader=(HERE / "earth.glsl").read_text(encoding="utf-8"))
