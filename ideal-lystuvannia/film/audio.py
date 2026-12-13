# Звук фільму: шуми (кожна дія має звук), атмосфера локацій і м'яка музика.
# python3 audio.py VOICE.wav OUT_DIR → sfx.wav, music.wav, amb.wav (48 кГц, стерео)
import sys, wave, numpy as np

SR = 48000
DUR = 1736 / 30
N = int(DUR * SR)
rng = np.random.default_rng(7)

def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=0.1):
    e = np.ones(n); na = max(1, int(a * SR)); nr = max(1, min(n, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.exp(-np.linspace(0, 6, nr)); return e
def lp(x, a):  # однополюсний ФНЧ, a ∈ (0,1)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y
def lpv(x, cut):  # швидкий ФНЧ через FFT
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / cut) ** 4), len(x))
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / hi) ** 4) / (1 + (lo / np.maximum(f, 1)) ** 4), len(x))

class Bus:
    def __init__(s): s.L = np.zeros(N); s.R = np.zeros(N)
    def add(s, t0, x, g=1.0, pan=0.0):
        i = int(t0 * SR)
        if i >= N: return
        x = x[: N - i] * g; gl = np.cos((pan + 1) * np.pi / 4); gr = np.sin((pan + 1) * np.pi / 4)
        s.L[i:i + len(x)] += x * gl * 1.414; s.R[i:i + len(x)] += x * gr * 1.414

# ---------- шуми ----------
def whoosh(d, up=True):
    n = int(d * SR); x = rng.standard_normal(n); t = np.linspace(0, 1, n)
    e = np.sin(np.pi * t) ** 2; lo, hi = bp(x, 150, 700), bp(x, 900, 5000)
    m = t if up else 1 - t
    y = lo * (1 - m) + hi * m * 0.8
    return y / (np.abs(y).max() + 1e-9) * e * 0.5
def pop(f=900):
    t = tt(0.09); fr = f * (1 + 2 * np.exp(-t * 60))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 45) * 0.6
def tick(f=2800, g=1.0):
    t = tt(0.04); return (np.sin(2 * np.pi * f * t) + 0.5 * rng.standard_normal(len(t))) * np.exp(-t * 180) * 0.35 * g
def tap():
    t = tt(0.03); return bp(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 220) * 0.5
def ding(f=1320, d=0.9):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 8)) * np.exp(-t * 5) * 0.3
def blip(f):
    t = tt(0.07); return np.sign(np.sin(2 * np.pi * f * t)) * 0.12 * np.exp(-t * 50) + np.sin(2 * np.pi * f * t) * 0.2 * np.exp(-t * 40)
def flip():
    t = tt(0.16); return bp(rng.standard_normal(len(t)), 800, 7000) * (np.sin(np.pi * t / 0.16) ** 3) * 0.45
def thunk(f=110):
    t = tt(0.25); return (np.sin(2 * np.pi * f * t * (1 + np.exp(-t * 30))) * np.exp(-t * 22) * 0.8 + bp(rng.standard_normal(len(t)), 300, 2500) * np.exp(-t * 90) * 0.3)
def click():
    t = tt(0.06); return (bp(rng.standard_normal(len(t)), 1000, 9000) * np.exp(-t * 150) + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 120) * 0.4) * 0.6
def sparkle(d=0.9):
    y = np.zeros(int(d * SR))
    for k in range(9):
        f = rng.uniform(2500, 5200); i = int(rng.uniform(0, d - 0.25) * SR); t = tt(0.25)
        y[i:i + len(t)] += np.sin(2 * np.pi * f * t) * np.exp(-t * 18) * 0.12
    return y
def sting(f0=220, d=0.6, down=False):
    t = tt(d); fr = f0 * (1 - 0.45 * t / d if down else 1 + 0.5 * t / d)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 3) * (1 - np.exp(-t * 80)) * 0.3
def rustle(d=0.4):
    t = tt(d); return bp(rng.standard_normal(len(t)), 600, 4000) * np.sin(np.pi * t / d) ** 2 * 0.25
def sweep_down(d=0.7):
    t = tt(d); fr = 1200 * np.exp(-t * 4) + 80
    return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * 0.25 + whoosh(d, False)) * np.sin(np.pi * t / d)

S = Bus()
# Д1: бульбашки
S.add(0.0, whoosh(1.6), 0.8, 0.3); S.add(1.58, pop(1000), 1, 0.4); S.add(1.62, ding(1568, 0.6), 0.5, 0.4)
S.add(2.6, whoosh(1.3), 0.8, -0.3); S.add(3.88, pop(850), 1, -0.4)
for i, t0 in enumerate(np.arange(6.4, 9.0, 0.13)): S.add(t0 + rng.uniform(0, 0.04), tap(), 0.5 + 0.2 * (i % 3 == 0), -0.2)
S.add(9.0, tick(2600, 1.4), 1, 0.3); S.add(9.5, tick(2200, 1.2), 1, 0.3); S.add(10.0, tick(2600, 1.2), 1, 0.3); S.add(10.5, tick(2200, 1.0), 1, 0.3)
S.add(10.72, click(), 1, -0.3); S.add(10.8, ding(1046, 0.5), 0.4, -0.3)
S.add(11.2, whoosh(2.6), 0.9, 0); S.add(13.78, pop(1200), 1, 0.4); S.add(13.85, sparkle(0.8), 1, 0.4)
S.add(14.6, sting(330, 0.4, True), 0.6, 0.5)  # кривиться
S.add(15.8, sting(260, 0.5), 0.5, 0.5)
# Д2: наплив часу, календар, лічильник, сердечка, каблучка
S.add(18.35, whoosh(0.5), 0.6)
for i in range(6): S.add(18.65 + i * 0.16, flip(), 1, -0.3 + 0.1 * i)
for i in range(18): S.add(19.75 + i * 0.055, blip(900 + i * 60), 0.7, 0.2)
S.add(20.78, ding(1760, 0.7), 0.6, 0.2)
for i in range(5): S.add(21.0 + i * 0.2, pop(1400 + 120 * i), 0.5, -0.4 + 0.2 * i)
S.add(22.36, rustle(0.4), 1, 0.2); S.add(23.0, click(), 1.1, 0.2); S.add(23.1, sparkle(0.7), 1.2, 0.2)
# Д3: ривок, кафе
S.add(23.72, whoosh(0.3, False), 1.4)
for k, t0 in enumerate(np.arange(27.0, 30.3, 0.5)): S.add(t0, tick(2400 if k % 2 else 2900, 1.3), 1, -0.5)
S.add(30.22, rustle(0.45), 1, 0.4)
S.add(31.6, sting(196, 0.9), 0.8); S.add(33.4, sting(440, 0.35, True), 0.5)
# Д4: пірнання в екран
S.add(34.15, sweep_down(0.6), 1.2)
for i in range(3): S.add(35.85 + i * 0.25, blip(523 * 2 ** (i * 4 / 12)), 1.0, -0.4 + 0.4 * i)
S.add(38.25, whoosh(0.6), 0.7); S.add(38.85, thunk(140), 0.9)
S.add(39.2, sting(300, 0.7, True), 0.8)
tA = []
t0 = 40.5
while t0 < 44.6:
    tA.append(t0); t0 += 1.0 if t0 < 41.44 else 1 / 2.6
for i, t0 in enumerate(tA): S.add(t0, blip(880 if i % 2 else 988), 0.8, -0.6 if i % 2 else 0.6)
S.add(43.36, ding(784, 1.2), 0.5); S.add(43.36, ding(1568, 1.0), 0.3)
# Д5: телефони «балакають», перевертання, світанок
for i, t0 in enumerate(np.arange(44.8, 48.6, 0.21)): S.add(t0 + rng.uniform(0, 0.05), blip(1400 + 200 * (i % 4)), 0.35, -0.3 if i % 2 else 0.3)
S.add(49.75, rustle(0.3), 0.8, -0.3); S.add(50.2, thunk(120), 0.8, -0.3)
S.add(51.3, rustle(0.3), 0.8, 0.3); S.add(51.75, thunk(105), 0.8, 0.3)
S.add(54.6, whoosh(0.6), 0.5); S.add(54.85, sparkle(0.9), 0.8)

# ---------- атмосфера ----------
Amb = Bus()
def noise_bed(d, lo, hi, g):
    x = bp(rng.standard_normal(int(d * SR)), lo, hi); return x / np.abs(x).max() * g
def fade(x, a=0.15, r=0.15):
    na, nr = int(a * SR), int(r * SR); x = x.copy(); x[:na] *= np.linspace(0, 1, na); x[-nr:] *= np.linspace(1, 0, nr); return x
# ніч: вітер + цвіркуни
d = 18.75; Amb.add(0, fade(noise_bed(d, 80, 600, 0.12)), 1, -0.2); Amb.add(0, fade(noise_bed(d, 80, 600, 0.12)), 1, 0.2)
for t0 in np.arange(0.3, 18.5, 0.9):
    t = tt(0.18); c = np.sin(2 * np.pi * 4300 * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 30 * t))) * np.sin(np.pi * t / 0.18) * 0.03
    Amb.add(t0 + rng.uniform(0, 0.3), c, 1, rng.uniform(-0.8, 0.8))
# кімната вдень/вночі
Amb.add(18.35, fade(noise_bed(5.5, 60, 400, 0.07)), 1)
# кафе: гомін, посуд
for (a, b) in [(23.8, 34.45), (44.7, 57.9)]:
    for p in (-0.5, 0.5): Amb.add(a, fade(noise_bed(b - a, 250, 2500, 0.06), 0.05, 0.3), 1, p)
    for t0 in np.arange(a + 0.5, b - 0.5, 1.7):
        if 27.0 < t0 < 30.2: continue  # тиша
        t = tt(0.12); Amb.add(t0 + rng.uniform(0, 1), np.sin(2 * np.pi * rng.uniform(2500, 4000) * t) * np.exp(-t * 40) * 0.05, 1, rng.uniform(-0.7, 0.7))
# Тиша: гомін стихає (дає тишу кадру, але без цифрової тиші)
# всередині телефона: цифровий гул
t = tt(10.4); hum = (np.sin(2 * np.pi * 55 * t) * 0.6 + np.sin(2 * np.pi * 110 * t) * 0.3 + noise_bed(10.4, 2000, 8000, 0.2)) * 0.08
Amb.add(34.35, fade(hum), 1)
# світанок: птахи
for t0 in np.arange(55.0, 57.6, 0.45):
    t = tt(0.12); f = rng.uniform(3000, 4200) * (1 + 0.3 * np.sin(2 * np.pi * 18 * t))
    Amb.add(t0 + rng.uniform(0, 0.2), np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.12) * 0.05, 1, rng.uniform(-0.8, 0.8))
# приглушення гомону в «Тиші»
duck = np.ones(N); i0, i1, i2, i3 = [int(x * SR) for x in (26.6, 27.0, 30.0, 30.5)]
duck[i0:i1] = np.linspace(1, 0.25, i1 - i0); duck[i1:i2] = 0.25; duck[i2:i3] = np.linspace(0.25, 1, i3 - i2)
Amb.L *= duck; Amb.R *= duck

# ---------- музика: м'який пед + щипкові арпеджіо ----------
Mu = Bus()
def note(f, d, kind='pluck'):
    t = tt(d)
    if kind == 'pluck':
        y = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.5 for k in range(1, 6)) * np.exp(-t * 6) * (1 - np.exp(-t * 400))
    else:
        y = sum(np.sin(2 * np.pi * f * k * t + k) / k ** 2 for k in range(1, 4)) * (1 + 0.1 * np.sin(2 * np.pi * 5 * t))
        y *= np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)
    return y
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
chords = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]]  # Cmaj7 Am7 Fmaj7 G
beat = 60 / 100
bar = 4 * beat
for bi, b0 in enumerate(np.arange(0, DUR, bar)):
    ch = chords[bi % 4]
    for m in ch[:3]: Mu.add(b0, note(mid(m - 12), bar + 0.6, 'pad'), 0.05, -0.3 + 0.3 * ch.index(m))
    for k in range(8):
        tk = b0 + k * beat / 2
        if 26.8 < tk < 30.2 or 34.3 < tk < 34.9: continue  # тиша та пірнання
        m = ch[[0, 1, 2, 3, 2, 1, 3, 2][k]] + 12
        Mu.add(tk, note(mid(m), 0.5), 0.07 if tk < 54.8 else 0.09, 0.4 if k % 2 else -0.4)

out = sys.argv[2] if len(sys.argv) > 2 else '.'
def save(path, b):
    x = np.stack([b.L, b.R], 1); x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
save(f'{out}/sfx.wav', S); save(f'{out}/amb.wav', Amb); save(f'{out}/music.wav', Mu)
print('ok', DUR)
