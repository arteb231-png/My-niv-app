# Звук фільму «Потоп із пива»: підкладка, середовище, шуми дій (синтез numpy) + зведення з голосом.
# python3 sound.py  → audio/bed.wav, audio/mix.wav
import json, subprocess, os
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.join(HERE, '..', 'audio')
words = json.load(open(os.path.join(HERE, 'words.json')))
w = lambda i: words[i]['start']
DUR = np.ceil((words[-1]['end'] + 0.3) * 30) / 30
N = int(DUR * SR)
rng = np.random.default_rng(7)

def sos(kind, f, order=2):
    return butter(order, f, btype=kind, fs=SR, output='sos')
def bp(x, lo, hi): return sosfilt(sos('bandpass', [lo, hi]), x)
def lp(x, f): return sosfilt(sos('lowpass', f), x)
def hp(x, f): return sosfilt(sos('highpass', f), x)
def white(n): return rng.standard_normal(n)
def brown(n):
    x = np.cumsum(white(n)); x = hp(x, 20); return x / (np.abs(x).max() + 1e-9)
def norm(x): return x / (np.abs(x).max() + 1e-9)
def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(d, 1e-4))
def db(v): return 10 ** (v / 20)

L = np.zeros(N); R = np.zeros(N)
def put(x, t, gain_db=0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    x = x[: N - i] * db(gain_db)
    L[i:i + len(x)] += x * np.sqrt(1 - pan)
    R[i:i + len(x)] += x * np.sqrt(1 + pan)

def seg(a, b, fade=0.3):
    n = int((b - a) * SR); e = np.ones(n); f = int(fade * SR)
    if f > 0 and n > 2 * f: e[:f] = np.linspace(0, 1, f); e[-f:] = np.linspace(1, 0, f)
    return e

# ---------- звуки ----------
def knock(f=180, d=0.12):
    n = int(0.4 * SR); t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * f * t) * np.exp(-t / d) + 0.6 * hp(white(n), 1500) * np.exp(-t / 0.01))
def crack(big=1.0):
    n = int(2.5 * SR); t = np.arange(n) / SR
    noise = hp(white(n), 600) * np.exp(-t / (0.08 + 0.1 * big))
    boom = np.sin(2 * np.pi * (48 - 12 * t) * t) * np.exp(-t / (0.5 * big)) * 1.4
    splinter = bp(white(n), 1500, 6000) * (np.exp(-t / 0.4)) * (rng.random(n) > 0.97) * 3
    return norm(noise + boom + splinter)
def coin(f0=2900):
    n = int(0.5 * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f0 * k * t + rng.random() * 6) * np.exp(-t / (0.25 / k)) for k in (1, 1.48, 2.1, 2.69))
    return norm(x) * 0.8
def step():
    n = int(0.15 * SR); t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * 95 * t) * np.exp(-t / 0.03) + 0.5 * bp(white(n), 800, 3000) * np.exp(-t / 0.01))
def tick():
    n = int(0.05 * SR); t = np.arange(n) / SR
    return norm(bp(white(n), 2500, 5000) * np.exp(-t / 0.004))
def scratch(d):
    n = int(d * SR); am = lp(np.abs(white(n)), 12); am = norm(am) ** 2
    return norm(bp(white(n), 2500, 7000) * am) * seg(0, d, 0.05)
def creak(d, f=110):
    n = int(d * SR); t = np.arange(n) / SR
    fm = f * (1 + 0.15 * np.sin(2 * np.pi * 3.3 * t) + 0.05 * white(n).cumsum() / np.sqrt(n))
    x = np.sin(2 * np.pi * np.cumsum(fm) / SR) + 0.5 * np.sin(2 * np.pi * 2.01 * np.cumsum(fm) / SR)
    return norm(x * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 1.7 * t)))) * seg(0, d, 0.15)
def scrape(d):
    n = int(d * SR); t = np.arange(n) / SR
    x = bp(white(n), 1800, 4500) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t))
    return norm(x) * seg(0, d, 0.05)
def roar(d, lo=60, hi=900):
    n = int(d * SR)
    return norm(lp(brown(n), hi) + 0.25 * bp(white(n), 300, 2500) * lp(np.abs(white(n)), 6) * 4) * seg(0, d, 0.25)
def gurgle(d):
    n = int(d * SR); t = np.arange(n) / SR
    return norm(bp(white(n), 200, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t + 2 * np.sin(2 * np.pi * 1.3 * t)))) * seg(0, d, 0.1)
def puff():
    n = int(0.3 * SR); t = np.arange(n) / SR
    return norm(bp(white(n), 300, 2000) * np.exp(-t / 0.06))
def drip():
    n = int(0.15 * SR); t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * (900 + 1400 * t / 0.15) * t) * np.exp(-t / 0.03))
def chatter(d):
    n = int(d * SR); x = np.zeros(n)
    for k in range(6):
        am = lp(np.clip(white(n), 0, None), 5); am = norm(am)
        x += bp(white(n), 250 + 60 * k, 1800 + 100 * k) * am
    return norm(x) * seg(0, d, 0.3)

# ---------- музика: тиха підкладка, свій акорд для кожної локації ----------
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
def pad(a, b, chords, step=2.6, bright=1200):
    n = int((b - a) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for ci, ch in enumerate(chords * 20):
        s0 = ci * step
        if s0 > b - a: break
        i0 = int(s0 * SR); i1 = min(n, int((s0 + step + 0.8) * SR))
        tt = t[i0:i1] - s0
        e = np.minimum(1, tt / 0.6) * np.minimum(1, np.maximum(0, (step + 0.8 - tt) / 0.8))
        for m in ch:
            f = NOTE(m)
            for h, amp in ((1, 1), (2, 0.35), (3, 0.15)):
                x[i0:i1] += amp * np.sin(2 * np.pi * f * h * tt + 0.3 * np.sin(2 * np.pi * 0.2 * tt)) * e
    return lp(norm(x), bright) * seg(0, b - a, 0.4)
def plucks(a, b, notes, every=0.42):
    n = int((b - a) * SR); x = np.zeros(n)
    k = 0; s = 0.0
    while s < b - a - 0.5:
        m = notes[k % len(notes)]; f = NOTE(m); i0 = int(s * SR); nn = int(0.6 * SR); tt = np.arange(nn) / SR
        y = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt)) * np.exp(-tt / 0.18)
        x[i0:i0 + nn] += y[: max(0, min(nn, n - i0))]
        s += every; k += 1
    return norm(x)

CUTS = [0, w(5) - 0.09, w(10) - 0.06, w(24) - 0.06, w(32) - 0.07, w(36) - 0.07, w(39) - 0.07, w(97) - 0.07, w(127) - 0.08, w(131) - 0.07, DUR]
B1 = w(82)
music = np.zeros(N)
def mput(x, t):
    i = int(t * SR); music[i:i + len(x)] += x[: N - i]
D, Bm, G, A, Dm, Bb, C, Am, F = [50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 59, 62], [45, 52, 57, 61], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 57, 60]
mput(pad(0, CUTS[2], [Dm, Bb]) * 0.9, 0)
mput(pad(CUTS[2], B1, [D, Bm, G, A]) * 0.8 + plucks(CUTS[2], B1, [74, 78, 81, 78, 76, 74, 73, 76], 0.52) * 0.18, CUTS[2])
mput(plucks(CUTS[3], CUTS[4], [86, 81, 78, 81, 83, 79, 76, 79], 0.3) * 0.35, CUTS[3])  # «скринька» спогаду
mput(pad(B1 + 1.2, CUTS[8], [Dm, Bb, C, Am], 2.2, 900) * 0.9, B1 + 1.2)  # обрив під удар, далі тривога
mput(pad(CUTS[8], DUR, [Am, F, C, G]) * 0.75, CUTS[8]); mput(plucks(CUTS[9], DUR, [69, 72, 76, 72, 74, 71], 0.48) * 0.2, CUTS[9])

# ---------- середовище (без цифрової тиші) ----------
amb = np.zeros(N)
def aput(x, t): i = int(t * SR); amb[i:i + len(x)] += x[: N - i]
aput(roar(CUTS[1] + 0.2, 80, 1500) * 0.9, 0)                          # потік пива в гачку
aput(lp(brown(int((CUTS[1 + 1] - CUTS[1]) * SR)), 400) * 0.3, CUTS[1])   # зала
for a, b in [(CUTS[2], CUTS[3]), (CUTS[4], CUTS[5]), (CUTS[6], CUTS[9] - 0.0)]:
    if b > a: aput(lp(brown(int((b - a) * SR)), 300) * 0.35 * seg(0, b - a, 0.05), a)  # гул цеху
aput(chatter(CUTS[4] - CUTS[3]) * 0.5, CUTS[3])
aput(lp(brown(int((CUTS[8] - CUTS[7]) * SR)), 700) * 0.4 * seg(0, CUTS[8] - CUTS[7], 0.05), CUTS[7])  # вітер вулиці
aput(lp(brown(int((CUTS[9] - CUTS[8]) * SR)), 300) * 0.3, CUTS[8])
aput(lp(brown(int((DUR - CUTS[9]) * SR)), 300) * 0.3, CUTS[9])

# ---------- шуми дій (§16.3) ----------
put(knock(160), w(9) + 0.25, -2)
for k, tt in enumerate([10.6, 11.4, 12.7]): put(coin(3600 + 300 * k) * 0.5, tt, -12)   # дзенькіт келихів
put(creak(1.4, 90), CUTS[4] + 0.1, -10)                                              # обручі
put(creak(1.6, 150), CUTS[5], -9); put(knock(70, 0.2), CUTS[5] + 0.05, -6)           # ваги
put(scrape(0.45), w(42) + 0.05, -6); put(knock(120, 0.15), w(43) + 0.1, -4)          # обруч сповз
for k in range(9): put(step(), w(44) + 0.05 + k * 0.125, -6, pan=-0.3 + k * 0.07)    # біг
for k in range(6): put(coin(2800 + 200 * (k % 3)), w(47) + 0.1 + k * 0.38, -10, 0.2)  # лічить монети
put(scratch(1.1), w(58), -8)                                                         # перо
for k in range(14): put(tick(), w(61) + k * 0.07, -12)                               # година промайнула
for k in range(6): put(tick(), w(63) + k * 1.0, -16)
for k in range(6): put(drip(), w(41) + 0.2 + k * 1.1, -14)                           # крапля зі шва
for k in range(1, 3): put(drip(), w(73) + k * 0.5, -12)
put(creak(B1 - w(75), 70), w(75), -8)                                                # чан стогне
put(crack(1.0), B1, 2); put(roar(CUTS[7] - B1 + 0.3, 50, 700), B1 + 0.1, -4)          # ВИБУХ (удар між словами)
put(crack(0.7), w(89) - 0.05, -2); put(crack(0.45), w(92), -6, pan=-0.5)
for k in range(20): put(tick(), w(93) + k * 0.1, -14)                                 # лічильник
put(crack(0.9), CUTS[7] + 0.1, 0); put(roar(w(107) - CUTS[7], 40, 800), CUTS[7], -3)  # прорив стіни і хвиля
put(crack(0.8), w(105) - 0.05, 0, pan=0.4); put(crack(0.8), w(106) - 0.05, 0, pan=-0.4)
put(gurgle(w(112) - w(107)) * 0.6, w(107), -12)                                      # стікає
put(gurgle(w(124) - w(119) + 0.2), w(119), -8)                                       # у підвал
put(puff(), w(124) + 0.05, -10)                                                      # свічка гасне
put(knock(110, 0.1), w(130) - 0.1, -3)                                               # печатка
put(scratch(1.4), w(133) + 0.1, -10)                                                 # підпис
for k in range(24): put(coin(2600 + 150 * (k % 5)), w(139) + k * 0.04, -13, pan=0.3)  # монети сиплються

# ---------- зведення: підкладка під голос ----------
speech = np.zeros(N)
for x in words: speech[int(max(0, x['start'] - 0.08) * SR): int((x['end'] + 0.08) * SR)] = 1
speech = lp(speech, 3)
duck = 1 - 0.5 * np.clip(speech, 0, 1)      # −6 дБ під мовлення (§16.7)
bed_m = music * db(-31) * duck + amb * db(-30) * duck
bedL = bed_m + L * db(-12); bedR = bed_m + R * db(-12)
bed = np.stack([bedL, bedR], 1)
import wave
def wav(path, x):
    x = np.clip(x, -1, 1); y = (x * 32767).astype('<i2')
    with wave.open(path, 'wb') as f: f.setnchannels(x.shape[1]); f.setsampwidth(2); f.setframerate(SR); f.writeframes(y.tobytes())
wav(os.path.join(AUD, 'bed.wav'), bed)
print('bed', DUR, 's')
