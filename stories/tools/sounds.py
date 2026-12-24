"""Music and effects from ElevenLabs. usage: PY sounds.py <story> ; reads sounds.json, keeps finished files."""
import json, sys, subprocess, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
story = Path(sys.argv[1]); d = json.loads((story / "sounds.json").read_text()); (story / "sfx").mkdir(exist_ok=True)
def ask(path, body, out, tries=8):
    if out.exists(): return f"kept {out.name}"
    r = subprocess.run(["curl", "-sS", "-w", "%{http_code}", "-o", str(out) + ".part", "-X", "POST", "https://api.elevenlabs.io/v1/" + path, "-H", "Content-Type: application/json", "-d", json.dumps(body)], capture_output=True, text=True)
    part = Path(str(out) + ".part")
    if r.stdout == "429" and tries:
        time.sleep(2.5)
        return ask(path, body, out, tries - 1)
    if r.stdout != "200": return f"FAIL {out.name} {r.stdout} {part.read_text(errors='replace')[:90] if part.exists() else r.stderr}"
    part.replace(out); return f"ok {out.name} {out.stat().st_size}"
jobs = [("sound-generation?output_format=mp3_44100_192", dict(text=v[0], duration_seconds=v[1], prompt_influence=v[2] if len(v) > 2 else .45, **(dict(loop=True) if len(v) > 3 else {})), story / "sfx" / f"{k}.mp3") for k, v in d["sfx"].items()]
m = d["music"]
jobs.append(("music?output_format=mp3_44100_192", dict(composition_plan=dict(positive_global_styles=m["style"], negative_global_styles=m["avoid"], sections=[dict(section_name=n, duration_ms=ms, positive_local_styles=p, negative_local_styles=[], lines=[]) for n, ms, p in m["sections"]])), story / "music.mp3"))
with ThreadPoolExecutor(3) as ex:
    for x in ex.map(lambda j: ask(*j), jobs): print(x)
