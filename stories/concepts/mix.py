"""mix.py STORY LIBRARY -- voice + real sounds + one tune over out/preview.mp4 -> out/<name>.mp4

STORY/sounds.py holds NAME, MUSIC = (file, start inside the tune, dB) and CUES = [(second, file, dB, options)].
options: take=seconds to keep, skip=seconds to drop at the front, rate=speed and pitch, peak=True puts the loudest moment (not the start) on the second, fade=seconds.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 48000


def read(p, rate=1.0):
    af = ["-af", f"asetrate={int(SR * rate)},aresample={SR}"] if rate != 1 else []
    src = ["-i", str(p)]
    if af:
        af = ["-af", f"aresample={SR},asetrate={int(SR * rate)},aresample={SR}"]
    raw = subprocess.run(["ffmpeg", "-v", "error", *src, *af, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def level(x, win=0.02):
    n = int(win * SR)
    total = np.concatenate([[0.0], np.cumsum((x.astype(np.float64) ** 2).mean(1))])
    i = np.arange(len(x))
    return np.sqrt(np.maximum(total[np.minimum(i + n // 2, len(x))] - total[np.maximum(i - n // 2, 0)], 0) / n + 1e-12)


def smooth(x, up, down):
    """Envelope with a quick rise and a slow fall, at 100 steps a second."""
    y, out = 0.0, np.zeros(len(x))
    for i, v in enumerate(x):
        y += (v - y) * (up if v > y else down)
        out[i] = y
    return out


def mix(story, lib):
    g = {"__file__": str(story / "sounds.py")}
    exec((story / "sounds.py").read_text(), g)
    voice = read(story / "voice.mp3")
    length = float(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=duration", "-of", "csv=p=0", str(story / "out/preview.mp4")], capture_output=True, text=True).stdout or 0) or g["LENGTH"]
    n = int(length * SR)
    v = np.zeros((n, 2), np.float32)
    v[: min(n, len(voice))] = voice[:n]
    loud = level(v, 0.05)
    speech = loud[loud > loud.max() * 0.1]
    v *= 0.14 / np.sqrt((speech ** 2).mean())
    fx, bed = np.zeros((n, 2), np.float32), np.zeros((n, 2), np.float32)
    used = set()
    for t, name, db, *o in g["CUES"]:
        o = o[0] if o else {}
        p = lib / (name + ".mp3")
        assert p.exists(), p
        used.add(name)
        x = read(p, o.get("rate", 1.0))[int(o.get("skip", 0) * SR):]
        e = level(x)
        first = int(np.argmax(e > e.max() * 0.06)) if not o.get("loop") else 0  # silence at the front would make it late
        x = x[first:]
        if "take" in o and not o.get("loop"):
            x = x[: int(o["take"] * SR)]
        x = x / (np.abs(x).max() + 1e-9) * 10 ** (db / 20)
        if o.get("loop"):
            want, cross = int(o["take"] * SR), SR
            ramp = np.linspace(0, 1, cross)[:, None]
            while len(x) < want:
                x = np.concatenate([x[:-cross], x[-cross:] * (1 - ramp) + x[:cross] * ramp, x[cross:]])
            x = x[:want]
        f = min(int(o.get("fade", 0.06) * SR), len(x))
        x[len(x) - f:] *= np.linspace(1, 0, f)[:, None]
        if o.get("rise"):
            r = int(o["rise"] * SR)
            x[:r] *= np.linspace(0, 1, r)[:, None]
        at = int(t * SR) - (int(np.argmax(level(x))) if o.get("peak") else 0)
        if at < 0:
            x, at = x[-at:], 0
        x = x[: n - at]
        (bed if o.get("loop") else fx)[at: at + len(x)] += x
    step = SR // 100
    key = np.array([loud[i * step] for i in range(n // step)])
    talk = smooth((key > loud.max() * 0.07).astype(float), 0.25, 0.035)
    duck = np.interp(np.arange(n), np.arange(len(talk)) * step, talk)[:, None]
    music = np.zeros((n, 2), np.float32)
    for name, skip, db, a, b in g["MUSIC"]:  # a tune may change once in a film
        x = read(lib / (name + ".mp3"))[int(skip * SR):]
        used.add(name)
        e = level(x, 0.4)
        x = x / np.sqrt((e[e > e.max() * 0.1] ** 2).mean()) * 10 ** (db / 20)
        i, j = int(a * SR), min(n, int(b * SR))
        assert len(x) >= j - i - SR // 50, f"{name}: {len(x) / SR:.1f} s is too short for {(j - i) / SR:.1f}"
        x = x[: j - i]
        f = min(int(0.35 * SR), len(x))
        x[-f:] *= np.linspace(1, 0, f)[:, None]
        if a > 0:
            x[:f] *= np.linspace(0, 1, f)[:, None]
        music[i: i + len(x)] += x
    for a, b in g.get("HUSH", []):  # the tune holds its breath
        w = np.interp(np.arange(n) / SR, [a - 0.08, a, b, b + 0.25], [1, 0, 0, 1])[:, None]
        music *= w
    out = v + music * (1 - 0.55 * duck) + fx * (1 - 0.3 * duck) + bed * (1 - 0.3 * duck)
    wav = story / "out/mix.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", str(wav)], input=out.astype(np.float32).tobytes(), check=True)
    r = subprocess.run(["ffmpeg", "-i", str(wav), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(r[r.rindex("{"):])
    gain = -14 - float(m["input_i"])
    master = f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=2:release=60:level=false,aresample={SR}"
    dst = story / "out" / (g["NAME"] + ".mp4")
    if (story / "out/preview.mp4").exists() and "--audio" not in sys.argv:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(story / "out/preview.mp4"), "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-maxrate", "14M", "-bufsize", "28M", "-pix_fmt", "yuv420p", "-af", master, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(dst)], check=True)
    else:
        dst = story / "out/mix.m4a"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", master, "-c:a", "aac", "-b:a", "192k", str(dst)], check=True)
    r = subprocess.run(["ffmpeg", "-i", str(dst), "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
    talkmask = duck[:, 0] > 0.8
    print(dst, "| loudness", re.findall(r"I:\s+(\S+) LUFS", r)[-1], "| true peak", re.findall(r"Peak:\s+(\S+) dBFS", r)[-1],
          f"| under speech: voice {db(v[talkmask]):.1f}, music {db((music * (1 - 0.55 * duck))[talkmask]):.1f}, sounds {db((fx + bed)[talkmask]):.1f} dB | {len(used)} library sounds")


if __name__ == "__main__":
    mix(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve())
