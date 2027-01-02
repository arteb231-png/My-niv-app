"""Small helpers that all three films use."""
import json
from pathlib import Path

from engine.core import V, ease, lerp
from engine.effects import EFFECTS


class Voice:
    """at("line") or at("line", "word") is when it starts, done("line") is when it ends."""

    def __init__(self, file):
        self.words = json.loads((Path(file).resolve().parent / "words.json").read_text())

    def at(self, line, word=None, n=0):
        row = [w for w in self.words if w["line"] == line]
        return row[0]["s"] if word is None else [w["s"] for w in row if w["w"].lower().startswith(word)][n]

    def done(self, line):
        return [w for w in self.words if w["line"] == line][-1]["e"]


def fx(m, name, p, age, life=1.5, **options):
    """An effect with a beginning and an end."""
    s = ease(0, 0.15, age) * (1 - ease(life - 0.2, life, age))
    if s > 0.02:
        EFFECTS[name].draw(m, p, age, **(options or {"s": s}))


def path(t, *rows):
    """A point that moves softly through [(time, point), ...]."""
    p = V(*rows[0][1])
    for (a, _), (b, q) in zip(rows, rows[1:]):
        p = lerp(p, V(*q), ease(a, b, t))
    return p


def pivot(m, t, who, track, o, first, last, a, b, **more):
    """Somebody who turns on the spot does it in one small hop: feet on the ground must not slide round."""
    import numpy as np
    from engine.core import V, ease, lerp
    from engine.moves import act

    n = len(m.contacts)
    u = np.clip((t - a) / (b - a), 0, 1)
    body = act(m, t, who, track, np.asarray(o, float) + V(0, 0.55 * (b - a) * np.sin(np.pi * u), 0), lerp(first, last, ease(a, b, t)), **more)
    if 0 < u < 1:
        del m.contacts[n:]  # both feet are in the air
    return body
