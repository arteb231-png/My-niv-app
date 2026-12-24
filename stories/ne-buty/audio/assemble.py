"""Обрані дублі + розклад -> ../voice.mp3, ../words.json (слова з часом і роллю), ../lines.json. Після цього час голосу не змінюється."""
import json, subprocess
import numpy as np
from check_takes import HERE, lines
SR = 48000
PICK = dict(o=1, g=1, h=1, f=1, s=2, n=1)
TEMPO = dict(o=1.08, h=1.06)          # темп без зміни висоти
TARGET, KEEP, MAX_UP = -21., .3, 14.   # дБ: репліки підтягнуто до спільного рівня, 30 % різниці крик/шепіт лишається
# репліка: пауза ПІСЛЯ попередньої (с). Від'ємна = перебиває.
ORDER = [("g1", .45), ("h1", -.05), ("g2", 1.15), ("o1", .4), ("h2", .2), ("f1", .45), ("o2", .3), ("n1", .2), ("o3", .45),
         ("h3", .3), ("g3", 1.4), ("h4", .35), ("f2", .15), ("o4", .15), ("g4", .35), ("o5", 2.5), ("s1", .5), ("h5", .3), ("s2", .7),
         ("h6", 1.5), ("s3", .5), ("s4", .7), ("h7", .4), ("o6", 1.3), ("s5", .55), ("s6", 1.5), ("s7", 1.3)]
TAIL = 1.6
CUT = {"o6": ("перевірити", .30)}      # оповідача обрізано на півслові

def pcm(role):
    f = ["-af", f"atempo={TEMPO[role]}"] if role in TEMPO else []
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(HERE / "takes" / f"{role}_{PICK[role]}.mp3"), *f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                        capture_output=True, check=True, stdin=subprocess.DEVNULL).stdout, np.float32)

src = {r: pcm(r) for r in PICK}
par = {rid: (r, w) for r in PICK for rid, w in lines(r, PICK[r])}
t, parts, words, rows = 0., [], [], []
for rid, gap in ORDER:
    role, w = par[rid]; k = TEMPO.get(role, 1.); w = [dict(w=q["w"], s=q["s"]/k, e=q["e"]/k) for q in w]
    a, b = w[0]["s"], w[-1]["e"]; cut = CUT.get(rid)
    if cut:
        i = next(i for i, q in enumerate(w) if q["w"].startswith(cut[0])); w = w[:i+1]; b = w[-1]["s"] + cut[1]; w[-1].update(w="переві…", e=b)
    all_w = [q for _, l in lines(role, PICK[role]) for q in l]
    prev = max([q["e"]/k for q in all_w if q["s"]/k < a - 1e-6], default=0.); nxt = min([q["s"]/k for q in all_w if q["s"]/k > b - 1e-6], default=b + .3)
    pre, post = min(.08, max(0., (a - prev) / 2)), 0. if cut else min(.18, max(0., (nxt - b) / 2))
    t += gap; x = src[role][int((a-pre)*SR):int((b+post)*SR)].copy()
    lev = 20 * np.log10(np.sqrt(np.mean(src[role][int(a*SR):int(b*SR)] ** 2)) + 1e-9); x *= 10 ** (min(MAX_UP, (TARGET - lev) * (1 - KEEP)) / 20)
    fi, fo = int(.012*SR), int((.004 if cut else .05)*SR); x[:fi] *= np.linspace(0, 1, fi); x[-fo:] *= np.linspace(1, 0, fo)
    parts.append((t - pre, x)); rows.append(dict(id=rid, role=role, s=round(t, 3), e=round(t + b - a, 3)))
    for q in w: words.append(dict(w=q["w"], s=round(t + q["s"] - a, 3), e=round(t + q["e"] - a, 3), role=role, id=rid))
    t += b - a
y = np.zeros(int((t + TAIL) * SR), np.float32)
for s, x in parts:
    i = int(s * SR); y[i:i+len(x)] += x
print("пік", round(float(np.abs(y).max()), 2)); y = np.where(np.abs(y) > .6, np.sign(y) * (.6 + .3 * np.tanh((np.abs(y) - .6) / .3)), y)  # м'який лімітер
out = HERE.parent
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "192k", str(out / "voice.mp3")], input=y.astype(np.float32).tobytes(), check=True)
(out / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1)); (out / "lines.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1))
bad = [(p["w"], q["w"]) for p, q in zip(words, words[1:]) if q["s"] < p["e"] - .001]
print(f"{len(words)} слів, {len(y)/SR:.2f} с, накладання: {bad}")
for r in rows: print(f"{r['id']} {r['s']:6.2f}-{r['e']:6.2f}", " ".join(q["w"] for q in words if q["id"] == r["id"]))
