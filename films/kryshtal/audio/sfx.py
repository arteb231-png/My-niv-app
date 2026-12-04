"""Шуми й музика для «Келих і резонанс» (§9: звук на кожну дію; без пауз > 0.25 с).
python3 -I audio/sfx.py audio/sfx.wav audio/music.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 62.5
N = int(SR * DUR)
rng = np.random.default_rng(11)


def env(n, a=0.005, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def onepole(x, k):
    from scipy.signal import lfilter
    return lfilter([k], [1, k - 1], x)


def lp(x, k):
    try:
        return onepole(x, k)
    except Exception:
        y = np.zeros_like(x); acc = 0.0
        for i, v in enumerate(x):
            acc += k * (v - acc); y[i] = acc
        return y


def hp(x, k):
    return x - lp(x, k)


def put(buf, at, sig, gain=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def noise(d):
    return rng.standard_normal(int(d * SR))


def tone(f, dur, d=0.15, a=0.002, harm=(1, 0.5, 0.25)):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(h * np.sin(2 * np.pi * f * (k + 1) * t) for k, h in enumerate(harm))
    return s * env(n, a, d)


def bell(f, dur, d, detune=1.0):
    """Скляний дзвін: основний тон + негармонічні партіали."""
    n = int(dur * SR); t = np.arange(n) / SR
    parts = [(1, 1, d), (2.32 * detune, 0.35, d * 0.5), (4.25, 0.18, d * 0.3), (6.8, 0.08, d * 0.2)]
    return sum(g * np.sin(2 * np.pi * f * m * t) * np.exp(-t / dd) for m, g, dd in parts) * np.minimum(1, t / 0.001)


def whoosh(dur, k0, k1):
    n = int(dur * SR); x = rng.standard_normal(n)
    y = np.zeros(n); acc = 0.0; ks = np.linspace(k0, k1, n)
    for i in range(n):
        acc += ks[i] * (x[i] - acc); y[i] = acc
    return y * np.sin(np.pi * np.arange(n) / n)


def crash(dur=1.2, bright=1.0):
    """Розбите скло: тріск + десятки дрібних дзвонів."""
    n = int(dur * SR); t = np.arange(n) / SR
    s = hp(rng.standard_normal(n), 0.5) * np.exp(-t / 0.08) * 1.2
    s += hp(rng.standard_normal(n), 0.25) * np.exp(-t / 0.35) * 0.35
    for _ in range(int(40 * bright)):
        at = rng.random() ** 2 * dur * 0.7
        f = 2500 + rng.random() * 6500
        m = int(0.12 * SR); tt = np.arange(m) / SR
        tin = np.sin(2 * np.pi * f * tt) * np.exp(-tt / (0.02 + rng.random() * 0.05))
        i = int(at * SR); j = min(n, i + m); s[i:j] += tin[: j - i] * (0.15 + rng.random() * 0.25)
    return s


sfx = np.zeros(N)
# гак: келих злітає вгору (свист) + «дзінь» відблиску
put(sfx, 0.02, whoosh(0.4, 0.05, 0.3), 0.35)
put(sfx, 0.45, bell(1760, 1.0, 0.25), 0.12)
# табло й дошка: поп-ки на появу цифр
for at in [5.27, 5.89, 7.42, 7.67, 8.65, 9.6]:
    put(sfx, at, tone(1320 if at != 7.67 else 1760, 0.15, 0.05, harm=(1, 0.3)), 0.12)
put(sfx, 7.67, bell(2093, 0.8, 0.3), 0.08)            # 0 ₴ — «каса»
put(sfx, 9.6, lp(noise(0.6), 0.08) * env(int(0.6 * SR), 0.05, 0.2), 0.3)   # плюх мийки
# келих стає на стіл: клац скла
put(sfx, 12.88, bell(2600, 0.6, 0.08), 0.2); put(sfx, 12.88, hp(noise(0.03), 0.4) * env(int(0.03 * SR), 0.0005, 0.006), 0.4)
# «опера» шефа: вібрато-фальцет під словом
n = int(1.2 * SR); tt = np.arange(n) / SR
op = np.sin(2 * np.pi * 523 * (tt + 0.004 * np.sin(2 * np.pi * 5.5 * tt) / (2 * np.pi * 5.5) * 2 * np.pi)) * np.minimum(1, tt / 0.1) * np.exp(-tt / 0.9)
put(sfx, 13.6, op, 0.05)
# вдих
put(sfx, 15.6, whoosh(1.4, 0.02, 0.12), 0.25)
# КРИК 1 і 2: рев вітру + гул (диктор зверху; §9 «удар над голосом»)
for at, d, g in [(17.16, 2.1, 0.6), (23.34, 1.7, 0.75)]:
    n = int(d * SR); tt = np.arange(n) / SR
    roar = lp(rng.standard_normal(n), 0.12) * 3 + hp(rng.standard_normal(n), 0.6) * 0.15
    saw = 2 * ((tt * 180) % 1) - 1
    roar += lp(saw, 0.2) * 0.4
    e = np.minimum(1, tt / 0.06) * np.minimum(1, (d - tt) / 0.3)
    put(sfx, at, roar * e, g)
    put(sfx, at, np.sin(2 * np.pi * 50 * tt) * e, 0.25)
# табло тремтить
n = int(0.95 * SR); tt = np.arange(n) / SR
put(sfx, 19.27, hp(rng.standard_normal(n), 0.4) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 24 * tt))) * np.exp(-tt / 0.6), 0.2)
# свічки гаснуть: «пфф»
for at in [20.66, 20.78]:
    put(sfx, at, lp(noise(0.3), 0.15) * env(int(0.3 * SR), 0.01, 0.08), 0.45)
# «ані тріщинки» — тихий чистий дзвін
put(sfx, 22.3, bell(880, 1.0, 0.25), 0.06)
# «Нічого» — сумний писк
put(sfx, 25.05, tone(330, 0.5, 0.25, harm=(1, 0.2)), 0.1)
# фартух: шурх
put(sfx, 26.4, whoosh(0.35, 0.1, 0.4), 0.3)
put(sfx, 27.93, whoosh(0.3, 0.08, 0.35), 0.25)
# «ЯК?» — поп; «резонанс» — арфа вгору
put(sfx, 28.73, tone(660, 0.2, 0.08), 0.12)
for i, f in enumerate([440, 554, 659, 880, 1109, 1319]):
    put(sfx, 31.5 + i * 0.12, tone(f, 0.8, 0.35, harm=(1, 0.3, 0.1)), 0.1)
# стук нігтем: ДЗІНЬ на 880 Гц (справжня нота келиха)
put(sfx, 36.07, hp(noise(0.02), 0.5) * env(int(0.02 * SR), 0.0003, 0.004), 0.5)
put(sfx, 36.07, bell(880, 3.5, 1.1), 0.32)
# спів хлопця: чиста 880 з вібрато + келих підспівує дедалі гучніше (биття → резонанс)
t0, t1 = 42.47, 51.49
n = int((t1 - t0) * SR); tt = np.arange(n) / SR
fv = 640 + (880 - 640) * np.clip(tt / 0.87, 0, 1) ** 0.6
ph = 2 * np.pi * np.cumsum(fv * (1 + 0.004 * np.sin(2 * np.pi * 5 * tt))) / SR
voice = (np.sin(ph) + 0.25 * np.sin(2 * ph)) * np.minimum(1, tt / 0.2)
put(sfx, t0, voice, 0.07)
grow = np.clip((tt - 0.6) / (t1 - t0 - 0.6), 0, 1) ** 2
glass = np.sin(2 * np.pi * 880 * tt) * grow * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * tt))
put(sfx, t0, glass, 0.16)
# ДЗЕНЬ!
put(sfx, 51.49, crash(1.6, 1.4), 0.9)
put(sfx, 51.49, np.sin(2 * np.pi * 60 * np.arange(int(0.4 * SR)) / SR) * np.exp(-np.arange(int(0.4 * SR)) / SR / 0.1), 0.6)
# фанфарка перемоги
for i, f in enumerate([523, 659, 784, 1047]):
    put(sfx, 52.3 + i * 0.09, tone(f, 0.4, 0.2, harm=(1, 0.5, 0.3)), 0.09)
# полиця: 40 келихів підхоплюють ноту
t0, t1 = 53.74, 58.11
n = int((t1 - t0) * SR); tt = np.arange(n) / SR
chorus = sum(np.sin(2 * np.pi * 880 * (1 + (k - 3) * 0.0012) * tt + k) for k in range(7)) / 7
put(sfx, t0, chorus * (tt / tt[-1]) ** 1.5 * np.minimum(1, tt / 0.3), 0.22)
rat = hp(rng.standard_normal(n), 0.5) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 19 * tt))) * (tt / tt[-1]) ** 2
put(sfx, t0, rat, 0.1)
# каскад: хвиля розбитого скла
for i in range(26):
    put(sfx, 58.11 + i * 0.022 + rng.random() * 0.02, crash(0.9, 0.35), 0.28)
put(sfx, 58.11, crash(2.2, 1.6), 0.55)
# «безкоштовний» — касовий дзвоник; «мінус сорок» — туба донизу
put(sfx, 58.7, bell(2637, 1.0, 0.35), 0.1); put(sfx, 58.7, bell(3136, 1.0, 0.3), 0.06)
for i, f in enumerate([98.0, 92.5, 87.3, 73.4]):
    n = int((0.42 if i < 3 else 1.0) * SR); tt = np.arange(n) / SR
    s = np.tanh(2.2 * np.sin(2 * np.pi * f * (1 + 0.006 * np.sin(2 * np.pi * 5 * tt)) * tt)) * np.minimum(1, tt / 0.03) * np.exp(-tt / (0.5 if i < 3 else 0.9))
    put(sfx, 60.3 + i * 0.4, s, 0.28)
# навшпиньки (кроки хлопця)
for k in range(8):
    put(sfx, 59.9 + k * 0.3, lp(noise(0.05), 0.3) * env(int(0.05 * SR), 0.001, 0.015), 0.25)

# ---------- музика: легке танго-піцикато (Am–Dm–E–Am), стихає перед ДЗЕНЬ ----------
mus = np.zeros(N)
chords = [[220.0, 261.6, 329.6], [146.8, 220.0, 293.7], [164.8, 207.7, 246.9], [220.0, 261.6, 329.6]]
beat = 0.3
for b in range(int(DUR / beat)):
    at = b * beat
    ch = chords[(b // 8) % 4]
    accent = b % 8 in (0, 3, 6)
    put(mus, at, tone(ch[0] / 2, 0.35, 0.12, harm=(1, 0.3)), 0.4 if b % 4 == 0 else 0.0)
    put(mus, at, tone(ch[[1, 2, 1, 0][b % 4]] * (2 if accent else 1), 0.3, 0.08, harm=(1, 0.35, 0.1)), 0.22 if accent else 0.12)
# огинаюча музики: тихіше під криком/співом, тиша (з дзвоном келиха) перед кульмінацією
envm = np.ones(N); tt = np.arange(N) / SR
for a, b, lvl in [(17.0, 19.3, 0.35), (23.2, 25.0, 0.35), (36.0, 38.0, 0.4), (42.3, 51.49, 0.25), (51.49, 52.2, 0.0), (53.7, 58.1, 0.3), (58.1, 59.6, 0.5)]:
    m = (tt >= a) & (tt < b); envm[m] = np.minimum(envm[m], lvl)
envm = np.convolve(envm, np.ones(int(0.15 * SR)) / int(0.15 * SR), mode='same')
mus *= envm


def save(path, x):
    x = x / max(1e-9, np.max(np.abs(x))) * 0.8
    st = np.stack([x, x], 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())


save(sys.argv[1], sfx)
save(sys.argv[2], mus)
print('ok')
