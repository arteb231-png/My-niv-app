"""Four posters for the story «Мій дім»: one for each part and one for the whole film. Every poster is one shot of ten seconds; only one frame of it is used.

The street, the cast and the tools come from stories/treiler, treiler2 and treiler3.
"""

import importlib.util
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
if "treiler_three" not in sys.modules:
    spec = importlib.util.spec_from_file_location("treiler_three", HERE.parent / "treiler3" / "scene.py")
    sys.modules["treiler_three"] = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(sys.modules["treiler_three"])
three = sys.modules["treiler_three"]

from engine.camera import Shot  # noqa: E402
from engine.core import V, roll, rot, tilt, up  # noqa: E402
from engine.effects import EFFECTS  # noqa: E402
from engine.kit import SHINY, Kit  # noqa: E402
from engine.scene import Scene  # noqa: E402

Actor, play, put, stamp = three.Actor, three.play, three.put, three.stamp
hero, mama, tato, valer, wifey, cop, boy, girl, lad, sis = three.hero, three.mama, three.tato, three.valer, three.wifey, three.cop, three.boy, three.girl, three.lad, three.sis
W, E_ = three.W, pi / 2
LOOK = 2.0  # the moment of every poster, in seconds after the start of its shot


def person(m, t, who, x, z, yaw, face, left=None, right=None, **kw):
    return Actor(who, (x, z), yaw).draw(m, t, face, left, right, power=0.0, **kw)


def trailer_gift(m, t):
    """Part 1: the parents are delighted with the trailer, the son is not."""
    put(m, stamp("trailer"), three.TRAILER + V(0.1, 0, -0.4), s=1.2)
    put(m, stamp("bow"), three.TRAILER + V(0.1, 4.35, 0.9), s=1.35)
    x = -14.5
    r = play(m, t, hero, [(0, "gasp")], V(x, 0, 4.7), 0.0, "shock", power=0.0)
    EFFECTS["sweat"].draw(m, r.head + up * 0.15, 0.45)
    person(m, t, mama, x - 1.3, 3.7, 0.3, "joy", (V(x - 2.0, 2.75, 3.9), 1), (V(x - 0.62, 1.75, 4.55), 1), bank=-0.06, turn=0.1)
    _, _, h = person(m, t, tato, x + 1.32, 3.7, -0.3, "joy", (V(x + 0.7, 1.3, 4.75), 1), (V(x + 1.5, 1.35, 4.6), 1), bank=0.06, turn=-0.1)
    put(m, stamp("key"), (h[0] + h[1]) / 2 + V(-0.05, 0.12, 0.2), R=roll(E_ + 0.2), s=2.6)


def new_locks(m, t):
    """Part 2: locks on my own door, my brother in my window."""
    put(m, stamp("door_leaf"), V(-1.27, 0.02, W - 0.02))
    k = Kit(m, V(0, 0, 0))
    for y in (1.35, 2.85):
        k.box(0, y, W + 0.16, 2.6, 0.26, 0.12, three.IRON)
    put(m, stamp("padlock"), V(0.1, 2.15, W + 0.75), R=roll(-0.1), s=2.3)
    x = -1.45
    r, _, h = person(m, t, hero, x, 1.9, 0.1, "shock", (V(x - 0.62, 2.95, 2.1), 1), (V(x + 0.78, 1.5, 2.75), 1), turn=0.12, bank=-0.05)
    put(m, stamp("key"), h[1] + V(0, 0.05, 0.12), R=roll(E_ + 0.5), s=1.5)
    EFFECTS["sweat"].draw(m, r + up * 0.15, 0.45)
    play(m, t, valer, [(0, "big_wave")], V(-3.42, 0.15, W - 0.5), 0.3, "laugh", power=0.0)


def false_name(m, t):
    """Part 3: they sign for me with a pen as long as a log."""
    x = 8.2
    put(m, stamp("gate"), three.GATE)
    k = Kit(m, V(0, 0, 0))
    ink = lambda u: V(x + 0.55 + 2.3 * (u - 0.5) + 0.36 * sin(20 * u), 3.75 + 0.6 * cos(20 * u) * (1 - 0.35 * u), W + 0.08)
    k.path([ink(u) for u in np.linspace(0, 1, 150)], 0.1, "#2348b8", SHINY, n=9)
    # The pen stands like a mast: the nib on the last loop, the end by his feet.
    tip, tail = ink(1.0) + V(0, 0, 0.05), V(x + 1.72, 0.35, 1.0)
    d = (tail - tip) / np.linalg.norm(tail - tip)
    side = np.cross(up, d)
    side /= np.linalg.norm(side)
    put(m, stamp("bigpen"), tip, R=np.column_stack((side, np.cross(d, side), d)) @ roll(-E_), s=0.86)
    on = lambda y: tip + d * (tip[1] - y) / -d[1] + V(-0.2, 0, 0.42)
    person(m, t, valer, x + 0.85, 0.5, 0.0, "smug", (on(1.35), 1), (on(2.0), 1), turn=-0.15, bank=0.06)
    play(m, t, hero, [(0, "accuse")], V(x - 0.85, 0, 2.1), 0.05, "rage", power=0.0, turn=-0.05)


def my_house(m, t):
    """The whole film: everybody pulls at my house."""
    x = 0.0
    put(m, stamp("door_leaf"), V(-1.27, 0.02, W - 0.02))
    house = V(x, 0.95, 3.3)
    put(m, stamp("cottage"), house, s=1.12)
    play_at = lambda dx, y, dz: house + V(dx, y, dz)
    person(m, t, hero, x, 2.3, 0.0, "rage", (play_at(-0.5, 0.62, 0.3), 1), (play_at(0.5, 0.62, 0.3), 1), nod=-0.05)
    person(m, t, tato, x - 1.32, 2.0, 0.6, "rage", (play_at(-0.72, 0.3, -0.2), 1), (play_at(-0.62, 0.15, 0.4), 1), bank=0.08, turn=-0.3)
    person(m, t, mama, x + 1.32, 2.0, -0.6, "angry", (play_at(0.62, 0.15, 0.4), 1), (play_at(0.72, 0.3, -0.2), 1), bank=-0.08, turn=0.3)
    person(m, t, valer, x - 0.95, 0.6, 0.2, "smug", (V(x - 1.75, 4.0, 1.1), 1), None, turn=0.1, bob=1.05)
    person(m, t, wifey, x + 0.95, 0.6, -0.2, "joy", None, (V(x + 1.75, 4.0, 1.1), 1), turn=-0.1, bob=1.05)


POSTERS = (trailer_gift, new_locks, false_name, my_house)


def animate(m, t):
    n = int(np.clip(t // 10, 0, len(POSTERS) - 1))
    POSTERS[n](m, t - 10 * n)


def view(n, eye, aim, fov):
    return Shot(f"poster{n + 1}", 10.0 * n, [(10.0 * n - 1, eye, aim, fov), (10.0 * n + 11, eye, aim, fov)], light="day", shadow=((aim[0], 0, 0), 30))


shots = [
    view(0, (-14.5, 2.9, 11.6), (-14.5, 2.95, 4.0), 47),
    view(1, (-1.5, 2.7, 8.6), (-1.5, 2.75, 1.0), 48),
    view(2, (8.35, 2.7, 8.8), (8.35, 2.8, 1.0), 48),
    view(3, (0, 2.8, 9.8), (0, 2.85, 2.0), 47),
]
scene = Scene(length=40, shots=shots, world=three.world, animate=animate, cast=three.CAST, music=0, cues=())
