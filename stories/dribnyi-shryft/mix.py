"""Звук фільму: голос, музика й ефекти ElevenLabs -> out/mix.wav. Запуск: python mix.py"""
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfiltfilt

HERE = Path(__file__).resolve().parent
SR, LEN = 48000, 75.6
N = int(SR * LEN)
BAR = 60 / 140 * 4
DROP, BREAK, HIT = 16 * BAR, 24 * BAR, 38 * BAR  # у файлі музики: зрив, тиха частина, останній удар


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
    start = 22.50 - DROP  # зрив падає рівно на «Він біжить!»
    put(bus, cut(-start, DROP + 6 * BAR, 0.02, 0.02), 0.0, 0)
    # мотив із тихої частини звучить і на початку, під плахою
    motif = filt(cut(BREAK, BREAK + 18.0, 1.2, 1.6), "high", 180)
    put(bus, motif, 0.21, -13)
    # брама: музика обривається, лишається глухий пульс
    put(bus, filt(cut(3 * BAR, 6.6 * BAR, 0.4, 0.8), "low", 400), 32.95, -4)
    put(bus, cut(BREAK, BREAK + 20.95, 0.02, 0.5), 38.40, -5.5)
    put(bus, cut(DROP + 4 * BAR, DROP + 4 * BAR + 65.42 - 59.25, 0.01, 0.004), 59.25, 0.5)
    put(bus, cut(HIT + 0.8, HIT + 9, 0.5, 2.0), 66.1, -5)
    put(bus, filt(cut(BREAK, BREAK + 6.0, 1.5, 0.02), "high", 180), 68.6, -8)
    # саб самий по собі не чути з телефона: легке насичення додає обертонів
    sub = filt(bus, "low", 160)
    harm = filt(filt(np.tanh(sub * 5), "high", 170), "low", 900)
    return bus * 0.90 + harm * 0.14


def effects():
    b = np.zeros((N, 2))
    s = lambda *a, **k: sfx(b, *a, **k)
    # А. плаха
    bed(b, "crowd", 0.0, 22.4, -13, 1.5, 8.5)
    s("axe_raise", 0.15, -7, pan=-0.3)
    s("bell", 1.4, -13, rate=0.85)
    for t, db in ((3.05, -8), (7.25, -14), (11.7, -7), (14.45, -8), (15.35, -9), (22.1, -8), (24.15, -10), (28.5, -8), (30.75, -8), (34.75, -10), (44.0, -11), (48.3, -12), (52.6, -10), (54.35, -10), (60.15, -5), (62.45, -9), (64.75, -5)):
        s("whoosh", t, db, rate=1.0 if db > -10 else 0.85)
    s("chains", 5.85, -8, 0, 2.0, pan=0.25)
    s("heartbeat", 3.6, -11, 0, 5.6, low=300, rate=1.15)
    s("bell", 11.65, -5)
    s("crowd_roar", 17.75, -9, fo=0.8)
    s("chains", 18.9, -7, 0, 2.0)
    s("axe_raise", 18.5, -9, rate=0.8, pan=-0.3, b=2.2)
    s("axe_chain", T_HIT, 2.5)
    s("axe_final", T_HIT, 0, rate=0.8)
    s("chains", 21.1, -8, 1.5, 2.4, rate=1.25)
    s("crowd_roar", 21.2, -7, fo=1.2)
    # Г. погоня
    s("axe_final", 22.92, -8, rate=1.2)
    s("run", 22.95, -5, 0, 3.8)
    s("chains", 23.2, -14, rate=1.2)
    bed(b, "crowd", 23.0, 26.8, -19, 1.5, 8.5, pan=0.3)
    s("crash", 24.45, -6, rate=1.15, pan=-0.4)
    s("bike_start", 27.15, -5, 0.2, 2.6)
    s("bike_ride", 28.3, -9, 0.4, 5.2, fi=0.7, fo=0.4)
    s("bikes_chase", 28.35, -5, 0, 4.4, pan=-0.35, fi=0.2, fo=0.8)
    s("drones", 29.9, -4, pan=0.3)
    s("drones", 32.3, -10, pan=-0.4, rate=0.9)
    s("bolts", 31.42 - 1.30, -5, 0.9, pan=-0.3)
    s("bolts", 31.98 - 1.30, -6, 0.9, pan=0.4, rate=1.0)
    s("bolts", 32.62 - 1.30, -8, 0.9, pan=0.1)
    s("skid", 32.45, -4, 0.2, 1.7)
    s("crash", 32.98 - 0.55, 0)
    s("axe_final", 32.96, 1, rate=0.7)
    # Д. сканер
    s("scanner", 33.35, -11, 0, 2.35, fo=0.3)
    for j in range(5):
        s("counter", 37.45 + 0.13 * j - 0.36 / 1.7, -11, rate=1.7 + 0.08 * j)
    # Е. глухий кут
    s("run", 38.45, -7, 0.1, 2.1)
    s("screen", 39.55, -9, fo=0.8)
    s("heartbeat", 41.9, -9, low=300)
    s("counter", 44.85 - 0.4, -5)
    s("axe_raise", 45.9, -16, 0, 1.2, rate=1.5)
    s("heartbeat", 47.0, -12, 0, 1.6, low=300)
    s("scroll", 48.9, -10, 0, 2.3)
    s("counter", 52.0 - 0.4 / 1.3, -3, rate=1.3)
    s("heartbeat", 53.2, -8, low=300)
    for t in (56.03, 56.40, 56.88, 57.55, 58.24):
        s("counter", t - 0.4 / 0.9, -13 if t < 58 else -5, rate=0.9)
    # Ж. назад на плаху
    s("drag", 57.85, -6, 1.0)
    bed(b, "crowd", 60.3, 65.42, -10, 1.5, 8.5)
    s("crowd_roar", 60.5, -5, fo=0.8)
    s("chains", 61.0, -7)
    s("crowd_roar", 64.32, -4, b=1.10, fo=0.004)
    s("axe_raise", 63.0, -9, pan=-0.3, b=1.9)
    # З. темрява
    s("axe_final", 65.42, 4, rate=0.75)
    s("heartbeat", 66.3, -5, low=260)
    s("gasp", 67.32, -7)
    bed(b, "crowd", 67.2, 71.0, -24, 1.5, 8.5, low=500)
    bed(b, "crowd", 68.6, 74.6, -14, 1.5, 8.5)
    s("chains", 69.2, -9, 0, 1.6, pan=0.25)
    s("counter", 71.05 - 0.4, 0)
    s("axe_final", 71.05, -5, rate=0.8)
    s("crowd_roar", 71.9, -9, b=2.7, fo=0.01)
    s("axe_raise", 72.4, -9, pan=-0.3)
    s("axe_final", 74.58, 4, rate=0.75)
    b[int(74.62 * SR) + int(0.9 * SR) :] = 0
    return b


T_HIT = 20.88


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
    # екран брами говорить крізь динамік
    a, z = int(35.60 * SR), int(38.30 * SR)
    seg = out[a:z].copy()
    r = filt(filt(seg, "high", 450), "low", 3000)
    r = np.tanh(r * 4.5) * 0.23
    for d, g in ((0.09, 0.30), (0.17, 0.16)):
        k = int(d * SR)
        r[k:] += r[:-k] * g
    w = np.ones(z - a)
    k = int(0.03 * SR)
    w[:k], w[-k:] = np.linspace(0, 1, k), np.linspace(1, 0, k)
    out[a:z] = seg * (1 - w[:, None]) + r * w[:, None]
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
    for a, b, db in ((16.9, 17.25, 3), (63.15, 64.25, 4.5)):  # ключові слова, які губилися у фоні
        t = np.arange(N) / SR
        k = 10 ** (-db * np.clip(np.minimum(t - a + 0.12, b + 0.12 - t) / 0.12, 0, 1) / 20)[:, None]
        m, e = m * k, e * k
    m[int(65.43 * SR) : int(66.05 * SR)] = 0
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
