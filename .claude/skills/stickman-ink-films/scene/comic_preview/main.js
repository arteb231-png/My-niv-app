// scene/comic_preview/main.js — preview of Part D comic overlays & flashback mode
// ?mode=thought|counter|callout|flashback
import * as THREE from 'three';
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { mk, turn, emotion } from '../../engine/storykit.js';

const S = createStage({ setting: 'room', autoHaze: true, cameraIntensity: 'off', dof: false });
S.buildSetting('room');
S.buildWorld({ timeOfDay: 'day', seed: 1, foreground: 'none', sunbeams: true });

const mode = S.Q.get('mode') || 'thought';
const actors = await S.loadActors(['specs/hero.json', 'specs/girl.json']);
const P0 = actors[0].man.prop, P1 = actors[1].man.prop;

if (mode === 'thought') {
  S.thoughtBubble(actors[0], { icon: 'cake', text: 'Торт?!', f0: 0, f1: 120, side: 'left' });
  S.thoughtBubble(actors[1], { icon: 'lightbulb', text: 'Ідея!', f0: 0, f1: 120, side: 'right' });
} else if (mode === 'counter') {
  S.counter({ from: 10, to: 0, f0: 0, f1: 120, label: 'Залишилось', pos: 'top-right', style: 'countdown' });
  S.counter({ from: 0, to: 500, f0: 0, f1: 120, label: 'Бюджет', pos: 'top-left', style: 'money', prefix: '₴' });
} else if (mode === 'stress') {   // QA: long texts near the frame edges + a phone that must dodge the heads
  S.counter({ from: 1, to: 1, f0: 0, f1: 120, label: 'до «надіслати» лишилось', pos: 'top-left', style: 'timer' });
  S.callout({ target: actors[0], text: 'головний по корпоративах', f0: 0, f1: 120, dir: 'tl' });
  S.callout({ target: actors[1], text: 'бос друкує...', f0: 0, f1: 120, dir: 'tr' });
  S.thoughtBubble(actors[1], { text: 'мені кінець, треба звільнятись', f0: 0, f1: 120 });
  S.phoneScreen({ sender: 'Робочий чат · 47 учасників', messages: [{ text: 'Наш бос — справжній динозавр', me: true }], f0: 0, f1: 120, side: 'center' });
} else if (mode === 'callout') {
  S.callout({ target: actors[0], text: 'Герой!', f0: 0, f1: 120, dir: 'tl' });
  S.callout({ target: actors[1], text: 'Подруга!', f0: 0, f1: 120, dir: 'tr', color: '#ffeaa7' });
} else if (mode === 'flashback') {
  S.flashback(0, 120, { sepia: 0.9, vignette: 0.78, grain: 0.65, fade: 8 });
  S.counter({ from: 1998, to: 1998, f0: 0, f1: 120, label: 'Спогад', pos: 'top-center', style: 'badge' });
}

S.setCamera([[0, [0, 0.76, 0, 8, 3, 2.55, 62]], [120, [0, 0.76, 0, 8, 3, 2.55, 62]]]);
const emo0 = emotion(mode === 'thought' ? 'surprised' : mode === 'flashback' ? 'happy' : 'joy');
const emo1 = emotion(mode === 'thought' ? 'happy' : 'joy');

function renderFrame(f) {
  S.applyCamera(f);
  const p0 = mk(P0, 1, { x: -0.52, ...turn(mode === 'callout' ? 'front' : 'three_quarter'), hl: [0.16, -0.2], hr: [-0.08, -0.35] });
  const p1 = mk(P1, -1, { x: 0.52, ...turn('three_quarter'), hl: [0.18, -0.18], hr: [-0.08, -0.35] });
  const poses = [p0, p1];
  const emos = [emo0(f), emo1(f)];
  actors.forEach((a, i) => {
    const P = a.man.prop, p = poses[i], R = rig(p, P);
    const st = { F: i === 0 ? 1 : -1, cx: p.hip[0], z: 0 };
    a.man.draw(f, R, R, R, emos[i].w, 0, emptyFx(), st.cx);
    a.card.userData.tex.needsUpdate = true;
    S.placeCard(a.card, st, f);
    S.footShadows(i * 2, st, p, f);
  });
  S.POST.render(S.scene, S.L0, f);
}
window.META = { total: 120, keys: [60] };
window.renderFrame = renderFrame;
renderFrame(60);
window.READY = true;
