"""[Р8] Наповненість світу: частка «порожніх» блоків кадру (STYLE3 §3.1).
python3 style/density.py films/<назва>.mp4 [ще.mp4 …]
Кадр 360×640 у градаціях сірого, без нижніх 38 % (там субтитри), блоки 16×16 px.
Блок «порожній», якщо стандартне відхилення яскравості в ньому < 4 (гладка стіна, підлога без фактури, небо).
Межі: середнє ≤ 30 % (PASS), 30–40 % WARN, > 40 % FAIL; окремий план > 50 % — WARN (дозволено лише для планів масштабу/порожнечі).
"""
import subprocess
import sys

import numpy as np


def frames(p, n=40):
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]))
    for k in range(n):
        t = dur * (k + 0.5) / n
        raw = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-ss', f'{t:.3f}', '-i', p, '-frames:v', '1', '-vf', 'scale=360:640,format=gray', '-f', 'rawvideo', '-'])
        yield t, np.frombuffer(raw, np.uint8).reshape(640, 360).astype(float)


def flat_share(f):
    f = f[: int(640 * 0.62)]
    h16, w16 = f.shape[0] // 16, f.shape[1] // 16
    return (f[: h16 * 16, : w16 * 16].reshape(h16, 16, w16, 16).std(axis=(1, 3)) < 4).mean()


for p in sys.argv[1:]:
    res = [(t, flat_share(f)) for t, f in frames(p)]
    avg = np.mean([v for _, v in res]) * 100
    worst = sorted(res, key=lambda r: -r[1])[:3]
    verdict = 'PASS' if avg <= 30 else 'WARN' if avg <= 40 else 'FAIL'
    print(f'{p}: порожні блоки {avg:.0f}% — {verdict}; найпорожніші плани: ' + ', '.join(f'{t:.1f} с {v * 100:.0f}%' for t, v in worst))
