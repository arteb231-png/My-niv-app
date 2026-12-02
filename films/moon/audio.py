"""Звук «Кіт, який вкрав місяць»: нічна музика (крадькома → загадка → колискова) + ефект на кожну дію.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 47.2
N = int(SR * DUR)
rng = np.random.default_rng(31)
mix = np.zeros(N)
mus = np.zeros(N)
W = [w for w in json.load(open('words.json'))['words'] if not re.match(r'^\[.*\]$', w['text']) and w['text'] != '—']
norm = lambda s: re.sub(r'[!?,.…:«»]', '', s).lower()


def wt(text, nth=0):
    return [w['start'] for w in W if norm(w['text']) == text.lower()][nth]


T = dict(lapoyu=wt('лапою'), misyats=wt('місяць'), poklav=wt('поклав'), mysku=wt('миску'), nad=wt('над'), astronom=wt('астроном'), zirky=wt('зірки'),
         nul=wt('нуль'), polits=wt('поліцейський'), smitnyk=wt('смітник'), duplo=wt('дупло'), lavku=wt('лавку'), nichoho=wt('нічого'), to=wt('то'),
         nu=wt('ну'), hrilka=wt('грілка'), svitytsya=wt('світиться'), svitlo=wt('світло'), polits2=wt('поліцейський', 1), stuk=wt('стук-стук'),
         kit3=wt('кіт', 2), misyats4=wt('місяць', 3), astronom2=wt('астроном', 1), lizut=wt('лізуть'), vishayut=wt('вішають'), teper=wt('тепер'))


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


def meow(dur=0.45, f0=520):
    n = int(dur * SR); x = np.arange(n) / SR
    f = f0 * (1 + 0.5 * np.sin(np.pi * x / dur))
    ph = 2 * np.pi * np.cumsum(f) / SR
    w = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)
    return w * np.sin(np.pi * x / dur) ** 0.7 * 0.25


def purr(dur):
    n = int(dur * SR); x = np.arange(n) / SR
    return lp(rng.standard_normal(n), 40) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * x)) * np.minimum(1, x / 0.3) * np.minimum(1, (dur - x) / 0.3)


midi = lambda m: 440 * 2 ** ((m - 69) / 12)


def lullaby(t0, t1, bpm, mel, bass, gain=0.08, kind='bell'):
    beat = 60 / bpm; k = 0; t = t0
    while t < t1:
        if k % 3 == 0:
            place(tone(midi(bass[(k // 3) % len(bass)]), 0.8, 0.4), t, gain * 1.4, mus)
        place(tone(midi(mel[k % len(mel)]), 0.6, 0.35, kind), t, gain, mus)
        t += beat; k += 1


def sneak(t0, t1, bpm, gain=0.08):
    beat = 60 / bpm; k = 0; t = t0; seq = [57, 0, 60, 0, 64, 63, 0, 60]
    while t < t1:
        m = seq[k % len(seq)]
        if m:
            place(tone(midi(m), 0.2, 0.08, 'pluck'), t, gain, mus)
        if k % 4 == 0:
            place(tone(midi(45), 0.3, 0.12), t, gain * 1.5, mus)
        t += beat / 2; k += 1


# ---- музика
sneak(0, T['nad'], 116)
lullaby(T['nad'], T['polits'], 84, [69, 72, 76, 74, 72, 69], [45, 41], gain=0.06)          # загадка: місяця немає
sneak(T['polits'], T['to'], 124, gain=0.07)                                               # пошук
lullaby(T['to'], T['stuk'] - 0.2, 72, [72, 76, 79, 84, 79, 76, 74, 77, 81, 77], [48, 45, 41, 43], gain=0.075)   # тепло, ковдра
sneak(T['stuk'] - 0.2, T['astronom2'] - 0.3, 110, gain=0.06)
lullaby(T['astronom2'] - 0.3, T['teper'], 104, [72, 76, 79, 84, 86, 84, 79, 76], [48, 43, 45, 41], gain=0.085, kind='pluck')   # лізуть угору
lullaby(T['teper'], DUR - 0.2, 66, [76, 79, 84, 83, 79, 76, 72, 74], [48, 45, 41, 43], gain=0.08)                            # колискова
for i, m in enumerate([60, 64, 67, 72, 76]):
    place(add(tone(midi(m), 2.0, 1.0, 'bell'), 0.3 * tone(midi(m) * 2, 1.6, 0.8)), DUR - 2.1 + i * 0.05, 0.08, mus)

# ---- ефекти
place(lp(noise(0.08, 0.02), 6) * 0.6, 0.3, 0.4); place(lp(noise(0.08, 0.02), 6) * 0.6, 0.55, 0.4)    # лапки по даху
place(sweep(1200, 2400, 0.3, 0.12), T['lapoyu'] - 0.05)                                                 # лапа тягнеться
place(sweep(1400, 400, 0.9, 0.18), T['lapoyu'] + 0.1)                                                   # місяць зменшується, спускається
for i, m in enumerate([84, 88, 91]):
    place(tone(midi(m), 0.6, 0.3, 'bell'), T['misyats'] + i * 0.05, 0.12)
place(meow(0.4, 600), T['misyats'] + 0.3, 0.7)
place(add(tone(1800, 0.3, 0.12, 'bell'), lp(noise(0.05, 0.02), 3) * 0.3), T['mysku'] + 0.15, 0.4)      # дзень об миску
place(purr(1.2), T['mysku'] + 0.3, 0.5)
n = int(1.4 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (220 - 120 * x / 1.4) * x) * np.exp(-x / 0.9) * 0.12, T['nad'] - 0.05)          # місто тьмяніє
place(sweep(300, 200, 0.5, 0.08), T['astronom'] + 0.2)                                                   # скрип телескопа
place(sweep(1800, 900, 0.2, 0.06), T['zirky'] - 0.02)
place(add(sweep(700, 250, 0.5, 0.25), lp(noise(0.12, 0.04), 8)), T['nul'] + 0.02, 0.8)                  # «нуль» — табурет хитається
for k in range(4):
    place(tone(180 - k * 15, 0.08, 0.03), T['nul'] + 0.1 + k * 0.07, 0.5)
t = T['polits'] - 0.25
while t < T['lavku'] + 0.1:
    place(add(lp(noise(0.05, 0.02), 6), tone(140, 0.05, 0.02)), t, 0.35); t += 0.32                     # кроки
place(add(tone(2600, 0.03, 0.01), lp(noise(0.02, 0.005), 2)), T['polits'] - 0.25, 0.5)                   # клац ліхтарика
place(sweep(500, 900, 0.35, 0.15), T['smitnyk'] - 0.15)                                                   # скрип кришки
place(add(tone(320, 0.4, 0.25, 'bell'), lp(noise(0.06, 0.02), 3)), T['duplo'] - 0.35, 0.3)               # кришка падає
place(add(sweep(420, 380, 0.35, 0.18), sweep(400, 360, 0.45, 0.14)), T['duplo'] + 0.25)                   # «у-гу» сови
place(sweep(180, 140, 0.4, 0.12), T['lavku'] + 0.1)                                                        # рип лавки
place(sweep(500, 260, 0.9, 0.12), T['nichoho'] + 0.1)                                                      # сумний тромбон
place(purr(4.5), T['nu'] + 0.2, 0.55)
for k in range(8):
    place(tone(midi(84 + (k % 4) * 3), 0.5, 0.3, 'bell'), T['svitytsya'] + k * 0.08, 0.05)
place(sweep(500, 1500, 0.8, 0.08), T['svitlo'])                                                            # проліт назовні
place(add(tone(midi(88), 0.6, 0.3, 'bell'), tone(midi(91), 0.6, 0.3, 'bell')), T['polits2'] + 0.2, 0.1)    # осяяння
for k in (0, 0.3):
    place(add(lp(noise(0.06, 0.015), 4) * 1.4, tone(240, 0.08, 0.03)), T['stuk'] + k, 0.8)               # стук-стук
place(meow(0.5, 760), T['stuk'] + 0.2, 0.7)
place(sweep(600, 300, 0.7, 0.1), T['kit3'] - 0.5)
for k in range(10):
    place(add(lp(noise(0.05, 0.02), 5), tone(200 + (k % 2) * 30, 0.05, 0.02)), T['astronom2'] - 0.1 + k * 0.3, 0.3)   # щаблі
place(add(tone(2200, 0.4, 0.2, 'bell'), tone(3300, 0.3, 0.15, 'bell')), T['vishayut'] + 0.25, 0.25)       # гачок
for i, m in enumerate([79, 84, 88, 91, 96]):
    place(tone(midi(m), 0.8, 0.4, 'bell'), T['vishayut'] + 0.35 + i * 0.06, 0.12)                          # місяць засяяв
place(purr(DUR - T['teper'] - 0.5), T['teper'] + 0.3, 0.6)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
