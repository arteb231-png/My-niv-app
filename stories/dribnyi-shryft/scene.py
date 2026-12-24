"""«Дрібний шрифт». Усі часи T це секунди озвучки. Рендер: python build.py render."""

import sys
from math import cos, pi, sin
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter1d

import city
import kit
from city import BLOCK, BOARD, DECK, GATE_X, ROUTE, S_BIKE, S_GATE, S_WALL, SCREEN_C, SCREEN_H, SCREEN_W
from engine.animation import gesture, mood, steps
from engine.camera import Shot
from engine.characters import load, measure, pose
from engine.core import V, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from engine.lighting import SUNS
from engine.scene import Scene
from kit import AMBER, BLACK, CYAN, GLASS, GREEN, GUN, OLDWOOD, PINK, RED, STEEL, TEAL, TIMBER, WHITE, bar, quads, text

SUNS["grim"] = ((0.45, 0.62, -0.64), 0.0, 0.84)
C = {p.stem: load(p) for p in sorted((HERE / "cast").glob("*.json"))}
KAT, VIA, DRU, KUR, LYT, MON = (C[n] for n in ("kat", "viazen", "druha", "kurier", "lytsar", "chernets"))
LENGTH = 75.6
T_HIT, T_BLACK, T_WAKE = 20.88, 65.42, 66.0

# --- Натовп (стоїть у статичній сцені; матеріали реєструються в тому ж порядку щокадру) ------
STATIC = []


def crowd(m):
    rng = np.random.default_rng(17)
    kinds = ["yurba1", "yurba2", "yurba3", "yurba1", "yurba3", "yurba2", "chernets"]
    spots = [(x + rng.uniform(-0.25, 0.25), z + rng.uniform(-0.25, 0.25)) for z in (7.6, 9.3, 11.0) for x in np.arange(-8.4, 8.6, 1.75)]
    for i, (x, z) in enumerate(spots):
        if abs(x - 5.2) < 1.0 and z < 8.2 or rng.random() < 0.12:
            continue
        A = rot(np.arctan2(-x * 0.8, 1.0 - z) + rng.uniform(-0.12, 0.12))
        o = V(x, 0, z)
        film = rng.random() < 0.72
        hands = [None, None]
        if film:
            hands[1] = o + A @ V(0.30, 3.45 + rng.uniform(-0.25, 0.3), 0.62)
        elif rng.random() < 0.5:
            hands = [o + A @ V(d * 0.6, 3.7, 0.2) for d in (-1, 1)]
        pose(m, i * 0.7, C[kinds[i % 7]], o, yaw=float(np.arctan2(A[0, 2], A[2, 2])), hands=hands, nod=-0.12, expression="angry" if not film else "squint")
        if film:
            kit.phone(m, hands[1], A @ tilt(-0.12), k=WHITE if i % 3 else RED)
    o, A = V(5.35, 0, 7.5), rot(pi + 0.35)
    h, H = pose(m, 0, C["likar"], o, yaw=pi + 0.35, hands=[None, o + A @ V(0.55, 1.75, 0.5)], turn=0.1)
    kit.beak(m, h, H)
    q = o + A @ V(0.55, 1.75, 0.5)
    bar(m, V(q[0], 0, q[2]), q + up * 2.2, 0.045, OLDWOOD, 7)
    m.ball(q + up * 2.3, (0.13, 0.17, 0.13), GREEN, n=10, m=8)
    city.lamp(q + up * 2.3 - V(0, 0, 0.6), city.TOX, 0.9)
    for d in (-1, 1):  # вартові на помості
        o, A = V(3.3 * d, DECK, -1.7), rot(-0.25 * d)
        hand = o + A @ V(0.62 * d, 1.75, 0.35)
        h, H = pose(m, d, LYT, o, yaw=-0.25 * d, hands=[hand, None] if d < 0 else [None, hand])
        kit.helm(m, h, H)
        bar(m, V(hand[0], DECK, hand[2]), hand + up * 3.0, 0.045, GUN, 7)
        m.shape(hand + up * 3.0, [0.10, 0.001], [0, 0.6], STEEL, n=6)
    STATIC[:] = m.materials


def world(m):
    city.world(m)
    crowd(m)


# --- Кат і сокира ---------------------------------------------------------------
KAT_O = V(-1.92, DECK, 1.35)
_swing = PchipInterpolator(
    [-1, 0.15, 0.9, 1.9, 2.4, 18.35, 18.75, 19.15, 19.9, 20.72, T_HIT, 21.2, 58, 60.5, 62.7, 64.0, 64.68, 65.42, 65.9, 66.0, 74.0, 74.55, 80],
    [1.75, 1.62, 0.65, -0.42, -0.50, -0.55, 0.05, 0.72, 0.86, 1.00, 1.93, 1.93, 1.93, 1.20, 1.10, -0.50, -0.58, 1.75, 1.93, -0.50, -0.55, 1.6, 1.93])


def executioner(m, T):
    phi = float(_swing(T))
    f, w = V(1, 0, 0), V(0, 0, 1)
    down = ease(0.7, 1.93, phi)
    lean = -0.10 * (1 - ease(-0.5, 0.6, phi)) + 0.42 * down
    smile = ease(10.2, 10.9, T) * (1 - ease(17.6, 18.2, T)) + 0.75 * ease(63.2, 64.0, T) * (T < T_BLACK) + 0.9 * ease(67.6, 68.4, T)
    face = {"smug": 1.0, "mouthCurve": 0.35 + 1.15 * smile, "mouthW": 0.95 + 0.45 * smile, "teeth": smile, "mouthOpen": 0.32 * smile, "blush": 0, "blink": 0}
    b = measure(KAT)
    bob = -0.22 * down
    hip = KAT_O + V(0, b.hip + bob * b.size, 0)
    sh = hip + V(sin(lean) * b.shoulder, cos(lean) * b.shoulder, 0)
    axis = V(sin(phi), cos(phi), 0)
    edge = V(cos(phi), -sin(phi), 0)
    grip = sh + axis * 0.72 + f * 0.12
    look = 0.25 * (1 - down)
    nod = 0.30 * ease(2.2, 3.0, T) * (T < 60) + 0.32 * (T > 60)
    pose(m, T, KAT, KAT_O, yaw=pi / 2, lean=lean, bob=bob, turn=-0.55 + look, nod=nod, expression=face, id="kat",
         hands=[grip - axis * 0.30 + w * 0.06, grip + axis * 0.22 - w * 0.06])
    return kit.axe(m, grip, axis, edge)


# --- Бранець на плаці --------------------------------------------------------------
def kneel(m, T, spec, name, back, stand, face, look=0.0, nod=0.35, freed=False):
    """back: 0 голова на плаці, 1 відсахнувся; stand: 0 на колінах, 1 стоїть. Повертає зап'ястя."""
    b = measure(spec)
    hip = V(0, DECK + lerp(0.86, b.hip, stand), 0.12 - 0.55 * back)
    lean = lerp(1.16, 0.10, back)
    B = tilt(lean)
    sh = [hip + B @ V(0.2 * d, b.shoulder, 0) for d in (-1, 1)]
    rest = [V(0.66 * d, DECK + 0.62, 1.45) for d in (-1, 1)]
    pull = [V(0.42 * d, DECK + 1.28 + 0.03 * sin(31 * T + d), 0.62) for d in (-1, 1)]
    free = [sh[i] + V(0.45 * d, -0.6 + 0.35 * sin(9 * T + d), 0.45) for i, d in enumerate((-1, 1))]
    k = ease(0.25, 0.8, back)
    hands = [lerp(rest[i], pull[i], k) if not freed else lerp(pull[i], free[i], ease(T_HIT, 21.5, T)) for i in (0, 1)]
    feet = [(V(0.2 * d, DECK + 0.05, lerp(-0.85, -0.45, stand)), None, tilt(lerp(0.9, 0.0, stand))) for d in (-1, 1)]
    h, H = pose(m, T, spec, hip - V(0, b.hip, 0), lean=lean, turn=look, nod=nod, feet=feet, hands=hands, expression=face, id=name)
    for i in (0, 1):
        kit.cuff(m, hands[i] + V(0, 0.02, -0.05), hands[i] - sh[i])
    return hands, h, H


STAPLE = BLOCK + V(0, 0.87, 0.0)
RING = BLOCK + V(0, 0.50, 0.62)


def shackles(m, hands, taut):
    """Вільні ланцюги звисають перед плахою, натягнуті лягають зверху під лезо."""
    for h, d in zip(hands, (-1, 1)):
        mid = lerp(BLOCK + V(0.44 * d, 0.36, 0.56), STAPLE + V(0.04 * d, 0, 0), ease(0.25, 0.9, taut))
        kit.chain(m, h, mid, 0.05 * (1 - taut), 0.95)
        kit.chain(m, mid, RING + V(0, 0, 0.05), 0.03, 0.95)
    kit.torus(m, RING, eye3 @ tilt(pi / 2), 0.12, 0.03, GUN, 16, 6)


def flying_links(m, T):
    rng = np.random.default_rng(9)
    age = (T - T_HIT) * (0.42 if T < 21.9 else 1.0)  # сповільнено
    if not 0 <= age < 1.0:
        return
    for j in range(11):
        v = V(rng.uniform(-2.4, 2.4), rng.uniform(1.4, 4.0), rng.uniform(-0.4, 3.0))
        p = STAPLE + v * age - up * 4.6 * age**2
        kit.link(m, p, unit(rot(j + 5 * age) @ V(0.4, 1, 0.3)), j + 6 * age, STEEL, 0.95)
    for j in range(8):  # тріски
        v = V(rng.uniform(-2, 2), rng.uniform(1, 3.2), rng.uniform(-1, 2))
        p = STAPLE + v * age - up * 4.6 * age**2
        m.box(p, (0.05, 0.22, 0.04), OLDWOOD, 0, rot(j * 2 + 7 * age) @ roll(j + 5 * age))


def sparks(m, T, t0, p, n=26, power=4.5, seed=1, life=0.5, k=AMBER):
    age = T - t0
    if not 0 <= age < life:
        return
    rng = np.random.default_rng(seed)
    for j in range(n):
        v = unit(rng.normal(size=3) + V(0, 0.7, 0)) * power * rng.uniform(0.4, 1.0)
        a = age + 0.0
        q = p + v * a - up * 5 * a * a
        d = v - up * 10 * a
        if a < life * rng.uniform(0.5, 1):
            bar(m, q, q - d * 0.035, 0.014, k, 4)


# --- Біг і байк -------------------------------------------------------------------
_run = PchipInterpolator([22.9, 23.35, 24.4, 25.4, 26.3, 26.78], [0, 1.9, 8.3, 14.8, 20.6, S_BIKE - 1.0])
_ride = PchipInterpolator(np.array([27.15, 27.55, 28.1, 28.8, 29.6, 30.4, 31.2, 32.0, 32.6, 33.05, 33.5]),
                          S_BIKE + (S_GATE - S_BIKE) * np.array([0, 0.008, 0.07, 0.20, 0.37, 0.545, 0.72, 0.865, 0.95, 0.988, 1.0]))
_alley = PchipInterpolator([38.35, 38.75, 40.1, 40.6], [S_GATE + 0.4, S_GATE + 2.4, S_WALL - 1.6, S_WALL])
STRIDE = 1.42


def ride_s(T):
    return float(_ride(min(max(T, 27.15), 33.5)))


def bike_frame(T):
    s = ride_s(T)
    p, _ = ROUTE.frame(s)
    v = (ride_s(T + 0.05) - ride_s(T - 0.05)) / 0.1
    k = (ROUTE.yaw(s + 0.8) - ROUTE.yaw(s - 0.8) + pi) % (2 * pi) - pi
    bank = np.clip(-k / 1.6 * v * v * 0.055, -0.6, 0.6)
    skid = 0.85 * ease(32.75, 33.4, T)
    bank += 0.32 * gesture(T, 32.7, 33.6)
    wheelie = 0.30 * gesture(T, 27.45, 28.5)
    return p, rot(ROUTE.yaw(s) + skid) @ tilt(-wheelie) @ roll(bank), s


def runner(m, T, spec, s, name, face, turn=0.0, lane=0.0, chains=True, hands=None):
    phase = s / STRIDE

    def at(j, d):
        p, R = ROUTE.frame((j + 0.5) * STRIDE)
        return p + R @ V(0.15 * d + lane, 0, 0)

    feet = steps(phase, at, heading=lambda j: ROUTE.yaw((j + 0.5) * STRIDE), contact=0.62)
    p, A = ROUTE.frame(s)
    o = p + A @ V(lane, 0, 0)
    sw = cos(phase * pi)
    z = measure(spec).size
    if hands is None:
        hands = [o + z * (A @ V(0.40 * d, 1.62 + 0.16 * d * sw, 0.18 + d * sw * 0.62)) for d in (-1, 1)]
    h, H = pose(m, T, spec, o, ROUTE.yaw(s), feet=feet, hands=hands, bob=0.13 * sin(phase * pi) ** 2 - 0.05, lean=0.30, bank=0.06 * sw, turn=turn, nod=-0.05, expression=face, id=name)
    if chains:
        for i, d in enumerate((-1, 1)):
            kit.cuff(m, hands[i] + V(0, 0.02, 0), hands[i] - (o + up * 2.4))
            kit.chain(m, hands[i], hands[i] + A @ V(0.05 * d, -0.42, -0.28 * abs(sw) - 0.12), 0.0, 0.8)
    return o, A, h


def hero(m, T):
    """Де б не був герой. Повертає точку голови."""
    if T < 22.2:
        back = ease(19.72, 20.25, T)
        stand = ease(21.35, 22.05, T)
        awake = ease(3.05, 3.35, T)
        face = mood(T, [(0, "neutral"), (3.2, "fear"), (5.6, "scared"), (8.6, "fear"), (12, "scared"), (18.4, "fear"), (20.9, "fear"), (21.7, "determined")], blinks=(5.0, 7.0, 9.3))
        if awake < 1:
            face["blink"] = 1 - awake
        look = 0.42 - 0.67 * ease(4.6, 5.1, T) + 0.75 * gesture(T, 4.7, 6.0) + 0.55 * gesture(T, 5.8, 7.4) - 0.75 * ease(7.3, 7.9, T) * (1 - ease(19.5, 19.9, T))
        nod = lerp(0.42, -0.25, ease(7.2, 7.9, T) * (1 - ease(20.4, 20.8, T))) + 0.25 * ease(20.9, 21.2, T) * (1 - ease(21.6, 22, T))
        hands, h, _ = kneel(m, T, VIA, "viazen", back, stand, face, look, nod, freed=T > T_HIT)
        if T < T_HIT:
            shackles(m, hands, back)
        else:
            for x in hands:
                kit.chain(m, x, x + V(0.02, -0.45, 0.05 * sin(20 * T)), 0.0, 0.9)
        return h
    if T < 22.92:  # стрибок із помосту
        u = (T - 22.2) / 0.72
        a, b_ = V(0, DECK, -0.43), ROUTE.at(0)
        o = lerp(a, b_, u) + up * 1.55 * 4 * u * (1 - u) * 0.8
        yaw = lerp(0.3, ROUTE.yaw(0), ease(0, 0.4, u))
        A = rot(yaw)
        feet = [(o + A @ V(0.2 * d, 0.45 * sin(pi * u) + 0.25 * (d > 0) * sin(pi * u), 0.75 * d * sin(pi * u)), None, A @ tilt(0.3 * d)) for d in (-1, 1)]
        hands = [o + A @ V(0.95 * d, 2.7 + 0.5 * sin(pi * u), 0.2 - 0.3 * d) for d in (-1, 1)]
        h, _ = pose(m, T, VIA, o, yaw, feet=feet, hands=hands, lean=0.25, expression="determined", id="viazen")
        for x in hands:
            kit.chain(m, x, x + V(-0.35, -0.15, 0.1), 0.05, 0.8)
        return h
    if T < 26.78:
        face = mood(T, [(0, "determined"), (24.0, "scared"), (25.6, "determined")])
        return runner(m, T, VIA, float(_run(T)), "viazen", face, turn=0.5 * gesture(T, 24.6, 25.5))[2]
    if T < 38.35:
        o, R, s = bike_frame(T)
        u = ease(26.78, 27.2, T)
        look = 0.9 * gesture(T, 28.7, 29.7) - 0.6 * gesture(T, 30.9, 32.0) - 0.85 * ease(32.9, 33.4, T) * (1 - ease(37.9, 38.3, T))
        up_ = ease(33.2, 33.7, T)
        face = mood(T, [(0, "determined"), (28.8, "scared"), (29.8, "determined"), (31.1, "fear"), (32.2, "determined"), (33.3, "scared"), (35.8, "fear"), (37.4, "squint")], blinks=(34.45, 36.6))
        lean = lerp(0.72, 0.16, up_)
        rider_o = lerp(ROUTE.at(S_BIKE - 1.0) + up * 0.25 * sin(pi * u), o, u) if u < 1 else o
        h, _ = kit.rider(m, T, VIA, rider_o + up * (0.55 * sin(pi * u) if u < 1 else 0), R, "viazen", face, lean, turn=look, nod=-0.18 * up_)
        return h
    if T < 40.6:
        return runner(m, T, VIA, float(_alley(T)), "viazen", mood(T, [(0, "determined"), (39.9, "fear")]))[2]
    if T < 60.55:
        drag = ease(59.25, 60.5, T)
        p, _ = ROUTE.frame(S_WALL)
        o = p - V(0, 0, 6.5 * drag)
        face = mood(T, [(0, "scared"), (42.9, "squint"), (45.2, "fear"), (47.2, "fear"), (49.0, "squint"), (52.3, "sad"), (56.3, "fear"), (59.2, "fear")], blinks=(41.6, 43.9, 47.9, 50.4, 53.4, 55.2))
        kneelk = 0.5 * ease(46.9, 47.9, T) * (1 - ease(59.0, 59.3, T))
        rest = [o + V(0.5 * d, 1.55 - 0.3 * kneelk, 0.15) for d in (-1, 1)]
        held = [o + V(0.85 * d, 2.1, 0.55 + 0.15 * sin(12 * T + d)) for d in (-1, 1)]
        g = ease(59.0, 59.3, T)
        hands = [lerp(rest[i], held[i], g) for i in (0, 1)]
        feet = None if drag == 0 else [(o + V(0.22 * d, 0.0, 0.55 + 0.12 * sin(14 * T + d)), None, tilt(-0.5)) for d in (-1, 1)]
        nod = lerp(-0.28, 0.16, ease(54.1, 54.8, T)) * (1 - g)
        h, _ = pose(m, T, VIA, o, 0.0, turn=0.12 * sin(1.3 * T), nod=nod, bob=-0.1 * kneelk, lean=lerp(0.03, -0.28, g), hands=hands, feet=feet, expression=face, id="viazen")
        for x in hands:
            kit.cuff(m, x + V(0, 0.05, 0), V(0, 1, 0.1))
            kit.chain(m, x, x + V(0, -0.45, 0.03), 0.0, 0.8)
        return h
    if T < T_WAKE:
        shout = ease(61.4, 61.6, T) * (1 - ease(62.4, 62.7, T))
        face = {**mood(T, [(0, "fear"), (62.6, "cry"), (64.4, "fear")]), "mouthOpen": 0.55 + 0.75 * shout}
        look = 0.32 * sin(7.5 * T) * (1 - ease(62.4, 62.8, T)) - 0.5 * ease(64.3, 64.7, T)
        hands, h, _ = kneel(m, T, VIA, "viazen", 0.16 + 0.14 * shout, 0, face, look, lerp(0.05, -0.2, ease(64.3, 64.7, T)))
        shackles(m, hands, 0.3)
        return h
    look = 0.7 * gesture(T, 68.9, 70.2) - 0.55 * ease(66.2, 66.8, T) * (1 - ease(68.4, 68.9, T)) - 0.6 * ease(71.0, 71.8, T)
    face = mood(T, [(0, "fear"), (69.0, "fear"), (70.4, "cry"), (72.8, "fear")], blinks=(68.6, 70.9))
    hands, h, _ = kneel(m, T, DRU, "druha", 0.06, 0, face, look, 0.30 - 0.45 * ease(71.0, 71.8, T))
    shackles(m, hands, 0.0)
    return h


def courier(m, T):
    if not 23.5 < T < 30.0:
        return
    p, R = ROUTE.frame(S_BIKE)
    fall = ease(26.72, 27.12, T)
    o = p + R @ V(-1.05 - 1.2 * fall, 0, 0.2)
    yaw = ROUTE.yaw(S_BIKE) + 0.9
    A = rot(yaw)
    if fall == 0:
        hand = o + A @ V(0.35, 1.95, 0.6)
        pose(m, T, KUR, o, yaw, nod=0.32, hands=[None, hand], expression=mood(T, [(0, "neutral"), (26.3, "scared")]), id="kurier")
        kit.phone(m, hand, A @ rot(pi))
        return
    b = measure(KUR)
    hip = o + V(0, lerp(b.hip, 0.42, fall), 0)
    feet = [(hip + A @ V(0.35 * d, -0.1 + 0.35 * sin(pi * fall), 1.35), None, A @ tilt(-0.9 * fall)) for d in (-1, 1)]
    hands = [hip + A @ V(0.9 * d, 0.9 * (1 - fall) + 0.15, -0.55 * fall) for d in (-1, 1)]
    pose(m, T, KUR, hip - V(0, b.hip, 0), yaw, lean=-0.75 * fall, feet=feet, hands=hands, expression="scared", id="kurier")


# --- Погоня -------------------------------------------------------------------------
_knight = PchipInterpolator([23.2, 24.8, 26.4, 27.6, 28.5], [-7.0, 2.0, 11.0, 17.0, 24.0])


def knight_s(T, lag):
    base = float(_knight(min(max(T, 23.2), 28.5)))
    if T > 28.0:
        k = ease(28.0, 29.2, T)
        base = lerp(base, ride_s(T) - 6.3 - 2.5 * ease(30.5, 32.0, T), k)
        base = min(base, S_GATE - 7.2)
    return base - lag


def knights(m, T):
    lights = []
    if 23.2 < T < 41.0:
        for i, (lane, lag) in enumerate([(-1.35, 0.0), (1.45, 1.9), (0.1, 5.2)]):
            s = knight_s(T, lag)
            p, R0 = ROUTE.frame(s)
            v = (knight_s(T + 0.05, lag) - knight_s(T - 0.05, lag)) / 0.1
            k = (ROUTE.yaw(s + 0.8) - ROUTE.yaw(s - 0.8) + pi) % (2 * pi) - pi
            R = R0 @ roll(np.clip(-k / 1.6 * v * v * 0.05, -0.5, 0.5))
            o = p + R0 @ V(lane + 0.18 * sin(1.9 * T + 2 * i), 0, 0)
            kit.bike(m, o, R, s / 0.54, BLACK, RED, shield=True)
            lance = o + R @ V(0.62, 1.78, 0.35)
            h, H = kit.rider(m, T, LYT, o, R, f"lytsar{i}", lean=0.42, hands=[None, lance])
            kit.helm(m, h, H)
            tip = lance + R @ V(-0.05, 0.12 + 0.05 * sin(6 * T + i), 3.6)
            bar(m, lance - R @ V(0, 0.05, 1.3), tip, 0.045, GUN, 7)
            m.shape(tip, [0.09, 0.001], [0, 0.55], STEEL, R=kit._frame(unit(tip - lance)), n=6)
            q = lerp(lance, tip, 0.78)
            wave = [q - R @ V(0, 0.05 + 0.03 * sin(14 * T + j * 1.3), 0.32 * j) for j in range(5)]
            quads(m, [[wave[j], wave[j + 1], wave[j] - up * (0.36 - 0.07 * j), wave[j + 1] - up * (0.29 - 0.07 * j)] for j in range(4)], RED, R @ V(1, 0, 0))
            lights.append((o + R @ V(0, 1.2, 2.6), np.array((1.5, 1.5, 1.6)) * 0.5))
    if 51.0 < T < 60.6:  # пішки, зі спини
        for d in (-1, 1):
            a, b = V(1.5 * d, 0, -28.0), V(1.12 * d, 0, -14.1)
            n = 13
            u = (T - 51.5 - 0.25 * (d > 0)) / 7.4
            phase = (n + 1) * sat(u)
            back = ease(59.25, 60.5, T) * 6.5
            at = lambda j, dd: lerp(a, b, min(max(j, 0), n) / n) + V(0.2 * dd, 0, 0)
            feet = steps(phase, at, heading=lambda j: 0.0)
            o = lerp(a, b, sat((phase - 0.5) / n)) - V(0, 0, back)
            grab = ease(58.75, 59.05, T)
            hands = [o + V(0.5 * e, 1.7, 0.25 + 0.2 * e * cos(pi * phase) * (u < 1)) for e in (-1, 1)]
            i = 0 if d > 0 else 1
            hands[i] = lerp(hands[i], V(0.55 * d, 2.35, -13.35 - back), grab)
            if back > 0:
                feet = [(o + V(0.2 * e, 0.12 * max(0, sin(9 * T + e * 1.5)), 0.3 * sin(9 * T + e * 1.5)), None, eye3) for e in (-1, 1)]
            h, H = pose(m, T, LYT, o, 0.0, feet=feet, hands=hands, bob=0.05 * sin(pi * phase) ** 2, id=f"варта{d}")
            kit.helm(m, h, H)
    if 60.55 <= T < T_WAKE:  # тримають на плаці
        for d in (-1, 1):
            o = V(0.98 * d, DECK, -0.35)
            hands = [None, None]
            hands[0 if d > 0 else 1] = V(0.32 * d, DECK + 1.5, 0.55)
            h, H = pose(m, T, LYT, o, -0.35 * d, lean=0.18, hands=hands, id=f"помост{d}")
            kit.helm(m, h, H)
    return lights


def drones(m, T):
    if not 28.5 < T < 38.4:
        return
    for i, (dx, dy, dz, ph) in enumerate([(-2.3, 6.2, 3.5, 0.0), (1.9, 7.2, 0.5, 1.7), (-0.4, 8.4, -4.0, 3.1), (3.0, 9.3, -8.0, 4.4)]):
        s = min(ride_s(T) + dz, S_GATE - 1.5 + 0.8 * i)
        p, R = ROUTE.frame(s)
        come = 1 - ease(28.8, 30.6, T)
        o = p + R @ V(dx + 0.5 * sin(1.7 * T + ph), dy + 0.35 * sin(2.3 * T + ph) + 9 * come, 0)
        kit.drone(m, o, R @ tilt(0.24) @ roll(0.18 * sin(1.7 * T + ph)), T + ph)
    rng = np.random.default_rng(4)
    for j in range(9):
        t1 = 31.35 + 0.19 * j
        s1 = ride_s(t1) + rng.uniform(-1.5, 3.0)
        p, R = ROUTE.frame(s1)
        hit = p + R @ V(rng.choice([-1, 1]) * rng.uniform(0.7, 2.4), 0.05, 0)
        d = unit(R @ V(rng.uniform(-0.2, 0.2), -0.85, 0.9))
        if t1 - 0.28 < T < 36:
            kit.bolt(m, hit - d * max(0, t1 - T) * 26 - d * 0.35, d)
            sparks(m, T, t1, hit, 9, 3.2, j, 0.25)


# --- Екрани --------------------------------------------------------------------------
def board(m, T):
    """Табло над помостом."""
    c, ex = BOARD + V(0, 0, 0.20), V(1, 0, 0)
    blink = sin(5 * T) > -0.4
    final = T > T_WAKE
    n = "99" if T > 71.05 and final else "100"
    if final and 70.9 < T < 71.05:
        n = "##"
    text(m, "ЛИШИЛОСЯ" if T > 70.2 and final else "СТРАТА №", c + V(0, 1.16, 0), 0.62, WHITE, rows=28)
    text(m, n, c + V(0, 0.14, 0), 1.9, RED if n != "99" or blink else AMBER, rows=44)
    if blink:
        m.ball(c + V(-2.86, -1.36, 0), (0.11, 0.11, 0.03), RED, n=12, m=6)
    text(m, "НАЖИВО", c + V(-2.68, -1.36, 0), 0.38, RED, align=0, rows=22)
    views = 200148 + int(61 * T) + (47000 if T > 60 else 0)
    text(m, f"{views:,}".replace(",", " "), c + V(2.95, -1.36, 0), 0.38, WHITE, align=1, rows=22)


CONTRACT = """УГОДА
1. ВИКОНАВЕЦЬ ДІЄ
ВІД ІМЕНІ КОРОНИ,
ЦЕРКВИ ТА ПАРТНЕРІВ.
2. СОКИРУ НАДАЄ
ПЛАТФОРМА.
3. ПРИЧИНУ ВИРОКУ
ВКАЗАНО В ДОДАТКУ.
4. ДОДАТОК ВІДСУТНІЙ.
5. СКАРГИ ПРИЙМАЮТЬ
ЛИШЕ ВІД ЖИВИХ.
6. ТРАНСЛЯЦІЯ Є
ВЛАСНІСТЮ ПЛАТФОРМИ.
7. КОМІСІЯ З ДОНАТІВ: 70%
8. СОВІСТЬ НЕ Є
ПІДСТАВОЮ ВІДМОВИ.
9. НАТИСКАЮЧИ «ЗГОДЕН»,
ВИ ПІДТВЕРДЖУЄТЕ,
ЩО ПРОЧИТАЛИ.
10. ВИ НЕ ПРОЧИТАЛИ.
11. МИ ЗНАЄМО.""".split("\n")
LEFT = V(-1, 0, 0)  # читацьке «праворуч» на екрані у провулку
SMALL = [[("КОЖЕН", 56.03), ("ВИРОК", 56.40)], [("ВИКОНАВЕЦЬ", 56.88)], [("ВІДБУВАЄ", 57.55)], [("ОСОБИСТО", 58.24)]]
FLOOR = SCREEN_C[1] - SCREEN_H / 2
COLUMN = 3.4


def fit(m, s, y, h, k, rows=24, width=COLUMN):
    """Рядок у вузькій колонці: від лівого краю, не ширше за width."""
    h = min(h, width / kit.glyphs(s, "Oswald", rows)[1])
    text(m, s, V(COLUMN / 2, y, SCREEN_C[2] - 0.04), h, k, LEFT, align=0, rows=rows)


def signature(m, c, k, u):
    x = np.linspace(0, 1, 170)
    a = 2 * pi * 5 * x
    env = np.interp(x, [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1], [1.5, 1.25, 0.55, 0.9, 0.45, 0.62, 0.35, 0.1])
    y = 0.40 * np.cos(a) * env + 0.12 * x
    px = x + 0.085 * np.sin(a) * (0.4 + 0.6 * env) + 0.10 * y
    pts = [c + LEFT * (u - 0.52) * 2.7 + up * v for u, v in zip(px, y)]
    pts += [c + LEFT * (1.35 - 3.0 * v) - up * (0.40 + 0.10 * v * (1 - v) * 4) for v in np.linspace(0, 1, 12)]
    for a, b in list(zip(pts, pts[1:]))[: int(180 * u)]:
        bar(m, a, b, 0.034, k, 5)


def verdict_screen(m, T):
    c = SCREEN_C - V(0, 0, 0.04)
    top, bot = c[1] + SCREEN_H / 2, c[1] - SCREEN_H / 2
    rng = np.random.default_rng(int(T * 18))
    if T < 39.65 or T > 60.6:
        return
    if T < 41.35:
        for j in range(14):
            y = rng.uniform(bot, top)
            w = rng.uniform(0.3, SCREEN_W) * ease(39.65, 40.3, T)
            m.box(V(rng.uniform(-1, 1) * (SCREEN_W - w) / 2, y, c[2]), (w, rng.uniform(0.02, 0.16), 0.02), [WHITE, CYAN, RED][j % 3])
        if T > 40.4:
            text(m, "ВИРОК", c + up * 0.3 + LEFT * rng.uniform(-0.12, 0.12), 1.7, WHITE, LEFT, rows=40)
        return
    if T < 48.25:
        y = c[1]
        fit(m, "ВЕЖИНСЬКИЙ СУД / АРХІВ", y + 2.62, 0.36, CYAN)
        m.box(c + up * 2.30, (COLUMN, 0.03, 0.02), CYAN)
        fit(m, "ВИРОК №100", y + 1.72, 1.05, WHITE, 40)
        fit(m, "ОСКАРЖЕННЮ НЕ ПІДЛЯГАЄ", y + 1.02, 0.40, WHITE)
        fit(m, "ПРОВИНА:", y + 0.34, 0.60, AMBER, 30)
        if T > 44.85:
            if T > 45.5 or sin(38 * T) > 0:
                fit(m, "НЕ ВСТАНОВЛЕНА", y - 0.38, 0.95, RED, 38)
        elif sin(9 * T) > 0:
            m.box(V(COLUMN / 2 - 0.17, y - 0.38, c[2]), (0.34, 0.5, 0.02), AMBER)
        fit(m, "ПІДПИС ВИКОНАВЦЯ:", y - 1.16, 0.44, WHITE)
        m.box(c - up * 2.72, (COLUMN, 0.025, 0.02), WHITE)
        signature(m, c - up * 2.06, RED, ease(45.95, 46.9, T))
        return
    # угода: гортається вгору, внизу кнопка і дрібний шрифт
    y0 = lerp(0.0, 10.9, ease(48.9, 51.2, T) * 0.82 + 0.18 * ease(48.4, 51.3, T))
    clip = (bot + 2.12, top - 0.1)
    for j, line in enumerate(CONTRACT):
        y = top - 0.65 - 0.68 * j - (0.3 if j else 0) + y0
        if clip[0] - 0.5 < y < clip[1] + 0.5:
            text(m, line, V(COLUMN / 2, y, c[2]), 0.42 if j else 0.80, WHITE if j else CYAN, LEFT, align=0, rows=22 if j else 34, clip=clip)
    m.box(V(0, bot + 2.08, c[2]), (SCREEN_W - 0.2, 0.03, 0.02), CYAN)
    press = ease(51.95, 52.05, T) * (1 - ease(52.25, 52.5, T))
    on = T > 52.0
    m.box(V(0, bot + 1.60, c[2] + 0.02 * press), (2.7 - 0.12 * press, 0.72 - 0.05 * press, 0.03), GREEN if on else CYAN)
    m.box(V(0, bot + 1.60, c[2] - 0.012 + 0.02 * press), (2.6 - 0.12 * press, 0.62 - 0.05 * press, 0.03), GREEN if press > 0.3 else GLASS)
    text(m, "ЗГОДЕН", V(0, bot + 1.60, c[2] - 0.04), 0.52, BLACK if press > 0.3 else GREEN if on else WHITE, LEFT, rows=30)
    for row, line in enumerate(SMALL):
        h, gap = 0.20, 0.06
        ws = [kit.glyphs(w, "Oswald", 30)[1] * h for w, _ in line]
        x = (sum(ws) + gap * (len(ws) - 1)) / 2
        for (w, t0), width in zip(line, ws):
            text(m, w, V(x, FLOOR + 1.00 - 0.235 * row, c[2]), h, RED if T > t0 else WHITE, LEFT, align=0, rows=30)
            x -= width + gap


def star5(m, c, r, k, ex):
    a = np.arange(11) * pi / 5
    rad = r * np.where(np.arange(11) % 2, 0.42, 1.0)
    p = [c + ex * (q * sin(b)) + up * (q * cos(b)) for q, b in zip(rad, a)]
    quads(m, [[c, x, y, y] for x, y in zip(p, p[1:])], k, np.cross(ex, up))


def gate_screen(m, T):
    if not 28 < T < 41:
        return
    c, ex = V(GATE_X + 1.78, 8.9, -29.9), V(0, 0, -1)
    if T < 34.48:
        text(m, "КОНТРОЛЬ ОБЛИЧЧЯ", c + up * 0.2, 0.78, CYAN, ex, rows=30)
        m.box(c - up * 0.6, (0.02, 0.08, 5.0 * ease(33.2, 34.4, T)), CYAN)
    elif T < 37.1:
        if T > 35.2 or sin(30 * T) > 0:
            text(m, "ВАС УЖЕ", c + up * 0.55, 0.95, RED, ex, rows=34)
            text(m, "СТРАЧЕНО", c - up * 0.48, 1.12, RED, ex, rows=36)
    else:
        text(m, "ОЦІНІТЬ СЕРВІС", c + up * 0.55, 0.82, WHITE, ex, rows=32)
        for j in range(5):
            on = T > 37.45 + 0.13 * j
            star5(m, c - up * 0.45 + ex * (j - 2) * 0.98, 0.42, AMBER if on else GUN, ex)


def scanner(m, T, head):
    if not 33.2 < T < 34.5:
        return
    y = head[1] + 0.55 * cos((T - 33.2) * 2 * pi / 0.65)
    src = V(GATE_X + 1.7, 7.4, -29.9)
    for d in np.linspace(-0.55, 0.55, 9):
        bar(m, src, V(head[0], y, head[2] + d), 0.008, RED, 3)
    bar(m, V(head[0] - 0.44, y, head[2] - 0.6), V(head[0] - 0.44, y, head[2] + 0.6), 0.016, RED, 4)


# --- Дрібниці, що літають ----------------------------------------------------------------
def tumble(m, T):
    """Герой зносить ящики на ринку."""
    t0 = 24.95
    rng = np.random.default_rng(2)
    c = ROUTE.at(float(_run(t0)) + 0.6) + ROUTE.frame(float(_run(t0)))[1] @ V(-0.9, 0, 0)
    R0 = ROUTE.frame(float(_run(t0)))[1]
    for j in range(5):
        p0 = c + V(0.75 * (j % 2), 0.36 + 0.72 * (j // 2), 0.1 * j)
        if T < t0:
            if T > 22:
                kit.crate(m, p0, rot(0.2 * j), 0.66)
            continue
        a = min(T - t0, 1.3)
        v = R0 @ V(rng.uniform(-2.6, 0.4), rng.uniform(1.5, 3.5), rng.uniform(1.5, 4.5))
        p = p0 + v * a - up * 4.9 * a * a
        p[1] = max(p[1], 0.36)
        if T < 29:
            kit.crate(m, p, rot(0.2 * j + 3 * a) @ tilt(4 * a * (j % 2 * 2 - 1)), 0.66)
    if 0 <= T - t0 < 0.9:
        for j in range(16):
            a = T - t0
            v = R0 @ V(rng.uniform(-2, 1), rng.uniform(2, 4.5), rng.uniform(1, 5))
            m.ball(c + up + v * a - up * 4.9 * a * a, (0.13, 0.12, 0.13), [kit.BLOOD, kit.SACK, TEAL][j % 3], n=8, m=6)


def seller(m, T):
    """Продавець індульгенцій із терміналом."""
    if not 11 < T < 27:
        return
    p = V(13.6, 0, ROUTE.at(ROUTE.nearest(13.2, 4))[2] + 2.75)
    yaw = pi + 0.3
    A = rot(yaw)
    hand = p + A @ V(0.45, 2.0 + 0.1 * sin(3 * T), 0.75)
    pose(m, T, MON, p, yaw, hands=[None, hand], turn=-0.5 + 1.2 * ease(24.0, 24.9, T), expression=mood(T, [(0, "smug"), (24.3, "surprised")]), id="chernets")
    m.box(hand + A @ V(0, 0.18, 0.03), (0.36, 0.5, 0.05), BLACK, 0, A)
    kit.qr(m, hand + A @ V(0, 0.2, 0.06), 0.3, WHITE, A @ V(1, 0, 0))


def pulses(m, T, eye):
    for i, (a, b) in enumerate(city.CABLES):
        mid = city.cable_point(a, b, 0.5)
        if np.linalg.norm(mid - eye) > 34:
            continue
        for j in range(5):
            u = (T * 0.75 + j / 5 + 0.37 * i) % 1
            p, q = city.cable_point(a, b, u), city.cable_point(a, b, max(0, u - 0.05))
            bar(m, p, q, 0.05, CYAN if i % 3 else PINK, 6)


def fires(m, T):
    for d in (-1, 1):
        p = V(4.6 * d, 1.95, city.FIRE_Z)
        for j in range(9):
            u = (T * 1.7 + j / 9 + 0.13 * d) % 1
            a = 2.4 * j + 3 * T
            r = 0.27 * (1 - u) ** 0.7
            m.ball(p + V(0.24 * sin(a) * (1 - u), 0.15 + 1.25 * u, 0.24 * cos(a) * (1 - u)), (r, r * 1.7, r), AMBER if j % 3 else RED, n=8, m=6)
        m.air.smoke(p + up * 1.1, T, 0.8)


# --- Світло -------------------------------------------------------------------------------
def lights(m, T, extra):
    fl = 1 + 0.16 * sin(17 * T) * sin(5.3 * T)
    L = [(p, c * (fl if i < 0 else 1)) for i, (p, c) in enumerate(city.LAMPS)]
    L += extra
    if 27.2 < T < 41:
        o, R, _ = bike_frame(T)
        L.append((o + R @ V(0, 1.3, 2.8), np.array((1.2, 1.35, 1.5)) * 0.62))
        L.append((o + R @ V(0, 0.7, -1.4), np.array((0.1, 0.9, 1.1)) * 0.28))
    if 39.65 < T < 60.6:
        flick = 1 + 0.25 * sin(47 * T) * (T < 41.4)
        c = np.array((0.75, 0.95, 1.15)) if T < 44.85 else np.array((1.5, 0.30, 0.25)) if T < 48.25 else np.array((0.55, 1.0, 1.1))
        if 52.0 < T < 53.0:
            c = np.array((0.3, 1.7, 0.6))
        for y in (2.4, 6.2):
            L.append((V(0, y, city.WALL_Z - 2.4), c * 1.3 * flick))
    if 34.48 < T < 41:
        for d in (-1, 1):
            L.append((V(1.5, 4.0, -29.9 + 2.5 * d), np.array((2.6, 0.12, 0.08)) * (0.75 + 0.45 * sin(11 * T + d))))
    a = m.eye + 0.0
    f = FOCUS(T)
    c = lerp(a, f, 0.55)
    d = np.array([np.linalg.norm(p - c) for p, _ in L])
    idx = np.argsort(d)[:13]
    far = d[idx[-1]]
    P, K = np.zeros((12, 3)), np.zeros((12, 3))
    for j, i in enumerate(idx[:12]):
        P[j] = L[i][0]
        K[j] = np.asarray(L[i][1]) * (1 - ease(0.78 * far, far, d[i]))
    alarm = 0.0
    if 34.48 < T < 38.6:
        alarm = 0.55 + 0.45 * sin(11 * T)
    m.uniforms.update(lampP=P, lampC=K, alarm=float(alarm))


def FOCUS(T):
    shot = scene.shots[1] if T >= T_WAKE else scene.shots[0]
    a = shot.spline(T)
    return a[:3] + a[3:6] * min(a[6], 14.0)


def flashes(m, T):
    """Єдине рухоме світло, що б'є і по персонажах."""
    f, p = 0.0, V(0, 0, 0)
    if T_HIT <= T < T_HIT + 0.4:
        f, p = 0.20 + 0.22 * (1 - ease(T_HIT, T_HIT + 0.4, T)), STAPLE + V(0, 0.4, 0.6)
    elif T < 22 or T > 60.55:
        f, p = 0.22 + 0.03 * sin(19 * T), V(2.4, 4.2, 5.0)
    elif T < 38.6:
        f, p = 0.12, m.eye
    elif T < 60.55:
        f, p = 0.0, V(0, 4.5, -9.5)
    m.uniforms.update(flash=float(f), burst=p, spill0=np.array([*p, 0.9 * min(f, 0.25)]))


def near(p, q, r):
    return np.linalg.norm(np.asarray(p) - q) < r


def animate(m, T):
    m.materials.extend(STATIC)
    head = hero(m, T)
    stage = T < 24.5 or T > 59.8
    if stage:
        edge = executioner(m, T)
        board(m, T)
        fires(m, T)
        flying_links(m, T)
        sparks(m, T, T_HIT, STAPLE, 40, 6.5, 3, 0.55)
        if T > 21 and T < 24.5:
            kit.chain(m, STAPLE + V(0, -0.35, 0.6), RING, 0.02, 0.95)
    if 11.5 < T < 38.35 or T < 60 and T > 38:
        if T < 27.15:
            p, R = ROUTE.frame(S_BIKE)
            if T > 11.5:
                kit.bike(m, p, R @ roll(-0.12 * (1 - ease(26.8, 27.1, T))), 0, TEAL, CYAN, box="ЇЖА")
        elif T < 48:
            o, R, s = bike_frame(T)
            kit.bike(m, o, R, s / 0.54, TEAL, CYAN, box="ЇЖА")
    if 22 < T < 29.5:
        tumble(m, T)
    seller(m, T)
    courier(m, T)
    extra = knights(m, T)
    drones(m, T)
    city.portcullis(m, lerp(6.4, 0.12, ease(32.45, 32.98, T) ** 1.6))
    gate_screen(m, T)
    scanner(m, T, head)
    verdict_screen(m, T)
    pulses(m, T, m.eye)
    # попіл, пара, дим із-під коліс
    m.air.snow(m.eye, T * 0.55, count=190, span=17)
    for j, s in enumerate((9.0, 33.0, 52.0, 70.0)):
        p, R = ROUTE.frame(s)
        if near(p, m.eye, 26):
            m.air.smoke(p + R @ V(3.0 * (-1) ** j, 0.05, 0), T * 0.7 + j, 1.25)
    if 27.3 < T < 29.0:
        o, R, _ = bike_frame(min(T, 27.9))
        m.air.powder(o + R @ V(0, 0.25, -1.3), (T - 27.35) / 1.5, 1.9)
    if 32.75 < T < 34.4:
        o, R, _ = bike_frame(T)
        m.air.powder(o + V(0.6, 0.2, 0), (T - 32.8) / 1.5, 2.3)
        sparks(m, T, 32.95, o + R @ V(0.4, 0.3, 0.2), 30, 5.0, 8, 0.45)
    sparks(m, T, 32.96, V(GATE_X + 1.1, 0.2, -29.9), 34, 5.5, 5, 0.5)
    if 22.9 < T < 23.9:
        m.air.powder(ROUTE.at(0), (T - 22.92) / 0.9, 1.1)
    lights(m, T, extra)
    flashes(m, T)


# --- Камера: один політ від першого слова до темряви ------------------------------------------
KEYS = []


def look(t, eye, aim, fov, bank=0):
    KEYS.append((t, tuple(map(float, eye)), tuple(map(float, aim)), fov, bank))


def chase(t, s, side, h, ahead, aim, fov, bank=0):
    """Відносно дороги: side праворуч по ходу, ahead попереду героя; aim=(убік, висота, вперед)."""
    p, R = ROUTE.frame(s)
    q, Q = ROUTE.frame(s + ahead)
    a, A = ROUTE.frame(s + aim[2])
    look(t, q + Q @ V(side, h, 0), a + A @ V(aim[0], aim[1], 0), fov, bank)


# Плаха: сокира, обличчя, перекидання
look(-1.0, (2.9, 3.0, 5.2), (0.0, 3.7, 1.35), 50, 3)
look(0.0, (2.5, 2.9, 4.9), (-0.1, 3.9, 1.35), 50, 3)
look(0.8, (1.4, 2.6, 4.5), (-1.0, 4.7, 1.35), 54, -3)
look(1.7, (0.3, 3.0, 4.2), (-1.8, 5.4, 1.35), 58, -7)
look(2.45, (-0.75, 4.5, 3.3), (-1.8, 5.0, 1.4), 48, -3)
look(2.85, (-0.85, 4.7, 2.75), (-1.8, 4.9, 1.45), 42, 0)
look(3.25, (0.35, 4.5, 3.2), (-0.5, 3.7, 1.4), 54, 12)
look(3.65, (0.75, 3.35, 3.35), (0.0, 2.86, 1.4), 50, 7)
look(4.5, (0.62, 2.95, 3.2), (0.0, 2.80, 1.4), 43, 2)
look(5.4, (1.85, 3.1, 2.9), (0.0, 2.9, 0.9), 48, -4)
look(6.2, (1.75, 2.7, 2.6), (0.35, 2.4, 1.3), 42, -6)
look(6.95, (1.25, 2.35, 2.75), (0.2, 2.4, 1.35), 42, -3)
look(7.7, (0.95, 2.35, 3.05), (-0.9, 3.8, 1.35), 56, 8)
look(8.7, (0.6, 2.6, 3.15), (-1.7, 4.65, 1.4), 54, 6)
look(9.8, (0.0, 3.3, 3.3), (-1.8, 4.85, 1.45), 46, 2)
look(10.8, (-0.55, 4.2, 3.2), (-1.85, 4.88, 1.45), 38, 0)
look(11.45, (-0.6, 4.35, 3.35), (-1.85, 4.9, 1.45), 37, -1)
# Місто: зліт, чума, кабель, табло
look(11.95, (0.4, 5.6, 5.6), (-1.0, 4.8, 1.2), 54, -5)
look(12.6, (1.9, 9.6, 12.5), (0.0, 4.6, -1.0), 60, -4)
look(13.5, (1.6, 16.0, 18.5), (2.0, 3.0, -7.0), 62, 0)
look(14.2, (4.4, 11.5, 12.6), (4.6, 2.0, 1.0), 62, 6)
look(14.40, (7.4, 7.6, 8.3), (4.2, 4.0, 7.4), 62, 9)
look(14.64, (6.5, 4.6, 5.2), (5.4, 3.3, 7.5), 56, 6)
look(15.0, (4.95, 2.75, 4.0), (5.42, 3.0, 7.5), 46, 3)
look(15.3, (5.2, 3.6, 4.2), (5.6, 4.4, 8.2), 54, -4)
look(15.5, (7.2, 6.6, 6.6), (3.2, 7.2, 6.1), 64, -8)
FIBER = (V(10, 10.5, 16), V(2.95, 8.6, -3.4))
for t_, u_, off_, bank_ in ((15.7, 0.38, (0.34, 0.42, 0), -9), (16.05, 0.57, (0.16, 0.24, 0), -3), (16.4, 0.78, (0.22, 0.34, 0), 4)):
    look(t_, city.cable_point(*FIBER, u_) + V(*off_), city.cable_point(*FIBER, u_ + 0.17) + up * 0.05, 66, bank_)
look(16.75, (2.6, 6.6, 7.6), (0.6, 6.0, -2.5), 62, 3)
look(17.1, (1.1, 4.55, 10.4), (-0.2, 4.7, 0.0), 54, 0)
look(17.75, (0.75, 4.25, 8.3), (-0.4, 4.5, 0.6), 54, 1)
look(18.2, (1.9, 3.2, 5.0), (-0.9, 4.6, 1.35), 58, 6)
# Удар: час сповільнюється, камера обходить лезо
look(18.8, (1.8, 2.4, 4.5), (-0.5, 4.2, 1.35), 58, 4)
look(19.4, (0.8, 2.3, 4.6), (-0.1, 3.5, 1.3), 54, -2)
look(20.1, (-0.7, 2.6, 4.5), (0.1, 3.3, 1.0), 52, -7)
look(20.65, (-0.55, 2.95, 3.7), (0.1, 2.9, 1.2), 48, -4)
look(21.05, (0.15, 2.9, 3.15), (0.02, 2.5, 1.35), 42, 2)
look(21.5, (0.65, 2.7, 3.2), (0.1, 2.75, 1.0), 46, 5)
look(21.95, (1.9, 2.4, 4.0), (0.3, 3.3, 0.2), 56, 3)
look(22.35, (7.0, 1.0, 5.3), (1.6, 3.7, 0.9), 62, -6)
look(22.75, (8.8, 0.8, 5.5), (4.5, 2.6, 2.9), 66, -4)
# Ринок
r = lambda t: float(_run(min(max(t, 22.9), 26.78)))
chase(23.2, r(23.2), -0.9, 1.0, 4.4, (0, 1.9, 0), 64, 3)
chase(23.9, r(23.9), 1.3, 1.7, 3.7, (0, 2.3, 0), 60, -3)
chase(24.45, r(24.45), 3.1, 2.1, 1.2, (-0.8, 2.2, 0.2), 64, -6)
chase(25.0, r(25.0), 2.5, 2.3, -1.9, (-0.4, 1.9, 1.2), 64, -3)
chase(25.6, r(25.6), 0.9, 3.0, -3.6, (0, 1.8, 2.5), 64, 2)
chase(26.2, r(26.2), 2.4, 2.2, -1.3, (-0.3, 1.7, 2.6), 62, 5)
chase(26.7, S_BIKE - 1, 3.4, 1.7, 1.9, (-0.7, 1.9, 0.7), 60, 2)
chase(27.15, S_BIKE, 2.7, 1.0, 1.5, (-0.5, 1.7, 0.2), 60, -4)
chase(27.5, S_BIKE, 1.35, 0.45, -1.75, (0, 0.75, -0.6), 58, -9)
chase(27.85, ride_s(27.85), 2.0, 0.75, -3.3, (0, 1.5, 0.3), 64, -7)
# Байк: лицарі, дрони
# Між ключами інтерполюються зміщення відносно героя, тому він не випадає з кадру на поворотах
RIDE = [  # t, side, h, ahead, aim(side, h, ahead), fov, bank
    (28.10, 0.6, 0.9, -4.0, 0, 1.7, 0.8, 66, -3),
    (28.45, -1.6, 1.2, -2.6, 0, 1.9, 0.6, 68, 5),
    (28.80, -2.3, 1.5, 1.6, 0, 2.1, -0.4, 68, 8),
    (29.15, -0.9, 1.5, 4.4, 0.1, 2.0, -1.5, 62, 3),
    (29.75, 1.2, 1.9, 4.3, 0, 2.0, -3.0, 58, -5),
    (30.20, 0.6, 1.0, 4.4, 0, 3.6, -1.0, 70, -7),
    (30.62, 2.6, 4.6, 2.6, 0, 3.4, -0.2, 72, -9),
    (30.92, 2.0, 7.6, -1.6, 0, 3.0, 1.6, 70, -3),
    (31.20, 0.5, 9.9, -4.6, 0, 3.2, 4.0, 66, 2),
    (31.65, -1.9, 6.0, -3.0, 0, 1.7, 2.0, 66, 8),
    (32.05, -2.1, 1.1, 1.8, 0, 1.7, 0.0, 70, 8),
]
_track = PchipInterpolator([k[0] for k in RIDE], [k[1:] for k in RIDE])
for t_ in np.arange(28.1, 32.06, 0.158):
    a_ = _track(t_)
    chase(t_, ride_s(t_), a_[0], a_[1], a_[2], tuple(a_[3:6]), a_[6], a_[7])
look(32.45, (3.9, 1.5, -27.6), (8.6, 2.2, -30.0), 68, 2)
look(32.75, (6.3, 1.7, -27.5), (-1.5, 4.4, -30.2), 70, -5)
look(33.12, (6.6, 2.2, -27.9), (-3.0, 5.0, -29.9), 64, -5)
# Брама
look(33.6, (2.4, 2.7, -27.9), (4.6, 2.75, -29.9), 54, 3)
look(34.25, (2.0, 3.2, -29.1), (4.6, 2.95, -29.95), 46, 0)
look(34.8, (2.2, 3.4, -31.0), (4.6, 2.85, -29.95), 48, -8)
look(35.25, (5.6, 4.3, -32.6), (3.2, 3.9, -29.9), 58, -5)
look(35.75, (9.0, 3.2, -31.0), (0.4, 5.3, -29.9), 60, 1)
look(36.4, (9.3, 2.7, -30.2), (-1.6, 6.1, -29.9), 58, 1)
look(37.4, (8.3, 2.9, -29.6), (-1.6, 6.7, -29.9), 56, 0)
look(37.95, (7.9, 3.0, -29.5), (-1.4, 6.5, -29.8), 57, 1)
# Глухий кут
a_ = lambda t: float(_alley(t))
chase(38.6, a_(38.6), -0.9, 2.0, -3.6, (0, 2.3, 1.0), 64, 7)
chase(39.1, a_(39.1), -0.8, 1.6, -4.0, (0, 2.7, 3.0), 64, 3)
chase(39.8, a_(39.8), 0.9, 1.6, -3.9, (0, 3.2, 5.0), 64, -3)
look(40.7, (1.6, 1.9, -18.0), (-0.1, 4.5, -8.2), 62, -4)
look(41.7, (1.0, 3.7, -17.6), (-0.1, 4.7, -8.2), 56, 0)
look(42.4, (2.1, 3.6, -14.6), (0.2, 3.9, -10.5), 58, 5)
look(42.95, (2.1, 3.25, -11.7), (0.0, 3.4, -13.4), 50, 4)
look(43.8, (1.15, 3.35, -11.1), (0.0, 3.45, -13.4), 42, 0)
look(44.25, (1.9, 3.7, -12.4), (0.4, 3.9, -11.6), 52, -6)
look(44.8, (1.0, 4.2, -15.2), (0.0, 3.9, -8.2), 58, -3)
look(45.7, (0.4, 4.4, -14.8), (0.0, 3.75, -8.2), 57, 0)
look(46.35, (0.25, 3.9, -12.9), (0.0, 3.2, -8.2), 66, 3)
look(47.3, (-0.15, 3.3, -12.5), (0.0, 3.0, -8.2), 64, -2)
look(48.0, (-1.6, 2.6, -13.4), (0.0, 3.6, -8.2), 60, -4)
# Угода
look(48.8, (-1.6, 2.4, -13.9), (0.0, 4.0, -8.2), 60, -6)
look(49.9, (-0.9, 4.1, -14.4), (0.0, 3.1, -8.2), 58, 0)
look(51.1, (0.7, 3.8, -13.6), (0.0, 2.9, -8.2), 60, 4)
look(51.8, (0.3, 3.0, -12.0), (0.0, 2.4, -8.2), 58, 0)
look(52.4, (0.0, 2.8, -11.8), (0.0, 2.3, -8.2), 56, -2)
look(52.7, (-0.9, 3.0, -11.2), (2.0, 3.0, -11.4), 56, -7)
look(53.0, (-1.45, 3.2, -10.8), (-0.3, 3.2, -13.0), 52, -7)
look(53.5, (-1.25, 3.35, -10.9), (0.15, 3.2, -14.2), 46, -3)
look(54.2, (-0.75, 3.35, -10.8), (0.1, 3.3, -14.0), 42, 0)
look(54.42, (0.0, 3.1, -11.3), (3.0, 2.8, -11.2), 54, 5)
look(54.68, (0.8, 2.7, -11.8), (0.5, 2.3, -9.4), 54, 6)
look(55.0, (0.7, 2.2, -11.6), (0.05, 1.95, -8.2), 51, 4)
look(55.8, (0.35, 1.9, -11.1), (0.0, 1.80, -8.2), 48, 0)
look(56.9, (0.10, 1.85, -11.2), (0.0, 1.78, -8.2), 47, 0)
look(58.0, (-0.10, 1.80, -11.15), (0.0, 1.70, -8.2), 46.5, 0)
look(58.95, (-0.25, 1.75, -11.0), (0.0, 1.74, -8.2), 47, -1)
# Назад на плаху: через стіну
look(59.16, (-0.9, 2.0, -10.6), (-3.6, 2.3, -10.8), 52, -7)
look(59.36, (-1.5, 2.5, -10.2), (-1.7, 2.7, -12.6), 58, -7)
look(59.6, (-1.7, 2.9, -10.1), (0.0, 2.8, -14.4), 58, -4)
look(60.05, (-2.2, 5.6, -11.2), (-0.3, 2.6, -15.6), 62, 3)
look(60.33, (-3.0, 9.0, -12.4), (0.6, 5.2, -12.2), 66, 8)
look(60.57, (-3.6, 12.0, -13.2), (-1.5, 5.5, -3.5), 66, 10)
look(60.94, (-5.2, 11.0, -5.8), (-0.6, 3.2, 0.8), 64, 8)
look(61.26, (-5.0, 5.6, 4.4), (-0.6, 3.4, 1.2), 58, 5)
look(61.62, (0.2, 3.3, 4.4), (0.0, 3.2, 1.3), 48, 0)
look(62.3, (0.55, 3.1, 3.9), (0.0, 3.15, 1.3), 43, -2)
look(62.75, (0.1, 3.3, 3.9), (-1.0, 4.2, 1.4), 50, -8)
look(63.3, (-0.3, 3.7, 3.75), (-1.8, 4.85, 1.4), 46, -5)
look(64.1, (-0.5, 3.9, 3.5), (-1.85, 4.95, 1.4), 41, -1)
look(64.6, (0.35, 3.3, 3.0), (-1.5, 5.8, 1.35), 62, 8)
look(65.1, (0.3, 3.15, 2.6), (-0.6, 5.9, 1.35), 72, 11)
look(65.5, (0.3, 3.1, 2.6), (0.0, 4.3, 1.35), 74, 12)
look(66.2, (0.3, 3.1, 2.6), (0.0, 4.2, 1.35), 74, 12)
FIRST = list(KEYS)
KEYS.clear()
# Інше тіло
look(65.5, (0.35, 3.1, 2.45), (-1.4, 5.0, 1.35), 64, 9)
look(66.6, (0.35, 3.1, 2.45), (-1.4, 5.0, 1.35), 64, 9)
look(67.9, (0.5, 3.1, 2.75), (-1.3, 4.9, 1.35), 58, 5)
look(68.6, (1.3, 2.9, 3.5), (-0.1, 2.9, 1.35), 50, -2)
look(69.4, (1.7, 2.55, 2.9), (0.4, 2.35, 1.35), 42, -5)
look(70.1, (1.1, 2.85, 3.4), (0.05, 2.95, 1.35), 42, 0)
look(70.8, (0.75, 3.1, 4.2), (0.0, 3.7, 0.8), 50, 2)
look(71.6, (0.75, 3.9, 6.4), (-0.1, 5.3, -1.4), 58, 0)
look(72.8, (0.4, 4.5, 8.8), (-0.1, 5.2, -1.2), 58, 0)
look(74.6, (0.1, 4.9, 11.0), (-0.1, 5.1, -1.2), 57, 0)
look(76.6, (0.1, 5.0, 11.3), (-0.1, 5.1, -1.2), 57, 0)
SECOND = list(KEYS)

FAST = ((2.95, 3.7), (11.75, 13.0), (14.0, 16.3), (22.1, 24.0), (24.2, 25.4), (26.0, 29.25), (29.9, 33.8), (34.6, 35.45), (38.2, 39.4), (42.35, 42.95), (43.75, 44.8), (52.25, 53.2), (54.0, 55.0), (58.75, 61.7), (62.4, 63.1), (64.3, 65.42))
RUSH = ((14.2, 15.0), (15.25, 15.8), (28.3, 29.0), (30.45, 31.05), (31.35, 32.8), (33.2, 33.5), (42.5, 42.85), (43.85, 44.15), (52.45, 52.75), (54.2, 54.65), (58.9, 59.45), (60.1, 61.2))


WHIPS = ((14.1, 15.75), (28.0, 29.2), (30.2, 33.5), (34.6, 35.4), (52.3, 53.0), (54.1, 54.8), (58.85, 61.4))


class SoftTurn:
    """Точка зйомки рухається різко, а погляд повертається м'якше: ривки не смикають глядача."""

    def __init__(self, shot, sd):
        self.path = shot.spline
        t = np.arange(shot.keys[0][0], shot.keys[-1][0], 0.004)
        d = self.path(t)[:, 3:6]
        d /= np.linalg.norm(d, axis=1)[:, None]
        yaw, pitch = np.unwrap(np.arctan2(d[:, 0], d[:, 2])), np.arcsin(np.clip(d[:, 1], -1, 1))
        raw = np.column_stack((yaw, pitch))
        near = np.zeros(len(t))
        for a, b in WHIPS:
            u = np.clip(np.minimum(t - a + 0.25, b + 0.25 - t) / 0.25, 0, 1)
            near = np.maximum(near, u**3 * (u * (6 * u - 15) + 10))
        self.gaze = CubicSpline(t, raw + near[:, None] * (gaussian_filter1d(raw, sd / 0.004, axis=0, mode="nearest") - raw))

    def __call__(self, t, nu=0):
        a = np.array(self.path(t, nu))
        if nu == 0:
            yaw, pitch = np.moveaxis(self.gaze(t), -1, 0)
            a[..., 3], a[..., 4], a[..., 5] = np.sin(yaw) * np.cos(pitch), np.sin(pitch), np.cos(yaw) * np.cos(pitch)
        return a


kwargs = dict(light="grim", shadow=((14, 0, -10), 60), rim=0.9)
scene = Scene(
    length=LENGTH,
    shots=[Shot("flight", 0, FIRST, sd=0.126, fast=FAST, rush=RUSH, **kwargs), Shot("again", T_WAKE, SECOND, sd=0.16, **kwargs)],
    world=world,
    animate=animate,
    cast=(KAT, VIA, DRU, KUR, MON),
    shader=(HERE / "city.glsl").read_text(encoding="utf-8"),
)
scene.shots[0].spline = SoftTurn(scene.shots[0], 0.165)
