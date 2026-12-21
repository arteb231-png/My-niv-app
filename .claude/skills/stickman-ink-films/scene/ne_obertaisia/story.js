// scene/ne_obertaisia/story.js — «Не обертайся» (bus). Voice-first: every beat lands on a measured word onset (TL.word).
// Cast: 0 hero (seat x=0.8, faces +x = the way the bus drives), 1 granny_curl (seat x=-0.8, right behind him, hidden behind a newspaper),
//       2 wife = «жінка з парасолькою» (stands in the aisle, faces -x), 3 vusatyi (stands by the pole with a coffee, faces -x).
// Pose x is WORLD x (mk: hip = F*o.x in local coords). The bus drives +x: on the brake everybody lurches +x.
import { mk, keys, blend, safe, makeEmotionTrack, talkTrack, fx, faceFx } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';
import { EASE } from '../../engine/motion.js';

export const PLAN=['hook','who','sneeze','brake','coffee','want','next','bread','turn','granny','explain','why','curlers','loop'].map((id,i)=>({id,from:i}));
export const X={hero:0.8, granny:-0.8, wife:2.05, vus:3.35};
export const Z=[-0.86,-0.86,-0.12,0.02];
const SEAT=0.56;

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.15});
  const W=(id,w,o=0)=>Math.round(TL.word(id,w))+o;
  const TOTAL=TL.TOTAL;
  // ---- beats (frames) ----
  const B={
    hookMsg:W('hook','Не'), who:W('who','Хто'), woman:W('sneeze','Жінка'), achoo:W('sneeze','чхне')+26,
    driver:W('brake','Водій'), brake:W('brake','загальмує')+30, vus:W('coffee','вусатий'), drop:W('coffee','каву')+22,
    want:W('want','Чого'), next:W('next','Вийди'), bread:W('bread','хліба'), turn:W('turn','обернувся'), gr:W('granny','Онучку'),
    thirty:W('granny','тридцять'), poplar:W('explain','тополі'), pit:W('explain','яма'), cup2:W('explain','цей'), kava:W('explain','кавою'),
    why:W('why','обертатися'), curl:W('curlers','бігуді'), loop:W('loop','вусатому'), last:W('loop','обертайся',-4), end:TOTAL };
  B.reveal=B.turn+22;                       // the newspaper comes down
  B.bump=B.pit+8;                           // the wheel finds the pothole right after «яма»
  const out={TL,B,KEYF:TL.keys,TOTAL,actors:[]};
  const lurch=f=>{ if(f<B.brake) return 0; const u=f-B.brake; return u<7?EASE.out(u/7):Math.max(0,1-EASE.inOut(Math.min(1,(u-7)/26))); };
  const hop=f=>{ const u=f-B.bump; if(u<0||u>16) return 0; return Math.sin(Math.PI*u/16)*Math.exp(-u/10); };
  const post=(F,pp,f,o={})=>{ // brake lurch (+x world) and the pothole hop, on top of any pose
    const l=lurch(f), L=l*(o.lurch??0.12), H=hop(f)*(o.hop??0.06); if(!L&&!H) return pp;
    const d=F*L, sh=p=>p&&[p[0]+d,p[1]+(o.feetHop?H:0),p[2]||0];
    return {...pp, hip:[pp.hip[0]+d,pp.hip[1]+H], handL:[pp.handL[0]+d,pp.handL[1]+H], handR:[pp.handR[0]+d,pp.handR[1]+H],
      footL:o.slide?sh(pp.footL):pp.footL, footR:o.slide?sh(pp.footR):pp.footR, lean:(pp.lean||0)+(o.leanK??0.25)*l*F}; };

  // ================= 0 HERO =================
  { const {P}=actors[0], A=P.LUA+P.LLA, x=X.hero;
    const sit=(o={})=>mk(P,1,{x,hipY:SEAT,lean:0.02,tilt:0.22,fl:[0.27,0,0],fr:[0.22,0,0],hl:[0.2,-0.2],hr:[0.16,-0.22],...o});
    const phoneLook=sit();                                             // head down into the phone
    const up=sit({tilt:-0.12,lean:-0.06,hl:[0.18,-0.12]});            // «Хто це?» — head up, eyes wide
    const scan=sit({tilt:-0.02,lean:0.02,hl:[0.2,-0.16]});
    const flinch=sit({tilt:-0.18,lean:-0.1,hl:[0.14,-0.02],hr:[0.12,0.02]});
    const typing=sit({tilt:0.26,lean:0.1,hl:[0.22,-0.12],hr:[0.2,-0.1]});
    const huh=sit({tilt:-0.08,lean:-0.02,hl:[0.18,-0.12],hr:[0.06,A*0.55]});      // scratches his head at «хліба»
    const stand=(o={})=>mk(P,-1,{x:x+0.02,lean:0.04,tilt:-0.06,hl:[0.1,-A*0.9],hr:[-0.05,-A*0.92],...o});
    const turned=stand({lean:0.08,tilt:0.12,hl:[0.16,-0.16],hr:[-0.04,-A*0.9]});   // looking down at granny, phone in hand
    const shrug=stand({lean:-0.02,tilt:0.04,hl:[0.26,0.04],hr:[-0.2,0.04],sq:1.03});
    const face=stand({lean:0.0,tilt:0.18,hl:[0.12,A*0.75],hr:[-0.05,-A*0.9]});      // facepalm on «бігуді»
    const Kseat=keys([[0,phoneLook],[B.hookMsg-4,phoneLook],[B.hookMsg+6,flinch,'spring'],[B.who-6,flinch],[B.who+4,up,'eout'],[B.woman-8,up],[B.woman+6,scan,'eio'],
      [B.achoo-2,scan],[B.achoo+5,flinch,'spring'],[B.driver,scan,'eio'],[B.brake-2,scan],[B.vus,scan],[B.drop,scan],[B.drop+5,flinch,'spring'],
      [B.want-8,typing,'eio'],[B.next-4,typing],[B.next+6,phoneLook,'eio'],[B.bread-2,phoneLook],[B.bread+8,huh,'spring'],[B.turn-12,huh]]);
    const getUp=keys([[B.turn-12,sit({tilt:-0.1,lean:0.2,hl:[0.22,-0.05]})],[B.turn-2,stand({lean:0.2,tilt:0.1}),'eout'],[B.turn+12,turned,'spring']]);
    const Kstand=keys([[B.turn+12,turned],[B.why-6,turned],[B.why+4,shrug,'spring'],[B.why+40,shrug],[B.curl-4,turned,'eio'],[B.curl+10,face,'eout'],[B.loop-6,face],[B.loop+10,turned,'eio']]);
    const poseFn=f=> f<B.turn-18 ? Kseat(f) : f<B.turn-12 ? blend(Kseat,getUp,B.turn-18,B.turn-12)(f) : f<B.turn+12 ? getUp(f) : Kstand(f);
    const pose=f=>{ const F=f<B.turn-2?1:-1; const p=poseFn(f); const extra=(f>=B.turn-2&&f<B.turn+5)?{facing:'front'}:{};
      return {F, p:safe(P,post(F,{...p,F,...extra},f,{lurch:0.03,leanK:0.35,hop:0.05}))}; };
    const emo=makeEmotionTrack([[0,'fear'],[B.hookMsg,'scared',{fade:4}],[B.who+10,'fear'],[B.achoo,'surprised',{fade:3}],[B.achoo+30,'fear'],
      [B.brake,'shock',{fade:3}],[B.brake+30,'scared'],[B.drop,'shock',{fade:3}],[B.want-6,'rage'],[B.next,'surprised'],[B.bread+12,'neutral'],
      [B.turn,'scared'],[B.reveal,'shock',{fade:3}],[B.gr+20,'surprised'],[B.why-8,'angry'],[B.curl,'shock',{fade:4}],[B.curl+24,'smug'],[B.loop,'laugh']],
      [40,150,260,370,520,700,800,880,1000,1110]);
    const talk=talkTrack(T,{speaker:'hero'});
    const ffx=faceFx(fx('sweat',B.hookMsg+4,B.who+30),fx('exclamation',B.brake,B.brake+24),fx('sweat',B.want,B.next),fx('question',B.bread+4,B.turn-14),fx('red_face',B.why,B.why+40));
    out.actors.push({pose,emo,talk,faceFx:ffx,X:x,F:1,phone:[0,B.curl+4]});
  }
  // ================= 1 GRANNY (behind the newspaper) =================
  { const {P}=actors[1], A=P.LUA+P.LLA, F=1, x=X.granny;
    const sit=(o={})=>mk(P,F,{x,hipY:SEAT-0.02,lean:-0.03,tilt:-0.02,fl:[0.27,0,0],fr:[0.22,0,0],hl:[0.2,-0.12],hr:[0.13,-0.2],...o});
    const hide=sit({hl:[0.15,0.13],hr:[0.12,-0.12],tilt:0.05});                 // newspaper up to the face, phone low behind it
    const peek=sit({hl:[0.15,0.07],hr:[0.12,-0.1],tilt:-0.06});                 // a little lower: eyes over the paper
    const down=sit({hl:[0.2,-0.16],hr:[0.13,-0.2],tilt:-0.05,lean:-0.02});       // paper tossed away, hands in the lap (phone in the near hand)
    const wave=sit({hl:[0.36,A*0.4],hr:[0.13,-0.2],tilt:-0.08});                // «Онучку» — raises the phone hand
    const point=sit({hl:[-0.3,A*0.3],hr:[0.13,-0.2],lean:-0.1,tilt:-0.14});    // points back at the window («Тут тополі»)
    const pointFwd=sit({hl:[0.36,0.08],hr:[0.13,-0.2],lean:0.05,tilt:-0.04});    // points forward at the moustache man
    const curls=sit({hl:[-0.15,A*0.85],hr:[0.13,-0.2],tilt:0.1,lean:0.03});         // pats her curlers
    const K=keys([[0,hide],[B.hookMsg-14,hide],[B.hookMsg-4,peek,'eio'],[B.who-4,hide,'eio'],[B.achoo-20,peek,'eio'],[B.achoo+10,hide,'eio'],[B.brake-6,hide],
      [B.vus+20,peek,'eio'],[B.drop+8,hide,'eio'],[B.next-10,hide],[B.next-2,peek,'eio'],[B.bread+6,hide,'eio'],[B.reveal-4,hide],[B.reveal+2,sit({hl:[0.34,0.12],hr:[0.13,-0.2],lean:0.06}),'out'],[B.reveal+12,down,'eio'],
      [B.gr-4,down],[B.gr+6,wave,'spring'],[B.thirty+10,wave],[B.poplar-8,point,'eio'],[B.bump-4,point],[B.cup2-6,pointFwd,'eio'],[B.why-6,pointFwd],[B.why+4,down,'eio'],
      [B.curl-12,down],[B.curl-2,curls,'spring'],[B.loop-4,curls],[B.loop+10,down,'eio']]);
    const pose=f=>{ const extra=((f>=B.gr&&f<B.gr+40)||(f>=B.curl&&f<B.curl+30))?{facing:'three_quarter'}:{};
      return {F, p:safe(P,post(F,{...K(f),F,...extra},f,{lurch:0.03,leanK:0.3,hop:0.05}))}; };
    const emo=makeEmotionTrack([[0,'smug'],[B.reveal,'happy'],[B.gr,'joy'],[B.thirty,'smug'],[B.poplar,'happy'],[B.why,'neutral'],[B.curl-6,'smug'],[B.curl+2,'happy'],[B.loop,'smug']],
      [90,300,560,700,830,960,1070]);
    const talk=talkTrack(T,{speaker:'granny'});
    const ffx=faceFx(fx('blush',B.curl,B.curl+50));
    out.actors.push({pose,emo,talk,faceFx:ffx,X:x,F,toss:B.reveal+2,phoneOff:B.curl-14});
  }
  // ================= 2 WIFE = «жінка з парасолькою» =================
  { const {P}=actors[2], A=P.LUA+P.LLA, F=-1, x=X.wife;
    const st=(o={})=>mk(P,F,{x,lean:0.02,tilt:-0.04,hl:[0.12,-A*0.62],hr:[0.06,-A*0.9],...o});   // hr (far hand): the umbrella
    const idle=st(), sniff=st({tilt:-0.22,lean:-0.12,hl:[0.1,A*0.55]}), achoo=st({tilt:0.3,lean:0.3,sq:0.94,hl:[0.12,A*0.4]}), after=st({tilt:-0.06,lean:-0.04,hr:[0.12,0.02]});
    const K=keys([[0,idle],[B.achoo-24,idle],[B.achoo-10,sniff,'eio'],[B.achoo-2,sniff],[B.achoo+3,achoo,'eout'],[B.achoo+12,after,'spring'],[B.achoo+60,after],[B.achoo+80,st({hr:[0.1,-0.02]}),'eio']]);
    const pose=f=>({F, p:safe(P,post(F,{...K(f),F},f,{lurch:0.16,slide:true,leanK:0.4,hop:0.05,feetHop:true}))});
    const emo=makeEmotionTrack([[0,'neutral'],[B.achoo-14,'surprised'],[B.achoo+2,'shock',{fade:3}],[B.achoo+20,'smug'],[B.brake,'scared'],[B.brake+40,'neutral'],[B.reveal,'surprised']],[60,330,700,1000]);
    out.actors.push({pose,emo,talk:null,faceFx:faceFx(fx('red_face',B.achoo-12,B.achoo+2)),X:x,F,umbrella:B.achoo+3});
  }
  // ================= 3 VUSATYI =================
  { const {P}=actors[3], A=P.LUA+P.LLA, F=-1, x=X.vus;
    const st=(o={})=>mk(P,F,{x,lean:0.03,tilt:-0.03,hl:[0.2,-0.16],hr:[0.02,A*0.62],...o});   // hl: coffee cup at the chest; hr: up on the strap
    const idle=st(), sip=st({hl:[0.13,0.02],tilt:-0.14}), wob=st({lean:-0.22,tilt:-0.18,hl:[0.3,0.06]}), oops=st({lean:0.1,tilt:0.25,hl:[0.26,-0.32],sq:0.96});
    const dig=st({hl:[-0.06,-A*0.75],lean:0.12,tilt:0.18}), proud=st({hl:[0.2,-0.12],tilt:-0.06}), phone=st({hl:[0.22,-0.1],tilt:0.2,lean:0.06});
    const K=keys([[0,idle],[B.achoo-30,sip,'eio'],[B.achoo,sip],[B.achoo+14,idle,'eio'],[B.brake,idle],[B.brake+5,wob,'eout'],[B.brake+30,idle,'spring'],
      [B.drop-10,idle],[B.drop-2,wob,'eout'],[B.drop+6,oops,'eout'],[B.drop+40,oops],[B.drop+60,idle,'eio'],[B.kava-24,idle],[B.kava-12,dig,'eio'],[B.kava,proud,'spring'],
      [B.loop-14,proud],[B.loop-4,phone,'eio']]);
    const pose=f=>({F, p:safe(P,post(F,{...K(f),F},f,{lurch:0.2,slide:true,leanK:0.45,hop:0.06,feetHop:true}))});
    const emo=makeEmotionTrack([[0,'smug'],[B.brake,'scared',{fade:3}],[B.brake+30,'neutral'],[B.drop,'shock',{fade:3}],[B.drop+30,'sad'],[B.kava-4,'happy'],[B.loop,'neutral'],[B.last-14,'surprised'],[B.last,'scared',{fade:4}]],[80,240,470,760,980,1120]);
    const ffx=faceFx(fx('sweat',B.drop+4,B.drop+60),fx('exclamation',B.last,TOTAL));
    out.actors.push({pose,emo,talk:null,faceFx:ffx,X:x,F,cup1:[0,B.drop],cup2:[B.kava-4,B.loop-6],phone:[B.loop-4,TOTAL]});
  }
  return out;
}
