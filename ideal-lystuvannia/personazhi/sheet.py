# Модельний лист: анфас, ¾ (±30°), силуети, 17 виразів двох головних, тон голови в локаціях
import json, re
from PIL import Image, ImageDraw, ImageFont
R = 'renders/'
F = lambda s, b=False: ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{"-Bold" if b else ""}.ttf', s)
W = 2400
BG = (250, 246, 238); INK = (42, 29, 23)
blocks = []

def text_block(lines, h):
    im = Image.new('RGB', (W, h), BG); d = ImageDraw.Draw(im); y = 0
    for t, sz, b in lines:
        d.text((60, y), t, font=F(sz, b), fill=INK); y += int(sz * 1.45)
    return im

def crop_line(p, box=(260, 150, 1660, 980)):
    return Image.open(R + p).crop(box)

codes = open('chars.js', encoding='utf-8').read()
cast = re.findall(r"name: '([^']+)', role: '([^']+)'.*?\n\s*code: '([^']+)'", codes, re.S)
blocks.append(text_block([('«Ідеальне листування» — модельний лист персонажів', 54, True),
                          ('Стиль Б «печиво» · Three.js r170, ACES Filmic, експозиція 0,95 · група сплющена до 0,25 · камера ±35°', 30, False)]
                         + [(f'{n} ({r}):  {c}', 27, False) for n, r, c in cast], 420))

blocks.append(text_block([('1. Анфас (0°) і ¾ (+30° / −30°)', 38, True)], 70))
a, b, c = crop_line('line_front.png'), crop_line('line_34.png'), crop_line('line_34m.png')
row = Image.new('RGB', (W, 0 + a.height), BG)
s = W / (a.width * 1.0)
row = a.resize((W, int(a.height * W / a.width)))
blocks.append(row)
pair = Image.new('RGB', (W, int(b.height * (W / 2) / b.width)), BG)
pair.paste(b.resize((W // 2, pair.height)), (0, 0)); pair.paste(c.resize((W // 2, pair.height)), (W // 2, 0))
d = ImageDraw.Draw(pair); d.text((30, 20), '+30°', font=F(34, True), fill=INK); d.text((W // 2 + 30, 20), '−30°', font=F(34, True), fill=INK)
blocks.append(pair)

blocks.append(text_block([('2. Тест чорного силуету (анфас)', 38, True)], 70))
sil = crop_line('sil.png'); blocks.append(sil.resize((W, int(sil.height * W / sil.width))))

EX = ['нейтральна', 'усмішка', 'радість', 'регіт', 'хитрість', 'подив', 'шок', 'страх', 'гнів',
      'смуток', 'скепсис', 'втома', 'сон', 'провина', 'закоханість', 'серця', 'блюдця']
for who, title in (('vin', 'Він'), ('vona', 'Вона')):
    blocks.append(text_block([(f'3. Вирази: {title} (17)', 38, True)], 70))
    im = Image.open(R + f'expr_{who}.png').convert('RGB')
    sc = W / im.width; im = im.resize((W, int(im.height * sc))); d = ImageDraw.Draw(im)
    cw, chh = W / 6, im.height / 3.06
    for i, e in enumerate(EX):
        x, y = (i % 6) * cw, (i // 6) * chh + 8
        tw = d.textlength(e, font=F(30, True))
        d.rounded_rectangle((x + cw / 2 - tw / 2 - 12, y, x + cw / 2 + tw / 2 + 12, y + 44), 10, fill=(255, 255, 255))
        d.text((x + cw / 2 - tw / 2, y + 4), e, font=F(30, True), fill=INK)
    blocks.append(im)

blocks.append(text_block([('4. Тон голови в локаціях фільму (вимір L*, b* на щоці)', 38, True)], 70))
tone = {(r[0], r[1]): r for r in json.load(open(R + 'tone.json'))}
LOC = [('day', 'Вулиця, день', 'L* 80–90, b* +5…+10'), ('cafe', 'Кафе, інтер\'єр', 'L* 75–88, b* +15…+28'),
       ('night', 'Кімната, 2:00 (телефон)', 'L* 50–70, тепле від камери'), ('dawn', 'Кафе, світанок (фінал)', 'b* +20…+30')]
row = Image.new('RGB', (W, W // 4 + 170), BG); d = ImageDraw.Draw(row)
for i, (k, name, tgt) in enumerate(LOC):
    im = Image.open(R + f'tone_{k}.png').convert('RGB').resize((W // 4 - 20, W // 4 - 20))
    row.paste(im, (i * W // 4 + 10, 0))
    y = W // 4
    d.text((i * W // 4 + 20, y), name, font=F(28, True), fill=INK)
    d.text((i * W // 4 + 20, y + 40), 'ціль: ' + tgt, font=F(23), fill=INK)
    t = ' · '.join(f"{'Він' if w == 'vin' else 'Вона'} {tone[(k, w)][2]:.0f}/{tone[(k, w)][3]:+.0f}" for w in ('vin', 'vona'))
    ok = all(tone[(k, w)][4] for w in ('vin', 'vona'))
    d.text((i * W // 4 + 20, y + 76), t + ('  ✓' if ok else '  ✗'), font=F(23), fill=(40, 120, 60) if ok else (180, 40, 40))
blocks.append(row)

H = sum(b.height for b in blocks) + 40 * len(blocks)
out = Image.new('RGB', (W, H), BG); y = 30
for b in blocks: out.paste(b, (0, y)); y += b.height + 40
out.save('model-sheet.png', optimize=True)
print(out.size)
