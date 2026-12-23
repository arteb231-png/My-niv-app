"""The brake of the planet. Scene time equals narration time (words.json)."""

import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from engine.animation import gesture, mood
from engine.camera import Shot
from engine.characters import measure, pose
from engine.characters.presets import cake_dad, girl, granny, hero, kozak, teacher, wife
from engine.core import V, ease, eye3, lerp, roll, rot, sat, tilt, up
from engine.environments import bank
from engine.scene import Scene

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import cube, orb, placed, pivot, route, snowfall
from props import (BUS, LEVER, POLE, ROOM, RP, SEA, SIGNS, SPACE, board, door, knob, lever, on_planet, planet, sea, stamp, world)

END = 57.4
PETRO = kozak
OLGA = granny.remix("granny-tea", accessories=[a for a in granny.data["accessories"] if a["type"] != "cane"])
LASS = girl.remix("girl-bare", accessories=[])
BARE = hero.remix("hero-bare", accessories=[])  # his cap has already flown off


# ---------- helpers ----------
def person(m, t, spec, p, yaw=0.0, id=None, hands=None, **kw):
    """pose() with hands given in the body's own frame, for its size."""
    p = np.asarray(p, float)
    size, A = measure(spec).size, rot(yaw)
    if hands is not None:
        hands = [None if h is None else p + size * (A @ np.asarray(h, float)) for h in hands]
    return pose(m, t, spec, p, yaw, hands=hands, id=id or spec.name, **kw)


def reach(o, yaw, spec, h):
    return np.asarray(o, float) + measure(spec).size * (rot(yaw) @ np.asarray(h, float))


def fly(m, t, spec, p, a=1.35, yaw=0.5, face="shock", id=None, flail=1.0, hands=None, turn=0.0, k=0):
    """Hurled to the right, head first. p is the middle of the body."""
    size = measure(spec).size
    w = 11 * t + 2.1 * k
    feet = [(size * V(-0.2, 0.12 + 0.16 * flail * sin(w), -0.25 + 0.45 * flail * sin(w)), None),
            (size * V(0.2, 0.12 - 0.16 * flail * sin(w), -0.25 - 0.45 * flail * sin(w)), None)]
    if hands is None:
        hands = [V(-0.95, 2.35 + 0.35 * flail * sin(1.2 * w), 0.35 + 0.25 * flail * cos(w)),
                 V(0.95, 2.35 + 0.35 * flail * cos(1.2 * w), 0.35 - 0.25 * flail * sin(w))]
    R = roll(-a) @ rot(yaw)

    def draw(n):
        return person(n, t, spec, (0, 0, 0), 0.0, id, hands, feet=feet, expression=face, turn=turn)

    return placed(m, R, np.asarray(p, float) - R @ V(0, 1.75 * size, 0), draw)


def streaks(m, t, centre, speed=26.0, n=60, span=(16, 8, 9), seed=4, alpha=0.5):
    """Wind lines rushing to the right."""
    a = np.random.default_rng(seed).random((4, n))
    x = (a[0] * span[0] + t * speed) % span[0] - span[0] / 2
    p = np.stack((x, (a[1] - 0.5) * span[1], (a[2] - 0.5) * span[2]), 1) + centre
    if alpha < 0.03:
        return
    edge = np.minimum(1, 4 * (0.5 - abs(p[:, 0] - centre[0]) / span[0]))
    for q, w, e in zip(p[::2], a[3], edge[::2]):
        m.ball(q, V((0.35 + 0.75 * w) * max(e, 0.02), 0.022 * alpha * 2, 0.022 * alpha * 2), 42, n=7, m=5)


def tumble(m, name, p, t, k=0.0, s=1.0):
    stamp(m, name, np.asarray(p, float), roll(-5 * t - k) @ tilt(0.6 + 1.7 * k), s)


def crown(head, H, spec, lift=0.0):
    sc = measure(spec).skull / 2.5
    return head + H @ V(0, 0.27 * sc + lift, -0.02), H, sc


def tremble(t, a, b, k=0.05):
    return k * gesture(t, a, b) * sin(61 * t)


# ---------- 1 hook: he pulls, everybody goes ----------
PULL0 = 1.0


def act_hook(m, t):
    u = ease(0.78, PULL0 + 0.06, t)
    J = PULL0 + 0.1  # the planet stands still
    s = max(0.0, t - J)
    lever(m, u, shake=8 * gesture(t, J, J + 0.5) * sin(50 * t))
    K = knob(u) + V(0, 0, 0.12)
    home = LEVER + V(-1.42, 0, -0.35)
    out = ease(0.0, 0.42, s)
    if out == 0:
        size = measure(PETRO).size
        hand = (K - home) @ rot(0.35) / size
        person(m, t, PETRO, home, 0.35, "petro", [V(-0.45, 1.25, 0.35), hand], bank=-0.12 * (1 - u), lean=0.12 * u, turn=-0.1,
               expression=mood(t, [(-1, "smug"), (0.75, "determined"), (1.05, "surprised")]))
    else:
        # Like a flag in the wind: the hands hold on, the rest wants to go east.
        a = lerp(0.25, 1.62, out) + 0.12 * sin(23 * t) * out
        R = roll(a) @ rot(-0.45 * out)
        grip = V(0.05, lerp(1.9, 3.05, out), 0.5)
        size = measure(PETRO).size
        w = 25 * t
        feet = [(size * V(-0.2, 0.05 + 0.12 * sin(w), 0.3 * sin(w)), None), (size * V(0.2, 0.05 - 0.12 * sin(w), -0.3 * sin(w)), None)]
        placed(m, R, K - R @ (size * grip), lambda n: person(n, t, PETRO, (0, 0, 0), 0, "petro", [grip - V(0.16, 0, 0), grip + V(0.16, 0, 0)], feet=feet, expression="shock"))
    crowd = [(teacher, V(-2.0, 0, 2.2), 0.4), (girl, V(1.7, 0, 3.3), -0.4), (wife, V(2.6, 0, 1.7), -0.5), (cake_dad, V(-0.2, 0, 1.6), 0.0)]
    for i, (spec, p, yaw) in enumerate(crowd):
        q = max(0.0, s - 0.03 * i)
        if q == 0:
            person(m, t, spec, p, yaw, hands=[V(-0.5, 1.2, 0.3), V(0.5, 1.2, 0.3)], expression=mood(t, [(-1, "happy"), (0.8, "surprised")]))
        else:
            x = 9.5 * q + 5 * q * q
            fly(m, t, spec, p + V(x, measure(spec).size * 1.7 + 0.8 * sin(min(q, 1) * 2) + 0.15 * i, 0), 1.35 * ease(0, 0.25, q), yaw, k=i)
    for i in range(9):
        q = max(0.0, s - 0.02 * i)
        p = V(-2.6 + 0.5 * i, 1.0 + 0.1 * (i % 3), 0.75) if q == 0 else V(-2.6 + 0.5 * i + 13 * q, 1.0 + 0.1 * (i % 3) + 1.6 * q + 0.2 * i * q, 0.75 + 0.5 * i * q)
        tumble(m, "bun", p, q, i)
    cube(m, V(-0.6, 0.42, 0.7), (5.0, 0.84, 0.7), "#8a5130")
    if s > 0:
        streaks(m, t, V(0, 2.5, 5), alpha=0.55 * ease(0, 0.2, s))
        m.air.powder(V(0, 0.2, 5), s * 0.9, 3.0)
    else:
        snowfall(m, t)


# ---------- 2 sky: a flock of citizens ----------
def act_sky(m, t):
    s = t - 2.3
    o = V(-17 + 8.5 * s, 4.1, 2)
    swarm = [(teacher, V(-0.5, 2.0, -1.2), 0.5), (girl, V(1.3, 0.5, 0.6), 0.3), (cake_dad, V(-1.7, -0.3, 0.2), 0.4), (wife, V(1.6, 3.2, -2.0), 0.6), (BARE, V(-1.0, -2.0, 0.8), 0.3)]
    for i, (spec, p, yaw) in enumerate(swarm):
        bob = V(0.35 * sin(1.7 * t + i), 0.3 * sin(2.3 * t + 2 * i), 0)
        fly(m, t, spec, o + p + bob, 1.35 + 0.18 * sin(2 * t + i), yaw, ["shock", "joy", "scared", "shock", "surprised"][i], k=i)
    # Petro passes right in front of the camera.
    x = lerp(-6.5, 7.5, sat((t - 3.55) / 1.45))
    fly(m, t, PETRO, o + V(x, 0.3 + 0.4 * sin(2 * t), 3.2), 1.25, 0.55, "scared", "petro", k=7)
    for i in range(12):
        p = V(((i * 1.7 + 1.5 * t) % 9) - 4.5, 3.6 * sin(i * 2.1) + 0.3 * sin(3 * t + i), -2 + 3.5 * ((i * 0.618) % 1))
        tumble(m, ["bun", "bun", "hat", "bun", "cap", "fur"][i % 6], o + p, 0.6 * t, i, 1.0)
    streaks(m, t, o, 30)


# ---------- north pole ----------
SEAT = POLE + V(-0.05, 0, 1.1)
HINGE = POLE + V(-1.35, 0, -2.7)
DRIFT = POLE + V(1.62, 0, -0.35)


def plaid(m, o, R):
    """A blanket over the knees."""
    a = np.linspace(-0.62, 0.62, 12)
    side = np.array([(0.35, 1.02), (0.62, 1.12), (0.9, 1.1), (1.12, 0.98), (1.22, 0.72), (1.25, 0.4)])
    for i, (x0, x1) in enumerate(zip(a[:-1], a[1:])):
        x = np.array([x0, x1])[:, None]
        drop = 0.10 * (2 * abs(x) / 1.24) ** 3
        q = np.stack((np.broadcast_to(x, (2, 6)), side[None, :, 1] - drop, np.broadcast_to(side[None, :, 0], (2, 6))), 2)
        for d in (0, 0.05):
            r = (q - V(0, d, d)) @ R.T + o
            m.add(r if d else r[::-1], 18, [0x2F62C4, 0x3D74D8, 0xF0B35C][0 if i % 4 < 2 else 1 if i % 4 == 2 else 2], closed=False)


def tea(m, t, sip=0.0, look=0.0, face="happy", catch=0.0, turn=0.0):
    """Granny in her armchair with a cup. Nothing can upset her."""
    stamp(m, "chair", SEAT, rot(0.12))
    size = measure(OLGA).size
    cup = lerp(V(-0.36, 1.55, 0.85), V(-0.12, 2.02, 0.78), sip)
    free = lerp(V(0.62, 1.25, 0.62), V(0.98, 1.9, 0.75), catch)
    o = SEAT + V(0, 0.0, 0.12)
    feet = [(o + rot(0.12) @ V(-0.2, 0.0, 0.85), 0, rot(0.12)), (o + rot(0.12) @ V(0.2, 0.0, 0.85), 1, rot(0.12))]
    h, H = person(m, t, OLGA, o, 0.12, "granny", [cup, free], bob=-0.42, feet=feet, nod=0.06 - 0.1 * sip, turn=turn, expression=face)
    c = o + size * (rot(0.12) @ (cup + V(0.02, 0.02, 0.12)))
    plaid(m, SEAT, rot(0.12))
    stamp(m, "cup", c, rot(0.4) @ tilt(-0.35 * sip), 1.0)
    u = (np.arange(24) / 24 + 0.45 * t) % 1
    m.air.emit(c + np.stack((0.06 * np.sin(7 * u + 2 * t), 0.25 + 0.9 * u, 0.03 * np.cos(9 * u)), 1), 0.04 + 0.11 * u, 0.24 * np.sin(pi * u), 2, u)
    s = SEAT + V(-1.42, 0, 0.1)
    m.shape(s, [0.01, 0.62, 0.66, 0.66, 0.01], [0.92, 0.92, 0.96, 1.0, 1.0], 18, 0xF6EFE2, n=41)
    m.rod(s, s + up * 0.92, 0.09, 18, 0x8A5130)
    stamp(m, "samovar", s + up * 1.0, rot(0.4), 0.72)
    return reach(o, 0.12, OLGA, free), h, H


def drift(m):
    bank(m, DRIFT, (1.25, 0.95, 0.95))
    bank(m, DRIFT + V(0.9, 0, 0.35), (0.9, 0.5, 0.7))


def act_calm(m, t):
    snowfall(m, t)
    door(m, HINGE, 0.35, 0.0)
    drift(m)
    tea(m, t, gesture(t, 5.55, 6.9), face=mood(t, [(5, "happy"), (6.5, "smile")], blinks=(5.4,)))


# ---------- 3 sleepy ----------
def act_sleepy(m, t):
    c = ROOM + V(0, 0, 0.5)
    # A whole day flies past the window in a second and a half.
    d = sat((t - 7.9) / 1.35)
    light = max(0.0, sin(pi * d)) if t < 9.25 else 0.0
    night, day = np.array([0x25, 0x2F, 0x66]), np.array([0x8F, 0xD0, 0xF6])
    r, g, b = (night + (day - night) * light).astype(int)
    m.box(ROOM + V(0.1, 4.1, -2.75), V(3.4, 2.6, 0.1), 18, float(int(r) << 16 | int(g) << 8 | int(b)))
    if 0 < d < 1:
        orb(m, ROOM + V(lerp(-1.7, 1.9, d), 3.1 + 1.75 * sin(pi * d), -2.62), (0.36, 0.36, 0.05), "#ffd34d")
    else:
        orb(m, ROOM + V(0.85, 4.75, -2.62), (0.27, 0.27, 0.05), "#f4ecc8")
        orb(m, ROOM + V(0.98, 4.83, -2.58), (0.23, 0.23, 0.05), f"#{int(r):02x}{int(g):02x}{int(b):02x}")
    stamp(m, "bed", c)
    # Nightstand and alarm clock.
    n = ROOM + V(1.75, 0, 2.35)
    cube(m, n + V(0, 0.55, 0), (0.95, 1.1, 0.85), "#8a5130")
    cube(m, n + V(0, 0.6, 0.44), (0.72, 0.42, 0.04), "#a5673a")
    ring = gesture(t, 9.2, 10.3)
    stamp(m, "clock", n + V(0.05 * ring * sin(70 * t), 1.62 + 0.16 * abs(sin(24 * t)) * ring, 0), rot(-0.3) @ roll(0.22 * ring * sin(55 * t)))
    wake = ease(9.26, 9.55, t)
    droop = 0.62 + 0.1 * sin(2 * t)
    face = {"sad": 0.6, "blink": droop} if t < 9.24 else mood(t, [(9, "shock"), (9.75, "cry")])

    def sleeper(k):
        hands = [lerp(V(-0.45, 1.25, 0.3), V(-0.5, 2.5, 0.35), wake), lerp(V(0.45, 1.25, 0.3), V(0.5, 2.5, 0.35), wake)]
        return person(k, t, PETRO, (0, 0, 0), 0, "petro", hands, turn=-0.25 * (1 - wake), expression=face)

    R = rot((pi / 2) * (1 - wake)) @ tilt(-pi / 2 * (1 - wake)) @ rot(-0.95 * (1 - wake))
    feet = lerp(V(1.5, 1.3, 0.05), V(0.2, 0.95, 0.1), wake) + up * 0.5 * sin(pi * wake)
    placed(m, R, c + feet, sleeper)
    m.ball(c + V(0.62 + 0.45 * wake, 1.12 - 0.18 * wake, 0.05), V(1.35 - 0.4 * wake, 0.46 - 0.2 * wake, 0.93), 18, 0x3D74D8, n=41, m=23)


# ---------- 4 found ----------
def act_found(m, t):
    snowfall(m, t)
    lever(m, 0.0)
    a, b = LEVER + V(-4.4, 0, 0.2), LEVER + V(-1.42, 0, -0.35)
    o, yaw, feet, phase, going = route(t, [(9.9, 11.25, a, b, 5, 1.0, 1.0, 0.55)])
    s = cos(phase * pi) * going
    see = ease(11.3, 11.6, t)
    touch = ease(12.2, 12.6, t)
    left = lerp(V(-0.5, 1.2, 0.2 + 0.3 * s), V(-0.75, 2.35, 0.5), see * (1 - touch))
    size = measure(PETRO).size
    grip = (knob(0.0) + V(-0.05, 0.1, 0.2) - b) @ rot(0.55) / size
    right = lerp(lerp(V(0.5, 1.2, 0.2 - 0.3 * s), V(0.75, 2.35, 0.5), see * (1 - touch)), grip, touch)
    sleepy = {"sad": 0.5, "blink": 0.7}
    face = sleepy if t < 11.2 else mood(t, [(11, "surprised"), (12.35, "smug")], blinks=(12.0, 13.3))
    person(m, t, PETRO, o, yaw, "petro", [left, right], feet=feet, bob=0.07 * sin(phase * pi) ** 2 * going, lean=0.12 * (1 - see),
           nod=0.18 * (1 - see), turn=0.25 * see, expression=face)


# ---------- 5 teacher and "just a second" ----------
def at_lever(m, t, u, face, yaw=0.35, left=None, turn=0.0, nod=0.0, lean=0.0):
    lever(m, u)
    home = LEVER + V(-1.42, 0, -0.35)
    size = measure(PETRO).size
    grip = (knob(u) + V(0, 0, 0.12) - home) @ rot(yaw) / size
    return person(m, t, PETRO, home, yaw, "petro", [V(-0.45, 1.25, 0.35) if left is None else left, grip], turn=turn, nod=nod, lean=lean, expression=face)


def act_teacher(m, t):
    snowfall(m, t)
    at_lever(m, t, 0.0, mood(t, [(13, "smug"), (14.8, "surprised"), (15.4, "smug")], blinks=(14.2,)), turn=0.55 * ease(14.0, 14.4, t))
    a, b = LEVER + V(6.6, 0, -1.6), LEVER + V(2.0, 0, 0.55)
    o, yaw, feet, phase, going = route(t, [(13.3, 14.85, a, b, 6, -pi / 2, -pi / 2 + 0.4, -0.85)])
    w = sin(16 * t)
    person(m, t, teacher, o, yaw, "teacher", [V(-0.75, 2.55 + 0.22 * w, 0.4), V(0.75, 2.55 - 0.22 * w, 0.4)], feet=feet,
           bob=0.08 * sin(phase * pi) ** 2 * going, lean=0.12, expression=mood(t, [(13, "scared"), (14.75, "fear")]))


def act_second(m, t):
    snowfall(m, t)
    wag = 0.09 * sin(13 * t) * gesture(t, 16.6, 18.2)
    show = ease(16.35, 16.75, t)
    left = lerp(V(-0.45, 1.25, 0.35), V(-0.62 + wag, 2.2, 0.72), show)
    face = mood(t, [(15, "smug"), (16.9, "joy"), (17.7, "smug")], blinks=(16.2,))
    at_lever(m, t, 0.0, face, yaw=0.1, left=left, turn=-0.1, nod=0.04 * sin(5 * t))
    home = LEVER + V(-1.42, 0, -0.35)
    # One finger: just a second.
    f = reach(home, 0.1, PETRO, left)
    m.rod(f, f + V(-0.02, 0.36 * show, 0.02), 0.052, 8)
    orb(m, f + V(-0.02, 0.36 * show, 0.02), 0.052, "#1f1510", n=11)


# ---------- 6 click ----------
C0 = 18.24


def act_click(m, t):
    u = ease(C0 - 0.2, C0 + 0.08, t)
    s = t - C0 - 0.1
    if s < 0:
        snowfall(m, t)
    lever(m, u, shake=6 * gesture(t, C0 + 0.05, C0 + 0.6) * sin(50 * t))
    home = LEVER + V(-1.42, 0, -0.35)
    grip = (knob(u) + V(0, 0, 0.12) - home) @ rot(0.35) / measure(PETRO).size
    person(m, t, PETRO, home, 0.35, "petro", [V(-0.45, 1.25, 0.35), grip], bank=-0.12 * (1 - u), lean=0.12 * u,
           expression=mood(t, [(17, "determined"), (18.45, "surprised"), (18.75, "scared")]))
    if s > 0:  # sparks, then the snow starts to leave to the right
        a = np.random.default_rng(8).random((3, 60))
        d = np.stack((a[0] * 2 - 1, a[1] * 1.6, a[2] * 2 - 0.6), 1)
        if s < 0.5:
            m.air.emit(LEVER + V(0, 0.6, 0.3) + d * 3.2 * s + V(0, -2.5 * s * s, 0), 0.05 * (1 - 2 * s), 0.95, 0, a[0])
        streaks(m, t, LEVER + V(0, 2.4, 0), 26, alpha=0.6 * ease(0.15, 0.7, s))


# ---------- 7 hats ----------
def act_hats(m, t):
    gone = [19.62, 19.74, 19.86]
    rows = [(teacher, V(-1.15, 0, 3.2), 0.15, "hat"), (wife, V(1.25, 0, 3.5), -0.2, "fur"), (LASS, V(0.1, 0, 4.9), 0.0, "cap")]
    for i, (spec, p, yaw, hat) in enumerate(rows):
        s = t - gone[i]
        pull = ease(19.1, 19.6, t)
        grab = ease(0.0, 0.16, s)
        hands = [lerp(V(-0.45, 1.2, 0.3), V(-0.42, 2.75, 0.3), grab), lerp(V(0.45, 1.2, 0.3), V(0.42, 2.75, 0.3), grab)]
        o = p + V(0, 0, 0)
        h, H = person(m, t, spec, o, yaw, hands=hands, bank=-0.22 * pull + tremble(t, 19.2, 21, 0.03), expression=mood(t, [(19, "happy"), (19.35, "surprised"), (19.75, "shock")]))
        c, R, sc = crown(h, H, spec)
        if s < 0:
            stamp(m, hat, c + V(0, 0.06 * pull * abs(sin(40 * t)), 0), R, sc)
        else:
            stamp(m, hat, c + V(1.5 * s + 14 * s * s, 1.5 * s + 0.6 * s * s, 0.2 * s), R @ roll(-7 * s), sc)
    streaks(m, t, V(0, 2.5, 4), 26)


# ---------- 8 buns ----------
def act_buns(m, t):
    s = t - 20.35
    o = V(-0.75, 0, 4.4)
    cube(m, o + V(0, 0.6, 0), (2.5, 1.2, 0.85), "#8a5130")
    cube(m, o + V(0, 1.25, 0), (2.75, 0.1, 1.05), "#c98a4b")
    # The baker holds on to the counter.
    K = o + V(1.1, 1.5, 0.95)
    size = measure(cake_dad).size
    R = roll(1.5 + 0.1 * sin(21 * t)) @ rot(-0.5)
    grip = V(0, 3.0, 0.45)
    w = 23 * t
    feet = [(size * V(-0.2, 0.05 + 0.12 * sin(w), 0.3 * sin(w)), None), (size * V(0.2, 0.05 - 0.12 * sin(w), -0.3 * sin(w)), None)]
    placed(m, R, K + V(0, 0.55, 0) - R @ (size * grip), lambda n: person(n, t, cake_dad, (0, 0, 0), 0, "baker", [grip + V(-0.3, -0.05, 0), grip + V(0.3, -0.05, 0)], feet=feet, expression="cry"))
    for i in range(26):  # row by row they leave the counter
        go = 0.06 + 0.045 * i
        p = o + V(1.0 - 0.36 * (i % 7), 1.42 + 0.24 * (i // 7), 0.28 - 0.22 * (i % 3))
        q = s - go
        if q > 0:
            p = p + V(6.5 * q + 6 * q * q, 1.8 * q + 0.5 * sin(i) * q, 1.2 * sin(i * 1.7) * q)
            tumble(m, "bun", p, q, i, 1.1)
        else:
            stamp(m, "bun", p, eye3, 1.1)
    streaks(m, t, V(0, 2.5, 5), 28)


# ---------- 9 teacher flies ----------
def act_flight(m, t):
    s = t - 21.75
    o = V(-14 + 11 * s, 3.6, 3.0)
    fly(m, t, teacher, o + V(0.15 * sin(3 * t), 0.18 * sin(4 * t), 0), 1.42 + 0.06 * sin(5 * t), 0.75, mood(t, [(21, "shock"), (22.7, "scared")]), k=1)
    for i in range(6):
        p = V(-2.6 + ((i * 1.3 + 0.9 * t) % 5.2), 1.9 * sin(i * 2.3 + 0.5), -1.6 + 0.5 * i)
        cube(m, o + p, (0.42, 0.56, 0.02), "#fdf8ea", roll(-4 * t - i) @ tilt(i + 2 * t))
    streaks(m, t, o, 30)


# ---------- 10 the sea ----------
SJ = 23.42


def act_sea(m, t):
    height, front, big = sea(m, t, SJ)
    s = max(0.0, t - SJ)
    x = lerp(0.2, front - 0.35, ease(0.1, 0.55, s)) if s else 0.2
    if s and front < 0.2:
        x = 0.2
    y = float(height(np.array(x), np.array(-0.6)))
    slope = float(height(np.array(x + 0.3), np.array(-0.6)) - height(np.array(x - 0.3), np.array(-0.6))) / 0.6
    R = roll(0.75 * np.arctan(slope))
    p = SEA + V(x, y + 0.05, -0.6)
    # A small boat with a girl on holiday.
    a = np.linspace(-1, 1, 15)
    for d, c in ((0, 0xD23A2E),):
        rows = []
        for k, (h, w) in enumerate([(-0.28, 0.12), (-0.18, 0.55), (0.12, 0.85), (0.42, 1.0), (0.42, 0.88), (0.0, 0.7)]):
            ring = np.linspace(0, 2 * pi, 33)
            rows.append(np.stack((1.75 * w * np.cos(ring), h + 0.22 * np.cos(ring) ** 4 * (k > 1) * (k < 5), 0.72 * w * np.sin(ring) * (1 - 0.35 * np.cos(ring) ** 2)), 1))
        m.add(np.array(rows) @ R.T + p, 18, c)
    size = measure(girl).size

    def sailor(n):
        return person(n, t, girl, (0, 0, 0), 0.25, "girl", [V(-0.85, 2.5 + 0.25 * sin(12 * t), 0.2), V(0.85, 2.5 - 0.25 * sin(12 * t), 0.2)] if s > 0 else [V(-0.5, 1.3, 0.5), V(0.5, 1.3, 0.5)],
                      feet=[(V(-0.15, 0, 0), None), (V(0.15, 0, 0), None)], expression=mood(t, [(22, "happy"), (SJ, "shock"), (24.15, "laugh")]))

    placed(m, R, p + R @ V(0, 0.02, 0), sailor)
    for i in range(5):  # fish
        q = s - 0.18 - 0.16 * i
        if 0 < q < 1.4:
            c = SEA + V(front - 2.6 + 0.9 * i, 2.2 + 3.4 * q - 4.2 * q * q, 2.6 + 0.45 * i)
            F = roll(0.9 - 1.9 * q)
            orb(m, c, (0.42, 0.2, 0.14), "#f08a2c", F)
            for g in (-0.5, 0.5):
                orb(m, c + F @ V(-0.48, 0.12 * np.sign(g), 0), (0.18, 0.09, 0.04), "#f4b13d", F @ roll(-g))
            orb(m, c + F @ V(0.24, 0.06, 0.12), 0.05, "#1a1430", n=9)
    if s > 0:
        k = np.random.default_rng(3).random((3, 80))
        u = (k[0] + 1.6 * t) % 1
        m.air.emit(SEA + np.stack((front + 0.6 + 2.0 * u, 3.4 * big + 1.4 * u - 2.6 * u * u, -6 + 11 * k[1]), 1), 0.07 + 0.2 * u, 0.55 * (1 - u) * big, 1, k[2])
        streaks(m, t, SEA + V(front, 4, 1), 26, alpha=0.4)


# ---------- 11 east ----------
def act_east(m, t):
    s = t - 24.9
    p = V(0.35, 0, 5.3)
    m.rod(p, p + up * 3.0, 0.09, 18, 0x8A5130)
    R = roll(0.05 * sin(27 * t)) @ rot(-0.12)
    c = p + up * 2.75 + V(0, 0, 0.19)
    board(m, c, (2.2, 0.74, 0.14), "east", R)
    for d in (-1, 1):  # arrow head
        cube(m, c + R @ V(1.3, 0.17 * d, 0), (0.62, 0.2, 0.14), "#6f2220", R @ roll(-0.72 * d))
    bank(m, p, (0.7, 0.2, 0.5))
    line = [(teacher, 0.0, 5.0, 1.4), (BARE, 1.5, 1.35, 3.4), (wife, 3.1, 4.3, 2.0), ("bed", 5.0, 5.4, 0.0), (cake_dad, 6.6, 1.5, 3.2), (girl, 8.3, 4.2, 2.6),
            ("clock", 9.6, 1.9, 6.6), ("chair", 11.4, 5.0, 1.0), (PETRO, 13.8, 1.45, 7.2), ("samovar", 12.6, 4.6, 2.5)]
    for i, (who, lag, y, z) in enumerate(line):
        x = -4.0 - lag + 9.0 * s
        if abs(x) > 9:
            continue
        q = V(x, y + 0.2 * sin(4 * t + i), z)
        if isinstance(who, str):
            stamp(m, who, q, roll(-0.5 - 1.6 * s) @ rot(0.6 + 0.4 * i), 0.8 if who != "clock" else 1.0)
        else:
            fly(m, t, who, q, 1.38, 0.55, "shock" if i % 2 else "scared", k=i)
    for i in range(14):
        x = ((i * 1.37 + 9.5 * s) % 12) - 6
        tumble(m, ["bun", "bun", "cap", "bun", "hat", "bun", "fur"][i % 7], V(x, 2.0 + 3.6 * ((i * 0.618) % 1), -0.5 + 5 * ((i * 0.37) % 1)), 0.7 * t, i)
    streaks(m, t, V(0, 3, 4), 30)


# ---------- 12 why? ----------
def act_why(m, t):
    s = t - 27.7
    o = V(-6 + 7.0 * s, 3.4, 3.0)
    ask = ease(28.3, 28.55, t)
    shrug = gesture(t, 28.35, 29.7)
    hands = [lerp(V(-0.95, 2.3 + 0.3 * sin(12 * t), 0.4), V(-1.0, 1.75 + 0.25 * shrug, 0.55), ask),
             lerp(V(0.95, 2.3 - 0.3 * sin(12 * t), 0.4), V(1.0, 1.75 + 0.25 * shrug, 0.55), ask)]
    fly(m, t, PETRO, o + V(0, 0.15 * sin(3 * t), 0), lerp(1.35, 0.55, ask), lerp(0.7, 0.1, ask), mood(t, [(27, "scared"), (27.95, "surprised"), (28.4, "sad")], blinks=(28.25, 28.95)), "petro",
        flail=1 - 0.6 * ask, hands=hands, turn=0.0)
    for i in range(7):
        p = V(-3 + ((i * 1.31 + 0.8 * t) % 6), 2.4 * sin(i * 2.3 + 0.9), -2.6 + 0.5 * i)
        tumble(m, ["bun", "cap", "bun", "hat"][i % 4], o + p, 0.6 * t, i)
    streaks(m, t, o, 30)


# ---------- 13 the bus ----------
B0 = 31.12  # brakes


def act_bus(m, t):
    v = 11.0
    brake = 0.55
    s = max(0.0, t - B0)
    stopped = min(s, brake)
    road = v * (min(t, B0) - 29.0) + v * stopped - 0.5 * v / brake * stopped**2
    dip = 0.055 * gesture(s, 0.02, 0.9) if s else 0.0
    rock = 0.03 * abs(sin(9 * t)) * (1 - ease(0, 0.3, s))
    R = roll(-dip)
    o = BUS + up * rock
    stamp(m, "bus", o, R)
    board(m, o + R @ V(-2.2, 4.62, 1.45), (1.7, 0.5, 0.06), "bus", R)
    # The world outside runs to the left.
    for i in range(9):
        x = ((i * 7.0 - road) % 63) - 31
        stamp(m, "pine", BUS + V(x, 0, -6.5 - 1.2 * (i % 2)), rot(i), 0.85 + 0.12 * (i % 3))
    for i in range(3):
        x = ((i * 21.0 + 9 - road) % 63) - 31
        stamp(m, "house" if i % 2 else "house2", BUS + V(x, 0, -13))
    for i in range(16):
        x = ((i * 3.5 - road) % 56) - 28
        cube(m, BUS + V(x, 0.045, 2.2), (1.5, 0.03, 0.16), "#f6efe2")
    if 0 < s < 1.1:
        for x in (-2.9, 2.9):
            m.air.powder(BUS + V(x + 0.5, 0.15, 1.6), s * 0.9, 0.8)
    f = 1.06  # floor
    tip = 0.34 * gesture(s, 0.0, 1.0) if s else 0.0
    nudge = 0.05 * sin(9 * t) * (1 - ease(0, 0.2, s))
    for spec, x, face in [(wife, -3.3, [(29, "happy"), (B0 + 0.05, "shock"), (32.6, "surprised")]), (cake_dad, 0.35, [(29, "neutral"), (B0 + 0.05, "surprised"), (32.4, "laugh")]),
                          (teacher, 3.0, [(29, "determined"), (B0 - 0.1, "shock"), (32.8, "scared")])]:
        sz = measure(spec).size
        p = o + V(x, f, -0.5)
        A = rot(1.0)
        hands = [V(-0.35, 1.55, 0.75), V(0.35, 1.55, 0.75)]
        person(m, t, spec, p, 1.0, hands=hands, bob=-0.62 * (1.4 if spec is teacher else 1.05), lean=tip + 0.05, bank=nudge,
               feet=[(p + A @ V(-0.2, 0, 0.75), None), (p + A @ V(0.2, 0, 0.75), None)], expression=mood(t, face))
    # The boy stands in the aisle. The bus stops, he does not.
    start = V(-1.75, f, 0.75)
    if s < 0.1:
        A = 0.75
        hold = (o + V(-1.2, 4.1, 0.25) - (o + start)) @ rot(A)
        person(m, t, hero, o + start, A, "boy", [V(-0.4, 1.5, 0.6), V(0.42, 1.15, 0.3)], bank=nudge, turn=-0.3,
               feet=[(o + start + rot(A) @ V(d * 0.2, 0, 0.05), None) for d in (-1, 1)], expression=mood(t, [(29, "happy"), (30.2, "smile")], blinks=(30.0,)))
        stamp(m, "bun", reach(o + start, A, hero, (-0.4, 1.68, 0.68)))
    else:
        q = s - 0.1
        x = start[0] + 3.6 * q
        y = f + 1.75 + 0.55 * sin(min(1.0, q / 0.9) * pi * 0.5)
        fly(m, t, hero, BUS + V(x, y, 0.75), 1.32 * ease(0, 0.4, q), 0.6, mood(t, [(31, "surprised"), (31.5, "shock"), (33.0, "joy")]), "boy", flail=0.8)
        tumble(m, "bun", BUS + V(x + 0.9 + 0.5 * q, y + 0.7 + 0.3 * sin(2 * q), 1.0), q, 0.4)
        streaks(m, t, BUS + V(x, 3, 1), 12, 24, (9, 3, 2), alpha=0.35 * ease(0.2, 0.6, q))


# ---------- 14 the planet ----------
TOWNSFOLK = [(hero, 0.95, 0.0), (girl, 0.9, 1.0), (teacher, 1.0, 1.85), (wife, 0.92, 2.95), (PETRO, 0.95, 3.75), (cake_dad, 1.0, 4.75)]


def globe(m, t, spin, folk=True):
    planet(m, spin)
    for i, (spec, lat, lon) in enumerate(TOWNSFOLK if folk else []):
        p, R = on_planet(lat, lon + spin)
        w = sin(7 * t + i)
        placed(m, R @ rot(0.2), p, lambda n: person(n, t, spec, (0, 0, 0), 0, hands=[V(-0.7, 2.4 + 0.2 * w, 0.3), V(0.6, 1.3, 0.3)], expression=["joy", "happy", "surprised", "laugh", "smug", "happy"][i]))
    for name, lat, lon, s in [("house", 0.78, 0.45, 0.33), ("house2", 0.62, 2.25, 0.33), ("house", 0.7, 4.2, 0.33), ("house2", 0.8, 5.3, 0.33)]:
        p, R = on_planet(lat, lon + spin, -0.12)
        stamp(m, name, p, R, s)
    for i in range(20):
        lat, lon = 0.5 + 0.55 * ((i * 0.618) % 1), i * 2 * pi / 20 + 0.16
        p, R = on_planet(lat, lon + spin, -0.1)
        stamp(m, "pine", p, R, 0.2 + 0.09 * ((i * 0.37) % 1))


def turning(t, a, w0, w1, b, k=0.5):
    """Angle of a planet that speeds up from w0 to w1 around the time b."""
    s = lambda x: k * np.log1p(np.exp((x - b) / k))
    return w0 * (t - a) + (w1 - w0) * (s(t) - s(a))


def act_planet(m, t):
    spin = turning(t, 34.0, 0.55, 2.5, 36.7) + 0.1
    globe(m, t, spin)
    # The bus rides along: the planet carries it.
    p, R = on_planet(0.22, spin - 0.55, 0.0)
    stamp(m, "bus", p + R @ V(0, 0.35, 0), R @ tilt(-0.95), 0.36)
    m.uniforms.update(space=1.0)


def act_spin(m, t):
    spin = 0.62 * (t - 43.6) - 0.35
    globe(m, t, spin)
    p, R = on_planet(pi / 2, spin)
    R = rot(spin)
    stamp(m, "chair", p - up * 0.05, R)
    size = measure(OLGA).size
    sip = gesture(t, 45.0, 47.2)

    def sit(n):
        cup = lerp(V(-0.36, 1.55, 0.85), V(-0.12, 2.02, 0.78), sip)
        feet = [(V(-0.2, 0, 0.97), None), (V(0.2, 0, 0.97), None)]
        out = person(n, t, OLGA, (0, 0, 0.12), 0, "granny", [cup, V(0.62, 1.25, 0.62)], bob=-0.42, feet=feet, expression=mood(t, [(43, "smile"), (46.2, "happy")], blinks=(44.4, 47.6)))
        stamp(n, "cup", V(0, 0, 0.12) + size * (cup + V(0.02, 0.02, 0.12)), rot(0.4) @ tilt(-0.35 * sip))
        plaid(n, V(0, 0, 0), eye3)
        return out

    placed(m, R, p, sit)
    m.uniforms.update(space=1.0)


# ---------- 15 tea at the pole ----------
def act_tea(m, t):
    snowfall(m, t)
    door(m, HINGE, 0.35, 0.0)
    drift(m)
    tea(m, t, gesture(t, 41.5, 43.2), face=mood(t, [(39, "happy"), (41.3, "smile"), (43.0, "happy")], blinks=(40.6, 42.9)), turn=0.18 * sin(1.1 * (t - 40)))


# ---------- 16 crash ----------
HIT = 49.62
LANDED = 50.12


def act_crash(m, t):
    snowfall(m, t)
    s = t - HIT
    swing = ease(-0.12, 0.03, s) * (1 + 0.16 * sin(16 * s) * np.exp(-3 * max(s, 0)))
    door(m, HINGE, 0.35, swing)
    drift(m)
    puff = 0.12 * gesture(t, HIT, HIT + 0.7)
    tea(m, t, gesture(t, 48.8, 49.6) + 0.0, face=mood(t, [(48, "smile"), (49.72, "neutral"), (50.6, "smug")], blinks=(49.75, 51.2)))
    a, b = HINGE + V(-0.6, 2.2, -0.9), DRIFT + V(-0.38, 1.12, -0.05)
    u = sat(s / (LANDED - HIT))
    if s > 0.045:  # not before the door is out of the way
        p = lerp(a, b, u) + up * 1.1 * sin(pi * u)
        ang = lerp(1.35, 2.62, ease(0.45, 1.0, u))
        kick = 1.0 if u < 1 else 0.75 * (0.35 + gesture(t, LANDED, LANDED + 1.9))
        fly(m, t, PETRO, p + tremble(t, LANDED, LANDED + 0.4, 0.06) * V(1, 0, 0), ang, 0.5, "shock", "petro", flail=kick)
    if s > 0:
        m.air.powder(HINGE + V(0.3, 1.6, 0.6), s * 1.1, 1.3)
        streaks(m, t, HINGE + V(1.6, 2, 0.8), 14, 26, (4, 2.6, 1.6), alpha=0.45 * (1 - ease(0.5, 1.4, s)))
    q = t - LANDED
    if q > 0:
        m.air.powder(DRIFT + V(-0.1, 0.8, 0.2), q * 0.75, 2.0)


# ---------- 17 "shut the door" ----------
CATCH = 56.2


def act_door(m, t):
    snowfall(m, t)
    creak = 0.92 + 0.1 * sin(2.6 * t)
    door(m, HINGE, 0.35, creak)
    drift(m)
    out = ease(52.55, 52.95, t)
    # Petro sits up in the drift with snow on his head.
    if out < 1:
        ang = 2.62 * (1 - out)
        p = lerp(DRIFT + V(-0.38, 1.12, -0.05), DRIFT + V(0.05, 1.78, 0.1), out)
        fly(m, t, PETRO, p, ang, 0.5 - 0.7 * out, mood(t, [(52, "shock"), (52.9, "squint")]), "petro", flail=0.5 * (1 - out), hands=[V(-0.6, 1.5, 0.4), V(0.6, 1.5, 0.4)])
        if out > 0:
            m.air.powder(DRIFT + V(0, 0.9, 0.2), (t - 52.55) * 0.9, 1.5)
    else:
        o = DRIFT + V(0.05, 0.02, 0.1)
        shake = 0.16 * sin(21 * t) * gesture(t, 53.0, 53.7)
        look = ease(54.35, 54.6, t)
        h, H = person(m, t, PETRO, o, -0.35, "petro", [V(-0.6, 1.5, 0.4), lerp(V(0.6, 1.5, 0.4), V(0.45, 2.75, 0.4), gesture(t, 54.5, 55.9))], turn=shake - 0.75 * look * (1 - ease(55.4, 55.7, t)),
                      feet=[(o + V(-0.2, 0, 0), None), (o + V(0.2, 0, 0), None)], expression=mood(t, [(52, "squint"), (54.35, "surprised"), (55.6, "sad"), (56.3, "surprised")], blinks=(53.3, 53.9)))
        c, R, sc = crown(h, H, PETRO, 0.08)
        m.ball(c + R @ V(0, 0.12, 0), V(0.42, 0.2, 0.42), 24, R=R, n=25, m=14)
    speak = gesture(t, 53.85, 54.9) + gesture(t, 54.95, 55.8)
    talk = max(0.0, sin(19 * t)) * min(1.0, speak)
    catch = ease(55.75, 56.05, t)
    hand, h, H = tea(m, t, gesture(t, 52.0, 53.6), catch=catch, turn=0.06 * sin(9 * t) * min(1, speak),
                     face={"squint": 0.7, "surprised": 0.55 * talk} if 53.8 < t < 55.75 else mood(t, [(52, "smile"), (55.6, "squint"), (56.35, "smug")], blinks=(52.4,)))
    # A bun comes through the door. She does not even look.
    goal = hand + V(-0.02, 0.24, 0.05)
    src = HINGE + V(0.1, 2.6, 0.2)
    u = sat((t - 55.55) / (CATCH - 55.55))
    if t > 55.55:
        p = lerp(src, goal, u) + up * 1.35 * sin(pi * u)
        if u < 1:
            tumble(m, "bun", p, t, 0.3, 1.25)
        else:
            stamp(m, "bun", goal, eye3, 1.25)
    streaks(m, t, HINGE + V(1.2, 2.2, 0.6), 9, 20, (3.6, 2.4, 1.4), alpha=0.35)


# ---------- the shots ----------
def at(o, *a):
    return tuple(o + V(*a))


P, W, G = POLE, ROOM, SPACE
SQUARE = ((0, 0, 4), 15)
AT_POLE = ((800, 0, 0), 15)
SHOTS = [
    Shot("hook", 0, [(-0.6, (0.1, 2.4, 16.6), (0.0, 2.0, 4), 39), (0.9, (0.1, 2.3, 15.6), (0.0, 2.0, 4), 39), (1.7, (0.4, 2.4, 15.6), (0.35, 2.1, 4), 40), (2.9, (0.7, 2.5, 16.0), (0.7, 2.2, 4), 40)],
         light="noon", shadow=SQUARE, sd=0.24, fast=((1.0, 2.35),)),
    Shot("sky", 2.3, [(1.9, (-20.4, 3.2, 14.5), (-20.4, 4.2, 2), 42), (5.5, (10.2, 3.2, 14.5), (10.2, 4.2, 2), 42)], light="noon", shadow=((-5, 0, 2), 22), sd=0.24, fast=((2.3, 5.2),)),
    Shot("calm", 5.1, [(4.7, at(P, 0.2, 2.4, 13.4), at(P, 0.1, 2.0, 0), 40), (7.3, at(P, 0.1, 2.3, 11.6), at(P, 0.05, 1.85, 0), 40)], light="dawn", shadow=AT_POLE, sd=0.36),
    Shot("sleepy", 6.9, [(6.5, at(W, 0.3, 3.6, 14.0), at(W, 0.05, 2.05, 0), 40), (9.1, at(W, 0.1, 3.3, 12.8), at(W, 0.05, 1.95, 0), 40), (10.6, at(W, 0.1, 3.2, 12.2), at(W, 0.05, 2.0, 0), 40)], light="noon", shadow=((400, 0, 1), 12), sd=0.36),
    Shot("found", 10.2, [(9.8, (-2.6, 2.3, 16.2), (-2.4, 1.8, 5), 38), (11.4, (-0.4, 2.3, 15.8), (-0.2, 1.9, 5), 38), (12.4, (0.1, 2.2, 15.2), (0.0, 2.0, 5), 38), (14.1, (0.2, 2.2, 14.2), (0.05, 2.1, 5), 38)], light="dawn", shadow=SQUARE, sd=0.36),
    Shot("teacher", 13.7, [(13.3, (1.0, 2.3, 18.6), (0.75, 1.9, 5), 37), (16.2, (0.95, 2.3, 17.4), (0.7, 1.95, 5), 37)], light="dawn", shadow=SQUARE, sd=0.36),
    Shot("second", 15.8, [(15.4, (-0.7, 2.45, 13.4), (-0.75, 1.95, 5), 36), (18.4, (-0.75, 2.4, 12.0), (-0.85, 2.05, 5), 36)], light="dawn", shadow=SQUARE, sd=0.36),
    Shot("click", 18.1, [(17.7, (0.6, 1.1, 13.2), (0.0, 1.85, 5.2), 40), (18.4, (0.55, 1.1, 12.6), (0.0, 1.85, 5.2), 40), (19.5, (0.3, 1.2, 13.4), (0.0, 1.95, 5.2), 41)], light="dawn", shadow=SQUARE, sd=0.24),
    Shot("hats", 19.1, [(18.7, (0.1, 2.5, 12.2), (0.1, 2.25, 4), 40), (20.7, (0.35, 2.5, 11.4), (0.25, 2.4, 4), 40)], light="noon", shadow=SQUARE, sd=0.36, fast=((19.6, 20.4),)),
    Shot("buns", 20.35, [(19.9, (0.2, 2.5, 16.2), (0.2, 1.9, 4.4), 39), (22.1, (0.7, 2.5, 15.2), (0.65, 2.0, 4.4), 39)], light="noon", shadow=SQUARE, sd=0.36, fast=((20.35, 21.8),)),
    Shot("flight", 21.75, [(21.35, (-18.0, 3.3, 11.6), (-18.2, 3.6, 3), 40), (23.5, (5.6, 3.3, 10.8), (5.4, 3.6, 3), 40)], light="noon", shadow=((-4, 0, 2), 18), sd=0.24, fast=((21.75, 23.15),)),
    Shot("sea", 23.1, [(22.7, at(SEA, 0.4, 2.3, 13.5), at(SEA, 0.2, 1.6, 0), 42), (23.7, at(SEA, 0.9, 2.2, 14.0), at(SEA, 0.6, 2.4, 0), 44), (25.3, at(SEA, 5.8, 2.6, 15.2), at(SEA, 5.8, 3.0, 0), 44)], light="noon", shadow=((1600, 0, 0), 18), sd=0.24, fast=((23.5, 24.95),)),
    Shot("east", 24.9, [(24.5, (0.5, 1.9, 14.6), (0.3, 2.9, 4), 42), (26.6, (0.4, 1.8, 13.8), (0.35, 2.95, 4), 42), (28.1, (0.4, 1.9, 13.0), (0.4, 2.9, 4), 42)], light="noon", shadow=SQUARE, sd=0.36, fast=((24.9, 27.75),)),
    Shot("why", 27.7, [(27.3, (-8.8, 3.2, 11.4), (-8.7, 3.5, 3), 40), (29.7, (8.1, 3.3, 10.6), (8.2, 3.5, 3), 40)], light="noon", shadow=((0, 0, 2), 18), sd=0.24, fast=((27.7, 29.35),)),
    Shot("bus", 29.3, [(28.9, at(BUS, -1.2, 3.2, 14.6), at(BUS, -1.2, 2.8, 0), 40), (31.1, at(BUS, -0.9, 3.1, 13.6), at(BUS, -0.9, 2.8, 0), 40), (32.2, at(BUS, 1.1, 3.1, 14.0), at(BUS, 1.1, 2.9, 0), 41), (34.0, at(BUS, 5.0, 3.0, 14.4), at(BUS, 5.0, 2.95, 0), 41)],
         light="noon", shadow=((1201, 0, 0), 15), sd=0.24),
    Shot("planet", 33.7, [(33.3, at(G, 0, 4.6, 34), at(G, 0, 1.0, 0), 42), (35.9, at(G, 0, 4.6, 31), at(G, 0, 1.3, 0), 42), (37.7, at(G, 0, 7.4, 18), at(G, 0, 5.2, 0), 45), (40.1, at(G, 0, 7.4, 16.4), at(G, 0, 5.5, 0), 45)],
         light="noon", shadow=(tuple(G), 12), sd=0.36, fast=((36.4, 39.8),)),
    Shot("tea", 39.7, [(39.3, at(P, -0.4, 2.9, 15.6), at(P, 0.15, 2.3, 0), 41), (41.4, at(P, 0.0, 2.5, 13.4), at(P, 0.1, 2.1, 0), 41), (44.0, at(P, 0.2, 2.2, 11.0), at(P, 0.0, 1.9, 0), 41)], light="dawn", shadow=AT_POLE, sd=0.36),
    Shot("spin", 43.6, [(43.2, at(G, 0, 13.0, 17.0), at(G, 0, 5.6, 0.4), 43), (46.0, at(G, 0, 14.4, 17.0), at(G, 0, 5.4, 0.4), 43), (49.2, at(G, 0, 16.4, 16.6), at(G, 0, 5.2, 0.3), 43)], light="noon", shadow=(tuple(G), 12), sd=0.36),
    Shot("crash", 48.8, [(48.4, at(P, 0.1, 2.5, 13.8), at(P, 0.25, 1.95, 0), 40), (50.4, at(P, 0.2, 2.4, 13.2), at(P, 0.3, 1.9, 0), 40), (52.4, at(P, 0.2, 2.3, 12.8), at(P, 0.3, 1.85, 0), 40)], light="dawn", shadow=AT_POLE, sd=0.36),
    Shot("door", 52.0, [(51.6, at(P, 0.2, 2.3, 12.4), at(P, 0.35, 1.9, 0), 40), (54.0, at(P, 0.2, 2.25, 11.8), at(P, 0.35, 1.9, 0), 40), (57.8, at(P, 0.25, 2.2, 11.0), at(P, 0.4, 1.95, 0), 40)], light="dawn", shadow=AT_POLE, sd=0.36),
]
ACTS = dict(hook=act_hook, sky=act_sky, calm=act_calm, sleepy=act_sleepy, found=act_found, teacher=act_teacher, second=act_second, click=act_click, hats=act_hats,
            buns=act_buns, flight=act_flight, sea=act_sea, east=act_east, why=act_why, bus=act_bus, planet=act_planet, tea=act_tea, spin=act_spin, crash=act_crash, door=act_door)


def animate(m, t):
    m.uniforms.update(space=0.0)
    ACTS[m.shot](m, t)


CUES = (
    [(PULL0, "click"), (PULL0 + 0.05, "crack"), (PULL0 + 0.08, "thump"), (1.2, "pass"), (1.45, "pass"), (1.8, "wind"), (2.4, "pass"), (2.9, "pass"), (3.5, "wind"), (3.9, "pass"), (4.4, "pass"),
     (5.35, "chime"), (6.2, "chime"), (7.9, "pass"), (11.35, "chime"), (12.5, "click"), (17.1, "chime"),
     (C0, "click"), (C0 + 0.04, "crack"), (C0 + 0.08, "thump"), (C0 + 0.15, "rumble"), (19.65, "pass"), (19.8, "pass"), (20.5, "pass"), (20.8, "pass"), (21.1, "pass"), (21.8, "wind"),
     (22.0, "pass"), (23.45, "rumble"), (24.0, "pass"), (25.1, "pass"), (25.6, "pass"), (26.2, "pass"), (26.7, "pass"), (27.75, "wind"), (28.4, "chime"),
     (B0, "ski"), (B0 + 0.25, "crack"), (31.4, "pass"), (32.9, "pass"), (34.0, "chime"), (36.8, "pass"), (37.8, "pass"), (38.8, "pass"), (40.0, "chime"), (44.0, "chime"), (47.2, "chime"),
     (HIT, "crack"), (HIT + 0.02, "thump"), (HIT + 0.08, "pass"), (LANDED, "thump"), (52.6, "pass"), (55.55, "pass"), (CATCH, "thump"), (56.45, "chime")]
    + [(9.25 + 0.07 * i, "tick") for i in range(13)]
    + [(10.25 + 0.24 * i, "step") for i in range(4)]
    + [(13.75 + 0.2 * i, "step") for i in range(5)]
)
scene = Scene(length=END, shots=SHOTS, world=world, animate=animate, cast=(hero, OLGA, PETRO, teacher), signs=SIGNS, cues=CUES, hush=((C0 - 0.4, 19.1), (HIT, 50.4)))
