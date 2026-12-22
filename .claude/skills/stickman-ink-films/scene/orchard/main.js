// scene/orchard/main.js (v2, volumetric) — village yard in real 3D depth; two flat ink characters on cards.
// Camera orbits/dollies at 15–40° off side-on, often low and looking up. Cards yaw 60% toward the camera (never edge-on);
// every prop contact is computed through the same card transform, so apples/caps land exactly on hands and heads.
// URL: ?a=specs/hero.json&b=specs/granny.json
import * as THREE from 'three';
import { rig, clamp, lerp, sstep, easeIO, track } from '../../rig/anim.js';
import { InkMan, CARD_W, CARD_H, Y0 } from '../../rig/character.js';
import { makePost, makeCard, mulberry } from '../../engine/engine.js';
import { buildStory, TOTAL, TREE as TREE0, BENCH } from './story.js';
const Q=new URLSearchParams(location.search);
const getJ=async p=>p?(await fetch('/'+p)).json():{};
const SPEC_A=await getJ(Q.get('a')||'specs/hero.json'), SPEC_B=await getJ(Q.get('b')||'specs/granny.json');
const W=+(Q.get('w')||1080), H=+(Q.get('h')||1920);
const renderer=new THREE.WebGLRenderer({antialias:false, preserveDrawingBuffer:true});
renderer.setPixelRatio(1); renderer.setSize(W,H); document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(42, W/H, 0.1, 400);
scene.fog=new THREE.Fog(new THREE.Color('#e6d9c2'), 9, 55);
const rnd=mulberry(4242);
function ctex(w,h,draw,rep=[1,1]){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep[0],rep[1]); t.anisotropy=8; return t; }
const grad=new THREE.DataTexture(new Uint8Array([80,80,80,255,160,160,160,255,255,255,255,255]),3,1); grad.minFilter=grad.magFilter=THREE.NearestFilter; grad.needsUpdate=true;
const toon=(color,o={})=>new THREE.MeshToonMaterial({color,gradientMap:grad,...o});
const L0=[]; function add(m,{cast=true,recv=true}={}){ m.traverse(o=>{ if(o.isMesh){ o.castShadow=cast; o.receiveShadow=recv; L0.push(o);} }); scene.add(m); return m; }
const TREE={x:0.22, z:-0.85}; // behind the hero in depth; the camera angle (az +18..+38) slides it into the gap between the actors

// ---------- light: warm, fairly low afternoon sun so shadows rake across the yard ----------
const sunDir=new THREE.Vector3(-0.62,0.52,0.58).normalize();
const sun=new THREE.DirectionalLight('#ffd49a',3.3); scene.add(sun); scene.add(sun.target); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
const sc=sun.shadow.camera; sc.left=-5; sc.right=5; sc.top=5; sc.bottom=-5; sc.near=1; sc.far=50; sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.025;
scene.add(new THREE.HemisphereLight('#bcd7ff','#7d7048',1.9));

// ---------- sky ----------
const skyMat=new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false, uniforms:{},
  vertexShader:'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
  fragmentShader:'varying vec3 vD; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),u.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x),u.y);}'+
   'void main(){ vec3 d=normalize(vD); float h=d.y; vec3 c=mix(vec3(0.98,0.87,0.70),vec3(0.58,0.77,0.95),smoothstep(0.0,0.3,h)); c=mix(c,vec3(0.34,0.56,0.88),smoothstep(0.3,0.85,h));'+
   'float az=atan(d.x,-d.z); float cl=vn(vec2(az*4.,h*12.))*0.6+vn(vec2(az*11.,h*36.))*0.4; float band=smoothstep(0.05,0.18,h)*(1.-smoothstep(0.5,0.7,h)); float m=smoothstep(0.56,0.64,cl)*band;'+
   'c=mix(c,vec3(1.0,0.97,0.9),m*0.9); float e=smoothstep(0.555,0.565,cl)-smoothstep(0.575,0.59,cl); c=mix(c,c*0.62,e*band*0.7); gl_FragColor=vec4(c,1.); }' });
const sky=new THREE.Mesh(new THREE.SphereGeometry(300,48,24),skyMat); sky.layers.set(1); sky.frustumCulled=false; scene.add(sky);

// ---------- textures ----------
const grassTex=ctex(1024,1024,(g,w,h)=>{ g.fillStyle='#90ad5a'; g.fillRect(0,0,w,h);
  for(let i=0;i<16000;i++){ const t=rnd(); g.strokeStyle='rgba('+(70+t*70|0)+','+(108+t*62|0)+','+(40+t*30|0)+',0.55)'; g.lineWidth=1.5+rnd()*1.5; const x=rnd()*w,y=rnd()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x+rnd()*4-2,y-5-rnd()*7); g.stroke(); }
  for(let i=0;i<40;i++){ g.fillStyle='rgba(60,80,30,0.16)'; g.beginPath(); g.ellipse(rnd()*w,rnd()*h,40+rnd()*90,20+rnd()*40,rnd()*3,0,7); g.fill(); }
  for(let i=0;i<120;i++){ g.fillStyle=['#f4f0e0','#f3c13a','#d8352a'][i%3]; g.beginPath(); g.arc(rnd()*w,rnd()*h,2.5,0,7); g.fill(); } },[14,14]);
const pathTex=ctex(1024,256,(g,w,h)=>{ g.fillStyle='#c9a978'; g.fillRect(0,0,w,h); for(let i=0;i<3000;i++){ const v=150+rnd()*70; g.fillStyle='rgba('+v+','+(v*0.82|0)+','+(v*0.6|0)+',0.5)'; g.beginPath(); g.arc(rnd()*w,rnd()*h,1+rnd()*3,0,7); g.fill(); }
  g.strokeStyle='rgba(90,60,30,0.35)'; g.lineWidth=3; for(let i=0;i<6;i++){ g.beginPath(); const y=rnd()*h; g.moveTo(0,y); g.bezierCurveTo(w*0.3,y+20,w*0.6,y-20,w,y+rnd()*10); g.stroke(); } },[4,1]);
const plankTex=ctex(256,512,(g,w,h)=>{ g.fillStyle='#b88a5a'; g.fillRect(0,0,w,h); for(let i=0;i<30;i++){ g.strokeStyle='rgba(80,50,25,'+(0.2+rnd()*0.3)+')'; g.lineWidth=1+rnd()*2; g.beginPath(); const x=rnd()*w; g.moveTo(x,0); g.bezierCurveTo(x+rnd()*12-6,h*0.3,x-rnd()*12+6,h*0.7,x,h); g.stroke(); }
  g.fillStyle='rgba(60,35,20,0.6)'; g.beginPath(); g.ellipse(w*0.4,h*0.6,8,14,0,0,7); g.fill(); });
const wallTex=ctex(512,512,(g,w,h)=>{ g.fillStyle='#f3ead6'; g.fillRect(0,0,w,h); for(let i=0;i<800;i++){ g.fillStyle='rgba(200,180,150,'+rnd()*0.25+')'; g.fillRect(rnd()*w,rnd()*h,4+rnd()*20,2+rnd()*6); }
  g.fillStyle='#4a6fb3'; g.fillRect(0,h-46,w,46); g.fillStyle='#2b3c66'; g.fillRect(0,h-50,w,5); });
const thatchTex=ctex(512,256,(g,w,h)=>{ g.fillStyle='#c59a52'; g.fillRect(0,0,w,h); for(let i=0;i<2500;i++){ const t=rnd(); g.strokeStyle='rgba('+(120+t*80|0)+','+(85+t*60|0)+','+(30+t*30|0)+',0.7)'; g.lineWidth=1+rnd()*2; const x=rnd()*w,y=rnd()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x+rnd()*6-3,y+18+rnd()*20); g.stroke(); } },[3,1]);
const barkTex=ctex(256,512,(g,w,h)=>{ g.fillStyle='#7a5638'; g.fillRect(0,0,w,h); for(let i=0;i<60;i++){ g.strokeStyle='rgba(40,25,15,'+(0.3+rnd()*0.4)+')'; g.lineWidth=2+rnd()*3; g.beginPath(); const x=rnd()*w; g.moveTo(x,0); g.bezierCurveTo(x+rnd()*20-10,h*0.3,x+rnd()*20-10,h*0.6,x+rnd()*10-5,h); g.stroke(); } },[3,1]);

// ---------- ground that recedes: yard, paths, tufts in depth ----------
const ground=new THREE.Mesh(new THREE.PlaneGeometry(120,120),toon('#ffffff',{map:grassTex})); ground.rotation.x=-Math.PI/2; add(ground,{cast:false});
const path=new THREE.Mesh(new THREE.PlaneGeometry(9,1.15),toon('#ffffff',{map:pathTex})); path.rotation.x=-Math.PI/2; path.position.set(0.3,0.003,0.1); add(path,{cast:false});
const path2=new THREE.Mesh(new THREE.PlaneGeometry(7,0.9),toon('#ffffff',{map:pathTex})); path2.rotation.x=-Math.PI/2; path2.rotation.z=-1.0; path2.position.set(-1.3,0.002,-2.3); add(path2,{cast:false});
const tuftMat=[toon('#6f9d3f'),toon('#5b8a33'),toon('#7fae4a')];
function tuft(x,z,s=1){ const g=new THREE.Group(); const n=4+((x*7+z*3)|0)%3; for(let k=0;k<n;k++){ const c=new THREE.Mesh(new THREE.ConeGeometry(0.02*s,(0.13+0.07*rnd())*s,4),tuftMat[k%3]); c.position.set((k-n/2)*0.028*s,0.065*s,(rnd()-0.5)*0.04*s); c.rotation.z=(k-n/2)*0.25; c.rotation.x=(rnd()-0.5)*0.4; g.add(c); } g.position.set(x,0,z); g.rotation.y=rnd()*3; return add(g,{cast:false}); }
for(let i=0;i<190;i++){ const x=-6+rnd()*12, z=2.8-rnd()*12; if(Math.abs(z-0.1)<0.62&&x>-2&&x<2.5) continue; tuft(x,z,0.8+rnd()*0.7); }
// little flowers in the grass
for(let i=0;i<60;i++){ const x=-4+rnd()*8, z=2.4-rnd()*7; if(Math.abs(z-0.1)<0.6) continue; const f=new THREE.Mesh(new THREE.SphereGeometry(0.025,6,4),toon(['#f4f0e0','#f3c13a','#d8352a','#a77fd8'][i%4])); f.position.set(x,0.09,z); add(f,{cast:false}); const st=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.09,4),tuftMat[0]); st.position.set(x,0.045,z); add(st,{cast:false}); }

// ---------- picket fence running diagonally into depth ----------
const pk=toon('#ffffff',{map:plankTex});
function fenceRun(a,b,n){ const g=new THREE.Group(); const dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz), ang=Math.atan2(-dz,dx);
  for(let i=0;i<n;i++){ const t=i/(n-1); const h=0.9+0.07*Math.sin(i*1.7); const s=new THREE.Shape(); s.moveTo(-0.065,0); s.lineTo(0.065,0); s.lineTo(0.065,h); s.lineTo(0,h+0.09); s.lineTo(-0.065,h); s.closePath();
    const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:0.03,bevelEnabled:false}),pk); m.position.set(a[0]+dx*t,0,a[1]+dz*t); m.rotation.y=ang; m.rotation.z=0.035*Math.sin(i*2.3); g.add(m); }
  for(const y of [0.28,0.7]){ const r=new THREE.Mesh(new THREE.BoxGeometry(L,0.07,0.035),pk); r.position.set((a[0]+b[0])/2,y,(a[1]+b[1])/2); r.rotation.y=ang; r.translateZ(-0.03); g.add(r); }
  return add(g); }
fenceRun([-4.2,-0.9],[-0.6,-3.6],13); fenceRun([-0.6,-3.6],[4.8,-5.2],17);
// ---------- white hata: visible front + side wall, roof volume ----------
const hata=new THREE.Group();
const body=new THREE.Mesh(new THREE.BoxGeometry(3.0,1.85,2.1),toon('#ffffff',{map:wallTex})); body.position.set(0,0.925,0); hata.add(body);
const roofS=new THREE.Shape(); roofS.moveTo(-1.85,0); roofS.lineTo(1.85,0); roofS.lineTo(0.9,1.25); roofS.lineTo(-0.9,1.25); roofS.closePath();
const roofG=new THREE.ExtrudeGeometry(roofS,{depth:2.6,bevelEnabled:true,bevelThickness:0.08,bevelSize:0.08,bevelSegments:2}); roofG.translate(0,0,-1.3);
const roof=new THREE.Mesh(roofG,toon('#ffffff',{map:thatchTex})); roof.position.set(0,1.85,0); hata.add(roof);
const ridge=new THREE.Mesh(new THREE.BoxGeometry(1.9,0.12,2.9),toon('#9a7038')); ridge.position.set(0,3.12,0); hata.add(ridge);
for(const [x,z,ry] of [[-0.7,1.06,0],[0.7,1.06,0],[1.51,0.3,Math.PI/2]]){ const fr=new THREE.Mesh(new THREE.BoxGeometry(0.66,0.66,0.04),toon('#3d5e9e')); const wn=new THREE.Mesh(new THREE.BoxGeometry(0.52,0.52,0.05),toon('#7fa3d8'));
  const gp=new THREE.Group(); gp.add(fr); wn.position.z=0.01; gp.add(wn); const s1=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.62,0.04),toon('#d2463a')); s1.position.set(-0.45,0,0.02); gp.add(s1); const s2=s1.clone(); s2.position.x=0.45; gp.add(s2);
  gp.position.set(x,1.1,z); gp.rotation.y=ry; hata.add(gp); }
const door=new THREE.Mesh(new THREE.BoxGeometry(0.06,1.3,0.65),toon('#8a5a32')); door.position.set(1.52,0.65,-0.55); hata.add(door);
hata.position.set(-2.9,0,-4.4); hata.rotation.y=0.75; add(hata);
// ---------- background: hills, village, orchard rows (fade in haze) ----------
const hillMat=[toon('#88a85a'),toon('#7c9c56'),toon('#9bb46a')];
for(let i=0;i<7;i++){ const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),hillMat[i%3]); m.scale.set(9+i*2,2.2+(i%3),5); m.position.set(-24+i*8.5,-0.6,-26-(i%3)*7); add(m,{cast:false}); }
function lollipop(x,z,s,col){ const g=new THREE.Group(); const t=new THREE.Mesh(new THREE.CylinderGeometry(0.07*s,0.11*s,1.2*s,7),toon('#6e4e34')); t.position.y=0.6*s; g.add(t);
  for(let k=0;k<3;k++){ const b=new THREE.Mesh(new THREE.IcosahedronGeometry((0.55-k*0.1)*s,1),toon(col)); b.position.set((k-1)*0.3*s,(1.45+k*0.25)*s,(k%2-0.5)*0.3*s); g.add(b); } g.position.set(x,0,z); return add(g); }
for(let i=0;i<16;i++){ const z=-6-rnd()*14, x=-10+rnd()*20; if(x>1.5&&x<5&&z>-7) continue; lollipop(x,z,0.9+rnd()*0.8,['#5f9a3e','#4f8a35','#6aa544'][i%3]); }
for(let i=0;i<7;i++){ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.1,1.2),toon('#f1e6cf')); b.position.y=0.55; g.add(b); const r=new THREE.Mesh(new THREE.ConeGeometry(1.25,0.9,4),toon('#b98d4a')); r.rotation.y=Math.PI/4; r.scale.set(1,1,0.75); r.position.y=1.55; g.add(r);
  g.position.set(-12+i*3.8,0,-16-(i%2)*3); g.rotation.y=rnd()*0.8-0.4; add(g); }
const church=new THREE.Group(); const cb=new THREE.Mesh(new THREE.CylinderGeometry(0.9,0.9,2.4,8),toon('#f4efe2')); cb.position.y=1.2; church.add(cb); const dome=new THREE.Mesh(new THREE.SphereGeometry(0.7,16,10),toon('#3e7bc4')); dome.scale.set(1,1.3,1); dome.position.y=2.9; church.add(dome); church.position.set(-6,0,-20); add(church);
// ---------- characters + story (needed first: props derive from the rigs) ----------
const A=new InkMan(SPEC_A), Bm=new InkMan(SPEC_B);
const cardA=makeCard(THREE,A,CARD_W,CARD_H), cardB=makeCard(THREE,Bm,CARD_W,CARD_H); scene.add(cardA); scene.add(cardB); L0.push(cardA,cardB);
const S=buildStory(A.prop,A.spec.motion,Bm.prop,Bm.spec.motion); const B=S.B;
// ---------- camera: [tx,ty,tz, azimuth°, elevation°, distance, fov] ; az>0 = camera on the right-front (actors seen 3/4) ----------
const camK=[
  [0,[-0.95,0.72,0,40,3,3.5,42]],[88,[0.05,0.75,0,34,2,3.4,42]],
  [100,[0.12,0.95,0,34,-9,3.05,42]],[124,[0.12,1.02,0,38,-11,3.0,42]],[200,[0.12,1.05,0,32,-12,2.95,42]],[256,[0.14,1.05,0,28,-12,2.9,42]],
  [276,[0.3,0.82,0,30,0,3.2,42]],[328,[0.4,0.8,0,34,2,3.25,42]],[350,[0.78,0.72,0,24,3,3.95,42]],[416,[0.78,0.72,0,32,3,3.95,42]],
  [432,[0.22,1.05,0,34,-10,3.1,42]],[476,[0.28,1.18,0,38,-14,3.2,42]],[500,[0.72,0.78,0,20,1,3.85,42]],[556,[0.75,0.76,0,28,2,3.85,42]],
  [600,[1.0,0.72,0,34,3,3.6,42]],[660,[0.62,0.76,0,26,2,3.5,42]],[684,[0.55,0.8,0,20,0,3.35,42]],
  [697,[0.56,0.95,0,24,-16,3.3,46]],[712,[0.58,0.95,0,28,-17,3.3,46]],[724,[0.62,0.84,0,20,-5,3.65,42]],[752,[0.62,0.84,0,16,-5,3.65,42]],
  [772,[0.6,0.86,0,24,-4,3.55,42]],[806,[0.62,0.88,0,20,-6,3.55,42]],[840,[0.62,0.92,0,26,-10,3.4,42]],[900,[0.62,0.92,0,34,-11,3.3,42]]];
const camT=track(camK);
const yawCard=f=>THREE.MathUtils.degToRad(camT(f)[3])*0.6;
const RA=f=>rig(S.aPose(f),A.prop);
const RB=f=>{ const b=S.bPose(f); return {F:b.F,R:rig(b.p,Bm.prop),p:b.p}; };
const ZA=0.0, ZB=0.04;
// local card point -> world (same transform as the card mesh: position F*cx, scale.x=F, rotation.y=psi)
function cardW(who,f,p){ const psi=yawCard(f); let F,cx,Zc; if(who==='A'){ F=1; cx=RA(f).hip[0]; Zc=ZA; } else { const r=RB(f); F=r.F; cx=r.R.hip[0]; Zc=ZB; }
  const d=p[0]-cx; return [F*cx+F*d*Math.cos(psi), p[1], Zc-F*d*Math.sin(psi)]; }
const nrm=f=>{ const psi=yawCard(f); return [Math.sin(psi),0,Math.cos(psi)]; };
const headTop=(R,P)=>[R.head[0]+R.hup[0]*P.HR, R.head[1]+R.hup[1]*P.HR];
const G=9.8/900;
const APPLE_Y=1.86;
const bonkW=cardW('A',B.bonk,headTop(RA(B.bonk),A.prop)); const AX=bonkW[0], AZ=bonkW[2]-0.02;
const tFall=Math.sqrt(2*(APPLE_Y-0.08-bonkW[1])/G); const fallStart=B.bonk-tFall;
const catchW=cardW('B',B.catchB,RB(B.catchB).R.handR); const bounceT=B.catchB-B.bonk;
const bvy=(catchW[1]+0.06-(bonkW[1]+0.08)+0.5*G*bounceT*bounceT)/bounceT;
const relW=cardW('A',B.throwRel,RA(B.throwRel).handL); const CAPSTICK=[AX+0.32,2.02,AZ-0.12];
const capLandW=cardW('A',B.capLand,headTop(RA(B.capLand),A.prop));
const a2c=RA(B.apple2Catch); const A2T=cardW('A',B.apple2Catch,[a2c.handL[0],a2c.handL[1]+0.075]); const A2Y=2.02; const t2=Math.sqrt(2*(A2Y-A2T[1])/G); const a2Start=B.apple2Catch-t2;
const pokeB=RB(B.poke); const pokeTip=cardW('B',B.poke,[pokeB.R.handL[0]+0.06,0.04]);

// ---------- apple tree: round trunk, 3D limbs, canopy seen from below, a root reaching out to where the cane taps ----------
const tree=new THREE.Group(); const bark=toon('#ffffff',{map:barkTex});
function limb(a,b,r0,r1,seg=8){ const P0=new THREE.Vector3(...a), P1=new THREE.Vector3(...b); const L=P0.distanceTo(P1); const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,L,seg),bark);
  m.position.copy(P0).add(P1).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),P1.clone().sub(P0).normalize()); return m; }
const T0=[TREE.x,0,TREE.z];
tree.add(limb([TREE.x,0,TREE.z],[TREE.x-0.03,1.2,TREE.z],0.15,0.11,14)); tree.add(limb([TREE.x-0.03,1.2,TREE.z],[TREE.x+0.02,1.75,TREE.z-0.05],0.11,0.085,12));
const flare=new THREE.Mesh(new THREE.ConeGeometry(0.26,0.22,14),bark); flare.position.set(TREE.x,0.11,TREE.z); tree.add(flare);
// root to the tap point (granny's cane tip)
const rootEnd=[pokeTip[0]+0.04,0.035,pokeTip[2]]; tree.add(limb([TREE.x,0.06,TREE.z],[ (TREE.x+rootEnd[0])/2,0.07,(TREE.z+rootEnd[2])/2 ],0.075,0.055)); tree.add(limb([ (TREE.x+rootEnd[0])/2,0.07,(TREE.z+rootEnd[2])/2 ],rootEnd,0.055,0.03));
for(const [dx,dz] of [[-0.25,-0.18],[0.2,-0.25],[0.28,0.05]]) tree.add(limb([TREE.x,0.06,TREE.z],[TREE.x+dx,0.02,TREE.z+dz],0.06,0.02));
const canopy=new THREE.Group(); canopy.position.set(TREE.x,1.6,TREE.z); tree.add(canopy);
const cl=(p)=>[p[0]-TREE.x,p[1]-1.6,p[2]-TREE.z];
// branch to the apple
const twig=[AX,APPLE_Y+0.34,AZ];
canopy.add(limb(cl([TREE.x,1.6,TREE.z]),cl([ (TREE.x+AX)/2+0.05,2.0,(TREE.z+AZ)/2 ]),0.07,0.05)); canopy.add(limb(cl([ (TREE.x+AX)/2+0.05,2.0,(TREE.z+AZ)/2 ]),cl([AX-0.08,APPLE_Y+0.38,AZ]),0.05,0.025));
canopy.add(limb(cl([ (TREE.x+AX)/2+0.05,2.0,(TREE.z+AZ)/2 ]),cl([CAPSTICK[0]+0.1,CAPSTICK[1]+0.02,CAPSTICK[2]]),0.035,0.018));
canopy.add(limb([0,0.1,0],[0.55,0.6,-0.35],0.07,0.035)); canopy.add(limb([0,0.15,0],[-0.3,0.7,-0.6],0.07,0.035)); canopy.add(limb([0,0.1,0],[0.25,0.55,0.35],0.06,0.03));
const leafCols=['#5f9a3e','#4f8a35','#77b04a','#3f7a2e','#6aa544'];
// blobs in canopy-local coords, kept clear of the apple (x≈AX, y≈1.86, z≈0)
const blobs=[[-0.75,0.75,-0.45,0.5],[-0.05,0.95,-0.55,0.6],[0.65,0.75,-0.35,0.5],[1.05,0.55,-0.8,0.4],[-1.05,0.45,-0.85,0.38],[0.25,0.75,0.25,0.42],[-0.35,1.15,-0.95,0.5],[0.55,1.15,-0.95,0.48],
  [0.2,0.5,-1.1,0.42],[-0.55,0.55,0.15,0.34],[0.9,0.45,0.15,0.34]];
blobs.forEach(([x,y,z,r],i)=>{ const wx=x+TREE.x, wz=z+TREE.z, wy=y+1.6; const dA=Math.hypot(wx-AX,(wz-AZ)*1.4), dy=wy-r*0.85-(APPLE_Y+0.1); if(dA<r+0.12&&dy<0.05) return;
  const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),toon(leafCols[i%5])); m.position.set(x,y,z); m.scale.set(1.15,0.82,1.0); canopy.add(m); });
add(tree);
// ---------- apples, stalk, cap prop ----------
function makeApple(s=1){ const g=new THREE.Group(); const body=new THREE.Mesh(new THREE.SphereGeometry(0.085*s,20,14),toon('#d8352a')); body.scale.set(1,0.92,1); g.add(body);
  const hi=new THREE.Mesh(new THREE.SphereGeometry(0.02*s,8,6),new THREE.MeshBasicMaterial({color:'#ffd9c8'})); hi.position.set(-0.035*s,0.035*s,0.07*s); g.add(hi);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(0.006*s,0.008*s,0.05*s,5),toon('#5a3a1a')); stem.position.y=0.095*s; stem.rotation.z=0.2; g.add(stem);
  const lf=new THREE.Mesh(new THREE.SphereGeometry(0.03*s,8,4),toon('#5f9a3e')); lf.scale.set(1.4,0.3,0.7); lf.position.set(0.03*s,0.105*s,0); lf.rotation.z=0.5; g.add(lf);
  const bite=new THREE.Mesh(new THREE.CircleGeometry(0.045*s,14),toon('#fbefd2')); bite.position.set(0.04*s,0.0,0.065*s); bite.rotation.y=0.55; bite.visible=false; g.add(bite); g.userData.bite=bite; return g; }
const apple1=makeApple(1.0); add(apple1); const apple2=makeApple(0.9); add(apple2);
const string1=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,1,5),toon('#5a3a1a')); add(string1);
function makeCap(col,dark){ const g=new THREE.Group(); const dome=new THREE.Mesh(new THREE.SphereGeometry(0.16,20,10,0,Math.PI*2,0,Math.PI/2),toon(col)); dome.scale.set(1,0.75,1); g.add(dome);
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,0.018,20,1,false,-Math.PI/2.6,Math.PI/1.3),toon(dark)); brim.position.set(0.12,0.005,0); brim.scale.set(1.25,1,0.85); g.add(brim);
  const btn=new THREE.Mesh(new THREE.SphereGeometry(0.02,8,6),toon(dark)); btn.position.y=0.12; g.add(btn); return g; }
const capA=(SPEC_A.accessories||[{type:'cap',color:'#e8a12a',dark:'#b86d17'}]).find(a=>a.type==='cap');
const capProp=makeCap(capA?capA.color:'#e8a12a',capA?(capA.dark||'#b86d17'):'#b86d17'); add(capProp); capProp.visible=false;
// ---------- bench, props, foreground framing ----------
const bench=new THREE.Group(); const bw=toon('#ffffff',{map:plankTex});
const seat=new THREE.Mesh(new THREE.BoxGeometry(1.05,0.05,0.34),bw); seat.position.set(0,BENCH.seat,0); bench.add(seat);
const back=new THREE.Mesh(new THREE.BoxGeometry(1.05,0.2,0.04),bw); back.position.set(0,BENCH.seat+0.32,-0.16); back.rotation.x=-0.12; bench.add(back);
for(const x of [-0.44,0.44]){ for(const z of [-0.13,0.13]){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.05,BENCH.seat,0.05),bw); l.position.set(x,BENCH.seat/2,z); bench.add(l); } const p=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.36,0.05),bw); p.position.set(x,BENCH.seat+0.18,-0.16); bench.add(p); }
bench.position.set(BENCH.x+0.05,0,-0.27); add(bench);
const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.1,0.22,14),toon('#c4653b')); pot.position.set(2.15,0.11,-0.45); add(pot);
const potF=new THREE.Mesh(new THREE.IcosahedronGeometry(0.16,1),toon('#d8352a')); potF.position.set(2.15,0.32,-0.45); potF.scale.set(1,0.7,1); add(potF);
const bucket=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.12,0.28,16,1,true),toon('#9aa3ad',{side:THREE.DoubleSide})); bucket.position.set(-0.75,0.14,-0.9); add(bucket);
const water=new THREE.Mesh(new THREE.CircleGeometry(0.14,16),toon('#6f9fd0')); water.rotation.x=-Math.PI/2; water.position.set(-0.75,0.24,-0.9); add(water,{cast:false});
const crate=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.3,0.32),toon('#ffffff',{map:plankTex})); crate.position.set(1.15,0.15,-1.25); crate.rotation.y=0.4; add(crate);
for(let i=0;i<6;i++){ const a=makeApple(0.8); a.position.set(1.15+(i%3-1)*0.11,0.33,-1.25+((i/3)|0)*0.1-0.05); a.rotation.y=i; add(a); }
function sunflower(x,z,h,ry=0){ const g=new THREE.Group(); const st=new THREE.Mesh(new THREE.CylinderGeometry(0.016,0.022,h,6),toon('#5d8a34')); st.position.y=h/2; g.add(st);
  for(let k=0;k<3;k++){ const lf=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,4),toon('#5d8a34')); lf.scale.set(1.2,0.15,0.6); lf.position.set((k%2?1:-1)*0.09,h*(0.35+k*0.15),0); lf.rotation.z=(k%2?-1:1)*0.5; g.add(lf); }
  const hd=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,0.045,16),toon('#5a3a1a')); hd.rotation.x=Math.PI/2-0.35; hd.position.set(0,h,0.03); g.add(hd);
  for(let k=0;k<12;k++){ const p=new THREE.Mesh(new THREE.SphereGeometry(0.06,6,4),toon('#f3c13a')); p.scale.set(1,0.35,0.5); const a=k/12*Math.PI*2; p.position.set(Math.cos(a)*0.16,h+Math.sin(a)*0.15,0.03+Math.sin(a)*0.05); p.rotation.z=a; g.add(p); }
  g.position.set(x,0,z); g.rotation.y=ry; return add(g); }
for(let i=0;i<6;i++) sunflower(-2.6+i*0.4,-1.7-i*0.35,1.3+0.1*(i%3),0.5);
// foreground framing: sunflowers + tall grass near the lens on both sides
for(let i=0;i<40;i++){ const x=-2.2+rnd()*4.8, z=0.75+rnd()*1.4; tuft(x,z,1.0+rnd()*0.6); }
for(let i=0;i<4;i++) sunflower(2.6+i*0.45,-1.2-i*0.5,1.35+0.1*(i%2),-0.5);
// falling leaves
const leaves=[]; const leafMat=toon('#6aa544',{side:THREE.DoubleSide}); for(let i=0;i<18;i++){ const m=new THREE.Mesh(new THREE.CircleGeometry(0.035,5),leafMat); m.scale.set(1.4,0.7,1); m.visible=false; add(m,{cast:false}); leaves.push(m); }
// contact shadows
const cTex=ctex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(30,25,15,0.75)'); gr.addColorStop(0.5,'rgba(30,25,15,0.32)'); gr.addColorStop(1,'rgba(30,25,15,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const decals=[0,1,2,3,4].map(()=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:cTex,transparent:true,depthWrite:false,fog:false})); m.rotation.x=-Math.PI/2; m.layers.set(1); scene.add(m); return m; });
const capOrig=A.spec.accessories.slice(); const hasCap=!!capA;
// ---------- prop choreography ----------
function swing(f){ let s=0; const hit=(f0,a,k=0.12)=>{ if(f>=f0) s+=a*Math.exp(-(f-f0)*k*0.35)*Math.sin((f-f0)*k*2.2); };
  hit(139,0.06); hit(184,0.08); hit(240,0.14); hit(B.kick,0.35,0.1); hit(B.poke,0.2,0.14); return s; }
function treeShake(f){ let s=0; const hit=(f0,a)=>{ if(f>=f0) s+=a*Math.exp(-(f-f0)*0.08)*Math.sin((f-f0)*0.9); }; hit(B.kick,0.035); hit(B.poke,0.016); return s; }
function apple1At(f){ const top=[AX,APPLE_Y+0.32];
  if(f<fallStart){ const a=swing(f); return {p:[top[0]+Math.sin(a)*0.32,top[1]-Math.cos(a)*0.32,AZ],rot:a,str:true}; }
  if(f<B.bonk){ const t=f-fallStart; return {p:[AX,APPLE_Y-0.5*G*t*t,AZ],rot:0}; }
  if(f<B.catchB){ const t=f-B.bonk, u=t/bounceT; return {p:[lerp(AX,catchW[0],u),bonkW[1]+0.08+bvy*t-0.5*G*t*t,lerp(AZ,catchW[2]+0.05,u)],rot:t*0.5}; }
  const h=cardW('B',f,RB(f).R.handR), n=nrm(f); return {p:[h[0]+n[0]*0.06,h[1]+0.06,h[2]+n[2]*0.06],rot:0}; }
function capAt(f){ if(!hasCap||f<438||f>=B.capLand) return null;
  if(f<B.throwRel){ const h=cardW('A',f,RA(f).handL); return {p:[h[0],h[1]+0.04,h[2]+0.03],rot:-0.3+(f>446?-(f-446)*0.15:0)}; }
  if(f<B.capStick){ const T=B.capStick-B.throwRel, tt=f-B.throwRel, p0=[relW[0],relW[1]+0.04,relW[2]]; const vy0=(CAPSTICK[1]-p0[1]+0.5*G*T*T)/T;
    return {p:[lerp(p0[0],CAPSTICK[0],tt/T),p0[1]+vy0*tt-0.5*G*tt*tt,lerp(p0[2],CAPSTICK[2],tt/T)],rot:tt*0.7}; }
  const fall0=B.capLand-12; if(f<fall0){ const w=(f>=B.poke?0.25*Math.exp(-(f-B.poke)*0.06)*Math.sin((f-B.poke)*0.7):0)+0.18*Math.exp(-(f-B.capStick)*0.12)*Math.sin((f-B.capStick)*0.9); return {p:CAPSTICK,rot:2.8+w}; }
  const tt=f-fall0, T=12; const vy0=(capLandW[1]-CAPSTICK[1]+0.5*G*T*T)/T; return {p:[lerp(CAPSTICK[0],capLandW[0],tt/T),CAPSTICK[1]+vy0*tt-0.5*G*tt*tt,lerp(CAPSTICK[2],capLandW[2],tt/T)],rot:lerp(2.8,-0.1,easeIO(tt/T))}; }
function apple2At(f){ if(f<a2Start-2) return null; if(f<B.apple2Catch){ const t=Math.max(0,f-a2Start); return {p:[A2T[0],A2Y-0.5*G*t*t,A2T[2]]}; }
  const R=RA(f), h=cardW('A',f,[R.handL[0]-0.01,R.handL[1]+0.075]), n=nrm(f); return {p:[h[0]+n[0]*0.04,h[1],h[2]+n[2]*0.04]}; }
// ---------- post ----------
const POST=makePost(THREE,renderer,camera,W,H); POST.mat.uniforms.ink.value=new THREE.Color('#2a1d1a');
window.META={total:TOTAL,keys:S.KEYF,C:0,beats:B,fallStart,a2Start};
const tmpV=new THREE.Vector3();
window.renderFrame=async function(f,hero){
  const c=camT(f); const az=THREE.MathUtils.degToRad(c[3]), el=THREE.MathUtils.degToRad(c[4]); const d=hero?c[5]*0.8:c[5];
  camera.fov=c[6]; camera.updateProjectionMatrix();
  camera.position.set(c[0]+d*Math.sin(az)*Math.cos(el), c[1]+d*Math.sin(el), c[2]+d*Math.cos(az)*Math.cos(el)); camera.lookAt(c[0],c[1],c[2]); camera.updateMatrixWorld();
  sun.position.set(c[0]+sunDir.x*20,sunDir.y*20,sunDir.z*20); sun.target.position.set(c[0],0,0); sun.target.updateMatrixWorld();
  const psi=yawCard(f);
  const sk=treeShake(f); canopy.rotation.z=sk; canopy.rotation.x=sk*0.5;
  leaves.forEach((m,i)=>{ const f0=(i<11?B.kick+2:B.poke+2)+(i%5)*3; const t=f-f0; if(t<0||t>70){ m.visible=false; return; } m.visible=true; const r=mulberry(i*31+7); const x0=TREE.x-0.9+r()*1.8, y0=1.9+r()*0.6;
    m.position.set(x0+Math.sin(t*0.12+i)*0.12+t*0.004, Math.max(0.01,y0-t*0.03), TREE.z-0.4+r()*0.9); m.rotation.set(t*0.1+i,t*0.07,t*0.13); });
  const a1=apple1At(f); apple1.position.set(...a1.p); apple1.rotation.set(0,psi,a1.rot); apple1.userData.bite.visible=f>=B.bite;
  if(a1.str){ const top=[AX,APPLE_Y+0.32]; string1.visible=true; const L=Math.hypot(top[0]-a1.p[0],top[1]-a1.p[1]-0.09); string1.position.set((top[0]+a1.p[0])/2,(top[1]+a1.p[1]+0.09)/2,AZ); string1.scale.set(1,L,1); string1.rotation.z=-Math.atan2(top[0]-a1.p[0],top[1]-a1.p[1]); }
  else string1.visible=false;
  const cp=capAt(f); capProp.visible=!!cp; if(cp){ capProp.position.set(...cp.p); capProp.rotation.set(0,psi,cp.rot); }
  if(hasCap) A.spec.accessories=(f>=438&&f<B.capLand)?capOrig.filter(a=>a.type!=='cap'):capOrig;
  const a2=apple2At(f); apple2.visible=!!a2; if(a2) apple2.position.set(...a2.p);
  // A
  const pa=S.aPose(f), Ra=rig(pa,A.prop), ea=S.aEmo(f); const Rpa=f>0?RA(f-1):null, Rppa=f>1?RA(f-2):null;
  const fxA={speed:0,ghost:0,bang:0,slam:null,slamP:[0,0],catch:null,catchP:[0,0],sparkle:0,sparkleP:[0,0],dust:[]};
  fxA.ghost=Math.max(sstep(226,229,f)*(1-sstep(236,240,f)), sstep(326,329,f)*(1-sstep(333,336,f)), sstep(450,453,f)*(1-sstep(457,460,f)));
  if(f>=B.kick&&f<B.kick+9){ fxA.slam=(f-B.kick)/9; fxA.slamP=[pa.footL[0]+0.05,pa.footL[1]+0.06]; }
  if(f>=B.bonk&&f<B.bonk+9){ fxA.catch=(f-B.bonk)/9; fxA.catchP=headTop(Ra,A.prop); }
  if(f>=B.bonk+4&&f<760){ fxA.sparkle=sstep(B.bonk+4,B.bonk+8,f)*(1-sstep(748,760,f)); fxA.sparkleP=[Ra.head[0],Ra.head[1]+0.12]; }
  if(f>=B.apple2Catch+10){ fxA.sparkle=Math.max(fxA.sparkle,sstep(B.apple2Catch+10,B.apple2Catch+16,f)); fxA.sparkleP=[Ra.handL[0]+0.14,Ra.handL[1]+0.12]; }
  for(const s0 of [271,283,252,150,196]){ for(let i=0;i<3;i++){ const t=(f-s0-i*2)/12; if(t<0||t>1) continue; fxA.dust.push({p:[Ra.hip[0]+(i-1)*0.16*(1+t),0.03+t*0.08],r:0.025+t*0.04,i:i+s0,a:1-t}); } }
  A.draw(f,Ra,Rpa,Rppa,ea.w,ea.blink,fxA,Ra.hip[0]); cardA.userData.tex.needsUpdate=true; cardA.position.set(Ra.hip[0],Y0+CARD_H/2,ZA); cardA.scale.x=1; cardA.rotation.y=psi;
  // B
  const rb=RB(f), eb=S.bEmo(f), F=rb.F; const Rpb=f>0?RB(f-1):null, Rppb=f>1?RB(f-2):null;
  const fxB={speed:0,ghost:0,bang:0,slam:null,slamP:[0,0],catch:null,catchP:[0,0],sparkle:0,sparkleP:[0,0],dust:[]};
  if(f>=B.poke&&f<B.poke+9){ fxB.slam=(f-B.poke)/9; fxB.slamP=[rb.R.handL[0]+0.06,0.06]; }
  if(f>=B.catchB&&f<B.catchB+8){ fxB.catch=(f-B.catchB)/8; fxB.catchP=rb.R.handR; }
  for(const bt of [B.bite,884]) if(f>=bt&&f<bt+10){ for(let i=0;i<4;i++){ const t=(f-bt)/10; fxB.dust.push({p:[rb.R.head[0]+0.2+i*0.03,rb.R.head[1]-0.05+t*0.1*(i%2?1:-0.5)],r:0.012+0.008*i,i:900+i,a:1-t}); } }
  Bm.draw(f,rb.R,(Rpb&&Rpb.F===F)?Rpb.R:null,(Rppb&&Rppb.F===F)?Rppb.R:null,eb.w,eb.blink,fxB,rb.R.hip[0]); cardB.userData.tex.needsUpdate=true;
  cardB.position.set(F*rb.R.hip[0],Y0+CARD_H/2,ZB); cardB.scale.x=F; cardB.rotation.y=psi;
  // contact shadows (through the card transform)
  const feet=[['A',pa.footL],['A',pa.footR],['B',rb.p.footL],['B',rb.p.footR]];
  feet.forEach(([w,ft],i)=>{ const k=clamp(1-ft[1]/0.25,0,1); const p=cardW(w,f,[ft[0]+0.02,0]); decals[i].position.set(p[0],0.006,p[2]); decals[i].rotation.z=-psi; decals[i].scale.set(0.26*k+0.01,0.12*k+0.01,1); decals[i].material.opacity=k; });
  const sitK=clamp(1-(rb.R.hip[1]-0.33)/0.1,0,1); const sp=cardW('B',f,[rb.R.hip[0]+0.05,0]); decals[4].position.set(sp[0],0.006,sp[2]); decals[4].scale.set(0.5*sitK+0.01,0.18*sitK+0.01,1); decals[4].material.opacity=sitK*0.6;
  POST.render(scene,L0,f);
  return true;
};
window.READY=true;
