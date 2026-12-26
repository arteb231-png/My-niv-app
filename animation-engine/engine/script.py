"""Check a film script before any voice, camera or render: python -m engine script stories/<name>/script.json

The script is one JSON file (the same one stickman-ink-films uses, prompts/storytelling.md explains every field):
premise, hooks (ten scored candidates), voices, phrases [{id, beat, speaker, text, action, show, pause, swipe}],
contrast {all, hero, why}, and "odd" in the first line. The four obligatory film rules are in shorts.py.
"""

import json
import re
import unicodedata

from . import shorts

SLOW = ("привіт", "сьогодні", "у цьому відео", "в цьому відео", "жила-була", "жив-був", "жили-були", "одного разу", "давним-давно", "всім привіт", "вітаю")
CALLS = ("підпиш", "лайк", "коментар", "дякую за перегляд", "дякую, що дивил", "ставте", "поділіться", "дзвіночок")
CHAIN = re.compile(r"\b(і|а|й)\s+потім\b|\bпотім\b")
INTRO = re.compile(r"логотип|заставк|інтро|intro|logo|титр|кінцев\w* карт|end ?card|підписк")
SWIPED = re.compile(r"^(так|гортаю)|нічого|ні чого|\bгортаю\b")
FILLER = set("і й а же ж ну так теж вже ще от ось це то бо ли чи".split())
NUMBERS = ("один", "одну", "одна", "два", "дві", "три", "чотири", "п'ять", "десять", "сто", "тисяч", "мільйон")
BEATS = ("hook", "setup", "escalation", "twist", "payoff", "button", "loop")
QUESTIONS = ("visible in frame 0 without sound", "6 words or fewer", "opens a question that holds to the end", "strange or a paradox", "promises this film's payoff")


def _plain(text):
    return unicodedata.normalize("NFC", text.replace("\u0301", "")).lower().replace("ʼ", "'").replace("’", "'")


def _words(text):
    return re.findall(r"[\w'-]+", _plain(re.sub(r"\[[^\]]*\]", "", text)))


def _stems(text):
    return {w[:5] for w in _words(text) if len(w) >= 4 and w not in FILLER}


def points(hook):
    """A hook's score out of 10: the sum of five answers 0-2, or a ready number."""
    score = hook.get("score")
    if isinstance(score, list):
        if len(score) != 5 or any(x not in (0, 1, 2) for x in score):
            raise ValueError(f"Five answers 0-2 expected for the hook «{hook.get('text', '')}»: {'; '.join(QUESTIONS)}")
        return float(sum(score))
    return None if score is None else float(score)


def timeline(script, words=None, rate=2.5):
    """Start and length of every line: real ones when the voice exists, otherwise words / rate."""
    spoken = {}
    for w in words or ():
        if "line" in w:
            a, _ = spoken.get(w["line"], (w["s"], 0))
            spoken[w["line"]] = a, w["e"]
    rows, t = [], 0.0
    for i, p in enumerate(script["phrases"]):
        n = len(_words(p.get("text", "")))
        start, end = spoken.get(p.get("id", str(i)), (t, t + n / rate + 0.15))
        rows.append(dict(p, id=p.get("id", str(i)), words=n, start=start, long=end - start))
        t = end + float(p.get("pause", 0.25))
    return rows, t, len(spoken) == len(rows)


def review(script, words=None, rate=2.5):
    """[(level, rule, details)] with level ok, WARN or FAIL."""
    rows, total, real = timeline(script, words, rate)
    out = []

    def rule(ok, name, details="", level="WARN"):
        out.append(("ok" if ok else level, name, details))

    def names(bad):
        return ", ".join(r["id"] for r in bad)

    first, last = rows[0], rows[-1]
    said = _plain(first.get("text", ""))
    rule(script.get("premise"), "premise in one sentence", script.get("premise") or "who wants what, what stops them, what flips")
    timed = [dict(r, pause=float(r.get("pause", 0.25))) for r in rows]
    for ok, name, details in shorts.rules(script, timed, total):
        rule(ok, name, details, "FAIL")

    # The hook
    slow = [w for w in SLOW if said.startswith(w)]
    rule(not slow, "no slow opening", ", ".join(slow), "FAIL")
    rule(len(_words(first.get("action", ""))) >= 4, "frame 0 is already the story", first.get("action") or "say what is happening in the very first frame")
    rule(not any(INTRO.search(_plain(r.get("action", ""))) for r in rows), "no intro, logo, titles or end card", level="FAIL")
    bank = script.get("hooks") or []
    scored = [(points(h), -len(_words(h.get("text", ""))), h.get("text", "")) for h in bank if h.get("score") is not None]
    rule(len(bank) >= 10 and len(scored) == len(bank), "ten scored hooks to choose from", f"{len(bank)} written, {len(scored)} scored")
    if scored:
        best = max(scored)
        rule(_words(best[2]) == _words(first.get("text", "")), "line 1 is the best hook", f"{best[0]:g}/10 «{best[2]}»")
        rule(best[0] >= 7, "best hook scores 7 or more", f"{best[0]:g}/10" + ("" if best[0] >= 7 else ": the premise is weak, change it"))

    # Lines
    wordy = [r for r in rows if r["words"] > 12]
    rule(not wordy, "lines up to 12 words", names(wordy), "FAIL" if any(r["words"] > 16 for r in rows) else "WARN")
    chains = [r for r in rows if CHAIN.search(_plain(r.get("text", "")))]
    rule(not chains, "linked by «але» and «тому», not by «і потім»", names(chains))
    calls = [r for r in rows if any(c in _plain(r.get("text", "")) for c in CALLS)]
    rule(not calls, "no goodbye and no call to subscribe", names(calls), "FAIL")

    # Structure
    beats = [r.get("beat") for r in rows]
    rule(all(b in BEATS for b in beats), "every line has a beat", " > ".join(b or "?" for b in beats))
    order = [BEATS.index(b) for b in beats if b in BEATS]
    rule(order == sorted(order), "beats in order", " > ".join(BEATS[i] for i in order))
    twist = next((i for i, b in enumerate(beats) if b == "twist"), None)
    rule(twist is not None, "there is a twist", level="FAIL")
    if twist is not None:
        r = rows[twist]
        where = 100 * r["start"] / total
        rule(55 <= where <= 93, "twist at 55-93 % of the film", f"{where:.0f} %")
        punch = (_words(r.get("text", "")) or ["-"])[-1]
        rule(len(punch) >= 3 and punch not in FILLER, "the punch word is last", punch)
        if twist:
            pause = float(rows[twist - 1].get("pause", 0.25))
            rule(pause >= 0.3, "a pause of 0.3-0.6 s before the twist", f"{pause:.2f} s after {rows[twist - 1]['id']}")
    rule(beats.count("escalation") >= 2, "two or more escalations", str(beats.count("escalation")))

    # What we see
    blind = [r for r in rows if not r.get("action")]
    rule(not blind, "clear with the sound off: every line has an action", names(blind))
    unseen, wrong, thin = [], [], []
    for r in rows:
        spoken = _words(r.get("text", ""))
        seen = _stems(r.get("action", "")) | {w[:5] for w in _words(" ".join(r.get("show", ())))}
        key = [w for w in spoken if len(w) >= 5 and w not in FILLER]
        lost = [w for w in spoken if (w.isdigit() or w in NUMBERS) and w[:5] not in seen]
        if lost or key and sum(w[:5] in seen for w in key) < max(1, len(key) // 3):
            unseen.append(f"{r['id']} ({', '.join(lost or [w for w in key if w[:5] not in seen][:3])})")
        wrong += [f"{r['id']}: {w}" for w in r.get("show", ()) if not {x[:5] for x in _words(w)} & {x[:5] for x in spoken}]
        clauses = [c for c in re.split(r"[;.,:—–]| і | й ", r.get("action", "")) if len(_words(c)) >= 2]
        need = (r["long"] + float(r.get("pause", 0.25))) / 1.5
        if r.get("action") and len(clauses) + len(r.get("show", ())) < need - 0.5:
            thin.append(r["id"])
    rule(not unseen, "word = frame: what we hear we see", ", ".join(unseen))
    if wrong:
        rule(False, "\"show\" holds words of the line", ", ".join(wrong))
    rule(not thin, "something new every 1.5 s", ", ".join(thin))

    # The viewer's thumb
    gone = [r for r in rows if r.get("swipe") and SWIPED.search(_plain(r["swipe"]).strip())]
    rule(not gone, "no line where the viewer swipes away", names(gone), "FAIL")
    shared = _stems(first.get("text", "")) & _stems(last.get("text", ""))
    rule(shared or last.get("text", "").strip().endswith("?") or last.get("beat") == "loop", "the end calls back to the start", ", ".join(sorted(shared)))

    speakers = {r["speaker"] for r in rows if r.get("speaker", "narrator") != "narrator" and not r.get("voice_id")}
    missing = sorted(speakers - set(script.get("voices") or {}))
    rule(not missing, "every speaker has a voice", ", ".join(missing))
    return rows, total, real, out


def swipes(rows, total, step=2.0):
    """The film in two-second windows: what is said and why the viewer stays."""
    table, t = [], 0.0
    while t < total:
        here = [r for r in rows if r["start"] < min(t + step, total) and r["start"] + r["long"] + float(r.get("pause", 0.25)) > t]
        fresh = [r for r in here if t <= r["start"] < t + step]
        table.append((t, min(t + step, total), here[-1]["id"] if here else "-", (fresh or here or [{}])[-1].get("swipe") or "???", bool(fresh)))
        t += step
    return table


def check(path, words=None, rate=2.5):
    script = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(script.get("phrases"), list) or not script["phrases"]:
        raise ValueError("The script needs a list of \"phrases\"")
    rows, total, real, rules = review(script, words, rate)
    print("line        beat          start   long  words  speaker     text")
    for r in rows:
        print(f"{r['id']:<11} {r.get('beat') or '-':<11} {r['start']:>6.1f} {r['long']:>6.1f}  {r['words']:>5}  {r.get('speaker', 'narrator'):<11} {r.get('text', '')}")
    print(f"{total:.1f} s, " + ("measured on the voice" if real else f"estimated at {rate} words a second"))
    print("\nswipe test: would a tired viewer leave now?")
    for a, b, line, why, fresh in swipes(rows, total):
        print(f"  {a:>4.0f}-{b:<4.0f} {line:<11} {'' if fresh else '(same line) '}{why}")
    print()
    for level, name, details in rules:
        print(f"  {level:<4} {name}" + (f": {details}" if details else ""))
    fails, warns = (sum(x[0] == k for x in rules) for k in ("FAIL", "WARN"))
    print(f"SCRIPT {'FAIL' if fails else 'PASS'}  score {max(0, 100 - 15 * fails - 5 * warns)}/100, {fails} failed, {warns} warnings")
    return int(fails > 0)
