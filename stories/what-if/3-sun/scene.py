"""Episode 3. What if the Sun were switched off? Scene time equals narration time (words.json)."""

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
from acting import AIM, NS, REST, SHOW, ZS, blend, steam, zenon, zoia
from cast import ZENON, ZOIA, robot
from city import CARS, FISH, HER, HIM, SPACE, _cloud, _ship, earth, eyes, moon, world as town
from kit import FLAT, GLOW, fixed, glow, mix, orb, pop, reset, stamp, tube, turnery, veil
from rig import K, Take, track
from winter import HOLE, SIGNS, VENT, _icicles, below, breath, earmuffs, flakes, hole, knit, penguin, post, scarf, stopwatch, sun, turned_to, zzz

END = 54.6
OFF, T1, T2, T3, T4 = 1.02, 7.12, 11.35, 17.65, 22.75
DARK, SNAP, ON, LAST = 11.58, 18.45, 42.16, 52.9
SUNS["day"] = ((0.10, 0.36, 0.93), 0.0, 0.0)
SUNS["night"] = ((0.10, 0.85, 0.50), 0.0, 1.0)
SUNS["deep"] = ((0.35, 0.60, 0.70), 0.0, 0.0)

RS, RM = 21.0, 9.0
SUN = HER + 165 * unit(V(0.10, 0.36, 0.93))
MOON = HER + 165 * unit(V(-0.30, 0.44, 0.88))
SHADE = (0.03, 0.04, 0.10)  # both sides of the joint at T3
BOT = HER + V(2.25, 2.25, 0.1)

# ---------- in space ----------
S3 = 4.5
E1 = SPACE + V(0, 0, -150)
ray = track([(7.0, 0), (7.7, -4), (8.2, -14), (9.2, -52), (10.3, -104), (11.05, -143), (11.4, -146), (12, -146)], 0.12)


def light_at(t):
    a = ray(np.asarray(t, float))[..., 0]
    return np.stack((SPACE[0] + 0 * a, 0 * a, a), -1)


RO, W0, A0 = 25.0, 0.40, 2.3


def earth_at(t):
    """Round the Sun, then straight ahead."""
    t = np.asarray(t, float)
    e = np.maximum(t - SNAP, 0)
    a = A0 + W0 * (np.minimum(t, SNAP) - T3)
    way = RO * W0 * e + 3.4 * e * e
    return np.stack((SPACE[0] + RO * np.cos(a) - np.sin(a) * way, 0 * a, RO * np.sin(a) + np.cos(a) * way), -1)


_side = track([(17, 2.3), (T3, 2.2), (19.5, 1.9), (20.4, 1.35), (21.4, 0.55), (22.75, -0.2), (24, -0.4)], 0.2)  # stays at the edge of the frame


def moon2_at(t):
    t = np.asarray(t, float)
    a = _side(t)[..., 0]
    return earth_at(t) + np.stack((5.6 * np.cos(a), 1.2 + 0 * a, 5.6 * np.sin(a)), -1)


# ---------- the camera ----------
SKY = ((0, 14, -8), 42)
day = Take("day", 0.0, [
    K(-0.6, "Z", (0.35, 2.9, 0.6), 3.44, -0.14, 5.6, 74, -5),
    K(0.0, "Z", (0.35, 2.9, 0.6), 3.38, -0.14, 5.2, 74, -4),
    K(0.6, "Z", (0.35, 2.6, 0.6), 3.62, -0.07, 4.4, 70, 0),
    K(1.3, "Z", (0.4, 2.0, 0.6), 4.8, 0.08, 3.5, 62, 4),
    K(2.2, "Z", (0.9, 2.0, 0.1), 5.85, 0.06, 5.0, 62, 0),
    K(3.3, "Z", (1.0, 2.1, 0.0), 6.40, 0.0, 5.4, 60, -3),
    K(4.2, "Z", (0.15, 1.95, 0.2), 6.75, 0.04, 3.3, 58, 0),
    K(5.0, "R", (-0.4, 0, 0), 6.35, 0.02, 3.8, 60, 3),
    K(6.0, "R", (0, 0, 0), 5.95, 0.0, 3.0, 58, 0),
    K(6.55, "R", (0, 1.2, 1.5), 4.7, -0.12, 6.0, 64, -5),
    K(6.85, "S", (0, 0, 0), 3.42, -0.37, 128, 64, 0),
    K(T1, "S", (0, 0, 0), 3.24, -0.37, 38.2, 62, 0),
    K(7.5, "S", (0, 0, 0), 3.24, -0.37, 36, 62, 0),
], end=T1, sd=0.13, light="day", shadow=SKY, anchors=dict(Z=fixed(HER), R=fixed(BOT), S=fixed(SUN)), fast=((0.3, 2.2), (6.2, T1)), rush=((6.5, T1),))

flight = Take("flight", T1, [
    K(6.7, "S", (0, 0, 0), 3.24, -0.37, 7.8, 62),
    K(T1, "S", (0, 0, 0), 3.24, -0.37, 8.2, 62),
    K(7.75, "S", (0, 0.6, 0), 3.05, -0.10, 14, 62, 4),
    K(8.35, "L", (0, 0.2, 2.0), 2.45, 0.08, 14, 64, 0),
    K(9.1, "L", (0.3, 0.1, 0), 1.75, 0.10, 6.6, 64, -4),
    K(9.9, "L", (0.2, 0.2, 0), 0.95, 0.10, 6.2, 62, 0),
    K(10.5, "L", (0, 0.2, -3.0), 0.42, 0.14, 15, 62, 4),
    K(11.05, "E", (0, 0, 0), 0.30, 0.30, 18, 64, 0),
    K(T2, "E", (0, 0, 0), 0.25, 0.75, 8.4, 66, 0),
    K(11.8, "E", (0, 0, 0), 0.25, 0.9, 7.4, 66, 0),
], end=T2, sd=0.12, light="day", shadow=(SPACE, 26), anchors=dict(S=fixed(SPACE), L=light_at, E=fixed(E1)), fast=((T1, T2),), rush=((T1, 7.5), (10.8, T2)))

dark = Take("dark", T2, [
    K(10.9, "W", (-3, 21, -8), -1.3, 1.3, 70, 66),
    K(T2, "W", (-3, 21, -8), -0.9, 1.15, 42, 66),
    K(11.85, "Z", (0.9, 2.2, 0.2), -0.25, 0.10, 6.2, 64, 5),
    K(12.7, "Z", (0.9, 2.05, 0.2), 0.25, 0.02, 4.7, 62, 0),
    K(13.4, "Z", (0.4, 2.0, 0.3), -0.45, 0.02, 4.0, 60, -3),
    K(14.0, "Z", (0.2, 2.4, 0.5), -1.55, 0.0, 4.2, 66, 0),
    K(14.7, "Z", (-0.3, 3.9, 0.6), -3.22, -0.12, 6.0, 74, 4),
    K(15.5, "M", (9, 0, 0), -3.25, -0.40, 66, 64, 0),
    K(16.5, "M", (6, -1, 0), -3.10, -0.38, 60, 62, -4),
    K(17.2, "M", (2, 0, 0), -3.05, -0.42, 34, 62, 0),
    K(T3, "M", (0, 0, 0), -3.14, -0.44, 12.5, 62, 0),
    K(18.0, "M", (0, 0, 0), -3.14, -0.44, 11, 62, 0),
], end=T3, sd=0.13, light="day", shadow=SKY, anchors=dict(Z=fixed(HER), M=fixed(MOON), W=fixed((0, 0, 0))), fast=((T2, 12.2), (13.6, 15.6), (17, T3)), rush=((T2, 11.8), (14.8, 15.4)))

sling = Take("sling", T3, [
    K(17.2, "M", (0, 0, 0), -3.14, -0.30, 2.7, 62),
    K(T3, "M", (0, 0, 0), -3.14, -0.20, 2.95, 62),
    K(18.08, "E", (9, 1, -7), -3.70, 0.30, 36, 62, 4),
    K(18.6, "E", (6, 1, -5), -3.50, 0.34, 34, 62, 0),
    K(19.5, "E", (0, 0, 0), -2.35, 0.18, 15, 62, -5),
    K(20.4, "E", (0, 0, 0), -1.35, 0.04, 9.5, 60, 0),
    K(21.4, "E", (0, 0, 0), -0.55, 0.10, 11, 62, 4),
    K(22.2, "E", (0, 0, 0), 0.15, 0.40, 14, 62, 0),
    K(T4, "E", (0, 0, 0), 0.6, 1.0, 4.9, 66, 0),
    K(23.2, "E", (0, 0, 0), 0.7, 1.1, 4.0, 66, 0),
], end=T4, sd=0.12, light="deep", shadow=(SPACE, 30), anchors=dict(M=moon2_at, E=earth_at), fast=((T3, 19.4), (22, T4)), rush=((T3, 18.2), (22.3, T4)))

ice = Take("ice", T4, [
    K(22.3, "W", (6, 14, -2), 0.7, 1.25, 76, 66),
    K(T4, "W", (8, 12, 2), 0.6, 1.1, 46, 66),
    K(23.35, "W", (13.4, 7.0, 9.6), 0.35, 0.10, 10.5, 64, 5),
    K(24.3, "W", (13.0, 6.8, 9.6), -0.20, 0.04, 9.0, 62, 0),
    K(25.4, "W", (13.5, 6.6, 9.6), 0.30, 0.0, 8.4, 62, -3),
    K(26.5, "W", (11, 7.4, 10), 1.0, 0.10, 13, 64, 0),
    K(27.5, "W", (6, 3.0, 28), 2.25, 0.22, 27, 64, 4),
    K(28.4, "W", (4, 0, 45), 3.0, 0.34, 27, 64, 0),
    K(29.2, "W", HOLE + V(0, 0.4, 0), 3.55, 0.55, 12, 62, -4),
    K(29.8, "W", HOLE + V(0, -1.5, 0), 3.8, 1.10, 6.6, 64, 0),
    K(30.2, "W", HOLE + V(0, -7.0, 1.0), 3.8, 1.10, 5.0, 66, 0),
    K(30.8, "W", HOLE + V(0, -14, 9), 4.45, 0.35, 12, 66, 5),
    K(31.8, "V", (0, 5.0, 0), 5.35, 0.16, 18, 64, 0),
    K(32.9, "V", (0, 4.0, 0), 5.95, 0.08, 14, 62, -3),
    K(34.0, "V", (0, 4.4, 0), 6.45, 0.05, 13.5, 62, 0),
    K(35.2, "V", (0, 5.0, 0), 7.0, 0.03, 15, 64, 4),
    K(36.1, "V", (0, 7.5, -4), 6.95, -0.20, 16, 64, 0),
    K(36.7, "W", HOLE + V(0, 6, -10), 6.633, -0.80, 21, 66, 0),
    K(37.05, "W", HOLE + V(0, 12, -14), 6.503, -0.62, 20, 66, 0),
    K(37.75, "H", (0, 2.0, 1.0), 6.733, 0.06, 9.5, 64, 4),
    K(38.6, "H", (0.1, 2.3, 0.3), 6.283, 0.02, 4.4, 60, 0),
    K(39.7, "H", (0.35, 2.15, 0.4), 6.633, -0.20, 3.7, 60, -3),
    K(40.7, "H", (0.0, 2.35, 0.2), 6.283, 0.0, 3.8, 60, 0),
    K(41.35, "H", (-0.1, 2.35, 0.3), 5.883, 0.0, 3.6, 60, 3),
    K(41.95, "Z", (0.4, 2.0, 0.4), 5.733, 0.08, 4.6, 62, -4),
    K(42.4, "Z", (0.3, 2.1, 0.4), 5.383, 0.06, 4.0, 62, 0),
    K(43.2, "Z", (0.2, 2.6, 0.5), 4.283, -0.02, 4.0, 68, 0),
    K(44.1, "Z", (0.6, 3.6, 0.6), 3.433, -0.14, 5.8, 74, 3),
    K(45.0, "Z", (0.8, 2.4, 0.3), 4.783, 0.02, 4.4, 64, 0),
    K(45.9, "R", (0, 0, 0), 5.833, 0.0, 3.2, 60, -3),
    K(47.4, "R", (-0.3, 0, 0), 6.533, 0.03, 3.4, 60, 0),
    K(48.5, "Z", (0.25, 1.95, 0.2), 6.033, 0.02, 3.8, 60, 3),
    K(50.4, "Z", (0.1, 2.0, 0.2), 6.683, -0.02, 3.0, 58, -3),
    K(51.3, "R", (0, 0, 0), 6.333, 0.0, 2.9, 62, 3),
    K(51.85, "H", (0.55, 2.35, 0.3), 5.983, 0.0, 4.0, 60, -3),
    K(52.6, "Z", (0.4, 1.95, 0.5), 5.533, 0.08, 4.0, 62, 0),
    K(53.2, "Z", (0.2, 2.8, 0.6), 4.183, -0.06, 4.4, 70, 4),
    K(53.9, "Z", (0.0, 4.6, 0.8), 3.333, -0.18, 6.8, 78, 0),
    K(54.6, "Z", (0.0, 5.0, 0.8), 3.183, -0.20, 7.4, 78, -2),
    K(55.2, "Z", (0.0, 5.0, 0.8), 3.133, -0.20, 7.6, 78, -2),
], end=END, sd=0.13, light="night", shadow=((0, 14, 4), 48), anchors=dict(Z=fixed(HER), R=fixed(BOT), H=fixed(HIM), V=fixed(VENT), W=fixed((0, 0, 0))),
    fast=((T4, 23.8), (26.8, 31.4), (35.8, 38.4), (41.2, 42.2), (42.6, 45.4), (50.9, 53.9)), rush=((T4, 23.3), (29.4, 30.6), (36.3, 37.7), (51.4, 51.9), (52.0, 52.5)))


# ---------- people ----------
def girl(m, t):
    hold = AIM
    hold = blend(hold, REST, ease(1.7, 2.5, t))
    look = V(0.30, 1.75, 1.0)
    shake = gesture(t, 3.3, 5.0)
    if t < 8:  # turns the remote over, knocks on it
        near = (V(0.66, 1.70 + 0.10 * sin(21 * t) * shake, 0.95), V(0.1, 1.0, 0.1), V(-0.3, 0.2, -0.9))
        hold = blend(hold, near, ease(3.2, 3.8, t) * (1 - ease(4.9, 5.6, t)))
    elif t < 18:
        hold = REST
    else:
        hold = blend(REST, AIM, ease(41.4, 41.95, t))
        hold = blend(hold, REST, ease(43.2, 44.0, t))
        hold = blend(hold, SHOW, ease(48.1, 48.9, t))
        hold = blend(hold, AIM, ease(51.9, 52.5, t))
    press = gesture(t, OFF - 0.12, OFF + 0.3) + gesture(t, ON - 0.12, ON + 0.3) + gesture(t, LAST - 0.12, LAST + 0.3)
    face = mood(t, [(0, "smug"), (1.2, "joy"), (2.0, "happy"), (2.7, "neutral"), (3.5, "squint"), (4.7, "surprised"), (6.5, "surprised"), (11.4, "happy"), (11.55, "shock"), (12.6, "scared"), (14.0, "surprised"),
                    (41.0, "surprised"), (41.6, "determined"), (42.5, "happy"), (43.3, "neutral"), (45.0, "neutral"), (47.6, "smile"), (48.8, "smug"), (50.9, "joy"), (52.4, "smug"), (53.4, "surprised")],
                blinks=(2.4, 3.0, 5.6, 12.2, 13.3, 43.6, 44.6, 46.4, 49.6))
    yaw = 0.08 * sin(1.1 * t) + 0.35 * (gesture(t, 5.0, 6.8) + gesture(t, 45.0, 48.2) + gesture(t, 12.4, 13.8))
    left = V(-0.62, 1.05, 0.35)
    if t < 8:
        left = lerp(left, look + V(0.1 * sin(21 * t), 0, 0.1 * cos(21 * t)), shake)
    if T2 < t < 18:
        left = lerp(left, V(-0.62, 2.10 + 0.03 * sin(20 * t), 0.62), ease(11.6, 11.9, t) * (1 - ease(14, 14.6, t)))
    left = lerp(left, V(-0.35, 1.75, 0.75), gesture(t, 48.4, 50.9))
    nod = -0.26 * (ease(-1, -0.5, t) - ease(3.0, 3.5, t) + ease(13.7, 14.4, t) - ease(18, 19, t) + ease(41.5, 42, t) - ease(44.6, 45.2, t) + ease(52.2, 52.7, t))
    cold = t > T4
    shiver = 0.02 * sin(47 * t) if cold and t < 51 else 0.0
    out = zoia(m, t, HER + V(shiver, 0, 0), hold, face, yaw, press, left, nod=nod, turn=0.35 * (gesture(t, 5.0, 6.8) + gesture(t, 45.0, 48.0)), feet=[(HER + ZS * V(0.23 * d, 0, 0.056 * d), 0, eye3) for d in (-1, 1)])
    if cold:
        earmuffs(m, out[0], out[1])
        scarf(m, out[0], out[1], "#22b8c4", t)
        breath(m, t, out[0], out[1], 0.8)
    A = rot(yaw)
    return HER + ZS * (A @ hold[0]), unit(A @ hold[1])


def helper(m, t):
    p = BOT + V(0.08 * sin(1.7 * t), 0.13 * sin(2.3 * t), 0)
    say = gesture(t, 4.95, 6.8) + gesture(t, 45.0, 48.0)
    shout = gesture(t, 51.0, 52.6)
    face = "flat" if t < 2.0 else "calm" if t < 11.6 else "alarm" if t < 13.8 else "worry" if t < 18 else "worry" if t < 44.8 else "flat" if t < 48.8 else "worry" if t < 51.0 else "shock"
    yaw = -0.15 * (t < 5) + 0.25 * sin(0.7 * t) * 0.4 - 0.25 * gesture(t, 47, 51)
    hands = None
    if say > 0.02:  # shows eight with both hands
        k = min(1, say)
        hands = [lerp(V(-1.02, -0.32, 0.18), V(-0.95, 0.35 + 0.06 * sin(7 * t), 0.45), k), lerp(V(1.02, -0.32, 0.18), V(0.95, 0.35 + 0.06 * sin(7 * t + 1), 0.45), k)]
    if shout > 0.02:
        hands = [V(-0.95, 0.75 + 0.12 * sin(15 * t), 0.2), V(0.95, 0.75 + 0.12 * sin(15 * t + 1), 0.2)]
    up_ = 0.35 * (t < 2.4) + 0.35 * gesture(t, 43.0, 45)
    R = rot(yaw + pi * 0) @ tilt(0.06 * sin(2 * t) - up_)
    robot(m, t, p, R, face, 0.85, hands, talk=max(say, shout))
    if t > T4:  # a scarf for him too
        a = np.linspace(0, 2 * pi, 25)
        tube(m, [p + 0.85 * (R @ V(0.62 * cos(x), -0.52, 0.60 * sin(x))) for x in a], 0.11, "#f04e6e", n=11)
        tube(m, [p + 0.85 * (R @ V(0.30, -0.52, 0.58)), p + 0.85 * (R @ V(0.36, -0.95, 0.72 + 0.1 * sin(4 * t)))], [0.10, 0.13], "#f04e6e", n=11)
    return p


def neighbour(m, t):
    if t < 36.5:
        return
    call = gesture(t, 40.6, 42.1) + gesture(t, 51.0, 52.7)
    flip = ease(39.2, 39.7, t) - ease(40.4, 40.8, t)
    face = mood(t, [(36, "neutral"), (38.6, "surprised"), (39.6, "sad"), (40.6, "rage"), (42.3, "neutral"), (50.9, "rage"), (52.8, "scared")], blinks=(37.9, 39.1))
    at = lerp(V(0.42, 1.62, 0.85), V(0.80, 2.20, 0.85), flip)
    left = lerp(V(-0.55, 1.45, 0.62), V(-0.85, 2.45 + 0.15 * sin(13 * t), 0.55), min(1, call))
    shiver = 0.025 * sin(51 * t) * (1 - min(1, call))
    head, H, q, C = zenon(m, t, HIM + V(shiver, 0, 0), face, 0.0, at, 2.75 * flip + 0.25 * gesture(t, 38.4, 39.1), 0.9, left, ice=True, nod=0.22 * gesture(t, 38.2, 39.3) + 0.05 * sin(20 * t) * call,
                          turn=-0.35 * ease(40.6, 41, t), feet=[(HIM + NS * V(0.19 * d, 0, 0.06), 0, eye3) for d in (-1, 1)])
    knit(m, head, H)
    scarf(m, head, H, "#ffb12e", t)
    breath(m, t, head, H)


def cars(m, t):
    for i in range(9):
        stamp(m, CARS[i % 3], V(-44 + 10.5 * i + (0 if t > T4 else 3.0 * (t if i % 2 else -t)), -0.2 * 0, 2.0 if i % 2 else -2.0), rot(0 if i % 2 else pi))
    for i, (x, z, a) in enumerate(((-24, 40, 0.4), (32, 52, 2.6), (58, 38, 3.4))):
        w = 1 - ease(24, 27, t)
        stamp(m, _ship, V(x, -1.4 + 0.15 * w * sin(1.4 * t + i), z), rot(a) @ roll(0.08 * w * sin(1.3 * t + i) + 0.16 * (1 - w)), 1.2)


def beam(m, t, t0, a, b, s=1.0):
    u, v = ease(t0, t0 + 0.32, t), ease(t0 + 0.22, t0 + 0.7, t)
    if 0 < u and v < 1:
        p, q = lerp(a, b, v), lerp(a, b, u)
        if np.linalg.norm(q - p) > 0.2:
            for w, c in ((0.055, "#fff3b0"), (0.028, "#fffffa")):
                tube(m, [p, lerp(p, q, 0.5), q], [w, w + 0.25 * (1 - v), w + 0.4], c, k=GLOW, n=9)


def clouds(m, t, k=1.0):
    for i in range(6):
        stamp(m, _cloud, V(-100 + 40 * i + 2 * t, 62 + 9 * (i % 2), 128 - 20 * (i % 3)), rot(0.3 * i), 1.2 * k)


# ---------- the acts ----------
def act_day(m, t):
    m.uniforms.update(storm=0.0, lamps=0.0)
    R = turned_to(SUN, HER + up * 2)
    sun(m, t, SUN, RS, R, "surprised" if OFF + 0.3 < t < 2.4 else "smile", look=(0.2 * sin(t), -0.6))
    hand, d = girl(m, t)
    helper(m, t)
    cars(m, t)
    clouds(m, t)
    post(m, 3)
    pop(m, t, OFF, hand + d * 0.9, 0.5)
    beam(m, t, OFF, hand + d * 0.9, SUN - unit(SUN - hand) * RS)
    glow(m, hand + d, 0.2 * gesture(t, OFF - 0.05, OFF + 0.6))
    veil(m, (1.0, 0.72, 0.25), 0.85 * ease(6.92, 7.1, t))


def act_flight(m, t):
    off = ease(7.62, 7.86, t)
    p = light_at(t)
    hit = ease(11.0, 11.25, t)
    m.uniforms.update(space=1.0, lamps=0.0, power=1 - off, storm=0.75 * hit)
    R = turned_to(SPACE, lerp(SPACE + V(0, -4, -10), light_at(max(t, 8.0)), 0.5))
    sun(m, t, SPACE, S3, R, "surprised" if t < 7.6 else "sleep", cap=ease(7.75, 7.98, t), rays=1 - off)
    if t > 8:
        zzz(m, t, SPACE, S3, R)
    earth(m, E1, 6.0, rot(0.12 * t + 1.0) @ roll(0.3), t=t)
    eyes(m, E1, 6.06, rot(0.35) @ tilt(-0.15), "smile" if t < 11.0 else "shock", t, (0, 0.2), 1.0)
    if 7.7 < t < 11.2:
        rng = np.random.default_rng(3)
        for i in range(70):  # the last of the light: a curtain of sparks
            a, r = rng.uniform(0, 2 * pi), 1.6 + 9.5 * rng.uniform() ** 0.6
            z = p[2] + rng.uniform(-0.6, 1.5) + 0.035 * r * r
            w = min(1.0, (t - 7.7) / 0.5)
            q = V(SPACE[0] + r * w * cos(a), r * w * sin(a), z)
            L = rng.uniform(1.2, 4.2) * w
            tube(m, [q, q + V(0, 0, L)], [0.055, 0.005], ("#ffe36b", "#ffb42e", "#fff6cf")[i % 3], k=GLOW, n=6)
        G = turned_to(p, m.eye)
        s = 0.9 * ease(7.7, 8.1, t)
        m.ball(p, V(s, s, s), GLOW, _hex("#ffcf3a"), n=33, m=21)
        for i in range(10):
            a = 2 * pi * i / 10 + 2 * t
            u = G @ V(cos(a), sin(a), -0.2)
            m.rod(p + u * s * 1.12, p + u * s * 1.45, 0.07 * s, GLOW, _hex("#ffe98a"), n=7)
        eyes(m, p, s * 1.01, G, "smile", t, (-0.3, 0.1), 1.3)
        w = p + G @ V(1.55, -0.55 + 0.1 * sin(5 * t), 0.3)
        k = 0.62 * ease(8.1, 8.5, t)
        if k > 0.02:
            stopwatch(m, t, w, k, G, sat((t - 8.1) / 2.9))
    veil(m, (1.0, 0.72, 0.25), 0.85 * (1 - ease(T1 + 0.02, T1 + 0.24, t)))
    veil_white(m, ease(11.1, 11.32, t))


def act_dark(m, t):
    k = ease(DARK, DARK + 0.35, t)
    light = 0.0
    for i, a in enumerate((12.75, 12.95, 13.15)):  # the lamps flicker and stay on
        light = max(light, gesture(t, a, a + 0.12)) if i < 2 else max(light, ease(a, a + 0.1, t))
    m.uniforms.update(storm=k, lamps=light, power=1 - k)
    R = turned_to(SUN, HER + up * 2)
    sun(m, t, SUN, RS, R, "smile" if t < DARK + 0.1 else "sleep", cap=ease(DARK + 0.2, DARK + 0.5, t), rays=1 - k)
    if k > 0.5:
        zzz(m, t, SUN, RS, R)
    G = turned_to(MOON, HER + up * 2)
    moon(m, MOON, RM, G)
    eyes(m, MOON, RM, G, "smile" if t < DARK + 0.2 else "surprised" if t < 15.9 else "sad", t, (0.9 * gesture(t, 15.5, 17.0), -0.3), 1.1)
    girl(m, t)
    p = helper(m, t)
    cars(m, t)
    clouds(m, t)
    post(m, 3)
    if DARK + 0.3 < t < 14.5:  # his eyes work as a torch
        glow(m, p + V(-0.2, 0.1, 1.0), 0.22 * (1 - ease(13.6, 14.4, t)))
    veil_white(m, 1 - ease(T2 + 0.03, T2 + 0.16, t))
    if t > DARK:
        veil(m, (0.01, 0.01, 0.05), 0.55 * gesture(t, DARK, 13.3))
    if t > 17:  # into the shadow of the Moon
        veil(m, SHADE, ease(17.38, 17.6, t))


def act_sling(m, t):
    m.uniforms.update(space=1.0, lamps=0.0, power=0.0, storm=0.12, frost=0.35 * ease(20.5, 22.6, t))
    e = earth_at(t)
    r = 3.2
    R = turned_to(SPACE, m.eye)
    sun(m, t, SPACE, 5.5, R, "sleep", cap=1.0, rays=0.0)
    zzz(m, t, SPACE, 5.5, R)
    earth(m, e, r, rot(0.5 * t) @ roll(0.3), t=t)
    G = turned_to(e, m.eye)
    eyes(m, e, r * 1.02, G, "surprised" if t < SNAP else "scared", t, (0.5 * sin(3 * t), 0.2), 1.15)
    q = moon2_at(t)
    moon(m, q, 1.3, turned_to(q, m.eye), 49)
    eyes(m, q, 1.3, turned_to(q, m.eye), "sad" if t < 18.1 else "shock", t, (0, 0), 1.1)
    for i in range(72):  # the orbit it used to have
        a = 2 * pi * i / 72
        orb(m, SPACE + V(RO * cos(a), 0, RO * sin(a)), 0.13, "#7fa8ff", n=7, k=GLOW)
    d = unit(e - SPACE)
    if t < SNAP + 0.7:  # the sling
        u = max(0.0, t - SNAP) / 0.7
        a0 = A0 + W0 * (SNAP - T3)
        d0 = V(cos(a0), 0, sin(a0)) if t > SNAP else d
        mid = SPACE + d0 * 15
        if u <= 0:
            pts = [SPACE + d * lerp(5.3, RO - r, x) + up * 0.25 * sin(9 * x + 20 * t) * sin(pi * x) for x in np.linspace(0, 1, 15)]
            tube(m, pts, 0.17, "#ffd98a", n=7)
        else:
            for a, b in ((SPACE + d0 * 5.3, mid), (e - unit(e - mid) * r, mid + (e - SPACE - d0 * RO))):
                pts = [lerp(a, b, x * (1 - 0.7 * u)) + up * (1.6 * u * sin(8 * x + 9 * u) * x) + np.cross(d0, up) * 1.4 * u * cos(8 * x) * x for x in np.linspace(0, 1, 13)]
                tube(m, pts, 0.17 * (1 - 0.8 * u), "#ffd98a", n=7)
            pop(m, t, SNAP, mid, 2.2, 6)
    if t > SNAP + 0.2:  # streaks of speed
        rng = np.random.default_rng(4)
        v = unit(earth_at(t + 0.05) - e)
        F = align(v)
        k = ease(SNAP + 0.2, 20.0, t)
        for i in range(46):
            a, rr = rng.uniform(0, 2 * pi), rng.uniform(4.2, 13)
            s = ((rng.uniform() * 40 - (14 + 10 * k) * (t - SNAP)) % 40) - 20
            q = e + F @ V(rr * cos(a), s, rr * sin(a))
            if np.linalg.norm(q - m.eye) > 3:
                m.rod(q, q + v * (0.6 + 3.0 * k), 0.028, GLOW, _hex("#8fb4fa"), n=5)
    o = earth_at(20.9) + V(-8.5, 1.0, 5.5) * 0 + SATURN  # Saturn sees it go
    s = 2.6
    B = turned_to(o, m.eye)
    m.ball(o, V(s, s, s), 18, _hex("#f0c27a"), n=41, m=25)
    for y, c in ((0.35, "#e0a75c"), (-0.1, "#f7dba0"), (-0.5, "#e0a75c")):
        rr = s * np.sqrt(1 - y * y)
        turnery(m, o + V(0, s * y, 0), [0.98 * rr, 1.015 * rr, 0.98 * rr], [-0.09 * s, 0, 0.09 * s], c, n=41)
    eyes(m, o, s * 1.01, B, "shock", t, (0, 0), 0.95)
    for rr, c in ((1.55, "#d9a766"), (1.8, "#f7e2b4"), (2.05, "#c98f56")):
        turnery(m, o, [rr * s, (rr + 0.2) * s, (rr + 0.2) * s, rr * s, rr * s], [-0.03, -0.03, 0.03, 0.03, -0.03], c, R=roll(0.35) @ tilt(0.25), n=61)
    veil_white(m, ease(22.45, 22.7, t))
    if t < 18:
        veil(m, SHADE, 1 - ease(T3 + 0.03, T3 + 0.25, t))


SATURN = V(-7, 4, 13)


def veil_white(m, a):
    if a > 0:
        veil(m, (1.02, 1.03, 1.05), a)


def _hex(c):
    from engine.characters import _ink

    return _ink(c)


def act_ice(m, t):
    frost = float(np.interp(t, [22.75, 23.3, 24.4, 26.0, 28.2], [0.05, 0.35, 0.65, 0.9, 1.0]))
    under = ease(0.3, -1.2, m.eye[1]) if m.eye[2] > 25 else 0.0
    grown = ease(LAST + 0.15, END + 0.2, t)
    m.uniforms.update(frost=frost, storm=lerp(0.80, 0.22, under), lamps=1.0, power=0.35 * grown)
    if under > 0:
        m.uniforms["murk"] = (0.03, 0.25, 0.40, 0.80 * under)
    if t < 31 or t > 36.5:
        hole(m, ease(26.6, 28.4, t))
        cry = gesture(t, 28.2, 30)
        penguin(m, t, HOLE + V(1.5, 0.12, 4.7), pi + 0.4, cry)
        penguin(m, t + 1.3, HOLE + V(3.1, 0.12, 4.0), pi + 0.7, 0.0, 0.7)
    if 29.6 < t < 37.2:
        below(m, t)
    if t < 28.5 or t > 36.8:
        post(m, 3 if t < 23.15 else 4 if t < 25.35 else 5)
    if t > 36:
        stamp(m, _icicles, V(HIM[0], HIM[1], -8))
    cars(m, t)
    r = RM * 0.9 + 38 * grown ** 1.5
    c = MOON + (HER - MOON) * 0.18 * grown + V(20 + 24 * grown, 10, 0)
    if t > 40:
        G = turned_to(c, HER + up * 2)
        moon(m, c, r, G)
        eyes(m, c, r, G, "sad" if t < 48 else "surprised" if t < LAST + 0.2 else "shock", t, (0.3 * sin(t), -0.5), 1.1)
        o = SUN + V(16, -6, 0)
        R = turned_to(o, HER + up * 2)
        sun(m, t, o, 7.5, R, "sleep", cap=1.0, rays=0.0)
        zzz(m, t, o, 7.5, R)
        hand, d = girl(m, t)
        helper(m, t)
        for t0, goal, seed in ((ON, o, 3), (LAST, c, 5)):
            pop(m, t, t0, hand + d * 0.9, 0.5, seed)
            beam(m, t, t0, hand + d * 0.9, goal - unit(goal - hand) * 8)
            glow(m, hand + d, 0.2 * gesture(t, t0 - 0.05, t0 + 0.6)) if abs(t - t0) < 0.8 else None
    neighbour(m, t)
    if under < 0.5:
        flakes(m, t, ease(23.0, 24.0, t))
    for t0 in (30.02, 37.03):  # through the water
        e = abs(t - t0)
        if e < 0.22:
            veil(m, (0.35, 0.72, 0.88), 0.75 * (1 - e / 0.22))
    if t < 23.2:
        veil_white(m, 1 - ease(T4 + 0.03, T4 + 0.35, t))


ACTS = dict(day=act_day, flight=act_flight, dark=act_dark, sling=act_sling, ice=act_ice)


def animate(m, t):
    reset(m)
    ACTS[m.shot](m, t)


def world(m):
    town(m)


CUES = [
    (0.05, "pass"), (OFF, "click"), (OFF + 0.05, "pass"), (2.6, "step"), (3.6, "click"), (3.95, "click"), (4.3, "click"), (4.9, "pass"), (6.5, "pass"), (7.0, "pass"), (7.72, "thump"), (8.0, "pass"), (8.9, "chime"),
    (9.8, "pass"), (11.1, "pass"), (DARK, "thump"), (DARK + 0.03, "rumble"), (12.75, "click"), (12.95, "click"), (13.15, "click"), (14.3, "pass"), (15.2, "pass"), (17.4, "pass"), (SNAP, "crack"), (SNAP + 0.05, "pass"),
    (19.4, "wind"), (20.9, "pass"), (22.4, "pass"), (23.0, "wind"), (23.15, "click"), (25.35, "click"), (25.4, "crack"), (26.8, "pass"), (27.6, "crack"), (28.3, "crack"), (29.6, "pass"), (30.02, "thump"), (30.9, "rumble"),
    (32.4, "chime"), (34.8, "pass"), (36.4, "pass"), (37.03, "thump"), (37.4, "wind"), (39.25, "click"), (40.7, "thump"), (41.7, "pass"), (ON, "click"), (ON + 0.05, "pass"), (43.4, "wind"), (45.6, "pass"), (48.2, "chime"),
    (50.9, "pass"), (51.1, "thump"), (51.7, "pass"), (52.3, "pass"), (LAST, "click"), (LAST + 0.05, "pass"), (53.3, "rumble"),
]

scene = Scene(length=END, fps=30, shots=[day, flight, dark, sling, ice], world=world, animate=animate, cast=(ZOIA, ZENON), cues=CUES, signs=SIGNS,
              shader=(HERE.parent / "common" / "look.glsl").read_text(encoding="utf-8"))
