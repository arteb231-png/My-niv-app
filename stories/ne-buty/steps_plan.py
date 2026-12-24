"""Переступання: хто стоячи повертається чи зсувається, той переставляє ноги, а не ковзає.

Спершу проходимо весь фільм і записуємо, де й куди обличчям стоїть кожен. Потім рух кожного ділиться
на кроки: одна стопа стоїть нерухомо, поки друга не стала."""
import hashlib
from pathlib import Path

import numpy as np

import engine.characters as ch
from engine.core import V, ease, lerp, rot, up

HERE = Path(__file__).resolve().parent
FPS = 30
_table, _log = None, None


def stance(o, yaw, size, d):
    return np.asarray(o) + rot(yaw) @ V(0.194 * d * size, 0, 0.056 * d)


def plan(rows):
    """rows: кадр -> (o, yaw, size). Повертає кроки кожної стопи: (початок, кінець, звідки, куди)."""
    fr = np.array(sorted(rows))
    o = np.array([rows[f][0] for f in fr])
    yaw = np.unwrap([rows[f][1] for f in fr])
    size = rows[fr[0]][2]
    cut = np.where((np.diff(fr) > 1) | (np.linalg.norm(np.diff(o, axis=0), axis=1) > 0.25) | (abs(np.diff(yaw)) > 0.6))[0] + 1
    segs = []
    for k, idx in enumerate(np.split(np.arange(len(fr)), cut)):
        t, p, y = fr[idx] / FPS, o[idx], yaw[idx]
        at = lambda i, d: (stance(p[i], y[i], size, d), y[i])
        feet = {d: [(-1.0, -1.0, at(0, d), at(0, d))] for d in (-1, 1)}
        if len(idx) > 1:
            both = np.array([[at(i, d)[0] for d in (-1, 1)] for i in range(len(idx))])
            v = np.linalg.norm(np.diff(both, axis=0), axis=2).max(1)
            move = np.where(v > 0.0015)[0]
            for run in np.split(move, np.where(np.diff(move) > 3)[0] + 1) if len(move) else []:
                a, b = run[0], run[-1] + 1
                s = np.r_[0, np.cumsum(v[a:b])]
                n = max(2, min(round(s[-1] / 0.42), int((b - a) / FPS / 0.13)))
                cuts = [a + int(np.searchsorted(s, s[-1] * i / n)) for i in range(n)] + [b]
                times = np.interp(np.linspace(0, 1, n + 1), [0, 1], [t[a], max(t[b], t[a] + 0.12 * n)]) * 0.5 + 0.5 * np.array([t[min(c, len(t) - 1)] for c in cuts])
                side = 1 if (p[b] - p[a]) @ rot(y[a])[:, 0] + 0.2 * (y[b] - y[a]) >= 0 else -1
                for i in range(n):
                    d = side * (-1) ** i
                    feet[d].append((times[i], times[i + 1], feet[d][-1][3], at(cuts[min(i + 2, n)], d)))
        segs.append((t[0], t[-1], k, feet))
    return segs


def feet_at(segs, T):
    seg = min(segs, key=lambda s: max(s[0] - T, T - s[1], 0))
    if max(seg[0] - T, T - seg[1], 0) > 1.5 / FPS:
        return None
    out = []
    for d in (-1, 1):
        path = seg[3][d]
        i = max(k for k, s in enumerate(path) if s[0] <= T or k == 0)
        a, b, (p, y), (q, z) = path[i]
        w = 1.0 if b <= a else float(ease(a, b, T))
        lift = min(0.17, 0.02 + 0.45 * np.linalg.norm(q - p))
        out.append((lerp(p, q, w) + up * lift * np.sin(np.pi * w), 10000 + 1000 * seg[2] + i if w >= 1 else None, rot(lerp(y, z, w))))
    return out


def _walk(span):
    global _log
    import scene as film
    from engine.camera import project

    _log, shot = {}, film.scene.shots[0]
    for f in range(*span):
        film.scene.geometry(f / FPS, project(shot.spline(f / FPS))[0], shot)
    return _log


def prepare(film):
    """Один прохід по всіх кадрах; результат лежить у .cache, поки сцена не змінилась."""
    global _table
    key = hashlib.md5(b"".join((HERE / f).read_bytes() for f in ("scene.py", "theatre.py", "kit.py"))).hexdigest()[:12]
    file = HERE / ".cache" / f"stance-{key}.npy"
    if file.exists():
        rows = np.load(file, allow_pickle=True).item()
    else:
        import multiprocessing as mp

        with mp.get_context("fork").Pool(4) as pool:
            n = film.scene.frames().stop
            step = -(-n // 16)
            rows = {}
            for part in pool.imap_unordered(_walk, [(a, min(a + step, n)) for a in range(0, n, step)]):
                for k, v in part.items():
                    rows.setdefault(k, {}).update(v)
        file.parent.mkdir(exist_ok=True)
        tmp = file.with_name(f"{file.stem}-{np.random.default_rng().integers(1 << 30)}.npy")
        np.save(tmp, rows, allow_pickle=True)
        tmp.replace(file)
    _table = {k: plan(v) for k, v in rows.items()}


def pose(m, t, spec, o, yaw=0, *args, feet=None, id=None, **kw):
    if feet is None and id is not None:
        if _log is not None:
            _log.setdefault(id, {})[round(t * FPS)] = (np.array(o, float), float(yaw), ch.measure(spec).size)
        elif _table and id in _table:
            feet = feet_at(_table[id], t)
    return ch.pose(m, t, spec, o, yaw, *args, feet=feet, id=id, **kw)
