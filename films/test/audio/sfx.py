"""Синтез шумів і музичної підкладки для тесту «Тостер і лід» (§9: звук на кожну дію).
python3 audio/sfx.py audio/sfx.wav audio/music.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 12.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR


def env(n, a=0.005, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def lp(x, k):  # простий однополюсний НЧ-фільтр
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += k * (v - acc); y[i] = acc
    return y


def hp(x, k):
    return x - lp(x, k)


def put(buf, at, sig, gain=1.0):
    i = int(at * SR)
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


sfx = np.zeros(N)

def whoosh(dur, k0, k1):
    n = int(dur * SR); x = rng.standard_normal(n)
    ks = np.linspace(k0, k1, n); y = np.zeros(n); acc = 0.0
    for i in range(n):
        acc += ks[i] * (x[i] - acc); y[i] = acc
    return y * np.sin(np.pi * np.arange(n) / n)

def tone(f, dur, d=0.15, a=0.002, harm=(1, 0.5, 0.25)):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(h * np.sin(2 * np.pi * f * (k + 1) * t) for k, h in enumerate(harm))
    return s * env(n, a, d)

def click(dur=0.03):
    n = int(dur * SR); return hp(rng.standard_normal(n), 0.3) * env(n, 0.0005, 0.006)

# кидки кубика й ловіння
put(sfx, 0.12, whoosh(0.25, 0.05, 0.2), 0.25)
put(sfx, 0.72, click(0.05), 0.5); put(sfx, 0.72, tone(900, 0.08, 0.02), 0.08)
put(sfx, 1.32, whoosh(0.3, 0.05, 0.25), 0.25)
# дзень! лід у металевій щілині + шипіння інею
for f, g in [(2350, 0.25), (3480, 0.15), (5200, 0.08)]:
    put(sfx, 1.8, tone(f, 0.6, 0.18, harm=(1,)), g)
put(sfx, 1.82, hp(rng.standard_normal(int(0.45 * SR)), 0.5) * env(int(0.45 * SR), 0.02, 0.12), 0.12)
# клац важеля + пружина
put(sfx, 2.22, click(0.04), 0.9)
put(sfx, 2.28, tone(140, 0.25, 0.06, harm=(1, 0.6)), 0.25)
# гул тостера, поки гріє
n = int((9.15 - 2.3) * SR); tt = np.arange(n) / SR
hum = (np.sin(2 * np.pi * 100 * tt) + 0.4 * np.sin(2 * np.pi * 200 * tt)) * np.minimum(1, tt / 0.3)
hum *= np.minimum(1, (n - np.arange(n)) / (0.05 * SR))
put(sfx, 2.3, hum, 0.025)
# тики табло 20→200 і «дзінь» на 200
for i, at in enumerate(np.linspace(3.3, 4.1, 10)):
    put(sfx, at, tone(1200 + i * 60, 0.05, 0.015, harm=(1,)), 0.08)
put(sfx, 4.15, tone(1760, 0.5, 0.2, harm=(1, 0.3)), 0.22)
put(sfx, 4.15, tone(2640, 0.5, 0.18, harm=(1,)), 0.12)
# тремтіння (дедалі сильніше) і булькання
n = int((7.84 - 5.7) * SR); tt = np.arange(n) / SR
rattle = hp(rng.standard_normal(n), 0.4) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 26 * tt))) * (tt / tt[-1]) ** 1.5
put(sfx, 5.7, rattle, 0.22)
for i in range(22):
    at = 6.56 + rng.random() * 1.25
    f = 300 + rng.random() * 500
    n2 = int(0.06 * SR); t2 = np.arange(n2) / SR
    put(sfx, at, np.sin(2 * np.pi * (f + 2500 * t2) * t2) * env(n2, 0.002, 0.02), 0.12)
# «ЧХА!» — вибух пари: удар над голосом (§9)
n = int(1.6 * SR); tt = np.arange(n) / SR
burst = lp(rng.standard_normal(n), 0.35) * (np.minimum(1, tt / 0.01) * np.exp(-tt / 0.45))
burst += hp(rng.standard_normal(n), 0.2) * np.exp(-tt / 0.7) * 0.6
put(sfx, 7.83, burst, 0.9)
put(sfx, 7.84, np.sin(2 * np.pi * 55 * tt[: int(0.4 * SR)]) * np.exp(-tt[: int(0.4 * SR)] / 0.12), 0.7)
# приземлення
put(sfx, 8.35, np.sin(2 * np.pi * 70 * tt[: int(0.25 * SR)]) * np.exp(-tt[: int(0.25 * SR)] / 0.05), 0.6)
put(sfx, 8.35, click(0.06), 0.4)
# «буньк» — тост вилітає (пружина)
n = int(0.5 * SR); tt = np.arange(n) / SR
put(sfx, 9.15, np.sin(2 * np.pi * (220 + 120 * np.sin(2 * np.pi * 9 * tt)) * tt) * np.exp(-tt / 0.18), 0.35)
put(sfx, 9.15, click(0.04), 0.7)
# хлюп — мокрий тост у кулаку
n = int(0.3 * SR); tt = np.arange(n) / SR
put(sfx, 9.47, lp(rng.standard_normal(n), 0.15) * np.exp(-tt / 0.07), 1.0)
put(sfx, 9.47, np.sin(2 * np.pi * (500 - 900 * tt) * tt) * np.exp(-tt / 0.06), 0.25)
# краплі
for at in [9.95, 10.55, 11.2, 11.75]:
    n = int(0.12 * SR); tt = np.arange(n) / SR
    put(sfx, at, np.sin(2 * np.pi * (900 + 2200 * tt) * tt) * env(n, 0.001, 0.03), 0.22)

# музика: легкий піцикато-цикл (C–Am–F–G), тихо під голосом
mus = np.zeros(N)
chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]]
beat = 0.25
for b in range(int(DUR / beat)):
    ch = chords[(b // 8) % 4]
    f = ch[[0, 1, 2, 1][b % 4]] * (2 if b % 8 in (3, 7) else 1)
    put(mus, b * beat, tone(f, 0.4, 0.09, harm=(1, 0.35, 0.1)), 0.3)
    if b % 4 == 0:
        put(mus, b * beat, tone(ch[0] / 2, 0.5, 0.2, harm=(1, 0.2)), 0.35)
# фінальний «сумний тромбон» на розчаруванні
for i, f in enumerate([233.1, 220.0, 207.7, 196.0]):
    n = int(0.42 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * (1 + 0.006 * np.sin(2 * np.pi * 5 * tt)) * tt)
    s = np.tanh(2.5 * s) * np.minimum(1, tt / 0.03) * np.exp(-tt / 0.5)
    put(mus, 10.2 + i * 0.42, s, 0.22)
fade = np.ones(N); fade[-int(0.15 * SR):] = np.linspace(1, 0.85, int(0.15 * SR))
mus *= fade


def save(path, x):
    x = x / max(1e-9, np.max(np.abs(x))) * 0.8
    st = np.stack([x, x], 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())

save(sys.argv[1], sfx)
save(sys.argv[2], mus)
print('ok')
