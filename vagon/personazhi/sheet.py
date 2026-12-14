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
blocks.append(text_block([('«Вагон, який чекає» — модельний лист персонажів', 54, True),
                          ('Стиль В (напівоб’ємний) · Three.js r170, ACES Filmic, експозиція 0,95 · голова й тулуб z 0,62 · камера вільна', 30, False)]
                         + [(f'{n} ({r}):  {c}', 27, False) for n, r, c in cast], 420))

blocks.append(text_block([('1. Анфас (0°), ¾ (35°), профіль (90°), зі спини (160°)', 38, True)], 70))
ims = [crop_line(f'line_{n}.png', (360, 60, 1560, 1080)) for n in ('front', '34', 'profile', 'back')]
row = Image.new('RGB', (W, int(ims[0].height * (W / 2) / ims[0].width) * 2), BG); d = ImageDraw.Draw(row)
hw = W // 2; hh = row.height // 2
for i, (im, lab) in enumerate(zip(ims, ('0°', '35°', '90°', '160°'))):
    row.paste(im.resize((hw, hh)), ((i % 2) * hw, (i // 2) * hh)); d.text(((i % 2) * hw + 30, (i // 2) * hh + 20), lab, font=F(34, True), fill=INK)
blocks.append(row)

blocks.append(text_block([('2. Тест чорного силуету (анфас)', 38, True)], 70))
sil = crop_line('sil.png'); blocks.append(sil.resize((W, int(sil.height * W / sil.width))))

EX = ['нейтральна', 'усмішка', 'радість', 'регіт', 'хитрість', 'подив', 'шок', 'страх', 'гнів',
      'смуток', 'скепсис', 'втома', 'сон', 'провина', 'закоханість', 'серця', 'блюдця']
for who, title in (('providnytsia', 'Провідниця'), ('pasazhyr', 'Пасажир')):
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

blocks.append(text_block([('4. Тон голови: перон уночі (вимір L*, b* на щоці; ціль L* 50–70, тепле підсвічування)', 38, True)], 70))
tone = {(r[0], r[1]): r for r in json.load(open(R + 'tone.json'))}
row = Image.new('RGB', (W, W // 2 + 120), BG); d = ImageDraw.Draw(row)
im = Image.open(R + 'tone_night.png').convert('RGB').resize((W // 2 - 20, W // 2 - 20)); row.paste(im, (10, 0))
t = ' · '.join(f"{n} L* {tone[('night', w)][2]:.0f}, b* {tone[('night', w)][3]:+.0f}" for w, n in (('providnytsia', 'Провідниця'), ('pasazhyr', 'Пасажир')))
d.text((W // 2 + 30, 60), t, font=F(28, True), fill=(40, 120, 60))
d.text((W // 2 + 30, 120), 'Обидва в коридорі нічної сцени ✓', font=F(28), fill=INK)
blocks.append(row)

H = sum(b.height for b in blocks) + 40 * len(blocks)
out = Image.new('RGB', (W, H), BG); y = 30
for b in blocks: out.paste(b, (0, y)); y += b.height + 40
out.save('model-sheet.png', optimize=True)
print(out.size)
