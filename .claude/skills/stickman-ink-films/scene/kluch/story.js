// scene/kluch/story.js — «Я знайшов ключ від квартири, де ніколи не жив» (one empty apartment, 2 actors: онук, бабуся).
// Voice-first: beats from out/kluch_vo_timing.json (ElevenLabs: narrator Леонід Поліщук, бабуся — Kate Ukraine).
// hook (dark flat, the front door creaks open, he stands in the doorway with the key and a phone torch)
// → box / tag (drawn memory inserts: grandma's button tin, the tag «Онукові») → door (he steps in, feels for the switch)
// → light (click, the lamp flickers on) → inside (his childhood drawing on the wall, warm pies on the table)
// → wait (he turns back, scared; the kitchen door creaks open, warm light) → granny (she in the doorway)
// → reveal (shock, he runs to her, hug, hearts) → payoff (she offers a pie, «Ну що, тепер житимеш?»).
import { mk, keys, blend, safe, makeEmotionTrack, walk, talkTrack, fx, faceFx } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';
import { sstep } from '../../rig/anim.js';

export const PLAN=['hook','box','tag','door','light','inside','wait','granny','reveal','payoff'].map(id=>({id,from:id}));
export const Z0=-2.95;                       // the action plane (between the table and the back wall)
export const DOOR={x:-2.9, w:0.96, h:2.14};  // front door (back wall, left)
export const KDOOR={x:2.2, w:0.96, h:2.14};  // kitchen door (back wall, right)
export const SWITCH=[-2.05,1.25,-3.47];
export const DRAW=[0.62,1.95,-3.47];          // the childhood drawing on the wall
export const TABLE={x:0.3,z:-1.6,top:0.77};
export const PIES=[0.3,0.77,-1.42];
export const ZIN=-3.8;                       // standing inside a doorway (behind the wall plane)

function seq(list0,bl=8){ const list=list0.map(([f0,p,b])=>[f0,typeof p==='function'?p:()=>p,b]); return f=>{ let i=0; while(i+1<list.length && f>=list[i+1][0]) i++; const cur=list[i][1];
  const b=list[i][2]??bl; if(i>0 && f<list[i][0]+b){ const prev=list[i-1][1]; return blend(prev,cur,list[i][0],list[i][0]+b,'eio')(f); } return cur(f); }; }

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.12});
  const S=k=>TL.shot(k)||{f0:0,f1:TL.TOTAL};
  const W=(id,w,o=0)=>Math.round(TL.word(id,w,o));
  const B={}; PLAN.forEach(p=>B[p.id]=S(p.id).f0); B.end=TL.TOTAL;

  const E={};
  E.open0=0; E.open1=28;                                            // front door creaks open
  E.tagWord=W('tag','«Онукові».')-2;
  E.step0=B.door-2; E.step1=E.step0+30;                             // steps in (out of the doorway, forward)
  E.reach=W('light','Я')-6; E.click=W('light','ввімкнув')+5;         // finds the switch, click
  E.walk0=B.inside+2; E.walk1=E.walk0+34;                           // walks to the table
  E.wall=W('inside','стіні')-4; E.pies=W('inside','теплі')-6;
  E.back=B.wait+2;                                                  // turns back to the entrance, scared
  E.kOpen0=W('wait','чекав.')-4; E.kOpen1=E.kOpen0+26;              // kitchen door creaks open
  E.turn=E.kOpen0+8;                                                // he turns to the kitchen
  E.shock=B.reveal; E.gStep0=E.shock+4; E.gStep1=E.gStep0+20;                // she steps out of the kitchen doorway
  E.run0=W('reveal','купила')-2; E.run1=E.run0+22; E.hug=E.run1+2;
  E.pie=B.payoff+4; E.offer=W('payoff','тепер')-6;
  const out={TL,B,E,TOTAL:TL.TOTAL,actors:[]};

  // positions
  const X_IN=DOOR.x, X_SW=-2.4, X_T=-0.35, X_HUG=1.38, G_X=KDOOR.x, G_HUG=1.86;
  out.zOf=[
    f=> f<E.step0 ? ZIN : f<E.step0+16 ? ZIN+(Z0-ZIN)*sstep(E.step0,E.step0+16,f) : Z0,
    f=> f<E.gStep0 ? ZIN+0.05 : f<E.gStep0+18 ? ZIN+0.05+(Z0-ZIN-0.05)*sstep(E.gStep0,E.gStep0+18,f) : Z0,
  ];
  out.X={X_IN,X_SW,X_T,X_HUG,G_X,G_HUG};

  // ---------- онук: faces +x (into the flat) ----------
  { const {P,M}=actors[0], F=1, A=P.LUA+P.LLA;
    const st=(x,o={})=>mk(P,F,{x,lean:0.02,tilt:0,...o});
    const torch  =f=>st(X_IN,{lean:0.04+0.01*Math.sin(f*0.08),tilt:0.04,hl:[0.22,-A*0.05],hr:[0.34,-A*0.16]});           // key up, phone torch forward
    const lookKey=f=>st(X_IN,{lean:0.06,tilt:0.18,hl:[0.24,A*0.02],hr:[0.3,-A*0.22]});                                   // reads the tag
    const stepIn =walk(P,M,E.step0,E.step1,X_IN,X_SW,'sneak');
    const feel   =st(X_SW,{lean:0.08,tilt:-0.04,hl:[0.22,-A*0.3],hr:[0.44,A*0.04]});                                     // far hand on the wall
    const flinch =st(X_SW,{lean:-0.08,tilt:-0.14,hl:[0.2,-A*0.1],hr:[0.3,A*0.12],sq:1.03});                              // light! eyes wide
    const toTable=walk(P,M,E.walk0,E.walk1,X_SW,X_T,'normal');
    const lookUp =st(X_T,{lean:-0.04,tilt:-0.26,hl:[0.22,-A*0.4],hr:[0.2,-A*0.44]});                                     // the drawing on the wall
    const pointUp=st(X_T,{lean:-0.04,tilt:-0.22,hl:[0.4,A*0.18],hr:[0.2,-A*0.44]});
    const lookDn =st(X_T,{lean:0.14,tilt:0.3,hl:[0.26,-A*0.3],hr:[0.2,-A*0.44]});                                        // the pies
    const scared =st(X_T,{lean:-0.1,tilt:-0.06,hl:[0.14,-A*0.2],hr:[0.2,-A*0.1],sq:1.03});
    const listen =st(X_T,{lean:0.02,tilt:-0.04,hl:[0.16,-A*0.3],hr:[0.12,-A*0.1]});                                      // hand on the chest
    const shock  =st(X_T,{lean:-0.14,tilt:-0.12,hl:[0.2,A*0.1],hr:[0.24,A*0.16],sq:1.05});
    const run    =walk(P,M,E.run0,E.run1,X_T,X_HUG,'normal',{T:16});
    const hug    =f=>st(X_HUG,{lean:0.14+0.02*Math.sin(f*0.25),tilt:0.1,hl:[0.34,A*0.1],hr:[0.3,A*0.16]});
    const laugh  =f=>st(X_HUG,{lean:-0.04+0.03*Math.sin(f*0.8),tilt:-0.14,hl:[0.3,-A*0.1],hr:[0.2,-A*0.36]});
    const take   =st(X_HUG,{lean:0.08,tilt:0.04,hl:[0.34,-A*0.02],hr:[0.2,-A*0.36]});
    const backS =f=>mk(P,-1,{x:X_T,lean:-0.08+0.01*Math.sin(f*0.5),tilt:-0.04,hl:[0.12,-A*0.22],hr:[0.18,-A*0.12],sq:1.02});   // looks back at the entrance
    const pS=seq([[0,torch],[B.box+10,lookKey,12],[B.tag+40,torch,12]],10);
    const pIn=seq([[E.step1,feel],[E.click,flinch,3],[E.click+16,flinch]],8);
    const pT=seq([[E.walk1,lookUp],[E.wall+6,pointUp,10],[E.pies,lookDn,10],[E.back,scared,6],[B.granny+8,listen,14],[E.shock,shock,3]],9);
    const pH=seq([[E.hug,hug,6],[B.payoff+6,laugh,10],[E.offer+6,take,10]],8);
    const pose=f=>{
      if(f<E.step0) return {F,p:safe(P,{...pS(f)})};
      if(f<E.step1) return {F,p:safe(P,{...stepIn(f)})};
      if(f<E.walk0) return {F,p:safe(P,{...pIn(f)})};
      if(f<E.walk1) return {F,p:safe(P,{...toTable(f)})};
      if(f<E.run0){ if(f>=E.back&&f<E.turn) return {F:-1,p:safe(P,{...backS(f)})}; return {F,p:safe(P,{...pT(f)})}; }
      if(f<E.run1) return {F,p:safe(P,{...run(f)})};
      return {F,p:safe(P,{...pH(f)})}; };
    const emo=makeEmotionTrack([[0,'fear',{k:0.45}],[B.box,'sad',{k:0.35}],[B.tag+40,'surprised',{k:0.5}],[B.door,'fear',{k:0.55}],[E.click,'shock',{fade:3}],
      [E.click+18,'surprised',{k:0.8}],[E.wall,'surprised',{k:0.7}],[E.pies,'happy',{k:0.5}],[E.back,'scared',{fade:4}],[E.turn,'fear',{k:0.8}],
      [B.granny+6,'surprised',{k:0.6}],[E.shock,'shock',{fade:3}],[E.run0,'joy',{fade:6}],[B.payoff+6,'laugh',{fade:6}],[E.offer+8,'happy']],
      [40,B.tag+20,E.click+30,E.walk1+10,B.granny+20,E.hug+30,B.end-30]);
    const ffx=faceFx(fx('sweat',B.wait,E.turn+30),fx('exclamation',E.click+2,E.click+22),fx('hearts',E.hug,E.hug+56),fx('question',E.back+2,E.turn));
    out.actors.push({pose,emo,F,talk:null,faceFx:ffx});
  }

  // ---------- бабуся: faces −x (toward him) ----------
  { const {P,M}=actors[1], A=P.LUA+P.LLA;
    const st=(x,o={})=>mk(P,-1,{x,lean:0.02,tilt:0,...o});
    const wait   =f=>st(G_X,{lean:0.0,tilt:-0.06,hl:[0.14,-A*0.48],hr:[0.12,-A*0.52]});                                     // hands folded
    const talkA  =f=>{ const s=Math.sin((f-B.granny)*0.36), c=Math.sin((f-B.granny)*0.19+1);
      return st(G_X,{lean:0.06+0.02*c,tilt:-0.06,hl:[0.26+0.06*s,-A*0.2+0.08*c],hr:[0.12,-A*0.5]}); };
    const stepOut=walk(P,M,E.gStep0,E.gStep1,-G_X,-G_HUG,'normal');
    const talkB  =f=>{ const s=Math.sin((f-B.granny)*0.36), c=Math.sin((f-B.granny)*0.19+1);
      return st(G_HUG,{lean:0.06+0.02*c,tilt:-0.06,hl:[0.28+0.06*s,-A*0.18+0.08*c],hr:[0.12,-A*0.5]}); };
    const open   =st(G_HUG,{lean:-0.04,tilt:-0.12,hl:[0.32,A*0.08],hr:[0.3,A*0.12]});                                     // arms open
    const hug    =f=>st(G_HUG,{lean:0.1+0.02*Math.sin(f*0.25+1),tilt:0.06,hl:[0.32,A*0.12],hr:[0.28,A*0.18]});
    const offer  =f=>st(G_HUG,{lean:0.08,tilt:-0.1+0.03*Math.sin(f*0.3),hl:[0.36,-A*0.02],hr:[0.1,-A*0.5]});               // pie forward
    const pre=seq([[0,wait],[B.granny,talkA,8]],8);
    const post=seq([[E.gStep1,open],[E.hug,hug,6],[E.pie,offer,10]],8);
    const pose=f=>{
      if(f<E.gStep0) return {F:-1,p:safe(P,{...pre(f)})};
      if(f<E.gStep1) return {F:-1,p:safe(P,{...stepOut(f)})};
      return {F:-1,p:safe(P,{...post(f)})}; };
    const emo=makeEmotionTrack([[0,'happy',{k:0.6}],[B.granny,'happy',{k:0.8}],[E.shock+4,'joy',{fade:6}],[E.hug,'cry',{k:0.5,fade:8}],[B.payoff,'smug',{k:0.7,fade:6}],[E.offer+10,'laugh',{fade:6}]],
      [B.granny+30,E.hug+20,B.payoff+20]);
    const talk=talkTrack(T,['granny','payoff']);
    const ffx=faceFx(fx('blush',B.granny,B.end),fx('hearts',E.hug+4,E.hug+60));
    out.actors.push({pose,emo,F:-1,talk,faceFx:ffx});
  }
  const K=new Set(TL.keys);
  [8,E.open1,B.box+20,E.tagWord+6,E.step1-6,E.reach+4,E.click+4,E.click+20,E.wall+10,E.pies+12,E.back+8,E.kOpen1,B.granny+30,E.shock+4,E.run0+10,E.hug+10,E.offer+10,B.end-4].forEach(k=>K.add(k));
  out.KEYF=[...K].filter(k=>k>=0&&k<TL.TOTAL).sort((a,b)=>a-b);
  return out;
}
