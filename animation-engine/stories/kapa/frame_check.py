"""Where Kapa sits in the frame, how far she is, and how the lens behaves at every hidden cut. No rendering."""
import runpy, sys
from pathlib import Path
import numpy as np
here = Path(__file__).resolve().parent; sys.path[:0] = [str(here.parents[1]), str(here)]
from engine.camera import project
g = runpy.run_path(str(here / "scene.py")); D, shots, CUTS, Q, O = (g[k] for k in ("D", "shots", "CUTS", "Q", "O"))
def look(t, k=None):
    k = g["seg_of"](t) if k is None else k
    eye, _, lens, vp, _ = project(shots[k].spline(t)); q = vp @ np.r_[D(t, k), 1]
    return (.5 + .5 * q[0] / q[3], .5 - .5 * q[1] / q[3], np.linalg.norm(eye - D(t, k))) if q[3] > 0 else (9, 9, 9)
skip = ((0, 3.75), (9.46, 9.6), (10.8, 13.5), (35.2, 35.45), (43.1, 43.6), (49.5, 52))
bad = []
for t in np.arange(0, 51.8, .1):
    if any(a <= t <= b for a, b in skip): continue
    x, y, d = look(t)
    if not (.17 < x < .83 and .16 < y < .64): bad.append(f"{t:.1f}:({x:.2f},{y:.2f},{d:.1f})")
print("off frame or under the caption:", len(bad)); print(*bad)
for i, c in enumerate(CUTS):
    a, b = look(c, i), look(c, i + 1); s = (Q if i in (0,) else 1, Q if i == 4 else 1)
    print(f"cut {c}: before x{a[0]:.3f} y{a[1]:.3f} dist {a[2] / s[0]:.2f} | after x{b[0]:.3f} y{b[1]:.3f} dist {b[2] / s[1]:.2f} | eye {np.round(shots[i].spline(c)[:3] - O[i], 2)}")
for t in (9.4, 9.45, 9.5, 9.54, 9.57): print(t, np.round(shots[0].spline(t)[:6], 2))
a, b = shots[0].spline(0), shots[5].spline(51.8); print("loop seam", np.round(b - a, 3))
