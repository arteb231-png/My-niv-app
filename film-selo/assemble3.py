# Збирання: кадри + субтитри (1–2 слова, центр на 70 % висоти) + звук −14 LUFS → mp4.
# FRAMES_DIR=... /tmp/bv/bin/python assemble.py
import json, os, subprocess
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FR = os.environ.get('FRAMES_DIR', '/tmp/claude-0/s/655811221387/scratchpad/r3')
OUT = os.path.join(HERE, 'selyshche-bez-znakiv.mp4')
FPS = 30
W = json.load(open(os.path.join(HERE, 'audio', 'words.json')))['words']
NFR = json.load(open(os.path.join(HERE, 'audio', 'cues.json')))['nfr']
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'

# ---------------------------------------------------------------- субтитри: 1–2 слова, службові слова — до наступного
SHORT = {'й', 'і', 'в', 'у', 'з', 'а', 'по', 'за', 'до', 'на', 'ж', 'ну,', 'це', 'то', 'хто', 'ви', 'теж', 'що', 'та', 'бо', 'їм', 'тут', 'не', 'ніби'}
chunks = []
i = 0
while i < len(W):
    grp = [W[i]]
    txt = W[i]['text']
    if (txt.lower().strip('«»') in SHORT or len(txt.strip('«».,!?—')) <= 2) and i + 1 < len(W):
        grp.append(W[i + 1]); i += 1
    i += 1
    chunks.append(dict(text=' '.join(g['text'] for g in grp).replace(' —', ''), start=grp[0]['start'], end=grp[-1]['end']))
# тире-слова окремо не показуємо
chunks = [c for c in chunks if c['text'].strip('—– ')]
# короткі числівники й займенники зливаємо з наступним словом
GLUE = {'аварій', 'стало', 'кожен', 'чужий', 'людині', 'знак', 'погляд', 'курка', 'просто'}
merged = []
for c in chunks:
    if merged and len(merged[-1]['text'].split()) == 1 and len(c['text'].split()) == 1 \
            and merged[-1]['text'].lower() in GLUE:
        merged[-1] = dict(text=merged[-1]['text'] + ' ' + c['text'], start=merged[-1]['start'], end=c['end'])
    else:
        merged.append(c)
chunks = merged
for k, c in enumerate(chunks):
    nxt = chunks[k + 1]['start'] if k + 1 < len(chunks) else c['end'] + 0.25
    c['show'] = (c['start'] - 0.03, min(nxt, c['end'] + 0.35))


def sub_img(text, Wd, Ht):
    im = Image.new('RGBA', (Wd, Ht), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    size = int(Ht * 0.041)
    font = ImageFont.truetype(FONT, size)
    while d.textlength(text, font=font) > Wd * 0.88:
        size -= 2; font = ImageFont.truetype(FONT, size)
    sw = max(3, int(size * 0.72 * 0.12 + 0.5))  # ≈12 % висоти літери
    d.text((Wd / 2, Ht * 0.70), text, font=font, fill=(255, 255, 255, 255), anchor='mm',
           stroke_width=sw, stroke_fill=(0x1a, 0x12, 0x10, 255))
    return im


def main():
    first = Image.open(os.path.join(FR, 'f_0000.png'))
    Wd, Ht = first.size
    cache = {}
    loud = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', os.path.join(HERE, 'audio', 'mix.wav'), '-af',
                           'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    js = json.loads(loud[loud.rindex('{'):loud.rindex('}') + 1])
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
          f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true,aresample=48000")
    ff = subprocess.Popen(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{Wd}x{Ht}',
                           '-r', str(FPS), '-i', '-', '-i', os.path.join(HERE, 'audio', 'mix.wav'), '-af', af,
                           '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS),
                           '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
    for fr in range(NFR):
        t = fr / FPS
        p = os.path.join(FR, f'f_{fr:04d}.png')
        im = Image.open(p).convert('RGBA')
        for c in chunks:
            if c['show'][0] <= t < c['show'][1]:
                if c['text'] not in cache:
                    cache[c['text']] = sub_img(c['text'], Wd, Ht)
                im.alpha_composite(cache[c['text']])
                break
        ff.stdin.write(im.convert('RGB').tobytes())
    ff.stdin.close(); ff.wait()
    print('OK', OUT)


if __name__ == '__main__':
    if os.environ.get('LIST_SUBS'):
        for c in chunks:
            print(f"{c['show'][0]:6.2f} {c['show'][1]:6.2f}  {c['text']}")
    else:
        main()
