#!/usr/bin/env python3
"""tools/qa_frames.py — automatic framing QA for rendered frames (key frames or a whole film).
  python3 tools/qa_frames.py out/<name>_keys [--min-h 0.30] [--min-contrast 0.11] [--json out/qa.json] [--no-dof]
Uses <dir>/qa.jsonl (actor screen boxes + head circles logged by render.py when the scene calls S.qa()) plus the PNGs.
PIXEL MASK: when the scene passes the card (S.qa(f,[{st,R,P,card}])), each actor also carries px = the REAL drawn ink of its card
projected to the screen (tight bbox, cov = share of ink inside the frame, headOut = share of head ink outside, edges touched);
SMALL / CUT / HEADCUT then use those pixels (CUT: cov < 98.5 %; HEADCUT: > 4 % of the head ink outside) instead of the stick-figure estimate.
Level A (fix before delivery):
  SMALL      wide/medium shot and the biggest actor is < min-h of the frame height (move in / lower distance)
  (frames inside a camera move between two framings — QA_INFO.transit — and bystanders in MS/MCU get EDGE notes instead)
  CUT        an actor's body leaves the frame in a wide/medium shot (somebody cut off)
  HEADCUT    a head crosses the frame edge (any shot size; book §13.8 "never cut the head")
  HIGHEYE    close-up (head radius > 8 % H) with the head centre above 12 % of the height (book §23.2)
  SUBBAND    eyes or mouth of a close/medium actor inside the subtitle band 62–78 % of the height (book §13.8, §15.6)
  LOWCON     ink/colour contrast inside the actor box is too low (haze: autoHaze, fog far, closer camera, darker backdrop)
Level B (note): EYEHIGH20 (close-up head centre 12–20 %), EDGE (a secondary actor partly outside a close shot — normal),
  DOF (centre/edge sharpness ratio outside 2.5–9 on a medium/close frame; book target 4–7, wide shots exempt).
Close shots (CU/ECU: head radius > 8 % H or body > 80 % H) may crop bodies on purpose: only HEADCUT/HIGHEYE apply to them.
"""
import os, sys, json, glob, argparse, statistics
from PIL import Image, ImageStat, ImageFilter
def lum_std(im,box):
    x0,y0,x1,y1=box; x0=max(0,x0); y0=max(0,y0); x1=min(im.width,x1); y1=min(im.height,y1)
    if x1-x0<8 or y1-y0<8: return None
    st=ImageStat.Stat(im.crop((x0,y0,x1,y1)).convert('L')); return st.stddev[0]/255
def sharp_ratio(im):
    g=im.convert('L'); w,h=g.size; g=g.resize((w//2,h//2)); w,h=g.size; e=g.filter(ImageFilter.FIND_EDGES)
    c=ImageStat.Stat(e.crop((int(w*0.3),int(h*0.3),int(w*0.7),int(h*0.7)))).var[0]
    bands=[e.crop((0,0,w,int(h*0.12))),e.crop((0,int(h*0.12),int(w*0.12),int(h*0.88))),e.crop((int(w*0.88),int(h*0.12),w,int(h*0.88)))]
    ed=sum(ImageStat.Stat(b).var[0] for b in bands)/3
    return c/max(ed,1e-3)
def analyse(src,min_h=0.30,min_con=0.11,quiet=False,dof=True):
    info={}
    p=os.path.join(src,'qa.jsonl')
    if os.path.exists(p):
        for line in open(p):
            try: d=json.loads(line); info[d['f']]=d
            except Exception: pass
    res=[]
    for f in sorted(glob.glob(os.path.join(src,'f[0-9][0-9][0-9][0-9].png'))):
        n=int(os.path.basename(f)[1:5]); im=Image.open(f).convert('RGB'); why=[]; note=[]; q=info.get(n); hmax=None; con=None; shot='?'; sr=None
        if q and q.get('actors'):
            W,H=q['W'],q['H']; sx=im.width/W; sy=im.height/H; A=q['actors']
            vis=[a for a in A if not (a['x1']<0 or a['x0']>W or a['y1']<0 or a['y0']>H)]
            for a in A:   # pixel mask (S.qa with card): the real drawn ink replaces the geometric estimate
                if a.get('px'): a['geo_h']=a['h']; a['h']=a['px']['h']
            hmax=max((a['h'] for a in vis),default=0)
            size=q.get('size')   # shot size from autoCamera's plan (S.setCamera(keys,{plan})), if the scene uses it
            close=[a for a in vis if a.get('hr',0)>0.08*H or a['h']>0.8]
            if size in ('CU','ECU') and vis: close=[max(vis,key=lambda a:a.get('hr',0))]   # the close subject = the biggest head
            elif close and size in ('MS','WS','EWS','MCU'): close=[]
            shot='insert' if size=='INSERT' else 'close' if (close or size in ('CU','ECU')) else 'mcu' if size=='MCU' else ('medium' if hmax>=0.42 else 'wide')
            mh=min_h*(0.84 if size in ('WS','EWS') else 1.0)   # WS: book §14 wide shots may go to ~25 % (compromise with the 30 % style rule)
            if size!='EWS' and shot in ('wide','medium') and hmax<mh: why.append(f'SMALL h={hmax*100:.0f}%')
            subj=q.get('subj')    # actor indices the shot is about (autoCamera beats with actorSubject(...,{id:i}))
            for i,a in enumerate(A):
                if a not in vis: continue
                secondary = bool(subj) and i not in subj and (shot in ('medium','mcu') or size in ('MS','MCU'))   # a bystander at the edge of a medium shot = note
                # mid-move frames (between two framings): actors sweeping past the edge are part of the move (book §13.7 fly-by/arc) -> note
                secondary = secondary or bool(q.get('transit'))
                hx,hy,hr=a.get('hx'),a.get('hy'),a.get('hr'); px=a.get('px')
                if px:   # pixel-accurate path
                    if px['headOut']>0.04:
                        if shot=='insert' or secondary or (shot=='close' and close and a not in close): note.append(f'EDGE actor{i}')
                        else: why.append(f"HEADCUT actor{i} {px['headOut']*100:.0f}%px")
                    if a in close and hy is not None:
                        if hy<0.12*H: why.append(f'HIGHEYE actor{i} {hy/H*100:.0f}%')
                        elif hy<0.20*H: note.append(f'EYEHIGH20 actor{i}')
                    if hy is not None and (a in close or (shot in ('wide','medium','mcu') and a['h']>=0.42)):
                        for yy in (hy, hy+0.45*hr):
                            if 0.62*H<=yy<=0.78*H: why.append(f'SUBBAND actor{i}'); break
                    side=any(e in px['edges'] for e in 'LRT'); out=px['cov']<0.985
                    if out:
                        if shot=='insert' or secondary or (shot=='close' and a not in close): note.append(f"EDGE actor{i}")
                        elif shot=='mcu':
                            if side: why.append(f"CUT actor{i} {(1-px['cov'])*100:.0f}%px")
                        elif shot in ('wide','medium'): why.append(f"CUT actor{i} {(1-px['cov'])*100:.0f}%px")
                    c=lum_std(im,(int(max(0,px['x0'])*sx),int(max(0,px['y0'])*sy),int(min(W,px['x1'])*sx),int(min(H,px['y1'])*sy)))
                    if c is not None: con=c if con is None else min(con,c)
                    continue
                if hr is not None:
                    R=hr*(1.0 if size=='ECU' else 1.15)
                    if hx-R<-0.01*W or hx+R>1.01*W or hy-R<-0.01*H:
                        if shot=='insert' or secondary or (shot=='close' and close and a not in close): note.append(f'EDGE actor{i}')
                        else: why.append(f'HEADCUT actor{i}')
                    if a in close:
                        if hy<0.12*H: why.append(f'HIGHEYE actor{i} {hy/H*100:.0f}%')
                        elif hy<0.20*H: note.append(f'EYEHIGH20 actor{i}')
                    if a in close or (shot in ('wide','medium','mcu') and a['h']>=0.42):
                        for yy in (hy, hy+0.45*hr):
                            if 0.62*H<=yy<=0.78*H: why.append(f'SUBBAND actor{i}'); break
                body_out=a['y0']<-0.02*H or a['y1']>1.02*H or a['x0']<-0.02*W or a['x1']>1.02*W
                side_out=a['y0']<-0.02*H or a['x0']<-0.02*W or a['x1']>1.02*W
                if body_out:
                    if shot=='insert' or secondary or (shot=='close' and a not in close): note.append(f'EDGE actor{i}')
                    elif shot=='mcu':
                        if side_out: why.append(f'CUT actor{i}')
                    elif shot in ('wide','medium'): why.append(f'CUT actor{i}')
                c=lum_std(im,(int(a['x0']*sx),int(a['y0']*sy),int(a['x1']*sx),int(a['y1']*sy)))
                if c is not None: con=c if con is None else min(con,c)
            if con is not None and con<min_con: why.append(f'LOWCON {con:.3f}')
            if dof and shot in ('close','medium','mcu','insert'):
                sr=sharp_ratio(im)
                if sr<2.5 or sr>9: note.append(f'DOF {sr:.1f}')
        else:
            c=ImageStat.Stat(im.convert('L')).stddev[0]/255; con=c
            if c<min_con*0.8: why.append(f'LOWCON(frame) {c:.3f}')
        res.append({'f':n,'h':hmax,'shot':shot,'contrast':None if con is None else round(con,3),'dof':None if sr is None else round(sr,2),'camDist':(q or {}).get('camDist'),'fov':(q or {}).get('fov'),'why':', '.join(dict.fromkeys(why)),'note':', '.join(dict.fromkeys(note))})
    if not quiet:
        bad=[r for r in res if r['why']]; nb=[r for r in res if r['note'] and not r['why']]
        print(f'QA {src}: {len(res)} frames, {len(bad)} flagged  (min actor height {min_h*100:.0f}%, min contrast {min_con})')
        for r in bad: print(f"  f{r['f']:04d}  {r['why']}  ({r['shot']}, camDist {r['camDist']}, fov {r['fov']})")
        if nb: print(f'  notes (level B) on {len(nb)} frames: '+'; '.join(f"f{r['f']:04d} {r['note']}" for r in nb[:12])+(' …' if len(nb)>12 else ''))
        ds=[r['dof'] for r in res if r['dof'] is not None]
        if ds: print(f'  DOF centre/edge sharpness on medium/close frames: median {statistics.median(ds):.1f} (book target 4–7, FAIL < 2.5 or > 9)')
        if any('LOWCON' in r['why'] for r in bad): print('  fix LOWCON: createStage({autoHaze:true}) / larger fog far / closer camera / darker backdrop behind the actor')
        if any('SMALL' in r['why'] for r in bad): print('  fix SMALL: frame tighter (frameShot WS/MS) — wide/medium shots: characters ≥ 30 % of frame height')
        if any('SUBBAND' in r['why'] for r in bad): print('  fix SUBBAND: move the FRAME, not the subtitle — raise the target (dy) so eyes/mouth sit above 62 % of the height')
    return res
if __name__=='__main__':
    ap=argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('--min-h',type=float,default=0.30); ap.add_argument('--min-contrast',type=float,default=0.11); ap.add_argument('--json'); ap.add_argument('--no-dof',action='store_true')
    a=ap.parse_args(); r=analyse(a.src,a.min_h,a.min_contrast,dof=not a.no_dof)
    if a.json: json.dump(r,open(a.json,'w'),indent=1)
