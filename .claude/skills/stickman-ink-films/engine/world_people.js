// engine/world_people.js — BACKGROUND PEOPLE: hand-inked extras that live their own life behind the actors.
//   S.buildWorld({people:'auto'})  (default)  ·  people:'none'  ·  people:'walk,walk,chat,kids'  ·  URL &people=none|walk,sweep
// Each extra is an ink card (same pen as the animals), redrawn on twos: round head with dot eyes, clothes as flat colour
// shapes, stick limbs. Activities:
//   walk      crosses the scene on a free lane behind the actors (loops; turns on the card), sometimes with a bag
//   chat      two people facing each other, one gestures while the other nods, then they swap
//   sweep     sweeps with a broom          dig     digs with a spade (garden)          laundry   pegs laundry, arms up
//   vendor    behind a market stall: weighs, offers, waves            wait   stands, shifts weight, checks the watch
//   read      reads a newspaper            sit     sits on a real bench (found in the scene) or on a stool
//   fish      sits on the pier end with a rod                         kids   two kids: one jumps, one bounces a ball
// Placement: always behind the actors (z <= -1.9, or |x| >= 3 off the action lane), never inside solid set pieces;
// colours are softened toward the sky haze with distance so extras never steal focus from the cast.
// Night: only a couple of walkers. Indoors: none (window views already show passers-by).
import * as THREE from 'three';
import { cardFor, pen } from './world_life.js';

const INK='rgba(33,23,18,0.85)';
const AUTO_PEOPLE={
  yard:['laundry','walk','kids','sit'], street:['walk','walk','walk','chat','wait'], park:['walk','walk','kids','chat','sit','read'],
  field:['walk','dig'], garden:['dig','walk','laundry'], market:['vendor','vendor','vendor','walk','walk','chat'],
  station:['wait','wait','read','sit','walk'], river:['fish','walk','sit'], rooftop:[], empty:[]
};
const SKIN=['#f3d2b5','#e8bf9a','#d9a77f','#f5dcc4','#c98f66'];
const TOPS=['#c8453a','#3e6fb0','#2f8a6a','#e0b13a','#7a4a8a','#d9773a','#4a5a6a','#a8b8c8','#e06a8a'];
const BOTTOMS=['#3a4a66','#4a3e36','#5d6670','#2a3a4a','#6a5a46'];
const HAIR=['#2a1d1a','#5a3a22','#8a5a32','#c9c2b8','#d9b46a'];

function look(r,kind){ const pk=a=>a[Math.floor(r()*a.length)]; const old=r()<0.3, kid=kind==='kid';
  const hat=kid?(r()<0.5?'cap':'hair'):old&&r()<0.6?'scarf':pk(['cap','hair','hair','bun','hat']);
  return {skin:pk(SKIN),top:pk(TOPS),bottom:pk(BOTTOMS),hair:old?'#c9c2b8':pk(HAIR),hat,skirt:hat==='scarf'||hat==='bun'||(!kid&&r()<0.25),kid,bag:!kid&&r()<0.35?pk(['#b5563a','#3e6fb0','#e8dcc0']):null,s:kid?0.62+r()*0.08:0.92+r()*0.14}; }

// ---- drawing: pose angles are radians from straight down, + = forward (the card faces +x; F flips it) ----
function limb(g,a,b,c,w,col){ g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); if(c) g.lineTo(c[0],c[1]); g.strokeStyle=INK; g.lineWidth=w+0.022; g.stroke(); g.strokeStyle=col; g.lineWidth=w; g.stroke(); }
const at=(p,ang,L)=>[p[0]+Math.sin(ang)*L,p[1]-Math.cos(ang)*L];
function drawPerson(g,P,L,extra={}){
  const s=L.s, hk=L.kid?1.25:1, hip=[P.hx||0,P.hy*s], lean=P.lean||0;
  const sh=[hip[0]+Math.sin(lean)*0.46*s,hip[1]+Math.cos(lean)*0.46*s], nk=[sh[0]+Math.sin(lean)*0.05*s,sh[1]+Math.cos(lean)*0.05*s];
  const legs=P.legs.map(([th,sn])=>{ const k=at(hip,th,0.41*s); return [k,at(k,sn,0.4*s)]; });
  const arms=P.arms.map(([u,f])=>{ const e=at(sh,u+lean,0.27*s); return [e,at(e,f+lean,0.25*s)]; });
  // far arm + far leg first (slightly darker), body, near leg/arm
  const dark=c=>'#'+new THREE.Color(c).multiplyScalar(0.8).getHexString();
  limb(g,hip,legs[1][0],legs[1][1],0.05*s,dark(L.bottom)); limb(g,sh,arms[1][0],arms[1][1],0.04*s,dark(L.top));
  if(extra.behind) extra.behind(g,arms,s);
  if(L.skirt){ g.beginPath(); const d=[Math.cos(lean),-Math.sin(lean)]; g.moveTo(hip[0]-d[0]*0.11*s+Math.sin(lean)*0.08*s,hip[1]+0.08*s); g.lineTo(hip[0]+d[0]*0.11*s,hip[1]+0.08*s);
    g.lineTo(hip[0]+0.17*s,hip[1]-0.34*s); g.lineTo(hip[0]-0.17*s,hip[1]-0.34*s); g.closePath(); g.fillStyle=L.bottom; g.fill(); g.strokeStyle=INK; g.lineWidth=0.014; g.stroke(); }
  limb(g,hip,legs[0][0],legs[0][1],0.05*s,L.bottom);
  for(const [,ft] of legs){ g.beginPath(); g.ellipse(ft[0]+0.035*s,ft[1]+0.015*s,0.06*s,0.025*s,0,0,7); g.fillStyle='#2a2420'; g.fill(); }
  // torso: a rounded trapezoid along the lean
  g.save(); g.translate(hip[0],hip[1]); g.rotate(-lean); g.beginPath(); g.moveTo(-0.11*s,-0.02*s); g.lineTo(0.11*s,-0.02*s); g.lineTo(0.13*s,0.42*s); g.quadraticCurveTo(0,0.5*s,-0.13*s,0.42*s); g.closePath();
  g.fillStyle=L.top; g.fill(); g.strokeStyle=INK; g.lineWidth=0.016; g.stroke(); g.restore();
  if(L.bag&&!extra.noBag){ const hd=arms[1][1]; g.beginPath(); g.rect(hd[0]-0.08*s,hd[1]-0.2*s,0.16*s,0.18*s); g.fillStyle=L.bag; g.fill(); g.strokeStyle=INK; g.lineWidth=0.012; g.stroke(); }
  limb(g,sh,arms[0][0],arms[0][1],0.04*s,L.top);
  for(const [,hd] of arms){ g.beginPath(); g.arc(hd[0],hd[1],0.028*s,0,7); g.fillStyle=L.skin; g.fill(); g.strokeStyle=INK; g.lineWidth=0.01; g.stroke(); }
  if(extra.front) extra.front(g,arms,s);
  // head
  const R=0.185*s*hk, hc=[nk[0]+Math.sin(lean+(P.nod||0))*R*0.9,nk[1]+Math.cos(lean+(P.nod||0))*R*0.9];
  if(L.hat==='hair'||L.hat==='bun'){ g.beginPath(); g.arc(hc[0]-0.02*s,hc[1]+0.01*s,R*1.06,0,7); g.fillStyle=L.hair; g.fill(); }
  g.beginPath(); g.arc(hc[0],hc[1],R,0,7); g.fillStyle=L.skin; g.fill(); g.strokeStyle=INK; g.lineWidth=0.016; g.stroke();
  if(L.hat==='hair'){ g.beginPath(); g.arc(hc[0]-0.01*s,hc[1]+0.02*s,R*1.02,0.15,Math.PI-0.05); g.fillStyle=L.hair; g.fill(); }
  if(L.hat==='bun'){ g.beginPath(); g.arc(hc[0]-R*0.8,hc[1]+R*0.6,R*0.4,0,7); g.fillStyle=L.hair; g.fill(); g.beginPath(); g.arc(hc[0],hc[1]+0.02*s,R*1.02,0.2,Math.PI-0.1); g.fill(); }
  if(L.hat==='cap'){ g.beginPath(); g.arc(hc[0],hc[1]+R*0.15,R*1.02,0,Math.PI); g.fillStyle=L.top; g.fill(); g.strokeStyle=INK; g.lineWidth=0.012; g.stroke(); g.beginPath(); g.moveTo(hc[0],hc[1]+R*0.2); g.lineTo(hc[0]+R*1.5,hc[1]+R*0.12); g.lineWidth=0.03*s; g.strokeStyle=L.top; g.stroke(); }
  if(L.hat==='hat'){ g.beginPath(); g.ellipse(hc[0],hc[1]+R*0.55,R*1.5,R*0.22,0,0,7); g.fillStyle='#5a4636'; g.fill(); g.fillRect(hc[0]-R*0.8,hc[1]+R*0.55,R*1.6,R*0.6); }
  if(L.hat==='scarf'){ g.beginPath(); g.arc(hc[0],hc[1],R*1.12,-0.35,Math.PI+0.35); g.closePath(); g.fillStyle=L.top==='#c8453a'?'#e0b13a':'#c8453a'; g.fill(); g.strokeStyle=INK; g.lineWidth=0.012; g.stroke(); }
  // face: two dot eyes and a small smile, pushed toward the facing side (3/4 view)
  const fx=hc[0]+R*0.3; g.fillStyle='#211712'; for(const dx of [-0.32,0.28]){ g.beginPath(); g.arc(fx+dx*R,hc[1]+R*0.12,R*0.09,0,7); g.fill(); }
  g.beginPath(); g.arc(fx,hc[1]-R*0.02,R*0.3,Math.PI+0.55,2*Math.PI-0.55,false);   /* y-up pen: the lower arc is a smile */ g.strokeStyle='#211712'; g.lineWidth=0.012; g.stroke();
  return {arms,legs,hc,hip,sh};
}

// ---- activities: pose(t, a) -> {hy, lean, legs:[[th,sn] near, far], arms:[[u,f] near, far], nod, dx, dy, F?}
const ss=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
const stand=(t,ph)=>{ const w=0.02*Math.sin(t*0.9+ph); return {hy:0.81,lean:w,legs:[[0.04+w,0.02],[-0.04+w,-0.02]],arms:[[0.08,0.12],[-0.06,0.05]]}; };
function walkPose(t,sp,ph){ const p=t*sp*7.5+ph, a=0.42*Math.sin(p), b=-a; const kn=q=>Math.max(0,Math.sin(q+1.3))*0.55;
  return {hy:0.79+0.025*Math.abs(Math.cos(p)),lean:0.06,legs:[[a,a-kn(p)],[b,b-kn(p+Math.PI)]],arms:[[-0.35*Math.sin(p),-0.35*Math.sin(p)+0.35],[0.35*Math.sin(p),0.35*Math.sin(p)+0.35]]}; }
const SIT=(t,ph)=>({hy:0.47,lean:-0.05,legs:[[1.5,0.1],[1.45,0.05]],arms:[[0.5,1.2],[0.45,1.1]],nod:0.06*Math.sin(t*0.7+ph)});
const ACT={
  walk:(t,a)=>walkPose(t,a.sp,a.ph),
  wait:(t,a)=>{ const P=stand(t,a.ph); const c=(t*0.13+a.ph)%1; if(c>0.7){ const e=ss(0.7,0.76,c)*ss(0.98,0.92,c); P.arms[0]=[0.9*e+0.08*(1-e),2.0*e+0.12*(1-e)]; P.nod=0.3*e; } return P; },
  read:(t,a)=>{ const P=stand(t,a.ph); P.arms=[[0.75,1.9],[0.7,1.85]]; P.nod=0.25+0.05*Math.sin(t*0.5+a.ph); return P; },
  chat:(t,a)=>{ const P=stand(t,a.ph); const talk=(Math.floor((t+a.ph*3)/3.2)+(a.role||0))%2===0; if(talk){ P.arms[0]=[0.55+0.3*Math.sin(t*3.1+a.ph),1.2+0.4*Math.sin(t*2.3)]; P.nod=0.05*Math.sin(t*5); } else P.nod=0.12*Math.max(0,Math.sin(t*2.2+a.ph)); return P; },
  sweep:(t,a)=>{ const w=Math.sin(t*2.6+a.ph); return {hy:0.8,lean:0.28,legs:[[0.25,0.1],[-0.15,-0.1]],arms:[[0.55+0.35*w,0.5+0.3*w],[0.7+0.35*w,0.95+0.3*w]],tool:'broom',w}; },
  dig:(t,a)=>{ const c=(t*0.55+a.ph)%1, d=Math.sin(c*Math.PI*2); return {hy:0.78-0.06*Math.max(0,d),lean:0.25+0.25*Math.max(0,d),legs:[[0.3,0.05],[-0.2,-0.15]],arms:[[0.6+0.5*d,0.6+0.4*d],[0.5+0.5*d,1.1+0.4*d]],tool:'spade',w:d}; },
  laundry:(t,a)=>{ const c=(t*0.25+a.ph)%1, up=ss(0.0,0.15,c)*ss(0.7,0.55,c); const P=stand(t,a.ph); P.arms=[[0.4+2.4*up,0.5+2.3*up],[0.3+2.3*up,0.4+2.4*up]]; P.nod=-0.2*up; P.tool=up>0.5?'cloth':null; P.w=up; return P; },
  vendor:(t,a)=>{ const c=(t*0.18+a.ph)%1; const P=stand(t,a.ph); if(c<0.4){ const e=ss(0,0.08,c)*ss(0.4,0.32,c); P.arms=[[0.4+0.9*e,0.5+1.0*e],[0.3+0.8*e,0.4+1.1*e]]; P.nod=0.2*e; }
    else if(c<0.6){ const e=ss(0.4,0.45,c)*ss(0.6,0.55,c); P.arms[0]=[2.3*e+0.08,2.6*e+0.12+0.3*Math.sin(t*9)*e]; } return P; },
  sit:(t,a)=>SIT(t,a.ph),
  fish:(t,a)=>{ const P=SIT(t,a.ph); P.legs=[[1.25,0.15+0.1*Math.sin(t*1.3)],[1.2,0.05+0.1*Math.sin(t*1.1+1)]]; P.arms=[[0.95,1.4],[0.9,1.35]]; P.tool='rod'; P.w=Math.sin(t*1.7+a.ph); return P; },
  jump:(t,a)=>{ const c=(t*1.6+a.ph)%1, h=Math.sin(c*Math.PI); return {hy:0.8,dy:0.22*h,lean:0,legs:[[0.2*(1-h),-0.3*(1-h)],[-0.1*(1-h),-0.35*(1-h)]],arms:[[2.6*h+0.3,2.6*h+0.3],[-2.4*h-0.2,-2.4*h-0.2].map(v=>-v)]}; },
  ball:(t,a)=>{ const c=(t*1.3+a.ph)%1; const P=stand(t,a.ph); P.arms[0]=[0.6+0.3*Math.cos(c*6.283),0.9+0.3*Math.cos(c*6.283)]; P.tool='ball'; P.w=c; P.lean=0.1; return P; },
};
function toolFns(P){ const T=P.tool; if(!T) return {};
  const line=(g,a,b,w,col)=>{ g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); g.strokeStyle=INK; g.lineWidth=w+0.014; g.stroke(); g.strokeStyle=col; g.lineWidth=w; g.stroke(); };
  if(T==='broom') return {front:(g,A,s)=>{ const h=A[0][1], tip=[h[0]+0.25*s+0.12*s*P.w,0.03]; line(g,[h[0]-0.15*s,h[1]+0.25*s],tip,0.025*s,'#a07a4e'); g.beginPath(); g.moveTo(tip[0]-0.1*s,0.0); g.lineTo(tip[0]+0.1*s,0.0); g.lineTo(tip[0]+0.05*s,0.12*s); g.lineTo(tip[0]-0.05*s,0.12*s); g.closePath(); g.fillStyle='#d9b46a'; g.fill(); g.strokeStyle=INK; g.lineWidth=0.012; g.stroke(); }};
  if(T==='spade') return {front:(g,A,s)=>{ const h=A[0][1], d=[0.15*s,-0.75*s-0.15*s*P.w]; const tip=[h[0]+d[0],Math.max(0.0,h[1]+d[1])]; line(g,[h[0]-0.08*s,h[1]+0.2*s],tip,0.025*s,'#8a6440'); g.beginPath(); g.ellipse(tip[0],tip[1]+0.05*s,0.06*s,0.1*s,0.2,0,7); g.fillStyle='#8a929a'; g.fill(); g.strokeStyle=INK; g.lineWidth=0.012; g.stroke(); }};
  if(T==='cloth') return {front:(g,A,s)=>{ const h=A[0][1]; g.beginPath(); g.rect(h[0]-0.05*s,h[1]-0.35*s,0.32*s,0.35*s); g.fillStyle='#f6e7c8'; g.fill(); g.strokeStyle=INK; g.lineWidth=0.012; g.stroke(); }};
  if(T==='rod') return {front:(g,A,s)=>{ const h=A[0][1], tip=[h[0]+0.95*s,h[1]+0.75*s+0.04*P.w]; line(g,h,tip,0.016*s,'#6b4a30'); g.beginPath(); g.moveTo(tip[0],tip[1]); g.quadraticCurveTo(tip[0]+0.05,tip[1]-0.5,tip[0]+0.02,-0.4); g.strokeStyle='rgba(33,23,18,0.6)'; g.lineWidth=0.006; g.stroke(); }};
  if(T==='ball') return {front:(g,A,s)=>{ const h=A[0][1], c=P.w, y=c<0.5?h[1]-0.05-(h[1]-0.08)*ss(0,0.5,c):0.08+(h[1]-0.13)*ss(0.5,1,c); g.beginPath(); g.arc(h[0]+0.03,Math.max(0.07*s,y),0.07*s,0,7); g.fillStyle='#e04a3a'; g.fill(); g.strokeStyle=INK; g.lineWidth=0.012; g.stroke(); }};
  return {};
}

export function peopleLayer(S,ctx,spec='auto',o={}){
  if(spec==='none'||spec===false||spec==='0'||spec===0||ctx.indoor) return null;
  let list=spec==='auto'||spec==null||spec===true?(AUTO_PEOPLE[ctx.setting]??['walk','walk']):String(spec).split(/[+,]/).map(s=>s.trim()).filter(Boolean);
  if(ctx.time==='night') list=list.filter(k=>k==='walk').slice(0,2);
  if(!list.length) return null;
  const r=ctx.rng, items=[], built=S.built||{};
  const haze=new THREE.Color(...ctx.P.sky[0]);
  // solid set pieces, to keep extras out of walls, stalls and trees
  const occ=[]; S.scene.updateMatrixWorld(true); S.scene.traverse(m=>{ if(!m.isMesh||m.isInstancedMesh||m.userData.noSolid||m.userData.noCollide) return; if(m.material&&m.material.transparent) return; const b=new THREE.Box3().setFromObject(m); if(!isFinite(b.min.x)) return; const sz=b.getSize(new THREE.Vector3()); if(sz.x>14||sz.z>14||b.max.y<0.3||b.min.y>1.6) return; occ.push(b); });
  const free=(x,z,rad=0.3)=>{ const b=new THREE.Box3(new THREE.Vector3(x-rad,0.05,z-rad),new THREE.Vector3(x+rad,1.5,z+rad)); return !occ.some(q=>q.intersectsBox(b)); };
  const taken=[]; const claim=(x,z,rad)=>{ taken.push([x,z,rad]); occ.push(new THREE.Box3(new THREE.Vector3(x-rad,0.05,z-rad),new THREE.Vector3(x+rad,1.5,z+rad))); };
  // where extras may stand: behind the actors by default; a few sets have water or rails behind the action line
  const ZONE={station:{spot:[-0.25,-1.15],lane:[-1.05,-1.2],minX:3.0},river:{spot:[-1.15,-1.7],lane:[-1.5,-1.7],minX:3.0}}[ctx.setting]||{spot:[-2.0,-4.8],lane:[-2.2,-7.5],minX:0};
  const offLane=(x,z)=>(z<=-1.9&&!ZONE.minX)||(Math.abs(x)>=3.0&&z<0.2);
  const spot=(rad=0.35,zr=ZONE.spot,xr=4.6)=>{ for(let i=0;i<80;i++){ const sx=r()<0.5?-1:1, x=ZONE.minX?sx*(ZONE.minX+r()*(xr-ZONE.minX)):(r()*2-1)*xr, z=zr[0]+(zr[1]-zr[0])*r(); if(!offLane(x,z)||!free(x,z,rad)) continue; claim(x,z,rad); return [x,z]; } return null; };
  const lane=()=>{ let best=null; for(let z=ZONE.lane[0];z>=ZONE.lane[1];z-=0.15){ let ok=0; for(let x=-6;x<=6;x+=0.5) ok+=free(x,z,0.25)?1:0; if(ok>=21&&!taken.some(t=>t[2]==='lane'&&Math.abs(t[1]-z)<(ZONE.minX?0.12:0.6))){ best=z; break; } } if(best!=null) taken.push([0,best,'lane']); return best; };
  const benches=[]; S.scene.traverse(m=>{ if(m.userData&&m.userData.bench){ const p=new THREE.Vector3(); m.getWorldPosition(p); if(offLane(p.x,p.z)) benches.push({p,seat:m.userData.bench.seat,ry:m.rotation.y}); } });
  const add=(act,x,z,extra={})=>{ const L=look(r,extra.kid?'kid':''); const W=act==='fish'?2.2:1.7, H=1.95*L.s+0.3; const card=cardFor(S,W,H,160);
    const dist=Math.max(0,-z-1.5), fade=Math.min(0.3,0.03+dist*0.035); for(const k of ['top','bottom','skin','hair']) L[k]='#'+new THREE.Color(L[k]).lerp(haze,fade).getHexString();
    S.add(card.m,{cast:true,recv:false}); card.m.receiveShadow=false;
    const a={act,card,L,x0:x,z,y0:0,ph:r()*10,sp:0.85+r()*0.3,F:r()<0.5?1:-1,...extra}; items.push(a); return a; };
  for(const k of list){
    if(k==='walk'){ const z=lane(); if(z==null) continue; add('walk',-6+r()*12,z,{dir:r()<0.5?1:-1,span:14}); }
    else if(k==='chat'){ const c=spot(0.6); if(!c) continue; const A=add('chat',c[0]-0.33,c[1],{F:1,role:0}); add('chat',c[0]+0.33,c[1],{F:-1,role:1,ph:A.ph}); }
    else if(k==='kids'){ const c=spot(0.6); if(!c) continue; add('jump',c[0]-0.35,c[1],{kid:true}); add('ball',c[0]+0.35,c[1],{kid:true,F:-1}); }
    else if(k==='vendor'){ const st=(built.stalls||[]).filter(s=>!s.userData.vendor); if(!st.length) continue; const s=st[Math.floor(r()*st.length)]; s.userData.vendor=1; const p=new THREE.Vector3(0,0,-0.75).applyQuaternion(s.quaternion).add(s.position); add('vendor',p.x+(r()-0.5)*0.5,p.z,{F:r()<0.5?1:-1}); }
    else if(k==='fish'){ const P=built.pier; if(!P) continue; add('fish',P.position.x+0.35,-3.75,{F:1,y0:0.145-0.47*0.98}); }
    else if(k==='sit'){ const b=benches.filter(b=>!b.used)[0]; if(b){ b.used=1; add('sit',b.p.x+(r()-0.5)*0.4,b.p.z+0.02,{y0:b.seat-0.42}); } else { const c=spot(0.35); if(c) add('sit',c[0],c[1],{stool:true}); } }
    else if(ACT[k]){ const c=spot(0.4); if(c) add(k,c[0],c[1]); }
  }
  if(!items.length) return null;
  return { items, update(f,fps){ const t=f/fps, tq=Math.floor(f/2)*2/fps; const yaw=S.yawCard?S.yawCard(f):0;
    for(const a of items){ const P=ACT[a.act](tq,a); let x=a.x0, F=a.F, y=a.y0+(P.dy||0)*a.L.s;
      if(a.act==='walk'){ const v=0.75*a.sp*a.dir; x=((a.x0+v*tq+a.span/2)%a.span+a.span)%a.span-a.span/2; F=a.dir; }
      const {card}=a; const g=card.g; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,card.c.width,card.c.height); pen(card);
      if(a.stool){ g.fillStyle='#8a6440'; g.fillRect(-0.2,0.38*a.L.s,0.3,0.05); g.fillRect(-0.17,0,0.035,0.4*a.L.s); g.fillRect(0.04,0,0.035,0.4*a.L.s); }
      drawPerson(g,P,a.L,{...toolFns(P),noBag:a.act!=='walk'}); card.tex.needsUpdate=true;
      card.m.position.set(x,card.H/2+y,a.z); card.m.scale.x=F; card.m.rotation.y=yaw;
      // walkers fade at the ends of their loop so they never pop
      if(a.act==='walk'){ const e=Math.min(1,(a.span/2-Math.abs(x))/0.8); card.m.material.opacity=Math.max(0,e); card.m.visible=e>0.02; } } } };
}
