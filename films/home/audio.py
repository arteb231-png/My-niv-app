"""Звук «Хата чекала»: тихе фортепіано з акордеоном (щемко, з легким гумором) + ефект на кожну дію.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 62.0
N = int(SR * DUR)
rng = np.random.default_rng(17)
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


def meow(dur=0.45, f0=520):
    n = int(dur * SR); x = np.arange(n) / SR
    f = f0 * (1 + 0.5 * np.sin(np.pi * x / dur)); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)) * np.sin(np.pi * x / dur) ** 0.7 * 0.25


def purr(dur):
    n = int(dur * SR); x = np.arange(n) / SR
    return lp(rng.standard_normal(n), 40) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * x)) * np.minimum(1, x / 0.3) * np.minimum(1, (dur - x) / 0.3)


midi = lambda m: 440 * 2 ** ((m - 69) / 12)



T = dict(dvadtsyat=wt('двадцять'), hryuk=wt('грюкнув'), tut=wt('тут'), teper=wt('тепер'), shvydko=wt('швидко'), khvirtka=wt('хвіртка'), skrypyt=wt('скрипить'),
         pes=wt('пес'), staryi=wt('старий'), vpiznav=wt('впізнав'), makhaye=wt('махає'), khati=wt('хаті'), hodynnyk=wt('годинник'), poyikhav=wt('поїхав'),
         odvirku=wt('одвірку'), ostannya=wt('остання'), stoli=wt('столі'), lystiv=wt('листів'), synku=wt('синку'), to=wt('то'), nu=wt('ну'), sebe=wt('себе'),
         khata=wt('хата'), chashku=wt('чашку'), mistse=wt('місце'), yablunyu=wt('яблуню'), rodyla=wt('родила'), kydaye=wt('кидає'), pich=wt('піч'),
         rozpal=wt('розпалює'), hodynnyk2=wt('годинник', 1), rushaye=wt('рушає'), zrozumiv=wt('зрозумів'), sam=wt('сам'))


def accordion(f, dur, amp=1.0):
    """м'який язичковий тон: кілька гармонік + легке биття двох голосів + атака/спад"""
    n = int(dur * SR); x = np.arange(n) / SR
    w = np.zeros(n)
    for k, a in [(1, 1), (2, 0.45), (3, 0.3), (4, 0.15), (5, 0.08)]:
        w += a * (np.sin(2 * np.pi * f * k * x) + np.sin(2 * np.pi * f * 1.004 * k * x)) * 0.5
    e = np.minimum(1, x / 0.12) * np.minimum(1, (dur - x) / 0.25)
    return lp(w, 6) * np.clip(e, 0, 1) * amp


def piano_line(t0, t1, bpm, prog, gain=0.07, arp=(0, 1, 2, 1)):
    """тихе фортепіано: бас на долю + арпеджіо восьмими"""
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        ch = prog[(k // 4) % len(prog)]
        if k % 4 == 0:
            place(tone(midi(ch[0] - 12), 1.8, 0.9, 'piano'), t, gain * 1.2, mus)
        place(tone(midi(ch[1 + arp[k % 4]]), 0.9, 0.5, 'piano'), t, gain * 0.55, mus)
        place(tone(midi(ch[1 + arp[(k + 2) % 4]]), 0.7, 0.4, 'piano'), t + beat / 2, gain * 0.4, mus)
        t += beat; k += 1


Am, F, C, G, Dm, E = [57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67], [50, 57, 62, 65], [52, 56, 59, 64]
# 0–dvadtsyat: тихо, мінор
piano_line(0.0, T['dvadtsyat'] - 0.1, 72, [Am, F], 0.06)
# спогад: глухий низький гул + платівка
n = int((T['teper'] - T['dvadtsyat']) * SR); place(lp(rng.standard_normal(n), 30) * 0.15, T['dvadtsyat'], 0.5, mus)
for k in range(40):
    place(lp(noise(0.01, 0.003), 2) * 0.4, T['dvadtsyat'] + rng.random() * (T['teper'] - T['dvadtsyat']), 0.15, mus)
place(tone(midi(45), 3.5, 2.0, 'piano'), T['dvadtsyat'], 0.08, mus)
# тепер: лукаве піцикато-ходіння «по-діловому»
beat = 60 / 116; t = T['teper']; k = 0; seq = [69, 0, 72, 0, 71, 69, 0, 64]
while t < T['khvirtka'] - 0.1:
    m = seq[k % 8]
    if m: place(tone(midi(m), 0.2, 0.08, 'pluck'), t, 0.06, mus)
    if k % 4 == 0: place(tone(midi(45), 0.3, 0.12), t, 0.1, mus)
    t += beat / 2; k += 1
# двір і пес: акордеон, мажор, тепло з гумором
for i, (ch, d) in enumerate([(C, 1.6), (G, 1.6), (Am, 1.6), (F, 1.6)] * 2):
    at = T['khvirtka'] + i * 1.0
    if at > T['khati'] - 0.4: break
    for m in ch[1:]:
        place(accordion(midi(m), min(d, T['khati'] - at), 0.025), at, 1.0, mus)
# хата: майже тиша, рідкі ноти фортепіано (годинник стоїть — тиші треба)
for i, m in enumerate([76, 72, 69, 71, 72, 64, 69, 67, 65, 64]):
    place(tone(midi(m), 2.0, 1.1, 'piano'), T['khati'] + 0.3 + i * 1.55, 0.05, mus)
piano_line(T['stoli'], T['to'] - 0.2, 66, [Am, F, Dm, E], 0.05)
# шарнір: питання — пауза, потім «потім, колись…» — сумні низи
place(tone(midi(64), 1.5, 0.9, 'bell'), T['to'] - 0.05, 0.04, mus)
piano_line(T['nu'], T['khata'] - 0.2, 60, [Dm, Am], 0.045)
# «хата чекала»: розквіт, мажор
piano_line(T['khata'] - 0.1, T['kydaye'] - 0.2, 72, [F, C, G, Am], 0.065)
for m in [60, 64, 67]:
    place(accordion(midi(m), T['kydaye'] - T['khata'] - 0.2, 0.018), T['khata'], 1.0, mus)
# фінал: вогонь → годинник → тепле розв'язання
piano_line(T['kydaye'] - 0.1, T['hodynnyk2'] - 0.1, 80, [Am, F, C, G], 0.06)
piano_line(T['rushaye'], DUR - 2.5, 72, [C, G, Am, F, C], 0.07)
for m in [60, 64, 67, 72]:
    place(accordion(midi(m), DUR - T['zrozumiv'] - 0.3, 0.02), T['zrozumiv'], 1.0, mus)
for i, m in enumerate([48, 55, 60, 64, 67, 72]):
    place(tone(midi(m), 3.0, 1.4, 'piano'), DUR - 3.2 + i * 0.05, 0.07, mus)

# ---- ефекти
def step(at, g=0.25, soft=False):
    place(add(lp(noise(0.08, 0.03), 14 if soft else 6) * 0.6, tone(90, 0.06, 0.02)), at, g)

def creak(at, dur=0.9, f0=420, g=0.35):
    n = int(dur * SR); x = np.arange(n) / SR
    f = f0 * (1 + 0.25 * np.sin(2 * np.pi * 1.3 * x) + 0.1 * rng.standard_normal(n).cumsum() / np.sqrt(n))
    ph = 2 * np.pi * np.cumsum(f) / SR
    w = np.sign(np.sin(ph)) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * x)) * np.sin(np.pi * x / dur)
    place(lp(w, 10) * 0.25, at, g)

def bark(at, g=0.45, f0=380):
    n = int(0.16 * SR); x = np.arange(n) / SR
    f = f0 * (1.3 - x / 0.16 * 0.5); ph = 2 * np.pi * np.cumsum(f) / SR
    w = (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph)) + 0.4 * lp(rng.standard_normal(n), 3)
    place(w * env(n, 0.005, 0.06) * 0.4, at, g)

def tick(at, hi=True):
    place(add(tone(3200 if hi else 2600, 0.03, 0.008, 'bell'), lp(noise(0.02, 0.004), 2) * 0.3), at, 0.13)

for k in range(int(T['dvadtsyat'] / 0.5)):
    step(0.3 + k * 0.5, 0.18)                                                        # кроки по дорозі
place(add(lp(noise(0.25, 0.08), 3) * 1.4, tone(95, 0.3, 0.1)), T['hryuk'], 0.9)        # грюк хвірткою (спогад)
place(lp(noise(0.6, 0.25), 4) * 0.5, T['hryuk'] + 0.05, 0.35)                           # брязкіт паркану
place(sweep(500, 260, 0.35, 0.15), T['teper'] + 0.15)                                  # лукаве «пам-пам»
place(lp(noise(0.18, 0.05), 3) * 0.6, T['shvydko'] + 0.4, 0.35)                         # табличку на паркан
place(add(tone(900, 0.03, 0.01), lp(noise(0.03, 0.01), 2) * 0.4), T['shvydko'] + 0.55, 0.3)   # цвях
creak(T['khvirtka'] - 0.05, 1.3, 380, 0.5)                                              # скрип хвіртки
for k in range(3):
    step(T['khvirtka'] + 0.2 + k * 0.32, 0.2, True)
place(lp(noise(0.5, 0.2), 25) * 0.4, T['pes'], 0.3)                                     # пес принюхується
place(sweep(600, 900, 0.5, 0.1), T['staryi'] + 0.2)                                     # заскиглив
bark(T['vpiznav'] + 0.05); bark(T['vpiznav'] + 0.32, 0.38, 420)                         # гав-гав!
for k in range(10):
    place(add(lp(noise(0.05, 0.015), 12) * 0.7, tone(110, 0.05, 0.02)), T['makhaye'] + k * 0.143, 0.22)   # хвіст лупить по траві
for k in range(4):
    step(T['khati'] + 0.05 + k * 0.4, 0.22)                                             # дерев'яна підлога
place(lp(noise(0.8, 0.4), 40) * 0.12, T['khati'], 0.4)                                 # тиша хати
place(tone(midi(84), 0.9, 0.5, 'bell'), T['hodynnyk'] + 0.3, 0.05)                      # дзень — годинник стоїть
for k in range(3):
    step(T['odvirku'] - 0.4 + k * 0.4, 0.18)
place(add(lp(noise(0.06, 0.02), 4), tone(300, 0.05, 0.02)), T['ostannya'] + 0.15, 0.25) # долоня об одвірок
place(add(lp(noise(0.15, 0.05), 10), tone(130, 0.15, 0.05)), T['stoli'] + 0.25, 0.3)    # сів на лаву
place(lp(noise(0.5, 0.18), 2) * 0.35, T['lystiv'] + 0.25, 0.45)                        # шелест листів
place(lp(noise(0.3, 0.1), 2) * 0.25, T['synku'] - 0.3, 0.35)
for k in range(3):
    place(sweep(500, 800, 0.18, 0.12), T['nu'] + 0.4 + k * 0.55)                        # думки — «пуф»
for k in range(3):
    place(lp(noise(0.12, 0.04), 2) * 0.4, T['sebe'] - 0.1 + k * 0.08, 0.3)              # закреслили
for m, at in [(81, T['chashku']), (84, T['mistse'])]:
    place(tone(midi(m), 1.6, 0.9, 'bell'), at, 0.06)                                    # тепле «дінь» на чашці й місці
for k in range(3):
    at = T['rodyla'] + k * 0.35 + 0.45
    place(add(lp(noise(0.06, 0.02), 16) * 0.8, tone(150, 0.08, 0.03)), at, 0.35)        # яблуко — тук у траву
place(sweep(800, 300, 0.4, 0.15), T['kydaye'] + 0.5)                                    # кидок
place(add(lp(noise(0.12, 0.04), 5), tone(180, 0.1, 0.04)), T['pich'] + 0.3, 0.45)       # табличка в печі
place(add(lp(noise(0.15, 0.05), 2), tone(2400, 0.04, 0.01)), T['rozpal'] - 0.05, 0.35)  # сірник
n = int((DUR - T['rozpal']) * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 20) * np.minimum(1, x / 1.0) * 0.18, T['rozpal'] + 0.1, 0.6)   # гул вогню
for k in range(int((DUR - T['rozpal']) * 6)):
    place(lp(noise(0.012, 0.004), 2) * (0.2 + rng.random() * 0.5), T['rozpal'] + 0.2 + rng.random() * (DUR - T['rozpal'] - 0.4), 0.5)   # тріск
place(add(tone(400, 0.2, 0.08), lp(noise(0.05, 0.02), 3) * 0.3), T['hodynnyk2'] + 0.05, 0.3)   # механізм клацнув
k = 0; t = T['hodynnyk2'] + 0.1
while t < DUR - 0.3:
    tick(t, k % 2 == 0); t += 0.625; k += 1                                             # тік-так
place(purr(DUR - T['zrozumiv'] - 1.0) * 0.6, T['zrozumiv'] + 0.5, 0.35)                 # пес сопе біля ніг

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
