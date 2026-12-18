// engine/locations.js — extra VOLUMETRIC settings for createStage().buildSetting(name):
//   school (classroom) | shop (grocery) | hospital (ward) | field (wheat field + dirt road) | kitchen | bus (interior)
// Same rules as the built-in yard/street/room/rooftop: the action plane is z≈0 (actors walk along x in -2..2),
// a set wall/backdrop with depth behind (z -2..-4, side walls turned so they show), low foreground props near the lens
// (z 1.2..2, kept low so they never cover legs), ceilings indoors (a low camera looking up must not see the clear colour),
// real cast shadows, and haze through the fog. Each builder returns named props in built{} for the story to use.
import * as THREE from 'three';
export const LOCATION_NAMES=['school','shop','hospital','field','kitchen','bus','cafe','office','hallway','park'];
export const INDOOR=new Set(['room','school','shop','hospital','kitchen','bus','cafe','office','hallway']);
export function buildLocation(S,name,built){
  const {toon,add,ctex,rnd,tex}=S;
  const box=(w,h,d,mat,x,y,z,o={})=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof mat==='string'?toon(mat):mat); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.rz) m.rotation.z=o.rz; add(m,o); return m; };
  const cyl=(r0,r1,h,mat,x,y,z,seg=14,o={})=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,seg),typeof mat==='string'?toon(mat):mat); m.position.set(x,y,z); add(m,o); return m; };
  const sign=(w,h,draw,x,y,z,o={})=>{ const t=ctex(Math.round(512*w/h),512,draw); t.repeat.set(1,1); const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,0.04),[toon('#5a4636'),toon('#5a4636'),toon('#5a4636'),toon('#5a4636'),toon('#ffffff',{map:t}),toon('#5a4636')]); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; add(m,{cast:false}); return m; };
  const floorTex=(c1,c2,n=8)=>ctex(512,512,(g,w,h)=>{ const s=w/n; for(let y=0;y<n;y++) for(let x=0;x<n;x++){ g.fillStyle=(x+y)%2?c1:c2; g.fillRect(x*s,y*s,s,s); } g.strokeStyle='rgba(60,50,40,0.35)'; g.lineWidth=3; for(let i=0;i<=n;i++){ g.beginPath(); g.moveTo(i*s,0); g.lineTo(i*s,h); g.stroke(); g.beginPath(); g.moveTo(0,i*s); g.lineTo(w,i*s); g.stroke(); }
    for(let i=0;i<900;i++){ g.fillStyle='rgba(80,70,60,'+rnd()*0.12+')'; g.fillRect(rnd()*w,rnd()*h,3,3); } },[10,10]);
  const wallTex=(base,band,bandH=0.32)=>ctex(512,512,(g,w,h)=>{ g.fillStyle=base; g.fillRect(0,0,w,h); for(let i=0;i<900;i++){ g.fillStyle='rgba(150,130,100,'+rnd()*0.14+')'; g.fillRect(rnd()*w,rnd()*h,3+rnd()*14,2+rnd()*6); }
    if(band){ g.fillStyle=band; g.fillRect(0,h*(1-bandH),w,h*bandH); g.fillStyle='rgba(40,30,25,0.5)'; g.fillRect(0,h*(1-bandH)-4,w,5); } },[3,1]);
  function plane(mat,size=40){ const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),mat); m.rotation.x=-Math.PI/2; add(m,{cast:false}); return m; }
  // a box room: floor, back wall at zb, left/right side walls, ceiling at height hc (open toward the camera)
  function roomShell(o){ const zb=o.zb??-3.6, hc=o.hc??3.4, xl=o.xl??-4.4, xr=o.xr??4.8, wl=toon('#ffffff',{map:o.wall});
    plane(toon('#ffffff',{map:o.floor}),40);
    box(16,hc+0.6,0.2,wl,0,(hc+0.6)/2,zb-0.1); box(0.2,hc+0.6,10,wl,xl,(hc+0.6)/2,zb+5); box(0.2,hc+0.6,10,wl,xr,(hc+0.6)/2,zb+5);
    box(xr-xl+0.4,0.15,10.5,o.ceil||'#efe6d6',(xl+xr)/2,hc,zb+5.1,{cast:false});
    for(const [x,z,w,d] of [[0,zb+0.04,16,0.06],[xl+0.12,zb+5,0.06,10],[xr-0.12,zb+5,0.06,10]]) box(w,0.16,d,o.skirt||'#6b4a30',x,0.08,z);
    built.ceiling=hc; built.room={zb:zb+0.01,hc,xl:xl+0.1,xr:xr-0.1}; return {zb,hc,xl,xr}; }
  function windowPane(x,y,z,w=1.3,h=1.4,frame='#6b4a30',sky='#bfe0f5',ry=0){ const g=new THREE.Group(); const f=new THREE.Mesh(new THREE.BoxGeometry(w+0.16,h+0.16,0.08),toon(frame)); g.add(f);
    const gl=new THREE.Mesh(new THREE.BoxGeometry(w,h,0.09),new THREE.MeshBasicMaterial({color:sky})); gl.position.z=0.005; gl.userData.window={w,h}; (built.windows=built.windows||[]).push(gl); g.add(gl);
    for(const [ww,hh] of [[0.05,h],[w,0.05]]){ const b=new THREE.Mesh(new THREE.BoxGeometry(ww,hh,0.1),toon(frame)); b.position.z=0.01; g.add(b); }
    g.position.set(x,y,z); g.rotation.y=ry; add(g,{cast:false}); return g; }
  function chair(x,z,ry=0,col='#8a5a32',s=1){ const g=new THREE.Group(); const m=toon(col); const seat=new THREE.Mesh(new THREE.BoxGeometry(0.42*s,0.04,0.4*s),m); seat.position.y=0.45*s; g.add(seat);
    const back=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.45*s,0.4*s),m); back.position.set(-0.19*s,0.69*s,0); g.add(back);
    for(const [dx,dz] of [[-0.18,-0.17],[0.18,-0.17],[-0.18,0.17],[0.18,0.17]]){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.035,0.45*s,0.035),m); l.position.set(dx*s,0.225*s,dz*s); g.add(l); }
    g.position.set(x,0,z); g.rotation.y=ry; add(g); return g; }
  function table(x,z,w=1.2,d=0.7,h=0.74,top='#b88a5a',ry=0){ const g=new THREE.Group(); const tm=typeof top==='string'?toon(top):top; const t=new THREE.Mesh(new THREE.BoxGeometry(w,0.05,d),tm); t.position.y=h; g.add(t);
    for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.05,h,0.05),toon('#5a3d26')); l.position.set(dx*(w/2-0.06),h/2,dz*(d/2-0.06)); g.add(l); }
    g.position.set(x,0,z); g.rotation.y=ry; add(g); return g; }
  function ceilingLamp(x,z,hc,col='#fff4d6'){ const g=new THREE.Group(); g.position.set(x,hc,z); g.userData.swayPend=1; g.userData.lamp={color:col};
    const cord=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.5,6),toon('#333')); cord.position.y=-0.25; g.add(cord);
    const s=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,10,0,Math.PI*2,0,Math.PI/2),toon('#d9c7a6',{side:THREE.DoubleSide})); s.position.y=-0.5; s.rotation.x=Math.PI; g.add(s);
    const b=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),new THREE.MeshBasicMaterial({color:col})); b.position.y=-0.52; g.add(b); add(g,{cast:false}); (built.lamps=built.lamps||[]).push(g); return g; }

  if(name==='school'){
    const R=roomShell({floor:S.tex.boards,wall:wallTex('#eef0dc','#7fa88a',0.3),zb:-3.6,hc:3.4});
    // blackboard with chalk drawing on the back wall
    const bb=ctex(1024,400,(g,w,h)=>{ g.fillStyle='#2f4a3a'; g.fillRect(0,0,w,h); for(let i=0;i<300;i++){ g.fillStyle='rgba(255,255,255,'+rnd()*0.05+')'; g.fillRect(rnd()*w,rnd()*h,30+rnd()*80,6); }
      g.strokeStyle='rgba(245,245,235,0.9)'; g.lineWidth=7; g.lineCap='round'; g.font='bold 90px sans-serif'; g.fillStyle='rgba(245,245,235,0.92)'; g.fillText('2 + 2 = ?',70,150);
      g.beginPath(); g.arc(760,200,90,0,7); g.stroke(); g.beginPath(); g.moveTo(670,200); g.lineTo(850,200); g.stroke(); g.beginPath(); g.moveTo(90,300); g.bezierCurveTo(250,250,380,360,520,290); g.stroke(); },[1,1]);
    built.board=box(3.4,1.3,0.06,toon('#ffffff',{map:bb}),-0.2,1.75,-3.46,{cast:false}); box(3.6,0.08,0.14,'#7a5234',-0.2,1.06,-3.43);
    box(3.62,0.07,0.08,'#7a5234',-0.2,2.43,-3.45); box(0.07,1.38,0.08,'#7a5234',-2.02,1.75,-3.45); box(0.07,1.38,0.08,'#7a5234',1.62,1.75,-3.45);
    // clock + posters
    cyl(0.22,0.22,0.05,'#f6efe2',2.8,2.6,-3.45,20,{cast:false}).rotation.x=Math.PI/2; box(0.02,0.16,0.02,'#211712',2.8,2.66,-3.41); box(0.12,0.02,0.02,'#211712',2.84,2.6,-3.41);
    sign(0.7,0.95,(g,w,h)=>{ g.fillStyle='#f3c04a'; g.fillRect(0,0,w,h); g.fillStyle='#2f62c4'; for(let i=0;i<5;i++) g.fillRect(30,60+i*80,w-60,30); g.fillStyle='#d23a2e'; g.beginPath(); g.arc(w/2,h-80,50,0,7); g.fill(); },3.0,1.6,-3.47);
    // windows on the left wall with light
    for(const z of [-2.2,0.2]) windowPane(R.xl+0.12,1.8,z,1.4,1.5,'#f2ede0','#cde6f7',Math.PI/2);
    // teacher desk, student desks in depth behind the action plane, chairs
    table(2.4,-2.6,1.5,0.75,0.78,'#a8784c'); box(0.3,0.25,0.3,'#3f6b9e',2.0,0.92,-2.6); cyl(0.13,0.13,0.02,'#5a3d26',2.8,0.8,-2.6,14); const globe=new THREE.Mesh(new THREE.SphereGeometry(0.13,16,12),toon('#4a8fc4')); globe.position.set(2.8,1.0,-2.6); add(globe);
    for(const [x,z] of [[-2.4,-1.9],[-0.9,-1.9],[0.6,-1.9],[-2.4,-3.0],[-0.9,-3.0],[0.6,-3.0]]){ table(x,z,1.0,0.55,0.7,'#c9a46a'); chair(x,z+0.42,-Math.PI/2,'#3f6b6a',0.9); }
    // foreground: a low desk corner and a schoolbag near the lens
    table(-2.3,1.6,1.0,0.55,0.7,'#c9a46a'); box(0.36,0.3,0.18,'#d23a2e',2.3,0.15,1.5); box(0.3,0.05,0.2,'#f3c04a',2.3,0.32,1.5);
    ceilingLamp(-1.2,-1.0,R.hc); ceilingLamp(1.6,-1.0,R.hc);
  } else if(name==='shop'){
    const R=roomShell({floor:floorTex('#e8e1d2','#cfc5b2'),wall:wallTex('#f2e6cf','#c8453a',0.22),zb:-3.6,hc:3.3});
    // tall shelves with goods along the back wall (boxes, cans, bottles)
    const cols=['#d23a2e','#f3c04a','#2f62c4','#3f8a4a','#e88a3a','#8a4ab8','#f6efe2'];
    for(const sx of [-2.8,-0.9,1.0]){ box(1.7,2.3,0.45,'#9a7a56',sx,1.15,-3.2); for(let r=0;r<4;r++){ box(1.66,0.04,0.47,'#7a5a3a',sx,0.35+r*0.55,-3.18);
      for(let k=0;k<7;k++){ const c=cols[(k+r*3+((sx*10)|0))%cols.length]; if((k+r)%3===0) cyl(0.07,0.07,0.2,c,sx-0.7+k*0.23,0.48+r*0.55,-3.05,10); else box(0.17,0.24+0.08*((k*r)%2),0.2,c,sx-0.7+k*0.23,0.5+r*0.55,-3.05); } } }
    // fridge with glass door on the right wall side, counter + cash register at right
    box(1.0,2.0,0.7,'#e9eef2',3.6,1.0,-2.9); const gl=new THREE.Mesh(new THREE.BoxGeometry(0.8,1.6,0.02),new THREE.MeshBasicMaterial({color:'#bfe3f2',transparent:true,opacity:0.6})); gl.position.set(3.6,1.05,-2.54); add(gl,{cast:false});
    for(let r=0;r<3;r++) for(let k=0;k<3;k++) cyl(0.06,0.06,0.25,cols[(r+k)%cols.length],3.35+k*0.25,0.45+r*0.5,-2.8,10);
    built.counter=box(1.8,0.95,0.7,'#b5563a',2.4,0.475,-1.2); box(1.9,0.05,0.78,'#e8dcc0',2.4,0.97,-1.2); box(0.4,0.22,0.35,'#3a3a44',2.6,1.1,-1.2); box(0.3,0.12,0.04,'#7fd0a0',2.6,1.25,-1.36,{cast:false});
    sign(2.0,0.5,(g,w,h)=>{ g.fillStyle='#f6efe2'; g.fillRect(0,0,w,h); g.fillStyle='#c8453a'; g.font='bold 300px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('ПРОДУКТИ',w/2,h/2+10); },-0.9,2.85,-3.45);
    // foreground: a shopping basket and a crate of apples near the lens
    box(0.45,0.25,0.32,'#d23a2e',-2.3,0.125,1.6); box(0.5,0.3,0.36,toon('#ffffff',{map:S.tex.plank}),2.3,0.15,1.7); for(let i=0;i<6;i++){ const a=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),toon(i%2?'#d23a2e':'#7fae4a')); a.position.set(2.15+(i%3)*0.14,0.34,1.62+Math.floor(i/3)*0.15); add(a); }
    ceilingLamp(-1.5,-1.2,R.hc,'#ffffff'); ceilingLamp(1.5,-1.2,R.hc,'#ffffff');
  } else if(name==='hospital'){
    const R=roomShell({floor:floorTex('#d9e4e6','#c7d5d8',6),wall:wallTex('#eef4f2','#9cc4c8',0.35),zb:-3.6,hc:3.3,skirt:'#7aa0a6',ceil:'#f4f6f2'});
    // bed with sheets and pillow, IV stand, bedside cabinet, curtain on a rail
    const bed=new THREE.Group(); const fr=toon('#c9d3d8'); const base=new THREE.Mesh(new THREE.BoxGeometry(2.0,0.12,0.95),fr); base.position.y=0.55; bed.add(base);
    const mat=new THREE.Mesh(new THREE.BoxGeometry(1.95,0.16,0.9),toon('#f6f6f0')); mat.position.y=0.69; bed.add(mat); const sheet=new THREE.Mesh(new THREE.BoxGeometry(1.3,0.06,0.94),toon('#8fb8d8')); sheet.position.set(0.3,0.79,0); bed.add(sheet);
    const pil=new THREE.Mesh(new THREE.BoxGeometry(0.45,0.12,0.6),toon('#ffffff')); pil.position.set(-0.7,0.83,0); bed.add(pil);
    for(const dx of [-0.98,0.98]){ const hb=new THREE.Mesh(new THREE.BoxGeometry(0.05,dx<0?0.65:0.45,0.95),fr); hb.position.set(dx,dx<0?0.85:0.75,0); bed.add(hb); }
    for(const [dx,dz] of [[-0.9,-0.4],[0.9,-0.4],[-0.9,0.4],[0.9,0.4]]){ const l=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.5,8),fr); l.position.set(dx,0.25,dz); bed.add(l); }
    bed.position.set(-1.6,0,-2.3); add(bed); built.bed=bed;
    cyl(0.015,0.015,1.8,'#9aa3ad',-0.3,0.9,-2.6,8); cyl(0.18,0.18,0.02,'#9aa3ad',-0.3,0.01,-2.6,12); box(0.14,0.22,0.06,'#cfe8f2',-0.3,1.65,-2.6);
    box(0.5,0.6,0.45,'#e6ebe8',-3.0,0.3,-2.6); box(0.15,0.2,0.15,'#d23a2e',-3.0,0.7,-2.6);
    cyl(0.015,0.015,4.0,'#9aa3ad',0.5,2.9,-2.6,6).rotation.x=Math.PI/2;
    const cur=ctex(256,512,(g,w,h)=>{ g.fillStyle='#b9dfd4'; g.fillRect(0,0,w,h); for(let x=0;x<w;x+=32){ g.fillStyle='rgba(40,90,80,0.18)'; g.fillRect(x,0,12,h); } });
    const cm=new THREE.Mesh(new THREE.BoxGeometry(0.06,2.2,1.6),toon('#ffffff',{map:cur})); cm.position.set(0.5,1.8,-3.0); add(cm);
    windowPane(1.9,1.9,-3.47,1.6,1.4,'#e9eef0','#cde6f7');
    sign(0.6,0.6,(g,w,h)=>{ g.fillStyle='#ffffff'; g.fillRect(0,0,w,h); g.fillStyle='#d23a2e'; g.fillRect(w*0.38,h*0.15,w*0.24,h*0.7); g.fillRect(w*0.15,h*0.38,w*0.7,h*0.24); },3.4,2.3,-3.47);
    chair(3.3,-2.4,-Math.PI/2,'#7aa0a6');
    // foreground: a wheelchair wheel + a small trolley near the lens
    const wh=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.03,8,24),toon('#5a5f66')); wh.position.set(-2.4,0.3,1.6); wh.rotation.y=0.6; add(wh);
    box(0.5,0.05,0.35,'#c9d3d8',2.4,0.7,1.6); box(0.5,0.05,0.35,'#c9d3d8',2.4,0.3,1.6); for(const [dx,dz] of [[-0.22,-0.15],[0.22,-0.15],[-0.22,0.15],[0.22,0.15]]) box(0.03,0.7,0.03,'#9aa3ad',2.4+dx,0.35,1.6+dz);
    ceilingLamp(-1.0,-1.0,R.hc,'#ffffff'); ceilingLamp(1.8,-1.0,R.hc,'#ffffff');
  } else if(name==='field'){
    const wheatTex=ctex(1024,1024,(g,w,h)=>{ g.fillStyle='#d8b45a'; g.fillRect(0,0,w,h); for(let i=0;i<14000;i++){ const t=rnd(); g.strokeStyle='rgba('+(190+t*50|0)+','+(150+t*50|0)+','+(60+t*30|0)+',0.6)'; g.lineWidth=1.5; const x=rnd()*w,y=rnd()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x+rnd()*3-1.5,y-6-rnd()*8); g.stroke(); } },[16,16]);
    plane(toon('#ffffff',{map:wheatTex}),140);
    S.path([-40,0.15],[40,0.15],1.4,'path',0.004);   // dirt road through the field: the action plane
    // wheat stalk clumps in rows receding into depth (both sides of the road), denser in front
    const wm=[toon('#e2bf5e'),toon('#cfa94a'),toon('#efcf75')];
    const stalk=(x,z,s)=>{ const g=new THREE.Group(); for(let k=0;k<5;k++){ const c=new THREE.Mesh(new THREE.ConeGeometry(0.03*s,(0.5+0.25*rnd())*s,4),wm[k%3]); c.position.set((rnd()-0.5)*0.18*s,0.3*s,(rnd()-0.5)*0.18*s); c.rotation.z=(rnd()-0.5)*0.3; g.add(c); } g.position.set(x,0,z); add(g,{cast:true,recv:false}); };
    for(let i=0;i<420;i++){ const x=-9+rnd()*18, z=-8+rnd()*7.2; if(z>-0.75) continue; stalk(x,z,0.9+rnd()*0.5); }
    for(let i=0;i<70;i++){ const x=-4+rnd()*8, z=1.0+rnd()*1.6; if(Math.abs(x)<1.4) continue; stalk(x,z,1.0+rnd()*0.4); }
    // haystacks, a scarecrow, telegraph poles receding, tree line + hills
    for(const [x,z,s] of [[-3.6,-4.2,1.2],[2.8,-6.0,1.0],[6.5,-9,1.3]]){ cyl(0.55*s,0.7*s,0.9*s,'#c99a48',x,0.45*s,z,16); const c=new THREE.Mesh(new THREE.ConeGeometry(0.62*s,0.7*s,16),toon('#d6a955')); c.position.set(x,1.25*s,z); add(c); }
    const sc=new THREE.Group(); const wd=toon('#6e4e34'); const p=new THREE.Mesh(new THREE.BoxGeometry(0.06,1.8,0.06),wd); p.position.y=0.9; sc.add(p); const ar=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.06,0.06),wd); ar.position.y=1.35; sc.add(ar);
    const shirt=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.5,0.14),toon('#c8453a')); shirt.position.y=1.2; sc.add(shirt); const hd=new THREE.Mesh(new THREE.SphereGeometry(0.14,12,10),toon('#e8d6a0')); hd.position.y=1.62; sc.add(hd);
    const hat=new THREE.Mesh(new THREE.ConeGeometry(0.24,0.2,14),toon('#8a6a3a')); hat.position.y=1.8; sc.add(hat); sc.position.set(1.9,0,-2.6); add(sc); built.scarecrow=sc;
    for(let i=0;i<8;i++){ const x=-14+i*4.2; cyl(0.05,0.06,4.2,'#5e4630',x,2.1,-3.2-i*0.0,8); box(0.8,0.06,0.06,'#5e4630',x,3.9,-3.2); }
    S.hills(9,-30); S.bgTrees(22,[-24,-24,24,-12]);
    built.fieldGround=true;
  } else if(name==='kitchen'){
    const R=roomShell({floor:floorTex('#e9dcc4','#c9b48e',8),wall:wallTex('#f4ead2',null),zb:-3.6,hc:3.2});
    // tiled splashback, base cabinets with worktop, stove with pots, sink, upper cabinets, window with curtains
    const tiles=ctex(512,256,(g,w,h)=>{ g.fillStyle='#f6f2e8'; g.fillRect(0,0,w,h); g.strokeStyle='rgba(60,90,140,0.5)'; g.lineWidth=3; for(let x=0;x<=w;x+=42){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke(); } for(let y=0;y<=h;y+=42){ g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); }
      g.fillStyle='rgba(47,98,196,0.5)'; for(let i=0;i<30;i++){ g.fillRect(((i*7)%12)*42+12,((i*5)%6)*42+12,18,18); } },[4,1]);
    box(7.0,0.7,0.04,toon('#ffffff',{map:tiles}),0,1.3,-3.47,{cast:false});
    for(let i=0;i<6;i++){ const x=-2.9+i*1.0; box(0.96,0.86,0.6,'#7fa88a',x,0.43,-3.15); box(0.03,0.6,0.02,'#3f5e4a',x,0.45,-2.84,{cast:false}); }
    box(6.2,0.05,0.66,'#e8dcc0',-0.4,0.885,-3.13);
    box(0.9,0.06,0.6,'#3a3a44',1.1,0.93,-3.13); for(const [dx,c] of [[-0.2,'#c8453a'],[0.22,'#9aa3ad']]){ cyl(0.15,0.13,0.18,c,1.1+dx,1.05,-3.1,16); }
    box(0.6,0.05,0.45,'#c9d3d8',-1.6,0.9,-3.13); cyl(0.015,0.015,0.3,'#9aa3ad',-1.6,1.1,-3.33,8);
    for(let i=0;i<5;i++) box(0.96,0.7,0.36,'#f2e6cf',-2.4+i*1.0,2.3,-3.3);
    windowPane(-0.4,2.1,-3.47,1.1,0.9,'#f2ede0','#cde6f7');
    for(const dx of [-0.75,0.75]) box(0.4,1.1,0.04,'#d23a2e',-0.4+dx,2.15,-3.42,{cast:false});
    box(0.9,2.0,0.7,'#e9eef2',3.9,1.0,-3.0);
    // table with checked cloth + chairs in mid-ground, hanging lamp
    const cloth=ctex(256,256,(g,w,h)=>{ g.fillStyle='#f6efe2'; g.fillRect(0,0,w,h); g.fillStyle='rgba(200,60,50,0.55)'; for(let i=0;i<8;i++){ g.fillRect(i*32,0,16,h); g.fillRect(0,i*32,w,16); } },[2,2]);
    built.table=table(-1.6,-1.6,1.3,0.8,0.76,toon('#ffffff',{map:cloth})); chair(-2.45,-1.6,0,'#8a5a32'); chair(-0.75,-1.6,Math.PI,'#8a5a32');
    cyl(0.1,0.1,0.12,'#f3c04a',-1.6,0.84,-1.6,14);
    ceilingLamp(-1.6,-1.6,R.hc,'#fff1c8');
    // foreground: a stool and a bucket near the lens
    cyl(0.2,0.18,0.45,toon('#ffffff',{map:S.tex.plank}),2.4,0.225,1.5,14); cyl(0.17,0.13,0.3,'#9aa3ad',-2.4,0.15,1.6,14);
  } else if(name==='bus'){
    // interior: aisle along x (actors stand in the aisle at z≈0), seats along the back wall and seats only at the far sides near the lens,
    // windows with a passing outside (sky band + trees), yellow poles and a handrail, low ceiling
    plane(toon('#ffffff',{map:floorTex('#6f6a66','#5f5a57',10)}),40);
    const hc=2.35, zb=-1.55, zf=1.7, wallM=toon('#e9e4da'), ext=toon('#c8453a');
    box(16,0.9,0.12,wallM,0,0.45,zb); box(16,0.45,0.12,wallM,0,hc-0.22,zb);      // lower wall + strip above the windows
    for(let i=0;i<7;i++){ const x=-6+i*2; box(0.18,hc,0.14,wallM,x,hc/2,zb); }      // pillars between windows
    const outside=ctex(1024,256,(g,w,h)=>{ const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,'#8fc0ec'); gr.addColorStop(1,'#f2e2c0'); g.fillStyle=gr; g.fillRect(0,0,w,h);
      for(let i=0;i<14;i++){ const x=rnd()*w; g.fillStyle=['#5f9a3e','#4f8a35','#77b04a'][i%3]; g.beginPath(); g.arc(x,h*0.62,30+rnd()*40,0,7); g.fill(); g.fillStyle='#6e4e34'; g.fillRect(x-5,h*0.62,10,h*0.4); }
      g.fillStyle='#b9ad9c'; g.fillRect(0,h*0.86,w,h*0.14); },[2,1]);
    const win=new THREE.Mesh(new THREE.PlaneGeometry(16,hc-1.35),new THREE.MeshBasicMaterial({map:outside})); win.position.set(0,0.9+(hc-1.35)/2,zb-0.08); add(win,{cast:false,recv:false}); built.window=win; win.userData.window={w:16,h:hc-1.35,scroll:1}; (built.windows=built.windows||[]).push(win); built.room={zb:zb-0.08,hc,xl:-8,xr:8};
    box(16,0.12,4.2,'#f0ebe0',0,hc,0.05,{cast:false});                                  // ceiling
    for(const z of [zb-0.2]) box(16,hc,0.1,ext,0,hc/2,z-0.1,{cast:false});
    const seat=(x,z,back,face)=>{ const g=new THREE.Group(); const m=toon('#2f62c4'), fr=toon('#9aa3ad'); const s=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.1,0.48),m); s.position.y=0.48; g.add(s);
      const b=new THREE.Mesh(new THREE.BoxGeometry(0.1,back,0.48),m); b.position.set(-0.22*face,0.48+back/2,0); g.add(b); const l=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.44,0.06),fr); l.position.set(0,0.22,0); g.add(l);
      g.position.set(x,0,z); add(g); return g; };
    for(let i=0;i<7;i++) seat(-5.6+i*1.6,zb+0.4,0.6,1);
    for(const x of [-6.4,6.4]) seat(x,zf,0.38,1);                                           // near-lens seats only at the far sides (never between lens and aisle)
    for(const x of [-4.2,-2.6,2.6,4.2]) cyl(0.025,0.025,hc,'#f3c04a',x,hc/2,-0.75,10);       // poles beside the aisle
    const rail=cyl(0.018,0.018,16,'#c9d3d8',0,hc-0.3,0.25,8); rail.rotation.z=Math.PI/2;
    for(let i=0;i<10;i++){ const x=-6+i*1.3; cyl(0.006,0.006,0.22,'#333',x,hc-0.42,0.25,4,{cast:false}); const ring=new THREE.Mesh(new THREE.TorusGeometry(0.055,0.012,6,14),toon('#f3c04a')); ring.position.set(x,hc-0.58,0.25); add(ring); }
    for(let i=0;i<4;i++){ const x=-4.5+i*3; box(0.9,0.04,0.25,new THREE.MeshBasicMaterial({color:'#fff8e0'}),x,hc-0.07,0.05,{cast:false}); }
    built.busScroll=(f)=>{ outside.offset.x=(f*0.004)%1; };                                 // call built.busScroll(f) every frame: the outside slides past
  } else if(name==='cafe'){
    // Cozy Ukrainian/European cafe interior: espresso counter, pastry case, bistro tables, pendant lamps, street window
    const R=roomShell({wall:wallTex('#f0e1c8','#8c5a38',0.28), floor:tex.boards, hc:3.5, zb:-3.6, xl:-4.5, xr:4.7, ceil:'#e8d6bc', skirt:'#5b3a22'});
    for(const z of [-2.4,-0.8,0.8]) box(9.4,0.16,0.22,'#69442a',0.1,R.hc-0.1,z);
    // Wooden espresso counter (back-left)
    box(3.3,1.02,0.78,'#7c4e2d',-2.2,0.51,-2.65); box(3.42,0.08,0.88,'#c89c68',-2.2,1.04,-2.65);
    // Espresso machine
    box(0.68,0.44,0.42,'#c83b32',-2.9,1.30,-2.68); box(0.64,0.08,0.36,'#d8dee4',-2.9,1.54,-2.68);
    cyl(0.055,0.045,0.10,'#f6efe2',-3.05,1.63,-2.68,10); cyl(0.055,0.045,0.10,'#f6efe2',-2.85,1.63,-2.68,10);
    cyl(0.05,0.04,0.09,'#3a2a24',-2.9,1.14,-2.48,10);
    // Glass pastry display case
    box(1.15,0.44,0.56,new THREE.MeshToonMaterial({color:'#dff2fa',transparent:true,opacity:0.42}),-1.45,1.30,-2.62,{cast:false});
    box(1.18,0.04,0.58,'#5b3a22',-1.45,1.53,-2.62);
    for(const [px,pc] of [[-1.78,'#d9953c'],[-1.45,'#e05a68'],[-1.12,'#c97b32']]){
      cyl(0.10,0.10,0.07,pc,px,1.15,-2.62,12); cyl(0.08,0.08,0.06,'#f5d27a',px,1.28,-2.66,10);
    }
    // Chalkboard menu
    sign(2.2,1.05,(g,w,h)=>{ g.fillStyle='#2a332d'; g.fillRect(0,0,w,h); g.strokeStyle='#8c5a38'; g.lineWidth=18; g.strokeRect(9,9,w-18,h-18);
      g.fillStyle='#f6ecd8'; g.font='bold 74px sans-serif'; g.fillText('КАВА · ЧАЙ',56,145);
      g.fillStyle='#f3c04a'; g.font='bold 54px sans-serif'; g.fillText('Еспресо  45₴',62,255); g.fillText('Круасан  55₴',62,335); },-2.2,2.25,-3.52);
    // Large street-facing window
    windowPane(1.9,1.85,-3.52,2.5,1.7,'#5b3a22','#bfe0f5',0);
    // Bistro round tables + chairs
    for(const [tx,tz] of [[1.35,-2.05],[2.9,-2.2]]){
      cyl(0.42,0.42,0.05,'#c69762',tx,0.74,tz,18); cyl(0.045,0.06,0.72,'#3c332e',tx,0.36,tz,10); cyl(0.24,0.28,0.04,'#3c332e',tx,0.02,tz,14);
      cyl(0.045,0.038,0.08,'#f6efe2',tx-0.1,0.80,tz+0.05,10);
      chair(tx-0.62,tz,0,'#7a4e2d',0.88); chair(tx+0.62,tz,Math.PI,'#7a4e2d',0.88);
    }
    for(const lx of [-2.2,0.2,2.1]) ceilingLamp(lx,-1.6,R.hc,'#ffe7b0');
    cyl(0.45,0.45,0.05,'#b88854',-2.3,0.68,1.55,16); cyl(0.05,0.06,0.66,'#3c332e',-2.3,0.33,1.55,10);
    cyl(0.05,0.04,0.09,'#d23a2e',-2.18,0.75,1.45,10);
    S.pot(2.45,1.48,1.15,'#b55a3c');
  } else if(name==='office'){
    // Modern indie office interior: desks with monitors/lamps, whiteboard, shelving, city window
    const R=roomShell({wall:wallTex('#eef0f2','#b7c8d6',0.24), floor:floorTex('#d9ccb8','#d0c2ac',10), hc:3.3, zb:-3.6, xl:-4.5, xr:4.7, ceil:'#f4f2ec', skirt:'#606c76'});
    sign(2.8,1.25,(g,w,h)=>{ g.fillStyle='#faf9f5'; g.fillRect(0,0,w,h); g.strokeStyle='#7a8792'; g.lineWidth=14; g.strokeRect(7,7,w-14,h-14);
      g.strokeStyle='#2f62c4'; g.lineWidth=8; g.beginPath(); g.moveTo(80,360); g.lineTo(220,270); g.lineTo(360,300); g.lineTo(540,140); g.stroke();
      g.fillStyle='#f5d04c'; g.fillRect(680,80,140,140); g.fillStyle='#f28b78'; g.fillRect(850,110,140,130); g.fillStyle='#8fd19e'; g.fillRect(710,260,150,120);
      g.fillStyle='#241a18'; g.font='bold 42px sans-serif'; g.fillText('ПЛАН',705,165); },-1.4,1.88,-3.52);
    windowPane(2.1,1.85,-3.52,2.4,1.65,'#5e6a74','#b8daf2',0);
    box(0.45,2.2,1.6,'#8d6644',R.xl+0.34,1.1,-2.2);
    for(let row=0;row<3;row++) for(let k=0;k<5;k++) box(0.28,0.34,0.16,['#d23a2e','#2f62c4','#e6b23c','#3f8a5c','#7a589c'][(row+k)%5],R.xl+0.38,0.45+row*0.62,-2.72+k*0.26);
    const monTex=ctex(256,160,(g,w,h)=>{ g.fillStyle='#233142'; g.fillRect(0,0,w,h); g.fillStyle='#64b5f6'; g.fillRect(18,20,120,14);
      g.fillStyle='#81c784'; g.fillRect(18,48,170,12); g.fillStyle='#ffd54f'; g.fillRect(18,74,140,12); g.fillStyle='#ef9a9a'; g.fillRect(18,100,190,12); },[1,1]);
    for(const [dx,dz] of [[-1.6,-2.2],[1.45,-2.2]]){
      table(dx,dz,1.55,0.75,0.75,'#d4be98');
      box(0.58,0.38,0.04,[toon('#333'),toon('#333'),toon('#333'),toon('#333'),new THREE.MeshBasicMaterial({map:monTex}),toon('#333')],dx,1.08,dz-0.18,{cast:false});
      box(0.08,0.14,0.06,'#3e464e',dx,0.84,dz-0.18); box(0.26,0.02,0.16,'#3e464e',dx,0.78,dz-0.18);
      box(0.38,0.025,0.14,'#4a525a',dx,0.78,dz+0.12);
      chair(dx,dz+0.52,-Math.PI/2,'#3c4e60',0.92);
    }
    for(const lx of [-1.5,1.5]) ceilingLamp(lx,-1.5,R.hc,'#fff7e2');
    table(-2.4,1.65,1.0,0.55,0.68,'#d4be98'); S.pot(2.4,1.52,1.25,'#4f6d7a');
  } else if(name==='hallway'){
    // Ukrainian/European apartment stairwell / elevator lobby (під'їзд / ліфт)
    const R=roomShell({wall:wallTex('#ece3d2','#789684',0.38), floor:floorTex('#d5cbb8','#b8ae9c',10), hc:3.2, zb:-3.5, xl:-4.2, xr:4.4, ceil:'#e4ddd0', skirt:'#4f6659'});
    built.elevatorDoor=S.door({kind:'elevator',x:-1.35,y:0,z:-3.42,w:1.22,h:2.18,floor:5,color:'#94a1ac',frameColor:'#525d66'});
    built.door=built.elevatorDoor;
    built.aptDoor=S.door({kind:'hinged',x:1.55,y:0,z:-3.42,w:0.98,h:2.14,number:'42',color:'#7d4c2c',frameColor:'#4a2c18'});
    box(0.14,0.28,0.04,'#606a72',-0.52,1.15,-3.42);
    box(0.05,0.05,0.05,new THREE.MeshBasicMaterial({color:'#ffaa44'}),-0.52,1.20,-3.40,{cast:false});
    for(let i=0;i<4;i++){ box(0.18,0.34,0.42,'#7c8d9c',R.xl+0.2,1.35,-2.4+i*0.48); box(0.20,0.04,0.32,'#2c343c',R.xl+0.21,1.45,-2.4+i*0.48); }
    windowPane(R.xr-0.12,1.85,-1.5,1.2,1.4,'#5a646a','#c4dff2',-Math.PI/2);
    ceilingLamp(0.1,-1.5,R.hc,'#ffe8b2');
    box(0.09,0.85,0.09,'#4b535a',-2.25,0.42,1.5); box(1.2,0.07,0.09,'#6e4c30',-2.8,0.86,1.5);
    box(0.25,1.1,0.35,'#789684',2.55,0.55,1.65);
  } else if(name==='park'){
    // Volumetric outdoor park: winding stone path, benches, arched lampposts (glowing at dusk/night), trees, pond
    S.ground('grass',90);
    const pPts=[[-14,-1.8],[-5,-1.5],[0,-1.2],[5,-1.7],[14,-2.2]];
    for(let i=0;i<pPts.length-1;i++) S.path(pPts[i],pPts[i+1],2.1,'path',0.005);
    S.path([0,-1.2],[1.4,-4.5],1.45,'path',0.006); S.path([1.4,-4.5],[3.2,-9.0],1.35,'path',0.006);
    const pond=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,0.04,24),toon('#69a8c4')); pond.position.set(4.6,0.02,-6.8); pond.scale.set(1.25,1,0.75); add(pond,{cast:false});
    const pondRim=new THREE.Mesh(new THREE.TorusGeometry(2.38,0.14,8,24),toon('#9b8c74')); pondRim.rotation.x=Math.PI/2; pondRim.scale.set(1.25,0.75,1); pondRim.position.set(4.6,0.04,-6.8); add(pondRim,{cast:false});
    S.bench(-2.1,-2.7,0.15); S.bench(2.4,-2.9,-0.18); S.bench(-3.8,-6.2,0.3);
    const parkLamp=(lx,lz)=>{
      const lg=new THREE.Group(); lg.position.set(lx,0,lz);
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.07,2.95,10),toon('#2f3938')); pole.position.y=1.48; lg.add(pole);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.055,0.055),toon('#2f3938')); arm.position.set(0.24,2.92,0); lg.add(arm);
      const cap=new THREE.Mesh(new THREE.ConeGeometry(0.20,0.14,12),toon('#2f3938')); cap.position.set(0.46,2.86,0); lg.add(cap);
      const globe=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,10),new THREE.MeshBasicMaterial({color:'#fff2b8',fog:false})); globe.position.set(0.46,2.70,0);
      globe.userData.lamp={color:'#ffdf96',intensity:1.4}; lg.add(globe);
      const halo=new THREE.Mesh(new THREE.SphereGeometry(0.42,12,10),new THREE.MeshBasicMaterial({color:'#ffd97a',transparent:true,opacity:0.28,depthWrite:false,fog:false})); halo.position.set(0.46,2.70,0); lg.add(halo);
      const pl=new THREE.PointLight('#ffcf78',1.4,6.5,1.8); pl.position.set(0.46,2.55,0); lg.add(pl);
      add(lg); (built.lamps=built.lamps||[]).push(globe); return lg;
    };
    parkLamp(-1.9,-3.0); parkLamp(1.4,-3.5); parkLamp(-0.8,-7.4);
    S.tree(-4.8,-3.2,{s:1.2}); S.tree(4.6,-3.0,{s:1.1}); S.tree(-2.2,-7.8,{s:1.35}); S.tree(6.2,-8.5,{s:1.25});
    S.scatterTufts(30,[-10,-10,10,2]); S.flowers(22,[-8,-8,8,1]); S.foregroundClumps();
    S.hills(8,-36); S.bgTrees(10,[-18,-22,18,-14]);
    S.bench(-2.7,1.75,0.35); S.pot(2.6,1.65,1.2,'#9c5d3a');
  } else return false;
  return true;
}
