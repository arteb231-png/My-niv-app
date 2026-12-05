# word timings: proportional by letters within each phrase, then snapped to energy dips. usage: timing.py film_dir
import json, re, sys, wave, numpy as np
D = sys.argv[1].rstrip("/") + "/"
texts = ["Він закопав золото під найпотворнішим деревом у місті,", "і всі сміялися.",
         "Але грабіжники розкопали кожен гарний сад.", "А потворне дерево не чіпав ніхто."]
gaps = [0.10, 0.05, 0.24, 0.16]
V = set("аеєиіїоуюя")
t = 0; phrases = []; words = []
for i, (g, txt) in enumerate(zip(gaps, texts)):
    w = wave.open(D + f"audio/vo_{i}.wav"); sr = w.getframerate()
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    d = len(x) / sr; t += g; t0 = t; t += d
    hop = int(sr * 0.01); env = np.array([np.sqrt(np.mean(x[k:k + hop] ** 2)) for k in range(0, len(x) - hop, hop)])
    ws = txt.split(); wt = []
    for wd in ws:
        core = re.sub(r"[^\w']", "", wd.lower()); nv = sum(c in V for c in core)
        wt.append(nv * 1.0 + (len(core) - nv) * 0.42 + 0.15)
    a, b = 0.03, d - 0.05; s = sum(wt); c = a; bounds = [a]
    for x_ in wt[:-1]:
        c += (b - a) * x_ / s
        k = int(c / 0.01); lo, hi = max(1, k - 8), min(len(env) - 1, k + 8)   # snap to the quietest 10 ms within ±80 ms
        kk = lo + int(np.argmin(env[lo:hi])); bounds.append(kk * 0.01)
    bounds.append(b)
    for j, wd in enumerate(ws):
        words.append({"w": wd, "t0": round(t0 + bounds[j], 3), "t1": round(t0 + bounds[j + 1], 3)})
    phrases.append({"file": f"audio/vo_{i}.wav", "t0": round(t0, 3), "t1": round(t, 3), "text": txt})
DUR = round(t + 0.36, 2)
json.dump({"DUR": DUR, "phrases": phrases, "words": words}, open(D + "timing.json", "w"), ensure_ascii=False, indent=1)
print("DUR", DUR); [print(f"{w['t0']:6.2f} {w['t1']:6.2f} {w['w']}") for w in words]
