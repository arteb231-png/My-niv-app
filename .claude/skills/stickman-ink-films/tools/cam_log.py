#!/usr/bin/env python3
# tools/cam_log.py — camera report against the rule book (§13, §14, §23): is the camera alive, smooth, well cut?
#   python3 tools/cam_log.py --scene cake [--vo out/x_timing.json] [--json out/cake_cam.json] [--q 'a=..']
# Loads the scene in headless Chromium and evaluates the FINAL camera of every frame (S.camInfo: spline track + FX + life +
# guards + roll; no pixels rendered — seconds, not minutes). Prints the per-shot table (shots = META.beats) and the film metrics:
#   moving frames ≥ 90 % (FAIL <)          longest still ≤ 36 frames (FAIL >, target ≤ 24)
#   cuts (incl. whips) ≤ 10 per 60 s        median take ≥ 5 s (target ≥ 7)
#   HYBRID: lists every intentional hard cut with its kind (reaction/insert/reverse/scene/cut), the take
#   after it and whether that shot is alive right after the cut; brief reaction/insert cuts (<= 2.5 s) are left out
#   of the base-take median, so they do not fail the median when the pacing is balanced.
#   composition changes 28–40 per 60 s      no composition > 3.5 s (max), ≤ 2 static compositions > 4 s, none > 11 s
#   roll 1–4° in 45–65 % of frames          angular-speed jerks (> 4 °/s change between frames, outside cuts/whips)
#   speed jerks (> 10 % + 0.1 m/s)          first frame already moving      whips ≤ 4 frames
#   eye-level guard (camera raised to the shoulder line), ceiling clamps, camera inside geometry (< 0.15 m)
#   mean screen speed in % of frame width per frame (book: indoor dialogue 1.1–1.9, hold drift 0.2–0.6)
# A frame "moves" if camera ≥ 0.15 m/s, or turns ≥ 2 °/s, or scale changes ≥ 0.2 %/frame, or the target shifts ≥ 0.08 % of the distance/frame.
import sys, os, json, argparse, math, statistics
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,os.path.join(ROOT,'engine'))
from kitserve import serve, browser, open_page
ap=argparse.ArgumentParser(); ap.add_argument('--scene',required=True); ap.add_argument('--vo',default=''); ap.add_argument('--json',default='')
ap.add_argument('--q',default=''); ap.add_argument('--quiet',action='store_true'); a=ap.parse_args()
q='?draft=1'+('&vo='+a.vo if a.vo else '')+('&'+a.q if a.q else '')
JS='''(n)=>{const S=window.__stage, out=[]; for(let f=0;f<n;f++){ const i=S.camInfo(f); out.push(i); } return {rows:out, plan:(window.META&&window.META.camPlan)||null, warn:(window.META&&window.META.camWarn)||null, tr:S.camTrack?{cuts:S.camTrack.cuts,cutKinds:S.camTrack.cutKinds||{},whips:S.camTrack.whips,takes:S.camTrack.takes}:null, guard:S.cameraGuard};}'''
with serve() as base, browser() as b:
    logs=[]; pg=open_page(b,f'{base}/scene/{a.scene}/index.html{q}',270,480,logs)
    meta=pg.evaluate('window.META'); total=meta['total']
    if not pg.evaluate('!!(window.__stage&&window.__stage.camInfo)'):
        print(f'cam_log: scene {a.scene} does not use engine/stage.js (own camera code) — nothing to check'); sys.exit(0)
    R=pg.evaluate(JS,total)
rows=R['rows']; FPS=30; N=len(rows); dur=N/FPS
tr=R['tr'] or {'cuts':[],'whips':[],'takes':[]}
cutset=set(tr['cuts']); whipset=set(f for w in tr['whips'] for f in range(w[0]+1,w[1]+1))
near_cut=set(); [near_cut.update(range(c-2,c+3)) for c in list(cutset)+list(whipset)]
near_cut.update(f+j for f,r in enumerate(rows) if r.get('intentional') for j in range(0,3))   # impact shake = intentional jerk (§23.1)
for _p in (R.get('plan') or []):   # carried cuts (carry:'through'|'slide', enter:'close'): their speed ramps into/out of the cut are intentional
    if _p.get('carry') or _p.get('enter'): near_cut.update(range(_p['at']-14,_p['at']+27))
def sub(p,q): return [p[0]-q[0],p[1]-q[1],p[2]-q[2]]
def norm(v): return math.sqrt(sum(x*x for x in v))
def unit(v): n=norm(v) or 1; return [x/n for x in v]
moving=[False]*N; vel=[0.0]*N; rot=[0.0]*N; scr=[0.0]*N
for f in range(1,N):
    r0,r1=rows[f-1],rows[f]
    if f in cutset: moving[f]=True; continue
    v=norm(sub(r1['pos'],r0['pos']))*FPS
    d0=unit(sub(r0['tgt'],r0['pos'])); d1=unit(sub(r1['tgt'],r1['pos']))
    ang=math.degrees(math.acos(max(-1,min(1,sum(x*y for x,y in zip(d0,d1))))))*FPS
    sc=abs(r1['d']/r0['d']-1)+abs(math.tan(math.radians(r0['fov']/2))/math.tan(math.radians(r1['fov']/2))-1)
    sh=norm(sub(r1['tgt'],r0['tgt']))/max(0.1,r1['d'])
    moving[f]= v>=0.15 or ang>=2 or sc>=0.002 or sh>=0.0008
    vel[f]=v; rot[f]=ang
    mv=r1['mv']; asp=16/9
    sp=lambda u: math.hypot(u[0],u[1]*asp)*100
    scr[f]=(sp(mv['near'])+sp(mv['far']))/2
moving[0]=moving[1] if N>1 else False
still=cur=0
for m in moving: cur=0 if m else cur+1; still=max(still,cur)
mov_pct=sum(moving)/N
ncuts=len(tr['cuts'])+len(tr['whips']); cuts60=ncuts*60/dur
bounds=sorted([0]+tr['cuts']+[w[1] for w in tr['whips']]+[N]); takes=[(bounds[i+1]-bounds[i])/FPS for i in range(len(bounds)-1) if bounds[i+1]>bounds[i]]
med_take=statistics.median(takes) if takes else dur
# composition changes: cut/whip, or since the last anchor scale ≥ 25 %, view turn ≥ 25° (book §22.3: an orbit ≥ 25° is a new background), target move ≥ 0.5 m
comp=[0]; anc=rows[0]; refr=-1; wlo=whi=rows[0]['d']*math.tan(math.radians(rows[0]['fov']/2))
for f in range(1,N):
    r=rows[f]
    if f<refr: continue
    if f==refr: anc=r; wlo=whi=r['d']*math.tan(math.radians(r['fov']/2)); continue
    if f in cutset or (f in whipset and f-1 not in whipset): comp.append(f); refr=f+15; continue
    da=unit(sub(anc['tgt'],anc['pos'])); dr=unit(sub(r['tgt'],r['pos']))
    turn=math.degrees(math.acos(max(-1,min(1,sum(x*y for x,y in zip(da,dr))))))
    wn=r['d']*math.tan(math.radians(r['fov']/2)); wlo=min(wlo,wn); whi=max(whi,wn)
    scale=max(abs(math.log(wn/(anc['d']*math.tan(math.radians(anc['fov']/2))))),math.log(whi/wn),math.log(wn/wlo))   # Dec 2026: also from the extreme since the anchor (a push that starts mid-drift still counts)
    if scale>=0.25 or turn>=25 or norm(sub(r['tgt'],anc['tgt']))>=0.5: comp.append(f); refr=f+15   # one move = one composition change (0.5 s refractory)
segs=[(comp[i+1] if i+1<len(comp) else N)-comp[i] for i in range(len(comp))]
comp60=len(comp)*60/dur; maxgap=max(segs)/FPS; static4=sum(1 for s in segs if s>4*FPS)
rollf=sum(1 for r in rows if 1<=abs(r['roll'])<=4)/N
angj=0; spdj=0; angjf=[]; spdjf=[]
for f in range(2,N):
    if f in near_cut: continue
    if abs(rot[f]-rot[f-1])>4: angj+=1; angjf.append(f)
    if abs(vel[f]-vel[f-1])>0.1*vel[f-1]+0.1: spdj+=1; spdjf.append(f)
first_move=any(moving[1:16])
raised=sum(1 for r in rows if r['guard']['raised']>0); ceil=sum(1 for r in rows if r['guard']['ceil']>0)
inside=[(r['f'],r['guard']['inside']) for r in rows if r['guard']['inside']]
whiplen=[w[1]-w[0] for w in tr['whips']]
held=[scr[f] for f in range(1,N) if f not in near_cut]
mean_scr=sum(held)/max(1,len(held))
# per-shot table (META.beats)
beats=meta.get('beats') or {}
cuts=sorted(set([0]+[int(v) for v in beats.values() if 0<int(v)<N]+[N])); names={int(v):k for k,v in beats.items()}
rep=[]
if not a.quiet: print(f"{'shot':<8}{'frames':>11} {'sec':>5} {'az sweep°':>9} {'dist %':>7} {'fov':>9} {'moving%':>8} {'%W/fr':>6} {'roll°':>9}")
for i in range(len(cuts)-1):
    f0,f1=cuts[i],cuts[i+1]-1; seg=rows[f0:f1+1]
    azs=[r['c'][3] for r in seg]; ds=[r['d'] for r in seg]; fv=[r['fov'] for r in seg]; rl=[r['roll'] for r in seg]
    mv=sum(moving[f0:f1+1])/len(seg); sp=sum(scr[f0+1:f1+1])/max(1,len(seg)-1)
    nm=names.get(f0,'start' if f0==0 else str(f0))
    rep.append(dict(shot=nm,f0=f0,f1=f1,sweep=round(max(azs)-min(azs),1),dist_pct=round((max(ds)-min(ds))/min(ds)*100,1),fov=[round(min(fv)),round(max(fv))],moving=round(mv,3),screen=round(sp,2),roll=[round(min(rl),1),round(max(rl),1)]))
    if not a.quiet: print(f"{nm:<8}{f0:>5}-{f1:<5} {(f1-f0+1)/FPS:>5.1f} {max(azs)-min(azs):>9.1f} {(max(ds)-min(ds))/min(ds)*100:>7.1f} {min(fv):>4.0f}–{max(fv):<4.0f} {mv*100:>8.0f} {sp:>6.2f} {min(rl):>4.1f}…{max(rl):<4.1f}")
# ---- HYBRID CUTS: intentional hard cuts (take boundaries) vs mid-take jerks ----
kinds=tr.get('cutKinds') or {}
planCuts={int(p['at']):p.get('cutKind') for p in (R.get('plan') or []) if p.get('cut')}
cutsSorted=sorted(cutset)
tb=sorted([0]+cutsSorted+[N]); takeLen={tb[i]:(tb[i+1]-tb[i]) for i in range(len(tb)-1)}
cutInfo=[]
for c in cutsSorted:
    k=kinds.get(str(c)) or kinds.get(c) or planCuts.get(c)
    ln=takeLen.get(c,0)
    if not k: k='reaction' if ln<=2.5*FPS and ln>1.5*FPS else ('insert' if ln<=1.5*FPS else 'cut')
    nxt=[f for f in range(c+1,min(N,c+4))]
    alive=all(moving[f] for f in nxt) if nxt else True
    cutInfo.append(dict(at=c,kind=k,take_s=round(ln/FPS,2),alive_after=alive,first_rot=round(rot[c+1],2) if c+1<N else 0,first_vel=round(vel[c+1],3) if c+1<N else 0))
shortKinds=('reaction','insert')
baseTakes=[(tb[i+1]-tb[i])/FPS for i in range(len(tb)-1) if tb[i+1]>tb[i] and not (tb[i] in cutset and next((x['kind'] for x in cutInfo if x['at']==tb[i]),'cut') in shortKinds and (tb[i+1]-tb[i])<=2.5*FPS)]
med_base=statistics.median(baseTakes) if baseTakes else dur
nShort=sum(1 for x in cutInfo if x["kind"] in shortKinds and x["take_s"]<=2.5)
balanced = cuts60<=10 and mov_pct>=0.9 and not angjf and not spdjf
deadCuts=[x['at'] for x in cutInfo if not x['alive_after']]
if not a.quiet:
    print('--- hybrid cuts (intentional hard cuts = take boundaries; never counted as mid-take jerks) ---')
    print(f"  hard cuts: {len(cutsSorted)} ({len(cutsSorted)*60/dur:.1f}/60 s, budget <= 10/60 s)   whips: {len(tr['whips'])}")
    for x in cutInfo: print(f"  cut f{x['at']:<5} {x['kind']:<8} next take {x['take_s']:>5.2f} s   first frames after: rot {x['first_rot']:.1f} °/s, vel {x['first_vel']:.2f} m/s   alive: {x['alive_after']}")
    print(f"  takes: {len(takes)}   median take {med_take:.1f} s   median base take (brief reaction/insert cuts excluded: {nShort}) {med_base:.1f} s")
checks=[]
def chk(name,val,ok,warn=None,level='FAIL'):
    st='ok' if ok else level
    if ok and warn: st='WARN'
    checks.append((st,name,val))
chk('moving frames ≥ 90 %',f'{mov_pct*100:.1f} %',mov_pct>=0.9)
chk('longest still ≤ 36 f (target ≤ 24)',f'{still} f',still<=36,still>24)
chk('cuts+whips ≤ 10 per 60 s (target ≤ 8)',f'{ncuts} ({cuts60:.1f}/60 s)',cuts60<=10,cuts60>8)
if nShort and med_take<5 and med_base>=5 and balanced:
    chk('median take ≥ 5 s (target ≥ 7)',f'{med_take:.1f} s overall, {med_base:.1f} s base takes (hybrid: {nShort} brief reaction/insert cut(s) accepted — pacing balanced: ≤10 cuts/60 s, ≥90 % moving, 0 mid-take jerks)',True)
else:
    chk('median take ≥ 5 s (target ≥ 7)',f'{med_take:.1f} s',med_take>=5 or dur<10,med_take<7)
if cutInfo:
    chk('shots after hard cuts alive from the first frame',f'{len(cutInfo)-len(deadCuts)}/{len(cutInfo)}'+(f' still right after f{deadCuts}' if deadCuts else ''),not deadCuts,False,'WARN')
chk('composition changes 28–40 per 60 s',f'{len(comp)} ({comp60:.0f}/60 s)',True,not(28<=comp60<=40))
chk('no composition > 3.5 s (max 5 s: «жодна композиція довше 5 с без нової інформації»)',f'max {maxgap:.1f} s',maxgap<=5,maxgap>3.5)
chk('static compositions > 4 s ≤ 2',f'{static4}',static4<=2,static4>0)
chk('roll 1–4° in 45–65 % of frames',f'{rollf*100:.0f} %',0.45<=rollf<=0.65,False,'WARN')
chk('angular-speed jerks (> 4 °/s per frame)',f'{angj} frames',angj<=N*0.02,angj>0,'WARN')
chk('speed jerks (> 10 % + 0.1 m/s)',f'{spdj} frames',spdj<=N*0.02,spdj>0,'WARN')
chk('first frame already moving',str(first_move),first_move,False,'WARN')
chk('whips ≤ 4 frames',str(whiplen),all(w<=4 for w in whiplen))
chk('camera inside geometry (< 0.15 m)',f'{len(inside)} frames'+(f' e.g. f{inside[0][0]} {inside[0][1]}' if inside else ''),not inside)
chk('ceiling clamps (camera kept ≤ ceiling − 0.2 m)',f'{ceil} frames',True,ceil>0)
chk('eye-level guard: camera raised to the shoulder line',f'{raised} frames',True,raised>N*0.2)
chk('mean screen speed % W / frame (indoor dialogue 1.1–1.9)',f'{mean_scr:.2f}',True,not(0.6<=mean_scr<=3.6))
# COVERAGE (Dec 2026): variety of angles across the film, and one direction per live take (no back-and-forth wobble)
def _azel(r):
    p,t=r['pos'],r['tgt']; dx,dy,dz=p[0]-t[0],p[1]-t[1],p[2]-t[2]
    return math.degrees(math.atan2(dx,dz)), math.degrees(math.atan2(dy,math.hypot(dx,dz)))
AZ=[_azel(r)[0] for r in rows]; EL=[_azel(r)[1] for r in rows]; DD=[r['d'] for r in rows]
def _rev(seq,th,rel=False):
    n=0; ref=seq[0]; sg=0
    for v in seq[1:]:
        dv=(v/ref-1) if rel else (v-ref)
        if abs(dv)>=th:
            s_=1 if dv>0 else -1
            if sg and s_!=sg: n+=1
            sg=s_; ref=v
        elif sg and ((v-ref)*sg>0 if not rel else (v/ref-1)*sg>0): ref=v
    return n
tb2=sorted(set([0]+sorted(cutset)+[w[1] for w in tr['whips']]+[N])); worst_az=worst_d=0
for i in range(len(tb2)-1):
    a_,b_=tb2[i],tb2[i+1]
    if b_-a_<12: continue
    worst_az=max(worst_az,_rev(AZ[a_:b_],4)); worst_d=max(worst_d,_rev(DD[a_:b_],0.12,True))
sides={1 if a>0 else -1 for a in AZ if abs(a)>5}; azspan=max(AZ)-min(AZ); elspan=max(EL)-min(EL)
chk('coverage: angles differ (both sides, or az span ≥ 30°)',f'az {min(AZ):.0f}…{max(AZ):.0f}° ({"both sides" if len(sides)>1 else "one side"}), el {min(EL):.0f}…{max(EL):.0f}°',True,not(len(sides)>1 or azspan>=30) or dur<6)
chk('coverage: one direction per take (≤ 1 left/right swing, ≤ 1 in/out pump)',f'worst take: {worst_az} swings, {worst_d} pumps',True,worst_az>1 or worst_d>1)
# EYE LEVEL (rule 9): camera at the character's eye level or a little above; never looking up at a character
lowf=[f for f in range(N) if EL[f]<-3]
chk('never a low angle (camera looks down or level: elevation ≥ −3°)',f'min el {min(EL):.1f}°'+(f', {len(lowf)} frames below, e.g. f{lowf[0]}' if lowf else ''),not lowf)
fails=[c for c in checks if c[0]=='FAIL']; warns=[c for c in checks if c[0]=='WARN']
print('--- camera rules (book §13/§14/§23) ---')
for st,nm,v in checks: print(f'  {st:<4} {nm}: {v}')
if R.get('warn'): print('  autoCamera warnings: '+' | '.join(R['warn']))
print('CAMERA:', 'OK — all rules pass' if not fails else 'FAIL: '+', '.join(c[1] for c in fails), f'({len(warns)} warnings)')
if a.json: json.dump({'hybrid_cuts':cutInfo,'median_base_take':med_base,'shots':rep,'checks':[dict(status=s,name=n,value=v) for s,n,v in checks],'compositions':comp,'takes':takes,'plan':R.get('plan'),'jerk_frames':{'angular':angjf,'speed':spdjf},'frames':[{'f':f,'vel':round(vel[f],4),'rot':round(rot[f],3),'raised':rows[f]['guard']['raised'],'pos':rows[f]['pos'],'tgt':rows[f]['tgt'],'d':rows[f]['d'],'c':rows[f].get('c')} for f in range(N)]},open(a.json,'w'),ensure_ascii=False,indent=1)
