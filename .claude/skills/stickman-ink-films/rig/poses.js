// rig/poses.js — reusable key poses for stills/sheets, scaled by the character's proportions and motion personality
import { clamp } from './anim.js';
import { GESTURES, GESTURE_KEY_U, gesturePose } from './gestures.js';
const shOf=(P,hip,lean,sq=1)=>[hip[0]+Math.sin(lean)*P.LT*0.84*sq, hip[1]+Math.cos(lean)*P.LT*0.84*sq];
const pull=(root,t,max)=>{ const dx=t[0]-root[0], dy=t[1]-root[1], d=Math.hypot(dx,dy); return d>max?[root[0]+dx/d*max, root[1]+dy/d*max]:t; };
export const POSES=['stand','walk','action','proud','wave','neutral','happy','surprised','angry','sad'];   // + every rig/gestures.js name
// name: a POSES entry; P: prop {LT,LUA,LLA,LTH,LSH,HR}; M: spec.motion; x: hip x; f: frame (idle sway / boil); opt.cane: near hand holds a cane
export function keyPose(name,P,M,x=0,f=0,opt={}){
  if(GESTURES[name]) return gesturePose(name,P,M,1,x,opt.u??GESTURE_KEY_U[name],f,opt);   // gestures library (rig/gestures.js)
  const Lg=P.LTH+P.LSH, A=P.LUA+P.LLA, k=Lg/0.535, E=M.energy;
  const stand=0.03+Lg*0.975; const sway=Math.sin(f*0.12)*0.012*M.idleSway;
  let hip=[x+sway,stand], lean=M.lean*0.55, tilt=-0.04, sq=1, footL=[x+0.1*k,0,0], footR=[x-0.08*k,0,0], hL, hR;
  const arms=(fn)=>{ const sh=shOf(P,hip,lean,sq); [hL,hR]=fn(sh); };
  switch(name){
    case 'walk': footL=[x+0.21*k*M.stride,0,0.12]; footR=[x-0.2*k*M.stride,0.035,-0.45]; hip=[x,0.03+Lg*0.94+0.02*M.walkBounce]; lean=M.lean+0.04*E;
      arms(sh=>[[sh[0]-0.2*M.armSwing,sh[1]-A*0.86],[sh[0]+0.2*M.armSwing,sh[1]-A*0.86]]); break;
    case 'action': hip=[x,stand+0.2*Math.min(1.4,E)]; footL=[x+0.14*k,hip[1]-Lg*0.72,0.45]; footR=[x-0.16*k,hip[1]-Lg*0.78,-0.7]; lean=0.15; sq=1.05; tilt=-0.28;
      arms(sh=>[[sh[0]+0.34,sh[1]+0.2],[sh[0]-0.3,sh[1]+0.26]]); break;
    case 'proud': lean=-0.1; hip=[x,0.03+Lg*0.955]; footL=[x+0.16*k,0,0]; footR=[x-0.14*k,0,0]; tilt=-0.24;
      arms(sh=>[[hip[0]+0.12,hip[1]+0.05],[hip[0]-0.1,hip[1]+0.06]]); break;
    case 'wave': tilt=-0.12; arms(sh=>[[sh[0]+0.16,sh[1]+A*0.8],[sh[0]-0.05,sh[1]-A*0.93]]); break;
    case 'happy': tilt=-0.16; hip=[x,stand+0.03]; arms(sh=>[[sh[0]+0.32,sh[1]+0.14],[sh[0]-0.3,sh[1]+0.18]]); break;
    case 'surprised': lean=-0.14; tilt=0.05; footR=[x-0.16*k,0,0]; arms(sh=>[[sh[0]+0.3,sh[1]+0.02],[sh[0]-0.26,sh[1]+0.06]]); break;
    case 'angry': lean=0.24; tilt=0.12; footL=[x+0.18*k,0,0]; footR=[x-0.15*k,0,0]; hip=[x,0.03+Lg*0.95]; arms(sh=>[[sh[0]+0.12,sh[1]-A*0.72],[sh[0]-0.16,sh[1]-A*0.7]]); break;
    case 'sad': lean=0.3; tilt=0.32; hip=[x,0.03+Lg*0.96]; arms(sh=>[[sh[0]+0.1,sh[1]-A*0.95],[sh[0]+0.02,sh[1]-A*0.95]]); break;
    default: arms(sh=>[[sh[0]+0.07,sh[1]-A*0.93],[sh[0]-0.05,sh[1]-A*0.93]]);
  }
  if(opt.cane && !['action','happy','wave'].includes(name)){ const sh=shOf(P,hip,lean,sq); hL=[sh[0]+0.24,sh[1]-A*0.72]; }
  const sh=shOf(P,hip,lean,sq); const RA=A*0.985, RL=Lg*0.99;
  hL=pull(sh,hL,RA); hR=pull(sh,hR,RA);
  for(const kk of ['L','R']){ const ft=kk==='L'?footL:footR; const a=pull(hip,[ft[0]-0.01,ft[1]+0.03],RL); const o=[a[0]+0.01,a[1]-0.03,ft[2]]; if(kk==='L') footL=o; else footR=o; }
  return {hip,lean,tilt,sq,footL,footR,handL:hL,handR:hR};
}
