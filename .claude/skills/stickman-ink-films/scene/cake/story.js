// scene/cake/story.js — «Солоний тортик» (kitchen, 3 actors: 0 boy, 1 sister, 2 dad). Voice-first: cuts from out/cake_vo_timing.json.
// HOOK (dad red as a beet, kids shocked) → plan (kids bake) → jars (salt vs sugar) → proud (present the cake) → bite (dad tastes, coughs)
// → plant (dad sneaks his slice to the plant) → ask (A/B plate «1 — сказати / 2 — промовчати»).
import { mk, keys, walker, blend, safe, makeEmotionTrack, gesture } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';
import { clamp, sstep, lerp } from '../../rig/anim.js';

export const PLAN=[{id:'hook',from:'hook'},{id:'plan',from:'plan'},{id:'jars',from:'jars'},{id:'proud',from:'proud'},{id:'bite',from:'bite'},{id:'plant',from:'plant'},{id:'ask',from:'ask'}];

// piecewise gesture/pose track: list of [startFrame, poseFn]; holds each until the next, with a short blend
function seq(list,bl=6){ return f=>{ let i=0; while(i+1<list.length && f>=list[i+1][0]) i++; const cur=list[i][1];
  if(i>0 && f<list[i][0]+bl){ const prev=list[i-1][1]; return blend(prev,cur,list[i][0],list[i][0]+bl)(f); } return cur(f); }; }
const hold=(fn)=>fn;   // readability

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.12});
  const S=k=>TL.shot(k)||{f0:0,f1:TL.TOTAL};
  const B={hook:S('hook').f0, plan:S('plan').f0, jars:S('jars').f0, proud:S('proud').f0, bite:S('bite').f0, plant:S('plant').f0, ask:S('ask').f0, end:TL.TOTAL};
  const at=(id,u)=>TL.at(id,u);
  // picture on the word (book §14.5/§19.1): story moments are pinned to word onsets
  const W=(id,w,o=0)=>TL.word(id,w,o); const COUGH=W('bite','закашлявся'), SMILE=W('bite','Усміхнувся'), BITE=W('bite','відкусив');
  const out={TL, B, at, TOTAL:TL.TOTAL, actors:[]};
  const XB=-0.66, XS=-0.02, XD=0.62;          // boy, sister, dad stand positions (world x)
  // dad is placed while the camera still frames the kids + cake (he is outside that frame) and is REVEALED by the pull-back on «Навіть…»
  const dadIn0=W('proud','Навіть')-16, dadIn1=dadIn0+4;
  const boyIn1=B.plan+Math.round((B.jars-B.plan)*0.55), sisIn1=boyIn1+8;
  out.dadIn=[dadIn0,dadIn1]; out.words={COUGH,SMILE,BITE};
  const A_=actors.map(a=>a.P.LUA+a.P.LLA);

  // ---------- boy (narrator) ----------
  { const {P,M}=actors[0], F=1, A=A_[0];
    const st=(o={})=>mk(P,F,{x:XB,...o});
    const shock=gesture('scared',P,M,F,XB,0,30);
    const walk=walker(P,M,B.plan+2,boyIn1,F*(XB-0.55),F*XB,18,{lean:0.1});
    const stir=f=>{ const s=Math.sin(f*0.55); return st({lean:0.12,tilt:0.1,hl:[0.2+0.04*s,-A*0.45],hr:[0.1-0.03*s,-A*0.55+0.02*s]}); };
    const present=f=>st({lean:0.05,tilt:-0.08,hl:[0.26,-A*0.42],hr:[0.2,-A*0.5]});
    const think=gesture('think',P,M,F,XB,B.jars,B.jars+30);
    const cheer=gesture('cheer',P,M,F,XB,B.proud,B.proud+30);
    const point=gesture('point',P,M,F,XB,B.plant,B.plant+24);
    const shrug=gesture('shrug',P,M,F,XB,B.ask+6,B.end);
    const p=seq([[0,shock],[B.plan,walk],[boyIn1,stir],[B.jars,think],[B.proud,cheer],[B.proud+40,present],[COUGH+2,gesture('scared',P,M,F,XB,0,30)],[B.plant,point],[B.ask,shrug]]);
    const emo=makeEmotionTrack([[0,'shock'],[B.plan,'happy'],[boyIn1,'joy'],[B.jars,'surprise'],[B.proud,'joy'],[COUGH+2,'fear'],[B.plant,'shock'],[B.ask+6,'smug']],[20,B.jars+40,B.proud+50,B.plant+40]);
    out.actors.push({pose:f=>({F,p:safe(P,{...p(f)})}), emo, X:XB, F, vis:()=>true});
  }
  // ---------- sister ----------
  { const {P,M}=actors[1], F=1, A=A_[1];
    const st=(o={})=>mk(P,F,{x:XS,...o});
    const shock=gesture('scared',P,M,F,XS,0,30);
    const walk=walker(P,M,B.plan+8,sisIn1,F*(XS-0.6),F*XS,18,{lean:0.1});
    const mix=f=>{ const s=Math.sin(f*0.5+1.5); return st({lean:0.1,tilt:0.08,hl:[0.18-0.03*s,-A*0.5],hr:[0.12+0.04*s,-A*0.42]}); };
    const present=f=>st({lean:0.05,tilt:-0.1,hl:[0.25,-A*0.45],hr:[0.2,-A*0.5]});
    const shrug=gesture('shrug',P,M,F,XS,B.jars+10,B.jars+40);
    const jump=gesture('jump',P,M,F,XS,B.proud+6,B.proud+34);
    const stand=st();
    const fp=gesture('facepalm',P,M,F,XS,B.plant+6,B.plant+30);
    const think=gesture('think',P,M,F,XS,B.ask+10,B.end);
    const p=seq([[0,shock],[B.plan,walk],[sisIn1,mix],[B.jars,shrug],[B.proud,jump],[B.proud+36,present],[COUGH+5,gesture('scared',P,M,F,XS,0,30)],[B.plant,fp],[B.ask,think]]);
    const emo=makeEmotionTrack([[0,'shock'],[B.plan,'happy'],[sisIn1,'happy'],[B.jars,'surprise'],[B.proud,'joy'],[COUGH+5,'fear'],[B.plant,'sad'],[B.ask+10,'smug']],[30,B.jars+30,B.proud+60,B.bite+50]);
    out.actors.push({pose:f=>({F,p:safe(P,{...p(f)})}), emo, X:XS, F, vis:()=>true});
  }
  // ---------- dad ----------
  { const {P,M}=actors[2], F=-1, A=A_[2];
    const st=(o={})=>mk(P,F,{x:XD,...o});
    // hook: red-faced, coughing, fanning his mouth
    const cough=f=>{ const c=Math.max(0,Math.sin(f*0.9)); return st({lean:0.18+0.12*c,tilt:0.15,hy:-0.02*c,hl:[0.2,-A*0.25+0.05*c],hr:[0.12,-A*0.1]}); };
    const walk=walker(P,M,dadIn0,dadIn1,F*XD,F*XD,22,{lean:0.06});
    const happy=f=>st({lean:-0.03,tilt:-0.1,hl:[0.12,-A*0.8],hr:[-0.05,-A*0.9]});
    const bite=f=>{ const k=sstep(BITE-6,BITE+20,f); const fa=[0.12,P.LT*0.84+P.HR*0.35]; return st({lean:0.08*k,tilt:0.12*k,hl:[lerp(0.24,fa[0],k),lerp(-A*0.45,fa[1],k)],hr:[0.2,-A*0.5]}); };
    const choke=f=>{ const c=Math.max(0,Math.sin(f*0.85)); const k=sstep(COUGH-14,COUGH+4,f); return st({lean:0.05+0.2*k+0.12*c*k,tilt:0.1*k,hy:-0.02*c*k,hl:[lerp(0.12,0.16,k),lerp(-A*0.3,-A*0.12,k)],hr:[0.2,-A*0.55]}); };
    const sneak=f=>{ const k=sstep(B.plant+4,B.plant+30,f); const s=Math.sin(f*0.25); return st({lean:0.2*k,tilt:0.1*k+0.05*s*k,hl:[lerp(0.16,0.42,k),lerp(-A*0.12,-A*0.35,k)],hr:[-0.06,-A*0.9]}); };
    const smile=f=>st({lean:-0.02,tilt:-0.06,hl:[0.1,-A*0.8],hr:[-0.05,-A*0.9]});
    const p=seq([[0,cough],[B.plan,happy],[B.proud,walk],[dadIn1,happy],[B.bite,bite],[COUGH-14,choke],[B.plant,sneak],[B.ask,smile]],7);
    const emo=makeEmotionTrack([[0,'rage'],[B.plan,'happy'],[dadIn1,'joy'],[SMILE-4,'happy'],[COUGH-8,'shock'],[COUGH+18,'rage'],[B.plant+10,'smug'],[B.ask,'smug']],[B.proud+30,COUGH-16,B.plant+50]);
    const vis=f=> f<B.plan || f>=dadIn0;
    out.actors.push({pose:f=>({F,p:safe(P,{...p(f)})}), emo, X:XD, F, vis});
  }
  // key frames: timeline keys + story moments
  const K=new Set(TL.keys);
  [dadIn1+4, SMILE+8, COUGH+10, B.plant+Math.round((B.ask-B.plant)*0.6), B.end-8].forEach(k=>K.add(Math.round(k)));
  out.KEYF=[...K].filter(k=>k>=0&&k<TL.TOTAL).sort((a,b)=>a-b);
  return out;
}
