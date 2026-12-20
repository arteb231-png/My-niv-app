// engine/camera.js — CAMERA for stage scenes: framing (shot sizes), moves, auto-camera, spline track, life layer, FX.
// Camera rules follow the user's rule book «ЄДИНА КНИГА ПРАВИЛ» v2.1 §13–14, §23, А.6–А.7, А.12
// (verbatim excerpts: docs/camera_source_excerpts.md), adapted to the hybrid card-in-3D look.
//
// Key format (unchanged): [frame, [tx,ty,tz, azimuth°, elevation°, distance, fov], ease?]   az>0 = camera front-right, el>0 = camera above target
// S.setCamera(keys) builds a TIME SPLINE (monotone cubic PCHIP per channel + Gaussian smoothing σ=0.1 s inside each take):
// keys say WHERE the camera is at a moment, the spline decides how it gets there, so speed and acceleration are continuous and
// the camera never stops on an intermediate key (book §13.3, А.7). A take ends at a CUT (two keys ≤1 frame apart) or a WHIP.
//   import { autoCamera, frameShot, actorSubject, groupSubject, pointSubject, dollyIn, orbit, whip, snapCut, punchIn,
//            impactShake, dutch, handheld, shotKeys, CAM } from '../../engine/camera.js';
//   const cam=autoCamera([{at:0,size:'CU',subj:dad,move:'push',first:'flyin'}, {at:TL.word('plan','сестрою'),size:'MS',subj:kids,cut:true}, ...],{total:TOTAL});
//   S.setCamera(cam.keys);
const T3=t=>[t[0],t[1],t[2]];
const D2R=Math.PI/180;

// ---------- rule numbers (book §13, §14, §23) ----------
export const CAM={
  FOV:72, FOV_CU:62, FOV_ECU:60, FOV_INSERT:60,      // wide lens: vertical FOV 70–80°, close/extreme close 10–12° narrower (§13.6)
  TRANS:18, TRANS_MIN:15, TRANS_SOFT:18, TRANS_MAX:24, SIGMA:0.13, LOG_ZOOM:true,              // move between two framings 15–24 frames ≈ 0.5–0.8 s (§13.3, §14.6)
  FAST_MIN:4, FAST_MAX:8,                            // fast throws accelerate/brake over 4–8 frames
  WHIP_MAX:4, SHAKE_MAX:15,                          // whip ≤ 4 frames; shake only on impacts, ≤ 0.5 s (§13.11, §14.7)
  STILL_MAX:36, STILL_TARGET:24, MOVING_MIN:0.90,    // camera moves in ≥ 90 % of frames, never still > 36 frames (§13.1)
  CUTS_PER60:10, CUTS_TARGET:8, BARE_CUTS:3, MEDIAN_TAKE:5, MEDIAN_TAKE_TARGET:7,   // §14.2
  COMP_PER60:[28,40], COMP_MAX_GAP:3.5, STATIC_COMP:4, STATIC_COMP_MAX:2, SHOT_MAX:11, // §14.3
  ROLL:[1,4], ROLL_FRAC:[0.45,0.65],                 // horizon roll 1–4° in 45–65 % of frames (§13.4)
  ANG_JERK:4, SPD_JERK:[0.1,0.1], TRANS_LONG:45,       // jerk limits (§23.1): Δω ≤ 4 °/s per frame, Δv ≤ 10 % + 0.1 m/s; a move may stretch to 1.5 s to respect them
                                         // angular speed change > 4 °/s between frames = visible jerk (§23.1)
  EYE_ABOVE_HEADS:0.5,                               // camera at eye level … +0.5 head, never below the shoulders (§13.5)
  GEOM_CLEAR:0.15, CEIL_CLEAR:0.2, TARGET_MIN_Y:0.3, // camera never inside / closer than 0.15 m to geometry, ≤ ceiling−0.2 m (§13.10)
  SIZES:['EWS','WS','MS','MCU','CU','ECU','INSERT'],
};

// ---------- subjects ----------
// actor: {x,z, h (full height m), eye (eye y), shoulder, hr (head radius)}; S.actorInfo[i] gives h/eye/shoulder/hr for loaded actors
export const actorSubject=(info,x,z,o={})=>({kind:'actor',x,z,y:o.y??0,...info,...o});
export const groupSubject=(...members)=>({kind:'group',members:members.flat()});
export const pointSubject=(p,size=0.3,o={})=>({kind:'point',x:p[0],y:p[1],z:p[2],size,...o});

// ---------- framing ----------
// frameShot(size, subject, {az, fov, above, dy, aspect}) -> key value [tx,ty,tz,az,el,d,fov]
//   EWS hero 10 % of frame height · WS group full body ≈ 38 % · MS full body 40–70 % (55 %) · MCU waist-up ·
//   CU face ≈ half the frame width · ECU face 60–100 % of the width · INSERT detail object ≈ 35 % of the height (§13.13, §9.6)
// Height: camera at the subject's eye level + 'above' (default 0.06 m), never below the shoulders (§13.5).
// Head/eyes land at 20–50 % / 28–45 % from the top, clear of the subtitle band 62–78 % (§13.8).
export function frameShot(size,subj,o={}){
  const asp=o.aspect??(9/16), az=o.az??26;
  const fov=o.fov??(size==='CU'?CAM.FOV_CU:size==='ECU'?CAM.FOV_ECU:size==='INSERT'?CAM.FOV_INSERT:CAM.FOV);
  const tv=Math.tan(fov*D2R/2), th=tv*asp;
  const mem=subj.kind==='group'?subj.members:[subj];
  const act=mem.filter(m=>m.kind!=='point');
  const x0=Math.min(...mem.map(m=>m.x)), x1=Math.max(...mem.map(m=>m.x));
  const zc=mem.reduce((s,m)=>s+m.z,0)/mem.length, xc=(x0+x1)/2;
  const h=act.length?Math.max(...act.map(m=>m.h)):0.4, hr=act.length?Math.max(...act.map(m=>m.hr)):0.18;
  const eye=act.length?Math.max(...act.map(m=>(m.y||0)+m.eye)):(mem[0].y||0);
  let Hf, ty;
  if(size==='INSERT'||subj.kind==='point'){ const s=mem[0].size||0.3; Hf=s/0.35; ty=mem[0].y; }
  else if(size==='EWS'){ Hf=h/0.10; ty=h*0.5; }
  else if(size==='WS'){ Hf=h/0.40; ty=h*0.55; }
  else if(size==='MS'){ Hf=h/0.56; ty=h*0.58; }
  else if(size==='MCU'){ Hf=h/0.78; ty=eye-0.13*Hf; }
  else if(size==='CU'){ Hf=(2.3*hr/0.5)/asp; ty=eye-0.12*Hf; }
  else if(size==='ECU'){ Hf=(2.3*hr/0.65)/asp; ty=eye-0.06*Hf; }
  else throw new Error('frameShot: unknown size '+size);
  let d=Hf/(2*tv);
  ty=Math.max(CAM.TARGET_MIN_Y,ty+(o.dy||0));
  const camY=o.camY??(act.length?eye+(o.above??0.06):ty+0.05);
  const elFor=dd=>Math.max(-3,Math.min(35,Math.asin(Math.max(-0.9,Math.min(0.9,(camY-ty)/dd)))/D2R));
  let v=[xc+(o.dx||0),ty,zc,az,elFor(d),d,fov];
  // group / full-body shots: grow the distance until every member (body + arms, head to feet) fits with a margin (projection fit)
  if((size==='WS'||size==='MS'||size==='EWS')&&act.length){ for(let it=0;it<40&&!fits(v,act,asp,o.margin??0.1);it++){ v[5]*=1.04; v[4]=elFor(v[5]); } }
  return v;
}

// does every actor (head top to feet, ± arm reach) project inside the frame with 'margin' (fraction of the half-frame) to spare?
export function fits(v,act,asp=9/16,margin=0.1){ const az=v[3]*D2R, el=v[4]*D2R, d=v[5], tv=Math.tan(v[6]*D2R/2), th=tv*asp;
  const P=[v[0]+d*Math.sin(az)*Math.cos(el), v[1]+d*Math.sin(el), v[2]+d*Math.cos(az)*Math.cos(el)];
  const f=[v[0]-P[0],v[1]-P[1],v[2]-P[2]]; const fl=Math.hypot(...f); f[0]/=fl; f[1]/=fl; f[2]/=fl;
  let r=[f[2],0,-f[0]]; const rl=Math.hypot(...r)||1; r=[-r[0]/rl,0,-r[2]/rl]; const u=[r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]];
  for(const m of act){ const reach=0.1+1.3*m.hr; for(const dx of [-reach,reach]) for(const y of [(m.y||0)+0.0,(m.y||0)+m.h]){ const q=[m.x+dx-P[0],y-P[1],m.z-P[2]];
      const z=q[0]*f[0]+q[1]*f[1]+q[2]*f[2]; if(z<0.1) return false; const x=(q[0]*r[0]+q[1]*r[1]+q[2]*r[2])/z, yy=(q[0]*u[0]+q[1]*u[1]+q[2]*u[2])/z;
      if(Math.abs(x)>th*(1-margin)||Math.abs(yy)>tv*(1-margin*0.5)) return false; } }
  return true; }

// ---------- moves over a hold (book §13.13 vocabulary) ----------
// Returns the framing at the END of a hold that starts at v (the camera keeps moving while it "holds" — §13.3).
//   push: 3–10 % closer + 5–10° arc · pull: 3–8 % back · crane: rise + pull, reveals the place · arc: 10–18° around the subject ·
//   drift: slow 3–4° arc · flyby: lateral move · master: slow circle (≤ 11 s, once per film) · hold: no authored move (life layer only)
export function moveEnd(v,move,o={}){ const k=o.k??1, dir=o.dir??1, sec=Math.max(0.2,o.sec??1.5), e=v.slice(), r=Math.min(1,sec/1.5);
  // rates keep every hold visibly moving (book §13.1: turn ≥ 2 °/s or ≥ 0.15 m/s); amplitudes per §13.13
  switch(move){
    case 'push':  e[5]*=1-0.08*k*r; e[3]+=dir*4.5*k*sec; break;              // 3–10 % closer + 5–10° arc per 1–2 s
    case 'pull':  e[5]*=1+0.07*k*r; e[3]+=dir*3.5*k*sec; break;              // 3–8 % back
    case 'crane': e[5]*=1+0.06*k*r; e[4]+=7*k*r; e[1]+=0.12*k*r; e[3]+=dir*3*k*sec; break;
    case 'arc':   e[3]+=dir*7*k*sec; e[5]*=1-0.03*k*r; break;
    case 'drift': e[3]+=dir*4*k*sec; e[5]*=1-0.03*k*r; break;
    case 'flyby': e[0]+=dir*0.25*k*sec; e[3]+=dir*3*k*sec; break;
    case 'master':e[3]+=dir*5*k*sec; e[5]*=1-0.05*k*r; break;
    case 'hold':  break;
    default: throw new Error('moveEnd: unknown move '+move);
  } return e; }

// ---------- AUTO CAMERA: one continuous take per place+time; a move per voice beat; holds keep drifting ----------
// beats: [{at, size, subj, move?, az?, dir?, k?, cut?, whip?, first?:'flyin'|'push', trans?, fov?, dy?, dx?, above?, label?}]
//   at   = the frame where the new picture must READ (put it on the first syllable of the key word: TL.word(id,'слово')) (§14.5);
//          the move starts ~0.75·trans before and lands just after it — the camera "meets" the event (§13.9)
//   cut  = hard cut (only for a jump in place / time / world, §14.1); whip = 3–4-frame whip pan with smear (a joke, rare)
// Gaps longer than CAM.COMP_MAX_GAP get an extra composition beat (new size step + arc) so a composition never sits > 3.5 s (§14.3).
// Warns (cam.warn) when two consecutive beats have the same size on the same subject (§14.4).
export function autoCamera(beats,o={}){
  const fps=o.fps||30, total=o.total, T=o.trans||CAM.TRANS, maxGap=Math.round((o.maxGap??CAM.COMP_MAX_GAP)*fps);
  const warn=[]; let B=beats.map(b=>normCutBeat(b)).sort((a,b)=>a.at-b.at);
  // fill long gaps with composition beats
  const filled=[]; for(let i=0;i<B.length;i++){ const b=B[i]; filled.push(b); const nx=i+1<B.length?B[i+1].at:total; let gap=nx-b.at;
    if(gap>maxGap&&!b.noFill){ const n=Math.floor(gap/maxGap); for(let j=1;j<=n;j++){ const at=Math.round(b.at+gap*j/(n+1));
        const az0=b.az??26, sg0=Math.sign(az0)||1, dF=b.dir??(sg0*(Math.abs(az0)>(o.azMid??26)?-1:1)), arc=b.fillArc??o.fillArc??9;   // SMOOTH FILLERS: keep turning the same way (no ±14° ping-pong), gentler scale step
        filled.push({...b,at,cut:false,whip:false,first:null,filler:true,az:az0+dF*arc*(o.fillZigzag?(j%2?1:0.35):0.55*(j+1)),   /* Dec 2026: cumulative, one way (no left-right zigzag); o.fillZigzag=true = old */scale:j%2?(b.fillScale??o.fillScale??0.76):1,move:b.fillMove||'drift',trans:b.fillTrans??o.fillTrans??24,label:(b.label||b.size)+'+'}); } } }
  B=filled;
  for(let i=1;i<B.length;i++){ const a=B[i-1], b=B[i]; if(a.size===b.size&&a.subj===b.subj&&!b.filler&&!a.filler&&!b.cut) warn.push('beats '+(i-1)+'/'+i+' at f'+b.at+': same size '+b.size+' on the same subject — change size AND subject (§14.4)'); }
  const keys=[], plan=[]; const actorsOf=sj=>(sj.kind==='group'?sj.members:[sj]).filter(m=>m.kind==='actor');
  const sid=sj=>(sj.kind==='group'?sj.members:[sj]).filter(m=>m.id!=null).map(m=>m.id);
  const val=b=>{ const v=frameShot(b.size,b.subj,{az:b.az,fov:b.fov,dy:b.dy,dx:b.dx,above:b.above,camY:b.camY}); if(b.zoom) v[5]/=b.zoom; if(b.scale) v[5]*=b.scale; if(b.el!=null) v[4]=b.el; return v; };
  let prevStart=null, prevVal=null, prevMove=null, prevDir=1; const trans=[];
  const camPos=v=>{ const az=v[3]*D2R, el=v[4]*D2R; return [v[0]+v[5]*Math.sin(az)*Math.cos(el), v[1]+v[5]*Math.sin(el), v[2]+v[5]*Math.cos(az)*Math.cos(el)]; };
  for(let i=0;i<B.length;i++){ let b=B[i]; const v=val(b); let tr=b.trans||T;
    // a live move never swings across the front (az 0 = flat, theatre look): changing sides is a hard cut (reverse angle)
    if(i>0&&!b.cut&&!b.whip&&o.sideCut!==false&&(Math.sign(v[3])||1)!==(Math.sign(prevVal[3])||1)){ b=B[i]={...b,cut:'reverse',cutKind:'reverse'}; warn.push('beat '+i+' at f'+b.at+' changes side (az '+prevVal[3].toFixed(0)+' -> '+v[3].toFixed(0)+'): made a hard cut (reverse angle)'); }
    if(!b.trans&&prevVal){ const p0=camPos(prevVal), p1=camPos(v); const trav=Math.hypot(p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]); tr=Math.round(Math.max(o.transMin??CAM.TRANS_SOFT,Math.min(CAM.TRANS_MAX,17+3*trav)));   /* softer default: 18–24 frames (0.6–0.8 s) */ }
    let S0, A;   // transition start (end of previous hold), arrival
    if(i===0){ S0=0; A=0; }
    else if(b.cut){ S0=b.at-1; A=b.at; }
    else if(b.whip){ const wf=Math.min(CAM.WHIP_MAX,Math.max(3,b.whipFrames||4)); S0=b.at-wf; A=b.at; }
    else { S0=Math.round(b.at-tr*0.75); A=S0+tr; }
    if(i>0&&S0<=prevStart+1){ S0=prevStart+2; if(!b.cut&&!b.whip) A=Math.max(A,S0+Math.min(tr,CAM.TRANS_MIN)); else A=Math.max(A,S0+1); warn.push('beat '+i+' at f'+b.at+' starts before the previous move landed — beats too close'); }
    if(i>0){ // close the previous hold with its move end at S0
      const pv=B[i-1]; const holdLen=S0-prevStart;
      const e=holdLen>2?moveEnd(cutStart(prevVal,pv,prevDir),liveMove(pv),{k:pv.k??1,sec:holdLen/fps,dir:prevDir}):prevVal;
      if(holdLen>2&&(pv.size==='WS'||pv.size==='MS'||pv.size==='EWS')){ const act=actorsOf(pv.subj); for(let it=0;it<30&&!fits(e,act);it++) e[5]*=1.04; }
      keys.push([S0,e,b.cut?undefined:(b.whip?undefined:undefined)]);
      if(b.cut) keys.push([A,v,'cut',b.cutKind||'cut']); else if(b.whip) keys.push([A,v,'whip']); else { const k1=[A,v]; keys.push(k1); trans.push({k0:keys[keys.length-2],k1,at:b.at}); }
    } else {
      if(b.first==='flyin'){ const s=v.slice(), fd=b.dir??((Math.sign(v[3])||1)*(Math.abs(v[3])>(o.azMid??26)?-1:1)); s[5]*=1.45; s[3]-=(o.smoothDir===false?-1:fd)*12; s[4]+=4;   /* fly in FROM the side the opening hold then keeps turning to */ keys.push([0,s,'free']); A=Math.max(10,Math.min(15,b.flyFrames||12)); const k1=[A,v]; keys.push(k1); trans.push({k0:keys[0],k1,at:0,fixed0:true}); }
      else keys.push([0,v,'free']);
    }
    plan.push({i,at:b.at,start:S0,arrive:A,...(b.cut&&(b.carry||b.enter)?{carry:b.carry||null,enter:b.enter||(b.carry==='through'?'close':null)}:{}),size:b.size,subj:sid(b.subj),move:b.move||'drift',cut:!!b.cut,whip:!!b.whip,filler:!!b.filler,label:b.label||null,d:+v[5].toFixed(2),az:+v[3].toFixed(1),fov:v[6],...(b.cut?{cutKind:b.cutKind||'cut'}:{})});
    // SMOOTH HOLDS: the hold after a move keeps turning the way the move turned (no stop-and-reverse at the landing),
    // unless that would leave the azimuth band; after a cut or for a big band edge it turns toward the middle as before.
    { const mid=o.azMid??26, sg=Math.sign(v[3])||1, toMid=sg*(Math.abs(v[3])>mid?-1:1), dAz=prevVal&&!b.cut&&!b.whip?v[3]-prevVal[3]:0, cont=Math.sign(dAz);
      const nx=B[i+1], holdSec=((nx?nx.at:total)-A)/fps, room=Math.abs(v[3]+cont*5*holdSec);
      prevDir=b.dir??(o.smoothDir!==false&&Math.abs(dAz)>=2&&room>=(o.azMin??10)+4&&room<=(o.azMax??42)-4?cont:toMid); }
    prevStart=A; prevVal=v;
  }
  const last=B[B.length-1]; const holdLen=total-prevStart;
  { const e=holdLen>2?moveEnd(cutStart(prevVal,last,prevDir),liveMove(last),{k:last.k??1,sec:holdLen/fps,dir:prevDir}):prevVal;
    if(holdLen>2&&(last.size==='WS'||last.size==='MS'||last.size==='EWS')){ const act=actorsOf(last.subj); for(let it=0;it<30&&!fits(e,act);it++) e[5]*=1.04; }
    keys.push([total,e]); }
  // SMOOTHNESS (book §13.3, §23.1): lengthen every move whose real spline path breaks the jerk limits (cubic ease is too abrupt
  // for big travels: a 1 m move in 18 frames peaks at ≈ 0.5 m/s per frame). Each pass widens the offending moves by 2+2 frames,
  // never into the neighbouring moves, up to CAM.TRANS_LONG frames. Returns the passes in cam.retime.
  const retime=o.smooth===false?{passes:0,left:0}:smoothMoves(keys,trans,{fps,total,camPos,lim:o.jerkMargin??0.8});
  if(retime.stretched) warn.push('smoothness: '+retime.stretched+' moves lengthened for jerk-free speed (passes '+retime.passes+', jerk frames left '+retime.left+')');
  // people the camera must never pass through (book §13.10): every actor subject used by the beats (radius 0.25 m)
  const people=[]; const addP=m=>{ if(m.kind==='actor'&&!people.some(p=>Math.abs(p.x-m.x)<1e-3&&Math.abs(p.z-m.z)<1e-3)) people.push({x:m.x,z:m.z,h:(m.y||0)+m.h,r:o.personR??0.25}); };
  for(const b of beats.map(b=>normCutBeat(b))){ const sj=b.subj; (sj.kind==='group'?sj.members:[sj]).forEach(addP); }
  // detours: a move that would pass through a person (or closer than 0.15 m) gets a mid key that arcs out and UP (book §13.10)
  const clear=CAM.GEOM_CLEAR, lerpV=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
  const hits=v=>{ const p=camPos(v); return people.some(q=>Math.hypot(p[0]-q.x,p[2]-q.z)<q.r+clear&&p[1]<q.h+0.15); };
  // check the REAL spline path frame by frame; push the middle of every hit run out and up, repeat
  for(let pass=0;pass<6;pass++){ const trk=splineTrack(shotKeys(keys),{cutAlive:false}); const runs=[]; let r0=-1;
    for(let f=trk.F0;f<=trk.F1+1;f++){ const h=f<=trk.F1&&hits(trk.at(f)); if(h&&r0<0) r0=f; if(!h&&r0>=0){ runs.push([r0,f-1]); r0=-1; } }
    if(!runs.length) break;
    for(const [ra,rb] of runs){ const fm=Math.round((ra+rb)/2); let m=trk.at(fm).slice(0,7); for(let t=0;t<14&&hits(m);t++){ m[5]*=1.12; m[4]+=3; }
      m[5]*=1.08; const ex=keys.findIndex(k=>k[0]===fm); if(ex>=0) keys[ex]=[fm,m,...keys[ex].slice(2)]; else keys.push([fm,m]); if(pass===0) warn.push('detour f'+fm+': the move passed through a person — arced out/up'); } }
  // keep the azimuth inside the style band (14–40° off side-on, loosely: azMin..azMax incl. the life arc)
  // TWO SIDES (Dec 2026): the band is mirrored: front-right +azMin..+azMax and front-left -azMax..-azMin are both on the same side of
  // the action line (actors stand along x, the camera stays at z > 0), so a cut from one to the other is a legal new angle.
  const azMin=o.azMin??10, azMax=o.azMax??42; for(const k of keys){ k[1]=k[1].slice(); const sg=Math.sign(k[1][3])||1; k[1][3]=sg*Math.max(azMin,Math.min(azMax,Math.abs(k[1][3]))); }
  for(const p of plan){ const t=trans.find(t=>t.at===p.at&&!t.fixed0) ; if(t){ p.start=t.k0[0]; p.arrive=t.k1[0]; } }
  // ONE TAKE, ONE GESTURE (Dec 2026): inside one live take the camera should go one way (in OR out, left OR right). A take that
  // pumps in-out-in or swings left-right-left reads as "the camera wobbles all film from one angle": cut to a new angle instead.
  { let seg=[]; const flush=()=>{ const ds=seg.map(p=>p.d), az=seg.map(p=>p.az); let pd=0, pa=0, sd=0, sa=0;
      for(let k=1;k<ds.length;k++){ const dd=Math.sign(Math.round((ds[k]/ds[k-1]-1)*20)), da=Math.sign(Math.round((az[k]-az[k-1])/3)); if(dd&&sd&&dd!==sd) pd++; if(dd) sd=dd; if(da&&sa&&da!==sa) pa++; if(da) sa=da; }
      if(seg.length&&(pd>1||pa>1)) warn.push('take from f'+seg[0].at+': '+(pd>1?'pumps in/out '+pd+' times ':'')+(pa>1?'swings left/right '+pa+' times ':'')+'— keep one direction per take, cut to a new angle instead (docs/CAMERA.md "Coverage")'); seg=[]; };
    for(const p of plan){ if(p.cut||p.whip) flush(); if(!p.filler) seg.push(p); } flush(); }
  const cutsOut=plan.filter(p=>p.cut).map(p=>({at:p.at,kind:p.cutKind||'cut',size:p.size,label:p.label}));
  for(const c of cutsOut){ const me=plan.find(q=>q.at===c.at&&q.cut); const nx=plan.find(p=>p.i>me.i); c.len=nx?nx.at-c.at:total-c.at; }
  for(const c of cutsOut){ if((c.kind==='insert'||c.kind==='reaction')&&c.len>Math.round(2.5*fps)) warn.push(c.kind+' cut at f'+c.at+' lasts '+(c.len/fps).toFixed(1)+' s - inserts/reactions read best at 0.5-2 s, then cut/return'); }
  const c60=cutsOut.length*60/(total/fps); if(c60>CAM.CUTS_PER60) warn.push('hybrid pacing: '+cutsOut.length+' hard cuts = '+c60.toFixed(1)+' per 60 s (budget <= '+CAM.CUTS_PER60+')');
  // CARRIED CUTS (Dec 2026, from bang-motion "push-through" and its 96 px slide cut): the motion runs THROUGH the cut, so the cut
  // feels like one camera gesture instead of a jump between two calm shots. Beat option on a cut beat:
  //   carry:'through' — the outgoing shot pushes in, accelerating (×0.8 distance over the last 12 frames, ease-in q²), the new shot is
  //                     born 22 % closer and pulls back to its framing (ease-out (1-q)³ over 24 frames). Use ±1 per film, motivated.
  //   carry:'slide'   — the camera slides sideways through the cut: target shifts 9 % of the frame width (ease-in over 8 frames),
  //                     the new shot arrives from the same side (ease-out over 13 frames). Directional, for a change of place/side.
  //   enter:'close'   — only the second half of 'through': the new shot is born close and pulls back (scene "born in close-up").
  // After a carried cut give the new shot a 'drift'/'pull'/'arc' move (not 'push': it would reverse the pull-back).
  { const asp=o.aspect??(9/16); const byF=new Map(keys.map(k=>[k[0],k]));
    const right=v=>{ const az=v[3]*D2R; return [Math.cos(az),0,-Math.sin(az)]; };
    for(const b of B){ if(!b.cut) continue; const carry=b.carry||null, enter=b.enter||(carry==='through'?'close':null); if(!carry&&!enter) continue;
      const kc=keys.find(k=>k[0]===b.at&&k[2]==='cut'); const kp=keys.find(k=>k[0]===b.at-1); if(!kc) continue;
      const add=(f,v)=>{ const ex=keys.findIndex(k=>k[0]===f); if(ex>=0) keys[ex]=[f,v,...keys[ex].slice(2)]; else keys.push([f,v]); };
      if(kp&&(carry==='through'||carry==='slide')){ const n=carry==='through'?12:8, e=kp[1];
        for(let k=keys.length-1;k>=0;k--){ const f=keys[k][0]; if(f>b.at-1-n&&f<b.at-1) keys.splice(k,1); }
        const off=0.09*2*e[5]*Math.tan(e[6]*D2R/2)*asp, R=right(e);
        for(let j=0;j<=n;j+=2){ const q=j/n, f=b.at-1-n+j, v=e.slice();
          if(carry==='through') v[5]=e[5]*(1-0.2*q*q); else { v[0]+=R[0]*off*q*q; v[2]+=R[2]*off*q*q; }
          add(f,v); } }
      if(enter==='close'||carry==='slide'){ const n=carry==='slide'?13:24, v0=kc[1];
        const nx=keys.filter(k=>k[0]>b.at&&k[0]<=b.at+n); const nextF=Math.min(...keys.filter(k=>k[0]>b.at).map(k=>k[0]),b.at+n+40);
        const N2=Math.min(n,nextF-b.at-2); if(N2<6) continue;
        for(const k of nx) if(k[0]<b.at+N2) keys.splice(keys.indexOf(k),1);
        const off=0.09*2*v0[5]*Math.tan(v0[6]*D2R/2)*asp, R=right(v0);
        for(let j=0;j<=N2;j+=2){ const q=j/N2, f=b.at+j, v=v0.slice(), r=Math.pow(1-q,3);
          if(carry==='slide'){ v[0]-=R[0]*off*r; v[2]-=R[2]*off*r; } else v[5]=v0[5]*(1-0.22*r);
          if(j===0){ kc[1]=v; } else add(f,v); } }
      kc[3]=kc[3]||b.cutKind||'cut'; kc[4]='carry'; } }
  return {keys:shotKeys(keys),plan,warn,people,retime,cuts:cutsOut};
}

// jerk frames of a key list along the real spline (camera position speed and view-direction angular speed)
export function jerkFrames(keys,o={}){ const fps=o.fps||30, lim=o.lim??1, camPos=o.camPos||camPosOf; const trk=splineTrack(shotKeys(keys));
  const skip=new Set(); trk.cuts.forEach(c=>{ for(let j=c-2;j<=c+2;j++) skip.add(j); }); trk.whips.forEach(([a,b])=>{ for(let j=a-2;j<=b+2;j++) skip.add(j); });
  const bad=[]; let pp=null,pd=null,pv=null,pw=null;
  for(let f=trk.F0;f<=trk.F1;f++){ const v=trk.at(f), p=camPos(v); let d=[v[0]-p[0],v[1]-p[1],v[2]-p[2]]; const n=Math.hypot(...d)||1; d=d.map(x=>x/n);
    if(pp){ const vel=Math.hypot(p[0]-pp[0],p[1]-pp[1],p[2]-pp[2])*fps, w=Math.acos(Math.max(-1,Math.min(1,d[0]*pd[0]+d[1]*pd[1]+d[2]*pd[2])))/D2R*fps;
      if(pv!=null&&!skip.has(f)&&(Math.abs(vel-pv)>(CAM.SPD_JERK[0]*pv+CAM.SPD_JERK[1])*lim||Math.abs(w-pw)>CAM.ANG_JERK*lim)) bad.push(f); pv=vel; pw=w; }
    pp=p; pd=d; }
  return bad; }
const camPosOf=v=>{ const az=v[3]*D2R, el=v[4]*D2R; return [v[0]+v[5]*Math.sin(az)*Math.cos(el), v[1]+v[5]*Math.sin(el), v[2]+v[5]*Math.cos(az)*Math.cos(el)]; };
function smoothMoves(keys,trans,o){ const T=[...trans].sort((a,b)=>a.k1[0]-b.k1[0]); let passes=0, left=0; const grown=new Set();
  for(;passes<40;passes++){ const bad=jerkFrames(keys,{fps:o.fps,lim:o.lim,camPos:o.camPos}); left=bad.length; if(!bad.length) break; let changed=false;
    T.forEach((t,i)=>{ const f0=t.k0[0], f1=t.k1[0]; if(!bad.some(f=>f>=f0-6&&f<=f1+6)) return; if(f1-f0>=CAM.TRANS_LONG) return;
      let lo=0, hi=o.total-2; for(const k of keys){ if(k===t.k0||k===t.k1) continue; if(k[0]<=f0) lo=Math.max(lo,k[0]+2); if(k[0]>=f1) hi=Math.min(hi,k[0]-2); }
      if(!t.fixed0&&f0-2>=lo&&f0-2>0){ t.k0[0]-=2; changed=true; grown.add(t); }
      if(f1+1<=hi&&(t.k1[0]-t.at)<CAM.TRANS_LONG*0.75){ t.k1[0]+=1; changed=true; grown.add(t); } });
    if(!changed) break; }
  return {passes,left,stretched:grown.size}; }

// ---------- SPLINE TRACK (book А.7): PCHIP per channel + Gaussian σ = 0.1 s inside each take ----------
function pchipSlopes(xs,ys,ends){ const n=xs.length, h=[], dl=[], m=new Array(n).fill(0);
  for(let i=0;i<n-1;i++){ h[i]=xs[i+1]-xs[i]; dl[i]=(ys[i+1]-ys[i])/h[i]; }
  if(n===2){ m[0]=ends[0]==='ease'?0:dl[0]; m[1]=ends[1]==='ease'?0:dl[0]; return m; }
  for(let k=1;k<n-1;k++){ if(dl[k-1]*dl[k]<=0) m[k]=0; else { const w1=2*h[k]+h[k-1], w2=h[k]+2*h[k-1]; m[k]=(w1+w2)/(w1/dl[k-1]+w2/dl[k]); } }
  const endS=(h0,h1,d0,d1)=>{ let s=((2*h0+h1)*d0-h0*d1)/(h0+h1); if(Math.sign(s)!==Math.sign(d0)) s=0; else if(Math.sign(d0)!==Math.sign(d1)&&Math.abs(s)>Math.abs(3*d0)) s=3*d0; return s; };
  m[0]=ends[0]==='ease'?0:endS(h[0],h[1],dl[0],dl[1]); m[n-1]=ends[1]==='ease'?0:endS(h[n-2],h[n-3],dl[n-2],dl[n-3]); return m; }
function hermite(x0,x1,y0,y1,m0,m1,x){ const h=x1-x0, t=(x-x0)/h, t2=t*t, t3=t2*t; return (2*t3-3*t2+1)*y0+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*y1+(t3-t2)*h*m1; }
// keys -> {at(f) value, takes:[{f0,f1}], cuts:[f], whips:[[f0,f1]]}
// an untagged step of <= 1 frame is a hard cut only when the framing jumps (target > 0.3 m, azimuth > 6 deg, distance x1.3, FOV > 4 deg)
function cutStep(a,b){ const u=a[1], v=b[1]; return Math.hypot(v[0]-u[0],v[1]-u[1],v[2]-u[2])>0.3||Math.abs(v[3]-u[3])>6||Math.max(v[5],u[5])/Math.max(1e-6,Math.min(v[5],u[5]))>1.3||Math.abs(v[6]-u[6])>4; }
export function splineTrack(keys,o={}){
  const fps=o.fps||30, sigma=(o.sigma??CAM.SIGMA)*fps, rad=Math.ceil(sigma*2.5);
  const K=[...keys].sort((a,b)=>a[0]-b[0]); const F0=K[0][0], F1=K[K.length-1][0];
  const nch=K[0][1].length;
  // segment kinds and takes
  const takes=[]; const whips=[]; const cuts=[]; let cur=[K[0]];
  for(let i=1;i<K.length;i++){ const a=K[i-1], b=K[i]; const df=b[0]-a[0];
    if(b[2]==='cut'||(df<=1&&cutStep(a,b))){ takes.push(cur); cuts.push(b[0]); cur=[b]; }   // hybrid: untagged keys 1 frame apart are a cut only if the picture really jumps (dense detour/move keys are not cuts)
    else if(b[2]==='whip'||(df<=CAM.WHIP_MAX+1&&(b[2]==='in'||b[2]==='lin')&&Math.abs(b[1][3]-a[1][3])>8)){ takes.push(cur); whips.push([a[0],b[0],a[1],b[1]]); cur=[b]; }
    else cur.push(b); }
  takes.push(cur);
  // LOG ZOOM (Dec 2026, bang-motion): distance is interpolated in log space, so a push-in or pull-out has an even perceived speed
  // (linear distance makes a push crawl at first and rush at the end). o.logZoom=false / CAM.LOG_ZOOM=false = linear.
  const LZ=(o.logZoom??CAM.LOG_ZOOM)!==false;
  const N=F1-F0+1; const raw=[...Array(nch)].map(()=>new Float64Array(N)); const takeOf=new Int32Array(N).fill(-1);
  takes.forEach((tk,ti)=>{ const xs=tk.map(k=>k[0]);
    const e0=ti===0?(tk[0][2]==='free'?'free':(o.startEnd||'free')):'free', e1=ti===takes.length-1?'ease':'free';
    const lzT=LZ&&Math.min(...tk.map(k=>k[1][5]))>=0.8;   // very close takes (inserts, ECU near people) keep linear distance: log would bring them closer sooner
    for(let c=0;c<nch;c++){ const ys=tk.map(k=>c===5&&lzT?Math.log(Math.max(1e-3,k[1][c])):k[1][c]);
      if(tk.length===1){ const f=tk[0][0]; raw[c][f-F0]=(c===5&&lzT)?Math.exp(ys[0]):ys[0]; takeOf[f-F0]=ti; continue; }
      const m=pchipSlopes(xs,ys,[e0,e1]);
      for(let j=0;j<tk.length-1;j++) for(let f=xs[j];f<=xs[j+1];f++){ const y=hermite(xs[j],xs[j+1],ys[j],ys[j+1],m[j],m[j+1],f); raw[c][f-F0]=(c===5&&lzT)?Math.exp(y):y; takeOf[f-F0]=ti; } } });
  // whip segments: fast ease-in-out between the two framings (first and last frames are clean compositions)
  for(const [a,b,va,vb] of whips){ for(let f=a+1;f<b;f++){ const u=(f-a)/(b-a), e=u<0.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2; for(let c=0;c<nch;c++) raw[c][f-F0]=(c===5&&LZ)?Math.exp(Math.log(va[c])+(Math.log(vb[c])-Math.log(va[c]))*e):va[c]+(vb[c]-va[c])*e; takeOf[f-F0]=-2; } }
  // Gaussian smoothing inside each take (not across cuts / whips)
  const out=[...Array(nch)].map(()=>new Float64Array(N)); const w=[], wc=[], sc=Math.min(sigma,0.1*fps); for(let j=-rad;j<=rad;j++){ w.push(Math.exp(-j*j/(2*sigma*sigma))); wc.push(Math.exp(-j*j/(2*sc*sc))); }   /* wc: takes that open on a hard cut keep the tighter σ 0.1 s so the first framing lands exactly */
  // HYBRID CUTS: a take that starts on a hard cut is smoothed with a mirrored (reflected) kernel near its first frame instead of a
  // truncated one (only on the start side; the end of the take keeps the original smoothing), which pulled the start back and made the new shot begin almost frozen. Other takes keep the original smoothing.
  const cutStartTake=new Set(); takes.forEach((tk,ti)=>{ if(ti>0&&cuts.includes(tk[0][0])) cutStartTake.add(ti); });
  const inTake=(q,t)=>q>=0&&q<N&&takeOf[q]===t;
  // CARRIED CUTS keep their speed THROUGH the cut: at the end of the take before a carried cut and at the start of the take after it,
  // the kernel is extended with a point reflection (2·y(edge) − y(mirror)), which keeps the slope, instead of being truncated / mirrored
  // (both of which brake the camera to a stop right at the cut).
  const carryStart=new Set(), carryEnd=new Set(); takes.forEach((tk,ti)=>{ if(ti>0&&tk[0][4]==='carry'){ carryStart.add(ti); carryEnd.add(ti-1); } });
  const tkEdge=new Map(); takes.forEach((tk,ti)=>tkEdge.set(ti,[tk[0][0]-F0,tk[tk.length-1][0]-F0]));
  for(let i=0;i<N;i++){ const t=takeOf[i]; for(let c=0;c<nch;c++){ if(t<0||sigma<=0){ out[c][i]=raw[c][i]; continue; } let s=0, ws=0;
      for(let j=-rad;j<=rad;j++){ let q=i+j; const ww=cutStartTake.has(t)?wc:w;
        if(!inTake(q,t)){ const [ea,eb]=tkEdge.get(t)||[0,0];
          if(q>eb&&carryEnd.has(t)){ const m=2*eb-q; if(inTake(m,t)){ s+=(2*raw[c][eb]-raw[c][m])*ww[j+rad]; ws+=ww[j+rad]; } continue; }
          if(q<ea&&carryStart.has(t)){ const m=2*ea-q; if(inTake(m,t)){ s+=(2*raw[c][ea]-raw[c][m])*ww[j+rad]; ws+=ww[j+rad]; } continue; }
          continue; }
        s+=raw[c][q]*ww[j+rad]; ws+=ww[j+rad]; } out[c][i]=s/ws; } }
  // Local jerk-free polish inside each take: if any interior frame still exceeds SPD_JERK or ANG_JERK, gently widen-smooth only around those frames
  const skipJ=new Set(); cuts.forEach(c=>{ for(let j=c-2;j<=c+2;j++) skipJ.add(j); }); whips.forEach(w=>{ for(let j=w[0]-2;j<=w[1]+2;j++) skipJ.add(j); });
  const cPosAt=i=>{ const az=out[3][i]*D2R, el=out[4][i]*D2R, d=out[5][i]; return [out[0][i]+d*Math.sin(az)*Math.cos(el), out[1][i]+d*Math.sin(el), out[2][i]+d*Math.cos(az)*Math.cos(el)]; };
  // carried cuts: their accelerate-into / decelerate-out ramps are intentional — the polish leaves them alone
  const carryZone=new Set(); for(const t of carryEnd){ const [,eb]=tkEdge.get(t); for(let i=eb-14;i<=eb;i++){ carryZone.add(i+F0); skipJ.add(i+F0); } }
  for(const t of carryStart){ const [ea]=tkEdge.get(t); for(let i=ea;i<=ea+26;i++){ carryZone.add(i+F0); skipJ.add(i+F0); } }
  for(let pass=0;pass<28;pass++){
    const bad=[]; let pp=null,pd=null,pv=null,pw=null;
    for(let i=0;i<N;i++){ const f=F0+i, p=cPosAt(i); let dir=[out[0][i]-p[0],out[1][i]-p[1],out[2][i]-p[2]]; const dn=Math.hypot(...dir)||1; dir=dir.map(x=>x/dn);
      if(pp){ const vel=Math.hypot(p[0]-pp[0],p[1]-pp[1],p[2]-pp[2])*fps, w=Math.acos(Math.max(-1,Math.min(1,dir[0]*pd[0]+dir[1]*pd[1]+dir[2]*pd[2])))/D2R*fps;
        if(pv!=null&&!skipJ.has(f)&&(Math.abs(vel-pv)>(CAM.SPD_JERK[0]*pv+CAM.SPD_JERK[1])*0.72||Math.abs(w-pw)>CAM.ANG_JERK*0.72)) bad.push(i); pv=vel; pw=w; }
      pp=p; pd=dir; }
    if(!bad.length) break;
    const mark=new Float32Array(N); for(const bi of bad) for(let k=-12;k<=12;k++){ const j=bi+k; if(j>0&&j<N-1&&takeOf[j]>=0&&takeOf[j]===takeOf[bi]){ const fw=Math.min(1,(13-Math.abs(k))/5); if(fw>mark[j]) mark[j]=fw; } }
    for(let c=0;c<nch;c++){ const tmp=Float64Array.from(out[c]);
      for(let i=1;i<N-1;i++){ const mw=mark[i];  if(mw<=0||carryZone.has(i+F0)) continue; const tk=takeOf[i]; let acc=0, ws=0;
        for(let k=-4;k<=4;k++){ const j=i+k; if(j<0||j>=N||takeOf[j]!==tk) continue; const wt=Math.exp(-k*k/6); acc+=out[c][j]*wt; ws+=wt; }
        if(ws>0) tmp[i]=out[c][i]+(acc/ws-out[c][i])*mw; }
      out[c]=tmp; }
  }
  // HYBRID CUTS - alive from the first frame: right after a hard cut the camera-life layer (a slow global azimuth arc) can run
  // against the shot's own move and cancel it for a few frames. For takes that start on a hard cut, add a constant-speed drift
  // in the shot's own azimuth direction: +CUT_ALIVE deg/s at the cut, easing out with time constant CUT_ALIVE_TAU s (smooth, no jerk),
  // so the extra offset saturates at CUT_ALIVE*CUT_ALIVE_TAU deg; plus a slow push-in for reaction/insert cuts.
  // Starts at 0 on the cut frame, stays inside the take, never touches the take before the cut.
  if(o.cutAlive!==false){ const kA=o.cutAlive??1;
    for(const ti of cutStartTake){ const tk=takes[ti]; const a=tk[0][0], b=tk[tk.length-1][0]; if(b<=a) continue;
      const kind=tk[0][3]||'cut'; const plainCut=kind==='cut'&&!o.cutAliveAll;   // plain cuts of existing scenes: boost only if the shot would start nearly frozen (< 2 deg/s)   // plain cuts (existing scenes) keep their exact path unless {cutAliveAll:true}
      // only boost shots that would start slowly (the authored move or the life layer leaves them nearly still); shots that are
      // already alive right after the cut (e.g. the existing cake cut) keep their original path
      const P3=i=>{ const az=out[3][i]*D2R, el=out[4][i]*D2R, d=out[5][i]; return [out[0][i]+d*Math.sin(az)*Math.cos(el), out[1][i]+d*Math.sin(el), out[2][i]+d*Math.cos(az)*Math.cos(el)]; };
      const D3=i=>{ const az=out[3][i]*D2R, el=out[4][i]*D2R; return [-Math.sin(az)*Math.cos(el), -Math.sin(el), -Math.cos(az)*Math.cos(el)]; };
      let slow=false; for(let f=a+1;f<=Math.min(b,a+4);f++){ const i=f-F0, j=i-1; const v=Math.hypot(...P3(i).map((x,k)=>x-P3(j)[k]))*fps;
        const u=D3(j), w=D3(i); const ang=Math.acos(Math.max(-1,Math.min(1,u[0]*w[0]+u[1]*w[1]+u[2]*w[2])))/D2R*fps;
        const sc=Math.abs(out[5][i]/out[5][j]-1)*fps;
        if(ang<(plainCut?2.0:CUT_ALIVE_MIN) && v<(plainCut?0.15:0.3) && sc<(plainCut?0.006:0.03)) slow=true; }
      if(!slow) continue;
      let dir=Math.sign(out[3][b-F0]-out[3][a-F0]); if(!dir) dir=1;
      const push=(kind==='reaction'||kind==='insert')?0.012:0.004;
      for(let f=a;f<=b;f++){ const i=f-F0; if(takeOf[i]!==ti) continue; const dt=(f-a)/fps;
        const sat=CUT_ALIVE_TAU*(1-Math.exp(-dt/CUT_ALIVE_TAU)); out[3][i]+=dir*CUT_ALIVE*kA*sat; out[5][i]*=1-push*kA*sat; } } }
  // keep cut/whip boundary frames exact
  const at=f=>{ const i=Math.max(0,Math.min(N-1,Math.round(f)-F0)); const v=new Array(nch); for(let c=0;c<nch;c++) v[c]=out[c][i]; return v; };
  const cutKinds={}; for(const k of K) if(k[2]==='cut'&&k[3]) cutKinds[k[0]]=k[3];
  return {at,takes:takes.map(tk=>({f0:tk[0][0],f1:tk[tk.length-1][0]})),cuts,cutKinds,whips:whips.map(w=>[w[0],w[1]]),F0,F1}; }

// ---------- LEGACY / explicit move presets (key lists) ----------
// dollyIn: a deliberate push (default ≈ 25 % closer). The book's everyday "наїзд" is smaller (3–10 % + 5–10° arc) — use autoCamera move:'push'.
export function dollyIn(target,f0,f1,o={}){ const az=o.az??28, el=o.el??4, fov=o.fov??CAM.FOV;
  return [[f0,[...T3(target),o.az0??az,o.el0??el,o.d0??2.6,fov]],[f1,[...T3(target),o.az1??az-6,o.el1??el+1,o.d1??1.95,fov],o.ease||'io']]; }
export const dollyOut=(target,f0,f1,o={})=>dollyIn(target,f0,f1,{d0:o.d0??1.9,d1:o.d1??2.6,...o});
// orbit around the target (parallax shows the volumetric world); sweep ≈ 15–30°, keep |az| roughly within 14–45°
export function orbit(target,f0,f1,o={}){ const n=Math.max(2,o.steps||4), az0=o.az0??36, az1=o.az1??14, el=o.el??5, d=o.d??2.4, fov=o.fov??CAM.FOV, out=[];
  for(let i=0;i<n;i++){ const u=i/(n-1); out.push([Math.round(f0+(f1-f0)*u),[...T3(target),az0+(az1-az0)*u,el+(o.el1!=null?(o.el1-el)*u:0),d+(o.d1!=null?(o.d1-d)*u:0),fov],i?'sin':undefined]); } return out; }
export function flyThrough(points,o={}){ return points.map((p,i)=>[p.at,[...T3(p.t),p.az??28,p.el??4,p.d??2.4,p.fov??o.fov??CAM.FOV],i?(p.ease||'sin'):undefined]); }
// whip pan: 3–4 frames (never longer, book §14.7), ends on the new framing; smeared by the motion-blur pass
export function whip(at,target,o={}){ const n=Math.min(CAM.WHIP_MAX,Math.max(3,o.frames||4)), d=o.d??2.4, el=o.el??4, fov=o.fov??CAM.FOV; const t1=o.target1||target;
  return [[at-n,[...T3(target),o.az0??30,el,d,fov]],[at,[...T3(t1),o.az1??-30,o.el1??el,o.d1??d,fov],'whip']]; }
// hard cut between two framings on frame 'at' (only for a jump in place / time / world — book §14.1)
export function snapCut(at,from,to){ return [[at-1,from],[at,to,'cut']]; }
export function shotKeys(...lists){ const m=new Map(); for(const l of lists) for(const k of l) m.set(k[0],k); return [...m.values()].sort((a,b)=>a[0]-b[0]); }

// ---------- per-frame FX (S.addCameraFx) — c = [tx,ty,tz,az,el,d,fov,roll°] ----------
const hash=n=>{ const s=Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s); };
const noise=(t,seed)=>{ const i=Math.floor(t), f=t-i, u=f*f*(3-2*f); return (hash(i+seed)*(1-u)+hash(i+1+seed)*u)*2-1; };
// handheld = smooth organic operator drift (NOT shake: the book allows shake only on impacts). amp 0.5 calm … 1.2 nervous
export function handheld(S,o={}){ const amp=o.amp??0.8, fr=o.freq??0.035, a=o.from??-1e9, b=o.to??1e9, fade=o.fade??12;
  return S.addCameraFx((f,c)=>{ if(f<a||f>b) return c; const w=Math.max(0,Math.min(1,(f-a)/fade,(b-f)/fade))*amp, t=f*fr;
    c[3]+=noise(t,1)*2.2*w; c[4]+=noise(t,7)*1.2*w; c[0]+=noise(t*1.3,13)*0.03*w; c[1]+=noise(t*1.3,29)*0.015*w; c[7]=(c[7]||0)+noise(t*0.8,41)*0.8*w; return c; }); }
// punch-in on a punchline: a fast throw (4–8 frames in, book §13.3) to (1-amount)·distance, hold, ease back (out=0 keeps it)
export function punchIn(S,o={}){ const at=o.at, amt=o.amount??0.28, i=Math.max(CAM.FAST_MIN,Math.min(CAM.FAST_MAX,o.inFrames??6)), hold=o.hold??24, out=o.out??12, dy=o.dy??0.04;
  return S.addCameraFx((f,c)=>{ if(f<at) return c; let k; const g=f-at; if(g<i) k=g/i; else if(g<i+hold||!out) k=1; else k=Math.max(0,1-(g-i-hold)/out); k=k*k*(3-2*k);
    c[5]*=1-amt*k; c[1]+=dy*k; return c; }); }
// shake ONLY on an impact / explosion / push, ≤ 0.5 s (book §13.11)
export function impactShake(S,o={}){ const at=o.at, dur=Math.min(CAM.SHAKE_MAX,o.frames??12), amp=o.amp??1;
  return S.addCameraFx((f,c)=>{ const g=f-at; if(g<0||g>dur) return c; const w=amp*(1-g/dur); c[1]+=Math.sin(g*2.7)*0.02*w; c[3]+=Math.sin(g*3.3)*0.8*w; c[7]=(c[7]||0)+Math.sin(g*2.1)*1.2*w; return c; },[at,at+dur+2]); }
// dutch angle for comic instability (book §13.4, §13.13: 0.5–1.5 s), eased in/out
export function dutch(S,o={}){ const a=o.from, b=o.to, deg=o.deg??9, e=o.ease??8;
  return S.addCameraFx((f,c)=>{ if(f<a-e||f>b+e) return c; const u=f<a?(f-a+e)/e:f>b?(b+e-f)/e:1; const k=u*u*(3-2*u); c[7]=(c[7]||0)+deg*k; return c; }); }

// ---------- CAMERA LIFE: the "never static" floor + breathing + horizon roll (applied by stage.applyCamera) ----------
//   intensity: 'subtle' 0.6 | 'normal' 1.0 (default) | 'dynamic' 1.4 | 'off'  (?cam= / createStage({cameraIntensity}) / S.setCameraLife)
//   S.holdCamera(f0,f1) switches it off for a deliberate still (fades 8 frames)
export const CAMERA_INTENSITY={ off:0, subtle:0.6, normal:1.0, dynamic:1.4 };
const tri=u=>{ const x=u-Math.floor(u); return x<0.5 ? 4*x-1 : 3-4*x; };
const triS=u=>{ const t=tri(u); return t*(1.5-0.5*t*t); };
export function cameraLife(c,f,k,holds=[]){
  let w=1; for(const [a,b,fade] of holds){ const fd=fade??8; if(f>=a-fd&&f<=b+fd){ const e=f<a?1-(a-f)/fd:(f>b?1-(f-b)/fd:0); w=Math.min(w,e); } }
  c=c.slice(); if(c[7]==null) c[7]=0;
  if(!k||w<=0) return c; const q=k*w;
  c[3]+=q*2.5*triS(f/250+0.13);          // slow azimuth arc ±2.5°·k (the authored holds carry the main move)
  c[4]+=q*0.8*triS(f/190+0.55);          // elevation ±0.8°·k
  c[5]*=1-q*0.04*triS(f/300+0.37);       // push/pull ±4 %·k
  c[0]+=q*0.04*triS(f/220+0.8);          // lateral target drift → parallax
  // breathing (≈ 1 cm, book §13.1): tiny smooth position drift, not shake
  c[0]+=w*0.01*noise(f*0.05,71); c[1]+=w*0.008*noise(f*0.05,83);
  return c; }
// horizon roll (book §13.4, А.7): constant slow roll + turn roll from the yaw rate, soft-limited with tanh (never a hard clamp)
export function cameraRoll(f,yawRateDegS,o={}){ const amp=o.amp??1.7, turn=o.turn??1.5; return amp*Math.sin(f*2*Math.PI/170+0.7)+turn*Math.tanh(yawRateDegS/25); }
export const CAMERA_PRESETS=['autoCamera','frameShot','dollyIn','dollyOut','orbit','flyThrough','whip','snapCut','handheld','punchIn','impactShake','dutch','reactionCut','insertCut','reverseCut','sceneCut','cutTo','hardCut','returnCut','hardCutKeys'];

// ---------- HYBRID CAMERA: live continuous takes + purposeful hard cuts ----------
// Continuous live movement is the foundation (base takes 3-6 s). Intentional hard cuts are welcome, within <= 10 cuts / 60 s:
//   reaction  - comedic punchline / shocked reaction CU (slight push-in), may look into the camera (4th wall)
//   insert    - detail / prop ECU, 0.5-1.5 s, gentle drift or push
//   reverse   - distant dialogue shot / reverse-shot
//   scene     - jump in location / time / flashback
//   cut       - general hard cut
// Beat forms accepted by autoCamera (all become a hard cut at 'at'):
//   {at, size, subj, cut:true | 'reaction'|'insert'|'reverse'|'scene'}
//   {type:'reactionCut'|'insertCut'|'reverseCut'|'sceneCut'|'cut'|'hardCut', f0|at, target|subj, size?, zoom?, fov?, roll?, drift?, move?, ...}
// Every shot after a hard cut is alive from its first frame: its default move is 'push' (reaction/insert) or 'drift', never 'hold',
// and the camera-life layer keeps moving underneath. Smoothing in splineTrack is strictly per take, so nothing blends across a cut.
export const CUT_ALIVE=3.5;   // deg/s
export const CUT_ALIVE_TAU=0.6;
export const CUT_ALIVE_MIN=5.0;   // deg/s: a post-cut shot turning slower than this (and barely moving) in its first 4 frames gets the alive drift   // s: the added drift eases out, extra offset <= 2.1 deg   // deg/s added drift inside every take that starts on a hard cut
export const CUT_KINDS=['reaction','insert','reverse','scene','cut'];
const TYPE2KIND={reactionCut:'reaction',insertCut:'insert',reverseCut:'reverse',sceneCut:'scene',cut:'cut',hardCut:'cut'};
function normCutBeat(b){ const o={...b};
  if(o.type&&TYPE2KIND[o.type]){ o.cut=TYPE2KIND[o.type]; }
  if(o.f0!=null&&o.at==null) o.at=o.f0;
  if(o.target&&!o.subj) o.subj=o.target;
  if(o.cut){ o.cutKind=typeof o.cut==='string'?(o.cut==='true'?'cut':o.cut):(o.cutKind||'cut'); o.cut=true;
    if(!CUT_KINDS.includes(o.cutKind)) o.cutKind='cut';
    if(!o.size) o.size=o.cutKind==='reaction'?'CU':o.cutKind==='insert'?'INSERT':o.cutKind==='reverse'?'MCU':'MS';
    if(!o.move) o.move=o.cutKind==='reaction'||o.cutKind==='insert'?'push':'drift';
    if(o.drift!=null&&o.k==null) o.k=o.drift; }
  return o; }
// a shot that began with a hard cut never holds still: 'hold' becomes a gentle drift
// reaction cuts push in from their first frame: start the shot ~5 % wider (x zoom) so the push is visible immediately
const cutStart=(v,pv,dir)=>{ if(!pv.cut||!(pv.cutKind==='reaction'||pv.cutKind==='insert')) return v; const s=v.slice(); s[5]*=pv.cutKind==='reaction'?1.06:1.03; s[3]-=dir*0.6; return s; };
const liveMove=pv=>pv.cut&&(!pv.move||pv.move==='hold')?(pv.cutKind==='reaction'||pv.cutKind==='insert'?'push':'drift'):(pv.move||'drift');
// beat builders for autoCamera lists
export function reactionCut(f0,target,o={}){ return normCutBeat({...o,type:'reactionCut',f0,target}); }
export function insertCut(f0,target,o={}){ return normCutBeat({...o,type:'insertCut',f0,target}); }
export function reverseCut(f0,target,o={}){ return normCutBeat({...o,type:'reverseCut',f0,target}); }
export function sceneCut(f0,target,o={}){ return normCutBeat({...o,type:'sceneCut',f0,target}); }
export function cutTo(f0,target,o={}){ return normCutBeat({...o,type:'cut',f0,target}); }
export const hardCut=cutTo;
// returnCut(f0, beat) - cut back to an earlier framing: a normal beat entered by a hard cut (e.g. back to the wide/medium take)
export function returnCut(f0,beat={}){ return normCutBeat({...beat,f0,cut:beat.cut||'cut'}); }
// key-list form (manual cameras, like snapCut): hardCutKeys(at, fromValue, toValue, kind) -> keys; the new take starts at toValue
export function hardCutKeys(at,from,to,kind='cut'){ return [[at-1,from],[at,to,'cut',kind]]; }
// pacing helper: how many hard cuts a film of the given length may use inside the <= 10 / 60 s budget
export const cutBudget=(seconds,per60=CAM.CUTS_PER60)=>Math.floor(seconds*per60/60);
