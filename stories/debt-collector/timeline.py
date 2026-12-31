"""Lines -> one voice track, word times and the start of every sequence. Run it after voice.py."""

import json
import subprocess
from pathlib import Path

import numpy as np

from script import FILM

HERE = Path(__file__).parent
SR = 48000
LEAD = 0.35  # a breath of picture before the first word of a sequence
CALM = {"sam": 1.0, "midnight": 1.0, "ridge": 1.05}
GAP = 0.34  # the longest silence kept inside a line of a quick sequence


def load(i, tempo, squeeze):
    d = json.loads((HERE / "voice" / f"{i}.json").read_text())
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(HERE / "voice" / f"{i}.mp3"), "-af", f"atempo={tempo}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, "<f4").copy()
    W = [dict(w=w["w"], s=w["s"] / tempo, e=w["e"] / tempo, c=[[c, a / tempo, b / tempo] for c, a, b in w["c"]]) for w in d["words"]]
    a, b = max(0, W[0]["s"] - 0.05), min(len(x) / SR, W[-1]["e"] + 0.2)
    parts, cut, at = [], 0.0, a
    env = np.abs(x)
    for p, q in zip(W, W[1:]):
        hole = q["s"] - p["e"]
        if squeeze and hole > GAP + 0.06:  # cut out of the quietest middle of the silence
            drop = hole - GAP
            m = (p["e"] + 0.12, q["s"] - 0.1)
            if m[1] - m[0] > drop + 0.02:
                u = m[0] + (m[1] - m[0] - drop) / 2
                i0, i1 = int(u * SR), int((u + drop) * SR)
                if env[i0:i1].max() < 0.12 * env.max():
                    parts.append((at, u))
                    at = u + drop
    parts.append((at, b))
    out, shift, T = [], 0.0, []
    for u, v in parts:
        y = x[int(u * SR):int(v * SR)].copy()
        n = min(len(y) // 2, SR // 200)
        y[:n] *= np.linspace(0, 1, n)
        y[-n:] *= np.linspace(1, 0, n)
        T.append((u, v, shift))
        shift += v - u
        out.append(y)
    y = np.concatenate(out)

    def move(t):
        for u, v, s in T:
            if t <= v:
                return s + max(0.0, t - u)
        return shift
    words = [dict(w=w["w"], s=move(w["s"]), e=max(move(w["s"]) + 0.03, move(w["e"])), c=[[c, move(p), move(q)] for c, p, q in w["c"]]) for w in W]
    loud = np.sqrt(np.mean(y[env[int(a * SR):][: len(y)] > 0.02] ** 2)) if len(y) else 1
    return y * (0.105 / max(loud, 1e-4)), words, d["who"]


def build():
    t, track, words, seqs, lines = 0.0, [], [], [], {}
    for name, q in FILM:
        start = t
        t += LEAD
        for i, who, _, pause, *_ in q:
            tempo = CALM.get(name, 1.1 if who == "narrator" else 1.05)
            y, W, _ = load(i, tempo, name not in ("sam", "midnight"))
            track.append((t, y, who))
            for w in W:
                words.append(dict(w=w["w"], s=round(t + w["s"], 3), e=round(t + w["e"], 3), who=who, line=i, c=[[c, round(t + a, 3), round(t + b, 3)] for c, a, b in w["c"]]))
            lines[i] = [round(t + W[0]["s"], 3), round(t + W[-1]["e"], 3), who]
            t += len(y) / SR + pause
        t = np.ceil(t * 30) / 30
        seqs.append([name, round(start, 4), round(t, 4)])
    x = np.zeros(int(t * SR) + SR, "f4")
    for at, y, who in track:
        i = int(at * SR)
        x[i:i + len(y)] += y
    x = np.tanh(x * 1.1) / 1.1
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "192k", str(HERE / "voice.mp3")], input=x.astype("<f4").tobytes(), check=True)
    (HERE / "words.json").write_text("[\n" + ",\n".join(json.dumps(w) for w in words) + "\n]\n")
    (HERE / "times.json").write_text(json.dumps(dict(length=round(float(t), 4), seqs=seqs, lines=lines), indent=0))
    return t, seqs


if __name__ == "__main__":
    t, seqs = build()
    print("film", round(t, 1), f"= {int(t // 60)}:{t % 60:04.1f}", *[f"{n} {b - a:.1f}" for n, a, b in seqs], sep="\n")
