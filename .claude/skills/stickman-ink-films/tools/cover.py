#!/usr/bin/env python3
"""tools/cover.py — cover / thumbnail PNG from a key frame + the film title in the kit's ink-on-paper look.
  python3 tools/cover.py out/<name>_keys/f0123.png --title "Останнє морозиво" --out out/<name>_cover.png
  python3 tools/cover.py out/<name>_keys --pick mid --title "..." --badge "1 або 2" --size 1280x720 --out out/<name>_thumb.png
--pick (when given a folder): first|mid|last|<frame number>. --size crops/scales to fill (default: the frame's own size).
Title: big bold letters with an ink outline on a tilted paper banner (top); --sub "..." = a second, legible line (~0.6x title size,
wrapped, yellow ink-outlined letters on its own paper ribbon under the banner); optional round badge (bottom-right), soft vignette.
"""
import os, sys, glob, argparse, textwrap
from PIL import Image, ImageDraw, ImageFilter
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.path.join(ROOT,'engine'))
from fonts import font
INK=(33,23,18); PAPER=(246,236,214); RED=(210,58,46)
def pick_frame(src,how):
    fs=sorted(glob.glob(os.path.join(src,'f[0-9][0-9][0-9][0-9].png')))
    if not fs: sys.exit('no frames in '+src)
    if how=='first': return fs[0]
    if how=='last': return fs[-1]
    if how.isdigit():
        p=os.path.join(src,f'f{int(how):04d}.png'); return p if os.path.exists(p) else fs[len(fs)//2]
    return fs[len(fs)//2]
def fill(im,W,H):
    s=max(W/im.width,H/im.height); im=im.resize((int(im.width*s+0.5),int(im.height*s+0.5)),Image.LANCZOS)
    x=(im.width-W)//2; y=int((im.height-H)*0.35); return im.crop((x,y,x+W,y+H))
def main():
    ap=argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('--title',required=True); ap.add_argument('--out',required=True)
    ap.add_argument('--pick',default='mid'); ap.add_argument('--size',default=''); ap.add_argument('--badge',default='1 або 2'); ap.add_argument('--sub',default='')
    a=ap.parse_args()
    path=pick_frame(a.src,a.pick) if os.path.isdir(a.src) else a.src
    im=Image.open(path).convert('RGB')
    if a.size: W,H=map(int,a.size.lower().split('x')); im=fill(im,W,H)
    W,H=im.size; portrait=H>W
    # vignette + warm grade so the title reads
    v=Image.new('L',(W,H),0); dv=ImageDraw.Draw(v); dv.ellipse([-W*0.25,-H*0.15,W*1.25,H*1.15],fill=255); v=v.filter(ImageFilter.GaussianBlur(W*0.12))
    im=Image.composite(im,Image.blend(im,Image.new('RGB',(W,H),(40,26,20)),0.55),v)
    # title banner
    fs=int((W if portrait else H)*(0.105 if portrait else 0.12)); f=font(fs,True)
    lines=textwrap.wrap(a.title,width=14 if portrait else 22) or [a.title]
    while max(f.getlength(l) for l in lines)>W*0.84 and fs>20: fs-=4; f=font(fs,True)
    lh=int(fs*1.12); bh=lh*len(lines)+int(fs*0.9); bw=int(max(f.getlength(l) for l in lines)+fs*1.3)
    B=Image.new('RGBA',(bw,bh),(0,0,0,0)); db=ImageDraw.Draw(B)
    db.rounded_rectangle([6,6,bw-6,bh-6],radius=int(fs*0.25),fill=PAPER+(255,),outline=INK+(255,),width=max(4,fs//12))
    y=int(fs*0.42)
    for l in lines:
        db.text((bw//2,y),l,font=f,fill=RED,anchor='ma',stroke_width=max(3,fs//14),stroke_fill=INK); y+=lh
    B=B.rotate(-3,resample=Image.BICUBIC,expand=True)
    sh=Image.new('RGBA',B.size,(0,0,0,0)); sh.putalpha(B.split()[3].point(lambda p:int(p*0.45))); sh=sh.filter(ImageFilter.GaussianBlur(10))
    bx=(W-B.width)//2; by=int(H*(0.06 if portrait else 0.05))
    im=im.convert('RGBA'); im.alpha_composite(Image.new('RGBA',sh.size,(20,12,10,0)),(0,0)); im.paste((20,12,10),(bx+10,by+14),sh); im.alpha_composite(B,(bx,by))
    if a.sub:   # the sub line: its own tilted paper ribbon under the title, ~0.6x title size, wrapped, ink-outlined
        sfs=int(fs*0.6); sf=font(sfs,True); sl=textwrap.wrap(a.sub,width=20 if portrait else 34) or [a.sub]
        while max(sf.getlength(l) for l in sl)>W*0.8 and sfs>16: sfs-=2; sf=font(sfs,True)
        slh=int(sfs*1.15); rw=int(max(sf.getlength(l) for l in sl)+sfs*1.4); rh=slh*len(sl)+int(sfs*0.7)
        Rb=Image.new('RGBA',(rw,rh),(0,0,0,0)); dr=ImageDraw.Draw(Rb)
        dr.rounded_rectangle([5,5,rw-5,rh-5],radius=int(sfs*0.2),fill=(255,248,232,255),outline=INK+(255,),width=max(3,sfs//12))
        yy=int(sfs*0.33)
        for l in sl: dr.text((rw//2,yy),l,font=sf,fill=(255,216,74),anchor='ma',stroke_width=max(3,sfs//9),stroke_fill=INK); yy+=slh
        Rb=Rb.rotate(2,resample=Image.BICUBIC,expand=True)
        rs=Image.new('RGBA',Rb.size,(20,12,10,0)); rs.putalpha(Rb.split()[3].point(lambda p:int(p*0.4))); rs=rs.filter(ImageFilter.GaussianBlur(8))
        rx=(W-Rb.width)//2; ry=by+B.height-int(fs*0.15)
        im.alpha_composite(rs,(rx+8,ry+10)); im.alpha_composite(Rb,(rx,ry))
    if a.badge:
        r=int((W if portrait else H)*(0.11 if portrait else 0.12)); cx=W-r-int(W*0.05); cy=H-r-int(H*(0.06 if portrait else 0.07)); d=ImageDraw.Draw(im)
        d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=RED+(255,),outline=INK+(255,),width=max(4,r//10)); bf=font(int(r*0.42),True)
        d.text((cx,cy),a.badge,font=bf,fill=(255,250,240),anchor='mm',stroke_width=max(2,r//30),stroke_fill=INK)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)) or '.',exist_ok=True); im.convert('RGB').save(a.out); print('cover',a.out,im.size,'from',path)
if __name__=='__main__': main()
