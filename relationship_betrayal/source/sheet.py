import sys, glob
from PIL import Image, ImageDraw
fs = sorted(glob.glob(sys.argv[1] + '/f*.png')); cols = int(sys.argv[3]) if len(sys.argv) > 3 else 8
im0 = Image.open(fs[0]); w, h = im0.size; s = 200 / w; tw, th = int(w * s), int(h * s)
rows = (len(fs) + cols - 1) // cols; sheet = Image.new('RGB', (cols * tw, rows * (th + 16)), 'white'); d = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGB').resize((tw, th)); x, y = (i % cols) * tw, (i // cols) * (th + 16)
    sheet.paste(im, (x, y + 16)); fr = int(f.split('/')[-1][1:5]); d.text((x + 4, y + 2), f'{fr} ({fr/30:.1f}s)', fill='black')
    d.line([(x, y + 16 + int(th * 0.7)), (x + tw, y + 16 + int(th * 0.7))], fill=(255, 0, 255))
sheet.save(sys.argv[2])
