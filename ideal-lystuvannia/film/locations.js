// Локації фільму. Кожна — окрема THREE.Scene з власним світлом і update(t).
import * as THREE from 'three';
import { buildCharacter, M, std, INKM } from '../personazhi/character.js';
import { CAST } from '../personazhi/chars.js';
import * as W from './world.js';

const { add, rbox } = W;
const PI = Math.PI;

function sunLight(color, intensity, pos, target, size = 12, map = 2048) {
  const l = new THREE.DirectionalLight(color, intensity);
  l.position.set(...pos); l.target.position.set(...target);
  l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.normalBias = 0.02; l.shadow.bias = -0.0005;
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 80 });
  return l;
}
function skySphere(canvas, r = 150) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ map: W.tex(canvas), side: THREE.BackSide, fog: false, toneMapped: false, transparent: true }));
  return m;
}
function dust(n, box, col = '#ffe8c0', size = 0.05) {
  const g = new THREE.BufferGeometry(); const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = box[0] + Math.random() * (box[1] - box[0]); p[i * 3 + 1] = box[2] + Math.random() * (box[3] - box[2]); p[i * 3 + 2] = box[4] + Math.random() * (box[5] - box[4]); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const dc = document.createElement('canvas'); dc.width = dc.height = 32; const dg = dc.getContext('2d');
  const gr = dg.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); dg.fillStyle = gr; dg.fillRect(0, 0, 32, 32);
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dc), color: new THREE.Color(col).multiplyScalar(1.6), size: size * 1.6, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.userData.base = p.slice();
  pts.userData.update = (t) => {
    const a = g.attributes.position.array, b = pts.userData.base;
    for (let i = 0; i < n; i++) { a[i * 3] = b[i * 3] + Math.sin(t * 0.4 + i) * 0.12; a[i * 3 + 1] = b[i * 3 + 1] + Math.sin(t * 0.3 + i * 1.7) * 0.1; }
    g.attributes.position.needsUpdate = true;
  };
  return pts;
}

// стіна з вікном: 4 шматки навколо отвору
function wallWithHole({ axis = 'x', at, span, height, hole, mat, thick = 0.35 }) {
  const g = new THREE.Group();
  const [a0, a1] = span, [h0, h1] = hole.v, [z0, z1] = hole.h;
  const pieces = [
    [a0, z0, 0, height], [z1, a1, 0, height], [z0, z1, 0, h0], [z0, z1, h1, height],
  ];
  for (const [p0, p1, y0, y1] of pieces) {
    if (p1 - p0 < 0.01 || y1 - y0 < 0.01) continue;
    const m = mat.clone();
    if (m.map) { m.map = m.map.clone(); m.map.repeat.set((p1 - p0) / 4, (y1 - y0) / 4); m.map.needsUpdate = true; }
    if (m.bumpMap) { m.bumpMap = m.bumpMap.clone(); m.bumpMap.repeat.copy(m.map.repeat); m.bumpMap.needsUpdate = true; }
    const box = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? thick : p1 - p0, y1 - y0, axis === 'x' ? p1 - p0 : thick), m);
    if (axis === 'x') box.position.set(at, (y0 + y1) / 2, (p0 + p1) / 2); else box.position.set((p0 + p1) / 2, (y0 + y1) / 2, at);
    box.castShadow = true; box.receiveShadow = true; g.add(box);
  }
  return g;
}
function facade(canvas, x, z0, z1, y1, hole, facing) {
  // фасад будинку зовні: площина з отвором (4 смуги), UV у світових координатах
  const g = new THREE.Group();
  const T = W.tex(canvas); const worldW = 9, worldH = 18;
  const pieces = [[z0, hole.h[0], 0, y1], [hole.h[1], z1, 0, y1], [hole.h[0], hole.h[1], 0, hole.v[0]], [hole.h[0], hole.h[1], hole.v[1], y1]];
  for (const [a, b, c, d] of pieces) {
    const t = T.clone(); t.repeat.set((b - a) / worldW, (d - c) / worldH); t.offset.set(a / worldW, c / worldH); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, d - c), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.0 }));
    m.position.set(x, (c + d) / 2, (a + b) / 2); m.rotation.y = facing; m.receiveShadow = true;
    g.add(m);
  }
  return g;
}
function windowFrame(x, hole, facing, col = '#f1e6cf') {
  const g = new THREE.Group(); const m = std(col, { roughness: 0.5 });
  const [y0, y1] = hole.v, [z0, z1] = hole.h, s = Math.sign(facing) || 1;
  add(g, rbox(0.25, 0.14, z1 - z0 + 0.3, m, 0.03), x, y1 + 0.05, (z0 + z1) / 2);
  add(g, rbox(0.7, 0.14, z1 - z0 + 0.5, m, 0.03), x, y0 - 0.02, (z0 + z1) / 2); // підвіконня
  add(g, rbox(0.2, y1 - y0, 0.14, m, 0.03), x, (y0 + y1) / 2, z0 - 0.05);
  add(g, rbox(0.2, y1 - y0, 0.14, m, 0.03), x, (y0 + y1) / 2, z1 + 0.05);
  return g;
}
function curtain(col, h = 4.4) {
  const g = new THREE.Group(); const m = std(col, { roughness: 0.95 });
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, h, 10), m); c.position.set(0, h / 2, i * 0.22); c.castShadow = true; g.add(c); }
  return g;
}
function room({ x0, x1, z0, z1, h, wallCanvas, floorCanvas, wallRep = [3, 2] }) {
  const g = new THREE.Group();
  const wm = W.texMat(wallCanvas, wallRep, { rough: 0.9, bump: 0.02 });
  const fm = W.texMat(floorCanvas, [2, 2], { rough: 0.7, bump: 0.05 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), fm); floor.rotation.x = -PI / 2; floor.position.set((x0 + x1) / 2, 0.001, (z0 + z1) / 2); floor.receiveShadow = true; g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), std('#e8e0d0', { roughness: 1 })); ceil.rotation.x = PI / 2; ceil.position.set((x0 + x1) / 2, h, (z0 + z1) / 2); g.add(ceil);
  return { g, wm };
}

// ================= ЛОКАЦІЯ 1: двір уночі, дві кімнати =================
export function buildNight(mk) {
  const scene = new THREE.Scene();
  const R = {};
  scene.fog = new THREE.Fog('#1c2240', 30, 140);
  scene.background = new THREE.Color('#0e1430');
  const skyN = skySphere(W.skyNightTex()); scene.add(skyN);
  const skyD = skySphere(W.skyDayTex(), 149); skyD.material.opacity = 0; scene.add(skyD);
  R.skyD = skyD;
  const moon = new THREE.Mesh(new THREE.SphereGeometry(4, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff3d0').multiplyScalar(3), fog: false }));
  moon.position.set(-30, 70, -110); scene.add(moon); R.moon = moon;

  // двір
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 200), W.texMat(W.pavingTex(), [4, 50], { rough: 0.75, bump: 0.05 }));
  ground.rotation.x = -PI / 2; ground.receiveShadow = true; scene.add(ground);
  for (let i = 0; i < 40; i++) { // камінці й листя
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06 + Math.random() * 0.08), std(i % 3 ? '#7a726a' : '#a86a3a', { roughness: 1 }));
    s.position.set((Math.random() - 0.5) * 14, 0.04, (Math.random() - 0.5) * 30); s.scale.y = 0.5; scene.add(s);
  }
  const hole = { v: [1.8, 5.4], h: [-2.4, 2.4] };
  // його будинок (x < -8) і її будинок (x > 8)
  scene.add(facade(W.facadeTex('#6a5a6e', 0.35), -7.8, -40, 40, 30, hole, PI / 2));
  scene.add(facade(W.facadeTex('#7a5a4e', 0.4), 7.8, -40, 40, 30, hole, -PI / 2));
  scene.add(windowFrame(-7.8, hole, 1));
  scene.add(windowFrame(7.8, hole, -1));
  // дерева, ліхтар, лавка, кущі
  const t1 = W.tree(8, 3); t1.position.set(-1.5, 0, -9); scene.add(t1);
  const t2 = W.tree(7, 9, '#2f5a3a'); t2.position.set(2.5, 0, 10); scene.add(t2);
  R.trees = [t1, t2];
  const lp = W.lampPost(6); lp.position.set(3.5, 0, -4); scene.add(lp);
  const lpl = new THREE.PointLight('#ffb860', 30, 14, 2); lpl.position.set(3.5, 5.7, -4); scene.add(lpl); R.lampLight = lpl;
  const b = W.bench(); b.position.set(4.6, 0, -4); b.rotation.y = -PI / 2; scene.add(b);
  for (let i = 0; i < 10; i++) { const p = W.plant(1.6 + Math.random(), i, '#5a4a40'); p.position.set(i % 2 ? -6.8 : 6.8, 0, -14 + i * 3.2 + (i % 2) * 1.3); scene.add(p); }

  // ---- його кімната ----
  const H = room({ x0: -17, x1: -8, z0: -5, z1: 5, h: 6.5, wallCanvas: W.wallpaperTex('#c9d6e0', '#aab9c8', 'stripes'), floorCanvas: W.woodTex('#8a5a3a') });
  scene.add(H.g);
  scene.add(wallWithHole({ axis: 'x', at: -8.15, span: [-5, 5], height: 6.5, hole, mat: H.wm }));
  add(scene, new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.5, 10), H.wm), -17.1, 3.25, 0);
  add(scene, new THREE.Mesh(new THREE.BoxGeometry(9, 6.5, 0.3), H.wm), -12.5, 3.25, -5.1);
  add(scene, new THREE.Mesh(new THREE.BoxGeometry(9, 6.5, 0.3), H.wm), -12.5, 3.25, 5.1);
  const desk = rbox(1.4, 0.12, 3.0, std('#7a4a2e', { roughness: 0.6 })); add(scene, desk, -15.8, 1.9, -2.6);
  for (const z of [-3.9, -1.3]) add(scene, rbox(1.3, 1.9, 0.1, std('#6a3e26')), -15.8, 0.95, z);
  const dl = W.lampShade('#e8c060', 7); dl.scale.setScalar(0.8); add(scene, dl, -15.9, 2.9, -3.4);
  add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), INKM), -15.9, 2.4, -3.4);
  const deskL = new THREE.PointLight('#ffb86b', 18, 9, 2); deskL.position.set(-15.6, 2.7, -3.2); scene.add(deskL); R.hisLamp = deskL;
  add(scene, W.books(9, 2), -16.6, 3.7, -2.4).rotation.y = PI / 2;
  add(scene, rbox(0.6, 0.08, 3.2, std('#7a4a2e')), -16.7, 3.68, -1.6);
  add(scene, W.books(7, 5), -16.6, 4.9, -1.4).rotation.y = PI / 2;
  add(scene, rbox(0.6, 0.08, 3.2, std('#7a4a2e')), -16.7, 4.88, -1.0);
  const bed = rbox(3.0, 0.9, 2.4, std('#2a9d9b', { roughness: 0.95 })); add(scene, bed, -14.5, 0.45, 3.6);
  add(scene, rbox(0.9, 0.35, 1.8, std('#faf6ee', { roughness: 1 })), -15.6, 1.05, 3.6);
  add(scene, W.plant(1.3, 4), -9.2, 0, -4.2);
  add(scene, W.cup('#d8403a'), -15.5, 1.96, -1.9);
  // плакат
  { const [c, g] = [document.createElement('canvas'), null]; c.width = 256; c.height = 360; const x = c.getContext('2d');
    x.fillStyle = '#f2c230'; x.fillRect(0, 0, 256, 360); x.fillStyle = '#d8403a'; x.beginPath(); x.arc(128, 150, 80, 0, 7); x.fill();
    x.fillStyle = '#1f2a55'; x.fillRect(30, 270, 196, 20); x.fillRect(60, 300, 136, 14);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.25), new THREE.MeshStandardMaterial({ map: W.tex(c), roughness: 0.8 }));
    p.position.set(-16.93, 3.9, -0.4); p.rotation.y = PI / 2; scene.add(p); }
  // календар (номер дня малюється)
  { const c = document.createElement('canvas'); c.width = 256; c.height = 300; const x = c.getContext('2d'); const T = W.tex(c);
    const draw = (n) => { x.fillStyle = '#faf6ee'; x.fillRect(0, 0, 256, 300); x.fillStyle = '#d8403a'; x.fillRect(0, 0, 256, 70);
      x.fillStyle = '#fff'; x.font = 'bold 40px Montserrat, DejaVu Sans'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ДЕНЬ', 128, 36);
      x.fillStyle = '#2a1d17'; x.font = '900 150px Montserrat, DejaVu Sans'; x.fillText(String(n), 128, 190); T.needsUpdate = true; };
    draw(1);
    const cal = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.76), new THREE.MeshStandardMaterial({ map: T, roughness: 0.8 }));
    cal.position.set(-16.92, 3.7, 2.9); cal.rotation.y = PI / 2; scene.add(cal); R.calendar = { mesh: cal, draw }; }
  add(scene, curtain('#2f5fa8'), -8.6, 1.0, -3.4); add(scene, curtain('#2f5fa8'), -8.6, 1.0, 2.5);

  // ---- її кімната ----
  const S = room({ x0: 8, x1: 17, z0: -5, z1: 5, h: 6.5, wallCanvas: W.wallpaperTex('#f0d4cc', '#e0b0a8', 'dots'), floorCanvas: W.woodTex('#b07a50') });
  scene.add(S.g);
  scene.add(wallWithHole({ axis: 'x', at: 8.15, span: [-5, 5], height: 6.5, hole, mat: S.wm }));
  add(scene, new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.5, 10), S.wm), 17.1, 3.25, 0);
  add(scene, new THREE.Mesh(new THREE.BoxGeometry(9, 6.5, 0.3), S.wm), 12.5, 3.25, -5.1);
  add(scene, new THREE.Mesh(new THREE.BoxGeometry(9, 6.5, 0.3), S.wm), 12.5, 3.25, 5.1);
  const clk = W.wallClock(0.6); clk.position.set(16.9, 4.6, -1.6); clk.rotation.y = -PI / 2; scene.add(clk); R.herClock = clk;
  const gar = W.garland(6.5, 16); gar.position.set(16.85, 5.6, -3.2); gar.rotation.y = -PI / 2; scene.add(gar); R.garland = gar;
  const garL = new THREE.PointLight('#ffb86b', 14, 9, 2); garL.position.set(15.5, 5.0, 0); scene.add(garL); R.garL = garL;
  const bedS = rbox(2.6, 0.9, 3.0, std('#9c2f4a', { roughness: 0.95 })); add(scene, bedS, 15.3, 0.45, 3.2);
  add(scene, rbox(1.2, 0.3, 0.8, std('#faf6ee', { roughness: 1 })), 16.1, 1.05, 2.4);
  add(scene, W.plant(1.5, 7, '#e07a2e'), 9.3, 0, -4.2);
  add(scene, rbox(0.6, 0.08, 2.6, std('#b07a50')), 16.7, 3.2, 1.6);
  add(scene, W.books(6, 8), 16.6, 3.24, 1.0).rotation.y = -PI / 2;
  add(scene, W.cup('#f2c230'), 16.6, 3.24, 2.5);
  add(scene, curtain('#f2c230'), 8.6, 1.0, -3.4); add(scene, curtain('#f2c230'), 8.6, 1.0, 2.5);

  // ---- персонажі ----
  const vin = mk('vin'); vin.position.set(-9.8, 0, 0.2); vin.rotation.y = PI / 2; scene.add(vin);
  const vona = mk('vonaPhone'); vona.position.set(9.8, 0, -0.5); vona.rotation.y = -PI / 2; scene.add(vona);
  const pod = mk('podruha'); pod.position.set(11.2, 0, 1.5); pod.rotation.y = -PI / 2 + 0.3; scene.add(pod);
  R.vin = vin; R.vona = vona; R.pod = pod;

  // світло: місяць, заповнення, екрани телефонів
  const moonL = sunLight('#9fb4ff', 1.3, [-6, 18, -10], [0, 0, 0], 22); scene.add(moonL); scene.add(moonL.target); R.key = moonL;
  const hemi = new THREE.HemisphereLight('#7a8cc4', '#1a2140', 2.2); scene.add(hemi); R.hemi = hemi;
  const amb = new THREE.AmbientLight('#ffffff', 0.25); scene.add(amb);
  for (const [who, sgn] of [[vin, 1], [vona, -1]]) {
    const pl = new THREE.PointLight('#a8d0ff', 5, 3, 2); scene.add(pl); who.userData.screenLight = pl;
  }
  R.dust = dust(160, [-17, 17, 0.5, 6, -5, 5], '#ffe8c0', 0.05); scene.add(R.dust);
  // сонце для прискореного часу (Д2): з боку двору, у вікно його кімнати
  const sun = sunLight('#fff0d8', 0, [14, 14, 3], [-13, 0, 0], 12); scene.add(sun); scene.add(sun.target); R.sun = sun;
  R.faces = { day: [], night: [] };
  return { scene, R };
}

// ================= ЛОКАЦІЯ 2: кафе =================
export function buildCafe(mk) {
  const scene = new THREE.Scene(); const R = {};
  scene.background = new THREE.Color('#d8ecff');
  const sky = skySphere(W.skyDayTex('#86b8ea', '#e6f2ff'), 150); scene.add(sky); R.sky = sky;
  const skyDawn = skySphere(W.skyDayTex('#5a6aa8', '#ffb070', true), 149); skyDawn.material.opacity = 0; scene.add(skyDawn); R.skyDawn = skyDawn;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), W.texMat(W.woodTex('#a06a40', 8), [3, 3], { rough: 0.65, bump: 0.05 }));
  floor.rotation.x = -PI / 2; floor.position.set(0, 0, 1); floor.receiveShadow = true; scene.add(floor);
  const brick = W.texMat(W.brickTex('#b0603e'), [4, 2], { rough: 0.9, bump: 0.08 });
  add(scene, new THREE.Mesh(new THREE.BoxGeometry(16, 8, 0.3), brick), 0, 4, -6.15).receiveShadow = true;
  const green = W.texMat(W.wallpaperTex('#4f7a5a', '#5f8a6a', 'diamond'), [3, 2], { rough: 0.9, bump: 0.02 });
  add(scene, new THREE.Mesh(new THREE.BoxGeometry(0.3, 8, 16), green), -8.15, 4, 1);
  const hole = { v: [1.3, 6.2], h: [-4.5, 4.5] };
  scene.add(wallWithHole({ axis: 'x', at: 8.15, span: [-7, 9], height: 8, hole, mat: green }));
  scene.add(windowFrame(8.0, hole, -1, '#2a2d36'));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), W.texMat(W.woodTex('#7a5030', 12), [2, 2], { rough: 0.8 })); ceil.rotation.x = PI / 2; ceil.position.set(0, 8, 1); scene.add(ceil);
  // вулиця за вікном
  const street = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: W.tex(W.facadeTex('#c89a7a', 0, true)), roughness: 0.9 }));
  street.position.set(22, 12, 0); street.rotation.y = -PI / 2; scene.add(street);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 40), W.texMat(W.pavingTex(), [3, 8])); road.rotation.x = -PI / 2; road.position.set(15, -0.01, 0); scene.add(road);
  const st = W.tree(8, 21); st.position.set(12.5, 0, -2.5); scene.add(st); R.tree = st;
  const car = rbox(2.2, 1.0, 4.4, std('#2a9d9b', { roughness: 0.4, metalness: 0.3 }), 0.4); car.position.set(16, 0.7, -40); scene.add(car); R.car = car;
  // прилавок, кавомашина, бариста
  const marble = W.texMat(W.noiseTex('#e8e2d8', 0.1), [2, 1], { rough: 0.3 });
  add(scene, rbox(6.6, 1.85, 1.3, W.texMat(W.woodTex('#6e3820', 10), [2, 1], { rough: 0.6 }), 0.05), -4.2, 0.93, -3.9);
  add(scene, rbox(6.9, 0.12, 1.5, marble, 0.04), -4.2, 1.9, -3.9);
  const mach = new THREE.Group(); const steel = std('#c8ccd2', { metalness: 1, roughness: 0.25 });
  add(mach, rbox(1.6, 1.1, 0.9, std('#d8403a', { roughness: 0.4, metalness: 0.3 }), 0.08), 0, 0.55, 0);
  add(mach, rbox(1.7, 0.12, 1.0, steel, 0.03), 0, 1.15, 0);
  for (const x of [-0.4, 0.4]) add(mach, new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 12), steel), x, 0.35, 0.5);
  for (let i = 0; i < 4; i++) add(mach, W.cup('#faf6ee'), -0.6 + i * 0.4, 1.21, 0.05);
  add(scene, mach, -5.6, 1.96, -4.0); R.mach = mach;
  add(scene, rbox(4.5, 0.1, 0.7, std('#6e3820')), -4, 4.0, -5.7);
  for (let i = 0; i < 8; i++) add(scene, W.cup(['#faf6ee', '#e3a98e', '#2a9d9b', '#f2c230'][i % 4]), -5.8 + i * 0.5, 4.05, -5.6);
  add(scene, W.plant(1.2, 12), -1.8, 4.05, -5.6);
  // меню-дошка
  { const c = document.createElement('canvas'); c.width = 512; c.height = 300; const x = c.getContext('2d');
    x.fillStyle = '#2c3330'; x.fillRect(0, 0, 512, 300); x.strokeStyle = '#8a5a36'; x.lineWidth = 18; x.strokeRect(0, 0, 512, 300);
    x.fillStyle = '#f1e6cf'; x.font = 'bold 44px Montserrat, DejaVu Sans'; x.textAlign = 'center'; x.fillText('КАВА', 256, 80);
    x.font = '30px Montserrat, DejaVu Sans'; x.textAlign = 'left'; ['еспресо', 'капучино', 'какао'].forEach((s, i) => { x.fillText(s, 60, 140 + i * 45); x.fillText('· · · · ·', 300, 140 + i * 45); });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.75), new THREE.MeshStandardMaterial({ map: W.tex(c), roughness: 0.9 })); b.position.set(-6.0, 5.8, -5.98); scene.add(b); }
  const clk = W.wallClock(0.55); clk.position.set(-2.9, 5.15, -5.95); scene.add(clk); R.clock = clk; clk.userData.draw(3, 10);
  // висока стійка біля вікна
  const wood = std('#8a5a36', { roughness: 0.55 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.1, 40), wood); top.position.set(0.55, 1.62, 1.55); top.castShadow = top.receiveShadow = true; scene.add(top); R.tableTop = top;
  add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 12), INKM), 0.55, 0.8, 1.55);
  add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.06, 24), INKM), 0.55, 0.03, 1.55);
  add(scene, W.cup('#faf6ee'), 1.5, 1.67, 1.25); add(scene, W.cup('#e3a98e'), -0.4, 1.67, 1.3);
  // інші столики зі стільцями (два стани: день / світанок)
  R.chairsDay = new THREE.Group(); R.chairsDawn = new THREE.Group(); scene.add(R.chairsDay, R.chairsDawn); R.chairsDawn.visible = false;
  for (const [tx, tz] of [[-5.2, 1.5], [5.0, -2.0], [-5.8, 5.5], [5.6, 4.8]]) {
    const tb = new THREE.Group();
    add(tb, new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.08, 32), wood), 0, 1.15, 0);
    add(tb, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 10), INKM), 0, 0.57, 0);
    tb.position.set(tx, 0, tz); tb.children.forEach((c) => { c.castShadow = c.receiveShadow = true; }); scene.add(tb);
    for (const a of [0.4, PI + 0.4]) {
      const ch = W.chair(a > 1 ? '#2f5fa8' : '#6e3820'); ch.position.set(tx + Math.sin(a) * 1.25, 0, tz + Math.cos(a) * 1.25); ch.rotation.y = a + PI; R.chairsDay.add(ch);
      const ch2 = W.chair(a > 1 ? '#2f5fa8' : '#6e3820'); ch2.rotation.z = PI; ch2.position.set(tx + Math.sin(a) * 0.35, 1.2 + 2.0, tz + Math.cos(a) * 0.35); ch2.rotation.y = a; R.chairsDawn.add(ch2);
    }
    add(scene, W.cup('#faf6ee'), tx + 0.2, 1.19, tz);
  }
  add(scene, W.plant(1.9, 31), 7.0, 0, -5.2); add(scene, W.plant(1.6, 32, '#2f5fa8'), -7.2, 0, -5.2); add(scene, W.plant(1.4, 33), 7.2, 1.3, 4.6);
  // вентилятор під стелею
  const fan = new THREE.Group(); for (let i = 0; i < 4; i++) { const bl = rbox(1.6, 0.04, 0.3, std('#6e3820'), 0.02); bl.position.x = 0.9; const p = new THREE.Group(); p.rotation.y = i * PI / 2; p.add(bl); fan.add(p); }
  add(fan, new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 12), INKM), 0, 0.1, 0);
  fan.position.set(-2.5, 7.4, 2.5); scene.add(fan); R.fan = fan;
  // підвісні лампи
  R.pendants = [];
  for (const [x, z] of [[0.55, 1.55], [-4.2, -3.6], [-3.0, -3.6]]) {
    const l = W.lampShade('#2a9d9b', 6); l.position.set(x, 5.7, z); scene.add(l);
    add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 6), INKM), x, 6.9, z);
    const pl = new THREE.PointLight('#ffc888', 16, 8, 2); pl.position.set(x, 5.35, z); scene.add(pl); R.pendants.push({ l, pl });
  }
  // персонажі
  const vin = mk('vin'); vin.position.set(-0.55, 0, 0.75); vin.rotation.y = 0.42; scene.add(vin);
  const vona = mk('vonaPhone'); vona.position.set(1.7, 0, 0.75); vona.rotation.y = -0.42; scene.add(vona);
  const bar = mk('barysta'); bar.position.set(-3.2, 0, -5.0); bar.rotation.y = 0.15; scene.add(bar);
  R.vin = vin; R.vona = vona; R.bar = bar;
  // телефони на стійці (для Д5)
  R.tablePhones = [];
  for (const [x, rz] of [[0.1, 0.25], [1.0, -0.2]]) {
    const scr = W.phoneScreen();
    const g = new THREE.Group();
    g.add(M(new THREE.BoxGeometry(0.42, 0.06, 0.78), std('#2a2d36', { roughness: 0.3 })));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.68), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: true }));
    s.rotation.x = -PI / 2; s.position.y = 0.032; g.add(s);
    g.position.set(x, 1.7, 1.75); g.rotation.y = rz; g.visible = false; scene.add(g);
    R.tablePhones.push({ g, scr, screen: s });
  }
  // світло: денне з вікна + лампи
  const key = sunLight('#fff0dc', 2.6, [18, 12, 3], [0, 0, 0], 12); scene.add(key); scene.add(key.target); R.key = key;
  const hemi = new THREE.HemisphereLight('#ffe6c8', '#8a6a50', 1.6); scene.add(hemi); R.hemi = hemi;
  const amb = new THREE.AmbientLight('#ffffff', 0.35); scene.add(amb); R.amb = amb;
  R.dust = dust(220, [-6, 7, 0.5, 6.5, -4, 4], '#fff0d0', 0.045); scene.add(R.dust);
  // пара над кавомашиною
  R.steam = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, depthWrite: false })); scene.add(s); R.steam.push(s); }
  return { scene, R };
}

// ================= ЛОКАЦІЯ 3: всередині телефона =================
function botModel() {
  const g = new THREE.Group();
  const purple = std('#7a4fa0', { roughness: 0.5 }); const white = std('#faf6ee', { roughness: 0.6 });
  const [c, x] = [document.createElement('canvas'), null]; c.width = c.height = 256; const ctx = c.getContext('2d');
  const T = W.tex(c); T.wrapS = T.wrapT = THREE.ClampToEdgeWrapping;
  const draw = (o = {}) => { ctx.clearRect(0, 0, 256, 256); W.botFace(ctx, 128, 140, 200, o); T.needsUpdate = true; };
  draw();
  const head = W.rbox(1.3, 1.3, 0.5, purple, 0.3); head.position.y = 2.55; g.add(head);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: T, transparent: true, toneMapped: true })); face.position.set(0, 2.5, 0.27); g.add(face);
  const body = M(new THREE.CylinderGeometry(0.42, 0.5, 1.0, 24), purple); body.position.y = 1.4; body.scale.z = 0.6; g.add(body);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 8), INKM); leg.position.set(s * 0.2, 0.5, 0); g.add(leg);
    const shoe = M(new THREE.CapsuleGeometry(0.07, 0.16, 6, 12), std('#5a2a1c')); shoe.rotation.z = PI / 2; shoe.position.set(s * 0.27, 0.07, 0); g.add(shoe);
    const arm = new THREE.Group(); arm.position.set(s * 0.45, 1.75, 0);
    const a = M(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), purple); a.position.set(s * 0.12, -0.3, 0); a.rotation.z = s * 0.35; arm.add(a);
    const gl = M(new THREE.SphereGeometry(0.11, 14, 10), white); gl.position.set(s * 0.25, -0.65, 0); arm.add(gl);
    g.add(arm); g.userData['arm' + s] = arm;
  }
  g.userData.draw = draw;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.scale.set(1, 1, 0.5);
  return g;
}
function wordBlock(text, col = '#faf6ee', w) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.height = 128; c.width = 512; const x = c.getContext('2d');
  x.font = '900 78px Montserrat, DejaVu Sans'; const tw = x.measureText(text).width;
  const ww = w || Math.max(1.0, tw / 512 * 3.2 + 0.5);
  c.width = Math.round(ww / 3.2 * 512); const y = c.getContext('2d');
  y.font = '900 78px Montserrat, DejaVu Sans'; y.fillStyle = '#2a1d17'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(text, c.width / 2, 68);
  const mat = std(col, { roughness: 0.5 });
  const b = W.rbox(ww, 0.85, 0.4, mat, 0.12); g.add(b);
  const t = W.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(ww, 0.85 * (128 / 128) * (c.width ? 1 : 1) * 0.5 * 2 * 0.5 * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  p.scale.y = 0.85 / (ww * 128 / c.width); p.scale.y = (0.85) / 0.85; p.geometry = new THREE.PlaneGeometry(ww, ww * 128 / c.width);
  p.position.z = 0.21; g.add(p);
  g.userData.mat = mat; g.userData.w = ww;
  return g;
}
export function buildBotWorld() {
  const scene = new THREE.Scene(); const R = {};
  scene.background = new THREE.Color('#141a30'); scene.fog = new THREE.Fog('#2a2458', 16, 70);
  { const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#0e1028'); gr.addColorStop(0.5, '#2a2458'); gr.addColorStop(0.62, '#7a4fa0'); gr.addColorStop(0.7, '#2a3a5a'); gr.addColorStop(1, '#0e1028'); g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
    scene.add(skySphere(c, 120)); }
  for (let i = 0; i < 9; i++) { // світні «доріжки» до горизонту
    const ln = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? '#5af0a0' : '#ffd060').multiplyScalar(2.2) }));
    ln.position.set(-16 + i * 4, 0.02, -30); scene.add(ln); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), W.texMat(W.pcbTex(), [4, 4], { rough: 0.55, bump: 0.04 }));
  floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
  // «місто» мікросхем
  const chipM = std('#24262e', { roughness: 0.45 }), pinM = std('#c8ccd2', { metalness: 1, roughness: 0.3 });
  const rnd = (i) => { const v = Math.sin(i * 91.7) * 4375.5; return v - Math.floor(v); };
  for (let i = 0; i < 46; i++) {
    let x = (rnd(i) - 0.5) * 44, z = -4 - rnd(i + 50) * 30;
    if (i % 3 === 0) z = 4 + rnd(i + 7) * 10, x = (rnd(i + 3) - 0.5) * 50;
    if (Math.abs(x) < 6 && z > -9) continue;
    const w = 1.5 + rnd(i + 9) * 3, d = 1.5 + rnd(i + 11) * 3, h = 0.3 + rnd(i + 13) * (i % 5 === 0 ? 3 : 0.8);
    const chip = W.rbox(w, h, d, chipM, 0.06); chip.position.set(x, h / 2, z); scene.add(chip);
    for (let k = 0; k < Math.floor(w / 0.4); k++) for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.3), pinM); p.position.set(x - w / 2 + 0.25 + k * 0.4, 0.06, z + sz * (d / 2 + 0.12)); scene.add(p); }
    if (i % 4 === 0) { const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 8 ? '#5af0a0' : '#ffd060').multiplyScalar(5) })); led.position.set(x, h + 0.1, z); scene.add(led); }
  }
  for (let i = 0; i < 16; i++) { // конденсатори-вежі
    const x = (rnd(i + 200) - 0.5) * 40, z = -6 - rnd(i + 300) * 26; if (Math.abs(x) < 5) continue;
    const h = 1.2 + rnd(i + 400) * 2.5;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, h, 24), std(i % 2 ? '#2f5fa8' : '#24262e', { roughness: 0.4 })); c.position.set(x, h / 2, z); c.castShadow = true; scene.add(c);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 24), pinM); cap.position.set(x, h + 0.03, z); scene.add(cap);
  }
  // рейка речення
  const words = ['Я', 'думаю', 'про'];
  R.blocks = []; let x = -4.2;
  x = -3.0;
  for (const w of words) { const b = wordBlock(w); b.scale.setScalar(0.7); b.userData.w *= 0.7; x += b.userData.w / 2; b.position.set(x, 3.0, 0); x += b.userData.w / 2 + 0.18; scene.add(b); R.blocks.push(b); }
  const slot = W.rbox(2.2, 0.85, 0.3, new THREE.MeshStandardMaterial({ color: '#9fb4ff', transparent: true, opacity: 0.35, roughness: 0.3 }), 0.12);
  slot.scale.setScalar(0.7); slot.position.set(x + 0.77, 3.0, 0); scene.add(slot); R.slot = slot; R.slotX = x + 0.77;
  // стовпчики кандидатів
  R.bars = [];
  const cands = [['тебе', 0.62, '#f2c230'], ['каву', 0.21, '#e07a2e'], ['роботу', 0.09, '#2a9d9b']];
  cands.forEach(([w, p, col], i) => {
    const g = new THREE.Group();
    const bar = W.rbox(1.1, 1, 0.6, std(col, { roughness: 0.5 }), 0.08); bar.position.y = 0.5; g.add(bar);
    const lab = wordBlock(`${w} ${Math.round(p * 100)}%`, '#faf6ee', 2.6); lab.scale.setScalar(0.62); g.add(lab);
    g.position.set(R.slotX - 1.6 + i * 1.6, 0, -2.4); scene.add(g);
    R.bars.push({ g, bar, lab, p, h: p * 5.2, word: w });
  });
  R.chosen = wordBlock('тебе', '#f2c230'); R.chosen.scale.setScalar(0.7); R.chosen.visible = false; scene.add(R.chosen);
  // два боти
  R.botA = botModel(); R.botA.position.set(-1.75, 0, -10); R.botA.rotation.y = 0.45; scene.add(R.botA);
  R.botB = botModel(); R.botB.position.set(1.75, 0, -10); R.botB.rotation.y = -0.45; scene.add(R.botB);
  R.pp = []; for (let i = 0; i < 4; i++) { const b = W.bubble('', { w: 1.1, h: 0.45, col: i % 2 ? '#2f5fa8' : '#faf6ee' }); b.visible = false; scene.add(b); R.pp.push(b); }
  const key = sunLight('#dfe6ff', 2.2, [-6, 14, 10], [0, 0, -4], 16); scene.add(key); scene.add(key.target);
  scene.add(new THREE.HemisphereLight('#8a7ac8', '#1f5a3c', 2.0));
  scene.add(new THREE.AmbientLight('#ffffff', 0.3));
  const g1 = new THREE.PointLight('#5af0a0', 20, 14, 2); g1.position.set(-4, 2, -6); scene.add(g1);
  const g2 = new THREE.PointLight('#ffd060', 20, 14, 2); g2.position.set(6, 2, -2); scene.add(g2);
  R.dust = dust(200, [-12, 12, 0.3, 7, -16, 6], '#9fe8ff', 0.06); scene.add(R.dust);
  return { scene, R };
}
