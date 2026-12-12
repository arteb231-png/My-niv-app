# «Чашка кави». Пословні субтитри за §15: 1–2 слова, центр рядка на 70 % висоти, Inter Black, біле з темною обводкою.
import json
w = json.load(open('audio/words.json'))
G = [(g, ' '.join(w[i]['w'] for i in g)) for g in json.load(open('groups.json'))]
assert sorted(i for g, _ in G for i in g) == list(range(6, 121))   # хук і питання — плашкою й карткою
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h}:{m:02d}:{s:05.2f}'
out = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1080', 'PlayResY: 1920', 'WrapStyle: 2', 'ScaledBorderAndShadow: yes', '',
'[V4+ Styles]', 'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
'Style: Sub,Inter Black,78,&H00FFFFFF,&H00FFFFFF,&H00171D2A,&H8C000000,0,0,0,0,100,100,0.5,0,1,6.5,3.5,5,60,60,0,1',
'Style: Title,Inter Black,96,&H00F0F0F0,&H00FFFFFF,&H00141418,&H96000000,0,0,0,0,100,100,6,0,1,6,4,8,60,60,0,1',
'Style: Ep,Inter Black,52,&H004A9AF2,&H00FFFFFF,&H00141418,&H96000000,0,0,0,0,100,100,2,0,1,5,3,8,60,60,0,1', '', '[Events]',
'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']
for k, (g, txt) in enumerate(G):
    st = w[g[0]]['s'] - 0.04
    en = min(w[G[k + 1][0][0]]['s'] - 0.04, w[g[-1]]['e'] + 0.9) if k + 1 < len(G) else w[g[-1]]['e'] + 0.6
    out.append(f'Dialogue: 0,{ts(max(0, st))},{ts(en)},Sub,,0,0,0,,{{\\an5\\pos(540,1344)}}{txt}')
out.append(r'Dialogue: 1,0:00:00.35,0:00:04.20,Title,,0,0,0,,{\an8\pos(540,200)\fs88\fad(200,300)}ЧИ МОЖНА ПОВЕРНУТИ\NПОЧУТТЯ ПІСЛЯ ЗРАДИ?')
out.append(r'Dialogue: 1,0:00:20.30,0:00:22.30,Ep,,0,0,0,,{\an8\pos(540,230)\fs96\fad(150,300)}365 ДНІВ')
open('subs.ass', 'w').write('\n'.join(out) + '\n')
d = [(w[G[k+1][0][0]]['s'] - w[g[0]]['s']) for k, (g, _) in enumerate(G[:-1])]
print(len(G), 'груп; тривалість мін %.2f, медіана %.2f, макс %.2f' % (min(d), sorted(d)[len(d)//2], max(d)))
print('коротші за 0.35:', sum(x < 0.35 for x in d), ' довші за 0.65:', sum(x > 0.65 for x in d))
