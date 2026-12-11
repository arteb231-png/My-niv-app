# Метрики кадру за §23 книги правил: середня L*, частка бликів, справжній чорний, контраст.
import sys, glob, numpy as np
from PIL import Image

def lstar(rgb):
    c = rgb / 255.0
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    Y = lin @ np.array([0.2126, 0.7152, 0.0722])
    return np.where(Y > 216 / 24389, 116 * np.cbrt(Y) - 16, Y * 24389 / 27)

fs = sorted(glob.glob(sys.argv[1] + '/f*.png'))[::int(sys.argv[2]) if len(sys.argv) > 2 else 1]
rows = []
for f in fs:
    L = lstar(np.asarray(Image.open(f).convert('RGB'), dtype=np.float64).reshape(-1, 3))
    rows.append((f.split('/')[-1], L.mean(), (L > 97).mean() * 100, (L < 5).mean() * 100, L.std(), np.percentile(L, 5), np.percentile(L, 95)))
for r in rows: print('%s  L*=%5.1f  блики=%5.2f%%  чорний=%5.2f%%  σ=%4.1f  p5=%4.1f  p95=%4.1f' % r)
a = np.array([r[1:] for r in rows])
print('СЕРЕДНЄ  L*=%5.1f  блики=%5.2f%%  чорний=%5.2f%%  σ=%4.1f  p5=%4.1f  p95=%4.1f' % tuple(a.mean(0)))
