# Стискає паузи озвучки (> 0,18 с → 0,13 с) і перераховує пословні таймінги.
import json, re, sys, wave
import numpy as np
src, sil, words_in, out_wav, out_json = sys.argv[1:6]
w = wave.open(src); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
pairs = re.findall(r'silence_start: ([\d.]+)\s+silence_end: ([\d.]+)', open(sil).read())
KEEP = 0.13
cuts = []  # (a, b) відрізки до видалення
for s, e in pairs:
    s, e = float(s), float(e)
    if e - s > KEEP + 0.02 and e < len(x) / sr - 0.05:
        m = (s + e) / 2
        cuts.append((m - (e - s - KEEP) / 2, m + (e - s - KEEP) / 2))
segs, t = [], 0.0
for a, b in cuts:
    segs.append((t, a)); t = b
segs.append((t, len(x) / sr))
fade = int(0.006 * sr)
out = []
for a, b in segs:
    y = x[int(a * sr):int(b * sr)].copy()
    if len(y) > 2 * fade:
        y[:fade] *= np.linspace(0, 1, fade); y[-fade:] *= np.linspace(1, 0, fade)
    out.append(y)
y = np.concatenate(out)
wo = wave.open(out_wav, 'wb'); wo.setnchannels(1); wo.setsampwidth(2); wo.setframerate(sr)
wo.writeframes(np.clip(y, -32768, 32767).astype(np.int16).tobytes()); wo.close()

def remap(tt):
    shift = 0.0
    for a, b in cuts:
        if tt >= b: shift += b - a
        elif tt > a: return a - shift
    return tt - shift

W = [dict(text=v['text'], start=round(remap(v['start']), 3), end=round(remap(v['end']), 3))
     for v in json.load(open(words_in))['words'] if v.get('type', 'word') == 'word' and not v['text'].startswith('[') and v['text'] != '—']
json.dump(dict(duration=round(len(y) / sr, 3), words=W), open(out_json, 'w'), ensure_ascii=False, indent=0)
print('cuts', len(cuts), 'duration', round(len(y) / sr, 2), 'words', len(W), 'last', W[-1])
