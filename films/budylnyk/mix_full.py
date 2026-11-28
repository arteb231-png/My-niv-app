#!/usr/bin/env python3
"""Music + SFX for the full 64 s cut, mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue times come from src/timeline_full.js frames."""
import subprocess, numpy as np, wave, os

SR = 48000; DUR = 64.0; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(11)
T = np.arange(N) / SR
f2s = lambda f: f / FPS
def at(sec): return int(sec * SR)
def place(buf, snd, sec, gain=1.0):
    i = at(sec); j = min(N, i + len(snd))
    if i < N: buf[i:j] += snd[:j - i] * gain
def env(n, a=0.005, r=0.1):
    e = np.ones(n); na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def lp(x, k):
    from scipy.signal import lfilter
    return lfilter([k], [1, k - 1], x)
def noise(sec): return rs.standard_normal(int(sec * SR))
def tone(f, sec, a=0.003, r=0.03):
    n = int(sec * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * env(n, a, r)
def sweep(f0, f1, sec):
    n = int(sec * SR); f = np.linspace(f0, f1, n); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.01, 0.05)
def whoosh(sec=0.45, rev=False):
    n = int(sec * SR); x = noise(sec); y = np.zeros(n); acc = 0; k = np.linspace(0.02, 0.25, n) ** 1.2
    for i in range(n): acc += k[i] * (x[i] - acc); y[i] = acc
    y = y * np.sin(np.linspace(0, np.pi, n)) ** 2 * 3
    return y[::-1] if rev else y
def pluck(freq, sec=0.5):
    n = int(sec * SR); p = max(2, int(SR / freq)); buf = rs.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n): out[i] = buf[i % p]; buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out * env(n, 0.002, 0.15)
note = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- music ----------
music = np.zeros(N)
beat = 60 / 132
melA = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 74, 71]
melB = [69, 72, 76, 72, 71, 74, 77, 74, 69, 72, 76, 81, 79, 76, 72, 71]  # minor-ish for the apocalypse
bassA = [48, 48, 53, 53, 48, 48, 55, 55]; bassB = [45, 45, 50, 50, 45, 45, 52, 52]
b = 0
while b * beat < 46.6:
    sec = b * beat
    dark = 5.6 <= sec < 11.0
    mel, bass = (melB, bassB) if dark else (melA, bassA)
    if not (44.4 <= sec < 46.6) or b % 2 == 0:   # thin out while people fall asleep
        place(music, pluck(note(mel[b % 16]), 0.45), sec, 0.33)
    if b % 2 == 0: place(music, pluck(note(bass[(b // 2) % 8]), 0.8), sec, 0.5)
    if b % 4 == 2 and not dark: place(music, noise(0.05) * env(int(0.05 * SR), 0.001, 0.04), sec, 0.07)
    b += 1
def pad(freqs, sec):
    n = int(sec * SR); tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.3) for f in freqs)
    return x / len(freqs) * env(n, 0.5, 0.8)
# night pad while the meteor passes, then the forest pad
place(music, pad([note(m) for m in [50, 57, 62]], 3.6), 46.8, 0.25)
for k, ch in enumerate([[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62], [60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]):
    place(music, pad([note(m) for m in ch], 2.0), 50.0 + k * 1.6, 0.22)
music = lp(music, 0.35)

# ---------- SFX ----------
sfx = np.zeros(N)
# hall hum during hall shots (cut out on the street and after the lights go off)
hum = (np.sin(2 * np.pi * 55 * T) * 0.5 + np.sin(2 * np.pi * 110 * T) * 0.25 + lp(noise(DUR), 0.02) * 2) * 0.05
mask = np.ones(N); mask[at(5.6):at(11.0)] = 0; mask[at(47.0):] = 0
sfx += hum * lp(mask, 0.0005)
# street: hot wind + distant sirens + meteor rumble + "no network" error
wind = lp(noise(5.4), 0.015) * 5; place(sfx, wind * env(len(wind), 0.3, 0.3), 5.6, 0.08)
tt = np.arange(int(5.0 * SR)) / SR
siren = np.sin(2 * np.pi * np.cumsum(700 + 250 * np.sin(2 * np.pi * 0.6 * tt)) / SR) * env(len(tt), 0.5, 0.5)
place(sfx, siren, 5.8, 0.035)
rum = lp(noise(2.4), 0.004) * 14 * np.linspace(0.2, 1, int(2.4 * SR)) * env(int(2.4 * SR), 0.1, 0.4)
place(sfx, rum, 7.0, 0.35)
for k in range(2): place(sfx, tone(420 - k * 120, 0.16), 9.4 + k * 0.2, 0.25)
# transitions
for sec in (1.63, 5.6, 11.0, 13.47, 26.7, 44.4): place(sfx, whoosh(), sec - 0.12, 0.45)
# pod lid test (S4_lid) and Vitalik's lid (V_lastpod)
def lid(sec):
    place(sfx, noise(0.6) * np.linspace(1, 0, int(0.6 * SR)) ** 2 * 0.25, sec - 0.5)
    n = int(0.25 * SR); t2 = np.arange(n) / SR
    place(sfx, (np.sin(2 * np.pi * 80 * t2) * np.exp(-t2 * 25) + lp(noise(0.25), 0.1) * np.exp(-t2 * 30)), sec, 0.9)
lid(f2s(479)); lid(f2s(1391))
# lights off: power-down sweep + relay clunks
place(sfx, sweep(320, 60, 0.9) * np.linspace(1, 0, int(0.9 * SR)), f2s(1398), 0.35)
for k in range(3): place(sfx, lp(noise(0.06), 0.2) * 3, f2s(1398) + k * 0.12, 0.3)
# keypad: press, stuck buzz, escalating beeps, ding on 10 000
place(sfx, tone(1200, 0.11), f2s(1021), 0.35)
for k in range(3): place(sfx, np.sign(tone(140, 0.12)) * 0.5 * env(int(0.12 * SR), 0.003, 0.03), f2s(1040) + k * 0.28, 0.22)
for k, fr in enumerate([1079, 1131, 1154, 1181]): place(sfx, tone(1400 + 260 * k, 0.11), f2s(fr), 0.35)
n = int(0.7 * SR); t2 = np.arange(n) / SR
place(sfx, (np.sin(2 * np.pi * 1760 * t2) + 0.5 * np.sin(2 * np.pi * 2640 * t2)) * np.exp(-t2 * 6), f2s(1181), 0.25)
# shrug "boing"
place(sfx, sweep(220, 520, 0.22), f2s(1240), 0.2)
# meteor fly-by 10 years later
fly = lp(noise(3.0), 0.03) * 6 * np.sin(np.linspace(0, np.pi, int(3.0 * SR))) ** 2
place(sfx, fly, f2s(1418), 0.25); place(sfx, sweep(900, 300, 2.6) * 0.3, f2s(1430), 0.15)
place(sfx, whoosh(0.9, rev=True), f2s(1501) - 0.6, 0.6)
# forest: wind + birds
fw = lp(noise(14), 0.01) * 4; place(sfx, fw * env(len(fw), 1.0, 0.5), 50.0, 0.06)
for k in range(22):
    s0 = 50.4 + rs.uniform(0, 11.5); n = int(0.09 * SR); t2 = np.arange(n) / SR
    chirp = np.sin(2 * np.pi * np.cumsum(rs.uniform(3000, 4800) + 1600 * np.sin(t2 * 60)) / SR) * env(n, 0.005, 0.04)
    for r in range(rs.integers(2, 4)): place(sfx, chirp, s0 + r * 0.12, 0.06)
# deer munching
for k in range(6): place(sfx, lp(noise(0.08), 0.15) * 2 * env(int(0.08 * SR), 0.005, 0.05), 53.6 + k * 0.42, 0.12)
# battery warnings, then power dies
for fr in range(1793 + 8, 1853, 16): place(sfx, tone(900, 0.09), f2s(fr), 0.18)
place(sfx, sweep(900, 80, 0.6) * np.linspace(1, 0, int(0.6 * SR)), f2s(1853), 0.3)
place(sfx, lp(noise(0.05), 0.3) * 3, f2s(1866), 0.35)
# snore at the end
for s0 in (62.3, 63.2):
    n = int(0.85 * SR); t2 = np.arange(n) / SR
    am = (np.sin(2 * np.pi * 38 * t2) > 0) * 0.6 + 0.4
    place(sfx, lp(noise(0.85), 0.05) * am * np.sin(np.pi * t2 / 0.85) ** 1.5 * 4, s0, 0.35)

def write(name, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
os.makedirs('audio', exist_ok=True)
write('audio/music_full.wav', music / (np.abs(music).max() + 1e-9) * 0.8)
write('audio/sfx_full.wav', sfx / (np.abs(sfx).max() + 1e-9) * 0.9)
fc = ('[0:a]aresample=48000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=4dB[v];'
      '[1:a]volume=0.16[m];[2:a]volume=0.55[s];'
      '[v][m][s]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur=64,'
      'loudnorm=I=-14:TP=-1.5:LRA=4,volume=0.6dB[out]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/voice_full.wav', '-i', 'audio/music_full.wav', '-i', 'audio/sfx_full.wav',
                '-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', '-t', '64', 'audio/mix_full.wav'], check=True)
print('ok')
