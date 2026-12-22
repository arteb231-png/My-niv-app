"""Measures the success test in brief.md. Run from the engine folder: python <this file>"""
import runpy, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path.cwd()))
from engine.core import Mesh, V
from engine.effects import Air

s = runpy.run_path(str(Path(__file__).with_name("scene.py")))
def world_only(t):
    m = Mesh(); m.air = Air(); m.eye = V(-7, 2, 7); m.shot = "rescue"; m.uniforms = {}
    tau = s["world_time"](t)
    s["snowfall"](m, tau); s["lump"](m, tau); s["passers"](m, tau)
    return m.pack()[0][:, :3], m.air.pack()[:, :3]
T = np.arange(68.2, s["BACK"] - 0.01, 0.1)
ref = world_only(T[0])
drift = max(max(abs(a - b).max() for a, b in zip(world_only(t), ref)) for t in T)
fall, clock = s["fall"], s["world_time"]
moving = np.linalg.norm(fall(clock(71.2)) - fall(clock(70.7)))
print(f"world drift while stopped {drift:.6f} units ({'PASS' if drift < 1e-3 else 'FAIL'}); lump moves {moving:.2f} right after")

gaps = []
for t in np.arange(67.4, 71.6, 1 / 30):
    tau = clock(t)
    a = Mesh(); a.air = Air(); s["babusia"](a, t, tau)
    b = Mesh(); b.air = Air()
    crumbs = s["CRUMBS"][:]; s["CRUMBS"].clear(); s["lump"](b, tau); s["CRUMBS"].extend(crumbs)
    p, q = a.pack()[0][::7, :3], b.pack()[0][::11, :3]
    gaps.append((float(np.sqrt(((p[:, None] - q[None]) ** 2).sum(2).min())), t))
ok, at = min(gaps)
print(f"closest lump to granny {ok:.2f} units at {at:.2f}s ({'PASS' if ok > 0.15 else 'FAIL'})")
print(f"lump lands at {s['BACK'] + s['HIT'] - s['HELD']:.2f}s, time restarts at {s['BACK']}s")
