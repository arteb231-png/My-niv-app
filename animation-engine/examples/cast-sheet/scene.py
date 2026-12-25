"""Character sheet: the whole cast from the front, side and back, then every emotion."""

import numpy as np

from engine.camera import Shot
from engine.characters import pose
from engine.characters.presets import EMOTIONS, cast, hero
from engine.core import V
from engine.environments import terrain
from engine.scene import Scene

MOODS = [e for e in EMOTIONS if e != "blink"]
PAIRS = [cast[i : i + 2] for i in range(0, len(cast), 2)]
FACES = [MOODS[i : i + 4] for i in range(0, len(MOODS), 4)]


def world(m):
    terrain(m, np.linspace(-40, 40, 40), np.linspace(-40, 30, 40), lambda x, z: 0 * x)


def still(name, start, eye, at, fov):
    return Shot(name, start, [(start, eye, at, fov), (start + 1, eye, at, fov)], light="dawn", shadow=((0, 0, 0), 9), sd=0.2)


shots = [still(f"cast-{i + 1}", i, (0, 2.3, 8.6), (0, 1.75, 0), 38) for i in range(len(PAIRS))]
shots += [still(f"faces-{i + 1}", len(PAIRS) + i, (0, 3.6, 7.2), (0, 3.45, 0), 42) for i in range(len(FACES))]


def animate(m, t):
    i = min(int(t), len(shots) - 1)
    if i < len(PAIRS):
        for d, who in zip((-1, 1), PAIRS[i]):
            pose(m, t, who, V(0.8 * d, 0, 0), yaw=(t - i) * 6.2832 + 0.25)
    else:
        for j, mood in enumerate(FACES[i - len(PAIRS)]):
            pose(m, t, hero, V(1.5 * (j % 2) - 0.75, 1.9 * (j < 2), -0.6 * (j < 2)), yaw=0.2, id=mood, expression=mood)


scene = Scene(length=len(shots), shots=shots, world=world, cast=cast, animate=animate, max_cuts=len(shots) - 1)
