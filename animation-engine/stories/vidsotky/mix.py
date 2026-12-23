"""The film's sound: every voice, effect and note comes from ElevenLabs (sfx/, voice.mp3); this file only places them.
python mix.py -> .cache/mix.wav and a table: how far the voice stands above everything else in each phrase."""
import json, re, subprocess, sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfilt, sosfiltfilt

here = Path(__file__).resolve().parent
SR, L = 48000, 66.2
N = round(L * SR)
WORDS = json.loads((here / "words.json").read_text(encoding="utf-8"))
BOLTS = (49.86, 50.72, 51.95, 53.25, 54.62, 55.62, 56.5)
gain = lambda db: 10 ** (db / 20)
# quiet phrases that have to be heard: (from, to, dB)
LIFT = ((0.05, 0.97, 1.5), (16.60, 17.30, 2.0), (36.55, 38.15, 5.0), (40.9, 41.5, 1.5), (48.45, 49.22, 5.5), (52.65, 53.65, 2.0), (53.88, 54.45, 3.0), (54.66, 55.55, 2.0), (55.72, 56.82, 1.5), (60.80, 61.48, 3.0), (63.40, 65.30, 1.0))


@lru_cache(None)
def load(name):
    p = here / ("voice.mp3" if name == "voice" else f"sfx/{name}.mp3")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").reshape(-1, 2).astype(float)


def rms(x, sec):
    """Level in dB of a sliding window."""
    n = max(1, min(len(x), int(sec * SR)))
    c = np.cumsum(np.r_[0, (x**2).mean(1)])
    i = np.arange(0, max(1, len(x) - n + 1), max(1, n // 8))
    return 10 * np.log10((c[i + n] - c[i]) / n + 1e-12)


def passband(x, lo=None, hi=None, order=2):
    if lo:
        x = sosfilt(butter(order, lo, "highpass", fs=SR, output="sos"), x, axis=0)
    if hi:
        x = sosfilt(butter(order, hi, "lowpass", fs=SR, output="sos"), x, axis=0)
    return x


def fades(x, a, b):
    x = x.copy()
    for n, s in ((min(len(x), int(a * SR)), 1), (min(len(x), int(b * SR)), -1)):
        if n > 1:
            r = np.sin(np.linspace(0, np.pi / 2, n)) ** 1.5
            x[::s][:n] *= r[:, None]
    return x


class Desk:
    def __init__(self):
        self.lane = {k: np.zeros((N, 2)) for k in ("music", "bed", "fx")}

    def lay(self, lane, at, x, pan=0.0):
        """What starts before the film wraps to its end: the loop has no seam."""
        i = round(at * SR)
        x = x * np.sqrt([1 - max(0, pan), 1 + min(0, pan)])
        if i < 0:
            self.lane[lane][i:][: len(x)] += x[: min(-i, len(x))]
            x, i = x[-i:], 0
        x = x[: N - i]
        self.lane[lane][i : i + len(x)] += x

    def hit(self, name, at, level, on=0.0, cut=None, pan=0.0, fade=(0.002, 0.06), lane="fx", rev=False, **band):
        """One sound: the moment `on` of the file falls on `at`; `level` is the loudest tenth of a second."""
        x = load(name)
        a, b = cut or (0, len(x) / SR)
        x = x[int(a * SR) : int(b * SR)]
        x = fades(passband(x, **band), *fade)
        if rev:
            x = x[::-1]
        self.lay(lane, at - (on - a), x * gain(level - rms(x, 0.1).max()), pan)

    def bed(self, name, a, b, level, start=0.0, fade=(0.3, 0.3), auto=((0, 0),), lane="bed", **band):
        """A stretch of a longer sound, looped if it is too short; `level` is its usual loudness, `auto` moves it in dB."""
        x = passband(load(name), **band)
        n, k = round((b - a) * SR), round(start * SR)
        ref = np.median(rms(x[k : k + n] if k + n <= len(x) else x, 0.4))
        x = x[(k + np.arange(n)) % len(x)]
        t = a + np.arange(n) / SR
        x = x * gain(np.interp(t, [p[0] for p in auto], [p[1] for p in auto]))[:, None]
        self.lay(lane, a, fades(x, *fade) * gain(level - ref))


def programme():
    d = Desk()
    hit, bed = d.hit, d.bed
    # 1. the hook: full force from the first frame
    bed("theme", 0, 8.68, -17.5, fade=(0, 0.10), lane="music")
    bed("theme", 8.52, 10.5, -25, start=8.52, fade=(0.10, 1.3), lane="music", hi=320)
    hit("theme", 0, -21, on=0.0, cut=(0, 0.48), rev=True, fade=(0.004, 0.45), lane="music")
    hit("hit", 0.02, -13, on=0.05, hi=240)
    hit("torch", 0.31, -20, on=0.45, cut=(0.05, 1.2), pan=-0.35, hi=2600)
    up = ((0, 0), (4.4, 0), (5.7, -17), (8.05, -15), (8.5, 1), (99, 1))
    bed("angry", -0.5, 8.66, -28, start=9.5, fade=(0.45, 0.06), auto=up)
    bed("fire", -0.5, 8.66, -31, start=9.5, fade=(0.45, 0.06), auto=up)
    hit("lowbat", 2.33, -19, on=0.04)
    bed("height", 4.6, 8.4, -27, fade=(1.0, 0.25))
    hit("crow", 7.10, -17, cut=(0, 0.42), fade=(0.002, 0.10), pan=0.2)
    hit("crow", 7.88, -28, on=0.76, cut=(0.76, 1.30), fade=(0.004, 0.15), pan=0.3)
    hit("dive", 8.61, -15, on=1.0, cut=(0.46, 1.28), fade=(0.25, 0.06))
    # 2. yesterday
    bed("music", 8.62, 16.50, -20.5, start=8.62, fade=(0.02, 0.03), lane="music")
    bed("hall", 8.55, 16.50, -33, fade=(0.1, 0.04))
    hit("groan", 10.14, -21, on=1.16, cut=(0.85, 2.0), fade=(0.08, 0.3), lo=140)
    hit("crossbow", 12.16, -14)
    hit("tooth", 12.19, -17, on=0.16)
    for i, v in enumerate((-19, -23, -28)):
        hit("clink", 12.78 + 0.22 * i, v, on=0.28, cut=(0.26, 0.50), pan=0.2)
    hit("chess", 13.33, -13, on=0.01)
    hit("hit", 13.34, -20, on=0.05, hi=160)
    hit("visor", 13.90, -18, on=0.04, pan=0.3)
    hit("dive", 16.50, -16, on=1.0, cut=(0.62, 1.28), fade=(0.2, 0.06))
    # 3. the car park: the music of the place
    bed("muzak", 16.53, 19.32, -23, fade=(0.02, 0.05), lane="music", lo=260, hi=5200)
    bed("carpark", 16.53, 19.32, -35, start=2.90, fade=(0.03, 0.08))
    bed("sensor", 17.24, 18.30, -22, start=1.12, fade=(0.02, 0.01), lane="fx", lo=300)
    bed("sensor", 16.56, 17.24, -36, start=0.44, fade=(0.02, 0.02), lane="fx", lo=300)
    hit("out", 19.36, -18, on=0.78)
    # 4. three, two, one
    bed("music", 19.36, 32.0, -22, start=19.36, fade=(0.10, 0.6), lane="music")
    bed("fire", 19.36, 40.95, -32, fade=(0.15, 0.004))
    bed("murmur", 19.36, 40.95, -31, fade=(0.15, 0.004), auto=((32, 0), (33.5, -7), (38, -7), (38.6, 2)))
    bed("angry", 21.9, 32.6, -31, start=2.0, fade=(1.2, 1.5))
    hit("button", 20.04, -22)
    hit("gasp", 20.34, -20, on=0.80)
    hit("button", 21.90, -25)
    hit("lowbat", 22.45, -18, on=0.04)
    hit("hit", 25.62, -19, on=0.05, hi=220)
    hit("lowbat", 27.42, -18, on=0.04)
    hit("typing", 29.0, -26, on=0.10, cut=(0, 1.0), fade=(0.01, 0.1))
    hit("dial", 31.04, -20, on=0.28, cut=(0.26, 0.92), fade=(0.01, 0.02))
    hit("lowbat", 31.68, -18, on=0.04)
    bed("heart", 32.3, 40.95, -25, fade=(0.8, 0.004), auto=((32, 0), (36, 0), (40.9, 5)))
    hit("quill", 35.5, -26, on=1.2, fade=(0.2, 0.2), pan=0.2)
    bed("build", 35.55, 40.95, -21, fade=(0.5, 0.003), auto=((35.5, -6), (38.4, -1), (40.3, 0), (40.9, 4)), lane="music")
    hit("typing", 37.2, -25, on=0.85, cut=(0.25, 1.45), fade=(0.02, 0.05))
    hit("dive", 38.40, -17, on=1.0)
    bed("flood", 38.35, 40.95, -21, start=0.45, fade=(0.3, 0.003), auto=((38.4, -5), (40.4, -1), (40.9, 5)))
    hit("bridge", 39.75, -18, on=0.32, cut=(0.25, 1.45), fade=(0.01, 0.003), pan=-0.3)
    hit("off", 40.97, -23, on=0.10, fade=(0.02, 0.5))
    # 5. zero: nothing at all, then only a torch and a heart
    bed("fire", 42.25, 48.83, -27, start=3.0, fade=(1.2, 0.01), auto=((42, 0), (44.2, 0), (45, -6), (46, -3), (48, -12), (48.7, 0)))
    bed("heart", 42.1, 47.86, -27, start=0.6, fade=(1.4, 0.05), auto=((42, 0), (45.9, 0), (47.8, 4)))
    hit("torch", 43.25, -21, on=0.45, pan=0.2)
    hit("rope", 46.05, -28, on=0.78, cut=(0.5, 1.2))
    bed("height", 47.75, 48.75, -30, start=3.0, fade=(0.25, 0.10))
    hit("dive", 48.80, -29, on=0.93, cut=(0.35, 0.93), fade=(0.15, 0.01))
    hit("sizzle", 48.83, -17, on=0.0, lo=900)
    bed("fire", 49.15, 50.6, -29, start=1.0, fade=(0.3, 0.8))
    bed("rain", 49.35, 57.35, -26, fade=(0.65, 0.55))
    for i, (t, v) in enumerate(zip(BOLTS, (-10, -21, -17, -19, -21, -25, -18))):
        hit("thunder", t - 0.04, v, on=0.24, cut=(0.15, 6.0 if i in (0, 2, 6) else 2.2), fade=(0.01, 1.4), pan=(-0.2, 0.4, -0.5, 0.3, 0.4, -0.4, 0.3)[i])
    # 6. everybody runs
    bed("theme", 51.55, 57.25, -18, fade=(0.0, 0.60), lane="music")
    hit("hit", 51.56, -15, on=0.05)
    bed("running", 51.5, 57.2, -28, fade=(0.3, 0.5))
    bed("angry", 51.4, 57.0, -33, start=4.0, fade=(0.3, 0.6))
    bed("bell", 52.35, 57.1, -29, fade=(0.02, 0.6))
    bed("flood", 53.0, 57.2, -28, start=1.5, fade=(1.2, 0.6))
    # 7. morning
    bed("dawn", 56.9, 65.62, -31, fade=(0.6, 0.35))
    bed("music", 57.30, 63.35, -24.5, start=57.30, fade=(0.25, 0.5), lane="music")
    bed("fire", 58.9, 63.6, -33, start=5.0, fade=(0.9, 0.8))
    hit("kneel", 60.42, -22, on=0.46)
    hit("button", 63.84, -20)
    hit("button", 64.84, -19)
    bed("heart", 64.2, 65.70, -31, start=0.6, fade=(0.8, 0.02))
    hit("riser", 65.68, -22, on=2.10, cut=(0.2, 2.10), fade=(0.9, 0.004), lane="music")
    hit("on", 65.72, -15, on=0.10, cut=(0.06, 0.56), fade=(0.004, 0.25))
    hit("hit", 65.74, -21, on=0.05, cut=(0, 0.48), fade=(0.002, 0.3), hi=200)
    return d


def spoken():
    x = load("voice")[:N]
    x = np.vstack([x, np.zeros((N - len(x), 2))])
    x = passband(x, lo=75)
    x = x + 0.38 * passband(x, lo=3200) + 0.10 * passband(x, lo=110, hi=240)  # presence and a little chest
    g = np.zeros(N)
    for a, b, db in LIFT:
        g[int((a - 0.03) * SR) : int((b + 0.08) * SR)] = db
    x = x * gain(uniform_filter1d(g, int(0.05 * SR)))[:, None]
    return x * gain(-14.6 - np.percentile(rms(x, 0.4), 88))


def envelope(v):
    """0..1: where the voice is, a little early, slow to let go."""
    e = np.abs(v).mean(1)
    e = uniform_filter1d(e, int(0.03 * SR))
    k = np.clip((20 * np.log10(e + 1e-6) + 46) / 14, 0, 1)
    k = maximum_filter1d(k, int(0.30 * SR), origin=0)
    return uniform_filter1d(k, int(0.16 * SR))


def meter(x):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "ebur128=peak=true", "-f", "null", "-"], input=x.astype("<f4").tobytes(), capture_output=True)
    s = p.stderr.decode(errors="replace")
    return float(re.findall(r"I:\s+(-?[.\d]+) LUFS", s)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", s)[-1])


def limit(x, top):
    """Look-ahead limiter: the gain is ready before the peak."""
    p = np.abs(x).max(1)
    n = int(0.004 * SR)
    g = np.minimum(1, top / np.maximum(maximum_filter1d(p, 2 * n + 1), 1e-9))
    g = -maximum_filter1d(-g, int(0.03 * SR))
    return x * uniform_filter1d(g, 2 * n + 1)[:, None]


def mix(target=-14.3, top=-2.8):
    d, v = programme(), spoken()
    k = envelope(v)[:, None]
    rest = d.lane["music"] * gain(-10 * k) + d.lane["bed"] * gain(-8.0 * k) + d.lane["fx"] * gain(-3.0 * k)
    x = v + rest
    for _ in range(3):
        lufs, _p = meter(x)
        x = limit(x * gain(target - lufs), gain(top))
    return x, v, rest, d


def write(path):
    x, v, rest, d = mix()
    n = round(L * 30) * (SR // 30)
    x = x[:n]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s24le", str(path)], input=x.astype("<f4").tobytes(), check=True)
    return x, v, rest, d


if __name__ == "__main__":
    out = here / ".cache/mix.wav"
    out.parent.mkdir(exist_ok=True)
    x, v, rest, d = write(out)
    print("LUFS, peak:", *meter(x))
    speech = lambda y: passband(y, lo=300, hi=4000)
    sv, sr = speech(v), speech(rest)
    cur = []
    for w in WORDS:
        cur.append(w)
        if w["w"][-1] in ".!?,»:":
            a, b = int(cur[0]["s"] * SR), int(cur[-1]["e"] * SR)
            lv, lr = (10 * np.log10((y[a:b] ** 2).mean() + 1e-12) for y in (sv, sr))
            print(f"{cur[0]['s']:6.2f}  {lv - lr:5.1f} dB over the rest   {' '.join(q['w'] for q in cur)}")
            cur = []
    lev = lambda y: 10 * np.log10((y**2).mean() + 1e-12)
    print("second: mix | voice music bed fx")
    for s in range(0, 66):
        a, b = s * SR, (s + 1) * SR
        print(f"{s:3d}: {lev(x[a:b]):6.1f} | {lev(v[a:b]):6.1f} {lev(d.lane['music'][a:b]):6.1f} {lev(d.lane['bed'][a:b]):6.1f} {lev(d.lane['fx'][a:b]):6.1f}")
