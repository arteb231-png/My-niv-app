// scene/ep1/main.js — «Марк у тілі Олексія», епізод 1 (55 s, 4 voices: VO Марк, Марина, Петро Миколайович, Роман у телефоні).
// Locations far apart on x: KITCHEN (x 0, night) · CORRIDOR with the bedroom door, entrance door and key rack (x -100).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { buildLocation } from '../../engine/locations.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, gesture, fx, faceFx, talkTrack } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';

const S=createStage({setting:'empty', autoHaze:true, seed:38});
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/ep1/vo_timing.json',{seconds:55});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const PE=id=>Math.round(PH(id).end*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—…]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats (script: 10 frames, 55 s) ----------
const K2=60, K3=240, K4=390, K5=540, K6=750, K7=990, GLASS=1025, K8=1200, K9=1410, K9b=1470, K10=1530, FREEZE=1590;
const MAR=PS('mar'), VO2=PS('vo2'), VO3=PS('vo3'), PET=PS('petro'), KLU=WD('petro','ключі'), MASH=WD('petro','машини'), NEZD=WD('petro','не');
const ROM=PS('roman'), OPYS=WD('roman','описуємо'), OLEK=PS('olek'), PRAV=WD('olek','правила'), VO4=PS('vo4'), KPI=WD('vo4','kpi'), VO5=PS('vo5');
const TAKES=[['A',0,K2],['B',K2,K3],['C',K3,K4],['D',K4,K6],['E',K6,K9],['F',K9,K9b],['G',K9b,TOTAL]];
const takeAt=f=>{ if(f<K2) return 'A'; if(f<K3) return 'B'; if(f<K4) return 'C'; if(f<K6) return 'D'; if(f<K9) return 'E'; if(f<K9b) return 'F'; return 'G'; };

// ---------- helpers ----------
const KX=0, CX=-100;
const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.parent){ o.parent.add(m); m.castShadow=true; m.receiveShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function cyl(rt,rb,h,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||16,1,!!o.open),mat(c)); m.position.set(x,y,z); if(o.parent){ o.parent.add(m); m.castShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function textTex(w,h,draw){ return ctex(w,h,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; draw(g,W,H); }); }
function plane(w,h,tex,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!!o.transparent,side:THREE.DoubleSide,fog:o.fog??true})); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.rx) m.rotation.x=o.rx; (o.parent||scene).add(m); return m; }
const sprite=(map,s=1)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false})); m.scale.set(s,s,1); m.layers.set(1); m.visible=false; scene.add(m); return m; };
const shadowAll=g=>g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; S.L0.push(o); } });
function placeLoc(name,DX){ const before=new Set(scene.children); buildLocation(S,name,S.built); for(const c of [...scene.children]) if(!before.has(c)) c.position.x+=DX; }

// ===== KITCHEN (x 0) =====
placeLoc('kitchen',KX);
const kLamp=new THREE.PointLight('#ffc98a',0,7,1.6); kLamp.position.set(KX-1.6,2.5,-1.6); scene.add(kLamp);
// oven door under the stove: dark glass
box(0.78,0.5,0.02,new THREE.MeshBasicMaterial({color:'#1c2228'}),KX+1.1,0.45,-2.84,{cast:false});
box(0.5,0.03,0.03,'#9aa3ad',KX+1.1,0.75,-2.83,{cast:false});
// broken cup + empty bottles on the floor
const shardM=toon('#f3efe6'); const shards=[];
for(let i=0;i<9;i++){ const s=new THREE.Mesh(new THREE.ConeGeometry(0.03+0.02*(i%3),0.012,3),shardM); s.position.set(KX+0.55+Math.cos(i*2.4)*0.25,0.008,-0.75+Math.sin(i*1.7)*0.2); s.rotation.y=i; scene.add(s); S.L0.push(s); shards.push(s); }
{ const h=new THREE.Mesh(new THREE.TorusGeometry(0.035,0.01,6,10,Math.PI*1.2),toon('#f3efe6')); h.position.set(KX+0.7,0.02,-0.6); h.rotation.x=-Math.PI/2; scene.add(h); }
const bottle=(x,y,z,lying)=>{ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.24,12),new THREE.MeshLambertMaterial({color:'#3f6a3a',transparent:true,opacity:0.85})); b.position.y=0.12; g.add(b); const n=new THREE.Mesh(new THREE.CylinderGeometry(0.016,0.03,0.1,10),b.material); n.position.y=0.29; g.add(n);
  g.position.set(x,y,z); if(lying){ g.rotation.z=Math.PI/2; g.position.y=y+0.045; } scene.add(g); shadowAll(g); return g; };
bottle(KX+1.05,0,-1.05,true);
const tBottle=bottle(KX-1.38,0.785,-1.42,false);
// table props: phone, debt sheet + pencil
const mkPhone=()=>{ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.075,0.14,0.012),toon('#22262a')); g.add(b); const s=new THREE.Mesh(new THREE.PlaneGeometry(0.062,0.118),new THREE.MeshBasicMaterial({color:'#9fd8ff'})); s.position.z=0.007; g.add(s); g.userData.scr=s; scene.add(g); return g; };
const tPhone=mkPhone(); const hPhone=mkPhone(); hPhone.visible=false; const mPhone=mkPhone(); mPhone.visible=false;
const sheetC=document.createElement('canvas'); sheetC.width=512; sheetC.height=640; const sheetT=new THREE.CanvasTexture(sheetC); sheetT.colorSpace=THREE.SRGBColorSpace;
function drawSheet(k1,k2,k3){ const g=sheetC.getContext('2d'); g.fillStyle='#f4ecd8'; g.fillRect(0,0,512,640);
  g.fillStyle='rgba(60,50,40,0.55)'; g.font='bold 30px DejaVu Sans'; g.textAlign='center'; g.fillText('БОРГОВА РОЗПИСКА',256,48); g.font='18px DejaVu Sans'; g.textAlign='left';
  for(let i=0;i<5;i++){ g.fillStyle='rgba(60,50,40,0.35)'; g.fillRect(40,80+i*22,430-(i%3)*60,6); } g.fillStyle='rgba(160,40,30,0.6)'; g.font='bold 26px DejaVu Sans'; g.fillText('СУМА: 180 000 ₴',40,226);
  g.strokeStyle='#2a2420'; g.lineWidth=5; g.lineCap='round';
  if(k1>0){ g.beginPath(); g.moveTo(40,270); g.lineTo(40+430*Math.min(1,k1*2),270); g.stroke(); if(k1>0.5){ g.beginPath(); g.moveTo(256,270); g.lineTo(256,270+340*Math.min(1,(k1-0.5)*2)); g.stroke(); } }
  g.fillStyle='#2a2420'; g.font='bold 38px DejaVu Sans'; g.textAlign='center';
  if(k2>0){ g.save(); g.beginPath(); g.rect(40,240,216*Math.min(1,k2),60); g.clip(); g.fillText('0.0 ‰',148,255); g.restore(); }
  if(k3>0){ g.save(); g.beginPath(); g.rect(256,240,216*Math.min(1,k3),60); g.clip(); g.font='bold 30px DejaVu Sans'; g.fillText('хто виживе',364,255); g.restore(); }
  sheetT.needsUpdate=true; }
let sheetKey=''; drawSheet(0,0,0);
const sheet=new THREE.Mesh(new THREE.PlaneGeometry(0.3,0.375),new THREE.MeshBasicMaterial({map:sheetT,side:THREE.DoubleSide})); sheet.rotation.x=-Math.PI/2; sheet.position.set(KX-1.2,0.792,-1.8); scene.add(sheet); sheet.visible=false;
const pencil=new THREE.Group(); { const b=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.17,6),toon('#e8b730')); pencil.add(b); const t=new THREE.Mesh(new THREE.ConeGeometry(0.006,0.025,6),toon('#2a2420')); t.position.y=-0.097; t.rotation.x=Math.PI; pencil.add(t); shadowAll(pencil); scene.add(pencil); pencil.visible=false; }
const SH=(u,v)=>[KX-1.2-0.15+u*0.3, 0.795, -1.8-0.1875+v*0.375];   // sheet uv -> world

// ===== CORRIDOR (x -100) =====
{ const flT=ctex(256,256,(g,W,H)=>{ g.fillStyle='#8a6a4a'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(40,25,15,0.35)'; g.lineWidth=2; for(let i=0;i<8;i++){ g.beginPath(); g.moveTo(0,i*32+((i*13)%7)); g.lineTo(W,i*32+((i*7)%9)); g.stroke(); } g.fillStyle='rgba(255,240,210,0.08)'; for(let i=0;i<40;i++) g.fillRect((i*53)%W,(i*91)%H,18,3); },[3,3]);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(9,8),toon('#ffffff',{map:flT})); fl.rotation.x=-Math.PI/2; fl.position.set(CX,0,0); S.add(fl,{cast:false,recv:true});
  const wlT=ctex(256,256,(g,W,H)=>{ g.fillStyle='#b8c2a6'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(80,95,70,0.35)'; g.lineWidth=3; for(let x=0;x<W;x+=32){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,H); g.stroke(); } g.fillStyle='rgba(80,95,70,0.25)'; for(let y=16;y<H;y+=48) for(let x=16;x<W;x+=32) g.fillRect(x-3,y-3,6,6); },[3,2]);
  const wl=toon('#ffffff',{map:wlT});
  box(9,3.0,0.15,wl,CX,1.5,-3.08); box(0.15,3.0,7,wl,CX-3.4,1.5,0.4); box(0.15,3.0,7,wl,CX+3.6,1.5,0.4); box(9,0.12,7,'#d8d2c4',CX,3.0,0.4,{cast:false});
  box(9,0.14,0.04,'#5a4a3a',CX,0.07,-2.99,{cast:false});
  cyl(0.18,0.22,0.08,'#e8e0c8',CX+0.2,2.94,-1.4); const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.07,10,8),new THREE.MeshBasicMaterial({color:'#ffe2a8'})); bulb.position.set(CX+0.2,2.85,-1.4); scene.add(bulb);
  // key rack
  box(0.5,0.12,0.04,'#6a4a2a',CX-0.05,1.55,-2.99); for(let i=0;i<4;i++) cyl(0.008,0.008,0.05,'#c8c0a8',CX-0.23+i*0.12,1.52,-2.95,{seg:6});
  // shoe rack + coat
  box(0.9,0.35,0.32,'#6a4a2a',CX-2.5,0.18,-2.8); box(0.08,0.9,0.05,'#4a3a2a',CX+2.4,1.85,-2.98); const coat=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.26,0.9,10),toon('#4a4a52')); coat.position.set(CX+2.45,1.35,-2.85); scene.add(coat); S.L0.push(coat);
  // foreground: boots near the lens
  box(0.14,0.22,0.3,'#2a2420',CX-1.9,0.11,1.4); box(0.14,0.22,0.3,'#2a2420',CX-1.7,0.11,1.45);
}
const corLamp=new THREE.PointLight('#ffd9a0',0,8,1.5); corLamp.position.set(CX+0.2,2.6,-1.2); scene.add(corLamp);
const bedDoor=S.door({kind:'hinged',x:CX-1.3,y:0,z:-3.0,w:0.9,h:2.05,color:'#c8b89a',frameColor:'#8a7a5a'});
const frontDoor=S.door({kind:'hinged',x:CX+1.45,y:0,z:-3.0,w:0.95,h:2.1,number:'17',color:'#6a3a22',frameColor:'#3a2214'});
const keys=new THREE.Group(); { const r=new THREE.Mesh(new THREE.TorusGeometry(0.025,0.005,6,14),toon('#c8c0a8')); keys.add(r); for(let i=0;i<3;i++){ const k=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.06,0.004),toon(['#d8b040','#c8c8d0','#b88840'][i])); k.position.set(-0.015+i*0.015,-0.045,0); k.rotation.z=(i-1)*0.3; keys.add(k); } shadowAll(keys); scene.add(keys); }
const lockKey=new THREE.Group(); { const k=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.014,0.004),toon('#c8c8d0')); k.position.x=0.03; lockKey.add(k); const h=new THREE.Mesh(new THREE.TorusGeometry(0.018,0.006,6,12),toon('#c8c8d0')); h.position.x=0.075; lockKey.add(h); shadowAll(lockKey); scene.add(lockKey); }
const LOCK=[CX-1.3+0.33,1.0,-2.93];
const notebook=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.21,0.012),toon('#2f62c4')); shadowAll(notebook); scene.add(notebook); notebook.visible=false;
const glassT=ctex(512,512,(g,W,H)=>{ g.fillStyle='rgba(16,24,34,0.72)'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(200,225,240,0.18)'; g.lineWidth=40; g.beginPath(); g.moveTo(-50,180); g.lineTo(300,-60); g.stroke(); g.lineWidth=14; g.beginPath(); g.moveTo(80,420); g.lineTo(520,60); g.stroke();
  g.strokeStyle='rgba(10,12,16,0.95)'; g.lineWidth=46; g.strokeRect(0,0,W,H); });
const glass=sprite(glassT,1);
const flashT=ctex(64,64,g=>{ g.fillStyle='#000000'; g.fillRect(0,0,64,64); }); const black=sprite(flashT,1);
const epT=textTex(1024,300,(g,W,H)=>{ g.fillStyle='rgba(20,16,14,0.85)'; g.fillRect(60,40,W-120,H-80); g.strokeStyle='#e8d8b8'; g.lineWidth=6; g.strokeRect(76,56,W-152,H-112); g.fillStyle='#f4e6cb'; g.font='bold 120px DejaVu Sans'; g.fillText('ЕПІЗОД 1',W/2,H/2+8); });
const epBadge=sprite(epT,1);

// ---------- actors ----------
const actors=await S.loadActors(['specs/oleksiy.json','specs/maryna.json','specs/maksym.json','specs/petro_m.json']);
const AA=actors.map(a=>({P:a.man.prop,M:a.man.spec.motion}));
const A=AA.map(a=>a.P.LUA+a.P.LLA);
function mixPose(a,b,t){ const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; if(Array.isArray(vb)) o[k]=vb.map((v,j)=>typeof v==='number'?lerp(va[j]??v,v,t):v); else if(typeof vb==='number') o[k]=lerp(va,vb,t); else o[k]=t<0.5?va:vb; } return o; }
const seqp=(list,bl=7)=>f=>{ let i=0; while(i+1<list.length&&f>=list[i+1][0]) i++; const cur=list[i][1](f); if(i>0&&f<list[i][0]+bl){ return mixPose(list[i-1][1](f),cur,sstep(list[i][0],list[i][0]+bl,f)); } return cur; };
function track(segs){ return f=>{ for(const s of segs){ if(f>=s.f0&&f<s.f1) return {F:s.F,z:typeof s.z==='function'?s.z(f):s.z,p:s.pose(f)}; } return null; }; }
const G=(i,name,F,x,f0,f1,o)=>gesture(name,AA[i].P,AA[i].M,F,x,f0,f1,o);
const M_=(i,F,x,o={})=>()=>mk(AA[i].P,F,{x,...o});
const W_=(i,F,f0,f1,x0,x1,T=20,o={})=>walker(AA[i].P,AA[i].M,f0,f1,F*x0,F*x1,T,o);
const shake=(f,a=0.012)=>[a*Math.sin(f*2.7)+a*0.6*Math.sin(f*5.3), a*Math.sin(f*3.9+1)];
const tremb=(i,F,x,o={})=>f=>{ const j=shake(f); const hl=o.hl||[0.12,-A[i]*0.55], hr=o.hr||[0.15,-A[i]*0.5]; return mk(AA[i].P,F,{x,...o,hl:[hl[0]+j[0],hl[1]+j[1]],hr:[hr[0]-j[1],hr[1]+j[0]]}); };

// 0 · Oleksiy
const OX=KX+0.35, OZ=-1.0, SX=KX-0.72, SZ=-1.6;
const floorP=(o={})=>tremb(0,1,OX,{hipY:0.14,lean:0.25,tilt:0.25,fl:[0.42,0,0],fr:[0.5,0,0.1],hl:[0.25,-A[0]*0.25],hr:[0.3,-A[0]*0.3],...o});
const seatP=(o={})=>tremb(0,-1,SX,{hipY:0.51,lean:0.12,tilt:0.15,fl:[0.3,0,0],fr:[0.36,0,0],hl:[0.2,-A[0]*0.3],hr:[0.25,-A[0]*0.25],...o});
const trO=track([
  {f0:0,f1:K2,F:1,z:OZ,pose:floorP()},
  {f0:K6,f1:K9,F:-1,z:SZ,pose:seqp([[K6,seatP({tilt:0.3})],[ROM-14,seatP({hr:[0.38,-A[0]*0.05],lean:0.22})],[ROM+6,seatP({hr:[0.22,A[0]*0.15],tilt:-0.05})],[ROM+170,seatP({hr:[0.3,-A[0]*0.2]})],
    [K7,seatP({lean:0.28,hr:[0.42,-A[0]*0.12]})],[K7+24,seatP({lean:0.3,hr:[0.4,-A[0]*0.1]})],[K7+34,seatP({lean:0.12,hr:[0.22,-A[0]*0.35],tilt:0.2})],[GLASS,seatP({tilt:-0.1,lean:0.05})],
    [K8,seatP({lean:0.3,tilt:0.35,hr:[0.42,-A[0]*0.22]})]])},
  {f0:K9b,f1:TOTAL,F:-1,z:SZ,pose:seqp([[K9b,seatP({lean:0.3,tilt:0.35,hr:[0.42,-A[0]*0.22]})],[K9b+20,seatP({lean:0.1,tilt:0.05,hr:[0.25,-A[0]*0.05]})],[K10,seatP({lean:0.0,tilt:-0.12,hr:[0.22,A[0]*0.1]})],[FREEZE,()=>mk(AA[0].P,-1,{x:SX,hipY:0.51,lean:0,tilt:-0.15,fl:[0.3,0,0],fr:[0.36,0,0],hl:[0.2,-A[0]*0.3],hr:[0.22,A[0]*0.1]})]])},
]);
// 1 · Maryna
const MX=CX-0.6, MZ=-2.78;
const trM=track([
  {f0:K2,f1:MAR-6,F:-1,z:MZ,pose:seqp([[K2,M_(1,-1,MX,{tilt:0.05,hr:[0.38,-A[1]*0.08],hl:[0.12,A[1]*0.75]})],[K2+36,M_(1,-1,MX,{tilt:0.05,hr:[0.38,-A[1]*0.04],hl:[0.12,A[1]*0.75]})]])},
  {f0:MAR-6,f1:K3,F:1,z:MZ,pose:M_(1,1,MX,{tilt:-0.1,hl:[0.12,A[1]*0.75],hr:[0.25,-A[1]*0.3]})},
  {f0:K4,f1:K9,F:1,z:-2.3,pose:seqp([[K4,M_(1,1,CX-0.7,{hl:[0.12,A[1]*0.75],hr:[0.25,-A[1]*0.3]})],[K4+50,M_(1,1,CX-0.7,{lean:0.15,hl:[0.12,A[1]*0.75],hr:[0.42,-A[1]*0.1]})],[K4+70,M_(1,1,CX-0.7,{hl:[0.12,A[1]*0.75],hr:[0.25,-A[1]*0.05]})],[PET,M_(1,1,CX-0.75,{tilt:-0.1,hl:[0.12,A[1]*0.75],hr:[0.2,-A[1]*0.15]})]])},
  {f0:K9,f1:K9b,F:1,z:-2.95,pose:M_(1,1,CX-1.62,{tilt:-0.05,lean:0.05})},
]);
// 2 · Maksym
const trK=track([
  {f0:K3,f1:K4,F:-1,z:-1.55,pose:seqp([[K3,M_(2,-1,KX+1.55,{tilt:0.15,hl:[-0.12,-A[2]*0.75],hr:[-0.1,-A[2]*0.7]})],[K3+95,M_(2,-1,KX+1.75,{tilt:0.25,lean:-0.12,hl:[-0.12,-A[2]*0.75],hr:[-0.1,-A[2]*0.7]})]],24)},
  {f0:K4,f1:K9,F:-1,z:-2.15,pose:seqp([[K4,W_(2,-1,K4,K4+46,CX-0.05,CX-0.45,24,{lean:-0.1})],[K4+46,M_(2,-1,CX-0.45,{tilt:0.2,hl:[-0.12,-A[2]*0.75],hr:[-0.1,-A[2]*0.7]})],[PET+10,M_(2,-1,CX-0.5,{tilt:0.1,hl:[-0.12,-A[2]*0.75],hr:[-0.1,-A[2]*0.7]})]])},
]);
// 3 · Petro
const PDX=CX+1.45;
const trP=track([{f0:K5+12,f1:K9,F:-1,z:f=>lerp(-2.9,-2.45,sstep(K5+30,K5+60,f)),pose:seqp([[K5+12,M_(3,-1,PDX,{tilt:0.1})],[K5+30,W_(3,-1,K5+30,K5+80,PDX,CX+0.3,24)],[K5+80,M_(3,-1,CX+0.3,{tilt:0.1})],
  [KLU-10,M_(3,-1,CX+0.3,{tilt:-0.15,hr:[0.15,A[3]*0.62],hl:[0.1,-A[3]*0.6]})],[KLU+22,M_(3,-1,CX+0.3,{tilt:0.05,hr:[0.0,-A[3]*0.6],hl:[0.1,-A[3]*0.6]})],[NEZD,M_(3,-1,CX+0.3,{tilt:0.1,lean:0.06,hl:[0.1,-A[3]*0.6],hr:[0.35,A[3]*0.2]})]])}]);
const TRACK=[trO,trM,trK,trP];
const EMO=[
  makeEmotionTrack([[0,'fear'],[K6,'sad'],[ROM,'fear'],[OPYS,'shock'],[K7,'sad'],[GLASS,'neutral'],[PRAV,'smug'],[K8,'neutral'],[K9b,'fear'],[K10,'shock']],[30,K6+40,K7+60,K8+60,K9b+30]),
  makeEmotionTrack([[0,'fear'],[MAR,'anger'],[K4,'fear'],[PET,'neutral'],[K9,'fear']],[K2+30,K4+40,PET+40]),
  makeEmotionTrack([[0,'fear'],[K4,'fear'],[PET,'sad']],[K3+40,K4+60]),
  makeEmotionTrack([[0,'anger'],[NEZD,'rage']],[PET+30]),
];
actors[0].man.setTalk(talkTrack(T,{speaker:'Олексій'},{gain:0.6}));
actors[1].man.setTalk(talkTrack(T,{speaker:'Марина'}));
actors[3].man.setTalk(talkTrack(T,{speaker:'Петро Миколайович'}));
actors[0].man.setFaceFx(faceFx(fx('sweat',0,K2),fx('sweat',OPYS,K7+30),fx('sweat',K9b,TOTAL)));

// ---------- overlays ----------
S.phoneScreen({sender:'Роман',time:'23:41',messages:[{text:'Вхідний дзвінок…',me:false},{text:'гучний зв\'язок',me:true,at:ROM-8}],f0:K6+8,f1:K7-4,side:'right',battery:6,scale:0.62});
S.phoneScreen({sender:'Роман',time:'23:52',messages:[{text:'Ми внизу.',me:false,at:K10+8}],f0:K10,f1:FREEZE-2,side:'center',battery:4,scale:0.8});
S.flashback(FREEZE,TOTAL,{sepia:0.3,vignette:0.85,grain:0.35,fade:2});

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sO=sub(0,OX,OZ), sM=sub(1,MX,MZ), sMb=sub(1,CX-0.7,-2.3), sK=sub(2,KX+1.55,-1.55), sKc=sub(2,CX-0.45,-2.15), sP=sub(3,CX+0.3,-2.45), sOs=sub(0,SX,SZ);
const P_lock=pointSubject(LOCK,0.35), P_floor=pointSubject([KX+0.7,0.15,-0.8],0.6), P_feet=pointSubject([KX+1.55,0.35,-1.55],0.55), P_door=pointSubject([PDX,1.2,-2.95],1.3), P_rack=pointSubject([CX-0.05,1.5,-2.95],0.5);
const P_phone=pointSubject([KX-1.15,0.82,-1.45],0.35), P_bott=pointSubject([KX-1.3,0.9,-1.42],0.45), P_sheet=pointSubject([KX-1.2,0.8,-1.8],0.42), P_gap=pointSubject([CX-1.62,1.4,-2.95],0.6);
const cam=autoCamera([
  {at:0,size:'MCU',subj:sO,move:'push',az:20,k:1.7,label:'1: Oleksiy, sweat, tremor'},
  {at:K2,cut:true,size:'MCU',subj:groupSubject(sM,P_lock),move:'push',az:34,k:1.7,label:'1b: key turns in the lock'},
  {at:MAR-10,size:'MCU',subj:sM,move:'arc',az:-22,k:1.7,label:'2: Marina: «Не підходь»'},
  {at:170,size:'MS',subj:groupSubject(sM,P_lock),move:'pull',az:24,k:1.7,label:'2: her back like a shield'},
  {at:K3,cut:true,size:'INSERT',subj:P_floor,move:'drift',az:24,k:1.7,label:'3: shards, bottle'},
  {at:K3+60,size:'INSERT',subj:P_feet,move:'push',az:-16,k:1.7,label:'3: bare feet, notebook'},
  {at:K3+100,size:'MS',subj:sK,move:'arc',az:18,k:1.7,label:'3: Maksym hides the notebook'},
  {at:K4,cut:true,size:'MS',subj:groupSubject(sMb,sKc),move:'arc',az:-24,k:1.7,label:'4: low: Marina holds Maksym'},
  {at:K4+36,size:'WS',subj:groupSubject(sMb,sKc),move:'pull',az:-12,k:1.7,label:'4: from the floor, looking up'},
  {at:K4+90,size:'MCU',subj:sMb,move:'push',az:18,k:1.7,label:'4: Marina, phone ready'},
  {at:K5-24,size:'MS',subj:groupSubject(sKc,P_door),move:'arc',az:20,k:1.7,label:'5: the door opens'},
  {at:KLU+4,size:'MS',subj:groupSubject(sP,P_rack),move:'push',az:-18,k:1.7,label:'5: Petro takes the keys'},
  {at:KLU+40,size:'MS',subj:sP,move:'arc',az:-22,k:1.7,label:'5: keys in pocket'},
  {at:NEZD-6,size:'MCU',subj:sP,move:'drift',az:16,k:1.7,label:'5: «Не здумай»'},
  {at:K6,cut:true,size:'INSERT',subj:P_phone,move:'push',az:14,el:62,k:1.7,label:'6: the phone vibrates'},
  {at:ROM-8,size:'MS',subj:groupSubject(sOs,P_phone),move:'push',az:22,k:1.7,label:'6: he picks it up'},
  {at:ROM+40,size:'MS',subj:sOs,move:'arc',az:22,k:1.7,label:'6: Roman on speaker'},
  {at:OPYS,size:'MCU',subj:sOs,move:'push',az:-18,k:1.7,label:'6: «описуємо хату»'},
  {at:K7,size:'INSERT',subj:P_bott,move:'push',az:18,k:1.7,label:'7: hand stops at the bottle'},
  {at:GLASS,size:'MCU',subj:sOs,move:'push',az:-14,k:1.7,label:'7: face in the oven glass'},
  {at:GLASS+40,size:'MS',subj:sOs,move:'pull',az:-20,k:1.7,label:'7: the gambler look'},
  {at:GLASS+105,size:'MCU',subj:sOs,move:'arc',az:20,k:1.7,label:'7: rules of the game'},
  {at:K8,size:'INSERT',subj:P_sheet,move:'push',az:16,el:72,k:1.7,label:'8: debt sheet, two columns'},
  {at:K8+80,size:'MS',subj:groupSubject(sOs,P_sheet),move:'arc',az:-20,k:1.7,label:'8: Oleksiy writes'},
  {at:KPI+20,size:'INSERT',subj:P_sheet,move:'push',az:30,el:72,k:1.7,label:'8: «хто виживе»'},
  {at:K9,cut:true,size:'INSERT',subj:P_gap,move:'push',az:16,k:1.7,label:'9: Marina\'s eye in the door gap'},
  {at:K9b,cut:true,size:'INSERT',subj:P_phone,move:'push',az:14,el:62,k:1.7,label:'9: the phone again'},
  {at:K10,size:'MCU',subj:sOs,move:'push',az:18,k:1.7,label:'10: «Ми внизу» — freeze'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:4,frames:8,amp:0.5}); impactShake(S,{at:K5+10,frames:6,amp:0.35}); impactShake(S,{at:K10+8,frames:8,amp:0.45});
dutch(S,{from:0,to:K2,deg:7}); dutch(S,{from:K4,to:K5,deg:5}); dutch(S,{from:K10,to:TOTAL,deg:6});

// ---------- looks (night) ----------
const LOOK={
  kit:{fog:'#3e3a44',near:6,far:22,hemi:1.25,sun:0.55,sunC:'#9fb4dc',lamp:4.0,cor:0},
  cor:{fog:'#3a3530',near:6,far:20,hemi:1.05,sun:0.35,sunC:'#a8b8d8',lamp:0,cor:5.5},
};
let curLook=null;
function look(t){ const k=(t==='B'||t==='D'||t==='F')?'cor':'kit'; if(curLook===k) return; curLook=k; const L=LOOK[k]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=false; scene.background=new THREE.Color(L.fog); kLamp.intensity=L.lamp; corLamp.intensity=L.cor; }

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const SFX=[
  {f:0,name:'custom',file:'scene/ep1/sfx/lock_glass.mp3',gain:-4},{f:24,name:'custom',file:'scene/ep1/sfx/heartbeat.mp3',gain:-6},
  {f:K2+24,name:'custom',file:'scene/ep1/sfx/lock.mp3',gain:-4},{f:MAR+60,name:'beep',gain:-18},
  {f:K3+10,name:'custom',file:'scene/ep1/sfx/glass_crunch.mp3',gain:-6},{f:K3+100,name:'paper',gain:-8},
  {f:K4,name:'custom',file:'scene/ep1/sfx/city_hum.mp3',gain:-12},
  {f:K5+6,name:'door',gain:-6},{f:KLU+18,name:'custom',file:'scene/ep1/sfx/keys.mp3',gain:-6},{f:K5+92,name:'custom',file:'scene/ep1/sfx/door_slam.mp3',gain:-6},
  {f:K6,name:'custom',file:'scene/ep1/sfx/vibrate.mp3',gain:-6},{f:ROM-6,name:'beep',gain:-14},
  {f:K7+34,name:'custom',file:'scene/ep1/sfx/bottle.mp3',gain:-8},{f:GLASS-6,name:'whoosh',gain:-16},
  {f:K8+20,name:'custom',file:'scene/ep1/sfx/pencil.mp3',gain:-6},{f:KPI+30,name:'custom',file:'scene/ep1/sfx/pencil.mp3',gain:-8},
  {f:K9+6,name:'custom',file:'scene/ep1/sfx/creak.mp3',gain:-6},{f:K9b,name:'custom',file:'scene/ep1/sfx/vibrate.mp3',gain:-6},{f:K10+8,name:'custom',file:'scene/ep1/sfx/msg.mp3',gain:-6},
  {f:FREEZE,name:'custom',file:'scene/ep1/sfx/thump.mp3',gain:-2},{f:TOTAL-24,name:'custom',file:'scene/ep1/sfx/intercom.mp3',gain:-6},
];
const KEYF=[6,K2+24,MAR+20,K3+20,K3+70,K3+120,K4+50,K5+40,KLU+20,NEZD+10,K6+10,ROM+30,OPYS+10,K7+30,GLASS+40,K8+60,KPI+40,K9+30,K9b+30,K10+30,TOTAL-6];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map((t,i)=>[t[0]+i,t[1]])),setting:'custom',actors:actors.length,vo:'scene/ep1/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

// ---------- per frame ----------
const ff=f=>f>=FREEZE?FREEZE:f;   // freeze frame: actors stop
window.renderFrame=async function(f0,hero){
  const f=f0;
  const tk=takeAt(f); look(tk);
  S.applyCamera(ff(f),hero);
  S.sky.position.copy(camera.position);
  const fa=ff(f);
  const qa=[]; const H={};
  actors.forEach((a,i)=>{
    const s=TRACK[i](fa);
    if(!s){ a.card.visible=false; S.footShadows(i*2,{F:1,cx:0,z:0},{footL:[0,9,0],footR:[0,9,0]},fa); return; }
    a.card.visible=true;
    const R=rig(s.p,a.man.prop), e=EMO[i](fa);
    const st={F:s.F,cx:R.hip[0],z:s.z};
    a.man.draw(fa,R,prev(i,fa-1),prev(i,fa-2),e.w,e.blink,emptyFx(),R.hip[0]);
    S.placeCard(a.card,st,fa);
    S.footShadows(i*2,st,s.p,fa);
    H[i]={L:S.cardW(st,fa,R.handL),R:S.cardW(st,fa,R.handR),head:S.cardW(st,fa,R.head),st,F:s.F};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  const n=S.cardNormal(fa), nAng=Math.atan2(n[0],n[2]);
  const atHand=(o,h,off=0.12,dy=0)=>o.position.set(h[0]+n[0]*off,h[1]+dy,h[2]+n[2]*off);
  // doors
  bedDoor.setOpen(tk==='F'?0.14*sstep(K9,K9+12,f):0);
  frontDoor.setOpen(tk==='D'?(f<K5+86?sstep(K5,K5+12,f):1-sstep(K5+86,K5+94,f)):0);
  // lock key: Marina turns it (B)
  lockKey.visible=tk==='B'; lockKey.position.set(LOCK[0],LOCK[1],LOCK[2]+0.02); lockKey.rotation.set(0,0,-Math.PI/2*sstep(K2+14,K2+28,f)-Math.PI/2*sstep(K2+38,K2+50,f));
  // keys on the rack -> Petro's hand -> pocket
  keys.visible=tk==='D'; keys.position.set(CX-0.11,1.47,-2.93); keys.rotation.set(0,0,0);
  if(tk==='D'&&H[3]&&f>=KLU+6){ if(f<KLU+34) atHand(keys,H[3].R,0.1,-0.04); else keys.visible=false; }
  // Maksym's notebook behind his back
  notebook.visible=false; if(H[2]&&(tk==='C'||tk==='D')){ notebook.visible=true; const m=[(H[2].L[0]+H[2].R[0])/2,(H[2].L[1]+H[2].R[1])/2,(H[2].L[2]+H[2].R[2])/2]; notebook.position.set(m[0]-n[0]*0.04,m[1]+0.04,m[2]-n[2]*0.04); notebook.rotation.set(0,nAng,0.15); }
  // Marina's phone (B, D)
  mPhone.visible=false; if(H[1]&&(tk==='B'||tk==='D')){ mPhone.visible=true; atHand(mPhone,H[1].L,0.1,0.0); mPhone.rotation.set(0,nAng,0.2); }
  // table phone: vibrates and crawls to the edge; Oleksiy picks it up on Roman's call; buzzes again at K9b
  hPhone.visible=false; tPhone.visible=true; const buzz=(a,b)=>f>=a&&f<b?0.004*Math.sin(f*3.1):0;
  let px=KX-1.25+0.12*sstep(K6,ROM-16,f); if(f>=K7) px=KX-1.12; if(tk==='G') px=KX-1.12+0.06*sstep(K9b,K9b+30,f);
  tPhone.position.set(px+buzz(K6,ROM-14)+buzz(K9b,K10),0.79,-1.45); tPhone.rotation.set(-Math.PI/2,0,0.3+buzz(K6,ROM-14)*20);
  tPhone.userData.scr.material.color.set(((f>=K6&&f<ROM)||(tk==='G'))?'#bfe6ff':'#2a3036');
  if(tk==='E'&&f>=ROM-14&&f<K7&&H[0]){ tPhone.visible=false; hPhone.visible=true; atHand(hPhone,H[0].R,0.12,0.03); hPhone.rotation.set(-0.3,nAng,0); }
  if(tk==='G'&&f>=K10&&H[0]){ tPhone.visible=false; hPhone.visible=true; atHand(hPhone,H[0].R,0.12,0.03); hPhone.rotation.set(-0.3,nAng,0); }
  if(tk==='A'||tk==='C'){ tPhone.visible=true; }
  // debt sheet + pencil (E from K8)
  sheet.visible=tk==='E'&&f>=K8-20||tk==='G'; pencil.visible=false;
  if(tk==='E'&&f>=K8){ const k1=sstep(K8+10,K8+70,f), k2=sstep(K8+75,K8+110,f), k3=sstep(KPI+10,KPI+60,f); const key=[k1,k2,k3].map(v=>v.toFixed(2)).join(); if(key!==sheetKey){ sheetKey=key; drawSheet(k1,k2,k3); }
    let u=0.5,v=0.5; if(k1<0.5){ u=0.08+0.84*k1*2; v=0.42; } else if(k1<1){ u=0.5; v=0.42+0.53*(k1-0.5)*2; } else if(k2<1&&f<KPI){ u=0.1+0.38*k2; v=0.4+0.03*Math.sin(f*1.3); } else { u=0.52+0.38*k3; v=0.4+0.03*Math.sin(f*1.3); }
    const p=SH(u,v); pencil.visible=true; pencil.position.set(p[0]+0.03,p[1]+0.07,p[2]+0.02); pencil.rotation.set(0.5,0,-0.6); }
  // bottle: pushed aside at K7+34
  tBottle.position.set(KX-1.38-0.18*sstep(K7+30,K7+40,f)*(f<K9?1:1),0.785,-1.42);
  // glass overlay (the oven glass reflection), black hard-in
  glass.visible=false; black.visible=false; const d=new THREE.Vector3(); camera.getWorldDirection(d);
  if(tk==='E'&&f>=GLASS&&f<K8){ const k=sstep(GLASS,GLASS+4,f)*(1-sstep(K8-6,K8,f)); glass.visible=k>0.01; glass.position.copy(camera.position).addScaledVector(d,0.3); glass.scale.set(0.42,0.75,1); glass.material.opacity=k; }
  epBadge.visible=false; if(f>=VO5&&H[0]){ const k=sstep(VO5,VO5+6,f); epBadge.visible=true; epBadge.position.copy(camera.position).addScaledVector(d,0.5); const up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion); epBadge.position.addScaledVector(up,-0.12); epBadge.scale.set(0.26*k,0.076*k,1); }
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
