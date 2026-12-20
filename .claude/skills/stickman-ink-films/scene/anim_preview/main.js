// scene/anim_preview/main.js — universal preview of Part B animation features:
// ?mode=facing|squash|walks  &facing=side|three_quarter|front  &style=normal|sneak|run|slump|confident|bounce  &char=hero|girl
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mk, walk, turn, emotion } from '../../engine/storykit.js';

const S = createStage({ setting: 'yard', autoHaze: true, cameraIntensity: 'off', dof: false });
S.buildSetting('yard');
S.buildWorld({ timeOfDay: 'day', seed: 1, foreground: 'none', sunbeams: false });

const mode = S.Q.get('mode') || 'facing';
const facing = S.Q.get('facing') || 'side';
const style = S.Q.get('style') || 'normal';
const charSpec = S.Q.get('char') || 'hero';

const actors = await S.loadActors(mode === 'facing' ? ['specs/hero.json', 'specs/girl.json'] : ['specs/' + charSpec + '.json']);
const P0 = actors[0].man.prop, M0 = actors[0].man.spec.motion;

const emos = actors.map((_, i) => emotion(mode === 'facing' ? (i === 0 ? 'surprised' : 'neutral') : style === 'slump' ? 'sad' : style === 'sneak' ? 'smug' : style === 'bounce' ? 'joy' : 'happy'));

let poseFns = [];
if (mode === 'facing') {
  const P1 = actors[1].man.prop;
  poseFns = [
    f => mk(P0, 1, { x: -0.45, ...turn(facing), hl: [0.18, -0.25], hr: [-0.08, -0.38] }),
    f => mk(P1, 1, { x: 0.45, ...turn(facing), hl: [0.16, -0.22], hr: [-0.08, -0.36] }),
  ];
} else if (mode === 'squash') {
  // frame 20 = squash landing + dust puffs, frame 40 = jump takeoff stretch
  const kind = S.Q.get('kind') || 'squash';
  poseFns = [
    f => {
      if (kind === 'stretch') {
        return mk(P0, 1, { x: 0, hy: 0.34, lean: 0.08, tilt: -0.22, squash: 1.18, fl: [0.12, 0.24, 0.35], fr: [-0.14, 0.16, -0.5], hl: [0.28, 0.22], hr: [-0.22, 0.18],
          dust: [{ p: [-0.1, 0.04], r: 0.055, a: 0.75, i: 1 }, { p: [0.08, 0.03], r: 0.042, a: 0.65, i: 2 }, { p: [-0.02, 0.02], r: 0.035, a: 0.55, i: 3 }] });
      }
      return mk(P0, 1, { x: 0, hy: -0.06, lean: 0.14, tilt: 0.1, squash: 0.80, fl: [0.18, 0, 0], fr: [-0.18, 0, 0], hl: [0.24, -0.26], hr: [-0.24, -0.26],
        dust: [{ p: [-0.24, 0.04], r: 0.062, a: 0.82, i: 1 }, { p: [0.24, 0.04], r: 0.062, a: 0.82, i: 2 }, { p: [-0.34, 0.03], r: 0.042, a: 0.65, i: 3 }, { p: [0.34, 0.03], r: 0.042, a: 0.65, i: 4 }] });
    }
  ];
} else {
  const wf = walk(P0, M0, 0, 90, -1.2, 1.2, style, style === 'run' || style === 'bounce' ? { dust: true } : {});
  poseFns = [f => wf(f)];
}

S.setCamera(mode === 'facing'
  ? [[0, [0, 0.72, 0, 0, 4, 2.35, 56]], [120, [0, 0.72, 0, 0, 4, 2.35, 56]]]
  : [[0, [0, 0.68, 0, 12, 4, 2.15, 58]], [120, [0, 0.68, 0, 12, 4, 2.15, 58]]]
);

function renderFrame(f) {
  S.applyCamera(f);
  const foot = [];
  actors.forEach((a, i) => {
    const P = a.man.prop;
    const p = poseFns[i](f), pp = poseFns[i](Math.max(0, f - 1)), ppp = poseFns[i](Math.max(0, f - 2));
    const R = rig(p, P), Rp = rig(pp, P), Rpp = rig(ppp, P);
    const st = { F: 1, cx: p.hip[0], z: 0 };
    const em = emos[i](f); a.man.draw(f, R, Rp, Rpp, em.w || em, 0, emptyFx(), st.cx);
    a.card.userData.tex.needsUpdate = true;
    S.placeCard(a.card, st, f);
    S.footShadows(i * 2, st, p, f);
  });
  S.POST.render(S.scene, S.L0, f);
}
window.META = { total: 120, keys: [45] };
window.renderFrame = renderFrame;
renderFrame(45);
window.READY = true;
