// scene/date11/story.js — «Моє найгірше побачення тривало одинадцять хвилин» (cafe, 2 actors: «я» = hero, Аня).
// Voice-first: beats from out/date11_vo_timing.json (ElevenLabs: narrator Леонід Поліщук, Аня — Марічка Квітка).
// hook (flash-forward to minute 11: she stands up, coffee on the white dress, he holds the roses) → rewind →
// roses (minute 1, he gives roses) → allergy (minute 3, she sneezes, pushes them back) → name (minute 6, «Олю…» twice)
// → anya («Я Аня.», arms crossed) → coffee (minute 9, the cup tips onto her dress) → left (minute 11, she leaves)
// → twist (present: same table, 5 years later) → payoff (he offers roses again, she laughs and sneezes).
import { mk, keys, blend, safe, makeEmotionTrack, walk, talkTrack, fx, faceFx } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';
import { sstep } from '../../rig/anim.js';

export const PLAN=['hook','roses','allergy','name','anya','coffee','left','twist','payoff'].map(id=>({id,from:id}));
export const TABLE={x:1.35, z:-2.05, top:0.765};
export const HERO_X=0.73, ANYA_X=1.97, ANYA_STAND=2.14, SEAT=0.44, EXIT_X=4.6;
export const CUP=[1.27,0.765,-1.97];

function seq(list0,bl=8){ const list=list0.map(([f0,p,b])=>[f0,typeof p==='function'?p:()=>p,b]); return f=>{ let i=0; while(i+1<list.length && f>=list[i+1][0]) i++; const cur=list[i][1];
  const b=list[i][2]??bl; if(i>0 && f<list[i][0]+b){ const prev=list[i-1][1]; return blend(prev,cur,list[i][0],list[i][0]+b,'eio')(f); } return cur(f); }; }

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.12});
  const S=k=>TL.shot(k)||{f0:0,f1:TL.TOTAL};
  const W=(id,w,o=0)=>Math.round(TL.word(id,w,o));
  const B={}; PLAN.forEach(p=>B[p.id]=S(p.id).f0); B.end=TL.TOTAL;

  const E={};
  E.rw0=W('hook','хвилин')+10; E.rw1=B.roses+8;                  // rewind 11:00 → 01:00
  E.give=W('roses','приніс')-2; E.take=W('roses','троянди')+6;    // bouquet crosses the table
  E.sn1=W('allergy','алергія')+3; E.sn2=W('allergy','троянди')+3; // sneezes
  E.back=E.sn2+16;                                                 // pushes the bouquet back to him
  E.olya1=W('name','двічі')-2; E.olya2=W('name','Олею')-4;         // «Олю…» bubbles
  E.knock=W('coffee','Кава')-6; E.splash=E.knock+5; E.stain=E.knock+11;
  E.look=W('coffee','білу')-4;
  E.up=W('left','Хвилина')+2; E.walk0=E.up+22; E.walk1=E.walk0+50;
  E.offer=B.payoff-14; E.laugh=W('payoff','Знову')-8; E.sn3=Math.min(B.end-22,W('payoff','троянди')+30);
  E.timer=[{f:0,m:11},{f:E.rw1,m:1},{f:B.allergy+4,m:3},{f:B.name+4,m:6},{f:B.coffee+4,m:9},{f:B.left+4,m:11}];

  const out={TL,B,E,TOTAL:TL.TOTAL,actors:[]};

  // ---------- «я» (hero): seated left, faces +x ----------
  { const {P}=actors[0], F=1, X=HERO_X, A=P.LUA+P.LLA;
    const st=(o={})=>mk(P,F,{x:X,hipY:SEAT,lean:0.06,tilt:0,fl:[0.27,0,0],fr:[0.22,0,0],...o});
    const idle   =st({hl:[0.3,-A*0.36],hr:[0.26,-A*0.38]});
    const plead  =st({lean:0.12,tilt:-0.16,hl:[0.36,-A*0.12],hr:[0.24,-A*0.4]});                 // min 11: bouquet up, looks up at her
    const offer  =st({lean:0.2,tilt:-0.04,hl:[0.43,-A*0.08],hr:[0.24,-A*0.4]});                  // bouquet across the table
    const proud  =st({lean:0.02,tilt:-0.08,hl:[0.28,-A*0.36],hr:[0.24,-A*0.4]});
    const flinch =st({lean:-0.08,tilt:-0.06,hl:[0.28,-A*0.36],hr:[0.2,-A*0.2],sq:1.02});
    const lapB   =st({lean:0.08,tilt:0.04,hl:[0.24,-A*0.52],hr:[0.26,-A*0.38]});                 // bouquet on his lap
    const talk   =f=>{ const s=Math.sin((f-B.name)*0.42), c=Math.sin((f-B.name)*0.21+1);         // talks with his far hand
      return st({lean:0.1+0.03*c,tilt:-0.04,hl:[0.24,-A*0.52],hr:[0.3+0.05*s,-A*0.24+0.07*c]}); };
    const knock  =f=>{ const u=sstep(E.knock-8,E.knock+2,f); return st({lean:0.1+0.12*u,tilt:-0.04,hl:[0.24,-A*0.52],hr:[0.3+0.17*u,-A*0.15-0.18*u]}); };
    const oops   =st({lean:-0.06,tilt:-0.1,hl:[0.24,-A*0.5],hr:[0.18,A*0.05],sq:1.02});           // hand to the mouth
    const sadB   =st({lean:0.2,tilt:0.3,hl:[0.22,-A*0.55],hr:[0.24,-A*0.45]});
    const happy  =st({lean:0.04,tilt:-0.08,hl:[0.3,-A*0.36],hr:[0.26,-A*0.38]});
    const hide   =st({lean:0.02,tilt:-0.06,hl:[-0.14,-A*0.72],hr:[0.26,-A*0.38]});                // bouquet behind his back
    const offer2 =st({lean:0.18,tilt:-0.08,hl:[0.42,-A*0.06],hr:[0.26,-A*0.36]});
    const laughH =f=>st({lean:-0.04+0.03*Math.sin(f*0.9),tilt:-0.16,hl:[0.4,-A*0.1],hr:[0.24,-A*0.36]});
    const p=seq([[0,plead],[E.rw1-4,idle,6],[E.give-6,offer,10],[E.take+6,proud,10],[E.sn1-2,flinch,4],[E.back-6,offer,8],[E.back+8,lapB,10],
      [B.name,talk,10],[B.anya,lapB,8],[B.coffee,talk,10],[E.knock-8,knock,1],[E.knock+6,oops,6],[E.up,lapB,10],[E.walk0+10,plead,14],[E.walk0+30,sadB,16],
      [B.twist,happy,1],[E.offer-16,hide,10],[E.offer,offer2,10],[E.laugh+10,laughH,10]],9);
    const pose=f=>({F,p:safe(P,{...p(f)})});
    const emo=makeEmotionTrack([[0,'fear',{k:0.7}],[E.rw1-2,'happy',{k:0.8}],[E.sn1,'surprised',{fade:4}],[E.back,'fear',{k:0.4}],[B.name,'happy',{k:0.6}],
      [B.anya,'shock',{k:0.6,fade:4}],[B.coffee,'happy',{k:0.4}],[E.knock+4,'shock',{fade:3}],[E.up,'fear',{k:0.6}],[E.walk0+30,'fear',{k:0.55,fade:14}],
      [B.twist,'happy',{fade:10}],[E.laugh,'laugh',{fade:6}]],[50,E.take+24,B.name+40,B.coffee+20,E.walk0+30,B.twist+30,E.offer+10]);
    const ffx=faceFx(fx('sweat',B.anya,B.coffee+10),fx('sweat',E.knock+4,E.up+20),fx('sweat',0,E.rw0));
    out.actors.push({pose,emo,X,F,talk:null,faceFx:ffx});
  }

  // ---------- Аня: seated right, faces −x (toward him) ----------
  { const {P,M}=actors[1], A=P.LUA+P.LLA, XA=ANYA_X;
    const st=(o={})=>mk(P,-1,{x:XA,hipY:SEAT,lean:0.04,tilt:0,fl:[0.25,0,0],fr:[0.2,0,0],...o});
    const sd=(o={})=>mk(P,-1,{x:ANYA_STAND,lean:-0.02,tilt:-0.06,...o});
    const furious=sd({hl:[0.12,-A*0.62],hr:[0.06,-A*0.82],sq:1.02});                                   // min 11: standing, fists
    const idle   =st({hl:[0.28,-A*0.38],hr:[0.24,-A*0.4]});
    const reach  =st({lean:0.14,hl:[0.4,-A*0.1],hr:[0.24,-A*0.4]});
    const sniff  =st({lean:0.06,tilt:0.06,hl:[0.17,A*0.06],hr:[0.24,-A*0.4]});                          // roses to her nose
    const sneeze=(fs)=>f=>{ const a=sstep(fs-9,fs-1,f)*(1-sstep(fs-1,fs+1,f)), b=sstep(fs-1,fs+1,f)*(1-sstep(fs+4,fs+14,f));
      return st({lean:0.06-0.16*a+0.3*b,tilt:0.06-0.4*a+0.42*b,sq:1+0.04*a-0.07*b,hl:[0.17+0.03*b,A*0.06+0.05*a],hr:[0.24,-A*0.4+0.05*b]}); };
    const push   =st({lean:0.16,tilt:0.02,hl:[0.42,-A*0.08],hr:[0.24,-A*0.4]});
    const cool   =st({lean:-0.02,tilt:-0.04,hl:[0.26,-A*0.4],hr:[0.22,-A*0.42]});
    const cross  =st({lean:-0.08,tilt:-0.14,hl:[0.1,-A*0.44],hr:[0.14,-A*0.38]});                         // arms crossed
    const shock  =st({lean:-0.14,tilt:-0.1,hl:[0.22,-A*0.14],hr:[0.26,-A*0.08],sq:1.04});
    const lookD  =st({lean:0.04,tilt:0.42,hl:[0.2,-A*0.3],hr:[0.24,-A*0.26]});                           // looks down at the stain
    const happy  =st({lean:0.02,tilt:-0.06,hl:[0.28,-A*0.36],hr:[0.24,-A*0.4]});
    const laugh  =f=>st({lean:-0.12+0.04*Math.sin(f*0.85),tilt:-0.22+0.05*Math.sin(f*0.85+0.6),hl:[0.14,A*0.04],hr:[0.26,-A*0.36]});
    const rise   =keys([[E.up,lookD],[E.up+12,sd({lean:0.12,tilt:0.1,hl:[0.12,-A*0.62],hr:[0.06,-A*0.82]}),'eio'],[E.up+20,furious,'out']]);
    const exitW  =walk(P,M,E.walk0,E.walk1,ANYA_STAND,EXIT_X,'confident');
    const seated=seq([[0,idle],[E.give,reach,10],[E.take+4,sniff,10],[E.sn1-12,sneeze(E.sn1),2],[E.sn2-12,sneeze(E.sn2),2],[E.back-8,push,8],[E.back+8,cool,10],
      [E.olya1+4,cool],[B.anya-6,cross,8],[B.coffee,cross],[E.splash+1,shock,3],[E.look,lookD,8]],9);
    const present=seq([[B.twist,happy],[E.laugh,laugh,8],[E.sn3-12,sneeze(E.sn3),4]],8);
    const pose=f=>{
      if(f<E.rw1-2) return {F:-1,p:safe(P,{...furious})};                         // flash-forward tableau
      if(f<E.up) return {F:-1,p:safe(P,{...seated(f)})};
      if(f<E.walk0) return {F:-1,p:safe(P,{...rise(f)})};
      if(f<B.twist) return {F:1,p:safe(P,{...exitW(f)})};                          // turns away and walks out
      return {F:-1,p:safe(P,{...present(f)})}; };
    const emo=makeEmotionTrack([[0,'rage',{k:0.85}],[E.rw1-2,'neutral'],[E.take,'happy',{k:0.9}],[E.sn1-10,'surprised',{k:0.5,fade:4}],[E.back,'angry',{k:0.35}],
      [E.olya1+6,'angry',{k:0.6}],[B.anya-4,'angry',{k:0.85}],[E.splash+1,'shock',{fade:3}],[E.look+6,'rage',{k:0.7}],[E.walk0,'rage',{k:0.85}],
      [B.twist,'happy'],[E.laugh,'laugh',{fade:5}],[E.sn3-10,'surprised',{k:0.5,fade:4}],[E.sn3+8,'laugh',{fade:8}]],
      [70,E.take+30,B.name+30,B.coffee+40,B.twist+20,E.offer+4]);
    const talk=talkTrack(T,['anya','payoff']);
    const ffx=faceFx(fx('steam',0,E.rw0),fx('red_face',B.anya-4,B.coffee+10,{k:0.7}),fx('steam',E.look+6,E.walk1),fx('hearts',B.twist+18,B.twist+70),fx('blush',E.offer+6,B.end));
    out.actors.push({pose,emo,X:XA,F:-1,talk,faceFx:ffx});
  }
  const K=new Set(TL.keys);
  [8,E.rw0+6,E.take+8,E.sn1+2,E.back+4,E.olya1+10,E.olya2+10,B.anya+14,E.knock+2,E.splash+6,E.look+10,E.up+16,E.walk0+30,B.twist+30,E.offer+12,E.laugh+20,E.sn3+2,B.end-4].forEach(k=>K.add(k));
  out.KEYF=[...K].filter(k=>k>=0&&k<TL.TOTAL).sort((a,b)=>a-b);
  return out;
}
