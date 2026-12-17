// scene/{{NAME}}/story.js — VOICE-FIRST stub story ({{SETTING}}). Replace the placeholder acting with your own.
// The timeline comes from the measured voice-over (tools/vo.py -> {{VO}}); without it a placeholder timing of {{SECONDS}} s is used.
// Structure (15–60 s @30 fps): HOOK / cold open (≤3 s: the strongest image + line first) → setup → escalation → twist → payoff.
// Actors: {{CHARS}}. Poses are authored in WORLD metres with a facing sign F (see engine/storykit.js);
// gestures by name: gesture('point'|'shrug'|'facepalm'|'wave'|'cry'|'laugh'|'jump'|'fall'|'run'|'cheer'|'think'|'scared'...).
import { mk, keys, walker, blend, safe, makeEmotionTrack, gesture, act, talkTrack, fx, faceFx } from '../../engine/storykit.js';
import { voiceTimeline } from '../../engine/timeline.js';

// plan: one shot per line of the voice script (ids = phrase ids in the vo script; 'from' may also be an index)
export const PLAN=[{id:'hook',from:0},{id:'meet',from:1},{id:'react',from:2},{id:'bye',from:3}];

// actors[i] = {P: proportions, M: motion, spec};  T = timing JSON (loadTiming in main.js)
export function buildStory(actors,T){
  const TL=voiceTimeline(T,PLAN,{lead:0.15});
  // a shot whose line is missing from the script (fewer phrases than PLAN) falls back to a share of the film
  const SHARE={hook:0, meet:0.14, react:0.55, bye:0.82};
  const S=k=>TL.shot(k)||{f0:Math.round((SHARE[k]??0)*TL.TOTAL), f1:TL.TOTAL};
  const B={hook:S('hook').f0, meet:S('meet').f0, react:S('react').f0, bye:S('bye').f0, end:TL.TOTAL};
  const N=actors.length;
  const out={TL, B, KEYF:TL.keys, TOTAL:TL.TOTAL, actors:[]};
  const REACT=['point','scared','facepalm'];          // strongest image of the film: shown first in the hook, then earned
  actors.forEach((a,i)=>{
    const {P,M}=a;
    const xs = N===1 ? [0.0] : N===2 ? [-0.45, 0.45] : [-0.8, 0.0, 0.8];   // keep actors close: 9:16 frames are narrow
    const X=xs[i], F = (N===1 || i<N-1) ? 1 : -1;
    const st=(o={})=>mk(P,F,{x:X,...o});
    const A=P.LUA+P.LLA;
    const from = F>0 ? X-1.1 : X+1.1;
    const m0=B.meet, m1=Math.min(B.react-10, m0+Math.round((B.react-m0)*0.55));
    const walk = walker(P,M,m0+(i?8:0),m1,F*from,F*X,20,{lean:0.1, cane:(a.spec.accessories||[]).some(s=>s.type==='cane')});
    const greet=st({lean:-0.04,tilt:-0.12,hl:[0.16,A*0.75]});
    const K=keys([[m1,st()],[m1+14,greet,'out'],[B.react,greet]]);
    const react=gesture(REACT[i%3],P,M,F,X,B.react,B.react+24);
    const hookPose=gesture(REACT[i%3],P,M,F,X,-30,0);           // already mid-gesture in the cold open
    const bye=gesture('wave',P,M,F,X,B.bye,B.end);
    const poseFn=f=> f<B.meet ? hookPose(f) : f<B.react ? (f<m1-6?walk(f):blend(walk,K,m1-6,m1)(f)) : f<B.bye ? blend(K,react,B.react,B.react+6)(f) : blend(react,bye,B.bye,B.bye+8)(f);
    const pose=f=>({F, p:safe(P,{...poseFn(f)})});
    const emo=makeEmotionTrack([[0,i%2?'fear':'surprise'],[B.meet,'neutral'],[m1,'happy'],[B.react, i%2?'fear':'surprise'],[B.bye,'happy']],[B.meet+20+i*17, B.react+30, B.bye+30]);
    // LIFE (rig/character.js): auto-blink + breathing are automatic. Lip-sync: talk = talkTrack(T, [line ids this actor SPEAKS])
    // (audio envelope from vo.py, procedural fallback). Face FX by name: fx('red_face'|'sweat'|'steam'|'sparks'|'hearts'|'question'|'exclamation'|'blush', f0, f1)
    const talk = i===0 ? talkTrack(T,['meet']) : null;                   // placeholder: the first actor says the 'meet' line
    const ffx = faceFx(fx(i%2?'sweat':'exclamation', B.react, B.react+36), i===N-1 ? fx('hearts', B.bye, B.bye+40) : null);
    out.actors.push({pose, emo, X, F, talk, faceFx:ffx});
  });
  return out;
}
