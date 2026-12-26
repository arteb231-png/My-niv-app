"""The four rules every film must pass. Standard library only: stickman-ink-films uses the same file as tools/shorts_rules.py.

1. 35-50 s, and every line moves the story.
2. The first 2-3 s are an absurd or contrasting scene, never a stock question.
3. Something changes every 2-4 s: the framing, the action or the story.
4. A contrast or a small mystery holds the viewer, and the answer with the punchline comes in the last 3 s.
"""

import re
import unicodedata

LENGTH = (35.0, 50.0)
HOOK = 3.0
CHANGE = 4.0
ANSWER = 3.0
PAUSE = 0.6
NEW = 0.06  # share of a small grey picture that must change by a tenth for a viewer to see something new: a gesture yes, a moving mouth no

STOCK = re.compile(
    r"^\W*((а|і|й|ну)\s+)?("
    r"(що|шо),?\s+(як|якби|якщо|буде|було\s+б|станеться|трапиться)\b"
    r"|уяви(ть|мо)?\b|уявіть\b|чи\s+(ви\s+|ти\s+)?(колись\s+|коли-небудь\s+)?(знали|знаєте|знаєш|знав|замислювали|замислювалися|думали|думав|бачили|бачив|чули|чув|хотіли|хотів)\b"
    r"|(ви|ти)\s+(знали|знаєте|знаєш|знав|колись|коли-небудь)\b|(знаєте|знаєш|хочете|хочеш)\b|як\s+(ви\s+|ти\s+)?(думаєте|думаєш|гадаєте|гадаєш)\b|цікаво,"
    r"|what\s+(if|would|happens|happened\s+if)\b|did\s+you\s+know\b|do\s+you\s+(know|want)\b|have\s+you\s+ever\b|ever\s+wonder|imagine\b|would\s+you\b|guess\s+what\b"
    r")"
)
ASKS = re.compile(r"^\W*((а|і|й|ну)\s+)?(чому|як|хто|що|шо|де|коли|навіщо|скільки|чи|why|how|who|what|where|when)\b.*\?\W*$")
SMALL = set("його йому вона воно вони який яка яке цей цього тільки лише коли чому тому дуже буде була було були the and that this with".split())


def plain(text):
    return unicodedata.normalize("NFC", unicodedata.normalize("NFD", text or "").replace("\u0301", "")).lower().replace("ʼ", "'").replace("’", "'")


def words(text):
    return re.findall(r"[\w'-]+", plain(re.sub(r"\[[^\]]*\]", "", text or "")))


def stems(text):
    return {w[:5] for w in words(text) if len(w) >= 4 and w not in SMALL}


def moments(row):
    """How many things happen in the picture during a line: the clauses of its action."""
    return len([c for c in re.split(r"[;.,:—–]| і | й | and | then ", row.get("action") or "") if len(words(c)) >= 2])


def rules(script, rows, total):
    """[(passed, rule, details)]. rows: the lines with id, text, action, beat, swipe, start, long, pause (all in seconds)."""
    out = []

    def rule(ok, name, details=""):
        out.append((bool(ok), name, details))

    first = rows[0]
    said = plain(first.get("text"))

    # 1 · Length
    low, high = LENGTH
    hint = f": add {low - total:.0f} s of story" if total < low else f": cut {total - high:.0f} s" if total > high else ""
    rule(low <= total <= high, "1 length 35-50 s", f"{total:.1f} s{hint}")
    water = []
    for i, r in enumerate(rows):
        mine = stems(r.get("text"))
        for other in rows[:i]:
            if len(mine) >= 3 and len(mine & stems(other.get("text"))) / len(mine) >= 0.75 and i < len(rows) - 1:
                water.append(f"{r['id']} repeats {other['id']}")
                break
        if not (r.get("swipe") or "").strip():
            water.append(f"{r['id']} has no reason to stay in \"swipe\"")
    rule(not water, "1 every line moves the story", ", ".join(water))

    # 2 · Hook
    rule(first["long"] <= HOOK, "2 hook up to 3 s", f"{first['long']:.1f} s")
    stock = STOCK.search(said) or ASKS.search(said)
    rule(not stock, "2 the film does not open with a question", f"«{first.get('text')}»: show the absurd thing or state it as a fact" if stock else "")
    odd = first.get("odd") or ""
    if len(words(odd)) < 2:
        rule(False, "2 frame 0: an action and an illogical detail", 'name the detail that makes no sense in "odd" of the first line')
    else:
        seen = stems(odd) & stems(first.get("action"))
        what = odd if seen else f"«{odd}» is not in the action of the first line"
        rule(seen and moments(first) >= 2, "2 frame 0: an action and an illogical detail", what if moments(first) >= 2 else "the action of the first line needs what happens and the detail")

    # 3 · Pace
    slow, before = [], None
    for r in rows:
        span, n = r["long"] + r["pause"], moments(r)
        if before is not None and stems(r.get("action")) and stems(r.get("action")) == before:
            slow.append(f"{r['id']} shows the same as the line before")
        elif span / max(n, 1) > CHANGE:
            slow.append(f"{r['id']} {span:.1f} s with {n} change{'s' * (n != 1)}")
        before = stems(r.get("action"))
    rule(not slow, "3 a change every 2-4 s", ", ".join(slow))
    long = [f"{r['id']} {r['pause']:.1f} s" for r in rows[:-1] if r["pause"] > PAUSE + 1e-6]
    rule(not long, "3 no pause over 0.6 s", ", ".join(long))

    # 4 · Retention
    c = script.get("contrast") or {}
    missing = [k for k in ("all", "hero", "why") if len(words(c.get(k) if isinstance(c, dict) else "")) < 2]
    rule(not missing, "4 contrast: everybody does A, the hero does B, why?", ("write in \"contrast\": " + ", ".join(missing)) if missing else f"{c['all']} / {c['hero']}")
    end = [r for r in rows if r.get("beat") == "payoff"]
    if not end:
        rule(False, "4 the answer comes in the last 3 s", 'no line with the beat "payoff"')
        return out
    left = total - end[0]["start"]
    rule(left <= ANSWER + 0.05, "4 the answer comes in the last 3 s", f"{end[0]['id']} starts {left:.1f} s before the end")
    return out


def still(pictures, step):
    """The longest stretch where the picture stays the same: (seconds, start). pictures: equal small grey frames as bytes, `step` s apart.

    The caption band should be blank in them, so that new words do not count as a change.
    """
    best, held = (0.0, 0.0), 0
    for i in range(1, len(pictures)):
        a, b = pictures[held], pictures[i]
        if sum(abs(x - y) > 25 for x, y in zip(a, b)) / len(a) > NEW:
            held = i
        best = max(best, ((i - held) * step, held * step), key=lambda x: x[0])
    return best
