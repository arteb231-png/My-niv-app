"""Звук зацикленого фільму: голос + ефекти й музика з попередніх мультфільмів. Картинка не перекодовується.
Усе складається по колу: хвости звуків з кінця переходять на початок, тому стик не чути.
.venv/bin/python ../stories/snooze/mix.py ../stories/snooze/out/preview.mp4 ../stories/snooze/snooze.mp4"""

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

SR, LENGTH = 48000, 1131 / 30
# файл, початок с, гучність найгучніших 0,1 с у dB, панорама, (обрізка до с)
CUES = [
    ("lid", 0.05, -20, -0.3), ("undo", 0.36, -16, 0.3), ("coins", 0.75, -24, 0.1), ("purr", 1.5, -29, -0.4, 2.7), ("spin", 2.3, -27, 0), ("coins", 2.7, -26, 0.1), ("gasp", 4.05, -19, -0.2), ("whoosh", 5.1, -20, -0.2),
    ("run", 6.45, -23, 0.2), ("coins", 8.4, -21, -0.1), ("coins", 9.7, -22, -0.1), ("pop", 11.8, -21, -0.2), ("pop", 12.35, -23, -0.2), ("tiptoe", 12.85, -22, 0.2), ("coins", 15.05, -20, 0.2), ("bloom", 15.5, -25, 0.1, 1.6),
    ("button", 15.86, -20, -0.1), ("record", 16.05, -19, 0, 0.5), ("crickets", 17.3, -34, 0.2), ("spoons", 20.4, -25, 0.3), ("spoons", 21.8, -26, 0.3), ("mustache", 23.25, -17, -0.2), ("drip", 25.72, -18, 0.1),
    ("chime", 27.33, -12, 0.1, 0.75), ("bloom", 27.42, -25, 0), ("coins", 27.5, -22, 0), ("run", 27.75, -24, -0.1), ("whoosh", 29.2, -20, -0.3), ("sparkle", 30.62, -21, -0.2), ("sigh", 31.35, -25, 0.4),
    ("pop", 31.62, -27, -0.2), ("pop", 32.47, -27, -0.1), ("pop", 33.27, -27, 0), ("alarm", 34.45, -19, 0, 0.95), ("alarm", 35.3, -31, 0, 1.6), ("alarm", 36.85, -21, 0, 1.0), ("whoosh", 37.0, -25, 0.3),
]
# Музика «Куті»: такт 0,4286 с. До мікрохвильовки грає як є, тоді стрічка сповільнюється вдвічі, а на «Дзень!» вступає з 21-го удару
# й на 45-му, просто на стику, переходить у перший, з якого почалася.
BEAT, FIRST = 0.42857, 0.107
SLOW, DING = 16.3, LENGTH - 24 * BEAT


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


def score(n):
    m = load(HERE / "sfx" / "music.mp3")
    x40 = 0.04
    t = np.arange(round((DING - 0.15 + x40) * SR)) / SR  # від -x40 до «Дзень!»
    speed = 1 - 0.5 * np.clip((t - x40 - SLOW) / 0.8, 0, 1)
    src = FIRST + BEAT - x40 + np.concatenate(([0], np.cumsum(speed[:-1]) / SR))
    a = np.stack([np.interp(src * SR, np.arange(len(m)), m[:, c]) for c in (0, 1)], 1)
    a *= (np.sqrt(np.clip(t / x40, 0, 1)) * np.clip((t[-1] - t) / 0.35, 0, 1) * np.where(speed < 1, 10 ** (-2 * (1 - speed) / 10), 1))[:, None]
    i = round((FIRST + 21 * BEAT - x40) * SR)
    b = m[i : i + round((24 * BEAT + x40) * SR)]
    u = np.arange(len(b)) / SR
    b = b * np.sqrt(np.clip(np.minimum(u / x40, (len(b) / SR - u) / x40), 0, 1))[:, None]
    return around(a, -x40, n) + around(b, DING - x40, n)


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
    music = score(n)
    talk = np.zeros(n, bool)
    for w in json.loads((HERE / "words.json").read_text(encoding="utf-8")):
        talk[max(0, round((w["s"] - 0.08) * SR)) : round((w["e"] + 0.04) * SR)] = True
    duck = uniform_filter1d(np.where(talk, 0.4, 1.0), SR // 4, mode="wrap")
    fx *= uniform_filter1d(np.where(talk, 0.32, 1.0), SR // 8, mode="wrap")[:, None]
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
    print(f"стик: стрибок {abs(mix[0] - mix[-1]).max():.4f}, звичайний крок поруч {np.percentile(np.abs(np.diff(ring[SR - 4800 : SR + 4800], axis=0)), 95):.4f} (95 %)")
    # Чи не тоне голос: ефекти проти голосу в кожному слові.
    for w in json.loads((HERE / "words.json").read_text(encoding="utf-8")):
        i, j = round(w["s"] * SR), round(w["e"] * SR)
        gap = db(voice[i:j]) - db((fx + music)[i:j])
        if gap < 6:
            print(f"  тісно: {w['w']} {w['s']:.2f} с, голос лише на {gap:.0f} dB гучніший")


if __name__ == "__main__":
    main(*sys.argv[1:3])
