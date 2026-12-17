#!/usr/bin/env python3
# make_scene.py — scaffold a new hybrid film scene from scene/_template/.
#   python3 make_scene.py <name> --chars hero,granny --setting yard|street|room|rooftop|empty [--seconds 20] [--force]
#   'empty' = sky + light only: build your own location in main.js with the stage helpers (see SKILL.md, 'New location').
# Creates scene/<name>/{index.html,package.json,main.js,story.js,contact_sheet.py,captions.json}
import argparse, os, re, json, shutil, sys
ROOT=os.path.dirname(os.path.abspath(__file__))
ap=argparse.ArgumentParser()
ap.add_argument('name'); ap.add_argument('--chars',default='hero,granny'); ap.add_argument('--setting',default='yard',choices=['yard','street','room','rooftop','empty'])
ap.add_argument('--seconds',type=float,default=20.0); ap.add_argument('--force',action='store_true')
a=ap.parse_args()
if not re.fullmatch(r'[a-z0-9_\-]+',a.name): sys.exit('name: use lowercase letters, digits, _ or -')
chars=[c.strip() for c in a.chars.split(',') if c.strip()]
if not 1<=len(chars)<=3: sys.exit('--chars: 1 to 3 characters')
paths=[]
for c in chars:
    p=c if c.endswith('.json') else f'specs/{c}.json'
    if not os.path.exists(os.path.join(ROOT,p)): sys.exit(f'no such spec: {p} (create it first, see stickman-ink-characters)')
    paths.append(p)
dst=os.path.join(ROOT,'scene',a.name)
if os.path.exists(dst) and not a.force: sys.exit(f'{dst} exists (use --force to overwrite)')
os.makedirs(dst,exist_ok=True)
T=int(round(a.seconds*30))
tm=lambda k:int(round(T*k))
B=(tm(0.25),tm(0.5),tm(0.8))
keys=sorted(set([tm(0.08),tm(0.22),B[0]+8,tm(0.4),B[1]+6,tm(0.66),B[2]+8,tm(0.95)]))
rep={'{{NAME}}':a.name,'{{SETTING}}':a.setting,'{{CHARS}}':', '.join(chars),'{{DEFAULTS}}':json.dumps(paths),
     '{{TOTAL}}':str(T),'{{SECONDS}}':f'{T/30:g}','{{KEYF}}':json.dumps(keys),'{{T_MEET}}':str(B[0]),'{{T_REACT}}':str(B[1]),'{{T_BYE}}':str(B[2])}
tpl=os.path.join(ROOT,'scene','_template')
for fn in ['index.html','package.json','main.js','story.js','contact_sheet.py']:
    s=open(os.path.join(tpl,fn)).read()
    for k,v in rep.items(): s=s.replace(k,v)
    open(os.path.join(dst,fn),'w').write(s)
json.dump({"title":f"«1 або 2» stickman-kit · {a.name} ({a.setting}) · {T} f @30fps · key frames",
           "captions":{str(keys[0]):"walk in",str(B[0]+8):"greet",str(B[1]+6):"react",str(B[2]+8):"goodbye"}},
          open(os.path.join(dst,'captions.json'),'w'),ensure_ascii=False,indent=1)
q='&'.join(f'{"abc"[i]}={p}' for i,p in enumerate(paths))
print(f'created scene/{a.name}  setting={a.setting}  actors={chars}  {T} frames')
print(f'  keys:   python3 engine/render.py --scene {a.name} --keys --out out/{a.name}_keys' + ('' ))
print(f'  sheet:  python3 scene/{a.name}/contact_sheet.py out/{a.name}_keys out/{a.name}_contact_sheet.png')
print(f'  stills: python3 engine/render.py --scene {a.name} --frames {keys[2]},{keys[4]} --out out/{a.name}_stills')
print(f'  film:   python3 engine/render.py --scene {a.name} --all --out out/{a.name}_film --mp4 out/{a.name}.mp4 --fps 30   (after the key frames pass the checklist)')
if q: print(f'  (defaults already point at {q}; override with --q)')
