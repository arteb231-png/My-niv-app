"""Звук фільму (§9.1): атмосфера, лейтмотив, ефекти, біт-тиша; зведення під голос.
Пише audio/fx_music.wav (48 кГц стерео). Гучність −14 LUFS доводить ffmpeg loudnorm у mux."""
import json, wave, sys
import numpy as np
import scipy.signal as ss

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
SR = 48000
T = json.load(open(f'{ROOT}/src/timing.json'))
D = T['duration']; N = int((D + 0.5) * SR)
S = lambda i: T['sentences'][i - 1]['start']
E = lambda i: T['sentences'][i - 1]['end']
def wt(si, frag, n=0):
    ws = [w for w in T['words'] if w['s'] == si and frag.lower() in w['w'].lower()]
    return ws[n]['start']
rng = np.random.default_rng(3)
t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)

def env(points):
    xs, ys = zip(*points); return np.interp(t, xs, ys)
def bp(x, lo, hi, order=2): return ss.sosfilt(ss.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lpf(x, f, order=2): return ss.sosfilt(ss.butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hpf(x, f, order=2): return ss.sosfilt(ss.butter(order, f, 'highpass', fs=SR, output='sos'), x)
def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i < 0: sig = sig[-i:]; i = 0
    n = min(len(sig), N - i)
    if n <= 0: return
    L[i:i + n] += sig[:n] * gain * np.sqrt(1 - pan) / np.sqrt(1)  # pan −1..1
    R[i:i + n] += sig[:n] * gain * np.sqrt(1 + pan) / np.sqrt(1)
def tt(d): return np.arange(int(d * SR)) / SR

# ---------- ключові моменти (ті самі, що в film.js) ----------
tRoof = wt(4, 'зірвав'); tBoom = wt(5, 'вибухнув') + 0.1
tStrike = (wt(28, 'чиркає') - 0.15) + 1.6
tBark = wt(25, 'гавкіт'); tEngine = wt(25, 'Двигун')
FIRE0 = S(29) - 0.1

# ---------- атмосфера: хуртовина ----------
n = rng.standard_normal(N)
wind_lo = bp(n, 120, 900); wind_hi = bp(n, 900, 3500)
gust = 0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t) * np.sin(2 * np.pi * 0.071 * t + 1) + 0.15 * np.sin(2 * np.pi * 0.9 * t)
storm = env([(0, .55), (6.9, .7), (7.2, .08), (12.5, .1), (tRoof - 1, .5), (tRoof, 1.0), (S(16) - 0.3, .9), (S(16) - 0.25, 0), (S(17) - 0.2, 0),
             (S(17) - 0.1, .55), (S(18) - .4, .55), (S(18) + .7, .5), (S(18) + .8, 1.0), (S(19) - .2, 1.0), (S(19) - .1, .35), (S(22) - .2, .35),
             (S(22) + 1.5, .5), (wt(22, 'вискакує'), 1.0), (S(24) - 1, .9), (S(24) + 1, .12), (S(25) - .2, .08), (S(26) - .2, .05), (D, .05)])
muff = env([(0, .6), (S(19) - .2, .6), (S(19) - .1, 1), (D, 1)])  # всередині станції/печери — глухіше
wind = (wind_lo * 1.0 + wind_hi * 0.35 * muff) * gust * storm
L += wind * 0.16; R += np.roll(wind, 900) * 0.16
# легкий вітерець на світанку
calm = bp(n, 200, 1200) * env([(0, 0), (S(26) - .3, 0), (S(26) + 1, .25), (D, .2)])
L += calm * 0.08; R += np.roll(calm, 1500) * 0.08

# ---------- синтез музики ----------
def piano(f, d=2.2, a=0.2):
    x = tt(d); e = np.exp(-x * 2.2) * (1 - np.exp(-x * 400))
    s = sum(np.sin(2 * np.pi * f * k * x) * (0.6 ** (k - 1)) for k in (1, 2, 3, 4))
    return s * e * a
def pad(f, d, a=0.1, att=1.5):
    x = tt(d); e = np.minimum(1, x / att) * np.minimum(1, (d - x) / att)
    s = np.sin(2 * np.pi * f * x) + 0.5 * np.sin(2 * np.pi * f * 2.003 * x) + 0.3 * np.sin(2 * np.pi * f * 0.998 * x + 1)
    return s * e * a * (0.85 + 0.15 * np.sin(2 * np.pi * 0.2 * x))
def hz(note):
    names = {'C': -9, 'C#': -8, 'D': -7, 'D#': -6, 'E': -5, 'F': -4, 'F#': -3, 'G': -2, 'G#': -1, 'A': 0, 'A#': 1, 'B': 2}
    nm, o = note[:-1], int(note[-1]); return 440 * 2 ** ((names[nm] + (o - 4) * 12) / 12)
def melody(notes, at, beat, a=0.2, octave_up=False):
    tm = at
    for nt, b in notes:
        if nt != '-': add(piano(hz(nt) * (2 if octave_up else 1), max(1.2, b * beat * 1.5), a), tm, pan=0.15)
        tm += b * beat
    return tm
THEME = [('D4', 1), ('F4', 1), ('A4', 2), ('G4', 1), ('F4', 1), ('E4', 2), ('D4', 1), ('E4', 1), ('F4', 1), ('A4', 1), ('D5', 3), ('-', 1)]
THEME_MAJ = [('D4', 1), ('F#4', 1), ('A4', 2), ('G4', 1), ('F#4', 1), ('E4', 2), ('D4', 1), ('E4', 1), ('F#4', 1), ('A4', 1), ('D5', 4)]

# 1) гачок: низький дрон (тривога)
add(pad(hz('D2'), 7.2, 0.10, 1.0) + pad(hz('A2'), 7.2, 0.06, 1.0), 0)
# 2) спогад: тепла тема (мажор), годинник
melody(THEME_MAJ, 7.2, 0.42, 0.13)
add(pad(hz('D3'), 6.0, 0.05) + pad(hz('F#3'), 6.0, 0.04) + pad(hz('A3'), 6.0, 0.04), 7.0)
for k in range(int((tRoof - 7.2) / 0.5)):
    tick = np.sin(2 * np.pi * 2400 * tt(0.02)) * np.exp(-tt(0.02) * 300); add(tick, 7.2 + k * 0.5, 0.05)
# 3) буря: тривожний дрон + пульс, що прискорюється на падінні температури
add(pad(hz('D2'), S(16) - 0.3 - (tRoof + 0.5), 0.09, 2) + pad(hz('D#2'), S(16) - 0.3 - (tRoof + 0.5), 0.035, 3), tRoof + 0.5)
def pulse(a0, a1, per0, per1, f=hz('D2'), g=0.12):
    tm = a0
    while tm < a1:
        u = (tm - a0) / (a1 - a0); per = per0 + (per1 - per0) * u
        x = tt(0.25); add(np.sin(2 * np.pi * f * x) * np.exp(-x * 14) * (1 - np.exp(-x * 300)), tm, g)
        tm += per
pulse(S(9) - 0.2, S(12), 0.9, 0.6); pulse(S(12), S(13) + 2, 0.5, 0.3, g=0.15)
# 4) мідпойнт (відкриття): тема в мінорі, світлі арпеджіо над макро-сніжинками
melody(THEME, S(15) - 0.2, 0.36, 0.14)
for k, nt in enumerate(['D5', 'A5', 'F5', 'A5', 'E5', 'A5', 'D5', 'A5'] * 3):
    add(piano(hz(nt), 1.0, 0.05), S(16) - 0.2 + k * 0.27, pan=-0.3 if k % 2 else 0.3)
add(pad(hz('D3'), 14, 0.05) + pad(hz('A3'), 14, 0.04), S(15) - 0.5)
# 5) рішення й копання: ритм
pulse(S(18) + 0.6, S(19) + 2, 0.42, 0.36, f=hz('A2'), g=0.11)
# 6) перша ніч: колискова (Подих), тихо
melody([('A4', 2), ('F4', 2), ('D4', 3), ('-', 1), ('E4', 2), ('F4', 2), ('D4', 4)], S(21) + 0.3, 0.45, 0.09)
# 7) зникнення пса: тривога
add(pad(hz('D2'), 14, 0.08, 1) + pad(hz('G#2'), 14, 0.05, 2), S(22) + 1.5)
# 8) найнижча точка: майже тиша, серцебиття сповільнюється
tm = S(24) - 0.5; per = 0.85
while tm < S(25) - 0.3:
    for off, g in ((0, 0.5), (0.18, 0.3)):
        x = tt(0.2); add(np.sin(2 * np.pi * 52 * x) * np.exp(-x * 22), tm + off, g * 0.5)
    tm += per; per *= 1.07
# 9) надія: зростаючий пульс і тема
pulse(tBark + 0.3, S(28) + 0.8, 0.6, 0.32, f=hz('D2'), g=0.1)
add(pad(hz('A2'), S(28) + 1 - tBark, 0.06, 2) + pad(hz('D3'), S(28) + 1 - tBark, 0.04, 2), tBark)
# 10) біт-тиша перед чирканням, потім кульмінація: мажорна тема, повний акорд
melody(THEME_MAJ, FIRE0 + 0.2, 0.40, 0.17)
melody(THEME_MAJ, FIRE0 + 0.2, 0.40, 0.08, octave_up=True)
for f in ('D2', 'A2', 'D3', 'F#3', 'A3'): add(pad(hz(f), 16, 0.06, 1.2), FIRE0)
# 11) розв'язка й фінальний акорд
melody([('A4', 2), ('F#4', 1), ('E4', 1), ('D4', 4)], S(31) - 0.2, 0.45, 0.12)
for f in ('D3', 'F#3', 'A3', 'D4'): add(pad(hz(f), D - S(32) + 0.6, 0.05, 1.5), S(32) - 0.3)
add(piano(hz('D5'), 4.0, 0.12), S(32) + 0.9)

# ---------- ефекти ----------
def burst(d, lo, hi, dec, a=1.0, att=0.003):
    x = tt(d); return bp(rng.standard_normal(len(x)), lo, hi) * np.exp(-x * dec) * np.minimum(1, x / att) * a
def creak(d, f0, f1, a=0.3):
    x = tt(d); f = np.linspace(f0, f1, len(x)); ph = 2 * np.pi * np.cumsum(f) / SR
    return ss.sawtooth(ph) * np.exp(-x * 1.5) * a * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * x))
# дах: скрегіт металу + рвучкий порив
add(lpf(creak(1.4, 180, 70, 0.25), 1500), tRoof - 0.3); add(burst(2.0, 200, 2500, 1.6, 0.9), tRoof)
add(burst(0.5, 60, 300, 6, 0.8), tRoof + 0.05)
# іскри генератора, вибух (виступає над голосом), гег-падіння
for k in range(8): add(burst(0.06, 2000, 7000, 60, 0.25), tBoom - 1.4 + k * 0.17 + rng.random() * 0.05)
x = tt(2.5); boom = lpf(rng.standard_normal(len(x)), 180) * np.exp(-x * 2.2) * 3.2 + np.sin(2 * np.pi * 45 * x) * np.exp(-x * 3) * 0.9
add(boom, tBoom, 1.0); add(burst(1.2, 800, 6000, 4, 0.5), tBoom)
add(burst(0.15, 80, 600, 25, 0.9), tBoom + 0.32)  # падіння на підлогу
# табло крутить цифри, рація
for k in range(9): add(np.sin(2 * np.pi * 1800 * tt(0.03)) * np.exp(-tt(0.03) * 120), wt(6, 'мінус') - 0.8 + k * 0.12, 0.05)
for k in range(3): add(np.sin(2 * np.pi * 950 * tt(0.12)), wt(7, 'злетить') + k * 0.18, 0.04)
# пес скавчить і шкребе
x = tt(0.7); whine = np.sin(2 * np.pi * np.cumsum(np.linspace(900, 1300, len(x))) / SR) * np.sin(np.pi * x / 0.7) * 0.07
add(whine, wt(13, 'скавчить') - 0.05, pan=0.3)
for k in range(14): add(burst(0.08, 1500, 6000, 40, 0.35), wt(13, 'шкребе') + k * 0.16, pan=0.3)
# кроки по снігу та копання
for k in range(10): add(burst(0.12, 300, 3000, 30, 0.4), S(18) + 0.9 + k * 0.33, pan=0.2 * ((-1) ** k))
for k in range(16): add(burst(0.18, 400, 4000, 18, 0.45), S(18) + 3.5 + k * 0.28)
# віддушина
add(burst(0.25, 300, 2500, 12, 0.3), wt(20, 'дірка') - 0.1)
# пес вискакує
for k in range(6): add(burst(0.1, 300, 3000, 30, 0.35), wt(22, 'вискакує') + k * 0.2)
# гавкіт (далеко) і двигун
def bark(a):
    x = tt(0.22); f = 420 * (1 - 0.3 * x / 0.22)
    s = ss.sawtooth(2 * np.pi * np.cumsum(f * np.ones(len(x))) / SR, 0.3) * np.exp(-x * 9) * (1 - np.exp(-x * 200))
    return bp(s, 300, 2500) * a
for k, off in enumerate((-0.35, 0.0, 0.25)): add(bark(0.22), tBark + off, 1, pan=0.6)
eng_env = env([(0, 0), (tEngine - 0.4, 0), (tEngine, 0.25), (S(26) + 3, 0.5), (S(27), 0.3), (S(29), 0.35), (S(30) + 1, 0.8), (S(31), 0.5), (S(32), 0.25), (D, 0.1)])
eng = ss.sawtooth(2 * np.pi * (58 + 6 * np.sin(2 * np.pi * 0.3 * t)) * t) * 0.5 + bp(n, 80, 400) * 0.6
eng = lpf(eng, 700) * eng_env * 0.16
L += eng * 0.9; R += eng * 1.1
# рвуться сторінки
for k in range(7): add(burst(0.3, 1500, 7000, 9, 0.35), S(28) + 0.2 + k * 0.4)
# чирк сірника (після біт-тиші) і спалах
add(burst(0.12, 1500, 8000, 25, 0.9), tStrike - 0.05); add(burst(0.5, 300, 3000, 5, 0.6, 0.02), tStrike + 0.05)
# вогонь: тріск + гул
fire_env = env([(0, 0), (tStrike, 0), (tStrike + 0.3, 0.2), (FIRE0, 0.3), (FIRE0 + 1.2, 1.0), (S(30), 0.9), (S(31), 0.4), (S(32), 0.2), (D, 0.1)])
roar = lpf(n, 300) * 0.5 * fire_env
L += roar * 0.25; R += roar * 0.25
for k in range(int((D - tStrike) * 14)):
    tm = tStrike + rng.random() * (D - tStrike); g = np.interp(tm, t[::480], fire_env[::480])
    add(burst(0.03, 2000, 9000, 120, 0.5 * g), tm, pan=rng.uniform(-0.5, 0.5))
# пес біжить і радіє, гег-падіння в сніг
for k in range(10): add(burst(0.08, 300, 2500, 30, 0.3), S(30) + 0.1 + k * 0.22, pan=0.4)
add(burst(0.3, 100, 1500, 10, 0.8), S(30) + 2.0)
for off in (0.4, 0.75): add(bark(0.18), S(30) + 2.4 + off, 1, pan=0.2)

# ---------- біт-тиша: усе, крім вітру, стихає перед чирканням ----------
duck = env([(0, 1), (tStrike - 1.6, 1), (tStrike - 1.1, 0.12), (tStrike - 0.02, 0.12), (tStrike, 1), (D, 1)])
L *= duck; R *= duck

out = np.stack([L, R], 1)
out /= max(1e-9, np.abs(out).max()) / 0.7
with wave.open(f'{ROOT}/audio/fx_music.wav', 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
print('ok', D, 'strike', round(tStrike, 2), 'boom', round(tBoom, 2))
