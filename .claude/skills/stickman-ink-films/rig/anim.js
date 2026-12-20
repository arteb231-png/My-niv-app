// rig/anim.js — easing, keyframe tracks, two-bone IK and the 2D stick rig (stickman-kit)
export const FPS = 30;
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const EASE={lin:t=>t,in:t=>t*t*t,out:t=>1-Math.pow(1-t,3),io:easeIO,sin:t=>0.5-0.5*Math.cos(Math.PI*t)};
export function track(keys){
  return f=>{
    if(f<=keys[0][0]) return keys[0][1];
    for(let i=0;i<keys.length-1;i++){
      const [f0,v0]=keys[i],[f1,v1,e]=keys[i+1];
      if(f<=f1){const t=(EASE[e]||easeIO)((f-f0)/(f1-f0));
        return Array.isArray(v0)?v0.map((a,j)=>lerp(a,v1[j],t)):lerp(v0,v1,t);}
    }
    return keys[keys.length-1][1];
  };
}
// foot keys: [f, x, y, ang, arc, ease]
export function footTrack(keys){
  return f=>{
    if(f<=keys[0][0]) return keys[0].slice(1,4);
    for(let i=0;i<keys.length-1;i++){
      const a=keys[i], b=keys[i+1];
      if(f<=b[0]){ const raw=(f-a[0])/(b[0]-a[0]); const t=(EASE[b[5]]||easeIO)(raw);
        return [lerp(a[1],b[1],t), lerp(a[2],b[2],t)+(b[4]||0)*Math.sin(Math.PI*raw), lerp(a[3],b[3],t)]; }
    }
    const k=keys[keys.length-1]; return [k[1],k[2],k[3]];
  };
}
export const LT=0.30, LUA=0.215, LLA=0.215, LTH=0.27, LSH=0.265, HR=0.2;
// default proportions (= the v4 hero). A character spec overrides these via spec.body
export const PROP0={LT,LUA,LLA,LTH,LSH,HR};
export const hipX=f=>-1.6+0.036*f;

export function ik2(a,t,l1,l2,sign){
  const dx=t[0]-a[0], dy=t[1]-a[1]; let d=Math.hypot(dx,dy);
  const s=d>l1+l2-1e-4? d/(l1+l2-1e-4):1; const L1=l1*s, L2=l2*s; d=Math.max(d,1e-4);
  const A=Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)); const th=Math.atan2(dy,dx)+sign*A;
  return [a[0]+L1*Math.cos(th), a[1]+L1*Math.sin(th)];
}
export function rig(p,P=PROP0){ const {LT,LUA,LLA,LTH,LSH,HR}=P;
  const sq=p.sq, ln=p.lean, up=[Math.sin(ln),Math.cos(ln)], hip=p.hip;
  const chest=[hip[0]+up[0]*LT*sq, hip[1]+up[1]*LT*sq];
  const sh=[hip[0]+up[0]*LT*0.84*sq, hip[1]+up[1]*LT*0.84*sq];
  const ha=ln*0.62+p.tilt, hup=[Math.sin(ha),Math.cos(ha)];
  const neck=[chest[0]+up[0]*0.035, chest[1]+up[1]*0.035];
  const head=[neck[0]+hup[0]*HR*0.92*sq, neck[1]+hup[1]*HR*0.92*sq];
  const ankL=[p.footL[0]-0.01, p.footL[1]+0.03], ankR=[p.footR[0]-0.01, p.footR[1]+0.03];
  return { hip, chest, sh, neck, head, ha, hup, up, sq, hold:p.hold,
    kneeL:ik2(hip,ankL,LTH,LSH,1), ankL, kneeR:ik2(hip,ankR,LTH,LSH,1), ankR,
    elbL:ik2(sh,p.handL,LUA,LLA,-1), handL:p.handL, elbR:ik2(sh,p.handR,LUA,LLA,-1), handR:p.handR,
    footAngL:p.footL[2], footAngR:p.footR[2], facing:p.lookAtCamera?'front':(p.facing||null), squash:p.squash??1, dust:p.dust||null, F:p.F??null, gaze:p.gaze||null, lookAt:p.lookAt||null };
}
