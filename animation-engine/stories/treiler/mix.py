"""The sound of the film: the voice, the music and the effects, all from ElevenLabs, mixed over the picture.

    python stories/treiler/mix.py picture.mp4 film.mp4      (from the engine folder)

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

SR, LENGTH = 48000, 46.3  # the length of scene.py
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
    ("strain", 0.05, -17, {}),  # the armchair with the owner
    ("run", 0.0, -20, dict(cut=2.4, fade=(0.01, 0.4))),
    ("kids", 0.0, -22, dict(cut=1.7, fade=(0.01, 0.6), pan=-0.3)),
    ("thud", 2.46, -9, {}),
    ("creak", 2.6, -18, dict(pan=0.2)),
    ("whoosh", 3.1, -14, {}),
    ("paper", 3.58, -13, dict(pan=0.2)),
    ("pop", 4.52, -14, {}),
    ("scroll", 7.5, -17, dict(cut=0.8, pan=0.2)),
    ("sparkle", 8.1, -17, dict(pan=0.2)),
    ("boing", 9.38, -13, {}),
    ("thud", 9.8, -17, {}),
    ("pop", 9.72, -15, dict(pan=-0.2)),
    ("land", 10.44, -14, dict(pan=-0.2)),
    ("coins", 10.6, -14, dict(cut=1.3, pan=-0.2)),
    ("chime", 11.5, -17, {}),
    ("pop", 12.36, -15, dict(pan=0.2)),
    ("papers", 13.15, -16, dict(cut=0.9)),
    ("click", 14.72, -13, {}),
    ("whoosh", 15.12, -13, {}),
    ("pop", 15.68, -15, dict(pan=-0.2)),
    ("boing", 16.0, -18, dict(pan=0.2)),
    ("pop", 16.72, -15, dict(pan=-0.3)),
    ("pop", 16.88, -15, dict(pan=0.3)),
    ("pop", 17.04, -15, dict(pan=-0.1)),
    ("pop", 17.2, -15, dict(pan=0.2)),
    ("fall", 17.95, -20, dict(pan=-0.2)),
    ("crash", 18.32, -9, dict(cut=0.9, pan=-0.2)),
    ("bells", 18.9, -12, {}),
    ("cheer", 18.95, -20, dict(cut=1.0, fade=(0.03, 0.4))),
    ("whoosh", 19.42, -14, {}),
    ("chime", 19.8, -20, {}),
    ("fall", 20.42, -18, {}),
    ("cloth", 20.86, -9, {}),
    ("thud", 20.87, -13, {}),
    ("twang", 21.2, -17, {}),
    ("whoosh", 21.55, -16, {}),
    ("paper", 21.72, -13, {}),
    ("slide", 22.0, -18, dict(cut=0.6, pan=0.2)),
    ("patter", 22.8, -15, dict(cut=1.5, fade=(0.01, 0.4), pan=-0.2)),
    ("zoom", 22.85, -17, {}),
    ("pop", 23.26, -13, dict(pan=0.2)),
    ("pop", 23.62, -13, dict(pan=-0.2)),
    ("whoosh", 24.25, -14, {}),
    ("flip", 24.9, -15, {}),
    ("run", 24.8, -21, dict(cut=2.2, fade=(0.05, 0.6))),
    ("kids", 24.85, -19, dict(cut=2.0, fade=(0.03, 0.7))),
    ("flip", 25.86, -15, {}),
    ("sparkle", 26.28, -17, dict(pan=0.2)),
    ("cloth", 27.6, -14, {}),
    ("click", 28.05, -12, dict(pan=-0.2)),
    ("click", 28.47, -12, dict(pan=0.2)),
    ("record", 29.2, -12, {}),  # "I refused"
    ("thud", 29.5, -17, {}),
    ("tape", 29.9, -14, dict(pan=0.2)),
    ("pop", 30.62, -15, {}),
    ("boing", 31.95, -17, dict(pan=-0.2)),
    ("gasp", 31.75, -18, dict(pan=0.2)),
    ("sting", 33.2, -17, dict(cut=0.9)),
    ("groan", 33.35, -19, dict(cut=1.6)),
    ("ring", 35.36, -13, dict(cut=0.62)),
    ("lamp", 35.2, -17, {}),
    ("click", 35.93, -15, {}),
    ("papers", 36.82, -20, dict(cut=0.6)),
    ("pop", 37.05, -15, dict(pan=-0.2)),
    ("zoom", 38.12, -13, {}),
    ("kids", 38.6, -20, dict(fade=(0.1, 0.9), pan=0.2)),
    *[("boing", 38.55 + 0.72 * i, -21, dict(pan=0.2)) for i in range(6)],
    ("whoosh", 41.42, -17, {}),
    ("heartbeat", 41.9, -14, dict(cut=1.5, fade=(0.02, 0.3))),
    ("whoosh", 43.2, -19, {}),
    ("bells", 44.18, -14, dict(cut=0.9)),
    ("sparkle", 44.2, -18, {}),
    ("whoosh", 44.98, -13, dict(pan=-0.2)),  # the key flies to the brother
    ("clink", 45.25, -13, dict(pan=-0.3)),
    ("thud", 45.14, -14, {}),
    ("twang", 45.72, -12, {}),
]
AIR = [  # name, from, to, peak
    ("day", 0.0, 3.3, -30),
    ("day", 15.3, 19.6, -30),
    ("crickets", 35.1, 46.3, -31),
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
    # The tune is 1.3 s shorter than the film: its last bars come again under the last line.
    if len(music) < N:
        beat = round(SR * 60 / 116)
        back = beat * 4 * int(np.ceil((N - len(music)) / (beat * 4)))
        cut = round(35.0 * SR)
        fade = round(0.03 * SR)
        a, b = music[: cut + fade].copy(), music[cut - back :].copy()
        a[-fade:] *= np.linspace(1, 0, fade)[:, None]
        b[:fade] *= np.linspace(0, 1, fade)[:, None]
        long = np.zeros((cut + len(b), 2))
        long[: len(a)] += a
        long[cut:] += b
        music = long[:N]
    music = np.pad(music, ((0, N - len(music)), (0, 0)))
    music = band(music, 50)
    on = talk > 0.9
    rms = lambda x: np.sqrt(np.mean(x[on] ** 2))
    # A stop on the refusal and a softer evening; the level itself never comes nearer than MUSIC to the voice.
    swell = np.interp(np.arange(N) / SR, [0, 29.15, 29.22, 29.9, 30.0, 35.0, 35.6, 41.3, 41.6, 43.2, 43.5, 46.0, 46.3], [1, 1, 0.12, 0.12, 1, 1, 0.85, 0.85, 0.45, 0.45, 0.9, 1, 1])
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
