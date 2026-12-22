#!/usr/bin/env python3
# engine/render.py — deterministic frame renderer + optional mp4 encode.
# One headless Chromium, one page, software WebGL (SwiftShader) — no GPU needed. Run from the package root or anywhere.
#   python3 engine/render.py --scene <name> --keys --out out/<name>_keys            # the scene's META.keys (+ captions.json)
#   python3 engine/render.py --scene <name> --keys --draft --out out/<name>_draft   # quick preview: half size, small shadow maps
#   python3 engine/render.py --scene <name> --all --draft --step 2 --out out/<name>_draft --mp4 out/<name>_draft.mp4   # draft film @15 fps
#   python3 engine/render.py --scene <name> --frames 20,173,300-310 --out out/x     # list and ranges
#   python3 engine/render.py --scene <name> --all --out out/<name>_film --skip-existing --mp4 out/<name>.mp4
#   python3 engine/render.py --scene <name> --all --aspect 16:9 --out out/<name>_film169      # 1920x1080 re-render (also 1:1)
#   python3 engine/render.py --scene rooftop --spec specs/granny.json --frames 20,173 --out out/granny_roof
#   extra scene URL params: --q 'a=specs/hero.json&b=specs/girl.json'
# Every frame whose scene calls S.qa() appends one JSON line to <out>/qa.jsonl (actor screen boxes) for tools/qa_frames.py.
import sys, os, base64, json, time, argparse, subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kitserve import serve, browser, open_page, ROOT
ASPECTS={'9:16':(1080,1920),'16:9':(1920,1080),'1:1':(1080,1080),'4:5':(1080,1350)}
ap=argparse.ArgumentParser()
ap.add_argument('--scene',default='rooftop'); ap.add_argument('--q',default=''); ap.add_argument('--spec',default=''); ap.add_argument('--frames',default='')
ap.add_argument('--keys',action='store_true'); ap.add_argument('--all',action='store_true'); ap.add_argument('--hero',action='store_true',help='close-up camera (rooftop only)')
ap.add_argument('--skip-existing',action='store_true',help='do not re-render frames whose PNG already exists (resume an interrupted render)')
ap.add_argument('--out',default=os.path.join(ROOT,'out','frames')); ap.add_argument('--mp4',default=''); ap.add_argument('--fps',type=int,default=30)
ap.add_argument('--w',type=int,default=0); ap.add_argument('--h',type=int,default=0)
ap.add_argument('--aspect',default='9:16',choices=list(ASPECTS),help='output frame shape (re-render; vertical FOV is kept)')
ap.add_argument('--draft',action='store_true',help='quick preview: half resolution + smaller shadow maps (+ use --step 2 for films)')
ap.add_argument('--step',type=int,default=1,help='render every Nth frame (draft films); the mp4 is encoded at fps/step')
ap.add_argument('--vo',default='',help='timing JSON for voice-first scenes (overrides the scene default)')
a=ap.parse_args(); os.makedirs(a.out,exist_ok=True)
if not os.path.isdir(os.path.join(ROOT,'scene',a.scene)): sys.exit(f'no such scene: scene/{a.scene} (create it with make_scene.py)')
W,H=ASPECTS[a.aspect]
if a.w: W=a.w
if a.h: H=a.h
if a.draft: W,H=W//2,H//2
def parse_frames(s):
    out=[]
    for tok in [t.strip() for t in s.split(',') if t.strip()]:
        if '-' in tok: lo,hi=tok.split('-'); out+=list(range(int(lo),int(hi)+1))
        else: out.append(int(tok))
    return out
params=[]
if a.spec: params.append('spec='+a.spec)
if (W,H)!=(1080,1920): params.append(f'w={W}&h={H}')
if a.draft: params.append('draft=1')
if a.vo: params.append('vo='+a.vo)
if a.q: params.append(a.q)
q=('?'+'&'.join(params)) if params else ''
png=lambda f: os.path.join(a.out,f'f{f:04d}.png')
with serve() as base, browser() as b:
    logs=[]; pg=open_page(b,f'{base}/scene/{a.scene}/index.html{q}',W,H,logs)
    meta=pg.evaluate('window.META'); print('META',json.dumps(meta,ensure_ascii=False)[:1500]); sys.stdout.flush()
    if meta.get('placeholderTiming'): print('NOTE: placeholder timing (no voice timing JSON yet) — re-render after tools/vo.py')
    if meta.get('hookWarn'): print('HOOK:',meta['hookWarn'])
    if a.keys:
        C=meta.get('C',0); frames=meta.get('keys') or [20,50,78,C-16,C-3,C+46]
        if meta.get('captions'): json.dump({'captions':meta['captions'],'scene':a.scene},open(os.path.join(a.out,'captions.json'),'w'),ensure_ascii=False)
    elif a.all: frames=list(range(0,meta['total'],max(1,a.step)))
    else: frames=parse_frames(a.frames)
    todo=[f for f in frames if not (a.skip_existing and os.path.exists(png(f)) and os.path.getsize(png(f))>1000)]
    if len(todo)<len(frames): print(f'skip-existing: {len(frames)-len(todo)} frames already there, rendering {len(todo)}')
    t0=time.time(); qaf=open(os.path.join(a.out,'qa.jsonl'),'a')
    for i,f in enumerate(todo):
        pg.evaluate('([f,h])=>{ window.QA_INFO=null; return window.renderFrame(f,h); }',[f,a.hero])
        d=pg.evaluate("document.querySelector('canvas').toDataURL('image/png')")
        tmp=png(f)+'.tmp'; open(tmp,'wb').write(base64.b64decode(d.split(',')[1])); os.replace(tmp,png(f))
        qi=pg.evaluate('window.QA_INFO||null')
        if qi: qaf.write(json.dumps(qi)+'\n'); qaf.flush()
        if len(todo)>40 and (i+1)%50==0:
            el=time.time()-t0; print(f'{i+1}/{len(todo)} frames  {el/(i+1):.2f} s/frame  ETA {el/(i+1)*(len(todo)-i-1)/60:.1f} min'); sys.stdout.flush()
    qaf.close()
    if todo: print(f'{len(todo)} frames, {(time.time()-t0)/len(todo):.2f} s/frame  ({W}x{H}{" draft" if a.draft else ""})')
    errs=[l for l in logs if l.startswith('ERR')]
    if logs: print('LOGS','\n'.join(logs[:20]))
    if errs: print(f'WARNING: {len(errs)} page errors — check the frames')
if a.mp4 and frames:
    os.makedirs(os.path.dirname(os.path.abspath(a.mp4)) or '.',exist_ok=True)
    fps=a.fps/max(1,a.step)
    lst=os.path.join(a.out,'_frames.txt')
    with open(lst,'w') as fh:
        for f in sorted(frames):
            if os.path.exists(png(f)): fh.write(f"file '{os.path.abspath(png(f))}'\nduration {1/fps:.6f}\n")
    cmd=['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',lst,'-vf',f'fps={fps:g},scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p','-crf','18' if not a.draft else '24','-preset','medium','-threads','2','-movflags','+faststart',a.mp4]
    subprocess.run(cmd,check=True); print('mp4',a.mp4)
