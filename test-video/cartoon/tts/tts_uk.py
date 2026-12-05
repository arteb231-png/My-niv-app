# Piper uk_UA (text phonemes) run directly with onnxruntime. usage: tts_uk.py lines.json outdir sid length_scale
import sys, json, wave, numpy as np, onnxruntime as ort
import os
M = os.environ.get("PIPER_UK", os.path.expanduser("~/models/vits-piper-uk_UA-ukrainian_tts-medium")) + "/"
tok = {}
for l in open(M + "tokens.txt", encoding="utf-8"):
    l = l.rstrip("\n"); 
    if not l: continue
    ch, i = l.rsplit(" ", 1); tok[ch if ch else " "] = int(i)
sess = ort.InferenceSession(M + "uk_UA-ukrainian_tts-medium.onnx", providers=["CPUExecutionProvider"])
lines = json.load(open(sys.argv[1])); out = sys.argv[2]; sid = int(sys.argv[3]); ls = float(sys.argv[4])
res = []
for i, ln in enumerate(lines):
    ids = [tok["^"], tok["_"]]
    for ch in ln.lower():
        if ch in tok: ids += [tok[ch], tok["_"]]
        else: print("skip", repr(ch), file=sys.stderr)
    ids.append(tok["$"])
    x = sess.run(None, {"input": np.array([ids], np.int64), "input_lengths": np.array([len(ids)], np.int64),
                        "scales": np.array([0.5, ls, 0.7], np.float32), "sid": np.array([sid], np.int64)})[0].squeeze()
    idx = np.where(np.abs(x) > 0.01)[0]
    x = x[max(0, idx[0] - 150): idx[-1] + 300]
    fn = f"{out}/s{sid}_{i}.wav"
    with wave.open(fn, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    res.append({"i": i, "text": ln, "dur": round(len(x) / 22050, 3), "file": fn})
print(json.dumps(res, ensure_ascii=False))
