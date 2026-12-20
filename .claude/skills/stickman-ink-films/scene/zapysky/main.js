// scene/zapysky/main.js — «Записки». Night kitchen; a two-door fridge turned 45° so its door faces the front-LEFT camera and its
// right side panel (plastered with 40 sticky notes) faces the front-RIGHT camera, which the film only uses for the reveal.
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { crumbs } from '../../engine/fx.js';
import { loadTiming } from '../../engine/timeline.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake } from '../../engine/camera.js';
import { EASE } from '../../engine/motion.js';
import { buildStory, HERO_X, HERO_Z } from './story.js';
import { installProps, makeProp } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';

const SETTING='kitchen';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);
const WORLD={people:'none', animals:'auto', air:'none', dressing:'auto', timeOfDay:'night', weather:'clear', seed:1, density:0.8,
             foreground:'auto', horizon:'auto', crowd:0, sunbeams:false};
const world=S.buildWorld(WORLD);
// an INTERIOR at night with the lamps on: keep the night palette from the lights, but not the exterior night grade
// (the default night mul 0.66–0.72 caps white at ~180/255 → no highlights, rule 7)
{ const U=S.POST.mat.uniforms; U.moodMul.value.set(1.07,1.05,1.1); U.moodAdd.value.set(0,0,0.012); U.hazeAmt.value=0.3; }
const actors=await S.loadActors(['specs/hero.json']);
const T=await loadTiming(S.Q.get('vo')||'out/zapysky_vo_timing.json',{seconds:26, ids:['hook']});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
const {B,E,TOTAL}=story;
actors.forEach((a,i)=>a.man.setLife({talk:story.actors[i].talk||null, faceFx:story.actors[i].faceFx||null}));
installProps(S,actors);
const clamp01=v=>Math.max(0,Math.min(1,v)), seg=(f,a,b)=>clamp01((f-a)/Math.max(1,b-a));

// ---------------- sticky notes ----------------
let seed=7; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
function noteTex(text,bg){
  return S.ctex(256,256,(g,w,h)=>{
    g.fillStyle=bg; g.fillRect(0,0,w,h);
    g.fillStyle='rgba(0,0,0,0.07)'; g.fillRect(0,0,w,30);                       // the sticky strip
    g.fillStyle='rgba(255,255,255,0.18)'; g.fillRect(0,h-40,w,40);
    const lines=text.split('\n'), n=lines.length, longest=Math.max(...lines.map(l=>l.length));
    const fs=Math.min(78, Math.floor(212/Math.max(3,longest)*1.55), Math.floor(170/n));
    g.fillStyle='#1b2a78'; g.textAlign='center'; g.textBaseline='middle';
    lines.forEach((ln,i)=>{ const y=h*0.56+(i-(n-1)/2)*fs*1.08; let x=w/2-g.measureText?.(ln).width/2;
      g.font='bold '+fs+'px "DejaVu Sans Condensed","DejaVu Sans",sans-serif'; const tw=g.measureText(ln).width; x=w/2-tw/2;
      for(const ch of ln){ const cw=g.measureText(ch).width; g.save(); g.translate(x+cw/2,y+(rnd()-0.5)*5); g.rotate((rnd()-0.5)*0.16); g.fillText(ch,0,0); g.restore(); x+=cw; } });
    g.strokeStyle='#1b2a78'; g.lineWidth=5; g.lineCap='round'; g.beginPath(); const yy=h*0.56+(n/2)*fs*1.08+6; g.moveTo(w*0.2,yy); g.quadraticCurveTo(w*0.5,yy+8,w*0.8,yy-4); g.stroke();
  });
}
const NOTE_BG=['#ffe14d','#ffd84a','#ffe866','#ffb8cc','#bff0a8','#a8dcff'];
function note(text,size=0.16,bg='#ffe14d',o={}){
  const mat=S.toon('#ffffff',{map:noteTex(text,bg),side:THREE.DoubleSide,...(o.fade?{transparent:true,opacity:0}:{})});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),mat); m.userData.noSolid=true; m.castShadow=false; m.receiveShadow=true; return m;
}

// ---------------- the fridge ----------------
const FR={x:0.80, z:-0.44, ry:-Math.PI/4, w:0.74, h:1.80, d:0.66, split:1.30};
const fridge=new THREE.Group(); fridge.position.set(FR.x,0,FR.z); fridge.rotation.y=FR.ry;
let dseed=91; const drnd=()=>((dseed=(dseed*16807)%2147483647)/2147483647);
const enamel=S.ctex(512,512,(g,w,h)=>{ g.fillStyle='#eef2f3'; g.fillRect(0,0,w,h);           // worn enamel: mottling, scuffs, fingerprints
  for(let i=0;i<1100;i++){ const r=3+drnd()*16; g.fillStyle=(drnd()<0.5?'rgba(120,135,150,':'rgba(255,255,255,')+(0.035+drnd()*0.05)+')'; g.beginPath(); g.ellipse(drnd()*w,drnd()*h,r,r*(0.4+drnd()*0.8),drnd()*3,0,7); g.fill(); }
  g.strokeStyle='rgba(90,100,115,0.10)'; g.lineWidth=1.0; for(let i=0;i<60;i++){ const x=drnd()*w,y=drnd()*h,l=10+drnd()*40,a=drnd()*3; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); g.stroke(); } });
const white=S.toon('#ffffff',{map:enamel}), grey=S.toon('#c9d2d6'), innerM=S.toon('#e3edf2'), chrome=S.toon('#a9b3ba');
const bx=(w,h,d,m,x,y,z,par=fridge)=>{ const me=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); me.position.set(x,y,z); par.add(me); return me; };
const t=0.04;
bx(FR.w,FR.h,t,white,0,FR.h/2,-FR.d/2+t/2);                                  // back
bx(t,FR.h,FR.d,white,-FR.w/2+t/2,FR.h/2,0); bx(t,FR.h,FR.d,white,FR.w/2-t/2,FR.h/2,0);   // side panels
bx(FR.w,t,FR.d,white,0,FR.h-t/2,0); bx(FR.w,0.09,FR.d,grey,0,0.045,0);        // top, plinth
bx(FR.w,0.05,FR.d,white,0,FR.split+0.025,0);                                  // freezer floor
const glowTex=S.ctex(256,512,(g,w,h)=>{ const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,'#7d98ae'); gr.addColorStop(0.5,'#5d7890'); gr.addColorStop(1,'#46607a'); g.fillStyle=gr; g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(30,45,60,0.35)'; g.lineWidth=3; for(let x=18;x<w;x+=26){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke(); }          // ribbed back wall
  for(let i=0;i<500;i++){ g.fillStyle='rgba(255,255,255,'+(0.03+drnd()*0.05)+')'; g.fillRect(drnd()*w,drnd()*h,2+drnd()*6,2+drnd()*6); } });
const glow=new THREE.Mesh(new THREE.PlaneGeometry(FR.w-2*t-0.01,FR.split-0.12),new THREE.MeshBasicMaterial({map:glowTex}));
glow.position.set(0,0.09+(FR.split-0.09)/2,-FR.d/2+t+0.004); fridge.add(glow);          // the lit back wall inside
for(const y of [0.46,0.84]) bx(FR.w-2*t-0.01,0.016,FR.d-0.12,S.toon('#9db3c3'),0,y,-0.04);   // glass shelves
bx(FR.w-2*t-0.01,0.13,FR.d-0.16,S.toon('#dfeef6'),0,0.16,-0.02);              // crisper drawer
bx(FR.w,FR.h-FR.split-0.06,0.05,white,0,(FR.h+FR.split)/2+0.015,FR.d/2+0.025); // freezer door (stays shut)
bx(0.03,0.22,0.03,chrome,-FR.w/2+0.07,FR.split+0.16,FR.d/2+0.07);             // freezer handle
// contents of the bottom shelf and the crisper (makeProp pieces, local coordinates)
for(const [nm,x,y,z,o] of [['jar',-0.2,0.47,-0.12,{color:'#d9533a'}],['bottle',0.2,0.47,-0.1,{color:'#3f8f5a'}],['jar',0.06,0.47,-0.16,{color:'#e8b13a'}],
                            ['mug',0.24,0.85,-0.14,{color:'#3d7fc4'}]]){ const p=makeProp(S,nm,o); p.position.set(x,y,z); p.scale.setScalar(0.9); fridge.add(p); }
// dark things inside, so the cold interior keeps true black: a dark bottle and an olive jar with a black lid
{ const bot=new THREE.Group(); const bb=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.2,14),S.toon('#24301f')); bb.position.y=0.1; bot.add(bb);
  const nk=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.03,0.08,12),S.toon('#24301f')); nk.position.y=0.24; bot.add(nk);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.013,0.013,0.025,10),new THREE.MeshBasicMaterial({color:'#0b0908'})); cap.position.y=0.29; bot.add(cap);
  const lab=new THREE.Mesh(new THREE.CylinderGeometry(0.036,0.036,0.07,14,1,true),new THREE.MeshBasicMaterial({color:'#101010'})); lab.position.y=0.09; bot.add(lab);
  { const gs=new THREE.Mesh(new THREE.PlaneGeometry(0.008,0.13),new THREE.MeshBasicMaterial({color:'#ffffff'})); gs.position.set(-0.016,0.12,0.0352); bot.add(gs);            // glass glint
    const gn=new THREE.Mesh(new THREE.PlaneGeometry(0.005,0.05),new THREE.MeshBasicMaterial({color:'#ffffff'})); gn.position.set(-0.008,0.235,0.022); gn.rotation.x=-0.2; bot.add(gn); }
  bot.position.set(-0.24,0.856,-0.16); fridge.add(bot);
  const jar=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.09,16),S.toon('#4a5a2a')); jar.position.set(-0.12,0.90,-0.2); fridge.add(jar);
  const lid=new THREE.Mesh(new THREE.CylinderGeometry(0.047,0.047,0.022,16),new THREE.MeshBasicMaterial({color:'#0c0b0a'})); lid.position.set(-0.12,0.956,-0.2); fridge.add(lid);
  const gk=new THREE.MeshBasicMaterial({color:'#15181b'});                     // dark rubber gasket around the opening
  for(const [w,h,x,y] of [[FR.w-0.04,0.03,0,0.105],[FR.w-0.04,0.03,0,FR.split-0.015],[0.03,FR.split-0.1,-FR.w/2+0.035,0.09+(FR.split-0.09)/2],[0.03,FR.split-0.1,FR.w/2-0.035,0.09+(FR.split-0.09)/2]])
    bx(w,h,0.012,gk,x,y,FR.d/2-0.006); }
// main door on a hinge at its RIGHT edge; it swings toward the camera-right, never across the hero
const hinge=new THREE.Group(); hinge.position.set(FR.w/2,0,FR.d/2); fridge.add(hinge);
const door=new THREE.Group(); door.position.set(-FR.w/2,0,0.03); hinge.add(door);
const DH=FR.split-0.10;
bx(FR.w,DH,0.06,white,0,0.09+DH/2,0,door);
bx(FR.w-0.1,DH-0.12,0.012,innerM,0,0.09+DH/2,-0.036,door);                    // door liner
for(const y of [0.38,0.78]){ bx(FR.w-0.14,0.012,0.1,S.toon('#f2f9fd'),0,y,-0.09,door); bx(FR.w-0.14,0.07,0.01,S.toon('#d3e7f3'),0,y+0.035,-0.14,door); }
for(const [x,y,c] of [[-0.2,0.39,'#e0463a'],[-0.08,0.39,'#f4f1ea'],[0.12,0.79,'#e8b13a'],[0.22,0.79,'#7ab648']]){
  const b=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.16,14),S.toon(c)); b.position.set(x,y+0.09,-0.09); door.add(b); }
bx(0.03,0.42,0.035,chrome,-FR.w/2+0.07,0.80,0.06,door);
bx(0.007,0.36,0.004,new THREE.MeshBasicMaterial({color:'#ffffff'}),-FR.w/2+0.064,0.80,0.0795,door);                       // chrome glint on the handle                       // door handle on the free edge
// notes on the door: the old one (frame 0) and the new one he writes in the twist
const note1=note('НЕ\nВІДКРИВАЙ!',0.2,'#ffe14d'); note1.position.set(-0.04,1.06,0.034); note1.rotation.z=0.06; door.add(note1);
const noteNew=note('НЕ\nВІДКРИВАЙ!!',0.2,'#ffe866',{fade:true}); noteNew.position.set(0.14,0.84,0.035); noteNew.rotation.z=-0.08; door.add(noteNew);
// the rest of the door: a calendar, a kid's drawing, a photo, a shopping list, dark magnets (so the door is never one flat white)
function paper(w,h,draw,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),S.toon('#ffffff',{map:S.ctex(256,Math.round(256*h/w),draw),side:THREE.DoubleSide}));
  m.userData.noSolid=true; m.castShadow=false; m.receiveShadow=true; return m; }
function magnet(par,x,y,c){ const g=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.012,14),new THREE.MeshBasicMaterial({color:c})); g.rotation.x=Math.PI/2; g.position.set(x,y,0.042); par.add(g);
  const gl=new THREE.Mesh(new THREE.CircleGeometry(0.0045,10),new THREE.MeshBasicMaterial({color:'#ffffff'})); gl.position.set(x-0.005,y+0.005,0.0485); par.add(gl); }   // glossy glint
const cal=paper(0.17,0.24,(g,w,h)=>{ g.fillStyle='#fbf7ee'; g.fillRect(0,0,w,h); g.fillStyle='#c43a2e'; g.fillRect(0,0,w,46); g.fillStyle='#fff'; g.font='bold 30px "DejaVu Sans",sans-serif'; g.textAlign='center'; g.fillText('ГРУДЕНЬ',w/2,34);
  g.strokeStyle='#2a2a2a'; g.lineWidth=2; for(let i=0;i<=7;i++){ g.beginPath(); g.moveTo(8+i*34,60); g.lineTo(8+i*34,h-10); g.stroke(); } for(let j=0;j<=5;j++){ const y=60+j*(h-70)/5; g.beginPath(); g.moveTo(8,y); g.lineTo(w-10,y); g.stroke(); }
  g.fillStyle='#1b1b1b'; g.font='bold 15px sans-serif'; let d=1; for(let j=0;j<5;j++) for(let i=0;i<7;i++){ if(d<=31) g.fillText(String(d),25+i*34,82+j*(h-70)/5); d++; }
  g.strokeStyle='#d0302a'; g.lineWidth=4; g.beginPath(); g.ellipse(25+5*34,76+2*(h-70)/5,15,13,0,0,7); g.stroke(); });
cal.position.set(-0.18,0.66,0.034); cal.rotation.z=-0.04; door.add(cal); magnet(door,-0.18,0.77,'#111214');
const kid=paper(0.17,0.14,(g,w,h)=>{ g.fillStyle='#ffffff'; g.fillRect(0,0,w,h); g.fillStyle='#ffcf3a'; g.beginPath(); g.arc(w-40,36,24,0,7); g.fill();
  g.strokeStyle='#111'; g.lineWidth=6; g.lineCap='round'; g.beginPath(); g.arc(80,60,20,0,7); g.moveTo(80,80); g.lineTo(80,140); g.moveTo(50,105); g.lineTo(110,105); g.moveTo(80,140); g.lineTo(60,190); g.moveTo(80,140); g.lineTo(100,190); g.stroke();
  g.fillStyle='#3a9a4a'; g.fillRect(0,h-22,w,22); g.strokeStyle='#e0463a'; g.lineWidth=5; g.strokeRect(140,110,60,60); });
kid.position.set(0.19,1.15,0.034); kid.rotation.z=0.09; door.add(kid); magnet(door,0.19,1.21,'#d0302a');
const photo=paper(0.11,0.13,(g,w,h)=>{ g.fillStyle='#f4f1ea'; g.fillRect(0,0,w,h); g.fillStyle='#1d2530'; g.fillRect(16,16,w-32,h-70); g.fillStyle='#f0c070'; g.beginPath(); g.arc(w/2,h*0.38,30,0,7); g.fill();
  g.fillStyle='#e0e6ee'; g.fillRect(16,h*0.55,w-32,h*0.2-36); });
photo.position.set(-0.21,1.0,0.034); photo.rotation.z=0.12; door.add(photo); magnet(door,-0.21,1.055,'#0e0f10');
const list=paper(0.12,0.2,(g,w,h)=>{ g.fillStyle='#fdfaf2'; g.fillRect(0,0,w,h); g.strokeStyle='#8fb0d8'; g.lineWidth=2; for(let y=50;y<h;y+=34){ g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); }
  g.fillStyle='#202a6a'; g.font='bold 24px "DejaVu Sans",sans-serif'; ['молоко','хліб','яйця','ТОРТ?','НІ!'].forEach((t,i)=>g.fillText(t,18,42+i*34+28));
  g.strokeStyle='#202a6a'; g.lineWidth=3; g.beginPath(); g.moveTo(14,42+3*34+20); g.lineTo(150,42+3*34+14); g.stroke(); });
list.position.set(0.05,0.42,0.034); list.rotation.z=0.05; door.add(list); magnet(door,0.05,0.51,'#1a1c1e');
magnet(door,-0.04,1.15,'#141516'); magnet(door,0.14,0.93,'#141516');
// 40 notes on the right side panel (+x face), visible only from the front-right camera
const SIDE=['НЕ ЇЖ','СТІЙ!','ЗАКРИЙ!','НІ','ЗНОВУ?!','СЕРЙОЗНО?','Я ВСЕ\nБАЧУ','ПІЗНО!','ДІЄТА!','НЕ\nВІДКРИВАЙ','ОЙ ВСЕ','ЦЕ\nНА ЗАВТРА','ТИ\nОБІЦЯВ','ПІДИ\nСПАТИ','СТОП','ГОДІ!'];
let k=0; for(let r=0;r<10;r++) for(let c=0;c<4;c++){
  const n=note(SIDE[k%SIDE.length],0.15,NOTE_BG[(k*7)%NOTE_BG.length]); n.position.set(FR.w/2+0.004+(k%3)*0.0008,0.22+r*0.155+(rnd()-0.5)*0.03,-0.24+c*0.16+(rnd()-0.5)*0.03);
  n.rotation.set(0,Math.PI/2,(rnd()-0.5)*0.5); fridge.add(n); k++; }
for(let i=0;i<4;i++){ const n=note(SIDE[(i*5+3)%SIDE.length],0.15,NOTE_BG[i%3]); n.position.set(-0.24+i*0.16,FR.h+0.003,0.05+(i%2)*0.1); n.rotation.set(-Math.PI/2,0,(rnd()-0.5)*0.8); fridge.add(n); }
// cold light inside, on only while the door is open
const coldL=new THREE.PointLight('#bfe0ff',0,3.4,1.4); coldL.position.set(0,1.08,0.34); fridge.add(coldL);
S.add(fridge); fridge.updateMatrixWorld(true);
// warm spill of the kitchen pendant on the hero's side (keeps a real highlight on face and fridge at night)
const warmK=new THREE.PointLight('#ffd7a0',4.4,4.8,1.5); warmK.position.set(-0.55,1.95,0.75); S.add(warmK);
door.traverse(m=>{ m.userData.noCollide=true; });
const LW=(x,y,z)=>{ const v=new THREE.Vector3(x,y,z); fridge.localToWorld(v); return [v.x,v.y,v.z]; };
// the cake (with the «НЕ ЇЖ» flag) on the middle shelf, and the third note under it
const SHELF=[0,0.848,-0.02];
const cake=makeProp(S,'cake',{color:'#f6a8c4'}); cake.scale.setScalar(0.72); cake.userData.inner.userData.flame.visible=false; S.add(cake);
const flag=new THREE.Group(); const stick=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.2,6),S.toon('#c8a46a')); stick.position.y=0.1; flag.add(stick);
const fl=note('НЕ ЇЖ',0.17,'#ffe14d'); fl.position.set(0.09,0.17,0); flag.add(fl); flag.position.set(0.06,0.24,0.04); flag.rotation.y=0.25; cake.userData.inner.add(flag);
const note3=note('Я Ж\nПРОСИВ!',0.18,'#ffd84a'); note3.position.set(SHELF[0]+0.02,SHELF[1]+0.1,SHELF[2]-0.06); note3.rotation.set(-0.28,0,0.08); fridge.add(note3);
fridge.updateMatrixWorld(true);
const shelfW=LW(...SHELF);
// a pen for the twist
const pen=new THREE.Group(); { const b=new THREE.Mesh(new THREE.CylinderGeometry(0.009,0.009,0.15,10),S.toon('#2b4fd1')); b.rotation.z=Math.PI/2*0.7; pen.add(b);
  const c=new THREE.Mesh(new THREE.CylinderGeometry(0.0095,0.0095,0.04,10),S.toon('#f4f1ea')); c.position.set(0.045,0.032,0); c.rotation.z=Math.PI/2*0.7; pen.add(c); }
pen.visible=false; pen.userData.noCollide=true; S.add(pen);
// the 43-counter on the reveal
const cnt=S.counter({from:1,to:1,f0:E.forty-2,f1:B.loop+6,label:'ЗАПИСОК',pos:'top-center',style:'score'});

const ZS=[HERO_Z];
installCollisions(S, actors, i=>story.actors[i].pose, {z:ZS});

// ---------------- camera ----------------
const AI=S.actorInfo;
const hero=actorSubject(AI[0],HERO_X,HERO_Z,{id:0});
const P=(a,s)=>pointSubject(a,s);
const note1P=P(LW(-FR.w/2-0.04+FR.w/2,1.06,FR.d/2+0.07),0.26), newP=P(LW(0.14-0.0,0.84,FR.d/2+0.07),0.3);
const cakeP=P([shelfW[0],shelfW[1]+0.14,shelfW[2]],0.36), flagP=P(LW(0.12,SHELF[1]+0.4,0.06),0.2), shelfP=P(LW(0.02,SHELF[1]+0.1,-0.06),0.24);
const doorP=P(LW(0,0.9,FR.d/2),0.9), sideP=P(LW(FR.w/2,0.95,0),1.4);
const heroDoor=groupSubject(hero,doorP), heroSide=groupSubject(hero,sideP), heroNote=groupSubject(hero,note1P);
const cam=autoCamera([
  // take 1 — front-LEFT, turning one way (-38 → -18): note, whisper, door opens
  {at:0, size:'MS', subj:heroNote, first:'push', move:'push', az:-38, label:'hook: hand to the handle'},
  {at:E.note-3, size:'MCU', subj:hero, move:'push', az:-34, label:'«НЕ ВІДКРИВАЙ»'},
  {at:E.whisper-3, size:'CU', subj:hero, move:'drift', az:-27, label:'whisper to camera'},
  {at:E.open0, size:'MS', subj:heroDoor, move:'arc', az:-20, label:'door opens, cold light'},
  // take 2 — insert cut into the fridge, then back out to the bite
  {at:E.torte-3, size:'INSERT', subj:cakeP, move:'push', az:-32, cut:'insert', label:'торт'},
  {at:E.eat-3, size:'ECU', subj:flagP, move:'push', az:-27, label:'«НЕ ЇЖ»'},
  {at:B.bite+4, size:'MCU', subj:hero, move:'drift', az:-21, label:'bite'},
  {at:E.third-3, size:'INSERT', subj:shelfP, move:'push', az:-16, label:'«Я Ж ПРОСИВ»'},
  // take 3 — reaction cut, panic, sigh, writing
  {at:E.asked-3, size:'CU', subj:hero, move:'push', az:-38, cut:'reaction', label:'shock'},
  {at:E.who-3, size:'MS', subj:heroDoor, move:'pull', az:-32, label:'Хто це пише?!'},
  {at:E.sigh, size:'MCU', subj:hero, move:'push', az:-26, label:'sigh'},
  {at:E.write-3, size:'INSERT', subj:newP, move:'push', az:-21, label:'writes the new one'},
  // take 4 — CUT to the other side on «Собі», pull back to reveal the plastered side panel
  {at:E.self-3, size:'CU', subj:hero, move:'push', az:22, cut:'reaction', carry:'through', label:'Собі.'},
  {at:E.forty-3, size:'WS', subj:heroSide, move:'pull', az:34, label:'43 notes'},
  // take 5 — back to the left: he walks off, the camera pushes into the note = frame 0 (loop)
  {at:B.loop, size:'MS', subj:heroDoor, move:'push', az:-24, cut:'reverse', carry:'slide', label:'loop'},
  {at:E.read-3, size:'INSERT', subj:note1P, move:'push', az:-26, label:'loop: the note'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:E.close1,frames:8,amp:0.35});

const doorAng=f=>{ if(f<E.open0) return 0; if(f<E.close0) return 1.85*EASE.spring(seg(f,E.open0,E.open1));
  return 1.85*(1-EASE.in(seg(f,E.close0,E.close1))); };
const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;
const G0=E.grab-8, G1=E.grab+8;                  // the cake lifts from the shelf into the hand
const ease=EASE.inOut;

window.META={collide:S.collide.summary(TOTAL,3,ZS), overlaps:S.collide.overlaps().slice(0,20), camPlan:cam.plan, camWarn:cam.warn, camCuts:cam.cuts,
  total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, setting:SETTING, actors:1, vo:T.source||null,
  placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing,
  sfx:[{f:E.open0,name:'custom',prompt:'old refrigerator door unseals and opens, rubber seal pop, compressor hum starts',dur:1.6,gain:-8},
       {f:E.torte,name:'ding',gain:-18},
       {f:E.bite,name:'custom',prompt:'big crunchy bite into a cream cake, mouth full',dur:0.8,gain:-8},
       {f:E.asked,name:'gasp',gain:-12},
       {f:E.close1-2,name:'custom',prompt:'refrigerator door slammed shut hard, bottles rattle',dur:1.0,gain:-6},
       {f:E.sigh,name:'custom',prompt:'tired long sigh of a man',dur:1.2,gain:-16},
       {f:E.pen,name:'custom',prompt:'pen cap clicked off',dur:0.5,gain:-12},
       {f:E.write,name:'custom',prompt:'marker scribbling fast on a sticky note paper',dur:1.4,gain:-10},
       {f:E.nova+12,name:'custom',prompt:'sticky note slapped onto a fridge door',dur:0.5,gain:-10},
       {f:E.forty,name:'custom',prompt:'paper notes fluttering, comic reveal sting',dur:1.2,gain:-12}]};

window.renderFrame=async function(f,heroOn){
  S.applyCamera(f,heroOn);
  const a=doorAng(f); hinge.rotation.y=a; coldL.intensity=0.55*clamp01(a/0.9); warmK.intensity=4.4-2.8*clamp01(a/0.9);   // open fridge: its cold light takes over as key
  noteNew.material.opacity=EASE.out(seg(f,E.write+4,E.nova+10)); noteNew.scale.setScalar(0.9+0.1*EASE.spring(seg(f,E.write+4,E.nova+12))); noteNew.visible=f>E.write+4;
  const v=Math.round(1+42*EASE.out(seg(f,E.forty,E.forty+26))); cnt.from=cnt.to=v;
  const qa=[];
  actors.forEach((ac,i)=>{
    const st0=story.actors[i], s=st0.pose(f), R=rig(s.p,ac.man.prop), e=st0.emo(f);
    const st={F:s.F, cx:R.hip[0], z:ZS[i]};
    const fx=emptyFx();
    crumbs(fx,f,E.bite,[R.head[0]+0.08*s.F,R.head[1]-0.12],5,14);
    ac.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,fx,R.hip[0]);
    S.placeCard(ac.card,st,f);
    S.footShadows(i*2,st,s.p,f);
    S.updateProps(f,i,st,R);
    // cake: on the shelf -> lifted into the near hand -> carried to the end
    const n=S.cardNormal(f), hL=S.cardW(st,f,R.handL), handP=[hL[0]+n[0]*0.08,hL[1]-0.02,hL[2]+n[2]*0.08];
    const u=ease(seg(f,G0,G1));
    if(f<G0){ cake.position.set(...shelfW); cake.rotation.set(0,0.4,0); }
    else { cake.position.set(shelfW[0]+(handP[0]-shelfW[0])*u, shelfW[1]+(handP[1]-shelfW[1])*u+Math.sin(u*Math.PI)*0.06, shelfW[2]+(handP[2]-shelfW[2])*u); cake.rotation.set(0,0.4+u*0.3,0); }
    // pen in the far hand
    const penOn=f>=E.pen-4&&f<E.leave; pen.visible=penOn;
    if(penOn){ const hR=S.cardW(st,f,R.handR); pen.position.set(hR[0]-n[0]*0.02,hR[1]+0.03,hR[2]-n[2]*0.02); pen.rotation.set(0,S.yawCard(f),0.3*st.F);
      pen.scale.setScalar(0.8+0.2*EASE.spring(seg(f,E.pen-4,E.pen+2))); }
    qa.push({st,R,P:ac.man.prop,card:ac.card});
  });
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
