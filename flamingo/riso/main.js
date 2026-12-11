// «Фламінго» — Risograph Print, 1080×1920, 10.53 s.
// Plates: R = Blue, G = Yellow, B = Fluorescent Pink. Blue + Yellow = the green of every tank;
// the Pink plate is the story: it arrives when he starts painting.
import { makeRiso } from './riso.js';
import { W, H, plate, g, clear, layer, over, circle, ellipse, rect, rrect, poly, blob, line, curve, text } from './draw.js';

const out = document.getElementById('c');
const print = makeRiso(out, W, H);
await Promise.all(['600 50px Jost', '900 150px InterBlack'].map(f => document.fonts.load(f)));

// ---------------------------------------------------------------- time helpers
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const eio = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const eo = k => 1 - Math.pow(1 - k, 3);
const ei = k => k * k * k;
const back = (k, s = 2.2) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
const twos = t => Math.floor(t * 12) / 12;                       // characters act on twos
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

export const DUR = 10.53;
const CUT = [0, 2.90, 4.83, 7.07, DUR];
// word beats from the voice (seconds)
const B = { paintOn: .30, pink: 1.18, purpose: 1.75, laugh: 2.93, flamingo: 3.91, dawn: 4.86, flew: 7.18, flamingo2: 8.66, last: 9.42 };

// ---------------------------------------------------------------- colours as plate densities [blue, yellow, pink]
const C = {
  green: [.58, .95, 0], greenS: [.9, 1, 0], track: [1, .75, .3], wheel: [.35, .55, 0],
  pink: [0, 0, 1], pinkS: [.28, 0, 1], pinkL: [0, 0, .55],
  skin: [0, .34, .08], uniform: [.45, .8, 0], helmet: [.8, 1, 0], ink: [1, 0, .25],
  mouth: [.55, 0, .85], plane: [1, 0, .2], prop: [.35, 0, 0],
};

// ---------------------------------------------------------------- props and characters
// A chunky cartoon tank, side view, facing right; origin on the ground under the hull centre.
function tank(x, y, s, body, shade, hatchOpen = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  ellipse(0, 6, 300, 22, 0, [.25, .35, 0]);                                  // shadow (dots)
  rrect(-270, -96, 540, 96, 48, C.track);                                   // track
  for (let i = 0; i < 6; i++) circle(-205 + i * 82, -48, 33, shade);       // road wheels
  for (let i = 0; i < 6; i++) circle(-205 + i * 82, -48, 11, C.track);
  poly([[-255, -92], [262, -92], [300, -150], [282, -172], [-262, -172], [-282, -140]], body);   // hull
  rect(-262, -110, 540, 18, shade);                                         // fender band
  g.save(); g.translate(0, -172);
  blob([[-150, 0], [-140, -92], [-60, -118], [80, -112], [130, -60], [132, 0]], body); // turret
  rect(-142, -28, 274, 28, shade);
  rrect(110, -82, 300, 34, 10, body);                                       // barrel
  rect(110, -58, 300, 10, shade);
  rrect(395, -92, 46, 54, 8, shade);                                        // muzzle
  ellipse(-30, -112, 62, 14 + 26 * hatchOpen, 0, shade);                    // hatch
  g.restore();
  g.restore();
}

// Soldier: origin at the feet. o: expr ('flat' | 'laugh' | 'smile'), look (-1..1 eyes), arms ('pole' | 'cross' | 'laugh' | 'fist'),
// bob (px), poleTo [x,y] in local units, brow (raise 0..1), headTurn (0 profile-ish → 1 front)
function soldier(x, y, s, o = {}) {
  g.save(); g.translate(x, y + (o.bob || 0)); g.scale(s, s);
  const hip = -150, sh = -290, hx = 0, hy = -380;
  if (!o.noLegs) {
    line([[-26, hip], [-30, -8]], 44, C.uniform); line([[26, hip], [32, -8]], 44, C.uniform);
    ellipse(-36, -6, 36, 16, 0, C.ink); ellipse(38, -6, 36, 16, 0, C.ink);   // boots
  }
  rrect(-70, sh - 10, 140, hip - sh + 40, 40, C.uniform);                   // torso
  rect(-70, hip - 10, 140, 14, C.helmet);                                  // belt
  const SL = [-58, sh + 20], SR = [58, sh + 20], arm = (a, b) => { line([a, b], 34, C.uniform); circle(b[0], b[1], 20, C.skin); };
  if (o.arms === 'cross') {
    line([SL, [30, sh + 85]], 34, C.uniform); line([SR, [-30, sh + 95]], 34, C.uniform);
    circle(34, sh + 85, 18, C.skin); circle(-34, sh + 95, 18, C.skin);
  } else if (o.arms === 'laugh') {
    arm(SL, [-20, sh + 110]);                                              // hand on belly
    arm(SR, [150, sh - 40 + (o.point || 0)]);                              // pointing
  } else if (o.arms === 'fist') {
    arm(SL, [-40, sh + 100]); arm(SR, [175, sh - 110]);
  } else if (o.arms === 'pole') {
    const p = o.poleTo, a = Math.atan2(p[1] - (sh + 20), p[0] - 58);
    const h1 = [58 + Math.cos(a) * 95, sh + 20 + Math.sin(a) * 95], h2 = [58 + Math.cos(a) * 45 - 40, sh + 20 + Math.sin(a) * 45 + 25];
    line([h2, p], 14, [.3, .5, 0]);                                         // the pole
    arm(SR, h1); arm(SL, h2);
  } else { arm(SL, [-80, hip + 10]); arm(SR, [80, hip + 10]); }
  // head
  const ht = o.headTurn ?? 1, sq = o.headSquash || 0;
  g.save(); g.translate(hx, hy); g.scale(1 + sq, 1 - sq);
  circle(0, 0, 86, C.skin);
  circle(-80 + 10 * ht, 8, 18, C.skin);                                     // ear
  const ex = (o.look || 0) * 18 + (1 - ht) * 28;
  if (o.expr === 'laugh') {
    curve([[-44 + ex, 10], [-30 + ex, -2], [-16 + ex, 10]], 9, C.ink);   // squeezed eyes ^^
    curve([[16 + ex, 10], [30 + ex, -2], [44 + ex, 10]], 9, C.ink);
    blob([[-34 + ex, 34], [34 + ex, 34], [24 + ex, 66], [0 + ex, 76], [-24 + ex, 66]], C.mouth);
  } else {
    circle(-28 + ex, 12, 10, C.ink); circle(28 + ex, 12, 10, C.ink);
    if (o.expr === 'smile') curve([[-24 + ex, 44], [ex, 56], [24 + ex, 44]], 8, C.ink);
    else line([[-18 + ex, 50], [18 + ex, 50]], 8, C.ink);
  }
  const br = (o.expr === 'laugh' ? 1.3 : (o.brow || 0)) * 14;                                            // bushy brows: his signature
  line([[-50 + ex, -10], [-10 + ex, -6 - br * .2]], 15, C.ink);
  line([[10 + ex, -6 - br], [50 + ex, -12 - br]], 15, C.ink);
  // helmet
  g.beginPath(); g.ellipse(0, -40, 104, 84, 0, Math.PI, 0); g.closePath(); g.fillStyle = `rgb(${C.helmet.map(v => Math.round(v * 255)).join(',')})`; g.fill();
  rrect(-118, -46, 236, 22, 11, C.greenS);
  g.restore();
  g.restore();
}

function plane(x, y, s, ang, spin) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  ellipse(0, 0, 150, 34, 0, C.plane);                                       // fuselage, nose to the left
  poly([[-40, -6], [30, -6], [70, -150], [20, -150]], C.plane);             // far wing
  poly([[-30, 6], [40, 6], [90, 150], [30, 150]], C.plane);                 // near wing
  poly([[110, -6], [170, -80], [190, -80], [160, 4]], C.plane);             // tail fin
  rect(118, -10, 70, 20, C.plane);
  ellipse(-160, 0, 10, 70 * Math.abs(Math.cos(spin)), 0, C.prop);           // propeller blur
  g.restore();
}

function flower(x, y, r, rot, petal = C.pink) {
  g.save(); g.translate(x, y); g.rotate(rot);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ellipse(Math.cos(a) * r * .62, Math.sin(a) * r * .62, r * .55, r * .36, a, petal); }
  circle(0, 0, r * .32, [0, 1, .45]);                                       // yellow over pink = orange heart
  g.restore();
}

// ---------------------------------------------------------------- the camera: one transform per shot
function cam(cx, cy, z, dx = 0, dy = 0) { g.setTransform(z, 0, 0, z, (1 - z) * cx + dx, (1 - z) * cy + dy); }
const screen = () => g.setTransform(1, 0, 0, 1, 0, 0);
function bands(list) { for (const [y0, y1, c] of list) rect(0, y0, W, y1 - y0, c); }

// ---------------------------------------------------------------- shot 1: the painting
function shot1(t) {
  const z = lerp(1.24, 1.32, eio(seg(t, 0, 2.9)));
  clear([0, .2, 0]);
  cam(560, 1180, z);
  bands([[0, 380, [0, .32, 0]], [380, 700, [0, .24, 0]]]);
  circle(820, 720, 190, [0, .75, 0]);                                       // low golden sun
  blob([[-100, 1200], [120, 1040], [380, 1110], [640, 1020], [900, 1090], [1200, 1030], [1200, 1300], [-100, 1300]], [.32, .45, 0]);
  rect(-100, 1180, 1300, 900, [.18, .55, 0]);                               // ground
  poly([[60, 1185], [150, 1060], [240, 1185]], [.5, .35, 0]); poly([[110, 1185], [150, 1110], [190, 1185]], [.15, .1, 0]); // tent
  const tt = twos(t);
  // the paint edge: rolls left → right with a ragged, stroked border
  const px = lerp(360, 1060, eio(seg(tt, .35, 1.65)));
  const ry = 1135 + 95 * Math.sin(tt * 13);                                  // roller strokes up and down
  layer(() => {
    tank(640, 1360, .95, C.green, C.greenS);
    g.save(); g.beginPath(); g.moveTo(-100, 800);
    for (let y = 800; y <= 1420; y += 20) g.lineTo(px - 30 + 18 * Math.sin(y * .045) + 10 * Math.sin(y * .13), y);
    g.lineTo(-100, 1420); g.closePath(); g.clip();
    tank(640, 1360, .95, C.pink, C.pinkS);
    g.restore();
    // drips along the fresh edge
    for (let i = 0; i < 5; i++) { const dx = px - 60 - i * 70; if (dx > 380) rrect(dx, 1185 + (i % 2) * 30, 12, 30 + 40 * ((i * 37) % 7) / 7, 6, C.pink); }
    rrect(px - 26, ry - 50, 52, 100, 22, C.pinkS);                          // roller
    // the ladder and him on it
    line([[250, 1365], [300, 1010]], 16, [.6, .35, 0]); line([[340, 1365], [380, 1010]], 16, [.6, .35, 0]);
    for (let k = 0; k < 6; k++) { const yy = 1340 - k * 62; line([[253 + k * 8.5, yy], [343 + k * 7, yy]], 12, [.6, .35, 0]); }
    const turn = eo(seg(t, B.purpose, B.purpose + .18));                    // "Навмисно": he looks at us
    const pop = turn > 0 && turn < 1 ? Math.sin(turn * Math.PI) * .06 : 0;
    soldier(322, 1095, .92, {
      arms: 'pole', poleTo: [(px - 322) / .92, (ry - 1095) / .92], expr: turn > .5 ? 'flat' : 'smile',
      look: lerp(1, 0, turn), headTurn: turn, brow: turn, headSquash: -pop, bob: Math.abs(Math.sin(tt * 13)) * 6,
    });
  });
}

// ---------------------------------------------------------------- shot 2: the regiment laughs
function shot2(t) {
  clear([0, .2, 0]); screen();
  bands([[0, 560, [0, .3, 0]], [560, 980, [0, .2, 0]]]);
  rect(0, 980, W, 940, [.2, .5, 0]);
  for (const [x, s] of [[110, .3], [380, .32], [700, .3], [980, .33]]) tank(x, 1010, s, C.green, C.greenS);  // the sensible green row
  const tt = twos(t);
  layer(() => {
    tank(560, 1230, .62, C.pink, C.pinkS);
    const L = [[120, 1440, .7, 0], [290, 1420, .64, 1.3], [800, 1425, .66, 2.1], [965, 1445, .72, .6]];
    for (const [x, y, s, ph] of L) {
      const bounce = -Math.abs(Math.sin(tt * 9 + ph)) * 22, flip = x > 540 ? -1 : 1;
      g.save(); g.translate(x, 0); g.scale(flip, 1);
      soldier(0, y, s, { expr: 'laugh', arms: 'laugh', bob: bounce, point: Math.sin(tt * 9 + ph) * 15, headSquash: Math.sin(tt * 18 + ph) * .04 });
      g.restore();
    }
    soldier(545, 1450, .8, { expr: 'flat', arms: 'cross', brow: .6 });     // he alone is calm
  });
  // "ФЛАМІНГО!" printed on two plates, out of register (the riso double-hit), stamped on the word
  const k = seg(t, B.flamingo - .02, B.flamingo + .22);
  if (k > 0) {
    const sc = back(k, 2.6);
    g.setTransform(sc, 0, 0, sc, 540 * (1 - sc), 440 * (1 - sc));
    text('ФЛАМІНГО!', 554, 482, '900 150px InterBlack', [0, 0, 1], 'center');
    over(() => text('ФЛАМІНГО!', 540, 472, '900 150px InterBlack', [.85, 0, 0], 'center'));
    screen();
  }
}

// ---------------------------------------------------------------- shot 3: dawn, the planes come hunting
function shot3(t) {
  const k = seg(t, CUT[2], CUT[3]), pan = -170 * eio(k);
  clear([0, .1, .18]);
  cam(540, 960, 1.04, pan * .3);
  bands([[0, 420, [0, .05, .3]], [420, 760, [0, .22, .2]], [760, 1100, [0, .42, .1]]]);
  circle(700, 1080, 250, [0, 1, .3]);                                       // huge low sun (yellow + a little pink)
  cam(540, 960, 1.04, pan * .6);
  blob([[-200, 1110], [150, 990], [420, 1060], [700, 960], [1000, 1050], [1400, 980], [1400, 1200], [-200, 1200]], [.55, 0, .3]); // violet hills
  rect(-300, 1100, 1800, 900, [.2, .38, 0]);
  rect(-300, 1250, 1800, 110, [.35, .12, 0]);                               // the road
  cam(540, 960, 1.04, pan);
  for (const x of [160, 520, 880]) tank(x, 1335, .42, C.green, C.greenS);
  // shadows of the planes sweep the road
  const ps = i => { const kk = seg(t, CUT[2] - .3 + i * .45, CUT[2] + 1.9 + i * .45); return [lerp(1500, -500, kk) - pan, lerp(380 + i * 150, 760 + i * 110, eio(kk)), kk]; };
  for (let i = 0; i < 3; i++) { const p = ps(i); if (p[2] > 0 && p[2] < 1) ellipse(p[0] - 40, 1305, 120, 16, 0, [.6, .1, 0]); }
  layer(() => { for (let i = 0; i < 3; i++) { const p = ps(i); if (p[2] > 0 && p[2] < 1) plane(p[0], p[1], 1.25 - i * .15, -.22, t * 60 + i); } }, 5);
}

// ---------------------------------------------------------------- shot 4: the flower field
const FIELD = (() => { const r = rng(7), f = []; for (let i = 0; i < 160; i++) { const y = 1040 + Math.pow(r(), 1.6) * 520; f.push([r() * 1180 - 50, y, 8 + (y - 1000) * .05 + r() * 6, r() * 6]); } return f.sort((a, b) => a[1] - b[1]); })();
const FRONT = (() => { const r = rng(11), f = []; for (let i = 0; i < 14; i++) f.push([r() * 1180 - 50, 1380 + r() * 520, 60 + r() * 60, r() * 6]); return f.sort((a, b) => a[1] - b[1]); })();
function shot4(t) {
  const z = lerp(1.1, 1, eo(seg(t, CUT[3], DUR - .6)));
  clear([0, .18, .1]);
  cam(540, 1150, z);
  bands([[-200, 560, [0, .28, .12]], [560, 1000, [0, .18, .2]]]);
  circle(860, 420, 120, [0, .8, .25]);
  blob([[-200, 1010], [200, 930], [520, 990], [860, 920], [1300, 990], [1300, 1060], [-200, 1060]], [.3, 0, .35]);
  rect(-200, 1000, 1500, 1000, [0, .05, .55]);                              // the pink field
  for (const [x, y, r, a] of FIELD) if (y < 1300) flower(x, y, r, a);
  const tt = twos(t);
  const rise = back(seg(t, B.flamingo2 - .06, B.flamingo2 + .22), 1.8);    // he pops out of the hatch
  const laughing = t > B.flamingo2 + .22;
  layer(() => {
    const s = .92, tx = 500, ty = 1380, hx = tx - 30 * s, hy = ty - (172 + 112) * s;
    if (rise > 0) {
      g.save(); g.beginPath(); g.rect(-200, -200, 1500, hy + 6 + 200); g.clip();  // only above the hatch rim
      soldier(hx, hy + 105 + lerp(330, 0, rise), .8, { expr: laughing ? 'laugh' : 'smile', arms: 'fist', noLegs: true, brow: .4,
        bob: laughing ? -Math.abs(Math.sin(tt * 10)) * 14 : 0, headSquash: laughing ? Math.sin(tt * 20) * .04 : 0 });
      g.restore();
    }
    tank(tx, ty, s, C.pink, C.pinkS, seg(t, B.flamingo2 - .2, B.flamingo2 - .05));
  });
  for (const [x, y, r, a] of FIELD) if (y >= 1300) flower(x, y, r, a);
  for (const [x, y, r, a] of FRONT) flower(x, y, r, a + t * .2);
  // the planes fly on, past, and away
  const pk = seg(t, CUT[3], 8.9);
  if (pk < 1) layer(() => { for (let i = 0; i < 3; i++) plane(lerp(1350 + i * 170, -600 + i * 170, pk), 520 + i * 90, .75 - i * .1, -.06, t * 60 + i); }, 4);
}

// ---------------------------------------------------------------- transitions: the pink overprint swallows shot 1 and shrinks into the pink tank
function pinkSwallow(t) {
  screen();
  if (t > 2.62 && t < CUT[1]) { const r = lerp(0, 1500, ei(seg(t, 2.62, CUT[1]))); over(() => circle(560, 1200, r, [0, 0, 1])); }
  if (t >= CUT[1] && t < 3.18) { const r = lerp(1500, 0, eo(seg(t, CUT[1], 3.18))); over(() => circle(560, 1140, r, [0, 0, 1])); }
}

// ---------------------------------------------------------------- subtitles: a paper knockout strip, text on the Blue plate
const SUBS = [
  [0, CUT[1], 'Він пофарбував свій танк у рожевий. Навмисно.'],
  [CUT[1], CUT[2], 'Весь полк реготав: «Фламінго!»'],
  [CUT[2], CUT[3], 'А на світанку ворожі літаки шукали зелені танки…'],
  [CUT[3], DUR, '…і пролетіли повз квіткове поле. Фламінго сміявся останнім.'],
];
function wrap(s, max) { g.font = '600 50px Jost'; const w = s.split(' '), L = []; let cur = ''; for (const x of w) { const n = cur ? cur + ' ' + x : x; if (g.measureText(n).width > max && cur) { L.push(cur); cur = x; } else cur = n; } L.push(cur); return L; }
function subtitle(t) {
  const s = SUBS.find(([a, b]) => t >= a && t < b); if (!s) return;
  screen();
  const L = wrap(s[2], 900), lh = 64, h = L.length * lh + 40, rise = (1 - eo(seg(t, s[0], s[0] + .12))) * 14;
  g.font = '600 50px Jost'; const w = Math.max(...L.map(l => g.measureText(l).width)) + 64, y0 = 1640 - h / 2 + rise;
  rrect(540 - w / 2, y0, w, h, 10, [0, 0, 0]);                              // zero ink = paper
  L.forEach((l, i) => text(l, 540, y0 + 20 + lh * (i + .5) + 2, '600 50px Jost', [1, 0, 0], 'center', 'middle'));
}

// ---------------------------------------------------------------- registration: fixed per shot, kicks on accents, drift in the dawn
const BASE = [[[0, 0], [4, -3], [-4, 3]], [[0, 0], [-3, -4], [5, 2]], [[0, 0], [3, 4], [-5, -2]], [[0, 0], [5, -2], [-3, 4]]];
const KICKS = [[.30, 8], [B.pink, 13], [B.purpose, 7], [B.flamingo, 14], [B.dawn, 8], [B.flamingo2, 9], [B.last, 13]];
const DIRS = [[0, 0], [1, -.7], [-.9, .8]];
function registration(t, shot) {
  const off = BASE[shot].map(p => p.slice());
  for (const [at, amp] of KICKS) {
    const d = t - at; if (d < 0 || d > .35) continue;
    const a = amp * Math.exp(-d * 14) * Math.cos(d * 38);
    for (let i = 1; i < 3; i++) { off[i][0] += DIRS[i][0] * a; off[i][1] += DIRS[i][1] * a; }
  }
  if (shot === 2) { const dr = 22 * eio(seg(t, 5.6, CUT[3])); off[1][0] += dr; off[2][0] -= dr * .8; off[2][1] += dr * .4; }
  return off;
}

window.DUR = DUR;
window.render = t => {
  const shot = t < CUT[1] ? 0 : t < CUT[2] ? 1 : t < CUT[3] ? 2 : 3;
  [shot1, shot2, shot3, shot4][shot](t);
  pinkSwallow(t);
  subtitle(t);
  const gate = [1, 1, shot === 0 ? seg(t, B.paintOn - .04, B.paintOn + .02) : 1];
  print(plate, { seed: Math.floor(t * 12), sheet: shot * 1.7 + .3, off: registration(t, shot), gate, boil: .35 });
};
window.READY = true;
