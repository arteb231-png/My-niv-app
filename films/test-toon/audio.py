"""Звук для тестового ролика: музична підкладка + ефекти на кожну фізичну дію.
Озвучення немає (демо). Гучність нормалізує ffmpeg loudnorm до -14 LUFS у build.sh.
python3 audio.py out.wav
"""
import sys, wave
import numpy as np

SR = 48000
DUR = 8.0
N = int(SR * DUR)
rng = np.random.default_rng(1)
t = np.arange(N) / SR
mix = np.zeros(N)


def env(n, a=0.005, d=0.3):
    x = np.arange(n) / SR
    return np.minimum(1, x / a) * np.exp(-x / d)


def add(a, b):
    n = max(len(a), len(b)); out = np.zeros(n); out[:len(a)] += a; out[:len(b)] += b
    return out


def place(sig, at, gain=1.0):
    i = int(at * SR)
    j = min(N, i + len(sig))
    mix[i:j] += sig[: j - i] * gain


def tone(f, dur, d=0.25, kind='sine'):
    n = int(dur * SR); x = np.arange(n) / SR
    w = np.sin(2 * np.pi * f * x) if kind == 'sine' else np.sign(np.sin(2 * np.pi * f * x)) * 0.5
    return w * env(n, 0.004, d)


def noise(dur, d=0.2):
    n = int(dur * SR)
    return rng.standard_normal(n) * env(n, 0.003, d)


def lowpass(x, k):
    return np.convolve(x, np.ones(k) / k, mode='same')


# --- музика: легке «піцикато» в до-мажорі, 132 bpm (-20 dB під майбутнім голосом) ---
beat = 60 / 132
notes = [60, 64, 67, 72, 67, 64, 62, 65, 69, 74, 69, 65]
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
for k in range(int(DUR / (beat / 2))):
    m = notes[k % len(notes)] + (0 if k < 24 else 2 if 24 <= k < 36 else 0)
    s = add(tone(midi(m), 0.4, 0.12), 0.3 * tone(midi(m) * 2, 0.3, 0.06))
    place(s, k * beat / 2, 0.10)
for k in range(int(DUR / beat)):  # бас
    place(tone(midi([36, 36, 41, 43][(k // 2) % 4]), 0.5, 0.2), k * beat, 0.16)

# --- ефекти (виступають над підкладкою) ---
# свист підкидання 0.95
n = int(0.4 * SR); x = np.arange(n) / SR
wh = rng.standard_normal(n) * np.sin(np.pi * x / 0.4) ** 2
wh = wh - lowpass(wh, 6)
place(wh * np.sin(2 * np.pi * (300 + 900 * x / 0.4) * x) * 0.5, 0.92, 0.5)
# шльоп об стелю 2.0
place(add(lowpass(noise(0.25, 0.06), 8) * 1.6, tone(110, 0.25, 0.08)), 2.0, 0.9)
# скрип лампи
n = int(0.6 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (900 + 200 * np.sin(2 * np.pi * 3 * x)) * x) * np.exp(-x / 0.25) * 0.12, 2.08)
# цокання годинника (наплив часу) 3.85–5.3, прискорюється
tt = 3.85
while tt < 5.3:
    place(add(tone(2400, 0.03, 0.008), 0.5 * noise(0.02, 0.004)), tt, 0.35)
    tt += max(0.05, 0.22 - (tt - 3.85) * 0.12)
# постукування ногою 4.35–4.75
for k in range(3):
    place(add(lowpass(noise(0.06, 0.02), 20), tone(140, 0.06, 0.02)), 4.38 + k * 0.13, 0.5)
# стрибок «боїнг» 4.8 і приземлення 5.25
n = int(0.35 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (220 + 500 * x) * x) * env(n, 0.005, 0.15), 4.78, 0.45)
place(add(lowpass(noise(0.2, 0.05), 25) * 1.5, tone(70, 0.25, 0.1)), 5.25, 0.8)
# позіх 5.3
n = int(0.5 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (330 - 140 * x) * x) * np.sin(np.pi * x / 0.5) * 0.18, 5.3)
# відклеюється 5.85 (чвак)
place(lowpass(noise(0.15, 0.05), 4) * 0.8, 5.85, 0.6)
# свист падіння 6.0–6.6
n = int(0.6 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (1400 - 1000 * x / 0.6) * x) * np.sin(np.pi * x / 0.6) * 0.25, 6.0)
# ляп на голову 6.6 — кульмінація
place(add(lowpass(noise(0.3, 0.08), 6) * 2.0, tone(90, 0.35, 0.12) * 1.2), 6.6, 1.0)
# «дзинь» перемоги 7.3
for k, m in enumerate([72, 76, 79, 84]):
    place(add(tone(midi(m), 0.6, 0.25), 0.3 * tone(midi(m) * 3, 0.4, 0.1)), 7.3 + k * 0.07, 0.3)

mix = np.tanh(mix * 1.3) / 1.3  # м'який лімітер
st = np.stack([mix, mix * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'audio.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
