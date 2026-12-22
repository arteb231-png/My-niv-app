#!/usr/bin/env bash
# чернеткові ключові кадри: series/keys.sh EP [seg...]  (до 3 сторінок одночасно) -> out/k/e<EP>_s<seg>/ + аркуш out/k/e<EP>.png
EP=$1; shift; SEGS=${*:-$(node series/ranges.mjs $EP | cut -d' ' -f1)}
one(){ rm -rf out/k/e$1_s$2; timeout 170 python3 engine/render.py --scene nv --q "ep=$1&seg=$2" --keys --draft --out out/k/e$1_s$2 > out/k/e$1_s$2.log 2>&1 || tail -4 out/k/e$1_s$2.log; grep -E "ERR|WARNING" out/k/e$1_s$2.log | head -5; }
mkdir -p out/k; export -f one; printf "%s\n" $SEGS | xargs -P 3 -I{} bash -c "one $EP {}"
[ -n "$NOSHEET" ] && exit 0
FL=$(for s in $SEGS; do ls out/k/e${EP}_s$s/f*.png; done); montage $FL -tile 7x -geometry 300x533+4+4 -label '%t' out/k/e$EP.png 2>/dev/null || python3 - $EP $FL <<'P'
import sys; from PIL import Image,ImageDraw
F=sys.argv[2:]; n=7; w,h=300,533; im=Image.new('RGB',(n*(w+6),((len(F)+n-1)//n)*(h+6)))
d=ImageDraw.Draw(im)
for i,f in enumerate(F): im.paste(Image.open(f).convert('RGB').resize((w,h)),((i%n)*(w+6),(i//n)*(h+6))); d.text(((i%n)*(w+6)+6,(i//n)*(h+6)+4),f.split('_s')[-1],fill=(255,255,0))
im.save(f'out/k/e{sys.argv[1]}.png')
P
