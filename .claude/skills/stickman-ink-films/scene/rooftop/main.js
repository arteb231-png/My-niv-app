// scene/rooftop/main.js — rooftop-at-dusk world, vase physics, the v4 beat. Any character spec can play it (?spec=specs/x.json)
import * as THREE from 'three';
import { rig, clamp, lerp, sstep, easeIO, track } from '../../rig/anim.js';
import { buildTimeline } from './beat.js';
import { InkMan, CARD_W, CARD_H, Y0 } from '../../rig/character.js';
import { makePost, loadSpecFromURL } from '../../engine/engine.js';
const SPEC=await loadSpecFromURL();

const W=1080, H=1920;
const renderer=new THREE.WebGLRenderer({antialias:false, preserveDrawingBuffer:true});
renderer.setPixelRatio(1); renderer.setSize(W,H); document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(50, W/H, 0.1, 400);
scene.fog=new THREE.Fog(new THREE.Color('#c99aa6'), 14, 120);

function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const rnd=mulberry(1234);
function ctex(w,h,draw,rep=[1,1],srgb=true){ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); draw(g,w,h);
  const t=new THREE.CanvasTexture(c); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep[0],rep[1]); t.anisotropy=8; return t; }
const grad=new THREE.DataTexture(new Uint8Array([70,70,70,255,150,150,150,255,255,255,255,255]),3,1); grad.minFilter=grad.magFilter=THREE.NearestFilter; grad.needsUpdate=true;
const toon=(color,o={})=>new THREE.MeshToonMaterial({color,gradientMap:grad,...o});

// ---------- lights ----------
const sunDir=new THREE.Vector3(0.62,0.34,-0.7).normalize();
const sun=new THREE.DirectionalLight('#ffb070', 3.4); scene.add(sun); scene.add(sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.left=-6; sc.right=6; sc.top=6; sc.bottom=-6; sc.near=1; sc.far=40;
sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.02; sc.layers.enable(0);
const hemi=new THREE.HemisphereLight('#a593e0','#8a6272',2.3); scene.add(hemi);

// ---------- sky ----------
const skyMat=new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false,
  uniforms:{ sunDir:{value:sunDir}, cTop:{value:new THREE.Color('#3b3470')}, cMid:{value:new THREE.Color('#b0679a')}, cHor:{value:new THREE.Color('#ffb27a')}, sunCol:{value:new THREE.Color('#ffcf8a')} },
  vertexShader:'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
  fragmentShader:'uniform vec3 sunDir,cTop,cMid,cHor,sunCol; varying vec3 vD;'+
   'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),u.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x),u.y);}'+
   'void main(){ vec3 d=normalize(vD); float h=d.y; vec3 c=mix(cHor,cMid,smoothstep(0.0,0.22,h)); c=mix(c,cTop,smoothstep(0.2,0.65,h));'+
   'float sd=max(dot(d,sunDir),0.); c+=sunCol*(pow(sd,6.)*0.55+pow(sd,60.)*0.9);'+
   'float az=atan(d.x,-d.z); float cl=vn(vec2(az*5.,h*22.))*0.65+vn(vec2(az*13.,h*60.))*0.35; float band=smoothstep(0.06,0.12,h)*(1.-smoothstep(0.3,0.45,h));'+
   'float m=smoothstep(0.58,0.66,cl)*band; vec3 cc=mix(vec3(0.95,0.45,0.5),vec3(1.0,0.75,0.55),pow(sd,2.)); c=mix(c,cc,m*0.85);'+
   'float edge=smoothstep(0.575,0.585,cl)-smoothstep(0.595,0.61,cl); c=mix(c,c*0.55,edge*band*0.6); gl_FragColor=vec4(c,1.); }' });
const sky=new THREE.Mesh(new THREE.SphereGeometry(300,48,24),skyMat); sky.layers.set(1); sky.frustumCulled=false; scene.add(sky);

// ---------- textures ----------
const roofTex=ctex(1024,1024,(g,w,h)=>{ g.fillStyle='#9d857a'; g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){ const v=110+rnd()*60; g.fillStyle='rgba('+v+','+(v*0.88|0)+','+(v*0.85|0)+',0.35)'; g.fillRect(rnd()*w,rnd()*h,2+rnd()*3,2+rnd()*3); }
  for(let y=0;y<h;y+=256){ g.fillStyle='rgba(40,30,30,0.5)'; g.fillRect(0,y,w,6); g.fillStyle='rgba(255,230,210,0.12)'; g.fillRect(0,y+6,w,3); }
  g.fillStyle='rgba(60,50,60,0.35)'; for(let i=0;i<6;i++){ g.fillRect(rnd()*w,rnd()*h,120+rnd()*200,60+rnd()*120); } },[7,7]);
const brickTex=ctex(512,512,(g,w,h)=>{ g.fillStyle='#d2bca0'; g.fillRect(0,0,w,h); const bh=32, bw=72;
  for(let r=0;r<h/bh;r++){ for(let c=-1;c<w/bw+1;c++){ const x=c*bw+(r%2)*bw/2, y=r*bh; const t=rnd(); g.fillStyle='rgb('+(150+t*50|0)+','+(80+t*30|0)+','+(60+t*20|0)+')'; g.fillRect(x+3,y+3,bw-6,bh-6);
    g.fillStyle='rgba(0,0,0,0.12)'; g.fillRect(x+3,y+bh-8,bw-6,5); } } },[1,1]);
const woodTex=ctex(512,128,(g,w,h)=>{ g.fillStyle='#9a6a42'; g.fillRect(0,0,w,h); for(let i=0;i<40;i++){ g.strokeStyle='rgba(60,35,20,'+(0.2+rnd()*0.3)+')'; g.lineWidth=1+rnd()*2; g.beginPath(); const y=rnd()*h; g.moveTo(0,y); g.bezierCurveTo(w*0.3,y+rnd()*10-5,w*0.6,y+rnd()*10-5,w,y+rnd()*6-3); g.stroke(); } });
const vaseTex=ctex(1024,512,(g,w,h)=>{ g.fillStyle='#c4653b'; g.fillRect(0,0,w,h); g.fillStyle='#efdcb6'; g.fillRect(0,h*0.37,w,h*0.28);
  g.fillStyle='#2a1a14'; g.fillRect(0,h*0.355,w,9); g.fillRect(0,h*0.645,w,9); g.fillStyle='#8f3f22'; g.fillRect(0,h*0.8,w,h*0.04);
  g.lineWidth=4; g.strokeStyle='#2a1a14'; g.lineJoin='round';
  for(let i=0;i<8;i++){ const x=i*w/8+w/16, y=h*0.51; g.fillStyle='#2f5a2e'; for(const sg of [-1,1]){ g.beginPath(); g.ellipse(x+sg*40,y+12,16,30,sg*0.9,0,7); g.fill(); g.stroke(); }
    g.fillStyle='#b8322a'; g.beginPath(); for(let k=0;k<6;k++){ const a=k/6*Math.PI*2; g.ellipse(x+Math.cos(a)*16,y+Math.sin(a)*16,14,22,a+Math.PI/2,0,7); } g.fill(); g.stroke();
    g.fillStyle='#e9a33a'; g.beginPath(); g.arc(x,y,11,0,7); g.fill(); g.stroke(); }
  for(let i=0;i<w;i+=32){ g.fillStyle='#2a1a14'; g.beginPath(); g.moveTo(i,h*0.2-10); g.lineTo(i+10,h*0.2); g.lineTo(i,h*0.2+10); g.lineTo(i-10,h*0.2); g.fill(); }
  for(let i=16;i<w;i+=32){ g.fillStyle='#efdcb6'; g.beginPath(); g.arc(i,h*0.2,4,0,7); g.fill(); } });
function windowTex(seed,emis){ const R=mulberry(seed); return ctex(256,512,(g,w,h)=>{ g.fillStyle=emis?'#000':'#c9b3a4'; g.fillRect(0,0,w,h);
  for(let y=16;y<h-16;y+=40) for(let x=14;x<w-14;x+=36){ const lit=R()<0.32; if(emis){ if(lit){ g.fillStyle=R()<0.7?'#ffc56a':'#ffe0a8'; g.fillRect(x,y,20,26);} }
    else { g.fillStyle=lit?'#ffd38a':'#3a3450'; g.fillRect(x,y,20,26); g.fillStyle='rgba(0,0,0,0.25)'; g.fillRect(x,y+26,20,3);} } }); }
function stripeTex(cols,vys=false){ return ctex(256,256,(g,w,h)=>{ const n=cols.length; for(let i=0;i<8;i++){ g.fillStyle=cols[i%n]; g.fillRect(0,i*h/8,w,h/8);} if(vys){ g.fillStyle='#f5f0e6'; g.fillRect(0,0,w,h); g.fillStyle='#c0262d';
  for(let x=0;x<w;x+=16){ g.fillRect(x,40,8,8); g.fillRect(x+8,48,8,8); g.fillRect(x,56,8,8);} for(let y=80;y<h;y+=16){ g.fillRect(w/2-4,y,8,8);} } }); }

// ---------- world ----------
const L0=[]; // layer-0 meshes (in normal pass)
function add(m,{cast=true,recv=true,parent=scene}={}){ m.traverse(o=>{ if(o.isMesh){ o.castShadow=cast; o.receiveShadow=recv; L0.push(o);} }); parent.add(m); return m; }
function box(w,h,d,mat,x,y,z){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); return m; }
function cyl(rt,rb,h,mat,x,y,z,seg=20){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat); m.position.set(x,y,z); return m; }

const floor=new THREE.Mesh(new THREE.PlaneGeometry(30,30),toon('#ffffff',{map:roofTex})); floor.rotation.x=-Math.PI/2; add(floor,{cast:false});
// parapet
const pz=-1.7; const bt=brickTex.clone(); bt.repeat.set(14,1.0); bt.needsUpdate=true;
add(box(16,0.9,0.3,toon('#ffffff',{map:bt}),1,0.45,pz));
add(box(16.2,0.08,0.42,toon('#c9b8a6'),1,0.94,pz));
const sideBt=brickTex.clone(); sideBt.repeat.set(4,1); sideBt.needsUpdate=true;
// chimney
const ch=new THREE.Group(); ch.position.set(3.9,0,-1.1); const cbt=brickTex.clone(); cbt.repeat.set(1,3); cbt.needsUpdate=true;
ch.add(box(0.6,1.9,0.6,toon('#ffffff',{map:cbt}),0,0.95,0)); ch.add(box(0.72,0.1,0.72,toon('#b9a898'),0,1.95,0)); ch.add(cyl(0.09,0.09,0.4,toon('#7e6f6c'),0.12,2.2,0)); ch.add(cyl(0.11,0.11,0.05,toon('#5d5050'),0.12,2.42,0)); add(ch);
// water tank
const tk=new THREE.Group(); tk.position.set(-2.7,0,-0.9);
const tankMat=toon('#7d9aa8'); tk.add(cyl(0.62,0.62,1.1,tankMat,0,1.85,0,28)); const capg=new THREE.Mesh(new THREE.ConeGeometry(0.68,0.4,28),toon('#5e7480')); capg.position.y=2.6; tk.add(capg);
for(const [x,z] of [[-0.45,-0.45],[0.45,-0.45],[-0.45,0.45],[0.45,0.45]]){ tk.add(box(0.07,1.3,0.07,toon('#4b3f3e'),x,0.65,z)); }
tk.add(box(1.0,0.05,0.05,toon('#4b3f3e'),0,0.7,0.45)); tk.add(box(0.05,0.05,1.0,toon('#4b3f3e'),0.45,0.7,0));
for(let i=0;i<4;i++) tk.add(cyl(0.635,0.635,0.03,toon('#5b6f79'),0,1.4+i*0.33,0,28));
for(let i=0;i<9;i++) tk.add(box(0.36,0.025,0.025,toon('#3c3332'),0.62,0.2+i*0.27,0.25)); tk.add(box(0.025,2.4,0.025,toon('#3c3332'),0.62,1.2,0.07)); tk.add(box(0.025,2.4,0.025,toon('#3c3332'),0.62,1.2,0.43));
add(tk);
// antennas
function antenna(x,z,hgt){ const g=new THREE.Group(); g.position.set(x,0,z); const m=toon('#3a3036'); g.add(cyl(0.025,0.03,hgt,m,0,hgt/2,0,8));
  for(let i=0;i<4;i++){ const w=0.9-i*0.15; const b=box(w,0.02,0.02,m,0,hgt-0.1-i*0.22,0); g.add(b); for(let k=-2;k<=2;k++) g.add(box(0.015,0.015,0.25,m,k*w/5,hgt-0.1-i*0.22,0)); } add(g); }
antenna(-1.2,-1.45,3.4); antenna(4.5,-1.5,2.9);
// shelf (plank on cinder blocks)
const SHELF={x0:1.12,x1:2.80,y:0.62,z:-0.28};
add(box(SHELF.x1-SHELF.x0,0.05,0.3,toon('#ffffff',{map:woodTex}),(SHELF.x0+SHELF.x1)/2,SHELF.y-0.025,SHELF.z));
for(const x of [1.32,2.58]){ for(let k=0;k<3;k++) add(box(0.36,0.19,0.26,toon('#a39a92'),x,0.095+k*0.19,SHELF.z)); }
// hose
const hoseCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-2.2,0.025,-0.5),new THREE.Vector3(-1.4,0.025,-0.55),new THREE.Vector3(-0.4,0.025,-0.25),new THREE.Vector3(0.12,0.025,-0.1),
  new THREE.Vector3(0.2,0.025,0.15),new THREE.Vector3(0.05,0.025,0.7),new THREE.Vector3(-0.5,0.025,1.1),new THREE.Vector3(-1.2,0.025,1.0),new THREE.Vector3(-1.4,0.025,0.6),new THREE.Vector3(-1.0,0.025,0.45),new THREE.Vector3(-0.8,0.025,0.8)]);
add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve,200,0.026,10),toon('#3f9b4f')));
add(cyl(0.05,0.05,0.12,toon('#d8a23a'),-2.25,0.06,-0.5,10));
// foreground vent pipe
const vent=new THREE.Group(); vent.position.set(-1.35,0,1.1); vent.add(cyl(0.12,0.12,0.75,toon('#9aa3a8'),0,0.375,0)); const vc=new THREE.Mesh(new THREE.ConeGeometry(0.24,0.16,20),toon('#7f898e')); vc.position.y=0.86; vent.add(vc); vent.add(cyl(0.05,0.05,0.08,toon('#7f898e'),0,0.76,0)); add(vent);
// watering can (foreground)
const can=new THREE.Group(); can.position.set(1.55,0,0.75); can.rotation.y=0.6; can.add(cyl(0.13,0.15,0.28,toon('#5f8fb0'),0,0.14,0)); const sp=cyl(0.02,0.035,0.34,toon('#5f8fb0'),0.18,0.22,0,10); sp.rotation.z=-0.9; can.add(sp);
const hd=new THREE.Mesh(new THREE.TorusGeometry(0.1,0.015,8,20,Math.PI),toon('#4a7590')); hd.position.y=0.28; can.add(hd); add(can);
// potted plants
function plant(x,z,s,flower){ const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(s); g.add(cyl(0.2,0.15,0.32,toon('#b45a34'),0,0.16,0)); g.add(cyl(0.22,0.22,0.05,toon('#9a4a2a'),0,0.32,0));
  const lm=toon('#4f7f3a'), lm2=toon('#6a9a46'); const R=mulberry(Math.floor(x*100+z*10));
  for(let i=0;i<9;i++){ const m=new THREE.Mesh(new THREE.IcosahedronGeometry(0.12+R()*0.06,1),i%2?lm:lm2); m.position.set((R()-0.5)*0.34,0.42+R()*0.3,(R()-0.5)*0.34); g.add(m); }
  if(flower) for(let i=0;i<7;i++){ const m=new THREE.Mesh(new THREE.IcosahedronGeometry(0.045,0),toon('#e2343c')); m.position.set((R()-0.5)*0.36,0.6+R()*0.25,(R()-0.5)*0.3+0.08); g.add(m); }
  add(g); }
plant(3.75,0.35,1.0,true); plant(-1.9,-1.25,0.9,true); plant(4.7,-1.2,1.0,false); plant(0.4,-1.35,0.8,true);
// laundry line
const lz=-1.12; const pole=toon('#4b3f3e'); add(cyl(0.03,0.03,2.36,pole,-2.3,1.18,lz,8)); add(cyl(0.03,0.03,2.36,pole,4.4,1.18,lz,8));
const ropePts=[]; for(let i=0;i<=30;i++){ const t=i/30; ropePts.push(new THREE.Vector3(lerp(-2.3,4.4,t),2.32-0.22*Math.sin(Math.PI*t),lz)); }
const rope=new THREE.CatmullRomCurve3(ropePts); add(new THREE.Mesh(new THREE.TubeGeometry(rope,80,0.008,6),toon('#e8dcc8')),{cast:true});
const cloths=[[-1.9,0.5,0.55,stripeTex(['#f2efe8','#3a6fb5'])],[-1.2,0.7,0.75,stripeTex([],true)],[-0.25,0.42,0.5,stripeTex(['#f4c542','#f4c542','#e9e2d0'])],[0.4,0.5,0.4,stripeTex(['#d9544d','#f0e6d6'])],[3.3,0.55,0.6,stripeTex(['#7cb38a','#eae3d3'])],[3.95,0.36,0.45,stripeTex(['#efe9dc'])]];
for(let [x,w,hh,tex] of cloths){ const t=(x+2.3)/6.7; const y=2.32-0.22*Math.sin(Math.PI*t); w*=0.78; hh*=0.78; const geo=new THREE.PlaneGeometry(w,hh,10,6); const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){ const px=pos.getX(i), py=pos.getY(i); pos.setZ(i,0.04*Math.sin(px*9+py*3)+(0.5-(py/hh+0.5))*0.06); } geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,toon('#ffffff',{map:tex,side:THREE.DoubleSide})); m.position.set(x,y-hh/2+0.01,lz); m.rotation.z=(rnd()-0.5)*0.06; add(m);
  for(const s of [-1,1]){ add(box(0.02,0.06,0.02,toon('#c9a26a'),x+s*w*0.4,y-0.005,lz+0.01)); } }
// string lights
const bulbMat=new THREE.MeshBasicMaterial({color:new THREE.Color(3.0,2.2,1.2)}); const halos=[];
const haloTex=ctex(64,64,(g,w,h)=>{ const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,220,150,0.9)'); gr.addColorStop(0.3,'rgba(255,180,90,0.35)'); gr.addColorStop(1,'rgba(255,150,60,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); });
const sl=[]; for(let i=0;i<=40;i++){ const t=i/40; sl.push(new THREE.Vector3(lerp(-2.6,3.9,t),lerp(3.0,2.7,t)-0.4*Math.sin(Math.PI*t),lerp(-1.5,-1.55,t))); }
add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sl),80,0.006,5),toon('#2e2626')),{cast:false});
for(let i=1;i<18;i++){ const p=new THREE.CatmullRomCurve3(sl).getPoint(i/18); const b=new THREE.Mesh(new THREE.SphereGeometry(0.035,10,8),bulbMat); b.position.copy(p).add(new THREE.Vector3(0,-0.04,0)); add(b,{cast:false,recv:false});
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false})); s.scale.setScalar(0.75); s.position.copy(b.position); s.layers.set(1); scene.add(s); }
// city
const winMats=[]; for(let i=0;i<5;i++){ winMats.push(toon('#ffffff',{map:windowTex(10+i,false),emissive:new THREE.Color('#ffffff'),emissiveMap:windowTex(10+i,true),emissiveIntensity:1.1})); }
const RC=mulberry(77);
for(let i=0;i<120;i++){ const z=-8-RC()*80, x=(RC()-0.5)*(40+(-z)*1.4); const w=3+RC()*6, d=3+RC()*6, top=-6+RC()*(4+(-z)*0.12);
  const hgt=top+30; const m=box(w,hgt,d,winMats[i%5],x,top-hgt/2,z); const mt=m.material.map; add(m,{cast:false}); 
  if(RC()<0.35){ add(box(w*0.5,0.8,d*0.5,toon('#6d5a6a'),x,top+0.4,z),{cast:false}); } }
// church with golden onion domes
const church=new THREE.Group(); church.position.set(-9,-6.6,-38); church.scale.setScalar(0.55);
church.add(box(8,10,8,toon('#efe6d8'),0,0,0)); church.add(cyl(2.2,2.2,4,toon('#f2ead8'),0,7,0,24));
const onion=(r,y,x=0,z=0)=>{ const pts=[]; for(let i=0;i<=16;i++){ const t=i/16; const rr=r*Math.sin(Math.PI*Math.min(1,t*1.25))*(1-t*0.4)+0.001; pts.push(new THREE.Vector2(rr,t*r*2.4)); } const m=new THREE.Mesh(new THREE.LatheGeometry(pts,24),toon('#e8b440',{emissive:new THREE.Color('#5a3a0a')})); m.position.set(x,y,z); church.add(m);
  church.add(cyl(0.06,0.06,1.2,toon('#e8b440'),x,y+r*2.4+0.5,z,6)); church.add(box(0.6,0.08,0.08,toon('#e8b440'),x,y+r*2.4+0.7,z)); };
onion(2.3,9); for(const [x,z] of [[-3,-3],[3,-3],[-3,3],[3,3]]){ church.add(cyl(0.9,0.9,2.5,toon('#f2ead8'),x,6.2,z,16)); onion(1.0,7.4,x,z); }
add(church,{cast:false});
const tower=new THREE.Group(); tower.position.set(-42,-6,-120); tower.add(cyl(0.6,2.2,60,toon('#8a7a90'),0,30,0,8)); tower.add(cyl(2.5,2.5,2,toon('#7a6a80'),0,48,0,12)); tower.add(cyl(0.2,0.3,16,toon('#8a7a90'),0,68,0,6)); add(tower,{cast:false});

// foreground set dressing: painted hopscotch, rug, bucket, scattered petals, foreground parapet edge
const hopTex=ctex(256,512,(g,w,h)=>{ g.clearRect(0,0,w,h); g.strokeStyle='rgba(250,236,200,0.85)'; g.lineWidth=7; g.lineCap='round';
  const cell=(x,y,ww,hh,n)=>{ g.strokeRect(x,y,ww,hh); g.fillStyle='rgba(250,236,200,0.9)'; g.font='bold 44px sans-serif'; g.textAlign='center'; g.fillText(String(n),x+ww/2,y+hh/2+16); };
  cell(78,400,100,100,1); cell(28,296,100,100,2); cell(128,296,100,100,3); cell(78,192,100,100,4); cell(28,88,100,100,5); cell(128,88,100,100,6); });
hopTex.wrapS=hopTex.wrapT=THREE.ClampToEdgeWrapping;
const hop=new THREE.Mesh(new THREE.PlaneGeometry(0.95,1.9),new THREE.MeshBasicMaterial({map:hopTex,transparent:true,depthWrite:false,fog:false})); hop.rotation.x=-Math.PI/2; hop.rotation.z=0.25; hop.position.set(-0.55,0.006,1.35); scene.add(hop);
const rugTex=ctex(256,256,(g,w,h)=>{ g.fillStyle='#a8403a'; g.fillRect(0,0,w,h); g.strokeStyle='#e8c98a'; g.lineWidth=10; g.strokeRect(14,14,w-28,h-28); g.lineWidth=4; g.strokeRect(30,30,w-60,h-60);
  g.fillStyle='#3d5a80'; for(let i=0;i<4;i++) for(let j=0;j<4;j++){ const x=52+i*50,y=52+j*50; g.beginPath(); g.moveTo(x,y-14); g.lineTo(x+14,y); g.lineTo(x,y+14); g.lineTo(x-14,y); g.closePath(); g.fill(); }
  g.fillStyle='#e8c98a'; for(let x=0;x<w;x+=12){ g.fillRect(x,0,5,8); g.fillRect(x,h-8,5,8);} });
const rug=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.05,8,4),toon('#ffffff',{map:rugTex})); rug.rotation.x=-Math.PI/2; rug.rotation.z=-0.12; rug.position.set(2.45,0.008,1.25);
{ const p=rug.geometry.attributes.position; for(let i=0;i<p.count;i++){ p.setZ(i,0.012*Math.sin(p.getX(i)*7)+0.008*Math.cos(p.getY(i)*9)); } rug.geometry.computeVertexNormals(); }
add(rug,{cast:false});
const bucket=new THREE.Group(); bucket.position.set(0.55,0,1.55); bucket.add(cyl(0.17,0.13,0.3,toon('#8d9aa3'),0,0.15,0)); bucket.add(cyl(0.15,0.15,0.01,toon('#3b4a55'),0,0.29,0));
const bh2=new THREE.Mesh(new THREE.TorusGeometry(0.16,0.01,6,20,Math.PI),toon('#5d6970')); bh2.position.y=0.3; bucket.add(bh2); add(bucket);
const leafTex=ctex(64,64,(g)=>{ g.clearRect(0,0,64,64); g.fillStyle='#d8453f'; g.beginPath(); g.ellipse(32,32,26,14,0.6,0,7); g.fill(); });
const RL=mulberry(5); for(let i=0;i<26;i++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(0.07,0.07),new THREE.MeshBasicMaterial({map:leafTex,transparent:true,depthWrite:false,fog:false,color:i%3?'#ffffff':'#f2a33c'}));
  m.rotation.x=-Math.PI/2; m.rotation.z=RL()*6.28; m.position.set(-2.5+RL()*7.5,0.007,0.4+RL()*1.6); scene.add(m); }
const chalkTex=ctex(512,256,(g)=>{ g.clearRect(0,0,512,256); g.lineWidth=7; g.lineCap='round'; g.textAlign='center'; g.textBaseline='middle';
  g.fillStyle='rgba(250,244,230,0.8)'; g.strokeStyle='rgba(250,244,230,0.8)'; g.font='bold 110px DejaVu Sans, sans-serif'; g.fillText('1',90,130); g.fillText('2',422,130);
  g.beginPath(); g.arc(90,130,78,0,7); g.stroke(); g.beginPath(); g.arc(422,130,78,0,7); g.stroke(); g.fillStyle='rgba(255,214,110,0.9)'; g.font='bold 58px DejaVu Sans, sans-serif'; g.fillText('або',256,136); });
const chalk=new THREE.Mesh(new THREE.PlaneGeometry(1.1,0.55),new THREE.MeshBasicMaterial({map:chalkTex,transparent:true,depthWrite:false,fog:false})); chalk.rotation.x=-Math.PI/2; chalk.rotation.z=0.1; chalk.position.set(1.75,0.006,1.55); chalk.scale.setScalar(0.85); scene.add(chalk);
const crate=new THREE.Group(); crate.position.set(3.55,0,1.55); crate.rotation.y=-0.35;
for(const yy of [0.04,0.13,0.22]){ crate.add(box(0.46,0.07,0.02,toon('#a8743f'),0,yy,0.15)); crate.add(box(0.46,0.07,0.02,toon('#8d5e31'),0,yy,-0.15)); crate.add(box(0.02,0.07,0.3,toon('#8d5e31'),0.22,yy,0)); crate.add(box(0.02,0.07,0.3,toon('#a8743f'),-0.22,yy,0)); }
for(let k=0;k<3;k++){ const qx=-0.14+k*0.14; crate.add(cyl(0.055,0.042,0.11,toon('#c4653b'),qx,0.3,0)); const lf=new THREE.Mesh(new THREE.SphereGeometry(0.055,8,6),toon('#3f6b3a')); lf.position.set(qx,0.37,0); crate.add(lf);
  for(let j=0;j<5;j++){ const fl=new THREE.Mesh(new THREE.SphereGeometry(0.028,8,6),toon(j%2?'#e0463a':'#f3c04a')); fl.position.set(qx+Math.cos(j*1.3+k)*0.045,0.4+(j%3)*0.02,Math.sin(j*1.3+k)*0.045); crate.add(fl); } }
add(crate);
// warm bounce light from the roof onto the foreground
const bounce=new THREE.PointLight('#ffb88a',1.2,6,1.5); bounce.position.set(1.0,0.6,2.2); scene.add(bounce);

// ---------- vases (dynamic) ----------
const VS=1.22;
const vaseProfile=[[0.0,-0.18],[0.066,-0.18],[0.072,-0.166],[0.066,-0.15],[0.086,-0.10],[0.104,-0.035],[0.101,0.03],[0.078,0.088],[0.05,0.12],[0.046,0.15],[0.062,0.172],[0.06,0.182],[0.04,0.18],[0.0,0.176]].map(p=>new THREE.Vector2(p[0]*VS,p[1]*VS));
const vaseGeo=new THREE.LatheGeometry(vaseProfile,28); const vaseMat=toon('#ffffff',{map:vaseTex});
function makeVase(){ const g=new THREE.Group(); g.add(new THREE.Mesh(vaseGeo,vaseMat));
  for(const sd of [-1,1]){ const hnd=new THREE.Mesh(new THREE.TorusGeometry(0.042*VS,0.012*VS,8,18,Math.PI*1.15),toon('#b85a33')); hnd.position.set(sd*0.064*VS,0.085*VS,0); hnd.rotation.z=sd>0?-Math.PI*0.62:Math.PI*0.62-Math.PI*1.15+Math.PI; g.add(hnd); }
  g.scale.setScalar(1); return g; }
const VX=[0,1,2,3,4,5,6].map(i=>+(1.36+i*0.23).toFixed(3)); const vases=VX.map(x=>{ const m=makeVase(); add(m); return m; });
// shards of the vase that breaks on the roof
const shardMat=toon('#c4653b',{side:THREE.DoubleSide}); const shards=[];
for(let i=0;i<7;i++){ const a=i*0.9, w=0.05+0.03*((i*7)%3)/2; const shp=new THREE.Shape(); shp.moveTo(0,0); shp.lineTo(w,0.01); shp.lineTo(w*0.6,w*0.9); shp.lineTo(-w*0.3,w*0.5); shp.closePath();
  const m=new THREE.Mesh(new THREE.ShapeGeometry(shp), i%3===0?toon('#efdcb6',{side:THREE.DoubleSide}):shardMat); m.visible=false; add(m); shards.push(m); }

// ---------- character card ----------
const man=new InkMan(SPEC);
const cardTex=new THREE.CanvasTexture(man.c); cardTex.colorSpace=THREE.SRGBColorSpace; cardTex.anisotropy=8; cardTex.generateMipmaps=true;
const card=new THREE.Mesh(new THREE.PlaneGeometry(CARD_W,CARD_H), new THREE.MeshBasicMaterial({map:cardTex,transparent:true,alphaTest:0.04,side:THREE.DoubleSide,fog:false}));
card.castShadow=true; card.receiveShadow=false;
card.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:cardTex,alphaTest:0.5,side:THREE.DoubleSide});
scene.add(card); L0.push(card);
card.userData.nmat=new THREE.ShaderMaterial({ uniforms:{map:{value:cardTex}}, side:THREE.DoubleSide,
  vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D map; varying vec2 vUv; void main(){ if(texture2D(map,vUv).a<0.5) discard; gl_FragColor=vec4(0.5,0.5,1.0,1.0);}' });
// contact shadow decals
const cTex=ctex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(30,15,30,0.75)'); gr.addColorStop(0.5,'rgba(30,15,30,0.35)'); gr.addColorStop(1,'rgba(30,15,30,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const decals=[0,1,2].map(()=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:cTex,transparent:true,depthWrite:false,fog:false})); m.rotation.x=-Math.PI/2; m.layers.set(1); scene.add(m); return m; });

// ---------- physics: deterministic rigid-body topple chain + ballistic flight (own solver, 240 Hz) ----------
const VH=0.36, VW=0.12, NV=VX.length, SUBS=8, DT=1/(30*SUBS), G=9.81;
const BETA=Math.atan2(VW/2,VH/2), RR=Math.hypot(VW/2,VH/2), IP=(VH*VH+VW*VW)/3;
const st=VX.map(x=>({th:0,om:0,pivot:x+VW/2,free:false,p:[0,0],v:[0,0],ang:0}));
const REC=[]; const MAXF=320; const SLAM=60;
const centerOf=(s)=>{ const c=Math.cos(s.th), sn=Math.sin(s.th); const lx=-VW/2, ly=VH/2; return [s.pivot+lx*c+ly*sn, SHELF.y-lx*sn+ly*c]; };
for(let f=0;f<=MAXF;f++){
  REC.push(st.map(s=>{ const p=s.free?s.p:centerOf(s); const a=s.free?s.ang:s.th; return {p:[p[0],p[1],SHELF.z],q:[0,0,Math.sin(-a/2),Math.cos(-a/2)]}; }));
  for(let k=0;k<SUBS;k++){
    if(f===SLAM && k===0) st[0].om=3.6;
    for(let i=0;i<NV;i++){ const s=st[i];
      if(s.free){ s.v[1]-=G*DT; s.p[0]+=s.v[0]*DT; s.p[1]+=s.v[1]*DT; s.ang+=s.om*DT; continue; }
      if(s.th===0 && s.om===0) continue;
      s.om+= G*RR*Math.sin(s.th-BETA)/IP*DT; s.th+=s.om*DT;
      if(s.th<0){ s.th=0; s.om=0; }
      if(i===NV-1 && s.th>0.95 && s.pivot>=SHELF.x1-0.02){ const c=centerOf(s); const rx=c[0]-s.pivot, ry=c[1]-SHELF.y; s.free=true; s.p=c; s.v=[s.om*ry, -s.om*rx]; s.ang=s.th; }
      if(i<NV-1 && !s.free){ const n=st[i+1]; const gap=(VX[i+1]-VW/2)-s.pivot;
        const sinC=clamp((gap+VH*Math.sin(n.free?Math.PI/2:n.th)*0.92)/VH,0,1); const thC=Math.asin(sinC);
        if(s.th>=thC && !n.free){ if(n.om<s.om*0.85){ n.om=s.om*0.85; } s.th=thC; s.om=Math.min(s.om,n.om); } }
      if(s.th>Math.PI/2-0.05){ s.th=Math.PI/2-0.05; s.om=0; }
    }
  }
}

// ---------- aftermath: fallen vases roll off the shelf front / settle at angles / one breaks ----------
const angOf=(r)=>2*Math.asin(Math.min(1,Math.abs(r.q[2])))*(r.q[2]<0?1:-1);
const D2R=Math.PI/180;
const settle=(i,targetDeg)=>{ // rock back from flat to a leaning rest angle with a small bounce
  let f0=-1; for(let f=0;f<=MAXF;f++){ if(angOf(REC[f][i])>56*D2R){ f0=f; break; } }
  if(f0<0) return;
  for(let f=f0;f<=MAXF;f++){ const t=clamp((f-f0)/7,0,1); const e=1-Math.pow(1-t,3); const wob=Math.sin(t*Math.PI*2.2)*6*D2R*(1-t);
    const a=lerp(angOf(REC[f][i]),targetDeg*D2R,e)+wob*(t>0?1:0);
    const px=VX[i]+VW/2 - (VW/2)*Math.cos(a) + (VH/2)*Math.sin(a);
    const py=SHELF.y + (VW/2)*Math.sin(a) + (VH/2)*Math.cos(a);
    REC[f][i]={p:[px,py,SHELF.z],q:[0,0,Math.sin(-a/2),Math.cos(-a/2)]}; }
};
const rollOff=(i,opt,thr=75)=>{ // rolls toward the camera, tips off the shelf front edge, falls, bounces, rests
  let f0=-1; for(let f=0;f<=MAXF;f++){ if(angOf(REC[f][i])>thr*D2R){ f0=f; break; } }
  if(f0<0) return null; f0+=opt.delay;
  const x0=REC[f0][i].p[0], zEdge=SHELF.z+0.15, rr=0.1*VS;
  let land=-1;
  for(let f=f0;f<=MAXF;f++){ const t=(f-f0);
    const zr=SHELF.z+Math.min(zEdge-SHELF.z+0.02, 0.035*t+0.02*t*t);
    const x=x0+opt.dx*Math.min(1,t/30);
    if(zr < zEdge+0.02 && t<7){ REC[f][i]={p:[x,SHELF.y+0.075*VS,zr],q:[0,0,Math.sin(-opt.roll*D2R/2),Math.cos(-opt.roll*D2R/2)]}; continue; }
    // falling
    const tf=(t - 7)/30; const y=SHELF.y+0.075*VS - 0.5*G*tf*tf*1.0; const z=zEdge+0.02+opt.vz*tf;
    if(y<=rr*0.95){ land=f; break; }
    REC[f][i]={p:[x,y,z],q:[0,0,Math.sin(-opt.roll*D2R/2),Math.cos(-opt.roll*D2R/2)],yaw:tf*0.8*opt.spin}; }
  if(land<0) return null;
  const xl=x0+opt.dx, zl=zEdge+0.02+opt.vz*((land-f0-22)/30);
  for(let f=land;f<=MAXF;f++){ const t=(f-land)/30;
    if(opt.breaks){ REC[f][i]={p:[xl,-5,zl],q:[0,0,0,1],hidden:true}; continue; }
    const b=Math.max(0,0.16*Math.exp(-t*4)*Math.abs(Math.sin(t*14)));
    const a=lerp(opt.roll,opt.rest,clamp(t/0.5,0,1))*D2R;
    const z=zl+opt.rollz*clamp(t/0.6,0,1);
    const yr = opt.upright ? lerp(0.075*VS, VH*VS/2, clamp(t/0.45,0,1)) : 0.08*VS;
    REC[f][i]={p:[xl+opt.rollx*clamp(t/0.6,0,1), yr+b, z],q:[0,0,Math.sin(-a/2),Math.cos(-a/2)],yaw:opt.yawRest*clamp(t/0.5,0,1)}; }
  return {land,x:xl,z:zl};
};
settle(2,-16); settle(3,16); settle(4,-12); settle(5,22);
const rollB=rollOff(2,{delay:14,dx:0.16,vz:0.6,spin:-1,roll:-24,rest:6,rollz:0.12,rollx:0.06,yawRest:-0.35,upright:true});
const rollA=rollOff(0,{delay:0,dx:-0.22,vz:0.55,spin:1,roll:62,rest:-8,rollz:0.12,rollx:-0.1,yawRest:0.4,upright:true});
const brk=rollOff(1,{delay:1,dx:0.02,vz:0.5,spin:1,roll:64,rest:64,rollz:0,rollx:0,yawRest:0,breaks:true},60);

const LAST=NV-1; let Cf=-1, offF=-1;
for(let f=0;f<=MAXF;f++){ const p=REC[f][LAST].p; if(offF<0 && p[0]>SHELF.x1) offF=f; if(offF>=0 && p[1]<0.42){ Cf=f; break; } }
const fallback=Cf<0; if(fallback){ Cf=130; }
const catchPos=[REC[Cf][LAST].p[0], REC[Cf][LAST].p[1]];
const TL=buildTimeline(Cf,catchPos,{...man.prop,brim:man.spec.accessories.some(a=>a.type==='cap')?0.07:0});
const firstFall=st.map((_,i)=>{ for(let f=0;f<MAXF;f++){ if(Math.abs(REC[f][i].q[2])>0.05) return f; } return -1; });
window.META={C:Cf,total:TL.total,offF,fallback,catchPos,firstFall};
window.VLOG=[]; for(let f=96;f<=180;f+=6) window.VLOG.push(f+": "+REC[f].map(r=>r.p[0].toFixed(2)+"/"+r.p[1].toFixed(2)+"/"+(2*Math.asin(Math.min(1,Math.abs(r.q[2])))*57.3).toFixed(0)).join("  "));
window.dumpCard=()=>man.c.toDataURL('image/png');

// ---------- post: engine ink/hatching/paper pass ----------
const POST=makePost(THREE,renderer,camera,W,H); const postMat=POST.mat;

// ---------- per-frame ----------
const qtmp=new THREE.Quaternion(), qid=new THREE.Quaternion();
const C0=Cf; const camXT=track([[0,-1.2],[30,-0.6],[46,-0.05],[64,0.85],[92,1.2],[C0-18,1.12],[C0-2,2.42],[C0+20,2.62],[C0+60,2.66]]); const camZT=track([[0,3.15],[46,3.2],[64,3.45],[92,3.95],[C0+8,3.95],[C0+40,3.4],[C0+60,3.35]]);
function camX(f){ return camXT(f); }
function poseR(f){ return rig(TL.pose(Math.max(0,f)),man.prop); }
function fxFor(f,R){
  const C=Cf; const fx={speed:0,ghost:0,bang:0,slam:null,slamP:[0,0],catch:null,catchP:[0,0],sparkle:0,sparkleP:[0,0],dust:[]};
  fx.speed=sstep(C-12,C-7,f)*(1-sstep(C+6,C+14,f)); fx.ghost=Math.max(sstep(46,50,f)*(1-sstep(58,62,f)), sstep(C-12,C-9,f)*(1-sstep(C+2,C+6,f)));
  if(f>=46&&f<60) fx.bang=(f-46)/14;
  if(f>=59&&f<67){ fx.slam=(f-59)/8; fx.slamP=TL.pose(60).handL; }
  if(f>=C&&f<C+8){ fx.catch=(f-C)/8; fx.catchP=catchPos; }
  if(f>=C+42){ fx.sparkle=sstep(C+42,C+46,f); fx.sparkleP=TL.pose(f).hold; }
  if(f>=C+3&&f<C+26){ for(let i=0;i<5;i++){ const t=(f-(C+3+i*3))/12; if(t<0||t>1) continue; const hx=TL.pose(C+3+i*3).hip[0]; fx.dust.push({p:[hx-0.1-t*0.25,0.05+t*0.12],r:0.03+t*0.05,i,a:1-t}); } }
  return fx;
}
window.renderFrame=async function(f,hero){
  const p=TL.pose(f), R=rig(p,man.prop);
  const cx=camX(f); const cz=camZT(f); camera.position.set(cx-0.55,1.02+(cz-3.15)*0.15,cz); camera.lookAt(cx,0.86,-0.25); if(hero){ camera.position.set(R.hip[0]+0.2,0.98,1.95); camera.lookAt(R.hip[0]+0.12,0.8,0); } camera.updateMatrixWorld();
  sun.position.copy(new THREE.Vector3(cx,0,0).add(sunDir.clone().multiplyScalar(18))); sun.target.position.set(cx,0,0); sun.target.updateMatrixWorld();
  // vases
  for(let i=0;i<vases.length;i++){ const r=REC[Math.min(f,MAXF)][i]; vases[i].visible=!r.hidden; vases[i].position.set(r.p[0],r.p[1],r.p[2]); vases[i].quaternion.set(r.q[0],r.q[1],r.q[2],r.q[3]);
    if(r.yaw){ qtmp.setFromAxisAngle(new THREE.Vector3(0,1,0),r.yaw); vases[i].quaternion.premultiply(qtmp); }
    if(r.pit){ qtmp.setFromAxisAngle(new THREE.Vector3(1,0,0),r.pit); vases[i].quaternion.premultiply(qtmp); }
    if(i===LAST){ vases[i].scale.setScalar(1.12+(offF>=0&&f>=offF?0.16*easeIO(clamp((f-offF)/Math.max(1,Cf-offF),0,1)):0)); }
    if(i===LAST && offF>=0 && f>=offF){ if(f<Cf){ vases[i].position.z=lerp(SHELF.z,-0.07,easeIO((f-offF)/Math.max(1,Cf-offF))); }
      else { const hh=TL.pose(f).hold; const r0=REC[Cf][i]; qtmp.set(r0.q[0],r0.q[1],r0.q[2],r0.q[3]); qtmp.slerp(qid,easeIO(clamp((f-Cf)/12,0,1))); vases[i].quaternion.copy(qtmp); vases[i].position.set(hh[0],hh[1],-0.17); vases[i].scale.setScalar(1.28-0.03*easeIO(clamp((f-Cf)/10,0,1))); } } }
  // shards
  if(brk){ const t=(f-brk.land); shards.forEach((m,k)=>{ if(t<0){ m.visible=false; return; } m.visible=true; const a=k/7*Math.PI*2+0.4; const tt=t/30;
      const fly=Math.min(tt,0.45); const dist=(0.12+0.05*(k%3))*fly*2.2*(1-0.3*fly); const hop=Math.max(0,0.9*fly-2.2*fly*fly);
      m.position.set(brk.x+Math.cos(a)*dist, 0.012+hop, brk.z+Math.sin(a)*dist*0.6+0.05);
      m.rotation.set(-Math.PI/2+(k%2)*0.3*Math.min(1,tt*3), a+fly*3, 0); m.scale.setScalar(VS); }); }
  // character card
  const Rp=f>0?poseR(f-1):null, Rpp=f>1?poseR(f-2):null;
  man.draw(f,R,Rp,Rpp,p.w,p.blink,fxFor(f,R),R.hip[0]);
  if(f>=Cf-8){ const v=vases[LAST]; v.position.z=lerp(v.position.z,-0.17,clamp((f-(Cf-8))/6,0,1)); }
  cardTex.needsUpdate=true; card.position.set(R.hip[0],Y0+CARD_H/2,0);
  // contact decals
  const fl=[[p.footL[0],p.footL[1]],[p.footR[0],p.footR[1]]];
  for(let i=0;i<2;i++){ const k=clamp(1-fl[i][1]/0.2,0,1); decals[i].position.set(fl[i][0]+0.02,0.004,0.0); decals[i].scale.set(0.26*k+0.01,0.12*k+0.01,1); decals[i].material.opacity=k; }
  const bk=clamp(1-(R.hip[1]-0.1)/0.25,0,1)*clamp(Math.abs(R.up[0]),0,1); decals[2].position.set(R.hip[0]+0.2,0.004,0); decals[2].scale.set(0.9*bk+0.01,0.18*bk+0.01,1); decals[2].material.opacity=bk;
  postMat.uniforms.fr.value=f;
  POST.render(scene,L0,f);
  return true;
};
window.READY=true;
