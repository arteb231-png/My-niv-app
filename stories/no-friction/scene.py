"""Friction off. Scene time equals narration time (words.json)."""

import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from engine.animation import gesture, mood, walk
from engine.camera import Shot
from engine.characters import SOLID, _ink, _tube, measure
from engine.characters.presets import cake_dad, girl, granny, hero, kozak, teacher, wife
from engine.core import V, ease, eye3, lerp, roll, rot, sat, tilt, up
from engine.environments import bank
from engine.scene import Scene

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import crown, cube, fly, orb, person, placed, plaid, reach, route, snowfall, streaks, tremble
from props import BUS, HUB, SIGNS, SPACE, VALVE, WALL, arrow, board, heap, ice, planet, rim, stamp, valve, world

END = 67.6
PETRO = kozak
OLGA = granny.remix("granny-tea", accessories=[a for a in granny.data["accessories"] if a["type"] != "cane"])
HOME = VALVE + V(-1.42, 0, 0.35)  # where Petro stands to reach the wheel
MID = V(-1.6, 0, 5.3)  # where he gets stuck
OLD = V(-7.6, 0, 5.0)  # granny's armchair
RED, GREEN = 0xE0281E, 0x3FAE4F


# ---------- helpers ----------
def grip(o, yaw, spec, w):
    """A world point in the body's own frame, for its size."""
    return (np.asarray(w, float) - o) @ rot(yaw) / measure(spec).size


def glide(m, t, spec, p, yaw, k=0, face="scared", id=None, stride=0.3, wild=1.0):
    """Sliding without a way to stop: legs frozen mid-step, arms like a windmill."""
    p, size, A = np.asarray(p, float), measure(spec).size, rot(yaw)
    w = 7.5 * t + 1.9 * k
    hands = [V(-0.85, 1.9 + 0.55 * wild * sin(w), 0.25 + 0.45 * wild * cos(w)), V(0.85, 1.9 + 0.55 * wild * sin(w + 2.4), 0.25 + 0.45 * wild * cos(w + 2.4))]
    feet = [(p + size * (A @ V(-0.2, 0.03, stride)), None), (p + size * (A @ V(0.2, 0.03, -stride)), None)]
    return person(m, t, spec, p, yaw, id, hands, feet=feet, bob=-0.05, bank=0.10 * sin(5 * t + k), lean=-0.10 + 0.08 * sin(4 * t + 2 * k), expression=face)


def sack(m, p, k=1.0, R=eye3, s=1.0):
    stamp(m, f"sack{int(round(10 * sat(k)))}", np.asarray(p, float), R, s)


def bun(m, p, t=0.0, k=0.0, s=1.1):
    stamp(m, "bun", np.asarray(p, float), roll(6 * t + k) @ tilt(0.5 + 1.7 * k), s)


def tears(m, t, head, H, spec, amount=1.0):
    """Big drops running down both cheeks."""
    sc = measure(spec).skull
    for d in (-1, 1):
        for i in range(3):
            u = (1.1 * t + i / 3 + 0.17 * d) % 1
            p = head + H @ V((0.085 + 0.05 * u) * d, -0.02 - 0.20 * u, 0.205 - 0.02 * u) * sc
            orb(m, p, 0.085 * amount * sin(pi * min(1, u + 0.15)) + 0.004, "#6fc4f5", n=9)


def spin(t):
    """Angle of the wheel on the two turns."""
    return 5.2 * ease(0.72, 1.45, t) + 5.2 * ease(19.72, 20.5, t) - 7.5 * ease(56.35, 57.05, t)


def at_wheel(m, t, a, face, o=HOME, yaw=0.45, **kw):
    """Both hands on the rim. They follow the wheel and change grip."""
    lap = lambda x, c: c + 0.55 * sin(x * 0.5 + c)
    hands = [grip(o, yaw, PETRO, rim(lap(a, -1.45)) + V(0, 0, 0.1)), grip(o, yaw, PETRO, rim(lap(a, -0.15)) + V(0, 0, 0.1))]
    valve(m, a, shake=kw.pop("shake", 0.0))
    return person(m, t, PETRO, o, yaw, "petro", hands, expression=face, **kw)


def old_lady(m, t, hands, face, load=0, turn=0.0, nod=0.0, lean=0.0, yaw=0.15):
    """Granny in her armchair in the street, an empty basket next to her."""
    stamp(m, "chair", OLD, rot(yaw))
    o = OLD + V(0, 0, 0.12)
    feet = [(o + rot(yaw) @ V(d * 0.2, 0, 0.85), i, rot(yaw)) for i, d in enumerate((-1, 1))]
    out = person(m, t, OLGA, o, yaw, "granny", hands, bob=-0.42, feet=feet, nod=nod, turn=turn, lean=lean, expression=face)
    plaid(m, OLD, rot(yaw))
    b = OLD + V(1.75, 0, 0.75)
    stamp(m, "basket", b, rot(0.3))
    if load:
        heap(m, b, load)
    return out


# ---------- 1 hook ----------
OFF1 = 1.42


def act_hook(m, t):
    s = max(0.0, t - OFF1)
    ice(m, VALVE, 30 * s + 40 * s * s)
    back = 0.55 * ease(2.3, 3.6, t)
    face = mood(t, [(-1, "smug"), (0.6, "determined"), (1.6, "joy"), (2.7, "surprised")])
    at_wheel(m, t, spin(t), face, lean=0.10 * gesture(t, 0.6, 1.6), turn=-0.7 * back, shake=5 * gesture(t, OFF1, OFF1 + 0.5) * sin(50 * t))
    crowd = [(teacher, -1.9, 2.4, 1, 0.95), (girl, 3.4, 3.2, -1, 0.9), (wife, -4.3, 1.5, 1, 1.0), (hero, -3.6, 3.7, 1, 1.0), (cake_dad, 5.2, 0.9, -1, 1.0)]
    for i, (spec, x, z, d, v) in enumerate(crowd):
        if s == 0:
            step = 0.62
            walk(m, t, spec, V(x - d * 0.8, 0, z), d * pi / 2, stride=step, expression="happy")
        else:
            q = x - d * 0.8 + d * OFF1 * 2.3 * 0.62 + d * (1.3 * s + 0.45 * s * s) * v
            glide(m, t, spec, V(q, 0, z), d * (pi / 2 - 0.35) + d * 0.9 * max(0, s - 0.5) * (i % 2), i, ["shock", "joy", "scared", "surprised", "shock"][i])
    for i, (spec, x, z, d, t0) in enumerate([(hero, -4.4, 2.6, 1, 2.6), (cake_dad, -4.6, 3.8, 1, 3.1)]):
        if t > t0:
            glide(m, t, spec, V(x + d * 3.2 * (t - t0), 0, z), d * (pi / 2 - 0.5), i + 5, ["laugh", "shock"][i], id=f"late{i}")
    # The bus comes sideways across the whole square.
    if t > 2.5:
        q = t - 2.5
        stamp(m, "bus", V(10.5 - 7.5 * q, 0, 0.2), rot(-0.25 - 0.4 * q), 0.72)
    if s == 0:
        snowfall(m, t)


# ---------- 2 the heavy sack ----------
def act_haul(m, t):
    snowfall(m, t)
    a, b = V(-4.3, 0, 5), V(-0.1, 0, 5)
    o, yaw, feet, phase, going = route(t, [(4.0, 7.35, a, b, 7, 1.15, 1.15, 1.15)])
    hard = ease(7.4, 7.8, t)
    tug = hard * (0.5 + 0.5 * sin(9 * t))
    s = o + V(-2.35 + 0.05 * tug, 0, -0.1)
    A = rot(yaw)
    size = measure(PETRO).size
    shoulder = o + size * (A @ V(0.28, 1.95 - 0.12 * hard, 0.42 + 0.25 * hard))
    hands = [grip(o, yaw, PETRO, shoulder + A @ V(-0.22, -0.02, 0.05)), grip(o, yaw, PETRO, shoulder)]
    face = mood(t, [(4, "determined"), (6.1, "smile"), (7.45, "rage"), (8.9, "cry")])
    person(m, t, PETRO, o, yaw, "petro", hands, feet=feet, lean=0.26 + 0.24 * hard + 0.05 * tug, bob=0.06 * sin(phase * pi) ** 2 * going - 0.12 * hard,
           bank=0.05 * sin(phase * pi) * going, turn=-0.35, expression=face)
    sack(m, s, 1.0, roll(0.05 * sin(phase * pi) * going - 0.10 * tug))
    neck = s + V(0.35, 1.45, 0.1)
    _tube(m, [neck, lerp(neck, shoulder, 0.5) - up * 0.10 * (1 - hard), shoulder, shoulder + A @ V(-0.2, -0.25, 0.15)], np.full(4, 0.045), SOLID, _ink("#7a4e28"), n=9)
    # It ploughs the snow in front of it.
    grow = 0.55 + 0.45 * ease(4, 7.4, t) + 0.25 * hard
    bank(m, s + V(1.0, -0.03, 0.15), (0.45 * grow, 0.52 * grow, 0.95 * grow))
    if going or hard:
        u = (2.0 * t) % 1
        m.air.powder(s + V(0.9, 0.2, 0.6), u * 0.5, 0.5 * max(going, 0.6 * hard))


# ---------- 3 the valve ----------
def act_found(m, t):
    snowfall(m, t)
    valve(m)
    a = HOME + V(-3.6, 0, 0.5)
    o, yaw, feet, phase, going = route(t, [(9.5, 11.0, a, HOME, 5, 1.0, 1.0, 0.45)])
    s = cos(phase * pi) * going
    see = ease(11.0, 11.35, t)
    read = ease(11.7, 12.05, t)
    left = lerp(V(-0.5, 1.2, 0.2 + 0.3 * s), V(-0.8, 2.2, 0.5), gesture(t, 10.95, 12.0))
    right = lerp(lerp(V(0.5, 1.2, 0.2 - 0.3 * s), V(0.8, 2.2, 0.5), gesture(t, 10.95, 12.0)), V(0.62, 2.55, 0.75), read)
    person(m, t, PETRO, o, yaw, "petro", [left, right], feet=feet, bob=0.07 * sin(phase * pi) ** 2 * going, nod=0.12 * (1 - see) - 0.22 * read, turn=0.28 * see,
           expression=mood(t, [(9, "sad"), (10.95, "surprised"), (12.9, "smug")], blinks=(12.2, 13.3)))
    sack(m, HOME + V(-2.1, 0, -0.5), 1.0, rot(0.2))


# ---------- 4 granny does not like it ----------
def act_warn(m, t):
    snowfall(m, t)
    w = sin(15 * t) * gesture(t, 14.6, 16.6)
    raise_ = ease(14.5, 14.8, t)
    hands = [lerp(V(-0.5, 1.3, 0.6), V(-0.8, 2.45 + 0.2 * w, 0.45), raise_), lerp(V(0.5, 1.3, 0.6), V(0.8, 2.45 - 0.2 * w, 0.45), raise_)]
    talk = max(0.0, sin(17 * t)) * gesture(t, 15.2, 16.4)
    old_lady(m, t, hands, mood(t, [(13, "happy"), (14.4, "angry")]) if talk < 0.2 else {"angry": 0.7, "surprised": 0.5 * talk}, turn=0.5 * ease(14.2, 14.5, t))


# ---------- 5 "it will go by itself" ----------
def act_reply(m, t):
    snowfall(m, t)
    show = gesture(t, 17.9, 19.5)
    valve(m)
    yaw = 0.1
    wheel = grip(HOME, yaw, PETRO, rim(-1.1) + V(0, 0, 0.1))
    left = lerp(V(-0.5, 1.35, 0.5), V(-1.05, 1.55, 0.45), show)
    person(m, t, PETRO, HOME, yaw, "petro", [left, wheel], turn=-0.4 * show, nod=0.05 * sin(6 * t),
           expression=mood(t, [(16, "smug"), (17.4, "joy"), (19.0, "smug")], blinks=(16.9,)))
    sack(m, HOME + V(-2.1, 0, -0.1), 1.0, rot(0.2))


# ---------- 6 off ----------
OFF = 20.08


def act_off(m, t):
    s = max(0.0, t - OFF)
    ice(m, VALVE, 9 * s + 60 * s * s)
    if s == 0:
        snowfall(m, t)
    at_wheel(m, t, spin(t), mood(t, [(19, "determined"), (20.15, "joy")]), lean=0.12 * gesture(t, 19.7, 20.6), shake=6 * gesture(t, OFF, OFF + 0.5) * sin(50 * t))
    if 0 < s < 0.5:
        a = np.random.default_rng(8).random((3, 60))
        d = np.stack((a[0] * 2 - 1, a[1] * 1.6 - 0.5, a[2] * 0.9), 1)
        m.air.emit(HUB + d * 3.4 * s, 0.05 * (1 - 2 * s), 0.95, 0, a[0])


# ---------- 7 whoever walked keeps going ----------
def act_walkers(m, t):
    s = t - 20.6
    ice(m, VALVE, 40)
    for i, (spec, x, z, v, d, face) in enumerate([(girl, -1.5, 5.6, 1.7, 1, "joy"), (wife, 2.3, 3.2, 2.2, -1, "shock"), (hero, -4.9, 4.2, 2.6, 1, "surprised"), (cake_dad, 5.6, 1.6, 2.4, -1, "scared")]):
        glide(m, t, spec, V(x + d * v * s, 0, z), d * (pi / 2 - 0.55) + 0.8 * d * max(0, s - 0.8), i, face)
    streaks(m, t, V(0, 2.2, 3), 7, 16, alpha=0.3)


# ---------- 8 the teacher ----------
def act_teacher(m, t):
    s = t - 22.6
    ice(m, VALVE, 40)
    p = V(-1.2 + 1.35 * s, 0, 2.0 + 2.9 * s)
    glide(m, t, teacher, p, 0.35 - 0.55 * s + 2.4 * max(0, s - 0.75) ** 2, 1, mood(t, [(22, "neutral"), (23.0, "shock")]), "teacher", wild=ease(22.85, 23.15, t))
    for i in range(6):
        q = max(0.0, s - 0.35 - 0.06 * i)
        if q > 0:
            cube(m, p + V(0.5 * sin(2.4 * i) * (0.4 + q), 1.7 + 1.9 * q - 0.8 * q * q + 0.1 * i, -0.2 + 0.7 * cos(2.4 * i) * q), (0.42, 0.56, 0.02), "#fdf8ea", roll(3 * t + i) @ tilt(i + 2 * t))


# ---------- 9 the bus ----------
def act_bus(m, t):
    s = t - 23.8
    v = 12.0
    road = v * s
    cube(m, BUS + V(0, 0.045, 0.2), (120, 0.02, 7.2), "#9fd6f7")
    rng = np.random.default_rng(4)
    for i in range(40):
        x = (rng.uniform(0, 44) - road) % 44 - 22
        cube(m, BUS + V(x, 0.06, rng.uniform(-3, 3.4)), (rng.uniform(0.4, 1.5), 0.01, 0.06), "#f3fbf0", rot(0.4))
    for i in range(9):
        x = ((i * 7.0 - road) % 63) - 31
        stamp(m, "pine", BUS + V(x, 0, -8.5 - 1.2 * (i % 2)), rot(i), 0.85 + 0.12 * (i % 3))
    for i in range(3):
        x = ((i * 21.0 + 9 - road) % 63) - 31
        stamp(m, "house" if i % 2 else "house2", BUS + V(x, 0, -14))
    a = -0.12 * ease(24.3, 25.3, t) - (2 * pi - 0.12) * ease(25.35, 27.6, t) ** 1.0
    R = rot(a) @ roll(0.02 * sin(6 * t))
    o = BUS + V(0.3 * sin(1.3 * t), 0, 0.2)
    stamp(m, "bus", o, R)
    board(m, o + R @ V(-2.2, 4.62, 1.45), (1.7, 0.5, 0.06), "bus", R)
    stop = ease(25.3, 25.45, t)
    if stop > 0:  # brake lights and smoke that change nothing
        for z in (-1.0, 1.1):
            orb(m, o + R @ V(-4.66, 1.5, z), V(0.12, 0.28, 0.28) * (1 + 0.1 * sin(30 * t)), "#ff2010", R)
    for spec, x, z, yaw, face in [(wife, -3.3, -0.5, 1.0, [(23, "happy"), (24.6, "surprised"), (25.5, "shock")]), (hero, 0.35, -0.5, 1.0, [(23, "happy"), (24.6, "surprised"), (25.6, "joy")]),
                                  (cake_dad, 3.0, -0.5, 1.1, [(23, "happy"), (24.5, "determined"), (25.55, "scared")])]:
        f = 1.06
        sway = 0.22 * stop * sin(5 * t + x)
        if spec is cake_dad:
            hands = [V(-0.3 + 0.2 * sin(14 * t) * stop, 1.7, 0.8), V(0.3 + 0.2 * sin(14 * t) * stop, 1.6, 0.8)]
        else:
            up_ = ease(25.45, 25.7, t)
            hands = [lerp(V(-0.35, 1.55, 0.75), V(-0.8, 2.5 + 0.2 * sin(13 * t), 0.4), up_), lerp(V(0.35, 1.55, 0.75), V(0.8, 2.5 - 0.2 * sin(13 * t), 0.4), up_)]
        placed(m, R, o + R @ V(x, f, z), lambda n: person(n, t, spec, (0, 0, 0), yaw, None, hands, bob=-0.65, lean=0.05 - 0.2 * stop * (spec is cake_dad), bank=sway,
               feet=[(rot(yaw) @ V(d * 0.2, 0, 0.75), None) for d in (-1, 1)], expression=mood(t, face)))
    streaks(m, t, BUS + V(0, 3, 3), -20, 18, alpha=0.3)


# ---------- 10 nails ----------
N0, FALL, BANG = 27.35, 28.95, 29.36


def act_nails(m, t):
    ice(m, WALL + V(0, 0, 3), 30)
    W, H = 3.7, 0.95
    corner = [(-1.6, 0.3), (1.6, 0.3), (-1.6, -0.3), (1.6, -0.3)]
    c0 = WALL + V(0, 5.0, 0.12)
    out = [N0 + 0.42 * k for k in (3, 1, 2, 0)]  # the top left one goes last
    swing = 0.52 * ease(28.25, 28.6, t) + 0.10 * sin(16 * (t - 28.3)) * np.exp(-3 * max(0, t - 28.3)) * (t > 28.3)
    pin = c0 + V(corner[0][0], corner[0][1], 0)
    o = WALL + V(0, 0, 1.75)
    bump = gesture(t, BANG - 0.02, BANG + 0.35)
    face = mood(t, [(27, "happy"), (27.8, "surprised"), (28.7, "scared"), (BANG, "shock"), (29.75, "squint")])
    look = ease(27.7, 28.0, t) * (1 - ease(BANG, BANG + 0.1, t))
    h, Hd = person(m, t, cake_dad, o, 0.0, "baker", [V(-0.55, 1.2, 0.35), V(0.55, 1.2, 0.35)] if t < 28.7 else [V(-0.75, 2.3, 0.4), V(0.75, 2.3, 0.4)] if t < BANG else [V(-0.7, 1.4, 0.4), V(0.7, 1.4, 0.4)],
                   bob=-0.32 * bump, nod=-0.35 * look, expression=face)
    c, _, sc = crown(h, Hd, cake_dad)
    top = c + V(0, 0.30, 0.0)
    if t < FALL:
        R = roll(-swing)
        p = pin + R @ (c0 - pin)
    else:
        u = sat((t - FALL) / (BANG - FALL))
        R0, p0 = roll(-0.52), pin + roll(-0.52) @ (c0 - pin)
        w = u * u
        R = roll(-0.52 * (1 - w)) @ tilt(-(pi / 2 - 0.05) * w)
        p = lerp(p0, top + V(0, 0, 0), w)
        if t > BANG:
            s = t - BANG
            R = roll(0.16 * sin(9 * s) * np.exp(-1.6 * s)) @ tilt(-(pi / 2 - 0.05))
    board(m, p, (W, H, 0.14), "shop", R)
    for k, (x, y) in enumerate(corner):
        s = t - out[k]
        a = pin + (R if t < FALL else eye3) @ (c0 + V(x, y, 0.07) - pin)
        if s < 0:
            q, F = a, eye3
        elif s < 0.4:
            q, F = a + V(0, 0, 0.6 * ease(0, 0.4, s)), roll(20 * s)
        else:
            e = s - 0.4
            q, F = V(a[0] + 0.2 * e, max(0.08, a[1] - 7 * e * e), a[2] + 0.6 + 0.9 * min(e, 0.8)), tilt(5 * min(e, 0.8))
        m.rod(q, q + F @ V(0, 0, -0.55), 0.045, 18, 0xAEB4C4, 11)
        m.rod(q, q + F @ V(0, 0, 0.06), 0.14, 18, 0xD6DAE4, 15)
    if t > BANG:
        m.air.powder(top + V(0, 0.1, 0.3), (t - BANG) * 1.2, 0.9)


# ---------- 11 Petro stood still ----------
def crowd_behind(m, t, t0):
    for i, (spec, x, z, v, d) in enumerate([(teacher, -6.5, 1.8, 2.6, 1), (wife, 3.5, 0.9, 2.9, -1), (girl, -9.8, 2.6, 2.9, 1), (cake_dad, 9.5, 1.4, 2.9, -1)]):
        glide(m, t, spec, MID + V(x + d * v * (t - t0), 0, z - 5.3), d * (pi / 2 - 0.4) + 0.5 * (t - t0) * (i % 2), i, ["shock", "scared", "joy", "scared"][i])


def act_stands(m, t):
    ice(m, VALVE, 40)
    valve(m, spin(t))
    crowd_behind(m, t, 29.9)
    sack(m, MID + V(-1.45, 0, -0.35), 1.0, rot(0.2))
    look = sin(2.4 * (t - 30.2)) * ease(30.3, 30.6, t)
    shrug = gesture(t, 31.5, 32.8)
    want = V(0.95, 1.95, 0.45)
    person(m, t, PETRO, MID, 0.25, "petro", [lerp(V(-0.5, 1.2, 0.3), V(-0.95, 1.7, 0.45), shrug), lerp(V(0.5, 1.2, 0.3), want, max(shrug, 0))], turn=0.55 * look,
           expression=mood(t, [(29, "smug"), (30.7, "surprised"), (31.6, "sad")], blinks=(31.3,)))


# ---------- 12 running on the spot ----------
def runner(m, t, spec, o, yaw, id, rate=3.6, reach_=0.62, face="determined", fall=0.0):
    """Legs at full speed, the body stays where it is."""
    A, size = rot(yaw), measure(spec).size
    feet = []
    for i, d in enumerate((-1, 1)):
        a = 2 * pi * rate * t + pi * i
        feet.append((o + size * (A @ V(0.17 * d, 0.03 + 0.34 * max(0.0, cos(a)), reach_ * sin(a))), None, A @ tilt(0.7 * max(0.0, cos(a)) * (1 if sin(a) < 0 else -0.3))))
    w = 2 * pi * rate * t
    hands = [V(-0.5, 1.5 + 0.15 * cos(w), 0.25 - 0.55 * sin(w)), V(0.5, 1.5 - 0.15 * cos(w), 0.25 + 0.55 * sin(w))]
    return person(m, t, spec, o, yaw, id, hands, feet=feet, lean=0.22, bob=0.05 * sin(2 * w), turn=-0.35, expression=face)


def act_run(m, t):
    ice(m, VALVE, 40)
    valve(m, spin(t))
    crowd_behind(m, t, 33.4)
    sack(m, MID + V(-1.7, 0, -0.35), 1.0, rot(0.2))
    o = MID + V(0.06 * sin(3 * t), 0, 0)
    runner(m, t, PETRO, o, 1.15, "petro", face=mood(t, [(32, "determined"), (34.0, "scared"), (34.5, "cry")]))
    k = np.random.default_rng(3).random((3, 30))
    u = (k[0] + 2.2 * t) % 1
    m.air.emit(o + np.stack((-0.5 - 1.3 * u, 0.1 + 0.7 * u - 0.6 * u * u, 0.4 * (k[1] - 0.5)), 1), 0.03 + 0.05 * u, 0.6 * (1 - u), 0, k[2])


# ---------- 13 why? ----------
def act_why(m, t):
    ice(m, VALVE, 40)
    s = gesture(t, 35.35, 36.9)
    o = MID
    sack(m, MID + V(-1.7, 0, -0.35), 1.0, rot(0.2))
    person(m, t, PETRO, o, 0.05, "petro", [V(-0.55 - 0.45 * s, 1.3 + 0.55 * s, 0.5), V(0.55 + 0.45 * s, 1.3 + 0.55 * s, 0.5)], bank=0.05 * sin(3 * t),
           expression=mood(t, [(34, "surprised"), (35.7, "sad")], blinks=(35.55,)))


# ---------- 14 how walking works ----------
FIELD = V(0, 0, 6.5)


def act_push(m, t):
    snowfall(m, t)
    a, b = FIELD + V(-3.2, 0, 0), FIELD + V(2.9, 0, 0)
    o, yaw, feet, phase, going = route(t, [(35.6, 41.6, a, b, 9, 1.35, 1.35, 1.35)])
    s = cos(phase * pi) * going
    size = measure(hero).size
    person(m, t, hero, o, yaw, "boy", [V(-0.45, 1.3, 0.2 + 0.4 * s), V(0.45, 1.3, 0.2 - 0.4 * s)], feet=feet, bob=0.07 * sin(phase * pi) ** 2 * going, lean=0.06, turn=-0.45,
           expression=mood(t, [(35, "happy"), (39.2, "joy")], blinks=(37.6, 40.2)))
    q = o * V(1, 0, 1)
    # Red: the foot pushes the ground back. Green: the ground pushes us forward.
    k1 = ease(37.45, 37.8, t)
    k2 = ease(39.1, 39.45, t)
    pulse = 1 + 0.06 * sin(9 * t)
    arrow(m, q + V(-0.4, 0.25, 0.75), q + V(-1.95 * pulse, 0.25, 0.75), RED, k1, 0.14)
    arrow(m, q + V(0.6, 1.75, 0.45), q + V(1.95 * pulse, 1.75, 0.45), GREEN, k2, 0.14)


def act_slip(m, t):
    ice(m, FIELD, 40)
    drop = ease(42.0, 42.3, t)
    o = FIELD
    face = mood(t, [(40, "surprised"), (41.2, "scared"), (42.05, "shock")])
    if drop == 0:
        runner(m, t, hero, o + V(0.1 * sin(7 * t), 0, 0), 1.35, "boy", rate=2.4 + 0.5 * ease(40.6, 41.6, t), face=face)
        k = ease(40.85, 41.1, t)
        arrow(m, o + V(-0.45, 0.22, 0.75), o + V(-1.9, 0.22, 0.75), RED, k * (0.75 + 0.25 * sin(14 * t)), 0.13)
    else:
        # Down he goes: feet first, and there is nothing to hold on to.
        a = 1.35 * drop
        w = 9 * t
        s = measure(hero).size
        feet = [(s * V(-0.25, 0.25 + 0.15 * sin(w), 0.3), None), (s * V(0.25, 0.25 - 0.15 * sin(w), 0.35), None)]
        placed(m, rot(1.35) @ tilt(-a), o + V(1.5 * drop, 0.42 * drop + 0.7 * sin(pi * drop), 0), lambda n: person(n, t, hero, (0, 0, 0), 0, "boy", [V(-1.0, 2.0, 0.3), V(1.0, 2.0, 0.3)], feet=feet, turn=-0.5 * drop, expression=face))
        if t > 42.25:
            m.air.powder(o + V(-0.6, 0.15, 0.4), (t - 42.25) * 1.0, 0.8)


# ---------- 16 advice ----------
def act_advice(m, t):
    ice(m, OLD + V(3, 0, 0), 40)
    call = gesture(t, 42.95, 45.2)
    talk = abs(sin(9.5 * t)) * call
    hands = [lerp(V(-0.5, 1.3, 0.6), V(-0.44, 1.98, 0.85), ease(42.7, 43.0, t) * (1 - ease(44.75, 45.0, t))), lerp(V(0.5, 1.3, 0.6), V(0.44, 1.98, 0.85), ease(42.7, 43.0, t) * (1 - ease(44.75, 45.0, t)))]
    old_lady(m, t, hands, {"happy": 0.6, "surprised": 0.6 * talk} if t < 44.7 else mood(t, [(44, "happy"), (44.75, "smug")], blinks=(45.15,)), turn=0.45 * (1 - ease(44.75, 45.05, t)), nod=-0.05)


# ---------- 17 one bun left, one kozak right ----------
T1 = 46.62


def thrower(m, t, o, throws, full, face, yaw=-1.0, spread=9.0):
    """Petro looks left and throws; the sack rides behind his back. Returns the head."""
    last = max((x for x in throws if x <= t + 0.18), default=None)
    size = measure(PETRO).size
    s = o + V(1.32, 0, -0.45)
    mouth = s + V(-0.1, 0.55 + 1.25 * full, 0.1)
    rest = grip(o, yaw, PETRO, mouth)
    wind, out = V(0.7, 2.5, -0.25), V(0.25, 2.05, 1.05)
    if last is None:
        nxt = min(throws, default=1e9)
        hand = lerp(rest, wind, ease(nxt - 0.6, nxt - 0.2, t))
        holding = t > nxt - 0.6
    else:
        e = t - last
        hand = lerp(wind, out, ease(-0.18, 0.02, e))
        hand = lerp(hand, rest, ease(0.15, 0.4, e))
        holding = e < 0
    h, H = person(m, t, PETRO, o, yaw, "petro", [V(-0.5, 1.35, 0.35), hand], feet=[(o + size * (rot(yaw) @ V(d * 0.24, 0.02, 0.05 * d)), None) for d in (-1, 1)],
                  lean=0.10 * (0 if last is None else gesture(t, last - 0.15, last + 0.4)), turn=0.25, expression=face)
    if holding:
        bun(m, reach(o, yaw, PETRO, hand + V(0, 0.16, 0.05)))
    sack(m, s, full, rot(0.2))
    for i, x in enumerate(throws):
        q = t - x
        if 0 < q < 1.6:
            bun(m, reach(o, yaw, PETRO, out) + V(-spread * q, 0.12 * q + 1.5 * q - 2.0 * q * q, 0.25 * sin(2.1 * i) * q), q, i)
    return h, H


def glide_x(t):
    """Petro's way from the middle of the square to the wheel."""
    if t < T1:
        return MID[0]
    x = MID[0] + 0.42 * (min(t, 52.9) - T1) * 0.55
    if t > 52.9:
        s = t - 52.9
        L = 3.25  # seconds
        x += (HOME[0] - 0.05 - x) * sat(0.13 * s / L + 0.87 * (s / L) ** 2)
    return x


def act_throw(m, t):
    ice(m, VALVE, 40)
    x = MID[0] + 0.62 * max(0.0, t - T1)
    o = V(x, 0, MID[2])
    thrower(m, t, o, [T1], 1.0, mood(t, [(45, "sad"), (46.0, "determined"), (47.3, "surprised"), (48.1, "joy")]), spread=2.4)
    arrow(m, o + V(-0.55, 3.75, 0), o + V(-1.95, 3.75, 0), RED, ease(46.6, 46.85, t), 0.13)
    arrow(m, o + V(0.35, 3.75, 0), o + V(1.95, 3.75, 0), GREEN, ease(47.55, 47.85, t), 0.13)


# ---------- 18 the rocket ----------
def act_rocket(m, t):
    s = t - 48.9
    planet(m, 0.35 * t)
    a = 0.42 - 0.10 * s
    R = roll(-a) @ rot(0.25)
    p = SPACE + V(-1.6 + 1.5 * s, 7.6 + 2.6 * s, 3.0)
    stamp(m, "rocket", p, R)
    w = 1 + 0.18 * sin(47 * t)
    for k, (r, l, c) in enumerate([(0.40, 1.5, 0), (0.24, 1.0, 1)]):
        m.ball(p + R @ V(0, -2.35 - 0.6 * l * w, 0), V(r, l * w * 0.8, r), 52 if k else 72, 1 if k else 0, R=R, n=21, m=15)
    u = (np.arange(40) / 40 + 1.4 * t) % 1
    j = np.random.default_rng(2).random((2, 40)) - 0.5
    m.air.emit(p + (np.stack((j[0] * (0.4 + 1.4 * u), -3.6 - 3.6 * u, j[1] * (0.4 + 1.4 * u)), 1)) @ R.T, 0.12 + 0.35 * u, 0.55 * (1 - u), 1, u)
    seat = p + R @ V(0, 0.15, 0.62)
    size = measure(PETRO).size * 0.8

    def rider(n):
        feet = [(size * V(-0.75, 0.45, 0.1), None), (size * V(0.75, 0.45, 0.1), None)]
        return person(n, t, PETRO, (0, 0, 0), 0, "petro", [V(-0.95, 2.4 + 0.2 * sin(11 * t), 0.4), V(0.95, 2.4 - 0.2 * sin(11 * t), 0.4)], feet=feet, bob=-0.35, expression=mood(t, [(48, "surprised"), (49.3, "laugh")]))

    placed(m, R, seat - R @ V(0, 0.9, 0), rider)
    m.uniforms.update(space=1.0)


# ---------- 19 the price ----------
def act_cry(m, t):
    ice(m, VALVE, 40)
    o = V(glide_x(t), 0, MID[2])
    yaw = -0.25
    sway = 0.06 * sin(3.5 * t)
    kiss = gesture(t, 51.3, 52.0)
    c = lerp(V(0.0, 1.62, 0.78), V(0.02, 2.12, 0.92), kiss)
    h, H = person(m, t, PETRO, o, yaw, "petro", [c + V(-0.2, -0.02, -0.03), c + V(0.2, -0.02, -0.03)], bank=sway, nod=0.18 - 0.12 * kiss, expression=mood(t, [(50, "sad"), (51.95, "cry")]),
                  feet=[(o + V(d * 0.25, 0.02, 0), None) for d in (-1, 1)])
    bun(m, reach(o, yaw, PETRO, c + V(0, 0.05, 0.10)), 0, 0, 1.35)
    tears(m, t, h, H, PETRO, ease(51.6, 52.2, t))
    sack(m, o + V(1.42, 0, -0.5), 1.0, rot(0.2))


BURST = [53.08, 53.80] + [54.45 + 0.17 * i for i in range(10)]


def act_count(m, t):
    ice(m, VALVE, 40)
    valve(m, spin(t))
    o = V(glide_x(t), 0, MID[2])
    full = 1.0 - 0.1 * ease(53.0, 53.3, t) - 0.2 * ease(53.7, 54.2, t) - 0.7 * sat((t - 54.4) / 1.6)
    h, H = thrower(m, t, o, BURST, full, mood(t, [(52, "cry"), (54.4, "rage"), (55.9, "surprised")]), spread=7.0)
    tears(m, t, h, H, PETRO, 1 - ease(54.3, 54.7, t))


# ---------- 20 on again ----------
ON = 56.62


def act_on(m, t):
    s = max(0.0, t - ON)
    ice(m, VALVE, 40 * max(0.0, 1 - 2.2 * s) ** 2)
    at_wheel(m, t, spin(t), mood(t, [(56, "determined"), (56.95, "joy")]), lean=0.12 * gesture(t, 56.2, 57.2), shake=6 * gesture(t, ON, ON + 0.5) * sin(50 * t))
    sack(m, HOME + V(-1.35, 0, -0.35), 0.0)


# ---------- 21 everybody stops ----------
def act_stop(m, t):
    snowfall(m, t)
    s = t - 57.2
    x = -4.2 * (1 - ease(0.0, 0.32, s))
    hit = gesture(t, 57.48, 58.2)
    c = V(0.35, 0, 4.4)
    bank(m, c + V(0.35, 0, 0), (2.0, 1.15 - 0.12 * hit, 1.3))
    j = 0.12 * hit * sin(40 * t)
    fly(m, t, teacher, c + V(x * 1.3 - 0.75, 1.35, 0.6), 2.55, 0.5, "shock", "teacher", flail=0.35 + 0.5 * hit)
    fly(m, t, cake_dad, c + V(x * 1.5 + 0.95, 1.5, 0.2), 2.75, -0.4, "shock", flail=0.35 + 0.5 * hit, k=2)
    o = c + V(x + 0.25, 1.12 + 0.15 * hit, 0.2)
    person(m, t, girl, o, 0.05, "girl", [V(-0.85, 2.5 + 0.2 * sin(13 * t), 0.3), V(0.85, 2.5 - 0.2 * sin(13 * t), 0.3)], bob=-0.5, feet=[(o + V(d * 0.28, -0.1, 0.75), None) for d in (-1, 1)], expression=mood(t, [(57, "shock"), (57.75, "laugh")]))
    p = c + V(x * 1.2 - 1.95, 0, 1.3)
    person(m, t, wife, p, 0.35, "wife", [V(-0.4, 2.5, 0.35), V(0.4, 2.5, 0.35)], bob=-0.55, bank=j, feet=[(p + rot(0.35) @ V(d * 0.25, 0.02, 0.75), None) for d in (-1, 1)], expression=mood(t, [(57, "shock"), (57.9, "squint")]))
    if s > 0.28:
        m.air.powder(c + V(0, 0.9, 0.6), (s - 0.28) * 1.6, 1.3)


# ---------- 22 empty ----------
def act_empty(m, t):
    snowfall(m, t)
    valve(m, spin(t))
    o = HOME + V(-0.4, 0, 0.3)
    shake = gesture(t, 58.6, 59.6)
    c = V(0.0, 1.78 + 0.10 * shake * sin(22 * t), 0.95)
    h, H = person(m, t, PETRO, o, -0.1, "petro", [c + V(-0.42, 0, -0.05), c + V(0.42, 0, -0.05)], nod=0.12, expression=mood(t, [(58, "surprised"), (59.1, "cry")]))
    p = reach(o, -0.1, PETRO, c)
    R = rot(-0.1) @ roll(pi + 0.06 * shake * sin(22 * t))
    stamp(m, "limp", p + V(0, 0.10, 0), R, 1.0)
    q = t - 59.0  # one last crumb
    if q > 0:
        orb(m, V(p[0], max(0.05, p[1] - 1.0 - 4.5 * q * q), p[2] + 0.1), 0.06, "#f0b35c", n=9)


# ---------- 23 the clever granny ----------
def act_basket(m, t):
    snowfall(m, t)
    chew = abs(sin(8.5 * t)) * gesture(t, 60.4, 63.6)
    talk = max(0.0, sin(17 * t)) * gesture(t, 63.8, 65.95)
    bite = max(gesture(t, 61.7, 62.7), 0)
    give = ease(66.0, 66.4, t)
    left = lerp(V(-0.32, 1.55, 0.85), V(-0.06, 2.12, 0.88), bite)
    right = lerp(V(0.55, 1.35, 0.6), V(1.05, 2.0, 0.72), give)
    face = {"happy": 0.35, "smile": 0.4, "surprised": 0.35 * chew} if t < 63.7 else {"smug": 0.8, "surprised": 0.5 * talk} if t < 65.95 else mood(t, [(65, "smug"), (66.2, "joy")])
    old_lady(m, t, [left, right], face, 60, turn=0.55 * ease(63.6, 63.95, t), nod=0.05 - 0.05 * bite)
    g = OLD + V(0, 0, 0.12)
    bun(m, reach(g, 0.15, OLGA, left + V(0.0, 0.10, 0.12)), 0, 0, 1.0)
    # Petro arrives with his empty sack.
    a, b = OLD + V(6.4, 0, 0.5), OLD + V(3.15, 0, 0.3)
    o, yaw, feet, phase, going = route(t, [(62.2, 63.75, a, b, 5, -1.3, -1.3, -0.55)])
    s = cos(phase * pi) * going
    if give:
        bun(m, reach(g, 0.15, OLGA, right + V(0.02, 0.16, 0.05)), 0, 0, 1.15)
    plead = ease(66.25, 66.6, t)
    hands = [lerp(V(-0.45, 1.2, 0.25 + 0.3 * s), V(-0.35, 1.9, 0.8), plead), lerp(V(0.5, 1.2, 0.2 - 0.3 * s), V(0.35, 1.9, 0.8), plead)]
    person(m, t, PETRO, o, yaw, "petro", hands, feet=feet, bob=0.07 * sin(phase * pi) ** 2 * going, turn=-0.25,
           expression=mood(t, [(62, "sad"), (63.9, "surprised"), (64.9, "shock"), (66.35, "joy")], blinks=(64.5,)))
    if plead == 0:
        sack(m, reach(o, yaw, PETRO, hands[1]) + V(0.1, -0.85, 0.05), 0.0, roll(0.1 * s), 1.0)


# ---------- the shots ----------
def at(o, *a):
    return tuple(o + V(*a))


F, B, L, G = FIELD, BUS, WALL, SPACE
SQUARE = ((0, 0, 4), 15)
LEFT = ((-5, 0, 4), 15)
SHOTS = [
    Shot("hook", 0, [(-0.6, (1.45, 2.4, 16.6), (1.4, 1.9, 4), 40), (1.3, (1.45, 2.4, 16.0), (1.4, 1.9, 4), 40), (2.6, (1.15, 2.7, 17.2), (1.1, 1.85, 4), 41), (4.6, (0.9, 2.9, 18.2), (0.9, 1.85, 4), 41)], light="noon", shadow=SQUARE, sd=0.36, fast=((1.42, 4.2),)),
    Shot("haul", 4.2, [(3.8, (-5.3, 2.3, 18.8), (-5.3, 1.5, 5), 38), (7.3, (-1.2, 2.2, 18.2), (-1.2, 1.5, 5), 38), (10.1, (-1.0, 1.9, 16.8), (-1.0, 1.45, 5), 38)], light="dawn", shadow=LEFT, sd=0.36),
    Shot("found", 9.7, [(9.3, (0.0, 2.3, 17.0), (0.2, 1.9, 5), 38), (11.1, (1.4, 2.3, 16.2), (1.5, 2.05, 5), 38), (12.1, (1.7, 2.3, 14.8), (1.75, 2.35, 5), 38), (14.1, (1.75, 2.3, 14.0), (1.8, 2.45, 5), 38)], light="dawn", shadow=SQUARE, sd=0.36),
    Shot("warn", 13.7, [(13.3, at(OLD, 0.95, 2.2, 12.2), at(OLD, 0.75, 1.25, 0), 40), (16.8, at(OLD, 0.9, 2.1, 11.2), at(OLD, 0.7, 1.35, 0), 40)], light="dawn", shadow=((-7, 0, 4), 15), sd=0.36),
    Shot("reply", 16.4, [(16.0, (1.0, 2.4, 17.4), (1.05, 1.75, 5), 40), (20.0, (1.0, 2.3, 16.4), (1.0, 1.75, 5), 40)], light="dawn", shadow=SQUARE, sd=0.36),
    Shot("off", 19.6, [(19.2, (2.0, 2.2, 12.4), (1.95, 1.85, 5), 40), (20.1, (2.0, 2.2, 11.8), (1.95, 1.85, 5), 40), (21.0, (1.8, 3.2, 14.6), (1.75, 1.7, 5), 41)], light="dawn", shadow=SQUARE, sd=0.24),
    Shot("walkers", 20.6, [(20.2, (0.1, 2.3, 15.0), (0.1, 1.75, 4), 41), (23.0, (0.3, 2.2, 14.2), (0.3, 1.75, 4), 41)], light="noon", shadow=SQUARE, sd=0.36, fast=((20.6, 22.6),)),
    Shot("teacher", 22.6, [(22.2, (0.1, 2.3, 14.2), (-0.5, 1.9, 3), 40), (24.2, (0.2, 2.4, 14.8), (0.3, 1.95, 4), 40)], light="noon", shadow=SQUARE, sd=0.36, fast=((22.9, 23.8),)),
    Shot("bus", 23.8, [(23.4, at(B, 0.6, 3.6, 19.0), at(B, 0.6, 2.7, 0), 40), (25.2, at(B, 0.8, 3.8, 20.0), at(B, 0.8, 2.7, 0), 41), (27.7, at(B, 0, 5.4, 22.5), at(B, 0, 2.4, 0), 42)], light="noon", shadow=((1200, 0, 0), 15), sd=0.36, fast=((23.8, 27.25),)),
    Shot("nails", 27.25, [(26.9, at(L, 0, 2.7, 13.6), at(L, 0, 2.9, 0), 41), (28.6, at(L, 0, 2.5, 13.4), at(L, 0, 2.6, 0), 41), (29.3, at(L, 0, 2.4, 12.8), at(L, 0, 1.9, 0), 41), (30.4, at(L, 0, 2.4, 11.6), at(L, 0, 1.8, 0), 41)], light="noon", shadow=((2400, 0, 0), 12), sd=0.24, fast=((28.95, 29.45),)),
    Shot("stands", 30.0, [(29.6, at(MID, 0.1, 2.4, 10.9), at(MID, -0.1, 1.9, 0), 40), (31.2, at(MID, 0.3, 2.4, 11.2), at(MID, 0.2, 1.9, 0), 40), (32.2, at(MID, 1.7, 2.6, 16.4), at(MID, 1.7, 1.8, 0), 40), (33.1, at(MID, 1.8, 2.6, 16.6), at(MID, 1.8, 1.8, 0), 40)], light="noon", shadow=LEFT, sd=0.36),
    Shot("run", 32.7, [(32.3, at(MID, 0.2, 1.8, 11.8), at(MID, 0.0, 1.6, 0), 40), (35.5, at(MID, 0.3, 1.7, 10.8), at(MID, 0.05, 1.6, 0), 40)], light="noon", shadow=LEFT, sd=0.36, fast=((32.7, 35.1),)),
    Shot("why", 35.1, [(34.7, at(MID, -0.1, 2.4, 8.4), at(MID, -0.1, 2.0, 0), 40), (36.8, at(MID, -0.1, 2.4, 7.8), at(MID, -0.1, 2.05, 0), 40)], light="noon", shadow=LEFT, sd=0.36),
    Shot("push", 36.35, [(35.95, at(F, -2.45, 1.9, 13.6), at(F, -2.3, 1.05, 0), 38), (41.0, at(F, 2.2, 1.8, 13.4), at(F, 2.3, 1.05, 0), 38)], light="noon", shadow=((0, 0, 6), 13), sd=0.36),
    Shot("slip", 40.6, [(40.2, at(F, 0.0, 1.9, 13.0), at(F, 0.0, 1.05, 0), 38), (43.3, at(F, 0.0, 1.8, 12.2), at(F, 0.0, 1.0, 0), 38)], light="noon", shadow=((0, 0, 6), 13), sd=0.36, fast=((40.6, 42.4),)),
    Shot("advice", 42.8, [(42.4, at(OLD, 0.9, 2.2, 12.0), at(OLD, 0.75, 1.3, 0), 40), (45.9, at(OLD, 0.85, 2.1, 10.8), at(OLD, 0.7, 1.4, 0), 40)], light="noon", shadow=((-7, 0, 4), 15), sd=0.36),
    Shot("throw", 45.5, [(45.1, at(MID, 0.3, 2.6, 13.2), at(MID, 0.25, 2.0, 0), 41), (49.3, at(MID, 0.55, 2.6, 13.2), at(MID, 0.5, 2.05, 0), 41)], light="noon", shadow=LEFT, sd=0.36),
    Shot("rocket", 48.9, [(48.5, at(G, -0.2, 8.0, 19.0), at(G, -0.2, 7.8, 0), 42), (51.1, at(G, 0.5, 12.0, 19.0), at(G, 0.5, 11.9, 0), 42)], light="noon", shadow=((2000, 708, 0), 14), sd=0.36, fast=((48.9, 50.8),)),
    Shot("cry", 50.75, [(50.35, (-0.35, 2.4, 13.4), (-0.45, 1.95, 5.3), 38), (53.3, (-0.15, 2.4, 12.2), (-0.25, 2.05, 5.3), 38)], light="noon", shadow=LEFT, sd=0.36),
    Shot("count", 52.9, [(52.5, (-0.5, 2.4, 17.0), (-0.6, 1.85, 5.3), 40), (54.4, (-0.3, 2.4, 17.0), (-0.3, 1.85, 5.3), 40), (56.6, (1.2, 2.4, 16.4), (1.2, 1.9, 5.3), 40)], light="noon", shadow=((-1, 0, 4), 15), sd=0.36, fast=((54.3, 56.2),)),
    Shot("on", 56.15, [(55.75, (1.9, 2.2, 12.6), (1.7, 1.85, 5), 41), (57.6, (1.8, 2.8, 14.2), (1.6, 1.75, 5), 41)], light="noon", shadow=SQUARE, sd=0.36),
    Shot("stop", 57.2, [(56.8, (-0.3, 2.3, 14.8), (-0.3, 1.8, 4), 40), (58.8, (-0.3, 2.3, 14.0), (-0.3, 1.8, 4), 40)], light="noon", shadow=SQUARE, sd=0.36, fast=((57.2, 57.6),)),
    Shot("empty", 58.35, [(57.95, (0.95, 2.4, 14.6), (0.95, 1.8, 5), 39), (60.3, (0.9, 2.4, 13.4), (0.9, 1.85, 5), 39)], light="noon", shadow=SQUARE, sd=0.36),
    Shot("basket", 59.85, [(59.45, at(OLD, 1.0, 2.2, 10.2), at(OLD, 0.9, 1.3, 0), 40), (62.2, at(OLD, 1.1, 2.2, 10.8), at(OLD, 0.95, 1.3, 0), 40), (63.8, at(OLD, 1.6, 2.3, 12.8), at(OLD, 1.5, 1.4, 0), 40), (68.0, at(OLD, 1.6, 2.2, 12.0), at(OLD, 1.52, 1.45, 0), 40)], light="dawn", shadow=((-6, 0, 4), 15), sd=0.36),
]
ACTS = dict(hook=act_hook, haul=act_haul, found=act_found, warn=act_warn, reply=act_reply, off=act_off, walkers=act_walkers, teacher=act_teacher, bus=act_bus, nails=act_nails, stands=act_stands, run=act_run,
            why=act_why, push=act_push, slip=act_slip, advice=act_advice, throw=act_throw, rocket=act_rocket, cry=act_cry, count=act_count, on=act_on, stop=act_stop, empty=act_empty, basket=act_basket)


def animate(m, t):
    m.uniforms.update(space=0.0)
    ACTS[m.shot](m, t)


CUES = (
    [(OFF1, "crack"), (OFF1 + 0.05, "chime"), (1.7, "ski"), (2.6, "pass"), (3.1, "ski"), (3.5, "pass"), (7.5, "thump"), (8.4, "thump"), (11.05, "chime"), (12.9, "chime"), (17.4, "chime"),
     (OFF, "crack"), (OFF + 0.05, "chime"), (OFF + 0.1, "wind"), (20.9, "ski"), (21.7, "ski"), (22.7, "ski"), (23.2, "pass"), (24.0, "ski"), (25.4, "rumble"), (25.7, "pass"), (26.5, "pass"),
     (28.3, "crack"), (FALL, "pass"), (BANG, "thump"), (BANG + 0.02, "crack"), (30.6, "ski"), (31.4, "ski"), (35.7, "chime"), (37.5, "chime"), (39.15, "chime"), (42.0, "pass"), (42.28, "thump"),
     (T1, "pass"), (47.0, "ski"), (47.6, "chime"), (48.95, "rumble"), (49.2, "wind"), (53.08, "pass"), (53.80, "pass"), (56.0, "thump"), (ON, "crack"), (ON + 0.05, "chime"),
     (57.45, "thump"), (57.5, "crack"), (59.35, "tick"), (60.0, "chime"), (66.1, "chime")]
    + [(0.75 + 0.1 * i, "click") for i in range(7)] + [(19.75 + 0.09 * i, "click") for i in range(4)] + [(56.4 + 0.09 * i, "click") for i in range(5)]
    + [(N0 + 0.42 * i, "click") for i in range(4)] + [(4.5 + 0.48 * i, "step") for i in range(6)] + [(9.8 + 0.27 * i, "step") for i in range(4)]
    + [(32.8 + 0.139 * i, "step") for i in range(16)] + [(36.5 + 0.62 * i, "step") for i in range(6)] + [(40.7 + 0.19 * i, "step") for i in range(7)]
    + [(x, "pass") for x in BURST[2::2]] + [(62.4 + 0.27 * i, "step") for i in range(5)]
)
scene = Scene(length=END, shots=SHOTS, world=world, animate=animate, cast=(hero, OLGA, PETRO, teacher), signs=SIGNS, cues=sorted(CUES), hush=((19.6, 20.05), (BANG, 30.0), (56.1, 56.6)))
