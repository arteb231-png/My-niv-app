"""Звук фільму: голос + ефекти ElevenLabs + музика. Картинка не перекодовується.
.venv/bin/python ../stories/portals/mix.py ../stories/portals/out/preview.mp4 ../stories/portals/portals.mp4"""

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parents[1] / "animation-engine"))
from engine.audio import _meter, ffmpeg  # noqa: E402

SR, LENGTH = 48000, 37.6
# файл, початок с, гучність найгучніших 0,1 с у dB, панорама, (обрізка до с)
CUES = [
    ("door_wind", 0.0, -21, 0.2), ("snow_fall", 1.72, -16, -0.2), ("yeti_hm", 1.86, -19, 0.3), ("slurp", 3.1, -23, 0.3),
    ("fridge", 4.35, -21, 0.2), ("knock", 9.42, -16, 0.1), ("portal", 10.02, -17, 0), ("deck_swords", 11.3, -21, 0),
    ("sea", 11.5, -31, 0, 4.5), ("pirates", 13.95, -17, 0), ("flap", 14.65, -25, -0.1), ("dog_whine", 15.92, -20, -0.1),
    ("water", 16.95, -27, 0, 5.0), ("woof", 20.2, -17, 0), ("door_wind", 24.95, -21, -0.2), ("yeti_hm", 25.55, -23, -0.2),
    ("slam", 26.8, -19, -0.1), ("tiptoe", 27.45, -27, 0.1), ("choir", 29.35, -23, 0), ("slam", 31.98, -12, 0),
    ("flap", 33.28, -20, 0), ("slurp", 35.8, -20, 0.1), ("slam", 36.92, -13, 0),
] + [("whoosh", cut - 0.12, -23, 0) for cut in (1.3, 4.72, 9.4, 11.55, 15.9, 19.35, 21.95)] + [("whoosh", 6.95, -24, 0.2), ("whoosh", 31.65, -23, 0)]


def load(path):
    raw = subprocess.run([ffmpeg(), "-loglevel", "error", "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "f4").reshape(-1, 2).astype(float)


def loud(x):
    n = SR // 10
    return 20 * np.log10(np.sqrt((x[: len(x) // n * n].mean(1).reshape(-1, n) ** 2).mean(1)).max() + 1e-9)


def fade(x, a=0.004, b=0.06):
    n = len(x)
    t = np.arange(n) / SR
    return x * np.minimum(1, np.minimum(t / a, (n / SR - t) / b))[:, None]


def main(video, dest):
    n = round(LENGTH * SR)
    voice = np.zeros((n, 2))
    v = load(HERE / "voice.mp3")[:n]
    voice[: len(v)] = v
    fx = np.zeros((n, 2))
    high = butter(2, 70, fs=SR, btype="high", output="sos")
    for name, at, level, pan, *cut in CUES:
        x = load(HERE / "sfx" / f"{name}.mp3")
        x = fade(sosfilt(high, x[: round(cut[0] * SR)] if cut else x, axis=0), b=0.25 if cut else 0.06)
        x *= 10 ** ((level - loud(x)) / 20) * np.sqrt([1 - 0.8 * pan, 1 + 0.8 * pan])
        i = round(at * SR)
        x = x[: n - i]
        fx[i : i + len(x)] += x
    # Музика стишується під голосом, замовкає на «Грюк!» і тихо вертається з табличкою.
    talk = np.zeros(n, bool)
    for w in json.loads((HERE / "words.json").read_text(encoding="utf-8")):
        talk[max(0, round((w["s"] - 0.08) * SR)) : round((w["e"] + 0.04) * SR)] = True
    duck = uniform_filter1d(np.where(talk, 0.42, 1.0), SR // 4)
    t = np.arange(n) / SR
    # Ефекти теж поступаються словам, крім головного «Грюк!».
    fx *= np.maximum(uniform_filter1d(np.where(talk, 0.4, 1.0), SR // 8), np.interp(t, [32.2, 32.3, 32.9, 33.1], [0, 1, 1, 0]))[:, None]
    shape = np.interp(t, [0, 0.05, 32.3, 32.42, 33.2, 33.6, 37.3, 37.36], [0, 1, 1, 0, 0, 0.8, 0.8, 0])
    music = np.zeros((n, 2))
    m = load(HERE / "sfx" / "music.mp3")[:n]
    music[: len(m)] = m
    music *= 10 ** ((-21 - loud(music)) / 20) * (duck * shape)[:, None]
    mix = fade(voice + fx + music, 0.002, 0.12)
    f32 = ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-"]
    lufs, _ = _meter(f32, mix.astype("f4").tobytes())
    mix *= 10 ** ((-14 - lufs) / 20)
    # Обмежувач з 4-кратним передискретуванням тримає справжній пік.
    subprocess.run([ffmpeg(), "-loglevel", "error", "-y", *f32, "-i", str(video), "-map", "1:v", "-map", "0:a", "-c:v", "copy",
                    "-af", f"aresample={4 * SR},alimiter=limit=0.8:attack=2:release=60:level=false,aresample={SR}", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(dest)],
                   input=mix.astype("f4").tobytes(), check=True)
    print(dest, "LUFS %.1f, peak %.1f dBTP" % _meter(["-i", str(dest)]))
    db = lambda x: 20 * np.log10(np.sqrt((x**2).mean()) + 1e-9)  # noqa: E731
    print(f"під голосом: голос {db(voice[talk]):.1f} dB, музика {db(music[talk]):.1f}, ефекти {db(fx[talk]):.1f}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
