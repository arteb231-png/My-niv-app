// scene/collide_test — check: an actor walks along a yard full of obstacles (crate, tree, fence post, low wall),
// a second actor sits on a bench. ?collide=0 shows the old behaviour (walking through everything).
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mk, walker, safe, makeEmotionTrack } from '../../engine/storykit.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';
const S=createStage({setting:'yard', autoHaze:true});
S.buildSetting('empty'); S.ground('grass',40);
S.crate(-1.3,0.0,0.55,0.3);                  // right on the walking line
S.tree(0.3,-0.12,{s:0.8,h:1.0});            // trunk just behind the line
S.bench(1.9,-0.05,{len:1.0,seat:0.34});      // the second actor sits here (her card is placed ON the seat automatically)
const wall=new THREE.Mesh(new THREE.BoxGeometry(0.25,1.1,3.0),S.toon('#c9b79a')); wall.position.set(3.3,0.55,-0.6); S.add(wall);  // long wall across the path
const actors=await S.loadActors(['specs/hero.json','specs/granny.json']);
installProps(S,actors);
const TOTAL=150;
const P0=actors[0].man.prop, M0=actors[0].man.spec.motion, P1=actors[1].man.prop;
const W=walker(P0,M0,0,140,-2.6,4.0,20,{lean:0.1});
const sitY=0.37;   // roughly the seat height: the collision system sets the exact height and depth
const story={actors:[
  {pose:f=>({F:1,p:safe(P0,W(f))}), emo:makeEmotionTrack([[0,'neutral'],[40,'surprise'],[70,'happy']],[25,100])},
  {pose:f=>({F:-1,p:safe(P1,mk(P1,-1,{x:1.9,hipY:sitY,lean:-0.04,tilt:-0.02,fl:[0.27,0,0],fr:[0.22,0,0],hl:[0.2,-0.12],hr:[0.13,-0.2]}))}), emo:makeEmotionTrack([[0,'smug']],[60])},
]};
const ZS=[0.0,0.05];
installCollisions(S,actors,i=>story.actors[i].pose,{z:ZS});
const az=+(S.Q.get('az')||24);
const cx=+(S.Q.get('cx')||0.6), cd=+(S.Q.get('d')||6.4); S.setCamera([[0,[cx,0.7,0,az,6,cd,72]],[TOTAL,[cx,0.7,0,az+0.01,6,cd,72]]]);
window.META={total:TOTAL, keys:[0,20,30,40,50,60,70,80,100,120,140], collide:S.collide.summary(TOTAL,2,ZS)};
console.log('COLLIDE', JSON.stringify(window.META.collide));
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero); const qa=[];
  actors.forEach((a,i)=>{ const s=story.actors[i].pose(f), R=rig(s.p,a.man.prop), e=story.actors[i].emo(f);
    const st={F:s.F,cx:R.hip[0],z:ZS[i]};
    a.man.draw(f,R,null,null,e.w,e.blink,emptyFx(),R.hip[0]);
    S.placeCard(a.card,st,f); S.footShadows(i*2,st,s.p,f); S.updateProps(f,i,st,R); qa.push({st,R,P:a.man.prop,card:a.card}); });
  S.qa(f,qa); S.POST.render(S.scene,S.L0,f); return true; };
window.READY=true;
