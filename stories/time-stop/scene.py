"""Three seconds: a boy who can stop time. Scene time equals narration time."""

from math import cos, pi, sin

import numpy as np
from engine.animation import gesture, mood, steps
from engine.camera import Shot
from engine.characters import measure, pose
from engine.characters.presets import girl, granny, hero, teacher
from engine.core import V, ease, eye3, lerp, roll, rot, sat, tilt, up
from engine.effects import slab
from engine.environments import bank, house, lantern, pine, terrain, tower
from engine.scene import Scene

START, CLICK, BACK, END = 61.8, 67.92, 70.72, 74.6


# ---------- time ----------
def world_time(t):
    """The clock of everything except the boy and the camera."""
    k = 0.03
    if t < CLICK:
        return t
    held = CLICK + k * (1 - np.exp(-(min(t, BACK) - CLICK) / k))
    return held + max(0.0, t - BACK)


HELD = world_time(BACK)  # the frozen moment
def after(t):  # real time -> world time once the clock runs again
    return HELD + (t - BACK)


# ---------- town ----------
def world(m):
    axis = np.linspace(-70, 70, 111)
    terrain(m, axis, axis, lambda x, z: 0.10 * np.maximum(-z - 16, 0) * (1 + 0.3 * np.sin(x * 0.31)))
    house(m, V(0, 0, -4), w=8, h=7, c=0.7, shop=True)
    house(m, V(-17.5, 0, -11), w=7.5, h=6.5, c=0.25)
    house(m, V(12, 0, -10), w=8, h=8, c=0.5)
    house(m, V(-7.5, 0.4, -24), w=8, h=7.5, c=0.4)
    tower(m, V(-13.2, 13.4, -27))
    rng = np.random.default_rng(11)
    for i in range(46):
        x, z = rng.uniform(-42, 34), rng.uniform(-48, -31)
        pine(m, V(x, 0.10 * (-z - 16) - 0.2, z), rng.uniform(6, 13), i)
    for i, (x, z, h) in enumerate([(-13.6, -5.5, 5.5), (-15.5, -2.5, 6.5), (-12.6, -16, 7), (-1.5, -19, 8), (6.5, -4, 5)]):
        pine(m, V(x, 0, z), h, i)
        bank(m, V(x, 0.03, z), (1.5, 0.5, 1.2))
    for x, z, a, b in [(-4.35, -2.2, 0.5, 2.2), (-4.4, -6.2, 0.55, 1.6), (-11.8, -3.4, 1.6, 1.0)]:
        bank(m, V(x, 0, z), (a, 0.42, b))
    post = V(-10.9, 0, -2.1)
    m.rod(post, post + up * 3.9, 0.06, 35)
    m.rod(post + up * 3.85, post + V(0.62, 3.85, 0), 0.04, 35)
    lantern(m, post + V(0.6, 3.42, 0))


# ---------- walking on cue ----------
def route(t, legs):
    """Walk through legs (start, end, from, to, steps, yaw before, yaw while walking, yaw after)."""
    now = next((l for l in reversed(legs) if t >= l[0]), legs[0])
    a, b, p, q, n, y0, ym, y1 = now
    p, q = np.asarray(p, float), np.asarray(q, float)
    u = sat((t - a) / (b - a))
    phase = n * (0.35 * u + 0.65 * u * u * (3 - 2 * u))
    index = legs.index(now) * 100

    def share(j):
        return 0.0 if j <= 0 else 1.0 if j >= n - 1 else (j + 0.5) / n

    def yaw_of(j):
        return y0 if j <= 0 else y1 if j >= n - 1 else ym

    def at(j, d):
        return lerp(p, q, share(j)) + rot(yaw_of(j)) @ V(0.17 * d, 0, 0)

    feet = [
        (f, None if k is None else k + index, *r)
        for f, k, *r in steps(phase, at, heading=lambda j: yaw_of(j))
    ]
    # Follow the planted feet so the hips never leave the legs behind.
    body = 0.5 * (feet[0][0] + feet[1][0]) * V(1, 0, 1)
    yaw = lerp(lerp(y0, ym, ease(0, 1.4, phase)), y1, ease(n - 1.6, n, phase))
    going = sin(pi * u) ** 0.5 if 0 < u < 1 else 0.0
    return body, yaw, feet, phase, going


# ---------- props ----------
def watch(m, p, R, t, r=0.21):
    """Brass pocket watch: face along local +Z."""
    F = R @ tilt(pi / 2)
    m.shape(p, np.array([0.01, 0.86, 1, 1, 0.86, 0.01]) * r, [-0.05, -0.05, -0.025, 0.025, 0.05, 0.05], 48, R=F, n=33)
    m.ball(p + R @ V(0, 0, 0.045), (0.8 * r, 0.8 * r, 0.02), 57, R=R, n=29)
    for a, l, w in [(-t * 2 * pi / 3, 0.62, 0.012), (0.9, 0.42, 0.018)]:
        d = R @ roll(a)[:, 1]
        c = p + R @ V(0, 0, 0.072)
        m.rod(c, c + d * l * r, w, 35, n=7)
    m.rod(p + R @ V(0, r, 0), p + R @ V(0, r + 0.07, 0), 0.035, 48)
    m.ball(p + R @ V(0, r + 0.09, 0), 0.05, 48)


ROOF = 0.48
DOWN = V(-cos(ROOF), -sin(ROOF), 0)
EDGE = V(-4.72, 7.62, -1.2)
G = 25.0
DROP = CLICK - 0.47  # the lump leaves the eave
LAND_Y = 0.42


def fall(tau):
    """Roof lump: rests, creeps down the slope, drops off the eave."""
    if tau <= DROP:
        u = sat((tau - 64.04) / (DROP - 64.04))
        return EDGE - DOWN * 1.9 * (1 - u**1.7)
    s = tau - DROP
    p = EDGE + V(-1.35 * s, -1.1 * s - 0.5 * G * s * s, 0)
    return p


HIT = next(x for x in np.arange(DROP, DROP + 2, 0.002) if fall(x)[1] < LAND_Y)
SPOT = fall(HIT) * V(1, 0, 1)

rng = np.random.default_rng(5)
CRUMBS = [
    (rng.uniform(0.02, 0.36), rng.normal(0, 1, 3) * V(0.42, 0.1, 0.5), rng.uniform(0.05, 0.17), rng.uniform(0, 6, 2), int(rng.integers(129)))
    for _ in range(46)
]


def lump(m, tau):
    p = fall(tau)
    R = roll(ROOF * (1 - 0.7 * ease(DROP, DROP + 0.4, tau) - 0.3 * ease(HIT - 0.12, HIT + 0.05, tau)))
    squash = ease(HIT, HIT + 0.09, tau)
    if tau > HIT:
        p = SPOT + up * lerp(LAND_Y, 0.16, squash)
    # It bursts into a heap: the pieces drop outwards, the middle stays a mound.
    apart = V(1 + 1.0 * squash, 1 - 0.8 * squash, 1 + 0.9 * squash)
    grow = V(1 + 0.12 * squash, 1 + 0.1 * squash, 1 + 0.12 * squash)
    parts = [((0, 0, 0), (0.82, 0.46, 0.92)), ((0.42, 0.12, 0.3), (0.5, 0.4, 0.52)), ((-0.42, 0.06, -0.3), (0.52, 0.42, 0.56)),
             ((-0.2, 0.22, 0.36), (0.44, 0.34, 0.42)), ((0.25, -0.12, -0.45), (0.46, 0.36, 0.44))]
    for c, r in parts:
        m.ball(p + R @ (V(*c) * apart), V(*r) * grow, 24, R=R, n=44, m=26)
    for lag, off, size, spin2, i in CRUMBS:
        s = tau - lag
        if s < DROP - 0.5:
            continue
        q = fall(s) + off * (0.55 + 1.2 * lag)
        land = 0.45 * size
        if q[1] < land:
            q[1] = land
            q += off * V(1.5, 0, 1.5) * 0.6
        turn_ = min(s, HIT) * 5
        slab(m, i, q, size * V(1, 0.7, 0.9), rot(spin2[0] + turn_) @ tilt(spin2[1] + turn_))
    # Fine snow torn off behind it; it hangs in the air while time stands still.
    n = np.random.default_rng(21).normal(size=(3, 150))
    lag = np.linspace(0.0, 0.5, 150)
    s = tau - lag
    live = (s > DROP - 0.25) & (s < HIT)
    if live.any():
        path = np.array([fall(x) for x in s[live]])
        m.air.emit(path + (n[:, live] * (0.26 + 0.6 * lag[live])).T, 0.018 + 0.035 * abs(n[0, live]), 0.85, 0, lag[live])
        m.air.emit(path[::4] + 0.3 * n[:, live].T[::4], 0.34 + 0.5 * lag[live][::4], 0.2, 1, lag[live][::4] * 2)
    if tau > HIT:
        m.air.powder(SPOT + up * 0.25, (tau - HIT) * 0.85, 1.75)


def snowfall(m, tau):
    """Big slow flakes, fixed in the world when tau stops."""
    a, b, c, d, e = np.random.default_rng(128).random((5, 900))
    span = 15
    pos = np.stack((a * span + 0.4 * tau + 0.2 * np.sin(tau * 1.3 + 6 * d), b * span - 1.25 * tau, c * span + 0.13 * tau), 1)
    m.air.emit(m.eye + (pos - m.eye) % span - span / 2, 0.016 + 0.034 * d**2, 0.6 + 0.4 * e, 0, e)


# ---------- the rescue ----------
LANE = V(-5.55, 0, -1.2)  # where the lump would hit
PULL = V(-1.95, 0, 0.25)  # one step aside
HOME = V(-8.0, 0, 0.35)
BESIDE = LANE + V(-1.12, 0, 0.12)
TOWARD = float(np.arctan2(*(BESIDE - HOME)[[0, 2]]))

BOY = [
    (START - 2, START - 1, HOME, HOME, 2, 0.05, 0.05, 0.05),
    (68.14, 69.34, HOME, BESIDE, 5, 0.05, TOWARD, pi / 2),
    (69.58, 70.5, BESIDE, BESIDE + PULL, 4, pi / 2, pi / 2, 0.12),
]


def pulled(t):
    return ease(69.62, 70.36, t)


def boy(m, t):
    o, yaw, feet, phase, going = route(t, BOY)
    size = measure(hero).size
    A = rot(yaw)
    face = mood(t, [(0, "happy"), (63.7, "surprised"), (67.3, "determined"), (68.5, "smile"), (69.55, "determined"),
                    (70.55, "neutral"), (71.0, "smug")], blinks=(62.7, 66.2, 71.9, 73.4))
    # Look at the watch, up at the roof, down with the lump, at granny, then innocently away.
    up_look = ease(63.55, 64.1, t) * (1 - ease(67.2, 67.7, t))
    away = ease(70.6, 71.0, t)
    turn = 0.75 * ease(63.3, 64.0, t) * (1 - ease(68.05, 68.4, t)) - 0.5 * away + 0.32 * gesture(t, 72.7, 73.9)
    nod = 0.13 * (1 - ease(63.2, 63.7, t)) - 0.42 * up_look - 0.24 * away * (1 - gesture(t, 72.7, 73.9))
    turn -= 0.6 * ease(68.5, 68.8, t) * (1 - ease(70.2, 70.5, t))
    swing = cos(phase * pi) * going
    base = [o + size * (A @ V(0.42 * d, 1.12, 0.14 + 0.4 * d * swing)) for d in (-1, 1)]
    raised = o + size * (A @ V(-0.3, 1.72, 0.74))
    press = gesture(t, CLICK - 0.24, CLICK + 0.2)
    lift = 1 - ease(68.2, 68.6, t)
    left = lerp(base[0], raised + size * (A @ V(0, 0.2 * ease(67.2, 67.7, t), 0.2 * press)), lift)
    right = lerp(base[1], raised + size * (A @ V(0.24, 0.16 + 0.1 * press, 0.02)), ease(67.0, 67.5, t) * lift)
    grip = ease(69.3, 69.58, t) * (1 - ease(70.36, 70.6, t))
    g = LANE + PULL * pulled(t)
    left = lerp(left, g + V(-0.36, 1.62, 0.36), grip)
    right = lerp(right, g + V(-0.36, 1.62, -0.32), grip)
    # Hands behind the back: nothing to see here.
    for i, d in enumerate((-1, 1)):
        behind = o + size * (A @ V(0.2 * d, 1.22, -0.42))
        if i:
            right = lerp(right, behind, ease(70.55, 70.95, t))
        else:
            left = lerp(left, behind, ease(70.55, 70.95, t))
    h, H = pose(m, t, hero, o, yaw, turn=turn, nod=nod, feet=feet, hands=[left, right],
                bob=0.07 * sin(phase * pi) ** 2 * going, lean=0.05 * going - 0.16 * grip, expression=face, id="boy")
    show = lift * (1 - ease(68.2, 68.5, t))
    if show > 0.02:
        W = rot(yaw - 0.1) @ tilt(-0.35)
        watch(m, left + W @ V(0.02, 0.2, 0.1), W, t if t < CLICK else 0.0)
    m.air.breath(h, H, t)
    return left


def boy_at(t):
    return route(t, BOY)[0]


def babusia(m, t, tau):
    """Frozen in mid-step at LANE, carried aside like a statue, then startled."""
    stride, cadence = 0.4, 2.3
    halt = 10.5  # phase of the frozen moment
    phase = halt + (tau - HELD) * cadence
    stop = halt + 1.5
    phase = min(phase, stop)
    k = pulled(t)
    shift = PULL * k
    rock = 0.09 * sin(3 * pi * k) * (1 - k)
    origin = LANE - V(0, 0, 1) * halt * stride
    turn_to = after(71.05)

    def at(j, d):
        j = min(j, stop - 1)
        return origin + V(0.16 * d, 0, (j + 0.5) * stride) + shift

    held = 0 < k < 1
    hop = 0.3 * gesture(tau, HIT - 0.02, HIT + 0.42)
    feet = [
        (f * V(1, 0.4, 1) + up * hop, None if a is None or held or hop > 0.001 else int(a) + 1000 * (k >= 1) + 500 * (tau > HIT))
        for f, a, *_ in steps(phase, at)
    ]
    o = origin + V(0, 0, phase * stride) + shift + up * hop
    fright = ease(HIT - 0.02, HIT + 0.1, tau)
    calm = ease(after(71.75), after(72.15), tau)
    face = mood(tau, [(0, "happy"), (after(70.8), "shock"), (after(72.0), "squint"), (after(73.0), "angry")],
                blinks=(63.2, 65.4, after(71.85), after(73.7)))
    # First at the snow on her other side, then slowly at the boy.
    turn = 1.0 * ease(turn_to, turn_to + 0.25, tau) * (1 - calm) - 0.82 * calm
    swing = cos(phase * pi) * (phase < stop)
    size = measure(granny).size
    hands = [
        o + size * V(-0.52, 1.34 + 0.05 * swing, 0.42),
        o + size * lerp(V(0.5, 1.2, 0.12 + 0.32 * swing), V(0.72, 2.15, 0.35), fright * (1 - calm)),
    ]
    pose(m, tau, granny, o, 0.0, turn=turn, nod=0.05 + 0.1 * calm, bank=rock + 0.05 * swing, lean=0.09 * (1 - fright),
         feet=feet, hands=hands, bob=0.05 * sin(phase * pi) ** 2, expression=face, id="granny")


def passers(m, tau):
    """Two people down the lane; a snowball stops halfway between them."""
    for spec, p, yaw, name in [(girl, V(-6.75, 0, -9.6), -1.35, "girl"), (teacher, V(-9.7, 0, -9.0), 0.5, "teacher")]:
        size = measure(spec).size
        hands = None
        if name == "girl":
            throw = ease(HELD - 0.55, HELD - 0.2, tau)
            hands = [None, p + size * (rot(yaw) @ lerp(V(0.55, 2.2, -0.35), V(0.3, 1.9, 0.95), throw))]
            face = mood(tau, [(0, "happy"), (after(71.0), "laugh")])
        else:
            hit = gesture(tau, HELD + 0.16, HELD + 0.6)
            face = mood(tau, [(0, "neutral"), (HELD + 0.18, "surprised")])
        pose(m, tau, spec, p, yaw, hands=hands, expression=face, id=name, bank=0 if name == "girl" else -0.2 * hit)
    a, b = V(-7.6, 2.4, -9.4), V(-9.4, 3.4, -8.6)
    u = (tau - (HELD - 0.2)) / 0.38
    if u < 1:
        q = lerp(a, b, max(u, 0)) + up * 0.7 * max(u, 0) * (1 - max(u, 0))
        m.ball(q, 0.15, 24)
    else:
        m.air.powder(b, (u - 1) * 0.5, 0.5)


def animate(m, t):
    tau = world_time(t)
    if m.shot != "rescue":
        return
    snowfall(m, tau)
    lump(m, tau)
    babusia(m, t, tau)
    passers(m, tau)
    hand = boy(m, t)
    # The wave leaves the watch, crosses the town, and is called back when time restarts.
    out = max(0.0, t - CLICK)
    radius = 0.0 if t < CLICK else min(900.0, 26 * out + 260 * out**3)
    if t > BACK - 0.3:
        radius = 60 * (1 - ease(BACK - 0.3, BACK + 0.06, t)) ** 1.6
    centre = hand if t < 69 else BESIDE + PULL + up * 1.6
    m.uniforms.update(tm=tau, halt=(*centre, radius), awake=(*boy_at(t), 2.9), awakeR=lerp(1.0, 0.6, ease(68.3, 69.0, t)))


rescue = Shot(
    "rescue",
    START,
    [
        (61.3, (-8.25, 2.05, 5.7), (-7.75, 2.2, 0.3), 40),
        (63.0, (-8.35, 1.95, 6.6), (-7.5, 2.5, 0.2), 42),
        (64.5, (-8.6, 1.75, 9.2), (-5.75, 5.0, -0.9), 57),
        (66.0, (-8.5, 1.8, 9.4), (-6.0, 4.5, -1.0), 56),
        (67.92, (-8.1, 1.95, 8.7), (-6.75, 3.0, -0.6), 51),
        (69.3, (-6.4, 2.2, 7.6), (-6.45, 2.85, -0.8), 49),
        (70.6, (-5.8, 2.35, 7.0), (-7.05, 2.5, -0.8), 49),
        (71.4, (-6.0, 2.4, 6.6), (-7.75, 2.35, -0.8), 48),
        (73.2, (-7.0, 2.35, 5.3), (-8.1, 2.3, -0.8), 45),
        (75.2, (-7.2, 2.35, 4.9), (-8.12, 2.3, -0.8), 45),
    ],
    light="dawn",
    shadow=((-6, 0, -3), 17),
    sd=0.3,
    fast=((67.3, 67.95), (70.7, 71.15)),
)
waiting = Shot("rest", 0, [(0, (-8, 2.4, 9), (-6, 3, -1), 50), (61.8, (-8, 2.4, 9), (-6, 3, -1), 50)], light="dawn", shadow=((-6, 0, -3), 17))

scene = Scene(
    length=END,
    shots=[waiting, rescue],
    world=world,
    animate=animate,
    cast=(hero, granny),
    cues=[(63.9, "rumble"), (CLICK, "click"), (CLICK + 0.02, "freeze"), (CLICK + 0.03, "chime")]
    + [(68.55 + 0.5 * i, "tick") for i in range(4)]
    + [(68.14 + 0.24 * i, "step") for i in range(1, 6)]
    + [(BACK, "thaw"), (BACK + HIT - HELD, "thump"), (73.45, "chime")],
    hush=((CLICK, BACK),),
)
