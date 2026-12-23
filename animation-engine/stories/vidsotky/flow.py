"""How the lens moves: jerks, spins and moments when it stands still. Geometry only, no rendering."""
import runpy, sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
here = Path(__file__).resolve().parent; sys.path[:0] = [str(here.parents[1]), str(here)]
from engine.camera import metrics, project
s = runpy.run_path(str(here / "scene.py"))["scene"]
G = np.array([(x, y) for x in (-.6, 0, .6) for y in (-.7, 0, .7)])
def slide(sh, t):
    """How many pixels of a 1080 frame things at the focus distance move in one frame."""
    a, b = project(sh.spline(t)), project(sh.spline(t + 1 / 30))
    eye, B, lens, _, focus = a
    P = eye + focus * (G * [lens * 9 / 16, lens] @ B[:, :2].T - B[:, 2])
    q = np.c_[P, np.ones(9)] @ b[3].T
    return float(np.median(np.linalg.norm((q[:, :2] / q[:, 3:] - G) * [540, 960], axis=1)))
for sh in s.shots:
    fr = np.array(s.frames(sh.name)); t = fr / 30
    c = metrics(sh, t); d = np.array([slide(sh, x) for x in t[:-1]])
    R = Rotation.from_matrix(np.stack([project(a)[1] for a in sh.spline(t)])); w = np.rad2deg((R[1:] * R[:-1].inv()).magnitude())
    still, i = [], 0
    while i < len(d):
        j = i
        while j < len(d) and d[j] < .8: j += 1
        if j - i >= 9: still.append(f"{t[i]:.2f}-{t[j-1]:.2f}")
        i = max(j, i + 1)
    turns = [f"{t[i]:.2f}:{w[i]:.0f}°" for i in range(1, len(w) - 1) if w[i] > 9 and w[i] >= max(w[i-1], w[i+1])]
    bumps = [f"{t[i]:.2f}" for i in range(2, len(w) - 2) if w[i] > 1.2 and w[i] > 2.2 * max(w[i-1], w[i+1])]
    print(f"{sh.name:<6} {t[0]:5.2f}-{t[-1]:5.2f}  jerk peak {c['isolated_jerk_pct']:.1f}%  spin max {w.max() if len(w) else 0:.1f}°/f  slide median {np.median(d):.1f} px/f  stands still: {still or '-'}  spins: {turns or '-'}  bumps: {bumps or '-'}")
a, b = s.shots[-1].spline(s.length), s.shots[0].spline(0)
print("loop seam", np.round(a - b, 3))
