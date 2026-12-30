"""Шукає стрибки пози між сусідніми кадрами. seams.py i n"""
import runpy, sys
import numpy as np
sys.path.insert(0, "/root/animation-engine")
g = runpy.run_path("scene.py")
S = g["pose"].__globals__
from engine.camera import project
rec = {}
def draw(m, t, spec, o, yaw=0, **kw):
    w = g["_whole"](spec, o, yaw, kw)
    rec[kw.get("id") or spec.name] = (w["o"], w["yaw"], np.array([f[0] for f in w["feet"]]), np.array(w["hands"]), np.array([kw.get(k, 0) for k in ("turn", "nod", "lean", "bob")]))
    m.contacts.append
    return g["V"](0, 2.5, 0), g["eye3"]
S["_draw"] = draw
sc = g["scene"]
i, n = map(int, sys.argv[1:3])
N = len(sc.frames()); last = {}; lastshot = None
for f in range(max(0, N * i // n - 1), N * (i + 1) // n):
    rec.clear(); shot = sc.shot(f)
    sc.geometry(f / 30, np.array([0, 2., 8]), shot)
    if shot is lastshot:
        for k, v in rec.items():
            if k in last:
                a = last[k]; dy = abs((v[1] - a[1] + np.pi) % (2 * np.pi) - np.pi)
                d = [np.linalg.norm(v[0] - a[0]), dy, np.linalg.norm(v[2] - a[2], axis=1).max(), np.linalg.norm(v[3] - a[3], axis=1).max(), np.abs(v[4] - a[4]).max()]
                if d[0] > .15 or d[1] > .3 or d[2] > .42 or d[3] > .5 or d[4] > .3:
                    print(k, f, f"{f/30:.2f}", [round(float(x), 2) for x in d], flush=True)
    last = dict(rec); lastshot = shot
