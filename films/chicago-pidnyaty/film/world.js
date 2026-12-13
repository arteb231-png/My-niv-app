// Локації «Чикаго підняли на домкратах». Одиниця = 1 H (голова), персонаж ≈ 3 H, поверх ≈ 3,6 H.
import * as THREE from 'three';
import * as T from './tex.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const TM = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...o });
const IRON = M('#4a4a52', { roughness: 0.45, metalness: 0.5 });
const WOOD = M('#8a5a32');
const DARKW = M('#5a3a22');

function mesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos); m.rotation.set(...rot);
  m.castShadow = shadow; m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (p, w, h, d, mat, pos, rot, sh) => mesh(p, new THREE.BoxGeometry(w, h, d), mat, pos, rot, sh);

function lights(scene, L) {
  const PI = Math.PI;
  const key = new THREE.DirectionalLight(L.key[0], L.key[1] * PI / 2.2);
  key.position.set(...L.key[2]); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.02; key.shadow.bias = -0.0005;
  const s = L.shadow || 26;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 160 });
  scene.add(key); scene.add(key.target);
  const hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2] * PI / 2.2); scene.add(hemi);
  const amb = new THREE.AmbientLight('#ffffff', L.amb * PI / 2.2); scene.add(amb);
  scene.userData.key = key; scene.userData.hemi = hemi; scene.userData.amb = amb;
  scene.userData.keyOff = new THREE.Vector3(...L.key[2]);
  return key;
}
export function aim(scene, x, z, light) { // перенести тіньову камеру на ділянку
  const k = scene.userData.key;
  k.target.position.set(x, 0, z); k.position.set(x, 0, z).add(scene.userData.keyOff);
  if (light) { k.color.set(light[0]); k.intensity = light[1] * Math.PI / 2.2; scene.userData.hemi.color.set(light[2]); scene.userData.hemi.intensity = light[3] * Math.PI / 2.2; scene.background.set(light[4]); if (scene.fog) scene.fog.color.set(light[4]); }
}

export function lamp(parent, pos, power = 8) {
  const g = new THREE.Group(); g.position.set(...pos); parent.add(g);
  mesh(g, new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff0c0' }), [0, 0, 0], [0, 0, 0], false);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.radial('rgba(255,210,140,0.85)', 'rgba(255,160,60,0)'), blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(1.8, 1.8, 1); g.add(glow);
  const l = new THREE.PointLight('#ffc070', power, 14, 1.6); g.add(l);
  return g;
}

// ---------- будинок ----------
export function building(parent, o) {
  const g = new THREE.Group(); g.position.set(...o.pos); parent.add(g);
  const body = new THREE.Group(); g.add(body); // піднімається
  const front = TM(T.facade({ w: o.w, h: o.h, cols: o.cols, rows: o.rows, base: o.base, wood: o.wood, shop: o.shop, sign: o.sign, lit: o.lit, trim: o.trim, door: o.door, doorC: o.doorC }));
  const side = TM(o.wood ? T.planks(o.base, 10, false, [1, o.h / 4]) : T.bricks(o.base, [o.d / 3.2, o.h / 3.2], 0.1));
  const roof = M('#3a3430');
  mesh(body, new THREE.BoxGeometry(o.w, o.h, o.d), [side, side, roof, roof, front, side], [0, o.h / 2, 0]);
  box(body, o.w + 0.5, 0.4, o.d + 0.5, M(o.trim || '#d8c8a8'), [0, o.h + 0.2, 0]); // карниз
  if (o.gable) { // двосхилий дах
    const sh = new THREE.Shape(); sh.moveTo(-o.w / 2 - 0.3, 0); sh.lineTo(o.w / 2 + 0.3, 0); sh.lineTo(0, o.w * 0.35); sh.closePath();
    mesh(body, new THREE.ExtrudeGeometry(sh, { depth: o.d, bevelEnabled: false }), M(o.roofC || '#6a4a3a'), [0, o.h + 0.4, -o.d / 2]);
  }
  if (o.chimney) box(body, 0.9, 2.2, 0.9, T.bricks ? TM(T.bricks('#8a4a32', [0.4, 0.8])) : roof, [o.w * 0.28, o.h + 1.4, -o.d * 0.2]);
  g.userData = { body, o };
  return g;
}

// ---------- домкрати (інстансами): основа, гвинт, ковпак, важіль ----------
export function jackField(parent, pts) {
  const n = pts.length;
  const base = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.45, 0.6), DARKW, n);
  const screw = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 10), IRON, n);
  const cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 12), IRON, n);
  const bar = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 6), IRON, n);
  for (const m of [base, screw, cap, bar]) { m.castShadow = true; m.receiveShadow = true; parent.add(m); }
  const d = new THREE.Object3D();
  function update(top, rot = 0) { // top — висота низу будинку
    pts.forEach((p, i) => {
      d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
      d.position.set(p[0], 0.225, p[1]); d.updateMatrix(); base.setMatrixAt(i, d.matrix);
      const h = Math.max(0.05, top - 0.45 - 0.18);
      d.position.set(p[0], 0.45 + h / 2, p[1]); d.scale.set(1, h, 1); d.updateMatrix(); screw.setMatrixAt(i, d.matrix);
      d.scale.set(1, 1, 1); d.position.set(p[0], top - 0.09, p[1]); d.updateMatrix(); cap.setMatrixAt(i, d.matrix);
      d.position.set(p[0], top - 0.35, p[1]); d.rotation.set(0, rot + i * 0.7, Math.PI / 2); d.updateMatrix(); bar.setMatrixAt(i, d.matrix);
    });
    for (const m of [base, screw, cap, bar]) m.instanceMatrix.needsUpdate = true;
  }
  update(0.9);
  return { update, count: n };
}
function gridPts(x0, x1, z0, z1, nx, nz) { const p = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) p.push([x0 + (x1 - x0) * (nx > 1 ? i / (nx - 1) : 0.5), z0 + (z1 - z0) * (nz > 1 ? j / (nz - 1) : 0.5)]); return p; }

function cribbing(parent, x, z, w, d) { // клітка з брусів під будинком
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const beams = [];
  for (let k = 0; k < 8; k++) {
    const b = box(g, k % 2 ? 0.35 : w, 0.35, k % 2 ? d : 0.35, WOOD, [0, 0.18 + k * 0.35, 0]);
    beams.push(b);
  }
  return g;
}

function rowBehind(parent, x0, x1, z, seed = 1) { // тло: ряд будинків
  const bases = ['#9a4a32', '#8a5a3a', '#a86a48', '#7a4a3a', '#b08a6a'];
  let x = x0, k = seed;
  while (x < x1) {
    const w = 6 + (k * 3) % 4, h = 8 + (k * 5) % 7;
    building(parent, { pos: [x + w / 2, 0, z], w, h, d: 6, cols: Math.round(w / 2.2), rows: Math.round(h / 3.6), base: bases[k % 5], wood: k % 3 === 0, lit: 0.15, gable: k % 3 === 0, chimney: k % 2 === 0 });
    x += w + 0.4; k++;
  }
}

// ---------- місто: усі вуличні ділянки ----------
export const AREA = { site: 0, mud: 70, raised: 140, hotel: -70, block: 210, stair: 290 };
export function city() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a8c0d8');
  scene.fog = new THREE.Fog('#a8c0d8', 60, 150);
  lights(scene, { key: ['#fff2dc', 2.6, [-14, 22, 16]], hemi: ['#dce8f4', '#7a6446', 1.1], amb: 0.25, shadow: 30 });
  const ground = mesh(scene, new THREE.PlaneGeometry(520, 140), TM(T.mud([90, 24]), { roughness: 0.55 }), [110, 0, 0], [-Math.PI / 2, 0, 0], false);
  ground.receiveShadow = true;
  const W = { scene };

  // --- ділянка «site»: цегляний будинок на домкратах ---
  {
    const X = AREA.site;
    const b = building(scene, { pos: [X, 0.9, -8], w: 12, h: 14.4, d: 8, cols: 5, rows: 4, base: '#a8503a', lit: 0.1, trim: '#e6d8bc' });
    const pts = [...gridPts(X - 5.4, X + 5.4, -3.6, -3.6, 9, 1), ...gridPts(X - 5.4, X + 5.4, -12.4, -4.6, 5, 3)];
    W.site = { b, jacks: jackField(scene, pts) };
    rowBehind(scene, X - 40, X - 7, -18, 2); rowBehind(scene, X + 7, X + 40, -18, 5);
    // помости й колоди на передньому плані
    for (let k = 0; k < 6; k++) box(scene, 4, 0.3, 0.4, WOOD, [X - 9 + k * 0.4, 0.15 + k * 0.3, 4 + k * 0.1], [0, 0.2, 0]);
    box(scene, 0.4, 0.4, 5, WOOD, [X + 9, 0.2, 2]); box(scene, 0.4, 0.4, 5, WOOD, [X + 9.5, 0.6, 2.3]);
    W.siteLamp = lamp(scene, [X + 7.2, 4.6, -3], 0);
    box(scene, 0.15, 4.6, 0.15, IRON, [X + 7.2, 2.3, -3]);
  }
  // --- «hotel»: готель «Тремонт» ---
  {
    const X = AREA.hotel;
    const b = building(scene, { pos: [X, 0.9, -8], w: 18, h: 18, d: 10, cols: 7, rows: 5, base: '#c8b48e', lit: 0.35, trim: '#f1e6cf', sign: 'ГОТЕЛЬ «ТРЕМОНТ»' });
    W.hotel = { b, jacks: jackField(scene, gridPts(X - 8.5, X + 8.5, -2.6, -2.6, 13, 1)) };
    rowBehind(scene, X - 40, X - 10, -18, 7); rowBehind(scene, X + 10, X + 35, -18, 3);
  }
  // --- «mud»: болото, дерев'яні будинки, віз ---
  {
    const X = AREA.mud;
    const bases = ['#9a6a42', '#8a5a3a', '#a87a52', '#7a5232'];
    for (let k = 0; k < 7; k++) {
      building(scene, { pos: [X - 18 + k * 6.2, 0, -7], w: 5.6, h: 7.2, d: 6, cols: 2, rows: 2, base: bases[k % 4], wood: true, gable: true, lit: 0.1, trim: '#c8b48e' });
      building(scene, { pos: [X - 15 + k * 6.2, 0, 13], w: 5.6, h: 7.2, d: 6, cols: 2, rows: 2, base: bases[(k + 2) % 4], wood: true, gable: true, lit: 0.1, trim: '#c8b48e' });
    }
    for (let k = 0; k < 14; k++) box(scene, 2.6, 0.12, 2.2, WOOD, [X - 20 + k * 2.75, 0.3, -2.9], [0, 0, ((k * 7) % 5 - 2) * 0.04]); // дощаний тротуар
    const pud = new THREE.MeshStandardMaterial({ color: '#6a7a80', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.85 });
    W.puddles = [];
    for (const [x, z, r] of [[-6, 2, 2.6], [3, 5, 3.2], [9, 0.5, 1.8], [-1, 8, 2.2], [14, 6, 2.8], [-12, 6, 2]]) { const p = mesh(scene, new THREE.CircleGeometry(r, 32), pud, [X + x, 0.03, z], [-Math.PI / 2, 0, 0], false); p.scale.y = 0.6; W.puddles.push(p); }
    const cart = new THREE.Group(); cart.position.set(X + 4, -0.5, 3.5); cart.rotation.set(0, -0.3, 0.12); scene.add(cart);
    box(cart, 5, 0.3, 2.4, WOOD, [0, 1.6, 0]); box(cart, 5, 0.9, 0.15, WOOD, [0, 2.2, 1.15]); box(cart, 5, 0.9, 0.15, WOOD, [0, 2.2, -1.15]);
    for (let k = 0; k < 3; k++) mesh(cart, new THREE.CylinderGeometry(0.45, 0.45, 0.9, 16), M('#c89a5a'), [-1.2 + k * 1.1, 2.4, 0], [Math.PI / 2, 0, 0]);
    for (const [x, z] of [[-1.6, 1.3], [1.6, 1.3], [-1.6, -1.3], [1.6, -1.3]]) {
      const wh = new THREE.Group(); wh.position.set(x, 1.1, z); cart.add(wh);
      mesh(wh, new THREE.TorusGeometry(1, 0.1, 8, 24), DARKW);
      for (let s = 0; s < 6; s++) box(wh, 0.08, 1.9, 0.08, DARKW, [0, 0, 0], [0, 0, s * Math.PI / 6]);
    }
    W.cart = cart;
    W.cholera = mesh(scene, new THREE.PlaneGeometry(2.2, 2.75), TM(T.poster('ХОЛЕРА!', 'бережіться', { size: 80 })), [X + 1.2, 3.4, -3.98]);
  }
  // --- «raised»: нова вулиця вгорі, будинок у ямі ---
  {
    const X = AREA.raised;
    for (let k = 0; k < 5; k++) building(scene, { pos: [X - 16 + k * 8, 0, -9], w: 7.6, h: 10.8, d: 8, cols: 3, rows: 3, base: ['#9a4a32', '#a86a48', '#8a5a3a', '#b0603e', '#7a4a3a'][k], lit: 0.15, trim: '#e6d8bc' });
    const deck = M('#9a6a3a');
    box(scene, 46, 0.4, 12, TM(T.planks('#9a6a3a', 30, true, [6, 1])), [X, 2.7, 5]); // нова вулиця-настил
    box(scene, 46, 2.7, 0.5, TM(T.planks('#7a4a26', 6, false, [8, 1])), [X, 1.35, -1.25]); // підпірна стінка
    for (let k = 0; k < 12; k++) box(scene, 0.12, 1.2, 0.12, DARKW, [X - 22 + k * 4, 3.5, -0.8]); // поручні
    box(scene, 46, 0.12, 0.12, DARKW, [X, 4.05, -0.8]);
    W.raisedDeck = deck;
  }
  // --- «block»: квартал крамниць, що піднімається разом ---
  {
    const X = AREA.block;
    const shops = [['ХЛІБ', '#c8a060'], ['КАПЕЛЮХИ', '#7a5a8a'], ['ЧАЙ · КАВА', '#3a7a6a'], ['ГАЛАНТЕРЕЯ', '#a85a4a'], ['АПТЕКА', '#4a6a9a']];
    const g = new THREE.Group(); g.position.set(X, 0.9, -8); scene.add(g);
    W.block = { g, ramps: [] };
    shops.forEach(([s, c], k) => building(g, { pos: [-15.6 + k * 7.8, 0, 0], w: 7.6, h: 10.8, d: 8, cols: 3, rows: 3, base: ['#a8503a', '#b0805a', '#9a4a32', '#c8a07a', '#8a4a3a'][k], shop: c, sign: s, lit: 0.45, trim: '#f1e6cf' }));
    for (const x of [-12, 0, 12]) { const l = new THREE.PointLight('#ffc070', 25, 16, 1.6); l.position.set(x, -0.6, 0); g.add(l); }
    W.block.jacks = jackField(scene, [...gridPts(X - 19, X + 19, -3.6, -3.6, 22, 1), ...gridPts(X - 19, X + 19, -12, -5, 26, 5)]);
    for (let k = 0; k < 5; k++) { // тимчасові сходи-пандуси до дверей
      const r = new THREE.Group(); r.position.set(X - 15.6 + k * 7.8 + 2.2, 0, -3.6); scene.add(r);
      const plank = box(r, 1.6, 0.15, 1, WOOD, [0, 0, 0.5]); plank.geometry.translate(0, 0, 0);
      W.block.ramps.push(r);
    }
    rowBehind(scene, X - 45, X - 21, -18, 4); rowBehind(scene, X + 21, X + 45, -18, 6);
  }
  // --- «stair»: кожен піднявся, коли зміг ---
  {
    const X = AREA.stair;
    const lv = [0, 2.7, 2.7, 0.9, 0, 1.8, 2.7, 2.7];
    W.stair = { lv, x0: X - 28, bw: 8 };
    W.stair.jacks = jackField(scene, gridPts(X - 31.4, X - 24.6, -3.8, -3.8, 5, 1));
    lv.forEach((y, k) => {
      const x = X - 28 + k * 8;
      const bb = building(scene, { pos: [x, y, -8], w: 7.8, h: 10.8 + (k % 3) * 3.6, d: 8, cols: 3, rows: 3 + (k % 3), base: ['#a8503a', '#c8a07a', '#9a4a32', '#b0805a', '#7a4a3a', '#a86a48', '#8a5a3a', '#c8b48e'][k], lit: 0.3, trim: '#f1e6cf', shop: k % 2 ? ['#3a7a6a', '#a85a4a', '#4a6a9a', '#c8a060'][k % 4] : null, sign: k % 2 ? ['ШВЕЦЬ', 'КРАМНИЦЯ', 'ПОШТА', 'ПЕКАРНЯ'][(k >> 1) % 4] : null });
      if (k === 0) W.stair.b0 = bb;
      if (y > 0) { for (const dx of [-3.4, 0, 3.4]) box(scene, 0.5, y, 0.5, DARKW, [x + dx, y / 2, -2.5]); box(scene, 8, y, 7.6, M('#4a3a2a'), [x, y / 2 - 0.02, -8]); } // опори й цоколь
      box(scene, 8, 0.3, 3.4, TM(T.planks('#a07040', 8, true, [2, 1])), [x, y + 0.15, -2.3]); // тротуар перед будинком
      if (k > 0 && lv[k - 1] !== y) { // сходинки між рівнями
        const a = lv[k - 1], n = Math.round(Math.abs(y - a) / 0.45), up = y > a;
        for (let s = 0; s < n; s++) box(scene, 0.45, 0.45 * (s + 1), 3.4, TM(T.planks('#8a5a32', 4, true)), [x - 4 + (up ? -0.25 - (n - 1 - s) * 0.45 + n * 0.45 / 2 : 0.25 + s * 0.45 - n * 0.45 / 2) , Math.min(a, y) + 0.45 * (s + 1) / 2, -2.3]);
      }
    });
    rowBehind(scene, X - 60, X - 33, -18, 1); rowBehind(scene, X + 33, X + 60, -18, 8);
    for (let k = 0; k < 6; k++) lamp(scene, [X - 30 + k * 12, 6, 1.2], 6);
  }
  return W;
}

// ---------- міська рада ----------
export function council() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a2418');
  lights(scene, { key: ['#ffdcaa', 2.2, [-6, 12, 10]], hemi: ['#ffe6c6', '#4a3020', 0.9], amb: 0.22, shadow: 14 });
  mesh(scene, new THREE.PlaneGeometry(40, 30), TM(T.planks('#6a4a30', 10, false, [5, 4])), [0, 0, 0], [-Math.PI / 2, 0, 0], false);
  mesh(scene, new THREE.PlaneGeometry(40, 16), TM(T.panel('#5a3420', [8, 3])), [0, 8, -6]);
  box(scene, 40, 0.5, 0.4, M('#3a2214'), [0, 3.2, -5.7]);
  const board = new THREE.Group(); board.position.set(-3.2, 0, -4.2); board.rotation.y = 0.12; scene.add(board);
  for (const s of [-1, 1]) box(board, 0.2, 6.4, 0.2, DARKW, [s * 3.2, 3.2, 0], [0.08, 0, 0]);
  const bp = T.blueprint();
  mesh(board, new THREE.PlaneGeometry(6.4, 4.0), TM(bp, { roughness: 0.7 }), [0, 4.2, 0.15]);
  box(board, 6.8, 0.2, 0.3, DARKW, [0, 2.1, 0.1]);
  const table = new THREE.Group(); table.position.set(4.6, 0, -0.5); scene.add(table);
  box(table, 7, 0.3, 2.4, M('#7a4a26'), [0, 2.0, 0]); box(table, 7, 1.85, 2.2, M('#5a3420'), [0, 0.92, 0]);
  box(table, 7.04, 0.1, 2.44, M('#2e6a5a'), [0, 2.2, 0]); // сукно
  mesh(scene, new THREE.PlaneGeometry(2.6, 3.4), TM(T.sign('ЧИКАГО\nРАДА', { w: 512, h: 640, size: 90 })), [7.5, 6.6, -5.75]);
  for (const x of [-9, 11]) lamp(scene, [x, 6, -5.2], 10);
  return { scene, bp, table };
}

// ---------- зала готелю ----------
export function hotelRoom() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2a1810');
  lights(scene, { key: ['#ffd8a0', 2.0, [-5, 12, 9]], hemi: ['#ffe0bc', '#5a3020', 0.9], amb: 0.22, shadow: 14 });
  mesh(scene, new THREE.PlaneGeometry(40, 30), TM(T.planks('#7a4a32', 12, false, [5, 4])), [0, 0, 0], [-Math.PI / 2, 0, 0], false);
  const wall = new THREE.Group(); scene.add(wall);
  const wp = TM(T.wallpaper('#7a2e30', '#6a2428', [8, 3]));
  // стіна з вікном: чотири частини навколо отвору x∈[-3,3], y∈[2.6,8]
  box(wall, 14, 16, 0.3, wp, [-10, 8, -6]); box(wall, 14, 16, 0.3, wp, [10, 8, -6]);
  box(wall, 6, 2.6, 0.3, wp, [0, 1.3, -6]); box(wall, 6, 8, 0.3, wp, [0, 12, -6]);
  const frame = M('#f1e6cf');
  box(wall, 6.4, 0.3, 0.5, frame, [0, 2.6, -5.9]); box(wall, 6.4, 0.3, 0.5, frame, [0, 8, -5.9]);
  for (const x of [-3.1, 0, 3.1]) box(wall, 0.25, 5.4, 0.4, frame, [x, 5.3, -5.9]);
  box(wall, 6, 0.18, 0.3, frame, [0, 5.3, -5.9]);
  box(wall, 40, 0.8, 0.4, M('#4a2418'), [0, 0.4, -5.8]);
  // вид з вікна: вуличний фасад, що «їде» вниз
  const view = new THREE.Group(); view.position.set(0, 0, -14); scene.add(view);
  const vm = TM(T.facade({ w: 24, h: 22, cols: 8, rows: 6, base: '#9a4a32', lit: 0.2 }), { emissive: '#ffffff', emissiveIntensity: 0.0 });
  mesh(view, new THREE.PlaneGeometry(24, 22), vm, [0, 11, 0], [0, 0, 0], false);
  mesh(view, new THREE.PlaneGeometry(30, 30), M('#9ab8d8', { emissive: '#9ab8d8', emissiveIntensity: 0.6 }), [0, 30, -0.5], [0, 0, 0], false);
  mesh(view, new THREE.PlaneGeometry(30, 12), TM(T.mud([6, 2])), [0, -6, 0.2], [0, 0, 0], false);
  const vl = new THREE.PointLight('#dce8f4', 30, 20, 1.5); vl.position.set(0, 6, -8); scene.add(vl);
  // столи
  const tables = [];
  for (const [x, z] of [[-3.4, -0.4], [3.6, 0.4]]) {
    const t = new THREE.Group(); t.position.set(x, 0, z); scene.add(t); tables.push(t);
    mesh(t, new THREE.CylinderGeometry(1.9, 1.9, 0.12, 40), M('#faf6ee'), [0, 2.05, 0]);
    mesh(t, new THREE.CylinderGeometry(1.95, 2.3, 1.9, 40, 1, true), M('#f1e6cf', { side: THREE.DoubleSide }), [0, 1.05, 0]);
    const pot = mesh(t, new THREE.SphereGeometry(0.32, 20, 14), M('#faf6ee', { roughness: 0.3 }), [0.6, 2.4, -0.5]); pot.scale.y = 0.85;
    mesh(t, new THREE.CylinderGeometry(0.05, 0.08, 0.4, 8), M('#faf6ee'), [0.98, 2.46, -0.5], [0, 0, -1.0]);
  }
  const chand = new THREE.Group(); chand.position.set(0, 11.5, -1); scene.add(chand);
  mesh(chand, new THREE.CylinderGeometry(0.03, 0.03, 3, 6), IRON, [0, 1.5, 0]);
  mesh(chand, new THREE.TorusGeometry(1.2, 0.07, 8, 32), M('#d8b04a', { metalness: 0.5, roughness: 0.3 }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; lamp(chand, [Math.cos(a) * 1.2, 0.3, Math.sin(a) * 1.2], 3); }
  return { scene, view, chand, tables };
}
