// scene/king5/main.js — «Король епохи в тілі ноунейма», серія 5 (фінал) «Почесне місце» (narrated, ElevenLabs voice, 59.4 s).
// Locations far apart on x: MUSEUM exterior (x 0, day + evening) · MUSEUM hall = the old throne hall (x -100; also the 1612 flashback).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, gesture, fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';

const S=createStage({setting:'empty', autoHaze:true, seed:1612});
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/king5/vo_timing.json',{seconds:59.4});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const PE=id=>Math.round(PH(id).end*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—…]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats ----------
const PALAC=WD('hook','палацу'), KVYT=WD('hook','квитком'), MUS=PS('museum'), VYST=WD('museum','виставка'), KORONA=WD('museum','корона'), PORT=WD('museum','портрет');
const GUIDE=PS('guide'), MUD=WD('guide','мудрим'), NOD=PS('nod'), NIS=WD('nod','ніс'), NOBODY=PS('nobody'), KLAN=WD('nobody','кланяється'), VASHA=WD('nobody','ваша');
const SEAT=PS('seat'), TABL=WD('seat','табличка'), POCH=WD('seat','почесний'), DIR=PS('director'), VRYAT=WD('director','врятували'), PORODY=WD('director','породи');
const HALL=PS('hall'), OLYA=WD('hall','оля'), BAB=WD('hall','бабусі'), STAS=WD('hall','стас'), SHTR=WD('hall','штрафу');
const LOOKP=PS('look'), KOR2=WD('look','корону'), CHOT=WD('look','чотириста'), TRON=WD('look','трон'), PALAC2=WD('look','палац'), ARMIA=WD('look','армія');
const TRUTH=PS('truth'), KLYCH=WD('truth','кличуть'), END=PS('end'), KOROL=WD('end','король'), PISH=WD('end','пішки'), KIN=WD('end','кінець');
const CUT={B:KORONA-3, U:CHOT-3, C:TRUTH-3, E:KOROL-3};
const TAKES=[['A',0,CUT.B],['B',CUT.B,CUT.U],['U',CUT.U,CUT.C],['C',CUT.C,CUT.E],['E',CUT.E,TOTAL]];
const takeAt=f=>{ for(const t of TAKES) if(f>=t[1]&&f<t[2]) return t[0]; return 'E'; };

// ---------- helpers ----------
const EX=0, HL=-100;
const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.parent){ o.parent.add(m); m.castShadow=true; m.receiveShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function cyl(rt,rb,h,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||20,1,!!o.open),mat(c)); m.position.set(x,y,z); if(o.parent){ o.parent.add(m); m.castShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function textTex(w,h,draw){ return ctex(w,h,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; draw(g,W,H); }); }
function plane(w,h,tex,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!!o.transparent,side:THREE.DoubleSide,fog:o.fog??true})); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; (o.parent||scene).add(m); return m; }
const sprite=(map,s=1)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false})); m.scale.set(s,s,1); m.layers.set(1); m.visible=false; scene.add(m); return m; };
const grp=()=>{ const g=new THREE.Group(); scene.add(g); return g; };
const shadowAll=g=>g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; S.L0.push(o); } });
function makeCrown(ghost){ const g=new THREE.Group(); const m=ghost?new THREE.MeshBasicMaterial({color:'#ffd65a',transparent:true,opacity:0.55,depthWrite:false}):toon('#e8b730',{emissive:'#3a2600'});
  const band=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.14,0.08,20,1,true),m); band.material.side=THREE.DoubleSide; g.add(band);
  for(let i=0;i<7;i++){ const a=i/7*Math.PI*2; const sp=new THREE.Mesh(new THREE.ConeGeometry(0.03,0.1,6),m); sp.position.set(Math.cos(a)*0.145,0.08,Math.sin(a)*0.145); g.add(sp);
    const gem=new THREE.Mesh(new THREE.SphereGeometry(0.016,8,6),ghost?m:toon(['#c8302a','#2f62c4','#3f8a5c'][i%3])); gem.position.set(Math.cos(a)*0.15,0.0,Math.sin(a)*0.15); g.add(gem); }
  if(!ghost) g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(g); g.visible=false; return g; }
const crown=makeCrown(false), ghost=makeCrown(true), caseCrown=makeCrown(false);
const glowT=ctex(128,128,g=>{ const gr=g.createRadialGradient(64,64,4,64,64,62); gr.addColorStop(0,'rgba(255,236,150,0.95)'); gr.addColorStop(0.5,'rgba(255,200,80,0.35)'); gr.addColorStop(1,'rgba(255,180,60,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const ghostGlow=sprite(glowT,0.6);
const portraitDraw=(g,W,H,frame=true)=>{ if(frame){ g.fillStyle='#c79a2e'; g.fillRect(0,0,W,H); g.fillStyle='#8a6a1e'; g.fillRect(18,18,W-36,H-36); }
  g.fillStyle='#3a2a2a'; g.fillRect(34,34,W-68,H-68); g.fillStyle='#7a1f2b'; g.fillRect(W*0.2,H*0.62,W*0.6,H*0.32);
  const cx=W/2, cy=H*0.42, r=W*0.2;
  g.fillStyle='#6a4424'; for(let i=0;i<11;i++){ const a=Math.PI*(0.9+i*0.12); g.beginPath(); g.arc(cx+Math.cos(a)*r*1.15,cy+Math.sin(a)*r*1.05,r*0.4,0,7); g.fill(); }
  g.fillStyle='#efd2b0'; g.beginPath(); g.ellipse(cx,cy,r,r*1.12,0,0,7); g.fill(); g.strokeStyle=INK; g.lineWidth=6; g.stroke();
  g.fillStyle=INK; g.beginPath(); g.ellipse(cx-r*0.36,cy-r*0.14,r*0.11,r*0.15,0,0,7); g.ellipse(cx+r*0.36,cy-r*0.14,r*0.11,r*0.15,0,0,7); g.fill();
  g.fillStyle='#d8a888'; g.beginPath(); g.ellipse(cx,cy+r*0.15,r*0.2,r*0.32,0,0,7); g.fill(); g.stroke();   // the very noble nose
  g.strokeStyle='#5a3a22'; g.lineWidth=12; g.beginPath(); g.moveTo(cx-r*0.55,cy+r*0.55); g.quadraticCurveTo(cx,cy+r*0.3,cx+r*0.55,cy+r*0.55); g.stroke();
  g.fillStyle='#e8b730'; g.beginPath(); g.moveTo(cx-r*0.95,cy-r*0.9); for(let i=0;i<=6;i++){ g.lineTo(cx-r*0.95+i*r*0.316,cy-r*(i%2?1.12:1.42)); } g.lineTo(cx+r*0.95,cy-r*0.9); g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=5; g.stroke(); };

// ===== MUSEUM exterior (x 0) =====
{ const pave=new THREE.Mesh(new THREE.PlaneGeometry(40,40),toon('#b9ad9c')); pave.rotation.x=-Math.PI/2; pave.position.x=EX; S.add(pave,{cast:false,recv:true});
  const wm=toon('#e9dfc8'); box(9,5.2,1.2,wm,EX,2.6,-5.4); for(let i=0;i<3;i++) box(6.4-i*0.4,0.18,0.9+i*0.3,'#d8ccb2',EX,0.09+i*0.18,-4.45+i*0.15+0.3);
  for(const x of [-2.6,-1.3,1.3,2.6]){ cyl(0.2,0.24,3.8,'#f3ecdc',EX+x,2.5,-4.45); cyl(0.3,0.3,0.18,'#d8ccb2',EX+x,0.63,-4.45); cyl(0.3,0.3,0.2,'#d8ccb2',EX+x,4.42,-4.45); }
  box(6.6,0.35,1.0,'#e2d6bc',EX,4.65,-4.5); const tri=new THREE.Shape(); tri.moveTo(-3.4,0); tri.lineTo(3.4,0); tri.lineTo(0,1.2); tri.closePath(); const pd=new THREE.Mesh(new THREE.ExtrudeGeometry(tri,{depth:0.6,bevelEnabled:false}),toon('#e9dfc8')); pd.position.set(EX,4.82,-4.95); S.add(pd);
  const nt=textTex(1024,160,(g,W,H)=>{ g.fillStyle='#e2d6bc'; g.fillRect(0,0,W,H); g.fillStyle='#5a3a22'; g.font='bold 96px DejaVu Serif'; g.fillText('МІСЬКИЙ МУЗЕЙ',W/2,H/2+6); }); plane(4.0,0.34,nt,EX,4.65,-3.99);
  box(1.3,2.3,0.1,'#5a3a22',EX,1.15+0.54,-4.82); S.lampPost(EX-3.6,-3.4); S.lampPost(EX+3.6,-3.4); S.pot(EX-2.6,1.2,1.1,'#b5563a'); S.pot(EX+2.8,1.5,1.0,'#b5563a');
  const banT=textTex(400,900,(g,W,H)=>{ g.fillStyle='#1f2f4a'; g.fillRect(0,0,W,H); g.save(); g.translate(30,120); portraitDraw(g,340,420,false); g.restore(); g.fillStyle='#e8b730'; g.font='bold 52px DejaVu Serif'; g.fillText('МИРОСЛАВ',W/2,640); g.fillText('ВЕЛИКИЙ',W/2,705); g.fillStyle='#f3e6c8'; g.font='bold 34px DejaVu Sans'; g.fillText('ВІДКРИТТЯ',W/2,790); g.fillText('ВИСТАВКИ',W/2,835); g.fillStyle='#e8b730'; g.font='bold 40px DejaVu Sans'; g.fillText('СЬОГОДНІ',W/2,60); });
  for(const x of [-1.95,1.95]) plane(0.8,1.8,banT,EX+x,2.7,-4.18);
  // ticket kiosk
  box(1.0,2.0,0.8,'#7a1f2b',EX+2.6,1.0,-2.7); box(1.1,0.1,0.9,'#e8b730',EX+2.6,2.05,-2.7); box(0.6,0.5,0.02,'#2a2a32',EX+2.6,1.25,-2.29);
  const kasT=textTex(400,120,(g,W,H)=>{ g.fillStyle='#e8b730'; g.fillRect(0,0,W,H); g.fillStyle='#211712'; g.font='bold 80px DejaVu Sans'; g.fillText('КАСА',W/2,H/2+4); }); plane(0.8,0.24,kasT,EX+2.6,1.78,-2.28);
  S.skyline?.(10,-22); S.foregroundClumps?.({xs:[EX-2.4,EX+3.4],z:1.0,s:0.8,h:0.3}); }
const eveLamp=new THREE.PointLight('#ffcf8a',0,9,1.4); eveLamp.position.set(EX+0.5,2.8,-1.0); scene.add(eveLamp);

// ===== HALL = the old throne hall (x -100) =====
const museumOnly=[], pastOnly=[];
{ const TH=HL;
  const stone=ctex(512,512,(g,W,H)=>{ for(let y=0;y<8;y++) for(let x=0;x<8;x++){ g.fillStyle=(x+y)%2?'#cbbd9f':'#b8a888'; g.fillRect(x*64,y*64,64,64); } g.strokeStyle='rgba(60,45,30,0.4)'; g.lineWidth=3; for(let i=0;i<=8;i++){ g.beginPath(); g.moveTo(i*64,0); g.lineTo(i*64,H); g.stroke(); g.beginPath(); g.moveTo(0,i*64); g.lineTo(W,i*64); g.stroke(); } });
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(40,40),toon('#ffffff',{map:stone})); fl.rotation.x=-Math.PI/2; fl.position.x=TH; S.add(fl,{cast:false,recv:true});
  const wallT=ctex(512,512,(g,W,H)=>{ g.fillStyle='#8a2a30'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(232,183,48,0.35)'; g.lineWidth=4; for(let y=0;y<H;y+=64) for(let x=(y/64%2)*32;x<W;x+=64){ g.beginPath(); g.moveTo(x,y+16); g.lineTo(x+12,y+32); g.lineTo(x,y+48); g.lineTo(x-12,y+32); g.closePath(); g.stroke(); } });
  const wl=toon('#ffffff',{map:wallT});
  box(14,5,0.2,wl,TH,2.5,-3.9); box(0.2,5,10,wl,TH-5.2,2.5,1); box(0.2,5,10,wl,TH+5.2,2.5,1); box(10.6,0.15,10.5,'#5a2a1e',TH,4.6,1,{cast:false});
  for(const x of [-2.6,2.6,-4.4,4.4]){ cyl(0.2,0.24,4.5,'#e6d3a0',TH+x,2.25,-3.3); cyl(0.3,0.3,0.2,'#c79a2e',TH+x,0.1,-3.3); cyl(0.3,0.3,0.2,'#c79a2e',TH+x,4.45,-3.3); }
  const banT=textTex(256,640,(g,W,H)=>{ g.fillStyle='#e8b730'; g.fillRect(0,0,W,H); g.fillStyle='#7a1f2b'; g.fillRect(14,14,W-28,H-60); g.fillStyle='#e8b730'; g.font='bold 150px DejaVu Sans'; g.fillText('М',W/2,H*0.38); g.beginPath(); g.moveTo(14,H-46); g.lineTo(W/2,H-4); g.lineTo(W-14,H-46); g.fill(); });
  plane(0.8,2.0,banT,TH+1.5,2.75,-3.78); pastOnly.push(plane(0.8,2.0,banT,TH-1.5,2.75,-3.78));
  box(3.2,0.2,1.8,'#7a1f2b',TH,0.1,-2.6); box(3.4,0.04,2.0,'#e8b730',TH,0.005,-2.6,{cast:false});
  box(1.0,0.02,8,'#a8262c',TH,0.012,1.0,{cast:false});
  box(0.9,0.12,0.6,'#c79a2e',TH,0.66,-2.7); box(0.9,1.6,0.14,'#c79a2e',TH,1.2,-3.0); box(0.7,1.3,0.05,'#a8262c',TH,1.15,-2.92);
  for(const s of [-1,1]){ box(0.1,0.5,0.25,'#c79a2e',TH+s*0.45,0.45,-2.88); box(0.12,0.1,0.27,'#e8b730',TH+s*0.45,0.74,-2.88); cyl(0.07,0.07,0.16,'#e8b730',TH+s*0.42,2.08,-3.0); }
  cyl(0.12,0.12,0.12,'#e8b730',TH,2.12,-3.0);
  S.pot(TH-3.2,1.2,1.1,'#c79a2e'); S.pot(TH+3.3,1.4,1.0,'#c79a2e');
  // museum-time additions: portrait, rope barrier, glass case, label, chairs
  const portT=textTex(512,680,(g,W,H)=>portraitDraw(g,W,H)); museumOnly.push(plane(1.25,1.66,portT,TH-1.5,2.45,-3.77));
  const posts=grp(); for(const x of [-1.7,0,1.7]){ cyl(0.03,0.03,0.85,'#c79a2e',x,0.43,-1.45,{parent:posts,seg:8}); cyl(0.12,0.14,0.04,'#c79a2e',x,0.02,-1.45,{parent:posts}); cyl(0.05,0.05,0.06,'#c79a2e',x,0.88,-1.45,{parent:posts}); }
  for(const s of [-1,1]){ const r=new THREE.Mesh(new THREE.TorusGeometry(0.85,0.022,6,20,Math.PI),toon('#a8262c')); r.rotation.z=Math.PI; r.scale.y=0.25; r.position.set(s*0.85,0.85,-1.45); posts.add(r); }
  posts.position.x=TH; shadowAll(posts); museumOnly.push(posts);
  const cs=grp(); box(0.55,1.0,0.55,'#e9dfc8',0,0.5,0,{parent:cs}); box(0.6,0.05,0.6,'#c79a2e',0,1.02,0,{parent:cs});
  const glass=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.5,0.55),new THREE.MeshBasicMaterial({color:'#cfe8f0',transparent:true,opacity:0.22,depthWrite:false})); glass.position.y=1.3; cs.add(glass);
  const ge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.55,0.5,0.55)),new THREE.LineBasicMaterial({color:'#e8f6fa'})); ge.position.y=1.3; cs.add(ge);
  const lblT=textTex(300,120,(g,W,H)=>{ g.fillStyle='#f6efe2'; g.fillRect(0,0,W,H); g.fillStyle='#211712'; g.font='bold 34px DejaVu Serif'; g.fillText('Корона',W/2,40); g.font='28px DejaVu Serif'; g.fillText('Мирослава, 1590',W/2,84); });
  plane(0.34,0.14,lblT,0,0.8,0.281,{parent:cs});
  cs.position.set(TH+3.4,0,-1.9); shadowAll(cs); museumOnly.push(cs);
}
const CASEP=[HL+3.4,1.2,-1.9];
const chairs=[];
const CHX=[HL+0.4,HL+1.1,HL+1.8,HL+2.5,HL+3.2].map(x=>x-0.75), CHZ=-1.05;
const plaqueT=textTex(512,200,(g,W,H)=>{ g.fillStyle='#e8b730'; g.fillRect(0,0,W,H); g.fillStyle='#fbf3df'; g.fillRect(10,10,W-20,H-20); g.fillStyle='#7a1f2b'; g.font='bold 46px DejaVu Serif'; g.fillText('ПОЧЕСНИЙ ГІСТЬ',W/2,62); g.fillStyle='#211712'; g.font='bold 44px DejaVu Sans'; g.fillText('Віталик, кур\'єр',W/2,138); });
let plaque;
CHX.forEach((x,k)=>{ const c=grp(); box(0.44,0.06,0.42,'#a8262c',0,0.45,0,{parent:c}); box(0.44,0.55,0.05,'#c79a2e',0,0.75,-0.21,{parent:c}); for(const sx of [-0.19,0.19]) for(const sz of [-0.18,0.18]) box(0.035,0.45,0.035,'#5a3a22',sx,0.22,sz,{parent:c});
  if(k===0){ plaque=plane(0.36,0.14,plaqueT,0,0.9,-0.18,{parent:c}); } c.position.set(x,0,CHZ-0.12); shadowAll(c); chairs.push(c); });
const ticket=new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.08),new THREE.MeshBasicMaterial({map:textTex(256,128,(g,W,H)=>{ g.fillStyle='#f2c230'; g.fillRect(0,0,W,H); g.fillStyle='#211712'; g.font='bold 40px DejaVu Sans'; g.fillText('КВИТОК',W/2,44); g.font='bold 36px DejaVu Sans'; g.fillText('80 ₴',W/2,94); }),side:THREE.DoubleSide})); ticket.visible=false; scene.add(ticket);
const halberd=new THREE.Group(); { const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,2.1,8),toon('#6b4428')); halberd.add(pole);
  const bl=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.16,0.02),toon('#c9d3d8')); bl.position.set(0.1,0.9,0); halberd.add(bl); const tip=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.2,8),toon('#c9d3d8')); tip.position.y=1.15; halberd.add(tip);
  shadowAll(halberd); scene.add(halberd); halberd.visible=false; }
const violin=new THREE.Group(); { const body=new THREE.Mesh(new THREE.SphereGeometry(0.09,12,10),toon('#a8501e')); body.scale.set(1.6,1,0.35); violin.add(body); const neck=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.025,0.02),toon('#3a2418')); neck.position.set(0.22,0,0); violin.add(neck); violin.scale.setScalar(0.72); shadowAll(violin); scene.add(violin); violin.visible=false; }
const burstT=(txt,col='#d23a2e',fs=130)=>textTex(1024,420,(g,W,H)=>{ g.fillStyle='#fff6d6'; g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, r=i%2?0.42:0.5; g.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*H*r*0.95); } g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=14; g.stroke();
  g.fillStyle=col; g.font='bold '+fs+'px DejaVu Sans'; g.lineWidth=10; g.strokeText(txt,W/2,H/2+6); g.fillText(txt,W/2,H/2+6); });
const burstVel=sprite(burstT('ВАША ВЕЛИЧНОСТЕ!','#7a1f2b',78),1), burstEnd=sprite(burstT('КІНЕЦЬ','#7a1f2b',150),1);
const crickT=textTex(512,160,(g,W,H)=>{ g.fillStyle='#211712'; g.font='italic bold 64px DejaVu Sans'; g.fillText('…тиша…',W/2,H/2); }); const crick=sprite(crickT,0.6);
const conf=[]; for(let i=0;i<40;i++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(0.05,0.03),new THREE.MeshBasicMaterial({color:['#e8b730','#c8302a','#f6efe2','#2f62c4'][i%4],side:THREE.DoubleSide})); m.visible=false; scene.add(m); conf.push(m); }

// ---------- actors ----------
const actors=await S.loadActors(['specs/vitalik.json','specs/ekskursovod.json','specs/dyrektorka.json','specs/skrypalka.json','specs/babusya.json','specs/podruha.json','specs/stas.json','specs/perekhozha.json','specs/perekhozhyi.json','specs/miroslav.json','specs/dvoryanyn.json','specs/dama.json','specs/varta.json']);
const AA=actors.map(a=>({P:a.man.prop,M:a.man.spec.motion}));
const armL=i=>AA[i].P.LUA+AA[i].P.LLA;
function mixPose(a,b,t){ const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; if(Array.isArray(vb)) o[k]=vb.map((v,j)=>typeof v==='number'?lerp(va[j]??v,v,t):v); else if(typeof vb==='number') o[k]=lerp(va,vb,t); else o[k]=t<0.5?va:vb; } return o; }
const seqp=(list,bl=7)=>f=>{ let i=0; while(i+1<list.length&&f>=list[i+1][0]) i++; const cur=list[i][1](f); if(i>0&&f<list[i][0]+bl){ return mixPose(list[i-1][1](f),cur,sstep(list[i][0],list[i][0]+bl,f)); } return cur; };
function track(segs){ return f=>{ for(const s of segs){ if(f>=s.f0&&f<s.f1) return {F:s.F,z:s.z,p:s.pose(f)}; } return null; }; }
const G=(i,name,F,x,f0,f1,o)=>gesture(name,AA[i].P,AA[i].M,F,x,f0,f1,o);
const M_=(i,F,x,o={})=>()=>mk(AA[i].P,F,{x,...o});
const W_=(i,F,f0,f1,x0,x1,T=20,o={})=>walker(AA[i].P,AA[i].M,f0,f1,F*x0,F*x1,T,o);
const sitP=(i,F,x,seat,o={})=>M_(i,F,x,{hipY:seat+0.06,fl:[0.3,0,0],fr:[0.36,0,0],...o});
const A=actors.map((_,i)=>armL(i));
const clap=(i,F,x,o={})=>f=>mk(AA[i].P,F,{x,tilt:-0.1,hl:[0.22+0.05*Math.sin(f*0.9),-A[i]*0.05],hr:[0.24-0.05*Math.sin(f*0.9),-A[i]*0.02],...o});
const clapSit=(i,F,x,o={})=>f=>mk(AA[i].P,F,{x,hipY:0.51,fl:[0.3,0,0],fr:[0.36,0,0],hl:[0.22+0.05*Math.sin(f*0.9),-A[i]*0.05],hr:[0.24-0.05*Math.sin(f*0.9),-A[i]*0.02],...o});

// 0 · Vitalik
const VG=HL+0.5, VS=CHX[0];
const trV=track([
  {f0:0,f1:CUT.B,F:1,z:-1.3,pose:seqp([[0,W_(0,1,0,PALAC+10,EX+0.9,EX+1.6,26)],[PALAC+10,M_(0,1,EX+1.6,{hl:[0.1,-A[0]*0.6],hr:[0.28,-A[0]*0.1]})],[KVYT,M_(0,1,EX+1.6,{tilt:-0.1,hl:[0.1,-A[0]*0.6],hr:[0.25,A[0]*0.15]})]])},
  {f0:CUT.B,f1:SEAT,F:-1,z:-1.15,pose:seqp([[CUT.B,W_(0,-1,CUT.B,PORT,HL+2.8,VG,26)],[PORT,M_(0,-1,VG,{tilt:-0.15})],[KYVP(),G(0,'bow',-1,VG,KYVP(),NIS)],[NIS,G(0,'facepalm',-1,VG,NIS,NOBODY)],[NOBODY,G(0,'wave',-1,VG,NOBODY,KLAN)],[KLAN,M_(0,-1,VG,{})],[VASHA-4,G(0,'cheer',-1,VG,VASHA-4,SEAT)]])},
  {f0:SEAT,f1:CUT.U,F:-1,z:-0.85,pose:seqp([[SEAT,W_(0,-1,SEAT,TABL+6,VG,VS+0.5,20)],[TABL+6,M_(0,-1,VS+0.5,{tilt:0.2,lean:0.12})],[POCH+10,G(0,'scared',-1,VS+0.5,POCH+10,DIR)],[DIR,sitP(0,-1,VS,0.45,{hl:[0.18,-A[0]*0.4],hr:[0.2,-A[0]*0.35]})],[PORODY,sitP(0,-1,VS,0.45,{tilt:-0.1,hl:[0.18,-A[0]*0.4],hr:[0.2,-A[0]*0.35]})],[KOR2-10,sitP(0,-1,VS,0.45,{tilt:0.15,hl:[0.18,-A[0]*0.4],hr:[0.2,-A[0]*0.35]})]])},
  {f0:CUT.C,f1:CUT.E,F:-1,z:-1.15,pose:seqp([[CUT.C,sitP(0,-1,VS,0.45,{tilt:-0.1,hl:[0.18,-A[0]*0.4],hr:[0.2,-A[0]*0.35]})],[KLYCH-12,M_(0,-1,VS-0.1,{tilt:-0.1})],[KLYCH+8,G(0,'bow',-1,VS-0.1,KLYCH+8,END)],[END,M_(0,1,VS-0.1,{tilt:0.15})]])},
  {f0:CUT.E,f1:TOTAL,F:1,z:-1.1,pose:seqp([[CUT.E,W_(0,1,CUT.E,KIN+10,EX-1.2,EX+1.4,24,{lean:0.04})],[KIN+10,G(0,'wave',1,EX+1.4,KIN+10,TOTAL)]])},
]);
function KYVP(){ return WD('nod','киває'); }
// 1 · guide (B), 2 · director (B, C)
const GX=HL-1.9;
const trG=track([{f0:CUT.B,f1:SEAT,F:1,z:-1.4,pose:seqp([[CUT.B,M_(1,1,GX,{hl:[0.1,-A[1]*0.6],hr:[0.2,A[1]*0.55]})],[GUIDE,G(1,'point',1,GX,GUIDE,MUD+10)],[MUD+10,M_(1,1,GX,{tilt:-0.15,hl:[0.1,-A[1]*0.6],hr:[0.3,A[1]*0.3]})],[NOBODY,M_(1,-1,GX,{hl:[0.1,-A[1]*0.6],hr:[0.2,A[1]*0.55]})]])}]);
const DX=HL-1.3;
const trD=track([{f0:SEAT,f1:CUT.U,F:1,z:-1.6,pose:seqp([[SEAT,W_(2,1,SEAT,TABL+10,HL-2.4,DX,22)],[TABL+10,M_(2,1,DX,{})],[VRYAT,G(2,'point',1,DX,VRYAT,PORODY)],[PORODY,G(2,'bow',1,DX,PORODY,HALL)],[HALL,M_(2,1,DX,{tilt:0.1})]])},
  {f0:CUT.C,f1:CUT.E,F:1,z:-1.6,pose:clap(2,1,DX)}]);
// 3..6 · friends seated in the first row (from SEAT), 7,8 · visitors (B)
const friend=(i,k,extra=[])=>track([{f0:SEAT,f1:CUT.U,F:-1,z:CHZ,pose:seqp([[SEAT,sitP(i,-1,CHX[k],0.45,{hl:[0.18,-A[i]*0.4],hr:[0.2,-A[i]*0.35]})],...extra])},
  {f0:CUT.C,f1:CUT.E,F:-1,z:CHZ,pose:seqp([[CUT.C,clapSit(i,-1,CHX[k])],[KLYCH-12,clap(i,-1,CHX[k]-0.05)]])}]);
const trO=friend(3,1,[[OLYA-4,sitP(3,-1,CHX[1],0.45,{tilt:0.25,hl:[0.28,A[3]*0.62],hr:[0.2,A[3]*0.3]})]]);
const trB=friend(4,2,[[BAB,G(4,'wave',-1,CHX[2],BAB,BAB+30)],[BAB+30,sitP(4,-1,CHX[2],0.45,{})]]);
const trP=friend(5,3,[[BAB+6,G(5,'wave',-1,CHX[3],BAB+6,BAB+36)],[BAB+36,sitP(5,-1,CHX[3],0.45,{})]]);
const trS=friend(6,4,[[STAS,sitP(6,-1,CHX[4],0.45,{tilt:-0.1,hl:[0.25,A[6]*0.2],hr:[0.2,-A[6]*0.35]})],[SHTR,G(6,'shrug',-1,CHX[4],SHTR,LOOKP)]]);
const trV1=track([{f0:CUT.B,f1:SEAT,F:-1,z:-1.25,pose:seqp([[CUT.B,M_(7,-1,HL-0.9,{tilt:-0.15})],[NOBODY+6,W_(7,1,NOBODY+6,SEAT,HL-0.9,HL+3.0,18)]])}]);
const trV2=track([{f0:CUT.B,f1:SEAT,F:-1,z:-1.35,pose:seqp([[CUT.B,M_(8,-1,HL-0.25,{tilt:-0.2,hl:[0.1,-A[8]*0.6],hr:[0.1,-A[8]*0.6]})],[KLAN,W_(8,-1,KLAN,SEAT,HL-0.25,HL-3.6,18)]])}]);
// 9..12 · flashback 1612
const throne=(o={})=>sitP(9,1,HL-0.05,0.72,{fl:[0.3,0.2,0],fr:[0.38,0.2,0],...o});
const trK=track([{f0:CUT.U,f1:CUT.C,F:1,z:-2.62,pose:seqp([[CUT.U,throne({hl:[0.22,-A[9]*0.25],hr:[0.25,-A[9]*0.2]})],[TRON,throne({lean:-0.08,hl:[0.22,-A[9]*0.25],hr:[0.4,A[9]*0.3]})]])}]);
const trCo=track([{f0:CUT.U,f1:CUT.C,F:-1,z:-1.6,pose:seqp([[CUT.U,M_(10,-1,HL+1.1,{})],[PALAC2-6,G(10,'bow',-1,HL+1.1,PALAC2-6,CUT.C)]])}]);
const trDa=track([{f0:CUT.U,f1:CUT.C,F:1,z:-1.7,pose:seqp([[CUT.U,M_(11,1,HL-1.1,{})],[PALAC2,G(11,'bow',1,HL-1.1,PALAC2,CUT.C)]])}]);
const guardP=M_(12,-1,HL+2.0,{hr:[0.18,-A[12]*0.1],hl:[0.1,-A[12]*0.6]});
const trGu=track([{f0:CUT.U,f1:CUT.C,F:-1,z:-2.0,pose:guardP}]);
const TRACK=[trV,trG,trD,trO,trB,trP,trS,trV1,trV2,trK,trCo,trDa,trGu];
const EMO=[
  makeEmotionTrack([[0,'smug'],[KVYT,'happy'],[CUT.B,'surprise'],[KORONA,'joy'],[PORT,'smug'],[KYVP(),'smug'],[NIS,'anger'],[NOBODY,'happy'],[KLAN,'sad'],[VASHA,'sad'],[TABL,'surprise'],[POCH,'shock'],[DIR,'happy'],[PORODY,'joy'],[KOR2,'sad'],[CUT.C,'happy'],[KLYCH,'joy'],[END,'smug'],[CUT.E,'happy']],[40,MUS+60,GUIDE+40,SEAT+40,HALL+30,TRUTH+40,PISH]),
  makeEmotionTrack([[0,'happy'],[MUD,'joy']],[GUIDE+30]),
  makeEmotionTrack([[0,'happy'],[VRYAT,'joy']],[DIR+40]),
  makeEmotionTrack([[0,'happy'],[OLYA,'joy']],[HALL+20]),
  makeEmotionTrack([[0,'happy'],[BAB,'joy']],[HALL+30]),
  makeEmotionTrack([[0,'happy'],[BAB,'laugh']],[HALL+40]),
  makeEmotionTrack([[0,'neutral'],[SHTR,'smug'],[CUT.C,'happy']],[HALL+50]),
  makeEmotionTrack([[0,'neutral']],[GUIDE+20]),
  makeEmotionTrack([[0,'neutral'],[KLAN,'neutral']],[GUIDE+30]),
  makeEmotionTrack([[0,'smug'],[TRON,'happy']],[CHOT+20]),
  makeEmotionTrack([[0,'happy']],[CHOT+30]),
  makeEmotionTrack([[0,'happy']],[CHOT+40]),
  makeEmotionTrack([[0,'neutral'],[ARMIA,'anger']],[CHOT+20]),
];
const env=T.lipsync&&T.lipsync.env||[];
actors[0].man.setFaceFx(faceFx(fx('sparks',PALAC,PALAC+30),fx('hearts',KORONA,PORT),fx('steam',NIS,NOBODY),fx('sweat',KLAN,SEAT),fx('exclamation',POCH,POCH+30),fx('blush',VRYAT,HALL),fx('hearts',KLYCH,END)));
actors[2].man.setFaceFx(faceFx(fx('hearts',PORODY,HALL)));

// ---------- comic overlays ----------
S.counter({from:5,to:5,f0:4,f1:KVYT-4,label:'КОРОЛЬ ЕПОХИ В ТІЛІ НОУНЕЙМА',style:'badge',prefix:'серія ',pos:'top-center'});
S.counter({from:80,to:80,f0:KVYT-2,f1:VYST-4,label:'КВИТОК',style:'score',suffix:' ₴',pos:'top-right'});
S.callout({target:CASEP,text:'корона',f0:KORONA,f1:PORT-2,dir:'tl'});
S.callout({target:[HL-1.5,2.45,-3.7],text:'портрет',f0:PORT,f1:GUIDE+20,dir:'tr'});
S.thoughtBubble(actors[0],{text:'ніс не мій!',icon:'question',f0:NIS,f1:NOBODY,side:'left'});
S.counter({from:0,to:0,f0:NOBODY,f1:SEAT-4,label:'ВПІЗНАЛИ',style:'score',pos:'top-right'});
S.flashback(CUT.U,CUT.C,{sepia:0.6,vignette:0.6,grain:0.45,fade:6});
S.callout({target:[HL,1.7,-2.9],text:'трон',f0:TRON,f1:CUT.C-2,dir:'tr'});
S.callout({target:[HL-2.6,3.2,-3.3],text:'палац',f0:PALAC2,f1:CUT.C-2,dir:'tl'});
S.callout({target:[HL+2.0,1.5,-2.0],text:'армія',f0:ARMIA,f1:CUT.C-2,dir:'tr'});
S.counter({from:1612,to:2026,f0:CHOT,f1:TRON-4,label:'РОКИ',style:'badge',pos:'top-center'});

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sVa=sub(0,EX+1.3,-1.3), P_kasa=pointSubject([EX+2.6,1.3,-2.4],0.9);
const sVb=sub(0,VG,-1.15), sG=sub(1,GX,-1.4), sX1=sub(7,HL-0.9,-1.25), sX2=sub(8,HL-0.25,-1.35), P_case=pointSubject(CASEP,0.55), P_port=pointSubject([HL-1.5,2.3,-3.7],1.2);
const sVs=sub(0,VS,CHZ), sD=sub(2,DX,-1.6), sO=sub(3,CHX[1],CHZ), sB=sub(4,CHX[2],CHZ), sP=sub(5,CHX[3],CHZ), sS=sub(6,CHX[4],CHZ), P_plq=pointSubject([CHX[0],0.9,CHZ-0.3],0.35);
const sK=sub(9,HL,-2.62), sCo=sub(10,HL+1.1,-1.6), sDa=sub(11,HL-1.1,-1.7), sGu=sub(12,HL+2.0,-2.0);
const sVe=sub(0,EX+0.6,-1.1);
const cam=autoCamera([
  {at:0,size:'MS',subj:sVa,move:'push',az:24,k:1.7,label:'hook: the king returns to his palace'},
  {at:PALAC+4,size:'MS',subj:groupSubject(sVa,P_kasa),move:'arc',az:-20,k:1.7,label:'…with a ticket'},
  {at:VYST-4,size:'WS',subj:groupSubject(sVa,pointSubject([EX+1.95,2.7,-4.18],1.0)),move:'pull',az:18,k:1.7,label:'the exhibition banner'},
  {at:CUT.B,cut:true,size:'MS',subj:groupSubject(sub(0,HL+2.1,-1.15),P_case),move:'push',az:-18,k:1.7,label:'cut: the crown behind glass'},
  {at:PORT-2,size:'MS',subj:groupSubject(sG,P_port),move:'push',az:20,k:1.7,label:'the portrait'},
  {at:MUD,size:'MS',subj:groupSubject(sG,sX1,sX2),move:'arc',az:22,k:1.7,label:'«wise, generous, brave»'},
  {at:KYVP()-2,size:'MCU',subj:sVb,move:'push',az:-18,k:1.7,label:'Vitalik nods; not his nose'},
  {at:NOBODY,size:'MS',subj:groupSubject(sX2,sVb),move:'arc',az:24,k:1.7,label:'nobody recognises him'},
  {at:VASHA-6,size:'MCU',subj:sVb,move:'push',az:18,k:1.7,label:'«Your Majesty!» — silence'},
  {at:SEAT,size:'MS',subj:groupSubject(sVs,P_plq),move:'push',az:-22,k:1.7,label:'first row: a plaque'},
  {at:POCH-4,size:'INSERT',subj:P_plq,move:'push',az:-12,k:1.7,label:'INSERT «honorary guest — Vitalik, courier»'},
  {at:DIR,size:'MS',subj:groupSubject(sD,sVs),move:'arc',az:22,k:1.7,label:'the director explains'},
  {at:VRYAT+6,size:'MCU',subj:sD,move:'push',az:-18,k:1.7,label:'«you saved the park»'},
  {at:PORODY-6,size:'MCU',subj:sVs,move:'push',az:18,k:1.7,label:'«same breed»'},
  {at:HALL,size:'MS',subj:groupSubject(sO,sB,sP),move:'drift',az:24,k:1.7,label:'the hall: Olya, grannies'},
  {at:STAS-6,size:'MS',subj:groupSubject(sP,sS),move:'push',az:-20,k:1.7,label:'even Stas, without a fine'},
  {at:LOOKP,size:'MCU',subj:sVs,move:'arc',az:20,k:1.7,label:'he looks at the crown'},
  {at:CUT.U,cut:true,size:'WS',subj:groupSubject(sDa,sK,sCo),move:'drift',az:22,k:1.7,label:'flash: throne, palace, army'},
  {at:PALAC2-4,size:'MS',subj:groupSubject(sK,sCo),move:'push',az:-20,k:1.7,label:'palace'},
  {at:ARMIA-6,size:'MS',subj:groupSubject(sCo,sGu),move:'arc',az:24,k:1.7,label:'army'},
  {at:CUT.C,cut:true,size:'MS',subj:groupSubject(sD,sVs),move:'push',az:22,k:1.7,label:'cut: applause'},
  {at:KLYCH-14,size:'MS',subj:groupSubject(sVs,sO,sB),move:'arc',az:-22,k:1.7,label:'called to the first row'},
  {at:KLYCH+16,size:'MCU',subj:sVs,move:'push',az:18,k:1.7,label:'his face'},
  {at:END-4,size:'INSERT',subj:P_case,move:'push',az:-14,k:1.7,label:'INSERT the crown stays behind glass'},
  {at:CUT.E,cut:true,size:'MS',subj:sVe,move:'drift',az:22,k:1.7,label:'cut: evening, he walks home'},
  {at:PISH,size:'WS',subj:groupSubject(sVe,sub(0,EX+1.4,-1.1)),move:'pull',az:-18,k:1.7,label:'on foot. The end'},
  {at:KIN,size:'MS',subj:sub(0,EX+1.4,-1.1),move:'arc',az:20,k:1.7,label:'THE END'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:POCH,frames:8,amp:0.4}); dutch(S,{from:CHOT-3,to:TRUTH-3,deg:5});

// ---------- looks ----------
const D0={fog:'#'+scene.fog.color.getHexString(),hemi:S.hemi.intensity,sun:S.sun.intensity,sunC:'#'+S.sun.color.getHexString()};
const LOOK={
  A:{fog:D0.fog,near:14,far:70,hemi:D0.hemi,sun:D0.sun,sunC:D0.sunC,sky:true},
  B:{fog:'#e9dcc4',near:9,far:36,hemi:D0.hemi*1.05,sun:D0.sun*0.8,sunC:'#ffe2b8',sky:false,bg:'#e9dcc4'},
  C:{fog:'#e9dcc4',near:9,far:36,hemi:D0.hemi*1.05,sun:D0.sun*0.8,sunC:'#ffe2b8',sky:false,bg:'#e9dcc4'},
  U:{fog:'#e9d3a6',near:8,far:34,hemi:2.1,sun:2.6,sunC:'#ffd49a',sky:false},
  E:{fog:'#d8a88a',near:12,far:60,hemi:D0.hemi*0.7,sun:D0.sun*0.6,sunC:'#ff9a5a',sky:true,lamp:2.0},
};
let curLook=null;
function look(t){ if(curLook===t) return; curLook=t; const L=LOOK[t]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=L.sky; eveLamp.intensity=L.lamp||0;
  scene.background=L.sky?null:new THREE.Color(L.bg||L.fog); museumOnly.forEach(o=>o.visible=t!=='U'); pastOnly.forEach(o=>o.visible=t==='U'); }

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const SFX=[
  {f:2,name:'whoosh',gain:-10},{f:PALAC,name:'bell',gain:-10},{f:KVYT,name:'paper',gain:-8},{f:CUT.B,name:'whoosh',gain:-10},{f:KORONA,name:'ding',gain:-8},{f:PORT,name:'pop',gain:-10},
  {f:MUD,name:'chuckle',gain:-16},{f:NIS,name:'boing',gain:-8},{f:NOBODY+6,name:'footsteps',gain:-12},{f:KLAN,name:'footsteps',gain:-12},{f:VASHA+20,name:'gasp',gain:-14},
  {f:TABL,name:'ding',gain:-8},{f:POCH,name:'impact',gain:-8},{f:VRYAT,name:'chuckle',gain:-14},{f:PORODY,name:'bell',gain:-10},{f:OLYA,name:'pop',gain:-10},{f:BAB,name:'laugh',gain:-14},{f:SHTR,name:'boing',gain:-10},
  {f:CUT.U,name:'whoosh',gain:-10},{f:TRON,name:'pop',gain:-10},{f:PALAC2,name:'pop',gain:-10},{f:ARMIA,name:'pop',gain:-10},{f:CUT.C,name:'whip',gain:-10},{f:KLYCH,name:'laugh',gain:-12},
  {f:END,name:'ding',gain:-8},{f:CUT.E,name:'whoosh',gain:-10},{f:PISH,name:'footsteps',gain:-12},{f:KIN,name:'bell',gain:-6},
];
const KEYF=[6,KVYT+10,VYST+20,KORONA+10,PORT+20,MUD+10,NIS+10,KLAN+10,VASHA+16,TABL+10,POCH+16,VRYAT+16,PORODY+6,OLYA+10,STAS+10,KOR2+10,TRON+10,ARMIA+10,KLYCH+10,END+10,PISH+6,TOTAL-6];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map((t,i)=>[t[0]+i,t[1]])),setting:'custom',actors:actors.length,vo:'scene/king5/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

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
  // ticket
  chairs.forEach(c=>c.visible=(tk==='B'&&f>=SEAT-20)||tk==='C');
  ticket.visible=false; if(tk==='A'&&H[0]&&f>=KVYT){ ticket.visible=true; atHand(ticket,H[0].R,0.12,0.05); ticket.rotation.set(0,nAng,0.2); }
  // the crown in its case; the king's crown in the flashback
  caseCrown.visible=tk==='B'||tk==='C'; caseCrown.position.set(CASEP[0],1.12,CASEP[2]); caseCrown.rotation.y=f*0.01; caseCrown.scale.setScalar(1.15);
  crown.visible=false; if(H[9]){ crown.visible=true; crown.position.set(...headTop(9,AA[9].P.HR*0.95+0.03)); }
  halberd.visible=false; if(H[12]){ halberd.visible=true; atHand(halberd,H[12].R,0.12,0.35); halberd.rotation.set(0,nAng+Math.PI,0); }
  violin.visible=false; if(H[3]&&tk==='B'&&f>=OLYA-4){ const L=H[3].L, nk=H[3].neck; violin.visible=true; violin.position.set(nk[0]*0.35+L[0]*0.65+n[0]*0.07,Math.min(nk[1]-0.1,(nk[1]+L[1])/2),nk[2]*0.35+L[2]*0.65+n[2]*0.07); violin.rotation.set(0,nAng+Math.PI,-0.35); }
  // bursts
  [burstVel,burstEnd,crick].forEach(b=>b.visible=false);
  const shout=(spr,p,f0,f1,s=0.34)=>{ if(f<f0||f>f1) return; const k=sstep(f0,f0+5,f)*(1-sstep(f1-5,f1,f)); spr.visible=k>0.01; const sc=(s+0.04*Math.sin((f-f0)*0.7))*k; spr.scale.set(sc*1.6,sc*0.66,1); spr.position.set(...p); };
  if(tk==='B'&&H[0]){ shout(burstVel,headTop(0,0.62),VASHA-2,VASHA+34,0.44); if(f>=VASHA+36&&f<SEAT){ crick.visible=true; crick.position.set(...headTop(0,0.55)); crick.material.opacity=sstep(VASHA+36,VASHA+42,f); } }
  if(tk==='E'&&H[0]) shout(burstEnd,headTop(0,0.75),KIN-2,TOTAL,0.42);
  conf.forEach((m,k)=>{ m.visible=false; if(tk!=='C'||f<KLYCH||!H[0]) return; const t=(f-KLYCH)/30; const a=k*2.399; m.visible=true; m.position.set(H[0].head[0]+Math.cos(a)*(0.3+k%5*0.25),2.8-((t*0.9+k*0.13)%2.6),H[0].head[2]+Math.sin(a)*0.6); m.rotation.set(t*3+k,t*2,k); });
  // the ghost crown: over him at the palace, at «honorary», and fading away on the walk home — he no longer needs it
  ghost.visible=false; ghostGlow.visible=false;
  let gk=0; if(tk==='A'&&f<KVYT) gk=1; if(tk==='B'&&f>=POCH&&f<PORODY+20) gk=1; if(tk==='C'&&f>=KLYCH) gk=1; if(tk==='E') gk=1-sstep(PISH-10,PISH+30,f);
  if(H[0]&&gk>0.02){ const p=headTop(0,AA[0].P.HR+0.1+0.015*Math.sin(f*0.15)+(tk==='E'?0.6*(1-gk):0)); ghost.visible=true; ghost.position.set(...p); ghost.rotation.y=f*0.04; ghost.scale.setScalar(0.75); ghost.children.forEach(c=>c.material.opacity=0.55*gk); ghostGlow.visible=true; ghostGlow.position.set(...p); const gs=(0.32+0.04*Math.sin(f*0.3))*gk; ghostGlow.scale.set(gs,gs,1); }
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
