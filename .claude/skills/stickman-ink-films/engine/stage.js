// engine/stage.js — reusable VOLUMETRIC 3D ink/paper world for hybrid films (flat ink character cards inside a 3D world).
// Generalised from scene/orchard/main.js v2. Gives a scene:
//   renderer + scene + perspective camera, sun with cast shadows, hemisphere fill, sky/haze fog
//   camera tracks [frame,[tx,ty,tz, azimuth°, elevation°, distance, fov]] (az>0 = camera on the right-front)
//   card billboarding: cards yaw 60% toward the camera (never edge-on) + the card transform helper for prop contacts
//   world builders: receding ground, paths, grass tufts, fences/rails/kerbs in depth, volumetric trees, houses with
//   side walls, buildings, benches, foreground framing clumps, hills/trees/village backgrounds with haze
//   contact-shadow decals, the ink/paper post-pass
//   setting presets: yard | street | room | rooftop | school | shop | hospital | field | kitchen | bus (engine/locations.js) | empty
//   o.autoHaze: thin the fog on wide shots (camera distance > 4 m) so far characters keep their contrast
//   camera FX hooks (engine/camera.js presets): S.addCameraFx(fn(f,c)->c) — handheld shake, punch-in, whip ...
//   ?draft=1 in the URL: smaller shadow maps (render.py --draft)
import * as THREE from 'three';
import { track, clamp, lerp } from '../rig/anim.js';
import { makePost, makeCard, mulberry } from './engine.js';
import { InkMan, CARD_W, CARD_H, Y0 } from '../rig/character.js';
import { cameraLife, cameraRoll, splineTrack, CAMERA_INTENSITY, CAM } from './camera.js';
const D2R=Math.PI/180;
import { buildLocation, LOCATION_NAMES, INDOOR } from './locations.js';
import { buildWorld as _buildWorld, worldOptsFromQuery } from './world.js';
import { createDoor, createPassingCar } from './world_layers.js';
import { createComic } from './comic.js';
import { patShoulder as _patShoulder, nudge as _nudge, highFive as _highFive } from './storykit.js';
export const SETTINGS=['yard','street','room','rooftop','empty',...LOCATION_NAMES];

export function createStage(o={}){
  const Q=new URLSearchParams(location.search);
  const W=+(Q.get('w')||o.w||1080), H=+(Q.get('h')||o.h||1920);
  const renderer=new THREE.WebGLRenderer({antialias:false, preserveDrawingBuffer:true});
  renderer.setPixelRatio(1); renderer.setSize(W,H); document.body.appendChild(renderer.domElement);
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(o.fov||42, W/H, 0.1, 400);
  const indoor=INDOOR.has(o.setting); const DRAFT=!!Q.get('draft');
  scene.fog=new THREE.Fog(new THREE.Color(o.fogColor||(indoor?'#e9dcc4':'#e6d9c2')), ...(o.fog||(indoor?[7,30]:[9,55])));
  const rnd=mulberry(o.seed||4242);
  function ctex(w,h,draw,rep=[1,1]){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep[0],rep[1]); t.anisotropy=8; return t; }
  const grad=new THREE.DataTexture(new Uint8Array([80,80,80,255,160,160,160,255,255,255,255,255]),3,1); grad.minFilter=grad.magFilter=THREE.NearestFilter; grad.needsUpdate=true;
  const toon=(color,oo={})=>new THREE.MeshToonMaterial({color,gradientMap:grad,...oo});
  const L0=[];
  function add(m,{cast=true,recv=true}={}){ m.traverse(x=>{ if(x.isMesh){ x.castShadow=cast; x.receiveShadow=recv; L0.push(x);} }); scene.add(m); return m; }
  // ---------- light ----------
  const sunDir=new THREE.Vector3(...(o.sunDir||(indoor?[-0.55,0.75,0.6]:[-0.62,0.52,0.58]))).normalize();
  const sun=new THREE.DirectionalLight(o.sunColor||'#ffd49a',o.sunI??3.3); scene.add(sun); scene.add(sun.target); sun.castShadow=true; sun.shadow.mapSize.set(DRAFT?1024:2048,DRAFT?1024:2048);
  const sc=sun.shadow.camera; const sr=o.shadowRadius||6; sc.left=-sr; sc.right=sr; sc.top=sr; sc.bottom=-sr; sc.near=1; sc.far=50; sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.025;
  const hemi=new THREE.HemisphereLight(o.skyLight||'#bcd7ff', o.groundLight||'#7d7048', o.hemiI??1.9); scene.add(hemi);
  // ---------- sky ----------
  const skyMat=new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false, uniforms:{},
    vertexShader:'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader:'varying vec3 vD; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),u.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x),u.y);}'+
     'void main(){ vec3 d=normalize(vD); float h=d.y; vec3 c=mix(vec3(0.98,0.87,0.70),vec3(0.58,0.77,0.95),smoothstep(0.0,0.3,h)); c=mix(c,vec3(0.34,0.56,0.88),smoothstep(0.3,0.85,h));'+
     'float az=atan(d.x,-d.z); float cl=vn(vec2(az*4.,h*12.))*0.6+vn(vec2(az*11.,h*36.))*0.4; float band=smoothstep(0.05,0.18,h)*(1.-smoothstep(0.5,0.7,h)); float m=smoothstep(0.56,0.64,cl)*band;'+
     'c=mix(c,vec3(1.0,0.97,0.9),m*0.9); float e=smoothstep(0.555,0.565,cl)-smoothstep(0.575,0.59,cl); c=mix(c,c*0.62,e*band*0.7); gl_FragColor=vec4(c,1.); }' });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(300,48,24),skyMat); sky.layers.set(1); sky.frustumCulled=false; if(!indoor) scene.add(sky);
  // ---------- textures ----------
  const tex={
    grass:ctex(1024,1024,(g,w,h)=>{ g.fillStyle='#90ad5a'; g.fillRect(0,0,w,h);
      for(let i=0;i<16000;i++){ const t=rnd(); g.strokeStyle='rgba('+(70+t*70|0)+','+(108+t*62|0)+','+(40+t*30|0)+',0.55)'; g.lineWidth=1.5+rnd()*1.5; const x=rnd()*w,y=rnd()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x+rnd()*4-2,y-5-rnd()*7); g.stroke(); }
      for(let i=0;i<40;i++){ g.fillStyle='rgba(60,80,30,0.16)'; g.beginPath(); g.ellipse(rnd()*w,rnd()*h,40+rnd()*90,20+rnd()*40,rnd()*3,0,7); g.fill(); }
      for(let i=0;i<120;i++){ g.fillStyle=['#f4f0e0','#f3c13a','#d8352a'][i%3]; g.beginPath(); g.arc(rnd()*w,rnd()*h,2.5,0,7); g.fill(); } },[14,14]),
    path:ctex(1024,256,(g,w,h)=>{ g.fillStyle='#c9a978'; g.fillRect(0,0,w,h); for(let i=0;i<3000;i++){ const v=150+rnd()*70; g.fillStyle='rgba('+v+','+(v*0.82|0)+','+(v*0.6|0)+',0.5)'; g.beginPath(); g.arc(rnd()*w,rnd()*h,1+rnd()*3,0,7); g.fill(); }
      g.strokeStyle='rgba(90,60,30,0.35)'; g.lineWidth=3; for(let i=0;i<6;i++){ g.beginPath(); const y=rnd()*h; g.moveTo(0,y); g.bezierCurveTo(w*0.3,y+20,w*0.6,y-20,w,y+rnd()*10); g.stroke(); } },[4,1]),
    cobble:ctex(512,512,(g,w,h)=>{ g.fillStyle='#8d857c'; g.fillRect(0,0,w,h); const s=64; for(let y=0;y<h/s+1;y++) for(let x=-1;x<w/s+1;x++){ const v=150+rnd()*40; g.fillStyle='rgb('+(v|0)+','+((v*0.95)|0)+','+((v*0.88)|0)+')';
        g.beginPath(); g.roundRect(x*s+(y%2)*s/2+4,y*s+4,s-8,s-8,12); g.fill(); } },[10,10]),
    pave:ctex(512,512,(g,w,h)=>{ g.fillStyle='#b9ad9c'; g.fillRect(0,0,w,h); g.strokeStyle='rgba(80,70,60,0.45)'; g.lineWidth=3; for(let i=0;i<=8;i++){ g.beginPath(); g.moveTo(i*64,0); g.lineTo(i*64,h); g.stroke(); g.beginPath(); g.moveTo(0,i*64); g.lineTo(w,i*64); g.stroke(); }
      for(let i=0;i<1500;i++){ g.fillStyle='rgba(90,80,70,'+rnd()*0.2+')'; g.fillRect(rnd()*w,rnd()*h,3,3); } },[8,8]),
    boards:ctex(1024,512,(g,w,h)=>{ const cols=['#b9824f','#c48d58','#ad784a','#bf8854']; for(let y=0;y<8;y++){ g.fillStyle=cols[y%4]; g.fillRect(0,y*64,w,64); g.fillStyle='rgba(60,35,20,0.55)'; g.fillRect(0,y*64,w,3);
        const j=((y*337)%900); g.fillRect(j,y*64,3,64); for(let i=0;i<40;i++){ g.strokeStyle='rgba(90,55,30,'+(0.15+rnd()*0.25)+')'; g.lineWidth=1+rnd(); g.beginPath(); const yy=y*64+rnd()*64; g.moveTo(0,yy); g.bezierCurveTo(w*0.3,yy+4,w*0.7,yy-4,w,yy); g.stroke(); } } },[6,6]),
    plank:ctex(256,512,(g,w,h)=>{ g.fillStyle='#b88a5a'; g.fillRect(0,0,w,h); for(let i=0;i<30;i++){ g.strokeStyle='rgba(80,50,25,'+(0.2+rnd()*0.3)+')'; g.lineWidth=1+rnd()*2; g.beginPath(); const x=rnd()*w; g.moveTo(x,0); g.bezierCurveTo(x+rnd()*12-6,h*0.3,x-rnd()*12+6,h*0.7,x,h); g.stroke(); }
      g.fillStyle='rgba(60,35,20,0.6)'; g.beginPath(); g.ellipse(w*0.4,h*0.6,8,14,0,0,7); g.fill(); }),
    wall:ctex(512,512,(g,w,h)=>{ g.fillStyle='#f3ead6'; g.fillRect(0,0,w,h); for(let i=0;i<800;i++){ g.fillStyle='rgba(200,180,150,'+rnd()*0.25+')'; g.fillRect(rnd()*w,rnd()*h,4+rnd()*20,2+rnd()*6); }
      g.fillStyle='#4a6fb3'; g.fillRect(0,h-46,w,46); g.fillStyle='#2b3c66'; g.fillRect(0,h-50,w,5); }),
    plaster:ctex(512,512,(g,w,h)=>{ g.fillStyle='#e8d6b8'; g.fillRect(0,0,w,h); for(let i=0;i<1200;i++){ g.fillStyle='rgba(170,140,100,'+rnd()*0.18+')'; g.fillRect(rnd()*w,rnd()*h,3+rnd()*12,3+rnd()*8); } }),
    brick:ctex(512,512,(g,w,h)=>{ g.fillStyle='#cfc3b5'; g.fillRect(0,0,w,h); const bw=64,bh=26; for(let y=0;y<h/bh;y++) for(let x=-1;x<w/bw+1;x++){ const v=rnd(); g.fillStyle='rgb('+(165+v*35|0)+','+(85+v*25|0)+','+(62+v*20|0)+')'; g.fillRect(x*bw+(y%2)*bw/2+3,y*bh+3,bw-6,bh-6); } },[2,2]),
    thatch:ctex(512,256,(g,w,h)=>{ g.fillStyle='#c59a52'; g.fillRect(0,0,w,h); for(let i=0;i<2500;i++){ const t=rnd(); g.strokeStyle='rgba('+(120+t*80|0)+','+(85+t*60|0)+','+(30+t*30|0)+',0.7)'; g.lineWidth=1+rnd()*2; const x=rnd()*w,y=rnd()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x+rnd()*6-3,y+18+rnd()*20); g.stroke(); } },[3,1]),
    tiles:ctex(512,512,(g,w,h)=>{ g.fillStyle='#8e4a3a'; g.fillRect(0,0,w,h); for(let y=0;y<h;y+=32) for(let x=0;x<w;x+=40){ g.fillStyle='rgba(60,25,20,0.5)'; g.fillRect(x,y+28,40,4); g.fillRect(x+((y/32)%2)*20,y,3,32); } },[3,2]),
    bark:ctex(256,512,(g,w,h)=>{ g.fillStyle='#7a5638'; g.fillRect(0,0,w,h); for(let i=0;i<60;i++){ g.strokeStyle='rgba(40,25,15,'+(0.3+rnd()*0.4)+')'; g.lineWidth=2+rnd()*3; g.beginPath(); const x=rnd()*w; g.moveTo(x,0); g.bezierCurveTo(x+rnd()*20-10,h*0.3,x+rnd()*20-10,h*0.6,x+rnd()*10-5,h); g.stroke(); } },[3,1]),
  };
  const tuftMat=[toon('#6f9d3f'),toon('#5b8a33'),toon('#7fae4a')];
  const leafCols=['#5f9a3e','#4f8a35','#77b04a','#3f7a2e','#6aa544'];

  // ---------- ground / paths ----------
  function ground(kind='grass',size=120){ const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),toon('#ffffff',{map:tex[kind]||kind})); m.rotation.x=-Math.PI/2; return add(m,{cast:false}); }
  function path(a,b,w=1.1,kind='path',y=0.003){ const L=Math.hypot(b[0]-a[0],b[1]-a[1]); const m=new THREE.Mesh(new THREE.PlaneGeometry(L,w),toon('#ffffff',{map:tex[kind]}));
    m.rotation.x=-Math.PI/2; m.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]); m.position.set((a[0]+b[0])/2,y,(a[1]+b[1])/2); return add(m,{cast:false}); }
  function tuft(x,z,s=1){ const g=new THREE.Group(); const n=4+((x*7+z*3)|0)%3; for(let k=0;k<n;k++){ const c=new THREE.Mesh(new THREE.ConeGeometry(0.02*s,(0.13+0.07*rnd())*s,4),tuftMat[k%3]); c.position.set((k-n/2)*0.028*s,0.065*s,(rnd()-0.5)*0.04*s); c.rotation.z=(k-n/2)*0.25; c.rotation.x=(rnd()-0.5)*0.4; g.add(c); } g.position.set(x,0,z); g.rotation.y=rnd()*3; g.userData.sway=0.5; g.userData.tuft=1; return add(g,{cast:false}); }
  function scatterTufts(n,box,s=[0.8,1.5],skip=null){ for(let i=0;i<n;i++){ const x=box[0]+rnd()*(box[2]-box[0]), z=box[1]+rnd()*(box[3]-box[1]); if(skip&&skip(x,z)) continue; tuft(x,z,s[0]+rnd()*(s[1]-s[0])); } }
  function flowers(n,box,skip=null){ for(let i=0;i<n;i++){ const x=box[0]+rnd()*(box[2]-box[0]), z=box[1]+rnd()*(box[3]-box[1]); if(skip&&skip(x,z)) continue;
    const f=new THREE.Mesh(new THREE.SphereGeometry(0.025,6,4),toon(['#f4f0e0','#f3c13a','#d8352a','#a77fd8'][i%4])); f.position.set(x,0.09,z); add(f,{cast:false}); const st=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.09,4),tuftMat[0]); st.position.set(x,0.045,z); add(st,{cast:false}); } }
  // foreground framing: low clumps at the bottom edge on both sides (keep them LOW — tall foreground plants cover legs)
  function foregroundClumps(o={}){ const z=o.z??1.1, s=o.s??1.1, xs=o.xs||[-2.4,-1.8,1.9,2.5]; for(const x of xs) for(let i=0;i<5;i++) tuft(x+(rnd()-0.5)*0.6,z+rnd()*1.2,s*(0.8+rnd()*0.4)); }
  // ---------- fences, rails, kerbs running into depth ----------
  const pk=toon('#ffffff',{map:tex.plank});
  function fenceRun(a,b,n,o={}){ const g=new THREE.Group(); const dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz), ang=Math.atan2(-dz,dx); const hs=o.h??0.9;
    for(let i=0;i<n;i++){ const t=i/(n-1); const h=hs+0.07*Math.sin(i*1.7); const s=new THREE.Shape(); s.moveTo(-0.065,0); s.lineTo(0.065,0); s.lineTo(0.065,h); s.lineTo(0,h+0.09); s.lineTo(-0.065,h); s.closePath();
      const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:0.03,bevelEnabled:false}),pk); m.position.set(a[0]+dx*t,0,a[1]+dz*t); m.rotation.y=ang; m.rotation.z=0.035*Math.sin(i*2.3); g.add(m); }
    for(const y of [0.28*hs/0.9,0.7*hs/0.9]){ const r=new THREE.Mesh(new THREE.BoxGeometry(L,0.07,0.035),pk); r.position.set((a[0]+b[0])/2,y,(a[1]+b[1])/2); r.rotation.y=ang; r.translateZ(-0.03); g.add(r); }
    return add(g); }
  function railRun(a,b,n,h=0.95,col='#4d5a52'){ const g=new THREE.Group(); const dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz), ang=Math.atan2(-dz,dx); const m=toon(col);
    for(let i=0;i<n;i++){ const t=i/(n-1); const p=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.03,h,8),m); p.position.set(a[0]+dx*t,h/2,a[1]+dz*t); g.add(p); const k=new THREE.Mesh(new THREE.SphereGeometry(0.04,8,6),m); k.position.set(a[0]+dx*t,h+0.02,a[1]+dz*t); g.add(k); }
    for(const y of [h*0.45,h*0.95]){ const r=new THREE.Mesh(new THREE.BoxGeometry(L,0.05,0.05),m); r.position.set((a[0]+b[0])/2,y,(a[1]+b[1])/2); r.rotation.y=ang; g.add(r); }
    return add(g); }
  function kerb(a,b,w=0.22,h=0.12){ const L=Math.hypot(b[0]-a[0],b[1]-a[1]); const m=new THREE.Mesh(new THREE.BoxGeometry(L,h,w),toon('#cfc6b8')); m.position.set((a[0]+b[0])/2,h/2,(a[1]+b[1])/2); m.rotation.y=Math.atan2(-(b[1]-a[1]),b[0]-a[0]); return add(m); }
  // ---------- trees (round trunk, flare, 3D limbs, volumetric canopy) ----------
  const bark=toon('#ffffff',{map:tex.bark});
  function limb(a,b,r0,r1,seg=8,mat=bark){ const P0=new THREE.Vector3(...a), P1=new THREE.Vector3(...b); const L=P0.distanceTo(P1); const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,L,seg),mat);
    m.position.copy(P0).add(P1).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),P1.clone().sub(P0).normalize()); return m; }
  function tree(x,z,o={}){ const s=o.s??1, g=new THREE.Group(); const hgt=(o.h??1.75)*s;
    g.add(limb([0,0,0],[-0.03*s,hgt*0.7,0],0.15*s,0.11*s,14)); g.add(limb([-0.03*s,hgt*0.7,0],[0.02*s,hgt, -0.05*s],0.11*s,0.085*s,12));
    const flare=new THREE.Mesh(new THREE.ConeGeometry(0.26*s,0.22*s,14),bark); flare.position.y=0.11*s; g.add(flare);
    for(const [dx,dz] of [[-0.25,-0.18],[0.2,-0.25],[0.28,0.05],[-0.1,0.25]]) g.add(limb([0,0.06*s,0],[dx*s,0.02,dz*s],0.06*s,0.02*s));
    const canopy=new THREE.Group(); canopy.position.set(0,hgt*0.9,0); g.add(canopy);
    for(const [a,b] of [[[0,0.1,0],[0.55,0.6,-0.35]],[[0,0.15,0],[-0.3,0.7,-0.6]],[[0,0.1,0],[0.25,0.55,0.35]],[[0,0.1,0],[-0.5,0.5,0.2]]]) canopy.add(limb(a.map(v=>v*s),b.map(v=>v*s),0.07*s,0.035*s));
    const blobs=[[-0.75,0.75,-0.45,0.5],[-0.05,0.95,-0.55,0.6],[0.65,0.75,-0.35,0.5],[1.05,0.55,-0.8,0.4],[-1.05,0.45,-0.85,0.38],[0.25,0.75,0.25,0.42],[-0.35,1.15,-0.95,0.5],[0.55,1.15,-0.95,0.48],
      [0.2,0.5,-1.1,0.42],[-0.55,0.55,0.15,0.34],[0.9,0.45,0.15,0.34],[0.0,1.3,-0.4,0.45]];
    blobs.forEach(([bx,by,bz,r],i)=>{ if(o.clear&&o.clear(x+bx*s,hgt*0.9+by*s,z+bz*s,r*s)) return; const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r*s,1),toon(o.leaf||leafCols[i%5])); m.position.set(bx*s,by*s,bz*s); m.scale.set(1.15,0.82,1.0); canopy.add(m); });
    if(o.fruit) for(let i=0;i<o.fruit;i++){ const a=rnd()*6.28, rr=0.55+rnd()*0.45; const p=new THREE.Mesh(new THREE.SphereGeometry(0.07*s,12,8),toon(o.fruitColor||'#d8352a'));
      p.position.set(Math.cos(a)*rr*s,(0.35+rnd()*0.5)*s,Math.abs(Math.sin(a))*rr*s*0.8+0.05); canopy.add(p); }
    g.position.set(x,0,z); g.rotation.y=o.ry||0; add(g); g.userData.canopy=canopy; return g; }
  // ---------- houses / buildings with visible side walls and roof volume ----------
  function windowOn(gp,frame='#3d5e9e',glass='#7fa3d8',shutters=true){ const fr=new THREE.Mesh(new THREE.BoxGeometry(0.66,0.66,0.04),toon(frame)); gp.add(fr); const wn=new THREE.Mesh(new THREE.BoxGeometry(0.52,0.52,0.05),toon(glass)); wn.position.z=0.01; wn.userData.extWindow=true; gp.add(wn);
    if(shutters){ const s1=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.62,0.04),toon('#d2463a')); s1.position.set(-0.45,0,0.02); gp.add(s1); const s2=s1.clone(); s2.position.x=0.45; gp.add(s2); } return gp; }
  function house(x,z,o={}){ const w=o.w??3.0, h=o.h??1.85, d=o.d??2.1, g=new THREE.Group();
    const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),toon('#ffffff',{map:o.wall==='brick'?tex.brick:tex.wall})); body.position.y=h/2; g.add(body);
    const roofS=new THREE.Shape(); roofS.moveTo(-w/2-0.35,0); roofS.lineTo(w/2+0.35,0); roofS.lineTo(w*0.3,1.25); roofS.lineTo(-w*0.3,1.25); roofS.closePath();
    const roofG=new THREE.ExtrudeGeometry(roofS,{depth:d+0.5,bevelEnabled:true,bevelThickness:0.08,bevelSize:0.08,bevelSegments:2}); roofG.translate(0,0,-(d+0.5)/2);
    const roof=new THREE.Mesh(roofG,toon('#ffffff',{map:o.roof==='tiles'?tex.tiles:tex.thatch})); roof.position.y=h; g.add(roof);
    const ridge=new THREE.Mesh(new THREE.BoxGeometry(w*0.63,0.12,d+0.8),toon('#9a7038')); ridge.position.y=h+1.27; g.add(ridge);
    for(const wx of [-w*0.23,w*0.23]){ const gp=new THREE.Group(); windowOn(gp); gp.position.set(wx,h*0.6,d/2+0.01); g.add(gp); }
    { const gp=new THREE.Group(); windowOn(gp); gp.position.set(w/2+0.01,h*0.6,d*0.15); gp.rotation.y=Math.PI/2; g.add(gp); }
    const door=new THREE.Mesh(new THREE.BoxGeometry(0.06,1.3,0.65),toon('#8a5a32')); door.position.set(w/2+0.02,0.65,-d*0.26); g.add(door);
    if(o.chimney!==false){ const c=new THREE.Mesh(new THREE.BoxGeometry(0.35,0.9,0.35),toon('#ffffff',{map:tex.brick})); c.position.set(w*0.25,h+1.3,-d*0.2); c.userData.chimney={top:0.45}; g.add(c); }
    g.position.set(x,0,z); g.rotation.y=o.ry??0.6; g.userData.sway=1; return add(g); }
  function building(x,z,o={}){ const w=o.w??3.2, h=o.h??4.2, d=o.d??3.0, g=new THREE.Group(); const col=o.color||'#e6c9a0';
    const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),toon(col)); body.position.y=h/2; g.add(body);
    const plinth=new THREE.Mesh(new THREE.BoxGeometry(w+0.08,0.45,d+0.08),toon('#8d7f70')); plinth.position.y=0.225; g.add(plinth);
    const corn=new THREE.Mesh(new THREE.BoxGeometry(w+0.3,0.18,d+0.3),toon('#f2eadb')); corn.position.y=h+0.05; g.add(corn);
    const roofS=new THREE.Shape(); roofS.moveTo(-w/2-0.2,0); roofS.lineTo(w/2+0.2,0); roofS.lineTo(0,0.9); roofS.closePath();
    const roofG=new THREE.ExtrudeGeometry(roofS,{depth:d+0.4,bevelEnabled:false}); roofG.translate(0,0,-(d+0.4)/2);
    const roof=new THREE.Mesh(roofG,toon('#ffffff',{map:tex.tiles})); roof.position.y=h+0.14; g.add(roof);
    const floors=Math.max(1,Math.floor((h-0.8)/1.4));
    for(let fl=0;fl<floors;fl++){ const y=1.25+fl*1.4; for(const wx of [-w*0.27,w*0.27]){ if(fl===0&&o.door&&wx<0) continue; const gp=new THREE.Group(); windowOn(gp,o.frame||'#5a4636','#86a9d6',o.shutters??true); gp.scale.set(0.8,1.15,1); gp.position.set(wx,y,d/2+0.01); g.add(gp); }
      for(const wz of [-d*0.25,d*0.25]){ const gp=new THREE.Group(); windowOn(gp,o.frame||'#5a4636','#86a9d6',false); gp.scale.set(0.8,1.15,1); gp.position.set(w/2+0.01,y,wz); gp.rotation.y=Math.PI/2; g.add(gp); } }
    if(o.door){ const dr=new THREE.Mesh(new THREE.BoxGeometry(0.8,1.6,0.06),toon('#6b4326')); dr.position.set(-w*0.27,0.8,d/2+0.03); g.add(dr);
      const aw=new THREE.Mesh(new THREE.BoxGeometry(1.3,0.06,0.6),toon(o.awning||'#c8453a')); aw.position.set(-w*0.27,1.85,d/2+0.3); aw.rotation.x=0.35; g.add(aw); }
    g.position.set(x,0,z); g.rotation.y=o.ry??0; return add(g); }
  function lampPost(x,z,h=2.6){ const g=new THREE.Group(); const m=toon('#33403a'); const p=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.06,h,8),m); p.position.y=h/2; g.add(p);
    const b=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,0.12,8),m); b.position.y=0.06; g.add(b); const l=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,8),new THREE.MeshBasicMaterial({color:'#ffe6a8'})); l.position.y=h+0.1; g.add(l);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.12,8),m); cap.position.y=h+0.26; g.add(cap); g.position.set(x,0,z); return add(g); }
  function bench(x,z,o={}){ if(typeof o==='number') o={ry:o}; const g=new THREE.Group(); g.userData.bench={seat:o.seat??0.42,len:o.len??1.3}; const bw=toon('#ffffff',{map:tex.plank}); const seatH=o.seat??0.42, L=o.len??1.3;
    const seat=new THREE.Mesh(new THREE.BoxGeometry(L,0.05,0.38),bw); seat.position.set(0,seatH,0); g.add(seat);
    const back=new THREE.Mesh(new THREE.BoxGeometry(L,0.22,0.04),bw); back.position.set(0,seatH+0.34,-0.18); back.rotation.x=-0.12; g.add(back);
    for(const xx of [-L*0.42,L*0.42]){ for(const zz of [-0.14,0.14]){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.05,seatH,0.05),toon('#3d4a42')); l.position.set(xx,seatH/2,zz); g.add(l); } const p=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.38,0.05),toon('#3d4a42')); p.position.set(xx,seatH+0.19,-0.18); g.add(p); }
    g.position.set(x,0,z); g.rotation.y=o.ry||0; return add(g); }
  function crate(x,z,s=1,ry=0.3){ const m=new THREE.Mesh(new THREE.BoxGeometry(0.42*s,0.3*s,0.32*s),pk); m.position.set(x,0.15*s,z); m.rotation.y=ry; return add(m); }
  function pot(x,z,s=1,col='#c4653b'){ const g=new THREE.Group(); const p=new THREE.Mesh(new THREE.CylinderGeometry(0.13*s,0.1*s,0.22*s,14),toon(col)); p.position.y=0.11*s; g.add(p);
    const b=new THREE.Mesh(new THREE.IcosahedronGeometry(0.17*s,1),toon('#4f8a35')); b.position.y=0.32*s; b.scale.set(1,0.8,1); g.add(b); g.position.set(x,0,z); return add(g); }
  // ---------- backgrounds with haze ----------
  function hills(n=7,z=-26){ const hillMat=[toon('#88a85a'),toon('#7c9c56'),toon('#9bb46a')]; for(let i=0;i<n;i++){ const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),hillMat[i%3]); m.scale.set(9+i*2,2.2+(i%3),5); m.position.set(-24+i*8.5,-0.6,z-(i%3)*7); add(m,{cast:false}); } }
  function lollipop(x,z,s,col){ const g=new THREE.Group(); const t=new THREE.Mesh(new THREE.CylinderGeometry(0.07*s,0.11*s,1.2*s,7),toon('#6e4e34')); t.position.y=0.6*s; g.add(t);
    for(let k=0;k<3;k++){ const b=new THREE.Mesh(new THREE.IcosahedronGeometry((0.55-k*0.1)*s,1),toon(col)); b.position.set((k-1)*0.3*s,(1.45+k*0.25)*s,(k%2-0.5)*0.3*s); g.add(b); } g.position.set(x,0,z); g.userData.sway=1; return add(g); }
  function bgTrees(n=16,box=[-10,-20,10,-6],skip=null){ for(let i=0;i<n;i++){ const x=box[0]+rnd()*(box[2]-box[0]), z=box[1]+rnd()*(box[3]-box[1]); if(skip&&skip(x,z)) continue; lollipop(x,z,0.9+rnd()*0.8,['#5f9a3e','#4f8a35','#6aa544'][i%3]); } }
  function village(n=7,z=-16){ for(let i=0;i<n;i++){ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.1,1.2),toon('#f1e6cf')); b.position.y=0.55; g.add(b); const r=new THREE.Mesh(new THREE.ConeGeometry(1.25,0.9,4),toon('#b98d4a')); r.rotation.y=Math.PI/4; r.scale.set(1,1,0.75); r.position.y=1.55; g.add(r);
    if(i%3===1){ const c=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.5,0.2),toon('#b9a68c')); c.position.set(0.35,1.8,0); c.userData.chimney={top:0.25}; g.add(c); }
    g.position.set(-12+i*3.8,0,z-(i%2)*3); g.rotation.y=rnd()*0.8-0.4; add(g); } }
  function skyline(n=10,z=-30){ for(let i=0;i<n;i++){ const h=3+rnd()*6, w=2+rnd()*2; const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),toon(['#cdbfae','#bfae9c','#d8c9b4'][i%3])); m.position.set(-20+i*4.2,h/2,z-rnd()*6); add(m,{cast:false});
    if(i%3===0){ const c=new THREE.Mesh(new THREE.BoxGeometry(0.4,1.2,0.4),toon('#8d7f70')); c.position.set(m.position.x+0.4,h+0.6,m.position.z); add(c,{cast:false}); } } }
  // ---------- setting presets ----------
  const built={};
  function buildSetting(name){ lastSetting=name;
    if(name==='yard'){
      ground('grass'); path([-4.5,0.1],[4.5,0.1],1.15); path([-1.0,-0.4],[-2.6,-4.4],0.9);
      const onPath=(x,z)=>Math.abs(z-0.1)<0.62&&x>-3&&x<3;
      scatterTufts(190,[-6,-9.2,6,2.8],[0.8,1.5],onPath); flowers(60,[-4,-4.6,4,2.4],onPath);
      fenceRun([-4.2,-0.9],[-0.6,-3.6],13); fenceRun([-0.6,-3.6],[4.8,-5.2],17);
      house(-2.9,-4.4,{ry:0.75}); built.tree=tree(0.3,-2.6,{fruit:5});
      hills(); bgTrees(16,[-10,-20,10,-6],(x,z)=>x>1.5&&x<5&&z>-7); village();
      pot(2.3,-1.2); crate(1.6,-1.9); foregroundClumps();
    } else if(name==='street'){
      ground('pave',120);
      // cobbled road receding into depth, kerbs and pavements on both sides
      path([-30,-3.6],[30,-3.6],4.2,'cobble',0.002); kerb([-30,-1.45],[30,-1.45]); kerb([-30,-5.75],[30,-5.75]);
      // far row of buildings along the far pavement, turned slightly so side walls show
      const cols=['#e6c9a0','#d9a98c','#cfd3b0','#e3d7bd','#c9b7d6'];
      for(let i=0;i<7;i++) building(-11+i*3.7,-7.6-(i%2)*0.3,{w:3.3,d:3.0,h:3.6+(i%3)*0.9,color:cols[i%5],ry:(i%2?0.06:-0.05),door:i%2===0});
      lampPost(-2.6,-5.5); lampPost(2.9,-5.5); bench(1.9,-1.0,{ry:0.0,seat:0.42});
      tree(-3.4,-1.3,{s:0.9}); pot(-1.7,-6.0,1.2); crate(3.6,-5.9,1.1);
      skyline(10,-34); bgTrees(6,[-12,-26,12,-20]);
      // foreground: planters and a low kerb corner near the lens
      pot(-2.2,1.3,1.3,'#b5563a'); pot(2.4,1.5,1.2,'#b5563a'); crate(-2.7,1.9,1.2);
    } else if(name==='room'){
      ground('boards',40);
      const wl=toon('#ffffff',{map:tex.plaster});
      const back=new THREE.Mesh(new THREE.BoxGeometry(14,4.2,0.2),wl); back.position.set(0,2.1,-3.6); add(back);
      const left=new THREE.Mesh(new THREE.BoxGeometry(0.2,4.2,9),wl); left.position.set(-4.2,2.1,0.7); add(left);
      const right=new THREE.Mesh(new THREE.BoxGeometry(0.2,4.2,9),wl); right.position.set(4.6,2.1,0.7); add(right);
      // ceiling: closes the top of the frame when the low camera looks up (otherwise the black clear colour shows)
      const ceil=new THREE.Mesh(new THREE.BoxGeometry(9.0,0.15,8.4),toon('#efe3cf')); ceil.position.set(0.2,3.55,0.5); add(ceil,{cast:false}); built.ceiling=3.47;
      for(const bx of [-2.6,2.8]){ const beam=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.22,8.4),toon('#7a5234')); beam.position.set(bx,3.38,0.5); add(beam); }
      for(const [x,z,w,d] of [[0,-3.48,14,0.06],[-4.08,0.7,0.06,9],[4.48,0.7,0.06,9]]){ const b=new THREE.Mesh(new THREE.BoxGeometry(w,0.22,d),toon('#7a5234')); b.position.set(x,0.11,z); add(b); }
      // window with light patch on the back wall
      const wf=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.7,0.08),toon('#6b4a30')); wf.position.set(-1.4,2.1,-3.47); add(wf);
      const wg=new THREE.Mesh(new THREE.BoxGeometry(1.3,1.5,0.09),new THREE.MeshBasicMaterial({color:'#bfe0f5'})); wg.position.set(-1.4,2.1,-3.46); wg.userData.window={w:1.3,h:1.5}; add(wg,{cast:false}); built.room={zb:-3.5,xl:-4.1,xr:4.5,hc:3.47}; built.windows=[wg];
      for(const [dx,dy,w,h] of [[0,0,0.05,1.5],[0,0,1.3,0.05]]){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,0.1),toon('#6b4a30')); m.position.set(-1.4+dx,2.1+dy,-3.44); add(m,{cast:false}); }
      // door on the right wall side of the back wall, picture, shelf
      const door=new THREE.Mesh(new THREE.BoxGeometry(0.95,2.1,0.08),toon('#8a5a32')); door.position.set(2.4,1.05,-3.46); add(door);
      const pic=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.55,0.05),toon('#c8453a')); pic.position.set(0.6,2.4,-3.46); add(pic);
      // furniture: table, chairs, stove/cabinet, rug
      const rug=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.012,1.6),toon('#b8503f')); rug.position.set(0.1,0.006,-0.4); add(rug,{cast:false});
      const rug2=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.014,1.25),toon('#e8c98a')); rug2.position.set(0.1,0.007,-0.4); add(rug2,{cast:false});
      const tw=toon('#ffffff',{map:tex.plank});
      const top=new THREE.Mesh(new THREE.BoxGeometry(1.3,0.06,0.8),tw); top.position.set(0.3,0.74,-1.6); add(top);
      for(const [dx,dz] of [[-0.58,-0.33],[0.58,-0.33],[-0.58,0.33],[0.58,0.33]]){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.72,0.07),tw); l.position.set(0.3+dx,0.36,-1.6+dz); add(l); }
      for(const cx of [-0.75,1.35]){ const s=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.05,0.4),tw); s.position.set(cx,0.44,-1.6); add(s); const bk=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.5,0.4),tw); bk.position.set(cx+(cx<0?-0.18:0.18),0.7,-1.6); add(bk);
        for(const [dx,dz] of [[-0.16,-0.16],[0.16,-0.16],[-0.16,0.16],[0.16,0.16]]){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.44,0.05),tw); l.position.set(cx+dx,0.22,-1.6+dz); add(l); } }
      const cab=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.0,0.55),toon('#d9c7a6')); cab.position.set(3.3,0.5,-3.15); add(cab);
      const cabTop=new THREE.Mesh(new THREE.BoxGeometry(1.2,0.06,0.62),tw); cabTop.position.set(3.3,1.03,-3.15); add(cabTop);
      pot(3.3,-3.1,0.9).position.y=1.06;   // on the cabinet, not inside it 
      const shelf=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.05,0.25),tw); shelf.position.set(-3.2,1.9,-3.35); add(shelf);
      for(let i=0;i<5;i++){ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.07,0.18+rnd()*0.08,10),toon(['#4a6fb3','#c8453a','#e0b04a'][i%3])); b.position.set(-3.75+i*0.27,2.03,-3.35); add(b); }
      // foreground: a plant and a stool near the lens, low so they don't cover legs
      pot(-2.3,1.4,1.6,'#b5563a'); const stool=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.2,0.42,12),tw); stool.position.set(2.4,0.21,1.5); add(stool);
    } else if(name==='rooftop'){
      // flat roof deck with a parapet, chimneys, vents; city skyline and haze beyond
      const deck=new THREE.Mesh(new THREE.BoxGeometry(40,0.3,40),toon('#8f8378')); deck.position.y=-0.15; add(deck);
      const tar=new THREE.Mesh(new THREE.PlaneGeometry(40,40),toon('#ffffff',{map:tex.pave})); tar.rotation.x=-Math.PI/2; tar.position.y=0.001; add(tar,{cast:false});
      const par=toon('#b9a48c');
      const p1=new THREE.Mesh(new THREE.BoxGeometry(40,0.75,0.3),par); p1.position.set(0,0.375,-4.2); add(p1);
      const cap1=new THREE.Mesh(new THREE.BoxGeometry(40,0.08,0.4),toon('#d8c9b4')); cap1.position.set(0,0.79,-4.2); add(cap1);
      const p2=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.75,40),par); p2.position.set(-5.5,0.375,0); add(p2);
      for(const [x,z,h] of [[-2.8,-3.2,1.6],[3.4,-3.4,1.2]]){ const c=new THREE.Mesh(new THREE.BoxGeometry(0.7,h,0.7),toon('#ffffff',{map:tex.brick})); c.position.set(x,h/2,z); add(c); const cp=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.1,0.85),toon('#6d6258')); cp.position.set(x,h+0.05,z); add(cp); }
      const vent=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,0.6,12),toon('#9aa3ad')); vent.position.set(2.2,-2.6,0.3); vent.position.y=0.3; add(vent);
      // aerial
      const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,2.2,6),toon('#444')); mast.position.set(-4.2,1.1,-3.6); add(mast);
      for(let i=0;i<4;i++){ const r=new THREE.Mesh(new THREE.BoxGeometry(1.2-i*0.2,0.02,0.02),toon('#444')); r.position.set(-4.2,1.3+i*0.25,-3.6); add(r); }
      skyline(12,-22); skyline(9,-40);
      // foreground: a low parapet edge / crate near the lens
      crate(-2.4,1.4,1.3); crate(2.5,1.6,1.1,-0.2);
    } else if(name==='empty'){
      // sky + sun only: build a custom location in the scene's main.js (ground(), path(), house(), building(), tree() ...)
    } else if(LOCATION_NAMES.includes(name)){ buildLocation(self,name,built);
    } else throw new Error('unknown setting '+name+' ('+SETTINGS.join('|')+')');
    if(built.ceiling!=null&&guard.ceil==null) guard.ceil=built.ceiling;
    return built;
  }

  // ---------- camera ----------
  // keys: [frame, [tx,ty,tz, azimuth°, elevation°, distance, fov], ease?] ; az>0 = camera on the right-front; el>0 = camera above the target
  // setCamera builds a TIME SPLINE (engine/camera.js splineTrack: PCHIP + Gaussian σ 0.1 s per take); {interp:'legacy'} = old per-segment easing
  let camT=null, camTrack=null;
  let camPlan=null; const planAt=f=>{ if(!camPlan) return null; let s=camPlan[0]; for(const p of camPlan){ if((p.start+p.arrive)/2<=f) s=p; } return s; }; const shotSizeAt=f=>{ const p=planAt(f); return p?p.size:null; };
  function setCamera(keys,op={}){ if(op.plan) camPlan=op.plan; if(op.people) guard.people=op.people; if(op.interp==='legacy'){ camT=track(keys); camTrack={takes:[],cuts:[],whips:[]}; } else { camTrack=splineTrack(keys,op); camT=camTrack.at; } }
  const camAt=f=>camT(f);
  const camFx=[]; const addCameraFx=(fn,range)=>{ if(range) fn.range=range; camFx.push(fn); return fn; };
  const intentional=f=>camFx.some(fx=>fx.range&&f>=fx.range[0]&&f<=fx.range[1]);   // impact shake etc.: deliberate jerks (excluded by cam_log, §23.1)
  const fog0=[scene.fog.near,scene.fog.far];
  // camera life ("never static" floor + breathing + roll): ?cam=subtle|normal|dynamic|off or createStage({cameraIntensity})
  let lifeName=Q.get('cam')||o.cameraIntensity||'normal'; const holds=[]; let rollOn=o.cameraRoll??true;
  const holdCamera=(f0,f1,fade)=>holds.push([f0,f1,fade]);
  const setCameraLife=(op={})=>{ if(op.intensity) lifeName=op.intensity; if(op.roll!=null) rollOn=op.roll; };
  // guards (book §13.5, §13.10): camera never below the shoulders of the actors, ≤ ceiling−0.2 m, never inside geometry
  const guard={min:null, ceil:null, clear:CAM.GEOM_CLEAR, fixCeil:true};
  const setCameraGuard=(op={})=>Object.assign(guard,op);
  let solids=null;
  function buildSolids(){ solids=[]; const cards=new Set(L0); scene.updateMatrixWorld(true);
    scene.traverse(m=>{ if(!m.isMesh||cards.has(m)||!m.visible||!(m.layers.mask&1)) return; if(m.userData.noSolid) return; let p=m.parent; while(p){ if(p===camera||p.userData.noSolid) return; p=p.parent; }
      const mt=Array.isArray(m.material)?m.material[0]:m.material; if(mt&&mt.transparent) return; const b=new THREE.Box3().setFromObject(m); if(!isFinite(b.min.x)) return;
      const s=b.getSize(new THREE.Vector3()); if(s.x>60||s.z>60) return; solids.push({b,name:m.name||m.geometry.type}); }); }
  const isCut=f=>camTrack&&(camTrack.cuts.includes(f)||camTrack.whips.some(w=>f>w[0]&&f<=w[1]));
  // pure camera pose for frame f (track + FX + life + guards + roll) — used by applyCamera and by tools (S.camInfo)
  // ?camfreeze=F — QA only: the camera stays at frame F while everything else plays (to inspect line boil / flicker on a still frame)
  const CAMFREEZE=Q.get('camfreeze')!=null?+Q.get('camfreeze'):null;
  function camPose(f,hero=false){ if(CAMFREEZE!=null) f=CAMFREEZE; let c=camT(f).slice(); c[7]=0; for(const fx of camFx) c=fx(f,c)||c;
    c=cameraLife(c,f,CAMERA_INTENSITY[lifeName]??CAMERA_INTENSITY.normal,holds);
    const az=c[3]*D2R, el=c[4]*D2R, d=hero?c[5]*0.8:c[5];
    const pos=[c[0]+d*Math.sin(az)*Math.cos(el), c[1]+d*Math.sin(el), c[2]+d*Math.cos(az)*Math.cos(el)];
    const g={raised:0, ceil:0, inside:null};
    // SOFT clamps (smooth knee, k = 0.12 m): a hard clamp leaves a corner in the height curve = a visible speed jerk (§23.1)
    const KN=guard.knee??0.12, sp=x=>x>20?x:Math.log1p(Math.exp(x));
    if(guard.min!=null&&pos[1]<guard.min+12*KN){ const y=guard.min+KN*sp((pos[1]-guard.min)/KN); if(pos[1]<guard.min) g.raised=+(guard.min-pos[1]).toFixed(3); pos[1]=Math.max(pos[1],y); }
    if(guard.ceil!=null&&pos[1]>guard.ceil-CAM.CEIL_CLEAR-12*KN){ const top=guard.ceil-CAM.CEIL_CLEAR, y=top-KN*sp((top-pos[1])/KN); if(pos[1]>top) g.ceil=+(pos[1]-top).toFixed(3); if(guard.fixCeil) pos[1]=Math.min(pos[1],y); }
    if(solids){ const v=new THREE.Vector3(...pos); for(const s of solids){ if(s.b.distanceToPoint(v)<guard.clear){ g.inside=s.name; break; } } }
    if(guard.people) for(const q of guard.people){ if(Math.hypot(pos[0]-q.x,pos[2]-q.z)<(q.r??0.25)+guard.clear&&pos[1]<(q.h??1.3)+0.15){ g.inside='person'; break; } }
    // roll: c[7] from FX (dutch, impact) + slow constant roll + turn roll from the track's yaw rate (no turn roll across cuts)
    let yr=0; if(!isCut(f)&&!isCut(f+1)) yr=(camT(f+1)[3]-camT(f-1)[3])*15;
    const roll=c[7]+(rollOn?cameraRoll(f,yr):0);
    return {c,pos,tgt:[c[0],c[1],c[2]],fov:c[6],roll,d,g}; }
  const _pc=new THREE.PerspectiveCamera(42,W/H,0.1,400);
  const setCam=(cam,p)=>{ cam.fov=p.fov; cam.updateProjectionMatrix(); cam.position.set(...p.pos); cam.up.set(0,1,0); cam.lookAt(...p.tgt); cam.rotateZ(-p.roll*D2R); cam.updateMatrixWorld(); };
  // screen motion between f-1 and f (uv units) of a point at the focus distance and of a point at infinity (180° shutter blur)
  function motion(f,p){ if(isCut(f)&&!camTrack.whips.some(w=>f>w[0]&&f<=w[1])) return {near:[0,0],far:[0,0]}; const q=camPose(f-1);
    setCam(_pc,q); const pr=v=>{ const w=v.clone().project(_pc); return [w.x*0.5,w.y*0.5]; };
    const tg=new THREE.Vector3(...p.tgt); const fw=tg.clone().sub(new THREE.Vector3(...p.pos)).normalize(); const far=new THREE.Vector3(...p.pos).add(fw.multiplyScalar(400));
    const a0=pr(tg), b0=pr(far); setCam(_pc,p); const a1=pr(tg), b1=pr(far);
    return {near:[a1[0]-a0[0],a1[1]-a0[1]],far:[b1[0]-b0[0],b1[1]-b0[1]]}; }
  let lastCam=null, lastPose=null;
  function applyCamera(f,hero=false){ if(!self.world&&!worldTried){ worldTried=true; const qo=worldOptsFromQuery(Q); if(qo) buildWorldNow(qo); } if(!solids) buildSolids(); const p=camPose(f,hero); const c=p.c;
    if(o.autoHaze){ const k=Math.max(1,c[5]/4); scene.fog.near=fog0[0]*k; scene.fog.far=fog0[1]*Math.pow(k,1.25); }
    setCam(camera,p);
    if(POST){ const U=POST.mat.uniforms; const mv=motion(f,p); const whipNow=camTrack&&camTrack.whips.some(w=>f>w[0]&&f<=w[1]);
      const mbK=whipNow?0.5:LOOK.mb; U.boil.value=LOOK.boil; U.blackPt.value=(Q.get("blackpt")!=null?+Q.get("blackpt"):(o.blackPoint??LOOK.blackPt??0));
      U.mbNear.value.set(mv.near[0]*mbK,mv.near[1]*mbK); U.mbFar.value.set(mv.far[0]*mbK,mv.far[1]*mbK); U.mbTaps.value=whipNow?16:12;
      U.focus.value=p.d; U.aperture.value=dofOn?dofBase*Math.min(1.25,2.0/Math.max(0.6,p.d))*(c[6]<66?LOOK.cuDof:1.0):0; }
    sun.position.set(c[0]+sunDir.x*20,sunDir.y*20,sunDir.z*20); sun.target.position.set(c[0],0,0); sun.target.updateMatrixWorld(); lastCam=c; lastPose=p;
    if(self.world) self.world.update(f,30);
    if(self.updatePropAnims) self.updatePropAnims(f);
    for(const d of animDecor) d.update(f);
    if(self.comic) self.comic.applyFlashback(f);
    return c; }
  // depth of field (book §13.7, А.6): focus at the target distance; medium/close shots soft background (centre/edge sharpness 4–7),
  // wide shots sharp to the horizon (aperture falls with distance). createStage({dof:false}) or S.setDof({on,base}) to change.
  // IMAGE LOOK (Dec 2026, user feedback "blur, flicker, shake"): 'clean' (default) = no frame-wide wobble, still ink breaks, light line
  // boil on the cards (smooth, slow), softer depth of field, shorter motion-blur shutter (whips keep the full blur).
  // 'classic' = the old look (wobble + 15 fps boil + strong DOF + 180° blur). createStage({look}) or ?look=classic.
  const LOOKS={ clean:{boil:0, mb:0.25, dof:0.0042, cuDof:1.1, blackPt:0.07, cardBoil:{amp:0.22, period:10}}, classic:{boil:1, mb:0.5, dof:0.0085, cuDof:1.4, cardBoil:{amp:1, period:2, step:true}} };
  const LOOK=LOOKS[Q.get('look')||o.look||'clean']||LOOKS.clean; globalThis.STICKMAN_CARD_BOIL=LOOK.cardBoil;
  let dofOn=o.dof??true, dofBase=o.dofBase??LOOK.dof; const setDof=(op={})=>{ if(op.on!=null) dofOn=op.on; if(op.base!=null) dofBase=op.base; };
  const camInfo=f=>{ if(!solids) buildSolids(); const p=camPose(f); const mv=motion(f,p); return {f,c:p.c,pos:p.pos,tgt:p.tgt,fov:p.fov,roll:p.roll,d:p.d,guard:p.g,cut:camTrack?camTrack.cuts.includes(f):false,whip:camTrack?camTrack.whips.some(w=>f>w[0]&&f<=w[1]):false,intentional:intentional(f),mv}; };
  // ---------- pixel QA mask: the REAL drawn pixels of a character card (alpha of its canvas, 48x96 cells) projected to the screen ----------
  // gives the tight on-screen bbox of the ink, the share of drawn pixels inside the frame (cov), the share of HEAD pixels outside (headOut)
  // and which frame edges the drawing touches. On by default (≈1 ms/actor); ?qamask=0 or createStage({qaMask:false}) turns it off.
  const qaMaskOn = Q.get('qamask')!=null ? Q.get('qamask')!=='0' : (o.qaMask??true);
  let qaCv=null;
  function qaMask(card,headW,headR){ const src=card.userData&&card.userData.tex&&card.userData.tex.image; if(!src||!src.width) return null;
    const GW=48, GH=96; if(!qaCv){ qaCv=(typeof OffscreenCanvas!=='undefined')?new OffscreenCanvas(GW,GH):Object.assign(document.createElement('canvas'),{width:GW,height:GH}); }
    const g=qaCv.getContext('2d',{willReadFrequently:true}); g.clearRect(0,0,GW,GH); g.drawImage(src,0,0,GW,GH); const A=g.getImageData(0,0,GW,GH).data;
    card.updateMatrixWorld(true); const M=card.matrixWorld, pw=card.geometry.parameters.width, ph=card.geometry.parameters.height, v=new THREE.Vector3(), hv=new THREE.Vector3(...headW);
    let n=0, nin=0, hn=0, hout=0, x0=1e9,y0=1e9,x1=-1e9,y1=-1e9, hy0=1e9, hy1=-1e9;
    for(let j=0;j<GH;j++) for(let i=0;i<GW;i++){ if(A[(j*GW+i)*4+3]<60) continue;
      v.set(((i+0.5)/GW-0.5)*pw,(0.5-(j+0.5)/GH)*ph,0).applyMatrix4(M); const head=v.distanceTo(hv)<headR; v.project(camera); if(v.z>1) continue;
      const sx=(v.x*0.5+0.5)*W, sy=(0.5-v.y*0.5)*H, inside=sx>=0&&sx<=W&&sy>=0&&sy<=H; n++; if(inside) nin++;
      if(head){ hn++; if(!inside) hout++; hy0=Math.min(hy0,sy); hy1=Math.max(hy1,sy); }
      x0=Math.min(x0,sx); x1=Math.max(x1,sx); y0=Math.min(y0,sy); y1=Math.max(y1,sy); }
    if(!n) return null; const e=0.004;
    return {x0:Math.round(x0),y0:Math.round(y0),x1:Math.round(x1),y1:Math.round(y1),h:+((y1-y0)/H).toFixed(3),cov:+(nin/n).toFixed(3),headOut:hn?+(hout/hn).toFixed(3):0,
      headY:hn?[Math.round(hy0),Math.round(hy1)]:null, edges:[x0<-e*W?'L':'',x1>W*(1+e)?'R':'',y0<-e*H?'T':'',y1>H*(1+e)?'B':''].join('')}; }
  // ---------- QA: report each actor's on-screen box so render.py can log it (tools/qa_frames.py flags small / low-contrast actors) ----------
  // call S.qa(f,[{st,R,P,card}...]) at the end of renderFrame; R = rig(pose), P = man.prop, card = the actor's card mesh (enables the pixel mask)
  function qa(f,list){ const out=[]; for(const it of list){ const top=cardW(it.st,f,[it.R.head[0],it.R.head[1]+(it.P?it.P.HR:0.2)*1.15]); const fl=it.R.footL||[it.R.hip[0],0], fr=it.R.footR||fl;
      const a=project(top), b=project(cardW(it.st,f,[fl[0],Math.min(fl[1],0)])), c2=project(cardW(it.st,f,[fr[0],Math.min(fr[1],0)]));
      const y0=Math.min(a[1],b[1],c2[1]), y1=Math.max(a[1],b[1],c2[1]), xs=[a[0],b[0],c2[0]];
      const hc=project(cardW(it.st,f,it.R.head)), ht=project(cardW(it.st,f,[it.R.head[0],it.R.head[1]+(it.P?it.P.HR:0.2)]));
      const rec={h:+((y1-y0)/H).toFixed(3), x0:Math.round(Math.min(...xs)-0.12*(y1-y0)), x1:Math.round(Math.max(...xs)+0.12*(y1-y0)), y0:Math.round(y0), y1:Math.round(y1), hx:Math.round(hc[0]), hy:Math.round(hc[1]), hr:Math.round(Math.hypot(ht[0]-hc[0],ht[1]-hc[1])), name:it.name||null};
      if(it.card&&qaMaskOn){ const m=qaMask(it.card,cardW(it.st,f,it.R.head),(it.P?it.P.HR:0.2)*1.12); if(m) rec.px=m; }
      out.push(rec); }
    window.QA_INFO={f, W, H, size:shotSizeAt(f), subj:(planAt(f)||{}).subj||null, transit:!!(camPlan&&camPlan.some(p=>f>p.start&&f<p.arrive)), camDist:lastCam?+lastCam[5].toFixed(2):null, fov:lastCam?+lastCam[6].toFixed(1):null, roll:lastPose?+lastPose.roll.toFixed(2):null, camGuard:lastPose?lastPose.g:null, fog:[+scene.fog.near.toFixed(1),+scene.fog.far.toFixed(1)], actors:out}; return window.QA_INFO; }
  // ---------- cards: billboard 60% toward the camera azimuth ----------
  const yawCard=(f,k=0.6)=>THREE.MathUtils.degToRad(camT(f)[3])*k;
  // actor state at frame f: {F: facing (+1/-1), cx: card centre x (=F*local hip x... see place), z}
  // cardW(st,f,p): local card point p=[lx,ly] (lx = F*worldX as used by the rig) -> world [x,y,z]
  function cardW(st,f,p,k=0.6){ const psi=yawCard(f,k); const d=p[0]-st.cx; return [st.F*st.cx+(st.ox||0)+st.F*d*Math.cos(psi), p[1]+(st.oy||0), st.z-st.F*d*Math.sin(psi)]; }
  const cardNormal=(f,k=0.6)=>{ const psi=yawCard(f,k); return [Math.sin(psi),0,Math.cos(psi)]; };
  // st.ox = extra world-x offset; with engine/collide.js installed, placeCard first moves st out of solid objects (st.z / st.ox)
  function placeCard(card,st,f,k=0.6){ if(self._resolveCard) self._resolveCard(card,st,f); card.position.set(st.F*st.cx+(st.ox||0),Y0+CARD_H/2+(st.oy||0),st.z); card.scale.x=st.F; card.rotation.y=yawCard(f,k); card.userData.tex.needsUpdate=true; if(cardLightOn) cardLight(card); }
  // ---------- card light (rule «персонаж живе у світі»): the flat card takes the scene light ----------
  // colour = sun + sky fill relative to the classic day (day stays neutral), dimmed and cooled where the sun is blocked
  // (5 rays across the head toward the sun: deterministic, no frame-to-frame state), warmed by nearby practical lamps.
  // ?cardlight=0 or createStage({cardLight:false}) turns it off; o.cardLightK (0..1, default 0.75) sets the strength.
  let cardLightOn=(Q.get?Q.get('cardlight'):null)!=='0'&&o.cardLight!==false, CL_K=+(o.cardLightK??0.75), _clCasters=null, _clN=-1, _clPts=null;
  const _clRef=new THREE.Color('#ffd49a').multiplyScalar(3.3*0.5).add(new THREE.Color('#bcd7ff').multiplyScalar(1.9*0.5));
  const _clRay=new THREE.Raycaster(), _clV=new THREE.Vector3(), _clC=new THREE.Color(), _clT=new THREE.Color();
  function _clList(){ let n=0; scene.traverse(()=>n++); if(_clCasters&&n===_clN) return; _clN=n; _clCasters=[]; _clPts=[];
    scene.traverse(m=>{ if(m.isMesh&&m.castShadow&&!(m.userData&&(m.userData.tex||m.userData.noSolid))&&m.layers.mask&1&&!(m.material&&m.material.transparent&&m.material.opacity<0.5)) _clCasters.push(m);
      if(m.isPointLight&&m.intensity>0) _clPts.push(m); }); }
  function cardLight(card){ _clList(); const P=card.position, hy=P.y+CARD_H*0.28;
    _clC.copy(sun.color).multiplyScalar(sun.intensity*0.5);
    // shade: fraction of head rays blocked toward the sun
    let blocked=0; const sd=sunDir.clone().normalize();
    for(let i=0;i<5;i++){ _clV.set(P.x+(i-2)*0.09,hy+(i%2)*0.08,P.z); _clRay.set(_clV,sd); _clRay.far=40; _clRay.near=0.05;
      const h=_clRay.intersectObjects(_clCasters,false); if(h.length) blocked++; }
    const lit=1-blocked/5; _clC.multiplyScalar(0.35+0.65*lit);
    _clT.copy(hemi.color).multiplyScalar(hemi.intensity*0.5); _clC.add(_clT);
    for(const L of _clPts){ L.getWorldPosition(_clV); const d=_clV.distanceTo(P); const r=L.distance||8; if(d>=r) continue; const a=Math.pow(1-d/r,2)*L.intensity*0.12; _clT.copy(L.color).multiplyScalar(a); _clC.add(_clT); }
    const c=card.material.color; const rr=_clC.r/_clRef.r, gg=_clC.g/_clRef.g, bb=_clC.b/_clRef.b;
    const lum=Math.max(0.42,Math.min(1,0.3*rr+0.55*gg+0.15*bb)), m=Math.max(rr,gg,bb)||1;
    // hue from the light, brightness clamped so ink stays readable; CL_K blends from white
    c.setRGB(1-CL_K*(1-Math.min(1,rr/m*lum)), 1-CL_K*(1-Math.min(1,gg/m*lum)), 1-CL_K*(1-Math.min(1,bb/m*lum)));
    card.userData.light={lit:+lit.toFixed(2),rgb:[+c.r.toFixed(2),+c.g.toFixed(2),+c.b.toFixed(2)]}; }
  // world -> screen pixels (for checking framing: characters 35–55% of frame height, nobody cut off)
  function project(p){ const v=new THREE.Vector3(...p).project(camera); return [(v.x*0.5+0.5)*W, (0.5-v.y*0.5)*H, v.z]; }

  // ---------- actors ----------
  const actorInfo=[];
  async function loadActors(defaults){ const out=[]; for(let i=0;i<defaults.length;i++){ const key='abc'[i]; const p=Q.get(key)||defaults[i]; const spec=p?await (await fetch('/'+p)).json():{};
      const man=new InkMan(spec); const card=makeCard(THREE,man,CARD_W,CARD_H); man._card=card; scene.add(card); L0.push(card); const actObj={man,card,spec,key,index:i}; actObj.lookAt=(target,f0=-1e9,f1=1e9,op={})=>lookAtActor(actObj,target,f0,f1,op); out.push(actObj); (self._overlayActors=self._overlayActors||[]).push(actObj);
      // heights for framing and the eye-level guard: standing hip ≈ thigh+shin, shoulder = hip+0.84·torso, eye ≈ head centre
      const P=man.prop, hip=P.LTH+P.LSH+0.03, sh=hip+0.84*P.LT, eye=hip+P.LT+0.035+0.92*P.HR; actorInfo[i]={h:+(eye+P.HR*1.15).toFixed(3),eye:+eye.toFixed(3),shoulder:+sh.toFixed(3),hr:P.HR}; }
    if(guard.min==null&&actorInfo.length) guard.min=Math.max(...actorInfo.map(a=>a.shoulder));
    solids=null; return out; }

  // ---------- contact shadows ----------
  const cTex=ctex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(30,25,15,0.75)'); gr.addColorStop(0.5,'rgba(30,25,15,0.32)'); gr.addColorStop(1,'rgba(30,25,15,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
  const decalPool=[];
  function decal(i,pos,sx,sz,op,rot=0){ while(decalPool.length<=i){ const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:cTex,transparent:true,depthWrite:false,fog:false})); m.rotation.x=-Math.PI/2; m.layers.set(1); scene.add(m); decalPool.push(m); }
    const m=decalPool[i]; m.visible=op>0.01; m.position.set(pos[0],(pos[1]??0.006),pos[2]); m.rotation.z=-rot; m.scale.set(Math.max(sx,0.01),Math.max(sz,0.01),1); m.material.opacity=op; }
  // feet contact shadows for one actor: pose feet in local card coords
  function footShadows(i0,st,pose,f){ [pose.footL,pose.footR].forEach((ft,i)=>{ const k=clamp(1-(ft[1]+(st.oy||0))/0.25,0,1); const p=cardW(st,f,[ft[0]+0.02,0]); p[1]=0.006; decal(i0+i,p,0.26*k+0.01,0.11*k+0.01,k,yawCard(f)); }); }

  const POST=makePost(THREE,renderer,camera,W,H); POST.mat.uniforms.ink.value=new THREE.Color('#2a1d1a');
  // ---------- WORLD (engine/world.js): 3-plane world, procedural textures, time of day, weather, ambient life ----------
  let lastSetting=o.setting||null, worldTried=false;
  const setFogBase=(near,far)=>{ fog0[0]=near; fog0[1]=far; scene.fog.near=near; scene.fog.far=far; };
  function buildWorldNow(opts={}){ if(Q.get('world')==='0'||opts===false) return null; const qo=worldOptsFromQuery(Q)||{}; self.world=_buildWorld(self,lastSetting||'empty',{...(o.world||{}),...opts,...qo}); solids=null; return self.world; }
  // ---------- interactive decor & actor interactions ----------
  const animDecor=[]; const interactions=[];
  function lookAtActor(actor,target,f0=-1e9,f1=1e9,op={}){
    if(actor&&actor.man){ actor.man._lookRules.push({target,f0,f1,...op}); }
    return actor;
  }
  function regInter(fn,actorA,actorB,f0,f1,op={}){ const it={fn,actorA,actorB,f0,f1,op}; interactions.push(it); return it; }
  function applyInteractions(f,actorsList,poses,fxs){
    for(const it of interactions){
      const iA=actorsList.indexOf(it.actorA), iB=actorsList.indexOf(it.actorB);
      if(iA<0||iB<0) continue;
      const res=it.fn(poses[iA],poses[iB],f,it.f0,it.f1,it.op);
      poses[iA]=res.pA; poses[iB]=res.pB;
      if(fxs&&res.fxA&&fxs[iA]) Object.assign(fxs[iA],res.fxA);
      if(fxs&&res.fxB&&fxs[iB]) Object.assign(fxs[iB],res.fxB);
    }
    // passProp natural reach-out guidance during handoff
    if(self.propPasses) for(const pp of self.propPasses){
      if(f<pp.f0-4||f>pp.f1+4) continue;
      const iA=pp.iA, iB=pp.iB; if(iA<0||iB<0||!poses[iA]||!poses[iB]) continue;
      const u=clamp((f-pp.f0)/Math.max(1,pp.f1-pp.f0),0,1);
      const reach=Math.sin(Math.PI*clamp((f-(pp.f0-4))/Math.max(1,(pp.f1+4)-(pp.f0-4)),0,1));
      const pA=poses[iA], pB=poses[iB]; const FA=pA.F||1, FB=pB.F||-1;
      const midX=(FA*pA.hip[0]+FB*pB.hip[0])*0.5, midY=(pA.hip[1]+pB.hip[1])*0.5+0.18;
      const hA=pp.fromHand==='R'?'handR':'handL', hB=pp.toHand==='R'?'handR':'handL';
      pA[hA]=[pA[hA][0]+(midX*FA-pA[hA][0])*reach*0.85, pA[hA][1]+(midY-pA[hA][1])*reach*0.85];
      pB[hB]=[pB[hB][0]+(midX*FB-pB[hB][0])*reach*0.85, pB[hB][1]+(midY-pB[hB][1])*reach*0.85];
    }
    return poses;
  }
  const self={ THREE, Q, W, H, DRAFT, animDecor, lookAt:lookAtActor,
    patShoulder:(a,b,f0,f1,op)=>regInter(_patShoulder,a,b,f0,f1,op),
    nudge:(a,b,f0,f1,op)=>regInter(_nudge,a,b,f0,f1,op),
    push:(a,b,f0,f1,op)=>regInter(_nudge,a,b,f0,f1,op),
    highFive:(a,b,f0,f1,op)=>regInter(_highFive,a,b,f0,f1,op),
    applyInteractions, hemi, sky, skyMat, indoor, setFogBase, buildWorld:buildWorldNow, get setting(){ return lastSetting; }, addCameraFx, qa, autoHaze:!!o.autoHaze, renderer, scene, camera, rnd, ctex, toon, add, L0, tex, sun, sunDir, ground, path, tuft, scatterTufts, flowers, foregroundClumps,
    fenceRun, railRun, kerb, limb, tree, house, building, lampPost, bench, crate, pot, hills, lollipop, bgTrees, village, skyline, buildSetting, built,
    setCamera, camAt, applyCamera, get camState(){ return lastCam; }, get camPoseNow(){ return lastPose; }, get camTrack(){ return camTrack; }, camPose, camInfo, shotSizeAt, setCameraGuard, get cameraGuard(){ return guard; }, setDof, actorInfo, holdCamera, setCameraLife, get cameraIntensity(){ return lifeName; }, yawCard, cardW, cardNormal, placeCard, cardLight, setCardLight:(on,k)=>{cardLightOn=!!on; if(k!=null) CL_K=+k;}, project, loadActors, decal, footShadows, POST, Y0, CARD_W, CARD_H };
  self.actorsForOverlay=()=>(self._overlayActors||[]).filter(a=>a.card&&a.card.visible!==false); if(typeof window!=='undefined') window.__stage=self; const comic=createComic(self); self.comic=comic; self.thoughtBubble=comic.thoughtBubble; self.counter=comic.counter; self.callout=comic.callout; self.flashback=comic.flashback; self.phoneScreen=comic.phoneScreen; self.door=(op={})=>createDoor(self,op); self.passingCar=(op={})=>createPassingCar(self,op); return self;
}
export const emptyFx=()=>({speed:0,ghost:0,bang:0,slam:null,slamP:[0,0],catch:null,catchP:[0,0],sparkle:0,sparkleP:[0,0],dust:[]});
