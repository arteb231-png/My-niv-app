// face/faces.js — emotion presets (blendable weights), emotion schedule with blinks
import { clamp, sstep } from '../rig/anim.js';
// every preset sets every channel; the character blends them by weight each frame
export const EMOTIONS={
  neutral:{eyeW:1,eyeH:1,happyArc:0,pupil:0,lidAngry:0,lidSad:0,browY:0,browSad:0,browAngry:0,mouthOpen:0,mouthCurve:0.4,mouthW:0.8,teeth:0,blush:0,sweat:0,tears:0},
  happy:{eyeW:1,eyeH:1,happyArc:1,pupil:0,lidAngry:0,lidSad:0,browY:0.012,browSad:0,browAngry:0,mouthOpen:0.75,mouthCurve:1.3,mouthW:1.25,teeth:0.6,blush:1,sweat:0},
  surprised:{eyeW:1.25,eyeH:1.3,happyArc:0,pupil:1,lidAngry:0,lidSad:0,browY:0.03,browSad:0.3,browAngry:0,mouthOpen:1.0,mouthCurve:-0.1,mouthW:0.55,teeth:0,blush:0.2,sweat:0},
  angry:{eyeW:1.05,eyeH:1.0,happyArc:0,pupil:0,lidAngry:1,lidSad:0,browY:-0.008,browSad:0,browAngry:1,mouthOpen:0.4,mouthCurve:-0.5,mouthW:1.0,teeth:1,blush:0.3,sweat:0},
  sad:{eyeW:0.95,eyeH:0.95,happyArc:0,pupil:0,lidAngry:0,lidSad:0.7,browY:0.008,browSad:1,browAngry:0,mouthOpen:0.15,mouthCurve:-1.0,mouthW:0.75,teeth:0,blush:0.1,sweat:1},
  // extra presets for new characters / beats
  smug:{eyeW:1,eyeH:0.8,happyArc:0,pupil:0,lidAngry:0.45,lidSad:0,browY:0.004,browSad:0,browAngry:0.3,mouthOpen:0,mouthCurve:1.0,mouthW:0.95,teeth:0,blush:0.3,sweat:0},
  scared:{eyeW:1.2,eyeH:1.35,happyArc:0,pupil:1,lidAngry:0,lidSad:0.2,browY:0.03,browSad:1,browAngry:0,mouthOpen:0.6,mouthCurve:-0.9,mouthW:0.9,teeth:1,blush:0,sweat:1},
  // library additions (Dec 2026 upgrade): stronger / named variants for storykit emotion(name)
  joy:{eyeW:1,eyeH:1,happyArc:1,pupil:0,lidAngry:0,lidSad:0,browY:0.016,browSad:0,browAngry:0,mouthOpen:0.9,mouthCurve:1.5,mouthW:1.3,teeth:0.7,blush:1.2,sweat:0},
  laugh:{eyeW:1,eyeH:0.7,happyArc:1.3,pupil:0,lidAngry:0,lidSad:0,browY:0.02,browSad:0.2,browAngry:0,mouthOpen:1.25,mouthCurve:1.6,mouthW:1.35,teeth:1,blush:1.4,sweat:0,tears:0.35},
  fear:{eyeW:1.3,eyeH:1.45,happyArc:0,pupil:1,lidAngry:0,lidSad:0.3,browY:0.035,browSad:1.2,browAngry:0,mouthOpen:0.7,mouthCurve:-1.1,mouthW:0.8,teeth:1,blush:0,sweat:1.2},
  rage:{eyeW:1.1,eyeH:0.9,happyArc:0,pupil:0,lidAngry:1.3,lidSad:0,browY:-0.012,browSad:0,browAngry:1.4,mouthOpen:0.8,mouthCurve:-0.8,mouthW:1.15,teeth:1,blush:0.9,sweat:0},
  cry:{eyeW:0.9,eyeH:0.85,happyArc:0,pupil:0,lidAngry:0,lidSad:1,browY:0.012,browSad:1.3,browAngry:0,mouthOpen:0.7,mouthCurve:-1.3,mouthW:0.95,teeth:0,blush:0.6,sweat:0,tears:1},
  shock:{eyeW:1.4,eyeH:1.5,happyArc:0,pupil:1,lidAngry:0,lidSad:0,browY:0.045,browSad:0.2,browAngry:0,mouthOpen:1.3,mouthCurve:-0.3,mouthW:0.6,teeth:0,blush:0,sweat:0.6},
};
// friendly names -> presets (so stories can say emotion('anger') or emotion('surprise'))
export const EMO_ALIAS={surprise:'surprised',surprised:'surprised',angry:'angry',sad:'sad',happiness:'happy',scare:'scared',fright:'fear',afraid:'fear',furious:'rage',shocked:'shock',tears:'cry',anger:'angry',joy:'joy',laughter:'laugh',sadness:'sad',fear:'fear',scared:'scared',smug:'smug',cry:'cry',crying:'cry',happy:'happy',neutral:'neutral',shock:'shock',rage:'rage'};
export const emoName=n=>EMO_ALIAS[n]||n;
export const EMOTION_NAMES=Object.keys(EMOTIONS);
// weights {name:0..1} -> face channels
export function blendFace(w){ const P=EMOTIONS; const out={}; for(const k of Object.keys(P.neutral)){ let v=0; for(const e of Object.keys(w)){ const pe=P[emoName(e)]; if(pe) v+=w[e]*(pe[k]??0); } out[k]=v; } return out; }
// Emotion track.  keys: [[frame,'emotion', {fade, k}?], ...]   blinks: [frame, ...]   ->   f => {w, blink}
//   fade  frames of the eased crossfade into this key (default EMO_FADE = 8 ≈ 0.27 s; 3–5 for a snap such as shock,
//         12–20 for a slow mood change). The old track used a hard 4-frame fade that read as twitchy.
//   k     strength 0..1 (0.5 = half smile; the rest stays neutral).
//   A new key always starts from the face actually on screen at that frame, so keys that come faster than their fade
//   never jump (the old track restarted from the previous key's preset and popped). Blinks close in 2 frames and open
//   in 4 (eased), like a real blink.
export const EMO_FADE=8;
const smoother=t=>{ t=clamp(t,0,1); return t*t*t*(t*(t*6-15)+10); };
export function blinkAt(f,blinks){ let b=0; for(const c of blinks){ const d=f-c; const v=d<0?(d>-2.5?Math.cos(Math.PI/2*(-d/2.5)):0):(d<4.5?Math.cos(Math.PI/2*(d/4.5)):0); b=Math.max(b,v*v); } return clamp(b,0,1); }
export function makeEmotionTrack(keys, blinks=[], fade=EMO_FADE){
  const K=keys.map(k=>{ const o=(k[2]&&typeof k[2]==='object')?k[2]:{}; return {f:k[0], name:emoName(k[1]), fade:Math.max(1,o.fade??fade), k:clamp(o.k??1,0,1)}; }).sort((a,b)=>a.f-b.f);
  if(!K.length) K.push({f:0,name:'neutral',fade,k:1});
  const target=i=>{ const o={}; if(K[i].k<1) o.neutral=1-K[i].k; o[K[i].name]=(o[K[i].name]||0)+K[i].k; return o; };
  const mixW=(a,b,t)=>{ const o={}; for(const n of new Set([...Object.keys(a),...Object.keys(b)])) o[n]=(a[n]||0)*(1-t)+(b[n]||0)*t; return o; };
  const start=[target(0)];                    // the face on screen when key i begins
  const seg=(i,f)=>i===0?target(0):mixW(start[i],target(i),smoother((f-K[i].f)/K[i].fade));
  for(let i=1;i<K.length;i++) start[i]=seg(i-1,K[i].f);
  const names=[...new Set(K.map(k=>k.name).concat(['neutral']))];
  return function emo(f){ let i=0; for(let k=0;k<K.length;k++) if(f>=K[k].f) i=k;
    const w0=seg(i,f), w={}; for(const n of names) w[n]=w0[n]||0;
    return {w, blink:blinkAt(f,blinks)}; };
}
// convenience: a single emotion for stills
export const still=(name,blink=0)=>({w:{[emoName(name)]:1},blink});
