"""Звук «Я тільки… сходжу до лікаря»: нічний lo-fi, джунглі, форум, чхання, монтаж, 3:00, ранковий кабінет, фінальний удар + ефект на кожну дію.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 57.5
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
T = dict(odna=wt('одна'), ale=wt('але'), sympt=wt('симптоми'), lehkyi=wt('легкий'), pershyi=wt('перший'), ridkisna=wt('рідкісна'), zhab=wt('жаб'),
         tropikakh=wt('тропіках'), ale2=wt('але', 1), bolyt=wt('болить'), forum=wt('форум'), moho=wt('мого'), bilshe=wt('більше'), kuma2=wt('кума', 1),
         chkhnuv=wt('чхнув'), alerhiya=wt('алергія'), dyvan=wt('диван'), dyvytsya=wt('дивиться'), dyvan3=wt('диван', 2), noho=wt('нього'),
         vtoma=wt('втома'), vyhor=wt('вигорання'), pozikh=wt('позіхання'), nestacha=wt('нестача'), zaliza=wt('заліза'), sverbyt=wt('свербить'), shchos=wt('щось'), ridkisne=wt('рідкісне'),
         tretiy=wt('третій'), pyshe=wt('пише'), yizhaka=wt('їжака'), druzhyni=wt('дружині'), vrantsi=wt('вранці'), slukhaye=wt('слухає'),
         zastuda=wt('застуда'), visim=wt('вісім'), zastuda2=wt('застуда', 1), mayzhe=wt('майже'), a=wt('а'), zachyn=wt('зачиняє'), dveri=wt('двері'),
         vidkryv=wt('відкриває'), huhlyt=wt('гуглить'), nebezp=wt('небезпечно'))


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


Fm, Db, Ab, Eb = [41, 60, 63, 68], [37, 60, 65, 68], [44, 60, 63, 67], [39, 58, 63, 67]
C7, A7, D7, G7 = [48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 62, 65, 71]
lofi(0.0, T['zhab'] - 0.1, 78, [Db, Ab, Eb, Fm], 0.05)
# джунглі: тамтами й пташка
for k in range(6):
    place(add(tone(midi(45 + (k % 3) * 3), 0.25, 0.12), lp(noise(0.06, 0.02), 12) * 0.5), T['zhab'] + k * 0.13, 0.22)
for k in range(3):
    place(sweep(2200, 3200, 0.12, 0.12), T['zhab'] + 0.2 + k * 0.18)
place(lp(noise(0.3, 0.1), 3) * 0.2, T['zhab'] + 0.1, 0.2)
# пошепки: тиша, цвіркуни, спогад-арфа
for k in range(int((T['bolyt'] - T['tropikakh']) / 0.6)):
    for j in range(3):
        place(tone(4300, 0.03, 0.01), T['tropikakh'] - 0.3 + k * 0.6 + j * 0.05, 0.035)
for i, m in enumerate([72, 76, 79, 84, 88]):
    place(tone(midi(m), 1.2, 0.7, 'bell'), T['ale2'] - 0.05 + i * 0.1, 0.05)
lofi(T['bolyt'] - 0.1, T['chkhnuv'] - 0.5, 78, [Fm, Db, Ab, Eb], 0.045)
lofi(T['alerhiya'] - 0.1, T['dyvytsya'] - 0.1, 78, [Db, Ab], 0.045)
# дивляться одне на одного: тремоло
n = int((T['vtoma'] - T['dyvytsya']) * SR); x = np.arange(n) / SR
place((np.sin(2 * np.pi * midi(62) * x) + np.sin(2 * np.pi * midi(63) * x)) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * x)) * np.minimum(1, x / 0.3) * np.minimum(1, (T['vtoma'] - T['dyvytsya'] - x) / 0.2) * 0.12, T['dyvytsya'], 0.5, mus)
# монтаж: швидкий біт
lofi(T['vtoma'] - 0.08, T['tretiy'] - 0.2, 124, [Fm, Eb, Db, Eb], 0.05)
# 3:00: тихе піаніно
for i, m in enumerate([53, 60, 63, 68, 60, 63, 65, 68, 56, 60, 63, 67]):
    place(lp(tone(midi(m), 1.6, 0.9, 'piano'), 6), T['tretiy'] + 0.7 + i * 0.3, 0.06, mus)
# ранок у кабінеті: світла босанова
bossa(T['vrantsi'], T['a'] - 0.1, 104, [C7, A7, D7, G7], 0.045)
for i, m in enumerate([67, 66, 65, 64]):
    place(sweep(midi(m) * 0.5 * 1.01, midi(m) * 0.5 * 0.99, 0.45, 0.16), T['mayzhe'] + 0.1 + i * 0.3)     # «ва-ва-ва-ваа»
# крадькома: піцикато
for k in range(int((T['nebezp'] - T['a']) / 0.3)):
    place(tone(midi([45, 48, 52, 48][k % 4]), 0.2, 0.1, 'pluck'), T['a'] + 0.05 + k * 0.3, 0.07, mus)
# фінальний удар «дум-дум-ДУМ»
for i, (m, d) in enumerate([(40, 0.3), (39, 0.3), (36, 1.6)]):
    place(add(tone(midi(m), d + 0.4, d, 'piano'), tone(midi(m + 12), d + 0.4, d, 'piano')), T['nebezp'] + 0.15 + i * 0.32, 0.18, mus)
# тизер: короткий джингл серіалу
for i, m in enumerate([60, 64, 67, 72, 76]):
    place(tone(midi(m), 0.9, 0.5, 'bell'), DUR - 1.8 + i * 0.09, 0.08, mus)

# пошепки: тихий таємничий пед під цвіркунами
n = int((T['bolyt'] - T['tropikakh'] + 0.6) * SR); x = np.arange(n) / SR; dd = n / SR
place((np.sin(2 * np.pi * midi(53) * x) + 0.6 * np.sin(2 * np.pi * midi(60) * x) + 0.4 * np.sin(2 * np.pi * midi(56) * x)) * np.minimum(1, x / 0.4) * np.minimum(1, (dd - x) / 0.3) * 0.06, T['tropikakh'] - 0.5, 1.0, mus)
# хвіст тизера до самого кінця
for m in [48, 55, 64, 67]:
    place(tone(midi(m), 1.6, 1.4, 'piano'), DUR - 1.45, 0.06, mus)

# ---- ефекти
def click(at, g=0.25):
    place(add(lp(noise(0.02, 0.006), 2), tone(1800, 0.02, 0.008)), at, g)

def typing(t0, t1, g=0.18):
    t = t0
    while t < t1:
        click(t, g * (0.6 + 0.4 * rng.random())); t += 0.07 + 0.06 * rng.random()

def cough(at, g=0.5):
    for k in range(2):
        place(add(lp(noise(0.16, 0.06), 6) * 0.8, tone(180, 0.12, 0.05)), at + k * 0.22, g * (1 - 0.3 * k))

def step(at, g=0.18):
    place(add(lp(noise(0.06, 0.02), 8) * 0.6, tone(110, 0.05, 0.02)), at, g)

def ding(at, g=0.12):
    place(add(tone(midi(84), 0.5, 0.3, 'bell'), tone(midi(91), 0.5, 0.3, 'bell')), at, g)

def whoosh(at, g=0.25, dur=0.25):
    n = int(dur * SR); x = np.arange(n) / SR
    place(lp(rng.standard_normal(n), 6) * np.sin(np.pi * x / dur) ** 2 * 0.4, at, g)

def skull(at):
    place(add(tone(midi(50), 0.35, 0.2, 'pluck'), tone(midi(49), 0.35, 0.2, 'pluck')), at, 0.12)       # «дзинь» лічильника

place(add(lp(noise(0.05, 0.02), 3), tone(300, 0.06, 0.02)), 0.15, 0.25)                                 # ноутбук відкрився
place(sweep(200, 500, 0.4, 0.05), 0.3)
for k in range(3):
    click(1.3 + k * 0.9, 0.12)                                                                          # курсор вагається
click(T['ale'] - 0.05, 0.3); whoosh(T['ale'], 0.15, 0.2)                                                # нова вкладка
typing(T['sympt'] - 0.1, T['sympt'] + 0.5)
cough(T['lehkyi'] + 0.05)
typing(T['lehkyi'] + 0.15, T['pershyi'] - 0.15)
click(T['pershyi'] - 0.1, 0.3); ding(T['ridkisna'] - 0.05, 0.08)
place(sweep(400, 1200, 0.35, 0.1), T['zhab'] - 0.1); skull(T['zhab'])
typing(T['bolyt'] + 0.05, T['forum'] - 0.15)
for at in [T['moho'] - 0.1, T['bilshe'] - 0.05]:
    place(sweep(900, 1300, 0.1, 0.12), at)                                                              # нове повідомлення
place(sweep(800, 200, 0.6, 0.12), T['kuma2']); skull(T['kuma2'] + 0.05)                                  # кум зник
place(sweep(300, 700, 0.4, 0.06), T['chkhnuv'] - 0.45)                                                  # «а-а-а…»
place(add(lp(noise(0.3, 0.09), 2) * 0.9, tone(150, 0.15, 0.06)), T['chkhnuv'], 0.6)                      # «…пчхи!»
place(lp(noise(0.8, 0.4), 20) * 0.4, T['chkhnuv'] + 0.1, 0.3)                                            # пил із дивана
typing(T['chkhnuv'] + 0.25, T['alerhiya'] - 0.15)
ding(T['alerhiya'] - 0.05, 0.08); skull(T['dyvan'])
place(add(sweep(120, 90, 0.5, 0.2), lp(noise(0.5, 0.2), 30) * 0.3), T['dyvytsya'] + 0.1, 0.4)           # скрип дивана
for k in range(2):
    place(sweep(500, 900, 0.12, 0.14), T['dyvan3'] + k * 0.18)                                          # очі «бойнк-бойнк»
place(sweep(1400, 2000, 0.06, 0.08), T['dyvan3'] + 0.9)                                                 # кліп
for at in [T['vtoma'], T['vyhor'], T['pozikh'], T['nestacha'], T['sverbyt'], T['shchos'], T['ridkisne']]:
    whoosh(at - 0.08, 0.2, 0.18)
for at in [T['vyhor'], T['zaliza'] - 0.1, T['ridkisne']]:
    skull(at)
place(sweep(500, 200, 0.6, 0.08), T['pozikh'] + 0.1)                                                     # позіхання
for k in range(3):
    place(lp(noise(0.06, 0.03), 3) * 0.4, T['sverbyt'] + 0.1 + k * 0.12, 0.15)                           # чух-чух
# годинник: цокає, розганяється, «бом» тричі о 3:00
t = T['tretiy'] - 0.15; dt = 0.5
while t < T['tretiy'] + 0.6:
    place(tone(2600, 0.02, 0.008), t, 0.12); dt = max(0.06, dt * 0.8); t += dt
for at in [T['tretiy'] + 0.1, T['tretiy'] + 0.55]:
    skull(at)
for k in range(3):
    place(tone(midi(57), 1.4, 0.8, 'bell'), T['tretiy'] + 0.65 + k * 0.45, 0.07)
n = int((T['vrantsi'] - T['pyshe']) * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 3) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 5 * x))) * 0.15, T['pyshe'], 0.25)   # ручка шкрябає
place(sweep(240, 330, 0.7, 0.08), T['yizhaka'] - 0.3)                                                    # двері рипнули — дружина
place(sweep(500, 900, 0.12, 0.1), T['yizhaka'] + 0.3)                                                    # зіниці їжака
# ранок: пташки
for k in range(14):
    at = T['vrantsi'] + 0.2 + k * 0.62 + rng.random() * 0.2
    if at < T['a']:
        place(sweep(2600 + rng.random() * 800, 3400 + rng.random() * 600, 0.09, 0.05), at); place(sweep(3000, 2600, 0.07, 0.04), at + 0.1)
for k in range(6):
    place(add(tone(60, 0.1, 0.04), lp(noise(0.05, 0.02), 20) * 0.3), T['slukhaye'] + 0.1 + k * 0.36, 0.3)   # серце в стетоскопі
place(tone(midi(84), 0.5, 0.3, 'bell'), T['zastuda'], 0.08)
ding(T['zastuda2'] - 0.05, 0.1)
for k in range(4):
    step(T['a'] + 0.1 + k * 0.28)
place(add(lp(noise(0.25, 0.08), 6), tone(90, 0.3, 0.1)), T['dveri'], 0.5)                               # двері зачинились
for k in range(3):
    step(T['dveri'] + 0.2 + k * 0.28, 0.15)
place(add(lp(noise(0.05, 0.02), 3), tone(300, 0.06, 0.02)), T['vidkryv'] + 0.1, 0.25)
typing(T['huhlyt'] + 0.05, T['nebezp'] + 0.1, 0.2)
click(T['nebezp'] + 0.12, 0.35)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
