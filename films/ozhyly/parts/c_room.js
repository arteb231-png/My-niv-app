// ================= «Ожили»: вітальня-кухня, какао, іскри пам'яті =================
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
const sparkTex = canvasTex(64, 64, (g) => { g.fillStyle = '#fff6c0'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4, r = k % 2 ? 10 : 30; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); });
const sparks = Array.from({ length: 24 }, (_, k) => { const s = spriteOf(sparkTex, 6); s.userData = { a: k * 2.39, r: 0.3 + (k % 5) * 0.12, ph: (k * 0.41) % 1 }; return s; });
function twinkleAround(c, on, t, rad = 1, size = 0.06) { sparks.forEach((s) => { const d = s.userData; s.visible = on; if (!on) return; const u = (t * 0.5 + d.ph) % 1; s.position.set(c.x + Math.cos(d.a + t * 0.3) * d.r * rad, c.y + Math.sin(d.a * 1.7) * d.r * rad * 0.8, c.z + 0.1); s.scale.setScalar(size * Math.sin(u * PI)); }); }

// чашка какао (з паром) на столі
const cup = G(TBL.x - 0.1, TOP, TBL.z - 0.22); scene.add(cup);
mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.1, 18), std(0xf4efe4, { roughness: 0.4 }), 0, 0.05, 0, cup);
mesh(new THREE.TorusGeometry(0.03, 0.009, 6, 14), std(0xf4efe4), 0.055, 0.05, 0, cup).rotation.y = 0;
const cocoa = mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.005, 18), std(0x6a3a1a, { roughness: 0.6 }), 0, 0.09, 0, cup);
shadowAll(cup);
// «потік пам'яті»: золоті вогники
const glowTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,180,1)'); gr.addColorStop(0.4, 'rgba(255,210,120,0.6)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const motes = Array.from({ length: 70 }, (_, k) => { const s = spriteOf(glowTex, 4); s.material.blending = THREE.AdditiveBlending; s.userData = { ph: (k * 0.137) % 1, x: ((k * 0.61) % 1) * 4 - 2, y: 0.3 + ((k * 0.37) % 1) * 2, s: 0.04 + (k % 5) * 0.015 }; return s; });
function motesOn(on, t, k = 1) { motes.forEach((s) => { const d = s.userData; s.visible = on; if (!on) return; const u = (t * 0.12 + d.ph) % 1; s.position.set(d.x + Math.sin(t * 0.7 + d.ph * 9) * 0.15, d.y + Math.sin(t + d.ph * 6) * 0.1, -2.0 + u * 3.0); s.scale.setScalar(d.s * k * (0.6 + 0.4 * Math.sin(t * 3 + d.ph * 20))); }); }
// іскри появи/зникнення персонажа
const puffs = Array.from({ length: 16 }, (_, k) => { const s = spriteOf(sparkTex, 6); s.userData = { a: k * 2.39, r: 0.2 + (k % 4) * 0.1 }; return s; });
function puff(c, t, t0, dur = 0.6) { const u = (t - t0) / dur; puffs.forEach((s) => { const d = s.userData; s.visible = u >= 0 && u < 1; if (!s.visible) return; s.position.set(c.x + Math.cos(d.a) * d.r * (0.4 + u), c.y + Math.sin(d.a) * d.r * (0.4 + u) * 1.4, c.z + 0.1); s.scale.setScalar(0.07 * Math.sin(u * PI)); }); }
