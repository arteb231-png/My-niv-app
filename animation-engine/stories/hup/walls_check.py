"""Does the lens ever pass through a wall, a floor or a landing? No rendering."""
import runpy, sys
from pathlib import Path
import numpy as np
here = Path(__file__).resolve().parent; sys.path[:0] = [str(here.parents[1]), str(here)]
from house import F, Y
c = runpy.run_path(str(here / "scene.py"))["scene"].shots[0]; bad = []
for t in np.arange(0, 57.0, 1 / 60):
    x, y, z = c.spline(t)[0][:3] if np.ndim(c.spline(t)[0]) else c.spline(t)[:3]
    r, a = np.hypot(x, z), np.rad2deg(np.arctan2(x, z)) % 360
    if y < Y[4] + 1.2 and 4.7 < r < 5.6:  # inside the thickness of the wall: only a doorway is allowed
        k = int(np.searchsorted(Y, y) - 1); d = (a - F[max(k, 0)] + 180) % 360 - 180
        if abs(d) > 25 or y > Y[max(k, 0)] + 4.6: bad.append((round(t, 2), "wall", round(float(d)), round(float(y), 1)))
    for k in range(5):  # floors and landings
        d = (a - F[k] + 180) % 360 - 180
        if abs(y - Y[k] + .2) < .45 and (r < 5 or (r < 9.3 and abs(d) < 28)): bad.append((round(t, 2), "floor", k, round(float(r), 1)))
    if y < .3: bad.append((round(t, 2), "ground"))
print("lens inside something:", bad[:3], "...", bad[-2:], len(bad)) if bad else print("lens path is clear")
