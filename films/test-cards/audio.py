"""Звук для тесту «Гарбуз» (STYLE3): музична підкладка + ефекти на кожну фізичну дію.
Озвучення немає (демо). Гучність нормалізує ffmpeg loudnorm до -14 LUFS у build.sh.
python3 audio.py out.wav
"""
import sys, wave
import numpy as np

SR = 48000
DUR = 10.0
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

# --- ефекти: звук на кожну фізичну дію ---
# кочення гарбуза 0–1.2 (гуркіт) + кректання
n = int(1.2 * SR); x = np.arange(n) / SR
place(lowpass(rng.standard_normal(n), 60) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * x)) * np.sin(np.pi * x / 1.2), 0.0, 1.2)
place(np.sin(2 * np.pi * (180 + 20 * np.sin(2 * np.pi * 9 * np.arange(int(0.4 * SR)) / SR)) * np.arange(int(0.4 * SR)) / SR) * env(int(0.4 * SR), 0.02, 0.2) * 0.25, 0.05)
# гуп на ваги 1.2
place(add(lowpass(noise(0.25, 0.06), 10) * 1.4, tone(80, 0.3, 0.1)), 1.2, 0.9)
# «біп» табло на кожне число
for at, f in [(1.6, 880), (2.15, 988), (2.75, 1320)]:
    place(add(tone(f, 0.12, 0.05, 'square'), tone(f * 2, 0.08, 0.03)), at, 0.25)
# скрип пружини 2.75–3.3
n = int(0.55 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (500 + 300 * x + 60 * np.sin(2 * np.pi * 18 * x)) * x) * np.sin(np.pi * x / 0.55) * 0.22, 2.75)
# ПРУЖИНА 3.3: «бо-о-оїнг» + вибух пилу (кульмінація, над усім)
n = int(0.9 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (120 + 900 * x * np.exp(-x * 2)) * x + 6 * np.sin(2 * np.pi * 9 * x) * np.exp(-x * 3)) * np.exp(-x / 0.35), 3.3, 0.9)
place(add(lowpass(noise(0.9, 0.3), 5) * 2.2, tone(55, 0.6, 0.25) * 1.5), 3.3, 1.0)
# свист польоту вгору 3.4–5.3 і вниз 5.3–6.9
n = int(1.9 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (400 + 700 * x / 1.9) * x) * np.sin(np.pi * x / 1.9) * 0.12, 3.4)
n = int(1.6 * SR); x = np.arange(n) / SR
place(np.sin(2 * np.pi * (1500 - 900 * x / 1.6) * x) * (x / 1.6) * 0.22, 5.3)
# птахи 4.6
for k in range(3):
    n = int(0.12 * SR); x = np.arange(n) / SR
    place(np.sin(2 * np.pi * (2600 + 1200 * np.sin(2 * np.pi * 25 * x)) * x) * env(n, 0.005, 0.05) * 0.12, 4.6 + k * 0.16)
# кроки бігу 5.95–6.45
for k in range(5):
    place(add(lowpass(noise(0.06, 0.02), 25), tone(120, 0.05, 0.02)), 5.95 + k * 0.1, 0.5)
# ловля 6.9: ляп + стогін
place(add(lowpass(noise(0.35, 0.08), 6) * 2.0, tone(70, 0.4, 0.15) * 1.3), 6.9, 1.0)
# рахунок табло 7.45–9.0 (тікання) і «дзинь» на 380
tt = 7.45
while tt < 9.0:
    place(tone(1800, 0.03, 0.01), tt, 0.18); tt += 0.07
for k, m in enumerate([72, 76, 79, 84]):
    place(add(tone(midi(m), 0.6, 0.25), 0.3 * tone(midi(m) * 3, 0.4, 0.1)), 9.0 + k * 0.07, 0.3)

mix = np.tanh(mix * 1.3) / 1.3  # м'який лімітер
st = np.stack([mix, mix * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'audio.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
