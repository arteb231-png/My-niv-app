# Звук фільму «Чикаго підняли на домкратах»: підкладка, середовище, шуми дій (синтез numpy) + зведення з голосом.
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


def whistle(d=0.7):
    n = int(d * SR); t = np.arange(n) / SR
    f = 2650 + 120 * np.sign(np.sin(2 * np.pi * 28 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.15 * bp(white(n), 2000, 4000)
    return norm(x) * seg(0, d, 0.03)
def ratchet(d, rate=9):
    n = int(d * SR); x = np.zeros(n); k = 0.0
    while k < d - 0.05:
        x[int(k * SR):int(k * SR) + 2400] += tick()[:2400] if len(tick()) >= 2400 else np.pad(tick(), (0, 2400 - len(tick())))[:2400]
        k += 1 / rate * (0.8 + 0.4 * rng.random())
    return norm(lp(x, 6000))
def bell():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return norm(sum(np.sin(2 * np.pi * 1760 * k * t) * np.exp(-t / (0.6 / k)) for k in (1, 2.76, 5.4)))
def rain(d):
    n = int(d * SR); return norm(bp(white(n), 1500, 9000) * (0.7 + 0.3 * lp(np.abs(white(n)), 3) * 3)) * seg(0, d, 0.2)
def squelch():
    n = int(0.5 * SR); t = np.arange(n) / SR
    return norm(bp(white(n), 150, 900) * np.exp(-t / 0.12) * (1 + np.sin(2 * np.pi * 18 * t)))
def cough():
    n = int(0.25 * SR); t = np.arange(n) / SR
    return norm(bp(white(n), 300, 2500) * np.exp(-t / 0.05))
def gasp():
    n = int(0.5 * SR); t = np.arange(n) / SR
    return norm(bp(white(n), 600, 3000) * np.minimum(1, t / 0.15) * np.exp(-t / 0.25))
def flip():
    n = int(0.18 * SR); t = np.arange(n) / SR
    return norm(bp(white(n), 1200, 6000) * np.exp(-t / 0.04))
def tink():
    n = int(0.4 * SR); t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * 3800 * t) * np.exp(-t / 0.08) + 0.5 * np.sin(2 * np.pi * 5200 * t) * np.exp(-t / 0.05))
def pour(d):
    n = int(d * SR); t = np.arange(n) / SR
    return norm(bp(white(n), 500, 3000) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t))) * seg(0, d, 0.1)
def boing():
    n = int(0.6 * SR); t = np.arange(n) / SR
    f = 220 + 160 * np.exp(-t / 0.1) * np.cos(2 * np.pi * 9 * t)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.25))

CUTS = [0, w(10) - 0.08, w(33) - 0.08, w(42) - 0.06, w(51) - 0.07, w(72) - 0.07, w(78) - 0.07, w(89) - 0.07, w(109) - 0.07, DUR]
TAKE = ['site', 'mud', 'council', 'raised', 'site', 'hotel', 'room', 'block', 'stair']

# ---------- музика: легка, грайлива; на «Аж ось» — ширше ----------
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


music = np.zeros(N)
def mput(x, t):
    i = int(t * SR); music[i:i + len(x)] += x[: N - i]
C, Am, F, G, Dm, E7, Fm = [48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 57, 60], [43, 50, 55, 59], [50, 57, 62, 65], [40, 52, 56, 62], [41, 48, 56, 60]
P0 = w(89)
mput(pad(0, CUTS[1], [C, G]) * 0.8, 0)
mput(pad(CUTS[1], CUTS[2], [Am, Dm, E7, Am], 2.4, 800) * 0.9, CUTS[1])                 # болото й холера: мінор
mput(pad(CUTS[2], P0, [C, Am, F, G], 2.2) * 0.8, CUTS[2])
mput(plucks(CUTS[2], P0, [72, 76, 79, 76, 74, 77, 81, 77], 0.36) * 0.22, CUTS[2])          # «робота кипить»
mput(plucks(CUTS[6], P0, [84, 88, 91, 88], 0.28) * 0.18, CUTS[6])                         # готель: скринька
mput(pad(P0, CUTS[8], [F, G, C, Am], 1.8, 1500) * 1.0, P0)                                # поворот: ширше, світліше
mput(plucks(P0, CUTS[8], [79, 84, 88, 84, 86, 83, 79, 83], 0.3) * 0.25, P0)
mput(pad(CUTS[8], DUR, [C, Fm, C, G, C], 2.4, 1000) * 0.8, CUTS[8])                       # фінал: іронічний мінорний F
mput(plucks(w(113), DUR, [72, 71, 69, 67, 65, 64, 62, 60], 0.5) * 0.16, w(113))          # «сходи вниз»

# ---------- середовище ----------
amb = np.zeros(N)
def aput(x, t): i = int(t * SR); amb[i:i + len(x)] += x[: N - i]
for k in range(len(TAKE)):
    a, b = CUTS[k], CUTS[k + 1]; d = b - a; n = int(d * SR); e = seg(0, d, 0.05)
    kind = TAKE[k]
    if kind == 'mud': aput(rain(d) * 0.6 * e + lp(brown(n), 300) * 0.3 * e, a)
    elif kind in ('council', 'room'): aput(lp(brown(n), 250) * 0.3 * e + (chatter(d) * 0.35 * e if kind == 'room' else 0), a)
    else: aput(lp(brown(n), 600) * 0.35 * e + chatter(d) * 0.3 * e, a)               # вулиця: гомін

# ---------- шуми дій ----------
put(whistle(0.6), 0.6, -6); put(ratchet(CUTS[1] - 0.2), 0.1, -12); put(creak(CUTS[1], 60), 0, -10)       # гачок
put(creak(2.4, 70), 7.8, -16)                                                       # віз
put(squelch(), w(26), -6); put(squelch(), w(26) + 0.6, -10)
for k in range(3): put(cough(), w(30) + 0.3 + k * 0.45, -12, pan=0.3)
put(scratch(w(41) - w(37)), w(37), -10)                                             # креслення
put(gasp(), w(41) + 0.35, -10)
put(knock(140, 0.12), w(47) + 0.1, -8)                                             # двері в ямі
put(ratchet(CUTS[5] - CUTS[4] - 1.0), CUTS[4] + 0.5, -14)                           # домкрати на майданчику
put(knock(200, 0.05), w(55) + 0.05, -6); put(ratchet(0.6, 14), w(55) + 0.2, -6)    # «Домкратами»
put(whistle(0.7), w(60) + 0.05, -6)
put(knock(300, 0.03), w(63) + 0.33, -4)                                            # клац чверті оберту
put(creak(w(69) + 0.6 - w(65), 55), w(65), -6)                                     # будинок росте
put(ratchet(CUTS[6] - CUTS[5], 12), CUTS[5], -14); put(creak(CUTS[6] - CUTS[5], 50), CUTS[5], -10)
put(pour(1.0), w(78) + 0.1, -12)                                                  # чай
put(tink() * 0.0, w(88), -40)                                                     # чашки мовчать (тиша як жарт)
put(ratchet(w(109) - w(95), 16), w(95), -12); put(creak(w(109) - w(95), 45), w(95), -8)  # квартал іде вгору
put(bell(), w(100) + 0.1, -10); put(bell(), w(102), -12)                          # дзвіночки крамниць
put(whistle(0.8), w(107) + 0.05, -4)
for k in range(4): put(flip(), w(114) + k * 0.45, -8)                             # роки
put(creak(w(124) - w(118), 60), w(118), -8); put(ratchet(w(124) - w(118), 10), w(118), -14)
for k in range(10): put(step(), w(132) + k * 0.2, -10, pan=-0.2)                  # кроки по дошках
put(knock(90, 0.2), w(135), -2); put(knock(120, 0.15), w(135) + 0.2, -4); put(boing(), w(135) + 0.35, -10)
put(boing() * 0.6, w(138) + 0.5, -16)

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
