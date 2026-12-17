# contact_sheet.py — grid contact sheet of key frames with beat captions (4 columns).
#   python3 scene/<name>/contact_sheet.py out/<name>_keys out/<name>_contact_sheet.png
# Captions and title come from captions.json next to this script: {"title": "...", "captions": {"30": "walk in", ...}}
import sys, glob, os, json
from PIL import Image, ImageDraw
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','engine'))
from fonts import font
here=os.path.dirname(os.path.abspath(__file__)); scene=os.path.basename(here)
os.makedirs(os.path.dirname(os.path.abspath(sys.argv[2] if len(sys.argv)>2 else f'out/{scene}_contact_sheet.png')),exist_ok=True)
src=sys.argv[1] if len(sys.argv)>1 else f'out/{scene}_keys'; dst=sys.argv[2] if len(sys.argv)>2 else f'out/{scene}_contact_sheet.png'
meta={}
if os.path.exists(os.path.join(here,'captions.json')): meta=json.load(open(os.path.join(here,'captions.json')))
CAP={int(k):v for k,v in meta.get('captions',{}).items()}
fs=sorted(glob.glob(os.path.join(src,'f*.png'))); tw,th=360,640; cols=4 if len(fs)>3 else max(1,len(fs)); rows=(len(fs)+cols-1)//cols
S=Image.new('RGB',(cols*tw+(cols+1)*16,rows*(th+50)+16+70),(244,230,203)); d=ImageDraw.Draw(S)
d.text((16,18),meta.get('title',f'stickman-kit · {scene} · key frames'),font=font(30,True),fill=(40,28,22))
for i,f in enumerate(fs):
    n=int(os.path.basename(f)[1:5]); im=Image.open(f).convert('RGB').resize((tw,th)); x=16+(i%cols)*(tw+16); y=70+(i//cols)*(th+50)
    S.paste(im,(x,y)); d.text((x,y+th+8),f'{n:03d}  {n/30:4.1f}s  {CAP.get(n,"")}',font=font(19,True),fill=(40,28,22))
S.save(dst); print(dst,S.size)
