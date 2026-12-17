# scene/orchard/contact_sheet.py — 4x4 contact sheet of the orchard key frames with beat captions
import sys, glob, os
from PIL import Image, ImageDraw
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','engine'))
from fonts import font
src=sys.argv[1] if len(sys.argv)>1 else 'out/orchard_keys'; dst=sys.argv[2] if len(sys.argv)>2 else 'out/orchard_contact_sheet.png'
CAP={30:'walks in, whistling',100:'sees THE apple',139:'jump 1',240:'jump 3 — so close',272:'tantrum stomp',333:'kicks the tree',372:'ow-ow hop; granny laughs',
 456:'throws his cap',484:'cap stuck too',620:'granny gets up',681:'tok! cane taps the root',701:'BONK',719:'apple bounces to granny',741:'crunch',766:'cap drops back on',862:'2nd apple — joy'}
fs=sorted(glob.glob(os.path.join(src,'f*.png'))); tw,th=360,640; cols=4; rows=(len(fs)+cols-1)//cols
S=Image.new('RGB',(cols*tw+(cols+1)*16,rows*(th+50)+16+70),(244,230,203)); d=ImageDraw.Draw(S)
d.text((16,18),'«1 або 2» stickman-kit · orchard — "Остання яблучка" · 900 f @30fps · key frames',font=font(30,True),fill=(40,28,22))
for i,f in enumerate(fs):
    n=int(os.path.basename(f)[1:5]); im=Image.open(f).convert('RGB').resize((tw,th)); x=16+(i%cols)*(tw+16); y=70+(i//cols)*(th+50)
    S.paste(im,(x,y)); d.text((x,y+th+8),f'{n:03d}  {n/30:4.1f}s  {CAP.get(n,"")}',font=font(19,True),fill=(40,28,22))
S.save(dst); print(dst,S.size)
