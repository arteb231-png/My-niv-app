"""Швидка перевірка тону кадрів за §4.1 книги правил (на кожному 10-му кадрі).
python3 -I tone_check.py out/frames"""
import sys, glob
import numpy as np
from PIL import Image


def lab_L(rgb):
    c = rgb / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    Y = c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722
    f = np.where(Y > 0.008856, np.cbrt(Y), 7.787 * Y + 16 / 116)
    return 116 * f - 16


files = sorted(glob.glob(sys.argv[1] + '/f*.jpg'))[::10]
Ls, sats = [], []
for f in files:
    im = np.asarray(Image.open(f).convert('RGB').resize((270, 480))).astype(np.float32)
    Ls.append(lab_L(im).ravel())
    mx, mn = im.max(-1), im.min(-1)
    sats.append(np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0).mean())
L = np.concatenate(Ls)
per_frame_sd = np.mean([x.std() for x in Ls])
rows = [
    ('Середня L*', L.mean(), '30–52'),
    ('Контраст σ L*', per_frame_sd, '15–25'),
    ('p5 (тіні)', np.percentile(L, 5), '≥ 10'),
    ('p95 (світла)', np.percentile(L, 95), '62–90'),
    ('Провал L*<5, %', (L < 5).mean() * 100, '0.2–3'),
    ('Вибиті L*>97, %', (L > 97).mean() * 100, '≥ 0.9'),
    ('Насиченість HSV', float(np.mean(sats)), '0.25–0.60'),
]
for n, v, norm in rows:
    print(f'{n:18s} {v:7.2f}   норма {norm}')
