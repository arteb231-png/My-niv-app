"""`engine check` for the whole film: same samples and limits, spread over four processes.

Run from the engine folder: xvfb-run -a python <this file> <episode folder> [video]
"""

import json
import os
import pickle
import runpy
import subprocess
import sys
from pathlib import Path

HERE = Path(sys.argv[1]).resolve()  # the episode
sys.path.insert(0, str(Path.cwd()))
N = 4


def job(k, video, dest):
    import cv2 as cv
    import numpy as np
    from engine import checks
    from engine.renderer import Renderer
    from engine.voice import _validate

    scene = runpy.run_path(str(HERE / "scene.py"))["scene"]
    words = _validate(json.loads((HERE / "words.json").read_text(encoding="utf-8-sig")))
    r = Renderer(scene, 540, words)
    cap = cv.VideoCapture(video)
    assert round(cap.get(cv.CAP_PROP_FRAME_COUNT)) == len(scene.frames()), "wrong video length"
    pairs = {s.name: [] for s in scene.cast}
    for f in scene.frames()[::6][k::N]:
        r.draw(f, still=True)
        cap.set(cv.CAP_PROP_POS_FRAMES, f)
        ok, frame = cap.read()
        assert ok, f
        frame = cv.resize(frame, (r.w, r.h), interpolation=cv.INTER_AREA)
        mask = r._mask()
        mask[int(0.58 * r.h) : int(0.79 * r.h)] = 0
        for idx, name in enumerate(pairs, 1):
            pairs[name].extend(checks._pairs(frame, mask, idx))
    rows = {s.name: checks._contacts(scene, s, scene.frames(s.name)) for s in scene.shots[k::N]}
    pickle.dump((pairs, rows, {s.name: checks._head(r, s) for s in scene.cast[k::N]}), open(dest, "wb"))


def main(video):
    import numpy as np
    from engine import checks
    from engine.checks import metrics

    tmp = HERE / ".cache"
    tmp.mkdir(exist_ok=True)
    env = dict(os.environ, LP_NUM_THREADS="1", OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")
    files = [tmp / f"check-{k}.pkl" for k in range(N)]
    jobs = [subprocess.Popen([sys.executable, __file__, str(HERE), "job", str(k), video, str(p)], env=env) for k, p in enumerate(files)]
    if any([j.wait() for j in jobs]):
        raise SystemExit("a part failed")
    parts = [pickle.load(open(p, "rb")) for p in files]
    scene = runpy.run_path(str(HERE / "scene.py"))["scene"]
    ok = all(h["passed"] for _, _, heads in parts for h in heads.values())
    for s in scene.cast:
        rows = [x for p, _, _ in parts for x in p[s.name]]
        if not rows:
            print(f"rim     {s.name:16s} SKIP  never large enough on screen to measure")
            continue
        a, b = np.array(rows).T
        gain = 100 * np.median(a / np.maximum(b, 1e-6) - 1)
        ok &= checks._report("rim", s.name, gain >= 20, f"{gain:+.1f}% ({len(a)} px)")
    for s in scene.shots:
        v = metrics(s, np.array(scene.frames(s.name)) / scene.fps)
        j, a = v["isolated_jerk_pct"], v["isolated_rotation_deg"]
        ok &= checks._report("camera", s.name, j < 5 and a < 0.1, f"isolated {j:.3f}% / {a:.4f} deg")
    for s in scene.shots:
        rows = next(r[s.name] for _, r, _ in parts if s.name in r)
        peak = max((max(x["heel_px"], x["toe_px"]) for x in rows), default=0.0)
        ok &= checks._report("feet", s.name, peak < 2, f"{len(rows)} samples, {sum(x['held'] for x in rows)} held, max {peak:.4f} px")
    # The camera must fly: the original example moves 100 % of the time at 13 units and 58 degrees a second.
    move, speed = [], []
    for s in scene.shots:
        c = s.spline(np.array(scene.frames(s.name)) / scene.fps)
        v = np.linalg.norm(np.diff(c[:, :3], axis=0), axis=1) * scene.fps
        move += list(v / c[1:, 6] > 0.08)
        speed += list(v)
    ok &= checks._report("travel", "film", np.mean(move) > 0.9 and np.mean(speed) > 8, f"moving {100 * np.mean(move):.0f}% of the time, {np.mean(speed):.1f} units/s")
    print("PASS" if ok else "FAIL")
    return int(not ok)


if __name__ == "__main__":
    if sys.argv[2:3] == ["job"]:
        job(int(sys.argv[3]), sys.argv[4], sys.argv[5])
    else:
        sys.exit(main(sys.argv[2] if sys.argv[2:] else str(HERE / "out" / "draft.mp4")))
