#!/usr/bin/env python3
"""Tighten narration pauses to 0.18 s (STYLE §9: no pause > 0.25 s) and remap word timings."""
import json, re, subprocess, numpy as np, wave
SR = 48000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'audio/voice_raw.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.float32).copy()
log = subprocess.run(['ffmpeg', '-nostats', '-i', 'audio/voice_raw.mp3', '-af', 'silencedetect=n=-38dB:d=0.1', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
KEEP = 0.18; cuts = []  # (old_start, old_end) removed
for s, e in zip(st, en):
    if e - s > KEEP + 0.02:
        m = (s + e) / 2; cuts.append((m - (e - s - KEEP) / 2, m + (e - s - KEEP) / 2))
def remap(t):
    return t - sum(min(max(t - c0, 0), c1 - c0) for c0, c1 in cuts)
keep = np.ones(len(a), bool)
for c0, c1 in cuts: keep[int(c0 * SR):int(c1 * SR)] = False
# 5 ms crossfade-ish: just apply short fades around cut points by smoothing is overkill; cuts are in silence.
b = a[keep]
with wave.open('audio/voice.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(b, -1, 1) * 32767).astype(np.int16).tobytes())
words = json.load(open('audio/words_raw.json'))
words = words['words'] if isinstance(words, dict) else words
out = []; inside = False
for w in words:
    if w.get('type', 'word') != 'word' or w['text'] == '—': continue
    t = w['text']
    if t.startswith('['): inside = True
    if not inside: out.append(dict(text=t, start=round(remap(w['start']), 3), end=round(remap(w['end']), 3)))
    if t.endswith(']'): inside = False
json.dump(out, open('audio/words.json', 'w'), ensure_ascii=False, indent=0)
TEMPO = 1.05  # keeps the film within 55–66 s (STYLE §1); 4.98 syllables/s
import os
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'audio/voice.wav', '-af', f'atempo={TEMPO}', 'audio/voice_t.wav'], check=True); os.replace('audio/voice_t.wav', 'audio/voice.wav')
for w in out: w['start'] = round(w['start'] / TEMPO, 3); w['end'] = round(w['end'] / TEMPO, 3)
json.dump(out, open('audio/words.json', 'w'), ensure_ascii=False, indent=0)
b = b[:int(len(b) / TEMPO)]
print('new duration', round(len(b) / SR, 2), 's; cuts', len(cuts), '; last word ends', out[-1]['end'])
