"""One flying camera. Every key orbits something: who, from which side, how high, how near.

phi: side the camera is on (0 = +Z, grows towards +X). th: height angle; past +-90 degrees it tips over the top,
which a plain eye/aim pair cannot do. d: distance. g=0 keeps the subject in place while the camera swings round it,
g=1 keeps the camera in place while it looks around.
"""

from dataclasses import dataclass, field

import numpy as np
from engine.camera import Shot
from engine.core import smooth
from scipy.interpolate import CubicSpline


@dataclass
class Take(Shot):
    end: float = 0.0
    anchors: dict = field(default_factory=dict)  # name -> function of an array of times, N x 3
    dials: object = field(init=False, repr=False)

    def __post_init__(self):
        names = list(self.anchors)
        rows = []
        for t, who, off, phi, th, d, fov, bank, g in self.keys:
            rows.append([t, *(float(who == n) for n in names), *off, phi, th, np.log(d), fov, bank, g])
        self.dials = smooth(rows, self.sd)
        t = np.arange(self.start - 0.5, self.end + 0.5, 0.004)
        a = self.dials(t)
        k = len(names)
        point = a[:, k : k + 3].copy()
        for i, n in enumerate(names):
            point += a[:, i, None] * self.anchors[n](t)
        phi, th, logd, fov, bank, g = a[:, k + 3 : k + 9].T
        d = np.exp(logd)
        e = np.stack((np.cos(th) * np.sin(phi), np.sin(th), np.cos(th) * np.cos(phi)), 1)
        u = np.stack((-np.sin(th) * np.sin(phi), np.cos(th), -np.sin(th) * np.cos(phi)), 1)
        eye = point + ((1 - g) * d)[:, None] * e
        self.spline = CubicSpline(t, np.column_stack((eye, -e, d, fov, bank, u)))


def K(t, who, off, phi, th, d, fov=62, bank=0, g=0):
    return t, who, off, phi, th, d, fov, bank, g


def track(rows, sd=0.12):
    """Smooth value over time from (t, value...) rows, for arrays or single times."""
    f = smooth(rows, sd)
    lo, hi = f.x[0], f.x[-1]
    return lambda t: f(np.clip(t, lo, hi))
