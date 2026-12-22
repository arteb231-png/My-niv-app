#!/usr/bin/env python3
"""tools/scene_check.py — "nothing inside anything" QA for a scene, in seconds (no frames rendered).
  python3 tools/scene_check.py --scene <name> [--q 'setting=...'] [--json out/<name>_check.json]
Prints:
  OVERLAPS  set pieces that sit inside each other (a balloon through a banner, a chair through a desk, a box in a wall):
            pairs of separate objects whose solid parts interpenetrate > 5 cm (resting one on another is fine).
            Fix: move / shrink one of them, or mark a deliberate one with obj.userData.noOverlap=true.
  CONTACTS  where the collision system had to push an actor (actor, frames, how far, what): long or big pushes mean the
            story walks an actor through something — move the mark or the object instead of relying on the push.
Ends with 'SCENE: OK' when there are no overlaps.
"""
import sys, os, json, argparse
sys.path.insert(0,os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'engine'))
from kitserve import serve, browser, open_page
ap=argparse.ArgumentParser(); ap.add_argument('--scene',required=True); ap.add_argument('--q',default=''); ap.add_argument('--json',default='')
a=ap.parse_args()
with serve() as base, browser() as b:
    pg=open_page(b,f'{base}/scene/{a.scene}/index.html?draft=1'+('&'+a.q if a.q else ''),270,480,[])
    M=pg.evaluate("""(async()=>{ const S=window.__stage; const M=window.META||{}; let ov=M.overlaps;
      if(!ov){ const C=await import('/engine/collide.js'); ov=C.findOverlaps(S,[],0.05); }
      return {overlaps:ov, collide:M.collide||null}; })()""")
ov=M['overlaps'] or []; co=M['collide'] or []
print(f'OVERLAPS: {len(ov)}')
for o in ov[:30]: print(f"  XX  {o['a']}  <>  {o['b']}   {o['depth']} m deep, {int(o['share']*100)} % of the smaller one, at {o['at']}")
print(f'CONTACTS: {len(co)}')
for c in co[:30]:
    flag='WARN' if c['maxPush']>0.35 or c['f1']-c['f0']>90 else 'ok  '
    print(f"  {flag} actor {c['actor']} f{c['f0']}–{c['f1']} push {c['maxPush']} m  {', '.join(c['objects'][:4])}")
if a.json: json.dump(M,open(a.json,'w'),ensure_ascii=False,indent=1)
print('SCENE: OK' if not ov else f'SCENE: FIX {len(ov)} overlap(s)')
sys.exit(0 if not ov else 1)
