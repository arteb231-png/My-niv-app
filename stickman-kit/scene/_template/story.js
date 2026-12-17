// scene/{{NAME}}/story.js — STUB story for a new film ({{SETTING}}). Replace the placeholder beat with your own.
// Wordless gag structure to aim for (15–60 s @30 fps): setup → escalation of 3 attempts → twist → payoff.
// Actors: {{CHARS}}. Poses are authored in WORLD metres with a facing sign F (see engine/storykit.js).
import { mk, keys, walker, blend, safe, segments, makeEmotionTrack } from '../../engine/storykit.js';

export const TOTAL={{TOTAL}};            // frames @30 fps ({{SECONDS}} s)
export const KEYF={{KEYF}};  // key frames for the contact sheet

// beats: named timings shared by poses, props, camera and fx
export const B={ meet:{{T_MEET}}, react:{{T_REACT}}, bye:{{T_BYE}} };

// actors[i] = {P: proportions, M: motion, spec}
export function buildStory(actors){
  const N=actors.length;
  const out={B, KEYF, TOTAL, actors:[]};
  // ---------- placeholder beat: walk in → greet → react → wave goodbye ----------
  actors.forEach((a,i)=>{
    const {P,M}=a;
    // staging in x: spread actors across the stage, facing each other
    const xs = N===1 ? [0.0] : N===2 ? [-0.45, 0.45] : [-0.8, 0.0, 0.8];   // keep actors close: 9:16 frames are narrow
    const X=xs[i], F = (N===1 || i<N-1) ? 1 : -1;   // last actor faces left toward the others
    const st=(o={})=>mk(P,F,{x:X,...o});
    const A=P.LUA+P.LLA;
    const from = F>0 ? X-1.1 : X+1.1;                // WORLD x of the entry point, just outside the frame
    // walker works in LOCAL x (= F·world x) and always moves +x locally -> pass F*from, F*X
    const walk = N===1 ? walker(P,M,0,B.meet,F*from,F*X,20,{lean:0.1}) : walker(P,M,i===0?0:10,B.meet-(i===0?0:6),F*from,F*X,20,{lean:0.1, cane:(a.spec.accessories||[]).some(s=>s.type==='cane')});
    const greet=st({lean:-0.04,tilt:-0.12,hl:[0.16,A*0.75]});
    const react= i%2 ? st({lean:-0.12,tilt:-0.2,hl:[0.26,0.04],hr:[-0.24,0.06]}) : st({lean:0.04,tilt:-0.3,hl:[0.3,0.28],hr:[-0.14,-0.3]});
    const bye=st({lean:-0.02,tilt:-0.1,hl:[0.18,A*0.7]});
    const K=keys([[B.meet,st()],[B.meet+16,greet,'out'],[B.meet+50,greet],[B.react,react,'out'],[B.react+40,react],[B.bye,bye,'io'],[TOTAL,bye]]);
    const poseFn=f=> f<B.meet-8 ? walk(f) : blend(walk,K,B.meet-8,B.meet)(f);
    const pose=f=>({F, p:safe(P,{...poseFn(f)})});
    const emo=makeEmotionTrack([[0,'neutral'],[B.meet,'happy'],[B.react, i%2?'surprised':'happy'],[B.bye,'happy']],[30+i*17, B.react+22, B.bye+30]);
    out.actors.push({pose, emo, X, F});
  });
  return out;
}
