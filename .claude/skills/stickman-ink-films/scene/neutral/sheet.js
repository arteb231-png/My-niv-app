// scene/neutral/sheet.js — neutral paper studio for character sheets, line-ups and stills
// URL: ?specs=specs/a.json,specs/b.json &slots=stand,flip:stand,walk,... &emos=neutral,happy,... &w=..&h=.. &bg=studio|dusk
import * as THREE from 'three';
import { rng } from '../../engine/motion.js';
const SRAND=rng('neutral-floor');
import { rig } from '../../rig/anim.js';
import { keyPose } from '../../rig/poses.js';
import { InkMan, CARD_W, CARD_H, Y0 } from '../../rig/character.js';
import { has } from '../../rig/spec.js';
import { createRenderer, makeCtex, makeToon, makeCard, makePost } from '../../engine/engine.js';
const Q=new URLSearchParams(location.search); const W=+(Q.get('w')||3000), H=+(Q.get('h')||1150);
const specPaths=(Q.get('specs')||'').split(',').filter(Boolean); const specs=[]; for(const p of specPaths){ specs.push(await (await fetch('/'+p)).json()); } if(!specs.length) specs.push({});
const slots=(Q.get('slots')||'stand').split(','); const emos=(Q.get('emos')||'').split(',').filter(Boolean);
const n=Math.max(slots.length, specs.length);
const renderer=createRenderer(THREE,W,H), ctex=makeCtex(THREE), toon=makeToon(THREE);
const scene=new THREE.Scene(); const camera=new THREE.PerspectiveCamera(30,W/H,0.1,200);
const dusk=Q.get('bg')==='dusk';
scene.fog=new THREE.Fog(new THREE.Color(dusk?'#c99aa6':'#e9d9c0'),12,60);
const sunDir=new THREE.Vector3(0.55,0.5,0.65).normalize(); const sun=new THREE.DirectionalLight(dusk?'#ffb070':'#fff0d8',dusk?3.2:2.6); sun.position.copy(sunDir.clone().multiplyScalar(14)); scene.add(sun); scene.add(sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.left=-8; sc.right=8; sc.top=5; sc.bottom=-5; sc.near=1; sc.far=40; sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.02;
scene.add(new THREE.HemisphereLight(dusk?'#a593e0':'#d8ccf0',dusk?'#8a6272':'#b39a86',dusk?2.3:1.9));
const L0=[]; const add=(m,cast=false,recv=true)=>{ m.traverse(o=>{ if(o.isMesh){ o.castShadow=cast; o.receiveShadow=recv; L0.push(o);} }); scene.add(m); return m; };
// studio: floor + cyclorama sweep (paper-coloured), a few soft props for depth
const floorTex=ctex(1024,1024,(g,w,h)=>{ g.fillStyle=dusk?'#9d857a':'#d8c4a6'; g.fillRect(0,0,w,h); for(let i=0;i<2600;i++){ g.fillStyle='rgba(60,40,30,'+(SRAND()*0.05)+')'; g.fillRect(SRAND()*w,SRAND()*h,2,2);} g.strokeStyle='rgba(80,55,40,0.18)'; g.lineWidth=3; for(let x=0;x<w;x+=128){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke(); } },[6,3]);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,16),toon('#ffffff',{map:floorTex})); floor.rotation.x=-Math.PI/2; floor.position.z=1; add(floor);
const wall=new THREE.Mesh(new THREE.PlaneGeometry(40,10),toon(dusk?'#d39a8e':'#efe0c6')); wall.position.set(0,5,-3.2); add(wall);
// characters
const men=[], cards=[], spacing=+(Q.get('spacing')||1.15);
let maxH=1.3;
for(let i=0;i<n;i++){ const man=new InkMan(specs[Math.min(i,specs.length-1)]); const card=makeCard(THREE,man,CARD_W,CARD_H); scene.add(card); L0.push(card); men.push(man); cards.push(card);
  const P=man.prop; maxH=Math.max(maxH,0.03+(P.LTH+P.LSH)+P.LT+0.035+P.HR*2.1+0.1); }
const width=n*spacing+0.5; const t=Math.tan(15*Math.PI/180); let dist=Math.max(width/(2*t*(W/H)), (maxH+0.5)/(2*t));
camera.position.set(0,0.95+maxH*0.1,dist); camera.lookAt(0,maxH*0.5+0.02,0); camera.updateMatrixWorld();
const cTex=ctex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(30,15,30,0.7)'); gr.addColorStop(0.5,'rgba(30,15,30,0.3)'); gr.addColorStop(1,'rgba(30,15,30,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const POST=makePost(THREE,renderer,camera,W,H);
window.META={n,slots,emos};
window.renderView=function(f=4){
  for(let i=0;i<n;i++){ const man=men[i], card=cards[i]; let name=slots[Math.min(i,slots.length-1)]; let flip=false; if(name.startsWith('flip:')){ flip=true; name=name.slice(5); } man.view='side'; if(name.startsWith('front:')){ man.view='front34'; name=name.slice(6); }
    const emo=emos[i]||(name==='neutral'||['happy','surprised','angry','sad'].includes(name)?name:(name==='action'||name==='proud'||name==='wave'?'happy':'neutral'));
    const x=(i-(n-1)/2)*spacing; const p=keyPose(name,man.prop,man.spec.motion,0,f+i*7,{cane:!!has(man.spec,'cane')}); const R=rig(p,man.prop);
    // life preview params: &ffx=red_face,sweat,... (per slot, '-' = none) &talk=0,0.5,1 (mouth per slot) &blink=0,1 &breathe=0
    const ffx=(Q.get('ffx')||'').split(',')[i], tk=(Q.get('talk')||'').split(',')[i], bl=+((Q.get('blink')||'').split(',')[i]||0);
    man.setLife({blink:false, breathe:+(Q.get('breathe')??1), talk:tk&&tk!=='-'?()=>+tk:null, faceFx:ffx&&ffx!=='-'?()=>ffx.split('+').map(n=>({name:n,k:1,t:14})):null});
    man.draw(f,R,null,null,{[emo]:1},bl,{speed:0,ghost:0,bang:0,slam:null,catch:null,sparkle:0,dust:[]},0);
    card.userData.tex.needsUpdate=true; card.position.set(x,Y0+CARD_H/2,0); card.scale.x=flip?-1:1;
    // contact shadow decal under the feet
    if(!card.userData.dec){ const d=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:cTex,transparent:true,depthWrite:false,fog:false})); d.rotation.x=-Math.PI/2; d.layers.set(1); scene.add(d); card.userData.dec=d; }
    const fx=((p.footL[0]+p.footR[0])/2)*(flip?-1:1)+x; const air=Math.min(p.footL[1],p.footR[1]); const k=Math.max(0.25,1-air/0.6);
    card.userData.dec.position.set(fx,0.004,0.02); card.userData.dec.scale.set(0.55*k,0.16*k,1); card.userData.dec.material.opacity=k; }
  POST.render(scene,L0,f); return true; };
window.READY=true;
