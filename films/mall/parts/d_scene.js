// ================= підземна парковка (x = 60) =================
const PX = 60;
const park = new THREE.Group(); park.position.x = PX; scene.add(park);
const zoneTex = (lvl, name, col, fruit) => canvasTex(256, 400, (c, w, h) => {
  c.fillStyle = '#d8d8d0'; c.fillRect(0, 0, w, h); c.fillStyle = col; c.fillRect(0, 60, w, 280);
  c.fillStyle = '#fff'; c.font = FONT(96); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lvl, w / 2, 125);
  c.font = FONT(lvl === '−2' ? 30 : 28); c.fillStyle = '#2a1d17'; c.fillText(name, w / 2, 310);
  fruit(c, w / 2, 220);
  c.fillStyle = '#2a2a2e'; for (let k = 0; k < 8; k++) { c.save(); c.translate(k * 36, 360); c.rotate(-0.6); c.fillRect(0, 0, 14, 60); c.restore(); }
});
const banana = (c, x, y) => { c.fillStyle = '#f2d22a'; c.strokeStyle = '#6a4a1a'; c.lineWidth = 4; c.beginPath(); c.arc(x, y - 60, 70, 0.35 * PI, 0.85 * PI); c.arc(x - 6, y - 92, 82, 0.8 * PI, 0.38 * PI, true); c.closePath(); c.fill(); c.stroke(); };
const pineapple = (c, x, y) => { c.fillStyle = '#3a9a3a'; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * 8, y - 18); c.lineTo(x + k * 18, y - 62); c.lineTo(x + k * 8 + 8, y - 18); c.fill(); } c.fillStyle = '#e8a83a'; c.beginPath(); c.ellipse(x, y + 8, 26, 34, 0, 0, 7); c.fill(); c.strokeStyle = '#9a6a1a'; c.lineWidth = 3; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x - 26, y + 8 + k * 10 - 20); c.lineTo(x + 26, y + 8 + k * 10 + 20); c.stroke(); } };
const ZONE2 = zoneTex('−2', 'ЖОВТИЙ БАНАН', '#e8b82a', banana), ZONE3 = zoneTex('−3', 'ЗЕЛЕНИЙ АНАНАС', '#3a9a5a', pineapple);
const zoneMats = [];
let heroCar;
function makeCar(color) {
  const g = new THREE.Group(); const paint = std(color, { roughness: 0.3, metalness: 0.4 }), glass = std(0x1a2430, { roughness: 0.1, metalness: 0.5 });
  mesh(RB(1.75, 0.55, 4.0, 0.12), paint, 0, 0.52, 0, g);
  mesh(RB(1.55, 0.5, 2.0, 0.15), paint, 0, 1.0, 0.15, g);
  mesh(RB(1.5, 0.38, 1.95, 0.1), glass, 0, 1.02, 0.15, g).scale.set(1.04, 1, 0.98);
  [[-0.8, 1.3], [0.8, 1.3], [-0.8, -1.3], [0.8, -1.3]].forEach(([x, z]) => { const w = mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18), std(0x1a1a1a, { roughness: 0.8 }), x, 0.33, z, g); w.rotation.z = PI / 2; mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.25, 12), std(0xc8ccd4, { metalness: 0.8 }), x, 0.33, z, g).rotation.z = PI / 2; });
  [-0.55, 0.55].forEach((x) => { mesh(new THREE.BoxGeometry(0.32, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), x, 0.6, 2.0, g); mesh(new THREE.BoxGeometry(0.32, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: 0xc8302a }), x, 0.62, -2.0, g); });
  mesh(new THREE.BoxGeometry(0.5, 0.12, 0.03), std(0xf4f4f0), 0, 0.42, -2.01, g);
  shadowAll(g); scene.add(g); return g;
}
{
  const fl = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#7a7a76'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.06})`; c.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 20, 3 + Math.random() * 20); } c.fillStyle = '#e8e4d8'; for (let k = 0; k < 8; k++) c.fillRect(k * 128, 0, 8, 520); c.fillStyle = '#e8c83a'; c.fillRect(0, 600, w, 10); for (let k = 0; k < 4; k++) { c.save(); c.translate(120 + k * 260, 800); c.fillStyle = '#e8e4d8'; c.fillRect(-8, -60, 16, 90); c.beginPath(); c.moveTo(-30, -60); c.lineTo(0, -100); c.lineTo(30, -60); c.fill(); c.restore(); } c.fillStyle = 'rgba(30,20,10,0.25)'; for (let k = 0; k < 14; k++) { c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 60, 10 + Math.random() * 30, Math.random(), 0, 7); c.fill(); } });
  fl.repeat.set(2, 1.5);
  mesh(new THREE.PlaneGeometry(18, 12), new THREE.MeshStandardMaterial({ map: fl, roughness: 0.85 }), 0, 0, 0, park).rotation.x = -PI / 2;
  const ce = mesh(new THREE.PlaneGeometry(18, 12), std(0x5a5a58, { roughness: 0.95, map: D.worn('#6a6a66', { w: 256, h: 256, stains: 10, scratches: 0, edge: 0 }) }), 0, 2.9, 0, park); ce.rotation.x = PI / 2;
  for (let x = -7; x <= 8; x += 2.6) for (const z of [-3.2, 0.4, 3.4]) { mesh(new THREE.BoxGeometry(1.3, 0.05, 0.14), new THREE.MeshBasicMaterial({ color: 0xf4fbff }), x, 2.86, z, park); }
  [[0.2, 0xc8302a, 2.6], [0.45, 0xe8c83a, 2.7], [-0.2, 0x8a8a8a, 2.55]].forEach(([z, c, y]) => { const p = mesh(new THREE.CylinderGeometry(0.06, 0.06, 18, 10), std(c, { roughness: 0.5 }), 0, y, z - 1.5, park); p.rotation.z = PI / 2; });
  const wall = mesh(new THREE.PlaneGeometry(18, 2.9), std(0xa8a8a0, { map: D.worn('#a8a8a0', { w: 512, h: 256, stains: 20, scratches: 30, edge: 0.4 }) }), 0, 1.45, -5.2, park);
  mesh(new THREE.PlaneGeometry(18, 0.4), new THREE.MeshStandardMaterial({ map: canvasTex(512, 32, (c, w, h) => { for (let k = 0; k < 32; k++) { c.fillStyle = k % 2 ? '#2a2a2e' : '#e8c83a'; c.beginPath(); c.moveTo(k * 32, h); c.lineTo(k * 32 + 16, 0); c.lineTo(k * 32 + 32, 0); c.lineTo(k * 32 + 16, h); c.fill(); } }) }), 0, 0.2, -5.19, park);
  mesh(new THREE.PlaneGeometry(1.6, 0.45), new THREE.MeshBasicMaterial({ map: sign('ВХІД У ТРЦ ↑', 1.6, 0.45, '#2f6ab8', '#ffffff', 80, { round: true }), toneMapped: false, color: 0xe0e0e0 }), 3.6, 2.3, -5.17, park);
  mesh(RB(1.4, 2.1, 0.1, 0.02), std(0xb8bcc4, { metalness: 0.6, roughness: 0.3 }), 3.6, 1.05, -5.15, park);
  mesh(new THREE.PlaneGeometry(0.02, 2.0), std(0x2a2a2e), 3.6, 1.05, -5.09, park);
  [[-6, -2.6, 0x2f6ab8], [-3.4, -2.6, 0xd8d8d0], [1.8, -2.6, 0xc8302a], [4.4, -2.6, 0x2a2a2e], [7.0, -2.6, 0x8a9a6a], [-4.6, 3.2, 0xe8e4d8], [2.2, 3.4, 0x3a5a8a], [6.0, 3.2, 0xc86a2a]].forEach(([x, z, c]) => { const car = makeCar(c); park.add(car); car.position.set(x, 0, z); if (z > 0) car.rotation.y = PI; });
  // колони з табличками зон
  for (const [x, z] of [[-4.75, -0.3], [-0.6, -0.3], [3.1, -0.3], [6.4, -0.3], [-2.2, 4.4]]) {
    const c = mesh(new THREE.BoxGeometry(0.55, 2.9, 0.55), std(0xc8c8c0, { roughness: 0.9 }), x, 1.45, z, park);
    for (const ry of [0, PI / 2, PI, -PI / 2]) { const m = new THREE.MeshStandardMaterial({ map: ZONE2, roughness: 0.7 }); zoneMats.push(m); const p = mesh(new THREE.PlaneGeometry(0.5, 0.78), m, x + Math.sin(ry) * 0.28, 1.55, z + Math.cos(ry) * 0.28, park); p.rotation.y = ry; }
    mesh(new THREE.BoxGeometry(0.56, 0.5, 0.56), new THREE.MeshStandardMaterial({ map: canvasTex(64, 32, (cc) => { for (let k = 0; k < 4; k++) { cc.fillStyle = k % 2 ? '#2a2a2e' : '#e8c83a'; cc.fillRect(k * 16, 0, 16, 32); } }) }), x, 0.25, z, park);
  }
  // вогнегасник, сміттєва урна, камера
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 12), std(0xc8302a, { roughness: 0.4 }), -1.0, 0.8, -5.08, park);
  mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.7, 16), std(0x3a6a3a), 5.0, 0.35, -4.9, park);
  shadowAll(park);
  heroCar = makeCar(0x3a8a6a); heroCar.position.set(PX + 0.85, 0, -2.6);
}
[[-2, 0.4], [3, 0.4], [-5, 3.4]].forEach(([x, z]) => { const L = new THREE.PointLight(0xe8f4ff, 2.2, 7, 1.6); L.position.set(PX + x, 2.6, z); scene.add(L); });

// ================= атріум ТРЦ (x ≈ 0) =================
const mall = new THREE.Group(); scene.add(mall);
const SLAB = 3.3;   // верхній поверх
let queueEx, mapTex, mapG, fishEyes = [], lockerDoor, waterPts, waterPos, chairs = [], shirt, smells = [], zzz = [], walkers = [];
{
  const fl = canvasTex(512, 512, (c, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#ece6da' : '#ddd4c4'; c.fillRect(x * 128, y * 128, 128, 128); } c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 2; for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(k * 128, 0); c.lineTo(k * 128, h); c.moveTo(0, k * 128); c.lineTo(w, k * 128); c.stroke(); } c.fillStyle = '#b89a6a'; c.fillRect(0, 252, w, 8); });
  fl.repeat.set(9, 6);
  mesh(new THREE.PlaneGeometry(22, 14), new THREE.MeshStandardMaterial({ map: fl, roughness: 0.25, metalness: 0.08 }), 1, 0, 1, mall).rotation.x = -PI / 2;
  // задня стіна на два поверхи
  const wm = std(0xf2ece0, { map: D.worn('#f2ece0', { w: 512, h: 512, stains: 8, scratches: 10, edge: 0.1 }) });
  mesh(new THREE.PlaneGeometry(22, 8), wm, 1, 4, -4.2, mall);
  [-7.5, 9.5].forEach((x) => { const m = mesh(new THREE.PlaneGeometry(14, 8), wm, x, 4, 1, mall); m.rotation.y = x < 0 ? PI / 2 : -PI / 2; });
  // світловий ліхтар стелі
  const sky = mesh(new THREE.PlaneGeometry(22, 14), new THREE.MeshBasicMaterial({ map: canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#5a6a7a'; c.fillRect(0, 0, w, h); c.fillStyle = '#cfe6f8'; for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) c.fillRect(6 + x * 42, 6 + y * 39, 36, 33); }) }), 1, 8, 1, mall); sky.rotation.x = PI / 2;
  // вітрини першого поверху
  const store = (x0, x1, name, col, inner, y0 = 0) => {
    const w = x1 - x0, cx = (x0 + x1) / 2, g = new THREE.Group(); mall.add(g);
    mesh(new THREE.PlaneGeometry(w, 2.4), new THREE.MeshStandardMaterial({ map: canvasTex(256, 200, inner), roughness: 0.6 }), cx, y0 + 1.25, -4.15, g);
    mesh(new THREE.BoxGeometry(w, 2.4, 0.03), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.16, roughness: 0.05 }), cx, y0 + 1.25, -4.0, g);
    [[x0, 0.08], [x1, 0.08]].forEach(([x]) => mesh(new THREE.BoxGeometry(0.1, 2.6, 0.12), std(0x3a3a3e, { metalness: 0.5 }), x, y0 + 1.3, -4.0, g));
    mesh(new THREE.BoxGeometry(w + 0.1, 0.55, 0.16), std(col), cx, y0 + 2.85, -4.0, g);
    mesh(new THREE.PlaneGeometry(w * 0.85, 0.42), new THREE.MeshBasicMaterial({ map: sign(name, w * 0.85, 0.42, col, '#ffffff', 90), toneMapped: false, color: 0xe0e0e0 }), cx, y0 + 2.85, -3.915, g);
    return g;
  };
  const shelves = (pal) => (c, w, h) => { c.fillStyle = '#f4efe4'; c.fillRect(0, 0, w, h); for (let y = 30; y < h; y += 48) { c.fillStyle = '#c8b89a'; c.fillRect(0, y + 36, w, 6); for (let x = 6; x < w - 12; x += 16) { c.fillStyle = pal[(x * 7 + y) % pal.length]; c.fillRect(x, y + 8 + (x % 3) * 3, 12, 28 - (x % 3) * 3); } } };
  store(-7.2, -3.6, 'КОРИЦЯ', '#8a4a2a', (c, w, h) => { c.fillStyle = '#f2e0c8'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a3a22'; c.fillRect(20, 20, 110, 80); c.fillStyle = '#fff'; c.font = FONT(12); ['КАВА 45', 'БУЛОЧКА 39', 'КАПУЧИНО 55', 'ЧАЙ 30'].forEach((s, i) => c.fillText(s, 28, 38 + i * 18)); c.fillStyle = '#c8a070'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(160 + (k % 3) * 30, 40 + Math.floor(k / 3) * 30, 12, 0, 7); c.fill(); } c.fillStyle = '#e8d8b8'; c.fillRect(0, 140, w, 60); });
  store(-3.2, 0.2, 'МОДА', '#c8302a', (c, w, h) => { c.fillStyle = '#f8f2f0'; c.fillRect(0, 0, w, h); ['#2f6ab8', '#e8b82a', '#c8302a', '#3a9a6a', '#7a4ab8'].forEach((col, i) => { c.fillStyle = col; c.fillRect(20 + i * 46, 50, 34, 60); c.fillStyle = '#8a8a8a'; c.fillRect(30 + i * 46, 40, 14, 10); }); c.fillStyle = '#d8302a'; c.font = FONT(44); c.textAlign = 'center'; c.fillText('−70%', w / 2, 170); });
  store(0.6, 2.4, 'ТЕХНО', '#2a2a3a', shelves(['#2a2a2e', '#5a6a8a', '#c8ccd4', '#2f6ab8']));
  // другий поверх: балкон, скляні поручні, вітрини
  mesh(RB(17, 0.3, 1.6, 0.03), std(0xf4f0e8), 0.5, SLAB - 0.15, -3.4, mall);
  mesh(new THREE.BoxGeometry(17, 1.0, 0.02), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.22, roughness: 0.05 }), 0.5, SLAB + 0.5, -2.6, mall);
  mesh(new THREE.BoxGeometry(17, 0.05, 0.06), std(0xc8ccd4, { metalness: 0.8, roughness: 0.25 }), 0.5, SLAB + 1.02, -2.6, mall);
  const up = (x0, x1, n, col, pal) => store(x0, x1, n, col, shelves(pal), SLAB);
  up(-7.2, -4.2, 'КНИГИ', '#2f8a4a', ['#c8502a', '#e8b84a', '#3a6a8a', '#6a8a4a']); up(-3.8, -1.2, 'ІГРАШКИ', '#e86a1a', ['#f2c52a', '#f26a8a', '#3ab8a8', '#7a4ab8']); up(2.4, 5.4, 'ВЗУТТЯ', '#7a4ab8', ['#2a2a2e', '#8a5a3a', '#e8e4dc']); up(5.8, 8.8, 'КІНО', '#2a2a3a', ['#c8302a', '#2a2a2e', '#f2c52a']);
  // поштомат на другому поверсі
  const lk = new THREE.Group(); lk.position.set(0.6, SLAB, -3.95); mall.add(lk);
  mesh(RB(2.0, 2.1, 0.5, 0.03), std(0xf2c52a, { roughness: 0.5 }), 0, 1.05, 0, lk);
  const doorsTex = canvasTex(256, 270, (c, w, h) => { c.fillStyle = '#f2c52a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a8801a'; c.lineWidth = 4; for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) { if (x === 2 && (y === 2 || y === 3)) continue; c.strokeRect(6 + x * 49, 6 + y * 43, 45, 39); c.fillStyle = '#a8801a'; c.fillRect(42 + x * 49, 22 + y * 43, 5, 8); } c.fillStyle = '#1a2a3a'; c.fillRect(104, 92, 48, 74); c.fillStyle = '#7af0a0'; c.font = FONT(10); c.fillText('ПОШТА', 110, 110); });
  mesh(new THREE.PlaneGeometry(1.9, 2.0), new THREE.MeshStandardMaterial({ map: doorsTex, roughness: 0.5 }), 0, 1.05, 0.255, lk);
  mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: sign('ПОШТОМАТ', 1.2, 0.3, '#2a2a2e', '#f2c52a', 70, { round: true }), toneMapped: false, color: 0xe0e0e0 }), 0, 2.35, 0.1, lk);
  lockerDoor = new THREE.Group(); lockerDoor.position.set(-0.84, 0.48, 0.26); lk.add(lockerDoor);
  mesh(new THREE.BoxGeometry(0.36, 0.32, 0.02), std(0xe8b82a), 0.18, 0, 0, lockerDoor);
  mesh(new THREE.PlaneGeometry(0.34, 0.3), std(0x1a1210), -0.66, 0.48, 0.257, lk);
  // ескалатори: угору (z −1.3) і вниз (z −2.1), x 2.6 → 6.6
  const escTex = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#5a5e68'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a8e98'; for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 6); c.fillStyle = '#e8c83a'; c.fillRect(0, 0, 4, h); c.fillRect(w - 4, 0, 4, h); });
  escTex.repeat.set(1, 3);
  for (const [z, label] of [[-1.3, '↑'], [-2.1, '↓']]) {
    const g = new THREE.Group(); g.position.set(4.6, SLAB / 2, z); g.rotation.z = Math.atan2(SLAB, 4.0); mall.add(g); const L = Math.hypot(4, SLAB) + 1.0;
    mesh(new THREE.BoxGeometry(L, 0.4, 0.8), std(0xb8bcc4, { metalness: 0.6, roughness: 0.3 }), 0, -0.2, 0, g);
    const tr = mesh(new THREE.PlaneGeometry(L, 0.7), new THREE.MeshStandardMaterial({ map: escTex, roughness: 0.5 }), 0, 0.005, 0, g); tr.rotation.x = -PI / 2; tr.rotation.z = PI / 2;
    [-0.42, 0.42].forEach((dz) => { mesh(new THREE.BoxGeometry(L, 0.85, 0.03), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.25, roughness: 0.05 }), 0, 0.42, dz, g); mesh(new THREE.BoxGeometry(L, 0.06, 0.08), std(0x1a1a1a, { roughness: 0.4 }), 0, 0.87, dz, g); });
  }
  mesh(new THREE.BoxGeometry(2.2, 0.3, 1.8), std(0xf4f0e8), 7.6, SLAB - 0.15, -1.7, mall);
  // фонтан з рибою
  const fn = new THREE.Group(); fn.position.set(0, 0, 0.6); mall.add(fn);
  const stone = std(0xd8d0c0, { roughness: 0.6, map: D.worn('#d8d0c0', { w: 256, h: 128, stains: 6, scratches: 20, edge: 0 }) });
  mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.45, 40, 1, true), stone, 0, 0.225, 0, fn);
  mesh(new THREE.TorusGeometry(1.15, 0.07, 8, 40), stone, 0, 0.45, 0, fn).rotation.x = PI / 2;
  mesh(new THREE.CircleGeometry(1.12, 40), new THREE.MeshStandardMaterial({ color: 0x4a9ac8, roughness: 0.08, metalness: 0.2, emissive: 0x1a4a6a, emissiveIntensity: 0.4 }), 0, 0.38, 0, fn).rotation.x = -PI / 2;
  for (let k = 0; k < 16; k++) { const a = k * 2.3, r = 0.3 + (k * 0.37) % 0.7; mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.005, 10), std(0xd8b84a, { metalness: 0.9, roughness: 0.3 }), Math.cos(a) * r, 0.385, Math.sin(a) * r, fn); }
  mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.75, 16), stone, 0, 0.75, 0, fn);
  const fish = new THREE.Group(); fish.position.set(0, 1.32, 0); fn.add(fish);
  const bronze = std(0xc8903a, { metalness: 0.7, roughness: 0.35 });
  mesh(new THREE.SphereGeometry(0.32, 24, 16), bronze, 0, 0, 0, fish).scale.set(1, 0.75, 0.6);
  const tail = mesh(new THREE.ConeGeometry(0.2, 0.32, 4), bronze, -0.4, 0.12, 0, fish); tail.rotation.z = PI / 2 + 0.5;
  mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 14), bronze, 0.3, -0.03, 0, fish).rotation.y = PI / 2;
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(0.16, 0.1, s * 0.15); fish.add(e); mesh(new THREE.SphereGeometry(0.075, 14, 10), std(0xffffff, { roughness: 0.3 }), 0, 0, 0, e); const p = mesh(new THREE.SphereGeometry(0.038, 10, 8), std(0x111111), 0.04, 0, s * 0.045, e); const lid = mesh(new THREE.SphereGeometry(0.08, 14, 8, 0, PI * 2, 0, PI / 2), bronze, 0, 0, 0, e); fishEyes.push({ e, p, lid, s }); }
  fish.rotation.y = -0.5;
  shadowAll(fn);
  const wn = 90; waterPos = new Float32Array(wn * 3); const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(waterPos, 3));
  waterPts = new THREE.Points(wg, new THREE.PointsMaterial({ color: 0xcfeaff, size: 0.035, transparent: true, opacity: 0.8, depthWrite: false })); scene.add(waterPts);
  // мапа «ВИ ТУТ»
  const mp = new THREE.Group(); mp.position.set(-2.1, 0, 1.1); mp.rotation.y = 0.25; mall.add(mp);
  mesh(RB(0.95, 1.75, 0.12, 0.03), std(0x2a2a2e, { metalness: 0.4 }), 0, 0.95, 0, mp);
  const MC = document.createElement('canvas'); MC.width = 300; MC.height = 420; mapG = MC.getContext('2d'); mapTex = new THREE.CanvasTexture(MC); mapTex.colorSpace = THREE.SRGBColorSpace;
  mesh(new THREE.PlaneGeometry(0.82, 1.15), new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false, color: 0xdedede }), 0, 1.15, 0.065, mp);
  mesh(new THREE.PlaneGeometry(0.82, 0.18), new THREE.MeshBasicMaterial({ map: sign('МАПА ТРЦ', 0.82, 0.18, '#2f6ab8', '#ffffff', 60), toneMapped: false, color: 0xdedede }), 0, 1.84, 0.065, mp);
  shadowAll(mp);
  // кав'ярня: прилавок, вітрина з булочками, кавомашина, стільчики
  const cafe = new THREE.Group(); cafe.position.set(-5.4, 0, -3.35); mall.add(cafe);
  mesh(RB(3.2, 1.0, 0.6, 0.03), std(0x6a3a22, { map: D.worn('#6a3a22', { w: 256, h: 128, stains: 6, scratches: 30, edge: 0 }) }), 0, 0.5, 0, cafe);
  mesh(new THREE.BoxGeometry(3.25, 0.05, 0.65), std(0xe8e0d0), 0, 1.02, 0, cafe);
  mesh(new THREE.BoxGeometry(1.1, 0.4, 0.45), new THREE.MeshStandardMaterial({ color: 0xe0f0ff, transparent: true, opacity: 0.3, roughness: 0.05 }), 0.6, 1.25, 0.02, cafe);
  for (let k = 0; k < 8; k++) { const b = mesh(new THREE.TorusGeometry(0.045, 0.03, 8, 14), std(0xc8843a, { roughness: 0.6 }), 0.2 + (k % 4) * 0.25, 1.1 + Math.floor(k / 4) * 0.17, -0.05 + (k % 2) * 0.1, cafe); b.rotation.x = PI / 2; }
  mesh(RB(0.5, 0.55, 0.4, 0.04), std(0x2a2a2e, { metalness: 0.6, roughness: 0.3 }), -1.0, 1.32, -0.05, cafe); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 12), std(0xf4f0e8), -1.0, 1.1, 0.12, cafe);
  for (let k = 0; k < 4; k++) { const g = new THREE.Group(); g.position.set(-1.3 + k * 0.1, 1.045, 0.18); cafe.add(g); D.SMALL.mug(g); }
  shadowAll(cafe);
  [[-6.6, -1.6], [-5.6, -0.9]].forEach(([x, z]) => { const t = new THREE.Group(); t.position.set(x, 0, z); mall.add(t); mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 20), std(0xf4f0e8), 0, 0.74, 0, t); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), std(0x2a2a2e), 0, 0.37, 0, t); const m = new THREE.Group(); m.position.set(0.1, 0.76, 0); t.add(m); D.SMALL.mug(m); shadowAll(t); });
  // розпродаж: стійка з сорочками
  const rack = new THREE.Group(); rack.position.set(-2.1, 0, -3.2); mall.add(rack);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 8), std(0xc8ccd4, { metalness: 0.8 }), 0, 1.5, 0, rack).rotation.z = PI / 2;
  [-0.75, 0.75].forEach((x) => mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8), std(0xc8ccd4, { metalness: 0.8 }), x, 0.75, 0, rack));
  ['#2f6ab8', '#e8b82a', '#c8302a', '#3a9a6a', '#7a4ab8', '#f26a8a', '#3ab8a8', '#e86a1a'].forEach((c, i) => { const s = mesh(RB(0.08, 0.7, 0.5, 0.02), std(c, { roughness: 0.9 }), -0.65 + i * 0.18, 1.12, 0, rack); s.rotation.y = 0.1 * (i % 3 - 1); });
  mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(200, 200, (c, w, h) => { c.fillStyle = '#d8302a'; c.beginPath(); for (let k = 0; k < 24; k++) { const r = k % 2 ? 80 : 98, a = k / 24 * PI * 2; c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.fill(); c.fillStyle = '#fff'; c.font = FONT(58); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('−70%', w / 2, h / 2); }), transparent: true, toneMapped: false, color: 0xe8e8e8 }), 0.0, 2.05, 0.02, rack);
  shadowAll(rack);
  // масажні крісла
  const kiosk = new THREE.Group(); kiosk.position.set(2.7, 0, 1.0); mall.add(kiosk);
  mesh(RB(2.4, 0.08, 1.3, 0.03), std(0x2a2a3a), 0, 0.04, 0, kiosk);
  for (const x of [-0.5, 0.65]) {
    const c = new THREE.Group(); c.position.set(x, 0.08, 0); kiosk.add(c);
    const leather = std(0x3a2a2a, { roughness: 0.4 });
    mesh(RB(0.75, 0.38, 0.75, 0.08), leather, 0, 0.21, 0, c);
    const back = mesh(RB(0.7, 1.0, 0.25, 0.1), leather, 0, 0.82, -0.36, c); back.rotation.x = -0.25;
    [-1, 1].forEach((s) => mesh(RB(0.15, 0.28, 0.7, 0.06), std(0xb8bcc4, { metalness: 0.6, roughness: 0.3 }), s * 0.42, 0.5, 0, c));
    mesh(RB(0.6, 0.15, 0.45, 0.06), leather, 0, 0.12, 0.55, c).rotation.x = 0.5;
    chairs.push(c);
  }
  const st = mesh(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshStandardMaterial({ map: sign('СПРОБУЙТЕ\nБЕЗКОШТОВНО', 0.7, 0.9, '#7a4ab8', '#ffffff', 46, { round: true }), roughness: 0.6, side: THREE.DoubleSide }), 1.45, 1.35, 0.1, kiosk);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 8), std(0x2a2a2e), 1.45, 0.45, 0.1, kiosk);
  shadowAll(kiosk);
  // лавки, вазони, урна, банер
  [[-4.6, 1.8], [5.2, 2.2]].forEach(([x, z]) => { const b = new THREE.Group(); b.position.set(x, 0, z); mall.add(b); mesh(RB(1.4, 0.08, 0.45, 0.02), std(0x8a5a3a), 0, 0.45, 0, b); [-0.6, 0.6].forEach((dx) => mesh(new THREE.BoxGeometry(0.06, 0.45, 0.4), std(0x2a2a2e), dx, 0.22, 0, b)); shadowAll(b); });
  [[-3.2, -0.2, 2.2], [1.8, -0.4, 2.0], [-6.8, 1.0, 2.4], [7.6, 0.4, 2.2], [-1.0, -3.4, 1.4]].forEach(([x, z, s]) => D.plant(mall, { x, z, size: s, kind: 'tall' }));
  mesh(new THREE.PlaneGeometry(2.6, 0.7), new THREE.MeshBasicMaterial({ map: sign('ВЕЛИКИЙ РОЗПРОДАЖ', 2.6, 0.7, '#d8302a', '#ffffff', 80, { round: true }), side: THREE.DoubleSide, toneMapped: false, color: 0xe0e0e0 }), -1.0, 6.2, -1.0, mall);
  // сорочка в руці героя
  shirt = new THREE.Group(); const sm = mesh(RB(0.42, 0.5, 0.04, 0.04), new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex(128, 128, (c) => { c.fillStyle = '#f26a8a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#f2d22a'; for (let k = 0; k < 10; k++) { c.beginPath(); c.arc((k * 41) % 128, (k * 67) % 128, 12, 0, 7); c.fill(); } c.fillStyle = '#3ab8a8'; for (let k = 0; k < 8; k++) c.fillRect((k * 29) % 120, (k * 53) % 120, 10, 22); }) }), 0, -0.25, 0, shirt);
  [-1, 1].forEach((s) => { const sl = mesh(RB(0.16, 0.22, 0.04, 0.03), sm.material, s * 0.26, -0.1, 0, shirt); sl.rotation.z = s * 0.6; });
  mesh(new THREE.TorusGeometry(0.08, 0.008, 6, 14, PI), std(0xc8ccd4, { metalness: 0.8 }), 0, 0.03, 0, shirt);
  mesh(new THREE.PlaneGeometry(0.12, 0.08), new THREE.MeshBasicMaterial({ map: sign('−70%', 0.12, 0.08, '#d8302a', '#fff', 30) }), 0.16, -0.08, 0.025, shirt);
  scene.add(shadowAll(shirt));
  // фонові люди: черга в кав'ярні, промоутер, бариста, перехожі
  queueEx = D.extras(mall, { charCanvas, items: [['mother', 'tired', -6.2, -2.55], ['blogger', 'calm', -5.55, -2.6], ['tourist', 'confused', -4.85, -2.55], ['girl', 'smile', -4.15, -2.6], ['son', 'tired', -3.5, -2.55]], scale: 0.95, dim: 0.85 });
  for (const [name, ex, y, z, x0, x1, sp, ph] of [['girl', 'smile', SLAB, -3.15, -7, 8, 0.5, 0.1], ['tourist', 'calm', SLAB, -3.3, -7, 8, 0.42, 0.6], ['mother', 'smile', 0, -0.75, -7, 1.6, 0.45, 0.3], ['police', 'calm', 0, 2.7, -7, -3.0, 0.3, 0.8], ['blogger', 'surprise', 0, -3.0, 5.0, 9, 0.35, 0.2]]) { const g = D.extras(mall, { charCanvas, items: [[name, ex, 0, 0]], scale: 0.95, dim: 0.85 }); walkers.push({ g, y, z, x0, x1, sp, ph }); }
  const smTex = canvasTex(128, 64, (c, w, h) => { c.strokeStyle = 'rgba(200,120,60,0.9)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let x = 6; x < w - 6; x += 2) c.lineTo(x, h / 2 + Math.sin(x / 12) * 14); c.stroke(); });
  for (let k = 0; k < 5; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smTex, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); smells.push(s); }
  const zTex = canvasTex(64, 64, (c) => { c.fillStyle = '#ffffff'; c.strokeStyle = '#2a1d17'; c.lineWidth = 6; c.font = FONT(52); c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('Z', 32, 34); c.fillText('Z', 32, 34); });
  for (let k = 0; k < 4; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); zzz.push(s); }
}
// посилка: коробка зі стрічкою, кришка відкривається; усередині — їжак
const parcel = new THREE.Group(); const flaps = [];
{
  const card = std(0xc8a070, { roughness: 0.9 });
  mesh(RB(0.42, 0.3, 0.32, 0.01), card, 0, 0.15, 0, parcel);
  mesh(new THREE.BoxGeometry(0.43, 0.3, 0.06), std(0xd8c088, { roughness: 0.6 }), 0, 0.15, 0, parcel);
  mesh(new THREE.PlaneGeometry(0.2, 0.12), new THREE.MeshStandardMaterial({ map: sign('ЗАМОВЛЕНО\n03:07', 0.2, 0.12, '#ffffff', '#2a1d17', 24) }), -0.08, 0.15, 0.162, parcel);
  for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(0, 0.3, s * 0.16); parcel.add(f); mesh(new THREE.BoxGeometry(0.42, 0.01, 0.16), card, 0, 0, -s * 0.08, f); flaps.push([f, s]); }
  scene.add(shadowAll(parcel));
}
const hogT = makeHedgehog(); hogT.hog.scale.setScalar(0.85);
const dustMall = D.dust(scene, { center: V(0, 2.4, -0.5), size: V(8, 3, 3), n: 140 });
