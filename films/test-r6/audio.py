"""Звук тесту «Млинець-рекорд» (STYLE3 р6): музика + ефект на кожну фізичну дію, без пауз > 0.25 с.
Голосу немає (тест). Гучність нормалізує build.sh до −14 LUFS.
python3 audio.py fx.wav
"""
import sys
import wave

import numpy as np

SR = 48000
DUR = 6.2
N = int(SR * DUR)
rng = np.random.default_rng(6)
mix = np.zeros(N)
mus = np.zeros(N)


def env(n, a=0.005, d=0.3):
    x = np.arange(n) / SR
    return np.minimum(1, x / a) * np.exp(-x / d)


def add(a, b):
    n = max(len(a), len(b)); o = np.zeros(n); o[:len(a)] += a; o[:len(b)] += b
    return o


def place(sig, at, gain=1.0, buf=None):
    buf = mix if buf is None else buf
    i = int(at * SR); j = min(N, i + len(sig))
    if i < N and j > i:
        buf[i:j] += sig[: j - i] * gain


def tone(f, dur, d=0.25, kind='sine'):
    n = int(dur * SR); x = np.arange(n) / SR
    w = np.sin(2 * np.pi * f * x)
    if kind == 'pluck':
        w = w + 0.5 * np.sin(4 * np.pi * f * x) + 0.25 * np.sin(6 * np.pi * f * x)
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

# ---- музика: вальсок у фа-мажорі (кафе), 168 bpm на 3/4; на падінні — пауза-напруга, на береті — фінальний акорд
beat = 60 / 168
mel = [65, 69, 72, 77, 76, 72, 74, 70, 67, 72, 69, 65]
t = 0.0; k = 0
while t < 2.9:
    place(tone(midi(mel[k % len(mel)]), 0.5, 0.18, 'pluck'), t, 0.1, mus)
    if k % 3 == 0:
        place(tone(midi([41, 46, 48, 41][(k // 3) % 4]), 0.6, 0.25), t, 0.18, mus)
    else:
        place(add(tone(midi(57), 0.2, 0.08), tone(midi(60), 0.2, 0.08)), t, 0.05, mus)
    t += beat; k += 1
# падіння: тремоло струнних (без тиші)
n = int(1.25 * SR); x = np.arange(n) / SR
trem = (np.sin(2 * np.pi * midi(72) * x) + np.sin(2 * np.pi * midi(76) * x)) * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * x)) * np.minimum(1, x / 0.2)
place(trem * 0.05, 2.9, 1.0, mus)
t = 4.15
while t < DUR:
    place(tone(midi(mel[k % len(mel)] + 5), 0.5, 0.18, 'pluck'), t, 0.1, mus)
    if k % 3 == 0:
        place(tone(midi([46, 41][(k // 3) % 2]), 0.6, 0.25), t, 0.18, mus)
    t += beat; k += 1

# ---- ефекти
# 0–0.9 шкварчання в сковорідці + «підстрибування» млинця
n = int(0.95 * SR)
place(lp(rng.standard_normal(n), 2) * (0.5 + 0.5 * (rng.random(n) > 0.97)) * 0.25 * np.minimum(1, np.arange(n) / SR / 0.05), 0, 0.6)
for k in range(4):
    place(add(tone(300, 0.06, 0.02), lp(noise(0.04, 0.01), 3) * 0.3), 0.12 + k * 0.24, 0.4)
# 0.9 підкид: «вжух» + слайд-свисток угору до 2.9
place(lp(noise(0.3, 0.1), 4) * np.sin(np.linspace(0, np.pi, int(0.3 * SR))), 0.88, 0.7)
place(sweep(500, 2200, 2.0, 0.18), 0.9)
place(add(tone(110, 0.15, 0.06), lp(noise(0.1, 0.03), 10)), 1.3, 0.7)          # кухар приземлився
# 2.35 «п'ять метрів» — дзвіночок на табло; 2.95 «рекорд» — ще раз
for at in (2.35, 2.95):
    for i, m in enumerate([84, 88, 91]):
        place(tone(midi(m), 0.5, 0.25), at + i * 0.05, 0.18)
# 2.9–4.15 падіння: свисток униз
place(sweep(2200, 400, 1.25, 0.18), 2.9)
# 3.4–4.1 кроки листоноші
t = 3.4
while t < 4.12:
    place(add(lp(noise(0.06, 0.02), 6), tone(140, 0.05, 0.02)), t, 0.5); t += 0.13
# 4.15 ШЛЬОП + пружне «боінг»
place(add(lp(noise(0.18, 0.05), 3) * 1.4, tone(90, 0.2, 0.07)), 4.15, 1.0)
place(sweep(300, 700, 0.45, 0.25) * np.exp(-np.arange(int(0.45 * SR)) / SR / 0.2), 4.17)
# 4.8 рука до берета — «пш»; 5.45 фінальний акорд + сміх-підскоки кухаря
place(lp(noise(0.12, 0.05), 2) * 0.4, 4.8, 0.6)
for i, m in enumerate([65, 69, 72, 77]):
    place(add(tone(midi(m), 0.7, 0.35, 'pluck'), 0.2 * tone(midi(m) * 2, 0.5, 0.2)), 5.4 + i * 0.04, 0.16)
for k in range(4):
    place(tone(220 + k * 40, 0.08, 0.03), 5.45 + k * 0.15, 0.25)

out = np.tanh((mix + mus) * 1.2) / 1.2
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
