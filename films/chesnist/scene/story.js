// scene/chesnist/story.js — «Таймер чесності» (office, 2 actors: 0 Тарас, 1 бос). Voice-first: every beat comes from out/chesnist_vo_timing.json.
// HOOK (Тарас під табло «ЧЕСНІСТЬ 100», нервує) → rule («мінус тридцять», бос заходить) → ask/lie ×3 (100→70→40→10)
// → honest («проспав», табло злітає до 100) → TWIST boss («премія!») → reveal (над босом опускається табло «0», дзвонить) → loop.
import { mk, walker, blend, safe, makeEmotionTrack, gesture, talkTrack, fx, faceFx } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';

const IDS=['hook','rule','ask1','lie1','ask2','lie2','ask3','lie3','honest','boss','reveal','loop'];
export const PLAN=IDS.map(id=>({id,from:id}));
export const XT=-0.45, XB=0.45;                         // Тарас, бос (world x)
export const BOARD_Y=1.68;                              // board centre height (above the heads)

// piecewise pose track: [[startFrame, poseFn], ...] with a short eased blend at each change
function seq(list,bl=7){ return f=>{ let i=0; while(i+1<list.length && f>=list[i+1][0]) i++; const cur=list[i][1];
  if(i>0 && f<list[i][0]+bl){ const prev=list[i-1][1]; return blend(prev,cur,list[i][0],list[i][0]+bl,'eout')(f); } return cur(f); }; }

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.12});
  const S=k=>TL.shot(k)||{f0:0,f1:TL.TOTAL};
  const B={}; IDS.forEach(k=>B[k]=S(k).f0); B.end=TL.TOTAL;
  const W=(id,w,o=0)=>TL.word(id,w,o);
  // story moments pinned to word onsets («слово = кадр»)
  const E={
    MINUS:W('rule','мінус'), THIRTY:W('rule','тридцять'),
    LIE1:W('lie1','Майже'), LIE2:W('lie2','Пробки'), LIE3:W('lie3','Дуже'),
    CHESNO:W('honest','Чесно'), SLEPT:W('honest','проспав'),
    BRAVO:W('boss','Молодець'), PREMIA:W('boss','премія'),
    NAD:W('reveal','Над'), TIMER2:W('reveal','таймер'), ZERO:W('reveal','Нуль'),
    TIE:W('ask3','краватка'), REPORT:W('ask1','Звіт'), LATE:W('ask2','запізнився'),
  };
  // the board reacts a few frames after the lie is spoken (cause → effect)
  E.DROP1=E.LIE1+10; E.DROP2=E.LIE2+10; E.DROP3=E.LIE3+10; E.RISE=E.SLEPT+8;
  E.BOSSDROP=E.NAD+2;                       // boss board starts to descend on «Над босом»
  const out={TL, B, E, TOTAL:TL.TOTAL, actors:[]};
  const boardT=[XT,BOARD_Y,-0.06], boardB=[XB,BOARD_Y,-0.01];

  // ---------- 0: Тарас (faces right) ----------
  { const {P,M}=actors[0], F=1, X=XT, A=P.LUA+P.LLA;
    const st=(o={})=>mk(P,F,{x:X,...o});
    const nervous=f=>{ const s=Math.sin(f*0.9)*0.5+Math.sin(f*1.7)*0.5; return st({lean:-0.04,tilt:0.06,sq:0.97,hl:[0.05+0.006*s,-A*0.72],hr:[0.03,-A*0.78],lookAt:boardT}); };
    const watch=f=>st({lean:-0.02,tilt:-0.02,hl:[0.08,-A*0.8],hr:[0.0,-A*0.88]});                      // listens to the boss
    const grin=f=>st({lean:0.04,tilt:-0.08,hl:[0.22,-A*0.22],hr:[0.16,-A*0.32]});                      // «Майже!» — open palms
    const lookUp=f=>st({lean:-0.06,tilt:0.0,hl:[0.06,-A*0.75],hr:[0.02,-A*0.8],lookAt:boardT});
    const shrug=gesture('shrug',P,M,F,X,E.LIE2-4,E.LIE2+26);
    const thumb=f=>st({lean:-0.03,tilt:-0.1,hl:[0.22,A*0.32],hr:[0.0,-A*0.85]});                       // «Дуже!» — thumb up
    const steam=f=>st({lean:0.08,tilt:0.1,sq:0.95,hl:[0.1,-A*0.55],hr:[0.06,-A*0.6],lookAt:boardT});
    const slump=f=>st({lean:0.2,tilt:0.24,sq:0.94,hl:[0.02,-A*0.96],hr:[-0.02,-A*0.96]});                // «Чесно? …» — confession
    const cheer=gesture('cheer',P,M,F,X,E.RISE,E.RISE+30);
    const proud=f=>st({lean:-0.04,tilt:-0.06,hl:[0.12,-A*0.5],hr:[0.1,-A*0.55]});
    const lookBoss=f=>st({lean:-0.05,tilt:-0.02,hl:[0.1,-A*0.6],hr:[0.06,-A*0.65],lookAt:boardB});
    const smug=f=>st({lean:-0.05,tilt:-0.06,hl:[0.13,-A*0.48],hr:[0.11,-A*0.52],facing:'front',lookAtCamera:true});
    const p=seq([[0,nervous],[B.rule+10,watch],[E.LIE1-3,grin],[E.DROP1+2,lookUp],[B.ask2,watch],[E.LIE2-4,shrug],[E.LIE2+26,lookUp],[B.ask3,watch],
      [E.LIE3-3,thumb],[E.DROP3+4,steam],[B.honest,slump],[E.RISE,cheer],[E.RISE+30,proud],[E.NAD,lookBoss],[B.loop+8,smug]]);
    const emo=makeEmotionTrack([[0,'fear'],[B.rule+10,'neutral'],[B.ask1,'fear',{k:0.6}],[E.LIE1-3,'happy'],[E.DROP1+2,'surprise'],[B.ask2,'fear',{k:0.7}],
      [E.LIE2-4,'smug'],[E.DROP2+2,'shock'],[B.ask3,'neutral'],[E.LIE3-3,'happy'],[E.DROP3+2,'fear'],[B.honest,'sad'],[E.RISE,'joy'],[E.RISE+34,'happy'],
      [B.boss,'happy'],[E.NAD+4,'surprise'],[E.ZERO+6,'laugh',{fade:6}],[B.loop+8,'smug']],[40,B.ask2+20,B.honest+40,B.reveal+50]);
    const talk=talkTrack(T,{speaker:'taras'});
    const ffx=faceFx(fx('sweat',0,B.rule+20), fx('sweat',E.DROP2,E.DROP2+50), fx('steam',E.DROP3,E.DROP3+40), fx('red_face',E.DROP3,E.DROP3+45), fx('sparks',E.RISE,E.RISE+30));
    out.actors.push({pose:f=>({F,p:safe(P,{...p(f)})}), emo, X, F, talk, faceFx:ffx, vis:()=>true});
  }
  // ---------- 1: бос (faces left) ----------
  { const {P,M}=actors[1], F=-1, X=XB, A=P.LUA+P.LLA;
    const st=(o={})=>mk(P,F,{x:X,...o});
    const X0=2.1, IN0=B.rule-4, IN1=Math.min(E.THIRTY+6,B.ask1-4);
    const walk=walker(P,M,IN0,IN1,F*X0,F*X,22,{lean:0.08});
    const stand=f=>st({lean:0.04,hl:[0.1,-A*0.7],hr:[0.06,-A*0.75]});
    const point=gesture('point',P,M,F,X,E.REPORT-4,E.REPORT+24);
    const tap=f=>{ const k=Math.max(0,Math.sin((f-E.LATE)*0.45)); return st({lean:0.06,tilt:0.06,hl:[0.15,-A*0.42+0.03*k],hr:[0.2,-A*0.5]}); };  // taps the wrist watch
    const preen=f=>st({lean:-0.12,tilt:-0.16,sq:1.04,hl:[0.06,-A*0.5],hr:[0.03,-A*0.55]});              // «Гарна в мене краватка?» — chest out
    const pleased=f=>st({lean:-0.06,tilt:-0.08,hl:[0.12,-A*0.62],hr:[0.06,-A*0.7]});
    const arms=f=>st({lean:-0.08,tilt:-0.12,hl:[0.24,A*0.15],hr:[0.12,A*0.25]});                       // «Молодець!»
    const offer=f=>st({lean:0.06,tilt:-0.04,hl:[0.3,-A*0.18],hr:[0.06,-A*0.7]});                      // «…премія!» — money held out
    const lookUp=f=>st({lean:-0.1,tilt:-0.02,hl:[0.28,-A*0.22],hr:[0.06,-A*0.72],lookAt:boardB});
    const scared=gesture('scared',P,M,F,X,E.ZERO-2,E.ZERO+26);
    const hide=gesture('facepalm',P,M,F,X,B.loop+4,B.loop+40);
    const p=seq([[0,walk],[IN1,stand],[E.REPORT-4,point],[E.REPORT+24,stand],[B.ask2,tap],[B.lie2,stand],[B.ask3,preen],[B.lie3+12,pleased],
      [B.honest,stand],[B.boss,arms],[E.PREMIA-6,offer],[E.BOSSDROP+6,lookUp],[E.ZERO-2,scared],[B.loop+4,hide]]);
    const emo=makeEmotionTrack([[0,'neutral'],[B.ask1,'angry',{k:0.8}],[E.DROP1,'smug',{k:0.6}],[B.ask2,'angry'],[B.ask3,'smug'],[E.LIE3,'joy'],
      [B.honest+10,'surprise'],[B.boss,'happy'],[E.PREMIA,'joy'],[E.BOSSDROP+12,'surprise'],[E.ZERO,'shock',{fade:4}],[B.loop+6,'sad']],[30,B.ask3+10,B.honest+30,B.loop+40]);
    const talk=talkTrack(T,{speaker:'boss'});
    const ffx=faceFx(fx('sweat',E.ZERO,B.end), fx('exclamation',E.ZERO+2,E.ZERO+34), fx('red_face',B.loop,B.end));
    out.actors.push({pose:f=>({F,p:safe(P,{...p(f)})}), emo, X, F, talk, faceFx:ffx, vis:f=>f>=IN0-2, IN0, IN1});
  }
  const K=new Set(TL.keys);
  [E.DROP1+8,E.DROP2+8,E.DROP3+8,E.RISE+12,E.PREMIA+4,E.BOSSDROP+14,E.ZERO+8,B.end-6].forEach(k=>K.add(Math.round(k)));
  out.KEYF=[...K].filter(k=>k>=0&&k<TL.TOTAL).sort((a,b)=>a-b);
  return out;
}
