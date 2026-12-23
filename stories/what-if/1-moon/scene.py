"""Episode 1. What if the Moon came closer? Scene time equals narration time (words.json).

Three takes, one flight: the camera dives into the face of the Moon, and comes home through a cloud.
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from engine.animation import gesture, mood
from engine.core import V, align, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from engine.lighting import SUNS
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "common"))
from acting import AIM, NS, REST, SHOW, ZS, blend, frame, steam, zenon, zoia
from cast import ZENON, ZOIA, cup, robot
from city import CARS, FISH, FLOOR, HER, HIM, ROOF, SIGNS, SPACE, _bus, _cloud, _ship, earth, eyes, moon, world
from kit import FLAT, GLOW, cube, fixed, glow, mix, orb, pop, reset, stamp, tube, turnery, veil
from rig import K, Take, track

END = 56.0
T1, T2 = 28.9, 42.0
CLICK, BREAK, BACK, TINY = 6.08, 29.44, 48.0, 54.66
SUNS["moonlit"] = ((0.10, 0.85, 0.50), 0.0, 0.94)
SUNS["orbit"] = ((-0.30, 0.50, -0.80), 0.0, 0.0)

# ---------- the sky and the sea ----------
size = track([(0, 7), (9.6, 8), (11.4, 27), (15, 31), (17.6, 34), (21, 42), (27.6, 46), (28.6, 62), (30, 62)], 0.25)
home_size = track([(41, 60), (47.98, 60), (48.02, 60), (48.6, 7), (60, 7)], 0.08)
flood = track([(0, -0.7), (15.4, -0.7), (16.4, -1.6), (17.4, 1.2), (19.2, 6.5), (21.2, 12.0), (24, 14.2), (27.5, 15.4), (30, 15.6)], 0.3)
ebb = track([(41, 15.4), (48.1, 15.4), (48.9, 2), (49.3, -1.3), (49.8, -0.7), (60, -0.7)], 0.12)


def moon_at(t):
    r = (size if np.max(t) < 35 else home_size)(np.asarray(t, float))[..., 0]
    return np.stack((14 + 0 * r, 44 + 0.95 * r, 158 + 0 * r), -1)


BOT = HER + V(-2.6, 2.3, 0.2)
OLD = 3.6  # the Moon's radius in the space set
RE = 7.0
luna = track([(28, 17.5, 1.6), (29.4, 16.5, 1.4), (31, 15.0, 0.8), (36, 13.0, 0), (43, 13.0, 0)], 0.2)


def luna_at(t):
    a = luna(np.asarray(t, float))
    return np.stack((SPACE[0] + a[..., 0], a[..., 1], 0 * a[..., 0]), -1)


# ---------- the camera ----------
P2 = 2 * pi
town = Take("town", 0.0, [
    K(-0.6, "Z", (0.2, 1.55, 0.6), -0.55, 0.10, 2.7, 62, -6),
    K(0.0, "Z", (0.15, 1.65, 0.5), -0.25, 0.02, 2.9, 64, -4),
    K(1.3, "Z", (0.0, 1.75, 0.2), 0.45, 0.04, 4.0, 62, 3),
    K(2.6, "Z", (0.0, 2.0, 0.0), 1.35, 0.16, 6.0, 64, 4),
    K(3.9, "Z", (0.2, 2.2, 0.4), 2.45, 0.02, 5.6, 64, 0),
    K(5.1, "Z", (0.3, 2.35, 0.6), 3.25, -0.12, 4.6, 64, -4),
    K(6.0, "Z", (0.4, 1.95, 0.7), 4.55, 0.18, 2.7, 62, 0),
    K(6.7, "Z", (0.4, 1.95, 0.5), 5.3, 0.12, 3.3, 62, 4),
    K(7.6, "R", (0, 0, 0), 6.0, -0.02, 3.4, 60, 0),
    K(8.9, "R", (0, 0, 0), 6.75, 0.02, 3.0, 58, -3),
    K(9.7, "Z", (-1.2, 2.0, 0.5), 7.9, 0.05, 6.0, 64, 0),
    K(10.4, "Z", (-0.6, 3.9, 0.5), 9.40, -0.16, 6.8, 74, 4),
    K(11.4, "Z", (-0.3, 4.6, 0.8), 9.58, -0.18, 7.4, 78, -3),
    K(12.5, "W", (0, 17, -4), 11.4, 0.22, 34, 64, -10),
    K(13.6, "W", (0, 14, -8), 12.4, 0.16, 46, 60, 0),
    K(14.9, "W", (0, 9, -4), 13.1, 0.10, 36, 62, 6),
    K(16.0, "W", (0, 2.5, 8), 13.9, 0.05, 17, 68, 8),
    K(17.2, "W", (1, 3.5, 4), 13.75, 0.10, 15, 68, 0),
    K(18.6, "W", (3, 7.5, -3), 13.1, 0.10, 15, 66, -5),
    K(20.2, "W", (4.5, 12.5, -5), 12.45, 0.08, 15, 64, 3),
    K(21.6, "H", (0, 1.9, 0.6), 12.15, 0.06, 7.5, 60, 0),
    K(22.6, "H", (0, 2.2, 0.2), 12.35, 0.02, 4.4, 58, -3),
    K(23.9, "H", (0.1, 2.2, 0.3), 12.95, 0.05, 4.0, 58, 3),
    K(24.9, "H", (0, 0.4, 3.0), 12.8, 0.95, 6.0, 64, 0),
    K(25.7, "H", (-0.5, 0.3, 3.8), 12.35, 0.30, 11.5, 66, -4),
    K(26.7, "H", (0.4, 0.5, 3.4), 11.7, 0.12, 11.0, 66, 0),
    K(27.4, "H", (0.4, 1.6, 1.5), 11.1, 0.10, 8.0, 64, 4),
    K(27.95, "H", (0, 5.0, 3), 10.1, -0.2, 9.0, 66, 6),
    K(28.45, "M", (0, 0, 0), 9.50, -0.42, 124, 64, 0),
    K(28.9, "M", (0, 0, 0), 9.42, -0.42, 68.2, 62, 0),
    K(29.4, "M", (0, 0, 0), 9.42, -0.42, 62, 62, 0),
], end=T1, sd=0.13, light="moonlit", shadow=((0, 14, -8), 42), anchors=dict(Z=fixed(HER), R=fixed(BOT), H=fixed(HIM), M=moon_at, W=fixed((0, 0, 0))),
    fast=((5.2, 7.6), (9.2, 13.2), (15, 17.5), (24.1, 26), (27.3, T1)), rush=((27.9, T1),))

space = Take("space", T1, [
    K(28.4, "M", (0, 0, 0), 9.42, -0.42, 3.75, 62),
    K(28.9, "M", (0, 0, 0), 9.42, -0.42, 3.96, 62),
    K(29.35, "M", (0, 0, 0), 9.50, -0.25, 8.6, 60, 4),
    K(30.3, "M", (0, 0, 0), 9.75, -0.08, 9.6, 60, -3),
    K(31.3, "M", (-1.0, 0, 0), 9.15, 0.14, 13.0, 62, 0),
    K(32.7, "E", (6.5, 0.6, 0), 9.75, 0.30, 25, 62, 5),
    K(33.9, "E", (5.0, 1.0, -1), 9.25, 0.30, 20, 62, 0),
    K(35.0, "E", (3.0, 1.8, -2.0), 8.65, 0.26, 13.5, 64, -6),
    K(36.2, "E", (2.0, 0.8, -1.0), 8.15, 0.40, 18, 62, 4),
    K(37.5, "E", (0, 0, 0), 7.4, 0.52, 29, 62, 0),
    K(39.0, "E", (0, 0, 0), 6.35, 0.13, 27, 60, -5),
    K(40.3, "E", (2.0, 2.2, -2.0), 5.45, 0.20, 33, 58, 3),
    K(41.3, "E", (0, 0, 0), 4.9, 0.50, 23, 62, 0),
    K(42.0, "E", (0, 0, 0), 4.6, 1.05, 8.6, 66, 0),
    K(42.5, "E", (0, 0, 0), 4.5, 1.2, 7.4, 66, 0),
], end=T2, sd=0.13, light="orbit", shadow=(SPACE, 26), anchors=dict(M=luna_at, E=fixed(SPACE)), fast=((T1, 30), (34.2, 36), (41, T2)), rush=((T1, 29.3),))

home = Take("home", T2, [
    K(41.5, "W", (-3, 21, -8), -1.5, 1.3, 70, 66),
    K(42.0, "W", (-3, 21, -8), -1.0, 1.15, 44, 66),
    K(42.6, "Z", (0.6, 2.6, 0), -0.2, 0.05, 8.5, 66, 6),
    K(43.4, "Z", (0.5, 3.0, 0), 0.35, -0.28, 6.0, 66, 0),
    K(44.4, "Z", (0.9, 2.6, 0.2), 0.95, -0.12, 5.6, 64, -4),
    K(45.2, "H", (0.1, 2.4, 0.6), -0.55, 0.02, 4.6, 60, 0),
    K(46.2, "H", (0.2, 3.0, 0.6), 0.05, -0.18, 4.6, 60, 5),
    K(47.1, "H", (0.15, 2.3, 0.3), 0.25, 0.02, 3.9, 58, 0),
    K(47.65, "Z", (0.05, 2.0, 0.4), -0.35, 0.08, 4.2, 62, -5),
    K(48.2, "Z", (0.15, 2.1, 0.4), -0.05, 0.10, 4.8, 64, 0),
    K(48.75, "W", (0, 13, -6), 0.35, 0.10, 31, 66, 5),
    K(49.45, "H", (0.25, 2.0, 0.3), -0.25, 0.10, 5.0, 60, 0),
    K(50.1, "Z", (0.1, 2.0, 0.2), -0.45, 0.06, 5.0, 62, 0),
    K(51.3, "Z", (0.2, 1.9, 0.2), 0.20, 0.0, 3.5, 58, 3),
    K(52.4, "Z", (0.1, 1.95, 0.2), 0.62, -0.02, 3.2, 58, -3),
    K(53.05, "H", (0, 2.4, 0.2), -0.35, -0.02, 3.0, 60, 4),
    K(54.0, "H", (0.3, 2.4, 0.2), 0.15, 0.0, 3.4, 58, -3),
    K(54.6, "Z", (0.3, 1.6, 0.3), -0.3, 0.12, 4.6, 62, 0),
    K(55.2, "Z", (0.28, 0.62, -0.2), -0.10, 0.30, 2.3, 66, 0),
    K(56.0, "Z", (0.26, 0.55, -0.2), 0.22, 0.26, 1.95, 64, 3),
    K(56.6, "Z", (0.26, 0.55, -0.2), 0.40, 0.26, 1.9, 64, 3),
], end=END, sd=0.13, light="moonlit", shadow=((0, 14, -8), 42), anchors=dict(Z=fixed(HER), H=fixed(HIM), W=fixed((0, 0, 0))),
    fast=((T2, 43), (44.4, 45.4), (47.1, 49.6), (52.4, 53.2), (54, 55.3)), rush=((T2, 42.6), (48.2, 49.4)))


# ---------- people ----------
def girl(m, t):
    look_up = ease(3.1, 3.9, t) - ease(6.4, 7.0, t)
    hold = blend(SHOW, AIM, look_up)
    hold = blend(hold, REST, ease(6.9, 7.6, t) - ease(47.2, 47.7, t))
    if t > 40:
        hold = blend(REST, AIM, ease(47.2, 47.7, t))
        hold = blend(hold, SHOW, ease(48.8, 49.8, t))
    if t < 9:
        press = gesture(t, CLICK - 0.12, CLICK + 0.3)
    else:
        press = gesture(t, BACK - 0.12, BACK + 0.3) + gesture(t, TINY - 0.12, TINY + 0.3)
    face = mood(t, [(0, "happy"), (3.0, "smile"), (5.2, "smug"), (6.1, "surprised"), (8.4, "smug"), (9.8, "surprised"), (11.7, "joy"), (42.0, "joy"), (44.5, "happy"),
                    (46.7, "surprised"), (47.6, "determined"), (48.5, "happy"), (50.0, "smile"), (51.8, "smug"), (53.0, "joy")], blinks=(1.5, 4.4, 7.5, 13.0, 43.8, 49.9, 51.4, 53.6))
    yaw = 0.10 * sin(1.1 * t) - 0.35 * gesture(t, 6.9, 9.6)
    wide = gesture(t, 11.6, 17) + gesture(t, 42.0, 44.4)
    left = mix([V(-0.62, 1.05, 0.35)], [V(-1.0, 2.35 + 0.12 * sin(7 * t), 0.25)], wide)[0]
    left = lerp(left, V(-0.35, 1.75, 0.75), gesture(t, 50.0, 52.7))
    nod = -0.32 * (ease(9.7, 10.4, t) * (t < 28) + look_up * 0.8) - 0.12 * gesture(t, 42, 44.5)
    s = 1.0
    if t > TINY:
        s = lerp(1.0, 0.20, ease(TINY, TINY + 0.32, t))
    p = HER
    zoia(m, t, p, hold, face, yaw, press, left, s=s, nod=nod, turn=-0.35 * gesture(t, 7, 9.6), bob=0.05 * abs(sin(6 * t)) * wide)
    hand = p + ZS * (rot(yaw) @ hold[0])
    return hand, unit(rot(yaw) @ hold[1])


def helper(m, t):
    w = V(0.10 * sin(1.7 * t), 0.14 * sin(2.3 * t), 0)
    p = BOT + w + V(-1.4, 0.5, -3.2) * (gesture(t, 3.9, 7.5) if t < 9 else 0)
    say = gesture(t, 8.35, 9.5)
    face = "calm" if t < 3.2 else "flat" if t < 9.7 else "worry" if t < 11.6 else "shock" if t < 28 else "flat" if t < 47.9 else "happy" if t < 50.3 else "worry" if t < 53.0 else "shock"
    no = 0.42 * sin(15 * t) * gesture(t, 8.4, 9.6)
    yaw = 0.30 + no + 0.5 * gesture(t, 50.2, 53)
    hands = [V(-0.95, 0.35 + 0.1 * sin(9 * t), 0.35), V(0.95, 0.35 + 0.1 * sin(9 * t + 1), 0.35)] if face in ("shock", "worry") or 8.3 < t < 9.6 else None
    if t > TINY + 0.2:
        p = lerp(p, HER + V(0.85, 1.25, -1.2), ease(TINY + 0.25, 55.6, t))
        yaw = lerp(yaw, -0.45, ease(TINY + 0.25, 55.6, t))
    robot(m, t, p, rot(yaw) @ tilt(0.08 * sin(2 * t) + 0.75 * ease(TINY + 0.25, 55.4, t)), face, 0.85, hands, talk=say)


DROP = 49.05


def neighbour(m, t):
    out = ease(21.7, 22.7, t) if t < 40 else 1.0
    if t < 19.5:
        return
    p = HIM
    late = t > 40
    lost = ease(44.4, 45.8, t) if late else 0.0
    shout = gesture(t, 46.5, 48.0) + gesture(t, 52.9, 54.5)
    face = mood(t, [(21, "neutral"), (23.2, "smile"), (24.6, "surprised"), (25.7, "shock"), (43, "surprised"), (44.8, "surprised"), (45.8, "shock"), (46.6, "rage"), (48.2, "surprised"),
                    (DROP, "blink"), (49.4, "sad"), (51.4, "neutral"), (52.9, "rage")], blinks=(22.4, 23.6, 44.3, 50.6, 51.6))
    sip = gesture(t, 22.8, 24.2)
    at = lerp(V(0.42, 1.62, 0.85), V(0.16, 2.12, 0.72), sip)
    at = lerp(at, V(0.42, 1.95, 0.95), lost)
    hop = 0.35 * abs(sin(11 * t)) * gesture(t, 53.0, 54.0)
    left = lerp(V(-0.60, 1.10, 0.35), V(-0.85, 2.45 + 0.15 * sin(13 * t), 0.55), min(1, shout))
    left = lerp(left, V(-0.3, 2.3 + 0.10 * sin(9 * t), 0.75), gesture(t, 44.8, 46.6))
    nod = 0.42 * gesture(t, 24.5, 25.7) - 0.3 * gesture(t, 44.9, 46.6) + 0.05 * sin(20 * t) * shout
    if t < 22.8:  # comes out of the door
        q = lerp(V(HIM[0], FLOOR, -7.35), HIM, out)
        feet = [(q + V(0.19 * d, 0.16 * max(0, sin(9 * t + pi * i)), 0.1 + 0.25 * cos(9 * t + pi * i) * (1 - out)), None) for i, d in enumerate((-1, 1))]
        p = q
    else:
        feet = None
    coffee = 0.9 if t < 44.6 else 0.9 * (1 - lost) if t < DROP else 0.0
    head, H, q, C = zenon(m, t, p, face, 0.0, at, 0.35 * sip, coffee, left, feet=feet, nod=nod, turn=0.5 * gesture(t, 25.6, 27.6) * sin(1.6 * (t - 25.6)) - 0.35 * ease(46.6, 47, t) * (t < 53) - 0.35 * gesture(t, 52.8, 54.4), bob=hop)
    if t < 44.6 and t > 20:
        steam(m, t, q, 0.8)
    if 44.45 < t < DROP + 0.7:  # the coffee has a tide of its own
        rng = np.random.default_rng(2)
        crown = head + V(0, 0.62, 0.1)
        for i in range(15):
            u = ease(44.5 + 0.09 * i, 46.2 + 0.09 * i, t)
            if u <= 0:
                continue
            float_ = q + V(0.25 * sin(3 * t + i) * u, 0.4 + 2.3 * u + 0.10 * i * u + 0.12 * sin(4 * t + 2 * i), 0.2 * cos(2.6 * t + 1.7 * i) * u)
            fall = ease(BACK + 0.35, DROP, t) ** 2
            o = lerp(float_, crown + V(0.3 * sin(2.4 * i), 0.1, 0.3 * cos(2.4 * i)), fall)
            r = (0.09 + 0.10 * rng.uniform()) * min(1, 3 * u)
            if t > DROP:
                s = t - DROP
                o = crown + V((0.3 + 3.2 * s) * sin(2.4 * i), 0.1 + 2.2 * s - 9 * s * s, (0.3 + 3.2 * s) * cos(2.4 * i))
                r *= 1 - s / 0.7
            wob = 1 + 0.18 * sin(9 * t + i)
            orb(m, o, (r * wob, r / wob, r), "#7a4323", n=13)
    if t > DROP:  # still dripping
        for i in range(6):
            u = (0.8 * t + 0.31 * i) % 1
            orb(m, head + H @ V(0.36 * sin(2.1 * i), 0.36 - 1.1 * u * u, 0.36 * abs(cos(2.1 * i)) + 0.12), 0.045 * (1 - 0.5 * u), "#7a4323", n=9)
        for i in range(7):
            a = -1.3 + 0.43 * i
            orb(m, head + H @ V(0.33 * sin(a), 0.40 + 0.03 * sin(3 * i), 0.32 * cos(a)), (0.13, 0.08, 0.13), "#7a4323", n=13)


def traffic(m, t, level):
    lift = max(0.0, level - 0.35)
    afloat = ease(0.2, 1.4, level)
    for i in range(9):
        x = -44 + 10.5 * i + (1.5 * sin(0.6 * t + i) if afloat > 0 else 0)
        z = (2.0 if i % 2 else -2.0) + 5.0 * afloat * sin(1.3 * i + 0.25 * t)
        if t < 40 and 25.2 < t < 28 and abs(x - HIM[0]) < 9:
            z += 9
        R = rot((0 if i % 2 else pi) + afloat * 0.5 * sin(0.5 * t + i)) @ roll(0.18 * afloat * sin(1.6 * t + i)) @ tilt(0.14 * afloat * sin(1.3 * t + 2 * i))
        stamp(m, CARS[i % 3], V(x, lift - 0.2 * afloat, z), R)
    if 24.6 < t < 29:  # the bus sails past, a fish at the wheel
        x = lerp(-15.0, 17.0, (t - 25.0) / 3.4) + 1.0
        o = V(x, level - 0.75 + 0.18 * sin(2 * t), -0.6)
        R = roll(0.07 * sin(1.9 * t)) @ tilt(0.06 * sin(1.5 * t))
        stamp(m, _bus, o, R)
        for j, (dx, dz) in enumerate(((3.6, 0.4), (0.6, 0.5), (-2.4, 0.4))):
            stamp(m, FISH[j], o + R @ V(dx, 3.75 + 0.12 * abs(sin(5 * t + j)), dz), R @ rot(-0.8 + 0.3 * sin(3 * t + j)), 0.75)
        for i in range(12):
            m.air.emit(V(x - 4.8 - 0.6 * i, level + 0.1, -0.6 + 1.6 * sin(4 * i)), 0.35 + 0.05 * i, 0.5 * (1 - i / 12), 1, 0.1 * i)
    for i, (x, z, a) in enumerate(((-20, 40, 0.4), (30, 55, 2.6), (60, 38, 3.4))):
        near = ease(17.5, 21.5, t) if t < 40 else 1 - ease(48.2, 49, t)
        q = lerp(V(x, 0, z), V((-22, 20, 34)[i], 0, (6, 9, 3)[i]), near)
        stamp(m, _ship, q + up * (level - 0.75 + 0.15 * sin(1.4 * t + i)), rot(a) @ roll(0.10 * sin(1.3 * t + i)), 1.2)


def sky(m, t, c, r, face):
    R = rot(pi) @ tilt(np.arctan2(c[1] - 20, 160))
    moon(m, c, r, R)
    look = (0.5 * sin(0.9 * t), -0.8)
    eyes(m, c, r, R, face, t, look)


def act_town(m, t):
    level = float(flood(t)[0])
    r = float(size(t)[0])
    c = moon_at(t)
    near = 0.75 * ease(8, 28, r) + 0.25 * ease(28, 60, r)
    m.uniforms.update(level=level, storm=0.94 - 0.52 * near, lamps=1.0)
    sky(m, t, c, r, "sleep" if t < CLICK + 0.1 else "shock" if t < 7.4 else "calm" if t < 9.8 else "shock" if t < 11.6 else "smile" if t < 27.6 else "scared")
    girl_hand, d = girl(m, t)
    helper(m, t)
    neighbour(m, t)
    traffic(m, t, level)
    pop(m, t, CLICK, girl_hand + d * 0.9, 0.5)
    beam(m, t, CLICK, girl_hand + d * 0.9, c - unit(c - girl_hand) * r)
    glow(m, girl_hand + d, 0.5 * gesture(t, CLICK - 0.05, CLICK + 0.6))
    if t < 15:  # a few clouds that the moonlight passes
        for i in range(5):
            stamp(m, _cloud, V(-90 + 45 * i + 2 * t, 58 + 7 * (i % 2), 120 - 20 * (i % 3)), rot(0.3 * i), 1.2)
    veil(m, (0.98, 0.90, 0.68), 0.85 * ease(28.62, 28.88, t))


def beam(m, t, t0, a, b):
    u, v = ease(t0, t0 + 0.32, t), ease(t0 + 0.22, t0 + 0.7, t)
    if 0 < u and v < 1:
        p, q = lerp(a, b, v), lerp(a, b, u)
        if np.linalg.norm(q - p) > 0.2:
            for w, c in ((0.055, "#fff3b0"), (0.028, "#fffffa")):
                tube(m, [p, lerp(p, q, 0.5), q], [w, w + 0.25 * (1 - v), w + 0.4], c, k=GLOW, n=9)


# ---------- in space ----------
rng = np.random.default_rng(12)
N = 560
_u = rng.normal(size=(N, 3))
_u /= np.linalg.norm(_u, axis=1)[:, None]
SEAT = _u * (rng.random(N) ** (1 / 3))[:, None] * 0.93  # where a piece sits in the whole Moon
RING = np.where(rng.random(N) < 0.55, rng.uniform(9.6, 11.6, N), rng.uniform(12.3, 14.0, N))
PHASE = rng.uniform(-pi, pi, N)
PIECE = 0.16 + 0.42 * rng.random(N) ** 2.4
TINT = [("#f2e3b6", "#dcc896", "#c9b48c", "#fbf0cc")[i % 4] for i in range(N)]
FALLING = 18


def ringed(t):
    """Positions of all pieces: first a ball, then a stream, then a ring."""
    c = luna_at(t) - SPACE
    a0 = np.arctan2(c[2], c[0])
    r0 = np.hypot(c[0], c[2])
    open_ = ease(BREAK + 0.7, 33.0, t)
    u = np.array([ease(31.0 + 1.6 * (1 - abs(p) / pi) * 0.4, 38.4, t) for p in PHASE])
    ball = c + SEAT * OLD * (1 + 0.45 * open_ + 0.10 * ease(BREAK, BREAK + 0.7, t))
    r = lerp(np.hypot(ball[:, 0], ball[:, 2]), RING, u)
    base = np.arctan2(ball[:, 2], ball[:, 0])
    a = base + PHASE * u + 0.16 * max(0, t - 31.5) * u
    y = ball[:, 1] * (1 - u) + 0.10 * np.sin(5 * PHASE) * u
    q = np.stack((r * np.cos(a), y, r * np.sin(a)), 1)
    return q @ TILT.T + SPACE


TILT = roll(0.0)


def act_space(m, t):
    m.uniforms.update(space=1.0, lamps=0.0)
    earth(m, SPACE, RE, rot(0.12 * t + 1.0) @ roll(0.3), t=t)
    c = luna_at(t)
    R0 = rot(pi) @ tilt(0.42)
    split = BREAK + 0.75
    if t < split:
        k = ease(BREAK - 0.05, split - 0.1, t)
        shake = 0.10 * k * V(sin(71 * t), cos(83 * t), sin(59 * t))
        m.uniforms["crack"] = 1.2 * k
        moon(m, c + shake, OLD * (1 + 0.05 * k), R0)
        eyes(m, c + shake, OLD * (1 + 0.05 * k), R0, "scared", t, (0.3 * sin(20 * t), 0.2))
    else:
        q = ringed(t)
        grow = ease(split, split + 0.12, t)
        spin = 1.4 * t
        for i in range(FALLING, N):
            G = rot(spin * (0.4 + 0.6 * SEAT[i, 0]) + i) @ tilt(0.7 * i)
            s = PIECE[i] * (1.5 if t < 32 else lerp(1.5, 1.0, ease(32, 36, t)))
            m.ball(q[i], s * V(1, 0.78, 0.88), 18, _hex(TINT[i]), R=G, n=9, m=6)
        # The largest piece keeps the face and rides along.
        p = ride(t, m.eye)
        d = unit(m.eye - p)
        G = rot(np.arctan2(d[0], d[2])) @ tilt(-np.arcsin(d[1]) * 0.8)
        s = lerp(1.9, 1.15, ease(30.4, 33, t))
        m.uniforms["crack"] = 0.0
        moon(m, p, s, G, 49)
        eyes(m, p, s, G, "scared" if t < 36.6 else "surprised" if t < 37.8 else "smile", t, (0.6 * sin(1.5 * t), 0.0), 1.15)
        if t < split + 0.8:
            s = t - split
            for i in range(22):
                a = 2.4 * i
                m.air.emit(c + (OLD * 0.7 + 7 * s) * unit(V(sin(a), 0.7 * cos(1.7 * a), cos(a))), 0.6 + 2.0 * s, 0.6 * (1 - s / 0.8), 1, 0.07 * i)
            glow(m, c, 0.35 * (1 - s / 0.8))
        # What falls, falls.
        for i in range(FALLING):
            t0 = 33.5 + 0.19 * i
            u = sat((t - t0) / 1.25)
            if u <= 0:
                o, s = q[i], PIECE[i] * 1.4
                m.ball(o, s * V(1, 0.8, 0.9), 18, _hex(TINT[i]), n=9, m=6)
                continue
            lon, lat = -0.60 - 0.45 * sin(2.4 * i), 0.55 * cos(1.9 * i) + 0.15
            hit = SPACE + RE * 1.01 * V(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon))
            src = hit + 11 * unit(unit(hit - SPACE) + V(0.9 * sin(i), 1.0, 0.7 * cos(1.7 * i)))
            w = u * u
            o = lerp(src, hit, w) + up * 0.8 * sin(pi * w)
            if u < 1:
                back = unit(src - hit)
                m.ball(o, V(0.48, 0.46, 0.48), 18, _hex("#8a5a3c"), n=9, m=6)
                tube(m, [o, o + back * 0.9, o + back * (0.4 + 3.2 * u)], [0.33, 0.28, 0.01], "#e8701c", k=GLOW, n=9)
            else:
                e = (t - t0 - 1.25) / 0.7
                if e < 1:
                    n_ = unit(hit - SPACE)
                    for j in range(6):
                        a = j * 1.05
                        F = align(n_)
                        m.air.emit(hit + F @ V(0.9 * e * cos(a), 0.3 + 0.5 * e, 0.9 * e * sin(a)), 0.25 + 0.55 * e, 0.8 * (1 - e), 1, 0.1 * j)
                    orb(m, hit, 0.42 * (1 - e) + 0.01, "#ffe08a", n=13, k=GLOW)
    bow = ease(37.6, 40.0, t)
    if bow > 0:  # dust draws the bands of the ring
        for r0, r1, c_ in ((9.5, 10.1, "#6f6248"), (10.3, 11.6, "#857657"), (12.4, 13.3, "#7a6b4e"), (13.5, 13.9, "#5f543f")):
            a = np.linspace(-pi * bow, pi * bow, 121)
            rr = np.array([r0, r1])[:, None]
            g = np.stack((rr * np.cos(a), 0 * rr * a - 0.05, rr * np.sin(a)), 2)
            m.add(g + SPACE, GLOW, _hex(c_), n=np.broadcast_to(up, g.shape), closed=False)
    if t > 38.6:  # and there is Saturn, a little jealous
        o = SPACE + SATURN
        s = 3.2 * ease(38.6, 39.6, t)
        d = unit(m.eye - o)
        G = rot(np.arctan2(d[0], d[2])) @ tilt(-np.arcsin(d[1]))
        m.ball(o, V(s, s, s), 18, _hex("#f0c27a"), n=41, m=25)
        for y, c_ in ((0.35, "#e0a75c"), (-0.1, "#f7dba0"), (-0.5, "#e0a75c")):
            r = s * np.sqrt(1 - y * y)
            turnery(m, o + V(0, s * y, 0), [0.98 * r, 1.015 * r, 0.98 * r], [-0.09 * s, 0, 0.09 * s], c_, n=41)
        eyes(m, o, s * 1.01, G, "surprised" if t < 40.2 else "smile", t, (-0.6, 0.3), 0.9)
        B = roll(0.35) @ tilt(0.25)
        for r, c_ in ((1.55, "#d9a766"), (1.8, "#f7e2b4"), (2.05, "#c98f56")):
            turnery(m, o, [r * s, (r + 0.2) * s, (r + 0.2) * s, r * s, r * s], [-0.03, -0.03, 0.03, 0.03, -0.03], c_, R=B, n=61)
    veil(m, (0.98, 0.90, 0.68), 0.85 * (1 - ease(T1 + 0.02, T1 + 0.24, t)))
    veil_white(m, ease(41.62, 41.95, t))


SATURN = V(19, 8.5, -13)


def ride(t, eye):
    """The piece with the face goes round in the ring, on the side the camera flies along."""
    c = luna_at(t)
    u = ease(31.2, 36.5, t)
    a = 0.55 * u + 0.16 * max(0, t - 31.5) + 2.2 * ease(36, 41, t)
    r = lerp(c[0] - SPACE[0], 11.8, u)
    o = SPACE + V(r * cos(a), c[1] * (1 - u) + 0.35 * u, r * sin(a))
    return o + unit(eye - o) * 3.6 * (1 - ease(32.0, 34.0, t))


def veil_white(m, a):
    if a > 0:
        veil(m, (1.02, 1.03, 1.05), a)


def _hex(c):
    from engine.characters import _ink

    return _ink(c)


# ---------- home ----------
ARC = np.random.default_rng(31).random((5, 420))


def arch(m, k):
    """The ring as seen from the ground: a bow of stones across the whole sky."""
    if k <= 0:
        return
    a = pi * ARC[0]
    r = 190 + 46 * ARC[1]
    F = tilt(-0.72)
    for i in range(ARC.shape[1]):
        q = F @ V(r[i] * cos(a[i]) * 1.15, r[i] * sin(a[i]) + 3 * (ARC[2, i] - 0.5), -4 + 5 * (ARC[3, i] - 0.5)) + V(0, 6, -20)
        m.ball(q, k * (1.1 + 2.6 * ARC[4, i] ** 3) * V(1, 0.8, 0.9), GLOW, _hex(("#a89a78", "#8f8468", "#bfb08a", "#7f7a80")[i % 4]), n=7, m=5)


def act_home(m, t):
    level = float(ebb(t)[0])
    back = ease(BACK, BACK + 0.5, t)
    m.uniforms.update(level=level, storm=lerp(0.50, 0.90, back), lamps=1.0)
    arch(m, 1 - ease(BACK, BACK + 0.4, t))
    if t > BACK + 0.05:
        c = moon_at(t)
        r = 7.0 * ease(BACK + 0.05, BACK + 0.5, t) + 0.01
        sky(m, t, V(14, 50.6, 158), r, "surprised")
    hand, d = girl(m, t)
    helper(m, t)
    neighbour(m, t)
    traffic(m, t, level)
    pop(m, t, BACK, hand + d * 0.9, 0.5, 3)
    beam(m, t, BACK, hand + d * 0.9, V(-20, 160, 120))
    glow(m, hand + d, 0.4 * gesture(t, BACK - 0.05, BACK + 0.6))
    pop(m, t, TINY, HER + V(0, 1.4, 0.4), 0.8, 5)
    if t < 43:
        for i in range(8):
            stamp(m, _cloud, V(-26 + 9 * i, 38 + 6 * (i % 3), -10 + 7 * (i % 4)), rot(0.8 * i), 0.7)
    veil_white(m, 1 - ease(42.05, 42.45, t))


ACTS = dict(town=act_town, space=act_space, home=act_home)


def animate(m, t):
    reset(m)
    ACTS[m.shot](m, t)


CUES = [
    (0.1, "chime"), (2.0, "pass"), (3.2, "pass"), (CLICK, "click"), (CLICK + 0.05, "pass"), (6.5, "chime"), (7.2, "pass"), (9.8, "rumble"), (10.2, "pass"),
    (11.8, "chime"), (12.0, "pass"), (15.3, "wind"), (16.0, "pass"), (17.0, "rumble"), (18.4, "pass"), (20.2, "wind"), (22.0, "step"), (22.4, "step"), (24.4, "pass"),
    (25.4, "pass"), (26.8, "chime"), (27.8, "pass"), (28.5, "pass"), (BREAK, "crack"), (BREAK + 0.3, "crack"), (30.2, "thump"), (30.25, "rumble"), (32.0, "wind"),
    (34.9, "thump"), (35.3, "thump"), (35.9, "thump"), (36.4, "thump"), (37.3, "pass"), (38.8, "chime"), (40.6, "chime"), (41.4, "pass"), (42.3, "pass"), (44.7, "pass"),
    (45.4, "chime"), (BACK, "click"), (BACK + 0.05, "pass"), (48.4, "wind"), (DROP, "thump"), (49.2, "pass"), (50.0, "pass"), (52.8, "pass"), (53.05, "thump"),
    (TINY, "click"), (TINY + 0.05, "pass"), (55.1, "chime"),
]

scene = Scene(length=END, fps=30, shots=[town, space, home], world=world, animate=animate, cast=(ZOIA, ZENON), cues=CUES, signs=SIGNS,
              shader=(HERE.parent / "common" / "look.glsl").read_text(encoding="utf-8"))
