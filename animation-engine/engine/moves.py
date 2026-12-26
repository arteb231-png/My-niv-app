"""Ready actions: act(m, t, hero, [(0, "idle"), (1.2, "wave"), (3, "think")], place, yaw).

A move is a small function of its own time that says where hands and feet go. The numbers are for a hero 3 units tall who
looks to +Z: hips at 1.39, shoulders at 2.02, mouth at 2.45, eyes at 2.7, top of the head 3.2, arms 1.05 long. They are fitted
to the body of whoever plays the move. Hand and foot `a` are on the side of -X, `b` on +X. flip=True swaps the sides.

`python -m engine catalog moves` draws them all.
"""

from math import cos, pi, sin
from types import SimpleNamespace

import numpy as np

from .characters import S, measure, pose
from .core import V, ease, lerp, roll, rot, sat, tilt

MOVES = {}
REST = dict(a=(-0.44, 1.05, 0.13), b=(0.44, 1.05, 0.13), fa=(-0.19, 0, -0.06), fb=(0.19, 0, 0.06), pa=0.0, pb=0.0)
NUMBERS = dict(lean=0.0, bank=0.0, turn=0.0, nod=0.0, bob=0.0, yaw=0.0, pitch=0.0, spin=0.0, level=None, seat=None)


def move(group, face="neutral", hold=None, travels=False, show=(0.15, 0.6, 1.1)):
    """Register a move. face: its own expression; hold: a prop for the hands; show: moments for the catalogue."""

    def register(f):
        MOVES[f.__name__] = SimpleNamespace(play=f, group=group, face=face, hold=hold, travels=travels, show=show, doc=(f.__doc__ or "").strip())
        return f

    return register


def _wave(t, f, k=1.0, p=0.0):
    return k * sin(2 * pi * f * t + p)


def _hit(t, period, down=0.3):
    """0..1..0 once a period: slow up, quick down."""
    u = (t / period) % 1
    return ease(0, 1 - down, u) if u < 1 - down else 1 - ease(1 - down, 1 - 0.35 * down, u)


def _in(t, d=0.35, at=0.0):
    return ease(at, at + d, t)


def _bump(t, a, b, c, d):
    """Up between a and b, down between c and d."""
    return ease(a, b, t) * (1 - ease(c, d, t))


def _mix(p, q, k):
    return tuple(np.asarray(p, float) * (1 - k) + np.asarray(q, float) * k)


def _way(t, *keys):
    """A point that eases through (time, point) keys."""
    p = keys[0][1]
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t >= t0:
            p = lerp(np.asarray(a, float), np.asarray(b, float), ease(t0, t1, t))
    return tuple(p) if np.ndim(p) else float(p)


# ---------- standing and talking ----------
@move("talk")
def idle(t):
    """Breathes, shifts weight, looks about a little."""
    k = sin(0.9 * t)
    return dict(bank=0.02 * k, turn=0.12 * sin(0.7 * t + 1), nod=0.03 * sin(1.3 * t))


@move("talk")
def talk(t):
    """Both hands explain."""
    a, b = sin(5.2 * t), sin(4.1 * t + 1)
    return dict(a=(-0.52, 1.62 + 0.12 * a, 0.52 + 0.08 * b), b=(0.52, 1.7 + 0.14 * b, 0.52 + 0.08 * a), nod=0.05 * sin(6 * t), turn=0.1 * sin(1.9 * t), bank=0.03 * sin(2.4 * t))


@move("talk", "angry")
def argue(t):
    """Leans in and chops the air."""
    h = _hit(t, 0.55)
    return dict(b=(0.36, 1.7 + 0.42 * h, 0.72 - 0.1 * h), a=(-0.5, 1.45, 0.1), lean=0.12 + 0.05 * (1 - h), nod=0.12 * (1 - h), turn=0.08 * sin(3 * t))


@move("talk", "happy")
def wave(t):
    k = _in(t)
    return dict(b=_mix(REST["b"], (0.78 + _wave(t, 2.2, 0.15), 2.72, 0.32), k), bank=-0.04 * k)


@move("talk", "joy")
def big_wave(t):
    """Both arms overhead, as to a friend far away."""
    w = _wave(t, 1.6, 0.26)
    return dict(a=(-0.82 + w, 2.74 + 0.3 * w, 0.15), b=(0.82 + w, 2.74 - 0.3 * w, 0.15), bank=-0.35 * w, bob=0.05 * abs(sin(2 * pi * 1.6 * t)))


@move("talk")
def point(t):
    """At something in front and to the side."""
    k = _in(t)
    return dict(b=_mix(REST["b"], (0.85, 2.05, 0.8), k), turn=0.45 * k, bank=-0.03 * k)


@move("talk", "surprised")
def point_up(t):
    k = _in(t)
    return dict(b=_mix(REST["b"], (0.5, 3.0, 0.35), k), nod=-0.25 * k)


@move("talk", "happy")
def idea(t):
    """A finger goes up with a small jump."""
    k = _in(t, 0.2)
    return dict(b=_mix((0.3, 2.05, 0.5), (0.42, 2.75, 0.45), k), nod=-0.1 * k, bob=0.12 * _bump(t, 0, 0.12, 0.12, 0.3))


@move("talk", "smug")
def shrug(t):
    k = _bump(t, 0.05, 0.35, 1.2, 1.6)
    return dict(a=_mix(REST["a"], (-0.86, 1.78, 0.42), k), b=_mix(REST["b"], (0.86, 1.78, 0.42), k), bob=0.05 * k, bank=0.0, nod=-0.05 * k, turn=0.14 * k)


@move("talk", "squint")
def think(t):
    """A fist at the chin, the other arm supports it."""
    return dict(b=(0.1, 2.2, 0.5), a=(0.2, 1.62, 0.46), nod=0.08 + 0.03 * sin(2 * t), turn=0.16 * sin(0.9 * t), bank=0.05)


@move("talk", "squint")
def scratch_head(t):
    return dict(b=(0.42 + 0.05 * sin(16 * t), 3.05, 0.0), nod=0.1, bank=0.06, turn=-0.12)


@move("talk", "sad")
def facepalm(t):
    k = _in(t, 0.3)
    return dict(b=_mix(REST["b"], (0.1, 2.68, 0.56), k), nod=0.32 * k, lean=0.08 * k, turn=0.1 * sin(3 * t) * k)


@move("talk", "angry")
def hips(t):
    """Fists on the hips."""
    return dict(a=(-0.4, 1.5, 0.08), b=(0.4, 1.5, 0.08), nod=0.04 * sin(3 * t), bank=0.02 * sin(1.5 * t))


@move("talk", "squint")
def cross_arms(t):
    return dict(a=(0.2, 1.8, 0.44), b=(-0.2, 1.68, 0.5), lean=-0.05, nod=0.03 * sin(2 * t), foot=0.1)


@move("talk", "smile")
def bow(t):
    k = _bump(t, 0.0, 0.5, 0.9, 1.5)
    return dict(lean=0.85 * k, nod=0.5 * k, a=_mix(REST["a"], (-0.12, 1.6, 0.42), k), b=_mix(REST["b"], (0.6, 1.2, -0.3), k))


@move("talk", "determined")
def salute(t):
    k = _in(t, 0.2)
    return dict(b=_mix(REST["b"], (0.42, 2.84, 0.34), k), a=(-0.36, 1.0, 0.0), fa=(-0.1, 0, 0), fb=(0.1, 0, 0), lean=-0.04)


@move("talk", "scared")
def pray(t):
    """Palms together."""
    return dict(a=(-0.05, 2.0, 0.52), b=(0.05, 2.0, 0.52), nod=0.2 + 0.05 * sin(6 * t), lean=0.08)


@move("talk", "smile", hold=("microphone", "b", dict(), (0.4, 0, 0)))
def sing(t):
    """Into a microphone."""
    w = sin(2 * pi * 0.8 * t)
    return dict(b=(0.1, 2.2, 0.62), a=(-0.75, 2.1 + 0.3 * w, 0.4), bank=0.09 * w, nod=-0.12, bob=0.04 * abs(w))


@move("talk", "smug")
def whisper(t):
    """Leans to a neighbour at +X, a palm hides the mouth."""
    return dict(b=(0.42, 2.4, 0.46), bank=-0.22, turn=0.75, nod=0.05 * sin(7 * t))


@move("talk", "surprised")
def listen(t):
    """A palm at the ear."""
    return dict(b=(0.52, 2.62, 0.1), bank=-0.14, turn=-0.35, lean=0.08)


@move("talk", "happy")
def blow_kiss(t):
    k = ease(0.45, 0.9, t)
    return dict(b=_mix((0.05, 2.36, 0.6), (0.45, 2.3, 1.0), k), nod=-0.06 * k, bank=0.05)


@move("talk", "squint")
def look_around(t):
    """A palm over the eyes, searching left and right."""
    w = sin(1.8 * t)
    return dict(b=(0.24, 2.86, 0.5), a=(-0.42, 1.48, 0.06), turn=0.75 * w, yaw=0.25 * w, lean=0.06)


@move("talk", "happy", hold=("megaphone", "b", dict(s=0.8), (0, -pi / 2, 0)))
def announce(t):
    return dict(b=(0.1, 2.34, 0.66), a=(-0.6, 2.2 + 0.12 * sin(6 * t), 0.45), lean=0.06 + 0.03 * sin(6 * t))


# ---------- feelings ----------
@move("feel", "joy", show=(0.1, 0.35, 0.6))
def cheer(t):
    """Jumps with both fists up."""
    u = (t / 0.62) % 1
    j = sin(pi * sat((u - 0.25) / 0.6))
    crouch = _bump(u, 0, 0.13, 0.13, 0.27)
    y = 0.42 * j
    return dict(a=(-0.8, 2.62 + 0.2 * j - 0.4 * crouch, 0.2), b=(0.8, 2.62 + 0.2 * j - 0.4 * crouch, 0.2), bob=y - 0.2 * crouch, fa=(-0.22, y * 0.9, 0), fb=(0.22, y * 0.9, 0), air=j > 0.02, nod=-0.12 * j)


@move("feel", "happy")
def clap(t):
    k = 0.5 + 0.5 * cos(2 * pi * 3.2 * t)
    return dict(a=(-0.08 - 0.32 * k, 1.98, 0.62), b=(0.08 + 0.32 * k, 1.98, 0.62), nod=0.04 * k, bob=0.02 * k)


@move("feel", "laugh")
def laugh(t):
    """Holds the belly and bends."""
    b = sin(2 * pi * 2.6 * t)
    slow = sin(1.4 * t)
    return dict(a=(-0.12, 1.62, 0.42), b=(0.14, 1.52, 0.44), lean=0.16 + 0.16 * slow, nod=-0.16 - 0.1 * slow, bob=-0.03 + 0.02 * b)


@move("feel", "cry")
def cry(t):
    """Fists at the eyes, shoulders shake."""
    s = sin(2 * pi * 2.2 * t)
    return dict(a=(-0.2, 2.62, 0.58), b=(0.2, 2.62, 0.58), lean=0.14, nod=0.22 + 0.03 * s, bob=0.018 * s)


@move("feel", "rage")
def tantrum(t):
    """Stamps and shakes the fists."""
    s = sin(2 * pi * 2.2 * t)
    return dict(a=(-0.62, 1.55 + 0.25 * s, 0.3), b=(0.62, 1.55 - 0.25 * s, 0.3), fa=(-0.2, 0.28 * max(0, s), 0.05), fb=(0.2, 0.28 * max(0, -s), 0.05), lean=0.12, turn=0.12 * s, bank=0.05 * s)


@move("feel", "fear")
def panic(t):
    """Arms wave overhead."""
    s = sin(2 * pi * 2.4 * t)
    return dict(a=(-0.82 + 0.14 * s, 2.7 + 0.14 * s, 0.1), b=(0.82 + 0.14 * s, 2.7 - 0.14 * s, 0.1), turn=0.5 * sin(5 * t), bob=0.04 * abs(s), bank=0.06 * s)


@move("feel", "fear")
def shiver(t):
    """Cold or scared: hugs the shoulders and trembles."""
    s = sin(2 * pi * 9 * t)
    return dict(a=(0.24 + 0.012 * s, 1.95, 0.42), b=(-0.24 + 0.012 * s, 1.85, 0.48), bank=0.012 * s, bob=-0.1, lean=0.1, nod=0.08)


@move("feel", "scared")
def cover_ears(t):
    return dict(a=(-0.56, 2.68, 0.1), b=(0.56, 2.68, 0.1), lean=0.16, nod=0.2, bob=-0.1 + 0.01 * sin(20 * t))


@move("feel", "shock")
def gasp(t):
    """Jumps back, palms on the cheeks."""
    k = _in(t, 0.16)
    return dict(a=_mix(REST["a"], (-0.52, 2.44, 0.3), k), b=_mix(REST["b"], (0.52, 2.44, 0.3), k), lean=-0.16 * k, bob=0.12 * _bump(t, 0, 0.1, 0.1, 0.26))


@move("feel", "sleepy")
def yawn(t):
    k = _bump(t, 0.1, 0.7, 1.4, 2.0)
    return dict(a=_mix(REST["a"], (-0.85, 2.72, -0.05), k), b=_mix(REST["b"], (0.16, 2.5, 0.62), k), nod=-0.3 * k, lean=-0.12 * k)


@move("feel", "squint", show=(0.5, 0.95, 1.3))
def sneeze(t):
    k = _bump(t, 0.1, 0.7, 0.8, 0.9)
    s = _bump(t, 0.82, 0.92, 1.05, 1.5)
    return dict(b=_mix(REST["b"], (0.08, 2.4 - 0.45 * s, 0.6 + 0.15 * s), max(k, s)), nod=-0.35 * k + 0.45 * s, lean=-0.12 * k + 0.45 * s)


@move("feel", "surprised")
def dizzy(t):
    """Sways in circles."""
    return dict(bank=0.17 * sin(3 * t), lean=0.13 * cos(3 * t), turn=0.3 * sin(3 * t + 1), nod=0.15 * cos(3 * t + 1), a=(-0.62, 1.4 + 0.1 * sin(3 * t), 0.25), b=(0.62, 1.4 - 0.1 * sin(3 * t), 0.25))


@move("feel", "determined")
def flex(t):
    """Shows the biceps."""
    k = 0.5 + 0.5 * sin(4 * t)
    return dict(a=(-0.76, 2.52 + 0.08 * k, 0.12), b=(0.76, 2.52 + 0.08 * k, 0.12), turn=0.5 * sin(1.6 * t), lean=-0.05)


@move("feel", "smug")
def dab(t):
    k = _in(t, 0.18)
    return dict(a=_mix(REST["a"], (0.16, 2.6, 0.52), k), b=_mix(REST["b"], (1.0, 2.75, 0.1), k), nod=0.38 * k, turn=-0.5 * k, bank=0.1 * k)


@move("feel", "sad")
def slump(t):
    """Head and arms hang."""
    return dict(lean=0.24, nod=0.42, a=(-0.36, 0.95, 0.42), b=(0.36, 0.95, 0.42), bank=0.02 * sin(1.2 * t), bob=-0.05)


# ---------- hands and things ----------
@move("hands", "smile", hold=("phone", "b", dict(), (0, pi, 0.1)))
def call(t):
    """A phone at the ear."""
    return dict(b=(0.52, 2.46, 0.16), a=(-0.5, 1.7 + 0.14 * sin(4 * t), 0.48), turn=0.12 * sin(1.3 * t), bank=-0.05)


@move("hands", "neutral", hold=("phone", "b", dict(), (0.5, pi, 0)))
def text(t):
    """Types on a phone."""
    return dict(b=(0.12, 1.98, 0.62), a=(-0.06 + 0.02 * sin(22 * t), 1.95 + 0.015 * sin(17 * t), 0.66), nod=0.32)


@move("hands", "happy", hold=("phone", "b", dict(), (-0.35, pi, 0)))
def selfie(t):
    return dict(b=(0.62, 2.72, 0.72), a=(-0.42, 1.5, 0.08), turn=0.45, nod=-0.18, bank=0.1)


@move("hands", "squint", hold=("camera", "b", dict(), (0, 0, 0)))
def photograph(t):
    return dict(b=(0.13, 2.5, 0.62), a=(-0.17, 2.5, 0.62), lean=0.07, nod=0.05)


@move("hands", "neutral", hold=("book", "ab", dict(open=True), (0.75, 0, 0)))
def read(t):
    return dict(a=(-0.34, 1.72, 0.62), b=(0.34, 1.72, 0.62), nod=0.34, turn=0.1 * sin(1.2 * t))


@move("hands", "neutral")
def write(t):
    """Writes on a pad or a wall in front."""
    return dict(a=(-0.2, 1.7, 0.6), b=(0.05 + 0.12 * (t % 1.4 - 0.7) + 0.02 * sin(25 * t), 1.78 + 0.02 * cos(25 * t), 0.72), nod=0.3)


@move("hands", "smile", hold=("cup", "b", dict(), (-0.4, 0, 0)))
def drink(t):
    k = _bump(t % 3, 0.3, 0.8, 1.7, 2.2)
    return dict(b=_mix((0.4, 1.7, 0.6), (0.1, 2.26, 0.62), k), nod=-0.24 * k)


@move("hands", "happy", hold=("food", "b", dict(kind="apple"), (0, 0, 0)))
def eat(t):
    k = _hit(t, 0.9, 0.45)
    return dict(b=_mix((0.4, 1.8, 0.6), (0.06, 2.3, 0.66), k), nod=0.08 * k)


@move("hands", "joy", hold=("money", "a", dict(n=5), (0, 0, 0)))
def count_money(t):
    u = (t * 3) % 1
    return dict(a=(-0.16, 1.86, 0.62), b=_mix((-0.02, 1.98, 0.66), (0.4, 1.86, 0.66), ease(0, 1, u)), nod=0.24)


@move("hands", "smile")
def give(t):
    """Holds something out; take the hand point for the thing."""
    k = _in(t, 0.5)
    return dict(b=_mix((0.36, 1.6, 0.4), (0.22, 1.86, 1.0), k), lean=0.08 * k)


@move("hands", "happy")
def take(t):
    k = _bump(t, 0.0, 0.45, 0.6, 1.1)
    return dict(b=_mix((0.3, 1.7, 0.45), (0.2, 1.86, 1.02), k), lean=0.1 * k)


@move("hands", "happy")
def handshake(t):
    """Stand face to face, 1.7 apart."""
    k = _in(t, 0.35)
    return dict(b=_mix(REST["b"], (0.0, 1.68 + 0.07 * sin(2 * pi * 2.2 * t) * k, 0.85), k), lean=0.07 * k)


@move("hands", "joy", show=(0.1, 0.4, 0.8))
def high_five(t):
    """Palms meet at 0.4 s; stand face to face, 1.6 apart."""
    return dict(b=_way(t, (0, (0.6, 2.2, -0.1)), (0.4, (0.05, 2.75, 0.8)), (0.55, (0.1, 2.7, 0.75)), (1.0, REST["b"])), lean=0.08 * _bump(t, 0.1, 0.4, 0.5, 0.9))


@move("hands", "happy")
def hug(t):
    """Arms around someone 0.75 in front."""
    k = _in(t, 0.5)
    return dict(a=_mix((-0.8, 2.0, 0.5), (-0.1, 1.9, 0.95), k), b=_mix((0.8, 2.0, 0.5), (0.12, 1.65, 0.95), k), lean=0.1 * k, turn=0.35 * k, bank=0.05 * sin(2 * t) * k)


@move("hands", "neutral", hold=("crate", "ab", dict(s=0.62), (0, 0, 0)))
def carry(t):
    """A box before the chest. `style="carry"` in stride() walks with it."""
    return dict(a=(-0.42, 1.5, 0.62), b=(0.42, 1.5, 0.62), lean=-0.07, nod=0.04)


@move("hands", "rage", show=(0.3, 1.0, 1.9))
def lift(t):
    """Bends the knees, takes a weight from the floor, raises it overhead."""
    d = _bump(t, 0.1, 0.5, 0.8, 1.2)
    y = _way(t, (0.1, 1.05), (0.5, 0.45), (0.8, 0.45), (1.2, 1.85), (1.5, 1.85), (1.8, 2.95))
    z = _way(t, (0.1, 0.35), (0.5, 0.6), (1.2, 0.5), (1.5, 0.45), (1.8, 0.12))
    return dict(a=(-0.5, y, z), b=(0.5, y, z), bob=-0.62 * d, lean=0.42 * d, nod=-0.3 * d, fa=(-0.36, 0, 0), fb=(0.36, 0, 0))


@move("hands", "determined")
def push(t):
    """Against a wall, a car, a wardrobe."""
    s = 0.02 * sin(12 * t)
    return dict(a=(-0.3, 1.95, 0.98 + s), b=(0.3, 1.95, 0.98 + s), lean=0.42, nod=-0.1, fa=(-0.2, 0, -0.75), fb=(0.2, 0, -0.2), bob=-0.16)


@move("hands", "rage")
def pull(t):
    """Leans back on a rope or a stuck door."""
    s = 0.05 * sin(7 * t)
    return dict(a=(-0.06, 1.62, 0.78 + s), b=(0.06, 1.7, 0.95 + s), lean=-0.36 + s, nod=0.1, fa=(-0.24, 0, 0.55), fb=(0.24, 0, 0.12), bob=-0.24)


@move("hands", "determined", show=(0.25, 0.5, 0.75))
def throw(t):
    """Lets go at 0.5 s."""
    return dict(b=_way(t, (0, REST["b"]), (0.32, (0.7, 2.6, -0.62)), (0.5, (0.4, 2.7, 0.75)), (0.72, (-0.05, 1.5, 0.75)), (1.2, REST["b"])),
                a=_way(t, (0, REST["a"]), (0.32, (-0.5, 2.0, 0.75)), (0.6, (-0.55, 1.4, -0.1)), (1.2, REST["a"])),
                lean=_way(t, (0, 0), (0.32, -0.2), (0.6, 0.26), (1.2, 0)), yaw=_way(t, (0, 0), (0.32, 0.45), (0.6, -0.25), (1.2, 0)), fa=(-0.2, 0, 0.3), fb=(0.2, 0, -0.25))


@move("hands", "surprised")
def catch(t):
    """The ball arrives at 0.4 s."""
    k = _bump(t, 0.05, 0.36, 9, 10)
    g = ease(0.4, 0.6, t)
    return dict(a=_mix(REST["a"], (-0.2, 2.15 - 0.35 * g, 0.9 - 0.4 * g), k), b=_mix(REST["b"], (0.2, 2.15 - 0.35 * g, 0.9 - 0.4 * g), k), lean=0.1 * k - 0.16 * g)


@move("hands", "neutral")
def knock(t):
    h = _hit(t, 0.34, 0.5)
    return dict(b=(0.24, 2.05, 0.92 - 0.2 * h), lean=0.06)


@move("hands", "smile")
def open_door(t):
    """The handle is at (0.35, 1.65, 0.95), the door comes to the hero."""
    k = ease(0.3, 1.1, t)
    return dict(b=_mix(_mix(REST["b"], (0.35, 1.65, 0.95), _in(t, 0.3)), (0.75, 1.65, 0.35), k), bank=0.05 * k, turn=0.2 * k)


@move("hands", "smile")
def magic(t):
    """Draws circles with a wand."""
    return dict(b=(0.42 + 0.2 * cos(5 * t), 2.3 + 0.2 * sin(5 * t), 0.75), a=(-0.62, 2.1, 0.3), lean=0.05)


# ---------- work ----------
@move("work", "determined", hold=("hammer", "b", dict(s=0.85), (0.9, 0, 0)))
def hammer(t):
    """Hits at the end of each 0.6 s: the head comes to (0.3, 1.45, 1.1)."""
    h = _hit(t, 0.6)
    return dict(b=_mix((0.3, 1.5, 0.72), (0.5, 2.5, 0.3), h), a=(-0.22, 1.45, 0.75), lean=0.2 - 0.1 * h, nod=0.18)


@move("work", "determined", hold=("axe", "b", dict(), (0.6, -pi / 2, 0)))
def chop(t):
    """An axe from over the head down to a log."""
    h = _hit(t, 1.1, 0.25)
    return dict(b=_mix((0.05, 1.15, 0.85), (0.1, 2.95, 0.05), h), a=_mix((-0.05, 1.0, 0.7), (-0.05, 2.8, -0.05), h), lean=0.5 - 0.6 * h, bob=-0.3 * (1 - h), fa=(-0.38, 0, 0), fb=(0.38, 0, 0), nod=0.2 * (1 - h))


@move("work", "neutral", hold=("shovel", "b", dict(s=0.82), (-1.0, 0, 0)))
def dig(t):
    h = _hit(t, 1.5, 0.4)
    return dict(b=_mix((0.12, 1.05, 0.72), (0.4, 1.7, 0.62), h), a=_mix((-0.05, 1.62, 0.4), (-0.25, 1.75, 0.3), h), lean=0.45 - 0.35 * h, bob=-0.22 * (1 - h), yaw=0.4 * h, nod=0.2, fa=(-0.3, 0, -0.1), fb=(0.3, 0, 0.2))


@move("work", "smile", hold=("broom", "b", dict(s=0.9), (-0.5, 0, 0)))
def sweep(t):
    w = sin(2 * pi * 0.9 * t)
    return dict(b=(0.1 + 0.32 * w, 1.42, 0.7), a=(-0.15 + 0.12 * w, 1.92, 0.42), lean=0.16, nod=0.22, yaw=0.16 * w)


@move("work", "smile", hold=("paint_brush", "b", dict(s=1.3), (0.5, 0, 0)))
def paint_wall(t):
    """A roller or a brush up and down."""
    return dict(b=(0.3 + 0.1 * sin(0.8 * t), 2.1 + 0.6 * sin(2.6 * t), 0.85), a=(-0.45, 1.1, 0.1), nod=-0.1, turn=0.1)


@move("work", "smile", hold=("pan", "a", dict(s=0.8), (0, 0, 0)))
def cook(t):
    """A pan in one hand, stirs with the other."""
    return dict(a=(-0.4, 1.7, 0.78), b=(-0.05 + 0.14 * cos(6 * t), 1.95, 0.8 + 0.12 * sin(6 * t)), nod=0.22, bank=0.03 * sin(3 * t))


@move("work", "determined")
def type_keys(t):
    """On a keyboard 1.72 high; seat=0.95 to sit."""
    return dict(a=(-0.22 + 0.03 * sin(19 * t), 1.72 + 0.03 * sin(23 * t), 0.72), b=(0.22 + 0.03 * sin(17 * t), 1.72 + 0.03 * sin(29 * t + 1), 0.72), lean=0.12, nod=0.06)


@move("work", "neutral", hold=("bucket", "b", dict(), (0, 0, 0)))
def haul(t):
    """A heavy thing hangs in one hand."""
    return dict(b=(0.52, 0.98, 0.05), a=(-0.85, 1.6, 0.1), bank=0.14)


@move("work", "squint", hold=("magnifier", "b", dict(), (0, pi, 0)))
def inspect(t):
    """Bends down with a magnifier."""
    return dict(b=(0.12, 1.75, 0.92), a=(-0.4, 1.35, -0.1), lean=0.5, nod=0.12, turn=0.2 * sin(1.4 * t), bob=-0.12)


@move("work", "smile", hold=("fishing_rod", "b", dict(s=0.9), (0, -pi / 2, 0)))
def fish(t):
    return dict(b=(0.2, 1.62 + 0.03 * sin(3 * t), 0.62), a=(0.02, 1.45, 0.45), lean=-0.04)


@move("work", "smile")
def conduct(t):
    """An orchestra."""
    a, b = 2 * pi * 0.9 * t, 2 * pi * 0.9 * t + 0.5
    return dict(a=(-0.6 + 0.22 * sin(a), 2.2 + 0.3 * abs(cos(a)), 0.6), b=(0.6 - 0.22 * sin(b), 2.2 + 0.3 * abs(cos(b)), 0.6), nod=0.1 * cos(a), bank=0.05 * sin(a))


# ---------- music and dance ----------
@move("dance", "happy", hold=("guitar", "a", dict(s=0.95), (0, 0, 0.3)))
def play_guitar(t):
    s = sin(2 * pi * 2.5 * t)
    return dict(a=(-0.24, 1.6 + 0.09 * s, 0.5), b=(0.78, 2.02, 0.42), nod=0.1 * sin(2 * pi * 1.25 * t), bank=0.05 * sin(pi * 1.25 * t), bob=0.02 * abs(s))


@move("dance", "joy")
def play_drums(t):
    """Sticks up and down; seat=0.95 to sit."""
    a, b = sin(2 * pi * 2.4 * t), sin(2 * pi * 2.4 * t + pi)
    return dict(a=(-0.42, 1.85 + 0.28 * a, 0.68), b=(0.42, 1.85 + 0.28 * b, 0.68), nod=0.1 * a, turn=0.2 * sin(1.7 * t))


@move("dance", "happy")
def play_piano(t):
    """Keys 1.65 high, use seat=0.95."""
    w = sin(1.6 * t)
    return dict(a=(-0.38 + 0.12 * w, 1.72 + 0.05 * sin(13 * t), 0.78), b=(0.38 + 0.18 * w, 1.72 + 0.05 * sin(16 * t), 0.78), bank=0.07 * w, nod=0.12)


@move("dance", "joy")
def dance(t):
    """Two-step with swinging arms."""
    f = 2 * pi * 1.05 * t
    s, c = sin(f), abs(sin(f))
    return dict(a=(-0.6 + 0.25 * s, 1.95 + 0.4 * s, 0.4), b=(0.6 + 0.25 * s, 1.95 - 0.4 * s, 0.4), bank=0.11 * s, yaw=0.22 * s, bob=0.08 * c - 0.08, fa=(-0.24, 0.16 * max(0, s), 0.02), fb=(0.24, 0.16 * max(0, -s), 0.02), nod=0.08 * sin(2 * f))


@move("dance", "smug")
def disco(t):
    """A finger to the ceiling, then across to the floor."""
    k = 0.5 - 0.5 * cos(2 * pi * 0.95 * t)
    return dict(b=_mix((-0.3, 1.15, 0.5), (0.78, 2.98, 0.1), k), a=(-0.4, 1.5, 0.1), bank=-0.12 + 0.24 * k, turn=0.4 * (k - 0.3), fa=(-0.3, 0, 0), fb=(0.36, 0, 0.1), bob=-0.06 * (1 - k))


@move("dance", "joy")
def twist(t):
    s = sin(2 * pi * 1.5 * t)
    return dict(yaw=0.42 * s, a=(-0.5 - 0.16 * s, 1.62, 0.35), b=(0.5 - 0.16 * s, 1.62, 0.35), turn=-0.42 * s, bob=-0.22 + 0.05 * cos(4 * pi * 1.5 * t), lean=-0.08, planted=False)


@move("dance", "joy", show=(0.05, 0.3, 0.55))
def hopak(t):
    """The Cossack squat dance: arms crossed, legs fly out in turn."""
    u = (t / 0.52) % 1
    side = 1 if int(t / 0.52) % 2 else -1
    k = sin(pi * u)
    out, stay = (0.24 * side, 0.26 * k, 0.95 * k), (-0.2 * side, 0.05 * k, 0.05)
    return dict(a=(0.2, 1.86, 0.46), b=(-0.2, 1.74, 0.52), bob=-0.62 + 0.18 * k, fa=out if side < 0 else stay, fb=out if side > 0 else stay, air=k > 0.15, lean=-0.1 * k)


@move("dance", "joy")
def floss(t):
    """Straight arms swing past the hips."""
    s = sin(2 * pi * 1.7 * t)
    return dict(a=(-0.1 - 0.55 * s, 1.1, 0.42 * (1 if s > 0 else -1) * min(1, 3 * abs(s))), b=(0.1 - 0.55 * s, 1.1, 0.42 * (1 if s > 0 else -1) * min(1, 3 * abs(s))), bank=0.13 * s, bob=-0.04)


@move("dance", "happy")
def groove(t):
    """Nods to the beat, small bounce."""
    s = sin(2 * pi * 1.8 * t)
    return dict(nod=0.13 * s, bob=-0.05 + 0.04 * s, a=(-0.42, 1.55 + 0.05 * s, 0.45), b=(0.42, 1.55 - 0.05 * s, 0.45), bank=0.04 * sin(pi * 1.8 * t))


# ---------- sport and fight ----------
@move("sport", "determined", show=(0.15, 0.4, 0.62))
def jump(t):
    """Crouch, leap at 0.25, land at 0.75; repeats every 1.1 s."""
    u = t % 1.1
    c = _bump(u, 0, 0.2, 0.22, 0.32) + 0.6 * _bump(u, 0.72, 0.82, 0.84, 1.05)
    y = 0.75 * sin(pi * sat((u - 0.27) / 0.48))
    s = ease(0.14, 0.4, u) * (1 - ease(0.6, 0.88, u))
    return dict(bob=y - 0.42 * c, lean=0.3 * c, fa=(-0.2, max(0, y), 0), fb=(0.2, max(0, y), 0), air=y > 0.01, a=_mix((-0.4, 1.1, -0.3), (-0.84, 2.7, 0.2), s), b=_mix((0.4, 1.1, -0.3), (0.84, 2.7, 0.2), s))


@move("sport", "happy")
def jumping_jacks(t):
    k = 0.5 - 0.5 * cos(2 * pi * 1.25 * t)
    y = 0.12 * abs(sin(2 * pi * 1.25 * t))
    return dict(a=_mix((-0.5, 1.05, 0.05), (-0.72, 2.85, 0.05), k), b=_mix((0.5, 1.05, 0.05), (0.72, 2.85, 0.05), k), fa=(-0.14 - 0.36 * k, y, 0), fb=(0.14 + 0.36 * k, y, 0), bob=y - 0.06 * k, air=y > 0.02)


@move("sport", "determined")
def squat(t):
    k = 0.5 - 0.5 * cos(2 * pi * 0.6 * t)
    return dict(bob=-0.68 * k, lean=0.34 * k, nod=-0.25 * k, a=_mix(REST["a"], (-0.2, 1.95, 0.85), k), b=_mix(REST["b"], (0.2, 1.95, 0.85), k), fa=(-0.34, 0, 0), fb=(0.34, 0, 0))


@move("sport", "rage")
def push_up(t):
    """Face down on the floor."""
    k = 0.5 - 0.5 * cos(2 * pi * 0.7 * t)
    h = 0.98 - 0.42 * k
    return dict(pitch=1.32 + 0.12 * k, level=0.62 - 0.24 * k, straight=True, a=(-0.42, 2.1, 0.98 * (h - 0.05)), b=(0.42, 2.1, 0.98 * (h - 0.05)), nod=-0.35)


@move("sport", "determined")
def punch(t):
    """A quick straight with each fist, 0.45 s apart."""
    u = (t / 0.45) % 1
    side = int(t / 0.45) % 2
    k = _bump(u, 0.05, 0.3, 0.4, 0.8)
    g = [(-0.2, 2.2, 0.5), (0.2, 2.2, 0.5)]
    g[side] = _mix(g[side], (0.0, 2.25, 1.06), k)
    return dict(a=g[0], b=g[1], yaw=(0.35 if side == 0 else -0.35) * k, lean=0.08 + 0.08 * k, fa=(-0.22, 0, 0.25), fb=(0.22, 0, -0.25), bob=-0.1)


@move("sport", "determined", show=(0.15, 0.38, 0.7))
def kick(t):
    """The foot is out at 0.35-0.45 s."""
    f = _way(t, (0, (0.2, 0, 0)), (0.18, (0.2, 0.35, -0.5)), (0.38, (0.12, 1.25, 1.1)), (0.75, (0.2, 0, 0.05)))
    k = _bump(t, 0.1, 0.38, 0.42, 0.75)
    return dict(fb=f, free="b" if 0.02 < t < 0.75 else "", fa=(-0.12, 0, 0), lean=-0.3 * k, a=_mix(REST["a"], (-0.7, 1.9, 0.5), k), b=_mix(REST["b"], (0.8, 1.6, -0.3), k), turn=0.05)


@move("sport", "squint")
def guard(t):
    """A fighting stance."""
    s = sin(2 * pi * 1.6 * t)
    return dict(a=(-0.22, 2.12, 0.55), b=(0.2, 2.25 + 0.03 * s, 0.45), bob=-0.14 + 0.04 * s, lean=0.1, yaw=0.35, turn=-0.3, fa=(-0.24, 0, 0.28), fb=(0.26, 0, -0.28))


@move("sport", "rage", hold=("sword", "b", dict(), (0.5, 0, 0)), show=(0.2, 0.45, 0.7))
def swing_sword(t):
    h = _hit(t, 0.8, 0.35)
    return dict(b=_mix((-0.3, 1.35, 0.8), (0.72, 2.85, 0.0), h), a=(-0.6, 1.8, 0.25), yaw=0.4 * h - 0.25, lean=0.2 - 0.2 * h, fa=(-0.24, 0, 0.32), fb=(0.24, 0, -0.3), bob=-0.12)


@move("sport", "squint")
def draw_bow(t):
    """An arrow is pulled to the cheek and flies at 1.2 s."""
    k = ease(0.2, 0.9, t) * (1 - ease(1.2, 1.26, t))
    return dict(yaw=-1.2, turn=1.1, b=(1.0, 2.2, 0.25), a=_mix((0.72, 2.2, 0.3), (-0.25, 2.24, 0.35), k), fa=(-0.32, 0, 0), fb=(0.32, 0, 0), lean=0.0)


@move("sport", "joy")
def dribble(t):
    """A ball bounces under the hand."""
    k = 0.5 - 0.5 * cos(2 * pi * 1.7 * t)
    return dict(b=(0.52, 1.18 + 0.3 * k, 0.5), a=(-0.6, 1.6, 0.35), lean=0.18, bob=-0.16, fa=(-0.26, 0, 0.12), fb=(0.26, 0, -0.12))


# ---------- low, lying, falling ----------
@move("floor", "neutral")
def crouch(t):
    """Low behind a cover."""
    return dict(bob=-0.78, lean=0.4, nod=-0.28, a=(-0.3, 1.25, 0.55), b=(0.3, 1.25, 0.55), fa=(-0.28, 0, 0.12), fb=(0.28, 0, -0.18), turn=0.35 * sin(1.7 * t))


@move("floor", "happy")
def kneel(t):
    """One knee down. propose() adds the ring hand."""
    return dict(bob=-0.62, fa=(-0.2, 0, 0.55), fb=(0.2, 0.12, -0.78), free="b", a=(-0.28, 1.3, 0.55), b=(0.36, 1.35, 0.35))


@move("floor", "joy")
def propose(t):
    k = _in(t, 0.5)
    return dict(kneel(t), a=_mix((-0.28, 1.4, 0.5), (-0.12, 2.0, 0.95), k), b=(0.1, 1.85, 0.42), nod=-0.22)


@move("floor", "neutral")
def sit(t, seat=0.95):
    """On anything: seat is the height of its top."""
    return dict(seat=seat, nod=0.03 * sin(1.4 * t))


@move("floor", "smile")
def sit_floor(t):
    """Legs stretched forward."""
    return dict(seat=0.02, a=(-0.55, 1.42, -0.35), b=(0.55, 1.42, -0.35), lean=-0.14, legs=(0.95, 0.0))


@move("floor", "calm")
def meditate(t):
    """Floats a little if rise is given."""
    return dict(seat=0.06, a=(-0.62, 1.55, 0.6), b=(0.62, 1.55, 0.6), legs=(0.28, 0.1), cross=True, lean=0.0, nod=0.02 * sin(1.5 * t))


@move("floor", "blink")
def sleep(t, on=0.0):
    """On the back; on= height of the bed. The feet point to +Z of the place."""
    return dict(pitch=-pi / 2 + 0.15, level=on + 0.33 + 0.012 * sin(1.6 * t), straight=True, a=(-0.18, 1.62, 0.42), b=(0.14, 1.75, 0.44))


@move("floor", "neutral")
def lie(t, on=0.0):
    """On the back, hands behind the head."""
    return dict(pitch=-pi / 2 + 0.15, level=on + 0.34, straight=True, a=(-0.5, 2.72, -0.22), b=(0.5, 2.72, -0.22), nod=0.25)


@move("floor", "scared")
def crawl(t):
    """On hands and knees."""
    s = sin(2 * pi * 0.9 * t)
    return dict(pitch=1.28, level=0.78, a=(-0.3, 1.84 + 0.2 * s, 0.94), b=(0.3, 1.84 - 0.2 * s, 0.94), fa=(-0.2, 0.47 - 0.1 * s, 0.47), fb=(0.2, 0.47 + 0.1 * s, 0.47), nod=-1.0, free="ab")


@move("floor", "shock", show=(0.15, 0.5, 1.0))
def slip(t):
    """Feet fly forward, lands on the back at 0.55 s."""
    k = ease(0.05, 0.55, t) ** 1.3
    y = _way(t, (0, 1.39), (0.22, 1.75), (0.55, 0.35), (0.68, 0.47), (0.8, 0.35))
    return dict(pitch=(-pi / 2 + 0.15) * k, level=y, straight=k > 0.3, a=_mix(REST["a"], (-0.9, 2.5, 0.3), min(1, 3 * k)), b=_mix(REST["b"], (0.9, 2.5, 0.3), min(1, 3 * k)), fa=(-0.2, 0, 0.35 * min(1, 3 * k)), fb=(0.2, 0.15 * min(1, 3 * k), 0.5 * min(1, 3 * k)), air=k > 0.02)


@move("floor", "shock", show=(0.15, 0.5, 1.0))
def trip(t):
    """Falls on the face at 0.6 s."""
    k = ease(0.05, 0.6, t) ** 1.4
    y = _way(t, (0, 1.39), (0.2, 1.42), (0.6, 0.33), (0.7, 0.42), (0.8, 0.33))
    return dict(pitch=1.41 * k, level=y, straight=k > 0.3, a=_mix(REST["a"], (-0.5, 2.95, 0.3), min(1, 2 * k)), b=_mix(REST["b"], (0.5, 2.95, 0.3), min(1, 2 * k)), nod=-0.4 * k, air=k > 0.02)


@move("floor", "blink", show=(0.3, 0.7, 1.2))
def faint(t):
    """The knees give in, then sideways to the floor by 1 s."""
    a, b = ease(0.0, 0.5, t), ease(0.35, 1.0, t)
    return dict(spin=1.4 * b, level=_way(t, (0, 1.39), (0.5, 0.95), (1.0, 0.4)), a=_mix(REST["a"], (-0.1, 2.5, 0.5), _bump(t, 0, 0.3, 0.5, 0.9)), b=(0.42, 1.2, 0.25), nod=0.3 * a, free="ab", air=t > 0.05, bob=0.0)


# ---------- in the air and in water ----------
@move("air", "determined")
def fly(t):
    """Like a superhero: one fist ahead. rise= is the height."""
    return dict(pitch=1.25 + 0.05 * sin(2 * t), level=1.6 + 0.12 * sin(2.2 * t), straight=True, b=(0.2, 3.05, 0.1), a=(-0.4, 1.15, 0.0), nod=-1.0, spin=0.08 * sin(1.7 * t))


@move("air", "surprised")
def weightless(t):
    """Floats in space."""
    return dict(level=1.9 + 0.16 * sin(1.3 * t), pitch=0.22 * sin(0.9 * t), spin=0.18 * sin(0.7 * t + 1), a=(-0.85, 2.05 + 0.15 * sin(1.6 * t), 0.35), b=(0.85, 1.9 + 0.15 * sin(1.4 * t + 2), 0.35), fa=(-0.32, 0.3 + 0.1 * sin(1.5 * t), 0.2), fb=(0.32, 0.2, -0.25 + 0.1 * sin(1.2 * t)), air=True)


@move("air", "scared")
def fall(t):
    """Down through the air, arms and legs wave. Move the place yourself."""
    s = sin(2 * pi * 2 * t)
    return dict(level=1.9, pitch=0.9 + 0.2 * sin(1.5 * t), a=(-0.75, 2.75 + 0.2 * s, 0.1), b=(0.75, 2.75 - 0.2 * s, 0.1), fa=(-0.35, 0.3 + 0.2 * s, -0.2), fb=(0.35, 0.3 - 0.2 * s, -0.2), nod=-0.5, air=True)


@move("air", "determined", show=(0.25, 0.5, 0.72))
def backflip(t):
    """Takes off at 0.2 s, lands at 0.85 s."""
    u = sat((t - 0.2) / 0.65)
    c = _bump(t, 0, 0.17, 0.18, 0.26) + 0.8 * _bump(t, 0.82, 0.92, 0.95, 1.25)
    tuck = sin(pi * u) ** 0.7 if 0 < u < 1 else 0.0
    y = 1.35 * sin(pi * u)
    return dict(pitch=-2 * pi * ease(0.05, 0.95, u), level=1.39 + y - 0.45 * c, lean=0.25 * c, a=_mix((-0.42, 1.2, 0.2), (-0.28, 1.35, 0.6), tuck) if u else (-0.5, 1.2 + 1.3 * c, 0.2), b=_mix((0.42, 1.2, 0.2), (0.28, 1.35, 0.6), tuck) if u else (0.5, 1.2 + 1.3 * c, 0.2),
                fa=(-0.17, 0.75 * tuck + (0.45 * c if not 0 < u < 1 else 0), 0.45 * tuck), fb=(0.17, 0.75 * tuck + (0.45 * c if not 0 < u < 1 else 0), 0.45 * tuck), air=0 < u < 1)


@move("air", "happy")
def swim(t):
    """Crawl at the surface; level 0 is the water line at the place."""
    f = 2 * pi * 0.8 * t
    arm = lambda p, x: (x, 2.1 + 0.95 * cos(p), -0.75 * sin(p))
    return dict(pitch=1.5, level=0.0, straight=True, a=arm(f, -0.32), b=arm(f + pi, 0.32), nod=-1.0, spin=0.16 * sin(f), fa=(-0.14, 0.05, 0.16 * sin(6 * f / 2)), fb=(0.14, 0.05, -0.16 * sin(6 * f / 2)), air=True)


@move("air", "scared")
def hang(t):
    """By both hands from a ledge at 2.9."""
    s = 0.14 * sin(2.2 * t)
    return dict(a=(-0.62, 2.92, 0.1), b=(0.62, 2.92, 0.1), fa=(-0.16 + s, 0.05, 0.1), fb=(0.16 + s, 0.0, 0.0), bank=0.3 * s, air=True)


@move("air", "determined")
def climb(t):
    """A ladder or a rope: hands and feet go up in turn. Raise the place by 0.8 a second."""
    s = sin(2 * pi * 0.9 * t)
    return dict(a=(-0.25, 2.55 + 0.35 * s, 0.6), b=(0.25, 2.55 - 0.35 * s, 0.6), fa=(-0.2, 0.42 - 0.28 * s, 0.42), fb=(0.2, 0.42 + 0.28 * s, 0.42), nod=-0.25, air=True)


# ---------- vehicles ----------
@move("ride", "happy")
def drive(t):
    """Hands on a wheel, seat=0.95."""
    w = 0.16 * sin(1.8 * t)
    return dict(seat=0.95, a=(-0.3, 1.85 + w, 0.78), b=(0.3, 1.85 - w, 0.78), bank=0.08 * sin(1.8 * t), legs=(0.85, 0))


@move("ride", "happy")
def pedal(t, seat=1.75):
    """A bicycle: seat height, pedals turn."""
    f = 2 * pi * 1.2 * t
    c = lambda p: (0.35 * cos(p) + 0.62, 0.2 + 0.26 + 0.26 * sin(p))
    (za, ya), (zb, yb) = c(f), c(f + pi)
    return dict(seat=seat, foot_at=((-0.16, ya, 0.5 * za), (0.16, yb, 0.5 * zb)), a=(-0.36, 1.92, 0.92), b=(0.36, 1.92, 0.92), lean=0.28, nod=-0.2)


@move("ride", "joy")
def surf(t):
    """Balances sideways on a board."""
    s = sin(2.2 * t)
    return dict(yaw=1.1, turn=-0.9, a=(-0.95, 2.0 + 0.16 * s, 0.1), b=(0.95, 2.0 - 0.16 * s, 0.1), bank=0.13 * s, bob=-0.35 + 0.05 * s, fa=(-0.48, 0, 0), fb=(0.48, 0, 0), lean=0.12)


@move("ride", "determined")
def row(t):
    """Oars, seat=0.6."""
    k = 0.5 - 0.5 * cos(2 * pi * 0.55 * t)
    return dict(seat=0.6, a=(-0.35, 1.7, 0.35 + 0.6 * k), b=(0.35, 1.7, 0.35 + 0.6 * k), lean=-0.2 + 0.55 * k, legs=(0.9, 0))


# ---------- walking in different ways: they move the hero forward ----------
def _gait(t, stride, cadence, lift=0.26, wide=0.17, toe=0.0, swing=0.48, low=1.13, contact=1.0, back=False):
    phase = t * cadence
    way = -1 if back else 1
    feet, planted = [], []
    for i, d in enumerate((-1, 1)):
        n = 2 * int(np.floor((phase - i) / 2)) + i
        w = ease(contact, 2, phase - n)
        z = lerp((n + 0.5) * stride, (n + 2.5) * stride, w)
        feet.append((wide * d, lift * sin(w * pi), way * z))
        planted.append(n if phase - n <= contact else None)
    s = cos(phase * pi)
    hand = lambda d: (0.42 * d, low + 0.13 * s * s, 0.12 + d * s * swing)
    return dict(go=way * phase * stride, fa=feet[0], fb=feet[1], plant=planted, a=hand(-1), b=hand(1), bob=0.07 * sin(phase * pi) ** 2, bank=0.054 * s, lean=0.043), phase, s


@move("walk", "neutral", travels=True)
def stroll(t, stride=0.8, cadence=2.1):
    return _gait(t, stride, cadence)[0]


@move("walk", "neutral", travels=True, show=(0.2, 0.45, 0.7))
def run(t, stride=1.05, cadence=3.6):
    g, p, s = _gait(t, stride, cadence, 0.5, contact=0.69, low=1.55)
    return dict(g, lean=0.18, bob=0.14 * sin(p * pi) ** 2)


@move("walk", "fear", travels=True, show=(0.2, 0.45, 0.7))
def run_scared(t, stride=1.0, cadence=4.2):
    """Runs with the arms up."""
    g, p, s = _gait(t, stride, cadence, 0.5, contact=0.69)
    w = 0.16 * sin(17 * t)
    return dict(g, lean=0.1, bob=0.13 * sin(p * pi) ** 2, a=(-0.82 + w, 2.7, 0.1), b=(0.82 + w, 2.7, 0.1), turn=0.4 * sin(5 * t))


@move("walk", "squint", travels=True)
def sneak(t, stride=0.62, cadence=1.5):
    """On tiptoe, bent, hands like paws."""
    g, p, s = _gait(t, stride, cadence, 0.42)
    return dict(g, lean=0.3, bob=-0.22 + 0.05 * sin(p * pi) ** 2, a=(-0.3, 1.85 + 0.1 * s, 0.68), b=(0.3, 1.85 - 0.1 * s, 0.68), nod=-0.18, turn=0.35 * sin(1.8 * t))


@move("walk", "determined", travels=True)
def march(t, stride=0.8, cadence=2.2):
    g, p, s = _gait(t, stride, cadence, 0.62)
    return dict(g, lean=-0.05, a=(-0.36, 1.2 + 0.5 * max(0, -s), 0.1 - 0.7 * s), b=(0.36, 1.2 + 0.5 * max(0, s), 0.1 + 0.7 * s), bank=0)


@move("walk", "dizzy", travels=True)
def zombie(t, stride=0.5, cadence=1.4):
    g, p, s = _gait(t, stride, cadence, 0.14)
    return dict(g, a=(-0.26, 2.0 + 0.08 * s, 0.98), b=(0.26, 2.0 - 0.08 * s, 0.98), bank=0.15 * s, lean=0.06, nod=0.15, turn=0.2 * s)


@move("walk", "sad", travels=True)
def trudge(t, stride=0.5, cadence=1.4):
    """Tired or sad."""
    g, p, s = _gait(t, stride, cadence, 0.12, swing=0.16, low=0.98)
    return dict(g, lean=0.24, nod=0.35, bob=-0.05 + 0.04 * sin(p * pi) ** 2)


@move("walk", "joy", travels=True)
def skip(t, stride=0.95, cadence=2.5):
    """Hops along like a child."""
    g, p, s = _gait(t, stride, cadence, 0.6, contact=0.8)
    h = 0.24 * sin(p * pi) ** 2
    return dict(g, bob=h, a=(-0.6, 1.6 + 0.3 * s, -0.2 - 0.6 * s), b=(0.6, 1.6 - 0.3 * s, -0.2 + 0.6 * s), lean=0.02, nod=-0.06)


@move("walk", "smug", travels=True)
def swagger(t, stride=0.72, cadence=1.7):
    g, p, s = _gait(t, stride, cadence, 0.2, wide=0.26)
    return dict(g, bank=0.13 * s, yaw=0.14 * s, a=(-0.62, 1.25, 0.12 - 0.35 * s), b=(0.62, 1.25, 0.12 + 0.35 * s), lean=-0.08, nod=-0.08)


@move("walk", "smug", travels=True)
def moonwalk(t, stride=0.55, cadence=2.0):
    """Goes backwards."""
    g, p, s = _gait(t, stride, cadence, 0.03, back=True)
    return dict(g, lean=0.12, nod=0.16, bob=-0.08)


@move("walk", "neutral", travels=True)
def walk_back(t, stride=0.5, cadence=1.8):
    """Backs away, hands ahead."""
    g, p, s = _gait(t, stride, cadence, 0.2, back=True)
    return dict(g, a=(-0.35, 1.95, 0.85), b=(0.35, 1.95, 0.85), lean=-0.1)


@move("walk", "surprised", travels=True)
def limp(t, stride=0.5, cadence=1.7):
    g, p, s = _gait(t, stride, cadence, 0.16)
    k = max(0, s)
    return dict(g, bank=0.2 * k - 0.05, bob=-0.12 * k, b=(0.3, 1.12, 0.3), lean=0.12)


@move("walk", "neutral", hold=("crate", "ab", dict(s=0.62), (0, 0, 0)), travels=True)
def carry_walk(t, stride=0.62, cadence=1.8):
    g, p, s = _gait(t, stride, cadence, 0.18, wide=0.22)
    return dict(g, a=(-0.42, 1.5, 0.62), b=(0.42, 1.5, 0.62), lean=-0.1, bank=0.05 * s)


@move("walk", "happy", travels=True)
def push_cart(t, stride=0.7, cadence=1.9):
    """A trolley, a pram, a wheelbarrow: the bar is 0.85 ahead and 1.6 high."""
    g, p, s = _gait(t, stride, cadence, 0.2)
    return dict(g, a=(-0.3, 1.6, 0.85), b=(0.3, 1.6, 0.85), lean=0.12)


# ---------- the player ----------
FACES = dict(calm={"smile": 1.0, "blink": 1.0}, sleepy={"happy": 0.0, "blink": 0.75, "mouthOpen": 1.1, "mouthW": 0.6}, dizzy={"surprised": 0.6, "blink": 0.45})


def _read(name, t, options):
    if name not in MOVES:
        raise ValueError(f"Unknown move {name!r}. Use {', '.join(MOVES)}")
    d = {**REST, **NUMBERS, "go": 0.0, "legs": (0.5, 0.0), "free": "", "air": False, "plant": (0, 0), "straight": False, "planted": True, "cross": False, "foot_at": None}
    d.update(MOVES[name].play(max(0.0, t), **options))
    return d


def _flip(d):
    m = lambda p: (-p[0], p[1], p[2])
    out = dict(d, moves=d.get("moves", [])[::-1], a=m(d["b"]), b=m(d["a"]), fa=m(d["fb"]), fb=m(d["fa"]), plant=tuple(d["plant"])[::-1], free=d["free"].translate(str.maketrans("ab", "ba")))
    for k in ("bank", "turn", "yaw", "spin"):
        out[k] = -d[k]
    if d["foot_at"]:
        out["foot_at"] = tuple(m(p) for p in d["foot_at"])[::-1]
    return out


def _turned(m, first, old, new, R):
    """Turn everything drawn since `first` around a point."""
    for q in m.v[first:]:
        q[:, :3] = (q[:, :3] - old) @ R.T + new
        q[:, 3:6] = q[:, 3:6] @ R.T


def act(m, t, spec, track, o=(0, 0, 0), yaw=0.0, expression=None, id=None, flip=False, fade=0.3, rise=0.0, hold=True, turn=0.0, nod=0.0, **options):
    """Play one move or a chain of them, with soft changes between.

    track: "wave", or [(0, "stroll"), (2.5, "wave"), (4, "sit", {"seat": .95})] with start times in seconds.
    Moves of the group "walk" carry the hero forward, and the next move goes on from there.
    options go to the move (stride=, cadence=, seat=, on=). hold=False leaves the hands empty, hold=("cup", {"colour": "#d23a2e"}) changes the thing.
    rise lifts the hero (floating, a stage). Returns head, axes, a and b (the hand points), hip, place, yaw and name.
    """
    if isinstance(track, str):
        track = [(0.0, track)]
    b = measure(spec)
    rows = [(float(r[0]), r[1], dict(options, **(r[2] if len(r) > 2 else {}))) for r in track]
    i = max((j for j, r in enumerate(rows) if t >= r[0]), default=0)

    def state(j):
        """The move j at the time t, with the way walked before it."""
        start, name, opt = rows[j]
        opt = dict(opt)
        side = opt.pop("flip", flip)
        d = _read(name, t - start, opt)
        # A foot is planted only while it stays on one spot of the ground.
        near = [_read(name, max(0.0, t - start + e), opt) for e in (-0.02, 0.02)]
        d["moves"] = [any(abs(q[key][0] - d[key][0]) + abs(q[key][1] - d[key][1]) + abs(q["go"] + q[key][2] - d["go"] - d[key][2]) > 2e-3 for q in near) or d[key][1] > 0.02 for key in ("fa", "fb")]
        before = 0.0
        for q in range(j):
            own = {k: v for k, v in rows[q][2].items() if k != "flip"}
            if MOVES[rows[q][1]].travels:
                before += _read(rows[q][1], rows[q + 1][0] - rows[q][0], own)["go"] * b.size
        return (_flip(d) if side else d), before, name

    d, before, name = state(i)
    k, last = 1.0, None
    if i and t < rows[i][0] + fade:
        k = ease(rows[i][0], rows[i][0] + fade, t)
        last = state(i - 1)
    A = rot(yaw)
    o = np.asarray(o, float)

    def solve(d, before, j):
        """Numbers of a move -> points in the frame of the place, fitted to this body."""
        go = before + d["go"] * b.size
        heights = [0, b.hip, b.hip + b.shoulder, b.hip + b.head, b.hip + b.head + 0.5 * b.skull]
        fit = lambda y: float(np.interp(y, [0, 1.391, 2.02, 2.689, 3.19], heights) + max(0, y - 3.19) * b.size + min(0, y))
        reach = 0.985 * (b.upper + b.fore)
        bob = d["bob"] * b.size
        straight = d["straight"]
        feet, plant = [], []
        if d["seat"] is not None:
            top = d["seat"]
            floor = max(0.0, top - 0.9 * b.shin)
            out, up = d["legs"]
            low = top < 0.5
            ahead = 0.92 * b.thigh + (0.55 if not low else 0.95) * b.shin * out
            bob = top + 0.17 * b.width - b.hip
            for s in (-1, 1):
                if d["foot_at"]:
                    x, y, z = d["foot_at"][(s + 1) // 2]
                    feet.append(V(x, y, z * b.size))
                elif d["cross"]:
                    feet.append(V(-0.3 * s * b.size, 0.05 + 0.08 * (s > 0), 0.62 * b.size))
                else:
                    feet.append(V(0.2 * s * b.size, max(floor, up), ahead))
                plant.append(None if floor > 0 or low or d["foot_at"] else 0)
        else:
            for s, key in ((-1, "fa"), (1, "fb")):
                x, y, z = d[key]
                feet.append(V(x * b.size, y * b.size - (0.045 * b.size if straight else 0.0), z * b.size))
                free = d["air"] or not d["planted"] or key[1] in d["free"] or d["moves"][(s + 1) // 2] or straight or d["level"] is not None
                plant.append(None if free else d["plant"][(s + 1) // 2])
        B = rot(d["yaw"]) @ roll(d["bank"]) @ tilt(d["lean"])
        hip = V(0, b.hip + bob, 0)
        hands = []
        for s, key in ((-1, "a"), (1, "b")):
            x, y, z = d[key]
            q = V(x * (0.5 * b.size + 0.5 * b.width * min(1.0, b.size)), fit(y), z * (b.size if y < 2.3 else 0.5 * b.size + 0.5 * b.skull))
            q = hip + B @ (q - V(0, b.hip, 0))
            sh = hip + B @ V(0.088 * S * b.width * s, b.shoulder, 0)
            away = q - sh
            far = np.linalg.norm(away)
            if far > reach:
                q = sh + away * reach / far
            hands.append(q)
        if d["seat"] is None and not d["air"]:  # legs do not stretch: hips go down to a far foot
            for s, f in zip((-1, 1), feet):
                h = hip + V(0.115 * s * b.width, 0, 0)
                long = 0.995 * (b.thigh + b.shin)
                flat = min(np.hypot(f[0] - h[0], f[2] - (go if d["go"] else 0)), 0.98 * long)
                top = f[1] + 0.045 * S + np.sqrt(long**2 - flat**2)
                bob = min(bob, top - b.hip) if not straight else bob
            drop = b.hip + bob - hip[1]
            hands = [q + V(0, drop, 0) for q in hands]
        feet = [f + V(0, 0, before) for f in feet]
        level = None if d["level"] is None else d["level"]
        return dict(go=go, feet=feet, plant=[None if p is None else (j, p) for p in plant], hands=hands, bob=bob / b.size, level=b.hip + bob if level is None else level,
                    pitch=d["pitch"], spin=d["spin"], yaw=d["yaw"], lean=d["lean"], bank=d["bank"], turn=d["turn"], nod=d["nod"])

    q = solve(d, before, i)
    if last:
        p = solve(last[0], last[1], i - 1)
        still = [np.linalg.norm(x - y) < 1e-3 and u is not None and w is not None for x, y, u, w in zip(p["feet"], q["feet"], p["plant"], q["plant"])]
        plant = [u if s else None for s, u in zip(still, q["plant"])]
        lifted = [lerp(x, y, k) + V(0, 0 if s else 0.1 * sin(pi * k), 0) for x, y, s in zip(p["feet"], q["feet"], still)]
        q = {n: ([lerp(x, y, k) for x, y in zip(p[n], q[n])] if n == "hands" else None if n in ("feet", "plant") else lerp(p[n], q[n], k)) for n in q}
        q["feet"], q["plant"] = lifted, plant

    place = o + A @ V(0, rise, q["go"])
    world = lambda p: o + V(0, rise, 0) + A @ p
    hands = [world(p + V(0, 0, q["go"])) for p in q["hands"]]
    face = expression
    if face is None:
        face = MOVES[name].face
        face = FACES.get(face, face)
        if last:
            old = FACES.get(MOVES[last[2]].face, MOVES[last[2]].face)
            if isinstance(face, str) and isinstance(old, str) and old != face and "blink" not in (old, face):
                face = {old: 1 - k, face: k}
    whole = abs(q["pitch"]) > 1e-3 or abs(q["spin"]) > 1e-3 or abs(q["level"] - b.hip - q["bob"] * b.size) > 1e-3
    first, soles, marks, bodies = len(m.v), len(m.soles), len(m.contacts), len(m.bodies)
    plant = [None] * 2 if whole or rise else q["plant"]
    # The feet keep to the direction of the place while the body turns with yaw.
    feet = [(world(f), None if p is None else p[0] * 100000 + p[1], A) for f, p in zip(q["feet"], plant)]
    head, H = pose(m, t, spec, place, yaw + q["yaw"], turn=q["turn"] + turn, nod=q["nod"] + nod, lean=q["lean"], bank=q["bank"], bob=q["bob"], feet=feet, hands=hands, id=id, expression=face)
    hip = place + V(0, b.hip + q["bob"] * b.size, 0)
    if whole:
        R = A @ roll(q["spin"]) @ tilt(q["pitch"]) @ A.T
        new = place + V(0, q["level"], 0)
        _turned(m, first, hip, new, R)
        go = lambda p: (np.asarray(p) - hip) @ R.T + new
        head, H, hands = go(head), R @ H, [go(p) for p in hands]
        del m.contacts[marks:]
        m.soles[soles:] = [(go(x), go(y)) for x, y in m.soles[soles:]]
        n, h0, h1, mine = m.bodies[bodies]
        m.bodies[bodies] = (n, new, head, [(go(x), go(y)) for x, y in mine])
        hip = new
        turned = R @ A
    else:
        turned = A
    floor = o[1] + rise + max(0.0, rows[i][2].get("on", 0.0))
    if "swim" not in (name, last and last[2]):
        up = V(0, _off_ground(m, first, floor, whole), 0)
        if up[1]:  # somebody who lies down rests on the ground with the lowest part, often the head
            head, hip, hands = head + up, hip + up, [p + up for p in hands]
            m.soles[soles:] = [(x + up, y + up) for x, y in m.soles[soles:]]
            n, h0, h1, mine = m.bodies[bodies]
            m.bodies[bodies] = (n, h0 + up, h1 + up, [(x + up, y + up) for x, y in mine])
    out = SimpleNamespace(head=head, axes=H, a=hands[0], b=hands[1], hip=hip, place=place, yaw=yaw + q["yaw"], name=name, R=turned @ rot(q["yaw"]) @ roll(q["bank"]) @ tilt(q["lean"]))
    thing = MOVES[name].hold if hold is True else hold or None
    if thing and k > 0.4:
        first = len(m.v)
        _hold(m, out, thing, flip, sat((k - 0.4) / 0.4))
        if thing[0] != "fishing_rod":  # a long tool slides up in a small hand
            _off_ground(m, first, floor - (0.08 if thing[0] == "shovel" else 0), True)
    return out


def _off_ground(m, first, floor, move, slack=0.035):
    """What is drawn since `first` goes no deeper than the ground: all of it moves up, or only the cloth is laid flat."""
    if len(m.v) == first:
        return 0.0
    depth = floor - slack - min(v[:, 1].min() for v in m.v[first:])
    if depth <= 0:
        return 0.0
    for v in m.v[first:]:
        if move:
            v[:, 1] += depth
        else:
            np.maximum(v[:, 1], floor - slack, out=v[:, 1])
    return depth if move else 0.0


def _hold(m, body, thing, flip, size):
    from . import props

    own = MOVES[body.name].hold
    if len(thing) == 2:  # (name, options) in the same grip
        thing = (thing[0], own[1] if own else "b", thing[1], own[3] if own else (0, 0, 0))
    name, side, options, (pitch, yaw, tip) = thing
    options = dict(options)
    s = options.pop("s", 1.0) * max(size, 0.01)
    if s < 0.001:
        return
    if side == "ab":
        o = (body.a + body.b) / 2
    else:
        o = body.a if (side == "a") != flip else body.b
    # Upright things keep their own angle to the ground, only yaw comes from the body.
    face = rot(np.arctan2(body.R[0, 2], body.R[2, 2])) if abs(body.R[1, 1]) > 0.5 else body.R
    R = face @ rot(yaw) @ tilt(pitch) @ roll(tip)
    if side == "ab" and name == "crate":
        o = o - V(0, 0.2, 0)
    o = o + face @ V(0, 0, 0.05)
    getattr(props, name)(m, o, s=s, R=R, **options)


def arms(name, t, spec, o, yaw=0.0, **options):
    """Only the hands of a move, for walk(), Route.walk() or sit(): hands=arms("carry", t, hero, o, yaw)."""
    b, d = measure(spec), _read(name, t, options)
    heights = [0, b.hip, b.hip + b.shoulder, b.hip + b.head, b.hip + b.head + 0.5 * b.skull]
    return [np.asarray(o) + rot(yaw) @ V(d[k][0] * b.size, float(np.interp(d[k][1], [0, 1.391, 2.02, 2.689, 3.19], heights)), d[k][2] * b.size) for k in "ab"]
