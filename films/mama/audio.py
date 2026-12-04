"""Звук «Я тільки… зайду на хвилинку до мами»: двері, перемотка VHS, посуд, чай, новини, телевізор, антресоль, гостинці.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 52.0
N = int(SR * DUR)
rng = np.random.default_rng(29)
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
    vykhodyt='виходить', sumkamy='сумками', chotyry2=('чотири', 1), zanese='занесе', khvylynku2=('хвилинку', 1), navit='навіть', sidai='сідай',
    holodnyi='голодний', borshch='борщ', kotlety='котлети', varenyky='вареники', schud='схуд', potim='потім', chai='чай', pyrih='пиріг',
    novyny='новини', zhenyvsia='женився', rozluch='розлучився', kupyv='купив', kozu='козу', hlian='глянь', vymknenyi='вимкнений',
    rozetky='розетки', nu='ну', banky='банки', mama='мама', davno='давно', deviatii="дев'ятій", zastibaie='застібає', bilia='біля',
    sumky='сумки', banky2=('банки', 1), ohirky='огірки', kotlety2=('котлети', 1), zakhod='заходь', obitsiaie='обіцяє', sumtsi='сумці',
    yizhak='їжак-терка', peredala='передала').items()}
RW0, RW1 = T['chotyry2'] - 0.1, T['chotyry2'] + 0.45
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

# ---- музика: тепла «мамина» босанова; ніжний вальс на «мама сміється»
bossa(0.0, RW0, 96, [Am, E7], 0.035)
lofi(RW1, T['mama'] - 0.1, 106, [F, Dm, Gm, C], 0.05)
for k in range(int((T['deviatii'] - T['mama']) / 0.45)):                                         # вальс-скринька
    m = [76, 79, 84, 79, 77, 81, 84, 81][k % 8]
    place(tone(midi(m), 1.0, 0.6, 'bell'), T['mama'] + k * 0.45, 0.055, mus)
    if k % 3 == 0: place(tone(midi([48, 53, 55, 48][(k // 3) % 4]), 1.5, 1.2, 'piano'), T['mama'] + k * 0.45, 0.05, mus)
lofi(T['deviatii'] - 0.1, T['zakhod'] - 0.1, 100, [C, Am, F, G7], 0.045)
bossa(T['obitsiaie'] - 0.12, DUR - 1.9, 96, [C7, A7, D7, G7], 0.04)
for i, m in enumerate([60, 64, 67, 72, 76]):                                                      # тизер
    place(tone(midi(m), 0.9, 0.5, 'bell'), DUR - 1.8 + i * 0.09, 0.08, mus)
for m in [48, 55, 64, 67]:
    place(tone(midi(m), 1.6, 1.4, 'piano'), DUR - 1.45, 0.06, mus)

# ---- холодний початок: сумки скриплять, банки дзенькають
for k in range(6):
    place(sweep(380 + k * 20, 300, 0.25, 0.05), 0.2 + k * 0.85)                                   # скрип ручок
    clink(0.5 + k * 0.85 + rng.random() * 0.2, 0.06)
place(sweep(500, 200, 0.6, 0.1), T['vykhodyt'] - 0.1)                                              # «ух»
sting(T['sumkamy'] - 0.05)
# ---- перемотка VHS
n = int((RW1 - RW0) * SR); x = np.arange(n) / SR; dd = n / SR
ph = np.cumsum(300 + 2500 * x / dd) / SR
place((lp(rng.standard_normal(n), 3) * 0.5 + np.sign(np.sin(2 * np.pi * ph)) * 0.12) * np.minimum(1, x / 0.04) * np.minimum(1, (dd - x) / 0.03), RW0, 0.32)
place(sweep(900, 120, 0.3, 0.15), RW1 - 0.05); click(RW1 + 0.02, 0.3)
# ---- історія
place(add(tone(midi(72), 0.4, 0.2, 'bell'), tone(midi(67), 0.6, 0.35, 'bell')), RW1 + 0.15, 0.08)  # дзвінок у двері
place(tone(midi(84), 0.5, 0.25, 'bell'), T['khvylynku2'] - 0.05, 0.07)
place(sweep(300, 220, 0.2, 0.06), T['navit'] + 0.6)                                                 # шурхіт куртки
thud(T['holodnyi'] - 0.3, 0.15, 110)                                                               # сів на стілець
for k in ['borshch', 'kotlety', 'varenyky']:
    whoosh(T[k] - 0.3, 0.2, 0.3); plop(T[k] + 0.35, 0.25)
place(add(tone(midi(55), 0.6, 0.4, 'piano'), tone(midi(60), 0.6, 0.4, 'piano')), T['schud'], 0.05, mus)
n = int(1.0 * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 2) * np.minimum(1, x / 0.2) * np.exp(-x * 2) * 0.3, T['potim'] + 0.1, 0.2)   # чайник
for i in range(3):
    plop(T['chai'] + 0.3 + i * 0.12, 0.15)
whoosh(T['pyrih'] - 0.3, 0.2); plop(T['pyrih'] + 0.35, 0.25)
babble(T['novyny'], T['kozu'] + 0.4, 0.05, 300)
for k in ['zhenyvsia', 'rozluch', 'kupyv']:
    place(add(sweep(700, 1100, 0.08, 0.06), tone(midi(84), 0.2, 0.1)), T[k] - 0.05, 0.08)
place(add(sweep(700, 500, 0.25, 0.12), sweep(720, 480, 0.25, 0.08)), T['kozu'] + 0.35, 0.25)        # «ме-е»
place(tone(midi(48), 0.6, 0.35, 'piano'), T['hlian'] - 0.05, 0.06, mus)
click(T['rozetky'] + 0.05, 0.35)
n = int(0.4 * SR); place(rng.standard_normal(n) * np.minimum(1, (0.4 - np.arange(n) / SR) / 0.05) * 0.12, T['rozetky'] + 0.12, 0.25)   # шум кінескопа
place(add(tone(midi(67), 0.3, 0.15, 'pluck'), tone(midi(72), 0.4, 0.2, 'pluck')), T['rozetky'] + 0.55, 0.06)
place(sweep(260, 340, 0.4, 0.08), T['nu'] + 0.15)                                                    # дверцята антресолі
for k in range(5):
    clink(T['banky'] + 0.1 + k * 0.1, 0.1); thud(T['banky'] + 0.35 + k * 0.1, 0.12, 130)
for k in range(3):
    place(tone(midi(57), 1.2, 0.7, 'bell'), T['deviatii'] + 0.05 + k * 0.42, 0.06)                  # годинник
n = int(0.5 * SR); x = np.arange(n) / SR
place(np.sign(np.sin(2 * np.pi * (600 + 900 * x) * x)) * 0.04 * np.minimum(1, x / 0.02), T['zastibaie'] + 0.1, 0.15)   # блискавка
for i in range(3):
    whoosh(T['sumky'] - 0.25 + i * 0.15, 0.15); thud(T['sumky'] + 0.3 + i * 0.15, 0.18, 85)
for k in ['banky2', 'ohirky', 'kotlety2']:
    whoosh(T[k] - 0.25, 0.15); plop(T[k] + 0.45, 0.22)
place(sweep(500, 200, 0.7, 0.1), T['obitsiaie'] + 0.1)                                              # «ух» — підняв усе
sting(T['obitsiaie'] - 0.1, 0.07)
place(add(sweep(500, 900, 0.12, 0.1), sweep(900, 500, 0.12, 0.1)), T['yizhak'] - 0.1)
place(add(sweep(900, 1400, 0.1, 0.08), tone(midi(88), 0.2, 0.1)), T['peredala'] + 0.1, 0.1)
n = int(DUR * SR)
place(lp(rng.standard_normal(n), 60) * 0.25, 0.0, 0.28)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
