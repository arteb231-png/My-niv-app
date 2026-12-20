// scene/gesture_test/main.js — one actor performs a named gesture (QA for smoothness): ?g=laugh|cheer|cry|scared|wave|...  &n=90
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { safe, emotion } from '../../engine/storykit.js';
import { gesturePose, GESTURE_EMO } from '../../rig/gestures.js';
const S=createStage({setting:'yard'}); S.buildSetting('empty'); S.ground('grass',30);
const actors=await S.loadActors(['specs/hero.json']); const P=actors[0].man.prop, M=actors[0].man.spec.motion||{};
const G=S.Q.get('g')||'laugh', N=+(S.Q.get('n')||90); const emo=emotion(GESTURE_EMO[G]||'happy');
actors[0].man.setLife({blink:false});
S.setCamera([[0,[0,1.0,0,20,4,2.0,60]],[N,[0,1.0,0,20.01,4,2.0,60]]]); S.setCameraLife&&S.setCameraLife({intensity:'off'});
window.META={total:N};
window.renderFrame=async function(f){ S.applyCamera(f); const p=safe(P,gesturePose(G,P,M,1,0,f/(N-1),f)), R=rig(p,P), e=emo(f);
  actors[0].man.draw(f,R,null,null,e.w,e.blink,emptyFx(),R.hip[0]); const st={F:1,cx:R.hip[0],z:0}; S.placeCard(actors[0].card,st,f); S.POST.render(S.scene,S.L0,f); return true; };
window.READY=true;
