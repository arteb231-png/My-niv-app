"""Звук «Я тільки… на 5 хвилин у ТРЦ»: паркінг, музак ТРЦ, ескалатори, фонтан, кав'ярня, розпродаж, масажне крісло, телефон, поштомат, їжак.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 64.0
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
    posylku='посилку', piat="п'ять", parkovka='парковка', zhovtyi='жовтий', zapam="запам'ятав", mayzhe='майже',
    poshtomat='поштомат', mapa='мапа', vy='ви', tut2=('тут', 1), movchyt='мовчить', eskal='ескалатор', eskal2=('ескалатор', 1),
    znovu='знову', fontan='фонтан', fontan2=('фонтан', 1), vpiznaye='впізнає', zapakh='запах', odna='одна', strashno='страшно',
    bulochka2=('булочка', 1), kava='кава', chergoyu='чергою', rozprodazh='розпродаж', minus2=('мінус', 1), sorochka='сорочка', deshevshe='дешевше',
    masazhne='масажне', sprobuyte='спробуйте', sprobuvav='спробував', sorok='сорок', prokynuvsya='прокинувся', telefon='телефон',
    druzhyna='дружина', devyat="дев'ять", posylku2=('посилку', 1), zabrav='забрав', useredyni='усередині', yizhakterka='їжак-терка',
    zamovl='замовлений', tsoho='цього', yizhak='їжак', pamyataye2=("пам'ятає", 1), a='а', minus3=('мінус', 2), zeleny='зелений', zdayetsya='здається').items()}

C7, A7, D7, G7 = [48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 62, 65, 71]
F, Dm, Gm, C = [41, 57, 60, 65], [38, 57, 62, 65], [43, 58, 62, 67], [36, 55, 60, 64]
Fm, Db, Ab, Eb = [41, 60, 63, 68], [37, 60, 65, 68], [44, 60, 63, 67], [39, 58, 63, 67]


def pizz(t0, t1, bpm, notes, gain=0.07):
    """пустотливе піцикато: бас + мелодія з пропусками"""
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        place(tone(midi(notes[k % len(notes)]), 0.22, 0.1, 'pluck'), t, gain, mus)
        if k % 2 == 0:
            place(tone(midi([41, 36, 38, 43][(k // 4) % 4]), 0.3, 0.15, 'pluck'), t, gain * 1.1, mus)
        t += beat / 2; k += 1


def bed(t0, t1, kind, g):
    """фон: гул паркінгу / гомін ТРЦ / вода"""
    n = int((t1 - t0) * SR); x = np.arange(n) / SR; fade = np.minimum(1, x / 0.15) * np.minimum(1, (t1 - t0 - x) / 0.15)
    if kind == 'park':
        s = lp(rng.standard_normal(n), 80) * 0.8 + np.sin(2 * np.pi * 100 * x) * 0.05 + np.sin(2 * np.pi * 50 * x) * 0.05
    elif kind == 'crowd':
        s = lp(rng.standard_normal(n), 25) * 0.5 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.3 * x)) + lp(rng.standard_normal(n), 7) * 0.08
    else:
        s = (lp(rng.standard_normal(n), 3) - lp(rng.standard_normal(n), 30)) * 0.35
    place(s * fade, t0, g)


# ---- музика
pizz(0.0, T['poshtomat'] - 0.1, 112, [65, 67, 69, 72, 70, 69, 67, 65, 64, 65, 67, 60, 62, 64, 65, 72], 0.06)
place(tone(midi(53), 1.0, 0.6, 'piano'), T['mayzhe'] + 0.1, 0.08, mus); place(tone(midi(52), 1.0, 0.6, 'piano'), T['mayzhe'] + 0.4, 0.08, mus)   # «майже…»
bossa(T['poshtomat'] - 0.05, T['zapakh'] - 0.1, 104, [C7, A7, D7, G7], 0.045)                         # музак ТРЦ
lofi(T['zapakh'] - 0.1, T['rozprodazh'] - 0.1, 84, [F, Dm, Gm, C], 0.05)                              # тепла кав'ярня
lofi(T['rozprodazh'] - 0.08, T['masazhne'] - 0.15, 136, [C, F, G7, C], 0.055)                          # розпродаж!
# масажне крісло: мрійний пед і арфа
n = int((T['prokynuvsya'] - T['masazhne'] + 0.1) * SR); x = np.arange(n) / SR; dd = n / SR
place(sum(np.sin(2 * np.pi * midi(m) * x) * a for m, a in [(53, 1), (60, 0.6), (65, 0.5), (69, 0.4)]) * np.minimum(1, x / 0.5) * np.minimum(1, (dd - x) / 0.2) * 0.06, T['masazhne'] - 0.1, 1.0, mus)
for i, m in enumerate([65, 69, 72, 77, 81, 77, 72, 69] * 2):
    place(tone(midi(m), 1.0, 0.6, 'bell'), T['masazhne'] + 0.2 + i * 0.32, 0.03, mus)
# телефон: тривожні удари
for k in range(int((T['posylku2'] - T['telefon']) / 0.45)):
    place(add(tone(55, 0.2, 0.1), tone(midi(49), 0.2, 0.1, 'pluck') * 0.3), T['telefon'] + k * 0.45, 0.12, mus)
# поштомат: тріумф → їжак → таємниця
bossa(T['posylku2'] - 0.05, T['yizhakterka'] - 0.1, 112, [F, C7, F, C7], 0.045)
for i, m in enumerate([72, 76, 79, 84]):
    place(tone(midi(m), 0.8, 0.5, 'bell'), T['zabrav'] + i * 0.08, 0.07, mus)
n = int((T['a'] - T['yizhakterka']) * SR); x = np.arange(n) / SR; dd = n / SR
place(sum(np.sin(2 * np.pi * midi(m) * x) * a for m, a in [(50, 1), (57, 0.6), (60, 0.5), (65, 0.3)]) * np.minimum(1, x / 0.3) * np.minimum(1, (dd - x) / 0.2) * 0.07, T['yizhakterka'], 1.0, mus)
for i, m in enumerate([74, 77, 81, 79, 77, 74, 73, 74] * 2):                                           # музична скринька
    place(tone(midi(m), 0.6, 0.35, 'bell'), T['zamovl'] + i * 0.3, 0.035, mus)
pizz(T['a'] - 0.05, DUR - 1.85, 112, [65, 67, 69, 72, 70, 69, 67, 65, 64, 65, 67, 60, 62, 64, 65, 72], 0.055)
for i, (m, d) in enumerate([(65, 0.25), (64, 0.25), (63, 0.25), (62, 1.0)]):
    place(tone(midi(m), d + 0.3, d, 'pluck'), T['zdayetsya'] + 0.05 + i * 0.2, 0.09, mus)                  # «здається…»
for i, m in enumerate([60, 64, 67, 72, 76]):
    place(tone(midi(m), 0.9, 0.5, 'bell'), DUR - 1.8 + i * 0.09, 0.08, mus)
for m in [48, 55, 64, 67]:
    place(tone(midi(m), 1.6, 1.4, 'piano'), DUR - 1.45, 0.06, mus)

# ---- фони
bed(0, T['poshtomat'] - 0.05, 'park', 0.35)
bed(T['poshtomat'] - 0.05, T['a'] - 0.08, 'crowd', 0.3)
bed(T['znovu'] - 0.1, T['zapakh'] - 0.12, 'water', 0.3)
bed(T['a'] - 0.08, DUR, 'park', 0.35)

# ---- ефекти
def click(at, g=0.25):
    place(add(lp(noise(0.02, 0.006), 2), tone(1800, 0.02, 0.008)), at, g)

def step(at, g=0.18):
    place(add(lp(noise(0.06, 0.02), 8) * 0.6, tone(110, 0.05, 0.02)), at, g)

def ding(at, g=0.12):
    place(add(tone(midi(84), 0.5, 0.3, 'bell'), tone(midi(91), 0.5, 0.3, 'bell')), at, g)

def whoosh(at, g=0.25, dur=0.25):
    n = int(dur * SR); x = np.arange(n) / SR
    place(lp(rng.standard_normal(n), 6) * np.sin(np.pi * x / dur) ** 2 * 0.4, at, g)

def kaching(at, g=0.22):
    place(lp(noise(0.08, 0.03), 2) * 0.6, at, g); place(add(tone(midi(88), 0.6, 0.35, 'bell'), tone(midi(95), 0.6, 0.35, 'bell')), at + 0.06, g * 0.7)

# машина заїжджає: мотор, гальма, двері
n = int(2.0 * SR); x = np.arange(n) / SR
place((np.sin(2 * np.pi * (45 + 10 * x) * x) * 0.6 + lp(rng.standard_normal(n), 40) * 0.6) * np.minimum(1, x / 0.3) * np.minimum(1, (2.0 - x) / 0.3), 0.1, 0.35)
place(sweep(1800, 1500, 0.25, 0.05), 1.9); place(add(lp(noise(0.2, 0.06), 6), tone(80, 0.2, 0.08)), 2.25, 0.45)   # гальма, двері
place(add(tone(midi(76), 0.15, 0.06), tone(midi(83), 0.2, 0.08)), 2.7, 0.08)                              # «біп» сигналізації
for k in range(4):
    step(2.35 + k * 0.3, 0.2)
place(tone(midi(84), 0.4, 0.2, 'bell'), T['piat'], 0.08)
ding(T['zhovtyi'], 0.07); place(sweep(500, 900, 0.15, 0.1), T['zapam'] - 0.05)                           # «тук» по скроні
for k in range(7):
    step(T['poshtomat'] + 0.05 + k * 0.3, 0.15)
place(sweep(900, 1400, 0.12, 0.08), T['vy']); 
for k in range(10):
    place(tone(1200 + k * 90, 0.05, 0.02), T['tut2'] + k * 0.08, 0.06)                                    # точки множаться
place(sweep(600, 300, 0.3, 0.07), T['movchyt'] + 0.2)
place(sweep(150, 450, 1.3, 0.14), T['eskal']); place(sweep(450, 150, 1.3, 0.14), T['eskal2'])          # ескалатори
place(sweep(1300, 1800, 0.08, 0.1), T['fontan2'] + 0.25); place(sweep(1800, 1300, 0.08, 0.1), T['fontan2'] + 0.4)   # зіниці риби
place(add(tone(midi(60), 0.5, 0.3, 'bell'), tone(midi(66), 0.5, 0.3, 'bell')), T['vpiznaye'], 0.1)            # «дзень» впізнавання
place(sweep(300, 700, 0.7, 0.08), T['zapakh'] - 0.05)                                                     # вдих
ding(T['odna'], 0.07); place(sweep(1500, 2200, 0.08, 0.08), T['strashno'] + 0.2)                           # підморгнув
for k in range(4):
    step(T['strashno'] + 0.4 + k * 0.28, 0.15)
place(lp(rng.standard_normal(int(0.9 * SR)), 2) * 0.12 * np.sin(np.linspace(0, np.pi, int(0.9 * SR))), T['kava'] + 0.05, 0.5)   # кавомашина
place(sweep(400, 250, 0.6, 0.08), T['chergoyu'] + 0.05)
whoosh(T['rozprodazh'] - 0.1, 0.3); kaching(T['minus2']); kaching(T['deshevshe'] + 0.1)
place(sweep(800, 1200, 0.1, 0.1), T['sorochka'] - 0.05)
# крісло: гудіння й вібрація, хропіння
n = int((T['prokynuvsya'] - T['sprobuvav']) * SR); x = np.arange(n) / SR
place((np.sin(2 * np.pi * 60 * x) + 0.5 * np.sin(2 * np.pi * 120 * x)) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * x)) * np.minimum(1, x / 0.2) * 0.06, T['sprobuvav'], 1.0)
for k in range(3):
    place(add(lp(noise(0.5, 0.25), 30) * 0.8, sweep(90, 70, 0.5, 0.3)), T['sorok'] - 0.2 + k * 0.9, 0.22)
place(add(sweep(300, 1200, 0.25, 0.2), tone(midi(84), 0.3, 0.15)), T['prokynuvsya'] - 0.05, 0.25)        # прокинувся!
for k in range(3):
    place(tone(midi(88), 0.08, 0.03), T['telefon'] + 0.65 + k * 0.15, 0.1)                               # батарея
for k in range(3):
    n = int(0.25 * SR); x = np.arange(n) / SR
    place(np.sin(2 * np.pi * 160 * x) * (np.sin(2 * np.pi * 20 * x) > 0) * 0.3, T['druzhyna'] + k * 0.45, 0.25)   # вібрація
for k in range(8):
    place(tone(2000 + k * 40, 0.03, 0.01), T['devyat'] + k * 0.08, 0.06)                                  # лічильник пропущених
place(add(tone(midi(81), 0.12, 0.05), tone(midi(88), 0.15, 0.06)), T['posylku2'] - 0.05, 0.1)           # поштомат
place(add(lp(noise(0.15, 0.05), 4), tone(220, 0.1, 0.04)), T['posylku2'] + 0.15, 0.3)                    # дверцята
place(lp(noise(0.25, 0.08), 3) * 0.5, T['useredyni'] + 0.1, 0.3)                                         # картон
place(add(sweep(300, 900, 0.25, 0.25), sweep(900, 600, 0.2, 0.1)), T['yizhakterka'] - 0.1, 0.4)          # «боінг» їжака
place(sweep(1200, 1600, 0.1, 0.08), T['yizhak'])                                                         # зіниці
for k in range(3):
    click(T['pamyataye2'] + 0.1 + k * 0.25, 0.2)                                                         # «клік-клік: КУПИТИ»
place(sweep(500, 250, 0.4, 0.08), T['minus3'] + 0.1); ding(T['zeleny'], 0.06)
for k in range(5):
    step(T['a'] + 0.05 + k * 0.3, 0.18)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
