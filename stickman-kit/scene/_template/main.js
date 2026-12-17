// scene/{{NAME}}/main.js — film scene scaffolded by make_scene.py (setting: {{SETTING}}, actors: {{CHARS}}).
// Hybrid style: flat hand-inked 2D characters on cards, billboarded 60% toward the camera, inside a volumetric 3D ink/paper world.
// URL params: ?a=specs/<a>.json&b=specs/<b>.json&c=specs/<c>.json
import * as THREE from 'three';
import { rig, sstep } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { stars, dust, makeLeaves, shake } from '../../engine/fx.js';
import { buildStory, TOTAL, KEYF, B } from './story.js';

const SETTING='{{SETTING}}';
const S=createStage({setting:SETTING});
S.buildSetting(SETTING);
const actors=await S.loadActors({{DEFAULTS}});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})));
const N=actors.length;

// depth of each actor's card (small offsets avoid z-fighting; put an actor BEHIND a prop by giving it a smaller z)
const ZS = N===1 ? [0] : N===2 ? [0.0, 0.05] : [-0.05, 0.05, 0.0];

// ---------- camera: [frame,[tx,ty,tz, azimuth°, elevation°, distance, fov]] ----------
// Rules: azimuth 14–40° off side-on (never ~0 for long), low / looking up (negative elevation) for heroic or impact moments,
// slow orbit or dolly so parallax shows depth, push-in on the twist/payoff. Frame so the actors fill 35–55% of the height
// and nobody is cut off (widen distance for two-shots).
const wide = N===1 ? 3.4 : N===2 ? 4.5 : 6.3;   // 9:16 is narrow: at FOV 42 the frame is only ~0.43·distance wide — widen for two-/three-shots
const CAM=[
  [0,            [0.0, 0.78, -0.2, 36, 2,  wide+0.2, 42]],
  [B.meet,       [0.0, 0.82, -0.2, 28, 0,  wide,     42]],
  [B.react,      [0.0, 0.92, -0.2, 22, -8, wide-0.35,42]],
  [B.bye,        [0.0, 0.88, -0.2, 28, -4, wide-0.15,42]],
  [TOTAL,        [0.0, 0.90, -0.2, 36, -8, wide-0.35,42]],
];
S.setCamera(CAM);

const leaves = SETTING==='yard' ? makeLeaves(S,14) : null;   // example world fx; call leaves(f,[{f0,n,center,spread}]) to drop leaves;
const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;

window.META={total:TOTAL, keys:KEYF, C:0, beats:B, setting:SETTING, actors:N};
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero);
  const psi=S.yawCard(f);
  if(leaves) leaves(f,[]);
  actors.forEach((a,i)=>{
    const st0=story.actors[i], s=st0.pose(f), R=rig(s.p,a.man.prop), e=st0.emo(f);
    const st={F:s.F, cx:R.hip[0], z:ZS[i]};
    const fx=emptyFx();
    // placeholder fx: a small burst when the reaction starts, stars on the goodbye
      stars(fx,f,B.bye+6,TOTAL,[R.head[0]+0.3,R.head[1]+0.25]);
    const Rp=prev(i,f-1), Rpp=prev(i,f-2);
    a.man.draw(f,R,Rp,Rpp,e.w,e.blink,fx,R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,s.p,f);
    // example of a prop contact point in WORLD space through the card transform (hand, head top ...):
    //   const handW = S.cardW(st,f,R.handR);  const n = S.cardNormal(f);  // n = card normal, to offset a held prop in front of the card
  });
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
