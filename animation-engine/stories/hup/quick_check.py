"""Camera smoothness and planted-foot slip for every shot, geometry only (no rendering)."""
import runpy, sys
from pathlib import Path
import numpy as np
here = Path(__file__).resolve().parent; sys.path.insert(0, str(here.parents[1]))
from engine.camera import metrics, project
s = runpy.run_path(str(here / "scene.py"))["scene"]
bad = 0
k, n = map(int, sys.argv[1:3]) if len(sys.argv) > 2 else (0, 1)
for sh in s.shots[k::n]:
    fr = np.array(s.frames(sh.name)); c = metrics(sh, fr / 30)
    plants, slip, who = {}, 0.0, ""
    for f in np.r_[fr[0] - .12, fr[::3], fr[-1] + .12]:
        t = f / 30; vp = project(sh.spline(t))[3]
        m = s.geometry(t, sh.spline(t)[:3], sh)
        px = lambda p: (lambda q: q[:2] / q[3] * (540, 960) if q[3] > .3 else None)(vp @ np.r_[p, 1])
        for a, side, plant, heel, toe in m.contacts:
            k = (a, side, plant); first = plants.setdefault(k, np.float32([heel, toe]))
            for p, q in zip(first, (heel, toe)):
                u, v = px(p), px(q)
                if u is not None and v is not None and np.all(abs(v) < (540, 960)) and np.linalg.norm(u - v) > slip:
                    slip, who = np.linalg.norm(u - v), f"{a} {t:.2f}"
    ok = (c["isolated_jerk_pct"] < 5 or c["jerk"] < 1) and c["isolated_rotation_deg"] < .1 and slip < 2
    bad += not ok
    print(f"{'PASS' if ok else 'FAIL'} {sh.name:<9} rot {c['rotation_step_degrees']:.2f} deg/f  jerk {c['jerk']:.2f} ({c['isolated_jerk_pct']:.1f}%)  slip {slip:.2f}px {who}")
print("failures:", bad)
