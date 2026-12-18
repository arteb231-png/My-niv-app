// scene/king1/main.js — «Король епохи в тілі ноунейма», серія 1 «Пробудження» (narrated, ElevenLabs voice, 53.6 s).
// Locations far apart on x: FLAT (room preset, x 0) · THRONE hall (custom, x -80) · BUS (trolleybus, x -160) · STREET (x -260).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { buildLocation } from '../../engine/locations.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, gesture, fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';

const S=createStage({setting:'empty', autoHaze:true, seed:1612});
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/king1/vo_timing.json',{seconds:53.6});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const PE=id=>Math.round(PH(id).end*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—…]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats ----------
const KLAN=WD('hook','кланялось'), FINE=PS('fine'), SHTR=WD('fine','штрафують');
const WHO=PS('who'), POLK=WD('who','полководець'), KORON=WD('who','корон'), DIED=PS('died'), FANF=WD('died','фанфари');
const WOKE=PS('woke'), BODY=PS('body'), VIT=WD('body','віталика'), KRED=WD('body','кредит'), KIT=WD('body','кіт');
const MIRR=PS('mirror'), NEMA=WD('mirror','нема'), FLAT=PS('flat'), DECR=PS('decree'), SNID=WD('decree','сніданок'), CAT=PS('cat'), IGN=WD('cat','проігнорував');
const STR=PS('street'), KOL=WD('street','коліна'), PHON=PS('phones'), ZNIM=WD('phones','знімають');
const TROL=PS('troll'), PLAT=WD('troll','платить'), KONT=PS('kontr'), KLEO=WD('kontr','клеопатра'), SHTRAF=WD('kontr','штраф'), GRYV=WD('kontr','гривень');
const MSG=PS('msg'), END=PS('end'), RUK=WD('end','рюкзак'), CIKA=WD('end','цікаво'), NEXT=PS('next');
const CUT={U:KLAN-4, A2:FINE-2, B:WHO-3, C:WOKE-3, E:STR-3, F:TROL-3, G:MSG-3};
const TAKES=[['A',0,CUT.U],['U',CUT.U,CUT.A2],['A',CUT.A2,CUT.B],['B',CUT.B,CUT.C],['C',CUT.C,CUT.E],['E',CUT.E,CUT.F],['F',CUT.F,CUT.G],['G',CUT.G,TOTAL]];
const takeAt=f=>{ for(const t of TAKES) if(f>=t[1]&&f<t[2]) return t[0]; return 'G'; };

// ---------- locations ----------
const RM=0, TH=-80, BX=-160, STX=-260;
function placeLoc(name,DX,setting=false){ const before=new Set(scene.children); if(setting) S.buildSetting(name); else buildLocation(S,name,S.built); for(const c of [...scene.children]) if(!before.has(c)) c.position.x+=DX; }
placeLoc('room',RM,true); const roomWin=(S.built.windows||[])[0];
for(const c of scene.children) if(c.isMesh&&c.position.y<1&&c.position.z>-2.0&&c.position.z<-1.2&&c.position.x>-1.1&&c.position.x<1.7) c.visible=false;
placeLoc('bus',BX); const busScroll=S.built.busScroll;
placeLoc('street',STX,true);

const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.parent){ o.parent.add(m); m.castShadow=true; m.receiveShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function cyl(rt,rb,h,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||20,1,!!o.open),mat(c)); m.position.set(x,y,z); if(o.parent){ o.parent.add(m); m.castShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function textTex(w,h,draw){ return ctex(w,h,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; draw(g,W,H); }); }
function plane(w,h,tex,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!!o.transparent,side:THREE.DoubleSide,fog:o.fog??true})); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; (o.parent||scene).add(m); return m; }
const sprite=(map,s=1)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false})); m.scale.set(s,s,1); m.layers.set(1); m.visible=false; scene.add(m); return m; };

// ---------- crown (real on the king, ghost over Vitalik) ----------
function makeCrown(ghost){ const g=new THREE.Group(); const m=ghost?new THREE.MeshBasicMaterial({color:'#ffd65a',transparent:true,opacity:0.55,depthWrite:false}):toon('#e8b730',{emissive:'#3a2600'});
  const band=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.14,0.08,20,1,true),m); band.material.side=THREE.DoubleSide; g.add(band);
  for(let i=0;i<7;i++){ const a=i/7*Math.PI*2; const sp=new THREE.Mesh(new THREE.ConeGeometry(0.03,0.1,6),m); sp.position.set(Math.cos(a)*0.145,0.08,Math.sin(a)*0.145); g.add(sp);
    const gem=new THREE.Mesh(new THREE.SphereGeometry(0.016,8,6),ghost?m:toon(['#c8302a','#2f62c4','#3f8a5c'][i%3])); gem.position.set(Math.cos(a)*0.15,0.0,Math.sin(a)*0.15); g.add(gem); }
  if(!ghost) g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(g); g.visible=false; return g; }
const crown=makeCrown(false), ghost=makeCrown(true);
const glowT=ctex(128,128,g=>{ const gr=g.createRadialGradient(64,64,4,64,64,62); gr.addColorStop(0,'rgba(255,236,150,0.95)'); gr.addColorStop(0.5,'rgba(255,200,80,0.35)'); gr.addColorStop(1,'rgba(255,180,60,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const ghostGlow=sprite(glowT,0.6);
const puffT=ctex(128,128,g=>{ g.fillStyle='rgba(250,245,235,0.9)'; for(let i=0;i<7;i++){ const a=i/7*Math.PI*2; g.beginPath(); g.arc(64+Math.cos(a)*30,64+Math.sin(a)*30,22,0,7); g.fill(); } g.strokeStyle=INK; g.lineWidth=4; g.beginPath(); g.arc(64,64,52,0,7); g.stroke(); });
const puff=sprite(puffT,0.4);

// ===== THRONE hall (x -80) =====
{ const stone=ctex(512,512,(g,W,H)=>{ for(let y=0;y<8;y++) for(let x=0;x<8;x++){ g.fillStyle=(x+y)%2?'#cbbd9f':'#b8a888'; g.fillRect(x*64,y*64,64,64); } g.strokeStyle='rgba(60,45,30,0.4)'; g.lineWidth=3; for(let i=0;i<=8;i++){ g.beginPath(); g.moveTo(i*64,0); g.lineTo(i*64,H); g.stroke(); g.beginPath(); g.moveTo(0,i*64); g.lineTo(W,i*64); g.stroke(); } });
  stone.repeat?.set?.(6,6); const fl=new THREE.Mesh(new THREE.PlaneGeometry(40,40),toon('#ffffff',{map:stone})); fl.rotation.x=-Math.PI/2; fl.position.x=TH; S.add(fl,{cast:false,recv:true});
  const wallT=ctex(512,512,(g,W,H)=>{ g.fillStyle='#8a2a30'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(232,183,48,0.35)'; g.lineWidth=4; for(let y=0;y<H;y+=64) for(let x=(y/64%2)*32;x<W;x+=64){ g.beginPath(); g.moveTo(x,y+16); g.lineTo(x+12,y+32); g.lineTo(x,y+48); g.lineTo(x-12,y+32); g.closePath(); g.stroke(); } });
  const wl=toon('#ffffff',{map:wallT});
  box(14,5,0.2,wl,TH,2.5,-3.9); box(0.2,5,10,wl,TH-5.2,2.5,1); box(0.2,5,10,wl,TH+5.2,2.5,1); box(10.6,0.15,10.5,'#5a2a1e',TH,4.6,1,{cast:false});
  for(const x of [-2.6,2.6,-4.4,4.4]){ cyl(0.2,0.24,4.5,'#e6d3a0',TH+x,2.25,-3.3); cyl(0.3,0.3,0.2,'#c79a2e',TH+x,0.1,-3.3); cyl(0.3,0.3,0.2,'#c79a2e',TH+x,4.45,-3.3); }
  const banT=textTex(256,640,(g,W,H)=>{ g.fillStyle='#e8b730'; g.fillRect(0,0,W,H); g.fillStyle='#7a1f2b'; g.fillRect(14,14,W-28,H-60); g.fillStyle='#e8b730'; g.font='bold 150px DejaVu Sans'; g.fillText('М',W/2,H*0.38); g.beginPath(); g.moveTo(14,H-46); g.lineTo(W/2,H-4); g.lineTo(W-14,H-46); g.fill(); });
  for(const x of [-1.5,1.5]) plane(0.8,2.0,banT,TH+x,2.75,-3.78);
  box(3.2,0.2,1.8,'#7a1f2b',TH,0.1,-2.6); box(3.4,0.04,2.0,'#e8b730',TH,0.005,-2.6,{cast:false});
  box(1.0,0.02,8,'#a8262c',TH,0.012,1.0,{cast:false});
  // the throne
  box(0.9,0.12,0.6,'#c79a2e',TH,0.66,-2.7); box(0.9,1.6,0.14,'#c79a2e',TH,1.2,-3.0); box(0.7,1.3,0.05,'#a8262c',TH,1.15,-2.92);
  for(const s of [-1,1]){ box(0.1,0.5,0.25,'#c79a2e',TH+s*0.45,0.45,-2.88); box(0.12,0.1,0.27,'#e8b730',TH+s*0.45,0.74,-2.88); cyl(0.07,0.07,0.16,'#e8b730',TH+s*0.42,2.08,-3.0); }
  cyl(0.12,0.12,0.12,'#e8b730',TH,2.12,-3.0);
  S.pot(TH-3.2,1.2,1.1,'#c79a2e'); S.pot(TH+3.3,1.4,1.0,'#c79a2e'); }
const conf=[]; for(let i=0;i<40;i++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(0.05,0.03),new THREE.MeshBasicMaterial({color:['#e8b730','#c8302a','#f6efe2','#2f62c4'][i%4],side:THREE.DoubleSide})); m.visible=false; scene.add(m); conf.push(m); }

// ===== FLAT (room preset at x 0) =====
const BEDX=RM+2.75, BEDZ=-2.55;
box(1.8,0.34,0.9,'#7a5232',BEDX,0.2,BEDZ); box(1.72,0.14,0.84,'#f1ece0',BEDX,0.43,BEDZ); box(0.1,0.95,0.92,'#6b4428',BEDX+0.93,0.47,BEDZ); box(0.3,0.1,0.5,'#f4efe2',BEDX+0.66,0.55,BEDZ);
const blanket=box(1.1,0.1,0.88,'#6b8f4a',BEDX-0.2,0.53,BEDZ);
// mirror on a stand
const mirT=ctex(256,512,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,'#dfeef6'); gr.addColorStop(0.5,'#b9d3e2'); gr.addColorStop(1,'#e8f2f8'); g.fillStyle=gr; g.fillRect(0,0,W,H); g.strokeStyle='rgba(255,255,255,0.8)'; g.lineWidth=14; g.beginPath(); g.moveTo(40,140); g.lineTo(120,60); g.moveTo(60,220); g.lineTo(190,90); g.stroke(); });
const MIRX=RM-2.3, MIRZ=-2.6; box(0.66,1.36,0.06,'#6b4428',MIRX,1.0,MIRZ-0.04,{ry:0.35}); plane(0.56,1.24,mirT,MIRX+0.012,1.0,MIRZ+0.0,{ry:0.35}); box(0.5,0.05,0.3,'#6b4428',MIRX,0.3,MIRZ-0.05,{ry:0.35}); box(0.05,0.3,0.05,'#6b4428',MIRX,0.15,MIRZ-0.05);
// cat
const cat=new THREE.Group(); { const o=toon('#e08a3a'); const b=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,10),o); b.scale.set(1.3,0.85,0.9); b.position.y=0.15; cat.add(b);
  const h=new THREE.Mesh(new THREE.SphereGeometry(0.1,12,10),o); h.position.set(0.2,0.3,0); cat.add(h);
  for(const s of [-1,1]){ const e=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.07,6),o); e.position.set(0.21,0.4,s*0.05); cat.add(e); const ey=new THREE.Mesh(new THREE.SphereGeometry(0.014,6,6),new THREE.MeshBasicMaterial({color:INK})); ey.position.set(0.29,0.32,s*0.035); cat.add(ey); }
  const tail=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.025,0.3,8),o); tail.position.set(-0.26,0.28,0); tail.rotation.z=0.5; cat.add(tail); cat.userData.tail=tail;
  cat.traverse(m=>{ if(m.isMesh){ m.castShadow=true; S.L0.push(m); } }); cat.position.set(RM+0.75,0,-1.45); scene.add(cat); }
const bowl=cyl(0.1,0.08,0.05,'#2f62c4',RM+1.25,0.025,-1.6);
// yellow courier backpack
const bag=new THREE.Group(); { const bt=textTex(256,256,(g,W,H)=>{ g.fillStyle='#f2c230'; g.fillRect(0,0,W,H); g.strokeStyle=INK; g.lineWidth=8; g.strokeRect(10,10,W-20,H-20); g.fillStyle=INK; g.font='bold 46px DejaVu Sans'; g.fillText('ДОСТАВКА',W/2,H/2); });
  const m=[toon('#e0b020'),toon('#e0b020'),toon('#f2c230'),toon('#e0b020'),toon('#ffffff',{map:bt}),toon('#e0b020')];
  const b=new THREE.Mesh(new THREE.BoxGeometry(0.46,0.46,0.34),m); b.position.y=0.23; bag.add(b); bag.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); bag.position.set(RM+1.3,0,-2.8); bag.rotation.y=-0.25; scene.add(bag); }
const lampL=new THREE.PointLight('#ffc98a',0,8,1.3); lampL.position.set(RM+1.2,2.4,-1.0); scene.add(lampL);

// ===== props in hands =====
const finePaper=box(0.12,0.16,0.01,'#fbf6ea',0,0,0); finePaper.visible=false;
const phones=[0,1,2].map(()=>{ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.13,0.012),toon('#22262a')); g.add(b); const s=new THREE.Mesh(new THREE.PlaneGeometry(0.058,0.11),new THREE.MeshBasicMaterial({color:'#9fd8ff'})); s.position.z=0.007; g.add(s); scene.add(g); g.visible=false; return g; });
const recT=textTex(256,96,(g,W,H)=>{ g.fillStyle='rgba(30,26,24,0.85)'; g.beginPath(); g.roundRect(4,4,W-8,H-8,20); g.fill(); g.fillStyle='#e8302a'; g.beginPath(); g.arc(52,H/2,20,0,7); g.fill(); g.fillStyle='#fff'; g.font='bold 52px DejaVu Sans'; g.fillText('REC',150,H/2+3); });
const recs=[sprite(recT,0.3),sprite(recT,0.3)];
const burstT=(txt,col='#d23a2e')=>textTex(1024,420,(g,W,H)=>{ g.fillStyle='#fff6d6'; g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, r=i%2?0.42:0.5; g.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*H*r*0.95); } g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=14; g.stroke();
  g.fillStyle=col; g.font='bold 140px DejaVu Sans'; g.lineWidth=10; g.strokeText(txt,W/2,H/2+6); g.fillText(txt,W/2,H/2+6); });
const burstStop=sprite(burstT('СТОП!'),1), burstKol=sprite(burstT('НА КОЛІНА!'),1), burstKing=sprite(burstT('Я — КОРОЛЬ!'),1);

const halberd=new THREE.Group(); { const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,2.1,8),toon('#6b4428')); pole.position.y=0; halberd.add(pole);
  const bl=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.16,0.02),toon('#c9d3d8')); bl.position.set(0.1,0.9,0); halberd.add(bl); const tip=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.2,8),toon('#c9d3d8')); tip.position.y=1.15; halberd.add(tip);
  halberd.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(halberd); halberd.visible=false; }
// ---------- actors ----------
const actors=await S.loadActors(['specs/vitalik.json','specs/miroslav.json','specs/kontroler.json','specs/perekhozha.json','specs/perekhozhyi.json','specs/dvoryanyn.json','specs/dama.json','specs/varta.json']);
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
const VBX=BX+0.45, VBZ=0.05;
const holdPole=o=>M_(0,-1,VBX,{hl:[0.05,A0*0.85],hr:[-0.05,-A0*0.8],...o});
const busA=seqp([[0,M_(0,-1,VBX,{lean:-0.1,tilt:0.15,hl:[0.05,A0*0.85],hr:[0.25,-A0*0.4]})],[14,G(0,'scared',-1,VBX,14,40)],[40,holdPole({lean:-0.05,tilt:0.1})],[FINE+4,G(0,'shrug',-1,VBX,FINE+4,FINE+30)],[FINE+30,holdPole({tilt:-0.12})]]);
const trV=track([
  {f0:0,f1:CUT.U,F:-1,z:VBZ,pose:busA},
  {f0:CUT.A2,f1:CUT.B,F:-1,z:VBZ,pose:busA},
  {f0:CUT.C,f1:VIT-6,F:-1,z:BEDZ,pose:seqp([[CUT.C,M_(0,-1,BEDX-0.15,{lean:-0.35,tilt:0.3,hl:[0.05,-A0*0.2],hr:[0.08,-A0*0.25]})],[WOKE+16,G(0,'scared',-1,BEDX-0.15,WOKE+16,VIT-6)]])},
  {f0:VIT-6,f1:MIRR-2,F:-1,z:-1.9,pose:seqp([[VIT-6,M_(0,-1,RM+1.6,{tilt:0.2,hl:[0.3,-A0*0.1],hr:[0.32,-A0*0.05]})],[KRED-4,G(0,'facepalm',-1,RM+1.6,KRED-4,KIT)],[KIT,G(0,'point',-1,RM+1.6,KIT,MIRR)]])},
  {f0:MIRR-2,f1:DECR-2,F:-1,z:-2.15,pose:seqp([[MIRR-2,W_(0,-1,MIRR-2,MIRR+20,RM+1.6,MIRX+0.65,18)],[MIRR+20,M_(0,-1,MIRX+0.65,{lean:0.12,tilt:-0.1,hl:[0.1,A0*0.5],hr:[0.12,A0*0.55]})],[NEMA-4,G(0,'scared',-1,MIRX+0.65,NEMA-4,NEMA+18)],[NEMA+18,G(0,'cry',-1,MIRX+0.65,NEMA+18,DECR)]])},
  {f0:DECR-2,f1:CUT.E,F:1,z:-1.75,pose:seqp([[DECR-2,M_(0,1,RM-0.2,{lean:-0.1,tilt:-0.1,hl:[-0.1,-A0*0.5],hr:[0.05,-A0*0.4]})],[DECR+6,G(0,'point',1,RM-0.2,DECR+6,SNID+20)],[SNID+20,M_(0,1,RM-0.2,{lean:-0.12,hl:[-0.15,-A0*0.5],hr:[-0.12,-A0*0.45]})],[IGN,G(0,'shrug',1,RM-0.2,IGN,CUT.E)]])},
  {f0:CUT.E,f1:CUT.F,F:1,z:-0.55,pose:seqp([[CUT.E,M_(0,1,STX-0.4,{lean:-0.08})],[KOL-8,G(0,'cheer',1,STX-0.4,KOL-8,PHON)],[PHON,M_(0,1,STX-0.4,{lean:-0.15,tilt:-0.15,hl:[0.2,A0*0.6],hr:[0.15,A0*0.7]})],[ZNIM,G(0,'scared',1,STX-0.4,ZNIM,CUT.F)]])},
  {f0:CUT.F,f1:CUT.G,F:-1,z:VBZ,pose:seqp([[CUT.F,holdPole({lean:-0.05})],[TROL+12,M_(0,-1,VBX,{lean:-0.15,tilt:-0.12,hl:[0.05,A0*0.85],hr:[-0.15,-A0*0.1]})],[PLAT,G(0,'point',-1,VBX,PLAT,KONT)],[KLEO+6,G(0,'scared',-1,VBX,KLEO+6,SHTRAF)],[GRYV,G(0,'cry',-1,VBX,GRYV,CUT.G)]])},
  {f0:CUT.G,f1:TOTAL,F:-1,z:-1.9,pose:seqp([[CUT.G,sitP(0,-1,BEDX-0.55,0.5,{lean:0.08,hl:[0.22,-A0*0.15],hr:[0.24,-A0*0.4]})],[RUK-6,sitP(0,-1,BEDX-0.55,0.5,{lean:0.15,tilt:0.15,hl:[0.12,-A0*0.6],hr:[0.2,-A0*0.5]})],[CIKA-8,G(0,'think',-1,BEDX-0.55,CIKA-8,TOTAL)]])},
]);
// 1 · Miroslav (throne)
const A1=armL(1), THZ=-2.62;
const throne=(o={})=>sitP(1,1,TH-0.05,0.72,{fl:[0.3,0.2,0],fr:[0.38,0.2,0],...o});
const trM=track([
  {f0:CUT.U,f1:CUT.A2,F:1,z:THZ,pose:throne({lean:-0.06,tilt:-0.12,hl:[0.25,-A1*0.1],hr:[0.28,A1*0.2]})},
  {f0:CUT.B,f1:CUT.C,F:1,z:THZ,pose:seqp([[CUT.B,throne({lean:-0.06,hl:[0.22,-A1*0.25],hr:[0.25,-A1*0.2]})],[POLK,throne({lean:0.05,tilt:-0.1,hl:[0.22,-A1*0.25],hr:[0.4,A1*0.55]})],[KORON-6,throne({lean:-0.05,tilt:-0.15,hl:[0.25,A1*0.3],hr:[0.2,A1*0.35]})],[FANF-10,throne({lean:-0.4,tilt:0.45,hl:[0.1,-A1*0.9],hr:[0.12,-A1*0.92]})]],10)},
]);
// 2 · kontroler (bus)
const A2=armL(2), KBX=BX-0.5;
const kHold=o=>M_(2,1,KBX,{lean:0.05,hl:[0.3,-A2*0.15],hr:[0.25,-A2*0.25],...o});
const kA=seqp([[0,kHold({})],[SHTR-4,M_(2,1,KBX,{lean:0.12,hl:[0.4,A2*0.05],hr:[0.25,-A2*0.25]})]]);
const trK=track([
  {f0:0,f1:CUT.U,F:1,z:0,pose:kA},{f0:CUT.A2,f1:CUT.B,F:1,z:0,pose:kA},
  {f0:CUT.F,f1:CUT.G,F:1,z:0,pose:seqp([[CUT.F,W_(2,1,CUT.F,TROL+20,KBX-1.2,KBX,20)],[TROL+20,kHold({})],[KONT,M_(2,1,KBX,{tilt:-0.15,lean:-0.06,hl:[-0.05,-A2*0.55],hr:[-0.08,-A2*0.5]})],[KLEO,M_(2,1,KBX,{tilt:-0.2,lean:-0.1,hl:[-0.02,A2*0.1],hr:[-0.12,-A2*0.55]})],[SHTRAF,M_(2,1,KBX,{lean:0.12,hl:[0.4,A2*0.05],hr:[0.25,-A2*0.25]})]])},
]);
// 3,4 · street onlookers
const A3=armL(3), A4=armL(4);
const filmP=(i,A,x,F)=>M_(i,F,x,{lean:0.04,hl:[0.28,A*0.25],hr:[0.25,A*0.3]});
const trG=track([{f0:CUT.E,f1:CUT.F,F:-1,z:-0.95,pose:seqp([[CUT.E,W_(3,-1,CUT.E,KOL,STX+1.6,STX+0.7,22)],[KOL,G(3,'scared',-1,STX+0.7,KOL,PHON+2)],[PHON+2,filmP(3,A3,STX+0.7,-1)]])}]);
const trF=track([{f0:CUT.E,f1:CUT.F,F:-1,z:-0.4,pose:seqp([[CUT.E,M_(4,-1,STX+1.35,{lean:0.02})],[KOL+4,G(4,'laugh',-1,STX+1.35,KOL+4,PHON+10)],[PHON+10,filmP(4,A4,STX+1.35,-1)]])}]);
// 5,6 · courtiers bowing (throne)
const A5=armL(5), A6=armL(6);
const bow=(i,A,F,x,f0)=>seqp([[0,M_(i,F,x,{})],[f0,M_(i,F,x,{lean:0.75,tilt:0.3,sq:0.95,hl:[0.12,-A*0.7],hr:[0.2,-A*0.6]})]],10);
const trC1=track([{f0:CUT.U,f1:CUT.A2,F:-1,z:-1.3,pose:bow(5,A5,-1,TH+1.25,CUT.U+4)},{f0:CUT.B,f1:CUT.C,F:-1,z:-1.3,pose:seqp([[CUT.B,M_(5,-1,TH+1.25,{})],[POLK,G(5,'cheer',-1,TH+1.25,POLK,KORON)],[KORON,M_(5,-1,TH+1.25,{})],[FANF,G(5,'scared',-1,TH+1.25,FANF,CUT.C)]])}]);
const trC2=track([{f0:CUT.U,f1:CUT.A2,F:1,z:-1.15,pose:bow(6,A6,1,TH-1.3,CUT.U+8)},{f0:CUT.B,f1:CUT.C,F:1,z:-1.15,pose:seqp([[CUT.B,M_(6,1,TH-1.3,{})],[POLK+10,G(6,'wave',1,TH-1.3,POLK+10,KORON+10)],[KORON+10,M_(6,1,TH-1.3,{})],[FANF,G(6,'cry',1,TH-1.3,FANF,CUT.C)]])}]);
const A7=armL(7);
const guardP=M_(7,-1,TH+2.1,{lean:-0.04,hl:[0.18,-A7*0.2],hr:[0.2,A7*0.15]});
const trW=track([{f0:CUT.U,f1:CUT.A2,F:-1,z:-2.2,pose:guardP},{f0:CUT.B,f1:CUT.C,F:-1,z:-2.2,pose:seqp([[CUT.B,guardP],[FANF,G(7,'scared',-1,TH+2.1,FANF,CUT.C)]])}]);
const TRACK=[trV,trM,trK,trG,trF,trC1,trC2,trW];
const EMO=[
  makeEmotionTrack([[0,'shock'],[40,'sad'],[FINE,'surprise'],[FINE+30,'sad'],[CUT.C,'neutral'],[WOKE+16,'shock'],[VIT,'surprise'],[KRED,'sad'],[KIT,'happy'],[MIRR,'surprise'],[NEMA,'shock'],[NEMA+18,'cry'],[DECR,'smug'],[CAT,'surprise'],[IGN,'sad'],[CUT.E,'smug'],[KOL,'joy'],[ZNIM,'surprise'],[CUT.F,'neutral'],[PLAT-10,'smug'],[KLEO+6,'shock'],[GRYV,'cry'],[CUT.G,'neutral'],[RUK,'surprise'],[CIKA-8,'smug']],[60,CUT.C+20,MIRR+15,STR+20,TROL+20,MSG+30,END+20]),
  makeEmotionTrack([[0,'smug'],[POLK,'joy'],[KORON,'smug'],[FANF-10,'sad']],[CUT.U+20,WHO+30]),
  makeEmotionTrack([[0,'anger'],[KONT,'smug'],[KLEO,'smug'],[SHTRAF,'anger']],[30,TROL+30]),
  makeEmotionTrack([[0,'happy'],[KOL,'surprise'],[PHON+2,'laugh']],[STR+20]),
  makeEmotionTrack([[0,'neutral'],[KOL+4,'laugh'],[PHON+10,'happy']],[STR+30]),
  makeEmotionTrack([[0,'happy'],[POLK,'joy'],[FANF,'fear']],[WHO+20]),
  makeEmotionTrack([[0,'happy'],[POLK+10,'joy'],[FANF,'cry']],[WHO+25]),
  makeEmotionTrack([[0,'neutral'],[FANF,'shock']],[WHO+35]),
];
const env=T.lipsync&&T.lipsync.env||[];
const talkIn=(ranges)=>f=>{ for(const [a,b] of ranges) if(f>=a&&f<=b) return env[f]??0; return null; };
actors[0].man.setLife({talk:talkIn([[DECR+16,PE('decree')+2],[KOL-6,PE('street')+2],[TROL+20,PE('troll')+2],[CIKA,PE('end')+2]])});
actors[2].man.setLife({talk:talkIn([[KLEO-6,PE('kontr')+2]])});
actors[0].man.setFaceFx(faceFx(fx('sweat',14,CUT.U),fx('exclamation',WOKE+16,WOKE+44),fx('question',VIT,KRED),fx('sweat',KRED,KIT+10),fx('exclamation',NEMA,NEMA+26),fx('sparks',DECR+6,DECR+40),fx('question',IGN,CUT.E),fx('sparks',KOL,KOL+30),fx('sweat',ZNIM,CUT.F),fx('steam',PLAT,PLAT+30),fx('sweat',KLEO+6,CUT.G),fx('question',RUK,CIKA-8),fx('sparks',CIKA,CIKA+30)));
actors[1].man.setFaceFx(faceFx(fx('sparks',POLK,POLK+30)));
actors[2].man.setFaceFx(faceFx(fx('red_face',KONT,KLEO),fx('exclamation',SHTRAF,SHTRAF+24)));
actors[3].man.setFaceFx(faceFx(fx('exclamation',KOL,KOL+26)));

// ---------- comic overlays ----------
S.counter({from:1,to:1,f0:4,f1:CUT.U-2,label:'КОРОЛЬ ЕПОХИ В ТІЛІ НОУНЕЙМА',style:'badge',prefix:'серія ',pos:'top-center'});
S.flashback(CUT.U,CUT.A2,{sepia:0.55,vignette:0.6,grain:0.45,fade:4});
S.flashback(CUT.B,CUT.C,{sepia:0.55,vignette:0.6,grain:0.45,fade:8});
S.counter({from:1612,to:1612,f0:WHO+4,f1:DIED-2,label:'РІК',style:'score',pos:'top-left'});
S.counter({from:0,to:3,f0:POLK,f1:KORON+4,label:'КОРОН',style:'score',pos:'top-right'});
S.counter({from:1612,to:2026,f0:WOKE+2,f1:BODY,label:'РІК',style:'score',pos:'top-left'});
S.counter({from:0,to:48000,f0:KRED-4,f1:KIT,label:'КРЕДИТ',style:'score',suffix:' ₴',pos:'top-right'});
S.callout({target:[RM+0.95,0.42,-1.45],text:'кіт',f0:KIT,f1:MIRR-4,dir:'tr'});
S.thoughtBubble(actors[0],{text:'де корона?!',icon:'question',f0:MIRR+20,f1:FLAT-4,side:'right'});
S.counter({from:1,to:1,f0:FLAT+4,f1:DECR-4,label:'ПАЛАЦ',style:'badge',suffix:' кімната',pos:'top-center'});
S.callout({target:[RM+0.95,0.42,-1.45],text:'указ проігноровано',f0:IGN-4,f1:CUT.E-4,dir:'tr'});
S.counter({from:0,to:80,f0:SHTRAF-4,f1:CUT.G-2,label:'ШТРАФ',style:'score',suffix:' ₴',pos:'top-right'});
S.phoneScreen({sender:'Кур\'єр Експрес',time:'21:40',messages:[{text:'Віталію, завтра о 8:00 — перший день кур\'єром!',me:false,at:MSG+30}],f0:MSG+12,f1:END-4,side:'right',typing:true,battery:9,scale:0.85});
S.callout({target:[RM+1.3,0.5,-2.8],text:'жовтий рюкзак',f0:RUK-4,f1:CIKA-6,dir:'tr'});
S.counter({from:2,to:2,f0:NEXT-2,f1:TOTAL,label:'ДАЛІ БУДЕ',style:'badge',prefix:'серія ',pos:'top-center'});

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sVb=sub(0,VBX,VBZ), sK=sub(2,KBX,0), sM=sub(1,TH,THZ,{seated:true}), sC1=sub(5,TH+1.25,-1.3), sC2=sub(6,TH-1.3,-1.15), sW=sub(7,TH+2.1,-2.2);
const sBed=sub(0,BEDX-0.15,BEDZ), sVr=sub(0,RM+1.6,-1.9), sMir=sub(0,MIRX+0.65,-2.15), P_mir=pointSubject([MIRX,1.1,MIRZ],0.7), sDec=sub(0,RM-0.2,-1.75), P_cat=pointSubject([RM+0.8,0.3,-1.45],0.45);
const sSt=sub(0,STX-0.4,-0.55), sG=sub(3,STX+0.7,-0.95), sF=sub(4,STX+1.35,-0.4);
const sEve=sub(0,BEDX-0.55,-1.9), P_bag=pointSubject([RM+1.3,0.3,-2.8],0.5);
const cam=autoCamera([
  {at:0,size:'MS',subj:groupSubject(sVb,sK),first:'flyin',move:'push',az:24,label:'hook: fined on the trolleybus'},
  {at:CUT.U,cut:true,size:'WS',subj:groupSubject(sM,sC1,sC2),move:'push',az:20,label:'flash: half of Europe bows'},
  {at:CUT.A2,cut:true,size:'MCU',subj:sVb,move:'push',az:26,label:'MCU fined'},
  {at:CUT.B,cut:true,size:'MS',subj:groupSubject(sM,sC2),move:'drift',az:22,label:'king Miroslav on the throne'},
  {at:POLK,size:'MS',subj:sM,move:'push',az:18,label:'MCU warlord · patron'},
  {at:DIED,size:'WS',subj:groupSubject(sM,sC1,sC2),move:'pull',az:24,label:'WS died to fanfares'},
  {at:CUT.C,cut:true,size:'MS',subj:sBed,move:'push',az:24,label:'cut: wakes up as Vitalik'},
  {at:VIT-6,size:'MS',subj:groupSubject(sVr,P_cat),move:'drift',az:22,label:'23, loan and a cat'},
  {at:MIRR+6,size:'MS',subj:groupSubject(sMir,P_mir),move:'push',az:-20,label:'mirror'},
  {at:NEMA,size:'MCU',subj:sMir,move:'push',az:-24,label:'MCU no crown'},
  {at:FLAT,size:'WS',subj:groupSubject(sMir,sub(0,BEDX,BEDZ)),move:'pull',az:20,label:'WS one-room «palace»'},
  {at:DECR-2,size:'MS',subj:groupSubject(sDec,P_cat),move:'push',az:24,label:'decree: servants, breakfast!'},
  {at:CAT,size:'MCU',subj:P_cat,move:'push',az:18,label:'cat ignores'},
  {at:CUT.E,cut:true,size:'WS',subj:groupSubject(sSt,sG,sF),move:'drift',az:24,label:'street: on your knees!'},
  {at:PHON,size:'WS',subj:groupSubject(sSt,sG,sF),move:'push',az:16,label:'subjects film it'},
  {at:ZNIM+10,size:'MCU',subj:sSt,move:'push',az:24,label:'MCU king confused'},
  {at:CUT.F,cut:true,size:'MS',subj:groupSubject(sVb,sK),move:'drift',az:24,label:'trolleybus'},
  {at:KONT,size:'MCU',subj:sK,move:'push',az:-20,label:'MCU «I am Cleopatra»'},
  {at:SHTRAF,size:'MS',subj:groupSubject(sVb,sK),move:'push',az:26,label:'MS fine 80'},
  {at:CUT.G,cut:true,size:'MS',subj:sEve,move:'drift',az:22,label:'evening: the message'},
  {at:RUK-6,size:'MS',subj:groupSubject(sEve,P_bag),move:'push',az:24,label:'the yellow backpack'},
  {at:CIKA-6,size:'MCU',subj:sEve,move:'push',az:20,label:'MCU «Цікаво»'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:14,frames:10,amp:0.5}); impactShake(S,{at:SHTRAF,frames:8,amp:0.4}); dutch(S,{from:NEMA-2,to:NEMA+30,deg:5});

// ---------- looks ----------
const LOOK={
  A:{fog:'#e6e0d2',near:7,far:30,hemi:2.0,sun:1.6,sunC:'#fff0d8',sky:false},
  U:{fog:'#e9d3a6',near:8,far:34,hemi:2.1,sun:2.6,sunC:'#ffd49a',sky:false},
  B:{fog:'#e9d3a6',near:8,far:34,hemi:2.1,sun:2.6,sunC:'#ffd49a',sky:false},
  C:{fog:'#efe0c6',near:7,far:30,hemi:2.1,sun:2.2,sunC:'#ffe0b0',sky:false,win:'#ffe9b8'},
  E:{fog:'#e6d9c2',near:12,far:70,hemi:1.9,sun:3.2,sunC:'#ffd49a',sky:true},
  F:{fog:'#e6e0d2',near:7,far:30,hemi:2.0,sun:1.6,sunC:'#fff0d8',sky:false},
  G:{fog:'#4a3a40',near:7,far:28,hemi:1.2,sun:0.3,sunC:'#8aa0d8',sky:false,lamp:2.6,win:'#24304e'},
};
let curLook=null;
function look(t){ if(curLook===t) return; curLook=t; const L=LOOK[t]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=L.sky; lampL.intensity=L.lamp||0;
  if(roomWin&&L.win) roomWin.material.color.set(L.win); scene.background=new THREE.Color(L.fog); }

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const SFX=[
  {f:2,name:'impact',gain:-6},{f:14,name:'gasp',gain:-8},{f:CUT.U,name:'whoosh',gain:-10},{f:CUT.U+6,name:'bell',gain:-8},{f:CUT.A2,name:'whip',gain:-10},{f:SHTR,name:'paper',gain:-8},
  {f:CUT.B,name:'bell',gain:-8},{f:POLK,name:'ding',gain:-10},{f:KORON-6,name:'ding',gain:-8},{f:KORON+2,name:'ding',gain:-6},{f:FANF-8,name:'bell',gain:-4},{f:FANF,name:'thud',gain:-8},
  {f:CUT.C,name:'whoosh',gain:-8},{f:WOKE+16,name:'gasp',gain:-6},{f:KRED,name:'paper',gain:-10},{f:KIT,name:'pop',gain:-10},{f:MIRR,name:'step',gain:-12},{f:NEMA,name:'pop',gain:-6},{f:NEMA+18,name:'boing',gain:-8},
  {f:DECR+6,name:'swoosh',gain:-10},{f:IGN,name:'boing',gain:-8},
  {f:CUT.E-2,name:'whoosh',gain:-10},{f:KOL,name:'impact',gain:-10},{f:PHON+4,name:'beep',gain:-6},{f:PHON+14,name:'beep',gain:-6},{f:ZNIM,name:'laugh',gain:-12},
  {f:CUT.F-2,name:'whoosh',gain:-10},{f:CUT.F+6,name:'footsteps',gain:-12},{f:PLAT,name:'swoosh',gain:-10},{f:KLEO,name:'chuckle',gain:-12},{f:SHTRAF,name:'paper',gain:-6},{f:GRYV,name:'thud',gain:-8},
  {f:CUT.G-2,name:'whoosh',gain:-10},{f:MSG+30,name:'ding',gain:-6},{f:RUK,name:'pop',gain:-8},{f:CIKA,name:'ding',gain:-6},{f:NEXT,name:'bell',gain:-8},
];
const KEYF=[6,30,CUT.U+20,FINE+20,WHO+20,POLK+10,FANF+6,WOKE+30,VIT+10,KRED+10,MIRR+30,NEMA+12,FLAT+20,SNID,IGN+10,STR+20,KOL+10,ZNIM+10,TROL+30,KLEO+10,SHTRAF+20,MSG+40,RUK+10,CIKA+12,TOTAL-6];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map((t,i)=>[t[0]+i,t[1]])),setting:'custom',actors:actors.length,vo:'scene/king1/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

// ---------- per frame ----------
window.renderFrame=async function(f,hero){
  const tk=takeAt(f); look(tk);
  S.applyCamera(f,hero);
  S.sky.position.copy(camera.position);
  if(busScroll) busScroll(f);
  const qa=[]; const H={};
  actors.forEach((a,i)=>{
    const s=TRACK[i](f);
    if(!s){ a.card.visible=false; S.footShadows(i*2,{F:1,cx:0,z:0},{footL:[0,9,0],footR:[0,9,0]},f); return; }
    a.card.visible=true;
    const R=rig(s.p,a.man.prop), e=EMO[i](f);
    const st={F:s.F,cx:R.hip[0],z:s.z};
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,emptyFx(),R.hip[0]);
    S.placeCard(a.card,st,f);
    const inBed=i===0&&tk==='C'&&f<VIT-6;
    S.footShadows(i*2,st,inBed?{footL:[0,9,0],footR:[0,9,0]}:s.p,f);
    H[i]={L:S.cardW(st,f,R.handL),R:S.cardW(st,f,R.handR),head:S.cardW(st,f,R.head),st};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  const n=S.cardNormal(f);
  const atHand=(o,h,off=0.12,dy=0)=>o.position.set(h[0]+n[0]*off,h[1]+dy,h[2]+n[2]*off);
  const headTop=(i,dy)=>[H[i].head[0]+n[0]*0.02,H[i].head[1]+dy,H[i].head[2]+n[2]*0.02];
  // crown on the king
  crown.visible=false; if(H[1]){ crown.visible=true; crown.position.set(...headTop(1,AA[1].P.HR*0.95+0.03)); crown.rotation.set(0,0,(tk==='B'&&f>FANF-10)?0.5*sstep(FANF-10,FANF+4,f):-0.05); }
  // ghost crown over Vitalik
  ghost.visible=false; ghostGlow.visible=false; puff.visible=false;
  const gOn=(tk==='A'&&f<CUT.U)||(tk==='C'&&f>=MIRR+20&&f<NEMA)||(tk==='G'&&f>=CIKA-4);
  if(H[0]&&gOn){ const p=headTop(0,AA[0].P.HR+0.1+0.015*Math.sin(f*0.15)); ghost.visible=true; ghost.position.set(...p); ghost.rotation.y=f*0.04;
    const k=tk==='G'?sstep(CIKA-4,CIKA+10,f):1; ghost.scale.setScalar(0.3+0.45*k); ghostGlow.visible=true; ghostGlow.position.set(...p); const gs=(0.32+0.04*Math.sin(f*0.3))*k; ghostGlow.scale.set(gs,gs,1); }
  if(H[0]&&tk==='C'&&f>=NEMA&&f<NEMA+14){ const t=(f-NEMA)/14; puff.visible=true; puff.position.set(...headTop(0,AA[0].P.HR+0.18)); const ps=0.2+0.35*t; puff.scale.set(ps,ps,1); puff.material.opacity=1-t; }
  halberd.visible=false; if(H[7]){ halberd.visible=true; halberd.position.set(H[7].R[0]+n[0]*0.1,H[7].R[1]+0.05,H[7].R[2]+n[2]*0.1); halberd.rotation.set(0,Math.atan2(n[0],n[2]),(tk==='B'&&f>FANF)?0.25*sstep(FANF,FANF+10,f):0); }
  // confetti on the fanfares
  conf.forEach((c,k)=>{ c.visible=false; if(tk!=='B'||f<FANF-10) return; const t=(f-FANF+10)/40+((k*0.37)%1)*0.4; if(t>1.3) return; c.visible=true; c.position.set(TH-1.6+(k%10)*0.35+0.1*Math.sin(f*0.1+k),3.4-t*3.0,-2.0+(k%4)*0.3); c.rotation.set(f*0.2+k,f*0.13+k,0); });
  // cat: tail swish; turns its back at the decree
  cat.rotation.y=tk==='C'&&f>=CAT+6?Math.PI*sstep(CAT+6,CAT+20,f):0; cat.userData.tail.rotation.z=0.5+0.35*Math.sin(f*0.18);
  cat.visible=tk==='C'||tk==='G'; if(tk==='G') { cat.position.set(BEDX-0.2,0.5,BEDZ); cat.rotation.y=-0.4; } else cat.position.set(RM+0.75,0,-1.45);
  blanket.position.y=0.53+(tk==='C'&&f<WOKE+16?0.03*Math.sin(f*0.12):0);
  // fine paper in the kontroler's hand
  finePaper.visible=false; if(H[2]&&(tk==='A'||(tk==='F'&&f>=SHTRAF-6))){ finePaper.visible=true; atHand(finePaper,H[2].L,0.12,0.03); finePaper.rotation.set(0,Math.atan2(n[0],n[2]),0.2); }
  // phones: onlookers film; Vitalik reads the message
  phones.forEach(p=>p.visible=false); recs.forEach(r=>r.visible=false);
  if(tk==='E'&&f>=PHON+2){ [[3,0],[4,1]].forEach(([i,k])=>{ if(!H[i]) return; const ph=phones[k]; ph.visible=true; const m=[(H[i].L[0]+H[i].R[0])/2,(H[i].L[1]+H[i].R[1])/2,(H[i].L[2]+H[i].R[2])/2]; ph.position.set(m[0]+n[0]*0.13,m[1]+0.04,m[2]+n[2]*0.13); ph.rotation.set(0,Math.atan2(n[0],n[2])+Math.PI,0);
    if(f>=PHON+8&&Math.floor(f/12)%2===0){ recs[k].visible=true; recs[k].position.set(ph.position.x,ph.position.y+0.2,ph.position.z); } }); }
  if(tk==='G'&&H[0]&&f<RUK-4){ phones[2].visible=true; atHand(phones[2],H[0].R,0.13,0.05); phones[2].rotation.set(0,Math.atan2(n[0],n[2]),0); }
  // shout bursts
  [burstStop,burstKol,burstKing].forEach(b=>b.visible=false);
  const shout=(spr,p,f0,f1,s=0.34)=>{ if(f<f0||f>f1) return; const k=sstep(f0,f0+5,f)*(1-sstep(f1-5,f1,f)); spr.visible=k>0.01; const sc=(s+0.04*Math.sin((f-f0)*0.7))*k; spr.scale.set(sc*1.6,sc*0.66,1); spr.position.set(...p); };
  if(tk==='A'&&H[0]&&f<CUT.U) shout(burstStop,headTop(0,0.55),0,26,0.36);
  if(tk==='E'&&H[0]) shout(burstKol,headTop(0,0.58),KOL-4,KOL+30,0.4);
  if(tk==='F'&&H[0]) shout(burstKing,headTop(0,0.55),PLAT-4,PLAT+28,0.4);
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
