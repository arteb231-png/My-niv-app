"""Everything before the rescue: seventeen short shots. Times are narration times."""

from math import cos, pi, sin

import numpy as np
import engine.environments as env
from engine.animation import gesture, mood
from engine.camera import Shot
from engine.characters import _tube, measure, pose
from engine.characters.presets import cake_dad, girl, granny, hero, kozak, teacher, wife
from engine.core import V, ease, lerp, roll, rot, sat, tilt, up
from kit import beard, cube, hold, orb, pivot, placed, route, snowfall, spread, still, watch

# ---------- cast ----------
PETRO = kozak
GREY = kozak.remix("petro-grey", head={"hair": {"color": "#7d7672"}}, face={"browColor": "#6d6662", "extras": ["moustache"]})
OLD = kozak.remix(
    "petro-old",
    head={"hair": {"color": "#efebe4"}},
    face={"browColor": "#e6e1d8", "extras": ["moustache", "wrinkles"]},
)
COOL = kozak.remix(
    "petro-shades",
    accessories=[
        {"type": "sash", "color": "#2f62c4"},
        {"type": "glasses", "style": "square", "color": "#1d1a24", "tint": "#1d1a24"},
    ],
)
FANS = [
    s.remix(
        "fan-" + n,
        head={"hair": {"style": "oseledets", "color": c}},
        face={"extras": ["moustache"], "brows": "bushy"},
        accessories=a,
    )
    for s, n, c, a in [
        (wife, "wife", "#6b3f24", [{"type": "glasses", "style": "round", "color": "#5a3a2a"}]),
        (teacher, "teacher", "#3a2a24", [{"type": "glasses", "style": "square", "color": "#2a2020"}]),
        (girl, "girl", "#8a4b22", []),
        (cake_dad, "dad", "#2a1c14", []),
    ]
]

# ---------- extra sets, far from the town ----------
B = V(400, 0, 0)  # the foot of the old tower
D = V(800, 0, 0)  # the room with the film


def sets(m):
    a = np.linspace(-45, 45, 71)
    flat = env.terrain
    for o in (B, D):
        flat(m, a + o[0], a, lambda x, z: 0.12 * np.maximum(-z - 14, 0))
    keep, env.bell = env.bell, lambda *_, **__: None  # this bell has to swing
    env.tower(m, B + V(0, 12.6, -8))
    env.bell = keep
    env.house(m, B + V(-10.5, 0, -12), w=7, h=6.5, c=0.6)
    env.house(m, B + V(11, 0, -13), w=8, h=7, c=0.2)
    rng = np.random.default_rng(3)
    for i in range(34):
        x, z = rng.uniform(-30, 30), rng.uniform(-40, -20)
        env.pine(m, B + V(x, 0.12 * (-z - 14) - 0.2, z), rng.uniform(6, 13), i)
    for x, z, s in [(1.6, -4.6, 1.3), (-2.6, -4.9, 1.6), (4.6, -6, 1.7), (-5.5, -7, 1.6)]:
        env.bank(m, B + V(x, 0, z), (s, 0.5, 0.9))
    room(m)


def room(m):
    """A wall with a television as wide as a stage."""
    wall, wood = "#7a3b46", "#5a3626"
    W, y0, y1 = 2.25, 2.05, 6.0
    for p, s in [((-6, 5, -1), (7.4, 12, 0.5)), ((6, 5, -1), (7.4, 12, 0.5)), ((0, 9.4, -1), (5, 6.6, 0.5)), ((0, 0.7, -1), (5, 2.4, 0.5))]:
        cube(m, D + V(*p), s, wall)
    for sx in (-1, 1):
        cube(m, D + V(sx * (W + 0.18), (y0 + y1) / 2, -0.55), (0.42, y1 - y0 + 0.75, 0.75), "#2a2430")
    for y in (y0 - 0.17, y1 + 0.17):
        cube(m, D + V(0, y, -0.55), (2 * W + 0.75, 0.42, 0.75), "#2a2430")
    cube(m, D + V(0, 0.95, -0.2), (6.0, 1.5, 1.5), wood)
    cube(m, D + V(0, 0.95, 0.56), (5.6, 1.1, 0.06), "#744732")
    for x in (-1.4, 1.4):
        orb(m, D + V(x, 1.0, 0.64), 0.09, "#d9a441")
    cube(m, D + V(0, -0.08, 5), (24, 0.2, 13), "#8a5a3a")
    # Inside the film: a sunny stage.
    cube(m, D + V(0, y0 - 0.16, -3.2), (6.4, 0.3, 4.0), "#f3ead8")
    cube(m, D + V(0, 5, -6.2), (13, 12, 0.3), "#8fc9f2")
    orb(m, D + V(1.35, 5.2, -5.9), (0.5, 0.5, 0.1), "#ffd766")
    for x, h in [(-2.3, 3.4), (-1.3, 2.5), (2.1, 2.9)]:
        env.pine(m, D + V(x, y0, -5.0), h, x)
    # Table, cup and saucer in the foreground.
    m.shape(D + V(0.55, 1.62, 4.3), [0.01, 1.55, 1.62, 1.62, 1.55, 0.01], [-0.12, -0.12, -0.08, 0.0, 0.03, 0.03], 18, 0xB9763F, n=61)
    m.rod(D + V(0.55, 0, 4.3), D + V(0.55, 1.55, 4.3), 0.16, 18, 0x744732)
    m.shape(CUP, [0.01, 0.42, 0.62, 0.66, 0.01], [0.0, 0.0, 0.07, 0.1, 0.04], 18, 0xF6EFE2, n=49)
    m.shape(CUP, [0.2, 0.24, 0.37, 0.43, 0.45, 0.42, 0.39], [0.07, 0.07, 0.26, 0.52, 0.74, 0.75, 0.6], 18, 0xF6EFE2, n=49)
    m.shape(CUP, [0.443, 0.462, 0.464, 0.45], [0.56, 0.57, 0.67, 0.68], 18, 0xD23A2E, n=49)
    a = np.linspace(-1.9, 1.9, 13)
    ear = [CUP + V(0.42 + 0.23 * cos(p), 0.43 + 0.22 * sin(p), 0) for p in a]
    _tube(m, ear, np.full(13, 0.05), 18, 0xF6EFE2)


CUP = D + V(0.55, 1.65, 4.45)


# ---------- helpers ----------
def person(m, tau, spec, p, yaw=0.0, id=None, hands=None, **kw):
    """pose() with hands given in the body's own frame, for its size."""
    p = np.asarray(p, float)
    size, A = measure(spec).size, rot(yaw)
    if hands is not None:
        hands = [None if h is None else p + size * (A @ np.asarray(h, float)) for h in hands]
    return pose(m, tau, spec, p, yaw, hands=hands, id=id or spec.name, **kw)


def pocket(m, p, t, yaw=0.0, lean=-0.3, r=0.21):
    R = rot(yaw) @ tilt(lean)
    watch(m, np.asarray(p) + R @ V(0.02, 0.2, 0.1), R, t, r)


def reach(o, yaw, spec, h):
    return np.asarray(o, float) + measure(spec).size * (rot(yaw) @ np.asarray(h, float))


def bun(m, p, s=1.0):
    orb(m, p, (0.19 * s, 0.14 * s, 0.19 * s), "#d98a3a")
    orb(m, np.asarray(p) + up * 0.05 * s, (0.15 * s, 0.11 * s, 0.15 * s), "#f0b35c")


def moustache_twirl(t):
    return V(0.13 + 0.05 * cos(9 * t), 2.42 + 0.04 * sin(9 * t), 0.62)


# ---------- 1 hook: a fall that waits three seconds ----------
H0, H1 = 1.12, 4.12


def act_hook(m, t):
    tau = hold(t, H0, H1)
    snowfall(m, tau)
    # The teacher slips, hangs in the air, then lands on the snowball.
    slip = ease(0.45, H0 + 0.05, tau)
    down = ease(H0 + 0.05, H0 + 0.42, tau) if tau > H0 + 0.031 else 0.0
    down = down**1.4
    angle = lerp(0.0, 1.12, slip) + 0.25 * down
    x = lerp(-1.95, -1.15, sat(tau / H0)) - 0.1 * down
    y = 1.35 * slip**1.2 - 0.72 * down + 0.07 * gesture(tau, H0 + 0.42, H0 + 0.85)
    flail = sin(tau * 14) * (1 - down)
    feet = [
        (V(-0.12 - 0.05 * flail, 0.45 * slip, 0.5 * slip + 0.25 * sin(tau * 9) * (1 - slip)), None),
        (V(0.12, 0.12 * slip, 0.75 * slip - 0.25 * sin(tau * 9) * (1 - slip)), None),
    ]
    face = mood(tau, [(0, "happy"), (0.6, "shock"), (H0 + 0.5, "surprised"), (H0 + 1.0, "laugh")])

    def fall(n):
        hands = [V(-0.75 - 0.15 * slip, lerp(1.2, 2.7, slip) + 0.2 * flail, 0.2), V(0.75 + 0.15 * slip, lerp(1.2, 2.5, slip) - 0.2 * flail, 0.3)]
        return person(n, tau, teacher, (0, 0, 0), 0, feet=feet, hands=hands, expression=face)

    # Facing the camera's left, he tips over backwards to the right.
    placed(m, roll(-angle) @ rot(-pi / 2 + 0.35), V(x, y, 3.9), fall)
    # The snowball rolls under him while everything stands still.
    push = ease(1.75, 3.35, t)
    bx = lerp(-1.85, 0.65, push)
    flat = 0.42 * down
    m.ball(V(bx, 0.62 - 0.6 * flat * 0.5, 4.0), V(0.66 + 0.35 * flat, 0.62 - 0.5 * flat, 0.66 + 0.3 * flat), 24, R=roll(-(bx + 2) / 0.62) if down == 0 else rot(0.0), n=40, m=24)
    if down > 0.75:
        m.air.powder(V(0.7, 0.45, 4.1), (tau - H0 - 0.3) * 1.0, 1.4)
    # The boy.
    a, b, c = V(-2.75, 0, 4.4), V(-0.4, 0, 4.25), V(-1.55, 0, 5.2)
    o, yaw, feet, phase, going = route(t, [(1.65, 3.4, a, b, 5, 0.3, pi / 2, pi / 2), (3.45, 4.35, b, c, 4, pi / 2, -0.9, 0.15)])
    press = gesture(t, 0.9, 1.35)
    pushing = ease(1.55, 1.8, t) * (1 - ease(3.3, 3.5, t))
    up_watch = 1 - ease(1.35, 1.6, t) + ease(4.35, 4.75, t)
    left = lerp(V(-0.42, 1.12, 0.14 + 0.3 * going * cos(phase * pi)), V(-0.3, 1.75, 0.72 + 0.12 * press), up_watch)
    right = lerp(V(0.42, 1.12, 0.14 - 0.3 * going * cos(phase * pi)), V(0.05, 1.9, 0.74 + 0.1 * press), 1 - ease(1.35, 1.6, t))
    left, right = lerp(left, V(-0.25, 1.05, 0.72), pushing), lerp(right, V(0.25, 1.05, 0.72), pushing)
    face = mood(t, [(0, "neutral"), (0.55, "surprised"), (0.95, "determined"), (3.4, "smile"), (4.5, "happy")], blinks=(3.7, 5.6))
    person(m, t, hero, o, yaw, "boy", [left, right], feet=feet, bob=0.07 * sin(phase * pi) ** 2 * going, lean=0.22 * pushing,
           turn=0.6 * (1 - ease(1.6, 2, t)) + 0.35 * gesture(t, 4.0, 5.0), expression=face)
    if up_watch > 0.05:
        pocket(m, reach(o, yaw, hero, left), t, yaw)
    person(m, tau, girl, (2.0, 0, 1.6), -0.5, expression=mood(tau, [(0, "happy"), (0.7, "surprised"), (H0 + 0.9, "laugh")]),
           hands=[V(-0.3, 1.9, 0.5), V(0.3, 1.9, 0.5)])
    still(m, tau, reach(a, 0.3, hero, left) if t < 2 else o + up * 1.5, spread(t, H0, H1), o, keep=0.72)


# ---------- 2 find ----------
def act_find(m, t):
    snowfall(m, t)
    dig = 1 - ease(7.75, 8.35, t)
    o = B + V(0.35, 0, -3.3)
    lift = ease(7.8, 8.5, t)
    scoop = 0.16 * sin(t * 15) * (1 - ease(7.45, 7.6, t))
    left = lerp(V(-0.2 + scoop, 0.32 + abs(scoop), 0.95), V(-0.72, 2.75, 0.5), lift)
    right = lerp(V(0.25 + scoop, 0.32 + 0.16 - abs(scoop), 0.9), V(0.5, 1.7, 0.45), lift)
    face = mood(t, [(6, "determined"), (7.5, "surprised"), (8.3, "joy")], blinks=(6.9,))
    person(m, t, hero, o, 0.1, "boy", [left, right], bob=-0.62 * dig, lean=0.62 * dig, nod=0.12 * dig - 0.22 * lift, expression=face)
    env.bank(m, o + V(0.05, 0, 1.0), (0.75, 0.24, 0.42))
    for i in range(16):
        u = (t * 2.2 + i / 16) % 1
        if t < 7.5:
            d = 1 if i % 2 else -1
            m.ball(o + V(d * (0.3 + 1.0 * u), 0.3 + 1.5 * u - 1.9 * u * u, 0.9 + 0.2 * sin(i * 3)), 0.07 + 0.03 * sin(i), 24)
    if t > 7.5:
        pocket(m, reach(o, 0.1, hero, left) + V(0, -0.05 * dig, 0.05), 0.0, 0.1, r=0.26)
        glow = reach(o, 0.1, hero, left) + up * 0.25
        a = np.arange(26) * 2.4
        s = 0.3 + 0.35 * ((np.arange(26) / 26 + t * 0.7) % 1)
        m.air.emit(glow + np.stack((s * np.cos(a), s * np.sin(a), 0.15 + 0 * a), 1), 0.022, 0.95 * (1.2 - s / 0.65), 0, a % 1)
    still(m, t, radius=0.0)


# ---------- 3 stop: snow, people, even the bell ----------
S0 = 9.52
PEOPLE = [(teacher, V(-1.9, 0, 0.4), 0.7), (wife, V(2.35, 0, -0.6), -0.9), (girl, V(-1.15, 0.75, 1.5), 0.5), (cake_dad, V(-2.9, 0, -2.2), 1.2)]


AROUND = [(teacher, V(-2.3, 0, -1.6), 0.7), (wife, V(2.5, 0, -1.9), -0.9), (girl, V(-1.3, 0.6, -2.6), 0.4)]


def frozen_town(m, tau, people=PEOPLE):
    for i, (spec, p, yaw) in enumerate(people):
        s = sin(3.0 * tau + i)
        hands = [V(-0.8, 2.6, 0.2), V(0.8, 2.7, 0.2)] if spec is girl else [V(-0.42, 1.15, 0.15 + 0.4 * s), V(0.42, 1.15, 0.15 - 0.4 * s)]
        lift = 0.28 if spec is not girl else 0.05
        feet = [(B + p + rot(yaw) @ V(-0.17, 0.0, 0.32), None), (B + p + rot(yaw) @ V(0.17, lift, -0.35), None)]
        person(m, tau, spec, B + p, yaw, hands=hands, feet=feet, lean=0.06, expression="joy" if spec is girl else "happy" if i % 2 else "neutral")


def act_stop(m, t):
    tau = hold(t, S0, 99)
    snowfall(m, tau)
    frozen_town(m, tau)
    o = B + V(0.35, 0, -3.3)
    left = lerp(V(-0.72, 2.75, 0.5), V(-0.12, 2.0, 0.72), ease(9.25, 9.45, t))
    person(m, t, hero, o, 0.1, "boy", [left, lerp(V(0.5, 1.7, 0.45), V(0.12, 2.12, 0.72), ease(9.3, 9.5, t) * (1 - ease(9.9, 10.3, t)))],
           turn=0.55 * sin(1.7 * (t - 10)) * ease(10, 10.4, t), nod=-0.25 * ease(12.4, 13, t),
           expression=mood(t, [(9, "joy"), (9.45, "determined"), (9.85, "surprised"), (11.2, "joy")], blinks=(11.6,)))
    pocket(m, reach(o, 0.1, hero, left), 0.0, 0.1, r=0.24)
    swing = 0.62 * sin(2.6 * (tau - 9.3) + 1.1)
    top = B + V(-0.36, 3.84 + 12.6 + 1.6, -7.88)
    n = type(m)()
    env.bell(n, V(0, -1.6, 0))
    for v, i in zip(n.v, n.i):
        v = v.copy()
        R = roll(swing)
        v[:, :3], v[:, 3:6] = v[:, :3] @ R.T + top, v[:, 3:6] @ R.T
        m.v.append(v)
        m.i.append(i + m.count)
    m.count += n.count
    still(m, tau, o + V(-0.1, 2.2, 0.7), spread(t, S0), o)


# ---------- 4 yours: the bun he does not take ----------
def act_yours(m, t):
    tau = S0
    snowfall(m, tau)
    frozen_town(m, tau, AROUND)
    o = B + V(-0.35, 0, 0.9)
    baker = B + V(1.05, 0, 0.55)
    tray = reach(baker, -0.5, cake_dad, (0, 1.5, 0.85))
    open_ = gesture(t, 13.9, 15.7)
    take = ease(15.3, 15.75, t) * (1 - ease(16.1, 16.4, t))
    shake = 0.35 * sin(17 * (t - 16.1)) * gesture(t, 16.05, 16.95)
    left = lerp(V(-0.4, 1.15, 0.2), V(-1.0, 2.1, 0.45), open_)
    right = lerp(V(0.4, 1.15, 0.2), V(0.95, 2.1, 0.45), open_)
    goal = (tray + V(-0.25, 0.42, 0.1) - o) @ rot(0.25) / measure(hero).size
    person(m, t, hero, o, 0.25, "boy", [left, lerp(right, goal, take)], turn=-0.5 * gesture(t, 14, 15.1) + 0.75 * ease(15.1, 15.4, t) * (1 - ease(16.0, 16.2, t)) + shake,
           nod=0.12 * take, expression=mood(t, [(14, "joy"), (15.2, "surprised"), (16.05, "smile")], blinks=(14.6, 16.6)))
    person(m, tau, cake_dad, baker, -0.5, "baker", [V(-0.42, 1.42, 0.75), V(0.42, 1.42, 0.75)], expression="happy")
    cube(m, tray, (1.15, 0.07, 0.62), "#8d5e31", rot(-0.5))
    for i, x in enumerate((-0.36, 0.0, 0.36)):
        bun(m, tray + rot(-0.5) @ V(x, 0.15, 0.03))
    still(m, tau, awake=o)


# ---------- 5 laugh ----------
def act_laugh(m, t):
    snowfall(m, t)
    ha = (gesture(t, 16.9, 18.7) + 0.8 * gesture(t, 21.2, 22.6)) * sin(t * 19)
    seek = ease(20.35, 20.65, t)
    found = ease(21.15, 21.4, t)
    pat = 0.09 * sin(t * 17) * seek * (1 - found)
    ask = gesture(t, 18.7, 19.9)
    rest = lerp(V(0.45, 1.25, 0.3), V(0.6, 2.0, 0.62), ask)
    hand = lerp(lerp(rest, V(0.42 + pat, 3.0 + abs(pat), 0.25), seek), V(0.33, 2.5, 0.72), found)
    p = V(-0.72, 0, 4.0)
    person(m, t, granny, p, 0.42, "granny", [V(-0.55, 1.35, 0.4), hand], bob=0.05 * abs(ha), nod=-0.16 * abs(ha) + 0.1 * ask, lean=0.1 * ask,
           turn=0.35 * ask + 0.2 * sin(3 * t) * seek * (1 - found), bank=0.05 * ha,
           expression=mood(t, [(16, "laugh"), (18.65, "surprised"), (19.95, "smug"), (20.5, "squint"), (21.25, "shock"), (21.6, "laugh")], blinks=(19.4, 20.1)))
    q = V(0.88, 0, 4.15)
    left = V(-0.28, 1.72 - 0.35 * ease(19.6, 20.2, t), 0.7)
    person(m, t, hero, q, -0.5, "boy", [left, V(0.42, 1.12, 0.14)], turn=-0.25, nod=0.05 + 0.12 * gesture(t, 19.2, 20.6),
           expression=mood(t, [(16, "neutral"), (17.6, "sad"), (20.7, "surprised"), (21.4, "happy")], blinks=(17.3, 18.9, 21.0)))
    pocket(m, reach(q, -0.5, hero, left), t, -0.3)
    still(m, t, radius=0.0)


# ---------- 6 petro finds the second watch ----------
def act_petro(m, t):
    snowfall(m, t)
    a, b = V(6.9, 0, 4.4), V(4.35, 0, 5.0)
    o, yaw, feet, phase, going = route(t, [(21.7, 22.85, a, b, 5, -1.2, -1.35, 0.15)])
    bend = ease(22.8, 23.1, t) * (1 - ease(23.3, 23.75, t))
    got = ease(23.3, 23.85, t)
    show = ease(23.75, 24.1, t)
    twirl = ease(25.1, 25.4, t)
    left = lerp(V(-0.5, 1.15, 0.15 + 0.35 * going * cos(phase * pi)), V(-0.35, 0.25, 0.85), bend)
    left = lerp(left, V(-0.62, 2.35, 0.66), show * got)
    right = lerp(V(0.5, 1.15, 0.15 - 0.35 * going * cos(phase * pi)), moustache_twirl(t), twirl)
    face = mood(t, [(21, "neutral"), (22.7, "surprised"), (24.0, "joy"), (25.1, "smug")], blinks=(22.4, 24.9))
    person(m, t, PETRO, o, yaw, "petro", [left, right], feet=feet, bob=0.07 * sin(phase * pi) ** 2 * going - 0.6 * bend, lean=0.6 * bend - 0.08 * twirl,
           nod=0.1 * bend - 0.1 * twirl, turn=-0.4 * gesture(t, 23.8, 25.1), expression=face)
    spot = reach(b, 0.15, PETRO, (-0.35, 0.12, 0.95))
    hand = reach(o, yaw, PETRO, left)
    at = lerp(spot, hand, ease(23.05, 23.2, t))
    pocket(m, at, t, 0.1, lerp(-1.1, -0.15, got), r=0.24)
    env.bank(m, spot - V(0, 0.12, 0.1), (0.6, 0.16, 0.35))
    still(m, t, radius=0.0)


# ---------- 7 night: a bed in the middle of the square ----------
def act_night(m, t):
    tau = 26.0
    snowfall(m, tau)
    c = V(0, 0, 5.0)
    wake = ease(28.42, 28.8, t)
    breath = sin(2.6 * t) * (1 - wake)
    for x in (-1.95, 1.95):
        h = 1.75 if x < 0 else 1.15
        cube(m, c + V(x, h / 2, 0), (0.18, h, 1.75), "#8a5130")
        for z in (-0.8, 0.8):
            orb(m, c + V(x, h + 0.1, z), 0.14, "#d9a441")
    cube(m, c + V(0, 0.52, 0), (3.9, 0.28, 1.6), "#6b3d24")
    m.ball(c + V(0, 0.82, 0), V(1.95, 0.28, 0.86), 18, 0xF6EFE2, n=33, m=17)
    m.ball(c + V(-1.35, 1.1, 0), V(0.42, 0.2, 0.68), 18, 0xE9EEF8, R=roll(0.25), n=25, m=15)
    stretch = gesture(t, 28.7, 30.4)

    def sleeper(n):
        rest = [V(-0.45, 1.25, 0.3), V(0.45, 1.25, 0.3)]
        wide = [V(-1.0, 3.0 + 0.1 * sin(9 * t), 0.1), V(1.0, 3.0 - 0.1 * sin(9 * t), 0.1)]
        hands = [lerp(p, q, stretch) for p, q in zip(rest, wide)]
        return person(n, t, PETRO, (0, 0, 0), 0, "petro", hands, nod=-0.2 * stretch,
                      expression={"happy": 0.4, "blink": 1.0} if t < 28.45 else mood(t, [(28, "blink"), (28.5, "joy")]))

    lying = rot(pi / 2) @ tilt(-pi / 2)
    # Swing up from the pillow, turning to the camera.
    R = rot((pi / 2) * (1 - wake)) @ tilt(-pi / 2 * (1 - wake))
    if wake == 0:
        R = lying
    feet = lerp(V(1.5, 1.22, 0), V(0.35, 1.0, 0.1), wake) + up * 0.45 * sin(pi * wake)
    head, H = placed(m, R, c + feet, sleeper)
    # The blanket breathes, then slides away.
    m.ball(c + V(0.62 + 0.5 * wake, 1.12 + 0.03 * breath - 0.2 * wake, 0.05), V(1.35 - 0.45 * wake, 0.44 + 0.035 * breath - 0.2 * wake, 0.93), 18, 0xC0392B, n=41, m=23)
    if t < 28.4:
        for i in range(3):  # snore rings
            u = (t * 0.55 + i / 3) % 1
            m.air.emit(head + V(0.25 + 0.5 * u, 0.55 + 1.3 * u, 0.35), 0.1 + 0.16 * u, 0.55 * (1 - u), 2, u)
    for spec, p, yaw in [(teacher, V(-1.75, 0, 1.7), 0.9), (girl, V(1.75, 0, 2.3), -0.8), (granny, V(0.45, 0, 1.4), 0.5)]:
        s = 0.35
        person(m, tau, spec, p, yaw, hands=None if spec is granny else [V(-0.42, 1.15, 0.15 + s), V(0.42, 1.15, 0.15 - s)],
               feet=[(p + rot(yaw) @ V(-0.17, 0, 0.3), None), (p + rot(yaw) @ V(0.17, 0.1, -0.3), None)], expression="neutral")
    still(m, tau, awake=c + up * 0.4, tall=1.6 + 1.2 * wake, keep=2.0, ring=False)


# ---------- 8 fans ----------
def act_fans(m, t):
    snowfall(m, t)
    p = V(0, 0, 5.0)
    twirl = gesture(t, 30.5, 32.6)
    person(m, t, PETRO, p, 0.0, "petro", [V(-0.62, 1.45, 0.12), lerp(V(0.62, 1.45, 0.12), moustache_twirl(t), twirl)], nod=-0.12, lean=-0.08,
           turn=0.35 * sin(1.8 * (t - 30.2)), expression="smug")
    for i, (spec, q) in enumerate(zip(FANS, [V(-1.55, 0, 3.6), V(1.6, 0, 3.3), V(-1.35, 0, 6.1), V(1.4, 0, 5.0)])):
        s = t - 0.12 * i
        jump = 0.28 * abs(sin(6.3 * s))
        same = gesture(s, 31.2, 33.2)
        hands = [lerp(V(-0.7, 2.7, 0.2), V(-0.6, 1.45, 0.12), same), lerp(V(0.7, 2.7, 0.2), V(0.12 + 0.05 * cos(9 * s), 2.35, 0.6), same)]
        o = q + up * jump * (1 - same)
        yaw = -0.55 * np.sign(q[0]) * (1 - same)
        person(m, s, spec, o, yaw, hands=hands, expression=mood(s, [(30, "joy"), (31.5, "smug")]),
               feet=[(o + rot(yaw) @ V(0.17 * d, 0, 0.04), None) for d in (-1, 1)])
    still(m, t, radius=0.0)


# ---------- 9 queue ----------
Q0 = 35.68
LINE = [(girl, V(0.0, 0, 2.95)), (teacher, V(0.75, 0, 3.75)), (wife, V(1.35, 0, 4.75))]
STALL = V(-1.15, 0, 2.55)


def stall(m, tau):
    cube(m, STALL + V(0, 0.62, 0), (1.7, 1.24, 0.75), "#8a5130")
    cube(m, STALL + V(0, 1.28, 0), (1.95, 0.1, 0.95), "#c98a4b")
    for i in range(7):
        bun(m, STALL + V(-0.66 + 0.4 * (i % 4) + 0.2 * (i > 3), 1.46 + 0.2 * (i > 3), 0.12))
    person(m, tau, cake_dad, STALL + V(-0.1, 0, -0.85), 0.35, "baker", [V(-0.5, 1.55, 0.6), V(0.5, 1.75, 0.7)], expression="happy")


def line(m, tau, startled=0.0, t=0.0):
    for i, (spec, p) in enumerate(LINE):
        yaw = -2.35 if i else -1.9
        look = startled * ease(0.12 * i, 0.12 * i + 0.3, t)
        yaw, feet = pivot(p, yaw, 0.45 - 0.2 * i, sat((t - 0.12 * i) / 0.42) if startled else 0.0, measure(spec).size)
        s = 0.18 * sin(2 * tau + i)
        person(m, tau, spec, p, yaw, feet=feet, hands=[V(-0.42, 1.12, 0.14 + s), lerp(V(0.42, 1.12, 0.14 - s), V(0.3, 2.1, 0.6), look)],
               expression=mood(t, [(-1, "neutral"), (0.12 * i, "shock")]) if startled else "neutral")


def act_queue(m, t):
    tau = hold(t, Q0, 99)
    snowfall(m, tau)
    stall(m, tau)
    line(m, tau)
    a, b = V(2.35, 0, 5.9), V(-1.0, 0, 3.85)
    dash = ease(35.84, 36.12, t)
    o = lerp(a, b, dash)
    yaw = lerp(-2.6, 0.25, dash)
    tap = abs(sin(9 * t)) * (t < 35.4)
    left = lerp(V(-0.5, 1.2, 0.2), V(-0.32, 1.85, 0.72), ease(35.25, 35.55, t) * (1 - dash))
    right = lerp(V(0.55, 1.4, 0.15), V(0.16, 2.12, 0.78), dash)
    size = measure(PETRO).size
    if dash:
        _, feet = pivot(o, yaw, yaw, 0.0, size, away=dash < 1)
    else:
        yaw, feet = pivot(o, -2.4, -0.55, sat((t - 34.2) / 0.7), size)
    # Fed up, he looks back at us before he clicks.
    face = mood(t, [(32, "squint"), (34.9, "smug"), (36.05, "joy")], blinks=(33.4, 34.2))
    person(m, t, PETRO, o, yaw, "petro", [left, right], feet=feet, bob=0.03 * tap, nod=-0.05, bank=0.08 * sin(2.2 * t) * (1 - dash),
           lean=0.4 * sin(pi * dash), expression=face)
    if 35.25 < t < 35.9:
        pocket(m, reach(o, -0.55, PETRO, left), t, -0.3)
    if dash > 0.6:
        bun(m, reach(o, yaw, PETRO, right) + V(0, 0.16, 0.05), 1.25)
    still(m, tau, reach(a, -0.55, PETRO, V(-0.3, 1.9, 0.7)), spread(t, Q0), o, keep=1.05)


# ---------- 10 work ----------
W0 = 37.76
YARD = V(4.4, 0, 5.2)


def act_work(m, t):
    tau = hold(t, W0, 99)
    snowfall(m, tau)
    for p, s in [((1.1, 0.2, -1.7), (2.3, 2.4, 1.5)), ((-1.1, 0, -1.9), (1.7, 1.6, 1.3)), ((0.2, 0.2, -1.0), (1.4, 1.1, 0.9))]:
        m.ball(YARD + V(*p), V(*s), 24, n=48, m=26)
    o = YARD + V(-0.25, 0, 0.6)
    wipe = gesture(t, 36.5, 37.5)
    click = ease(37.35, 37.65, t)
    left = lerp(lerp(V(-0.55, 1.55, 0.45), V(-0.3, 3.08, 0.62), wipe), V(-0.4, 1.95, 0.75), click)
    person(m, t, PETRO, o, 0.1, "petro", [left, V(0.62, 1.75, 0.35)], bob=-0.05 + 0.03 * sin(7 * t), lean=0.08, nod=0.15 * (1 - click), bank=0.05,
           expression=mood(t, [(36, "cry"), (37.4, "smug")]))
    top = reach(o, 0.1, PETRO, (0.62, 1.95, 0.4))
    foot = o + V(0.95, 0.35, 0.65)
    m.rod(foot, top, 0.05, 18, 0x8D5E31)
    cube(m, foot - V(0, 0.12, 0), (0.62, 0.7, 0.08), "#5b6f8a", tilt(-0.12))
    if click > 0.3:
        pocket(m, reach(o, 0.1, PETRO, left), t, 0.1)
    h, H = o + up * 2.6, np.eye(3)
    still(m, tau, reach(o, 0.1, PETRO, left), spread(t, W0), o)


# ---------- 11 holiday ----------
def act_holiday(m, t):
    tau = W0
    snowfall(m, tau)
    for p, s in [((1.6, 0.2, -2.7), (2.3, 2.4, 1.5)), ((-1.6, 0, -2.9), (1.7, 1.6, 1.3))]:
        m.ball(YARD + V(*p), V(*s), 24, n=48, m=26)
    c = YARD + V(0, 0, 0.3)
    R = rot(0.95)
    for i in range(9):
        cube(m, c + R @ V(0, 0.62, 1.15 - 0.23 * i), (1.15, 0.06, 0.17), ["#f6efe2", "#d23a2e"][i % 2], R)
    for i in range(9):
        cube(m, c + R @ V(0, 0.66 + 0.17 * i, -0.78 - 0.16 * i), (1.15, 0.06, 0.19), ["#f6efe2", "#d23a2e"][i % 2], R @ tilt(0.82))
    for x in (-0.52, 0.52):
        for z in (-0.6, 1.1):
            m.rod(c + R @ V(x, 0, z), c + R @ V(x, 0.62, z), 0.05, 18, 0x8A5130)
    pole = c + V(-1.0, 0, -1.0)
    m.rod(pole, pole + up * 4.6, 0.05, 18, 0xF6EFE2)
    for i in range(8):
        a = np.linspace(i * pi / 4, (i + 1) * pi / 4, 7)
        r = np.linspace(0.02, 1.75, 6)[:, None]
        q = np.stack((r * np.sin(a), np.broadcast_to(0.55 * (1 - (r / 1.75) ** 2), (6, 7)), r * np.cos(a)), 2)
        m.add((q @ tilt(0.16).T) + pole + up * 4.35, 18, [0xD23A2E, 0xF6EFE2][i % 2], closed=False)
        m.add((q[::-1] @ tilt(0.16).T) + pole + up * 4.33, 18, [0xD23A2E, 0xF6EFE2][i % 2], closed=False)
    sip = gesture(t, 38.7, 39.8)

    def sitter(n):
        k = 0.08 * sin(3.4 * t)
        feet = [(V(-0.2, 0.23, 1.0 + k), None, tilt(-0.5)), (V(0.2, 0.23, 1.0 - k), None, tilt(-0.5))]
        h, H = person(n, t, COOL, (0, -0.05, 0), 0, "petro", [V(-0.95, 1.7, 0.1), lerp(V(0.7, 1.75, 0.55), V(0.24, 2.3, 0.72), sip)], feet=feet, bob=-0.35,
                      nod=0.25, turn=-0.75 + 0.15 * sin(1.3 * t), expression=mood(t, [(38, "smug"), (39.3, "joy")]))
        beard(n, h, H, COOL, 0.62, "#3a2a22", t)
        return h, H

    placed(m, R @ tilt(-0.62), c + R @ V(0, 0.12, -0.02), sitter)
    person(m, tau, teacher, YARD + V(-1.75, 0, -1.6), 0.8, feet=[(YARD + V(-1.85, 0, -1.4), None), (YARD + V(-1.75, 0.2, -1.9), None)],
           hands=[V(-0.5, 1.6, 0.6), V(0.5, 1.4, 0.6)], expression="cry")
    still(m, tau, awake=c + V(0, 0.8, 0), tall=1.8, keep=2.1, ring=False)


# ---------- 12 bored: the beard grows ----------
R0, R1 = 40.72, 43.0


def act_bored(m, t):
    tau = hold(t, R0, 99)
    snowfall(m, tau)
    c = V(0, 0, 5.4)
    for spec, p, yaw in [(teacher, V(-1.5, 0, 1.2), 1.0), (wife, V(1.6, 0, 0.8), -0.9)]:
        person(m, tau, spec, p, yaw, hands=[V(-0.42, 1.15, 0.5), V(0.42, 1.15, -0.2)], expression="neutral")
    grow = ease(41.1, 42.4, t)
    more = ease(43.0, 43.65, t)
    spec = PETRO if grow < 0.55 else GREY if more < 0.6 else OLD
    length = 0.62 + 0.5 * grow + 0.75 * more
    colour = "#3a2a22" if grow < 0.3 else "#5d534d" if grow < 0.6 else "#8b847e" if more < 0.35 else "#b9b3ab" if more < 0.7 else "#e9e5dd"
    # Days flicker past: he fidgets faster than anyone could.
    busy = gesture(t, 41.0, 42.6) + gesture(t, 42.95, 43.9)
    beat = np.floor(t * 7)
    fid = busy * V(sin(beat * 2.1), cos(beat * 1.7), sin(beat * 3.3))
    yawn = gesture(t, 39.85, 40.6)
    click = gesture(t, 40.45, 40.95) + gesture(t, 42.75, 43.15)
    left = lerp(V(-0.42, 1.7, 0.72), V(-0.38, 2.0, 0.82), min(1, click))
    right = lerp(V(0.45, 1.6, 0.4), V(0.2, 2.45, 0.7), yawn)
    right = lerp(right, V(-0.05, 2.2, 0.85), min(1, click))
    h, H = person(m, t, spec, c, 0.0, "petro", [left, right + 0.12 * fid], turn=0.4 * fid[0], nod=-0.15 * yawn + 0.12 * fid[1], bank=0.06 * fid[2],
                  expression=mood(t, [(39, "squint"), (39.95, "sad"), (40.55, "determined"), (41.0, "smug"), (42.6, "squint"), (43.0, "smug")], blinks=(40.3, 41.5, 42.0, 43.4)))
    beard(m, h, H, spec, length, colour, t)
    pocket(m, reach(c, 0, PETRO, left), t * (1 + 9 * busy), 0.05)
    # A second pulse for the ten years.
    r = spread(t, R0)
    still(m, tau, reach(c, 0, PETRO, left), r if t < R1 else max(60.0, r), c, keep=0.8)
    if t >= R1:
        m.uniforms["flash"] = 0.0


# ---------- 13 exit: the same moment, seen by everyone else ----------
E1 = 46.0


def act_exit(m, t):
    tau = hold(t - E1 + Q0 + 0.03 if t > E1 else Q0 + 0.03, Q0, Q0)
    tau = Q0 + 0.03 + max(0.0, t - E1)
    snowfall(m, tau)
    stall(m, tau)
    line(m, tau, 1.0 if t > 46.7 else 0.0, t - 46.9)
    a, b = V(2.9, 0, 11.4), V(2.15, 0, 6.8)
    yaw = float(np.arctan2(*(b - a)[[0, 2]]))
    o, y, feet, phase, going = route(t, [(43.4, 46.0, a, b, 8, yaw, yaw, yaw)])
    s = cos(phase * pi) * going
    h, H = person(m, t, OLD, o, y, "petro", [V(-0.5, 1.15, 0.2 + 0.25 * s), lerp(V(0.5, 1.15, 0.2 - 0.25 * s), V(0.95, 2.75, 0.2 + 0.0), gesture(t, 46.2, 47.9))],
                  feet=feet, bob=0.04 * sin(phase * pi) ** 2 * going - 0.1, lean=0.16, expression="happy")
    beard(m, h, H, OLD, 1.85, "#efebe4", t)
    still(m, tau, o + up * 1.5, 900.0 if t < E1 - 0.3 else 60 * (1 - ease(E1 - 0.3, E1 + 0.1, t)) ** 1.6, o, ring=t > E1 - 0.3)


# ---------- 14, 15 the beard, the shock ----------
def act_beard(m, t):
    snowfall(m, t)
    stall(m, t)
    line(m, t, 1.0, 5.0)
    p = V(2.15, 0, 6.8)
    look = ease(49.3, 49.9, t) * (1 - ease(50.75, 51.05, t))
    shock = ease(50.5, 50.9, t)
    lift = gesture(t, 49.7, 51.3)
    hands = [
        lerp(lerp(V(-0.55, 1.2, 0.25), V(-0.35, 1.3, 0.85), lift), V(-0.47, 2.25, 0.42), shock),
        lerp(lerp(V(0.55, 1.2, 0.25), V(0.35, 1.2, 0.85), lift), V(0.47, 2.25, 0.42), shock),
    ]
    face = mood(t, [(47, "happy"), (49.35, "surprised"), (50.5, "shock")], blinks=(48.9, 49.8, 51.35, 51.55))
    h, H = person(m, t, OLD, p, 0.0, "petro", hands, bob=-0.06 + 0.02 * shock * sin(40 * t), nod=0.3 * look - 0.05 * shock, lean=0.05, expression=face)
    beard(m, h, H, OLD, 1.95, "#efebe4", t)
    still(m, t, radius=0.0)


# ---------- 16 pause: a film, and a cup of tea ----------
P0 = 54.42


def act_pause(m, t):
    tau = hold(t, P0, 99)
    y0 = 2.05
    step = tau * 4.2
    for i, (spec, x) in enumerate([(PETRO, -0.95), (granny, 0.95)]):
        d = 1 if i else -1
        hop = 0.34 * abs(sin(step + i * 0.0))
        o = D + V(x, y0 + hop, -2.6)
        kick = sin(step)
        high = 0.12 if i else 0.32
        feet = [(o + V(-0.17, high * max(0, kick), 0.1 + 1.3 * high * max(0, kick)), None), (o + V(0.17, high * max(0, -kick), 0.1 + 1.3 * high * max(0, -kick)), None)]
        hands = [V(-0.85, 2.45 + 0.3 * kick, 0.25), V(0.85, 2.45 - 0.3 * kick, 0.25)]
        person(m, tau, spec.remix(spec.name + "-film", accessories=[a for a in spec.data["accessories"] if a["type"] != "cane"]) if i else spec,
               o, -0.25 * d, hands=hands, feet=feet, bank=0.09 * kick, expression="joy")
    pop = ease(P0, P0 + 0.12, t) * (1 + 0.25 * gesture(t, P0, P0 + 0.3))
    if pop > 0.02:
        for x in (-0.17, 0.17):
            m.box(D + V(1.55 + x, 5.35, -0.75), V(0.17 * pop, 0.62 * pop, 0.08), 42)
    # The tea has its own clock: the steam thins out and stops.
    hot = 1 - ease(56.9, 58.3, t)
    amber = np.array([0xB5, 0x5A, 0x1E]) * (0.35 + 0.65 * hot) + np.array([0x7E, 0x93, 0xA8]) * (0.65 * (1 - hot))
    r, g, b = amber.astype(int)
    m.ball(CUP + up * 0.62, V(0.4, 0.015, 0.4), 18, float(r << 16 | g << 8 | b), n=33, m=7)
    n = 46
    u = (np.arange(n) / n + t * 0.42) % 1
    a = np.arange(n) * 2.4
    q = CUP + np.stack((0.2 * np.sin(a) + 0.16 * np.sin(5 * u + 2.2 * t) * u, 0.66 + 1.75 * u * (0.45 + 0.55 * hot), 0.16 * np.cos(a)), 1)
    m.air.emit(q, 0.09 + 0.26 * u, 0.17 * hot * np.sin(pi * np.clip(u + 0.06, 0, 1)), 2, a % 1)
    if hot < 0.35:  # a little ice on what is left
        k = 1 - hot / 0.35
        for i in range(5):
            v = CUP + V(0.24 * cos(i * 1.9), 0.66, 0.22 * sin(i * 1.9))
            cube(m, v, V(0.13, 0.09, 0.13) * k, "#d5ecfa", rot(i) @ tilt(0.4 * i))
    still(m, tau, D + V(0, 4.0, -60), 58.7 * (t >= P0), CUP, 1.0, 1.2, ring=False)


# ---------- 17 alone ----------
def act_alone(m, t):
    tau = 40.0
    snowfall(m, tau)
    c = V(-7.35, 0, 1.0)
    for y, z in [(0.92, 0.0), (0.92, -0.28), (1.45, -0.5), (1.8, -0.55)]:
        cube(m, c + V(0, y, z), (2.5, 0.09, 0.24) if y < 1 else (2.5, 0.24, 0.08), "#a5673a")
    for x in (-1.05, 1.05):
        cube(m, c + V(x, 0.45, -0.12), (0.12, 0.9, 0.55), "#2a2430")
        cube(m, c + V(x, 1.35, -0.5), (0.1, 1.1, 0.08), "#2a2430")
    look = ease(59.2, 59.9, t)
    sigh = gesture(t, 60.6, 61.7)
    left = lerp(V(-0.35, 1.05, 0.7), V(-0.3, 1.5, 0.8), look)
    h, H = person(m, t, OLD, c + V(0, 0, 0.0), 0.0, "petro", [left, V(0.42, 0.85, 0.68)], bob=-0.36 - 0.04 * sigh, lean=0.1 + 0.05 * sigh, nod=0.2 * look + 0.1 * sigh,
                  turn=-0.3 * (1 - look), feet=[(c + V(-0.28, 0, 0.72), 0), (c + V(0.28, 0, 0.72), 1)],
                  expression=mood(t, [(58, "neutral"), (59.3, "sad")], blinks=(58.9, 60.2, 61.2)))
    beard(m, h, H, OLD, 1.85, "#efebe4", t, 0.2)
    pocket(m, reach(c, 0, OLD, left), t, 0.0, -0.55)
    for spec, p, yaw in [(girl, V(-5.75, 0, -3.8), -1.0), (teacher, V(-9.2, 0, -4.5), 0.8), (wife, V(-7.9, 0, -6.5), 0.2)]:
        person(m, tau, spec, p, yaw, hands=[V(-0.42, 1.15, 0.5), V(0.42, 1.3, -0.2)], expression="happy",
               feet=[(p + rot(yaw) @ V(-0.17, 0, 0.3), None), (p + rot(yaw) @ V(0.17, 0.12, -0.3), None)])
    still(m, tau, awake=c + V(0, 0.2, 0.2), tall=2.3, keep=0.95, ring=False)


# ---------- the shots ----------
def bx(*a):
    return tuple(B + V(*a))


def dx(*a):
    return tuple(D + V(*a))


SQUARE = ((0, 0, 3), 15)
SHOTS = [
    Shot("hook", 0, [(-0.5, (-0.6, 2.4, 17.2), (-0.35, 1.8, 4), 43), (1.2, (-0.4, 2.3, 16.2), (-0.25, 1.75, 4), 43), (3.0, (0.4, 2.0, 15.2), (-0.1, 1.6, 4), 42), (4.6, (0.1, 2.1, 14.2), (0.0, 1.55, 4.2), 41), (6.6, (-0.2, 2.2, 13.0), (-0.1, 1.6, 4.4), 41)], light="noon", shadow=SQUARE, sd=0.36),
    Shot("find", 6.2, [(5.8, bx(-1.0, 1.3, 4.2), bx(0.3, 1.2, -3.2), 40), (7.5, bx(-0.5, 1.5, 3.4), bx(0.35, 1.35, -3.2), 40), (8.4, bx(0.3, 1.9, 3.9), bx(0.3, 2.2, -3.2), 41), (9.8, bx(0.5, 2.0, 3.6), bx(0.3, 2.25, -3.2), 41)], light="dawn", shadow=((400, 0, -3), 16), sd=0.36),
    Shot("stop", 9.4, [(9.0, bx(0.8, 2.1, 3.8), bx(0.33, 2.2, -3.2), 41), (9.9, bx(1.0, 2.2, 4.6), bx(0.25, 2.2, -3.2), 43), (11.4, bx(1.3, 3.4, 8.8), bx(0.1, 2.0, -2.0), 47), (12.4, bx(1.6, 5.6, 9.4), bx(0.0, 2.5, -2.4), 48), (13.45, bx(2.9, 15.6, 2.2), bx(-0.2, 16.3, -7.8), 46), (14.6, bx(2.6, 15.8, 1.4), bx(-0.25, 16.5, -7.8), 44)],
         light="dawn", shadow=((400, 0, -4), 20), sd=0.24, fast=((12.3, 13.5),)),
    Shot("yours", 14.1, [(13.8, bx(-0.1, 2.3, 9.3), bx(0.15, 2.0, 0.7), 41), (15.2, bx(-0.5, 2.25, 8.6), bx(0.25, 2.0, 0.7), 41), (17.3, bx(-0.35, 2.2, 7.4), bx(0.3, 2.05, 0.7), 41)],
         light="dawn", shadow=((400, 0, 0), 15), sd=0.36),
    Shot("laugh", 16.9, [(16.5, (0.4, 2.2, 12.6), (0.1, 1.9, 4), 40), (18.6, (0.2, 2.2, 11.9), (0.06, 1.95, 4), 40), (20.3, (-0.1, 2.25, 11.0), (0.0, 2.0, 4), 40), (22.5, (-0.4, 2.3, 10.0), (-0.12, 2.05, 4), 40)],
         light="noon", shadow=SQUARE, sd=0.36),
    Shot("petro", 22.1, [(21.7, (4.9, 1.8, 12.6), (4.7, 1.8, 5), 41), (23.3, (4.3, 1.6, 11.8), (4.35, 1.6, 5), 41), (24.4, (4.0, 2.2, 10.9), (4.3, 2.15, 5), 41), (26.7, (4.1, 2.35, 9.6), (4.3, 2.25, 5), 41)],
         light="noon", shadow=((4, 0, 4), 15), sd=0.36),
    Shot("night", 26.3, [(25.9, (0.9, 5.3, 15.6), (0, 1.5, 4.5), 41), (28.2, (0.2, 4.7, 14.6), (0, 1.6, 4.5), 41), (29.0, (-0.1, 3.4, 15.0), (0.05, 2.35, 4.7), 42), (30.5, (-0.2, 3.2, 14.4), (0.1, 2.45, 4.7), 42)],
         light="night", shadow=SQUARE, sd=0.26),
    Shot("fans", 30.1, [(29.7, (0.7, 1.7, 15.4), (0, 2.0, 4.8), 40), (31.4, (0.0, 1.7, 14.6), (0, 2.0, 4.8), 40), (33.1, (-0.6, 1.8, 14.0), (0, 2.0, 4.8), 40)], light="dawn", shadow=SQUARE, sd=0.36),
    Shot("queue", 32.7, [(32.3, (2.2, 3.7, 16.6), (0.65, 1.7, 3.8), 38), (35.0, (1.7, 3.4, 15.8), (0.6, 1.75, 3.8), 38), (35.7, (1.4, 3.3, 15.5), (0.5, 1.75, 3.8), 38), (36.9, (0.2, 2.9, 13.6), (-0.3, 1.85, 3.6), 38)],
         light="noon", shadow=SQUARE, sd=0.26, rush=((35.82, 36.14),)),
    Shot("work", 36.5, [(36.1, (4.6, 2.2, 13.2), (4.55, 1.9, 5.2), 40), (38.6, (4.5, 2.2, 12.4), (4.5, 1.95, 5.2), 40)], light="noon", shadow=((4, 0, 4), 15), sd=0.36),
    Shot("holiday", 38.2, [(37.8, (5.7, 2.5, 13.6), (4.35, 2.0, 5.2), 42), (40.3, (4.7, 2.4, 12.8), (4.3, 2.0, 5.2), 42)], light="noon", shadow=((4, 0, 4), 15), sd=0.36),
    Shot("bored", 39.9, [(39.5, (0.0, 2.35, 10.2), (0, 2.1, 5.4), 38), (41.5, (0.0, 2.3, 9.9), (0, 2.05, 5.4), 38), (44.1, (0.0, 2.25, 9.6), (0, 1.95, 5.4), 38)], light="dusk", shadow=SQUARE, sd=0.36),
    Shot("exit", 43.7, [(43.3, (2.2, 4.0, 19.4), (1.35, 1.7, 5), 38), (46.0, (1.6, 3.8, 17.8), (1.0, 1.7, 5), 38), (48.6, (1.3, 3.6, 16.8), (0.95, 1.7, 5), 38)], light="noon", shadow=SQUARE, sd=0.36),
    Shot("beard", 48.2, [(47.8, (2.1, 2.75, 10.2), (2.15, 2.8, 6.8), 38), (49.0, (2.1, 2.6, 10.2), (2.15, 2.6, 6.8), 38), (50.1, (2.1, 1.6, 10.3), (2.15, 1.05, 6.8), 38), (50.75, (1.9, 2.2, 13.0), (1.75, 1.75, 6.8), 40), (51.4, (1.85, 2.2, 13.5), (1.7, 1.8, 6.8), 40)],
         light="noon", shadow=SQUARE, sd=0.2),
    Shot("wait", 51.0, [(50.6, (2.1, 2.7, 10.9), (2.15, 2.5, 6.8), 36), (51.6, (2.1, 2.75, 9.7), (2.15, 2.6, 6.8), 35), (52.8, (2.1, 2.75, 9.4), (2.15, 2.62, 6.8), 35)], light="noon", shadow=SQUARE, sd=0.2),
    Shot("pause", 52.4, [(52.0, dx(0.0, 3.6, 13.6), dx(0.0, 3.5, 0), 41), (54.9, dx(0.0, 3.6, 12.6), dx(0.05, 3.5, 0), 41), (56.2, dx(0.1, 3.8, 12.2), dx(0.1, 3.4, 0), 41), (57.4, dx(0.4, 4.6, 9.2), dx(0.55, 2.25, 4.2), 38), (58.9, dx(0.5, 4.7, 8.5), dx(0.6, 2.1, 4.3), 37)],
         light="dawn", shadow=((800, 2, 0), 14), sd=0.36),
    Shot("alone", 58.5, [(58.1, (-6.4, 2.6, 10.2), (-7.2, 2.2, 0.6), 41), (60.4, (-6.9, 2.35, 8.3), (-7.35, 1.95, 0.8), 41), (62.2, (-7.2, 2.25, 6.9), (-7.35, 1.9, 0.9), 41)], light="dusk", shadow=((-6, 0, -1), 17), sd=0.36),
]
ACTS = dict(hook=act_hook, find=act_find, stop=act_stop, yours=act_yours, laugh=act_laugh, petro=act_petro, night=act_night, fans=act_fans, queue=act_queue,
            work=act_work, holiday=act_holiday, bored=act_bored, exit=act_exit, beard=act_beard, wait=act_beard, pause=act_pause, alone=act_alone)

CLICKS = [H0, S0, Q0, W0, R0, R1]
CUES = (
    [c for x in CLICKS for c in [(x, "click"), (x + 0.02, "freeze"), (x + 0.03, "chime")]]
    + [(P0, "click"), (H1, "thaw"), (H1 + 0.36, "thump"), (E1, "thaw"), (7.55, "chime"), (8.4, "chime"), (13.35, "chime"), (23.75, "chime"), (28.5, "pass"),
       (35.98, "pass"), (41.7, "pass"), (43.35, "pass"), (50.55, "thump"), (51.1, "thump"), (9.0, "wind"), (59.0, "wind"), (60.4, "wind")]
    + [(6.3 + 0.21 * i, "step") for i in range(6)]
    + [(1.8 + 0.33 * i, "step") for i in range(5)]
    + [(21.9 + 0.23 * i, "step") for i in range(4)]
    + [(43.9 + 0.33 * i, "step") for i in range(6)]
    + [(x + 0.5 * i, "tick") for x, n in [(2.0, 4), (10.4, 8), (26.6, 4), (44.0, 4), (55.0, 6), (58.9, 5)] for i in range(n)]
)
HUSH = ((H0, H1), (S0, 14.1), (26.3, 28.45), (43.7, E1), (P0, 58.4), (58.5, 61.75))
