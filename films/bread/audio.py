"""Звук «Я тільки за хлібом»: супермаркетна босанова, «небезпечний відділ», каса, кухня + ефект на кожну дію.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 62.5
N = int(SR * DUR)
rng = np.random.default_rng(23)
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



T = dict(khlibom=wt('хлібом'), trydtsyat=wt('тридцять'), ale=wt('але'), vizok=wt('візок'), vypadok=wt('випадок'), persha=wt('перша'), aktsiya=wt('акція'),
         lyubyt=wt('любить'), tri=wt('три'), lohichno=wt('логічно'), syr=wt('сир'), ostanniy=wt('останній'), khtos=wt('хтось'), beremo=wt('беремо'),
         svichka=wt('свічка'), zapakhom=wt('запахом'), znaye=wt('знає'), ranok2=wt('ранок', 1), takyi=wt('такий'), dali=wt('далі'), korysni=wt('корисні'),
         terka=wt('терка'), bez=wt('без'), navishcho=wt('навіщо'), kasa=wt('каса'), paket=wt('пакет'), potriben=wt('потрібен'), tri2=wt('три', 1),
         suma=wt('сума'), kvytok=wt('квиток'), nichoho=wt('нічого'), zate=wt('зате'), vdoma=wt('вдома'), pechyvo2=wt('печиво', 1), syr2=wt('сир', 1),
         svichka2=wt('свічка', 1), yizhak=wt('їжак'), a=wt('а'), dyvytsya=wt('дивиться'), vona=wt('вона'), yizhak2=wt('їжак', 1), oboh=wt('обох'),
         znovu=wt('знову'), kurtku=wt('куртку'), ya=wt('я'), bere=wt('бере'), vizok2=wt('візок', 1))


def bossa(t0, t1, bpm, prog, gain=0.06):
    """супермаркетна босанова: бас 1-5, синкопований акорд, шейкер"""
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        ch = prog[(k // 4) % len(prog)]
        if k % 2 == 0:
            place(tone(midi(ch[0] - 12 + (7 if k % 4 == 2 else 0)), 0.5, 0.3, 'pluck'), t, gain * 1.5, mus)
        if k % 4 in (1, 3):
            for m in ch[1:]:
                place(tone(midi(m), 0.3, 0.16, 'piano'), t + beat * 0.5, gain * 0.35, mus)
        place(lp(noise(0.05, 0.015), 2) * 0.25, t, gain * 0.5, mus); place(lp(noise(0.04, 0.01), 2) * 0.15, t + beat / 2, gain * 0.5, mus)
        if k % 8 == 0:
            for i, m in enumerate([ch[3] + 12, ch[2] + 12, ch[3] + 12]):
                place(tone(midi(m), 0.4, 0.25, 'bell'), t + i * beat * 0.5, gain * 0.25, mus)
        t += beat; k += 1


C7, A7, D7, G7, F7 = [48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 62, 65, 71], [41, 64, 69, 72]
bossa(0.0, T['ale'] - 0.1, 112, [C7, A7, D7, G7], 0.05)
bossa(T['ale'], T['dali'] - 0.1, 118, [C7, A7, D7, G7, F7, G7], 0.06)
# «небезпечний відділ»: низький гул і «дум-дум-дум»
n = int((T['kasa'] - T['dali']) * SR); x = np.arange(n) / SR
place((np.sin(2 * np.pi * 55 * x) + 0.5 * np.sin(2 * np.pi * 58.3 * x)) * np.minimum(1, x / 0.5) * np.minimum(1, (T['kasa'] - T['dali'] - x) / 0.4) * 0.25, T['dali'], 0.6, mus)
for k, m in enumerate([40, 40, 39]):
    place(tone(midi(m), 0.7, 0.5, 'piano'), T['dali'] + 0.05 + k * 0.55, 0.12, mus)
for k in range(4):
    place(tone(midi([72, 76, 79, 84][k]), 2.2, 1.6), T['terka'] - 0.05 + k * 0.04, 0.035, mus)                  # «а-а-а» — хор над їжаком
bossa(T['navishcho'] + 0.3, T['kasa'] - 0.1, 118, [C7, G7], 0.05)
# каса: та сама босанова, але стишена й повільніша
bossa(T['kasa'], T['suma'] - 0.1, 100, [D7, G7], 0.045)
for i, m in enumerate([67, 66, 65, 64]):
    place(sweep(midi(m) * 0.5 * 1.01, midi(m) * 0.5 * 0.99, 0.5, 0.18), T['nichoho'] - 0.05 + i * 0.32)          # сумний тромбон «ва-ва-ва-ваа»
bossa(T['zate'], T['vdoma'] - 0.1, 112, [C7, G7], 0.04)
# кухня: тихо, гітарка
bossa(T['vdoma'] + 0.1, T['a'] - 0.1, 96, [F7, C7], 0.04)
# тиша й цвіркуни, поки дивляться
for k in range(int((T['znovu'] - T['dyvytsya']) / 0.55)):
    for j in range(3):
        place(tone(4400, 0.03, 0.01), T['dyvytsya'] + 0.1 + k * 0.55 + j * 0.05, 0.05)
# фінал: та сама весела босанова «з початку»
bossa(T['znovu'] + 0.1, DUR - 1.5, 112, [C7, A7, D7, G7], 0.055)
for i, m in enumerate([48, 55, 64, 67, 71, 74]):
    place(tone(midi(m), 2.0, 1.0, 'piano'), DUR - 1.6 + i * 0.03, 0.08, mus)

# ---- ефекти
def step(at, g=0.2):
    place(add(lp(noise(0.06, 0.02), 8) * 0.6, tone(110, 0.05, 0.02)), at, g)

def rattle(at, dur, g=0.25):
    n = int(dur * SR); x = np.arange(n) / SR
    w = lp(rng.standard_normal(n), 3) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 9 * x))) * np.minimum(1, x / 0.1) * np.minimum(1, (dur - x) / 0.15)
    place(w * 0.3, at, g)

def thud(at, g=0.35, f=140):
    place(add(lp(noise(0.08, 0.025), 10) * 0.8, tone(f, 0.08, 0.03)), at, g)

def beep(at, g=0.12):
    place(tone(2350, 0.09, 0.06), at, g)

place(add(lp(noise(0.3, 0.1), 6), tone(90, 0.25, 0.1)), T['ale'] - 0.15, 0.5)                    # двері квартири
place(sweep(400, 600, 0.5, 0.08), T['ale'] + 0.1)                                                   # автоматичні двері «пшшш»
place(lp(noise(0.5, 0.25), 2) * 0.25, T['ale'] + 0.1, 0.3)
place(add(tone(midi(81), 0.4, 0.2, 'bell'), tone(midi(85), 0.4, 0.2, 'bell')), T['vizok'], 0.08)    # «дінь» — візок!
place(add(lp(noise(0.1, 0.03), 3), tone(600, 0.08, 0.03, 'bell')), T['vypadok'] + 0.2, 0.3)        # клац — візок звільнився
rattle(T['vypadok'] + 0.35, T['persha'] + 0.5 - T['vypadok'] - 0.35)
for i, m in enumerate([76, 79, 84, 88]):
    place(tone(midi(m), 0.4, 0.25, 'bell'), T['aktsiya'] - 0.05 + i * 0.07, 0.12)                   # АКЦІЯ — дзень-дзень
place(sweep(300, 220, 0.4, 0.12), T['lyubyt'] + 0.2)                                               # «бе-е»
place(sweep(500, 1100, 0.3, 0.1), T['tri'])                                                        # осяяння
for k in range(3):
    t0 = T['tri'] + 0.15 + k * 0.32
    place(sweep(800, 500, 0.3, 0.06), t0); thud(t0 + 0.45, 0.3, 180)                               # пачки в візок
place(add(tone(midi(72), 0.3, 0.15, 'pluck'), tone(midi(79), 0.3, 0.15, 'pluck')), T['lohichno'] + 0.4, 0.2)
place(lp(noise(0.25, 0.08), 2) * 0.3, T['syr'], 0.2)                                                # гул холодильника
place(sweep(900, 1400, 0.2, 0.1), T['ostanniy'])
for k in range(4):
    step(T['khtos'] - 0.6 + k * 0.35, 0.15)                                                        # бабуся підходить
place(add(sweep(1200, 300, 0.2, 0.15), lp(noise(0.1, 0.03), 2) * 0.3), T['beremo'] + 0.05, 0.5)    # хап!
thud(T['beremo'] + 0.45, 0.3, 160)
place(sweep(500, 300, 0.4, 0.08), T['beremo'] + 0.5)                                                # бабусине «ох»
for k in range(3):
    place(lp(noise(0.18, 0.06), 6) * 0.5, T['zapakhom'] - 0.2 + k * 0.3, 0.25)                      # нюх-нюх
for i, m in enumerate([84, 88, 91, 96]):
    place(tone(midi(m), 1.0, 0.6, 'bell'), T['ranok2'] - 0.1 + i * 0.12, 0.05)                      # мрія — арфа
thud(T['takyi'] + 0.65, 0.25, 220)
place(add(tone(70, 0.6, 0.3), lp(noise(0.2, 0.08), 8)), T['dali'], 0.5)                             # світло гасне — клац
place(add(tone(90, 0.3, 0.15), lp(noise(0.1, 0.04), 4)), T['korysni'] - 0.15, 0.4)                  # прожектор — бум
place(sweep(300, 900, 0.3, 0.1), T['navishcho'] + 0.1); thud(T['navishcho'] + 0.65, 0.3, 240)
place(add(tone(140, 0.1, 0.04), lp(noise(0.05, 0.02), 4)), T['kasa'] - 0.05, 0.3)
for k in range(5):
    beep(T['kasa'] + 0.35 + k * 0.42)                                                               # сканер
for k in range(3):
    place(lp(noise(0.25, 0.1), 2) * 0.3, T['tri2'] - 0.1 + k * 0.15, 0.3)                           # пакети шелестять
n = int(3.5 * SR); x = np.arange(n) / SR
place(np.sign(np.sin(2 * np.pi * 180 * x)) * lp(rng.standard_normal(n), 2) * 0.08 * np.minimum(1, x / 0.1), T['suma'] - 0.1, 0.3)   # принтер чека
place(add(tone(midi(86), 0.6, 0.4, 'bell'), tone(midi(91), 0.6, 0.4, 'bell')), T['suma'] + 0.25, 0.25)                               # «дзинь» каси
place(add(lp(noise(0.2, 0.06), 2) * 0.5, tone(midi(98), 0.8, 0.5, 'bell')), T['suma'] + 0.3, 0.2)
for k in range(6):
    place(lp(noise(0.3, 0.1), 15) * 0.4, T['kvytok'] + k * 0.12, 0.08)                              # хвилі моря
for k in range(3):
    step(T['vdoma'] - 0.3 + k * 0.3, 0.18)
place(lp(noise(0.4, 0.15), 2) * 0.35, T['vdoma'] + 0.6, 0.3)                                        # пакети на столі
for at in [T['pechyvo2'], T['syr2'], T['svichka2'], T['yizhak']]:
    place(lp(noise(0.12, 0.05), 2) * 0.3, at - 0.1, 0.25); thud(at + 0.3, 0.3, 200)
place(sweep(400, 1600, 0.25, 0.08), T['yizhak'] + 0.35)                                              # «тадам» їжака
place(sweep(1500, 300, 0.35, 0.25), T['a'] - 0.15)                                                  # платівка скрип — «А хліб?»
place(lp(noise(0.3, 0.1), 2) * 0.4, T['a'] - 0.15, 0.4)
for k in range(2):
    place(sweep(500, 900, 0.12, 0.12), T['oboh'] + k * 0.22)                                        # очі їжака «бойнк»
for k in range(3):
    step(T['znovu'] + 0.1 + k * 0.3, 0.18)
place(sweep(300, 1500, 0.4, 0.08), T['kurtku'] + 0.1)                                               # блискавка куртки
place(lp(noise(0.4, 0.2), 3) * 0.4, T['kurtku'], 0.25)
place(add(lp(noise(0.25, 0.08), 6), tone(90, 0.25, 0.1)), T['bere'] - 0.3, 0.45)                    # двері
place(add(lp(noise(0.1, 0.03), 3), tone(600, 0.08, 0.03, 'bell')), T['vizok2'] - 0.05, 0.3)
rattle(T['vizok2'] + 0.2, DUR - T['vizok2'] - 0.5)
place(add(tone(midi(84), 0.5, 0.3, 'bell'), tone(midi(88), 0.5, 0.3, 'bell')), T['vizok2'] + 0.05, 0.1)   # підморгування — дінь

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
