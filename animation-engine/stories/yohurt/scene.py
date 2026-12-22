"""Йогурт для Сутіні. An original lantern academy, 23 shots keyed to words.json."""
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import engine.environments as env
from engine.animation import steps, walk
from engine.camera import Shot
from engine.characters import DETAIL, SOLID, _slab, _tube, measure, pose
from engine.characters.presets import halia, hero
from engine.core import V, ease, eye3, lerp, roll, rot, tilt, up
from engine.scene import Scene
from props import GLOW, PORTAL, SHADER, _ink, chip, chips_bag, fridge, lamp, moved, sutin, yogurt

K = V(300, 0, 0)  # the kitchen lives far away from the academy
TOWER = V(0, 17.2, -36)

# ---------- cast ----------
ty = hero.remix("Ty", head={"hair": {"style": "spiky", "color": "#b9511c"}}, face={"extras": ["freckles"]},
                clothes={"top": {"type": "hoodie", "color": "#f2b632", "dark": "#b87a1c", "light": "#ffd873", "pattern": {"band": False, "emblem": "none", "cuffs": False}},
                         "bottom": {"type": "trousers", "color": "#2f7f86", "light": "#58a6a8"},
                         "shoes": {"type": "shoes", "color": "#ff7fae", "sole": "#ffd3e2"}}, accessories=[])
zlata = hero.remix("Zlata", body={"torso": .27, "thigh": .25, "shin": .24},
                   head={"shape": "circle", "skin": "#c98d5e", "skinLight": "#e6b98f", "skinShade": "#8a5a52", "hair": {"style": "twobuns", "color": "#2a1f3d"}},
                   clothes={"top": {"type": "dress", "color": "#9a6fe0", "dark": "#5e3f9e", "light": "#c3a2f5", "pattern": {"band": False, "emblem": "star", "cuffs": False}},
                            "bottom": {"type": "none", "length": .26, "flare": .09}, "shoes": {"type": "boots", "color": "#4fc3a1"}},
                   accessories=[{"type": "scarf", "color": "#ffd23f"}])
orest = hero.remix("Orest", body={"torso": .34, "thigh": .33, "shin": .33, "torsoW": .95},
                   head={"shape": "egg", "hair": {"style": "curls", "color": "#241a22"}}, face={"brows": "bushy"},
                   clothes={"top": {"type": "vyshyvanka", "color": "#fbf3e2", "dark": "#cdbb98", "light": "#ffffff", "pattern": {"panel": True, "cuffs": True, "band": False, "emblem": "none"}},
                            "bottom": {"type": "sharovary", "color": "#a8324a"}, "shoes": {"type": "boots", "color": "#e8a12a"}},
                   accessories=[{"type": "cape", "color": "#1fa08c", "length": .72}])
dzvina = halia.remix("Dzvina", accessories=[{"type": "panama", "color": "#e39a3b", "band": "#31566e"}, {"type": "cane"}],
                     clothes={"top": {"type": "jacket", "color": "#c9573a"}, "bottom": {"type": "skirt", "color": "#31566e"}})


def pupil(name, hair, tone, coat, scarf, skin="#f2d9b8", shape="bean", **more):
    return hero.remix(name, body={"torso": .27, "thigh": .24, "shin": .24}, head={"shape": shape, "skin": skin, "hair": {"style": hair, "color": tone}},
                      clothes={"top": {"type": "hoodie", "color": coat, "pattern": {"band": False, "emblem": "none", "cuffs": False}},
                               "bottom": {"type": "trousers", "color": "#4a4668"}, "shoes": {"type": "boots", "color": "#5a3a2a"}},
                      accessories=[{"type": "scarf", "color": scarf}], **more)


crowd = (pupil("Pavlo", "short", "#5a3a22", "#4f8fd6", "#ffd23f", shape="square"),
         pupil("Yarka", "ponytail", "#d98a2b", "#e0604c", "#7fd6c0", shape="circle"),
         pupil("Musa", "curls", "#1d1512", "#58a86a", "#ff9d5c", skin="#8a5638", shape="egg"),
         pupil("Lina", "bob", "#3b2b57", "#e58ab8", "#8fb8ff", skin="#e9c39c", shape="wide"),
         pupil("Tymko", "tufts", "#8a4b22", "#7b6bd0", "#ffef9a", shape="circle"))
CAST = (ty, zlata, orest, dzvina, *crowd)


# ---------- world ----------
def ground(x, z):
    hill = 4.6 * np.clip((-z - 23) / 9, 0, 1) ** 2 * (3 - 2 * np.clip((-z - 23) / 9, 0, 1))
    far = np.maximum(np.hypot(x, z + 14) - 38, 0)
    return hill + 0.16 * far * (1 + 0.3 * np.sin(x * 0.19 + z * 0.13)) - 0.02


def world(m):
    axis = np.linspace(-120, 120, 170)
    env.terrain(m, axis, axis - 20, ground)
    real_bell, env.bell = env.bell, lambda *a, **k: None  # the academy bell swings, so it is drawn in animate()
    try:
        env.tower(m, TOWER)
        env.tower(m, V(-14, 11.8, -33))
        env.tower(m, V(14.5, 13.2, -35))
    finally:
        env.bell = real_bell
    env.house(m, V(-11.5, 0, -19), 8, 7, .3)
    env.house(m, V(11.5, 0, -20), 8.6, 7.6, .8)
    rng = np.random.default_rng(11)
    for i in range(120):
        a, r = rng.uniform(0, 2 * pi), rng.uniform(23, 60)
        x, z = r * sin(a), r * cos(a) - 8
        if abs(x) < 20 and z < -10 or (abs(x) < 7 and z > 0):
            continue
        env.pine(m, V(x, float(ground(x, z)) - .1, z), rng.uniform(5, 11), i)
    for i in range(18):
        a = i / 18 * 2 * pi
        x, z, h = 105 * sin(a), 105 * cos(a) - 20, rng.uniform(24, 46)
        q = env.lathe([1, .82, .55, .3, .12, .01], [0, .18, .42, .68, .87, 1], 15)
        q[:, :, [0, 2]] *= (1 + rng.uniform(-.16, .16, (6, 15)))[:, :, None]
        q[:, -1] = q[:, 0]
        m.add(q * V(30, h, 30) + V(x, 0, z), 21, rng.uniform(.3, .7), uv=q)
    # Lamp posts round the courtyard, bunting posts and snow banks.
    for x, z in ((-5.2, -6), (5.2, -6), (-6.6, 1.5), (6.6, 1.5), (-5.4, -12), (5.4, -12), (-2.4, -17.5), (2.4, -17.5)):
        m.rod(V(x, 0, z), V(x, 3.5, z), .09, 35)
        m.rod(V(x, 3.5, z), V(x * .86, 3.62, z), .06, 35)
        env.lantern(m, V(x * .86, 3.12, z))
        env.bank(m, V(x, 0, z), (.7, .28, .7))
    for x, z, s in ((-8, -3, 1.5), (8.4, -4, 1.7), (-9, 6, 2), (9, 5, 1.8)):
        env.bank(m, V(x, 0, z), (1.7 * s, .55 * s, 1.2 * s))
    # Kitchen.
    wall, tile = _ink("#ffd9a0"), _ink("#e98d6a")
    m.box(K + V(0, -.1, 1), (14, .2, 9), SOLID, _ink("#d8b48a"))
    for i in range(-7, 7):
        for j in range(-3, 5):
            if (i + j) % 2:
                m.box(K + V(i + .5, .005, j), (.98, .02, .98), SOLID, _ink("#f3dfc0"))
    m.box(K + V(0, 4, -1.9), (14, 8.4, .2), SOLID, wall)
    m.box(K + V(0, .3, -1.75), (14, .6, .12), SOLID, tile)
    m.box(K + V(-1.7, 4.3, -1.75), (2.1, 2.3, .1), SOLID, _ink("#ffffff"))
    m.box(K + V(-1.7, 4.3, -1.7), (1.8, 2.0, .1), SOLID, _ink("#7cc6f2"))
    m.box(K + V(-1.7, 4.3, -1.65), (.08, 2.0, .1), SOLID, _ink("#ffffff"))
    m.box(K + V(-3.4, 1.2, -1.2), (3.2, 2.4, 1.3), SOLID, _ink("#4f9aa8"))
    m.box(K + V(-3.4, 2.46, -1.2), (3.4, .14, 1.45), SOLID, _ink("#fff3dc"))
    m.shape(K + V(-2.6, 2.53, -1.1), [.01, .2, .26, .2, .22], [0, 0, .25, .5, .55], SOLID, _ink("#d23a2e"))
    for i in range(5):
        a = i * 1.26
        m.ball(K + V(-2.6 + .22 * sin(a), 3.35 + .1 * cos(a * 2), -1.1 + .1 * cos(a)), (.17, .34, .1), SOLID, _ink("#5aa84f"), R=roll(-.5 * sin(a)))


# ---------- helpers ----------
def mood(t, track, blinks=(), fade=8 / 30):
    """engine.animation.mood that also takes blends such as {"sad": .5, "smile": .5}."""
    as_mix = lambda e: {e: 1.0} if isinstance(e, str) else e
    mix = dict(as_mix(track[0][1]))
    for start, e in track[1:]:
        k = ease(start, start + fade, t)
        mix = {n: w * (1 - k) for n, w in mix.items()}
        for n, w in as_mix(e).items():
            mix[n] = mix.get(n, 0) + k * w
    mix = {n: w for n, w in mix.items() if w > 1e-4}
    return {**mix, "blink": max((1 - ease(.04, .1, abs(t - b)) for b in blinks), default=0)}


def at(o, yaw, x, y, z):
    return np.asarray(o, float) + rot(yaw) @ V(x, y, z)


def slippers(m, o, yaw, tap=0.0):
    for d in (-1, 1):
        m.ball(at(o, yaw, .194 * d + .06 * d, .2 + .06 * tap * (d > 0), .22), .1, SOLID, _ink("#fff6fb"), n=13, m=9)


def planted(spec, x, z, yaw):
    """Feet that stay put while the body above them shakes or turns."""
    k = .194 * measure(spec).size
    return [(at((x, 0, z), yaw, k * d, 0, .056 * d), 0, rot(yaw)) for d in (-1, 1)]


def stand(m, t, spec, o, yaw=0, hands=None, cup=False, lit=None, pin=None, **kw):
    """pose() with props. hands: local (x, y, z) per side, None hangs down. pin: (x, z, yaw) of the feet."""
    if pin:
        kw["feet"] = planted(spec, *pin)
    H = None if hands is None else [None if h is None else at(o, yaw, *h) for h in hands]
    out = pose(m, t, spec, V(*o), yaw, hands=H, **kw)
    if spec is ty:
        slippers(m, *((V(pin[0], 0, pin[1]), pin[2]) if pin else (o, yaw)))
        if cup:
            yogurt(m, H[0] + up * .27 + rot(yaw) @ V(0, 0, .1), 1.05, rot(yaw))
    if lit is not None:
        lamp(m, H[1], lit, .95, "#e8a12a" if spec is orest else "#2b2540", .07 * sin(3 * t))
    return out


def fly(m, t, spec, hip, R, kick=0.0, hands=None, cup=False, **kw):
    """Airborne pose: legs follow the body matrix R = rot @ tilt."""
    b = measure(spec)
    leg = .88 * (b.thigh + b.shin)
    lean, yaw = kw.pop("lean", 0), kw.pop("yaw", 0)
    feet = []
    for d in (-1, 1):
        s = kick * sin(9 * t + d * 1.4)
        feet.append((hip + R @ V(.26 * d, -leg * cos(s), leg * .5 * sin(s) + .12), None, R))
    H = None if hands is None else [hip + R @ V(*h) for h in hands]
    out = pose(m, t, spec, hip - up * b.hip, yaw, lean=lean, feet=feet, hands=H, **kw)
    if cup:
        yogurt(m, H[0] + R @ V(0, .27, .1), 1.05, R)
    for d, f in zip((-1, 1), feet):
        m.ball(f[0] + R @ V(.06 * d, .2, .22), .1, SOLID, _ink("#fff6fb"), n=13, m=9)
    return out


def sparks(m, o, t, n=14, r=1.6, size=.05, k=GLOW, seed=3, rise=.6):
    a, b, c, d = np.random.default_rng(seed).random((4, n))
    for i in range(n):
        u = (d[i] + t * (.35 + .3 * c[i])) % 1
        w = 2 * pi * a[i] + 1.4 * t
        p = np.asarray(o) + V(r * (.4 + .6 * b[i]) * cos(w), rise * (2 * u - 1), r * (.4 + .6 * b[i]) * sin(w))
        m.ball(p, size * sin(pi * u) + .004, k, n=7, m=5)


def swing_bell(m, t, start=57.45):
    i = len(m.v)
    env.bell(m, V(0, -1.61, 0))
    m.rod(V(0, -.2, 0), V(0, 1.0, 0), .05, 35)
    amp = .55 * ease(start - .3, start + .3, t)
    moved(m, i, roll(amp * sin(5.2 * (t - start))), TOWER + V(-.2, 4.4, .3), 1.15)


def pupils(m, t, spots, face="neutral", lit=1.0, cheer=0.0, look=None):
    for i, (x, z, yaw) in enumerate(spots):
        c = crowd[i % 5]
        bob = .3 * cheer * abs(sin(6.5 * t + i * 1.3))
        y = 2.0 + 1.0 * cheer + .1 * sin(7 * t + i)
        on = lit[i] if isinstance(lit, (list, tuple)) else lit
        f = [(V(x, 0, z) + rot(yaw) @ V(.18 * d, bob, .05 * d), None if bob > .02 else 0, rot(yaw)) for d in (-1, 1)]
        H = [at((x, bob, z), yaw, -.7, y, .3) if cheer else None, at((x, bob, z), yaw, .5, 1.45 + 1.2 * cheer, .55)]
        pose(m, t + i, c, V(x, bob, z), yaw, feet=f, hands=H, expression=face, id=f"{c.name}{i}", turn=0 if look is None else look)
        lamp(m, H[1], on, .85, "#2b2540", .1 * sin(4 * t + i))


def night_air(m, t, count=420):
    m.air.snow(m.eye, t, count=count)


# ---------- shots ----------
def s_fridge(m, t):
    door = ease(.62, 1.02, t)
    pull = ease(1.75, 2.35, t)
    fridge(m, K + V(1.25, 0, 0), -.62, door)
    face = mood(t, [(0, "neutral"), (.8, "happy"), (1.75, "shock")], blinks=(.35,))
    o = K + V(-.95, 0, .55)
    if t < 1.8:
        reach = ease(.25, .6, t) * (1 - ease(.72, .95, t))
        grab = ease(1.1, 1.4, t)
        back = ease(1.45, 1.7, t)
        grip = V(1.25, 0, 0) + rot(-.62) @ (V(.98, 0, .62) + rot(1.95 * door) @ V(-1.75, 2.15, .42)) - V(-.95, 0, .55)
        right = lerp(V(.5, 1.3, .3), rot(1.05).T @ grip, reach)
        left = lerp(lerp(V(-.5, 1.2, .3), V(.1, 1.75, 1.1), grab), V(-.55, 1.85, .7), back)
        stand(m, t, ty, o, 1.05, hands=(left, right), cup=t > 1.4, expression=face, turn=-.35)
    else:
        R = rot(1.05) @ tilt(1.15 * pull)
        hip = o + V(1.3 * pull, 1.4 + .9 * pull, -.3 * pull)
        fly(m, t, ty, hip, R, kick=.6, yaw=1.05, lean=1.15 * pull, hands=((-.5, 1.1, .75), (.55, 1.6, .6)), cup=True, expression=face, turn=-.3)
    if t > .8:
        r = np.random.default_rng(4).random((26, 4))
        for a, b, c, d in r:
            u = (d + t * 1.1) % 1
            p = K + V(1.1, 2.2, .7) + V(-2.6 * u + (a - .5), (b - .5) * 3.2, 2.4 * u * c)
            m.ball(p, .05 * (1 - u) + .015, GLOW if a > .5 else 81, n=7, m=5)


def s_fall(m, t):
    land = 3.95
    fridge(m, V(-1.2, 23.5, -3), .5, 1, 1.0, R=rot(.5) @ roll(.25))
    face = mood(t, [(2.3, "shock"), (4.12, "surprised"), (4.35, "joy")])
    if t < land:
        u = max(0.0, (t - 2.35) / (land - 2.35))
        a = 5.2 * u
        hip = V(-.8 * (1 - u), 1.0 + 23 * (1 - u ** 1.35), .3 * u)
        fly(m, t, ty, hip, rot(.3) @ tilt(a), kick=.8, yaw=.3, lean=a, hands=((-.7, 1.7, .4), (.75, 1.75, .2)), cup=True, expression=face)
    else:
        rise = ease(4.08, 4.4, t)
        o = V(0, -1.95 + 1.0 * rise + .1 * sin(18 * (t - 4.4)) * np.exp(-5 * max(0, t - 4.4)), .3)
        stand(m, t, ty, o, .12, hands=((-.72, 2.6, .35), (.72, 2.5, .3)), cup=True, expression=face, feet=[(V(.2 * d, -1.5, .3), None) for d in (-1, 1)])
        h = 1.1 * ease(3.9, 4.05, t)
        m.ball(V(0, .02, .35), (1.75, .72 * h, 1.35), 24, n=26, m=14)
        for d, z in ((-1, 1.2), (1, 1.35), (.2, 1.6)):
            m.ball(V(.9 * d, .02, z), (.7, .42 * h, .5), 24)
        m.air.powder(V(0, .6, .4), (t - land) * 1.9, 2.4)
    night_air(m, t)


def s_lanterns(m, t):
    lit = [t > a for a in (5.55, 5.8, 6.05, 6.3, 6.6)]
    pupils(m, t, ((-2.9, -4.2, .25), (-1.75, -3.2, .15), (-.35, -4.3, 0), (1.2, -4.4, -.1), (2.8, -4.0, -.2)), "smile", lit)
    give = ease(7.7, 8.4, t)
    lt = V(.62, 1.95, .75)
    stand(m, t, ty, (-.95, 0, 0), .55, hands=((-.55, 1.75, .65), lerp(V(.5, 1.2, .3), lt, give)), cup=True,
          lit=0 if t > 8.3 else None, expression=mood(t, [(4.7, "joy"), (6.7, "surprised"), (8.4, "happy")], blinks=(6.1, 7.6)), turn=.1)
    H = (None, lerp(V(.6, 1.7, .7), V(.4, 1.8, 1.25), give))
    stand(m, t, dzvina, (1.25, 0, .1), -.62, hands=H, lit=0 if t <= 8.3 else None, expression="smile", turn=-.1, nod=-.08 + .06 * sin(5 * t))
    night_air(m, t)


def s_clock(m, t):
    swing_bell(m, 0)
    night_air(m, t)


def s_home(m, t):
    suck = ease(9.6, 10.5, t) * (1 - ease(11.35, 11.7, t))
    door = ease(9.45, 9.9, t) * (1 - .0 * suck)
    fridge(m, V(1.75, 0, -.9), -.75, door)
    face = mood(t, [(9.3, "scared"), (10.4, "fear"), (11.45, {"sad": .5, "surprised": .5})])
    x = -.95 + .12 * sin(31 * t) * suck
    stand(m, t, ty, (x, 0, .55), .7 + .1 * suck, pin=(-.95, .55, .7), hands=((-.68, 1.25 + .1 * suck, .5), (.75, 1.75 + .55 * suck, .7 + .3 * suck)), cup=True, lit=0,
          lean=-.16 * suck, bank=.05 * sin(20 * t) * suck, expression=face, turn=-.35 - .1 * ease(11.4, 11.8, t), nod=.05)
    r = np.random.default_rng(9).random((30, 4))
    for a, b, c, d in r:
        u = (d + t * .9) % 1
        p = lerp(V(-3 + 2 * a, .5 + 4 * b, 2.5 * c), V(1.5, 2.1, -.3), u ** 1.6)
        m.ball(p, .055 * sin(pi * u) * (.25 + .75 * door) + .003, 81, n=7, m=5)
    if t > 11.4:  # forgetting: question bubbles pop out of his head
        for j in range(5):
            a = 2.6 * t + j * 2 * pi / 5
            m.ball(V(x, 3.75, .55) + V(.8 * cos(a), .12 * sin(2 * a), .6 * sin(a)), .1 + .03 * sin(9 * t + j), PORTAL if j % 2 else GLOW, n=11, m=8)
    night_air(m, t)


def s_zlata(m, t):
    laugh = ease(14.3, 14.6, t)
    point = ease(13.0, 13.3, t)
    stand(m, t, zlata, (.95, .05 * abs(sin(15 * t)) * laugh, .1), -.42, hands=((-.62, lerp(1.2, 1.75, point), lerp(.2, .95, point)), lerp(V(.5, 1.1, .3), V(.25, 1.0, .5), laugh)),
          expression=mood(t, [(12.8, "smug"), (13.55, "surprised"), (14.35, "laugh")]), nod=-.2 * laugh + .08 * sin(15 * t) * laugh, lean=-.08 * laugh, id="z",
          feet=[(V(.95 + .17 * d, 0, .1), 0) for d in (-1, 1)])
    stand(m, t, ty, (-.85, 0, .2), .5, hands=((-.6, 1.5, .5), (.35, 1.3, .6)), cup=True, lit=0, expression=mood(t, [(12.8, "surprised"), (14.5, "sad")], blinks=(13.9,)), turn=.15)
    pupils(m, t, ((-2.6, -4.2, .3), (-.3, -4.6, 0), (2.4, -4.4, -.3)), "laugh" if t > 14.5 else "neutral")
    night_air(m, t)


def s_slippers(m, t):
    tap = max(0, sin(13 * t))
    o = V(0, 0, 0)
    feet = [(V(-.24, 0, 0), 0, rot(-.1)), (V(.24, .05 * tap, 0), None, rot(.1) @ tilt(-.22 * tap))]
    pose(m, t, ty, o, 0, feet=feet, hands=[at(o, 0, -.6, 1.55, .5), at(o, 0, .62, 1.6, .5)], expression=mood(t, [(15, "surprised"), (16.9, {"sad": .7, "smile": .3})]), nod=.42)
    yogurt(m, at(o, 0, -.6, 1.82, .6), 1.05)
    lamp(m, at(o, 0, .62, 1.6, .5), 0, .95)
    for d in (-1, 1):
        m.ball(V(.24 * d + .07 * d, .25 + .06 * tap * (d > 0), .22), .13, SOLID, _ink("#fff6fb"))
        for e in (-1, 1):  # rabbit ears
            _tube(m, [V(.3 * d + .05 * e, .25, .1), V(.3 * d + .1 * e, .45, .04), V(.3 * d + .13 * e, .56 + .03 * sin(9 * t + e), .1)], [.045, .055, .025], SOLID, _ink("#ff9cc2"), n=9)
    night_air(m, t, 250)


def s_orest(m, t):
    z0 = -6.2
    T = min(t, 20.9)
    if t < 21.0:
        k = (T - 17.75) * 1.9
        o = V(0, 0, z0 + k * .84)
        hands = None
    walk_t = T - 17.75
    raise_ = ease(19.1, 19.6, t)
    o = V(0, 0, z0 + walk_t * 1.9 * .84)
    phase = walk_t * 1.9
    feet = steps(phase, lambda j, d: V(.18 * d, 0, z0 + (j + .5) * .84))
    sw = cos(phase * pi) * (1 - ease(20.6, 21.0, t))
    hands = (at(o, 0, -.62, 1.55, -.42 * sw), lerp(at(o, 0, .6, 1.5, .4 * sw), at(o, 0, .85, 2.95, .55), raise_))
    face = mood(t, [(17.7, "smug"), (20.4, "smile"), (21.6, "smug")], blinks=(18.9, 21.2))
    pose(m, t, orest, o, 0, feet=feet, hands=hands, bob=.06 * sin(phase * pi) ** 2, expression=face, turn=.18 * sin(1.7 * t), nod=-.06)
    lamp(m, hands[1], 1, 1.1, "#e8a12a", .1 * sin(5 * t))
    sparks(m, o + V(.85, 2.5, .55), t, 12, .8, .05)
    pupils(m, t, ((-2.7, -2.4, .8), (2.8, -2.6, -.8), (-3.1, -.2, 1.0), (3.1, -.1, -1.0)), "surprised")
    grow = ease(21.45, 22.0, t)
    if grow > 0:  # a hundred spells: glowing scrolls orbit him
        for j in range(9):
            a = 1.5 * t + j * 2 * pi / 9
            p = o + V(1.5 * cos(a), 2.75 + 1.65 * sin(a), -.75 + .15 * sin(j * 2.4))
            R = rot(.35 * sin(2 * t + j)) @ roll(.25 * sin(j + 2 * t))
            _slab(m, p, V(.27, .36, .03) * grow, SOLID, _ink("#fff2cf"), R, e=.3)
            for y in (-.36, .36):
                m.rod(p + R @ V(-.34, y, 0) * grow, p + R @ V(.34, y, 0) * grow, .06 * grow, SOLID, _ink("#d9a24a"), 9)
            for y in (-.18, 0, .18):
                m.rod(p + R @ V(-.18, y, .05) * grow, p + R @ V(.15, y, .05) * grow, .016, SOLID, _ink("#7a4fc0"), 5)
    night_air(m, t)


def s_crowd(m, t):
    o = V(.35, .28 * abs(sin(5 * t)) * 0, -1.6)
    stand(m, t, orest, o, 0, hands=((-.55, 1.35, .35), (.7, 2.95, .5)), lit=1, expression="smug", turn=.1 * sin(3 * t))
    pupils(m, t, ((-1.35, -2.4, .4), (2.0, -2.5, -.4), (-.75, -4.0, .1), (1.4, -4.1, -.1), (2.9, -3.6, -.4)), "joy", 1, 1)
    stand(m, t, ty, (-.95, 0, .9), .25, hands=((-.52, 1.5, .55), (.55, 1.45, .55)), cup=True, lit=0, expression=mood(t, [(23, "neutral"), (23.9, "sad")], blinks=(24.6,)), turn=-.1, nod=.16)
    r = np.random.default_rng(5).random((30, 4))
    for a, b, c, d in r:
        u = (d + t * .5) % 1
        m.ball(V(-3 + 6 * a, 5.6 - 5 * u, -4 + 4 * b), (.07, .07, .02), SOLID, _ink(("#ffd23f", "#ff7fae", "#7fd6c0", "#8fb8ff")[int(c * 4) % 4]), R=rot(9 * t + a) @ tilt(7 * t), n=7, m=5)
    night_air(m, t, 250)


POWER = lambda t: .28 * ease(25.5, 25.75, t) + .3 * ease(27.15, 27.4, t) + .55 * ease(28.35, 28.95, t)


def s_shine(m, t):
    p = POWER(t)
    shake = .03 * p * sin(47 * t)
    o = V(shake, 0, 0)
    face = mood(t, [(25, "determined"), (26.9, "joy"), (28.3, "rage"), (29.35, "shock")])
    hand = V(.95, 3.25 + .15 * p, .5)
    pose(m, t, orest, o, 0, hands=[at(o, 0, lerp(-.7, -.95, ease(28.2, 28.5, t)), lerp(1.5, 2.7, ease(28.2, 28.5, t)), .4), o + hand], expression=face, nod=-.12, lean=-.05, feet=[(V(.3 * d, 0, 0), 0) for d in (-1, 1)])
    s = 1.1 + .4 * p
    lamp(m, o + hand, 1, s, "#e8a12a", .25 * p * sin(33 * t))
    c = o + hand - up * .48 * s
    m.uniforms.update(flash=.75 * p + .08 * p * sin(40 * t), burst=tuple(c))
    for j in range(int(5 + 14 * p)):  # rays
        a = j * 2.39996 + .7 * t
        d = V(cos(a), sin(a), .25 * sin(3 * a))
        r0, r1 = .45 * s, .45 * s + (.4 + .9 * p) * (.7 + .3 * sin(9 * t + j))
        _tube(m, [c + d * r0, c + d * r1], [.035, .006], GLOW, 0, n=7)
    sparks(m, c, 1.6 * t, 16, 1.0 + p, .05)
    crowd_face = "surprised" if t < 28.4 else "fear"
    pupils(m, t, ((-2.3, -2.8, .5), (2.4, -2.9, -.5), (-1.2, -4.4, .2), (1.4, -4.5, -.2)), crowd_face)
    night_air(m, t)


def s_boom(m, t):
    age = t - 29.76
    o = V(0, 0, 0)
    h, H = pose(m, t, orest, o, 0, hands=[None, o + V(.55, 1.9 - .15 * ease(30.2, 30.7, t), .7)], expression=mood(t, [(29.6, "shock"), (30.35, {"shock": .6, "sad": .4})], blinks=(30.35, 30.6)), nod=.05)
    c = V(.55, 1.45, .75)
    if age > .1:
        lamp(m, o + V(.55, 1.9 - .15 * ease(30.2, 30.7, t), .7), 0, 1.1, "#e8a12a", .3 * sin(12 * t) * np.exp(-2 * age))
        for x, y, r in ((-.3, -.12, .08), (-.22, -.2, .055), (.32, -.05, .07), (.1, -.36, .06), (-.08, .2, .05), (.24, .2, .06)):  # soot
            z = .5 * np.sqrt(1 - (x / .54) ** 2 - (y / .56) ** 2)
            m.ball(h + H @ V(x, y, z), (r, .75 * r, .035), DETAIL, _ink("#3a3048"), H @ rot(1.6 * x), 11, 8)
        m.air.smoke(c + up * .2, t, .55)
        m.air.smoke(V(0, 4.1, 0), t + .4, .4)
    else:
        m.ball(c, 1.2 + 9 * max(0, age), GLOW)
    if age >= 0:
        m.air.powder(c, age * 1.15, 2.4)
    m.uniforms.update(flash=2.4 * np.exp(-5.5 * max(0, age)), burst=tuple(c))
    night_air(m, t)


def s_dark(m, t):
    on = lambda d: 1 if t < 31.0 + d else 0
    pupils(m, t, ((-2.4, -1.0, 2.8), (-.9, -2.0, 3.0), (.8, -1.6, 3.3), (2.3, -.8, 3.5), (.1, .3, 3.1)), "surprised", [on(.1 * i) for i in range(5)])
    swing_bell(m, 0)
    night_air(m, t, 500)


def beast_pos(t):
    return V(.4, -3.4 + 3.4 * ease(33.9, 35.2, t), -10.5 + 5.4 * ease(35.3, 37.0, t))


def s_beast(m, t):
    o = beast_pos(t)
    stomp = abs(sin(5.5 * t)) * .12 * ease(35.3, 35.6, t) * (1 - ease(36.8, 37.0, t))
    wide = ease(37.05, 37.35, t)
    lid = lerp(1.0, .28, ease(33.5, 33.8, t)) if t < 37 else .15
    mo, R = sutin(m, t, o + up * stomp, .04 * sin(3 * t), 1.45, mouth=.12 + .88 * wide, lid=lid, brow=-1, dark=True, look=(0, -.6), pupil=.75, arms=.2 + .6 * wide)
    for i, (x, z, yaw) in enumerate(((-1.45, 0, 2.9), (1.75, .2, 3.4))):
        c = crowd[i]
        feet = planted(c, x, z, yaw)
        x += .03 * sin(37 * t + i)
        pose(m, t, c, V(x, 0, z), yaw, feet=feet, turn=-.9 if i == 0 else .9, hands=[at((x, 0, z), yaw, -.35, 2.2, .5), at((x, 0, z), yaw, .4, 2.2, .5)], expression="fear")
    # Light is slurped out of the lanterns.
    if wide > 0:
        r = np.random.default_rng(8).random((34, 4))
        for a, b, c, d in r:
            u = (d + 1.3 * (t - 37)) % 1
            p = lerp(V(-4.5 + 9 * a, .4 + 4 * b, 2 - 6 * c), mo + V(0, 0, .2), u ** 1.5)
            m.ball(p + V(0, .5 * sin(pi * u), 0), .1 * (1 - .6 * u) * wide, GLOW, n=9, m=6)
    if 35.3 < t < 37.1:
        m.air.powder(o + V(0, .1, 1.5), (t * 1.7) % 1, 2.2)
    night_air(m, t)


def s_run(m, t):
    u = t - 38.7
    for i, (c, x, z) in enumerate(((crowd[0], -1.5, -4), (orest, .2, -4.3), (crowd[1], 1.6, -4.4), (zlata, -.5, -5.6), (crowd[4], 1.0, -6.4), (crowd[2], -1.8, -7))):
        o, yaw = V(x, 0, z - 1), .06 * (-1) ** i
        walk(m, u + .7 + .13 * i, t and c, o, yaw, stride=1.15, cadence=4.4, running=True, expression="fear", nod=-.05)
    sutin(m, t, V(.2, 0, -12.5), 0, 1.5, mouth=.8, lid=.2, brow=-1, dark=True, arms=.7)
    m.air.powder(V(0, .1, -2), (u * 1.2) % 1, 2)
    night_air(m, t)


def s_offer(m, t):
    give = ease(40.35, 40.95, t)
    sh = .025 * sin(36 * t) * (1 - .6 * give)
    stand(m, t, ty, (-1.05 + sh, 0, 1.2), 1.95, pin=(-1.05, 1.2, 1.95), hands=(lerp(V(-.5, 1.7, .55), V(-.2, 1.95, 1.3), give), (.55, 1.4, .5)), cup=True, lit=0,
          expression=mood(t, [(39, "fear"), (40.4, "scared"), (41.3, {"scared": .4, "smile": .6})], blinks=(40.2,)), turn=-.55 * (1 - .4 * give), nod=-.12)
    look = (-.9, -.9)
    sutin(m, t, V(1.25, 0, -1.7), -.42, 1.12, mouth=.75 * (1 - ease(41.0, 41.4, t)) + .1, lid=lerp(.3, 0, ease(41.0, 41.3, t)), brow=lerp(-1, .6, ease(41.0, 41.5, t)), look=look, arms=.3, dark=t < 41.0)
    night_air(m, t)


def s_wait(m, t):
    pop = ease(42.05, 42.2, t) - .3 * ease(42.2, 42.4, t)
    blink = 1 if abs(t - 42.62) < .05 or abs(t - 42.82) < .05 else 0
    sutin(m, t, V(0, 0, 0), 0, 1, mouth=.2, eyes="shut" if blink else "moon", brow=1, pupil=.62 + .25 * ease(42.3, 42.8, t), look=(0, -.3), stretch=.07 * pop, arms=.4)
    yogurt(m, V(-.0, .62 + .1 * sin(3 * t), 3.0), 1.25, spoon=True)
    night_air(m, t, 200)


def s_hungry(m, t):
    rumble = max(0, sin(4 * pi * (t - 43.2)))
    sutin(m, t, V(.85, 0, -.6), -.15, 1, mouth=.05, brow=1.2, lid=.12, look=(-.4, -.8 if t < 44.7 else .5), arms=1, pupil=1.15, stretch=.02 * rumble * sin(40 * t))
    stand(m, t, ty, (-1.05, 0, 1.2), .75, hands=((-.6, 1.5, .5), (.55, 1.35, .5)), cup=True, lit=0, turn=.55, expression=mood(t, [(43, "surprised"), (44.5, {"sad": .6, "smile": .4})], blinks=(43.9,)))
    if t > 44.6:
        for j in range(3):  # tummy rumble rings
            u = (t * 1.6 + j / 3) % 1
            a = np.linspace(-.9, .9, 9)
            for d in (-1, 1):
                r = 1.5 + .7 * u
                _tube(m, np.stack((.8 + d * r * np.cos(a), .95 + .8 * r * np.sin(a) * .8, np.full(9, 1.35)), 1), np.full(9, .035 * (1 - u) + .004), GLOW, 0, n=6)
    night_air(m, t, 250)


def s_chips(m, t):
    chew = abs(sin(9.5 * (t - 47.2))) if 47.2 < t < 48.2 else 0
    opened = .75 * ease(46.5, 46.8, t) * (1 - ease(47.1, 47.25, t))
    empty = ease(48.15, 48.5, t)
    mo, _ = sutin(m, t, V(.15, 0, -.4), 0, 1, mouth=max(.1, opened, .45 * chew), eyes="happy" if 47.2 < t < 48.15 else "moon", brow=1.1 * empty + .3, look=(-.3 + .3 * empty, -.9), arms=1, pupil=1.1, belly=0)
    bag = V(-.55, .98, 1.75)
    chips_bag(m, bag, rot(.22) @ roll(.1 + .06 * sin(8 * t)), .82)
    if 45.7 < t < 47.25:
        for j in range(7):
            u = (t - 45.75 - j * .16) / .62
            if 0 < u < 1:
                p = lerp(bag + up * .7, mo + V(0, 0, .1), u) + up * .9 * sin(pi * u)
                chip(m, p, rot(9 * t + j) @ tilt(7 * t), .2)
    if chew:
        r = np.random.default_rng(6).random((14, 3))
        for a, b, c in r:
            u = (c + 2.6 * (t - 47.2)) % 1
            m.ball(mo + V((a - .5) * 2.2 * u, .5 * u - 1.6 * u * u, .35 + .5 * b), .05 * (1 - u) + .01, GLOW, n=6, m=5)
    night_air(m, t, 250)


def s_lick(m, t):
    eat = ease(50.05, 50.5, t)
    joy = t > 50.55
    tongue = ease(49.5, 49.7, t) * (1 - ease(50.0, 50.15, t)) + ease(50.95, 51.1, t) * 0
    purr = .02 * sin(55 * t) * ease(50.6, 50.8, t)
    mo, _ = sutin(m, t, V(.9 + purr, 0, -.3), -.22, 1, mouth=.7 * ease(50.05, 50.2, t) * (1 - ease(50.45, 50.6, t)) + .1, eyes="happy" if joy else "moon", brow=.7, tongue=tongue, pupil=1.25, look=(-.7, -.5), belly=ease(50.5, 51.4, t), arms=.8)
    p = lerp(V(-.15, 1.85, 1.9), mo + V(0, -.05, .1), eat) + up * .7 * sin(pi * eat)
    if eat < .98:
        yogurt(m, p, 1.15 - .3 * eat, roll(-1.2 * eat), spoon=True)
    pet = ease(50.8, 51.1, t)
    stand(m, t, ty, (-1.05, 0, 1.25), 1.35, hands=(lerp(lerp(V(-.2, 2.1, .95), V(-.6, 1.5, .4), eat), V(.1, 2.0 + .16 * sin(11 * t), 1.05), pet), (.55, 1.35, .3)), lit=0, turn=-.3, expression=mood(t, [(49, "surprised"), (50.6, "joy")]))
    for j in range(5):
        u = (t * .7 + j / 5) % 1
        if joy:
            m.ball(V(.8 + 1.2 * sin(j * 2.2), 3.6 + 1.5 * u, .8), V(.09, .09, .04) * sin(pi * u), SOLID, _ink("#ff7fae"), n=9, m=7)
    night_air(m, t, 250)


def s_light(m, t):
    on = t > 52.45
    g = ease(52.4, 52.7, t)
    lift = ease(51.8, 52.4, t)
    hand = V(.48, 1.9 + .75 * lift, .85)
    stand(m, t, ty, (-.45, 0, 1), .1, hands=((-.6, 1.6 + .6 * g, .5), hand), lit=float(on), expression=mood(t, [(51, "neutral"), (51.8, "surprised"), (53.0, "joy")]), turn=.22 - .1 * g)
    c = at((-.45, 0, 1), .1, *hand) - up * .45
    if on:
        sparks(m, c, t, 18, 1.0, .055)
        for j in range(11):
            a = j * 2 * pi / 11 + .5 * t
            d = V(cos(a), sin(a), 0)
            _tube(m, [c + d * .42, c + d * (.42 + .55 * g * (.8 + .2 * sin(8 * t + j)))], [.03, .005], GLOW, 0, n=7)
    m.uniforms.update(flash=.75 * g + 1.0 * g * np.exp(-6 * max(0, t - 52.45)), burst=tuple(c))
    sutin(m, t, V(1.0, 0, -2.4), -.2, 1, mouth=.45 * g + .05, eyes="moon" if t < 53 else "happy", brow=.7, look=(-.6, -.2), belly=1, arms=.8, pupil=1.2)
    night_air(m, t)


def s_academy(m, t):
    stand(m, t, ty, (-1.6, 0, -4.4), 2.9, hands=((-.6, 1.5, .4), (.8, 2.9, .4)), lit=1, expression="joy")
    sutin(m, t, V(.9, 0, -5.4), 2.95, .95, mouth=.3, eyes="happy", belly=1)
    swing_bell(m, 0)
    night_air(m, t, 500)
    sparks(m, V(0, 4, -5), t, 40, 7, .09, rise=4, seed=12)


def s_kind(m, t):
    hug = ease(55.75, 56.3, t)
    ox = lerp(-1.9, -1.0, hug)
    sutin(m, t, V(.75, 0, -.2), -.3, 1, mouth=.05, eyes="happy", brow=.5, belly=1, arms=lerp(.2, 1.0, hug), stretch=-.03 * hug)
    phase = 3 * ease(55.6, 56.3, t)
    stand(m, t, ty, (ox, 0, 1.55), 1.25 + .2 * hug, hands=(lerp(V(-.6, 1.4, .4), V(-.75, 2.1, .95), hug), lerp(V(.6, 1.5, .4), V(.8, 2.2, .8), hug)), expression=mood(t, [(55, "smile"), (56.2, "joy")]), turn=-.6, lean=.1 * hug,
          feet=[(V(ox + .17 * d, .12 * abs(sin(phase * pi)) * (1 - hug), 1.55 + .1 * d), None) for d in (-1, 1)])
    lamp(m, V(-1.0, .72, 2.35), 1, .95)
    m.uniforms.update(flash=.35, burst=(-1.0, .5, 2.4))
    for j in range(9):
        u = (t * .45 + j / 9) % 1
        x = 2.2 * sin(j * 2.4)
        h = .13 * sin(pi * u)
        c = V(x, 1.5 + 3.4 * u, .9)
        for d in (-1, 1):
            m.ball(c + V(.6 * h * d, .3 * h, 0), (.75 * h + .002, .75 * h + .002, .5 * h + .002), SOLID, _ink("#ff5f8f"), n=9, m=7)
        m.ball(c - up * .35 * h, V(.85, .85, .5) * h + .002, SOLID, _ink("#ff5f8f"), R=roll(pi / 4), n=9, m=7)
    night_air(m, t, 250)


def s_bell(m, t):
    swing_bell(m, t)
    m.uniforms.update(flash=.13 + .1 * abs(sin(5.2 * (t - 57.45))), burst=tuple(TOWER + V(1.2, 3.2, 3)))
    for j in range(3):
        u = (t - 57.5 - j * .42) / .9
        if 0 < u < 1:
            a = np.linspace(0, 2 * pi, 33)
            r = 1 + 3.4 * u
            _tube(m, np.stack((r * np.cos(a), r * np.sin(a), 0 * a), 1) + TOWER + V(-.2, 3.4, 1.9), np.full(33, .05 * (1 - u) + .004), GLOW, 0, n=6)
    night_air(m, t)


def s_wizard(m, t):
    jump = .5 * abs(sin(5.2 * (t - 58.9))) * (1 - ease(60.0, 60.3, t))
    o = V(0, jump, .9)
    pose(m, t, ty, o, 0, hands=[at(o, 0, -.8, 2.85, .3), at(o, 0, .75, 3.0, .5)], feet=[(o + V(.24 * d, 0, 0), None) for d in (-1, 1)], expression="joy")
    slippers(m, o, 0)
    lamp(m, at(o, 0, .75, 3.0, .5), 1, 1.0)
    m.uniforms.update(flash=.45, burst=tuple(o + V(.75, 2.5, .5)))
    sutin(m, t, V(0, .15 * abs(sin(5.2 * t)), -3.4), 0, 1.15, mouth=.7, eyes="happy", belly=1, arms=.1)
    stand(m, t, zlata, (-1.9, 0, -.6), .4, hands=((-.6, 2.5 + .2 * sin(9 * t), .3), (.6, 2.5 + .2 * sin(9 * t + 2), .3)), expression="joy")
    stand(m, t, dzvina, (1.95, 0, -.7), -.4, hands=(None, (.6, 2.6 + .2 * sin(8 * t), .4)), expression="joy")
    sparks(m, V(0, 4.2, -.5), 1.4 * t, 34, 2.8, .07, rise=2)
    night_air(m, t)


def s_who(m, t):
    # A tower of empty cups, the beast wants more, and every head turns to Orest.
    look = ease(61.0, 61.4, t)
    turned = ease(62.1, 62.5, t)
    sutin(m, t, V(-.75, 0, -1.6), lerp(.1, .45, turned), .95, mouth=.1 + .25 * (sin(6 * t) > .6) * (1 - turned), brow=1, look=(.9 * turned, -.7), belly=1, arms=.9, pupil=1.25, lid=.02)
    for i in range(15):
        row = 0 if i < 5 else 1 if i < 9 else 2 if i < 12 else 3 if i < 14 else 4
        j = i - (0, 5, 9, 12, 14)[row]
        yogurt(m, V(-2.75 + .44 * j + .22 * row, .24 + .47 * row, .75 + .05 * sin(i * 3)), 1, rot(i * .3), full=False)
    stand(m, t, ty, (-.3, 0, 1.35), lerp(.1, .75, turned), pin=(-.3, 1.35, .35), hands=((-.5, 1.6, .5), lerp(V(.6, 1.35, .4), V(.75, 1.95, 1.0), turned)), cup=True, expression=mood(t, [(60, "smile"), (62.2, "smug")], blinks=(61.3,)), turn=.1 * turned)
    stand(m, t, zlata, (3.35, 0, .1), lerp(-.3, -.95, turned), pin=(3.35, .1, -.6), hands=(lerp(V(-.5, 1.1, .3), V(-.7, 1.85, .95), turned), (.4, 1.2, .3)), expression=mood(t, [(60, "smile"), (62.2, "laugh")]))
    yuk = mood(t, [(60, "smug"), (62.55, "surprised"), (63.6, "shock")], blinks=(62.45, 63.2))
    self_ = ease(63.0, 63.3, t)
    stand(m, t, orest, (1.75, 0, .4), -.12, hands=(lerp(V(-.6, 1.5, .1), V(-.1, 2.1, .55), self_), lerp(V(.6, 1.5, .1), V(.12, 2.0, .6), self_)), expression=yuk, turn=lerp(.3, -.05, turned) - .45 * ease(62.5, 62.7, t) * (1 - ease(63.2, 63.45, t)))
    night_air(m, t)


SHOW = dict(fridge=s_fridge, fall=s_fall, lanterns=s_lanterns, clock=s_clock, gift=s_lanterns, home=s_home, zlata=s_zlata, slippers=s_slippers, orest=s_orest,
            crowd=s_crowd, shine=s_shine, boom=s_boom, dark=s_dark, beast=s_beast, run=s_run, offer=s_offer, wait=s_wait, hungry=s_hungry, chips=s_chips,
            lick=s_lick, light=s_light, academy=s_academy, kind=s_kind, bell=s_bell, wizard=s_wizard, who=s_who)


def animate(m, t):
    SHOW[m.shot](m, t)


def cut(name, a, b, keys, light="night", centre=(0, 0, 0), size=22, sd=.3, **kw):
    """Keys are (time, eye, aim, fov[, bank]); a slow extra drift runs through the cut on both sides."""
    # Carry the first and last speed two seconds past the cut, so smoothing never brakes the camera inside the shot.
    row = lambda k: np.r_[k[0], k[1], k[2], k[3], k[4] if len(k) > 4 else 0].astype(float)
    r = [row(k) for k in keys]
    head = r[0] + (r[0] - r[1]) / (r[1][0] - r[0][0]) * 2
    tail = r[-1] + (r[-1] - r[-2]) / (r[-1][0] - r[-2][0]) * 2
    keys = [(k[0], k[1:4], k[4:7], k[7], k[8]) for k in (head, *r, tail)]
    return Shot(name, a, keys, light, (centre, size), sd, **kw)


T = TOWER
shots = [
    cut("fridge", 0, 2.35, [(-.5, K + V(-.6, 2.7, 8.2), K + V(.15, 2.3, 0), 45), (1.4, K + V(-.4, 2.6, 7.0), K + V(.2, 2.35, 0), 45), (2.6, K + V(-.3, 2.6, 5.6), K + V(.7, 2.4, 0), 45)], "noon", tuple(K), 12),
    cut("fall", 2.35, 4.75, [(1.9, (1.5, 27, 7.5), (-.7, 24.2, 0), 52), (2.35, (1.5, 26, 7.5), (-.7, 24, 0), 52), (3.0, (2.0, 17, 8.2), (-.4, 15.2, 0), 54, 4), (3.6, (1.6, 7.5, 8.6), (-.1, 6.3, 0), 54, 2), (4.0, (.9, 2.6, 8.2), (0, 2.1, 0), 50), (5.3, (.3, 2.3, 6.6), (0, 2.1, 0), 46)], "dusk", sd=.16, fast=((2.35, 4.0),)),
    cut("lanterns", 4.75, 6.8, [(4.2, (-1.5, 3.0, 9.0), (.1, 2.3, -1), 46), (7.3, (.6, 2.8, 8.2), (.1, 2.2, -1), 46)], "dusk"),
    cut("clock", 6.8, 7.7, [(6.3, T + V(1.6, -3.6, 13.5), T + V(0, -2.4, 2.4), 40), (8.2, T + V(.6, -3.0, 10.5), T + V(0, -2.5, 2.4), 40)], "dusk", tuple(T), 30),
    cut("gift", 7.7, 9.4, [(7.2, (.5, 2.6, 7.4), (.1, 2.2, .2), 44), (9.9, (.2, 2.5, 5.9), (-.1, 2.15, .3), 44)], "dusk"),
    cut("home", 9.4, 12.95, [(8.9, (-1.4, 2.5, 8.6), (.3, 2.1, 0), 46), (11.2, (-.9, 2.6, 8.0), (.35, 2.15, 0), 46), (12.2, (-.7, 3.0, 5.6), (-.7, 2.75, .5), 44), (13.4, (-.7, 3.0, 5.2), (-.7, 2.75, .5), 44)], "dusk"),
    cut("zlata", 12.95, 15.85, [(12.4, (-.2, 2.6, 8.6), (.05, 2.15, 0), 46), (14.4, (.1, 2.55, 7.9), (.1, 2.15, 0), 45), (16.3, (.5, 2.5, 6.9), (.35, 2.2, 0), 44)], "dusk"),
    cut("slippers", 15.85, 17.75, [(15.4, (.7, .75, 3.0), (0, .55, 0), 40), (16.75, (.4, .8, 2.9), (0, .55, 0), 40), (17.4, (.2, 2.2, 5.4), (0, 2.05, 0), 44), (18.2, (.1, 2.2, 5.6), (0, 2.05, 0), 44)], "dusk", sd=.17),
    cut("orest", 17.75, 23.35, [(17.2, (1.4, .8, 3.9), (.1, 2.1, -4), 48), (19.8, (.9, 1.0, 4.7), (.1, 2.3, -2), 48), (21.2, (-.2, 1.6, 5.9), (.1, 2.35, -1), 47), (23.9, (-.9, 1.9, 5.9), (.1, 2.35, -1), 47)]),
    cut("crowd", 23.35, 25.5, [(22.9, (0, 2.8, 9.0), (.1, 2.2, -1), 45), (26.0, (-.5, 2.6, 8.1), (-.1, 2.15, -.6), 45)]),
    cut("shine", 25.5, 29.72, [(25.0, (-1.2, 1.5, 7.8), (.3, 2.4, 0), 47), (27.0, (-.7, 1.6, 7.2), (.3, 2.45, 0), 47, -2), (28.6, (.5, 1.6, 6.6), (.3, 2.5, 0), 48, 3), (30.2, (.7, 1.6, 5.9), (.3, 2.55, 0), 49, 5)]),
    cut("boom", 29.72, 31.0, [(29.2, (.1, 2.5, 4.9), (.1, 2.35, 0), 46), (31.5, (.1, 2.55, 5.6), (.1, 2.45, 0), 46)], sd=.2, fast=((29.72, 30.0),)),
    cut("dark", 31.0, 33.45, [(30.4, (0, 4.4, 10.0), (0, 6.3, -20), 56), (34.0, (0, 5.6, 13.5), (0, 6.6, -20), 56)], size=48),
    cut("beast", 33.45, 38.7, [(32.9, (-.5, 1.7, 8.8), (.2, 2.7, -8), 48), (35.0, (-.4, 1.6, 8.2), (.3, 2.9, -8), 48), (37.0, (0, 1.5, 6.6), (.4, 2.9, -5), 53), (39.2, (.2, 1.5, 5.6), (.4, 2.9, -5), 57)]),
    cut("run", 38.7, 39.6, [(38.2, (0, 1.5, 6.8), (0, 2.1, -5), 54), (40.1, (0, 1.7, 7.6), (0, 2.2, -5), 54)], fast=((38.7, 39.6),)),
    cut("offer", 39.6, 42.0, [(39.1, (-2.4, 2.4, 9.0), (.1, 2.15, 0), 46), (41.0, (-1.8, 2.4, 8.2), (.1, 2.2, 0), 46), (42.5, (-1.5, 2.4, 7.4), (.1, 2.2, 0), 46)]),
    cut("wait", 42.0, 43.1, [(41.5, (0, 2.0, 7.4), (0, 1.95, 1), 44), (43.6, (0, 2.05, 6.3), (0, 2.0, 1), 42)]),
    cut("hungry", 43.1, 45.55, [(42.6, (-.4, 2.4, 10.6), (.25, 2.0, 0), 45), (46.0, (.1, 2.3, 9.4), (.3, 2.0, 0), 45)]),
    cut("chips", 45.55, 49.4, [(45.0, (-.9, 2.4, 9.4), (0, 1.95, .3), 44), (47.4, (.1, 2.2, 8.4), (0, 1.95, .3), 44), (49.9, (.4, 2.3, 7.8), (.05, 2.0, .3), 44)]),
    cut("lick", 49.4, 51.6, [(48.9, (-.2, 2.4, 10.4), (.25, 2.05, 0), 45), (52.1, (.1, 2.3, 9.2), (.3, 2.1, 0), 45)]),
    cut("light", 51.6, 53.75, [(51.1, (.4, 2.3, 7.2), (.0, 2.25, .5), 44), (54.3, (.0, 2.4, 5.9), (.0, 2.35, .5), 45)]),
    cut("academy", 53.75, 55.35, [(53.2, (.3, 2.8, 6.5), (0, 4.8, -20), 54), (55.9, (0, 5.0, 10.0), (0, 6.2, -20), 54)], size=48),
    cut("kind", 55.35, 57.4, [(54.8, (-.6, 2.3, 9.8), (.1, 2.05, 0), 45), (57.9, (-.1, 2.3, 8.8), (.15, 2.05, 0), 45)]),
    cut("bell", 57.4, 58.9, [(56.9, T + V(1.8, 1.9, 9.6), T + V(-.2, 3.5, .3), 46), (59.4, T + V(.7, 2.1, 7.6), T + V(-.2, 3.5, .3), 48)], centre=tuple(T), size=30),
    cut("wizard", 58.9, 60.4, [(58.4, (.2, 1.7, 7.8), (0, 2.6, 0), 50), (60.9, (0, 1.9, 8.8), (0, 2.6, 0), 50)]),
    cut("who", 60.4, 65.6, [(59.9, (-1.4, 2.4, 8.0), (-1.1, 1.9, 0), 45), (61.9, (-1.0, 2.4, 8.0), (-.9, 1.95, 0), 45), (62.9, (1.2, 2.5, 7.2), (1.4, 2.2, 0), 45), (64.0, (1.5, 2.6, 6.6), (1.75, 2.35, .3), 44), (66.1, (1.6, 2.6, 5.9), (1.8, 2.4, .3), 44)], sd=.24),
]

cues = [(.66, "click"), (1.0, "chime"), (1.9, "pass"), (2.6, "wind"), (3.4, "pass"), (3.95, "thump"), (4.4, "chime"),
        (5.55, "chime"), (5.8, "chime"), (6.05, "chime"), (6.3, "chime"), (6.6, "chime"), (7.1, "click"), (7.4, "click"), (8.35, "click"),
        (9.5, "wind"), (10.4, "wind"), (11.45, "chime"), (16.1, "step"), (16.55, "step"), (17.0, "step"),
        *[(17.9 + i / 1.9, "step") for i in range(6)], (21.5, "pass"), (22.0, "chime"), (23.4, "chime"), (24.3, "chime"),
        (25.55, "chime"), (27.2, "chime"), (27.25, "pass"), (28.6, "pass"), (28.7, "wind"), (29.76, "thump"), (29.78, "crack"),
        (31.0, "click"), (31.3, "click"), (31.6, "click"), (31.9, "click"), (32.0, "wind"), (33.9, "rumble"), (35.6, "thump"), (36.2, "thump"), (36.8, "thump"), (37.2, "wind"), (37.7, "pass"),
        *[(38.72 + i * .11, "step") for i in range(9)], (39.1, "pass"), (40.9, "click"), (42.05, "chime"), (44.7, "rumble"),
        *[(47.25 + i * .165, "crack") for i in range(6)], (50.1, "pass"), (50.5, "click"), (50.8, "rumble"),
        (52.47, "chime"), (52.55, "pass"), (53.9, "chime"), (54.2, "chime"), (54.5, "chime"), (56.2, "chime"),
        (58.95, "chime"), (59.4, "chime"), (62.3, "pass"), (63.65, "thump"), (64.6, "chime")]

scene = Scene(length=65.6, shots=shots, world=world, animate=animate, cast=CAST, cues=tuple(cues), music=1.15, signs=("", "СВІТЛО", "СВІТЛО"), shader=SHADER)
