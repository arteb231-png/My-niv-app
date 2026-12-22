#!/usr/bin/env python3
"""tools/new_character.py — generate NEW character specs (JSON) from parameters or at random, visually distinct
from each other and from the cast already in specs/.

  python3 tools/new_character.py --name taras --age teen --build thin --head tallOval --hair short --headwear panama --top tee --stripes
  python3 tools/new_character.py --random --seed 7 --count 4 --prefix film2 --cast-sheet out/film2_cast.png
  python3 tools/new_character.py --random --seed 3 --age elder --build heavy --name dido --sheet     # + turnaround/emotion sheet
  python3 tools/new_character.py --random --seed 5 --ages all --prefix fam --cast-sheet out/fam_cast.png        # one kid, teen, adult, elder
  python3 tools/new_character.py --list                                                              # every option

Every parameter you do not give is picked (seeded) so the result is distinct: head shape, hair, headwear, build and
palette are chosen to maximise the difference to the other new characters and to specs/*.json (--against none to skip).
Outfits come from AGE-APPROPRIATE pools (OUTFIT: kids get tees/shorts/sneakers/caps, elders vyshyvanka/jacket, hat/headscarf,
shoes, a cane...; colour saturation calms down with age) — still random and distinct; any explicit option overrides the pool.
Writes specs/<name>.json (or --out-dir). The spec format is rig/spec.js (deep-merged over DEFAULT_SPEC).
"""
import os, sys, json, random, argparse, colorsys, glob, subprocess
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AGES=['kid','teen','adult','elder']; BUILDS=['thin','average','heavy','tall','short']
HEADS=['bean','circle','egg','square','tallOval','wide']
HAIRS=['tufts','none','short','bob','pigtails','bun','oseledets','twobuns','curls','ponytail','braid','long','spiky','balding']
HEADWEAR=['none','cap','hat','panama','sunhat','headscarf','wreath','beanie','beret']
FACIAL=['none','moustache','moustache-small','beard-stubble','beard','goatee']
GLASSES=['none','round','square','sun']
TOPS=['tee','hoodie','vyshyvanka','jacket','dress']; BOTTOMS=['shorts','trousers','sharovary','skirt','none']
SHOES=['sneakers','shoes','boots','barefoot']; EXTRAS=['scarf','backpack','bag','cape','sash','cane','tie']
PATTERNS=['plain','stripes','dots','emblem']
EYES=['oval','dot','sleepy','button']; BROWS=['brush','thin','bushy']
SKINS=['#f6e3c8','#f4e6cb','#f1d2b6','#e9bf98','#d9a77f','#c99671','#a8724f','#8a5a3c']
HAIRC={'young':['#211712','#3a2418','#5a3a22','#8a4b22','#c4552a','#e0b860','#1e1410','#4a2a40'],'elder':['#d9d4cc','#bfb8ae','#9e968c','#f0ece4']}
BODY={'kid':dict(torso=0.2,upperArm=0.15,foreArm=0.15,thigh=0.16,shin=0.16,headR=0.215),
      'teen':dict(torso=0.31,upperArm=0.225,foreArm=0.225,thigh=0.31,shin=0.31,headR=0.18),
      'adult':dict(torso=0.31,upperArm=0.215,foreArm=0.215,thigh=0.28,shin=0.275,headR=0.195),
      'elder':dict(torso=0.29,upperArm=0.205,foreArm=0.205,thigh=0.25,shin=0.245,headR=0.195)}
MOTION={'kid':dict(walkBounce=1.7,lean=0.06,energy=1.5,idleSway=1.4,armSwing=1.3,stride=0.8),
        'teen':dict(walkBounce=1.25,lean=0.06,energy=1.15,idleSway=1.2,armSwing=1.2,stride=1.1),
        'adult':dict(walkBounce=0.8,lean=0.04,energy=0.95,idleSway=0.9,armSwing=0.9,stride=1.0),
        'elder':dict(walkBounce=0.4,lean=0.16,energy=0.6,idleSway=0.6,armSwing=0.5,stride=0.7)}
# AGE-APPROPRIATE OUTFIT POOLS (weighted: repeats = more likely). Explicit --top/--bottom/... always win over the pools.
# kid: playful casual (tee/hoodie/dress, shorts, sneakers, cap/panama, backpack) — never cane/tie/jacket;
# teen: street casual (hoodie/tee/jacket, trousers/shorts/skirt, cap, backpack/bag); adult: everyday + work (jacket/tee/vyshyvanka/dress,
# trousers/skirt, shoes/boots, hat/headscarf, bag/scarf); elder: traditional + warm (vyshyvanka/jacket/dress, trousers/sharovary/skirt,
# shoes/boots, hat/headscarf/none, cane/scarf/bag) — never cap/wreath/shorts/backpack/sneakers by default.
OUTFIT={
 'kid':  dict(top=['tee','tee','tee','hoodie','hoodie','dress','vyshyvanka'], bottom=['shorts','shorts','shorts','trousers','skirt'],
              shoes=['sneakers','sneakers','sneakers','boots','barefoot'], headwear=['none','none','cap','cap','panama','sunhat','wreath','beanie'],
              extras=['backpack','backpack','scarf','bag'], glasses=['none']*9+['round'], sat=(0.65,0.9), val=(0.8,0.95)),
 'teen': dict(top=['hoodie','hoodie','hoodie','tee','tee','jacket','vyshyvanka','dress'], bottom=['trousers','trousers','shorts','skirt','sharovary'],
              shoes=['sneakers','sneakers','sneakers','boots','shoes'], headwear=['none','none','none','cap','cap','panama','wreath','beanie','beanie'],
              extras=['backpack','backpack','bag','scarf'], glasses=['none']*6+['round','square','sun'], sat=(0.55,0.85), val=(0.7,0.92)),
 'adult':dict(top=['jacket','jacket','tee','tee','vyshyvanka','hoodie','dress'], bottom=['trousers','trousers','trousers','skirt','sharovary'],
              shoes=['shoes','shoes','boots','sneakers'], headwear=['none','none','none','hat','panama','headscarf','sunhat','cap','beret','beanie'],
              extras=['bag','bag','scarf','sash','tie'], glasses=['none']*5+['round','square','sun'], sat=(0.4,0.7), val=(0.6,0.85)),
 'elder':dict(top=['vyshyvanka','vyshyvanka','jacket','jacket','dress','hoodie'], bottom=['trousers','trousers','sharovary','skirt'],
              shoes=['shoes','shoes','boots'], headwear=['none','none','hat','hat','headscarf','headscarf','panama','beret'],
              extras=['cane','cane','scarf','bag'], glasses=['none','none','round','round','square'], sat=(0.25,0.5), val=(0.5,0.78))}
def hsv(h,s,v): r,g,b=colorsys.hsv_to_rgb((h%360)/360,s,v); return '#%02x%02x%02x'%(int(r*255),int(g*255),int(b*255))
def hue_of(c):
    try: r,g,b=[int(c[i:i+2],16)/255 for i in (1,3,5)]; h,s,v=colorsys.rgb_to_hsv(r,g,b); return h*360 if s>0.18 else None
    except Exception: return None
def hd(a,b): d=abs(a-b)%360; return min(d,360-d)
def existing(against):
    out=[]
    if against=='none': return out
    for p in sorted(glob.glob(os.path.join(ROOT,'specs','*.json'))):
        try: s=json.load(open(p,encoding='utf-8'))
        except Exception: continue
        h=s.get('head',{}); hw=[a.get('type') for a in s.get('accessories',[]) if a.get('type') in HEADWEAR]
        top=s.get('clothes',{}).get('top',{}); out.append(dict(name=os.path.basename(p)[:-5],head=h.get('shape','bean'),hair=h.get('hair',{}).get('style','tufts'),
            headwear=(hw[0] if hw else ('cap' if not s.get('accessories') and os.path.basename(p)=='hero.json' else 'none')),build='?',top=top.get('type','tee'),hue=hue_of(top.get('color','#2f62c4')) or 220))
    return out
def sig_dist(a,b):
    d=sum(a[k]!=b[k] for k in ('head','hair','headwear','build','top'))
    if a['hair']==b['hair'] and a['headwear']==b['headwear']: d-=1.5      # same silhouette from afar
    return d+(hd(a['hue'],b['hue'])/60 if a.get('hue') is not None and b.get('hue') is not None else 1)
def pick(rng,opts,fixed=None): return fixed if fixed else rng.choice(opts)
def candidate(rng,a,age=None):
    age=age or pick(rng,AGES,a.age); build=pick(rng,BUILDS,a.build); O=OUTFIT[age]
    if age=='kid' and build=='tall' and not a.build: build=rng.choice(['short','average','thin'])
    head=pick(rng,HEADS,a.head)
    hw=pick(rng,O['headwear'],a.headwear)
    hairopts={'kid':['tufts','short','bob','pigtails','twobuns','curls','ponytail','braid','spiky'],'teen':['tufts','short','bob','pigtails','bun','twobuns','curls','none','ponytail','braid','long','spiky'],
              'adult':['short','bob','bun','curls','none','oseledets','tufts','ponytail','long','braid','balding'],'elder':['short','bun','bob','none','curls','oseledets','balding','balding','braid']}[age]
    hair=pick(rng,hairopts,a.hair)
    if hw=='headscarf': hair=a.hair or 'bun'
    if hair=='oseledets' and hw not in('none',) and not a.headwear: hw='none'
    facial=a.facial or (rng.choice(FACIAL+['none','none','none']) if age in('adult','elder') else ('beard-stubble' if age=='teen' and rng.random()<0.08 else 'none'))
    glasses=a.glasses or rng.choice(O['glasses'])
    top=pick(rng,O['top'],a.top)
    if a.extras and 'tie' in a.extras.split(',') and not a.top: top='jacket'
    bottom=a.bottom or ('none' if top=='dress' else rng.choice(O['bottom']))
    if top=='dress': bottom='none'
    shoes=a.shoes or rng.choice(O['shoes'])
    extras=a.extras.split(',') if a.extras else ([rng.choice(O['extras'])] if rng.random()<(0.6 if age=='elder' else 0.45) else [])
    hue=a.hue if a.hue is not None else rng.uniform(0,360)
    return dict(age=age,build=build,head=head,hair=hair,headwear=hw,facial=facial,glasses=glasses,top=top,bottom=bottom,shoes=shoes,extras=[e for e in extras if e],hue=hue,
                skin=a.skin or rng.choice(SKINS),eyes=a.eyes or rng.choice(EYES),brows=rng.choice(BROWS),stripes=a.stripes or rng.random()<0.3,
                pattern=a.pattern or ('stripes' if a.stripes else rng.choice(['plain','plain','stripes','dots','emblem'])),rngv=rng.random())
def to_spec(c,name):
    rng=random.Random(int(c['rngv']*1e9))
    b=dict(BODY[c['age']]); b.update(torsoW=1.0,limbW=1.0,taper=0.92,handSize=1.0)
    bd=c['build']
    if bd=='thin': b.update(torsoW=0.8,limbW=0.84,taper=0.88)
    if bd=='heavy': b.update(torsoW=1.45,limbW=1.08,handSize=1.06); b['thigh']*=0.92; b['shin']*=0.92
    if bd=='tall': b['thigh']*=1.14; b['shin']*=1.14; b['torso']*=1.06; b['torsoW']=0.9
    if bd=='short': b['thigh']*=0.84; b['shin']*=0.84; b['torso']*=0.94; b['torsoW']=1.12
    for k in ('torso','upperArm','foreArm','thigh','shin','headR'): b[k]=round(b[k],3)
    h=c['hue']; O=OUTFIT[c['age']]; top=hsv(h,O['sat'][0]+(O['sat'][1]-O['sat'][0])*rng.random(),O['val'][0]+(O['val'][1]-O['val'][0])*rng.random()); bottom=hsv(h+150+60*rng.random(),0.35+0.3*rng.random(),0.38+0.3*rng.random())
    accent=hsv(h+180,0.7,0.85); shoe=hsv(h+90+rng.random()*120,0.5,0.6+0.3*rng.random())
    hairc=rng.choice(HAIRC['elder' if c['age']=='elder' else 'young'])
    spec={'name':name,'generated':{k:c[k] for k in ('age','build','head','hair','headwear','facial','glasses','top','bottom','shoes','extras')}|{'hue':round(h)},
      'body':b,'head':{'shape':c['head'],'skin':c['skin'],'hair':{'style':c['hair'],'color':hairc}},
      'face':{'eyes':c['eyes'],'brows':c['brows'],'browColor':hairc if c['age']!='elder' else '#6e655c','blush':{'kid':1.5,'teen':1.2,'adult':0.8,'elder':0.5}[c['age']],'extras':[]},
      'clothes':{'top':{'type':c['top'],'color':top},'bottom':{'type':c['bottom'],'color':bottom},'shoes':{'type':c['shoes'],'color':shoe}},
      'accessories':[],'motion':MOTION[c['age']]}
    if c['hair'] in('pigtails','twobuns','ponytail','braid'): spec['head']['hair']['ribbon']=accent
    fx=spec['face']['extras']
    if c['facial']!='none': fx.append(c['facial'])
    if c['age']=='elder': fx.append('wrinkles')
    if c['age'] in('kid','teen') and rng.random()<0.4: fx.append('freckles')
    t=spec['clothes']['top']
    pt=c.get('pattern','plain'); light=hsv(h,0.1,0.97)
    if c['top'] in('tee','hoodie','dress'): t['pattern']={'band':False,'stripes':(light if pt=='stripes' else False),'dots':(light if pt=='dots' else False),
        'emblem':(rng.choice(['star','heart','sun']) if pt=='emblem' or (c['top']=='tee' and pt=='plain' and rng.random()<0.3) else None),'panel':False,'cuffs':False}
    if c['top']=='jacket': t['shirt']=hsv(h+40,0.1,0.95); t['tie']=accent if ('tie' in c['extras'] or rng.random()<0.4) else None
    if c['top']=='hoodie': t['shirt']=accent
    if c['top']=='dress': spec['clothes']['bottom'].update(length=0.3 if c['age']!='kid' else 0.24,flare=0.12)
    if c['bottom']=='skirt': spec['clothes']['bottom'].update(length=0.34,flare=0.08)
    if c['bottom']=='shorts': spec['clothes']['bottom'].update(length=0.3 if c['age']!='kid' else 0.22)
    A=spec['accessories']; hw=c['headwear']
    if hw=='cap': A.append({'type':'cap','color':accent,'dark':hsv(h+180,0.8,0.6)})
    if hw=='hat': A.append({'type':'hat','color':hsv(h+20,0.4,0.35),'band':accent})
    if hw=='panama': A.append({'type':'panama','color':'#e6d9a8','band':accent})
    if hw=='sunhat': A.append({'type':'sunhat','color':'#f2d88f','band':accent,'flower':'#ffffff','tilt':0.1})
    if hw=='headscarf': A.append({'type':'headscarf','color':accent,'dots':'#f6e7c8'})
    if hw=='wreath': A.append({'type':'wreath'})
    if hw=='beanie': A.append({'type':'beanie','color':accent,'pom':rng.random()<0.7,'pomColor':hsv(h,0.15,0.96)})
    if hw=='beret': A.append({'type':'beret','color':hsv(h+200,0.45,0.32),'tilt':-0.1-0.1*rng.random()})
    g=c['glasses']
    if g in('round','square'): A.append({'type':'glasses','style':g})
    if g=='sun': A.append({'type':'glasses','style':'round','tint':'#2a2236'})
    for e in c['extras']:
        if e=='cane': A.append({'type':'cane'})
        elif e=='scarf': A.append({'type':'scarf','color':accent})
        elif e in('bag','backpack'): A.append({'type':e,'color':hsv(h+200,0.5,0.55)})
        elif e=='sash': A.append({'type':'sash','color':accent})
        elif e=='cape': A.append({'type':'cape','color':hsv(h+180,0.6,0.5)})
    if c['age']=='elder': spec['motion']=dict(spec['motion'],lean=0.16)
    return spec
def main():
    ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--name'); ap.add_argument('--prefix',default='char'); ap.add_argument('--count',type=int,default=1)
    ap.add_argument('--random',action='store_true'); ap.add_argument('--seed',type=int,default=None)
    ap.add_argument('--age',choices=AGES); ap.add_argument('--ages',default='',help="comma list cycled over --count, e.g. kid,teen,adult,elder ('all' = one of each)"); ap.add_argument('--build',choices=BUILDS); ap.add_argument('--head',choices=HEADS)
    ap.add_argument('--hair',choices=HAIRS); ap.add_argument('--headwear',choices=HEADWEAR); ap.add_argument('--facial',choices=FACIAL)
    ap.add_argument('--glasses',choices=GLASSES); ap.add_argument('--top',choices=TOPS); ap.add_argument('--bottom',choices=BOTTOMS)
    ap.add_argument('--shoes',choices=SHOES); ap.add_argument('--extras',help='comma list of '+'|'.join(EXTRAS)); ap.add_argument('--stripes',action='store_true'); ap.add_argument('--pattern',choices=PATTERNS,help='top pattern (tee/hoodie/dress)')
    ap.add_argument('--skin'); ap.add_argument('--eyes',choices=EYES); ap.add_argument('--hue',type=float,help='main outfit hue 0-360 (default: auto, distinct)')
    ap.add_argument('--against',default='specs',help="'specs' = stay distinct from specs/*.json, 'none' = ignore existing cast")
    ap.add_argument('--out-dir',default=os.path.join(ROOT,'specs')); ap.add_argument('--force',action='store_true')
    ap.add_argument('--sheet',action='store_true',help='also render out/<name>/sheet.png (turnaround + emotions) via make_character.py')
    ap.add_argument('--cast-sheet',default='',help='render a labelled line-up PNG of the generated cast'); ap.add_argument('--list',action='store_true')
    a=ap.parse_args()
    if a.list:
        for k,v in [('age',AGES),('build',BUILDS),('head',HEADS),('hair',HAIRS),('headwear',HEADWEAR),('facial',FACIAL),('glasses',GLASSES),('top',TOPS),('bottom',BOTTOMS),('shoes',SHOES),('extras',EXTRAS),('pattern',PATTERNS),('eyes',EYES)]: print(f'{k:9s} {" | ".join(v)}')
        return
    rng=random.Random(a.seed if a.seed is not None else (None if a.random else 1))
    ages=(AGES if a.ages=='all' else [x.strip() for x in a.ages.split(',') if x.strip()]) if a.ages else []
    if any(x not in AGES for x in ages): sys.exit('--ages: use '+','.join(AGES))
    if a.ages=='all' and a.count<4: a.count=4
    others=existing(a.against); made=[]; paths=[]
    for i in range(a.count):
        name=a.name if (a.name and a.count==1) else (f'{a.name or a.prefix}_{i+1}')
        best=None
        for _ in range(240):
            c=candidate(rng,a,ages[i%len(ages)] if ages else None); pool=others+made
            if pool:
                sc=min(sig_dist(c,o) for o in pool)
                hues=[o['hue'] for o in pool if o.get('hue') is not None]; sc+=0.02*(min(hd(c['hue'],x) for x in hues) if hues else 0)
            else: sc=0
            for o in made:   # hard-ish rules inside the new cast: different outfit colour, headwear, hair, head
                if hd(c['hue'],o['hue'])<50: sc-=6
                if c['headwear']==o['headwear'] and c['headwear']!='none': sc-=3
                if c['hair']==o['hair']: sc-=2
                if c['head']==o['head']: sc-=1
                if c['age']==o['age'] and c['build']==o['build']: sc-=1.5
            if best is None or sc>best[0]: best=(sc,c)
        c=best[1]; made.append(c); spec=to_spec(c,name)
        os.makedirs(a.out_dir,exist_ok=True); p=os.path.join(a.out_dir,name+'.json')
        if os.path.exists(p) and not a.force: sys.exit(f'{p} exists (use --force or another --name/--prefix)')
        json.dump(spec,open(p,'w',encoding='utf-8'),ensure_ascii=False,indent=1); paths.append(p)
        g=spec['generated']; print(f"{os.path.relpath(p,ROOT)}: {g['age']} {g['build']} head={g['head']} hair={g['hair']} headwear={g['headwear']} top={g['top']}/{g['bottom']} hue={g['hue']} distinct-score={best[0]:.2f}")
    if a.sheet:
        for p in paths: subprocess.run([sys.executable,os.path.join(ROOT,'make_character.py'),p,'--out',os.path.join(ROOT,'out',os.path.basename(p)[:-5])],check=True)
    if a.cast_sheet: cast_sheet(paths,a.cast_sheet)
def cast_sheet(paths,out,title=None):
    sys.path.insert(0,ROOT); sys.path.insert(0,os.path.join(ROOT,'engine'))
    import make_character as mc
    from kitserve import serve, browser
    from fonts import font
    from PIL import Image, ImageDraw
    rel=[os.path.relpath(p,ROOT) for p in paths]
    with serve() as base, browser() as b:
        L=mc.view(b,base,rel,['stand']*len(rel),['happy']*len(rel),w=max(1600,760*len(rel)),h=1300,spacing=1.25)
    W,H=L.size; S=Image.new('RGB',(W,H+220),(244,230,203)); S.paste(L,(0,100)); D=ImageDraw.Draw(S)
    D.text((40,26),title or '«1 або 2» · generated cast',font=font(54,True),fill=(33,23,18))
    for i,p in enumerate(paths):
        s=json.load(open(p,encoding='utf-8')); g=s.get('generated',{}); cx=int((i-(len(paths)-1)/2)*1.25/ (L.width/ (1300*0.5625*0+L.width)) ) if False else None
        x=int(W*(i+0.5)/len(paths)) if len(paths)>0 else W//2
        D.text((x,H+125),s.get('name',os.path.basename(p)),font=font(46,True),fill=(33,23,18),anchor='mm')
        D.text((x,H+180),f"{g.get('age','')} · {g.get('build','')} · {g.get('hair','')}/{g.get('headwear','')}",font=font(28),fill=(110,85,70),anchor='mm')
    os.makedirs(os.path.dirname(os.path.abspath(out)) or '.',exist_ok=True); S.save(out); print('cast sheet',out)
if __name__=='__main__': main()
