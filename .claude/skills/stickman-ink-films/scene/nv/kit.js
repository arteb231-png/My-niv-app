// Спільний набір серіалу: пози, туман, лампа, привиди, реквізит.
import * as THREE from 'three';
import { mk, walk, blend, safe, gesture, makeEmotionTrack, talkTrack } from '../../engine/storykit.js';
import { rig, clamp, lerp, sstep } from '../../rig/anim.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake } from '../../engine/camera.js';
import { EMOTIONS } from '../../face/faces.js';
const EB={...EMOTIONS.neutral};
EMOTIONS.sorrow={...EB,eyeW:1.05,eyeH:1.1,lidSad:0.12,browY:0.022,browSad:1.2,mouthOpen:0.05,mouthCurve:-0.9,mouthW:0.65};
EMOTIONS.weep={...EMOTIONS.sorrow,mouthOpen:0.35,mouthCurve:-1.1,tears:1};
EMOTIONS.eerie={...EB,eyeW:1.12,eyeH:1.18,browY:0.015,mouthCurve:1.5,mouthW:1.3};
EMOTIONS.calm={...EB,mouthCurve:0.05,mouthW:0.6};
EMOTIONS.warm={...EB,browY:0.015,browSad:0.35,mouthCurve:1.2,mouthW:1.05,blush:0.7};
export { THREE, clamp, lerp, sstep };
const hs=n=>{ const s=Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s); };
export const noise=(f,s=0)=>0.5*Math.sin(f*0.31+s)+0.3*Math.sin(f*0.83+s*2.1)+0.2*Math.sin(f*1.77+s*3.7);
// ---------- пози (зсуви від плеча/стегна, вперед = +x) ----------
const face=P=>[0.15,0.16*P.LT+0.035+0.62*P.HR];
export const POSES={
  stand:(P,A,f)=>({}),
  lamp:(P,A,f)=>({lean:0.05,hl:[A*0.62,-A*0.28+0.01*Math.sin(f*0.12)]}),
  lampHigh:(P,A,f)=>({lean:0.02,tilt:-0.1,hl:[A*0.66,A*0.18+0.01*Math.sin(f*0.12)]}),
  lampBack:(P,A,f)=>({lean:-0.14,hy:-0.03,tilt:0.05,hl:[A*0.55,-A*0.18+0.012*Math.sin(f*0.5)],hr:[-0.12,-A*0.55]}),
  hush:(P,A,f)=>({lean:-0.05,hy:-0.02,hl:[face(P)[0]+0.03,face(P)[1]-0.12],hr:[-0.08,-A*0.8]}),
  hushLamp:(P,A,f)=>({lean:-0.08,hy:-0.02,hr:[face(P)[0]+0.05,face(P)[1]-0.12],hl:[A*0.55,-A*0.35+0.008*Math.sin(f*0.6)]}),
  ears:(P,A,f)=>({lean:0.24,hy:-0.05+0.004*Math.sin(f*0.9),tilt:0.28,hl:[0.17,face(P)[1]+0.03],hr:[-0.06,face(P)[1]+0.04]}),
  earsLamp:(P,A,f)=>({lean:0.26,hy:-0.06+0.004*Math.sin(f*0.9),tilt:0.3,hl:[A*0.5,-A*0.62],hr:[0.02,face(P)[1]+0.04]}),
  crouch:(P,A,f)=>({hy:-(P.LTH+P.LSH)*0.42,lean:0.3,tilt:-0.12,fl:[0.2,0,0],fr:[-0.2,0,-0.3],hl:[A*0.5,-A*0.5],hr:[0.12,-A*0.75]}),
  crouchGive:(P,A,f)=>({hy:-(P.LTH+P.LSH)*0.42,lean:0.26,tilt:-0.12,fl:[0.2,0,0],fr:[-0.2,0,-0.3],hl:[A*0.8,-A*0.1],hr:[0.1,-A*0.75]}),
  hug:(P,A,f)=>({hy:-(P.LTH+P.LSH)*0.42,lean:0.22,tilt:0.18,fl:[0.2,0,0],fr:[-0.2,0,-0.3],hl:[A*0.72,-A*0.2],hr:[A*0.6,-A*0.5]}),
  knees:(P,A,f)=>({hy:-(P.LTH+P.LSH)*0.5,lean:0.12+0.02*Math.sin(f*0.4),tilt:-0.22,fl:[0.18,0,0],fr:[-0.24,0.02,-0.6],hl:[0.12,face(P)[1]-0.2],hr:[0.06,face(P)[1]-0.22]}),
  small:(P,A,f)=>({hy:-0.05,lean:0.12,tilt:0.12,hl:[0.13,-A*0.45],hr:[0.1,-A*0.5]}),
  hold:(P,A,f)=>({lean:0.04,hl:[0.17,-A*0.5],hr:[0.12,-A*0.52]}),
  reach:(P,A,f)=>({lean:0.12,hl:[A*0.95,0.03+0.008*Math.sin(f*0.1)],hr:[-0.06,-A*0.88]}),
  reachUp:(P,A,f)=>({lean:0.1,tilt:-0.3,hl:[A*0.62,A*0.72],hr:[-0.05,-A*0.7]}),
  cover:(P,A,f)=>({lean:0.14,tilt:-0.3,hy:0.02,hl:[A*0.84,A*0.5],hr:[-0.05,-A*0.8]}),
  shield:(P,A,f)=>({lean:-0.06,fl:[0.2,0,0],fr:[-0.2,0,0],hl:[A*0.8,-A*0.1],hr:[-A*0.75,-A*0.15]}),
  stop:(P,A,f)=>({lean:0.05,fl:[0.14,0,0],fr:[-0.14,0,0],hl:[A*0.9,0.05],hr:[-A*0.85,0.02]}),
  pull:(P,A,f)=>({lean:-0.24+0.03*Math.sin(f*0.35),hy:-0.03,fl:[0.18,0,0],fr:[-0.12,0,0],hl:[A*0.9,A*0.1],hr:[A*0.8,A*0.02]}),
  lever:(P,A,f)=>({lean:0.32,hy:-0.06,fl:[0.22,0,0],fr:[-0.22,0,0],hl:[A*0.88,A*0.15],hr:[A*0.8,A*0.05]}),
  leverDown:(P,A,f)=>({lean:0.5,hy:-0.14,fl:[0.22,0,0],fr:[-0.22,0,0],hl:[A*0.8,-A*0.55],hr:[A*0.7,-A*0.62]}),
  sit:(P,A,f)=>({hipY:0.47,lean:0.06,fl:[P.LTH*0.95,Math.max(0,0.47-P.LTH*0.35-P.LSH),0],fr:[P.LTH*0.85,Math.max(0,0.47-P.LTH*0.35-P.LSH),0],hl:[A*0.6,-A*0.38],hr:[A*0.5,-A*0.42]}),
  eat:(P,A,f)=>{ const k=0.5+0.5*Math.sin(f*0.16); return {...POSES.sit(P,A,f),lean:0.1,tilt:0.08*k,hl:[lerp(A*0.6,face(P)[0]+0.04,k),lerp(-A*0.35,face(P)[1]-0.12,k)]}; },
  apron:(P,A,f)=>({lean:0.04,tilt:0.16,hl:[0.1,-A*0.6],hr:[-0.12,-A*0.55]}),
  write:(P,A,f)=>({lean:0.08,tilt:-0.2,hl:[A*0.8+0.02*Math.sin(f*0.9),A*0.28+0.03*Math.sin(f*0.37)],hr:[-0.05,-A*0.85]}),
  arms:(P,A,f)=>({lean:0.04,hl:[A*0.8,0.05+0.02*Math.sin(f*0.07)],hr:[A*0.55,0.0]}),
  give:(P,A,f)=>({lean:0.1,hl:[A*0.88,-A*0.2],hr:[A*0.6,-A*0.32]}),
  chin:(P,A,f)=>({lean:0.02,tilt:-0.12,hl:[face(P)[0]+0.04,face(P)[1]-0.2],hr:[0.04,-A*0.6]}),
};
// ---------- контекст сегмента ----------
export function makeCtx(S,T,seg,actors,names){
  const fps=T.fps||30, ph=id=>{ const p=T.phrases.find(p=>p.id===id); if(!p) throw new Error('phrase '+id); return p; };
  const t=(id,u=0,o=0)=>{ const p=ph(id); return Math.round((p.start+(p.end-p.start)*u)*fps)+o; }, e=(id,o=0)=>Math.round(ph(id).end*fps)+o;
  const w=(id,word,o=0)=>{ const n=s=>s.toLowerCase().replace(/[^а-яіїєґa-z’'ʼ]/gi,''); const q=ph(id).words.find(x=>n(x.w).startsWith(n(word))); if(!q) throw new Error('word '+word+' in '+id); return Math.round(q.start*fps)+o; };
  const C={S,T,seg,t,e,w,f0:seg.f0,f1:seg.f1,A:{},ups:[],shakes:[]};
  // actor(name,{x,z,F,do:[[f,action,opts]],emo,talk,vis,ghost,oy})
  C.actor=(name,o)=>{ const i=names.indexOf(name); if(i<0) throw new Error('no actor '+name); const P=actors[i].man.prop, M=actors[i].man.spec.motion, A=P.LUA+P.LLA;
    let x=o.x??0, F=o.F??1; const L=[]; const list=[...o.do].sort((a,b)=>a[0]-b[0]); if(list[0][0]>seg.f0) list.unshift([seg.f0,'stand']);
    list.forEach(([f,act,q={}],k)=>{ if(q.F) F=q.F; const X=q.x??x; x=X; let fn; const f0=q.from??f;
      if(act==='walk'||act==='run'){ const to=q.to, f1=q.until??(list[k+1]?list[k+1][0]:seg.f1), FF=q.F||(to>X?1:-1); F=q.back?-FF:FF; const base=walk(P,M,f0,f1,F*X,F*to,act==='run'?'run':(q.style||'normal'),{});
        fn=g=>{ const p=base(g); if(q.carry){ const c=POSES[q.carry](P,A,g), sh=[p.hip[0]+Math.sin(p.lean)*P.LT*0.84,p.hip[1]+Math.cos(p.lean)*P.LT*0.84]; if(c.hl) p.handL=[sh[0]+c.hl[0],sh[1]+c.hl[1]]; if(q.both&&c.hr) p.handR=[sh[0]+c.hr[0],sh[1]+c.hr[1]]; } return p; }; x=to; }
      else if(act==='g'){ fn=gesture(q.n,P,M,F,X,f0,f0+(q.dur||24),q.o||{}); }
      else { const pf=typeof act==='function'?act:POSES[act]; if(!pf) throw new Error('pose '+act); const FF=F; fn=g=>{ const d=pf(P,A,g); const br=Math.sin(g*0.09+i)*0.004; return mk(P,FF,{...d,x:X+(q.dx?q.dx(g):0),hy:(d.hy||0)+br+(q.shake?0.006*noise(g*2.2,i):0)}); }; }
      L.push({f,fn,F,bl:q.bl??7}); });
    const pose=f=>{ let k=0; while(k+1<L.length&&f>=L[k+1].f) k++; const c=L[k]; let p; if(k>0&&f<c.f+c.bl&&L[k-1].F===c.F) p=blend(L[k-1].fn,c.fn,c.f,c.f+c.bl)(f); else p=c.fn(f); return {F:c.F,p:safe(P,{...p})}; };
    const z=typeof o.z==='function'?o.z:()=>o.z||0;
    const vis=o.vis?f=>o.vis.some(v=>f>=v[0]&&f<v[1]):()=>true;
    const st={i,name,P,pose,z,vis,ghost:o.ghost||null,oy:o.oy||null,human:o.human,tint:o.tint,emo:makeEmotionTrack(o.emo||[[seg.f0,'neutral']],[]),xAt:f=>{ const q=pose(f); return q.F*q.p.hip[0]; }};
    if(o.ghost){ const c=actors[i].card; c.castShadow=false; c.material.depthWrite=false; c.renderOrder=9; }
    actors[i].man.setLife({talk:o.talk?talkTrack(T,o.talk):null,...(o.ghost?{blink:false}:{})});
    C.A[name]=st; return st; };
  // held prop: S-група, приклеєна до руки
  C.held=(name,g,o={})=>{ S.scene.add(g); g.traverse(m=>{ if(m.isMesh&&!m.userData.lay1) S.L0.push(m); m.userData.noSolid=true; }); g.userData.noSolid=true;
    C.ups.push(f=>{ const a=C.A[name], on=f>=(o.from??-1e9)&&f<(o.to??1e9)&&a.vis(f); g.visible=on; if(!on) return; const q=a.pose(f), R=rig(q.p,a.P), st={F:q.F,cx:R.hip[0],z:a.z(f)}; const hd=(o.hand==='R')?R.handR:R.handL, W=S.cardW(st,f,[hd[0]+(o.off?.[0]||0),hd[1]+(o.off?.[1]||0)]), n=S.cardNormal(f), d=o.depth??0.06; g.position.set(W[0]+n[0]*d,W[1],W[2]+n[2]*d); g.rotation.set(0,S.yawCard(f),q.F*(o.tilt?o.tilt(f):0.05*Math.sin(f*0.2))); if(o.after) o.after(f,g); }); return g; };
  C.lamps=[]; C.warmAt=(x,z)=>{ let k=0; for(const L of C.lamps){ const d=Math.hypot(L.position.x-x,L.position.z-z); k=Math.max(k,clamp(1-d/(L.userData.wr||3.2),0,1)*clamp(L.intensity/3.2,0,1)); } return Math.pow(k,0.7); };
  C.on=fn=>{ C.ups.push(fn); };
  C.update=f=>C.ups.forEach(u=>u(f));
  C.shake=(at,amp=0.5,frames=10)=>impactShake(S,{at,frames,amp});
  // камера: on = ім'я | [імена] | {p:[x,y,z],size}
  C.cam=(beats,o={})=>{ const B=beats.sort((a,b)=>a.at-b.at).map((b,k)=>{ const nx=beats[k+1]?beats[k+1].at:seg.f1; const fr=b.ref??Math.round(b.at+Math.min(24,(nx-b.at)*0.4)); let subj;
      const one=n=>{ const a=C.A[n], q=a.pose(fr), R=rig(q.p,a.P), hy=R.head[1]+(a.oy?a.oy(fr):0); return actorSubject(S.actorInfo[a.i],q.F*q.p.hip[0],a.z(fr),{id:a.i,eye:hy,h:hy+a.P.HR*1.15}); };
      if(typeof b.on==='string') subj=one(b.on); else if(Array.isArray(b.on)) subj=groupSubject(...b.on.map(one)); else subj=pointSubject(b.on.p,b.on.size||0.5);
      const {on,...r}=b; return {...r,at:Math.max(0,b.at-seg.f0),subj}; });
    const cam=autoCamera(B,{total:seg.f1-seg.f0,...o}); const sh=k=>k.map(([f,...r])=>[f+seg.f0,...r]);
    C.camPlan=cam.plan.map(p=>({...p,at:p.at+seg.f0,start:p.start+seg.f0,arrive:p.arrive+seg.f0})); C.camWarn=cam.warn; S.setCamera(sh(cam.keys),{plan:C.camPlan}); };
  Object.assign(C,fxKit(S,C)); return C; }

// ---------- туман, світло ----------
let puffTex=null, glowTex=null;
function texes(S){ if(puffTex) return; puffTex=[0,1,2].map(v=>S.ctex(256,256,(g,w)=>{ for(let i=0;i<26;i++){ const a=hs(i+v*50)*6.28, r=hs(i*3+v*9)*w*0.27, x=w/2+Math.cos(a)*r, y=w/2+Math.sin(a)*r*0.7, R=w*(0.1+0.13*hs(i*7+v)); const gr=g.createRadialGradient(x,y,0,x,y,R); gr.addColorStop(0,'rgba(255,255,255,0.22)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,w,w); } }));
  glowTex=S.ctex(128,128,(g,w)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.25,'rgba(255,255,255,0.42)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,w,w); }); }
export function fxKit(S,C){ texes(S); const T=S.toon;
  const spr=(tex,color,add)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tex,color,transparent:true,depthWrite:false,fog:false,opacity:0,...(add?{blending:THREE.AdditiveBlending}:{})})); m.layers.set(1); m.userData.noSolid=true; m.userData.lay1=true; m.frustumCulled=false; return m; };
  const face=m=>m.quaternion.copy(S.camera.quaternion);
  // fog({n,box:[x0,y0,z0,x1,y1,z1],size:[a,b],op:f=>0..1,color,drift:[x,y,z]/кадр,off:f=>[x,y,z],seed})
  const fog=o=>{ const [x0,y0,z0,x1,y1,z1]=o.box, L=[], flat=y1<0.75; for(let i=0;i<o.n;i++){ const s=(o.seed||0)*17+i, m=spr(puffTex[i%3],o.color||'#dfeaf0'); m.renderOrder=o.order??(6+i*0.01); S.scene.add(m); L.push({m,x:hs(s),y:hs(s+.31),z:hs(s+.63),r:lerp(o.size[0],o.size[1],hs(s+.87)),p:s}); }
    C.ups.push(f=>{ const op=o.op?o.op(f):1, of=o.off?o.off(f):[0,0,0], dr=o.drift||[0.004,0,0]; for(const q of L){ q.m.visible=op>0.01; if(!q.m.visible) continue; const X=x1-x0||1, u=(((q.x+dr[0]*f/X)%1)+1)%1; q.m.position.set(x0+u*X+of[0],lerp(y0,y1,q.y)+0.12*Math.sin(f*0.02+q.p)+of[1],lerp(z0,z1,q.z)+of[2]); face(q.m); q.m.rotateZ(q.p+f*0.0015*(q.p%2?1:-1)); const sy=q.r*(flat?0.42:1); if(flat) q.m.quaternion.copy(S.camera.quaternion); q.m.scale.set(q.r*(flat?1.7:1.35),sy,1); q.m.position.y=Math.max(q.m.position.y,sy*0.4); q.m.material.opacity=op*(o.k??0.5)*Math.min(1,u*6,(1-u)*6); } }); return L; };
  // пасма навколо актора
  const wrap=(name,op,o={})=>{ const L=[]; for(let i=0;i<(o.n||9);i++){ const m=spr(puffTex[i%3],'#eaf3f7'); m.renderOrder=9; S.scene.add(m); L.push(m); }
    C.ups.push(f=>{ const k=op(f), a=C.A[name], q=a.pose(f), x=q.F*q.p.hip[0], y=q.p.hip[1]+0.16; L.forEach((m,i)=>{ m.visible=k>0.01; if(!m.visible) return; const an=f*0.07+i*0.7; m.position.set(x+Math.cos(an)*0.3,y+0.12*Math.sin(i*1.7+f*0.04)+(o.dy||0),a.z(f)+0.2+Math.sin(an)*0.18); face(m); m.scale.set(0.55,0.24,1); m.material.opacity=k*0.55; }); }); };
  const glow=(pos,color,size,op,add=true)=>{ const m=spr(glowTex,color,add); m.renderOrder=8; S.scene.add(m); C.ups.push(f=>{ const p=typeof pos==='function'?pos(f):pos, k=typeof op==='function'?op(f):op; m.visible=!!p&&k>0.01; if(!m.visible) return; m.position.set(...p); face(m); const s=typeof size==='function'?size(f):size; m.scale.set(s,s,1); m.material.opacity=Math.min(1,k); }); return m; };
  const point=(color,I,dist,decay=1.1)=>{ const L=new THREE.PointLight(color,I,dist,decay); L.layers.enableAll(); S.scene.add(L); C.lamps.push(L); return L; };
  const box=(w,h,d,c,x,y,z,ry=0,o={})=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='string'?T(c):c); m.position.set(x,y,z); m.rotation.y=ry; if(o.rz) m.rotation.z=o.rz; if(o.rx) m.rotation.x=o.rx; return o.raw?m:S.add(m,{cast:o.cast??true}); };
  const emis=c=>new THREE.MeshBasicMaterial({color:c});
  // гасова лампа в руці
  const lamp=(name,o={})=>{ const g=new THREE.Group(), br=T('#8d6a34'); const c=(r1,r2,h,m,y)=>{ const q=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,14),m); q.position.y=y; g.add(q); return q; };
    c(0.07,0.08,0.05,br,-0.27); c(0.05,0.065,0.03,br,-0.235); const gl=c(0.055,0.05,0.13,emis('#ffd98a'),-0.155); c(0.035,0.06,0.04,br,-0.07); const h=new THREE.Mesh(new THREE.TorusGeometry(0.075,0.007,6,18,Math.PI),br); h.position.y=-0.075; g.add(h);
    const L=point('#ffb765',1,o.dist||6.5); const lv=o.level||(()=>1); const on=f=>f>=(o.from??-1e9)&&f<(o.to??1e9)?lv(f)*(1+0.07*noise(f,2)):0;
    C.held(name,g,{...o,after:f=>{ const k=on(f); gl.material.color.set('#ffd98a').multiplyScalar(0.12+1.1*k); }});
    C.ups.push(f=>{ const k=on(f); const n=S.cardNormal(f); L.position.set(g.position.x+n[0]*0.25,g.position.y-0.1,g.position.z+n[2]*0.25); L.intensity=k>0?(o.I||3.6)*k:0.0001; });
    glow(f=>[g.position.x,g.position.y-0.15,g.position.z+0.05],'#ffb45a',f=>1.5+0.1*noise(f,5),f=>g.visible?0.62*on(f):0); return {g,L}; };
  // радіо
  const radio=(x,y,z,ry,o={})=>{ const g=new THREE.Group(); const a=(m,px,py,pz)=>{ m.position.set(px,py,pz); g.add(m); return m; }; a(new THREE.Mesh(new THREE.BoxGeometry(0.42,0.26,0.16),T('#7a4a2c')),0,0.13,0);
    const tx=S.ctex(256,160,(c,W,H)=>{ c.fillStyle='#d9c08a'; c.fillRect(0,0,W,H); c.fillStyle='#4a3020'; for(let i=0;i<9;i++) c.fillRect(14,16+i*15,120,7); c.fillStyle='#2a1d16'; c.fillRect(150,18,92,50); c.fillStyle='#ffb45a'; c.fillRect(156,24,80,38); c.fillStyle='#2a1d16'; for(let i=0;i<6;i++) c.fillRect(164+i*12,30,3,14); });
    a(new THREE.Mesh(new THREE.BoxGeometry(0.38,0.22,0.01),T('#ffffff',{map:tx})),0,0.13,0.083); for(const k of [0.08,0.15]){ const n=a(new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.03,12),T('#c9b48e')),k,0.07,0.095); n.rotation.x=Math.PI/2; }
    const an=a(new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.42,5),T('#9aa3ad')),-0.16,0.44,-0.03); an.rotation.z=0.35; const led=a(new THREE.Mesh(new THREE.SphereGeometry(0.017,10,8),emis('#ff3a24')),-0.02,0.215,0.09);
    const lv=o.level||(()=>1); if(!o.held){ g.position.set(x,y,z); g.rotation.y=ry; S.add(g); g.userData.noSolid=true; } C.ups.push(f=>{ const k=lv(f); led.material.color.setRGB(0.25+1.5*k,0.05+0.12*k,0.04); });
    const wp=new THREE.Vector3(); glow(f=>{ if(!g.visible) return null; g.updateMatrixWorld(true); led.getWorldPosition(wp); return [wp.x,wp.y,wp.z+0.03]; },'#ff4a30',0.42,f=>0.8*lv(f)); return g; };
  const canister=()=>{ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.28,0.1),T('#c8321f')); b.position.y=-0.18; g.add(b); const c=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.03,0.03),T('#9a2415')); g.add(c); for(const x of [-0.06,0.06]){ const q=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.05,0.03),T('#9a2415')); q.position.set(x,-0.02,0); g.add(q); } const n=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.05,8),T('#2a1d16')); n.position.set(0.09,-0.02,0); g.add(n);
    for(const r of [0.7,-0.7]){ const q=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.014,0.004),T('#e8674e')); q.position.set(0,-0.18,0.052); q.rotation.z=r; g.add(q); } return g; };
  const boards=(x,y,z,w,n=4,h=1.5)=>{ for(let i=0;i<n;i++) box(w,0.15,0.04,T('#ffffff',{map:S.tex.plank}),x+(hs(i+x)-0.5)*0.08,y-h/2+h*(i+0.5)/n,z+0.03+0.012*(i%2),0,{rz:(hs(i*3+x)-0.5)*0.24}); };
  const rubble=(n,b,seed=1)=>{ for(let i=0;i<n;i++){ const s=0.06+0.16*hs(i+seed*9), m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),T(['#8a8178','#6f675f','#a39684'][i%3])); m.position.set(lerp(b[0],b[2],hs(i*2+seed)),s*0.45,lerp(b[1],b[3],hs(i*5+seed))); m.rotation.set(i,i*2,i*3); S.add(m); } };
  const car=(x,z,ry=0,col='#7a8a86')=>{ const g=new THREE.Group(); const a=(m,px,py,pz)=>{ m.position.set(px,py,pz); g.add(m); return m; }; a(new THREE.Mesh(new THREE.BoxGeometry(2.7,0.42,1.15),T(col)),0,0.5,0); const sh=new THREE.Shape(); sh.moveTo(-0.85,0); sh.lineTo(0.8,0); sh.lineTo(0.42,0.46); sh.lineTo(-0.55,0.46); sh.closePath(); const cb=new THREE.ExtrudeGeometry(sh,{depth:1.0,bevelEnabled:false}); a(new THREE.Mesh(cb,T(col)),-0.05,0.7,-0.5);
    const gs=sh.clone(); const gg=new THREE.ShapeGeometry(gs); const gm=a(new THREE.Mesh(gg,T('#2c3a42')),-0.04,0.735,0.512); gm.scale.set(0.84,0.8,1); a(new THREE.Mesh(new THREE.BoxGeometry(0.05,0.4,0.02),T(col)),-0.02,0.9,0.52); for(const [px,ry2] of [[-0.85,0],[0.85,0.0]]){ const wh=a(new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.27,0.2,16),T('#2a2420')),px,px<0?0.2:0.26,0.52); wh.rotation.x=Math.PI/2; const hb=a(new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,0.22,12),T('#9aa3ad')),px,px<0?0.2:0.26,0.52); hb.rotation.x=Math.PI/2; }
    for(let i=0;i<9;i++) a(new THREE.Mesh(new THREE.BoxGeometry(0.1+0.22*hs(i),0.05+0.09*hs(i+3),0.01),T('#8a4a2a')),-1.2+i*0.3,0.42+0.2*hs(i+7),0.578); a(new THREE.Mesh(new THREE.BoxGeometry(0.03,0.12,0.24),T('#e8d9a8')),1.36,0.55,0.35); g.rotation.set(0,ry,0.025); g.position.set(x,0,z); S.add(g); return g; };
  // напис на площині
  const plate=(w,h,draw,x,y,z,o={})=>{ const t=S.ctex(Math.round(512*w/h),512,draw); const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),o.basic?new THREE.MeshBasicMaterial({map:t,transparent:!!o.alpha}):T('#ffffff',{map:t,transparent:!!o.alpha})); m.position.set(x,y,z); m.rotation.y=o.ry||0; if(o.alpha){ m.layers.set(1); m.userData.noSolid=true; S.scene.add(m); } else S.add(m,{cast:false}); m.userData.t=t; return m; };
  // двері в задній стіні: open(f)=кут, glow = туман за ними, jolt(f) = тремтіння від стуку
  const door=(x,z,o={})=>{ const W=o.w||0.98,H=o.h||2.1, fr=o.frame||'#4a2f1c'; const bk=new THREE.Mesh(new THREE.PlaneGeometry(W,H),emis(o.back||'#cfdfe8')); bk.position.set(x,H/2,z+0.012); S.add(bk,{cast:false});
    for(const s of [-1,1]) box(0.09,H+0.09,0.14,fr,x+s*(W/2+0.045),H/2,z+0.05); box(W+0.18,0.09,0.14,fr,x,H+0.045,z+0.05); const pv=new THREE.Group(); pv.position.set(x+W/2,0,z+0.07); const tex=S.ctex(256,512,(g,w,h)=>{ g.fillStyle=o.col||'#7d5230'; g.fillRect(0,0,w,h); g.strokeStyle='rgba(30,16,8,0.65)'; g.lineWidth=5; for(let i=1;i<5;i++){ g.beginPath(); g.moveTo(i*w/5,0); g.lineTo(i*w/5,h); g.stroke(); } g.fillStyle='rgba(40,22,12,0.75)'; g.fillRect(0,70,w,34); g.fillRect(0,h-110,w,34); for(let i=0;i<24;i++){ g.strokeStyle='rgba(30,16,8,0.25)'; g.lineWidth=2; const X=hs(i)*w,Y=hs(i+4)*h; g.beginPath(); g.moveTo(X,Y); g.lineTo(X+4,Y+70); g.stroke(); } });
    const p=new THREE.Mesh(new THREE.BoxGeometry(W,H,0.06),T('#ffffff',{map:tex})); p.position.set(-W/2,H/2,0); pv.add(p); const kn=new THREE.Mesh(new THREE.SphereGeometry(0.035,10,8),T('#d9a93a')); kn.position.set(-W+0.1,1.0,0.06); pv.add(kn); pv.userData.noSolid=true; S.add(pv);
    C.ups.push(f=>{ const op=o.open?o.open(f):0, j=o.jolt?o.jolt(f):0; pv.rotation.y=op+0.02*j*Math.sin(f*2.6); pv.position.z=z+0.07+0.012*j*Math.sin(f*3.1); }); return pv; };
  // вікно, в яке тисне туман (накладка перед склом)
  const fogPane=(x,y,z,w,h,op,o={})=>{ const m=plate(w,h,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#6f8796'); gr.addColorStop(1,'#d5e4eb'); g.fillStyle=gr; g.fillRect(0,0,W,H); for(let i=0;i<30;i++){ const X=hs(i)*W,Y=hs(i+9)*H,R=40+90*hs(i+5), q=g.createRadialGradient(X,Y,0,X,Y,R); q.addColorStop(0,'rgba(255,255,255,0.35)'); q.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=q; g.fillRect(0,0,W,H); }
      if(o.sil){ g.fillStyle='rgba(52,72,86,0.72)'; g.beginPath(); g.ellipse(W*0.5,H*0.37,W*0.17,H*0.19,0,0,7); g.fill(); g.beginPath(); g.ellipse(W*0.5,H*0.97,W*0.33,H*0.42,0,0,7); g.fill(); g.fillStyle='rgba(240,250,255,0.95)'; for(const s of [-1,1]){ g.beginPath(); g.ellipse(W*(0.5+s*0.065),H*0.36,W*0.026,H*0.028,0,0,7); g.fill(); } } },x,y,z,{basic:true,alpha:true,ry:o.ry}); m.renderOrder=3; m.material.depthWrite=false; m.material.fog=false; C.ups.push(f=>{ const k=op(f); m.visible=k>0.01; m.material.opacity=Math.min(1,k); }); return m; };
  // мертвий прожектор станції: beamK(f) 0..1, yaw(f)
  const search=(x,y,z,o={})=>{ const s=o.s||1, g=new THREE.Group(); const a=(m,p,px,py,pz)=>{ m.position.set(px,py,pz); p.add(m); return m; }; a(new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.52,0.35,18),T('#5d6670')),g,0,0.18,0); a(new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.12,0.4,10),T('#4a5258')),g,0,0.5,0); const hd=new THREE.Group(); hd.position.y=1.0; g.add(hd); for(const q of [-1,1]) a(new THREE.Mesh(new THREE.BoxGeometry(0.05,0.7,0.12),T('#4a5258')),g,q*0.5,0.95,0); a(new THREE.Mesh(new THREE.BoxGeometry(1.05,0.06,0.12),T('#4a5258')),g,0,0.62,0);
    const dr=a(new THREE.Mesh(new THREE.CylinderGeometry(0.46,0.36,0.6,24),T('#7c8a92')),hd,0,0,0); dr.rotation.x=Math.PI/2; const rim=a(new THREE.Mesh(new THREE.TorusGeometry(0.46,0.04,8,28),T('#b5442f')),hd,0,0,0.3); const ln=a(new THREE.Mesh(new THREE.CircleGeometry(0.43,28),emis('#26323a')),hd,0,0,0.31);
    const L=22, cg=new THREE.CylinderGeometry(o.r1||3.2,0.42,L,32,1,true); cg.translate(0,L/2,0); cg.rotateX(Math.PI/2); const bt=S.ctex(8,256,(c,W,H)=>{ const gr=c.createLinearGradient(0,H,0,0); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.3,'rgba(255,255,255,0.5)'); gr.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=gr; c.fillRect(0,0,W,H); }); bt.wrapT=THREE.ClampToEdgeWrapping; const bm=new THREE.Mesh(cg,new THREE.MeshBasicMaterial({map:bt,color:'#ffe9b0',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})); bm.layers.set(1); bm.position.z=0.32; bm.userData.noSolid=true; bm.userData.lay1=true; hd.add(bm);
    g.position.set(x,y,z); g.scale.setScalar(s); S.add(g); const k0=S.L0.indexOf(bm); if(k0>=0) S.L0.splice(k0,1); bm.castShadow=false; const PL=o.light===false?null:point('#fff0c4',0.0001,16,0.9); if(PL) PL.userData.wr=3.4; const wp=new THREE.Vector3();
    C.ups.push(f=>{ const k=o.beam?o.beam(f):0; hd.rotation.set(o.pitch?o.pitch(f):-0.12,o.yaw?o.yaw(f):0,0,'YXZ'); ln.material.color.set('#26323a').lerp(new THREE.Color(2.4,2.1,1.5),Math.min(1,k)); bm.visible=k>0.01; bm.material.opacity=0.42*k; if(PL){ PL.intensity=k>0.01?3.4*k:0.0001; PL.position.set(x-0.9,y+1.7*s,z+1.5); } });
    glow(f=>{ g.updateMatrixWorld(true); ln.getWorldPosition(wp); return [wp.x,wp.y,wp.z+0.1]; },'#ffe6a8',f=>2.0*s,f=>o.beam?0.6*Math.min(1,o.beam(f)):0); return {g,hd}; };
  // настрій: туман сцени, серпанок, насиченість
  const mood=o=>{ if(o.fog){ S.setFogBase(o.fog[1],o.fog[2]); S.scene.fog.color.set(o.fog[0]); } const U=S.POST.mat.uniforms; if(o.haze){ const c=new THREE.Color(o.haze[0]).convertLinearToSRGB(); U.hazeCol.value.set(c.r,c.g,c.b); U.hazeAmt.value=o.haze[1]; } if(o.mul) U.moodMul.value.set(...o.mul); if(o.edge){ U.edF.value.x=o.edge[0]; U.edF.value.y=o.edge[1]; } if(o.sat!=null) U.satK.value=o.sat; if(o.sun!=null) S.sun.intensity=o.sun; if(o.hemi!=null) S.hemi.intensity=o.hemi; };
  const hide=(fn)=>{ const v=new THREE.Vector3(), bb=new THREE.Box3(); S.scene.updateMatrixWorld(true); S.L0.forEach(m=>{ if(m.userData.tex) return; bb.setFromObject(m); bb.getCenter(v); const s=bb.getSize(new THREE.Vector3()); if(fn(v,s,m)) { m.visible=false; m.userData.noSolid=true; m.castShadow=false; } }); };
  // прибрати дрібні речі в прямокутнику [x0,z0,x1,z1]
  const clear=(b,mx=3,my=4.2)=>hide((v,s,m)=>v.x>b[0]&&v.x<b[2]&&v.z>b[1]&&v.z<b[3]&&s.x<mx&&s.y<my&&s.z<mx);
  return {clear,fog,wrap,glow,point,box,emis,lamp,radio,canister,boards,rubble,car,plate,door,fogPane,search,mood,hide,spr}; }
