// scene/king2/main.js — «Король епохи в тілі ноунейма», серія 2 «Корона з доставкою» (narrated, ElevenLabs voice, 57.3 s).
// Locations far apart on x: OFFICE courier hub (x -80) · HALLWAY (x -160) · STREET (x -260) · MUSEUM (custom, x -340).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { buildLocation } from '../../engine/locations.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, gesture, fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';

const S=createStage({setting:'empty', autoHaze:true, seed:2026});
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/king2/vo_timing.json',{seconds:57.3});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const PE=id=>Math.round(PH(id).end*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—…]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats ----------
const BYTV=WD('hook','битви'), DAY=PS('day'), STAS=PS('stas'), SOROK=WD('stas','сорок'), SHTR=WD('stas','штраф');
const MAP=PS('map'), EUR=PS('europe'), EVR=WD('europe','європи'), ORD=PS('order1'), DVOR=WD('order1','дворами'), BIKE=PS('bike'), OBOZ=WD('bike','обоз');
const PIZZA=PS('pizza'), GRAN=PS('granny'), LYC=WD('granny','лицар'), BOW=PS('bow'), CHAI=WD('bow','чайові'), PYR=WD('bow','пиріжок');
const FORTS=PS('forts'), SVIT=WD('forts','світлофори'), COUNT=PS('count'), DVA=WD('count','двадцять'), SHIST=WD('count','шістдесят'), REK=WD('count','рекорд');
const SHOCK=PS('shock'), YAK=WD('shock','як'), REPLY=PS('reply'), PERER=WD('reply','перерву');
const MUS=PS('museum'), POST=PS('poster'), MYR=WD('poster','мирослав'), FACE=PS('face'), SPR=WD('face','справжнє'), NEXT=PS('next');
const CUT={B:DAY-3, C:BIKE-3, D:PIZZA-3, E:FORTS-3, F:SHOCK-3, G:MUS-3};
const TAKES=[['A',0,CUT.B],['B',CUT.B,CUT.C],['C',CUT.C,CUT.D],['D',CUT.D,CUT.E],['E',CUT.E,CUT.F],['B',CUT.F,CUT.G],['G',CUT.G,TOTAL]];
const takeAt=f=>{ for(const t of TAKES) if(f>=t[1]&&f<t[2]) return t[0]; return 'G'; };

// ---------- locations ----------
const OF=-80, HW=-160, STX=-260, MU=-340;
function placeLoc(name,DX,setting=false){ const before=new Set(scene.children); if(setting) S.buildSetting(name); else buildLocation(S,name,S.built); for(const c of [...scene.children]) if(!before.has(c)) c.position.x+=DX; }
placeLoc('office',OF); placeLoc('hallway',HW); const aptDoor=S.built.aptDoor;
placeLoc('street',STX,true);

const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.parent){ o.parent.add(m); m.castShadow=true; m.receiveShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function cyl(rt,rb,h,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||20,1,!!o.open),mat(c)); m.position.set(x,y,z); if(o.parent){ o.parent.add(m); m.castShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function textTex(w,h,draw){ return ctex(w,h,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; draw(g,W,H); }); }
function plane(w,h,tex,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!!o.transparent,side:THREE.DoubleSide,fog:o.fog??true})); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; (o.parent||scene).add(m); return m; }
const sprite=(map,s=1)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false})); m.scale.set(s,s,1); m.layers.set(1); m.visible=false; scene.add(m); return m; };
function makeCrown(ghost){ const g=new THREE.Group(); const m=ghost?new THREE.MeshBasicMaterial({color:'#ffd65a',transparent:true,opacity:0.55,depthWrite:false}):toon('#e8b730',{emissive:'#3a2600'});
  const band=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.14,0.08,20,1,true),m); band.material.side=THREE.DoubleSide; g.add(band);
  for(let i=0;i<7;i++){ const a=i/7*Math.PI*2; const sp=new THREE.Mesh(new THREE.ConeGeometry(0.03,0.1,6),m); sp.position.set(Math.cos(a)*0.145,0.08,Math.sin(a)*0.145); g.add(sp);
    const gem=new THREE.Mesh(new THREE.SphereGeometry(0.016,8,6),ghost?m:toon(['#c8302a','#2f62c4','#3f8a5c'][i%3])); gem.position.set(Math.cos(a)*0.15,0.0,Math.sin(a)*0.15); g.add(gem); }
  if(!ghost) g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(g); g.visible=false; return g; }
const crown=makeCrown(false), ghost=makeCrown(true);
const glowT=ctex(128,128,g=>{ const gr=g.createRadialGradient(64,64,4,64,64,62); gr.addColorStop(0,'rgba(255,236,150,0.95)'); gr.addColorStop(0.5,'rgba(255,200,80,0.35)'); gr.addColorStop(1,'rgba(255,180,60,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const ghostGlow=sprite(glowT,0.6);


// ===== OFFICE: the battle map on the whiteboard =====
const MAPC=(()=>{ const cv=document.createElement('canvas'); cv.width=1024; cv.height=576; const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; return {cv,t,g:cv.getContext('2d'),key:''}; })();
function drawMap(mode,arrows){ const key=mode+arrows; if(MAPC.key===key) return; MAPC.key=key; const g=MAPC.g, W=1024, H=576;
  if(mode==='old'){ g.fillStyle='#e8d4a4'; g.fillRect(0,0,W,H); g.strokeStyle='#8a5a2a'; g.lineWidth=6; g.fillStyle='#c9b080';
    for(const [x,y,r] of [[300,250,170],[560,300,190],[780,220,130],[420,430,110]]){ g.beginPath(); for(let i=0;i<14;i++){ const a=i/14*Math.PI*2; const rr=r*(0.75+0.25*Math.sin(i*2.3+x)); g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*0.7); } g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle='#7a1f2b'; g.font='bold 54px DejaVu Serif'; g.textAlign='center'; g.fillText('ЄВРОПА · 1612',W/2,70); g.font='bold 40px DejaVu Serif'; g.fillText('♛',560,300);
  } else { g.fillStyle='#f4f1e6'; g.fillRect(0,0,W,H); g.strokeStyle='#c9c2b0'; g.lineWidth=26;
    for(let i=0;i<6;i++){ g.beginPath(); g.moveTo(0,60+i*95); g.lineTo(W,30+i*100); g.stroke(); g.beginPath(); g.moveTo(80+i*180,0); g.lineTo(40+i*190,H); g.stroke(); }
    g.strokeStyle='#e8b730'; g.lineWidth=40; g.beginPath(); g.moveTo(0,300); g.lineTo(W,250); g.stroke(); g.fillStyle='#8fbf6a'; g.fillRect(620,360,180,130); g.fillStyle='#211712'; g.font='bold 34px DejaVu Sans'; g.textAlign='center'; g.fillText('ПРОСПЕКТ',W/2,285); g.fillText('ПАРК',710,430); }
  if(arrows>0){ g.strokeStyle='#d23a2e'; g.fillStyle='#d23a2e'; g.lineWidth=14; const arr=(pts)=>{ g.beginPath(); g.moveTo(...pts[0]); for(const p of pts.slice(1)) g.lineTo(...p); g.stroke(); const [a,b]=pts.slice(-2); const ang=Math.atan2(b[1]-a[1],b[0]-a[0]); g.beginPath(); g.moveTo(b[0]+Math.cos(ang)*30,b[1]+Math.sin(ang)*30); g.lineTo(b[0]+Math.cos(ang+2.4)*30,b[1]+Math.sin(ang+2.4)*30); g.lineTo(b[0]+Math.cos(ang-2.4)*30,b[1]+Math.sin(ang-2.4)*30); g.fill(); };
    arr([[60,330],[500,300],[930,260]]); g.font='bold 36px DejaVu Sans'; g.textAlign='left'; g.fillText('КІННОТА',90,380);
    if(arrows>1){ g.strokeStyle='#2f62c4'; g.fillStyle='#2f62c4'; arr([[120,520],[300,470],[350,150],[620,120],[900,140]]); g.fillText('ОБІЗ',380,190); } }
  MAPC.t.needsUpdate=true; }
drawMap('city',0);
const mapPl=plane(2.1,1.18,MAPC.t,OF-1.4,1.88,-3.44); mapPl.scale.set(0.01,1,1);

// ===== HALLWAY: pizza and pirizhok =====
const pizza=new THREE.Group(); { const pt=textTex(256,256,(g,W,H)=>{ g.fillStyle='#e8d6b4'; g.fillRect(0,0,W,H); g.fillStyle='#c8302a'; g.font='bold 60px DejaVu Sans'; g.fillText('ПІЦА',W/2,H/2); });
  const b=new THREE.Mesh(new THREE.BoxGeometry(0.36,0.06,0.36),[toon('#d8c4a0'),toon('#d8c4a0'),toon('#ffffff',{map:pt}),toon('#d8c4a0'),toon('#d8c4a0'),toon('#d8c4a0')]); pizza.add(b); pizza.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(pizza); pizza.visible=false; }
const pyr=new THREE.Mesh(new THREE.SphereGeometry(0.06,12,8),toon('#c98a3a')); pyr.scale.set(1.5,0.7,0.9); scene.add(pyr); pyr.visible=false; S.L0.push(pyr);

// ===== STREET: traffic light =====
const tl=new THREE.Group(); { const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.05,2.4,8),toon('#33403a')); pole.position.y=1.2; tl.add(pole); const bx=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.6,0.18),toon('#2a2a2a')); bx.position.y=2.25; tl.add(bx);
  tl.userData.lamps=['#e8302a','#f2c230','#3fbf5a'].map((c,i)=>{ const l=new THREE.Mesh(new THREE.CircleGeometry(0.06,14),new THREE.MeshBasicMaterial({color:c})); l.position.set(0,2.43-i*0.18,0.095); tl.add(l); return l; });
  tl.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); tl.position.set(STX+1.9,0,-1.35); scene.add(tl); }

// ===== MUSEUM (x -340) =====
{ const pave=new THREE.Mesh(new THREE.PlaneGeometry(40,40),toon('#b9ad9c')); pave.rotation.x=-Math.PI/2; pave.position.x=MU; S.add(pave,{cast:false,recv:true});
  const wm=toon('#e9dfc8'); box(9,5.2,1.2,wm,MU,2.6,-5.4); for(let i=0;i<3;i++) box(6.4-i*0.4,0.18,0.9+i*0.3,'#d8ccb2',MU,0.09+i*0.18,-4.45+i*0.15+0.3);
  for(const x of [-2.6,-1.3,1.3,2.6]){ cyl(0.2,0.24,3.8,'#f3ecdc',MU+x,2.5,-4.45); cyl(0.3,0.3,0.18,'#d8ccb2',MU+x,0.63,-4.45); cyl(0.3,0.3,0.2,'#d8ccb2',MU+x,4.42,-4.45); }
  box(6.6,0.35,1.0,'#e2d6bc',MU,4.65,-4.5); const tri=new THREE.Shape(); tri.moveTo(-3.4,0); tri.lineTo(3.4,0); tri.lineTo(0,1.2); tri.closePath(); const pd=new THREE.Mesh(new THREE.ExtrudeGeometry(tri,{depth:0.6,bevelEnabled:false}),toon('#e9dfc8')); pd.position.set(MU,4.82,-4.95); S.add(pd);
  const nt=textTex(1024,160,(g,W,H)=>{ g.fillStyle='#e2d6bc'; g.fillRect(0,0,W,H); g.fillStyle='#5a3a22'; g.font='bold 96px DejaVu Serif'; g.fillText('МІСЬКИЙ МУЗЕЙ',W/2,H/2+6); }); plane(4.0,0.34,nt,MU,4.65,-3.99);
  box(1.3,2.3,0.1,'#5a3a22',MU,1.15+0.54,-4.82); S.lampPost(MU-3.6,-3.4); S.lampPost(MU+3.6,-3.4); S.pot(MU-2.6,1.2,1.1,'#b5563a'); S.pot(MU+2.8,1.5,1.0,'#b5563a'); }
const posT=textTex(600,860,(g,W,H)=>{ g.fillStyle='#1f2f4a'; g.fillRect(0,0,W,H); g.fillStyle='#e8b730'; g.font='bold 54px DejaVu Sans'; g.fillText('НОВА ВИСТАВКА',W/2,70);
  g.fillStyle='#f3e6c8'; g.fillRect(90,120,420,470); g.fillStyle='#7a1f2b'; g.fillRect(150,430,300,160); // portrait
  g.fillStyle='#6a4424'; for(let i=0;i<11;i++){ const a=Math.PI*(0.9+i*0.12); g.beginPath(); g.arc(300+Math.cos(a)*120,320+Math.sin(a)*110,42,0,7); g.fill(); }
  g.fillStyle='#efd2b0'; g.beginPath(); g.ellipse(300,320,105,118,0,0,7); g.fill(); g.strokeStyle=INK; g.lineWidth=7; g.stroke();
  g.fillStyle=INK; g.beginPath(); g.ellipse(262,305,12,16,0,0,7); g.ellipse(338,305,12,16,0,0,7); g.fill(); g.fillStyle='#5a3a22'; g.beginPath(); g.moveTo(240,372); g.quadraticCurveTo(300,340,360,372); g.quadraticCurveTo(300,360,240,372); g.lineWidth=14; g.strokeStyle='#5a3a22'; g.stroke();
  g.fillStyle='#e8b730'; g.beginPath(); g.moveTo(200,215); for(let i=0;i<=6;i++){ g.lineTo(200+i*33,i%2?190:150); } g.lineTo(400,215); g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=5; g.stroke();
  g.fillStyle='#e8b730'; g.font='bold 62px DejaVu Serif'; g.fillText('МИРОСЛАВ',W/2,670); g.fillText('ВЕЛИКИЙ',W/2,740); g.fillStyle='#f3e6c8'; g.font='bold 38px DejaVu Sans'; g.fillText('1571 — 1612',W/2,810); });
const poster=plane(0.95,1.36,posT,MU+1.95,1.55,-4.13);
// bicycle (follows Vitalik when riding / walking it)
const bike=new THREE.Group(); { const fm=toon('#2f62c4'), wm=toon('#211712');
  for(const s of [-1,1]){ const w=new THREE.Mesh(new THREE.TorusGeometry(0.28,0.03,8,24),wm); w.position.set(s*0.48,0.3,0); bike.add(w); const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.08,8),toon('#c9d3d8')); hub.rotation.x=Math.PI/2; hub.position.set(s*0.48,0.3,0); bike.add(hub); }
  const bar=(x0,y0,x1,y1)=>{ const L=Math.hypot(x1-x0,y1-y0); const m=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,L,6),fm); m.position.set((x0+x1)/2,(y0+y1)/2,0); m.rotation.z=Math.atan2(y1-y0,x1-x0)-Math.PI/2; bike.add(m); };
  bar(-0.48,0.3,-0.05,0.3); bar(-0.05,0.3,0.36,0.72); bar(-0.48,0.3,-0.15,0.72); bar(-0.15,0.72,0.36,0.72); bar(-0.05,0.3,-0.18,0.8); bar(0.36,0.72,0.48,0.3); bar(0.36,0.72,0.32,0.92);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.05,0.1),toon('#211712')); seat.position.set(-0.18,0.82,0); bike.add(seat); const hb=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.4,6),toon('#c9d3d8')); hb.rotation.x=Math.PI/2; hb.position.set(0.32,0.93,0); bike.add(hb);
  bike.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(bike); bike.visible=false; }
// the yellow backpack on Vitalik's back
const bag=new THREE.Group(); { const bt=textTex(256,256,(g,W,H)=>{ g.fillStyle='#f2c230'; g.fillRect(0,0,W,H); g.strokeStyle=INK; g.lineWidth=8; g.strokeRect(10,10,W-20,H-20); g.fillStyle=INK; g.font='bold 40px DejaVu Sans'; g.fillText('ДОСТАВКА',W/2,H/2); });
  const b=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.36,0.24),[toon('#e0b020'),toon('#e0b020'),toon('#f2c230'),toon('#e0b020'),toon('#ffffff',{map:bt}),toon('#e0b020')]); bag.add(b); bag.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(bag); }
const burstT=(txt,col='#d23a2e')=>textTex(1024,420,(g,W,H)=>{ g.fillStyle='#fff6d6'; g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, r=i%2?0.42:0.5; g.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*H*r*0.95); } g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=14; g.stroke();
  g.fillStyle=col; g.font='bold 130px DejaVu Sans'; g.lineWidth=10; g.strokeText(txt,W/2,H/2+6); g.fillText(txt,W/2,H/2+6); });
const burstGo=sprite(burstT('В АТАКУ!'),1), burstYak=sprite(burstT('ЯК?!'),1);

// ---------- actors ----------
const actors=await S.loadActors(['specs/vitalik.json','specs/stas.json','specs/babusya.json']);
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
const sitP=(i,F,x,seat,o={})=>M_(i,F,x,{hipY:seat+0.06,fl:[0.3,0,0],fr:[0.36,0,0],...o});


// 0 · Vitalik
const A0=armL(0);
const ride=(F,x0,x1,f0,f1,z,o={})=>f=>{ const u=clamp((f-f0)/Math.max(1,f1-f0),0,1), e=o.brake?1-Math.pow(1-u,2):u; const x=lerp(x0,x1,e), ph=(f-f0)*(o.brake?0.35*(1-u)+0.02:0.35);
  return mk(AA[0].P,F,{x,hipY:0.86,lean:0.32,tilt:-0.1,fl:[0.06+0.12*Math.cos(ph),0.3+0.12*Math.sin(ph),0],fr:[0.06-0.12*Math.cos(ph),0.3-0.12*Math.sin(ph),0],hl:[0.42,-A0*0.18],hr:[0.4,-A0*0.15]}); };
const RIDES=[]; // [f0,f1,F,z,x(f)] for the bike prop
const segRide=(f0,f1,F,z,x0,x1,o)=>{ RIDES.push({f0,f1,F,z,x0,x1,brake:!!(o&&o.brake)}); return {f0,f1,F,z,pose:ride(F,x0,x1,f0,f1,z,o)}; };
const trV=track([
  segRide(0,BYTV-6,1,-0.7,STX-1.0,STX+0.2,{brake:true}),
  {f0:BYTV-6,f1:CUT.B,F:1,z:-0.7,pose:seqp([[BYTV-6,ride(1,STX+0.2,STX+0.2,BYTV-6,CUT.B,-0.7,{brake:true})],[BYTV-2,f=>mk(AA[0].P,1,{x:STX+0.2,hipY:0.86,lean:0.05,tilt:-0.15,fl:[0.1,0.3,0],fr:[0.0,0.18,0],hl:[0.42,-A0*0.18],hr:[0.2,A0*0.8]})]])},
  {f0:CUT.B,f1:MAP-2,F:1,z:-2.0,pose:seqp([[CUT.B,W_(0,1,CUT.B,STAS-6,OF-2.3,OF-0.7,20)],[STAS-6,M_(0,1,OF-0.7,{tilt:0.1,hl:[-0.1,-A0*0.6],hr:[-0.08,-A0*0.55]})],[SHTR,G(0,'scared',1,OF-0.7,SHTR,MAP-2)]])},
  {f0:MAP-2,f1:CUT.C,F:-1,z:-2.6,pose:seqp([[MAP-2,M_(0,-1,OF-0.35,{lean:0.1,hl:[0.4,A0*0.4],hr:[0.38,A0*0.45]})],[MAP+20,M_(0,-1,OF-0.35,{tilt:-0.1,hl:[-0.1,-A0*0.55],hr:[0.1,-A0*0.4]})],[ORD,G(0,'point',-1,OF-0.35,ORD,ORD+40)],[DVOR-4,G(0,'point',-1,OF-0.35,DVOR-4,CUT.C)]])},
  {f0:CUT.C,f1:CUT.D,F:1,z:-0.75,pose:seqp([[CUT.C,M_(0,1,STX-0.85,{lean:0.02,hl:[0.35,-A0*0.25],hr:[0.33,-A0*0.3]})],[OBOZ,G(0,'shrug',1,STX-0.85,OBOZ,CUT.D)]])},
  {f0:CUT.D,f1:CUT.E,F:1,z:-2.6,pose:seqp([[CUT.D,W_(0,1,CUT.D,GRAN-4,HW-0.6,HW+0.75,20)],[GRAN-4,M_(0,1,HW+0.75,{hl:[0.3,-A0*0.3],hr:[0.32,-A0*0.28]})],[LYC,M_(0,1,HW+0.75,{tilt:-0.1,hl:[0.3,-A0*0.3],hr:[0.32,-A0*0.28]})],[BOW,M_(0,1,HW+0.75,{lean:0.7,tilt:0.35,sq:0.95,hl:[-0.15,-A0*0.6],hr:[0.25,-A0*0.4]})],[CHAI+4,M_(0,1,HW+0.75,{lean:0.05,hl:[-0.1,-A0*0.6],hr:[0.35,-A0*0.15]})],[PYR,G(0,'laugh',1,HW+0.75,PYR,CUT.E)]],9)},
  segRide(CUT.E,COUNT+10,1,-0.75,STX-1.5,STX+2.2),
  segRide(COUNT+10,CUT.F,-1,-0.95,STX+2.2,STX-0.6),
  {f0:CUT.F,f1:CUT.G,F:1,z:-2.0,pose:seqp([[CUT.F,M_(0,1,OF-0.7,{lean:-0.05,tilt:-0.15,hl:[-0.1,-A0*0.5],hr:[-0.12,-A0*0.45]})],[REPLY,G(0,'point',1,OF-0.7,REPLY,REPLY+30)],[REPLY+30,M_(0,1,OF-0.7,{lean:-0.1,tilt:-0.2,hl:[-0.15,-A0*0.4],hr:[-0.12,-A0*0.4]})]])},
  {f0:CUT.G,f1:TOTAL,F:1,z:-2.9,pose:seqp([[CUT.G,W_(0,1,CUT.G,POST+6,MU-2.2,MU+0.85,22,{lean:0.05})],[POST+6,M_(0,1,MU+0.85,{tilt:-0.15,hl:[0.25,-A0*0.4],hr:[0.25,-A0*0.45]})],[MYR,G(0,'scared',1,MU+0.85,MYR,MYR+20)],[FACE,M_(0,1,MU+0.85,{lean:0.15,tilt:-0.1,hl:[0.2,A0*0.5],hr:[0.25,A0*0.55]})],[SPR,G(0,'scared',1,MU+0.85,SPR,TOTAL)]])},
]);
// 1 · Stas
const A1=armL(1);
const trS=track([
  {f0:CUT.B,f1:CUT.C,F:-1,z:-1.85,pose:seqp([[CUT.B,M_(1,-1,OF+0.75,{lean:-0.05,hl:[0.2,-A1*0.5],hr:[0.25,-A1*0.4]})],[SOROK-4,G(1,'point',-1,OF+0.75,SOROK-4,SHTR)],[SHTR,G(1,'angry_stomp',-1,OF+0.75,SHTR,SHTR+24)],[MAP,M_(1,-1,OF+0.75,{tilt:0.15})],[EVR,G(1,'think',-1,OF+0.75,EVR,ORD)],[DVOR,G(1,'facepalm',-1,OF+0.75,DVOR,CUT.C)]])},
  {f0:CUT.F,f1:CUT.G,F:-1,z:-1.85,pose:seqp([[CUT.F,G(1,'scared',-1,OF+0.75,CUT.F,YAK+20)],[YAK+20,M_(1,-1,OF+0.75,{lean:-0.15,tilt:0.2,hl:[0.15,A1*0.4],hr:[0.2,A1*0.45]})],[PERER,G(1,'cry',-1,OF+0.75,PERER,CUT.G)]])},
]);
// 2 · babusya (appears in her doorway)
const A2=armL(2);
const trB=track([{f0:GRAN-2,f1:CUT.E,F:-1,z:-3.05,pose:seqp([[GRAN-2,M_(2,-1,HW+1.55,{})],[GRAN+6,G(2,'wave',-1,HW+1.55,GRAN+6,LYC)],[LYC,G(2,'laugh',-1,HW+1.55,LYC,CHAI)],[CHAI,M_(2,-1,HW+1.55,{lean:0.15,hl:[0.42,-A2*0.05],hr:[0.2,-A2*0.5]})],[PYR+10,M_(2,-1,HW+1.55,{tilt:0.15})]])}]);
const TRACK=[trV,trS,trB];
const EMO=[
  makeEmotionTrack([[0,'smug'],[BYTV,'joy'],[CUT.B,'neutral'],[SHTR,'surprise'],[MAP,'smug'],[ORD,'rage'],[DVOR+20,'smug'],[CUT.C,'smug'],[OBOZ,'sad'],[CUT.D,'neutral'],[LYC,'joy'],[CHAI,'surprise'],[PYR,'laugh'],[CUT.E,'smug'],[SVIT,'anger'],[COUNT,'joy'],[CUT.F,'smug'],[MUS,'neutral'],[MYR,'shock'],[FACE,'surprise'],[SPR,'shock']],[60,CUT.B+30,MAP+40,PIZZA+30,FORTS+30,CUT.F+30,MUS+30]),
  makeEmotionTrack([[0,'smug'],[SHTR,'anger'],[MAP,'neutral'],[EVR,'surprise'],[DVOR,'sad'],[CUT.F,'shock'],[PERER,'cry']],[CUT.B+40,MAP+30]),
  makeEmotionTrack([[0,'happy'],[LYC,'laugh'],[CHAI,'joy']],[GRAN+30]),
];
const env=T.lipsync&&T.lipsync.env||[];
const talkIn=(ranges)=>f=>{ for(const [a,b] of ranges) if(f>=a&&f<=b) return env[f]??0; return null; };
actors[0].man.setLife({talk:talkIn([[ORD,PE('order1')+2],[REPLY+20,PE('reply')+2]])});
actors[1].man.setLife({talk:talkIn([[SOROK-2,PE('stas')+2],[YAK-2,PE('shock')+2]])});
actors[2].man.setLife({talk:talkIn([[WD('granny','синку')-2,PE('granny')+2]])});
actors[0].man.setFaceFx(faceFx(fx('sparks',BYTV,BYTV+30),fx('sweat',SHTR,SHTR+30),fx('sparks',ORD,ORD+40),fx('question',OBOZ,CUT.D),fx('blush',LYC,CHAI),fx('hearts',PYR,PYR+40),fx('steam',SVIT,SVIT+30),fx('sparks',REK,CUT.F),fx('sparks',REPLY,REPLY+30),fx('exclamation',MYR,MYR+30),fx('sweat',SPR,TOTAL)));
actors[1].man.setFaceFx(faceFx(fx('red_face',SHTR,SHTR+24),fx('question',EVR,ORD),fx('exclamation',CUT.F,YAK+20),fx('sweat',YAK+20,CUT.G)));
actors[2].man.setFaceFx(faceFx(fx('hearts',LYC,CHAI+20)));

// ---------- comic overlays ----------
S.counter({from:2,to:2,f0:4,f1:CUT.B-2,label:'КОРОЛЬ ЕПОХИ В ТІЛІ НОУНЕЙМА',style:'badge',prefix:'серія ',pos:'top-center'});
S.counter({from:40,to:40,f0:SOROK,f1:MAP-2,label:'ПЛАН',style:'score',suffix:' замовлень',pos:'top-right'});
S.flashback(EUR,ORD,{sepia:0.6,vignette:0.6,grain:0.45,fade:6});
S.callout({target:[STX-0.85+0.15,0.7,-0.8],text:'кіннота',f0:BIKE,f1:OBOZ-2,dir:'tr'});
S.callout({target:[STX-0.85-0.35,0.45,-0.8],text:'обіз',f0:OBOZ,f1:CUT.D-2,dir:'bl'});
S.counter({from:5,to:5,f0:PIZZA+10,f1:GRAN-4,label:'ПОВЕРХ',style:'score',pos:'top-left'});
S.callout({target:[STX+1.9,2.3,-1.35],text:'ворожа гармата',f0:SVIT,f1:COUNT-2,dir:'auto'});
S.counter({from:0,to:20,f0:DVA-14,f1:DVA+8,label:'ЗАМОВЛЕНЬ',style:'score',pos:'top-right'});
S.counter({from:20,to:60,f0:DVA+9,f1:SHIST+6,label:'ЗАМОВЛЕНЬ',style:'score',pos:'top-right'});
S.counter({from:60,to:60,f0:REK,f1:CUT.G-2,label:'РЕКОРД СЛУЖБИ',style:'badge',pos:'top-right'});
S.counter({from:3,to:3,f0:NEXT-2,f1:TOTAL,label:'ДАЛІ БУДЕ',style:'badge',prefix:'серія ',pos:'top-center'});

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sHook=sub(0,STX-0.6,-0.7), sHook2=sub(0,STX+0.2,-0.7);
const sVo=sub(0,OF-0.7,-2.0), sS=sub(1,OF+0.75,-1.85), sVm=sub(0,OF-0.35,-2.6), P_map=pointSubject([OF-1.4,1.88,-3.44],1.2);
const sBike=sub(0,STX-0.85,-0.75), sVh=sub(0,HW+0.75,-2.6), sBab=sub(2,HW+1.55,-3.05), P_door=pointSubject([HW+1.55,1.1,-3.4],1.1);
const sR1=sub(0,STX-0.5,-0.75), sR2=sub(0,STX+1.2,-0.95), P_tl=pointSubject([STX+1.9,1.6,-1.35],1.0);
const sVm2=sub(0,MU+0.85,-2.9), P_post=pointSubject([MU+1.95,1.55,-4.13],0.9), sMuW=sub(0,MU-1.0,-2.9);
const cam=autoCamera([
  {at:0,size:'MS',subj:groupSubject(sHook,sHook2),first:'flyin',move:'push',az:26,label:'hook: the king on a bicycle'},
  {at:BYTV-8,size:'MS',subj:sHook2,move:'push',az:22,label:'with a battle plan'},
  {at:CUT.B,cut:true,size:'MS',subj:groupSubject(sVo,sS),move:'drift',az:22,label:'courier hub: manager Stas'},
  {at:SHTR,size:'MCU',subj:sS,move:'push',az:-20,label:'MCU «штраф»'},
  {at:MAP-2,size:'MS',subj:groupSubject(sVm,P_map),move:'push',az:20,label:'the city map'},
  {at:EUR+4,size:'INSERT',subj:P_map,move:'push',az:14,label:'INSERT map of Europe 1612'},
  {at:ORD,size:'MS',subj:groupSubject(sVm,P_map,sS),move:'arc',az:24,label:'«cavalry — the avenue!»'},
  {at:CUT.C,cut:true,size:'MS',subj:sBike,move:'push',az:24,label:'cut: cavalry = one bike'},
  {at:CUT.D,cut:true,size:'MS',subj:groupSubject(sVh,P_door),move:'drift',az:22,label:'cut: 5th floor, the door'},
  {at:GRAN+4,size:'MS',subj:groupSubject(sVh,sBab),move:'push',az:20,label:'granny: «like a knight!»'},
  {at:PYR-4,size:'MCU',subj:sVh,move:'push',az:24,label:'MCU tips = pirizhok'},
  {at:CUT.E,cut:true,size:'WS',subj:groupSubject(sR1,P_tl),move:'flyby',az:24,label:'cut: takes quarters like fortresses'},
  {at:COUNT+10,size:'WS',subj:groupSubject(sR2,sR1),move:'drift',az:-22,label:'20… 60 orders'},
  {at:CUT.F,cut:true,size:'MS',subj:groupSubject(sVo,sS),move:'push',az:24,label:'cut: Stas in shock'},
  {at:REPLY,size:'MCU',subj:sVo,move:'push',az:24,label:'MCU the king answers'},
  {at:CUT.G,cut:true,size:'WS',subj:groupSubject(sMuW,P_post),move:'drift',az:20,label:'cut: the last address — museum'},
  {at:MYR-6,size:'INSERT',subj:P_post,move:'push',az:14,label:'INSERT poster «Мирослав Великий»'},
  {at:FACE+6,size:'MS',subj:groupSubject(sVm2,P_post),move:'push',az:22,label:'his real face'},
  {at:SPR,size:'MCU',subj:sVm2,move:'push',az:20,label:'MCU «Справжнє»'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:SHTR,frames:8,amp:0.4}); impactShake(S,{at:YAK,frames:10,amp:0.5}); dutch(S,{from:SPR-4,to:TOTAL,deg:5});

// ---------- looks ----------
const LOOK={
  A:{fog:'#e6d9c2',near:12,far:70,hemi:1.9,sun:3.2,sunC:'#ffd49a',sky:true},
  B:{fog:'#e6e8ea',near:7,far:30,hemi:2.1,sun:1.6,sunC:'#f4f6ff',sky:false},
  C:{fog:'#e6d9c2',near:12,far:70,hemi:1.9,sun:3.2,sunC:'#ffd49a',sky:true},
  D:{fog:'#e3dccb',near:7,far:30,hemi:2.0,sun:1.4,sunC:'#fff0d8',sky:false},
  E:{fog:'#ead2b0',near:12,far:70,hemi:1.8,sun:3.0,sunC:'#ffc27a',sky:true},
  G:{fog:'#d8b892',near:12,far:60,hemi:1.5,sun:2.4,sunC:'#ff9a5a',sky:true},
};
let curLook=null;
function look(t){ if(curLook===t) return; curLook=t; const L=LOOK[t]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=L.sky; scene.background=new THREE.Color(L.fog); }

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const SFX=[
  {f:0,name:'whoosh',gain:-8},{f:8,name:'bell',gain:-10},{f:BYTV-4,name:'impact',gain:-8},
  {f:CUT.B-2,name:'whip',gain:-10},{f:SOROK,name:'paper',gain:-10},{f:SHTR,name:'impact',gain:-6},{f:MAP,name:'rustle',gain:-6},{f:EUR,name:'whoosh',gain:-10},{f:ORD,name:'swoosh',gain:-8},{f:DVOR,name:'swoosh',gain:-8},
  {f:CUT.C,name:'bell',gain:-10},{f:OBOZ+6,name:'boing',gain:-8},
  {f:CUT.D,name:'footsteps',gain:-12},{f:GRAN-6,name:'door',gain:-8},{f:LYC,name:'chuckle',gain:-12},{f:CHAI+4,name:'pop',gain:-8},{f:PYR,name:'laugh',gain:-12},
  {f:CUT.E,name:'whoosh',gain:-8},{f:CUT.E+6,name:'bell',gain:-12},{f:SVIT,name:'beep',gain:-6},{f:DVA,name:'ding',gain:-8},{f:SHIST,name:'ding',gain:-6},{f:REK,name:'bell',gain:-8},
  {f:CUT.F,name:'whip',gain:-10},{f:YAK,name:'gasp',gain:-6},{f:PERER,name:'chuckle',gain:-10},
  {f:CUT.G,name:'whoosh',gain:-10},{f:MYR,name:'impact',gain:-6},{f:SPR,name:'gasp',gain:-6},{f:NEXT,name:'bell',gain:-8},
];
const KEYF=[6,60,BYTV+10,STAS+20,SHTR+10,MAP+30,EUR+20,ORD+20,BIKE+20,OBOZ+10,PIZZA+30,LYC,PYR+10,FORTS+20,SVIT+10,COUNT+30,SHIST+10,SHOCK+10,REPLY+30,MUS+30,MYR+10,FACE+20,SPR+10,TOTAL-6];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map((t,i)=>[t[0]+i,t[1]])),setting:'custom',actors:actors.length,vo:'scene/king2/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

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
    H[i]={L:S.cardW(st,f,R.handL),R:S.cardW(st,f,R.handR),head:S.cardW(st,f,R.head),chest:S.cardW(st,f,[R.hip[0],R.hip[1]+0.22]),hip:S.cardW(st,f,R.hip),st,rg:R};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  const n=S.cardNormal(f), nAng=Math.atan2(n[0],n[2]);
  const atHand=(o,h,off=0.12,dy=0)=>o.position.set(h[0]+n[0]*off,h[1]+dy,h[2]+n[2]*off);
  const mid=(i,off=0.14,dy=0)=>[(H[i].L[0]+H[i].R[0])/2+n[0]*off,(H[i].L[1]+H[i].R[1])/2+dy,(H[i].L[2]+H[i].R[2])/2+n[2]*off];
  // bicycle under Vitalik while riding / parked beside him
  bike.visible=false;
  const rd=RIDES.find(r=>f>=r.f0&&f<r.f1)||((tk==='A'&&f>=BYTV-6)?{F:1,z:-0.7}:null);
  if(rd&&H[0]){ bike.visible=true; bike.position.set(H[0].hip[0],0,rd.z-0.04); bike.rotation.set(0,rd.F>0?0:Math.PI,0); bike.children.forEach(c=>{ if(c.geometry&&c.geometry.type==='TorusGeometry') c.rotation.z=-f*0.25; }); }
  if(tk==='C'){ bike.visible=true; bike.position.set(STX-0.35,0,-0.82); bike.rotation.set(0,0,0); }
  if(tk==='G'&&H[0]){ bike.visible=true; bike.position.set(H[0].hip[0]-0.35,0,-3.2); bike.rotation.set(0,0,0); }
  // yellow backpack on his back
  bag.visible=!!H[0]; if(H[0]){ const c=H[0].chest; bag.position.set(c[0]-n[0]*0.16,c[1]+0.02,c[2]-n[2]*0.16); bag.rotation.set(0,nAng,0); }
  // map unrolls on the whiteboard; Europe in the flashback; arrows on the orders
  mapPl.scale.x=tk==='B'?(f>=MAP?Math.max(0.01,sstep(MAP,MAP+16,f)):0.01):0.01; mapPl.visible=mapPl.scale.x>0.02;
  drawMap(f>=EUR&&f<ORD?'old':'city', f>=DVOR?2:f>=ORD+6?1:0);
  // apartment door opens for granny
  if(aptDoor) aptDoor.setOpen(tk==='D'?sstep(GRAN-8,GRAN+4,f):0);
  pizza.visible=false; pyr.visible=false;
  if(tk==='D'&&H[0]){ if(f<CHAI){ pizza.visible=true; const p=f<BOW?mid(0,0.16,0.02):mid(0,0.16,0.02); if(f>=LYC+6&&H[2]){ const k=sstep(LYC+6,LYC+20,f), q=mid(2,0.16,0.02); p[0]=lerp(p[0],q[0],k); p[1]=lerp(p[1],q[1],k); p[2]=lerp(p[2],q[2],k); } pizza.position.set(...p); pizza.rotation.set(0,nAng,0); pizza.visible=f<BOW+6; }
    if(f>=CHAI&&H[2]){ pyr.visible=true; const from=[H[2].L[0]+n[0]*0.12,H[2].L[1],H[2].L[2]+n[2]*0.12], to=[H[0].R[0]+n[0]*0.12,H[0].R[1]+0.03,H[0].R[2]+n[2]*0.12]; const k=sstep(CHAI+4,CHAI+16,f); pyr.position.set(lerp(from[0],to[0],k),lerp(from[1],to[1],k)+0.12*Math.sin(Math.PI*k),lerp(from[2],to[2],k)); } }
  // traffic light: red when it's an «enemy cannon», green as he passes
  tl.userData.lamps.forEach((l,i)=>{ const red=f<SVIT+40; l.material.color.set(i===0?(red?'#ff3a2a':'#4a2020'):i===2?(red?'#1f3a26':'#4aff6a'):'#4a4020'); });
  // poster reveal glow
  [burstGo,burstYak].forEach(b=>b.visible=false);
  const shout=(spr,p,f0,f1,s=0.34)=>{ if(f<f0||f>f1) return; const k=sstep(f0,f0+5,f)*(1-sstep(f1-5,f1,f)); spr.visible=k>0.01; const sc=(s+0.04*Math.sin((f-f0)*0.7))*k; spr.scale.set(sc*1.6,sc*0.66,1); spr.position.set(...p); };
  const headTop=(i,dy)=>[H[i].head[0]+n[0]*0.02,H[i].head[1]+dy,H[i].head[2]+n[2]*0.02];
  if(tk==='B'&&H[0]&&f<CUT.C) shout(burstGo,headTop(0,0.55),ORD,ORD+26,0.36);
  if(tk==='B'&&H[1]&&f>=CUT.F) shout(burstYak,headTop(1,0.55),YAK-2,YAK+26,0.36);
  // ghost crown over Vitalik in the hook and at the poster
  ghost.visible=false; ghostGlow.visible=false;
  if(H[0]&&((tk==='A')||(tk==='G'&&f>=FACE))){ const p=headTop(0,AA[0].P.HR+0.1+0.015*Math.sin(f*0.15)); ghost.visible=true; ghost.position.set(...p); ghost.rotation.y=f*0.04; ghost.scale.setScalar(0.75); ghostGlow.visible=true; ghostGlow.position.set(...p); const gs=0.32+0.04*Math.sin(f*0.3); ghostGlow.scale.set(gs,gs,1); }
  crown.visible=false;
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
