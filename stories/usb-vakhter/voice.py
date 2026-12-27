"""Озвучка: ElevenLabs промовляє «USB» як «ю-ес-бі», а в титрах лишається USB."""
import copy, json, sys
from pathlib import Path
sys.path.insert(0, "/root/animation-engine")
import os, ssl, urllib.error, urllib.request
import engine.voice as V


def api(path, payload=None, content_type="application/json"):
    """Те саме, що в рушії, але urllib поважає HTTPS_PROXY середовища."""
    body = json.dumps(payload).encode() if isinstance(payload, dict) else payload
    q = urllib.request.Request("https://api.elevenlabs.io/v1/" + path, body, {"xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "placeholder"), "Content-Type": content_type})
    ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE"))
    try:
        return json.load(urllib.request.urlopen(q, timeout=120, context=ctx))
    except urllib.error.HTTPError as e:
        text = e.read(2000).decode(errors="replace")
        if e.code in (400, 422) and "model" in text.lower():
            raise V.ModelRefused(text)
        raise RuntimeError(f"HTTP {e.code}: {text[:300]}")


V._api = api
perform = V.perform
here = Path(__file__).resolve().parent
s = json.loads((here / "script.json").read_text(encoding="utf-8"))
spoken = copy.deepcopy(s)
for p in spoken["phrases"]:
    p["text"] = p["text"].replace("USB", "ЮЕсБі")
perform(here, spoken)
w = json.loads((here / "words.json").read_text(encoding="utf-8"))
import subprocess
TEMPO = 1.08                    # комедійний темп: голос трохи швидший, висота та сама
raw, out = here / ".cache" / "raw.mp3", here / "voice.mp3"
out.replace(raw)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"atempo={TEMPO}", "-b:a", "192k", str(out)], check=True)
for x in w:
    x["w"] = x["w"].replace("ЮЕсБі", "USB")
    x["s"], x["e"] = round(x["s"] / TEMPO, 3), round(x["e"] / TEMPO, 3)
    x["c"] = [[c, round(a / TEMPO, 3), round(b / TEMPO, 3)] for c, a, b in x["c"]]
(here / "words.json").write_text(json.dumps(w, ensure_ascii=False), encoding="utf-8")
last = None
for x in w:
    if x["line"] != last: print(f'\n{x["line"]:8}', end="")
    last = x["line"]; print(f' {x["w"]}[{x["s"]:.2f}-{x["e"]:.2f}]', end="")
print()
