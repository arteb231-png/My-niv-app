import sys, os
from PIL import Image, ImageDraw, ImageFont
src, dst = sys.argv[1], sys.argv[2]
fs = sorted(f for f in os.listdir(src) if f.endswith('.jpg'))
cols = 6; tw, th = 270, 480
rows = (len(fs) + cols - 1) // cols
sheet = Image.new('RGB', (cols * tw, rows * (th + 34)), '#f3ead8')
d = ImageDraw.Draw(sheet); font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
for i, f in enumerate(fs):
    im = Image.open(os.path.join(src, f)).resize((tw, th))
    x, y = (i % cols) * tw, (i // cols) * (th + 34)
    sheet.paste(im, (x, y + 34)); fr = int(f[1:6])
    d.text((x + 8, y + 5), f'f{fr}  {fr/30:.1f}s', fill='#1c1510', font=font)
sheet.save(dst, quality=90)
