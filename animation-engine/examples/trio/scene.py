"""Three survivors: turnaround, emotions, then a walk through the forest."""

import runpy
from math import sin
from pathlib import Path

from engine.animation import gesture, mood, walk
from engine.camera import Shot
from engine.characters import measure, pose
from engine.characters.presets import lev, myron, zoriana
from engine.core import V, rot
from engine.scene import Scene

world = runpy.run_path(str(Path(__file__).parents[1] / "quick-test" / "scene.py"))["world"]
TRIO = (zoriana, myron, lev)
MOODS = {"zoriana": ("happy", "surprised"), "myron": ("smug", "laugh"), "lev": ("determined", "scared")}


def still(name, start, end, eye, at, fov):
    return Shot(name, start, [(start, eye, at, fov), (end, eye, at, fov)], light="noon", shadow=((0, 0, 1), 12), sd=0.2)


shots = [
    still("turn", 0, 3, (0, 2.3, 11.5), (0, 1.75, 1), 40),
    # Keys run past both ends, so the camera keeps an even speed inside the shot.
    Shot("walk", 3, [(k, (1.0 + 1.33 * (k - 3) + 0.2 * sin(0.9 * k), 2.2, 13), (-1.0 + 1.3 * (k - 3), 1.75, 1.2), 40) for k in range(1, 9)],
         light="noon", shadow=((0, 0, 1), 12), sd=0.3),
]


def animate(m, t):
    for i, who in enumerate(TRIO):
        a, b = MOODS[who.name]
        if m.shot == "turn":
            face = mood(t, [(0, "neutral"), (0.4, a), (2.3, b)], blinks=(0.25 + 0.1 * i,))
            turn = max(0, min(1, (t - 0.8) / 1.4))
            yaw, o = 6.2832 * turn * turn * (3 - 2 * turn), V(1.45 * (i - 1), 0, 1)
            # A turntable: while it spins, the feet are not planted.
            k = 0.194 * measure(who).size
            feet = [(o + rot(yaw) @ V(k * d, 0, 0.056 * d), None if 0 < turn < 1 else int(turn)) for d in (-1, 1)]
            pose(m, t, who, o, yaw=yaw, feet=feet, expression=face)
        else:
            u = t - 3
            walk(m, u + 0.23 * i, who, V(-2.8 + 1.3 * i, 0, 1.0 - 0.35 * i), 1.35, stride=0.62, cadence=2.2,
                 turn=-0.65, nod=0.04 * sin(6 * u + i), wave=gesture(u, 1.4, 2.7) if i == 0 else 0,
                 expression=mood(u, [(0, "neutral"), (1.2 + 0.2 * i, a)], blinks=(0.6 + 0.15 * i,)))
    m.air.snow(m.eye, t)


scene = Scene(length=6, shots=shots, world=world, cast=TRIO, animate=animate)
