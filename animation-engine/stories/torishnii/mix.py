"""The sound of the film: the voice, the music and the effects, all from ElevenLabs, mixed over the picture.

    python stories/torishnii/mix.py picture.mp4 film.mp4      (from the engine folder)

The voice keeps its own timing. The announcer goes through a loudspeaker filter. The music and the ambience step back
under every word. Files: voice.mp3 and sound/*.mp3.
"""

import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.signal import butter, fftconvolve, sosfilt

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
from engine.audio import ffmpeg  # noqa: E402

SR, LENGTH = 48000, 48.6
N = round(SR * LENGTH)


def load(path):
    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").reshape(-1, 2).astype(float)


def band(x, lo=None, hi=None, order=2):
    if lo:
        x = sosfilt(butter(order, lo, "high", fs=SR, output="sos"), x, axis=0)
    if hi:
        x = sosfilt(butter(order, hi, "low", fs=SR, output="sos"), x, axis=0)
    return x


def room(x, seconds=0.9, wet=0.25, seed=1):
    g = np.random.default_rng(seed)
    n = int(SR * seconds)
    ir = g.normal(size=(n, 2)) * np.exp(-6.5 * np.arange(n) / n)[:, None]
    ir = band(ir, 300, 4500)
    ir /= np.sqrt((ir**2).sum(0))
    return x + wet * np.stack([fftconvolve(x[:, i], ir[:, i])[: len(x)] for i in (0, 1)], 1)


def db(v):
    return 10 ** (v / 20)


def add(out, x, at, gain):
    i = round(at * SR)
    if i < 0:
        x, i = x[-i:], 0
    n = min(len(x), len(out) - i)
    if n > 0:
        out[i : i + n] += gain * x[:n]


def effect(name, level, fade=(0.004, 0.08), cut=None, start=None, lo=60, hi=None, pan=0.0):
    """One effect with its silence at the head cut off, its peak set to `level` dB."""
    x = load(HERE / "sound" / f"{name}.mp3")
    e = maximum_filter1d(np.abs(x).max(1), 480)
    first = int(np.argmax(e > 0.08 * e.max())) if start is None else int(start * SR)
    x = band(x[max(0, first - 240) :], lo, hi)
    if cut:
        x = x[: int(cut * SR)]
    x /= max(1e-9, np.abs(x).max())
    a, b = (max(1, int(f * SR)) for f in fade)
    b = min(b, len(x))
    x[:a] *= np.linspace(0, 1, a)[:, None]
    x[-b:] *= np.linspace(1, 0, b)[:, None] ** 1.5
    return x * db(level) * np.array([1 - max(0, pan), 1 + min(0, pan)])


# name, time in the film, peak in dB, options
CUES = [
    ("scrape", 0.0, -15, dict(cut=2.65, fade=(0.02, 0.2), start=0.35)),
    ("pigeons", 0.35, -17, {}),
    ("cat", 0.72, -17, dict(pan=0.25)),
    ("chime", 2.42, -16, {}),
    ("flip", 3.92, -15, dict(cut=0.7)),
    ("sigh", 6.5, -17, dict(pan=0.3)),
    ("rug", 8.3, -12, dict(pan=-0.2)),
    ("pull", 13.0, -20, {}),
    ("pull", 17.78, -16, dict(pan=-0.3)),
    ("lamp", 18.5, -9, dict(pan=-0.3)),
    ("fall", 18.72, -20, dict(cut=0.55, pan=0.3)),
    ("fridge", 19.27, -7, dict(pan=0.25)),
    ("catscare", 19.4, -16, dict(pan=-0.2)),
    ("door", 19.95, -19, dict(pan=0.3)),
    ("chime", 20.12, -19, dict(cut=1.2)),
    ("flip", 22.08, -14, dict(cut=0.7)),
    ("creak", 22.6, -16, {}),
    ("tea", 24.4, -21, dict(pan=-0.2)),
    ("pigeons", 24.85, -21, {}),
    ("pigeons", 36.4, -22, {}),
    ("chime", 27.12, -19, dict(cut=1.2)),
    ("flip", 28.82, -14, dict(cut=0.7)),
    ("door", 31.15, -16, dict(pan=0.35)),
    ("tree", 32.24, -12, dict(pan=0.3)),
    ("soup", 33.1, -22, dict(cut=2.4, fade=(0.3, 0.5))),
    ("ladle", 33.62, -16, {}),
    ("horn", 34.95, -13, dict(pan=0.35)),
    ("arrive", 35.35, -10, dict(pan=0.25)),
    ("run", 37.05, -13, dict(cut=2.6, fade=(0.1, 0.5))),
    ("slurp", 40.0, -16, {}),
    ("cat", 41.05, -21, dict(pan=-0.3)),
    ("creak", 44.4, -26, dict(cut=0.6)),
    ("paper", 45.9, -13, dict(pan=0.3)),
    ("flip", 47.2, -15, dict(cut=0.6)),
    ("boing", 47.98, -14, {}),
]
AIR = [  # name, from, to, peak
    ("day", 0.0, 22.6, -31),
    ("crickets", 21.4, 29.0, -33),
    ("wind", 27.6, 48.6, -29),
    ("depart", 44.5, 48.6, -27),
]


def voice(words):
    x = load(HERE / "voice.mp3")[:N]
    x = np.pad(x, ((0, N - len(x)), (0, 0)))
    x = band(x, 75)
    speaker = np.zeros(N)
    for w in words:
        if w.get("who") == "dyktor":
            speaker[int((w["s"] - 0.06) * SR) : int((w["e"] + 0.12) * SR)] = 1
    speaker = gaussian_filter1d(speaker, 0.012 * SR)[:, None]
    horn = band(x, 420, 3300, 3)
    horn = np.tanh(3.2 * horn / max(1e-9, np.abs(horn).max())) * 0.30
    horn = room(horn * speaker, 1.0, 0.33)
    dry = x * (1 - speaker)
    # The same loudness for every line.
    lines = {}
    for w in words:
        a, b = lines.get(w["line"], (w["s"], w["e"]))
        lines[w["line"]] = (min(a, w["s"]), max(b, w["e"]))
    both = dry + horn
    gain = np.ones(N)
    for a, b in lines.values():
        i, j = int(a * SR), int(b * SR)
        part = both[i:j].mean(1)
        loud = np.sqrt(np.mean(part[np.abs(part) > 0.01] ** 2))
        gain[max(0, i - 2000) : j + 5000] = np.clip(0.105 / loud, 0.4, 2.8)
    return both * gaussian_filter1d(gain, 0.01 * SR)[:, None]


def main(picture, film):
    words = json.loads((HERE / "words.json").read_text(encoding="utf-8"))
    talk = np.zeros(N)
    for w in words:
        talk[int(max(0, w["s"] - 0.1) * SR) : int((w["e"] + 0.18) * SR)] = 1
    talk = gaussian_filter1d(talk, 0.06 * SR)

    speech = voice(words)
    music = load(HERE / "sound" / "music.mp3")[:N]
    music = np.pad(music, ((0, N - len(music)), (0, 0)))
    music *= 0.105 / np.sqrt(np.mean(music**2))
    last = load(HERE / "sound" / "end_a.mp3")  # alone with the cat; its last note falls after the last word
    last *= 0.075 / np.sqrt(np.mean(last**2))
    swell = np.interp(np.arange(N) / SR, [0, 2.6, 19.2, 19.35, 19.9, 34.4, 35.4, 38.9, 39.3], [1.0, 0.9, 0.85, 0.4, 0.9, 0.85, 1.15, 1.1, 0])
    music *= swell[:, None]
    add(music, last, 39.5, 1.0)
    music = band(music, 50) * (1 - 0.72 * talk)[:, None]

    fx = np.zeros((N, 2))
    for name, at, level, options in CUES:
        add(fx, effect(name, level, **options), at, 1.0)
    fx *= (1 - 0.3 * talk)[:, None]
    air = np.zeros((N, 2))
    for name, a, b, level in AIR:
        x = effect(name, level, fade=(0.05, 0.1), start=0.2)
        n = int((b - a) * SR)
        x = np.concatenate([x] * (n // len(x) + 1))[:n]
        r = int(0.8 * SR)
        x[-r:] *= np.linspace(1, 0, r)[:, None]
        if a > 0:
            x[:r] *= np.linspace(0, 1, r)[:, None]
        add(air, x, a, 1.0)

    out = speech + music + fx + air
    tail = int(0.12 * SR)
    out[-tail:] *= np.linspace(1, 0, tail)[:, None]
    path = HERE / "out" / "mix.wav"
    path.parent.mkdir(exist_ok=True)
    for _ in range(3):  # loudness to -14 LUFS, then a soft limiter below -1.5 dBTP
        out *= db(-14 - loudness(out, path)[0])
        peak = maximum_filter1d(np.abs(out).max(1), int(0.006 * SR))
        ceiling = db(-2.0)
        out *= gaussian_filter1d(np.minimum(1, ceiling / np.maximum(peak, 1e-9)), 0.0015 * SR)[:, None]
    lufs, true_peak = loudness(out, path)
    share = lambda x: 20 * np.log10(np.sqrt(np.mean((x[talk > 0.9]) ** 2)))
    print(f"{lufs:.1f} LUFS, {true_peak:.1f} dBTP | under the words: voice {share(speech):.1f}, music {share(music):.1f}, effects {share(fx + air):.1f} dB")
    if picture:
        subprocess.run([ffmpeg(), "-v", "error", "-y", "-i", picture, "-i", str(path), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", film], check=True)


def loudness(x, path):
    pcm = np.clip(x, -4, 4).astype("<f4").tobytes()
    subprocess.run([ffmpeg(), "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", str(path)], input=pcm, check=True)
    log = subprocess.run([ffmpeg(), "-hide_banner", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    end = log[log.rindex("Summary:") :]
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", end)[1]), float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", end)[1])


if __name__ == "__main__":
    main(*(sys.argv[1:3] if len(sys.argv) > 2 else (None, None)))
