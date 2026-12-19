// scene/bazar/story.js — TEST FILM "Базар": checks walk v2, smooth laugh, lip-sync from ElevenLabs alignment,
// new looks (braid+beret, balding+beard+stripes), props, face FX, market world life.
// Voice: ElevenLabs (Leonid Polishchuk, eleven_v4) via tools/vo.py --engine files.  Lines: hook / plan / twist / ask.
import { mk, keys, walker, blend, safe, makeEmotionTrack, gesture, talkTrack, fx, faceFx } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';

export const PLAN=[{id:'hook',from:0},{id:'plan',from:1},{id:'twist',from:2},{id:'ask',from:3}];

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.15});
  const S=k=>TL.shot(k);
  const B={hook:0, plan:S('plan').f0, twist:S('twist').f0, ask:S('ask').f0, end:TL.TOTAL};
  const out={TL, B, KEYF:TL.keys, TOTAL:TL.TOTAL, actors:[]};
  const sack=TL.word('twist','мішок'), bought=TL.word('twist','купив');
  // ---- Halia (0): walks in during the hook, listens, sells the sack, laughs, asks the last line
  { const {P,M}=actors[0], F=1, X=-0.45, st=(o={})=>mk(P,F,{x:X,...o}), A=P.LUA+P.LLA;
    const w1=Math.round(B.plan-6);
    const walk=walker(P,M,0,w1,F*(X-1.3),F*X,20,{lean:0.06});
    const listen=st({tilt:-0.1,lean:-0.03,hl:[0.16,-A*0.6]});
    const take=st({lean:0.06,hl:[0.36,-A*0.32]}), carry=st({tilt:-0.06,hl:[0.14,-A*0.82]});
    const give=st({lean:0.07,hl:[0.36,-A*0.32],hr:[0.3,-A*0.4]});
    const K=keys([[w1,st()],[w1+12,listen,'eout']]);
    const K2=keys([[B.twist,listen],[B.twist+12,take,'spring'],[B.twist+30,carry,'eio'],[bought-8,carry],[bought,give,'spring']]);
    const think=gesture('think',P,M,F,X,B.plan+20,B.twist-4);
    const laugh=gesture('laugh',P,M,F,X,bought+8,bought+78);
    const shrug=gesture('shrug',P,M,F,X,B.ask,B.end);
    const pf=f=> f<w1-4 ? walk(f) : f<B.plan+20 ? blend(walk,K,w1-4,w1+4)(f) : f<B.twist ? blend(K,think,B.plan+20,B.plan+30,'eout')(f)
             : f<bought+8 ? blend(think,K2,B.twist,B.twist+8)(f) : f<B.ask ? blend(K2,laugh,bought+8,bought+16,'eout')(f) : blend(laugh,shrug,B.ask,B.ask+10,'spring')(f);
    const emo=makeEmotionTrack([[0,'happy'],[B.plan,'neutral'],[B.plan+30,'smug'],[bought,'laugh'],[B.ask,'smug']],[40,B.plan+50,B.ask+20]);
    out.actors.push({pose:f=>({F,p:safe(P,{...pf(f)})}), emo, X, F, talk:talkTrack(T,['ask']),
      faceFx:faceFx(fx('blush',bought,bought+50))});
  }
  // ---- Petro (1): vendor behind his crates, pitches the sack, ends up buying it
  { const {P,M}=actors[1], F=-1, X=0.45, st=(o={})=>mk(P,F,{x:X,...o}), A=P.LUA+P.LLA;
    const idle=st({lean:0.02});
    const point=gesture('point',P,M,F,X,B.plan,B.plan+60);
    const pitch=st({lean:0.05,tilt:0.08,hl:[0.32,-A*0.4]});
    const down=st({lean:-0.02}), recv=st({lean:0.05,hl:[0.3,-A*0.35],hr:[0.3,-A*0.42]});
    const K=keys([[B.plan+60,pitch],[B.twist,pitch],[B.twist+14,down,'eio'],[sack,st({lean:-0.06})],[bought-8,st({lean:-0.06})],[bought,recv,'spring']]);
    const face=gesture('facepalm',P,M,F,X,bought+10,B.ask+10);
    const think=gesture('think',P,M,F,X,B.ask,B.end);
    const pf=f=> f<B.plan ? idle : f<B.plan+60 ? blend(()=>idle,point,B.plan,B.plan+8,'eout')(f) : f<bought+10 ? blend(point,K,B.plan+60,B.plan+68)(f)
             : f<B.ask+10 ? blend(K,face,bought+10,bought+18,'eout')(f) : blend(face,think,B.ask+10,B.ask+20,'spring')(f);
    const emo=makeEmotionTrack([[0,'neutral'],[B.plan,'happy'],[sack,'surprise'],[bought+10,'sad'],[B.ask,'shock']],[30,B.plan+40,B.ask+16]);
    out.actors.push({pose:f=>({F,p:safe(P,{...pf(f)})}), emo, X, F, talk:talkTrack(T,['plan']),
      faceFx:faceFx(fx('sweat',bought+14,bought+60), fx('question',B.ask+8,B.end))});
  }
  out.sack=sack; out.bought=bought;
  return out;
}
