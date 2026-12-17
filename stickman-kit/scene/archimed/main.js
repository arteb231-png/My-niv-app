// scene/archimed/main.js — «Архімед і "Еврика!"» (narrated, ElevenLabs voice, 57.5 s).
// Takes (place/time): A street (hook) · B palace (crown, rumour, task) · C bathhouse (thinking, bath, idea) · D street (the run)
// · E palace (the test) · F harbour (the law, ships) · G bathhouse (button: toy boat in the overflowing tub).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, safe, makeEmotionTrack, gesture, fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';
import { ballistic } from '../../engine/fx.js';

const S=createStage({setting:'empty', autoHaze:true, seed:212});
S.buildSetting('empty');
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/archimed/vo_timing.json',{seconds:57.5});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats (frames on the first syllable of the key word) ----------
const EUR1=WD('hook','еврика'), WHAT=PS('what'), SIC=PS('sicily');
const ZOL=WD('crown','золоту'), CHUT=WD('rumor','чутки'), JUV=WD('rumor','ювелір'), SRIB=WD('rumor','срібло'), VKR=WD('rumor','вкрав');
const CALL=PS('call'), PEREV=WD('call','перевір'), RULE=PS('rule'), LAM=WD('rule','ламати');
const THINK=PS('think'), DNYA=WD('think','днями'), YDE=WD('bath','йде');
const LYAG=PS('lie'), VODA=WD('lie','вода'), KRAI=WD('lie','край'), IDEA=PS('idea'), VYT=WD('body','витісняє'), SRIB2=WD('silver','срібло'), BIL=WD('silver','більший');
const JUMP=PS('jump'), VYSK=WD('jump','вискакує'), EUR2=PS('eureka'), ZN=WD('eureka','знайшов');
const KOR=WD('test','корону'), ZLY=WD('test','злиток'), POV=WD('test','повні'), SPILL=PS('spill'), FR=PS('fraud'), SHAH=WD('fraud','шахрай');
const ZAK=WD('law','закон'), VYSH=WD('law','виштовхує'), VAZI=WD('law','вазі'), PLAV=WD('ships','плавають'), TYS=WD('ships','тисячі');
const ODNU=WD('end','одну'), PERE=WD('end','переповнену');
const CUT={B:PS('crown')-4, C:THINK-4, D:WD('run','біжить')-3, E:PS('test')-4, F:PS('law')-4, G:PS('end')-4};
const TAKES=[['A',0,CUT.B],['B',CUT.B,CUT.C],['C',CUT.C,CUT.D],['D',CUT.D,CUT.E],['E',CUT.E,CUT.F],['F',CUT.F,CUT.G],['G',CUT.G,TOTAL]];
const takeAt=f=>{ for(const t of TAKES) if(f>=t[1]&&f<t[2]) return t[0]; return 'G'; };

// ---------- locations (far apart on x) ----------
const ST=0, PL=-60, BA=-120, HB=-180;
const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; S.add(m,{cast:o.cast??true,recv:true}); return m; }
function cyl(rt,rb,h,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||20,1,!!o.open),mat(c)); m.position.set(x,y,z); S.add(m,{cast:o.cast??true,recv:true}); return m; }
function floor(x,z,w,d,c,map){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),toon(c,map?{map}:{})); m.rotation.x=-Math.PI/2; m.position.set(x,0,z); S.add(m,{cast:false}); return m; }
function textTex(w,h,draw){ return ctex(w,h,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; draw(g,W,H); }); }
function plane(w,h,tex,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!!o.transparent,side:THREE.DoubleSide,fog:o.fog??true})); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; scene.add(m); if(o.layer1) m.layers.set(1); return m; }
const column=(x,z,h=3,r=0.18,col='#efe8da')=>{ cyl(r,r*1.1,h,col,x,h/2,z,{seg:16}); box(r*2.8,0.14,r*2.8,col,x,0.07,z); box(r*2.8,0.16,r*2.8,col,x,h+0.08,z); };
const tileTex=(c1,c2,n=8)=>ctex(512,512,(g,w,h)=>{ g.fillStyle=c1; g.fillRect(0,0,w,h); const s=w/n; for(let i=0;i<n;i++) for(let j=0;j<n;j++){ g.fillStyle=(i+j)%2?c1:c2; g.fillRect(i*s+2,j*s+2,s-4,s-4); } g.strokeStyle='rgba(60,40,30,0.35)'; g.lineWidth=3; for(let i=0;i<=n;i++){ g.beginPath(); g.moveTo(i*s,0); g.lineTo(i*s,h); g.stroke(); g.beginPath(); g.moveTo(0,i*s); g.lineTo(w,i*s); g.stroke(); } },[6,6]);
const amphora=(x,z,s=1,col='#c4653b')=>{ const g=new THREE.Group(); const pts=[[0,0],[0.09,0.02],[0.16,0.14],[0.17,0.3],[0.12,0.46],[0.06,0.52],[0.065,0.6],[0.08,0.62]].map(p=>new THREE.Vector2(p[0]*s,p[1]*s));
  const m=new THREE.Mesh(new THREE.LatheGeometry(pts,18),toon(col)); g.add(m); const hd=new THREE.Mesh(new THREE.TorusGeometry(0.06*s,0.012*s,6,12,Math.PI),toon(col)); hd.position.set(0.07*s,0.5*s,0); hd.rotation.z=-Math.PI/2; g.add(hd);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(0.168*s,0.168*s,0.05*s,18,1,true),toon('#2a1a12')); band.position.y=0.3*s; g.add(band); g.position.set(x,0,z); S.add(g); return g; };
const sea=(x,z,w,d,y)=>{ const t=ctex(512,512,(g,W,H)=>{ g.fillStyle='#3f86b8'; g.fillRect(0,0,W,H); for(let i=0;i<220;i++){ g.strokeStyle='rgba(230,245,255,'+(0.25+Math.random()*0.35)+')'; g.lineWidth=2+Math.random()*2; const a=Math.random()*W, b=Math.random()*H; g.beginPath(); g.moveTo(a,b); g.quadraticCurveTo(a+14,b-6,a+28,b); g.stroke(); } },[16,16]);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),toon('#ffffff',{map:t})); m.rotation.x=-Math.PI/2; m.position.set(x,y,z); S.add(m,{cast:false}); return {m,t}; };

// ===== A/D: STREET of Syracuse (x≈0) =====
floor(ST,-4,40,24,'#ffffff',S.tex.pave||null);
S.path([ST-14,0.2],[ST+14,0.2],2.6,'cobble');
const houseCols=['#efe6d2','#f3e9d8','#e9dcc4','#f0e2c6'];
[[-6.2,-4.3,0.25],[-2.6,-4.8,0.1],[1.0,-4.6,-0.08],[4.6,-4.2,-0.2],[8.2,-4.4,-0.3]].forEach(([x,z,ry],i)=>S.house(ST+x,z,{w:3.0,h:2.6+(i%2)*0.5,d:2.6,wall:houseCols[i%4],roof:'#c4653b',ry}));
[-3.4,-2.2,-1.0].forEach(x=>column(ST+x,-2.7,2.6,0.14)); box(3.0,0.22,0.5,'#efe8da',ST-2.2,2.72,-2.7);
const stele=textTex(1024,560,(g,W,H)=>{ g.fillStyle='#e9dfc9'; g.fillRect(0,0,W,H); g.strokeStyle=INK; g.lineWidth=16; g.strokeRect(10,10,W-20,H-20); g.fillStyle='#7a2a1e'; g.font='bold 150px DejaVu Sans'; g.fillText('СИРАКУЗИ',W/2,H*0.38); g.fillStyle=INK; g.font='bold 72px DejaVu Sans'; g.fillText('III ст. до н. е.',W/2,H*0.74); });
box(2.5,1.4,0.18,'#d8ccb2',ST+2.6,1.75,-1.8,{ry:-0.18}); plane(2.3,1.26,stele,ST+2.6+0.016,1.75,-1.8+0.095,{ry:-0.18}); box(0.2,1.1,0.2,'#bdb196',ST+1.6,0.55,-1.65); box(0.2,1.1,0.2,'#bdb196',ST+3.6,0.55,-2.0);
amphora(ST-4.6,0.9,1.3); amphora(ST-4.2,1.2,1.0,'#b5532e'); amphora(ST+4.8,1.1,1.2); S.crate(ST+5.3,1.5,1.0,0.3);
S.lollipop(ST-7.2,-2.6,1.0,'#5f8a3a'); S.lollipop(ST+6.6,-2.4,0.9,'#6a9a40'); S.lollipop(ST-0.6,-6.2,1.2,'#5f8a3a');
S.hills(7,-30); sea(ST,-80,300,80,-1.2);
// the hook amphora (woman's), shards
const amph=amphora(ST+1.6,-0.6,0.62,'#c96a3a'); const shards=[]; for(let i=0;i<7;i++){ const s=box(0.06+0.03*(i%3),0.025,0.05,'#c96a3a',0,0.013,0); s.visible=false; shards.push(s); }

// ===== B/E: PALACE terrace (x≈-60) =====
floor(PL,-2,20,16,'#ffffff',tileTex('#eae2d2','#d9cdb6'));
for(let i=0;i<7;i++) column(PL-4.5+i*1.5,-3.2,3.2,0.2);
box(10.2,0.35,0.7,'#efe8da',PL,3.4,-3.2); box(10.2,0.6,0.12,'#e2d8c2',PL,0.3,-3.6);
sea(PL,-60,300,100,-3); S.hills(5,-40);
// throne
box(0.9,0.5,0.6,'#7a3d92',PL+1.35,0.25,-0.95); box(0.8,1.1,0.12,'#a8792a',PL+1.35,0.8,-1.25); box(0.12,0.75,0.6,'#c79a2e',PL+0.9,0.37,-0.95); box(0.12,0.75,0.6,'#c79a2e',PL+1.8,0.37,-0.95);
// pedestal with cushion (take B)
const pedestal=new THREE.Group(); scene.add(pedestal); { const a=cyl(0.12,0.15,0.74,'#efe8da',PL+0.5,0.37,-0.8); const b=box(0.28,0.08,0.28,'#b8322a',PL+0.5,0.78,-0.8); pedestal.userData.parts=[a,b]; }
// test table + two vessels (take E)
const tableG=[]; const TBX=PL-0.02, TBZ=0.5, TBH=0.64;
tableG.push(box(1.25,0.05,0.55,'#8a5a32',TBX,TBH,TBZ)); for(const [dx,dz] of [[-0.55,-0.22],[0.55,-0.22],[-0.55,0.22],[0.55,0.22]]) tableG.push(box(0.05,TBH,0.05,'#6b4428',TBX+dx,TBH/2,TBZ+dz));
const VES=[[TBX-0.3,TBZ],[TBX+0.3,TBZ]]; const vessel=[];
VES.forEach(([x,z],i)=>{ const tray=cyl(0.23,0.23,0.02,'#9a8a6a',x,TBH+0.035,z,{seg:28}); const v=cyl(0.13,0.11,0.3,'#b87a3a',x,TBH+0.2,z,{seg:24}); const w=cyl(0.122,0.122,0.01,'#5ea8d8',x,TBH+0.352,z,{seg:24});
  const sheet=new THREE.Mesh(new THREE.CylinderGeometry(0.135,0.135,0.3,24,1,true),new THREE.MeshBasicMaterial({color:'#8cc8ee',transparent:true,opacity:0,depthWrite:false})); sheet.position.set(x,TBH+0.2,z); scene.add(sheet); sheet.layers.set(1);
  const pud=new THREE.Mesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({color:'#7fbde6',transparent:true,opacity:0.85,depthWrite:false})); pud.rotation.x=-Math.PI/2; pud.position.set(x,TBH+0.048,z); pud.scale.set(0.01,0.01,1); scene.add(pud); pud.layers.set(1);
  const lab=plane(0.26,0.09,textTex(256,88,(g,W,H)=>{ g.fillStyle='#f6ead0'; g.fillRect(0,0,W,H); g.strokeStyle=INK; g.lineWidth=6; g.strokeRect(3,3,W-6,H-6); g.fillStyle=INK; g.font='bold 46px DejaVu Sans'; g.fillText(i?'ЗЛИТОК':'КОРОНА',W/2,H/2+2); }),x,TBH+0.1,z+0.24);
  vessel.push({tray,v,w,sheet,pud,lab,x,z}); tableG.push(tray,v,w,lab); });

// ===== C/G: BATHHOUSE (x≈-120) =====
const BH=3.4; floor(BA,-0.5,8,7,'#ffffff',tileTex('#d8c7a8','#c9b694',7));
const wall=(w,h,x,y,z,ry,c)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),toon(c,{side:THREE.DoubleSide})); m.position.set(x,y,z); m.rotation.y=ry||0; S.add(m,{cast:false}); return m; };
wall(8,BH,BA,BH/2,-3.0,0,'#e3cfae'); wall(7,BH,BA-4,BH/2,0.5,Math.PI/2,'#dcc6a2'); wall(7,BH,BA+4,BH/2,0.5,-Math.PI/2,'#dcc6a2');
{ const c=new THREE.Mesh(new THREE.PlaneGeometry(8,7),toon('#cdb894',{side:THREE.DoubleSide})); c.rotation.x=Math.PI/2; c.position.set(BA,BH,0.5); S.add(c,{cast:false}); }
box(8,0.3,0.12,'#b98a5a',BA,0.15,-2.95,{cast:false}); // skirting
for(const x of [-3.2,3.2]) column(BA+x,-2.6,BH,0.17,'#efe3c9');
const winT=ctex(256,256,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#bfe0ff'); gr.addColorStop(1,'#fff3d6'); g.fillStyle=gr; g.fillRect(0,0,W,H); g.strokeStyle='#6b4428'; g.lineWidth=14; g.strokeRect(0,0,W,H); g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.stroke(); });
plane(1.1,1.0,winT,BA-0.4,2.35,-2.98,{fog:false});
const bathLight=new THREE.PointLight('#ffd9a0',0,9,1.4); bathLight.position.set(BA+0.2,2.7,-0.6); scene.add(bathLight);
// the tub
const TUBX=BA+0.55, TUBZ=-0.45, TR=0.78, TH=0.5;
cyl(TR+0.08,TR+0.12,TH,'#d9d2c2',TUBX,TH/2,TUBZ,{seg:36,open:true});
{ const rim=new THREE.Mesh(new THREE.TorusGeometry(TR+0.08,0.06,8,40),toon('#e9e2d2')); rim.rotation.x=Math.PI/2; rim.position.set(TUBX,TH,TUBZ); S.add(rim); }
cyl(TR+0.05,TR+0.05,0.05,'#bfb4a0',TUBX,0.03,TUBZ,{seg:36});
const water=cyl(TR+0.02,TR+0.02,0.02,'#6fb6de',TUBX,0.4,TUBZ,{seg:36,cast:false});
const overflow=new THREE.Mesh(new THREE.CylinderGeometry(TR+0.15,TR+0.2,TH,36,1,true,-1.5,3.0),new THREE.MeshBasicMaterial({color:'#7cc0ea',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
overflow.position.set(TUBX,TH/2,TUBZ); overflow.layers.set(1); scene.add(overflow);
const puddle=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshBasicMaterial({color:'#86c3ea',transparent:true,opacity:0.8,depthWrite:false})); puddle.rotation.x=-Math.PI/2; puddle.position.set(TUBX,0.006,TUBZ+0.2); puddle.scale.set(0.01,0.01,1); puddle.layers.set(1); scene.add(puddle);
const drops=[]; for(let i=0;i<26;i++){ const d=new THREE.Mesh(new THREE.SphereGeometry(0.03,6,5),new THREE.MeshBasicMaterial({color:'#a8d8f6'})); d.visible=false; scene.add(d); drops.push(d); }
// steam puffs
const steamT=ctex(128,128,g=>{ const gr=g.createRadialGradient(64,64,4,64,64,62); gr.addColorStop(0,'rgba(255,255,255,0.55)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const steam=[]; for(let i=0;i<8;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:steamT,transparent:true,depthWrite:false,opacity:0.5})); s.layers.set(1); scene.add(s); steam.push(s); }
// bench + crown resting place, wax tablet with day tallies
box(1.3,0.08,0.45,'#9a6a3e',BA-1.95,0.45,-1.3); box(0.08,0.45,0.4,'#7a5232',BA-2.5,0.22,-1.3); box(0.08,0.45,0.4,'#7a5232',BA-1.4,0.22,-1.3);
let tallyN=-1; const tallyCv=document.createElement('canvas'); tallyCv.width=512; tallyCv.height=340; const tallyT=new THREE.CanvasTexture(tallyCv); tallyT.colorSpace=THREE.SRGBColorSpace;
function drawTally(n){ if(n===tallyN) return; tallyN=n; const g=tallyCv.getContext('2d'); g.fillStyle='#6b4428'; g.fillRect(0,0,512,340); g.fillStyle='#d9b24a'; g.fillRect(22,22,468,296);
  g.fillStyle=INK; g.font='bold 54px DejaVu Sans'; g.textAlign='center'; g.fillText('ДНІ',256,80); g.strokeStyle=INK; g.lineCap='round'; g.lineWidth=11;
  for(let i=0;i<n;i++){ const grp=Math.floor(i/5), k=i%5, x0=70+grp*200; if(k<4){ g.beginPath(); g.moveTo(x0+k*34,130); g.lineTo(x0+k*34+4,270); g.stroke(); } else { g.beginPath(); g.moveTo(x0-16,250); g.lineTo(x0+122,150); g.stroke(); } }
  tallyT.needsUpdate=true; }
drawTally(0);
const TABX=BA-1.55, TABZ=-0.05; box(0.04,0.75,0.04,'#6b4428',TABX-0.22,0.37,TABZ-0.08); box(0.04,0.75,0.04,'#6b4428',TABX+0.22,0.37,TABZ-0.08);
const tablet=plane(0.62,0.42,tallyT,TABX,0.86,TABZ,{ry:0.3}); tablet.rotation.x=-0.12;
// slate board with the idea diagram (back wall, right)
const BRX=BA+2.25, BRY=1.6, BRZ=-2.93; box(1.86,1.24,0.06,'#6b4428',BRX,BRY,BRZ-0.02);
const boardCv=document.createElement('canvas'); boardCv.width=1024; boardCv.height=640; const boardT=new THREE.CanvasTexture(boardCv); boardT.colorSpace=THREE.SRGBColorSpace;
plane(1.74,1.1,boardT,BRX,BRY,BRZ+0.02,{fog:false});
let boardKey='';
function drawBoard(k1,k2){ const key=(k1*20|0)+'_'+(k2*20|0); if(key===boardKey) return; boardKey=key; const g=boardCv.getContext('2d'); const W=1024,H=640;
  g.fillStyle='#2f3b34'; g.fillRect(0,0,W,H); for(let i=0;i<300;i++){ g.fillStyle='rgba(255,255,255,0.03)'; g.fillRect((i*97)%W,(i*53)%H,3,3); }
  g.strokeStyle='#f2efe6'; g.fillStyle='#f2efe6'; g.lineWidth=7; g.lineCap='round'; g.lineJoin='round'; g.textAlign='center'; g.textBaseline='middle';
  const part=(t,a,b)=>clamp((t-a)/(b-a),0,1);
  if(k2<=0){ // tub: water level rises when a body goes in
    const a=part(k1,0,0.3), b=part(k1,0.3,0.6), c=part(k1,0.6,1);
    if(a>0){ g.beginPath(); g.moveTo(330,230); g.lineTo(330,230+260*a); if(a>0.5){ g.lineTo(330+360*(a-0.5)*2,490); } g.stroke(); if(a>=1){ g.beginPath(); g.moveTo(690,490); g.lineTo(690,230); g.stroke(); } }
    if(b>0){ g.strokeStyle='#8fd0ff'; g.lineWidth=6; g.beginPath(); g.moveTo(335,400); g.lineTo(335+350*b,400); g.stroke(); g.setLineDash([16,14]); g.beginPath(); g.moveTo(335,330); g.lineTo(335+350*b,330); g.stroke(); g.setLineDash([]); }
    if(c>0){ g.fillStyle='#ffd84a'; g.strokeStyle='#ffd84a'; g.lineWidth=9; g.beginPath(); g.moveTo(780,410); g.lineTo(780,410-110*c); g.stroke(); if(c>0.5){ g.beginPath(); g.moveTo(752,330); g.lineTo(780,296); g.lineTo(808,330); g.stroke(); }
      g.font='bold 62px DejaVu Sans'; g.globalAlpha=part(c,0.3,1); g.fillText('ВОДА ↑',512,90); g.font='bold 50px DejaVu Sans'; g.fillText('= ОБʼЄМ ТІЛА',512,580); g.globalAlpha=1; }
    if(b>0.4){ g.strokeStyle='#f2efe6'; g.lineWidth=7; g.beginPath(); g.arc(470,345,26,0,7); g.stroke(); g.beginPath(); g.moveTo(470,371); g.lineTo(470,400); g.stroke(); }
  } else { // equal weight, different volume: gold cube small, silver cube big on a balance
    const a=part(k2,0,0.3), b=part(k2,0.3,0.65), c=part(k2,0.65,1);
    g.lineWidth=7; g.beginPath(); g.moveTo(512,520); g.lineTo(512,520-200*a); g.stroke(); if(a>0.6){ g.beginPath(); g.moveTo(512-300*(a-0.6)/0.4,320); g.lineTo(512+300*(a-0.6)/0.4,320); g.stroke(); }
    g.beginPath(); g.moveTo(430,560); g.lineTo(594,560); g.stroke();
    if(b>0){ g.globalAlpha=b; g.fillStyle='#e8b730'; g.fillRect(250,250,70,70); g.strokeRect(250,250,70,70); g.fillStyle='#d9dde3'; g.fillRect(660,200,130,120); g.strokeRect(660,200,130,120);
      g.fillStyle='#f2efe6'; g.font='bold 44px DejaVu Sans'; g.fillText('ЗОЛОТО',285,390); g.fillText('СРІБЛО',725,390); g.globalAlpha=1; }
    if(c>0){ g.globalAlpha=c; g.fillStyle='#ffd84a'; g.font='bold 58px DejaVu Sans'; g.fillText('ВАГА  =',512,80); g.fillStyle='#ff9a7a'; g.fillText('ОБʼЄМ  ≠',512,160); g.globalAlpha=1; }
  } boardT.needsUpdate=true; }
drawBoard(0,0);
amphora(BA-3.3,1.0,1.2,'#b5532e'); S.pot(BA+3.4,-2.2,1.1,'#c4653b');
// toy boat (take G)
const toy=new THREE.Group(); { const h=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.07,0.11),toon('#b8322a')); h.position.y=0.035; toy.add(h); const m=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.22,6),toon('#6b4428')); m.position.y=0.15; toy.add(m);
  const s=new THREE.Mesh(new THREE.PlaneGeometry(0.12,0.13),toon('#f6efe2',{side:THREE.DoubleSide})); s.position.set(0.03,0.17,0); toy.add(s); } scene.add(toy); toy.visible=false;

// ===== F: HARBOUR (x≈-180) =====
const seaH=sea(HB,-40,300,120,-0.35);
box(14,0.5,4.6,'#b9ad9c',HB,-0.25,-0.6,{cast:false}); floor(HB,-0.6,14,4.6,'#ffffff',S.tex.pave||null).position.y=0.002;
for(const x of [-5,-2.5,0,2.5,5]) cyl(0.09,0.11,0.34,'#4a3a2e',HB+x,0.17,1.45,{seg:10});
S.crate(HB-4.2,-1.9,1.1,0.4); S.crate(HB-3.6,-2.2,0.8,0.1); amphora(HB+4.4,-1.6,1.2);
const ship=new THREE.Group(); scene.add(ship); { const hull=new THREE.Mesh(new THREE.BoxGeometry(7.5,1.4,2.1),toon('#7a4a2a')); hull.position.y=0.3; ship.add(hull);
  const bow=new THREE.Mesh(new THREE.ConeGeometry(1.05,1.8,4),toon('#7a4a2a')); bow.rotation.z=-Math.PI/2; bow.rotation.x=Math.PI/4; bow.position.set(4.6,0.3,0); ship.add(bow);
  const stripe=new THREE.Mesh(new THREE.BoxGeometry(7.52,0.18,2.12),toon('#d8c08a')); stripe.position.y=0.85; ship.add(stripe);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.11,5.2,10),toon('#5a3a22')); mast.position.set(0,3.4,0); ship.add(mast);
  const sailT=ctex(256,256,(g,W,H)=>{ g.fillStyle='#f3e8cf'; g.fillRect(0,0,W,H); g.fillStyle='#b8322a'; for(let i=0;i<4;i++) g.fillRect(0,i*70+20,W,22); });
  const sail=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.0),toon('#ffffff',{map:sailT,side:THREE.DoubleSide})); sail.position.set(0,3.8,0.12); ship.add(sail);
  for(let i=0;i<7;i++){ const oar=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1.6,5),toon('#5a3a22')); oar.position.set(-2.6+i*0.85,-0.1,1.3); oar.rotation.x=0.9; ship.add(oar); }
  ship.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; S.L0.push(o); } }); }
ship.position.set(HB+3.2,0,-7.5);
const SHIP=[HB+3.2,1.6,-7.5];
const lawT=textTex(1024,760,(g,W,H)=>{ g.fillStyle='#e9dfc9'; g.fillRect(0,0,W,H); g.strokeStyle=INK; g.lineWidth=16; g.strokeRect(10,10,W-20,H-20);
  g.fillStyle='#7a2a1e'; g.font='bold 92px DejaVu Sans'; g.fillText('ЗАКОН',W/2,110); g.fillText('АРХІМЕДА',W/2,215);
  g.fillStyle=INK; g.font='bold 60px DejaVu Sans'; g.fillText('сила ↑ =',W/2,360); g.fillText('вага витісненої',W/2,450); g.fillText('води',W/2,540);
  g.strokeStyle='#2f62c4'; g.lineWidth=14; g.beginPath(); g.moveTo(170,700); g.lineTo(170,590); g.stroke(); g.beginPath(); g.moveTo(130,630); g.lineTo(170,585); g.lineTo(210,630); g.stroke(); g.beginPath(); g.moveTo(854,700); g.lineTo(854,590); g.stroke(); g.beginPath(); g.moveTo(814,630); g.lineTo(854,585); g.lineTo(894,630); g.stroke(); });
const LWX=HB-1.75, LWZ=-1.25; box(1.5,1.12,0.16,'#d8ccb2',LWX,1.5,LWZ,{ry:0.3}); plane(1.4,1.04,lawT,LWX+0.085*Math.sin(0.3),1.5,LWZ+0.085*Math.cos(0.3),{ry:0.3}); box(0.9,0.95,0.5,'#bdb196',LWX,0.47,LWZ);
// cargo counter sign
const cntCv=document.createElement('canvas'); cntCv.width=512; cntCv.height=300; const cntT=new THREE.CanvasTexture(cntCv); cntT.colorSpace=THREE.SRGBColorSpace; let cntV=-1;
function drawCount(v){ if(v===cntV) return; cntV=v; const g=cntCv.getContext('2d'); g.fillStyle='#8a5a32'; g.fillRect(0,0,512,300); g.fillStyle='#f3e8cf'; g.fillRect(16,16,480,268); g.fillStyle=INK; g.textAlign='center'; g.textBaseline='middle';
  g.font='bold 52px DejaVu Sans'; g.fillText('ВАНТАЖ',256,80); g.fillStyle='#b8322a'; g.font='bold 104px DejaVu Sans'; g.fillText(v.toLocaleString('uk-UA').replace(/\u00a0/g,' ')+' т',256,190); cntT.needsUpdate=true; }
drawCount(0);
const CNX=HB+1.75, CNZ=-1.55; box(0.08,1.3,0.08,'#6b4428',CNX,0.65,CNZ); plane(0.9,0.53,cntT,CNX,1.45,CNZ+0.05,{ry:-0.2});
const arrowT=ctex(128,256,(g,W,H)=>{ g.strokeStyle='#ffd84a'; g.fillStyle='#ffd84a'; g.lineWidth=18; g.lineCap='round'; g.beginPath(); g.moveTo(64,240); g.lineTo(64,70); g.stroke(); g.beginPath(); g.moveTo(14,100); g.lineTo(64,16); g.lineTo(114,100); g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=5; g.stroke(); });
const arrows=[]; for(let i=0;i<4;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:arrowT,transparent:true,depthWrite:false})); s.scale.set(0.7,1.4,1); s.layers.set(1); scene.add(s); arrows.push(s); }

// ---------- props held: crown, gold bar, speech bursts ----------
const crown=new THREE.Group(); { const gold=toon('#e8b730',{emissive:'#4a3000'}); const r=new THREE.Mesh(new THREE.TorusGeometry(0.11,0.02,8,24),gold); r.rotation.x=Math.PI/2; crown.add(r);
  for(let i=0;i<14;i++){ const a=i/14*Math.PI*2; const l=new THREE.Mesh(new THREE.SphereGeometry(0.03,6,5),gold); l.scale.set(0.6,1.5,0.6); l.position.set(Math.cos(a)*0.11,0.035,Math.sin(a)*0.11); l.rotation.z=Math.cos(a)*0.5; l.rotation.x=-Math.sin(a)*0.5; crown.add(l); } }
crown.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(crown);
const bar=box(0.17,0.06,0.08,toon('#e8b730',{emissive:'#4a3000'}),0,0,0); bar.visible=false;
const burstT=txt=>textTex(1024,420,(g,W,H)=>{ g.fillStyle='#fff6d6'; g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, r=i%2?0.42:0.5; g.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*H*r*0.95); } g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=14; g.stroke();
  g.fillStyle='#d23a2e'; g.font='bold 150px DejaVu Sans'; g.lineWidth=10; g.strokeText(txt,W/2,H/2+6); g.fillText(txt,W/2,H/2+6); });
const burst=new THREE.Sprite(new THREE.SpriteMaterial({map:burstT('ЕВРИКА!'),transparent:true,depthWrite:false,fog:false})); burst.layers.set(1); burst.visible=false; scene.add(burst);
const burst2=new THREE.Sprite(new THREE.SpriteMaterial({map:burstT('ШАХРАЙ!'),transparent:true,depthWrite:false,fog:false})); burst2.layers.set(1); burst2.visible=false; scene.add(burst2);

// ---------- actors ----------
const actors=await S.loadActors(['specs/archimed.json','specs/archimed_towel.json','specs/king.json','specs/jeweller.json','specs/greek_woman.json','specs/greek_man.json']);
const AA=actors.map(a=>({P:a.man.prop,M:a.man.spec.motion}));
const armL=i=>AA[i].P.LUA+AA[i].P.LLA;
function mixPose(a,b,t){ const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; if(Array.isArray(vb)) o[k]=vb.map((v,j)=>typeof v==='number'?lerp(va[j]??v,v,t):v); else if(typeof vb==='number') o[k]=lerp(va,vb,t); else o[k]=t<0.5?va:vb; } return o; }
function shiftY(p,dy){ if(!dy) return p; const q={...p}; for(const k of ['hip','footL','footR','handL','handR']) if(q[k]){ q[k]=q[k].slice(); q[k][1]+=dy; } return q; }
// segment track: [{f0,f1,F,z,pose,bl,dy}] ; a piece-wise list inside one segment: seqp([[f,fn],...])
const seqp=(list,bl=7)=>f=>{ let i=0; while(i+1<list.length&&f>=list[i+1][0]) i++; const cur=list[i][1](f); if(i>0&&f<list[i][0]+bl){ return mixPose(list[i-1][1](f),cur,sstep(list[i][0],list[i][0]+bl,f)); } return cur; };
function track(segs){ return f=>{ for(let i=0;i<segs.length;i++){ const s=segs[i]; if(f>=s.f0&&f<s.f1){ let p=s.pose(f); const pv=segs[i-1];
      if(s.bl&&pv&&pv.f1===s.f0&&pv.F===s.F&&f<s.f0+s.bl) p=mixPose(pv.pose(f),p,sstep(s.f0,s.f0+s.bl,f)); const dy=s.dy?s.dy(f):0; return {F:s.F,z:s.z,p:shiftY(p,dy),dy,seg:s}; } } return null; }; }
const G=(i,name,F,x,f0,f1,o)=>gesture(name,AA[i].P,AA[i].M,F,x,f0,f1,o);
const M_=(i,F,x,o={})=>()=>mk(AA[i].P,F,{x,...o});
const W_=(i,F,f0,f1,x0,x1,T=20,o={})=>walker(AA[i].P,AA[i].M,f0,f1,F*x0,F*x1,T,o);
const SINK=-0.2;

// 0 · Archimedes (chiton)
const A0=armL(0);
const trA=track([
  {f0:CALL-14,f1:CUT.C,F:1,z:0.05,pose:seqp([[CALL-14,W_(0,1,CALL-14,CALL+26,PL-2.1,PL-0.08,20,{lean:0.1})],[CALL+26,M_(0,1,PL-0.08,{tilt:-0.08})],[PEREV,G(0,'scared',1,PL-0.08,PEREV,PEREV+20)],
    [RULE+6,M_(0,1,PL-0.08,{lean:0.15,hl:[0.34,-A0*0.42],hr:[0.2,-A0*0.6]})],[LAM+6,M_(0,1,PL-0.08,{lean:-0.04,tilt:0.12,hl:[0.22,-A0*0.05],hr:[0.12,-A0*0.5]})]])},
  {f0:CUT.C,f1:YDE+5,F:-1,z:-0.5,pose:seqp([[CUT.C,G(0,'think',-1,BA-1.05,CUT.C,CUT.C+24)],[DNYA+8,M_(0,-1,BA-1.05,{lean:0.25,tilt:0.25,hl:[0.12,-A0*0.25],hr:[0.05,-A0*0.15]})]])},
  {f0:CUT.E,f1:CUT.F,F:1,z:-0.05,pose:seqp([[CUT.E,M_(0,1,PL-0.62,{lean:0.12,hl:[0.3,-A0*0.4],hr:[0.33,-A0*0.36]})],[KOR,M_(0,1,PL-0.62,{lean:0.2,hl:[0.36,-A0*0.55],hr:[0.4,-A0*0.5]})],
    [ZLY+18,M_(0,1,PL-0.62,{lean:0.02,hl:[0.1,-A0*0.8],hr:[0.0,-A0*0.9]})],[SPILL,G(0,'point',1,PL-0.62,SPILL,SPILL+16)],[FR+4,G(0,'shrug',1,PL-0.62,FR+4,FR+30)]])},
  {f0:CUT.F,f1:CUT.G,F:1,z:0.05,pose:seqp([[CUT.F,M_(0,1,HB-0.55,{tilt:-0.06})],[ZAK-6,G(0,'point',1,HB-0.55,ZAK-6,ZAK+12)],[VYSH+20,M_(0,1,HB-0.55,{hl:[0.22,A0*0.2],hr:[0.05,-A0*0.8],tilt:-0.1})],
    [VAZI-4,G(0,'think',1,HB-0.55,VAZI-4,VAZI+20)],[PLAV,G(0,'cheer',1,HB-0.55,PLAV,PLAV+20)]])},
]);
// 1 · Archimedes in a towel
const A1=armL(1);
const tubPose=(o={})=>M_(1,1,TUBX,{fl:[0.12,0,0],fr:[-0.06,0,0],...o});
const trT=track([
  {f0:0,f1:68,F:1,z:0.1,pose:G(1,'run',1,ST-2.3,0,68,{to:ST+0.25})},
  {f0:68,f1:WHAT+2,F:1,z:0.1,bl:6,pose:G(1,'cheer',1,ST+0.25,68,92)},
  {f0:WHAT+2,f1:CUT.B,F:1,z:0.1,bl:6,pose:G(1,'run',1,ST+0.25,WHAT+2,WHAT+80,{to:ST+4.6})},
  {f0:YDE+4,f1:JUMP,F:1,z:TUBZ,dy:f=>0.05+SINK*sstep(LYAG,LYAG+22,f),pose:seqp([[YDE+4,tubPose({hl:[0.2,-A1*0.5],hr:[0.12,-A1*0.6]})],[LYAG,tubPose({lean:-0.12,hl:[0.42,-A1*0.05],hr:[-0.3,-A1*0.05]})],
    [IDEA,G(1,'cheer',1,TUBX,IDEA,IDEA+16)],[VYT-6,G(1,'point',1,TUBX,VYT-6,VYT+12)],[SRIB2+40,tubPose({lean:-0.05,tilt:0.1,hl:[0.15,A1*0.05],hr:[-0.05,-A1*0.3]})],[BIL-4,tubPose({lean:-0.1,tilt:-0.15,hl:[0.28,A1*0.55],hr:[-0.12,A1*0.6]})]])},
  {f0:JUMP,f1:CUT.D,F:1,z:TUBZ,dy:f=>{ const u=sstep(VYSK-6,VYSK+12,f), d=sstep(VYSK+12,VYSK+24,f); return lerp(0.05+SINK,0.42,u)*(1-d); },pose:seqp([[JUMP,tubPose({lean:0.1,hl:[0.4,-A1*0.1],hr:[-0.25,-A1*0.1]})],[VYSK-6,G(1,'jump',1,TUBX,VYSK-6,VYSK+22,{to:TUBX+1.35})],[VYSK+22,G(1,'run',1,TUBX+1.35,VYSK+22,CUT.D,{to:TUBX+2.6})]])},
  {f0:CUT.D,f1:EUR2-10,F:-1,z:0.1,pose:G(1,'run',-1,ST+2.5,CUT.D,EUR2-10,{to:ST+0.3})},
  {f0:EUR2-10,f1:ZN+12,F:-1,z:0.1,bl:6,pose:G(1,'cheer',-1,ST+0.3,EUR2-10,EUR2+12)},
  {f0:ZN+12,f1:CUT.E,F:-1,z:0.1,bl:6,pose:G(1,'run',-1,ST+0.3,ZN+12,CUT.E+30,{to:ST-3.0})},
  {f0:CUT.G,f1:TOTAL,F:1,z:TUBZ,dy:()=>0.05+SINK,pose:seqp([[CUT.G,tubPose({lean:-0.15,tilt:0.1,hl:[-0.08,A1*0.7],hr:[-0.2,A1*0.62]})],[ODNU-4,G(1,'point',1,TUBX,ODNU-4,ODNU+12)],[PERE+8,tubPose({lean:-0.1,tilt:-0.12,hl:[0.3,A1*0.5],hr:[-0.15,A1*0.55]})]])},
]);
// 2 · King Hieron
const A2=armL(2); const wag=(x)=>f=>mk(AA[2].P,-1,{x,lean:0.08,tilt:0.08,hl:[0.22+0.07*Math.sin(f*0.7),A2*0.55],hr:[0.05,-A2*0.85]});
const trK=track([
  {f0:CUT.B,f1:CUT.C,F:-1,z:-0.35,pose:seqp([[CUT.B,M_(2,-1,PL+0.95,{lean:-0.05,hl:[0.25,-A2*0.3],hr:[-0.1,-A2*0.3]})],[ZOL-4,G(2,'point',-1,PL+0.95,ZOL-4,ZOL+12)],[CHUT,G(2,'think',-1,PL+0.95,CHUT,CHUT+22)],
    [CALL,G(2,'wave',-1,PL+0.95,CALL,CALL+30)],[PEREV-2,G(2,'point',-1,PL+0.95,PEREV-2,PEREV+10)],[RULE,wag(PL+0.95)],[LAM+14,M_(2,-1,PL+0.95,{lean:-0.06,tilt:-0.05})]])},
  {f0:CUT.E,f1:CUT.F,F:-1,z:-0.3,pose:seqp([[CUT.E,G(2,'think',-1,PL+0.92,CUT.E,CUT.E+24)],[SPILL,G(2,'scared',-1,PL+0.92,SPILL,SPILL+14)],[SHAH-6,G(2,'angry_stomp',-1,PL+0.92,SHAH-6,SHAH+26)]])},
]);
// 3 · Jeweller
const A3=armL(3);
const trJ=track([
  {f0:CUT.B,f1:CALL,F:1,z:-0.1,pose:seqp([[CUT.B,M_(3,1,PL+0.02,{lean:0.2,tilt:-0.1,hl:[0.3,-A3*0.38],hr:[0.27,-A3*0.42]})],[ZOL+16,M_(3,1,PL+0.02,{lean:0.3,hl:[0.36,-A3*0.5],hr:[0.3,-A3*0.55]})],[ZOL+34,M_(3,1,PL+0.02,{lean:0.25,tilt:-0.15,hl:[0.1,-A3*0.8],hr:[0.05,-A3*0.85]})]])},
  {f0:CALL,f1:CUT.C,F:-1,z:-0.1,pose:seqp([[CALL,M_(3,-1,PL+0.02,{lean:0.12,hl:[0.02,-A3*0.7],hr:[0.2,-A3*0.35]})],[CALL+2,M_(3,-1,PL+0.02,{lean:0.12,hl:[0.02,-A3*0.7],hr:[0.2,-A3*0.35]})]])},
  {f0:CUT.E,f1:CUT.F,F:-1,z:-0.72,pose:seqp([[CUT.E,M_(3,-1,PL+0.35,{lean:0.08,hl:[0.08,-A3*0.8],hr:[0.12,-A3*0.7]})],[SPILL+6,G(3,'scared',-1,PL+0.35,SPILL+6,SPILL+20)],[SHAH+8,G(3,'run',-1,PL+0.35,SHAH+8,CUT.F,{to:PL-1.6})]])},
]);
// jeweller turns his back while the king thinks, slips a gold bar into his bag, then shuffles aside when Archimedes arrives
{ const seg=trJ; }
const trJ2=track([{f0:CHUT-6,f1:CALL,F:-1,z:-0.1,pose:seqp([[CHUT-6,M_(3,-1,PL+0.02,{lean:0.1,tilt:0.1,hl:[0.1,-A3*0.8],hr:[0.25,-A3*0.4]})],[VKR+4,M_(3,-1,PL+0.02,{lean:0.05,tilt:-0.1,hl:[0.1,-A3*0.8],hr:[-0.12,-A3*0.75]})]])},
  {f0:CALL,f1:CUT.C,F:-1,z:-0.1,bl:6,pose:seqp([[CALL,W_(3,-1,CALL,CALL+28,PL+0.02,PL-0.72,18,{lean:0.15})],[CALL+28,M_(3,-1,PL-0.72,{lean:0.1,hl:[0.1,-A3*0.8],hr:[0.12,-A3*0.7]})]])}]);
const jeweller=f=> (f>=CHUT-6&&f<CUT.C) ? trJ2(f) : trJ(f);
// 4 · woman (street)
const A4=armL(4);
const trW=track([
  {f0:0,f1:CUT.B,F:-1,z:-0.75,pose:seqp([[0,M_(4,-1,ST+1.35,{hl:[0.1,-A4*0.55],hr:[0.05,-A4*0.85]})],[54,G(4,'scared',-1,ST+1.35,54,70)],[WHAT,G(4,'facepalm',-1,ST+1.35,WHAT,WHAT+20)]])},
  {f0:CUT.D,f1:CUT.E,F:1,z:-0.8,pose:seqp([[CUT.D,M_(4,1,ST-0.9)],[CUT.D+20,G(4,'facepalm',1,ST-0.9,CUT.D+20,CUT.D+36)],[ZN,G(4,'scared',1,ST-0.9,ZN,ZN+14)]])},
]);
// 5 · man (street, harbour)
const A5=armL(5);
const trM=track([
  {f0:0,f1:CUT.B,F:1,z:-0.95,pose:seqp([[0,G(5,'wave',1,ST-1.05,0,30)],[34,G(5,'scared',1,ST-1.05,34,48)],[WHAT,G(5,'shrug',1,ST-1.05,WHAT,WHAT+22)]])},
  {f0:CUT.D,f1:CUT.E,F:-1,z:-1.05,pose:G(5,'laugh',-1,ST+1.1,CUT.D,CUT.E)},
  {f0:CUT.F,f1:CUT.G,F:-1,z:-0.2,pose:seqp([[CUT.F,M_(5,-1,HB+0.42,{tilt:0.05})],[VYSH,G(5,'think',-1,HB+0.42,VYSH,VYSH+20)],[PLAV+6,G(5,'cheer',-1,HB+0.42,PLAV+6,PLAV+26)]])},
]);
const TRACK=[trA,trT,trK,jeweller,trW,trM];
const EMO=[
  makeEmotionTrack([[0,'neutral'],[CALL+20,'happy'],[PEREV,'surprise'],[RULE+10,'neutral'],[LAM+6,'happy'],[CUT.C,'neutral'],[CUT.E,'smug'],[SPILL,'joy'],[FR,'smug'],[CUT.F,'happy'],[VAZI,'neutral'],[PLAV,'joy']],[CALL+40,RULE+30,CUT.C+30,CUT.E+30,ZLY+40,CUT.F+20,VYSH+30]),
  makeEmotionTrack([[0,'joy'],[EUR1-4,'laugh'],[WHAT+2,'joy'],[YDE,'happy'],[VODA,'surprise'],[IDEA,'joy'],[VYT,'happy'],[SRIB2,'neutral'],[BIL,'smug'],[JUMP,'joy'],[CUT.D,'joy'],[EUR2-4,'laugh'],[ZN+12,'joy'],[CUT.G,'smug'],[PERE+8,'laugh']],[YDE+20,SRIB2+20,CUT.G+20,ODNU+20]),
  makeEmotionTrack([[0,'happy'],[CHUT,'neutral'],[VKR,'anger'],[CALL,'neutral'],[PEREV,'anger'],[RULE,'smug'],[CUT.E,'neutral'],[SPILL,'surprise'],[SHAH-6,'rage']],[CUT.B+30,CHUT+30,CALL+30,CUT.E+30]),
  makeEmotionTrack([[0,'happy'],[CHUT,'smug'],[CALL,'fear'],[CUT.E,'fear'],[SPILL+4,'shock'],[FR,'fear']],[CUT.B+20,CHUT+40,CALL+40,CUT.E+40]),
  makeEmotionTrack([[0,'neutral'],[50,'shock'],[WHAT,'anger'],[CUT.D,'shock'],[ZN,'fear']],[30,CUT.D+15]),
  makeEmotionTrack([[0,'happy'],[34,'shock'],[WHAT,'surprise'],[CUT.D,'laugh'],[CUT.F,'neutral'],[VYSH,'surprise'],[PLAV+6,'joy']],[20,WHAT+30,CUT.F+30,VYSH+40]),
];
// lip-sync: only where a character really speaks (Archimedes shouts, the king's order); envelope from the voice
const env=T.lipsync&&T.lipsync.env||[];
const talkIn=(ranges)=>f=>{ for(const [a,b] of ranges) if(f>=a&&f<=b) return env[f]??0; return null; };
actors[1].man.setLife({talk:talkIn([[EUR1-2,EUR1+32],[EUR2-2,Math.round(PH('eureka').end*FPS)+2]])});
actors[2].man.setLife({talk:talkIn([[PEREV-2,Math.round(PH('rule').end*FPS)+2]])});
actors[1].man.setFaceFx(faceFx(fx('blush',0,CUT.B),fx('exclamation',IDEA,IDEA+36),fx('sparks',IDEA+4,IDEA+40),fx('blush',CUT.D,CUT.E)));
actors[0].man.setFaceFx(faceFx(fx('question',CUT.C+4,DNYA+20),fx('sweat',DNYA,YDE+5),fx('sweat',PEREV,PEREV+40)));
actors[2].man.setFaceFx(faceFx(fx('question',CHUT+6,CHUT+50),fx('red_face',SHAH-4,CUT.F),fx('steam',SHAH,CUT.F)));
actors[3].man.setFaceFx(faceFx(fx('sweat',CALL,CUT.C),fx('sweat',CUT.E,CUT.F),fx('exclamation',SPILL+6,SPILL+36)));
actors[4].man.setFaceFx(faceFx(fx('red_face',60,140),fx('blush',CUT.D,CUT.E)));

// ---------- camera (autoCamera, book §13–14) ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sATrun=sub(1,ST-1.0,0.1), sCM=sub(5,ST-1.05,-0.95), sCW=sub(4,ST+1.35,-0.75), sATe=sub(1,ST+0.25,0.1);
const sK=sub(2,PL+0.95,-0.35), sJ=sub(3,PL+0.02,-0.1), sJ2=sub(3,PL-0.72,-0.1), sA=sub(0,PL-0.08,0.05);
const sAb=sub(0,BA-1.05,-0.5), sTub=sub(1,TUBX,TUBZ,{y:0.05+SINK}), sTubUp=sub(1,TUBX+0.6,TUBZ);
const sATd=sub(1,ST+1.6,0.1), sATd2=sub(1,ST+0.3,0.1), sCWd=sub(4,ST-0.9,-0.8), sCMd=sub(5,ST+1.1,-1.05);
const sAe=sub(0,PL-0.62,-0.05), sKe=sub(2,PL+0.92,-0.3), sJe=sub(3,PL+0.35,-0.72);
const sAf=sub(0,HB-0.55,0.05), sMf=sub(5,HB+0.42,-0.2);
const P_crownJ=pointSubject([PL+0.32,0.8,0.05],0.42), P_bag=pointSubject([PL-0.12,0.72,-0.05],0.45), P_tablet=pointSubject([TABX,0.86,TABZ],0.55), P_tubRim=pointSubject([TUBX+0.1,0.5,TUBZ+0.7],0.55);
const P_board=pointSubject([BRX,BRY,BRZ],1.0), P_ves=pointSubject([TBX,TBH+0.2,TBZ],0.55), P_law=pointSubject([LWX,1.45,LWZ],0.95), P_ship=pointSubject(SHIP,4.2), P_cnt=pointSubject([CNX,1.45,CNZ],0.6), P_toy=pointSubject([TUBX+0.3,0.62,TUBZ+0.42],0.45);
const P_street=pointSubject([ST+1.0,1.2,-1.4],3.4);
const cam=autoCamera([
  {at:0,size:'WS',subj:groupSubject(sATrun,sCM),first:'flyin',move:'push',az:26,label:'hook: the naked run'},
  {at:EUR1-3,size:'CU',subj:sATe,move:'push',az:20,label:'CU «Еврика!»'},
  {at:WHAT,size:'MS',subj:groupSubject(sCM,sCW),move:'arc',az:30,label:'MS «Що сталося?»'},
  {at:SIC,size:'EWS',subj:P_street,move:'crane',az:24,label:'EWS Syracuse'},
  {at:CUT.B,cut:true,size:'WS',subj:groupSubject(sK,sJ),move:'drift',az:26,label:'cut: palace'},
  {at:ZOL,size:'INSERT',subj:P_crownJ,move:'push',az:22,label:'INSERT crown'},
  {at:JUV,size:'MCU',subj:sJ,move:'push',az:32,label:'MCU jeweller'},
  {at:SRIB+4,size:'INSERT',subj:P_bag,move:'push',az:16,label:'INSERT bar into bag'},
  {at:VKR,size:'CU',subj:sK,move:'push',az:24,label:'CU king suspects'},
  {at:CALL+8,size:'WS',subj:groupSubject(sA,sK,sJ2),move:'pull',az:28,label:'WS Archimedes enters'},
  {at:PEREV,size:'MCU',subj:sK,move:'push',az:22,label:'MCU «перевір!»'},
  {at:LAM,size:'MS',subj:sA,move:'arc',az:30,label:'MS Archimedes with crown'},
  {at:CUT.C,cut:true,size:'MS',subj:sAb,move:'drift',az:26,label:'cut: bathhouse, thinking'},
  {at:DNYA,size:'INSERT',subj:P_tablet,move:'push',az:18,label:'INSERT day tallies'},
  {at:YDE+3,whip:true,size:'MS',subj:sTubUp,move:'push',az:24,label:'whip: the tub'},
  {at:VODA,size:'INSERT',subj:P_tubRim,move:'push',az:20,label:'INSERT overflow'},
  {at:IDEA,size:'CU',subj:sTub,move:'push',az:26,label:'CU «Ось воно!»'},
  {at:VYT,size:'INSERT',subj:P_board,move:'push',az:14,label:'INSERT board: volume'},
  {at:SRIB2,size:'MS',subj:sTubUp,move:'drift',az:34,label:'MS tub, board behind'},
  {at:BIL,size:'MCU',subj:sTub,move:'push',az:30,label:'MCU smug'},
  {at:VYSK,size:'WS',subj:groupSubject(sTubUp,sub(1,TUBX+1.4,TUBZ)),move:'pull',az:26,label:'WS jumps out'},
  {at:CUT.D,cut:true,size:'WS',subj:groupSubject(sATd,sCMd),move:'flyby',az:30,label:'cut: street run'},
  {at:EUR2-4,size:'CU',subj:sATd2,move:'push',az:22,label:'CU «Еврика!» 2'},
  {at:ZN,size:'MS',subj:groupSubject(sATd2,sCWd),move:'pull',az:20,label:'MS «Знайшов!»'},
  {at:CUT.E,cut:true,size:'WS',subj:groupSubject(sAe,sKe,sJe),move:'drift',az:26,label:'cut: the test'},
  {at:KOR,size:'INSERT',subj:P_ves,move:'push',az:20,label:'INSERT vessels'},
  {at:POV,size:'MS',subj:groupSubject(sAe,sKe),move:'arc',az:30,label:'MS Archimedes + king'},
  {at:SPILL,size:'INSERT',subj:P_ves,move:'push',az:16,label:'INSERT crown spills more'},
  {at:FR,size:'CU',subj:sJe,move:'push',az:26,label:'CU jeweller'},
  {at:SHAH+2,size:'MS',subj:sKe,move:'drift',az:28,label:'MS king stomps'},
  {at:CUT.F,cut:true,size:'MS',subj:groupSubject(sAf,sMf),move:'drift',az:26,label:'cut: harbour'},
  {at:ZAK,size:'INSERT',subj:P_law,move:'push',az:18,label:'INSERT the law'},
  {at:VYSH,size:'WS',subj:P_ship,move:'crane',az:22,label:'WS ship floats'},
  {at:VAZI,size:'MCU',subj:sAf,move:'push',az:30,label:'MCU Archimedes'},
  {at:PLAV,size:'EWS',subj:groupSubject(sAf,sMf,P_ship),move:'pull',az:26,label:'EWS ships'},
  {at:TYS,size:'INSERT',subj:P_cnt,move:'push',az:20,label:'INSERT 1000 t'},
  {at:CUT.G,cut:true,size:'MS',subj:sTub,move:'drift',az:24,label:'cut: back in the tub'},
  {at:ODNU,size:'INSERT',subj:P_toy,move:'push',az:20,label:'INSERT toy boat'},
  {at:PERE+10,size:'MCU',subj:sTub,move:'push',az:28,label:'MCU final'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:SHAH+4,frames:12,amp:0.6}); dutch(S,{from:SHAH+2,to:SHAH+30,deg:6});
impactShake(S,{at:VYSK+20,frames:10,amp:0.4});

// ---------- looks per take ----------
const LOOK={
  A:{fog:'#e9dcc4',near:9,far:60,hemi:1.9,sun:3.3,sunC:'#ffd49a',sky:true},
  B:{fog:'#eadfca',near:9,far:60,hemi:2.0,sun:3.2,sunC:'#ffdcaa',sky:true},
  C:{fog:'#e7d3b0',near:7,far:30,hemi:2.3,sun:1.2,sunC:'#ffcf90',sky:false,bath:true},
  D:{fog:'#e9dcc4',near:9,far:60,hemi:1.9,sun:3.3,sunC:'#ffd49a',sky:true},
  E:{fog:'#eadfca',near:9,far:60,hemi:2.0,sun:3.2,sunC:'#ffdcaa',sky:true},
  F:{fog:'#ecd4b6',near:12,far:90,hemi:1.8,sun:3.0,sunC:'#ffc98a',sky:true},
  G:{fog:'#e7d3b0',near:7,far:30,hemi:2.3,sun:1.2,sunC:'#ffcf90',sky:false,bath:true},
};
let curLook=null;
function look(t){ if(curLook===t) return; curLook=t; const L=LOOK[t]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=L.sky; bathLight.intensity=L.bath?2.2:0; scene.background=new THREE.Color(L.fog); }

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const SFX=[
  {f:60,name:'gasp',gain:-6},{f:76,name:'thud',gain:-4},{f:77,name:'pop',gain:-6},{f:EUR1,name:'comic_boing',gain:-8},
  {f:CUT.B-2,name:'whoosh',gain:-10},{f:ZOL+20,name:'ding',gain:-10},{f:SRIB+10,name:'rustle',gain:-6},{f:VKR,name:'pop',gain:-10},{f:PEREV,name:'thud',gain:-10},
  {f:CUT.C-2,name:'whoosh',gain:-10},{f:THINK+6,name:'paper',gain:-10},{f:DNYA,name:'paper',gain:-10},{f:LYAG+8,name:'splash',gain:-4},{f:VODA,name:'pour',gain:-4},
  {f:IDEA,name:'ding',gain:-4},{f:VYT+4,name:'paper',gain:-10},{f:SRIB2+4,name:'paper',gain:-10},{f:VYSK,name:'splash',gain:-2},{f:VYSK+20,name:'thud',gain:-8},
  {f:CUT.D,name:'step',gain:-8},{f:CUT.D+10,name:'step',gain:-8},{f:CUT.D+20,name:'step',gain:-8},{f:CUT.D+14,name:'chuckle',gain:-8},{f:EUR2,name:'bell',gain:-8},
  {f:CUT.E-2,name:'whoosh',gain:-10},{f:KOR+18,name:'plop',gain:-4},{f:ZLY+16,name:'plop',gain:-6},{f:SPILL,name:'pour',gain:-4},{f:SHAH,name:'thud',gain:-2},{f:SHAH+3,name:'gasp',gain:-6},
  {f:CUT.F-2,name:'whoosh',gain:-10},{f:ZAK,name:'ding',gain:-10},{f:VYSH,name:'splash',gain:-12},{f:TYS+6,name:'ding',gain:-6},
  {f:CUT.G-2,name:'whoosh',gain:-10},{f:PERE+8,name:'splash',gain:-3},{f:TOTAL-24,name:'ding',gain:-8},
];
const KEYF=[30,EUR1+6,WHAT+16,SIC+30,CUT.B+20,ZOL+12,JUV+16,SRIB+20,VKR+10,CALL+30,PEREV+10,LAM+10,CUT.C+14,DNYA+14,YDE+20,VODA+20,IDEA+8,VYT+30,SRIB2+40,BIL+10,VYSK+10,CUT.D+20,EUR2+6,ZN+10,CUT.E+20,KOR+30,POV+20,SPILL+24,FR+8,SHAH+10,CUT.F+20,ZAK+16,VYSH+30,VAZI+10,PLAV+12,TYS+20,CUT.G+20,ODNU+14,PERE+20,TOTAL-10];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map(t=>[t[0],t[1]])),setting:'custom',actors:actors.length,vo:'scene/archimed/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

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
    const inTub=i===1&&(tk==='C'||tk==='G')&&s.dy<0.02;
    S.footShadows(i*2,st,inTub?{footL:[0,9,0],footR:[0,9,0]}:s.p,f);
    H[i]={L:S.cardW(st,f,R.handL),R:S.cardW(st,f,R.handR),head:S.cardW(st,f,R.head),st};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  const n=S.cardNormal(f);
  const atHand=(o,h,off=0.12,dy=0)=>o.position.set(h[0]+n[0]*off,h[1]+dy,h[2]+n[2]*off);
  // --- take A: amphora drop ---
  amph.visible=tk==='A'; shards.forEach(s=>s.visible=false);
  if(tk==='A'&&H[4]){ const DROP=62, LAND=74; const hp=[H[4].L[0]+n[0]*0.14,H[4].L[1]-0.3,H[4].L[2]+n[2]*0.14];
    if(f<DROP){ amph.position.set(...hp); amph.rotation.set(0,0,0); }
    else if(f<LAND){ const p=ballistic(hp,[ST+1.15,0,-0.35],LAND-DROP,f-DROP); amph.position.set(...p); amph.rotation.z=(f-DROP)*0.12; }
    else { amph.visible=false; shards.forEach((s,k)=>{ s.visible=true; const a=k*0.9, r=0.12+0.05*k*Math.min(1,(f-LAND)/6); s.position.set(ST+1.15+Math.cos(a)*r,0.013,-0.35+Math.sin(a)*r*0.6); s.rotation.y=a; }); } }
  // --- crown & bar ---
  crown.visible=false; bar.visible=false;
  pedestal.userData.parts.forEach(m=>m.visible=tk==='B'); tableG.forEach(m=>m.visible=tk==='E'); vessel.forEach(v=>{ v.sheet.visible=tk==='E'; v.pud.visible=tk==='E'; });
  if(tk==='B'){ crown.visible=true; const ped=[PL+0.5,0.84,-0.8];
    if(f<ZOL+22&&H[3]){ const m=[(H[3].L[0]+H[3].R[0])/2,(H[3].L[1]+H[3].R[1])/2+0.04,(H[3].L[2]+H[3].R[2])/2]; crown.position.set(m[0]+n[0]*0.14,m[1],m[2]+n[2]*0.14); }
    else if(f<LAM-4){ const k=sstep(ZOL+22,ZOL+34,f); const h=H[3]?[(H[3].L[0]+H[3].R[0])/2+n[0]*0.14,(H[3].L[1]+H[3].R[1])/2+0.04,(H[3].L[2]+H[3].R[2])/2+n[2]*0.14]:ped; crown.position.set(lerp(h[0],ped[0],k),lerp(h[1],ped[1],k),lerp(h[2],ped[2],k)); }
    else if(H[0]){ const k=sstep(LAM-4,LAM+6,f); const h=[H[0].L[0]+n[0]*0.14,H[0].L[1]+0.05,H[0].L[2]+n[2]*0.14]; crown.position.set(lerp(ped[0],h[0],k),lerp(ped[1],h[1],k),lerp(ped[2],h[2],k)); }
    if(f>=SRIB-6&&f<VKR+6&&H[3]){ bar.visible=true; atHand(bar,H[3].R,-0.05,0.02); } }
  if(tk==='C'&&f<YDE+5){ crown.visible=true; crown.position.set(BA-2.05,0.51,-1.3); }
  if(tk==='E'&&H[0]){ const v0=vessel[0], v1=vessel[1];
    const kc=sstep(KOR+2,KOR+20,f), kb=sstep(ZLY+2,ZLY+20,f);
    const hc=[H[0].L[0]+n[0]*0.16,H[0].L[1]+0.02,H[0].L[2]+n[2]*0.16], hb=[H[0].R[0]+n[0]*0.05,H[0].R[1],H[0].R[2]+n[2]*0.05];
    const vt=(v,dy)=>[v.x,TBH+dy,v.z];
    if(f<KOR+2) crown.position.set(...hc); else { const a=f<KOR+12?vt(v0,0.6):vt(v0,0.22), b=vt(v0,0.6); const k1=sstep(KOR+2,KOR+12,f), k2=sstep(KOR+12,KOR+22,f); crown.position.set(lerp(hc[0],b[0],k1),lerp(hc[1],b[1],k1)-0.38*k2,lerp(hc[2],b[2],k1)); }
    crown.visible=crown.position.y>TBH+0.27; bar.visible=true;
    if(f<ZLY+2) bar.position.set(...hb); else { const b=vt(v1,0.6); const k1=sstep(ZLY+2,ZLY+12,f), k2=sstep(ZLY+12,ZLY+22,f); bar.position.set(lerp(hb[0],b[0],k1),lerp(hb[1],b[1],k1)-0.36*k2,lerp(hb[2],b[2],k1)); }
    bar.visible=bar.position.y>TBH+0.3;
    // overflow: crown displaces MORE water than the bar of equal weight
    const sp=(f0,amt)=>{ const u=(f-f0)/30; return u<0?0:u<1?amt*Math.sin(Math.PI*Math.min(1,u*1.4)):0; };
    v0.sheet.material.opacity=0.75*sp(KOR+18,1)+0.6*sp(SPILL-4,1); v1.sheet.material.opacity=0.45*sp(ZLY+18,0.6);
    const r0=0.13+0.12*sstep(KOR+18,KOR+50,f)+0.1*sstep(SPILL-4,SPILL+24,f), r1=0.13+0.04*sstep(ZLY+18,ZLY+44,f);
    v0.pud.scale.set(f>KOR+18?r0:0.01,f>KOR+18?r0:0.01,1); v1.pud.scale.set(f>ZLY+18?r1:0.01,f>ZLY+18?r1:0.01,1); }
  // --- bathhouse ---
  drawTally(Math.min(9,Math.max(0,Math.floor((f-THINK)/4.5))));
  const k1=sstep(VYT-4,VYT+60,f), k2=f>=SRIB2?sstep(SRIB2,SRIB2+70,f):0; drawBoard(k1,k2>0?Math.max(0.01,k2):0);
  const bath=tk==='C'||tk==='G';
  water.position.y=0.4+0.09*sstep(LYAG+4,LYAG+26,f)-(f>=JUMP&&f<CUT.G?0.07*sstep(VYSK,VYSK+20,f):0);
  const ov=(f0,len)=>{ const u=(f-f0)/len; return u<0||u>1?0:Math.sin(Math.PI*u); };
  overflow.visible=bath; overflow.material.opacity=bath?0.8*Math.max(ov(VODA-6,70),ov(VYSK,26),ov(PERE-4,40)):0; 
  const pr=f<VODA?0:f<CUT.G?0.5+1.0*sstep(VODA,VODA+60,f):1.6+0.4*sstep(PERE,PERE+30,f); puddle.visible=bath&&pr>0; puddle.scale.set(pr*1.25,pr,1);
  drops.forEach((d,k)=>{ d.visible=false; if(!bath) return; for(const [f0,len] of [[VODA-4,60],[VYSK,30],[PERE-2,40]]){ const t=f-f0-(k%8)*2; if(t>=0&&t<len*0.5){ const a=-1.2+2.4*((k*0.37)%1); const p0=[TUBX+Math.sin(a)*TR,TH+0.02,TUBZ+Math.cos(a)*TR], p1=[TUBX+Math.sin(a)*(TR+0.5+0.2*(k%3)),0.02,TUBZ+Math.cos(a)*(TR+0.5+0.2*(k%3))]; const T2=14+(k%4)*2; if(t<T2){ d.visible=true; d.position.set(...ballistic(p0,p1,T2,t)); } } } });
  steam.forEach((s,k)=>{ s.visible=bath; const t=((f*0.6+k*31)%120)/120; s.position.set(TUBX-0.6+(k%4)*0.4,0.6+t*1.8,TUBZ-0.3+((k*0.53)%1)*0.5); const sc=0.6+t*0.9; s.scale.set(sc,sc,1); s.material.opacity=0.38*Math.sin(Math.PI*t); });
  toy.visible=tk==='G'; if(toy.visible){ toy.position.set(TUBX+0.35+0.05*Math.sin(f*0.07),water.position.y+0.01+0.012*Math.sin(f*0.21),TUBZ+0.38); toy.rotation.y=0.6+0.1*Math.sin(f*0.05); toy.rotation.z=0.06*Math.sin(f*0.17); }
  // --- harbour ---
  seaH.t.offset.set(f*0.0009,f*0.0016); ship.position.y=0.05*Math.sin(f*0.06); ship.rotation.z=0.012*Math.sin(f*0.05);
  const ka=tk==='F'?sstep(VYSH-6,VYSH+10,f)*(1-sstep(VAZI+30,VAZI+46,f)):0;
  arrows.forEach((s,k)=>{ s.visible=ka>0.01; const t=((f*0.02+k*0.25)%1); s.position.set(SHIP[0]-2.4+k*1.6,-0.6+t*1.2,SHIP[2]+1.2); s.material.opacity=ka*Math.sin(Math.PI*t); });
  drawCount(Math.round(1000*sstep(TYS-6,TYS+16,f)/10)*10);
  // --- shout bursts ---
  burst.visible=false; burst2.visible=false;
  const shout=(spr,h,f0,f1,side)=>{ if(f<f0||f>f1||!h) return; const k=sstep(f0,f0+5,f)*(1-sstep(f1-5,f1,f)); spr.visible=k>0.01; const sc=(0.46+0.06*Math.sin((f-f0)*0.6))*k; spr.scale.set(sc*1.6,sc*0.66,1); spr.position.set(h.head[0]+side*0.5,h.head[1]+0.3,h.head[2]+0.1); };
  if(tk==='A') shout(burst,H[1],EUR1,EUR1+34,0.3); if(tk==='D') shout(burst,H[1],EUR2-2,ZN+18,-0.3); if(tk==='E') shout(burst2,H[2],SHAH,SHAH+36,0.3);
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
