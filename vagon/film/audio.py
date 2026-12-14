# Звук фільму: шуми (кожна дія має звук), атмосфера локацій і м'яка музика.
# python3 audio.py VOICE.wav OUT_DIR → sfx.wav, music.wav, amb.wav (48 кГц, стерео)
import sys, wave, numpy as np

SR = 48000
DUR = 1578 / 30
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
def whistle(d=0.8):
    t = tt(d); f = 2900 + 120 * np.sign(np.sin(2 * np.pi * 26 * t))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35 + bp(rng.standard_normal(len(t)), 2000, 5000) * 0.08
    return y * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.08)
def step(g=1.0):
    t = tt(0.07); return (bp(rng.standard_normal(len(t)), 200, 2500) * np.exp(-t * 70) * 0.6 + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 50) * 0.4) * g
def chime2():
    y = np.zeros(int(1.7 * SR)); a = ding(659, 1.0); b = ding(523, 1.2)
    y[:len(a)] += a; y[int(0.45 * SR):int(0.45 * SR) + len(b)] += b; return y
def clack(g=1.0):
    t = tt(0.09); return (bp(rng.standard_normal(len(t)), 300, 3000) * np.exp(-t * 60) * 0.7 + np.sin(2 * np.pi * 140 * t) * np.exp(-t * 40) * 0.5) * g
# Б1: перон
S.add(0.25, chime2(), 0.45, 0.2)                         # станційний сигнал
S.add(2.9, click(), 1.2, 0.3); S.add(2.93, tick(1800, 0.8), 1, 0.3)   # годинник 23:47
def pas_x(t):  # приблизне положення пасажира для гучності кроків
    pts = [(3.9, 27.2), (6.0, 21.5), (9.0, 13.0), (12.0, 6.2), (14.6, 1.8), (15.2, 0.15)]
    return float(np.interp(t, [a for a, b in pts], [b for a, b in pts]))
for k, t0 in enumerate(np.arange(4.0, 15.15, 1 / 5.2)):
    x = pas_x(t0); g = 0.25 + 0.75 * max(0, 1 - x / 27)
    S.add(t0 + rng.uniform(-0.01, 0.01), step(g), 0.9, float(np.clip(x / 30, -0.8, 0.8)))
    if k % 6 == 3: S.add(t0 + 0.05, tap(), 0.5 * g, 0.2)   # валіза стукає
S.add(11.95, rustle(0.35), 0.9, -0.2)                   # свисток піднімається
for i in range(10): S.add(13.3 + i * 0.27, blip(660 * 2 ** (i / 12)), 0.55, -0.1)  # рахунок
S.add(15.15, whoosh(0.5), 0.6, 0); S.add(15.62, thunk(95), 1.0, 0); S.add(15.66, clack(0.6), 1, 0)
S.add(17.85, rustle(0.3), 0.5)
S.add(18.6, ding(988, 0.6), 0.45, -0.4)                 # табло підсвічується
S.add(19.95, sweep_down(0.6), 1.1)                      # пірнання в табло
# Б2: графік
S.add(22.35, sparkle(0.9), 1.0); S.add(22.4, pop(900), 0.8)
S.add(23.15, pop(1100), 0.6); S.add(24.6, pop(700), 0.9); S.add(24.65, ding(1318, 0.8), 0.4)
S.add(26.7, click(), 1.0, -0.4)
S.add(26.95, ding(880, 0.5), 0.35, -0.5); S.add(27.15, ding(880, 0.5), 0.35, -0.5)   # іграшковий гудок
for k, t0 in enumerate(np.arange(27.2, 29.0, 0.1)): S.add(t0, tick(2400 if k % 2 else 3000, 0.7), 1, -0.4)
for k, t0 in enumerate(np.arange(27.05, 29.6, 0.22)): S.add(t0, clack(0.35), 1, -0.3)
S.add(28.4, sting(330, 0.6, True), 0.6)
S.add(31.0, pop(1300), 0.9, -0.3); S.add(31.0, whoosh(1.3), 0.5); S.add(32.28, ding(2093, 0.4), 0.5, 0.3)
for i in range(1, 40): S.add(33.45 + (i - 1) * 0.055 + 0.72, ding(1800 + 300 * (i % 5), 0.25), 0.22, 0.3)
S.add(34.4, ding(1046, 1.0), 0.5); S.add(34.42, ding(1568, 0.9), 0.3)
# Б3: ривок, порожній перон, свисток, відправлення
S.add(35.85, whoosh(0.3, False), 1.4)
S.add(38.2, click(), 1.4, 0.3); S.add(39.25, click(), 1.4, 0.3)
S.add(40.75, rustle(0.35), 0.9, -0.2)
S.add(41.3, whistle(0.75), 0.9, -0.1)
dep = tt(DUR - 42.4); rumble = bp(rng.standard_normal(len(dep)), 40, 300) * np.minimum(1, dep / 2.5) * np.exp(-np.maximum(0, dep - 3.5) / 1.5) * 0.5
S.add(42.4, rumble, 1.0)
tk = 42.7
while tk < 45.4:  # стики рейок частішають
    v = 1.8 * (tk - 42.55); S.add(tk, clack(0.5 * max(0.2, 1 - (tk - 44.0) / 1.6)), 1, 0.2)
    tk += max(0.12, 1.6 / max(0.5, v * 2.2))
# Б4: наступна ніч
S.add(45.15, sparkle(0.8), 0.6)
S.add(48.8, rustle(0.3), 0.5, 0.3); S.add(50.85, rustle(0.35), 0.7, 0.2)
S.add(51.7, ding(784, 1.2), 0.35); S.add(51.75, ding(1175, 1.1), 0.25)

# ---------- атмосфера ----------
Amb = Bus()
def noise_bed(d, lo, hi, g):
    x = bp(rng.standard_normal(int(d * SR)), lo, hi); return x / np.abs(x).max() * g
def fade(x, a=0.15, r=0.15):
    na, nr = int(a * SR), int(r * SR); x = x.copy(); x[:na] *= np.linspace(0, 1, na); x[-nr:] *= np.linspace(1, 0, nr); return x
# вокзал: вітер, далеке місто, гул вагона (холостий хід)
for (a, b) in [(0, 20.6), (35.85, DUR)]:
    for p_ in (-0.4, 0.4): Amb.add(a, fade(noise_bed(b - a, 70, 500, 0.12), 0.05, 0.3), 1, p_)
    tt_ = tt(b - a); hum = (np.sin(2 * np.pi * 50 * tt_) * 0.5 + np.sin(2 * np.pi * 100 * tt_) * 0.25 + noise_bed(b - a, 100, 900, 0.3)) * 0.05
    if a > 30: hum *= np.clip(1 - (tt_ - (42.4 - a)) / 3.0, 0, 1) + np.clip((tt_ - (45.3 - a)) / 0.4, 0, 1)
    Amb.add(a, fade(hum, 0.05, 0.3), 1)
    for t0 in np.arange(a + 1.0, b - 1, 3.1):  # далекий автомобіль / гудок міста
        x = bp(rng.standard_normal(int(1.4 * SR)), 150, 900); x *= np.sin(np.pi * np.linspace(0, 1, len(x))) ** 2 * 0.03
        Amb.add(t0 + rng.uniform(0, 1), x, 1, rng.uniform(-0.8, 0.8))
# графік: тихий «паперовий» гул
t_ = tt(15.6); Amb.add(20.45, fade((np.sin(2 * np.pi * 110 * t_) * 0.3 + noise_bed(15.6, 2500, 7000, 0.3)) * 0.06), 1)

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
        if 19.9 < tk < 20.7 or 35.8 < tk < 45.2: continue  # пірнання; у Б3 лише пед
        m = ch[[0, 1, 2, 3, 2, 1, 3, 2][k]] + 12
        Mu.add(tk, note(mid(m), 0.5), 0.07 if tk < 45.3 else 0.085, 0.4 if k % 2 else -0.4)

out = sys.argv[2] if len(sys.argv) > 2 else '.'
def save(path, b):
    x = np.stack([b.L, b.R], 1); x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
save(f'{out}/sfx.wav', S); save(f'{out}/amb.wav', Amb); save(f'{out}/music.wav', Mu)
print('ok', DUR)
