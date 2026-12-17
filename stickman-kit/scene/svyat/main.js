// scene/svyat/main.js — «Святенниця» (narrated, 9:16). Volumetric 3D small-town Iowa + flat ink character cards.
// Built on engine/stage.js (camera tracks, 60% card billboarding, cardW prop contacts, ink post-pass).
import * as THREE from 'three';
import { rig, clamp, lerp, sstep } from '../../rig/anim.js';
import { InkMan, CARD_W, CARD_H, Y0 } from '../../rig/character.js';
import { makeCard } from '../../engine/engine.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mergeSpec } from '../../rig/spec.js';
import { keyPose } from '../../rig/poses.js';
import { still } from '../../face/faces.js';
import { loadTiming, buildShots } from './story.js';

const S=createStage({setting:'street'});
const {scene,toon,add,tex,rnd,ctex}=S;
const T=await loadTiming();
const getJ=async p=>(await fetch('/'+p)).json();
const SPECS={N:'specs/hero.json',W:'specs/wife.json',S:'specs/saint.json',G:'specs/granny.json',H:'specs/teacher.json',D:'specs/girl.json'};
const ACT={};
for(const [k,p] of Object.entries(SPECS)){ const man=new InkMan(await getJ(p)); const card=makeCard(THREE,man,CARD_W,CARD_H); card.visible=false; scene.add(card); S.L0.push(card); ACT[k]={man,card,P:man.prop,M:man.spec.motion}; }
const {shots,TOTAL,KEYF,cut}=buildShots(T,ACT);

// ================= textures =================
const sidingTex=(base)=>ctex(256,256,(g,w,h)=>{ g.fillStyle=base; g.fillRect(0,0,w,h); for(let y=0;y<h;y+=16){ g.fillStyle='rgba(60,50,40,0.28)'; g.fillRect(0,y+13,w,3); g.fillStyle='rgba(255,255,255,0.18)'; g.fillRect(0,y,w,3); } },[2,2]);
const asphaltTex=ctex(512,512,(g,w,h)=>{ g.fillStyle='#6d6a66'; g.fillRect(0,0,w,h); for(let i=0;i<5000;i++){ const v=90+rnd()*50; g.fillStyle='rgba('+v+','+v+','+(v-4)+',0.5)'; g.fillRect(rnd()*w,rnd()*h,2,2); } },[1,1]);
const fieldTex=(a,b,n=24)=>ctex(256,256,(g,w,h)=>{ g.fillStyle=a; g.fillRect(0,0,w,h); g.fillStyle=b; for(let i=0;i<n;i++) g.fillRect(0,i*h/n,w,h/n*0.45); },[6,6]);
function signTex(lines,{w=1024,h=256,bg='#b8322a',fg='#fff6e0',border='#fff6e0',font='bold 150px DejaVu Sans, sans-serif',bulbs=false}={}){
  return ctex(w,h,(g)=>{ g.fillStyle=bg; g.fillRect(0,0,w,h); g.strokeStyle=border; g.lineWidth=12; g.strokeRect(14,14,w-28,h-28);
    if(bulbs){ g.fillStyle='#ffe9a0'; for(let x=30;x<w-20;x+=46){ g.beginPath(); g.arc(x,30,9,0,7); g.fill(); g.beginPath(); g.arc(x,h-30,9,0,7); g.fill(); } }
    g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle'; const L=Array.isArray(lines)?lines:[lines];
    L.forEach((t,i)=>{ g.font=i===0?font:font.replace(/\d+px/,m=>Math.round(parseInt(m)*0.5)+'px'); g.fillText(t,w/2,h/2+(i-(L.length-1)/2)*h*0.36); }); }); }
function signMesh(texture,w,h,{double=false}={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,side:double?THREE.DoubleSide:THREE.FrontSide})); return m; }
const box=(w,h,d,mat)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof mat==='string'?toon(mat):mat);

// ================= ground: grass, road, pavements, fields =================
S.ground('grass',900);
const road=new THREE.Mesh(new THREE.PlaneGeometry(420,5.0),toon('#ffffff',{map:asphaltTex})); road.rotation.x=-Math.PI/2; road.position.set(0,0.004,3.45); add(road,{cast:false});
for(let x=-200;x<200;x+=3){ const m=box(1.4,0.01,0.12,'#f0e2b0'); m.position.set(x,0.008,3.45); add(m,{cast:false}); }
const cross=new THREE.Mesh(new THREE.PlaneGeometry(5.0,420),toon('#ffffff',{map:asphaltTex})); cross.rotation.x=-Math.PI/2; cross.position.set(3.6,0.003,0); add(cross,{cast:false});
for(const [z,a,b] of [[-0.4,-60,60],[7.3,-60,60]]){ const p=new THREE.Mesh(new THREE.PlaneGeometry(b-a,2.3),toon('#ffffff',{map:tex.pave})); p.rotation.x=-Math.PI/2; p.position.set((a+b)/2,0.005,z); add(p,{cast:false}); }
S.kerb([-60,0.85],[1.05,0.85]); S.kerb([6.15,0.85],[60,0.85]); S.kerb([-60,6.05],[1.05,6.05]); S.kerb([6.15,6.05],[60,6.05]);
// fields of Iowa around the town (corn rows, soy, stubble) receding to the horizon
const fT=[fieldTex('#7a9a3c','#5f8a2e'),fieldTex('#c9b15a','#b39a46'),fieldTex('#9ab052','#86a046'),fieldTex('#8a6a46','#7a5c3c',18)];
for(let i=-6;i<=6;i++) for(let j=-6;j<=6;j++){ const cx=i*40, cz=j*40; if(Math.abs(cx)<50&&Math.abs(cz)<30) continue; const m=new THREE.Mesh(new THREE.PlaneGeometry(37,37),toon('#ffffff',{map:fT[(i*7+j*3+60)%4]})); m.rotation.x=-Math.PI/2; m.rotation.z=((i+j)%2)*Math.PI/2; m.position.set(cx,0.002,cz); add(m,{cast:false}); }
for(const x of [-120,-80,-40,40,80,120]){ const r=new THREE.Mesh(new THREE.PlaneGeometry(2.6,420),toon('#b9a27a')); r.rotation.x=-Math.PI/2; r.position.set(x,0.003,0); add(r,{cast:false}); }

// ================= small-town buildings =================
function clapHouse(x,z,{w=3.2,d=3.0,h=2.4,color='#e9e2d2',roof='#6b5a52',ry=0,storeys=1,porch=true}={}){
  const g=new THREE.Group(); const H=h*storeys; const b=box(w,H,d,toon('#ffffff',{map:sidingTex(color)})); b.position.y=H/2; g.add(b);
  const s=new THREE.Shape(); s.moveTo(-w/2-0.25,0); s.lineTo(w/2+0.25,0); s.lineTo(0,1.3); s.closePath(); const rg=new THREE.ExtrudeGeometry(s,{depth:d+0.4,bevelEnabled:false}); rg.translate(0,0,-(d+0.4)/2);
  const r=new THREE.Mesh(rg,toon('#ffffff',{map:tex.tiles,color:roof})); r.position.y=H; g.add(r);
  for(let k=0;k<storeys;k++) for(const wx of [-w*0.27,w*0.27]){ const f=box(0.62,0.82,0.05,'#f6f1e6'); f.position.set(wx,k*h+1.35,d/2+0.02); g.add(f); const gl=box(0.5,0.7,0.06,'#7f9fc8'); gl.position.set(wx,k*h+1.35,d/2+0.025); g.add(gl);
    const sh=box(0.16,0.82,0.04,'#2f4a3a'); sh.position.set(wx-0.42,k*h+1.35,d/2+0.03); g.add(sh); const sh2=sh.clone(); sh2.position.x=wx+0.42; g.add(sh2); }
  for(let k=0;k<storeys;k++){ const f=box(0.05,0.7,0.5,'#7f9fc8'); f.position.set(w/2+0.02,k*h+1.35,0); g.add(f); }
  const door=box(0.7,1.5,0.06,'#8a3a2a'); door.position.set(0,0.75,d/2+0.03); g.add(door);
  if(porch){ const pl=box(w*0.6,0.12,0.9,'#d8cfbd'); pl.position.set(0,0.06,d/2+0.45); g.add(pl); const pr=box(w*0.66,0.08,1.0,'#5a4a44'); pr.position.set(0,2.05,d/2+0.5); g.add(pr);
    for(const px of [-w*0.3,w*0.3]){ const c=box(0.08,2.0,0.08,'#f6f1e6'); c.position.set(px,1.0,d/2+0.95); g.add(c); } }
  g.position.set(x,0,z); g.rotation.y=ry; return add(g); }
function church(x,z){ const g=new THREE.Group(); const wht=toon('#ffffff',{map:sidingTex('#f4f0e6')});
  const b=box(3.6,3.4,6.0,wht); b.position.y=1.7; g.add(b);
  const s=new THREE.Shape(); s.moveTo(-2.05,0); s.lineTo(2.05,0); s.lineTo(0,2.0); s.closePath(); const rg=new THREE.ExtrudeGeometry(s,{depth:6.3,bevelEnabled:false}); rg.translate(0,0,-3.15);
  const r=new THREE.Mesh(rg,toon('#5d6470')); r.position.y=3.4; g.add(r);
  const tw=box(1.4,3.2,1.4,wht); tw.position.set(0,4.4,2.6); g.add(tw);
  const bel=box(1.2,1.1,1.2,toon('#ffffff',{map:sidingTex('#f4f0e6')})); bel.position.set(0,6.55,2.6); g.add(bel);
  for(const [ox,oz,ry] of [[0,0.61,0],[0.61,0,Math.PI/2]]){ const o=box(0.55,0.75,0.04,'#2b2a33'); o.position.set(ox,6.6,2.6+oz); o.rotation.y=ry; g.add(o); }
  const sp=new THREE.Mesh(new THREE.ConeGeometry(0.9,3.4,4),toon('#f4f0e6')); sp.rotation.y=Math.PI/4; sp.position.set(0,8.8,2.6); g.add(sp);
  const c1=box(0.06,0.5,0.06,'#c9a34a'); c1.position.set(0,10.75,2.6); g.add(c1); const c2=box(0.3,0.06,0.06,'#c9a34a'); c2.position.set(0,10.85,2.6); g.add(c2);
  const dr=box(1.0,1.7,0.06,'#8a2a26'); dr.position.set(0,0.85,3.31); g.add(dr);
  for(const wz of [-1.8,-0.2,1.4]){ const wi=box(0.05,1.3,0.6,'#86a9d6'); wi.position.set(1.81,1.9,wz); g.add(wi); const a=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,0.05,16,1,false,0,Math.PI),toon('#86a9d6')); a.rotation.z=Math.PI/2; a.rotation.y=Math.PI/2; a.position.set(1.82,2.55,wz); g.add(a); }
  const st=box(1.8,0.2,0.8,'#d8d0c0'); st.position.set(0,0.1,3.6); g.add(st);
  g.position.set(x,0,z); g.scale.setScalar(0.72); return add(g); }
function fastFood(x,z){ const g=new THREE.Group(); const b=box(4.2,2.7,3.4,'#f2e6cf'); b.position.y=1.35; g.add(b);
  const top=box(4.4,0.35,3.6,'#b8322a'); top.position.y=2.85; g.add(top);
  const gl=box(3.0,1.3,0.06,'#9cc3e0'); gl.position.set(0.4,1.25,1.72); g.add(gl); for(let i=0;i<4;i++){ const m=box(0.06,1.3,0.08,'#b8322a'); m.position.set(-1.1+i*1.0,1.25,1.74); g.add(m); }
  const dr=box(0.8,1.8,0.07,'#7a3a2a'); dr.position.set(-1.55,0.9,1.73); g.add(dr);
  const awT=ctex(256,64,(c,w,h)=>{ for(let i=0;i<8;i++){ c.fillStyle=i%2?'#f6efe2':'#c8362e'; c.fillRect(i*w/8,0,w/8,h); } });
  const aw=new THREE.Mesh(new THREE.BoxGeometry(4.3,0.05,0.9),toon('#ffffff',{map:awT})); aw.position.set(0,2.2,2.1); aw.rotation.x=0.32; g.add(aw);
  const sg=signMesh(signTex('BURGERS',{bg:'#c8362e',font:'bold 160px DejaVu Sans, sans-serif'}),3.2,0.8); sg.position.set(0,3.55,1.4); g.add(sg);
  for(const px of [-1.2,1.2]){ const p=box(0.08,0.6,0.08,'#3a3a3a'); p.position.set(px,3.15,1.38); g.add(p); }
  // giant burger on the roof
  const bun=new THREE.Mesh(new THREE.SphereGeometry(0.55,20,10,0,Math.PI*2,0,Math.PI/2),toon('#e0a24a')); bun.position.set(1.4,3.38,-0.6); g.add(bun);
  const pat=new THREE.Mesh(new THREE.CylinderGeometry(0.58,0.58,0.16,20),toon('#6b3a22')); pat.position.set(1.4,3.28,-0.6); g.add(pat);
  const let_=new THREE.Mesh(new THREE.CylinderGeometry(0.62,0.6,0.06,20),toon('#6aa544')); let_.position.set(1.4,3.37,-0.6); g.add(let_);
  const bb=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.5,0.2,20),toon('#e0a24a')); bb.position.set(1.4,3.12,-0.6); g.add(bb);
  g.position.set(x,0,z); return add(g); }
function cinema(x,z){ const g=new THREE.Group(); const b=box(4.6,4.4,4.0,toon('#ffffff',{map:tex.brick})); b.position.y=2.2; g.add(b);
  const cor=box(4.8,0.25,4.2,'#e8dcc6'); cor.position.y=4.5; g.add(cor);
  const mq=box(4.0,0.95,1.3,'#2b2440'); mq.position.set(0,2.75,2.55); g.add(mq);
  const mt=signMesh(signTex(['CINEMA','1 · 2 · 3'],{w:1024,h:256,bg:'#2b2440',fg:'#ffe9a0',border:'#f3c13a',bulbs:true,font:'bold 120px DejaVu Sans, sans-serif'}),3.9,0.92); mt.position.set(0,2.75,3.21); g.add(mt);
  const bl=signMesh(signTex('CINEMA',{w:256,h:1024,bg:'#b8322a',fg:'#fff1c0',font:'bold 70px DejaVu Sans, sans-serif'}),0.4,1.6); bl.position.set(2.05,3.6,2.05); bl.rotation.y=Math.PI/2; g.add(bl);
  const cols=['#e0b04a','#4a6fb3','#c8453a'];
  for(let i=0;i<3;i++){ const pt=ctex(128,192,(c,w,h)=>{ c.fillStyle=cols[i]; c.fillRect(0,0,w,h); c.fillStyle='rgba(255,255,255,0.8)'; c.beginPath(); c.arc(w/2,h*0.42,28+i*6,0,7); c.fill(); c.fillStyle='#211712'; c.fillRect(20,h*0.75,w-40,10); });
    const fr=box(0.62,0.9,0.05,'#d8c27a'); fr.position.set(-1.6+i*0.78+(i>0?0.9:0),1.15,2.03); g.add(fr); const p=signMesh(pt,0.52,0.8); p.position.set(fr.position.x,1.15,2.06); g.add(p); }
  const dr=box(1.0,1.9,0.06,'#7a1f2a'); dr.position.set(-0.4,0.95,2.03); g.add(dr);
  const tk=box(0.9,1.6,0.7,'#c8a24a'); tk.position.set(-0.4+1.1,0.8,2.35); g.add(tk); const tg=box(0.6,0.5,0.05,'#9cc3e0'); tg.position.set(0.7,1.1,2.71); g.add(tg);
  g.position.set(x,0,z); return add(g); }
function civic(x,z,label,col,{w=4.2,h=3.6,d=3.2,flag=false}={}){ const gg=S.building(x,z,{w,h,d,color:col,door:true,shutters:false,ry:0,awning:arguments[4]&&arguments[4].awning});
  const sg=signMesh(signTex(label,{w:1024,h:200,bg:'#f4ecd8',fg:'#2b3a5c',border:'#2b3a5c',font:'bold 120px DejaVu Sans, sans-serif'}),2.4,0.47); sg.position.set(x,2.35,z+d/2+0.04); add(sg,{cast:false});
  if(flag){ const p=box(0.05,3.4,0.05,'#d8d8d8'); p.position.set(x+w/2+0.5,1.7,z+d/2+0.3); add(p); const ft=ctex(192,128,(c,w2,h2)=>{ for(let i=0;i<7;i++){ c.fillStyle=i%2?'#f6efe2':'#b8322a'; c.fillRect(0,i*h2/7,w2,h2/7); } c.fillStyle='#2b3a6c'; c.fillRect(0,0,w2*0.42,h2*0.55); });
    const fl=signMesh(ft,0.9,0.6,{double:true}); fl.position.set(x+w/2+0.95,3.1,z+d/2+0.3); add(fl,{cast:false}); }
  return gg; }
// main street, north side (fronts at z = -1.55)
civic(-13.73,-3.15,'SCHOOL','#c98a6a',{w:3.6,h:3.4,d:3.2,flag:true,awning:'#c98a6a'});
church(-6.5,-5.0);
fastFood(0,-3.3);
cinema(7.4,-3.6);
civic(14.2,-3.15,'CITY HALL','#e6dcc6',{w:4.4,h:4.0,d:3.2,flag:true});
clapHouse(-9.9,-3.2,{color:'#e8d9b8'}); clapHouse(3.6+0.0,-3.2,{color:'#cfe0d6',w:2.0,porch:false});
clapHouse(-16.9,-3.2,{color:'#dcc9e0',storeys:2,w:3.0});
clapHouse(11.0,-3.2,{color:'#f0d9c0'}); clapHouse(18.6,-3.2,{color:'#d6e3ef'});
// south side, facing the street (backs to the camera most of the time)
const southC=['#e9e2d2','#d6e3ef','#f0d9c0','#cfe0d6','#e8d9b8','#dcc9e0'];
for(let i=0;i<12;i++){ const x=-22+i*4.2; if(Math.abs(x-3.6)<2.8) continue; clapHouse(x,10.0,{color:southC[i%6],ry:Math.PI,storeys:i%3===1?2:1}); }
// grid of houses around (for the flyover), lollipop trees, a water tower, barns and silos
for(let i=-5;i<=5;i++) for(let j of [-3,-2,2,3]){ const x=i*5.2+(j%2)*1.5, z=j*7.5-(j<0?6:-6); if(Math.abs(x-3.6)<3) continue; if(rnd()<0.2) continue; clapHouse(x,z,{color:southC[(i+j+20)%6],ry:(j>0?Math.PI:0)+(rnd()-0.5)*0.2,storeys:rnd()<0.25?2:1}); }
for(let i=0;i<70;i++){ const x=-34+rnd()*72, z=-34+rnd()*68; if(Math.abs(z-2.5)<5.5||Math.abs(x-3.6)<3.2) continue; S.lollipop(x,z,1.0+rnd()*0.9,['#5f9a3e','#4f8a35','#6aa544'][i%3]); }
{ const g=new THREE.Group(); for(const [lx,lz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const l=box(0.12,7,0.12,'#7d8a96'); l.position.set(lx,3.5,lz); l.rotation.z=-lx*0.05; l.rotation.x=lz*0.05; g.add(l); }
  const tk=new THREE.Mesh(new THREE.CylinderGeometry(2.0,2.0,2.4,24),toon('#ffffff',{map:ctex(1024,256,(c,w,h)=>{ c.fillStyle='#d8dde2'; c.fillRect(0,0,w,h); c.fillStyle='#2b3a6c'; c.font='bold 150px DejaVu Sans, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('IOWA',w*0.25,h/2); c.fillText('IOWA',w*0.75,h/2); })}));
  tk.position.y=8.2; g.add(tk); const cp=new THREE.Mesh(new THREE.ConeGeometry(2.1,1.0,24),toon('#c9ced4')); cp.position.y=9.9; g.add(cp); g.position.set(12,0,16); g.rotation.y=-0.9; add(g); }
function barn(x,z,ry){ const g=new THREE.Group(); const b=box(5,3.2,4,'#a8342a'); b.position.y=1.6; g.add(b); const s=new THREE.Shape(); s.moveTo(-2.7,0); s.lineTo(2.7,0); s.lineTo(0,2.0); s.closePath(); const rg=new THREE.ExtrudeGeometry(s,{depth:4.4,bevelEnabled:false}); rg.translate(0,0,-2.2); const r=new THREE.Mesh(rg,toon('#5d6470')); r.position.y=3.2; g.add(r);
  const si=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,7,16),toon('#c9ced4')); si.position.set(3.8,3.5,0); g.add(si); const sd=new THREE.Mesh(new THREE.SphereGeometry(1.1,16,8,0,Math.PI*2,0,Math.PI/2),toon('#9aa3ad')); sd.position.set(3.8,7,0); g.add(sd);
  g.position.set(x,0,z); g.rotation.y=ry; return add(g); }
barn(-48,-22,0.4); barn(52,26,-0.8); barn(-70,30,1.2); barn(64,-38,0.2); barn(-30,58,0.9);
S.hills(9,-150);
// street dressing: lamp posts, benches, hydrant, mailbox, parked cars, trees along the pavement
for(const x of [-18.5,-11.5,-4.0,2.2,9.6,16.4]) S.lampPost(x,-1.25,2.7);
S.bench(-5.55,-0.45,{seat:0.42,len:1.3});
function car(x,z,col,ry=0){ const g=new THREE.Group(); const b=box(2.0,0.55,0.95,col); b.position.y=0.5; g.add(b); const c=box(1.1,0.45,0.85,col); c.position.set(-0.1,0.98,0); g.add(c);
  const wi=box(1.0,0.36,0.87,'#9cc3e0'); wi.position.set(-0.1,0.98,0); wi.scale.set(1.02,0.9,1.01); g.add(wi);
  for(const [wx,wz] of [[-0.62,0.48],[0.62,0.48],[-0.62,-0.48],[0.62,-0.48]]){ const w=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.16,14),toon('#2a2626')); w.rotation.x=Math.PI/2; w.position.set(wx,0.22,wz); g.add(w); }
  g.position.set(x,0,z); g.rotation.y=ry; return add(g); }
car(-9.0,1.55,'#4a6fb3'); car(17.2,1.55,'#d8b24a'); car(-17.5,1.55,'#7a9a5a'); car(12.2,5.3,'#b8322a',Math.PI); car(-2.5,5.3,'#e6e0d0',Math.PI); car(20,1.55,'#8a5aa8');
{ const h=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.12,0.5,12),toon('#c8362e')); h.position.set(-3.1,0.25,0.55); add(h); const mb=box(0.4,0.9,0.4,'#2b4fa0'); mb.position.set(2.6,0.45,0.5); add(mb); }
for(const x of [-15.9,-8.2,-2.6,5.0,12.6]) S.tree(x,-1.0,{s:0.75});
// foreground framing near the camera: low planters / hedge pieces at the kerb edge
for(const x of [-24.2,-16.2,-11.6,-8.7,4.6,10.6]) S.pot(x,1.25,1.1,'#a85a3a');

// ================= the gossips' house: real window openings so neighbours can peek out (finale) =================
{ const X=-21.1, W=4.3, H=4.0, Z=-1.2; const g=new THREE.Group();
  const holes=[[-21.85,0.75,1.65],[-21.45,2.6,3.45],[-19.95,2.6,3.45]];
  const s=new THREE.Shape(); s.moveTo(-W/2,0); s.lineTo(W/2,0); s.lineTo(W/2,H); s.lineTo(-W/2,H); s.closePath();
  for(const [hx,y0,y1] of holes){ const x0=hx-X-0.42, x1=hx-X+0.42; const h=new THREE.Path(); h.moveTo(x0,y0); h.lineTo(x1,y0); h.lineTo(x1,y1); h.lineTo(x0,y1); h.closePath(); s.holes.push(h); }
  const fg=new THREE.ExtrudeGeometry(s,{depth:0.12,bevelEnabled:false}); fg.translate(0,0,-0.12);
  const fac=new THREE.Mesh(fg,toon('#ffffff',{map:sidingTex('#f2d8c8')})); g.add(fac);
  for(const [hx,y0,y1] of holes){ const cx=hx-X, cy=(y0+y1)/2; for(const [w,h,dx,dy] of [[0.96,0.07,0,(y1-y0)/2+0.03],[0.96,0.09,0,-(y1-y0)/2-0.04],[0.07,y1-y0,-0.455,0],[0.07,y1-y0,0.455,0]]){ const fr=box(w,h,0.16,'#f6f1e6'); fr.position.set(cx+dx,cy+dy,0.02); g.add(fr); }
    const sl=box(1.05,0.06,0.28,'#f6f1e6'); sl.position.set(cx,y0-0.05,0.08); g.add(sl);
    for(const sx of [-0.36,0.36]){ const cu=box(0.16,y1-y0,0.04,'#c8453a'); cu.position.set(cx+sx,cy,-0.25); g.add(cu); }
    const sh=box(0.2,y1-y0+0.05,0.04,'#3a5a7a'); sh.position.set(cx-0.6,cy,0.03); g.add(sh); const sh2=sh.clone(); sh2.position.x=cx+0.6; g.add(sh2); }
  const inn=toon('#8a6a52'); const back=box(W,H,0.1,inn); back.position.set(0,H/2,-1.6); g.add(back);
  for(const sx of [-W/2,W/2]){ const sw=box(0.1,H,1.5,toon('#ffffff',{map:sidingTex('#f2d8c8')})); sw.position.set(sx,H/2,-0.85); g.add(sw); }
  const flo=box(W,0.1,1.5,'#6b4a30'); flo.position.set(0,1.95,-0.85); g.add(flo); const cei=box(W,0.1,1.5,'#6b4a30'); cei.position.set(0,H,-0.85); g.add(cei);
  const rs=new THREE.Shape(); rs.moveTo(-W/2-0.3,0); rs.lineTo(W/2+0.3,0); rs.lineTo(0,1.5); rs.closePath(); const rg=new THREE.ExtrudeGeometry(rs,{depth:2.0,bevelEnabled:false}); rg.translate(0,0,-1.9);
  const rf=new THREE.Mesh(rg,toon('#ffffff',{map:tex.tiles,color:'#6b5a52'})); rf.position.y=H; g.add(rf);
  const dr=box(0.75,1.6,0.08,'#2f4a3a'); dr.position.set(-19.95-X,0.8,0.02); g.add(dr);
  const st=box(1.1,0.14,0.5,'#d8cfbd'); st.position.set(-19.95-X,0.07,0.25); g.add(st);
  g.position.set(X,0,Z); add(g); }

// ================= the narrator's room (x ≈ -40) =================
{ const R=new THREE.Group(); const fl=new THREE.Mesh(new THREE.PlaneGeometry(8,7),toon('#ffffff',{map:tex.boards})); fl.rotation.x=-Math.PI/2; fl.position.set(0,0.012,0.6); R.add(fl);
  const wm=toon('#ffffff',{map:ctex(256,256,(g,w,h)=>{ g.fillStyle='#e9d9b8'; g.fillRect(0,0,w,h); for(let x=0;x<w;x+=32){ g.fillStyle='rgba(160,120,80,0.18)'; g.fillRect(x,0,14,h); } },[4,2])});
  const bw=box(8,3.0,0.15,wm); bw.position.set(0,1.5,-1.75); R.add(bw); const lw=box(0.15,3.0,7,wm); lw.position.set(-3.6,1.5,0.6); R.add(lw); const rw=box(0.15,3.0,7,wm); rw.position.set(3.4,1.5,0.6); R.add(rw);
  const ce=box(8,0.12,7,'#efe3cf'); ce.position.set(0,3.0,0.6); R.add(ce);
  const sk=box(8,0.16,0.04,'#7a5234'); sk.position.set(0,0.08,-1.66); R.add(sk);
  const wf=box(1.2,1.3,0.06,'#6b4a30'); wf.position.set(1.7,1.65,-1.66); R.add(wf); const wg=box(1.04,1.14,0.07,new THREE.MeshBasicMaterial({color:'#c9e2f2'})); wg.position.set(1.7,1.65,-1.65); R.add(wg);
  const lamp=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.25,16,1,true),toon('#e0b04a',{side:THREE.DoubleSide})); lamp.position.set(0.25,2.6,0.2); R.add(lamp);
  const cord=box(0.01,0.4,0.01,'#333'); cord.position.set(0.25,2.85,0.2); R.add(cord);
  const sofa=box(1.8,0.5,0.8,'#6a8a5a'); sofa.position.set(2.2,0.25,-1.1); R.add(sofa); const sb=box(1.8,0.6,0.2,'#5a7a4a'); sb.position.set(2.2,0.7,-1.45); R.add(sb);
  const shelf=box(1.0,1.8,0.35,'#8a5a32'); shelf.position.set(-2.9,0.9,-1.45); R.add(shelf);
  for(let i=0;i<10;i++){ const b=box(0.08,0.3,0.24,['#4a6fb3','#c8453a','#e0b04a','#5f9a3e'][i%4]); b.position.set(-3.3+(i%5)*0.16,0.62+((i/5)|0)*0.6,-1.4); R.add(b); }
  R.position.set(-40,0,0); add(R); R.traverse(o=>{ if(o.isMesh) o.castShadow=false; });
}
// box of old stuff on a stool (phone shot only)
const oldBox=new THREE.Group(); { const st=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.2,0.26,12),toon('#8a5a32')); st.position.y=0.13; oldBox.add(st);
  const cb=toon('#c79a5c'); const bt=box(0.5,0.03,0.4,cb); bt.position.y=0.28; oldBox.add(bt);
  for(const [x,z,w,d] of [[0,0.19,0.5,0.03],[0,-0.19,0.5,0.03],[0.24,0,0.03,0.4],[-0.24,0,0.03,0.4]]){ const s=box(w,0.28,d,cb); s.position.set(x,0.42,z); oldBox.add(s); }
  const fl1=box(0.5,0.02,0.2,cb); fl1.position.set(0,0.6,0.28); fl1.rotation.x=0.9; oldBox.add(fl1); const fl2=fl1.clone(); fl2.position.z=-0.28; fl2.rotation.x=-0.9; oldBox.add(fl2);
  for(let i=0;i<4;i++){ const it=box(0.16,0.05,0.12,['#4a6fb3','#c8453a','#d8c27a','#333'][i]); it.position.set(-0.12+i*0.08,0.5+i*0.03,(i%2-0.5)*0.12); it.rotation.y=i; oldBox.add(it); }
  oldBox.position.set(-39.78,0,0.02); add(oldBox); }
// the 60-person graduation photo (drawn once from kit characters)
const photoTex=(()=>{ const c=document.createElement('canvas'); c.width=2048; c.height=1365; const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,1365); gr.addColorStop(0,'#c8b08a'); gr.addColorStop(1,'#8a6a4a'); g.fillStyle=gr; g.fillRect(0,0,2048,1365);
  for(let i=0;i<5;i++){ g.fillStyle='rgba(60,40,20,0.25)'; g.fillRect(0,330+i*230,2048,26); }
  const bases=['specs/hero.json','specs/girl.json','specs/teacher.json','specs/kozak.json','specs/wife.json'];
  const tops=['#2f62c4','#c8453a','#4f8a4a','#e0b04a','#7a4a9a','#2a8a8a','#d87a3a','#555b6e','#b83a6a','#3a6ab8'];
  const hair=[['tufts','#211712'],['bob','#6b3f24'],['short','#3a2a24'],['pigtails','#c8963a'],['short','#d8b24a'],['bob','#211712'],['bun','#8a5a32'],['tufts','#6b3f24']];
  const skins=['#f4e6cb','#efd2b4','#e0b894','#c99a72','#f2dcc2'];
  const variants=[]; return {c,g,bases,tops,hair,skins,variants}; })();
async function buildPhoto(){ const {c,g,bases,tops,hair,skins}=photoTex; const specs=[]; for(const b of bases) specs.push(await getJ(b));
  const ims=[]; for(let i=0;i<12;i++){ const base=JSON.parse(JSON.stringify(specs[i%specs.length])); const h=hair[i%hair.length];
    base.head=base.head||{}; base.head.skin=skins[i%skins.length]; delete base.head.skinLight; delete base.head.skinShade; base.head.hair={style:h[0],color:h[1]};
    base.clothes=base.clothes||{}; base.clothes.top={...(base.clothes.top||{type:'tee'}),color:tops[i%tops.length]}; for(const k of ['dark','light','far','hi']) delete base.clothes.top[k];
    base.accessories=(base.accessories||[]).filter(a=>['glasses','wreath','cap'].includes(a.type));
    const man=new InkMan(base); const R=rig(keyPose(i%3?'stand':'happy',man.prop,man.spec.motion,0,0),man.prop); const e=still(i%4?'happy':'neutral');
    man.draw(0,R,null,null,e.w,e.blink,emptyFx(),0); const t=document.createElement('canvas'); t.width=520; t.height=860; t.getContext('2d').drawImage(man.c,1080-260,1416-850,520,860,0,0,520,860); ims.push(t); }
  const rows=[[15,0.27,300],[15,0.29,480],[15,0.31,690],[15,0.34,900]]; let k=0;
  for(const [n,s,y] of rows){ for(let i=0;i<n;i++){ const im=ims[(k*7+3)%ims.length]; k++; const w=520*s, h=860*s, x=80+i*(1888/n)+(y%2?30:0); g.save(); if(k%2){ g.translate(x+w,0); g.scale(-1,1); g.drawImage(im,0,y-h*0.4,w,h); } else g.drawImage(im,x,y-h*0.4,w,h); g.restore(); } }
  g.fillStyle='rgba(255,230,180,0.14)'; g.fillRect(0,0,2048,1365); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; }
const PT=await buildPhoto();
{ const fr=box(1.42,0.98,0.06,'#5a3a22'); fr.position.set(-40.68,1.58,-1.64); add(fr); const pm=new THREE.Mesh(new THREE.PlaneGeometry(1.3,0.87),new THREE.MeshBasicMaterial({map:PT})); pm.position.set(-40.68,1.58,-1.6); add(pm,{cast:false}); }

// ================= the 'perfect family' house (x ≈ 25.5) with ink flames =================
const famHouse=clapHouse(25.5,-3.6,{w:4.6,d:3.4,h:2.2,storeys:2,color:'#f6f3ea',roof:'#4a4f5a'});
S.fenceRun([22.0,-1.0],[24.9,-1.0],10,{h:0.8}); S.fenceRun([26.1,-1.0],[29.2,-1.0],10,{h:0.8});
for(const x of [22.6,28.6]) S.tree(x,-2.4,{s:0.8});
for(let i=0;i<20;i++){ const b=new THREE.Mesh(new THREE.IcosahedronGeometry(0.22+rnd()*0.08,1),toon(['#d8352a','#f4f0e0','#f3c13a'][i%3])); b.position.set(22.3+i*0.36,0.18,-1.3); add(b); }
const flames=new THREE.Group(); const flameMats=[new THREE.MeshBasicMaterial({color:'#e8452a'}),new THREE.MeshBasicMaterial({color:'#f59a2a'}),new THREE.MeshBasicMaterial({color:'#ffe27a'})];
const tongues=[]; { const prof=[[0,0],[0.17,0.06],[0.24,0.2],[0.2,0.4],[0.12,0.62],[0.05,0.85],[0,1.0]].map(([x,y])=>new THREE.Vector2(x,y));
  const fgeo=new THREE.LatheGeometry(prof,10);
  // [x offset, y, size, z] : windows (both floors), door, along the roof slopes and ridge
  const spots=[[-1.24,0.95,1.25],[-0.95,1.0,0.8],[1.24,0.95,1.3],[1.55,1.0,0.8],[-1.24,3.15,1.3],[-1.5,3.2,0.8],[1.24,3.15,1.25],[1.0,3.2,0.85],[0,0.05,1.2],[0.35,0.1,0.8],
    [-2.1,4.35,1.1],[-1.4,4.75,1.3],[-0.7,5.2,1.2],[0.0,5.55,1.5],[0.7,5.2,1.25],[1.4,4.75,1.3],[2.1,4.35,1.0],[-0.35,5.4,0.9],[0.4,5.4,1.0]];
  spots.forEach(([x,y,s],i)=>{ const zf=y>4.2?-3.6+(y-4.4)*0.0:-3.6+1.75; for(let l=0;l<3;l++){ const mm=new THREE.Mesh(fgeo,flameMats[l]); const k=s*(1-l*0.28); mm.position.set(25.5+x+(l-1)*0.04,y,zf+0.06*l+(y>4.2?0.4:0)); flames.add(mm); tongues.push({m:mm,i,l,y,base:k,tw:(i%2?1:-1)}); } }); }
scene.add(flames); flames.traverse(o=>{ if(o.isMesh) S.L0.push(o); }); flames.visible=false;
const smoke=[]; for(let i=0;i<10;i++){ const m=new THREE.Mesh(new THREE.IcosahedronGeometry(0.6,1),toon('#4a4048')); m.visible=false; add(m,{cast:false}); smoke.push(m); }
const fireLight=new THREE.PointLight('#ff8a3a',0,14,1.5); fireLight.position.set(25.5,2.5,-0.8); scene.add(fireLight);

// ================= props: flip phone, box of belongings, cross =================
const phone=new THREE.Group(); const phoneLid=new THREE.Group(); let screenCtx, screenTex;
{ const body=toon('#3e4650'); const base=box(0.055,0.1,0.016,body); base.position.y=-0.05; phone.add(base);
  const keys=ctex(64,128,(g,w,h)=>{ g.fillStyle='#2a3038'; g.fillRect(0,0,w,h); g.fillStyle='#9aa8b8'; for(let r=0;r<4;r++) for(let c=0;c<3;c++) g.fillRect(8+c*18,30+r*22,12,14); g.fillStyle='#5aa86a'; g.fillRect(8,8,18,12); g.fillStyle='#c8453a'; g.fillRect(38,8,18,12); });
  const kp=new THREE.Mesh(new THREE.PlaneGeometry(0.048,0.09),new THREE.MeshBasicMaterial({map:keys})); kp.position.set(0,-0.05,0.0085); phone.add(kp);
  const lidB=box(0.055,0.1,0.014,body); lidB.position.y=0.05; phoneLid.add(lidB);
  const sc=document.createElement('canvas'); sc.width=128; sc.height=192; screenCtx=sc.getContext('2d'); screenTex=new THREE.CanvasTexture(sc); screenTex.colorSpace=THREE.SRGBColorSpace;
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(0.044,0.066),new THREE.MeshBasicMaterial({map:screenTex})); scr.position.set(0,0.052,0.0075); phoneLid.add(scr);
  phone.add(phoneLid); phone.scale.setScalar(2.1); add(phone,{cast:true}); }
const glowTex=ctex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(150,220,255,0.9)'); gr.addColorStop(0.4,'rgba(120,200,255,0.35)'); gr.addColorStop(1,'rgba(120,200,255,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); glow.layers.set(1); scene.add(glow);
const rings=[0,1,2].map(()=>{ const m=new THREE.Mesh(new THREE.TorusGeometry(1,0.018,6,40),new THREE.MeshBasicMaterial({color:'#ffd65a',transparent:true,depthWrite:false,fog:false})); m.layers.set(1); scene.add(m); return m; });
function drawScreen(f,open,play){ const g=screenCtx; g.fillStyle=open?'#bfe8ff':'#1a2a33'; g.fillRect(0,0,128,192); if(!open){ screenTex.needsUpdate=true; return; }
  g.fillStyle='#2a6a9a'; g.fillRect(0,0,128,26); g.fillStyle='#d8352a'; g.beginPath(); g.arc(22,13,8,0,7); g.fill(); g.fillStyle='#ffffff'; g.fillRect(40,9,60,8);
  g.strokeStyle='#1d3a7e'; g.lineWidth=7; g.lineCap='round'; for(let i=0;i<9;i++){ const a=play?(0.25+0.75*Math.abs(Math.sin(f*0.45+i*1.3))):0.12; const x=14+i*12.5, h=a*70; g.beginPath(); g.moveTo(x,100-h/2); g.lineTo(x,100+h/2); g.stroke(); }
  g.fillStyle=play?'#1d3a7e':'#d8352a'; if(play){ g.beginPath(); g.moveTo(52,148); g.lineTo(52,180); g.lineTo(80,164); g.closePath(); g.fill(); } else { g.beginPath(); g.arc(64,164,15,0,7); g.fill(); }
  screenTex.needsUpdate=true; }
const belong=new THREE.Group(); { const cb=toon('#c79a5c'); const b0=box(0.42,0.03,0.3,cb); belong.add(b0);
  for(const [x,z,w,d] of [[0,0.14,0.42,0.02],[0,-0.14,0.42,0.02],[0.2,0,0.02,0.3],[-0.2,0,0.02,0.3]]){ const s=box(w,0.22,d,cb); s.position.set(x,0.11,z); belong.add(s); }
  for(let i=0;i<3;i++){ const b=box(0.07,0.26,0.2,['#4a6fb3','#c8453a','#5f9a3e'][i]); b.position.set(-0.13+i*0.08,0.15,-0.02); b.rotation.z=(i-1)*0.12; belong.add(b); }
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.04,0.08,10),toon('#c4653b')); pot.position.set(0.12,0.2,0.04); belong.add(pot); const pl=new THREE.Mesh(new THREE.IcosahedronGeometry(0.07,1),toon('#5f9a3e')); pl.position.set(0.12,0.3,0.04); belong.add(pl);
  const ap=new THREE.Mesh(new THREE.SphereGeometry(0.04,10,8),toon('#d8352a')); ap.position.set(0.05,0.19,0.08); belong.add(ap);
  const ru=box(0.03,0.32,0.01,'#e0b04a'); ru.position.set(-0.17,0.22,0.08); ru.rotation.z=0.3; belong.add(ru); add(belong); }
const crossP=new THREE.Group(); { const m=toon('#d8b24a'); const v=box(0.018,0.065,0.008,m); crossP.add(v); const h=box(0.045,0.016,0.008,m); h.position.y=0.012; crossP.add(h); add(crossP,{cast:false}); }

// ================= camera track over all shots (hard cuts between shots) =================
const camK=[]; for(const s of shots){ const L=Math.max(1,s.f1-1-s.f0); for(const [u,v,e] of s.cam){ const f=s.f0+Math.round(u*L); if(camK.length&&f<=camK[camK.length-1][0]) camK.push([camK[camK.length-1][0]+0.001,v]); else camK.push(e?[f,v,e]:[f,v]); } }
S.setCamera(camK);
const shotAt=f=>shots.find(s=>f>=s.f0&&f<s.f1)||shots[shots.length-1];
const sc=S.sun.shadow.camera;
window.META={total:TOTAL,keys:KEYF,C:0,cuts:cut,shots:shots.map(s=>({id:s.id,f0:s.f0,f1:s.f1}))};
window.renderFrame=async function(f,hero){
  const sh=shotAt(f); const c=S.applyCamera(f,hero); const psi=S.yawCard(f);
  scene.fog.near=sh.fog[0]; scene.fog.far=sh.fog[1];
  const R_=sh.set==='town'?40:(sh.id==='street'?13:6); if(sc.right!==R_){ sc.left=-R_; sc.right=R_; sc.top=R_; sc.bottom=-R_; sc.updateProjectionMatrix(); }
  for(const k in ACT) ACT[k].card.visible=false;
  phone.visible=false; glow.visible=false; rings.forEach(r=>r.visible=false); belong.visible=false; crossP.visible=false; oldBox.visible=sh.id==='phone';
  // fire
  const burning=sh.id==='family'&&f>=sh.fire; flames.visible=burning; fireLight.intensity=0; smoke.forEach(m=>m.visible=false);
  if(burning){ const t=f-sh.fire, gr=sstep(0,14,t); fireLight.intensity=6*gr;
    for(const q of tongues){ const fl=1+0.22*Math.sin(f*0.9+q.i*1.7+q.l)+0.12*Math.sin(f*1.7+q.i); const s=gr*q.base*fl*(q.i<5?1:sstep(3,16,t-q.i)); const s2=Math.max(0.001,s); q.m.scale.set(s2*0.9,s2*(1.15+0.2*Math.sin(f*1.3+q.i*2.1)),s2*0.5); q.m.rotation.z=q.tw*0.12*Math.sin(f*0.7+q.i); q.m.position.y=q.y+0.03*Math.sin(f*0.8+q.i); }
    smoke.forEach((m,i)=>{ const tt=t-i*3; if(tt<0) return; m.visible=true; const u=(tt%40)/40; m.position.set(25.5+(i%5-2)*0.9+Math.sin(tt*0.1+i)*0.3,5+u*4,-3.6+(i%2)*0.6); m.scale.setScalar(0.5+u*1.4); }); }
  let di=0;
  sh.actors.forEach((a,ai)=>{ const A=ACT[a.who]; const p=a.pose(f); const R=rig(p,A.P); const e=a.emo(f);
    const pr=(g)=>g>=sh.f0?rig(a.pose(g),A.P):null; const fx=emptyFx();
    if(sh.id==='family'&&f>=sh.fire+2&&f<sh.fire+11&&ai===1){ fx.catch=(f-sh.fire-2)/9; fx.catchP=[R.head[0]+0.3,R.head[1]+0.25]; }
    if(sh.id==='final'&&a.who==='N'&&f>=sh.fd+10){ fx.sparkle=sstep(sh.fd+10,sh.fd+18,f); fx.sparkleP=[R.head[0]+0.28,R.head[1]+0.22]; }
    A.man.draw(f,R,pr(f-1),pr(f-2),e.w,e.blink,fx,R.hip[0]);
    const st={F:p.F??a.F,cx:R.hip[0],z:a.z}; st.F=a.F;
    S.placeCard(A.card,st,f); A.card.visible=true; if(a.floor) A.card.position.y+=a.floor;
    if(!a.floor && a.z>-1) { S.footShadows(di,st,p,f); di+=2; }
    const n=S.cardNormal(f);
    if(a.prop==='phone'){ const h=S.cardW(st,f,R.handL); phone.visible=true; phone.position.set(h[0]+n[0]*0.05,h[1]+0.03,h[2]+n[2]*0.05); phone.rotation.set(-0.15,psi,0.1*a.F);
      const open=sstep(sh.phoneOpen,sh.phoneOpen+8,f); phoneLid.rotation.x=lerp(Math.PI*0.97,0.12,open); phoneLid.position.y=0; const play=f>=sh.phonePlay;
      drawScreen(f,open>0.5,play); if(open>0.3){ glow.visible=true; glow.position.copy(phone.position).add(new THREE.Vector3(n[0]*0.03,0.12,n[2]*0.03)); const gs=0.45*open*(play?1+0.15*Math.sin(f*0.6):1); glow.scale.set(gs,gs,1); }
      if(play) rings.forEach((r,i)=>{ const u=((f-sh.phonePlay)/18+i/3)%1; r.visible=true; r.position.copy(phone.position).add(new THREE.Vector3(n[0]*0.02,0.12,n[2]*0.02)); r.rotation.set(0,psi,0); r.scale.setScalar(0.08+u*0.45); r.material.opacity=(1-u)*0.9; }); }
    if(a.prop==='box'){ const h1=S.cardW(st,f,R.handL), h2=S.cardW(st,f,R.handR); belong.visible=true; belong.position.set((h1[0]+h2[0])/2+n[0]*0.14,(h1[1]+h2[1])/2-0.06,(h1[2]+h2[2])/2+n[2]*0.14); belong.rotation.set(0,psi,0); }
    if(a.who==='S'&&!a.floor){ const q=S.cardW(st,f,[R.neck[0]+0.035*(1),R.neck[1]-0.085]); crossP.visible=true; crossP.position.set(q[0]+n[0]*0.03,q[1],q[2]+n[2]*0.03); crossP.rotation.set(0,psi,0); crossP.scale.setScalar(1.6); }
  });
  for(let i=di;i<12;i++) S.decal(i,[0,-5,0],0.01,0.01,0);
  S.POST.render(scene,S.L0,f);
  return true;
};
window.READY=true;
