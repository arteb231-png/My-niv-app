"""Після `engine voice`: пришвидшує голос у 1,17 раза без зміни висоти, додає паузи перед репліками й перераховує час слів."""
import json, subprocess
from pathlib import Path
import numpy as np
here = Path(__file__).parent
K, SR, L = 1.17, 44100, 1131 / 30
GAPS = {"oper": 0.35, "ding": 0.35, "end": 0.75}  # секунд тиші перед реплікою
src, slow, words = here / "voice.mp3", here / ".cache" / "voice_slow.mp3", here / "words.json"
keep = here / ".cache" / "words_slow.json"
if not slow.exists():
    slow.write_bytes(src.read_bytes()); keep.write_bytes(words.read_bytes())
rows = json.loads(keep.read_text())
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(slow), "-af", f"atempo={K}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4")
out, last, add, line = [], 0, 0.0, None
for w in rows:
    if w["line"] != line:
        line = w["line"]
        if line in GAPS:
            cut = round((w["s"] / K - 0.045) * SR)
            out += [x[last:cut], np.zeros(round(GAPS[line] * SR), "f4")]
            last, add = cut, add + GAPS[line]
    f = lambda q: round(q / K + add, 3)  # noqa: E731
    w["s"], w["e"], w["c"] = f(w["s"]), f(w["e"]), [[c, f(a), f(b)] for c, a, b in w["c"]]
out = np.concatenate(out + [x[last:]])
out = np.concatenate((out, np.zeros(max(0, round(L * SR) - len(out)), "f4")))[: round(L * SR)]
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5", "-ar", str(SR), "-b:a", "192k", str(src)], input=out.astype("<f4").tobytes(), check=True)
words.write_text("[\n" + ",\n".join(json.dumps(w, ensure_ascii=False) for w in rows) + "\n]\n")
