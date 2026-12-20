// scene/props_sheet/main.js — preview of engine/props.js: all 15 props placed on a table row + one actor holding a phone.
//   python3 engine/render.py --scene props_sheet --frames 0 --draft --out out/props_check      (one frame; ?prop=mug to hold another prop)
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mk } from '../../engine/storykit.js';
import { installProps, PROP_NAMES } from '../../engine/props.js';
const S=createStage({setting:'room', autoHaze:false});
S.buildSetting('room');
const actors=await S.loadActors(['specs/hero.json']);
installProps(S,actors);
const P=actors[0].man.prop;
const holdName=S.Q.get('prop')||'phone';
actors[0].hold(holdName,{hand:'L'});
// two shelves of props in front of the actor
const top=new THREE.Mesh(new THREE.BoxGeometry(2.3,0.04,0.5),S.toon('#a8774a')); top.position.set(0.25,0.62,0.55); S.add(top);
const top2=new THREE.Mesh(new THREE.BoxGeometry(2.3,0.04,0.4),S.toon('#a8774a')); top2.position.set(0.25,0.98,0.2); S.add(top2);
PROP_NAMES.forEach((n,k)=>{ const row=k<8?0:1, j=row?k-8:k, x=-0.75+j*(row?0.31:0.27)+(row?0.05:0); if(n==='sign') S.prop(n,1.25,0,0.9,{s:0.9,text:'ПРОПС'}); else S.prop(n,x,row?1.0:0.64,row?0.2:0.62,{ry:0.25}); });
S.setCamera([[0,[0.25,0.85,0.4, 8, 6, 2.6, 52]],[10,[0.25,0.85,0.4, 8, 6, 2.6, 52]]],{interp:'legacy'});
const pose=mk(P,1,{x:-0.42, hl:[0.2,-0.22]});
window.META={total:1, keys:[0], props:PROP_NAMES};
window.renderFrame=async function(f){ S.applyCamera(f); const R=rig(pose,P), st={F:1,cx:R.hip[0],z:1.15};
  actors[0].man.draw(f,R,null,null,{},0,emptyFx(),R.hip[0]); S.placeCard(actors[0].card,st,f); S.updateProps(f,0,st,R);
  S.qa(f,[{st,R,P,card:actors[0].card}]); S.POST.render(S.scene,S.L0,f); return true; };
window.READY=true;
