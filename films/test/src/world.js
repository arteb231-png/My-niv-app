// Кухня: «прожита» локація з трьома шарами глибини (§3.1).
// Палітра локації: охра + шавлія + теплий дуб (герой — біла футболка, сині джинси, червоні кеди).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng, OUT } from './tex.js';

const R = rng(7);
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.75, ...o });
const rbox = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));

function mesh(geo, mat, x, y, z, parent, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.recv ?? true;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  if (opts.rx) m.rotation.x = opts.rx;
  parent.add(m);
  return m;
}

// ---------- текстури ----------
const woodTex = (base = '#9a6a3f', rep = [1, 1], seed = 3) => canvasTex(512, 512, (c, w, h) => {
  const r = rng(seed);
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    c.strokeStyle = `rgba(60,30,10,${0.08 + r() * 0.12})`; c.lineWidth = 1 + r() * 2;
    c.beginPath(); const y = r() * h; c.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.02 + i) * 4 + (r() - 0.5) * 3);
    c.stroke();
  }
  for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(70,35,12,0.35)'; c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 6, 3 + r() * 3, 0, 0, 7); c.fill(); }
}, { repeat: rep });

const planks = canvasTex(1024, 1024, (c, w, h) => {
  const r = rng(11);
  const n = 8;
  for (let i = 0; i < n; i++) {
    let y = 0;
    while (y < h) {
      const len = 180 + r() * 380;
      const t = 0.85 + r() * 0.25;
      c.fillStyle = `rgb(${Math.round(140 * t)},${Math.round(92 * t)},${Math.round(56 * t)})`;
      c.fillRect(i * w / n, y, w / n, len);
      for (let k = 0; k < 6; k++) { c.strokeStyle = `rgba(60,30,10,${0.1 + r() * 0.1})`; c.beginPath(); const x = i * w / n + 8 + r() * (w / n - 16); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 8, y + len); c.stroke(); }
      c.fillStyle = 'rgba(40,20,8,0.7)'; c.fillRect(i * w / n, y, w / n, 3);
      y += len;
    }
    c.fillStyle = 'rgba(40,20,8,0.8)'; c.fillRect(i * w / n, 0, 3, h);
  }
  // потертості
  for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,230,200,${r() * 0.06})`; c.beginPath(); c.ellipse(r() * w, r() * h, 20 + r() * 60, 6 + r() * 20, r() * 3, 0, 7); c.fill(); }
}, { repeat: [3, 3] });

const wallpaper = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#b98238'; c.fillRect(0, 0, w, h);
  // вертикальні смуги + дрібні ромби-квіточки
  for (let x = 0; x < w; x += 64) { c.fillStyle = 'rgba(150,95,30,0.18)'; c.fillRect(x, 0, 22, h); }
  for (let y = 16; y < h; y += 64) for (let x = 43; x < w; x += 64) {
    c.fillStyle = '#f0d9a0'; c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 7, y); c.lineTo(x, y + 9); c.lineTo(x - 7, y); c.fill();
    c.fillStyle = '#b5552f'; c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill();
  }
  // патьоки й плями «з історією»
  const r = rng(5);
  for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(90,50,10,${r() * 0.07})`; c.beginPath(); c.ellipse(r() * w, r() * h, 10 + r() * 40, 10 + r() * 40, 0, 0, 7); c.fill(); }
}, { repeat: [6, 2.2] });

const wainscot = canvasTex(512, 256, (c, w, h) => {
  c.fillStyle = '#6f8f6c'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 42) { c.fillStyle = 'rgba(30,50,30,0.45)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,230,0.12)'; c.fillRect(x + 3, 0, 3, h); }
  const r = rng(9);
  for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(40,30,10,${r() * 0.12})`; c.fillRect(r() * w, r() * h, 2 + r() * 20, 1 + r() * 3); }
}, { repeat: [5, 1] });

const tiles = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, w, h);
  const r = rng(13);
  const tw = 64, th = 32;
  for (let row = 0; row < h / th; row++) for (let col = -1; col < w / tw + 1; col++) {
    const x = col * tw + (row % 2) * tw / 2, y = row * th;
    const teal = r() < 0.18;
    c.fillStyle = teal ? '#3f8f8a' : `rgb(${226 + r() * 18},${214 + r() * 14},${186 + r() * 14})`;
    c.fillRect(x + 2, y + 2, tw - 4, th - 4);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 4, y + 4, tw * 0.5, 3);
  }
}, { repeat: [4, 1.5] });

function cityTex() {
  return canvasTex(1024, 640, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3b3f7a'); g.addColorStop(0.45, '#8a5a8f'); g.addColorStop(0.75, '#f08a5a'); g.addColorStop(1, '#ffc07a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = rng(21);
    // хмари
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,190,170,0.35)'; c.beginPath(); c.ellipse(r() * w, 80 + r() * 160, 80 + r() * 90, 14 + r() * 10, 0, 0, 7); c.fill(); }
    // два ряди будинків: дальній силуетом, ближній з вікнами
    for (const [base, col, win] of [[h * 0.55, '#4b3d6b', 0.25], [h * 0.42, '#2e2a48', 0.55]]) {
      let x = -20;
      while (x < w) {
        const bw = 60 + r() * 110, bh = base * (0.5 + r() * 0.9);
        c.fillStyle = col; c.fillRect(x, h - bh, bw, bh);
        for (let wy = h - bh + 14; wy < h - 10; wy += 22) for (let wx = x + 10; wx < x + bw - 12; wx += 18) {
          if (r() < win) { c.fillStyle = r() < 0.7 ? '#ffd27a' : '#ffefb0'; c.fillRect(wx, wy, 9, 12); }
        }
        x += bw + 4;
      }
    }
  });
}

// ---------- кухня ----------
export function buildKitchen(scene) {
  const g = new THREE.Group(); scene.add(g);
  const life = []; // функції (t) → оживлення

  // підлога, стіни, стеля
  mesh(new THREE.PlaneGeometry(10, 10), std({ map: planks, roughness: 0.55 }), 0, 0, 0, g, { rx: -Math.PI / 2, cast: false });
  const BZ = -2.7;
  // шпалери навколо віконного отвору (x −1.75…−0.55, y 1.0…2.1)
  const wp = (x0, x1, y0, y1) => { const t = wallpaper.clone(); t.repeat.set((x1 - x0) * 6 / 7, (y1 - y0) * 2.2 / 1.8); t.offset.set(x0 * 6 / 7, y0 * 2.2 / 1.8); t.needsUpdate = true; mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), std({ map: t }), (x0 + x1) / 2, (y0 + y1) / 2, BZ, g, { cast: false }); };
  wp(-3.5, -1.75, 0.9, 2.75); wp(-0.55, 3.5, 0.9, 2.75); wp(-1.75, -0.55, 2.1, 2.75); wp(-1.75, -0.55, 0.9, 1.0);
  mesh(new THREE.PlaneGeometry(7, 0.9), std({ map: wainscot, roughness: 0.6 }), 0, 0.45, BZ + 0.01, g, { cast: false });
  mesh(rbox(7, 0.05, 0.04), std({ color: '#e3d3ad' }), 0, 0.92, BZ + 0.02, g); // карниз-рейка
  mesh(rbox(7, 0.1, 0.03), std({ color: '#4c3a28' }), 0, 0.05, BZ + 0.02, g);  // плінтус
  mesh(new THREE.PlaneGeometry(10, 10), std({ color: '#e8dcc2', roughness: 0.9 }), 0, 2.75, 0, g, { rx: Math.PI / 2, cast: false });
  mesh(new THREE.PlaneGeometry(6, 2.75), std({ map: wallpaper.clone() }), -2.4, 1.375, 0, g, { ry: Math.PI / 2, cast: false });

  // вікно з видом на місто в сутінках
  const wx = -1.15, wy = 1.55;
  const city = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: cityTex(), color: new THREE.Color(1.15, 1.15, 1.15) }));
  city.position.set(wx, wy + 0.1, BZ - 0.35); g.add(city);
  // отвір у стіні: рамка
  const frameMat = std({ color: '#d9c7a0', roughness: 0.5 });
  mesh(rbox(1.3, 0.08, 0.12), frameMat, wx, wy - 0.56, BZ + 0.03, g);
  mesh(rbox(1.3, 0.08, 0.12), frameMat, wx, wy + 0.56, BZ + 0.03, g);
  mesh(rbox(0.08, 1.2, 0.12), frameMat, wx - 0.61, wy, BZ + 0.03, g);
  mesh(rbox(0.08, 1.2, 0.12), frameMat, wx + 0.61, wy, BZ + 0.03, g);
  mesh(rbox(0.04, 1.1, 0.05), frameMat, wx, wy, BZ + 0.03, g);
  mesh(rbox(1.2, 0.04, 0.05), frameMat, wx, wy + 0.1, BZ + 0.03, g);
  mesh(rbox(1.45, 0.05, 0.28), std({ color: '#cdb487' }), wx, wy - 0.6, BZ + 0.1, g); // підвіконня
  // фіранки зі смужками, гойдаються
  const curtainTex = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#b8553a'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 40) { c.fillStyle = '#e8c58a'; c.fillRect(x, 0, 10, h); } for (let x = 20; x < w; x += 40) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x, 0, 12, h); } });
  for (const s of [-1, 1]) {
    const cur = mesh(new THREE.PlaneGeometry(0.34, 1.3, 1, 1), std({ map: curtainTex, side: THREE.DoubleSide, roughness: 0.95 }), wx + s * 0.74, wy - 0.02, BZ + 0.12, g);
    const base = cur.rotation.z;
    life.push((t) => { cur.rotation.z = base + Math.sin(t * 1.3 + s) * 0.015; });
  }
  // підвіконня: вазон і банка
  addPlant(g, wx - 0.4, wy - 0.575, BZ + 0.12, 0.22, life);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.13, 20), std({ color: '#b7d7c9', roughness: 0.15, transparent: true, opacity: 0.75 }), wx + 0.35, wy - 0.51, BZ + 0.12, g);

  // ---- кухонна стінка праворуч: нижні шафки, стільниця, фартух, верхні шафки ----
  const cabMat = std({ color: '#5f8569', roughness: 0.55 });
  const knobMat = std({ color: '#d8b46a', metalness: 1, roughness: 0.2 });
  const topMat = std({ map: woodTex('#a8743f', [2, 0.4], 4), roughness: 0.45 });
  const X0 = -0.25, X1 = 2.6;
  for (let x = X0; x < X1 - 0.1; x += 0.6) {
    mesh(rbox(0.58, 0.82, 0.56, 0.02), cabMat, x + 0.3, 0.45, BZ + 0.3, g);
    mesh(rbox(0.5, 0.7, 0.02, 0.01), std({ color: '#6c9476', roughness: 0.5 }), x + 0.3, 0.46, BZ + 0.59, g);
    mesh(new THREE.SphereGeometry(0.017, 12, 10), knobMat, x + 0.48, 0.7, BZ + 0.61, g);
  }
  mesh(rbox(X1 - X0 + 0.05, 0.05, 0.64), topMat, (X0 + X1) / 2, 0.885, BZ + 0.32, g);
  const tileWall = mesh(new THREE.PlaneGeometry(X1 - X0, 0.62), std({ map: tiles, roughness: 0.25 }), (X0 + X1) / 2, 1.22, BZ + 0.012, g, { cast: false });
  for (let x = 0.62; x < X1 - 0.1; x += 0.6) {
    mesh(rbox(0.58, 0.68, 0.34, 0.02), cabMat, x + 0.3, 1.92, BZ + 0.17, g);
    mesh(new THREE.SphereGeometry(0.016, 12, 10), knobMat, x + 0.5, 1.66, BZ + 0.35, g);
  }
  // LED-смуга під шафками (HDR)
  mesh(new THREE.BoxGeometry(X1 - 0.62, 0.012, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 5.6, 3.8) }), (0.62 + X1) / 2, 1.575, BZ + 0.28, g, { cast: false });
  // рейлінг із черпаком і лопаткою
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.2, 10), knobMat, 1.2, 1.42, BZ + 0.05, g, { rz: Math.PI / 2 });
  [[0.8, '#7a5a3a'], [1.0, '#c9c9c9'], [1.25, '#c9c9c9'], [1.5, '#3a3a3a']].forEach(([x, col], i) => {
    const u = mesh(new THREE.BoxGeometry(0.02, 0.26, 0.01), std({ color: col, metalness: col === '#c9c9c9' ? 1 : 0, roughness: 0.25 }), x, 1.28, BZ + 0.06, g);
    mesh(new THREE.SphereGeometry(0.035, 14, 10), std({ color: col, metalness: col === '#c9c9c9' ? 1 : 0, roughness: 0.25 }), x, 1.15, BZ + 0.06, g);
    life.push((t) => { u.rotation.z = Math.sin(t * 2 + i) * 0.02; });
  });
  // речі на стільниці
  const kettle = mesh(new THREE.SphereGeometry(0.11, 24, 18), std({ color: '#d84a32', roughness: 0.2, metalness: 0.1 }), 1.55, 1.0, BZ + 0.3, g);
  kettle.scale.y = 0.9;
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), knobMat, 1.55, 1.12, BZ + 0.3, g, { rz: Math.PI / 2 });
  mesh(rbox(0.36, 0.025, 0.24, 0.008), std({ map: woodTex('#c08a55', [1, 1], 8) }), 0.75, 0.922, BZ + 0.35, g); // дошка
  for (let i = 0; i < 5; i++) {
    const cols = ['#e8b04a', '#7aa05a', '#c85a3a', '#e8e0c8', '#5a7fa0'];
    mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14 + (i % 2) * 0.04, 16), std({ color: cols[i], roughness: 0.3 }), 1.95 + i * 0.11, 0.98 + (i % 2) * 0.02, BZ + 0.12, g);
    mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 16), knobMat, 1.95 + i * 0.11, 1.065 + (i % 2) * 0.04, BZ + 0.12, g);
  }
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 18), std({ color: '#f4efe4', roughness: 0.9 }), 0.15, 1.03, BZ + 0.18, g); // рушник паперовий
  mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.26, 12), std({ color: '#5c7a2a', roughness: 0.2, transparent: true, opacity: 0.85 }), 0.35, 1.04, BZ + 0.15, g); // олія

  // відкрита полиця над стільницею ліворуч від шафок — банки, книжки, таймер
  const shelfMat = std({ map: woodTex('#8a5a32', [1, 0.2], 6) });
  mesh(rbox(0.9, 0.035, 0.24), shelfMat, -0.0, 1.62, BZ + 0.12, g);
  mesh(rbox(0.9, 0.035, 0.24), shelfMat, -0.0, 2.05, BZ + 0.12, g);
  scatterShelf(g, -0.42, 0.42, 1.64, BZ + 0.12, 17);
  scatterShelf(g, -0.42, 0.42, 2.07, BZ + 0.12, 23, true);

  // рамки й календар на стіні ліворуч від вікна
  addFrame(g, -2.05, 1.75, BZ + 0.02, 0.32, 0.4, '#f2c14e', 1);
  addFrame(g, -2.0, 1.28, BZ + 0.02, 0.24, 0.18, '#6aa0c8', 2);
  addCalendar(g, 0.34, 1.3, BZ + 0.02);

  // настінний годинник з секундною стрілкою (життя)
  const clock = new THREE.Group(); clock.position.set(-2.25, 2.12, BZ + 0.02); g.add(clock);
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 32), std({ color: '#2f5a5a' }), 0, 0, 0, clock, { rx: Math.PI / 2 });
  mesh(new THREE.CircleGeometry(0.135, 32), std({ color: '#f3ead4' }), 0, 0, 0.022, clock);
  const sec = mesh(new THREE.BoxGeometry(0.004, 0.12, 0.003), std({ color: '#c0392b' }), 0, 0, 0.026, clock); sec.geometry.translate(0, 0.05, 0);
  const hr = mesh(new THREE.BoxGeometry(0.01, 0.07, 0.003), std({ color: OUT }), 0, 0, 0.025, clock); hr.geometry.translate(0, 0.03, 0); hr.rotation.z = -2.2;
  life.push((t) => { sec.rotation.z = -Math.floor(t) * Math.PI / 30 - 0.6; });

  // ---- острів (передній шар для камери) ----
  const island = new THREE.Group(); g.add(island);
  const IZ = -1.22;
  mesh(rbox(1.5, 0.84, 0.58, 0.02), std({ map: woodTex('#7f5432', [1.5, 1], 12), roughness: 0.6 }), 0.05, 0.43, IZ, island);
  for (let i = 0; i < 3; i++) mesh(rbox(0.44, 0.66, 0.02, 0.01), std({ color: '#8c5e38', roughness: 0.55 }), -0.45 + i * 0.5, 0.44, IZ + 0.3, island);
  for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.16, 0.018, 0.02), knobMat, -0.45 + i * 0.5, 0.7, IZ + 0.32, island);
  mesh(rbox(1.62, 0.055, 0.7, 0.012), std({ map: woodTex('#b88350', [1.4, 0.6], 14), roughness: 0.42 }), 0.05, 0.875, IZ, island);
  // речі на острові
  const breadBoard = mesh(rbox(0.32, 0.022, 0.2, 0.006), std({ map: woodTex('#c4925e', [1, 1], 15) }), -0.5, 0.914, IZ + 0.05, island, { ry: 0.25 });
  const loaf = mesh(new THREE.CapsuleGeometry(0.06, 0.14, 6, 14), std({ color: '#c98a45', roughness: 0.8 }), -0.5, 0.97, IZ + 0.05, island, { rz: Math.PI / 2, ry: 0.25 });
  mesh(new THREE.BoxGeometry(0.16, 0.01, 0.025), std({ color: '#cfd3d6', metalness: 1, roughness: 0.15 }), -0.38, 0.93, IZ + 0.14, island, { ry: -0.4 });
  // кружка з ложкою і парою (передній край, ближче до камери)
  const mug = new THREE.Group(); mug.position.set(-0.6, 0.905, IZ + 0.27); island.add(mug);
  mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 20), std({ color: '#2f7d78', roughness: 0.3 }), 0, 0.05, 0, mug);
  mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 16), std({ color: '#2f7d78', roughness: 0.3 }), -0.05, 0.055, 0, mug, { ry: Math.PI / 2 });
  mesh(new THREE.BoxGeometry(0.006, 0.12, 0.006), std({ color: '#d8d8d8', metalness: 1, roughness: 0.2 }), 0.015, 0.09, 0, mug, { rz: -0.3 });
  // фруктова миска праворуч
  const bowl = new THREE.Group(); bowl.position.set(0.58, 0.905, IZ + 0.15); island.add(bowl);
  mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std({ color: '#e7d6b0', side: THREE.DoubleSide }), 0, 0.12, 0, bowl, { rx: 0 });
  [['#d63a2a', 0.04, 0.12, 0.02], ['#e8a33a', -0.05, 0.13, -0.02], ['#9ac24a', 0.0, 0.15, -0.05], ['#d63a2a', -0.02, 0.17, 0.04]].forEach(([c, x, y, z]) => mesh(new THREE.SphereGeometry(0.045, 16, 12), std({ color: c, roughness: 0.35 }), x, y - 0.02, z, bowl));
  // сіль, перець, книжка рецептів, масло
  mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.09, 12), std({ color: '#f1ede4' }), 0.42, 0.945, IZ - 0.18, island);
  mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.09, 12), std({ color: '#3a2a20' }), 0.47, 0.945, IZ - 0.16, island);
  mesh(rbox(0.2, 0.03, 0.26, 0.004), std({ color: '#b84a3a' }), 0.32, 0.918, IZ + 0.18, island, { ry: -0.35 });
  mesh(rbox(0.12, 0.04, 0.08, 0.01), std({ color: '#f4e7b8' }), -0.25, 0.925, IZ + 0.2, island);
  // рослина на краю острова праворуч-попереду (передній шар)
  addPlant(island, 0.78, 0.905, IZ + 0.25, 0.32, life);

  // ---- лампа над островом ----
  const lamp = new THREE.Group(); lamp.position.set(-0.05, 2.12, IZ - 0.05); g.add(lamp);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 6), std({ color: '#222' }), 0, 0.33, 0, lamp, { cast: false });
  mesh(new THREE.ConeGeometry(0.2, 0.18, 32, 1, true), std({ color: '#2f6f6a', side: THREE.DoubleSide, roughness: 0.4 }), 0, 0.0, 0, lamp, { cast: false });
  mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(12, 9, 6) }), 0, -0.07, 0, lamp, { cast: false });
  life.push((t) => { lamp.rotation.z = Math.sin(t * 0.9) * 0.012; });

  // пил у світлі лампи (життя)
  const dustN = 260, dr = rng(31);
  const dpos = new Float32Array(dustN * 3), dseed = [];
  for (let i = 0; i < dustN; i++) dseed.push([dr() * 1.6 - 0.8, dr() * 1.1 + 0.95, dr() * 1.0 - 1.7, dr() * 6.28, 0.3 + dr() * 0.5]);
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ color: new THREE.Color(1.1, 0.95, 0.7), size: 0.0035, transparent: true, opacity: 0.55, depthWrite: false }));
  g.add(dust);
  life.push((t) => {
    for (let i = 0; i < dustN; i++) {
      const [x, y, z, ph, sp] = dseed[i];
      dpos[i * 3] = x + Math.sin(t * sp + ph) * 0.05;
      dpos[i * 3 + 1] = y + Math.sin(t * sp * 0.7 + ph * 2) * 0.04;
      dpos[i * 3 + 2] = z + Math.cos(t * sp * 0.5 + ph) * 0.05;
    }
    dgeo.attributes.position.needsUpdate = true;
  });

  return { group: g, life, mugPos: new THREE.Vector3(-0.6, 1.02, IZ + 0.27), islandTop: 0.903, IZ };
}

function addPlant(parent, x, y, z, s, life) {
  const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p);
  mesh(new THREE.CylinderGeometry(0.07 * s / 0.22, 0.05 * s / 0.22, 0.12 * s / 0.22, 18), std({ color: '#c0663a', roughness: 0.8 }), 0, 0.06 * s / 0.22, 0, p);
  const r = rng(Math.round(x * 100 + 77));
  const leafMat = std({ color: '#4f8a3a', roughness: 0.6, side: THREE.DoubleSide });
  const leaves = [];
  for (let i = 0; i < 9; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.05 * s / 0.22, 10, 8), leafMat);
    leaf.scale.set(0.45, 1.6, 0.18);
    const a = (i / 9) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.04 * s / 0.22, (0.17 + r() * 0.08) * s / 0.22, Math.sin(a) * 0.04 * s / 0.22);
    leaf.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    leaf.castShadow = true; p.add(leaf); leaves.push([leaf, leaf.rotation.x, r() * 6]);
  }
  life.push((t) => leaves.forEach(([l, rx, ph]) => { l.rotation.x = rx + Math.sin(t * 1.4 + ph) * 0.03; }));
}

function scatterShelf(g, x0, x1, y, z, seed, books) {
  const r = rng(seed);
  let x = x0;
  while (x < x1) {
    if (books && r() < 0.55) {
      const w = 0.025 + r() * 0.02, h = 0.15 + r() * 0.08;
      const cols = ['#b5452f', '#2f5f7a', '#d9a03a', '#5a7a3a', '#6a3a5a', '#e0d2b0'];
      const b = mesh(rbox(w, h, 0.15, 0.003), std({ color: cols[Math.floor(r() * cols.length)] }), x + w / 2, y + h / 2 + 0.01, z, g, { rz: r() < 0.15 ? 0.2 : 0 });
      x += w + 0.004;
    } else {
      const rad = 0.03 + r() * 0.025, h = 0.08 + r() * 0.08;
      const cols = ['#e7b54a', '#c8573a', '#f0e6cc', '#8fb06a', '#7a4a2a'];
      mesh(new THREE.CylinderGeometry(rad, rad, h, 16), std({ color: cols[Math.floor(r() * cols.length)], roughness: 0.35 }), x + rad, y + h / 2 + 0.01, z, g, { ry: r() });
      mesh(new THREE.CylinderGeometry(rad * 1.03, rad * 1.03, 0.018, 16), std({ color: '#d8b46a', metalness: 1, roughness: 0.25 }), x + rad, y + h + 0.018, z, g);
      x += rad * 2 + 0.015;
    }
  }
}

function addFrame(g, x, y, z, w, h, color, seed) {
  mesh(rbox(w + 0.05, h + 0.05, 0.025, 0.005), std({ color: '#5a3a22' }), x, y, z, g);
  const art = canvasTex(256, 256, (c, W, H) => {
    const r = rng(seed * 9);
    c.fillStyle = '#f3e7cc'; c.fillRect(0, 0, W, H);
    c.fillStyle = color; c.beginPath(); c.arc(W * 0.6, H * 0.35, W * 0.18, 0, 7); c.fill();
    c.fillStyle = '#4f7a4a'; c.beginPath(); c.moveTo(0, H); c.lineTo(W * 0.3, H * 0.5); c.lineTo(W * 0.6, H * 0.8); c.lineTo(W * 0.8, H * 0.55); c.lineTo(W, H); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4);
  });
  mesh(new THREE.PlaneGeometry(w, h), std({ map: art }), x, y, z + 0.014, g, { cast: false });
}

function addCalendar(g, x, y, z) {
  const t = canvasTex(256, 320, (c, W, H) => {
    c.fillStyle = '#f6efdf'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#c0392b'; c.fillRect(0, 0, W, 70);
    c.fillStyle = '#fff'; c.font = 'bold 44px "Inter Display Black", sans-serif'; c.textAlign = 'center'; c.fillText('ГРУДЕНЬ', W / 2, 52);
    c.fillStyle = OUT; c.font = 'bold 22px sans-serif';
    for (let i = 0; i < 31; i++) c.fillText(String(i + 1), 26 + (i % 7) * 34, 108 + Math.floor(i / 7) * 42);
    c.strokeStyle = '#c0392b'; c.lineWidth = 4; c.beginPath(); c.arc(26 + 3 * 34, 108 + 0 * 42 - 8, 17, 0, 7); c.stroke();
  });
  mesh(new THREE.PlaneGeometry(0.22, 0.275), std({ map: t }), x, y, z, g, { cast: false, rz: 0.04 });
}
