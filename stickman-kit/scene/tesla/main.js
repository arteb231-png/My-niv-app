// scene/tesla/main.js — «Війна струмів» (narrated explainer, 9:16, ~63.7 s). Same pipeline as scene/zemmelweis:
//   rulebook v2.1: eye-level live camera (PCHIP + gaussian + roll + drift), DOF, cards lit by the scene, warm face fill,
//   expression swaps under blinks, anticipation/rebound, breathing; takes = place+time; motivated transitions.
import * as THREE from 'three';
import { rig, clamp, lerp, sstep } from '../../rig/anim.js';
import { InkMan, CARD_W, CARD_H } from '../../rig/character.js';
import { makeCard } from '../../engine/engine.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mk, keys, walker, blend, safe } from '../../engine/storykit.js';

await document.fonts.load('800 100px Inter'); await document.fonts.load('700 100px Inter');
const S=createStage({setting:'empty',fog:[14,70],seed:1884});
const {scene,toon,add,tex,rnd,ctex,camera}=S;
const TOTAL=1912;
const sky=scene.children.find(o=>o.isMesh&&o.geometry&&o.geometry.type==='SphereGeometry');
const hemi=scene.children.find(o=>o.isHemisphereLight);
scene.add(camera);

// ============ takes (place + time) ============
const TK=[ {id:'hotel',f0:0,f1:110}, {id:'street',f0:110,f1:350}, {id:'lab',f0:350,f1:760}, {id:'war',f0:760,f1:1049}, {id:'show',f0:1049,f1:1231},
  {id:'fair',f0:1231,f1:1409}, {id:'falls',f0:1409,f1:1502}, {id:'socket',f0:1502,f1:1615}, {id:'office',f0:1615,f1:1802}, {id:'end',f0:1802,f1:1912} ];
const takeAt=f=>TK.find(t=>f>=t.f0&&f<t.f1)||TK[TK.length-1];
const WIPE_DOOR=[350,1615], WHIP=[110,1049,1409,1502], FLASH=[760], DARK=[1231];


// ============ helpers ============
const INK='#2a1d17';
const box=(w,h,d,mat)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof mat==='string'?toon(mat):mat);
const put=(m,x,y,z,ry=0)=>{ m.position.set(x,y,z); m.rotation.y=ry; return add(m); };
function rbox(w,h,d,col,b=0.025){ const s=new THREE.Shape(); const x=-w/2,y=-h/2; s.moveTo(x+b,y); s.lineTo(x+w-b,y); s.quadraticCurveTo(x+w,y,x+w,y+b); s.lineTo(x+w,y+h-b); s.quadraticCurveTo(x+w,y+h,x+w-b,y+h); s.lineTo(x+b,y+h); s.quadraticCurveTo(x,y+h,x,y+h-b); s.lineTo(x,y+b); s.quadraticCurveTo(x,y,x+b,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b*0.6,bevelSegments:2}); g.translate(0,0,-(d-2*b)/2); return new THREE.Mesh(g,typeof col==='string'?toon(col):col); }
function textTex(lines,{w=1024,h=320,bg='#f3e6c8',fg=INK,border=INK,size=130,weight=800,lh=1.05,pad=24}={}){
  return ctex(w,h,(g)=>{ g.fillStyle=bg; g.fillRect(0,0,w,h); if(border){ g.strokeStyle=border; g.lineWidth=14; g.strokeRect(pad,pad,w-2*pad,h-2*pad); }
    g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle'; const L=Array.isArray(lines)?lines:[lines];
    L.forEach((t,i)=>{ let s=size*(i===0?1:0.62); g.font=`${weight} ${s}px Inter, DejaVu Sans, sans-serif`; while(g.measureText(t).width>w-pad*4&&s>20){ s-=4; g.font=`${weight} ${s}px Inter, DejaVu Sans, sans-serif`; }
      g.fillText(t,w/2,h/2+(i-(L.length-1)/2)*size*lh); }); }); }
const plane=(t,w,h)=>new THREE.Mesh(new THREE.PlaneGeometry(w,h),toon('#ffffff',{map:t}));
function sprite(t,s,layer=1){ const m=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false})); m.scale.set(s,s,1); m.layers.set(layer); scene.add(m); m.visible=false; return m; }
const steamTex=ctex(128,128,(g)=>{ g.fillStyle='#f4efe6'; g.strokeStyle=INK; g.lineWidth=7; for(const [x,y,r] of [[50,70,30],[78,58,26],[64,40,22]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fill(); g.stroke(); } for(const [x,y,r] of [[50,70,26],[78,58,22],[64,40,18]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fill(); } });
const sweatTex=ctex(64,96,(g)=>{ g.fillStyle='#bfe0f5'; g.strokeStyle=INK; g.lineWidth=5; g.beginPath(); g.moveTo(32,8); g.quadraticCurveTo(56,52,32,84); g.quadraticCurveTo(8,52,32,8); g.fill(); g.stroke(); g.fillStyle='#fff'; g.beginPath(); g.arc(26,56,6,0,7); g.fill(); });
const starTex=ctex(128,128,(g)=>{ g.translate(64,64); g.fillStyle='#ffd25e'; g.strokeStyle=INK; g.lineWidth=7; g.beginPath(); for(let i=0;i<10;i++){ const r=i%2?22:56, a=i*Math.PI/5-Math.PI/2; g.lineTo(Math.cos(a)*r,Math.sin(a)*r); } g.closePath(); g.fill(); g.stroke(); });
const glowTex=ctex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(255,220,150,0.9)'); gr.addColorStop(0.4,'rgba(255,190,110,0.35)'); gr.addColorStop(1,'rgba(255,190,110,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });

// ============ textures ============
const tx={
  wallpaper:ctex(512,512,(g,w,h)=>{ g.fillStyle='#b9a98c'; g.fillRect(0,0,w,h); for(let x=0;x<w;x+=64){ g.fillStyle='rgba(120,90,60,0.25)'; g.fillRect(x,0,22,h); } for(let y=24;y<h;y+=64) for(let x=32;x<w;x+=64){ g.fillStyle='rgba(140,60,50,0.3)'; g.beginPath(); g.arc(x,y,6,0,7); g.fill(); }
    for(let i=0;i<500;i++){ g.fillStyle='rgba(80,60,40,'+rnd()*0.12+')'; g.fillRect(rnd()*w,rnd()*h,3+rnd()*6,2); } },[6,2]),
  plasterW:ctex(512,512,(g,w,h)=>{ g.fillStyle='#e7dcc4'; g.fillRect(0,0,w,h); for(let i=0;i<900;i++){ g.fillStyle='rgba(150,120,90,'+rnd()*0.14+')'; g.fillRect(rnd()*w,rnd()*h,2+rnd()*8,2); } },[4,2]),
  facade:ctex(256,512,(g,w,h)=>{ g.fillStyle='#4a4f66'; g.fillRect(0,0,w,h); for(let y=16;y<h;y+=48) for(let x=12;x<w;x+=40){ g.fillStyle='#262a3a'; g.fillRect(x,y,22,30); } },[1,1]),
  win:ctex(256,512,(g,w,h)=>{ g.fillStyle='#000'; g.fillRect(0,0,w,h); for(let y=16;y<h;y+=48) for(let x=12;x<w;x+=40){ if(rnd()<0.62){ g.fillStyle=rnd()<0.7?'#ffd27a':'#fff0c0'; g.fillRect(x,y,22,30); } } },[1,1]),
  water:ctex(256,512,(g,w,h)=>{ g.fillStyle='#8fc4e0'; g.fillRect(0,0,w,h); for(let i=0;i<220;i++){ const x=rnd()*w; g.strokeStyle=rnd()<0.5?'rgba(255,255,255,0.75)':'rgba(60,120,170,0.5)'; g.lineWidth=2+rnd()*5; g.beginPath(); g.moveTo(x,rnd()*h); g.lineTo(x+rnd()*6-3,rnd()*h); g.stroke(); } },[3,1]),
  river:ctex(512,256,(g,w,h)=>{ g.fillStyle='#5f9ec4'; g.fillRect(0,0,w,h); for(let i=0;i<120;i++){ g.strokeStyle='rgba(255,255,255,'+(0.2+rnd()*0.4)+')'; g.lineWidth=2+rnd()*3; const x=rnd()*w,y=rnd()*h; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+20,y-6,x+46,y); g.stroke(); } },[4,2]),
  rock:ctex(512,512,(g,w,h)=>{ g.fillStyle='#8d7a66'; g.fillRect(0,0,w,h); for(let i=0;i<90;i++){ const v=110+rnd()*60; g.fillStyle=`rgb(${v},${v*0.88|0},${v*0.74|0})`; g.beginPath(); g.ellipse(rnd()*w,rnd()*h,20+rnd()*50,10+rnd()*24,rnd()*3,0,7); g.fill(); }
    g.strokeStyle='rgba(40,30,20,0.4)'; g.lineWidth=3; for(let i=0;i<20;i++){ g.beginPath(); let x=rnd()*w,y=rnd()*h; g.moveTo(x,y); for(let k=0;k<4;k++){ x+=rnd()*60-30; y+=rnd()*50; g.lineTo(x,y); } g.stroke(); } },[3,2]),
  curtain:ctex(256,512,(g,w,h)=>{ g.fillStyle='#a8282e'; g.fillRect(0,0,w,h); for(let x=0;x<w;x+=32){ const gr=g.createLinearGradient(x,0,x+32,0); gr.addColorStop(0,'rgba(60,0,10,0.45)'); gr.addColorStop(0.5,'rgba(255,120,120,0.15)'); gr.addColorStop(1,'rgba(60,0,10,0.45)'); g.fillStyle=gr; g.fillRect(x,0,32,h); } },[2,1]),
  panel:ctex(512,256,(g,w,h)=>{ g.fillStyle='#6b4326'; g.fillRect(0,0,w,h); for(let x=0;x<w;x+=128){ g.fillStyle='#5a3620'; g.fillRect(x+14,24,100,h-48); g.fillStyle='rgba(255,220,170,0.15)'; g.fillRect(x+14,24,100,5); } },[6,1]),
  mint:ctex(512,512,(g,w,h)=>{ g.fillStyle='#cfe3d6'; g.fillRect(0,0,w,h); for(let i=0;i<500;i++){ g.fillStyle='rgba(90,120,100,'+rnd()*0.1+')'; g.fillRect(rnd()*w,rnd()*h,3+rnd()*6,2); } },[4,2]),
  lightwood:ctex(1024,512,(g,w,h)=>{ for(let y=0;y<8;y++){ g.fillStyle=['#d9b98c','#e2c497','#d2b082','#dcbd90'][y%4]; g.fillRect(0,y*64,w,64); g.fillStyle='rgba(90,60,30,0.3)'; g.fillRect(0,y*64,w,2); g.fillRect((y*337)%900,y*64,2,64); } },[6,6]),
};
const sparkTex=ctex(128,256,(g)=>{ g.strokeStyle=INK; g.lineJoin='round'; g.lineCap='round'; const P=[[70,8],[40,100],[78,110],[34,248],[96,96],[58,88],[92,8]];
  g.beginPath(); P.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.closePath(); g.fillStyle='#ffe04a'; g.fill(); g.lineWidth=8; g.stroke(); });
const boltTex=ctex(512,128,(g)=>{ g.lineCap='round'; g.lineJoin='round'; const pts=[]; for(let i=0;i<=12;i++) pts.push([i*512/12,64+(i%2?-1:1)*(18+rnd()*26)]);
  for(const [c,wid] of [['rgba(160,200,255,0.5)',28],['#bfe4ff',12],['#ffffff',5]]){ g.strokeStyle=c; g.lineWidth=wid; g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.stroke(); } });
const coinTex=ctex(128,128,(g)=>{ g.fillStyle='#d89a3a'; g.strokeStyle=INK; g.lineWidth=8; g.beginPath(); g.arc(64,64,52,0,7); g.fill(); g.stroke(); g.strokeStyle='#f6d488'; g.lineWidth=5; g.beginPath(); g.arc(64,64,38,0,7); g.stroke();
  g.fillStyle=INK; g.font='800 64px Inter'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('¢',64,68); });
const wordTex=(t,col='#ffd25e',w=256,h=128,size=84)=>ctex(w,h,(g)=>{ g.font=`800 ${size}px Inter`; g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round'; g.strokeStyle=INK; g.lineWidth=16; g.strokeText(t,w/2,h/2); g.fillStyle=col; g.fillText(t,w/2,h/2); });
const haTex=wordTex('ХА!'), dollarTex=wordTex('$','#8adf7a',128,128,100), zzTex=wordTex('VS','#ff6a4a');
const crumbTex=ctex(32,32,(g)=>{ g.fillStyle='#d9b77a'; g.strokeStyle=INK; g.lineWidth=4; g.beginPath(); g.arc(16,16,10,0,7); g.fill(); g.stroke(); });
const scrapTex=ctex(128,128,(g)=>{ g.fillStyle='#f3ead2'; g.strokeStyle=INK; g.lineWidth=6; g.beginPath(); g.moveTo(14,20); g.lineTo(110,8); g.lineTo(118,96); g.lineTo(60,120); g.lineTo(8,92); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle='rgba(40,30,20,0.5)'; g.lineWidth=4; for(let y=40;y<100;y+=16){ g.beginPath(); g.moveTo(24,y); g.lineTo(98,y-6); g.stroke(); } });
const moonTex=ctex(256,256,(g)=>{ const gr=g.createRadialGradient(128,128,20,128,128,128); gr.addColorStop(0,'rgba(255,248,220,1)'); gr.addColorStop(0.35,'rgba(255,240,200,0.9)'); gr.addColorStop(0.42,'rgba(200,210,255,0.25)'); gr.addColorStop(1,'rgba(200,210,255,0)'); g.fillStyle=gr; g.fillRect(0,0,256,256); });
const mistTex=ctex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(255,255,255,0.8)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });

// ============ shared builders ============
const basic=(c,k=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k)});
function floor(x,z,w,d,map){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),toon('#ffffff',{map})); m.rotation.x=-Math.PI/2; m.position.set(x,0.006,z); return add(m,{cast:false}); }
function room(x,{w=10,d=6,h=3.3,zb=-2.6,wall,ceil='#e6dac2',skip=null}){ if(!skip) { const b=box(w,h,0.2,toon('#ffffff',{map:wall})); b.position.set(x,h/2,zb); add(b); }
  for(const s of [-1,1]){ const sw=box(0.2,h,d,toon('#ffffff',{map:wall})); sw.position.set(x+s*w/2,h/2,zb+d/2); add(sw); }
  const c=box(w,0.15,d,ceil); c.position.set(x,h,zb+d/2); add(c,{cast:false}); const sk=box(w,0.14,0.08,'#3a2a1a'); sk.position.set(x,0.07,zb+0.14); add(sk); }
function wallWithHole(x0,x1,h,zb,hole,mat){ const [hx0,hx1,hy0,hy1]=hole; const parts=[[x0,hx0,0,h],[hx1,x1,0,h],[hx0,hx1,0,hy0],[hx0,hx1,hy1,h]];
  for(const [a,b,c,d] of parts){ if(b-a<0.01||d-c<0.01) continue; const m=box(b-a,d-c,0.2,mat); m.position.set((a+b)/2,(c+d)/2,zb); add(m); } }
function winFrame(cx,cy,zb,w,h){ const g=new THREE.Group(); const c='#efe4cf'; for(const [a,b,ww,hh] of [[0,h/2,w+0.12,0.08],[0,-h/2,w+0.12,0.1],[-w/2,0,0.08,h],[w/2,0,0.08,h],[0,0,0.05,h],[0,h*0.12,w,0.05]]){ const m=box(ww,hh,0.14,c); m.position.set(a,b,0); g.add(m); }
  g.position.set(cx,cy,zb+0.02); return add(g); }
function city(x0,x1,z0,z1,n,o={}){ const out=[]; for(let i=0;i<n;i++){ const w=1.4+rnd()*2.2, h=(o.h0??3)+rnd()*(o.h1??7), d=1.4+rnd()*2; const x=x0+(x1-x0)*(i+rnd()*0.6)/n, z=z0+(z1-z0)*rnd();
    const mat=new THREE.MeshLambertMaterial({map:tx.facade,emissive:'#ffcf7a',emissiveMap:tx.win,emissiveIntensity:0,color:o.col||'#8a90a8'}); const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,h/2,z); add(m,{cast:false});
    if(i%4===1){ const t=new THREE.Mesh(new THREE.ConeGeometry(w*0.35,1.4,4),toon('#5a5f74')); t.position.set(x,h+0.7,z); t.rotation.y=Math.PI/4; add(t,{cast:false}); }
    out.push({mat,x,z,d:rnd()}); } return out; }
function pole(x,z,h=2.7,col='#6b4a2c'){ const g=new THREE.Group(); const p=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.07,h,8),toon(col)); p.position.y=h/2; g.add(p); const a=box(0.9,0.07,0.07,col); a.position.y=h-0.2; g.add(a);
  for(const s of [-0.38,0,0.38]){ const ins=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.08,8),toon('#cfe6f0')); ins.position.set(s,h-0.13,0); g.add(ins); } g.position.set(x,0,z); add(g); return [x,h-0.1,z]; }
function wire(a,b,r=0.012,col='#2a2420',sag=0.18){ const g=new THREE.Group(); const N=6; for(let i=0;i<N;i++){ const t0=i/N,t1=(i+1)/N; const p=t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*4*t*(1-t),lerp(a[2],b[2],t)];
    const A=new THREE.Vector3(...p(t0)), B=new THREE.Vector3(...p(t1)); const L=A.distanceTo(B); const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,5),toon(col)); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()); g.add(m); }
  return add(g,{cast:false}); }
const BULBS=[]; // {p:[x,y,z], r, grp, t (light time), dc (brightness factor)}
function bulb(x,y,z,r,grp,t=0,dc=1){ BULBS.push({p:[x,y,z],r,grp,t,dc}); }
function sign(x,y,z,lines,w,h,o={}){ const m=plane(textTex(lines,{w:1024,h:Math.round(1024*h/w),size:o.size||150,bg:o.bg||'#f3e6c8',fg:o.fg||INK,border:o.border??INK}),w,h); m.position.set(x,y,z); m.rotation.y=o.ry||0; add(m,{cast:false}); return m; }
function chair(x,z,ry=0,col='#7a5234'){ const g=new THREE.Group(); const s=rbox(0.44,0.05,0.42,col,0.015); s.position.y=0.46; g.add(s); for(const [a,b] of [[-0.18,-0.17],[0.18,-0.17],[-0.18,0.17],[0.18,0.17]]){ const l=box(0.04,0.46,0.04,col); l.position.set(a,0.23,b); g.add(l); }
  const bk=rbox(0.44,0.5,0.04,col,0.015); bk.position.set(0,0.74,-0.19); g.add(bk); g.position.set(x,0,z); g.rotation.y=ry; return add(g); }
function table(x,z,w,d,h=0.75,col='#7a5234'){ const t=rbox(w,0.06,d,col,0.015); t.position.set(x,h,z); add(t); for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const l=box(0.05,h,0.05,col); l.position.set(x+a*(w/2-0.06),h/2,z+b*(d/2-0.06)); add(l); } }
function pigeon(){ const g=new THREE.Group(); const body=new THREE.Mesh(new THREE.SphereGeometry(0.07,12,8),toon('#8f96a8')); body.scale.set(1.35,0.9,0.9); g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.04,10,8),toon('#7b8296')); head.position.set(0.085,0.06,0); g.add(head); const neck=new THREE.Mesh(new THREE.SphereGeometry(0.045,10,8),toon('#6f9a8a')); neck.position.set(0.06,0.03,0); g.add(neck);
  const beak=new THREE.Mesh(new THREE.ConeGeometry(0.012,0.035,6),toon('#e0a040')); beak.rotation.z=-Math.PI/2; beak.position.set(0.13,0.055,0); g.add(beak);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(0.04,0.1,4),toon('#5f6578')); tail.rotation.z=Math.PI/2; tail.position.set(-0.12,0.0,0); g.add(tail);
  const wingL=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),toon('#7b8296')); wingL.scale.set(1.4,0.5,0.4); wingL.position.set(-0.01,0.02,0.05); g.add(wingL); const wingR=wingL.clone(); wingR.position.z=-0.05; g.add(wingR);
  for(const s of [-0.025,0.025]){ const l=box(0.01,0.06,0.01,'#d0703a'); l.position.set(0.01,-0.08,s); g.add(l); } g.userData={head,wingL,wingR}; add(g); return g; }
// knife switch
function knifeSwitch(x,y,z){ const g=new THREE.Group(); const base=rbox(0.4,0.04,0.3,'#3a2a22',0.01); g.add(base); for(const s of [-0.07,0.07]){ const c=box(0.03,0.08,0.05,'#c88a3a'); c.position.set(0.15,0.06,s); g.add(c); const c2=c.clone(); c2.position.x=-0.15; g.add(c2); }
  const piv=new THREE.Group(); piv.position.set(-0.15,0.08,0); for(const s of [-0.07,0.07]){ const b=box(0.3,0.02,0.015,'#e0a050'); b.position.set(0.15,0,s); piv.add(b); } const h=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.2,8),toon('#2a1d17')); h.rotation.x=Math.PI/2; h.position.set(0.31,0,0); piv.add(h); g.add(piv);
  const post=box(0.1,y,0.1,'#4a3a30'); post.position.y=-y/2; g.add(post); g.position.set(x,y,z); add(g); g.userData.piv=piv; return g; }
function dynamo(x,z,s=1,ry=0){ const g=new THREE.Group(); const base=rbox(1.0*s,0.16*s,0.6*s,'#3a3230',0.02); base.position.y=0.08*s; g.add(base);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(0.32*s,0.32*s,0.6*s,20),toon('#a8322a')); body.rotation.x=Math.PI/2; body.position.y=0.5*s; g.add(body);
  for(const zz of [-0.32,0.32]){ const r=new THREE.Mesh(new THREE.TorusGeometry(0.3*s,0.05*s,8,20),toon('#c88a3a')); r.position.set(0,0.5*s,zz*s); g.add(r); }
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.22*s,0.22*s,0.06*s,16),toon('#2a2420')); wheel.rotation.x=Math.PI/2; wheel.position.set(0.0,0.5*s,0.4*s); g.add(wheel);
  for(let i=0;i<4;i++){ const sp=box(0.4*s,0.03*s,0.02*s,'#c8b080'); sp.rotation.z=i*Math.PI/4; sp.position.set(0,0.5*s,0.44*s); g.add(sp); g.userData.sp=(g.userData.sp||[]).concat([sp]); }
  g.position.set(x,0,z); g.rotation.y=ry; return add(g); }
function boardC(x,y,z,w,h,o={}){ const c=document.createElement('canvas'); c.width=Math.round(640*w/h*0.5)*2; c.height=640*0.5*2|0; const W=c.width,H=c.height; const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  const g=new THREE.Group(); const fr=rbox(w+0.1,h+0.1,0.08,o.frame||'#3a2a1a',0.02); g.add(fr); const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,fog:false})); m.position.z=0.045; g.add(m); g.position.set(x,y,z); g.rotation.y=o.ry||0; add(g);
  let last=null; return (txt,col,roll=0,sz=0.5)=>{ const key=txt+col+roll.toFixed(2)+sz; if(key===last) return; last=key; const q=c.getContext('2d'); q.fillStyle=o.bg||'#1f2a24'; q.fillRect(0,0,W,H); q.strokeStyle='#c9a23a'; q.lineWidth=12; q.strokeRect(10,10,W-20,H-20);
    q.save(); q.beginPath(); q.rect(18,18,W-36,H-36); q.clip(); q.fillStyle=col; q.textAlign='center'; q.textBaseline='middle'; let s=H*sz; q.font=`800 ${s}px Inter`; while(q.measureText(txt).width>W*0.88&&s>20){ s-=6; q.font=`800 ${s}px Inter`; } q.fillText(txt,W/2,H*0.53+roll*H); q.restore(); t.needsUpdate=true; }; }

// ================= LOCATION 0: NEW YORK street, 1884 (x≈0) =================
S.ground('pave',200); S.path([-30,2.4],[30,2.4],4.0,'cobble',0.004); S.kerb([-30,0.45],[30,0.45]);
{ const W=12,H=6.4, zb=-2.9; const bm=toon('#ffffff',{map:tex.brick}); const wl=box(W,H,0.5,bm); wl.position.set(0,H/2,zb); add(wl);
  const pl=box(W+0.1,0.5,0.6,'#6a5a4c'); pl.position.set(0,0.25,zb+0.02); add(pl); for(const y of [3.1,H]){ const c=box(W+0.3,0.16,0.7,'#d9ccb4'); c.position.set(0,y,zb+0.05); add(c); }
  const win=(x,y)=>{ const gl=box(0.9,1.3,0.05,basic('#cfa86a')); gl.position.set(x,y,zb+0.26); add(gl,{cast:false}); winFrame(x,y,zb+0.26,0.9,1.3); const sl=box(1.05,0.07,0.22,'#d9ccb4'); sl.position.set(x,y-0.7,zb+0.33); add(sl); };
  for(const x of [-4.6,-2.6,2.9,4.8]) win(x,1.75); for(const x of [-4.6,-2.6,-0.6,1.4,3.4,5.0]) win(x,4.5);
  const df=rbox(1.6,2.6,0.2,'#3a2a22',0.03); df.position.set(0.9,1.3,zb+0.27); add(df); for(const s of [-1,1]){ const d=box(0.7,2.4,0.06,'#5a3a26'); d.position.set(0.9+s*0.36,1.2,zb+0.36); add(d); const k=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),toon('#d8b24a')); k.position.set(0.9+s*0.08,1.15,zb+0.41); add(k); }
  sign(0.9,3.55,zb+0.29,['ЕДІСОН','МАШИНИ'],3.0,0.78,{size:170});
  sign(-3.6,3.55,zb+0.29,['НЬЮ-ЙОРК','1884'],1.6,0.62,{bg:'#2f3a46',fg:'#f6e7c8',border:'#c9a23a',size:150});
  const st=box(2.2,0.12,0.6,'#8d7f70'); st.position.set(0.9,0.06,zb+0.55); add(st); }
S.building(-9.0,-4.0,{w:4.0,h:5.4,d:3.4,color:'#d9a98c',ry:0.4,door:true}); S.building(9.2,-4.0,{w:4.0,h:5.0,d:3.4,color:'#cfd3b0',ry:-0.4,door:true,awning:'#2f5a4a'});
S.skyline(12,-24); S.skyline(10,-36);
// telegraph poles with a tangle of wires (the DC era)
{ const tops=[pole(-5.2,-2.1,4.2),pole(4.6,-2.1,4.2),pole(14,-2.4,4.2)]; for(let i=0;i<tops.length-1;i++){ for(let k=0;k<6;k++){ const a=[tops[i][0]+(k%3-1)*0.38,tops[i][1]-(k>2?0.25:0),tops[i][2]]; const b=[tops[i+1][0]+((k+1)%3-1)*0.38,tops[i+1][1]-(k>2?0.25:0),tops[i+1][2]]; wire(a,b,0.01,'#2a2420',0.25+k*0.05); } }
  for(let k=0;k<5;k++) wire([tops[0][0]+(k%3-1)*0.38,tops[0][1],tops[0][2]],[-9+k*0.3,4.5,-5.5],0.01,'#2a2420',0.3); }
const streetLamps=[]; for(const x of [-2.6,3.4]){ S.lampPost(x,0.15,2.7); const L=new THREE.PointLight('#ffb86b',0,7,1.6); L.position.set(x,2.6,0.4); scene.add(L); streetLamps.push(L); }
S.crate(-6.0,0.0,1.3,0.4); S.crate(-5.6,-0.4,0.9,-0.2); { const br=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.3,0.7,14),toon('#7a5234')); put(br,6.2,0.35,-0.2); }
for(let i=0;i<30;i++){ const s=new THREE.Mesh(new THREE.DodecahedronGeometry(0.03+rnd()*0.03,0),toon('#8d857c')); s.position.set(-7+rnd()*16,0.02,-2.1+rnd()*4.3); add(s,{cast:false}); }
const suitcase=new THREE.Group(); { const b=rbox(0.36,0.26,0.12,'#7a4a2a',0.02); suitcase.add(b); const h=new THREE.Mesh(new THREE.TorusGeometry(0.05,0.012,6,12,Math.PI),toon('#3a2a1a')); h.position.y=0.13; suitcase.add(h); for(const s of [-1,1]){ const st=box(0.03,0.27,0.13,'#c9a23a'); st.position.x=s*0.1; suitcase.add(st); } add(suitcase); }

// ================= LOCATION 1: Edison's lab (x≈-100) =================
const LX=-100;
floor(LX,0.2,12,7,tex.boards); room(LX,{w:11,d:6.5,h:3.4,zb:-2.6,wall:tx.plasterW,skip:true});
wallWithHole(LX-5.5,LX+5.5,3.4,-2.6,[LX+2.9,LX+4.1,1.2,2.6],toon('#ffffff',{map:tx.plasterW}));
const labWinGlass=box(1.2,1.4,0.04,new THREE.MeshBasicMaterial({color:'#bfe0f5'})); labWinGlass.position.set(LX+3.5,1.9,-2.72); add(labWinGlass,{cast:false}); winFrame(LX+3.5,1.9,-2.62,1.2,1.4);
for(let x=-5;x<=5;x+=2.2){ const b=box(0.2,0.2,6.5,'#6b4a2c'); b.position.set(LX+x,3.24,0.65); add(b); }
const labBoard=boardC(LX-0.4,2.25,-2.46,1.7,0.85,{bg:'#22302a'});
const labClock=new THREE.Group(); { const face=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.05,28),toon('#f6f0dc')); face.rotation.x=Math.PI/2; labClock.add(face); const rim=new THREE.Mesh(new THREE.TorusGeometry(0.27,0.03,8,28),toon('#6b4a2c')); labClock.add(rim);
  for(let i=0;i<12;i++){ const t=box(0.018,0.05,0.02,INK); const a=i/12*Math.PI*2; t.position.set(Math.sin(a)*0.21,Math.cos(a)*0.21,0.03); t.rotation.z=-a; labClock.add(t); }
  const hH=new THREE.Group(), hM=new THREE.Group(); const hh=box(0.025,0.13,0.02,INK); hh.position.y=0.06; hH.add(hh); const mm=box(0.018,0.19,0.02,INK); mm.position.y=0.09; hM.add(mm); hH.position.z=0.04; hM.position.z=0.05; labClock.add(hH); labClock.add(hM); labClock.userData.h=[hH,hM];
  labClock.position.set(LX+1.6,2.6,-2.46); add(labClock); }
const dyn1=dynamo(LX+1.75,-1.95,1.0,-0.25), dyn2=dynamo(LX-2.4,-2.05,0.8,0.3);
table(LX-3.6,-2.05,1.3,0.6,0.85,'#6b4a2c'); for(let i=0;i<5;i++){ const j=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.18+rnd()*0.1,10),toon(['#bcd8c0','#d8d0a0','#c0c8e0'][i%3])); j.position.set(LX-4.1+i*0.25,0.97,-2.1); add(j); }
{ const sp=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.3,16),toon('#c88a3a')); sp.rotation.z=Math.PI/2; sp.position.set(LX-1.2,0.22,-2.2); add(sp); }
const labBulbs=[]; for(const x of [-1.4,0.6,2.6]){ const cord=box(0.012,0.7,0.012,'#2a2420'); cord.position.set(LX+x,2.95,-1.6); add(cord,{cast:false}); const b=new THREE.Mesh(new THREE.SphereGeometry(0.07,12,10),basic('#ffd08a',4)); b.position.set(LX+x,2.55,-1.6); add(b,{cast:false}); const L=new THREE.PointLight('#ffbb70',0,6,1.6); L.position.set(LX+x,2.45,-1.5); scene.add(L); labBulbs.push(L); }
S.crate(LX-4.6,0.6,1.1,0.3); S.pot(LX+4.6,-2.2,1.2,'#b5563a');

// ================= LOCATION 2: the war of currents — a field with two power lines (x≈-200) =================
const FX=-200;
{ const g=new THREE.Mesh(new THREE.PlaneGeometry(120,60),toon('#ffffff',{map:tex.grass})); g.rotation.x=-Math.PI/2; g.position.set(FX+20,0.004,-10); add(g,{cast:false});
  S.path([FX-30,0.8],[FX+60,0.8],1.6,'path',0.008);
  const hm=[toon('#88a85a'),toon('#7c9c56'),toon('#9bb46a')]; for(let i=0;i<12;i++){ const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),hm[i%3]); m.scale.set(10+i%4*3,2.4+(i%3),5); m.position.set(FX-30+i*9,-0.6,-30-(i%3)*6); add(m,{cast:false}); }
  for(let i=0;i<10;i++) S.lollipop(FX-24+i*7+rnd()*2,-12-rnd()*6,1+rnd()*0.6,['#5f9a3e','#4f8a35','#6aa544'][i%3]); }
// Edison's DC station (brick, chimney) and his short line of poles with bulbs that fade with distance
{ const g=new THREE.Group(); const b=box(2.4,2.2,2.0,toon('#ffffff',{map:tex.brick})); b.position.y=1.1; g.add(b); const r=box(2.6,0.2,2.2,'#5a4038'); r.position.y=2.3; g.add(r);
  const ch=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.24,2.2,12),toon('#8a5a44')); ch.position.set(0.7,3.3,-0.3); g.add(ch); const d=box(0.7,1.3,0.05,'#4a3020'); d.position.set(-0.4,0.65,1.02); g.add(d);
  g.position.set(FX-2.6,0,-3.6); g.rotation.y=0.35; add(g); sign(FX-2.35,2.0,-2.4,['ПОСТІЙНИЙ','ЕДІСОН'],1.3,0.5,{ry:0.35,size:150}); }
const DCP=[]; { let prev=[FX-1.6,2.3,-2.9]; for(let i=0;i<7;i++){ const x=FX-3.6-i*1.65; const t=pole(x,-2.5,2.6); wire(prev,t,0.012,'#2a2420',0.12); prev=t; bulb(x,2.28,-2.5+0.02,0.07,'dc',0,Math.exp(-i*0.62)); DCP.push(x); } }
{ const p=box(0.07,1.2,0.07,'#6b4a2c'); p.position.set(FX-10.2,0.6,-1.95); add(p); const s=sign(FX-10.2,1.25,-1.92,'1 км',0.7,0.34,{size:220}); }
// Tesla's AC station (white, coil tower) and a long line of steel pylons to the horizon
{ const g=new THREE.Group(); const b=box(2.4,2.0,2.0,'#eae4d6'); b.position.y=1.0; g.add(b); const r=box(2.6,0.18,2.2,'#3e3f9a'); r.position.y=2.1; g.add(r);
  const t=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.2,1.6,12),toon('#c88a3a')); t.position.set(0.5,2.9,0); g.add(t); const tor=new THREE.Mesh(new THREE.TorusGeometry(0.34,0.12,10,24),toon('#cfd4dc')); tor.rotation.x=Math.PI/2; tor.position.set(0.5,3.8,0); g.add(tor);
  for(let k=0;k<8;k++){ const c=new THREE.Mesh(new THREE.TorusGeometry(0.16,0.02,6,16),toon('#d89a3a')); c.rotation.x=Math.PI/2; c.position.set(0.5,2.3+k*0.17,0); g.add(c); }
  g.position.set(FX+2.7,0,-3.6); g.rotation.y=-0.35; add(g); sign(FX+2.45,1.85,-2.45,['ЗМІННИЙ','ТЕСЛА'],1.3,0.5,{ry:-0.35,size:150}); }
function pylon(x,z,h=3.8){ const g=new THREE.Group(); const m=toon('#6a7078'); for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const l=box(0.05,h,0.05,m); l.position.set(a*0.22,h/2,b*0.22); l.rotation.z=-a*0.06; l.rotation.x=b*0.06; g.add(l); }
  for(let y=0.6;y<h;y+=0.7){ const r=box(0.5-y*0.05,0.03,0.03,m); r.position.y=y; r.rotation.z=0.5; g.add(r); } const arm=box(1.3,0.06,0.06,m); arm.position.y=h-0.25; g.add(arm); g.position.set(x,0,z); add(g); return [x,h-0.3,z]; }
const ACP=[]; { let prev=[FX+3.4,3.6,-3.4]; for(let i=0;i<14;i++){ const x=FX+4.4+i*3.6, z=-3.0-i*0.9; const t=pylon(x,z); for(const s of [-0.55,0.55]) wire([prev[0]+s,prev[1],prev[2]],[t[0]+s,t[1],t[2]],0.012,'#3a3a44',0.25); prev=t; bulb(x-0.55,t[1]-0.12,z,0.07,'ac',0,1); bulb(x+0.55,t[1]-0.12,z,0.07,'ac',0,1); ACP.push([x,t[1],z]); } }
{ const p=box(0.07,1.3,0.07,'#6b4a2c'); p.position.set(FX+5.6,0.65,-1.9); add(p); sign(FX+5.6,1.35,-1.87,'300 км →',0.95,0.36,{size:200}); }
S.foregroundClumps&&0;

// ================= LOCATION 3: Edison's public demonstration hall (x≈-300) =================
const SX=-300;
floor(SX,0.4,12,8,tex.boards); room(SX,{w:11,d:7.5,h:4.2,zb:-3.5,wall:tx.wallpaper,ceil:'#5a3a2a'});
{ const st=box(3.4,0.45,2.6,toon('#ffffff',{map:tex.plank})); st.position.set(SX+2.2,0.225,-2.2); add(st); const fr=box(3.42,0.45,0.04,'#4a2c1a'); fr.position.set(SX+2.2,0.225,-0.89); add(fr);
  for(const s of [-1,1]){ const c=box(0.5,3.6,0.3,toon('#ffffff',{map:tx.curtain})); c.position.set(SX+2.2+s*1.85,1.8,-1.0); add(c); } const val=box(4.2,0.55,0.3,toon('#ffffff',{map:tx.curtain})); val.position.set(SX+2.2,3.75,-1.0); add(val);
  const bc=box(3.6,3.3,0.06,toon('#ffffff',{map:tx.curtain})); bc.position.set(SX+2.2,2.1,-3.38); add(bc); }
const poster=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.15),toon('#ffffff',{map:ctex(1024,700,(g,w,h)=>{ g.fillStyle='#f3e6c8'; g.fillRect(0,0,w,h); g.strokeStyle=INK; g.lineWidth=18; g.strokeRect(14,14,w-28,h-28);
  g.fillStyle='#b8322a'; g.textAlign='center'; g.font='800 112px Inter'; g.fillText('ЗМІННИЙ СТРУМ',w/2,150); g.font='800 150px Inter'; g.fillText('= СМЕРТЬ!',w/2,620);
  g.translate(w/2,380); g.fillStyle='#fff'; g.strokeStyle=INK; g.lineWidth=12; g.beginPath(); g.ellipse(0,-20,110,100,0,0,7); g.fill(); g.stroke(); g.fillStyle=INK; for(const s of [-1,1]){ g.beginPath(); g.ellipse(s*42,-20,30,34,0,0,7); g.fill(); }
  g.beginPath(); g.moveTo(0,20); g.lineTo(-14,50); g.lineTo(14,50); g.fill(); g.fillStyle='#fff'; g.fillRect(-60,70,120,50); g.strokeRect(-60,70,120,50); for(let i=-40;i<=40;i+=20){ g.beginPath(); g.moveTo(i,70); g.lineTo(i,120); g.stroke(); } })}));
poster.position.set(SX+2.2,2.55,-3.33); add(poster,{cast:false});
const machine=new THREE.Group(); { const c=rbox(0.7,0.8,0.5,'#3e3f4a',0.03); c.position.y=0.4; machine.add(c); for(const s of [-0.2,0.2]){ const r=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.6,8),toon('#c88a3a')); r.position.set(s,1.1,0); machine.add(r); const k=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),toon('#d8dde4')); k.position.set(s,1.42,0); machine.add(k); }
  const lab=plane(textTex('ЗМІННИЙ',{w:768,h:220,bg:'#f3e6c8',size:150}),0.55,0.16); lab.position.set(0,0.55,0.26); machine.add(lab); const dial=new THREE.Mesh(new THREE.CircleGeometry(0.08,20),toon('#f6f0dc')); dial.position.set(0,0.28,0.26); machine.add(dial);
  machine.position.set(SX+3.05,0.45,-2.4); machine.rotation.y=-0.3; add(machine); }
const hallLamps=[]; for(const x of [-4,0.0]){ const L=new THREE.PointLight('#ffb86b',0,7,1.6); L.position.set(SX+x,2.8,-2.8); scene.add(L); hallLamps.push(L); const b=new THREE.Mesh(new THREE.SphereGeometry(0.09,10,8),basic('#ffcc88',4)); b.position.set(SX+x,2.8,-3.3); add(b,{cast:false}); }
const stageLight=new THREE.PointLight('#fff0d0',0,8,1.4); stageLight.position.set(SX+1.4,3.2,-0.2); scene.add(stageLight);
const flashL=new THREE.PointLight('#cfe8ff',0,10,1.2); flashL.position.set(SX+3.05,1.9,-2.0); scene.add(flashL);

// ================= LOCATION 4: Chicago World's Fair at night (x≈-400) =================
const CHX=-400;
floor(CHX,-4,40,30,tex.pave);
{ const wtr=new THREE.Mesh(new THREE.PlaneGeometry(10,5),toon('#2a3a5a')); wtr.rotation.x=-Math.PI/2; wtr.position.set(CHX,0.01,-6.6); add(wtr,{cast:false});
  const W=16, z=-11; const body=box(W,3.6,3,'#efe9dc'); body.position.set(CHX,1.8,z); add(body); const cor=box(W+0.4,0.3,3.3,'#e2d9c6'); cor.position.set(CHX,3.75,z); add(cor);
  const ped=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.8,1.2,24),toon('#efe9dc')); ped.position.set(CHX,4.5,z); add(ped); const dome=new THREE.Mesh(new THREE.SphereGeometry(1.7,24,12,0,Math.PI*2,0,Math.PI/2),toon('#d9c89a')); dome.position.set(CHX,5.1,z); add(dome);
  for(let i=-7;i<=7;i++){ const c=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.15,3.2,10),toon('#f6f2e8')); c.position.set(CHX+i*1.05,1.6,z+1.62); add(c); }
  for(const s of [-1,1]){ const t=box(1.6,5.2,1.6,'#efe9dc'); t.position.set(CHX+s*8.6,2.6,z+0.3); add(t); const tr=new THREE.Mesh(new THREE.ConeGeometry(1.2,1.4,4),toon('#c9b88a')); tr.rotation.y=Math.PI/4; tr.position.set(CHX+s*8.6,5.9,z+0.3); add(tr); }
  for(let i=0;i<=40;i++){ const x=CHX-8+i*0.4; bulb(x,3.95,z+1.7,0.06,'fair'); bulb(x,0.15,z+1.7,0.05,'fair'); }
  for(let i=-7;i<=7;i++) for(let k=0;k<5;k++) bulb(CHX+i*1.05,0.5+k*0.65,z+1.82,0.045,'fair');
  for(let i=0;i<28;i++){ const a=i/28*Math.PI*2; bulb(CHX+Math.cos(a)*1.75,5.1,z+Math.sin(a)*1.75,0.06,'fair'); } for(let i=0;i<10;i++){ const a=i/10*Math.PI; bulb(CHX+Math.cos(a)*1.0,5.1+Math.sin(a)*1.2,z+1.5,0.05,'fair'); }
  for(const s of [-1,1]) for(let k=0;k<9;k++) bulb(CHX+s*8.6+(k%2-0.5)*0.9,0.4+k*0.62,z+1.12,0.05,'fair');
  // boulevard of lamp strings
  for(const s of [-1,1]){ let prev=null; for(let k=0;k<6;k++){ const x=CHX+s*3.2, zz=-0.6-k*1.8; const p=box(0.07,2.8,0.07,'#3a3a44'); p.position.set(x,1.4,zz); add(p); const top=[x,2.75,zz]; bulb(x,2.85,zz,0.08,'fair');
    if(prev){ for(let j=1;j<6;j++){ const t=j/6; bulb(lerp(prev[0],x,t),lerp(prev[1],top[1],t)-0.35*4*t*(1-t),lerp(prev[2],zz,t),0.045,'fair'); } wire(prev,top,0.008,'#2a2a30',0.35); } prev=top; } }
  for(let k=0;k<4;k++){ const zz=-2.4-k*1.8; for(let j=1;j<12;j++){ const t=j/12; bulb(CHX-3.2+6.4*t,2.75-0.5*4*t*(1-t),zz,0.04,'fair'); } wire([CHX-3.2,2.75,zz],[CHX+3.2,2.75,zz],0.006,'#2a2a30',0.5); } }
const fairBoard=boardC(CHX,3.0,-9.35,2.6,0.75,{bg:'#1a1f30'});
const knife=knifeSwitch(CHX+0.95,0.95,-1.55);
const fairLights=[0,1,2].map((_,i)=>{ const L=new THREE.PointLight('#ffd08a',0,14,1.3); L.position.set(CHX+[-3,3,0][i],[2.6,2.6,4][i],[-2.5,-2.5,-8.6][i]); scene.add(L); return L; });

// ================= LOCATION 5: Niagara Falls power station (x≈-500) =================
const NX=-500;
{ const g=new THREE.Mesh(new THREE.PlaneGeometry(60,14),toon('#ffffff',{map:tex.grass})); g.rotation.x=-Math.PI/2; g.position.set(NX+10,0.004,2); add(g,{cast:false});
  const rv=new THREE.Mesh(new THREE.PlaneGeometry(40,8),toon('#ffffff',{map:tx.river})); rv.rotation.x=-Math.PI/2; rv.position.set(NX,0.006,-8.5); add(rv,{cast:false}); rv.userData.rv=1;
  const rm=toon('#ffffff',{map:tx.rock}); for(const [x,w,h,z] of [[-11,6,6.5,-14],[-4,8,5.2,-14.6],[5,7,5.8,-14.2],[-1.5,4,1.0,-5.2]]){ const m=box(w,h,3,rm); m.position.set(NX+x,h/2,z); add(m); }
  const bank=box(40,0.6,1.2,rm); bank.position.set(NX,0.3,-4.6); add(bank);
  S.fenceRun([NX-6,-3.8],[NX+6,-3.8],10,{h:0.8});
  for(let i=0;i<8;i++) S.lollipop(NX-16+i*4.5,-15.8-rnd()*2,1.1+rnd()*0.5,['#5f9a3e','#4f8a35','#6aa544'][i%3]); }
const fallsMat=toon('#ffffff',{map:tx.water}); tx.water.wrapS=tx.water.wrapT=THREE.RepeatWrapping; const falls=new THREE.Mesh(new THREE.PlaneGeometry(8,5.2),fallsMat); falls.position.set(NX-3.8,2.6,-12.9); add(falls,{cast:false});
const mist=[0,1,2,3,4,5].map(i=>{ const m=sprite(mistTex,2.4,0); m.material.opacity=0.55; m.position.set(NX-7+i*1.5,0.6,-11.6); return m; });
{ const g=new THREE.Group(); const b=box(3.4,2.4,2.2,toon('#ffffff',{map:tex.brick})); b.position.y=1.2; g.add(b); const r=box(3.6,0.25,2.4,'#5a4038'); r.position.y=2.5; g.add(r);
  for(const x of [-1.1,0,1.1]){ const w=box(0.5,0.9,0.05,basic('#ffd08a',1.2)); w.position.set(x,1.4,1.12); g.add(w); }
  g.position.set(NX+4.2,0,-6.6); g.rotation.y=-0.35; add(g); sign(NX+3.95,2.05,-5.4,['НІАГАРА','ГЕС'],1.4,0.5,{ry:-0.35,size:150}); }
{ let prev=[NX+5.5,2.4,-6.0]; for(let i=0;i<7;i++){ const t=pylon(NX+8+i*4.2,-7-i*2.2,3.6); wire(prev,t,0.012,'#3a3a44',0.3); prev=t; } }
const fallsCity=city(NX+14,NX+32,-15,-24,16,{h0:2,h1:6});

// ================= LOCATION 6: a modern room with a wall socket (x≈-600) =================
const RX=-600;
floor(RX,0.2,10,6,tx.lightwood); room(RX,{w:9,d:6,h:3.0,zb:-2.5,wall:tx.mint,ceil:'#f4f1ea',skip:true});
wallWithHole(RX-4.5,RX+4.5,3.0,-2.5,[RX-1.8,RX-0.4,1.0,2.4],toon('#ffffff',{map:tx.mint})); { const gl=box(1.4,1.4,0.04,basic('#bfe6ff')); gl.position.set(RX-1.1,1.7,-2.62); add(gl,{cast:false}); winFrame(RX-1.1,1.7,-2.52,1.4,1.4); }
city(RX-8,RX+6,-8,-16,10,{h0:3,h1:8,col:'#c8ccd8'});
const sock=new THREE.Group(); { const p=rbox(0.16,0.16,0.03,'#fbfaf6',0.02); sock.add(p); for(const s of [-0.035,0.035]){ const h=new THREE.Mesh(new THREE.CylinderGeometry(0.011,0.011,0.02,8),toon('#2a2420')); h.rotation.x=Math.PI/2; h.position.set(s,0,0.015); sock.add(h); } sock.position.set(RX+0.7,0.34,-2.39); add(sock); }
const charger=rbox(0.07,0.09,0.05,'#f6f6f2',0.01); add(charger); charger.visible=false;
const cable=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,1,6),toon('#f2f2ee')); add(cable,{cast:false}); cable.visible=false;
{ const so=new THREE.Group(); const seat=rbox(1.8,0.4,0.8,'#d0643a',0.06); seat.position.y=0.3; so.add(seat); const bk=rbox(1.8,0.6,0.22,'#c0582f',0.06); bk.position.set(0,0.7,-0.32); so.add(bk); for(const s of [-1,1]){ const a=rbox(0.2,0.5,0.8,'#c0582f',0.05); a.position.set(s*0.95,0.45,0); so.add(a); } so.position.set(RX-2.6,0,-1.95); add(so); }
{ const p=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,1.6,8),toon('#2a2a2a')); p.position.set(RX+2.4,0.8,-2.2); add(p); const sh=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.28,16,1,true),toon('#f2e6c8',{side:THREE.DoubleSide})); sh.position.set(RX+2.4,1.7,-2.2); add(sh); }
S.pot(RX+1.6,-2.1,1.3,'#3e67b0'); { const pic=plane(textTex('⚡',{w:256,h:256,bg:'#ffd25e',size:180}),0.45,0.45); pic.position.set(RX+1.4,1.9,-2.38); add(pic,{cast:false}); }
const phone=new THREE.Group(); { const b=rbox(0.075,0.14,0.012,'#1f2228',0.008); phone.add(b); } const phoneC=document.createElement('canvas'); phoneC.width=128; phoneC.height=240; const phoneT=new THREE.CanvasTexture(phoneC); phoneT.colorSpace=THREE.SRGBColorSpace;
{ const scr=new THREE.Mesh(new THREE.PlaneGeometry(0.064,0.122),new THREE.MeshBasicMaterial({map:phoneT,fog:false})); scr.position.z=0.007; phone.add(scr); add(phone); }
let phoneLast=null; function drawPhone(k){ const key=k.toFixed(2); if(key===phoneLast) return; phoneLast=key; const g=phoneC.getContext('2d'); g.fillStyle=k<0?'#0c0d10':'#14202c'; g.fillRect(0,0,128,240); if(k>=0){ const col=k<0.3?'#e0604a':'#7adf6a';
  g.strokeStyle='#fff'; g.lineWidth=6; g.strokeRect(34,70,60,110); g.fillRect(52,60,24,10); g.fillStyle=col; const hh=104*Math.max(0.08,k); g.fillRect(38,176-hh,52,hh); g.fillStyle='#fff'; g.font='800 46px Inter'; g.textAlign='center'; g.fillText('⚡',64,140); } phoneT.needsUpdate=true; }

// ================= LOCATION 7: Westinghouse's office (x≈-700) =================
const OX=-700;
floor(OX,0.2,10,6.5,tex.boards); room(OX,{w:9,d:6,h:3.3,zb:-2.6,wall:tx.wallpaper});
{ const wn=box(9,1.0,0.06,toon('#ffffff',{map:tx.panel})); wn.position.set(OX,0.5,-2.48); add(wn); const gl=box(1.1,1.4,0.04,basic('#d8ecf8')); gl.position.set(OX+2.6,1.95,-2.47); add(gl,{cast:false}); winFrame(OX+2.6,1.95,-2.45,1.1,1.4); }
{ const d=rbox(1.6,0.08,0.8,'#6b4326',0.02); d.position.set(OX+1.05,0.78,-1.85); add(d); const fp=box(1.55,0.7,0.06,'#5a3620'); fp.position.set(OX+1.05,0.4,-1.47); add(fp); for(const s of [-1,1]){ const p=box(0.5,0.74,0.75,'#5a3620'); p.position.set(OX+1.05+s*0.52,0.37,-1.87); add(p); }
  for(let i=0;i<4;i++){ const pp=box(0.3,0.012+i*0.01,0.22,'#f3ead2'); pp.position.set(OX+0.7+i*0.06,0.83+i*0.012,-1.9+i*0.02); pp.rotation.y=i*0.2; add(pp); } const ink=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.05,0.07,10),toon('#2a2a44')); ink.position.set(OX+1.6,0.86,-1.95); add(ink); }
{ const sf=rbox(0.7,0.9,0.6,'#3e4a44',0.03); sf.position.set(OX-3.4,0.45,-2.1); add(sf); const dl=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.04,16),toon('#c9a23a')); dl.rotation.x=Math.PI/2; dl.position.set(OX-3.4,0.55,-1.79); add(dl); }
{ const bc=box(1.4,2.2,0.4,'#5a3620'); bc.position.set(OX-2.2,1.1,-2.35); add(bc); for(let y=0;y<4;y++) for(let i=0;i<8;i++){ const b=box(0.12,0.3,0.25,['#8a2a3c','#2a4a6a','#c9a23a','#3a6a4a'][(i+y)%4]); b.position.set(OX-2.75+i*0.155,0.35+y*0.5,-2.2); add(b); } }
const chart=boardC(OX-0.2,2.25,-2.46,1.3,0.8,{bg:'#f3ead2'});
const contractL=plane(ctex(256,512,(g,w,h)=>{ g.fillStyle='#f6eed8'; g.fillRect(0,0,w,h); g.fillStyle=INK; g.font='800 46px Inter'; g.fillText('КОНТР',36,80); g.fillStyle='rgba(40,30,20,0.5)'; for(let y=130;y<420;y+=34) g.fillRect(30,y,w-40,8); g.fillStyle='#2f7a3a'; g.font='800 96px Inter'; g.fillText('$$',60,480); }),0.16,0.32);
const contractR=plane(ctex(256,512,(g,w,h)=>{ g.fillStyle='#f6eed8'; g.fillRect(0,0,w,h); g.fillStyle=INK; g.font='800 46px Inter'; g.fillText('АКТ',6,80); g.fillStyle='rgba(40,30,20,0.5)'; for(let y=130;y<420;y+=34) g.fillRect(10,y,w-40,8); g.fillStyle='#2f7a3a'; g.font='800 96px Inter'; g.fillText('$$',10,480); g.strokeStyle='#2a2a6a'; g.lineWidth=5; g.beginPath(); g.moveTo(60,450); g.bezierCurveTo(120,400,160,500,220,440); g.stroke(); }),0.16,0.32);
contractL.material.side=contractR.material.side=THREE.DoubleSide; add(contractL,{cast:false}); add(contractR,{cast:false});

// ================= LOCATION 8: hotel room, 1943, night (x≈-800) =================
const HX=-800;
floor(HX,0.2,8,6,tex.boards); room(HX,{w:7,d:6,h:3.1,zb:-2.6,wall:tx.wallpaper,ceil:'#cbbfa8',skip:true});
wallWithHole(HX-3.5,HX+3.5,3.1,-2.6,[HX+0.4,HX+2.0,0.85,2.55],toon('#ffffff',{map:tx.wallpaper})); winFrame(HX+1.2,1.7,-2.5,1.6,1.7);
const hsill=box(1.8,0.07,0.5,'#8d7f70'); hsill.position.set(HX+1.2,0.84,-2.45); add(hsill);
{ const fr=box(0.9,0.06,1.9,'#3d4650'); fr.position.set(HX-2.0,0.42,-1.6); add(fr); const mt=rbox(0.86,0.14,1.86,'#e9e2d2',0.05); mt.position.set(HX-2.0,0.52,-1.6); add(mt); const bl=rbox(0.9,0.08,1.2,'#7a5a6a',0.03); bl.position.set(HX-2.0,0.6,-1.3); add(bl);
  for(const zz of [-2.5,-0.7]) for(const xx of [-0.43,0.43]){ const l=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.9,8),toon('#3d4650')); l.position.set(HX-2.0+xx,0.45,zz); add(l); } }
table(HX-0.7,-2.2,0.6,0.45,0.7,'#5a3620'); const hlampL=new THREE.PointLight('#ffb060',0,5,1.5); hlampL.position.set(HX-0.7,1.2,-2.0); scene.add(hlampL);
{ const b=new THREE.Mesh(new THREE.SphereGeometry(0.08,10,8),basic('#ffc070',3)); b.position.set(HX-0.7,1.02,-2.25); add(b,{cast:false}); const sh=new THREE.Mesh(new THREE.ConeGeometry(0.16,0.2,14,1,true),toon('#e8c890',{side:THREE.DoubleSide})); sh.position.set(HX-0.7,1.08,-2.25); add(sh); const bs=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.06,0.25,8),toon('#3a2a22')); bs.position.set(HX-0.7,0.85,-2.25); add(bs); }
{ const bag=new THREE.Mesh(new THREE.SphereGeometry(0.09,10,8),toon('#c9a870')); bag.scale.set(1,0.8,0.8); bag.position.set(HX-0.55,0.79,-2.12); add(bag); }
const hChair=chair(HX+0.55,-2.0,0,'#5a3620');
const hotelCity=city(HX-4,HX+16,-7,-26,22,{h0:3,h1:9});
const moon=sprite(moonTex,5); moon.position.set(HX+8,12,-34);
const PIG=[pigeon(),pigeon(),pigeon()];

// bulbs: one instanced mesh, colour per frame (dark -> lit)
const bulbMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial({color:'#ffffff',fog:false}),BULBS.length);
{ const m4=new THREE.Matrix4(); BULBS.forEach((b,i)=>{ m4.makeScale(b.r,b.r,b.r); m4.setPosition(...b.p); bulbMesh.setMatrixAt(i,m4); bulbMesh.setColorAt(i,new THREE.Color('#333')); }); }
bulbMesh.frustumCulled=false; add(bulbMesh,{cast:false}); const KNIFE=[CHX+0.95,1.0,-1.55]; BULBS.forEach(b=>{ if(b.grp==='fair') b.t=Math.hypot(b.p[0]-KNIFE[0],b.p[2]-KNIFE[2])*2.4+(b.p[1]>3.5?6:0); });
const BC_ON=new THREE.Color('#ffe2a0').multiplyScalar(3.2), BC_OFF=new THREE.Color('#5a5650'), _bc=new THREE.Color();

// ============ actors ============
const getJ=async p=>(await fetch('/'+p)).json();
const SPECS={T:'specs/tesla.json',TO:'specs/tesla_old.json',E:'specs/edison.json',W:'specs/westing.json',H:'specs/hero.json',
  Fr:'specs/friend.json',M:'specs/mother.json',G:'specs/granny.json',Gi:'specs/girl.json',Wf:'specs/wife.json',Te:'specs/teacher.json',K:'specs/kozak.json',Sa:'specs/saint.json'};
const ACT={};
for(const [k,p] of Object.entries(SPECS)){ const man=new InkMan(await getJ(p)); const card=makeCard(THREE,man,CARD_W,CARD_H);
  const t=card.userData.tex; card.material=new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:0.04,side:THREE.DoubleSide,fog:false,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:0.5,color:'#7a7a7a'});
  card.visible=false; scene.add(card); S.L0.push(card); ACT[k]={man,card,P:man.prop,M:man.spec.motion,A:man.prop.LUA+man.prop.LLA}; }
const faceLight=new THREE.PointLight('#ffc890',0,1.4,1.2); scene.add(faceLight);

// ---- acting: expression swaps under blinks, anticipation + rebound, breathing, life ----
const STR={scared:1,surprised:0.8,angry:0.8,happy:0.7,smug:0.55,sad:0.45,neutral:0.35};
function acting(ch,seed=0){ const per=86+(seed*29)%34;
  return { emo(f){ let i=0; for(let k=0;k<ch.length;k++) if(f>=ch[k][0]) i=k; let b=0;
      for(let k=1;k<ch.length;k++){ const d=f-ch[k][0]; if(d===-2||d===1) b=Math.max(b,0.5); if(d===-1||d===0) b=1; }
      const ph=((f+seed*17)%per+per)%per; if(ph<4) b=Math.max(b,[0.5,1,1,0.5][ph]); if(seed%3===0&&ph>=7&&ph<11) b=Math.max(b,[0.5,1,1,0.5][ph-7]);
      return {w:{[ch[i][1]]:1},blink:b}; },
    sq(f){ let s=1; for(let k=1;k<ch.length;k++){ const c=ch[k][0], st=STR[ch[k][1]]??0.35, d=f-c; if(d>=-6&&d<0) s-=0.03*st*sstep(-6,0,d); else if(d>=0&&d<=18) s+=0.05*st*Math.exp(-d/6)*Math.cos(d*0.3); } return s; } }; }
function live(P,p,f,ac,seed=0,breath=true){ const o={...p,hip:[...p.hip],handL:[...p.handL],handR:[...p.handR],footL:[...p.footL],footR:[...p.footR]};
  if(breath){ const b=0.0065*Math.sin(2*Math.PI*f/96+seed); o.hip[1]+=b; o.handL[1]+=b; o.handR[1]+=b; }
  o.tilt=(o.tilt??0)+0.025*Math.sin(f/37+seed*1.3); if(ac){ o.sq=(o.sq??1)*ac.sq(f); } return safe(P,o); }
const st=(k,F,x,o={})=>mk(ACT[k].P,F,{x,...o});
const sitP=(k,F,x,seat,o={})=>{ const P=ACT[k].P; return mk(P,F,{x,hipY:seat+0.05,lean:0.02,fl:[0.3,0,0],fr:[0.24,0,0],...o}); };
const WK=(k,F,f0,f1,x0,x1,T=20,o={})=>walker(ACT[k].P,ACT[k].M,f0,f1,F*x0,F*x1,T,{lean:0.08,...o});
const seq=(...parts)=>f=>{ for(let i=parts.length-1;i>=0;i--){ if(f>=parts[i][0]){ const [f0,F,fn,bl]=parts[i]; const prev=i>0?parts[i-1]:null; let p=fn(f);
      if(bl&&prev&&prev[1]===F&&f<f0+bl) p=blend(prev[2],fn,f0,f0+bl)(f); return {F,p}; } } const [,F,fn]=parts[0]; return {F,p:fn(f)}; };
const shake=(p,f,a=0.012,w=1.7)=>{ const o={...p,hip:[...p.hip]}; o.hip[1]+=a*Math.sin(f*w); o.hip[0]+=a*0.5*Math.sin(f*w*1.3); return o; };

const STAGE={};
// 1. HOOK — hotel, 1943: the city lights up behind the window; he lit the world and died poor
{ const k='TO', A=ACT.TO.A, x=HX+0.35;
  const look=st(k,1,x,{lean:-0.04,tilt:-0.12,hl:[0.06,-A*0.85],hr:[0.08,-A*0.85]}), reach=st(k,1,x,{lean:0.08,tilt:-0.2,hl:[0.08,-A*0.8],hr:[0.34,0.12]}),
    turn=st(k,-1,x,{lean:0.06,tilt:0.18,hl:[0.06,-A*0.85],hr:[0.06,-A*0.85]}), empty=st(k,-1,x,{lean:0.12,tilt:0.25,hl:[0.2,-A*0.5],hr:[0.24,-A*0.48],sq:0.97});
  const K1=keys([[0,look],[12,look],[26,reach,'io'],[50,reach],[60,look,'io']]), K2=keys([[62,turn],[78,empty,'io'],[110,empty]]);
  STAGE.hotel=[{k,F:1,z:-1.75,pose:seq([0,1,K1],[62,-1,K2]),ac:acting([[0,'neutral'],[14,'happy'],[40,'surprised'],[62,'sad']],1),shadow:true}]; }
// 2. NEW YORK 1884: walks in with a suitcase, reads the sign, four cents in his pocket
{ const k='T', A=ACT.T.A;
  const w=WK(k,1,113,252,-3.7,-0.05,22,{lean:0.1}); const stand=st(k,1,-0.05,{hl:[0.04,-A*0.9],hr:[0.06,-A*0.9]});
  const look=st(k,1,-0.05,{lean:-0.1,tilt:-0.3,hl:[0.04,-A*0.9],hr:[0.06,-A*0.9]}), pocket=st(k,1,-0.05,{lean:0.04,tilt:0.15,hl:[0.28,-0.04],hr:[0.08,-A*0.85]}), pocket2=st(k,1,-0.05,{lean:0.06,tilt:0.22,hl:[0.3,-0.02],hr:[-0.04,-A*0.75],sq:0.98});
  const K=keys([[252,stand],[262,look,'out'],[292,look],[304,pocket,'io'],[330,pocket2,'io'],[350,pocket2]]);
  STAGE.street=[{k,F:1,z:-1.6,pose:seq([0,1,w],[252,1,K,8]),ac:acting([[110,'neutral'],[262,'surprised'],[276,'happy'],[318,'smug'],[336,'sad']],2),prop:'suitcase'},
    {k:'Wf',F:-1,z:-2.35,pose:WK('Wf',-1,110,350,6.5,-5.5,22),ac:acting([[0,'neutral']],3),from:110},
    {k:'K',F:1,z:-2.5,pose:WK('K',1,110,350,-8.5,3.5,24),ac:acting([[0,'smug']],4),from:110}]; }
// 3. EDISON'S LAB: the promise, sleepless months, "American humour", he leaves
{ const T='T', E='E', AT=ACT.T.A, AE=ACT.E.A;
  const tIn=WK(T,1,350,392,LX-3.1,LX-0.25,20); const tSt=st(T,1,LX-0.25,{hl:[0.05,-AT*0.9],hr:[0.06,-AT*0.9]}), tJoy=st(T,1,LX-0.25,{sq:1.04,tilt:-0.1,hl:[0.2,AT*0.6],hr:[0.12,AT*0.7]}), tCr=st(T,1,LX-0.25,{sq:0.86,lean:0.2,hl:[0.0,-AT*0.6],hr:[-0.05,-AT*0.6]});
  const tK1=keys([[392,tSt],[470,tSt],[476,tCr,'io'],[484,tJoy,'out',{hop:0.08}],[496,tSt,'io'],[500,tSt]]);
  const tW1=WK(T,1,500,520,LX-0.25,LX+1.05,18);
  const wk=i=>st(T,1,LX+1.05,{lean:0.32,tilt:0.1,sq:0.95,hl:[0.32,i?-0.02:-0.14],hr:[0.3,i?-0.14:-0.02]}); const work=[]; for(let f=520;f<=578;f+=7) work.push([f,wk((f/7|0)%2),'io']); const tK2=keys(work);
  const tW2=WK(T,-1,578,600,LX+1.05,LX-0.2,18); const ask=st(T,1,LX-0.2,{lean:0.08,hl:[0.04,-AT*0.9],hr:[0.34,-0.04]}), ask2=st(T,1,LX-0.2,{lean:0.02,tilt:0.15,hl:[0.04,-AT*0.9],hr:[0.3,-0.1]});
  const mad=st(T,1,LX-0.2,{lean:0.14,tilt:0.1,sq:0.98,hl:[0.06,-AT*0.7],hr:[0.08,-AT*0.7]});
  const tK3=keys([[600,ask],[640,ask],[660,ask2,'io'],[690,mad,'io'],[730,mad]]); const tOut=WK(T,-1,730,760,LX-0.2,LX-3.2,18,{lean:0.15});
  STAGE.lab=[{k:T,F:1,z:-1.55,pose:seq([350,1,tIn],[392,1,tK1,6],[500,1,tW1],[520,1,tK2,6],[578,-1,tW2],[600,1,tK3],[730,-1,tOut]),ac:acting([[350,'neutral'],[446,'surprised'],[462,'happy'],[520,'angry'],[560,'sad'],[600,'happy'],[660,'surprised'],[690,'angry']],2),steam:[698,732],prop:'tesla_lab'},
    {k:E,F:-1,z:-1.75,until:524,pose:(()=>{ const a=st(E,-1,LX+0.75,{hl:[0.05,-AE*0.9],hr:[0.06,-AE*0.9]}), b=st(E,-1,LX+0.75,{lean:0.06,hl:[0.26,0.02],hr:[0.06,-AE*0.85]}), c=st(E,-1,LX+0.75,{lean:-0.04,hl:[0.05,-AE*0.85],hr:[-0.3,0.12]}),
        big=st(E,-1,LX+0.75,{lean:-0.1,tilt:-0.15,sq:1.03,hl:[0.22,AE*0.55],hr:[-0.18,AE*0.6]});
      const K=keys([[350,a],[366,b,'io'],[392,c,'io'],[412,b,'io'],[432,a,'io'],[442,big,'out'],[496,big],[502,a,'io']]); const out=WK(E,1,502,524,LX+0.75,LX+3.6,18);
      return seq([350,-1,K],[502,1,out]); })(),ac:acting([[350,'smug'],[386,'happy'],[442,'happy'],[500,'smug']],5)},
    {k:E,F:-1,z:-1.75,from:585,pose:(()=>{ const inn=WK(E,-1,585,612,LX+3.6,LX+0.75,18); const a=st(E,-1,LX+0.75,{hl:[0.05,-AE*0.9],hr:[0.06,-AE*0.9]});
      const lb=i=>st(E,-1,LX+0.75,{lean:-0.22-0.06*i,tilt:-0.3,sq:1.02+0.03*i,hl:[0.1,-0.2],hr:[0.12,-0.18]}); const lk=[[612,a],[624,lb(0),'out']]; for(let f=632;f<=726;f+=8) lk.push([f,lb((f/8|0)%2),'io']); lk.push([740,st(E,-1,LX+0.75,{lean:0.05,tilt:0.1,hl:[0.12,0.2],hr:[0.06,-AE*0.85]}),'io'],[760,a,'io']);
      const K=keys(lk); return seq([585,-1,inn],[612,-1,K,6]); })(),ac:acting([[585,'smug'],[622,'happy'],[736,'smug']],5),laugh:[624,730]}]; }
// 4. THE WAR OF CURRENTS: face-off, Edison's DC runs out of breath after a kilometre, Tesla's AC flies to the horizon
{ const AT=ACT.T.A, AE=ACT.E.A;
  const fight=(k,F,x,i)=>st(k,F,x,{lean:0.18,sq:0.95,hl:[0.22,0.06+0.03*i],hr:[0.12,0.12-0.03*i]}); const fk=(k,F,x)=>{ const L=[]; for(let f=760;f<=826;f+=6) L.push([f,fight(k,F,x,(f/6|0)%2),'io']); return keys(L); };
  const run=WK('E',-1,826,880,FX-0.55,FX-9.55,13,{lean:0.3}); const pant=i=>st('E',-1,FX-9.55,{lean:0.55,tilt:0.25,sq:0.92+0.02*i,hl:[0.24,-0.42],hr:[0.2,-0.44]});
  const pk=[[880,pant(0)]]; for(let f=890;f<=931;f+=7) pk.push([f,pant((f/7|0)%2),'io']);
  const proud=st('T',1,FX+3.9,{lean:-0.06,tilt:-0.1,hl:[0.06,-AT*0.88],hr:[0.08,-AT*0.85]}), point=st('T',1,FX+3.9,{lean:0.04,tilt:-0.15,hl:[0.04,-AT*0.85],hr:[0.4,0.24]});
  STAGE.war=[{k:'E',F:1,z:-1.5,pose:seq([760,1,fk('E',1,FX-0.55)],[826,-1,run],[880,-1,keys(pk),6]),ac:acting([[760,'angry'],[826,'smug'],[862,'surprised'],[880,'sad']],5),until:931,sweat:[884,931]},
    {k:'T',F:-1,z:-1.45,until:826,pose:fk('T',-1,FX+0.55),ac:acting([[760,'smug'],[800,'angry']],2)},
    {k:'T',F:1,z:-2.0,from:931,pose:keys([[931,proud],[952,point,'io'],[1049,point]]),ac:acting([[931,'neutral'],[952,'smug'],[990,'happy']],2)}]; }
// 5. THE SCARE SHOW: Edison on stage, a flash, the crowd jumps; "AC = DEATH!"
{ const AE=ACT.E.A, x=SX+2.3;
  const pres=st('E',-1,x,{lean:-0.04,hl:[0.06,-AE*0.88],hr:[-0.3,0.0]}), talk=st('E',-1,x,{lean:0.08,hl:[0.28,0.1],hr:[-0.24,-0.1]}), crouch=st('E',-1,x,{sq:0.88,lean:0.15,hl:[0.1,-AE*0.6],hr:[-0.36,-0.2]}),
    hit=st('E',-1,x,{sq:1.03,lean:-0.15,hl:[0.2,0.2],hr:[-0.36,-0.32]}), point=st('E',-1,x,{lean:-0.06,tilt:-0.2,hl:[0.28,0.05],hr:[-0.06,AE*0.95]}), point2=st('E',-1,x,{lean:0.06,tilt:-0.12,hl:[0.32,0.15],hr:[-0.04,AE*0.97]});
  const K=keys([[1049,pres],[1070,talk,'io'],[1090,pres,'io'],[1100,crouch,'io'],[1108,hit,'out',{hop:0.05}],[1130,talk,'io'],[1158,talk],[1168,point,'out'],[1185,point2,'io'],[1200,point,'io'],[1215,point2,'io'],[1231,point]]);
  const crowd=[['G',SX+0.0,-0.35],['M',SX+0.55,-0.62],['K',SX+1.1,-0.3],['Te',SX-0.5,-0.58],['Gi',SX+0.4,0.05]];
  STAGE.show=[{k:'E',F:-1,z:-2.0,lift:0.45,pose:K,ac:acting([[1049,'smug'],[1106,'surprised'],[1132,'smug'],[1166,'angry']],5)}];
  crowd.forEach(([k,x0,z],i)=>{ const A=ACT[k].A; const s=st(k,1,x0,{lean:0.04,tilt:-0.08,hl:[0.05,-A*0.88],hr:[0.06,-A*0.88]}), up=st(k,1,x0,{lean:-0.2,tilt:-0.15,sq:1.05,hl:[0.12,A*0.7],hr:[0.2,A*0.6]}), cr=st(k,1,x0,{sq:0.86,lean:0.12,hl:[0.1,-A*0.6],hr:[0.12,-A*0.6]}),
      fear=st(k,1,x0,{lean:-0.1,tilt:0.1,sq:0.96,hl:[0.14,0.12],hr:[0.1,0.16]});
    const K=keys([[1049,s],[1108+i,s],[1111+i,cr,'in'],[1118+i,up,'out',{hop:0.14}],[1132+i,fear,'io'],[1231,fear]]);
    STAGE.show.push({k,F:1,z,pose:f=>f>1140?shake(K(f),f+i*5,0.008,2.1):K(f),ac:acting([[1049,i%2?'neutral':'surprised'],[1112+i,'scared']],i+1)}); }); }
// 6. CHICAGO 1893: the switch, a hundred thousand lamps
{ const AT=ACT.T.A, x=CHX+0.5;
  const s=st('T',1,x,{lean:0.02,tilt:-0.1,hl:[0.04,-AT*0.88],hr:[0.3,-0.12]}), grip=st('T',1,x,{lean:0.08,tilt:0.05,hl:[0.04,-AT*0.85],hr:[0.4,0.1]}), up=st('T',1,x,{lean:-0.08,sq:0.96,hl:[0.04,-AT*0.85],hr:[0.36,0.26]}),
    pull=st('T',1,x,{lean:0.22,sq:1.02,hl:[0.04,-AT*0.8],hr:[0.42,-0.22]}), cheer=i=>st('T',1,x,{lean:-0.1,tilt:-0.2,sq:1.03,hl:[0.1+0.04*i,AT*0.9],hr:[0.2,AT*0.85]});
  const L=[[1231,s],[1270,s],[1284,grip,'io'],[1298,up,'io'],[1308,pull,'in'],[1322,pull]]; for(let f=1332;f<=1409;f+=10) L.push([f,cheer((f/10|0)%2),'io',f===1332?{hop:0.1}:undefined]);
  STAGE.fair=[{k:'T',F:1,z:-1.55,pose:keys(L),ac:acting([[1231,'neutral'],[1290,'smug'],[1312,'surprised'],[1326,'happy']],2)}];
  [['Wf',CHX-1.5,-1.9],['Fr',CHX-0.8,-2.4],['Sa',CHX-2.2,-2.6],['Gi',CHX-0.5,-1.3]].forEach(([k,x0,z],i)=>{ const A=ACT[k].A; const a=st(k,1,x0,{tilt:-0.15,hl:[0.05,-A*0.88],hr:[0.06,-A*0.88]}), c=j=>st(k,1,x0,{lean:-0.12,tilt:-0.2,sq:1.04,hl:[0.12,A*(0.8+0.1*j)],hr:[0.18,A*0.75]});
    const K=[[1231,a],[1318+i*3,a]]; for(let f=1326+i*3;f<=1409;f+=9) K.push([f,c((f/9|0)%2),'io']);
    STAGE.fair.push({k,F:1,z,pose:keys(K),ac:acting([[1231,'neutral'],[1314+i*2,'surprised'],[1330+i*3,'happy']],i+2)}); }); }
// 7. NIAGARA: the falls light a whole city
{ const AT=ACT.T.A, AW=ACT.W.A;
  const t1=st('T',1,NX+0.05,{tilt:-0.1,hl:[0.04,-AT*0.88],hr:[-0.24,0.2]}), t2=st('T',1,NX+0.05,{tilt:-0.15,hl:[0.04,-AT*0.88],hr:[0.38,0.12]});
  const w1=st('W',-1,NX+0.9,{tilt:-0.12,hl:[0.06,-AW*0.88],hr:[0.06,-AW*0.88]}), wc=i=>st('W',-1,NX+0.9,{lean:-0.06,tilt:-0.1,hl:[0.22,0.02+0.02*i],hr:[0.18,0.0]});
  const WKs=[[1409,w1],[1452,w1]]; for(let f=1458;f<=1502;f+=6) WKs.push([f,wc((f/6|0)%2),'io']);
  STAGE.falls=[{k:'T',F:1,z:-2.0,pose:keys([[1409,t1],[1446,t1],[1458,t2,'io'],[1502,t2]]),ac:acting([[1409,'happy'],[1456,'smug']],2)},{k:'W',F:-1,z:-1.95,pose:keys(WKs),ac:acting([[1409,'surprised'],[1456,'happy']],3)}]; }
// 8. TODAY: the hero charges a dead phone — AC is in your socket
{ const A=ACT.H.A, x=RX+0.25;
  const sad=st('H',1,x,{lean:0.06,tilt:0.2,hl:[0.2,0.0],hr:[0.06,-A*0.88]}), reach=st('H',1,x,{sq:0.8,lean:0.5,tilt:0.1,hl:[0.22,-0.1],hr:[0.4,-0.3]}), up=st('H',1,x,{lean:-0.04,tilt:-0.1,hl:[0.22,0.05],hr:[0.08,-A*0.85]}),
    wink=st('H',1,x,{lean:-0.02,tilt:-0.15,hl:[0.22,0.06],hr:[0.18,0.12]});
  STAGE.socket=[{k:'H',F:1,z:-1.7,pose:keys([[1502,sad],[1530,sad],[1546,reach,'io'],[1560,reach],[1574,up,'io'],[1594,wink,'out'],[1615,wink]]),ac:acting([[1502,'sad'],[1553,'surprised'],[1568,'happy'],[1594,'smug']],1),prop:'phone'}]; }
// 9. THE CONTRACT: Tesla tears up his royalties to save his friend's company
{ const AT=ACT.T.A, AW=ACT.W.A;
  const tin=WK('T',1,1615,1642,OX-2.7,OX-0.45,18); const hold=st('T',1,OX-0.45,{lean:0.02,hl:[0.22,-0.06],hr:[0.26,-0.05]}), tens=st('T',1,OX-0.45,{lean:0.06,sq:0.96,hl:[0.18,0.0],hr:[0.22,0.0]}),
    tear=st('T',1,OX-0.45,{lean:-0.04,sq:1.03,hl:[-0.06,0.12],hr:[0.4,0.12]}), toss=st('T',1,OX-0.45,{lean:-0.08,tilt:-0.15,hl:[0.04,AT*0.85],hr:[0.22,AT*0.9]}), calm=st('T',1,OX-0.45,{tilt:0.1,hl:[0.05,-AT*0.88],hr:[0.06,-AT*0.88]}),
    bow=st('T',1,OX-0.45,{lean:0.3,tilt:0.15,hl:[0.04,-AT*0.85],hr:[0.08,-AT*0.85]});
  const w0=st('W',-1,OX+1.15,{lean:0.15,tilt:0.25,hl:[-0.02,0.14],hr:[0.02,0.16]}), wS=st('W',-1,OX+1.15,{lean:-0.06,tilt:-0.1,hl:[0.12,0.0],hr:[0.08,-AW*0.8]}), wJ=i=>st('W',-1,OX+1.15,{lean:-0.12,tilt:-0.2,sq:1.04,hl:[0.12,AW*(0.8+0.1*i)],hr:[0.16,AW*0.85]});
  const WL=[[1615,w0],[1650,w0],[1660,wS,'io'],[1738,wS],[1756,wJ(0),'out',{hop:0.06}]]; for(let f=1766;f<=1802;f+=9) WL.push([f,wJ((f/9|0)%2),'io']);
  STAGE.office=[{k:'T',F:1,z:-1.45,pose:seq([1615,1,tin],[1642,1,keys([[1642,hold],[1646,tens,'io'],[1653,tear,'out'],[1662,toss,'io'],[1680,calm,'io'],[1760,calm],[1772,bow,'io'],[1802,bow]]),6]),ac:acting([[1615,'neutral'],[1646,'angry'],[1660,'smug'],[1760,'happy']],2),prop:'contract'},
    {k:'W',F:-1,z:-2.3,pose:keys(WL),ac:acting([[1615,'sad'],[1656,'surprised'],[1700,'sad'],[1744,'surprised'],[1756,'happy']],3)}]; }
// 10. END — alone in the hotel, feeding pigeons
{ const A=ACT.TO.A, x=HX+0.5;
  const s=sitP('TO',1,x,0.46,{lean:0.12,tilt:0.12,hl:[0.12,-0.36],hr:[0.3,-0.06]}), s2=sitP('TO',1,x,0.46,{lean:0.18,tilt:0.2,hl:[0.12,-0.36],hr:[0.34,-0.02]}), s3=sitP('TO',1,x,0.46,{lean:0.06,tilt:0.25,hl:[0.12,-0.36],hr:[0.3,0.02]});
  STAGE.end=[{k:'TO',F:1,z:-1.5,pose:keys([[1802,s],[1830,s2,'io'],[1856,s3,'io'],[1912,s3]]),ac:acting([[1802,'sad'],[1846,'neutral'],[1872,'happy']],1),shadow:true}]; }

// ============ camera: keys per take -> PCHIP -> gaussian smoothing -> roll ============
// [frame, tx,ty,tz, az,el,dist,fov, apt]   (eye level: el +2..+9; apt = DOF strength)
const CK={
  hotel:[[0,HX+0.85,1.35,-2.1,26,4,2.7,62,4],[30,HX+0.8,1.35,-2.05,20,4,2.4,62,4],[58,HX+0.6,1.3,-1.9,14,4,2.0,60,5],[80,HX+0.4,1.22,-1.8,10,4,1.6,58,6],[110,HX+0.35,1.2,-1.8,6,5,1.45,56,6]],
  street:[[110,-3.0,1.0,-1.6,22,5,2.6,62,5],[180,-1.7,1.0,-1.6,24,5,2.4,62,5],[245,-0.1,1.35,-1.8,18,3,3.4,66,4],[290,0.2,1.35,-1.8,12,3,3.2,66,4],[318,0.05,0.95,-1.6,18,5,1.75,58,6],[350,0.05,0.95,-1.6,22,5,1.5,56,6]],
  lab:[[350,LX-1.5,1.1,-1.6,20,5,3.4,64,4],[392,LX+0.25,1.15,-1.7,14,4,3.0,64,4],[440,LX+0.0,1.45,-1.9,10,3,3.3,66,4],[470,LX+0.25,1.2,-1.8,16,4,3.0,64,4],[504,LX+1.2,1.0,-1.8,22,5,2.6,62,5],
    [545,LX+1.35,1.0,-1.8,28,5,2.2,60,5],[578,LX+0.9,1.05,-1.8,20,5,2.8,62,5],[612,LX+0.3,1.1,-1.7,16,4,3.0,64,4],[640,LX+0.6,1.1,-1.75,20,4,2.3,62,5],[668,LX+0.0,1.45,-1.9,12,3,3.5,64,4],[708,LX-0.2,1.1,-1.65,16,4,2.2,60,5],[740,LX-0.8,1.1,-1.6,22,4,2.8,62,5],[760,LX-1.6,1.1,-1.6,24,4,3.0,62,5]],
  war:[[760,FX,1.15,-1.5,18,4,3.1,64,4],[800,FX,1.15,-1.5,24,4,2.6,62,5],[826,FX-1.0,1.1,-1.6,24,4,3.0,64,4],[858,FX-5.5,1.15,-1.9,18,4,3.6,64,4],[884,FX-9.0,1.15,-1.9,16,4,3.2,64,4],[926,FX-9.5,1.1,-1.95,10,4,2.7,62,5],
    [940,FX+3.7,1.3,-2.1,22,4,3.2,64,4],[985,FX+3.9,1.45,-2.3,30,4,3.5,66,4],[1049,FX+4.3,1.55,-2.5,36,4,3.8,66,4]],
  show:[[1049,SX+1.2,1.4,-1.0,10,5,4.4,66,3],[1098,SX+1.35,1.45,-1.1,8,5,4.1,66,3],[1120,SX+1.2,1.4,-1.0,12,5,4.3,66,3],[1158,SX+1.9,1.85,-1.9,14,4,3.4,64,4],[1200,SX+2.25,2.1,-2.5,10,3,3.0,62,5],[1231,SX+2.25,2.15,-2.6,8,3,2.8,62,5]],
  fair:[[1231,CHX+0.75,1.1,-1.6,14,5,2.5,60,5],[1296,CHX+0.8,1.05,-1.6,20,5,2.0,58,6],[1318,CHX+0.5,1.3,-2.2,16,4,3.8,64,4],[1352,CHX+0.0,2.3,-4.2,10,5,7.6,68,2],[1409,CHX-0.1,2.7,-5.0,6,5,8.6,68,2]],
  falls:[[1409,NX-1.2,2.3,-6.0,12,4,8.0,66,2],[1438,NX+0.45,1.2,-2.3,18,4,3.5,64,4],[1456,NX+1.0,1.3,-2.6,4,4,3.8,64,4],[1480,NX+9.0,1.8,-10.0,-28,4,8.0,66,2],[1502,NX+11.0,2.0,-12.0,-32,4,9.0,66,2]],
  socket:[[1502,RX+0.4,1.05,-1.9,18,5,2.2,60,5],[1536,RX+0.5,0.8,-2.0,20,6,2.0,60,5],[1553,RX+0.68,0.42,-2.25,14,6,0.95,54,7],[1572,RX+0.4,1.0,-1.9,18,5,1.9,58,6],[1615,RX+0.3,1.05,-1.8,22,5,1.6,58,6]],
  office:[[1615,OX-0.8,1.1,-1.7,18,5,3.4,64,4],[1646,OX+0.35,1.15,-1.8,14,4,3.4,64,4],[1662,OX-0.3,1.2,-1.6,18,4,2.3,60,5],[1700,OX-0.2,1.45,-1.7,14,4,2.9,62,5],[1746,OX+0.35,1.4,-1.9,12,4,3.4,64,4],[1780,OX+0.35,1.3,-1.9,16,4,3.3,64,4],[1802,OX+0.2,1.25,-1.8,18,4,2.8,62,5]],
  end:[[1802,HX+0.6,1.05,-1.8,22,4,2.3,60,5],[1846,HX+0.6,1.05,-1.8,16,4,2.3,58,6],[1878,HX+0.75,1.2,-2.0,12,4,2.3,62,5],[1912,HX+0.6,1.4,-2.2,6,5,3.4,64,4]],
};
function pchip(xs,ys){ const n=xs.length; if(n===1) return ()=>ys[0]; const h=[],d=[]; for(let i=0;i<n-1;i++){ h[i]=xs[i+1]-xs[i]; d[i]=(ys[i+1]-ys[i])/h[i]; }
  const m=new Array(n); m[0]=0; m[n-1]=0; for(let i=1;i<n-1;i++){ if(d[i-1]*d[i]<=0) m[i]=0; else { const w1=2*h[i]+h[i-1], w2=h[i]+2*h[i-1]; m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i]); } }
  return x=>{ if(x<=xs[0]) return ys[0]; if(x>=xs[n-1]) return ys[n-1]; let i=0; while(x>xs[i+1]) i++; const t=(x-xs[i])/h[i], t2=t*t, t3=t2*t;
    return (2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h[i]*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h[i]*m[i+1]; }; }
const CAM=new Array(TOTAL);
for(const t of TK){ const K=CK[t.id]; const xs=K.map(k=>k[0]); const comps=[]; for(let c=1;c<=8;c++) comps.push(pchip(xs,K.map(k=>k[c])));
  const raw=[]; for(let f=t.f0;f<t.f1;f++) raw.push(comps.map(fn=>fn(f)));
  const sig=3, R=8, wts=[]; for(let i=-R;i<=R;i++) wts.push(Math.exp(-i*i/(2*sig*sig)));
  for(let i=0;i<raw.length;i++){ const o=new Array(8).fill(0); let ws=0; for(let j=-R;j<=R;j++){ const q=clamp(i+j,0,raw.length-1); const w=wts[j+R]; ws+=w; for(let c=0;c<8;c++) o[c]+=raw[q][c]*w; } CAM[t.f0+i]=o.map(v=>v/ws); } }
// roll: tanh of azimuth/target turn rate (banking) + a slow constant sway; hand-held drift ~1 cm
const ROLL=new Array(TOTAL).fill(0);
for(const t of TK){ for(let f=t.f0;f<t.f1;f++){ const a=CAM[Math.max(t.f0,f-1)], b=CAM[Math.min(t.f1-1,f+1)]; const turn=(b[3]-a[3])/2+((b[0]-a[0])/2)*20/Math.max(1,a[5]);
  ROLL[f]=THREE.MathUtils.degToRad(2.2*Math.tanh(turn*0.9)+1.1*Math.sin(f*0.021+t.f0)); } }
const camKeys=[]; for(let f=0;f<TOTAL;f++){ const c=CAM[f]; camKeys.push([f,[c[0],c[1],c[2],c[3],c[4],c[5],c[6]],'lin']); } S.setCamera(camKeys);

// ============ post: depth of field in the ink pass ============
{ const m=S.POST.mat; m.uniforms.foc={value:3}; m.uniforms.apt={value:4};
  let fs=m.fragmentShader; fs=fs.replace('uniform vec3 ink;','uniform vec3 ink; uniform float foc,apt;');
  fs=fs.replace('float dc=lin(texture2D(tDepth,uv).r);','float dc=lin(texture2D(tDepth,uv).r); float cocv=clamp(abs(dc-foc)/max(dc,0.1)*apt,0.,7.);');
  fs=fs.replace('edge*=(1.-far*0.85);','edge*=(1.-far*0.85); edge*=1.-smoothstep(1.8,6.5,cocv)*0.8;');
  fs=fs.replace(' vec3 col=texture2D(tColor,vUv).rgb;',' vec3 col=texture2D(tColor,vUv).rgb; if(cocv>0.6){ vec3 acc=col; float wsum=1.; for(int i=0;i<16;i++){ float a=float(i)*2.39996; float rr=sqrt((float(i)+0.5)/16.)*cocv; vec2 o=vec2(cos(a),sin(a))*rr*px; float dd2=lin(texture2D(tDepth,vUv+o).r); float w=dd2>dc-0.4?1.:0.25; acc+=texture2D(tColor,vUv+o).rgb*w; wsum+=w; } col=acc/wsum; }');
  m.fragmentShader=fs; m.needsUpdate=true; }

// ============ light presets per take (light changes only on cuts) ============
const NIGHT={sun:'#9fb4ff',si:1.1,dir:[0.5,0.6,0.6],sky:'#7a8cc4',gr:'#1a2140',hi:2.0,fog:'#1d2644',fn:[10,42],card:[0.4,'#7a86a8'],bg:'#1b2340',skyV:false,sr:7};
const LP={
  hotel:NIGHT, end:NIGHT,
  street:{sun:'#ffd49a',si:3.2,dir:[-0.72,0.42,0.55],sky:'#a8c8ff',gr:'#7a5a3a',hi:1.6,fog:'#e9d6b8',fn:[16,70],card:[0.5,'#8a7e70'],skyV:true,sr:8},
  lab:{sun:'#ffe2b8',si:1.4,dir:[0.5,0.7,0.5],sky:'#ffe2b8',gr:'#4a3a2a',hi:1.6,fog:'#e9dcc4',fn:[10,34],card:[0.48,'#8a7a66'],skyV:false,sr:8},
  war:{sun:'#ffc27a',si:3.3,dir:[-0.75,0.38,0.55],sky:'#9cc0ff',gr:'#6a5a34',hi:1.5,fog:'#ead2ae',fn:[20,90],card:[0.5,'#8a7e70'],skyV:true,sr:9},
  show:{sun:'#ffd8a8',si:1.0,dir:[-0.3,0.8,0.5],sky:'#e8c8a0',gr:'#3a2418',hi:1.3,fog:'#5a3a2a',fn:[10,30],card:[0.5,'#8a7a66'],skyV:false,bg:'#3a2418',sr:8},
  fair:{sun:'#8fa4e8',si:0.9,dir:[0.4,0.6,0.6],sky:'#6a7cc0',gr:'#1a1a30',hi:1.6,fog:'#141a33',fn:[14,60],card:[0.42,'#7a7e98'],bg:'#121834',skyV:false,sr:9},
  falls:{sun:'#fff0d8',si:3.0,dir:[-0.6,0.5,0.6],sky:'#a8d0ff',gr:'#5a6a3a',hi:1.6,fog:'#dfe8f0',fn:[20,90],card:[0.5,'#8a8478'],skyV:true,sr:9},
  socket:{sun:'#fff4e0',si:2.2,dir:[-0.4,0.6,0.6],sky:'#f0f4ff',gr:'#7a6a5a',hi:1.8,fog:'#eef0ea',fn:[10,40],card:[0.52,'#8a8680'],skyV:false,bg:'#cfe6ff',sr:7},
  office:{sun:'#ffe2b8',si:1.4,dir:[0.6,0.7,0.5],sky:'#ffe2b8',gr:'#4a3a2a',hi:1.6,fog:'#e9dcc4',fn:[10,34],card:[0.48,'#8a7a66'],skyV:false,sr:8},
};
let curLP=null;
function applyLight(id){ if(curLP===id) return; curLP=id; const L=LP[id]; S.sun.color.set(L.sun); S.sun.intensity=L.si; S.sunDir.set(...L.dir).normalize();
  hemi.color.set(L.sky); hemi.groundColor.set(L.gr); hemi.intensity=L.hi; scene.fog.color.set(L.fog); scene.fog.near=L.fn[0]; scene.fog.far=L.fn[1];
  sky.visible=L.skyV; scene.background=L.bg?new THREE.Color(L.bg):null; for(const k in ACT){ ACT[k].card.material.emissiveIntensity=L.card[0]; ACT[k].card.material.color.set(L.card[1]); }
  const sc=S.sun.shadow.camera; sc.left=-L.sr; sc.right=L.sr; sc.top=L.sr; sc.bottom=-L.sr; sc.updateProjectionMatrix(); }

// ============ transitions ============
const doorTex=ctex(256,512,(g,w,h)=>{ g.fillStyle='#6b4326'; g.fillRect(0,0,w,h); for(let i=0;i<26;i++){ g.strokeStyle='rgba(40,22,10,'+(0.2+rnd()*0.3)+')'; g.lineWidth=1+rnd()*2; const x=rnd()*w; g.beginPath(); g.moveTo(x,0); g.bezierCurveTo(x+8,h*0.3,x-8,h*0.7,x,h); g.stroke(); }
  g.strokeStyle='#3a2210'; g.lineWidth=8; g.strokeRect(28,30,w-56,h*0.4); g.strokeRect(28,h*0.5,w-56,h*0.44); g.fillStyle='#d8b24a'; g.beginPath(); g.arc(w-40,h*0.48,10,0,7); g.fill(); });
const wipe=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:doorTex,fog:false,depthTest:false})); wipe.renderOrder=999; wipe.layers.set(1); camera.add(wipe); wipe.visible=false;
const veil=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,fog:false,depthTest:false})); veil.renderOrder=1000; veil.layers.set(1); camera.add(veil); veil.visible=false;
function screenSize(d){ const fh=2*d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)); return [fh*camera.aspect,fh]; }
function doorWipe(f){ wipe.visible=false; for(const c of WIPE_DOOR){ const d=f-c; if(d<-5||d>4) continue; const [fw,fh]=screenSize(0.3);
  wipe.scale.set(fw*1.15,fh*1.1,1); const u=d<0?1-sstep(-5,0,d+0.5):-sstep(0,4,d+0.5); wipe.position.set(u*fw*1.15,0,-0.3); wipe.visible=Math.abs(u)<0.999; } }
function veilAt(f){ veil.visible=false; let o=0,col='#ffffff';
  for(const c of FLASH){ const d=f-c; if(d>=-6&&d<0) o=sstep(-6,0,d); else if(d>=0&&d<12) o=1-sstep(0,12,d); }
  for(const c of DARK){ const d=f-c; if(d>=-8&&d<0){ o=sstep(-8,0,d); col='#05060c'; } else if(d>=0&&d<14){ o=1-sstep(0,14,d); col='#05060c'; } }
  if(o>0.003){ const [fw,fh]=screenSize(0.29); veil.scale.set(fw*1.2,fh*1.2,1); veil.position.set(0,0,-0.29); veil.material.color.set(col); veil.material.opacity=o; veil.visible=true; } }
function whipYaw(f){ for(const c of WHIP){ const d=f-c; if(d>=-3&&d<0) return [0.12,0.3,0.55][d+3]; if(d>=0&&d<3) return -[0.55,0.3,0.12][d]; } return 0; }

// ============ 2D icons (layer 1) ============
const haS=[0,1,2,3,4].map(()=>sprite(haTex,0.2)); const coins=[0,1,2,3].map(()=>sprite(coinTex,0.07)); const dollars=Array.from({length:14},()=>sprite(dollarTex,0.12));
const bolts=[0,1,2].map(()=>sprite(boltTex,0.4)); const vsS=sprite(zzTex,0.3); const travel=sprite(sparkTex,0.3); const sockSpark=sprite(sparkTex,0.1);
const sweats=[0,1].map(()=>sprite(sweatTex,0.07)); const steamS=sprite(steamTex,0.18); const smokes=[0,1,2].map(()=>sprite(steamTex,0.4)); const glows=Array.from({length:36},()=>sprite(glowTex,0.5));
const crumbs=Array.from({length:6},()=>sprite(crumbTex,0.025)); const scraps=Array.from({length:30},()=>({s:sprite(scrapTex,0.1),a:rnd()*Math.PI*2,b:rnd()*1.2-0.6,r:0.4+rnd()*0.9,sp:0.6+rnd()*0.8,d:rnd()*10|0,rot:rnd()*6}));
const fairGlowIdx=[]; { const ids=BULBS.map((b,i)=>b.grp==='fair'?i:-1).filter(i=>i>=0); for(let k=0;k<glows.length;k++) fairGlowIdx.push(ids[(k*37)%ids.length]); }

window.META={total:TOTAL,keys:[30,90,200,330,420,470,540,610,660,720,790,870,990,1080,1125,1200,1270,1330,1380,1440,1480,1530,1556,1600,1650,1700,1770,1840,1900],C:0,cuts:TK.map(t=>t.f0),shots:TK.map(t=>({id:t.id,f0:t.f0,f1:t.f1}))};
const HEROK={hotel:'TO',street:'T',lab:'T',war:'E',show:'E',fair:'T',falls:'T',socket:'H',office:'T',end:'TO'};
const fmt=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');

// ============ per frame ============
window.renderFrame=async function(f){
  const tk=takeAt(f); applyLight(tk.id); S.applyCamera(f); const cam=CAM[f];
  camera.position.x+=0.008*Math.sin(f*0.11)+0.005*Math.sin(f*0.37); camera.position.y+=0.006*Math.sin(f*0.13+1.3);
  camera.rotateZ(ROLL[f]); camera.rotateY(whipYaw(f)); camera.updateMatrixWorld();
  S.POST.mat.uniforms.foc.value=cam[5]; S.POST.mat.uniforms.apt.value=cam[7]; doorWipe(f); veilAt(f);
  const psi=S.yawCard(f), n=S.cardNormal(f); const id=tk.id; sky.position.copy(camera.position); hChair.position.set(id==='end'?HX+0.45:HX-0.5,0,id==='end'?-2.2:-2.25);
  // practicals
  for(const L of labBulbs) L.intensity=id==='lab'?(f>=504&&f<580?6:4.5):0; for(const L of hallLamps) L.intensity=id==='show'?4:0; stageLight.intensity=id==='show'?7:0;
  flashL.intensity=id==='show'&&f>=1108&&f<1150?30*Math.exp(-(f-1108)/9):0; hlampL.intensity=(id==='hotel'||id==='end')?3.2+0.2*Math.sin(f*0.7):0;
  const lit=sstep(1310,1345,f); for(const L of fairLights) L.intensity=id==='fair'?lit*8:0; moon.visible=id==='hotel'||id==='end';
  // city windows
  for(const c of hotelCity) c.mat.emissiveIntensity=id==='end'?1.1:id==='hotel'?1.1*sstep(10+(c.x-HX+4)*1.4+c.d*6,16+(c.x-HX+4)*1.4+c.d*6,f):0;
  for(const c of fallsCity) c.mat.emissiveIntensity=id==='falls'?1.2*sstep(1450+c.d*24,1458+c.d*24,f):0;
  tx.water.offset.y=f*0.035; tx.river.offset.x=-f*0.004; mist.forEach((m,i)=>{ m.visible=id==='falls'; const s=2.2+0.4*Math.sin(f*0.05+i); m.scale.set(s,s,1); m.position.y=0.6+0.15*Math.sin(f*0.04+i*2); });
  // lab clock + window day/night + dynamo
  { const fast=f>=504&&f<580; const a=fast?(f-504)*0.9:f*0.002; labClock.userData.h[1].rotation.z=-a*12-1; labClock.userData.h[0].rotation.z=-a-0.4;
    const night=fast?0.5-0.5*Math.cos((f-504)/76*Math.PI*2*3):0; labWinGlass.material.color.set('#bfe0f5').lerp(new THREE.Color('#1b2340'),night);
    for(const sp of dyn1.userData.sp) sp.rotation.z+=0; dyn1.userData.sp.forEach((sp,i)=>sp.rotation.z=i*Math.PI/4+(f>=520&&f<578?(f-520)*0.35:0)); }
  // boards
  if(f<442) labBoard(' ','#c9a23a'); else if(f<458) labBoard('$50 000','#ffd25e',-(1-sstep(442,458,f)),0.42); else if(f<657) labBoard('$50 000','#ffd25e',0,0.42);
  else if(f<690){ const t=(f-657)/33; if(t<0.5) labBoard('$50 000','#ffd25e',sstep(0,0.5,t),0.42); else labBoard('ХА-ХА!','#ff6a4a',-(1-sstep(0.5,1,t)),0.42); } else labBoard('ХА-ХА!','#ff6a4a',0,0.42);
  if(f<1366) fairBoard(' ','#ffd25e'); else if(f<1398) fairBoard(fmt(Math.round(100000*sstep(1366,1396,f)/10)*10),'#ffd25e',0,0.55); else fairBoard('100 000 ЛАМП','#ffd25e',0,0.42);
  if(f<1745) chart('↓ БАНКРУТ','#c0302a',0,0.32); else if(f<1762){ const t=(f-1745)/17; if(t<0.5) chart('↓ БАНКРУТ','#c0302a',sstep(0,0.5,t),0.32); else chart('↑ ВРЯТОВАНО','#2f7a3a',-(1-sstep(0.5,1,t)),0.32); } else chart('↑ ВРЯТОВАНО','#2f7a3a',0,0.32);
  // bulbs
  { const ac=id==='war'; for(let i=0;i<BULBS.length;i++){ const b=BULBS[i]; let k=0;
      if(b.grp==='dc') k=b.dc*(0.92+0.08*Math.sin(f*0.5+i)); else if(b.grp==='ac') k=0.95+0.05*Math.sin(f*0.3+i); else if(b.grp==='fair') k=sstep(1310+b.t,1314+b.t,f)*(0.92+0.08*Math.sin(f*0.4+i*1.7));
      _bc.copy(BC_OFF).lerp(BC_ON,k); bulbMesh.setColorAt(i,_bc); } bulbMesh.instanceColor.needsUpdate=true; }
  knife.userData.piv.rotation.z=1.2*(1-sstep(1300,1310,f));
  // reset
  for(const k in ACT) ACT[k].card.visible=false; [suitcase,phone,charger,cable,contractL,contractR].forEach(m=>m.visible=false); PIG.forEach(p=>p.visible=false);
  [...haS,...coins,...dollars,...bolts,vsS,travel,sockSpark,...sweats,steamS,...smokes,...glows,...crumbs].forEach(s=>s.visible=false); scraps.forEach(m=>m.s.visible=false); faceLight.intensity=0;
  if(id==='street'||id==='hotel'||id==='end') suitcase.visible=false;
  if(id==='socket'&&f>=1553){ charger.visible=true; charger.position.set(RX+0.7,0.34,-2.34); }
  // fair halos
  if(id==='fair') fairGlowIdx.forEach((bi,k)=>{ const b=BULBS[bi]; const v=sstep(1312+b.t,1318+b.t,f); if(v<=0) return; const g=glows[k]; g.visible=true; g.material.color.set('#ffd890'); const s=(0.5+0.25*Math.sin(f*0.2+k))*v; g.scale.set(s,s,1); g.position.set(b.p[0],b.p[1],b.p[2]+0.05); });
  // AC spark travelling along the line
  if(id==='war'&&f>=958&&f<1040){ const t=(f-958)/82*(ACP.length-1); const i0=Math.min(ACP.length-2,t|0), u=t-i0; const a=ACP[i0], b=ACP[i0+1]; travel.visible=true; travel.position.set(lerp(a[0],b[0],u)+0.55,lerp(a[1],b[1],u)+0.05,lerp(a[2],b[2],u)); const s=0.32+0.08*Math.sin(f); travel.scale.set(s*0.5,s,1); travel.material.rotation=0.4*Math.sin(f*0.8); }
  // show flash: bolts between the electrodes, a white glow, smoke
  if(id==='show'&&f>=1108&&f<1138){ const mp=new THREE.Vector3(); machine.localToWorld(mp.set(0,1.42,0)); bolts.forEach((b,i)=>{ b.visible=(f+i)%3!==0; b.position.set(mp.x+(i-1)*0.06,mp.y+0.05*i,mp.z+0.1); b.scale.set(0.55+0.2*i,0.16,1); b.material.rotation=(i-1)*0.5+0.2*Math.sin(f*2.3+i); });
    const g=glows[0]; g.visible=true; g.material.color.set('#e8f4ff'); const s=3.2*Math.exp(-(f-1108)/8)+0.4; g.scale.set(s,s,1); g.position.set(mp.x,mp.y,mp.z+0.2); }
  if(id==='show'&&f>=1128&&f<1180){ const mp=new THREE.Vector3(); machine.localToWorld(mp.set(0,1.2,0)); smokes.forEach((s,i)=>{ const t=(f-1128-i*6)/40; if(t<0||t>1) return; s.visible=true; s.position.set(mp.x+0.2*Math.sin(t*3+i),mp.y+t*1.2,mp.z); const k=0.25+0.5*t; s.scale.set(k,k,1); s.material.opacity=1-t; }); }
  // pigeons
  if(id==='hotel'||id==='end'){ const sill=0.875; const P0=[HX+0.85,sill+0.075,-2.42], P1=[HX+1.6,sill+0.075,-2.45];
    PIG.forEach((p,i)=>{ p.visible=true; p.rotation.set(0,0,0); p.userData.wingL.rotation.x=0; p.userData.wingR.rotation.x=0; p.userData.head.position.y=0.06; });
    const peck=(p,ph)=>{ const c=((f+ph)%40); const d=c<6?Math.sin(c/6*Math.PI):0; p.userData.head.position.y=0.06-0.05*d; p.rotation.z=-0.35*d; };
    PIG[0].position.set(...P0); PIG[0].rotation.y=Math.PI*0.85; peck(PIG[0],0);
    if(id==='hotel'){ PIG[1].position.set(...P1); PIG[1].rotation.y=Math.PI*1.1; peck(PIG[1],17); PIG[2].position.set(HX+1.15,0.075,-1.25); PIG[2].rotation.y=Math.PI*0.7; peck(PIG[2],29); } }
  let di=0; const hero={}; let heroK=HEROK[id]; if(id==='war'&&f>=931) heroK='T';
  for(const a of (STAGE[id]||[])){ if(a.from!=null&&f<a.from) continue; if(a.until!=null&&f>=a.until) continue; const A=ACT[a.k]; let r=a.pose(f); let F=a.F, p=r; if(r&&r.p){ F=r.F; p=r.p; }
    if(a.laugh&&f>=a.laugh[0]&&f<a.laugh[1]) p=shake(p,f,0.014,2.3);
    p=live(A.P,p,f,a.ac,a.k.length+(a.z*10|0)); const R=rig(p,A.P); const e=a.ac.emo(f); const fx=emptyFx();
    const stt={F,cx:R.hip[0],z:a.z}; const lift=a.lift||0;
    A.man.draw(f,R,null,null,e.w,e.blink,fx,R.hip[0]);
    S.placeCard(A.card,stt,f); A.card.position.y+=lift; A.card.visible=true;
    if(a.shadow!==false&&!lift){ S.footShadows(di,stt,p,f); di+=2; }
    const W=q=>{ const v=S.cardW(stt,f,q); v[1]+=lift; return v; }; const off=(v,k=0.12)=>[v[0]+n[0]*k,v[1],v[2]+n[2]*k];
    if(a.k===heroK){ hero.head=W(R.head); hero.handR=off(W(R.handR),0.1); }
    if(a.prop==='suitcase'){ suitcase.visible=true; if(f<296){ const h=off(W(R.handR),0.1); suitcase.position.set(h[0],h[1]-0.17,h[2]); suitcase.rotation.set(0,psi,0); } else { const g=off(W([R.hip[0]+0.3*F,0.13]),0.06); suitcase.position.set(g[0],0.13,g[2]); suitcase.rotation.set(0,psi,0); }
      if(f>=316){ const h=off(W(R.handL),0.14); coins.forEach((c,i)=>{ const t0=319+i*6; if(f<t0) return; c.visible=true; const pop=Math.min(1,(f-t0)/4); const s=0.07*(pop<1?pop*1.3:1); c.scale.set(s,s,1); c.position.set(h[0]+(i-1.5)*0.075,h[1]+0.08+0.02*Math.sin((f-t0)*0.6)*(f-t0<8?1:0),h[2]); }); } }
    if(a.prop==='tesla_lab'&&f>=540&&f<578) sweats.forEach((s,i)=>{ const h=off(W([R.head[0]+(i?0.22:-0.2),R.head[1]+0.12-((f-540+i*9)%18)/60]),0.05); s.visible=true; s.position.set(...h); });
    if(a.sweat&&f>=a.sweat[0]&&f<a.sweat[1]) sweats.forEach((s,i)=>{ const h=off(W([R.head[0]+(i?0.22:-0.2),R.head[1]+0.12-((f+i*9)%18)/60]),0.05); s.visible=true; s.position.set(...h); });
    if(a.steam&&f>=a.steam[0]&&f<a.steam[1]){ const t=(f-a.steam[0])/(a.steam[1]-a.steam[0]); const h=off(W([R.head[0]+0.12,R.head[1]+0.3+t*0.25]),0.05); steamS.visible=true; steamS.position.set(...h); const k=0.14+0.1*Math.sin(t*Math.PI); steamS.scale.set(k,k,1); }
    if(a.laugh&&f>=a.laugh[0]&&f<a.laugh[1]) haS.forEach((s,i)=>{ const ph=((f-a.laugh[0])+i*11)%55; if(ph>40) return; s.visible=true; const ang=i*1.26+0.4; const rr=0.3+ph*0.006; const h=off(W([R.head[0]+Math.cos(ang)*rr,R.head[1]+0.1+Math.abs(Math.sin(ang))*rr*0.8+ph*0.004]),0.08); s.position.set(...h); const k=0.16*Math.min(1,ph/5)*(1-Math.max(0,ph-32)/8); s.scale.set(k,k*0.5,1); s.material.rotation=0.25*Math.sin(i+f*0.2); });
    if(id==='war'&&a.k==='E'&&f>=787&&f<826){ const h=off(W([R.head[0]+0.55,R.head[1]+0.22]),0.1); vsS.visible=true; vsS.position.set(...h); const k=0.55*Math.min(1,(f-787)/5)*(1+0.08*Math.sin(f*0.9)); vsS.scale.set(k,k*0.5,1);
      const hb=off(W([R.handL[0]+0.25,R.handL[1]]),0.1); bolts[0].visible=f%3!==0; bolts[0].position.set(...hb); bolts[0].scale.set(0.45,0.12,1); bolts[0].material.rotation=0.3*Math.sin(f*1.7); }
    if(a.prop==='phone'){ const h=off(W(R.handL),0.1); phone.visible=true; phone.position.set(h[0],h[1]+0.06,h[2]); phone.rotation.set(0,psi,0.15); drawPhone(f<1556?-1:Math.min(1,0.08+(f-1556)/45));
      if(f>=1553){ const s0=new THREE.Vector3(RX+0.7,0.3,-2.32), s1=new THREE.Vector3(h[0],h[1]-0.01,h[2]); cable.visible=true; cable.position.copy(s0).add(s1).multiplyScalar(0.5); cable.scale.set(1,s0.distanceTo(s1),1); cable.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),s1.clone().sub(s0).normalize()); }
      if(f>=1553&&f<1562){ sockSpark.visible=true; sockSpark.position.set(RX+0.78,0.42,-2.3); const k=0.12*(1+0.3*Math.sin(f*2)); sockSpark.scale.set(k*0.5,k,1); const g=glows[0]; g.visible=true; g.material.color.set('#fff2a0'); g.scale.set(0.35,0.35,1); g.position.set(RX+0.72,0.36,-2.3); } }
    if(a.prop==='contract'){ const hL=off(W(R.handL),0.13), hR=off(W(R.handR),0.13);
      if(f<1651){ const c=[(hL[0]+hR[0])/2,(hL[1]+hR[1])/2+0.06,(hL[2]+hR[2])/2]; const right=[Math.cos(psi),0,-Math.sin(psi)]; contractL.position.set(c[0]-right[0]*0.08,c[1],c[2]-right[2]*0.08); contractR.position.set(c[0]+right[0]*0.08,c[1],c[2]+right[2]*0.08); contractL.rotation.set(0,psi,0); contractR.rotation.set(0,psi,0); contractL.visible=contractR.visible=true; }
      else if(f<1662){ const t=(f-1651)/11; contractL.position.set(hL[0],hL[1]+0.08,hL[2]); contractR.position.set(hR[0],hR[1]+0.08,hR[2]); contractL.rotation.set(0,psi,-0.4*t); contractR.rotation.set(0,psi,0.5*t); contractL.visible=contractR.visible=true; }
      else if(f<1712){ const t=(f-1662)/50; contractL.visible=contractR.visible=true; contractL.position.set(hL[0]-0.5*t,hL[1]+0.08+1.6*t-1.8*t*t,hL[2]+0.3*t); contractL.rotation.set(t*4,psi,-0.4-t*6); contractR.position.set(hR[0]+0.6*t,hR[1]+0.08+1.8*t-2.0*t*t,hR[2]+0.2*t); contractR.rotation.set(-t*5,psi,0.5+t*7); }
      if(f>=1662&&f<1740){ const c=[(hL[0]+hR[0])/2,(hL[1]+hR[1])/2+0.2,(hL[2]+hR[2])/2]; dollars.forEach((d,i)=>{ const t=(f-1662-i*3)/40; if(t<0||t>1) return; d.visible=true; const ang=-0.2+i*0.32; d.position.set(c[0]+Math.cos(ang)*t*1.4,c[1]+Math.sin(ang)*t*0.9+t*0.6,c[2]+t*0.3); const k=0.13*(1-0.5*t); d.scale.set(k,k,1); d.material.rotation=t*4*(i%2?1:-1); d.material.opacity=1-Math.max(0,t-0.7)/0.3; }); } }
  }
  // end take: pigeons on the sill, by his feet, one flies onto his hand; crumbs
  if(id==='end'&&hero.handR){ const h=hero.handR; const P1=[HX+1.6,0.95,-2.45];
    PIG[1].position.set(HX+1.0,0.075,-1.3); PIG[1].rotation.y=Math.PI*0.9; { const c=(f+11)%34; const d=c<6?Math.sin(c/6*Math.PI):0; PIG[1].userData.head.position.y=0.06-0.05*d; PIG[1].rotation.z=-0.35*d; }
    const t=clamp((f-1836)/20,0,1); const tgt=[h[0],h[1]+0.07,h[2]]; PIG[2].position.set(lerp(P1[0],tgt[0],t),lerp(P1[1],tgt[1],t)+0.35*Math.sin(Math.PI*t),lerp(P1[2],tgt[2],t)); PIG[2].rotation.y=Math.PI*(t>0?0.95:1.1);
    if(t>0&&t<1){ const fl=Math.sin(f*1.6)*0.9; PIG[2].userData.wingL.rotation.x=fl; PIG[2].userData.wingR.rotation.x=-fl; } if(t>=1){ const c=f%30; PIG[2].position.y+=0.006*Math.sin(f*0.5); PIG[2].rotation.z=c<5?-0.3*Math.sin(c/5*Math.PI):0; }
    crumbs.forEach((c,i)=>{ const t0=1808+i*6; const u=(f-t0)/16; if(u<0) return; c.visible=true; const uu=Math.min(1,u); c.position.set(h[0]+0.02*i-0.04+uu*0.08,lerp(h[1]-0.02,0.03,uu*uu),h[2]+uu*0.15); }); }
  // effect wipe: paper scraps fly into the lens (office -> hotel), then fall away
  if((id==='office'&&f>=1784)||(id==='end'&&f<1826)){ const fw=camera.getWorldDirection(new THREE.Vector3()); const cp=camera.position; const right=new THREE.Vector3().crossVectors(fw,camera.up).normalize(); const up=new THREE.Vector3().crossVectors(right,fw).normalize();
    const t=id==='office'?(f-1784)/18:1-(f-1802)/24; scraps.forEach((m,i)=>{ const tt=clamp(t*m.sp*1.4-m.d*0.02,0,1); if(tt<=0.02) return; m.s.visible=true; const d=0.32+(1-tt)*2.4; const sx=Math.cos(m.a)*m.r*0.35*(2-tt), sy=(Math.sin(m.a)+m.b)*m.r*0.45*(2-tt);
      m.s.position.set(cp.x+fw.x*d+right.x*sx+up.x*sy,cp.y+fw.y*d+right.y*sx+up.y*sy,cp.z+fw.z*d+right.z*sx+up.z*sy); const k=0.05+0.22*tt; m.s.scale.set(k,k,1); m.s.material.rotation=m.rot+f*0.08*(i%2?1:-1); }); }
  // warm face fill near the hero
  if(hero.head&&['hotel','end','lab','show','fair','office','socket'].includes(id)){ const cp=camera.position, hh=hero.head; const v=new THREE.Vector3(cp.x-hh[0],cp.y-hh[1],cp.z-hh[2]).normalize().multiplyScalar(0.45);
    faceLight.position.set(hh[0]+v.x,hh[1]+v.y,hh[2]+v.z); faceLight.intensity=(id==='hotel'||id==='end'||id==='fair')?1.6:0.9; }
  for(let i=di;i<16;i++) S.decal(i,[0,-5,0],0.01,0.01,0);
  S.POST.render(scene,S.L0,f);
  return true;
};
window.READY=true;
