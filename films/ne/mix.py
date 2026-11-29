#!/usr/bin/env python3
"""Music + SFX for «Не відкривай» (59 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 59.0; N = int(SR * DUR); FPS = 30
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
    e = np.zeros(N); i0, i1 = at(sec0), at(sec1); e[i0:i1] = np.linspace(a0, a1, i1 - i0); return e
def band(x, lo, hi): return lp(hp(x, lo), hi)
# --- dread drone: low D with slow beating, swells on the night beats ---
dr = (np.sin(2 * np.pi * 36.7 * T) + 0.7 * np.sin(2 * np.pi * 73.6 * T) + 0.35 * np.sin(2 * np.pi * 110.3 * T + np.sin(T * 0.7))) * (0.6 + 0.4 * np.sin(T * 0.9))
dmask = np.ones(N) * 0.55
for a, b in ((14.43, 23.07), (37.27, 41.73)): dmask[at(a):at(b)] = 0.08          # memories: drone recedes
dmask[at(34.0):at(35.45)] = 0.02                                                   # «тихо»: almost nothing
dmask[at(45.1):at(52.2)] = 0.25                                                    # grey morning
dmask[at(52.2):] = 0.9
music += dr * lp(dmask, 0.0005) * 0.7
# --- high dissonant cluster: tension under the key turn, the call, the inside knocks ---
cl = sum(np.sin(2 * np.pi * f * T + i) for i, f in enumerate((1174.7, 1244.5, 1318.5, 1396.9))) / 4
music += cl * (ramp(23.1, 25.2, 0, 0.35) + ramp(25.2, 25.6, 0.35, 0) + ramp(33.0, 34.0, 0, 0.3) + ramp(34.0, 34.1, 0.3, 0) + ramp(52.2, 55.9, 0, 0.45) + ramp(55.9, 56.0, 0.45, 0)) * 0.5
# --- music box lullaby for the memories (C major, slightly out of tune) ---
mel = [72, 76, 79, 76, 77, 74, 71, 74, 72, 76, 79, 84, 83, 79, 77, 76]
for i, m in enumerate(mel * 2):
    t0 = 14.5 + i * 0.27
    if t0 > 23.0: break
    place(music, (tone(note(m) * 1.004, 0.9, 0.002, 0.7) + 0.4 * np.pad(tone(note(m + 12) * 0.997, 0.6, 0.002, 0.5), (0, int(0.9 * SR) - int(0.6 * SR)))) * np.exp(-np.arange(int(0.9 * SR)) / SR * 4)[:int(0.9 * SR)], t0, 0.5)
for i, m in enumerate(mel[:6]): place(music, tone(note(m - 12), 0.8, 0.002, 0.6) * np.exp(-np.arange(int(0.8 * SR)) / SR * 4), 38.75 + i * 0.5, 0.35)  # grandmother, lower
music += pad([note(57), note(60), note(64)], 59.0) * ramp(29.1, 29.6, 0, 0.25) * (T < 33.9) * 0.6      # the real mother: warm pad
# --- heartbeat ---
def beat(): return tom(48, 0.25) * 1.2
for t0, t1, bpm0, bpm1 in ((0.0, 9.0, 70, 92), (35.5, 38.7, 100, 120), (49.6, 56.0, 90, 150)):
    t = t0
    while t < t1:
        bpm = bpm0 + (bpm1 - bpm0) * (t - t0) / (t1 - t0); place(music, beat(), t, 0.55); place(music, beat(), t + 0.16, 0.4); t += 60 / bpm
# --- stinger on «Зсередини» ---
place(music, whoosh(1.2, rev=True) * 0.8, F(1681) - 1.15, 0.6)
boom = S(lp(noise(3.0), 0.02) * np.exp(-np.arange(len(noise(3.0))) / SR * 1.2) * 6, tone(32, 3.0, 0.005, 2.0) * 1.2)
place(music, boom, F(1681), 0.9)

# ================= SFX =================
# room tone everywhere (no dead silence)
sfx += lp(noise(DUR), 0.01) * 0.25
# landing bulb hum + crackle on the night landing shots / under the door
hum = (np.sin(2 * np.pi * 100 * T) * 0.5 + np.sin(2 * np.pi * 200 * T) * 0.25)
hmask = np.zeros(N); hmask[:at(14.4)] = 0.25; hmask[at(23.1):at(45.1)] = 0.18
for a, b in ((F(101), F(205)), (F(1020), F(1064))): hmask[at(a):at(b)] = 0.6
sfx += hum * lp(hmask, 0.001) * 0.3
for fr in range(101, 1064, 37): place(sfx, hp(noise(0.03), 0.6), F(fr), 0.15)
# muffled crying behind the door (sobs: band noise with a pulsing envelope)
sob = band(noise(5.6), 0.04, 0.12); sob *= (0.3 + 0.7 * np.abs(np.sin(np.arange(len(sob)) / SR * 5.2))) * env(len(sob), 0.3, 0.8)
place(sfx, sob, 3.3, 0.9)
# rain: loud on the street, muffled through walls at night
rainn = hp(noise(DUR), 0.25) + lp(noise(DUR), 0.05) * 0.5
rmask = np.zeros(N); rmask[:at(45.1)] = 0.12; rmask[at(F(256)):at(F(379))] = 1.0
for a, b in ((14.43, 23.07), (37.27, 41.73)): rmask[at(a):at(b)] = 0.0
sfx += rainn * lp(rmask, 0.001) * 0.4
# clock: the flip at 03:17, quiet ticking; racing ticks while the night passes
place(sfx, hp(noise(0.02), 0.5), F(19), 0.6)
def tick(): return hp(noise(0.012), 0.5) * env(int(0.012 * SR), 0.001, 0.008)
t = F(1293); dt = 0.25
while t < F(1352): place(sfx, tick(), t, 0.5); t += dt; dt = max(0.04, dt * 0.93)
place(sfx, S(tone(880, 0.15), tone(1320, 0.15) * 0.5), F(1356), 0.25)
# memories: kid laughing swing creak, fall, steam, candle
for k in range(3): place(sfx, sweep(520, 380, 0.35), 14.5 + k * 0.98, 0.12)
place(sfx, tom(90, 0.4), F(497), 0.6)
place(sfx, lp(noise(0.5), 0.1) * env(int(0.5 * SR), 0.01, 0.3), F(640), 0.15)
for k in range(40): place(sfx, hp(noise(0.01), 0.4), F(1161) + k * 0.075 * (1 + (k * 7 % 5) * 0.3), 0.08)
# the key: one full turn of ratchet clicks, then the bolt
for k in range(9): place(sfx, hp(noise(0.015), 0.4) * env(int(0.015 * SR), 0.001, 0.01), F(705) + k * 0.14, 0.45)
place(sfx, S(tom(220, 0.12), hp(noise(0.05), 0.3) * 0.5), F(745), 0.7)
# phone vibration buzz, then the answer blip
vib = np.sign(np.sin(2 * np.pi * 160 * np.arange(int(0.45 * SR)) / SR)) * env(int(0.45 * SR), 0.01, 0.03)
t = F(793)
while t < F(860): place(sfx, lp(vib, 0.15), t, 0.45); t += 0.65
place(sfx, S(tone(1046, 0.08), tone(1568, 0.1) * 0.6), F(862), 0.25)
# three knocks on the front door: heavy, padded, the chain rattles
def knock(f=70, g=1.0): return S(tom(f, 0.4), lp(noise(0.12), 0.25) * env(int(0.12 * SR), 0.001, 0.1) * 2) * g
for fr in (1080, 1092, 1104):
    place(sfx, knock(), F(fr), 1.0); [place(sfx, hp(noise(0.02), 0.45), F(fr) + 0.05 + k * 0.035, 0.12) for k in range(4)]
place(sfx, tom(80, 0.35) * 1.2, F(1110), 0.6); place(sfx, hp(noise(0.15), 0.2), F(1112), 0.25)
for fr in (1122, 1134, 1146): place(sfx, knock(150, 0.5), F(fr), 0.6)       # Mom's cheerful knock (memory)
# morning: chain off, the door creaks open, birds far away
for k in range(6): place(sfx, hp(noise(0.02), 0.45), F(1428) + k * 0.04, 0.14)
place(sfx, S(sweep(260, 180, 1.0), sweep(520, 360, 1.0) * 0.3), F(1432), 0.12)
for k in range(5): place(sfx, S(sweep(3200, 4200, 0.08), sweep(4200, 3000, 0.1)), F(1440) + k * 0.7, 0.04)
# wet footsteps appearing one by one
for k in range(1, 12): place(sfx, S(lp(noise(0.09), 0.15) * env(int(0.09 * SR), 0.005, 0.07) * 2, hp(noise(0.04), 0.5) * 0.3), F(1499 + k * 5.3), 0.45)
# whooshes on transitions
for fr, rev in ((151, False), (256, False), (379, True), (873, False), (1020, False), (1375, False), (1572, True)): place(sfx, whoosh(0.4, rev), F(fr) - 0.2, 0.25)
for fr in (433, 1118): place(sfx, sum(tone(note(84 + d), 0.8, 0.01, 0.6) for d in (0, 4, 7)) / 3, F(fr), 0.2)
# knocks from inside: hollow, close; then the bulb bursts (glass + crackle)
for fr in (1652, 1663, 1674): place(sfx, S(knock(60, 1.2), lp(noise(0.3), 0.04) * env(int(0.3 * SR), 0.001, 0.25)), F(fr), 1.0)
glass = S(sum(tone(f, 0.6, 0.001, 0.5) * np.exp(-np.arange(int(0.6 * SR)) / SR * 8) for f in (2900, 3700, 4400, 5200)) / 2, hp(noise(0.4), 0.5) * env(int(0.4 * SR), 0.001, 0.35))
place(sfx, glass, F(1676), 0.9)
for k in range(25): place(sfx, hp(noise(0.01), 0.6), F(1676) + 0.05 + k * 0.05 * (1 + k * 0.1), 0.25)
# the bedroom door creaks open in the dark
place(sfx, S(sweep(180, 120, 2.5), sweep(360, 250, 2.5) * 0.3), F(1690), 0.18)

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
