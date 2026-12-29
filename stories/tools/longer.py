"""Make a longer split film out of a finished one: whole pieces of the first film with new pairs of shots between them.

pieces = [("story", 0, 7), New(...), ("story", 7, 11), ...]; every story piece starts and ends at a cut of the first film,
so that its rendered parts can be used again (see `reuse`).
"""
import dataclasses
import shutil
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, "/root/animation-engine")
from engine.camera import Shot  # noqa: E402
from engine.core import ease  # noqa: E402
from engine.scene import Scene  # noqa: E402
from split import Light, line, paste  # noqa: E402


@dataclasses.dataclass
class New:
    """Two shots, one above the other. up and low: (draw(m, u), keys in local seconds, light(L, u) or None); clock(u): the story second the badges show."""
    name: str
    length: float
    up: tuple
    low: tuple
    clock: object
    words: tuple = ("", "")
    fade: tuple = (True, True)                               # the words appear here, the words leave here
    look: dict = dataclasses.field(default_factory=dict)


def longer(g, pieces, world, cast):
    """The names film.py needs. g: the first film; world(m) builds the new places."""
    base, spans, f = g["shots"], [], 0.0
    for p in pieces:
        n = p.length if isinstance(p, New) else p[2] - p[1]
        spans.append((f, f + n, p))
        f += n
    total, old = f, g["LEN"]
    shots, play = [], {}

    def shifted(s, name, by):
        keys = [(k[0] + by, *k[1:]) for k in s.keys]
        return dataclasses.replace(s, name=name, start=s.start + by, keys=keys)

    for half in (0, 1):
        for i, (a, b, p) in enumerate(spans):
            if isinstance(p, New):
                draw, keys, _ = (p.up, p.low)[half]
                name = f"n{i}{'ud'[half]}"
                look = dict(light="soft", shadow=((0, 0, 0), 14), sd=0.22, rim=0.15)
                look.update(p.look.get(half, {}))
                shots.append(Shot(name, half * total + a, [(k[0] + half * total + a, *k[1:]) for k in keys], **look))
                play[name] = (draw, half * total + a, 0.0, p.length)
                continue
            for j, s in enumerate(base):
                t0 = s.start - half * old
                if (s.start >= old) != bool(half) or not p[1] - 1e-6 <= t0 < p[2] - 1e-6:
                    continue
                later = [q.start - half * old for q in base if q.start > s.start and (q.start >= old) == bool(half)]
                name = f"s{s.name}"
                shots.append(shifted(s, name, half * total + a - p[1] - half * old))
                play[name] = (g["lower"] if half else g["upper"], half * total + a - p[1], t0, min(later, default=old))

    def animate(m, t):
        draw, zero, lo, hi = play[m.shot if isinstance(m.shot, str) else m.shot.name]
        draw(m, min(max(t - zero, lo), hi - 1e-4))

    def whole(m):
        g["world"](m)
        world(m)

    def where(t):
        return next(s for s in reversed(spans) if s[0] <= t + 1e-6)

    def shine(frame, t):
        half = int(t >= total - 1e-6)
        a, _, p = where(t - half * total)
        u = t - half * total - a
        if not isinstance(p, New):
            return g["shine"](frame, p[1] + u + half * old)
        draw = (p.up, p.low)[half][2]
        if draw:
            L = Light(frame, shots, t)
            L.done(draw(L, u))

    def titles(frame, t):
        a, _, p = where(t)
        u = t - a
        if not isinstance(p, New):
            return g["titles"](frame, p[1] + u)
        g["titles"](frame, p.clock(u))
        H, W = frame.shape[:2]
        q = W / 1080
        for text, y in zip(p.words, (838 * q, H // 2 + 778 * q)):
            if not text:
                continue
            im = line(text, 68 * q, (255, 255, 255, 255))
            k = (float(ease(0.25, 0.45, u)) if p.fade[0] else 1.0) * (1 - float(ease(p.length - 0.4, p.length - 0.15, u)) if p.fade[1] else 1.0)
            grow = 0.8 + 0.2 * float(ease(0.25, 0.5, u)) if p.fade[0] else 1.0
            paste(frame, im, W / 2, y, grow * min(1.0, 1010 * q / im.shape[1]), k)

    def film(t):
        """Story seconds to film seconds."""
        return next(a + t - p[1] for a, _, p in reversed(spans) if not isinstance(p, New) and t >= p[1])

    def new(name):
        """Where a new piece starts in the film."""
        return next(a for a, _, p in spans if isinstance(p, New) and p.name == name)

    scene = Scene(length=2 * total, fps=30, shots=shots, world=whole, animate=animate, cast=cast, cues=(), music=0, max_cuts=len(shots))
    return dict(scene=scene, SPLIT=round(total * 30), LEN=total, shine=shine, titles=titles, film=film, new=new, spans=spans, shots=shots)


def reuse(folder, first):
    """Copy the parts of the first film that the longer one shows unchanged."""
    import runpy
    folder, first = Path(folder), Path(first)
    space = runpy.run_path(str(folder / "scene.py"))
    src, dest = first / "out/parts/1080", folder / "out/parts/1080"
    dest.mkdir(parents=True, exist_ok=True)
    for a, _, p in space["spans"]:
        if isinstance(p, tuple):
            for f in range(round(p[1] * 30), round(p[2] * 30), 30):
                to = round(a * 30) + f - round(p[1] * 30)
                shutil.copyfile(src / f"{f:05}-{f + 30:05}.mp4", dest / f"{to:05}-{to + 30:05}.mp4")
    print(*sorted(x.name for x in dest.glob("*.mp4")))


if __name__ == "__main__":
    reuse(*sys.argv[1:3])
