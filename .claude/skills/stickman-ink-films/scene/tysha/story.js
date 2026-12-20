// scene/tysha/story.js — «Від тиші до іскри» (park, evening; 0 = вона, 1 = він). Voice-first: out/tysha_vo_timing.json.
// Одна лавка, чотири часи, задом наперед: 2026 (тиша, телефони) → 2025 (сварка) → 2023 (освідчення) → 2021 (перша зустріч:
// так само мовчать на різних краях, але погляди іскрять) → швидко вперед до 2026: він сам посувається й простягає руку.
import { mk, keys, blend, safe, makeEmotionTrack, gesture, talkTrack, fx, faceFx } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';

const IDS=['hook','rewind','fight','she1','he1','propose','yes','meet','same','spark','loop'];
export const PLAN=IDS.map(id=>({id,from:id}));
export const BENCH={x:0, z:-0.27, seat:0.36, len:1.5};
export const XS=-0.52, XH=0.52;                       // far ends of the bench (world x)
export const HEAD_Y=1.0;                              // seated head height (approx., for lookAt)

// piecewise pose track: [[startFrame, poseFn, blendFrames?], ...]; blend 0 = hard switch (used on the time-jump cuts)
function seq(list,bl=7){ return f=>{ let i=0; while(i+1<list.length && f>=list[i+1][0]) i++; const cur=list[i][1], b=list[i][2]??bl;
  if(i>0 && b>0 && f<list[i][0]+b){ const prev=list[i-1][1]; return blend(prev,cur,list[i][0],list[i][0]+b,'eout')(f); } return cur(f); }; }

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.12});
  const S=k=>TL.shot(k)||{f0:0,f1:TL.TOTAL};
  const B={}; IDS.forEach(k=>B[k]=S(k).f0); B.end=TL.TOTAL;
  const W=(id,w,o=0)=>TL.word(id,w,o);
  const E={
    NAZAD:W('rewind','назад'), SVARKA:W('fight','сварка'), VZAG:W('she1','взагалі'), CHUESH:W('she1','чуєш'), UGU:W('he1','Угу'),
    KOLINO:W('propose','коліно'), TAK:W('yes','Так'), VPERSHE:W('meet','вперше'), KRAYAH:W('same','краях'), MOVCH:W('same','мовчали'),
    TYSHA:W('spark','тиша'), ISKR:W('spark','іскрила'), LAVTSI:W('loop','лавці'), PROST:W('loop','простягає'), RUKU:W('loop','руку'),
  };
  // eras (hard cuts in main.js land on these frames)
  E.FIGHT=B.fight; E.PROP=B.propose; E.MEET=B.meet; E.NOW=B.loop;
  E.SLIDE0=E.LAVTSI+4; E.SLIDE1=E.PROST+2; E.REACH=E.PROST+4; E.TOUCH=E.RUKU+2;
  const out={TL, B, E, TOTAL:TL.TOTAL, actors:[]};
  const SEAT=BENCH.seat+0.035;
  const headOf=x=>[x,HEAD_Y,0.02];

  // ---------- 0: вона (faces right) ----------
  { const {P,M}=actors[0], F=1, A=P.LUA+P.LLA, k=(P.LTH+P.LSH)/0.535;
    const sit=(o={})=>mk(P,F,{x:XS,hipY:SEAT,lean:-0.03,tilt:-0.02,fl:[0.27*k,0,0],fr:[0.21*k,0,0],hl:[0.2,-A*0.55],hr:[0.13,-A*0.6],...o});
    const phone=f=>sit({lean:0.07,tilt:0.16,hl:[0.15,-A*0.45],hr:[0.2,-A*0.36]});                        // head down in the glowing phone
    const XF=-0.12;                                                                                       // 2025: stands in front of the bench
    const st=(o={})=>mk(P,F,{x:XF,...o});
    const stomp=gesture('angry_stomp',P,M,F,XF,E.FIGHT,E.SVARKA+24);
    const hips=f=>st({lean:0.14,tilt:0.04,hl:[-0.03,-A*0.55],hr:[0.0,-A*0.58],lookAt:headOf(XH)});        // «Ти мене взагалі чуєш?!» — leans in, hands on hips
    const point=gesture('point',P,M,F,XF,E.CHUESH-3,E.UGU-2);
    const frozen=f=>st({lean:-0.06,tilt:0.02,sq:0.98,hl:[0.04,-A*0.9],hr:[0.02,-A*0.92],lookAt:headOf(XH)});  // «Угу.» — she freezes
    const XP=-0.38;                                                                                       // 2023: sits closer, he kneels
    const sitP=(o={})=>mk(P,F,{x:XP,hipY:SEAT,lean:-0.03,tilt:-0.02,fl:[0.27*k,0,0],fr:[0.21*k,0,0],hl:[0.2,-A*0.55],hr:[0.13,-A*0.6],...o});
    const gasp=f=>sitP({lean:-0.08,tilt:-0.06,hl:[0.1,A*0.18],hr:[0.13,A*0.2],lookAt:[0.12,0.75,0.05]}); // hands to cheeks
    const jump=gesture('jump',P,M,F,XP,E.TAK-4,E.TAK+18);
    const cheer=gesture('cheer',P,M,F,XP,E.TAK+18,E.MEET);
    const book=f=>sit({lean:0.05,tilt:0.12,hl:[0.2,-A*0.4],hr:[0.24,-A*0.42]});                        // 2021: reads a book
    const glance=f=>sit({lean:0.03,tilt:0.04,hl:[0.2,-A*0.42],hr:[0.24,-A*0.44],lookAt:headOf(XH)});      // peeks over the book
    const shy=f=>sit({lean:0.06,tilt:0.1,hl:[0.18,-A*0.46],hr:[0.22,-A*0.48],lookAt:[XS+0.3,0.6,0.2]});    // looks away
    const meetEyes=f=>sit({lean:-0.02,tilt:-0.04,hl:[0.18,-A*0.5],hr:[0.2,-A*0.55],lookAt:headOf(XH)});
    const lookUp=f=>sit({lean:0.0,tilt:-0.02,hl:[0.15,-A*0.48],hr:[0.2,-A*0.4],lookAt:headOf(0.0)});
    const reach=f=>sit({lean:0.06,tilt:-0.04,hl:[0.33,-A*0.36],hr:[0.2,-A*0.42],lookAt:headOf(0.0)});
    const G1=E.KRAYAH+12, G2=E.MOVCH-6, G3=E.MOVCH+18;   // shy glance choreography in 2021
    const p=seq([[0,phone],[E.FIGHT,stomp,0],[E.VZAG-6,hips],[E.CHUESH-3,point],[E.UGU+2,frozen,4],
      [E.PROP,sitP,0],[E.KOLINO-6,gasp],[E.TAK-4,jump,3],[E.TAK+18,cheer,4],
      [E.MEET,book,0],[G1,glance],[G2,shy],[G3,glance],[E.TYSHA-8,meetEyes],
      [E.NOW,phone,0],[E.SLIDE1-4,lookUp],[E.RUKU-8,reach]]);
    const emo=makeEmotionTrack([[0,'sad',{k:0.55}],[E.FIGHT,'angry'],[E.CHUESH,'rage',{k:0.8}],[E.UGU+3,'shock',{fade:4}],
      [E.PROP,'neutral'],[E.KOLINO-4,'surprised'],[E.TAK-4,'joy'],
      [E.MEET,'neutral'],[G1,'happy',{k:0.5}],[G2,'neutral'],[G3,'happy',{k:0.6}],[E.ISKR,'joy',{k:0.8}],
      [E.NOW,'sad',{k:0.55}],[E.SLIDE1-4,'surprised',{k:0.7}],[E.RUKU,'happy']],[50,E.FIGHT+30,E.PROP+20,E.MEET+40,E.MOVCH+40,E.NOW+20]);
    const talk=talkTrack(T,{speaker:'she'});
    const ffx=faceFx(fx('steam',E.VZAG,E.UGU+26), fx('red_face',E.CHUESH,E.PROP-1), fx('hearts',E.TAK+2,E.MEET-1),
      fx('blush',E.ISKR,E.NOW-1), fx('hearts',E.ISKR+4,E.NOW-1), fx('blush',E.TOUCH,B.end));
    out.actors.push({pose:f=>({F,p:safe(P,{...p(f)})}), emo, F, talk, faceFx:ffx});
  }
  // ---------- 1: він (faces left) ----------
  { const {P,M}=actors[1], F=-1, A=P.LUA+P.LLA, k=(P.LTH+P.LSH)/0.535;
    const sitAt=(x,o={})=>mk(P,F,{x,hipY:SEAT,lean:-0.03,tilt:-0.02,fl:[0.27*k,0,0],fr:[0.21*k,0,0],hl:[0.2,-A*0.55],hr:[0.13,-A*0.6],...o});
    const sit=(o={})=>sitAt(XH,o);
    const phone=f=>sit({lean:0.08,tilt:0.18,hl:[0.15,-A*0.45],hr:[0.2,-A*0.36]});
    const nod=f=>{ const u=Math.max(0,Math.sin((f-E.UGU)*0.55))*Math.exp(-Math.max(0,f-E.UGU)/14); return sit({lean:0.08,tilt:0.18+0.12*u,hl:[0.15,-A*0.45],hr:[0.2,-A*0.36]}); };
    const XK=0.14;                                                                                       // 2023: kneels before her
    const kneel=(o={})=>mk(P,F,{x:XK,hipY:0.42,lean:0.02,tilt:-0.06,fl:[0.24*k,0,0],fr:[-0.2*k,0.0,0],hl:[0.12,-A*0.5],hr:[0.3,-A*0.25],lookAt:headOf(-0.38),...o});
    const kneelIn=f=>kneel({hr:[0.18,-A*0.55]});
    const offer=f=>kneel();                                                                              // the ring box held out
    const happy=f=>kneel({lean:-0.06,tilt:-0.1,hl:[0.26,A*0.1],hr:[0.3,A*0.05]});
    const cup=f=>sit({lean:0.02,tilt:0.04,hl:[0.18,-A*0.5],hr:[0.2,-A*0.38],lookAt:[XH-0.6,0.7,0.6]});   // 2021: coffee, looks into the park
    const glance=f=>sit({lean:0.0,tilt:0.0,hl:[0.18,-A*0.5],hr:[0.2,-A*0.38],lookAt:headOf(XS)});
    const away=f=>sit({lean:0.04,tilt:0.08,hl:[0.18,-A*0.5],hr:[0.2,-A*0.38],lookAt:[XH+0.2,0.5,0.4]});
    const XN=0.1;                                                                                       // 2026: slides to the middle
    const slide=keys([[E.SLIDE0,sit({lean:0.02,tilt:0.0,hl:[0.12,-A*0.7],hr:[0.1,-A*0.72],lookAt:headOf(XS)})],
      [E.SLIDE1,sitAt(XN,{lean:0.06,tilt:0.0,hl:[0.12,-A*0.7],hr:[0.1,-A*0.72],lookAt:headOf(XS)}),'io']]);
    const putAway=f=>sit({lean:0.03,tilt:0.04,hl:[0.12,-A*0.72],hr:[0.06,-A*0.82],lookAt:headOf(XS)});
    const reach=f=>sitAt(XN,{lean:0.08,tilt:-0.04,hl:[0.12,-A*0.7],hr:[0.33,-A*0.36],lookAt:headOf(XS)});
    const G1=E.KRAYAH+4, G2=E.KRAYAH+30, G3=E.MOVCH+8;
    const p=seq([[0,phone],[E.FIGHT,phone,0],[E.UGU-4,nod,3],[E.UGU+30,phone],
      [E.PROP,kneelIn,0],[E.KOLINO-2,offer],[E.TAK+6,happy],
      [E.MEET,cup,0],[G1,glance],[G2,away],[G3,glance],[E.TYSHA-8,glance],
      [E.NOW,phone,0],[E.LAVTSI-4,putAway],[E.SLIDE0,slide,2],[E.REACH,reach,8]]);
    const emo=makeEmotionTrack([[0,'sad',{k:0.5}],[E.FIGHT,'neutral'],[E.UGU-2,'smug',{k:0.4}],
      [E.PROP,'scared',{k:0.6}],[E.KOLINO,'happy',{k:0.7}],[E.TAK+2,'joy'],
      [E.MEET,'neutral'],[G1,'happy',{k:0.55}],[G2,'neutral'],[G3,'happy',{k:0.6}],[E.ISKR,'joy',{k:0.8}],
      [E.NOW,'sad',{k:0.5}],[E.LAVTSI-4,'neutral'],[E.SLIDE1,'happy',{k:0.8}]],[40,E.FIGHT+20,E.PROP+30,E.MEET+50,E.NOW+30]);
    const talk=talkTrack(T,{speaker:'he'});
    const ffx=faceFx(fx('sweat',E.PROP,E.TAK), fx('blush',E.ISKR,E.NOW-1), fx('sparks',E.ISKR,E.ISKR+30), fx('hearts',E.TOUCH+4,B.end));
    out.actors.push({pose:f=>({F,p:safe(P,{...p(f)})}), emo, F, talk, faceFx:ffx});
  }
  const K=new Set(TL.keys);
  [E.SVARKA+8,E.UGU+6,E.KOLINO+6,E.TAK+10,E.MOVCH+20,E.ISKR+6,E.SLIDE1,E.TOUCH+6,B.end-6].forEach(k=>K.add(Math.round(k)));
  out.KEYF=[...K].filter(k=>k>=0&&k<TL.TOTAL).sort((a,b)=>a-b);
  return out;
}
