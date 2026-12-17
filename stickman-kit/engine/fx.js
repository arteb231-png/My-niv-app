// FX. Card FX (burst, slam, stars, dust, crumbs, ghost, gossip) draw on a character card canvas
// in card pixels around a card-local point. World FX: makeLeaves, shake, ballistic, fire/smoke planes.
import { THREE } from './engine.js';
import { INK, toPx, rng } from '../rig/rig.js';

const line = (ctx, pts, w = 6, col = INK) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };

// impact rays around a card point; t: 0..1 life
export function burst(ctx, F, at, t, f, col = INK, R = 170) {
  const [cx, cy] = toPx(at, F), r = rng(Math.floor(f / 2) + 9);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + r() * 0.2, r0 = R * (0.7 + 0.5 * t), r1 = r0 + R * (0.35 + r() * 0.35) * (1 - t * 0.6); line(ctx, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], 10 * (1 - t) + 2, col); }
}
export function slam(ctx, F, at, t) { const [cx, cy] = toPx(at, F); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(ctx, [[cx + s * (30 + t * 60), cy - i * 18], [cx + s * (90 + t * 120), cy - 10 - i * 30]], 7 * (1 - t) + 2); }
export function stars(ctx, F, at, f) {
  const [cx, cy] = toPx(at, F);
  for (let i = 0; i < 4; i++) { const a = f * 0.2 + i * Math.PI / 2, x = cx + Math.cos(a) * 80, y = cy + Math.sin(a) * 26; ctx.fillStyle = '#f2c94c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); for (let k = 0; k < 10; k++) { const b = k / 10 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 7 : 17; ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
}
export function dust(ctx, F, at, t, col = '#cbb894') {
  const [cx, cy] = toPx(at, F), r = rng(4);
  for (let i = 0; i < 7; i++) { const a = Math.PI + r() * Math.PI, d = 40 + t * 140 * (0.5 + r()); ctx.globalAlpha = 1 - t; ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.5, 14 + t * 22, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
export function crumbs(ctx, F, at, t) { const [cx, cy] = toPx(at, F), r = rng(8); for (let i = 0; i < 10; i++) { ctx.fillStyle = '#c99a5a'; ctx.fillRect(cx + (r() - 0.5) * 120 * t * 2, cy + t * t * 300 * r(), 7, 7); } }
// fading after-image lines (speed / shiver)
export function ghost(ctx, F, at, t) { const [cx, cy] = toPx(at, F); for (let i = 0; i < 3; i++) line(ctx, [[cx - 80 - i * 14, cy - 60 + i * 50], [cx - 30 - i * 14, cy - 60 + i * 50]], 5, `rgba(28,21,16,${0.6 * (1 - t)})`); }
// whisper symbols streaming out of a mouth toward the facing direction
export function gossip(ctx, F, at, t, f) {
  const [cx, cy] = toPx(at, F), syms = ['?', '!', '#', '@', '*', '!?'], r = rng(Math.floor(f / 3) + 3);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 6; i++) {
    const p = (t * 1.6 + i / 6) % 1, x = cx + F * p * 330, y = cy - 20 - Math.sin(p * Math.PI) * 150 + (r() - 0.5) * 6;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    if (i % 2) { ctx.font = 'bold 64px DejaVu Sans'; ctx.lineWidth = 8; ctx.strokeStyle = '#fffaf0'; ctx.strokeText(syms[i], x, y); ctx.fillStyle = i % 4 === 1 ? '#c2304a' : INK; ctx.fillText(syms[i], x, y); }
    else { const pts = []; for (let k = 0; k < 18; k++) { const a = k * 0.9; pts.push([x - 26 + k * 3 + Math.cos(a) * 10, y + Math.sin(a) * 10]); } line(ctx, pts, 5); }
  }
  ctx.globalAlpha = 1;
}

// ---- world FX ----
export function shake(f, f0, dur = 10, amp = 0.06) { const d = f - f0; if (d < 0 || d >= dur) return [0, 0, 0]; const k = amp * (1 - d / dur); return [Math.sin(d * 2.7) * k, Math.cos(d * 3.3) * k, Math.sin(d * 1.9) * k * 0.5]; }
// position along a throw: p0, v (m/s), g; t seconds
export function ballistic(p0, v, t, g = 9.8) { return [p0[0] + v[0] * t, p0[1] + v[1] * t - 0.5 * g * t * t, p0[2] + v[2] * t]; }
// camera-facing ink sprite plane with its own canvas
export function sprite(scene, w, h, px = 512) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.userData.noNormal = true; m.renderOrder = 4; m.visible = false; scene.add(m);
  return { m, t, ctx: c.getContext('2d'), W: c.width, H: c.height, show(cam, x, y, z) { m.position.set(x, y, z); m.quaternion.copy(cam.quaternion); m.visible = true; } };
}
export function drawFlames(s, f, k, amt) {
  const { ctx, W, H } = s; ctx.clearRect(0, 0, W, H);
  for (let layer = 0; layer < 3; layer++) {
    const col = ['#e2552b', '#f29a2e', '#f8d35a'][layer], sc = [1, 0.72, 0.45][layer];
    for (let i = 0; i < 5; i++) {
      const bx = W * (0.15 + 0.7 * i / 4), hh = H * 0.85 * amt * sc * (0.65 + 0.35 * Math.sin(f * 0.45 + i * 2.1 + k)), sw = Math.sin(f * 0.3 + i + k) * 20 * sc, bw = W * 0.13 * sc + 10;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(bx - bw, H - 5); ctx.quadraticCurveTo(bx - bw * 0.9, H - hh * 0.55, bx + sw, H - hh); ctx.quadraticCurveTo(bx + bw * 0.9, H - hh * 0.5, bx + bw, H - 5); ctx.closePath(); ctx.fill();
      if (layer === 0) { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); }
    }
  }
  s.t.needsUpdate = true;
}
export function drawSmoke(s, f, amt) {
  const { ctx, W, H } = s; ctx.clearRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { const p = (f * 0.008 + i / 14) % 1, x = W * (0.3 + 0.4 * ((i * 37) % 10) / 10) + Math.sin(p * 6 + i) * 20 + p * 80, y = H * (0.95 - p * 0.9), r = (30 + p * 80) * amt; ctx.globalAlpha = 0.85 * (1 - p) * amt; ctx.fillStyle = '#5b524c'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.globalAlpha = 1; s.t.needsUpdate = true;
}
export function drawTumbleweed(s, f) {
  const { ctx, W, H } = s, r = rng(5); ctx.clearRect(0, 0, W, H); ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-f * 0.25);
  for (let i = 0; i < 26; i++) { const a0 = r() * 7, a1 = a0 + 1 + r() * 2.5, rr = W * (0.18 + r() * 0.2); ctx.strokeStyle = i % 3 ? '#8a6a3c' : INK; ctx.lineWidth = i % 3 ? 5 : 3; ctx.beginPath(); ctx.arc((r() - 0.5) * 20, (r() - 0.5) * 20, rr, a0, a1); ctx.stroke(); }
  ctx.restore(); s.t.needsUpdate = true;
}
// falling leaves around a point (world)
export function makeLeaves(scene, n = 12) {
  const ms = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.08), new THREE.MeshBasicMaterial({ color: '#8a9a3c', side: THREE.DoubleSide })); m.userData.noNormal = true; m.visible = false; scene.add(m); ms.push(m); }
  return (f, x, z, on) => ms.forEach((m, i) => { m.visible = on; const t = (f * 0.01 + i / n) % 1; m.position.set(x + Math.sin(i * 7 + t * 6) * 1.5, 4 - t * 4, z + Math.cos(i * 3) * 1.2); m.rotation.set(t * 9 + i, t * 5, 0); });
}
