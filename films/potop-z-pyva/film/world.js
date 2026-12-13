// Локації фільму «Потоп із пива». Одиниця = 1 H (діаметр голови персонажа), персонаж ≈ 3 H.
import * as THREE from 'three';
import * as T from './tex.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const TM = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...o });
export const BEER = () => new THREE.MeshStandardMaterial({ color: '#d08a1e', roughness: 0.18, metalness: 0.05, emissive: '#4a2200', emissiveIntensity: 0.6, transparent: true, opacity: 0.93, side: THREE.DoubleSide });
export const FOAM = () => M('#fff2d8', { roughness: 0.6, emissive: '#2a2010', emissiveIntensity: 0.3 });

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
  const s = L.shadow || 22;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 140 });
  scene.add(key); scene.add(key.target);
  const hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2] * PI / 2.2); scene.add(hemi);
  const amb = new THREE.AmbientLight('#ffffff', L.amb * PI / 2.2); scene.add(amb);
  scene.userData.key = key; scene.userData.hemi = hemi; scene.userData.amb = amb;
  scene.userData.base = { key: key.intensity, hemi: hemi.intensity };
  return key;
}

function practical(parent, pos, color = '#ffb35a', power = 40, dist = 26) { // видиме джерело світла
  const g = new THREE.Group(); g.position.set(...pos); parent.add(g);
  mesh(g, new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff0c0' }), [0, 0, 0], [0, 0, 0], false);
  const cage = M('#2a2420', { roughness: 0.5, metalness: 0.4 });
  box(g, 0.75, 0.08, 0.75, cage, [0, 0.45, 0]); box(g, 0.75, 0.08, 0.75, cage, [0, -0.45, 0]);
  for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) box(g, 0.05, 0.9, 0.05, cage, [x, 0, z]);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.radial('rgba(255,210,140,0.9)', 'rgba(255,160,60,0)'), blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(2.6, 2.6, 1); g.add(glow);
  const l = new THREE.PointLight(color, power, dist, 1.6); g.add(l);
  g.userData.light = l; g.userData.glow = glow;
  return g;
}

export function candle(parent, pos, h = 0.5, withLight = false) {
  const g = new THREE.Group(); g.position.set(...pos); parent.add(g);
  mesh(g, new THREE.CylinderGeometry(0.07, 0.08, h, 12), M('#f4ead2'), [0, h / 2, 0]);
  const flame = mesh(g, new THREE.ConeGeometry(0.05, 0.16, 10), new THREE.MeshBasicMaterial({ color: '#ffd88a' }), [0, h + 0.1, 0], [0, 0, 0], false);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.radial('rgba(255,200,120,0.85)', 'rgba(255,140,40,0)'), blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(0.7, 0.7, 1); glow.position.y = h + 0.1; g.add(glow);
  if (withLight) { const l = new THREE.PointLight('#ffb060', 6, 8, 1.8); l.position.y = h + 0.2; g.add(l); g.userData.light = l; }
  g.userData.flame = flame; g.userData.glow = glow;
  return g;
}

function clock(parent, pos, r = 1.3) {
  const g = new THREE.Group(); g.position.set(...pos); parent.add(g);
  mesh(g, new THREE.CircleGeometry(r, 48), TM(T.clockFace(), { roughness: 0.6 }), [0, 0, 0.02]);
  mesh(g, new THREE.TorusGeometry(r, 0.12, 10, 48), M('#d8b04a', { roughness: 0.3, metalness: 0.5 }), [0, 0, 0.05]);
  const ink = M('#2a1d17');
  const mk = (len, w) => { const p = new THREE.Group(); p.position.z = 0.08; g.add(p); box(p, w, len, 0.04, ink, [0, len / 2 - 0.08, 0]); return p; };
  g.userData.hour = mk(r * 0.5, 0.13); g.userData.min = mk(r * 0.78, 0.08);
  g.userData.set = (hours) => { g.userData.hour.rotation.z = -hours / 12 * Math.PI * 2; g.userData.min.rotation.z = -(hours % 1) * Math.PI * 2; };
  return g;
}

function barrel(parent, pos, mat, hoop) {
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.48, 0), new THREE.Vector2(0.56, 0.35), new THREE.Vector2(0.6, 0.7), new THREE.Vector2(0.56, 1.05), new THREE.Vector2(0.48, 1.4), new THREE.Vector2(0, 1.4)];
  const b = mesh(parent, new THREE.LatheGeometry(pts, 24), mat, pos);
  for (const y of [0.25, 1.15]) mesh(b, new THREE.TorusGeometry(0.56, 0.04, 6, 24), hoop, [0, y, 0], [Math.PI / 2, 0, 0]);
  return b;
}

// ---------- чан і його вибух ----------
export function vat(parent, pos, r, h, stavesMat, hoopMat) {
  const g = new THREE.Group(); g.position.set(...pos); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  mesh(body, new THREE.CylinderGeometry(r, r * 1.04, h, 64, 1, true), stavesMat, [0, h / 2, 0]);
  mesh(body, new THREE.ConeGeometry(r * 1.03, 1.2, 64), M('#5a3418'), [0, h + 0.6, 0]);
  const hoops = [];
  const n = Math.round(h / 1.7);
  for (let i = 0; i < n; i++) {
    const y = 0.7 + i * (h - 1.2) / (n - 1);
    const rr = r * (1.04 - 0.04 * y / h) + 0.05;
    hoops.push(mesh(body, new THREE.TorusGeometry(rr, 0.13, 8, 96), hoopMat, [0, y, 0], [Math.PI / 2, 0, 0]));
  }
  g.userData = { body, hoops, r, h };
  return g;
}

export function makeBurst(parent, v, stavesMat, beerMat, foamMat, hoopMat, seed = 1) {
  const { r, h } = v.userData; const base = v.position.clone();
  const rows = 4, cols = 22;
  const geo = new THREE.BoxGeometry(2 * Math.PI * r / cols * 0.95, h / rows * 0.95, 0.35);
  const inst = new THREE.InstancedMesh(geo, stavesMat, rows * cols); inst.castShadow = true; parent.add(inst);
  const parts = [];
  let s = seed * 9301;
  const rr = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = j / cols * Math.PI * 2;
    const p = new THREE.Vector3(Math.sin(a) * r, h / rows * (i + 0.5), Math.cos(a) * r).add(base);
    const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const vel = out.multiplyScalar(6 + rr() * 10 * (1 - i / rows * 0.5)).add(new THREE.Vector3(0, 3 + rr() * 8, 0));
    parts.push({ p, vel, a, rot: new THREE.Vector3(rr() * 6 - 3, rr() * 4 - 2, rr() * 6 - 3) });
  }
  const sprayN = 280;
  const sgeo = new THREE.SphereGeometry(0.28, 10, 8);
  const spray = new THREE.InstancedMesh(sgeo, beerMat, sprayN); parent.add(spray);
  const foam = new THREE.InstancedMesh(sgeo, foamMat, 90); parent.add(foam);
  const drops = [];
  for (let k = 0; k < sprayN + 90; k++) {
    const a = rr() * Math.PI * 2, y = rr() * h * 0.8;
    drops.push({ p: new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r).add(base), vel: new THREE.Vector3(Math.sin(a) * (6 + rr() * 14), 4 + rr() * 12, Math.cos(a) * (6 + rr() * 14)), s: 0.6 + rr() * 1.6 });
  }
  const surge = mesh(parent, new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), beerMat, [base.x, 0, base.z], [0, 0, 0], false);
  const ring = mesh(parent, new THREE.TorusGeometry(1, 0.25, 10, 96), foamMat, [base.x, 0.2, base.z], [Math.PI / 2, 0, 0], false);
  const fallHoops = v.userData.hoops.map((hp) => { const m = mesh(parent, hp.geometry, hoopMat, [base.x, hp.position.y, base.z], [Math.PI / 2, 0, 0]); return { m, y0: hp.position.y, tilt: rr() * 0.6 - 0.3 }; });
  const dummy = new THREE.Object3D();
  const all = [inst, spray, foam, surge, ring, ...fallHoops.map((f) => f.m)];
  const setVisible = (b) => { all.forEach((o) => (o.visible = b)); v.visible = !b; };
  setVisible(false);
  return {
    update(tau) { // tau — секунд після вибуху (<0 — ще цілий)
      if (tau < 0) { setVisible(false); return; }
      setVisible(true);
      const g = -22;
      parts.forEach((q, k) => {
        const t = tau;
        const pos = q.p.clone().addScaledVector(q.vel, t); pos.y += 0.5 * g * t * t;
        if (pos.y < 0.3) pos.y = 0.3;
        dummy.position.copy(pos);
        dummy.rotation.set(q.rot.x * t, q.a + q.rot.y * t, q.rot.z * t);
        dummy.updateMatrix(); inst.setMatrixAt(k, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      drops.forEach((d, k) => {
        const pos = d.p.clone().addScaledVector(d.vel, tau); pos.y += 0.5 * g * tau * tau;
        const sc = pos.y < 0 ? 0 : d.s * Math.max(0, 1 - tau / 2.2);
        dummy.position.copy(pos); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
        if (k < sprayN) spray.setMatrixAt(k, dummy.matrix); else foam.setMatrixAt(k - sprayN, dummy.matrix);
      });
      dummy.scale.setScalar(1);
      spray.instanceMatrix.needsUpdate = true; foam.instanceMatrix.needsUpdate = true;
      const R = r + 16 * Math.pow(tau, 0.6), H = h * Math.exp(-2.4 * tau) + 1.0;
      surge.scale.set(R, H, R);
      ring.scale.set(R, R, 1); ring.position.y = Math.max(0.3, H * 0.25);
      fallHoops.forEach((f) => {
        const y = Math.max(0.15, f.y0 - 0.5 * 22 * tau * tau * 0.4);
        f.m.position.y = y; f.m.rotation.set(Math.PI / 2 + f.tilt * Math.min(1, tau * 2), 0, 0);
        f.m.scale.setScalar(1 + Math.min(tau, 1) * 0.15);
      });
    },
  };
}

// ---------- ПИВОВАРНЯ (з конторою) ----------
export function brewery() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#3a2616');
  scene.fog = new THREE.Fog('#4a3220', 40, 110);
  const key = lights(scene, { key: ['#ffd9a8', 2.2, [-14, 26, 22]], hemi: ['#ffe8cc', '#6a4a30', 1.1], amb: 0.25, shadow: 30 });
  key.target.position.set(2, 0, -2);

  const plank = TM(T.planks('#8a5a32', 8, false, [18, 14]));
  mesh(scene, new THREE.PlaneGeometry(90, 70), plank, [0, 0, 5], [-Math.PI / 2, 0, 0]);
  const brick = (rx, ry) => TM(T.bricks('#9a4a32', [rx, ry]));
  // задня стіна з вікном (x −16…−7, y 3…15)
  const Z = -14;
  box(scene, 26, 26, 1, brick(6, 6), [-29, 13, Z]); box(scene, 50, 26, 1, brick(12, 6), [18, 13, Z]);
  box(scene, 9, 3, 1, brick(2, 1), [-11.5, 1.5, Z]); box(scene, 9, 11, 1, brick(2, 3), [-11.5, 20.5, Z]);
  const frame = M('#4a2c18');
  for (const x of [-16, -11.5, -7]) box(scene, 0.35, 12, 0.6, frame, [x, 9, Z + 0.2]);
  for (const y of [3, 9, 15]) box(scene, 9.3, 0.35, 0.6, frame, [-11.5, y, Z + 0.2]);
  // за вікном — двоповерховий будинок (карниз на висоті верху чана, 12)
  const house = box(scene, 10, 12, 6, [TM(T.plaster('#b89a76')), TM(T.plaster('#b89a76')), M('#3a3030'), M('#3a3030'), TM(T.windowsFacade(3, 2, '#c8a882', [1, 1], 0.3)), M('#3a3030')], [-11.5, 6, -24]);
  const roof = new THREE.Shape(); roof.moveTo(-5.6, 0); roof.lineTo(5.6, 0); roof.lineTo(0, 3.4); roof.closePath();
  mesh(scene, new THREE.ExtrudeGeometry(roof, { depth: 6.4, bevelEnabled: false }), M('#4a3a3a'), [-11.5, 12, -27.2]);
  box(scene, 0.9, 2.4, 0.9, brick(0.3, 0.6), [-9, 14.5, -24]);
  const sky = mesh(scene, new THREE.PlaneGeometry(80, 50), new THREE.MeshBasicMaterial({ map: T.skyGradient('#e8c89a', '#f4e2c0'), fog: false }), [-11.5, 14, -40], [0, 0, 0], false);
  // бічні стіни, балки, стовпи
  box(scene, 1, 26, 60, brick(12, 6), [-38, 13, 12]);
  for (let z = -10; z < 30; z += 7) box(scene, 80, 1.1, 1.1, M('#4a2c18'), [0, 24, z]);
  for (const [x, z] of [[-8, -3], [9, -3], [-20, 2], [24, 9]]) box(scene, 0.9, 24, 0.9, TM(T.planks('#6a4020', 2, true)), [x, 12, z]);
  // світло з вікна (видимі промені) і пил
  const shaft = new THREE.MeshBasicMaterial({ map: T.radial('rgba(255,230,180,0.22)', 'rgba(255,230,180,0)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let k = 0; k < 3; k++) mesh(scene, new THREE.PlaneGeometry(5, 30), shaft, [-10 + k * 2.5, 7, -6], [0.6, 0.2, 0.15], false);
  const dustG = new THREE.BufferGeometry(); const dp = [];
  for (let k = 0; k < 500; k++) dp.push(-18 + T.rnd() * 30, T.rnd() * 18, -12 + T.rnd() * 20);
  dustG.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ color: '#fff0d0', size: 0.06, transparent: true, opacity: 0.7 })); scene.add(dust);

  // чани
  const stav = TM(T.staves('#7a4a26', 10, [4, 1]), { roughness: 0.75 });
  const hoop = M('#4a4440', { roughness: 0.45, metalness: 0.5 });
  const v1 = vat(scene, [0, 0, -5], 4.2, 12, stav, hoop);
  const v2 = vat(scene, [-15, 0, -8], 3.6, 10, stav, hoop);
  const v3 = vat(scene, [-27, 0, -4], 3.4, 11, stav, hoop);
  // табличка «ПОРТЕР» з 10 рисками-місяцями
  const board = T.sign('ПОРТЕР', { w: 1024, h: 420, bg: '#2a2a28', color: '#eeeae0', border: '#6a4020', size: 150, after: (g, w, h) => {
    g.strokeStyle = '#eeeae0'; g.lineWidth = 12; g.lineCap = 'round';
    for (let i = 0; i < 10; i++) { const x = 300 + i * 46 + (i >= 5 ? 30 : 0); g.beginPath(); g.moveTo(x, 300); g.lineTo(x + 6, 380); g.stroke(); }
    for (const x0 of [300, 560]) { g.beginPath(); g.moveTo(x0 - 20, 360); g.lineTo(x0 + 210, 320); g.stroke(); }
  } });
  mesh(v1, new THREE.PlaneGeometry(3.4, 1.4), TM(board), [0, 6.4, 4.32], [0, 0, 0], false);
  // драбина
  const lad = M('#6a4020');
  for (const x of [-0.45, 0.45]) box(v1, 0.12, 12, 0.12, lad, [3.2 + x, 6, 3.05], [0, 0.85, 0]);
  for (let y = 0.6; y < 12; y += 0.8) box(v1, 0.9, 0.08, 0.08, lad, [3.2, y, 3.05], [0, 0.85, 0]);
  // діжки
  const bmat = TM(T.staves('#8a5a30', 6)); const bh = M('#3a3634', { metalness: 0.4, roughness: 0.5 });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { barrel(scene, [5.2 + i * 1.3, 0, -2.6 + j * 1.3], bmat, bh); if (i < 4 && j === 0) barrel(scene, [5.8 + i * 1.3, 1.4, -2.0], bmat, bh); }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) barrel(scene, [-11 + i * 1.3, 0, 4.5 + j * 1.3], bmat, bh);
  // ліхтарі (практичні джерела)
  const lamps = [practical(scene, [-6, 10, 3]), practical(scene, [6, 10, 2]), practical(scene, [-17, 10, 0]), practical(scene, [17, 8, 2], '#ffb35a', 30, 18)];
  for (const l of lamps) mesh(scene, new THREE.CylinderGeometry(0.04, 0.04, 14, 6), M('#2a2420'), [l.position.x, l.position.y + 7.4, l.position.z]);
  // годинник на стіні цеху
  const hallClock = clock(scene, [7.5, 11, Z + 0.55], 1.5);

  // ---------- КОНТОРА: x 13…24, z −4…8 ----------
  const off = new THREE.Group(); scene.add(off);
  const wains = TM(T.panel('#6a3a1e', [3, 1]));
  box(off, 11, 3, 0.4, wains, [18.5, 1.5, -4]);
  box(off, 11, 9, 0.4, TM(T.plaster('#c8b48e', [3, 3])), [18.5, 7.5, -4.1]);
  box(off, 0.4, 12, 5.5, TM(T.plaster('#c8b48e', [2, 3])), [13, 6, -1.25]); // перегородка з дверима (z 1.5…4.5)
  box(off, 0.4, 12, 3.5, TM(T.plaster('#c8b48e', [1, 3])), [13, 6, 6.25]);
  box(off, 0.4, 3.5, 3, TM(T.plaster('#c8b48e', [1, 1])), [13, 10.25, 3]);
  for (const z of [1.5, 4.5]) box(off, 0.6, 8.5, 0.3, frame, [13, 4.25, z]);
  box(off, 0.6, 0.3, 3.3, frame, [13, 8.5, 3]);
  // вікно контори (холодне світло у фіналі)
  mesh(off, new THREE.PlaneGeometry(3, 4), new THREE.MeshBasicMaterial({ color: '#b8c8e0' }), [21.5, 6, -3.85], [0, 0, 0], false);
  for (const x of [20, 21.5, 23]) box(off, 0.15, 4.2, 0.2, frame, [x, 6, -3.8]);
  for (const y of [4, 6, 8]) box(off, 3.2, 0.15, 0.2, frame, [21.5, y, -3.8]);
  // полиці з гросбухами, портрет
  for (let k = 0; k < 2; k++) {
    box(off, 4, 0.15, 0.8, frame, [15.6, 4.6 + k * 1.6, -3.5]);
    for (let b = 0; b < 9; b++) box(off, 0.32, 1.1 + (b % 3) * 0.12, 0.7, M(['#6e3820', '#2f5a3a', '#5a2a3a', '#2a3a5a'][b % 4]), [14 + b * 0.38, 5.25 + k * 1.6, -3.5]);
  }
  box(off, 1.8, 2.2, 0.1, M('#d8b04a', { metalness: 0.4, roughness: 0.4 }), [18.4, 7.3, -3.85]);
  box(off, 1.4, 1.8, 0.12, TM(T.plaster('#6a5a4a')), [18.4, 7.3, -3.8]);
  const offClock = clock(off, [18.4, 10.4, -3.85], 0.9);
  // стіл
  const desk = new THREE.Group(); desk.position.set(18.5, 0, 1.2); off.add(desk);
  const dw = TM(T.planks('#5a3018', 4, false, [1, 1]));
  box(desk, 3.6, 0.15, 1.6, dw, [0, 1.25, 0]); box(desk, 3.4, 1.1, 0.1, TM(T.panel('#5a3018')), [0, 0.65, 0.75]);
  for (const x of [-1.6, 1.6]) box(desk, 0.18, 1.2, 1.4, dw, [x, 0.6, 0]);
  const coinM = M('#d8b04a', { metalness: 0.5, roughness: 0.3 });
  const coins = new THREE.Group(); desk.add(coins);
  for (let k = 0; k < 5; k++) for (let c = 0; c < 3 + k % 3; c++) mesh(coins, new THREE.CylinderGeometry(0.11, 0.11, 0.035, 18), coinM, [-1.2 + k * 0.22, 1.35 + c * 0.04, 0.35]);
  mesh(desk, new THREE.CylinderGeometry(0.12, 0.14, 0.22, 12), M('#1f2a55'), [1.1, 1.43, 0.2]); // чорнильниця
  const bag = mesh(desk, new THREE.SphereGeometry(0.35, 16, 12), M('#b8a070'), [1.3, 1.6, -0.2]); bag.scale.set(1, 1.2, 0.9);
  const offCandle = candle(desk, [-1.5, 1.32, -0.3], 0.45, true);
  const candles8 = []; // 8 свічок фіналу
  for (let k = 0; k < 8; k++) { const c = candle(desk, [0.15 + k * 0.2, 1.32, 0.62], 0.32 + (k % 3) * 0.05, k === 3); c.visible = false; candles8.push(c); }
  // стілець
  box(off, 1.0, 0.12, 1.0, dw, [18.5, 0.44, 0.0]); box(off, 1.0, 1.6, 0.12, dw, [18.5, 1.3, -0.5]);
  const offWindowLight = new THREE.DirectionalLight('#b0c8ff', 0); offWindowLight.position.set(26, 10, -12); offWindowLight.target.position.set(18, 0, 2); scene.add(offWindowLight, offWindowLight.target);
  const officeLamp = new THREE.PointLight('#ffc888', 30, 14, 1.6); officeLamp.position.set(17, 5, 4); off.add(officeLamp);

  // підлога, затоплена пивом (після вибуху)
  const flood = mesh(scene, new THREE.PlaneGeometry(70, 50, 1, 1), BEER(), [-4, 0.02, 4], [-Math.PI / 2, 0, 0], false); flood.visible = false;
  // крапля зі шва
  const drip = mesh(scene, new THREE.SphereGeometry(0.09, 10, 8), BEER(), [0.6, 1.4, -0.75], [0, 0, 0], false);

  return { scene, v1, v2, v3, stav, hoop, hallClock, offClock, desk, coins, coinM, offCandle, candles8, offWindowLight, officeLamp, flood, drip, lamps, dust, bag };
}

// ---------- ВУЛИЦЯ (Сент-Джайлз), сутінки ----------
export function street() {
  const scene = new THREE.Scene();
  scene.background = T.skyGradient('#2e3a5a', '#7a6a7a');
  scene.fog = new THREE.Fog('#4a4a62', 30, 120);
  const key = lights(scene, { key: ['#a8bce8', 1.2, [10, 24, 16]], hemi: ['#8a9ac0', '#3a3530', 0.7], amb: 0.15, shadow: 40 });
  key.target.position.set(0, 0, -25);
  mesh(scene, new THREE.PlaneGeometry(16, 200), TM(T.cobbles('#6a6660', [5, 60])), [0, 0, -50], [-Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) box(scene, 2, 0.25, 200, TM(T.cobbles('#8a8478', [1, 60])), [s * 6.5, 0.12, -50]);
  const houses = [], basements = [];
  const bases = ['#b89a76', '#a88a6a', '#c8b08a', '#9a8a7a', '#b8a088', '#a89070'];
  let k = 0;
  for (const s of [-1, 1]) {
    for (let z = 24; z > -78; k++) {
      const w = 6 + (k * 37 % 5), hgt = 10 + (k * 53 % 6);
      const base = bases[k % bases.length];
      const face = TM(T.windowsFacade(2, 3, base, [1, 1], 0.55));
      const pl = TM(T.plaster(base));
      const mats = s < 0 ? [face, pl, M('#3a3030'), M('#3a3030'), pl, pl] : [pl, face, M('#3a3030'), M('#3a3030'), pl, pl];
      const hz = z - w / 2;
      const g = new THREE.Group(); g.position.set(s * 11.5, 0, hz); scene.add(g);
      box(g, 8, hgt - 1, w - 0.2, mats, [0, (hgt - 1) / 2 + 1, 0]);
      box(g, 8, 1, w - 0.2, pl, [0, 0.5, 0]); // цоколь
      const roof = new THREE.Shape(); roof.moveTo(-4.3, 0); roof.lineTo(4.3, 0); roof.lineTo(0, 3); roof.closePath();
      mesh(g, new THREE.ExtrudeGeometry(roof, { depth: w - 0.2, bevelEnabled: false }), M('#3a3438'), [0, hgt, -(w - 0.2) / 2]);
      box(g, 0.8, 2.2, 0.8, TM(T.bricks('#8a4a32', [0.3, 0.6])), [s * 1.5, hgt + 2.4, 1]);
      box(g, 0.3, 3, 1.6, M('#3a2418'), [-s * 4.05, 2.5, w * 0.25]); // двері
      // підвальне вікно на рівні бруківки
      const bw = mesh(g, new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ color: '#ffb860' }), [-s * 4.02, 0.45, -w * 0.2], [0, -s * Math.PI / 2, 0], false);
      basements.push(bw);
      houses.push({ g, s, z: hz, w, hgt });
      z -= w;
    }
  }
  // ліхтарі
  const lamps = [];
  for (let z = 10; z > -75; z -= 18) for (const s of [-1, 1]) {
    const x = s * 5.6, zz = z + (s > 0 ? 9 : 0);
    mesh(scene, new THREE.CylinderGeometry(0.12, 0.16, 6, 10), M('#2a2a2e', { metalness: 0.4 }), [x, 3, zz]);
    lamps.push(practical(scene, [x, 6.4, zz], '#ffb060', 22, 16));
  }
  // білизна на мотузках
  const cloth = ['#c8d0d8', '#d8c0a0', '#a0b0c8', '#e0d8c8', '#b8a0a0'];
  for (const z of [-6, -22, -40]) {
    mesh(scene, new THREE.CylinderGeometry(0.025, 0.025, 15, 4), M('#3a3a3a'), [0, 9, z], [0, 0, Math.PI / 2], false);
    for (let i = 0; i < 6; i++) mesh(scene, new THREE.PlaneGeometry(1.1, 1.4), M(cloth[(i + z) % 5 < 0 ? i % 5 : (i + z) % 5], { side: THREE.DoubleSide }), [-5 + i * 2, 8.3, z], [0, 0, 0.05 * (i % 2 ? 1 : -1)], false);
  }
  // вивіска кварталу
  mesh(scene, new THREE.PlaneGeometry(4.6, 1.3), TM(T.sign('ST GILES', { w: 1024, h: 290, bg: '#1f2a55', color: '#f1e6cf', size: 170 })), [-7.45, 7.2, -14], [0, Math.PI / 2, 0], false);
  // стіна пивоварні в кінці вулиці
  const bw = new THREE.Group(); bw.position.set(0, 0, -78); scene.add(bw);
  box(bw, 30, 18, 1.5, TM(T.bricks('#9a4a32', [7, 4])), [0, 9, 0]);
  mesh(bw, new THREE.PlaneGeometry(10, 1.8), TM(T.sign('ПИВОВАРНЯ', { w: 1024, h: 190, size: 130 })), [0, 14, 0.8], [0, 0, 0], false);
  // уламки стіни (прорив)
  const chunks = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.6, 0.6), TM(T.bricks('#9a4a32')), 70); chunks.castShadow = true; scene.add(chunks); chunks.visible = false;
  // хвиля пива — поле висот уздовж вулиці
  const wg = new THREE.PlaneGeometry(13, 130, 26, 260); wg.rotateX(-Math.PI / 2); wg.translate(0, 0, -15);
  const wave = mesh(scene, wg, BEER(), [0, 0, 0], [0, 0, 0], false);
  const crestN = 120;
  const crest = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 10, 8), FOAM(), crestN); scene.add(crest);
  // плаваючі предмети
  const floaters = new THREE.Group(); scene.add(floaters);
  const mug = mesh(floaters, new THREE.CylinderGeometry(0.3, 0.26, 0.6, 14), M('#8a6a4a'), [1.5, 0, 0]);
  mesh(mug, new THREE.TorusGeometry(0.18, 0.05, 6, 12, Math.PI), M('#8a6a4a'), [0.32, 0, 0], [0, 0, -Math.PI / 2]);
  const hat = mesh(floaters, new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20), M('#3a2c24'), [-2, 0, 3]);
  mesh(hat, new THREE.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#3a2c24'), [0, 0.03, 0]);
  const stool = mesh(floaters, new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16), M('#8a5a32'), [0.5, 0, -5]);
  // падаючі фасади (стіна і «друга»)
  const fall = [];
  for (const [s, z] of [[1, -36], [-1, -44]]) {
    const piv = new THREE.Group(); piv.position.set(s * 7.5, 0, z); scene.add(piv);
    box(piv, 0.6, 9, 5.5, TM(T.windowsFacade(2, 2, '#a89070')), [0, 4.5, 0]);
    fall.push(piv);
  }
  // підвал: вікно на рівні бруківки, за ним кімната зі свічкою (мальована)
  const room = (lit) => T.sign('', { w: 512, h: 256, bg: lit ? '#4a3020' : '#120c0a', border: '#2a1d17', after: (g) => {
    if (!lit) return;
    const gr = g.createRadialGradient(300, 150, 4, 300, 150, 170); gr.addColorStop(0, 'rgba(255,200,120,0.95)'); gr.addColorStop(1, 'rgba(255,160,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#2a1d17'; g.fillRect(200, 175, 200, 14); g.fillRect(215, 189, 10, 60); g.fillRect(375, 189, 10, 60); // стіл
    g.fillStyle = '#3a2a20'; g.fillRect(40, 150, 130, 60); g.fillStyle = '#c8b8a0'; g.fillRect(45, 140, 50, 18); // ліжко
    g.fillStyle = '#f4ead2'; g.fillRect(294, 140, 12, 35); g.fillStyle = '#ffd88a'; g.beginPath(); g.ellipse(300, 130, 6, 11, 0, 0, 7); g.fill();
    g.fillStyle = '#2a1d17'; g.fillRect(250, 0, 10, 256); g.fillRect(0, 120, 512, 8);
  } });
  const bWinLit = room(true), bWinDark = room(false);
  const bWin = mesh(scene, new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshBasicMaterial({ map: bWinLit }), [-7.44, 0.5, -8], [0, Math.PI / 2, 0], false);
  const bWinGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.radial('rgba(255,190,110,0.5)', 'rgba(255,160,60,0)'), blending: THREE.AdditiveBlending, depthWrite: false }));
  bWinGlow.position.set(-7.2, 0.5, -8); bWinGlow.scale.set(2.6, 1.6, 1); scene.add(bWinGlow);
  const pour = mesh(scene, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-4.2, 0.2, -7.6), new THREE.Vector3(-6.2, 0.22, -7.9), new THREE.Vector3(-7.1, 0.3, -8), new THREE.Vector3(-7.5, 0.35, -8)]), 40, 0.26, 10), BEER(), [0, 0, 0], [0, 0, 0], false);
  pour.visible = false;
  const smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.radial('rgba(210,210,210,0.7)', 'rgba(210,210,210,0)'), depthWrite: false, transparent: true }));
  smoke.position.set(-7.2, 0.9, -8); smoke.scale.set(0.8, 0.8, 1); smoke.visible = false; scene.add(smoke);
  // дві діжки для «вищої за двох людей»
  const bm = TM(T.staves('#8a5a30', 6)), bhm = M('#3a3634', { metalness: 0.4, roughness: 0.5 });
  barrel(scene, [1.2, 0, -24.3], bm, bhm); barrel(scene, [1.2, 1.4, -24.3], bm, bhm);
  // 8 свічок на підвіконні першого поверху (над підвальним вікном)
  const sill = new THREE.Group(); sill.position.set(-6.9, 2.2, -8); scene.add(sill);
  box(sill, 0.6, 0.15, 3.4, M('#8a7a68'), [0, -0.08, 0]);
  const c8 = []; for (let i = 0; i < 8; i++) c8.push(candle(sill, [0, 0, -1.4 + i * 0.4], 0.35 + (i % 3) * 0.06, i === 4));
  return { scene, wave, crest, floaters, mug, hat, stool, fall, chunks, houses, lamps, bWin, bWinGlow, bWinLit, bWinDark, pour, smoke, c8, crestN };
}

// ---------- ЗАЛА ПРИСЯЖНИХ (свічки) ----------
export function court() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a1a10');
  const key = lights(scene, { key: ['#ffd8a6', 2.0, [-8, 14, 14]], hemi: ['#ffe4c0', '#4a2a18', 0.8], amb: 0.2, shadow: 16 });
  key.target.position.set(-3, 0, -2);
  mesh(scene, new THREE.PlaneGeometry(40, 30), TM(T.planks('#5a3420', 8, false, [8, 6])), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  box(scene, 40, 14, 0.5, TM(T.panel('#6a3a1e', [8, 3])), [0, 7, -7]);
  box(scene, 0.5, 14, 30, TM(T.panel('#6a3a1e', [6, 3])), [-14, 7, 6]);
  // лава присяжних: два ряди по 6, бар'єр
  const rail = TM(T.panel('#5a3018', [4, 1]));
  box(scene, 11, 2.0, 0.4, rail, [-6, 1.0, 0.6]);
  box(scene, 11, 0.15, 0.6, M('#4a2810'), [-6, 2.05, 0.6]);
  box(scene, 11, 0.6, 2.2, M('#4a2810'), [-6, 0.3, -2.6]); // поміст другого ряду
  // суддівський стіл
  const bench = new THREE.Group(); bench.position.set(6, 0, -3); scene.add(bench);
  box(bench, 6, 3, 2, TM(T.panel('#5a3018', [2, 1])), [0, 1.5, 0]);
  box(bench, 6.4, 0.2, 2.4, M('#3a2010'), [0, 3.1, 0]);
  box(bench, 2.4, 1.6, 0.1, M('#d8b04a', { metalness: 0.4, roughness: 0.4 }), [0, 6.2, -3.7]); // герб-рамка
  // молоток і підставка (на передньому столику для гачка)
  const gTable = new THREE.Group(); gTable.position.set(-2.4, 0, 3.6); scene.add(gTable);
  box(gTable, 2.4, 0.15, 1.2, M('#4a2810'), [0, 2.4, 0]); box(gTable, 2.2, 2.4, 1.0, TM(T.panel('#5a3018')), [0, 1.2, 0]);
  mesh(gTable, new THREE.CylinderGeometry(0.35, 0.38, 0.15, 20), M('#3a2010'), [0.2, 2.55, 0]);
  const gavel = new THREE.Group(); gavel.position.set(0.9, 2.6, 0); gTable.add(gavel);
  mesh(gavel, new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), M('#6a4020'), [-0.5, 0.25, 0], [0, 0, Math.PI / 2 - 0.3]);
  mesh(gavel, new THREE.CylinderGeometry(0.17, 0.17, 0.5, 14), M('#4a2810'), [-1.0, 0.45, 0], [Math.PI / 2, 0, 0]);
  // протокол
  const proto = T.paper([], { w: 768, h: 960, title: 'ПРОТОКОЛ', titleSize: 64, after: null });
  const protoDraw = (sealed) => {
    const g = proto.userData.canvas.getContext('2d');
    proto.userData.draw(1);
    g.fillStyle = '#2a1d17'; g.textAlign = 'center'; g.font = `900 96px ${T.FONT}`;
    g.fillText('НЕЩАСНИЙ', 384, 420); g.fillText('ВИПАДОК', 384, 540);
    g.font = `600 36px ${T.FONT}`; g.fillText('Присяжні: 12', 384, 650);
    if (sealed) { g.strokeStyle = '#b0302a'; g.fillStyle = 'rgba(176,48,42,0.85)'; g.lineWidth = 10; g.beginPath(); g.arc(560, 790, 110, 0, 7); g.stroke(); g.font = `900 40px ${T.FONT}`; g.fillText('СУД', 560, 805); }
    proto.needsUpdate = true;
  };
  protoDraw(false);
  const paperM = mesh(bench, new THREE.PlaneGeometry(1.6, 2.0), TM(proto, { roughness: 0.9 }), [0, 4.0, 1.12], [-0.1, 0, 0], false);
  const stamp = new THREE.Group(); stamp.position.set(0.5, 5.2, 1.3); bench.add(stamp);
  mesh(stamp, new THREE.CylinderGeometry(0.22, 0.22, 0.2, 16), M('#3a2010'), [0, 0, 0]);
  mesh(stamp, new THREE.CylinderGeometry(0.08, 0.1, 0.6, 10), M('#6a4020'), [0, 0.4, 0]);
  mesh(stamp, new THREE.SphereGeometry(0.16, 12, 10), M('#6a4020'), [0, 0.75, 0]);
  // свічки-бра
  const cs = [candle(scene, [2.5, 3.2, -2.2], 0.5, true), candle(scene, [9.5, 3.2, -2.2], 0.5, true), candle(scene, [-12, 4, -6.5], 0.5, true)];
  for (const [x, y] of [[-10, 6], [-2, 6], [12, 6]]) practical(scene, [x, y, -6.4], '#ffb060', 18, 14);
  return { scene, gavel, stamp, protoDraw, paperM, bench, gTable };
}

// ---------- ОБІД У ЧАНІ (спогад) ----------
export function dinner() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a1608');
  lights(scene, { key: ['#ffcf90', 2.0, [-4, 14, 12]], hemi: ['#ffe0b0', '#5a3418', 0.9], amb: 0.25, shadow: 14 });
  mesh(scene, new THREE.CylinderGeometry(8, 8, 14, 64, 1, true), TM(T.staves('#7a4a26', 10, [6, 1]), { side: THREE.BackSide }), [0, 7, -2]);
  for (const y of [1.5, 5, 8.5, 12]) mesh(scene, new THREE.TorusGeometry(7.9, 0.12, 8, 96), M('#4a4440', { metalness: 0.5, roughness: 0.4 }), [0, y, -2], [Math.PI / 2, 0, 0]);
  mesh(scene, new THREE.CircleGeometry(8, 64), TM(T.planks('#8a5a32', 8, false, [3, 3])), [0, 0.01, -2], [-Math.PI / 2, 0, 0]);
  const table = new THREE.Group(); table.position.set(0, 0, 0.5); scene.add(table);
  box(table, 9, 0.12, 1.8, M('#faf6ee'), [0, 1.55, 0]); box(table, 9, 0.6, 0.05, M('#faf6ee'), [0, 1.25, 0.92]);
  for (let i = 0; i < 8; i++) {
    const x = -3.9 + i * 1.1;
    mesh(table, new THREE.CylinderGeometry(0.28, 0.28, 0.03, 18), M('#f4f0e8'), [x, 1.63, 0.35]);
    mesh(table, new THREE.CylinderGeometry(0.09, 0.07, 0.4, 10), M('#e8c070', { transparent: true, opacity: 0.85, roughness: 0.1 }), [x + 0.35, 1.82, 0.15]);
  }
  for (const x of [-2.8, 0, 2.8]) for (const dx of [-0.25, 0, 0.25]) candle(table, [x + dx, 1.62, -0.25], 0.45, dx === 0);
  mesh(scene, new THREE.PlaneGeometry(6, 1.6), TM(T.sign('200 ГОСТЕЙ', { w: 1024, h: 270, bg: '#9c2f4a', color: '#f2c230', border: '#f2c230', size: 150 })), [0, 6.6, -5], [0, 0, 0], false);
  for (let i = 0; i < 6; i++) mesh(scene, new THREE.SphereGeometry(0.12, 8, 6), M(['#d8403a', '#f2c230', '#2a9d9b'][i % 3]), [-3 + i * 1.2, 7.6 - (i % 2) * 0.3, -5]);
  return { scene, table };
}

// ---------- ВАГИ З ПІАНІНО (вставка) ----------
export function scales() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#3a2616');
  lights(scene, { key: ['#ffd9a8', 2.4, [-6, 14, 12]], hemi: ['#ffe8cc', '#6a4a30', 1.1], amb: 0.25, shadow: 10 });
  mesh(scene, new THREE.PlaneGeometry(40, 30), TM(T.planks('#8a5a32', 8, false, [8, 6])), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  box(scene, 40, 16, 0.5, TM(T.bricks('#9a4a32', [8, 3])), [0, 8, -5]);
  practical(scene, [-5, 8, -2]); practical(scene, [5, 8, -2]);
  const iron = M('#3a3634', { metalness: 0.5, roughness: 0.45 });
  mesh(scene, new THREE.CylinderGeometry(0.8, 1.0, 0.4, 24), iron, [0, 0.2, 0]);
  mesh(scene, new THREE.CylinderGeometry(0.2, 0.25, 6, 16), iron, [0, 3.2, 0]);
  const plaque = mesh(scene, new THREE.PlaneGeometry(2.6, 1.0), TM(T.sign('≈ 300 кг', { w: 768, h: 300, size: 140 })), [0, 4.3, 0.3], [0, 0, 0], false);
  const beam = new THREE.Group(); beam.position.set(0, 6.3, 0); scene.add(beam);
  box(beam, 9, 0.28, 0.35, iron, [0, 0, 0]);
  mesh(beam, new THREE.ConeGeometry(0.25, 0.6, 12), M('#d8b04a', { metalness: 0.5, roughness: 0.3 }), [0, 0.45, 0]);
  const pans = [];
  for (const s of [-1, 1]) {
    const hang = new THREE.Group(); hang.position.set(s * 4.2, 0, 0); beam.add(hang);
    for (const a of [0, 2.1, 4.2]) mesh(hang, new THREE.CylinderGeometry(0.025, 0.025, 4, 4), iron, [Math.sin(a) * 0.6, -2, Math.cos(a) * 0.6], [Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15], false);
    mesh(hang, new THREE.CylinderGeometry(1.6, 1.4, 0.18, 32), M('#d8b04a', { metalness: 0.5, roughness: 0.35 }), [0, -4, 0]);
    pans.push(hang);
  }
  // обруч на лівій шальці
  mesh(pans[0], new THREE.TorusGeometry(1.25, 0.16, 10, 48), M('#4a4440', { metalness: 0.5, roughness: 0.45 }), [0, -3.75, 0], [Math.PI / 2, 0, 0]);
  // піаніно на правій
  const pia = new THREE.Group(); pia.position.set(0, -3.9, 0); pans[1].add(pia);
  const lac = M('#3a1e14', { roughness: 0.25 });
  box(pia, 2.4, 2.0, 0.8, lac, [0, 1.15, -0.15]);
  box(pia, 2.5, 0.12, 0.85, lac, [0, 2.2, -0.15]);
  const keys = T.sign('', { w: 512, h: 64, bg: '#faf6ee', border: false, after: (g) => { g.fillStyle = '#1a1210'; for (let i = 0; i < 36; i++) { g.fillRect(i * 14.2, 0, 1.5, 64); if ([1, 2, 4, 5, 6].includes(i % 7)) g.fillRect(i * 14.2 - 4, 0, 8, 38); } } });
  box(pia, 2.3, 0.1, 0.5, [lac, lac, TM(keys), lac, lac, lac], [0, 1.0, 0.4]);
  for (const x of [-1.05, 1.05]) box(pia, 0.15, 1.0, 0.15, lac, [x, 0.5, 0.45]);
  mesh(pia, new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), M('#d8b04a', { metalness: 0.5 }), [-0.5, 1.7, 0.3], [Math.PI / 2, 0, 0]);
  mesh(pia, new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), M('#d8b04a', { metalness: 0.5 }), [0.5, 1.7, 0.3], [Math.PI / 2, 0, 0]);
  return { scene, beam, pans, plaque };
}
