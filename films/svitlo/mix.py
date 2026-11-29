#!/usr/bin/env python3
"""Music + SFX for «Три спалахи» (62 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 62.0; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(41)
T = np.arange(N) / SR
f2s = lambda f: f / FPS
def at(sec): return int(sec * SR)
def place(buf, snd, sec, gain=1.0):
    i = at(sec)
    if i < 0: snd = snd[-i:]; i = 0
    j = min(N, i + len(snd))
    if i < N: buf[i:j] += snd[:j - i] * gain
def env(n, a=0.005, r=0.1):
    e = np.ones(n); na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def lp(x, k): return lfilter([k], [1, k - 1], x)
def hp(x, k): return x - lp(x, k)
def noise(sec): return rs.standard_normal(int(sec * SR))
def tone(f, sec, a=0.003, r=0.03):
    n = int(sec * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * env(n, a, r)
def sweep(f0, f1, sec):
    n = int(sec * SR); f = np.linspace(f0, f1, n); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.01, 0.05)
def whoosh(sec=0.45, rev=False):
    n = int(sec * SR); k = np.linspace(0.02, 0.25, n) ** 1.2; x = noise(sec); y = np.zeros(n); acc = 0.0
    for i in range(n): acc += k[i] * (x[i] - acc); y[i] = acc
    y = y * np.sin(np.linspace(0, np.pi, n)) ** 2 * 3
    return y[::-1] if rev else y
def pluck(freq, sec=0.5):
    n = int(sec * SR); p = max(2, int(SR / freq)); buf = rs.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n): out[i] = buf[i % p]; buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out * env(n, 0.002, 0.15)
def tom(f=110, sec=0.35):
    n = int(sec * SR); t = np.arange(n) / SR; fr = f * (1 + 0.6 * np.exp(-t * 30))
    return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 9) + lp(noise(sec), 0.2) * np.exp(-t * 40) * 0.3)
def shaker(sec=0.08): return hp(noise(sec), 0.3) * env(int(sec * SR), 0.01, 0.06)
def pad(freqs, sec, a=0.5, r=0.8):
    n = int(sec * SR); tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.3) for f in freqs)
    return x / len(freqs) * env(n, a, r)
note = lambda m: 440 * 2 ** ((m - 69) / 12)
F = lambda fr: fr / FPS
def S(*xs):
    n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)
music = np.zeros(N); sfx = np.zeros(N)
def ramp(sec0, sec1, a0, a1):
    e = np.zeros(N); i0, i1 = at(sec0), min(N, at(sec1)); e[i0:i1] = np.linspace(a0, a1, i1 - i0); return e
def band(x, lo, hi): return lp(hp(x, lo), hi)
def bell(f, sec=1.2): n = int(sec * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 6) + 0.25 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 12)) * np.exp(-t * 3) * env(n, 0.002, 0.05)
def epiano(f, sec=0.7): n = int(sec * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t + 0.8 * np.sin(2 * np.pi * f * t) * np.exp(-t * 5))) * np.exp(-t * 3.2) * env(n, 0.004, 0.08)
# ---------- the waltz (D major, 3/4): bass on 1, chord plucks on 2 and 3, music-box melody ----------
PROG = [(50, [62, 66, 69]), (55, [62, 67, 71]), (57, [61, 64, 69]), (50, [62, 66, 69]), (47, [62, 66, 71]), (55, [62, 67, 71]), (57, [61, 64, 67]), (50, [62, 66, 69])]
MEL = [[78, 81, 78], [79, 83, 79], [76, 81, 79], [78, 74, 74], [78, 83, 81], [79, 76, 79], [81, 79, 76], [74, 74, 74]]
def waltz(t0, t1, beat, gain=1.0, melody=True, inst='box', bar0=0):
    t = t0; b = bar0 * 3
    while t < t1:
        bar, k = (b // 3) % 8, b % 3; bass, ch = PROG[bar]
        if k == 0: place(music, S(tom(note(bass - 12), 0.5) * 0.9, pluck(note(bass), 0.6) * 0.6), t, 0.55 * gain)
        else: [place(music, pluck(note(m), 0.35), t, 0.16 * gain) for m in ch]
        if melody:
            m = MEL[bar][k]; snd = bell(note(m) * 1.003, 1.0) if inst == 'box' else epiano(note(m - 12), 0.9)
            place(music, snd, t, (0.32 if inst == 'box' else 0.5) * gain)
        t += beat; b += 1
waltz(0.62, 16.2, 0.44, 0.9)                         # the ritual
waltz(16.25, 23.3, 0.5, 1.0, inst='ep')                 # 1979: slower, electric piano
music += lp(rs.standard_normal(N) * (rs.random(N) < 0.0008), 0.5) * 6 * ramp(16.2, 16.4, 0, 1) * (T < 23.3)  # vinyl crackle
for i, f in enumerate((22.17, 22.37, 22.6)): place(music, sum(bell(note(m), 1.6) for m in ((86, 90, 93)[i],)), f, 0.5)  # «Я · ТЕБЕ · КОХАЮ» chimes
# the quarrel: dissonant stab, a low minor drone, the stamp
place(music, S(*[pluck(note(m), 1.2) for m in (50, 51, 56, 62, 63)]), 23.73, 0.7)
music += pad([note(47), note(50), note(54)], DUR, 0.3, 0.5) * ramp(23.8, 24.4, 0, 0.35) * (T < 26.9)
# moving apart: a lonely B-minor tune
for i, m in enumerate([71, 69, 66, 64, 66, 62, 64, 59]): place(music, epiano(note(m), 1.1), 26.95 + i * 0.36, 0.45)
waltz(29.8, 33.0, 0.44, 0.55, melody=True, bar0=4)         # the ritual again, softer
# the dark window: a hollow pad, slow plucked pulse; tremolo when she panics; silence when the light goes out
music += pad([note(38), note(45), note(53)], DUR, 0.8, 0.6) * (ramp(33.0, 34.0, 0, 0.45) * (T < 42.0) + ramp(42.0, 42.1, 0.45, 0) * (T < 42.1))
t = 33.0
while t < 38.5: place(music, pluck(note(45), 0.5), t, 0.3); t += 0.9
trem = sum(np.sin(2 * np.pi * note(m) * T) for m in (69, 70, 76)) / 3 * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 9 * T)))
music += lp(trem, 0.3) * (ramp(38.5, 41.9, 0.05, 0.45) * (T < 42.0)) * 0.8
# the run: a comic galop (2/4, staccato bass + pizzicato tune), rising
GAL = [74, 78, 81, 78, 76, 79, 83, 79, 78, 81, 86, 81, 85, 81, 79, 76]
t, k = 42.75, 0
while t < 49.0:
    shift = 0 if t < 45.5 else 2
    place(music, S(tom(note(38 + shift), 0.18), pluck(note(50 + shift), 0.2) * 0.5), t, 0.6)
    place(music, pluck(note(62 + shift), 0.15), t + 0.1875, 0.25); place(music, pluck(note(66 + shift), 0.15), t + 0.1875, 0.2)
    place(music, pluck(note(GAL[k % 16] + shift), 0.25), t, 0.45); place(music, pluck(note(GAL[(k + 1) % 16] + shift), 0.25), t + 0.1875, 0.4)
    t += 0.375; k += 2
# he wakes: a pizzicato «ta-dam», then soft plucks, a comic rim-shot after «Тарілку принесла?»
place(music, S(pluck(note(62), 0.4), pluck(note(66), 0.4), pluck(note(69), 0.4), pluck(note(74), 0.4)), 52.07, 0.6)
for i, m in enumerate([74, 76, 78, 79, 81]): place(music, pluck(note(m), 0.4), 53.25 + i * 0.36, 0.25)
place(music, S(tom(196, 0.15), hp(noise(0.12), 0.4) * env(int(0.12 * SR), 0.001, 0.1)), 56.0, 0.5); place(music, S(hp(noise(0.25), 0.3) * env(int(0.25 * SR), 0.001, 0.22), tom(150, 0.3)), 56.22, 0.6)
# the end: the full waltz with a pad, a long final chord
waltz(56.4, 60.4, 0.44, 1.1)
music += pad([note(62), note(66), note(69), note(74)], DUR, 0.8, 1.6) * ramp(56.3, 57.5, 0, 0.4) * (T < 62)
place(music, S(*[bell(note(m), 2.5) for m in (74, 78, 81, 86)]), 60.45, 0.35)

# ================= SFX =================
sfx += lp(noise(DUR), 0.01) * 0.22                                    # room tone, never dead silence
def click(g=1.0): return S(hp(noise(0.012), 0.55) * env(int(0.012 * SR), 0.001, 0.008) * 1.2, tom(900, 0.03) * 0.3) * g
for f in (66, 78, 90): place(sfx, click(), F(f), 0.8); place(sfx, click(), F(f + 6), 0.7)          # Petro's switch
place(sfx, S(bell(note(57), 2.0), bell(note(45), 2.0) * 0.6), 0.6, 0.35)                      # the wall clock strikes nine (once)
for k in range(6): place(sfx, hp(noise(0.01), 0.5), 0.1 + k * 0.5, 0.15)                     # pendulum ticks
# night yard: distant city hum, crickets in summer, wind in winter, leaves in autumn
city = lp(noise(DUR), 0.004) * 1.5
sfx += city * ((T > 5.0) & (T < 16.2) | (T > 32.9) & (T < 49.0) | (T > 56.1)) * 0.4
crick = np.sin(2 * np.pi * 4300 * T) * (np.sin(2 * np.pi * 28 * T) > 0.6) * (np.sin(2 * np.pi * 0.9 * T) > 0)
sfx += crick * (((T > 5.0) & (T < 6.17)) | ((T > 10.1) & (T < 12.4)) | ((T > 16.2) & (T < 23.3)) | ((T > 40.2) & (T < 49.0)) | (T > 56.2)) * 0.035
sfx += band(noise(DUR), 0.01, 0.06) * ramp(6.1, 6.4, 0, 1) * (T < 8.3) * 0.9                     # winter wind
for k in range(14): place(sfx, hp(noise(0.12), 0.3) * env(int(0.12 * SR), 0.03, 0.08), 8.35 + k * 0.13, 0.12)  # leaves
# grannies murmur
mur = band(noise(2.2), 0.03, 0.1) * (0.3 + 0.7 * np.abs(np.sin(np.arange(int(2.2 * SR)) / SR * 7))); place(sfx, mur * env(len(mur), 0.2, 0.3), 10.2, 0.5)
# 1979 torch clicks on the three flashes
for f in (665, 671, 678): place(sfx, click(0.8), F(f), 0.7)
# the plate shatters; the stamp thuds
porcelain = S(sum(tone(f, 0.5, 0.001, 0.4) * np.exp(-np.arange(int(0.5 * SR)) / SR * 10) for f in (2600, 3300, 4100, 5300)) / 2, hp(noise(0.35), 0.45) * env(int(0.35 * SR), 0.001, 0.3) * 1.2)
place(sfx, porcelain, F(712), 1.0)
for k in range(18): place(sfx, hp(noise(0.012), 0.55), F(712) + 0.06 + k * 0.035 * (1 + k * 0.08), 0.25)
place(sfx, S(tom(70, 0.4) * 1.4, lp(noise(0.1), 0.2) * env(int(0.1 * SR), 0.001, 0.08)), F(784), 0.9)
# footsteps apart (daytime)
for k in range(8): place(sfx, lp(noise(0.06), 0.2) * env(int(0.06 * SR), 0.002, 0.05) * 2, 27.0 + k * 0.38, 0.35)
place(sfx, hp(noise(0.6), 0.2) * env(int(0.6 * SR), 0.05, 0.3), 29.4, 0.15)                     # entrance doors
# Galya's switch: the ritual, then the frantic clicks, then the light goes out
for f in (948, 960, 972): place(sfx, click(), F(f), 0.7); place(sfx, click(), F(f + 6), 0.6)
for f in (1080, 1113): place(sfx, S(tone(2093, 0.06), tone(2093, 0.06)), F(f) + 0.05, 0.12)   # digital clock beep
for f in (1160, 1166, 1172, 1182, 1188, 1194, 1206, 1212, 1218, 1233, 1239, 1245): place(sfx, click(), F(f), 0.8); place(sfx, click(), F(f + 3), 0.7)
place(sfx, click(1.2), F(1262), 0.9)
# the run: slippers slapping, panting, the pot lid rattling
t = F(1282)
while t < F(1386): place(sfx, S(lp(noise(0.05), 0.3) * env(int(0.05 * SR), 0.001, 0.04) * 2, hp(noise(0.02), 0.5) * 0.5), t, 0.45); t += 4 / 30 * 2
for k in range(12): place(sfx, band(noise(0.25), 0.05, 0.25) * env(int(0.25 * SR), 0.05, 0.15), F(1282) + k * 0.5, 0.22)
for k in range(30): place(sfx, hp(noise(0.008), 0.6), F(1282) + k * 0.22, 0.12)
# the key: jingle, then a full turn of the lock
for k in range(6): place(sfx, tone(3200 + k * 310, 0.08, 0.001, 0.07), F(1395) + k * 0.05, 0.08)
for k in range(8): place(sfx, hp(noise(0.015), 0.4) * env(int(0.015 * SR), 0.001, 0.01), F(1415) + k * 0.15, 0.45)
place(sfx, S(tom(220, 0.12), hp(noise(0.05), 0.3) * 0.5), F(1452), 0.6)
# TV static + snoring in the dark room
stat = hp(noise(DUR), 0.35) * 0.5; sfx += stat * (((T > F(1472)) & (T < F(1562))) * 0.25 + ((T > F(1562)) & (T < F(1596))) * 0.06)
for k in range(3):
    n = int(1.3 * SR); sn = band(noise(1.3), 0.01, 0.05) * np.sin(np.linspace(0, np.pi, n)) ** 2 * (1 + 0.6 * np.sin(np.arange(n) / SR * 2 * np.pi * 28)) * 3
    place(sfx, sn, F(1475) + k * 0.9, 0.6)
place(sfx, click(1.4), F(1562), 1.0)                                                       # she switches the light on
place(sfx, S(sweep(240, 170, 0.8), sweep(480, 340, 0.8) * 0.3), F(1596) - 0.1, 0.12)        # the room door creaks
for k in range(4): place(sfx, band(noise(0.3), 0.05, 0.25) * env(int(0.3 * SR), 0.05, 0.2), F(1600) + k * 0.4, 0.15)  # still out of breath
# transitions
for fr, rev in ((486, False), (1282, True), (807, False), (1754, False)): place(sfx, whoosh(0.4, rev), F(fr) - 0.2, 0.25)
place(sfx, sum(tone(note(84 + d), 0.8, 0.01, 0.6) for d in (0, 4, 7)) / 3, F(700), 0.15)

def write(name, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
write('audio/music.wav', music / (np.abs(music).max() + 1e-9) * 0.8)
write('audio/sfx.wav', sfx / (np.abs(sfx).max() + 1e-9) * 0.9)
fc = ('[0:a]aresample=48000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=4dB[v];'
      '[1:a]volume=0.22[m];[2:a]volume=0.5[s];'
      f'[v][m][s]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur={DUR},'
      'loudnorm=I=-14:TP=-1.5:LRA=7,volume=0.6dB[out]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/voice.wav', '-i', 'audio/music.wav', '-i', 'audio/sfx.wav',
                '-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', '-t', str(DUR), 'audio/mix_tmp.wav'], check=True)
os.replace('audio/mix_tmp.wav', 'audio/mix.wav')
print('ok')
