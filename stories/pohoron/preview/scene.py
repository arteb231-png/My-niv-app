"""Проба: усі персонажі та два ключові кадри (зірка на снігу і фінал)."""
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine.camera import Shot
from engine.characters import load, measure, pose
from engine.core import V, roll, rot, up
from engine.environments import bank, house, lantern, pine, terrain, tower
from engine.scene import Scene

CAST = Path(__file__).parent.parent / "cast"
names = ["severyn", "chuzhyi", "pelaheia", "orest", "yukhym"]
who = {n: load(CAST / f"{n}.json") for n in names}
C = V(0, 0, -0.6)  # труна: вздовж Z, ногами до глядача


def world(m):
    a = np.linspace(-60, 60, 110)
    terrain(m, a, a, lambda x, z: np.maximum(-z - 14, 0) * 0.1)
    tower(m, V(-6.5, 12.6, -13))
    house(m, V(8.5, 0, -12), w=7, h=6, c=0.4)
    rng = np.random.default_rng(8)
    for i in range(34):
        pine(m, V(rng.uniform(-28, 28), -0.1, rng.uniform(-34, -19)), rng.uniform(6, 13), i)
    for x in (-2.7, 2.7):
        m.rod(V(x, 0, -2.4), V(x, 3.0, -2.4), 0.06, 35)
        lantern(m, V(x, 3.3, -2.4))
        bank(m, V(x, 0, -2.4), (0.7, 0.25, 0.6))


def coffin(m):
    def box(x, y, z, size, k=31, v=0.2, R=np.eye(3)):
        m.box(C + V(x, y, z), size, k, v, R)

    for z in (-0.8, 0.8):
        box(0, 0.24, z, (1.0, 0.48, 0.16))
    box(0, 0.52, 0, (0.98, 0.08, 2.4))
    for d in (-1, 1):
        box(0.5 * d, 0.78, 0, (0.09, 0.56, 2.4), v=0.7)
        box(0.5 * d, 1.08, 0, (0.13, 0.06, 2.46), 48)
        box(0, 0.78, 1.2 * d, (1.08, 0.56, 0.09), v=0.7)
        box(0, 1.08, 1.2 * d, (1.16, 0.06, 0.13), 48)
    box(0.78, 0.6, -0.1, (0.09, 1.15, 2.4), v=0.7, R=roll(0.28))  # кришка, сперта збоку


def star(m, o, r=0.17, yaw=0.0):
    """П'ятикутна зірка, втиснута в сніг."""
    for i in range(5):
        a = yaw + i * 2 * pi / 5
        b = yaw + (i + 2) * 2 * pi / 5
        m.rod(o + V(r * sin(a), 0.012, r * cos(a)), o + V(r * sin(b), 0.012, r * cos(b)), 0.018, 35, 0, 6)


def still(name, i, eye, aim, fov, light="night"):
    return Shot(name, i, [(i, eye, aim, fov), (i + 1, eye, aim, fov)], light=light, shadow=((0, 0, 0), 11), sd=0.2)


shots = [
    still("cast-1", 0, (0, 2.0, 12.4), (0, 1.6, 5), 46, "dusk"),
    still("cast-2", 1, (0, 2.0, 14.6), (0, 1.6, 5), 46, "dusk"),
    still("star", 2, (0.9, 3.7, 8.4), (0.0, 1.35, 2.7), 46),
    still("final", 3, (0.25, 2.7, 6.9), (0.0, 1.45, 0), 50),
]


def animate(m, t):
    i = min(int(t), 3)
    if i == 0:
        for x, n, f in [(-0.85, "severyn", "smile"), (0.85, "chuzhyi", "surprised")]:
            pose(m, t, who[n], V(x, 0, 5), yaw=-0.3 * np.sign(x), expression=f, id=n)
        return
    if i == 1:
        for x, n, f in [(-1.5, "pelaheia", "sad"), (0, "orest", "smug"), (1.5, "yukhym", "neutral")]:
            pose(m, t, who[n], V(x, 0, 5), yaw=-0.15 * x, expression=f, id=n)
        return
    coffin(m)
    m.air.snow(m.eye, t)
    if i == 2:
        pose(m, t, who["chuzhyi"], V(-0.2, 0, 2.5), yaw=0.25, nod=0.38, expression="shock", id="chuzhyi")
        for j in range(3):
            for d in (-1, 1):
                star(m, V(-0.05 + 0.24 * d + 0.1 * j, 0, 3.35 + 0.62 * j + 0.3 * (d > 0)), 0.15, 0.2)
        return
    # Фінал: Северин сидить у труні й показує на чужинця
    s = who["severyn"]
    hip = measure(s).hip
    o = C + V(0, 0.68 - hip, -0.55)
    feet = [(C + V(0.2 * d, 0.6, 0.45), None) for d in (-1, 1)]
    head = C + V(0, 0.68 + 0.75, -0.5)
    pose(m, t, s, o, feet=feet, turn=-0.3, expression="angry", id="severyn", hands=[head + V(-0.6, 0.0, 0.55), C + V(0.42, 1.12, -0.1)])
    pose(m, t, who["chuzhyi"], V(-1.25, 0, 0.75), yaw=0.35, turn=0.1, expression="fear", id="chuzhyi",
         hands=[V(-1.85, 1.75, 1.25), V(-0.72, 1.6, 1.3)])
    pose(m, t, who["pelaheia"], V(1.45, 0, 0.1), yaw=-0.4, expression="shock", id="pelaheia")
    pose(m, t, who["orest"], V(0.95, 0, -2.3), yaw=-0.2, expression="scared", id="orest")
    pose(m, t, who["yukhym"], V(-0.95, 0, -2.5), yaw=0.3, expression="surprised", id="yukhym")


scene = Scene(length=4, shots=shots, world=world, cast=tuple(who.values()), animate=animate, max_cuts=4)
