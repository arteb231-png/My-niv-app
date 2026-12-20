// scene/date11/main.js — «Моє найгірше побачення тривало одинадцять хвилин» (cafe, 2 actors).
// Past (minutes 1–11) in light sepia, present in full colour. Overlay: minute timer, rewind, «Олю…» bubbles, «АПЧХИ!», title ribbons.
import * as THREE from 'three';
import { rig, sstep } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake } from '../../engine/camera.js';
import { buildStory, TABLE, HERO_X, ANYA_X, ANYA_STAND, CUP } from './story.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';
import { EASE } from '../../engine/motion.js';

const SETTING='cafe';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);
const WORLD={people:'none', animals:'none', air:'auto', dressing:'auto', timeOfDay:'evening', weather:'clear', seed:3, density:0.9, foreground:'auto', horizon:'city', crowd:0, sunbeams:false};
const world=S.buildWorld(WORLD);
const actors=await S.loadActors(['specs/date_me.json','specs/anya.json']);
const IDS=['hook','roses','allergy','name','anya','coffee','left','twist','payoff'];
const T=await loadTiming(S.Q.get('vo')||'out/date11_vo_timing.json',{seconds:30, ids:IDS});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
const {B,E,TOTAL}=story;
actors.forEach((a,i)=>a.man.setLife({talk:story.actors[i].talk||null, faceFx:story.actors[i].faceFx||null}));
const ZS=[TABLE.z+0.02, TABLE.z+0.02];

// the cafe's own cup on this table is replaced by our animated one
S.scene.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.type==='CylinderGeometry'&&Math.abs(o.position.x-(TABLE.x-0.1))<0.03&&Math.abs(o.position.y-0.8)<0.03&&Math.abs(o.position.z-(TABLE.z+0.05))<0.03) o.visible=false; });

// ---------- props ----------
installProps(S,actors);
actors[0].hold('flowers',{hand:'L',from:-10,to:E.take,depth:0.09});
actors[1].hold('flowers',{hand:'L',from:E.take,to:E.back,depth:0.09});
actors[0].hold('flowers',{hand:'L',from:E.back,to:B.twist,depth:0.09});
actors[0].hold('flowers',{hand:'L',from:E.offer-4,to:TOTAL+10,depth:0.09});
const cup=S.prop('cup',CUP[0],CUP[1],CUP[2],{});
const SPL=[]; for(let i=0;i<7;i++){ const m=new THREE.Mesh(new THREE.SphereGeometry(0.018+0.006*(i%3),8,6),S.toon('#6b3e22')); m.visible=false; m.userData.noSolid=true; S.scene.add(m); SPL.push(m); }
// coffee stain on her dress: a soft brown blob decal that rides on her card
const stainTex=S.ctex(128,128,(c,w,h)=>{ c.fillStyle='rgba(92,46,20,0.97)'; c.beginPath();
  for(let i=0;i<=24;i++){ const a=i/24*Math.PI*2, r=w*(0.3+0.07*Math.sin(i*2.3)+0.05*Math.cos(i*3.7)); const x=w/2+Math.cos(a)*r, y=h*0.45+Math.sin(a)*r*0.9; i?c.lineTo(x,y):c.moveTo(x,y); } c.fill();
  c.beginPath(); c.ellipse(w*0.42,h*0.82,w*0.06,h*0.12,0,0,7); c.fill(); c.beginPath(); c.arc(w*0.66,h*0.86,w*0.04,0,7); c.fill();
  c.strokeStyle='rgba(60,32,18,0.8)'; c.lineWidth=3; c.stroke(); });
const stain=new THREE.Mesh(new THREE.PlaneGeometry(0.24,0.24),new THREE.MeshBasicMaterial({map:stainTex,alphaTest:0.5,side:THREE.DoubleSide}));
stain.visible=false; stain.userData.noSolid=true; S.scene.add(stain);
const stainK=f=> f<E.rw1-2 ? 1 : (f>=E.stain && f<B.twist) ? EASE.out(Math.min(1,(f-E.stain)/10)) : 0;
const cupTip=f=> (f<E.knock||f>=B.twist) ? 0 : Math.min(1.45, 1.45*EASE.out(Math.min(1,(f-E.knock)/7)));

installCollisions(S, actors, i=>story.actors[i].pose, {z:ZS});

// ---------- camera ----------
const AI=S.actorInfo;
const me=actorSubject(AI[0],HERO_X,ZS[0],{id:0}), her=actorSubject(AI[1],ANYA_X,ZS[1],{id:1}), herUp=actorSubject(AI[1],ANYA_STAND,ZS[1],{id:1});
const both=groupSubject(me,her), bothUp=groupSubject(me,herUp), cupS=pointSubject([CUP[0]+0.12,CUP[1]+0.08,CUP[2]],0.36);
const cam=autoCamera([
  {at:0,           size:'WS',     subj:bothUp, first:'push', move:'push', az:18, label:'hook: minute 11'},
  {at:B.roses,     size:'MS',     subj:both,   move:'push',  az:30, cut:'scene', label:'minute 1: roses'},
  {at:E.take-4,    size:'MS',     subj:her,    move:'push',  az:26, label:'she smells the roses'},
  {at:B.name,      size:'MS',     subj:me,     move:'push',  az:16, label:'minute 6: «Олю»'},
  {at:B.anya,      size:'CU',     subj:her,    move:'push',  az:28, cut:'reaction', label:'«Я Аня.»'},
  {at:B.coffee,    size:'MS',     subj:both,   move:'drift', az:14, label:'minute 9'},
  {at:E.knock-3,   size:'INSERT', subj:cupS,   move:'push',  az:20, cut:'insert', label:'the cup tips'},
  {at:E.look-2,    size:'MCU',    subj:her,    move:'push',  az:24, label:'the stain'},
  {at:B.left,      size:'WS',     subj:bothUp, move:'pull',  az:12, label:'minute 11: she leaves'},
  {at:E.walk0+30,  size:'MCU',    subj:me,     move:'push',  az:28, label:'alone with the roses'},
  {at:B.twist,     size:'WS',     subj:both,   move:'crane', az:24, el:14, cut:'scene', label:'today: 5 years later'},
  {at:B.payoff,    size:'MS',     subj:both,   move:'push',  az:32, label:'roses again'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:E.knock+3,frames:8,amp:0.35});

// ---------- overlay ----------
const OV=document.createElement('canvas'); OV.width=S.W; OV.height=S.H; const g=OV.getContext('2d');
const SC=S.W/1080, INK='#211712', PAPER='#f6ead2';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=(i,s=1)=>{ const x=Math.sin(i*127.1+s*311.7)*43758.5453; return x-Math.floor(x); };
function wobRect(x,y,w,h,r,f,seed){ const t=Math.floor(f/2.5), j=(k)=>(hash(k+seed*13,t)-0.5)*2.2*SC; g.beginPath();
  g.moveTo(x+r+j(1),y+j(2)); g.lineTo(x+w-r+j(3),y+j(4)); g.quadraticCurveTo(x+w,y,x+w+j(5),y+r); g.lineTo(x+w+j(6),y+h-r);
  g.quadraticCurveTo(x+w,y+h,x+w-r,y+h+j(7)); g.lineTo(x+r,y+h+j(8)); g.quadraticCurveTo(x,y+h,x+j(9),y+h-r); g.lineTo(x+j(10),y+r); g.quadraticCurveTo(x,y,x+r+j(1),y+j(2)); g.closePath(); }
function font(px,w=700,fam='"DejaVu Sans", sans-serif'){ g.font=`${w} ${Math.round(px)}px ${fam}`; }
function fitText(txt,maxW,px,w=700,fam){ font(px,w,fam); while(px>10&&g.measureText(txt).width>maxW){ px-=1; font(px,w,fam); } return px; }
const ANCH=[null,null];      // head anchors in screen px, filled per frame in renderFrame (after the camera is applied)

// minute timer (top centre)
function minuteAt(f){ let m=11; for(const t of E.timer) if(f>=t.f) m=t.m; return m; }
function drawTimer(f){ if(f>=B.twist+6) return; const a=f<B.twist?1:1-clamp((f-B.twist)/6,0,1);
  let m=minuteAt(f), rw=f>=E.rw0&&f<E.rw1; if(rw){ const u=(f-E.rw0)/(E.rw1-E.rw0); m=Math.max(1,Math.round(11-10*EASE.inOut(u))); }
  const last=[...E.timer].reverse().find(t=>f>=t.f), pop=last&&!rw?EASE.spring(clamp((f-last.f)/10,0,1)):1, sc=0.8+0.2*pop;
  const w=330*SC, h=96*SC, cx=S.W/2, cy=S.H*0.07;
  g.save(); g.globalAlpha=a; g.translate(cx,cy); g.scale(sc,sc); g.rotate(-0.015);
  g.fillStyle='rgba(20,12,10,0.3)'; wobRect(-w/2+7*SC,-h/2+9*SC,w,h,40*SC,f,80); g.fill();
  g.fillStyle=m>=9?'#f3d7c8':PAPER; wobRect(-w/2,-h/2,w,h,40*SC,f,81); g.fill(); g.strokeStyle=INK; g.lineWidth=4*SC; g.stroke();
  // stopwatch icon
  const ix=-w/2+56*SC; g.lineWidth=4.5*SC; g.beginPath(); g.arc(ix,4*SC,27*SC,0,7); g.stroke(); g.beginPath(); g.moveTo(ix,-23*SC); g.lineTo(ix,-33*SC); g.moveTo(ix-9*SC,-35*SC); g.lineTo(ix+9*SC,-35*SC); g.stroke();
  const ang=-Math.PI/2+(rw?-f*0.9:(m/11)*Math.PI*2); g.beginPath(); g.moveTo(ix,4*SC); g.lineTo(ix+Math.cos(ang)*19*SC,4*SC+Math.sin(ang)*19*SC); g.strokeStyle='#c8453a'; g.stroke();
  g.fillStyle=INK; g.textAlign='center'; g.textBaseline='middle'; font(58*SC,900,'"DejaVu Sans Mono", monospace'); g.fillText(String(m).padStart(2,'0')+':00',36*SC,4*SC);
  g.restore(); }
// rewind wash: ◀◀ + scan lines
function drawRewind(f){ if(f<E.rw0||f>=E.rw1) return; const u=(f-E.rw0)/(E.rw1-E.rw0), a=Math.min(1,u*5,(1-u)*5);
  g.save(); g.globalAlpha=0.22*a; g.fillStyle='#fff6e0'; for(let y=(f*23)%40; y<S.H; y+=40*SC) g.fillRect(0,y,S.W,6*SC); g.restore();
  g.save(); g.globalAlpha=0.9*a; g.translate(S.W/2,S.H*0.46); const s=1+0.06*Math.sin(f*1.3); g.scale(s,s);
  g.fillStyle=PAPER; g.strokeStyle=INK; g.lineWidth=6*SC; for(const dx of [-70,10]){ g.beginPath(); g.moveTo((dx+60)*SC,-60*SC); g.lineTo(dx*SC,0); g.lineTo((dx+60)*SC,60*SC); g.closePath(); g.fill(); g.stroke(); }
  g.restore(); }
// speech bubble anchored over a head
function bubble(f,anc,txt,f0,f1,side=1,seed=90){ if(!anc||f<f0||f>=f1) return; const tin=clamp((f-f0)/6,0,1), tout=clamp((f1-1-f)/4,0,1), a=Math.min(EASE.out(tin),EASE.out(tout)); if(a<=0.01) return;
  const px=fitText(txt,S.W*0.6,50*SC,800); const w=g.measureText(txt).width+60*SC, h=px*1.9;
  let bx=clamp(anc[0]+side*w*0.18-w/2, S.W*0.04, S.W*0.96-w), by=clamp(anc[1]-h-70*SC, S.H*0.14, S.H*0.8);
  const sc=0.85+0.15*EASE.spring(tin); g.save(); g.globalAlpha=a; g.translate(bx+w/2,by+h/2); g.scale(sc,sc); g.translate(-bx-w/2,-by-h/2);
  g.fillStyle='#fffaf0'; g.strokeStyle=INK; g.lineWidth=4.5*SC; wobRect(bx,by,w,h,h*0.45,f,seed); g.fill(); g.stroke();
  const tx=clamp(anc[0],bx+40*SC,bx+w-40*SC); g.beginPath(); g.moveTo(tx-18*SC,by+h-3*SC); g.lineTo(tx+side*6*SC,by+h+44*SC); g.lineTo(tx+16*SC,by+h-3*SC); g.closePath(); g.fill(); g.stroke();
  g.fillStyle='#fffaf0'; g.fillRect(tx-15*SC,by+h-8*SC,30*SC,8*SC);
  g.fillStyle=INK; font(px,800); g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,bx+w/2,by+h/2+2*SC); g.restore(); }
// comic burst «АПЧХИ!»
function burst(f,anc,f0,seed){ const f1=f0+20; if(!anc||f<f0||f>=f1) return; const u=(f-f0)/20, a=Math.min(1,(1-u)*4), s=0.6+0.5*EASE.spring(Math.min(1,u*2.5));
  const cx=clamp(anc[0]-150*SC,S.W*0.2,S.W*0.8), cy=clamp(anc[1]-120*SC,S.H*0.16,S.H*0.7);
  g.save(); g.globalAlpha=a; g.translate(cx,cy); g.rotate(-0.12+0.04*hash(seed)); g.scale(s,s);
  g.beginPath(); for(let i=0;i<=22;i++){ const ang=i/22*Math.PI*2, r=(i%2?150:205)*SC*(0.92+0.16*hash(i,seed)); const x=Math.cos(ang)*r*1.25, y=Math.sin(ang)*r*0.7; i?g.lineTo(x,y):g.moveTo(x,y); }
  g.closePath(); g.fillStyle='#ffe36b'; g.fill(); g.strokeStyle=INK; g.lineWidth=6*SC; g.stroke();
  font(78*SC,900); g.textAlign='center'; g.textBaseline='middle'; g.lineWidth=10*SC; g.strokeStyle='#fffaf0'; g.strokeText('АПЧХИ!',0,4*SC); g.fillStyle='#c8453a'; g.fillText('АПЧХИ!',0,4*SC); g.restore(); }
// title ribbons
const TITLES=[
  {f0:4, f1:E.rw0-2, lines:['Найгірше побачення','тривало 11 хвилин']},
  {f0:B.twist+8, f1:B.payoff+16, lines:['5 років потому']},
  {f0:E.laugh+40, f1:TOTAL+10, lines:['А яке ваше','найгірше побачення?'], big:true},
];
function drawTitles(f){ for(const t of TITLES){ if(f<t.f0||f>=t.f1) continue;
  const tin=clamp((f-t.f0)/9,0,1), tout=clamp((t.f1-1-f)/5,0,1), a=Math.min(EASE.out(tin),EASE.out(tout)); if(a<=0.01) continue;
  const fam='"DejaVu Serif", serif'; let px=(t.big?60:54)*SC; const maxW=S.W*0.84;
  for(const l of t.lines) px=Math.min(px,fitText(l,maxW-60*SC,px,700,fam)); font(px,700,fam);
  const lh=px*1.28, bw=Math.max(...t.lines.map(l=>g.measureText(l).width))+70*SC, bh=lh*t.lines.length+40*SC;
  const cx=S.W/2, cy=S.H*0.135+bh/2-(1-EASE.out(tin))*14*SC;
  g.save(); g.globalAlpha=a; g.translate(cx,cy); g.rotate(-0.012);
  g.fillStyle='rgba(20,12,10,0.3)'; wobRect(-bw/2+8*SC,-bh/2+10*SC,bw,bh,14*SC,f,70); g.fill();
  g.fillStyle=PAPER; wobRect(-bw/2,-bh/2,bw,bh,14*SC,f,71); g.fill(); g.strokeStyle=INK; g.lineWidth=4*SC; g.stroke();
  g.fillStyle=INK; g.textAlign='center'; g.textBaseline='middle'; t.lines.forEach((l,i)=>g.fillText(l,0,-bh/2+20*SC+lh*(i+0.5)));
  g.restore(); } }
function drawOverlay(f){ g.clearRect(0,0,S.W,S.H);
  drawTimer(f); drawRewind(f);
  bubble(f,ANCH[0],'Олю, ти така гарна!',B.name+8,E.olya2-6,1,91);
  bubble(f,ANCH[0],'Правда ж, Олю?',E.olya2-4,B.anya+4,1,92);
  burst(f,ANCH[1],E.sn1,1); burst(f,ANCH[1],E.sn2,2); burst(f,ANCH[1],E.sn3,3);
  drawTitles(f); return true; }
S.POST.setOverlay(OV,drawOverlay);

// past = light sepia; it fades out at «Сьогодні…»
function applyLook(f){ const U=S.POST.mat.uniforms; if(!U.fbSepia) return; const k=f<B.twist?1:1-EASE.inOut(clamp((f-B.twist)/20,0,1));
  const rw=(f>=E.rw0&&f<E.rw1)?1:0; U.fbSepia.value=0.36*k; U.fbVig.value=0.32*k; U.fbGrain.value=0.22*k+0.5*rw; }

const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;
window.META={collide:S.collide.summary(TOTAL,3,ZS), overlaps:S.collide.overlaps().slice(0,20), camPlan:cam.plan, camCuts:cam.cuts, camWarn:cam.warn, total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, events:E, setting:SETTING, actors:2, vo:T.source||null, placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing, sfx:[]};
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero);
  applyLook(f);
  // the cup tips toward her, coffee flies onto the dress
  cup.rotation.z=-cupTip(f);
  const qa=[];
  actors.forEach((a,i)=>{
    const st0=story.actors[i], s=st0.pose(f), R=rig(s.p,a.man.prop), e=st0.emo(f);
    const st={F:s.F, cx:R.hip[0], z:ZS[i]};
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,emptyFx(),R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,s.p,f);
    S.updateProps(f,i,st,R);
    const hp=S.project(S.cardW(st,f,[R.head[0],R.head[1]+(a.man.prop.HR||0.2)])); ANCH[i]=hp[2]<1?hp:null;
    if(i===1){
      const tp=[R.hip[0]*0.45+R.neck[0]*0.55, R.hip[1]*0.45+R.neck[1]*0.55], w=S.cardW(st,f,tp), n=S.cardNormal(f), k=stainK(f);
      stain.visible=k>0.01; stain.position.set(w[0]+n[0]*0.03,w[1],w[2]+n[2]*0.03); stain.rotation.set(0,S.yawCard(f),0); stain.scale.setScalar(Math.max(0.01,k));
      for(let j=0;j<SPL.length;j++){ const u=(f-E.splash-j*0.6)/7; const on=u>=0&&u<1; SPL[j].visible=on; if(!on) continue;
        const x0=CUP[0]+0.06, y0=CUP[1]+0.05, x1=w[0]+(hash(j,4)-0.5)*0.08, y1=w[1]+(hash(j,5)-0.5)*0.1;
        SPL[j].position.set(x0+(x1-x0)*u, y0+(y1-y0)*u+0.18*Math.sin(Math.PI*u), CUP[2]+(w[2]+n[2]*0.04-CUP[2])*u); }
    }
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
