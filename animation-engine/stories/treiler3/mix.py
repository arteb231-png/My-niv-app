"""The sound of the film: the voice, the music and the effects, all from ElevenLabs, mixed over the picture.

    python stories/treiler3/mix.py picture.mp4 film.mp4      (from the engine folder)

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

SR, LENGTH = 48000, 43.6  # the length of scene.py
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
    ("quill", 0.0, -11, dict(cut=1.9, fade=(0.01, 0.3), pan=0.1)),
    ("run", 0.0, -20, dict(cut=1.9, fade=(0.01, 0.4), pan=0.2)),
    ("kids", 0.25, -20, dict(cut=1.2, fade=(0.03, 0.4), pan=0.3)),
    ("slide", 1.9, -15, dict(cut=0.4, pan=0.2)),
    ("whoosh", 2.25, -14, dict(pan=0.2)),
    ("land", 2.5, -16, dict(pan=0.2)),
    *[("boing", 2.75 + 0.42 * i, -21, {}) for i in range(2)],
    ("record", 4.25, -15, dict(cut=0.5)),
    ("whoosh", 5.05, -15, dict(pan=0.2)),
    ("ring", 5.3, -18, dict(cut=0.6, fade=(0.01, 0.2))),
    ("pop", 5.62, -15, dict(pan=-0.1)),
    ("pop", 6.0, -15, dict(pan=-0.1)),
    ("slam", 6.78, -9, {}),
    ("whoosh", 7.05, -14, dict(pan=0.2)),
    ("thud", 7.4, -14, {}),
    ("paper", 8.55, -12, {}),
    ("bells", 9.0, -20, dict(cut=0.7)),
    ("record", 9.72, -16, dict(cut=0.5)),
    ("whoosh", 10.65, -16, dict(pan=0.3)),
    ("door", 10.75, -12, dict(pan=-0.2)),
    ("land", 11.02, -13, dict(pan=-0.1)),
    ("land", 11.16, -14, dict(pan=0.2)),
    ("thud", 11.3, -13, {}),
    ("clink", 11.42, -15, dict(pan=0.2)),
    ("land", 11.55, -14, dict(pan=-0.3)),
    ("sigh", 12.05, -19, dict(cut=0.9, fade=(0.03, 0.3))),
    ("gasp", 13.05, -15, dict(pan=-0.3)),
    *[("whoosh", a - 0.14, -17, dict(cut=0.3, pan=-0.2)) for a in (13.62, 13.98, 14.34)],
    *[("knock", a, -11, dict(cut=0.2, pan=-0.3)) for a in (13.62, 13.98, 14.34)],
    ("bells", 13.7, -19, dict(cut=0.7, pan=-0.3)),
    ("zoom", 14.42, -16, dict(pan=-0.2)),
    ("boing", 15.35, -19, dict(pan=-0.2)),
    ("chime", 16.0, -13, {}),
    *[("pop", 16.62 + 0.115 * i, -13, dict(pan=-0.3 + 0.2 * i)) for i in range(4)],
    ("strain", 16.7, -20, dict(cut=0.5)),
    ("zoom", 17.3, -16, dict(pan=0.2)),
    *[("lock", 17.6 + 0.12 * i, -13, dict(cut=0.25, pan=0.1 * (-1) ** i)) for i in range(5)],
    *[("click", 18.16 + 0.09 * i, -13, dict(pan=-0.3 + 0.15 * i)) for i in range(5)],
    ("whoosh", 18.5, -14, dict(pan=-0.3)),
    ("slam", 18.94, -10, dict(pan=-0.2)),
    ("creak", 19.3, -20, dict(cut=0.4, pan=-0.4)),
    ("siren", 19.8, -17, dict(cut=0.7, fade=(0.02, 0.3))),
    ("run", 19.98, -17, dict(cut=0.5, pan=-0.4)),
    ("zoom", 20.38, -16, dict(pan=0.2)),
    ("ring", 20.5, -17, dict(cut=0.5, fade=(0.01, 0.2), pan=0.2)),
    ("angry", 20.75, -20, dict(cut=1.1, fade=(0.02, 0.4), pan=0.2)),
    ("whoosh", 23.0, -13, dict(pan=0.1)),
    ("slam", 23.3, -9, dict(pan=0.2)),
    *[("pop", 23.92 + 0.15 * i, -13, dict(pan=0.2)) for i in range(3)],
    ("creak", 24.48, -18, dict(cut=0.35, pan=0.2)),
    ("smash", 24.84, -11, dict(cut=0.7, pan=0.2)),
    ("knock", 25.42, -10, dict(cut=0.4)),
    ("cheer", 25.45, -21, dict(cut=0.7, fade=(0.03, 0.4))),
    ("coins", 26.27, -15, dict(cut=1.2)),
    ("scooter", 26.35, -17, dict(cut=1.2, fade=(0.02, 0.5), pan=0.3)),
    ("fall", 26.9, -20, dict(cut=0.6)),
    ("whoosh", 27.75, -14, dict(pan=0.2)),
    ("clink", 29.55, -13, {}),
    ("sigh", 30.15, -18, dict(cut=0.8, fade=(0.03, 0.3), pan=-0.2)),
    ("sparkle", 31.2, -14, {}),
    ("cheer", 31.25, -20, dict(cut=0.8, fade=(0.03, 0.4))),
    ("fall", 32.05, -19, dict(cut=0.38)),
    ("thud", 32.44, -11, {}),
    ("whoosh", 32.88, -14, {}),
    ("lamp", 33.3, -17, {}),
    *[("clink", a, -18, dict(pan=p)) for a, p in ((33.9, -0.3), (34.35, 0.3), (34.95, 0.0))],
    ("laugh", 33.6, -21, dict(cut=1.2, fade=(0.05, 0.5))),
    ("magnify", 35.45, -15, {}),
    ("gasp", 36.3, -16, dict(pan=0.2)),
    ("pop", 36.85, -12, dict(pan=0.2)),
    *[("boing", a, -18, dict(pan=p)) for a, p in ((37.03, -0.1), (37.33, 0.2))],
    ("clink", 38.5, -12, {}),
    ("whoosh", 38.6, -17, {}),
    ("creak", 40.0, -16, dict(cut=0.5, pan=0.3)),
    ("whoosh", 40.55, -17, {}),
    ("slide", 42.4, -16, dict(cut=0.4, pan=0.3)),
    ("pop", 42.97, -12, dict(pan=0.3)),
    ("twang", 43.02, -12, {}),
]
AIR = [  # name, from, to, peak
    ("day", 0.0, 33.0, -33),
    ("crickets", 33.0, 43.6, -27),
    ("heartbeat", 39.95, 40.65, -17),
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
    # A stop on "Ні" and on the dead chat; softer with the coffee; almost nothing while the whole table looks at the brother.
    swell = np.interp(np.arange(N) / SR, [0, 6.72, 6.8, 7.0, 7.1, 24.4, 24.5, 24.95, 25.05, 29.9, 30.3, 32.8, 33.0, 38.5, 38.7, 40.6, 40.8, 43.6], [1, 1, 0.15, 0.15, 1, 1, 0.12, 0.12, 1, 1, 0.6, 0.6, 1, 1, 0.2, 0.2, 0.85, 1])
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
