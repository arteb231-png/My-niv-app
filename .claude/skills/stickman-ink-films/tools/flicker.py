#!/usr/bin/env python3
"""tools/flicker.py — finds FLICKER in rendered frames (Remotion's rule: nothing may change between renders of the same frame
except time). A flicker frame looks like A-B-A: frame f differs from both neighbours while f-1 and f+1 match each other
(a texture re-randomised on a resumed render, a prop popping for one frame, a caption blinking, a z-fight).
Hard cuts are A-B-B and are not reported.

  python3 tools/flicker.py out/<name>_film [--k 3.0] [--region caption|all]
Prints suspicious frames with their score and ends with "FLICKER: OK" or "FLICKER: N frames".
"""
import argparse, glob, os, statistics, sys
from PIL import Image, ImageChops, ImageStat

def load(p, box):
    im = Image.open(p).convert('L')
    if box: w, h = im.size; im = im.crop((int(box[0]*w), int(box[1]*h), int(box[2]*w), int(box[3]*h)))
    return im.resize((96, 170))

def diff(a, b): return ImageStat.Stat(ImageChops.difference(a, b)).mean[0]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('--k', type=float, default=3.0)
    ap.add_argument('--region', default='all', choices=['all', 'caption', 'top', 'bottom'])
    a = ap.parse_args()
    fs = sorted(glob.glob(os.path.join(a.frames, 'f[0-9][0-9][0-9][0-9].png')))
    if len(fs) < 5: sys.exit('flicker: need at least 5 frames')
    box = {'all': None, 'caption': (0.05, 0.58, 0.95, 0.75), 'top': (0, 0, 1, 0.5), 'bottom': (0, 0.5, 1, 1)}[a.region]
    ims = [load(p, box) for p in fs]
    d1 = [0.0] + [diff(ims[i-1], ims[i]) for i in range(1, len(ims))]
    med = statistics.median(d1[1:]) or 0.01
    bad = []
    for i in range(1, len(ims) - 1):
        skip = diff(ims[i-1], ims[i+1])                      # A-B-A: neighbours match each other
        out_ = min(d1[i], d1[i+1])                           # and f differs from both
        if out_ > a.k * med and out_ > 1.0 and skip < 0.5 * out_:
            bad.append((os.path.basename(fs[i]), round(out_ / med, 1), round(out_, 2), round(skip, 2)))
    print(f'flicker: {len(fs)} frames, median change {med:.2f}/255 per frame, region {a.region}')
    for n, r, o, s in bad[:40]: print(f'  {n}: {r}x the median change (to neighbours {o}, neighbours to each other {s})')
    print('FLICKER: OK' if not bad else f'FLICKER: {len(bad)} frames')
    sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
