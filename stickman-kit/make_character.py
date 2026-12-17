#!/usr/bin/env python3
"""make_character.py — character sheet / stills for any CHARACTER SPEC.
  python3 make_character.py specs/granny.json --out out/granny/            # sheet.png (turnaround + emotions) + still.png
  python3 make_character.py specs/granny.json --out out/granny/ --rooftop   # + rooftop stills (frames 20 and 173 of the v4 beat)
  python3 make_character.py specs/hero.json --out out/hero/ --still walk --emo happy --bg dusk
  python3 make_character.py --lineup specs/hero.json,specs/granny.json --out out/lineup.png
  python3 make_character.py specs/hero.json --fx-sheet out/hero_fx.png    # LIFE check: face FX + lip-sync mouths + blink
"""
import sys, os, base64, json, argparse, subprocess
ROOT=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(ROOT,'engine'))
from kitserve import serve, browser, open_page
from PIL import Image, ImageDraw
from fonts import font
TURN=['stand','flip:stand','front:stand','walk','action','proud']; EMOS=['neutral','happy','surprised','angry','sad']
def rel(p): return os.path.relpath(os.path.abspath(p),ROOT)
def view(b,base,specs,slots,emos=None,w=3000,h=1150,bg='studio',spacing=1.15,f=4,extra=''):
    q=f"specs={','.join(rel(s) for s in specs)}&slots={','.join(slots)}&w={w}&h={h}&bg={bg}&spacing={spacing}"+(f"&emos={','.join(emos)}" if emos else '')+extra
    logs=[]; pg=open_page(b,f'{base}/scene/neutral/index.html?{q}',w,h,logs); pg.evaluate(f'window.renderView({f})')
    d=pg.evaluate("document.querySelector('canvas').toDataURL('image/png')"); pg.close()
    if any(l.startswith('ERR') for l in logs): print('\n'.join(logs))
    import io; return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
def label(img,texts):
    d=ImageDraw.Draw(img); f=font(30,True); n=len(texts)
    for i,t in enumerate(texts):
        x=int((i+0.5)*img.width/n); d.text((x,img.height-48),t,font=f,fill=(33,23,18),anchor='mm')
    return img
def sheet(b,base,spec,out,bg):
    name=json.load(open(spec)).get('name',os.path.basename(spec))
    turn=label(view(b,base,[spec],TURN,bg=bg),['3/4 right','3/4 left','3/4 front','walk','action','proud'])
    emo=label(view(b,base,[spec],EMOS,EMOS,bg=bg),EMOS)
    W=turn.width; S=Image.new('RGB',(W,90+turn.height+emo.height+20),(244,230,203)); d=ImageDraw.Draw(S)
    d.text((30,22),f'«1 або 2» stickman-kit · {name}',font=font(44,True),fill=(33,23,18))
    d.text((W-30,34),'turnaround / emotions',font=font(30),fill=(110,85,70),anchor='ra')
    S.paste(turn,(0,90)); S.paste(emo,(0,90+turn.height+10)); S.save(os.path.join(out,'sheet.png')); return S
if __name__=='__main__':
    ap=argparse.ArgumentParser(); ap.add_argument('spec',nargs='?',default=os.path.join(ROOT,'specs','hero.json')); ap.add_argument('--out',default=os.path.join(ROOT,'out','char'))
    ap.add_argument('--still',default='proud'); ap.add_argument('--emo',default='happy'); ap.add_argument('--bg',default='studio'); ap.add_argument('--rooftop',action='store_true'); ap.add_argument('--lineup',default='')
    ap.add_argument('--fx-sheet',default='',help='PNG: every face FX (storykit fx names) + talk mouths closed/mid/open + blink')
    a=ap.parse_args()
    with serve() as base, browser() as b:
        if a.fx_sheet:
            FX=['red_face','sweat','steam','sparks','hearts','question','exclamation','blush']; emos=['neutral','scared','rage','shock','happy','surprised','surprised','happy']
            r1=label(view(b,base,[a.spec]*8,['stand']*8,emos,w=3600,h=1250,bg=a.bg,spacing=1.0,extra='&ffx='+','.join(FX)+'&breathe=0'),FX)
            r2=label(view(b,base,[a.spec]*5,['stand']*5,['neutral']*5,w=2400,h=1250,bg=a.bg,spacing=1.0,extra='&talk=0,0.45,0.9,-,-&blink=0,0,0,0,1&breathe=0'),['talk closed','talk mid','talk open','eyes open','blink'])
            W=max(r1.width,r2.width); S=Image.new('RGB',(W,r1.height+r2.height+10),(244,230,203)); S.paste(r1,(0,0)); S.paste(r2,((W-r2.width)//2,r1.height+10))
            os.makedirs(os.path.dirname(os.path.abspath(a.fx_sheet)) or '.',exist_ok=True); S.save(a.fx_sheet); print(a.fx_sheet); sys.exit()
        if a.lineup:
            sp=a.lineup.split(','); img=view(b,base,sp,['stand']*len(sp),['happy']*len(sp),w=3000,h=1300,bg=a.bg,spacing=1.25)
            os.makedirs(os.path.dirname(os.path.abspath(a.out)) or '.',exist_ok=True); img.save(a.out); print(a.out); sys.exit()
        os.makedirs(a.out,exist_ok=True); sheet(b,base,a.spec,a.out,a.bg)
        view(b,base,[a.spec],[a.still],[a.emo],w=1080,h=1920,bg=a.bg).save(os.path.join(a.out,'still.png'))
    if a.rooftop:
        subprocess.run([sys.executable,os.path.join(ROOT,'engine','render.py'),'--scene','rooftop','--spec',rel(a.spec),'--frames','20,173','--out',os.path.join(a.out,'rooftop')],check=True)
    print('done',a.out)
