"""The sound of the film: the voice, the music and the effects, all from ElevenLabs, mixed over the picture.

    python stories/syr/mix.py picture.mp4 film.mp4      (from the engine folder)

The voice keeps its own timing. The music and the ambience step back
under every word. Files: voice.mp3 and sound/*.mp3.
"""

import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.signal import butter, sosfilt

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
from engine.audio import ffmpeg  # noqa: E402

SR, LENGTH = 48000, 35.9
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
    ("gate", 0.0, -13, {}),
    ("panic", 0.05, -19, dict(cut=3.6, fade=(0.01, 0.9))),
    ("run", 0.1, -20, dict(cut=3.2, fade=(0.01, 0.6))),
    ("pigeons", 1.45, -18, dict(pan=-0.2)),
    ("run", 2.4, -22, dict(cut=3.6, pan=0.25)),
    ("whistle", 6.02, -20, dict(pan=-0.1)),
    ("smash", 7.42, -10, dict(pan=-0.1)),
    ("spin", 7.55, -17, dict(pan=-0.3)),
    ("market", 9.93, -10, {}),
    ("splat", 10.25, -15, dict(pan=0.3)),
    ("splat", 10.62, -17, dict(pan=-0.3)),
    ("pigeons", 11.6, -20, dict(pan=0.2)),
    ("net", 12.6, -14, {}),
    ("twang", 15.4, -12, {}),
    ("slide", 15.75, -17, dict(cut=2.4, pan=0.2)),
    ("run", 16.0, -23, dict(cut=2.6, pan=0.2)),
    ("brake", 18.6, -14, {}),
    ("strain", 18.95, -14, dict(pan=-0.2)),
    ("pop", 19.83, -12, {}),
    ("patter", 20.35, -18, dict(cut=2.45)),
    ("slide", 20.4, -22, dict(cut=2.4)),
    ("scooter", 22.4, -16, dict(cut=1.2, pan=0.2)),
    ("launch", 23.5, -13, {}),
    ("flight", 23.75, -18, dict(cut=1.5)),
    ("splash", 24.92, -13, dict(pan=0.1)),
    ("splash", 25.04, -16, dict(pan=-0.3)),
    ("land", 25.29, -9, {}),
    ("scooter", 25.4, -19, dict(cut=2.4, pan=0.2)),
    ("patter", 25.8, -23, dict(cut=2.4, pan=-0.2)),
    ("pigeons", 26.0, -23, dict(pan=-0.3)),
    ("scooter", 28.0, -21, dict(cut=2.4, pan=0.2)),
    ("rope", 29.98, -14, dict(pan=0.3)),
    ("slice", 30.52, -9, {}),
    ("plops", 30.95, -14, {}),
    ("splat", 31.35, -20, dict(pan=-0.3)),
    ("bite", 32.15, -14, dict(pan=0.1)),
    ("cheer", 32.2, -23, dict(cut=2.4, fade=(0.2, 0.8), pan=-0.2)),
    ("cheer", 34.6, -21, dict(cut=1.3, fade=(0.3, 0.3), pan=-0.2)),
]
AIR = [  # name, from, to, peak: the cheese on the stones
    ("rumble", 0.0, 7.45, -19),
    ("rumble", 7.5, 18.75, -19),
    ("rumble", 20.1, 23.62, -19),
    ("rumble", 25.3, 30.65, -18),
]


def voice(words):
    x = load(HERE / "voice.mp3")[:N]
    x = np.pad(x, ((0, N - len(x)), (0, 0)))
    x = band(x, 75)
    # The same loudness for every line.
    lines = {}
    for w in words:
        a, b = lines.get(w["line"], (w["s"], w["e"]))
        lines[w["line"]] = (min(a, w["s"]), max(b, w["e"]))
    gain = np.ones(N)
    for a, b in lines.values():
        i, j = int(a * SR), int(b * SR)
        part = x[i:j].mean(1)
        loud = np.sqrt(np.mean(part[np.abs(part) > 0.01] ** 2))
        gain[max(0, i - 2000) : j + 5000] = np.clip(0.105 / loud, 0.4, 2.8)
    return x * gaussian_filter1d(gain, 0.01 * SR)[:, None]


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
    swell = np.interp(np.arange(N) / SR, [0, 18.6, 18.8, 19.8, 20.0, 23.5, 25.3, 30.5, 31.3, 32.2, 34.2, 35.72, 35.9], [1.1, 1.0, 0.6, 0.6, 1.1, 1.1, 1.1, 1.1, 0.9, 0.75, 0.8, 1.2, 1.3])
    music *= swell[:, None]
    music = band(music, 50) * (1 - 0.74 * talk)[:, None]

    fx = np.zeros((N, 2))
    for name, at, level, options in CUES:
        add(fx, effect(name, level, **options), at, 1.0)
    fx *= (1 - 0.3 * talk)[:, None]
    air = np.zeros((N, 2))
    for name, a, b, level in AIR:
        x = effect(name, level, fade=(0.05, 0.1), start=0.2)
        n = int((b - a) * SR)
        x = np.concatenate([x] * (n // len(x) + 1))[:n]
        r = int(0.12 * SR)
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
