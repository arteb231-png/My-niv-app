// IOWA — world, 3D props (placed through cardW), FX and camera. Story lives in story.js.
import * as S from '../../engine/stage.js';
import { THREE, toon, canvasTex } from '../../engine/stage.js';
import * as FX from '../../engine/fx.js';
import * as STORY from './story.js';
import { seg } from '../../engine/storykit.js';
import { INK } from '../../rig/rig.js';
export const { TOTAL, KEYF } = STORY;

S.init(1080, 1920);
S.hills(); S.bgTrees(-140, 280, -75, -38, 70);
const env = await (await fetch('./env.json')).json();
const talkAt = f => { const v = env[Math.round(f)] || 0; return v > 0.18 ? Math.min(1, v * (0.75 + 0.25 * Math.sin(f * 1.9))) : 0; };

// ---------------- locations ----------------
// main street
S.buildSetting('street', { x: 0, z: 0 });
S.church(-10, -17); S.diner(2, -14.8); S.cinema(12, -15.2);
S.house(-22, -18, { wall: '#e8d9b5', roofCol: '#7a5a48' }); S.house(26, -18, { wall: '#d9e0e4', roofCol: '#6b4f4f' });
S.truck(-21, -7.2, '#8aa6b8'); S.truck(24, -4.6, '#b06a4a', Math.PI); S.bench(-9, 1.3); S.mailbox(4.2, 1.5); S.tree(7.2, -12.8, 0.75);
// school (lawn, no road)
S.school(-90, -22); S.bleachers(-94.5, -11.5, 13); S.path([[-90, -2], [-90, -17.2]], 1.6);
S.tree(-77, -14, 1.1); S.tree(-104, -13, 1.0); S.tufts(-115, -65, -18, 8, 600, (x, z) => Math.abs(x + 90) < 1.2);
// the councilwoman's "perfect" house
S.road(42, 80, -6);
S.house(60, -19.5, { wall: '#f7f3ea', roofCol: '#4f6f9a', door: '#c2304a', w: 8 });
S.fenceRun(55, 65, -13.2); S.pot(57.2, -13.8); S.pot(62.8, -13.8); S.tree(53.5, -16, 0.9, '#7d9a4f'); S.tree(66.5, -15.5, 0.8); S.mailbox(65.8, -11.6);
S.tufts(42, 80, -30, -13.6, 260); S.tufts(42, 80, 2.4, 14, 260);
// hero's yard
S.buildSetting('yard', { x: 150, z: -4 }); S.crate(150.85, -4.35, 0.55, -0.2);
// edge of town: bench, cornfield, water tower
S.road(196, 262, -6); S.bench(226, 1.3); S.lampPost(222.6, 1.8); S.cornfield(196, 262, -46, -14.5); S.waterTower(242, -54);
S.tufts(196, 262, 2.6, 16, 300);
S.village(100, 140, -40);

// low framing clumps at the bottom corners of each beat's opening camera
{
  const D2R = Math.PI / 180, list = [];
  for (const [f, [tx, , tz, az, , dist]] of STORY.CAM) {
    if (!Object.values(STORY.B).some(([a]) => a === f)) continue;
    const a = az * D2R, cx = tx + Math.sin(a) * dist, cz = tz + Math.cos(a) * dist, fx = -Math.sin(a), fz = -Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a);
    for (const s of [-1, 1]) list.push([cx + fx * 3.0 + rx * s * 1.45, cz + fz * 3.0 + rz * s * 1.45, 0.6]);
  }
  S.foregroundClumps(list);
}
S.setCamera(STORY.CAM);

// ---------------- cast ----------------
const q = new URLSearchParams(location.search), cards = {};
for (const [role, file] of Object.entries(STORY.CAST)) cards[role] = S.makeCard(await (await fetch('../../' + (q.get(role) || file))).json());

// ---------------- 3D props ----------------
const P = {};
const mesh = (g, m, x = 0, y = 0, z = 0, par) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; (par || S.scene).add(o); return o; };
const grp = () => { const g = new THREE.Group(); g.visible = false; S.scene.add(g); return g; };
// cardboard box of classroom things
P.box = grp(); mesh(new THREE.BoxGeometry(0.56, 0.34, 0.36), toon('#c79a5e'), 0, 0, 0, P.box);
mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), toon('#3d7a3a'), -0.14, 0.3, 0, P.box); mesh(new THREE.IcosahedronGeometry(0.09, 0), toon('#4e9a48'), -0.14, 0.46, 0, P.box);
mesh(new THREE.BoxGeometry(0.04, 0.36, 0.015), toon('#e8c548'), 0.06, 0.3, 0.05, P.box); mesh(new THREE.SphereGeometry(0.06, 10, 8), toon('#d2402f'), 0.18, 0.2, 0.02, P.box);
// old flip phone with a glowing screen
P.phone = grp(); mesh(new THREE.BoxGeometry(0.08, 0.13, 0.025), toon('#55606a'), 0, -0.05, 0, P.phone); mesh(new THREE.BoxGeometry(0.08, 0.13, 0.02), toon('#55606a'), 0, 0.08, -0.015, P.phone);
mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6), toon('#2a2a2a'), 0.03, 0.17, -0.015, P.phone);
const scr = mesh(new THREE.PlaneGeometry(0.06, 0.08), new THREE.MeshBasicMaterial({ color: '#8fa6a8' }), 0, 0.08, -0.004, P.phone); scr.castShadow = false;
const glowTex = canvasTex(256, 256, (c) => { const r = c.createRadialGradient(128, 128, 4, 128, 128, 126); r.addColorStop(0, 'rgba(180,245,255,0.95)'); r.addColorStop(0.4, 'rgba(150,230,255,0.45)'); r.addColorStop(1, 'rgba(150,230,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 256, 256); });
const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.userData.noNormal = true; glow.visible = false; S.scene.add(glow);
const phoneLight = new THREE.PointLight(0x9fe8ff, 0, 4, 1.5); S.scene.add(phoneLight);
// "perfect family" picture frame
const famTex = canvasTex(256, 200, (c, w, h) => {
  c.fillStyle = '#fdf6e6'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round';
  [[70, 1.0], [130, 0.75], [190, 1.0]].forEach(([x, s]) => { const top = h - 160 * s; c.beginPath(); c.arc(x, top + 22 * s, 20 * s, 0, 7); c.stroke(); c.beginPath(); c.arc(x, top + 26 * s, 10 * s, 0.2, Math.PI - 0.2); c.stroke(); c.beginPath(); c.moveTo(x, top + 42 * s); c.lineTo(x, h - 50 * s); c.lineTo(x - 18 * s, h - 8); c.moveTo(x, h - 50 * s); c.lineTo(x + 18 * s, h - 8); c.moveTo(x - 30 * s, top + 70 * s); c.lineTo(x + 30 * s, top + 70 * s); c.stroke(); });
  c.fillStyle = '#e25a6a'; c.font = 'bold 40px DejaVu Sans'; c.fillText('♥', 118, 44);
});
P.frame = grp(); mesh(new THREE.BoxGeometry(0.5, 0.4, 0.04), toon('#a8743c'), 0, 0, 0, P.frame);
const pic = mesh(new THREE.PlaneGeometry(0.42, 0.32), new THREE.MeshBasicMaterial({ map: famTex }), 0, 0, 0.022, P.frame); pic.castShadow = false;
// rolled diploma
P.diploma = grp(); const roll = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), toon('#f5ecd6'), 0, 0, 0, P.diploma); roll.rotation.z = 1.2;
mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 10), toon('#b8312f'), 0, 0, 0, P.diploma).rotation.z = 1.2;
// graduation caps thrown by the crowd
const caps = []; for (let i = 0; i < 18; i++) { const g = grp(); mesh(new THREE.BoxGeometry(0.34, 0.03, 0.34), toon('#26222a'), 0, 0, 0, g); mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 10), toon('#26222a'), 0, -0.05, 0, g); caps.push(g); }
// crowd of 60 graduates on the bleachers: one flat ink sheet (set dressing, not an actor)
const crowdTex = canvasTex(2048, 512, () => {}), crowdCtx = crowdTex.image.getContext('2d');
const crowd = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 3.15), new THREE.MeshBasicMaterial({ map: crowdTex, transparent: true, alphaTest: 0.1 }));
crowd.position.set(-94.5, 2.07, -12.6); crowd.castShadow = true; crowd.userData.noNormal = true;
crowd.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: crowdTex, alphaTest: 0.5 }); S.scene.add(crowd);
function drawCrowd(f, capsOn) {
  const c = crowdCtx, w = 2048, h = 512; c.clearRect(0, 0, w, h); let k = 0;
  for (let row = 0; row < 4; row++) for (let i = 0; i < 15; i++, k++) {
    const x = (i + 0.5 + (row % 2) * 0.5) / 15.5 * w, y = h - 20 - row * 118, s = 0.9 + ((k * 37) % 10) / 50, bob = Math.sin(f * 0.25 + i + row) * 2, hr = 15 * s;
    c.fillStyle = ['#3b3446', '#2e3a52', '#4a3340'][k % 3]; c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - 18 * s, y); c.lineTo(x + 18 * s, y); c.lineTo(x + 11 * s, y - 50 * s); c.lineTo(x - 11 * s, y - 50 * s); c.fill(); c.stroke();
    c.fillStyle = '#fbf1e1'; c.beginPath(); c.arc(x, y - 50 * s - hr + bob, hr, 0, 7); c.fill(); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(x - 5 * s, y - 52 * s - hr + bob, 2.2, 0, 7); c.arc(x + 5 * s, y - 52 * s - hr + bob, 2.2, 0, 7); c.fill();
    c.beginPath(); c.arc(x, y - 48 * s - hr + bob, 5 * s, 0.2, Math.PI - 0.2); c.stroke();
    if (capsOn || k % 4) { c.fillStyle = '#26222a'; c.beginPath(); c.moveTo(x - 19 * s, y - 50 * s - hr * 1.8 + bob); c.lineTo(x, y - 50 * s - hr * 2.3 + bob); c.lineTo(x + 19 * s, y - 50 * s - hr * 1.8 + bob); c.lineTo(x, y - 50 * s - hr * 1.35 + bob); c.fill(); }
    if (!capsOn || k % 3 === 0) { c.beginPath(); c.moveTo(x + 12 * s, y - 42 * s); c.lineTo(x + 26 * s, y - 78 * s + bob); c.stroke(); }
  }
  crowdTex.needsUpdate = true;
}
// fire, smoke, tumbleweed sprites
const flames = [0, 1, 2, 3, 4].map(() => FX.sprite(S.scene, 4, 5, 256));
const smoke = FX.sprite(S.scene, 14, 10, 512);
const weed = FX.sprite(S.scene, 1.0, 1.0, 256);
const fireLight = new THREE.PointLight(0xff7a2a, 0, 30, 1.4); fireLight.position.set(60, 4, -14); S.scene.add(fireLight);
const flash = FX.sprite(S.scene, 4, 4, 32);

// ---------------- frame ----------------
let frameDrop = null;
export async function frame(f) {
  for (const c of Object.values(cards)) c.show(false);
  for (const g of [P.box, P.phone, P.frame, P.diploma, glow, ...caps]) g.visible = false;
  for (const s of [...flames, smoke, weed, flash]) s.m.visible = false;
  crowd.visible = false; fireLight.intensity = 0; phoneLight.intensity = 0; scr.material.color.set('#8fa6a8');
  const beat = STORY.beatAt(f);
  S.updateCamera(f, beat === 'fire' ? FX.shake(f, 403, 14, 0.08) : beat === 'hook' ? FX.shake(f, 4, 8, 0.03) : [0, 0, 0]);
  const yaw = S.cardYaw(), n = S.cardNormal();

  for (const a of STORY.actors(f, talkAt(f))) {
    const st = a.st, fx = a.fx || {};
    const sk = cards[a.role].draw(st, f, yaw, (ctx, sk) => {
      const mouth = [sk.head[0] + 0.1, sk.head[1] - 0.08];
      if (fx.burst != null) FX.burst(ctx, st.F, [sk.head[0], sk.head[1] - 0.15], fx.burst, f, a.role === 'hero' && beat === 'phone' ? '#2a6f8a' : INK);
      if (fx.gossip != null) FX.gossip(ctx, st.F, mouth, fx.gossip, f);
      if (fx.dust != null) FX.dust(ctx, st.F, [0.75, 0.35], fx.dust);
    });
    // ---- held props through the card transform, offset along the card normal
    const hold = a.hold;
    if (hold === 'box') { const m = [(sk.hN[0] + sk.hF[0]) / 2, (sk.hN[1] + sk.hF[1]) / 2 + 0.02]; P.box.position.copy(S.cardW(st, f, m, 0.22)); P.box.rotation.set(0, yaw, 0); P.box.visible = true; }
    if (hold === 'phone') {
      const g = seg(f, 256, 266); P.phone.position.copy(S.cardW(st, f, [sk.hN[0] + 0.01, sk.hN[1] + 0.07], 0.06)); P.phone.rotation.set(0, yaw, f < 256 ? -0.5 : 0.1); P.phone.visible = true;
      if (g > 0) { scr.material.color.set('#c8f6ff'); glow.position.copy(S.cardW(st, f, [sk.hN[0], sk.hN[1] + 0.08], 0.12)); glow.quaternion.copy(S.camera.quaternion); glow.scale.setScalar(0.6 + 0.5 * g + 0.05 * Math.sin(f * 0.5)); glow.visible = true; phoneLight.position.copy(glow.position); phoneLight.intensity = 3 * g; }
    }
    if (hold === 'frame') { const m = [(sk.hN[0] + sk.hF[0]) / 2 + 0.02, (sk.hN[1] + sk.hF[1]) / 2 + 0.1]; P.frame.position.copy(S.cardW(st, f, m, 0.1)); P.frame.rotation.set(0, yaw, 0); P.frame.visible = true; frameDrop = { p: P.frame.position.clone() }; }
    if (hold === 'frameFall') {
      if (!frameDrop) frameDrop = { p: S.cardW(st, f, [0.3, 1.05], 0.1) };
      const t = (f - 403) / 30, p = FX.ballistic([frameDrop.p.x, frameDrop.p.y, frameDrop.p.z], [0.5 * n.x + 0.4, 2.2, 0.5 * n.z + 0.5], t);
      const landed = p[1] <= 0.03; P.frame.position.set(p[0], Math.max(0.03, p[1]), p[2]); P.frame.rotation.set(landed ? -Math.PI / 2 : -t * 6, yaw, landed ? 0.3 : t * 3); P.frame.visible = true;
    }
    if (hold === 'diploma') { P.diploma.position.copy(S.cardW(st, f, [sk.hN[0], sk.hN[1] + 0.04], 0.07)); P.diploma.rotation.set(0, yaw, 0); P.diploma.visible = true; }
  }
  // ---- beat-specific world FX
  if (beat === 'fire') {
    if (f >= 356 && f < 368) { const k = 1 - seg(f, 356, 368); flash.ctx.clearRect(0, 0, 32, 32); flash.ctx.fillStyle = `rgba(255,252,240,${k})`; flash.ctx.fillRect(0, 0, 32, 32); flash.t.needsUpdate = true; const d = new THREE.Vector3(); S.camera.getWorldDirection(d); const p = S.camera.position.clone().addScaledVector(d, 0.4); flash.show(S.camera, p.x, p.y, p.z); }
    if (f >= 403) {
      const amt = seg(f, 403, 418), spots = [[57, 3.2, -16.2], [60, 5.6, -17.8], [63, 3.2, -16.2], [58.6, 6.3, -19.5], [61.6, 6.0, -21]];
      flames.forEach((s, i) => { FX.drawFlames(s, f, i * 1.7, amt); s.show(S.camera, spots[i][0], spots[i][1] + 2.4 * amt, spots[i][2]); s.m.scale.setScalar(0.6 + amt * 0.7); });
      FX.drawSmoke(smoke, f, amt); smoke.show(S.camera, 60.5, 11.5, -21.5);
      fireLight.intensity = (22 + 8 * Math.sin(f * 0.7)) * amt;
    }
  }
  if (beat === 'boring') { FX.drawTumbleweed(weed, f); weed.show(S.camera, 240 - (f - 447) * 0.11, 0.45 + Math.abs(Math.sin(f * 0.18)) * 0.35, -4.6); }
  if (beat === 'grad') {
    crowd.visible = true; const tossed = f >= 966; drawCrowd(f, !tossed);
    if (tossed) caps.forEach((g, i) => { const t = (f - 966) / 30, x0 = -100 + i * 0.66, p = FX.ballistic([x0, 2.8 + (i % 4) * 0.5, -12.4 + (i % 3) * 0.4], [Math.sin(i * 2.3) * 0.8, 6.5 + (i % 5) * 0.6, 0.6], t); g.position.set(...p); g.rotation.set(t * (3 + i % 4), t * 2, t * (2 + i % 3)); g.visible = p[1] > 0; });
  }
  S.render(f);
}
