// scene/orchard/story.js — «Остання груша»-style wordless gag: the last apple (30 s, 900 frames @30fps)
// Two actors: A (hero, faces right) and B (granny, sits on the bench facing left, later walks).
// All poses are authored in WORLD metres with a facing sign F; toLocal() mirrors x so the card can be flipped.
import { clamp, lerp, sstep, easeIO } from '../../rig/anim.js';
import { makeEmotionTrack } from '../../face/faces.js';
export const TOTAL=900;
export const TREE={x:0.62, z:-0.16};
export const BENCH={x:1.42, seat:0.30};
const EASE={lin:t=>t,in:t=>t*t*t,out:t=>1-Math.pow(1-t,3),io:easeIO};
const shOf=(P,hip,lean,sq=1)=>[hip[0]+Math.sin(lean)*P.LT*0.84*sq, hip[1]+Math.cos(lean)*P.LT*0.84*sq];
const pull=(root,t,max)=>{ const dx=t[0]-root[0], dy=t[1]-root[1], d=Math.hypot(dx,dy); return d>max?[root[0]+dx/d*max, root[1]+dy/d*max]:t; };
// pose in LOCAL coords (forward = +x). x is a world x; F mirrors it.
export function mk(P,F,o){ const Lg=P.LTH+P.LSH, A=P.LUA+P.LLA, k=Lg/0.535, sy=0.03+Lg*0.975;
  const hip=[F*o.x, (o.hipY!=null?o.hipY:sy)+(o.hy||0)], lean=o.lean??0.05, sq=o.sq??1, tilt=o.tilt??-0.04;
  const sh=shOf(P,hip,lean,sq), fl=o.fl||[0.1*k,0,0], fr=o.fr||[-0.08*k,0,0], hl=o.hl||[0.07,-A*0.93], hr=o.hr||[-0.05,-A*0.93];
  return {hip,lean,tilt,sq, footL:[hip[0]+fl[0],fl[1],fl[2]||0], footR:[hip[0]+fr[0],fr[1],fr[2]||0], handL:[sh[0]+hl[0],sh[1]+hl[1]], handR:[sh[0]+hr[0],sh[1]+hr[1]]}; }
// key-pose interpolation; a key may carry arcL/arcR (foot lift on the way in) and an ease name
function keys(list){ return f=>{ if(f<=list[0][0]) return list[0][1]; for(let i=0;i<list.length-1;i++){ const [f0,a]=list[i], [f1,b,e,o]=list[i+1];
  if(f<=f1){ const raw=(f-f0)/(f1-f0), t=(EASE[e]||easeIO)(raw); const out={}; for(const k of Object.keys(b)){ const va=a[k], vb=b[k]; out[k]=Array.isArray(vb)?vb.map((v,j)=>lerp(va[j],v,t)):lerp(va,vb,t); }
    if(o&&o.arcL) out.footL=[out.footL[0],out.footL[1]+o.arcL*Math.sin(Math.PI*raw),out.footL[2]]; if(o&&o.arcR) out.footR=[out.footR[0],out.footR[1]+o.arcR*Math.sin(Math.PI*raw),out.footR[2]];
    if(o&&o.hop) out.hip=[out.hip[0],out.hip[1]+o.hop*Math.sin(Math.PI*raw)]; return out; } } return list[list.length-1][1]; }; }
// procedural walk in local coords (always moving +x); T = step period (frames per two steps)
function walker(P,M,f0,f1,x0,x1,T,o={}){ const Lg=P.LTH+P.LSH, A=P.LUA+P.LLA, k=Lg/0.535, sy=0.03+Lg*0.975*(o.knee||0.97);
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
// blend helper: a(f) until t0, b(f) after t1
const blend=(a,b,t0,t1)=>f=>{ const w=sstep(t0,t1,f); if(w<=0) return a(f); if(w>=1) return b(f); const pa=a(f), pb=b(f), o={};
  for(const k of Object.keys(pb)){ const va=pa[k], vb=pb[k]; o[k]=Array.isArray(vb)?vb.map((v,j)=>lerp(va[j],v,w)):lerp(va,vb,w); } return o; };
const safe=(P,p)=>{ const sh=shOf(P,p.hip,p.lean,p.sq), RA=(P.LUA+P.LLA)*0.985, RL=(P.LTH+P.LSH)*0.99; p.handL=pull(sh,p.handL,RA); p.handR=pull(sh,p.handR,RA);
  for(const k of ['footL','footR']){ const ft=p[k]; const a=pull(p.hip,[ft[0]-0.01,ft[1]+0.03],RL); p[k]=[a[0]+0.01,a[1]-0.03,ft[2]]; } return p; };

export function buildStory(PA,MA,PB,MB){
  // ---------------- A: hero ----------------
  const HX=0.13; const Ah=(o)=>mk(PA,1,{x:HX,...o});
  const up=[0.2,0.36], up2=[0.12,0.37];
  const crouch=(d,o={})=>Ah({hy:-d,sq:0.86,lean:0.2,tilt:-0.4,hl:[-0.16,-0.3],hr:[-0.22,-0.27],fl:[0.12,0,0],fr:[-0.1,0,0],...o});
  const take=(o={})=>Ah({hy:0.05,sq:1.08,lean:-0.02,tilt:-0.5,hl:up,hr:up2,fl:[0.1,0,-0.3],fr:[-0.08,0.0,-0.4],...o});
  const apex=(h,o={})=>Ah({hy:h,sq:1.04,lean:-0.04,tilt:-0.55,hl:[0.21,0.37],hr:[0.13,0.38],fl:[0.08,h-0.05,-0.3],fr:[-0.1,h-0.02,-0.5],...o});
  const land=(o={})=>Ah({hy:-0.07,sq:0.88,lean:0.16,tilt:-0.2,hl:[0.2,-0.2],hr:[-0.12,-0.25],...o});
  const stand=(o={})=>Ah(o);
  const fist=[0.13,-0.31], fist2=[-0.12,-0.3];
  const hopPose=(x,o={})=>mk(PA,1,{x,hy:0.02,lean:0.1,tilt:0.1,fl:[0.13,0.24,0.5],fr:[-0.02,0,0],hl:[0.16,-0.26],hr:[0.1,-0.27],...o});
  const AK=[
    [92,stand({tilt:0.0})],
    [100,stand({tilt:-0.55,lean:-0.06}),'out'],
    [112,stand({tilt:-0.5,lean:-0.04,hl:[0.13,-0.2],hr:[0.09,-0.19]})],
    [120,stand({tilt:-0.5,lean:-0.04,hl:[0.15,-0.18],hr:[0.07,-0.21]})],
    // jump 1
    [126,crouch(0.07)],[131,take(),'out'],[139,apex(0.12),'out'],[143,apex(0.13)],[150,land(),'in'],[157,stand({tilt:-0.45})],
    // jump 2
    [168,crouch(0.1)],[174,take(),'out'],[184,apex(0.22),'out'],[188,apex(0.23)],[196,land(),'in'],[204,stand({tilt:-0.4,lean:0.08,hl:fist,hr:fist2})],
    // jump 3 — the big one, almost
    [212,crouch(0.14,{sq:0.8,lean:0.28})],[219,crouch(0.15,{sq:0.79,lean:0.3})],[226,take({sq:1.12}),'out'],[236,apex(0.33,{sq:1.08}),'out'],[243,apex(0.34,{sq:1.1,hl:[0.2,0.39]})],
    [252,land({hy:-0.1,sq:0.82}),'in'],[260,stand({lean:0.12,tilt:0.1,hl:fist,hr:fist2})],
    // tantrum stomps
    [266,stand({lean:0.12,tilt:0.15,hl:fist,hr:fist2,fl:[0.12,0.16,0.1]}),'out'],[271,stand({lean:0.16,tilt:0.2,sq:0.94,hl:fist,hr:fist2}),'in'],
    [278,stand({lean:0.12,tilt:0.15,hl:fist,hr:fist2,fr:[-0.06,0.15,0.1]}),'out'],[283,stand({lean:0.16,tilt:0.2,sq:0.94,hl:fist,hr:fist2}),'in'],
    [298,stand({lean:0.1,tilt:0.05,hl:fist,hr:fist2})],
    // look at the trunk, wind up, KICK
    [312,stand({lean:0.0,tilt:0.0,hl:[0.1,-0.3],hr:[-0.1,-0.3]})],
    [324,stand({lean:-0.12,tilt:0.05,hy:0.0,fl:[-0.22,0.12,-0.6],hr:[0.12,-0.2],hl:[-0.2,-0.18]}),'io',{arcL:0.05}],
    [331,stand({lean:-0.26,tilt:-0.05,fl:[0.41,0.2,0.4],hl:[0.06,0.06],hr:[-0.26,-0.02]}),'out'],
    [336,stand({lean:-0.26,tilt:-0.05,fl:[0.41,0.2,0.4],hl:[0.06,0.06],hr:[-0.26,-0.02]})],
    // ow ow ow — hopping on one leg, holding the foot
    [344,hopPose(HX)],
    ...Array.from({length:6},(_,i)=>[352+i*10,hopPose(HX-0.04*(i+1)),'io',{hop:0.09}]),
    [414,stand({x:HX-0.24,lean:0.05,tilt:0.05})],[420,mk(PA,1,{x:HX,lean:0.05,tilt:0.0,hl:fist,hr:fist2}),'io',{arcL:0.05,arcR:0.04}],
    // take the cap off and THROW it
    [430,stand({lean:0.0,tilt:0.05,hl:[0.06,0.43],hr:fist2})],
    [438,stand({lean:0.0,tilt:0.0,hl:[0.05,0.45],hr:fist2})],
    [448,stand({lean:-0.18,tilt:-0.15,hl:[-0.24,0.26],hr:[0.12,-0.2],fl:[0.16,0,0],fr:[-0.14,0,0]}),'io'],
    [455,stand({lean:0.2,tilt:-0.45,hl:[0.3,0.32],hr:[-0.22,-0.15],fl:[0.16,0,0],fr:[-0.14,0.03,-0.3]}),'out'],
    [466,stand({lean:0.06,tilt:-0.6,hl:[0.2,0.2],hr:[-0.12,-0.25]})],
    [476,stand({lean:0.0,tilt:-0.6})],
    [490,stand({lean:0.24,tilt:0.3,hy:-0.01,hl:[0.06,-0.4],hr:[-0.02,-0.4]})],
    [560,stand({lean:0.24,tilt:0.28,hy:-0.01,hl:[0.06,-0.4],hr:[-0.02,-0.4]})],
    [600,stand({lean:0.05,tilt:0.0,hl:[0.1,-0.34],hr:[-0.08,-0.34]})],
    [684,stand({lean:0.05,tilt:0.0,hl:[0.1,-0.34],hr:[-0.08,-0.34]})],
    [693,stand({lean:-0.05,tilt:-0.55,hl:[0.1,-0.3],hr:[-0.08,-0.3]})],
    [698,stand({lean:-0.05,tilt:-0.58,hl:[0.1,-0.3],hr:[-0.08,-0.3]})],
    // BONK
    [701,stand({hy:-0.06,sq:0.8,lean:0.1,tilt:0.25,hl:[0.22,-0.1],hr:[-0.22,-0.12]}),'out'],
    [708,stand({hy:-0.02,sq:0.96,lean:0.06,tilt:0.2,hl:[0.12,-0.3],hr:[-0.12,-0.3]})],
    [752,stand({lean:0.08,tilt:0.15,hl:[0.12,-0.33],hr:[-0.1,-0.33]})],
    [762,stand({lean:0.06,tilt:0.05,hl:[0.12,-0.33],hr:[-0.1,-0.33]})],
    [766,stand({hy:-0.03,sq:0.9,lean:0.06,tilt:0.12,hl:[0.12,-0.33],hr:[-0.1,-0.33]}),'out'],
    [772,stand({lean:0.08,tilt:0.1})],
    [796,stand({lean:0.15,tilt:0.25,hl:[0.08,-0.38],hr:[-0.04,-0.38]})],
    [808,stand({lean:-0.04,tilt:-0.5})],
    [816,stand({lean:-0.02,tilt:-0.5,hl:[0.22,-0.14],hr:[0.16,-0.12]})],
    [832,stand({lean:-0.02,tilt:-0.45,hl:[0.22,-0.14],hr:[0.16,-0.12]})],
    [836,stand({lean:0.04,tilt:-0.2,sq:0.95,hy:-0.02,hl:[0.22,-0.2],hr:[0.16,-0.18]}),'out'],
    [846,stand({lean:-0.02,tilt:-0.1,hl:[0.2,-0.12],hr:[0.14,-0.1]})],
    [856,stand({lean:-0.1,tilt:-0.25,hl:[0.3,0.29],hr:[-0.14,-0.3]}),'out'],
    [866,stand({lean:-0.12,tilt:-0.28,hy:0.0,hl:[0.3,0.29],hr:[-0.2,-0.22],fl:[0.08,0.1,0.2],fr:[-0.1,0.08,-0.3]}),'out',{hop:0.16}],
    [874,stand({lean:-0.1,tilt:-0.25,sq:0.92,hy:-0.04,hl:[0.3,0.29],hr:[-0.14,-0.3]}),'in'],
    [882,stand({lean:-0.1,tilt:-0.26,hl:[0.3,0.29],hr:[-0.15,-0.3]})],
    [900,stand({lean:-0.1,tilt:-0.26,hl:[0.3,0.29],hr:[-0.15,-0.3]})]];
  const aWalk=walker(PA,MA,0,92,-1.45,HX,20,{lean:0.12,bob:0.035});
  const aKeys=keys(AK);
  const aPose=f=>{ let p=f<92?aWalk(f):(f<100?blend(aWalk,aKeys,92,100)(f):aKeys(f));
    if(f>=704&&f<760){ const w=sstep(704,708,f)*(1-sstep(748,760,f)); p.lean+=0.09*Math.sin((f-704)*0.45)*w; p.tilt+=0.12*Math.sin((f-704)*0.45+1)*w; }
    if(f>=490&&f<560){ p.hip=[p.hip[0],p.hip[1]-0.008*Math.sin((f-490)*0.12)]; }
    return safe(PA,{...p}); };
  const aEmo=makeEmotionTrack([[0,'happy'],[100,'surprised'],[112,'happy'],[160,'neutral'],[200,'angry'],[300,'angry'],[332,'surprised'],[338,'scared'],[346,'sad'],[416,'angry'],
    [468,'surprised'],[480,'sad'],[598,'surprised'],[612,'sad'],[690,'surprised'],[700,'scared'],[722,'sad'],[764,'surprised'],[772,'sad'],[806,'neutral'],[834,'surprised'],[843,'happy']],
    [40,186,304,520,640,782,890]);
  // ---------------- B: granny ----------------
  const LgB=PB.LTH+PB.LSH, AB=PB.LUA+PB.LLA, SEAT=BENCH.seat+0.035;
  const sit=(F,o={})=>mk(PB,F,{x:BENCH.x,hipY:SEAT,lean:-0.04,tilt:-0.02,fl:[0.27,0,0],fr:[0.22,0,0],hl:[0.2,-0.12],hr:[0.13,-0.2],...o});
  const laugh=(F,i)=>sit(F,{lean:i%2?-0.12:-0.02,tilt:i%2?-0.25:-0.1,hr:[0.15,-0.16]});
  const GX=0.97; const gs=(o={})=>mk(PB,-1,{x:GX,lean:0.12,tilt:-0.02,hl:[0.22,-AB*0.68],fl:[0.08,0,0],fr:[-0.07,0,0],...o});
  const BK1=[[0,sit(-1)],[130,sit(-1)],[140,sit(-1,{tilt:-0.12})],[330,sit(-1,{tilt:-0.12})],[338,sit(-1,{lean:-0.12,tilt:-0.2})],
    ...Array.from({length:12},(_,i)=>[344+i*6,laugh(-1,i)]),[420,sit(-1,{tilt:-0.08})],[470,sit(-1,{tilt:-0.12})],
    ...Array.from({length:10},(_,i)=>[476+i*6,laugh(-1,i)]),[540,sit(-1,{tilt:-0.08})],
    [560,sit(-1,{tilt:-0.08})],[572,sit(-1,{lean:0.5,tilt:-0.1,hl:[0.24,-0.1]}),'io'],[586,mk(PB,-1,{x:BENCH.x-0.02,lean:0.2,fl:[0.05,0,0],fr:[-0.06,0,0],hl:[0.22,-AB*0.68]}),'out'],
    [592,mk(PB,-1,{x:BENCH.x-0.02,lean:0.1,hl:[0.22,-AB*0.68]})]];
  const bWalk1=walker(PB,MB,592,660,-(BENCH.x-0.02),-GX,26,{cane:true,lean:0.14,bob:0.018,lift:0.05,stride:0.8,swing:0.5});
  // at the tree: poke the trunk root with the cane, hold the hand out, catch, bite
  const BK2=[[662,gs()],[672,gs({lean:0.2,tilt:-0.1,hl:[0.17,-AB*0.6]})],[680,gs({lean:0.26,tilt:-0.05,hl:[0.29,-AB*0.66]}),'out'],[684,gs({lean:0.22,tilt:-0.15,hl:[0.22,-AB*0.68]})],
    [692,gs({lean:0.02,tilt:-0.4})],[702,gs({lean:0.02,tilt:-0.3,hr:[0.3,0.02]})],[714,gs({lean:0.06,tilt:-0.15,hr:[0.34,0.0]})],
    [719,gs({lean:0.1,tilt:-0.1,sq:0.96,hr:[0.32,-0.04]}),'out'],[726,gs({lean:0.02,tilt:-0.1,hr:[0.26,0.04]})],
    [736,gs({lean:-0.02,tilt:-0.15,hr:[0.2,0.2]})],[740,gs({lean:0.06,tilt:-0.05,sq:0.95,hr:[0.19,0.19]}),'out'],[748,gs({lean:0.0,tilt:-0.18,hr:[0.16,0.03]})],
    [760,gs({lean:0.0,tilt:-0.15,hr:[0.16,0.0]})],[800,gs({tilt:-0.12,hr:[0.15,0.0]})],[834,gs({tilt:-0.2,lean:-0.04,hr:[0.15,0.02]})],[842,gs({tilt:-0.25,lean:-0.08,hr:[0.15,0.04]})],
    [870,gs({tilt:-0.1,hr:[0.18,0.12]})],[880,gs({tilt:-0.05,hr:[0.19,0.19]})],[884,gs({lean:0.06,sq:0.96,hr:[0.19,0.19]}),'out'],[892,gs({hr:[0.16,0.04]})],[900,gs({hr:[0.16,0.02]})]];
  const bWalk2=walker(PB,MB,792,858,GX,BENCH.x-0.02,26,{cane:true,lean:0.14,bob:0.018,lift:0.05,stride:0.8,swing:0});
  const BK3=[[858,mk(PB,1,{x:BENCH.x-0.02,lean:0.1,hl:[0.22,-AB*0.68],hr:[0.12,-0.05]})],[868,mk(PB,1,{x:BENCH.x,lean:0.45,hipY:SEAT+0.08,fl:[0.2,0,0],fr:[0.16,0,0],hl:[0.24,-0.1],hr:[0.12,-0.05]}),'io'],
    [878,sit(1,{hr:[0.12,0.0]}),'out'],[900,sit(1,{tilt:-0.08,hr:[0.12,0.02]})]];
  const k1=keys(BK1), k2=keys(BK2), k3=keys(BK3);
  const bSeg=f=>{ if(f<592) return {F:-1,p:k1(f)}; if(f<662) return {F:-1,p:blend(k1,bWalk1,588,596)(f)}; return {F:-1,p:blend(bWalk1,k2,660,668)(f)};
    if(f<858){ const w=bWalk2(f); w.handR=[shOf(PB,w.hip,w.lean)[0]+0.12,shOf(PB,w.hip,w.lean)[1]-0.05]; return {F:1,p:w}; } return {F:1,p:blend(f=>{ const w=bWalk2(f); w.handR=[shOf(PB,w.hip,w.lean)[0]+0.12,shOf(PB,w.hip,w.lean)[1]-0.05]; return w; },k3,858,862)(f)}; };
  const bPose=f=>{ const s=bSeg(f); return {F:s.F,p:safe(PB,{...s.p})}; };
  const bEmo=makeEmotionTrack([[0,'neutral'],[140,'smug'],[334,'surprised'],[344,'happy'],[420,'smug'],[472,'happy'],[536,'smug'],[690,'smug'],[700,'surprised'],[712,'smug'],
    [732,'happy'],[766,'smug'],[836,'surprised'],[848,'smug'],[882,'happy']],[60,226,404,566,650,762,850]);
  // ---------------- beats (timings used by props / camera / fx) ----------------
  const B={kick:332, throwRel:456, capStick:472, poke:680, bonk:701, catchB:719, bite:740, capLand:766, apple2Catch:834};
  const KEYF=[30,100,139,240,272,333,372,456,484,620,681,701,719,741,766,862];
  return {aPose,aEmo,bPose,bEmo,B,KEYF,HX};
}
