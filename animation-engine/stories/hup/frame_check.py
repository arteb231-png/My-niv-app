"""Who is in the picture: screen position (-1..1) of Motria's head and of the one she talks to. No rendering."""
import runpy, sys
from pathlib import Path
import numpy as np
here = Path(__file__).resolve().parent; sys.path[:0] = [str(here.parents[1]), str(here)]
from engine.camera import project
g = runpy.run_path(str(here / "scene.py")); c = g["scene"].shots[0]; V = np.array
other = [(7.6, 14, lambda t: g["door"](1, .6, 3.4, .4)), (15.2, 21, lambda t: g["door"](2, .55, 3.3, .3)), (22.4, 27, lambda t: g["door"](3, .5, 3.6, .8)), (29.8, 34, lambda t: g["pol"](455, 12, 29.4)), (36.2, 46.9, lambda t: g["on_moon"](0, 0, 4))]
bad = 0
for t in np.arange(0, 57.0, float(sys.argv[1]) if len(sys.argv) > 1 else .8):
    vp = project(c.spline(t))[3]
    px = lambda p: (lambda q: (q[0] / q[3], q[1] / q[3]) if q[3] > .1 else (9, 9))(vp @ np.r_[p, 1])
    a = px(g["her_place"](t) + V([0, (1.9 if t > 3.7 and t < 47 else .9), 0]))
    b = [px(f(t)) for x, y, f in other if x <= t <= y]
    off = abs(a[0]) > .9 or abs(a[1]) > .9
    bad += off and t < 51
    print(f"{t:5.1f} her {a[0]:+.2f} {a[1]:+.2f}" + "".join(f"   other {x:+.2f} {y:+.2f}" for x, y in b) + ("   <-- off" if off else ""))
print("off screen:", bad)
