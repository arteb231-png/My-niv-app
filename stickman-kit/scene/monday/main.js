// scene/monday/main.js — «Нове життя з понеділка» (comedy, narrated, ElevenLabs voice, 54.6 s).
// Takes: A bedroom (hook + alarm) · B stairwell (lift «РЕМОНТ») · C park (jog, benches) · D cafe (salad… croissants, phone)
// · E office (birthday cake) · F bedroom evening (summary board, decision, button «понеділок №237»).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { buildLocation } from '../../engine/locations.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, gesture, fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';
import { ballistic } from '../../engine/fx.js';

const S=createStage({setting:'empty', autoHaze:true, seed:237});
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/monday/vo_timing.json',{seconds:54.6});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const PE=id=>Math.round(PH(id).end*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—…]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats ----------
const ALARM=PS('alarm'), SHOS=WD('alarm','шоста'), SYOM=WD('alarm','сьома'), VOS=WD('alarm','восьма');
const LIFTW=WD('lift','ліфта'), REM=WD('lift','ремонт'), STAIRS=PS('stairs'), PISH=WD('stairs','пішки');
const JOG=PS('jog'), STO=WD('bench','сто'), KOZH=WD('bench','кожною'), OSOB=WD('bench','особисто');
const DIET=PS('diet'), ORDER=PS('order'), SALAT=WD('order','салат'), KRUA=WD('order','круасан'), DVA=WD('order','два');
const PHONE=PS('phone'), ZHYT=WD('phone','життя'), REPLY=PS('reply'), TRYM=WD('reply','тримаюсь'), DOI=WD('reply','доїдає'), TRET=WD('reply','третій');
const OFF=PS('office'), TORT=WD('office','тортом'), CAKE=PS('cake'), REFUSE=PS('refuse'), NEVV=WD('refuse','неввічливо');
const EVE=PS('evening'), PIDS=WD('evening','підсумки'), SUM=PS('sum'), DIET2=WD('sum','дієта'), LIFT2=WD('sum','ліфт'), ZRAD=WD('sum','зрадник');
const DEC=PS('decision'), NOVE=WD('decision','нове'), NAST=WD('decision','наступного'), BTN=PS('button'), N237=WD('button','двісті');
const CUT={B:PS('lift')-3, C:JOG-3, D:DIET-3, E:OFF-3, F:EVE-3};
const TAKES=[['A',0,CUT.B],['B',CUT.B,CUT.C],['C',CUT.C,CUT.D],['D',CUT.D,CUT.E],['E',CUT.E,CUT.F],['F',CUT.F,TOTAL]];
const takeAt=f=>{ for(const t of TAKES) if(f>=t[1]&&f<t[2]) return t[0]; return 'F'; };

// ---------- locations: presets placed far apart on x ----------
const RM=0, HW=-80, PK=-160, CF=-240, OF=-320;
function placeLoc(name,DX){ const before=new Set(scene.children); if(name==='room') S.buildSetting('room'); else buildLocation(S,name,S.built); for(const c of [...scene.children]) if(!before.has(c)) c.position.x+=DX; }
placeLoc('room',RM); const roomWin=(S.built.windows||[])[0];
// the preset table + chairs stand where Petro acts: hide them
for(const c of scene.children) if(c.isMesh&&c.position.y<1&&c.position.z>-2.0&&c.position.z<-1.2&&c.position.x>-1.1&&c.position.x<1.7) c.visible=false;
placeLoc('hallway',HW); placeLoc('park',PK); placeLoc('cafe',CF); placeLoc('office',OF);

const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.parent){ o.parent.add(m); m.castShadow=true; m.receiveShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function cyl(rt,rb,h,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||20,1,!!o.open),mat(c)); m.position.set(x,y,z); if(o.parent){ o.parent.add(m); m.castShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function textTex(w,h,draw){ return ctex(w,h,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; draw(g,W,H); }); }
function plane(w,h,tex,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!!o.transparent,side:THREE.DoubleSide,fog:o.fog??true})); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; (o.parent||scene).add(m); return m; }
const sprite=(map,s=1)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false})); m.scale.set(s,s,1); m.layers.set(1); m.visible=false; scene.add(m); return m; };
const dynCanvas=(w,h)=>{ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; return {cv,t,g:cv.getContext('2d')}; };

// ===== A/F: bedroom (x≈0) =====
const CAL=dynCanvas(600,760); let calKey='';
function drawCal(stage){ if(calKey===stage) return; calKey=stage; const g=CAL.g, W=600, H=760; g.fillStyle='#fbf6ea'; g.fillRect(0,0,W,H); g.fillStyle='#d23a2e'; g.fillRect(0,0,W,170);
  g.fillStyle='#fff'; g.font='bold 84px DejaVu Sans'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('ПОНЕДІЛОК',W/2,92);
  g.strokeStyle=INK; g.lineWidth=10; g.strokeRect(5,5,W-10,H-10); g.fillStyle=INK; g.font='bold 250px DejaVu Sans'; g.fillText('1',W/2,370); if(stage==='next'){ g.strokeStyle='#d23a2e'; g.lineWidth=22; g.beginPath(); g.moveTo(170,230); g.lineTo(430,480); g.moveTo(430,230); g.lineTo(170,480); g.stroke(); }
  g.font='bold 64px DejaVu Sans'; g.fillStyle='#2f62c4';
  if(stage==='next'){ g.fillStyle='#d23a2e'; g.font='bold 58px DejaVu Sans'; g.fillText('НОВЕ ЖИТТЯ —',W/2,560); g.fillText('З НАСТУПНОГО!',W/2,640); g.strokeStyle='#d23a2e'; g.lineWidth=12; g.beginPath(); g.ellipse(W/2,600,270,110,-0.05,0,7); g.stroke(); }
  else { g.fillText('НОВЕ',W/2,560); g.fillText('ЖИТТЯ!',W/2,640); g.strokeStyle='#d23a2e'; g.lineWidth=12; g.beginPath(); g.ellipse(W/2,370,170,150,0.1,0,7); g.stroke(); }
  CAL.t.needsUpdate=true; }
drawCal('one');
const CALX=RM+0.75, CALY=1.75, CALZ=-3.47; plane(0.62,0.78,CAL.t,CALX,CALY,CALZ);
// bed + nightstand + alarm clock
const BEDX=RM+2.75, BEDZ=-2.55;
box(1.8,0.34,0.9,'#7a5232',BEDX,0.2,BEDZ); box(1.72,0.14,0.84,'#f1ece0',BEDX,0.43,BEDZ); box(0.1,0.95,0.92,'#6b4428',BEDX+0.93,0.47,BEDZ); box(0.3,0.1,0.5,'#f4efe2',BEDX+0.66,0.55,BEDZ);
const blanket=box(1.1,0.1,0.88,'#4f86e0',BEDX-0.2,0.53,BEDZ);
box(0.5,0.55,0.42,'#8a5a32',RM+1.45,0.275,-2.9);
const clock=new THREE.Group(); clock.position.set(RM+1.45,0.68,-2.85); scene.add(clock);
{ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.06,20),toon('#d23a2e')); b.rotation.x=Math.PI/2; clock.add(b);
  const face=new THREE.Mesh(new THREE.CircleGeometry(0.08,20),new THREE.MeshBasicMaterial({color:'#fbf6ea'})); face.position.z=0.032; clock.add(face);
  for(const s of [-1,1]){ const bell=new THREE.Mesh(new THREE.SphereGeometry(0.045,10,8,0,Math.PI*2,0,Math.PI/2),toon('#e8b730')); bell.position.set(s*0.07,0.1,0); bell.rotation.z=-s*0.5; clock.add(bell); }
  const hand=new THREE.Mesh(new THREE.BoxGeometry(0.008,0.06,0.005),new THREE.MeshBasicMaterial({color:INK})); hand.position.set(0,0.025,0.035); clock.add(hand);
  clock.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); }
// evening flip-chart with the honest summary
const FCX=RM-1.25, FCZ=-2.55; box(0.05,1.6,0.05,'#6b4428',FCX-0.5,0.8,FCZ); box(0.05,1.6,0.05,'#6b4428',FCX+0.5,0.8,FCZ);
const FC=dynCanvas(900,820); let fcKey=-1;
function drawFC(k){ if(k===fcKey) return; fcKey=k; const g=FC.g, W=900, H=820; g.fillStyle='#fbfaf4'; g.fillRect(0,0,W,H); g.strokeStyle='#7a8792'; g.lineWidth=12; g.strokeRect(6,6,W-12,H-12);
  g.textAlign='left'; g.textBaseline='middle'; g.fillStyle='#2f62c4'; g.font='bold 76px DejaVu Sans'; g.fillText('ПІДСУМКИ:',50,95);
  const rows=[['Пробіжка — 100 м',INK],['Дієта — 3 круасани',INK],['           + торт',INK],['Ліфт — ЗРАДНИК!','#d23a2e']];
  g.font='bold 62px DejaVu Sans'; rows.forEach((r,i)=>{ if(i<k){ g.fillStyle=r[1]; g.fillText(r[0],50,250+i*150); } });
  if(k>=1){ g.strokeStyle='#d23a2e'; g.lineWidth=9; g.beginPath(); g.moveTo(40,250); g.lineTo(560,250); g.stroke(); }
  FC.t.needsUpdate=true; }
drawFC(0);
const flip=plane(1.15,1.05,FC.t,FCX,1.35,FCZ+0.04);
const lampL=new THREE.PointLight('#ffc98a',0,8,1.3); lampL.position.set(RM+0.2,2.4,-0.8); scene.add(lampL);
S.pot(RM-3.2,1.3,1.1,'#b55a3c'); S.crate(RM+3.6,1.2,0.8,0.3);

// ===== B: stairwell (x≈-80) =====
const repT=textTex(620,360,(g,W,H)=>{ g.fillStyle='#f6e04a'; g.fillRect(0,0,W,H); for(let i=-4;i<12;i++){ g.fillStyle=i%2?'#211712':'#f6e04a'; g.beginPath(); g.moveTo(i*60,0); g.lineTo(i*60+40,0); g.lineTo(i*60-20,60); g.lineTo(i*60-60,60); g.fill(); }
  g.strokeStyle=INK; g.lineWidth=12; g.strokeRect(6,6,W-12,H-12); g.fillStyle='#b82a20'; g.font='bold 120px DejaVu Sans'; g.fillText('РЕМОНТ',W/2,190); g.fillStyle=INK; g.font='bold 46px DejaVu Sans'; g.fillText('до понеділка',W/2,295); });
const repSign=plane(0.72,0.42,repT,HW-1.35,1.25,-3.33);
const nineT=textTex(320,200,(g,W,H)=>{ g.fillStyle='#ece3d2'; g.fillRect(0,0,W,H); g.strokeStyle=INK; g.lineWidth=10; g.strokeRect(5,5,W-10,H-10); g.fillStyle=INK; g.font='bold 120px DejaVu Sans'; g.fillText('9',W/2,H/2+6); });
plane(0.36,0.22,nineT,HW+0.15,2.35,-3.47);

// ===== D: cafe props (x≈-240) =====
const croiss=[]; for(let i=0;i<3;i++){ const g=new THREE.Group(); const t=new THREE.Mesh(new THREE.TorusGeometry(0.075,0.034,8,14,Math.PI*1.25),toon('#d9953c',{emissive:'#3a2000'})); t.rotation.z=-Math.PI*0.12; g.add(t); g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(g); g.visible=false; croiss.push(g); }
const salad=new THREE.Group(); { const b=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.07,0.07,16),toon('#f4efe2')); salad.add(b); for(let i=0;i<6;i++){ const l=new THREE.Mesh(new THREE.SphereGeometry(0.04,8,6),toon(i%2?'#5f9a3a':'#7fbf4a')); l.position.set(Math.cos(i)*0.05,0.05,Math.sin(i)*0.05); salad.add(l); } salad.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(salad); salad.visible=false; }
const plate=cyl(0.16,0.14,0.02,'#f6efe2',CF+1.15,0.78,-2.0,{seg:20});
const phone=new THREE.Group(); { const b=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.13,0.012),toon('#22262a')); phone.add(b); const s=new THREE.Mesh(new THREE.PlaneGeometry(0.058,0.11),new THREE.MeshBasicMaterial({color:'#9fd8ff'})); s.position.z=0.007; phone.add(s); scene.add(phone); phone.visible=false; }

// ===== E: office birthday cake =====
const cake=new THREE.Group(); { cyl(0.17,0.17,0.12,'#f3d9e6',0,0,0,{parent:cake}); cyl(0.175,0.175,0.03,'#e05a68',0,0.06,0,{parent:cake}); cyl(0.19,0.19,0.015,'#f6efe2',0,-0.065,0,{parent:cake});
  for(let i=0;i<3;i++){ const a=i*2.1; cyl(0.008,0.008,0.07,['#2f62c4','#e8b730','#3f8a5c'][i],Math.cos(a)*0.08,0.11,Math.sin(a)*0.08,{parent:cake,seg:6}); } scene.add(cake); cake.visible=false; }
const flameT=ctex(64,64,g=>{ const gr=g.createRadialGradient(32,32,2,32,32,30); gr.addColorStop(0,'rgba(255,240,180,1)'); gr.addColorStop(0.4,'rgba(255,170,60,0.8)'); gr.addColorStop(1,'rgba(255,120,0,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); });
const flames=[0,1,2].map(()=>sprite(flameT,0.06));
const burstT=(txt,col='#d23a2e')=>textTex(1024,420,(g,W,H)=>{ g.fillStyle='#fff6d6'; g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, r=i%2?0.42:0.5; g.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*H*r*0.95); } g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=14; g.stroke();
  g.fillStyle=col; g.font='bold 150px DejaVu Sans'; g.lineWidth=10; g.strokeText(txt,W/2,H/2+6); g.fillText(txt,W/2,H/2+6); });
const burstRing=sprite(burstT('ДЗЗЗИНЬ!'),1), burstVos=sprite(burstT('ВОСЬМА?!'),1);
const sweatT=ctex(64,64,g=>{ g.fillStyle='#9fd8ff'; g.beginPath(); g.moveTo(32,4); g.quadraticCurveTo(58,40,32,60); g.quadraticCurveTo(6,40,32,4); g.fill(); g.strokeStyle=INK; g.lineWidth=4; g.stroke(); });
const drops=[]; for(let i=0;i<6;i++) drops.push(sprite(sweatT,0.08));

// ---------- actors ----------
const actors=await S.loadActors(['specs/petro.json','specs/barista.json','specs/colleague.json']);
const AA=actors.map(a=>({P:a.man.prop,M:a.man.spec.motion}));
const armL=i=>AA[i].P.LUA+AA[i].P.LLA;
function mixPose(a,b,t){ const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; if(Array.isArray(vb)) o[k]=vb.map((v,j)=>typeof v==='number'?lerp(va[j]??v,v,t):v); else if(typeof vb==='number') o[k]=lerp(va,vb,t); else o[k]=t<0.5?va:vb; } return o; }
function shiftY(p,dy){ if(!dy) return p; const q={...p}; for(const k of ['hip','footL','footR','handL','handR']) if(q[k]){ q[k]=q[k].slice(); q[k][1]+=dy; } return q; }
function shiftX(p,dx){ if(!dx) return p; const q={...p}; for(const k of ['hip','footL','footR','handL','handR']) if(q[k]){ q[k]=q[k].slice(); q[k][0]+=dx; } return q; }
const seqp=(list,bl=7)=>f=>{ let i=0; while(i+1<list.length&&f>=list[i+1][0]) i++; const cur=list[i][1](f); if(i>0&&f<list[i][0]+bl){ return mixPose(list[i-1][1](f),cur,sstep(list[i][0],list[i][0]+bl,f)); } return cur; };
function track(segs){ return f=>{ for(let i=0;i<segs.length;i++){ const s=segs[i]; if(f>=s.f0&&f<s.f1){ let p=s.pose(f); const pv=segs[i-1];
      if(s.bl&&pv&&pv.f1===s.f0&&pv.F===s.F&&f<s.f0+s.bl) p=mixPose(pv.pose(f),p,sstep(s.f0,s.f0+s.bl,f)); const dy=s.dy?s.dy(f):0, dx=s.dx?s.dx(f):0; return {F:s.F,z:s.z,p:shiftX(shiftY(p,dy),dx),dy,seg:s}; } } return null; }; }
const G=(i,name,F,x,f0,f1,o)=>gesture(name,AA[i].P,AA[i].M,F,x,f0,f1,o);
const M_=(i,F,x,o={})=>()=>mk(AA[i].P,F,{x,...o});
const W_=(i,F,f0,f1,x0,x1,T=20,o={})=>walker(AA[i].P,AA[i].M,f0,f1,F*x0,F*x1,T,o);

// 0 · Petro
const A0=armL(0), P0=AA[0].P, LEG0=P0.LTH+P0.LSH;
const sit=(F,x,seat,o={})=>M_(0,F,x,{hipY:seat+0.06,fl:[0.3,0,0],fr:[0.36,0,0],...o});
const PBX=BEDX-0.15, P_HOOKX=RM+0.05;
const trP=track([
  {f0:0,f1:ALARM-3,F:1,z:-1.7,pose:seqp([[0,M_(0,1,P_HOOKX,{tilt:-0.08,hl:[-0.1,-A0*0.6],hr:[-0.08,-A0*0.55]})],[20,G(0,'point',1,P_HOOKX,20,52)],[62,G(0,'cheer',1,P_HOOKX,62,100)],[100,M_(0,1,P_HOOKX,{lean:-0.06,hl:[-0.12,-A0*0.5],hr:[-0.1,-A0*0.45]})]])},
  {f0:ALARM-3,f1:VOS-2,F:-1,z:BEDZ,dx:f=>f>SHOS-4?0.006*Math.sin(f*3.1):0,pose:seqp([[ALARM-3,M_(0,-1,PBX,{lean:-0.35,tilt:0.3,hl:[0.05,-A0*0.2],hr:[0.08,-A0*0.25]})],[SYOM,M_(0,-1,PBX,{lean:-0.25,tilt:0.25,hl:[0.25,A0*0.1],hr:[0.08,-A0*0.25]})]])},
  {f0:VOS-2,f1:CUT.B,F:-1,z:BEDZ+0.75,dy:f=>-0.2*(1-sstep(VOS-2,VOS+8,f)),pose:seqp([[VOS-2,G(0,'jump',-1,PBX,VOS-2,VOS+16,{to:RM+1.85})],[VOS+16,G(0,'scared',-1,RM+1.85,VOS+16,CUT.B)]])},
  {f0:CUT.B,f1:LIFTW+8,F:-1,z:-2.55,pose:G(0,'run',-1,HW+1.6,CUT.B,LIFTW+8,{to:HW-0.6})},
  {f0:LIFTW+8,f1:CUT.C,F:-1,z:-2.55,bl:6,pose:seqp([[LIFTW+8,M_(0,-1,HW-0.6,{lean:0.15,hl:[0.4,-A0*0.1],hr:[0.1,-A0*0.8]})],[REM+2,G(0,'scared',-1,HW-0.6,REM+2,REM+16)],[REM+18,G(0,'facepalm',-1,HW-0.6,REM+18,STAIRS+16)],[STAIRS+16,G(0,'cry',-1,HW-0.6,STAIRS+16,PISH)],[PISH,G(0,'run',-1,HW-0.6,PISH,CUT.C,{to:HW-3.2})]])},
  {f0:CUT.C,f1:STO,F:1,z:-1.45,pose:G(0,'run',1,PK-4.4,CUT.C,STO,{to:PK-1.7})},
  {f0:STO,f1:KOZH-2,F:1,z:-2.55,pose:seqp([[STO,sit(1,PK-2.1,0.42,{lean:-0.25,tilt:0.25,hl:[-0.25,-A0*0.4],hr:[0.25,-A0*0.45]})],[STO+30,sit(1,PK-2.1,0.42,{lean:-0.35,tilt:0.3,hl:[-0.3,-A0*0.3],hr:[0.3,-A0*0.35]})]])},
  {f0:KOZH-2,f1:CUT.D,F:-1,z:-2.75,pose:seqp([[KOZH-2,sit(-1,PK+2.35,0.42,{lean:-0.3,tilt:-0.25,hl:[-0.35,A0*0.05],hr:[0.35,-A0*0.1]})],[OSOB,sit(-1,PK+2.35,0.42,{lean:-0.15,tilt:-0.35,hl:[0.3,-A0*0.25],hr:[0.25,-A0*0.3]})]])},
  {f0:CUT.D,f1:PHONE-3,F:-1,z:-1.55,pose:seqp([[CUT.D,W_(0,-1,CUT.D,DIET+40,CF+0.4,CF-1.25,20,{lean:0.05})],[DIET+40,M_(0,-1,CF-1.25,{tilt:-0.15,lean:-0.04,hl:[-0.08,-A0*0.55],hr:[-0.06,-A0*0.5]})],[SALAT-4,G(0,'point',-1,CF-1.25,SALAT-4,SALAT+18)],[KRUA-6,M_(0,-1,CF-1.25,{lean:0.18,tilt:0.1,hl:[0.4,-A0*0.15],hr:[0.05,-A0*0.8]})],[DVA-2,M_(0,-1,CF-1.25,{lean:0.08,tilt:-0.1,hl:[0.05,-A0*0.8],hr:[0.2,A0*0.55]})]])},
  {f0:PHONE-3,f1:CUT.E,F:1,z:-2.05,pose:seqp([[PHONE-3,sit(1,CF+0.62,0.45,{lean:0.08,hl:[0.22,-A0*0.15],hr:[0.24,-A0*0.4]})],[TRYM-6,sit(1,CF+0.62,0.45,{lean:0.05,tilt:0.12,hl:[0.22,-A0*0.15],hr:[0.2,-A0*0.25]})],[DOI-4,sit(1,CF+0.62,0.45,{lean:0.02,tilt:-0.05,hl:[0.22,-A0*0.15],hr:[0.12,A0*0.25]})]])},
  {f0:CUT.E,f1:CUT.F,F:1,z:-1.4,pose:seqp([[CUT.E,M_(0,1,OF-1.0,{lean:0.15,hl:[0.3,-A0*0.4],hr:[0.33,-A0*0.36]})],[TORT,M_(0,1,OF-1.0,{tilt:-0.1})],[CAKE+10,G(0,'think',1,OF-1.0,CAKE+10,REFUSE)],[REFUSE,G(0,'shrug',1,OF-1.0,REFUSE,REFUSE+20)],[REFUSE+20,M_(0,1,OF-1.0,{lean:0.08,hl:[0.3,-A0*0.25],hr:[0.33,-A0*0.2]})]])},
  {f0:CUT.F,f1:DEC,F:-1,z:-1.85,pose:seqp([[CUT.F,M_(0,-1,RM-0.25,{lean:-0.04,tilt:0.1,hl:[-0.1,-A0*0.7],hr:[0.05,-A0*0.6]})],[PIDS,G(0,'think',-1,RM-0.25,PIDS,SUM)],[SUM,G(0,'point',-1,RM-0.25,SUM,SUM+20)],[DIET2,G(0,'point',-1,RM-0.25,DIET2,DIET2+20)],[LIFT2,G(0,'angry_stomp',-1,RM-0.25,LIFT2,ZRAD+20)]])},
  {f0:DEC,f1:TOTAL,F:1,z:-1.85,pose:seqp([[DEC,M_(0,1,RM-0.25,{tilt:-0.08,hl:[0.1,-A0*0.8],hr:[0.05,-A0*0.82]})],[NOVE,G(0,'cheer',1,RM-0.25,NOVE,NAST+10)],[NAST+10,G(0,'point',1,RM-0.25,NAST+10,BTN)],[BTN+8,M_(0,1,RM-0.25,{lean:-0.05,tilt:0.12,hl:[-0.1,-A0*0.5],hr:[-0.08,-A0*0.45]})],[N237,G(0,'laugh',1,RM-0.25,N237,TOTAL)]])},
]);
// 1 · barista
const A1=armL(1);
const trB=track([{f0:CUT.D,f1:PHONE-3,F:1,z:-1.95,pose:seqp([[CUT.D,M_(1,1,CF-2.45,{tilt:-0.05})],[ORDER,M_(1,1,CF-2.45,{lean:0.1,hl:[0.3,-A1*0.4],hr:[0.25,-A1*0.5]})],[SALAT+6,M_(1,1,CF-2.45,{lean:0.15,hl:[0.4,-A1*0.25],hr:[0.38,-A1*0.3]})],[KRUA+4,G(1,'scared',1,CF-2.45,KRUA+4,KRUA+18)],[DVA+2,G(1,'facepalm',1,CF-2.45,DVA+2,PHONE)]])}]);
// 2 · colleague
const A2=armL(2); const cakeHold=x=>M_(2,-1,x,{lean:0.05,hl:[0.3,-A2*0.2],hr:[0.26,-A2*0.25]});
const trC=track([{f0:CUT.E,f1:CUT.F,F:-1,z:-1.3,pose:seqp([[CUT.E,f=>shiftY(W_(2,-1,CUT.E,CAKE-4,OF+2.2,OF-0.15,20)(f),0)],[CAKE-4,cakeHold(OF-0.15)],[CAKE+4,M_(2,-1,OF-0.15,{lean:-0.05,tilt:0.12,hl:[0.25,A2*0.25],hr:[0.2,A2*0.3]})],[REFUSE-6,cakeHold(OF-0.15)],[REFUSE+20,G(2,'cheer',-1,OF-0.15,REFUSE+20,REFUSE+60)],[NEVV+20,M_(2,-1,OF-0.15,{tilt:0.1})]])}]);
const TRACK=[trP,trB,trC];
const EMO=[
  makeEmotionTrack([[0,'smug'],[62,'joy'],[ALARM,'neutral'],[SHOS,'sad'],[VOS-2,'shock'],[VOS+16,'fear'],[CUT.B,'fear'],[REM,'shock'],[REM+18,'sad'],[STAIRS+16,'cry'],[CUT.C,'happy'],[JOG+40,'fear'],[STO,'cry'],[KOZH,'sad'],[OSOB,'happy'],[CUT.D,'smug'],[SALAT,'happy'],[KRUA-6,'surprise'],[DVA,'joy'],[PHONE,'happy'],[ZHYT,'surprise'],[TRYM,'smug'],[DOI,'joy'],[CUT.E,'neutral'],[TORT,'surprise'],[CAKE+10,'sad'],[REFUSE,'smug'],[NEVV,'joy'],[CUT.F,'neutral'],[SUM,'sad'],[LIFT2,'anger'],[DEC,'neutral'],[NOVE,'joy'],[BTN+8,'smug'],[N237,'laugh']],[30,ALARM+30,CUT.C+20,CUT.D+20,PHONE+40,CUT.E+30,CUT.F+20,DEC+15]),
  makeEmotionTrack([[0,'happy'],[SALAT,'joy'],[KRUA+4,'surprise'],[DVA,'smug']],[CUT.D+20,SALAT+30]),
  makeEmotionTrack([[0,'joy'],[CAKE,'laugh'],[REFUSE,'happy'],[REFUSE+20,'joy']],[CUT.E+20,CAKE+40]),
];
const env=T.lipsync&&T.lipsync.env||[];
const talkIn=(ranges)=>f=>{ for(const [a,b] of ranges) if(f>=a&&f<=b) return env[f]??0; return null; };
actors[0].man.setLife({talk:talkIn([[ORDER-2,PE('order')+2]])});
actors[2].man.setLife({talk:talkIn([[CAKE-2,PE('cake')+2]])});
actors[0].man.setFaceFx(faceFx(fx('sparks',62,100),fx('question',SHOS,SYOM+10),fx('sweat',VOS,CUT.B),fx('sweat',CUT.B,CUT.C),fx('exclamation',REM,REM+30),fx('sweat',JOG+30,CUT.D),fx('steam',STO,KOZH),fx('hearts',OSOB,CUT.D),fx('hearts',KRUA,DVA+20),fx('blush',DOI,CUT.E),fx('question',CAKE+10,REFUSE),fx('blush',NEVV,CUT.F),fx('red_face',LIFT2,ZRAD+30),fx('steam',ZRAD,ZRAD+30),fx('sparks',NOVE,NAST+10)));
actors[1].man.setFaceFx(faceFx(fx('exclamation',KRUA+4,KRUA+30),fx('sweat',DVA,PHONE)));
actors[2].man.setFaceFx(faceFx(fx('sparks',CAKE,CAKE+40),fx('hearts',REFUSE+20,REFUSE+60)));

// ---------- comic overlays ----------
S.counter({from:360,to:480,f0:SHOS-6,f1:VOS+20,label:'БУДИЛЬНИК',style:'timer',pos:'top-right'});
S.counter({from:9,to:1,f0:PISH-6,f1:CUT.C-2,label:'ПОВЕРХ',style:'score',pos:'top-left'});
S.counter({from:0,to:100,f0:JOG+6,f1:STO,label:'ПРОБІЖКА',style:'score',suffix:' м',pos:'top-right'});
S.thoughtBubble(actors[0],{text:'салат…',icon:'food',f0:DIET+20,f1:SALAT-6,side:'right'});
S.callout({target:[CF-1.45,1.42,-2.35],text:'круасани!',f0:KRUA,f1:PHONE-6,dir:'tr'});
S.phoneScreen({sender:'Дружина',time:'12:37',messages:[{text:'Ну як нове життя?',me:false,at:ZHYT-24},{text:'Тримаюсь!',me:true,at:TRYM}],f0:PHONE+6,f1:DOI+4,side:'right',typing:true,battery:12});
S.counter({from:3,to:3,f0:TRET-2,f1:CUT.E-2,label:'КРУАСАН',style:'badge',prefix:'№',pos:'top-right'});
S.callout({target:actors[2],text:'з днем народження!',f0:CAKE+4,f1:REFUSE-4,dir:'auto'});
S.counter({from:237,to:237,f0:N237-4,f1:TOTAL,label:'ПОНЕДІЛОК',style:'badge',prefix:'№',pos:'top-center'});

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sHook=sub(0,P_HOOKX,-1.7), P_cal=pointSubject([CALX,CALY,CALZ],0.95), sBed=sub(0,PBX,BEDZ), P_clock=pointSubject([RM+1.45,0.7,-2.85],0.5), sUp=sub(0,RM+1.85,BEDZ+0.75);
const sLift=sub(0,HW-0.6,-2.55), P_lift=pointSubject([HW-1.35,1.25,-3.35],1.0), sRunIn=sub(0,HW+0.6,-2.55);
const sJog=sub(0,PK-2.6,-1.45), sB1=sub(0,PK-2.1,-2.55), sB2=sub(0,PK+2.35,-2.75);
const sPc=sub(0,CF-1.25,-1.55), sBar=sub(1,CF-2.45,-1.95), P_case=pointSubject([CF-1.45,1.3,-2.5],0.75), sPt=sub(0,CF+0.62,-2.05), P_plate=pointSubject([CF+1.15,0.85,-2.0],0.5);
const sPo=sub(0,OF-1.0,-1.4), sCo=sub(2,OF-0.15,-1.3);
const sPe=sub(0,RM-0.25,-1.85), P_fc=pointSubject([FCX,1.35,FCZ],1.15);
const cam=autoCamera([
  {at:0,size:'MS',subj:groupSubject(sHook,P_cal),first:'flyin',move:'push',az:22,label:'hook: Petro & the calendar'},
  {at:52,size:'INSERT',subj:P_cal,move:'push',az:16,label:'INSERT «понеділок — нове життя»'},
  {at:72,size:'MS',subj:sHook,move:'push',az:26,label:'MS cheer'},
  {at:ALARM-3,cut:true,size:'MS',subj:groupSubject(sBed,P_clock),move:'drift',az:24,label:'cut: in bed, alarm'},
  {at:SYOM,size:'MS',subj:groupSubject(sBed,P_clock),move:'push',az:20,label:'MS ringing clock'},
  {at:VOS-4,size:'MS',subj:groupSubject(sUp,P_clock),move:'pull',az:28,label:'MS «Восьма!» jump'},
  {at:CUT.B,cut:true,size:'WS',subj:groupSubject(sLift,sRunIn),move:'drift',az:26,label:'cut: stairwell run'},
  {at:REM-4,size:'INSERT',subj:P_lift,move:'push',az:16,label:'INSERT «РЕМОНТ»'},
  {at:STAIRS,size:'MCU',subj:sLift,move:'push',az:28,label:'MCU despair'},
  {at:PISH,size:'MS',subj:groupSubject(sLift,sub(0,HW-2.4,-2.55)),move:'pull',az:24,label:'MS off to the stairs'},
  {at:CUT.C,cut:true,size:'WS',subj:groupSubject(sub(0,PK-4.0,-1.45),sJog),move:'flyby',az:24,label:'cut: park jog'},
  {at:STO,size:'MS',subj:sB1,move:'push',az:24,label:'bench #1'},
  {at:KOZH-2,cut:true,size:'MS',subj:sB2,move:'push',az:-22,label:'cut: bench #2'},
  {at:OSOB,size:'MCU',subj:sB2,move:'push',az:-18,label:'MCU «особисто»'},
  {at:CUT.D,cut:true,size:'WS',subj:groupSubject(sPc,sBar),move:'drift',az:24,label:'cut: cafe'},
  {at:SALAT,size:'MCU',subj:sPc,move:'push',az:28,label:'MCU «салат»'},
  {at:KRUA-4,size:'MS',subj:groupSubject(sPc,P_case),move:'push',az:14,label:'MS pastry case'},
  {at:DVA-2,size:'MS',subj:groupSubject(sPc,sBar),move:'arc',az:26,label:'MS «два!»'},
  {at:PHONE-3,cut:true,size:'MS',subj:groupSubject(sPt,P_plate),move:'drift',az:22,label:'cut: table, phone'},
  {at:DOI-2,size:'MCU',subj:sPt,move:'push',az:26,label:'MCU third croissant'},
  {at:CUT.E,cut:true,size:'MS',subj:groupSubject(sPo,sCo),move:'drift',az:24,label:'cut: office, cake'},
  {at:CAKE+4,size:'MS',subj:groupSubject(sPo,sCo),move:'push',az:20,label:'MS colleague'},
  {at:REFUSE-2,size:'MS',subj:groupSubject(sPo,sCo),move:'push',az:28,label:'MS can’t refuse'},
  {at:CUT.F,cut:true,size:'MS',subj:groupSubject(sPe,P_fc),move:'drift',az:22,label:'cut: evening summary'},
  {at:SUM,size:'INSERT',subj:P_fc,move:'push',az:14,label:'INSERT summary board'},
  {at:LIFT2-4,size:'MCU',subj:sPe,move:'push',az:26,label:'MCU «зрадник»'},
  {at:DEC,size:'MS',subj:groupSubject(sPe,P_cal),move:'arc',az:24,label:'MS decision'},
  {at:NAST,size:'INSERT',subj:P_cal,move:'push',az:16,label:'INSERT «з наступного!»'},
  {at:BTN,size:'MS',subj:sPe,move:'pull',az:26,label:'MS button №237'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:VOS,frames:12,amp:0.6}); dutch(S,{from:VOS-2,to:VOS+24,deg:6});
impactShake(S,{at:REM,frames:8,amp:0.35}); impactShake(S,{at:ZRAD,frames:10,amp:0.45});

// ---------- looks ----------
const LOOK={
  A:{fog:'#efe0c6',near:7,far:30,hemi:2.1,sun:2.2,sunC:'#ffe0b0',sky:false,lamp:0,win:'#ffe9b8'},
  B:{fog:'#e3dccb',near:7,far:30,hemi:2.0,sun:1.4,sunC:'#fff0d8',sky:false},
  C:{fog:'#e6d9c2',near:12,far:70,hemi:1.9,sun:3.2,sunC:'#ffd49a',sky:true},
  D:{fog:'#ecdcc0',near:7,far:30,hemi:2.0,sun:1.8,sunC:'#ffe0b0',sky:false},
  E:{fog:'#e6e8ea',near:7,far:30,hemi:2.1,sun:1.6,sunC:'#f4f6ff',sky:false},
  F:{fog:'#4a3a40',near:7,far:28,hemi:1.2,sun:0.3,sunC:'#8aa0d8',sky:false,lamp:2.6,win:'#24304e'},
};
let curLook=null;
function look(t){ if(curLook===t) return; curLook=t; const L=LOOK[t]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=L.sky; lampL.intensity=L.lamp||0;
  if(roomWin&&L.win) roomWin.material.color.set(L.win); scene.background=new THREE.Color(L.fog); }

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const ringSfx=[]; for(let f=SHOS-4;f<VOS+6;f+=7) ringSfx.push({f,name:'beep',gain:-14});
const SFX=[
  {f:20,name:'swoosh',gain:-12},{f:62,name:'ding',gain:-8},{f:ALARM-3,name:'whoosh',gain:-10},...ringSfx,{f:VOS,name:'alarm',gain:-6},{f:VOS+2,name:'gasp',gain:-6},{f:VOS+14,name:'thud',gain:-6},
  {f:CUT.B-2,name:'whoosh',gain:-10},{f:CUT.B+8,name:'step',gain:-10},{f:CUT.B+16,name:'step',gain:-10},{f:CUT.B+24,name:'step',gain:-10},{f:REM,name:'comic_boing',gain:-6},{f:STAIRS+16,name:'cough',gain:-10},{f:PISH+4,name:'swoosh',gain:-8},
  {f:CUT.C-2,name:'whoosh',gain:-10},{f:CUT.C+20,name:'step',gain:-12},{f:CUT.C+36,name:'step',gain:-12},{f:CUT.C+52,name:'step',gain:-12},{f:STO,name:'thud',gain:-4},{f:STO+4,name:'cough',gain:-8},{f:KOZH-2,name:'thud',gain:-6},{f:OSOB,name:'chuckle',gain:-10},
  {f:CUT.D-2,name:'door',gain:-10},{f:SALAT+8,name:'plop',gain:-8},{f:KRUA+6,name:'pop',gain:-6},{f:DVA+4,name:'pop',gain:-6},{f:DVA+8,name:'gasp',gain:-10},
  {f:PHONE-3,name:'whoosh',gain:-12},{f:ZHYT-24,name:'ding',gain:-8},{f:TRYM,name:'beep',gain:-10},{f:DOI+10,name:'chuckle',gain:-12},{f:TRET,name:'pop',gain:-8},
  {f:CUT.E-2,name:'whoosh',gain:-10},{f:CAKE,name:'bell',gain:-8},{f:CAKE+6,name:'laugh',gain:-12},{f:REFUSE+16,name:'swoosh',gain:-10},{f:NEVV+10,name:'laugh',gain:-14},
  {f:CUT.F-2,name:'whoosh',gain:-10},{f:SUM,name:'paper',gain:-8},{f:DIET2,name:'paper',gain:-8},{f:LIFT2,name:'paper',gain:-8},{f:ZRAD,name:'thud',gain:-4},{f:NOVE,name:'ding',gain:-8},{f:NAST,name:'pop',gain:-6},{f:N237,name:'comic_boing',gain:-8},{f:TOTAL-16,name:'laugh',gain:-12},
];
const KEYF=[24,56,80,ALARM+20,SYOM+6,VOS+8,CUT.B+20,REM+6,STAIRS+20,PISH+10,CUT.C+30,STO+20,KOZH+10,OSOB+10,CUT.D+30,SALAT+10,KRUA+10,DVA+12,PHONE+30,TRYM+10,DOI+20,CUT.E+20,CAKE+12,REFUSE+20,NEVV+12,CUT.F+20,SUM+20,DIET2+20,LIFT2+20,DEC+20,NAST+12,BTN+30,N237+16,TOTAL-6];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map(t=>[t[0],t[1]])),setting:'custom',actors:actors.length,vo:'scene/monday/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

// ---------- per frame ----------
window.renderFrame=async function(f,hero){
  const tk=takeAt(f); look(tk);
  S.applyCamera(f,hero);
  S.sky.position.copy(camera.position);
  const qa=[]; const H={};
  actors.forEach((a,i)=>{
    const s=TRACK[i](f);
    if(!s){ a.card.visible=false; S.footShadows(i*2,{F:1,cx:0,z:0},{footL:[0,9,0],footR:[0,9,0]},f); return; }
    a.card.visible=true;
    const R=rig(s.p,a.man.prop), e=EMO[i](f);
    const st={F:s.F,cx:R.hip[0],z:s.z};
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,emptyFx(),R.hip[0]);
    S.placeCard(a.card,st,f);
    const inBed=i===0&&tk==='A'&&f>=ALARM-3&&f<VOS+4;
    S.footShadows(i*2,st,inBed?{footL:[0,9,0],footR:[0,9,0]}:s.p,f);
    H[i]={L:S.cardW(st,f,R.handL),R:S.cardW(st,f,R.handR),head:S.cardW(st,f,R.head),st};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  const n=S.cardNormal(f);
  const atHand=(o,h,off=0.12,dy=0)=>o.position.set(h[0]+n[0]*off,h[1]+dy,h[2]+n[2]*off);
  const mid=(i,off=0.14,dy=0)=>[(H[i].L[0]+H[i].R[0])/2+n[0]*off,(H[i].L[1]+H[i].R[1])/2+dy,(H[i].L[2]+H[i].R[2])/2+n[2]*off];
  // --- bedroom: calendar, blanket, alarm clock, flip-chart ---
  drawCal(f>=NAST-2?'next':'one');
  blanket.visible=!(tk==='A'&&f>=VOS)||tk==='F'; blanket.position.y=0.53+(tk==='A'&&f<VOS?0.03*Math.sin(f*0.12):0);
  const ringing=tk==='A'&&f>=SHOS-4&&f<VOS+20; clock.rotation.z=ringing?0.18*Math.sin(f*2.2):0; clock.position.y=0.68+(ringing?0.012*Math.abs(Math.sin(f*2.2)):0);
  drawFC(tk!=='F'?0:f>=LIFT2?4:f>=DIET2+18?3:f>=DIET2?2:f>=SUM?1:0); flip.visible=true;
  burstRing.visible=false; burstVos.visible=false;
  const shout=(spr,p,f0,f1,s=0.34)=>{ if(f<f0||f>f1) return; const k=sstep(f0,f0+5,f)*(1-sstep(f1-5,f1,f)); spr.visible=k>0.01; const sc=(s+0.04*Math.sin((f-f0)*0.7))*k; spr.scale.set(sc*1.6,sc*0.66,1); spr.position.set(...p); };
  if(tk==='A') shout(burstRing,[RM+1.45,1.15,-2.75],SHOS-2,SYOM+18,0.3);
  if(tk==='A'&&H[0]) shout(burstVos,[H[0].head[0]-0.1,H[0].head[1]+0.45,H[0].head[2]+0.1],VOS,VOS+30,0.36);
  // --- lift sign wobble ---
  repSign.rotation.z=tk==='B'&&f>=REM&&f<REM+20?0.08*Math.sin((f-REM)*0.9)*(1-(f-REM)/20):0;
  // --- sweat drops while running ---
  drops.forEach((d,k)=>{ d.visible=false; const on=(tk==='B'||(tk==='C'&&f<STO+40))&&H[0]; if(!on) return; const t=((f+k*9)%30)/30; d.visible=true; d.position.set(H[0].head[0]+(k%2?0.22:-0.2)+(k%2?1:-1)*t*0.15,H[0].head[1]+0.1-t*0.35+0.3*t*(1-t),H[0].head[2]+0.1); d.material.opacity=1-t; });
  // --- cafe: salad, croissants, phone ---
  salad.visible=false; croiss.forEach(c=>c.visible=false); phone.visible=false; plate.visible=tk==='D'&&f>=PHONE-3;
  if(tk==='D'){
    if(f<PHONE-3){ if(f>=SALAT+6){ const k=sstep(SALAT+6,SALAT+20,f); const from=H[1]?mid(1,0.1):[CF-1.9,1.1,-2.4]; salad.visible=true; salad.position.set(lerp(from[0],CF-1.95,k),lerp(from[1],1.1,k),lerp(from[2],-2.35,k)); }
      [KRUA+6,DVA+4].forEach((t0,i)=>{ if(f>=t0){ const c=croiss[i]; c.visible=true; const k=sstep(t0,t0+8,f); c.position.set(CF-1.55+i*0.2,1.1+0.25*(1-k),-2.35); c.rotation.set(0,0.4*i,0); const s=0.6+0.4*k; c.scale.set(s,s,s); } }); }
    else { salad.visible=true; salad.position.set(CF+1.45,0.82,-2.12);
      const eat=sstep(DOI,DOI+26,f);
      croiss.forEach((c,i)=>{ if(i<2&&f>DOI) return; c.visible=true; c.position.set(CF+1.05+i*0.12,0.82,-1.95+i*0.05); c.rotation.set(-Math.PI/2,0,i); });
      if(f>=DOI-4&&H[0]){ const c=croiss[2]; const hp=[H[0].R[0]+n[0]*0.12,H[0].R[1]+0.03,H[0].R[2]+n[2]*0.12]; c.visible=eat<0.98; c.position.set(...hp); c.rotation.set(0,0,0.3); const s=1-0.8*eat; c.scale.set(s,s,s); } else croiss[2].visible=f<DOI-4;
      if(H[0]&&f<DOI+6){ phone.visible=true; atHand(phone,H[0].L,0.13,0.05); phone.rotation.set(0,Math.atan2(n[0],n[2]),0); } } }
  // --- office: cake ---
  cake.visible=false; flames.forEach(s=>s.visible=false);
  if(tk==='E'&&H[2]){ cake.visible=true; let p=mid(2,0.16,0.08);
    if(f>=REFUSE+2&&H[0]){ const k=sstep(REFUSE+2,REFUSE+18,f); const q=mid(0,0.16,0.08); p=[lerp(p[0],q[0],k),lerp(p[1],q[1],k),lerp(p[2],q[2],k)]; }
    if(f<CUT.E+40){ const k=sstep(CUT.E,CUT.E+40,f); }
    cake.position.set(...p); cake.rotation.y=Math.atan2(n[0],n[2]);
    flames.forEach((s,i)=>{ if(f>NEVV+30) return; s.visible=true; const a=i*2.1; s.position.set(p[0]+Math.cos(a)*0.08,p[1]+0.17,p[2]+Math.sin(a)*0.08); const z=0.05+0.012*Math.sin(f*1.7+i); s.scale.set(z,z*1.4,1); }); }
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
