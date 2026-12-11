# Вставляє паузи в голос (місце для дії й стуку) і зсуває таймінги слів. Паузи — за індексом слова.
import numpy as np, subprocess, json, wave
from raw_words import W
SR = 48000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, '<i2').astype(np.float32) / 32768
LEAD = 1.3                                                                 # хук: справжній стук до першого слова
IDX = {w: i for i, (w, s, e) in enumerate(W)}
GAPS = {2: 1.0, 13: 1.8, 18: 0.8, 33: 0.8, 48: 1.6, 52: 2.0, 55: 0.4, 58: 0.8, 62: 0.5, 67: 1.2, 74: 0.4, 82: 3.0}
cuts = []
for i, g in sorted(GAPS.items()):
    e = W[i][2]; nxt = W[i + 1][1]; cuts.append(((e + nxt) / 2, g))
out = [np.zeros(int(LEAD * SR), np.float32)]; prev = 0; fade = int(0.008 * SR)
for c, g in cuts:
    seg = x[int(prev * SR):int(c * SR)].copy(); seg[-fade:] *= np.linspace(1, 0, fade)
    if prev > 0: seg[:fade] *= np.linspace(0, 1, fade)
    out += [seg, np.zeros(int(g * SR), np.float32)]; prev = c
seg = x[int(prev * SR):].copy(); seg[:fade] *= np.linspace(0, 1, fade); out.append(seg)
y = np.concatenate(out)
def sh(t): return t + LEAD + sum(g for c, g in cuts if t > c)
words = [{'w': w, 's': round(sh(s), 3), 'e': round(sh(e), 3)} for w, s, e in W]
json.dump(words, open('words.json', 'w'), ensure_ascii=False, indent=0)
with wave.open('voice.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
print('len', round(len(y) / SR, 2), 'words', len(words))
for i, w in enumerate(words): print(i, w['w'], w['s'], w['e'])
