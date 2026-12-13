# Голос: дубль A → паузи між словами ≤ KEEP, темп ×TEMPO, перерахунок таймінгів слів.
import json, subprocess, numpy as np, wave
SR = 48000; KEEP = 0.15; TEMPO = 1.06; LEAD = 0.05
W = json.load(open('words-orig.json'))
x = subprocess.run(['ffmpeg', '-v', 'error', '-i', '../audio/golos-dubl-A.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
x = np.frombuffer(x, np.float32)
# тиші за енергією (вікно 10 мс, поріг −40 dBFS) довші за KEEP → скорочуємо до KEEP
hop = SR // 100
rms = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, 'same'))[::hop]
quiet = 20 * np.log10(rms + 1e-9) < -40
cuts = []; a = 0.0; i = 0; n = len(quiet)
while i < n:
    if quiet[i]:
        j = i
        while j < n and quiet[j]: j += 1
        t0, t1 = i / 100, j / 100
        if t1 - t0 > KEEP and t0 > 0.05:
            cuts.append((a, t0 + KEEP / 2)); a = t1 - KEEP / 2
        i = j
    else: i += 1
cuts.append((a, min(len(x) / SR, W[-1]['end'] + 0.3)))
# стартова тиша
if quiet[0]:
    k = 0
    while quiet[k]: k += 1
    cuts[0] = (max(0, k / 100 - 0.02), cuts[0][1])
F = int(0.004 * SR); out = [np.zeros(int(LEAD * SR * TEMPO), np.float32)]
for s, e in cuts:
    seg = x[int(s * SR):int(e * SR)].copy()
    seg[:F] *= np.linspace(0, 1, F); seg[-F:] *= np.linspace(1, 0, F)
    out.append(seg)
y = np.concatenate(out)
def mapt(t):  # вихідний час → час після вирізань (до темпу)
    acc = LEAD * TEMPO
    for s, e in cuts:
        if t <= e: return acc + max(0, t - s)
        acc += e - s
    return acc
for w in W: w['start'] = round(mapt(w['start']) / TEMPO, 3); w['end'] = round(mapt(w['end']) / TEMPO, 3)
json.dump(W, open('words.json', 'w'), ensure_ascii=False, indent=0)
with wave.open('/tmp/claude-0/s/780692664435/scratchpad/cut.wav', 'wb') as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/claude-0/s/780692664435/scratchpad/cut.wav', '-af', f'atempo={TEMPO}', '-ar', str(SR), '../audio/golos-A-final.wav'], check=True)
print(len(cuts), 'segments; voice end', W[-1]['end'], 'len', len(y) / SR / TEMPO)
