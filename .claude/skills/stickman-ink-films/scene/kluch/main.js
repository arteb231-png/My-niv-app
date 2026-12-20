// scene/kluch/main.js — «Я знайшов ключ від квартири, де ніколи не жив» (an empty flat, 2 actors).
// The back wall is rebuilt with two real doorways (front door left, kitchen door right). Darkness + phone torch are a 2D
// overlay layer until the switch click; memory inserts (button tin, the tag) are drawn panels; steam over the pies.
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { autoCamera, actorSubject, groupSubject, pointSubject } from '../../engine/camera.js';
import { buildStory, Z0, ZIN, DOOR, KDOOR, SWITCH, DRAW, PIES } from './story.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';
import { EASE } from '../../engine/motion.js';

const SETTING='room';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);

// ---------- set: strip the preset's back-wall decor, rebuild the wall with two doorways ----------
const near=(a,b,e=0.03)=>Math.abs(a-b)<e;
let wallMat=null; const kill=[];
S.scene.traverse(o=>{ if(!o.isMesh||!o.geometry||!o.geometry.parameters) return; const q=o.geometry.parameters, p=o.position;
  if(o.geometry.type==='BoxGeometry'){
    if(near(q.width,14)&&near(q.height,4.2)&&near(p.z,-3.6)){ wallMat=o.material; kill.push(o); }            // back wall
    else if(near(q.width,14)&&near(q.height,0.22)&&near(p.z,-3.48)) kill.push(o);                             // its skirting
    else if(near(q.width,0.95)&&near(q.height,2.1)&&near(p.x,2.4)) kill.push(o);                              // old flat door
    else if(near(q.width,0.7)&&near(q.height,0.55)&&near(p.z,-3.46)) kill.push(o);                            // red picture
    else if(near(q.width,1.4)&&near(q.height,0.05)&&near(p.z,-3.35)) kill.push(o);                            // shelf
  } else if(o.geometry.type==='CylinderGeometry'&&near(q.radiusTop,0.22)&&near(p.z,1.5)) kill.push(o);   // foreground stool
  else if(o.geometry.type==='CylinderGeometry'&&near(p.y,2.03,0.08)&&near(p.z,-3.35)&&p.x<-2.4) kill.push(o); // bottles on the shelf
});
kill.forEach(o=>{ o.visible=false; o.userData.noCollide=true; });
const holes=[[DOOR.x-DOOR.w/2,DOOR.x+DOOR.w/2,DOOR.h],[KDOOR.x-KDOOR.w/2,KDOOR.x+KDOOR.w/2,KDOOR.h]];
function wallBox(x0,x1,y0,y1){ const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,0.2),wallMat||S.toon('#efe3cf')); m.position.set((x0+x1)/2,(y0+y1)/2,-3.6); m.userData.noCollide=true; S.add(m); }
{ let x=-7; for(const [a,b,h] of holes){ wallBox(x,a,0,4.2); wallBox(a,b,h,4.2); x=b; } wallBox(x,7,0,4.2);
  let sx=-7; for(const [a,b] of holes){ const k=new THREE.Mesh(new THREE.BoxGeometry(a-sx,0.22,0.06),S.toon('#7a5234')); k.position.set((a+sx)/2,0.11,-3.48); k.userData.noCollide=true; S.add(k); sx=b; }
  const k=new THREE.Mesh(new THREE.BoxGeometry(7-sx,0.22,0.06),S.toon('#7a5234')); k.position.set((7+sx)/2,0.11,-3.48); k.userData.noCollide=true; S.add(k); }
const fDoor=S.door({kind:'hinged',x:DOOR.x,z:-3.45,w:DOOR.w,h:DOOR.h,swing:'in',number:'12',color:'#6b4a36',frameColor:'#3e2a1c',innerColor:'#7d8477',depth:0.95});
const kDoor=S.door({kind:'hinged',x:KDOOR.x,z:-3.45,w:KDOOR.w,h:KDOOR.h,swing:'in',hinge:'left',color:'#e9dcc0',frameColor:'#8a6a48',innerColor:'#f2c27c',depth:0.95});

const WORLD={people:'none', animals:'none', air:'none', dressing:'none', timeOfDay:'evening', weather:'clear', seed:12, density:0.8, foreground:'none', crowd:0, sunbeams:false};
S.buildWorld(WORLD);
// clutter that would sit in a doorway / the kitchen camera path; the cabinet beside the kitchen door
{ const wp=new THREE.Vector3(); const hide=[]; const anc=o=>{ let p=o; while(p){ if(p.userData&&p.userData.noCollide) return true; p=p.parent; } return false; };
  S.scene.traverse(o=>{ if(!o.isMesh||!o.visible) return; o.getWorldPosition(wp); const q=o.geometry&&o.geometry.parameters||{};
    if(o.geometry&&o.geometry.type==='CylinderGeometry'&&near(q.radiusTop||0,0.15)&&near(q.height||0,0.36)) hide.push(o);
    else if(wp.z<-2.6&&wp.z>-3.5&&wp.x>2.7&&wp.x<4.0&&wp.y<1.5) hide.push(o);                                  // cabinet + pot
    else if(wp.z<-3.2&&wp.z>-3.5&&wp.y<2.3&&holes.some(([a,b])=>wp.x>a-0.35&&wp.x<b+0.35)&&!anc(o)) hide.push(o); });
  hide.forEach(o=>{ o.visible=false; o.userData.noCollide=true; }); }
const actors=await S.loadActors(['specs/onuk.json','specs/babusia.json']);
const IDS=['hook','box','tag','door','light','inside','wait','granny','reveal','payoff'];
const T=await loadTiming(S.Q.get('vo')||'out/kluch_vo_timing.json',{seconds:30, ids:IDS});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
const {B,E,TOTAL,X}=story;
actors.forEach((a,i)=>a.man.setLife({talk:story.actors[i].talk||null, faceFx:story.actors[i].faceFx||null}));
fDoor.openAt(E.open0,E.open1);
kDoor.openAt(E.kOpen0,E.kOpen1);

// light switch
{ const plate=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.13,0.02),S.toon('#f4efe4')); plate.position.set(...SWITCH); S.add(plate,{cast:false});
  const key=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.06,0.02),S.toon('#d8d0c0')); key.position.set(SWITCH[0],SWITCH[1],SWITCH[2]+0.015); S.add(key,{cast:false}); }
// the childhood drawing «Я і бабуся»
const drawTex=S.ctex(512,384,(c,w,h)=>{
  c.fillStyle='#fbf7ee'; c.fillRect(0,0,w,h);
  c.lineCap='round'; c.lineJoin='round';
  const cr=(col,lw)=>{ c.strokeStyle=col; c.lineWidth=lw; };
  cr('#4c9a3c',14); c.beginPath(); c.moveTo(10,h-40); for(let x=10;x<w;x+=30) c.lineTo(x,h-40+Math.sin(x)*6); c.stroke();             // grass
  c.fillStyle='#f5c431'; c.beginPath(); c.arc(w-80,70,38,0,7); c.fill(); cr('#f5a131',7); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; c.beginPath(); c.moveTo(w-80+Math.cos(a)*48,70+Math.sin(a)*48); c.lineTo(w-80+Math.cos(a)*70,70+Math.sin(a)*70); c.stroke(); }
  cr('#c8453a',8); c.strokeRect(46,150,120,110); c.beginPath(); c.moveTo(36,152); c.lineTo(106,90); c.lineTo(176,152); c.stroke();     // house
  cr('#3a6fc4',6); c.strokeRect(70,180,34,30);
  // granny: bun, purple dress
  const gx=262, gy=150; cr('#222',6); c.beginPath(); c.arc(gx,gy,26,0,7); c.stroke(); c.fillStyle='#9a9a9a'; c.beginPath(); c.arc(gx,gy-32,13,0,7); c.fill();
  c.fillStyle='#8a4bb0'; c.beginPath(); c.moveTo(gx,gy+26); c.lineTo(gx-44,gy+130); c.lineTo(gx+44,gy+130); c.closePath(); c.fill();
  cr('#222',6); c.beginPath(); c.moveTo(gx-16,gy+130); c.lineTo(gx-16,gy+175); c.moveTo(gx+16,gy+130); c.lineTo(gx+16,gy+175); c.moveTo(gx-22,gy+50); c.lineTo(gx-62,gy+100); c.moveTo(gx+22,gy+50); c.lineTo(gx+70,gy+104); c.stroke();
  c.fillStyle='#222'; c.beginPath(); c.arc(gx-9,gy-3,3,0,7); c.arc(gx+9,gy-3,3,0,7); c.fill(); cr('#c8453a',4); c.beginPath(); c.arc(gx,gy+6,10,0.2,Math.PI-0.2); c.stroke();
  // kid
  const kx=372, ky=200; cr('#222',6); c.beginPath(); c.arc(kx,ky,20,0,7); c.stroke(); c.beginPath(); c.moveTo(kx,ky+20); c.lineTo(kx,ky+80); c.moveTo(kx,ky+80); c.lineTo(kx-16,ky+120); c.moveTo(kx,ky+80); c.lineTo(kx+16,ky+120);
  c.moveTo(kx,ky+40); c.lineTo(kx-40,ky+54); c.moveTo(kx,ky+40); c.lineTo(kx+30,ky+20); c.stroke();
  c.fillStyle='#222'; c.beginPath(); c.arc(kx-7,ky-3,3,0,7); c.arc(kx+7,ky-3,3,0,7); c.fill(); cr('#c8453a',4); c.beginPath(); c.arc(kx,ky+4,8,0.2,Math.PI-0.2); c.stroke();
  c.fillStyle='#e0413a'; c.beginPath(); const hx=318, hy=128; c.moveTo(hx,hy+16); c.bezierCurveTo(hx-30,hy-8,hx-12,hy-28,hx,hy-10); c.bezierCurveTo(hx+12,hy-28,hx+30,hy-8,hx,hy+16); c.fill();
  c.fillStyle='#2a4fa8'; c.font='bold 42px "DejaVu Sans", sans-serif'; c.textAlign='center'; c.save(); c.translate(w/2-20,h-70); c.rotate(-0.04);
  const txt='Я і бабуся'; let xx=-c.measureText(txt).width/2; for(const ch of txt){ c.save(); c.translate(xx,Math.sin(xx*0.3)*4); c.rotate(Math.sin(xx)*0.08); c.textAlign='left'; c.fillText(ch==='Я'?'Я':ch,0,0); c.restore(); xx+=c.measureText(ch).width+2; } c.restore();
  c.fillStyle='rgba(240,225,170,0.85)'; for(const [x,y,r] of [[18,14,-0.4],[w-18,14,0.4]]){ c.save(); c.translate(x,y); c.rotate(r); c.fillRect(-34,-12,68,24); c.restore(); }
});
const drawing=new THREE.Mesh(new THREE.PlaneGeometry(0.72,0.54),S.toon('#ffffff',{map:drawTex})); drawing.position.set(DRAW[0],DRAW[1],DRAW[2]+0.02); S.add(drawing,{cast:false});

// pies on a plate
installProps(S,actors);
S.prop('plate',PIES[0],PIES[1],PIES[2],{s:2.3});
const pieMat=S.toon('#d08a3e'), PIE_POS=[[-0.1,0.02],[0.1,0.02],[0,-0.09],[-0.02,0.12],[0.15,-0.08]];
PIE_POS.forEach(([dx,dz],i)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),pieMat); m.scale.set(0.085,0.04,0.05); m.position.set(PIES[0]+dx,PIES[1]+0.07+(i===3?0.03:0),PIES[2]+dz); m.rotation.y=0.4*i; m.userData.noSolid=true; S.add(m); });
// the pie in grandma's hand (payoff)
const pie=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),pieMat); pie.scale.set(0.085,0.04,0.05); pie.visible=false; pie.userData.noSolid=true; S.add(pie);

// props in hands
actors[0].hold('keys',{hand:'L',from:-10,to:E.step0+8,depth:0.08});
actors[0].hold('phone',{hand:'R',from:-10,to:E.click+24,depth:0.08});

installCollisions(S, actors, i=>story.actors[i].pose, {z:[Z0,Z0]});

// ---------- camera ----------
const AI=S.actorInfo;
const meDoor=actorSubject(AI[0],X.X_IN,ZIN,{id:0}), meSw=actorSubject(AI[0],X.X_SW,Z0,{id:0}), meT=actorSubject(AI[0],X.X_T,Z0,{id:0}), meHug=actorSubject(AI[0],X.X_HUG,Z0,{id:0});
const gIn=actorSubject(AI[1],X.G_X,ZIN,{id:1}), gHug=actorSubject(AI[1],X.G_HUG,Z0,{id:1});
const drawS=pointSubject([DRAW[0],DRAW[1]-0.05,DRAW[2]],0.5), pieS=pointSubject([PIES[0],PIES[1]+0.06,PIES[2]],0.42);
const roomS=groupSubject(meSw,pointSubject([0.5,1.2,-3.3],0.6));
const cam=autoCamera([
  {at:0,          size:'MS',     subj:meDoor, first:'push', move:'push', az:12, label:'hook: the door opens'},
  {at:B.box,      size:'WS',     subj:meDoor, move:'drift', az:16, label:'memory: the button tin'},
  {at:B.door,     size:'MS',     subj:meSw,   move:'push',  az:20, label:'he steps in'},
  {at:E.click-1,  size:'MS',     subj:roomS,  move:'pull',  az:14, cut:'scene', label:'click: light'},
  {at:E.wall-2,   size:'INSERT', subj:drawS,  move:'push',  az:10, cut:'insert', label:'the drawing'},
  {at:E.pies-2,   size:'INSERT', subj:pieS,   move:'push',  az:18, label:'warm pies'},
  {at:B.wait,     size:'MCU',    subj:meT,    move:'push',  az:20, label:'someone was waiting'},
  {at:E.kOpen0+4, size:'WS',     subj:groupSubject(meT,gIn), move:'drift', az:12, label:'kitchen door'},
  {at:B.granny+8, size:'MS',     subj:gIn,    move:'push',  az:22, label:'grandma'},
  {at:E.shock,    size:'MCU',    subj:meT,    move:'push',  az:16, cut:'reaction', label:'he understands'},
  {at:E.run0+8,   size:'WS',     subj:groupSubject(meHug,gHug), move:'crane', az:20, el:12, label:'hug'},
  {at:B.payoff,   size:'MS',     subj:groupSubject(meHug,gHug), move:'push',  az:26, label:'«тепер житимеш?»'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));

// ---------- overlay ----------
const OV=document.createElement('canvas'); OV.width=S.W; OV.height=S.H; const g=OV.getContext('2d');
const DK=document.createElement('canvas'); DK.width=S.W; DK.height=S.H; const dk=DK.getContext('2d');
const SC=S.W/1080, INK='#211712', PAPER='#f6ead2';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const hash=(i,s=1)=>{ const x=Math.sin(i*127.1+s*311.7)*43758.5453; return x-Math.floor(x); };
function wobRect(c,x,y,w,h,r,f,seed){ const t=Math.floor(f/2.5), j=(k)=>(hash(k+seed*13,t)-0.5)*2.2*SC; c.beginPath();
  c.moveTo(x+r+j(1),y+j(2)); c.lineTo(x+w-r+j(3),y+j(4)); c.quadraticCurveTo(x+w,y,x+w+j(5),y+r); c.lineTo(x+w+j(6),y+h-r);
  c.quadraticCurveTo(x+w,y+h,x+w-r,y+h+j(7)); c.lineTo(x+r,y+h+j(8)); c.quadraticCurveTo(x,y+h,x+j(9),y+h-r); c.lineTo(x+j(10),y+r); c.quadraticCurveTo(x,y,x+r+j(1),y+j(2)); c.closePath(); }
function font(px,w=700,fam='"DejaVu Sans", sans-serif'){ g.font=`${w} ${Math.round(px)}px ${fam}`; }
function fitText(txt,maxW,px,w=700,fam){ font(px,w,fam); while(px>10&&g.measureText(txt).width>maxW){ px-=1; font(px,w,fam); } return px; }
const ANCH={me:null, hand:null, door:null, kdoor:null, win:null, spot:null, pies:null};

// darkness until the click (then a short flicker)
function darkAt(f){ if(f<E.click) return 1; const d=f-E.click; if(d<4) return 0; if(d<8) return 0.72; return 0; }
function torchTarget(f){ const a=[-2.05,0.55,-2.6], b=[-1.6,1.15,-3.45], c=SWITCH;
  if(f<E.step0) return [lerp(a[0],b[0],0.5+0.5*Math.sin(f*0.05)), lerp(a[1],b[1],0.5+0.5*Math.sin(f*0.04+1)), lerp(a[2],b[2],0.5)];
  const u=EASE.inOut(clamp((f-E.step0)/(E.reach-E.step0),0,1)); return [lerp(-1.82,c[0],u),lerp(0.85,c[1],u),lerp(-3.0,c[2],u)]; }
function hole(cx,cy,r,a){ const gr=dk.createRadialGradient(cx,cy,0,cx,cy,r); gr.addColorStop(0,`rgba(0,0,0,${a})`); gr.addColorStop(0.55,`rgba(0,0,0,${a*0.6})`); gr.addColorStop(1,'rgba(0,0,0,0)'); dk.fillStyle=gr; dk.beginPath(); dk.arc(cx,cy,r,0,7); dk.fill(); }
function drawDark(f){ const D=darkAt(f); if(D<=0) return;
  dk.globalCompositeOperation='source-over'; dk.clearRect(0,0,S.W,S.H); dk.fillStyle=`rgba(6,8,20,${0.84*D})`; dk.fillRect(0,0,S.W,S.H);
  dk.globalCompositeOperation='destination-out';
  const op=clamp((f-E.open0)/(E.open1-E.open0),0,1);
  if(ANCH.door) hole(ANCH.door[0],ANCH.door[1],S.W*0.42,0.8*op+0.15);
  if(ANCH.win) hole(ANCH.win[0],ANCH.win[1],S.W*0.16,0.35);
  const torchOn=f>=E.open0+6; if(torchOn&&ANCH.spot) hole(ANCH.spot[0],ANCH.spot[1],S.W*0.26,0.95);
  if(torchOn&&ANCH.hand) hole(ANCH.hand[0],ANCH.hand[1],S.W*0.07,0.8);
  if(torchOn&&ANCH.me) hole(ANCH.me[0],ANCH.me[1],S.W*0.34,0.55);
  dk.globalCompositeOperation='source-over';
  g.drawImage(DK,0,0);
  if(torchOn&&ANCH.hand&&ANCH.spot){ const [hx,hy]=ANCH.hand, [sx,sy]=ANCH.spot, ang=Math.atan2(sy-hy,sx-hx), L=Math.hypot(sx-hx,sy-hy), sp=S.W*0.17;
    g.save(); g.globalCompositeOperation='lighter'; const gr=g.createLinearGradient(hx,hy,sx,sy); gr.addColorStop(0,`rgba(255,244,210,${0.22*D})`); gr.addColorStop(1,'rgba(255,244,210,0)');
    g.fillStyle=gr; g.beginPath(); g.moveTo(hx,hy); g.lineTo(sx+Math.cos(ang+Math.PI/2)*sp,sy+Math.sin(ang+Math.PI/2)*sp); g.lineTo(sx-Math.cos(ang+Math.PI/2)*sp,sy-Math.sin(ang+Math.PI/2)*sp); g.closePath(); g.fill(); g.restore(); } }

// warm kitchen glow once its door is open
function drawKitchen(f){ if(f<E.kOpen0||!ANCH.kdoor) return; const a=clamp((f-E.kOpen0)/20,0,1)*(1-clamp((f-E.hug)/30,0,1)*0.6);
  g.save(); g.globalCompositeOperation='lighter'; const [x,y]=ANCH.kdoor, r=S.W*0.4; const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,`rgba(255,170,70,${0.34*a})`); gr.addColorStop(1,'rgba(255,170,70,0)');
  g.fillStyle=gr; g.fillRect(x-r,y-r,2*r,2*r); g.restore(); }

// steam over the pies
function drawSteam(f){ if(f<E.click+6||!ANCH.pies) return; const [x,y]=ANCH.pies, sc=ANCH.piesScale||1, a=clamp((f-E.click-6)/12,0,1)*0.75;
  g.save(); g.strokeStyle=`rgba(255,252,244,${a})`; g.lineCap='round'; g.lineWidth=Math.max(2,7*SC*sc);
  for(let k=0;k<3;k++){ const x0=x+(k-1)*55*SC*sc, ph=f*0.12+k*2.1; g.beginPath();
    for(let i=0;i<=14;i++){ const t=i/14, yy=y-t*170*SC*sc-((f*1.6+k*20)%30)*SC*sc*0.3, xx=x0+Math.sin(ph+t*5)*16*SC*sc*(0.4+t); i?g.lineTo(xx,yy):g.moveTo(xx,yy); }
    g.globalAlpha=1; g.stroke(); }
  g.restore(); }

// memory inserts: grandma's button tin, then the tag
function panelFrame(f,cx,cy,w,h,a,rot,seed){ g.translate(cx,cy); g.rotate(rot); g.globalAlpha=a;
  g.fillStyle='rgba(10,6,4,0.45)'; wobRect(g,-w/2+12*SC,-h/2+16*SC,w,h,18*SC,f,seed); g.fill();
  g.fillStyle='#f3e4c4'; wobRect(g,-w/2,-h/2,w,h,18*SC,f,seed+1); g.fill(); g.strokeStyle=INK; g.lineWidth=5*SC; g.stroke(); }
function drawKey(x,y,s,rot){ g.save(); g.translate(x,y); g.rotate(rot); g.scale(s,s); g.fillStyle='#d9a93a'; g.strokeStyle=INK; g.lineWidth=3;
  g.beginPath(); g.arc(0,0,26,0,7); g.fill(); g.stroke(); g.fillStyle='#f3e4c4'; g.beginPath(); g.arc(0,0,9,0,7); g.fill(); g.stroke();
  g.fillStyle='#d9a93a'; g.beginPath(); g.rect(24,-7,92,14); g.fill(); g.stroke(); g.beginPath(); g.rect(88,7,10,14); g.rect(104,7,10,20); g.fill(); g.stroke(); g.restore(); }
function drawTin(f,lt){ const W0=S.W*0.8, H0=S.W*0.62; const cx=S.W/2, cy=S.H*0.40, a=Math.min(EASE.out(clamp(lt/7,0,1)),1);
  g.save(); panelFrame(f,cx,cy,W0,H0,a,-0.025,40);
  // tin
  const tx=-W0*0.08, ty=H0*0.1, rx=W0*0.34, ry=H0*0.26;
  g.fillStyle='#2f5d8c'; g.beginPath(); g.ellipse(tx,ty+30*SC,rx,ry,0,0,7); g.fill(); g.strokeStyle=INK; g.lineWidth=5*SC; g.stroke();
  g.fillStyle='#3d78b0'; g.beginPath(); g.ellipse(tx,ty,rx,ry,0,0,7); g.fill(); g.stroke();
  g.fillStyle='#24476b'; g.beginPath(); g.ellipse(tx,ty,rx*0.88,ry*0.82,0,0,7); g.fill();
  const cols=['#e0413a','#f5c431','#ffffff','#4c9a3c','#8a4bb0','#e98a3a','#9ad0f0','#222'];
  for(let i=0;i<46;i++){ const ang=hash(i,3)*Math.PI*2, rr=Math.sqrt(hash(i,4)); const bx=tx+Math.cos(ang)*rx*0.8*rr, by=ty+Math.sin(ang)*ry*0.74*rr, br=(10+hash(i,5)*10)*SC;
    g.fillStyle=cols[i%cols.length]; g.beginPath(); g.arc(bx,by,br,0,7); g.fill(); g.strokeStyle=INK; g.lineWidth=2.2*SC; g.stroke();
    g.fillStyle=INK; for(const [ox,oy] of [[-0.3,-0.3],[0.3,-0.3],[-0.3,0.3],[0.3,0.3]]){ g.beginPath(); g.arc(bx+ox*br,by+oy*br,1.6*SC,0,7); g.fill(); } }
  // the lid leaning aside
  g.fillStyle='#3d78b0'; g.beginPath(); g.ellipse(W0*0.36,-H0*0.12,rx*0.32,ry*1.05,0.3,0,7); g.fill(); g.strokeStyle=INK; g.lineWidth=5*SC; g.stroke();
  // the key on top, glinting
  const kin=EASE.spring(clamp((lt-8)/12,0,1)); drawKey(tx-40*SC,ty-10*SC,1.25*SC*kin+0.001,-0.35);
  if(lt>14){ const tw=(Math.sin(lt*0.5)+1)/2; g.strokeStyle=`rgba(255,240,170,${0.9*tw})`; g.lineWidth=5*SC; const sx=tx-60*SC, sy=ty-40*SC;
    for(let k=0;k<4;k++){ const an=k*Math.PI/4; g.beginPath(); g.moveTo(sx+Math.cos(an)*12*SC,sy+Math.sin(an)*12*SC); g.lineTo(sx+Math.cos(an)*(30+16*tw)*SC,sy+Math.sin(an)*(30+16*tw)*SC); g.stroke(); } }
  g.fillStyle=INK; font(40*SC,700,'"DejaVu Serif", serif'); g.textAlign='left'; g.textBaseline='middle'; g.fillText('бабусина скринька',-W0/2+34*SC,-H0/2+42*SC);
  g.restore(); }
function drawTag(f,lt){ const W0=S.W*0.8, H0=S.W*0.62; const cx=S.W/2, cy=S.H*0.40, a=EASE.out(clamp(lt/6,0,1));
  g.save(); panelFrame(f,cx,cy,W0,H0,a,0.02,50);
  drawKey(-W0*0.36,-H0*0.2,1.3*SC,0.5);
  // string
  g.strokeStyle='#b3402f'; g.lineWidth=4*SC; g.beginPath(); g.moveTo(-W0*0.36+30*SC,-H0*0.2+20*SC); g.bezierCurveTo(-W0*0.25,-H0*0.05,-W0*0.24,-H0*0.2,-W0*0.15,-H0*0.12); g.stroke();
  // tag
  g.save(); g.translate(W0*0.08,H0*0.02); g.rotate(-0.07); const tw=W0*0.58, th=H0*0.66;
  g.fillStyle='#d9b77e'; g.beginPath(); g.moveTo(-tw/2+46*SC,-th/2); g.lineTo(tw/2,-th/2); g.lineTo(tw/2,th/2); g.lineTo(-tw/2+46*SC,th/2); g.lineTo(-tw/2,th/2-50*SC); g.lineTo(-tw/2,-th/2+50*SC); g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=5*SC; g.stroke();
  g.fillStyle='#f3e4c4'; g.beginPath(); g.arc(-tw/2+34*SC,0,13*SC,0,7); g.fill(); g.stroke();
  g.fillStyle=INK; g.textAlign='left'; g.textBaseline='middle'; const L=-tw/2+70*SC;
  let px=fitText('вул. Липова, 7',tw-100*SC,52*SC,700,'"DejaVu Serif", serif'); g.fillText('вул. Липова, 7',L,-th*0.3);
  font(px,700,'"DejaVu Serif", serif'); g.fillText('кв. 12',L,-th*0.1);
  const on=f-E.tagWord; if(on>=0){ const s=EASE.spring(clamp(on/10,0,1)); g.save(); g.translate(L+10*SC,th*0.2); g.rotate(-0.06); g.scale(s,s); g.fillStyle='#b3261e';
    const p2=fitText('«Онукові»',tw-110*SC,78*SC,900,'"DejaVu Serif", serif'); font(p2,900,'"DejaVu Serif", serif'); g.fillText('«Онукові»',0,0);
    const ww=g.measureText('«Онукові»').width; g.strokeStyle='#b3261e'; g.lineWidth=5*SC; g.beginPath(); g.moveTo(0,p2*0.62); g.quadraticCurveTo(ww/2,p2*0.8,ww,p2*0.55); g.stroke(); g.restore(); }
  g.restore();
  g.restore(); }
function drawInserts(f){ const f0=B.box-2, f1=B.door-1; if(f<f0||f>=f1) return; const out=clamp((f1-1-f)/5,0,1);
  g.save(); g.globalAlpha=out; g.fillStyle='rgba(8,6,14,0.45)'; g.fillRect(0,0,S.W,S.H); g.restore();
  g.save(); g.globalAlpha=out; if(f<B.tag-2) drawTin(f,f-f0); else drawTag(f,f-(B.tag-2)); g.restore(); }

// title ribbons
const TITLES=[
  {f0:4, f1:B.box-4, lines:['Я знайшов ключ від квартири,','де ніколи не жив']},
  {f0:W2('payoff','житимеш?')+14, f1:TOTAL+10, lines:['Подзвоніть сьогодні','своїй бабусі'], big:true},
];
function W2(id,w){ return Math.round(story.TL.word(id,w)); }
function drawTitles(f){ for(const t of TITLES){ if(f<t.f0||f>=t.f1) continue;
  const tin=clamp((f-t.f0)/9,0,1), tout=clamp((t.f1-1-f)/5,0,1), a=Math.min(EASE.out(tin),EASE.out(tout)); if(a<=0.01) continue;
  const fam='"DejaVu Serif", serif'; let px=(t.big?60:54)*SC; const maxW=S.W*0.86;
  for(const l of t.lines) px=Math.min(px,fitText(l,maxW-60*SC,px,700,fam)); font(px,700,fam);
  const lh=px*1.28, bw=Math.max(...t.lines.map(l=>g.measureText(l).width))+70*SC, bh=lh*t.lines.length+40*SC;
  const cx=S.W/2, cy=S.H*0.115+bh/2-(1-EASE.out(tin))*14*SC;
  g.save(); g.globalAlpha=a; g.translate(cx,cy); g.rotate(-0.012);
  g.fillStyle='rgba(20,12,10,0.3)'; wobRect(g,-bw/2+8*SC,-bh/2+10*SC,bw,bh,14*SC,f,70); g.fill();
  g.fillStyle=PAPER; wobRect(g,-bw/2,-bh/2,bw,bh,14*SC,f,71); g.fill(); g.strokeStyle=INK; g.lineWidth=4*SC; g.stroke();
  g.fillStyle=INK; g.textAlign='center'; g.textBaseline='middle'; t.lines.forEach((l,i)=>g.fillText(l,0,-bh/2+20*SC+lh*(i+0.5)));
  g.restore(); } }
function drawOverlay(f){ g.clearRect(0,0,S.W,S.H);
  drawSteam(f); drawKitchen(f); drawDark(f); drawInserts(f); drawTitles(f); return true; }
S.POST.setOverlay(OV,drawOverlay);

function applyLook(f){ const U=S.POST.mat.uniforms; if(!U.fbSepia) return; const ins=(f>=B.box-2&&f<B.door-1)?1:0;
  const lit=f>=E.click&&darkAt(f)<0.5; U.moodMul.value.set(...(lit?[1.04,0.95,0.84]:[0.8,0.85,1.0])); U.moodAdd.value.set(...(lit?[0.02,0.01,0]:[0,0,0.02]));
  S.hemi.color.set(lit?'#ffe0b0':'#8090c8'); S.hemi.groundColor.set(lit?'#7a5a40':'#3e3a48');
  U.fbSepia.value=0.12*ins; U.fbVig.value=f<E.click?0.5:0.24; U.fbGrain.value=f<E.click?0.32:0.12; }

const scr=p=>{ const q=S.project(p); return q[2]<1?q:null; };
const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;
window.META={collide:S.collide.summary(TOTAL,3,[Z0,Z0]), overlaps:S.collide.overlaps().slice(0,20), camPlan:cam.plan, camCuts:cam.cuts, camWarn:cam.warn, total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, events:E, setting:SETTING, actors:2, vo:T.source||null, placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing, sfx:[]};
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero);
  applyLook(f);
  ANCH.door=scr([DOOR.x,1.15,-3.9]); ANCH.kdoor=scr([KDOOR.x,1.1,-3.7]); ANCH.win=scr([-1.4,2.1,-3.46]); ANCH.spot=scr(torchTarget(f));
  ANCH.pies=scr([PIES[0],PIES[1]+0.12,PIES[2]]);
  if(ANCH.pies){ const q2=scr([PIES[0]+0.2,PIES[1]+0.12,PIES[2]]); ANCH.piesScale=q2?clamp(Math.abs(q2[0]-ANCH.pies[0])/(80*SC),0.4,1.0):1; }
  const qa=[];
  actors.forEach((a,i)=>{
    const st0=story.actors[i], s=st0.pose(f), R=rig(s.p,a.man.prop), e=st0.emo(f);
    const st={F:s.F, cx:R.hip[0], z:story.zOf[i](f)};
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,emptyFx(),R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,s.p,f);
    S.updateProps(f,i,st,R);
    if(i===0){ ANCH.hand=scr(S.cardW(st,f,R.handR)); ANCH.me=scr(S.cardW(st,f,R.chest)); }
    if(i===1){ const on=f>=E.pie; pie.visible=on; if(on){ const w=S.cardW(st,f,[R.handL[0]+0.04,R.handL[1]+0.03]), n=S.cardNormal(f); pie.position.set(w[0]+n[0]*0.06,w[1],w[2]+n[2]*0.06); pie.rotation.y=S.yawCard(f); } }
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
