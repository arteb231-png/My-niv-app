// Локації фільму «Вагон, який чекає». Кожна — окрема THREE.Scene з власним світлом.
// Одиниця = H (діаметр голови персонажа), персонаж ≈ 3 H заввишки.
import * as THREE from 'three';
import { std, INKM } from '../personazhi/character.js';
import * as W from './world.js';

const { add, rbox } = W;
const PI = Math.PI;

function cv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function skySphere(canvas, r = 150) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ map: W.tex(canvas), side: THREE.BackSide, fog: false, toneMapped: false }));
}
function keyLight(color, intensity, pos, target, size = 14, map = 2048) {
  const l = new THREE.DirectionalLight(color, intensity);
  l.position.set(...pos); l.target.position.set(...target);
  l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.normalBias = 0.02; l.shadow.bias = -0.0005;
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 90 });
  return l;
}
// текстова табличка (canvas → площина)
export function label(text, { w = 2, h = 0.6, col = '#faf6ee', bg = null, font = 900, size = 0.7, align = 'center', glow = 1 } = {}) {
  const [c, g] = cv(1024, Math.max(16, Math.round(1024 * h / w)));
  if (bg) { g.fillStyle = bg; W.roundRect(g, 0, 0, c.width, c.height, c.height * 0.18); g.fill(); }
  g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle';
  let fs = Math.round(c.height * size);
  g.font = `${font} ${fs}px Montserrat, DejaVu Sans, sans-serif`;
  while (g.measureText(text).width > c.width * 0.92 && fs > 10) { fs -= 2; g.font = `${font} ${fs}px Montserrat, DejaVu Sans, sans-serif`; }
  g.fillText(text, align === 'center' ? c.width / 2 : c.width * 0.04, c.height / 2 + fs * 0.04);
  const t = W.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, color: new THREE.Color(1, 1, 1).multiplyScalar(glow) });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.userData.redraw = (txt) => { // перемалювати текст
    g.clearRect(0, 0, c.width, c.height);
    if (bg) { g.fillStyle = bg; W.roundRect(g, 0, 0, c.width, c.height, c.height * 0.18); g.fill(); }
    g.fillStyle = col; g.font = `${font} ${fs}px Montserrat, DejaVu Sans, sans-serif`;
    g.fillText(txt, align === 'center' ? c.width / 2 : c.width * 0.04, c.height / 2 + fs * 0.04); t.needsUpdate = true;
  };
  return mesh;
}
// сніг: частинки падають детерміновано від t
function snow(n, box, size = 0.07) {
  const g = new THREE.BufferGeometry(); const p = new Float32Array(n * 3); const base = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { base[i * 3] = box[0] + rnd(i) * (box[1] - box[0]); base[i * 3 + 1] = rnd(i + 7) * (box[3] - box[2]); base[i * 3 + 2] = box[4] + rnd(i + 3) * (box[5] - box[4]); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const [dc, dg] = cv(32); const gr = dg.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); dg.fillStyle = gr; dg.fillRect(0, 0, 32, 32);
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dc), color: '#ffffff', size, transparent: true, opacity: 0.85, depthWrite: false }));
  pts.userData.update = (t) => {
    const H = box[3] - box[2];
    for (let i = 0; i < n; i++) {
      const y = base[i * 3 + 1] - t * (0.5 + 0.3 * rnd(i + 11));
      p[i * 3 + 1] = box[2] + (((y % H) + H) % H);
      p[i * 3] = base[i * 3] + Math.sin(t * 0.7 + i) * 0.25; p[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.5 + i * 1.3) * 0.2;
    }
    g.attributes.position.needsUpdate = true;
  };
  pts.frustumCulled = false;
  return pts;
}

// ---------- вагон ----------
const GREEN = '#23946a', CREAM = '#f1e6cf';
function sidePanel(x0, x1, num, seed) {
  // бік вагона: зелений низ, кремова смуга, вікна (світяться), номер
  const len = x1 - x0, H = 5.0, ppu = 96;
  const [c, g] = cv(Math.round(len * ppu), Math.round(H * ppu));
  const Y = (y) => c.height - (y + 0.7) * ppu; // y у світі → піксель
  g.fillStyle = GREEN; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = CREAM; g.fillRect(0, Y(1.45), c.width, (1.45 - 1.15) * ppu);
  g.fillStyle = '#1b7a56'; g.fillRect(0, Y(0.2), c.width, 0.12 * ppu);
  const [e, eg] = cv(c.width, c.height); eg.fillStyle = '#000'; eg.fillRect(0, 0, e.width, e.height);
  for (let wx = Math.ceil((x0 + 0.6) / 2.3) * 2.3; wx < x1 - 1.4; wx += 2.3) {
    if (wx > -1.6 && wx < 1.4) continue; // біля дверей
    const px = (wx - x0) * ppu;
    g.fillStyle = CREAM; W.roundRect(g, px - 6, Y(3.05) - 6, 1.6 * ppu + 12, 1.35 * ppu + 12, 18); g.fill();
    const lit = rnd(seed + wx) > 0.25;
    g.fillStyle = lit ? '#ffd890' : '#2a3048'; W.roundRect(g, px, Y(3.05), 1.6 * ppu, 1.35 * ppu, 14); g.fill();
    if (lit) {
      eg.fillStyle = '#ffcf80'; W.roundRect(eg, px, Y(3.05), 1.6 * ppu, 1.35 * ppu, 14); eg.fill();
      g.fillStyle = 'rgba(160,90,40,0.45)'; g.fillRect(px, Y(3.05), 0.35 * ppu, 1.35 * ppu); // штора
      eg.fillStyle = 'rgba(0,0,0,0.6)'; eg.fillRect(px, Y(3.05), 0.35 * ppu, 1.35 * ppu);
    }
  }
  if (num) { // номер вагона
    g.fillStyle = CREAM; g.font = `900 ${0.62 * ppu}px Montserrat, DejaVu Sans`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ВАГОН ' + num, (x1 - 2.2 - x0) * ppu, Y(0.75));
  }
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(0,0,0,${0.05 * rnd(seed + i)})`; g.fillRect(rnd(i + seed) * c.width, rnd(i * 3 + seed) * c.height, 3, 3); }
  const m = new THREE.MeshStandardMaterial({ map: W.tex(c), emissiveMap: W.tex(e), emissive: new THREE.Color('#ffc070'), emissiveIntensity: 1.6, roughness: 0.55, metalness: 0.1 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, H), m);
  mesh.position.set((x0 + x1) / 2, H / 2 - 0.7, -0.19); mesh.receiveShadow = true;
  return mesh;
}

function carriage(x0, x1, seed, num, door = null) {
  const g = new THREE.Group();
  const body = std(GREEN, { roughness: 0.6 });
  const D = [-3.4, -0.2];
  const pieces = door ? [[x0, door[0]], [door[1], x1]] : [[x0, x1]];
  for (const [a, b] of pieces) {
    const bx = new THREE.Mesh(new THREE.BoxGeometry(b - a, 5.0, D[1] - D[0]), body);
    bx.position.set((a + b) / 2, 1.8, (D[0] + D[1]) / 2); bx.castShadow = true; bx.receiveShadow = true; g.add(bx);
    const p = sidePanel(a, b, (b - a) > 5 ? num : null, seed + a); g.add(p);
  }
  if (door) {
    const [a, b] = door;
    const top = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.5, D[1] - D[0]), body); top.position.set((a + b) / 2, 4.05, (D[0] + D[1]) / 2); g.add(top);
    const top2 = sidePanel(a, b, null, seed + 99); top2.scale.y = 1; g.add(top2);
    top2.geometry = new THREE.PlaneGeometry(b - a, 0.5); top2.position.set((a + b) / 2, 4.05, -0.19);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.95, D[1] - D[0]), body); floor.position.set((a + b) / 2, -0.23, (D[0] + D[1]) / 2); g.add(floor);
    // тамбур: тепле світло, задня стінка, поручні
    const inner = std('#c9a77a', { roughness: 0.8 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(b - a + 1.2, 3.6, 0.1), inner); back.position.set((a + b) / 2, 2.05, -2.6); g.add(back);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(b - a + 1.2, 0.05, 2.4), std('#6a5a4a', { roughness: 0.9 })); fl.position.set((a + b) / 2, 0.25, -1.4); fl.receiveShadow = true; g.add(fl);
    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 2.4), inner); sw.position.set(s > 0 ? b + 0.05 : a - 0.05, 2.05, -1.4); g.add(sw);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 10), std('#d8d4cc', { metalness: 0.8, roughness: 0.25 }));
      rail.position.set(s > 0 ? b - 0.12 : a + 0.12, 1.5, -0.3); g.add(rail);
    }
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe0a8').multiplyScalar(4) }));
    lamp.position.set((a + b) / 2, 3.75, -1.4); g.add(lamp);
    const pl = new THREE.PointLight('#ffcf90', 3.5, 6, 1.6); pl.position.set((a + b) / 2, 3.1, -1.8); g.add(pl);
    // сходинка
    const step = new THREE.Mesh(new THREE.BoxGeometry(b - a - 0.1, 0.08, 0.5), std('#8a8a86', { metalness: 0.5, roughness: 0.4 })); step.position.set((a + b) / 2, 0.12, -0.05); g.add(step);
    // стулки дверей (розсувні): у відкритому стані сховані за стінками
    const leaves = [];
    for (const s of [-1, 1]) {
      const lf = new THREE.Group();
      const pane = rbox((b - a) / 2, 3.5, 0.08, std('#1f7a58', { roughness: 0.5 }), 0.03); pane.position.y = 2.0; lf.add(pane);
      const win = new THREE.Mesh(new THREE.PlaneGeometry((b - a) / 2 - 0.2, 1.1), new THREE.MeshStandardMaterial({ color: '#d8ecff', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false }));
      win.position.set(0, 2.9, 0.045); lf.add(win);
      lf.userData.closedX = (a + b) / 2 + s * (b - a) / 4; lf.userData.openX = lf.userData.closedX + s * (b - a) / 2;
      lf.position.set(lf.userData.openX, 0, -0.32); g.add(lf); leaves.push(lf);
    }
    g.userData.leaves = leaves; g.userData.doorPL = pl;
  }
  // дах і візки
  const roof = rbox(x1 - x0, 0.5, 3.4, std('#8a9096', { roughness: 0.6, metalness: 0.2 }), 0.22); roof.position.set((x0 + x1) / 2, 4.45, -1.8); g.add(roof);
  for (const bx of [x0 + 2.5, x1 - 2.5]) {
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 2.6), std('#2a2a30', { roughness: 0.7 })); bogie.position.set(bx, -0.95, -1.8); g.add(bogie);
    for (const dx of [-0.9, 0.9]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 18), std('#3a3a40', { metalness: 0.6, roughness: 0.4 })); wh.rotation.x = PI / 2; wh.position.set(bx + dx, -1.0, -0.15); g.add(wh); }
  }
  return g;
}

// ================= ЛОКАЦІЯ 1: перон уночі =================
export function buildStation(mk) {
  const scene = new THREE.Scene(); const R = {};
  scene.background = new THREE.Color('#141a34');
  scene.fog = new THREE.Fog('#1a2040', 38, 120);
  scene.add(skySphere(W.skyNightTex(), 150));
  // перон
  const conc = W.texMat(W.noiseTex('#8a8680', 0.16, 9000, 512), [24, 3], { rough: 0.9, bump: 0.03 });
  const plat = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 9), conc); plat.position.set(0, -0.6, 4.5); plat.receiveShadow = true; scene.add(plat);
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(110, 0.45), std('#e0b42a', { roughness: 0.7 })); tile.rotation.x = -PI / 2; tile.position.set(0, 0.006, 0.55); tile.receiveShadow = true; scene.add(tile);
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(110, 0.1), std('#f4efe6')); edge.rotation.x = -PI / 2; edge.position.set(0, 0.007, 0.12); scene.add(edge);
  // колії
  const bed = new THREE.Mesh(new THREE.BoxGeometry(110, 0.2, 14), std('#3a3530', { roughness: 1 })); bed.position.set(0, -1.6, -7); bed.receiveShadow = true; scene.add(bed);
  for (const z of [-1.0, -2.6, -8.0, -9.6]) { const r = new THREE.Mesh(new THREE.BoxGeometry(110, 0.12, 0.12), std('#9a9a9e', { metalness: 0.8, roughness: 0.3 })); r.position.set(0, -1.42, z); scene.add(r); }
  // потяг
  const train = new THREE.Group(); scene.add(train); R.train = train;
  const cars = [carriage(-31.4, -15.4, 3, '6'), carriage(-14.8, 1.8, 7, '7', [-0.65, 0.65]), carriage(2.4, 18.4, 11, '8'), carriage(19.0, 35.0, 13, '9')];
  cars.forEach((c) => train.add(c)); R.door = cars[1].userData;
  for (const x of [-15.1, 2.1, 18.7]) { const gang = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.6, 2.6), std('#2a2a30')); gang.position.set(x, 1.8, -1.8); train.add(gang); }
  // навіс: колони, дах, лампи
  const colM = std('#3a4a6a', { roughness: 0.5, metalness: 0.3 });
  for (let x = -40; x <= 40; x += 8) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 7.5, 14), colM); c.position.set(x, 3.75, 6.2); c.castShadow = true; scene.add(c);
    const lampBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.25), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2b0').multiplyScalar(3.2) }));
    lampBar.position.set(x + 4, 7.05, 3.2); scene.add(lampBar);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(100, 0.35, 10.5), std('#2c3550', { roughness: 0.8 })); roof.position.set(0, 7.45, 3.2); roof.castShadow = true; scene.add(roof);
  const roofEdge = new THREE.Mesh(new THREE.BoxGeometry(100, 0.6, 0.15), std('#e0b42a')); roofEdge.position.set(0, 7.3, 8.45); scene.add(roofEdge);
  // лавки, урни
  for (const x of [-20, -4.5, 12, 28]) { const b = W.bench(); b.position.set(x, 0, 7.2); b.rotation.y = PI; b.scale.setScalar(1.0); scene.add(b); }
  for (const x of [-12, 7.5, 21]) { const u = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 1.0, 16), std('#2f5fa8', { roughness: 0.5 })); u.position.set(x, 0.5, 7.1); u.castShadow = true; scene.add(u); }
  // годинник (подвійний, цифровий) і табло
  const clock = new THREE.Group(); clock.position.set(4.2, 5.6, 3.4); scene.add(clock); R.clock = clock;
  const [cc, cg] = cv(512, 224); const ctex = W.tex(cc); ctex.wrapS = ctex.wrapT = THREE.ClampToEdgeWrapping;
  clock.add(rbox(2.5, 1.15, 0.7, std('#1c2236', { roughness: 0.4, metalness: 0.3 }), 0.12));
  for (const [rx, rz, ry] of [[0, 0.36, 0], [0, -0.36, PI], [1.26, 0, PI / 2], [-1.26, 0, -PI / 2]]) {
    const w = Math.abs(rx) > 0 ? 0.62 : 2.2;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.92), new THREE.MeshBasicMaterial({ map: ctex, color: new THREE.Color(1, 1, 1).multiplyScalar(1.6) }));
    face.position.set(rx, 0, rz); face.rotation.y = ry; clock.add(face);
    if (Math.abs(rx) > 0) face.visible = false;
  }
  for (const s of [-1, 1]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), colM); rod.position.set(s * 0.9, 1.2, 0); clock.add(rod); }
  clock.userData.draw = (hh, mm) => {
    cg.fillStyle = '#0c0e18'; cg.fillRect(0, 0, 512, 224);
    cg.fillStyle = '#ffb040'; cg.font = '900 170px Montserrat, DejaVu Sans'; cg.textAlign = 'center'; cg.textBaseline = 'middle';
    cg.fillText(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 256, 120); ctexNeeds();
  };
  const ctexNeeds = () => (ctex.needsUpdate = true);
  clock.userData.draw(23, 46);
  // табло відправлення
  const board = new THREE.Group(); board.position.set(-8.5, 5.3, 3.0); board.rotation.y = PI / 2; scene.add(board); R.board = board;
  board.add(rbox(3.8, 2.7, 0.35, std('#1c2236', { roughness: 0.4, metalness: 0.3 }), 0.1));
  const [bc, bg] = cv(1024, 690); const btex = W.tex(bc); btex.wrapS = btex.wrapT = THREE.ClampToEdgeWrapping;
  const bface = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.42), new THREE.MeshBasicMaterial({ map: btex, color: new THREE.Color(1, 1, 1).multiplyScalar(1.5) }));
  bface.position.z = 0.18; board.add(bface);
  board.userData.draw = (hi = 0) => {
    bg.fillStyle = '#0c0e18'; bg.fillRect(0, 0, 1024, 690);
    bg.fillStyle = '#2f5fa8'; bg.fillRect(0, 0, 1024, 110);
    bg.fillStyle = '#faf6ee'; bg.font = '900 72px Montserrat, DejaVu Sans'; bg.textAlign = 'center'; bg.textBaseline = 'middle';
    bg.fillText('ВІДПРАВЛЕННЯ', 512, 58);
    const rows = [['23:12', 'Сосновий'], ['23:31', 'Річковий'], ['23:47', 'Кінцева']];
    bg.textAlign = 'left';
    rows.forEach(([tm, st], i) => {
      const y = 205 + i * 175;
      if (i === 2) { bg.fillStyle = `rgba(255,176,64,${0.18 + 0.35 * hi})`; bg.fillRect(0, y - 75, 1024, 150); }
      bg.fillStyle = i === 2 ? '#ffb040' : '#c8c4c0'; bg.font = '900 104px Montserrat, DejaVu Sans';
      bg.fillText(tm, 30, y); bg.font = '900 84px Montserrat, DejaVu Sans'; bg.fillText(st, 380, y);
    });
    btex.needsUpdate = true;
  };
  board.userData.draw();
  for (const s of [-1, 1]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), colM); rod.position.set(s * 1.5, 2.0, 0); board.add(rod); }
  // вихід зі сходів у дальньому кінці
  const stair = new THREE.Group(); stair.position.set(30, 0, 5.5); scene.add(stair);
  const sw = std('#3a4a6a', { roughness: 0.6 });
  add(stair, new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 0.3), sw), 0, 1.8, 1.6);
  add(stair, new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 0.3), sw), 0, 1.8, -1.6);
  add(stair, new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 3.5), sw), 0, 3.6, 0);
  const exit = label('ВИХІД', { w: 2.2, h: 0.6, col: '#faf6ee', bg: '#23946a', glow: 1.6 }); exit.rotation.y = -PI / 2; exit.position.set(-3.02, 3.0, 0); stair.add(exit);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.2), new THREE.MeshBasicMaterial({ color: '#0a0c14' })); hole.rotation.y = -PI / 2; hole.position.set(-2.95, 1.6, 0); stair.add(hole);
  // огорожа й місто за пероном
  for (let x = -50; x < 50; x += 1.2) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), colM); f.position.set(x, 0.7, 8.9); scene.add(f); }
  const fr = new THREE.Mesh(new THREE.BoxGeometry(100, 0.08, 0.08), colM); fr.position.set(0, 1.35, 8.9); scene.add(fr);
  for (let i = 0; i < 9; i++) {
    const h = 14 + rnd(i) * 16, w = 8 + rnd(i + 3) * 6;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), new THREE.MeshStandardMaterial({ map: W.tex(W.facadeTex(['#5a4a6a', '#4a5a7a', '#6a5048'][i % 3], 0.45), [w / 9, h / 18]), emissiveMap: W.tex(W.facadeTex('#000000', 0.45), [w / 9, h / 18]), emissive: '#ffb860', emissiveIntensity: 0.0, roughness: 0.9 }));
    b.position.set(-55 + i * 13, h / 2 - 2, 26 + rnd(i + 5) * 8); scene.add(b);
  }
  for (let i = 0; i < 8; i++) {
    const h = 10 + rnd(i + 20) * 14, w = 9 + rnd(i + 23) * 6;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), new THREE.MeshStandardMaterial({ map: W.tex(W.facadeTex(['#4a4060', '#3a4a6a'][i % 2], 0.4), [w / 9, h / 18]), roughness: 0.9 }));
    b.position.set(-50 + i * 14, h / 2 - 2, -26 - rnd(i + 25) * 6); scene.add(b);
  }
  // світло: тепле від ламп навісу (ключ із тінню), холодне небо, підсвічування з боку камери
  const key = keyLight('#ffd8a8', 2.4, [8, 14, 12], [0, 0, 1], 16); scene.add(key); scene.add(key.target); R.key = key;
  const hemi = new THREE.HemisphereLight('#4a5a90', '#2a2018', 1.0 * PI); scene.add(hemi); R.hemi = hemi;
  scene.add(new THREE.AmbientLight('#ffffff', 0.12 * PI));
  const moon = new THREE.DirectionalLight('#8fa6e8', 0.9); moon.position.set(-10, 12, -14); scene.add(moon);
  R.lamps = [];
  for (const x of [-8, 0, 8, 16]) { const l = new THREE.PointLight('#ffd0a0', 14, 14, 1.6); l.position.set(x + 4, 6.6, 3.2); scene.add(l); R.lamps.push(l); }
  R.snow = snow(1400, [-30, 34, 0, 12, -6, 16], 0.09); scene.add(R.snow);
  // персонажі
  R.prov = mk('providnytsia'); scene.add(R.prov);
  R.pas = mk('pasazhyr'); scene.add(R.pas);
  R.pasCups = mk('pasazhyrCups'); scene.add(R.pasCups); R.pasCups.visible = false;
  R.label = label;
  return { scene, R };
}

// ================= ЛОКАЦІЯ 2: графік руху (пояснення) =================
export function buildGraph() {
  const scene = new THREE.Scene(); const R = {};
  scene.background = new THREE.Color('#141c3a');
  { // небо-градієнт
    const [c, g] = cv(512, 512); const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#0e1430'); gr.addColorStop(0.6, '#1e2a5a'); gr.addColorStop(1, '#3a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    scene.add(skySphere(c, 120));
  }
  // підлога-«креслення»
  const [fc, fg] = cv(1024); fg.fillStyle = '#1f2a55'; fg.fillRect(0, 0, 1024, 1024);
  fg.strokeStyle = 'rgba(160,190,255,0.18)'; fg.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 64) { fg.beginPath(); fg.moveTo(i, 0); fg.lineTo(i, 1024); fg.stroke(); fg.beginPath(); fg.moveTo(0, i); fg.lineTo(1024, i); fg.stroke(); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: W.tex(fc, [10, 10]), roughness: 0.9 }));
  floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
  // колія
  const track = new THREE.Group(); scene.add(track);
  for (const z of [-0.35, 0.35]) { const r = new THREE.Mesh(new THREE.BoxGeometry(28, 0.1, 0.08), std('#c8ccd4', { metalness: 0.8, roughness: 0.3 })); r.position.set(0, 0.16, z); track.add(r); }
  for (let x = -14; x <= 14; x += 0.6) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 1.1), std('#6e3820', { roughness: 0.9 })); s.position.set(x, 0.06, 0); s.receiveShadow = true; track.add(s); }
  // станції
  const ST = [[-12, 'Вокзал'], [-4, 'Сосновий'], [4, 'Річковий'], [12, 'Кінцева']];
  R.stations = ST.map(([x, name]) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    add(g, rbox(2.6, 0.45, 1.2, std('#8a8680', { roughness: 0.8 }), 0.05), 0, 0.22, 1.35);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), std('#3a4a6a')); post.position.set(0, 1.25, 1.8); g.add(post);
    const l = label(name, { w: 2.2, h: 0.5, bg: '#2f5fa8', col: '#faf6ee', glow: 1.3 }); l.position.set(0, 2.2, 1.8); g.add(l);
    return g;
  });
  // смуга розкладу: перегони (сірі) + запас (зелений)
  const bar = new THREE.Group(); bar.position.set(0, 4.2, -1.2); scene.add(bar); R.bar = bar;
  R.segs = []; R.bufs = [];
  for (let i = 0; i < 3; i++) {
    const x0 = ST[i][0], x1 = ST[i + 1][0], bw = 0.9;
    const s = rbox(x1 - x0 - bw - 0.1, 0.7, 0.5, std('#8a8fa8', { roughness: 0.6 }), 0.08); s.position.set((x0 + x1 - bw) / 2 - 0.05, 0, 0); bar.add(s); R.segs.push(s);
    const bm = std('#2fd08a', { roughness: 0.4, emissive: new THREE.Color('#1fa06a'), emissiveIntensity: 0.0 });
    const b = rbox(bw, 0.7, 0.5, bm, 0.08); b.position.set(x1 - bw / 2, 0, 0); bar.add(b); R.bufs.push(b);
    b.userData.mat = bm; b.userData.x = x1 - bw / 2; b.userData.w = bw;
  }
  for (const [x] of ST) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.06), std('#faf6ee')); tk.position.set(x, 0, 0.3); bar.add(tk); }
  R.lblBuf = label('запас', { w: 2.2, h: 0.75, col: '#2fd08a', glow: 1.6 }); R.lblBuf.position.set(-4.45, 1.0, 0.3); bar.add(R.lblBuf);
  R.lblSched = label('розклад 23:47', { w: 4.2, h: 0.7, col: '#faf6ee', glow: 1.3 }); R.lblSched.position.set(-8.0, 0.95, 0.3); bar.add(R.lblSched);
  R.lblPct = label('≈ 3 %', { w: 3.8, h: 1.5, col: '#2fd08a', glow: 1.8 }); R.lblPct.position.set(-3.6, 2.5, 0); bar.add(R.lblPct);
  R.lblMin = label('кілька хвилин на нагін', { w: 3.4, h: 0.5, col: '#faf6ee', glow: 1.2 }); R.lblMin.position.set(-4.6, -0.8, 0.3); bar.add(R.lblMin);
  // іграшковий потяг
  const toy = new THREE.Group(); scene.add(toy); R.toy = toy;
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Group(); c.position.x = -i * 1.7; toy.add(c);
    add(c, rbox(1.55, 0.8, 0.9, std(GREEN, { roughness: 0.5 }), 0.12), 0, 0.72, 0);
    add(c, rbox(1.57, 0.12, 0.92, std(CREAM), 0.03), 0, 0.68, 0);
    for (const s of [-1, 1]) for (const wx of [-0.4, 0.05, 0.5]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd890').multiplyScalar(1.8) })); w.position.set(wx, 0.92, s * 0.46); w.rotation.y = s > 0 ? 0 : PI; c.add(w); }
    for (const wx of [-0.5, 0.5]) for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14), std('#2a2a30')); wh.rotation.x = PI / 2; wh.position.set(wx, 0.3, s * 0.4); c.add(wh); }
  }
  // секундомір
  const sw = new THREE.Group(); sw.position.set(-8, 2.0, 2.0); scene.add(sw); R.stopwatch = sw;
  sw.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.25, 40), std('#d8b04a', { metalness: 0.6, roughness: 0.3 })));
  sw.children[0].rotation.x = PI / 2;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.78, 40), std('#faf6ee')); dial.position.z = 0.13; sw.add(dial);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.25, 12), std('#d8b04a', { metalness: 0.6, roughness: 0.3 })); knob.position.y = 1.0; sw.add(knob);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.03), INKM); hand.geometry.translate(0, 0.28, 0); hand.position.z = 0.16; sw.add(hand); sw.userData.hand = hand;
  const swl = label('−10 с', { w: 1.6, h: 0.5, col: '#d8403a', font: 900, glow: 1 }); swl.position.set(0, -0.25, 0.15); sw.add(swl);
  // банка «йому» з крихтами запасу
  const jar = new THREE.Group(); jar.position.set(2.0, 0, 3.0); scene.add(jar); R.jar = jar;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.2, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.28, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = 1.1; jar.add(glass);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.06, 8, 32), std('#d8b04a', { metalness: 0.6, roughness: 0.3 })); rim.rotation.x = PI / 2; rim.position.y = 2.2; jar.add(rim);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 32), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.4 })); base.position.y = 0.04; jar.add(base);
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 1, 32), std('#2fd08a', { roughness: 0.5, emissive: new THREE.Color('#1fa06a'), emissiveIntensity: 0.3 }));
  fill.geometry.translate(0, 0.5, 0); fill.position.y = 0.08; fill.scale.y = 0.001; jar.add(fill); R.jarFill = fill;
  R.jarLbl = label('йому', { w: 1.5, h: 0.5, bg: '#faf6ee', col: '#9c2f4a', glow: 1.0 }); R.jarLbl.position.set(0, 1.0, 1.02); jar.add(R.jarLbl);
  R.cnt = label('', { w: 3.0, h: 0.75, col: '#faf6ee', glow: 1.5 }); R.cnt.position.set(0, 3.2, 0.5); jar.add(R.cnt);
  R.cnt2 = label('', { w: 3.0, h: 0.95, col: '#2fd08a', glow: 1.8 }); R.cnt2.position.set(0, 4.2, 0.5); jar.add(R.cnt2);
  // крихти
  R.crumbs = [];
  for (let i = 0; i < 40; i++) { const c = rbox(0.22, 0.22, 0.22, std('#2fd08a', { emissive: new THREE.Color('#1fa06a'), emissiveIntensity: 0.5 }), 0.04); c.visible = false; scene.add(c); R.crumbs.push(c); }
  // світло
  const key = keyLight('#fff0dc', 2.6, [-6, 14, 12], [0, 0, 0], 16); scene.add(key); scene.add(key.target);
  scene.add(new THREE.HemisphereLight('#8aa0e0', '#2a2a40', 1.1 * PI));
  scene.add(new THREE.AmbientLight('#ffffff', 0.2 * PI));
  return { scene, R };
}
