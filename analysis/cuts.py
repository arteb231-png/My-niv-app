#!/usr/bin/env python3
"""Second pass over every frame: robust cut + dissolve detection.

Hard cut: frame i is dissimilar to i-1 (low NCC on a small blurred thumbnail)
while i-1 is similar to i-2 and i+1 is similar to i (an isolated spike).
Dissolve: across a run of frames, middle frame ~= linear blend of the run's ends.
Also saves a thumbnail of the first/last frame of every shot.
"""
import json, os, sys
import cv2
import numpy as np

def thumb(f):
    t = cv2.resize(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (36, 64), interpolation=cv2.INTER_AREA)
    t = cv2.GaussianBlur(t, (3, 3), 0).astype(np.float32)
    return t

def ncc(a, b):
    a = a - a.mean(); b = b - b.mean()
    d = np.sqrt((a * a).sum() * (b * b).sum()) + 1e-6
    return float((a * b).sum() / d)

def run(path, out):
    name = os.path.splitext(os.path.basename(path))[0]
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    thumbs, frames_small = [], []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        thumbs.append(thumb(f))
        frames_small.append(cv2.resize(f, (180, 320), interpolation=cv2.INTER_AREA))
    n = len(thumbs)
    s = np.ones(n)
    for i in range(1, n):
        s[i] = ncc(thumbs[i], thumbs[i - 1])
    d = 1 - s  # dissimilarity to previous frame
    cuts, kinds = [0], ["start"]
    i = 1
    while i < n:
        lo = d[max(1, i - 8):i]
        hi = d[i + 1:min(n, i + 9)]
        base = np.median(np.r_[lo, hi]) if len(lo) + len(hi) else 0
        if d[i] > 0.30 and d[i] > 4 * base + 0.12 and i - cuts[-1] >= 3:
            cuts.append(i); kinds.append("cut"); i += 1; continue
        # dissolve: 6..20 frame window where ends differ a lot but each step is small
        found = False
        for L in (8, 12, 16, 20):
            j = i + L
            if j >= n or i - cuts[-1] < 6:
                break
            end_d = 1 - ncc(thumbs[i - 1], thumbs[j])
            if end_d < 0.55 or d[i:j + 1].max() > 0.3:
                continue
            mid = (i - 1 + j) // 2
            a = (mid - (i - 1)) / (j - (i - 1))
            blend = (1 - a) * thumbs[i - 1] + a * thumbs[j]
            if ncc(blend, thumbs[mid]) > 0.93 and ncc(thumbs[mid], thumbs[i - 1]) < 0.9 and ncc(thumbs[mid], thumbs[j]) < 0.9:
                cuts.append(mid); kinds.append(f"dissolve{L}f"); i = j + 1; found = True
                break
        if not found:
            i += 1
    shots = []
    for k, st in enumerate(cuts):
        en = (cuts[k + 1] - 1) if k + 1 < len(cuts) else n - 1
        shots.append(dict(shot=k + 1, start=st, end=en, frames=en - st + 1, t0=round(st / fps, 2),
                          dur=round((en - st + 1) / fps, 2), transition_in=kinds[k]))
    os.makedirs(os.path.join(out, "shots"), exist_ok=True)
    tiles = []
    for sh in shots:
        a, b = frames_small[sh["start"]].copy(), frames_small[sh["end"]].copy()
        for img, lab in ((a, f'#{sh["shot"]} {sh["t0"]}s {sh["transition_in"]}'), (b, f'end {sh["dur"]}s')):
            cv2.rectangle(img, (0, 0), (180, 16), (0, 0, 0), -1)
            cv2.putText(img, lab, (2, 12), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (0, 255, 255), 1)
        tiles.append(np.hstack([a, b]))
    cols = 5
    while len(tiles) % cols:
        tiles.append(np.zeros_like(tiles[0]))
    grid = np.vstack([np.hstack(tiles[r:r + cols]) for r in range(0, len(tiles), cols)])
    cv2.imwrite(os.path.join(out, "shots", f"{name}_shots.jpg"), grid, [cv2.IMWRITE_JPEG_QUALITY, 82])
    json.dump(dict(video=name, fps=fps, frames=n, sim_prev=[round(x, 4) for x in s.tolist()], shots=shots),
              open(os.path.join(out, f"{name}_cuts.json"), "w"))
    durs = [x["dur"] for x in shots]
    print(name, n, "frames", len(shots), "shots; median", np.median(durs), "s; kinds",
          {k: sum(1 for x in shots if x["transition_in"].startswith(k)) for k in ("cut", "dissolve")})

if __name__ == "__main__":
    for p in sys.argv[2:]:
        run(p, sys.argv[1])
