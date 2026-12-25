"""Tempo of the recorded lines, done once before directing: python stories/syr/pace.py (after `engine voice`).

A chase has no room for silence: gaps inside a line shrink to a breath, every speaker is tightened, baba Paraska sounds older.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
from engine.audio import ffmpeg  # noqa: E402
from engine.voice import _validate  # noqa: E402

SR = 44100
TEMPO = dict(narrator=1.2, baba=1.22, policai=1.2, sylach=1.1)
PITCH = dict(baba=0.93)
GAP = 0.09


def dense(part):
    """The line without long silences, and where every old moment has gone."""
    h = SR // 200
    loud = np.array([np.abs(part[i : i + h]).max() for i in range(0, len(part), h)])
    quiet = loud < 0.035 * loud.max()
    keep, i = np.ones(len(part), bool), 0
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j]:
            j += 1
        spare = (j - i) * h - int(GAP * SR)
        if j > i and spare > 0:
            a = i * h + int(GAP * SR / 2) if i else 0
            keep[a : a + spare + (0 if i else int(GAP * SR * 0.7))] = False
        i = max(j, i + 1)
    gone = np.r_[0, np.cumsum(keep)] / SR
    return part[keep], lambda x: float(np.interp(x, np.arange(len(gone)) / SR, gone))


raw = HERE / "voice_raw.mp3"
if not raw.exists() or "--new" in sys.argv:
    (HERE / "voice.mp3").replace(raw)
    (HERE / "words.json").replace(HERE / "words_raw.json")
words = json.loads((HERE / "words_raw.json").read_text(encoding="utf-8"))
script = json.loads((HERE / "script.json").read_text(encoding="utf-8"))["phrases"]
run = lambda args, data=None: subprocess.run([ffmpeg(), "-v", "error", *args], input=data, capture_output=True, check=True).stdout
x = np.frombuffer(run(["-i", str(raw), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]), "<f4")
track, out, at = [], [], 0.0
for p in script:
    line = [w for w in words if w["line"] == p["id"] and any(c.isalnum() for c in w["w"])]
    a, b = max(0.0, line[0]["s"] - 0.05), line[-1]["e"] + 0.12
    part, kept = dense(x[int(a * SR) : int(b * SR)].copy())
    k, f = p.get("tempo", TEMPO[p["speaker"]]), PITCH.get(p["speaker"], 1.0)
    n = SR // 100
    part[:n] *= np.linspace(0, 1, n)
    part[-n:] *= np.linspace(1, 0, n)
    y = np.frombuffer(run(["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"rubberband=tempo={k}:pitch={f}:formant=shifted:pitchq=quality", "-f", "f32le", "-"], part.tobytes()), "<f4").copy()
    want = round(len(part) / k)
    y = np.pad(y, (0, max(0, want - len(y))))[:want]
    move = lambda t: round(kept(t - a) / k + at, 3)
    for w in line:
        out.append({**w, "s": max(0.0, move(w["s"])), "e": move(w["e"]), "c": [[c, move(s), move(e)] for c, s, e in w["c"]]})
    pause = np.zeros(int(SR * max(0.0, p["pause"] - 0.0)), "f4")
    track += [y, pause]
    at += (len(y) + len(pause)) / SR
(HERE / "voice.mp3").write_bytes(run(["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "192k", "-f", "mp3", "-"], np.concatenate(track).astype("<f4").tobytes()))
(HERE / "words.json").write_text(json.dumps(_validate(out), ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(out)} words through {out[-1]['e']:.2f} s")
