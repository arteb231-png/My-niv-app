"""Episode 2. What if you were as small as an ant? Scene time equals narration time (words.json).

One take without a single cut: the camera changes its scale together with Zoia.
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from engine.animation import gesture, mood
from engine.characters import measure, pose
from engine.core import V, align, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from engine.lighting import SUNS
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "common"))
from acting import AIM, NS, REST, SHOW, ZS, blend, frame, steam, zoia, zoia_air
from cast import ZENON, ZOIA, cup, robot
from city import eyes
from kit import FLAT, GLOW, cube, fixed, glow, mix, orb, placed, pop, reset, stamp, tube, turnery, veil, wings
from kitchen import BIG, CUBE, CUP, CUP_S, DROP, EDGE, LAND, SIGNS, SUGAR, SUN, TOP, _feather, _sugar, ant, drop, world
from rig import K, Take, track

END = 56.2
SLIP, DOWN = 2.75, 14.75
TOUCH, FREE, PICK, LET, PLOP, GROW, OFF = 25.75, 31.15, 39.36, 42.05, 42.92, 47.2, 54.74
SUNS["kitchen"] = ((0.85, 0.42, 0.26), 0.12, 0.0)
MID = 1.5 * ZS  # the middle of a standing Zoia

# ---------- where she is (middle of the body) ----------
E0 = EDGE + V(0, MID, 0)
G = LAND + V(0, MID, 0)
path = track([(0, *E0), (SLIP, *E0), (3.2, *(E0 + V(0, 0.7, 1.7))), (3.7, *(E0 + V(0.2, -2.5, 4.2))), (4.6, 20.5, 50, 34.5), (5.6, 20.8, 41, 37), (7.0, 21.2, 34, 39.5),
              (9.0, 21.6, 25.5, 42), (11.0, 21.0, 17.5, 43.5), (13.0, 22.6, 8.5, 45.5), (14.2, 22.1, 3.0, 46), (DOWN, *G), (15.5, *G), (60, *G)], 0.12)
lift = track([(39.0, *(SUGAR + up * CUBE / 2)), (PICK, *(SUGAR + up * CUBE / 2)), (39.9, 25, 14, 48), (40.5, 20, 50, 46), (41.1, 12, 84, 34), (41.6, *(CUP + V(0, 31, 1))), (LET, *(CUP + V(0, 30, 0))), (45, *(CUP + V(0, 30, 0)))], 0.10)
SURF = CUP + up * 1.5 * 0.86 * CUP_S


def cube_at(t):
    """The sugar: on the floor, in Zenon's fingers, in the coffee."""
    t = np.asarray(t, float)
    q = lift(t)
    s = np.clip(t - LET, 0, None)
    fall = np.clip(s / (PLOP - LET), 0, 1) ** 2
    y = q[..., 1] * (1 - fall) + (SURF[1] + 0.4) * fall
    return np.stack((q[..., 0], y, q[..., 2]), -1)


def zo(t):
    """Middle of Zoia, wherever she is."""
    t = np.asarray(t, float)
    a = path(t)
    work = np.stack([np.interp(t, *zip(*[(16.9, 0), (18.6, 1), (22.6, 1), (24.6, 0), (60, 0)]))] * 3, -1) * (SUGAR + V(-0.4, 0, 2.7) - LAND)
    wet = np.stack([np.interp(t, *zip(*[(23.2, 0), (24.9, 1), (FREE, 1), (32.0, 0.6), (60, 0.6)]))] * 3, -1) * (DROP + V(2.55, 0, 0.3) - LAND)
    top = cube_at(t) + up * (CUBE / 2 + MID)
    k = np.stack([np.clip((t - 35.4) / 1.0, 0, 1)] * 3, -1)
    k = k * k * (3 - 2 * k)
    hop = np.stack((0 * t, 3.4 * np.sin(pi * k[..., 0]), 0 * t), -1)
    return (a + work + wet) * (1 - k) + top * k + hop


_t = np.arange(-1, 60, 0.02)
from engine.core import smooth  # noqa: E402

_s = smooth(np.column_stack((_t, zo(_t))), 0.10)
who = lambda t: _s(np.clip(t, -1, 59.9))

# ---------- Zenon, thirty-eight times bigger ----------
STAND = V(-4, 0, 74)
walk_x = track([(28, -150), (29.9, -128), (30.45, -100), (31.1, -76), (31.8, -48), (32.9, -4), (60, -4)], 0.10)
HEADY = 3.18 * BIG
FACE = STAND + V(4, HEADY, -8)
BOOMS = (30.35, 31.1, 31.95, 32.95)

big = track([(0, 1), (GROW, 1), (GROW + 0.7, BIG * 0.98), (60, BIG * 0.98)], 0.14)
ZB = CUP + V(0, 3.0, 0)  # grown Zoia stands with her feet in the cup


def _soft(x):
    x = np.clip(x, 0, 1)
    return x * x * x * (10 - 15 * x + 6 * x * x)


def her(t):
    """Head and shoulders of the grown Zoia."""
    t = np.asarray(t, float)
    return ZB + np.stack((0 * t, 1.95 * big(t)[..., 0] + 8.6 * (1 - _soft((t - GROW + 0.1) / 0.9)), 0 * t), -1)


# ---------- the camera ----------
kitchen = Take("kitchen", 0.0, [
    K(-0.6, "Z", (0, 0.6, 0), -0.9, 0.10, 3.4, 62, -4),
    K(0.0, "Z", (0, 0.6, 0), -0.55, 0.12, 3.6, 62, -4),
    K(0.9, "Z", (-1.5, 2.5, -2), -0.05, 0.16, 13, 64, 0),
    K(1.7, "Z", (-7, 5.0, -8), 0.35, 0.24, 34, 64, 4),
    K(2.5, "Z", (0, 0.2, 0.6), 0.85, 0.10, 7.0, 64, 0),
    K(3.2, "Z", (0, 0, 0.4), 1.35, -0.10, 5.4, 66, -6),
    K(3.9, "Z", (0, -0.4, 0), 1.0, 0.95, 5.0, 70, 0),
    K(4.8, "Z", (0, 0, 0), 0.4, 1.15, 5.0, 70, 10),
    K(5.8, "Z", (0, 0, 0), -0.5, 0.35, 4.4, 64, 0),
    K(6.8, "Z", (0.9, 0.2, 0), -1.0, 0.05, 5.0, 62, -4),
    K(8.0, "Z", (1.1, 0.3, 0), -0.25, 0.0, 4.4, 60, 0),
    K(9.3, "Z", (1.0, 0.3, 0), 0.45, -0.08, 4.5, 60, 4),
    K(10.4, "Z", (0.2, 0, 0), 1.35, -0.28, 7.0, 64, 0),
    K(11.6, "Z", (0, 0.4, 0), 2.3, -0.10, 8.5, 64, -5),
    K(12.9, "Z", (0, 0, 0), 3.4, 0.40, 8.0, 64, 0),
    K(14.2, "Z", (0, -0.2, 0), 4.6, 0.30, 6.0, 64, 4),
    K(15.4, "Z", (0, 0.1, 0), 5.7, 0.12, 4.6, 60, 0),
    K(16.6, "Z", (0.4, 0.2, 0), 6.1, 0.08, 5.6, 62, -3),
    K(17.9, "Z", (1.2, 0.6, -0.4), 5.8, 0.06, 7.0, 64, 0),
    K(19.3, "Z", (0, 1.6, 0), 6.15, -0.12, 7.6, 64, 4),
    K(20.6, "Z", (0, 1.7, 0), 6.7, -0.14, 6.9, 66, -3),
    K(21.7, "Z", (-1.0, 1.0, 0), 6.5, 0.14, 7.6, 64, 0),
    K(22.9, "D", (6.6, 1.6, 0), 6.0, 0.18, 11.0, 62, 4),
    K(24.2, "D", (2.9, 1.3, 0), 6.2, 0.10, 8.0, 60, 0),
    K(25.4, "D", (1.6, 1.3, 0), 6.0, 0.07, 5.4, 60, -4),
    K(26.6, "D", (1.9, 1.35, 0), 5.75, 0.06, 5.0, 60, 0),
    K(28.0, "D", (1.7, 1.3, 0), 6.15, 0.14, 5.8, 62, 5),
    K(29.3, "D", (1.9, 1.3, 0), 6.5, 0.03, 5.2, 62, 0),
    K(30.3, "D", (1.5, 1.6, 0), 6.9, 0.06, 7.0, 66, -4),
    K(31.2, "D", (3, 3.0, 2), 7.25, 0.03, 13, 70, 3),
    K(32.0, "W", (-6, 9, 72), 7.5, 0.03, 44, 72, 0),
    K(32.9, "W", (0, 20, 74), 7.75, -0.05, 62, 70, -4),
    K(33.9, "W", (0, 78, 74), 8.3, -0.15, 80, 68, 0),
    K(34.8, "F", (0, 0, 0), 9.05, -0.04, 84, 62, 3),
    K(35.8, "F", (0, -8, -8), 8.75, 0.16, 96, 64, 0),
    K(36.5, "Z", (0, 2.0, 0), 7.85, 0.42, 34, 66, -4),
    K(37.3, "Z", (0, 0.4, 0), 8.75, 0.10, 7.5, 66, 0),
    K(38.2, "Z", (0, 1.6, 0), 9.25, -0.14, 8.0, 74, 4),
    K(39.1, "Z", (0, 1.8, 0), 9.55, -0.10, 8.2, 74, 0),
    K(39.9, "Z", (0, 0.9, 0), 9.7, 0.10, 8.6, 72, -5),
    K(40.7, "Z", (0, 0.4, 0), 9.4, 0.25, 9.0, 72, 4),
    K(41.4, "Z", (0, 0.3, 0), 9.0, 0.45, 9.0, 72, 0),
    K(42.05, "Z", (0, -1.2, 0), 8.8, 1.10, 9.5, 74, 0),
    K(42.6, "C", (0, 2.0, 0), 8.9, 0.85, 18, 72, 0),
    K(43.1, "C", (0, 3.0, 0), 9.2, 0.42, 26, 68, 0),
    K(43.8, "C", (0, 24, 20), 9.5, 0.02, 60, 66, -3),
    K(44.5, "C", (0, 6, 2), 9.75, 0.06, 18, 70, 0),
    K(45.2, "C", (0.2, 1.3, 0), 9.6, 0.06, 6.0, 72, 0),
    K(46.2, "C", (0.2, 0.75, 0), 9.3, 0.03, 4.7, 72, 4),
    K(46.9, "C", (0.2, 0.9, 0), 9.05, 0.08, 5.4, 68, 0),
    K(47.3, "H", (0, 0, 0), 8.8, 0.55, 15, 66, 0),
    K(47.95, "H", (0, -26, 26), 8.1, 0.04, 132, 66, 0),
    K(49.0, "H", (0, -28, 26), 7.75, 0.06, 132, 64, -3),
    K(50.1, "H", (0, -40, 10), 7.55, 0.20, 118, 60, 0),
    K(51.1, "H", (6, 0, 0), 8.2, 0.03, 92, 60, 3),
    K(51.8, "H", (16, -4, 8), 9.7, 0.02, 100, 64, 0),
    K(52.4, "H", (32, -10, 28), 10.8, 0.02, 112, 64, 0),
    K(52.8, "H", (34, -12, 30), 10.9, 0.02, 108, 62, 0),
    K(53.35, "F", (4, 0, 6), 8.45, 0.10, 84, 60, -4),
    K(54.2, "F", (4, 0, 7), 8.3, 0.04, 78, 58, 0),
    K(54.75, "H", (12, -4, -2), 8.35, 0.05, 84, 60, 0),
    K(55.5, "H", (14, -4, -2), 8.0, 0.06, 74, 58, 3),
    K(56.2, "H", (14, -4, -2), 7.85, 0.06, 68, 58, 3),
    K(56.8, "H", (14, -4, -2), 7.8, 0.06, 67, 58, 3),
], end=END, sd=0.13, light="kitchen", shadow=((0, 40, 20), 150), anchors=dict(Z=who, D=fixed(DROP), W=fixed((0, 0, 0)), F=fixed(FACE), C=fixed(SURF), H=her),
    fast=((2.6, 5.5), (30.2, 34), (35.9, 38), (39.3, 43.6), (44, 45), (47.1, 48.2), (52.7, 53.4), (54.3, 55)), rush=((3.0, 4.2), (39.4, 41.2), (42.4, 43), (47.2, 47.95)))


ORBIT = [(6.0, -0.6), (6.8, -0.75), (8, -0.25), (9.3, 0.45), (10.4, 1.35), (11.6, 2.3), (12.9, 3.4), (14.2, 4.6), (15.4, 5.7), (16.6, 6.1)]


def beside(t, r):
    """A place at the side of the frame while the camera circles: +r right, -r left."""
    a = np.interp(t, *zip(*ORBIT))
    return V(r * cos(a), 0, -r * sin(a))


# ---------- Zoia ----------
def hold_flail(t, k=1.0):
    return (V(0.95, 2.05 + 0.25 * k * sin(12 * t), 0.35), V(0.25, 1.0, 0.1), V(0, 0.1, 1.0))


def small_zoia(m, t):
    p = who(t)
    face = mood(t, [(0, "happy"), (1.9, "surprised"), (SLIP, "shock"), (4.4, "fear"), (7.6, "surprised"), (10.4, "smile"), (11.6, "joy"), (15.0, "happy"), (17.4, "determined"),
                    (19.3, "joy"), (21.8, "happy"), (24.0, "smile"), (25.9, "surprised"), (27.0, "squint"), (28.6, "angry"), (29.8, "surprised"), (31.2, "shock"), (32.4, "scared"),
                    (36.8, "surprised"), (37.7, "shock"), (39.5, "fear"), (42.1, "shock")], blinks=(1.2, 9.6, 13.0, 16.4, 20.4, 23.4, 25.2, 36.9))
    if t < SLIP:  # on the table, next to somebody of her own size
        yaw = lerp(-0.35, -1.25, ease(1.6, 2.2, t))
        back = ease(2.2, SLIP, t)
        hold = blend(SHOW, REST, ease(1.5, 2.1, t))
        zoia(m, t, EDGE + V(0, 0, 0.0), hold, face, yaw, left=lerp(V(-0.62, 1.05, 0.35), V(-0.95, 2.2, 0.4), back), lean=-0.22 * back, feet=None)
        return
    if t < DOWN - 0.25:  # in the air
        k = ease(SLIP, 3.6, t)
        calm = ease(9.8, 11.4, t)
        a = np.array([lerp(-1.25, 0.2 + 0.35 * sin(0.9 * t), k), lerp(-0.4, 0.62 * cos(1.4 * t) + 0.2, k) * (1 - 0.6 * calm), lerp(0, 0.5 * sin(1.7 * t), k) * (1 - 0.55 * calm)])
        end = ease(13.4, DOWN - 0.3, t)
        a = lerp(a, V(-0.5, 0, 0), end)
        R = rot(a[0]) @ tilt(a[1]) @ roll(a[2])
        left = lerp(V(-0.95, 2.05 + 0.25 * sin(12 * t + 1), 0.35), V(-1.02, 2.0 + 0.10 * sin(3 * t), 0.1), calm)
        zoia_air(m, t, p, R, hold_flail(t, 1 - 0.8 * calm), left, face, kick=1 - 0.75 * calm)
        return
    foot = p - up * MID
    if t < 35.4:  # on the floor
        lifting = ease(18.3, 19.4, t) - ease(21.9, 22.7, t)
        yaw = np.interp(t, *zip(*[(14, -0.5), (14.7, -0.1), (16.6, -0.1), (17.2, 1.9), (18.2, 1.9), (19.3, 0.2), (22.6, 0.2), (23.3, -1.45), (31.0, -1.45), (31.8, -0.9), (33, -0.4), (35.4, 0.6)]))
        walking = sat(gesture(t, 16.8, 18.5) + gesture(t, 22.8, 25.0) + gesture(t, 31.3, 32.2))
        stuck = ease(TOUCH, TOUCH + 0.15, t) - ease(FREE, FREE + 0.2, t)
        A = rot(yaw)
        feet = None
        if walking > 0.02:
            w = 13 * t
            feet = [(foot + ZS * (A @ V(0.2 * d, 0.22 * walking * max(0, sin(w + pi * i)), 0.06 + 0.3 * walking * cos(w + pi * i))), None, A) for i, d in enumerate((-1, 1))]
        else:
            feet = [(foot + ZS * (A @ V(0.24 * d, 0, 0.056 * d)), int(10 * yaw) + 50 if abs(np.interp(t + 0.1, [22.6, 23.3, 31, 31.8, 33, 35.4], [0, 1, 1, 0, 1, 0]) * 0) == 0 and still(t) else None, A) for d in (-1, 1)]
        hold = REST
        left = V(-0.62, 1.05, 0.35)
        lean = 0.0
        if lifting > 0:  # the remote goes to the belt while both hands are busy
            carry = np.array([V(-1.0, 3.45, 0.12), V(1.0, 3.45, 0.12)])
            left = lerp(left, carry[0], lifting)
            hold = blend(REST, (carry[1], V(0.3, 0.8, 0.4), V(0, 0.2, 1)), lifting)
        reach_ = ease(25.0, TOUCH, t) * (1 - ease(FREE, FREE + 0.25, t))
        if reach_ > 0:
            pull = 0.5 + 0.5 * sin(4.4 * t)
            touch = V(-0.18, 1.75, 1.35)
            left = lerp(left, touch, reach_)
            lean = -0.42 * stuck * (0.45 + 0.55 * pull) * ease(26.0, 27.0, t)
        shake = 0.10 * jolt(t)
        zoia(m, t, foot + V(0, shake, 0), hold, face, yaw, left=left, lean=lean, feet=feet, bob=-0.12 * lifting * (0.5 + 0.5 * sin(5 * t)) * 0.6 - 0.25 * gesture(t, 18.0, 19.1) - 0.45 * gesture(t, DOWN - 0.3, 15.4),
             nod=0.15 * gesture(t, 17.4, 19) - 0.35 * ease(32, 32.8, t), turn=0.35 * gesture(t, 28, 29.6), scale=1.0)
        return
    # on the sugar, off the ground, into the cup
    if t < PLOP + 0.05:
        k = ease(39.3, 39.7, t)
        a = V(lerp(0.6, 3.1, ease(36.4, 37.5, t)) + 0.5 * k * sin(1.7 * t), 0, 0.16 * k * sin(7 * t))
        R = rot(a[0]) @ roll(a[2])
        off = ease(LET, LET + 0.3, t)
        left = lerp(V(-0.62, 1.05, 0.35), V(-0.95, 2.3 + 0.2 * sin(14 * t), 0.3), ease(37.6, 38.2, t))
        zoia_air(m, t, p + up * 0.9 * off * (1 - ease(PLOP - 0.25, PLOP, t)), R, blend(REST, hold_flail(t), ease(37.6, 38.2, t)), left, face, kick=0.9 * off, bend=0.0, nod=-0.3 * gesture(t, 37.4, 39.3) + 0.3 * gesture(t, 40.8, 42.4))


def still(t):
    return any(a < t < b for a, b in ((15.5, 16.4), (19.5, 21.8), (25.2, 30.2)))


def jolt(t):
    return sum(max(0.0, 1 - (t - b) / 0.35) * abs(sin(26 * (t - b))) for b in BOOMS if t >= b)


def swimmer(m, t):
    """In the coffee: first bubbles, then her head, then a polite hello."""
    if not PLOP <= t < GROW + 0.02:
        return
    rise = ease(44.7, 45.5, t)
    c = SURF + V(0.1, 0, -0.9)
    bobbing = 0.10 * sin(3 * t)
    q = SURF + V(-2.6, -0.5 + bobbing, 1.2)
    stamp(m, _sugar, q, rot(0.5 + 0.1 * t) @ tilt(0.2 * sin(2 * t)), 0.92)
    if rise > 0:
        face = mood(t, [(44, "blink"), (45.6, "happy"), (46.1, "joy")], blinks=(46.75,))
        wave = V(-0.80, 2.45 + 0.05 * sin(5 * t), 0.35) + V(0.28 * sin(12 * t), 0, 0) * gesture(t, 45.6, 47.4)
        p = c + V(0, lerp(-2.6, -0.15, rise) + bobbing, 0.9)
        head, H = zoia_air(m, t, p, rot(3.0 + 0.1 * sin(2 * t)), (V(0.75, 2.1, 0.55), V(0.2, 1, 0.1), V(0, 0, 1)), wave, face, kick=0.6)
        for i in range(7):  # foam on her hair
            a = 0.9 * i
            orb(m, head + H @ V(0.34 * sin(a), 0.46 + 0.03 * (i % 2), 0.30 * cos(a)), (0.20, 0.11, 0.18), "#ecd2ae", n=11)
    for i in range(14):
        u = (0.9 * t + 0.37 * i) % 1
        a = 2.4 * i
        orb(m, c + V((1.4 + 0.3 * (i % 4)) * sin(a), 0.02, 1.0 + (1.4 + 0.3 * (i % 4)) * cos(a)), 0.05 + 0.20 * u * (1 - u) * 2, "#ecd2ae", n=9)


def grown(m, t):
    """Big again: feet in the cup."""
    if t < GROW:
        return
    s = float(big(t)[0])
    k = ease(GROW + 0.3, GROW + 0.8, t)
    face = mood(t, [(47, "surprised"), (48.3, "surprised"), (49.6, "happy"), (51.0, "smile"), (52.0, "smug"), (53.1, "joy"), (54.6, "smug"), (55.2, "joy")], blinks=(48.1, 49.3, 51.6, 53.6))
    aim = ease(51.6, 52.3, t) - ease(52.8, 53.15, t) + ease(54.15, 54.6, t)
    hold = blend(REST, SHOW, ease(50.4, 51.0, t))
    sun = rot(1.5).T @ unit(SUN - ZB - V(20, 75, -20))
    hold = blend(hold, (V(0.80, 2.0, 0.55), sun, V(-0.3, 0.8, -0.3)), aim)
    press = gesture(t, OFF - 0.12, OFF + 0.3)
    left = lerp(V(-0.95, 1.7, 0.3), V(-0.62, 1.05, 0.35), ease(49.6, 50.4, t))
    wob = 0.12 * sin(8 * t) * (1 - ease(49, 50, t))
    base = ZB + up * lerp(8.0, 0.0, k)
    z = 1.0
    feet = [(V(-0.085, 0.0, 0.0), None, rot(-0.2)), (V(0.085, 0.0, 0.03), None, rot(0.2))]

    def act(n):
        h, y, f = hold
        from kit import person
        from cast import remote

        out = person(n, t, ZOIA, (0, 0, 0), 0.0, "zoia", [left, h], expression=face, feet=feet, bank=wob, bob=-0.05 * abs(sin(4 * t)) * (1 - ease(49, 50, t)), turn=0.35 * aim, nod=-0.12 * aim)
        F = frame(y, f)
        remote(n, ZS * np.asarray(h, float) + F @ V(0, 0, 0.06), F, press, 1.05)
        return out

    placed(m, rot(lerp(3.0, 1.5, k)), base, act, s)
    # coffee over the rim
    e = t - GROW - 0.2
    if 0 < e < 1.4:
        rng = np.random.default_rng(8)
        for i in range(30):
            a, r, v = rng.uniform(0, 2 * pi), rng.uniform(14, 46), rng.uniform(60, 120)
            y = SURF[1] + v * e - 130 * e * e
            if y > TOP:
                orb(m, V(CUP[0] + (6 + r * e) * sin(a), y, CUP[2] + (6 + r * e) * cos(a)), rng.uniform(0.7, 2.2), "#7a4323", n=17)


# ---------- the robot ----------
def helper(m, t):
    p = who(t)
    if t > GROW:
        s = float(big(t)[0]) * 0.80
        o = ZB + V(-12, 100, -46) + V(2 * sin(1.3 * t), 3 * sin(2 * t), 0) + V(24, 26, -26) * (ease(51.2, 52.0, t) - ease(53, 53.6, t))
        o = lerp(ZB + V(-3, 3, 0), o, ease(GROW, GROW + 0.8, t))
        face = "happy" if t < 51.5 else "worry" if t < 53 else "shock"
        robot(m, t, o, rot(1.35), face, s)
        return
    flt = V(0.12 * sin(1.7 * t), 0.14 * sin(2.3 * t), 0)
    side = V(2.3, 0.9, 0.2)
    rows = [(0, (-2.6, 1.6, -0.8)), (2.6, (-2.6, 1.6, -0.8)), (5.4, (-3.5, 6, -1)), (6.6, side), (14, side), (15.2, (2.4, 1.6, -0.8)), (18, (-2.3, 2.6, -0.8)), (24.5, (-2.0, 2.6, -1.2)), (25.3, (2.0, 1.6, -0.9)), (31, (2.0, 1.6, -0.9)),
            (32, (2.6, 2.2, -0.6)), (35, (2.6, 2.2, -0.6)), (37, (2.9, 1.2, -0.8)), (39.2, (2.9, 1.2, -0.8)), (40, (3.4, 1.0, 0)), (42.1, (3.4, 1.4, 0)), (42.9, (5, 14, -3)), (60, (5, 14, -3))]
    ts = [r[0] for r in rows]
    off = np.array([np.interp(t, ts, [r[1][i] for r in rows]) for i in range(3)])
    o = p + off + flt
    if 6 < t < 17.5:
        o = lerp(o, p + beside(t, 1.95) + up * 0.95 + flt, ease(6, 7, t) * (1 - ease(15.6, 17.4, t)))
    if t > 42.6:
        c = SURF + V(2.7, 2.7, 0.6) + flt
        o = lerp(o, c, ease(43.2, 44.8, t))
    say = gesture(t, 8.0, 8.45) + gesture(t, 8.5, 10.2)
    face = "calm" if t < 2.7 else "shock" if t < 3.8 else "flat" if t < 10.6 else "happy" if t < 25.9 else "worry" if t < 29.9 else "alarm" if t < 43.6 else "worry" if t < 45.2 else "happy"
    e = m.eye - o
    yaw = np.arctan2(e[0], e[2]) * 0.75
    if 15 < t < 41:
        yaw = np.arctan2(e[0], e[2])
    no = 0.38 * sin(14 * t) * gesture(t, 7.95, 8.6)
    hands = None
    if 6.9 < t < 10.4:
        shrug = gesture(t, 9.0, 10.4)
        hands = [V(-1.0, 0.1 + 0.35 * shrug, 0.4), V(1.0, 0.1 + 0.35 * shrug, 0.4)]
    if 26.6 < t < 31.0:  # pulls her by the hood
        hands = [V(-1.15, -0.55, 0.75), V(-0.75, -0.75, 0.85)] if False else None
    robot(m, t, o, rot(yaw + no) @ tilt(0.08 * sin(2 * t)) @ roll(0.18 * gesture(t, 26.5, 31) * sin(4.4 * t)), face, 0.82, hands, talk=say)


# ---------- Zenon ----------
def giant(m, t):
    if t < 29.0:
        return
    x = float(walk_x(t)[0])
    p = V(x, 0, STAND[2]) / BIG
    going = 1 - ease(32.9, 33.2, t)
    yaw = lerp(pi / 2, 2.72, ease(32.7, 33.7, t))
    pick = ease(37.4, 38.9, t) - ease(39.7, 40.8, t)
    over = ease(43.2, 44.2, t) - ease(47.2, 47.7, t)
    A = rot(yaw)
    feet = []
    for i, d in enumerate((-1, 1)):
        hits = [b for j, b in enumerate(BOOMS) if j % 2 == i]
        side = V(0, 0, -0.24 * d)
        q = V(x, 0, STAND[2]) / BIG + side
        if going > 0:
            stops = [-128, -76, -4 - 10] if i == 0 else [-150, -100, -30, -4 + 10]
            times = [29.0, *hits, 40.0]
            n_ = sum(t >= h for h in hits)
            b = hits[n_] if n_ < len(hits) else None
            here = stops[min(n_, len(stops) - 1)]
            if b is not None and t > b - 0.5:
                u = ease(b - 0.5, b, t)
                there = stops[min(n_ + 1, len(stops) - 1)]
                q = V(lerp(here, there, u) / BIG, 0.42 * sin(pi * u), STAND[2] / BIG - 0.24 * d)
            else:
                q = V(here / BIG, 0, STAND[2] / BIG - 0.24 * d)
        else:
            q = p + A @ V(0.24 * d, 0, 0.05)
        feet.append((q, None, A))
    face = mood(t, [(29, "neutral"), (34.4, "smile"), (35.9, "surprised"), (37.6, "happy"), (40.6, "smile"), (43.7, "neutral"), (45.4, "surprised"), (46.0, "shock"), (49.8, "surprised"), (52.6, "surprised"), (53.05, "rage"), (54.8, "scared")],
                blinks=(35.4, 36.6, 41.5, 44.4, 50.4, 51.8))
    q = cube_at(t)
    grip = (q + V(0.5, 6.0, 9.5)) / BIG  # above and behind, so that she stays in the picture
    rest = p + NS * (A @ V(0.60, 1.10, 0.35))
    away = p + NS * (A @ V(0.62, 1.75, 0.75))
    use = ease(37.5, 38.9, t)
    drop_ = ease(LET + 0.1, LET + 0.8, t)
    hand = lerp(lerp(rest, grip, use), away, drop_)
    if 37.4 < t < PICK:
        hand = lerp(rest, grip + up * 1.2 * (1 - ease(38.0, 39.2, t)), use)
    fist = gesture(t, 52.9, 54.8)
    hand = lerp(hand, p + NS * (A @ V(0.85, 2.5 + 0.12 * sin(13 * t), 0.5)), fist)
    left = p + NS * (A @ lerp(V(-0.60, 1.10, 0.35), V(-0.85, 2.5 + 0.12 * sin(13 * t + 1), 0.5), max(fist, 0.8 * gesture(t, 45.8, 49.5))))

    def act(n):
        out = pose(n, t, ZENON, p, yaw, lean=0.95 * pick + 0.40 * over, nod=0.30 * ease(35.7, 36.2, t) * (1 - ease(47.4, 48.2, t)) + 0.10 * over + 0.05 * sin(20 * t) * fist, bob=-0.95 * pick, feet=feet, hands=[left, hand], id="zenon",
                   turn=0.12 * sin(1.1 * t) - 0.35 * ease(47.4, 48.2, t), expression=face)
        return out

    placed(m, eye3, V(0, 0, 0), act, BIG)
    if t > 38.6 and t < LET + 0.4:  # two fingers round the sugar
        o = hand * BIG
        for d in (-1, 1):
            tip = q + V(1.05 * CUBE * 0.62 * d, 0.1 * CUBE, 0) if t > PICK - 0.15 else lerp(o + V(3.0 * d, -2, -7), q + V(1.05 * CUBE * 0.62 * d, 0.1 * CUBE, 0), ease(38.7, PICK - 0.15, t))
            tube(m, [o + V(1.5 * d, 0, -1), o + V(4.2 * d, -1.0, -4.5), tip], [1.5, 1.35, 1.0], "#211712", n=13)


# ---------- everything else ----------
def things(m, t):
    # the ant that started it all, and later a witness
    if t < 6:
        hop = 0.25 * abs(sin(9 * t)) * gesture(t, 1.4, 2.6)
        ant(m, t, EDGE + V(-3.1, 0, 0.1), 1.35 - 0.6 * (1 - ease(1.4, 2.0, t)), 1.1, hop)
    if 7.6 < t < 16.4:  # another one falls past, quite calm
        q = who(t) + beside(t, -2.2) + up * (0.9 + 0.6 * sin(1.1 * t))
        if t > 13.8:
            q = lerp(q, LAND + V(-3.2, 0, -0.8), ease(14.3, 15.6, t))
        q[1] = max(q[1], 0.0)
        w = (1 - ease(13.6, 14.6, t)) * ease(7.6, 8.4, t)
        ant(m, t, q + up * 9 * (1 - ease(7.6, 8.8, t)), 0.5 + 0.8 * sin(0.7 * t) * w, 1.0)
        if w > 0.05:
            for d in (-1, 1):
                tube(m, [q + V(0.42 * d, 1.86, 1.12) * 0, q + V(0, 0, 0)], 0.001, "#141018", n=5) if False else None
    if 16.4 <= t < 36:
        ant(m, t, LAND + V(-3.2, 0, -0.8) + (V(-2, 0, -2) * ease(17, 19, t)), 0.6 + 0.3 * sin(t), 1.0, 0.22 * abs(sin(8 * t)) * gesture(t, 19.2, 21.6) + 0.5 * jolt(t))
    if 13.6 < t < 40:  # a feather falls just as slowly
        y = lerp(17, 0.25, sat((t - 13.6) / 5.4))
        a = 2.1 * t
        k = 1 - ease(18.2, 19.0, t)
        o = LAND + V(-3.0 + 1.8 * sin(a) * k, y + 0.5 * abs(sin(a)) * k, -4.4 + 0.8 * cos(a) * k)
        stamp(m, _feather, o, rot(0.7) @ roll(0.55 * cos(a) * k) @ tilt(0.25 * k), 0.95)
    # the sugar
    if t < PLOP:
        up_ = ease(18.4, 19.4, t) - ease(21.9, 22.7, t)
        q = cube_at(t)
        R = rot(0.35)
        if t < 24:
            hand = who(t) - up * MID + V(0, ZS * 3.62 + CUBE / 2, 0.1) - up * 0.10 * (0.5 + 0.5 * sin(5 * t)) * up_
            q = lerp(q, hand, up_) + V(0, 0, 1.1) * sin(pi * up_) * (1 if t < 21 else 0.6)
            R = rot(0.35 - 0.15 * up_) @ roll(0.05 * sin(5 * t) * up_)
        q = q + up * 0.25 * jolt(t)
        if t > LET:
            R = R @ tilt(3.5 * (t - LET))
        stamp(m, _sugar, q, R)
    # the drop
    if t < FREE + 0.02:
        stuck = ease(TOUCH, TOUCH + 0.2, t)
        pull = (0.5 + 0.5 * sin(4.4 * t)) * stuck * ease(26, 27, t)
        k = 0.25 + 1.2 * max(0, 1 - abs(t - TOUCH) / 0.8) + 2 * jolt(t)
        drop(m, DROP, 1.75, 1 - 0.05 * sin(5 * t) * k, (0.16 * pull, 0.0), t, k)
        if stuck > 0.5:  # water climbs along her arm
            a = who(t) - up * MID
            Y = rot(-1.35)
            h = a + ZS * (Y @ V(-0.18, 1.75, 1.35))
            for i in range(4):
                b = lerp(DROP + V(1.4, 1.35, 0.1), h, 0.25 + 0.3 * i)
                m.ball(b, V(0.42, 0.40 - 0.05 * i, 0.40 - 0.05 * i), 93, n=17, m=11)
    else:
        e = t - FREE
        if e < 1.0:
            for i in range(26):
                a = 2.4 * i
                v = 3 + 5 * ((i * 7) % 10) / 10
                y = 1.2 + v * e - 8 * e * e
                if y > 0:
                    m.ball(DROP + V((0.6 + 3.4 * e) * sin(a), y, (0.6 + 3.4 * e) * cos(a)), V(1, 1, 1) * (0.14 + 0.16 * ((i * 3) % 7) / 7), 93, n=11, m=7)
        for i in range(7):
            a = 0.9 * i
            drop(m, DROP + V(2.2 * sin(a), 0, 2.2 * cos(a)) * ease(0, 0.4, e), 0.36 + 0.10 * (i % 3), t=t, k=jolt(t))
    # dust knocked up by every step
    for j, b in enumerate(BOOMS):
        e = t - b
        if 0 < e < 0.9:
            x = (-100, -76, -30, -8)[j]
            for i in range(16):
                a = 2 * pi * i / 16
                m.air.emit(V(x + (12 + 26 * e) * cos(a), 1.0 + 5 * e, STAND[2] + (9 + 20 * e) * sin(a)), 2.0 + 4 * e, 0.45 * (1 - e / 0.9), 1, 0.06 * i)
    # the cup: coffee, steam, splash
    cup(m, CUP, rot(-0.6), CUP_S, 0.86 if t < GROW + 0.3 else 0.62)
    for i in range(12):
        u = (0.28 * t + i / 12) % 1
        if t < GROW:
            m.air.emit(SURF + V(3 * sin(4 * u + i), 2 + 22 * u, 3 * cos(3 * u + 2 * i)), 1.2 + 3.6 * u, 0.30 * (1 - u) * min(1, 6 * u) * (0.35 if 43.5 < t else 1), 2, 0.08 * i)
    e = t - PLOP
    if 0 < e < 1.3:
        rng = np.random.default_rng(5)
        for i in range(44):
            a, r, v = rng.uniform(0, 2 * pi), rng.uniform(3, 13), rng.uniform(14, 34)
            y = v * e - 32 * e * e
            if y > -1:
                orb(m, SURF + V((1.5 + r * e) * sin(a), y, (1.5 + r * e) * cos(a)), rng.uniform(0.25, 0.8), "#7a4323", n=13)
        a = np.linspace(0, 2 * pi, 41)
        h = 5.5 * sin(pi * min(1, e / 0.7))
        if h > 0.05:
            r = np.array([1.6 + 5 * e, 1.9 + 6.0 * e, 1.8 + 5.4 * e])[:, None]
            q = np.stack((r * np.sin(a), np.array([0, h, 0])[:, None] * (1 + 0.25 * np.sin(9 * a)), r * np.cos(a)), 2) + SURF
            m.add(q, 18, _brown())


def _brown():
    from engine.characters import _ink

    return _ink("#7a4323")


def animate(m, t):
    reset(m, lamps=1.0, level=-500.0)
    if t > 46:
        eyes(m, SUN, 36, rot(-pi / 2 - 0.08) @ tilt(0.06), "smile" if t < 51.9 else "surprised" if t < OFF else "scared", t, V(-0.3, -0.2, 0) * ease(51.6, 52.2, t))
    small_zoia(m, t)
    swimmer(m, t)
    grown(m, t)
    helper(m, t)
    giant(m, t)
    things(m, t)
    if t < 1:
        pop(m, t, -0.25, EDGE + V(0, 1.6, 0.2), 0.7, 2)
    pop(m, t, GROW, SURF + V(0, 2, 0), 2.0, 3)
    if t > OFF:
        F = ZB + V(0, 1.9 * BIG, 0) + V(26, 6, 18)
        pop(m, t, OFF, F, 7.0, 4)
    glow(m, SURF + V(0, 4, 0), 0.7 * gesture(t, GROW - 0.05, GROW + 0.7))


CUES = [
    (0.02, "chime"), (0.9, "pass"), (2.5, "pass"), (3.05, "pass"), (3.6, "wind"), (5.0, "pass"), (6.7, "pass"), (8.05, "click"), (10.5, "wind"), (12.0, "chime"), (DOWN, "step"), (16.3, "chime"),
    (17.3, "step"), (17.7, "step"), (18.1, "step"), (19.35, "thump"), (20.2, "chime"), (22.6, "thump"), (23.4, "pass"), (TOUCH, "click"), (26.2, "pass"), (27.6, "pass"), (28.8, "pass"),
    *[(b, "thump") for b in BOOMS], *[(b + 0.02, "rumble") for b in BOOMS[1:]], (FREE + 0.02, "crack"), (33.6, "pass"), (35.6, "pass"), (36.4, "step"), (38.0, "wind"), (PICK, "thump"), (39.7, "pass"), (41.0, "pass"),
    (LET, "click"), (42.3, "pass"), (PLOP, "thump"), (PLOP + 0.03, "crack"), (44.4, "pass"), (45.5, "chime"), (GROW, "click"), (GROW + 0.05, "pass"), (GROW + 0.6, "thump"), (50.3, "pass"), (52.9, "pass"), (53.1, "thump"),
    (OFF, "click"), (OFF + 0.05, "pass"),
]

scene = Scene(length=END, fps=30, shots=[kitchen], world=world, animate=animate, cast=(ZOIA, ZENON), cues=CUES, signs=SIGNS,
              shader=(HERE.parent / "common" / "look.glsl").read_text(encoding="utf-8"))
