#!/usr/bin/env python3
"""tools/contact_sheet.py — grid contact sheet of rendered key frames (any aspect), with shot captions and QA flags.
  python3 tools/contact_sheet.py out/<name>_keys out/<name>_contact_sheet.png [--title "..."] [--cols 4]
Captions: <frames dir>/captions.json (written by render.py --keys from the scene's META.captions).
If <frames dir>/qa.jsonl exists, frames flagged by the wide-shot QA (tools/qa_frames.py) get a red tag.
"""
import sys, glob, os, json, argparse
from PIL import Image, ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.path.join(ROOT,'engine')); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import font
def build(src,dst,title=None,cols=None,fps=30):
    fs=sorted(glob.glob(os.path.join(src,'f[0-9][0-9][0-9][0-9].png')))
    if not fs: sys.exit(f'no frames in {src}')
    cap={}; cj=os.path.join(src,'captions.json')
    if os.path.exists(cj): cap={int(k):v for k,v in json.load(open(cj,encoding='utf-8')).get('captions',{}).items()}
    flags={}
    try:
        import qa_frames; flags={r['f']:r['why'] for r in qa_frames.analyse(src,quiet=True) if r['why']}
    except Exception: pass
    im0=Image.open(fs[0]); ar=im0.width/im0.height; th=640 if ar<1 else 400; tw=int(th*ar)
    cols=cols or (4 if ar<1 else 3); cols=min(cols,len(fs)); rows=(len(fs)+cols-1)//cols
    S=Image.new('RGB',(cols*tw+(cols+1)*16,rows*(th+50)+16+70),(244,230,203)); d=ImageDraw.Draw(S)
    d.text((16,18),title or f'stickman-kit · {os.path.basename(os.path.normpath(src))} · key frames',font=font(30,True),fill=(40,28,22))
    for i,f in enumerate(fs):
        n=int(os.path.basename(f)[1:5]); im=Image.open(f).convert('RGB').resize((tw,th)); x=16+(i%cols)*(tw+16); y=70+(i//cols)*(th+50)
        S.paste(im,(x,y)); d.text((x,y+th+8),f'{n:04d}  {n/fps:4.1f}s  {cap.get(n,"")}',font=font(19,True),fill=(40,28,22))
        if n in flags: d.rectangle([x,y,x+tw,y+30],fill=(200,40,40)); d.text((x+6,y+4),'QA: '+flags[n][:44],font=font(16,True),fill=(255,255,255))
    os.makedirs(os.path.dirname(os.path.abspath(dst)) or '.',exist_ok=True); S.save(dst); print(dst,S.size); return dst
if __name__=='__main__':
    ap=argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--title'); ap.add_argument('--cols',type=int); a=ap.parse_args()
    build(a.src,a.dst,a.title,a.cols)
