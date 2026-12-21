// scene/ne_obertaisia/main.js — «Не обертайся»: a city bus, a guy gets texts from an unknown number that predict the next ten seconds.
// The sender sits right behind him behind a newspaper: his granny, thirty years on this route — and in curlers.
// Cast: hero (seat), granny_curl (seat behind, newspaper), wife (= «жінка з парасолькою», aisle), vusatyi (coffee, by the pole).
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake } from '../../engine/camera.js';
import { buildStory, X, Z } from './story.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';
import { EASE } from '../../engine/motion.js';

const SETTING='bus';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);
const WORLD={"people":"auto","animals":"auto","air":"auto","dressing":"auto","timeOfDay":"day","weather":"clear","seed":7,"density":1.0,"foreground":"auto","horizon":"auto","crowd":0,"sunbeams":"auto"};
const world=S.buildWorld(WORLD);
{ const m=new THREE.Mesh(new THREE.BoxGeometry(16,0.12,7),S.toon('#f0ebe0')); m.position.set(0,2.35,5.6); m.userData.noCollide=true; S.add(m,{cast:false}); }
const actors=await S.loadActors(["specs/hero.json","specs/granny_curl.json","specs/wife.json","specs/vusatyi.json"]);
const T=await loadTiming(S.Q.get('vo')||'out/nob_vo_timing.json',{seconds:40});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
const {B,TOTAL}=story; const N=actors.length; const SA=story.actors;
actors.forEach((a,i)=>a.man.setLife({talk:SA[i].talk||null, faceFx:SA[i].faceFx||null}));
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const hash=(i,k)=>{ const s=Math.sin(i*127.1+k*311.7)*43758.5453; return s-Math.floor(s); };

// ---------- props ----------
installProps(S,actors);
actors[0].hold('phone',{hand:'L'});                                                        // hero: the phone, the whole film
actors[1].hold('newspaper',{hand:'L',s:1.55,text:'НОВИНИ',off:[-0.04,0],to:SA[1].toss,pop:false});   // granny: the newspaper she hides behind…
S.throwProp('newspaper',actors[1],[X.granny+0.55,0,-0.45],SA[1].toss,SA[1].toss+14,{s:1.55,text:'НОВИНИ',arc:0.35,bounces:1,spin:4,hideBefore:true});   // …tossed onto the floor on the reveal
actors[1].hold('phone',{hand:'L',from:SA[1].toss+6,to:SA[1].phoneOff});
actors[3].hold('cup',{hand:'L',to:B.drop});                                                 // vusatyi: coffee #1 (dropped)
actors[3].hold('cup',{hand:'L',from:B.kava-4,to:B.loop-6});                                 // coffee #2 from the bag («А цей завжди з кавою»)
actors[3].hold('phone',{hand:'L',from:B.loop-4});

// umbrella (wife's far hand): furled and hanging like a cane, POPS open on the sneeze
const umb=new THREE.Group(); umb.userData.noCollide=true;
{ const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.011,0.011,0.62,8),S.toon('#3a2e2a')); shaft.position.y=0.31; umb.add(shaft);
  const hook=new THREE.Mesh(new THREE.TorusGeometry(0.045,0.012,6,14,Math.PI),S.toon('#6b3a22')); hook.position.y=0.0; hook.rotation.z=Math.PI; umb.add(hook);
  const furl=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.42,12),S.toon('#c8453a')); furl.position.y=0.42; furl.rotation.z=Math.PI; umb.add(furl); umb.userData.furl=furl;
  const can=new THREE.Group(); can.position.y=0.62; umb.add(can); umb.userData.can=can;
  for(let k=0;k<8;k++){ const m=new THREE.Mesh(new THREE.SphereGeometry(0.46,6,8,k*Math.PI/4,Math.PI/4,0,Math.PI/2),S.toon(k%2?'#f4efe6':'#c8453a',{side:THREE.DoubleSide})); m.scale.y=0.5; can.add(m); }
  const tip=new THREE.Mesh(new THREE.SphereGeometry(0.02,8,6),S.toon('#3a2e2a')); tip.position.y=0.24; can.add(tip); }
S.add(umb,{cast:true});

// coffee #1: falls from the hand, lands, the cup rolls on its side; a brown puddle spreads
const cupFall=new THREE.Group(); { const c=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.034,0.12,14),S.toon('#f4efe6')); c.position.y=0.06; cupFall.add(c);
  const lid=new THREE.Mesh(new THREE.CylinderGeometry(0.048,0.048,0.015,14),S.toon('#2a2220')); lid.position.y=0.125; cupFall.add(lid);
  const sl=new THREE.Mesh(new THREE.CylinderGeometry(0.047,0.042,0.04,14),S.toon('#8a5a32')); sl.position.y=0.06; cupFall.add(sl); }
cupFall.visible=false; cupFall.userData.noCollide=true; S.add(cupFall);
const puddle=new THREE.Mesh(new THREE.CircleGeometry(0.26,28),new THREE.MeshBasicMaterial({color:'#2b1a10',transparent:true,opacity:0.92}));
puddle.rotation.x=-Math.PI/2; puddle.scale.set(1,0.62,1); puddle.visible=false; puddle.userData.noCollide=true; S.add(puddle,{cast:false,recv:false});
const drops=[...Array(7)].map((_,k)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(0.009+0.006*hash(k,3),8,6),new THREE.MeshBasicMaterial({color:'#5a3418'})); m.visible=false; m.userData.noCollide=true; S.add(m,{cast:false}); return m; });

// poplar fluff («Тут тополі»): white tufts drifting through the bus; one floats to the woman's nose before the sneeze
const fluff=[...Array(34)].map((_,k)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(0.012+0.012*hash(k,1),8,6),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0.95}));
  m.userData={noCollide:true,x0:-1.6+5.4*hash(k,2),y0:0.95+1.1*hash(k,4),z0:-1.15+1.6*hash(k,5),ph:6.28*hash(k,6),sp:0.6+0.8*hash(k,7)}; S.add(m,{cast:false,recv:false}); return m; });
const nose=new THREE.Mesh(new THREE.SphereGeometry(0.022,10,8),new THREE.MeshBasicMaterial({color:'#ffffff'})); nose.userData.noCollide=true; S.add(nose,{cast:false,recv:false});
const fluffOn=f=>Math.max(cl((B.achoo+30-f)/14)*cl((f+10)/10), cl((f-(B.poplar-24))/12)*cl((B.bump+40-f)/16));

// ---------- overlays ----------
const SND='Невідомий номер', ts=1.6, PH={textScale:ts,scale:0.9,fit:true,avoid:false,y:0.17};
S.phoneScreen({sender:SND,f0:-8,f1:B.who+34,time:'08:14',typing:[0,B.hookMsg],...PH,messages:[{text:'Не обертайся.',at:B.hookMsg}]});
S.phoneScreen({side:'left',sender:SND,f0:B.woman-8,f1:B.achoo-8,time:'08:14',...PH,messages:[{text:'Не обертайся.'},{text:'Жінка з парасолькою зараз чхне.',at:B.woman}]});
S.phoneScreen({sender:SND,f0:B.driver-6,f1:B.brake-6,time:'08:15',...PH,messages:[{text:'Водій різко загальмує.',at:B.driver}]});
S.phoneScreen({side:'left',sender:SND,f0:B.vus-10,f1:B.drop-6,time:'08:15',...PH,messages:[{text:'А вусатий впустить каву.',at:B.vus-6}]});
S.phoneScreen({side:'left',sender:SND,f0:B.want-6,f1:B.turn-16,time:'08:16',...PH,typing:[B.want+40,B.next],
  messages:[{text:'Чого ти хочеш?!',me:true,at:B.want+2},{text:'Вийди на наступній…',at:B.next},{text:'…і купи хліба.',at:B.bread-14}]});
S.counter({from:0,to:30,rise:20,f0:B.thirty-3,f1:B.thirty+66,label:'років на маршруті',style:'score',pos:'top-left'});
S.phoneScreen({side:'right',sender:SND,f0:B.loop+6,f1:TOTAL+5,time:'08:21',...PH,typing:[B.loop+6,B.last],messages:[{text:'Не обертайся.',at:B.last}]});

// ---------- collisions ----------
const ZS=Z;
installCollisions(S, actors, i=>SA[i].pose, {z:ZS});

// ---------- camera ----------
// seated actors: their heads are lower than a standing actor's, so the subject is lifted down by (seat hip - standing hip)
const AI=S.actorInfo, hipStand=i=>{ const P=actors[i].man.prop; return P.LTH+P.LSH+0.03; };
const seatY=i=>0.56-hipStand(i);
const hero=actorSubject(AI[0],X.hero,ZS[0],{id:0,y:seatY(0)}), heroUp=actorSubject(AI[0],X.hero,ZS[0],{id:0});
const gran=actorSubject(AI[1],X.granny,ZS[1],{id:1,y:seatY(1)});
const wife=actorSubject(AI[2],X.wife,ZS[2],{id:2}), vus=actorSubject(AI[3],X.vus,ZS[3],{id:3});
const cam=autoCamera([
  // TAKE 1 — front-right: the guy, the phone, and the newspaper right behind him
  {at:0, size:'MS', subj:groupSubject(hero,gran), move:'push', az:40, zoom:1.22, label:'hook: phone + newspaper behind'},
  {at:B.hookMsg, size:'MCU', subj:hero, move:'push', az:36, label:'Не обертайся'},
  {at:B.woman, size:'MCU', subj:wife, move:'drift', az:30, label:'жінка з парасолькою'},
  {at:B.achoo-26, size:'MS', subj:wife, move:'drift', az:28, label:'чхне'},
  // TAKE 2 — front-left: the brake, the coffee
  {at:B.driver, size:'WS', subj:groupSubject(wife,vus), move:'drift', az:-24, cut:'reverse', carry:'slide', label:'водій загальмує'},
  {at:B.vus, size:'MS', subj:vus, move:'push', az:-26, label:'вусатий'},
  {at:B.drop-22, size:'INSERT', subj:pointSubject([X.vus-0.24,1.02,ZS[3]],0.5), move:'push', az:-26, label:'каву'},
  // TAKE 3 — front-right: he answers
  {at:B.want, size:'MCU', subj:hero, move:'push', az:28, cut:'reaction', label:'Чого ти хочеш?!'},
  {at:B.bread, size:'CU', subj:hero, move:'push', az:28, label:'купи хліба'},
  // TAKE 4 — front-left: he turns — granny
  {at:B.turn, size:'MS', subj:groupSubject(heroUp,gran), move:'drift', az:-22, zoom:1.15, cut:'reverse', carry:'slide', label:'обернувся'},
  {at:B.gr, size:'MS', subj:gran, move:'push', az:-24, label:'Онучку'},
  {at:B.thirty, size:'MCU', subj:gran, move:'push', az:-26, label:'тридцять'},
  {at:B.poplar, size:'MCU', subj:gran, move:'arc', az:-30, label:'тополі'},
  // TAKE 5 — front-right: the pothole, the coffee guy
  {at:B.bump-6, size:'WS', subj:groupSubject(wife,vus), move:'drift', az:24, cut:'reverse', label:'яма'},
  {at:B.cup2, size:'MS', subj:vus, move:'push', az:26, label:'цей з кавою'},
  // TAKE 6 — front-left: «why?» → the punchline
  {at:B.why, size:'CU', subj:heroUp, move:'push', az:-26, cut:'reaction', label:'обертатися чого?'},
  {at:B.curl-12, size:'CU', subj:gran, move:'push', az:-28, label:'бігуді'},
  // TAKE 7 — front-right: the loop
  {at:B.loop, size:'MS', subj:vus, move:'push', az:28, cut:'reverse', label:'вусатому прийшло'},
  {at:B.last-10, size:'MCU', subj:vus, move:'push', az:28, label:'Не обертайся'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:B.brake,frames:10,amp:0.5});
impactShake(S,{at:B.bump,frames:8,amp:0.35});

// bus speed: the outside slides past; it nearly stops on the brake and picks up again
const busPos=f=>{ const v=g=>g<B.brake?1:g<B.brake+10?1-0.85*EASE.out((g-B.brake)/10):g<B.brake+70?0.15+0.85*EASE.inOut((g-B.brake-10)/60):1;
  let s=0; const step=2; for(let g=0;g<f;g+=step) s+=v(g)*Math.min(step,f-g); return s; };

const prev=(i,f)=> f>0 ? rig(SA[i].pose(f).p, actors[i].man.prop) : null;
const wifeHandAt=(f)=>null;
window.META={collide:S.collide.summary(TOTAL,3,ZS), overlaps:S.collide.overlaps().slice(0,20), camPlan:cam.plan, camWarn:cam.warn, total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, setting:SETTING, actors:N, vo:T.source||null, placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing};
window.renderFrame=async function(f,heroF){
  S.applyCamera(f,heroF);
  if(built&&built.busScroll) built.busScroll(busPos(f));
  const qa=[], W={};
  actors.forEach((a,i)=>{
    const st0=SA[i], s=st0.pose(f), R=rig(s.p,a.man.prop), e=st0.emo(f);
    const st={F:s.F, cx:R.hip[0], z:ZS[i]};
    const fx=emptyFx();
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,fx,R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,s.p,f);
    S.updateProps(f,i,st,R);
    W[i]={st,R};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  // ---- umbrella in the wife's far hand ----
  { const {st,R}=W[2], hw=S.cardW(st,f,R.handR), n=S.cardNormal(f), u=f-SA[2].umbrella;
    const open=u<0?0:EASE.spring(cl(u/9)), flip=u<0?0:EASE.out(cl(u/5));
    umb.position.set(hw[0]-n[0]*0.03,hw[1],hw[2]-n[2]*0.03);
    umb.rotation.set(0,S.yawCard(f),Math.PI*(1-flip)+(-0.25)*flip);    // hanging down (cane) -> up over her head, tilted back
    umb.userData.furl.visible=open<0.35; umb.userData.can.visible=open>0.02;
    const sc=Math.max(0.02,open); umb.userData.can.scale.set(sc,Math.max(0.02,open*1.0),sc); }
  // ---- coffee #1: fall + puddle ----
  { const fd=B.drop; if(f<fd){ cupFall.visible=false; puddle.visible=false; drops.forEach(d=>d.visible=false); }
    else { const s=SA[3].pose(fd), R=rig(s.p,actors[3].man.prop), st={F:s.F,cx:R.hip[0],z:ZS[3]}; const h=S.cardW(st,fd,R.handL), n=S.cardNormal(fd);
      const p0=[h[0]+n[0]*0.07,h[1]-0.06,h[2]+n[2]*0.07], p1=[X.vus-0.62,0,0.3], T1=11, u=f-fd;
      cupFall.visible=true;
      if(u<T1){ const t=u/T1; cupFall.position.set(p0[0]+(p1[0]-p0[0])*t, p0[1]*(1-t*t), p0[2]+(p1[2]-p0[2])*t); cupFall.rotation.set(0.4*t,0,-2.2*t); }
      else { const v=Math.min(1,(u-T1)/10); cupFall.position.set(p1[0]-0.12*EASE.out(v),0.045,p1[2]+0.04*v); cupFall.rotation.set(0,0.3,-Math.PI/2-0.1*Math.sin(Math.min(1,(u-T1)/14)*Math.PI*2)*(1-v)); }
      const pu=u-T1; puddle.visible=pu>=0; if(pu>=0){ const k=0.25+0.75*EASE.out(cl(pu/10)); puddle.position.set(p1[0]-0.02,0.006,p1[2]+0.02); puddle.scale.set(k,k*0.62,1); }
      drops.forEach((d,k)=>{ const a=pu/9; d.visible=pu>=0&&a<1; if(!d.visible) return; const ang=k/7*Math.PI*2+0.4, r=0.1+0.22*a*(0.6+0.6*hash(k,9));
        d.position.set(p1[0]+Math.cos(ang)*r, 0.02+0.32*Math.sin(Math.PI*a)*(0.5+hash(k,8)), p1[2]+Math.sin(ang)*r*0.5); }); } }
  // ---- fluff ----
  { const on=fluffOn(f);
    fluff.forEach((m,k)=>{ const d=m.userData; m.visible=on>0.02; if(!m.visible) return; const t=f*d.sp;
      let x=d.x0+0.0016*t+0.18*Math.sin(t*0.011+d.ph); x=-1.6+(((x+1.6)%5.4)+5.4)%5.4;
      m.position.set(x,d.y0+0.08*Math.sin(t*0.017+d.ph*1.3)-0.0004*((t*0.7)%300),d.z0+0.1*Math.sin(t*0.009+d.ph)); m.scale.setScalar(on); });
    // the one that finds her nose: drifts in from above-left, sits at the nose, blown off by the sneeze
    const {st,R}=W[2], nw=S.cardW(st,f,[R.head[0]-0.17,R.head[1]-0.02]), a0=B.achoo-44, a1=B.achoo-6;
    nose.visible=f>=a0-12&&f<B.achoo+12;
    if(nose.visible){ const t=EASE.inOut(cl((f-a0)/(a1-a0))), sx=nw[0]-0.7, sy=nw[1]+0.35, b=cl((f-B.achoo)/10);
      nose.position.set(sx+(nw[0]-sx)*t-1.4*b, sy+(nw[1]-sy)*t+0.06*Math.sin(f*0.12)*(1-t)+0.3*b, nw[2]+0.06); nose.scale.setScalar(Math.min(1,(f-a0+12)/10)*(1-b*0.7)); } }
  { const it=S.propThrows[0]; if(it&&f>=it.f0){ const u=cl((f-it.f0)/14); it.p.rotation.x=-Math.PI/2*EASE.out(u); } }   // the tossed newspaper lands flat
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
