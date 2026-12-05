// ================= Ліна: вітальня-кухня, кубики, мольберт, домашня сцена =================
const SINK = V(2.0, 0, -1.55), TOP = 0.775, TBL = V(2.0, 0, -0.15), DOORH = V(-2.05, 0, -1.9);
const SITH = SOFA.seat / HM, MOMS = V(-0.75, 0, SOFA.front - 0.16), DADS = V(0.45, 0, SOFA.front - 0.16);
const mr = rng(81);
const G = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; return g; };
let slippers = [];
{
  const R = 2.9;
  D.wall(living, { x: 0.1, z: 3.7, ry: PI, w: 7.6, h: R, base: '#e8dcc4', trim: '#6a4a32', panel: '#7a6a9a' });
  patternPlane(living, 0.1, 0.98, R - 0.07, 3.697, 7.6, PI, wallpaperTex, 0.42);
  D.shelf(living, { x: 2.3, z: 3.45, w: 1.0, h: 2.0, kind: 'home' }).rotation.y = PI;
  D.plant(living, { x: -1.6, z: 3.35, size: 1.4, kind: 'leafy' });
  D.lampShade(living, { x: 0.6, y: 2.5, z: -0.35, color: 0xe8d8b8, light: false });
  [[-1.7, 2.25, 'frame'], [-0.2, 2.35, 'frame'], [-1.35, 1.65, 'calendar'], [-0.35, 1.75, 'note']].forEach(([x, y, kind]) => D.poster(living, { x, y, z: -2.385, w: kind === 'note' ? 0.22 : 0.36, h: kind === 'note' ? 0.22 : 0.44, kind }));
  // стіл, стільці, ноутбук
  const tb = G(TBL.x, 0, TBL.z); living.add(tb);
  mesh(RB(1.15, 0.05, 0.72, 0.02), std(0x8a5a32, { map: D.worn('#8a5a32', { w: 256, h: 160, stains: 10, scratches: 50, edge: 0 }) }), 0, TOP - 0.025, 0, tb);
  [[-0.5, -0.29], [0.5, -0.29], [-0.5, 0.29], [0.5, 0.29]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.06, TOP - 0.05, 0.06), std(0x5a3a22), x, (TOP - 0.05) / 2, z, tb));
  shadowAll(tb);
  const chair = (x, z, ry) => { const ch = G(x, 0, z, ry); living.add(ch); mesh(RB(0.42, 0.04, 0.42, 0.02), std(0x7a4a2a), 0, 0.44, 0, ch); mesh(RB(0.42, 0.5, 0.04, 0.02), std(0x7a4a2a), 0, 0.72, -0.2, ch); [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([x2, z2]) => mesh(new THREE.BoxGeometry(0.035, 0.42, 0.035), std(0x5a3a22), x2, 0.21, z2, ch)); shadowAll(ch); };
  chair(TBL.x, TBL.z - 0.62, 0); chair(TBL.x + 0.1, TBL.z + 0.62, PI);
  D.scatter(tb, { x: -0.3, y: TOP, z: 0.15, w: 0.4, d: 0.3, n: 3, kinds: ['mug', 'papers', 'pen'] });
  // холодильник
  const fr = G(3.3, 0, -1.2, -PI / 2); living.add(fr);
  mesh(RB(0.62, 1.75, 0.6, 0.06), std(0xf4f2ec, { roughness: 0.35 }), 0, 0.875, 0, fr);
  mesh(new THREE.BoxGeometry(0.6, 0.012, 0.01), std(0xc8ccd4), 0, 1.2, 0.305, fr);
  mesh(new THREE.BoxGeometry(0.03, 0.35, 0.03), std(0xc8ccd4, { metalness: 0.7 }), -0.24, 1.42, 0.32, fr);
  for (let k = 0; k < 9; k++) { const m = mesh(new THREE.BoxGeometry(0.05 + (k % 3) * 0.02, 0.05 + (k % 2) * 0.02, 0.012), std(['#c8302a', '#f2c52a', '#2f6ab8', '#3a8a4a', '#e87a9a'][k % 5]), -0.15 + (k % 3) * 0.13, 1.35 + Math.floor(k / 3) * 0.1, 0.31, fr); m.rotation.z = (k - 4) * 0.1; }
  shadowAll(fr);
  [[0.95, -1.05], [1.15, -0.95]].forEach(([x, z], k) => { const s = mesh(RB(0.12, 0.06, 0.27, 0.02), std(0x8a5ab8, { roughness: 0.95 }), x, 0.03, z, scene); s.rotation.y = 0.3 + k * 0.5; s.castShadow = true; slippers.push(s); });
  // вішалка біля дверей
  { const h = G(-1.55, 0, -2.3); living.add(h); mesh(new THREE.BoxGeometry(0.6, 0.06, 0.04), std(0x6a4226), 0, 1.75, 0, h); mesh(RB(0.36, 0.85, 0.12, 0.05), std(0x3f7a5a, { roughness: 0.95 }), -0.12, 1.3, 0.05, h); mesh(RB(0.24, 0.16, 0.24, 0.08), std(0xe0a030, { roughness: 0.95 }), 0.17, 1.82, 0.05, h); shadowAll(h); }
  // ---- кухонний куток під вікном: шафки, мийка, кран, сушарка, полиця з банками
  const kc = G(2.525, 0, -2.1); living.add(kc);
  mesh(RB(2.05, 0.86, 0.6, 0.02), std(0xe8e0d0, { map: D.worn('#e8e0d0', { w: 256, h: 128, stains: 5, scratches: 10, edge: 0.3 }) }), 0, 0.43, 0, kc);
  for (let k = 0; k < 4; k++) { mesh(new THREE.PlaneGeometry(0.46, 0.7), std(0x6a9aa8, { roughness: 0.5 }), -0.765 + k * 0.51, 0.42, 0.301, kc); mesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), std(0xc8ccd4, { metalness: 0.8 }), -0.765 + k * 0.51, 0.72, 0.32, kc); }
  mesh(RB(2.1, 0.04, 0.64, 0.01), std(0x9a9a92, { roughness: 0.35 }), 0, 0.88, 0.0, kc);
  mesh(new THREE.BoxGeometry(0.52, 0.015, 0.38), std(0x5a5e66, { metalness: 0.6, roughness: 0.3 }), -0.525, 0.902, 0.02, kc);
  const tap = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 8), std(0xc8ccd4, { metalness: 0.9, roughness: 0.2 }), -0.525, 1.05, -0.24, kc);
  const sp = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), std(0xc8ccd4, { metalness: 0.9, roughness: 0.2 }), -0.525, 1.19, -0.16, kc); sp.rotation.x = PI / 2;
  const rack = G(0.45, 0.9, -0.05); kc.add(rack); mesh(new THREE.BoxGeometry(0.42, 0.03, 0.3), std(0xc8ccd4, { metalness: 0.7 }), 0, 0.015, 0, rack);
  for (let k = 0; k < 5; k++) { const p = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.014, 18), std(k % 2 ? 0xf4f2ec : 0x8ac0d8, { roughness: 0.3 }), -0.16 + k * 0.08, 0.12, 0, rack); p.rotation.z = PI / 2 - 0.15; }
  const ket = G(0.85, 0.9, -0.1); kc.add(ket); mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.2, 18), std(0xc8302a, { roughness: 0.3 }), 0, 0.1, 0, ket); mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14, PI), std(0x2a2a2e), 0, 0.22, 0, ket);
  D.scatter(kc, { x: 0.2, y: 0.9, z: 0.05, w: 0.3, d: 0.3, n: 2, kinds: ['jar', 'bottle'] });
  shadowAll(kc);
  patternPlane(living, 2.525, 0.9, 1.08, -2.397, 2.05, 0, tileTex, 0.18);
  patternPlane(living, 3.12, 1.08, 1.75, -2.397, 0.86, 0, tileTex, 0.18);
  const ush = G(3.12, 1.9, -2.28); living.add(ush); mesh(new THREE.BoxGeometry(0.8, 0.03, 0.22), std(0x8a5a32), 0, 0, 0, ush); D.scatter(ush, { x: 0, y: 0.015, z: 0, w: 0.7, d: 0.1, n: 4, kinds: ['jar', 'mug'] });
  const towel = mesh(new THREE.PlaneGeometry(0.22, 0.34), std(0xd8402a, { side: THREE.DoubleSide, roughness: 0.95, map: canvasTex(32, 64, (c) => { c.fillStyle = '#d8402a'; c.fillRect(0, 0, 32, 64); c.fillStyle = '#f4f0e8'; for (let k = 0; k < 64; k += 12) c.fillRect(0, k, 32, 4); }) }), 2.85, 0.62, -1.79, living); towel.castShadow = true;
}
const dustHome = D.dust(scene, { center: V(0.0, 1.3, -0.8), size: V(4.0, 1.6, 2.5), n: 70 });
sofaEyes.forEach((s) => { s.white.visible = false; s.pup.visible = false; s.lidM.visible = false; });
const spriteOf = (tex, ord = 5) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false })); s.renderOrder = ord; s.visible = false; scene.add(s); return s; };
const glyphTex = (ch, col, px = 52) => canvasTex(64, 64, (g) => { g.font = `900 ${px}px Montserrat, Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#2a1d17'; g.strokeText(ch, 32, 34); g.fillStyle = col; g.fillText(ch, 32, 34); });
// ---- кубики брата на килимку
const BLK = V(0.15, 0, -0.62);
const rug = mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.012, 40), std(0x8ac0b0, { roughness: 0.95, map: canvasTex(128, 128, (c) => { c.fillStyle = '#8ac0b0'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#f4efe0'; c.lineWidth = 6; for (let r = 14; r < 64; r += 14) { c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } }) }), -0.1, 0.006, -0.62, living); rug.receiveShadow = true;
const blockTex = (ch, col) => canvasTex(64, 64, (c) => { c.fillStyle = col; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(5, 5, 54, 54); c.font = '900 40px Montserrat, Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(ch, 32, 35); });
const blocks = [['А', '#e8357a'], ['Б', '#2f8ab8']].map(([ch, col]) => { const m = mesh(RB(0.13, 0.13, 0.13, 0.015), new THREE.MeshStandardMaterial({ map: blockTex(ch, col), roughness: 0.6 }), 0, 0, 0, scene); m.castShadow = true; return m; });
// ---- мольберт біля вікна
const easel = G(1.05, 0, -1.95, -0.35); living.add(easel);
[[-0.22, 0.12], [0.22, 0.12]].forEach(([x, r]) => { const l = mesh(new THREE.BoxGeometry(0.035, 1.45, 0.035), std(0xc8964a), x, 0.7, 0.05, easel); l.rotation.z = x > 0 ? -r : r; });
{ const l = mesh(new THREE.BoxGeometry(0.035, 1.3, 0.035), std(0xc8964a), 0, 0.62, -0.25, easel); l.rotation.x = -0.2; }
mesh(new THREE.BoxGeometry(0.55, 0.03, 0.06), std(0xc8964a), 0, 0.72, 0.08, easel);
const canvasArt = mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(200, 250, (c) => { c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, 200, 250); c.fillStyle = '#2a2f6a'; c.fillRect(0, 0, 200, 150); c.fillStyle = '#f2c52a'; c.beginPath(); c.arc(140, 50, 22, 0, 7); c.fill(); c.fillStyle = '#2a2f6a'; c.beginPath(); c.arc(150, 44, 20, 0, 7); c.fill(); for (let k = 0; k < 14; k++) { c.fillStyle = '#fff'; c.fillRect((k * 53) % 200, (k * 37) % 140, 3, 3); } c.fillStyle = '#8a5ad0'; c.fillRect(0, 150, 200, 100); c.fillStyle = '#e8357a'; c.beginPath(); c.moveTo(100, 230); c.lineTo(80, 170); c.lineTo(120, 170); c.closePath(); c.fill(); c.beginPath(); c.arc(100, 160, 18, 0, 7); c.fillStyle = '#f4c8a0'; c.fill(); c.strokeStyle = '#2a1d17'; c.lineWidth = 4; c.strokeRect(2, 2, 196, 246); }) }), 0, 1.06, 0.075, easel);
shadowAll(easel);
// ---- домашня сцена (з суботи): простирадло-завіса, гірлянда, афіша
const stage = new THREE.Group(); living.add(stage);
const sheet = mesh(new THREE.PlaneGeometry(2.5, 1.95, 30, 1), std(0xf4eee2, { side: THREE.DoubleSide, roughness: 0.95, map: canvasTex(256, 64, (c) => { const gr = c.createLinearGradient(0, 0, 256, 0); for (let k = 0; k <= 12; k++) gr.addColorStop(k / 12, k % 2 ? '#f6f0e4' : '#ddd4c2'); c.fillStyle = gr; c.fillRect(0, 0, 256, 64); }) }), -0.2, 1.1, -1.25, stage);
{ const p = sheet.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.035); p.needsUpdate = true; sheet.geometry.computeVertexNormals(); }
mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.7, 8), std(0x8a8e98, { metalness: 0.6 }), -0.2, 2.08, -1.25, stage).rotation.z = PI / 2;
const stageBulbs = []; for (let k = 0; k < 24; k++) { const u = k / 23, x = -1.45 + u * 2.5, y = 2.02 - Math.sin(u * PI * 3) ** 2 * 0.14; const b = mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshStandardMaterial({ color: ['#ffd85a', '#ff7aa8', '#7ad8ff', '#a8ff8a'][k % 4], emissive: ['#ffd85a', '#ff7aa8', '#7ad8ff', '#a8ff8a'][k % 4], emissiveIntensity: 1.5 }), x, y, -1.19, stage); stageBulbs.push(b); }
const posterTex = canvasTex(256, 360, (c) => { c.fillStyle = '#fff6e0'; c.fillRect(0, 0, 256, 360); c.fillStyle = '#8a5ad0'; c.fillRect(0, 0, 256, 90); c.font = '900 44px Montserrat, Inter, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('КОНЦЕРТ', 128, 62); c.fillStyle = '#e8357a'; c.font = '900 30px Montserrat, Inter, sans-serif'; c.fillText('ЛІНИ', 128, 130); c.fillStyle = '#2a1d17'; c.font = '800 24px Montserrat, Inter, sans-serif'; c.fillText('СПІВ · МАЛЮНКИ', 128, 180); c.fillText('ТАНЕЦЬ', 128, 210); c.fillStyle = '#3a8a4a'; c.font = '900 28px Montserrat, Inter, sans-serif'; c.fillText('ВХІД ВІЛЬНИЙ', 128, 270); for (let k = 0; k < 8; k++) { c.fillStyle = ['#f2c52a', '#e8357a', '#5ab8f0'][k % 3]; c.beginPath(); c.arc(20 + k * 31, 330, 9, 0, 7); c.fill(); } c.strokeStyle = '#2a1d17'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 352); });
const poster = mesh(new THREE.PlaneGeometry(0.42, 0.59), new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.8 }), -1.1, 1.35, -1.2, stage); poster.rotation.z = 0.04;
const spot = new THREE.SpotLight(0xfff0d0, 0, 7, 0.38, 0.5, 1.2); spot.position.set(-0.2, 2.6, 0.9); scene.add(spot); scene.add(spot.target);
// ---- глядацька зала (стільці) і столик для телефонів
const AUDM = V(-0.75, 0, 0.75), AUDD = V(0.35, 0, 0.75), AUDB = V(-0.2, 0, 0.55), PTBL = V(-0.2, 0, 1.25);
const audChair = (x, z) => { const ch = G(x, 0, z, PI); scene.add(ch); mesh(RB(0.42, 0.04, 0.42, 0.02), std(0x7a4a2a), 0, 0.44, 0, ch); mesh(RB(0.42, 0.5, 0.04, 0.02), std(0x7a4a2a), 0, 0.72, -0.2, ch); [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([a, b]) => mesh(new THREE.BoxGeometry(0.035, 0.42, 0.035), std(0x5a3a22), a, 0.21, b, ch)); shadowAll(ch); return ch; };
const audChairs = [audChair(AUDM.x, AUDM.z + 0.12), audChair(AUDD.x, AUDD.z + 0.12)];
const ptbl = G(PTBL.x, 0, PTBL.z); scene.add(ptbl); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 28), std(0xc8964a), 0, 0.5, 0, ptbl); mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 10), std(0x5a3a22), 0, 0.25, 0, ptbl); shadowAll(ptbl);
const phones = [0, 1].map(() => { const g = new THREE.Group(); mesh(RB(0.08, 0.15, 0.012, 0.006), std(0x1a1a1e, { roughness: 0.2 }), 0, 0, 0, g); mesh(new THREE.PlaneGeometry(0.066, 0.13), new THREE.MeshBasicMaterial({ color: 0x9ad0ff }), 0, 0, 0.007, g); shadowAll(g); scene.add(g); return g; });
// ---- спрайти: ноти, конфеті, іскри
const notes = Array.from({ length: 10 }, (_, k) => { const s = spriteOf(glyphTex(k % 2 ? '♪' : '♫', ['#f2c52a', '#e8357a', '#5ab8f0', '#8a5ad0'][k % 4])); s.userData = { ph: k / 10, x: (k % 5 - 2) * 0.12 }; return s; });
const confTex = canvasTex(16, 16, (c) => { c.fillStyle = '#fff'; c.fillRect(2, 4, 12, 8); });
const confetti = Array.from({ length: 50 }, (_, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: confTex, color: ['#f2c52a', '#e8357a', '#5ab8f0', '#3ac0a0', '#8a5ad0'][k % 5], transparent: true, depthWrite: false })); s.visible = false; scene.add(s); s.userData = { a: (k * 2.4) % (2 * PI), v: 0.6 + (k % 7) * 0.12, h: 0.8 + (k % 5) * 0.25, ph: (k * 0.37) % 1 }; return s; });
function confBurst(c, t, t0, dur = 2.2, list = confetti) { list.forEach((s) => { const d = s.userData, u = (t - t0) / dur; s.visible = u >= 0 && u < 1; if (!s.visible) return; const r = d.v * u * 0.9; s.position.set(c.x + Math.cos(d.a) * r, c.y + d.h * u * 1.4 - 2.4 * u * u + 0.4, c.z + Math.sin(d.a) * r * 0.5); s.scale.setScalar(0.04); s.material.rotation = t * 6 + d.ph * 9; s.material.opacity = 1 - u * u; }); }
const sparkTex = canvasTex(64, 64, (g) => { g.fillStyle = '#fff6c0'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4, r = k % 2 ? 10 : 30; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); });
const sparks = Array.from({ length: 24 }, (_, k) => { const s = spriteOf(sparkTex, 6); s.userData = { a: k * 2.39, r: 0.3 + (k % 5) * 0.12, ph: (k * 0.41) % 1 }; return s; });
function twinkleAround(c, on, t, rad = 1, size = 0.06) { sparks.forEach((s) => { const d = s.userData; s.visible = on; if (!on) return; const u = (t * 0.5 + d.ph) % 1; s.position.set(c.x + Math.cos(d.a + t * 0.3) * d.r * rad, c.y + Math.sin(d.a * 1.7) * d.r * rad * 0.8, c.z + 0.1); s.scale.setScalar(size * Math.sin(u * PI)); }); }
