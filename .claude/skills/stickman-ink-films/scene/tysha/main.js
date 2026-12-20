// scene/tysha/main.js — «Від тиші до іскри»: park at dusk, one bench, four times rewound (2026 → 2025 → 2023 → 2021 → 2026).
// Past = warm sepia flashback; a year badge stamps each era; «ТИША» callouts rhyme the hook with the first meeting;
// a yellow lightning bolt jumps between their heads on «іскрила» and between their hands on «руку».
// URL params: &vo=<timing json>  &draft=1  &w=..&h=..
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake } from '../../engine/camera.js';
import { buildStory, BENCH, XS, XH } from './story.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';

const SETTING='park';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);
const WORLD={"people":"none","animals":"none","air":"auto","dressing":"auto","timeOfDay":"evening","weather":"clear","seed":3,"density":0.9,"foreground":"auto","horizon":"auto","crowd":0,"sunbeams":"auto"};
const world=S.buildWorld(WORLD);
const actors=await S.loadActors(["specs/wife.json","specs/he.json"]);
const T=await loadTiming(S.Q.get('vo')||'out/tysha_vo_timing.json',{seconds:31, ids:['hook','rewind','fight','she1','he1','propose','yes','meet','same','spark','loop']});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
const {B,E,TOTAL}=story; const N=actors.length;
actors.forEach((a,i)=>a.man.setLife({talk:story.actors[i].talk||null, faceFx:story.actors[i].faceFx||null}));
installProps(S,actors);
const ZS=[0.0, 0.05];
const {toon,scene}=S;
const W=(id,w)=>story.TL.word(id,w);

// ---------- the bench (their bench) ----------
S.bench(BENCH.x,BENCH.z,{len:BENCH.len,seat:BENCH.seat});

// ---------- props held ----------
actors[0].hold('phone',{hand:'R',from:0,to:E.FIGHT-1});
actors[0].hold('phone',{hand:'R',from:E.NOW,to:B.end});
actors[1].hold('phone',{hand:'R',from:0,to:E.PROP-1});
actors[1].hold('phone',{hand:'R',from:E.NOW,to:E.LAVTSI-4});
actors[0].hold('book',{hand:'R',from:E.MEET,to:E.NOW-1});
actors[1].hold('cup',{hand:'R',from:E.MEET,to:E.NOW-1});

// ring box (2023) — follows his far hand
const ring=new THREE.Group();
{ const box=new THREE.Mesh(new THREE.BoxGeometry(0.075,0.045,0.065),toon('#b3263a')); ring.add(box);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(0.075,0.012,0.065),toon('#b3263a')); lid.position.set(0,0.05,-0.03); lid.rotation.x=-1.25; ring.add(lid);
  const band=new THREE.Mesh(new THREE.TorusGeometry(0.02,0.006,8,20),new THREE.MeshBasicMaterial({color:'#ffd34d',toneMapped:false})); band.position.y=0.045; ring.add(band);
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(0.011),new THREE.MeshBasicMaterial({color:'#e8fbff',toneMapped:false})); gem.position.y=0.072; ring.add(gem);
  const shine=new THREE.PointLight('#fff2c0',0.5,0.7,2); shine.position.y=0.08; ring.add(shine); }
ring.visible=false; scene.add(ring);

// phone glow (the cold light of the present)
const glows=[0,1].map(()=>{ const l=new THREE.PointLight('#8fc4ff',0,0.9,2); scene.add(l); return l; });

// lightning bolt: core + halo tubes, rebuilt each frame it shows
const boltG=new THREE.Group(); scene.add(boltG);
const coreM=new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false,fog:false});
const haloM=new THREE.MeshBasicMaterial({color:'#ffc21a',toneMapped:false,fog:false,transparent:true,opacity:0.55,depthWrite:false});
const boltL=new THREE.PointLight('#ffd23a',0,2.2,2); scene.add(boltL);
const hash=n=>{ const s=Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s); };
function clearBolt(){ for(const m of [...boltG.children]){ m.geometry.dispose(); boltG.remove(m); } boltL.intensity=0; }
function drawBolt(a,b,f,seed,amp,thick){
  const A=new THREE.Vector3(...a), Bv=new THREE.Vector3(...b), d=Bv.clone().sub(A), n=10;
  const up=new THREE.Vector3(0,1,0), side=new THREE.Vector3().crossVectors(d,up).normalize();
  const st=Math.floor(f/2), pts=[];
  for(let i=0;i<=n;i++){ const t=i/n, env=Math.sin(Math.PI*t); const p=A.clone().addScaledVector(d,t);
    p.y+=(hash(seed+st*13+i*7)-0.5)*2*amp*env; p.addScaledVector(side,(hash(seed+st*29+i*3)-0.5)*amp*env); pts.push(p); }
  const path=new THREE.CurvePath(); for(let i=0;i<n;i++) path.add(new THREE.LineCurve3(pts[i],pts[i+1]));
  boltG.add(new THREE.Mesh(new THREE.TubeGeometry(path,n*3,thick,5,false),coreM));
  boltG.add(new THREE.Mesh(new THREE.TubeGeometry(path,n*3,thick*3.2,6,false),haloM));
  boltL.position.copy(A.clone().addScaledVector(d,0.5)); boltL.intensity=1.6+0.8*hash(st+seed);
}
[ring,boltG].forEach(g=>g.traverse(o=>{ o.userData.noCollide=true; }));

// ---------- comic overlays: year badge per era, «ТИША» callouts ----------
const yr=(from,to,f0,f1,label)=>S.counter({from,to,f0,f1,label,pos:'top-center',style:'badge'});
yr(2026,2026,0,E.NAZAD-4,'сьогодні');
yr(2026,2025,E.NAZAD-2,E.FIGHT-1,'перемотка');
yr(2025,2025,E.FIGHT,E.PROP-1,'рік тому');
yr(2023,2023,E.PROP,E.MEET-1,'3 роки тому');
yr(2021,2021,E.MEET,E.NOW-1,'5 років тому');
yr(2021,2026,E.NOW,E.NOW+22,'вперед');
yr(2026,2026,E.NOW+23,B.end,'сьогодні');
S.callout({target:[0,0.62,-0.05],text:'ТИША',f0:W('hook','Жодного')-2,f1:E.NAZAD-6,dir:'tr'});
S.callout({target:[0,0.62,-0.05],text:'ТИША',f0:E.MOVCH-2,f1:E.TYSHA-6,dir:'tr'});
// the past is warm sepia: from «назад» until the fast-forward back to today
// …except the spark: on «іскрила» the colour flashes back into the memory for a second
S.flashback(E.NAZAD-4,E.ISKR+4,{sepia:0.8,vignette:0.7,grain:0.5,fade:8});
S.flashback(E.ISKR+26,E.NOW+2,{sepia:0.8,vignette:0.7,grain:0.5,fade:8});

installCollisions(S, actors, i=>story.actors[i].pose, {z:ZS});

// ---------- camera ----------
// Take 1 (today, +side): both at the far ends → MCU him in the phone on «Жодного» → pull wide on «назад».
// Cut 2025 (−side): the fight.  Cut 2023 (+side): the proposal.  Cut 2021 (−side): the first meeting, same composition as the hook.
// Cut today (+side): he slides along the bench and reaches out; «руку» lands on a tight two-shot.
const AI=S.actorInfo;
const sub=(i,x)=>actorSubject(AI[i],x,ZS[i],{id:i});
const sheS=sub(0,XS), sheF=sub(0,-0.12), sheP=sub(0,-0.38), heS=sub(1,XH), heK=sub(1,0.14), heN=sub(1,0.1);
const ends=groupSubject(sheS,heS);
const cam=autoCamera([
  {at:0, size:'MS', subj:ends, first:'flyin', move:'push', az:14, label:'hook: двоє на краях лавки'},
  {at:W('hook','Жодного')-2, size:'MCU', subj:heS, move:'push', az:20, label:'MCU він у телефоні'},
  {at:E.NAZAD-2, size:'WS', subj:ends, move:'pull', az:28, label:'WS перемотка назад (сепія)'},
  {at:E.FIGHT, size:'MS', subj:groupSubject(sheF,heS), move:'push', az:-16, cut:true, label:'cut 2025: сварка'},
  {at:W('she1','чуєш')-2, size:'MCU', subj:sheF, move:'push', az:-22, label:'MCU «чуєш?!»'},
  {at:W('he1','Угу')-2, size:'CU', subj:heS, move:'push', az:-28, label:'CU «Угу»'},
  {at:E.PROP, size:'WS', subj:groupSubject(sheP,heK), move:'push', az:16, cut:true, label:'cut 2023: освідчення'},
  {at:W('propose','Тут')-2, size:'MS', subj:groupSubject(sheP,heK), move:'push', az:19, label:'MS «Тут»'},
  {at:W('propose','коліно')-2, size:'MCU', subj:heK, move:'push', az:23, label:'MCU він на коліні з каблучкою'},
  {at:E.TAK-2, size:'WS', subj:groupSubject(sheP,heK), move:'pull', az:30, label:'WS «Так!»'},
  {at:E.MEET, size:'MS', subj:ends, move:'push', az:-14, cut:true, label:'cut 2021: перша зустріч'},
  {at:E.KRAYAH-2, size:'MCU', subj:sheS, move:'arc', az:-17, label:'MCU вона за книжкою «краях»'},
  {at:E.MOVCH-2, size:'WS', subj:ends, move:'pull', az:-20, label:'WS «мовчали» + ТИША (як у кадрі 0)'},
  {at:E.TYSHA-2, size:'MS', subj:ends, move:'push', az:-26, dy:0.12, label:'MS погляди → іскра'},
  {at:E.NOW, size:'WS', subj:ends, move:'push', az:14, cut:true, label:'cut сьогодні'},
  {at:E.LAVTSI-2, size:'MS', subj:groupSubject(sheS,heN), move:'push', az:20, label:'MS «лавці»: ховає телефон, посувається'},
  {at:E.RUKU-2, size:'MCU', subj:groupSubject(sheS,heN), move:'drift', az:23, dy:0.24, k:0.4, label:'MCU руки + іскра'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:E.ISKR+1,frames:8,amp:0.35});

const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;
const phoneOn=[(f)=>f<E.FIGHT||f>=E.NOW, (f)=>f<E.PROP||(f>=E.NOW&&f<E.LAVTSI-4)];
const SFX=[{f:E.NAZAD,name:'rewind',gain:-8},{f:E.ISKR,name:'zap',gain:-6},{f:E.NOW,name:'fastforward',gain:-9},{f:E.TOUCH,name:'sparkle',gain:-8}];
window.META={sfx:SFX, E, collide:S.collide.summary(TOTAL,3,ZS), overlaps:S.collide.overlaps().slice(0,20), camPlan:cam.plan, camWarn:cam.warn, total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, setting:SETTING, actors:N, vo:T.source||null, placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing};
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero);
  const qa=[], H=[];
  actors.forEach((a,i)=>{
    const st0=story.actors[i], s=st0.pose(f), R=rig(s.p,a.man.prop), e=st0.emo(f);
    const st={F:s.F, cx:R.hip[0], z:ZS[i]};
    const fx=emptyFx();
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,fx,R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,s.p,f);
    S.updateProps(f,i,st,R);
    qa.push({st,R,P:a.man.prop,card:a.card});
    const hR=S.cardW(st,f,R.handR), hL=S.cardW(st,f,R.handL), hd=S.cardW(st,f,R.head);
    H.push({hR,hL,hd});
    const g=glows[i]; g.intensity=phoneOn[i](f)?0.75:0; g.position.set(hR[0],hR[1]+0.12,hR[2]+0.18);
    if(i===1){ ring.visible = f>=E.PROP && f<E.MEET; if(ring.visible){ ring.position.set(hR[0]-0.02,hR[1]+0.01,hR[2]+0.04); ring.rotation.y=-0.4; } }
  });
  // lightning: heads on «іскрила», hands on «руку»
  clearBolt();
  const flick=k=>hash(Math.floor(f/2)*3.7+k)>0.12;
  if(f>=E.ISKR-1 && f<E.ISKR+30 && flick(1)){
    const a=H[0].hd, b=H[1].hd, dx=b[0]-a[0], r=0.22;
    drawBolt([a[0]+Math.sign(dx)*r,a[1]+0.03,a[2]+0.06],[b[0]-Math.sign(dx)*r,b[1]+0.03,b[2]+0.06],f,11,0.14,0.02);
  } else if(f>=E.TOUCH-1 && f<E.TOUCH+18 && flick(2)){
    const a=H[0].hL, b=H[1].hR;
    drawBolt([a[0],a[1]+0.05,a[2]+0.12],[b[0],b[1]+0.05,b[2]+0.12],f,23,0.06,0.012);
  }
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
