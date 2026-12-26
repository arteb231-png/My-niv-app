"""The sound of the film: the voice, the music and the effects, all from ElevenLabs, mixed over the picture.

    python stories/treiler2/mix.py picture.mp4 film.mp4      (from the engine folder)

The voice keeps its own timing. The music lies MUSIC dB under the voice: together with the softer places it sounds about 45 % quieter. Files: voice.mp3 and sound/*.mp3.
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

SR, LENGTH = 48000, 43.9  # the length of scene.py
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


MUSIC = -8.5  # the music against the voice while somebody speaks

# name, time in the film, peak in dB, options
CUES = [
    ("strain", 0.0, -13, dict(cut=1.6, fade=(0.004, 0.3), pan=-0.3)),
    ("run", 0.0, -20, dict(cut=1.9, fade=(0.01, 0.4), pan=0.2)),
    ("lock", 0.95, -11, dict(pan=-0.2)),
    ("whoosh", 1.95, -12, {}),
    ("angry", 2.45, -20, dict(cut=1.2, fade=(0.02, 0.4), pan=-0.3)),
    ("pop", 3.55, -13, dict(pan=0.2)),
    ("boing", 4.0, -19, dict(pan=0.2)),
    ("chime", 4.5, -14, {}),
    ("whoosh", 4.98, -14, dict(pan=-0.3)),
    ("patter", 5.35, -13, dict(cut=0.5, pan=-0.3)),
    ("pop", 5.98, -15, dict(pan=-0.4)),
    ("pop", 6.12, -15, dict(pan=-0.3)),
    ("pop", 6.26, -15, dict(pan=-0.2)),
    ("bells", 7.42, -17, dict(cut=0.8)),
    ("boing", 7.44, -17, dict(pan=0.2)),
    ("scooter", 7.62, -16, dict(cut=1.4, fade=(0.02, 0.5), pan=0.2)),
    ("run", 8.0, -16, dict(cut=1.3, fade=(0.05, 0.3), pan=-0.3)),
    ("whoosh", 9.15, -14, {}),
    ("brake", 9.72, -15, {}),
    ("thud", 9.87, -11, {}),
    ("steps", 10.3, -19, dict(cut=1.4, pan=-0.2)),
    ("whoosh", 10.45, -17, {}),
    ("horn", 10.71, -18, dict(cut=0.4, fade=(0.01, 0.15))),
    ("thud", 10.75, -15, {}),
    ("brake", 11.55, -17, dict(pan=0.2)),
    ("gasp", 11.75, -16, {}),
    ("whoosh", 12.15, -12, {}),
    ("strain", 12.6, -19, dict(cut=0.5)),
    ("fall", 12.98, -21, dict(cut=0.4)),
    ("crash", 13.4, -10, dict(cut=0.8)),
    ("kids", 13.45, -19, dict(cut=1.0, fade=(0.03, 0.4), pan=0.3)),
    ("knock", 13.62, -10, dict(cut=0.55, pan=0.1)),
    ("door", 14.02, -13, {}),
    ("sting", 15.4, -20, dict(cut=0.8)),
    ("boing", 16.75, -19, {}),
    ("slide", 16.95, -19, dict(cut=0.4, pan=-0.4)),
    ("groan", 17.4, -20, dict(cut=0.9, pan=-0.4)),
    ("pop", 19.12, -13, dict(pan=0.2)),
    ("flip", 19.35, -15, dict(pan=0.2)),
    ("bells", 19.5, -16, dict(cut=0.8)),
    ("whoosh", 20.25, -17, {}),
    ("slam", 21.5, -6, {}),
    ("clink", 21.62, -15, {}),
    ("pop", 22.15, -14, {}),
    *[("click", 22.25 + 0.13 * i, -15, dict(pan=0.2)) for i in range(3)],
    ("creak", 23.0, -17, dict(cut=0.5, pan=-0.4)),
    ("whoosh", 24.2, -15, {}),
    ("boing", 24.3, -13, dict(pan=0.2)),
    ("whoosh", 25.6, -14, {}),
    ("horn", 25.95, -15, dict(cut=0.5, fade=(0.01, 0.15), pan=-0.3)),
    ("brake", 26.4, -14, {}),
    ("bells", 27.4, -15, dict(cut=1.0)),
    ("cheer", 27.35, -20, dict(cut=0.9, fade=(0.03, 0.4))),
    ("siren", 28.0, -15, dict(cut=1.6, fade=(0.05, 0.6), pan=0.3)),
    ("brake", 28.7, -17, dict(pan=0.3)),
    ("land", 29.33, -15, {}),
    ("scroll", 29.7, -13, dict(cut=0.6, pan=-0.2)),
    ("sparkle", 30.9, -15, {}),
    ("door", 31.28, -13, {}),
    ("land", 31.8, -14, dict(pan=-0.2)),
    ("paper", 31.95, -13, dict(pan=-0.2)),
    ("coins", 32.6, -13, dict(cut=1.4)),
    ("record", 33.95, -17, dict(cut=0.6)),
    ("zoom", 34.4, -14, {}),
    ("quill", 35.2, -16, dict(cut=0.9)),
    *[("pop", a, -20, {}) for a in (35.75, 36.05)],
    ("whoosh", 36.4, -14, {}),
    ("magnify", 36.75, -13, {}),
    ("whoosh", 37.95, -16, {}),
    ("record", 38.35, -11, {}),
    ("whoosh", 39.0, -15, dict(pan=-0.2)),
    ("boing", 39.35, -18, dict(pan=-0.2)),
    ("run", 40.85, -18, dict(cut=0.5, pan=-0.4)),
    ("kids", 40.95, -18, dict(cut=1.2, fade=(0.03, 0.5), pan=-0.4)),
    ("scroll", 41.25, -13, dict(cut=0.5, pan=-0.3)),
    ("land", 41.98, -14, {}),
    ("lock", 42.2, -12, {}),
    ("chime", 42.45, -18, {}),
    ("twang", 43.3, -11, {}),
]
AIR = [  # name, from, to, peak
    ("day", 0.0, 43.9, -33),
    ("crickets", 5.3, 7.35, -19),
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
    music = band(music, 50)
    on = talk > 0.9
    rms = lambda x: np.sqrt(np.mean(x[on] ** 2))
    # Quiet while the family is quiet, a stop on "Ні"; the level itself never comes nearer than MUSIC to the voice.
    swell = np.interp(np.arange(N) / SR, [0, 5.0, 5.15, 7.3, 7.45, 38.1, 38.2, 38.95, 39.05, 43.9], [1, 1, 0.3, 0.3, 1, 1, 0.12, 0.12, 1, 1])
    music *= db(MUSIC) * rms(speech) / rms(music)
    music *= swell[:, None] * (1 + 0.25 * (1 - talk))[:, None]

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
