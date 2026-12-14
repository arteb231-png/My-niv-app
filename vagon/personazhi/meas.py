# Вимір тону голови (CIE L*, b*) у точках, які сцена віддає у renders/probes.json
import json, sys
import numpy as np
from PIL import Image

def srgb_to_lab(rgb):
    c = rgb / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return 116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])

TARGET = {'day': ((80, 90), (5, 10)), 'cafe': ((75, 88), (15, 28)), 'night': ((50, 70), (None, None)), 'dawn': ((None, 90), (20, 30))}
probes = json.load(open('renders/probes.json'))
rows = []
for name, pts in probes.items():
    if not name.startswith('tone_') or not pts: continue
    loc = name[5:]
    img = np.asarray(Image.open(f'renders/{name}.png').convert('RGB')).astype(float)
    for who in ('providnytsia', 'pasazhyr'):
        patch = np.concatenate([img[p['y'] - 3:p['y'] + 4, p['x'] - 3:p['x'] + 4].reshape(-1, 3) for p in pts if p['id'] == who])
        L, a, b = srgb_to_lab(patch.mean(0))
        (l0, l1), (b0, b1) = TARGET[loc]
        okL = (l0 is None or L >= l0) and (l1 is None or L <= l1)
        okb = (b0 is None or b >= b0) and (b1 is None or b <= b1)
        rows.append((loc, who, round(float(L), 1), round(float(b), 1), bool(okL and okb)))
for r in rows: print(f'{r[0]:6} {r[1]:12} L*={r[2]:5} b*={r[3]:5}  {"OK" if r[4] else "ПОЗА КОРИДОРОМ"}')
json.dump(rows, open('renders/tone.json', 'w'), ensure_ascii=False)
