"""Speak the script line by line with ElevenLabs. Finished lines stay in voice/, a second run pays only for changed ones."""

import base64
import hashlib
import json
import os
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from script import FILM, VOICES

HERE = Path(__file__).parent
OUT = HERE / "voice"
OUT.mkdir(exist_ok=True)


def ask(payload):
    r = urllib.request.Request(
        "https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps", json.dumps(payload).encode(),
        {"xi-api-key": os.environ.get("ELEVENLABS_API_KEY") or "sk_placeholder", "Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=180) as a:
        return json.load(a)


def words(al):
    out, tag, cur = [], False, None
    for c, s, e in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        tag = tag or c == "["
        if tag or c.isspace():
            tag, cur = tag and c != "]", None
            continue
        if cur is None:
            cur = dict(w="", s=s, e=e, c=[])
            out.append(cur)
        cur["w"] += c
        cur["e"] = e
        cur["c"].append([c, round(s, 3), round(e, 3)])
    return out


def speak(line):
    i, who, text, _, *tag = line
    text = " ".join([*tag, text])
    key = hashlib.sha1(json.dumps([text, VOICES[who]]).encode()).hexdigest()[:12]
    f = OUT / f"{i}.json"
    if f.exists() and json.loads(f.read_text())["key"] == key:
        return
    try:
        d = ask(dict(inputs=[dict(text=text, voice_id=VOICES[who])], model_id="eleven_v4"))
    except urllib.error.HTTPError as e:
        return print(i, "HTTP", e.code, e.read(300))
    (OUT / f"{i}.mp3").write_bytes(base64.b64decode(d["audio_base64"]))
    w = words(d.get("alignment") or d["normalized_alignment"])
    f.write_text(json.dumps(dict(key=key, who=who, words=w)))
    print(i, who, round(w[-1]["e"], 2), "s")


if __name__ == "__main__":
    want = set(sys.argv[1:])
    lines = [x for _, q in FILM for x in q if not want or x[0] in want]
    with ThreadPoolExecutor(3) as p:
        list(p.map(speak, lines))
