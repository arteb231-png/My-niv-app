import base64
import hashlib
import json
import math
import os
from http.client import HTTPSConnection
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote, unquote, urlsplit
from urllib.request import getproxies, proxy_bypass

import numpy as np
from dotenv import load_dotenv

VOICE = "hIe25X4hL68hNwSL41Ll"  # Leonid Polishchuk, the narrator of this edition
MODEL = "eleven_v4"


class ModelRefused(RuntimeError):
    pass


def key():
    load_dotenv(Path.cwd() / ".env")
    return os.environ.get("ELEVENLABS_API_KEY", "").strip()


def _connect(host):
    """http.client ignores HTTPS_PROXY, so go through it by hand (cloud containers, office networks)."""
    proxy = None if proxy_bypass(host) else getproxies().get("https")
    if not proxy:
        return HTTPSConnection(host, timeout=120)
    url = urlsplit(proxy if "://" in proxy else "http://" + proxy)
    conn = HTTPSConnection(url.hostname, url.port or 80, timeout=120)
    login = {}
    if url.username:
        pair = f"{unquote(url.username)}:{unquote(url.password or '')}"
        login["Proxy-Authorization"] = "Basic " + base64.b64encode(pair.encode()).decode()
    conn.set_tunnel(host, 443, login)
    return conn


def _api(path, payload=None, content_type="application/json"):
    token = key()
    if not token:
        raise ValueError("Set ELEVENLABS_API_KEY in the environment or ./.env")
    conn = _connect("api.elevenlabs.io")
    try:
        conn.request(
            "GET" if payload is None else "POST",
            "/v1/" + path,
            body=json.dumps(payload) if isinstance(payload, dict) else payload,
            headers={"xi-api-key": token, "Content-Type": content_type},
        )
        response = conn.getresponse()
        if response.status in (400, 422) and b"model" in response.read(4000).lower():
            raise ModelRefused(f"ElevenLabs returned HTTP {response.status}: the model is not served here")
        if response.status != 200:
            raise RuntimeError(f"ElevenLabs returned HTTP {response.status} {response.reason}")
        return json.load(response)
    finally:
        conn.close()


def voices():
    return [(v["voice_id"], v["name"]) for v in _api("voices")["voices"]]


def _validate(words):
    if not isinstance(words, list):
        raise ValueError("Expected a JSON array of words")
    last = 0
    for w in words:
        if (
            not isinstance(w, dict)
            or not isinstance(w.get("w"), str)
            or not w["w"].strip()
            or any(not isinstance(w.get(k), (float, int)) for k in ("s", "e"))
            or not last <= w["s"] <= w["e"]
            or not math.isfinite(w["e"])
        ):
            raise ValueError(f"Invalid word timing at {last}s")
        last = w["e"]
    return words


def _words(alignment):
    """Group letters into words. Performance tags such as [laughs] are not spoken, so they are not words."""
    words = []
    current = None
    tag = False
    for c, s, e in zip(
        alignment["characters"],
        alignment["character_start_times_seconds"],
        alignment["character_end_times_seconds"],
        strict=True,
    ):
        tag = tag or c == "["
        if tag or c.isspace():
            tag = tag and c != "]"
            current = None
        elif c:
            if current is None:
                current = dict(w="", s=s, e=e, c=[])
                words.append(current)
            current["w"] += c
            current["e"] = e
            current["c"].append([c, round(s, 3), round(e, 3)])
    if not words:
        raise ValueError("Voice response has no word times")
    return _validate(words)


def _speak(text, voice, model, speed):
    """One voice, one text: mp3 bytes and words with letter times."""
    if not text.strip() or not 0.7 <= speed <= 1.2:
        raise ValueError("Provide nonempty text and speed 0.7 to 1.2")
    try:
        data = _api(
            f"text-to-speech/{quote(voice, safe='')}/with-timestamps",
            dict(text=text, model_id=model, voice_settings=dict(speed=speed)),
        )
    except ModelRefused:
        # Newer models answer on the dialogue endpoint, which has no speed setting.
        data = _api("text-to-dialogue/with-timestamps", dict(inputs=[dict(text=text, voice_id=voice)], model_id=model))
    alignment = data.get("alignment") or data.get("normalized_alignment")
    if not alignment:
        raise ValueError("No character alignment returned")
    words = _words(alignment)
    return base64.b64decode(data["audio_base64"], validate=True), words


def synthesize(folder, text, voice=VOICE, model=MODEL, speed=1.0):
    _store(folder, *_speak(text, voice, model, speed))


def perform(folder, script, voice=VOICE, model=MODEL, speed=1.0):
    """Speak a script line by line, each speaker with their own voice, and keep who says every word.

    Finished lines are kept in <folder>/.cache/voice, so a second run pays only for the lines that changed.
    """
    import subprocess

    from ..audio import ffmpeg

    sr = 44100
    voices = script.get("voices") or {}
    cache = Path(folder) / ".cache" / "voice"
    cache.mkdir(parents=True, exist_ok=True)
    lines = script["phrases"]
    unknown = sorted({p["speaker"] for p in lines if p.get("speaker", "narrator") != "narrator" and p["speaker"] not in voices and not p.get("voice_id")})
    if unknown:
        raise ValueError(f"No voice for {', '.join(unknown)}: add their ids to \"voices\" in the script")
    track, words, at = [], [], 0.0
    for i, p in enumerate(lines):
        who = p.get("speaker", "narrator")
        text = " ".join(x for x in (p.get("tags", ""), p["text"]) if x)
        ask = (text, p.get("voice_id") or voices.get(who, voice), model, float(p.get("speed", speed)))
        saved = cache / (hashlib.sha1(json.dumps(ask, ensure_ascii=False).encode()).hexdigest()[:16] + ".json")
        if saved.exists():
            data = json.loads(saved.read_text(encoding="utf-8"))
            audio, spoken = base64.b64decode(data["audio"]), data["words"]
        else:
            audio, spoken = _speak(*ask)
            saved.write_text(json.dumps(dict(audio=base64.b64encode(audio).decode(), words=spoken), ensure_ascii=False), encoding="utf-8")
        raw = subprocess.run(
            [ffmpeg(), "-v", "error", "-i", "-", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], input=audio, capture_output=True, check=True
        ).stdout
        x = np.frombuffer(raw, "<f4").copy()
        a, b = max(0.0, spoken[0]["s"] - 0.06), min(len(x) / sr, spoken[-1]["e"] + 0.18)
        x = x[int(a * sr) : int(b * sr)]
        fade = np.linspace(0, 1, min(len(x) // 2, sr // 100))
        x[: len(fade)] *= fade
        x[len(x) - len(fade) :] *= fade[::-1]
        for w in spoken:
            letters = [[c, round(s - a + at, 3), round(e - a + at, 3)] for c, s, e in w.get("c", ())]
            words.append(dict(w=w["w"], s=round(w["s"] - a + at, 3), e=round(w["e"] - a + at, 3), who=who, line=p.get("id", str(i)), c=letters))
        pause = np.zeros(int(sr * float(p.get("pause", 0.25))), "f4")
        track += [x, pause]
        at += (len(x) + len(pause)) / sr
    mp3 = subprocess.run(
        [ffmpeg(), "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-b:a", "192k", "-f", "mp3", "-"],
        input=np.concatenate(track).astype("<f4").tobytes(), capture_output=True, check=True,
    ).stdout
    _store(Path(folder), mp3, _validate(words))


def transcribe(folder, source, text=None):
    """Use a supplied recording and keep its timing, even if a script differs."""
    import subprocess
    from uuid import uuid4

    from ..audio import ffmpeg

    audio = (
        source.read_bytes()
        if source.suffix.lower() == ".mp3"
        else subprocess.check_output(
            [ffmpeg(), "-v", "error", "-i", str(source), "-vn", "-b:a", "192k", "-f", "mp3", "-"]
        )
    )
    boundary = uuid4().hex
    body = (
        (
            f'--{boundary}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v2\r\n'
            f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="voice.mp3"\r\n'
            "Content-Type: audio/mpeg\r\n\r\n"
        ).encode()
        + audio
        + f"\r\n--{boundary}--\r\n".encode()
    )
    data = _api("speech-to-text", body, "multipart/form-data; boundary=" + boundary)
    words = _validate(
        [dict(w=w["text"], s=w["start"], e=w["end"]) for w in data["words"] if w["type"] == "word"]
    )
    if not words:
        raise ValueError("No words found in recording")
    if text:
        if len(text.split()) != len(words):
            raise ValueError("Script and transcript word counts differ. Omit --text to use the transcript.")
        for w, token in zip(words, text.split()):
            w["w"] = token
    _store(folder, audio, words)


def _store(folder, audio, words):
    folder.mkdir(exist_ok=True, parents=True)
    if not audio:
        raise ValueError("Empty audio")
    with TemporaryDirectory(dir=folder) as temp:
        tmp = Path(temp)
        (tmp / "voice.mp3").write_bytes(audio)
        (tmp / "words.json").write_text(
            "[\n" + ",\n".join(json.dumps(w, ensure_ascii=False) for w in words) + "\n]\n", encoding="utf-8"
        )
        for f in ("voice.mp3", "words.json"):
            (tmp / f).replace(folder / f)
    print(f"{len(words)} words through {words[-1]['e']:.3f}s")
