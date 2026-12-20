// engine/world_layers.js — the three planes of the universal world: FOREGROUND parallax, MIDGROUND detail (procedural textures,
// grime/AO, seed clutter), BACKGROUND (multi-depth horizon, real window views) + AMBIENT LIFE (clouds, wind sway, birds, crowd).
// All builders take (S, ctx) from engine/world.js and return {update(f,fps)} or null. Deterministic from frame + seed.
import * as THREE from 'three';
import { makeTexture } from './textures.js';
import { layer1, glowTex } from './atmosphere.js';
export const FOREGROUND_NAMES=['branch','fence','doorframe','table_edge','chair_back','shelf_edge','hanging_lamp','bus_rail','none','auto'];
export const HORIZON_NAMES=['village','city','hills','field','coast','auto'];
const FG_AUTO={yard:['branch','fence'],street:['branch'],rooftop:['fence'],field:['branch'],room:['chair_back','hanging_lamp'],kitchen:['table_edge','hanging_lamp'],
  school:['chair_back','doorframe'],shop:['shelf_edge'],hospital:['doorframe'],bus:['bus_rail'],cafe:['table_edge','hanging_lamp'],office:['table_edge'],hallway:['doorframe'],park:['branch','fence'],garden:['fence'],market:[],station:[],river:['branch'],empty:[]};
const HZ_AUTO={yard:'village',street:'city',rooftop:'city',field:'field',park:'hills',empty:'hills',garden:'village',market:'city',station:'city',river:'hills'};
const hsl=(h,s,l)=>new THREE.Color().setHSL(((h%1)+1)%1,s,l);
// ---------------------------------------------------------------- FOREGROUND ----------------------------------------------------------------
// Elements live in WORLD space (so they parallax against the set during arcs/pushes) but are re-anchored to a frame corner from the camera
// poses averaged over ±1.2 s inside the current take (never across a cut). Dark, low-saturation, unfogged, kept to the margins.
export function foregroundLayer(S,ctx,spec){ let list=spec==='auto'||spec==null||spec===true?(FG_AUTO[ctx.setting]||(ctx.indoor?['chair_back']:['branch'])):spec==='none'||spec===false?[]:String(spec).split(/[+,]/);
  list=list.filter(n=>FOREGROUND_NAMES.includes(n)&&n!=='none'&&n!=='auto'); if(!list.length) return null;
  const r=ctx.rng, dark=k=>c=>new THREE.MeshToonMaterial({color:new THREE.Color(c).multiplyScalar(k),gradientMap:null,fog:false});
  const M=dark(ctx.time==='night'?0.45:0.62); const els=[];
  const mk=(name,side)=>{ const g=new THREE.Group(); const box=(w,h,d,c,x,y,z,rz=0)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c)); m.position.set(x,y,z); m.rotation.z=rz; g.add(m); return m; };
    const cyl=(r0,r1,h,c,x,y,z,rz=0,rx=0)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,8),M(c)); m.position.set(x,y,z); m.rotation.z=rz; m.rotation.x=rx; g.add(m); return m; };
    let ndc=[0.9,-0.95], dist=1.5, sway=0;
    if(name==='branch'){ ndc=[1.08,1.04]; dist=2.3; sway=1; const L=0.9; cyl(0.035,0.05,L,'#5a3e2a',-L*0.35,-L*0.18,0,-1.1); for(let i=0;i<4;i++){ const t=0.25+i*0.2; cyl(0.01,0.018,0.32,'#5a3e2a',-L*0.7*t,-L*0.36*t-0.05,0.02,-0.3+i*0.5); }
      for(let i=0;i<7;i++){ const m=new THREE.Mesh(new THREE.IcosahedronGeometry(0.07+r()*0.05,0),M(['#3f6b2e','#4d7a34','#365e28'][i%3])); m.scale.set(1.3,0.8,0.7); m.position.set(-0.08-r()*0.6,-0.05-r()*0.35,(r()-0.5)*0.15); g.add(m); } }
    else if(name==='fence'){ ndc=[1.02,-1.04]; dist=2.1; for(let i=0;i<3;i++) box(0.07,0.5+r()*0.08,0.03,'#c9b08a',-i*0.14,0.12,0); box(0.45,0.05,0.03,'#b59a74',-0.14,0.25,-0.02); box(0.45,0.05,0.03,'#b59a74',-0.14,0.02,-0.02); }
    else if(name==='doorframe'){ ndc=[1.02,0]; dist=1.8; box(0.12,3.2,0.12,'#8a6a4c',0,0,0); box(0.04,3.2,0.16,'#6e5039',-0.07,0,0); }
    else if(name==='table_edge'){ ndc=[1.03,-1.03]; dist=2.0; box(0.7,0.05,0.5,'#a97b52',-0.2,0.02,0); box(0.7,0.04,0.02,'#7d5a3a',-0.2,-0.01,0.25); cyl(0.04,0.035,0.09,'#e9e3d8',-0.38,0.09,0.05); }
    else if(name==='chair_back'){ ndc=[1.04,-1.05]; dist=2.1; box(0.05,0.75,0.05,'#7a5636',0,0.1,0); box(0.05,0.75,0.05,'#7a5636',-0.42,0.1,0); box(0.5,0.07,0.05,'#8a6440',-0.21,0.45,0); for(let i=0;i<3;i++) box(0.04,0.5,0.03,'#8a6440',-0.08-i*0.13,0.18,0); }
    else if(name==='shelf_edge'){ ndc=[1.04,0.6]; dist=2.0; box(0.6,0.035,0.3,'#9c7651',-0.15,0,0); const cols=['#c8453a','#3d7fc4','#e3b23c','#4f8a3a']; for(let i=0;i<4;i++){ const h=0.14+r()*0.08; box(0.05,h,0.16,cols[i],-0.05-i*0.07,h/2+0.02,0); } }
    else if(name==='hanging_lamp'){ ndc=[0.8,1.0]; dist=2.2; sway=1; cyl(0.006,0.006,0.6,'#2d2d2d',0,0.3,0); const s=new THREE.Mesh(new THREE.ConeGeometry(0.17,0.16,14,1,true),M('#c9a24a')); s.material.side=THREE.DoubleSide; g.add(s);
      const b=new THREE.Mesh(new THREE.SphereGeometry(0.045,8,6),new THREE.MeshBasicMaterial({color:ctx.P.lamps>0?'#fff0c0':'#e9e0c8',fog:false})); b.position.y=-0.06; g.add(b); }
    else if(name==='bus_rail'){ ndc=[1.0,0]; dist=1.8; cyl(0.028,0.028,3.2,'#e3b23c',0,0,0); cyl(0.022,0.022,1.2,'#e3b23c',-0.55,1.05,0,Math.PI/2); }
    if(side<0){ g.scale.x=-1; ndc=[-ndc[0],ndc[1]]; }
    g.traverse(m=>{ m.userData.noSolid=true; m.castShadow=false; m.receiveShadow=false; }); g.userData.noSolid=true; S.add(g,{cast:false,recv:false});
    return {g,ndc,dist,sway,name}; };
  list.forEach((n,i)=>els.push(mk(n,(i%2===0)===(r()<0.5)?1:-1)));
  const tmp=new THREE.PerspectiveCamera(60,S.W/S.H,0.1,100), v=new THREE.Vector3(), acc=new THREE.Vector3(), fw=new THREE.Vector3();
  const take=f=>{ const T=S.camTrack; let a=-1e9,b=1e9; if(T&&T.cuts) for(const c of T.cuts){ if(c<=f) a=Math.max(a,c); else b=Math.min(b,c); } return [a,b-1]; };
  return { els, update(f,fps){ if(!S.camPose) return; const [a,b]=take(f); const P=[]; for(let k=-36;k<=36;k+=9){ const ff=Math.max(a,Math.min(b,f+k)); try{ P.push(S.camPose(ff)); }catch(e){} } if(!P.length) return;
      for(const E of els){ acc.set(0,0,0); let yaw=0, n=0;
        for(const p of P){ if(!p||!p.pos) continue; tmp.position.set(...p.pos); tmp.fov=p.fov||60; tmp.updateProjectionMatrix(); tmp.lookAt(...p.tgt); tmp.updateMatrixWorld(true);
          v.set(E.ndc[0],E.ndc[1],0.5).unproject(tmp).sub(tmp.position).normalize(); tmp.getWorldDirection(fw); const d=E.dist/Math.max(0.2,v.dot(fw)); acc.addScaledVector(v,d).add(tmp.position); yaw+=Math.atan2(fw.x,fw.z)+Math.PI; n++; }
        if(!n){ E.g.visible=false; continue; } E.g.visible=true; E.g.position.copy(acc.multiplyScalar(1/n)); E.g.rotation.set(0,yaw/n,E.sway?0.03*Math.sin(f/fps*1.3+E.ndc[0]):0); } } }; }
// ---------------------------------------------------------------- MIDGROUND ----------------------------------------------------------------
// 1) retexture big flat untextured surfaces (procedural textures by orientation + seed), 2) grime/AO strips at wall/floor and wall/wall
// junctions, 3) seed-driven clutter placed only where nothing else is (box overlap test against the existing set).
const WALL_TEX={cafe:'plaster',office:'plaster',hallway:'plaster',room:['wallpaper','plaster','wood_planks'],kitchen:['tile','wallpaper','plaster'],school:['plaster','wallpaper'],shop:['plaster','brick','tile'],hospital:['tile','plaster'],bus:['plaster'],
  yard:['plaster','brick'],street:['brick','plaster','concrete'],rooftop:['brick','concrete'],field:['plaster','wood_planks'],empty:['plaster','brick']};
const FLOOR_TEX={room:['wood_planks'],kitchen:['tile','wood_planks'],school:['wood_planks','tile'],shop:['tile','concrete'],hospital:['tile'],bus:['concrete'],rooftop:['concrete','asphalt'],street:['asphalt'],empty:['grass']};
export function midgroundDetail(S,ctx,density=1){ const r=ctx.rng, out={added:0,retex:0}; const wt=WALL_TEX[ctx.setting]||['plaster','brick'], ft=FLOOR_TEX[ctx.setting]||['concrete'];
  const wallKind=wt[Math.floor(r()*wt.length)], hue=r(), wallTint='#'+hsl(hue,0.25+r()*0.25,0.82).getHexString(), floorKind=ft[Math.floor(r()*ft.length)];
  const occ=[]; S.scene.updateMatrixWorld(true);
  const big=[]; S.scene.traverse(m=>{ if(!m.isMesh||m.userData.noSolid||!(m.layers.mask&1)||m.isInstancedMesh) return; const b=new THREE.Box3().setFromObject(m); if(!isFinite(b.min.x)) return; const s=b.getSize(new THREE.Vector3());
    if(s.x<5&&s.z<5&&s.y<5) occ.push(b); else big.push({m,b,s}); });
  // retexture: interior walls (and exterior big walls) without a map
  for(const {m,s} of big){ const mt=m.material; if(!mt||Array.isArray(mt)||mt.map||!mt.isMeshToonMaterial) continue; const vertical=s.y>1.2&&(s.x<0.5||s.z<0.5), horiz=s.y<0.4;
    if(vertical&&ctx.indoor){ const w=Math.max(s.x,s.z); m.material=mt.clone(); m.material.map=makeTexture(THREE,wallKind,{seed:ctx.seed,rep:[Math.max(1,Math.round(w/2.6)),1],tint:'#ffffff',grime:0.7}); m.material.color.lerp(new THREE.Color(wallTint),0.55); out.retex++; }
    else if(horiz&&ctx.indoor&&m.position.y<0.2&&s.x>5){ m.material=mt.clone(); m.material.map=makeTexture(THREE,floorKind,{seed:ctx.seed+3,rep:[Math.round(s.x/2.2),Math.round(s.z/2.2)],tint:'#ffffff',grime:0,ao:0}); out.retex++; } }
  // seeds other than 1 also re-dress textured walls / floors with a seed-picked procedural texture (same location, new decor)
  if(ctx.indoor&&(ctx.seed|0)!==1) for(const {m,s} of big){ const mt=m.material; if(!mt||Array.isArray(mt)||!mt.map||!mt.isMeshToonMaterial||m.userData._redressed) continue;
    const vertical=s.y>1.2&&(s.x<0.5||s.z<0.5), floor=s.y<0.4&&m.position.y<0.2&&s.x>5; if(!vertical&&!floor) continue; m.material=mt.clone(); m.userData._redressed=1; m.material.color.set('#ffffff');
    if(vertical){ const w=Math.max(s.x,s.z); m.material.map=makeTexture(THREE,wallKind,{seed:ctx.seed,rep:[Math.max(1,Math.round(w/2.6)),1],tint:'#ffffff',grime:0.7}); m.material.color.lerp(new THREE.Color(wallTint),0.55); }
    else m.material.map=makeTexture(THREE,floorKind,{seed:ctx.seed+3,rep:[Math.round(s.x/2.2),Math.round(s.z/2.2)],tint:'#'+new THREE.Color().setHSL(r(),0.25,0.8).getHexString(),grime:0,ao:0}); out.retex++; }
  // re-tint existing wall/floor textures per seed so seeds read differently even on textured sets
  if(ctx.indoor) for(const {m,s} of big){ const mt=m.material; if(!mt||Array.isArray(mt)||!mt.map||!mt.isMeshToonMaterial||!(s.y>1.2&&(s.x<0.5||s.z<0.5))) continue; if(m.userData._tinted) continue; m.material=mt.clone(); m.material.color.lerp(new THREE.Color(wallTint),0.4); m.userData._tinted=1; }
  // seed palette: seed 1 keeps the location's own colours; other seeds visibly vary facades, roofs, fences, foliage and props
  if((ctx.seed|0)!==1){
    if(ctx.indoor){
      const dh=0.12+r()*0.5, ds=0.85+r()*0.3, done=new Set();
      S.scene.traverse(m=>{ if(!m.isMesh||m.userData.noSolid||!(m.layers.mask&1)) return; const mt=m.material; if(!mt||Array.isArray(mt)||!mt.isMeshToonMaterial||mt.map) return;
        const b=new THREE.Box3().setFromObject(m), sz=b.getSize(new THREE.Vector3()); if(sz.x>4.5||sz.z>4.5) return; const hh={}; mt.color.getHSL(hh); if(hh.s<0.18||hh.l<0.12||hh.l>0.92||(hh.h>0.17&&hh.h<0.45)) return;
        if(!done.has(mt)){ done.add(mt); mt.color.setHSL((hh.h+dh)%1,Math.min(1,hh.s*ds),hh.l); } });
    } else {
      const OUT_PALS=[
        {wall:'#e8c9a8',wall2:'#d9b28a',roof:'#9c3b2c',fence:'#7c5a3c',fol:'#5a8c3a',fol2:'#7aa644',accent:'#3a6e8c',tex:'plaster'},
        {wall:'#c8d8e6',wall2:'#b4c6d8',roof:'#425066',fence:'#d6d2c8',fol:'#3f7d4c',fol2:'#569460',accent:'#c45a3a',tex:'brick'},
        {wall:'#f0dfb0',wall2:'#e4cc92',roof:'#3a5e48',fence:'#5a4636',fol:'#889c36',fol2:'#b5a43a',accent:'#8a3e5a',tex:'plaster'},
        {wall:'#e6c2be',wall2:'#d4a8a4',roof:'#5c4238',fence:'#8c7e70',fol:'#4e8244',fol2:'#c88836',accent:'#2e6878',tex:'brick'},
        {wall:'#d4e0c8',wall2:'#c0d0b4',roof:'#a8562e',fence:'#6e4e34',fol:'#387458',fol2:'#689852',accent:'#b84048',tex:'wood_planks'},
        {wall:'#ddd0e4',wall2:'#cab8d4',roof:'#3c4654',fence:'#c6beb4',fol:'#6c8e38',fol2:'#9aa63c',accent:'#c87a2e',tex:'plaster'},
      ];
      const pal=OUT_PALS[Math.abs((ctx.seed|0)*3+7)%OUT_PALS.length];
      const swGroups=new Set();
      S.scene.traverse(m=>{
        if(m.userData&&m.userData.sway&&!swGroups.has(m)&&m.position.z<-0.5&&m.children.some(ch=>ch.geometry&&/Icosa|Sphere|Dodeca/.test(ch.geometry.type))){ swGroups.add(m);
          const dx=(r()-0.5)*0.55; if(Math.abs(m.position.x)>1.2) m.position.x+=dx;
          m.rotation.y+=(r()-0.5)*0.9; const sc=0.92+r()*0.18; m.scale.multiplyScalar(sc); }
        if(!m.isMesh||m.userData.noSolid||!(m.layers.mask&1)||m.isInstancedMesh) return;
        const mt=m.material; if(!mt||Array.isArray(mt)||!mt.isMeshToonMaterial) return;
        const b=new THREE.Box3().setFromObject(m), sz=b.getSize(new THREE.Vector3());
        if(sz.x>25||sz.z>25) return; // skip huge ground planes
        const hh={}; mt.color.getHSL(hh);
        const gt=m.geometry&&m.geometry.type||'';
        // Roofs: cones, cylinders/prisms above y=1.5, or sloped top meshes
        if(gt==='ExtrudeGeometry'||(gt==='ConeGeometry'||gt==='CylinderGeometry'&&b.min.y>1.4)||(b.min.y>1.8&&sz.x>1.8&&sz.y>0.4&&!(hh.h>0.18&&hh.h<0.44))){
          m.material=mt.clone(); m.material.color.set(pal.roof).offsetHSL((r()-0.5)*0.04,(r()-0.5)*0.08,(r()-0.5)*0.06); return;
        }
        // Foliage: green spheres/icosahedrons/dodecahedrons/cones
        if(hh.h>0.17&&hh.h<0.46&&hh.s>0.18&&b.max.y>0.7){
          m.material=mt.clone(); m.material.color.set(r()<0.55?pal.fol:pal.fol2).offsetHSL((r()-0.5)*0.04,(r()-0.5)*0.06,(r()-0.5)*0.06); return;
        }
        // House / building facades: large boxes sitting on ground
        if(gt==='BoxGeometry'&&sz.y>1.5&&sz.x>1.6&&b.min.y<0.6){
          m.material=mt.clone(); m.material.color.set(r()<0.6?pal.wall:pal.wall2).offsetHSL((r()-0.5)*0.03,0,(r()-0.5)*0.05);
          if(r()<0.85){ m.material.map=makeTexture(THREE,pal.tex,{seed:ctx.seed,rep:[Math.max(1,Math.round(sz.x/2.2)),Math.max(1,Math.round(sz.y/2.2))],tint:'#ffffff',grime:0.55,ao:0.35}); }
          return;
        }
        // Fences: low thin posts/rails (y < 1.5, warm/brownish)
        if(gt==='BoxGeometry'&&b.max.y<1.55&&(sz.x<0.3||sz.z<0.3)&&hh.h<0.17&&hh.s>0.10){
          m.material=mt.clone(); m.material.color.set(pal.fence).offsetHSL((r()-0.5)*0.02,0,(r()-0.5)*0.05); return;
        }
        // Shutters, doors, trim, small props
        if(sz.x<2.5&&sz.z<2.5&&hh.s>0.22&&!(hh.h>0.17&&hh.h<0.45)){
          m.material=mt.clone(); m.material.color.lerp(new THREE.Color(pal.accent),0.55).offsetHSL((r()-0.5)*0.06,0,0);
        }
      });
    }
  }
  // grime / AO strips (interiors with known room bounds)
  const R=ctx.room; const strips=new THREE.Group();
  if(R){ const gc=document.createElement('canvas'); gc.width=8; gc.height=128; const gx=gc.getContext('2d'); const G=gx.createLinearGradient(0,0,0,128); G.addColorStop(0,'rgba(40,28,20,0)'); G.addColorStop(1,'rgba(40,28,20,0.55)'); gx.fillStyle=G; gx.fillRect(0,0,8,128);
    const T=new THREE.CanvasTexture(gc); const mat=new THREE.MeshBasicMaterial({map:T,transparent:true,depthWrite:false,fog:true});
    const strip=(w,h,x,y,z,ry,rz=0)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat); m.position.set(x,y,z); m.rotation.y=ry; m.rotation.z=rz; strips.add(m); };
    const W=R.xr-R.xl, zc=R.zb+5;
    strip(W,0.55,(R.xl+R.xr)/2,0.28,R.zb+0.015,0); strip(10,0.55,R.xl+0.015,0.28,zc,Math.PI/2); strip(10,0.55,R.xr-0.015,0.28,zc,-Math.PI/2);
    strip(W,0.45,(R.xl+R.xr)/2,R.hc-0.24,R.zb+0.016,0,Math.PI);                                 // ceiling junction AO
    strip(R.hc,0.5,R.xl+0.26,R.hc/2,R.zb+0.017,0,-Math.PI/2); strip(R.hc,0.5,R.xr-0.26,R.hc/2,R.zb+0.017,0,Math.PI/2);   // back corners
    S.scene.add(layer1(strips)); }
  // clutter
  const tryPlace=(b,pad=0.06)=>{ const e=b.clone().expandByScalar(pad); for(const o of occ) if(o.intersectsBox(e)) return false; occ.push(b); return true; };
  const g=new THREE.Group(); const T=c=>S.toon(c);
  const put=(obj,minY=0)=>{ obj.updateMatrixWorld(true); const b=new THREE.Box3().setFromObject(obj); if(!tryPlace(b)) return false; g.add(obj); out.added++; return true; };
  const canvasTex=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; };
  const art=(kind)=>canvasTex(128,128,(x,w,h)=>{ const c1=hsl(r(),0.5,0.6).getStyle(), c2=hsl(r(),0.55,0.45).getStyle(); x.fillStyle='#f4ecd8'; x.fillRect(0,0,w,h);
    if(kind==='calendar'){ x.fillStyle=c2; x.fillRect(0,0,w,30); x.strokeStyle='rgba(50,35,28,0.6)'; for(let i=0;i<=5;i++){ x.beginPath(); x.moveTo(8,40+i*16); x.lineTo(w-8,40+i*16); x.stroke(); } for(let j=0;j<=7;j++){ x.beginPath(); x.moveTo(8+j*16,40); x.lineTo(8+j*16,120); x.stroke(); } x.fillStyle='#c8453a'; x.fillRect(8+16*((r()*7)|0)+2,42+16*((r()*5)|0),12,12); }
    else if(kind==='poster'){ x.fillStyle=c1; x.fillRect(0,0,w,h); x.fillStyle=c2; x.beginPath(); x.arc(w/2,h*0.42,30,0,7); x.fill(); x.fillStyle='#f4ecd8'; x.fillRect(14,h-34,w-28,8); x.fillRect(24,h-20,w-48,6); }
    else { x.fillStyle=hsl(0.55+r()*0.1,0.4,0.75).getStyle(); x.fillRect(0,0,w,h*0.55); x.fillStyle=hsl(0.25+r()*0.1,0.4,0.5).getStyle(); x.beginPath(); x.moveTo(0,h*0.6); x.quadraticCurveTo(w*0.4,h*0.35,w,h*0.55); x.lineTo(w,h); x.lineTo(0,h); x.fill(); x.fillStyle=c2; x.beginPath(); x.arc(w*0.7,h*0.25,10,0,7); x.fill(); }
    x.strokeStyle='rgba(40,28,20,0.8)'; x.lineWidth=5; x.strokeRect(2,2,w-4,h-4); });
  const N=Math.round((ctx.indoor?10:9)*density);
  if(ctx.indoor&&R){ const walls=[{z:R.zb+0.03,ry:0,x0:R.xl+0.5,x1:R.xr-0.5}];
    for(let i=0;i<N*3&&out.added<N;i++){ const kind=['frame','poster','calendar','clock','shelf','hooks','outlet','switch','rug','plant','bin'][Math.floor(r()*11)]; const Wl=walls[0]; const x=Wl.x0+r()*(Wl.x1-Wl.x0); let o=null;
      if(kind==='frame'||kind==='poster'||kind==='calendar'){ const w=kind==='poster'?0.5:kind==='calendar'?0.36:0.42+r()*0.25, h=kind==='poster'?0.7:kind==='calendar'?0.46:w*0.78; o=new THREE.Mesh(new THREE.BoxGeometry(w,h,0.03),[T('#5a4030'),T('#5a4030'),T('#5a4030'),T('#5a4030'),new THREE.MeshToonMaterial({map:art(kind)}),T('#5a4030')]); o.position.set(x,1.45+r()*0.7,Wl.z+0.02); }
      else if(kind==='clock'){ const c=canvasTex(128,128,(q,w,h)=>{ q.fillStyle='#fbf6ea'; q.beginPath(); q.arc(64,64,60,0,7); q.fill(); q.strokeStyle='#2a1d1a'; q.lineWidth=6; q.stroke(); q.lineWidth=5; q.beginPath(); q.moveTo(64,64); q.lineTo(64,22); q.moveTo(64,64); q.lineTo(94,70); q.stroke(); });
        o=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.17,0.04,24),[T('#2a1d1a'),new THREE.MeshToonMaterial({map:c}),T('#2a1d1a')]); o.rotation.x=Math.PI/2; o.rotation.y=0; o.position.set(x,2.2+r()*0.3,Wl.z+0.03); }
      else if(kind==='shelf'){ o=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.04,0.2),T('#8a6440')); o.add(b); for(let k=0;k<3;k++){ const j=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.12+r()*0.08,10),T(hsl(r(),0.45,0.55).getStyle())); j.position.set(-0.25+k*0.25,0.09,0); o.add(j); } o.position.set(x,1.65+r()*0.4,Wl.z+0.11); }
      else if(kind==='hooks'){ o=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.6,0.07,0.03),T('#7a5636')); o.add(b); const coat=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.55,0.08),T(hsl(r(),0.4,0.45).getStyle())); coat.position.set(-0.12,-0.3,0.05); o.add(coat); o.position.set(x,1.75,Wl.z+0.03); }
      else if(kind==='outlet'||kind==='switch'){ o=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.11,0.015),T('#f2efe6')); o.position.set(x,kind==='outlet'?0.32:1.12,Wl.z+0.01); }
      else if(kind==='rug'){ o=new THREE.Mesh(new THREE.BoxGeometry(1.4+r()*0.8,0.01,0.8+r()*0.4),T(hsl(r(),0.45,0.55).getStyle())); o.position.set(x*0.6,0.006,-1.2-r()*1.0); const inner=new THREE.Mesh(new THREE.BoxGeometry(o.geometry.parameters.width*0.7,0.012,o.geometry.parameters.depth*0.6),T(hsl(r(),0.4,0.75).getStyle())); inner.position.y=0.002; o.add(inner); }
      else if(kind==='plant'){ o=new THREE.Group(); const p=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.1,0.26,12),T('#b5563a')); p.position.y=0.13; o.add(p); for(let k=0;k<4;k++){ const l=new THREE.Mesh(new THREE.IcosahedronGeometry(0.13,0),T('#4f8a3a')); l.scale.set(0.7,1.3,0.7); l.position.set((r()-0.5)*0.2,0.42+r()*0.15,(r()-0.5)*0.1); o.add(l); } o.position.set(x,0,Wl.z+0.3); o.userData.sway=0.4; }
      else if(kind==='bin'){ o=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.12,0.36,12),T(hsl(r(),0.3,0.5).getStyle())); o.position.set(x,0.18,Wl.z+0.3); }
      if(o) put(o); } }
  else if(!ctx.indoor&&!['river','station'].includes(ctx.setting)){ for(let i=0;i<N*3&&out.added<N;i++){ const kind=['sign','bin','pebbles','tufts','bollard','crate','pole'][Math.floor(r()*7)]; const x=-4.5+r()*9, z=-2.2-r()*3.5; let o=null;
      if(kind==='sign'){ o=new THREE.Group(); const p=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1.4,8),T('#5a5a5a')); p.position.y=0.7; o.add(p); const t=canvasTex(128,96,(q,w,h)=>{ q.fillStyle=hsl(r(),0.5,0.5).getStyle(); q.fillRect(0,0,w,h); q.fillStyle='#fff'; q.beginPath(); q.arc(w/2,h/2,26,0,7); q.fill(); q.fillStyle='#2a1d1a'; q.fillRect(w/2-14,h/2-4,28,8); q.strokeStyle='#2a1d1a'; q.lineWidth=6; q.strokeRect(3,3,w-6,h-6); });
        const b=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.38,0.03),[T('#444'),T('#444'),T('#444'),T('#444'),new THREE.MeshToonMaterial({map:t}),T('#444')]); b.position.y=1.45; o.add(b); o.position.set(x,0,z); o.rotation.y=(r()-0.5)*0.6; }
      else if(kind==='bin'){ o=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.19,0.62,12),T(hsl(0.3+r()*0.3,0.35,0.4).getStyle())); o.position.set(x,0.31,z); }
      else if(kind==='pebbles'){ o=new THREE.Group(); for(let k=0;k<6;k++){ const pb=new THREE.Mesh(new THREE.IcosahedronGeometry(0.04+r()*0.05,0),T('#a49a8c')); pb.scale.y=0.5; pb.position.set((r()-0.5)*0.6,0.02,(r()-0.5)*0.4); o.add(pb); } o.position.set(x,0,z); }
      else if(kind==='tufts'&&S.tuft){ for(let k=0;k<5;k++) S.tuft(x+(r()-0.5)*0.7,z+(r()-0.5)*0.5,0.9+r()*0.5); out.added++; continue; }
      else if(kind==='bollard'){ o=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.08,0.75,10),T('#5d6470')); o.position.set(x,0.37,z); }
      else if(kind==='crate'){ o=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.3,0.32),new THREE.MeshToonMaterial({map:makeTexture(THREE,'wood_planks',{seed:ctx.seed+i,size:128,grime:0.3})})); o.position.set(x,0.15,z); o.rotation.y=r(); }
      else if(kind==='pole'){ o=new THREE.Group(); const p=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.08,5.5,8),T('#6e5a46')); p.position.y=2.75; o.add(p); const cb=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.06,0.06),T('#6e5a46')); cb.position.y=5.1; o.add(cb); o.position.set(x,0,z-3); }
      if(o) put(o); } }
  S.add(g); return out; }
// ---------------------------------------------------------------- BACKGROUND: HORIZON ----------------------------------------------------------------
// 3+ depth bands beyond the set: MID (trees, fences, poles + wires, z −13…−20) → DISTANT (roofs/buildings, z −32…−55) → FAR (hills/mountains,
// z −90…−150) + layered clouds. Distant/far bands are unfogged and hazed by hand (colour → haze, less saturation), so depth reads at once.
export function horizonLayer(S,ctx,kind){ if(ctx.indoor) return null; kind=kind==='auto'||!kind?(HZ_AUTO[ctx.setting]||'hills'):kind; if(kind==='none') return null; const r=ctx.rng, P=ctx.P;
  const haze=new THREE.Color(...P.sky[0]).lerp(new THREE.Color(...P.sky[1]),0.35); const night=ctx.time==='night'||ctx.time==='evening';
  const hz=(c,k)=>{ const col=new THREE.Color(c); const hsl0={}; col.getHSL(hsl0); col.setHSL(hsl0.h,hsl0.s*(1-k*0.7),hsl0.l); return col.lerp(haze,k); };
  const mat=(c,k)=>new THREE.MeshToonMaterial({color:hz(c,k),fog:false}); const g=new THREE.Group(); const sway=[];
  // FAR: hills / mountains
  const farN=kind==='city'?5:8; for(let i=0;i<farN;i++){ const mnt=kind==='hills'||kind==='coast'||(kind==='village'&&i%3===0);
    const m=new THREE.Mesh(mnt?new THREE.ConeGeometry(1,1,7):new THREE.SphereGeometry(1,20,10),mat(['#7d9a62','#8aa36e','#6f8c5c'][i%3],0.72)); const w=18+r()*22, h=mnt?10+r()*12:5+r()*6;
    m.scale.set(w,h,w*0.5); m.position.set(-90+i*(180/farN)+r()*10,mnt?h*0.5-1:-h*0.25,-110-r()*40); g.add(m); }
  // DISTANT: roofs / skyline / farmsteads
  const D=kind==='city'?14:kind==='coast'?5:kind==='field'?4:9;
  for(let i=0;i<D;i++){ const x=-60+i*(120/D)+r()*5, z=-36-r()*18;
    if(kind==='city'){ const w=3+r()*4, h=5+r()*14; const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),mat(['#cdbfae','#bba894','#d8c9b4','#a9a6b4'][i%4],0.5)); b.position.set(x,h/2,z); g.add(b);
      if(night){ for(let k=0;k<6;k++){ const wl=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.6),new THREE.MeshBasicMaterial({color:'#ffd27a',fog:false})); wl.position.set(x+(r()-0.5)*w*0.8,1+r()*(h-2),z+w/2+0.02); g.add(wl); } } }
    else { const hs=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(2.2,1.6,1.8),mat(['#f1e6cf','#e8d8bd','#efe0c8'][i%3],0.45)); b.position.y=0.8; hs.add(b);
      const roof=new THREE.Mesh(new THREE.ConeGeometry(1.75,1.2,4),mat(['#b5563a','#8d4b3a','#6d6258'][i%3],0.45)); roof.position.y=2.2; roof.rotation.y=Math.PI/4; roof.scale.set(1,1,0.8); hs.add(roof);
      if(night&&r()<0.7){ const wl=new THREE.Mesh(new THREE.PlaneGeometry(0.45,0.45),new THREE.MeshBasicMaterial({color:'#ffd27a',fog:false})); wl.position.set(0.4,0.9,0.92); hs.add(wl); }
      hs.position.set(x,0,z); hs.rotation.y=(r()-0.5)*0.6; g.add(hs);
      if(kind==='village'&&i===Math.floor(D/2)){ const ch=new THREE.Group(); const t=new THREE.Mesh(new THREE.BoxGeometry(2,4.5,2),mat('#f4efe4',0.45)); t.position.y=2.25; ch.add(t); const dome=new THREE.Mesh(new THREE.SphereGeometry(1.1,14,10),mat('#4f8a6a',0.45)); dome.scale.y=1.3; dome.position.y=5.2; ch.add(dome); ch.position.set(x+4,0,z-4); g.add(ch); } }
    for(let k=0;k<2;k++){ const t=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),mat(['#5f9a3e','#4f8a35'][k],0.5)); const s=1.2+r(); t.scale.set(s,s*(kind==='village'?1.8:1.1),s); t.position.set(x+(r()-0.5)*6,s*1.2,z+(r()-0.5)*4); g.add(t); } }
  if(kind==='coast'){ const sea=new THREE.Mesh(new THREE.PlaneGeometry(400,180),new THREE.MeshToonMaterial({color:hz(night?'#2e4a6e':'#4f8fc0',0.3),fog:false})); sea.rotation.x=-Math.PI/2; sea.position.set(0,0.02,-110); g.add(sea);
    for(let i=0;i<30;i++){ const l=new THREE.Mesh(new THREE.PlaneGeometry(1.5+r()*3,0.05),new THREE.MeshBasicMaterial({color:'#e8f2fa',fog:false,transparent:true,opacity:0.7})); l.rotation.x=-Math.PI/2; l.position.set(-40+r()*80,0.03,-25-r()*60); g.add(l); } }
  if(kind==='field'){ for(let i=0;i<3;i++){ const f=new THREE.Mesh(new THREE.PlaneGeometry(300,20),new THREE.MeshToonMaterial({color:hz(['#d9b860','#c9a84e','#9cb86a'][i],0.2+i*0.15),fog:false})); f.rotation.x=-Math.PI/2; f.position.set(0,0.015+i*0.002,-22-i*20); g.add(f); } }
  // MID: poles + wires, trees, fence lines (fogged; they sway)
  const poleM=S.toon('#6e5a46'); const poles=[]; for(let i=0;i<7;i++){ const x=-30+i*10+r()*2, z=-15-r()*2; const p=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.11,6,8),poleM); p.position.set(x,3,z); g.add(p);
    const cb=new THREE.Mesh(new THREE.BoxGeometry(1.2,0.08,0.08),poleM); cb.position.set(x,5.6,z); g.add(cb); poles.push([x,5.6,z]); }
  const wires=new THREE.Group(); for(let i=0;i<poles.length-1;i++) for(const dx of [-0.5,0.5]){ const a=poles[i], b=poles[i+1]; const pts=[]; for(let k=0;k<=12;k++){ const t=k/12; pts.push(new THREE.Vector3(a[0]+dx+(b[0]-a[0])*t,a[1]-Math.sin(Math.PI*t)*0.6,a[2]+(b[2]-a[2])*t)); }
    wires.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:'#3a302a'}))); } g.add(layer1(wires));
  for(let i=0;i<10;i++){ const x=-28+i*6+r()*3, z=-17-r()*4; if(S.lollipop){ const t=S.lollipop(x,z,1.1+r()*0.9,['#5f9a3e','#4f8a35','#6fa246'][i%3]); if(t) sway.push(t); } }
  // CLOUDS: layered billboards that drift
  const ctex=document.createElement('canvas'); ctex.width=256; ctex.height=128; const q=ctex.getContext('2d'); const cc=P.clouds.map(v=>Math.round(v*255));
  for(let k=0;k<7;k++){ const x=40+k*28+(r()-0.5)*20, y=70+(r()-0.5)*18, rr=24+r()*22; q.fillStyle='rgb('+cc+')'; q.beginPath(); q.arc(x,y,rr,0,7); q.fill(); }
  q.globalCompositeOperation='source-atop'; const G=q.createLinearGradient(0,40,0,120); G.addColorStop(0,'rgba(255,255,255,0)'); G.addColorStop(1,'rgba(60,60,90,0.25)'); q.fillStyle=G; q.fillRect(0,0,256,128);
  const cT=new THREE.CanvasTexture(ctex); const clouds=[];
  for(let i=0;i<9;i++){ const d=i%3; const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:cT,transparent:true,opacity:night?0.5:0.92,depthWrite:false,fog:false})); const s=[22,38,60][d]*(0.7+r()*0.6); sp.scale.set(s,s*0.45,1);
    sp.position.set(-120+r()*240,[18,30,48][d]+r()*8,[-80,-150,-240][d]); g.add(sp); clouds.push({sp,x0:sp.position.x,v:[0.5,0.3,0.15][d]}); }
  clouds.forEach(c=>layer1(c.sp));
  g.traverse(m=>{ m.userData.noSolid=true; if(m.isMesh) m.castShadow=false; }); S.add(g,{cast:false,recv:false});
  return { kind, update(f,fps){ const t=f/fps; for(const c of clouds){ c.sp.position.x=((c.x0+t*c.v+120)%240+240)%240-120; } } }; }
// ---------------------------------------------------------------- BACKGROUND: WINDOW VIEWS ----------------------------------------------------------------
// Each tagged window glass (mesh.userData.window={w,h,scroll?}) becomes a parallax view: sky (by direction) + far / mid / near layers at
// virtual depths 40 / 12 / 4 m behind the glass, ray-traced from the real camera — so the outside moves correctly with the camera.
// Bus windows scroll (near layers faster). Weather and time of day are painted in.
export function windowViews(S,ctx){ const wins=ctx.windows; if(!wins.length) return null; const r=ctx.rng, P=ctx.P, night=ctx.time==='night'||ctx.time==='evening';
  const lay=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.RepeatWrapping; return t; };
  const haze=new THREE.Color(...P.sky[0]); const hz=(c,k)=>'#'+new THREE.Color(c).lerp(haze,k).getHexString();
  const far=lay(1024,256,(g,w,h)=>{ for(let i=0;i<9;i++){ g.fillStyle=hz(['#7d9a62','#6f8c5c'][i%2],0.55); g.beginPath(); const x=i*w/8+r()*40, rr=90+r()*80; g.ellipse(x,h,rr,70+r()*60,0,0,7); g.fill(); } });
  const mid=lay(1024,256,(g,w,h)=>{ for(let i=0;i<8;i++){ const x=i*w/8+r()*40, bw=70+r()*40, bh=50+r()*40, y=h-bh; g.fillStyle=hz(['#f1e6cf','#e3d7bd','#d9c3a6'][i%3],0.3); g.fillRect(x,y,bw,bh);
      g.fillStyle=hz(['#b5563a','#8d4b3a','#6d6258'][i%3],0.3); g.beginPath(); g.moveTo(x-8,y); g.lineTo(x+bw/2,y-35); g.lineTo(x+bw+8,y); g.fill(); g.fillStyle=night?'#ffd27a':hz('#86a9d6',0.2); g.fillRect(x+bw*0.2,y+bh*0.3,bw*0.22,bh*0.3); g.fillRect(x+bw*0.6,y+bh*0.3,bw*0.22,bh*0.3);
      g.strokeStyle='rgba(42,29,26,0.5)'; g.lineWidth=2; g.strokeRect(x,y,bw,bh);
      g.fillStyle=hz(['#5f9a3e','#4f8a35'][i%2],0.25); g.beginPath(); g.arc(x+bw+30,h-60,30+r()*14,0,7); g.fill(); g.fillStyle='#6e4e34'; g.fillRect(x+bw+27,h-40,6,40); }
    for(let i=0;i<3;i++){ const x=r()*w; g.fillStyle='#4a4f55'; g.fillRect(x,h-150,5,150); g.fillStyle=night?'#ffe7a8':'#d8d2c0'; g.beginPath(); g.arc(x+2,h-152,9,0,7); g.fill();
      if(night){ const G=g.createRadialGradient(x+2,h-152,0,x+2,h-152,50); G.addColorStop(0,'rgba(255,220,140,0.6)'); G.addColorStop(1,'rgba(255,220,140,0)'); g.fillStyle=G; g.fillRect(x-50,h-200,104,100); } } });
  const crowdN=ctx.crowd|0;
  const near=lay(1024,256,(g,w,h)=>{ for(let i=0;i<7;i++){ g.fillStyle=hz(['#4f8a35','#3f7a2e'][i%2],0.1); g.beginPath(); const x=r()*w; g.ellipse(x,h-10,50+r()*50,40+r()*20,0,0,7); g.fill(); }
    g.fillStyle=hz('#c9b08a',0.1); for(let x=0;x<w;x+=34){ g.fillRect(x,h-70,10,70); } g.fillRect(0,h-52,w,7); g.fillRect(0,h-26,w,7);
    for(let i=0;i<crowdN;i++){ const x=((i+0.5)/Math.max(1,crowdN))*w+(r()-0.5)*60, s=0.8+r()*0.3, c=hz(['#5a6a8a','#8a5a5a','#5a7a5a','#7a6a50'][i%4],0.35); g.fillStyle=c; g.strokeStyle='rgba(42,29,26,0.6)'; g.lineWidth=2;
      g.beginPath(); g.arc(x,h-118*s,11*s,0,7); g.fill(); g.stroke(); g.fillRect(x-10*s,h-104*s,20*s,40*s); g.fillRect(x-9*s,h-64*s,7*s,40*s); g.fillRect(x+2*s,h-64*s,7*s,40*s); } });
  const W=ctx.weather; const wcode={clear:0,rain:1,snow:2,fog:3,leaves:4}[W]||0;
  const ovW=wcode===1?[0.52,0.55,0.60]:wcode===2?[0.74,0.77,0.82]:wcode===3?[0.80,0.81,0.79]:null;
  const skyW=a=>ovW?a.map((v,i)=>v*(night?0.55:0.08)+ovW[i]*(night?0.45:0.92)):a;
  const mats=[];
  for(const glass of wins){ const info=glass.userData.window||{}; glass.updateMatrixWorld(true); const c=new THREE.Vector3(); glass.getWorldPosition(c);
    const nrm=new THREE.Vector3(0,0,1).transformDirection(glass.matrixWorld).normalize(), tx=new THREE.Vector3(1,0,0).transformDirection(glass.matrixWorld).normalize();
    const m=new THREE.ShaderMaterial({ uniforms:{ctr:{value:c},nrm:{value:nrm},tx:{value:tx},far:{value:far},mid:{value:mid},near:{value:near},s0:{value:new THREE.Vector3(...skyW(P.sky[0]))},s1:{value:new THREE.Vector3(...skyW(P.sky[1]))},s2:{value:new THREE.Vector3(...skyW(P.sky[2]))},
        cl:{value:new THREE.Vector3(...skyW(P.clouds))},t:{value:0},scroll:{value:info.scroll?1:0},wx:{value:wcode},stars:{value:P.stars},dim:{value:night?0.75:1.0}},
      vertexShader:'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader:['uniform vec3 ctr,nrm,tx,s0,s1,s2,cl; uniform sampler2D far,mid,near; uniform float t,scroll,wx,stars,dim; varying vec3 vW;',
       'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),u.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x),u.y);}',
       'vec4 L(sampler2D s,vec3 rd,float D,float span,float base,float hgt,float spd){ float k=D/max(dot(rd,-nrm),0.05); vec3 p=vW+rd*k-ctr; float u=dot(p,tx)/span+0.5+t*spd*scroll; float v=(p.y-base)/hgt; if(v<0.||v>1.) return vec4(0.); return texture2D(s,vec2(u,v)); }',
       'void main(){ vec3 rd=normalize(vW-cameraPosition); float h=clamp(rd.y*1.6+0.25,0.,1.); vec3 S0=pow(s0,vec3(2.2)),S1=pow(s1,vec3(2.2)),S2=pow(s2,vec3(2.2)),CL=pow(cl,vec3(2.2)); vec3 c=mix(S0,S1,smoothstep(0.,0.5,h)); c=mix(c,S2,smoothstep(0.5,1.,h));',
       ' float az=atan(rd.x,-rd.z); float cn=vn(vec2(az*5.+t*0.01,h*6.))*0.6+vn(vec2(az*13.,h*15.))*0.4; c=mix(c,CL,smoothstep(0.58,0.66,cn)*smoothstep(0.25,0.6,h)*0.85);',
       ' if(stars>0.){ c+=vec3(0.9)*step(0.992,hs(floor(vec2(az*90.,h*90.))))*stars*smoothstep(0.4,0.8,h); }',
       ' vec4 a=L(far,rd,40.,90.,-6.,16.,0.004); c=mix(c,a.rgb,a.a); vec4 b=L(mid,rd,12.,30.,-3.,7.5,0.02); c=mix(c,b.rgb,b.a); vec4 n=L(near,rd,4.,10.,-2.4,2.6,0.08); c=mix(c,n.rgb,n.a);',
       ' if(wx==1.){ float st=step(0.93,hs(vec2(floor((vW.x+vW.y*0.25)*60.),floor(vW.y*3.+t*0.9*10.)))); c=mix(c,vec3(0.75,0.8,0.9),st*0.5); c*=0.88; }',
       ' if(wx==2.){ float sn=step(0.965,hs(floor(vec2(vW.x*40.+sin(t*0.5+vW.y*3.),vW.y*40.+t*12.)))); c=mix(c,vec3(1.),sn); c=mix(c,vec3(0.92),0.12); }',
       ' if(wx==3.){ c=mix(c,vec3(0.88,0.88,0.86)*dim,0.55); }',
       ' if(wx==4.){ float lf=step(0.985,hs(floor(vec2(vW.x*25.+t*2.,vW.y*25.+t*5.)))); c=mix(c,vec3(0.85,0.45,0.15),lf); }',
       ' gl_FragColor=vec4(c*dim,1.); }'].join('\n') });
    glass.material=m; mats.push(m); }
  return { update(f,fps){ for(const m of mats) m.uniforms.t.value=f/fps; } }; }
// ---------------------------------------------------------------- AMBIENT LIFE ----------------------------------------------------------------
// wind sway (objects tagged userData.sway / swayPend), distant birds (exterior), background crowd silhouettes (0..N, far midground).
export function ambientLife(S,ctx,o={}){ const r=ctx.rng, wind=ctx.weather==='rain'||ctx.weather==='leaves'?1.8:ctx.weather==='snow'?1.2:1; const sw=[]; S.scene.traverse(m=>{ if(m.userData&&(m.userData.sway||m.userData.swayPend)) sw.push({m,rz:m.rotation.z,rx:m.rotation.x,ph:r()*6.28,amp:(m.userData.sway||0.6)}); });
  const g=new THREE.Group(); S.scene.add(g); const birds=[], crowd=[];
  if(!ctx.indoor&&o.birds!==false&&ctx.time!=='night'){ for(let i=0;i<5;i++){ const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)); const l=new THREE.Line(geo,new THREE.LineBasicMaterial({color:'#2a1d1a',fog:false})); l.frustumCulled=false; g.add(l);
      birds.push({l,geo,ph:r(),per:7+r()*6,y:14+r()*9,z:-45-r()*25,s:0.6+r()*0.5,dir:r()<0.5?1:-1}); } }
  const crowdN=ctx.indoor?0:(ctx.crowd|0);
  if(crowdN>0){ const mkTex=(col,step)=>{ const c=document.createElement('canvas'); c.width=64; c.height=160; const q=c.getContext('2d'); q.strokeStyle='rgba(42,29,26,0.55)'; q.fillStyle=col; q.lineWidth=3; q.lineCap='round';
      q.beginPath(); q.arc(32,22,14,0,7); q.fill(); q.stroke(); q.beginPath(); q.moveTo(20,44); q.lineTo(44,44); q.lineTo(42,96); q.lineTo(22,96); q.closePath(); q.fill(); q.stroke();
      q.lineWidth=7; q.strokeStyle=col; q.beginPath(); q.moveTo(27,96); q.lineTo(27-step*9,150); q.moveTo(37,96); q.lineTo(37+step*9,150); q.stroke(); q.lineWidth=6; q.beginPath(); q.moveTo(22,50); q.lineTo(18+step*6,90); q.moveTo(42,50); q.lineTo(46-step*6,90); q.stroke();
      const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; };
    const haze=new THREE.Color(...ctx.P.sky[0]); const zc=o.crowdZ??ctx.crowdZ??-8.5;
    for(let i=0;i<crowdN;i++){ const col='#'+new THREE.Color(['#3e4a66','#6a3e3e','#3e5a3e','#5a4a36','#4a3e5a'][i%5]).lerp(haze,0.18).getHexString(); const texA=mkTex(col,1), texB=mkTex(col,-1);
      const m=new THREE.Mesh(new THREE.PlaneGeometry(0.62,1.55),new THREE.MeshBasicMaterial({map:texA,transparent:true,alphaTest:0.4,fog:true,side:THREE.DoubleSide})); g.add(m);
      crowd.push({m,texA,texB,x0:-9+r()*18,z:zc-r()*0.8,v:(0.5+r()*0.6)*(r()<0.5?1:-1),s:0.85+r()*0.25,ph:r()*10}); } }
  layer1(g);
  return { update(f,fps){ const t=f/fps;
    for(const q of sw){ const a=0.012*wind*q.amp; if(q.m.userData.swayPend){ q.m.rotation.z=q.rz+a*1.4*Math.sin(t*1.1+q.ph); q.m.rotation.x=q.rx+a*0.8*Math.sin(t*0.8+q.ph*2); } else q.m.rotation.z=q.rz+a*Math.sin(t*0.9+q.ph)+a*0.4*Math.sin(t*2.3+q.ph); }
    for(const b of birds){ const k=((t/b.per+b.ph)%1); const x=b.dir*(-70+140*k), y=b.y+Math.sin(k*9)*0.8, w=1.0*b.s, fl=Math.sin(t*9+b.ph*20)*0.35*b.s; const p=b.geo.attributes.position.array;
      p.set([x-w,y+fl,b.z, x,y,b.z, x+w,y+fl,b.z]); b.geo.attributes.position.needsUpdate=true; b.l.visible=k>0.05&&k<0.95; }
    if(crowd.length){ const cy=Math.atan2(S.camera.position.x,S.camera.position.z); for(const c of crowd){ const x=((c.x0+c.v*t+12)%24+24)%24-12; c.m.position.set(x,0.775*c.s+Math.abs(Math.sin((t+c.ph)*4))*0.02,c.z); c.m.scale.set(c.s*(c.v<0?-1:1),c.s,1); c.m.rotation.y=cy*0.6;
        c.m.material.map=(Math.floor((t+c.ph)*4)%2)?c.texA:c.texB; } } } }; }

// ---------- INTERACTIVE DECOR (Part E): Animated Door & Passing Car (deterministic from frame f) ----------
function easeIO01(t){ t=Math.max(0,Math.min(1,t)); return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }

// createDoor(S, opts) -> { group, openAt(f0,f1), closeAt(f0,f1), setOpen(t), update(f) }
//   kind: 'hinged' (default) | 'elevator' (sliding double doors)
export function createDoor(S, o = {}) {
  const { toon, add, ctex } = S;
  const kind = o.kind || 'hinged';
  const x = o.x ?? 0, y = o.y ?? 0, z = o.z ?? -3.45, ry = o.ry ?? 0;
  const w = o.w ?? (kind === 'elevator' ? 1.18 : 0.96), h = o.h ?? 2.15;
  const col = o.color || (kind === 'elevator' ? '#95a1ab' : '#8a5a34');
  const frameCol = o.frameColor || (kind === 'elevator' ? '#58626b' : '#52341e');
  const g = new THREE.Group(); g.userData.noCollide = true;   // doors open/close: actors walk through the doorway
  g.position.set(x, y, z); g.rotation.y = ry;

  const ft = 0.09, fd = 0.16;
  const mkB = (bw, bh, bd, mat, px, py, pz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), typeof mat === 'string' ? toon(mat) : mat);
    m.position.set(px, py, pz); return m;
  };
  g.add(mkB(ft, h + ft, fd, frameCol, -w / 2 - ft / 2, (h + ft) / 2, 0));
  g.add(mkB(ft, h + ft, fd, frameCol, w / 2 + ft / 2, (h + ft) / 2, 0));
  g.add(mkB(w + ft * 2, ft, fd, frameCol, 0, h + ft / 2, 0));

  // Depth alcove behind the door so opening reveals real 3D interior depth
  const alcoveD = o.depth ?? 0.9;
  const innerCol = o.innerColor || (kind === 'elevator' ? '#d8ceb8' : '#2a2220');
  const alcove = new THREE.Group();
  alcove.add(mkB(w, h, 0.06, innerCol, 0, h / 2, -alcoveD));
  alcove.add(mkB(0.06, h, alcoveD, innerCol, -w / 2, h / 2, -alcoveD / 2));
  alcove.add(mkB(0.06, h, alcoveD, innerCol, w / 2, h / 2, -alcoveD / 2));
  alcove.add(mkB(w, 0.06, alcoveD, innerCol, 0, h, -alcoveD / 2));
  if (kind === 'elevator') {
    const cabLight = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.04, 0.25), new THREE.MeshBasicMaterial({ color: '#fff2cc' }));
    cabLight.position.set(0, h - 0.05, -alcoveD * 0.5); alcove.add(cabLight);
    const rail = mkB(w * 0.85, 0.04, 0.04, '#b8a06a', 0, 0.95, -alcoveD + 0.06); alcove.add(rail);
  }
  g.add(alcove);

  let leafL = null, leafR = null, pivot = null;
  if (kind === 'elevator') {
    const hw = w * 0.5;
    leafL = new THREE.Group(); leafL.position.set(-hw / 2, 0, 0.02);
    leafL.add(mkB(hw - 0.015, h, 0.05, col, 0, h / 2, 0));
    leafL.add(mkB(0.02, h - 0.1, 0.06, '#4c565e', hw / 2 - 0.02, h / 2, 0));
    leafR = new THREE.Group(); leafR.position.set(hw / 2, 0, 0.02);
    leafR.add(mkB(hw - 0.015, h, 0.05, col, 0, h / 2, 0));
    leafR.add(mkB(0.02, h - 0.1, 0.06, '#4c565e', -hw / 2 + 0.02, h / 2, 0));
    g.add(leafL, leafR);
    const floorNum = String(o.floor ?? 5);
    const indTex = ctex(128, 64, (c, cw, ch) => {
      c.fillStyle = '#221c1a'; c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#6c767e'; c.lineWidth = 6; c.strokeRect(4, 4, cw - 8, ch - 8);
      c.fillStyle = '#ff6a3a'; c.font = 'bold 42px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(floorNum, cw / 2, ch / 2 + 2);
    }, [1, 1]);
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), [toon('#333'), toon('#333'), toon('#333'), toon('#333'), new THREE.MeshBasicMaterial({ map: indTex }), toon('#333')]);
    ind.position.set(0, h + 0.24, 0.04); g.add(ind);
  } else {
    const hingeSide = o.hinge === 'right' ? 1 : -1;
    pivot = new THREE.Group();
    pivot.position.set(hingeSide * (w / 2), 0, 0.02);
    const leaf = mkB(w, h, 0.06, col, -hingeSide * (w / 2), h / 2, 0);
    pivot.add(leaf);
    pivot.add(mkB(w * 0.72, h * 0.34, 0.075, frameCol, -hingeSide * (w / 2), h * 0.72, 0));
    pivot.add(mkB(w * 0.72, h * 0.30, 0.075, frameCol, -hingeSide * (w / 2), h * 0.26, 0));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), toon('#e2b84a'));
    knob.position.set(-hingeSide * (w - 0.13), 1.0, 0.06); pivot.add(knob);
    if (o.number != null) {
      const nt = ctex(128, 80, (c, cw, ch) => {
        c.fillStyle = '#f3e7ce'; c.fillRect(0, 0, cw, ch); c.strokeStyle = '#241a18'; c.lineWidth = 6; c.strokeRect(4, 4, cw - 8, ch - 8);
        c.fillStyle = '#241a18'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(o.number), cw / 2, ch / 2 + 2);
      }, [1, 1]);
      const np = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.02), [toon('#555'), toon('#555'), toon('#555'), toon('#555'), new THREE.MeshBasicMaterial({ map: nt }), toon('#555')]);
      np.position.set(-hingeSide * (w / 2), 1.58, 0.045); pivot.add(np);
    }
    g.add(pivot);
  }

  add(g, { cast: false });
  const events = [];
  let baseOpen = o.open ?? 0;

  function setOpen(amt) {
    const t = Math.max(0, Math.min(1, amt));
    if (kind === 'elevator') {
      const hw = w * 0.5;
      leafL.position.x = -hw / 2 - hw * 0.88 * t;
      leafR.position.x = hw / 2 + hw * 0.88 * t;
    } else {
      const dir = (o.hinge === 'right' ? -1 : 1) * (o.swing === 'in' ? 1 : -1);
      pivot.rotation.y = dir * (o.maxAngle ?? 1.45) * t;
    }
  }
  function update(f) {
    let val = baseOpen;
    const sorted = events.slice().sort((a, b) => a.f0 - b.f0);
    for (const ev of sorted) {
      if (f < ev.f0) break;
      if (f >= ev.f1) val = ev.to;
      else val = val + (ev.to - val) * easeIO01((f - ev.f0) / Math.max(1, ev.f1 - ev.f0));
    }
    setOpen(val);
    return val;
  }
  setOpen(baseOpen);
  const handle = {
    group: g, kind,
    openAt(f0, f1 = f0 + 18) { events.push({ f0, f1, to: 1 }); return handle; },
    closeAt(f0, f1 = f0 + 18) { events.push({ f0, f1, to: 0 }); return handle; },
    setOpen(t) { baseOpen = t; setOpen(t); return handle; },
    update
  };
  if (S.animDecor) S.animDecor.push(handle);
  return handle;
}

// createPassingCar(S, { f0, f1, dir=1, z=-4.8, x0, x1, color, headlights='auto', scale=1 })
export function createPassingCar(S, o = {}) {
  const { toon, add } = S;
  const dir = o.dir === -1 ? -1 : 1;
  const f0 = o.f0 ?? 0, f1 = o.f1 ?? 120;
  const z = o.z ?? -4.6, y = o.y ?? 0;
  const x0 = o.x0 ?? (dir > 0 ? -11 : 11), x1 = o.x1 ?? (dir > 0 ? 11 : -11);
  const col = o.color || '#d23a2e';
  const sc = o.scale ?? 1;

  const g = new THREE.Group(); g.userData.noCollide = true;   // moving: not part of the static obstacle map
  const mkB = (bw, bh, bd, mat, px, py, pz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), typeof mat === 'string' ? toon(mat) : mat);
    m.position.set(px, py, pz); return m;
  };
  g.add(mkB(2.9, 0.56, 1.35, col, 0, 0.54, 0));
  g.add(mkB(1.55, 0.52, 1.22, col, -0.1, 1.04, 0));
  g.add(mkB(1.32, 0.36, 1.25, '#8cb8d6', -0.1, 1.05, 0));
  g.add(mkB(1.60, 0.34, 1.04, '#8cb8d6', -0.1, 1.05, 0));
  g.add(mkB(0.14, 0.16, 1.40, '#3e444a', 1.46, 0.36, 0));
  g.add(mkB(0.14, 0.16, 1.40, '#3e444a', -1.46, 0.36, 0));

  const wheels = [];
  const wheelR = 0.28;
  for (const [wx, wz] of [[-0.88, 0.66], [0.88, 0.66], [-0.88, -0.66], [0.88, -0.66]]) {
    const wg = new THREE.Group(); wg.position.set(wx, wheelR, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.18, 16), toon('#262220'));
    tire.rotation.x = Math.PI / 2; wg.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.52, wheelR * 0.52, 0.20, 12), toon('#d8d2c4'));
    hub.rotation.x = Math.PI / 2; wg.add(hub);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(wheelR * 0.85, 0.045, 0.22), toon('#444'));
    wg.add(spoke);
    g.add(wg); wheels.push(wg);
  }

  const beamMeshes = [];
  for (const sz of [-0.42, 0.42]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.24), new THREE.MeshBasicMaterial({ color: '#fff3c4' }));
    hl.position.set(1.45, 0.58, sz); g.add(hl);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe8a0', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.z = Math.PI / 2; beam.position.set(2.75, 0.48, sz); beam.userData.noSolid = true;
    g.add(beam); beamMeshes.push(beam);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.22), new THREE.MeshBasicMaterial({ color: '#e83a2e' }));
    tl.position.set(-1.45, 0.58, sz); g.add(tl);
  }

  g.scale.set(sc * dir, sc, sc);
  g.position.set(x0, y, z);
  g.userData.noSolid = true;
  add(g);

  function update(f) {
    const active = f >= f0 && f <= f1;
    g.visible = active || !!o.stay;
    if (!g.visible) return;
    const u = Math.max(0, Math.min(1, (f - f0) / Math.max(1, f1 - f0)));
    const x = x0 + (x1 - x0) * u;
    const bob = active ? Math.sin(f * 0.9) * 0.012 : 0;
    g.position.set(x, y + bob, z);
    const dist = Math.abs(x - x0);
    const rot = -dist / (wheelR * sc);
    for (const w of wheels) w.rotation.z = rot;
    const tod = S.world && S.world.info ? S.world.info.time : 'day';
    const hlOn = o.headlights === true || (o.headlights !== false && (tod === 'evening' || tod === 'night' || tod === 'sunset'));
    for (const b of beamMeshes) b.visible = hlOn;
  }
  update(f0);
  const handle = { group: g, update };
  if (S.animDecor) S.animDecor.push(handle);
  return handle;
}
