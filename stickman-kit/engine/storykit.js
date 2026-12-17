// engine/storykit.js — pose authoring for films: pose builder, key-pose interpolation, procedural walk,
// blending segments, facing flips, bone-length safety, emotion tracks. Poses are authored in WORLD metres
// on the actor's card plane with a facing sign F (1 = faces +x / screen right, -1 = faces -x).
// Extracted from scene/orchard/story.js (generalised; orchard keeps its own copy so its render stays identical).
import { clamp, lerp, sstep, easeIO } from '../rig/anim.js';
export { makeEmotionTrack } from '../face/faces.js';
const EASE={lin:t=>t,in:t=>t*t*t,out:t=>1-Math.pow(1-t,3),io:easeIO,sin:t=>0.5-0.5*Math.cos(Math.PI*t)};
export const shOf=(P,hip,lean,sq=1)=>[hip[0]+Math.sin(lean)*P.LT*0.84*sq, hip[1]+Math.cos(lean)*P.LT*0.84*sq];
const pull=(root,t,max)=>{ const dx=t[0]-root[0], dy=t[1]-root[1], d=Math.hypot(dx,dy); return d>max?[root[0]+dx/d*max, root[1]+dy/d*max]:t; };
export const standHip=P=>0.03+(P.LTH+P.LSH)*0.975;
// mk(P,F,o): o = {x, hipY, hy, lean, tilt, sq, fl:[dx,y,ang], fr, hl:[dx,dy from shoulder], hr, ...extra}
// feet/hands offsets are in the actor's LOCAL frame (forward = +x); F mirrors them.
export function mk(P,F,o){ const Lg=P.LTH+P.LSH, A=P.LUA+P.LLA, k=Lg/0.535, sy=0.03+Lg*0.975;
  const hip=[F*o.x, (o.hipY!=null?o.hipY:sy)+(o.hy||0)], lean=o.lean??0.05, sq=o.sq??1, tilt=o.tilt??-0.04;
  const sh=shOf(P,hip,lean,sq), fl=o.fl||[0.1*k,0,0], fr=o.fr||[-0.08*k,0,0], hl=o.hl||[0.07,-A*0.93], hr=o.hr||[-0.05,-A*0.93];
  const out={hip,lean,tilt,sq, footL:[hip[0]+fl[0],fl[1],fl[2]||0], footR:[hip[0]+fr[0],fr[1],fr[2]||0], handL:[sh[0]+hl[0],sh[1]+hl[1]], handR:[sh[0]+hr[0],sh[1]+hr[1]]};
  for(const k2 of Object.keys(o)) if(!(k2 in out) && !['x','hipY','hy','fl','fr','hl','hr'].includes(k2)) out[k2]=o[k2];
  return out; }
// keys(list): list of [frame, pose, ease?, {arcL,arcR,hop}?] ; ease is one of lin|in|out|io|sin (default io)
export function keys(list){ return f=>{ if(f<=list[0][0]) return list[0][1]; for(let i=0;i<list.length-1;i++){ const [f0,a]=list[i], [f1,b,e,o]=list[i+1];
  if(f<=f1){ const raw=(f-f0)/(f1-f0), t=(EASE[e]||easeIO)(raw); const out={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; out[k]=Array.isArray(vb)?vb.map((v,j)=>lerp(va[j],v,t)):lerp(va,vb,t); }
    if(o&&o.arcL) out.footL=[out.footL[0],out.footL[1]+o.arcL*Math.sin(Math.PI*raw),out.footL[2]]; if(o&&o.arcR) out.footR=[out.footR[0],out.footR[1]+o.arcR*Math.sin(Math.PI*raw),out.footR[2]];
    if(o&&o.hop) out.hip=[out.hip[0],out.hip[1]+o.hop*Math.sin(Math.PI*raw)]; return out; } } return list[list.length-1][1]; }; }
// walker: procedural walk in LOCAL coords, always moving +x (to go left, use negative world x and F=-1).
// T = frames per two steps. o: {lean,bob,lift,stride,swing,knee,tilt,cane}
export function walker(P,M,f0,f1,x0,x1,T,o={}){ const Lg=P.LTH+P.LSH, A=P.LUA+P.LLA, k=Lg/0.535, sy=0.03+Lg*0.975*(o.knee||0.97);
  const v=(x1-x0)/(f1-f0), hx=g=>x0+v*clamp(g-f0,0,f1-f0), sw=0.42*T, lift=(o.lift||0.075)*k, lead=0.13*k*(o.stride||1);
  const footAt=off=>{ const c=f=>f-f0-off; return f=>{ const cc0=c(f); const init=hx(f0)+(off?-0.05:0.07)*k; if(cc0<0) return [init,0,0];
    let j=Math.floor(cc0/T); const lastJ=Math.floor((f1-f0-off)/T); const plant=jj=>jj<0?init:hx(f0+off+jj*T+sw)+lead; if(j>lastJ) return [plant(lastJ),0,0];
    const cc=cc0-j*T; if(cc<sw){ const t=cc/sw; return [lerp(plant(j-1),plant(j),easeIO(t)), lift*Math.sin(Math.PI*t), lerp(-0.45,0.12,t)]; } return [plant(j),0,0]; }; };
  const fL=footAt(0), fR=footAt(T/2);
  return f=>{ const g=clamp(f,f0,f1+T), mv=f<f1?1:0; const ph=2*Math.PI*(f-f0)/T; const hy=sy+(o.bob||0.03)*(1-Math.cos(2*ph))/2*mv;
    const lean=(o.lean??0.1)+0.025*Math.sin(2*ph)*mv, hip=[hx(f),hy], sh=shOf(P,hip,lean), s=-Math.cos(ph-0.8)*mv*(o.swing??1);
    const p={hip,lean,tilt:(o.tilt??-0.05)+0.03*Math.sin(2*ph)*mv,sq:1,footL:fL(f),footR:fR(f),
      handL:[sh[0]+0.07+0.19*s,sh[1]-A*0.9+0.05*Math.abs(s)], handR:[sh[0]-0.05-0.19*s,sh[1]-A*0.9+0.05*Math.abs(s)]};
    if(o.cane) p.handL=[sh[0]+0.22,sh[1]-A*0.68+0.02*Math.sin(ph)];
    return p; }; }
// blend(a,b,t0,t1): a(f) before t0, b(f) after t1, smooth in between (use 6-10 frames at segment joins)
export const blend=(a,b,t0,t1)=>f=>{ const w=sstep(t0,t1,f); if(w<=0) return a(f); if(w>=1) return b(f); const pa=a(f), pb=b(f), o={};
  for(const k of new Set([...Object.keys(pa),...Object.keys(pb)])){ const va=pa[k]??pb[k], vb=pb[k]??pa[k]; o[k]=Array.isArray(vb)?vb.map((v,j)=>lerp(va[j],v,w)):lerp(va,vb,w); } return o; };
// safe: clamp hands/feet to bone length so IK never stretches
export const safe=(P,p)=>{ const sh=shOf(P,p.hip,p.lean,p.sq), RA=(P.LUA+P.LLA)*0.985, RL=(P.LTH+P.LSH)*0.99; p.handL=pull(sh,p.handL,RA); p.handR=pull(sh,p.handR,RA);
  for(const k of ['footL','footR']){ const ft=p[k]; const a=pull(p.hip,[ft[0]-0.01,ft[1]+0.03],RL); p[k]=[a[0]+0.01,a[1]-0.03,ft[2]]; } return p; };
// segments: [[untilFrame, facing, poseFn], ...] -> f => {F, p}; facing flips = mirror the card (scale.x = F)
export function segments(list){ return f=>{ for(const s of list) if(f<s[0]) return {F:s[1],p:s[2](f)}; const s=list[list.length-1]; return {F:s[1],p:s[2](f)}; }; }
// a named library pose (rig/poses.js) placed at world x, as a story pose
export { keyPose } from '../rig/poses.js';
