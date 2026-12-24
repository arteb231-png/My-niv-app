"""Звук фільму: голос, музика й ефекти ElevenLabs -> out/mix.wav. Запуск: python mix.py"""
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfiltfilt

HERE = Path(__file__).resolve().parent
SR, LEN = 48000, 80.0
N = int(SR * LEN)
T_CUT = 70.97  # оповідача й музику обриває на півслові


def load(p, rate=1.0):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-af", f"asetrate={int(SR * rate)},aresample={SR}" if rate != 1 else "anull", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "f4").reshape(-1, 2).astype(float)


def filt(x, kind, f):
    return sosfiltfilt(butter(2, f, kind, fs=SR, output="sos"), x, axis=0)


def fade(x, a=0.005, b=0.02):
    x = x.copy()
    a, b = max(1, int(a * SR)), max(1, int(b * SR))
    a, b = min(a, len(x) // 2), min(b, len(x) // 2)
    x[:a] *= np.sin(np.linspace(0, np.pi / 2, a))[:, None] ** 2
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b))[:, None] ** 2
    return x


def put(bus, x, t, db=0.0, pan=0.0):
    i = int(t * SR)
    if i < 0:
        x, i = x[-i:], 0
    x = x[: max(0, N - i)] * 10 ** (db / 20)
    a = (pan + 1) * np.pi / 4
    bus[i : i + len(x)] += x * np.array([np.cos(a), np.sin(a)]) * 2**0.5


def loud(x, win=0.05):
    m = x.mean(1)
    n = int(win * SR)
    k = len(m) // n
    return np.sqrt((m[: k * n].reshape(k, n) ** 2).mean(1).max() + 1e-12)


CACHE = {}


def sfx(bus, name, t, db, a=0.0, b=None, pan=0.0, rate=1.0, fi=0.005, fo=0.15, low=None, high=None):
    """Кліп із нормованим піком: t у секундах фільму, a..b обрізка всередині кліпу."""
    if (name, rate) not in CACHE:
        x = load(HERE / "audio" / "sfx" / f"{name}.mp3", rate)
        CACHE[name, rate] = x * (0.2 / loud(x))
    x = CACHE[name, rate][int(a * SR) : None if b is None else int(b * SR)]
    if low:
        x = filt(x, "low", low)
    if high:
        x = filt(x, "high", high)
    put(bus, fade(x, fi, fo), t, db, pan)


def bed(bus, name, t0, t1, db, a, b, **k):
    """Довгий фон: шматок a..b по колу з перехресним згасанням."""
    t, d = t0, b - a
    while t < t1:
        e = min(d, t1 - t + 0.6)
        sfx(bus, name, t, db, a, a + e, fi=0.6, fo=0.6, **k)
        t += d - 0.6


def music():
    m = load(HERE / "audio" / "music.mp3")
    cut = lambda a, b, fi=0.01, fo=0.03: fade(m[int(a * SR) : int(b * SR)], fi, fo)
    bus = np.zeros((N, 2))
    slam = lambda a, b: a + int(np.argmax(np.abs(m[int(a * SR) : int(b * SR)]).mean(1) > 0.35 * np.abs(m[int(a * SR) : int(b * SR)]).max())) / SR
    drop, hit = slam(14.0, 15.6), slam(61.2, 62.6)
    print(f"у файлі музики: зрив {drop:.2f}, удар {hit:.2f}")
    # тихий мотив, зрив рівно на «Мама вип'є отруту!», погоня до «знають!»
    put(bus, cut(drop - 13.36, drop + 33.02 - 13.36, 0.4, 0.012), 0.0)
    # зала завмерла: той самий мотив глухо, ніби з-за стіни
    put(bus, filt(cut(2.0, 11.4, 1.5, 0.8), "low", 900), 34.1, -5)
    # лаштунки: лютня поруч із письмовим столом, гасне разом із ліхтарями
    put(bus, cut(0.6, drop - 0.1, 0.8, 0.6), 44.5, -3)
    put(bus, filt(cut(4.0, 11.6, 1.2, 0.5), "low", 1400), 57.6, -5)
    # ведмідь: удар на репліці «Який ведмідь?», обрив разом з оповідачем
    put(bus, cut(hit - 0.02, hit + T_CUT - 67.03, 0.004, 0.004), 67.03, 0.5)
    sub = filt(bus, "low", 160)
    harm = filt(filt(np.tanh(sub * 5), "high", 170), "low", 900)
    return bus * 0.90 + harm * 0.14


def effects():
    b = np.zeros((N, 2))
    s = lambda *a, **k: sfx(b, *a, **k)
    # А. вистава
    bed(b, "crowd", 0.0, 22.8, -19, 0.6, 3.6)
    s("gasp", 2.98, -8, 0.12)
    s("gasp", 14.05, -13, 0.12, rate=0.9)
    s("gasp", 17.0, -12, 0.12, rate=1.08, pan=0.3)
    for t, db in ((2.72, -9), (4.95, -9), (7.62, -7), (10.2, -8), (13.3, -8), (14.68, -6), (15.62, -6), (16.2, -7), (19.9, -11), (24.95, -9), (28.85, -11), (33.3, -15), (38.2, -9), (39.25, -13), (45.0, -14), (48.35, -11), (51.32, -7), (52.6, -8), (54.95, -13), (61.65, -15), (65.35, -11), (66.6, -5), (67.45, -7), (71.05, -10)):
        s("whoosh", t - 0.2, db, rate=1.0 if db > -10 else 0.8)
    s("papers", 20.05, -9, 0.75, 3.0, pan=-0.2)
    s("papers", 21.5, -13, 1.8, 3.0, pan=0.3)
    # Б. погоня
    s("angry", 23.1, -9, 0.35, 3.0, fo=0.5)
    s("whoosh", 24.12, -5, rate=1.2)
    s("splat", 24.42, 1)
    s("stool", 24.78, -4, pan=0.4)
    s("papers", 24.9, -9, 0.8, 2.4)
    s("trapdoor", 25.72, 0, rate=0.85)
    s("run", 26.55, -8, 0, 1.4, low=2500)
    bed(b, "mob", 25.9, 28.3, -15, 0.1, 4.6, low=700)
    s("ladder", 27.85, -7, 0.1, 1.5)
    bed(b, "mob", 28.3, 33.0, -11, 0.1, 4.6)
    s("run", 28.75, -6, 0, 2.2, pan=0.2)
    s("rope", 30.9, -7, 0, 1.6)
    s("trapdoor", 32.35, -9, rate=1.2)
    b[int(33.0 * SR) : int(33.03 * SR)] *= np.linspace(1, 0, int(33.03 * SR) - int(33.0 * SR))[:, None]
    b[int(33.03 * SR) :] = 0
    # В. усі завмерли й дивляться
    s("creak", 33.6, -19, 1.3, 5.3, fi=0.5, fo=0.6)
    s("heartbeat", 35.2, -14, 0, 4.0, low=300)
    s("gasp", 38.25, -12, 0.12, low=2500)
    s("heartbeat", 39.3, -10, 0, 2.6, low=300, rate=1.1)
    s("knock", 42.54, 0, 0, 0.36)
    s("knock", 43.03, 1, 0, 0.36, rate=0.94)
    s("crack", 43.49, 12, 1.42, None)
    s("trapdoor", 43.5, -6, rate=1.5)
    s("crack", 43.75, -14, 0.0, 1.35)
    s("curtain", 43.95, -4)
    # Г. лаштунки
    s("quill", 46.6, -6, 0.0, 1.6, pan=0.15)
    s("creak", 49.3, -21, 5.0, 7.6, fi=0.4, fo=0.5)
    s("strike", 54.28, -4, 0.0, 0.28, fo=0.03, rate=1.1)
    s("strike", 54.60, -2, 0.55, 0.98, fo=0.03)
    for i, t in enumerate(OFF):
        s("snuff", t - 0.14, -5, pan=(-0.5, 0.4, -0.2, 0.6, -0.6, 0.2, 0.5, 0.0)[i], rate=1.0 - 0.03 * i)
    s("quill", 56.2, -11, 2.8, 4.7)
    s("quill", 59.95, -6, 0.0, 1.1, rate=0.9)
    s("quill", 61.9, -7, 0.0, 1.3)
    s("quill", 63.4, -7, 2.8, 4.9)
    s("heartbeat", 62.2, -14, 0, 3.4, low=300)
    s("creak", 63.6, -13, 1.2, 2.2, rate=0.8, pan=0.4)
    s("growl", 64.9, -8, 0.1, 2.0, rate=0.9, pan=0.3)
    # Ґ. ведмідь
    s("roar", 67.03, 2, rate=0.92)
    s("run", 67.75, -8, 0, 3.4, rate=1.1)
    s("beast", 68.0, -8, 0, 3.0, pan=-0.2)
    s("stool", 68.25, -7, pan=0.4, rate=0.85)
    s("roar", 69.75, -8, 0.0, 1.5)
    s("run", 69.3, -10, 0, 2.0, rate=1.15)
    b[int(T_CUT * SR) :] = 0
    # Д. тиша й автор
    s("trapdoor", T_CUT, 3, rate=0.7, low=900)
    s("creak", 71.6, -18, 0.0, 7.2, fi=1.0, fo=0.3)
    s("quill", 73.3, -13, 0.0, 1.2)
    s("quill", 76.0, -12, 2.8, 3.9)
    s("dot", 78.42, 1, 0, 1.2)
    return b


OFF = [55.05, 55.75, 56.45, 57.15, 57.75, 58.35, 59.0, 60.35]  # як у theatre.OFF


def voice():
    v = load(HERE / "voice.mp3")
    out = np.zeros((N, 2))
    out[: min(N, len(v))] = v[:N]
    # вирівнювання: тихі закінчення слів підтягуються до гучних
    n = int(0.01 * SR)
    e = np.sqrt(np.convolve((out.mean(1) ** 2), np.ones(6 * n) / (6 * n), "same") + 1e-9)
    e /= np.percentile(e[e > 1e-3], 90)
    g = np.clip(e, 0.10, 2.0) ** -0.55
    g = np.where(e < 0.02, 1.0, g)
    g = np.convolve(g, np.ones(3 * n) / (3 * n), "same")
    out = filt(out * g[:, None], "high", 75)
    out *= 0.27 / loud(out, 0.4)
    return out


def envelope(v, up=0.02, down=0.30):
    n = int(0.01 * SR)
    m = np.abs(v.mean(1))[: N // n * n].reshape(-1, n).max(1)
    e, s = np.zeros(len(m)), 0.0
    on = np.clip(m / 0.06, 0, 1)
    for i, x in enumerate(on):
        s += (x - s) * (0.01 / (up if x > s else down))
        e[i] = s
    return np.interp(np.arange(N), np.arange(len(e)) * n + n / 2, e)[:, None]


def lufs(p):
    t = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(p), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    t = t[t.rindex("Summary:") :]
    return float(t.split("I:")[1].split()[0]), float(t.split("Peak:")[1].split()[0])


def save(x, p):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s24le", str(p)], input=x.astype("f4").tobytes(), check=True)


if __name__ == "__main__":
    out = HERE / "out"
    out.mkdir(exist_ok=True)
    v, m, e = voice(), music(), effects()
    duck = envelope(v)
    m, e = m * 10 ** (-10 * duck / 20), e * 10 ** (-(0.5 + 8.5 * duck) / 20)
    for a, b, db in ((21.9, 22.5, 3), (26.2, 27.9, 3), (31.4, 32.95, 3), (66.3, 66.98, 4.5), (69.6, 70.3, 3.5)):  # слова, які губилися
        t = np.arange(N) / SR
        k = 10 ** (-db * np.clip(np.minimum(t - a + 0.12, b + 0.06 - t) / 0.06, 0, 1) / 20)[:, None]
        m, e = m * k, e * k
    # музика вмирає разом зі словом «переві…»
    m[int((T_CUT + 0.004) * SR) :] = 0
    x = v + m + e
    for n, y in (("voice", v), ("music", m), ("sfx", e)):
        save(y, out / f"stem_{n}.wav")
        print(n, lufs(out / f"stem_{n}.wav"))
    save(x, out / "pre.wav")
    gain = -14.0 - lufs(out / "pre.wav")[0]
    for _ in range(3):  # лімітер трохи з'їдає гучність, тому підганяємо двічі
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out / "pre.wav"), "-af", f"volume={gain}dB,aresample=192000,alimiter=limit=0.80:attack=2:release=60:level=0,aresample={SR}", "-c:a", "pcm_s24le", str(out / "mix.wav")], check=True)
        i, tp = lufs(out / "mix.wav")
        gain += -14.0 - i
    print("mix", i, "LUFS", tp, "dBTP")
