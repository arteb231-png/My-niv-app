"""Хто тупає нагорі? One night, one round house, one camera flight: up the stairs to the Moon and back to bed."""
import json
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from engine.animation import mood
from engine.camera import Shot
import engine.characters as people
from engine.characters import SOLID, _slab, _tube, measure, pose
from engine.characters.presets import hero
from engine.core import V, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from engine.scene import Scene
from house import F, R_OUT, Y, frame, ground, house, pol, ramp, town, tread_centre
from models import (GLOW, LIT, SHELL, SHADER, boot, centipede, cradle, dragon, fat, ink, moon, moved, octopus, plates, ribbon, thunder, tub, zzz)

LENGTH = 57.0
WORDS = json.loads((here / "words.json").read_text(encoding="utf-8"))

motria = hero.remix("Motria", body={"torso": .25, "thigh": .19, "shin": .18, "upperArm": .19, "foreArm": .18}, head={"shape": "bean", "skin": "#f6d3b0", "hair": {"style": "twobuns", "color": "#d9682b", "ribbon": "#5ec1f5"}},
                    face={"brows": "bushy", "extras": ["freckles"]},
                    clothes={"top": {"type": "hoodie", "color": "#4fb3e8", "pattern": {"band": False, "emblem": "star", "cuffs": False, "dots": "#fff3a8"}}, "bottom": {"type": "trousers", "color": "#4fb3e8"}, "shoes": {"type": "shoes", "color": "#fff3dc"}},
                    accessories=[])
B = measure(motria)


def bare_hand(m, hand, elbow, d, basis, spec=None):
    """The engine draws dark mittens; a child in pyjamas has bare hands."""
    r = people.S * .037 * measure(motria).fist
    arm = unit(hand - elbow)
    c = hand + arm * .4 * r
    m.ball(c, V(.95, 1.15, .95) * r, SOLID, ink("#f6d3b0"), people.align(arm), 17, 11)
    side = unit(-basis[:, 0] * d * .5 + basis[:, 2] * .7 - arm * ((-basis[:, 0] * d * .5 + basis[:, 2] * .7) @ arm))
    m.ball(c + side * .86 * r + arm * .1 * r, .46 * r, SOLID, ink("#f6d3b0"), n=11, m=8)


people.mitten = bare_hand


def track(rows):
    a = np.array(rows, float)
    f = PchipInterpolator(a[:, 0], a[:, 1:])
    return lambda t: f(np.clip(t, a[0, 0], a[-1, 0]))


def talk(t, a, b):
    """How far a mouth is open: it follows the recorded words of one speaker."""
    for w in WORDS:
        if a <= w["s"] and w["e"] <= b and w["s"] - .02 <= t <= w["e"] + .02:
            u = (t - w["s"]) / max(.05, w["e"] - w["s"])
            return (.35 + .65 * abs(sin(pi * (t - w["s"]) / .19 + .5))) * sat(9 * u + .3) * sat(9 * (1 - u) + .3)
    return 0.0


# ---------- places ----------
BED = 2.45  # top of the mattress
HIP = V(-1.0, BED + .12, 1.9)
BOOTS = V(1.0, 1.2, 2.2)
STAND, SHY = 7.8, 12.5  # her place on a landing: radius, degrees before the door
MC, MQ, MR = V(0, 46.2, 28), rot(np.deg2rad(-50)), 4.0
PLANK = -3.2


def on_moon(x, y, z):
    return MC + MQ @ V(x, y, z)


EDGE = on_moon(-2.95, PLANK, 5.2)

# ---------- Motria's road: angle and radius round the house ----------
_road = track([(4.5, 24.4, 2.42), (5.25, 24.4, 2.42), (6.35, 27, 6.7), (6.95, 45, 7.0), (7.95, 110 - SHY, STAND), (13.8, 110 - SHY, STAND), (15.4, 220 - SHY, STAND), (20.95, 220 - SHY, STAND), (22.6, 330 - SHY, STAND), (26.75, 330 - SHY, STAND), (28.5, 422, 6.9), (29.05, 432, 5.4), (33.9, 432, 5.4)])
RUNS = ((5.25, 7.95), (13.8, 15.4), (20.95, 22.6), (26.75, 29.05))


def flat(t):
    th, r = _road(t)
    return pol(float(th), float(r))


class Run:
    """One stretch of road cut into whole steps, so every foot lands in the middle of a tread."""

    def __init__(self, a, b):
        self.a, self.b = a, b
        self.t = np.linspace(a, b, 1200)
        self.p = np.array([_road(x) for x in self.t])
        q = np.array([pol(*x) for x in self.p])
        self.s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        self.n = max(2, round(self.s[-1] / 1.13))

    def phase(self, t):
        return float(np.interp(t, self.t, self.s)) / self.s[-1] * self.n

    def place(self, j, d):
        s = np.clip((j + .5) / self.n, 0, 1) * self.s[-1]
        th, r = (float(np.interp(s, self.s, self.p[:, i])) for i in (0, 1))
        th = tread_centre(th)
        q = pol(th, r, ground(th))
        s2 = np.clip(s + np.array([-.3, .3]), 0, self.s[-1])
        e = [pol(*(float(np.interp(x, self.s, self.p[:, i])) for i in (0, 1))) for x in s2]
        h = unit(e[1] - e[0])
        return q + d * .25 * V(h[2], 0, -h[0]), np.arctan2(h[0], h[2])

    def time(self, phase):
        return float(np.interp(phase / self.n * self.s[-1], self.s, self.t))


runs = [Run(*r) for r in RUNS]
STOMPS = [r.time(j) for r in runs for j in range(1, r.n + 1)]

BACK = np.arctan2(MQ[0, 2], MQ[2, 2]) + 1.25  # she faces the Moon with her heels over the edge

# ---------- lightning as a staircase, moonlight as a slide ----------
_s0, _e0 = pol(432, 6.1, 25.95), on_moon(-3.1, PLANK + .05, 5.6)
_side = unit(np.cross(up, _e0 - _s0))
_zig = np.array([_s0] + [lerp(_s0, _e0, (i + .5) / 6.5) + _side * -1.7 * (-1) ** i + up * (.9 if i % 2 else -.5) for i in range(6)] + [_e0])
_zs = np.r_[0, np.cumsum(np.linalg.norm(np.diff(_zig, axis=0), axis=1))]


def bolt_at(s):
    return np.stack([np.interp(s, _zs, _zig[:, j]) for j in range(3)], -1)


_dash = track([(33.95, 0), (34.25, .07), (36.1, .97), (36.35, 1)])

_b0 = on_moon(-3.0, PLANK + .1, 4.0)
_th0, _r0 = np.rad2deg(np.arctan2(_b0[0], _b0[2])) % 360, np.hypot(_b0[0], _b0[2])
_beam = PchipInterpolator([0, 24, 52, 84, 124, 172, 222, 270, 305, _th0 - 14], np.array([(_r0, _b0[1]), (21.5, 36.5), (15.6, 28.5), (13.0, 22.3), (12.2, 17.2), (12, 12.4), (11.8, 8.4), (11.2, 5.4), (9.0, 4.4), (5.2, 3.6)]))
_q = np.linspace(0, _th0 - 14, 500)
_bp = np.array([pol(_th0 - a, *_beam(a)) for a in _q])
_bs = np.r_[0, np.cumsum(np.linalg.norm(np.diff(_bp, axis=0), axis=1))]
SLIDE = (47.05, 50.3)
_slide = track([(SLIDE[0], 0), (47.6, .055), (48.2, .24), (49.7, .82), (SLIDE[1], 1)])


def beam_at(u):
    s = np.clip(u, 0, 1) * _bs[-1]
    return np.stack([np.interp(s, _bs, _bp[:, j]) for j in range(3)], -1)


def her_place(t):
    """Where the lens should look for her."""
    if t < 4.5:
        return lerp(HIP, BOOTS, ease(3.75, 4.45, t))
    if t < 33.95:
        th, r = _road(t)
        return pol(float(th), float(r), ramp(float(th)))
    if t < 36.35:
        return bolt_at(float(_dash(t)[0]) * _zs[-1])
    if t < SLIDE[0]:
        return EDGE
    if t < SLIDE[1]:
        return beam_at(float(_slide(t)[0]))
    return lerp(beam_at(1.0), HIP + V(-1.2, -.2, 0), ease(SLIDE[1], 50.75, t))


# ---------- the boots ----------
LANDS = (LENGTH + .14, LENGTH + .72)


def boots(m, t):
    """On their own: they fall from the Moon, wait by the bed, and stay behind on the Moon again."""
    if t < 4.45:
        for i, e in enumerate((.14, .72)):
            q = t - e
            p = BOOTS + V(.26 * (1 - 2 * i) * cos(.4), 0, -.26 * (1 - 2 * i) * sin(.4))
            if q < 0:
                fall(m, i, t + LENGTH, p)
                continue
            hop = .42 * abs(sin(pi * q / .30)) * np.exp(-5.5 * q)
            boot(m, p + up * hop, rot(.43) @ roll(.5 * sin(9 * q) * np.exp(-6 * q)), .92, squash=1.1 * np.exp(-14 * q))
    elif t > 46.45:
        for i in (0, 1):
            p = EDGE + rot(BACK) @ V(.27 * (2 * i - 1), 0, .03 * (2 * i - 1))
            s = LANDS[i] - 1.62
            if t >= s:
                fall(m, i, t, None)
                continue
            w = ease(52.4, 54.4, t) * (.17 * sin(5.2 * t + 1.1 * i) + .10) + 1.0 * ease(s - .28, s, t) ** 2
            R = rot(BACK + .18 * (2 * i - 1))
            boot(m, p - R[:, 2] * .30 * w + up * .06 * abs(w), R @ tilt(-w), .92, squash=max(0, np.exp(-9 * (t - 46.6)) if t > 46.6 else 0))


def fall(m, i, t, q=None):
    end = BOOTS + V(.26 * (1 - 2 * i) * cos(.4), 0, -.26 * (1 - 2 * i) * sin(.4))
    a = EDGE + rot(BACK) @ V(.27 * (2 * i - 1), -.1, -.35)
    u = sat((t - LANDS[i] + 1.62) / 1.62)
    v = u ** 1.9
    p = lerp(a, end, v) + up * .8 * sin(pi * v)
    boot(m, p, rot(lerp(BACK, .43, v)) @ tilt(lerp(-1.0, -4 * pi, v)), .92)


# ---------- Motria ----------
def bedclothes(m, t, lie):
    if .3 < t < 50.5:
        k = ease(.34, .62, t)
        _slab(m, V(lerp(-.75, -.62, k), BED + .02, lerp(1.9, 1.86, k)), V(lerp(.95, .70, k), lerp(.30, .36, k), lerp(.96, .86, k)), SOLID, ink("#7a5fd0"), rot(.10 * k), e=.45)
        return
    b = .025 * sin(2.4 * (t if t < 10 else t - LENGTH))
    _slab(m, V(-.75, BED + .08 + b, 1.9), V(1.12, .36 + b, 1.0), SOLID, ink("#7a5fd0"), e=.42)
    _slab(m, V(-1.72, BED + .20 + b, 1.9), V(.22, .30 + b, 1.02), SOLID, ink("#fff3dc"), e=.5)


def limbs(o, A, swing, wide=.5, high=1.0):
    return [o + A @ V(wide * d, high + .10 * abs(swing), .12 + .42 * d * swing) for d in (-1, 1)]


def neighbour_yaw(k):
    return np.deg2rad(F[k] + 46)


def girl(m, t):
    speak = max(talk(t, 1.5, 3.6), talk(t, 9.4, 10.6), talk(t, 16.85, 18.1), talk(t, 23.3, 24.15), talk(t, 36.38, 37.65), talk(t, 45.45, 46.2))
    face = mood(t, [(-9, "smile"), (.24, "shock"), (1.15, "angry"), (3.6, "determined"), (8.2, "surprised"), (9.35, "angry"), (10.9, "neutral"), (11.7, "surprised"), (13.75, "determined"), (15.5, "surprised"), (16.75, "angry"), (18.2, "surprised"),
                    (19.6, "neutral"), (20.95, "determined"), (22.7, "surprised"), (23.2, "angry"), (24.2, "shock"), (25.2, "scared"), (26.5, "smile"), (27.3, "determined"), (28.9, "surprised"), (30.7, "shock"), (32.0, "surprised"), (33.8, "joy"),
                    (36.3, "angry"), (37.9, "surprised"), (39.4, "sad"), (41.0, "surprised"), (43.4, "scared"), (44.6, "shock"), (45.4, "sad"), (46.3, "smile"), (47.2, "laugh"), (50.4, "smile")], blinks=(2.9, 5.6, 9.0, 12.6, 17.0, 19.9, 25.9, 30.0, 39.0, 42.2, 46.9))
    if speak > .05:
        face["mouthOpen"] = .25 + .85 * speak
    q = t if t < 28 else t - LENGTH
    if t < .22 or t > 50.75:
        face = {"smile": 1, "blink": 1}
    # In bed: asleep, bolt upright, shouting at the ceiling, then a leap into the boots.
    if t < 4.45 or t > 50.75:
        lie = 1 - ease(.22, .62, t) if t < 10 else 1.0
        hop = sat((t - 3.72) / .73) if t < 10 else 0.0
        spring = .22 * sin(pi * sat((t - .5) / .4)) * (t < 2)
        k = hop * hop * (3 - 2 * hop)
        hip = lerp(HIP + up * spring, BOOTS + up * B.hip, k) + up * .85 * sin(pi * hop)
        yaw = lerp(pi / 2, .43, k)
        o = hip - up * B.hip
        up_ = ease(.8, 1.3, t) * (1 - ease(3.3, 3.7, t)) if t < 10 else 0
        shout = up_ * (.06 * sin(17 * t) * (1.5 < t < 3.5))
        A = rot(yaw)
        hands = None
        if lie < .9:
            w = ease(1.35, 1.6, t) * (1 - ease(3.4, 3.7, t))
            fist = V(.62, 2.75 + .22 * sin(15 * t), .35)
            rest = V(.62, B.hip + .25, .5)
            hands = [o + A @ (V(-.62, B.hip + .22, .45) + up * 1.1 * sin(pi * hop)), o + A @ (lerp(rest, fist, w) + up * 1.1 * sin(pi * hop))]
        tuck = .75 * sin(pi * hop)
        pose(m, t, motria, o, yaw, lean=lerp(-1.42, 0, 1 - lie) - .12 * up_ + shout * .3, nod=-1.30 * lie - .42 * up_, turn=lerp(.15, 0, lie), feet=[(o + A @ V(.2 * d, tuck, .25 * tuck + .02), None) for d in (-1, 1)], hands=hands, expression=face, id="Motria bed")
        return lie
    if t < 33.95:
        walker(m, t, face, speak)
    elif t < 36.35:
        lightning_run(m, t, face)
    elif t < SLIDE[0] + .02:
        moon_side(m, t, face, speak)
    else:
        slide(m, t, face)
    return 0.0


def shod(m, feet):
    for p, _, R in feet:
        boot(m, p - R[:, 2] * .02, R, .92)


def walker(m, t, face, speak):
    th, r = (float(x) for x in _road(t))
    k = next((i for i, x in enumerate(runs) if t < x.b), None)
    run = runs[k] if k is not None else runs[-1]
    going = k is not None and t >= run.a
    stop = (k or 0) if not going else k  # the door she stands at when still
    if k is None:
        stop = 4
    o = pol(th, r, ramp(th))
    ph = run.phase(t) if going else 0.0
    ah = _road(t + .02) if going else None
    if going:
        h = pol(*ah) - pol(*_road(t - .02))
        yaw_go = np.arctan2(h[0], h[2]) if np.linalg.norm(h) > 1e-4 else None
    still = {0: .43, 1: neighbour_yaw(1), 2: neighbour_yaw(2), 3: neighbour_yaw(3), 4: np.deg2rad(F[4] + 40)}
    wrap = lambda a, b: a + (b - a + pi) % (2 * pi) - pi
    if going:
        i0, i1 = k, k + 1
        a, b = ease(run.a - .05, run.a + .22, t), ease(run.b - .22, run.b + .02, t)
        _, y0 = run.place(max(0, np.floor(ph)), 1)
        _, y1 = run.place(np.floor(ph) + 1, 1)
        yaw = wrap(y0, y0) + (wrap(y0, y1) - y0) * (ph % 1)
        yaw = lerp(wrap(yaw, still[i0]), yaw, a)
        yaw = lerp(yaw, wrap(yaw, still[i1]), b)
    else:
        yaw = still[stop]
        a, b = 0.0, 1.0
    A = rot(yaw)
    slow = going and k == 0
    feet = []
    for i, d in enumerate((-1, 1)):
        rest0 = lambda p, w: p + rot(w) @ V(.27 * d, 0, .03 * d)
        if not going:
            feet.append((rest0(o, yaw), ("still", stop), A @ rot(.18 * d)))
            continue
        n = 2 * int(np.floor((ph - i) / 2)) + i
        w = ease(1.0, 2.0, ph - n)
        (p, y0), (q, y1) = run.place(n, d), run.place(n + 2, d)
        s0, s1 = pol(*_road(run.a), 0), pol(*_road(run.b), 0)
        s0[1], s1[1] = ramp(float(_road(run.a)[0])), ramp(float(_road(run.b)[0]))
        if n < 0:  # the first step leaves the standing place
            p, y0 = rest0(s0, still[k]), still[k]
        if n + 2 >= run.n:
            q, y1 = rest0(s1, still[k + 1]), wrap(y0, still[k + 1])
        if n >= run.n:
            p, y0 = q, y1
        yf = y0 + (wrap(y0, y1) - y0) * w
        lift = (.62 if slow else .50) * sin(pi * w)
        moving = 0 < w < 1
        feet.append((lerp(p, q, w) + up * lift, None if moving else (k, n), rot(yf) @ tilt(.55 * sin(pi * w) * (1 - 1.5 * w))))
    amp = a * (1 - b) if going else 0.0
    swing = cos(ph * pi) if going else 0.0
    bob = (.10 + .05 * (not slow)) * sin(ph * pi) ** 2 * amp
    hands = limbs(o, A, swing * amp, .52, 1.0)
    if going and slow:
        hands = [o + A @ V(.42 * d, 1.05 + .18 * d * swing, .20 + .40 * d * swing) for d in (-1, 1)]
    turn_, nod, lean = .35 * (1 - amp), -.12 * (1 - amp), .05 + (.05 if slow else .16) * amp
    if not going and stop in (1, 2, 3):  # scolding, then listening
        ask = {1: (9.35, 10.7), 2: (16.75, 18.1), 3: (23.2, 24.25)}[stop]
        w = ease(ask[0], ask[0] + .2, t) * (1 - ease(ask[1], ask[1] + .3, t))
        lean += .10 * w
        nod -= .10
        hands = [o + A @ V(-.60, .98, .02), o + A @ lerp(V(.60, .98, .02), V(.25 + .08 * sin(12 * t), 1.75 + .10 * sin(12 * t), .85), w)]
        if stop == 3:  # whispering back: hands on her mouth
            w = ease(24.35, 24.6, t) * (1 - ease(26.4, 26.7, t))
            hands = [lerp(h, o + A @ V(.10 * d, 1.62, .58), w) for h, d in zip(hands, (-1, 1))]
    if stop == 0 and not going:
        hands = [o + A @ V(.62 * d, .98, .02) for d in (-1, 1)]
        lean = .04
    if stop == 4 and not going:
        w = ease(29.9, 30.2, t) * (1 - ease(33.2, 33.6, t))
        cup = ease(29.05, 29.3, t) * (1 - ease(30.6, 30.9, t))
        hands = [lerp(o + A @ V(.6 * d, .98, .02), o + A @ V(.42 * d, 1.75, .35), cup) for d in (-1, 1)]
        shake = 1 if 30.75 < t < 31.95 else 0
        hands = [lerp(h, o + A @ V(.50 * d, 1.85, .05), shake * ease(30.75, 30.9, t) * (1 - ease(31.8, 31.95, t))) for h, d in zip(hands, (-1, 1))]  # ears
        nod, turn_ = -.32, .25
        bob += .03 * shake * sin(40 * t)
    if stop == 0 and not going and t < 4.8:
        bob = -.16 * np.exp(-9 * (t - 4.45)) * cos(18 * (t - 4.45))
    pose(m, t, motria, o, yaw, turn=turn_, nod=nod, lean=lean, bank=.05 * swing * amp, feet=feet, bob=bob, hands=hands, expression=face, id=f"Motria {stop if not going else 'run' + str(k)}")
    shod(m, feet)


def lightning_run(m, t, face):
    L = _zs[-1]
    s = float(_dash(t)[0]) * L
    stride = L / 19
    ph = s / stride
    o = bolt_at(s)
    h = bolt_at(min(L, s + .8)) - bolt_at(max(0, s - .8))
    yaw = np.arctan2(h[0], h[2])
    A = rot(yaw)
    feet = []
    for i, d in enumerate((-1, 1)):
        n = 2 * int(np.floor((ph - i) / 2)) + i
        w = ease(.7, 2.0, ph - n)
        p, q = (bolt_at(np.clip((j + .5) * stride, 0, L)) + A @ V(.22 * d, .06, 0) for j in (n, n + 2))
        feet.append((lerp(p, q, w) + up * .45 * sin(pi * w), None, A @ tilt(.5 * sin(pi * w))))
    swing = cos(ph * pi)
    pose(m, t, motria, o + up * .06, yaw, lean=.20, bank=.05 * swing, nod=-.1, feet=feet, bob=.22 * sin(ph * pi) ** 2, hands=limbs(o, A, 1.15 * swing, .62, 1.25), expression=face, id="Motria dash")
    shod(m, feet)


def moon_side(m, t, face, speak):
    base = np.arctan2(MQ[0, 2], MQ[2, 2])
    out = ease(46.28, 46.52, t)  # she hops out of the boots
    go = ease(46.75, SLIDE[0], t)
    yaw = base + lerp(1.25, -pi / 2, go)
    if t < 46.7:
        yaw = BACK
    jump = sat((t - 46.28) / .3)
    p = EDGE + MQ @ (V(.75, 0, -.85) * out) + up * .75 * sin(pi * jump)
    p = lerp(p, _b0 - up * .1, go)
    down = ease(43.75, 44.15, t) * (1 - ease(45.1, 45.4, t))
    toMoon = 1 - down
    A = rot(yaw)
    w = ease(36.4, 36.6, t) * (1 - ease(37.7, 38.0, t))
    hands = [p + A @ V(-.60, .98, .02), p + A @ lerp(V(.60, .98, .02), V(.30, 2.15 + .12 * sin(12 * t), .75), w)]
    oops = ease(45.35, 45.6, t) * (1 - ease(46.1, 46.3, t))
    hands = [lerp(h, p + A @ V(.13 * d, 1.62, .52), oops) for h, d in zip(hands, (-1, 1))]
    stomp = 1 if 41.7 < t < 43.5 else 0
    feet = []
    for d in (-1, 1):
        f = p + A @ V(.27 * d, 0, .03 * d)
        worn = t < 46.28
        feet.append((f, "moon" if worn else None, A @ rot(.18 * d)))
    turn_ = lerp(-.75, .05, 0) * 0 + lerp(.0, -.9, ease(43.45, 43.8, t) * (1 - ease(46.1, 46.3, t)))
    pose(m, t, motria, p, yaw, turn=turn_, nod=lerp(-.30, .62, down) - .02 * stomp, lean=.04 + .22 * down, feet=feet, hands=hands, expression=face, id="Motria moon")
    if t < 46.45:
        shod(m, [(EDGE + rot(BACK) @ V(.27 * d, 0, .03 * d), None, rot(BACK + .18 * d)) for d in (-1, 1)])


def slide(m, t, face):
    u = float(_slide(t)[0])
    p = beam_at(u)
    d = unit(beam_at(min(1, u + .004)) - beam_at(max(0, u - .004)))
    yaw = np.arctan2(d[0], d[2])
    q = sat((t - SLIDE[1]) / .45)  # the last hop, with half a turn, on to the pillow
    k = q * q * (3 - 2 * q)
    target = HIP
    sit = 1 - ease(SLIDE[0], SLIDE[0] + .3, t)
    hip = lerp(p + up * lerp(.30, B.hip, sit), target, k) + up * .30 * sin(pi * q)
    end = pi / 2
    yaw = lerp(yaw, yaw + (end - yaw + pi) % (2 * pi) - pi, k)
    A = rot(yaw)
    lean = lerp(-.42 + .25 * d[1] * (1 - k), -1.42, k)
    o = hip - up * B.hip
    feet = []
    for e in (-1, 1):
        f = hip + A @ V(.16 * e, -.12 + .06 * sin(13 * t + e), .84)
        f = lerp(f, o + A @ V(.2 * e, .05, .02), max(sit, ease(.4, 1, q)))
        feet.append((f, None, A @ tilt(-1.1 * (1 - k))))
    wave = [hip + A @ V(.78 * e, 1.35 + .16 * sin(11 * t + 2 * e), -.25) for e in (-1, 1)]
    pose(m, t, motria, o, yaw, lean=lean, nod=lerp(-.10, -1.30, k), turn=.35 * (1 - k), feet=feet, hands=wave if q < .5 else None, expression=face, id="Motria slide")


# ---------- everybody else ----------
def at_door(m, k, fn, r0=5.6, **kw):
    i = len(m.v)
    fn(m, **kw)
    moved(m, i, frame(F[k]), pol(F[k], r0, Y[k]) + frame(F[k]) @ V(.40, 0, 0))


def jolt(t):
    """How hard the house jumps from her last stomp."""
    q = min((t - s for s in STOMPS if s <= t), default=9)
    return float(np.exp(-9 * q))


def neighbours(m, t):
    late = t > 46
    j = jolt(t)
    if 5.8 < t < 16.2 or t > 46.4:
        def f(m):
            c = centipede(m, t, talk(t, 10.9, 14.6), look=(-.75, -.35) if not 11.9 < t < 13.1 else (.5, -.8), sleep=float(late), upset=ease(10.8, 11.0, t) * (1 - ease(14.4, 14.7, t)), jolt=j)
            if late:
                zzz(m, V(-.8, 1.7, .9), t, 1.0)
        at_door(m, 1, f)
    if 13.2 < t < 23.4 or t > 46.4:
        def f(m):
            octopus(m, t, talk(t, 18.2, 21.6), look=(-.7, -.4) if t > 15.6 else (.6, -.4), sleep=float(late), upset=ease(18.2, 18.4, t) * (1 - ease(21.4, 21.7, t)), jolt=j)
            tub(m, V(1.95, 0, 1.55), t, j), plates(m, V(2.55, 0, .45), 14, t, j)
            if late:
                zzz(m, V(.6, 3.6, .9), t, 1.0)
        at_door(m, 2, f)
    if 20.4 < t < 30 or t > 46.4:
        def f(m):
            hush = ease(24.1, 24.35, t) * (1 - ease(27.2, 27.6, t))
            dragon(m, t, talk(t, 24.25, 27.2) * .45, look=(-.7, -.5) if t > 22.4 else (.7, -.7), sleep=float(late), hush=hush, jolt=j)
            cradle(m, V(1.75, 0, 1.05), t, j * (t < 24))
            zzz(m, V(1.6, 1.5, 1.2), t + .7, .6, "#ffd98a")
            if late:
                zzz(m, V(.9, 3.1, 1.4), t, 1.1)
            for a in range(3):  # a wisp of smoke with every whispered word
                pass
        at_door(m, 3, f)
        if not late and 24.2 < t < 27.3:
            m.air.smoke(pol(F[3] - 1, 7.4, Y[3] + 3.5), t, .22)
    if t > 25.5 or t < .5:
        i = len(m.v)
        late_ = t > 47 or t < 1
        hit = max((np.exp(-7 * (t - s)) for s in (30.95, 31.25, 31.55, 31.85) if t >= s), default=0) if t < 34 else 0
        rise = ease(28.8, 29.9, t) if t < 40 else 1
        thunder(m, t, talk(t, 30.7, 33.9), look=(-.5, -.75), sleep=float(late_), hit=hit)
        if late_:
            zzz(m, V(1.6, 2.4, 1.2), t, 1.8)
        c = pol(455, 13.4, lerp(19.5, 29.2, rise)) if t < 40 else pol(410, 14.5, 29.5)
        yaw = np.deg2rad(-42) if t < 40 else np.deg2rad(60)
        moved(m, i, rot(yaw), c + up * .15 * sin(1.3 * t), 1.3)
        if hit > .02:
            m.uniforms.update(flash=.35 * hit, burst=tuple(c + V(-3, 1, 3)))


def the_moon(m, t):
    late = t > 47.3 or t < .72
    grim = ease(38.9, 39.3, t) * (1 - ease(43.4, 43.7, t)) if not late else 0
    stomp = 1.0 if 41.7 < t < 43.55 else .0
    beat = abs(sin(pi * (t - 41.76) / .36)) * stomp
    look = (-.75, -.55) if 36.3 < t < 41 or 43.4 < t < 46.9 else (-.25, -.95) if 41 <= t <= 43.4 else (0, -.5)
    i = len(m.v)
    moon(m, t, V(0, 0, 0), eye3, MR, talk(t, 37.85, 43.6), look, float(late), grim, stomp)
    # His balcony: planks, a mat, a lamp.
    for j in range(5):
        m.box(V(-.35, PLANK - .12, 3.55 + .55 * j), V(5.4, .22, .52), LIT, ink("#c98f62" if j % 2 else "#dba876"))
    m.box(V(-.35, PLANK - .34, 4.6), V(4.8, .22, 2.0), LIT, ink("#8a5636"))
    m.box(V(-2.2, PLANK + .02, 5.0), V(1.3, .06, 1.0), LIT, ink("#7a5fd0"))
    for x in (-1.9, 1.3):
        fat(m, [V(x, PLANK - .45, 5.2), V(x, PLANK - 1.0, 4.0), V(x * .8, PLANK - .7, 2.4)], [.13, .13, .13], "#8a5636", n=9)
    if late:
        zzz(m, V(1.4, 3.6, 3.4), t if t > 10 else t + LENGTH, 2.0, "#fff0b8")
    moved(m, i, MQ, MC)


def bolt(m, t):
    if not 33.86 < t < 37.4:
        return
    grow = ease(33.86, 34.12, t)
    fade = 1 - ease(36.6, 37.3, t)
    n = 120
    s = np.linspace(0, grow * _zs[-1], n)
    p = bolt_at(s) - up * .02
    d = unit(np.gradient(p, axis=0))
    side = unit(np.cross(d, up))
    w = .78 * fade * np.minimum(1, (np.arange(n)[::-1] + 1) / 6)
    ribbon(m, p, side, w + .16 * fade, SHELL if False else GLOW, "#ff9d2e", 0, .34)
    ribbon(m, p + up * .03, side, w, GLOW, "#fff27a", 0, .2)


def slope(m, t):
    if not 46.5 < t < 51.3:
        return
    a, b = ease(50.6, 51.25, t), ease(46.5, 47.35, t)
    if b - a < .02:
        return
    u = np.linspace(a, b, 260)
    p = beam_at(u)
    d = unit(np.gradient(p, axis=0))
    inward = -p * V(1, 0, 1)
    side = unit(np.cross(d, up))
    tip = np.minimum(1, np.minimum(np.arange(260), np.arange(260)[::-1]) / 8 + .05)
    ribbon(m, p, side, .50 * tip, GLOW, "#ffe99a", .20, .08)


def lamp(m, t):
    """The bedroom lamp swings when anything thumps overhead."""
    a = .30 * sin(7 * t) * np.exp(-.55 * t) if t < 12 else 0
    top = V(-.3, Y[0] + 5.4, .9)
    R = roll(a) @ tilt(.6 * a)
    m.rod(top, top + R @ V(0, -1.05, 0), .035, SOLID, ink("#4a3a6b"), 7)
    c = top + R @ V(0, -1.2, 0)
    m.shape(c, [.55, .30, .06], [-.18, .12, .24], SOLID, ink("#ff8d5c"), R, 25)
    m.ball(c - R @ V(0, .16, 0), .22, GLOW, ink("#ffe2a0"), n=15, m=9)


_glow = track([(0, .10, .4, 4.6, 1.8), (5.5, .10, .4, 4.6, 1.8), (7.6, .13, *pol(F[1], 7.2, Y[1] + 4.6)), (13.8, .13, *pol(F[1], 7.2, Y[1] + 4.6)), (15.2, .13, *pol(F[2], 7.2, Y[2] + 4.6)), (21, .13, *pol(F[2], 7.2, Y[2] + 4.6)), (22.4, .13, *pol(F[3], 7.2, Y[3] + 4.6)),
               (27, .13, *pol(F[3], 7.2, Y[3] + 4.6)), (28.6, .03, 5, 28, 5), (33.8, .03, 5, 28, 5), (36.3, .10, *on_moon(-1, 0, 9)), (47, .10, *on_moon(-1, 0, 9)), (48.2, .05, 0, 22, 9), (50.2, .10, .4, 4.6, 1.8), (51.7, .10, .4, 4.6, 1.8), (52.7, .10, *on_moon(-3, 0, 9)), (55.8, .10, *on_moon(-3, 0, 9)), (56.5, .10, .4, 4.6, 1.8), (LENGTH, .10, .4, 4.6, 1.8)])


def animate(m, t):
    m.uniforms.update(stars=1.0, clear=.72)
    g = _glow(t)
    m.uniforms.update(flash=float(g[0]), burst=tuple(float(x) for x in g[1:]))
    if 33.84 < t < 34.6:
        m.uniforms.update(flash=float(.05 + .5 * np.exp(-8 * abs(t - 33.92))))
    lie = girl(m, t)
    bedclothes(m, t, lie)
    boots(m, t)
    lamp(m, t)
    if t > 50.9 or t < .2:
        zzz(m, V(-2.3, BED + 1.0, 2.0), t if t > 10 else t + LENGTH, .8)
    neighbours(m, t)
    the_moon(m, t)
    bolt(m, t)
    slope(m, t)
    m.air.smoke(pol(250, 3.6, Y[4] + 2.8), t, .9)
    for s in STOMPS:
        if 0 <= t - s < .4 and t < 34:
            r = next(x for x in runs if x.a <= s <= x.b + .01)
            q, _ = r.place(round(r.phase(s)), 1)
            m.air.powder(q + up * .1, (t - s) / .4, .45)
    m.soles[:] = [(a, b) for a, b in m.soles if t < 34][:20]


def world(m):
    town(m)
    house(m)


_az = track([(0, 20), (4.5, 20), (7.5, 150), (13.8, 150), (15.3, 260), (21, 260), (22.6, 370), (26.8, 370), (28.8, 400), (33.9, 400), (36.2, 375), (47, 375), (50.4, 20), (51.7, 20), (52.7, 15), (55.8, 15), (LENGTH, 20)])


def sun(t):
    a = np.deg2rad(float(_az(t)[0]))
    return tuple(unit(V(sin(a) * .8, .75, cos(a) * .8))), 0.0, .86


# ---------- the one and only shot: the lens rides round the house in polar coordinates ----------
def hers(t, x=0, y=1.4, z=0):
    return her_place(t) + V(x, y, z)


def door(k, x, y, z):
    return pol(F[k], 5.6, Y[k]) + frame(F[k]) @ V(x, y, z)


def eye_xyz(x, y, z, near=0.0):
    a = np.rad2deg(np.arctan2(x, z))
    return a + 360 * np.round((near - a) / 360), np.hypot(x, z), y


E = eye_xyz
UP = pol(13, 4.9, 3.2)
ME = lambda x, y, z, near=344: E(*on_moon(x, y, z), near=near)
_D = unit((_e0 - _s0) * V(1, 0, 1))
_LEFT = V(-_D[2] * 1.0, 0, _D[0])


def side_row(t, left, ahead, high):
    """Beside her while she runs up the lightning: she crosses the picture from left to right."""
    p = lerp(_s0, _e0, float(_dash(t)[0]))
    return t, E(*(p + _LEFT * left + _D * ahead + up * high), near=340), p + _D * .6 + up * 1.2, 57, -3


def slide_row(t):
    """Round the house with her, a little ahead of her, so the sleeping neighbours pass behind."""
    s = float(_slide(t)[0]) * _bs[-1]
    a, p = float(np.interp(s, _bs, _q)), beam_at(float(_slide(t)[0]))
    k = ease(47.5, 48.4, t)
    return t, (_th0 - a - lerp(4, 9, k) * (1 - .8 * ease(49.7, 50.2, t)), np.hypot(p[0], p[2]) + lerp(8.5, 9.2, k), p[1] + 2.4), p * V(.93, 1, .93) + up * .55, 57, -5 * k * (1 - ease(49.8, 50.25, t))


rows = [  # time, (angle, radius, height), aim, lens, bank
    (0.0, E(3.1, 3.25, 3.25), (-1.3, 2.05, 1.8), 60, 0),
    (0.9, E(3.8, 3.3, 1.9), (-.8, 2.45, 1.95), 58, 2),
    (1.8, E(3.0, 3.3, .8), (-1.1, 3.6, 1.9), 52, 3),
    (2.9, E(3.0, 3.1, 1.9), (-.9, 3.9, 1.7), 54, 0),
    (3.5, E(2.4, 3.2, 3.2), (-.6, 3.0, 1.9), 56, -3),
    (4.0, E(1.75, 3.1, 4.7), (.1, 2.9, 2.0), 59, -3),
    (4.4, E(1.8, 3.0, 5.8), (.9, 2.15, 2.2), 56, -2),
    (4.95, E(1.8, 3.1, 7.3), (1.0, 2.1, 2.4), 55, 0),
    (5.5, E(1.9, 3.5, 9.6), hers(5.5, y=1.2), 54, 2),
    (6.2, (17, 14.0, 5.0), hers(6.2, y=1.6), 54, 3),
    (7.0, (55, 16.6, 8.0), hers(7.0, y=2.0), 54, 4),
    (7.9, (88, 16.4, 10.4), door(1, -.5, 2.2, .7), 53, 1),
    (8.9, (95, 14.8, 10.2), door(1, -.1, 2.2, .6), 52, -2),
    (10.1, (101, 14.0, 9.8), door(1, -.3, 2.1, .8), 52, -2),
    (11.4, (105, 12.7, 10.2), door(1, .2, 2.7, .5), 51, 1),
    (12.8, (97, 12.7, 10.5), door(1, .2, 2.5, .5), 51, 3),
    (13.75, (102, 14.4, 11.2), door(1, 0, 2.4, .6), 53, 3),
    (14.55, (150, 17.0, 13.6), hers(14.6, y=1.8), 55, 5),
    (15.4, (199, 16.4, 16.2), door(2, -.4, 2.3, .7), 54, 2),
    (16.4, (205, 14.8, 16.0), door(2, -.1, 2.2, .7), 53, -1),
    (17.6, (211, 14.2, 15.8), door(2, -.2, 2.1, .8), 53, -3),
    (18.8, (215, 13.0, 16.2), door(2, .2, 2.7, .5), 51, 0),
    (20.1, (207, 13.0, 16.7), door(2, .3, 2.6, .5), 52, 3),
    (20.95, (212, 14.4, 17.2), door(2, .1, 2.4, .6), 54, 4),
    (21.75, (260, 17.2, 19.6), hers(21.8, y=1.8), 55, 5),
    (22.6, (309, 16.4, 22.4), door(3, -.2, 2.4, .7), 54, 2),
    (23.5, (315, 14.8, 22.2), door(3, 0, 2.4, .7), 53, -1),
    (24.6, (321, 13.8, 22.2), door(3, .1, 2.5, .6), 52, -2),
    (25.7, (325, 13.2, 22.6), door(3, .5, 2.2, .7), 52, 1),
    (26.8, (320, 14.6, 23.4), door(3, .1, 2.4, .6), 54, 4),
    (27.6, (345, 18.0, 27.6), hers(27.7, y=1.6), 56, 4),
    (28.4, (357, 17.6, 30.0), hers(28.4, y=1.2), 57, 1),
    (29.3, (358, 13.6, 28.8), (7.0, 26.6, 1.0), 57, -1),
    (30.3, (359, 12.0, 27.8), (8.8, 28.4, .6), 58, -2),
    (31.6, (362, 11.0, 27.3), (9.0, 28.7, .4), 57, 0),
    (33.0, (356, 11.6, 27.4), (8.4, 28.2, .6), 57, 2),
    (33.8, (346, 14.0, 28.4), (6.6, 27.6, 1.2), 58, 1),
    *[side_row(t, *o) for t, o in ((34.5, (7.6, 7.0, 3.2)), (34.9, (8.2, 3.6, 3.0)), (35.3, (8.6, 1.8, 2.8)), (35.7, (8.4, 2.6, 2.6)))],
    (36.2, ME(-6.6, -.8, 15.4), on_moon(-1.6, -1.0, 4.4), 54, -2),
    (37.3, ME(-4.6, -1.4, 14.6), on_moon(-1.5, -1.0, 4.2), 52, 0),
    (38.8, ME(-2.2, -.8, 15.2), on_moon(-.8, -.4, 4.0), 53, 2),
    (40.4, ME(.4, -.2, 15.0), on_moon(-.8, -.4, 4.0), 53, 2),
    (42.0, ME(1.6, -.6, 14.8), on_moon(-.8, -.5, 4.0), 53, 0),
    (43.4, ME(.6, -1.0, 13.6), on_moon(-1.5, -1.0, 4.2), 51, -2),
    (44.4, ME(-.9, -1.4, 11.0), on_moon(-2.7, -2.3, 5.0), 47, -2),
    (45.2, ME(-2.0, -1.6, 10.6), on_moon(-2.8, -2.2, 5.0), 46, 0),
    (46.0, ME(-3.4, -1.2, 11.6), on_moon(-2.6, -1.9, 5.0), 48, 2),
    (46.8, ME(-5.0, -.4, 13.6), on_moon(-2.6, -2.2, 4.6), 52, 2),
    *[slide_row(t) for t in np.arange(47.6, 50.3, .15)],
    (50.6, (12, 12.6, 5.4), (-.6, 2.9, 2.4), 54, 0),
    (51.05, (14, 8.6, 4.3), (-1.3, 2.6, 1.9), 52, 0),
    (51.5, (8, 7.7, 4.4), (-1.4, 2.6, 1.9), 52, 0),
    (52.0, (-4, 14.5, 11.5), (-1.6, 5.0, 3.5), 55, 3),
    (52.45, (-16, 28.0, 33.0), (-2.6, 30.0, 17.0), 57, 5),
    (52.95, ME(-6.4, -.6, 15.2, -20), on_moon(-1.9, -1.9, 4.6), 53, 1),
    (53.7, ME(-5.4, -1.5, 13.2, -20), on_moon(-2.1, -2.7, 4.8), 48, 0),
    (55.0, ME(-4.4, -1.9, 12.0, -20), on_moon(-2.3, -2.9, 4.9), 45, -2),
    (55.6, ME(-4.6, -1.8, 12.0, -20), on_moon(-2.7, -3.0, 5.0), 47, 0),
    (55.95, ME(-5.4, -2.4, 11.8, -20), lerp(EDGE, BOOTS, .14), 53, 3),
    (56.3, (-2, 24.0, 25.0), lerp(EDGE, BOOTS, .80), 57, 3),
    (56.5, (6, 11.5, 8.6), (.2, 2.2, 3.0), 57, 0),
    (56.7, (14, 6.3, 4.2), (-.5, 2.1, 2.3), 58, 0),
    (56.84, (23, 4.62, 3.6), (-1.0, 2.0, 2.0), 59, 0),
]


def flight():
    """Keys every tenth of a second; the film is a ring, so the ends borrow from each other."""
    ring = [(r[0] - LENGTH, *r[1:]) for r in rows if r[0] > 53] + rows + [(r[0] + LENGTH, *r[1:]) for r in rows if r[0] < 3]
    t = np.array([r[0] for r in ring])
    f = PchipInterpolator(t, np.array([[*r[1], *r[3:]] for r in ring], float))
    g = PchipInterpolator(t, np.array([r[2] for r in ring], float))
    keys = []
    for x in np.arange(-1.5, LENGTH + 1.5, .1).round(3):
        th, r, y, fov, bank = f(x)
        keys.append((float(x), tuple(pol(th, r, y)), tuple(g(x)), float(fov), float(bank)))
    return keys


shot = Shot("night", 0, flight(), "night", ((0, 20, 0), 34), .14, fast=((5.6, 7.9), (13.9, 15.4), (21, 22.6), (26.9, 28.6), (33.9, 36.3), (47, 51.6), (51.6, 52.9), (55.6, LENGTH)), rush=((48.3, 50.3), (55.9, 56.8)))

cues = [(.14, "thump"), (.72, "thump"), (1.6, "bloop"), (3.75, "whoosh"), (4.45, "thump"), (7.95, "bloop"), (8.6, "click"), (8.8, "click"), (9.0, "click"), (9.2, "click"), (11.0, "bloop"), (12.3, "ski"), (15.4, "splash"), (15.9, "bloop"), (16.2, "splash"), (18.3, "bloop"), (22.7, "wind"),
        (24.2, "chime"), (25.4, "wind"), (29.0, "whoosh"), (29.9, "rumble"), *[(s, "thump") for s in (30.95, 31.25, 31.55, 31.85)], (33.86, "crack"), (33.95, "rumble"), (36.35, "thump"), *[(34.1 + .24 * i, "stomp") for i in range(9)], (37.95, "bloop"), (41.76, "stomp"), (42.48, "stomp"), (42.85, "stomp"),
        (44.5, "chime"), (45.5, "bloop"), (46.5, "bloop"), (46.62, "stomp"), (47.05, "chime"), (47.4, "ski"), (48.2, "whoosh"), (49.6, "whoosh"), (50.4, "bloop"), (50.78, "step"), (52.2, "wind"), (53.4, "step"), (54.1, "step"), (54.7, "bloop"), (LANDS[0] - 1.62, "fall"), (LANDS[1] - 1.62, "fall"), (LANDS[0] - 1.0, "whoosh"),
        *[(s, "stomp") for s in STOMPS]]

scene = Scene(length=LENGTH, shots=[shot], world=world, animate=animate, cast=(motria,), cues=tuple(sorted(cues)), music=1.0, shader=SHADER, sun=sun)
