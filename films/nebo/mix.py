#!/usr/bin/env python3
"""Music + SFX for «Останній з Неба» (63.5 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 63.5; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(23)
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

# ---------- music ----------
music = np.zeros(N)
beat = 60 / 120
def drums(s0, s1, busy=1.0, g=1.0):
    b = int(np.ceil(s0 / (beat / 2)))
    while b * beat / 2 < s1:
        s = b * beat / 2; k = b % 8
        if k in (0, 3, 4): place(music, tom(98), s, 0.55 * g)
        if k in (6,) or (busy > 1 and k == 7): place(music, tom(147), s, 0.45 * g)
        if busy > 0.5: place(music, shaker(), s, 0.12 * g)
        b += 1
# hook: drums under the first line
drums(0.0, 5.1, busy=1.0, g=0.9)
# sky: bright plucky tune in C major + pad
skyMel = [72, 76, 79, 84, 81, 79, 76, 79, 74, 77, 81, 86, 84, 81, 77, 74]
b = 0
while 5.1 + b * beat / 2 < 13.1:
    s = 5.1 + b * beat / 2
    place(music, pluck(note(skyMel[b % 16]), 0.5), s, 0.3)
    if b % 4 == 0: place(music, pluck(note([48, 53, 55, 48][(b // 4) % 4]), 0.9), s, 0.45)
    b += 1
for k, ch in enumerate([[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]]): place(music, pad([note(m) for m in ch], 2.2), 5.1 + k * 2.0, 0.16)
# floating: music-box arpeggio over a soft pad
for k in range(12): place(music, tone(note([84, 88, 91, 96, 91, 88][k % 6]), 0.35, 0.002, 0.3), 14.6 + k * 0.27, 0.12)
place(music, pad([note(m) for m in [60, 67, 76]], 3.4), 14.5, 0.18)
# jungle: tribal groove + marimba-ish bass line
drums(17.8, 29.6, busy=1.0, g=0.85)
drums(29.6, 33.3, busy=2.0, g=1.15)          # the dance: busier and louder
drums(33.3, 38.0, busy=1.0, g=0.85)
marim = [57, 60, 64, 62, 60, 57, 55, 57]
b = 0
while 17.8 + b * beat < 38.0:
    place(music, pluck(note(marim[b % 8]), 0.35), 17.8 + b * beat, 0.32); b += 1
# the solemn spear: "aah" choir swell
place(music, pad([note(m) for m in [57, 64, 69, 72]], 3.6, 0.8, 1.2), 38.0, 0.32)
# studio: light swing (after the record scratch)
swing = [69, 72, 76, 79, 77, 74, 72, 71]
b = 0
while 43.0 + b * beat < 55.0:
    s = 43.0 + b * beat + (0.08 if b % 2 else 0)
    place(music, pluck(note(swing[b % 8]), 0.3), s, 0.22)
    if b % 2 == 0: place(music, pluck(note([45, 50, 43, 48][(b // 2) % 4]), 0.6), 43.0 + b * beat, 0.35)
    b += 1
# ending: the tribal theme returns, with a final hit on the clapper
drums(55.0, 61.2, busy=1.0, g=0.9)
b = 0
while 55.0 + b * beat / 2 < 61.2:
    place(music, pluck(note(skyMel[b % 16] - 12), 0.4), 55.0 + b * beat / 2, 0.22); b += 1
place(music, tom(73, 1.2), 61.25, 0.9); place(music, pad([note(m) for m in [48, 55, 60, 64]], 2.2, 0.01, 1.4), 61.25, 0.3)
music = lp(music, 0.35)

# ---------- SFX ----------
sfx = np.zeros(N)
def seg_mask(spans, fade=0.15):
    m = np.zeros(N)
    for a, b2 in spans: m[at(a):at(b2)] = 1
    return lp(m, 1 / (fade * SR))
# fire crackle + birds in the jungle; wind in the sky; studio room tone
jung = [(0, 5.1), (17.8, 41.6)]
crack = np.zeros(N)
for s in np.arange(0, DUR, 0.11): place(crack, lp(noise(0.02), 0.5) * rs.uniform(0.2, 1), s + rs.uniform(0, 0.08), 1.0)
sfx += crack * seg_mask(jung) * 0.12 + lp(noise(DUR), 0.01) * seg_mask(jung) * 0.25
for k in range(30):
    s0 = rs.uniform(0, 41.0)
    if not any(a <= s0 < b2 for a, b2 in jung): continue
    n = int(0.09 * SR); t2 = np.arange(n) / SR
    chirp = np.sin(2 * np.pi * np.cumsum(rs.uniform(3000, 4800) + 1600 * np.sin(t2 * 60)) / SR) * env(n, 0.005, 0.04)
    for r in range(rs.integers(2, 4)): place(sfx, chirp, s0 + r * 0.12, 0.05)
sfx += lp(noise(DUR), 0.008) * 6 * seg_mask([(5.1, 17.8)]) * 0.06
sfx += (lp(noise(DUR), 0.003) * 8 + np.sin(2 * np.pi * 60 * T) * 0.2) * seg_mask([(41.6, DUR)]) * 0.04
# transitions
for sec in (5.1, 17.8, 43.0): place(sfx, whoosh(), sec - 0.15, 0.4)
# propeller hum, sputter, gauge blink
pr = np.sin(2 * np.pi * np.cumsum(np.interp(T, [10.4, 13.1, 14.5], [95, 40, 20])) / SR) * seg_mask([(10.4, 14.4)])
sfx += np.sign(pr) * 0.04
for s in (11.0, 11.5, 11.8, 12.3, 12.5): place(sfx, lp(noise(0.07), 0.3) * env(int(0.07 * SR), 0.002, 0.05) * 3, s, 0.35)
for fr in range(368, 395, 16): place(sfx, tone(880, 0.09), f2s(fr), 0.18)
# the fall: long whoosh + deep rumble
place(sfx, whoosh(1.3), 13.1, 0.6); place(sfx, lp(noise(1.4), 0.004) * 14 * env(int(1.4 * SR), 0.1, 0.6), 13.6, 0.35)
# umbrella pops open
place(sfx, lp(noise(0.12), 0.25) * env(int(0.12 * SR), 0.002, 0.1) * 3, f2s(446), 0.4); place(sfx, sweep(300, 700, 0.18), f2s(446), 0.12)
# landing in the jungle
place(sfx, tom(70, 0.4), f2s(592), 0.5)
# bug crunch
for fr in (846, 856, 867, 877): place(sfx, hp(noise(0.05), 0.4) * env(int(0.05 * SR), 0.001, 0.04) * 2, f2s(fr), 0.35)
# fall after the dance
place(sfx, tom(60, 0.5), f2s(986), 0.7); place(sfx, sweep(600, 200, 0.4), f2s(975), 0.15)
# jump over the fire: whoosh + flame roar, then sizzle of burnt trousers
place(sfx, whoosh(0.6), f2s(1050), 0.5); place(sfx, lp(noise(0.8), 0.08) * env(int(0.8 * SR), 0.05, 0.5) * 2, f2s(1058), 0.3)
place(sfx, hp(noise(1.4), 0.2) * env(int(1.4 * SR), 0.05, 0.6) * 0.8, f2s(1095), 0.3)
for k in range(3): place(sfx, sweep(250, 600, 0.12), f2s(1100) + k * 0.36, 0.14)
# «Стоп! Знято!» — record scratch, music stops
place(sfx, hp(noise(0.5), 0.15) * np.abs(np.sin(np.linspace(0, 9, int(0.5 * SR)))) * env(int(0.5 * SR), 0.005, 0.1) * 1.5, 41.35, 0.4)
place(sfx, sweep(900, 120, 0.45), 41.4, 0.2)
# REC beeps + gummy squeak + crane motor
for fr in (1411, 1435): place(sfx, tone(1500, 0.08), f2s(fr), 0.15)
place(sfx, sweep(900, 1500, 0.15), f2s(1540), 0.18)
mot = np.sin(2 * np.pi * np.cumsum(140 + 30 * np.sin(2 * np.pi * 0.7 * T)) / SR) * seg_mask([(f2s(1650), f2s(1810))]); sfx += np.sign(mot) * 0.025
# the clapper
place(sfx, hp(noise(0.04), 0.5) * env(int(0.04 * SR), 0.0005, 0.03) * 4, 61.2, 0.6); place(sfx, tom(400, 0.1), 61.2, 0.3)

def write(name, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
os.makedirs('audio', exist_ok=True)
# music stops dead on «Стоп!» (41.6 s) until the studio swing starts (43.0 s)
gap = np.ones(N); gap[at(41.55):at(43.0)] = 0; music *= lp(gap, 1 / (0.02 * SR))
write('audio/music.wav', music / (np.abs(music).max() + 1e-9) * 0.8)
write('audio/sfx.wav', sfx / (np.abs(sfx).max() + 1e-9) * 0.9)
fc = ('[0:a]aresample=48000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=4dB[v];'
      '[1:a]volume=0.17[m];[2:a]volume=0.5[s];'
      f'[v][m][s]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur={DUR},'
      'loudnorm=I=-14:TP=-1.5:LRA=4,volume=0.6dB[out]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/voice.wav', '-i', 'audio/music.wav', '-i', 'audio/sfx.wav',
                '-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', '-t', str(DUR), 'audio/mix_tmp.wav'], check=True)
os.replace('audio/mix_tmp.wav', 'audio/mix.wav')
print('ok')
