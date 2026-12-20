// scene/chesnist/main.js — «Таймер чесності»: office, Тарас + бос. Two hanging LED boards «ЧЕСНІСТЬ»: Тарас's counts down on every lie,
// the boss's descends from the ceiling for the payoff showing «0» and ringing.
// URL params: &vo=<timing json>  &draft=1  &w=..&h=..
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch, reactionCut, insertCut } from '../../engine/camera.js';
import { EASE, interpolate, spring } from '../../engine/motion.js';
import { buildStory, XT, XB, BOARD_Y } from './story.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';

const SETTING='office';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);
const WORLD={"people":"none","animals":"none","air":"auto","dressing":"auto","timeOfDay":"morning","weather":"clear","seed":2,"density":0.8,"foreground":"auto","horizon":"auto","crowd":0,"sunbeams":true};
const world=S.buildWorld(WORLD);
const actors=await S.loadActors(["specs/hero.json","specs/boss.json"]);
const T=await loadTiming(S.Q.get('vo')||'out/chesnist_vo_timing.json',{seconds:31, ids:['hook','rule','ask1','lie1','ask2','lie2','ask3','lie3','honest','boss','reveal','loop']});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
const {B,E,TOTAL}=story; const N=actors.length;
actors.forEach((a,i)=>a.man.setLife({talk:story.actors[i].talk||null, faceFx:story.actors[i].faceFx||null}));
installProps(S,actors);
const ZS=[0.0, 0.05];
const {toon,scene}=S;

// ---------- props held ----------
actors[1].hold('book',{hand:'R',from:story.actors[1].IN0,to:B.boss-4});          // the boss's folder («папка»)
actors[1].hold('money',{hand:'L',from:E.PREMIA-6,to:E.ZERO-1});                  // «премія» — held out, dropped on «Нуль»
actors[0].hold('mug',{hand:'R',from:0,to:B.rule+6});                              // Тарас's coffee in the hook (he only just arrived…)

// ---------- comic overlays ----------
S.thoughtBubble(actors[0],{icon:'clock',text:'Zzz…',f0:E.LIE2+3,f1:B.ask3+4});       // the truth behind «Пробки!»
S.callout({target:[XB-0.02,0.8,0.12],text:'КРАВАТКА',f0:E.TIE-3,f1:B.lie3+10,dir:'tr'});      // points at the tie (chest), not the face

// ---------- the honesty boards ----------
function makeBoard(x,z,name){
  const g=new THREE.Group(); g.position.set(x,BOARD_Y,z); scene.add(g);
  const W_=0.66, H_=0.32;
  const shell=new THREE.Mesh(new THREE.BoxGeometry(W_+0.06,H_+0.06,0.07),toon('#2b2f36')); shell.castShadow=true; g.add(shell);
  const rim=new THREE.Mesh(new THREE.BoxGeometry(W_+0.1,0.03,0.09),toon('#c9a032')); rim.position.y=H_/2+0.045; g.add(rim);
  const cv=document.createElement('canvas'); cv.width=512; cv.height=248; const ctx=cv.getContext('2d');
  const tex=new THREE.CanvasTexture(cv); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=4;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(W_,H_),new THREE.MeshBasicMaterial({map:tex,toneMapped:false})); face.position.z=0.037; g.add(face);
  // chains to the ceiling (scaled to the current height)
  const chains=[-0.24,0.24].map(dx=>{ const c=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,1,6),toon('#4a4f57')); c.position.x=dx; c.userData.noSolid=true; g.add(c); return c; });
  g.traverse(o=>{ o.userData.noCollide=true; });
  const glow=new THREE.PointLight('#ff5a3a',0,1.6,2); glow.position.set(0,0,0.25); g.add(glow);
  let last='';
  function draw(v,col,sub,subCol,dim){
    const key=[v,col,sub,subCol,dim].join('|'); if(key===last) return; last=key;
    ctx.fillStyle='#0c1013'; ctx.fillRect(0,0,512,248);
    ctx.fillStyle='rgba(255,255,255,0.035)'; for(let yy=0;yy<248;yy+=6) for(let xx=0;xx<512;xx+=6) ctx.fillRect(xx,yy,3,3);   // LED grid
    ctx.fillStyle='#ffcf5a'; ctx.font='bold 40px DejaVu Sans, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('ЧЕСНІСТЬ',256,32);
    ctx.globalAlpha=dim?0.28:1; ctx.fillStyle=col; ctx.shadowColor=col; ctx.shadowBlur=18;
    const txt=String(v)+'%';
    ctx.font=(sub?'bold 118px ':'bold 150px ')+'DejaVu Sans Mono, DejaVu Sans, monospace'; ctx.textAlign=sub?'left':'center';
    ctx.fillText(txt,sub?22:256,150); ctx.shadowBlur=0; ctx.globalAlpha=1;
    if(sub){ ctx.fillStyle=subCol; ctx.shadowColor=subCol; ctx.shadowBlur=14; ctx.font='bold 80px DejaVu Sans, sans-serif'; ctx.textAlign='right'; ctx.fillText(sub,500,152); ctx.shadowBlur=0; }
    ctx.strokeStyle='#3a4048'; ctx.lineWidth=6; ctx.strokeRect(3,3,506,242);
    tex.needsUpdate=true; }
  return {g,draw,chains,glow,name};
}
const boardT=makeBoard(XT,-0.06,'taras'), boardB=makeBoard(XB,-0.01,'boss');
const HC=built.ceiling||3.3;
function setChains(b){ const top=Math.max(0.01,HC-(b.g.position.y+0.2)); b.chains.forEach(c=>{ c.scale.y=top; c.position.y=0.2+top/2; }); }
const colOf=v=> v>=70?'#5dff86': v>=40?'#ffc53a':'#ff4a3a';
// Тарас's board: rolls over 12 frames after each event
const STEPS=[[E.DROP1,100,70],[E.DROP2,70,40],[E.DROP3,40,10],[E.RISE,10,100]];
function valueT(f){ let v=100; for(const [f0,a,b] of STEPS){ if(f>=f0) v=Math.round(interpolate(f,[f0,f0+12],[a,b],{easing:EASE.out})); } return v; }
function updateBoards(f){
  const v=valueT(f);
  let sub=null, subCol='#ff4a3a';
  if(f>=E.MINUS-2 && f<E.MINUS+40) sub='−30';                                  // «мінус тридцять»: the rule shown on the board
  for(const [f0,a,b] of STEPS) if(f>=f0 && f<f0+34){ sub = b>a ? '+90' : '−30'; subCol = b>a ? '#5dff86' : '#ff4a3a'; }
  const blink = v<=10 && f<E.RISE && Math.floor(f/5)%2===0;
  const hit=STEPS.find(([f0])=>f>=f0&&f<f0+16);
  boardT.g.rotation.z = (f<B.rule ? 0.006*Math.sin(f*2.3) : 0) + (hit ? 0.05*Math.sin((f-hit[0])*1.1)*Math.exp(-(f-hit[0])/6) : 0);
  boardT.draw(v,colOf(v),sub,subCol,blink);
  boardT.glow.color.set(colOf(v)); boardT.glow.intensity=0.6;
  setChains(boardT);
  // the boss's board: above the ceiling until «Над босом», descends with a spring, shows 0, flashes on «Нуль»
  const d0=E.BOSSDROP, k = f<d0 ? 0 : spring(f,d0,{damping:9,stiffness:120});
  boardB.g.position.y = BOARD_Y + (1-k)*(HC+0.5-BOARD_Y);
  boardB.g.visible = f>=d0-1;
  boardB.g.rotation.z = f>=d0 ? 0.08*Math.sin((f-d0)*0.5)*Math.exp(-(f-d0)/18) : 0;
  const ring = f>=E.ZERO;
  boardB.draw(0,'#ff4a3a', ring?'!!!':null,'#ff4a3a', ring && Math.floor(f/4)%2===0);
  boardB.glow.intensity = ring ? (Math.floor(f/4)%2===0?0.4:1.6) : 0.6;
  setChains(boardB);
}

installCollisions(S, actors, i=>story.actors[i].pose, {z:ZS});

// ---------- camera (autoCamera, rule book built in) ----------
// Take 1 (front-RIGHT): hook on Тарас + board → INSERT board on «чесність» → WS as the boss walks in («мінус тридцять»).
// Take 2 (front-LEFT, reverse cut on «Звіт»): the questions, lies 1–2.  Take 3 (cut back RIGHT on «краватка»): lie 3, the confession.
// Take 4 (reverse LEFT on «Молодець»): the promise → reveal crane → INSERT boss board on «Нуль» → reaction CU Тарас → loop on the hook framing.
const AI=S.actorInfo, TL=story.TL, W=(id,w)=>TL.word(id,w);
const taras=actorSubject(AI[0],XT,ZS[0],{id:0}), boss=actorSubject(AI[1],XB,ZS[1],{id:1});
const bT=pointSubject([XT,BOARD_Y,-0.06],0.42), bB=pointSubject([XB,BOARD_Y,-0.01],0.42);
const tarasB=groupSubject(taras,bT), all=groupSubject(taras,boss,bT);
const cam=autoCamera([
  {at:0, size:'MS', subj:tarasB, first:'flyin', move:'push', az:22, label:'hook: Тарас під табло'},
  {at:W('hook','чесність')-2, size:'INSERT', subj:bT, move:'push', az:16, label:'INSERT табло «чесність»'},
  {at:W('rule','мінус')-2, size:'WS', subj:all, move:'pull', az:28, label:'WS бос заходить «мінус тридцять»'},
  {at:W('ask1','Звіт')-2, size:'MCU', subj:boss, move:'push', az:-14, cut:'reverse', label:'cut: MCU бос «Звіт?»'},
  {at:W('lie1','Майже')-2, size:'MS', subj:tarasB, move:'drift', az:-20, label:'MS Тарас «Майже!» → 70'},
  {at:W('ask2','запізнився')-2, size:'CU', subj:boss, move:'push', az:-26, label:'CU бос «запізнився?»'},
  {at:W('lie2','Пробки')-2, size:'WS', subj:all, move:'crane', az:-34, label:'WS «Пробки!» + Zzz → 40'},
  {at:W('ask3','краватка')-2, size:'MCU', subj:boss, move:'push', az:16, cut:'reverse', label:'cut: MCU бос «краватка»'},
  {at:W('lie3','Дуже')-2, size:'MS', subj:tarasB, move:'push', az:21, label:'MS Тарас «Дуже!» → 10'},
  {at:W('honest','Чесно')-2, size:'CU', subj:taras, move:'push', az:26, label:'CU Тарас «Чесно?»'},
  {at:W('honest','проспав')-2, size:'MS', subj:tarasB, move:'pull', az:32, label:'MS «проспав» → 100'},
  {at:W('boss','Молодець')-2, size:'MS', subj:boss, move:'push', az:-16, cut:'reverse', label:'cut: MS бос «Молодець!»'},
  {at:W('boss','премія')-2, size:'MCU', subj:boss, move:'push', az:-22, label:'MCU бос «премія!» + гроші'},
  {at:W('reveal','Над')-2, size:'WS', subj:groupSubject(taras,boss,bB), move:'crane', az:-30, label:'WS табло боса опускається'},
  insertCut(W('reveal','Нуль')-2, bB, {az:-14, label:'INSERT «0» дзвонить'}),
  {at:B.loop+2, size:'MS', subj:tarasB, move:'push', az:22, cut:true, label:'loop: MS Тарас під табло, як у кадрі 0'},
  {at:W('loop','чесність')-2, size:'MCU', subj:taras, move:'push', az:20, label:'MCU Тарас «чесність»'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:E.BOSSDROP+6,frames:10,amp:0.45});     // the boss board slams into place
dutch(S,{from:E.ZERO,to:E.ZERO+30,deg:5});

const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;
const SFX=[
  {f:E.DROP1,name:'beep',gain:-6},{f:E.DROP2,name:'beep',gain:-5},{f:E.DROP3,name:'beep',gain:-4},
  {f:E.RISE,name:'ding',gain:-4},{f:E.BOSSDROP,name:'whoosh',gain:-8},{f:E.BOSSDROP+6,name:'thud',gain:-8},{f:E.ZERO,name:'alarm',gain:-8},
];
window.META={sfx:SFX, E, collide:S.collide.summary(TOTAL,3,ZS), overlaps:S.collide.overlaps().slice(0,20), camPlan:cam.plan, camWarn:cam.warn, total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, setting:SETTING, actors:N, vo:T.source||null, placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing};
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero);
  updateBoards(f);
  const qa=[];
  actors.forEach((a,i)=>{
    const st0=story.actors[i], vis=st0.vis(f), s=st0.pose(f), R=rig(s.p,a.man.prop), e=st0.emo(f);
    a.card.visible=vis;
    const st={F:s.F, cx:R.hip[0], z:ZS[i]};
    const fx=emptyFx();
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,fx,R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,vis?s.p:{...s.p,footL:[s.p.footL[0],1,0],footR:[s.p.footR[0],1,0]},f);
    S.updateProps(f,i,st,R);
    if(vis) qa.push({st,R,P:a.man.prop,card:a.card});
  });
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
