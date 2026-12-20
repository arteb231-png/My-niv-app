// lip-sync check: a close-up of one actor speaking a voice timing JSON (?vo=out/x_vo_timing.json, needs lipsync.env)
//   ?v=1 replays the old pipeline look (5-tap blur, no mouth shapes) for comparison when the JSON has a v1 envelope
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mk, safe, makeEmotionTrack, talkTrack } from '../../engine/storykit.js';
import { loadTiming } from '../../engine/timeline.js';
const Q=new URLSearchParams(location.search);
const T=await loadTiming(Q.get('vo')||'scene/cake/vo_timing.json');
const S=createStage({setting:'yard'}); S.buildSetting('empty'); S.ground('grass',30);
const actors=await S.loadActors([Q.get('a')||'specs/hero.json']); const P=actors[0].man.prop;
const TOTAL=Math.ceil((T.total||4)*30);
const emo=makeEmotionTrack([[0,'happy',{k:0.4}]],[]);
const talk=talkTrack(T,'all'); if(Q.get('noshape')) delete talk.shape;
actors[0].man.setLife({talk, blink:true, breathe:1, talkSmooth:Q.get('v')==='1'?5:3});
S.setCamera([[0,[0,1.0,0,20,4,1.25,60]],[TOTAL,[0,1.0,0,20.01,4,1.25,60]]]); S.setCameraLife&&S.setCameraLife({intensity:'off'});
window.META={total:TOTAL};
window.renderFrame=async function(f){ S.applyCamera(f); const p=safe(P,mk(P,1,{x:0})), R=rig(p,P), e=emo(f);
  actors[0].man.draw(f,R,null,null,e.w,e.blink,emptyFx(),R.hip[0]); const st={F:1,cx:R.hip[0],z:0}; S.placeCard(actors[0].card,st,f); S.POST.render(S.scene,S.L0,f); return true; };
window.READY=true;
