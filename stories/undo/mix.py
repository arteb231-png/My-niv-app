"""Звук зацикленого фільму: голос + ефекти ElevenLabs + музика першого мультфільму. Картинка не перекодовується.
Усе складається по колу: хвости звуків з кінця переходять на початок, тому стик не чути.
.venv/bin/python ../stories/undo/mix.py ../stories/undo/out/preview.mp4 ../stories/undo/undo.mp4"""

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

SR, LENGTH = 48000, 1178 / 30
# файл, початок с, гучність найгучніших 0,1 с у dB, панорама, (обрізка до с)
CUES = [
    ("undo", 0.49, -13, -0.2), ("whoosh", 0.55, -22, 0.1), ("flap", 2.55, -27, -0.2), ("loading", 5.55, -26, 0, 2.8), ("whoosh", 8.3, -21, -0.3),
    ("flap", 13.95, -19, -0.2), ("click", 16.76, -14, -0.2, 0.35), ("classroom", 18.45, -19, 0), ("click", 21.26, -14, -0.2, 0.35), ("iron", 21.42, -20, 0),
    ("click", 23.4, -14, -0.2, 0.35), ("penguin", 23.5, -19, 0), ("gulp", 27.6, -17, -0.1), ("tiptoe", 30.7, -25, 0.3), ("whoosh", 34.8, -21, 0.2),
    ("restore", 36.2, -13, 0.1), ("flap", 37.3, -23, 0.2), ("run", 37.95, -19, 0),
]
# Музика: такт 0,4001 с; біти 8-64, далі 24-64, далі знову 8. Обидва переходи потрапляють у ту саму музичну фразу.
BEAT, FIRST, PARTS = 0.4001, 0.373, ((8, 64), (24, 64))


def load(path, *af):
    raw = subprocess.run([ffmpeg(), "-loglevel", "error", "-i", str(path), *af, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "f4").reshape(-1, 2).astype(float)


def loud(x):
    n = SR // 10
    return 20 * np.log10(np.sqrt((x[: len(x) // n * n].mean(1).reshape(-1, n) ** 2).mean(1)).max() + 1e-9)


def fade(x, a=0.004, b=0.06):
    t = np.arange(len(x)) / SR
    return x * np.minimum(1, np.minimum(t / a, (len(x) / SR - t) / b))[:, None]


def around(x, at, n):
    """Кладе звук у коло довжиною n: що не влізло в кінець, звучить на початку."""
    out = np.zeros((n, 2))
    np.add.at(out, (round(at * SR) + np.arange(len(x))) % n, x)
    return out


def main(video, dest):
    n = round(LENGTH * SR)
    voice = np.zeros((n, 2))
    v = load(HERE / "voice.mp3")[:n]
    voice[: len(v)] = v
    fx = np.zeros((n, 2))
    high = butter(2, 70, fs=SR, btype="high", output="sos")
    for name, at, level, pan, *cut in CUES:
        x = load(HERE / "sfx" / f"{name}.mp3")
        x = fade(sosfilt(high, x[: round(cut[0] * SR)] if cut else x, axis=0), b=0.1 if cut else 0.06)
        fx += around(x * 10 ** ((level - loud(x)) / 20) * np.sqrt([1 - 0.8 * pan, 1 + 0.8 * pan]), at, n)
    # Музика: два уривки по колу з переходами 40 мс, розтягнуті на 2 % до довжини фільму.
    beats = sum(b - a for a, b in PARTS)
    slow = beats * BEAT / LENGTH
    m = load(HERE / "sfx" / "music.mp3", "-af", f"atempo={slow:.6f}")
    beat, x40 = LENGTH / beats, 0.04
    music, at = np.zeros((n, 2)), 0.0
    for a, b in PARTS:
        i = round((FIRST / slow + a * beat - x40) * SR)
        cut = m[i : i + round(((b - a) * beat + x40) * SR)]
        t = np.arange(len(cut)) / SR
        cut = cut * np.sqrt(np.clip(np.minimum(t / x40, (len(cut) / SR - t) / x40), 0, 1))[:, None]
        music += around(cut, at - x40, n)
        at += (b - a) * beat
    talk = np.zeros(n, bool)
    for w in json.loads((HERE / "words.json").read_text(encoding="utf-8")):
        talk[max(0, round((w["s"] - 0.08) * SR)) : round((w["e"] + 0.04) * SR)] = True
    duck = uniform_filter1d(np.where(talk, 0.42, 1.0), SR // 4, mode="wrap")
    fx *= uniform_filter1d(np.where(talk, 0.45, 1.0), SR // 8, mode="wrap")[:, None]
    music *= 10 ** ((-21 - loud(music)) / 20) * duck[:, None]
    mix = voice + fx + music
    f32 = ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-"]
    lufs, _ = _meter(f32, mix.astype("f4").tobytes())
    mix *= 10 ** ((-14 - lufs) / 20)
    # Обмежувач бачить сусідні повтори, тому не «дихає» на стику; далі вирізаємо рівно одне коло.
    ring = np.vstack((mix[-SR:], mix, mix[:SR]))
    subprocess.run([ffmpeg(), "-loglevel", "error", "-y", *f32, "-i", str(video), "-map", "1:v", "-map", "0:a", "-c:v", "copy",
                    "-af", f"aresample={4 * SR},alimiter=limit=0.8:attack=2:release=60:level=false,aresample={SR},atrim=start_sample={SR}:end_sample={SR + n},asetpts=PTS-STARTPTS",
                    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(dest)], input=ring.astype("f4").tobytes(), check=True)
    print(dest, "LUFS %.1f, peak %.1f dBTP" % _meter(["-i", str(dest)]))
    db = lambda x: 20 * np.log10(np.sqrt((x**2).mean()) + 1e-9)  # noqa: E731
    print(f"під голосом: голос {db(voice[talk]):.1f} dB, музика {db(music[talk]):.1f}, ефекти {db(fx[talk]):.1f}")
    print(f"стик: стрибок {abs(mix[0] - mix[-1]).max():.4f}, звичайний крок {np.abs(np.diff(mix, axis=0)).mean():.4f}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
