// "Iowa" — hook + intro of a small-town revenge story. Narrated, 38.3 s, 9:16.
import * as S from '../../engine/stage.js';
import { THREE } from '../../engine/stage.js';
import { pose, keys, walk, emotionTrack, drawActor, drawCrowd, INK, CARD_PX, PPM, GROUND_PX } from '../../engine/rig.js';

export const FPS = 30, TOTAL = 1150;
const env = await (await fetch('./env.json')).json();
const words = await (await fetch('./words.json')).json();
const talkAt = f => { const i = Math.round(f); return Math.min(1, ((env[i] || 0) * 0.7 + (env[i + 1] || 0) * 0.3)) > 0.18 ? Math.min(1, (env[i] || 0) * (0.75 + 0.25 * Math.sin(f * 1.9))) : 0; };

// ---------------- cast ----------------
const SPEC = {
  hero:  { shirt: '#5a86b4', plaid: true, pants: '#3d4f6e', hair: '#5a3a24', hairStyle: 'messy', stubble: true, shoe: '#2a221c', seed: 1 },
  wife:  { shirt: '#6f9a6a', buttons: true, skirt: '#8a8f9a', hair: '#8a3b24', hairStyle: 'ponytail', glasses: true, blush: true, waist: 0.1, chest: 0.13, seed: 2 },
  lady:  { shirt: '#e49bb0', skirt: '#e49bb0', hair: '#f0d27a', hairStyle: 'bouffant', pearls: true, cross: true, lipstick: '#c2304a', bag: '#7b3b46', waist: 0.11, chest: 0.15, seed: 3 },
  gran:  { shirt: '#c9a05a', skirt: '#7a6a8a', hair: '#b9b4ad', hairStyle: 'short', glasses: true, waist: 0.13, chest: 0.15, seed: 4 },
  husb:  { shirt: '#f2efe6', tie: '#2f3b5c', pants: '#3a3a40', hair: '#3a2a20', hairStyle: 'short', seed: 5 },
  kid:   { shirt: '#e0b040', pants: '#4a5a7a', hair: '#f0d27a', hairStyle: 'messy', scale: 0.62, headScale: 1.15, seed: 6 },
  grad:  { gown: '#2a2a3a', pants: '#2a2a3a', hair: '#5a3a24', hairStyle: 'messy', stubble: true, shoe: '#2a221c', seed: 1 },
};

// ---------------- world ----------------
S.init(1080, 1920);
S.ground(); S.hills();
// main street (x -14..20)
S.church(-10, -17); S.fastfood(2, -14.8); S.cinema(12, -15.2);
S.house(-22, -18, { wall: '#e8d9b5', roofCol: '#7a5a48' }); S.house(24, -18, { wall: '#d9e0e4', roofCol: '#6b4f4f' });
for (const x of [-16, -4, 7, 19, 28]) S.lamp(x, -10.4);
for (const x of [-18, 9.5, 31]) S.lamp(x, 1.6);
S.truck(-21, -7.2, '#8aa6b8'); S.truck(20, -4.6, '#b06a4a', Math.PI);
S.tree(-14.5, -12.5, 0.9); S.tree(6.8, -12.8, 0.75); S.tree(-28, -14, 1.1); S.tree(30, -13, 1.0);
S.bench(-8, 1.3); S.mailbox(4, 1.5);
// lady's perfect house (x 40)
const ladyHouse = S.house(40, -19.5, { wall: '#f7f3ea', roofCol: '#4f6f9a', door: '#c2304a', w: 8 });
S.fence(35, 45, -13.2); S.tree(34, -16, 0.9, '#7d9a4f'); S.tree(46.5, -15.5, 0.8);
for (const x of [37, 43]) S.mesh(new THREE.SphereGeometry(0.6, 10, 8), S.toon('#d98aa0'), x, 0.4, -14);
// gossip neighbour (x 60)
S.house(60, -19.5, { wall: '#f2d98a', roofCol: '#8a5a3c' }); S.fence(55, 65, -13.2, '#f7f2e6'); S.tree(54, -15.5, 1.0); S.mailbox(66, -11.8);
// hero's porch (x 80)
S.house(80, -19.5, { wall: '#c9d8b8', roofCol: '#6b5a4a' }); S.tree(74.5, -15, 1.1); S.truck(85.5, -12.2, '#a85a48', 0.2);
// edge of town (x 100+) : cornfield, water tower, bench
S.cornfield(96, 150, -45, -14.5); S.cornfield(128, 160, 6, 22);
S.waterTower(124, -52); S.bench(106, 1.3); S.lamp(103, 1.8);
// school (x -70), lawn instead of road there
S.school(-70, -22); S.bleachers(-74.5, -11.5, 13); S.tree(-58, -14, 1.1); S.tree(-83, -13, 1.0);
S.bgTrees(-120, 160, -60, -32, 50);


// crowd of 60 graduates on the bleachers (one flat card sheet)
const crowdTex = S.canvasTex(2048, 512, () => {});
const crowdCanvas = crowdTex.image, crowdCtx = crowdCanvas.getContext('2d');
const crowd = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 3.15), new THREE.MeshBasicMaterial({ map: crowdTex, transparent: true, alphaTest: 0.1 }));
crowd.position.set(-74.5, 0.5 + 1.575, -12.5); crowd.castShadow = true;
crowd.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: crowdTex, alphaTest: 0.5 });
S.scene.add(crowd);

// ---------------- cards ----------------
const C = {}; for (const k of ['hero', 'wife', 'lady', 'gran', 'husb', 'kid']) C[k] = new S.Card();
// fx cards (no contact shadow, no cast shadow)
function fxCard(w, h) {
  const t = S.canvasTex(1024, Math.round(1024 * h / w), () => {});
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  m.renderOrder = 5; m.userData.noNormal = true; S.scene.add(m);
  return { m, t, ctx: t.image.getContext('2d'), W: 1024, H: Math.round(1024 * h / w) };
}
const FX = { a: fxCard(4, 4), b: fxCard(4, 4), fire: [], smoke: fxCard(16, 10), caps: fxCard(14, 7) };
for (let i = 0; i < 5; i++) FX.fire.push(fxCard(4, 5));
const fireLight = new THREE.PointLight(0xff7a2a, 0, 30, 1.4); fireLight.position.set(40, 4, -14); S.scene.add(fireLight);

function place(fx, x, y, z) { fx.m.position.set(x, y, z); fx.m.visible = true; }
function faceCam(fx) { fx.m.quaternion.copy(S.camera.quaternion); }

// ---------------- helpers ----------------
const seg = (f, a, b) => Math.min(1, Math.max(0, (f - a) / (b - a)));
function actor(name, f, st) {
  const c = C[name]; c.show(true); c.set(st.x, st.z); c.clear();
  drawActor(c.ctx, st.spec || SPEC[name], st.p, st.e(f), { facing: st.F, f, talk: st.talk || 0, prop: st.prop, glow: st.glow, cap: st.cap, frazzle: st.frazzle, soot: st.soot, gaze: st.gaze });
  c.done(); c.shadowScale((st.spec || SPEC[name]).scale || 1);
}
function rnd(s) { let x = s >>> 0; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
function inkLine(ctx, pts, w = 6, col = INK) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
function burst(fx, f, t, col = '#1c1510') { // impact rays
  const { ctx, W, H } = fx; ctx.clearRect(0, 0, W, H);
  const r = rnd(Math.floor(f / 2) + 9);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + r() * 0.2, r0 = W * (0.25 + 0.1 * t), r1 = r0 + W * (0.12 + r() * 0.12) * (1 - t * 0.5); inkLine(ctx, [[W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0], [W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1]], 10 * (1 - t) + 2, col); }
  fx.t.needsUpdate = true;
}
function gossip(fx, f, t) { // whisper squiggles & symbols flowing left->right
  const { ctx, W, H } = fx; ctx.clearRect(0, 0, W, H);
  const r = rnd(Math.floor(f / 3) + 3);
  const syms = ['?', '!', '#', '@', '*', '!?'];
  for (let i = 0; i < 6; i++) {
    const p = ((t * 1.6 + i / 6) % 1);
    const x = W * (0.1 + 0.8 * p), y = H * 0.45 - Math.sin(p * Math.PI) * H * 0.18 + (r() - 0.5) * 8;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    if (i % 2) { ctx.font = 'bold 110px DejaVu Sans'; ctx.fillStyle = i % 4 === 1 ? '#c2304a' : INK; ctx.textAlign = 'center'; ctx.fillText(syms[i], x, y); }
    else { const pts = []; for (let k = 0; k < 24; k++) { const a = k * 0.8; pts.push([x - 40 + k * 3.4 + Math.cos(a) * 14, y + Math.sin(a) * 14]); } inkLine(ctx, pts, 6); }
  }
  ctx.globalAlpha = 1; fx.t.needsUpdate = true;
}
function flames(fx, f, k, amt) {
  const { ctx, W, H } = fx; ctx.clearRect(0, 0, W, H);
  if (amt <= 0) { fx.t.needsUpdate = true; return; }
  const n = 5;
  for (let layer = 0; layer < 3; layer++) {
    const col = ['#e2552b', '#f29a2e', '#f8d35a'][layer], sc = [1, 0.72, 0.45][layer];
    for (let i = 0; i < n; i++) {
      const bx = W * (0.15 + 0.7 * i / (n - 1)), hh = H * 0.85 * amt * sc * (0.65 + 0.35 * Math.sin(f * 0.45 + i * 2.1 + k));
      const sw = Math.sin(f * 0.3 + i + k) * 40 * sc, bw = W * 0.13 * sc + 20;
      ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(bx - bw, H - 10); ctx.quadraticCurveTo(bx - bw * 0.9, H - hh * 0.55, bx + sw, H - hh);
      ctx.quadraticCurveTo(bx + bw * 0.9, H - hh * 0.5, bx + bw, H - 10); ctx.closePath(); ctx.fill();
      if (layer === 0) { ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke(); }
    }
  }
  fx.t.needsUpdate = true;
}
function smoke(fx, f, amt) {
  const { ctx, W, H } = fx; ctx.clearRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    const p = ((f * 0.008 + i / 14) % 1);
    const x = W * (0.3 + 0.4 * ((i * 37) % 10) / 10) + Math.sin(p * 6 + i) * 40 + p * 160, y = H * (0.95 - p * 0.9), r = (60 + p * 160) * amt;
    ctx.globalAlpha = 0.85 * (1 - p) * amt;
    ctx.fillStyle = '#5b524c'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 1; fx.t.needsUpdate = true;
}
function tumbleweed(fx, f) {
  const { ctx, W, H } = fx; ctx.clearRect(0, 0, W, H);
  const r = rnd(5); ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-f * 0.25);
  for (let i = 0; i < 26; i++) { const a0 = r() * 7, a1 = a0 + 1 + r() * 2.5, rr = W * (0.18 + r() * 0.2); ctx.strokeStyle = i % 3 ? '#8a6a3c' : INK; ctx.lineWidth = i % 3 ? 7 : 4; ctx.beginPath(); ctx.arc((r() - 0.5) * 40, (r() - 0.5) * 40, rr, a0, a1); ctx.stroke(); }
  ctx.restore(); fx.t.needsUpdate = true;
}
function capsToss(fx, f, t) {
  const { ctx, W, H } = fx; ctx.clearRect(0, 0, W, H);
  if (t <= 0) { fx.t.needsUpdate = true; return; }
  const r = rnd(11);
  for (let i = 0; i < 26; i++) {
    const x0 = W * (0.05 + 0.9 * r()), vx = (r() - 0.5) * 300, vy = 900 + r() * 500;
    const tt = t * 1.4, x = x0 + vx * tt, y = H - (vy * tt - 1100 * tt * tt) - 40;
    const a = tt * (4 + r() * 6) * (r() > 0.5 ? 1 : -1);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#26222a'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(0, -16); ctx.lineTo(40, 0); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e2b23a'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(24, 22); ctx.stroke(); ctx.restore();
  }
  fx.t.needsUpdate = true;
}
function flash(fx, t) { const { ctx, W, H } = fx; ctx.clearRect(0, 0, W, H); ctx.fillStyle = `rgba(255,252,240,${t})`; ctx.fillRect(0, 0, W, H); fx.t.needsUpdate = true; }

// ---------------- shots ----------------
// camera key = [tx,ty,tz, az°, el°, dist, fov]
const SHOTS = [
  { name: 'hook', f0: 0, f1: 72, cam: [[0, [17, 1.25, 0, 30, -8, 5.0, 42]], [8, [17, 1.25, 0, 28, -9, 4.4, 42]], [72, [17, 1.3, 0, 22, -11, 3.7, 42]]] },
  { name: 'gossip', f0: 72, f1: 237, cam: [[72, [-70.5, 1.1, -7, 22, -6, 4.6, 42]], [150, [-70.4, 1.1, -7, 28, -5, 4.9, 42]], [192, [-69.95, 1.1, -7, 30, -4, 6.6, 44]], [237, [-69.95, 1.12, -7, 34, -6, 6.2, 44]]] },
  { name: 'phone', f0: 237, f1: 330, cam: [[237, [80, 1.15, -11, 32, -8, 4.8, 42]], [262, [80, 1.3, -11, 28, -13, 4.3, 42]], [330, [80, 1.45, -11, 22, -17, 3.7, 42]]] },
  { name: 'fire', f0: 330, f1: 447, cam: [[330, [40, 1.0, -10.5, 18, -3, 6.0, 42]], [402, [40, 1.05, -10.5, 22, -4, 5.6, 42]], [403, [40, 1.7, -10.5, -28, -14, 6.4, 46]], [447, [40, 1.9, -10.5, -34, -16, 7.0, 46]]] },
  { name: 'boring', f0: 447, f1: 621, cam: [[447, [103.6, 2.0, -2, 32, 8, 14, 42]], [520, [105.6, 1.5, -0.5, 30, 2, 9, 42]], [621, [106.1, 0.95, 1.2, 26, -5, 4.4, 42]]] },
  { name: 'smaller', f0: 621, f1: 732, cam: [[621, [117, 1.2, 0, 26, -6, 4.4, 42]], [732, [117, 1.25, 0, 20, -9, 3.8, 42]]] },
  { name: 'street', f0: 732, f1: 772, cam: [[732, [-1, 2.6, -6, 30, 11, 22, 40]], [772, [-2.5, 2.4, -6, 27, 10, 20, 40]]] },
  { name: 'church', f0: 772, f1: 804, cam: [[772, [-5, 1.6, -1, 26, -17, 5.6, 46]], [804, [-5, 1.7, -1, 22, -19, 5.2, 46]]] },
  { name: 'food', f0: 804, f1: 832, cam: [[804, [6.6, 1.4, -1, 26, -10, 5.0, 44]], [832, [6.6, 1.45, -1, 23, -11, 4.7, 44]]] },
  { name: 'cinema', f0: 832, f1: 885, cam: [[832, [16.6, 1.5, -1, 26, -10, 5.2, 44]], [885, [16.6, 1.5, -1, 21, -12, 4.6, 44]]] },
  { name: 'grad', f0: 885, f1: 987, cam: [[885, [-71.6, 1.4, -6.5, 26, -6, 6.6, 44]], [960, [-71.6, 1.4, -6.5, 24, -8, 6.0, 44]], [987, [-71.6, 1.5, -6.5, 22, -10, 6.3, 44]]] },
  { name: 'fence', f0: 987, f1: 1150, cam: [[987, [60.1, 1.12, -11.6, 24, -5, 4.8, 42]], [1030, [60.6, 1.12, -11.6, 27, -6, 5.9, 43]], [1100, [60.7, 1.15, -11.6, 29, -7, 5.7, 43]], [1150, [60.8, 1.2, -11.6, 31, -9, 5.0, 43]]] },
];

// emotion tracks (absolute frames)
const E = {
  heroHook: emotionTrack([[0, 'determined'], [46, 'angry']], [30, 64]),
  lady1: emotionTrack([[72, 'gossip'], [150, 'smug'], [205, 'sly']], [120, 182]),
  gran1: emotionTrack([[72, 'neutral'], [100, 'shocked'], [150, 'shocked'], [175, 'angry']], [140, 210]),
  wife1: emotionTrack([[150, 'sad']], [175, 215]),
  heroPhone: emotionTrack([[237, 'sad'], [255, 'shocked'], [272, 'determined'], [300, 'sly']], [250, 290]),
  fam: emotionTrack([[330, 'proud'], [403, 'shocked']], [370]),
  ladyFire: emotionTrack([[330, 'proud'], [403, 'shocked'], [425, 'sad']], [370]),
  heroBored: emotionTrack([[447, 'bored'], [496, 'yawn'], [530, 'bored']], [480, 580, 610]),
  heroSmall: emotionTrack([[621, 'neutral'], [680, 'smug']], [650, 715]),
  heroTour: emotionTrack([[732, 'neutral'], [772, 'happy'], [804, 'happy'], [832, 'happy'], [860, 'proud']], [790, 850]),
  heroGrad: emotionTrack([[885, 'proud'], [955, 'happy']], [920]),
  ladyFence: emotionTrack([[987, 'gossip'], [1100, 'shocked']], [1040]),
  granFence: emotionTrack([[987, 'gossip'], [1020, 'shocked'], [1060, 'gossip'], [1100, 'shocked']], [1075]),
  heroFence: emotionTrack([[1005, 'smug'], [1037, 'sly'], [1095, 'smug'], [1112, 'sly']], [1060]),
};

function hideAll() {
  for (const k in C) C[k].show(false);
  for (const fx of [FX.a, FX.b, FX.smoke, FX.caps, ...FX.fire]) fx.m.visible = false;
  crowd.visible = false; fireLight.intensity = 0;
}

export function frame(f) {
  hideAll();
  const sh = SHOTS.find(s => f >= s.f0 && f < s.f1) || SHOTS[SHOTS.length - 1];
  S.setCam(S.camTrack(f, sh.cam));
  const T = talkAt(f);
  switch (sh.name) {
    case 'hook': {
      const p = keys(f, [[0, { aN: [25, 30], look: 0, lean: 0 }], [5, { aN: [100, 70], hN: 'palm', lean: -5, look: 0, squash: 1.03 }], [9, { aN: [92, 72], hN: 'palm', lean: -2, look: 0 }],
        [38, { aN: [95, 70], hN: 'palm', lean: -2, look: 0 }], [44, { aN: [80, 8], hN: 'point', lean: 7, look: 0, head: 4 }], [72, { aN: [82, 6], hN: 'point', lean: 9, look: 0, head: 5 }]]);
      if (f >= 38 && f < 72) p.aN = [p.aN[0] + Math.sin(f * 0.9) * 4, p.aN[1]];
      actor('hero', f, { x: 17, z: 0, F: -1, p, e: E.heroHook, talk: T });
      if (f < 22) { burst(FX.a, f, seg(f, 2, 22)); place(FX.a, 17, 1.3, -0.4); faceCam(FX.a); }
      break;
    }
    case 'gossip': {
      // lady whispers to gran, then the wife walks out of school with her box
      const ladyP = keys(f, [[72, { aN: [40, 150], aF: [-12, 60], lean: 9, head: 6, look: 0.8 }], [150, { aN: [40, 150], aF: [-12, 60], lean: 9, head: 6, look: 0.8 }],
        [160, { aN: [20, 30], aF: [-12, 60], lean: -3, head: -4, look: 0.7 }], [205, { aN: [18, 40], aF: [-12, 60], lean: -4, head: -6, look: 0.1 }], [237, { aN: [60, 120], hN: 'palm', aF: [-12, 60], lean: -3, head: -8, look: 0 }]]);
      actor('lady', f, { x: -70.95, z: -7, F: 1, p: ladyP, e: E.lady1, prop: 'handbag', gaze: f > 205 ? -0.5 : 0 });
      const gF = f < 160 ? -1 : 1;
      const granP = keys(f, [[72, { lean: -6, head: -10, look: 0.8 }], [100, { aN: [40, 150], aF: [42, 150], hN: 'palm', hF: 'palm', lean: -8, head: -4, look: 0.6, squash: 1.04 }],
        [150, { aN: [40, 150], aF: [42, 150], hN: 'palm', hF: 'palm', lean: -8, look: 0.6 }], [166, { aN: [95, 5], hN: 'point', lean: 8, look: 0.8 }], [237, { aN: [92, 8], hN: 'point', lean: 9, look: 0.8 }]]);
      actor('gran', f, { x: -70.05, z: -7, F: gF, p: granP, e: E.gran1 });
      if (f >= 140) {
        const wt = seg(f, 140, 192);
        const wx = -66.6 + (-68.95 + 66.6) * (1 - Math.pow(1 - wt, 1.6));
        let wp = wt < 1 ? walk((f - 140) / 22, 0.75, { aN: [18, 75], aF: [22, 75], hN: 'fist', hF: 'fist', lean: 4, head: 10, look: 0.6 }) : keys(f, [[192, { aN: [18, 75], aF: [22, 75], head: 12, lean: 6, look: 0.5 }], [237, { aN: [16, 78], aF: [20, 78], head: 18, lean: 9, look: 0.3, squash: 0.97 }]]);
        actor('wife', f, { x: wx, z: -7, F: -1, p: wp, e: E.wife1, prop: 'box', gaze: 0.3 });
      }
      if (f >= 80 && f < 150) { gossip(FX.a, f, seg(f, 80, 150)); const w = S.cardW(C.lady, 0, 1.75, 0.1); place(FX.a, -70.5, 1.9, -6.9); FX.a.m.scale.setScalar(0.5); faceCam(FX.a); }
      break;
    }
    case 'phone': {
      const p = keys(f, [[237, { aN: [35, 75], aF: [-5, 20], lean: 14, head: 22, look: 0.6, lN: [25, 50], lF: [-10, 30] }], [250, { aN: [38, 75], lean: 16, head: 24, look: 0.6, lN: [25, 50], lF: [-10, 30] }],
        [262, { aN: [150, 15], aF: [-20, 30], lean: -8, head: -12, look: 0.3, squash: 1.05 }], [272, { aN: [140, 20], aF: [-15, 25], lean: -5, head: -6, look: 0.2 }], [330, { aN: [135, 25], aF: [-15, 25], lean: -4, head: -4, look: 0.1 }]]);
      const glow = seg(f, 256, 266);
      actor('hero', f, { x: 80, z: -11, F: 1, p, e: E.heroPhone, prop: 'phone', glow, gaze: f < 255 ? 0.3 : -0.2 });
      if (f >= 262 && f < 290) { burst(FX.a, f, seg(f, 262, 290), '#2a6f8a'); const w = S.cardW(C.hero, 0.25, 2.15, 0.2); place(FX.a, w.x, w.y, w.z); FX.a.m.scale.setScalar(0.6); faceCam(FX.a); }
      break;
    }
    case 'fire': {
      const burn = f >= 403;
      const famP = (over) => keys(f, [[330, { ...over }], [400, { ...over }], [403, { aN: [150, 10], aF: [150, 10], hN: 'palm', hF: 'palm', lean: -12, squash: 1.08, look: 0 }], [412, { aN: [135, 30], aF: [140, 30], hN: 'palm', hF: 'palm', lean: -6, look: 0, y: 0.12 }], [420, { aN: [130, 40], aF: [135, 40], hN: 'palm', hF: 'palm', lean: -4, look: 0 }], [447, { aN: [40, 150], aF: [42, 150], hN: 'palm', hF: 'palm', lean: 4, look: 0 }]]);
      actor('husb', f, { x: 39.15, z: -10.5, F: 1, p: famP({ aN: [55, 100], aF: [-5, 10], look: 0.2 }), e: E.fam, frazzle: burn, soot: burn });
      actor('kid', f, { x: 39.95, z: -10.3, F: 1, p: famP({ aN: [160, 0], aF: [-10, 10], hN: 'palm', look: 0, y: f < 400 ? Math.abs(Math.sin(f * 0.2)) * 0.06 : 0 }), e: E.fam, soot: burn });
      actor('lady', f, { x: 40.85, z: -10.5, F: -1, p: famP({ aN: [65, 90], aF: [-8, 60], look: 0.1, lean: -2 }), e: E.ladyFire, prop: 'handbag', frazzle: burn, soot: burn });
      if (f >= 356 && f < 368) { flash(FX.b, 1 - seg(f, 356, 368)); place(FX.b, S.camera.position.x, S.camera.position.y, S.camera.position.z); const d = new THREE.Vector3(); S.camera.getWorldDirection(d); FX.b.m.position.addScaledVector(d, 0.5); faceCam(FX.b); }
      if (burn) {
        const amt = seg(f, 403, 418);
        const spots = [[37, 3.2, -15.8], [40, 5.6, -17.5], [43, 3.2, -15.8], [38.6, 6.3, -19], [41.6, 6.0, -21]];
        FX.fire.forEach((fx, i) => { flames(fx, f, i * 1.7, amt); const s = spots[i]; place(fx, s[0], s[1] + 2.4 * amt, s[2]); fx.m.scale.setScalar(0.6 + amt * 0.7); faceCam(fx); });
        smoke(FX.smoke, f, amt); place(FX.smoke, 40.5, 11, -21); faceCam(FX.smoke);
        fireLight.intensity = (22 + 8 * Math.sin(f * 0.7)) * amt;
        if (f < 425) { burst(FX.a, f, seg(f, 403, 425), '#c2304a'); place(FX.a, 40, 1.5, -10.9); FX.a.m.scale.setScalar(0.9); faceCam(FX.a); }
      }
      break;
    }
    case 'boring': {
      const p = keys(f, [[447, { lN: [82, 84], lF: [78, 82], aN: [62, 128], aF: [20, 70], hN: 'fist', lean: 14, head: 16, look: 0.2 }],
        [490, { lN: [82, 84], lF: [78, 82], aN: [62, 128], aF: [20, 70], lean: 14, head: 16, look: 0.2 }], [500, { lN: [82, 84], lF: [78, 82], aN: [165, 20], aF: [160, 25], hN: 'fist', hF: 'fist', lean: -6, head: -14, look: 0, squash: 1.05 }],
        [522, { lN: [82, 84], lF: [78, 82], aN: [160, 25], aF: [155, 25], lean: -6, head: -12, look: 0 }], [536, { lN: [82, 84], lF: [78, 82], aN: [62, 128], aF: [20, 70], lean: 14, head: 16, look: 0.2 }], [621, { lN: [84, 86], lF: [80, 84], aN: [60, 130], aF: [18, 70], lean: 16, head: 18, look: 0.1 }]]);
      p.y = 0.04;
      actor('hero', f, { x: 106, z: 1.78, F: 1, p, e: E.heroBored });
      // tumbleweed rolls along the road
      const tx = 122 - (f - 447) * 0.11; tumbleweed(FX.b, f); place(FX.b, tx, 0.45 + Math.abs(Math.sin(f * 0.18)) * 0.35, -5); FX.b.m.scale.setScalar(0.24); faceCam(FX.b);
      break;
    }
    case 'smaller': {
      const p = keys(f, [[621, { aN: [20, 30], look: 0, lean: 0 }], [640, { aN: [55, 75], hN: 'pinch', look: 0, head: -4 }], [688, { aN: [56, 76], hN: 'pinch', look: 0, head: -6 }],
        [694, { aN: [58, 72], hN: 'pinch', look: 0, head: 6, lean: 4, squash: 0.97 }], [732, { aN: [57, 73], hN: 'pinch', look: 0, head: 8, lean: 5 }]]);
      actor('hero', f, { x: 117, z: 0, F: -1, p, e: E.heroSmall, talk: T });
      break;
    }
    case 'street': {
      actor('hero', f, { x: -1 - (f - 732) * 0.045, z: -10.6, F: -1, p: walk((f - 732) / 20, 1, { look: 0.7 }), e: E.heroTour });
      break;
    }
    case 'church': case 'food': case 'cinema': {
      const X = { church: -5, food: 6.6, cinema: 16.6 }[sh.name];
      const f0 = sh.f0;
      let p;
      if (sh.name === 'cinema') p = keys(f, [[f0, { aN: [30, 30], look: 0.4 }], [f0 + 8, { aN: [160, 5], hN: 'palm', look: 0.2, squash: 1.04 }], [f0 + 22, { aN: [150, 10], hN: 'palm', look: 0.1 }], [f0 + 28, { aN: [158, 4], hN: 'palm', look: 0, head: -6 }], [885, { aN: [152, 8], hN: 'palm', look: 0, head: -4 }]]);
      else p = keys(f, [[f0, { aN: [30, 30], look: 0.7 }], [f0 + 7, { aN: [138, 6], hN: 'point', lean: 4, look: 0.7, head: -12, squash: 1.04 }], [sh.f1, { aN: [134, 8], hN: 'point', lean: 4, look: 0.6, head: -14 }]]);
      actor('hero', f, { x: X, z: -1, F: -1, p, e: E.heroTour, talk: sh.name === 'cinema' ? 0 : 0 });
      break;
    }
    case 'grad': {
      const p = keys(f, [[885, { aN: [35, 60], aF: [-8, 15], look: 0.2 }], [950, { aN: [35, 60], aF: [-8, 15], look: 0.2 }], [962, { aN: [70, 60], aF: [72, 60], hN: 'palm', hF: 'palm', look: 0, head: -10, squash: 0.96, y: 0.02 }],
        [987, { aN: [72, 58], aF: [70, 60], hN: 'palm', hF: 'palm', look: 0, head: -12 }]]);
      actor('hero', f, { x: -71.6, z: -6.5, F: 1, p, e: E.heroGrad, spec: SPEC.grad, cap: true, prop: f < 958 ? 'diploma' : null });
      crowd.visible = true; const t = seg(f, 966, 987); capsToss(FX.caps, f, t); place(FX.caps, -74.5, 4.2, -12.2); faceCam(FX.caps);
      break;
    }
    case 'fence': {
      const ladyF = f < 1100 ? -1 : 1;
      const lp = keys(f, [[987, { aN: [40, 150], aF: [-10, 60], lean: 10, head: 6, look: 0.8 }], [1015, { aN: [25, 40], aF: [-10, 60], lean: 2, look: 0.8 }], [1060, { aN: [40, 150], aF: [-10, 60], lean: 10, head: 6, look: 0.8 }],
        [1098, { aN: [40, 150], aF: [-10, 60], lean: 10, head: 6, look: 0.8 }], [1104, { aN: [40, 150], aF: [42, 150], hN: 'palm', hF: 'palm', lean: -10, look: 0.5, squash: 1.06, y: 0.08 }], [1150, { aN: [40, 150], aF: [42, 150], hN: 'palm', hF: 'palm', lean: -6, look: 0.5 }]]);
      actor('lady', f, { x: 60.25, z: -11.6, F: ladyF, p: lp, e: E.ladyFence, prop: 'handbag', frazzle: f >= 1100 });
      const gp = keys(f, [[987, { lean: -6, head: -10, look: 0.8 }], [1015, { aN: [40, 150], hN: 'point', lean: 10, head: 6, look: 0.8 }], [1050, { aN: [40, 150], hN: 'point', lean: 10, head: 6, look: 0.8 }], [1060, { lean: -6, head: -8, look: 0.8 }],
        [1098, { lean: -6, head: -8, look: 0.8 }], [1104, { aN: [150, 10], aF: [150, 10], hN: 'palm', hF: 'palm', lean: -12, look: 0.4, squash: 1.06, y: 0.1 }], [1150, { aN: [140, 20], aF: [140, 20], hN: 'palm', hF: 'palm', lean: -8, look: 0.4 }]]);
      actor('gran', f, { x: 59.4, z: -11.6, F: f < 1100 ? 1 : 1, p: gp, e: E.granFence });
      if (f >= 1003) {
        const t = seg(f, 1003, 1030);
        const hx = 63.4 + (61.3 - 63.4) * (1 - Math.pow(1 - t, 2));
        const hp = t < 1 ? walk((f - 1003) / 18, 0.9, { look: 0.7 }) : keys(f, [[1030, { lean: 16, head: 8, look: 0.8, aN: [30, 20] }], [1037, { lean: 4, head: -4, look: 0.1, aN: [30, 20] }],
          [1088, { lean: 4, head: -4, look: 0.05, aN: [60, 60], hN: 'palm' }], [1104, { lean: 2, look: 0, aN: [42, 148], hN: 'point', head: -6 }], [1150, { lean: 2, look: 0, aN: [42, 148], hN: 'point', head: -8 }]]);
        actor('hero', f, { x: hx, z: -11.2, F: -1, p: hp, e: E.heroFence, talk: f >= 1037 && f < 1100 ? T : 0, gaze: f > 1037 ? 0 : 0.5 });
      }
      if (f >= 995 && f < 1060) { gossip(FX.a, f, seg(f, 995, 1060)); place(FX.a, 59.85, 2.0, -11.5); FX.a.m.scale.setScalar(0.45); faceCam(FX.a); }
      break;
    }
  }
  crowdCtx.clearRect(0, 0, 2048, 512); drawCrowd(crowdCtx, 2048, 512, 60, f); crowdTex.needsUpdate = true;
  crowd.rotation.y = 0;
  S.render(f);
}

// ---------------- captions (burned in, current word highlighted) ----------------
const chunks = [];
{
  let cur = [];
  words.forEach((w, i) => {
    cur.push(w);
    const len = cur.map(x => x[0]).join(' ').length;
    const brk = /[.,…»]$/.test(w[0]) || len > 16 || cur.length >= 3;
    const gap = words[i + 1] ? words[i + 1][1] - w[2] : 9;
    if (brk || gap > 0.35) { chunks.push(cur); cur = []; }
  });
  if (cur.length) chunks.push(cur);
}
export function drawCaption(ctx, f, W, H) {
  const t = f / FPS;
  let ci = -1;
  for (let i = 0; i < chunks.length; i++) { const c = chunks[i]; const end = Math.max(c[c.length - 1][2] + 0.35, 0); const next = chunks[i + 1] ? chunks[i + 1][0][1] : 99; if (t >= c[0][1] - 0.05 && t < Math.min(next, end + 0.6)) ci = i; }
  if (ci < 0) return;
  const c = chunks[ci];
  ctx.font = 'bold 78px "DejaVu Sans"'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const parts = c.map(w => w[0].toUpperCase());
  const sp = 22, widths = parts.map(p => ctx.measureText(p).width);
  // wrap to lines of max width
  const lines = [[]]; let lw = 0;
  parts.forEach((p, i) => { if (lw + widths[i] > W - 140 && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(i); lw += widths[i] + sp; });
  const y0 = H * 0.735 - (lines.length - 1) * 50;
  const pop = Math.min(1, (t - c[0][1] + 0.05) / 0.12);
  lines.forEach((ln, li) => {
    const tw = ln.reduce((a, i) => a + widths[i], 0) + sp * (ln.length - 1);
    let x = (W - tw) / 2; const y = y0 + li * 100;
    for (const i of ln) {
      const active = t >= c[i][1] - 0.03;
      ctx.save(); ctx.translate(x + widths[i] / 2, y); const s = 0.85 + 0.15 * pop; ctx.scale(s, s);
      ctx.lineWidth = 16; ctx.strokeStyle = '#1c1510'; ctx.strokeText(parts[i], -widths[i] / 2, 0);
      ctx.fillStyle = active ? '#ffd23f' : '#fffaf0'; ctx.fillText(parts[i], -widths[i] / 2, 0);
      ctx.restore(); x += widths[i] + sp;
    }
  });
}
