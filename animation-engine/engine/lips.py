"""Mouths that follow the voice.

    from engine.lips import Lips
    lips = Lips(__file__)                       # reads voice.mp3 and words.json next to scene.py

    def animate(m, t):
        face = lips(t, mood(t, [(0, "neutral"), (2, "happy")]), who="halia")
        pose(m, t, halia, ..., expression=face)

The voice opens the mouth: its loudness gives the opening, the letters of the current word give the shape (о and у round,
і and е wide, а open, м б п closed). A character moves the lips only on words that belong to it: words.json entries with
"who": "halia" (the script tools write them), or time spans given by hand: lips(t, mood, during=[(1.2, 3.4)]).
A narrator's words move nobody's lips.
"""

import json
import subprocess
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.signal import butter, sosfiltfilt

from .audio import ffmpeg
from .characters.presets import CHANNELS, face
from .core import ease

RATE = 120  # samples of the mouth per second, so motion blur gets its own in-between shapes
WIDE, ROUND, OPEN = set("іиеєїieyэы"), set("оуюёou"), set("аяa")
SHUT, HALF = set("мбпmbp"), set("вфvfw")


@lru_cache(8)
def _voice(path, stamp):
    sr = 16000
    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").astype(float), sr


def opening(x, sr):
    """0..1 at RATE: loudness of the speech band against its own recent peak, so the mouth shuts between syllables."""
    if len(x) < sr // 10:
        return np.zeros(2)
    x = sosfiltfilt(butter(2, [200, 3500], fs=sr, btype="band", output="sos"), x)
    hop = sr // RATE
    n = len(x) // hop + 1
    power = np.add.reduceat(np.r_[x, np.zeros(n * hop - len(x))] ** 2, np.arange(0, n * hop, hop)) / hop
    db = 10 * np.log10(gaussian_filter1d(power, RATE * 0.012) + 1e-9)
    loud = np.percentile(db, 97)
    if loud < -60:
        return np.zeros(n)
    level = np.clip((db - loud + 26) / 22, 0, 1)
    syllable = np.clip((db - maximum_filter1d(db, int(0.4 * RATE) | 1) + 13) / 12, 0, 1)
    e = np.where(db > loud - 28, 0.35 * level + 0.65 * syllable, 0)
    e = gaussian_filter1d(e, RATE * 0.03)
    return np.clip(e / max(0.35, np.percentile(e[e > 0.02], 95) if np.any(e > 0.02) else 1), 0, 1)


class Lips:
    def __init__(self, scene, words=None, voice="voice.mp3"):
        folder = Path(scene).resolve()
        folder = folder if folder.is_dir() else folder.parent
        self.words = json.loads((folder / "words.json").read_text(encoding="utf-8-sig")) if words is None else words
        path = folder / voice
        x, sr = _voice(str(path), path.stat().st_mtime_ns)
        self.open = opening(x, sr)
        self.spans = {}  # speaker: [start, end] of every phrase; a gap under 0.3 s stays inside the phrase
        for w in self.words:
            mine = self.spans.setdefault(w.get("who"), [])
            if mine and w["s"] - mine[-1][1] < 0.3:
                mine[-1][1] = w["e"]
            else:
                mine.append([w["s"], w["e"]])
        n = len(self.open)
        wide, weight, shut = np.zeros(n), np.zeros(n), np.zeros(n)
        for w in self.words:
            for ch, a, b in self._letters(w):
                i, j = int(a * RATE), max(int(a * RATE) + 1, int(np.ceil(b * RATE)))
                if ch in WIDE or ch in ROUND or ch in OPEN:
                    wide[i:j] += 0.8 if ch in WIDE else -0.9 if ch in ROUND else 0
                    weight[i:j] += 1
                elif ch in SHUT or ch in HALF:
                    shut[i:j] = np.maximum(shut[i:j], 1 if ch in SHUT else 0.55)
        # Vowel shapes flow into each other; closed lips are short.
        soft = gaussian_filter1d(weight, RATE * 0.045)
        self.wide = gaussian_filter1d(wide, RATE * 0.045) / np.maximum(soft, 0.15)
        shut = np.clip(gaussian_filter1d(shut, RATE * 0.026) * 1.45, 0, 1)
        # The last smoothing keeps every opening and closing at least three frames long.
        self.gap = gaussian_filter1d(self.open * (1 - 0.92 * shut), RATE * 0.026)

    @staticmethod
    def _letters(w):
        """Letters with times: exact ones from the voice service ("c"), otherwise spread over the word, vowels longer."""
        if w.get("c"):
            return [(c.lower(), a, b) for c, a, b in w["c"]]
        text = [c for c in w["w"].lower() if c.isalpha()]
        size = np.array([1.8 if c in WIDE | ROUND | OPEN else 1.0 for c in text])
        if not len(size):
            return []
        t = w["s"] + (w["e"] - w["s"]) * np.r_[0, np.cumsum(size)] / size.sum()
        return list(zip(text, t[:-1], t[1:]))

    def _at(self, track, t):
        return float(np.interp(t * RATE, np.arange(len(track)), track, 0, 0))

    def speaking(self, t, who=None, during=None):
        """0..1: does this character speak now. Eases in and out over an eighth of a second."""
        spans = during
        if spans is None:
            spans = self.spans.get(who, ()) if who is not None else ()
        return max((ease(a - 0.12, a + 0.02, t) * ease(b + 0.16, b, t) for a, b in spans), default=0.0)

    def __call__(self, t, expression="neutral", who=None, during=None, power=1.0):
        """An expression for pose(): the mood with a speaking mouth. The smile, the brows and the eyes stay from the mood."""
        on = self.speaking(t, who, during)
        base = dict(zip(CHANNELS, face(expression)))
        if on <= 0:
            return base
        t += 0.02  # lips shape a sound a moment before it is heard
        gap, wide = min(1.0, 1.12 * power * self._at(self.gap, t)), self._at(self.wide, t)
        talk = dict(
            mouthOpen=0.05 + 0.95 * gap * (1 - 0.22 * abs(wide)),
            mouthW=np.clip(0.62 * base["mouthW"] + 0.36 + (0.24 if wide > 0 else 0.42) * wide * (0.35 + 0.65 * gap), 0.42, 1.4),
            mouthCurve=0.65 * base["mouthCurve"],
            teeth=max(0.5 * base["teeth"], 0.75 * max(0, wide) * gap),
            browY=base["browY"] + 0.007 * gap,
        )
        return {**base, **{k: base[k] + (float(v) - base[k]) * on for k, v in talk.items()}}
