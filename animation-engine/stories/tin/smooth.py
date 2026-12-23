"""Where the lens jerks or spins too fast, and whether the last picture meets the first. No rendering."""
import runpy, sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
here = Path(__file__).resolve().parent; sys.path[:0] = [str(here.parents[1]), str(here)]
from engine.camera import metrics, project
s = runpy.run_path(str(here / "scene.py"))["scene"]; c = s.shots[0]; t = np.array(s.frames()) / 30
print({k: round(float(v), 3) for k, v in metrics(c, t).items()}, "mean speed", round(np.linalg.norm(np.diff(c.spline(t)[:, :3], axis=0), axis=1).sum() / s.length, 2))
R = Rotation.from_matrix(np.stack([project(a)[1] for a in c.spline(t)])); d = np.rad2deg((R[1:] * R[:-1].inv()).magnitude())
print("fast turns:", *[f"{t[i]:.2f}:{d[i]:.1f}" for i in range(1, len(d) - 1) if d[i] > 9 and d[i] >= max(d[i - 1], d[i + 1])])
j = np.linalg.norm(c.spline(t, 3)[:, :3], axis=1); e = j[1:-1] - np.maximum(j[2:], j[:-2]); k = np.argsort(-e)[:4]
print("jerk peaks:", *[f"{t[i + 1]:.2f}:{100 * e[i] / j.max():.1f}%" for i in k])
print("loop seam", np.round(c.spline(s.length) - c.spline(0), 3))
