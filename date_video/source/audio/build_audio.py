# Звук «Незручного першого побачення»: атмосфери + ефекти на кожну дію (§16.3) + музика (§16.4). Голос — окремо.
import numpy as np, wave
from scipy.signal import butter, sosfilt
SR = 48000; DUR = 63.6; N = int(SR * DUR); t = np.arange(N) / SR
rng = np.random.default_rng(6)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def env(n, a, r): e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na); nr = max(1, int(r * SR)); e[-nr:] *= np.linspace(1, 0, nr) ** 2; return e
def sm(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def put(bus, sig, at, pan=0.0, g=1.0):
    i = int(at * SR); n = min(len(sig), N - i)
    if n <= 0 or i < 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    bus[0, i:i + n] += sig[:n] * g * l * 1.414; bus[1, i:i + n] += sig[:n] * g * r * 1.414
fx = np.zeros((2, N)); amb = np.zeros((2, N)); mus = np.zeros((2, N))
X = lambda d: np.arange(int(d * SR)) / SR

# ---- звукові «цеглинки» ----
def whoosh(d, lo, hi, peak=0.6):
    n = int(d * SR); x = np.linspace(0, 1, n); e = np.where(x < peak, (x / peak) ** 2.2, ((1 - x) / (1 - peak)) ** 1.6)
    no = rng.standard_normal(n); out = np.zeros(n); seg = 2048
    for s0 in range(0, n, seg // 2):
        fc = lo * (hi / lo) ** np.sin(np.pi * min(1, s0 / n)); ch = bp(no[s0:s0 + seg], fc * 0.6, min(fc * 1.6, 20000)); out[s0:s0 + len(ch)] += ch * np.hanning(len(ch))
    return out * e
def thump(d=0.35, f=90):
    x = X(d); return (np.sin(2 * np.pi * f * x * (1 - 0.4 * x)) * np.exp(-x * 18) + lp(rng.standard_normal(len(x)), 900) * np.exp(-x * 40) * 0.8)
def jingle(k=6, d=0.9, bright=1.0):
    out = np.zeros(int(d * SR) + SR // 2)
    for j in range(k):
        at = rng.uniform(0, d * 0.5); x = X(0.6); f0 = rng.uniform(2600, 4200) * bright
        s = sum(a * np.sin(2 * np.pi * f0 * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 9), (2.76, 0.5, 14), (5.4, 0.25, 20)])
        i = int(at * SR); out[i:i + len(s)] += s * rng.uniform(0.5, 1) * np.minimum(1, x / 0.001)
    return out
def steps(n, gap, soft=1.0, lo=200, hi=2500):
    out = np.zeros(int((n * gap + 0.3) * SR))
    for k in range(n):
        x = X(0.12); s = bp(rng.standard_normal(len(x)), lo, hi) * np.exp(-x * 45) + np.sin(2 * np.pi * 110 * x) * np.exp(-x * 40) * 0.6
        i = int((k * gap + rng.uniform(-0.01, 0.01)) * SR); i = max(0, i); out[i:i + len(s)] += s * soft * rng.uniform(0.7, 1)
    return out
def creak(d=0.6, f0=170):
    x = X(d); f = f0 + 60 * np.sin(2 * np.pi * 2.5 * x) + 40 * x
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (rng.random(len(x)) > 0.3); return bp(s.astype(float), 350, 2400) * env(len(x), 0.05, 0.2)
def wood_bang(d=0.5, f=140):
    x = X(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 22) + 0.5 * np.sin(2 * np.pi * f * 2.3 * x) * np.exp(-x * 30) + bp(rng.standard_normal(len(x)), 300, 3000) * np.exp(-x * 60))
def chime(f=1568, d=1.6):
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 2.4), (2.0, 0.35, 3.5), (3.01, 0.2, 5)]) * np.minimum(1, x / 0.003)
def bell(f=196, d=4.0):
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 0.8), (2.0, 0.6, 1.1), (2.4, 0.4, 1.4), (3.0, 0.3, 1.8), (4.2, 0.2, 2.5)]) * np.minimum(1, x / 0.004)
def flutter(d=0.6):
    x = X(d); return bp(rng.standard_normal(len(x)), 300, 2000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 26 * x))) * env(len(x), 0.05, 0.15)
def boing(d=0.55, f=220):
    x = X(d); ph = 2 * np.pi * np.cumsum(f * (1 + 0.5 * np.sin(2 * np.pi * 14 * x) * np.exp(-x * 5))) / SR; return np.sin(ph) * np.exp(-x * 5.5) * np.minimum(1, x / 0.005)
def puff(d=0.7):
    x = X(d); return lp(rng.standard_normal(len(x)), 500) * env(len(x), 0.02, 0.5) + lp(rng.standard_normal(len(x)), 150) * np.exp(-x * 6) * 0.8
def rustle(d=0.4):
    x = X(d); return hp(rng.standard_normal(len(x)) * (rng.random(len(x)) > 0.55), 2200) * env(len(x), 0.04, 0.2)
def shimmer(d=1.2, n=24, lo=1800, hi=5200):
    out = np.zeros(int((d + 0.8) * SR))
    for k in range(n):
        at = k / n * d; f = lo * (hi / lo) ** (k / n); x = X(0.7); s = np.sin(2 * np.pi * f * x) * np.exp(-x * 6) * np.minimum(1, x / 0.002)
        i = int(at * SR); out[i:i + len(s)] += s * 0.6
    return out


def beep(f=2700, d=0.11):
    x = X(d); return np.sin(2 * np.pi * f * x) * env(len(x), 0.004, 0.02)
def tick(f=3200):
    x = X(0.03); return bp(rng.standard_normal(len(x)), f * 0.7, f * 1.4) * np.exp(-x * 220) + np.sin(2 * np.pi * f * x) * np.exp(-x * 160) * 0.4
def shopbell(d=1.4):
    a = chime(2093, d); n = len(a); b = 0.7 * chime(2637, d)[:n]; c = np.pad(0.5 * chime(3136, d), (int(0.06 * SR), 0))[:n]; return a + b + c
def clink(f=1900):
    x = X(0.25); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 18), (2.4, 0.6, 26), (3.9, 0.3, 34)]) * np.minimum(1, x / 0.001)
def clack(f=900, d=0.12):
    x = X(d); return bp(rng.standard_normal(len(x)), f * 0.6, f * 2.5) * np.exp(-x * 70) + np.sin(2 * np.pi * f * 0.5 * x) * np.exp(-x * 60) * 0.5
def meow(d=0.55, f0=620):
    x = X(d); f = f0 * (1 + 0.35 * np.sin(np.pi * x / d)) ; ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum(np.sin(ph * m) / m ** 1.2 for m in range(1, 7)) * env(len(x), 0.06, 0.25); return bp(s, 400, 4000)
def snore(d=2.2):
    x = X(d); inh = (x < d * 0.45); u = x / (d * 0.45); w = (x - d * 0.45) / (d * 0.55)
    s = np.where(inh, lp(rng.standard_normal(len(x)), 180) * np.sin(np.pi * np.clip(u, 0, 1)) * (1 + 0.8 * np.sign(np.sin(2 * np.pi * 38 * x))),
                 bp(rng.standard_normal(len(x)), 600, 2400) * 0.35 * np.sin(np.pi * np.clip(w, 0, 1)) ** 2)
    return s * env(len(x), 0.05, 0.1)
def shh(d=0.7):
    x = X(d); return hp(rng.standard_normal(len(x)), 2500) * env(len(x), 0.08, 0.35)
def scrape(d=0.8):
    x = X(d); return bp(rng.standard_normal(len(x)) * (rng.random(len(x)) > 0.4), 500, 3000) * env(len(x), 0.08, 0.2)
def slap():
    x = X(0.15); return bp(rng.standard_normal(len(x)), 500, 5000) * np.exp(-x * 55) + np.sin(2 * np.pi * 180 * x) * np.exp(-x * 50) * 0.5
def pop():
    x = X(0.12); return np.sin(2 * np.pi * (500 + 2500 * x) * x) * np.exp(-x * 40)
def mrr(d=0.9):                                                          # котяче позіхання: «мня-а-а»
    x = X(d); f = 380 + 260 * np.sin(np.pi * x / d) - 120 * x; ph = 2 * np.pi * np.cumsum(f) / SR
    return bp(sum(np.sin(ph * m) / m for m in range(1, 6)) * env(len(x), 0.1, 0.4), 250, 3500) + 0.3 * lp(rng.standard_normal(len(x)), 1200) * env(len(x), 0.2, 0.4)

def crackle(d):                                                          # тріск дров
    n = int(d * SR); out = lp(rng.standard_normal(n), 300) * 0.25
    for _ in range(int(d * 9)):
        i = rng.integers(0, n - 2000); k = rng.uniform(0.3, 1); x = X(0.012); out[i:i + len(x)] += bp(rng.standard_normal(len(x)), 1500, 7000) * np.exp(-x * 400) * k
    return out
def bikebell(d=1.2):                                                     # «дзинь» велодзвоника
    x = X(d); return sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * dd) for f, a, dd in [(3150, 1, 3.5), (3420, 0.8, 3.8), (6900, 0.3, 7), (8350, 0.2, 9)]) * np.minimum(1, x / 0.001) * (1 + 0.4 * np.sin(2 * np.pi * 22 * x))
def scale_creak(d=0.5, f0=230):
    x = X(d); f = f0 + 80 * np.sin(np.pi * x / d); s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (rng.random(len(x)) > 0.45); return bp(s.astype(float), 600, 3000) * env(len(x), 0.05, 0.2)
def metal(f=1250, d=0.8):
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 5), (2.76, 0.5, 8), (5.4, 0.25, 12)]) * np.minimum(1, x / 0.001)
def gliss(d=1.0, lo=800, hi=3200, n=14):
    out = np.zeros(int((d + 1.0) * SR))
    for k in range(n): at = k / n * d; f = lo * (hi / lo) ** (k / n); x = X(0.9); s = sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 4), (2, 0.3, 6), (3, 0.15, 9)]) * np.minimum(1, x / 0.002); i = int(at * SR); out[i:i + len(s)] += s * 0.5
    return out
def scribble(d=1.0):
    x = X(d); return bp(rng.standard_normal(len(x)), 2500, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * x) ** 2) * env(len(x), 0.05, 0.1)
def yay(d=0.9, f0=520):                                                  # радісний вигук ельфів (синтез голосових формант)
    x = X(d); f = f0 * (1 + 0.25 * np.sin(np.pi * x / d)); ph = 2 * np.pi * np.cumsum(f) / SR; src = sum(np.sin(ph * m) / m for m in range(1, 12))
    return (bp(src, 600, 1100) + 0.7 * bp(src, 1700, 2600)) * env(len(x), 0.04, 0.35)
def hmm(d=2.6, f0=150):
    x = X(d); f = f0 * (1 + 0.04 * np.sin(2 * np.pi * 0.7 * x)); ph = 2 * np.pi * np.cumsum(f) / SR; return lp(sum(np.sin(ph * m) / m ** 1.5 for m in range(1, 8)), 900) * env(len(x), 0.4, 0.8)
def match():
    x = X(0.5); return bp(rng.standard_normal(len(x)), 1500, 6000) * np.exp(-x * 9) * (x < 0.18) + lp(rng.standard_normal(len(x)), 700) * env(len(x), 0.1, 0.3) * 0.6

def splash(d=0.5):                                                       # хлюп рідини
    x = X(d); return bp(rng.standard_normal(len(x)), 300, 2500) * np.exp(-x * 9) * (1 + np.sin(2 * np.pi * 26 * x) * 0.5)
def zap(d=0.3):                                                          # електричне мерехтіння
    x = X(d); return (np.sign(np.sin(2 * np.pi * 100 * x)) * 0.3 + bp(rng.standard_normal(len(x)), 2000, 6000)) * env(len(x), 0.005, 0.1)
def hum(d, f=100):
    x = X(d); return (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * 2 * f * x)) * env(len(x), 0.05, 0.3)
def ding(f=1320, d=1.0):                                                 # «лічильник незручностей»
    x = X(d); return (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 6)) * np.exp(-x * 4) * np.minimum(1, x / 0.002)
def heel(f=1100):
    x = X(0.12); return bp(rng.standard_normal(len(x)), f, f * 3) * np.exp(-x * 60) + np.sin(2 * np.pi * 180 * x) * np.exp(-x * 50) * 0.3
def chatter(n):                                                          # гомін кав'ярні: формантні «голоси» без слів
    out = np.zeros(n); tt = np.arange(n) / SR
    for k in range(7):
        f0 = rng.uniform(110, 240); syl = (np.sin(2 * np.pi * rng.uniform(2.5, 4.5) * tt + k) > 0.2) * (np.sin(2 * np.pi * rng.uniform(0.1, 0.25) * tt + k * 2) > -0.3)
        v = np.sin(2 * np.pi * f0 * (1 + 0.04 * np.sin(2 * np.pi * 0.7 * tt + k)) * tt); out += bp(v * syl, 300, 1800) * rng.uniform(0.5, 1)
    return lp(out, 1500)

# ---- атмосфери (§16.5) ----
ext_ = sm(-1, 0, t) * (1 - sm(2.7, 3.3, t)) + sm(30.9, 31.1, t) * (1 - sm(32.35, 32.55, t)) + sm(47.2, 48.0, t) * (1 - sm(50.4, 50.6, t)) + sm(59.8, 60.6, t)
inside = 1 - np.clip(ext_, 0, 1)
pw = np.where((t > 30.25) & (t < 44.6), 0.0, 1.0); pw = np.maximum(pw, sm(44.6, 45.4, t) * (t < 47.6)) ; pw[t >= 47.6] = 1
door = sm(7.6, 7.9, t) * (1 - sm(8.9, 9.3, t))
crowd = 1 - 0.85 * ((t > 30.2) & (t < 47.6))
for ch in range(2):
    wind = bp(rng.standard_normal(N), 200, 1200) * (0.45 + 0.35 * np.sin(2 * np.pi * 0.09 * t + ch * 1.7) ** 2)
    traffic = lp(rng.standard_normal(N), 250) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.05 * t + ch))
    room = lp(rng.standard_normal(N), 400); talk_ = chatter(N)
    amb[ch] = (ext_ + door * 0.5) * (wind * 0.15 + traffic * 0.05) + inside * (room * 0.02 + talk_ * 0.05 * crowd * (0.9 + 0.2 * ch)) + inside * pw * hum(DUR, 60)[:N] * 0.004
for at in rng.uniform(3.2, 29.5, 9): put(amb, clink(rng.uniform(1700, 2600)), at, pan=rng.uniform(-0.8, 0.8), g=0.04)          # чашки на тлі
for at in rng.uniform(48.5, 62.5, 5): put(amb, clink(rng.uniform(1700, 2600)), at, pan=rng.uniform(-0.8, 0.8), g=0.03)
put(amb, lp(rng.standard_normal(int(2.2 * SR)), 2200) * env(int(2.2 * SR), 0.2, 0.8), 12.6, pan=0.7, g=0.03)                    # шипить кавоварка
put(amb, lp(rng.standard_normal(int(2.0 * SR)), 2200) * env(int(2.0 * SR), 0.2, 0.8), 50.9, pan=0.7, g=0.025)
put(fx, whoosh(1.6, 150, 900, 0.5), 0.3, pan=0.8, g=0.08)                                                                      # машина проїхала
put(fx, gliss(0.9, 900, 2600, 10), 2.2, g=0.05)                                                                                # наїзд у вітрину

# ---- ефекти: кожна дія звучить ----
for k in range(3): put(fx, tick(3000 + 300 * (k % 2)), 3.75 + k * 0.25, pan=-0.2, g=0.05)                                      # годинник на руці
for at in (5.3, 6.1, 6.75): put(fx, rustle(0.25), at, pan=-0.1, g=0.14)                                                        # серветка
put(fx, shopbell(1.4), 7.55, pan=0.5, g=0.16); put(fx, creak(0.5, 240), 7.62, pan=0.5, g=0.1); put(fx, thump(0.3, 120), 9.25, pan=0.5, g=0.12)
for k in range(7): put(fx, heel(1000 + 80 * (k % 2)), 7.8 + k * 0.3, pan=0.5 - k * 0.1, g=0.1)                                  # підбори Ліни
for k in range(3): put(fx, heel(1100), 9.85 + k * 0.22, pan=0.1, g=0.08)
put(fx, scrape(0.4), 10.05, pan=-0.2, g=0.16)                                                                                  # схопився — стілець
put(fx, clink(2100), 10.93, pan=0.0, g=0.22); put(fx, clack(1200, 0.1), 11.1, g=0.18)                                          # чашка падає
put(fx, splash(0.6), 11.0, pan=0.1, g=0.26); put(fx, splash(0.4), 11.52, pan=0.25, g=0.2)                                      # кава летить на сукню
for at, f in ((15.75, 1320), (19.85, 1175), (25.8, 1047)): put(fx, ding(f, 1.2), at, g=0.07); put(fx, ding(f * 0.75, 1.0), at + 0.12, g=0.05)   # незручність 1-2-3
put(fx, whoosh(0.3, 600, 2000, 0.5), 15.95, pan=-0.2, g=0.05)                                                                  # махає рукою
put(fx, slap(), 18.42, pan=-0.2, g=0.16)                                                                                       # фейспалм
for k in range(6): put(fx, steps(1, 0.4, 0.6), 20.0 + k * 0.28, pan=0.4 - k * 0.08, g=0.08)                                    # офіціант
put(fx, clink(1500), 21.98, pan=0.1, g=0.2); put(fx, clack(800, 0.1), 22.0, pan=0.1, g=0.12)                                   # тарілка
put(fx, scrape(0.45) * 0.6, 24.42, pan=0.0, g=0.1)                                                                             # відсуває тарілку
put(fx, creak(0.4, 300), 27.95, pan=0.6, g=0.08); put(fx, whoosh(0.6, 300, 1500, 0.4), 28.0, pan=0.6, g=0.06); put(fx, thump(0.25, 160), 28.55, pan=0.6, g=0.06)
put(fx, zap(0.3), 29.95, g=0.12); put(fx, zap(0.15), 30.1, g=0.1); put(fx, thump(0.6, 55), 30.25, g=0.35); put(fx, hum(0.6, 60) * np.linspace(1, 0, int(0.6 * SR)), 30.25, g=0.05)
for k in range(4): put(fx, clack(500, 0.12), 31.15 + 0.16 * k, pan=-0.5 + 0.25 * k, g=0.14)                                  # гаснуть ліхтарі
for k in range(5): put(fx, steps(1, 0.4, 0.5), 32.5 + k * 0.3, pan=0.4 - k * 0.08, g=0.07)
put(fx, clink(1300), 34.3, pan=0.0, g=0.14); put(fx, shimmer(1.2, 12, 1200, 3000), 34.3, g=0.03)                              # свічка на стіл
clock = [40.6 + 6.2 * (k / 40) ** 0.8 for k in range(40)]
for k, at in enumerate(clock): put(fx, tick(2400 if k % 2 else 2800), at, pan=-0.1, g=0.06)                                   # час летить
put(fx, whoosh(6.0, 300, 1800, 0.5), 40.6, g=0.04)
put(fx, wood_bang(0.4, 180), 42.4, pan=-0.3, g=0.1); put(fx, wood_bang(0.4, 160), 43.6, pan=-0.3, g=0.1)                       # стільці на стіл
put(fx, clack(700, 0.1), 44.6, g=0.12); put(fx, hum(0.8, 60), 44.6, g=0.03)                                                    # світло повернулось
put(fx, shimmer(1.6, 18, 1500, 4500), 47.3, g=0.05)                                                                            # «минає п'ять років»
put(fx, clink(2200), 52.95, pan=-0.1, g=0.2); put(fx, splash(0.5), 53.0, pan=0.0, g=0.18)                                      # знову пролив
put(fx, rustle(0.35), 55.15, pan=-0.1, g=0.16); put(fx, creak(0.3, 600), 55.6, g=0.08); put(fx, clack(2400, 0.05), 55.98, g=0.1)
put(fx, shimmer(1.4, 22, 2500, 6000), 55.7, g=0.07); put(fx, chime(2093, 1.6), 55.8, g=0.04)
put(fx, scrape(0.6), 59.5, pan=0.3, g=0.16)                                                                                    # відсувається від чашки
put(fx, chime(1397, 2.5), 62.4, g=0.05); put(fx, chime(2093, 2.5), 62.46, g=0.03)

# ---- музика: легкий джаз-вальс (фа мажор, 3/4) ----
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pad(f, d):
    x = X(d); s = sum(np.sin(2 * np.pi * f * m * x + m) / m ** 1.6 for m in range(1, 5)); return s * (1 + 0.06 * np.sin(2 * np.pi * 3.1 * x)) * env(len(x), 0.3, 0.8)
def keys(f, d=1.2, dk=3.0):                                              # «піаніно»
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dk * m ** 0.5) for m, a in [(1, 1), (2, 0.4), (3, 0.15), (4, 0.06)]) * np.minimum(1, x / 0.003)
def bass(f, d=0.6):
    x = X(d); return np.sin(2 * np.pi * f * x) * np.exp(-x * 3.0) * np.minimum(1, x / 0.01)
BAR = 1.8; beat = BAR / 3
CH = {'F': [41, 60, 65, 69], 'Dm': [38, 62, 65, 69], 'Bb': [46, 62, 65, 70], 'C': [48, 60, 64, 67], 'Gm': [43, 62, 67, 70], 'Am': [45, 60, 64, 69]}
PROG = ['F', 'Dm', 'Bb', 'C', 'F', 'Am', 'Bb', 'C', 'Dm', 'Gm', 'C', 'F']
MEL = [72, 74, 76, 77, 76, 74, 72, 69, 70, 72, 74, 72, 70, 69, 67, 65]
def gain(a):
    if a < 3.0: return 0.45
    if a < 29.9: return 0.6                                              # ніякові хвилини — легко й стримано
    if a < 33.9: return 0.0                                              # темрява — тиша
    if a < 36.3: return 0.55
    if a < 47.6: return 0.9
    if a < 56.9: return 0.75
    return 1.3
for b in range(int(DUR / BAR) + 1):
    a = b * BAR; ch = CH[PROG[b % len(PROG)]]; g = gain(a)
    if a > DUR - 0.5: break
    if g == 0: continue
    tender = a >= 33.9
    put(mus, lp(bass(hz(ch[0])), 400), a, g=0.09 * g)
    for k in (1, 2): [put(mus, lp(keys(hz(n), 0.5, 6), 2500), a + k * beat, pan=(i - 1) * 0.3, g=0.012 * g) for i, n in enumerate(ch[1:])]
    m = MEL[b % len(MEL)]
    if tender: put(mus, keys(hz(m), 1.8, 1.6), a, pan=0.15, g=0.03 * g); put(mus, keys(hz(MEL[(b + 5) % len(MEL)]), 1.2, 2.0), a + 2 * beat, pan=-0.15, g=0.02 * g)
    else: put(mus, keys(hz(m), 0.35, 8), a, pan=0.15, g=0.03 * g); put(mus, keys(hz(m - 5), 0.3, 9), a + 1.5 * beat, pan=-0.2, g=0.018 * g)
    if tender: [put(mus, lp(pad(hz(n), BAR + 0.8), 1200), a, pan=(i - 1) * 0.3, g=0.016 * g) for i, n in enumerate(ch[1:])]
mus *= 1 - 0.92 * sm(30.0, 30.3, t) * (1 - sm(33.8, 34.4, t))                                       # музика обривається разом зі світлом
mus = lp(mus, 7000)
mix = amb + fx + mus
mix[:, :int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR)); mix[:, -int(0.8 * SR):] *= np.linspace(1, 0.0, int(0.8 * SR)) ** 0.5
mix /= np.max(np.abs(mix)) * 1.12
with wave.open('bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print('bed ok', mix.shape)
