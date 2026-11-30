"""Звук «Армія проти ему»: музика під локації + ефект на кожну фізичну дію (STYLE3 §9).
Час береться з timing.json (той самий, що в index.html) — після озвучки все переїжджає разом.
Голос додається окремо (voice.wav) у build.sh; музика тут уже на рівні «під голос».
python3 audio.py fx.wav
"""
import json
import sys
import wave

import numpy as np

SR = 48000
T = json.load(open('timing.json'))
SENT = [s[0] for s in T['SENT']]
WORDS = T['WORDS']
DUR = 60.0
N = int(SR * DUR)
rng = np.random.default_rng(3)
mix = np.zeros(N)
mus = np.zeros(N)


def S(i):
    return SENT[i]


def Wd(i, k):
    return [w for w in WORDS if w[0] == i][k][1]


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

# ---------------- музика: тема за локацією (нижче голосу на −18…−22 dB) ----------------
def theme(t0, t1, bpm, notes, bass, kind='pluck', gain=0.09, d=0.14):
    beat = 60 / bpm; k = 0; t = t0
    while t < t1:
        place(tone(midi(notes[k % len(notes)]), 0.5, d, kind), t, gain, mus)
        if k % 2 == 0:
            place(tone(midi(bass[(k // 4) % len(bass)]), 0.6, 0.22), t, gain * 1.6, mus)
        t += beat / 2; k += 1


theme(0, S(5), 128, [67, 71, 74, 79, 74, 71, 72, 76], [43, 43, 48, 50])                 # поле: бадьоро
theme(S(5), S(8), 96, [62, 65, 69, 65, 61, 65], [38, 37], gain=0.07, d=0.25)            # ставок: напруга
theme(S(8), S(14), 150, [69, 72, 76, 81, 76, 72, 74, 77], [45, 45, 50, 52], gain=0.085)  # пустеля: погоня
theme(S(14), S(16), 72, [60, 63, 67, 63], [36, 39], kind='sine', gain=0.07, d=0.6)       # намет: смуток
theme(S(16), DUR, 128, [67, 71, 74, 79, 74, 71, 72, 76], [43, 43, 48, 50])               # фінал: тема поля

# ---------------- ефекти ----------------
# S0: колеса візка; «бу-бу» зграї на «двадцяти тисяч»
n = int(3.2 * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 80) * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * x)) * np.sin(np.pi * x / 3.2), 0, 1.4)
for k in range(10):
    place(tone(70 + (k % 3) * 8, 0.3, 0.12) * 1.2, Wd(0, 6) + k * 0.11, 0.6)
# S1: хрускіт пшениці під ногами
for k in range(14):
    place(lp(noise(0.08, 0.03), 3), S(1) + 1.0 + k * 0.17, 0.5)
# S2: дзвінок ручного телефону
for k in range(6):
    place(add(tone(1400, 0.05, 0.03), tone(1750, 0.05, 0.03)), S(2) - 0.2 + k * 0.06, 0.25)
# S3: двигун наближається, гальма, клаксон, гуп ящика
n = int(1.8 * SR); x = np.arange(n) / SR
place((np.sign(np.sin(2 * np.pi * (38 + 8 * x) * x)) * 0.3 + lp(rng.standard_normal(n), 30)) * np.minimum(1, x / 1.2) * np.exp(-np.maximum(0, x - 1.5) * 6), S(3), 0.6)
place(sweep(1800, 1500, 0.35, 0.15), S(3) + 1.45)
place(add(tone(330, 0.3, 0.2, 'pluck'), tone(415, 0.3, 0.2, 'pluck')), S(3) + 1.8, 0.25)
place(add(lp(noise(0.25, 0.06), 10) * 1.6, tone(75, 0.3, 0.1)), Wd(3, 7) - 0.05, 1.0)
# S4: ему принюхується (два «пф»)
for k in range(2):
    place(lp(noise(0.08, 0.03), 2), S(4) + 0.8 + k * 0.18, 0.35)
# S5: мухи й плюскіт
n = int(4 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (210 + 15 * np.sin(2 * np.pi * 3 * x)) * x) * 0.03, S(5))
for k in range(8):
    place(lp(noise(0.12, 0.05), 6), S(5) + 0.3 + k * 0.45, 0.15)
# S6: черга кулемета, «клац», гільза об лоб
t = Wd(6, 1)
while t < Wd(6, 6):
    place(add(lp(noise(0.06, 0.015), 3) * 2.0, tone(90, 0.06, 0.02)), t, 0.9); t += 0.085
place(add(tone(2200, 0.05, 0.01), lp(noise(0.05, 0.01), 2)), Wd(6, 6), 0.9)
place(tone(3200, 0.25, 0.08), Wd(6, 6) + 0.25, 0.3)
place(add(tone(180, 0.2, 0.06), lp(noise(0.1, 0.03), 8)), Wd(6, 6) + 0.33, 0.8)
# S7: тупіт розбіганої зграї, шторка пилом
for k in range(40):
    place(lp(noise(0.07, 0.03), 25), S(7) + k * 0.055, 0.45 * (1 - k / 45))
n = int(0.7 * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 6) * np.sin(np.pi * x / 0.7) * 0.8, S(8) - 0.4)
# S8–S10: двигун вантажівки на бездоріжжі
n = int((S(10) + 0.5 - S(8)) * SR); x = np.arange(n) / SR
eng = np.sign(np.sin(2 * np.pi * (46 + 4 * np.sin(2 * np.pi * 0.7 * x)) * x)) * 0.22 + lp(rng.standard_normal(n), 25) * 0.6
place(eng * (1 + 0.3 * (np.sin(2 * np.pi * 2.3 * x) > 0.9)), S(8), 0.55)
for k in range(30):
    place(lp(noise(0.06, 0.02), 20), S(9) + k * 0.13, 0.35)          # ему біжать
place(sweep(400, 1200, 0.5, 0.2), S(9) + 0.3)                       # ему обганяє — «вжух»
# S10: удар об камінь, пружини, кулеметник летить (свисток униз), черга в небо
place(add(lp(noise(0.4, 0.1), 5) * 2.2, tone(60, 0.4, 0.15) * 1.5), S(10) + 0.45, 1.0)
place(sweep(300, 900, 0.5, 0.25) * np.exp(-np.arange(int(0.5 * SR)) / SR / 0.2), S(10) + 0.5)
place(sweep(1600, 500, 0.9, 0.22), S(10) + 0.6)
t = S(10) + 0.5
while t < S(10) + 1.6:
    place(add(lp(noise(0.06, 0.015), 3) * 1.6, tone(90, 0.06, 0.02)), t, 0.6); t += 0.085
place(add(lp(noise(0.3, 0.08), 8), tone(90, 0.3, 0.1)), S(10) + 1.6, 0.7)  # приземлення в кущ
place(sweep(800, 300, 0.25, 0.25), S(11) - 0.2)                     # капелюх пролітає
# S11: вітер
n = int(4 * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 120) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * x)) * 1.5, S(11))
# S12: зліт угору, розсипання, «цокання» прицілу
place(sweep(200, 900, 1.3, 0.2), S(12))
for k in range(30):
    place(tone(900 + (k % 5) * 120, 0.06, 0.02, 'pluck'), Wd(12, 1) + k * 0.05, 0.15)
for k in range(6):
    place(tone(2400, 0.04, 0.01), Wd(12, 6) + k * (S(13) - Wd(12, 6)) / 6, 0.4)
# S13: десять куль — комічне «буп» у пір'я
for k in range(10):
    place(add(sweep(1200, 500, 0.12, 0.3), lp(noise(0.05, 0.02), 6) * 0.5), S(13) + 0.9 + k * 0.2, 0.7)
# S14: цвіркуни, гул лампи, лічильник витрат
n = int((S(16) - S(14)) * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * 4300 * x) * (np.sin(2 * np.pi * 9 * x) > 0.6) * (np.sin(2 * np.pi * 0.8 * x) > 0) * 0.04, S(14))
t = S(14) + 0.4
while t < Wd(14, 5) + 0.1:
    place(tone(1700, 0.03, 0.01), t, 0.18); t += 0.06
# S15: перо по паперу
for k in range(10):
    place(lp(noise(0.12, 0.05), 2) * 0.4, S(15) + 0.2 + k * 0.33, 0.6)
# S16: КУЛЬМІНАЦІЯ — двигун від'їжджає, гуркіт тисяч ніг, пил (виступає над усім)
n = int(2.6 * SR); x = np.arange(n) / SR
place((np.sign(np.sin(2 * np.pi * 44 * x)) * 0.25 + lp(rng.standard_normal(n), 25) * 0.5) * np.exp(-x / 1.5), S(16), 0.6)
n = int(2.4 * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 30) * 3.0 * np.minimum(1, x / 0.4) * np.exp(-np.maximum(0, x - 1.2) * 2), S(16) + 0.3, 1.0)
for k in range(30):
    place(tone(55 + (k % 4) * 6, 0.2, 0.08), S(16) + 0.3 + k * 0.07, 0.5)
# S17: скрип крейди на «один» і «дзинь»
n = int(0.35 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (2600 + 400 * np.sin(2 * np.pi * 30 * x)) * x) * np.sin(np.pi * x / 0.35) * 0.18, Wd(17, 3) - 0.1)
for k, m in enumerate([79, 83, 86, 91]):
    place(add(tone(midi(m), 0.7, 0.25, 'pluck'), 0.3 * tone(midi(m) * 3, 0.4, 0.1)), Wd(17, 5) + k * 0.07, 0.25)

out = np.tanh((mix + mus) * 1.2) / 1.2
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
