# Звук: SFX і музика синтезуються тут; озвучка (audio/voice.mp3) вставляється з паузами на чихи.
import numpy as np, subprocess, os, wave
from scipy import signal
SR = 48000; DUR = 55.0; N = int(SR * DUR); rng = np.random.default_rng(7)
def bp(x, lo, hi, o=2): b, a = signal.butter(o, [lo / (SR / 2), hi / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def put(buf, t, x, g=1.0):
    i = int(t * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(len(buf), i + len(x)); buf[i:j] += x[:j - i] * g
def noise(sec): return rng.standard_normal(int(sec * SR))
def sneeze(pitch=1.0):
    a = noise(0.5); t = np.arange(len(a)) / SR
    inhale = np.zeros_like(a)
    for f0, w in [(700, 1), (1150, 0.7), (2400, 0.3)]: inhale += bp(a, f0 * pitch * 0.85, f0 * pitch * 1.3) * w
    inhale *= np.linspace(0, 1, len(a)) ** 1.5 * 0.6
    ch = noise(0.35); ch = bp(ch, 2200 * pitch, 7000) * env(len(ch), 0.005, 0.07) * 1.4
    tone = np.sin(2 * np.pi * 300 * pitch * np.arange(len(ch)) / SR) * env(len(ch), 0.003, 0.05) * 0.4
    return np.concatenate([inhale, ch + tone]), 0.5
def poof(big=1.0):
    n = noise(0.6 * big); t = np.arange(len(n)) / SR
    x = bp(n, 120, 1500) * env(len(n), 0.008, 0.12 * big) * 1.2 + np.sin(2 * np.pi * (220 - 140 * t / t[-1]) * t) * env(len(n), 0.004, 0.09) * 0.5
    return x
def sparkle(k=6):
    out = np.zeros(int(0.7 * SR))
    for i in range(k): f = 1800 + rng.random() * 2600; s = np.sin(2 * np.pi * f * np.arange(int(0.25 * SR)) / SR) * env(int(0.25 * SR), 0.002, 0.06); put(out, i * 0.06, s, 0.25)
    return out
def thud(): n = noise(0.3); return bp(n, 40, 300) * env(len(n), 0.003, 0.06) * 2 + np.sin(2 * np.pi * 70 * np.arange(len(n)) / SR) * env(len(n), 0.002, 0.08)
def clack(): n = noise(0.08); return bp(n, 1500, 6000) * env(len(n), 0.0005, 0.012) * 2
def whoosh(sec=1.2, up=True):
    n = noise(sec); t = np.linspace(0, 1, len(n)); x = np.zeros_like(n)
    for k in range(12): s = slice(k * len(n) // 12, (k + 1) * len(n) // 12); fc = 300 + 2500 * (t[s][0] if up else 1 - t[s][0]); x[s] = bp(n[s], fc, fc * 1.8)
    return x * np.sin(np.pi * t) * 0.8
def shimmer(sec):
    t = np.arange(int(sec * SR)) / SR; x = np.zeros_like(t)
    for f in [1568, 2093, 2637, 3136]: x += np.sin(2 * np.pi * f * t + rng.random() * 6) * (0.5 + 0.5 * np.sin(2 * np.pi * (3 + rng.random() * 4) * t))
    return x * np.sin(np.pi * t / sec) * 0.06
def tick(): n = int(0.09 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * 1320 * t) * env(n, 0.001, 0.025) * 0.5
sfx = np.zeros(N)
S = dict(sola1=0.35, broc=8.1, school=13.45, bridge=15.05, car=16.75, marko=39.62, ostap=53.45)
VOICE = os.path.exists('audio/voice.mp3')
for k, p in [('sola1', 1.45), ('broc', 1.45), ('marko', 1.25), ('ostap', 0.85)]: x, off = sneeze(p); put(sfx, S[k] - off, x, 0.9 if k != 'ostap' else 1.3)
if not VOICE:
    for k in ['school', 'bridge', 'car']: x, off = sneeze(1.45); put(sfx, S[k] - off, x, 0.8)
for t, b in [(0.55, 1.6), (8.25, 0.7), (13.95, 1.6), (15.55, 1.4), (17.95, 1.2), (39.8, 1.8)]: put(sfx, t, poof(b), 0.9)
for t in [0.75, 8.45, 14.15, 15.75, 18.15, 44.2, 45.3, 45.95, 46.6]: put(sfx, t, tick(), 1)
for t in [44.2, 45.3, 45.95, 46.6, 39.85]: put(sfx, t, sparkle(), 1)
put(sfx, 1.62, thud(), 0.7); put(sfx, 18.17, thud(), 1.0); put(sfx, 22.85, clack(), 1.0)
put(sfx, 11.85, whoosh(1.4), 0.6); put(sfx, 35.85, whoosh(0.9), 0.6); put(sfx, 53.5, whoosh(1.3), 0.8)
put(sfx, 28.2, shimmer(6.5), 1); put(sfx, 39.75, poof(2.5), 0.7)
# музика: легкий щипковий супровід (Karplus–Strong), I–V–vi–IV, 112 bpm
def pluck(f, sec=0.6):
    n = int(sec * SR); p = int(SR / f); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n): out[i] = buf[i % p]; buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out
mus = np.zeros(N); beat = 60 / 112
prog = [[261.6, 329.6, 392.0], [196.0, 246.9, 293.7], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6]]
cache = {}
def pk(f, s=0.6): key = (round(f, 1), s); cache.setdefault(key, pluck(f, s)); return cache[key]
t = 0.0; bar = 0
while t < DUR - 1.5:
    ch = prog[bar % 4]
    for b in range(4):
        tb = t + b * beat
        put(mus, tb, pk(ch[0] / 2, 0.9), 0.35)
        for k, f in enumerate([ch[(b + 1) % 3], ch[(b + 2) % 3] * 2]): put(mus, tb + beat * 0.5 * k, pk(f, 0.5), 0.18)
    t += 4 * beat; bar += 1
mus *= np.clip(np.minimum(np.arange(N) / (SR * 0.5), (DUR - 0.8 - np.arange(N) / SR) / 1.0), 0, 1)
# голос: озвучка з паузами на чихи (F = v + 1.0 до 38.62 с, v + 1.9 після)
voice = np.zeros(N)
if VOICE:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'audio/voice.mp3', '-ac', '1', '-ar', str(SR), 'audio/voice.wav'], check=True)
    with wave.open('audio/voice.wav') as w: v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    cut = int(38.62 * SR); put(voice, 1.0, v[:cut]); put(voice, 38.62 + 1.9, v[cut:])
    # дитячі чихи — з «Апчхи» оповідача, вище за тоном (замість синтезованих там, де чихає Соля)
duck = 1 - 0.55 * np.clip(signal.lfilter([1], [1, -0.9995], (np.abs(voice) > 0.02).astype(float)) * 0.0005, 0, 1)
mix = voice + sfx * 0.55 + mus * 0.22 * duck
mix = mix / max(1e-6, np.max(np.abs(mix))) * 0.89
with wave.open('audio/mix_raw.wav', 'w') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'audio/mix_raw.wav', '-af', 'acompressor=threshold=-20dB:ratio=3:attack=5:release=120,loudnorm=I=-14:TP=-1.0:LRA=3', '-ar', '48000', '-ac', '2', 'audio/mix.wav'], check=True)
print('голос:', 'так' if VOICE else 'НІ (лише SFX + музика)')
