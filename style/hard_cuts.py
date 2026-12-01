#!/usr/bin/env python3
"""Count hard cuts: frames where the picture jumps in one frame while the frames
around it are continuous. A camera move, however fast, changes the picture
gradually; a cut changes it at once. STYLE §5.6 / §6 (rev. 6).

usage: python3 style/hard_cuts.py FILM.mp4 [...]
"""
import subprocess, sys
import numpy as np

W, H = 36, 64

def thumbs(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H},format=gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)

def ncc(a, b):
    a = a - a.mean(); b = b - b.mean()
    return float((a * b).sum() / (np.sqrt((a * a).sum() * (b * b).sum()) + 1e-6))

def hard_cuts(path, fps=30.0):
    f = thumbs(path)
    s = np.array([1.0] + [ncc(f[i - 1], f[i]) for i in range(1, len(f))])
    cuts = []
    for i in range(2, len(f) - 1):
        # one-frame jump that is much larger than the motion just before and after it
        jump = np.abs(f[i] - f[i - 1]).mean()
        calm = max(np.abs(f[i - 1] - f[i - 2]).mean(), np.abs(f[i + 1] - f[i]).mean())
        if (s[i] < 0.45 and jump > 1.7 * calm + 2) or (s[i] < 0.65 and jump > 3.2 * calm + 2):
            if not cuts or i - cuts[-1] > 3:
                cuts.append(i)
    dur = len(f) / fps
    takes = np.diff([0] + cuts + [len(f)]) / fps
    return dict(cuts=cuts, per60=len(cuts) / dur * 60, median_take=float(np.median(takes)), dur=dur)

if __name__ == "__main__":
    for p in sys.argv[1:]:
        r = hard_cuts(p)
        print(f"{p}: {len(r['cuts'])} склейок за {r['dur']:.1f} с = {r['per60']:.1f} на 60 с, медіана дубля {r['median_take']:.2f} с")
