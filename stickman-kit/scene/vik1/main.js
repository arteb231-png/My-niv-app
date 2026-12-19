// scene/vik1/main.js — «Друге життя», серія 1 «Падіння» (53.5 s).
// Віктор (мільйонер) гине в авіакатастрофі й прокидається в тілі Гени — алкоголіка з села, якого боїться сім'я.
// Locations far apart on x: JET cabin (x 100, flashback) · YARD with the house, bench and water barrel (x 0, morning).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, talkTrack } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';

const S=createStage({setting:'empty', autoHaze:true, seed:41});
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/vik1/vo_timing.json',{seconds:53.5});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—…]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };

// ---------- beats ----------
const CRASH=100, B0=108, WAKE=170;
const VO2=PS('vo2'), ZHYV=WD('vo2','живий'), TILO=WD('vo2','тілі'), SON=PS('sonia'), OLIA=PS('olia'), GENA1=PS('gena1'), VO3=PS('vo3'), HOV=WD('vo3','ховається');
const GENA2=PS('gena2'), OLIA2=PS('olia2'), VO4=PS('vo4'), START=WD('vo4','старт'), VO5=PS('vo5'), VO6=PS('vo6');
const KIDS_IN=290, KIDS_RUN=SON+40, DOOR_OPEN=SON+30, OL_OUT=OLIA-12, STAND=OLIA+50, TO_BARREL=STAND+40, FAM=VO3+80;
const TO_BENCH=OLIA2+95, GRAB=TO_BENCH+50, POUR0=GRAB+30, POUR1=POUR0+80, TYM=VO5, WAVE=VO5+25, TWAVE=VO5+80, THIDE=VO5+112, FREEZE=VO6+27;
const takeAt=f=>f<B0?'A':'B';
const TAKES=[['A',0,B0],['B',B0,TOTAL]];

// ---------- helpers ----------
const JX=100;
const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; S.add(m,{cast:o.cast??true,recv:true}); return m; }
function cyl(rt,rb,h,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||16,1,!!o.open),mat(c)); m.position.set(x,y,z); S.add(m,{cast:o.cast??true,recv:true}); return m; }
const sprite=(map,s=1)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false,fog:false})); m.scale.set(s,s,1); m.layers.set(1); m.visible=false; m.renderOrder=999; scene.add(m); return m; };
const shadowAll=g=>g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; S.L0.push(o); } });

// ===== YARD (x 0) =====
S.ground('grass');
S.path([-4.8,-0.3],[4.2,-1.3],1.0);
S.path([-0.8,-2.6],[-0.4,1.6],0.8);
const inAct=(x,z)=>x>-3.2&&x<3.0&&z>-2.8&&z<0.6;
S.scatterTufts(170,[-7,-9,7,2.6],[0.8,1.4],inAct); S.flowers(40,[-5,-5,5,2.2],inAct);
S.house(-0.8,-4.2,{w:4.4,h:2.5,d:3.0,ry:0,roof:'tiles',chimney:true});
const door=S.door({kind:'hinged',x:-0.8,y:0,z:-2.66,w:0.82,h:1.95,color:'#7a5232',frameColor:'#4a3020'});
S.bench(0.9,-2.5,{len:1.3,seat:0.42,ry:0});
S.fenceRun([1.9,-0.4],[4.6,-5.6],12); S.fenceRun([-3.4,-2.3],[-5.6,1.0],9);
S.tree(3.3,-3.9,{s:1.1,fruit:4}); S.tree(-4.3,-4.6,{s:0.9});
S.crate(-2.6,-2.3,1.0,0.3); S.crate(-2.75,-1.85,0.8,-0.2);
S.hills(); S.bgTrees(14,[-12,-22,12,-8],(x,z)=>Math.abs(x)<3&&z>-10); S.village(7,-17);
S.foregroundClumps({xs:[-2.7,-2.2,2.4,2.9],z:1.5,s:1.0});
// water barrel with hoops; dark water disc
const BAR=[2.1,-2.05];
cyl(0.3,0.26,0.78,'#8a5a32',BAR[0],0.39,BAR[1]); cyl(0.305,0.305,0.04,'#3a3530',BAR[0],0.15,BAR[1]); cyl(0.31,0.31,0.04,'#3a3530',BAR[0],0.62,BAR[1]);
cyl(0.27,0.27,0.01,new THREE.MeshBasicMaterial({color:'#2a4a52'}),BAR[0],0.74,BAR[1],{cast:false});
// bottle (bench -> Gena's hand), pour stream, bucket, frying pan
const mkBottle=()=>{ const g=new THREE.Group(); const m=new THREE.MeshLambertMaterial({color:'#4a7a3a',transparent:true,opacity:0.88}); const b=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.2,12),m); b.position.y=0.1; g.add(b); const n=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.028,0.09,10),m); n.position.y=0.245; g.add(n); scene.add(g); shadowAll(g); return g; };
const bottle=mkBottle();
const stream=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.014,1,6),new THREE.MeshBasicMaterial({color:'#e8c878',transparent:true,opacity:0.8})); scene.add(stream); stream.visible=false;
const puddle=new THREE.Mesh(new THREE.CircleGeometry(0.2,16),new THREE.MeshBasicMaterial({color:'#6a7a3a',transparent:true,opacity:0.5})); puddle.rotation.x=-Math.PI/2; scene.add(puddle); puddle.visible=false;
const bucket=new THREE.Group(); { const b=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.085,0.2,14),toon('#8aa0b4')); b.position.y=-0.1; bucket.add(b); const w=new THREE.Mesh(new THREE.CircleGeometry(0.1,14),new THREE.MeshBasicMaterial({color:'#5a8aa8'})); w.rotation.x=-Math.PI/2; w.position.y=-0.02; bucket.add(w); scene.add(bucket); shadowAll(bucket); }
const pan=new THREE.Group(); { const d=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.11,0.035,18),toon('#2a2622')); d.rotation.x=Math.PI/2; d.position.x=0.2; pan.add(d); const h=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.025,0.025),toon('#5a3a22')); h.position.x=0.03; pan.add(h); scene.add(pan); shadowAll(pan); pan.visible=false; }

// ===== JET CABIN (x 100) =====
{ const cab=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,9,28,1,true),toon('#efe7d8',{side:THREE.BackSide})); cab.rotation.z=Math.PI/2; cab.position.set(JX,1.05,0); scene.add(cab); S.L0.push(cab); cab.receiveShadow=true;
  box(9,0.06,2.4,'#5a4a5a',JX,0.03,0,{cast:false});
  for(let i=-4;i<=4;i++){ const w=new THREE.Mesh(new THREE.PlaneGeometry(0.34,0.46),new THREE.MeshBasicMaterial({color:'#1a2a4a'})); w.position.set(JX+i*0.95,1.25,-1.37); w.rotation.x=0.18; scene.add(w);
    const fr=new THREE.Mesh(new THREE.PlaneGeometry(0.42,0.54),toon('#d8cfbf')); fr.position.set(JX+i*0.95,1.25,-1.385); fr.rotation.x=0.18; scene.add(fr); }
  box(9,0.08,0.3,'#c8b89a',JX,2.15,-0.9,{cast:false});
  // armchairs + table
  const leath='#c8a070';
  box(0.62,0.42,0.36,leath,JX+0.05,0.21,-0.48); box(0.16,0.95,0.42,leath,JX-0.3,0.66,-0.48);
  box(0.62,0.42,0.36,leath,JX+1.45,0.21,-0.48); box(0.16,0.95,0.42,leath,JX+1.8,0.66,-0.48);
  box(0.5,0.04,0.5,'#5a3a2a',JX+0.75,0.68,-0.55); cyl(0.04,0.06,0.66,'#3a2a22',JX+0.75,0.33,-0.55);
}
const alarm=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),new THREE.MeshBasicMaterial({color:'#ff3a2a'})); alarm.position.set(JX+0.5,2.1,-0.75); scene.add(alarm);
const alarmL=new THREE.PointLight('#ff3a2a',0,6,1.4); alarmL.position.set(JX+0.5,1.9,-0.4); scene.add(alarmL);
const cabL=new THREE.PointLight('#ffd9a8',0,7,1.5); cabL.position.set(JX+0.4,1.9,0.3); scene.add(cabL);
const flute=new THREE.Group(); { const m=new THREE.MeshLambertMaterial({color:'#f2e6b8',transparent:true,opacity:0.75}); const c=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.12,10,1,true),m); c.rotation.x=Math.PI; c.position.y=0.11; flute.add(c); const s=new THREE.Mesh(new THREE.CylinderGeometry(0.005,0.005,0.08,6),m); s.position.y=0.03; flute.add(s); scene.add(flute); }

// ---------- overlays ----------
const whiteT=ctex(64,64,g=>{ g.fillStyle='#fff8ec'; g.fillRect(0,0,64,64); }); const white=sprite(whiteT,2);
const blackT=ctex(64,64,g=>{ g.fillStyle='#000000'; g.fillRect(0,0,64,64); }); const black=sprite(blackT,2);
const waterT=ctex(512,512,(g,W,H)=>{ g.fillStyle='rgba(30,70,80,0.55)'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(210,240,240,0.22)'; g.lineWidth=6; for(let i=1;i<7;i++){ g.beginPath(); g.ellipse(W/2,H*0.62,i*48,i*18,0,0,Math.PI*2); g.stroke(); }
  const r=g.createRadialGradient(W/2,H/2,W*0.25,W/2,H/2,W*0.72); r.addColorStop(0,'rgba(0,0,0,0)'); r.addColorStop(1,'rgba(10,20,24,0.95)'); g.fillStyle=r; g.fillRect(0,0,W,H); });
const water=sprite(waterT,1);
const epT=ctex(1024,300,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='rgba(20,16,14,0.85)'; g.fillRect(60,40,W-120,H-80); g.strokeStyle='#e8d8b8'; g.lineWidth=6; g.strokeRect(76,56,W-152,H-112); g.fillStyle='#f4e6cb'; g.font='bold 120px DejaVu Sans'; g.fillText('СЕРІЯ 1',W/2,H/2+8); });
const epBadge=sprite(epT,1);

// ---------- actors ----------
const actors=await S.loadActors(['specs/viktor.json','specs/gena.json','specs/olia.json','specs/sonia.json','specs/tymko.json']);
const AA=actors.map(a=>({P:a.man.prop,M:a.man.spec.motion}));
const A=AA.map(a=>a.P.LUA+a.P.LLA);
function mixPose(a,b,t){ const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; if(Array.isArray(vb)) o[k]=vb.map((v,j)=>typeof v==='number'?lerp(va[j]??v,v,t):v); else if(typeof vb==='number') o[k]=lerp(va,vb,t); else o[k]=t<0.5?va:vb; } return o; }
const seqp=(list,bl=8)=>f=>{ let i=0; while(i+1<list.length&&f>=list[i+1][0]) i++; const cur=list[i][1](f); if(i>0&&f<list[i][0]+bl){ return mixPose(list[i-1][1](f),cur,sstep(list[i][0],list[i][0]+bl,f)); } return cur; };
function track(segs){ return f=>{ for(const s of segs){ if(f>=s.f0&&f<s.f1) return {F:s.F,z:typeof s.z==='function'?s.z(f):s.z,p:s.pose(f)}; } return null; }; }
const M_=(i,F,x,o={})=>()=>mk(AA[i].P,F,{x,...o});
const W_=(i,F,f0,f1,x0,x1,T=20,o={})=>walker(AA[i].P,AA[i].M,f0,f1,F*x0,F*x1,T,o);
const shake=(f,a=0.012)=>[a*Math.sin(f*2.7)+a*0.6*Math.sin(f*5.3), a*Math.sin(f*3.9+1)];
const jit=(i,F,x,o,amp)=>f=>{ const j=shake(f,amp); const hl=o.hl||[0.1,-A[i]*0.6], hr=o.hr||[0.12,-A[i]*0.55]; return mk(AA[i].P,F,{x,...o,hl:[hl[0]+j[0],hl[1]+j[1]],hr:[hr[0]-j[1],hr[1]+j[0]]}); };

// 0 · Viktor in the jet (F=1, seated)
const VX=JX, VZ=-0.25;
const vSeat=(o={},amp=0)=>jit(0,1,VX,{hipY:0.5,lean:-0.05,tilt:0.0,fl:[0.32,0,0],fr:[0.38,0,0],hl:[0.2,-A[0]*0.3],hr:[0.25,A[0]*0.15],...o},amp);
const trV=track([{f0:0,f1:B0,F:1,z:VZ,pose:seqp([[0,vSeat({tilt:-0.08,hr:[0.22,A[0]*0.2]})],[34,vSeat({tilt:0.1,lean:0.1,hr:[0.25,A[0]*0.1]},0.01)],[62,vSeat({tilt:0.25,lean:0.2,hl:[0.35,A[0]*0.35],hr:[0.4,A[0]*0.3]},0.03)],[86,vSeat({tilt:-0.3,lean:-0.2,hl:[0.15,A[0]*0.85],hr:[0.2,A[0]*0.8]},0.04)]])}]);
// 1 · Gena: bench (F=-1) -> barrel (F=1) -> faces family (F=-1) -> bench, bottle, pour, wave
const GBX=0.9, GBZ=-2.22, GKX=1.68, GKZ=-1.75;
const gSeat=(o={},amp=0)=>jit(1,-1,GBX,{hipY:0.48,lean:0.1,tilt:0.15,fl:[0.3,0,0],fr:[0.36,0,0],hl:[0.16,-A[1]*0.55],hr:[0.2,-A[1]*0.5],...o},amp);
const gSt=(F,x,o={},amp=0.006)=>jit(1,F,x,o,amp);
const trG=track([
  {f0:B0,f1:STAND,F:-1,z:GBZ,pose:seqp([[B0,gSeat({lean:-0.18,tilt:0.45,hl:[0.02,-A[1]*0.85],hr:[0.06,-A[1]*0.85]})],[WAKE+30,gSeat({lean:-0.1,tilt:0.3,hl:[0.05,-A[1]*0.8],hr:[0.1,-A[1]*0.75]})],
    [ZHYV-6,gSeat({lean:0.15,tilt:-0.1},0.01)],[TILO-30,gSeat({lean:0.25,tilt:0.35,hl:[0.28,A[1]*0.05],hr:[0.3,A[1]*0.1]},0.012)],[SON-30,gSeat({lean:0.12,tilt:-0.05,hl:[0.15,-A[1]*0.5],hr:[0.2,-A[1]*0.45]},0.01)],
    [OLIA-6,gSeat({lean:0.0,tilt:-0.15,hl:[0.1,-A[1]*0.4],hr:[0.25,A[1]*0.2]},0.012)]],10)},
  {f0:STAND,f1:TO_BARREL,F:-1,z:f=>lerp(GBZ,GBZ+0.15,sstep(STAND,STAND+20,f)),pose:seqp([[STAND,gSeat({lean:0.35,tilt:0.1,hipY:0.55})],[STAND+14,gSt(-1,GBX+0.05,{lean:0.15,tilt:0.2,hl:[0.1,-A[1]*0.55],hr:[0.12,-A[1]*0.5]},0.012)]],12)},
  {f0:TO_BARREL,f1:GENA2-20,F:1,z:f=>lerp(GBZ+0.15,GKZ,sstep(TO_BARREL,TO_BARREL+36,f)),pose:seqp([[TO_BARREL,W_(1,1,TO_BARREL,TO_BARREL+36,GBX+0.05,GKX,24,{lean:0.15})],[TO_BARREL+36,gSt(1,GKX,{lean:0.35,tilt:0.3,hl:[0.22,-A[1]*0.4],hr:[0.25,-A[1]*0.38]})],
    [GENA1+40,gSt(1,GKX,{lean:0.38,tilt:0.35,hl:[0.15,A[1]*0.2],hr:[0.18,A[1]*0.25]},0.012)],[VO3+20,gSt(1,GKX,{lean:0.1,tilt:-0.05,hl:[0.12,-A[1]*0.5],hr:[0.14,-A[1]*0.5]})]],10)},
  {f0:GENA2-20,f1:TO_BENCH,F:-1,z:GKZ,pose:seqp([[GENA2-20,gSt(-1,GKX,{tilt:0.1,hl:[0.12,-A[1]*0.5],hr:[0.14,-A[1]*0.5]})],[GENA2+4,gSt(-1,GKX+0.1,{lean:-0.08,tilt:-0.05,hl:[0.28,A[1]*0.3],hr:[0.3,A[1]*0.35]})],
    [GENA2+60,gSt(-1,GKX+0.12,{lean:0.05,tilt:0.12,hl:[0.25,A[1]*0.2],hr:[0.28,A[1]*0.25]})],[OLIA2+30,gSt(-1,GKX+0.12,{tilt:0.25,lean:0.08,hl:[0.1,-A[1]*0.55],hr:[0.12,-A[1]*0.55]})]],10)},
  {f0:TO_BENCH,f1:TOTAL,F:-1,z:f=>lerp(GKZ,-2.0,sstep(TO_BENCH,TO_BENCH+40,f)),pose:seqp([[TO_BENCH,W_(1,-1,TO_BENCH,TO_BENCH+40,GKX+0.12,0.75,22,{lean:0.1})],[TO_BENCH+40,gSt(-1,0.75,{tilt:0.15})],
    [GRAB-10,gSt(-1,0.75,{lean:0.35,tilt:0.3,hr:[0.32,-A[1]*0.75]})],[GRAB+6,gSt(-1,0.75,{lean:0.05,tilt:0.1,hr:[0.25,-A[1]*0.25]})],[POUR0,gSt(-1,0.75,{lean:0.1,tilt:0.2,hr:[0.4,-A[1]*0.02]})],
    [POUR1,gSt(-1,0.75,{tilt:-0.05,hr:[0.12,-A[1]*0.55]})],[WAVE,gSt(-1,0.75,{tilt:-0.12,hr:[0.15,A[1]*0.85]})],[WAVE+10,gSt(-1,0.75,{tilt:-0.12,hr:[0.28,A[1]*0.75]})],[WAVE+20,gSt(-1,0.75,{tilt:-0.12,hr:[0.15,A[1]*0.85]})],
    [WAVE+30,gSt(-1,0.75,{tilt:-0.12,hr:[0.28,A[1]*0.75]})],[WAVE+42,gSt(-1,0.75,{tilt:0.05,hr:[0.12,-A[1]*0.5]})],[VO6-10,gSt(-1,0.75,{tilt:-0.1,lean:-0.03,hr:[0.14,-A[1]*0.5]})]],10)},
]);
// 2 · Olia: steps out of the door with a frying pan (F=1, facing Gena)
const OX=-0.85, OZ=-2.3;
const oSt=(o={})=>M_(2,1,OX,o);
const trO=track([{f0:OL_OUT,f1:TOTAL,F:1,z:f=>lerp(-2.85,OZ,sstep(OL_OUT,OL_OUT+18,f)),pose:seqp([[OL_OUT,oSt({tilt:0.1,hr:[0.15,A[2]*0.55],hl:[0.1,-A[2]*0.6]})],[OLIA,oSt({lean:0.08,tilt:-0.1,hr:[0.18,A[2]*0.85],hl:[-0.05,-A[2]*0.4]})],
  [OLIA+110,oSt({tilt:0.05,hr:[0.2,A[2]*0.35],hl:[-0.05,-A[2]*0.4]})],[FAM,oSt({tilt:0.1,hr:[0.18,A[2]*0.4],hl:[0.12,-A[2]*0.3]})],[OLIA2,oSt({tilt:0.2,lean:0.05,hr:[0.12,-A[2]*0.45],hl:[-0.05,-A[2]*0.4]})],[POUR0+20,oSt({tilt:-0.08,hr:[0.1,-A[2]*0.55],hl:[0.2,A[2]*0.25]})]],10)}]);
// 3 · Sonia: walks in with a bucket, freezes, grabs Tymko, runs inside; peeks from the door later
const trS=track([
  {f0:KIDS_IN,f1:KIDS_RUN,F:1,z:-0.85,pose:seqp([[KIDS_IN,W_(3,1,KIDS_IN,KIDS_IN+44,-3.2,-1.25,22)],[KIDS_IN+44,M_(3,1,-1.25,{tilt:0.05,hr:[0.05,-A[3]*0.9]})],[SON-14,M_(3,1,-1.25,{lean:-0.1,tilt:-0.1,hr:[0.15,-A[3]*0.7],hl:[-0.25,-A[3]*0.5]})]],8)},
  {f0:KIDS_RUN,f1:KIDS_RUN+40,F:1,z:f=>lerp(-0.85,-2.8,sstep(KIDS_RUN,KIDS_RUN+38,f)),pose:W_(3,1,KIDS_RUN,KIDS_RUN+40,-1.25,-0.95,16,{lean:0.2})},
  {f0:FAM-10,f1:TOTAL,F:1,z:-2.6,pose:seqp([[FAM-10,M_(3,1,-1.22,{lean:0.12,tilt:0.2,hl:[0.12,A[3]*0.2],hr:[0.14,-A[3]*0.6]})],[POUR1,M_(3,1,-1.2,{lean:0.18,tilt:-0.05,hl:[0.12,A[3]*0.2],hr:[0.14,-A[3]*0.6]})]])},
]);
// 4 · Tymko: walks with Sonia, runs inside; peeks next to mum, waves back, hides
const trT=track([
  {f0:KIDS_IN,f1:KIDS_RUN,F:1,z:-0.6,pose:seqp([[KIDS_IN,W_(4,1,KIDS_IN,KIDS_IN+44,-3.7,-1.72,18)],[KIDS_IN+44,M_(4,1,-1.72,{tilt:0.1})],[SON-14,M_(4,1,-1.72,{lean:-0.1,tilt:0.15,hr:[0.2,-A[4]*0.4]})]],8)},
  {f0:KIDS_RUN,f1:KIDS_RUN+44,F:1,z:f=>lerp(-0.6,-2.8,sstep(KIDS_RUN,KIDS_RUN+42,f)),pose:W_(4,1,KIDS_RUN,KIDS_RUN+44,-1.72,-0.75,14,{lean:0.2})},
  {f0:TYM-6,f1:THIDE+14,F:1,z:-2.52,pose:seqp([[TYM-6,M_(4,1,-0.38,{lean:0.15,tilt:0.25,hl:[0.08,-A[4]*0.6]})],[TWAVE,M_(4,1,-0.36,{tilt:-0.1,hr:[0.12,A[4]*0.85]})],[TWAVE+10,M_(4,1,-0.36,{tilt:-0.1,hr:[0.22,A[4]*0.75]})],[TWAVE+20,M_(4,1,-0.36,{tilt:-0.1,hr:[0.12,A[4]*0.85]})],[THIDE,W_(4,-1,THIDE,THIDE+14,-0.38,-0.7,12)]])},
]);
const TRACK=[trV,trG,trO,trS,trT];
const EMO=[
  makeEmotionTrack([[0,'smug'],[34,'surprised'],[60,'scared'],[86,'shock']],[20]),
  makeEmotionTrack([[B0,'sad'],[WAKE+20,'scared'],[TILO-30,'shock'],[SON,'fear'],[OLIA,'scared'],[GENA1,'shock'],[VO3+60,'sad'],[GENA2,'neutral'],[OLIA2,'sad'],[GRAB,'neutral'],[WAVE,'happy'],[THIDE,'smug']],[WAKE,WAKE+12,ZHYV+20,VO3+40,GENA2+50,POUR1+20,VO6]),
  makeEmotionTrack([[0,'angry'],[OLIA+110,'angry'],[OLIA2,'sad'],[POUR0+10,'surprised'],[VO5,'neutral']],[OLIA+60,FAM+40,POUR1+30]),
  makeEmotionTrack([[0,'neutral'],[SON-20,'surprised'],[SON,'scared'],[FAM,'fear'],[POUR0+30,'surprised']],[KIDS_IN+30,FAM+50]),
  makeEmotionTrack([[0,'happy'],[SON-20,'scared'],[TYM,'surprised'],[TWAVE,'happy'],[THIDE,'scared']],[KIDS_IN+20,TYM+30]),
];
actors[1].man.setTalk(talkTrack(T,{speaker:'Гена'},{gain:0.6}));
actors[2].man.setTalk(talkTrack(T,{speaker:'Оля'}));
actors[3].man.setTalk(talkTrack(T,{speaker:'Соня'}));

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sV=sub(0,VX,VZ,{seated:true}), sGb=sub(1,GBX,GBZ), sGk=sub(1,GKX,GKZ), sGs=sub(1,0.75,-2.0), sO=sub(2,OX,OZ), sS=sub(3,-1.25,-0.85), sSd=sub(3,-1.22,-2.6), sT=sub(4,-1.72,-0.6), sTd=sub(4,-0.38,-2.52);
const P_hands=pointSubject([GBX-0.25,0.7,GBZ],0.4), P_bottle=pointSubject([0.45,0.5,-2.3],0.4), P_pour=pointSubject([0.4,0.6,-2.0],0.6), P_door=pointSubject([-0.8,1.1,-2.6],1.2);
const cam=autoCamera([
  {at:0,size:'MCU',subj:sV,move:'push',az:24,k:1.7,label:'1: jet, champagne'},
  {at:52,size:'CU',subj:sV,move:'push',az:32,k:2.0,label:'1: alarm, turbulence'},
  {at:B0,cut:true,size:'MS',subj:sGb,move:'drift',az:22,k:1.4,label:'2: black -> eyes open on the bench'},
  {at:ZHYV-10,size:'MS',subj:sGb,move:'pull',az:32,k:1.7,label:'2: «Живий»'},
  {at:TILO-36,size:'INSERT',subj:P_hands,move:'push',az:18,el:30,k:1.7,label:'2: whose hands?'},
  {at:KIDS_IN+20,cut:true,size:'WS',subj:groupSubject(sS,sT,sGb),move:'arc',az:28,k:1.7,label:'3: kids with a bucket'},
  {at:SON-8,size:'MCU',subj:sS,move:'push',az:16,k:1.7,label:'3: «Тимку, в хату»'},
  {at:KIDS_RUN+4,size:'WS',subj:groupSubject(sS,P_door),move:'arc',az:30,k:1.7,label:'3: kids run inside'},
  {at:OLIA-8,size:'MCU',subj:sO,move:'push',az:22,el:-6,k:1.7,label:'4: Olia with the pan'},
  {at:STAND-6,size:'MS',subj:sGb,move:'arc',az:34,k:1.7,label:'4: he gets up'},
  {at:TO_BARREL+4,size:'MS',subj:sGk,move:'pull',az:20,k:1.7,label:'5: to the barrel'},
  {at:GENA1-8,cut:true,size:'CU',subj:sGk,move:'push',az:14,el:-14,k:1.4,label:'5: face in the water «Хто це?»'},
  {at:VO3,size:'MCU',subj:sGk,move:'push',az:28,k:1.7,label:'5: Геннадій, 42'},
  {at:FAM,size:'WS',subj:groupSubject(sO,sSd),move:'arc',az:30,k:1.7,label:'5: family hides in the door'},
  {at:GENA2-8,size:'MCU',subj:sGk,move:'push',az:24,k:1.7,label:'6: «Я нічого не зроблю»'},
  {at:OLIA2-6,size:'MCU',subj:sO,move:'push',az:16,k:1.7,label:'6: «Ти ніколи не кажеш»'},
  {at:TO_BENCH+4,size:'WS',subj:groupSubject(sO,sGs),move:'arc',az:26,k:1.7,label:'7: back to the bench'},
  {at:GRAB-14,size:'INSERT',subj:P_bottle,move:'push',az:20,el:22,k:1.7,label:'7: the bottle'},
  {at:POUR0-4,size:'MS',subj:groupSubject(sGs,P_pour),move:'arc',az:32,k:1.7,label:'7: pours it out'},
  {at:POUR0+44,size:'MCU',subj:sSd,move:'push',az:18,k:1.7,label:'7: Sonia stares'},
  {at:START-4,size:'MS',subj:sGs,move:'pull',az:24,k:1.7,label:'7: «Старт: мінус сто»'},
  {at:TYM-4,size:'MS',subj:groupSubject(sO,sTd),move:'push',az:20,k:1.7,label:'8: Tymko peeks'},
  {at:WAVE-4,size:'MCU',subj:sGs,move:'arc',az:30,k:1.7,label:'8: Gena waves'},
  {at:TWAVE-6,size:'MCU',subj:sTd,move:'push',az:16,k:1.7,label:'8: Tymko waves back'},
  {at:THIDE+8,size:'MCU',subj:sGs,move:'push',az:22,k:1.7,label:'9: smile — СЕРІЯ 1'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:40,frames:10,amp:0.25}); impactShake(S,{at:62,frames:14,amp:0.45}); impactShake(S,{at:84,frames:14,amp:0.6}); impactShake(S,{at:CRASH,frames:8,amp:0.9});
impactShake(S,{at:OLIA+4,frames:6,amp:0.25}); impactShake(S,{at:FREEZE,frames:6,amp:0.3});
dutch(S,{from:30,to:B0,deg:9}); dutch(S,{from:GENA1-8,to:VO3,deg:6});

// ---------- looks ----------
function look(t,f){
  if(t==='A'){ scene.fog.color.set('#3a3236'); S.setFogBase(5,16); S.hemi.intensity=0.9; S.sun.intensity=0.0; S.sky.visible=false; scene.background=new THREE.Color('#2a2428');
    cabL.intensity=f<34?5:3; alarmL.intensity=f>=30&&Math.floor(f/7)%2===0?6:0; alarm.material.color.set(alarmL.intensity>0?'#ff3a2a':'#5a1a14'); }
  else { scene.fog.color.set('#e8dcc4'); S.setFogBase(10,40); S.hemi.intensity=1.15; S.sun.intensity=3.1; S.sun.color.set('#ffd9a8'); S.sky.visible=true; scene.background=null; cabL.intensity=0; alarmL.intensity=0; }
}

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const SFX=[
  {f:0,name:'custom',file:'scene/vik1/sfx/jet.mp3',gain:-6},{f:30,name:'custom',file:'scene/vik1/sfx/alarm.mp3',gain:-8},{f:CRASH-4,name:'custom',file:'scene/vik1/sfx/crash.mp3',gain:-2},
  {f:WAKE-30,name:'custom',file:'scene/ep1/sfx/heartbeat.mp3',gain:-8},{f:WAKE+10,name:'custom',file:'scene/vik1/sfx/birds.mp3',gain:-10},{f:WAKE+130,name:'custom',file:'scene/vik1/sfx/birds.mp3',gain:-12},
  {f:SON-14,name:'custom',file:'scene/vik1/sfx/bucket.mp3',gain:-6},{f:KIDS_RUN,name:'footsteps',gain:-12},{f:DOOR_OPEN,name:'custom',file:'scene/ep1/sfx/creak.mp3',gain:-8},
  {f:OLIA+2,name:'whoosh',gain:-14},{f:TO_BARREL+4,name:'footsteps',gain:-14},{f:GENA1-8,name:'custom',file:'scene/vik1/sfx/ripple.mp3',gain:-6},
  {f:HOV,name:'custom',file:'scene/vik1/sfx/birds.mp3',gain:-14},{f:TO_BENCH+4,name:'footsteps',gain:-14},{f:GRAB,name:'custom',file:'scene/ep1/sfx/bottle.mp3',gain:-8},
  {f:POUR0+4,name:'custom',file:'scene/vik1/sfx/pour.mp3',gain:-6},{f:FREEZE,name:'custom',file:'scene/ep1/sfx/thump.mp3',gain:-4},{f:POUR1+15,name:'custom',file:'scene/ep1/sfx/bottle.mp3',gain:-12},
];
const KEYF=[20,70,B0+40,ZHYV+10,TILO,KIDS_IN+40,SON+10,KIDS_RUN+20,OLIA+30,STAND+10,TO_BARREL+20,GENA1+10,VO3+30,FAM+40,GENA2+30,OLIA2+30,TO_BENCH+30,GRAB,POUR0+40,POUR0+90,START,TYM+20,WAVE+10,TWAVE+10,TOTAL-6];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map((t,i)=>[t[0]+i,t[1]])),setting:'custom',actors:actors.length,vo:'scene/vik1/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

// ---------- per frame ----------
const ff=f=>f>=FREEZE?FREEZE:f;
window.renderFrame=async function(f0,hero){
  const f=f0, tk=takeAt(f); look(tk,f);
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
    H[i]={L:S.cardW(st,fa,R.handL),R:S.cardW(st,fa,R.handR),st};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  const n=S.cardNormal(fa), nAng=Math.atan2(n[0],n[2]);
  const atHand=(o,h,off=0.12,dy=0)=>o.position.set(h[0]+n[0]*off,h[1]+dy,h[2]+n[2]*off);
  door.setOpen(f>=DOOR_OPEN?0.85*sstep(DOOR_OPEN,DOOR_OPEN+10,f):0);
  // champagne flute: in Viktor's hand, flies at 62
  flute.visible=tk==='A';
  if(tk==='A'&&H[0]){ if(f<62){ atHand(flute,H[0].R,0.12,0.0); flute.rotation.set(0,0,0); } else { const t=(f-62)/30; flute.position.set(H[0].R[0]+0.6*t,H[0].R[1]+0.5*t-1.2*t*t,H[0].R[2]+0.3); flute.rotation.set(t*4,0,t*6); } }
  // bucket: Sonia's right hand -> dropped
  bucket.visible=f>=KIDS_IN&&tk==='B';
  if(H[3]&&f<SON-14){ atHand(bucket,H[3].R,0.1,0.0); } else if(f>=SON-14){ bucket.position.set(-1.12,0.2,-0.75); bucket.rotation.set(0,0,f>=SON-10?1.4:0); }
  // frying pan in Olia's right hand
  pan.visible=!!H[2]; if(H[2]){ atHand(pan,H[2].R,0.12,0.0); pan.rotation.set(0,nAng,0.9); }
  // bottle: on the bench, then in Gena's hand, tilted for the pour
  bottle.visible=tk==='B'; stream.visible=false; puddle.visible=f>=POUR0+10;
  bottle.position.set(0.45,0.42,-2.35); bottle.rotation.set(0,0,0.0);
  if(H[1]&&f>=GRAB){ atHand(bottle,H[1].R,0.12,-0.1); const tilt=sstep(POUR0-4,POUR0+8,f)*(1-sstep(POUR1-6,POUR1+4,f)); bottle.rotation.set(0,0,tilt*2.3);
    if(tilt>0.8){ const tip=[bottle.position.x-0.24*Math.sin(tilt*2.3)*1,bottle.position.y+0.24*Math.cos(tilt*2.3),bottle.position.z]; const len=Math.max(0.05,tip[1]); stream.visible=true; stream.scale.set(1,len,1); stream.position.set(tip[0],len/2,tip[2]); }
    puddle.position.set(bottle.position.x-0.22,0.006,bottle.position.z); const ps=0.4+0.8*sstep(POUR0+10,POUR1,f); puddle.scale.set(ps,ps,1); }
  if(H[1]&&f>=POUR1+6){ const u=Math.min(1,(f-POUR1-6)/9), hx=bottle.position.x, hy=bottle.position.y, hz=bottle.position.z;
    const p0=[hx,hy,hz], gx=0.42, gz=-1.9; bottle.position.set(p0[0]+(gx-p0[0])*u, Math.max(0.05,p0[1]*(1-u*u)+0.05*u*u), p0[2]+(gz-p0[2])*u); bottle.rotation.set(0,0,1.57*u); }
  // overlays
  const d=new THREE.Vector3(); camera.getWorldDirection(d); const up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  const putOv=(o,dist,sx,sy)=>{ o.position.copy(camera.position).addScaledVector(d,dist); o.scale.set(sx,sy,1); };
  white.visible=false; black.visible=false; water.visible=false; epBadge.visible=false;
  { const kw=sstep(CRASH-3,CRASH,f)*(1-sstep(CRASH+4,CRASH+8,f)); if(kw>0.01){ white.visible=true; putOv(white,0.3,2,2); white.material.opacity=kw; } }
  { const kb=(f>=CRASH+4&&f<B0)?1:(tk==='B'?1-sstep(WAKE-25,WAKE+8,f):0); const blink=f>=WAKE-25&&f<WAKE+30?(Math.abs(Math.sin((f-WAKE+25)*0.11))<0.25?0.5:0):0; const k=clamp(kb+blink,0,1); if(k>0.01){ black.visible=true; putOv(black,0.3,2,2); black.material.opacity=k; } }
  if(f>=GENA1-8&&f<VO3){ const k=sstep(GENA1-8,GENA1-2,f)*(1-sstep(VO3-6,VO3,f)); water.visible=k>0.01; putOv(water,0.3,0.5,0.9); water.material.opacity=k; water.material.rotation=Math.sin(f*0.08)*0.04; }
  if(f>=VO6&&H[1]){ const k=sstep(VO6,VO6+6,f); epBadge.visible=true; putOv(epBadge,0.5,0.26*k,0.076*k); epBadge.position.addScaledVector(up,-0.12); }
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
