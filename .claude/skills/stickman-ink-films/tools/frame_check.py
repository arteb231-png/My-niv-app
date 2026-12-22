#!/usr/bin/env python3
"""tools/frame_check.py — picture rules on rendered frames (rules 7 and 8 of the film rule book, SKILL.md §2).

  python3 tools/frame_check.py out/<name>_film [--every 15] [--frames 0,120,300]
Per sampled frame:
  tonal range   true black exists (ink, pupils, gaps: 0.3 % of pixels ≤ 28/255) and highlights exist (0.3 % ≥ 225);
                nothing important crushed or burnt: ≤ 6 % of the frame at ≤ 8 and ≤ 3 % at ≥ 253
  flat areas    no single flat, single-colour region larger than ¼ of the frame (32×32 cells with low texture whose
                mean colours match, joined 4-way); captions and subtitles are ignored (bottom 22 % excluded only if --subs)
Ends with "FRAMES: OK" or "FRAMES: FAIL (...)". Run it on the full-size frames (draft frames work too).
"""
import argparse, glob, os, sys
import numpy as np
from PIL import Image

def check(path, subs=False):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    if subs: im = im[: int(im.shape[0] * 0.78)]
    L = 0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2]; n = L.size
    black = (L <= 28).sum() / n; hi = (L >= 225).sum() / n; crush = (L <= 8).sum() / n; burn = (L >= 253).sum() / n
    # flat regions on a cell grid
    c = 32 if im.shape[1] >= 720 else 16; H, W = L.shape[0] // c, L.shape[1] // c
    cells = im[: H * c, : W * c].reshape(H, c, W, c, 3).transpose(0, 2, 1, 3, 4).reshape(H, W, c * c, 3)
    mean = cells.mean(2); std = cells.std(2).mean(-1); flat = std < 3.2
    seen = np.zeros((H, W), bool); best = 0
    for y in range(H):
        for x in range(W):
            if not flat[y, x] or seen[y, x]: continue
            st = [(y, x)]; seen[y, x] = True; k = 0; ref = mean[y, x]
            while st:
                yy, xx = st.pop(); k += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a, b = yy + dy, xx + dx
                    if 0 <= a < H and 0 <= b < W and flat[a, b] and not seen[a, b] and np.abs(mean[a, b] - ref).max() < 10:
                        seen[a, b] = True; st.append((a, b))
            best = max(best, k)
    flatmax = best / (H * W)
    return dict(black=black, hi=hi, crush=crush, burn=burn, flat=flatmax)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--every', type=int, default=15); ap.add_argument('--frames'); ap.add_argument('--subs', action='store_true')
    a = ap.parse_args()
    files = sorted(glob.glob(os.path.join(a.dir, 'f*.png')))
    if a.frames: want = {int(x) for x in a.frames.split(',')}; files = [f for f in files if int(os.path.basename(f)[1:-4]) in want]
    else: files = files[:: max(1, a.every)]
    if not files: sys.exit('frame_check: no frames')
    bad = {'no true black': [], 'no highlights': [], 'crushed blacks > 6 %': [], 'burnt whites > 3 %': [], 'flat area > ¼ frame': []}
    print(f"{'frame':<8}{'black%':>7}{'high%':>7}{'crush%':>7}{'burn%':>7}{'flat%':>7}")
    for f in files:
        r = check(f, a.subs); nm = os.path.basename(f)[:-4]
        print(f"{nm:<8}{r['black']*100:>7.2f}{r['hi']*100:>7.2f}{r['crush']*100:>7.2f}{r['burn']*100:>7.2f}{r['flat']*100:>7.1f}")
        if r['black'] < 0.003: bad['no true black'].append(nm)
        if r['hi'] < 0.003: bad['no highlights'].append(nm)
        if r['crush'] > 0.06: bad['crushed blacks > 6 %'].append(nm)
        if r['burn'] > 0.03: bad['burnt whites > 3 %'].append(nm)
        if r['flat'] > 0.25: bad['flat area > ¼ frame'].append(nm)
    print('--- picture rules (tonal range, rich frame) ---')
    fails = []
    for k, v in bad.items():
        lvl = 'ok' if not v else ('FAIL' if len(v) > max(1, len(files) // 10) else 'WARN')
        if lvl == 'FAIL': fails.append(k)
        print(f"  {lvl:<4} {k}: {', '.join(v[:8]) + (' …' if len(v) > 8 else '') if v else 'none'}")
    print('FRAMES:', 'OK' if not fails else 'FAIL (' + ', '.join(fails) + ')', f'— {len(files)} frames checked')
    sys.exit(1 if fails else 0)

if __name__ == '__main__': main()
