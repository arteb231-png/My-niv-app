"""Summarise per-frame CSV: cuts, shots, camera motion per shot, light/colour stats, subtitle events.
usage: python3 summarize.py m.csv name [--shots]"""
import sys, numpy as np, csv
rows = list(csv.DictReader(open(sys.argv[1])))
name = sys.argv[2]
A = {k: np.array([float(r[k]) for r in rows]) for k in rows[0]}
n = len(rows)
# cut: strong histogram jump or big luma diff, isolated spike vs neighbours
hist, diff = A['hist'], A['diff']
cuts = [0]
for i in range(1, n):
    loc = np.median(diff[max(1, i - 6):i + 6])
    if (hist[i] > 0.28 and diff[i] > 12) or (diff[i] > 3.2 * max(loc, 3) and diff[i] > 18):
        if i - cuts[-1] >= 4:
            cuts.append(i)
cuts.append(n)
lens = np.diff(cuts) / 30
print(f'== {name}: {n} frames, {n/30:.1f}s, shots {len(lens)}, median {np.median(lens):.2f}s, mean {lens.mean():.2f}s, min {lens.min():.2f}, max {lens.max():.2f}, per60 {len(lens)/(n/30)*60:.1f}')
print(f'L* mean {A["L"].mean():.1f}  sd {A["sd"].mean():.1f}  p5 {A["p5"].mean():.1f}  p95 {A["p95"].mean():.1f}  crush {A["crush"].mean():.2f}%  clip {A["clip"].mean():.2f}%  sat {A["sat"].mean():.3f}')
print(f'b* highlights {A["warmHi"].mean():+.1f}  shadows {A["warmLo"].mean():+.1f}  (warm-cool split {A["warmHi"].mean()-A["warmLo"].mean():+.1f})')
print(f'DOF ratio sharpC/sharpE median {np.median(A["sharpC"]/(A["sharpE"]+1)):.2f}')
# camera motion
spd = np.hypot(A['dx'], A['dy'])
moving = (spd > 0.15) | (np.abs(A['scale'] - 1) > 0.0012) | (np.abs(A['rot']) > 0.05)
print(f'moving frames {moving.mean()*100:.1f}%  mean speed {spd.mean():.2f}px/f@360w  zoom frames {(np.abs(A["scale"]-1)>0.0012).mean()*100:.1f}%  roll frames {(np.abs(A["rot"])>0.05).mean()*100:.1f}%')
# jitter: high-frequency residual of dx within shots
jit = []
for a, b in zip(cuts[:-1], cuts[1:]):
    if b - a > 8:
        for k in ('dx', 'dy'):
            x = A[k][a + 1:b]
            sm = np.convolve(x, np.ones(5) / 5, 'same')
            jit.append(np.median(np.abs(x - sm)[2:-2]))  # median: a white flash / wipe makes motion estimates explode (rev. 7)
print(f'camera jitter (hf residual, median) {np.median(jit):.3f}px/f')
# subtitles: change events
sd = A['subdiff']; sub = A['sub']
ev = [i for i in range(1, n) if sd[i] > 60]
ev2 = [e for k, e in enumerate(ev) if k == 0 or e - ev[k - 1] > 2]
print(f'subtitle change events {len(ev2)} -> mean {np.mean(np.diff(ev2))/30 if len(ev2)>1 else 0:.2f}s per caption; frames with caption {(sub>150).mean()*100:.0f}%')
if '--shots' in sys.argv:
    print('shot  f0-f1  len  move(dx,dy px/f, zoom%/s, roll°/s)  L*  sat  bHi bLo  dof  type')
    for k, (a, b) in enumerate(zip(cuts[:-1], cuts[1:])):
        s = slice(a + 1, b) if b - a > 2 else slice(a, b)
        dx, dy = A['dx'][s].mean(), A['dy'][s].mean()
        z = (np.prod(A['scale'][s]) ** (30 / max(1, b - a - 1)) - 1) * 100
        r = A['rot'][s].sum() / max(1, b - a - 1) * 30
        mx = np.abs(A['dx'][s]).max() if b - a > 2 else 0
        typ = []
        if abs(dx) > .3: typ.append('pan' + ('L' if dx > 0 else 'R'))
        if abs(dy) > .3: typ.append('tilt' + ('U' if dy > 0 else 'D'))
        if z > 1.5: typ.append('push')
        if z < -1.5: typ.append('pull')
        if abs(r) > .6: typ.append('roll')
        if mx > 25: typ.append('WHIP')
        if not typ: typ.append('drift' if np.hypot(dx, dy) > .08 or abs(z) > .4 else 'static')
        dof = np.median(A['sharpC'][a:b] / (A['sharpE'][a:b] + 1))
        print(f'{k:3d} {a:5d}-{b-1:<5d} {(b-a)/30:4.2f}s  ({dx:+5.2f},{dy:+5.2f}) z{z:+5.1f} r{r:+5.2f}  {A["L"][a:b].mean():5.1f} {A["sat"][a:b].mean():.2f} {A["warmHi"][a:b].mean():+5.1f} {A["warmLo"][a:b].mean():+5.1f} {dof:5.2f}  {" ".join(typ)}')
np.save(sys.argv[1].replace('.csv', '_cuts.npy'), np.array(cuts))
