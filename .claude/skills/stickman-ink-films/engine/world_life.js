// engine/world_life.js — the NEAR world: what fills the ground between the lens and the actors, and the small life around them.
//
// The 3-plane world (world.js) dresses the far planes; the ground near the camera stayed bare (half the frame of plain grass,
// paving or floor). This layer adds, per setting, deterministic from the world seed:
//   DRESSING (dressing:'auto'|'none')
//     • flat ground detail (decals, layer 1): worn dirt patches, pebbles, fallen leaves, cracks, oil stains, litter, manhole and
//       drain covers, chalk hopscotch, floor scuffs, crumbs, a rug corner …
//     • small set pieces near the action plane, kept out of the actors' lane (|z| < 0.75 around x −2.6…2.6) and out of the lens:
//       bucket, watering can, firewood stack, sunflowers, garden bed with cabbages, bicycle, laundry line, wheelbarrow;
//       street: bins, hydrant, bike rack, planters; interiors: slippers, stool, a pet bowl, a pile of books, a ball, a broom.
//       They are solid meshes, so engine/collide.js makes actors step around them.
//   ANIMALS (animals:'auto'|'none'|'cat,dog,chickens,pigeons,sparrows')
//     • hand-inked 2D animals on cards, like the actors (billboarded 60 % toward the camera, real shadows, ink outlines):
//       a cat (sits, tail swish, ear flick, blinks), a dog (lies, breathes, wags, lifts its head), chickens (peck, scratch,
//       wander), pigeons and sparrows (peck, hop). Drawn on twos (12 fps boil, like the characters). Deterministic per frame.
//     • auto: yard → cat, dog, 3 chickens · street → 4 pigeons, cat · park → 3 pigeons, dog, sparrows · field → 3 chickens ·
//       kitchen / room → cat · others → none.
// URL: &dress=0 turns the dressing off, &animals=none|cat,dog,...  Seed: the world seed (&seed=N) reshuffles both.
import * as THREE from 'three';
import { layer1 } from './atmosphere.js';

const INK='#211712';
const OUT=['yard','street','park','field','rooftop','empty','garden','market','station','river'];
const AUTO_ANIMALS={yard:['cat','dog','chickens'],street:['pigeons','cat'],park:['pigeons','dog','sparrows'],field:['chickens'],kitchen:['cat'],room:['cat'],garden:['chickens','cat'],market:['pigeons','dog'],station:['pigeons','sparrows'],river:['dog','sparrows']};
const h1=n=>{ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); };
const ss=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };

function canvasTex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); draw(g,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
// irregular inked blob path (for patches, stones, puddles)
function blob(g,cx,cy,rx,ry,rng,n=11,j=0.28){ g.beginPath(); const pts=[]; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, k=1-j/2+j*rng(); pts.push([cx+Math.cos(a)*rx*k, cy+Math.sin(a)*ry*k]); }
  g.moveTo((pts[n-1][0]+pts[0][0])/2,(pts[n-1][1]+pts[0][1])/2); for(let i=0;i<n;i++){ const a=pts[i], b=pts[(i+1)%n]; g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2); } g.closePath(); }

// ---------------------------------------------------------------- DRESSING ----------------------------------------------------------------
export function nearDressing(S,ctx,o={}){
  const r=ctx.rng, set=ctx.setting, out={decals:0,props:0}, T=c=>S.toon(c);
  const lane=(x,z,pad=0)=>Math.abs(z)<0.75+pad&&x>-2.6-pad&&x<2.6+pad;
  // occupancy: existing solid things near the front, so nothing lands inside a pot, bench or wall
  const occ=[]; S.scene.updateMatrixWorld(true);
  S.scene.traverse(m=>{ if(!m.isMesh||m.isInstancedMesh||m.userData.noSolid) return; const b=new THREE.Box3().setFromObject(m); if(!isFinite(b.min.x)) return; const s=b.getSize(new THREE.Vector3()); if(s.x>12||s.z>12||b.max.y<0.05) return; if(s.x<0.2&&s.z<0.2&&s.y<0.4) return; occ.push(b); });
  const free=(x,z,rad)=>{ const b=new THREE.Box3(new THREE.Vector3(x-rad,0,z-rad),new THREE.Vector3(x+rad,2,z+rad)); return !occ.some(q=>q.intersectsBox(b)); };
  const room=ctx.room; const inside=(x,z,m=0.4)=>!room||(x>room.xl+m&&x<room.xr-m&&z>room.zb+m);
  const spot=(zr,xr,rad,tries=30,laneOK=false,centreOK=false,cx=1.0)=>{ for(let i=0;i<tries;i++){ const x=xr[0]+r()*(xr[1]-xr[0]), z=zr[0]+r()*(zr[1]-zr[0]); if(!laneOK&&lane(x,z,rad)) continue; if(!laneOK&&!centreOK&&Math.abs(x)<cx+rad) continue; if(z>0&&Math.abs(x)<0.8+rad) continue; /* never in front of the actors feet */ if(!inside(x,z,rad+0.15)) continue; if(!free(x,z,rad)) continue; occ.push(new THREE.Box3(new THREE.Vector3(x-rad,0,z-rad),new THREE.Vector3(x+rad,1,z+rad))); return [x,z]; } return null; };

  // ---- flat decals ----
  const dg=new THREE.Group(); dg.userData.noSolid=true; dg.userData.noCollide=true;
  const decal=(x,z,w,d,tex,ry=0,op=1)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshToonMaterial({map:tex,transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    m.rotation.x=-Math.PI/2; m.rotation.z=ry; m.position.set(x,0.004+out.decals*0.00002,z); m.receiveShadow=true; dg.add(m); out.decals++; return m; };
  const patch=(col,edge)=>canvasTex(256,256,(g,w,h)=>{ const rr=()=>r(); g.fillStyle=col; blob(g,w/2,h/2,w*0.42,h*0.36,rr,13,0.35); g.fill(); if(edge){ g.strokeStyle=edge; g.lineWidth=3; g.stroke(); }
    g.fillStyle='rgba(33,23,18,0.18)'; for(let i=0;i<26;i++){ g.beginPath(); g.arc(w*(0.2+0.6*r()),h*(0.25+0.5*r()),1.5+r()*3,0,7); g.fill(); } });
  const leaves=(cols)=>canvasTex(256,256,(g,w,h)=>{ for(let i=0;i<16;i++){ const x=20+r()*(w-40), y=20+r()*(h-40), a=r()*6.28, L=12+r()*10; g.save(); g.translate(x,y); g.rotate(a);
      g.fillStyle=cols[Math.floor(r()*cols.length)]; g.beginPath(); g.moveTo(-L,0); g.quadraticCurveTo(0,-L*0.6,L,0); g.quadraticCurveTo(0,L*0.6,-L,0); g.fill(); g.strokeStyle=INK; g.lineWidth=1.6; g.stroke(); g.beginPath(); g.moveTo(-L*0.8,0); g.lineTo(L*0.8,0); g.stroke(); g.restore(); } });
  const cracks=()=>canvasTex(256,256,(g,w,h)=>{ g.strokeStyle='rgba(33,23,18,0.75)'; g.lineWidth=2.2; g.lineCap='round'; for(let k=0;k<3;k++){ let x=w*(0.2+0.6*r()), y=h*(0.2+0.6*r()); g.beginPath(); g.moveTo(x,y); for(let i=0;i<7;i++){ x+=(r()-0.5)*50; y+=(r()-0.3)*34; g.lineTo(x,y); } g.stroke(); } });
  const stain=()=>canvasTex(128,128,(g,w,h)=>{ g.fillStyle='rgba(40,34,40,0.35)'; blob(g,64,64,48,34,()=>r(),12,0.4); g.fill(); g.fillStyle='rgba(40,34,40,0.25)'; blob(g,70,60,26,18,()=>r(),9,0.4); g.fill(); });
  const litter=()=>canvasTex(128,128,(g,w,h)=>{ const kinds=['#f2ead8','#d9c38a','#b9d0e8','#e8b0a0']; for(let i=0;i<3;i++){ g.save(); g.translate(25+r()*78,25+r()*78); g.rotate(r()*6.28); g.fillStyle=kinds[i%4]; g.fillRect(-12,-8,24,16); g.strokeStyle=INK; g.lineWidth=2; g.strokeRect(-12,-8,24,16); g.beginPath(); g.moveTo(-12,0); g.lineTo(12,-3); g.stroke(); g.restore(); } });
  const cover=(kind)=>canvasTex(128,128,(g,w,h)=>{ g.fillStyle='#6b6660'; if(kind==='manhole'){ g.beginPath(); g.arc(64,64,56,0,7); g.fill(); g.strokeStyle=INK; g.lineWidth=4; g.stroke(); g.lineWidth=3; for(let i=-3;i<=3;i++){ g.beginPath(); g.moveTo(24,64+i*12); g.lineTo(104,64+i*12); g.stroke(); } g.beginPath(); g.arc(64,64,44,0,7); g.stroke(); }
      else { g.fillRect(14,34,100,60); g.strokeStyle=INK; g.lineWidth=4; g.strokeRect(14,34,100,60); for(let i=0;i<7;i++){ g.fillStyle='#2a2420'; g.fillRect(22+i*13,42,6,44); } } });
  const hopscotch=()=>canvasTex(256,512,(g,w,h)=>{ g.strokeStyle='rgba(250,246,236,0.92)'; g.lineWidth=7; g.lineCap='round'; const cell=70, x0=w/2;
      const box=(x,y)=>{ g.strokeRect(x-cell/2,y,cell,cell); }; let y=h-cell-14; box(x0,y); y-=cell; box(x0-cell/2,y); box(x0+cell/2,y); y-=cell; box(x0,y); y-=cell; box(x0-cell/2,y); box(x0+cell/2,y); y-=cell; box(x0,y); g.beginPath(); g.arc(x0,y-10,34,Math.PI,0); g.stroke();
      g.fillStyle='rgba(250,246,236,0.92)'; g.font='bold 34px DejaVu Sans'; g.textAlign='center'; const ns=[[x0,h-cell+20,'1'],[x0-cell/2,h-2*cell+20,'2'],[x0+cell/2,h-2*cell+20,'3'],[x0,h-3*cell+20,'4']]; for(const [x,yy,t] of ns) g.fillText(t,x,yy+16); });
  const scuffs=()=>canvasTex(256,128,(g,w,h)=>{ g.strokeStyle='rgba(33,23,18,0.22)'; g.lineWidth=3; g.lineCap='round'; for(let i=0;i<9;i++){ const x=20+r()*(w-40), y=20+r()*(h-40); g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+18,y-6,x+30+r()*20,y+(r()-0.5)*10); g.stroke(); } g.fillStyle='rgba(120,90,60,0.35)'; for(let i=0;i<14;i++){ g.beginPath(); g.arc(20+r()*(w-40),20+r()*(h-40),2,0,7); g.fill(); } });

  const autumn=ctx.weather==='leaves';
  const leafCols=autumn?['#d9822b','#c8453a','#e0b13a','#a8612e']:['#7aa04a','#a8b84a','#d9b13a','#8c6a3a'];
  const front=[1.0,1.9], back=[-1.8,-1.05], wide=[-2.2,2.2];   // tall props stay out of the centre column (|x| < 1.0) between the lens and the actors
  if(OUT.includes(set)){
    const paved=['street','rooftop','station','market'].includes(set); const dirt=paved?null:'#b89a6c';
    if(dirt) for(let i=0;i<4;i++){ const x=-3+r()*6, z=-1.2+r()*4; decal(x,z,1.2+r()*1.4,0.8+r()*0.9,patch(dirt,'rgba(33,23,18,0.25)'),r()*3,0.75); }
    const nLeaves=autumn?7:(paved?1:3); for(let i=0;i<nLeaves;i++){ decal(-3.2+r()*6.4,-1.5+r()*4.2,0.9+r()*0.6,0.9+r()*0.6,leaves(leafCols),r()*6); }
    if(set==='street'||set==='rooftop'){ for(let i=0;i<4;i++) decal(-3+r()*6,-1.1+r()*4,1.2,1.2,cracks(),r()*6);
      for(let i=0;i<3;i++) decal(-3+r()*6,0.6+r()*2.2,0.7+r()*0.5,0.5+r()*0.3,stain(),r()*6);
      for(let i=0;i<3;i++) decal(-3.2+r()*6.4,-1.2+r()*4,0.45,0.45,litter(),r()*6);
      if(set==='street'){ decal(0.9+r()*0.5,1.5+r()*0.6,0.62,0.62,cover('manhole'),r()); decal(1.6,-1.25,0.5,0.5,cover('drain'),0); decal(-0.9+r()*0.3,1.9,0.95,1.9,hopscotch(),1.2+r()*0.3); } }
    if(set==='park'||set==='yard'||set==='field'){ for(let i=0;i<5;i++){ const p=spot(front,wide,0.25,20,true)||spot(back,wide,0.25,20,true); if(!p) continue; const gp=new THREE.Group(); for(let k=0;k<5;k++){ const pb=new THREE.Mesh(new THREE.IcosahedronGeometry(0.025+r()*0.04,0),T(['#a49a8c','#8f8678','#b8ad9c'][k%3])); pb.scale.y=0.55; pb.position.set((r()-0.5)*0.4,0.015,(r()-0.5)*0.3); gp.add(pb); } gp.position.set(p[0],0,p[1]); gp.userData.noCollide=true; S.add(gp,{cast:false}); out.props++; }
      if(S.tuft) for(let i=0;i<24;i++){ const x=-3.6+r()*7.2, z=0.8+r()*2.6; if(Math.abs(x)<0.9&&z<2) continue; S.tuft(x,z,0.9+r()*0.7); } }
  } else {
    for(let i=0;i<3;i++){ const x=room?room.xl+0.8+r()*(room.xr-room.xl-1.6):-2.5+r()*5, z=-0.6+r()*2.4; decal(x,z,1.4,0.7,scuffs(),r()*3,0.9); }
  }
  S.scene.add(layer1(dg));

  // ---- set pieces ----
  const props=new THREE.Group(); props.name='nearDressing';
  const place=(obj,p,ry)=>{ obj.position.set(p[0],0,p[1]); obj.rotation.y=ry??(r()-0.5)*1.2; props.add(obj); out.props++; return obj; };
  const mk=(geo,col,x,y,z,parent,rx=0,rz=0)=>{ const m=new THREE.Mesh(geo,typeof col==='string'?T(col):col); m.position.set(x,y,z); m.rotation.x=rx; m.rotation.z=rz; m.castShadow=true; m.receiveShadow=true; parent.add(m); return m; };
  const B={
    bucket(){ const g=new THREE.Group(); mk(new THREE.CylinderGeometry(0.15,0.11,0.28,14,1,true),new THREE.MeshToonMaterial({color:'#8fa3b5',side:THREE.DoubleSide}),0,0.14,0,g); mk(new THREE.CircleGeometry(0.11,14),'#8fa3b5',0,0.005,0,g,-Math.PI/2); mk(new THREE.TorusGeometry(0.15,0.008,6,20,Math.PI),'#5d6670',0,0.28,0,g); return g; },
    wateringCan(){ const g=new THREE.Group(); mk(new THREE.CylinderGeometry(0.11,0.12,0.22,14),'#5f9a6a',0,0.11,0,g); mk(new THREE.CylinderGeometry(0.015,0.022,0.3,8),'#5f9a6a',0.16,0.2,0,g,0,-0.9); mk(new THREE.TorusGeometry(0.08,0.012,6,14,Math.PI),'#4a7a54',-0.02,0.23,0,g); return g; },
    firewood(){ const g=new THREE.Group(); for(let row=0;row<3;row++) for(let k=0;k<4-row;k++) mk(new THREE.CylinderGeometry(0.055,0.055,0.5,9),'#9a6b42',(k-(3-row)/2)*0.115,0.055+row*0.1,0,g,0,Math.PI/2).rotation.set(0,0,Math.PI/2); return g; },
    sunflowers(){ const g=new THREE.Group(); const n=3+Math.floor(r()*3); for(let k=0;k<n;k++){ const hgt=1.1+r()*0.6, x=(k-n/2)*0.22+(r()-0.5)*0.06; mk(new THREE.CylinderGeometry(0.018,0.022,hgt,6),'#5e8a3a',x,hgt/2,0,g);
        for(const s of [-1,1]){ const lf=mk(new THREE.SphereGeometry(0.07,8,6),'#5e8a3a',x+s*0.07,hgt*0.55,0,g); lf.scale.set(1.4,0.5,0.4); }
        const head=new THREE.Group(); head.position.set(x,hgt,0.02); head.rotation.x=0.35; g.add(head); mk(new THREE.CylinderGeometry(0.15,0.15,0.03,16),'#f2c12e',0,0,0,head,Math.PI/2); mk(new THREE.CylinderGeometry(0.075,0.075,0.04,14),'#5a3a22',0,0,0.012,head,Math.PI/2); head.userData.sway=1; }
      return g; },
    cabbages(){ const g=new THREE.Group(); mk(new THREE.BoxGeometry(1.3,0.08,0.55),'#8a6a48',0,0.04,0,g); for(let k=0;k<5;k++){ const c=mk(new THREE.IcosahedronGeometry(0.1,1),'#8fbf5a',-0.5+k*0.25,0.15,(r()-0.5)*0.12,g); c.scale.y=0.8; } return g; },
    bicycle(){ const g=new THREE.Group(); const col=['#c8453a','#3e6fb0','#2f8a6a'][Math.floor(r()*3)];
      for(const x of [-0.42,0.42]){ mk(new THREE.TorusGeometry(0.28,0.022,6,26),'#2a2420',x,0.3,0,g); mk(new THREE.CylinderGeometry(0.02,0.02,0.04,8),'#888',x,0.3,0,g,Math.PI/2); }
      const bar=(x0,y0,x1,y1)=>{ const L=Math.hypot(x1-x0,y1-y0); mk(new THREE.CylinderGeometry(0.018,0.018,L,6),col,(x0+x1)/2,(y0+y1)/2,0,g,0,Math.atan2(x0-x1,y1-y0)); };
      bar(-0.42,0.3,-0.05,0.3); bar(-0.05,0.3,0.32,0.62); bar(-0.42,0.3,-0.12,0.62); bar(-0.12,0.62,0.32,0.62); bar(0.42,0.3,0.32,0.66); bar(-0.05,0.3,-0.14,0.7);
      mk(new THREE.BoxGeometry(0.2,0.04,0.08),'#2a2420',-0.14,0.72,0,g); mk(new THREE.CylinderGeometry(0.015,0.015,0.36,6),'#2a2420',0.32,0.7,0,g,Math.PI/2); g.rotation.z=0.0; return g; },
    laundry(){ const g=new THREE.Group(); for(const x of [-1.4,1.4]) mk(new THREE.CylinderGeometry(0.035,0.04,1.8,8),'#7a5a3e',x,0.9,0,g); mk(new THREE.CylinderGeometry(0.006,0.006,2.8,4),'#eee',0,1.72,0,g,0,Math.PI/2);
      const cols=['#e8e2d2','#c8453a','#3e6fb0','#f2c12e','#ffffff','#7fb07a']; let x=-1.1; for(let k=0;k<5;k++){ const w=0.3+r()*0.25, hgt=0.35+r()*0.3; const c=mk(new THREE.BoxGeometry(w,hgt,0.01),cols[Math.floor(r()*cols.length)],x+w/2,1.72-hgt/2,0,g); c.userData.sway=1; x+=w+0.12+r()*0.1; if(x>1.1) break; } return g; },
    wheelbarrow(){ const g=new THREE.Group(); const tray=mk(new THREE.BoxGeometry(0.6,0.22,0.42),'#4f7aa8',0,0.42,0,g); tray.rotation.z=-0.08; mk(new THREE.TorusGeometry(0.13,0.03,6,16),'#2a2420',0.42,0.14,0,g); for(const z of [-0.16,0.16]){ mk(new THREE.CylinderGeometry(0.018,0.018,0.8,6),'#7a5a3e',-0.15,0.42,z,g,0,1.35); mk(new THREE.CylinderGeometry(0.018,0.018,0.32,6),'#555',-0.18,0.16,z,g); } return g; },
    bin(){ const g=new THREE.Group(); const col=['#3e7a52','#4f6a8a','#7a7a7a'][Math.floor(r()*3)]; mk(new THREE.CylinderGeometry(0.24,0.2,0.75,14),col,0,0.375,0,g); mk(new THREE.CylinderGeometry(0.26,0.26,0.05,14),'#2f3a40',0,0.77,0,g); return g; },
    hydrant(){ const g=new THREE.Group(); mk(new THREE.CylinderGeometry(0.1,0.12,0.55,12),'#c8453a',0,0.275,0,g); mk(new THREE.SphereGeometry(0.1,12,8,0,Math.PI*2,0,Math.PI/2),'#c8453a',0,0.55,0,g); for(const s of [-1,1]) mk(new THREE.CylinderGeometry(0.04,0.04,0.12,8),'#c8453a',s*0.12,0.38,0,g,0,Math.PI/2); return g; },
    bikeRack(){ const g=new THREE.Group(); for(let k=0;k<3;k++) mk(new THREE.TorusGeometry(0.28,0.022,6,16,Math.PI),'#5d6670',k*0.35-0.35,0,0,g); return g; },
    planter(){ const g=new THREE.Group(); mk(new THREE.BoxGeometry(0.9,0.38,0.4),'#b5563a',0,0.19,0,g); for(let k=0;k<6;k++){ const f=mk(new THREE.IcosahedronGeometry(0.08,0),['#e05a6a','#f2c12e','#ffffff','#8a6ad0'][k%4],-0.35+k*0.14,0.44,(r()-0.5)*0.15,g); f.userData.sway=1; } return g; },
    stool(){ const g=new THREE.Group(); mk(new THREE.CylinderGeometry(0.17,0.17,0.04,14),'#9a6b42',0,0.45,0,g); for(let k=0;k<3;k++){ const a=k/3*Math.PI*2; mk(new THREE.CylinderGeometry(0.017,0.02,0.45,6),'#7a5232',Math.cos(a)*0.11,0.225,Math.sin(a)*0.11,g); } return g; },
    slippers(){ const g=new THREE.Group(); const col=['#c8453a','#3e6fb0','#e0b13a'][Math.floor(r()*3)]; for(const z of [-0.06,0.07]){ const s=mk(new THREE.BoxGeometry(0.24,0.04,0.09),col,(z>0?0.04:0),0.02,z,g); s.rotation.y=z*2; } g.userData.noCollide=true; return g; },
    bowl(){ const g=new THREE.Group(); mk(new THREE.CylinderGeometry(0.09,0.07,0.05,14),'#c8453a',0,0.025,0,g); mk(new THREE.CylinderGeometry(0.075,0.075,0.01,14),'#a8865a',0,0.05,0,g); g.userData.noCollide=true; return g; },
    books(){ const g=new THREE.Group(); let y=0; for(let k=0;k<4;k++){ const hgt=0.04+r()*0.03; mk(new THREE.BoxGeometry(0.28+r()*0.06,hgt,0.2),['#3e6fb0','#c8453a','#2f8a6a','#e0b13a'][k],0,y+hgt/2,0,g).rotation.y=(r()-0.5)*0.4; y+=hgt; } return g; },
    ball(){ const g=new THREE.Group(); const b=mk(new THREE.SphereGeometry(0.11,16,12),new THREE.MeshToonMaterial({map:canvasTex(128,64,(q,w,h)=>{ q.fillStyle='#e8413a'; q.fillRect(0,0,w,h); q.fillStyle='#fff'; q.fillRect(0,h*0.42,w,h*0.16); q.fillStyle='#f2c12e'; q.beginPath(); q.arc(w*0.25,h*0.25,9,0,7); q.fill(); })}),0,0.11,0,g); b.rotation.z=r()*3; g.userData.noCollide=true; return g; },
    broom(){ const g=new THREE.Group(); mk(new THREE.CylinderGeometry(0.014,0.014,1.2,6),'#b98a52',0,0.72,0,g,0,0.18); const br=mk(new THREE.ConeGeometry(0.13,0.3,10),'#d9b46a',-0.1,0.14,0,g); br.rotation.z=0.18; return g; },
  };
  const want={yard:[['laundry',back,0.2,1],['sunflowers',back,0.35,1],['firewood',back,0.35,1],['bucket',front,0.2,1],['wateringCan',front,0.18,1],['cabbages',back,0.7,1],['wheelbarrow',front,0.4,0.6],['bicycle',back,0.5,0.6]],
    street:[['bin',back,0.3,1],['hydrant',front,0.18,1],['bikeRack',back,0.6,0.8],['bicycle',back,0.5,0.8],['planter',front,0.5,1],['bin',front,0.3,0.5]],
    park:[['planter',back,0.5,1],['bin',back,0.3,1],['ball',front,0.15,0.8],['bicycle',back,0.5,0.7],['sunflowers',back,0.35,0.5]],
    field:[['sunflowers',back,0.35,1],['sunflowers',back,0.35,1],['bucket',front,0.2,1],['wheelbarrow',back,0.4,0.8]],
    rooftop:[['bucket',front,0.2,0.8],['bin',back,0.3,0.6]],
    garden:[['bucket',front,0.2,1],['wateringCan',front,0.18,1],['wheelbarrow',back,0.4,0.8],['sunflowers',back,0.35,0.8],['firewood',front,0.35,0.6]],
    market:[['bin',back,0.3,0.8],['bicycle',back,0.5,0.7],['bucket',front,0.2,0.6]],
    station:[['bin',back,0.3,0.8]],
    river:[['bucket',front,0.2,1],['firewood',front,0.35,0.4]],
    kitchen:[['stool',back,0.22,1],['slippers',front,0.15,1],['bowl',front,0.1,1],['broom',back,0.15,0.8]],
    room:[['slippers',front,0.15,1],['books',front,0.18,1],['ball',front,0.15,0.8],['stool',back,0.22,0.7]],
  }[set]||(ctx.indoor?[['slippers',front,0.15,0.8],['books',front,0.18,0.6]]:[['bucket',front,0.2,0.8]]);
  const zFront=ctx.indoor&&room?[1.1,Math.min(2.2,room.zb+9)]:front;
  for(const [name,zr0,rad,p] of want){ if(r()>p*(o.density??1)) continue; const lowName=['bucket','wateringCan','ball','slippers','bowl','books','cabbages','firewood'].includes(name);
    const zr=zr0===front&&!lowName?back:zr0;   // tall pieces only behind the actors: in front they would block the view at some angles
    const zz=zr===front?zFront:zr; const low=['bucket','wateringCan','ball','slippers','bowl','books','cabbages'].includes(name);
    const pt=spot(zz,name==='laundry'?[-2.2,2.2]:low&&zz!==back?[-1.5,1.5]:wide,rad,30,false,name==='laundry'||(low&&zz!==back), zz===back&&!low?1.15:0.95); if(!pt) continue;
    const obj=B[name](); place(obj,pt,name==='laundry'||name==='bikeRack'||name==='cabbages'?(r()-0.5)*0.3:undefined); obj.name=name; obj.updateMatrixWorld(true); occ.push(new THREE.Box3().setFromObject(obj).expandByScalar(0.03)); }
  // ---- MIDGROUND set pieces (z -2 … -5.5, wide): bigger things that make a place feel lived-in ----
  const cv=(w,h,draw)=>new THREE.MeshToonMaterial({map:canvasTex(w,h,draw)});
  const M={
    haystack(){ const g=new THREE.Group(); const h=mk(new THREE.SphereGeometry(0.75,14,10,0,Math.PI*2,0,Math.PI/2),'#d9b46a',0,0,0,g); h.scale.set(1,1.5,1); const t=mk(new THREE.ConeGeometry(0.35,0.5,10),'#c9a24a',0,1.25,0,g); return g; },
    barrel(){ const g=new THREE.Group(); for(let k=0;k<1+Math.floor(r()*2);k++){ const b=mk(new THREE.CylinderGeometry(0.22,0.22,0.6,14),'#8a5a32',(k-0.5)*0.48,0.3,(r()-0.5)*0.2,g); for(const y of [0.12,0.48]) mk(new THREE.TorusGeometry(0.225,0.015,4,18),'#3a3230',(k-0.5)*0.48,y,b.position.z,g,Math.PI/2); } return g; },
    cart(){ const g=new THREE.Group(); mk(new THREE.BoxGeometry(1.5,0.3,0.85),'#9a6b42',0,0.62,0,g); for(const x of [-0.5,0.5]) for(const z of [-0.47,0.47]){ const w=mk(new THREE.TorusGeometry(0.3,0.035,6,18),'#5a3d26',x,0.32,z,g); for(let k=0;k<4;k++) mk(new THREE.BoxGeometry(0.03,0.58,0.03),'#5a3d26',x,0.32,z,g,0,k*Math.PI/4); }
      mk(new THREE.CylinderGeometry(0.03,0.03,1.4,6),'#7a5232',1.35,0.55,0.2,g,0,Math.PI/2-0.25); mk(new THREE.CylinderGeometry(0.03,0.03,1.4,6),'#7a5232',1.35,0.55,-0.2,g,0,Math.PI/2-0.25);
      for(let k=0;k<5;k++){ const p=mk(new THREE.IcosahedronGeometry(0.13,0),['#c9a46a','#9cc46a','#e8822a'][k%3],-0.5+k*0.25,0.85,(r()-0.5)*0.3,g); } return g; },
    beehive(){ const g=new THREE.Group(); for(let k=0;k<2;k++){ mk(new THREE.BoxGeometry(0.45,0.5,0.45),['#e0b13a','#6aa0c8','#f6efe2'][Math.floor(r()*3)],k*0.6,0.45,0,g); mk(new THREE.BoxGeometry(0.55,0.06,0.55),'#7a5232',k*0.6,0.73,0,g); mk(new THREE.BoxGeometry(0.5,0.2,0.5),'#7a5232',k*0.6,0.1,0,g); } return g; },
    woodpile(){ const g=B.firewood(); g.scale.set(2.2,1.6,1.6); return g; },
    kiosk(){ const g=new THREE.Group(); const col=['#3e6fb0','#2f8a6a','#c8453a'][Math.floor(r()*3)]; mk(new THREE.BoxGeometry(1.4,1.9,1.1),col,0,0.95,0,g); mk(new THREE.BoxGeometry(1.0,0.6,0.02),'#bfe0f5',0,1.25,0.56,g);
      mk(new THREE.BoxGeometry(1.7,0.12,1.4),'#e6c9a0',0,1.96,0.05,g); const sg=mk(new THREE.BoxGeometry(1.2,0.3,0.03),cv(256,64,(q,w,h)=>{ q.fillStyle='#f6efe2'; q.fillRect(0,0,w,h); q.fillStyle='#211712'; q.font='bold 40px DejaVu Sans'; q.textAlign='center'; q.fillText(['ПРЕСА','КАВА','МОРОЗИВО','КВІТИ'][Math.floor(r()*4)],w/2,46); }),0,2.2,0.3,g); return g; },
    parkedCar(){ const g=new THREE.Group(); const col=['#c8453a','#e0b13a','#6aa0c8','#f6efe2','#2f8a6a'][Math.floor(r()*5)]; mk(new THREE.BoxGeometry(2.4,0.55,1.15),col,0,0.5,0,g); mk(new THREE.BoxGeometry(1.3,0.45,1.05),col,-0.15,0.98,0,g);
      for(const z of [-0.53,0.53]) mk(new THREE.BoxGeometry(1.1,0.32,0.02),'#bfe0f5',-0.15,1.0,z,g); for(const x of [-0.8,0.8]) for(const z of [-0.55,0.55]) mk(new THREE.CylinderGeometry(0.24,0.24,0.14,14),'#2a2420',x,0.24,z,g,Math.PI/2);
      for(const z of [-0.38,0.38]) mk(new THREE.SphereGeometry(0.07,8,6),'#fff4d6',1.2,0.55,z,g); return g; },
    adColumn(){ const g=new THREE.Group(); mk(new THREE.CylinderGeometry(0.4,0.4,2.2,18),cv(512,256,(q,w,h)=>{ q.fillStyle='#f1e6cf'; q.fillRect(0,0,w,h); for(let k=0;k<4;k++){ q.fillStyle=['#c8453a','#3e6fb0','#e0b13a','#2f8a6a'][k]; q.fillRect(10+k*125,30+r()*40,100,140); q.fillStyle='#fff'; q.fillRect(22+k*125,60+r()*30,76,14); } }),0,1.1,0,g); mk(new THREE.ConeGeometry(0.5,0.35,18),'#3e6a52',0,2.37,0,g); return g; },
    busStop(){ const g=new THREE.Group(); for(const x of [-0.9,0.9]) mk(new THREE.CylinderGeometry(0.03,0.03,2.1,6),'#5d6670',x,1.05,-0.3,g); mk(new THREE.BoxGeometry(2.0,0.06,0.9),'#3e6fb0',0,2.12,0,g); mk(new THREE.BoxGeometry(1.8,1.3,0.02),new THREE.MeshToonMaterial({color:'#bfe0f5',transparent:true,opacity:0.45}),0,1.3,-0.32,g);
      mk(new THREE.BoxGeometry(1.4,0.05,0.3),'#9a6b42',0,0.45,-0.15,g); const sg=mk(new THREE.BoxGeometry(0.5,0.5,0.03),cv(128,128,(q,w,h)=>{ q.fillStyle='#3e6fb0'; q.fillRect(0,0,w,h); q.fillStyle='#fff'; q.font='bold 80px DejaVu Sans'; q.textAlign='center'; q.fillText('А',w/2,96); }),1.15,2.2,-0.3,g); mk(new THREE.CylinderGeometry(0.025,0.025,2.3,6),'#5d6670',1.15,1.15,-0.3,g); return g; },
    flowerBed(){ const g=new THREE.Group(); const b=mk(new THREE.CylinderGeometry(0.75,0.8,0.25,20),'#b9ad9c',0,0.125,0,g); mk(new THREE.CylinderGeometry(0.68,0.68,0.02,20),'#6b4a30',0,0.255,0,g); for(let k=0;k<16;k++){ const a=r()*6.28, d=r()*0.6; mk(new THREE.IcosahedronGeometry(0.07,0),['#e05a6a','#f2c12e','#ffffff','#8a6ad0','#e8822a'][k%5],Math.cos(a)*d,0.33,Math.sin(a)*d,g); } return g; },
    iceCream(){ const g=new THREE.Group(); mk(new THREE.BoxGeometry(1.0,0.7,0.6),'#f6efe2',0,0.6,0,g); for(const x of [-0.35,0.35]) mk(new THREE.TorusGeometry(0.2,0.04,6,14),'#2a2420',x,0.2,0.32,g); mk(new THREE.CylinderGeometry(0.02,0.02,1.2,6),'#888',0,1.5,0,g);
      const u=mk(new THREE.ConeGeometry(0.8,0.35,12),'#e05a6a',0,2.15,0,g); return g; },
    gate(){ const g=new THREE.Group(); for(const x of [-0.7,0.7]) mk(new THREE.BoxGeometry(0.12,1.5,0.12),'#7a5232',x,0.75,0,g); for(let k=0;k<6;k++) mk(new THREE.BoxGeometry(0.1,1.05,0.03),'#a8865a',-0.5+k*0.2,0.6,0,g); mk(new THREE.BoxGeometry(1.2,0.08,0.04),'#8a6440',0,0.35,0.02,g); mk(new THREE.BoxGeometry(1.2,0.08,0.04),'#8a6440',0,0.9,0.02,g); return g; },
    milkCans(){ const g=new THREE.Group(); for(let k=0;k<3;k++){ mk(new THREE.CylinderGeometry(0.13,0.15,0.45,12),'#b9c0c8',(k-1)*0.3,0.22,(r()-0.5)*0.1,g); mk(new THREE.CylinderGeometry(0.07,0.12,0.12,12),'#b9c0c8',(k-1)*0.3,0.5,0,g); } return g; },
  };
  const MID={yard:['cart','haystack','barrel','beehive','woodpile','gate','milkCans'],garden:['haystack','beehive','barrel','cart','milkCans'],field:['haystack','haystack','cart','barrel'],
    street:['parkedCar','kiosk','adColumn','busStop','flowerBed','parkedCar'],park:['flowerBed','iceCream','kiosk','flowerBed'],market:['parkedCar','barrel','cart','kiosk','milkCans'],
    station:[],river:[],rooftop:['barrel']}[set];   /* river/station: water and rails behind the action line */
  if(MID&&!ctx.indoor){ const n=Math.round(Math.min(MID.length,3+2*(o.density??1))); const midZ=[-5.5,-2.1], midX=[-5,5];
    for(let i=0;i<n;i++){ const name=MID[i%MID.length]; const big=['cart','parkedCar','kiosk','busStop','haystack'].includes(name); const RAD={cart:1.45,parkedCar:1.3,kiosk:0.95,busStop:1.15,haystack:0.85,flowerBed:0.9,iceCream:0.7,barrel:0.6,beehive:0.75,woodpile:0.65,gate:0.8,milkCans:0.55,adColumn:0.55}; const rad=RAD[name]||(big?1.0:0.5);
      const pt=spot(midZ,midX,rad,40,false,false,big?2.6:1.6); if(!pt) continue; const obj=M[name](); place(obj,pt,name==='parkedCar'||name==='busStop'||name==='kiosk'||name==='gate'?(r()-0.5)*0.4:undefined); obj.name=name; out.mid=(out.mid||0)+1; obj.updateMatrixWorld(true); occ.push(new THREE.Box3().setFromObject(obj).expandByScalar(0.05)); } }
  S.add(props); return out; }

// ---------------------------------------------------------------- ANIMALS ----------------------------------------------------------------
// each animal = an ink drawing on a transparent card, redrawn on twos; draw(g, t) works in metres with y up (origin = feet centre)
const PALETTES={cat:[['#e0893c','#f4c48a'],['#8c8a90','#c9c7cc'],['#2d2a30','#f2ece0'],['#f4efe4','#d9b48a']],dog:[['#b98a52','#f0d9b0'],['#f2ece0','#8a5a32'],['#3a3230','#c9a46a']],
  chicken:[['#f6f0e2','#d9cdb8'],['#b4663a','#e0a060'],['#2d2a30','#6a6470']],pigeon:[['#8d93a3','#b9c0cc']],sparrow:[['#9a6b42','#e0c49a']]};
export function cardFor(S,W,H,PPM=256){ const c=document.createElement('canvas'); c.width=Math.round(W*PPM); c.height=Math.round(H*PPM); const g=c.getContext('2d');
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:0.04,side:THREE.DoubleSide,fog:false}));
  m.castShadow=true; m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:0.5,side:THREE.DoubleSide});
  m.userData.nmat=new THREE.ShaderMaterial({uniforms:{map:{value:tex}},side:THREE.DoubleSide,vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D map; varying vec2 vUv; void main(){ if(texture2D(map,vUv).a<0.5) discard; gl_FragColor=vec4(0.5,0.5,1.0,1.0);}'});
  m.userData.noSolid=true; m.userData.noCollide=true; m.userData.tex=tex;
  return {m,c,g,tex,W,H,PPM}; }
// pen: metres -> canvas, y up, origin at bottom centre
export function pen(card){ const {g,W,H,PPM}=card; g.setTransform(PPM,0,0,-PPM,W*PPM/2,H*PPM); g.lineJoin='round'; g.lineCap='round'; return g; }
const ink=(g,w=0.012)=>{ g.strokeStyle=INK; g.lineWidth=w; g.stroke(); };
function ell(g,x,y,rx,ry,rot,fill){ g.beginPath(); g.ellipse(x,y,rx,ry,rot,0,Math.PI*2); g.fillStyle=fill; g.fill(); ink(g); }

const DRAW_EXTRA={};
const DRAW={
  cat(g,t,s){ const [c0,c1]=s.pal, sw=Math.sin(t*1.6+s.ph)*0.5+Math.sin(t*0.7+s.ph*2)*0.3, blink=(((t+s.ph)%3.7)<0.12), ear=(((t*0.9+s.ph)%5.3)<0.18)?0.25:0;
    // tail
    g.beginPath(); g.moveTo(-0.1,0.05); g.bezierCurveTo(-0.26,0.03,-0.3+0.05*sw,0.18,-0.22+0.12*sw,0.26+0.03*sw); g.strokeStyle=INK; g.lineWidth=0.05; g.stroke(); g.strokeStyle=c0; g.lineWidth=0.032; g.stroke();
    // body (sitting) + chest
    g.beginPath(); g.moveTo(-0.14,0.0); g.bezierCurveTo(-0.19,0.2,-0.04,0.3,0.03,0.27); g.bezierCurveTo(0.1,0.22,0.1,0.06,0.09,0.0); g.closePath(); g.fillStyle=c0; g.fill(); ink(g);
    g.beginPath(); g.moveTo(0.0,0.02); g.bezierCurveTo(0.0,0.14,0.05,0.2,0.07,0.2); g.bezierCurveTo(0.09,0.12,0.08,0.05,0.07,0.02); g.fillStyle=c1; g.fill();
    ell(g,0.06,0.015,0.04,0.018,0,c0); ell(g,-0.02,0.015,0.04,0.018,0,c0);
    // head
    const hx=0.05, hy=0.34+0.004*Math.sin(t*2+s.ph);
    for(const [ex,k] of [[-0.045,ear],[0.05,0]]){ g.beginPath(); g.moveTo(hx+ex-0.03,hy+0.04); g.lineTo(hx+ex+(k?-0.03:0),hy+0.13-(k?0.02:0)); g.lineTo(hx+ex+0.03,hy+0.05); g.closePath(); g.fillStyle=c0; g.fill(); ink(g); }
    ell(g,hx,hy,0.085,0.072,0,c0);
    g.fillStyle=INK; if(blink){ g.beginPath(); g.moveTo(hx-0.01,hy+0.01); g.lineTo(hx+0.02,hy+0.01); g.moveTo(hx+0.04,hy+0.01); g.lineTo(hx+0.07,hy+0.01); g.lineWidth=0.008; g.strokeStyle=INK; g.stroke(); }
    else { g.beginPath(); g.ellipse(hx+0.005,hy+0.012,0.011,0.017,0,0,7); g.ellipse(hx+0.055,hy+0.012,0.011,0.017,0,0,7); g.fill(); }
    g.fillStyle='#e07a7a'; g.beginPath(); g.moveTo(hx+0.025,hy-0.012); g.lineTo(hx+0.04,hy-0.012); g.lineTo(hx+0.032,hy-0.022); g.fill();
    g.strokeStyle=INK; g.lineWidth=0.004; g.beginPath(); for(const d of [-1,1]){ g.moveTo(hx+0.08,hy-0.015); g.lineTo(hx+0.14,hy-0.015+d*0.012); } g.stroke();
    if(s.pal[0]==='#e0893c'||s.pal[0]==='#8c8a90'){ g.strokeStyle='rgba(33,23,18,0.55)'; g.lineWidth=0.008; g.beginPath(); for(const y of [0.12,0.17,0.22]){ g.moveTo(-0.13,y); g.lineTo(-0.07,y+0.015); } g.stroke(); } },
  dog(g,t,s){ const [c0,c1]=s.pal, br=1+0.03*Math.sin(t*2.4+s.ph), near=s.near||0, wagOn=near>0.3||((t*0.37+s.ph)%1)<0.35, wag=wagOn?Math.sin(t*22)*0.6:0.1*Math.sin(t+s.ph), lift=Math.max(near,ss(0.6,0.75,((t*0.13+s.ph*0.3)%1))*(1-ss(0.9,0.98,((t*0.13+s.ph*0.3)%1))));
    g.beginPath(); g.moveTo(-0.3,0.08); g.lineTo(-0.42-0.03*wag,0.14+0.05*wag); g.strokeStyle=INK; g.lineWidth=0.05; g.stroke(); g.strokeStyle=c0; g.lineWidth=0.032; g.stroke();
    ell(g,-0.06,0.1*br,0.27,0.1*br,0,c0); ell(g,0.13,0.025,0.09,0.025,0,c0); ell(g,-0.22,0.03,0.08,0.03,0,c0);
    const hx=0.22, hy=0.16+0.08*lift;
    ell(g,hx,hy,0.1,0.085,0,c0); ell(g,hx+0.1,hy-0.03,0.06,0.04,0,c1); g.fillStyle=INK; g.beginPath(); g.arc(hx+0.155,hy-0.015,0.017,0,7); g.fill();
    g.beginPath(); g.moveTo(hx-0.05,hy+0.06); g.bezierCurveTo(hx-0.12,hy+0.03,hx-0.1,hy-0.08,hx-0.06,hy-0.07); g.bezierCurveTo(hx-0.04,hy-0.02,hx-0.02,hy+0.04,hx-0.05,hy+0.06); g.fillStyle=c1==='#8a5a32'?c1:'#6a4a30'; g.fill(); ink(g);
    const sleepy=lift<0.3; g.fillStyle=INK; if(sleepy){ g.strokeStyle=INK; g.lineWidth=0.008; g.beginPath(); g.arc(hx+0.04,hy+0.025,0.015,Math.PI,0,true); g.stroke(); } else { g.beginPath(); g.ellipse(hx+0.045,hy+0.025,0.012,0.016,0,0,7); g.fill(); } },
  chicken(g,t,s){ const [c0,c1]=s.pal, cyc=((t*s.rate+s.ph)%1), peck=ss(0.55,0.65,cyc)*(1-ss(0.72,0.82,cyc)), scratch=((t*0.5+s.ph)%4)<0.5?Math.sin(t*18)*0.03:0;
    ell(g,0,0.17,0.13,0.1,-0.15,c0); g.beginPath(); g.moveTo(-0.1,0.2); g.lineTo(-0.19,0.31); g.lineTo(-0.14,0.18); g.closePath(); g.fillStyle=c0; g.fill(); ink(g);
    if(s.flap>0.05){ const fl=Math.sin(t*30+s.ph)*s.flap; g.beginPath(); g.moveTo(-0.05,0.2); g.quadraticCurveTo(-0.02,0.28+0.12*fl,0.06,0.3+0.1*fl); g.lineTo(0.05,0.2); g.closePath(); g.fillStyle=c1; g.fill(); ink(g,0.008); }
    ell(g,-0.01,0.17,0.07,0.045,-0.3,c1);
    g.strokeStyle='#d98a2a'; g.lineWidth=0.012; g.beginPath(); g.moveTo(-0.02,0.08); g.lineTo(-0.03+scratch,0.0); g.moveTo(0.03,0.08); g.lineTo(0.04,0.0); g.stroke();
    const hx=0.1+0.06*peck, hy=0.29-0.2*peck;
    g.beginPath(); g.moveTo(0.06,0.22); g.lineTo(hx,hy); g.strokeStyle=c0; g.lineWidth=0.06; g.stroke();
    ell(g,hx,hy,0.05,0.048,0,c0); g.fillStyle='#d23a2e'; g.beginPath(); g.arc(hx-0.01,hy+0.05,0.018,0,7); g.arc(hx+0.015,hy+0.052,0.016,0,7); g.fill(); g.beginPath(); g.ellipse(hx+0.035,hy-0.04,0.012,0.018,0,0,7); g.fill();
    g.fillStyle='#e8a12a'; g.beginPath(); g.moveTo(hx+0.04,hy+0.005); g.lineTo(hx+0.085,hy-0.008); g.lineTo(hx+0.04,hy-0.018); g.closePath(); g.fill(); ink(g,0.006);
    g.fillStyle=INK; g.beginPath(); g.arc(hx+0.015,hy+0.012,0.009,0,7); g.fill(); },
  pigeonFly(g,t,s){ const [c0,c1]=s.pal, sc=s.small?0.62:1, fl=Math.sin(t*34+s.ph); g.save(); g.scale(sc,sc);
    ell(g,0,0.12,0.1,0.05,0.15,c0); g.beginPath(); g.moveTo(-0.08,0.11); g.lineTo(-0.17,0.1); g.lineTo(-0.08,0.09); g.closePath(); g.fillStyle=c0; g.fill(); ink(g);
    for(const k of [0.75,1]){ g.beginPath(); g.moveTo(-0.03,0.13); g.quadraticCurveTo(-0.02,0.13+0.12*fl*k,0.05,0.14+0.16*fl*k); g.lineTo(0.04,0.13); g.closePath(); g.fillStyle=k<1?c1:c0; g.fill(); ink(g,0.008); }
    ell(g,0.1,0.15,0.035,0.032,0,s.small?c0:'#7d8494'); g.fillStyle=INK; g.beginPath(); g.arc(0.112,0.157,0.006,0,7); g.fill(); g.restore(); },
  pigeon(g,t,s){ const [c0,c1]=s.pal, cyc=((t*s.rate+s.ph)%1), peck=ss(0.6,0.68,cyc)*(1-ss(0.74,0.84,cyc)), bob=Math.sin(t*9+s.ph)*0.01*(s.walk?1:0), sc=s.small?0.62:1;
    g.save(); g.scale(sc,sc); ell(g,0,0.1+bob,0.11,0.065,-0.12,c0); g.beginPath(); g.moveTo(-0.09,0.11); g.lineTo(-0.17,0.08); g.lineTo(-0.09,0.08); g.closePath(); g.fillStyle=c0; g.fill(); ink(g);
    ell(g,-0.02,0.105+bob,0.06,0.035,-0.15,c1); g.strokeStyle='#d9705a'; g.lineWidth=0.01; g.beginPath(); g.moveTo(-0.01,0.05); g.lineTo(-0.015,0); g.moveTo(0.025,0.05); g.lineTo(0.03,0); g.stroke();
    const hx=0.09+0.04*peck, hy=0.17-0.13*peck+bob; ell(g,hx,hy,0.04,0.037,0,s.small?c0:'#7d8494'); if(!s.small){ g.fillStyle='rgba(110,170,140,0.8)'; g.beginPath(); g.ellipse(hx-0.02,hy-0.035,0.025,0.012,0.5,0,7); g.fill(); }
    g.fillStyle=INK; g.beginPath(); g.arc(hx+0.015,hy+0.008,0.007,0,7); g.fill(); g.fillStyle='#3a3030'; g.beginPath(); g.moveTo(hx+0.035,hy); g.lineTo(hx+0.065,hy-0.008); g.lineTo(hx+0.035,hy-0.012); g.fill(); g.restore(); },
};
const SIZE={cat:[0.5,0.55],dog:[0.95,0.42],chicken:[0.5,0.46],pigeon:[0.42,0.26],sparrow:[0.3,0.18]};

export function animalsLayer(S,ctx,spec='auto',o={}){
  if(spec==='none'||spec===false||spec==='0') return null;
  let list=spec==='auto'||spec==null||spec===true?(AUTO_ANIMALS[ctx.setting]||[]):String(spec).split(/[+,]/).map(s=>s.trim()).filter(Boolean);
  if(ctx.time==='night') list=list.filter(n=>n==='cat'||n==='dog');
  if(!list.length) return null;
  const r=ctx.rng, room=ctx.room, items=[];
  const lane=(x,z)=>(Math.abs(z)<0.9&&x>-2.7&&x<2.7)||(z>0&&Math.abs(x)<0.65);
  const occ=[]; S.scene.updateMatrixWorld(true); S.scene.traverse(m=>{ if(!m.isMesh||m.isInstancedMesh||m.userData.noSolid||m.userData.noCollide) return; const b=new THREE.Box3().setFromObject(m); if(!isFinite(b.min.x)) return; const s=b.getSize(new THREE.Vector3()); if(s.x>12||s.z>12||b.max.y<0.12) return; if(s.x<0.2&&s.z<0.2&&s.y<0.4) return; occ.push(b); });
  const spot=(rad)=>{ for(let i=0;i<60;i++){ const small=rad<0.3, back=r()<(ctx.setting==='station'?0:rad>=0.45?1:small?0.35:0.6),   /* the dog stays behind (in front it fills a close lens); nothing on the rails */ x=back?(r()-0.5)*3.0:(r()<0.5?-1:1)*(0.8+r()*0.8), z=back?-1.0-r()*0.6:0.95+r()*0.6; if(!small&&lane(x,z)) continue; if(Math.abs(z)<0.9) continue; if(room&&!(x>room.xl+0.6&&x<room.xr-0.6&&z>room.zb+0.6)) continue;
      const b=new THREE.Box3(new THREE.Vector3(x-rad,0,z-rad),new THREE.Vector3(x+rad,1,z+rad)); if(occ.some(q=>q.intersectsBox(b))) continue; occ.push(b); return [x,z]; } return null; };
  const add=(kind,base,extra={})=>{ const sz=SIZE[kind]; const card=cardFor(S,sz[0],sz[1]); const pals=PALETTES[kind]||PALETTES.pigeon;
    const st={kind,card,x0:base[0],z:base[1],pal:pals[Math.floor(r()*pals.length)],ph:r()*10,rate:0.25+r()*0.25,F:r()<0.5?1:-1,wander:kind==='chicken'||kind==='pigeon'||kind==='sparrow',small:kind==='sparrow',...extra};
    S.add(card.m,{cast:true,recv:false}); card.m.receiveShadow=false; items.push(st); return st; };
  for(const name of list){
    if(name==='chickens'||name==='pigeons'||name==='sparrows'){ const n=name==='chickens'?3:name==='pigeons'?4:3; const c=spot(0.25); if(!c) continue; const kind=name.slice(0,-1);
      for(let k=0;k<n;k++) add(kind,[c[0]+(r()-0.5)*0.9,c[1]+(r()-0.5)*0.5]); }
    else if(SIZE[name]){ const c=spot(name==='dog'?0.5:0.32); if(c) add(name,c); }
  }
  // REACTIONS (need engine/collide.js installed: S.collide.actorPos gives where every actor is at any frame):
  //   pigeons / sparrows fly up and away when an actor comes within about 1.9 m, stay away until nobody is within 2.6 m for
  //   2.5 s, then land back; chickens and the cat scatter outward (away from the actors' lane) and flap / hurry;
  //   the cat turns to watch the nearest actor; the dog lifts its head and wags; grass tufts bend under the actors' feet.
  const near=(f,x,z)=>{ const C=S.collide; if(!C||!C.actorPos) return {d:99}; let best={d:99}; for(let i=0;i<C.count;i++){ const p=C.actorPos(i,f); if(!p) continue; const d=Math.hypot(p.x-x,p.z-z); if(d<best.d) best={d,p}; } return best; };
  const FLY=40, CALM=75;
  const birdState=(a,f)=>{ const m=a.memo||(a.memo=[]); while(m.length<=Math.max(0,f)){ const g=m.length, prev=g?m[g-1]:{mode:'ground',t0:-1e9,dir:1,calm:0}; let st={...prev};
      const nb=near(g,a.x0,a.z);
      if(prev.mode==='ground'&&nb.d<1.9){ st={mode:'fly',t0:g,dir:Math.sign(a.x0-nb.p.x)||1,calm:0}; }
      else if(prev.mode==='fly'&&g-prev.t0>=FLY){ st.mode='away'; st.calm=0; }
      else if(prev.mode==='away'){ st.calm=nb.d>2.6?prev.calm+1:0; if(st.calm>=CALM){ st.mode='land'; st.t0=g; } }
      else if(prev.mode==='land'&&g-prev.t0>=FLY){ st.mode='ground'; }
      m.push(st); } return m[Math.max(0,f)]; };
  const pushRaw=(a,f,reach,maxP)=>{ const nb=near(f,a.x0,a.z); return nb.d<reach?maxP*ss(0,1,(reach-nb.d)/reach):0; };
  const pushAt=(a,f,reach,maxP)=>{ let p=0; for(let k=-8;k<=8;k++){ const w=0.5+0.5*Math.cos(Math.PI*k/9); p=Math.max(p,pushRaw(a,f+k,reach,maxP)*w); } return p; };
  let tufts=null;
  return { items, update(f,fps){ const t=f/fps, tq=Math.floor(f/2)*2/fps;            // drawn on twos
    const yaw=S.yawCard?S.yawCard(f):0, react=!!(S.collide&&S.collide.actorPos);
    for(const a of items){ let x=a.x0, z=a.z, y=0, F=a.F, kind=a.kind==='sparrow'?'pigeon':a.kind, extra={};
      if(a.wander){ const amp=a.kind==='chicken'?0.35:0.25, w=0.18+a.rate*0.3; const u=t*w+a.ph; x=a.x0+amp*Math.sin(u)+0.08*Math.sin(u*2.3); F=Math.cos(u)+0.23*2.3*Math.cos(u*2.3)>=0?1:-1; }
      if(react){
        if(kind==='pigeon'){ const st=birdState(a,f); if(st.mode!=='ground'){ const e=st.mode==='fly'?Math.min(1,(f-st.t0)/FLY):st.mode==='land'?1-Math.min(1,(f-st.t0)/FLY):1; const ee=e*e*(3-2*e);
            x=a.x0+st.dir*(0.3+2.6*ee)+(a.ph%1-0.5)*0.4*ee; y=2.2*Math.pow(ee,1.2); z=a.z-1.2*ee; F=st.mode==='land'?-st.dir:st.dir; kind='pigeonFly'; if(st.mode==='away') { a.card.m.visible=false; continue; } } }
        else if(kind==='chicken'||kind==='cat'){ const reach=kind==='cat'?1.9:2.2, maxP=kind==='cat'?0.6:0.9; const p=pushAt(a,f,reach,maxP), p1=pushAt(a,f-2,reach,maxP);
          z=a.z+Math.sign(a.z||1)*p; extra.flap=Math.min(1,Math.abs(p-p1)*12); if(kind==='chicken'&&extra.flap>0.1) F=Math.sign(a.z)>0?F:F;
          if(kind==='cat'){ const nb=near(f,a.x0,a.z); if(nb.d<3) F=Math.sign(nb.p.x-x)||F; y=0.05*Math.sin(Math.min(1,Math.abs(p-p1)*15)*Math.PI); } }
        else if(kind==='dog'){ const nb=near(f,a.x0,a.z); extra.near=ss(2.2,1.0,nb.d); if(nb.d<2.5) F=Math.sign(nb.p.x-x)||F; }
      }
      a.card.m.visible=true;
      const {card}=a; const g=pen(card); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,card.c.width,card.c.height); pen(card);
      DRAW[kind](g,tq,{...a,walk:a.wander,...extra}); card.tex.needsUpdate=true;
      card.m.position.set(x,card.H/2-0.005+y,z); card.m.scale.x=F; card.m.rotation.y=yaw; }
    // grass bends under the actors' feet
    if(react){ if(!tufts){ tufts=[]; S.scene.traverse(m=>{ if(m.userData&&m.userData.tuft&&Math.abs(m.position.z)<1.4) tufts.push({m,sy:m.scale.y}); }); }
      if(tufts.length){ const C=S.collide, P=[]; for(let i=0;i<C.count;i++){ const p=C.actorPos(i,f); if(p) P.push(p); }
        for(const q of tufts){ let bend=0, flat=0; for(const p of P){ if(Math.abs(q.m.position.z-p.z)>0.3) continue; for(const fx of p.feet){ const dx=q.m.position.x-fx, ad=Math.abs(dx); if(ad<0.24){ const k=1-ad/0.24; bend+=Math.sign(dx||1)*0.7*k; flat=Math.max(flat,k); } } }
          q.m.rotation.z+=-bend; q.m.scale.y=q.sy*(1-0.35*flat); } } } } };
}
