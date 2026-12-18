// scene/king4/main.js — «Король епохи в тілі ноунейма», серія 4 «Полководець» (narrated, ElevenLabs voice, 63.4 s).
// Locations far apart on x: PARK (x 0) · BRIDGE 1609 flashback (x -120) · FLAT evening (room, x -240).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { buildLocation } from '../../engine/locations.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, gesture, fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';

const S=createStage({setting:'empty', autoHaze:true, seed:1609});
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/king4/vo_timing.json',{seconds:63.4});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const PE=id=>Math.round(PH(id).end*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—…]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats ----------
const STAV=WD('hook','ставки'), MORN=PS('morning'), ARK=WD('morning','забудовник'), PMIS=WD('morning','паркомісця'), KING=PS('king'), POLE=WD('king','поле');
const FLASH=PS('flash'), MIR=WD('flash','мирослав'), TYS=WD('flash','тисячі'), SEKR=WD('flash','секрет'), ZNAT=WD('flash','знати');
const ARMY=PS('army'), OLYA=WD('army','оля'), BAB=WD('army','бабуся'), STAS=WD('army','стас'), SHTR=WD('army','штраф');
const PLAN=PS('plan'), FLANG=WD('plan','фланг'), CENTR=WD('plan','центр'), REZ=WD('plan','резерв');
const GO=PS('go'), RUSH=WD('go','рушає'), STREAM=PS('stream'), SBAB=WD('stream','бабуся'), PODR=WD('stream','подруги');
const CROWD=PS('crowd'), TRYS=WD('crowd','триста'), ARKM=WD('crowd','аркадієм'), RETR=PS('retreat'), ARK2=WD('retreat','аркадій');
const WIN=PS('win'), BEZ=WD('win','без'), LETTER=PS('letter'), ZAP=WD('letter','запрошуємо'), POCH=WD('letter','почесне'), NEXT=PS('next'), DALI=WD('next','далі');
const CUT={B:MORN-3, U:FLASH-3, C:ARMY-3, F:LETTER-3};
const TAKES=[['A',0,CUT.B],['B',CUT.B,CUT.U],['U',CUT.U,CUT.C],['C',CUT.C,CUT.F],['F',CUT.F,TOTAL]];
const takeAt=f=>{ for(const t of TAKES) if(f>=t[1]&&f<t[2]) return t[0]; return 'F'; };

// ---------- locations ----------
const PK=0, BR=-120, RM=-240;
function placeLoc(name,DX,setting=false){ const before=new Set(scene.children); if(setting) S.buildSetting(name); else buildLocation(S,name,S.built); for(const c of [...scene.children]) if(!before.has(c)) c.position.x+=DX; }
placeLoc('park',PK);
placeLoc('room',RM,true); const roomWin=(S.built.windows||[])[0];
for(const c of scene.children) if(c.isMesh&&c.position.y<1&&c.position.z>-2.0&&c.position.z<-1.2&&c.position.x>RM-1.1&&c.position.x<RM+1.7) c.visible=false;

const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.parent){ o.parent.add(m); m.castShadow=true; m.receiveShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function cyl(rt,rb,h,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||20,1,!!o.open),mat(c)); m.position.set(x,y,z); if(o.parent){ o.parent.add(m); m.castShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function textTex(w,h,draw){ return ctex(w,h,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; draw(g,W,H); }); }
function plane(w,h,tex,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!!o.transparent,side:THREE.DoubleSide,fog:o.fog??true,alphaTest:o.alphaTest||0})); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; (o.parent||scene).add(m); return m; }
const sprite=(map,s=1)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false})); m.scale.set(s,s,1); m.layers.set(1); m.visible=false; scene.add(m); return m; };
function makeCrown(ghost){ const g=new THREE.Group(); const m=ghost?new THREE.MeshBasicMaterial({color:'#ffd65a',transparent:true,opacity:0.55,depthWrite:false}):toon('#e8b730',{emissive:'#3a2600'});
  const band=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.14,0.08,20,1,true),m); band.material.side=THREE.DoubleSide; g.add(band);
  for(let i=0;i<7;i++){ const a=i/7*Math.PI*2; const sp=new THREE.Mesh(new THREE.ConeGeometry(0.03,0.1,6),m); sp.position.set(Math.cos(a)*0.145,0.08,Math.sin(a)*0.145); g.add(sp);
    const gem=new THREE.Mesh(new THREE.SphereGeometry(0.016,8,6),ghost?m:toon(['#c8302a','#2f62c4','#3f8a5c'][i%3])); gem.position.set(Math.cos(a)*0.15,0.0,Math.sin(a)*0.15); g.add(gem); }
  if(!ghost) g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(g); g.visible=false; return g; }
const crown=makeCrown(false), ghost=makeCrown(true);
const glowT=ctex(128,128,g=>{ const gr=g.createRadialGradient(64,64,4,64,64,62); gr.addColorStop(0,'rgba(255,236,150,0.95)'); gr.addColorStop(0.5,'rgba(255,200,80,0.35)'); gr.addColorStop(1,'rgba(255,180,60,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const ghostGlow=sprite(glowT,0.6);
const grp=()=>{ const g=new THREE.Group(); scene.add(g); return g; };
const shadowAll=g=>g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; S.L0.push(o); } });

// ===== PARK extras: the developer's sign, the bulldozer =====
const signT=textTex(800,420,(g,W,H)=>{ g.fillStyle='#f2c230'; g.fillRect(0,0,W,H); g.fillStyle='#211712'; g.fillRect(14,14,W-28,H-28); g.fillStyle='#f2c230'; g.fillRect(24,24,W-48,H-48);
  g.fillStyle='#211712'; g.font='bold 74px DejaVu Sans'; g.fillText('ТУТ БУДЕ',W/2,120); g.font='bold 96px DejaVu Sans'; g.fillText('ПАРКІНГ',W/2,225); g.font='bold 52px DejaVu Sans'; g.fillText('40 місць · «Аркадій-Буд»',W/2,330); });
{ const SX=PK+3.2, SZ=-3.9; box(0.07,1.9,0.07,'#5a5f66',SX-0.75,0.95,SZ); box(0.07,1.9,0.07,'#5a5f66',SX+0.75,0.95,SZ); plane(1.7,0.9,signT,SX,1.55,SZ+0.05,{ry:-0.25});
  for(let i=0;i<5;i++){ box(0.06,0.8,0.06,'#d23a2e',SX-2.2+i*0.6,0.4,SZ+0.6); } box(2.5,0.08,0.03,'#f6efe2',SX-1.0,0.65,SZ+0.6); }
function makeDozer(){ const g=grp();
  const Y='#f2c230', K='#2a2622';
  box(1.35,0.55,0.95,Y,0.1,0.62,0,{parent:g}); box(0.62,0.62,0.86,Y,0.32,1.2,0,{parent:g});
  box(0.5,0.42,0.02,'#9fd0e8',0.32,1.24,0.44,{parent:g}); box(0.02,0.42,0.7,'#9fd0e8',0.0,1.24,0,{parent:g});
  box(0.7,0.06,0.9,K,0.32,1.53,0,{parent:g});
  for(const z of [-0.42,0.42]){ box(1.6,0.36,0.24,K,0.05,0.2,z,{parent:g}); for(let i=0;i<4;i++) cyl(0.12,0.12,0.26,'#5a5f66',-0.55+i*0.38,0.2,z,{parent:g}).rotation.x=Math.PI/2; }
  box(0.09,0.62,1.25,'#8a8f96',-0.92,0.38,0,{parent:g}); box(0.5,0.08,0.08,K,-0.65,0.55,0.32,{parent:g}); box(0.5,0.08,0.08,K,-0.65,0.55,-0.32,{parent:g});
  cyl(0.04,0.04,0.38,K,0.62,1.1,0.28,{parent:g});
  g.traverse(o=>{ if(o.isMesh) o.receiveShadow=true; }); return g; }
const dozer=makeDozer(); dozer.position.set(PK+6,0,-2.65);
const smokeT=ctex(128,128,g=>{ const gr=g.createRadialGradient(64,64,6,64,64,60); gr.addColorStop(0,'rgba(80,76,72,0.75)'); gr.addColorStop(1,'rgba(80,76,72,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const puffs=[0,1,2,3].map(()=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeT,transparent:true,depthWrite:false})); m.visible=false; scene.add(m); return m; });
// the crowd: 70 flat ink figures (cards) that pop up behind the action plane
const crowdT=[0,1,2,3,4,5].map(k=>ctex(128,256,(g,W,H)=>{ const cols=['#d23a2e','#2f62c4','#3f8a5c','#e8a12a','#7a5a8a','#2e3550'][k]; g.lineWidth=6; g.strokeStyle=INK;
  g.fillStyle=['#2f3440','#4a3a2a','#2e3550','#4a4a5a','#5a2a2a','#2f3440'][k]; g.beginPath(); g.roundRect(42,170,18,80,6); g.roundRect(68,170,18,80,6); g.fill(); g.stroke();
  g.fillStyle=cols; g.beginPath(); g.roundRect(30,98,68,86,18); g.fill(); g.stroke();
  g.fillStyle='#f2dcc6'; g.beginPath(); g.arc(64,60,40,0,7); g.fill(); g.stroke(); g.fillStyle=INK; g.beginPath(); g.arc(52,58,5,0,7); g.arc(76,58,5,0,7); g.fill();
  g.beginPath(); g.arc(64,72,12,0.2,Math.PI-0.2); g.stroke(); if(k%2){ g.fillStyle=['#211712','#8a5a2a','#c8c2b8'][k%3]; g.beginPath(); g.arc(64,40,40,Math.PI,0); g.fill(); } }));
const crowd=[]; { let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<70;i++){ let x,z,ok=false; for(let t=0;t<30&&!ok;t++){ x=PK-5+rnd()*8.4; z=-3.3-rnd()*4.2; ok=Math.hypot((x-PK-4.6)/1.35,(z+6.8)/0.95)>3.1&&Math.hypot(x-PK+4.8,z+3.2)>0.7&&Math.hypot(x-PK-4.6,z+3.0)>0.7&&!(x>PK+1.6&&z>-4.4); }
    const m=new THREE.Mesh(new THREE.PlaneGeometry(0.62,1.24),new THREE.MeshBasicMaterial({map:crowdT[i%6],transparent:true,alphaTest:0.5,side:THREE.DoubleSide})); const s=0.85+rnd()*0.3; m.userData={x,z,s,ph:rnd()*6,at:i}; m.visible=false; scene.add(m); crowd.push(m); } }

// ===== BRIDGE 1609 (x -120) =====
const ourBanners=[], enemy=[];
{ const gr=new THREE.Mesh(new THREE.PlaneGeometry(40,40),toon('#90ad5a')); gr.rotation.x=-Math.PI/2; gr.position.set(BR,0.002,-4); S.add(gr,{cast:false,recv:true});
  const river=new THREE.Mesh(new THREE.PlaneGeometry(40,3.0),toon('#5f97b4')); river.rotation.x=-Math.PI/2; river.position.set(BR,0.02,-4.7); S.add(river,{cast:false,recv:true});
  for(const z of [-3.15,-6.25]) box(40,0.12,0.18,'#8a7a5a',BR,0.04,z,{cast:false});
  const BX=BR+1.8; box(1.5,0.16,3.9,'#9a8a6c',BX,0.34,-4.7); for(const s of [-1,1]){ box(0.12,0.32,3.9,'#857559',BX+s*0.72,0.56,-4.7); }
  for(const z of [-3.6,-5.8]) box(1.5,0.3,0.4,'#857559',BX,0.15,z);
  S.tree(BR-4.5,-2.6,{s:1.1}); S.tree(BR+5.0,-2.4,{s:1.0}); S.hills(8,-30); S.bgTrees(8,[BR-16,-20,BR+16,-14]);
  S.foregroundClumps?.({xs:[BR-2.6,BR+2.8],z:0.9,s:0.8,h:0.3});
  const bannerT=(col,txt)=>textTex(256,320,(g,W,H)=>{ g.fillStyle=col; g.beginPath(); g.moveTo(0,0); g.lineTo(W,0); g.lineTo(W,H-60); g.lineTo(W/2,H); g.lineTo(0,H-60); g.fill(); g.strokeStyle=INK; g.lineWidth=8; g.stroke(); if(txt){ g.fillStyle='#e8b730'; g.font='bold 150px DejaVu Sans'; g.fillText(txt,W/2,H*0.42); } });
  const ourT=bannerT('#a8262c','М'), enT=bannerT('#2e3550','');
  for(let i=0;i<10;i++){ const g=grp(); const x=BR-4.4+i*0.95+(i%2)*0.2, z=-2.3-(i%3)*0.3; g.position.set(x,0,z); cyl(0.025,0.025,2.2,'#5a4028',0,1.1,0,{parent:g}); const fl=plane(0.45,0.56,ourT,0.24,1.85,0,{parent:g,transparent:true}); g.userData.at=i; g.visible=false; ourBanners.push(g); }
  for(let i=0;i<64;i++){ const x=BR-5+((i*37)%64)/64*11, z=-7.4-((i*13)%9)/9*3.4; const sp=cyl(0.015,0.015,1.9,'#4a3a2a',x,0.95,z,{seg:6}); enemy.push(sp); if(i%8===0){ const g=grp(); g.position.set(x+0.1,0,z); cyl(0.02,0.02,2.4,'#3a2a1e',0,1.2,0,{parent:g}); plane(0.5,0.62,enT,0.27,2.0,0,{parent:g,transparent:true}); } } }
// weapons of 1609
const sword=grp(); { box(0.045,0.62,0.012,'#d8dde2',0,0.38,0,{parent:sword}); box(0.2,0.035,0.03,'#e8b730',0,0.06,0,{parent:sword}); box(0.035,0.12,0.03,'#5a3a22',0,-0.02,0,{parent:sword}); shadowAll(sword); sword.visible=false; }
const spears=[0,1].map(()=>{ const g=grp(); cyl(0.016,0.016,1.75,'#5a4028',0,0,0,{parent:g,seg:6}); const tip=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.16,6),toon('#c8ccd0')); tip.position.y=0.95; g.add(tip); shadowAll(g); g.visible=false; return g; });

// ===== FLAT evening =====
const lampL=new THREE.PointLight('#ffc98a',0,8,1.3); lampL.position.set(RM-0.6,2.4,-1.0); scene.add(lampL);

// ---------- props ----------
const napT=[0,1,2,3].map(st=>textTex(512,512,(g,W,H)=>{ g.fillStyle='#fbf7ee'; g.fillRect(0,0,W,H); g.strokeStyle='#d8cfbf'; g.lineWidth=3; for(let i=24;i<W;i+=40){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,8); g.stroke(); }
  g.strokeStyle='#2f62c4'; g.lineWidth=8; g.beginPath(); g.ellipse(W/2,H/2+30,190,130,0,0,7); g.stroke(); g.fillStyle='#2f62c4'; g.font='bold 40px DejaVu Sans'; g.fillText('ПАРК',W/2,70);
  g.fillStyle='#d23a2e'; g.beginPath(); g.moveTo(W-30,H/2+30); g.lineTo(W-90,H/2+5); g.lineTo(W-90,H/2+55); g.fill(); g.font='bold 30px DejaVu Sans'; g.fillText('бульдозер',W-110,H/2-30);
  g.font='bold 34px DejaVu Sans';
  if(st>=1){ g.fillStyle='#3f8a5c'; for(let i=0;i<3;i++) g.fillRect(110+i*34,180+i*44,26,26); g.fillText('ФЛАНГ: бабусі',150,140); }
  if(st>=2){ g.fillStyle='#c8302a'; g.font='bold 70px DejaVu Sans'; g.fillText('♪',W/2-10,H/2+50); g.font='bold 34px DejaVu Sans'; g.fillText('ЦЕНТР: музика',W/2,H/2+120); }
  if(st>=3){ g.fillStyle='#e8a12a'; g.beginPath(); g.arc(150,H-90,22,0,7); g.fill(); g.fillStyle='#211712'; g.fillText('РЕЗЕРВ: Стас',190,H-40); } }));
const napkin=new THREE.Mesh(new THREE.PlaneGeometry(0.36,0.36),new THREE.MeshBasicMaterial({map:napT[0],side:THREE.DoubleSide})); napkin.visible=false; scene.add(napkin);
const letterT=textTex(600,800,(g,W,H)=>{ g.fillStyle='#fbf3df'; g.fillRect(0,0,W,H); g.strokeStyle='#c79a2e'; g.lineWidth=14; g.strokeRect(20,20,W-40,H-40); g.fillStyle='#7a1f2b'; g.font='bold 58px DejaVu Sans'; g.fillText('ЗАПРОШЕННЯ',W/2,120);
  g.fillStyle='#211712'; g.font='36px DejaVu Sans'; ['Міський музей','запрошує на відкриття','виставки'].forEach((t,i)=>g.fillText(t,W/2,230+i*52));
  g.fillStyle='#7a1f2b'; g.font='bold 46px DejaVu Sans'; g.fillText('«МИРОСЛАВ',W/2,420); g.fillText('ВЕЛИКИЙ»',W/2,476); g.fillStyle='#211712'; g.font='italic 36px DejaVu Sans'; g.fillText('Для вас —',W/2,580); g.font='bold 40px DejaVu Sans'; g.fillStyle='#c8302a'; g.fillText('почесне місце',W/2,636);
  g.fillStyle='#c8302a'; g.beginPath(); g.arc(W/2,725,34,0,7); g.fill(); g.fillStyle='#e8b730'; g.font='bold 40px DejaVu Sans'; g.fillText('М',W/2,727); });
const letter=new THREE.Mesh(new THREE.PlaneGeometry(0.3,0.4),new THREE.MeshBasicMaterial({map:letterT,side:THREE.DoubleSide})); letter.visible=false; scene.add(letter);
function makeViolin(){ const g=new THREE.Group(); const body=new THREE.Mesh(new THREE.SphereGeometry(0.09,12,10),toon('#a8501e')); body.scale.set(1.6,1,0.35); g.add(body);
  const neck=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.025,0.02),toon('#3a2418')); neck.position.set(0.22,0,0); g.add(neck); const head=new THREE.Mesh(new THREE.SphereGeometry(0.022,8,6),toon('#3a2418')); head.position.set(0.33,0,0); g.add(head);
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(g); return g; }
const violin=makeViolin(); violin.scale.setScalar(0.72);
const fbow=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.5,6),toon('#3a2418')); scene.add(fbow); S.L0.push(fbow);
const phones=[0,1,2,3].map(()=>{ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.13,0.012),toon('#22262a')); g.add(b); const s=new THREE.Mesh(new THREE.PlaneGeometry(0.058,0.11),new THREE.MeshBasicMaterial({color:'#9fd8ff'})); s.position.z=0.007; g.add(s); scene.add(g); g.visible=false; return g; });
// Olya's stream: a phone on a tripod + REC
const tripod=grp(); { for(const a of [0,2.1,4.2]){ const l=cyl(0.01,0.01,1.0,'#2a2622',Math.cos(a)*0.12,0.48,Math.sin(a)*0.12,{parent:tripod,seg:6}); l.rotation.set(Math.sin(a)*0.24,0,-Math.cos(a)*0.24); } const ph=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.15,0.014),toon('#22262a')); ph.position.y=1.02; tripod.add(ph); shadowAll(tripod); tripod.visible=false; }
const recT=textTex(256,96,(g,W,H)=>{ g.fillStyle='rgba(20,20,20,0.85)'; g.beginPath(); g.roundRect(4,4,W-8,H-8,20); g.fill(); g.fillStyle='#e0302a'; g.beginPath(); g.arc(46,H/2,22,0,7); g.fill(); g.fillStyle='#fff'; g.font='bold 50px DejaVu Sans'; g.fillText('LIVE',150,H/2+3); });
const rec=sprite(recT,0.3);
const noteT=textTex(128,128,(g,W,H)=>{ g.fillStyle='#211712'; g.font='bold 100px DejaVu Sans'; g.fillText('♪',W/2,H/2); });
const notes=[0,1,2,3].map(()=>sprite(noteT,0.16));
const burstT=(txt,col='#d23a2e',fs=130)=>textTex(1024,420,(g,W,H)=>{ g.fillStyle='#fff6d6'; g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, r=i%2?0.42:0.5; g.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*H*r*0.95); } g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=14; g.stroke();
  g.fillStyle=col; g.font='bold '+fs+'px DejaVu Sans'; g.lineWidth=10; g.strokeText(txt,W/2,H/2+6); g.fillText(txt,W/2,H/2+6); });
const burstGo=sprite(burstT('РУШАЄ!'),1), burstWin=sprite(burstT('ПЕРЕМОГА!','#3f8a5c',112),1), burstBr=sprite(burstT('ТРИМАТИ МІСТ!','#a8262c',92),1);
const conf=[]; for(let i=0;i<46;i++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(0.05,0.03),new THREE.MeshBasicMaterial({color:['#e8b730','#c8302a','#f6efe2','#2f62c4','#3f8a5c'][i%5],side:THREE.DoubleSide})); m.visible=false; scene.add(m); conf.push(m); }

// ---------- actors ----------
const actors=await S.loadActors(['specs/vitalik.json','specs/arkadiy.json','specs/skrypalka.json','specs/babusya.json','specs/stas.json','specs/podruha.json','specs/miroslav.json','specs/voyin.json','specs/varta.json']);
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
const A=[0,1,2,3,4,5,6,7,8].map(armL);
const cross=(i,F,x,o={})=>M_(i,F,x,{hl:[0.1,-A[i]*0.38],hr:[0.13,-A[i]*0.33],...o});
const hold2=(i,F,x,o={})=>M_(i,F,x,{tilt:0.15,hl:[0.25,-A[i]*0.18],hr:[0.27,-A[i]*0.15],...o});
const callP=(i,F,x,o={})=>M_(i,F,x,{tilt:0.1,hl:[0.05,-A[i]*0.7],hr:[0.07,A[i]*0.45],...o});

// 0 · Vitalik
const VX=PK+1.2;
const trV=track([
  {f0:0,f1:CUT.B,F:1,z:-1.4,pose:seqp([[0,cross(0,1,PK+0.9,{tilt:-0.1})],[STAV,G(0,'point',1,PK+0.9,STAV,CUT.B)]])},
  {f0:KING-34,f1:CUT.U,F:1,z:-1.4,pose:seqp([[KING-34,W_(0,1,KING-34,KING+6,PK-3.0,PK-1.2,20)],[KING+6,M_(0,1,PK-1.2,{tilt:-0.05})],[POLE-6,G(0,'think',1,PK-1.2,POLE-6,CUT.U)]])},
  {f0:CUT.C,f1:GO,F:-1,z:-1.2,pose:seqp([[CUT.C,W_(0,-1,CUT.C,OLYA,VX+0.6,VX,24,{lean:0.02})],[OLYA,M_(0,-1,VX,{hl:[-0.12,-A[0]*0.65],hr:[-0.14,-A[0]*0.6],tilt:-0.08})],[SHTR+4,G(0,'facepalm',-1,VX,SHTR+4,PLAN)],[PLAN,hold2(0,-1,VX)]])},
  {f0:GO,f1:CUT.F,F:1,z:-1.2,pose:seqp([[GO,G(0,'point',1,VX,GO,STREAM)],[STREAM,cross(0,1,VX)],[CROWD,M_(0,1,VX,{tilt:-0.15,hl:[0.15,-A[0]*0.4],hr:[0.2,A[0]*0.5]})],[RETR,G(0,'laugh',1,VX,RETR,WIN)],[WIN,G(0,'jump',1,VX,WIN,BEZ)],[BEZ,G(0,'cheer',1,VX,BEZ,CUT.F)]])},
  {f0:CUT.F,f1:TOTAL,F:-1,z:-1.9,pose:seqp([[CUT.F,M_(0,-1,RM-0.6,{tilt:0.1})],[ZAP-14,hold2(0,-1,RM-0.6)],[POCH,hold2(0,-1,RM-0.6,{lean:-0.08,tilt:-0.1})],[NEXT,G(0,'think',-1,RM-0.6,NEXT,TOTAL)]])},
]);
// 1 · Arkadiy
const trA=track([
  {f0:CUT.B,f1:CUT.U,F:-1,z:-1.5,pose:seqp([[CUT.B,W_(1,-1,CUT.B,ARK+8,PK+2.8,PK+1.0,22)],[ARK+8,M_(1,-1,PK+1.0,{hl:[0.2,-A[1]*0.25],hr:[0.25,-A[1]*0.2]})],[PMIS-4,G(1,'point',-1,PK+1.0,PMIS-4,KING+20)],[KING+20,M_(1,-1,PK+1.0,{hl:[0.2,-A[1]*0.25],hr:[0.25,-A[1]*0.2]})]])},
  {f0:GO-20,f1:CUT.F,F:-1,z:-1.3,pose:seqp([[GO-20,W_(1,-1,GO-20,GO+10,PK+3.6,PK+2.6,22)],[GO+10,M_(1,-1,PK+2.6,{tilt:0.1,hl:[0.2,-A[1]*0.3],hr:[0.25,-A[1]*0.2]})],[TRYS,G(1,'scared',-1,PK+2.6,TRYS,ARK2)]])},
]);
// fix facing for the retreat: split into its own segment below
const trA2=track([{f0:ARK2,f1:ARK2+70,F:1,z:-1.3,pose:W_(1,1,ARK2,ARK2+70,PK+2.6,PK+6.0,16,{lean:0.2})}]);
const trArk=f=>(f>=ARK2&&f<ARK2+70)?trA2(f):(f>=ARK2+70&&f>=GO-20&&f<CUT.F?null:trA(f));
// 2 · Olya
const play=(x,F=1,o={})=>f=>mk(AA[2].P,F,{x,tilt:0.25,lean:-0.03,hl:[0.28,A[2]*0.62],hr:[0.1+0.14*Math.sin(f*0.28),A[2]*(0.32+0.05*Math.sin(f*0.28))],...o});
const OX=PK-1.6;
const trO=track([{f0:CUT.C,f1:CUT.F,F:1,z:-1.7,pose:seqp([[CUT.C,M_(2,1,OX,{tilt:-0.05})],[OLYA,G(2,'wave',1,OX,OLYA,OLYA+30)],[OLYA+30,M_(2,1,OX,{})],[CENTR,G(2,'bow',1,OX,CENTR,REZ)],[REZ,M_(2,1,OX,{})],[STREAM,play(OX)],[WIN,G(2,'cheer',1,OX,WIN,CUT.F)]])}]);
// 3 · babusya
const BX=PK-0.8;
const trB=track([{f0:CUT.C,f1:CUT.F,F:1,z:-1.75,pose:seqp([[CUT.C,M_(3,1,BX,{})],[BAB,G(3,'wave',1,BX,BAB,BAB+30)],[BAB+30,M_(3,1,BX,{})],[FLANG,G(3,'angry_stomp',1,BX,FLANG,CENTR)],[CENTR,M_(3,1,BX,{})],[SBAB-6,callP(3,1,BX)],[CROWD,G(3,'laugh',1,BX,CROWD,WIN)],[WIN,G(3,'cheer',1,BX,WIN,CUT.F)]])}]);
// 4 · Stas
const SX=PK+0.0;
const trS=track([{f0:CUT.C,f1:CUT.F,F:1,z:-1.65,pose:seqp([[CUT.C,M_(4,1,SX,{})],[SHTR-6,G(4,'angry_stomp',1,SX,SHTR-6,PLAN)],[PLAN,M_(4,1,SX,{})],[REZ+8,G(4,'shrug',1,SX,REZ+8,GO)],[GO,M_(4,1,SX,{})],[CROWD,G(4,'scared',1,SX,CROWD,RETR)],[WIN,G(4,'cheer',1,SX,WIN,CUT.F)]])}]);
// 5 · granny's friend
const PX=PK-2.5;
const trP=track([{f0:PODR-30,f1:CUT.F,F:1,z:-1.0,pose:seqp([[PODR-30,W_(5,1,PODR-30,PODR+10,PK-4.6,PX,18)],[PODR+10,callP(5,1,PX)],[CROWD+20,G(5,'cheer',1,PX,CROWD+20,RETR)],[RETR,G(5,'laugh',1,PX,RETR,WIN)],[WIN,G(5,'jump',1,PX,WIN,CUT.F)]])}]);
// 6,7,8 · flashback: the king holds the bridge
const KX=BR-0.2;
const trK=track([{f0:CUT.U,f1:CUT.C,F:1,z:-1.5,pose:seqp([[CUT.U,M_(6,1,KX,{lean:0.05,hl:[0.12,-A[6]*0.5],hr:[0.25,A[6]*0.55]})],[TYS-10,G(6,'point',1,KX,TYS-10,SEKR)],[SEKR,M_(6,1,KX,{tilt:-0.1,hl:[0.12,-A[6]*0.5],hr:[0.25,A[6]*0.55]})],[ZNAT-6,G(6,'cheer',1,KX,ZNAT-6,CUT.C)]])}]);
const trW1=track([{f0:CUT.U,f1:CUT.C,F:1,z:-1.95,pose:seqp([[CUT.U,M_(7,1,BR+0.75,{hr:[0.18,-A[7]*0.1],hl:[0.1,-A[7]*0.6]})],[ZNAT,G(7,'cheer',1,BR+0.75,ZNAT,CUT.C)]])}]);
const trW2=track([{f0:CUT.U,f1:CUT.C,F:1,z:-1.85,pose:seqp([[CUT.U,M_(8,1,BR-1.1,{hr:[0.18,-A[8]*0.1],hl:[0.1,-A[8]*0.6]})],[ZNAT+6,G(8,'cheer',1,BR-1.1,ZNAT+6,CUT.C)]])}]);
const TRACK=[trV,trArk,trO,trB,trS,trP,trK,trW1,trW2];
const EMO=[
  makeEmotionTrack([[0,'smug'],[STAV,'anger'],[CUT.B,'neutral'],[POLE,'smug'],[CUT.C,'neutral'],[OLYA,'happy'],[SHTR,'sad'],[PLAN,'smug'],[GO,'anger'],[STREAM,'smug'],[CROWD,'joy'],[RETR,'laugh'],[WIN,'joy'],[CUT.F,'neutral'],[ZAP,'surprise'],[POCH,'shock'],[NEXT,'surprise']],[40,KING+30,ARMY+40,PLAN+40,STREAM+40,LETTER+30]),
  makeEmotionTrack([[0,'smug'],[STAV-6,'laugh'],[CUT.B,'smug'],[PMIS,'happy'],[GO,'smug'],[TRYS,'fear'],[ARKM,'shock'],[ARK2,'fear']],[ARK+30,GO+30]),
  makeEmotionTrack([[0,'happy'],[STREAM,'smug'],[CROWD,'joy'],[WIN,'joy']],[ARMY+30,STREAM+40]),
  makeEmotionTrack([[0,'neutral'],[BAB,'happy'],[FLANG,'anger'],[SBAB,'smug'],[CROWD,'laugh'],[WIN,'joy']],[ARMY+20,GO+20]),
  makeEmotionTrack([[0,'neutral'],[SHTR-6,'anger'],[REZ,'sad'],[CROWD,'surprise'],[WIN,'joy']],[ARMY+50,GO+40]),
  makeEmotionTrack([[0,'happy'],[CROWD+20,'joy'],[RETR,'laugh']],[PODR+40]),
  makeEmotionTrack([[0,'anger'],[TYS,'rage'],[SEKR,'smug'],[ZNAT,'joy']],[FLASH+30]),
  makeEmotionTrack([[0,'fear'],[ZNAT,'joy']],[FLASH+40]),
  makeEmotionTrack([[0,'neutral'],[TYS,'fear'],[ZNAT,'joy']],[FLASH+20]),
];
actors[0].man.setFaceFx(faceFx(fx('steam',STAV,CUT.B),fx('sparks',POLE,CUT.U),fx('sweat',SHTR,PLAN),fx('exclamation',GO,GO+30),fx('hearts',WIN,CUT.F),fx('exclamation',POCH,POCH+30),fx('question',NEXT,TOTAL)));
actors[1].man.setFaceFx(faceFx(fx('sweat',TRYS,CUT.F),fx('exclamation',ARKM,ARKM+30)));
actors[4].man.setFaceFx(faceFx(fx('steam',SHTR-6,SHTR+30),fx('sweat',CROWD,RETR)));
actors[3].man.setFaceFx(faceFx(fx('steam',FLANG,CENTR)));
actors[6].man.setFaceFx(faceFx(fx('steam',TYS,SEKR),fx('sparks',ZNAT,CUT.C)));

// ---------- comic overlays ----------
S.counter({from:4,to:4,f0:4,f1:MORN-6,label:'КОРОЛЬ ЕПОХИ В ТІЛІ НОУНЕЙМА',style:'badge',prefix:'серія ',pos:'top-center'});
S.counter({from:7,to:7,f0:MORN,f1:ARK-4,label:'РАНОК',style:'badge',suffix:':00',pos:'top-right'});
S.counter({from:0,to:40,f0:PMIS-4,f1:KING+20,label:'ПАРКОМІСЦЬ',style:'score',pos:'top-right'});
S.thoughtBubble(actors[0],{text:'поле бою',icon:'lightbulb',f0:POLE,f1:CUT.U-2,side:'left'});
S.flashback(CUT.U,CUT.C,{sepia:0.6,vignette:0.6,grain:0.45,fade:6});
S.counter({from:1609,to:1609,f0:FLASH+2,f1:MIR,label:'РІК',style:'badge',pos:'top-center'});
S.counter({from:100,to:100,f0:MIR+6,f1:SEKR,label:'НАШИХ',style:'score',pos:'top-left'});
S.counter({from:0,to:1000,f0:TYS-14,f1:SEKR,label:'ВОРОГІВ',style:'score',pos:'top-right'});
S.counter({from:100,to:100,f0:SEKR+4,f1:CUT.C-2,label:'ВОРОГ ДУМАЄ',style:'score',suffix:'?',pos:'top-right'});
S.counter({from:9,to:9,f0:GO,f1:STREAM,label:'ГОДИНА',style:'badge',suffix:':00',pos:'top-right'});
S.phoneScreen({sender:'Бабусі району 💬',time:'09:02',messages:[{text:'Дівчата, всі в парк!',me:true,at:SBAB+10},{text:'Беру онуків',me:false,at:PODR},{text:'І сусіда з собакою!',me:false,at:PODR+28},{text:'Біжу!',me:false,at:CROWD-6}],f0:SBAB,f1:CROWD+16,side:'right',typing:false,battery:62,scale:0.8});
S.counter({from:0,to:300,f0:CROWD+6,f1:RETR,label:'ЛЮДЕЙ У ПАРКУ',style:'score',pos:'top-center'});
S.counter({from:0,to:0,f0:BEZ,f1:CUT.F-2,label:'УДАРІВ',style:'score',pos:'top-right'});
S.counter({from:5,to:5,f0:DALI-2,f1:TOTAL,label:'ДАЛІ БУДЕ',style:'badge',prefix:'серія ',pos:'top-center'});

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sVa=sub(0,PK+0.9,-1.4), P_dzA=pointSubject([PK+2.9,0.9,-2.65],1.1);
const sAb=sub(1,PK+1.0,-1.5), sVb=sub(0,PK-1.2,-1.4), P_sign=pointSubject([PK+3.2,1.4,-3.9],1.0);
const sK=sub(6,KX,-1.5), sW1=sub(7,BR+0.75,-1.95), sW2=sub(8,BR-1.1,-1.85), P_en=pointSubject([BR+1.6,1.0,-8.5],2.0);
const sVc=sub(0,VX,-1.2), sO=sub(2,OX,-1.7), sB=sub(3,BX,-1.75), sSt=sub(4,SX,-1.65), sPd=sub(5,PX,-1.0), sAc=sub(1,PK+2.6,-1.3), P_nap=pointSubject([VX-0.25,0.78,-1.05],0.4), P_dzC=pointSubject([PK+3.6,0.9,-2.65],1.3);
const sVf=sub(0,RM-0.6,-1.9), P_let=pointSubject([RM-0.85,0.8,-1.75],0.45);
const cam=autoCamera([
  {at:0,size:'MS',subj:groupSubject(sVa,P_dzA),move:'push',az:24,k:1.7,label:'hook: bulldozer vs a king without an army'},
  {at:48,size:'MCU',subj:sVa,move:'push',az:-18,k:1.7,label:'the king, arms crossed'},
  {at:STAV-4,size:'MS',subj:groupSubject(sVa,P_dzA),move:'arc',az:20,k:1.7,label:'bets are open'},
  {at:CUT.B,cut:true,size:'WS',subj:groupSubject(sAb,P_sign),move:'drift',az:22,k:1.7,label:'cut: 7 a.m., the park'},
  {at:ARK+10,size:'MS',subj:sAb,move:'push',az:-20,k:1.7,label:'developer Arkadiy'},
  {at:PMIS,size:'MCU',subj:sAb,move:'push',az:18,k:1.7,label:'parking places instead of lindens'},
  {at:KING-20,size:'MS',subj:groupSubject(sVb,sAb),move:'arc',az:24,k:1.7,label:'Vitalik sees…'},
  {at:POLE-6,size:'MCU',subj:sVb,move:'push',az:-18,k:1.7,label:'…a battlefield'},
  {at:CUT.U,cut:true,size:'WS',subj:groupSubject(sK,sW1,sW2),move:'drift',az:22,k:1.7,label:'flash: 1609, the bridge'},
  {at:MIR+6,size:'MS',subj:sK,move:'push',az:-20,k:1.7,label:'Miroslav'},
  {at:TYS-12,size:'MS',subj:groupSubject(sK,sW1),move:'arc',az:26,k:1.7,label:'100 against 1000'},
  {at:SEKR,size:'MCU',subj:sK,move:'push',az:16,k:1.7,label:'the secret'},
  {at:ZNAT-4,size:'WS',subj:groupSubject(sW2,sK,sW1),move:'pull',az:-22,k:1.7,label:'banners everywhere'},
  {at:CUT.C,cut:true,size:'MS',subj:groupSubject(sO,sB,sSt),move:'drift',az:22,k:1.7,label:'cut: Vitalik\'s army'},
  {at:OLYA-2,size:'MS',subj:sO,move:'push',az:-20,k:1.7,label:'Olya'},
  {at:BAB-2,size:'MS',subj:groupSubject(sB,sSt),move:'arc',az:20,k:1.7,label:'granny, Stas'},
  {at:SHTR-6,size:'MCU',subj:sSt,move:'push',az:18,k:1.7,label:'still wants a fine'},
  {at:PLAN-4,size:'MS',subj:sVc,move:'push',az:-22,k:1.7,label:'the plan on a napkin'},
  {at:FLANG-4,size:'INSERT',subj:P_nap,move:'push',az:14,k:1.7,label:'INSERT napkin'},
  {at:REZ,size:'MS',subj:groupSubject(sSt,sVc),move:'arc',az:20,k:1.7,label:'reserve — Stas'},
  {at:GO-6,size:'MS',subj:groupSubject(sAc,P_dzC),move:'push',az:24,k:1.7,label:'9:00 the bulldozer moves'},
  {at:STREAM,size:'MS',subj:sO,move:'push',az:-20,k:1.7,label:'Olya streams'},
  {at:SBAB-4,size:'MS',subj:sB,move:'arc',az:22,k:1.7,label:'granny calls'},
  {at:PODR+8,size:'MS',subj:sPd,move:'push',az:-20,k:1.7,label:'friends call friends'},
  {at:CROWD+8,size:'MS',subj:groupSubject(sSt,sAc),move:'pull',az:20,k:1.7,label:'300 people'},
  {at:ARKM-8,size:'MCU',subj:sAc,move:'push',az:-18,k:1.7,label:'everyone wants a word with Arkadiy'},
  {at:RETR,size:'MS',subj:groupSubject(sVc,sub(1,PK+3.0,-1.3)),move:'arc',az:24,k:1.7,label:'retreat'},
  {at:WIN,size:'MS',subj:groupSubject(sB,sSt,sVc),move:'push',az:-20,k:1.7,label:'victory'},
  {at:BEZ+8,size:'MCU',subj:sVc,move:'push',az:18,k:1.7,label:'without a single blow'},
  {at:CUT.F,cut:true,size:'MS',subj:sVf,move:'drift',az:22,k:1.7,label:'cut: evening, a letter'},
  {at:ZAP,size:'INSERT',subj:P_let,move:'push',az:14,k:1.7,label:'INSERT invitation'},
  {at:POCH-4,size:'MCU',subj:sVf,move:'push',az:-18,k:1.7,label:'an honorary seat'},
  {at:NEXT-4,size:'MS',subj:sVf,move:'arc',az:20,k:1.7,label:'who recognised him?'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:RUSH,frames:10,amp:0.5}); impactShake(S,{at:WIN,frames:8,amp:0.4}); dutch(S,{from:TYS-12,to:SEKR,deg:5});

// ---------- looks ----------
const D0={fog:'#'+scene.fog.color.getHexString(),hemi:S.hemi.intensity,sun:S.sun.intensity,sunC:'#'+S.sun.color.getHexString()};
const LOOK={
  A:{fog:D0.fog,near:14,far:70,hemi:D0.hemi,sun:D0.sun,sunC:D0.sunC,sky:true},
  B:{fog:'#e8dcc8',near:12,far:60,hemi:D0.hemi*0.95,sun:D0.sun*0.85,sunC:'#ffe2b8',sky:true},
  C:{fog:D0.fog,near:14,far:70,hemi:D0.hemi,sun:D0.sun,sunC:D0.sunC,sky:true},
  U:{fog:'#e9d3a6',near:10,far:40,hemi:D0.hemi,sun:D0.sun,sunC:'#ffd49a',sky:true},
  F:{fog:'#3a3040',near:7,far:28,hemi:1.1,sun:0.25,sunC:'#8aa0d8',sky:false,lamp:2.4,win:'#3a3a60'},
};
let curLook=null;
function look(t){ if(curLook===t) return; curLook=t; const L=LOOK[t]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=L.sky; lampL.intensity=L.lamp||0;
  if(roomWin&&L.win) roomWin.material.color.set(L.win); scene.background=L.sky?null:new THREE.Color(L.bg||L.fog); }

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const SFX=[
  {f:2,name:'whoosh',gain:-10},{f:STAV,name:'bell',gain:-8},{f:CUT.B,name:'whoosh',gain:-12},{f:PMIS,name:'ding',gain:-10},{f:POLE,name:'impact',gain:-10},
  {f:CUT.U,name:'whoosh',gain:-10},{f:TYS,name:'gasp',gain:-10},{f:ZNAT,name:'swoosh',gain:-8},{f:ZNAT+12,name:'pop',gain:-10},{f:ZNAT+24,name:'pop',gain:-10},
  {f:CUT.C,name:'whip',gain:-10},{f:OLYA,name:'ding',gain:-12},{f:SHTR,name:'boing',gain:-10},{f:PLAN,name:'paper',gain:-8},{f:FLANG,name:'pop',gain:-10},{f:CENTR,name:'pop',gain:-10},{f:REZ,name:'pop',gain:-10},
  {f:RUSH,name:'impact',gain:-6},{f:STREAM,name:'beep',gain:-8},{f:SBAB+10,name:'beep',gain:-10},{f:PODR,name:'beep',gain:-10},{f:PODR+28,name:'beep',gain:-10},
  {f:CROWD,name:'footsteps',gain:-10},{f:CROWD+20,name:'footsteps',gain:-10},{f:TRYS,name:'gasp',gain:-8},{f:ARKM,name:'chuckle',gain:-12},{f:RETR,name:'whoosh',gain:-10},{f:WIN,name:'bell',gain:-6},{f:BEZ,name:'laugh',gain:-12},
  {f:CUT.F,name:'whoosh',gain:-10},{f:ZAP,name:'paper',gain:-8},{f:POCH,name:'gasp',gain:-8},{f:DALI,name:'bell',gain:-8},
];
const KEYF=[6,STAV+10,ARK+20,PMIS+10,POLE+10,MIR+10,TYS+10,ZNAT+20,OLYA+10,SHTR+6,FLANG+10,REZ+20,RUSH+6,STREAM+20,PODR+20,TRYS+10,ARKM+10,ARK2+20,BEZ+10,ZAP+20,POCH+10,TOTAL-6];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map((t,i)=>[t[0]+i,t[1]])),setting:'custom',actors:actors.length,vo:'scene/king4/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

// bulldozer x over time (blade faces -x)
const dozerX=f=>{ const tk=takeAt(f);
  if(tk==='A') return PK+3.35-0.5*sstep(0,STAV,f);
  if(tk==='B') return PK+6.2;
  if(tk==='C'){ if(f<GO) return PK+7.5; if(f<RETR) return PK+7.5-3.9*sstep(GO,CROWD,f); return PK+3.6+4.0*sstep(RETR,WIN+10,f); }
  return null; };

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
    S.footShadows(i*2,st,s.p,f);
    H[i]={L:S.cardW(st,f,R.handL),R:S.cardW(st,f,R.handR),head:S.cardW(st,f,R.head),neck:S.cardW(st,f,[R.head[0],R.head[1]-a.man.prop.HR*1.1]),st};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  const n=S.cardNormal(f), nAng=Math.atan2(n[0],n[2]);
  const atHand=(o,h,off=0.12,dy=0)=>o.position.set(h[0]+n[0]*off,h[1]+dy,h[2]+n[2]*off);
  const headTop=(i,dy)=>[H[i].head[0]+n[0]*0.02,H[i].head[1]+dy,H[i].head[2]+n[2]*0.02];
  const mid=(i,off,dy=0)=>[(H[i].L[0]+H[i].R[0])/2+n[0]*off,(H[i].L[1]+H[i].R[1])/2+dy,(H[i].L[2]+H[i].R[2])/2+n[2]*off];
  // bulldozer + exhaust
  const dx=dozerX(f); dozer.visible=dx!==null; puffs.forEach(p=>p.visible=false);
  if(dx!==null){ dozer.position.x=dx; const moving=(tk==='A'&&f<STAV)||(tk==='C'&&f>=GO&&f<WIN+10); dozer.position.y=moving?0.012*Math.sin(f*1.3):0; dozer.rotation.z=moving?0.006*Math.sin(f*0.9):0;
    if(moving) puffs.forEach((p,k)=>{ const t=((f+k*9)%36)/36; p.visible=true; p.position.set(dx+0.62,1.3+t*0.9,-2.65+0.28); const s=0.15+t*0.4; p.scale.set(s,s,1); p.material.opacity=0.8*(1-t); }); }
  // crowd
  crowd.forEach(m=>{ m.visible=false; if(tk!=='C'||f<CROWD) return; const u=m.userData; const t0=CROWD+u.at*1.6; if(f<t0) return; const k=sstep(t0,t0+8,f); m.visible=true; const jump=f>=WIN?Math.abs(Math.sin(f*0.35+u.ph))*0.12:0.02*Math.sin(f*0.2+u.ph); m.position.set(u.x,0.62*u.s*k+jump,u.z); m.scale.set(u.s,u.s*k,1); m.rotation.y=nAng; });
  // napkin plan
  napkin.visible=false; if(tk==='C'&&H[0]&&f>=PLAN&&f<GO){ const st=f>=REZ?3:f>=CENTR?2:f>=FLANG?1:0; napkin.material.map=napT[st]; napkin.visible=true; napkin.position.set(...mid(0,0.13,0.06)); napkin.rotation.set(-0.15,nAng,0); }
  // letter
  letter.visible=false; if(tk==='F'&&H[0]&&f>=ZAP-14&&f<NEXT){ letter.visible=true; letter.position.set(...mid(0,0.13,0.1)); letter.rotation.set(-0.1,nAng,0); }
  // violin while Olya streams
  violin.visible=false; fbow.visible=false;
  if(tk==='C'&&H[2]&&f>=STREAM+4&&f<WIN){ const F=H[2].st.F, nk=H[2].neck, L=H[2].L; violin.visible=true; violin.position.set(nk[0]*0.35+L[0]*0.65+n[0]*0.07,Math.min(nk[1]-0.1,(nk[1]+L[1])/2),nk[2]*0.35+L[2]*0.65+n[2]*0.07); violin.rotation.set(0,nAng+(F>0?0:Math.PI),F>0?0.35:-0.35);
    fbow.visible=true; atHand(fbow,H[2].R,0.15,0); fbow.rotation.set(0,0,Math.PI/2+(F>0?-0.5:0.5)); }
  notes.forEach((nt,k)=>{ nt.visible=false; if(!(tk==='C'&&H[2]&&f>=STREAM+4&&f<WIN)) return; const t=((f+k*13)%52)/52; nt.visible=true; nt.position.set(H[2].head[0]+0.25+t*0.5*(k%2?1:-0.4),H[2].head[1]+0.1+t*0.7,H[2].head[2]+0.1); nt.material.opacity=1-t; const s=0.12+0.05*t; nt.scale.set(s,s,1); });
  tripod.visible=false; rec.visible=false; if(tk==='C'&&f>=STREAM&&f<CUT.F){ tripod.visible=true; tripod.position.set(OX+0.55,0,-1.25); rec.visible=Math.floor(f/12)%2===0||f<STREAM+20; rec.position.set(OX+0.55,1.25,-1.25); }
  // phones: Arkadiy (hook), granny + her friend calling
  phones.forEach(p=>p.visible=false);
  if(tk==='A'&&H[1]){ phones[0].visible=true; atHand(phones[0],H[1].R,0.12,0.04); phones[0].rotation.set(0,nAng,0); }
  if(tk==='C'&&H[3]&&f>=SBAB-6&&f<CROWD){ phones[1].visible=true; atHand(phones[1],H[3].R,0.12,0.0); phones[1].rotation.set(0,nAng,0.3); }
  if(tk==='C'&&H[5]&&f>=PODR+6&&f<CROWD+20){ phones[2].visible=true; atHand(phones[2],H[5].R,0.12,0.0); phones[2].rotation.set(0,nAng,0.3); }
  // flashback props: sword, spears, banners
  sword.visible=false; spears.forEach(s=>s.visible=false);
  if(tk==='U'){ if(H[6]){ sword.visible=true; atHand(sword,H[6].R,0.13,0); sword.rotation.set(0,nAng,H[6].st.F>0?-0.35:0.35); }
    [[7,0],[8,1]].forEach(([i,k])=>{ if(!H[i]) return; spears[k].visible=true; atHand(spears[k],H[i].R,0.12,0.3); spears[k].rotation.set(0,nAng,0.05); }); }
  ourBanners.forEach(b=>{ b.visible=false; if(tk!=='U') return; const t0=ZNAT-4+b.userData.at*3; if(f<t0) return; b.visible=true; const k=sstep(t0,t0+6,f); b.scale.set(1,k,1); });
  // bursts
  [burstGo,burstWin,burstBr].forEach(b=>b.visible=false);
  const shout=(spr,p,f0,f1,s=0.34)=>{ if(f<f0||f>f1) return; const k=sstep(f0,f0+5,f)*(1-sstep(f1-5,f1,f)); spr.visible=k>0.01; const sc=(s+0.04*Math.sin((f-f0)*0.7))*k; spr.scale.set(sc*1.6,sc*0.66,1); spr.position.set(...p); };
  if(tk==='C'&&dx!==null) shout(burstGo,[dx,2.1,-2.4],RUSH-2,RUSH+34,0.42);
  if(tk==='C'&&H[0]) shout(burstWin,headTop(0,0.62),WIN-2,BEZ+10,0.42);
  if(tk==='U'&&H[6]) shout(burstBr,headTop(6,0.6),TYS-6,SEKR,0.4);
  // confetti at the victory
  conf.forEach((m,k)=>{ m.visible=false; if(tk!=='C'||f<WIN||!H[0]) return; const t=(f-WIN)/30; const a=k*2.399; m.visible=true; m.position.set(H[0].head[0]+Math.cos(a)*(0.3+k%5*0.25)+Math.sin(t*2+k)*0.1,2.6-((t*0.9+k*0.13)%2.4),H[0].head[2]+Math.sin(a)*0.6); m.rotation.set(t*3+k,t*2,k); });
  // crowns: the real one on Miroslav; the ghost over Vitalik at «battlefield» and at the victory
  crown.visible=false; if(H[6]){ crown.visible=true; crown.position.set(...headTop(6,AA[6].P.HR*0.95+0.03)); crown.rotation.set(0,0,-0.05); }
  ghost.visible=false; ghostGlow.visible=false;
  if(H[0]&&((tk==='B'&&f>=POLE)||(tk==='C'&&f>=WIN)||(tk==='F'&&f>=POCH))){ const p=headTop(0,AA[0].P.HR+0.1+0.015*Math.sin(f*0.15)); ghost.visible=true; ghost.position.set(...p); ghost.rotation.y=f*0.04; ghost.scale.setScalar(0.75); ghostGlow.visible=true; ghostGlow.position.set(...p); const gs=0.32+0.04*Math.sin(f*0.3); ghostGlow.scale.set(gs,gs,1); }
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
