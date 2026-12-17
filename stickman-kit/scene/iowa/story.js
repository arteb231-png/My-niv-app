// IOWA — hook + intro of a small-town revenge story. Narrated (voice.mp3), 38.4 s.
// Cast (3): hero = narrator, teacher = his wife, lady = the sanctimonious councilwoman.
import { mk, keys, walker, makeEmotionTrack, seg, keyPose } from '../../engine/storykit.js';

export const TOTAL = 1152;
export const SETTING = 'street';
export const CAST = { hero: 'specs/hero.json', teacher: 'specs/teacher.json', lady: 'specs/lady.json' };

// locations in world space (main.js builds them)
export const LOC = { street: [0, 0], school: [-90, 0], lady: [60, 0], yard: [150, -4], edge: [226, 0] };

// beats, frames @30fps, aligned to the narration
export const B = {
  hook: [0, 72],        // "Стій, не гортай."
  gossip: [72, 237],    // "Святенниця з міської ради зруйнувала кар'єру моєї дружини-вчительки через вигадані плітки…"
  phone: [237, 330],    // "а я знайшов старий телефон із записом,"
  fire: [330, 447],     // "який перетворив її «ідеальну» родину на згарище."
  boring: [447, 621],   // "Якщо ви колись уявляли собі найнудніший, забутий усіма куточок американської глибинки…"
  smaller: [621, 732],  // "моє рідне місто в Айові було ще меншим."
  walk: [732, 772],     // "Одна головна вулиця,"
  church: [772, 804],   // "церква,"
  diner: [804, 832],    // "єдиний фастфуд"
  cinema: [832, 885],   // "і кінотеатр на три зали."
  grad: [885, 987],     // "У моєму випускному класі було всього шістдесят людей."
  fence: [987, 1152],   // "Кожен знав кожного… або принаймні знав, хто в чому забруднився."
};
export const KEYF = [6, 50, 110, 205, 300, 380, 425, 480, 600, 700, 755, 790, 860, 970, 1060, 1135];

// camera keys [frame, [tx,ty,tz, az°, el°, dist, fov]]; consecutive frames across a beat boundary = a cut
export const CAM = [
  [0, [17, 1.15, 0, 30, -8, 4.8, 42]], [8, [17, 1.15, 0, 28, -9, 4.5, 42]], [71, [17, 1.2, 0, 22, -12, 4.1, 42]],
  [72, [-90.75, 1.05, -7, 24, -6, 4.9, 42]], [150, [-90.5, 1.05, -7, 28, -6, 5.3, 42]], [190, [-90.1, 1.05, -7, 30, -6, 6.3, 43]], [236, [-90.1, 1.08, -7, 34, -8, 6.0, 43]],
  [237, [150.3, 1.05, -4, 32, -8, 4.8, 42]], [262, [150.25, 1.2, -4, 28, -13, 4.5, 42]], [329, [150.15, 1.35, -4, 22, -16, 4.0, 42]],
  [330, [60, 1.05, -11, 18, -4, 4.7, 42]], [402, [60, 1.1, -11, 22, -6, 4.4, 42]], [403, [60, 1.7, -11, -26, -15, 6.2, 46]], [446, [60, 1.85, -11, -32, -17, 6.8, 46]],
  [447, [225.4, 1.35, 0, 32, 4, 8.0, 42]], [540, [225.8, 1.0, 1.3, 30, -2, 5.6, 42]], [620, [226.1, 0.95, 1.5, 26, -5, 4.3, 42]],
  [621, [234, 1.15, 0, 26, -6, 4.7, 42]], [731, [234, 1.2, 0, 20, -9, 4.2, 42]],
  [732, [0.6, 1.3, -0.6, 34, -5, 5.8, 42]], [771, [-1.4, 1.3, -0.6, 30, -6, 5.5, 42]],
  [772, [-5, 1.6, -1, 26, -16, 5.6, 46]], [803, [-5, 1.7, -1, 22, -17, 5.2, 46]],
  [804, [6.6, 1.4, -1, 26, -10, 5.0, 44]], [831, [6.6, 1.45, -1, 23, -11, 4.7, 44]],
  [832, [16.6, 1.5, -1, 26, -10, 5.2, 44]], [884, [16.6, 1.5, -1, 21, -12, 4.6, 44]],
  [885, [-91.6, 1.35, -6.5, 26, -6, 6.0, 44]], [960, [-91.6, 1.4, -6.5, 24, -8, 5.5, 44]], [986, [-91.6, 1.6, -6.5, 22, -10, 5.8, 44]],
  [987, [60.2, 1.05, -11.2, 24, -5, 4.7, 42]], [1030, [60.6, 1.08, -11.2, 27, -6, 5.8, 43]], [1100, [60.7, 1.1, -11.2, 29, -7, 5.6, 43]], [1151, [60.85, 1.15, -11.2, 31, -9, 4.9, 43]],
];
export const beatAt = f => Object.keys(B).find(k => f >= B[k][0] && f < B[k][1]) || 'fence';

// emotion tracks (absolute frames)
const E = {
  heroHook: makeEmotionTrack([[0, 'determined'], [46, 'angry']], [30, 64]),
  lady1: makeEmotionTrack([[72, 'gossip'], [150, 'smug'], [205, 'sly']], [120, 182]),
  wife1: makeEmotionTrack([[140, 'neutral'], [168, 'sad']], [178, 220]),
  heroPhone: makeEmotionTrack([[237, 'curious'], [255, 'shocked'], [272, 'determined'], [300, 'sly']], [250, 290]),
  ladyFire: makeEmotionTrack([[330, 'proud'], [403, 'shocked'], [428, 'sad']], [372]),
  heroBored: makeEmotionTrack([[447, 'bored'], [496, 'yawn'], [530, 'bored']], [480, 580, 610]),
  heroSmall: makeEmotionTrack([[621, 'neutral'], [680, 'smug']], [650, 715]),
  heroTour: makeEmotionTrack([[732, 'neutral'], [772, 'happy'], [860, 'proud']], [750, 790, 850]),
  heroGrad: makeEmotionTrack([[885, 'proud'], [955, 'happy']], [920]),
  ladyFence: makeEmotionTrack([[987, 'gossip'], [1098, 'shocked']], [1040]),
  heroFence: makeEmotionTrack([[1005, 'curious'], [1037, 'sly'], [1095, 'smug'], [1112, 'sly']], [1060]),
};

// actors(f, talk) -> [{role, st, hold, fx}]  hold = 3D prop held (main.js places it via cardW)
export function actors(f, talk) {
  const b = beatAt(f), out = [];
  const A = (role, st, emo, extra = {}) => { st.opts = { emo: emo(f), ...(st.opts || {}) }; out.push({ role, st, ...extra }); };
  switch (b) {
    case 'hook': {
      const p = keys(f, [[0, { aN: [25, 30], look: 0, lean: 0 }], [5, { aN: [100, 70], hN: 'palm', lean: -5, look: 0, squash: 1.04 }], [9, { aN: [92, 72], hN: 'palm', lean: -2, look: 0 }],
        [38, { aN: [95, 70], hN: 'palm', lean: -2, look: 0 }], [44, { aN: [80, 8], hN: 'point', lean: 7, look: 0, head: 4 }], [72, { aN: [82, 6], hN: 'point', lean: 9, look: 0, head: 5 }]]);
      if (f >= 44) p.aN = [p.aN[0] + Math.sin(f * 0.9) * 4, p.aN[1]];
      A('hero', { x: 17, z: 0, F: -1, p, opts: { talk } }, E.heroHook, { fx: { burst: f < 22 ? seg(f, 2, 22) : null } });
      break;
    }
    case 'gossip': {
      // lady whispers poison toward the school; then the wife walks out with her things, the lady waves bye-bye
      const lp = keys(f, [[72, { aN: [40, 150], aF: [-12, 60], lean: 9, head: 6, look: 0.8 }], [150, { aN: [40, 150], aF: [-12, 60], lean: 9, head: 6, look: 0.8 }],
        [160, { aN: [20, 30], aF: [-12, 60], lean: -3, head: -4, look: 0.6 }], [200, { aN: [18, 40], aF: [-12, 60], lean: -4, head: -6, look: 0.2 }],
        [210, { aN: [150, 20], hN: 'palm', aF: [-12, 60], lean: -3, head: -8, look: 0.2 }], [218, { aN: [140, 30], hN: 'palm', aF: [-12, 60], lean: -3, head: -8, look: 0.2 }], [226, { aN: [152, 18], hN: 'palm', aF: [-12, 60], lean: -3, head: -8, look: 0.2 }], [236, { aN: [140, 30], hN: 'palm', aF: [-12, 60], lean: -3, head: -8, look: 0.2 }]]);
      A('lady', { x: -90.75, z: -7, F: 1, p: lp, opts: { gaze: f > 160 ? 0.4 : 0 } }, E.lady1, { fx: { gossip: f >= 80 && f < 150 ? seg(f, 80, 150) : null } });
      if (f >= 140) {
        const w = walker(f, 140, 186, -87.4, -89.45, { stride: 1.0, amt: 0.75, over: { aN: [12, 78], aF: [16, 78], head: 10, look: 0.6 } });
        const p = f < 186 ? w.p : keys(f, [[186, { aN: [12, 78], aF: [16, 78], head: 12, lean: 6, look: 0.5 }], [200, { aN: [12, 78], aF: [16, 78], head: 16, lean: 9, look: 0.3, squash: 0.97 }], [236, { aN: [10, 80], aF: [14, 80], head: 20, lean: 11, look: 0.2, squash: 0.96 }]]);
        A('teacher', { x: w.x, z: -7, F: -1, p, opts: { gaze: 0.3, tear: f > 196 ? seg(f, 196, 236) : 0 } }, E.wife1, { hold: 'box' });
      }
      break;
    }
    case 'phone': {
      const p = keys(f, [[237, { aN: [45, 15], aF: [-5, 20], lean: 28, head: 18, look: 0.7, lN: [30, 55], lF: [-8, 35] }], [250, { aN: [40, 20], lean: 30, head: 20, look: 0.7, lN: [30, 55], lF: [-8, 35] }],
        [262, { aN: [150, 15], aF: [-20, 30], lean: -8, head: -12, look: 0.3, squash: 1.05 }], [272, { aN: [140, 20], aF: [-15, 25], lean: -5, head: -6, look: 0.2 }], [330, { aN: [128, 35], aF: [-15, 25], lean: -4, head: -4, look: 0.1 }]]);
      A('hero', { x: 150, z: -4, F: 1, p, opts: { gaze: f < 255 ? 0.4 : -0.2 } }, E.heroPhone, { hold: 'phone', fx: { dust: f < 256 ? seg(f, 237, 256) : null, burst: f >= 262 && f < 292 ? seg(f, 262, 292) : null } });
      break;
    }
    case 'fire': {
      const burn = f >= 403;
      const p = keys(f, [[330, { aN: [55, 85], aF: [50, 85], look: 0.1, lean: -2 }], [356, { aN: [58, 82], aF: [53, 82], look: 0, lean: -3, head: -4 }], [400, { aN: [58, 82], aF: [53, 82], look: 0, lean: -3 }],
        [403, { aN: [150, 10], aF: [150, 10], hN: 'palm', hF: 'palm', lean: -12, squash: 1.08, look: 0 }], [412, { aN: [135, 30], aF: [140, 30], hN: 'palm', hF: 'palm', lean: -6, look: 0, y: 0.14 }],
        [420, { aN: [130, 40], aF: [135, 40], hN: 'palm', hF: 'palm', lean: -4, look: 0 }], [446, { aN: [40, 150], aF: [42, 150], hN: 'palm', hF: 'palm', lean: 4, look: 0 }]]);
      A('lady', { x: 60, z: -11, F: -1, p, opts: { frazzle: burn, soot: burn } }, E.ladyFire, { hold: burn ? 'frameFall' : 'frame', fx: { burst: burn && f < 425 ? seg(f, 403, 425) : null } });
      break;
    }
    case 'boring': {
      const sit = { lN: [82, 84], lF: [78, 82], y: 0.04 };
      const p = keys(f, [[447, { ...sit, aN: [62, 128], aF: [20, 70], lean: 14, head: 16, look: 0.2 }], [490, { ...sit, aN: [62, 128], aF: [20, 70], lean: 14, head: 16, look: 0.2 }],
        [500, { ...sit, aN: [165, 20], aF: [160, 25], lean: -6, head: -14, look: 0, squash: 1.05 }], [522, { ...sit, aN: [160, 25], aF: [155, 25], lean: -6, head: -12, look: 0 }],
        [536, { ...sit, aN: [62, 128], aF: [20, 70], lean: 14, head: 16, look: 0.2 }], [620, { ...sit, aN: [60, 130], aF: [18, 70], lean: 16, head: 18, look: 0.1 }]]);
      A('hero', { x: 226, z: 1.75, F: 1, p }, E.heroBored);
      break;
    }
    case 'smaller': {
      const p = keys(f, [[621, { aN: [20, 30], look: 0, lean: 0 }], [640, { aN: [55, 75], hN: 'pinch', look: 0, head: -4 }], [688, { aN: [56, 76], hN: 'pinch', look: 0, head: -6 }],
        [694, { aN: [58, 72], hN: 'pinch', look: 0, head: 6, lean: 4, squash: 0.97 }], [731, { aN: [57, 73], hN: 'pinch', look: 0, head: 8, lean: 5 }]]);
      A('hero', { x: 234, z: 0, F: -1, p, opts: { talk } }, E.heroSmall);
      break;
    }
    case 'walk': {
      const w = walker(f, 732, 772, 1.2, -1.3, { stride: 1.3, over: { look: 0.7 } });
      A('hero', { x: w.x, z: -0.6, F: -1, p: w.p }, E.heroTour);
      break;
    }
    case 'church': case 'diner': case 'cinema': {
      const [f0, f1] = B[b], X = { church: -5, diner: 6.6, cinema: 16.6 }[b];
      const p = b === 'cinema'
        ? keys(f, [[f0, { aN: [30, 30], look: 0.4 }], [f0 + 8, { aN: [160, 5], hN: 'palm', look: 0.2, squash: 1.04 }], [f0 + 22, { aN: [150, 10], hN: 'palm', look: 0.1 }], [f0 + 28, { aN: [158, 4], hN: 'palm', look: 0, head: -6 }], [f1, { aN: [152, 8], hN: 'palm', look: 0, head: -4 }]])
        : keys(f, [[f0, { aN: [30, 30], look: 0.7 }], [f0 + 7, { aN: [138, 6], hN: 'point', lean: 4, look: 0.7, head: -12, squash: 1.04 }], [f1, { aN: [134, 8], hN: 'point', lean: 4, look: 0.6, head: -14 }]]);
      A('hero', { x: X, z: -1, F: -1, p }, E.heroTour);
      break;
    }
    case 'grad': {
      const p = keys(f, [[885, { aN: [70, 60], aF: [-8, 15], look: 0.2 }], [950, { aN: [70, 60], aF: [-8, 15], look: 0.2 }], [958, { aN: [165, 5], aF: [-8, 15], look: 0.1, squash: 1.05, y: 0.08 }],
        [966, { aN: [70, 60], aF: [72, 60], hN: 'palm', hF: 'palm', look: 0, head: -10, squash: 0.96 }], [986, { aN: [72, 58], aF: [70, 60], hN: 'palm', hF: 'palm', look: 0, head: -12 }]]);
      A('hero', { x: -91.6, z: -6.5, F: 1, p, opts: { gown: '#2a2a3a', cap: f < 958 } }, E.heroGrad, { hold: f < 958 ? 'diploma' : null });
      break;
    }
    case 'fence': {
      const lp = keys(f, [[987, { aN: [40, 150], aF: [-10, 60], lean: 10, head: 6, look: 0.8 }], [1015, { aN: [25, 40], aF: [-10, 60], lean: 2, look: 0.8 }], [1050, { aN: [40, 150], aF: [-10, 60], lean: 10, head: 6, look: 0.8 }],
        [1096, { aN: [40, 150], aF: [-10, 60], lean: 10, head: 6, look: 0.8 }], [1102, { aN: [40, 150], aF: [42, 150], hN: 'palm', hF: 'palm', lean: -10, look: 0.5, squash: 1.06, y: 0.1 }], [1151, { aN: [40, 150], aF: [42, 150], hN: 'palm', hF: 'palm', lean: -6, look: 0.5 }]]);
      A('lady', { x: 60.15, z: -11.2, F: f < 1098 ? -1 : 1, p: lp, opts: { frazzle: f >= 1098 } }, E.ladyFence, { fx: { gossip: f >= 995 && f < 1090 ? ((f - 995) % 60) / 60 : null } });
      if (f >= 1003) {
        const w = walker(f, 1003, 1030, 63.0, 61.35, { stride: 0.9, amt: 0.8, over: { look: 0.7, lean: 10 } });
        const p = f < 1030 ? w.p : keys(f, [[1030, { lean: 16, head: 8, look: 0.8, aN: [30, 20] }], [1037, { lean: 4, head: -4, look: 0.1, aN: [30, 20] }],
          [1088, { lean: 4, head: -4, look: 0.05, aN: [60, 60], hN: 'palm' }], [1104, { lean: 2, look: 0, aN: [42, 148], hN: 'point', head: -6 }], [1151, { lean: 2, look: 0, aN: [42, 148], hN: 'point', head: -8 }]]);
        A('hero', { x: w.x, z: -11.0, F: -1, p, opts: { talk: f >= 1037 && f < 1100 ? talk : 0, gaze: f > 1037 ? 0 : 0.5 } }, E.heroFence);
      }
      break;
    }
  }
  return out;
}
