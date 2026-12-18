// engine/storykit.js — pose authoring for films: pose builder, key-pose interpolation, procedural walk,
// blending segments, facing flips, bone-length safety, emotion tracks. Poses are authored in WORLD metres
// on the actor's card plane with a facing sign F (1 = faces +x / screen right, -1 = faces -x).
// Extracted from scene/orchard/story.js (generalised; orchard keeps its own copy so its render stays identical).
import { clamp, lerp, sstep, easeIO } from '../rig/anim.js';
import { makeEmotionTrack } from '../face/faces.js';
export { makeEmotionTrack };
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
  if(f<=f1){ const raw=(f-f0)/(f1-f0), t=(EASE[e]||easeIO)(raw); const out={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; out[k]=(typeof vb==='number'&&typeof va==='number')?lerp(va,vb,t):(Array.isArray(vb)&&typeof vb[0]==='number')?vb.map((v,j)=>lerp(va[j],v,t)):(t<0.5?va:vb); }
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
  return f=>{ const r=rng.find(q=>f>=q.f0-1&&f<=q.f1+1); if(!r) return null; if(r.gaps.some(g=>f>=g[0]&&f<=g[1])) return 0;
    if(env&&env.length){ const i=Math.round(f*efps/fps); return env[Math.max(0,Math.min(env.length-1,i))]*(o.gain??1); }
    const t=(f-r.f0)/fps, ph=2*Math.PI*r.rate*t+seed, n=0.5+0.5*Math.sin(ph*1.7+Math.sin(t*3.1+seed));
    return Math.max(0,Math.min(1,(0.55+0.45*Math.sin(ph))*(0.6+0.4*n)*Math.min(1,(f-r.f0+1)/3)*Math.min(1,(r.f1-f+1)/3))); }; }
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
