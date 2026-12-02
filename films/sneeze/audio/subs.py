# Субтитри ASS: 1–2 слова, службові слова йдуть з наступним, базова лінія на 70 % висоти (§8)
import json, re
W = json.load(open('audio/words.json'))
F = lambda v: v + 1.0 if v < 38.62 else v + 1.9
SERV = {'у','в','і','й','а','на','що','не','щоб','з','та','її','це','цей','до','по','за','А','І','На','Я'}
toks = [(w, F(s), F(e)) for w, s, e in W if w != '—']
cards = []; i = 0
while i < len(toks):
    w, s, e = toks[i]; txt = [w]; j = i + 1
    bare = re.sub(r'[^\w]', '', w)
    if bare in SERV and j < len(toks): txt.append(toks[j][0]); e = toks[j][2]; j += 1
    elif j < len(toks) and len(bare) <= 4 and re.sub(r'[^\w]', '', toks[j][0]) not in SERV and not re.search(r'[.!?…:]$', w) and toks[j][1] - e < 0.15 and len(toks[j][0]) <= 6:
        txt.append(toks[j][0]); e = toks[j][2]; j += 1
    cards.append([' '.join(txt).upper(), s, e]); i = j
for k in range(len(cards) - 1):
    nxt = cards[k + 1][1]; cards[k][2] = min(max(cards[k][2] + 0.12, cards[k][1] + 0.35), nxt) if nxt - cards[k][1] < 0.9 else max(cards[k][2] + 0.15, cards[k][1] + 0.4)
cards[-1][2] += 0.6
def ts(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f'{h}:{m:02d}:{s:05.2f}'
hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: S,Inter ExtraBold,86,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,1,0,1,8,3,2,80,80,576,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
punch = {'НЕМА.', 'ШКОЛИ!', 'МОСТУ!', 'НІ.', 'ТИША.', 'ЧИХ?', 'КВІТКУ.', 'ПОВЕРНУЛОСЯ!', 'БРОККОЛІ.', 'БАЧИЛА!', 'НІС…', 'ПИЛОК.'}
out = [hdr]
for t, s, e in cards:
    pop = r'{\fscx120\fscy120\t(0,200,\fscx100\fscy100)}' if any(p in t for p in punch) else r'{\fscx106\fscy106\t(0,90,\fscx100\fscy100)}'
    out.append(f'Dialogue: 0,{ts(s)},{ts(e)},S,,0,0,0,,{pop}{t}\n')
open('audio/subs.ass', 'w').write(''.join(out))
d = [c[2] - c[1] for c in cards]; print(len(cards), 'карток; середня', round(sum(d) / len(d), 2), 'с')
