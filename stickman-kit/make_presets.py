#!/usr/bin/env python3
# make_presets.py — renders every spec in specs/ (sheet + still) and the combined out/presets_sheet.png
import os, sys, glob, subprocess
from PIL import Image, ImageDraw, ImageFont
ROOT=os.path.dirname(os.path.abspath(__file__)); os.chdir(ROOT)
names=['hero','granny','teacher','girl','kozak']; names=[n for n in names if os.path.exists(f'specs/{n}.json')]+[os.path.basename(p)[:-5] for p in sorted(glob.glob('specs/*.json')) if os.path.basename(p)[:-5] not in names]
for n in names: subprocess.run([sys.executable,'make_character.py',f'specs/{n}.json','--out',f'out/{n}'],check=True)
subprocess.run([sys.executable,'make_character.py','--lineup',','.join(f'specs/{n}.json' for n in names),'--out','out/lineup.png'],check=True)
L=Image.open('out/lineup.png'); W=L.width; sheets=[Image.open(f'out/{n}/sheet.png') for n in names]
th=[s.resize((W//2,int(s.height*(W//2)/s.width))) for s in sheets]; rows=(len(th)+1)//2; hh=th[0].height
S=Image.new('RGB',(W,110+L.height+rows*(hh+10)),(244,230,203)); d=ImageDraw.Draw(S)
d.text((30,28),'«1 або 2» stickman-kit · presets: '+', '.join(names),font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',48),fill=(33,23,18))
S.paste(L,(0,110))
for i,t in enumerate(th): S.paste(t,((i%2)*(W//2),110+L.height+10+(i//2)*(hh+10)))
S.save('out/presets_sheet.png'); print('out/presets_sheet.png',S.size)
