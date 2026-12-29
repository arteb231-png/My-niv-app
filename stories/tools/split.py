"""Shared by split-screen stories: easing, feet that stay put, light painted over the render, labels.

Used by a story's scene.py; film.py calls its shine() for each line and titles() for the stacked frame.
"""
from math import pi, sin
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import engine
from engine.animation import steps
from engine.camera import project
from engine.characters import measure, pose
from engine.core import V, ease, lerp, rot


def way(t, *rows):
    """A point or a number that eases between the keys (time, value)."""
    out = np.asarray(rows[0][1], float)
    for (a, _), (b, q) in zip(rows, rows[1:]):
        if t > a:
            out = lerp(out, np.asarray(q, float), ease(a, b, t)) if t < b else np.asarray(q, float)
    return out


def planted(spec, o, yaw):
    """Feet that stay where they are while the body turns."""
    k = 0.194 * measure(spec).size
    return [(o + rot(yaw) @ V(k * d, 0, 0.056 * d), 0, rot(yaw)) for d in (-1, 1)]


def walk(m, t, spec, origin, yaw, stride, cadence, hands, **kw):
    """A walk with free hands."""
    phase, R = t * cadence, rot(yaw)
    feet = steps(phase, lambda j, d: origin + R @ V(0.17 * d, 0, (j + 0.5) * stride), contact=1.0)
    return pose(m, t, spec, origin + R[:, 2] * phase * stride, yaw, feet=feet, hands=hands, bob=0.07 * sin(phase * pi) ** 2, lean=0.1, **kw)


def turned(m, draw, place, R):
    """Draw at the origin, then move and turn what was drawn."""
    first = len(m.v)
    draw()
    for v in m.v[first:]:
        v[:, :3] = v[:, :3] @ R.T + place
        v[:, 3:6] = v[:, 3:6] @ R.T


class Light:
    """Glows and beams in world space, painted over one finished full frame."""

    def __init__(self, frame, shots, t, q=4):
        self.frame, self.q = frame, q
        self.H, self.W = frame.shape[:2]
        self.view = project(next(s for s in reversed(shots) if s.start <= t + 1e-6).spline(t))
        self.lay = np.zeros((self.H // q, self.W // q, 3), "f4")
        self.y, self.x = np.mgrid[0:self.H // q, 0:self.W // q]

    def at(self, points):
        p = np.c_[np.asarray(points, float), np.ones(len(points))] @ self.view[3].T
        w = np.maximum(p[:, 3], 1e-3)
        return np.stack(((p[:, 0] / w * 0.5 + 0.5) * self.W, (0.5 - p[:, 1] / w * 0.5) * self.H), 1), p[:, 3]

    def add(self, mask, colour, gain):
        self.lay += mask[..., None].astype("f4") * np.array(colour[::-1], "f4") * float(gain)

    def glow(self, p, r, colour, gain):
        (c,), (d,) = self.at([p])
        if d < 0.5:
            return
        px = r * self.H / (2 * self.view[2] * d) / self.q
        self.add(np.exp(-(((self.x - c[0] / self.q) ** 2 + (self.y - c[1] / self.q) ** 2) / (px * px))), colour, gain)

    def beam(self, p, d, length, r0, r1, colour, gain):
        """A cone of light with soft edges that fades along its way."""
        side = np.cross(d, self.view[1][:, 2])
        side /= np.linalg.norm(side)
        n = 26
        for soft, k in ((1.0, 0.45), (0.62, 0.35), (0.3, 0.3)):
            im = np.zeros(self.lay.shape[:2], "f4")
            for i in range(n):
                a, b = i / n, (i + 1) / n
                e0, e1 = p + d * length * a, p + d * length * b
                w0, w1 = side * lerp(r0, r1, a) * soft, side * lerp(r0, r1, b) * soft
                xy, depth = self.at([e0 - w0, e0 + w0, e1 + w1, e1 - w1])
                if depth.min() < 0.6:
                    break
                cv.fillConvexPoly(im, np.round(np.clip(xy, -9e4, 9e4) / self.q * 16).astype("i4"), float((1 - a) ** 1.15), cv.LINE_AA, 4)
            self.add(cv.GaussianBlur(im, (0, 0), 7 * soft + 2), colour, gain * k)

    def rays(self, p, colour, gain, n=9, turn=0.0, reach=0.9):
        """Soft sun rays round a point of the picture."""
        (c,), _ = self.at([p])
        dx, dy = self.x - c[0] / self.q, self.y - c[1] / self.q
        a, d = np.arctan2(dy, dx), np.hypot(dx, dy) / (self.W / self.q)
        k = (0.5 + 0.5 * np.cos(n * a + turn)) ** 3 * (0.6 + 0.4 * np.cos(4 * a - 2 * turn))
        self.add(k * np.exp(-d / reach) * np.clip(d * 6, 0, 1), colour, gain)

    def band(self, p, high, colour, gain):
        """A strip of light along the horizon through the point p."""
        (c,), _ = self.at([p])
        self.add(np.exp(-((self.y - c[1] / self.q) / (self.H / self.q * high)) ** 2), colour, gain)

    def done(self, veil=None):
        if veil is not None:
            self.lay += np.array(veil[::-1], "f4")
        lay = cv.resize(np.minimum(self.lay, 1.6), (self.W, self.H), interpolation=cv.INTER_LINEAR)
        f = 1 - (1 - self.frame.astype("f4") / 255) * np.exp(-1.15 * lay)
        self.frame[:] = np.clip(f * 255, 0, 255)


_cache = {}


def font(size):
    f = ImageFont.truetype(str(Path(engine.__file__).parent / "fonts" / "Nunito.ttf"), round(size))
    f.set_variation_by_axes([900])
    return f


def line(text, size, fill, pill=None):
    """A text with a dark outline, or dark on a pill. RGBA floats."""
    key = (text, size, fill, pill)
    if key not in _cache:
        f, s = font(size), 0 if pill else round(size * 0.12)
        box = f.getbbox(text, stroke_width=s)
        px, py = (round(size * 0.62), round(size * 0.34)) if pill else (round(size * 0.4), round(size * 0.35))
        w, h = box[2] - box[0] + 2 * px, box[3] - box[1] + 2 * py
        im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d, at = ImageDraw.Draw(im), (px - box[0], py - box[1])
        if pill:
            d.rounded_rectangle((1, 1, w - 2, h - 2), h // 2, fill=pill)
        else:
            d.text((at[0], at[1] + size * 0.07), text, font=f, fill=(0, 0, 0, 200), stroke_width=s, stroke_fill=(0, 0, 0, 200))
            im = im.filter(ImageFilter.GaussianBlur(size * 0.06))
            d = ImageDraw.Draw(im)
        d.text(at, text, font=f, fill=fill, stroke_width=s, stroke_fill=(20, 16, 32, 255))
        if s:
            d.text(at, text, font=f, fill=fill)
        _cache[key] = np.asarray(im).astype("f4")
    return _cache[key]


def paste(frame, rgba, cx, cy, scale=1.0, alpha=1.0, left=False):
    """Put a picture by its centre, or by the middle of its left side."""
    H, W = frame.shape[:2]
    w, h = max(2, round(rgba.shape[1] * scale)), max(2, round(rgba.shape[0] * scale))
    im = cv.resize(rgba, (w, h), interpolation=cv.INTER_AREA) if scale != 1 else rgba
    x, y = round(cx if left else cx - w / 2), round(cy - h / 2)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x0 >= x1 or y0 >= y1 or alpha <= 0:
        return
    im, roi = im[y0 - y:y1 - y, x0 - x:x1 - x], frame[y0:y1, x0:x1]
    a = im[:, :, 3:] / 255 * alpha
    roi[:] = np.clip(roi + a * (im[:, :, 2::-1] - roi), 0, 255)
