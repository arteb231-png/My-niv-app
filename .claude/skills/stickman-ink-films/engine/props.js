// engine/props.js — PROP LIBRARY: 15 small toon 3D props in the kit's ink/paper look (outlined by the post pass like every mesh).
// Offline, procedural (three.js primitives + tiny canvas textures). Sizes are real-world metres (a phone ≈ 15 cm).
//   import { installProps, PROP_NAMES } from '../../engine/props.js';
//   installProps(S, actors);                                   // once, after S.loadActors(...)
//   S.prop('cake', x, y, z, {s:1, ry:0.3})                     // PLACED on a table / the floor: (x,y,z) = bottom centre
//   actors[0].hold('phone', {hand:'L', from:B.meet, to:B.bye}) // HELD: follows the hand every frame (hand 'L' = near, 'R' = far hand)
//   ...and in renderFrame, per actor after S.placeCard(...):  S.updateProps(f, i, st, R);
// Options: s (scale), ry (yaw, placed), color (main colour), text (sign / newspaper headline), off:[dx,dy] (grip offset, card metres),
//          tilt (roll of a held prop, rad), depth (distance in front of the card, default near 0.07 / far -0.02).
// Names: phone cup mug money keys plate jar box newspaper cake bag book bottle flowers sign.
import * as THREE from 'three';
import { EASE } from './motion.js';
export const PROP_NAMES=['phone','cup','mug','money','keys','plate','jar','box','newspaper','cake','bag','book','bottle','flowers','sign'];
const INK='#2a1d1a';
function labelTex(S,w,h,draw){ return S.ctex(w,h,draw); }
// each builder returns {g: THREE.Group with bottom-centre at the origin, grip: [x,y,z] where a hand holds it}
const B={
  phone(S,o){ const g=new THREE.Group(), T=S.toon; const b=new THREE.Mesh(new THREE.BoxGeometry(0.075,0.15,0.012),T(o.color||'#2b2f3a')); b.position.y=0.075; g.add(b);
    const scr=new THREE.Mesh(new THREE.PlaneGeometry(0.064,0.128),new THREE.MeshBasicMaterial({map:labelTex(S,64,128,(c,w,h)=>{ const gr=c.createLinearGradient(0,0,0,h); gr.addColorStop(0,'#8fd3ff'); gr.addColorStop(1,'#4a7fe0'); c.fillStyle=gr; c.fillRect(0,0,w,h); c.fillStyle='rgba(255,255,255,0.85)'; for(let i=0;i<4;i++) c.fillRect(8,20+i*24,w-16,10); })})); scr.position.set(0,0.075,0.0065); g.add(scr);
    return {g,grip:[0,0.05,0]}; },
  cup(S,o){ const g=new THREE.Group(); const c=new THREE.Mesh(new THREE.CylinderGeometry(0.042,0.032,0.1,20,1,true),S.toon(o.color||'#f3efe6',{side:THREE.DoubleSide})); c.position.y=0.05; g.add(c);
    const bot=new THREE.Mesh(new THREE.CircleGeometry(0.032,20),S.toon('#e6dfd2')); bot.rotation.x=-Math.PI/2; bot.position.y=0.002; g.add(bot);
    const tea=new THREE.Mesh(new THREE.CircleGeometry(0.039,20),S.toon('#6b3e22')); tea.rotation.x=-Math.PI/2; tea.position.y=0.088; g.add(tea);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(0.0395,0.0365,0.03,20,1,true),S.toon('#c9472f')); band.position.y=0.05; g.add(band); return {g,grip:[0,0.05,0]}; },
  mug(S,o){ const g=new THREE.Group(); const c=new THREE.Mesh(new THREE.CylinderGeometry(0.042,0.042,0.095,20),S.toon(o.color||'#3d7fc4')); c.position.y=0.0475; g.add(c);
    const tea=new THREE.Mesh(new THREE.CircleGeometry(0.036,20),S.toon('#4a2a16')); tea.rotation.x=-Math.PI/2; tea.position.y=0.0955; g.add(tea);
    const h=new THREE.Mesh(new THREE.TorusGeometry(0.026,0.008,8,16,Math.PI),S.toon(o.color||'#3d7fc4')); h.rotation.z=-Math.PI/2; h.position.set(0.042,0.05,0); g.add(h); return {g,grip:[0.05,0.05,0]}; },
  money(S,o){ const g=new THREE.Group(); const t=labelTex(S,128,64,(c,w,h)=>{ c.fillStyle='#9bc58a'; c.fillRect(0,0,w,h); c.strokeStyle='#3f6b3a'; c.lineWidth=4; c.strokeRect(4,4,w-8,h-8); c.fillStyle='#3f6b3a'; c.beginPath(); c.arc(w/2,h/2,16,0,7); c.fill(); c.font='bold 22px sans-serif'; c.fillText('100',10,28); });
    for(let i=0;i<4;i++){ const m=new THREE.Mesh(new THREE.BoxGeometry(0.15,0.004,0.07),[S.toon('#8cb97a'),S.toon('#8cb97a'),new THREE.MeshToonMaterial({map:t}),S.toon('#8cb97a'),S.toon('#8cb97a'),S.toon('#8cb97a')]); m.position.set((i%2)*0.006-0.003,0.002+i*0.0045,0); m.rotation.y=(i-1.5)*0.06; g.add(m); }
    const band=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.022,0.074),S.toon('#e8d9a8')); band.position.y=0.009; g.add(band); return {g,grip:[0.05,0.01,0]}; },
  keys(S,o){ const g=new THREE.Group(), gold=S.toon(o.color||'#d9a93a'); const r=new THREE.Mesh(new THREE.TorusGeometry(0.022,0.004,8,20),S.toon('#b9b9c2')); r.position.y=0.06; g.add(r);
    [[-0.012,-0.3],[0.012,0.25]].forEach(([x,a])=>{ const k=new THREE.Group(); const head=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.005,14),gold); head.rotation.x=Math.PI/2; k.add(head);
      const bl=new THREE.Mesh(new THREE.BoxGeometry(0.008,0.05,0.004),gold); bl.position.y=-0.03; k.add(bl); const t=new THREE.Mesh(new THREE.BoxGeometry(0.01,0.006,0.004),gold); t.position.set(0.006,-0.045,0); k.add(t);
      k.position.set(x,0.036,0); k.rotation.z=a; g.add(k); }); return {g,grip:[0,0.064,0]}; },
  plate(S,o){ const g=new THREE.Group(); const p=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.085,0.018,28),S.toon(o.color||'#f6f3ec')); p.position.y=0.009; g.add(p);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(0.112,0.006,6,28),S.toon('#5a8fc9')); rim.rotation.x=Math.PI/2; rim.position.y=0.018; g.add(rim); return {g,grip:[0.11,0.01,0]}; },
  jar(S,o){ const g=new THREE.Group(); const j=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.12,20),S.toon('#cfe6ec',{transparent:true,opacity:0.8})); j.position.y=0.06; g.add(j);
    const fill=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.08,20),S.toon(o.color||'#d9533a')); fill.position.y=0.042; g.add(fill);
    const lid=new THREE.Mesh(new THREE.CylinderGeometry(0.053,0.053,0.022,20),S.toon('#c9a04a')); lid.position.y=0.131; g.add(lid);
    const lab=new THREE.Mesh(new THREE.CylinderGeometry(0.0505,0.0505,0.04,20,1,true),S.toon('#f4ecd6')); lab.position.y=0.07; g.add(lab); return {g,grip:[0,0.07,0]}; },
  box(S,o){ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.18,0.2),S.toon(o.color||'#c8955a')); b.position.y=0.09; g.add(b);
    const tape=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.182,0.202),S.toon('#e3c58f')); tape.position.y=0.09; g.add(tape); return {g,grip:[0,0.09,0]}; },
  newspaper(S,o){ const g=new THREE.Group(); const t=labelTex(S,128,176,(c,w,h)=>{ c.fillStyle='#efe9dc'; c.fillRect(0,0,w,h); c.fillStyle=INK; c.font='bold 20px sans-serif'; c.fillText((o.text||'НОВИНИ').slice(0,10),8,26); c.fillRect(8,34,w-16,3);
      c.fillStyle='#9a9286'; for(let i=0;i<12;i++) c.fillRect(8+(i%2)*(w/2),48+Math.floor(i/2)*20,w/2-16,6); c.fillStyle='#b9b0a0'; c.fillRect(8,150,w-16,18); });
    const p=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.3,0.008),[S.toon('#e8e2d4'),S.toon('#e8e2d4'),S.toon('#e8e2d4'),S.toon('#e8e2d4'),new THREE.MeshToonMaterial({map:t}),S.toon('#e8e2d4')]); p.position.y=0.15; g.add(p); return {g,grip:[0.1,0.12,0]}; },
  cake(S,o){ const g=new THREE.Group(), T=S.toon; const add=(geo,c,y)=>{ const m=new THREE.Mesh(geo,T(c)); m.position.y=y; g.add(m); return m; };
    add(new THREE.CylinderGeometry(0.2,0.22,0.02,28),'#f4f1ea',0.01); add(new THREE.CylinderGeometry(0.17,0.17,0.11,28),'#c98a4b',0.075); add(new THREE.CylinderGeometry(0.172,0.172,0.035,28),o.color||'#f6a8c4',0.13);
    add(new THREE.CylinderGeometry(0.12,0.12,0.08,28),'#d89a58',0.185); add(new THREE.CylinderGeometry(0.122,0.122,0.03,28),o.color||'#f6a8c4',0.225);
    for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; const m=new THREE.Mesh(new THREE.SphereGeometry(0.018,8,6),T(i%2?'#e0463a':'#ffffff')); m.position.set(Math.cos(a)*0.1,0.245,Math.sin(a)*0.1); g.add(m); }
    add(new THREE.CylinderGeometry(0.012,0.012,0.12,8),'#4aa3df',0.3); const fl=new THREE.Mesh(new THREE.SphereGeometry(0.022,8,6),new THREE.MeshBasicMaterial({color:'#ffd24a'})); fl.position.y=0.375; fl.scale.y=1.6; g.add(fl); g.userData.flame=fl;
    return {g,grip:[0,0.0,0]}; },
  bag(S,o){ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.26,0.11),S.toon(o.color||'#b7864f')); b.position.y=0.13; g.add(b);
    const fold=new THREE.Mesh(new THREE.BoxGeometry(0.202,0.03,0.112),S.toon('#9c6f3e')); fold.position.y=0.245; g.add(fold);
    const h=new THREE.Mesh(new THREE.TorusGeometry(0.05,0.007,8,18,Math.PI),S.toon(INK)); h.position.set(0,0.26,0); g.add(h); return {g,grip:[0,0.3,0]}; },
  book(S,o){ const g=new THREE.Group(); const cov=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.22,0.036),S.toon(o.color||'#b8352c')); cov.position.y=0.11; g.add(cov);
    const pg=new THREE.Mesh(new THREE.BoxGeometry(0.15,0.21,0.03),S.toon('#f4ecd6')); pg.position.set(0.006,0.11,0); g.add(pg);
    const st=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.02,0.002),S.toon('#f2c14e')); st.position.set(0,0.17,0.019); g.add(st); return {g,grip:[-0.06,0.1,0]}; },
  bottle(S,o){ const g=new THREE.Group(), c=o.color||'#3f8f5a'; const b=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.17,18),S.toon(c,{transparent:true,opacity:0.92})); b.position.y=0.085; g.add(b);
    const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.035,0.05,18),S.toon(c)); sh.position.y=0.195; g.add(sh); const n=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.04,12),S.toon(c)); n.position.y=0.24; g.add(n);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.016,0.016,0.015,12),S.toon('#d94a3a')); cap.position.y=0.266; g.add(cap);
    const lab=new THREE.Mesh(new THREE.CylinderGeometry(0.0355,0.0355,0.06,18,1,true),S.toon('#f4ecd6')); lab.position.y=0.09; g.add(lab); return {g,grip:[0,0.1,0]}; },
  flowers(S,o){ const g=new THREE.Group(); const wrap=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.2,14,1,true),S.toon('#f1e3c6',{side:THREE.DoubleSide})); wrap.rotation.x=Math.PI; wrap.position.y=0.1; g.add(wrap);
    const cols=[o.color||'#e0463a','#f2c14e','#e86aa6','#ffffff','#e0463a'];
    for(let i=0;i<5;i++){ const a=i/5*Math.PI*2, r=i?0.035:0; const st=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.24,6),S.toon('#4f8a3a')); st.position.set(Math.cos(a)*r*0.6,0.12,Math.sin(a)*r*0.6); g.add(st);
      const hd=new THREE.Mesh(new THREE.SphereGeometry(0.03,10,8),S.toon(cols[i])); hd.position.set(Math.cos(a)*r,0.25+(i%2)*0.02,Math.sin(a)*r); hd.scale.y=0.75; g.add(hd);
      const cen=new THREE.Mesh(new THREE.SphereGeometry(0.011,8,6),S.toon('#f2c14e')); cen.position.set(Math.cos(a)*r,0.262+(i%2)*0.02,Math.sin(a)*r+0.022); g.add(cen); }
    return {g,grip:[0,0.06,0]}; },
  sign(S,o){ const g=new THREE.Group(); const post=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,0.8,8),S.toon('#8d5e31')); post.position.y=0.4; g.add(post);
    const t=labelTex(S,256,128,(c,w,h)=>{ c.fillStyle='#f6ecd2'; c.fillRect(0,0,w,h); c.strokeStyle=INK; c.lineWidth=8; c.strokeRect(6,6,w-12,h-12); c.fillStyle='#c0392b'; c.font='bold 44px sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText((o.text||'СТОП').slice(0,9),w/2,h/2+2); });
    const bd=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.22,0.02),[S.toon('#e9dcc0'),S.toon('#e9dcc0'),S.toon('#e9dcc0'),S.toon('#e9dcc0'),new THREE.MeshToonMaterial({map:t}),S.toon('#e9dcc0')]); bd.position.y=0.86; g.add(bd); return {g,grip:[0,0.35,0]}; },
};
// a prop as a THREE.Group (not yet in the scene). held=true: the grip point becomes the origin.
export function makeProp(S,name,o={},held=false){ const b=B[name]; if(!b) throw new Error('unknown prop '+name+' (known: '+PROP_NAMES.join(', ')+')');
  const {g,grip}=b(S,o); const outer=new THREE.Group(); if(held) g.position.set(-grip[0],-grip[1],-grip[2]); outer.add(g); outer.scale.setScalar(o.s||1); outer.userData={name,grip,inner:g,noCollide:true}; return outer; }
export function installProps(S,actors=[]){ const held=[];
  S.prop=(name,x=0,y=0,z=0,o={})=>{ const p=makeProp(S,name,o); p.position.set(x,y,z); p.rotation.y=o.ry||0; S.add(p); return p; };
  actors.forEach((a,i)=>{ a.hold=(name,o={})=>{ const p=makeProp(S,name,o,true); S.add(p); const h={i,p,hand:(o.hand||'L').toUpperCase(),from:o.from??-1e9,to:o.to??1e9,off:o.off||[0,0],tilt:o.tilt||0,depth:o.depth,pop:o.pop};
      held.push(h); p.visible=false; p.userData.hold=h; return p; };
    a.releaseAll=()=>held.filter(h=>h.i===i).forEach(h=>{ h.to=-1e9; h.p.visible=false; }); });
  S.updateProps=(f,i,st,R,visible=true)=>{ for(const h of held){ if(h.i!==i) continue; const on=visible&&f>=h.from&&f<h.to; h.p.visible=on; if(!on) continue;
      const hd=h.hand==='R'?R.handR:R.handL; const w=S.cardW(st,f,[hd[0]+h.off[0],hd[1]+h.off[1]]), n=S.cardNormal(f), dep=h.depth??(h.hand==='R'?-0.02:0.07);
      h.p.position.set(w[0]+n[0]*dep,w[1],w[2]+n[2]*dep); h.p.rotation.set(0,S.yawCard(f),st.F*h.tilt);
      // pop (Emil Kowalski): a prop taken into the hand never appears at full size out of nothing — it grows from 80 % with a soft
      // spring over 6 frames, and shrinks to 85 % over its last 3 frames (exits faster). hold(...,{pop:false}) = old instant swap.
      if(h.pop!==false){ const s0=h.s0??(h.s0=h.p.scale.x); const tin=Math.min(1,(f-h.from)/6), tout=h.to>1e8?1:Math.min(1,(h.to-1-f)/3);
        h.p.scale.setScalar(s0*(0.8+0.2*EASE.spring(tin))*(0.85+0.15*EASE.out(tout))); } } };
  // ---- Physical prop handoffs & parabolic throws/drops (deterministic at any frame f) ----
  const passes=[], throws=[], dustPool=[];
  function ensureDust(k){
    while(dustPool.length<=k){
      const g=new THREE.Group();
      const m1=new THREE.Mesh(new THREE.SphereGeometry(0.065,10,8),S.toon('#efe1c9'));
      const m2=new THREE.Mesh(new THREE.SphereGeometry(0.048,10,8),S.toon('#f6ecd8')); m2.position.set(0.05,0.025,0.01);
      const m3=new THREE.Mesh(new THREE.SphereGeometry(0.042,10,8),S.toon('#e8d6b8')); m3.position.set(-0.048,0.02,-0.01);
      g.add(m1,m2,m3); g.visible=false; g.userData.noSolid=true; S.add(g,{cast:false}); dustPool.push(g);
    }
    return dustPool[k];
  }
  const actorHands=new Map(); // actorIdx -> { L:[x,y,z], R:[x,y,z], F, yaw }
  function resolveProp(propOrName,o={},asHeld=false){
    if(typeof propOrName==='string'){ const pp=makeProp(S,propOrName,o,asHeld); S.add(pp); return pp; }
    return propOrName;
  }
  function resolvePos(target){
    if(Array.isArray(target)) return [target[0],target[1],target[2]||0];
    const idx=actors.indexOf(target);
    if(idx>=0){
      const ah=actorHands.get(idx); if(ah) return ah.L.slice();
      const cp=target.card.position; return [cp.x+0.25*(target.card.scale.x||1),0.72,cp.z+0.07];
    }
    if(target&&target.position) return [target.position.x,target.position.y,target.position.z];
    return [0,0.7,0];
  }
  // S.passProp(propOrName, fromActor, toActor, f0, f1, opts)
  S.passProp=(propOrName,fromActor,toActor,f0,f1,o={})=>{
    const pp=resolveProp(propOrName,o,true);
    const iA=actors.indexOf(fromActor), iB=actors.indexOf(toActor);
    const item={ p:pp, fromActor, toActor, iA, iB, f0, f1:Math.max(f0+2,f1),
      fromHand:(o.fromHand||'L').toUpperCase(), toHand:(o.toHand||'L').toUpperCase(),
      arc:o.arc??0.07, tilt:o.tilt||0, hideBefore:!!o.hideBefore, to:o.to??1e9, from:o.from??-1e9, ease:o.ease||'inOut' };
    passes.push(item);
    return item;
  };
  // S.throwProp(propOrName, from, to, f0, f1, { arc, bounces, spin, dust, groundY, restitution })
  S.throwProp=(propOrName,from,to,f0,f1,o={})=>{
    const pp=resolveProp(propOrName,o,false);
    const item={ p:pp, from, to, f0, f1:Math.max(f0+4,f1),
      arc:o.arc??0.85, bounces:o.bounces??2, spin:o.spin??10, dust:o.dust!==false,
      groundY:o.groundY??0, restitution:o.restitution??0.42,
      hideBefore:!!o.hideBefore, hideAfter:!!o.hideAfter };
    throws.push(item);
    return item;
  };
  // S.dropProp(propOrName, actorOrPos, f0, f1, { groundY, bounces, dust, spin, driftX })
  S.dropProp=(propOrName,actorOrPos,f0,f1,o={})=>{
    const p0=resolvePos(actorOrPos);
    const to=o.to||[p0[0]+(o.driftX??0.12),o.groundY??0,p0[2]];
    return S.throwProp(propOrName,actorOrPos,to,f0,f1,{arc:o.arc??0.04,bounces:o.bounces??2,spin:o.spin??4,dust:o.dust!==false,groundY:o.groundY??0,restitution:o.restitution??0.36,hideBefore:o.hideBefore,hideAfter:o.hideAfter,s:o.s,color:o.color});
  };
  function evalThrow(it,f){
    const p0=resolvePos(it.from), p1=resolvePos(it.to);
    const gY=it.groundY;
    const totalF=it.f1-it.f0;
    const nb=Math.max(0,it.bounces|0), r=it.restitution;
    // split [f0, f1] into flight + nb damped bounce arcs
    let weights=[1]; for(let k=0;k<nb;k++) weights.push(Math.pow(Math.sqrt(r),k+1)*0.55);
    const wsum=weights.reduce((a,b)=>a+b,0);
    const segs=[]; let acc=0;
    for(let k=0;k<weights.length;k++){ const d=weights[k]/wsum; segs.push([acc,acc+d]); acc+=d; }
    // landing x/z fractions
    const xEndFlight=nb>0?0.72:1.0;
    const landPts=[[p0[0]+(p1[0]-p0[0])*xEndFlight, gY, p0[2]+(p1[2]-p0[2])*xEndFlight]];
    for(let k=0;k<nb;k++){
      const frac=xEndFlight+(1-xEndFlight)*((k+1)/nb);
      landPts.push([p0[0]+(p1[0]-p0[0])*frac, gY, p0[2]+(p1[2]-p0[2])*frac]);
    }
    const impacts=[];
    if(f<it.f0){
      it.p.visible=!it.hideBefore;
      it.p.position.set(p0[0],p0[1],p0[2]); it.p.rotation.set(0,0,0);
      return impacts;
    }
    if(f>=it.f1){
      it.p.visible=!it.hideAfter;
      it.p.position.set(p1[0],gY,p1[2]); it.p.rotation.set(0,0,0);
      // check if final bounce dust is still fading
      for(let k=0;k<segs.length;k++){
        const fImp=it.f0+segs[k][1]*totalF;
        if(f>=fImp&&f<=fImp+14) impacts.push({pos:landPts[Math.min(k,landPts.length-1)],age:(f-fImp)/14,scale:Math.pow(0.72,k)});
      }
      return impacts;
    }
    it.p.visible=true;
    const u=(f-it.f0)/totalF;
    // collect active impact dust puffs
    for(let k=0;k<segs.length;k++){
      const fImp=it.f0+segs[k][1]*totalF;
      if(f>=fImp&&f<=fImp+14) impacts.push({pos:landPts[Math.min(k,landPts.length-1)],age:(f-fImp)/14,scale:Math.pow(0.72,k)});
    }
    if(u<=segs[0][1]){
      const t=u/segs[0][1];
      const lp=landPts[0];
      const x=p0[0]+(lp[0]-p0[0])*t, z=p0[2]+(lp[2]-p0[2])*t;
      const y=(p0[1]+(gY-p0[1])*t)+it.arc*4*t*(1-t);
      it.p.position.set(x,y,z);
      it.p.rotation.set(0,t*it.spin*0.4,-t*it.spin);
    } else {
      let k=1; while(k<segs.length-1&&u>segs[k][1]) k++;
      const [a,b]=segs[k], t=Math.max(0,Math.min(1,(u-a)/Math.max(1e-5,b-a)));
      const q0=landPts[k-1], q1=landPts[k];
      const hPeak=Math.max(0.06,(it.arc+Math.max(0,p0[1]-gY)*0.45)*Math.pow(r,k));
      it.p.position.set(q0[0]+(q1[0]-q0[0])*t, gY+hPeak*4*t*(1-t), q0[2]+(q1[2]-q0[2])*t);
      it.p.rotation.set(0,(1+k*0.3)*it.spin*0.4,-(1+t*0.5)*it.spin*Math.pow(0.5,k));
    }
    return impacts;
  }
  S.updatePropAnims=(f)=>{
    // 1. passProp updates
    for(const it of passes){
      if(f<it.from||f>=it.to){ it.p.visible=false; continue; }
      const hA=actorHands.get(it.iA), hB=actorHands.get(it.iB);
      const pA=hA?hA[it.fromHand]:resolvePos(it.fromActor);
      const pB=hB?hB[it.toHand]:resolvePos(it.toActor);
      const yaw=S.yawCard?S.yawCard(f):0;
      if(f<it.f0){
        it.p.visible=!it.hideBefore;
        it.p.position.set(pA[0],pA[1],pA[2]); it.p.rotation.set(0,yaw,(hA?hA.F:1)*it.tilt);
      } else if(f>=it.f1){
        it.p.visible=true;
        it.p.position.set(pB[0],pB[1],pB[2]); it.p.rotation.set(0,yaw,(hB?hB.F:1)*it.tilt);
      } else {
        it.p.visible=true;
        const raw=(f-it.f0)/(it.f1-it.f0), u=(EASE[it.ease]||EASE.inOut)(raw);   // travel = strong ease-in-out (o.ease: any EASE name)
        it.p.position.set(pA[0]+(pB[0]-pA[0])*u, pA[1]+(pB[1]-pA[1])*u+it.arc*Math.sin(Math.PI*raw), pA[2]+(pB[2]-pA[2])*u);
        it.p.rotation.set(0,yaw,((1-u)*(hA?hA.F:1)+u*(hB?hB.F:1))*it.tilt);
      }
    }
    // 2. throwProp / dropProp + impact dust puffs
    let dIdx=0;
    for(const it of throws){
      const imps=evalThrow(it,f);
      if(it.dust) for(const im of imps){
        const dg=ensureDust(dIdx++);
        const sc=(0.55+im.age*1.45)*im.scale*(1-im.age*0.55);
        dg.visible=sc>0.05;
        dg.position.set(im.pos[0],im.pos[1]+0.05+im.age*0.14,im.pos[2]+0.04);
        dg.scale.set(sc*1.3,sc*0.9,sc);
        dg.rotation.y=im.age*1.2;
      }
    }
    for(let k=dIdx;k<dustPool.length;k++) dustPool[k].visible=false;
  };
  // wrap S.updateProps to record each actor's hand world positions & refresh handoffs
  const origUpdate=S.updateProps;
  S.updateProps=(f,i,st,R,visible=true)=>{
    origUpdate(f,i,st,R,visible);
    const n=S.cardNormal(f);
    const wL=S.cardW(st,f,R.handL), wR=S.cardW(st,f,R.handR);
    actorHands.set(i,{ L:[wL[0]+n[0]*0.07,wL[1],wL[2]+n[2]*0.07], R:[wR[0]-n[0]*0.02,wR[1],wR[2]-n[2]*0.02], F:st.F });
    S.updatePropAnims(f);
  };
  S.propPasses=passes; S.propThrows=throws; S.heldProps=held; return S; }
