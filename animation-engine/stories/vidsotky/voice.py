"""Leonid Polishchuk, eleven_v4: speech and letter times in one call (the proxy adds the key)."""
import base64, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from engine.voice import _store
here = Path(__file__).parent
body = dict(text=(here / "script.txt").read_text(encoding="utf-8"), model_id="eleven_v4", language_code="uk")
raw = subprocess.run(["curl", "-sS", "--fail-with-body", "-X", "POST", "-H", "xi-api-key: placeholder",
    "-H", "Content-Type: application/json", "-d", json.dumps(body),
    "https://api.elevenlabs.io/v1/text-to-speech/hIe25X4hL68hNwSL41Ll/with-timestamps?output_format=mp3_44100_192"],
    capture_output=True, text=True)
if raw.returncode:
    sys.exit(raw.stdout[:600] + raw.stderr)
data = json.loads(raw.stdout)
(here / ".cache").mkdir(exist_ok=True)
(here / ".cache/response.json").write_text(raw.stdout)
a = data.get("alignment") or data["normalized_alignment"]
words, tag, cur = [], False, None
for c, s, e in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
    if c == "[" or tag or c.isspace():  # a [tag of any length] is not spoken
        tag, cur = c != "]" and (tag or c == "["), None
        continue
    if cur is None:
        cur = dict(w="", s=s, e=e)
        words.append(cur)
    cur["w"] += c
    cur["e"] = e
_store(here, base64.b64decode(data["audio_base64"]), [w for w in words if any(c.isalnum() for c in w["w"])])
