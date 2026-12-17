#!/usr/bin/env python3
# engine/render.py — deterministic frame renderer + optional mp4 encode.
# One headless Chromium, one page, software WebGL (SwiftShader) — no GPU needed. Run from the package root or anywhere.
#   python3 engine/render.py --scene <name> --keys --out out/<name>_keys            # the scene's META.keys
#   python3 engine/render.py --scene <name> --frames 20,173,300-310 --out out/x     # list and ranges
#   python3 engine/render.py --scene <name> --all --out out/<name>_film --skip-existing --mp4 out/<name>.mp4
#   python3 engine/render.py --scene rooftop --spec specs/granny.json --frames 20,173 --out out/granny_roof
#   extra scene URL params: --q 'a=specs/hero.json&b=specs/girl.json'
import sys, os, base64, json, time, argparse, subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kitserve import serve, browser, open_page, ROOT
ap=argparse.ArgumentParser()
ap.add_argument('--scene',default='rooftop'); ap.add_argument('--q',default=''); ap.add_argument('--spec',default=''); ap.add_argument('--frames',default='')
ap.add_argument('--keys',action='store_true'); ap.add_argument('--all',action='store_true'); ap.add_argument('--hero',action='store_true',help='close-up camera (rooftop only)')
ap.add_argument('--skip-existing',action='store_true',help='do not re-render frames whose PNG already exists (resume an interrupted render)')
ap.add_argument('--out',default=os.path.join(ROOT,'out','frames')); ap.add_argument('--mp4',default=''); ap.add_argument('--fps',type=int,default=30)
ap.add_argument('--w',type=int,default=1080); ap.add_argument('--h',type=int,default=1920)
a=ap.parse_args(); os.makedirs(a.out,exist_ok=True)
if not os.path.isdir(os.path.join(ROOT,'scene',a.scene)): sys.exit(f'no such scene: scene/{a.scene} (create it with make_scene.py)')
def parse_frames(s):
    out=[]
    for tok in [t.strip() for t in s.split(',') if t.strip()]:
        if '-' in tok: lo,hi=tok.split('-'); out+=list(range(int(lo),int(hi)+1))
        else: out.append(int(tok))
    return out
q=('?spec='+a.spec) if a.spec else ''
if a.w!=1080 or a.h!=1920: q+=('&' if q else '?')+f'w={a.w}&h={a.h}'
if a.q: q+=('&' if q else '?')+a.q
png=lambda f: os.path.join(a.out,f'f{f:04d}.png')
with serve() as base, browser() as b:
    logs=[]; pg=open_page(b,f'{base}/scene/{a.scene}/index.html{q}',a.w,a.h,logs)
    meta=pg.evaluate('window.META'); print('META',json.dumps(meta)); sys.stdout.flush()
    if a.keys: C=meta.get('C',0); frames=meta.get('keys') or [20,50,78,C-16,C-3,C+46]
    elif a.all: frames=list(range(meta['total']))
    else: frames=parse_frames(a.frames)
    todo=[f for f in frames if not (a.skip_existing and os.path.exists(png(f)) and os.path.getsize(png(f))>1000)]
    if len(todo)<len(frames): print(f'skip-existing: {len(frames)-len(todo)} frames already there, rendering {len(todo)}')
    t0=time.time()
    for i,f in enumerate(todo):
        pg.evaluate('([f,h])=>window.renderFrame(f,h)',[f,a.hero])
        d=pg.evaluate("document.querySelector('canvas').toDataURL('image/png')")
        tmp=png(f)+'.tmp'; open(tmp,'wb').write(base64.b64decode(d.split(',')[1])); os.replace(tmp,png(f))
        if len(todo)>40 and (i+1)%50==0:
            el=time.time()-t0; print(f'{i+1}/{len(todo)} frames  {el/(i+1):.2f} s/frame  ETA {el/(i+1)*(len(todo)-i-1)/60:.1f} min'); sys.stdout.flush()
    if todo: print(f'{len(todo)} frames, {(time.time()-t0)/len(todo):.2f} s/frame')
    errs=[l for l in logs if l.startswith('ERR')]
    if logs: print('LOGS','\n'.join(logs[:20]))
    if errs: print(f'WARNING: {len(errs)} page errors — check the frames')
if a.mp4 and frames:
    os.makedirs(os.path.dirname(os.path.abspath(a.mp4)) or '.',exist_ok=True)
    cmd=['ffmpeg','-y','-loglevel','error','-framerate',str(a.fps),'-start_number',str(frames[0]),'-i',os.path.join(a.out,'f%04d.png'),'-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','medium','-threads','2','-movflags','+faststart',a.mp4]
    subprocess.run(cmd,check=True); print('mp4',a.mp4)
