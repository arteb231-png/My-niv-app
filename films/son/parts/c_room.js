// ================= серія 8: диван, «п'ять хвилин», ніч без сну =================
const SINK = V(1.22, 0, -1.4), DOORH = V(-2.05, 0, -1.9), SIT = V(0.6, 0, -0.88);
const TOP = 0.775, TBL = V(2.0, 0, -0.15);
const LIE = V(0.82, SOFA.seat + 0.2, -1.28), STAND = V(0.35, 0, -1.05), SITF = V(0.45, 0, SOFA.front - 0.16), HOGP = V(-1.12, SOFA.seat + 0.02, -1.5);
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
// вечеря на столі: тарілка з котлетою й пюре, виделка, пара
const dinner = G(TBL.x - 0.15, TOP, TBL.z - 0.08); scene.add(dinner);
mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.02, 24), std(0xf4f2ec, { roughness: 0.3 }), 0, 0.01, 0, dinner);
{ const p = mesh(new THREE.SphereGeometry(0.06, 14, 8), std(0xf2e2a8, { roughness: 0.8 }), -0.03, 0.03, 0.02, dinner); p.scale.y = 0.5; const c = mesh(RB(0.08, 0.035, 0.06, 0.02), std(0x8a4a2a, { roughness: 0.8 }), 0.05, 0.035, -0.02, dinner); c.rotation.y = 0.4; mesh(new THREE.BoxGeometry(0.012, 0.004, 0.16), std(0xc8ccd4, { metalness: 0.8 }), 0.16, 0.003, 0, dinner); }
shadowAll(dinner);
const steamTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const steam = []; for (let k = 0; k < 5; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false })); scene.add(s); steam.push(s); }
// телефон (світиться), ключі, зубна щітка
const phone = new THREE.Group(); phone.scale.setScalar(1.5); mesh(RB(0.07, 0.14, 0.012, 0.006), std(0x1a1a1e, { roughness: 0.2 }), 0, 0, 0, phone); mesh(new THREE.PlaneGeometry(0.06, 0.12), new THREE.MeshBasicMaterial({ color: 0xbfe4ff }), 0, 0, 0.007, phone); mesh(new THREE.PlaneGeometry(0.06, 0.12), new THREE.MeshBasicMaterial({ color: 0xbfe4ff }), 0, 0, -0.007, phone).rotation.y = PI; shadowAll(phone); scene.add(phone);
const phoneLight = new THREE.PointLight(0x9ad0ff, 0, 1.4, 2); scene.add(phoneLight);
const keys = new THREE.Group(); mesh(new THREE.TorusGeometry(0.025, 0.005, 6, 14), std(0xc8ccd4, { metalness: 0.9 }), 0, 0, 0, keys); [[0.03, -0.04, 0.4], [-0.02, -0.05, -0.3]].forEach(([x, y, r]) => { const k = mesh(new THREE.BoxGeometry(0.018, 0.06, 0.004), std(0xd8b84a, { metalness: 0.8, roughness: 0.3 }), x, y, 0, keys); k.rotation.z = r; }); scene.add(keys);
const brush = new THREE.Group(); mesh(new THREE.BoxGeometry(0.018, 0.17, 0.012), std(0x2f9ad8, { roughness: 0.4 }), 0, 0, 0, brush); mesh(new THREE.BoxGeometry(0.02, 0.03, 0.02), std(0xf4f4f4), 0, 0.09, 0.01, brush); mesh(new THREE.SphereGeometry(0.012, 8, 6), std(0xffffff), 0, 0.1, 0.02, brush); scene.add(brush);
// їжак-терка спить на дивані під пледиком
const hogHome = makeHedgehog(); hogHome.hog.scale.setScalar(0.95);
for (const sd of [-1, 1]) { mesh(new THREE.SphereGeometry(0.038, 14, 10), std(0x8a8e98, { metalness: 0.5, roughness: 0.45 }), 0.12, 0.095, sd * 0.045, hogHome.hog); const ln = mesh(new THREE.BoxGeometry(0.004, 0.006, 0.05), std(0x1a1a1a), 0.158, 0.09, sd * 0.045, hogHome.hog); ln.rotation.x = sd * 0.2; }
const hogBlanket = mesh(RB(0.2, 0.02, 0.16, 0.008), std(0xc8302a, { roughness: 0.95, map: canvasTex(32, 32, (c) => { c.fillStyle = '#c8302a'; c.fillRect(0, 0, 32, 32); c.fillStyle = '#f4f0e8'; for (let k = 0; k < 32; k += 8) { c.fillRect(k, 0, 2, 32); c.fillRect(0, k, 32, 2); } }) }), 0, 0, 0, scene);
// «Z-z-z»
const zTex = canvasTex(64, 64, (g) => { g.font = '900 52px Montserrat, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#2a1d17'; g.strokeText('Z', 32, 34); g.fillStyle = '#fff'; g.fillText('Z', 32, 34); });
const zs = []; for (let k = 0; k < 6; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false, depthTest: false })); s.renderOrder = 5; scene.add(s); zs.push(s); }
function zzz(src, on, t, size = 0.12, lo = 0, hi = 3) { for (let k = lo; k < hi; k++) { const s = zs[k], u = (t * 0.55 + (k - lo) / 3) % 1; s.visible = on; if (!on) continue; s.position.set(src.x + u * 0.25 + Math.sin(t * 2 + k) * 0.03, src.y + u * 0.45, src.z + 0.05); s.scale.setScalar(size * (0.5 + u)); s.material.opacity = Math.sin(u * PI); } }
// бульбашка з вівцями
const BC = document.createElement('canvas'); BC.width = 512; BC.height = 360; const bg = BC.getContext('2d');
const bubTex = new THREE.CanvasTexture(BC); bubTex.colorSpace = THREE.SRGBColorSpace;
const sheepBub = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubTex, transparent: true, depthWrite: false, depthTest: false })); sheepBub.renderOrder = 6; scene.add(sheepBub);
function sheep(g, x, y, s, face = 1, legs = 0) {
  g.save(); g.translate(x, y); g.scale(s * face, s);
  g.fillStyle = '#2a1d17'; [-18, -6, 8, 20].forEach((lx, i) => { const a = (i % 2 ? 1 : -1) * legs; g.save(); g.translate(lx, 14); g.rotate(a); g.fillRect(-3, 0, 6, 22); g.restore(); });
  g.fillStyle = '#fbf8f0'; g.strokeStyle = '#2a1d17'; g.lineWidth = 3.5; g.beginPath(); [[-20, -4, 15], [-6, -12, 16], [10, -10, 15], [20, 0, 13], [6, 6, 16], [-12, 6, 15]].forEach(([cx, cy, r]) => { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 7); }); g.fill(); g.stroke(); g.fillStyle = '#fbf8f0'; g.beginPath(); g.ellipse(0, -2, 28, 14, 0, 0, 7); g.fill();
  g.fillStyle = '#2a1d17'; g.beginPath(); g.ellipse(34, -10, 12, 10, 0.3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(38, -13, 3.5, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(39, -13, 1.8, 0, 7); g.fill();
  g.restore();
}
let bubKey = '';
function drawBubble(t, counting) {
  const k = (counting ? 'a' : 'b') + Math.floor(t * 24); if (k === bubKey) return; bubKey = k;
  const g = bg; g.clearRect(0, 0, 512, 360);
  g.fillStyle = '#fffaf0'; g.strokeStyle = '#2a1d17'; g.lineWidth = 7; g.beginPath(); [[150, 140, 100], [256, 110, 115], [362, 140, 100], [200, 210, 95], [320, 210, 95]].forEach(([x, y, r]) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }); g.stroke(); g.fill();
  [[110, 320, 18], [70, 348, 10]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); });
  g.save(); g.beginPath(); g.ellipse(256, 165, 190, 120, 0, 0, 7); g.clip();
  g.fillStyle = '#8ac86a'; g.fillRect(40, 220, 440, 120);
  g.fillStyle = '#8a5a32'; g.fillRect(236, 175, 12, 55); g.fillRect(276, 175, 12, 55); g.fillRect(226, 185, 72, 9); g.fillRect(226, 205, 72, 9);
  if (counting) { const u = (t / 0.7) % 1, x = 120 + u * 280, y = 205 - Math.sin(u * PI) * 95; sheep(g, x, y, 1.15, 1, Math.sin(u * PI) * 0.6); sheep(g, 95, 212, 1.0, 1, 0); }
  else { [[150, 210, 1], [256, 205, 1.1], [362, 210, 1]].forEach(([x, y, s], i) => sheep(g, x, y, s, i === 2 ? -1 : 1, 0)); g.fillStyle = '#fff'; g.strokeStyle = '#2a1d17'; g.lineWidth = 4; g.fillRect(200, 70, 112, 70); g.strokeRect(200, 70, 112, 70); g.fillStyle = '#2a1d17'; g.font = '900 22px Montserrat, Inter, sans-serif'; g.textAlign = 'center'; g.fillText('ЛЮДЕЙ:', 256, 98); g.fillStyle = '#d8302a'; g.font = '900 34px Montserrat, Inter, sans-serif'; g.fillText('1', 256, 130); }
  g.restore(); bubTex.needsUpdate = true;
}
const dustHome = D.dust(scene, { center: V(0.0, 1.3, -0.8), size: V(4.0, 1.6, 2.5), n: 70 });
// точка на картці з урахуванням нахилу (лежачи)
function cardPointL(card, hx, hy, dz, lean) { const ry = card.grp.rotation.y, s = card.scale * HM, c = Math.cos(lean), sn = Math.sin(lean), lx = (hx * c - hy * sn) * s, ly = (hx * sn + hy * c) * s; return card.grp.position.clone().add(V(Math.cos(ry) * lx + Math.sin(ry) * dz, ly, -Math.sin(ry) * lx + Math.cos(ry) * dz)); }
sofaEyes.forEach((s) => { s.white.visible = false; s.pup.visible = false; s.lidM.visible = false; });
const hogLight = new THREE.PointLight(0xffc890, 0, 1.3, 2); hogLight.position.copy(HOGP).add(V(0.25, 0.45, 0.35)); scene.add(hogLight);
