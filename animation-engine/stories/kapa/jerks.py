"""Times where the lens turns too fast or its jerk spikes for a single frame."""
import runpy
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from engine.camera import project
s = runpy.run_path(str(Path(__file__).parent / "scene.py"))["scene"]
for sh in s.shots:
    t = np.array(s.frames(sh.name)) / 30
    R = Rotation.from_matrix(np.stack([project(a)[1] for a in sh.spline(t)])); st = np.rad2deg((R[1:] * R[:-1].inv()).magnitude())
    j = np.linalg.norm(sh.spline(t, 3)[:, :3], axis=1); iso = 100 * (j[1:-1] - np.maximum(j[2:], j[:-2])) / j.max()
    iso_r = st[1:-1] - np.maximum(st[2:], st[:-2])
    print(f"{sh.name:<9} fast:", *[f"{t[i]:.2f}={st[i]:.1f}" for i in np.where(st > 7.5)[0]], "| jerk:", *[f"{t[i + 1]:.2f}={iso[i]:.1f}%" for i in np.where(iso > 4)[0]], "| rot spikes:", *[f"{t[i + 1]:.2f}={iso_r[i]:.2f}" for i in np.where(iso_r > .1)[0]])
