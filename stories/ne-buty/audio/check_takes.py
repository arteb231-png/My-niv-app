"""Для кожної репліки кожного дубля: межі, тривалість, гучність і висота голосу."""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from voices import CAST, HERE
SR = 24000

def lines(role, n):
    """[(id, [слова {w,s,e}])] за часом літер, без ремарок у дужках."""
    d = json.loads((HERE / "takes" / f"{role}_{n}.json").read_text()); a = d["alignment"]
    chars = list(zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]))
    out, pos, full = [], 0, "".join(c for c, *_ in chars)
    for rid, t in CAST[role][2]:
        i = full.index(t, pos); pos = i + len(t); words, cur, depth = [], None, 0
        for c, s, e in chars[i:pos] + [(" ", 0, 0)]:
            if c == "[": depth = 1
            if not depth and not c.isspace():
                cur = cur or dict(w="", s=s, e=e); cur["w"] += c; cur["e"] = e
            elif cur: words.append(cur); cur = None
            if c == "]": depth = 0
        out.append((rid, words))
    return out

def pcm(p, ss=None, t=None):
    cut = ([] if ss is None else ["-ss", str(ss), "-t", str(t)])
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), *cut, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32)

def f0(x):
    r = []
    for i in range(0, len(x) - 1200, 480):
        y = x[i:i+1200] - x[i:i+1200].mean()
        if np.sqrt((y*y).mean()) < 0.02: continue
        c = np.correlate(y, y, "full")[1199:]; k = 60 + np.argmax(c[60:400])
        if c[k] > 0.5 * c[0]: r.append(SR / k)
    return np.median(r) if r else 0

if __name__ == "__main__":
    ps = sorted((HERE / "takes").glob("*_*.mp3"))
    for p in ps:
        role, n = p.stem.split("_"); x = pcm(p)
        print(f"\n== {p.stem} {len(x)/SR:.2f}s")
        for rid, w in lines(role, n):
            s, e = w[0]["s"], w[-1]["e"]; y = x[int(s*SR):int(e*SR)]
            print(f"  {rid} {s:6.2f}-{e:6.2f} {e-s:4.2f}s rms {20*np.log10(np.sqrt((y*y).mean())+1e-6):5.1f} f0 {f0(y):4.0f} ", " ".join(f"{q['w']}{q['s']-s:.2f}" for q in w))
