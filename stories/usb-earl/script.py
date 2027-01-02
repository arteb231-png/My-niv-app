"""English words of the USB film and the American voices. python script.py speaks them (ElevenLabs), finished lines are cached."""
import json
import os
import ssl
import subprocess
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, "/root/animation-engine")
import engine.voice as V  # noqa: E402

HERE = Path(__file__).resolve().parent
TEMPO = 1.13                                                  # a little faster, same pitch
VOICES = dict(narrator="VCgLBmBjldJmfphyB8sZ", earl="MKlLqCItoCkvdhrxgtLv", ruby="0wyitkbjHextk0HNPpCz")
LINES = [                                                     # id, speaker, direction, words, pause after
    ("hook", "narrator", "", "USB isn't hard.", 0.2),
    ("inside", "narrator", "[mischievously]", "There's just a guy inside messing with you.", 0.4),
    ("who", "narrator", "", "This is Earl. On duty since nineteen ninety-six.", 0.3),
    ("try1", "narrator", "", "First try. Doesn't fit.", 0.35),
    ("flip", "narrator", "", "She flips the drive. So he flips the whole port.", 0.35),
    ("try2", "narrator", "", "Second try. Still doesn't fit!", 0.25),
    ("laugh", "earl", "[laughs mischievously]", "Heh-heh-heh!", 0.15),
    ("tea", "narrator", "", "Earl cackles, sips his tea, and cranks it around again.", 0.35),
    ("two", "ruby", "[frustrated]", "It only has two sides!", 0.3),
    ("third", "narrator", "", "Third try. Exactly the same way as the first.", 0.3),
    ("pass", "earl", "[approving, gruff]", "Ah! There we go. Come on through!", 0.3),
    ("relief", "narrator", "", "She finally exhales and looks at the screen.", 0.3),
    ("error", "narrator", "[deadpan]", "USB device not recognized.", 0.6),
    ("answer", "narrator", "", "He did that on purpose.", 1.5),
]


def api(path, payload=None, content_type="application/json"):
    body = json.dumps(payload).encode() if isinstance(payload, dict) else payload
    q = urllib.request.Request("https://api.elevenlabs.io/v1/" + path, body, {"xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "placeholder"), "Content-Type": content_type})
    try:
        return json.load(urllib.request.urlopen(q, timeout=120, context=ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE"))))
    except urllib.error.HTTPError as e:
        text = e.read(2000).decode(errors="replace")
        if e.code in (400, 422) and "model" in text.lower():
            raise V.ModelRefused(text)
        raise RuntimeError(f"HTTP {e.code}: {text[:300]}")


if __name__ == "__main__":
    V._api = api
    V.perform(HERE, dict(voices=VOICES, phrases=[dict(id=i, speaker=s, tags=d, text=t, pause=p) for i, s, d, t, p in LINES]))
    words = json.loads((HERE / "words.json").read_text(encoding="utf-8"))
    raw, out = HERE / ".cache" / "raw.mp3", HERE / "voice.mp3"
    out.replace(raw)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"atempo={TEMPO}", "-b:a", "192k", str(out)], check=True)
    for x in words:
        x["s"], x["e"] = round(x["s"] / TEMPO, 3), round(x["e"] / TEMPO, 3)
        x["c"] = [[c, round(a / TEMPO, 3), round(b / TEMPO, 3)] for c, a, b in x["c"]]
    (HERE / "words.json").write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    last = None
    for x in words:
        if x["line"] != last:
            print(f'\n{x["line"]:8}', end="")
        last = x["line"]
        print(f' {x["w"]}[{x["s"]:.2f}-{x["e"]:.2f}]', end="")
    print()
