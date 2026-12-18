// scene/king3/main.js — «Король епохи в тілі ноунейма», серія 3 «Меценат із двомастами гривнями» (narrated, ElevenLabs voice, 57.2 s).
// Locations far apart on x: FLAT night (room, x 0) · UNDERPASS (custom, x -80) · THRONE hall flashback (x -160) · night STREET (x -260).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { buildLocation } from '../../engine/locations.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, gesture, fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';

const S=createStage({setting:'empty', autoHaze:true, seed:1571});
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/king3/vo_timing.json',{seconds:57.2});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const PE=id=>Math.round(PH(id).end*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—…]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats ----------
const KYSH=WD('hook','кишені'), DVI=WD('hook','двісті'), WALK=PS('walk'), TUN=PS('tunnel'), DIVCH=WD('tunnel','дівчина'), PLAYS=PS('plays'), FUT=WD('plays','футляр');
const PASS=PS('pass'), NIHTO=WD('pass','ніхто'), COURT=PS('court'), MAYE=WD('court','маєток'), SOG=WD('court','сьогодні'), KOP=WD('court','копійок');
const GIVE=PS('give'), USI=WD('give','усі'), VOICE=PS('voice'), GOLOS=WD('voice','голос'), HER=PS('herald'), UVAGA=WD('herald','увага'), PRYDV=WD('herald','придворна');
const STOP=PS('stop'), SMIY=WD('stop','сміється'), ZNIM=WD('stop','знімає'), SLUH=WD('stop','слухають'), FULL=PS('full'), PLACHE=WD('full','плаче');
const VIRAL=PS('viral'), MIL=WD('viral','мільйон'), COMM=PS('comment'), PARK=WD('comment','парк'), WAR=PS('war'), VIYNA=WD('war','війна'), NEXT=PS('next');
const CUT={B:WALK-3, C:TUN-3, U:COURT-3, C2:SOG-3, F:VIRAL-3};
const TAKES=[['A',0,CUT.B],['B',CUT.B,CUT.C],['C',CUT.C,CUT.U],['U',CUT.U,CUT.C2],['C',CUT.C2,CUT.F],['F',CUT.F,TOTAL]];
const takeAt=f=>{ for(const t of TAKES) if(f>=t[1]&&f<t[2]) return t[0]; return 'F'; };

// ---------- locations ----------
const RM=0, TU=-80, TH=-160, STX=-260;
function placeLoc(name,DX,setting=false){ const before=new Set(scene.children); if(setting) S.buildSetting(name); else buildLocation(S,name,S.built); for(const c of [...scene.children]) if(!before.has(c)) c.position.x+=DX; }
placeLoc('room',RM,true); const roomWin=(S.built.windows||[])[0];
for(const c of scene.children) if(c.isMesh&&c.position.y<1&&c.position.z>-2.0&&c.position.z<-1.2&&c.position.x>-1.1&&c.position.x<1.7) c.visible=false;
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


// ===== FLAT night: bed, window =====
const BEDX=RM+2.75, BEDZ=-2.55;
box(1.8,0.34,0.9,'#7a5232',BEDX,0.2,BEDZ); box(1.72,0.14,0.84,'#f1ece0',BEDX,0.43,BEDZ); box(0.1,0.95,0.92,'#6b4428',BEDX+0.93,0.47,BEDZ); box(1.1,0.1,0.88,'#6b8f4a',BEDX-0.2,0.53,BEDZ);
const lampL=new THREE.PointLight('#ffc98a',0,8,1.3); lampL.position.set(RM-0.6,2.4,-1.0); scene.add(lampL);

// ===== UNDERPASS (x -80) =====
const tunLights=[];
{ const tileT=ctex(512,512,(g,W,H)=>{ g.fillStyle='#e4e8e6'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(90,100,100,0.45)'; g.lineWidth=3; for(let i=0;i<=8;i++){ g.beginPath(); g.moveTo(i*64,0); g.lineTo(i*64,H); g.stroke(); g.beginPath(); g.moveTo(0,i*64); g.lineTo(W,i*64); g.stroke(); }
    g.fillStyle='#2f62c4'; g.fillRect(0,330,W,34); for(let i=0;i<500;i++){ g.fillStyle='rgba(80,80,70,'+Math.random()*0.08+')'; g.fillRect(Math.random()*W,Math.random()*H,4,4); } });
  tileT.wrapS=tileT.wrapT=THREE.RepeatWrapping; tileT.repeat.set(4,1);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(40,40),toon('#8d8a84')); fl.rotation.x=-Math.PI/2; fl.position.x=TU; S.add(fl,{cast:false,recv:true});
  const wl=toon('#ffffff',{map:tileT}); box(14,3.0,0.2,wl,TU,1.5,-2.7); box(0.2,3.0,8,wl,TU-6,1.5,1); box(0.2,3.0,8,wl,TU+6,1.5,1); box(12.2,0.15,8,'#bfc4c2',TU,2.75,1.2,{cast:false});
  for(let i=0;i<5;i++){ const x=TU-4+i*2; const lt=box(1.0,0.06,0.16,new THREE.MeshBasicMaterial({color:'#f4fbff'}),x,2.66,-1.2,{cast:false}); tunLights.push(lt); }
  const graf=textTex(800,300,(g,W,H)=>{ g.font='bold 120px DejaVu Sans'; g.fillStyle='#e05a8a'; g.strokeStyle='#211712'; g.lineWidth=10; g.strokeText('МУЗИКА',W/2,H/2); g.fillText('МУЗИКА',W/2,H/2); g.fillStyle='#3fbf5a'; g.beginPath(); g.arc(80,60,30,0,7); g.fill(); });
  plane(2.2,0.8,graf,TU-2.6,1.7,-2.58,{transparent:true});
  const signT=textTex(600,200,(g,W,H)=>{ g.fillStyle='#2f62c4'; g.fillRect(0,0,W,H); g.fillStyle='#fff'; g.font='bold 80px DejaVu Sans'; g.fillText('ВИХІД ↑',W/2,H/2+4); }); plane(1.0,0.34,signT,TU+3.6,2.2,-2.58);
  for(let i=0;i<7;i++) box(1.6,0.17,0.32,'#9a968e',TU-4.8,0.085+i*0.17,-2.4+i*0.0-0.0+(i*0.001));
  S.add(new THREE.PointLight('#e8f4ff',1.2,10,1.2)); }
// violin, bow and the open case
function makeViolin(){ const g=new THREE.Group(); const body=new THREE.Mesh(new THREE.SphereGeometry(0.09,12,10),toon('#a8501e')); body.scale.set(1.6,1,0.35); g.add(body);
  const neck=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.025,0.02),toon('#3a2418')); neck.position.set(0.22,0,0); g.add(neck); const head=new THREE.Mesh(new THREE.SphereGeometry(0.022,8,6),toon('#3a2418')); head.position.set(0.33,0,0); g.add(head);
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(g); return g; }
const violin=makeViolin(), violin2=makeViolin(); violin.scale.setScalar(0.72); violin2.scale.setScalar(0.72);
const fbow=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.5,6),toon('#3a2418')); scene.add(fbow); S.L0.push(fbow);
const fbow2=fbow.clone(); scene.add(fbow2);
const CASEX=TU+0.35, CASEZ=-1.35;
box(0.62,0.08,0.26,'#3a2418',CASEX,0.04,CASEZ); box(0.56,0.02,0.2,'#8a1f2b',CASEX,0.085,CASEZ,{cast:false}); const lid=box(0.62,0.02,0.26,'#3a2418',CASEX,0.21,CASEZ-0.14); lid.rotation.x=-1.2;
const money=[]; for(let i=0;i<26;i++){ const bill=i%3!==2; const m=bill?new THREE.Mesh(new THREE.BoxGeometry(0.13,0.006,0.065),toon(['#9fc8a0','#e8b4a0','#a8c4e8'][i%3])):new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.006,10),toon('#e8b730'));
  m.position.set(CASEX-0.22+((i*37)%9)/9*0.44,0.1+i*0.004,CASEZ-0.07+((i*53)%7)/7*0.14); m.rotation.y=(i*1.7)%3; m.visible=false; scene.add(m); money.push(m); }
const coin=cyl(0.02,0.02,0.006,'#e8b730',0,0,0); coin.visible=false;
const scroll=new THREE.Group(); { const r=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.3,10),toon('#efe2bc')); r.rotation.z=Math.PI/2; scroll.add(r); const s=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.04,8),toon('#a8262c')); s.position.y=-0.03; scroll.add(s); scroll.traverse(o=>{ if(o.isMesh){ o.castShadow=true; S.L0.push(o); } }); scene.add(scroll); scroll.visible=false; }
const phones=[0,1,2].map(()=>{ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.13,0.012),toon('#22262a')); g.add(b); const s=new THREE.Mesh(new THREE.PlaneGeometry(0.058,0.11),new THREE.MeshBasicMaterial({color:'#9fd8ff'})); s.position.z=0.007; g.add(s); scene.add(g); g.visible=false; return g; });
const noteT=textTex(128,128,(g,W,H)=>{ g.fillStyle='#211712'; g.font='bold 100px DejaVu Sans'; g.fillText('♪',W/2,H/2); });
const notes=[0,1,2,3].map(()=>sprite(noteT,0.16));
const burstT=(txt,col='#d23a2e')=>textTex(1024,420,(g,W,H)=>{ g.fillStyle='#fff6d6'; g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, r=i%2?0.42:0.5; g.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*H*r*0.95); } g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=14; g.stroke();
  g.fillStyle=col; g.font='bold 130px DejaVu Sans'; g.lineWidth=10; g.strokeText(txt,W/2,H/2+6); g.fillText(txt,W/2,H/2+6); });
const burstUv=sprite(burstT('УВАГА!'),1), burstWar=sprite(burstT('ВІЙНА!'),1);

// ---------- actors ----------
const actors=await S.loadActors(['specs/vitalik.json','specs/skrypalka.json','specs/perekhozha.json','specs/perekhozhyi.json','specs/stas.json','specs/miroslav.json','specs/dvoryanyn.json']);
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
const trV=track([
  {f0:0,f1:CUT.B,F:1,z:-0.8,pose:seqp([[0,M_(0,1,STX-0.3,{tilt:-0.1,hl:[0.15,-A0*0.5],hr:[0.25,-A0*0.25]})],[KYSH-6,M_(0,1,STX-0.3,{lean:0.1,tilt:0.2,hl:[-0.05,-A0*0.75],hr:[0.3,-A0*0.15]})],[DVI+6,G(0,'shrug',1,STX-0.3,DVI+6,CUT.B)]])},
  {f0:CUT.B,f1:CUT.C,F:1,z:-0.8,pose:W_(0,1,CUT.B,CUT.C,STX-1.4,STX+0.9,24,{lean:0.08})},
  {f0:CUT.C,f1:CUT.U,F:1,z:-1.55,pose:seqp([[CUT.C,W_(0,1,CUT.C,PLAYS+10,TU-2.8,TU-0.85,22)],[PLAYS+10,M_(0,1,TU-0.85,{tilt:-0.12,hl:[0.1,-A0*0.6],hr:[0.12,-A0*0.55]})],[NIHTO,M_(0,1,TU-0.85,{tilt:0.3,lean:0.1,hl:[0.05,-A0*0.8],hr:[0.05,-A0*0.8]})]])},
  {f0:CUT.C2,f1:CUT.F,F:1,z:-1.55,pose:seqp([[CUT.C2,M_(0,1,TU-0.85,{tilt:0.15})],[GIVE,W_(0,1,GIVE,GIVE+18,TU-0.85,TU-0.05,18)],[GIVE+18,M_(0,1,TU-0.05,{lean:0.5,sq:0.92,hl:[0.25,-A0*0.5],hr:[0.35,-A0*0.55]})],[USI,M_(0,1,TU-0.05,{tilt:-0.1})],[VOICE,G(0,'think',1,TU-0.05,VOICE,HER)],[HER,W_(0,1,HER,HER+16,TU-0.05,TU-0.85,18)],[HER+16,M_(0,1,TU-0.85,{lean:-0.08,hl:[0.1,-A0*0.5],hr:[0.2,A0*0.7]})],[UVAGA-4,G(0,'cheer',1,TU-0.85,UVAGA-4,PRYDV)],[PRYDV,G(0,'point',1,TU-0.85,PRYDV,STOP)],[STOP,M_(0,1,TU-0.85,{tilt:-0.1,hl:[-0.1,-A0*0.5],hr:[-0.12,-A0*0.45]})],[SLUH,G(0,'bow',1,TU-0.85,SLUH,FULL)],[FULL,G(0,'laugh',1,TU-0.85,FULL,CUT.F)]])},
  {f0:CUT.F,f1:TOTAL,F:-1,z:-1.9,pose:seqp([[CUT.F,M_(0,-1,RM-0.6,{tilt:0.15,hl:[0.25,-A0*0.15],hr:[0.26,-A0*0.42]})],[PARK,G(0,'scared',-1,RM-0.6,PARK,WAR)],[WAR,M_(0,-1,RM-0.6,{lean:0.05,tilt:-0.1,hl:[0.05,-A0*0.8],hr:[0.08,-A0*0.75]})],[VIYNA-6,G(0,'point',-1,RM-0.6,VIYNA-6,TOTAL)]])},
]);
// 1 · Olya
const A1=armL(1);
const play=(x,F=-1,o={})=>f=>mk(AA[1].P,F,{x,tilt:0.25,lean:-0.03,hl:[0.28,A1*0.62],hr:[0.1+0.14*Math.sin(f*0.28),A1*(0.32+0.05*Math.sin(f*0.28))],...o});
const trO=track([
  {f0:CUT.C,f1:CUT.U,F:-1,z:-1.95,pose:play(TU+0.95)},
  {f0:CUT.C2,f1:CUT.F,F:-1,z:-1.95,pose:seqp([[CUT.C2,play(TU+0.95)],[USI-6,M_(1,-1,TU+0.95,{tilt:0.1,hl:[0.28,A1*0.62],hr:[0.2,-A1*0.4]})],[USI+16,play(TU+0.95)],[PLACHE,G(1,'cry',-1,TU+0.95,PLACHE,VIRAL)],[VIRAL-12,M_(1,-1,TU+0.95,{tilt:0.15,hl:[0.25,A1*0.55],hr:[0.25,A1*0.5]})]])},
]);
// 2,3,4 · passers-by → audience
const A2=armL(2), A3=armL(3), A4=armL(4);
const filmP=(i,A,x,F)=>M_(i,F,x,{lean:0.04,hl:[0.28,A*0.25],hr:[0.25,A*0.3]});
const trP2=track([{f0:PASS-4,f1:COURT-3,F:-1,z:-0.7,pose:W_(2,-1,PASS-4,COURT-3,TU+3.0,TU-3.0,16,{lean:0.15})},{f0:STOP-10,f1:CUT.F,F:1,z:-0.85,pose:seqp([[STOP-10,W_(2,1,STOP-10,STOP+12,TU-3.2,TU-1.85,18)],[STOP+12,M_(2,1,TU-1.85,{})],[SMIY,G(2,'laugh',1,TU-1.85,SMIY,SLUH)],[SLUH,M_(2,1,TU-1.85,{tilt:0.15,hl:[0.15,-A2*0.6],hr:[0.2,A2*0.35]})]])}]);
const trP3=track([{f0:PASS+6,f1:COURT-3,F:1,z:-0.95,pose:W_(3,1,PASS+6,COURT-3,TU-3.0,TU+2.0,16,{lean:0.15})},{f0:STOP-6,f1:CUT.F,F:-1,z:-0.75,pose:seqp([[STOP-6,W_(3,-1,STOP-6,STOP+14,TU+3.2,TU+1.85,18)],[STOP+14,M_(3,-1,TU+1.85,{})],[ZNIM-4,filmP(3,A3,TU+1.85,-1)],[SLUH+10,M_(3,-1,TU+1.85,{tilt:0.2})]])}]);
const trP4=track([{f0:STOP-2,f1:CUT.F,F:-1,z:-1.05,pose:seqp([[STOP-2,W_(4,-1,STOP-2,STOP+16,TU+3.4,TU+2.6,18)],[STOP+16,M_(4,-1,TU+2.6,{})],[ZNIM,filmP(4,A4,TU+2.6,-1)],[FULL,G(4,'cheer',-1,TU+2.6,FULL,VIRAL)]])}]);
// 5,6 · flashback: the king rewards a court violinist with an estate
const A5=armL(5), A6=armL(6);
const throne=(o={})=>sitP(5,1,TH-0.05,0.72,{fl:[0.3,0.2,0],fr:[0.38,0.2,0],...o});
const trK=track([{f0:CUT.U,f1:CUT.C2,F:1,z:-2.62,pose:seqp([[CUT.U,throne({lean:-0.05,hl:[0.22,-A5*0.25],hr:[0.25,-A5*0.2]})],[MAYE-14,throne({lean:0.1,hl:[0.22,-A5*0.25],hr:[0.45,A5*0.05]})]])}]);
const trM=track([{f0:CUT.U,f1:CUT.C2,F:-1,z:-1.6,pose:seqp([[CUT.U,f=>mk(AA[6].P,-1,{x:TH+1.0,tilt:0.25,hl:[0.28,A6*0.62],hr:[0.1+0.14*Math.sin(f*0.28),A6*0.32]})],[MAYE-8,G(6,'bow',-1,TH+1.0,MAYE-8,CUT.C2)]])}]);
const TRACK=[trV,trO,trP2,trP3,trP4,trK,trM];
const EMO=[
  makeEmotionTrack([[0,'neutral'],[KYSH,'sad'],[DVI+6,'smug'],[CUT.B,'sad'],[DIVCH,'surprise'],[PLAYS,'happy'],[NIHTO,'sad'],[CUT.C2,'sad'],[USI,'happy'],[VOICE,'smug'],[UVAGA,'joy'],[STOP,'surprise'],[SLUH,'happy'],[FULL,'laugh'],[CUT.F,'joy'],[PARK,'shock'],[WAR,'anger'],[VIYNA,'rage']],[40,WALK+30,TUN+30,GIVE+20,HER+40,VIRAL+30]),
  makeEmotionTrack([[0,'happy'],[PASS,'sad'],[USI-6,'surprise'],[USI+16,'happy'],[STOP,'joy'],[PLACHE,'cry'],[VIRAL-12,'joy']],[TUN+40,PASS+40,STOP+30]),
  makeEmotionTrack([[0,'neutral'],[STOP,'surprise'],[SMIY,'laugh'],[SLUH,'happy']],[PASS+20,STOP+30]),
  makeEmotionTrack([[0,'neutral'],[STOP,'smug'],[ZNIM,'happy'],[SLUH+10,'joy']],[PASS+30,STOP+40]),
  makeEmotionTrack([[0,'neutral'],[ZNIM,'surprise'],[FULL,'joy']],[STOP+30]),
  makeEmotionTrack([[0,'happy'],[MAYE-14,'joy']],[COURT+20]),
  makeEmotionTrack([[0,'happy'],[MAYE,'joy']],[COURT+30]),
];
const env=T.lipsync&&T.lipsync.env||[];
const talkIn=(ranges)=>f=>{ for(const [a,b] of ranges) if(f>=a&&f<=b) return env[f]??0; return null; };
actors[0].man.setLife({talk:talkIn([[UVAGA-2,PE('herald')+2],[WD('war','завтра')-2,PE('war')+2]])});
actors[0].man.setFaceFx(faceFx(fx('sweat',KYSH,DVI+20),fx('question',DIVCH,PLAYS),fx('hearts',PLAYS+10,PASS),fx('sweat',NIHTO,CUT.U),fx('sparks',GOLOS,GOLOS+30),fx('exclamation',UVAGA,UVAGA+30),fx('hearts',SLUH,FULL+20),fx('exclamation',PARK,PARK+30),fx('steam',VIYNA,TOTAL)));
actors[1].man.setFaceFx(faceFx(fx('question',USI-6,USI+16),fx('hearts',FULL,FULL+40)));
actors[2].man.setFaceFx(faceFx(fx('hearts',SLUH,FULL)));
actors[4].man.setFaceFx(faceFx(fx('exclamation',ZNIM,ZNIM+30)));

// ---------- comic overlays ----------
S.counter({from:3,to:3,f0:4,f1:CUT.B-2,label:'КОРОЛЬ ЕПОХИ В ТІЛІ НОУНЕЙМА',style:'badge',prefix:'серія ',pos:'top-center'});
S.counter({from:200,to:200,f0:DVI,f1:CUT.B-2,label:'У КИШЕНІ',style:'score',suffix:' ₴',pos:'top-right'});
S.counter({from:0,to:0,f0:FUT,f1:CUT.U-2,label:'У ФУТЛЯРІ',style:'score',suffix:' ₴',pos:'top-right'});
S.flashback(CUT.U,CUT.C2,{sepia:0.6,vignette:0.6,grain:0.45,fade:6});
S.callout({target:[TH+0.6,1.3,-2.2],text:'маєток',f0:MAYE,f1:CUT.C2-2,dir:'tr'});
S.counter({from:0,to:0.2,f0:KOP,f1:GIVE-2,label:'У ФУТЛЯРІ',style:'score',decimals:2,suffix:' ₴',pos:'top-right'});
S.counter({from:0.2,to:200.2,f0:GIVE+18,f1:USI+6,label:'У ФУТЛЯРІ',style:'score',decimals:2,suffix:' ₴',pos:'top-right'});
S.counter({from:200,to:4800,f0:SLUH,f1:FULL+30,label:'У ФУТЛЯРІ',style:'score',suffix:' ₴',pos:'top-right'});
S.thoughtBubble(actors[0],{text:'меценат = голос',icon:'lightbulb',f0:GOLOS-10,f1:HER,side:'left'});
S.counter({from:0,to:1000000,f0:MIL-20,f1:COMM-4,label:'ПЕРЕГЛЯДИ',style:'score',pos:'top-center'});
S.phoneScreen({sender:'Коментарі · 1,0 млн',time:'23:58',messages:[{text:'Це ж той кур\'єр!',me:false,at:COMM+20},{text:'А завтра наш парк зносять під паркінг…',me:false,at:PARK-4}],f0:COMM,f1:WAR+10,side:'right',typing:false,battery:4,scale:0.85});
S.counter({from:4,to:4,f0:NEXT-2,f1:TOTAL,label:'ДАЛІ БУДЕ',style:'badge',prefix:'серія ',pos:'top-center'});

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sHook=sub(0,STX-0.3,-0.8), sWalk=sub(0,STX+0.2,-0.8);
const sVt=sub(0,TU-0.85,-1.55), sO=sub(1,TU+0.95,-1.95), P_case=pointSubject([CASEX,0.25,CASEZ],0.5), sVg=sub(0,TU-0.05,-1.55);
const sA2=sub(2,TU-1.85,-0.85), sA3=sub(3,TU+1.85,-0.75), sA4=sub(4,TU+2.6,-1.05);
const sK=sub(5,TH,-2.62), sMu=sub(6,TH+1.0,-1.6), sVf=sub(0,RM-0.6,-1.9);
const cam=autoCamera([
  {at:0,size:'MCU',subj:sHook,first:'flyin',move:'push',az:24,k:1.7,label:'hook: kept three orchestras — has 200 UAH'},
  {at:90,size:'MS',subj:sHook,move:'arc',az:-20,k:1.7,label:'hook: pull out'},
  {at:128,size:'MCU',subj:sHook,move:'push',az:16,k:1.7,label:'hook: 200'},
  {at:CUT.B,cut:true,size:'WS',subj:groupSubject(sWalk,sub(0,STX-1.0,-0.8)),move:'drift',az:22,k:1.7,label:'cut: night city'},
  {at:WALK+60,size:'MS',subj:sWalk,move:'arc',az:28,k:1.7,label:'walks the night'},
  {at:CUT.C,cut:true,size:'WS',subj:groupSubject(sub(0,TU-2.0,-1.55),sO),move:'push',az:22,k:1.7,label:'cut: underpass, the violinist'},
  {at:DIVCH,size:'MS',subj:sO,move:'push',az:-22,k:1.7,label:'girl with a violin'},
  {at:FUT+6,size:'MS',subj:groupSubject(sO,P_case),move:'push',az:-20,k:1.7,label:'empty case'},
  {at:PASS,size:'WS',subj:groupSubject(sVt,sO),move:'drift',az:24,k:1.7,label:'people rush past'},
  {at:CUT.U,cut:true,size:'MS',subj:groupSubject(sK,sMu),move:'arc',az:-24,k:1.7,label:'flash: an estate for such playing'},
  {at:CUT.U+30,size:'MS',subj:groupSubject(sK,sMu),move:'arc',az:6,k:1.7,label:'court listens'},
  {at:CUT.C2,cut:true,size:'MS',subj:groupSubject(sO,P_case),move:'push',az:20,k:1.7,label:'today — 20 kopecks'},
  {at:GIVE,size:'MS',subj:groupSubject(sVg,sO),move:'push',az:24,k:1.7,label:'he gives all 200'},
  {at:VOICE,size:'MCU',subj:sVg,move:'push',az:22,k:1.7,label:'MCU «a patron is a voice»'},
  {at:HER+10,size:'MS',subj:sVt,move:'push',az:26,k:1.7,label:'herald: «Attention!»'},
  {at:HER+120,size:'WS',subj:groupSubject(sVt,sO),move:'arc',az:-24,k:1.7,label:'the herald calls passers'},
  {at:STOP,size:'MS',subj:groupSubject(sVt,sO),move:'pull',az:20,k:1.7,label:'people stop, film, listen'},
  {at:ZNIM,size:'MS',subj:sA2,move:'push',az:24,k:1.7,label:'someone films'},
  {at:FULL,size:'MS',subj:groupSubject(sO,P_case),move:'push',az:-18,k:1.7,label:'the case is full; she cries'},
  {at:FULL+24,size:'MCU',subj:sO,move:'push',az:-16,k:1.7,label:'she cries'},
  {at:CUT.F,cut:true,size:'MS',subj:sVf,move:'drift',az:22,k:1.7,label:'cut: a million views'},
  {at:CUT.F+26,size:'MCU',subj:sVf,move:'pull',az:18,k:1.7,label:'views grow'},
  {at:COMM,size:'MS',subj:sVf,move:'arc',az:-20,k:1.7,label:'comments'},
  {at:PARK,size:'MCU',subj:sVf,move:'push',az:24,k:1.7,label:'MCU «park — under a parking lot»'},
  {at:VIYNA-8,size:'MCU',subj:sVf,move:'push',az:18,k:1.7,label:'«Tomorrow — war»'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:UVAGA,frames:8,amp:0.4}); impactShake(S,{at:VIYNA,frames:12,amp:0.6}); dutch(S,{from:VIYNA-4,to:TOTAL,deg:6});

// ---------- looks ----------
const LOOK={
  A:{fog:'#2e3346',near:10,far:50,hemi:1.0,sun:0.6,sunC:'#8aa0d8',sky:false,bg:'#1e2436'},
  B:{fog:'#2e3346',near:10,far:50,hemi:1.0,sun:0.6,sunC:'#8aa0d8',sky:false,bg:'#1e2436'},
  C:{fog:'#cfd6d4',near:7,far:28,hemi:1.9,sun:0.9,sunC:'#e8f4ff',sky:false},
  U:{fog:'#e9d3a6',near:8,far:34,hemi:2.1,sun:2.6,sunC:'#ffd49a',sky:false},
  F:{fog:'#3a3040',near:7,far:28,hemi:1.1,sun:0.25,sunC:'#8aa0d8',sky:false,lamp:2.4,win:'#1e2840'},
};
let curLook=null;
function look(t){ if(curLook===t) return; curLook=t; const L=LOOK[t]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=L.sky; lampL.intensity=L.lamp||0;
  if(roomWin&&L.win) roomWin.material.color.set(L.win); scene.background=new THREE.Color(L.bg||L.fog); }
const streetLamp=new THREE.PointLight('#ffcf8a',2.2,9,1.4); streetLamp.position.set(STX+0.4,2.6,-0.2); scene.add(streetLamp);

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const SFX=[
  {f:2,name:'whoosh',gain:-10},{f:DVI,name:'pop',gain:-8},{f:CUT.B,name:'footsteps',gain:-14},{f:CUT.C,name:'whoosh',gain:-12},{f:DIVCH,name:'ding',gain:-12},{f:FUT,name:'boing',gain:-12},
  {f:PASS,name:'footsteps',gain:-12},{f:PASS+10,name:'footsteps',gain:-12},{f:CUT.U,name:'whoosh',gain:-10},{f:MAYE,name:'paper',gain:-8},{f:CUT.C2,name:'whip',gain:-10},{f:KOP,name:'pop',gain:-10},
  {f:GIVE+20,name:'paper',gain:-8},{f:USI,name:'ding',gain:-8},{f:GOLOS,name:'ding',gain:-8},{f:UVAGA,name:'bell',gain:-6},{f:PRYDV,name:'swoosh',gain:-10},
  {f:SMIY,name:'laugh',gain:-12},{f:ZNIM,name:'beep',gain:-8},{f:SLUH+4,name:'chuckle',gain:-16},{f:FULL,name:'pop',gain:-8},{f:FULL+8,name:'pop',gain:-8},{f:FULL+16,name:'pop',gain:-8},{f:PLACHE,name:'gasp',gain:-12},
  {f:CUT.F,name:'whoosh',gain:-10},{f:MIL,name:'ding',gain:-6},{f:COMM+20,name:'beep',gain:-8},{f:PARK,name:'gasp',gain:-6},{f:VIYNA,name:'impact',gain:-4},{f:NEXT,name:'bell',gain:-8},
];
const KEYF=[6,DVI+10,WALK+30,TUN+20,FUT+10,PASS+20,COURT+20,MAYE+10,SOG+20,GIVE+30,USI+10,GOLOS,HER+30,UVAGA+10,STOP+30,ZNIM+10,SLUH+20,PLACHE+10,VIRAL+30,COMM+40,PARK+10,VIYNA+10,TOTAL-6];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map((t,i)=>[t[0]+i,t[1]])),setting:'custom',actors:actors.length,vo:'scene/king3/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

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
  // violins + bows (Olya; the court violinist)
  const fiddle=(i,vio,bw)=>{ vio.visible=false; bw.visible=false; if(!H[i]) return; const F=H[i].st.F; const nk=H[i].neck, L=H[i].L, Rh=H[i].R;
    vio.visible=true; vio.position.set(nk[0]*0.35+L[0]*0.65+n[0]*0.07,Math.min(nk[1]-0.1,(nk[1]+L[1])/2),nk[2]*0.35+L[2]*0.65+n[2]*0.07); vio.rotation.set(0,nAng+(F>0?0:Math.PI),F>0?0.35:-0.35);
    bw.visible=true; atHand(bw,Rh,0.15,0); bw.rotation.set(0,0,Math.PI/2+(F>0?-0.5:0.5)); };
  const olyaPlays=tk==='C'&&!(f>=USI-6&&f<USI+16)&&!(f>=PLACHE&&f<VIRAL);
  if(olyaPlays||tk==='C') fiddle(1,violin,fbow); else { violin.visible=false; fbow.visible=false; }
  if(tk==='U') fiddle(6,violin2,fbow2); else { violin2.visible=false; fbow2.visible=false; }
  // notes float while she plays
  notes.forEach((nt,k)=>{ nt.visible=false; const on=(tk==='C'&&olyaPlays&&H[1])||(tk==='U'&&H[6]&&f<MAYE-8); if(!on) return; const who=tk==='C'?1:6; const t=((f+k*13)%52)/52; nt.visible=true; nt.position.set(H[who].head[0]+0.25+t*0.5*(k%2?1:-0.4),H[who].head[1]+0.1+t*0.7,H[who].head[2]+0.1); nt.material.opacity=1-t; const s=0.12+0.05*t; nt.scale.set(s,s,1); });
  // case money
  let nMoney=0; if(tk==='C'){ if(f>=GIVE+18) nMoney=3; if(f>=SLUH) nMoney=Math.min(26,3+Math.floor((f-SLUH)/4)); }
  money.forEach((m,k)=>m.visible=k<nMoney);
  coin.visible=false; if(tk==='C'&&f>=KOP-6&&f<KOP+10){ const t=sstep(KOP-6,KOP+4,f); coin.visible=true; coin.position.set(CASEX+0.6-0.6*t,0.9*(1-t)+0.12,CASEZ+0.4*(1-t)); }
  // scroll «маєток» passes from the king to the violinist
  scroll.visible=false; if(tk==='U'&&H[5]&&f>=MAYE-14){ scroll.visible=true; atHand(scroll,H[5].R,0.12,0.02); scroll.rotation.set(0,nAng,0); }
  // phones: audience films; Vitalik reads comments at home
  phones.forEach(p=>p.visible=false);
  if(tk==='C'&&f>=ZNIM-4){ [[3,0],[4,1]].forEach(([i,k])=>{ if(!H[i]) return; const ph=phones[k]; ph.visible=true; const m=[(H[i].L[0]+H[i].R[0])/2,(H[i].L[1]+H[i].R[1])/2,(H[i].L[2]+H[i].R[2])/2]; ph.position.set(m[0]+n[0]*0.13,m[1]+0.04,m[2]+n[2]*0.13); ph.rotation.set(0,nAng+Math.PI,0); }); }
  if(tk==='F'&&H[0]&&f<WAR+6){ phones[2].visible=true; atHand(phones[2],H[0].R,0.13,0.05); phones[2].rotation.set(0,nAng,0); }
  tunLights.forEach((l,k)=>{ l.material.color.set(k===3&&Math.floor(f/7)%5===0?'#9aa4a8':'#f4fbff'); });
  [burstUv,burstWar].forEach(b=>b.visible=false);
  const shout=(spr,p,f0,f1,s=0.34)=>{ if(f<f0||f>f1) return; const k=sstep(f0,f0+5,f)*(1-sstep(f1-5,f1,f)); spr.visible=k>0.01; const sc=(s+0.04*Math.sin((f-f0)*0.7))*k; spr.scale.set(sc*1.6,sc*0.66,1); spr.position.set(...p); };
  if(tk==='C'&&H[0]) shout(burstUv,headTop(0,0.6),UVAGA-2,UVAGA+30,0.38);
  if(tk==='F'&&H[0]) shout(burstWar,headTop(0,0.55),VIYNA-2,TOTAL,0.36);
  // crowns: the real one on the king in the flashback, the ghost over Vitalik at the herald moment and at «war»
  crown.visible=false; if(H[5]){ crown.visible=true; crown.position.set(...headTop(5,AA[5].P.HR*0.95+0.03)); crown.rotation.set(0,0,-0.05); }
  ghost.visible=false; ghostGlow.visible=false;
  if(H[0]&&((tk==='C'&&f>=UVAGA&&f<STOP)||(tk==='F'&&f>=WAR))){ const p=headTop(0,AA[0].P.HR+0.1+0.015*Math.sin(f*0.15)); ghost.visible=true; ghost.position.set(...p); ghost.rotation.y=f*0.04; ghost.scale.setScalar(0.75); ghostGlow.visible=true; ghostGlow.position.set(...p); const gs=0.32+0.04*Math.sin(f*0.3); ghostGlow.scale.set(gs,gs,1); }
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
