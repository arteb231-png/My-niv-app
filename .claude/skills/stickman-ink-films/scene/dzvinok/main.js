// scene/dzvinok/main.js — «Я прокинувся в тілі себе 18-річного за хвилину до дзвінка» (a 2006 teen bedroom, 1 actor).
// The preset room is restyled: wallpaper, bed, nightstand with an alarm clock (06:59 → 07:00), posters, a 2006 calendar.
// Overlay: hook title, countdown «до дзвінка», memory inserts (dad with the rods; «виклик відхилено»), ring buzz, dad's voice
// bubble from the phone, pimples, final call to action.
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake } from '../../engine/camera.js';
import { buildStory, Z0, BED, STAND, X_SIT, X_UP } from './story.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';
import { EASE } from '../../engine/motion.js';

const SETTING='room';
const S=createStage({setting:SETTING, autoHaze:true});
S.buildSetting(SETTING);
const near=(a,b,e=0.03)=>Math.abs(a-b)<e;

// ---------- restyle the preset room ----------
const kill=[]; let wallMat=null;
S.scene.traverse(o=>{ if(!o.isMesh||!o.geometry||!o.geometry.parameters) return; const q=o.geometry.parameters, p=o.position;
  if(o.geometry.type==='BoxGeometry'){
    if(near(q.width,14)&&near(q.height,4.2)) wallMat=o.material;
    if(near(q.width,0.7)&&near(q.height,0.55)&&near(p.z,-3.46)) kill.push(o);                                   // red picture
    else if(near(q.width,1.4)&&near(q.height,0.05)&&near(p.z,-3.35)) kill.push(o);                              // shelf
    else if(p.z>-2.05&&p.z<-1.1&&p.y<0.8&&p.x>-1.0&&p.x<1.7) kill.push(o);                                      // table + chairs
    else if(near(p.x,3.3,0.2)&&p.z<-2.8&&p.y<1.1) kill.push(o);                                                 // cabinet
  } else if(o.geometry.type==='CylinderGeometry'){
    if(near(p.y,2.03,0.08)&&near(p.z,-3.35)&&p.x<-2.4) kill.push(o);                                            // bottles
    else if(near(q.radiusTop||0,0.22)&&near(p.z,1.5)) kill.push(o);                                             // stool
  } });
kill.forEach(o=>{ o.visible=false; o.userData.noCollide=true; });
S.scene.traverse(o=>{ if(o.isGroup&&near(o.position.x,3.3,0.2)&&o.position.z<-2.8) o.visible=false; });        // pot on the cabinet
// wallpaper
const paperTex=S.ctex(256,256,(c,w,h)=>{ c.fillStyle='#cfe0e6'; c.fillRect(0,0,w,h); c.fillStyle='#b8cfd8'; for(let x=0;x<w;x+=64) c.fillRect(x,0,26,h);
  c.fillStyle='rgba(255,255,255,0.35)'; for(let y=16;y<h;y+=64) for(let x=45;x<w;x+=64){ c.beginPath(); c.arc(x,y,5,0,7); c.fill(); } },[6,3]);
if(wallMat){ wallMat.map=paperTex; wallMat.needsUpdate=true; }

const add=(m,o)=>{ m.userData.noCollide=true; S.add(m,o); return m; };
const wood=c=>S.toon(c,{map:S.tex.plank});
const box=(w,h,d,col,x,y,z,mat)=>add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat||(col.startsWith('w:')?wood(col.slice(2)):S.toon(col)))).position.set(x,y,z);
// bed
{ const bw=BED.x1-BED.x0, bd=BED.z1-BED.z0, cx=(BED.x0+BED.x1)/2, cz=(BED.z0+BED.z1)/2;
  box(bw,0.3,bd,'w:#d9b48a',cx,0.15,cz);
  box(bw-0.06,0.2,bd-0.04,'#f2efe6',cx,0.4,cz);
  box(0.08,0.95,bd+0.04,'w:#c89a6a',BED.x0-0.02,0.48,cz);                                                         // headboard
  box(0.5,0.13,bd*0.7,'#fbf8f0',BED.x0+0.34,0.565,cz);                                                         // pillow
  const plaid=S.ctex(256,256,(c,w,h)=>{ c.fillStyle='#3d5f9e'; c.fillRect(0,0,w,h); c.fillStyle='rgba(200,60,50,0.55)'; for(let i=0;i<w;i+=64){ c.fillRect(i,0,20,h); c.fillRect(0,i,w,20); }
    c.strokeStyle='rgba(255,255,255,0.4)'; c.lineWidth=3; for(let i=32;i<w;i+=64){ c.beginPath(); c.moveTo(i,0); c.lineTo(i,h); c.moveTo(0,i); c.lineTo(w,i); c.stroke(); } },[2,2]);
  const bl=new THREE.Mesh(new THREE.BoxGeometry(bw*0.62,0.08,bd+0.03),S.toon('#ffffff',{map:plaid})); bl.position.set(BED.x1-bw*0.31-0.02,0.54,cz); bl.rotation.z=0.03; add(bl);
}
// nightstand + alarm clock
box(0.5,STAND.top,0.42,'w:#e0bf95',STAND.x,STAND.top/2,STAND.z);
box(0.42,0.02,0.02,'#5e3d22',STAND.x,STAND.top*0.55,STAND.z+0.215);
function clockTex(txt){ return S.ctex(256,128,(c,w,h)=>{ c.fillStyle='#1d1b22'; c.fillRect(0,0,w,h); c.fillStyle='#ff4436'; c.font='bold 92px "DejaVu Sans Mono", monospace'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(txt,w/2,h/2+4); }); }
const T659=clockTex('06:59'), T700=clockTex('07:00');
const clockFace=new THREE.MeshBasicMaterial({map:T659});
const clock=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.12,0.09),[S.toon('#2b2a33'),S.toon('#2b2a33'),S.toon('#2b2a33'),S.toon('#2b2a33'),clockFace,S.toon('#2b2a33')]);
clock.position.set(STAND.x-0.08,STAND.top+0.06,STAND.z+0.05); clock.rotation.y=-0.25; add(clock);
// posters + calendar on the back wall
function wallPic(w,h,x,y,draw,rot=0){ const t=S.ctex(Math.round(w*600),Math.round(h*600),draw); const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),S.toon('#ffffff',{map:t})); m.position.set(x,y,-3.47); m.rotation.z=rot; add(m,{cast:false}); return m; }
wallPic(0.62,0.86,-0.25,2.05,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#2a1f4a'); g.addColorStop(1,'#c8453a'); c.fillStyle=g; c.fillRect(0,0,w,h);
  c.fillStyle='#ffd54a'; c.beginPath(); c.arc(w/2,h*0.42,w*0.28,0,7); c.fill(); c.fillStyle='#1a1424'; c.fillRect(w*0.3,h*0.3,w*0.08,h*0.36); c.fillRect(w*0.62,h*0.3,w*0.08,h*0.36); // guitar-ish silhouettes
  c.beginPath(); c.moveTo(w*0.2,h*0.66); c.lineTo(w*0.8,h*0.66); c.lineTo(w*0.5,h*0.5); c.fill();
  c.fillStyle='#fff'; c.font=`900 ${Math.round(w*0.17)}px "DejaVu Sans", sans-serif`; c.textAlign='center'; c.fillText('РОК-ФЕСТ',w/2,h*0.16); c.font=`700 ${Math.round(w*0.13)}px "DejaVu Sans", sans-serif`; c.fillText('2006',w/2,h*0.86); },0.03);
wallPic(0.5,0.62,0.92,1.78,(c,w,h)=>{ c.fillStyle='#fbf8f0'; c.fillRect(0,0,w,h); c.fillStyle='#c8453a'; c.fillRect(0,0,w,h*0.3);
  c.fillStyle='#fff'; c.font=`900 ${Math.round(w*0.2)}px "DejaVu Sans", sans-serif`; c.textAlign='center'; c.textBaseline='middle'; c.fillText('2006',w/2,h*0.15);
  c.fillStyle='#333'; const cw=w/7.6; for(let i=0;i<31;i++){ const cx=w*0.07+(i%7)*cw+cw/2, cy=h*0.38+Math.floor(i/7)*h*0.12; c.font=`600 ${Math.round(w*0.06)}px "DejaVu Sans", sans-serif`; c.fillText(String(i+1),cx,cy); }
  c.strokeStyle='#c8453a'; c.lineWidth=5; c.beginPath(); c.arc(w*0.07+3*cw+cw/2,h*0.38+2*h*0.12,cw*0.45,0,7); c.stroke(); },-0.02);
wallPic(0.56,0.74,1.55,2.15,(c,w,h)=>{ c.fillStyle='#2f8a4e'; c.fillRect(0,0,w,h); c.strokeStyle='#fff'; c.lineWidth=6; c.strokeRect(w*0.1,h*0.32,w*0.8,h*0.5); c.beginPath(); c.arc(w/2,h*0.57,w*0.12,0,7); c.stroke();
  c.fillStyle='#fff'; c.beginPath(); c.arc(w*0.66,h*0.48,w*0.07,0,7); c.fill(); c.fillStyle='#222'; c.beginPath(); c.arc(w*0.66,h*0.48,w*0.025,0,7); c.fill();
  c.fillStyle='#ffd54a'; c.font=`900 ${Math.round(w*0.14)}px "DejaVu Sans", sans-serif`; c.textAlign='center'; c.fillText('ФУТБОЛ',w/2,h*0.16); c.fillStyle='#fff'; c.font=`700 ${Math.round(w*0.1)}px "DejaVu Sans", sans-serif`; c.fillText('ЛІТО-2006',w/2,h*0.27); },0.04);

const WORLD={people:'none', animals:'none', air:'none', dressing:'none', timeOfDay:'morning', weather:'clear', seed:21, density:0.6, foreground:'none', crowd:0, sunbeams:true};
S.buildWorld(WORLD);
{ const wp=new THREE.Vector3(); S.scene.traverse(o=>{ if(!o.isMesh||!o.visible) return; o.getWorldPosition(wp); const q=o.geometry&&o.geometry.parameters||{};
  if(o.geometry&&o.geometry.type==='CylinderGeometry'&&near(q.radiusTop||0,0.15)&&near(q.height||0,0.36)) o.visible=false; }); }

const actors=await S.loadActors(['specs/ya18.json']);
const IDS=['hook','room','know','past','never','answer','dad','payoff'];
const T=await loadTiming(S.Q.get('vo')||'out/dzvinok_vo_timing.json',{seconds:29, ids:IDS});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
const {B,E,TOTAL}=story;
actors.forEach((a,i)=>a.man.setLife({talk:story.actors[i].talk||null, faceFx:story.actors[i].faceFx||null}));

installProps(S,actors);
const phoneOn=S.prop('phone',STAND.x+0.12,STAND.top,STAND.z+0.06,{ry:0.4});
actors[0].hold('phone',{hand:'L',from:E.got,to:E.pick,depth:0.09});
actors[0].hold('phone',{hand:'R',from:E.pick,to:TOTAL+10,depth:-0.06});
installCollisions(S, actors, i=>story.actors[i].pose, {z:[Z0], seats:false});

// ---------- camera ----------
const AI=S.actorInfo;
const meBed=actorSubject(AI[0],X_SIT-0.35,Z0,{id:0}), meSit=actorSubject(AI[0],X_SIT,Z0,{id:0}), meUp=actorSubject(AI[0],X_UP,Z0,{id:0});
const posters=pointSubject([0.6,1.95,-3.4],0.9);
const cam=autoCamera([
  {at:0,          size:'MS',  subj:meSit,  first:'push', move:'push', az:14, label:'hook: he jolts up'},
  {at:B.room,     size:'WS',  subj:groupSubject(meUp,posters), move:'pull', az:18, label:'posters, the phone'},
  {at:E.face-6,   size:'MCU', subj:meUp,   move:'push',  az:24, cut:'reaction', label:'pimples'},
  {at:B.know+6,   size:'MS',  subj:meUp,   move:'drift', az:16, label:'he knows who will call'},
  {at:E.sitB,     size:'MS',  subj:meSit,  move:'drift', az:12, label:'memories'},
  {at:B.never,    size:'MCU', subj:meSit,  move:'push',  az:20, label:'never called again'},
  {at:E.ring,     size:'MS',  subj:meUp,   move:'push',  az:26, cut:'scene', label:'07:00 — ring'},
  {at:B.answer,   size:'MCU', subj:meUp,   move:'push',  az:20, label:'«Тату? Я їду!»'},
  {at:B.dad,      size:'MS',  subj:meUp,   move:'drift', az:14, label:'dad on the phone'},
  {at:B.payoff,   size:'MCU', subj:meUp,   move:'push',  az:22, label:'«Просто дуже скучив»'},
  {at:E.cta-8,    size:'MS',  subj:groupSubject(meUp,posters), move:'pull', az:18, label:'outro'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:E.sit,frames:6,amp:0.25});
impactShake(S,{at:E.ring,frames:8,amp:0.3});

// ---------- overlay ----------
const OV=document.createElement('canvas'); OV.width=S.W; OV.height=S.H; const g=OV.getContext('2d');
const SC=S.W/1080, INK='#211712', PAPER='#f6ead2';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=(i,s=1)=>{ const x=Math.sin(i*127.1+s*311.7)*43758.5453; return x-Math.floor(x); };
function wobRect(x,y,w,h,r,f,seed){ const t=Math.floor(f/2.5), j=(k)=>(hash(k+seed*13,t)-0.5)*2.2*SC; g.beginPath();
  g.moveTo(x+r+j(1),y+j(2)); g.lineTo(x+w-r+j(3),y+j(4)); g.quadraticCurveTo(x+w,y,x+w+j(5),y+r); g.lineTo(x+w+j(6),y+h-r);
  g.quadraticCurveTo(x+w,y+h,x+w-r,y+h+j(7)); g.lineTo(x+r,y+h+j(8)); g.quadraticCurveTo(x,y+h,x+j(9),y+h-r); g.lineTo(x+j(10),y+r); g.quadraticCurveTo(x,y,x+r+j(1),y+j(2)); g.closePath(); }
function font(px,w=700,fam='"DejaVu Sans", sans-serif'){ g.font=`${w} ${Math.round(px)}px ${fam}`; }
function fitText(txt,maxW,px,w=700,fam){ font(px,w,fam); while(px>10&&g.measureText(txt).width>maxW){ px-=1; font(px,w,fam); } return px; }
const ANCH={head:null, hr:0, phone:null};

// countdown «до дзвінка»
function drawCountdown(f){ if(f<E.timer0||f>=B.answer+16) return;
  const a=Math.min(clamp((f-E.timer0)/8,0,1), clamp((B.answer+15-f)/6,0,1));
  const ring=f>=E.ring; const rem=ring?0:Math.max(0,Math.ceil(59*(1-(f-E.timer0)/(E.ring-E.timer0))));
  const titleOn=f<B.room-2, cy=titleOn?S.H*0.285:S.H*0.085, w=(ring?420:400)*SC, h=92*SC, cx=S.W/2;
  const pulse=ring?1+0.07*Math.sin((f-E.ring)*1.3):1;
  g.save(); g.globalAlpha=a; g.translate(cx,cy); g.scale(pulse,pulse); g.rotate(-0.015);
  g.fillStyle='rgba(20,12,10,0.3)'; wobRect(-w/2+7*SC,-h/2+9*SC,w,h,40*SC,f,80); g.fill();
  g.fillStyle=ring?'#c8453a':(rem<=10?'#f3d7c8':PAPER); wobRect(-w/2,-h/2,w,h,40*SC,f,81); g.fill(); g.strokeStyle=INK; g.lineWidth=4*SC; g.stroke();
  g.textAlign='center'; g.textBaseline='middle';
  if(ring){ g.fillStyle='#fff'; font(52*SC,900); g.fillText('ДЗВІНОК!',0,4*SC); }
  else { g.fillStyle=INK; font(54*SC,900,'"DejaVu Sans Mono", monospace'); g.fillText('0:'+String(rem).padStart(2,'0'),-70*SC,4*SC); font(30*SC,700); g.fillText('до дзвінка',95*SC,6*SC); }
  g.restore(); }
// panel helper
function panel(f,cx,cy,w,h,a,rot,seed,fill){ g.translate(cx,cy); g.rotate(rot); g.globalAlpha=a;
  g.fillStyle='rgba(10,6,4,0.4)'; wobRect(-w/2+12*SC,-h/2+16*SC,w,h,18*SC,f,seed); g.fill();
  g.fillStyle=fill||'#f3e4c4'; wobRect(-w/2,-h/2,w,h,18*SC,f,seed+1); g.fill(); g.strokeStyle=INK; g.lineWidth=5*SC; g.stroke(); }
// insert 1: a photo of dad with two rods
function drawDadPhoto(f){ const f0=E.dadPic, f1=E.rej0-2; if(f<f0||f>=f1) return; const tin=EASE.spring(clamp((f-f0)/10,0,1)), a=Math.min(1,clamp((f1-1-f)/5,0,1));
  const W0=S.W*0.62, H0=S.W*0.7; g.save(); g.translate(0,(1-tin)*60*SC); panel(f,S.W/2,S.H*0.4,W0,H0,a,-0.05,30,'#fbf8f0');
  const pw=W0*0.86, ph=H0*0.7, px=-pw/2, py=-H0/2+W0*0.07;
  const sky=g.createLinearGradient(0,py,0,py+ph); sky.addColorStop(0,'#bfe0f5'); sky.addColorStop(0.6,'#f6e7c4'); g.fillStyle=sky; g.fillRect(px,py,pw,ph);
  g.fillStyle='#5f9fc7'; g.fillRect(px,py+ph*0.62,pw,ph*0.38); g.fillStyle='#6aa84f'; g.fillRect(px,py+ph*0.55,pw,ph*0.1);
  // dad: cap, moustache, two rods
  const dx=px+pw*0.45, dy=py+ph*0.62; g.strokeStyle=INK; g.lineWidth=6*SC; g.lineCap='round';
  g.fillStyle='#f1d3b6'; g.beginPath(); g.arc(dx,dy-ph*0.42,ph*0.1,0,7); g.fill(); g.stroke();
  g.fillStyle='#3d6b3a'; g.beginPath(); g.ellipse(dx,dy-ph*0.5,ph*0.11,ph*0.04,0,Math.PI,0); g.fill(); g.fillRect(dx-ph*0.02,dy-ph*0.515,ph*0.17,ph*0.025);
  g.fillStyle='#4a3424'; g.beginPath(); g.ellipse(dx+ph*0.02,dy-ph*0.39,ph*0.05,ph*0.015,0,0,7); g.fill();
  g.fillStyle=INK; g.beginPath(); g.arc(dx-ph*0.03,dy-ph*0.44,3*SC,0,7); g.arc(dx+ph*0.05,dy-ph*0.44,3*SC,0,7); g.fill();
  g.fillStyle='#5d7b4a'; g.fillRect(dx-ph*0.08,dy-ph*0.32,ph*0.16,ph*0.24); g.strokeRect(dx-ph*0.08,dy-ph*0.32,ph*0.16,ph*0.24);
  g.beginPath(); g.moveTo(dx-ph*0.04,dy-ph*0.08); g.lineTo(dx-ph*0.05,dy+ph*0.02); g.moveTo(dx+ph*0.04,dy-ph*0.08); g.lineTo(dx+ph*0.05,dy+ph*0.02); g.stroke();
  g.lineWidth=4*SC; for(const s of [1,-1]){ g.beginPath(); g.moveTo(dx+s*ph*0.07,dy-ph*0.18); g.lineTo(dx+s*ph*0.07+s*pw*0.3,dy-ph*0.62); g.stroke(); g.lineWidth=2*SC; g.beginPath(); g.moveTo(dx+s*ph*0.07+s*pw*0.3,dy-ph*0.62); g.lineTo(dx+s*pw*0.4,dy+ph*0.05); g.stroke(); g.lineWidth=4*SC; }
  g.fillStyle='#e0413a'; g.beginPath(); g.arc(dx+ph*0.08,dy-ph*0.24,ph*0.025,0,7); g.fill();
  g.fillStyle=INK; g.textAlign='center'; g.textBaseline='middle'; font(44*SC,700,'"DejaVu Serif", serif'); g.fillText('тато, 2006',0,H0/2-W0*0.1);
  g.restore(); }
// insert 2: the rejected call (sepia memory)
function phoneShape(cx,cy,s,f,seed,screen){ const w=250*SC*s, h=470*SC*s; g.save(); g.translate(cx,cy);
  g.fillStyle='#3a3f4a'; wobRect(-w/2,-h/2,w,h,40*SC*s,f,seed); g.fill(); g.strokeStyle=INK; g.lineWidth=5*SC; g.stroke();
  g.fillStyle='#bfd8a8'; g.fillRect(-w*0.38,-h*0.4,w*0.76,h*0.36); g.strokeRect(-w*0.38,-h*0.4,w*0.76,h*0.36);
  g.fillStyle='#d9dde4'; for(let r=0;r<4;r++) for(let c=0;c<3;c++){ g.beginPath(); g.ellipse(-w*0.24+c*w*0.24,h*0.12+r*h*0.085,w*0.085,h*0.03,0,0,7); g.fill(); }
  g.fillStyle='#4caf50'; g.beginPath(); g.ellipse(-w*0.26,h*0.025,w*0.1,h*0.025,0,0,7); g.fill(); g.fillStyle='#e53935'; g.beginPath(); g.ellipse(w*0.26,h*0.025,w*0.1,h*0.025,0,0,7); g.fill();
  screen(-w*0.38,-h*0.4,w*0.76,h*0.36); g.restore(); }
function drawRejected(f){ const f0=E.rej0, f1=E.rej1; if(f<f0||f>=f1) return; const a=Math.min(EASE.out(clamp((f-f0)/6,0,1)),clamp((f1-1-f)/5,0,1));
  g.save(); g.globalAlpha=a; const s=1.25; phoneShape(S.W/2,S.H*0.42,s,f,60,(x,y,w,h)=>{ g.fillStyle='#1d2a14'; g.textAlign='center'; g.textBaseline='middle';
    font(46*SC*s,800); g.fillText('Тато',x+w/2,y+h*0.3); const k=clamp((f-f0-14)/6,0,1);
    if(k>0){ g.globalAlpha=a*k; g.fillStyle='#b3261e'; font(24*SC*s,800); g.fillText('ВІДХИЛЕНО',x+w/2,y+h*0.7);
      g.strokeStyle='#b3261e'; g.lineWidth=7*SC; g.beginPath(); g.moveTo(x+w*0.15,y+h*0.12); g.lineTo(x+w*0.85,y+h*0.88); g.moveTo(x+w*0.85,y+h*0.12); g.lineTo(x+w*0.15,y+h*0.88); g.stroke(); } });
  g.restore(); }
// ringing: buzz lines + the screen «Тато» next to his hand
function drawRing(f){ if(f<E.ring||f>=E.pick+4||!ANCH.phone) return; const [x,y]=ANCH.phone, t=f-E.ring;
  g.save(); g.strokeStyle='#c8453a'; g.lineWidth=6*SC; g.lineCap='round';
  for(let k=0;k<3;k++){ const r=(40+k*26+((t*3)%26))*SC; g.globalAlpha=0.9-k*0.25; for(const s of [-1,1]){ g.beginPath(); g.arc(x,y,r,s>0?-0.7:Math.PI-0.7+1.4-1.4,s>0?0.7:Math.PI+0.7); g.stroke(); } }
  g.restore();
  const s=0.75, jx=Math.sin(t*2.6)*6*SC; const px=clamp(x+260*SC,S.W*0.22,S.W*0.78), py=clamp(y-200*SC,S.H*0.2,S.H*0.5);
  g.save(); g.globalAlpha=clamp(t/4,0,1); g.translate(jx,0); phoneShape(px,py,s,f,70,(x0,y0,w,h)=>{ g.fillStyle='#1d2a14'; g.textAlign='center'; g.textBaseline='middle';
    font(40*SC*s,800); g.fillText('Тато',x0+w/2,y0+h*0.35); font(22*SC*s,700); g.fillText('дзвонить…',x0+w/2,y0+h*0.7); }); g.restore(); }
// dad's voice from the phone: a bubble with sound waves
function drawDadVoice(f){ const f0=B.dad-2, f1=B.payoff-4; if(f<f0||f>=f1||!ANCH.phone) return; const a=Math.min(EASE.out(clamp((f-f0)/6,0,1)),clamp((f1-1-f)/5,0,1));
  const [x,y]=ANCH.phone; const bx=clamp(x+120*SC,S.W*0.08,S.W*0.7), by=clamp(y-300*SC,S.H*0.14,S.H*0.5), w=240*SC, h=110*SC;
  g.save(); g.globalAlpha=a; g.fillStyle='#fffaf0'; g.strokeStyle=INK; g.lineWidth=4.5*SC; wobRect(bx,by,w,h,h*0.45,f,95); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(bx+40*SC,by+h-3*SC); g.lineTo(x+10*SC,y-30*SC); g.lineTo(bx+80*SC,by+h-3*SC); g.closePath(); g.fill(); g.stroke(); g.fillRect(bx+42*SC,by+h-9*SC,36*SC,9*SC);
  g.strokeStyle='#3d6fa3'; g.lineWidth=6*SC; g.lineCap='round'; for(let i=0;i<7;i++){ const hh=(14+26*Math.abs(Math.sin(f*0.5+i*1.3)))*SC; const xx=bx+40*SC+i*27*SC; g.beginPath(); g.moveTo(xx,by+h/2-hh/2); g.lineTo(xx,by+h/2+hh/2); g.stroke(); }
  g.restore(); }
// pimples (from «прищі» on)
function drawPimples(f){ if(f<E.face-2||!ANCH.head) return; const a=clamp((f-E.face+2)/6,0,1); const [x,y]=ANCH.head, r=ANCH.hr;
  g.save(); g.globalAlpha=a*0.9; g.fillStyle='#d9534a'; for(const [dx,dy,s] of [[0.3,0.18,0.9],[0.12,0.34,0.7],[0.46,0.02,0.6]]){ g.beginPath(); g.arc(x+dx*r,y+dy*r,r*0.055*s,0,7); g.fill(); }
  g.restore(); }
// title ribbons
const TITLES=[
  {f0:3, f1:B.room-3, lines:['Я прокинувся в тілі себе','18-річного за хвилину','до дзвінка']},
  {f0:E.cta, f1:TOTAL+10, lines:['Подзвоніть татові.','Просто так.'], big:true},
];
function drawTitles(f){ for(const t of TITLES){ if(f<t.f0||f>=t.f1) continue;
  const tin=clamp((f-t.f0)/9,0,1), tout=clamp((t.f1-1-f)/5,0,1), a=Math.min(EASE.out(tin),EASE.out(tout)); if(a<=0.01) continue;
  const fam='"DejaVu Serif", serif'; let px=(t.big?62:54)*SC; const maxW=S.W*0.86;
  for(const l of t.lines) px=Math.min(px,fitText(l,maxW-60*SC,px,700,fam)); font(px,700,fam);
  const lh=px*1.28, bw=Math.max(...t.lines.map(l=>g.measureText(l).width))+70*SC, bh=lh*t.lines.length+40*SC;
  const cx=S.W/2, cy=S.H*0.075+bh/2-(1-EASE.out(tin))*14*SC;
  g.save(); g.globalAlpha=a; g.translate(cx,cy); g.rotate(-0.012);
  g.fillStyle='rgba(20,12,10,0.3)'; wobRect(-bw/2+8*SC,-bh/2+10*SC,bw,bh,14*SC,f,70); g.fill();
  g.fillStyle=PAPER; wobRect(-bw/2,-bh/2,bw,bh,14*SC,f,71); g.fill(); g.strokeStyle=INK; g.lineWidth=4*SC; g.stroke();
  g.fillStyle=INK; g.textAlign='center'; g.textBaseline='middle'; t.lines.forEach((l,i)=>g.fillText(l,0,-bh/2+20*SC+lh*(i+0.5)));
  g.restore(); } }
function insertDim(f){ const on=(f>=E.dadPic&&f<E.rej1); if(!on) return; const a=Math.min(clamp((f-E.dadPic)/6,0,1),clamp((E.rej1-1-f)/5,0,1));
  g.save(); g.globalAlpha=0.35*a; g.fillStyle='#1a1208'; g.fillRect(0,0,S.W,S.H); g.restore(); }
function drawOverlay(f){ g.clearRect(0,0,S.W,S.H);
  drawPimples(f); insertDim(f); drawDadPhoto(f); drawRejected(f); drawRing(f); drawDadVoice(f); drawCountdown(f); drawTitles(f); return true; }
S.POST.setOverlay(OV,drawOverlay);

function applyLook(f){ const U=S.POST.mat.uniforms; if(!U.fbSepia) return; const mem=(f>=E.dadPic&&f<E.rej1)?1:0, sad=(f>=B.never&&f<E.ring)?1:0;
  U.fbSepia.value=0.4*mem; U.fbVig.value=0.3*mem+0.35*sad; U.fbGrain.value=0.25*mem; }

const scr=p=>{ const q=S.project(p); return q[2]<1?q:null; };
const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;
window.META={collide:S.collide.summary(TOTAL,3,[Z0]), overlaps:S.collide.overlaps().slice(0,20), camPlan:cam.plan, camCuts:cam.cuts, camWarn:cam.warn, total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, events:E, setting:SETTING, actors:1, vo:T.source||null, placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing, sfx:[]};
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero);
  applyLook(f);
  clockFace.map=f>=E.ring?T700:T659;
  phoneOn.visible=f<E.got;
  const qa=[];
  actors.forEach((a,i)=>{
    const st0=story.actors[i], s=st0.pose(f), R=rig(s.p,a.man.prop), e=st0.emo(f);
    const st={F:s.F, cx:R.hip[0], z:Z0};
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,emptyFx(),R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,s.p,f);
    S.updateProps(f,i,st,R);
    const HR=a.man.prop.HR||0.2; ANCH.head=scr(S.cardW(st,f,R.head)); const e2=scr(S.cardW(st,f,[R.head[0]+HR,R.head[1]]));
    ANCH.hr=ANCH.head&&e2?Math.hypot(e2[0]-ANCH.head[0],e2[1]-ANCH.head[1]):0;
    ANCH.phone=scr(S.cardW(st,f,f<E.pick?R.handL:R.handR));
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
