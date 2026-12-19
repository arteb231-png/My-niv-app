// scene/react_test — the world reacts: a walk through a yard / street past animals and grass (?setting=street, ?animals=...)
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { walker, safe, makeEmotionTrack } from '../../engine/storykit.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';
const Q=new URLSearchParams(location.search), SET=Q.get('setting')||'yard';
const S=createStage({setting:SET, autoHaze:true}); S.buildSetting(SET); S.buildWorld({seed:+(Q.get('seed')||2)});
const actors=await S.loadActors(['specs/hero.json']); installProps(S,actors);
const TOTAL=240, P0=actors[0].man.prop, M0=actors[0].man.spec.motion;
const W=walker(P0,M0,20,220,-3.0,3.0,20,{lean:0.1});
const story={actors:[{pose:f=>({F:1,p:safe(P0,W(f))}), emo:makeEmotionTrack([[0,'happy']],[60,150])}]};
const ZS=[0]; installCollisions(S,actors,i=>story.actors[i].pose,{z:ZS});
const CD=+(Q.get('d')||5.0); S.setCamera([[0,[0,0.7,-0.3,22,6,CD,72]],[TOTAL,[0,0.7,-0.3,22.01,6,CD,72]]]);
window.META={total:TOTAL, keys:[0,60,100,140,180,230]};
window.renderFrame=async function(f,hero){ S.applyCamera(f,hero); const qa=[];
  actors.forEach((a,i)=>{ const s=story.actors[i].pose(f), R=rig(s.p,a.man.prop), e=story.actors[i].emo(f); const st={F:s.F,cx:R.hip[0],z:ZS[i]};
    a.man.draw(f,R,null,null,e.w,e.blink,emptyFx(),R.hip[0]); S.placeCard(a.card,st,f); S.footShadows(i*2,st,s.p,f); S.updateProps(f,i,st,R); qa.push({st,R,P:a.man.prop,card:a.card}); });
  S.qa(f,qa); S.POST.render(S.scene,S.L0,f); return true; };
window.READY=true;
if(Q.get('dbg')){ const A=S.world&&S.world.parts.animals; const out=[]; for(let f=0;f<=240;f+=10){ S.applyCamera(f); out.push(f+':'+A.items.map(a=>a.kind[0]+(a.card.m.visible?'':'X')+a.card.m.position.x.toFixed(1)+'/'+a.card.m.position.y.toFixed(1)+'/'+a.card.m.position.z.toFixed(1)).join(',')); } console.log('DBG '+out.join(' | ')); }
