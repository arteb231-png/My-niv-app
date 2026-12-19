// scene/nomer/story.js — «Вона видалила його номер, але не його фото…» (room at dusk, 1 actor: Вона).
// Voice-first: every beat comes from out/nomer_vo_timing.json (ElevenLabs, Леонід Поліщук).
// hook (deletes the contact, stops on the sea photo) → silence (phone face-down, looks at the window)
// → msg (3 a.m. buzz, notification) → type (writes «Навіщо ти повернувся?» and erases it, three times)
// → send (one tap) → ask (freeze on her hand above the screen).
import { mk, keys, blend, safe, makeEmotionTrack } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';
import { sstep } from '../../rig/anim.js';

export const PLAN=[{id:'hook',from:'hook'},{id:'silence',from:'silence'},{id:'msg',from:'msg'},{id:'type',from:'type'},{id:'send',from:'send'},{id:'ask',from:'ask'}];

// piecewise pose track: [[startFrame, poseFn], ...], each blended in over bl frames (eased)
function seq(list0,bl=8){ const list=list0.map(([f0,p])=>[f0,typeof p==='function'?p:()=>p]); return f=>{ let i=0; while(i+1<list.length && f>=list[i+1][0]) i++; const cur=list[i][1];
  if(i>0 && f<list[i][0]+bl){ const prev=list[i-1][1]; return blend(prev,cur,list[i][0],list[i][0]+bl,'eio')(f); } return cur(f); }; }

export const CHAIR={x:-0.75, z:-1.6, seat:0.465};
export const TABLE_PHONE=[-0.22,0.775,-1.58];     // where the phone lies face-down on the table
export const WINDOW=[-1.4,2.05,-3.45];

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.12});
  const S=k=>TL.shot(k)||{f0:0,f1:TL.TOTAL};
  const W=(id,w,o=0)=>Math.round(TL.word(id,w,o));
  const B={hook:S('hook').f0, silence:S('silence').f0, msg:S('msg').f0, type:S('type').f0, send:S('send').f0, ask:S('ask').f0, end:TL.TOTAL};

  // story moments pinned to word onsets
  const E={};
  E.delTap=W('hook','видалила')+12;          // thumb taps «Видалити»
  E.gallery=W('hook','номер')+14;            // swipes through the photos
  E.photo=W('hook','фото');                  // stops on the sea photo
  E.put0=B.silence+2;  E.put1=E.put0+22;     // lays the phone face-down on the table
  E.look=E.put1+16;                          // turns to the window
  E.buzz=W('msg','Аж');                      // screen flares, vibration
  E.turn=E.buzz+6;                           // head snaps to the phone
  E.reach0=W('msg','третій')-4; E.pick=E.reach0+18;  E.lift=E.pick+18;   // picks it up and lifts it
  E.notif=W('msg','повідомлення');           // the notification slides in
  E.type0=B.type+6;                          // typing starts
  E.tap=W('send','дотик')+2;                 // presses «Надіслати»
  E.freeze=W('send','вибором')+18;           // the picture freezes on her hand above the screen
  // three type/erase cycles between type0 and the send line
  const span=B.send-6-E.type0; E.cycles=[0,1,2].map(i=>{ const c0=E.type0+Math.round(span*i/3), c1=E.type0+Math.round(span*(i+1)/3);
    return {t0:c0, t1:c0+Math.round((c1-c0)*0.58), e0:c0+Math.round((c1-c0)*0.68), e1:c0+Math.round((c1-c0)*0.92)}; });

  const out={TL,B,E,TOTAL:TL.TOTAL,actors:[]};
  { const {P}=actors[0], F=1, X=CHAIR.x, A=P.LUA+P.LLA;
    const st=(o={})=>mk(P,F,{x:X,hipY:CHAIR.seat+0.02,lean:0.04,tilt:0.0,fl:[0.27,0,0],fr:[0.22,0,0],...o});
    const read   =st({lean:0.1, tilt:0.2,  hl:[0.24,-A*0.12], hr:[0.2,-A*0.2]});                 // phone in front of her, eyes down
    const thumb  =f=>{ const k=sstep(E.delTap-6,E.delTap,f)*(1-sstep(E.delTap+2,E.delTap+8,f)); return st({lean:0.1,tilt:0.2,hl:[0.24,-A*0.12],hr:[0.25-0.03*k,-A*0.14+0.03*k]}); };
    const swipe  =f=>{ const u=sstep(E.gallery,E.photo,f), s=Math.sin(u*Math.PI*3)*(1-u); return st({lean:0.1,tilt:0.2,hl:[0.24,-A*0.12],hr:[0.24+0.04*s,-A*0.16]}); };
    const stare  =st({lean:0.06,tilt:0.24, hl:[0.22,-A*0.14], hr:[0.12,-A*0.4]});                // frozen on the photo
    const reach  =st({lean:0.22,tilt:0.12, hl:[0.4,-A*0.32], hr:[0.12,-A*0.45]});                // hand on the table
    const sitBack=st({lean:-0.02,tilt:0.08,hl:[0.16,-A*0.5], hr:[0.1,-A*0.55]});
    const window_=st({lean:-0.06,tilt:-0.22,hl:[0.15,-A*0.52],hr:[0.1,-A*0.56],lookAt:WINDOW});  // looks up at the window
    const startle=st({lean:0.02,tilt:0.1,  hl:[0.2,-A*0.38],  hr:[0.12,-A*0.5], sq:1.03});
    const grab   =st({lean:0.24,tilt:0.12, hl:[0.4,-A*0.32],  hr:[0.12,-A*0.45]});
    const typing =f=>{ const tp=0.5-0.5*Math.cos(2*Math.PI*(f-E.type0)/14);                        // thumbs at ~2 Hz, eased (no cusp)
      const er=E.cycles.some(c=>f>=c.e0&&f<c.e1);
      return st({lean:0.12,tilt:0.22,hl:[0.24,-A*0.12],hr:[0.22+0.012*tp,-A*0.15+(er?0.02:0.012)*tp]}); };
    const hover  =st({lean:0.12,tilt:0.24, hl:[0.24,-A*0.12], hr:[0.25,-A*0.06]});              // thumb lifted above «Надіслати»
    const press  =f=>{ const k=sstep(E.tap-5,E.tap,f)*(1-sstep(E.tap+3,E.tap+12,f)); return st({lean:0.12,tilt:0.24,hl:[0.24,-A*0.12],hr:[0.25,-A*0.06-0.045*k]}); };
    const after  =st({lean:0.1, tilt:0.2,  hl:[0.24,-A*0.12], hr:[0.25,-A*0.03]});              // hand stays above the screen

    const p=seq([[0,read],[E.delTap-10,thumb],[E.gallery-4,swipe],[E.photo,stare],
      [E.put0,reach],[E.put1,sitBack],[E.look,window_],
      [E.turn,startle],[E.reach0,grab],[E.pick+4,read],
      [B.type,typing],[E.tap-14,hover],[E.tap-5,press],[E.tap+12,after]],9);
    const pose=f=>({F,p:safe(P,{...p(Math.min(f,E.freeze))})});
    const emo=makeEmotionTrack([[0,'neutral'],[E.photo-6,'cry',{k:0.55,fade:14}],[E.put1,'cry',{k:0.32,fade:20}],
      [E.turn,'surprise',{fade:4}],[E.notif,'shock',{k:0.8,fade:6}],[B.type,'fear',{k:0.4}],[E.cycles[1].e0,'angry',{k:0.35}],[E.cycles[2].t0,'cry',{k:0.35}],
      [E.tap-10,'fear',{k:0.3,fade:10}],[E.tap+8,'cry',{k:0.3,fade:14}]],[60,E.look+40,E.pick+30,B.type+70]);
    out.actors.push({pose, emo, X, F, talk:null, faceFx:null});
  }
  const K=new Set(TL.keys);
  [E.delTap+8,E.photo+10,E.put0+12,E.look+30,E.buzz+8,E.notif+10,E.cycles[0].t1,E.cycles[1].e0+4,E.tap+4,E.freeze+30,B.end-6].forEach(k=>K.add(k));
  out.KEYF=[...K].filter(k=>k>=0&&k<TL.TOTAL).sort((a,b)=>a-b);
  return out;
}
