"""Sound for a story without a voice: library effects on the events of the scene, beds and music, -14 LUFS."""
import re
import shutil
import subprocess
import sys

import numpy as np
from scipy.ndimage import uniform_filter1d

SR = 48000


def db(v):
    return 10 ** (v / 20)


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "f4").reshape(-1, 2).astype(float)


def rms(x):
    return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)


class Mix:
    """sources: key -> path in the library without .mp3; `python mix.py <library>` copies the files to sfx/ once."""

    def __init__(self, folder, sources, length):
        self.sfx, self.out, self.length = folder / "sfx", folder / "out", length
        if len(sys.argv) > 1:
            self.sfx.mkdir(exist_ok=True)
            for key, src in sources.items():
                shutil.copyfile(f"{sys.argv[1]}/{src}.mp3", self.sfx / f"{key}.mp3")
        self.n = round(length * SR)
        self.bus, self.music, self.events = np.zeros((self.n, 2)), np.zeros((self.n, 2)), []

    def put(self, key, t, level, at="peak", cut=None, pan=0.0):
        """at: the loudest place falls on t (peak), or the first sound does (start). level: peak in dB."""
        x = load(self.sfx / f"{key}.mp3")
        if cut:
            x = x[round(cut[0] * SR):round(cut[1] * SR)].copy()
        env = np.sqrt(uniform_filter1d((x ** 2).mean(1), 960))
        i = int(np.argmax(env)) if at == "peak" else int(np.argmax(env > 0.06 * env.max()))
        if at == "start":
            x, i = x[max(0, i - 200):], min(i, 200)
        x = x.copy()
        fade = min(len(x) // 3, round(0.06 * SR))
        x[-fade:] *= np.linspace(1, 0, fade)[:, None]
        if cut:
            x[:480] *= np.linspace(0, 1, 480)[:, None]
        x = x * db(level) / np.abs(x).max() * [min(1, 1 - pan), min(1, 1 + pan)]
        s = round(t * SR) - i
        a, b = max(0, s), min(self.n, s + len(x))
        if a < b:
            self.bus[a:b] += x[a - s:b - s]
            self.events.append((round(t, 2), key))

    def bed(self, key, a, b, level, skip=0.0, edge=0.12):
        """The air of a place from a to b; level: RMS in dB."""
        x = load(self.sfx / f"{key}.mp3")[round(skip * SR):]
        n = round((b - a) * SR)
        x = np.tile(x, (n // len(x) + 1, 1))[:n]
        x = x * db(level) / np.sqrt((x ** 2).mean())
        e = min(round(edge * SR), n // 3)
        x[:e] *= np.linspace(0, 1, e)[:, None]
        x[-e:] *= np.linspace(1, 0, e)[:, None]
        i = round(a * SR)
        n = min(n, self.n - i)
        self.bus[i:i + n] += x[:n]

    def tune(self, key, points, at=0.0, skip=0.0, level=-22.5):
        """Music from the moment `at`, file read from `skip`; points: (time, loudness) of its envelope."""
        x = load(self.sfx / f"{key}.mp3")[round(skip * SR):]
        i = round(at * SR)
        n = min(self.n - i, len(x))
        y = np.zeros((self.n, 2))
        y[i:i + n] = x[:n] * db(level) / np.sqrt((x[:n] ** 2).mean())
        self.music += y * np.interp(np.arange(self.n) / SR, *zip(*points))[:, None]

    def done(self):
        mix = self.bus + self.music
        mix[-1200:] *= np.linspace(1, 0, 1200)[:, None]
        self.out.mkdir(exist_ok=True)
        raw, wav = self.out / "raw.wav", self.out / "mix.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", str(raw)], input=mix.astype("f4").tobytes(), check=True)
        gain = 0.0
        for _ in range(3):
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit={db(-1.8):.4f}:attack=3:release=60:level=false,aresample={SR}", "-c:a", "pcm_s24le", str(wav)], check=True)
            log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
            tail = log[log.rindex("Summary"):]
            lufs, peak = float(re.search(r"I:\s+(-?[\d.]+) LUFS", tail)[1]), float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", tail)[1])
            gain += -14 - lufs
        print(" | ".join(f"{t} {k}" for t, k in sorted(self.events)))
        for a in range(0, int(self.length), 3):
            q = slice(a * SR, (a + 3) * SR)
            print(f"{a}-{a + 3} s: music {rms(self.music[q]):.1f}, effects {rms(self.bus[q]):.1f} dB")
        print(f"{lufs:.1f} LUFS, true peak {peak:.1f} dBTP")
