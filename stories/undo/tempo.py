"""Після `engine voice`: пришвидшує голос без зміни висоти й перераховує час слів. python tempo.py [k]"""
import json, subprocess, sys
from pathlib import Path
here = Path(__file__).parent
k = float(sys.argv[1]) if len(sys.argv) > 1 else 1.15
src, slow = here / "voice.mp3", here / ".cache" / "voice_slow.mp3"
words = json.loads((here / "words.json").read_text())
slow.write_bytes(src.read_bytes())
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(slow), "-af", f"atempo={k},apad=pad_dur=0.45,loudnorm=I=-16:TP=-1.5", "-ar", "44100", "-b:a", "192k", str(src)], check=True)
for w in words:
    w["s"], w["e"] = round(w["s"] / k, 3), round(w["e"] / k, 3)
    w["c"] = [[c, round(a / k, 3), round(b / k, 3)] for c, a, b in w["c"]]
(here / "words.json").write_text("[\n" + ",\n".join(json.dumps(w, ensure_ascii=False) for w in words) + "\n]\n")
