#!/usr/bin/env python3
"""Music + SFX for «Пірат без моря» (64.8 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 64.8; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(13)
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

from timeline_cues import CUE
C = lambda k: F(CUE[k])
# ---------- music: a sea shanty in D minor on a synthetic accordion + low drum (6/8); hush at the hinge; the shanty returns major with the sea ----------
def accordion(m, sec, gain=1.0):
    n = int(sec * SR); tt = np.arange(n) / SR; f = note(m) * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * tt))
    ph = np.cumsum(f) / SR; x = (2 * (ph % 1) - 1) + 0.6 * (2 * ((ph * 1.003) % 1) - 1)
    return lp(x, 0.12) * env(n, 0.03, 0.08) * gain
MINOR = [[50, 53, 57], [48, 52, 55], [46, 50, 53], [45, 49, 52]]          # Dm C Bb A
MAJOR = [[50, 54, 57], [55, 59, 62], [57, 61, 64], [50, 54, 57]]          # D G A D
MEL_M = [74, 74, 72, 70, 69, 70, 72, 74, 77, 76, 74, 72, 70, 69, 70, 69]
MEL_J = [74, 78, 81, 79, 78, 76, 74, 76, 78, 79, 81, 83, 81, 79, 78, 74]
def shanty(t0, t1, bpm, chords, mel, gain=1.0, melody=True):
    beat = 60 / bpm; t = t0; b = 0
    while t < t1:
        ch = chords[(b // 6) % len(chords)]; k = b % 3
        if k == 0: place(music, accordion(ch[0] - 12, beat * 0.9, 0.9), t, 0.5 * gain); place(music, tom(70, 0.3), t, 0.35 * gain * (b % 6 == 0))
        else: place(music, S(*[accordion(m, beat * 0.55, 0.5) for m in ch]) / 3, t, 0.4 * gain)
        if melody and b % 2 == 0: place(music, accordion(mel[(b // 2) % len(mel)], beat * 1.8, 0.8), t, 0.3 * gain)
        t += beat; b += 1
shanty(0.1, F(579), 200, MINOR, MEL_M, 0.7)                                              # the deck, the chart, the crew laughs
shanty(F(579), F(800), 220, MINOR, MEL_M, 0.6, melody=False)                             # hauling: the rhythm only, heavier
music += pad([note(45), note(50), note(53)], DUR, 0.8, 0.8) * ramp(F(800), F(830), 0, 0.2) * (T < F(1016))   # storm, alone: a dark drone
for i in range(5): place(music, pluck(note(81 - i * 2), 0.4), F(1016) + i * 0.35, 0.12)  # «то куди ж?» — music-box question
music += pad([note(57), note(60), note(64)], DUR, 0.5, 0.4) * ramp(F(1078), F(1100), 0, 0.16) * (T < F(1356))   # the mechanism: hush
plucks_t = F(1356)
while plucks_t < F(1660): place(music, pluck(note([62, 65, 69, 65, 64, 67, 69, 67][int((plucks_t - F(1356)) / 0.227) % 8]), 0.4), plucks_t, 0.25); plucks_t += 0.227   # the theft: sly pizzicato
shanty(F(1660), DUR, 190, MAJOR, MEL_J, 0.75)                                            # the sea comes back: the shanty in major
place(music, S(*[bell(note(74 + d), 2.4) for d in (0, 4, 7, 12)]) / 4, C('LOOT'), 0.45)
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.08
def pop(sec, g=0.25): place(sfx, S(sweep(400, 1100, 0.12)), sec, g)
def creak(sec, g=0.25): place(sfx, S(sweep(180, 120, 0.5) * 0.6, band(noise(0.5), 0.05, 0.2) * 0.3) * env(int(0.5 * SR), 0.05, 0.2), sec, g)
def squawk(sec, g=0.3):
    for k in range(2): place(sfx, S(sweep(1800, 900, 0.12) * 0.7, band(noise(0.12), 0.3, 0.7) * 0.3), sec + k * 0.16, g)
wind = band(noise(DUR), 0.003, 0.03) * (1 + 0.5 * np.sin(2 * np.pi * 0.13 * T))
desert = ((T < F(1016)) | ((T >= F(1356)) & (T < F(1660)))).astype(float)
stormy = ((T >= F(800)) & (T < F(898))).astype(float)
sfx += wind * (0.25 * desert + 1.6 * stormy) + hp(noise(DUR), 0.6) * 0.06 * stormy   # wind; sand hiss in the storm
for t in np.arange(0.4, F(579), 2.3): creak(t, 0.12)                                  # the old wood creaks on deck
squawk(C('WAKE') + 0.3, 0.25); squawk(C('PARROT') + 0.1, 0.3)
place(sfx, S(sweep(300, 800, 0.4)) * 0.2, C('NOSEA') + 0.1, 0.3)                    # «а моря немає» — a dry whistle
for k in range(4): pop(C('FOURTH') + 0.05 + k * 0.0, 0.0)
pop(C('FOURTH') + 0.05, 0.2); pop(C('FORTY') + 0.05, 0.2); pop(C('KM100') + 0.05, 0.25)
place(sfx, band(noise(1.2), 0.05, 0.2) * env(int(1.2 * SR), 0.1, 0.6), C('SHORE'), 0.25)   # the shore runs away (pen scratch)
for k in range(6): place(sfx, S(tom(90, 0.25)), C('LAUGH') + k * 0.35, 0.12)          # belly laughs (low thumps)
for t in np.arange(F(579), F(1016), 1.15): creak(t, 0.2); place(sfx, band(noise(0.35), 0.02, 0.12) * env(int(0.35 * SR), 0.05, 0.2), t + 0.5, 0.25)   # rope creak + hull scraping sand
place(sfx, S(tom(60, 0.6), lp(noise(0.2), 0.2) * 0.6), C('RUST'), 0.25)             # a rusty hull groans
place(sfx, S(sweep(2500, 300, 0.25), hp(noise(0.2), 0.4) * 0.5), C('ROPE'), 0.6)    # SNAP
for k in range(6): place(sfx, S(tom(180, 0.08)) * 0.5, C('FLEE') + k * 0.14, 0.2)     # running feet
squawk(C('NINETYNINE') - 0.2, 0.35)
for k in range(4): place(sfx, band(noise(0.4), 0.05, 0.2) * env(int(0.4 * SR), 0.05, 0.3), C('WATER') + k * 0.25, 0.15)   # water gurgles away
place(sfx, S(sweep(600, 1200, 0.2)) * 0.25, C('STEAL'), 0.3)                         # sly «ting»
place(sfx, S(tom(50, 0.9), lp(noise(0.6), 0.05) * 0.8), C('ACROSS'), 0.7)             # the ship settles across the strait — THUD
for k in range(10): place(sfx, S(tom(120, 0.12), lp(noise(0.1), 0.2) * 0.4), C('BUILD') - 0.5 + k * 0.28, 0.2)   # sandbags
pop(C('KM13') + 0.05, 0.25)
waves = band(noise(DUR), 0.004, 0.04) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.18 * T)) * ramp(F(1660), F(1720), 0, 1.0)
sfx += waves * 1.2
for k in range(4): place(sfx, S(sweep(900, 400, 0.15) * 0.4, lp(noise(0.2), 0.2) * 0.3), C('FISH') + k * 0.3, 0.25)   # fish splashes
squawk(C('LOOT') + 0.4, 0.3)
def write(name, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
write('audio/music.wav', music / (np.abs(music).max() + 1e-9) * 0.8)
write('audio/sfx.wav', sfx / (np.abs(sfx).max() + 1e-9) * 0.9)
fc = ('[0:a]aresample=48000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=4dB[v];'
      '[1:a]volume=0.073[m];  [2:a]volume=0.45[s];'
      f'[v][m][s]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur={DUR},'
      'loudnorm=I=-14:TP=-1.5:LRA=7,volume=0.6dB[out]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/voice.wav', '-i', 'audio/music.wav', '-i', 'audio/sfx.wav',
                '-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', '-t', str(DUR), 'audio/mix_tmp.wav'], check=True)
os.replace('audio/mix_tmp.wav', 'audio/mix.wav')
print('ok')
