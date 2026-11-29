#!/usr/bin/env python3
"""Music + SFX for «Совість у шафі» (65.5 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 65.5; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(47)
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
def click(g=1.0): return S(hp(noise(0.012), 0.55) * env(int(0.012 * SR), 0.001, 0.008) * 1.2, tom(900, 0.03) * 0.3) * g
# ---------- music: lo-fi Rhodes groove (F major, 90 bpm) → grey Monday → synth arpeggio (explanation) → bright finale ----------
CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]  # Fmaj7 Em7 Dm7 Cmaj7
def groove(t0, t1, bpm, gain=1.0, drums=True, inst='rh', bar0=0):
    beat = 60 / bpm; t = t0; b = bar0 * 4
    while t < t1:
        ch = CH[(b // 4) % 4]; k = b % 4
        if k == 0:
            place(music, S(*[epiano(note(m), beat * 3.6) for m in ch]) / 4 * (1.0 if inst == 'rh' else 0.8), t, 0.7 * gain)
            place(music, tone(note(ch[0] - 12), beat * 1.8, 0.01, 0.3) * 0.9, t, 0.8 * gain)
        if k == 2: place(music, tone(note(ch[0] - 12 + 7), beat * 0.9, 0.01, 0.2) * 0.7, t, 0.7 * gain)
        if drums:
            if k in (0, 2): place(music, tom(55, 0.3) * 0.9, t, 0.55 * gain)
            if k in (1, 3): place(music, S(hp(noise(0.12), 0.35) * env(int(0.12 * SR), 0.002, 0.1)), t, 0.35 * gain)
            place(music, shaker(0.06), t + beat / 2, 0.18 * gain)
        if inst == 'bell' and k in (0, 2): place(music, bell(note(ch[-1] + 12), 0.9), t + beat * 0.5, 0.18 * gain)
        t += beat; b += 1
groove(0.0, F(689), 90, 1.0)
music += lp(rs.standard_normal(N) * (rs.random(N) < 0.0009), 0.5) * 5 * (T < F(689))                      # vinyl crackle
groove(F(690), F(994), 72, 0.65, drums=False, inst='bell')                                                     # grey Monday
music += pad([note(53), note(57), note(60)], DUR, 0.4, 0.4) * ramp(F(995), F(1000), 0, 0.3) * (T < F(1066))      # the question hangs
for i, m in enumerate([72, 71, 69, 67]): place(music, pluck(note(m), 0.4), F(1000) + i * 0.38, 0.4)
def arp(t0, t1, bpm, gain):  # synth arpeggio for the studio
    step = 60 / bpm / 4; t = t0; i = 0
    while t < t1:
        ch = CH[(i // 16) % 4]; m = ch[[0, 1, 2, 3, 2, 1, 3, 2][i % 8]] + 12
        n = int(step * 1.6 * SR); tt = np.arange(n) / SR; saw = 2 * ((tt * note(m)) % 1) - 1
        place(music, lp(saw, 0.18) * np.exp(-tt * 9) * env(n, 0.002, 0.03), t, 0.32 * gain)
        if i % 4 == 0: place(music, tom(50, 0.35), t, 0.6 * gain)
        if i % 8 == 4: place(music, hp(noise(0.15), 0.4) * env(int(0.15 * SR), 0.002, 0.12), t, 0.3 * gain)
        t += step; i += 1
arp(F(1066), F(1540), 100, 1.0)
music += pad([note(41), note(48), note(57)], DUR, 0.6, 0.5) * ramp(F(1066), F(1080), 0, 0.3) * (T < F(1540))
groove(F(1697), DUR - 0.8, 104, 1.1)                                                                          # Wednesday: let's go
music += pad([note(65), note(69), note(72), note(76)], DUR, 0.3, 1.2) * ramp(F(1925), F(1935), 0, 0.5)
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.2                                                                             # room tone
for f0, f1, s in ((14, 44, 1),):  # wardrobe doors creak open, the inner bulb clicks
    place(sfx, S(sweep(380, 250, 1.0), sweep(760, 500, 1.0) * 0.3) * 0.6, F(f0), 0.22); place(sfx, click(1.2), F(30), 0.8)
place(sfx, lp(noise(0.9), 0.08) * env(int(0.9 * SR), 0.15, 0.6), F(103), 0.5)                                  # she exhales a puff
for f in (160, 1010, 1040): place(sfx, lp(noise(0.7), 0.06) * env(int(0.7 * SR), 0.1, 0.5), F(f), 0.35)
for f in range(486, 567, 9): place(sfx, band(noise(0.18), 0.2, 0.6) * env(int(0.18 * SR), 0.005, 0.12), F(f), 0.45)   # scratching marks
place(sfx, S(*[tone(note(84 + d), 0.5, 0.005, 0.3) for d in (0, 7, 12)]) / 3, F(596), 0.3)                    # «47» ding
place(sfx, whoosh(0.35), F(337) - 0.15, 0.2); place(sfx, whoosh(0.35), F(486) - 0.15, 0.2)
for k in range(10): place(sfx, S(tone(1320, 0.08), tone(1760, 0.08) * 0.6), F(690) + k * 0.26, 0.28)         # alarm 06:00
for f in [740] + [f for f in range(690, 852, 14)]: place(sfx, lp(noise(0.08), 0.15) * 0.6, F(f), 0.15)          # phone buzzing on wood
from timeline_cues import SNOOZE, STUB, RIP
for f in SNOOZE: place(sfx, S(tom(90, 0.2), lp(noise(0.05), 0.3) * 0.6), F(f), 0.6); place(sfx, tone(880, 0.06), F(f) + 0.05, 0.12)
rainN = band(noise(DUR), 0.08, 0.6); sfx += rainN * (((T > F(845)) & (T < F(994))) * 0.18 + ((T > F(690)) & (T < F(845))) * 0.05)
place(sfx, band(noise(1.4), 0.3, 0.8) * env(int(1.4 * SR), 0.05, 0.3) * (1 + np.sin(np.arange(int(1.4 * SR)) / SR * 2 * np.pi * 9)), F(940), 0.12)  # marker squeak
sfx += band(noise(DUR), 0.05, 0.4) * ramp(F(1050), F(1066), 0, 0.4) * (T < F(1080))                             # smoke whoosh into the studio
hum = np.sin(2 * np.pi * 100 * T) * 0.5 + np.sin(2 * np.pi * 200 * T) * 0.25; sfx += hum * ((T > F(1084)) & (T < F(1158))) * 0.06   # neon hum
for f in (1078, 1081, 1084): place(sfx, hp(noise(0.05), 0.4) * env(int(0.05 * SR), 0.002, 0.04), F(f), 0.4)   # neon flicker
for f in (1193, 1221): place(sfx, S(sweep(300, 900, 0.15)), F(f), 0.35)                                       # pop-in
for f in (1244, 1264, 1284): place(sfx, S(tone(1600, 0.04), hp(noise(0.05), 0.3) * 0.3), F(f), 0.2)          # TV channel blips
place(sfx, S(tone(2400, 0.2, 0.002, 0.18), tone(3200, 0.15) * 0.5), F(1335), 0.15)                            # fork on the plate
for k in range(3): place(sfx, tone(330, 0.12), F(1395) + k * 0.25, 0.25)                                      # «0 %» error beeps
place(sfx, S(sweep(120, 60, 1.7)) * 0.6 + band(noise(1.7), 0.02, 0.1) * 0.6, F(1470), 0.35)                   # the gate slides a week
for k in range(7): place(sfx, bell(note(79 + [0, 2, 4, 5, 7, 9, 11][k]), 0.4), F(1470) + k * 0.24, 0.12)
place(sfx, S(*[tone(note(72 + d), 0.6, 0.005, 0.4) for d in (0, 4, 7)]) / 3, F(1492), 0.35)                   # «+7 днів»
place(sfx, band(noise(0.6), 0.3, 0.7) * env(int(0.6 * SR), 0.01, 0.5), F(STUB), 0.35)                        # cigarette stubbed out (sizzle)
place(sfx, S(tom(180, 0.15), hp(noise(0.04), 0.5)), F(1697), 0.7); place(sfx, tom(120, 0.3), F(1699), 0.5)   # rimshot after «з понеділка»
place(sfx, band(noise(0.35), 0.2, 0.7) * env(int(0.35 * SR), 0.002, 0.25), F(RIP), 0.7)                      # tags ripped
place(sfx, S(sweep(200, 600, 0.25)) * 0.5, F(RIP) + 0.1, 0.25)
for k in range(10): place(sfx, S(tom(140, 0.12), lp(noise(0.05), 0.2)), F(1860) + k * 0.2, 0.35)            # running steps
place(sfx, S(sweep(260, 180, 0.5)) * 0.4, F(1915), 0.2); place(sfx, S(tom(70, 0.4), lp(noise(0.2), 0.1)), F(1928), 0.6)  # door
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
