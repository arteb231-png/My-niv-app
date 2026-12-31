"""Shared stagecraft: line times, lips, the Collector with his ledger, small new props, night and snow."""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

import fast  # noqa: F401  (puts the engine on the path)
import numpy as np
from engine import places
from engine import props as P
from engine.animation import mood  # noqa: F401
from engine.animation.react import beat  # noqa: F401
from engine.camera import Shot
from engine.camera.moves import flight, plans  # noqa: F401
from engine.characters.hands import hand
from engine.core import V, align, ease, eye3, lerp, roll, rot, tilt, unit  # noqa: F401
from engine.effects import EFFECTS
from engine.kit import CLOTH, GLASS, GLOW, PAPER, SHINY, Kit, shade
from engine.life import living, steam, take  # noqa: F401
from engine.lips import Lips
from engine.moves import MOVES, _bump, _held, _hit, _in, _mix, act, move  # noqa: F401
from engine.scene import Scene

import people as cast

HERE = Path(__file__).parent
TIMES = json.loads((HERE / "times.json").read_text())
_lips = None
BRASS, PLUM, BLOOD = "#c99a3a", "#5a2f3f", "#9c2f38"
FX = {n: e.draw for n, e in EFFECTS.items()}


class Seq:
    """One sequence of the film; all times inside are seconds from its start."""

    def __init__(self, name):
        self.name = name
        self.start, self.end = next((a, b) for n, a, b in TIMES["seqs"] if n == name)
        self.length = self.end - self.start
        self.words = {}
        for w in json.loads((HERE / "words.json").read_text()):
            self.words.setdefault(w["line"], []).append(w)

    def at(self, line, d=0.0):
        return TIMES["lines"][line][0] - self.start + d

    def end_of(self, line, d=0.0):
        return TIMES["lines"][line][1] - self.start + d

    def word(self, line, w, d=0.0):
        clean = lambda s: "".join(c for c in s.lower() if c.isalnum())
        return next(x["s"] for x in self.words[line] if clean(x["w"]).startswith(w)) - self.start + d

    def say(self, t, who, face="neutral"):
        global _lips
        if _lips is None:
            _lips = Lips(HERE)
        return _lips(t + self.start, face, who=who)

    def scene(self, shots, world, animate, people=(), lamps=()):
        s = Scene(self.length, shots, world, animate, cast=tuple(people), music=0, max_cuts=99)
        s.lamps = lamps
        return s


# ---------- moves of the Collector ----------
@move("hands", "neutral")
def ledger_read(t):
    """The open book lies on the left arm; the pen runs down the page, stops, and he looks up over his glasses."""
    line = _held(t, 1.1, 3, .3)
    up = max(0.0, _held(t, 2.6, 5, .35)) > .35
    k = ease(0, 1, max(0.0, _held(t, 2.6, 5, .35)) * 1.6)
    return dict(a=(-.2, 1.62, .55), b=(.16 + .1 * line, 1.93 + .03 * line + .012 * sin(9 * t), .66), nod=.36 - .4 * k, turn=.06 * line, bank=.015 * _held(t, 3.1, 1, .8), grips=(hand("flat", (.35, .1, .9), (0, 1, 0)), hand("pinch")))


@move("hands", "neutral")
def ledger_talk(t):
    """The book stays on the arm; the pen hand makes short dry gestures."""
    n = int(t // 1.25)
    p = [(.5, 1.5, .35), (.42, 1.98, .62), (.56, 1.72, .55), (.3, 1.86, .7)]
    k = ease(.1, .42, t - n * 1.25)
    return dict(a=(-.22, 1.56, .5), b=_mix(p[(n - 1) % 4], p[n % 4], k), nod=.05 + .04 * _held(t, 1.6, 2, .3), turn=.1 * _held(t, 2.2, 4, .4), bank=.02 * _held(t, 2.9, 1, .7), grips=(hand("flat", (.35, .1, .9), (0, 1, 0)), hand("pinch")))


@move("hands", "neutral")
def ledger_stamp(t):
    """Lifts the stamp high, a stop, and down on the page at .55 s."""
    up, down = ease(0, .32, t), ease(.46, .56, t)
    b = _mix(_mix((.4, 1.6, .5), (.34, 2.75, .45), up), (.1, 1.84, .62), down)
    jolt = _bump(t, .54, .58, .6, .8)
    return dict(a=(-.2, 1.62 - .07 * jolt, .55), b=b, nod=.12 + .2 * down, lean=.05 * down, bob=-.02 * jolt, grips=(hand("flat", (.35, .1, .9), (0, 1, 0)), hand("grip")))


@move("hands", "neutral")
def ledger_flip(t):
    """Turns the pages one after another."""
    u = (t % .8) / .8
    return dict(a=(-.2, 1.62, .55), b=_mix((.34, 1.86, .6), (-.1, 1.98, .62), .5 - .5 * cos(2 * pi * min(1, u * 1.3))), nod=.38, grips=(hand("flat", (.35, .1, .9), (0, 1, 0)), hand("pinch")))


@move("hands", "neutral")
def ledger_shut(t):
    """The closed book under the arm, the other hand at rest."""
    w = _held(t, 2.7, 2, .8)
    return dict(a=(-.36, 1.5, .28), b=(.46 + .03 * w, 1.08, .16), bank=.03 * w, twist=.06 * w, nod=.03, turn=.14 * _held(t, 2.1, 3, .4))


@move("walk", "neutral", travels=True)
def ledger_walk(t, stride=.86, cadence=1.9, grabs=(), side=1.0):
    """A slow, sure walk with the book under the arm; at every time of `grabs` the free hand reaches out and takes something."""
    d = MOVES["stroll"].play(t, stride, cadence)
    d["a"] = (-.36, 1.5, .28)
    for g in grabs:
        k, over = _bump(t, g - .35, g, g + .06, g + .3), _bump(t, g + .06, g + .34, g + .5, g + .85)
        if k + over > 0:
            d["b"] = _mix(_mix(d["b"], (1.0, 1.75, .55), k), (.7, 2.3, -.5), over)
            d["turn"] = .5 * k * side
    return d


# ---------- new small props ----------
def ledger(k, open=1.0, page=None):
    """The great book of promises. Lies flat, reader at +Z; open 0..1. page 0..1 turns a leaf."""
    c = PLUM
    for s in (-1, 1):
        a = lerp(1.5, .06, open) if s > 0 else .06
        q = k.sub(0, .02, 0, R=roll(a if s > 0 else -a) if s > 0 else roll(-.06))
        q.box(.34 * s, 0, 0, .68, .035, .92, c)
        q.box(.34 * s, -.022, 0, .6, .012, .84, shade(c, .12))
        for z in (-1, 1):
            q.box(.62 * s, -.004, .41 * z, .13, .05, .13, BRASS, SHINY)
            q.box(.62 * s, -.008, .28 * z, .02, .045, .16, BRASS, SHINY)
        for i in range(4):
            u = np.linspace(0, 1, 11)
            y = .03 + (.04 + .022 * i) * np.sin(pi * u**.6) + .01 * u
            top = np.stack((s * (.62 - .01 * i) * u, y, 0 * u), 1)
            q.sheet([top + V(0, 0, -.42), top + V(0, 0, .42)][::s], shade("#f3e4c2", -.05 * (i % 2)), CLOTH)
        for i in range(11):
            if (i * 7 + s) % 5:
                y = lambda u: .044 + .108 * sin(pi * u**.6) + .01 * u
                e = np.linspace(.12, .86 if i % 3 else .6, 6)
                q.path([(s * .6 * u, y(u) + .006, -.33 + .064 * i) for u in e], .006, "#8f2f35" if i % 4 == 1 else "#5b4a54", n=4)
    if page is not None and 0 < page < 1:
        a = pi * page
        u = np.linspace(0, 1, 9)
        way = np.stack((.6 * u * cos(a), .1 + .6 * u * sin(a) + .06 * np.sin(pi * u), 0 * u), 1)
        k.sheet([way + V(0, 0, -.41), way + V(0, 0, .41)], "#f6e9ca", CLOTH)
    k.turn(0, .0, -.47, [.001, .045, .045, .001], [0, 0, .94, .94], shade(c, -.2), R=tilt(pi / 2), n=13)
    k.path([(.05, .1, .4), (.08, .06, .52), (.05, -.1, .56), (.09, -.26, .55)], .014, BLOOD, CLOTH, n=5, bend=True)
    k.box(0, -.045, 0, .34, .012, .34, BRASS, SHINY, R=rot(pi / 4))
    k.ball(0, -.055, 0, (.1, .02, .1), BLOOD, SHINY, n=15, rows=7)


def ledger_closed(k):
    k.box(0, .02, 0, .7, .035, .92, PLUM)
    k.box(0, .24, 0, .7, .035, .92, PLUM)
    k.turn(-.345, .13, -.46, [.001, .128, .128, .001], [0, 0, .92, .92], shade(PLUM, -.15), R=tilt(pi / 2), n=19)
    for i in range(7):
        k.box(.015, .052 + .026 * i, 0, .64, .022, .86, shade("#f3e4c2", -.07 * (i % 2)))
    for y in (.02, .24):
        for z in (-1, 1):
            k.box(.29, y, .4 * z, .14, .055, .14, BRASS, SHINY)
    for z in (-.26, 0, .26):
        k.turn(-.345, .13, z - .02, [.128, .138, .138, .128], [0, 0, .04, .04], BRASS, SHINY, R=tilt(pi / 2), n=19)
    k.box(.36, .13, 0, .03, .26, .16, BRASS, SHINY)
    k.box(.02, .262, 0, .34, .012, .34, BRASS, SHINY, R=rot(pi / 4))
    k.ball(.02, .27, 0, (.1, .025, .1), BLOOD, SHINY, n=15, rows=7)
    k.path([(.1, .13, .42), (.12, .1, .52), (.1, -.1, .54), (.14, -.24, .52)], .014, BLOOD, CLOTH, n=5, bend=True)


def pen(k):
    k.turn(0, -.16, 0, [.001, .008, .022, .024, .02, .026, .024, .001], [0, .01, .07, .12, .125, .13, .36, .37], "#26222e", SHINY, n=11)
    k.turn(0, -.16, 0, [.001, .007, .018], [-.02, 0, .06], BRASS, SHINY, n=9)
    k.box(.026, .16, 0, .01, .13, .014, BRASS, SHINY)


def stamp(k):
    k.turn(0, -.02, 0, [.001, .05, .068, .05, .032, .036, .06, .12, .125, .001], [.17, .165, .12, .06, .02, -.06, -.1, -.12, -.16, -.16], "#7a4a2c", n=21)
    k.can(0, -.21, 0, .13, .03, BLOOD, SHINY, n=21)
    k.turn(0, -.02, 0, [.034, .04, .034], [-.03, -.02, -.01], BRASS, SHINY, n=13)


def collector(m, t, track, o=(0, 0, 0), yaw=0.0, face="neutral", tool="pen", hold_book=None, id=None, page=None, **kw):
    """The Collector with his things in his hands. The book opens for the moves that need it."""
    who = cast.collector
    r = act(m, t, who, track, o, yaw, expression=face, hold=False, id=id, **kw)
    if hold_book is False:
        return r
    book = r.name in ("ledger_read", "ledger_talk", "ledger_stamp", "ledger_flip")
    R = r.R
    if book:
        q = Kit(m, r.a + R @ V(.16, .08, .06), R=R @ rot(pi) @ tilt(.42) @ roll(-.08), s=.92)
        if page is None and r.name == "ledger_flip":
            page = (t * 1.25) % 1
        ledger(q, 1.0, page)
    else:
        ledger_closed(Kit(m, r.a + R @ V(.1, -.02, -.02), R=R @ rot(pi / 2) @ roll(pi / 2 + .1) @ rot(.1), s=.8))
    if book:
        A = R @ tilt(-.7) @ roll(-.35)
        (stamp if r.name == "ledger_stamp" else pen)(Kit(m, r.b + R @ V(0, .02, .05), R=R if r.name == "ledger_stamp" else A, s=1.35 if r.name != "ledger_stamp" else 1.25))
    return r


def night(m, t, snow=.55, lie=.85, dark=.93, wind=.14, mist=.0, roofs=()):
    """New Year's Eve: dark blue air, snow that lies on everything, slow flakes."""
    m.uniforms.update(storm=dark, white=lie, wind=wind, mist=mist)
    if snow:
        flakes(m, t, snow, wind, roofs)


def flakes(m, t, power=.6, wind=.14, roofs=(), pace=.75):
    from engine.effects.weather import _snow
    _snow(m, t * pace, power, wind, list(roofs), 0.0)


def confetti(m, t, o, area=9.0, height=9.0, n=420, pace=.62, seed=3, colours=("#e8b23a", "#d9573f", "#f4ead2", "#58b0a4", "#8d6fc0", "#e58aa0")):
    """Slow, heavy pieces of paper that turn as they fall; they start above and lie down on the ground."""
    if t < 0:
        return
    g = np.random.default_rng(seed)
    a = g.random((n, 7))
    k = Kit(m, V(0, 0, 0))
    o = np.asarray(o, float)
    for q in a:
        fall = pace * (.75 + .5 * q[3])
        s = t - 5.0 * q[4]
        if s < 0:
            continue
        y = height * (.75 + .4 * q[1]) - fall * s
        y = max(.03, y % height if t > 14 else y)
        x = o[0] + (q[0] - .5) * 2 * area + .35 * sin(1.3 * s + 9 * q[5]) * (y > .05)
        z = o[2] + (q[2] - .5) * 2 * area * .8 + .3 * cos(1.1 * s + 7 * q[6]) * (y > .05)
        p = V(x, o[1] + y, z)
        if np.linalg.norm(p - m.eye) < 1.1:
            continue
        R = rot(2.1 * s * (.4 + q[5]) + 6 * q[6]) @ tilt((2.6 * s * (.4 + q[6]) + 5 * q[5]) if y > .05 else pi / 2)
        w, h = .075 + .03 * q[5], .05
        c = colours[int(q[6] * 997) % len(colours)]
        k.sheet([[p + R @ V(-w, -h, 0), p + R @ V(w, -h, 0)], [p + R @ V(-w, h, .012), p + R @ V(w, h, .012)]], c, CLOTH)


def paper(k, w=.5, h=.7, lines=5, colour="#fbf3dd", ink="#5b4a54"):
    """A sheet with writing, facing +Z, its middle at the place."""
    u = np.linspace(-1, 1, 5)
    rows = [np.stack((u * w / 2, np.full(5, y), .012 * u**2), 1) for y in (-h / 2, 0, h / 2)]
    k.sheet(rows, colour, CLOTH)
    for i in range(lines):
        y = h * (.34 - .66 * i / max(1, lines - 1))
        k.box(-.04 * w * (i % 3), y, .012, w * (.78 - .14 * (i % 3)), .018, .006, ink)


def hour(m, o, minutes, r, yaw=0.0, colour="#e2cd9c", rim=BRASS):
    """A great clock face; `minutes` before midnight as a number, so 3.5 is 11:56:30. The hands really move."""
    k = Kit(m, o, yaw)
    R = tilt(pi / 2)
    k.turn(0, 0, 0, [.001, r, r * 1.1, r * 1.12, r * 1.02, r * .96], [0, 0, .06, .2, .24, .1], rim, SHINY, R=R, n=49)
    k.turn(0, 0, .1, [.001, .965 * r, .001], [0, .01, .02], colour, GLOW, R=R, n=49)
    for i in range(60):
        a = i * pi / 30
        big = i % 5 == 0
        k.box(.84 * r * sin(a), .84 * r * cos(a), .135, (.05 if big else .014) * r, (.17 if big else .06) * r, .02, "#2a2330", R=roll(-a))
    v = 720 - minutes
    for turns, length, w in ((v / 720, .5, .075), (v / 60, .78, .05)):
        q = k.sub(0, 0, .16 + .02 * (w < .07), R=roll(-2 * pi * turns))
        q.box(0, .42 * length * r, 0, w * r, length * r, .03, "#2a2330")
        q.box(0, .8 * length * r, 0, .13 * r, .13 * r, .03, "#2a2330", R=roll(pi / 4))
    k.ball(0, 0, .19, .07 * r, rim, SHINY, n=15, rows=9)


def snowcap(k, x, y, z, w, d, h=.16, seed=0):
    """A soft pillow of snow on a flat top."""
    k.soft(x, y + h * .32, z, w, h, d, "#eef3fb", CLOTH, e=.75, n=25, rows=9)


def icicles(k, x, y, z, w, n=9, seed=0):
    g = np.random.default_rng(seed)
    for i in range(n):
        h = .12 + .3 * g.random()
        k.turn(x - w / 2 + w * (i + g.random() * .6) / n, y, z, [.001, .012, .035, .04], [-h, -.7 * h, -.1 * h, 0], "#cfe3f5", SHINY, n=7)


def lights(k, a, b, sag=.5, n=14, colours=("#ffd98a", "#ff8f6a", "#8fe0c0", "#ffc04a", "#9ac4ff")):
    places._bulbs(k, a, b, sag, n, colours)


def path(spec, track, o=(0, 0, 0), yaw=0.0):
    """Where a walking hero is at any moment, for cameras and for things that wait on his way."""
    from functools import lru_cache
    from engine.core import Mesh

    @lru_cache(None)
    def at(q):
        m = Mesh()
        p = act(m, q / 20, spec, track, o, yaw, hold=False).place
        return float(p[0]), 0.0, float(p[2])

    def f(t):
        u = max(0.0, t) * 20
        i = int(u)
        return V(*at(i)) * (1 - u + i) + V(*at(i + 1)) * (u - i)

    return f


def look_at(who, h=2.5, f=1.6):
    return np.asarray(who, float) + V(0, h, f)
