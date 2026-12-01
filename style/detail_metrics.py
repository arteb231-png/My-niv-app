#!/usr/bin/env python3
"""Detail / emptiness metrics for STYLE.md §13 («Дешевий вигляд»).

Samples 2 frames per second at 270×480, ignores the subtitle band (0.62–0.78 H)
and measures, per frame:
  flat  — share of 15×15 px tiles that are visually empty (luma std < 1.6 %,
          almost no edges) and lit (mean luma > 12 %): bare walls, plain floors,
          blank skies. Dark night skies and space are not counted;
  edge  — share of pixels on a visible edge (Sobel > threshold): how much
          "stuff" (props, texture, outlines) the frame carries;
  hue   — number of distinct hue bins (of 24) that cover ≥ 1.5 % of the
          saturated pixels: palette richness.
Prints film means and the worst seconds. Used by check_style.py.

Also works on a folder of stills (PNG): run it on the test stills BEFORE the
full render. Edge < 15 % or flat > 35 % on stills = dress the set first.
    python3 style/detail_metrics.py films/<name>/stills/vN
"""
import subprocess, sys, json, os
import numpy as np

W, H, T = 270, 480, 15

def frames(path, fps=2):
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps={fps},scale={W}:{H}",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n = W * H * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32) / 255

def frame_metrics(rgb):
    y = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    keep = np.ones(H, bool)
    keep[int(0.62 * H):int(0.78 * H)] = False          # subtitles
    gx = np.zeros_like(y); gy = np.zeros_like(y)
    gx[:, 1:-1] = y[:, 2:] - y[:, :-2]
    gy[1:-1, :] = y[2:, :] - y[:-2, :]
    g = np.hypot(gx, gy)
    e = (g > 0.06)
    e[~keep] = False
    edge = e[keep].mean()
    flat_tiles = tot = 0
    for ty in range(0, H - T + 1, T):
        if not keep[ty:ty + T].all():
            continue
        for tx in range(0, W - T + 1, T):
            t = y[ty:ty + T, tx:tx + T]
            tot += 1
            if t.std() < 0.016 and e[ty:ty + T, tx:tx + T].mean() < 0.01 and t.mean() > 0.12:
                flat_tiles += 1
    mx, mn = rgb.max(2), rgb.min(2)
    sat = (mx - mn) / np.maximum(mx, 1e-4)
    m = (sat > 0.25) & (mx > 0.15)
    m[~keep] = False
    hue_n = 0
    if m.sum() > 50:
        r, gg, b = rgb[..., 0][m], rgb[..., 1][m], rgb[..., 2][m]
        h = (np.degrees(np.arctan2(np.sqrt(3) * (gg - b), 2 * r - gg - b)) + 360) % 360
        hist = np.bincount((h / 15).astype(int) % 24, minlength=24) / len(h)
        hue_n = int((hist >= 0.015).sum())
    # р8: тон теж міряємо на пробних кадрах (у «Серці» L* = 68 при нормі ≤ 52 знайшли тільки після 2.5 год рендеру)
    lin = np.where(rgb > 0.04045, ((rgb + 0.055) / 1.055) ** 2.4, rgb / 12.92) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    Ls = np.where(lin > 0.008856, 116 * np.cbrt(lin) - 16, 903.3 * lin)
    # р8: глибина різкості як у frame_metrics.py (дисперсія лапласіана: центр / верхня+нижня смуги), норма 4–7
    g8 = y * 255
    lap = np.zeros_like(g8); lap[1:-1, 1:-1] = g8[:-2, 1:-1] + g8[2:, 1:-1] + g8[1:-1, :-2] + g8[1:-1, 2:] - 4 * g8[1:-1, 1:-1]
    eb = int(H * 90 / 640)
    dof = lap[int(H * 200 / 640):int(H * 440 / 640), int(W * 90 / 360):int(W * 270 / 360)].var() / (np.concatenate([lap[:eb].ravel(), lap[-eb:].ravel()]).var() + 1)
    return flat_tiles / max(tot, 1), edge, hue_n, Ls.mean(), (Ls < 5).mean(), (Ls > 97).mean(), dof

def png_frames(folder):
    import glob
    for f in sorted(glob.glob(os.path.join(folder, "*.png"))):
        cmd = ["ffmpeg", "-v", "error", "-i", f, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
        b = subprocess.run(cmd, stdout=subprocess.PIPE, check=True).stdout
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32) / 255

def measure(path, fps=2):
    src = png_frames(path) if os.path.isdir(path) else frames(path, fps)
    rows = [frame_metrics(f) for f in src]
    a = np.array(rows, np.float32)
    flat, edge, hue, Lm, cr, cl, dof = a[:, 0], a[:, 1], a[:, 2], a[:, 3], a[:, 4], a[:, 5], a[:, 6]
    worst = np.argsort(-flat)[:6]
    return dict(flat=float(flat.mean() * 100), flat_p90=float(np.percentile(flat, 90) * 100),
                empty_s=float((flat > 0.45).sum() / fps),
                edge=float(edge.mean() * 100), hues=float(hue.mean()),
                L=float(Lm.mean()), crush=float(cr.mean() * 100), clip=float(cl.mean() * 100), dof=float(np.median(dof)),
                worst=[(round(float(i) / fps, 1), round(float(flat[i]) * 100)) for i in worst])

if __name__ == "__main__":
    for p in sys.argv[1:]:
        r = measure(p)
        r["worst"] = [(float(t), f) for t, f in r["worst"]]
        print(f"{p.rstrip('/').split('/')[-1]:28s} flat {r['flat']:5.1f}%  p90 {r['flat_p90']:5.1f}%  empty>45% {r['empty_s']:5.1f}s  "
              f"edge {r['edge']:5.2f}%  hues {r['hues']:4.1f}  worst {r['worst'][:3]}")
        bad = lambda ok: "" if ok else " ❌"
        print(f"{'':28s} tone: L* {r['L']:5.1f}{bad(30 <= r['L'] <= 52)} (30–52)  crush {r['crush']:4.2f}%{bad(r['crush'] <= 3)} (≤ 3)  "
              f"clip {r['clip']:4.2f}%{bad(r['clip'] >= 0.8)} (≥ 0.8 р8)  DOF {r['dof']:4.1f}{bad(r['dof'] <= 9)} (4–7, FAIL > 9)")
