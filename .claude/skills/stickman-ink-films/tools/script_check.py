#!/usr/bin/env python3
"""tools/script_check.py — lint a film script (the vo.py script JSON) against docs/SCRIPT.md BEFORE any voice or render.

  python3 tools/script_check.py scripts/<name>.json [--rate 2.5]
Checks: premise, length, hook (length, slow openers, a hook signal), line length/duration (a change every ≤ 4 s), beat order and
positions (twist at 55–88 %, payoff at the end), "and then" chains, outro/CTA, the action column (sound-off readability), speakers
and voices, punch word last, the comic pause before the twist, the loop ending. Ends with "SCRIPT: OK" or "SCRIPT: FAIL (...)" and a
score. Estimated timing = words / rate (+ pauses); after vo.py the real timing replaces it (--timing out/<name>_vo_timing.json).
"""
import argparse, json, re, sys, unicodedata

SLOW_OPEN = ['привіт', 'сьогодні', 'у цьому відео', 'в цьому відео', 'жила-була', 'жили-були', 'одного разу', 'давним-давно', 'всім привіт', 'вітаю']
CTA = ['підпиш', 'лайк', 'коментар', 'дякую за перегляд', 'дякую, що дивил', 'ставте', 'поділіться', 'дзвіночок']
AND_THEN = re.compile(r'\b(і|а|й)\s+потім\b|\bпотім\b', re.I)
FILLER = {'і', 'й', 'а', 'же', 'ж', 'ну', 'так', 'теж', 'вже', 'ще', 'от', 'ось', 'це', 'то', 'бо', 'ли', 'чи'}
HOOK_WORDS = ['стій', 'стоп', 'не ', 'дивись', 'чекай', 'увага', 'але', 'найкращ', 'найгірш', 'програв', 'виграв', 'останн', 'ніхто',
              'ніколи', 'через', 'секунд', 'хвилин', 'чому', 'як ', 'хто', 'що буде']
NUM_WORDS = ['один', 'одну', 'одна', 'два', 'дві', 'три', 'чотири', "п'ять", 'десять', 'сто', 'тисяч', 'мільйон']
INTRO = re.compile(r'логотип|заставк|інтро|intro|logo|титр|кінцев\w* карт|end ?card|підписк')
ORDER = ['hook', 'setup', 'escalation', 'twist', 'payoff', 'button', 'loop']

def norm(t): return unicodedata.normalize('NFC', t.replace('\u0301', '')).lower()
def words(t): return [w for w in re.findall(r"[\w'ʼ’-]+", norm(re.sub(r'\[[^\]]*\]', '', t)))]
def stems(t): return {w[:5] for w in words(t) if len(w) >= 4 and w not in FILLER}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('script'); ap.add_argument('--rate', type=float, default=2.5); ap.add_argument('--timing')
    a = ap.parse_args()
    S = json.load(open(a.script, encoding='utf-8')); P = S.get('phrases') or []
    if not P: sys.exit('script_check: no phrases')
    T = json.load(open(a.timing, encoding='utf-8')) if a.timing else None
    real = {p['id']: (p['start'], p['end']) for p in (T or {}).get('phrases', [])}
    # timing per line
    t = 0.0; rows = []
    for p in P:
        n = len(words(p.get('text', ''))); d = (real[p['id']][1] - real[p['id']][0]) if p.get('id') in real else n / a.rate + 0.15
        s0 = real[p['id']][0] if p.get('id') in real else t
        rows.append(dict(p=p, n=n, d=d, s=s0)); t = s0 + d + float(p.get('pause', 0.3))
    total = (T or {}).get('total') or t
    for r in rows: r['pct'] = r['s'] / max(0.1, total) * 100
    checks = []
    def chk(level, name, msg, ok): checks.append(('ok' if ok else level, name, msg))

    chk('WARN', 'premise in one sentence ("premise")', S.get('premise', '—'), bool(S.get('premise')))
    chk('FAIL' if not (6 <= total <= 75) else 'WARN', 'length 8–60 s (standard 18–35 s)', f'{total:.1f} s, {len(P)} lines', 8 <= total <= 60)
    tgt = S.get('target')
    if tgt: chk('WARN', 'length near the target', f'{total:.1f} s vs target {tgt} s', abs(total - tgt) <= max(3, tgt * 0.2))
    # hook
    h = rows[0]; ht = norm(h['p'].get('text', ''))
    slow = [w for w in SLOW_OPEN if ht.startswith(w) or (' ' + w) in ht[:30]]
    chk('FAIL', 'hook does not open slowly (no «Привіт/Сьогодні/Жила-була…»)', ', '.join(slow) or 'ok', not slow)
    chk('FAIL' if h['d'] > 4 else 'WARN', 'hook ≤ 2.5 s', f"{h['d']:.1f} s, {h['n']} words", h['d'] <= 2.5)
    sig = '?' in ht or any(c.isdigit() for c in ht) or any(k in ht for k in HOOK_WORDS) or any(re.search(r'\b' + k + r'\b', ht) for k in NUM_WORDS) or h['p'].get('beat') == 'hook' and h['p'].get('action')
    chk('WARN', 'hook has a signal (conflict, question, number, contrast, flash-forward)', h['p'].get('text', ''), bool(sig))
    # lines
    long_w = [r['p']['id'] for r in rows if r['n'] > 12]; long_d = [r['p']['id'] for r in rows if r['d'] > 4.5]
    chk('FAIL' if any(r['n'] > 16 for r in rows) else 'WARN', 'lines ≤ 12 words', ', '.join(long_w) or 'all short', not long_w)
    chk('WARN', 'a change every ≤ 4.5 s (no line longer)', ', '.join(f"{i} {next(r['d'] for r in rows if r['p']['id']==i):.1f}s" for i in long_d) or 'ok', not long_d)
    words_total = sum(r['n'] for r in rows); rate = words_total / max(0.1, sum(r['d'] for r in rows))
    chk('WARN', 'speech rate 2.2–3.0 words/s', f'{rate:.2f} words/s' + ('' if T else ' (estimated)'), 2.0 <= rate <= 3.2)
    # beats
    beats = [r['p'].get('beat') for r in rows]
    if any(beats):
        miss = [r['p']['id'] for r in rows if not r['p'].get('beat')]
        chk('WARN', 'every line has a beat', ', '.join(miss) or 'ok', not miss)
        bi = [ORDER.index(b) for b in beats if b in ORDER]
        chk('WARN', 'beats in order hook → setup → escalation → twist → payoff', ' → '.join(b or '?' for b in beats), bi == sorted(bi))
        tw = [r for r in rows if r['p'].get('beat') == 'twist']
        chk('FAIL', 'a twist exists', 'none' if not tw else ', '.join(r['p']['id'] for r in tw), bool(tw))
        if tw: chk('WARN', 'twist lands at 55–88 % of the film', f"{tw[0]['pct']:.0f} %", 55 <= tw[0]['pct'] <= 88)
        chk('WARN', 'ends on a payoff/button/loop', beats[-1] or '?', beats[-1] in ('payoff', 'button', 'loop', 'twist'))
        if total >= 18: chk('WARN', 'at least one escalation (films ≥ 18 s)', str(beats.count('escalation')), beats.count('escalation') >= 1)
        if tw:
            k = rows.index(tw[0])
            if k > 0: chk('WARN', 'comic pause 0.3–0.6 s before the twist', f"{float(rows[k-1]['p'].get('pause', 0.3)):.2f} s on '{rows[k-1]['p']['id']}'", float(rows[k-1]['p'].get('pause', 0.3)) >= 0.3)
            lw = words(tw[0]['p'].get('text', ''))
            chk('WARN', 'punch word is the last word of the twist line', (lw[-1] if lw else '—'), bool(lw) and lw[-1] not in FILLER and len(lw[-1]) >= 3)
    else:
        chk('WARN', 'lines carry beats (hook/setup/escalation/twist/payoff)', 'no "beat" fields', False)
    # chains, outro
    chains = sum(len(AND_THEN.findall(norm(r['p'].get('text', '')))) for r in rows)
    chk('WARN', 'no "і потім" chains (use «але» / «тому»)', f'{chains}×', chains == 0)
    cta = [r['p']['id'] for r in rows if any(c in norm(r['p'].get('text', '')) for c in CTA)]
    chk('FAIL', 'no outro / call to action in the film', ', '.join(cta) or 'ok', not cta)
    # sound-off, speakers
    noact = [r['p']['id'] for r in rows if not r['p'].get('action')]
    chk('WARN', 'every line has an "action" (readable with the sound off)', ', '.join(noact) or 'ok', not noact)
    # rule 1: the first frame is already the story — no intro, logo, titles, end cards
    intro = [r['p']['id'] for r in (rows[0], rows[-1]) if INTRO.search(norm(r['p'].get('action', '')))]
    chk('FAIL', 'first frame is already the story (no intro/logo/titles/end card in the actions)', ', '.join(intro) or 'ok', not intro)
    h_act = norm(h['p'].get('action', ''))
    chk('WARN', 'the first frame shows a strange action or paradox (hook "action" from frame 0)', h['p'].get('action', '—')[:60], bool(h_act) and len(words(h_act)) >= 4)
    # rule 2: word = frame — key nouns, numbers and verbs are on screen when they sound ("show" or named in the action)
    miss = []; bad_show = []
    for r in rows:
        p = r['p']; tw = words(p.get('text', '')); act = stems(p.get('action', '')) | {w[:5] for w in words(' '.join(p.get('show', [])))}
        nums = [w for w in tw if w.isdigit() or any(w.startswith(n) for n in NUM_WORDS)]
        key = [w for w in tw if len(w) >= 5 and w not in FILLER]
        seen = [w for w in key if w[:5] in act]; lost = [w for w in nums if w[:5] not in act and not w.isdigit()] + [w for w in nums if w.isdigit() and w not in p.get('action', '') + ' '.join(p.get('show', []))]
        if lost or (key and len(seen) < max(1, len(key) // 3)): miss.append(f"{p['id']}({', '.join(lost or [w for w in key if w[:5] not in act][:3])})")
        bad_show += [f"{p['id']}:{w}" for w in p.get('show', []) if norm(w)[:5] not in {x[:5] for x in tw}]
    chk('WARN', 'word = frame: key words and numbers are seen when heard ("show" or the action)', ', '.join(miss) or 'ok', not miss)
    if bad_show: chk('WARN', '"show" words are words of the line', ', '.join(bad_show), False)
    # rule 4: density — a beat (face, prop, detail) every 0.5–1.5 s
    sparse = []
    for r in rows:
        p = r['p']; nb = len([c for c in re.split(r'[;.,—–]| і | й | потім ', p.get('action', '')) if len(words(c)) >= 2]) + len(p.get('show', []))
        need = (r['d'] + float(p.get('pause', 0.3))) / 1.5
        if p.get('action') and nb + 0.01 < need - 0.5: sparse.append(f"{p['id']} {nb}/{need:.0f}")
    chk('WARN', 'density: a beat (face, prop, detail) every ≤ 1.5 s (count of action clauses + show words)', ', '.join(sparse) or 'ok', not sparse)
    # hook bank (§3a): ≥ 10 scored candidates, line 1 is the best one
    HB = S.get('hooks') or []
    chk('WARN', 'hook bank: ≥ 10 candidate hooks written and scored ("hooks", docs/SCRIPT.md §3a)', f'{len(HB)} written', len(HB) >= 10 and all('score' in x for x in HB))
    if HB and all('score' in x for x in HB):
        best = max(HB, key=lambda x: (float(x['score']), -len(words(x.get('text', '')))))
        chk('WARN', 'line 1 is the top-scored hook', f"best {float(best['score']):g}/10: {best.get('text', '')[:50]}", norm(best.get('text', '')).strip() == norm(h['p'].get('text', '')).strip())
        chk('WARN', 'best hook scores ≥ 7/10 (lower: the premise is weak, go back to §1)', f"{float(best['score']):g}/10", float(best['score']) >= 7)
    # swipe test (§5a): every line has a reason not to swipe
    SW_BAD = re.compile(r'^(так|гортаю)|нічого|ні чого|\bгортаю\b', re.I)
    nosw = [r['p']['id'] for r in rows if not r['p'].get('swipe')]
    badsw = [r['p']['id'] for r in rows if r['p'].get('swipe') and SW_BAD.search(norm(r['p']['swipe']).strip())]
    chk('WARN', 'swipe test: every line has a reason to stay ("swipe", §5a)', ', '.join(nosw) or 'ok', not nosw)
    if badsw: chk('FAIL', 'swipe test: no line where the viewer swipes (rewrite or cut it)', ', '.join(badsw), False)
    sp = {r['p'].get('speaker') for r in rows if r['p'].get('speaker') and r['p'].get('speaker') != 'narrator'}
    voices = S.get('voices') or {}
    nov = [x for x in sp if x not in voices and not any(r['p'].get('voice_id') for r in rows if r['p'].get('speaker') == x)]
    if sp: chk('WARN', 'every character speaker has a voice ("voices")', ', '.join(nov) or 'ok', not nov)
    # loop / open question
    first, last = rows[0]['p'].get('text', ''), rows[-1]['p'].get('text', '')
    shared = stems(first) & stems(last)
    loop = bool(shared) or last.strip().endswith('?') or rows[-1]['p'].get('beat') == 'loop'
    chk('WARN', 'loop ending (last line calls back to the hook, or asks its question)', ('shared: ' + ', '.join(sorted(shared))) if shared else ('question' if last.strip().endswith('?') else 'no callback'), loop)
    q_early = any('?' in r['p'].get('text', '') for r in rows if r['pct'] < 50) or any(r['p'].get('beat') == 'hook' for r in rows)
    chk('WARN', 'an open question/loop set up in the first half', 'yes' if q_early else 'no', q_early)

    print(f"script: {a.script}   premise: {S.get('premise', '—')}")
    print(f"{'line':<10}{'beat':<11}{'start':>6}{'dur':>6}  words  speaker      text")
    for r in rows:
        p = r['p']; print(f"{p['id']:<10}{(p.get('beat') or '-'):<11}{r['s']:>6.1f}{r['d']:>6.1f}  {r['n']:>5}  {(p.get('speaker') or '-'):<12} {p.get('text', '')[:60]}")
    print(f"total {total:.1f} s" + ('' if T else f' (estimated at {a.rate} words/s + pauses; pass --timing after vo.py for the real one)'))
    print('--- script rules (docs/SCRIPT.md) ---')
    for st, nm, msg in checks: print(f'  {st:<4} {nm}: {msg}')
    fails = [c for c in checks if c[0] == 'FAIL']; warns = [c for c in checks if c[0] == 'WARN']
    score = max(0, 100 - 15 * len(fails) - 5 * len(warns))
    print(f"SCRIPT: {'OK' if not fails else 'FAIL (' + ', '.join(c[1] for c in fails) + ')'} — score {score}/100, {len(warns)} warnings")
    sys.exit(1 if fails else 0)

if __name__ == '__main__': main()
