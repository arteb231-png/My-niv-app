// scene/world_preview/main.js — preview of the universal world system (engine/world.js) on ANY setting, with two standing actors.
//   python3 engine/render.py --scene world_preview --frames 60 --draft --q 'setting=kitchen&time=night&weather=rain&seed=2&crowd=5' --out out/wp
//   extra: &cam=wide|medium|low  &az=deg  &fg=branch+fence  &horizon=coast
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mk } from '../../engine/storykit.js';
const Q=new URLSearchParams(location.search); const SETTING=Q.get('setting')||'yard';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);
const actors=await S.loadActors(['specs/hero.json','specs/girl.json']);
const world=S.buildWorld({});
const indoor=S.indoor, P0=actors.map(a=>a.man.prop);
const poses=[mk(P0[0],1,{x:-0.45}), mk(P0[1],-1,{x:0.45})];
const az=+(Q.get('az')||12), cam=Q.get('cam')||'wide';
const D=cam==='medium'?(indoor?2.8:3.2):(indoor?4.4:6.0), el=cam==='low'?2:5, fov=indoor?62:64;
S.setCamera([[0,[0.1,1.0,-0.2, az, el, D, fov]],[200,[0.1,1.0,-0.2, az+4, el, D*0.97, fov]]],{interp:'legacy'});
window.META={total:200, keys:[60], world:world.info};
window.renderFrame=async function(f){ S.applyCamera(f);
  actors.forEach((a,i)=>{ const R=rig(poses[i],a.man.prop), st={F:i?-1:1,cx:R.hip[0],z:0};
    a.man.draw(f,R,null,null,{happy:1},0,emptyFx(),R.hip[0]); S.placeCard(a.card,st,f); S.footShadows(i*2,st,poses[i],f); });
  S.POST.render(S.scene,S.L0,f); return true; };
window.READY=true;
