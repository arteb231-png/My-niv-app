"""A finished video, frame by frame: single odd frames, cut-like jumps, frozen and black stretches, the loop seam. review.py FILE [FROM TO]"""
import sys
import cv2 as cv, numpy as np
v = cv.VideoCapture(sys.argv[1]); n = int(v.get(cv.CAP_PROP_FRAME_COUNT)); fps = v.get(cv.CAP_PROP_FPS)
F = []
while True:
    ok, im = v.read()
    if not ok: break
    F.append(cv.resize(im, (108, 192), interpolation=cv.INTER_AREA).astype("f4"))
F = np.stack(F); t = lambda i: f"{i / fps:.2f}"
print(f"{len(F)} frames, {fps:g} fps, {len(F) / fps:.2f} s, {int(v.get(3))}x{int(v.get(4))}")
d = np.r_[0, np.abs(np.diff(F, axis=0)).mean((1, 2, 3))]; two = np.r_[0, np.abs(F[2:] - F[:-2]).mean((1, 2, 3)), 0]
odd = [i for i in range(1, len(F) - 1) if min(d[i], d[i + 1]) > 3 and min(d[i], d[i + 1]) > 1.6 * two[i]]
print("odd single frames:", [t(i) for i in odd] or "-")
jump = [i for i in range(4, len(F) - 4) if d[i] > 9 and d[i] > 2.3 * max(np.r_[d[i - 3 : i], d[i + 1 : i + 4]])]
print("jumps like a cut:", [f"{t(i)} ({d[i]:.0f})" for i in jump] or "-")
def runs(mask, least):
    out, i = [], 0
    while i < len(mask):
        j = i
        while j < len(mask) and mask[j]: j += 1
        if j - i >= least: out.append(f"{t(i)}-{t(j - 1)}")
        i = max(j, i + 1)
    return out or "-"
print("frozen:", runs(d < .25, 5), " black:", runs(F.mean((1, 2, 3)) < 6, 1))
print(f"loop seam: last->first {np.abs(F[0] - F[-1]).mean():.1f}, neighbours there {d[-3:].round(1)} {d[1:4].round(1)}")
