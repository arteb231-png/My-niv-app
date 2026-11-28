#!/usr/bin/env python3
"""Procedural music + SFX, mixed under the narration (STYLE §9).
All sounds are synthesised here (deterministic, seeded); no third-party samples."""
import subprocess, numpy as np, wave, os

SR = 48000; DUR = 16.5; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(7)
t_all = np.arange(N) / SR
def at(sec): return int(sec * SR)
def place(buf, snd, sec, gain=1.0):
    i = at(sec); j = min(N, i + len(snd)); buf[i:j] += snd[:j - i] * gain
def env(n, a=0.005, r=0.1):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def lp(x, k):  # one-pole low-pass, k in (0,1)
    y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y
def noise(sec): return rs.standard_normal(int(sec * SR))

# ---------- music ----------
music = np.zeros(N)
def pluck(freq, sec=0.5):  # Karplus-Strong
    n = int(sec * SR); p = int(SR / freq); buf = rs.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n): out[i] = buf[i % p]; buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out * env(n, 0.002, 0.15)
note = lambda m: 440 * 2 ** ((m - 69) / 12)
bpm = 132; beat = 60 / bpm
mel = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 74, 71]  # playful, C major
bass = [48, 48, 53, 53, 48, 48, 55, 55]
b = 0
while b * beat < 11.4:
    m = mel[b % len(mel)]
    place(music, pluck(note(m), 0.45), b * beat, 0.35)
    if b % 2 == 0: place(music, pluck(note(bass[(b // 2) % len(bass)]), 0.8), b * beat, 0.5)
    if b % 4 == 2: place(music, noise(0.05) * env(int(0.05 * SR), 0.001, 0.04), b * beat, 0.08)  # soft hat
    b += 1
# after the time-skip: calm pad (C – Am – F – G) until the end
def pad(freqs, sec):
    n = int(sec * SR); tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.3) for f in freqs)
    return x / len(freqs) * env(n, 0.4, 0.6)
for k, ch in enumerate([[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]):
    place(music, pad([note(m) for m in ch], 1.6), 11.6 + k * 1.25, 0.22)
music = lp(music, 0.35)

# ---------- SFX ----------
sfx = np.zeros(N)
# cryo hall hum (clean hall only)
hum = (np.sin(2 * np.pi * 55 * t_all) * 0.5 + np.sin(2 * np.pi * 110 * t_all) * 0.25 + lp(noise(DUR), 0.02) * 2) * 0.05
hum[at(11.5):] *= np.linspace(1, 0, N - at(11.5)) ** 4
sfx += hum
def whoosh(sec=0.45):
    n = int(sec * SR); x = noise(sec); k = np.linspace(0.02, 0.25, n) ** 1.2
    y = np.zeros(n); acc = 0
    for i in range(n): acc += k[i] * (x[i] - acc); y[i] = acc
    return y * np.sin(np.linspace(0, np.pi, n)) ** 2 * 3
for sec in (1.55, 3.2, 6.45): place(sfx, whoosh(), sec - 0.1, 0.5)
# jumps into pods: boing-ish
for i in range(5):
    n = int(0.18 * SR); tt = np.arange(n) / SR; f = 300 + 500 * tt / 0.18
    place(sfx, np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.08), 3.35 + i * 0.18, 0.25)
# lid close: hiss + clunk
place(sfx, noise(0.6) * np.linspace(1, 0, int(0.6 * SR)) ** 2 * 0.25, 4.95)
n = int(0.25 * SR); tt = np.arange(n) / SR
place(sfx, (np.sin(2 * np.pi * 80 * tt) * np.exp(-tt * 25) + lp(noise(0.25), 0.1) * np.exp(-tt * 30)), 5.5, 0.9)
# button beeps on every screen change
for k, fr in enumerate([272, 294, 323, 337]):
    n = int(0.11 * SR); tt = np.arange(n) / SR
    place(sfx, np.sin(2 * np.pi * (1200 + 250 * k) * tt) * env(n, 0.003, 0.03), fr / FPS, 0.35)
# "ding!" accent on 10 000
n = int(0.6 * SR); tt = np.arange(n) / SR
place(sfx, (np.sin(2 * np.pi * 1760 * tt) + 0.5 * np.sin(2 * np.pi * 2640 * tt)) * np.exp(-tt * 6), 337 / FPS, 0.25)
# time-skip: long reverse whoosh into the forest
w = whoosh(0.9)[::-1]; place(sfx, w, 11.1, 0.7)
# forest: wind + birds
wind = lp(noise(DUR), 0.01) * 4
wind[:at(11.4)] = 0; wind[at(11.4):at(12.2)] *= np.linspace(0, 1, at(12.2) - at(11.4))
sfx += wind * 0.06
for k in range(9):
    s0 = 11.7 + rs.uniform(0, 4.3); n = int(0.09 * SR); tt = np.arange(n) / SR
    f0 = rs.uniform(3000, 4800); chirp = np.sin(2 * np.pi * np.cumsum(f0 + 1600 * np.sin(tt * 60)) / SR) * env(n, 0.005, 0.04)
    for r in range(rs.integers(2, 4)): place(sfx, chirp, s0 + r * 0.12, 0.07)
# battery-low beep on the old screen
n = int(0.08 * SR); tt = np.arange(n) / SR
for sec in (13.4, 13.65): place(sfx, np.sin(2 * np.pi * 900 * tt) * env(n, 0.002, 0.03), sec, 0.15)
# snore at the end
for s0 in (14.55, 15.85):
    n = int(0.9 * SR); tt = np.arange(n) / SR
    am = (np.sin(2 * np.pi * 38 * tt) > 0) * 0.6 + 0.4
    place(sfx, lp(noise(0.9), 0.05) * am * np.sin(np.pi * tt / 0.9) ** 1.5 * 4, s0, 0.35)

def write(name, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
os.makedirs('audio', exist_ok=True)
write('audio/music.wav', music / (np.abs(music).max() + 1e-9) * 0.8)
write('audio/sfx.wav', sfx / (np.abs(sfx).max() + 1e-9) * 0.9)
# mix: voice (compressed) + music −20 dB under voice + sfx, then loudness to −14 LUFS, TP −1.5
fc = ('[0:a]aresample=48000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=4dB,volume=1.0[v];'
      '[1:a]volume=0.16[m];[2:a]volume=0.55[s];'
      '[v][m][s]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur=16.5,'
      'loudnorm=I=-14:TP=-1.5:LRA=4,volume=0.9dB[out]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/voice.mp3', '-i', 'audio/music.wav', '-i', 'audio/sfx.wav',
                '-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', '-t', '16.5', 'audio/mix.wav'], check=True)
print('ok')
