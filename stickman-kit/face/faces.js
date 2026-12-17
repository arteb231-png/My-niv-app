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
export const EMO_ALIAS={surprise:'surprised',anger:'angry',joy:'joy',laughter:'laugh',sadness:'sad',fear:'fear',scared:'scared',smug:'smug',cry:'cry',crying:'cry',happy:'happy',neutral:'neutral',shock:'shock',rage:'rage'};
export const emoName=n=>EMO_ALIAS[n]||n;
export const EMOTION_NAMES=Object.keys(EMOTIONS);
// weights {name:0..1} -> face channels
export function blendFace(w){ const P=EMOTIONS; const out={}; for(const k of Object.keys(P.neutral)){ let v=0; for(const e of Object.keys(w)){ const pe=P[emoName(e)]; if(pe) v+=w[e]*(pe[k]??0); } out[k]=v; } return out; }
// keys: [[frame,'emotion'],...] (4-frame crossfade), blinks: [frame,...] -> f => {w, blink}
export function makeEmotionTrack(keys, blinks=[], fade=4){
  return function emo(f){ const w={}; for(const k of keys) w[k[1]]=0;
    keys=keys.map(k=>[k[0],emoName(k[1])]); for(const k of keys) w[k[1]]=0; let i=0; for(let k=0;k<keys.length;k++) if(f>=keys[k][0]) i=k;
    const t=i>0?sstep(keys[i][0],keys[i][0]+fade,f):1; w[keys[i][1]]+=t; if(i>0) w[keys[i-1][1]]+=1-t;
    let blink=0; for(const b of blinks) blink=Math.max(blink,1-Math.abs(f-b)/2.5);
    return {w, blink:clamp(blink,0,1)}; };
}
// convenience: a single emotion for stills
export const still=(name,blink=0)=>({w:{[emoName(name)]:1},blink});
