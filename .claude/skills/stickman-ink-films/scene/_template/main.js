// scene/{{NAME}}/main.js — film scene scaffolded by make_scene.py (setting: {{SETTING}}, actors: {{CHARS}}).
// Hybrid style: flat hand-inked 2D characters on cards, billboarded 60% toward the camera, inside a volumetric 3D ink/paper world.
// URL params: ?a=specs/<a>.json&b=...&c=...  &vo=<timing json>  &draft=1  &w=..&h=.. (render.py --aspect / --draft)
import * as THREE from 'three';
import { rig, sstep } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { stars, dust, makeLeaves, shake } from '../../engine/fx.js';
import { loadTiming } from '../../engine/timeline.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch, punchIn } from '../../engine/camera.js';
import { buildStory } from './story.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';

const SETTING='{{SETTING}}';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);
// WORLD (engine/world.js) — 3-plane world: foreground parallax at the frame edges, textured midground + seeded clutter,
// layered horizon / real window views, ambient life (clouds, sway, birds, dust, crowd), time of day, sunbeams, weather.
// Keys: timeOfDay morning|day|sunset|evening|night · weather clear|rain|snow|fog|leaves · seed · density 0..2 · foreground auto|none|branch|fence|
// doorframe|table_edge|chair_back|shelf_edge|hanging_lamp|bus_rail · horizon auto|village|city|hills|field|coast · crowd 0..12 · sunbeams auto|true|false.
// URL overrides: &time=night&weather=rain&seed=3&density=1.2&fg=branch&horizon=hills&crowd=6&beams=1   (&world=0 = old plain look)
const WORLD={{WORLD}};
const world=S.buildWorld(WORLD);
const actors=await S.loadActors({{DEFAULTS}});
const T=await loadTiming(S.Q.get('vo')||'{{VO}}',{seconds:{{SECONDS}}, ids:['hook','meet','react','bye']});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
const {B,TOTAL}=story; const N=actors.length;
// LIFE: lip-sync + face FX tracks from story.js (auto-blink + idle breathing are on by default; man.setLife({blink:false,breathe:0}) to stop)
actors.forEach((a,i)=>a.man.setLife({talk:story.actors[i].talk||null, faceFx:story.actors[i].faceFx||null}));
// PROPS (engine/props.js): S.prop('cake',x,y,z,{s,ry}) places one; actors[i].hold('phone',{hand:'L',from,to}) puts one in a hand
installProps(S,actors);
// e.g. actors[0].hold('phone',{from:B.meet,to:B.react});  S.prop('mug',0.6,0,0.5);
// COMIC OVERLAYS & FLASHBACK (engine/comic.js): S.thoughtBubble(actors[0],{icon:'cake',text:'!',f0,f1}); S.counter({from:10,to:0,f0,f1,style:'countdown'}); S.callout({target:actors[0],text:'Ось!',f0,f1}); S.flashback(f0,f1);
const ZS = N===1 ? [0] : N===2 ? [0.0, 0.05] : [-0.05, 0.05, 0.0];
// COLLISIONS (engine/collide.js): actors step around trees, crates, benches, tables and each other, and stop at walls,
// instead of walking through them. Keep this AFTER every set piece / S.prop is built. Seats are kept (sitting = thighs forward).
// Opt out: mesh.userData.noCollide=true · S.collide.off(i,f0,f1) · ?collide=0.  Contacts are listed in META.collide.
installCollisions(S, actors, i=>story.actors[i].pose, {z:ZS});

// ---------- camera: autoCamera (engine/camera.js) — book rules built in (docs: SKILL.md §2a) ----------
// One beat = one composition: {at, size:'EWS|WS|MS|MCU|CU|ECU|INSERT', subj, move:'push|pull|crane|arc|drift|flyby|master|hold', az?, cut?, whip?}
// autoCamera frames each size from the actors' real heights (frameShot), adds 15–24-frame moves between beats, fills gaps > 3.5 s with
// composition beats, keeps eye level (never below the shoulders), FOV 72 (CU 62, ECU/INSERT 60), arcs around people, and returns
// warnings in cam.warn. Put beats on the first syllable of the key word: story.TL.word(lineId, 'слово').
// Check with:  python3 tools/cam_log.py --scene <name>     (every book threshold, ok/WARN/FAIL, seconds)
const AI=S.actorInfo, XS = N===1 ? [0.0] : N===2 ? [-0.45, 0.45] : [-0.8, 0.0, 0.8];   // the story's final positions
const A=XS.map((x,i)=>actorSubject(AI[i],x,ZS[i],{id:i}));
const all=A.length>1?groupSubject(...A):A[0];
const cam=autoCamera([
  {at:0, size:'MCU', subj:A[0], first:'flyin', move:'push', az:26, label:'hook'},                  // the first frame already moves
  {at:B.meet, size:'WS', subj:all, move:'crane', az:30, label:'meet: wide'},
  {at:B.meet+Math.round((B.react-B.meet)*0.6), size:'MS', subj:all, move:'drift', az:22, label:'two-shot'},
  {at:B.react, size:'CU', subj:A[A.length-1], move:'push', az:30, label:'react CU'},
  {at:B.bye, size:'MS', subj:all, move:'pull', az:28, label:'bye: pull back'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:story.TL.at('react',0.55),frames:10,amp:0.5});   // shake ONLY on an impact, ≤ 0.5 s

const leaves = SETTING==='yard' ? makeLeaves(S,14) : null;
const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;

window.META={collide:S.collide.summary(TOTAL,3,ZS), overlaps:S.collide.overlaps().slice(0,20), camPlan:cam.plan, camWarn:cam.warn, total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, setting:SETTING, actors:N, vo:T.source||null, placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing};
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero);
  if(built&&built.busScroll) built.busScroll(f);
  if(leaves) leaves(f,[]);
  const qa=[];
  actors.forEach((a,i)=>{
    const st0=story.actors[i], s=st0.pose(f), R=rig(s.p,a.man.prop), e=st0.emo(f);
    const st={F:s.F, cx:R.hip[0], z:ZS[i]};
    const fx=emptyFx();
    stars(fx,f,B.bye+6,TOTAL,[R.head[0]+0.3,R.head[1]+0.25]);
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,fx,R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,s.p,f);
    S.updateProps(f,i,st,R);   // held props follow the hand
    qa.push({st,R,P:a.man.prop,card:a.card});   // card -> pixel-accurate QA mask
    //   const handW = S.cardW(st,f,R.handR);  const n = S.cardNormal(f);   // prop contact point in WORLD space
  });
  S.qa(f,qa);                // logs actor screen boxes for tools/qa_frames.py
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
