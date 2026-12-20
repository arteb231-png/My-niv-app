// scene/hybrid_cuts/main.js — hybrid camera preview: live MS take -> hard reaction CU cut (4th-wall, pushing in)
//   -> hard insert ECU cut (prop detail) -> hard cut back to the live MS take. 24 s, 3 cuts = 7.5 / 60 s.
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mk, turn, emotion } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, reactionCut, insertCut, returnCut } from '../../engine/camera.js';

const S = createStage({ setting: 'room', autoHaze: true });
S.buildSetting('room');
S.buildWorld({ timeOfDay: 'day', seed: 1, foreground: 'none' });
const actors = await S.loadActors(['specs/hero.json', 'specs/girl.json']);
const TOTAL = 720;
const hero = actorSubject(S.actorInfo[0], -0.55, 0, { id: 0 }), girl = actorSubject(S.actorInfo[1], 0.55, 0, { id: 1 });
const both = groupSubject(hero, girl);
const prop = S.prop ? S.prop('mug', 0.05, 0.78, -0.9, {}) : null;
const propP = pointSubject([0.05, 0.86, -0.9], 0.28);
const CUTS = { reaction: 180, insert: 240, back: 276 };
const cam = autoCamera([
  { at: 0, size: 'MS', subj: both, move: 'drift', az: 24, label: 'MS live take' },
  { at: 100, size: 'MCU', subj: hero, move: 'arc', az: 32, label: 'MCU hero live' },
  reactionCut(CUTS.reaction, girl, { label: 'reaction CU (4th wall)' }),
  insertCut(CUTS.insert, propP, { label: 'insert ECU prop' }),
  returnCut(CUTS.back, { size: 'MS', subj: both, move: 'drift', az: 28, label: 'back to MS live' }),
  { at: 430, size: 'MCU', subj: girl, move: 'drift', az: 26, label: 'MCU girl' },
  { at: 560, size: 'WS', subj: both, move: 'crane', az: 20, label: 'WS crane (room: as wide as MS)' },
], { total: TOTAL });
S.setCamera(cam.keys, { plan: cam.plan, people: cam.people });
const eH = emotion('happy'), eG0 = emotion('happy');
function renderFrame(f) {
  S.applyCamera(f);
  const react = f >= CUTS.reaction;
  const p0 = mk(actors[0].man.prop, 1, { x: -0.55, hl: [0.1, -0.36], hr: [-0.06, -0.36] });
  const p1 = mk(actors[1].man.prop, -1, { x: 0.55, ...(react && f < CUTS.back ? turn('front') : {}), hl: [0.1, -0.36], hr: [-0.06, -0.36] });
  [p0, p1].forEach((p, i) => { const a = actors[i], R = rig(p, a.man.prop); const st = { F: i === 0 ? 1 : -1, cx: p.hip[0], z: 0 };
    const em = (i === 1 && react ? emotion('shock') : eH)(f);
    a.man.draw(f, R, R, R, em.w, 0, emptyFx(), st.cx); a.card.userData.tex.needsUpdate = true; S.placeCard(a.card, st, f); S.footShadows(i * 2, st, p, f); });
  S.POST.render(S.scene, S.L0, f);
}
window.META = { total: TOTAL, keys: [60, 200, 255, 420], beats: { live: 0, reaction: CUTS.reaction, insert: CUTS.insert, back: CUTS.back }, camPlan: cam.plan, camWarn: cam.warn, camCuts: cam.cuts };
window.renderFrame = renderFrame;
renderFrame(0);
window.READY = true;
