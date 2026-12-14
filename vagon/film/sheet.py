import sys, glob
from PIL import Image, ImageDraw, ImageFont
fs = sorted(glob.glob('stills/s*.jpg'))
cols = 10; w, h = 180, 320
rows = (len(fs) + cols - 1) // cols
im = Image.new('RGB', (cols * w, rows * (h + 18)), 'white'); d = ImageDraw.Draw(im)
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
for i, p in enumerate(fs):
    x, y = (i % cols) * w, (i // cols) * (h + 18)
    im.paste(Image.open(p).resize((w, h)), (x, y + 18))
    n = int(p[-9:-4]); d.text((x + 4, y + 2), f'{n} · {n/30:.2f}s', font=f, fill='black')
im.save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/s/853207677665/scratchpad/contact.jpg', quality=85)
