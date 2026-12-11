# Вставляє паузи в голос (місце для дії) і зсуває таймінги слів.
import numpy as np, subprocess, json, wave
from raw_words import W
SR = 48000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, '<i2').astype(np.float32) / 32768
LEAD = 0.4
GAPS = {'класі.': 0.9, 'зуба.': 0.8, 'подаруночок.': 0.3, 'Навшпиньки.': 1.2, 'роботі.': 0.6, 'заснула.': 1.4, 'північ.': 0.6, 'забула.': 1.8, 'подушку…': 0.6, 'подарунок!': 0.8, 'фея!»': 0.5, 'клала».': 2.4}
cuts = []
for i, (w, s, e) in enumerate(W):
    if w in GAPS and not (w == 'заснула.' and i > 60):
        nxt = W[i + 1][1] if i + 1 < len(W) else e + 0.1; cuts.append(((e + nxt) / 2, GAPS[w]))
out = [np.zeros(int(LEAD * SR), np.float32)]; prev = 0; shift = []
fade = int(0.008 * SR)
for c, g in cuts:
    seg = x[int(prev * SR):int(c * SR)].copy(); seg[-fade:] *= np.linspace(1, 0, fade)
    if prev > 0: seg[:fade] *= np.linspace(0, 1, fade)
    out += [seg, np.zeros(int(g * SR), np.float32)]; prev = c
seg = x[int(prev * SR):].copy(); seg[:fade] *= np.linspace(0, 1, fade); out.append(seg)
y = np.concatenate(out)
g = np.ones(len(y)); tt = np.arange(len(y)) / SR; g *= 1 + (10 ** (6 / 20) - 1) * np.clip(np.minimum((tt - 16.2) / 0.1, (19.95 - tt) / 0.1), 0, 1); y = y * g
def sh(t): return t + LEAD + sum(g for c, g in cuts if t > c)
words = [{'w': w.strip('«»'), 's': round(sh(s), 3), 'e': round(sh(e), 3)} for w, s, e in W]
words = [{'w': w, 's': round(sh(s), 3), 'e': round(sh(e), 3)} for w, s, e in W]
json.dump(words, open('words.json', 'w'), ensure_ascii=False, indent=0)
with wave.open('voice.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
print('cuts', [(round(c, 2), g) for c, g in cuts]); print('len', len(y) / SR, 'words', len(words))
for w in words: print(w['w'], w['s'], w['e'])
