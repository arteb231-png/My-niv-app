// engine/storykit.js — pose authoring for films: pose builder, key-pose interpolation, procedural walk,
// blending segments, facing flips, bone-length safety, emotion tracks. Poses are authored in WORLD metres
// on the actor's card plane with a facing sign F (1 = faces +x / screen right, -1 = faces -x).
// Extracted from scene/orchard/story.js (generalised; orchard keeps its own copy so its render stays identical).
import { clamp, lerp, sstep, easeIO } from '../rig/anim.js';
import { makeEmotionTrack } from '../face/faces.js';
import { EASE as MEASE } from './motion.js';
export { makeEmotionTrack };
const EASE={lin:t=>t,in:t=>t*t*t,out:t=>1-Math.pow(1-t,3),io:easeIO,sin:t=>0.5-0.5*Math.cos(Math.PI*t),
  // Dec 2026 (engine/motion.js): strong curves + springs. eout = arrivals, eio = travel, spring/springSoft/bounce = arrivals with weight (overshoot, then settle), settle = critically damped.
  eout:MEASE.out, eio:MEASE.inOut, drawer:MEASE.drawer, spring:MEASE.spring, springSoft:MEASE.springSoft, bounce:MEASE.bounce, settle:MEASE.settle};
export const shOf=(P,hip,lean,sq=1)=>[hip[0]+Math.sin(lean)*P.LT*0.84*sq, hip[1]+Math.cos(lean)*P.LT*0.84*sq];
const pull=(root,t,max)=>{ const dx=t[0]-root[0], dy=t[1]-root[1], d=Math.hypot(dx,dy); return d>max?[root[0]+dx/d*max, root[1]+dy/d*max]:t; };
export const standHip=P=>0.03+(P.LTH+P.LSH)*0.975;
// mk(P,F,o): o = {x, hipY, hy, lean, tilt, sq, fl:[dx,y,ang], fr, hl:[dx,dy from shoulder], hr, ...extra}
// feet/hands offsets are in the actor's LOCAL frame (forward = +x); F mirrors them.
export function mk(P,F,o){ const Lg=P.LTH+P.LSH, A=P.LUA+P.LLA, k=Lg/0.535, sy=0.03+Lg*0.975;
  const hip=[F*o.x, (o.hipY!=null?o.hipY:sy)+(o.hy||0)], lean=o.lean??0.05, sq=o.sq??1, tilt=o.tilt??-0.04;
  const sh=shOf(P,hip,lean,sq), fl=o.fl||[0.1*k,0,0], fr=o.fr||[-0.08*k,0,0], hl=o.hl||[0.07,-A*0.93], hr=o.hr||[-0.05,-A*0.93];
  const out={F,hip,lean,tilt,sq, footL:[hip[0]+fl[0],fl[1],fl[2]||0], footR:[hip[0]+fr[0],fr[1],fr[2]||0], handL:[sh[0]+hl[0],sh[1]+hl[1]], handR:[sh[0]+hr[0],sh[1]+hr[1]]};
  for(const k2 of Object.keys(o)) if(!(k2 in out) && !['x','hipY','hy','fl','fr','hl','hr'].includes(k2)) out[k2]=o[k2];
  return out; }
// keys(list): list of [frame, pose, ease?, {arcL,arcR,hop}?] ; ease is one of lin|in|out|io|sin|eout|eio|drawer|spring|springSoft|bounce|settle (default io)
// Springs overshoot the target pose and settle on it: use them for a hand landing on a point, a head snapping round, a jump landing.
export function keys(list){ return f=>{ if(f<=list[0][0]) return list[0][1]; for(let i=0;i<list.length-1;i++){ const [f0,a]=list[i], [f1,b,e,o]=list[i+1];
  if(f<=f1){ const raw=(f-f0)/(f1-f0), t=(EASE[e]||easeIO)(raw); const out={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; out[k]=(typeof vb==='number'&&typeof va==='number')?lerp(va,vb,t):(Array.isArray(vb)&&typeof vb[0]==='number')?vb.map((v,j)=>lerp(va[j],v,t)):(t<0.5?va:vb); }
    if(o&&o.arcL) out.footL=[out.footL[0],out.footL[1]+o.arcL*Math.sin(Math.PI*raw),out.footL[2]]; if(o&&o.arcR) out.footR=[out.footR[0],out.footR[1]+o.arcR*Math.sin(Math.PI*raw),out.footR[2]];
    if(o&&o.hop) out.hip=[out.hip[0],out.hip[1]+o.hop*Math.sin(Math.PI*raw)]; return out; } } return list[list.length-1][1]; }; }
// walker: procedural walk in LOCAL coords, always moving +x (to go left, use negative world x and F=-1).
// T = frames per two steps. o: {lean,bob,lift,stride,swing,knee,tilt,cane}
// walker v2 (Dec 2026): eases in over the first half step and out over the last (no instant start/stop), the hip is lowest at
// each heel strike (real walk rhythm), arms and bob grow with speed, the body leans into the start and settles at the stop,
// the head follows a beat late, and the character's spec.motion (walkBounce, armSwing, stride, energy) gives each one its own gait.
// o.ease=false restores the old constant-speed walk; o.personal=false ignores spec.motion.
export function walker(P,M,f0,f1,x0,x1,T,o={}){ const Lg=P.LTH+P.LSH, A=P.LUA+P.LLA, k=Lg/0.535, sy=0.03+Lg*0.975*(o.knee||0.97);
  const Mo=(o.personal===false||!M)?{}:M, bobK=Mo.walkBounce??1, swK=Mo.armSwing??1, stK=Mo.stride??1, en=Mo.energy??1;
  const D=Math.max(1,f1-f0), ea=o.ease===false?0:Math.min(T*0.55,D/3), V=ea?(x1-x0)/(D-ea):(x1-x0)/D;
  const sAt=tt=>{ const u=clamp(tt,0,D); if(!ea) return V*u; if(u<ea) return V*u*u/(2*ea); if(u>D-ea){ const r=D-u; return (x1-x0)-V*r*r/(2*ea); } return V*(u-ea/2); };
  const spdAt=tt=>{ if(tt<0||tt>D) return 0; if(!ea) return 1; return Math.min(1,tt/ea,(D-tt)/ea); };
  const hx=g=>x0+sAt(g-f0), sw=0.42*T, lift=(o.lift||0.075)*k*(0.85+0.15*en), lead=0.13*k*(o.stride||1)*(0.85+0.15*stK);
  const footAt=off=>{ const c=f=>f-f0-off; return f=>{ const cc0=c(f); const init=hx(f0)+(off?-0.05:0.07)*k; if(cc0<0) return [init,0,0];
    let j=Math.floor(cc0/T); const lastJ=Math.floor((f1-f0-off)/T); const plant=jj=>jj<0?init:hx(f0+off+jj*T+sw)+lead; if(j>lastJ) return [plant(lastJ),0,0];
    const cc=cc0-j*T; if(cc<sw){ const t=cc/sw; return [lerp(plant(j-1),plant(j),easeIO(t)), lift*Math.sin(Math.PI*t)*(0.6+0.4*Math.sin(Math.PI*t)), lerp(-0.45,0.12,easeIO(t))]; } return [plant(j),0,0]; }; };
  const fL=footAt(0), fR=footAt(T/2), phc=2*Math.PI*sw/T;
  return f=>{ const tt=f-f0, sp=spdAt(tt), sp2=sp*sp*(3-2*sp); const ph=2*Math.PI*tt/T;
    const acc=ea&&tt>=0&&tt<=D?(tt<ea?1-tt/ea:tt>D-ea?-(1-(D-tt)/ea):0):0;              // +1 starting … −1 stopping
    const hy=sy+(o.bob||0.03)*bobK*(1-Math.cos(2*(ph-phc)))/2*sp2;
    const lean=(o.lean??0.1)+0.025*Math.sin(2*(ph-phc))*sp2+0.06*acc*(o.leanAcc??1), hip=[hx(f),hy], sh=shOf(P,hip,lean);
    const s=-Math.cos(ph-0.8)*sp2*(o.swing??1)*(0.8+0.2*swK), s2=-Math.cos(ph-1.25)*sp2*(o.swing??1)*(0.8+0.2*swK);   // hands trail the shoulder a little
    const p={hip,lean,tilt:(o.tilt??-0.05)+0.03*Math.sin(2*(ph-phc)-0.9)*sp2-0.04*acc,sq:1,footL:fL(f),footR:fR(f),
      handL:[sh[0]+0.07+0.19*s2,sh[1]-A*0.9+0.05*Math.abs(s)], handR:[sh[0]-0.05-0.19*s2,sh[1]-A*0.9+0.05*Math.abs(s)]};
    if(o.cane) p.handL=[sh[0]+0.22,sh[1]-A*0.68+0.02*Math.sin(ph)];
    return p; }; }
// blend(a,b,t0,t1,ease?): a(f) before t0, b(f) after t1, smooth in between (use 6-10 frames at segment joins).
// ease (optional): a name from EASE above ('spring' = the new pose overshoots a little and settles) or a function t->w.
export const blend=(a,b,t0,t1,ease)=>f=>{ const w=ease?(EASE[ease]||ease)(Math.min(1,Math.max(0,(f-t0)/Math.max(1,t1-t0)))):sstep(t0,t1,f); if(w<=0) return a(f); if(w>=1&&(f>=t1||!ease)) return b(f); const pa=a(f), pb=b(f), o={};
  for(const k of new Set([...Object.keys(pa),...Object.keys(pb)])){ const va=pa[k]??pb[k], vb=pb[k]??pa[k]; o[k]=(typeof vb==='number'&&typeof va==='number')?lerp(va,vb,w):(Array.isArray(vb)&&typeof vb[0]==='number')?vb.map((v,j)=>lerp(va[j],v,w)):(w<0.5?va:vb); } return o; };
// safe: clamp hands/feet to bone length so IK never stretches
export const safe=(P,p)=>{ const sh=shOf(P,p.hip,p.lean,p.sq), RA=(P.LUA+P.LLA)*0.985, RL=(P.LTH+P.LSH)*0.99; p.handL=pull(sh,p.handL,RA); p.handR=pull(sh,p.handR,RA);
  for(const k of ['footL','footR']){ const ft=p[k]; const a=pull(p.hip,[ft[0]-0.01,ft[1]+0.03],RL); p[k]=[a[0]+0.01,a[1]-0.03,ft[2]]; } return p; };
// segments: [[untilFrame, facing, poseFn], ...] -> f => {F, p}; facing flips = mirror the card (scale.x = F)
export function segments(list){ return f=>{ for(const s of list) if(f<s[0]) return {F:s[1],p:s[2](f)}; const s=list[list.length-1]; return {F:s[1],p:s[2](f)}; }; }
// a named library pose (rig/poses.js) placed at world x, as a story pose
export { keyPose } from '../rig/poses.js';

// ---------- gestures & emotions library (rig/gestures.js, face/faces.js) ----------
import { gesturePose, GESTURE_EMO, GESTURE_NAMES } from '../rig/gestures.js';
import { emoName, EMOTION_NAMES } from '../face/faces.js';
export { GESTURE_NAMES, EMOTION_NAMES };
// gesture(name,P,M,F,x,f0,f1,o) -> f => pose  (phase u runs 0..1 over f0..f1, holds after; o.to = world x to travel to, e.g. run)
//   names: run jump fall point shrug facepalm wave cry laugh cheer think bow scared angry_stomp sit_ground
export function gesture(name,P,M,F,x,f0,f1,o={}){ return f=>{ const u=clamp((f-f0)/Math.max(1,f1-f0),0,1); const xx=o.to!=null?lerp(x,o.to,easeIO(u)):x; return gesturePose(name,P,M,F,xx,u,f,o); }; }
// act(name,...) -> {pose, emo}: the gesture plus its matching emotion track (override with o.emo)
export function act(name,P,M,F,x,f0,f1,o={}){ const pose=gesture(name,P,M,F,x,f0,f1,o); const e=emoName(o.emo||GESTURE_EMO[name]||'neutral'); return {pose, emo:makeEmotionTrack([[0,o.before||'neutral'],[f0,e]],o.blinks||[f0+30])}; }
// emotion(name) -> a constant emotion track (aliases: surprise anger joy laugh sadness fear smug cry shock rage)
export const emotion=(name,blinks=[])=>makeEmotionTrack([[0,emoName(name)]],blinks);

// ---------- LIFE: lip-sync + face FX tracks (rig/character.js draws them; auto-blink + breathing are on by default) ----------
// talkTrack(T, lines, o) -> f => mouth 0..1 while this actor speaks, null otherwise (the emotion's mouth is kept).
//   T = loadTiming(...) result; lines = ['hook','plan'] phrase ids | 'all' | {speaker:'dad'} (phrases with p.speaker);
//   uses T.lipsync.env (tools/vo.py / tools/lipsync.py: per-frame RMS envelope) and falls back to a deterministic syllable
//   pattern (syllables of the line spread over its time) when no audio envelope exists (silent / estimated timing).
//   Attach in main.js:  actors[i].man.setTalk(story.actors[i].talk)   (the template does it)
export function talkTrack(T,lines='all',o={}){ const P=T.phrases||[], fps=T.fps||30, env=T.lipsync&&T.lipsync.env, efps=(T.lipsync&&T.lipsync.fps)||fps;
  const sel=P.filter(p=>lines==='all'||(Array.isArray(lines)&&lines.includes(p.id))||(lines&&lines.speaker&&p.speaker===lines.speaker));
  const VOW=/[аеєиіїоуюяaeiouy]/gi, seed=o.seed??1.7;
  const rng=sel.map(p=>{ const f0=Math.round(p.start*fps), f1=Math.round(p.end*fps); const syl=Math.max(1,((p.spoken||p.text||'').match(VOW)||[]).length); return {f0,f1,rate:syl/Math.max(0.3,p.end-p.start),gaps:(p.gaps||[]).map(g=>[Math.round((p.start+g[0])*fps),Math.round((p.start+g[1])*fps)])}; });
  const shp=T.lipsync&&T.lipsync.shape, VW=/[іиеєїaei]/i, VR=/[оуюou]/i;
  const fn=f=>{ const r=rng.find(q=>f>=q.f0-1&&f<=q.f1+1); if(!r) return null; if(r.gaps.some(g=>f>=g[0]&&f<=g[1])) return 0;
    if(env&&env.length){ const i=Math.round(f*efps/fps); return Math.min(1,env[Math.max(0,Math.min(env.length-1,i))]*(o.gain??1)); }
    const t=(f-r.f0)/fps, ph=2*Math.PI*r.rate*t+seed, n=0.5+0.5*Math.sin(ph*1.7+Math.sin(t*3.1+seed));
    return Math.max(0,Math.min(1,(0.55+0.45*Math.sin(ph))*(0.6+0.4*n)*Math.min(1,(f-r.f0+1)/3)*Math.min(1,(r.f1-f+1)/3))); };
  // fn.shape(f): mouth shape -1 round (о, у) … +1 wide (і, е) — from the audio (lipsync.shape), else from the line's vowels in order
  fn.shape=f=>{ const r=rng.find(q=>f>=q.f0-1&&f<=q.f1+1); if(!r) return 0;
    if(shp&&shp.length){ const i=Math.round(f*efps/fps); return shp[Math.max(0,Math.min(shp.length-1,i))]; }
    const p=sel[rng.indexOf(r)], vs=((p.spoken||p.text||'').match(VOW)||[]); if(!vs.length) return 0;
    const u=(f-r.f0)/Math.max(1,r.f1-r.f0), ch=vs[Math.min(vs.length-1,Math.floor(u*vs.length))]; return VW.test(ch)?0.7:VR.test(ch)?-0.8:0; };
  return fn; }
// fx(name, f0, f1, {k, fade}) — one face FX event; faceFx(...events) -> f => active list for man.setFaceFx(...)
//   names: blush red_face sweat steam sparks hearts question exclamation   (e.g. «почервонів, як буряк» = fx('red_face',HOOK,HOOK+60))
export const FX_NAMES=['blush','red_face','sweat','steam','sparks','hearts','question','exclamation'];
export function fx(name,f0,f1,o={}){ if(!FX_NAMES.includes(name)) console.warn('storykit.fx: unknown face FX '+name+' ('+FX_NAMES.join(' ')+')'); return {name,f0,f1:f1??f0+45,k:o.k??1,fade:o.fade??6}; }
export function faceFx(...ev){ const E=ev.flat().filter(Boolean); return f=>E.filter(e=>f>=e.f0-e.fade&&f<=e.f1+e.fade).map(e=>({name:e.name,t:f-e.f0,k:e.k*Math.min(1,(f-e.f0+e.fade)/e.fade,(e.f1+e.fade-f)/e.fade)})); }

// ---------- LIVELIER ANIMATION: facing / turn, walk styles, deterministic footstep dust ----------
export const FACING_NAMES=['side','three_quarter','front'];
export function turn(facing='front'){ return facing==='front'?{facing:'front',lookAtCamera:true}:{facing:facing==='3/4'?'three_quarter':facing,lookAtCamera:false}; }
export const WALK_STYLES={
  normal:   {T:24, lean:0.10, bob:0.030, lift:0.075, stride:1.00, swing:1.00, knee:0.97, tilt:-0.05, dust:false},
  sneak:    {T:32, lean:0.34, bob:0.018, lift:0.125, stride:0.78, swing:0.45, knee:0.84, tilt:0.12,  dust:false, sneakHands:true},
  run:      {T:14, lean:0.32, bob:0.065, lift:0.150, stride:1.35, swing:1.75, knee:0.92, tilt:-0.08, dust:true,  squashAmp:0.07},
  slump:    {T:34, lean:0.25, bob:0.010, lift:0.028, stride:0.72, swing:0.30, knee:0.94, tilt:0.38,  dust:false},
  confident:{T:20, lean:-0.08,bob:0.048, lift:0.088, stride:1.15, swing:1.55, knee:0.985,tilt:-0.18, dust:false},
  bounce:   {T:18, lean:0.04, bob:0.095, lift:0.120, stride:1.05, swing:1.35, knee:0.95, tilt:-0.15, dust:true,  squashAmp:0.09},
};
export const WALK_STYLE_NAMES=Object.keys(WALK_STYLES);
// deterministic footstep dust puffs for any frame f given step period T and active interval [f0, f1]
export function stepDustAt(f, f0, f1, T, xAt, dir=1){
  const puffs=[]; const half=T/2, life=9;
  for(let step=0; step*half <= (f1-f0)+half; step++){
    const fs=f0+step*half+0.42*T; // foot plant frame
    const age=f-fs;
    if(age>=0 && age<=life && fs<=f1+2){
      const k=age/life, x0=xAt(fs);
      puffs.push({p:[x0-dir*(0.05+0.11*k), 0.025+0.045*k], r:0.032+0.03*k, a:(1-k)*0.75, i:step*4});
      puffs.push({p:[x0-dir*(0.02+0.06*k), 0.018+0.025*k], r:0.022+0.018*k, a:(1-k)*0.55, i:step*4+1});
    }
  }
  return puffs;
}
// walk(P, M, f0, f1, x0, x1, style='normal', o={}) — stylized procedural walk / run / sneak / slump / confident / bounce
export function walk(P, M, f0, f1, x0, x1, style='normal', o={}){
  const st=WALK_STYLES[style]||WALK_STYLES.normal;
  const opt={...st,...o}; const T=opt.T||24;
  const base=walker(P,M,f0,f1,x0,x1,T,opt);
  const v=(x1-x0)/Math.max(1,f1-f0), xAt=g=>x0+v*clamp(g-f0,0,f1-f0);
  const A=P.LUA+P.LLA;
  return f=>{
    const p=base(f); const ph=2*Math.PI*(f-f0)/T; const mv=(f>=f0&&f<f1)?1:0;
    if(opt.sneakHands){ const sh=shOf(P,p.hip,p.lean); p.handL=[sh[0]+0.24,sh[1]-A*0.42+0.03*Math.sin(ph)]; p.handR=[sh[0]+0.12,sh[1]-A*0.48-0.03*Math.sin(ph)]; }
    if(opt.squashAmp&&mv) p.squash=1-opt.squashAmp*Math.cos(2*ph);
    if(opt.dust&&mv) p.dust=stepDustAt(f,f0,f1,T,xAt,Math.sign(x1-x0)||1);
    if(opt.facing) p.facing=opt.facing;
    if(opt.lookAtCamera) p.lookAtCamera=true;
    return p;
  };
}
// move(P, M, f0, f1, x0, x1, { style, facing, lookAtCamera, ... }) — alias for walk() with style in options object
export function move(P, M, f0, f1, x0, x1, o={}){ return walk(P,M,f0,f1,x0,x1,o.style||'normal',o); }
// hybrid camera helpers (re-exported from engine/camera.js): live takes + purposeful hard cuts
export { reactionCut, insertCut, reverseCut, sceneCut, cutTo, hardCut, returnCut, hardCutKeys, cutBudget, CUT_KINDS } from './camera.js';

// ---- Gaze & Coordinated Actor-to-Actor Contact Interactions (Part B) ----
export function lookAt(target, o = {}) { return { lookAt: target, ...(o.facing ? { facing: o.facing } : {}) }; }

export function resolveWorldPoint(target) {
  if (!target) return [0, 0.9, 0];
  if (Array.isArray(target)) return [target[0], target[1], target[2] || 0];
  if (target.card) {
    const cp = target.card.position, pr = target.man && target.man.prop;
    const eyeY = pr ? (pr.LTH + pr.LSH + 0.03 + pr.LT + 0.035 + 0.92 * pr.HR) : 1.0;
    return [cp.x, eyeY, cp.z];
  }
  if (target.position && typeof target.position.x === 'number') return [target.position.x, target.position.y + 0.04, target.position.z];
  if (typeof target.x === 'number') return [target.x, target.y ?? 0.9, target.z ?? 0];
  return [0, 0.9, 0];
}

export function computeGaze(fromPos, F, targetPos) {
  const dx = (targetPos[0] - fromPos[0]) * (F || 1), dy = targetPos[1] - fromPos[1], dz = (targetPos[2] || 0) - (fromPos[2] || 0);
  const horiz = Math.max(0.22, Math.hypot(dx, dz));
  const gx = clamp(dx / horiz, -1, 1), gy = clamp(dy / Math.max(0.22, Math.hypot(horiz, dy)), -1, 1);
  return { gaze: [gx, gy], tilt: clamp(-gy * 0.24, -0.20, 0.20), facingHint: (Math.abs(dz) > 0.32 || dx < -0.15) ? 'three_quarter' : null };
}

function clonePose(p) {
  return { ...p, hip: p.hip.slice(), footL: p.footL.slice(), footR: p.footR.slice(), handL: p.handL.slice(), handR: p.handR.slice(), dust: p.dust ? p.dust.slice() : [] };
}

// patShoulder(pA, pB, f, f0, f1, opts) — A reaches out & pats B's shoulder with subtle bounce on B
export function patShoulder(pA, pB, f, f0, f1, o = {}) {
  if (f < f0 || f > f1) return { pA, pB };
  const A = clonePose(pA), B = clonePose(pB);
  const u = clamp((f - f0) / Math.max(1, f1 - f0), 0, 1);
  const FA = A.F || 1, FB = B.F || -1;
  const xA = FA * A.hip[0], xB = FB * B.hip[0];
  const dir = xB >= xA ? 1 : -1;
  const reach = u < 0.26 ? easeIO(u / 0.26) : u > 0.78 ? easeIO((1 - u) / 0.22) : 1;
  const taps = (u >= 0.26 && u <= 0.78) ? Math.sin(((u - 0.26) / 0.52) * Math.PI * (o.taps || 2) * 2) : 0;
  const tapDown = Math.max(0, -taps);
  const shYB = B.hip[1] + 0.27;
  const targetWorldX = xB - dir * 0.08;
  const targetLocalX = targetWorldX * FA;
  A.handL = [lerp(A.handL[0], targetLocalX, reach), lerp(A.handL[1], shYB + 0.05 - tapDown * 0.055, reach)];
  A.lean += 0.14 * reach * (FA * dir);
  B.squash = (B.squash ?? 1) * (1 - 0.065 * tapDown);
  B.tilt = (B.tilt || 0) + 0.08 * tapDown;
  return { pA: A, pB: B };
}

// nudge(pA, pB, f, f0, f1, { power }) — A shoves/nudges B; B recoils with lean + squash + foot dust puff
export function nudge(pA, pB, f, f0, f1, o = {}) {
  if (f < f0 || f > f1) return { pA, pB };
  const A = clonePose(pA), B = clonePose(pB);
  const u = clamp((f - f0) / Math.max(1, f1 - f0), 0, 1);
  const power = o.power ?? 1;
  const FA = A.F || 1, FB = B.F || -1;
  const xA = FA * A.hip[0], xB = FB * B.hip[0];
  const dir = xB >= xA ? 1 : -1;
  const wind = u < 0.22 ? Math.sin((u / 0.22) * Math.PI * 0.5) : 0;
  const shove = u >= 0.18 && u <= 0.52 ? Math.sin(clamp((u - 0.18) / 0.34, 0, 1) * Math.PI) : 0;
  const recoil = u >= 0.30 ? Math.sin(clamp((u - 0.30) / 0.55, 0, 1) * Math.PI) * (1 - 0.25 * clamp((u - 0.7) / 0.3, 0, 1)) : 0;
  const shift = (u >= 0.30 ? easeIO(clamp((u - 0.30) / 0.35, 0, 1)) : 0) * 0.24 * power;
  // A wind-up & shove
  A.lean += (-0.10 * wind + 0.26 * shove) * (FA * dir);
  const contactWX = xB - dir * 0.06;
  A.handL = [lerp(A.handL[0], contactWX * FA, shove), lerp(A.handL[1], B.hip[1] + 0.22, shove)];
  A.handR = [lerp(A.handR[0], (contactWX - dir * 0.04) * FA, shove * 0.85), lerp(A.handR[1], B.hip[1] + 0.19, shove * 0.85)];
  // B recoil + lean + squash + foot dust
  const dLocalB = shift * dir * FB;
  B.hip[0] += dLocalB; B.footL[0] += dLocalB * 0.85; B.footR[0] += dLocalB * 0.92;
  B.handL[0] += dLocalB + 0.12 * recoil * dir * FB; B.handL[1] += 0.14 * recoil;
  B.handR[0] += dLocalB + 0.10 * recoil * dir * FB; B.handR[1] += 0.11 * recoil;
  B.lean += (-0.28 * power * recoil) * (FB * dir);
  B.squash = (B.squash ?? 1) * (1 - 0.12 * power * Math.sin(clamp((u - 0.30) / 0.24, 0, 1) * Math.PI));
  if (u >= 0.32 && u <= 0.74) {
    const a = 1 - (u - 0.32) / 0.42;
    B.dust.push({ p: [B.footL[0] - 0.05 * dir * FB, 0.035], r: 0.032 + (1 - a) * 0.035, a: a * 0.85, i: 1 });
    B.dust.push({ p: [B.footR[0] + 0.04 * dir * FB, 0.028], r: 0.024 + (1 - a) * 0.025, a: a * 0.65, i: 2 });
  }
  const fxA = null, fxB = (u >= 0.30 && u <= 0.52) ? { slam: (u - 0.30) / 0.22, slamP: [B.hip[0] - 0.08 * dir * FB, B.hip[1] + 0.22] } : null;
  return { pA: A, pB: B, fxA, fxB };
}
export const push = nudge;

// highFive(pA, pB, f, f0, f1) — both raise hands, slap at apex with comic spark/impact burst
export function highFive(pA, pB, f, f0, f1, o = {}) {
  if (f < f0 || f > f1) return { pA, pB };
  const A = clonePose(pA), B = clonePose(pB);
  const u = clamp((f - f0) / Math.max(1, f1 - f0), 0, 1);
  const FA = A.F || 1, FB = B.F || -1;
  const xA = FA * A.hip[0], xB = FB * B.hip[0];
  const midX = (xA + xB) * 0.5;
  const apexY = Math.max(A.hip[1], B.hip[1]) + (o.height ?? 0.52);
  const lift = u < 0.44 ? easeIO(u / 0.44) : u < 0.62 ? 1 : easeIO(1 - (u - 0.62) / 0.38);
  const pop = u >= 0.38 && u <= 0.60 ? Math.sin(((u - 0.38) / 0.22) * Math.PI) : 0;
  A.handL = [lerp(A.handL[0], (midX - 0.015 * Math.sign(xB - xA)) * FA, lift), lerp(A.handL[1], apexY, lift)];
  B.handL = [lerp(B.handL[0], (midX + 0.015 * Math.sign(xB - xA)) * FB, lift), lerp(B.handL[1], apexY, lift)];
  A.hip[1] += 0.04 * pop; B.hip[1] += 0.04 * pop;
  A.squash = (A.squash ?? 1) * (1 + 0.07 * pop); B.squash = (B.squash ?? 1) * (1 + 0.07 * pop);
  const sparkT = (u >= 0.44 && u <= 0.72) ? (u - 0.44) / 0.28 : null;
  const fxA = sparkT !== null ? { catch: sparkT, catchP: [midX * FA, apexY], sparkle: 1 - sparkT, sparkleP: [midX * FA, apexY] } : null;
  return { pA: A, pB: B, fxA, fxB: null };
}
export { createDoor as door, createPassingCar as passingCar } from './world_layers.js';
