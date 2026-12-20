// rig/gestures.js — named GESTURES / ACTIONS for any character spec (proportions-aware, motion-personality aware).
// A gesture is a function of a phase u (0..1) and frame f that returns a rig pose in LOCAL card coords
// (same convention as engine/storykit.js mk(): hip x = F*worldX, offsets point "forward" = +x).
//   import { gesturePose, GESTURES } from '../rig/gestures.js'      (or use storykit: gesture(name,P,M,F,x,f0,f1,o))
// Names: run, jump, fall, point, shrug, facepalm, wave, cry, laugh, cheer, think, bow, scared, angry_stomp, sit_ground
import { clamp, lerp, easeIO, sstep } from './anim.js';
const shOf=(P,hip,lean,sq=1)=>[hip[0]+Math.sin(lean)*P.LT*0.84*sq, hip[1]+Math.cos(lean)*P.LT*0.84*sq];
const pull=(root,t,max)=>{ const dx=t[0]-root[0], dy=t[1]-root[1], d=Math.hypot(dx,dy); return d>max?[root[0]+dx/d*max, root[1]+dy/d*max]:t; };
function base(P,F,x,o={}){ const Lg=P.LTH+P.LSH, A=P.LUA+P.LLA, k=Lg/0.535, sy=0.03+Lg*0.975;
  const hip=[F*x+(o.dx||0),(o.hipY??sy)+(o.hy||0)], lean=o.lean??0.05, sq=o.sq??1, tilt=o.tilt??-0.04, sh=shOf(P,hip,lean,sq);
  const fl=o.fl||[0.1*k,0,0], fr=o.fr||[-0.08*k,0,0], hl=o.hl||[0.07,-A*0.93], hr=o.hr||[-0.05,-A*0.93];
  const p={hip,lean,tilt,sq,footL:[hip[0]+fl[0],fl[1],fl[2]||0],footR:[hip[0]+fr[0],fr[1],fr[2]||0],handL:[sh[0]+hl[0],sh[1]+hl[1]],handR:[sh[0]+hr[0],sh[1]+hr[1]]};
  const RA=A*0.985, RL=Lg*0.99; p.handL=pull(sh,p.handL,RA); p.handR=pull(sh,p.handR,RA);
  for(const kk of ['footL','footR']){ const ft=p[kk]; const a=pull(hip,[ft[0]-0.01,ft[1]+0.03],RL); p[kk]=[a[0]+0.01,a[1]-0.03,ft[2]]; }
  return p; }
// head-centre offset from the shoulder point (approx.; used for hand-to-face gestures)
const faceAt=(P,lean)=>[Math.sin(lean)*0.2+0.07, P.HR*0.55+0.05];
const osc=(f,rate,a=1)=>Math.sin(f*rate)*a;
export const GESTURES={
  // run in place (use storykit gesture('run',...,{to}) to travel): fast cycle, strong lean, high knees
  run:(P,M,F,x,u,f,o)=>{ const Lg=P.LTH+P.LSH, A=P.LUA+P.LLA, k=Lg/0.535, T=o.T||12, ph=2*Math.PI*f/T, s=Math.sin(ph), c=Math.cos(ph), E=M.energy||1;
    const lift=0.16*k, st=0.2*k*(M.stride||1);
    return base(P,F,x,{dx:o.dx||0,lean:0.3+0.04*E,hy:-0.02+0.05*Math.abs(c),tilt:-0.12,
      fl:[st*s,Math.max(0,c)*lift,0.3*s],fr:[-st*s,Math.max(0,-c)*lift,-0.3*s],hl:[0.05-0.22*s,-A*0.55+0.1*Math.abs(s)],hr:[-0.05+0.22*s,-A*0.55+0.1*Math.abs(s)]}); },
  // anticipation crouch -> airborne -> squash landing
  jump:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, Lg=P.LTH+P.LSH, k=Lg/0.535, h=(o.h??0.45)*(M.energy||1);
    const crouch=1-sstep(0,0.18,u)*0+0, air=u<0.2?0:u<0.78?Math.sin(Math.PI*(u-0.2)/0.58):0, pre=u<0.2?sstep(0,0.2,u):u>0.78?1-sstep(0.78,1,u):0;
    const hy=-0.12*pre+h*air; const tuck=air*0.12;
    return base(P,F,x,{dx:(o.dist||0)*clamp((u-0.2)/0.58,0,1),hy,lean:0.25*pre+0.08*air,sq:1-0.06*pre,tilt:-0.2*air,
      fl:[0.12*k,hy>0?hy+tuck:0,0.3*air],fr:[-0.1*k,hy>0?hy+tuck*0.6:0,-0.3*air],hl:air>0.05?[0.2,A*0.75]:[-0.18,-A*0.7],hr:air>0.05?[-0.12,A*0.7]:[-0.24,-A*0.65]}); },
  // trip and fall flat forward (ends lying on the ground)
  fall:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, Lg=P.LTH+P.LSH, k=Lg/0.535, t=easeIO(clamp(u/0.7,0,1)), land=sstep(0.68,0.75,u), sy=0.03+Lg*0.975;
    const lean=lerp(0.1,1.45,t), hipY=lerp(sy,0.12,t*t);
    return base(P,F,x,{dx:0.35*t,hipY,lean,tilt:lerp(-0.05,-0.5,t),sq:1-0.05*land,
      fl:[lerp(0.1*k,-0.2*k,t),lerp(0,0.12,t),lerp(0,-0.8,t)],fr:[lerp(-0.08*k,-0.45*k,t),lerp(0.05,0.18,t),-0.9*t],
      hl:[lerp(0.2,0.05,t),lerp(0.1,-0.02,t)],hr:[lerp(-0.1,0.0,t),lerp(0.15,-0.05,t)]}); },
  // point forward and a bit up (hand fully out)
  point:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=sstep(0,0.25,u); return base(P,F,x,{lean:0.06+0.06*k,tilt:-0.1,hl:[lerp(0.07,A*0.92,k),lerp(-A*0.93,(o.up??0.1),k)],hr:[-0.06,-A*0.9]}); },
  // shoulders up, palms out, head tilt
  shrug:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=Math.sin(Math.PI*clamp(u,0,1))**0.6; return base(P,F,x,{lean:-0.04,hy:0.025*k,tilt:0.16*k,sq:1+0.04*k,hl:[lerp(0.07,0.24,k),lerp(-A*0.93,-A*0.42,k)],hr:[lerp(-0.05,-0.22,k),lerp(-A*0.93,-A*0.42,k)]}); },
  // near hand slaps the face, head drops
  facepalm:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=sstep(0,0.22,u), lean=0.14*k, fa=faceAt(P,lean); return base(P,F,x,{lean,tilt:0.3*k,hl:[lerp(0.07,fa[0]+0.03,k),lerp(-A*0.93,fa[1]-0.02,k)],hr:[-0.06,-A*0.9]}); },
  // friendly wave (near hand up, swinging)
  wave:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=sstep(0,0.15,u)*(1-sstep(0.9,1,u)); return base(P,F,x,{lean:-0.03,tilt:-0.14,hl:[lerp(0.07,0.14+osc(f,0.55,0.08),k),lerp(-A*0.93,A*0.78,k)],hr:[-0.05,-A*0.93]}); },
  // sobbing: both hands at the eyes, shoulders shaking
  cry:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=sstep(0,0.2,u), lean=0.2*k, fa=faceAt(P,lean), sh=osc(f,0.55,0.01)*k; return base(P,F,x,{lean,hy:sh,tilt:0.3*k,hl:[lerp(0.07,fa[0]+0.06,k),lerp(-A*0.93,fa[1]-0.01,k)],hr:[lerp(-0.05,fa[0]-0.01,k),lerp(-A*0.93,fa[1]-0.03,k)]}); },
  // belly laugh: lean back, hands on belly, bouncing
  // (smooth: eased in/out over the gesture, a soft ~1.7 Hz chuckle wave instead of the old |sin| cusp at 3.3 Hz that read as twitching)
  laugh:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=sstep(0,0.18,u)*(1-sstep(0.86,1,u)), w=0.5-0.5*Math.cos(f*(o.rate??0.36)), b=w*w*(3-2*w)*k;
    return base(P,F,x,{lean:lerp(0.05,-0.15,k)+0.035*b,hy:0.012*b,tilt:lerp(-0.04,-0.28,k)+0.04*b,sq:1+0.015*b,hl:[lerp(0.07,0.14,k),lerp(-A*0.93,-A*0.5,k)+0.015*b],hr:[lerp(-0.05,0.04,k),lerp(-A*0.93,-A*0.52,k)+0.015*b]}); },
  // both arms up in triumph
  cheer:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=sstep(0,0.2,u), b=(0.5-0.5*Math.cos(f*0.42))*k; return base(P,F,x,{lean:-0.06,hy:0.05*b,tilt:-0.22,hl:[lerp(0.07,0.16,k),lerp(-A*0.93,A*0.88,k)],hr:[lerp(-0.05,-0.12,k),lerp(-A*0.93,A*0.86,k)]}); },
  // hand on chin
  think:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=sstep(0,0.25,u), fa=faceAt(P,0.02); return base(P,F,x,{lean:0.02,tilt:-0.2*k,hl:[lerp(0.07,fa[0]+0.06,k),lerp(-A*0.93,fa[1]-0.12,k)],hr:[lerp(-0.05,0.12,k),lerp(-A*0.93,-A*0.45,k)]}); },
  bow:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=Math.sin(Math.PI*clamp(u,0,1)); return base(P,F,x,{lean:0.9*k,tilt:0.2*k,hl:[0.05,-A*0.9],hr:[-0.02,-A*0.9]}); },
  // recoil in fear
  scared:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, k=sstep(0,0.15,u), sh=osc(f,0.9,0.006)*k; return base(P,F,x,{dx:-0.08*k,lean:-0.2*k,hy:-0.06*k+sh,tilt:0.1,hl:[lerp(0.07,0.2,k),lerp(-A*0.93,0.12,k)],hr:[lerp(-0.05,0.1,k),lerp(-A*0.93,0.08,k)]}); },
  angry_stomp:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, Lg=P.LTH+P.LSH, k=Lg/0.535, st=Math.max(0,Math.sin(f*0.5)); return base(P,F,x,{lean:0.22,tilt:0.12,fl:[0.16*k,0.12*st,0],fr:[-0.12*k,0,0],hl:[0.1,-A*0.7],hr:[-0.14,-A*0.7]}); },
  sit_ground:(P,M,F,x,u,f,o)=>{ const A=P.LUA+P.LLA, Lg=P.LTH+P.LSH, k=sstep(0,0.3,u); return base(P,F,x,{hipY:lerp(0.03+Lg*0.975,0.1,k),lean:lerp(0.05,-0.05,k),fl:[lerp(0.1,Lg*0.8,k),0,0],fr:[lerp(-0.08,Lg*0.7,k),0,0],hl:[0.12,-A*0.6],hr:[-0.12,-A*0.7]}); },
};
// emotion that reads with each gesture (storykit act() pairs them automatically)
export const GESTURE_EMO={run:'scared',jump:'joy',fall:'shock',point:'surprised',shrug:'neutral',facepalm:'sad',wave:'happy',cry:'cry',laugh:'laugh',cheer:'joy',think:'neutral',bow:'happy',scared:'fear',angry_stomp:'rage',sit_ground:'sad'};
// representative phase for stills / sheets
export const GESTURE_KEY_U={run:0.5,jump:0.48,fall:1,point:0.6,shrug:0.5,facepalm:0.6,wave:0.5,cry:0.6,laugh:0.5,cheer:0.6,think:0.6,bow:0.5,scared:0.6,angry_stomp:0.5,sit_ground:1};
export const GESTURE_NAMES=Object.keys(GESTURES);
export function gesturePose(name,P,M,F,x,u,f,o={}){ const g=GESTURES[name]; if(!g) throw new Error('unknown gesture '+name+' ('+GESTURE_NAMES.join('|')+')'); return g(P,M||{},F,x,clamp(u,0,1),f,o); }
