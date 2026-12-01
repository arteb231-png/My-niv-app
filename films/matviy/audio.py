"""Звук привітання «Машинки поспішають на свято»: музика + ефект на кожну дію (STYLE3 §9).
Час — з words.json (той самий, що в index.html). Голос (voice.wav) змішує build.sh.
python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 32.0
N = int(SR * DUR)
rng = np.random.default_rng(12)
mix = np.zeros(N)
mus = np.zeros(N)
W = [w for w in json.load(open('words.json'))['words'] if not re.match(r'^\[.*\]$', w['text']) and w['text'] != '—']


def wt(text, nth=0):
    m = [w['start'] for w in W if re.sub(r'[!?,.…:]', '', w['text']).lower() == text.lower()]
    return m[nth]


T = dict(bibi=wt('Бі-бі'), mashynky=wt('машинки'), ekskavator=wt('Екскаватор'), pisok=wt('пісок'), vykopuye=wt('викопує'),
         tsyfru=wt('цифру'), dva1=wt('ДВА'), pozhezhna=wt('Пожежна'), raz=wt('раз'), dva2=wt('два', 1), potyag=wt('потяг'),
         chukh=wt('Чух-чух'), tort=wt('торт'), dvi=wt('дві'), tsikavo=wt('Цікаво'), matviya=wt('Матвія'), dva3=wt('два', 2),
         usi=wt('Усі'), syhnalyat=wt('сигналять'), bibibi=wt('бі-бі-бі'), z=wt('З'))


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


def horn(dur=0.22, f=392):
    n = int(dur * SR); x = np.arange(n) / SR
    w = sum(np.sign(np.sin(2 * np.pi * ff * x)) * 0.25 for ff in (f, f * 1.26))
    return lp(w, 6) * np.minimum(1, x / 0.01) * np.minimum(1, (dur - x) / 0.03)


midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---- музика: власна весела мелодія до-мажор, 124 bpm (під голосом)
beat = 60 / 124
MEL = [72, 76, 79, 76, 77, 74, 71, 74, 72, 76, 79, 84, 81, 79, 77, 74]
BAS = [48, 53, 55, 48]
k = 0; t = 0.0
while t < DUR - 0.2:
    sec = 1 if t > T['matviya'] - 0.3 else 0
    m = MEL[k % len(MEL)] + (0 if not sec else [0, 2, 0, 5][(k // 16) % 4])
    place(tone(midi(m), 0.4, 0.13, 'pluck'), t, 0.085 if t < T['z'] else 0.11, mus)
    if k % 2 == 0:
        place(tone(midi(BAS[(k // 8) % 4]), 0.5, 0.2), t, 0.16, mus)
        place(lp(noise(0.05, 0.015), 2) * 0.3, t + beat / 2, 0.25, mus)   # легкий «шейкер»
    t += beat / 2; k += 1
# фінальний акорд
for i, m in enumerate([60, 64, 67, 72, 76]):
    place(add(tone(midi(m), 2.6, 1.0, 'pluck'), 0.3 * tone(midi(m) * 2, 2.0, 0.8)), T['z'] + 2.2 + i * 0.03, 0.12, mus)

# ---- ефекти
# S0: клаксон «бі-бі», двигун, шини
place(horn(), T['bibi']); place(horn(), T['bibi'] + 0.38)
n = int(4.2 * SR); x = np.arange(n) / SR
place((np.sign(np.sin(2 * np.pi * (52 + 10 * x) * x)) * 0.15 + lp(rng.standard_normal(n), 30) * 0.5) * np.minimum(1, x / 0.3) * np.exp(-np.maximum(0, x - 3.6) * 5), 0, 0.5)
place(sweep(900, 600, 0.6, 0.12), 3.7)                                  # гальма
for k in range(8):                                                       # сирена-«уі-уу» тихо
    place(sweep(700 if k % 2 == 0 else 950, 950 if k % 2 == 0 else 700, 0.45, 0.05), 0.2 + k * 0.5)
# S1: гідравліка, хрускіт піску, «пуф» на «ДВА»
place(sweep(300, 600, 0.6, 0.12), TM := T['ekskavator'] + 0.2)
place(lp(noise(0.35, 0.1), 5) * 1.5, T['pisok'] - 0.05, 0.6)
place(sweep(350, 700, 0.8, 0.12), T['vykopuye'])
place(sweep(200, 900, 0.5, 0.2), T['tsyfru'])
place(add(lp(noise(0.5, 0.15), 8) * 1.8, tone(90, 0.3, 0.1)), T['dva1'] - 0.03, 0.8)
for i, m in enumerate([79, 84, 88]):
    place(tone(midi(m), 0.4, 0.2, 'bell'), T['dva1'] + 0.08 + i * 0.06, 0.12)
# S2: надування кульок (писк угору) + «боінг»
for tb in (T['raz'], T['dva2']):
    place(sweep(500, 1400, 0.4, 0.14), tb - 0.4)
    place(sweep(300, 600, 0.3, 0.2) * np.exp(-np.arange(int(0.3 * SR)) / SR / 0.15), tb, 1.0)
# S3: паровоз: «чух» кожні 0.35 с, гудок після «Чух-чух», гальма
t = T['potyag'] - 0.6
while t < T['tort']:
    place(lp(noise(0.12, 0.04), 3) * 0.9, t, 0.45); t += 0.34
n = int(0.9 * SR); x = np.arange(n) / SR
place((np.sin(2 * np.pi * 523 * x) + 0.7 * np.sin(2 * np.pi * 659 * x) + 0.5 * np.sin(2 * np.pi * 784 * x)) * np.minimum(1, x / 0.05) * np.minimum(1, (0.9 - x) / 0.15) * 0.09, T['chukh'] + 0.95)
place(sweep(2200, 1500, 0.6, 0.06), T['tort'] - 0.6)
# свічки: «фух» + дзвіночок на кожну
for i in range(2):
    place(lp(noise(0.15, 0.05), 2) * 0.5, T['dvi'] + i * 0.16, 0.6)
    place(tone(midi(88 + i * 3), 0.6, 0.3, 'bell'), T['dvi'] + i * 0.16 + 0.03, 0.14)
# S4: «хм?» — висхідний смик; банер (шелест), оплески-шум, велика «2» (вжух + дзвін)
place(sweep(400, 700, 0.35, 0.08), T['tsikavo'])
place(lp(noise(0.5, 0.2), 3) * 0.6, T['matviya'] - 0.15, 0.7)
n = int(1.6 * SR); x = np.arange(n) / SR
claps = np.zeros(n)
for k in range(60):
    j = int(rng.random() * (n - 2000)); claps[j:j + 1500] += lp(rng.standard_normal(1500), 2) * np.exp(-np.arange(1500) / 300)
place(claps * np.minimum(1, x / 0.1) * np.exp(-x / 1.0) * 0.5, T['matviya'] + 0.05)
place(sweep(300, 1200, 0.6, 0.15), T['dva3'] - 0.4)
for i, m in enumerate([84, 88, 91, 96]):
    place(tone(midi(m), 0.8, 0.4, 'bell'), T['dva3'] + i * 0.05, 0.12)
# S5: «бі-бі-бі» усіх машин + салют
for k in range(3):
    place(horn(0.2, 392), T['bibibi'] + k * 0.32, 0.8); place(horn(0.2, 523), T['bibibi'] + k * 0.32 + 0.02, 0.5)
for t0 in (25.2, 25.8, 26.2, 26.5, 26.8, 27.6, 28.4, 29.2, 30.1, 30.9):
    place(sweep(600, 1500, 0.35, 0.05), t0 - 0.35)
    place(add(lp(noise(0.25, 0.08), 4) * 1.2, tone(70, 0.3, 0.12)), t0, 0.45)
    for k in range(6):
        place(lp(noise(0.03, 0.01), 2) * 0.4, t0 + 0.2 + k * 0.08 + rng.random() * 0.05, 0.3)
# конфеті — дрібний блиск
for k in range(24):
    place(tone(2400 + (k % 5) * 300, 0.12, 0.05, 'bell'), T['syhnalyat'] + k * 0.27, 0.04)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
