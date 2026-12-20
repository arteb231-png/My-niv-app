// scene/dzvinok/story.js — «Я прокинувся в тілі себе 18-річного за хвилину до дзвінка» (a 2006 teen bedroom, 1 actor).
// Voice-first: beats from out/dzvinok_vo_timing.json (ElevenLabs: narrator Dmytro (the adult self), hero Adrian H., dad Mykola).
// hook (he jolts up in bed, «06:59», countdown «до дзвінка») → room (posters, button phone, pimples: he touches his face)
// → know (looks at the phone; insert: a photo of dad with two rods) → past (insert: «Тато — виклик відхилено», sepia)
// → never (slumped on the bed; the countdown runs out, the clock turns 07:00, the phone rings)
// → answer (he jumps up, answers in tears «Тату? Я їду!») → dad (voice from the phone) → payoff («Просто дуже скучив»).
import { mk, keys, blend, safe, makeEmotionTrack, talkTrack, fx, faceFx } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';
import { sstep } from '../../rig/anim.js';

export const PLAN=['hook','room','know','past','never','answer','dad','payoff'].map(id=>({id,from:id}));
export const Z0=-1.95;                        // the action plane: just in front of the bed
export const BED={x0:-2.05, x1:0.1, z0:-2.95, z1:-2.0, top:0.5};
export const STAND={x:0.62, z:-2.55, top:0.56};  // nightstand (behind the action plane, right of the bed)
export const X_SIT=-0.45, X_UP=0.05;

function seq(list0,bl=8){ const list=list0.map(([f0,p,b])=>[f0,typeof p==='function'?p:()=>p,b]); return f=>{ let i=0; while(i+1<list.length && f>=list[i+1][0]) i++; const cur=list[i][1];
  const b=list[i][2]??bl; if(i>0 && f<list[i][0]+b){ const prev=list[i-1][1]; return blend(prev,cur,list[i][0],list[i][0]+b,'eio')(f); } return cur(f); }; }

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.12});
  const S=k=>TL.shot(k)||{f0:0,f1:TL.TOTAL};
  const W=(id,w,o=0)=>Math.round(TL.word(id,w,o));
  const B={}; PLAN.forEach(p=>B[p.id]=S(p.id).f0); B.end=TL.TOTAL;

  const E={};
  E.sit=7; E.sat=E.sit+9;                                           // jolts up from lying
  E.up=B.room+2;                                                    // stands up, looks at the posters
  E.grab=W('room','кнопковий')-4; E.got=E.grab+10;                  // takes the phone off the nightstand
  E.face=W('room','прищі.')-3;                                      // hands to the face
  E.dadPic=W('know','Тато.')-3;                                     // insert: dad with the rods
  E.rej0=W('past','А')-6; E.rej1=B.never-4;                         // insert: «виклик відхилено»
  E.sitB=B.past+6;                                                  // sits back on the bed
  E.ring=Math.round(B.never+(B.answer-B.never)*0.6);                // 07:00 — the phone rings
  E.jump=E.ring+3; E.pick=B.answer-4;                               // jumps up; answers
  E.wipe=W('dad','плачеш?')-2;
  E.cta=W('payoff','скучив.')+6;
  E.timer0=18;
  const out={TL,B,E,TOTAL:TL.TOTAL,actors:[]};

  { const {P}=actors[0], F=1, A=P.LUA+P.LLA;
    const sit=(o={})=>mk(P,F,{x:X_SIT,hipY:BED.top-0.02,lean:0.04,tilt:0,fl:[0.3,0,0],fr:[0.24,0,0],hl:[0.2,-A*0.6],hr:[0.24,-A*0.55],...o});
    const st=(x,o={})=>mk(P,F,{x,lean:0.02,tilt:0,...o});
    const lying =sit({lean:-1.32,tilt:0.25,hl:[0.1,-A*0.35],hr:[0.05,-A*0.3],fl:[0.36,0.08,0],fr:[0.3,0.06,0]});
    const jolt  =sit({lean:0.16,tilt:-0.2,hl:[0.12,-A*0.5],hr:[0.2,-A*0.4],sq:1.04});
    const gasp  =f=>sit({lean:0.08+0.02*Math.sin(f*0.6),tilt:-0.12,hl:[0.12,-A*0.55],hr:[0.2,-A*0.5]});
    const lookUp=f=>st(X_UP,{lean:-0.06,tilt:-0.24+0.06*Math.sin(f*0.07),hl:[0.12,-A*0.85],hr:[0.08,-A*0.86]});
    const reach =st(X_UP,{lean:0.18,tilt:0.12,hl:[0.4,-A*0.32],hr:[0.06,-A*0.86]});
    const look  =st(X_UP,{lean:0.08,tilt:0.22,hl:[0.26,-A*0.25],hr:[0.08,-A*0.86]});                  // looks at the phone
    const face  =f=>st(X_UP,{lean:-0.04,tilt:-0.06,hl:[0.26,-A*0.25],hr:[0.12,A*0.5],sq:1.02+0.01*Math.sin(f*0.9)}); // hands on the cheeks
    const knowP =st(X_UP,{lean:0.1,tilt:0.24,hl:[0.26,-A*0.22],hr:[0.06,-A*0.86]});
    const sitPh =sit({lean:0.22,tilt:0.3,hl:[0.26,-A*0.42],hr:[0.2,-A*0.5]});                           // phone on the lap, head down
    const slump =f=>sit({lean:0.3+0.01*Math.sin(f*0.05),tilt:0.42,hl:[0.22,-A*0.5],hr:[0.18,-A*0.55]});
    const jumpUp=f=>st(X_UP,{lean:-0.04,tilt:0.18,hl:[0.28,-A*0.12+0.01*Math.sin(f*2.3)],hr:[0.1,-A*0.7],sq:1.03});
    const ear   =f=>st(X_UP,{lean:0.04+0.02*Math.sin(f*0.3),tilt:-0.08,hr:[-0.07,A*0.6],hl:[0.3,-A*0.1+0.06*Math.sin(f*0.5)]});   // phone at the ear, free hand up
    const wipe  =f=>st(X_UP,{lean:0.08,tilt:0.1,hr:[-0.07,A*0.6],hl:[0.16,A*0.5+0.02*Math.sin(f*0.8)]});                       // wipes tears
    const warm  =f=>st(X_UP,{lean:0.06,tilt:0.08+0.02*Math.sin(f*0.12),hr:[-0.07,A*0.6],hl:[0.12,A*0.12]});                         // hand on the heart
    const sitTo=keys([[E.sitB,look],[E.sitB+14,sitPh,'eio']]);
    const p=seq([[0,lying],[E.sit,jolt,6],[E.sat,gasp,8]],6);
    const pUp=seq([[E.up,lookUp,12],[E.grab,reach,8],[E.got,look,8],[E.face,face,6],[B.know+4,knowP,10]],8);
    const pS=seq([[E.sitB+14,sitPh],[B.never-2,slump,14]],8);
    const pE=seq([[E.jump,jumpUp,4],[E.pick,ear,8],[E.wipe,wipe,8],[B.payoff+10,warm,12]],8);
    const pose=f=>{
      if(f<E.up) return {F,p:safe(P,{...p(f)})};
      if(f<E.sitB) return {F,p:safe(P,{...pUp(f)})};
      if(f<E.sitB+14) return {F,p:safe(P,{...sitTo(f)})};
      if(f<E.jump) return {F,p:safe(P,{...pS(f)})};
      if(f<E.jump+8){ const u=sstep(E.jump,E.jump+8,f); return {F,p:safe(P,{...blend(()=>slump(f),jumpUp,E.jump,E.jump+8,'eio')(f)})}; }
      return {F,p:safe(P,{...pE(f)})}; };
    out.hipAt=f=>pose(f).p.hip;
    const emo=makeEmotionTrack([[0,'neutral',{k:0.2}],[E.sit,'shock',{fade:2}],[E.sat+10,'surprised',{k:0.8}],[E.up+10,'surprised',{k:0.6}],[E.face,'shock',{fade:3}],
      [B.know,'sad',{k:0.35,fade:8}],[B.past,'sad',{k:0.6}],[B.never,'sad',{k:0.9,fade:10}],[E.ring+1,'shock',{fade:2}],[E.pick,'cry',{k:0.75,fade:6}],
      [B.dad+6,'cry',{k:0.6}],[B.payoff+4,'happy',{k:0.9,fade:10}]],
      [E.sat+24,B.room+30,B.know+30,B.never+20,B.dad+20,B.payoff+40]);
    const ffx=faceFx(fx('sweat',E.sat,E.up+10),fx('exclamation',E.ring+2,E.ring+24),fx('question',E.up+16,E.grab),fx('blush',B.payoff,B.end),fx('hearts',E.cta-24,B.end));
    out.actors.push({pose,emo,F,talk:talkTrack(T,['answer','payoff']),faceFx:ffx});
  }
  const K=new Set(TL.keys);
  [4,E.sat+4,E.up+16,E.got+4,E.face+8,E.dadPic+10,E.rej0+14,B.never+20,E.ring+4,E.ring+30,E.pick+10,B.dad+20,E.wipe+10,B.payoff+20,E.cta+10,B.end-4].forEach(k=>K.add(k));
  out.KEYF=[...K].filter(k=>k>=0&&k<TL.TOTAL).sort((a,b)=>a-b);
  return out;
}
