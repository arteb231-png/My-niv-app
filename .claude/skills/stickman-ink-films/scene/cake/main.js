// scene/cake/main.js — «Солоний тортик»: kitchen, boy + sister + dad. Props: cake with candle, salt & sugar jars, plant on a stand, birthday banner.
import * as THREE from 'three';
import { rng } from '../../engine/motion.js';
const SRAND=rng('cake-plaque');   // seeded: a resumed render draws the same texture (never Math.random in a film)
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { dust } from '../../engine/fx.js';
import { loadTiming } from '../../engine/timeline.js';
import { fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';
import { buildStory } from './story.js';

const SETTING='kitchen';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);
const actors=await S.loadActors(['specs/cake_boy.json', 'specs/cake_sis.json', 'specs/cake_dad.json']);
const T=await loadTiming(S.Q.get('vo')||'scene/cake/vo_timing.json',{seconds:30, ids:['hook','plan','jars','proud','bite','plant','ask']});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
// LIFE: face FX (storykit fx) — «Тато почервонів, як буряк!» = red face on the hook and again after the salty bite; sweat on the kids' fear
{ const W_=story.words; actors[2].man.setFaceFx(faceFx(fx('red_face',0,70), fx('red_face',W_.COUGH,W_.COUGH+90), fx('steam',W_.COUGH+20,W_.COUGH+70)));
  actors[0].man.setFaceFx(faceFx(fx('sweat',W_.COUGH+6,W_.COUGH+80))); actors[1].man.setFaceFx(faceFx(fx('exclamation',W_.COUGH+4,W_.COUGH+34))); }
const {B,TOTAL,at}=story; const N=actors.length;
const ZS=[0.0, 0.04, -0.04];
const {toon,ctex,scene}=S;
const INK='#211712';

// ---------- props ----------
const grp=(x,y,z)=>{ const g=new THREE.Group(); g.position.set(x,y,z); S.add(g); return g; };
const mesh=(geo,mat,x,y,z,parent)=>{ const m=new THREE.Mesh(geo,typeof mat==='string'?toon(mat):mat); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; (parent||scene).add(m); return m; };
// small table in the action area (between sister and dad), checked cloth
const cloth=ctex(128,128,(g,w,h)=>{ g.fillStyle='#f6efe2'; g.fillRect(0,0,w,h); g.fillStyle='rgba(60,110,190,0.5)'; for(let i=0;i<4;i++){ g.fillRect(i*32,0,16,h); g.fillRect(0,i*32,w,16); } },[2,2]);
const TX=0.34, TZ=-0.5, TH=0.62;
mesh(new THREE.BoxGeometry(0.62,0.04,0.5),toon('#ffffff',{map:cloth}),TX,TH,TZ);
for(const [dx,dz] of [[-0.26,-0.2],[0.26,-0.2],[-0.26,0.2],[0.26,0.2]]) mesh(new THREE.BoxGeometry(0.04,TH,0.04),'#7a5232',TX+dx,TH/2,TZ+dz);
// the cake: two layers, cream, pink icing, candle
const cake=new THREE.Group(); cake.position.set(TX,TH+0.02,TZ); scene.add(cake);
mesh(new THREE.CylinderGeometry(0.2,0.22,0.02,28),'#f4f1ea',0,0.01,0,cake);
mesh(new THREE.CylinderGeometry(0.17,0.17,0.11,28),'#c98a4b',0,0.075,0,cake);
mesh(new THREE.CylinderGeometry(0.172,0.172,0.035,28),'#f6a8c4',0,0.13,0,cake);
mesh(new THREE.CylinderGeometry(0.12,0.12,0.08,28),'#d89a58',0,0.185,0,cake);
mesh(new THREE.CylinderGeometry(0.122,0.122,0.03,28),'#f6a8c4',0,0.225,0,cake);
for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; mesh(new THREE.SphereGeometry(0.018,8,6),i%2?'#e0463a':'#ffffff',Math.cos(a)*0.1,0.245,Math.sin(a)*0.1,cake); }
mesh(new THREE.CylinderGeometry(0.012,0.012,0.12,8),'#4aa3df',0,0.3,0,cake);
const flame=mesh(new THREE.SphereGeometry(0.022,8,6),new THREE.MeshBasicMaterial({color:'#ffd24a'}),0,0.375,0,cake); flame.scale.y=1.6;
// salt & sugar jars on a small side table front-left (identical glass jars, paper labels) — kept in FRONT of the actors so the camera never has to fly through them
const JX=-1.38, JZ=-0.28, JH=0.6;
mesh(new THREE.BoxGeometry(0.5,0.04,0.36),'#9a6a3e',JX,JH,JZ);
for(const [dx,dz] of [[-0.21,-0.14],[0.21,-0.14],[-0.21,0.14],[0.21,0.14]]) mesh(new THREE.BoxGeometry(0.035,JH,0.035),'#7a5232',JX+dx,JH/2,JZ+dz);
const jar=(x,label)=>{ const g=new THREE.Group(); g.position.set(x,JH+0.02,JZ); scene.add(g);
  mesh(new THREE.CylinderGeometry(0.09,0.09,0.22,18),new THREE.MeshToonMaterial({color:'#e8f2f6',transparent:true,opacity:0.55}),0,0.11,0,g);
  mesh(new THREE.CylinderGeometry(0.075,0.075,0.15,18),label==='СІЛЬ'?'#fbfbfb':'#fff6dc',0,0.08,0,g);
  mesh(new THREE.CylinderGeometry(0.095,0.095,0.035,18),'#b5483a',0,0.235,0,g);
  const t=ctex(128,64,(c,w,h)=>{ c.fillStyle='#fbf3df'; c.fillRect(0,0,w,h); c.strokeStyle=INK; c.lineWidth=4; c.strokeRect(2,2,w-4,h-4); c.fillStyle=INK; c.font='bold 34px DejaVu Sans'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(label,w/2,h/2+2); });
  const lab=new THREE.Mesh(new THREE.PlaneGeometry(0.13,0.065),new THREE.MeshBasicMaterial({map:t})); lab.position.set(0,0.1,0.091); g.add(lab); return g; };
jar(JX-0.12,'ЦУКОР'); jar(JX+0.12,'СІЛЬ');
// plant in a pot on a stand, right side
const PX=1.5, PZ=-0.6;
mesh(new THREE.CylinderGeometry(0.03,0.03,0.5,8),'#6b4a30',PX,0.25,PZ);
mesh(new THREE.CylinderGeometry(0.2,0.2,0.03,16),'#8a5a32',PX,0.51,PZ);
const pot=new THREE.Group(); pot.position.set(PX,0.525,PZ); scene.add(pot);
mesh(new THREE.CylinderGeometry(0.13,0.1,0.2,16),'#c0643a',0,0.1,0,pot);
for(let i=0;i<7;i++){ const a=i/7*Math.PI*2; const lf=mesh(new THREE.SphereGeometry(0.09,10,8),i%2?'#4f9a3c':'#5fb046',Math.cos(a)*0.11,0.3+0.06*(i%3),Math.sin(a)*0.11,pot); lf.scale.set(1,1.7,0.5); lf.rotation.z=-Math.cos(a)*0.6; lf.rotation.x=Math.sin(a)*0.6; }
// dad's slice (held in his hand once he has bitten)
const slice=new THREE.Group(); scene.add(slice);
mesh(new THREE.BoxGeometry(0.09,0.07,0.08),'#e0b070',0,0,0,slice);
mesh(new THREE.BoxGeometry(0.092,0.018,0.082),'#f6a8c4',0,0.04,0,slice);
// birthday banner on the back wall
const ban=ctex(1024,200,(g,w,h)=>{ g.fillStyle='#f7e7b8'; g.beginPath(); g.moveTo(10,16); g.lineTo(w-10,10); g.lineTo(w-16,h-14); g.lineTo(16,h-8); g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=9; g.stroke();
  g.fillStyle='#c8322a'; g.font='bold 70px DejaVu Sans'; g.textAlign='center'; g.textBaseline='middle'; g.lineWidth=7; g.strokeText('З ДНЕМ НАРОДЖЕННЯ!',w/2,h/2+6); g.fillText('З ДНЕМ НАРОДЖЕННЯ!',w/2,h/2+6); });
const banner=new THREE.Mesh(new THREE.PlaneGeometry(2.0,0.42),new THREE.MeshBasicMaterial({map:ban,transparent:true})); banner.position.set(-0.75,2.32,-3.08); scene.add(banner);

// ---------- A/B plate «1 — сказати / 2 — промовчати» ----------
const camera=S.camera; scene.add(camera);
const PLW=1024, PLH=720;
const plaqueTex=ctex(PLW,PLH,(g,w,h)=>{ const R=(a,b)=>a+(b-a)*SRAND();
  g.fillStyle='#f6ead0'; g.beginPath(); g.moveTo(30,40); g.lineTo(w-26,24); g.lineTo(w-38,h-30); g.lineTo(22,h-44); g.closePath(); g.fill();
  g.strokeStyle=INK; g.lineWidth=14; g.lineJoin='round'; g.stroke();
  for(let i=0;i<600;i++){ g.fillStyle='rgba(120,90,60,'+R(0.02,0.07)+')'; g.fillRect(R(30,w-40),R(40,h-50),R(1,4),R(1,4)); }
  const row=(y,num,word,col)=>{ g.save(); g.translate(150,y); g.fillStyle=col; g.beginPath(); g.arc(0,0,98,0,7); g.fill(); g.lineWidth=12; g.strokeStyle=INK; g.stroke();
    g.fillStyle='#fff8ea'; g.font='bold 150px DejaVu Sans, sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(num,0,8); g.lineWidth=5; g.strokeStyle=INK; g.strokeText(num,0,8); g.restore();
    g.fillStyle=INK; g.font='bold 84px DejaVu Sans, sans-serif'; g.textAlign='left'; g.textBaseline='middle'; g.fillText('— '+word,275,y+6); };
  row(205,'1','сказати','#2f62c4'); row(500,'2',"промовчати",'#d23a2e');
  g.strokeStyle='rgba(33,23,18,0.8)'; g.lineWidth=6; g.beginPath(); g.moveTo(70,352); g.quadraticCurveTo(w/2,340,w-80,356); g.stroke(); });
const plaque=new THREE.Mesh(new THREE.PlaneGeometry(1,PLH/PLW),new THREE.MeshBasicMaterial({map:plaqueTex,transparent:true,alphaTest:0.5,fog:false}));
plaque.userData.nmat=new THREE.ShaderMaterial({uniforms:{map:{value:plaqueTex}},vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D map; varying vec2 vUv; void main(){ if(texture2D(map,vUv).a<0.5) discard; gl_FragColor=vec4(0.5,0.5,1.0,1.0);}'});
plaque.renderOrder=999; plaque.visible=false; camera.add(plaque); S.L0.push(plaque);
const PLATE0=at('ask',0.55);
function placePlaque(f){ const k=clamp((f-PLATE0)/9,0,1); if(k<=0){ plaque.visible=false; return; } plaque.visible=true; const th=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)), asp=camera.aspect;
  const back=1+2.70158*Math.pow(k-1,3)+1.70158*Math.pow(k-1,2); const W_=2*th*asp*0.86*back; plaque.scale.set(W_,W_,1); plaque.position.set(0,-th*0.2,-1); plaque.rotation.z=-0.035+0.06*(1-k); }

// ---------- camera (book «ЄДИНА КНИГА ПРАВИЛ» §13–14 via engine/camera.js autoCamera) ----------
// Takes = place + time: the HOOK is a flash-forward (dad already red) -> one motivated hard cut to the past on «Ми з сестрою»;
// then ONE continuous kitchen take where the camera travels beat to beat on key words; a 4-frame whip on the plant gag.
// Shot types: CU, ECU ×2, MS, MCU, WS, INSERT ×3 (cake, jars, plant), crane/pull reveals, push-ins, dutch on the cough.
const AI=S.actorInfo, TL=story.TL, W=(id,w)=>TL.word(id,w), WD=story.words;
const boy=actorSubject(AI[0],-0.66,ZS[0],{id:0}), sis=actorSubject(AI[1],-0.02,ZS[1],{id:1}), dad=actorSubject(AI[2],0.62,ZS[2],{id:2});
const kids=groupSubject(boy,sis), all3=groupSubject(boy,sis,dad);
const cakeP=pointSubject([TX,TH+0.2,TZ],0.5), jarsP=pointSubject([JX,JH+0.14,JZ],0.42), plantP=pointSubject([PX,0.86,PZ],0.5);
const cam=autoCamera([
  {at:0, size:'CU', subj:dad, first:'flyin', move:'push', az:24, label:'hook CU dad'},                              // first frame already moving (§13.12)
  {at:W('hook','буряк'), size:'ECU', subj:dad, move:'push', az:20, k:0.6, label:'ECU «буряк»'},
  {at:B.plan, size:'MS', subj:kids, cut:true, move:'drift', az:30, label:'cut: MS kids (past)'},                     // time jump = motivated cut (§14.1)
  {at:W('plan','пиріг'), size:'INSERT', subj:cakeP, move:'push', az:22, label:'INSERT cake «пиріг»'},
  {at:W('plan','народження'), size:'WS', subj:kids, move:'crane', az:32, dy:0.1, trans:16, label:'WS crane «день народження»'},
  {at:W('jars','сіль'), size:'INSERT', subj:jarsP, move:'arc', az:18, label:'INSERT jars «сіль і цукор»'},
  {at:W('jars','однакових'), size:'MCU', subj:boy, whip:true, move:'push', az:30, label:'whip back: MCU boy «однакових»'},
  {at:W('proud','Пиріг'), size:'MS', subj:groupSubject(boy,sis,cakeP), move:'drift', az:24, dx:-0.12, label:'MS kids+cake'},
  {at:W('proud','Навіть'), size:'WS', subj:all3, move:'pull', az:28, label:'WS reveal dad «навіть»'},
  {at:WD.BITE, size:'MS', subj:groupSubject(dad,cakeP), move:'push', az:22, label:'MS dad bites'},
  {at:WD.SMILE, size:'MCU', subj:dad, move:'push', az:30, label:'MCU dad smiles'},
  {at:WD.COUGH, size:'CU', subj:dad, move:'push', az:24, k:0.5, label:'CU cough'},
  {at:B.plant, size:'MS', subj:groupSubject(dad,plantP), move:'flyby', az:30, label:'MS dad + plant'},
  {at:W('plant','вазону'), size:'INSERT', subj:plantP, whip:true, move:'push', az:16, label:'whip: INSERT plant «вазону»'},
  {at:W('ask','То'), size:'WS', subj:all3, move:'crane', az:30, label:'WS crane «сказати?»'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
impactShake(S,{at:WD.COUGH,frames:12,amp:0.6});      // shake ONLY on the impact, ≤ 0.5 s (§13.11)
dutch(S,{from:WD.COUGH+2,to:WD.COUGH+34,deg:6});     // comic instability 0.5–1.5 s (§13.4)

const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;
// SFX cues (tools/sfx.py cues --scene cake): story events; camera whips are added automatically from camPlan
const SFX=[{f:WD.BITE,name:'pop',gain:-2},{f:WD.COUGH,name:'cough'},{f:WD.COUGH+2,name:'thud',gain:-6},{f:W('plant','вазону')+6,name:'pour',gain:-3},{f:PLATE0,name:'ding'}];
window.META={sfx:SFX, total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, setting:SETTING, actors:N, vo:T.source||null, placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing, plate:PLATE0, camPlan:cam.plan, camWarn:cam.warn};
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero);
  flame.scale.x=flame.scale.z=1+0.12*Math.sin(f*0.7);
  const qa=[]; let dadHand=null, dadSt=null;
  actors.forEach((a,i)=>{
    const st0=story.actors[i], vis=st0.vis(f);
    a.card.visible=vis;
    const s=st0.pose(f), R=rig(s.p,a.man.prop), e=st0.emo(f);
    const st={F:s.F, cx:R.hip[0], z:ZS[i]};
    const fx=emptyFx();
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,fx,R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,vis?s.p:{...s.p,footL:[s.p.footL[0],1,0],footR:[s.p.footR[0],1,0]},f);
    if(vis) qa.push({st,R,P:a.man.prop,card:a.card});
    if(i===2){ dadHand=S.cardW(st,f,R.handL); dadSt=st; }
  });
  // slice in dad's left hand from the proud presentation until he leaves it in the plant
  const hasSlice = f>=story.dadIn[1] && f< B.plant+34 && f>=B.plan;
  if(hasSlice && dadHand){ const n=S.cardNormal(f); slice.visible=true; slice.position.set(dadHand[0]+n[0]*0.1, dadHand[1]+0.03, dadHand[2]+n[2]*0.1); }
  else if(f>=B.plant+34){ slice.visible=true; slice.position.set(PX-0.05,0.86,PZ+0.05); }   // left in the plant pot
  else slice.visible=false;
  // cake shrinks? no: a bitten cake stays; candle goes out when dad coughs
  flame.visible = f < story.words.COUGH;
  S.qa(f,qa);
  placePlaque(f);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
