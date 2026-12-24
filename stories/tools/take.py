"""One continuous take of a script: the whole story in one call, then cut at the lines and re-spaced with the script's pauses.
usage: PY take.py <story> [speed]   (run from the engine root)"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from engine.audio import ffmpeg
from engine.voice import _speak, _store, _validate, MODEL
story = Path(sys.argv[1]); script = json.loads((story / "script.json").read_text())
lines = script["phrases"]; sr = 44100
raw = story / "take.mp3"; meta = story / "take.json"
if not raw.exists():
    text = "\n".join(" ".join(x for x in (p.get("tags", ""), p["text"]) if x) for p in lines)
    audio, words = _speak(text, script["voices"]["narrator"], MODEL, float(sys.argv[2]) if len(sys.argv) > 2 else 1.0)
    raw.write_bytes(audio); meta.write_text(json.dumps(words, ensure_ascii=False))
words = json.loads(meta.read_text())
x = np.frombuffer(subprocess.run([ffmpeg(), "-v", "error", "-i", str(raw), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4")
i, spans = 0, []
for p in lines:
    n = len(p["text"].split())
    spans.append(words[i:i + n]); i += n
assert i == len(words), (i, len(words))
env = np.sqrt(np.convolve(x.astype(float) ** 2, np.ones(441) / 441, "same"))
track, out, at = [], [], 0.0
for j, (p, ws) in enumerate(zip(lines, spans)):
    a = max(0, ws[0]["s"] - .08) if j == 0 else max(spans[j-1][-1]["e"] + .02, ws[0]["s"] - .08)
    lim = spans[j + 1][0]["s"] if j + 1 < len(lines) else len(x) / sr
    b = min(lim - .02, ws[-1]["e"] + .35)
    b = max(b, ws[-1]["e"])
    y = x[int(a * sr):int(b * sr)].copy()
    loud = np.nonzero(env[int(a * sr):int(b * sr)] > .004)[0]
    end = max(ws[-1]["e"] - a, (loud[-1] / sr if len(loud) else 0)) + .05
    y = y[:int(end * sr)]; f = np.linspace(0, 1, 441); y[:441] *= f; y[-441:] *= f[::-1]
    # Long breaths inside a line are shortened to script["gap"] seconds.
    cuts, most = [], float(script.get("gap", 9))
    hush = np.r_[False, env[int(a * sr):int(a * sr) + len(y)] < .008, False]
    edge = np.nonzero(np.diff(hush.astype(int)))[0].reshape(-1, 2) / sr
    for c, d in edge:
        if d - c > most and c > .05 and d < len(y) / sr - .1: cuts.append((c + most / 2, d - most / 2))
    for c, d in reversed(cuts):
        i0, i1 = int(c * sr), int(d * sr); f = np.linspace(0, 1, 220)
        y[i0 - 220:i0] *= f[::-1]; y[i1:i1 + 220] *= f; y = np.concatenate((y[:i0], y[i1:]))
    def g(v):
        v = max(0, v - a)
        return round(v - sum(max(0, min(v, d) - c) for c, d in cuts) + at, 3)
    for w in ws:
        ww = w["w"].strip("«»—!?.,:;…") or w["w"]
        out.append(dict(w=w["w"], s=g(w["s"]), e=g(w["e"]), who="narrator", line=p["id"], c=[[c, g(s), g(e)] for c, s, e in w["c"]]))
    track += [y, np.zeros(int(float(p.get("pause", .25)) * sr), "f4")]
    at += (len(track[-1]) + len(track[-2])) / sr
out = [w for w in out if any(ch.isalnum() for ch in w["w"])]
for w in out:
    w["w"] = w["w"].strip("«»")
mp3 = subprocess.run([ffmpeg(), "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-b:a", "192k", "-f", "mp3", "-"], input=np.concatenate(track).astype("<f4").tobytes(), capture_output=True, check=True).stdout
_store(story, mp3, _validate(out))
print("length", round(at, 2))
line = None
for w in out:
    if w["line"] != line: line = w["line"]; print(f"\n{line:9}", end="")
    print(f"{w['w']}@{w['s']:.2f}", end=" ")
print()
