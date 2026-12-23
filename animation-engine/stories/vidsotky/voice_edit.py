"""Cut the narration into phrases, level them, set the pauses the story needs -> voice.mp3 and words.json."""
import json, subprocess
from pathlib import Path
import numpy as np
here = Path(__file__).parent
SR = 44100
# pause after each phrase, in seconds, and what the phrase is: n normal, w whisper, s shout
PLAN = """.22n .30n .16n .18n .30n .10n .20n .32n .38n .92n .26n .30n .12n .30n .12n .34n .16n .24n .42n .28w .16n .26n .24w .36n 1.20w
.16n .20n .22n .70n .55w .28s .28s .12n .16n .12n .52n .34n .52n .24n .70n .28w .90w""".split()
SPEED, START = dict(n=1.10, w=1.05, s=1.08), 0.08


def sound(path, *extra):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), *extra, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
    return np.frombuffer(raw, "<f4").astype(float)


def phrases(words):
    out, cur = [], []
    for w in words:
        cur.append(w)
        if w["w"][-1] in ".!?»:" and not (w["w"] == "Навіть"):
            out.append(cur)
            cur = []
    return out + ([cur] if cur else [])


a = sound(here / "voice_take.mp3")
hop = SR // 200
env = np.sqrt(np.convolve(a * a, np.ones(4 * hop) / (4 * hop), "same")[::hop])
ph = phrases(json.loads((here / "take.json").read_text(encoding="utf-8")))
assert len(ph) == len(PLAN), (len(ph), len(PLAN), [" ".join(w["w"] for w in p) for p in ph])
edges = []
for i, p in enumerate(ph):  # where the voice really starts and stops
    lo = (ph[i - 1][-1]["e"] + p[0]["s"]) / 2 - 0.05 if i else 0
    hi = (p[-1]["e"] + ph[i + 1][0]["s"]) / 2 + 0.05 if i + 1 < len(ph) else len(a) / SR
    e = env[int(lo * 200) : int(hi * 200)]
    on = np.flatnonzero(e > max(e.max() * 10 ** (-30 / 20), 0.0009))
    edges.append((max(lo, lo + on[0] / 200 - 0.03), min(hi, lo + on[-1] / 200 + 0.07)))
out, words, t = [np.zeros(int(START * SR))], [], START
for (s, e), p, plan in zip(edges, ph, PLAN):
    gap, kind = float(plan[:-1]), plan[-1]
    seg = a[int(s * SR) : int(e * SR)].copy()
    f = min(len(seg) // 2, int(0.012 * SR))
    seg[:f] *= np.linspace(0, 1, f)
    seg[-f:] *= np.linspace(1, 0, f)
    loud = np.sqrt(np.mean(np.sort(seg**2)[len(seg) // 2 :]))
    want = 10 ** ({"n": -17.0, "w": -22.5, "s": -14.5}[kind] / 20)
    seg *= (want / loud) ** (0.85 if kind != "w" else 0.95)
    tmp = here / ".cache/seg.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"rubberband=tempo={SPEED[kind]}:formant=preserved", str(tmp)], input=seg.astype("<f4").tobytes(), check=True)
    seg = sound(tmp)
    for w in p:
        words.append(dict(w=w["w"], s=round(t + max(0, w["s"] - s) / SPEED[kind], 3), e=round(t + min(e - s, w["e"] - s) / SPEED[kind], 3)))
    out += [seg, np.zeros(int(gap * SR))]
    t += len(seg) / SR + int(gap * SR) / SR
    print(f"{words[-len(p)]['s']:6.2f}-{words[-1]['e']:6.2f}  {' '.join(w['w'] for w in p)}")
v = np.concatenate(out)
for x, y in zip(words, words[1:]):
    x["e"] = min(x["e"], y["s"])
(here / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1), encoding="utf-8")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af",
    "highpass=f=70,acompressor=threshold=-22dB:ratio=2.6:attack=6:release=120:makeup=2,alimiter=limit=0.8:level=false", "-b:a", "192k", str(here / "voice.mp3")], input=v.astype("<f4").tobytes(), check=True)
print("length", round(len(v) / SR, 3), "s")
