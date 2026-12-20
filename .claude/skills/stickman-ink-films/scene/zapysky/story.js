// scene/zapysky/story.js — «Записки»: a man finds notes on his own fridge at night («Не відкривай», «Не їж», «Я ж просив»),
// panics «Хто це пише?!», sighs, takes out a pen and writes a new one. To himself. The 43rd this week.
// Voice: ElevenLabs (Леонід Поліщук, eleven_v4) via the connector -> tools/vo.py --engine files. One actor: hero.
import { mk, keys, walk, blend, safe, makeEmotionTrack, gesture, talkTrack, fx, faceFx, turn } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';

export const PLAN=[{id:'hook',from:0},{id:'peek',from:1},{id:'cake',from:2},{id:'bite',from:3},{id:'third',from:4},
                   {id:'who',from:5},{id:'twist',from:6},{id:'payoff',from:7},{id:'loop',from:8}];
export const HERO_X=-0.22, HERO_Z=0.05;

export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.15});
  const Sh=k=>TL.shot(k), W=(id,w)=>TL.word(id,w);
  const B={hook:0, peek:Sh('peek').f0, cake:Sh('cake').f0, bite:Sh('bite').f0, third:Sh('third').f0, who:Sh('who').f0,
           twist:Sh('twist').f0, payoff:Sh('payoff').f0, loop:Sh('loop').f0, end:TL.TOTAL};
  // story beats (frames), all landed on real word onsets
  const E={
    note:W('hook','записку'), dont:W('hook','відкривай'),
    whisper:W('peek','Я'), look:W('peek','подивлюсь'),
    open0:W('peek','подивлюсь')+4,                    // door starts to swing
    torte:W('cake','торт'), eat:W('cake','їж'),
    grab:B.bite-3, bite:W('bite','шматочок')+6,
    third:W('third','третя'), asked:W('third','просив'),
    who:W('who','Хто'),
    sigh:W('twist','зітхнув'), pen:W('twist','ручку'), write:W('twist','написав'), nova:W('twist','нову'), self:W('twist','Собі'),
    forty:W('payoff','Сорок'), week:W('payoff','тиждень'),
    night:W('loop','вночі'), read:W('loop','прочитає'),
  };
  E.open1=E.open0+18;                                  // door fully open
  E.close0=E.asked+16; E.close1=E.close0+9;            // he slams it shut in panic
  E.write1=E.self-12;                                  // writing ends before «Собі»
  E.leave=B.loop+2;                                    // turns and walks away with the cake
  const out={TL, B, E, KEYF:[], TOTAL:TL.TOTAL, actors:[]};

  const {P,M}=actors[0], F=1, X=HERO_X, A=P.LUA+P.LLA;
  const st=(o={})=>mk(P,F,{x:X,...o});
  // ---- key poses (hands: local [dx,dy] from the shoulder; +dx = toward the fridge)
  const read  =st({lean:0.08, tilt:0.06, hl:[0.30,-A*0.42], hr:[-0.04,-A*0.9]});            // reaching for the handle, reading the note
  const reachT=st({lean:0.14, tilt:0.02, hl:[0.46,-A*0.30], hr:[-0.04,-A*0.9]});             // fingers on the handle, frozen
  const sly   =st({lean:0.06, tilt:-0.08, hl:[0.46,-A*0.30], hr:[0.10,-A*0.15], ...turn('front')});   // whispers to us, hand still on the handle
  const pull  =st({lean:-0.06, tilt:-0.04, hl:[0.12,-A*0.40], hr:[-0.02,-A*0.8]});           // pulled the door open
  const wow   =st({lean:0.16, tilt:0.10, sq:1.03, hl:[0.20,-A*0.10], hr:[0.12,-A*0.18]});    // leans into the cold light
  const gulp  =st({lean:0.12, tilt:0.16, sq:0.97, hl:[0.18,-A*0.18], hr:[0.10,-A*0.25]});
  const take  =st({lean:0.18, tilt:0.06, hl:[0.38,-A*0.30], hr:[0.20,-A*0.35]});             // reaching into the fridge (hidden by the cut)
  const hold  =st({lean:0.02, tilt:-0.02, hl:[0.22,-A*0.22], hr:[0.16,-A*0.30]});            // cake in front of the chest
  const toMouth=st({lean:0.00, tilt:-0.10, hl:[0.17, A*0.30], hr:[0.13, A*0.18]});           // cake up at the mouth
  const chew  =st({lean:0.04, tilt:0.02, hl:[0.20,-A*0.12], hr:[0.14,-A*0.25]});
  const down  =st({lean:0.14, tilt:0.22, hl:[0.20,-A*0.20], hr:[0.12,-A*0.30]});             // looks down at the shelf
  const froze =st({lean:-0.05, tilt:-0.06, sq:1.04, hl:[0.18,-A*0.12], hr:[0.34,-A*0.20]});  // shock; far hand shoves the door shut
  const slump =st({lean:0.22, tilt:0.30, sq:0.95, hl:[0.14,-A*0.40], hr:[0.02,-A*0.80]});    // the sigh
  const pocket=st({lean:0.10, tilt:0.10, hl:[0.16,-A*0.36], hr:[-0.06,-A*0.62]});            // far hand to the pocket
  const penUp =st({lean:0.06, tilt:0.04, hl:[0.16,-A*0.32], hr:[0.12,-A*0.08]});             // pen up
  const writeP=(dx,dy)=>st({lean:0.14, tilt:0.08, hl:[0.14,-A*0.36], hr:[0.40+dx,-A*0.18+dy]}); // pen on the door
  const deadpan=st({lean:0.00, tilt:-0.02, hl:[0.18,-A*0.30], hr:[0.06,-A*0.70], ...turn('front')});   // «Собі.» straight to camera
  const proud =st({lean:-0.04, tilt:-0.10, hl:[0.22,-A*0.18], hr:[0.10,-A*0.55], ...turn('front')});

  // hook: hand creeping toward the handle; peek: whisper to camera, then pull the door
  const K1=keys([[0,read],[E.dont-4,reachT,'eio'],[E.dont+10,reachT],[E.whisper-4,reachT],[E.whisper+8,sly,'spring'],[E.open0-2,sly],
                 [E.open0+10,pull,'eout'],[E.open1+4,pull],[E.torte-6,wow,'eio'],[E.eat-10,wow],[E.eat-2,gulp,'eout'],[E.grab,take,'eio']]);
  // bite: cake to the mouth on «шматочок», chew, look down at the shelf, freeze
  const K2=keys([[B.bite,hold],[E.bite-6,toMouth,'eio'],[E.bite+6,toMouth],[E.bite+14,chew,'eout'],[E.third-8,chew],[E.third+4,down,'eio'],
                 [E.asked-4,down],[E.asked+3,froze,'spring']]);
  const scared=gesture('scared',P,M,F,X,E.close1+2,B.twist-6);
  // twist: sigh, pen from the pocket, write on the door, turn to camera on «Собі»
  const scrib=f=>{ const u=(f-E.write)/30*Math.PI*2*1.6; return writeP(0.025*Math.sin(u),0.015*Math.sin(u*0.5+1)); };
  const K3=keys([[B.twist-6,froze],[E.sigh+2,slump,'eio'],[E.pen-14,slump],[E.pen-4,pocket,'eio'],[E.pen+8,penUp,'spring'],[E.write-6,writeP(0,0),'eio']]);
  const K4=keys([[E.write1,writeP(0,0)],[E.self-2,deadpan,'eout'],[B.payoff+4,deadpan],[E.forty+6,proud,'spring'],[B.loop,proud]]);
  // loop: turns around (on the cut) and shuffles off to bed with the cake
  const away=walk(P,M,E.leave+6,E.leave+72,-X,-X+2.6,'normal',{});     // F=-1: local x = -world x
  const stand=f=>({...mk(P,-1,{x:X,lean:0.05,tilt:0.1,hl:[0.18,-A*0.22],hr:[0.04,-A*0.8]})});
  const pf=f=>{
    if(f<B.bite-2) return K1(f);
    if(f<E.close1+2) return K2(f);
    if(f<B.twist-6) return blend(K2,scared,E.close1+2,E.close1+10,'eout')(f);
    if(f<E.write) return blend(scared,K3,B.twist-6,B.twist+6,'eio')(f);
    if(f<E.write1) return scrib(f);
    return blend(scrib,K4,E.write1,E.write1+8,'eio')(f);
  };
  const pose=f=> f<E.leave ? {F, p:safe(P,{...pf(f)})}
                           : {F:-1, p:safe(P,{...(f<E.leave+6?stand(f):blend(stand,away,E.leave+6,E.leave+14)(f))})};
  const emo=makeEmotionTrack([
    [0,'surprise',{k:0.6}],[E.note,'neutral'],[E.dont+6,'smug',{k:0.7}],[E.whisper,'smug'],[E.open1,'surprise'],[E.torte,'joy'],
    [E.eat,'surprise',{k:0.7}],[B.bite,'happy'],[E.bite,'joy'],[E.third,'neutral'],[E.asked,'shock',{fade:4}],[E.who,'fear'],
    [E.sigh,'sad',{k:0.6}],[E.pen,'neutral'],[E.write,'smug',{k:0.5}],[E.self,'neutral'],[E.forty+4,'smug'],[E.leave,'happy',{k:0.6}]
  ],[40,150,230,350,470,520,640,700]);
  const talk=talkTrack(T,{speaker:'hero'});
  const ffx=faceFx(fx('sweat',E.asked,B.twist),fx('question',E.who-4,B.twist-4),fx('blush',E.bite,E.bite+40,{k:0.6}));
  out.actors.push({pose, emo, X, F, talk, faceFx:ffx});
  out.KEYF=[2,E.note+8,E.whisper+10,E.open1+6,E.torte+10,E.eat+6,E.bite,E.third+12,E.asked+10,E.who+10,E.sigh+16,E.pen+10,E.nova,E.self+6,E.forty+10,E.week+6,E.night+10,E.read+12,TL.TOTAL-2];
  return out;
}
