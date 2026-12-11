# Звук «Три удари», серія 1: атмосфери + ефекти на кожну дію (§16.3) + музика (§16.4). Голос — окремо.
import numpy as np, wave
from scipy.signal import butter, sosfilt
SR = 48000; DUR = 58.2; N = int(SR * DUR); t = np.arange(N) / SR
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

def laugh(n=5, f0=260, gap=0.16):                                        # «ха-ха-ха» (форманти)
    out = np.zeros(int((n * gap + 0.4) * SR))
    for k in range(n):
        x = X(0.13); f = f0 * (1.1 - 0.03 * k) * (1 + 0.1 * np.sin(np.pi * x / 0.13)); ph = 2 * np.pi * np.cumsum(f) / SR; src = sum(np.sin(ph * m) / m for m in range(1, 10)) + 0.3 * rng.standard_normal(len(x))
        s = (bp(src, 650, 1200) + 0.6 * bp(src, 1600, 2600)) * env(len(x), 0.01, 0.07); i = int(k * gap * SR); out[i:i + len(s)] += s
    return out
def crowd_laugh(d=1.6, k=5):
    out = np.zeros(int((d + 0.6) * SR))
    for j in range(k): s = laugh(int(rng.integers(4, 8)), rng.uniform(200, 420), rng.uniform(0.13, 0.19)); i = int(rng.uniform(0, 0.3) * SR); out[i:i + len(s)] += s[:len(out) - i] * rng.uniform(0.5, 1)
    return out
def baa(d=0.7, f0=330):
    x = X(d); f = f0 * (1 + 0.05 * np.sin(2 * np.pi * 7 * x)) * (1 - 0.08 * x); ph = 2 * np.pi * np.cumsum(f) / SR; src = sum(np.sin(ph * m) / m for m in range(1, 12)) * (1 + 0.5 * np.sin(2 * np.pi * 22 * x))
    return (bp(src, 500, 1000) + 0.5 * bp(src, 1500, 2400)) * env(len(x), 0.04, 0.3)
def trombone(notes=(58, 57, 56, 55), d=0.4):                             # «ва-ва-ва-ва»
    out = np.zeros(int((len(notes) * d + 1.0) * SR))
    for k, m in enumerate(notes):
        dd = d * (2.2 if k == len(notes) - 1 else 1); x = X(dd); f = 440 * 2 ** ((m - 69) / 12) * (1 + 0.02 * np.sin(2 * np.pi * 5.5 * x) * (k == len(notes) - 1)); ph = 2 * np.pi * np.cumsum(f) / SR
        s = lp(sum(np.sin(ph * h) / h ** 0.9 for h in range(1, 12)), 1800) * env(len(x), 0.04, 0.15) * (0.6 + 0.4 * np.minimum(1, x / 0.1)); i = int(k * d * SR); out[i:i + len(s)] += s
    return out
def crunch(d=0.18):
    x = X(d); return bp(rng.standard_normal(len(x)) * (rng.random(len(x)) > 0.7), 1500, 6000) * np.exp(-x * 25)
def chirp(f0=3200):
    x = X(0.09); f = f0 * (1 + 0.5 * np.sin(np.pi * x / 0.09)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.01, 0.04)
def whirr(d, f=58):                                                      # вентилятор і стрекіт проєктора
    x = X(d); clat = bp(rng.standard_normal(len(x)), 1500, 5000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 24 * x))) * 0.35
    return (np.sin(2 * np.pi * f * x) * 0.5 + bp(rng.standard_normal(len(x)), 150, 600) * 0.6 + clat)

# ---- нові цеглинки: стук у металеві двері, сирена, вітер, серце, засув, кашель ----
def knock(g_low=1.0):                                                    # удар кулаком у металеві двері
    x = X(0.9); body = np.sin(2 * np.pi * 70 * x * (1 - 0.3 * x)) * np.exp(-x * 14) * g_low
    ring = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * dk) for f, a, dk in [(212, 0.35, 7), (431, 0.22, 9), (877, 0.12, 12), (1543, 0.06, 16)])
    hit = lp(rng.standard_normal(len(x)), 1400) * np.exp(-x * 60) * 0.9
    return body + ring + hit
def siren(d=4.0):
    x = X(d); f = 620 + 380 * np.sin(2 * np.pi * x / 2.6 - np.pi / 2) * 0.5 + 190; ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph); return lp(s, 2500) * env(len(x), 0.6, 1.2)
def wind(d, lo=120, hi=600):
    x = X(d); n = rng.standard_normal(len(x)); m = 0.6 + 0.4 * np.sin(2 * np.pi * x / 3.7) * np.sin(2 * np.pi * x / 1.9 + 1)
    return bp(n, lo, hi) * m
def heart(rate=1.2):
    x = X(0.5); b = np.sin(2 * np.pi * 52 * x) * np.exp(-x * 22); return b + 0.6 * np.roll(b, int(0.18 * SR)) * (x > 0.18)
def bolt_slide(d=0.85):
    x = X(d); s = bp(rng.standard_normal(len(x)), 1800, 6000) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * x)) * env(len(x), 0.05, 0.12)
    return s + 0.4 * np.sin(2 * np.pi * 1320 * x) * np.exp(-x * 4) * env(len(x), 0.05, 0.12)
def cough():
    out = np.zeros(int(0.9 * SR))
    for k, a in enumerate([0, 0.32, 0.58]): x = X(0.22); c = bp(rng.standard_normal(len(x)), 300, 2200) * np.exp(-x * 14) * (1 - 0.2 * k); i = int(a * SR); out[i:i + len(c)] += c
    return out
def drone(d, root=45):                                                   # темний гул: розстроєні «пилки» + низ
    x = X(d); f = hz(root); s = np.zeros(len(x))
    for det in (-0.13, 0.0, 0.11): ph = (f * (1 + det / 100)) * x; s += 2 * (ph % 1) - 1
    s += 0.8 * np.sin(2 * np.pi * f / 2 * x); return lp(s, 380) * (0.75 + 0.25 * np.sin(2 * np.pi * x / 6.3))
def stinger(d=2.6, root=33):
    x = X(d); f = hz(root); s = sum(np.sin(2 * np.pi * f * m * x) / m for m in (1, 2, 3, 4.01, 6.02)); return lp(s, 1600) * np.exp(-x * 1.4) * np.minimum(1, x / 0.004)
def piano(f, d=2.2):
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dk * m ** 0.5) for m, a, dk in [(1, 1, 1.4), (2, 0.35, 1.4), (3, 0.12, 1.4)]) * np.minimum(1, x / 0.003)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---- атмосфери (§16.5) ----
night = (1 - sm(12.9, 13.4, t)) + sm(29.6, 30.4, t) * (1 - sm(54.4, 54.9, t))
flash = sm(12.9, 13.4, t) * (1 - sm(29.6, 30.4, t))
for ch in range(2):
    room = lp(rng.standard_normal(N), 260) * 0.05
    amb[ch] = room * (night + 0.6 * flash) + wind(DUR, 150, 700)[:N] * (0.035 * night + 0.06 * flash)
for k in range(9): put(amb, tick(1500), 30.6 + k * 2.6 + rng.uniform(0, 0.8), pan=0.6, g=0.02)                                          # крапає вода
put(amb, siren(4.6), 13.3, pan=-0.3, g=0.09); put(amb, siren(3.0), 15.0, pan=0.6, g=0.03)                                                # сирена (спогад)
put(amb, wind(3.0, 300, 1600), 20.2, pan=-0.6, g=0.06)                                                                                    # попіл за вікном

# ---- ефекти: кожна дія звучить ----
K = [0.05, 0.3, 0.55, 0.95, 1.2, 27.25, 27.5, 27.75, 28.62, 28.87, 34.49, 35.18, 35.82, 37.78, 38.46]
for i, k in enumerate(K):
    dad = 5 <= i < 10
    put(fx, knock(0.6 if dad else 1.0), k, pan=0.35, g=0.22 if dad else (0.36 if i >= 10 else 0.62))
put(fx, rustle(0.6), 4.4, g=0.04)
put(fx, steps(3, 0.4, 0.3, 300, 1500), 9.9, pan=0.2, g=0.05)                                                                             # Даня відступає
put(fx, cough(), 17.75, pan=-0.6, g=0.07)                                                                                                 # мама кашляє
lim = [22.6, 23.05, 23.3, 23.75, 24.0]; [put(fx, steps(1, 0.4, 0.6 if j % 2 else 0.3, 300, 1800), a, pan=0.2, g=0.07) for j, a in enumerate(lim)]   # кульгава хода
put(fx, rustle(0.5), 25.0, g=0.03)
put(fx, rustle(0.6), 29.05, g=0.05); put(fx, creak(0.9, 120), 29.45, pan=0.4, g=0.08); put(fx, whoosh(1.0, 200, 900, 0.4), 29.5, pan=0.4, g=0.04)   # протигаз, двері
put(fx, puff(0.7), 34.55, g=0.06); put(fx, wood_bang(0.3, 160), 34.6, g=0.04)                                                            # Даня схоплюється
put(fx, rustle(0.5), 37.2, pan=-0.5, g=0.05)                                                                                              # Мія сідає
put(fx, steps(4, 0.24, 0.5, 300, 2200), 39.9, pan=0.3, g=0.08)                                                                            # біжить до дверей
put(fx, clack(1600, 0.08), 42.55, pan=0.3, g=0.08); put(fx, bolt_slide(0.85), 43.0, pan=0.3, g=0.09)                                     # засув
put(fx, rustle(0.4), 45.8, g=0.08); put(fx, rustle(0.4), 46.4, g=0.08)                                                                    # смикає за рукав
put(fx, puff(0.5), 53.55, pan=-0.2, g=0.05)                                                                                               # свічка гасне
for k in range(12): put(fx, heart(), 44.2 + sum(0.78 - 0.035 * j for j in range(k)), g=0.11)                                             # серце пришвидшується
put(fx, whoosh(1.4, 100, 500, 0.8), 54.0, g=0.06)

# ---- музика: темний гул, удари-«стінгери», фінальний мотив ----
put(mus, drone(13.2, 45), 0.0, g=0.035); put(mus, drone(4.0, 40), 9.4, g=0.03)
put(mus, drone(16.5, 41), 13.3, g=0.03)
for k, m in enumerate([69, 72, 71, 67, 69, 64, 65, 64]): put(mus, piano(hz(m), 2.4), 16.3 + k * 1.6, pan=0.15, g=0.03)                # сумний мотив спогаду
put(mus, drone(24.5, 45), 30.0, g=0.055)
put(mus, stinger(2.6, 33), 34.49, g=0.09)
put(mus, drone(6.0, 52), 39.8, g=0.03)
put(mus, stinger(3.4, 31), 49.65, g=0.11)
for k, m in enumerate([57, 60, 59, 55, 57]): put(mus, piano(hz(m), 2.6), 54.7 + k * 0.62, pan=0.1, g=0.09)                               # «далі буде»
put(mus, stinger(2.8, 33), 54.6, g=0.05)
mus = lp(mus, 7000)
mix = amb + fx + mus
mix[:, :int(0.005 * SR)] *= np.linspace(0, 1, int(0.005 * SR)); mix[:, -int(0.8 * SR):] *= np.linspace(1, 0.0, int(0.8 * SR)) ** 0.5
mix /= np.max(np.abs(mix)) * 1.12
with wave.open('bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print('bed ok', mix.shape)
