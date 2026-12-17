// scene/zemmelweis/main.js — «Мийте руки» (narrated explainer, 9:16, ~53 s).
// Kit: engine/stage.js (3D world, ink post-pass, flat ink cards). Rules: the uploaded rulebook v2.1, «3D з тушшю» look:
//   live camera (PCHIP keys + gaussian smoothing, roll from turn rate, hand-held drift), eye-level camera (no low angle),
//   cards lit by the scene (Lambert), warm face fill, DOF in the post-pass, expression swaps hidden under blinks,
//   anticipation/rebound squash, breathing, takes = place+time, motivated transitions (door wipe, whip, crane, effect wipe).
import * as THREE from 'three';
import { rig, clamp, lerp, sstep } from '../../rig/anim.js';
import { InkMan, CARD_W, CARD_H } from '../../rig/character.js';
import { makeCard } from '../../engine/engine.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mk, keys, walker, blend, safe } from '../../engine/storykit.js';

await document.fonts.load('800 100px Inter'); await document.fonts.load('700 100px Inter');
const S=createStage({setting:'empty',fog:[14,70],seed:1847});
const {scene,toon,add,tex,rnd,ctex,camera}=S;
const TOTAL=1584;
const sky=scene.children.find(o=>o.isMesh&&o.geometry&&o.geometry.type==='SphereGeometry');
const hemi=scene.children.find(o=>o.isHemisphereLight);
scene.add(camera);

// ============ takes (place + time) ============
const TK=[ {id:'street',f0:0,f1:134}, {id:'doors',f0:134,f1:386}, {id:'crowd',f0:386,f1:445}, {id:'ward',f0:445,f1:652},
  {id:'morgue',f0:652,f1:790}, {id:'walk',f0:790,f1:909}, {id:'basin',f0:909,f1:1204}, {id:'out',f0:1204,f1:1368}, {id:'asylum',f0:1368,f1:1584} ];
const takeAt=f=>TK.find(t=>f>=t.f0&&f<t.f1)||TK[TK.length-1];
const WIPE_DOOR=[134,790], WHIP=[386,909];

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

// ============ textures ============
const tx={
  tile:ctex(512,512,(g,w,h)=>{ const s=64; for(let y=0;y<8;y++) for(let x=0;x<8;x++){ g.fillStyle=(x+y)%2?'#e9dfc8':'#5a6b6a'; g.fillRect(x*s,y*s,s,s); g.fillStyle='rgba(40,30,20,0.12)'; for(let i=0;i<6;i++) g.fillRect(x*s+rnd()*s,y*s+rnd()*s,3,3); }
    g.strokeStyle='rgba(40,30,20,0.35)'; g.lineWidth=2; for(let i=0;i<=8;i++){ g.beginPath(); g.moveTo(i*s,0); g.lineTo(i*s,h); g.stroke(); g.beginPath(); g.moveTo(0,i*s); g.lineTo(w,i*s); g.stroke(); } },[10,4]),
  paper:ctex(512,512,(g,w,h)=>{ g.fillStyle='#e8d5b0'; g.fillRect(0,0,w,h); g.strokeStyle='rgba(150,110,70,0.35)'; g.lineWidth=3; for(let x=0;x<w;x+=64){ g.beginPath(); g.moveTo(x+32,0); g.lineTo(x+32,h); g.stroke(); }
    for(let y=32;y<h;y+=64) for(let x=0;x<w;x+=64){ g.fillStyle='rgba(170,90,60,0.35)'; g.beginPath(); g.moveTo(x+32,y-10); g.lineTo(x+40,y); g.lineTo(x+32,y+10); g.lineTo(x+24,y); g.closePath(); g.fill(); }
    for(let i=0;i<600;i++){ g.fillStyle='rgba(120,90,60,'+rnd()*0.12+')'; g.fillRect(rnd()*w,rnd()*h,3+rnd()*8,2); } },[6,2]),
  panel:ctex(512,256,(g,w,h)=>{ g.fillStyle='#3f5c4e'; g.fillRect(0,0,w,h); for(let x=0;x<w;x+=128){ g.fillStyle='#2f4a3e'; g.fillRect(x+14,24,100,h-48); g.fillStyle='rgba(255,240,200,0.18)'; g.fillRect(x+14,24,100,6); g.fillStyle='rgba(0,0,0,0.25)'; g.fillRect(x+14,h-30,100,6); }
    g.fillStyle='#8a6a3a'; g.fillRect(0,0,w,10); },[8,1]),
  door:ctex(256,512,(g,w,h)=>{ g.fillStyle='#6b4326'; g.fillRect(0,0,w,h); for(let i=0;i<26;i++){ g.strokeStyle='rgba(40,22,10,'+(0.2+rnd()*0.3)+')'; g.lineWidth=1+rnd()*2; const x=rnd()*w; g.beginPath(); g.moveTo(x,0); g.bezierCurveTo(x+8,h*0.3,x-8,h*0.7,x,h); g.stroke(); }
    g.strokeStyle='#3a2210'; g.lineWidth=8; g.strokeRect(28,30,w-56,h*0.4); g.strokeRect(28,h*0.5,w-56,h*0.44); g.fillStyle='#d8b24a'; g.beginPath(); g.arc(w-40,h*0.48,10,0,7); g.fill(); }),
  morgueTile:ctex(512,512,(g,w,h)=>{ const s=42; g.fillStyle='#c9d4dc'; g.fillRect(0,0,w,h); for(let y=0;y<h/s;y++) for(let x=0;x<w/s;x++){ const v=196+rnd()*30; g.fillStyle=`rgb(${v-12},${v},${v+12})`; g.fillRect(x*s+2,y*s+2,s-4,s-4); }
    for(let i=0;i<8;i++){ g.strokeStyle='rgba(60,70,80,0.35)'; g.lineWidth=2; g.beginPath(); let x=rnd()*w,y=rnd()*h; g.moveTo(x,y); for(let k=0;k<5;k++){ x+=rnd()*40-20; y+=rnd()*40; g.lineTo(x,y); } g.stroke(); } },[4,2]),
  blanket:ctex(256,256,(g,w,h)=>{ g.fillStyle='#e9e4d6'; g.fillRect(0,0,w,h); g.strokeStyle='rgba(90,120,170,0.55)'; g.lineWidth=10; for(let x=0;x<w;x+=64){ g.beginPath(); g.moveTo(x+16,0); g.lineTo(x+16,h); g.stroke(); } g.strokeStyle='rgba(90,120,170,0.3)'; g.lineWidth=4; for(let y=0;y<h;y+=64){ g.beginPath(); g.moveTo(0,y+30); g.lineTo(w,y+30); g.stroke(); } },[2,2]),
  stone:ctex(512,512,(g,w,h)=>{ g.fillStyle='#d6c7ad'; g.fillRect(0,0,w,h); const bh=64; for(let y=0;y<h/bh;y++) for(let x=-1;x<4;x++){ const v=190+rnd()*30; g.fillStyle=`rgb(${v},${v*0.93|0},${v*0.82|0})`; g.fillRect(x*160+(y%2)*80+3,y*bh+3,154,bh-6); }
    for(let i=0;i<300;i++){ g.fillStyle='rgba(90,70,50,'+rnd()*0.2+')'; g.fillRect(rnd()*w,rnd()*h,2+rnd()*6,2); } },[3,2]),
};
const microbeTex=(body='#7fbf4a',dark='#4f8a2e')=>ctex(256,256,(g,w,h)=>{ g.translate(128,128); g.strokeStyle=INK; g.lineCap='round';
  for(let i=0;i<9;i++){ const a=i*0.7+0.3; g.lineWidth=7; g.beginPath(); g.moveTo(Math.cos(a)*70,Math.sin(a)*58); g.quadraticCurveTo(Math.cos(a+0.25)*100,Math.sin(a+0.25)*92,Math.cos(a-0.1)*114,Math.sin(a-0.1)*104); g.stroke(); }
  g.beginPath(); for(let i=0;i<=40;i++){ const a=i/40*Math.PI*2, r=80+8*Math.sin(a*5); g.lineTo(Math.cos(a)*r,Math.sin(a)*r*0.82); } g.closePath(); g.fillStyle=body; g.fill(); g.lineWidth=10; g.stroke();
  g.fillStyle=dark; for(const [x,y,r] of [[-40,30,12],[38,36,9],[10,-48,8]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }
  for(const s of [-1,1]){ g.fillStyle='#fff'; g.beginPath(); g.ellipse(s*26,-8,17,21,0,0,7); g.fill(); g.lineWidth=5; g.stroke(); g.fillStyle='#111'; g.beginPath(); g.arc(s*26+4,-3,8,0,7); g.fill();
    g.lineWidth=8; g.beginPath(); g.moveTo(s*44,-36); g.lineTo(s*10,-26); g.stroke(); }
  g.lineWidth=7; g.beginPath(); g.moveTo(-22,30); g.quadraticCurveTo(0,20,22,30); g.stroke(); });
const MICROBE=microbeTex(), MICROBE_RED=microbeTex('#e0604a','#a83a2a');
const steamTex=ctex(128,128,(g)=>{ g.fillStyle='#f4efe6'; g.strokeStyle=INK; g.lineWidth=7; for(const [x,y,r] of [[50,70,30],[78,58,26],[64,40,22]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fill(); g.stroke(); } for(const [x,y,r] of [[50,70,26],[78,58,22],[64,40,18]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fill(); } });
const sweatTex=ctex(64,96,(g)=>{ g.fillStyle='#bfe0f5'; g.strokeStyle=INK; g.lineWidth=5; g.beginPath(); g.moveTo(32,8); g.quadraticCurveTo(56,52,32,84); g.quadraticCurveTo(8,52,32,8); g.fill(); g.stroke(); g.fillStyle='#fff'; g.beginPath(); g.arc(26,56,6,0,7); g.fill(); });
const dropTex=ctex(64,96,(g)=>{ g.fillStyle='#d23a2e'; g.strokeStyle=INK; g.lineWidth=5; g.beginPath(); g.moveTo(32,8); g.quadraticCurveTo(56,52,32,84); g.quadraticCurveTo(8,52,32,8); g.fill(); g.stroke(); g.fillStyle='#ff9a8a'; g.beginPath(); g.arc(26,58,6,0,7); g.fill(); });
const ringTex=ctex(128,128,(g)=>{ g.strokeStyle=INK; g.lineCap='round'; for(const r of [26,44,60]){ g.lineWidth=9; g.beginPath(); g.arc(30,64,r,-0.7,0.7); g.stroke(); g.strokeStyle='#ffd25e'; g.lineWidth=4; g.beginPath(); g.arc(30,64,r,-0.6,0.6); g.stroke(); g.strokeStyle=INK; } });
const starTex=ctex(128,128,(g)=>{ g.translate(64,64); g.fillStyle='#ffd25e'; g.strokeStyle=INK; g.lineWidth=7; g.beginPath(); for(let i=0;i<10;i++){ const r=i%2?22:56, a=i*Math.PI/5-Math.PI/2; g.lineTo(Math.cos(a)*r,Math.sin(a)*r); } g.closePath(); g.fill(); g.stroke(); });
const moonTex=ctex(256,256,(g)=>{ const gr=g.createRadialGradient(128,128,20,128,128,128); gr.addColorStop(0,'rgba(255,248,220,1)'); gr.addColorStop(0.35,'rgba(255,240,200,0.9)'); gr.addColorStop(0.42,'rgba(200,210,255,0.25)'); gr.addColorStop(1,'rgba(200,210,255,0)'); g.fillStyle=gr; g.fillRect(0,0,256,256); });
const glowTex=ctex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(255,220,150,0.9)'); gr.addColorStop(0.4,'rgba(255,190,110,0.35)'); gr.addColorStop(1,'rgba(255,190,110,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });

// ============ shared pieces ============
function gasLamp(x,y,z,lit=true,light=true){ const g=new THREE.Group(); const br=box(0.05,0.05,0.28,'#3a3230'); br.position.z=0.14; g.add(br);
  const cage=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.07,0.24,6),toon('#2f2a28',{wireframe:false})); cage.position.set(0,-0.02,0.3); g.add(cage);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.075,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color('#ffcc88').multiplyScalar(lit?5:1)})); bulb.position.set(0,-0.02,0.3); g.add(bulb);
  const cap=new THREE.Mesh(new THREE.ConeGeometry(0.13,0.1,6),toon('#2f2a28')); cap.position.set(0,0.14,0.3); g.add(cap);
  g.position.set(x,y,z); add(g); if(light){ const L=new THREE.PointLight('#ffb86b',0,6,1.6); L.position.set(x,y-0.05,z+0.4); scene.add(L); return L; } return null; }
function bed(x,z,ry=0){ const g=new THREE.Group(); const iron=toon('#3d4650'); const fr=box(0.9,0.06,1.9,iron); fr.position.y=0.42; g.add(fr);
  const mat=rbox(0.86,0.14,1.86,'#efe8d8',0.05); mat.position.y=0.52; g.add(mat); const bl=rbox(0.9,0.08,1.3,toon('#ffffff',{map:tx.blanket}),0.03); bl.position.set(0,0.6,0.28); g.add(bl);
  const pil=rbox(0.6,0.12,0.34,'#fbf7ee',0.05); pil.position.set(0,0.64,-0.72); g.add(pil);
  for(const zz of [-0.93,0.93]){ for(const xx of [-0.43,0.43]){ const l=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,zz<0?1.05:0.75,8),iron); l.position.set(xx,zz<0?0.52:0.37,zz); g.add(l); }
    const rail=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.88,8),iron); rail.rotation.z=Math.PI/2; rail.position.set(0,zz<0?1.0:0.72,zz); g.add(rail); }
  g.position.set(x,0,z); g.rotation.y=ry; return add(g); }
function stool(x,z,h=0.6,col='#8a5a32'){ const g=new THREE.Group(); const t=rbox(0.42,0.05,0.42,col,0.015); t.position.y=h; g.add(t); for(const [a,b] of [[-0.17,-0.17],[0.17,-0.17],[-0.17,0.17],[0.17,0.17]]){ const l=box(0.04,h,0.04,col); l.position.set(a,h/2,b); g.add(l); } g.position.set(x,0,z); return add(g); }
function bowl(x,y,z){ const g=new THREE.Group(); const pr=[[0,0],[0.06,0.005],[0.1,0.03],[0.12,0.07],[0.115,0.075]].map(([a,b])=>new THREE.Vector2(a,b)); const b=new THREE.Mesh(new THREE.LatheGeometry(pr,20),toon('#f4efe2',{side:THREE.DoubleSide})); g.add(b);
  const soup=new THREE.Mesh(new THREE.CircleGeometry(0.105,20),toon('#d8a04a')); soup.rotation.x=-Math.PI/2; soup.position.y=0.06; g.add(soup); const sp=box(0.02,0.01,0.2,'#a8a8b0'); sp.position.set(0.05,0.085,0.02); sp.rotation.set(0.3,0.5,0); g.add(sp);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.117,0.008,6,24),toon('#3e67b0')); rim.rotation.x=Math.PI/2; rim.position.y=0.074; g.add(rim); g.position.set(x,y,z); return add(g); }
function frame(x,y,z,w,h,col,ry=0){ const g=new THREE.Group(); const f=rbox(w,h,0.05,'#6b4326',0.01); g.add(f); const p=box(w-0.1,h-0.1,0.02,col); p.position.z=0.02; g.add(p);
  const hill=new THREE.Mesh(new THREE.CircleGeometry(h*0.3,16,0,Math.PI),toon('#6a8a4a')); hill.position.set(-w*0.1,-h*0.35,0.035); g.add(hill); g.position.set(x,y,z); g.rotation.y=ry; return add(g); }
function plant(x,z,s=1){ S.pot(x,z,s,'#b5563a'); }
function books(x,y,z,n=6){ for(let i=0;i<n;i++){ const b=box(0.05,0.18+rnd()*0.06,0.14,['#8a2a3c','#2a4a6a','#c9a23a','#3a6a4a'][i%4]); b.position.set(x+i*0.06,y+0.1,z); b.rotation.z=(rnd()-0.5)*0.1; add(b); } }

// ================= LOCATION A: street in front of the hospital (x≈0) + poster column (x≈15) =================
S.ground('pave',200);
S.path([-40,2.6],[40,2.6],4.2,'cobble',0.004); S.kerb([-40,0.45],[40,0.45]); S.kerb([-40,4.75],[40,4.75]);
const hosp=new THREE.Group(); { const W=14,H=6.6;
  const wall=box(W,H,0.6,toon('#ffffff',{map:tx.stone})); wall.position.set(0,H/2,-2.9); hosp.add(wall);
  const plinth=box(W+0.1,0.6,0.7,'#8d7f70'); plinth.position.set(0,0.3,-2.88); hosp.add(plinth);
  for(const y of [3.05,H]){ const c=box(W+0.3,0.18,0.82,'#efe4cf'); c.position.set(0,y,-2.86); hosp.add(c); }
  const roof=box(W+0.4,0.9,2.6,toon('#ffffff',{map:tex.tiles})); roof.position.set(0,H+0.45,-3.6); roof.rotation.x=0.35; hosp.add(roof);
  for(const x of [-6.6,6.6]){ const p=box(0.5,H,0.75,'#e6d8bd'); p.position.set(x,H/2,-2.85); hosp.add(p); }
  // windows with frames, sills, shutters, curtains
  const win=(x,y)=>{ const g=new THREE.Group(); const fr=rbox(1.0,1.45,0.12,'#f2eadb',0.02); g.add(fr); const gl=box(0.8,1.25,0.05,new THREE.MeshBasicMaterial({color:'#ffd9a0'})); gl.position.z=0.04; g.add(gl);
    const cu=box(0.34,1.2,0.03,'#c8453a'); cu.position.set(-0.22,0,0.07); g.add(cu); const mul=box(0.05,1.25,0.08,'#f2eadb'); mul.position.z=0.07; g.add(mul); const mh=box(0.8,0.05,0.08,'#f2eadb'); mh.position.set(0,0.15,0.07); g.add(mh);
    const sill=box(1.15,0.08,0.26,'#efe4cf'); sill.position.set(0,-0.78,0.1); g.add(sill); for(const s of [-1,1]){ const sh=box(0.34,1.45,0.05,'#2f5a4a'); sh.position.set(s*0.72,0,0.04); g.add(sh); }
    g.position.set(x,y,-2.58); hosp.add(g); };
  for(const x of [-5.0,-2.6,2.6,5.0]) win(x,1.75); for(const x of [-5.0,-2.6,2.6,5.0]) win(x,4.55);
  // door (two leaves, the right one opens in take 'out')
  const dfr=rbox(1.7,2.75,0.2,'#5a3a22',0.03); dfr.position.set(0,1.375,-2.56); hosp.add(dfr);
  const dl=box(0.72,2.5,0.07,toon('#ffffff',{map:tx.door})); dl.position.set(-0.37,1.25,-2.46); hosp.add(dl);
  const pivot=new THREE.Group(); pivot.position.set(0.73,0,-2.46); const dr=box(0.72,2.5,0.07,toon('#ffffff',{map:tx.door})); dr.position.set(-0.36,1.25,0); pivot.add(dr); hosp.add(pivot); hosp.userData.door=pivot;
  const step=box(2.2,0.12,0.6,'#a89a88'); step.position.set(0,0.06,-2.3); hosp.add(step);
  const sign=plane(textTex(['ЛІКАРНЯ','ПОЛОГОВА'],{w:1024,h:300,bg:'#f3e6c8',size:150}),2.2,0.62); sign.position.set(0,3.55,-2.55); hosp.add(sign);
  // clock + year plaque between the upper windows
  const clk=new THREE.Group(); const face=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.06,32),toon('#f6f0dc')); face.rotation.x=Math.PI/2; clk.add(face);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.43,0.04,8,32),toon('#c9a23a')); clk.add(rim); for(let i=0;i<12;i++){ const t=box(0.025,0.08,0.02,INK); const a=i/12*Math.PI*2; t.position.set(Math.sin(a)*0.34,Math.cos(a)*0.34,0.04); t.rotation.z=-a; clk.add(t); }
  const hH=new THREE.Group(), hM=new THREE.Group(); const hh=box(0.035,0.2,0.02,INK); hh.position.y=0.09; hH.add(hh); const mm=box(0.025,0.3,0.02,INK); mm.position.y=0.14; hM.add(mm); hH.position.z=0.05; hM.position.z=0.06; clk.add(hH); clk.add(hM);
  clk.position.set(0,4.75,-2.5); hosp.add(clk); hosp.userData.hands=[hH,hM]; }
add(hosp);
const yearC=document.createElement('canvas'); yearC.width=512; yearC.height=200; const yearTex=new THREE.CanvasTexture(yearC); yearTex.colorSpace=THREE.SRGBColorSpace; let yearShown=null;
function drawYear(y){ if(y===yearShown) return; yearShown=y; const g=yearC.getContext('2d'); g.fillStyle='#2f3a46'; g.fillRect(0,0,512,200); g.strokeStyle='#c9a23a'; g.lineWidth=12; g.strokeRect(10,10,492,180); g.fillStyle='#f6e7c8'; g.font='800 128px Inter'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(String(y),256,106); yearTex.needsUpdate=true; }
drawYear(1847); { const yp=new THREE.Mesh(new THREE.PlaneGeometry(0.95,0.37),new THREE.MeshBasicMaterial({map:yearTex})); yp.position.set(0,4.06,-2.52); add(yp,{cast:false}); }
// neighbours turned in depth so side walls show, lamps, bench, foreground
S.building(-9.6,-4.2,{w:4.2,h:5.6,d:3.6,color:'#d9a98c',ry:0.45,door:true}); S.building(9.4,-4.0,{w:4.0,h:5.2,d:3.4,color:'#cfd3b0',ry:-0.4,door:true,awning:'#2f5a4a'});
S.building(18.5,-3.4,{w:4.6,h:6.0,d:3.4,color:'#e3d7bd',ry:-0.1,door:true}); S.building(23.6,-3.6,{w:4.2,h:5.0,d:3.4,color:'#c9b7d6',ry:-0.15});
S.building(12.6,-3.5,{w:3.4,h:4.6,d:3.2,color:'#e6c9a0',ry:0.05,door:true,awning:'#c8453a'});
S.skyline(12,-26); S.skyline(10,-40);
const streetLamps=[]; for(const x of [-3.4,3.5,14.0]){ S.lampPost(x,0.15,2.7); const L=new THREE.PointLight('#ffb86b',0,7,1.6); L.position.set(x,2.6,0.4); scene.add(L); streetLamps.push(L); }
S.bench(2.0,-2.1,{seat:0.44,len:1.4});
S.crate(-5.6,0.0,1.3,0.4); S.crate(-5.2,-0.3,0.9,-0.2); { const barrel=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.3,0.7,14),toon('#7a5234')); put(barrel,5.9,0.35,-0.2); }
for(const [x,z] of [[-1.6,-2.3],[1.0,-2.35]]) plant(x,z,1.0);
for(let i=0;i<40;i++){ const s=new THREE.Mesh(new THREE.DodecahedronGeometry(0.03+rnd()*0.03,0),toon('#8d857c')); s.position.set(-7+rnd()*30,0.02,-2.1+rnd()*4.5); add(s,{cast:false}); }
for(let i=0;i<24;i++){ const l=new THREE.Mesh(new THREE.CircleGeometry(0.05,5),toon(['#c9952e','#a85a2a','#7a9a3c'][i%3])); l.rotation.x=-Math.PI/2; l.position.set(-6+rnd()*26,0.01,-2+rnd()*2.2); add(l,{cast:false}); }
// poster column (Litfaßsäule) with the headline
{ const col=new THREE.Group(); const c=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,2.6,24),toon('#ffffff',{map:ctex(1024,512,(g,w,h)=>{ g.fillStyle='#e9dcc0'; g.fillRect(0,0,w,h);
    const posters=[['ПАЛАТА ЛІКАРІВ','#f3e6c8','#b8322a'],['КОНЦЕРТ','#2f5a4a','#f6e7c8'],['ПАЛАТА ЛІКАРІВ','#f3e6c8','#b8322a'],['ОПЕРА','#3e67b0','#f6e7c8']];
    posters.forEach(([t,bg,fg],i)=>{ const x=i*256; g.fillStyle=bg; g.fillRect(x+12,40,232,420); g.strokeStyle=INK; g.lineWidth=6; g.strokeRect(x+12,40,232,420); g.fillStyle=fg; g.textAlign='center';
      if(t==='ПАЛАТА ЛІКАРІВ'){ g.font='800 40px Inter'; g.fillText('ПАЛАТА',x+128,120); g.fillText('ЛІКАРІВ',x+128,168); g.font='800 92px Inter'; g.fillText('1 з 10',x+128,300); g.font='800 34px Inter'; g.fillText('ПОМИРАЄ',x+128,390); }
      else { g.font='800 38px Inter'; g.fillText(t,x+128,250); } }); })}));
  c.position.y=1.3; col.add(c); const cap=new THREE.Mesh(new THREE.ConeGeometry(0.62,0.4,24),toon('#2f5a4a')); cap.position.y=2.8; col.add(cap); const ring=new THREE.Mesh(new THREE.CylinderGeometry(0.58,0.58,0.12,24),toon('#2f5a4a')); ring.position.y=2.62; col.add(ring);
  col.position.set(14.6,0,-2.1); col.rotation.y=-0.9; add(col); }

// ================= LOCATION B: hospital corridor (x≈-40) =================
const CX=-40;
{ const fl=new THREE.Mesh(new THREE.PlaneGeometry(18,8),toon('#ffffff',{map:tx.tile})); fl.rotation.x=-Math.PI/2; fl.position.set(CX,0.006,0.6); add(fl,{cast:false});
  const back=box(18,3.4,0.2,toon('#ffffff',{map:tx.paper})); back.position.set(CX,1.7,-2.5); add(back);
  const wains=box(18,1.0,0.06,toon('#ffffff',{map:tx.panel})); wains.position.set(CX,0.5,-2.37); add(wains);
  const rail=box(18,0.06,0.1,'#8a6a3a'); rail.position.set(CX,1.02,-2.35); add(rail); const skirt=box(18,0.14,0.08,'#3a2a1a'); skirt.position.set(CX,0.07,-2.34); add(skirt);
  const corn=box(18,0.16,0.22,'#efe4cf'); corn.position.set(CX,3.22,-2.32); add(corn);
  const ceil=box(18,0.15,8,'#efe3cf'); ceil.position.set(CX,3.38,0.6); add(ceil,{cast:false}); for(let x=-8;x<=8;x+=2.6){ const b=box(0.2,0.18,8,'#7a5234'); b.position.set(CX+x,3.22,0.6); add(b); }
  for(const x of [-9,9]){ const s=box(0.2,3.4,8,toon('#ffffff',{map:tx.paper})); s.position.set(CX+x,1.7,0.6); add(s); }
  // end window on the right wall
  const w=box(0.05,1.5,1.1,new THREE.MeshBasicMaterial({color:'#cfe4f5'})); w.position.set(CX+8.88,1.9,-0.8); add(w,{cast:false}); const wf=rbox(0.08,1.65,1.25,'#f2eadb',0.02); wf.position.set(CX+8.86,1.9,-0.8); add(wf);
}
const doorAt=(x,label,sub)=>{ const g=new THREE.Group(); const fr=rbox(1.3,2.45,0.14,'#5a3a22',0.03); fr.position.set(0,1.22,0); g.add(fr); const d=box(1.08,2.25,0.06,toon('#ffffff',{map:tx.door})); d.position.set(0,1.13,0.06); g.add(d);
  const pl=plane(textTex([label,sub||''].filter(Boolean),{w:1024,h:sub?360:240,bg:'#f3e6c8',size:120}),0.95,sub?0.34:0.22); pl.position.set(0,1.78,0.1); g.add(pl); g.position.set(x,0,-2.38); add(g); return g; };
doorAt(CX-5.0,'МОРГ'); doorAt(CX-0.5,'ПАЛАТА 1','ЛІКАРІ'); doorAt(CX+4.5,'ПАЛАТА 2','АКУШЕРКИ');
// counter boards above the ward doors (redrawn when the number changes)
function board(x){ const c=document.createElement('canvas'); c.width=640; c.height=320; const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  const g=new THREE.Group(); const fr=rbox(1.12,0.6,0.08,'#3a2a1a',0.02); g.add(fr); const m=new THREE.Mesh(new THREE.PlaneGeometry(1.02,0.5),new THREE.MeshBasicMaterial({map:t})); m.position.z=0.045; g.add(m); g.position.set(x,2.72,-2.34); add(g);
  let last=null; return (txt,col,roll=0)=>{ const key=txt+col+roll.toFixed(2); if(key===last) return; last=key; const q=c.getContext('2d'); q.fillStyle='#1f2a24'; q.fillRect(0,0,640,320); q.strokeStyle='#c9a23a'; q.lineWidth=10; q.strokeRect(8,8,624,304);
    q.save(); q.beginPath(); q.rect(16,16,608,288); q.clip(); q.fillStyle=col; q.textAlign='center'; q.textBaseline='middle'; q.font='800 150px Inter'; q.fillText(txt,320,168+roll*300); q.restore(); t.needsUpdate=true; }; }
const B1=board(CX-0.5), B2=board(CX+4.5);
const corridorLamps=[gasLamp(CX-7.4,2.3,-2.4),gasLamp(CX-2.7,2.3,-2.4),gasLamp(CX+2.0,2.3,-2.4),gasLamp(CX+6.8,2.3,-2.4)];
S.bench(CX+2.1,-2.05,{seat:0.44,len:1.3}); frame(CX-2.7,1.65,-2.36,0.7,0.5,'#9cc0d8'); frame(CX+6.8,1.65,-2.36,0.6,0.8,'#d8b88a'); frame(CX-7.4,1.6,-2.36,0.8,0.55,'#b8d0a0');
plant(CX-3.6,-2.05,1.1); plant(CX+6.0,-2.0,1.2); plant(CX+7.6,-2.0,0.9); { const t=rbox(0.7,0.06,0.45,'#8a5a32'); put(t,CX-7.4,0.78,-2.05); for(const s of [-1,1]){ const l=box(0.05,0.78,0.05,'#8a5a32'); put(l,CX-7.4+s*0.3,0.39,-2.05); } books(CX-7.65,0.81,-2.05,5); }
// basin + stand (props)
const basin=new THREE.Group(); { const pr=[[0,0],[0.12,0.005],[0.2,0.05],[0.24,0.12],[0.25,0.15],[0.235,0.15]].map(([a,b])=>new THREE.Vector2(a,b)); const b=new THREE.Mesh(new THREE.LatheGeometry(pr,24),toon('#f4f1ea',{side:THREE.DoubleSide})); basin.add(b);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.245,0.014,8,28),toon('#2f62c4')); rim.rotation.x=Math.PI/2; rim.position.y=0.15; basin.add(rim); const water=new THREE.Mesh(new THREE.CircleGeometry(0.22,24),toon('#cfe8d8')); water.rotation.x=-Math.PI/2; water.position.y=0.11; basin.add(water);
  const lab=plane(textTex('ХЛОРКА',{w:512,h:160,bg:'#f6f1e6',size:96,border:'#2f62c4'}),0.3,0.095); lab.position.set(0,0.085,0.215); lab.rotation.x=-0.18; basin.add(lab); add(basin); }
const stand=new THREE.Group(); { const t=new THREE.Mesh(new THREE.TorusGeometry(0.2,0.025,8,24),toon('#5a3a22')); t.rotation.x=Math.PI/2; t.position.y=0.78; stand.add(t); for(let i=0;i<3;i++){ const a=i/3*Math.PI*2; const l=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.025,0.8,6),toon('#5a3a22')); l.position.set(Math.cos(a)*0.17,0.39,Math.sin(a)*0.17); l.rotation.z=Math.cos(a)*0.1; l.rotation.x=-Math.sin(a)*0.1; stand.add(l); } stand.position.set(CX+0.55,0,-1.95); add(stand); }

// ================= LOCATION C: the ward (x≈-80) =================
const WX=-80;
{ const fl=new THREE.Mesh(new THREE.PlaneGeometry(18,8),toon('#ffffff',{map:tex.boards})); fl.rotation.x=-Math.PI/2; fl.position.set(WX,0.006,0.4); add(fl,{cast:false});
  const back=box(18,3.6,0.2,toon('#ffffff',{map:tx.paper})); back.position.set(WX,1.8,-3.1); add(back); const wn=box(18,1.0,0.06,toon('#ffffff',{map:tx.panel})); wn.position.set(WX,0.5,-2.97); add(wn);
  const ceil=box(18,0.15,8,'#efe3cf'); ceil.position.set(WX,3.58,0.4); add(ceil,{cast:false}); for(let x=-8;x<=8;x+=2.4){ const b=box(0.2,0.18,8,'#7a5234'); b.position.set(WX+x,3.42,0.4); add(b); }
  for(const x of [-9,9]){ const s=box(0.2,3.6,8,toon('#ffffff',{map:tx.paper})); s.position.set(WX+x,1.8,0.4); add(s); }
  for(const x of [-6.0,-2.0,2.0,6.0]){ const w=box(0.9,1.1,0.05,new THREE.MeshBasicMaterial({color:'#d8ecf8'})); w.position.set(WX+x,2.45,-2.97); add(w,{cast:false}); const f=rbox(1.05,1.25,0.08,'#f2eadb',0.02); f.position.set(WX+x,2.45,-2.99); add(f); }
  // partition between ward 1 and ward 2 + signs
  const part=box(0.12,2.2,1.6,'#e8dcc4'); part.position.set(WX,1.1,-2.25); add(part); const cur=box(0.04,1.9,1.4,'#d8c9a8'); cur.position.set(WX,1.15,-1.2); add(cur);
  for(const [x,t] of [[-4.2,'ПАЛАТА 1'],[4.2,'ПАЛАТА 2']]){ const s=plane(textTex(t,{w:1024,h:220,bg:'#f3e6c8',size:140}),1.3,0.28); s.position.set(WX+x,3.12,-2.98); add(s,{cast:false}); }
  for(const x of [-7.2,-5.2,-3.2,3.2,5.2,7.2]) bed(WX+x,-2.0);
  for(const x of [-1.25,1.25]){ stool(WX+x,-2.35,0.62,'#8a5a32'); bowl(WX+x,0.66,-2.35); const tag=plane(textTex(x<0?'1':'2',{w:256,h:256,bg:'#f3e6c8',size:200}),0.16,0.16); tag.position.set(WX+x,0.45,-2.14); add(tag,{cast:false}); }
  plant(WX-8.2,-2.6,1.2); plant(WX+8.2,-2.6,1.2); frame(WX-1.0,2.0,-2.98,0.5,0.6,'#c8a8d8'); frame(WX+1.0,2.0,-2.98,0.5,0.6,'#a8c8d8');
}
const wardLamps=[gasLamp(WX-4.2,2.4,-3.0),gasLamp(WX+4.2,2.4,-3.0)];
const magn=new THREE.Group(); { const r=new THREE.Mesh(new THREE.TorusGeometry(0.075,0.014,8,24),toon('#c9a23a')); magn.add(r); const gl=new THREE.Mesh(new THREE.CircleGeometry(0.07,24),new THREE.MeshBasicMaterial({color:'#dff2ff',transparent:true,opacity:0.45})); magn.add(gl); const h=box(0.02,0.14,0.02,'#5a3a22'); h.position.y=-0.14; magn.add(h); add(magn); }
const bell=new THREE.Group(); { const b=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.09,14,1,true),toon('#d8b24a',{side:THREE.DoubleSide})); bell.add(b); const h=box(0.018,0.1,0.018,'#5a3a22'); h.position.y=0.09; bell.add(h); add(bell); }

// ================= LOCATION D: the morgue (x≈-120), cold =================
const MX=-120;
{ const fl=new THREE.Mesh(new THREE.PlaneGeometry(16,8),toon('#ffffff',{map:tx.morgueTile})); fl.rotation.x=-Math.PI/2; fl.position.set(MX,0.006,0.4); add(fl,{cast:false});
  const back=box(16,3.4,0.2,toon('#ffffff',{map:tx.morgueTile})); back.position.set(MX,1.7,-3.0); add(back); for(const x of [-8,8]){ const s=box(0.2,3.4,8,toon('#ffffff',{map:tx.morgueTile})); s.position.set(MX+x,1.7,0.4); add(s); }
  const ceil=box(16,0.15,8,'#b8c4cc'); ceil.position.set(MX,3.38,0.4); add(ceil,{cast:false});
  const w=box(1.4,1.2,0.05,new THREE.MeshBasicMaterial({color:'#b8d4f0'})); w.position.set(MX+2.6,2.2,-2.88); add(w,{cast:false}); const wf=rbox(1.55,1.35,0.1,'#6a7a88',0.02); wf.position.set(MX+2.6,2.2,-2.9); add(wf); for(const dx of [-0.35,0,0.35]){ const b=box(0.04,1.2,0.06,'#4a5560'); b.position.set(MX+2.6+dx,2.2,-2.84); add(b); }
  // slab table + covered body
  const top=rbox(2.0,0.1,0.85,'#a8b4bc',0.03); top.position.set(MX+0.7,0.86,-1.15); add(top); for(const dx of [-0.8,0.8]){ const l=box(0.12,0.82,0.6,'#7a8690'); l.position.set(MX+0.7+dx,0.41,-1.15); add(l); }
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(0.24,1.2,6,12),toon('#eef0f2')); body.rotation.z=Math.PI/2; body.scale.set(1,1,0.75); body.position.set(MX+0.7,1.06,-1.15); add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.2,14,10),toon('#eef0f2')); head.position.set(MX+1.52,1.08,-1.15); add(head);
  const tagT=plane(textTex('№ 7',{w:256,h:140,bg:'#f3e6c8',size:90}),0.14,0.08); tagT.position.set(MX-0.35,0.98,-0.85); tagT.rotation.y=0.3; add(tagT,{cast:false});
  // shelves with jars, instrument tray, bucket
  for(const y of [1.3,1.9]){ const sh=box(2.4,0.05,0.3,'#7a6a5a'); sh.position.set(MX-2.6,y,-2.75); add(sh); for(let i=0;i<7;i++){ const j=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.2+rnd()*0.1,10),toon(['#bcd8c0','#d8d0a0','#c0c8e0'][i%3])); j.position.set(MX-3.6+i*0.33,y+0.13,-2.75); add(j); } }
  const tray=rbox(0.5,0.04,0.32,'#c0c8d0',0.01); tray.position.set(MX-1.0,0.95,-2.2); add(tray); stool(MX-1.0,-2.2,0.92,'#6a7680');
  const bucket=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.13,0.3,14),toon('#8a96a0')); put(bucket,MX+2.2,0.15,-2.3); stool(MX-5.6,-2.4,0.55,'#6a7680');
}
const morgueLamp=gasLamp(MX+0.7,2.9,-1.2,true,true); const scalpel=new THREE.Group(); { const bl=box(0.015,0.06,0.005,'#e8eef2'); bl.position.y=0.06; scalpel.add(bl); const hd=box(0.02,0.08,0.012,'#3a3230'); scalpel.add(hd); add(scalpel); }

// ================= LOCATION E: the asylum cell at night (x≈-160) =================
const AX=-160; const ASYF={m:null,o:[]};
{ const wallM=toon('#ffffff',{map:tex.brick}); ASYF.m=wallM;
  // outer wall with a barred window opening (gap x: -0.55..0.55, y: 0.95..2.15)
  const parts=[[-3.3,1.9,4.4,3.8],[3.3,1.9,4.4,3.8],[0,0.475,1.1,0.95],[0,3.0,1.1,1.7]]; for(const [x,y,w,h] of parts){ const m=box(w,h,0.4,wallM); m.position.set(AX+x,y,0); add(m); }
  for(const dx of [-0.34,0,0.34]){ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,1.2,8),toon('#2a2a30')); b.position.set(AX+dx,1.55,0.12); add(b); ASYF.o.push(b); }
  const sill=box(1.3,0.08,0.5,'#8d7f70'); sill.position.set(AX,0.93,0.05); add(sill); ASYF.o.push(sill);
  const pl=plane(textTex(['ЛІКАРНЯ','ДЛЯ БОЖЕВІЛЬНИХ'],{w:1024,h:400,bg:'#d8cdb4',size:140}),1.05,0.41); pl.position.set(AX,2.5,0.21); add(pl,{cast:false}); ASYF.o.push(pl);
  // cell inside (z -3..0)
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(6,4),toon('#ffffff',{map:tex.boards})); fl.rotation.x=-Math.PI/2; fl.position.set(AX,0.006,-1.6); add(fl,{cast:false});
  const back=box(6,3.4,0.2,toon('#ffffff',{map:tex.plaster})); back.position.set(AX,1.7,-3.2); add(back); for(const x of [-3,3]){ const s=box(0.2,3.4,3.4,toon('#ffffff',{map:tex.plaster})); s.position.set(AX+x,1.7,-1.5); add(s); }
  const ceil=box(6,0.15,3.6,'#cbbfa8'); ceil.position.set(AX,3.38,-1.5); add(ceil,{cast:false});
  bed(AX-0.15,-2.15,Math.PI/2); const tb=rbox(0.6,0.05,0.45,'#7a5234'); tb.position.set(AX+1.25,0.72,-2.6); add(tb); for(const [a,b] of [[-0.25,-0.18],[0.25,-0.18],[-0.25,0.18],[0.25,0.18]]){ const l=box(0.04,0.72,0.04,'#7a5234'); l.position.set(AX+1.25+a,0.36,-2.6+b); add(l); }
  const cnd=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.16,10),toon('#f4efe2')); cnd.position.set(AX+1.42,0.83,-2.65); add(cnd);
  frame(AX-1.6,2.0,-3.08,0.5,0.4,'#8a9aa8'); }
const candleFlame=new THREE.Mesh(new THREE.SphereGeometry(0.025,8,6),new THREE.MeshBasicMaterial({color:new THREE.Color('#ffd27a').multiplyScalar(6)})); candleFlame.scale.set(1,1.8,1); candleFlame.position.set(AX+1.42,0.94,-2.65); add(candleFlame,{cast:false});
const candleL=new THREE.PointLight('#ff9a3c',0,6,1.5); candleL.position.set(AX+1.42,1.0,-2.4); scene.add(candleL);
const moon=sprite(moonTex,7); moon.position.set(AX-14,16,-40);
const bandage=new THREE.Mesh(new THREE.SphereGeometry(0.06,12,8),toon('#f6f1e6')); bandage.scale.set(1.1,1.3,0.6); add(bandage,{cast:false});

// ============ actors ============
const getJ=async p=>(await fetch('/'+p)).json();
const SPECS={D:'specs/doctor.json',C:'specs/chief.json',Fr:'specs/friend.json',M:'specs/mother.json',Mw:'specs/midwife.json',Pr:'specs/priest.json',H:'specs/teacher.json',
  G:'specs/granny.json',Gi:'specs/girl.json',Wf:'specs/wife.json',Sa:'specs/saint.json'};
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

// ---- take-by-take staging ----
// each actor: {k, F, z, pose(f)->p, ac (acting), floor?, shadow?}
const STAGE={};
// 1. STREET HOOK: mother in labour on the bench, by choice
{ const k='M', A=ACT.M.A, x=1.95;
  const ac=acting([[0,'scared'],[40,'sad'],[100,'smug']],2);
  const pain=sitP(k,-1,x,0.44,{lean:0.3,tilt:0.2,hl:[0.14,-A*0.55],hr:[0.06,-A*0.62]});
  const pain2=sitP(k,-1,x,0.44,{lean:0.38,tilt:0.28,hl:[0.12,-A*0.5],hr:[0.08,-A*0.58],sq:0.97});
  const point=sitP(k,-1,x,0.44,{lean:0.02,tilt:-0.05,hl:[0.34,0.08],hr:[0.06,-A*0.6]});
  const nod=sitP(k,-1,x,0.44,{lean:-0.06,tilt:-0.2,hl:[0.1,-A*0.6],hr:[-0.02,-A*0.62]});
  const K=keys([[0,pain],[20,pain2,'io'],[40,pain],[64,point,'out'],[92,point],[104,nod,'out'],[116,sitP(k,-1,x,0.44,{lean:0.0,tilt:-0.08,hl:[0.1,-A*0.6],hr:[-0.02,-A*0.62]})],[134,nod,'io']]);
  STAGE.street=[{k,F:-1,z:-1.98,pose:K,ac,shadow:false}]; }
// 2. DOORS: chief by ward 1, midwife by ward 2
{ const Cp=ACT.C.P, Ac=ACT.C.A, Am=ACT.Mw.A;
  const c0=st('C',-1,CX+0.55,{lean:-0.06,tilt:-0.12,hl:[-0.1,-Ac*0.75],hr:[-0.14,-Ac*0.7]}), c1=st('C',-1,CX+0.55,{lean:-0.1,tilt:-0.2,hl:[-0.1,-Ac*0.75],hr:[-0.14,-Ac*0.7],sq:1.02});
  const KC=keys([[134,c0],[225,c0],[238,c1,'out'],[386,c1]]);
  const m0=st('Mw',-1,CX+5.45,{lean:0.04}), m1=st('Mw',-1,CX+5.45,{lean:0.0,tilt:-0.15,hl:[0.12,Am*0.85]}), m2=st('Mw',-1,CX+5.45,{lean:0.0,tilt:-0.1,hl:[0.16,Am*0.7]});
  const KM=keys([[134,m0],[306,m0],[318,m1,'out'],[328,m2,'io'],[338,m1,'io'],[350,m0,'io'],[386,m0]]);
  STAGE.doors=[{k:'C',F:-1,z:-1.75,pose:KC,ac:acting([[134,'neutral'],[228,'smug']],4)},{k:'Mw',F:-1,z:-1.75,pose:KM,ac:acting([[134,'neutral'],[302,'happy']],5)}]; }
// 3. CROWD: the whole of Vienna knows (staggered reactions)
{ const L=[['G',1,13.7,-0.45,392],['H',1,14.4,-0.85,397],['Gi',-1,15.4,-0.4,402],['Wf',-1,16.1,-0.85,407],['Sa',-1,16.8,-0.45,412]];
  STAGE.crowd=L.map(([k,F,x,z,t],i)=>{ const A=ACT[k].A; const a=st(k,F,x,{lean:0.18,tilt:0.1,hl:[0.12,-A*0.7]}), b=st(k,F,x,{lean:-0.05,tilt:-0.12,hl:[0.22,-A*0.2],hr:[0.05,-A*0.6]});
    return {k,F,z,pose:keys([[386,a],[t,a],[t+8,b,'out'],[445,b]]),ac:acting([[386,'neutral'],[t+2,i%2?'scared':'surprised']],7+i)}; }); }
// 4. WARD: the young doctor searches; the priest with the bell passes both wards
{ const A=ACT.D.A, P=ACT.D.P;
  const look=st('D',1,WX-3.6,{lean:0.18,tilt:0.08,hl:[0.22,0.2],hr:[-0.04,-A*0.85]});
  const wk=walker(P,ACT.D.M,466,520,WX-3.6,WX-1.9,22,{lean:0.2,swing:0.3});
  const peer=st('D',1,WX-1.9,{lean:0.32,tilt:0.18,hl:[0.26,0.05],hr:[-0.04,-A*0.85],sq:0.97});
  const wk2=walker(P,ACT.D.M,540,575,WX-1.9,WX-0.9,22,{lean:0.12,swing:0.6});
  const turn=st('D',-1,WX-0.9,{lean:0.05,tilt:-0.1,hl:[0.12,-A*0.85],hr:[-0.06,-A*0.8]});
  const fist=st('D',-1,WX-0.9,{lean:0.12,tilt:0.12,hl:[0.1,-0.05],hr:[-0.06,-A*0.8],sq:0.97});
  const K=keys([[445,look],[466,look]]), KP=keys([[520,peer],[528,peer,'out'],[540,peer]]), KT=keys([[575,turn],[612,turn],[620,fist,'out'],[652,fist]]);
  const pose=f=>{ if(f<466) return {F:1,p:K(f)}; if(f<520) return {F:1,p:{...wk(f),handL:[wk(f).handL[0]+0.15,wk(f).handL[1]+0.42]}}; if(f<540) return {F:1,p:blend(f=>({...wk(f),handL:[wk(f).handL[0]+0.15,wk(f).handL[1]+0.42]}),KP,518,526)(f)};
    if(f<575) return {F:1,p:wk2(f)}; return {F:-1,p:KT(f)}; };
  const pw=walker(ACT.Pr.P,ACT.Pr.M,556,652,WX-4.8,WX+3.4,26,{lean:0.04,swing:0.2,bob:0.012});
  const pp=f=>{ const p=wk_(f); return p; }; const wk_=f=>{ const p=pw(f); const sh=[p.hip[0]+0.03,p.hip[1]+ACT.Pr.P.LT*0.84]; p.handL=[sh[0]+0.24,sh[1]-0.02+0.05*Math.sin(f*0.9)]; return p; };
  STAGE.ward=[{k:'D',F:1,z:-0.35,pose,ac:acting([[445,'neutral'],[500,'surprised'],[545,'sad'],[612,'angry']],1)},
              {k:'Pr',F:1,z:-1.05,pose:pp,ac:acting([[445,'neutral']],9),prop:'bell'}]; }
// 5. MORGUE: the friend cuts his finger and burns out; the hero runs in
{ const A=ACT.Fr.A, P=ACT.Fr.P, x=MX-0.75;
  const work=st('Fr',1,x,{lean:0.3,tilt:0.15,hl:[0.3,-0.12],hr:[0.24,-0.14]}), work2=st('Fr',1,x,{lean:0.33,tilt:0.18,hl:[0.33,-0.16],hr:[0.25,-0.12]});
  const ouch=st('Fr',1,x-0.05,{lean:-0.12,tilt:-0.2,hl:[0.12,A*0.5],hr:[0.2,A*0.3],sq:1.05});
  const shake=st('Fr',1,x-0.08,{lean:-0.05,tilt:-0.1,hl:[0.2,0.12],hr:[0.16,0.1]});
  const sway=st('Fr',1,x-0.1,{lean:-0.22,tilt:-0.3,hl:[0.1,-A*0.6],hr:[-0.1,-A*0.6],sq:0.96});
  const flat=mk(P,1,{x:x-0.5,hipY:0.12,lean:-1.42,tilt:-0.2,fl:[0.5,0.04,0.3],fr:[0.44,0.04,0.2],hl:[0.05,-0.38],hr:[-0.05,0.36]});
  const K=keys([[652,work],[664,work2,'io'],[676,work,'io'],[683,ouch,'out',{hop:0.09}],[694,shake,'io'],[704,shake],[732,sway,'io'],[742,sway],[752,flat,'in'],[790,flat]]);
  const hw=walker(ACT.D.P,ACT.D.M,748,778,-(MX+3.4),-(MX+0.9),18,{lean:0.25});
  const hstop=st('D',-1,MX+0.9,{lean:0.2,tilt:0.15,hl:[0.25,-0.2],hr:[0.15,-0.25],sq:0.95});
  STAGE.morgue=[{k:'Fr',F:1,z:-0.6,pose:K,ac:acting([[652,'happy'],[681,'scared'],[722,'sad']],3),prop:'scalpel',shadowUntil:744},
                {k:'D',F:-1,z:-0.25,pose:f=>f<778?hw(Math.max(f,748)):hstop,ac:acting([[652,'neutral'],[762,'scared']],1),from:748}]; }
// 6. WALK: from the dead straight to the births, unwashed
{ const P=ACT.C.P, A=ACT.C.A; const wk=walker(P,ACT.C.M,790,858,CX-5.0,CX-1.3,24,{lean:0.06,swing:0.5});
  const wipe=f=>{ const p=wk(f); const sh=[p.hip[0]+0.03,p.hip[1]+P.LT*0.84]; p.handL=[sh[0]+0.16+0.03*Math.sin(f*0.5),sh[1]-A*0.62]; p.handR=[sh[0]+0.12-0.03*Math.sin(f*0.5),sh[1]-A*0.66]; return p; };
  const show=st('C',1,CX-1.3,{lean:-0.04,tilt:-0.15,hl:[0.26,-A*0.42],hr:[0.2,-A*0.46]}), show2=st('C',1,CX-1.3,{lean:-0.06,tilt:-0.2,hl:[0.28,-A*0.36],hr:[0.22,-A*0.4]});
  const K=keys([[858,wipe(858)],[868,show,'out'],[909,show2,'io']]);
  STAGE.walk=[{k:'C',F:1,z:-1.45,pose:f=>f<858?wipe(f):K(f),ac:acting([[790,'smug']],4),prop:'dirty'}]; }
// 7. BASIN: chlorine basin, deaths fall to 1 in 100, the gentlemen take offence, the basin goes
{ const P=ACT.D.P, A=ACT.D.A; const hw=walker(P,ACT.D.M,909,944,-(CX+3.0),-(CX+1.05),22,{lean:0.08,swing:0});
  const carry=p=>{ const sh=[p.hip[0]+Math.sin(p.lean)*P.LT*0.84,p.hip[1]+Math.cos(p.lean)*P.LT*0.84]; p.handL=[sh[0]+0.25,sh[1]-0.22]; p.handR=[sh[0]+0.2,sh[1]-0.24]; return p; };
  const place=st('D',-1,CX+1.05,{lean:0.38,tilt:0.15,hl:[0.33,-0.34],hr:[0.26,-0.36],sq:0.97});
  const proud=st('D',-1,CX+1.05,{lean:-0.08,tilt:-0.15,hl:[-0.08,-A*0.6],hr:[-0.1,-A*0.62]});
  const look=st('D',-1,CX+1.05,{lean:-0.12,tilt:-0.32,hl:[0.06,-A*0.85],hr:[-0.04,-A*0.85]});
  const shocked=st('D',-1,CX+1.15,{lean:-0.1,tilt:-0.08,hl:[0.15,A*0.35],hr:[0.1,A*0.3],sq:1.04});
  const sad=st('D',-1,CX+1.15,{lean:0.15,tilt:0.2,hl:[0.1,-A*0.9],hr:[-0.04,-A*0.9],sq:0.97});
  const KD=keys([[944,carry(hw(944))],[954,place,'out'],[968,proud,'io'],[990,look,'io'],[1050,look],[1062,proud,'io'],[1176,proud],[1184,shocked,'out'],[1196,sad,'io'],[1204,sad]]);
  const PC=ACT.C.P, Ac=ACT.C.A; const cw=walker(PC,ACT.C.M,1050,1080,CX-3.6,CX-1.05,22,{lean:0.04});
  const huff=st('C',1,CX-1.05,{lean:-0.12,tilt:-0.22,hl:[-0.1,-Ac*0.7],hr:[-0.14,-Ac*0.66],sq:1.03});
  const hands=st('C',1,CX-0.95,{lean:-0.16,tilt:-0.25,hl:[0.25,Ac*0.45],hr:[0.2,Ac*0.5]}), hands2=st('C',1,CX-0.95,{lean:-0.18,tilt:-0.3,hl:[0.28,Ac*0.55],hr:[0.22,Ac*0.6]});
  const KC=keys([[1080,huff],[1100,huff],[1110,hands,'out'],[1150,hands2,'io'],[1165,huff,'io'],[1204,huff]]);
  const PH=ACT.H.P; const hwk=walker(PH,ACT.H.M,1048,1082,CX-4.2,CX-1.75,22,{lean:0.04});
  const grab=st('H',1,CX-0.1,{lean:0.4,tilt:0.1,hl:[0.3,-0.34],hr:[0.24,-0.36],sq:0.96});
  const hcar=walker(PH,ACT.H.M,1182,1204,-(CX-0.1),-(CX-2.2),18,{lean:0.15,swing:0});
  const KH=keys([[1082,st('H',1,CX-1.75,{lean:-0.08,tilt:-0.2,hl:[-0.1,-ACT.H.A*0.7],hr:[-0.1,-ACT.H.A*0.7]})],[1160,st('H',1,CX-1.75,{lean:-0.08,tilt:-0.2,hl:[-0.1,-ACT.H.A*0.7],hr:[-0.1,-ACT.H.A*0.7]})],[1170,st('H',1,CX-0.6),'io'],[1178,grab,'out'],[1182,grab]]);
  const carryH=p=>{ const sh=[p.hip[0]+Math.sin(p.lean)*PH.LT*0.84,p.hip[1]+Math.cos(p.lean)*PH.LT*0.84]; p.handL=[sh[0]+0.24,sh[1]-0.22]; p.handR=[sh[0]+0.2,sh[1]-0.24]; return p; };
  STAGE.basin=[{k:'D',F:-1,z:-1.55,pose:f=>f<944?carry(hw(f)):KD(f),ac:acting([[909,'neutral'],[962,'happy'],[1030,'smug'],[1074,'surprised'],[1180,'sad']],1),prop:'basinD'},
    {k:'C',F:1,z:-1.5,pose:f=>f<1080?cw(Math.max(f,1050)):KC(f),ac:acting([[909,'neutral'],[1072,'angry'],[1104,'smug']],4),from:1050,prop:'dirty',steam:[1074,1100]},
    {k:'H',F:1,z:-1.3,pose:f=>{ if(f<1082) return hwk(Math.max(f,1048)); if(f<1182) return KH(f); return {F:-1,p:carryH(hcar(f))}; },ac:acting([[909,'neutral'],[1076,'angry'],[1160,'smug']],6),from:1048,prop:'basinH',steam:[1078,1104]}]; }
// 8. OUT: thrown out after the basin; the basin lands on his head; what was on the hands?
{ const P=ACT.D.P, A=ACT.D.A; const p0=[0.2,1.0], p1=[1.15,0.14];
  const fly=f=>{ const t=clamp((f-1206)/12,0,1); const x=lerp(p0[0],p1[0],t), y=lerp(p0[1],p1[1],t)+0.55*Math.sin(Math.PI*t);
    return mk(P,1,{x,hipY:y,lean:-0.55+0.3*t,tilt:-0.3,hl:[-0.05,A*0.85],hr:[-0.15,A*0.75],fl:[-0.25,y-0.45,0.5],fr:[-0.35,y-0.35,0.3]}); };
  const sitG=(o={})=>mk(P,1,{x:1.15,hipY:0.16,lean:0.12,fl:[0.46,0,0.25],fr:[0.38,0,0.1],...o});
  const land=sitG({lean:-0.1,tilt:-0.25,hl:[0.15,0.1],hr:[-0.1,0.05],sq:0.9});
  const dazed=sitG({lean:0.08,tilt:0.15,hl:[0.12,-0.35],hr:[-0.06,-0.36]});
  const lift=sitG({lean:0.0,tilt:-0.05,hl:[0.12,A*0.62],hr:[0.06,A*0.6]});
  const look=sitG({lean:0.22,tilt:0.2,hl:[0.28,-0.02],hr:[0.22,-0.05]}), look2=sitG({lean:0.26,tilt:0.25,hl:[0.3,0.0],hr:[0.24,-0.02]});
  const fear=sitG({lean:-0.15,tilt:-0.15,hl:[0.3,0.08],hr:[0.25,0.05],sq:1.03});
  const K=keys([[1218,land],[1228,dazed,'io'],[1238,dazed],[1250,lift,'out'],[1256,look,'io'],[1290,look2,'io'],[1336,look2],[1344,fear,'out'],[1368,fear]]);
  STAGE.out=[{k:'D',F:1,zf:f=>lerp(-2.25,-1.25,sstep(1206,1218,f)),pose:f=>f<1218?fly(Math.max(f,1206)):K(f),ac:acting([[1204,'scared'],[1226,'sad'],[1262,'surprised'],[1342,'scared']],1),from:1206}]; }
// 9. ASYLUM: Semmelweis on the cell bed, the bandaged hand; the basin on the table
{ const P=ACT.D.P, A=ACT.D.A, x=AX-0.15;
  const sit=sitP('D',1,x,0.6,{lean:0.18,tilt:0.15,hl:[0.12,-0.36],hr:[0.06,-0.38]});
  const hand=sitP('D',1,x,0.6,{lean:0.24,tilt:0.22,hl:[0.12,-0.36],hr:[0.26,-0.02]}), hand2=sitP('D',1,x,0.6,{lean:0.26,tilt:0.25,hl:[0.12,-0.36],hr:[0.27,0.0]});
  const rest=sitP('D',1,x,0.6,{lean:0.1,tilt:0.3,hl:[0.12,-0.36],hr:[0.1,-0.3],sq:0.97});
  const K=keys([[1368,sit],[1440,sit],[1454,hand,'io'],[1520,hand2,'io'],[1540,rest,'io'],[1584,rest]]);
  STAGE.asylum=[{k:'D',F:1,z:-1.62,pose:K,ac:acting([[1368,'sad'],[1452,'neutral'],[1500,'sad']],1),prop:'bandage',shadow:false}]; }

// ============ camera: keys per take -> PCHIP -> gaussian smoothing -> roll ============
// [frame, tx,ty,tz, az,el,dist,fov, apt]   (eye level: el +2..+9, target 0.8-1.3 m; apt = DOF strength)
const CK={
  street:[[0,1.75,0.78,-1.95,26,6,2.7,64,5],[40,1.85,0.8,-1.95,20,5,2.15,62,5],[70,0.9,1.35,-2.3,26,4,3.5,66,4],[92,0.8,1.38,-2.3,24,4,3.4,66,4],[106,1.85,0.85,-1.95,16,5,1.85,60,6],[134,1.2,1.1,-2.3,10,4,2.4,62,5]],
  doors:[[134,CX+2.2,1.45,-2.2,4,4,5.8,70,3],[187,CX+2.0,1.5,-2.2,14,4,5.5,70,3],[224,CX+0.35,1.45,-2.05,22,4,3.0,66,5],[262,CX+0.25,1.75,-2.15,18,3,2.8,64,5],[296,CX+0.4,1.6,-2.1,24,4,3.0,66,5],
    [312,CX+5.05,1.4,-2.05,26,4,2.9,66,5],[344,CX+4.95,1.75,-2.1,20,3,2.75,64,5],[386,CX+4.85,1.65,-2.1,28,4,2.9,64,5]],
  crowd:[[386,14.0,1.0,-0.7,16,5,3.1,66,5],[415,15.0,1.05,-0.7,22,5,3.0,66,5],[438,15.9,1.05,-0.7,28,5,3.0,66,5],[445,16.1,1.4,-0.7,30,3,3.0,66,5]],
  ward:[[445,WX-3.4,1.05,-0.35,14,5,1.95,60,6],[470,WX-3.0,1.0,-0.4,22,5,2.4,62,6],[502,WX-1.3,0.78,-2.3,18,11,1.25,54,7],[515,WX-1.25,0.78,-2.3,14,11,1.15,54,7],[526,WX+1.25,0.78,-2.3,-12,11,1.2,54,7],
    [540,WX+0.2,0.95,-1.4,22,7,4.4,70,4],[565,WX-1.0,1.0,-1.2,12,6,4.1,70,4],[590,WX-2.3,1.0,-0.8,18,5,3.3,66,5],[625,WX+0.6,1.0,-0.8,24,5,3.3,66,5],[652,WX+1.6,1.05,-0.8,28,5,3.3,66,5]],
  morgue:[[652,MX-0.5,1.0,-0.65,18,5,2.1,62,6],[680,MX-0.6,1.0,-0.65,24,5,1.85,60,6],[702,MX+0.3,0.95,-0.9,22,7,2.6,64,5],[724,MX-0.5,0.95,-0.7,18,5,2.2,62,6],[752,MX-0.3,0.7,-0.6,26,9,2.6,64,5],[790,MX+0.2,0.8,-0.5,22,8,3.0,64,5]],
  walk:[[790,CX-4.8,1.05,-1.45,26,5,2.6,64,5],[830,CX-2.9,1.1,-1.5,22,5,2.8,64,5],[852,CX-1.3,1.25,-1.7,18,4,3.0,64,5],[868,CX-1.05,0.82,-1.4,20,6,1.25,54,7],[909,CX-1.0,0.84,-1.4,26,6,1.05,54,7]],
  basin:[[909,CX+1.6,1.05,-1.6,24,5,2.6,64,5],[944,CX+0.9,1.0,-1.7,20,5,2.3,62,5],[958,CX+0.5,0.95,-1.95,-22,10,1.2,54,7],[975,CX+0.5,0.98,-1.95,-14,9,1.35,54,7],
    [995,CX+0.0,2.35,-2.2,14,1,2.4,60,5],[1045,CX-0.2,2.4,-2.2,20,1,2.2,60,5],[1068,CX-0.3,1.1,-1.6,16,5,3.8,68,4],[1100,CX-0.6,1.15,-1.55,20,5,3.4,66,4],
    [1112,CX-0.85,1.15,-1.5,22,5,2.0,60,6],[1150,CX-0.8,1.15,-1.5,26,5,1.85,60,6],[1172,CX+0.1,1.05,-1.6,20,5,2.8,64,5],[1204,CX-1.0,1.0,-1.5,24,5,3.0,64,5]],
  out:[[1204,0.45,1.3,-2.0,20,5,3.9,68,4],[1232,0.95,0.75,-1.4,22,7,2.5,64,5],[1262,1.3,0.62,-1.3,18,9,1.3,56,7],[1288,1.35,0.66,-1.3,22,9,1.25,56,7],[1306,0.3,3.6,-2.3,14,2,2.4,60,4],
    [1328,0.15,4.2,-2.4,18,1,2.2,60,4],[1342,1.35,0.7,-1.3,20,8,1.4,56,6],[1368,1.35,0.72,-1.25,18,8,0.9,56,6]],
  asylum:[[1368,AX-0.05,1.7,0.2,8,3,3.0,62,4],[1405,AX-0.1,1.85,0.2,12,3,2.8,62,4],[1428,AX-0.05,1.8,0.2,6,2,2.5,62,4],[1448,AX+0.0,1.45,-1.2,10,3,2.3,62,5],
    [1470,AX+0.02,1.0,-1.7,16,6,1.3,58,7],[1520,AX+0.02,1.0,-1.7,22,6,1.15,56,7],[1550,AX+0.35,1.0,-2.2,6,5,2.6,62,6],[1584,AX+0.4,1.05,-2.25,2,6,3.0,64,5]],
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
const LP={
  street:{sun:'#ffc890',si:3.2,dir:[-0.72,0.42,0.55],sky:'#9cc0ff',gr:'#7a5a3a',hi:1.6,fog:'#e9cfae',fn:[16,75],card:[0.5,'#8a7e70'],lamps:6,bg:null,skyV:true,sr:7},
  doors:{sun:'#ffe2b8',si:0.9,dir:[-0.4,0.75,0.5],sky:'#ffe2b8',gr:'#4a3a2a',hi:1.6,fog:'#e9dcc4',fn:[9,32],card:[0.48,'#8a7a66'],lamps:10,skyV:false,sr:8},
  crowd:{sun:'#ffc890',si:3.2,dir:[-0.72,0.42,0.55],sky:'#9cc0ff',gr:'#7a5a3a',hi:1.6,fog:'#e9cfae',fn:[16,75],card:[0.5,'#8a7e70'],lamps:6,skyV:true,sr:7},
  ward:{sun:'#fff0d8',si:1.2,dir:[-0.3,0.8,0.5],sky:'#fff0d8',gr:'#5a4a3a',hi:1.7,fog:'#ece2cc',fn:[9,32],card:[0.5,'#8a8070'],lamps:7,skyV:false,sr:8},
  morgue:{sun:'#bcd0ff',si:1.4,dir:[0.3,0.8,0.5],sky:'#a8bce0',gr:'#1e2a3e',hi:1.6,fog:'#a6b4c8',fn:[8,30],card:[0.42,'#7a8496'],lamps:3,skyV:false,sr:7},
  walk:{sun:'#ffe2b8',si:0.9,dir:[-0.4,0.75,0.5],sky:'#ffe2b8',gr:'#4a3a2a',hi:1.6,fog:'#e9dcc4',fn:[9,32],card:[0.48,'#8a7a66'],lamps:10,skyV:false,sr:8},
  basin:{sun:'#ffe2b8',si:0.9,dir:[-0.4,0.75,0.5],sky:'#ffe2b8',gr:'#4a3a2a',hi:1.6,fog:'#e9dcc4',fn:[9,32],card:[0.48,'#8a7a66'],lamps:10,skyV:false,sr:8},
  out:{sun:'#ffb070',si:3.0,dir:[-0.75,0.36,0.55],sky:'#90b0e8',gr:'#6a4a34',hi:1.5,fog:'#e6c4a4',fn:[16,75],card:[0.5,'#8a7a6c'],lamps:7,skyV:true,sr:7},
  asylum:{sun:'#9fb4ff',si:1.3,dir:[0.5,0.6,0.6],sky:'#7a8cc4',gr:'#1a2140',hi:2.2,fog:'#26324e',fn:[8,40],card:[0.36,'#7a86a8'],lamps:0,bg:'#1d2644',skyV:false,sr:7},
};
let curLP=null;
function applyLight(id){ if(curLP===id) return; curLP=id; const L=LP[id]; S.sun.color.set(L.sun); S.sun.intensity=L.si; S.sunDir.set(...L.dir).normalize();
  hemi.color.set(L.sky); hemi.groundColor.set(L.gr); hemi.intensity=L.hi; scene.fog.color.set(L.fog); scene.fog.near=L.fn[0]; scene.fog.far=L.fn[1];
  sky.visible=L.skyV; scene.background=L.bg?new THREE.Color(L.bg):null; for(const k in ACT){ ACT[k].card.material.emissiveIntensity=L.card[0]; ACT[k].card.material.color.set(L.card[1]); }
  const sc=S.sun.shadow.camera; sc.left=-L.sr; sc.right=L.sr; sc.top=L.sr; sc.bottom=-L.sr; sc.updateProjectionMatrix(); }

// ============ transitions ============
const wipe=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tx.door,fog:false,depthTest:false})); wipe.renderOrder=999; wipe.layers.set(1); camera.add(wipe); wipe.visible=false;
function doorWipe(f){ wipe.visible=false; for(const c of WIPE_DOOR){ const d=f-c; if(d<-5||d>4) continue; const fh=2*0.3*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)), fw=fh*camera.aspect;
  wipe.scale.set(fw*1.15,fh*1.1,1); const u=d<0?1-sstep(-5,0,d+0.5):-sstep(0,4,d+0.5); wipe.position.set(u*fw*1.15,0,-0.3); wipe.visible=Math.abs(u)<0.999; } }
function whipYaw(f){ for(const c of WHIP){ const d=f-c; if(d>=-3&&d<0) return [0.12,0.3,0.55][d+3]; if(d>=0&&d<3) return -[0.55,0.3,0.12][d]; } return 0; }
// microbe cloud: from the hands (take out) into the asylum opening
const MB=[]; for(let i=0;i<46;i++){ MB.push({s:sprite(i%7===3?MICROBE_RED:MICROBE,0.1),a:rnd()*Math.PI*2,b:rnd()*1.2-0.6,r:0.4+rnd()*0.9,sp:0.6+rnd()*0.8,d:rnd()*10|0,rot:rnd()}); }
const handMB=[0,1,2,3].map(()=>sprite(MICROBE,0.07)); const redMB=sprite(MICROBE_RED,0.08);
const steams=[0,1].map(()=>sprite(steamTex,0.18)); const sweats=[0,1].map(()=>sprite(sweatTex,0.07)); const drop=sprite(dropTex,0.05); const rings=sprite(ringTex,0.22);
const stars=[0,1,2].map(()=>sprite(starTex,0.09)); const glow=sprite(glowTex,0.5);

window.META={total:TOTAL,keys:[40,104,190,262,342,415,460,512,600,690,752,880,960,1045,1120,1180,1214,1262,1320,1352,1400,1475,1560],C:0,cuts:TK.map(t=>t.f0),shots:TK.map(t=>({id:t.id,f0:t.f0,f1:t.f1}))};

// ============ per frame ============
window.renderFrame=async function(f){
  const tk=takeAt(f); applyLight(tk.id); const c=S.applyCamera(f); const cam=CAM[f];
  // hand-held drift + roll + whip pan
  camera.position.x+=0.008*Math.sin(f*0.11)+0.005*Math.sin(f*0.37); camera.position.y+=0.006*Math.sin(f*0.13+1.3);
  camera.rotateZ(ROLL[f]); camera.rotateY(whipYaw(f)); camera.updateMatrixWorld();
  S.POST.mat.uniforms.foc.value=cam[5]; S.POST.mat.uniforms.apt.value=cam[7]; doorWipe(f);
  const psi=S.yawCard(f), n=S.cardNormal(f);
  // practical lights
  const LPc=LP[tk.id]; for(const L of streetLamps) L.intensity=(tk.id==='street'||tk.id==='crowd'||tk.id==='out')?LPc.lamps:0;
  for(const L of corridorLamps) L.intensity=['doors','walk','basin'].includes(tk.id)?LPc.lamps*(1+0.04*Math.sin(f*0.7)):0;
  for(const L of wardLamps) L.intensity=tk.id==='ward'?LPc.lamps:0; morgueLamp.intensity=tk.id==='morgue'?LPc.lamps:0;
  candleL.intensity=tk.id==='asylum'?(4.5+0.5*Math.sin(f*0.9)+0.3*Math.sin(f*2.3)):0; candleFlame.scale.set(1,1.8+0.2*Math.sin(f*1.1),1); moon.visible=tk.id==='asylum';
  // reset props/fx
  for(const k in ACT) ACT[k].card.visible=false; [magn,bell,scalpel,bandage].forEach(m=>m.visible=false);
  [...handMB,redMB,...steams,...sweats,drop,rings,...stars,glow].forEach(s=>s.visible=false); MB.forEach(m=>m.s.visible=false); faceLight.intensity=0;
  { const cut=tk.id==='asylum'&&f>=1536; ASYF.m.colorWrite=!cut; ASYF.m.depthWrite=!cut; for(const o of ASYF.o) o.visible=!cut; } basin.visible=f>=909; stand.visible=true; if(tk.id==='asylum'){ basin.position.set(AX+1.1,0.75,-2.55); basin.rotation.set(0,0.3,0); } if(tk.id==='basin'&&f>=954){ basin.position.set(CX+0.55,0.79,-1.95); basin.rotation.set(0,0,0); }
  // boards / clock / year / door
  if(f<263) B1('?','#c9a23a'); else if(f<1003) B1('1 з 10','#ff6a4a'); else if(f<1040){ const t=(f-1003)/37; if(t<0.5) B1('1 з 10','#ff6a4a',sstep(0,0.5,t)); else B1('1 з 100','#8adf7a',-(1-sstep(0.5,1,t))); } else B1('1 з 100','#8adf7a');
  if(f<342) B2('?','#c9a23a'); else B2('1 з 28','#8adf7a');
  const sp=f>=1296&&f<1330?sstep(1296,1306,f)*(1-sstep(1322,1330,f)):0; const th=(f<1296?0.6:0.6+ (f-1296)*0.9*sp+ (f>=1330?30.6:0)); hosp.userData.hands[1].rotation.z=-th*12; hosp.userData.hands[0].rotation.z=-th;
  drawYear(f<1318?1847:1867);
  hosp.userData.door.rotation.y=tk.id==='out'?-1.2*sstep(1204,1208,f)*(1-0.5*sstep(1230,1260,f)):0;
  let di=0; const hero={};
  for(const a of (STAGE[tk.id]||[])){ if(a.from!=null&&f<a.from) continue; const A=ACT[a.k]; let r=a.pose(f); let F=a.F, p=r; if(r&&r.p){ F=r.F; p=r.p; }
    p=live(A.P,p,f,a.ac,a.k.length+(a.z*10|0)); const R=rig(p,A.P); const e=a.ac.emo(f); const fx=emptyFx();
    const z=a.zf?a.zf(f):a.z; const stt={F,cx:R.hip[0],z};
    if(a.k==='D'&&tk.id==='out'&&f>=1218&&f<1232) fx.dust.push(...[0,1,2,3].map(i=>({p:[R.hip[0]-0.25+i*0.18,0.05+0.08*((f-1218)/14)],r:0.07+0.06*((f-1218)/14),i,a:1-(f-1218)/14})));
    if(a.k==='Fr'&&f>=750&&f<766) fx.dust.push(...[0,1,2].map(i=>({p:[R.hip[0]-0.2+i*0.25,0.05+0.06*((f-750)/16)],r:0.06+0.06*((f-750)/16),i,a:1-(f-750)/16})));
    if(a.k==='Fr'&&f>=682&&f<692){ fx.catch=(f-682)/10; fx.catchP=[R.handL[0],R.handL[1]]; }
    A.man.draw(f,R,null,null,e.w,e.blink,fx,R.hip[0]);
    S.placeCard(A.card,stt,f); A.card.visible=true;
    if(a.shadow!==false&&!(a.shadowUntil&&f>a.shadowUntil)){ S.footShadows(di,stt,p,f); di+=2; }
    const W=q=>S.cardW(stt,f,q); const off=(v,k=0.12)=>[v[0]+n[0]*k,v[1],v[2]+n[2]*k];
    if(a.k==='D') hero.head=W(R.head);
    // props
    if(a.prop==='bell'){ const h=off(W(R.handL),0.1); bell.visible=true; bell.position.set(h[0],h[1]-0.08,h[2]); bell.rotation.set(0,psi,0.5*Math.sin(f*0.9));
      if(f>=596&&f<640){ rings.visible=true; rings.position.set(h[0]+0.16,h[1]+0.02,h[2]); const s=0.18+0.06*Math.sin(f*0.9); rings.scale.set(s,s,1); } }
    if(a.k==='D'&&tk.id==='ward'&&f<540){ const h=off(W(R.handL),0.13); magn.visible=true; magn.position.set(h[0],h[1]+0.13,h[2]); magn.rotation.set(0,psi,0); }
    if(a.prop==='scalpel'&&f<744){ const h=off(W(R.handL),0.1); scalpel.visible=true; scalpel.position.copy(new THREE.Vector3(...h)); scalpel.rotation.set(0,psi,F*(f<682?-1.1:0.6)); }
    if(a.k==='Fr'&&f>=684&&f<712){ const h=off(W(R.handL),0.14); const t=(f-684)/28; drop.visible=true; drop.position.set(h[0],h[1]-0.05-t*0.5,h[2]); }
    if(a.k==='Fr'&&f>=724&&f<752){ sweats.forEach((s,i)=>{ const h=off(W([R.head[0]+(i?0.22:-0.2),R.head[1]+0.12-((f-724+i*9)%18)/60]),0.05); s.visible=true; s.position.set(...h); }); }
    if(a.prop==='dirty'&&(tk.id==='walk'?f>=804:f>=1100)){ [R.handL,R.handR].forEach((hh,i)=>{ for(let j=0;j<2;j++){ const s=handMB[i*2+j]; const h=off(W([hh[0]+(j?0.06:-0.05),hh[1]+(j?0.05:-0.02)]),0.15); s.visible=true; s.position.set(h[0],h[1]+0.01*Math.sin(f*0.4+i+j),h[2]); const k=tk.id==='walk'&&f>=862?0.1:0.065; s.scale.set(k,k,1); s.material.rotation=0.3*Math.sin(f*0.2+i*2+j); } }); }
    if(a.steam&&f>=a.steam[0]&&f<a.steam[1]){ const s=steams[a.k==='C'?0:1]; const t=(f-a.steam[0])/(a.steam[1]-a.steam[0]); const h=off(W([R.head[0]+0.12,R.head[1]+0.3+t*0.25]),0.05); s.visible=true; s.position.set(...h); const k=0.14+0.1*Math.sin(t*Math.PI); s.scale.set(k,k,1); }
    if(a.prop==='basinD'&&f<954){ const h1=W(R.handL),h2=W(R.handR); basin.position.set((h1[0]+h2[0])/2+n[0]*0.2,(h1[1]+h2[1])/2-0.12,(h1[2]+h2[2])/2+n[2]*0.2); basin.rotation.set(0,psi,0); }
    if(a.prop==='basinH'&&f>=1178){ const h1=W(R.handL),h2=W(R.handR); basin.position.set((h1[0]+h2[0])/2+n[0]*0.2,(h1[1]+h2[1])/2-0.12,(h1[2]+h2[2])/2+n[2]*0.2); basin.rotation.set(0,psi,0); }
    if(a.prop==='bandage'){ const h=off(W(R.handR),0.08); bandage.visible=true; bandage.position.set(...h); bandage.rotation.set(0,psi,0);
      if(f>=1462){ redMB.visible=true; const pulse=f>=1500?1+0.25*Math.sin(f*0.35):1; const k=0.075*sstep(1462,1474,f)*pulse; redMB.scale.set(k,k,1); redMB.position.set(h[0]+n[0]*0.04,h[1]+0.03,h[2]+n[2]*0.04);
        glow.visible=true; glow.material.color.set('#ff6a4a'); const g2=0.16*sstep(1462,1480,f)*pulse; glow.scale.set(g2,g2,1); glow.position.copy(redMB.position); } }
    if(a.k==='D'&&tk.id==='out'){ // basin: flies after him and lands on his head; he lifts it off; the hands; the microbes
      if(f>=1210&&f<1226){ const t=(f-1210)/16; basin.position.set(lerp(0.2,1.15+0.02,t),lerp(1.1,1.62,t)+0.6*Math.sin(Math.PI*t),lerp(-2.3,-1.2,t)); basin.rotation.set(Math.PI*t*1.2,psi,0.4*t); }
      else if(f>=1226){ const hd=W([R.head[0],R.head[1]+0.06]); const lift=sstep(1238,1250,f); const hl=W(R.handL); const side=sstep(1250,1262,f);
        const top=[hd[0],hd[1]+0.2,hd[2]]; const up=[hl[0]+n[0]*0.15,hl[1]+0.05,hl[2]+n[2]*0.15]; const down=[R.hip[0]<0?0:W([R.hip[0]-0.55,0])[0],0.0,W([0,0])[2]+0.15];
        const p1=[lerp(top[0],up[0],lift),lerp(top[1],up[1],lift),lerp(top[2],up[2],lift)]; const p2=[lerp(p1[0],down[0],side),lerp(p1[1],down[1],side),lerp(p1[2],down[2],side)];
        basin.position.set(...p2); basin.rotation.set(Math.PI*(1-lift)+0*side,psi,0); }
      if(f>=1226&&f<1246){ stars.forEach((s,i)=>{ const a2=f*0.25+i*2.1; const h=off(W([R.head[0]+Math.cos(a2)*0.28,R.head[1]+0.32+Math.sin(a2)*0.07]),0.05); s.visible=true; s.position.set(...h); }); }
      if(f>=1258&&f<1342){ [R.handL,R.handR].forEach((hh,i)=>{ for(let j=0;j<2;j++){ const s=handMB[i*2+j]; const h=off(W([hh[0]+(j?0.05:-0.04),hh[1]+(j?0.04:-0.02)]),0.15); s.visible=true; const k=0.035+0.035*sstep(1262,1276,f); s.scale.set(k,k,1); s.position.set(h[0],h[1],h[2]); s.material.rotation=0.3*Math.sin(f*0.2+i*2+j); } }); }
      if(f>=1336){ const hc=off(W([(R.handL[0]+R.handR[0])/2,(R.handL[1]+R.handR[1])/2]),0.15); const t=(f-1336)/32; glow.visible=true; glow.material.color.set('#c8ff8a'); const gk=0.6+2.5*t; glow.scale.set(gk,gk,1); glow.position.set(...hc);
        const cp=camera.position; MB.forEach((m,i)=>{ const tt=clamp(t*m.sp*1.6-m.d*0.012,0,1); if(tt<=0) return; m.s.visible=true; const dir=new THREE.Vector3(cp.x-hc[0],cp.y-hc[1],cp.z-hc[2]);
          const L=dir.length(); dir.normalize(); const side=new THREE.Vector3(Math.cos(m.a),Math.sin(m.a)*0.9+m.b,0).multiplyScalar(m.r*tt*0.55); const dist=Math.min(L*0.92,tt*tt*L*0.95);
          m.s.position.set(hc[0]+dir.x*dist+side.x,hc[1]+dir.y*dist+side.y,hc[2]+dir.z*dist); const k=0.06+0.22*tt*tt; m.s.scale.set(k,k,1); m.s.material.rotation=m.rot+f*0.05*(i%2?1:-1); }); } }
  }
  // asylum opening: the microbe cloud recedes off the lens (effect wipe from the previous take)
  if(tk.id==='asylum'&&f<1392){ const t=(f-1368)/24; const fw=camera.getWorldDirection(new THREE.Vector3()); const cp=camera.position; const right=new THREE.Vector3().crossVectors(fw,camera.up).normalize(); const up=new THREE.Vector3().crossVectors(right,fw).normalize();
    MB.forEach((m,i)=>{ const tt=1-t; if(tt<=0.02) return; m.s.visible=true; const d=0.35+ (1-tt)*2.5*m.sp; const sx=Math.cos(m.a)*m.r*0.35*(1+t*2), sy=(Math.sin(m.a)+m.b)*m.r*0.45*(1+t*2);
      m.s.position.set(cp.x+fw.x*d+right.x*sx+up.x*sy, cp.y+fw.y*d+right.y*sx+up.y*sy, cp.z+fw.z*d+right.z*sx+up.z*sy); const k=(0.06+0.22)*tt; m.s.scale.set(k,k,1); m.s.material.rotation=m.rot+f*0.05; }); }
  // warm face fill near the hero (A.8), interiors and night
  if(hero.head&&['ward','basin','asylum','morgue','out'].includes(tk.id)){ const cp=camera.position, h=hero.head; const v=new THREE.Vector3(cp.x-h[0],cp.y-h[1],cp.z-h[2]).normalize().multiplyScalar(0.45);
    faceLight.position.set(h[0]+v.x,h[1]+v.y,h[2]+v.z); const ramp=sstep(tk.f0,tk.f0+40,f)*(1-sstep(tk.f1-20,tk.f1,f)); faceLight.intensity=(tk.id==='asylum'?1.6:0.9)*Math.max(ramp,0.5); faceLight.color.set(tk.id==='morgue'?'#ffd8b0':'#ffc890'); }
  for(let i=di;i<16;i++) S.decal(i,[0,-5,0],0.01,0.01,0);
  S.POST.render(scene,S.L0,f);
  return true;
};
window.READY=true;
