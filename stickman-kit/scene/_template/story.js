// Placeholder beat: walk in -> greet -> react -> goodbye. Replace with your story.
import { mk, keys, walker, makeEmotionTrack, seg } from '../../engine/storykit.js';
export const TOTAL = __TOTAL__;
export const SETTING = '__SETTING__';
export const CAST = __CAST__;               // role -> spec file (override with ?role=specs/x.json)
export const B = { walk: [0, Math.round(TOTAL * 0.3)], greet: [Math.round(TOTAL * 0.3), Math.round(TOTAL * 0.55)], react: [Math.round(TOTAL * 0.55), Math.round(TOTAL * 0.8)], bye: [Math.round(TOTAL * 0.8), TOTAL] };
export const KEYF = [0, 1, 2, 3, 4, 5, 6, 7].map(i => Math.round(i * (TOTAL - 1) / 7));
export const CAM = [[0, [0, 1.1, 0, 30, -6, __DIST__, 42]], [B.greet[0], [0, 1.1, 0, 26, -8, __DIST__ - 0.6, 42]], [TOTAL - 1, [0, 1.15, 0, 20, -12, __DIST__ - 1.0, 42]]];
const EM = Object.keys(CAST).map((r, i) => makeEmotionTrack([[0, 'neutral'], [B.greet[0], 'happy'], [B.react[0], i ? 'shocked' : 'curious'], [B.bye[0], 'happy']], [40, 120, 200]));
export function actors(f) {
  return Object.keys(CAST).map((role, i) => {
    const side = i === 0 ? -1 : 1, x1 = side * 0.75 + (i === 2 ? 0.2 : 0);
    const w = walker(f, B.walk[0], B.walk[1], side * 4, x1);
    const st = mk(w.x, i === 2 ? -0.6 : 0, -side);
    st.p = f < B.walk[1] ? w.p : keys(f, [[B.greet[0], {}], [B.greet[0] + 8, { aN: [150, 10], hN: 'palm' }], [B.react[0], { aN: [140, 20], hN: 'palm' }], [B.react[0] + 6, { lean: -10, squash: 1.05 }], [B.bye[0], { lean: -4 }], [B.bye[0] + 10, { aN: [150, 10], hN: 'palm' }]]);
    st.opts = { emo: EM[i](f) };
    return { role, st };
  });
}
