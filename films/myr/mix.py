#!/usr/bin/env python3
"""Music + SFX for «Хто хотів миру» (64 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 64.0; N = int(SR * DUR); FPS = 30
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

def boom(sec=1.6, f=48):
    n = int(sec * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.5 * np.exp(-t * 12))) / SR) * np.exp(-t * 3.2)
    return body * 0.8 + lp(noise(sec), 0.02) * np.exp(-t * 2.5) * 3.5
def tick(): return hp(noise(0.012), 0.6) * env(int(0.012 * SR), 0.0005, 0.008) * 2
def bell(f=2400, sec=0.9):
    n = int(sec * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 6)
def seg_mask(spans, fade=0.15):
    m = np.zeros(N)
    for a, b2 in spans: m[at(a):at(b2)] = 1
    return lp(m, 1 / (fade * SR))
F = lambda fr: fr / FPS

# ---------- music ----------
music = np.zeros(N)
# hook: dark drone + low piano-ish plucks
place(music, pad([note(m) for m in [38, 45, 50, 53]], 4.7, 0.2, 0.5), 0.0, 0.35)
for k, m in enumerate([62, 65, 69, 65, 62, 57]): place(music, pluck(note(m), 0.8), 0.25 + k * 0.7, 0.3)
# the town: slow sad waltz in D minor (3/4, 0.5 s per beat)
waltz = [62, 65, 69, 67, 65, 64, 62, 61, 62, 64, 65, 57]
bass = [38, 45, 43, 45]
def waltz_at(s0, s1, g=1.0, minor=True, up=0):
    b = 0
    while s0 + b * 0.5 < s1:
        s = s0 + b * 0.5; bar = b // 3
        if b % 3 == 0: place(music, pluck(note(bass[bar % 4] + up), 1.2), s, 0.5 * g)
        else: place(music, pluck(note(bass[bar % 4] + 12 + up + (3 if minor else 4)), 0.4), s, 0.18 * g)
        if b % 3 != 1: place(music, pluck(note(waltz[(b * 2 // 3) % 12] + up + (0 if minor else 0)), 0.7), s, 0.3 * g)
        b += 1
waltz_at(4.6, 13.9)
# letters: the same tune lifts to D major, warmer
majw = [62, 66, 69, 67, 66, 64, 62, 64, 66, 69, 71, 69]
b = 0
while 13.9 + b * 0.5 < 25.25:
    s = 13.9 + b * 0.5; bar = b // 3
    if b % 3 == 0: place(music, pluck(note([38, 43, 45, 38][bar % 4]), 1.2), s, 0.5)
    else: place(music, pluck(note([54, 59, 61, 54][bar % 4]), 0.4), s, 0.16)
    if b % 3 != 1: place(music, pluck(note(majw[(b * 2 // 3) % 12] + 12), 0.6), s, 0.24)
    b += 1
# the meeting: hopeful swell + bells
for k, ch in enumerate([[62, 66, 69], [67, 71, 74], [69, 73, 76], [62, 66, 69, 74]]): place(music, pad([note(m) for m in ch], 2.4, 0.4, 0.6), 25.25 + k * 2.08, 0.24)
for k in range(16): place(music, tone(note([74, 78, 81, 86][k % 4] + 12), 0.4, 0.002, 0.35), 25.3 + k * 0.52, 0.06)
# «подумали однаково»: music stops; a clock ticks over a low tense drone
music *= 1 - seg_mask([(33.6, 44.95)], 0.03)
place(music, pad([note(m) for m in [37, 38, 44]], 11.4, 1.0, 0.6), 33.6, 0.3)
for k in range(int(11.3 / 0.5)): place(music, tick(), 33.65 + k * 0.5, 0.5 if k % 2 == 0 else 0.3)
# night: low strings
place(music, pad([note(m) for m in [38, 41, 45, 50]], 5.6, 0.6, 0.8), 44.95, 0.34)
place(music, tom(55, 1.4), F(1444), 0.7); place(music, pad([note(m) for m in [37, 44, 49]], 2.0, 0.01, 1.2), F(1444), 0.3)
# morning: lone music-box notes
for k, m in enumerate([74, 69, 65, 62, 61]): place(music, tone(note(m + 12), 0.9, 0.002, 0.8), 50.6 + k * 0.52, 0.12)
place(music, pad([note(m) for m in [50, 57, 62]], 2.7, 0.5, 0.6), 50.5, 0.14)
# accusations and the «honest treaty»: a pompous little march
for k in range(int((58.8 - 53.1) / 0.25)):
    s = 53.1 + k * 0.25
    if k % 4 == 0: place(music, tom(90, 0.3), s, 0.45)
    place(music, hp(noise(0.06), 0.35) * env(int(0.06 * SR), 0.001, 0.05), s, 0.16 if k % 2 else 0.26)
    if k % 2 == 0: place(music, pluck(note([50, 57, 54, 57][(k // 2) % 4]), 0.4), s, 0.35)
for k, ch in enumerate([[62, 66, 69], [57, 61, 64], [62, 66, 69]]): place(music, pad([note(m) for m in ch], 1.9, 0.05, 0.3) * np.sign(np.sin(np.arange(int(1.9 * SR)) / SR * 2 * np.pi * note(ch[0]))) * 0.4, 53.2 + k * 1.9, 0.18)
# the war goes on: the sad waltz returns and ends on a low hit
waltz_at(58.8, 62.6, g=0.9)
place(music, pad([note(m) for m in [38, 45, 50, 53]], 3.0, 0.3, 1.8), 61.0, 0.3)
music = lp(music, 0.35)

# ---------- SFX ----------
sfx = np.zeros(N)
day = [(2.1, 44.95), (50.48, DUR)]
sfx += lp(noise(DUR), 0.006) * 7 * seg_mask(day) * 0.05                # wind over the river
sfx += lp(hp(noise(DUR), 0.05), 0.12) * seg_mask([(4.6, 13.9)]) * 0.03  # water
night = [(0, 2.1), (44.95, 50.48)]
crick = np.zeros(N)
for s in np.arange(0, DUR, 0.42):
    for r in range(3): place(crick, tone(4300, 0.03, 0.003, 0.02), s + r * 0.05, 1.0)
sfx += crick * seg_mask(night) * 0.05 + lp(noise(DUR), 0.004) * 6 * seg_mask(night) * 0.04
# artillery: a boom at every on-screen explosion (shell timing mirrors scene.js runShells)
BAR = [(2.6, 0.1), (2.9, 0.55), (3.3, 0.8), (2.4, 0.35), (3.6, 0.65), (3.1, 0.2)]
for f0, f1, off in [(63, 135, 1.2), (195, 278, 0), (279, 371, 0), (1762, 1792, -0.6), (1793, 1919, 0)]:
    for T0, ph in BAR:
        for kk in range(-3, 40):
            tt = (kk + 0.7 - ph) * T0 - off
            if F(f0) <= tt <= F(f1): place(sfx, boom(1.6, rs.uniform(38, 60)), tt, 0.22)
# distant thuds everywhere in the day
for s in np.arange(5.5, 33.5, 3.7): place(sfx, boom(1.4, 40), s + rs.uniform(0, 1.2), 0.07)
# bicycle bell (name), wheel ticks while walking
place(sfx, bell(), F(380), 0.25); place(sfx, bell(), F(380) + 0.18, 0.2)
for s in np.arange(F(279), F(371), 0.16): place(sfx, tick(), s, 0.15)
# letters: paper rustle + pen scratch
for fr in (420, 690, 1720): place(sfx, hp(noise(0.3), 0.3) * env(int(0.3 * SR), 0.02, 0.2) * 0.6, F(fr), 0.3)
for s0, s1 in ((F(460), F(515)), (F(720), F(752))):
    for s in np.arange(s0, s1, 0.13): place(sfx, hp(noise(0.08), 0.5) * env(int(0.08 * SR), 0.01, 0.05), s, 0.12)
# barrier creak + footsteps for the meeting
place(sfx, sweep(320, 180, 0.6), F(760), 0.08)
for s in np.arange(F(824), F(862), 0.34): place(sfx, lp(noise(0.05), 0.2) * env(int(0.05 * SR), 0.001, 0.04) * 3, s, 0.3)
# field-phone crank + ring at night
for k in range(6): place(sfx, hp(noise(0.05), 0.4), F(1350) + k * 0.07, 0.2)
for k in range(10): place(sfx, tone(1300 if k % 2 else 1100, 0.04), F(1352) + 0.5 + k * 0.045, 0.1)
for k in range(10): place(sfx, tone(1300 if k % 2 else 1100, 0.04), F(1421) + k * 0.045, 0.1)
# the morning: a slowly ticking bicycle wheel
for k in range(12): place(sfx, tick(), F(1515) + k * 0.22 * (1 + k * 0.08), 0.35)
# podium microphone thump
place(sfx, tom(140, 0.15), F(1595), 0.3); place(sfx, tom(140, 0.15), F(1643), 0.3)

def write(name, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
write('audio/music.wav', music / (np.abs(music).max() + 1e-9) * 0.8)
write('audio/sfx.wav', sfx / (np.abs(sfx).max() + 1e-9) * 0.9)
fc = ('[0:a]aresample=48000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=4dB[v];'
      '[1:a]volume=0.17[m];[2:a]volume=0.45[s];'
      f'[v][m][s]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur={DUR},'
      'loudnorm=I=-14:TP=-1.5:LRA=4,volume=0.6dB[out]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/voice.wav', '-i', 'audio/music.wav', '-i', 'audio/sfx.wav',
                '-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', '-t', str(DUR), 'audio/mix_tmp.wav'], check=True)
os.replace('audio/mix_tmp.wav', 'audio/mix.wav')
print('ok')
