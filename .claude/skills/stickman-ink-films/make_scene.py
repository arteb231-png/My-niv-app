#!/usr/bin/env python3
# make_scene.py — scaffold a new VOICE-FIRST hybrid film scene from scene/_template/.
#   python3 make_scene.py <name> --chars a,b --setting <setting> [--vo out/<name>_vo_timing.json] [--seconds 20] [--force]
#   settings: yard | street | room | rooftop | school | shop | hospital | field | kitchen | bus | cafe | office | hallway | park | garden | market | station | river | empty
#   'empty' = sky + light only: build your own location in main.js with the stage helpers (see SKILL.md, 'New location').
#   --vo: timing JSON written by tools/vo.py (the timeline is built from the measured voice); without it the scene uses an
#         even placeholder timing of --seconds until the voice exists (re-render keys after the voice is made).
# Creates scene/<name>/{index.html,package.json,main.js,story.js,contact_sheet.py,captions.json}
import argparse, os, re, json, sys
ROOT=os.path.dirname(os.path.abspath(__file__))
SETTINGS=['yard','street','room','rooftop','school','shop','hospital','field','kitchen','bus','cafe','office','hallway','park','garden','market','station','river','empty']
ap=argparse.ArgumentParser()
ap.add_argument('name'); ap.add_argument('--chars',default='hero,granny'); ap.add_argument('--setting',default='yard',choices=SETTINGS)
ap.add_argument('--time',default='day',choices=['morning','day','sunset','evening','night']); ap.add_argument('--weather',default='clear',choices=['clear','rain','snow','fog','leaves'])
ap.add_argument('--seed',type=int,default=1); ap.add_argument('--density',type=float,default=1.0); ap.add_argument('--foreground',default='auto',choices=['auto','none','branch','fence','doorframe','table_edge','chair_back','shelf_edge','hanging_lamp','bus_rail'])
ap.add_argument('--horizon',default='auto',choices=['auto','village','city','hills','field','coast']); ap.add_argument('--crowd',type=int,default=0); ap.add_argument('--sunbeams',default='auto',choices=['auto','true','false'])
ap.add_argument('--people',default='auto'); ap.add_argument('--animals',default='auto'); ap.add_argument('--air',default='auto'); ap.add_argument('--dressing',default='auto')
ap.add_argument('--vo',default=''); ap.add_argument('--seconds',type=float,default=20.0); ap.add_argument('--force',action='store_true')
a=ap.parse_args()
if not re.fullmatch(r'[a-z0-9_\-]+',a.name): sys.exit('name: use lowercase letters, digits, _ or -')
chars=[c.strip() for c in a.chars.split(',') if c.strip()]
if not 1<=len(chars)<=3: sys.exit('--chars: 1 to 3 characters')
paths=[]
for c in chars:
    p=c if c.endswith('.json') else f'specs/{c}.json'
    if not os.path.exists(os.path.join(ROOT,p)): sys.exit(f'no such spec: {p} (create it first: tools/new_character.py or by hand)')
    if os.path.isabs(p): p=os.path.relpath(p,ROOT)
    paths.append(p)
vo=a.vo or f'out/{a.name}_vo_timing.json'
if os.path.isabs(vo): vo=os.path.relpath(vo,ROOT)
dst=os.path.join(ROOT,'scene',a.name)
if os.path.exists(dst) and not a.force: sys.exit(f'{dst} exists (use --force to overwrite)')
os.makedirs(dst,exist_ok=True)
rep={'{{NAME}}':a.name,'{{SETTING}}':a.setting,'{{CHARS}}':', '.join(chars),'{{DEFAULTS}}':json.dumps(paths),'{{VO}}':vo,'{{SECONDS}}':f'{a.seconds:g}','{{WORLD}}':json.dumps({'people':a.people,'animals':a.animals,'air':a.air,'dressing':a.dressing,'timeOfDay':a.time,'weather':a.weather,'seed':a.seed,'density':a.density,'foreground':a.foreground,'horizon':a.horizon,'crowd':a.crowd,'sunbeams':{'auto':'auto','true':True,'false':False}[a.sunbeams]})}
tpl=os.path.join(ROOT,'scene','_template')
for fn in ['index.html','package.json','main.js','story.js','contact_sheet.py']:
    s=open(os.path.join(tpl,fn),encoding='utf-8').read()
    for k,v in rep.items(): s=s.replace(k,v)
    open(os.path.join(dst,fn),'w',encoding='utf-8').write(s)
json.dump({"title":f"«1 або 2» stickman-kit · {a.name} ({a.setting}) · key frames","captions":{}},open(os.path.join(dst,'captions.json'),'w'),ensure_ascii=False,indent=1)
print(f'created scene/{a.name}  setting={a.setting}  actors={chars}  voice timing={vo}' + ('' if os.path.exists(os.path.join(ROOT,vo)) else '  (not there yet -> placeholder timing)'))
print(f'  voice:  python3 tools/vo.py scripts/{a.name}.json --out out/{a.name}_vo --target {a.seconds:g}      (voice FIRST: the cuts follow it)')
print(f'  keys:   python3 engine/render.py --scene {a.name} --keys --draft --out out/{a.name}_keys_draft      (quick look, half size)')
print(f'  keys:   python3 engine/render.py --scene {a.name} --keys --out out/{a.name}_keys')
print(f'  sheet:  python3 tools/contact_sheet.py out/{a.name}_keys out/{a.name}_contact_sheet.png')
print(f'  qa:     python3 tools/qa_frames.py out/{a.name}_keys')
print(f'  film:   nohup python3 engine/render.py --scene {a.name} --all --out out/{a.name}_film --skip-existing > out/{a.name}_render.log 2>&1 &')
print(f'  mux:    SUBS=out/{a.name}_vo.srt tools/mux.sh out/{a.name}_film out/{a.name}.mp4 out/{a.name}_vo.wav')
