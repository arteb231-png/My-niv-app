"""Перевірки, яких немає в рушії: чи герой у кадрі, чи Гамлет дивиться в об'єктив. ../../film-py check.py"""
import sys
sys.path[:0] = [".", "/root/animation-engine"]
import numpy as np
import scene as film
from engine.camera import project
from engine.characters import measure
from engine.core import V, up
from theatre import D

path = film.scene.shots[0].spline
b = lambda t: film.boy_point(t) + up * 3.1
SHA = lambda t: V(-0.5, D + 2.75, -13.4)
page = lambda x, z: (lambda t: film.PAGE - V(x, 0, 0) + V(0, 0, z))
WHO = [(0, 2.6, "Гамлет", lambda t: film.H0 + up * 3.2), (3.1, 4.95, "хлопець", b), (5.75, 7.5, "Гамлет", lambda t: film.H0 + up * 3.2), (10.7, 13.1, "хлопець", b),
       (13.9, 14.55, "мама", lambda t: film.G0 + up * 3), (15.0, 15.5, "дядько", lambda t: film.K0 + up * 3), (15.75, 16.05, "Гамлет", lambda t: film.H0 + up * 3.2),
       (16.5, 19.8, "Офелія", lambda t: film.O0 + up * 3.1), (23.5, 32.4, "хлопець", b), (33.2, 41.8, "Гамлет", lambda t: film.track(t, [(39.4, film.H1), (40.9, film.H2)]) + up * 3.1),
       (46.7, 48.1, "рядок «весілля»", page(-0.1, 0.2)), (49.2, 51.15, "Шекспір", SHA), (51.62, 52.45, "хлопець", b), (53.05, 53.8, "Шекспір", SHA), (54.35, 54.9, "викреслене", page(-0.1, 0.2)),
       (55.5, 58.5, "хлопець", b), (59.0, 59.7, "Шекспір", SHA), (60.4, 61.3, "підпис", page(0.3, -0.45)), (62, 65.2, "ремарка", page(0, -0.2)), (65.95, 66.45, "хлопець", b),
       (66.9, 67.4, "ведмідь", lambda t: V(1.0, D + 4.6, -14.6)), (67.7, 70.7, "хлопець", b), (72.5, 78.5, "Шекспір", SHA)]
bad = 0
for a, z, name, fn in WHO:
    miss = []
    for t in np.arange(a, z, 1 / 30):
        x = fn(t)
        k = project(path(t))[3]
        q = np.r_[x, 1] @ k.T if False else k @ np.r_[x, 1]
        u, v = (q[0] / q[3], q[1] / q[3]) if q[3] > 0 else (9, 9)
        if abs(u) > 0.72 or not -0.75 < v < 0.95:
            miss.append((round(float(t), 2), round(float(u), 2), round(float(v), 2)))
    bad += bool(miss)
    print("OK  " if not miss else "FAIL", f"{a:5.1f}-{z:5.1f} {name}", f"{len(miss)} кадрів: {miss[:2]} … {miss[-1]}" if miss else "")
print("поза кадром:", bad)
