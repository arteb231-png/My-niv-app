// ================= «Капусточка»: хатинка Валєрчіка на болоті — кухня, каструля, мороз =================
const SINK = V(2.0, 0, -1.55), TOP = 0.775, TBL = V(2.0, 0, -0.15), DOORH = V(-2.05, 0, -1.9);
const MOMS = V(-0.75, 0, SOFA.front - 0.16), DADS = V(0.45, 0, SOFA.front - 0.16);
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
const sparkTex = canvasTex(64, 64, (g) => { g.fillStyle = '#fff6c0'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4, r = k % 2 ? 10 : 30; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); });
const sparks = Array.from({ length: 24 }, (_, k) => { const s = spriteOf(sparkTex, 6); s.userData = { a: k * 2.39, r: 0.3 + (k % 5) * 0.12, ph: (k * 0.41) % 1 }; return s; });
function twinkleAround(c, on, t, rad = 1, size = 0.06) { sparks.forEach((s) => { const d = s.userData; s.visible = on; if (!on) return; const u = (t * 0.5 + d.ph) % 1; s.position.set(c.x + Math.cos(d.a + t * 0.3) * d.r * rad, c.y + Math.sin(d.a * 1.7) * d.r * rad * 0.8, c.z + 0.1); s.scale.setScalar(size * Math.sin(u * PI)); }); }

// болотні дрібниці: очерет у вазі, латаття-килимок, зелені банки
{ const v = G(-1.25, 0, -1.9); living.add(v); mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.4, 14), std(0x5a7a4a, { roughness: 0.5 }), 0, 0.2, 0, v);
  for (let k = 0; k < 6; k++) { const a = (k - 2.5) * 0.12; const st = mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.0, 5), std(0x6a8a3a), Math.sin(a) * 0.35, 0.85, 0, v); st.rotation.z = -a; const cat = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), std(0x6a4222), Math.sin(a) * 0.62, 1.28, 0, v); cat.rotation.z = -a; }
  shadowAll(v); }
[[0.2, -0.3, 0.55], [-0.6, 0.4, 0.4], [0.9, 0.6, 0.35]].forEach(([x, z, r]) => { const p = mesh(new THREE.CircleGeometry(r, 24, 0.3, 2 * PI - 0.6), std(0x4a8a4a, { roughness: 0.9 }), x, 0.006, z, scene); p.rotation.x = -PI / 2; p.receiveShadow = true; });
// каструля на столі
const POT = V(TBL.x + 0.05, TOP, TBL.z + 0.05);
const pot = G(POT.x, POT.y, POT.z); scene.add(pot);
const potMat = std(0xb8482a, { roughness: 0.35, metalness: 0.3 });
mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.26, 28, 1, true), potMat, 0, 0.13, 0, pot).material.side = THREE.DoubleSide;
mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.01, 28), potMat, 0, 0.005, 0, pot);
mesh(new THREE.TorusGeometry(0.22, 0.012, 8, 32), std(0x8a3a22, { metalness: 0.4 }), 0, 0.26, 0, pot).rotation.x = PI / 2;
[-1, 1].forEach((s) => { const h = mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12, PI), std(0x2a2a2e), s * 0.235, 0.2, 0, pot); h.rotation.z = s * PI / 2; h.rotation.y = PI / 2; });
const cabTex = canvasTex(128, 128, (g) => { g.fillStyle = '#9ac85a'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 60; k++) { g.strokeStyle = ['#c8e88a', '#7aa84a', '#e8f4b8'][k % 3]; g.lineWidth = 3; g.beginPath(); const x = (k * 37) % 128, y = (k * 53) % 128; g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 8, x + 22, y + 2); g.stroke(); } for (let k = 0; k < 8; k++) { g.fillStyle = '#e87a3a'; g.fillRect((k * 41) % 120, (k * 29) % 120, 8, 5); } });
const iceTex = canvasTex(128, 128, (g) => { g.fillStyle = '#e4f4e0'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 40; k++) { g.fillStyle = ['#b8e09a', '#ffffff', '#d0ecc0'][k % 3]; g.beginPath(); g.arc((k * 37) % 128, (k * 53) % 128, 6 + (k % 4) * 3, 0, 7); g.fill(); } });
const soupMat = std(0x9ac85a, { map: cabTex, roughness: 0.5 });
const soup = mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.01, 28), soupMat, 0, 0.22, 0, pot);
// лід на каструлі
const iceMat = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.1, depthWrite: false });
const iceShell = mesh(new THREE.CylinderGeometry(0.245, 0.225, 0.3, 28, 1, true), iceMat, 0, 0.14, 0, pot); iceShell.visible = false;
const icicles = Array.from({ length: 14 }, (_, k) => { const a = k / 14 * 2 * PI; const c = mesh(new THREE.ConeGeometry(0.018, 0.09 + (k % 3) * 0.04, 6), iceMat, Math.cos(a) * 0.235, 0.22, Math.sin(a) * 0.235, pot); c.rotation.x = PI; c.visible = false; return c; });
const scoopG = new THREE.Group(); pot.add(scoopG); scoopG.visible = false;
[[0, 0.3, 0, 0.11], [-0.08, 0.27, 0.06, 0.08], [0.09, 0.27, 0.04, 0.08]].forEach(([x, y, z, r]) => mesh(new THREE.SphereGeometry(r, 16, 12), std(0xdff0c8, { map: iceTex, roughness: 0.6 }), x, y, z, scoopG));
mesh(new THREE.ConeGeometry(0.02, 0.06, 8), std(0xe87a3a), 0, 0.43, 0, scoopG);
shadowAll(pot);
// миски з морозивом (фінал)
const bowls = [[-0.38, 0.12], [0.36, 0.14], [0.42, -0.2]].map(([x, z]) => { const b = G(TBL.x + x, TOP, TBL.z + z); scene.add(b); mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.06, 18), std(0x6ab0d8, { roughness: 0.3 }), 0, 0.03, 0, b); mesh(new THREE.SphereGeometry(0.06, 14, 10), std(0xdff0c8, { map: iceTex }), 0, 0.075, 0, b); shadowAll(b); b.visible = false; return b; });
// крижана брила (Тьоп «трохи замерз»)
const ice = mesh(new THREE.BoxGeometry(0.7, 1.35, 0.5), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.38, roughness: 0.05, depthWrite: false }), 0, 0.5, 0, scene); ice.visible = false;
const flakeTex = canvasTex(64, 64, (g) => { g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { const a = k * PI / 3; g.beginPath(); g.moveTo(32 - Math.cos(a) * 26, 32 - Math.sin(a) * 26); g.lineTo(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26); g.stroke(); } g.strokeStyle = '#8ac8f0'; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 6, 0, 7); g.stroke(); });
const steamTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const leafTex = canvasTex(64, 64, (g) => { g.fillStyle = '#8ac04a'; g.strokeStyle = '#4a7a2a'; g.lineWidth = 3; g.beginPath(); g.ellipse(32, 32, 26, 16, 0.4, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(10, 42); g.lineTo(54, 22); g.stroke(); });
const steam = Array.from({ length: 14 }, (_, k) => { const s = spriteOf(steamTex, 4); s.userData = { ph: k / 14, x: ((k * 0.37) % 1 - 0.5) * 0.25 }; return s; });
function steamOn(on, t, k = 1) { steam.forEach((s) => { const d = s.userData; s.visible = on && k > 0.01; if (!s.visible) return; const u = (t * 0.45 + d.ph) % 1; s.position.set(POT.x + d.x + Math.sin(t * 2 + d.ph * 9) * 0.04, POT.y + 0.28 + u * 0.55, POT.z); s.scale.setScalar((0.1 + u * 0.18) * k); s.material.opacity = Math.sin(u * PI) * 0.8; }); }
const flakes = Array.from({ length: 40 }, (_, k) => { const s = spriteOf(flakeTex, 6); s.userData = { ph: (k * 0.137) % 1, x: ((k * 0.61) % 1) * 2.4 - 1.2, z: ((k * 0.29) % 1) * 0.8 - 0.4, s: 0.03 + (k % 4) * 0.012 }; return s; });
function flakesOn(on, t, c, k = 1) { flakes.forEach((s) => { const d = s.userData; s.visible = on; if (!on) return; const u = (t * 0.18 + d.ph) % 1; s.position.set(c.x + d.x + Math.sin(t + d.ph * 9) * 0.1, c.y + 1.6 - u * 1.9, c.z + d.z); s.scale.setScalar(d.s * k); s.material.rotation = t * 0.8 + d.ph * 6; }); }
const leaves = Array.from({ length: 18 }, (_, k) => { const s = spriteOf(leafTex, 6); s.userData = { a: k * 2.39, v: 0.8 + (k % 5) * 0.25, ph: (k * 0.31) % 1 }; return s; });
function leavesOn(on, t, t0) { leaves.forEach((s) => { const d = s.userData; s.visible = on; if (!on) return; const u = ((t - t0) * 1.6 + d.ph) % 1; s.position.set(POT.x + Math.cos(d.a) * u * 0.6 * d.v, POT.y + 0.3 + u * 0.9 - u * u * 0.8, POT.z + 0.15 + Math.sin(d.a) * 0.15); s.scale.setScalar(0.07 * Math.sin(u * PI) + 0.01); s.material.rotation = d.a + t * 6; }); }
const puffs = Array.from({ length: 16 }, (_, k) => { const s = spriteOf(sparkTex, 6); s.userData = { a: k * 2.39, r: 0.2 + (k % 4) * 0.1 }; return s; });
function puff(c, t, t0, dur = 0.6) { const u = (t - t0) / dur; puffs.forEach((s) => { const d = s.userData; s.visible = u >= 0 && u < 1; if (!s.visible) return; s.position.set(c.x + Math.cos(d.a) * d.r * (0.4 + u), c.y + Math.sin(d.a) * d.r * (0.4 + u) * 1.4, c.z + 0.1); s.scale.setScalar(0.07 * Math.sin(u * PI)); }); }
