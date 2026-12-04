"""Звук «Я тільки… приляжу на п'ять хвилин»: диван, телефон, хропіння, будильна паніка, вівці.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 42.0
N = int(SR * DUR)
rng = np.random.default_rng(43)
mix = np.zeros(N)
mus = np.zeros(N)
W = [w for w in json.load(open('words.json'))['words'] if not re.match(r'^\[.*\]$', w['text']) and w['text'] != '—']
norm = lambda s: re.sub(r'[!?,.…:«»]', '', s).lower()


def wt(text, nth=0):
    return [w['start'] for w in W if norm(w['text']) == text.lower()][nth]


def env(n, a=0.005, d=0.3):
    x = np.arange(n) / SR
    return np.minimum(1, x / a) * np.exp(-x / d)


def add(a, b):
    n = max(len(a), len(b)); o = np.zeros(n); o[:len(a)] += a; o[:len(b)] += b
    return o


def place(sig, at, gain=1.0, buf=None):
    buf = mix if buf is None else buf
    i = int(at * SR); j = min(N, i + len(sig))
    if i < 0:
        sig = sig[-i:]; i = 0
    if i < N and j > i:
        buf[i:j] += sig[: j - i] * gain


def tone(f, dur, d=0.25, kind='sine'):
    n = int(dur * SR); x = np.arange(n) / SR
    w = np.sin(2 * np.pi * f * x)
    if kind == 'pluck':
        w = w + 0.5 * np.sin(4 * np.pi * f * x) + 0.25 * np.sin(6 * np.pi * f * x)
    if kind == 'bell':
        w = w + 0.4 * np.sin(2 * np.pi * f * 2.76 * x) + 0.2 * np.sin(2 * np.pi * f * 5.4 * x)
    if kind == 'piano':
        w = w + 0.3 * np.sin(4 * np.pi * f * x) + 0.12 * np.sin(6 * np.pi * f * x) + 0.05 * np.sin(8 * np.pi * f * x)
    return w * env(n, 0.003, d)


def noise(dur, d=0.2):
    n = int(dur * SR)
    return rng.standard_normal(n) * env(n, 0.003, d)


def lp(x, k):
    return np.convolve(x, np.ones(k) / k, mode='same')


def sweep(f0, f1, dur, amp=0.3):
    n = int(dur * SR); x = np.arange(n) / SR
    ph = 2 * np.pi * (f0 * x + (f1 - f0) * x * x / (2 * dur))
    return np.sin(ph) * np.sin(np.pi * x / dur) * amp




midi = lambda m: 440 * 2 ** ((m - 69) / 12)
def lofi(t0, t1, bpm, prog, gain=0.05):
    """нічний lo-fi: м'які акорди піаніно, приглушений бочка-снейр, шурхіт платівки"""
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        ch = prog[(k // 4) % len(prog)]
        if k % 4 == 0:
            for i, m in enumerate(ch[1:]):
                place(lp(tone(midi(m), 2.4, 1.2, 'piano'), 6), t + i * 0.025, gain * 0.45, mus)
            place(tone(midi(ch[0] - 12), 2.0, 1.0), t, gain * 1.2, mus)
        if k % 2 == 0:
            place(add(tone(55, 0.18, 0.08), lp(noise(0.05, 0.02), 30) * 0.4), t, gain * 1.4, mus)        # бочка
        else:
            place(lp(noise(0.12, 0.05), 5) * 0.5, t, gain * 0.8, mus)                                      # снейр-щітка
        place(lp(noise(0.03, 0.01), 2) * 0.2, t + beat * 0.5, gain * 0.5, mus)
        if k % 8 == 6:
            place(tone(midi(ch[-1] + 12), 0.6, 0.4, 'bell'), t + beat * 0.5, gain * 0.25, mus)
        t += beat; k += 1
    n = int((t1 - t0) * SR)
    cr = (rng.random(n) < 0.0009) * rng.standard_normal(n) * 0.6 + lp(rng.standard_normal(n), 60) * 0.06
    place(cr, t0, gain * 0.6, mus)


def bossa(t0, t1, bpm, prog, gain=0.05):
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        ch = prog[(k // 4) % len(prog)]
        if k % 2 == 0:
            place(tone(midi(ch[0] - 12 + (7 if k % 4 == 2 else 0)), 0.5, 0.3, 'pluck'), t, gain * 1.5, mus)
        if k % 4 in (1, 3):
            for m in ch[1:]:
                place(tone(midi(m), 0.3, 0.16, 'piano'), t + beat * 0.5, gain * 0.35, mus)
        place(lp(noise(0.05, 0.015), 2) * 0.25, t, gain * 0.5, mus); place(lp(noise(0.04, 0.01), 2) * 0.15, t + beat / 2, gain * 0.5, mus)
        t += beat; k += 1





T = {k: wt(*v) if isinstance(v, tuple) else wt(v) for k, v in dict(
    badorvyi='бадьорий', desiat='десять', tilky='тільки', prylazhe='приляже', piat="п'ять", vecheri='вечері', telefon='телефон', odne='одне', druhe='друге',
    tretie='третє', padaie='падає', oblychchia='обличчя', zasynaie='засинає', prokynuvsia='прокинувся', temno='темно', hodynnyku='годиннику', vosmu='восьму',
    prospav='проспав', sorochka='сорочка', shkarpetky='шкарпетки', zubna='зубна', kliuchi='ключі', vikno='вікном', vechir='вечір', vechora='вечора',
    vecheriu='вечерю', son='сон', rakhuie='рахує', ovets='овець', vivtsi='вівці', yizhak='їжак-терка', prylih='приліг', piat2=("п'ять", 1)).items()}
RW0, RW1 = T['desiat'] - 0.1, T['desiat'] + 0.45
C7, A7, D7, G7 = [48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 62, 65, 71]
F, Dm, Gm, C = [41, 57, 60, 65], [38, 57, 62, 65], [43, 58, 62, 67], [36, 55, 60, 64]
Am, E7 = [45, 60, 64, 69], [40, 59, 62, 68]

def click(at, g=0.25):
    place(add(lp(noise(0.02, 0.006), 2), tone(1800, 0.02, 0.008)), at, g)
def whoosh(at, g=0.25, dur=0.25):
    n = int(dur * SR); x = np.arange(n) / SR
    place(lp(rng.standard_normal(n), 6) * np.sin(np.pi * x / dur) ** 2 * 0.4, at, g)
def clink(at, g=0.1):
    place(add(tone(2600 + rng.random() * 900, 0.25, 0.12, 'bell'), tone(4100 + rng.random() * 600, 0.15, 0.06)), at, g)
def thud(at, g=0.25, f=90):
    place(add(lp(noise(0.12, 0.05), 8) * 0.8, tone(f, 0.18, 0.1)), at, g)
def plop(at, g=0.2):
    thud(at, g * 0.6, 140); clink(at + 0.02, g * 0.5)
def sting(at, g=0.09):
    for i, m in enumerate([67, 72, 76, 79]):
        place(tone(midi(m), 0.6, 0.35, 'pluck'), at + i * 0.07, g, mus)
def babble(t0, t1, g=0.06, f0=260):
    k = 0
    while t0 + k * 0.12 < t1:
        if rng.random() < 0.78: place(lp(tone(f0 + rng.random() * 120, 0.1, 0.05, 'pluck'), 3), t0 + k * 0.12, g)
        k += 1



def tick(at, g=0.06):
    place(add(lp(noise(0.015, 0.004), 2), tone(3200, 0.015, 0.005)), at, g)
def snore(at, g=0.12, dur=0.9):
    n = int(dur * SR); x = np.arange(n) / SR
    s = lp(rng.standard_normal(n), 25) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * x)) * np.sin(np.pi * x / dur) ** 2
    place(s, at, g)
def baa(at, g=0.12, f=520):
    n = int(0.35 * SR); x = np.arange(n) / SR
    place(np.sin(2 * np.pi * (f + 25 * np.sin(2 * np.pi * 14 * x)) * x) * env(n, 0.02, 0.25) * (1 + 0.4 * np.sin(2 * np.pi * 2 * f * x)), at, g)
def sproing(at, g=0.1):
    place(sweep(300, 900, 0.12, 0.3), at, g)

# ---- музика: колискова в холодному початку й на кільці; лоу-фай удень; паніка — швидкий свінг
for k in range(int(RW0 / 0.5)):
    m = [72, 76, 79, 76, 74, 77, 79, 77][k % 8]; place(tone(midi(m), 0.9, 0.5, 'bell'), 0.05 + k * 0.5, 0.045, mus)
lofi(RW1, T['zasynaie'] - 0.1, 82, [F, Dm, Gm, C], 0.045)
for k in range(int((T['prokynuvsia'] - T['zasynaie']) / 0.4)):
    place(tone(midi([67, 64, 60, 55][k % 4]), 0.8, 0.5, 'bell'), T['zasynaie'] + k * 0.4, 0.04, mus)   # засинання
bossa(T['prospav'] - 0.1, T['vikno'] - 0.1, 150, [C, Am, F, G7], 0.05)
lofi(T['vikno'] - 0.1, T['rakhuie'] - 0.1, 76, [Am, Dm], 0.04)
for k in range(int((T['yizhak'] - T['rakhuie']) / 0.5)):
    m = [72, 76, 79, 76, 74, 77, 79, 77][k % 8]; place(tone(midi(m), 0.9, 0.5, 'bell'), T['rakhuie'] + k * 0.5, 0.045, mus)
lofi(T['yizhak'] - 0.1, DUR - 1.9, 70, [F, C], 0.04)
for i, m in enumerate([60, 64, 67, 72, 76]):                                                      # тизер
    place(tone(midi(m), 0.9, 0.5, 'bell'), DUR - 1.8 + i * 0.09, 0.08, mus)
for m in [48, 55, 64, 67]:
    place(tone(midi(m), 1.6, 1.4, 'piano'), DUR - 1.45, 0.06, mus)

# ---- холодний початок: годинник цокає, вівці бекають, їжак хропе
for k in range(int(RW0)): tick(0.3 + k, 0.07)
for k in range(int(RW0 / 0.7)): sproing(0.35 + k * 0.7, 0.03)
baa(1.0, 0.07); snore(2.0, 0.08, 1.2)
sting(T['badorvyi'] - 0.05, 0.07)
# ---- перемотка VHS
n = int((RW1 - RW0) * SR); x = np.arange(n) / SR; dd = n / SR
ph = np.cumsum(300 + 2500 * x / dd) / SR
place((lp(rng.standard_normal(n), 3) * 0.5 + np.sign(np.sin(2 * np.pi * ph)) * 0.12) * np.minimum(1, x / 0.04) * np.minimum(1, (dd - x) / 0.03), RW0, 0.32)
place(sweep(900, 120, 0.3, 0.15), RW1 - 0.05); click(RW1 + 0.02, 0.3)
# ---- історія
place(sweep(400, 250, 0.5, 0.1), T['tilky'] - 0.2)                                                  # позіх
thud(T['prylazhe'] + 0.1, 0.25, 80); place(sweep(200, 140, 0.4, 0.08), T['prylazhe'] + 0.15)       # плюх на диван
place(tone(midi(84), 0.5, 0.25, 'bell'), T['piat'] - 0.05, 0.07)
for k in ['odne', 'druhe', 'tretie']:
    click(T[k] - 0.05, 0.15); babble(T[k] + 0.05, T[k] + 0.7, 0.04, 380)
for k in range(10): click(T['tretie'] + 0.6 + k * 0.05, 0.08)                                       # гортає
whoosh(T['padaie'] - 0.05, 0.2, 0.2); thud(T['padaie'] + 0.2, 0.3, 160)                             # бах — по обличчю
place(sweep(500, 300, 0.25, 0.08), T['oblychchia'] + 0.3)                                           # «ой»
snore(T['zasynaie'] + 0.3, 0.1, 0.9)
place(add(sweep(300, 1200, 0.2, 0.15), tone(midi(84), 0.3, 0.15)), T['prokynuvsia'] - 0.08, 0.2)   # схопився
for k in range(3): tick(T['hodynnyku'] + k * 0.4, 0.12)
place(add(tone(midi(57), 0.6, 0.4, 'piano'), tone(midi(56), 0.6, 0.4, 'piano')), T['vosmu'], 0.1, mus)
for k in ['sorochka', 'shkarpetky', 'zubna']:
    whoosh(T[k] - 0.08, 0.2, 0.18); place(sweep(600, 900, 0.1, 0.06), T[k] + 0.1)
for k in range(5): place(sweep(3000, 4200, 0.05, 0.05), T['zubna'] + 0.15 + k * 0.08)              # шкряб щіткою
for k in range(5): clink(T['kliuchi'] + k * 0.07, 0.07)                                            # ключі
place(add(tone(midi(62), 0.3, 0.2, 'pluck'), tone(midi(61), 0.5, 0.3, 'pluck')), T['vechora'] + 0.05, 0.08, mus)
place(sweep(500, 200, 0.6, 0.08), T['son'] + 0.2)
for k in range(int((T['vivtsi'] - T['rakhuie']) / 0.7) + 1): sproing(T['rakhuie'] + k * 0.7, 0.05); baa(T['rakhuie'] + 0.3 + k * 0.7, 0.05, 480 + k * 30)
place(add(tone(midi(48), 0.8, 0.5, 'piano'), tone(midi(51), 0.8, 0.5, 'piano')), T['vivtsi'] - 0.05, 0.08, mus)
for k in range(3): baa(T['vivtsi'] + 0.4 + k * 0.18, 0.08, 600 - k * 60)
snore(T['yizhak'] + 0.2, 0.1, 1.0); snore(T['prylih'], 0.1, 1.0); snore(T['piat2'] + 0.9, 0.08, 1.0)
n = int(DUR * SR)
place(lp(rng.standard_normal(n), 60) * 0.25, 0.0, 0.28)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
