// scene/chat/main.js — «Не той чат» (shorts, narrated, ElevenLabs voice, ~35 s).
// Locations far apart on x: OFFICE (x 0; also the sepia «quit» fantasy) · BUS (x -100, sepia «move away») · PARTY = office decorated (x -200).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { buildLocation } from '../../engine/locations.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, gesture, fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';

const S=createStage({setting:'empty', autoHaze:true, seed:47});
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/chat/vo_timing.json',{seconds:35.4});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—…]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats ----------
const STOP=WD('hook','стоп'), NADI=WD('hook','надіслати'), ZHYT=WD('hook','життя'), WANT=PS('want'), NASH=WD('want','наш'), DINO=WD('want','динозавр');
const MISS=PS('miss'), PROM=WD('miss','промахнувся'), CHAT=PS('chat'), POLET=WD('chat','полетіло'), SOROK=WD('chat','сорок'), IBOS=WD('chat','бос');
const READ=PS('read'), DRUK=WD('read','друкує'), PANIC=PS('panic'), PODUM=WD('panic','подумки'), ZVIL=WD('panic','звільнитись'), PEREI=WD('panic','переїхати'), ZMIN=WD('panic','змінити');
const REPLY=PS('reply'), NAR=WD('reply','нарешті'), PHOTO=PS('photo'), KOST=WD('photo','костюмі'), NOW=PS('now'), HOL=WD('now','головний'), MORAL=PS('moral'), KOMU=WD('moral','кому'), ABO=WD('moral','або');
const CUT={U1:PODUM-4, U2:PODUM-4, B:REPLY-4, P:PHOTO-3, C:NOW-3};
const TAKES=[['A',0,CUT.U2],['U2',CUT.U2,CUT.B],['B',CUT.B,CUT.P],['P',CUT.P,TOTAL]];
const takeAt=f=>{ for(const t of TAKES) if(f>=t[1]&&f<t[2]) return t[0]; return 'P'; };

// ---------- helpers ----------
const OF=0, BX=-100, PX=-200;
const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.parent){ o.parent.add(m); m.castShadow=true; m.receiveShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function textTex(w,h,draw){ return ctex(w,h,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; draw(g,W,H); }); }
function plane(w,h,tex,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!!o.transparent,side:THREE.DoubleSide,fog:o.fog??true})); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; (o.parent||scene).add(m); return m; }
const sprite=(map,s=1)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false})); m.scale.set(s,s,1); m.layers.set(1); m.visible=false; scene.add(m); return m; };
const shadowAll=g=>g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; S.L0.push(o); } });
function placeLoc(name,DX,setting=false){ const before=new Set(scene.children); if(setting) S.buildSetting(name); else buildLocation(S,name,S.built); for(const c of [...scene.children]) if(!before.has(c)) c.position.x+=DX; }
placeLoc('office',OF);
placeLoc('bus',BX); const busScroll=S.built.busScroll;
placeLoc('office',PX);

// party decorations at PX
{ const banT=textTex(1024,200,(g,W,H)=>{ g.fillStyle='#d23a2e'; g.fillRect(0,0,W,H); g.fillStyle='#f6e7c8'; g.fillRect(8,8,W-16,H-16); g.fillStyle='#d23a2e'; g.font='bold 120px DejaVu Sans'; g.fillText('КОРПОРАТИВ',W/2,H/2+6); });
  plane(2.6,0.5,banT,PX+0.6,2.75,-3.46);
  const cols=['#e8a12a','#d23a2e','#3fa0a0','#2f62c4','#5aa040'];
  for(let i=0;i<9;i++){ const b=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,12),toon(cols[i%5])); b.scale.y=1.2; b.position.set(PX-3.0+i*0.72+(i%2)*0.2,2.3+(i%3)*0.35,-3.2+(i%2)*0.25); scene.add(b); S.L0.push(b);
    const s=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,1.4,4),toon('#f6efe2')); s.position.set(b.position.x,b.position.y-0.85,b.position.z); scene.add(s); }
  for(let i=0;i<14;i++){ const fl=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.18,3),new THREE.MeshBasicMaterial({color:cols[i%5],side:THREE.DoubleSide})); fl.rotation.x=Math.PI; fl.position.set(PX-3.2+i*0.5,3.25-Math.sin(i/13*Math.PI)*0.25,-3.4); scene.add(fl); }
  const cake=new THREE.Group(); const c1=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.16,20),toon('#f6e7c8')); c1.position.y=0.86; cake.add(c1); const c2=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,0.12,20),toon('#e98aa0')); c2.position.y=1.0; cake.add(c2);
  cake.position.set(PX+1.45,0,-2.2); shadowAll(cake); scene.add(cake); }

// props
const mkPhone=()=>{ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.075,0.14,0.014),toon('#22262a')); g.add(b); const s=new THREE.Mesh(new THREE.PlaneGeometry(0.062,0.118),new THREE.MeshBasicMaterial({color:'#9fd8ff'})); s.position.z=0.008; g.add(s); scene.add(g); g.visible=false; return g; };
const phones=[mkPhone(),mkPhone(),mkPhone(),mkPhone()];
const boxT=textTex(256,160,(g,W,H)=>{ g.fillStyle='#c49a62'; g.fillRect(0,0,W,H); g.fillStyle='#211712'; g.font='bold 54px DejaVu Sans'; g.fillText('МОЇ РЕЧІ',W/2,H/2+4); });
const cbox=new THREE.Group(); { const b=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.28,0.3),toon('#c49a62')); cbox.add(b); const lb=new THREE.Mesh(new THREE.PlaneGeometry(0.36,0.2),new THREE.MeshBasicMaterial({map:boxT})); lb.position.z=0.152; cbox.add(lb);
  const pl=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.04,0.12,10),toon('#b5563a')); pl.position.set(0.1,0.18,0); cbox.add(pl); const lf=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),toon('#5aa040')); lf.position.set(0.1,0.29,0); cbox.add(lf); shadowAll(cbox); scene.add(cbox); cbox.visible=false; }
const suitcase=new THREE.Group(); { const b=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.55,0.2),toon('#7a1f2b')); b.position.y=0.3; suitcase.add(b); const h=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.04,0.04),toon('#211712')); h.position.y=0.6; suitcase.add(h);
  for(const x of [-0.13,0.13]){ const w=new THREE.Mesh(new THREE.SphereGeometry(0.03,8,6),toon('#211712')); w.position.set(x,0.03,0); suitcase.add(w); } shadowAll(suitcase); scene.add(suitcase); suitcase.position.set(BX+0.1,0,0.25); }
const tail=new THREE.Group(); { const c=new THREE.Mesh(new THREE.ConeGeometry(0.11,0.55,10),toon('#5aa040')); c.rotation.z=Math.PI/2; c.position.x=-0.27; tail.add(c); shadowAll(tail); scene.add(tail); tail.visible=false; }
const spikes=new THREE.Group(); { for(let i=0;i<4;i++){ const c=new THREE.Mesh(new THREE.ConeGeometry(0.045,0.12,4),toon('#e8a12a')); const a=(i-1.5)*0.42; c.position.set(Math.sin(a)*0.2,Math.cos(a)*0.2,0); c.rotation.z=-a; spikes.add(c); } shadowAll(spikes); scene.add(spikes); spikes.visible=false; }
const hats=[0,1,2,3].map((k)=>{ const m=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.22,14),toon(['#e8a12a','#d23a2e','#2f62c4','#3fa0a0'][k])); shadowAll(m); scene.add(m); m.visible=false; return m; });
const clip=new THREE.Group(); { const b=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.27,0.015),toon('#8a5a32')); clip.add(b); const p=new THREE.Mesh(new THREE.PlaneGeometry(0.17,0.21),new THREE.MeshBasicMaterial({map:textTex(170,210,(g,W,H)=>{ g.fillStyle='#fbf3df'; g.fillRect(0,0,W,H); g.fillStyle='#211712'; g.font='bold 22px DejaVu Sans'; g.fillText('ПЛАН',W/2,28); g.font='18px DejaVu Sans'; ['☐ торт','☐ кульки','☐ динозавр'].forEach((t,i)=>g.fillText(t,W/2,70+i*40)); })})); p.position.z=0.009; clip.add(p); shadowAll(clip); scene.add(clip); clip.visible=false; }
const burstT=(txt,col='#d23a2e',fs=130)=>textTex(1024,420,(g,W,H)=>{ g.fillStyle='#fff6d6'; g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, r=i%2?0.42:0.5; g.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*H*r*0.95); } g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=14; g.stroke();
  g.fillStyle=col; g.font='bold '+fs+'px DejaVu Sans'; g.lineWidth=10; g.strokeText(txt,W/2,H/2+6); g.fillText(txt,W/2,H/2+6); });
const bStop=sprite(burstT('СТОП!','#d23a2e',190),1), bSent=sprite(burstT('НАДІСЛАНО','#2f62c4',120),1), bOy=sprite(burstT('ОЙ…','#d23a2e',170),1), bHa=sprite(burstT('ХА-ХА!','#3f8a5c',150),1);
const bMor=sprite(burstT('ПЕРЕВІРЯЙ, КОМУ ПИШЕШ!','#2f62c4',66),1), bAbo=sprite(burstT('…АБО ЗНАЙДИ ТАКОГО БОСА!','#3f8a5c',62),1);
const flashT=ctex(64,64,g=>{ g.fillStyle='#ffffff'; g.fillRect(0,0,64,64); }); const flash=sprite(flashT,1);
const conf=[]; for(let i=0;i<46;i++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(0.05,0.03),new THREE.MeshBasicMaterial({color:['#e8a12a','#d23a2e','#f6efe2','#2f62c4','#5aa040'][i%5],side:THREE.DoubleSide})); m.visible=false; scene.add(m); conf.push(m); }

// ---------- actors ----------
const actors=await S.loadActors(['specs/andriy.json','specs/andriy_vasyl.json','specs/bos.json','specs/bos_dino.json','specs/oksana.json','specs/taras.json']);
const AA=actors.map(a=>({P:a.man.prop,M:a.man.spec.motion}));
const armL=i=>AA[i].P.LUA+AA[i].P.LLA;
function mixPose(a,b,t){ const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; if(Array.isArray(vb)) o[k]=vb.map((v,j)=>typeof v==='number'?lerp(va[j]??v,v,t):v); else if(typeof vb==='number') o[k]=lerp(va,vb,t); else o[k]=t<0.5?va:vb; } return o; }
const seqp=(list,bl=7)=>f=>{ let i=0; while(i+1<list.length&&f>=list[i+1][0]) i++; const cur=list[i][1](f); if(i>0&&f<list[i][0]+bl){ return mixPose(list[i-1][1](f),cur,sstep(list[i][0],list[i][0]+bl,f)); } return cur; };
function track(segs){ return f=>{ for(const s of segs){ if(f>=s.f0&&f<s.f1) return {F:s.F,z:s.z,p:s.pose(f)}; } return null; }; }
const G=(i,name,F,x,f0,f1,o)=>gesture(name,AA[i].P,AA[i].M,F,x,f0,f1,o);
const M_=(i,F,x,o={})=>()=>mk(AA[i].P,F,{x,...o});
const W_=(i,F,f0,f1,x0,x1,T=20,o={})=>walker(AA[i].P,AA[i].M,f0,f1,F*x0,F*x1,T,o);
const A=actors.map((_,i)=>armL(i));
const ph=(i,F,x,o={})=>M_(i,F,x,{tilt:0.18,hl:[0.2,-A[i]*0.28],hr:[0.23,-A[i]*0.22],...o});   // looking at a phone held in both hands
const dance=(i,F,x,o={})=>f=>mk(AA[i].P,F,{x,hy:0.03*Math.abs(Math.sin(f*0.25)),tilt:0.12*Math.sin(f*0.25),hl:[0.12,A[i]*(0.55+0.3*Math.sin(f*0.25))],hr:[0.1,A[i]*(0.55-0.3*Math.sin(f*0.25))],...o});

// staging
const AX=OF-0.9, AZ=-1.3, OX=OF+0.1, OZ=-1.4, TX=OF+0.95, TZ=-1.25, BSX=OF+1.95, BSZ=-1.15;
const VBX=BX+0.45, VBZ=0.05;
const P_A=PX-0.55, P_B=PX+0.35, P_O=PX+1.15, P_T=PX-1.35, PZ=-1.7;
// 0 · Andriy
const trA=track([
  {f0:0,f1:CUT.U1,F:1,z:AZ,pose:seqp([[0,ph(0,1,AX,{lean:0.05})],[ZHYT,ph(0,1,AX,{tilt:0.25,lean:0.08})],[WANT,ph(0,1,AX,{tilt:0.12})],[DINO,G(0,'laugh',1,AX,DINO,MISS)],[MISS,ph(0,1,AX,{tilt:0.2})],[PROM,G(0,'scared',1,AX,PROM,CHAT+10)],[CHAT+10,ph(0,1,AX,{tilt:0.25,lean:0.1})],
    [SOROK,ph(0,1,AX,{tilt:0.1,lean:-0.06,sq:0.97})],[READ,ph(0,1,AX,{tilt:0.3,lean:0.12})],[DRUK,G(0,'scared',1,AX,DRUK,PANIC)],[PANIC,ph(0,1,AX,{tilt:0.05,lean:-0.1,sq:0.95})]])},
  {f0:CUT.U2,f1:ZMIN+4,F:-1,z:VBZ,pose:seqp([[CUT.U2,M_(0,-1,VBX,{lean:0.04,tilt:0.15,hl:[0.24,-A[0]*0.12],hr:[0.26,-A[0]*0.08]})],[PEREI,M_(0,-1,VBX,{lean:-0.05,tilt:0.12,hl:[0.05,A[0]*0.85],hr:[-0.05,-A[0]*0.8]})]])},
  {f0:CUT.B,f1:CUT.P,F:1,z:AZ,pose:seqp([[CUT.B,ph(0,1,AX,{tilt:0.3,lean:0.1,sq:0.96})],[NAR,ph(0,1,AX,{tilt:0.15,lean:-0.08})],[NAR+28,G(0,'cheer',1,AX,NAR+28,CUT.P)]])},
  {f0:CUT.P,f1:CUT.C,F:1,z:PZ,pose:seqp([[CUT.P,G(0,'laugh',1,P_A,CUT.P,KOST+20)],[KOST+20,dance(0,1,P_A)]])},
  {f0:CUT.C,f1:TOTAL,F:1,z:PZ,pose:seqp([[CUT.C,M_(0,1,P_A,{hl:[0.22,-A[0]*0.15],hr:[0.1,-A[0]*0.6]})],[HOL,M_(0,1,P_A,{tilt:-0.15,lean:-0.05,hl:[0.22,-A[0]*0.15],hr:[0.1,-A[0]*0.6]})],[MORAL+10,G(0,'point',1,P_A,MORAL+10,ABO)],[ABO,M_(0,1,P_A,{tilt:-0.1,hl:[0.22,-A[0]*0.15],hr:[0.1,-A[0]*0.6]})],[ABO+18,G(0,'wave',1,P_A,ABO+18,TOTAL)]])},
]);
// 1 · Andriy in disguise («Василь»)
const trV=track([{f0:ZMIN+4,f1:CUT.B,F:-1,z:VBZ,pose:M_(1,-1,VBX,{lean:-0.05,tilt:-0.12,hl:[0.05,A[1]*0.85],hr:[0.2,A[1]*0.05]})}]);
// 2 · boss (office)
const trBs=track([
  {f0:0,f1:CUT.U1,F:-1,z:BSZ,pose:seqp([[0,M_(2,-1,BSX,{hl:[0.08,-A[2]*0.6],hr:[0.12,-A[2]*0.55]})],[IBOS-14,ph(2,-1,BSX,{tilt:0.15})],[READ+10,ph(2,-1,BSX,{tilt:0.22,lean:0.08})],[DRUK,ph(2,-1,BSX,{tilt:0.3,lean:0.1,hr:[0.26,-A[2]*0.15]})]])},
  {f0:CUT.B,f1:CUT.P,F:-1,z:BSZ,pose:seqp([[CUT.B,ph(2,-1,BSX,{tilt:0.25})],[NAR,G(2,'laugh',-1,BSX,NAR,CUT.P)]])},
]);
// 3 · boss in the dino costume (party)
const trDn=track([
  {f0:CUT.P,f1:CUT.C,F:-1,z:PZ-0.15,pose:seqp([[CUT.P,M_(3,-1,P_B,{hy:0.02,lean:0.12,hl:[0.25,A[3]*0.15],hr:[0.3,A[3]*0.25],tilt:-0.15})],[KOST,G(3,'cheer',-1,P_B,KOST,NOW)],[NOW-8,dance(3,-1,P_B)]])},
  {f0:CUT.C,f1:TOTAL,F:-1,z:PZ-0.15,pose:seqp([[CUT.C,dance(3,-1,P_B)],[MORAL,M_(3,-1,P_B,{tilt:0.1})],[ABO,G(3,'cheer',-1,P_B,ABO,ABO+40)],[ABO+40,dance(3,-1,P_B)]])},
]);
// 4 · Oksana, 5 · Taras
const trO=track([
  {f0:0,f1:CUT.U1,F:-1,z:OZ,pose:seqp([[0,M_(4,-1,OX,{hl:[0.2,-A[4]*0.3],hr:[0.1,-A[4]*0.6]})],[POLET+8,ph(4,-1,OX)],[SOROK+14,M_(4,-1,OX,{tilt:-0.2,lean:-0.05,hl:[0.2,-A[4]*0.3],hr:[0.25,A[4]*0.3]})],[READ+6,G(4,'facepalm',-1,OX,READ+6,PANIC)],[PANIC,M_(4,-1,OX,{tilt:-0.15,hl:[0.2,-A[4]*0.3],hr:[0.25,A[4]*0.3]})]])},
  {f0:CUT.B,f1:CUT.P,F:-1,z:OZ,pose:seqp([[CUT.B,ph(4,-1,OX)],[NAR+10,G(4,'laugh',-1,OX,NAR+10,CUT.P)]])},
  {f0:CUT.P,f1:TOTAL,F:-1,z:PZ,pose:seqp([[CUT.P,G(4,'laugh',-1,P_O,CUT.P,KOST+10)],[KOST+10,dance(4,-1,P_O)]])},
]);
const trT=track([
  {f0:0,f1:CUT.U1,F:-1,z:TZ,pose:seqp([[0,M_(5,-1,TX,{hl:[0.1,-A[5]*0.6],hr:[0.12,-A[5]*0.55]})],[POLET+14,ph(5,-1,TX)],[SOROK+20,M_(5,-1,TX,{tilt:-0.25,lean:-0.08,hl:[0.25,A[5]*0.2],hr:[0.2,-A[5]*0.3]})],[READ,G(5,'scared',-1,TX,READ,PANIC)],[PANIC,M_(5,-1,TX,{tilt:-0.15})]])},
  {f0:CUT.B,f1:CUT.P,F:-1,z:TZ,pose:seqp([[CUT.B,ph(5,-1,TX)],[NAR+6,G(5,'shrug',-1,TX,NAR+6,CUT.P)]])},
  {f0:CUT.P,f1:TOTAL,F:1,z:PZ+0.1,pose:seqp([[CUT.P,G(5,'cheer',1,P_T,CUT.P,KOST+10)],[KOST+10,dance(5,1,P_T)]])},
]);
const TRACK=[trA,trV,trBs,trDn,trO,trT];
const EMO=[
  makeEmotionTrack([[0,'fear'],[WANT,'smug'],[DINO,'laugh'],[MISS,'surprise'],[PROM,'shock'],[SOROK,'fear'],[READ,'shock'],[PANIC,'fear'],[CUT.U1,'cry'],[CUT.U2,'sad'],[CUT.B,'fear'],[NAR,'surprise'],[NAR+28,'joy'],[CUT.P,'laugh'],[CUT.C,'happy'],[HOL,'smug'],[ABO,'joy']],[60,WANT+30,CHAT+40,REPLY+20,NOW+20,MORAL+30]),
  makeEmotionTrack([[0,'smug']],[ZMIN+20]),
  makeEmotionTrack([[0,'neutral'],[IBOS,'surprise'],[DRUK,'neutral'],[NAR,'laugh']],[READ+20]),
  makeEmotionTrack([[0,'joy'],[NOW,'happy'],[ABO,'joy']],[KOST+20,MORAL+10]),
  makeEmotionTrack([[0,'neutral'],[SOROK+14,'surprise'],[READ+6,'shock'],[NAR+10,'laugh'],[CUT.P,'laugh'],[NOW,'happy']],[CHAT+20,REPLY+30]),
  makeEmotionTrack([[0,'neutral'],[SOROK+20,'shock'],[READ,'fear'],[NAR+6,'surprise'],[CUT.P,'joy']],[CHAT+30,REPLY+40]),
];
actors[0].man.setFaceFx(faceFx(fx('sweat',0,ZHYT+10),fx('exclamation',PROM,PROM+30),fx('sweat',READ,CUT.U1),fx('red_face',DRUK,PANIC),fx('sweat',CUT.B,NAR),fx('hearts',NAR+28,CUT.P),fx('blush',HOL,MORAL)));
actors[2].man.setFaceFx(faceFx(fx('question',IBOS+4,DRUK)));
actors[4].man.setFaceFx(faceFx(fx('exclamation',SOROK+14,SOROK+40)));

// ---------- comic overlays ----------
S.counter({from:1.0,to:0.0,f0:STOP+20,f1:ZHYT,label:'ДО «НАДІСЛАТИ»',style:'timer',decimals:1,suffix:' с',pos:'top-center'});
S.callout({target:[AX+0.25,1.0,AZ],text:'НАДІСЛАТИ',f0:NADI-4,f1:ZHYT+14,dir:'tr'});
S.phoneScreen({sender:'Сашко (друг)',time:'14:07',messages:[{text:'Наш бос — справжній динозавр',me:true,at:NASH}],f0:WANT+6,f1:MISS+12,side:'right',battery:23,scale:0.62});
S.phoneScreen({sender:'РОБОЧИЙ ЧАТ · 47',time:'14:07',messages:[{text:'Наш бос — справжній динозавр',me:true,at:CHAT+4}],f0:CHAT,f1:READ-2,side:'right',battery:23,scale:0.62});
S.counter({from:47,to:47,f0:SOROK-2,f1:READ-4,label:'УЧАСНИКІВ',style:'score',pos:'top-left'});
S.phoneScreen({sender:'РОБОЧИЙ ЧАТ · 47',time:'14:08',messages:[{text:'Наш бос — справжній динозавр ✓✓',me:true},{text:'Прочитано: 47',me:false,at:READ+8}],f0:READ-2,f1:CUT.U1-2,side:'right',typing:true,battery:21,scale:0.62});
S.callout({target:[BSX,1.45,BSZ],text:'бос друкує…',f0:DRUK,f1:CUT.U1-2,dir:'tl'});
S.thoughtBubble(actors[0],{text:'мені кінець',icon:'skull',f0:PANIC+4,f1:CUT.U1-1,side:'left'});
S.flashback(CUT.U1,CUT.B,{sepia:0.7,vignette:0.6,grain:0.45,fade:4});
S.counter({from:1,to:1,f0:CUT.U2+2,f1:PEREI-2,label:'ЗВІЛЬНИТИСЬ',style:'badge',prefix:'план ',pos:'top-center'});
S.counter({from:2,to:2,f0:PEREI,f1:ZMIN-2,label:'ПЕРЕЇХАТИ',style:'badge',prefix:'план ',pos:'top-center'});
S.counter({from:3,to:3,f0:ZMIN,f1:CUT.B-1,label:'НОВЕ ІМ\'Я: ВАСИЛЬ',style:'badge',prefix:'план ',pos:'top-center'});
S.phoneScreen({sender:'РОБОЧИЙ ЧАТ · 47',time:'14:09',messages:[{text:'Наш бос — справжній динозавр ✓✓',me:true},{text:'Бос: Нарешті хтось помітив!',me:false,at:NAR}],f0:CUT.B+2,f1:PHOTO,side:'right',battery:20,scale:0.62});
S.callout({target:[P_B,1.55,PZ-0.15],text:'бос',f0:KOST-4,f1:NOW-6,dir:'tr'});
S.callout({target:[P_A,1.5,PZ],text:'головний по корпоративах',f0:HOL,f1:MORAL-4,dir:'tl'});

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sA=sub(0,AX,AZ), sO=sub(4,OX,OZ), sT=sub(5,TX,TZ), sB=sub(2,BSX,BSZ), P_ph=pointSubject([AX+0.25,1.0,AZ],0.4);
const sAw=sub(0,OF-0.1,-1.3), sAb=sub(0,VBX,VBZ), sVb=sub(1,VBX,VBZ);
const sAp=sub(0,P_A,PZ), sD=sub(3,P_B,PZ-0.15), sOp=sub(4,P_O,PZ), sTp=sub(5,P_T,PZ+0.1);
const cam=autoCamera([
  {at:0,size:'MS',subj:sA,move:'push',az:22,k:1.7,label:'hook: STOP! thumb over «send»'},
  {at:NADI-8,size:'INSERT',subj:P_ph,move:'push',az:-16,k:1.7,label:'INSERT the phone'},
  {at:ZHYT,size:'MS',subj:groupSubject(sA,sO),move:'pull',az:24,k:1.7,label:'his life will change forever'},
  {at:WANT,size:'MCU',subj:sA,move:'arc',az:-20,k:1.7,label:'message to a friend'},
  {at:MISS-4,size:'INSERT',subj:P_ph,move:'push',az:16,k:1.7,label:'the finger slips'},
  {at:CHAT,size:'MS',subj:sA,move:'push',az:-18,k:1.7,label:'WORK CHAT'},
  {at:SOROK-6,size:'MS',subj:groupSubject(sA,sO,sT),move:'arc',az:22,k:1.7,label:'47 people turn'},
  {at:IBOS-6,size:'MS',subj:sB,move:'push',az:-20,k:1.7,label:'and the boss'},
  {at:READ+6,size:'MS',subj:groupSubject(sT,sB),move:'arc',az:20,k:1.7,label:'two blue ticks'},
  {at:DRUK-4,size:'MCU',subj:sA,move:'push',az:-22,k:1.7,label:'the boss is typing'},
  {at:CUT.U2,cut:true,size:'MS',subj:sAb,move:'push',az:-20,k:1.7,label:'fantasy: quit, move away'},
  {at:ZMIN,size:'MCU',subj:sVb,move:'arc',az:18,k:1.7,label:'fantasy: new name'},
  {at:CUT.B,cut:true,size:'MCU',subj:sA,move:'push',az:20,k:1.7,label:'cut: the reply'},
  {at:NAR+4,size:'MS',subj:groupSubject(sO,sT,sB),move:'arc',az:-22,k:1.7,label:'«finally someone noticed!»'},
  {at:NAR+30,size:'MS',subj:groupSubject(sA,sO),move:'push',az:20,k:1.7,label:'Andriy relieved'},
  {at:CUT.P,cut:true,size:'MS',subj:sD,move:'push',az:-18,k:1.7,label:'FLASH: the boss in a dino costume'},
  {at:KOST+6,size:'MS',subj:groupSubject(sAp,sD,sOp),move:'arc',az:22,k:1.7,label:'party'},
  {at:NOW-3,size:'MS',subj:groupSubject(sTp,sAp),move:'push',az:20,k:1.7,label:'now: head of parties'},
  {at:HOL+10,size:'MS',subj:groupSubject(sAp,sD),move:'arc',az:-18,k:1.7,label:'clipboard'},
  {at:MORAL+6,size:'MS',subj:sAp,move:'push',az:16,k:1.7,label:'moral: check the chat'},
  {at:ABO-4,size:'MS',subj:groupSubject(sAp,sD),move:'arc',az:-22,k:1.7,label:'…or find such a boss'},
  {at:ABO+40,size:'MS',subj:groupSubject(sAp,sD),move:'drift',az:20,k:1.7,label:'end'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:STOP,frames:8,amp:0.5}); impactShake(S,{at:PROM,frames:8,amp:0.4}); impactShake(S,{at:POLET,frames:6,amp:0.3}); impactShake(S,{at:PHOTO,frames:6,amp:0.3});
dutch(S,{from:0,to:ZHYT,deg:6}); dutch(S,{from:DRUK-4,to:CUT.U1,deg:7});

// ---------- looks ----------
const LOOK={
  A:{fog:'#e6e8ea',near:7,far:30,hemi:2.1,sun:1.6,sunC:'#f4f6ff'},
  U1:{fog:'#e6e8ea',near:7,far:30,hemi:2.1,sun:1.6,sunC:'#f4f6ff'},
  U2:{fog:'#e3dccb',near:7,far:30,hemi:2.0,sun:1.5,sunC:'#fff0d8'},
  B:{fog:'#e6e8ea',near:7,far:30,hemi:2.1,sun:1.6,sunC:'#f4f6ff'},
  P:{fog:'#ead2b0',near:7,far:30,hemi:2.0,sun:1.9,sunC:'#ffc27a'},
  C:{fog:'#ead2b0',near:7,far:30,hemi:2.0,sun:1.9,sunC:'#ffc27a'},
};
let curLook=null;
function look(t){ if(curLook===t) return; curLook=t; const L=LOOK[t]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=false; scene.background=new THREE.Color(L.fog); }

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
const SFX=[
  {f:STOP,name:'impact',gain:-6},{f:STOP+20,name:'beep',gain:-14},{f:NADI,name:'beep',gain:-10},{f:ZHYT,name:'whoosh',gain:-10},
  {f:NASH,name:'pop',gain:-10},{f:DINO,name:'chuckle',gain:-12},{f:PROM,name:'boing',gain:-6},{f:POLET,name:'whoosh',gain:-8},{f:POLET+10,name:'ding',gain:-8},
  {f:SOROK,name:'ding',gain:-10},{f:SOROK+6,name:'ding',gain:-12},{f:SOROK+12,name:'ding',gain:-12},{f:IBOS,name:'gasp',gain:-14},{f:READ+8,name:'beep',gain:-10},{f:DRUK,name:'beep',gain:-14},
  {f:CUT.U1,name:'whoosh',gain:-10},{f:CUT.U1+8,name:'footsteps',gain:-12},{f:CUT.U2,name:'whoosh',gain:-10},{f:ZMIN,name:'pop',gain:-8},
  {f:CUT.B,name:'whip',gain:-10},{f:NAR,name:'ding',gain:-6},{f:NAR+14,name:'laugh',gain:-12},{f:PHOTO,name:'impact',gain:-10},{f:KOST,name:'laugh',gain:-12},
  {f:CUT.C,name:'whoosh',gain:-10},{f:HOL,name:'bell',gain:-8},{f:MORAL,name:'ding',gain:-8},{f:ABO,name:'chuckle',gain:-12},{f:TOTAL-24,name:'bell',gain:-8},
];
const KEYF=[4,STOP+10,NADI+8,ZHYT+16,NASH+10,PROM+8,POLET+10,SOROK+14,IBOS+6,READ+14,DRUK+10,PANIC+8,CUT.U1+14,CUT.U2+14,ZMIN+12,NAR+10,NAR+34,PHOTO+4,KOST+10,HOL+14,MORAL+16,ABO+10,TOTAL-6];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map((t,i)=>[t[0]+i,t[1]])),setting:'custom',actors:actors.length,vo:'scene/chat/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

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
    S.footShadows(i*2,st,s.p,f);
    H[i]={L:S.cardW(st,f,R.handL),R:S.cardW(st,f,R.handR),head:S.cardW(st,f,R.head),hip:S.cardW(st,f,R.hip),st,F:s.F};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  const n=S.cardNormal(f), nAng=Math.atan2(n[0],n[2]);
  const atHand=(o,h,off=0.12,dy=0)=>o.position.set(h[0]+n[0]*off,h[1]+dy,h[2]+n[2]*off);
  const mid=(i)=>[(H[i].L[0]+H[i].R[0])/2,(H[i].L[1]+H[i].R[1])/2,(H[i].L[2]+H[i].R[2])/2];
  const headTop=(i,dy)=>[H[i].head[0]+n[0]*0.02,H[i].head[1]+dy,H[i].head[2]+n[2]*0.02];
  // phones: Andriy (A,B), boss (A,B), colleagues glance at theirs
  phones.forEach(p=>p.visible=false);
  const usePhone=(k,i)=>{ if(!H[i]) return; const p=phones[k]; p.visible=true; atHand(p,mid(i),0.13,0.03); p.rotation.set(-0.25,nAng,0); };
  if(tk==='A'||tk==='B'){ usePhone(0,0); if(f>=IBOS-14||tk==='B') usePhone(1,2); if(tk==='B'||(f>=POLET+8&&f<SOROK+14)) usePhone(2,4); if(tk==='B'||(f>=POLET+14&&f<SOROK+20)) usePhone(3,5); }
  // fantasy props
  cbox.visible=false; if(tk==='U2'&&f<PEREI&&H[0]){ cbox.visible=true; atHand(cbox,mid(0),0.18,0.05); cbox.rotation.set(0,nAng,0); }
  suitcase.visible=tk==='U2'&&f>=PEREI;
  // dino costume parts
  tail.visible=false; spikes.visible=false;
  if(H[3]){ const F=H[3].F; tail.visible=true; tail.position.set(H[3].hip[0]-n[0]*0.05,H[3].hip[1]-0.08,H[3].hip[2]-n[2]*0.05); tail.rotation.set(0,nAng,F>0?0.35:Math.PI-0.35); tail.scale.set(1,1,1); tail.rotation.y=nAng+(F>0?0:0); if(F<0) tail.rotation.set(0,nAng,Math.PI-0.35);
    spikes.visible=true; spikes.position.set(H[3].head[0]-n[0]*0.03,H[3].head[1]+AA[3].P.HR*0.05,H[3].head[2]-n[2]*0.03); spikes.rotation.set(0,nAng,0); spikes.scale.setScalar(AA[3].P.HR/0.2); }
  // party hats + clipboard
  hats.forEach(h=>h.visible=false);
  if(tk==='P'||tk==='C'){ [[0,0],[1,4],[2,5]].forEach(([k,i])=>{ if(!H[i]) return; const h=hats[k]; h.visible=true; h.position.set(...headTop(i,AA[i].P.HR+0.1)); h.rotation.set(0,0,0.15*(k-1)); }); }
  clip.visible=false; if(f>=NOW&&tk==='P'&&H[0]&&(f<MORAL+10||f>=ABO)&&f<ABO+18){ clip.visible=true; atHand(clip,H[0].L,0.14,0.02); clip.rotation.set(-0.15,nAng,0.1); }
  // bursts
  [bStop,bSent,bOy,bHa,bMor,bAbo].forEach(b=>b.visible=false);
  const shout=(spr,p,f0,f1,s=0.34)=>{ if(f<f0||f>f1) return; const k=sstep(f0,f0+5,f)*(1-sstep(f1-5,f1,f)); spr.visible=k>0.01; const sc=(s+0.04*Math.sin((f-f0)*0.7))*k; spr.scale.set(sc*1.6,sc*0.66,1); spr.position.set(...p); };
  if(tk==='A'&&H[0]){ shout(bStop,headTop(0,0.5),STOP-2,STOP+34,0.46); shout(bOy,headTop(0,0.55),PROM-2,PROM+30,0.36); shout(bSent,headTop(0,0.6),POLET-2,POLET+40,0.42); }
  if(tk==='P'&&H[0]){ shout(bMor,headTop(0,0.4),KOMU-14,ABO-2,0.42); if(H[3]) shout(bAbo,[(H[0].head[0]+H[3].head[0])/2,H[0].head[1]+0.62,(H[0].head[2]+H[3].head[2])/2],ABO,TOTAL,0.78); }
  if(tk==='B'&&H[2]) shout(bHa,headTop(2,0.6),NAR+12,CUT.P-4,0.38);
  // camera flash at the photo
  flash.visible=false; { const k=f>=CUT.P&&f<CUT.P+12?1-(f-CUT.P)/12:0; if(k>0){ const d=new THREE.Vector3(); camera.getWorldDirection(d); flash.visible=true; flash.position.copy(camera.position).addScaledVector(d,0.3); flash.scale.set(3,3,1); flash.material.opacity=k; } }
  conf.forEach((m,k)=>{ m.visible=false; if(!(tk==='P'&&f>=KOST)) return; const t=(f-CUT.P)/30; const a=k*2.399; m.visible=true; m.position.set(PX+Math.cos(a)*(0.3+k%7*0.4)-0.2,3.0-((t*0.8+k*0.13)%3.0),-1.6+Math.sin(a)*0.8); m.rotation.set(t*3+k,t*2,k); });
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
