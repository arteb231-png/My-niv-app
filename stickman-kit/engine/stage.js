// 3D world: renderer, sun/shadows, sky, fog, camera tracks, card billboarding + cardW,
// ground/paths/tufts, fences/rails/kerbs, trees, houses, buildings, props, haze backgrounds,
// contact shadows, ink post-pass, presets yard|street|room|rooftop.
import { THREE, toon, toonTex, canvasTex, grad, CharacterCard, InkPost } from './engine.js';
export { THREE, toon, canvasTex };
export let W = 1080, H = 1920, renderer, scene, camera, sun;
let post, camState = [0, 1, 0, 25, -5, 6, 42];
const D2R = Math.PI / 180;
let seed = 12345; export const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

export function init(w = 1080, h = 1920) {
  W = w; H = h;
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xf1dcc0, 28, 140);
  camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 600);
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x8c7a5e, 1.3));
  sun = new THREE.DirectionalLight(0xffd29a, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 110 });
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  // sky dome + paper clouds (no fog)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x98c0d6) }, mid: { value: new THREE.Color(0xf4dfc0) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,mid; varying vec3 vP; void main(){ gl_FragColor=vec4(mix(mid, top, smoothstep(0.03,0.5,vP.y)),1.); }',
  }));
  sky.userData.noNormal = true; scene.add(sky);
  for (let i = 0; i < 16; i++) {
    const t = canvasTex(256, 128, g => { g.fillStyle = '#fffaf0'; g.beginPath(); for (let k = 0; k < 5; k++) g.ellipse(50 + k * 38, 80 - Math.sin(k * 1.3 + i) * 18, 42, 30, 0, 0, 7); g.fill(); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false, opacity: 0.85 }));
    const a = i / 16 * Math.PI * 2; m.position.set(Math.sin(a) * 300, 70 + (i % 4) * 18, Math.cos(a) * 300); m.lookAt(0, 60, 0); m.userData.noNormal = true; scene.add(m);
  }
  const g = add(new THREE.PlaneGeometry(1200, 800), toon('#b5b46c'), 0, 0, 0, scene, false); g.rotation.x = -Math.PI / 2;
  post = new InkPost(renderer, W, H);
}

// ---------- generic mesh helper ----------
export function add(geo, mat, x = 0, y = 0, z = 0, parent = scene, cast = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
function group(x, z, rot = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); return g; }
function flat(w, d, col, x, y, z) { const m = add(new THREE.PlaneGeometry(w, d), toon(col), x, y, z, scene, false); m.rotation.x = -Math.PI / 2; return m; }

// ---------- camera ----------
// keys: [[frame,[tx,ty,tz, az°, el°, dist, fov]], ...]  (smoothstep between keys; a 1-frame gap = cut)
let CAM = [];
export function setCamera(keys) { CAM = keys; }
export function camAt(f) {
  if (f <= CAM[0][0]) return CAM[0][1];
  for (let i = 0; i < CAM.length - 1; i++) { const [f0, a] = CAM[i], [f1, b] = CAM[i + 1]; if (f <= f1) { let t = (f - f0) / (f1 - f0); t = t * t * (3 - 2 * t); return a.map((v, k) => v + (b[k] - v) * t); } }
  return CAM[CAM.length - 1][1];
}
export function updateCamera(f, shakeOff = [0, 0, 0]) {
  const [tx, ty, tz, az, el, dist, fov] = camState = camAt(f);
  const a = az * D2R, e = el * D2R;
  camera.position.set(tx + Math.sin(a) * Math.cos(e) * dist + shakeOff[0], Math.max(0.22, ty + Math.sin(e) * dist) + shakeOff[1], tz + Math.cos(a) * Math.cos(e) * dist + shakeOff[2]);
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(tx + shakeOff[0], ty + shakeOff[1], tz);
  sun.position.set(tx - 20, 22, tz + 13); sun.target.position.set(tx, 0, tz); sun.target.updateMatrixWorld();
}
// cards billboard 60% of the camera azimuth toward the camera
export const cardYaw = () => 0.6 * camState[3] * D2R;
export function cardNormal() { const y = cardYaw(); return new THREE.Vector3(Math.sin(y), 0, Math.cos(y)); }
// card-local point [lx (forward along facing), ly] in metres -> world, offset n along the card normal
export function cardW(st, f, [lx, ly], n = 0) {
  const y = cardYaw(), X = lx * (st.F || 1);
  return new THREE.Vector3(st.x + Math.cos(y) * X + Math.sin(y) * n, ly + (st.yw || 0), st.z - Math.sin(y) * X + Math.cos(y) * n);
}
export function makeCard(spec) { return new CharacterCard(scene, spec); }
export function render(f) { post.render(scene, camera, f); }

// ======================= SET PIECES =======================
export function tree(x, z, s = 1, col = '#6f8f45') {
  const g = group(x, z); g.scale.setScalar(s); const c = toon(col);
  add(new THREE.CylinderGeometry(0.18, 0.3, 3.2, 10), toon('#7a5a3c'), 0, 1.6, 0, g);
  for (const [r, a, b, cz] of [[1.6, 0, 3.9, 0], [1.2, 0.95, 3.3, 0.4], [1.15, -0.9, 3.5, -0.3], [1.0, 0.2, 4.9, 0.2]]) add(new THREE.IcosahedronGeometry(r, 1), c, a, b, cz, g);
  return g;
}
function gable(w, d, h, mat) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2);
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m;
}
function windows(g, w, z, rows, cols, y0, glass = '#4c5f6e', frame = '#f5ecdc') {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + (c + 0.5) * w / cols, y = y0 + r * 2.4;
    add(new THREE.BoxGeometry(1.0, 1.25, 0.08), toon(frame), x, y, z + 0.02, g, false); add(new THREE.BoxGeometry(0.8, 1.05, 0.1), toon(glass), x, y, z + 0.04, g, false);
  }
}
// house: two walls + gable roof volume + chimney + porch; front faces +z
export function house(x, z, o = {}) {
  const { w = 7, d = 6, h = 3.4, roof = 2.4, wall = '#efe6d2', roofCol = '#5f6f86', rot = 0, door = '#8a4b3a' } = o;
  const g = group(x, z, rot);
  add(new THREE.BoxGeometry(w, h, d), toon(wall), 0, h / 2, 0, g);
  const r = gable(d + 0.8, w + 0.6, roof, toon(roofCol)); r.rotation.y = Math.PI / 2; r.position.y = h; g.add(r);
  add(new THREE.BoxGeometry(0.7, 1.6, 0.5), toon('#9b6a52'), w * 0.25, h + roof * 0.7, -d * 0.1, g);
  windows(g, w, d / 2, 1, 3, 1.6);
  add(new THREE.BoxGeometry(1.1, 2.1, 0.12), toon(door), 0, 1.05, d / 2 + 0.03, g, false);
  add(new THREE.BoxGeometry(w * 0.6, 0.25, 1.4), toon('#cdbb9c'), 0, 0.12, d / 2 + 0.7, g);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.1, 1.1, 0.9), toon('#4c5f6e'), s * (w / 2 + 0.03), 1.7, 0, g, false);
  return g;
}
// flat-roof town building with sign band
export function building(x, z, o = {}) {
  const { w = 7, d = 6, h = 4, wall = '#d9c9a8', trim = '#8a5a44', rot = 0, glass = '#5d7584' } = o;
  const g = group(x, z, rot);
  add(new THREE.BoxGeometry(w, h, d), toon(wall), 0, h / 2, 0, g);
  add(new THREE.BoxGeometry(w + 0.4, 0.45, d + 0.4), toon(trim), 0, h + 0.2, 0, g);
  windows(g, w - 1, d / 2, Math.max(1, Math.floor(h / 2.6)), Math.max(2, Math.round(w / 2.4)), 1.5, glass);
  return g;
}
export function fenceRun(x0, x1, z, col = '#f7f2e6', h = 1.0) {
  const g = group(0, 0);
  for (let x = x0; x <= x1; x += 0.42) { add(new THREE.BoxGeometry(0.16, h, 0.06), toon(col), x, h / 2, z, g); const t = add(new THREE.ConeGeometry(0.115, 0.18, 4), toon(col), x, h + 0.09, z, g); t.rotation.y = Math.PI / 4; }
  for (const y of [0.75, 0.3]) add(new THREE.BoxGeometry(x1 - x0 + 0.3, 0.1, 0.05), toon(col), (x0 + x1) / 2, h * y, z - 0.06, g);
  return g;
}
export function railRun(x0, x1, z, col = '#6d6a64') { const g = group(0, 0); for (let x = x0; x <= x1; x += 2) add(new THREE.BoxGeometry(0.1, 1.0, 0.1), toon(col), x, 0.5, z, g); add(new THREE.BoxGeometry(x1 - x0, 0.08, 0.08), toon(col), (x0 + x1) / 2, 1.0, z, g); return g; }
export function kerb(x0, x1, z) { return add(new THREE.BoxGeometry(x1 - x0, 0.16, 0.25), toon('#c9bda5'), (x0 + x1) / 2, 0.08, z, scene, false); }
export function path(pts, w = 1.4, col = '#d9c7a2') { // stepping path of flat slabs along points
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = flat(w, len + 0.2, col, (a[0] + b[0]) / 2, 0.015, (a[1] + b[1]) / 2); m.rotation.z = -Math.atan2(b[0] - a[0], b[1] - a[1]); }
}
export function bench(x, z, rot = 0) {
  const g = group(x, z, rot);
  add(new THREE.BoxGeometry(2.0, 0.1, 0.5), toon('#9a6a44'), 0, 0.48, 0, g); add(new THREE.BoxGeometry(2.0, 0.45, 0.08), toon('#9a6a44'), 0, 0.85, -0.24, g);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.08, 0.48, 0.45), toon('#4a4038'), s * 0.85, 0.24, 0, g);
  return g;
}
export function crate(x, z, s = 0.7, rot = 0) { const g = group(x, z, rot); add(new THREE.BoxGeometry(s * 1.3, s, s), toon('#a8804e'), 0, s / 2, 0, g); add(new THREE.BoxGeometry(s * 1.32, 0.08, s * 1.02), toon('#8a6538'), 0, s * 0.75, 0, g); return g; }
export function pot(x, z, col = '#d98aa0') { add(new THREE.CylinderGeometry(0.25, 0.18, 0.4, 10), toon('#b5654a'), x, 0.2, z); add(new THREE.IcosahedronGeometry(0.32, 1), toon(col), x, 0.55, z); }
export function lampPost(x, z) { add(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8), toon('#3d3a36'), x, 2.1, z); add(new THREE.SphereGeometry(0.26, 12, 8), toon('#f5e6b8'), x, 4.3, z); }
export function mailbox(x, z) { add(new THREE.BoxGeometry(0.1, 1.0, 0.1), toon('#6b5040'), x, 0.5, z); add(new THREE.BoxGeometry(0.35, 0.3, 0.6), toon('#3d6b8a'), x, 1.1, z); }
// low framing bushes for the bottom edge / corners of a shot
export function foregroundClumps(list) { const c = toon('#7c8f46'); for (const [x, z, s = 1] of list) for (let i = 0; i < 4; i++) add(new THREE.IcosahedronGeometry(0.3 * s * (0.7 + rnd() * 0.5), 1), c, x + (rnd() - 0.5) * 0.8 * s, 0.14 * s, z + (rnd() - 0.5) * 0.45 * s); }
export function tufts(x0, x1, z0, z1, n, avoid = () => false) {
  const inst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.08, 0.28, 4), toon('#8d9a4e'), n), m = new THREE.Matrix4(); let k = 0, guard = 0;
  while (k < n && guard++ < n * 20) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (avoid(x, z)) continue; m.makeRotationY(rnd() * 3); m.setPosition(x, 0.13, z); inst.setMatrixAt(k++, m); }
  inst.count = k; inst.receiveShadow = true; scene.add(inst);
}
export function hills() { const c = ['#a9b07a', '#b8b783', '#9fa874']; for (let i = 0; i < 14; i++) { const m = add(new THREE.SphereGeometry(40 + rnd() * 30, 24, 12), toon(c[i % 3]), -260 + i * 42, -22, -160 - rnd() * 60, scene, false); m.scale.y = 0.45; } }
export function bgTrees(x0, x1, z0, z1, n) { for (let i = 0; i < n; i++) tree(x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), 0.8 + rnd() * 0.7, ['#6f8f45', '#7d9a4f', '#5f7f3e'][i % 3]); }
export function village(x0, x1, z) { for (let x = x0; x < x1; x += 11 + rnd() * 6) house(x, z - rnd() * 8, { wall: ['#efe6d2', '#e8d9b5', '#d9e0e4', '#f2d98a'][Math.floor(rnd() * 4)], roofCol: ['#7a5a48', '#5f6f86', '#8a5a3c'][Math.floor(rnd() * 3)], rot: (rnd() - 0.5) * 0.5 }); }
export function skyline(x0, x1, z) { for (let x = x0; x < x1; x += 6 + rnd() * 4) building(x, z, { w: 5 + rnd() * 3, h: 6 + rnd() * 14, d: 5, wall: ['#c9b69a', '#b8a58c', '#d4c4a8'][Math.floor(rnd() * 3)] }); }

// ---- small-town America pieces ----
export function road(x0, x1, z = -6, w = 7) {
  flat(x1 - x0, w, '#8f877c', (x0 + x1) / 2, 0.01, z);
  flat(x1 - x0, 3.4, '#d8ccb4', (x0 + x1) / 2, 0.02, z + w / 2 + 1.7);
  flat(x1 - x0, 2.6, '#d8ccb4', (x0 + x1) / 2, 0.02, z - w / 2 - 1.3);
  for (let x = x0 + 2; x < x1; x += 4) add(new THREE.BoxGeometry(2, 0.02, 0.18), toon('#efe2b4'), x, 0.02, z, scene, false);
  kerb(x0, x1, z + w / 2); kerb(x0, x1, z - w / 2);
}
export function church(x, z) {
  const g = group(x, z);
  add(new THREE.BoxGeometry(8, 5.5, 12), toon('#f3ede0'), 0, 2.75, -2, g);
  const r = gable(8.8, 12.6, 3.6, toon('#7e4b3f')); r.position.set(0, 5.5, -2); g.add(r);
  add(new THREE.BoxGeometry(3, 9.5, 3), toon('#f3ede0'), 0, 4.75, 4.2, g);
  add(new THREE.ConeGeometry(2.3, 6, 4), toon('#7e4b3f'), 0, 12.5, 4.2, g).rotation.y = Math.PI / 4;
  add(new THREE.BoxGeometry(0.22, 2.2, 0.22), toon('#c9a43c'), 0, 16.4, 4.2, g); add(new THREE.BoxGeometry(1.2, 0.22, 0.22), toon('#c9a43c'), 0, 16.8, 4.2, g);
  add(new THREE.BoxGeometry(1.6, 2.8, 0.15), toon('#6b3a2c'), 0, 1.4, 5.72, g);
  add(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 20), toon('#7fa9c4'), 0, 6.8, 5.72, g).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.1, 2.2, 0.9), toon('#7fa9c4'), s * 4.03, 2.8, 1.5 - i * 3.2, g, false);
  return g;
}
export function diner(x, z) {
  const g = group(x, z);
  add(new THREE.BoxGeometry(7, 3.6, 6), toon('#f2e3cc'), 0, 1.8, 0, g); add(new THREE.BoxGeometry(7.6, 0.7, 6.6), toon('#d4453a'), 0, 3.9, 0, g);
  for (let i = 0; i < 8; i++) add(new THREE.BoxGeometry(0.88, 0.5, 0.3), toon(i % 2 ? '#f5f0e4' : '#d4453a'), -3.1 + i * 0.88, 3.0, 3.2, g);
  windows(g, 6, 3, 1, 3, 1.4, '#6d8796');
  add(new THREE.CylinderGeometry(0.12, 0.12, 6.5, 8), toon('#5a5a5a'), 4.6, 3.25, 2.5, g);
  const t = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#f4c542'; c.fillRect(0, 0, w, h); c.fillStyle = '#c98a3a'; c.beginPath(); c.ellipse(w / 2, h * 0.38, 120, 55, 0, Math.PI, 0); c.fill(); c.fillStyle = '#5b9a3c'; c.fillRect(w / 2 - 125, h * 0.4, 250, 14); c.fillStyle = '#6b3a24'; c.fillRect(w / 2 - 118, h * 0.47, 236, 26); c.fillStyle = '#c98a3a'; c.fillRect(w / 2 - 118, h * 0.59, 236, 26); c.strokeStyle = '#1c1510'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); });
  const red = toon('#d4453a'); add(new THREE.BoxGeometry(3.2, 1.6, 0.25), [red, red, red, red, toonTex(t), red], 4.6, 6.6, 2.5, g);
  return g;
}
export function cinema(x, z) {
  const g = group(x, z);
  add(new THREE.BoxGeometry(8, 6.5, 7), toon('#b55a4a'), 0, 3.25, 0, g); add(new THREE.BoxGeometry(8.4, 0.5, 7.4), toon('#8a3f33'), 0, 6.6, 0, g);
  const t = canvasTex(512, 220, (c, w, h) => { c.fillStyle = '#f6ecd4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1510'; c.font = 'bold 150px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1  2  3', w / 2, h / 2 + 6); for (let i = 0; i < 16; i++) { c.fillStyle = '#f2b632'; c.beginPath(); c.arc(16 + i * 32, 14, 8, 0, 7); c.arc(16 + i * 32, h - 14, 8, 0, 7); c.fill(); } });
  const gold = toon('#d9a33a'); add(new THREE.BoxGeometry(7, 1.9, 1.6), [gold, gold, gold, gold, toonTex(t), gold], 0, 3.9, 4.2, g);
  const t2 = canvasTex(128, 512, (c, w, h) => { c.fillStyle = '#2f3b5c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2b632'; for (let i = 0; i < 4; i++) { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 22 : 50; c.lineTo(w / 2 + Math.cos(a) * r, 60 + i * 120 + Math.sin(a) * r); } c.fill(); } });
  const nav = toon('#2f3b5c'), st = toonTex(t2); add(new THREE.BoxGeometry(0.3, 4.2, 1.2), [st, st, nav, nav, nav, nav], 3.7, 6.8, 3.6, g);
  add(new THREE.BoxGeometry(3.2, 2.6, 0.15), toon('#3a2a24'), 0, 1.3, 3.52, g);
  return g;
}
export function school(x, z) {
  const g = group(x, z);
  add(new THREE.BoxGeometry(22, 6, 8), toon('#b8644c'), 0, 3, 0, g); add(new THREE.BoxGeometry(22.6, 0.6, 8.6), toon('#e9dfcc'), 0, 6.2, 0, g);
  windows(g, 20, 4, 2, 7, 1.9); add(new THREE.BoxGeometry(4.2, 7.6, 8.6), toon('#c7735a'), 0, 3.8, 0.4, g);
  add(new THREE.BoxGeometry(2.2, 2.6, 0.2), toon('#3f5a4a'), 0, 1.3, 4.75, g);
  add(new THREE.CylinderGeometry(0.08, 0.08, 10, 8), toon('#d6d6d6'), 7.5, 5, 6, g);
  const t = canvasTex(256, 160, (c, w, h) => { for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#f5efe2' : '#b8312f'; c.fillRect(0, i * h / 7, w, h / 7); } c.fillStyle = '#2f3b5c'; c.fillRect(0, 0, w * 0.42, h * 0.57); });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5, 8, 1), new THREE.MeshToonMaterial({ map: t, gradientMap: grad(), side: THREE.DoubleSide }));
  const pos = fl.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 2) * 0.15);
  fl.position.set(8.7, 9.1, 6); fl.castShadow = true; g.add(fl);
  return g;
}
export function bleachers(x, z, w = 13) { const g = group(x, z); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(w, 0.25, 0.9), toon('#9aa3a8'), 0, 0.4 + i * 0.62, -i * 0.9, g); for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.2, 2.8, 4), toon('#7c868c'), s * w / 2, 1.2, -1.4, g); return g; }
export function waterTower(x, z) { const g = group(x, z); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(new THREE.CylinderGeometry(0.18, 0.22, 14, 6), toon('#a8aaa2'), a * 2.2, 7, b * 2.2, g); add(new THREE.CylinderGeometry(4, 4, 4.5, 24), toon('#dfe3dc'), 0, 16, 0, g); add(new THREE.ConeGeometry(4.3, 2.2, 24), toon('#bfc4bc'), 0, 19.3, 0, g); return g; }
export function cornfield(x0, x1, z0, z1) {
  const n = Math.ceil((x1 - x0) / 0.9) * Math.ceil((z1 - z0) / 1.1), inst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 2.1, 5), toon('#c9b356'), n), m = new THREE.Matrix4(); let k = 0;
  for (let x = x0; x < x1; x += 0.9) for (let z = z0; z < z1 && k < n; z += 1.1) { m.makeRotationY(rnd() * 3); m.setPosition(x + rnd() * 0.3, 1.0 + rnd() * 0.2, z); inst.setMatrixAt(k++, m); }
  inst.count = k; inst.castShadow = inst.receiveShadow = true; scene.add(inst);
}
export function truck(x, z, col = '#7a9bb0', rot = 0) {
  const g = group(x, z, rot);
  add(new THREE.BoxGeometry(4.6, 0.8, 1.9), toon(col), 0, 0.9, 0, g); add(new THREE.BoxGeometry(1.8, 0.9, 1.8), toon(col), 0.7, 1.75, 0, g); add(new THREE.BoxGeometry(1.4, 0.6, 1.82), toon('#5d7180'), 0.75, 1.8, 0, g);
  for (const [a, b] of [[-1.5, 1], [1.5, 1], [-1.5, -1], [1.5, -1]]) add(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), toon('#2c2826'), a, 0.4, b * 0.95, g).rotation.x = Math.PI / 2;
  return g;
}

// ---------- presets ----------
// buildSetting(name, {x, z}) builds a self-contained location around (x, z); actors stand near z.
export function buildSetting(name, at = { x: 0, z: 0 }) {
  const { x, z } = at;
  if (name === 'street') {
    road(x - 40, x + 40, z - 6);
    lampPost(x - 12, z - 10.4); lampPost(x + 6, z - 10.4); lampPost(x + 14, z + 1.6);
    tree(x - 16, z - 13, 0.9); tree(x + 22, z - 13, 1.0);
    tufts(x - 40, x + 40, z + 2.3, z + 20, 500); tufts(x - 40, x + 40, z - 30, z - 12.2, 400);
  } else if (name === 'yard') {
    house(x, z - 8.5, { wall: '#c9d8b8', roofCol: '#6b5a4a' });
    fenceRun(x - 8, x + 8, z - 3.6); path([[x, z + 4], [x, z - 5.2]]);
    tree(x - 6, z - 6, 1.0); tree(x + 7, z - 7, 0.85); pot(x - 1.6, z - 4.5); pot(x + 1.6, z - 4.5, '#e8c548');
    tufts(x - 20, x + 20, z - 3, z + 14, 350, (a, b) => Math.abs(a - x) < 1 && b < z + 4);
  } else if (name === 'room') { // closed interior: floor, three walls and a ceiling (no black gaps)
    flat(14, 10, '#b88a5e', x, 0.01, z - 2);
    add(new THREE.BoxGeometry(14, 4, 0.2), toon('#e8d8bc'), x, 2, z - 7, scene, false);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.2, 4, 10), toon('#dfcdb0'), x + s * 7, 2, z - 2, scene, false);
    const c = add(new THREE.PlaneGeometry(14, 10), toon('#f2e8d6', { side: THREE.DoubleSide }), x, 4, z - 2, scene, false); c.rotation.x = Math.PI / 2;
    windows(group(x, z - 6.9), 8, 0, 1, 2, 2);
  } else if (name === 'rooftop') {
    add(new THREE.BoxGeometry(24, 0.4, 14), toon('#9b938a'), x, -0.2, z - 3, scene, false);
    railRun(x - 12, x + 12, z - 9.6); crate(x - 6, z - 6); crate(x + 5, z - 7, 0.9);
    skyline(x - 80, x + 80, z - 45);
  }
}
