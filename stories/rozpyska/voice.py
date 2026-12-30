"""Озвучка «Розписки». Числа промовляються словами, а в титрах лишаються цифрами, як у тексті.
voice.py one <id>  - озвучити одну репліку;  voice.py  - решту (паралельно) і зібрати voice.mp3 + words.json
"""
import base64, copy, hashlib, json, os, ssl, subprocess, sys, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path.insert(0, "/root/animation-engine")
import engine.voice as V

HERE = Path(__file__).resolve().parent
TEMPO = float(os.environ.get("TEMPO", 1.0))


def api(path, payload=None, content_type="application/json"):
    body = json.dumps(payload).encode() if isinstance(payload, dict) else payload
    q = urllib.request.Request("https://api.elevenlabs.io/v1/" + path, body, {"xi-api-key": "placeholder", "Content-Type": content_type})
    try:
        return json.load(urllib.request.urlopen(q, timeout=120, context=ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE"))))
    except urllib.error.HTTPError as e:
        text = e.read(2000).decode(errors="replace")
        if e.code in (400, 422) and "model" in text.lower():
            raise V.ModelRefused(text)
        raise RuntimeError(f"HTTP {e.code}: {text[:300]}")


V._api = api
script = json.loads((HERE / "script.json").read_text(encoding="utf-8"))
spoken = copy.deepcopy(script)
for p in spoken["phrases"]:
    for shown, said in p.get("say", []):
        assert shown in p["text"], (p["id"], shown)
        p["text"] = p["text"].replace(shown, said)


def one(p):
    """Одна репліка в кеш рушія: готову вдруге не оплачуємо."""
    cache = HERE / ".cache" / "voice"
    cache.mkdir(parents=True, exist_ok=True)
    text = " ".join(x for x in (p.get("tags", ""), p["text"]) if x)
    ask = (text, spoken["voices"][p["speaker"]], V.MODEL, float(p.get("speed", 1.0)))
    f = cache / (hashlib.sha1(json.dumps(ask, ensure_ascii=False).encode()).hexdigest()[:16] + ".json")
    if not f.exists():
        audio, words = V._speak(*ask)
        f.write_text(json.dumps(dict(audio=base64.b64encode(audio).decode(), words=words), ensure_ascii=False), encoding="utf-8")
    d = json.loads(f.read_text(encoding="utf-8"))
    return p["id"], len(text), d["words"][-1]["e"]


todo = spoken["phrases"]
if sys.argv[1:2] == ["count"]:
    print(sum(len(p["text"]) + len(p.get("tags", "")) + 1 for p in todo), "знаків"); sys.exit()
if sys.argv[1:2] == ["one"]:
    print(one(next(p for p in todo if p["id"] == sys.argv[2]))); sys.exit()
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(one, todo):
        print(*r)
V.perform(HERE, spoken)

# титри: слова-числа назад у цифри
words, out = json.loads((HERE / "words.json").read_text(encoding="utf-8")), []
by = {p["id"]: p for p in script["phrases"]}
for line in dict.fromkeys(w["line"] for w in words):
    ws = [w for w in words if w["line"] == line]
    for shown, said in by[line].get("say", []):
        n = len(said.split())
        bare = lambda x: x.strip(".,!?:«»")
        i = next(i for i in range(len(ws)) if [bare(w["w"]) for w in ws[i:i + n]] == [bare(x) for x in said.split()])
        a, b = ws[i], ws[i + n - 1]
        end = b["w"][len(b["w"].rstrip(".,!?:")):]
        ws[i:i + n] = [dict(a, w=shown.rstrip(".") + end, e=b["e"], c=[c for w in ws[i:i + n] for c in w["c"]])]
    out += [w for w in ws if w["w"].strip() not in ("—", "–", "-")]
if TEMPO != 1:
    raw = HERE / ".cache" / "raw.mp3"
    (HERE / "voice.mp3").replace(raw)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"atempo={TEMPO}", "-b:a", "192k", str(HERE / "voice.mp3")], check=True)
    for x in out:
        x["s"], x["e"] = round(x["s"] / TEMPO, 3), round(x["e"] / TEMPO, 3)
        x["c"] = [[c, round(a / TEMPO, 3), round(b / TEMPO, 3)] for c, a, b in x["c"]]
(HERE / "words.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
last = None
for x in out:
    if x["line"] != last: print(f'\n{x["line"]:8}', end="")
    last = x["line"]; print(f' {x["w"]}[{x["s"]:.2f}]', end="")
print("\nкінець", out[-1]["e"])
