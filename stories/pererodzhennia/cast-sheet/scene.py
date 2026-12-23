"""Усі персонажі мультфільму в одному ряду: спереду та впівоберта."""
from pathlib import Path

import numpy as np

from engine.camera import Shot
from engine.characters import load, pose
from engine.core import V
from engine.environments import terrain
from engine.scene import Scene

CAST = Path(__file__).parent.parent / "cast"
names = ["ostap", "ulianka", "zlatan", "kurier", "motria", "bohdan", "solomia"]
who = {n: load(CAST / f"{n}.json") for n in names}
ROWS = [("ostap", "ulianka"), ("zlatan", "kurier"), ("motria",), ("bohdan", "solomia")]
FACE = dict(ostap="smile", ulianka="happy", zlatan="smug", kurier="surprised", motria="laugh", bohdan="happy", solomia="happy")


def world(m):
    terrain(m, np.linspace(-40, 40, 40), np.linspace(-40, 30, 40), lambda x, z: 0 * x)


def still(i):
    eye, aim = (0, 2.0, 7.4), (0, 1.55, 0)
    return Shot(f"cast-{i}", i, [(i, eye, aim, 46), (i + 1, eye, aim, 46)], light="dawn", shadow=((0, 0, 0), 9), sd=0.2)


def animate(m, t):
    row = ROWS[min(int(t), len(ROWS) - 1)]
    for j, n in enumerate(row):
        x = 0 if len(row) == 1 else 1.7 * j - 0.85
        pose(m, t, who[n], V(x, 0, 0), yaw=0.3 - 0.6 * j, expression=FACE[n], id=n)


scene = Scene(length=len(ROWS), shots=[still(i) for i in range(len(ROWS))], world=world, cast=tuple(who.values()),
              animate=animate, max_cuts=len(ROWS))
