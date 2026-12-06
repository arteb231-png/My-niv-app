// Декорації «Миколай»: хата (інтер'єр + фасад), вулиця й місто, глобус, сучасна дитяча (§4, Додаток А.11).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { INK } from './chars.js';

let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function noise(x, w, h, n, a, cols) { for (let i = 0; i < n; i++) { x.globalAlpha = a * rnd(); x.fillStyle = cols[(rnd() * cols.length) | 0]; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } x.globalAlpha = 1; }
const std = (o) => new THREE.MeshStandardMaterial(o);

// ---------- процедурні текстури ----------
const plasterTex = (base = '#e9dcc4') => tex(cv(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, 60 + rnd() * 90); g.addColorStop(0, 'rgba(150,120,80,0.10)'); g.addColorStop(1, 'rgba(150,120,80,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } noise(x, w, h, 9000, 0.25, ['#b89f78', '#fff7e6']); x.strokeStyle = 'rgba(110,80,50,0.25)'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); let px = rnd() * w, py = rnd() * h; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (rnd() - 0.5) * 40; py += rnd() * 30; x.lineTo(px, py); } x.stroke(); } }), 2, 1);
const stoneFloorTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#7d6a55'; x.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const sx = c * 85 + (r % 2) * 40 + rnd() * 6, sy = r * 85 + rnd() * 6; x.fillStyle = `hsl(${30 + rnd() * 10},${18 + rnd() * 10}%,${42 + rnd() * 14}%)`; x.beginPath(); x.roundRect(sx + 3, sy + 3, 78, 78, 10); x.fill(); } noise(x, w, h, 12000, 0.3, ['#3a2c20', '#d8c7aa']); }), 4, 4);
const woodTex = (base = '#7b5532', rx = 1, ry = 1) => tex(cv(256, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${40 + rnd() * 30},${22 + rnd() * 15},10,${0.15 + rnd() * 0.25})`; x.lineWidth = 1 + rnd() * 3; x.beginPath(); const px = rnd() * w; x.moveTo(px, 0); x.bezierCurveTo(px + 10, h * 0.3, px - 10, h * 0.6, px + 4, h); x.stroke(); } for (let k = 0; k < w; k += 64) { x.fillStyle = 'rgba(30,18,8,0.55)'; x.fillRect(k, 0, 3, h); } noise(x, w, h, 3000, 0.2, ['#000', '#fff']); }), rx, ry);
const roofTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#9c3f24'; x.fillRect(0, 0, w, h); for (let r = 0; r < 12; r++) for (let c = 0; c < 10; c++) { const sx = c * 52 + (r % 2) * 26, sy = r * 44; const g = x.createLinearGradient(0, sy, 0, sy + 44); g.addColorStop(0, `hsl(${12 + rnd() * 8},55%,${40 + rnd() * 10}%)`); g.addColorStop(1, 'hsl(10,50%,26%)'); x.fillStyle = g; x.beginPath(); x.roundRect(sx + 2, sy, 48, 42, [0, 0, 22, 22]); x.fill(); } noise(x, w, h, 5000, 0.25, ['#2a1208', '#e8a27a']); }), 3, 2);
const cobbleTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#4a4440'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const px = rnd() * w, py = rnd() * h, r = 12 + rnd() * 16; x.fillStyle = `hsl(${25 + rnd() * 20},${8 + rnd() * 10}%,${36 + rnd() * 16}%)`; x.beginPath(); x.ellipse(px, py, r, r * 0.8, rnd() * 3, 0, 7); x.fill(); } noise(x, w, h, 8000, 0.25, ['#000', '#ddd']); }), 30, 30);
const bump = (fn, s = 128) => tex(cv(s, s, fn), 1, 1, false);

// ---------- небо з зорями (без тонмапінгу) ----------
function sky(scene) {
  const g = new THREE.SphereGeometry(4000, 48, 24);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { day: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float day; varying vec3 vP;
      void main(){ float h = clamp(vP.y, -0.1, 1.); vec3 n = mix(vec3(0.16,0.2,0.42), vec3(0.03,0.05,0.16), pow(max(h,0.),0.6));
        vec3 d = mix(vec3(0.95,0.85,0.7), vec3(0.45,0.66,0.92), pow(max(h,0.),0.5)); gl_FragColor = vec4(mix(n, d, day), 1.); }` });
  const s = new THREE.Mesh(g, m); scene.add(s);
  const sp = []; for (let i = 0; i < 1400; i++) { const a = rnd() * Math.PI * 2, e = Math.asin(0.05 + rnd() * 0.95); sp.push(Math.cos(a) * Math.cos(e) * 3800, Math.sin(e) * 3800, Math.sin(a) * Math.cos(e) * 3800); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: new THREE.Color(1.4, 1.4, 1.6), fog: false, transparent: true }));
  scene.add(stars);
  return { dome: s, mat: m, stars };
}
function glowTex(soft = 2) { return tex(cv(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25 / soft, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); })); }

// ---------- мішечок із золотом ----------
export function makePouch() {
  const g = new THREE.Group();
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), std({ color: '#b8864a', roughness: 0.9, bumpMap: bump((x, w, h) => { x.fillStyle = '#888'; x.fillRect(0, 0, w, h); noise(x, w, h, 3000, 0.6, ['#000', '#fff']); }), bumpScale: 0.05 }));
  sack.scale.set(1, 1.1, 0.95); sack.castShadow = true; g.add(sack);
  const neck = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 14), std({ color: '#a8763c', roughness: 0.9 })); neck.position.y = 0.1; neck.rotation.x = Math.PI; g.add(neck);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 18), std({ color: '#c0392b', roughness: 0.6 })); tie.rotation.x = Math.PI / 2; tie.position.y = 0.085; g.add(tie);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.05, 14), std({ color: '#a8763c', roughness: 0.9 })); top.position.y = 0.125; g.add(top);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.005, 20), std({ color: '#ffcf4a', metalness: 1, roughness: 0.25, emissive: '#ffb000', emissiveIntensity: 0.6 }));
  coin.position.set(0.02, 0.135, 0.02); coin.rotation.x = 1.2; g.add(coin);
  const ol = new THREE.Mesh(new THREE.SphereGeometry(0.093, 16, 12), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); ol.scale.copy(sack.scale); g.add(ol);
  return g;
}
// панчоха: профіль-трубка з «носком»
function makeStocking(color, stripe) {
  const c = cv(128, 256, (x, w, h) => { x.fillStyle = color; x.fillRect(0, 0, w, h); x.fillStyle = stripe; for (let y = 20; y < h; y += 46) x.fillRect(0, y, w, 14); x.fillStyle = '#f3ead6'; x.fillRect(0, 0, w, 36); });
  const shape = new THREE.Shape(); shape.moveTo(-0.07, 0); shape.lineTo(0.07, 0); shape.lineTo(0.07, -0.3); shape.quadraticCurveTo(0.07, -0.4, 0.17, -0.42); shape.quadraticCurveTo(0.22, -0.46, 0.17, -0.5); shape.lineTo(-0.02, -0.5); shape.quadraticCurveTo(-0.08, -0.48, -0.07, -0.38); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 10 }); geo.translate(0, 0, -0.035);
  const uv = geo.attributes.uv; const p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 0.1) * 3, (p.getY(i) + 0.5) * 2);
  const m = new THREE.Mesh(geo, std({ map: tex(c), roughness: 0.95 })); m.castShadow = true;
  const ol = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); ol.scale.setScalar(1.06); ol.position.set(-0.004, 0.012, 0); m.add(ol);
  const g = new THREE.Group(); g.add(m); return g;
}

// ---------- хата (інтер'єр + фасад) ----------
function wallWithHoles(len, hgt, th, holes, mat) {   // стіна вздовж X з прорізами [x0,x1,y0,y1]
  const g = new THREE.Group(); const xs = [-len / 2, len / 2];
  const add = (x0, x1, y0, y1) => { if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return; const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, th), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m); };
  const hs = holes.slice().sort((a, b) => a[0] - b[0]); let cx = xs[0];
  for (const [x0, x1, y0, y1] of hs) { add(cx, x0, 0, hgt); add(x0, x1, 0, y0); add(x0, x1, y1, hgt); cx = x1; }
  add(cx, xs[1], 0, hgt); return g;
}

export function buildSets(scene) {
  const S = {}; const glow = glowTex();
  S.sky = sky(scene); S.glow = glow;
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(6), color: new THREE.Color(4, 4, 3.6), fog: false, depthWrite: false })); moonSpr.scale.setScalar(160); moonSpr.position.set(-900, 1300, -2600); scene.add(moonSpr);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(0.3, 0.38, 0.65), fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(900); halo.position.copy(moonSpr.position); scene.add(halo);
  S.moon = [moonSpr, halo];

  // --- хата ---
  const L = 5.2, D = 4.4, Hh = 2.7, T = 0.25;
  const plaster = std({ map: plasterTex(), roughness: 0.92, bumpMap: bump((x, w, h) => { x.fillStyle = '#777'; x.fillRect(0, 0, w, h); noise(x, w, h, 4000, 0.5, ['#000', '#fff']); }), bumpScale: 0.04 });
  const exterior = std({ map: plasterTex('#f1ece2'), roughness: 0.9 });
  const house = new THREE.Group(); scene.add(house); S.house = house;
  const WIN = [-1.6, -0.8, 1.0, 1.9], DOOR = [0.55, 1.5, 0, 2.0];
  const front = wallWithHoles(L, Hh, T, [WIN, DOOR], plaster); front.position.z = D / 2; house.add(front);
  const back = wallWithHoles(L, Hh, T, [], plaster); back.position.z = -D / 2; house.add(back);
  for (const s of [-1, 1]) { const w = wallWithHoles(D + T, Hh, T, s > 0 ? [[-0.6, 0.4, 1.0, 1.8]] : [], plaster); w.rotation.y = Math.PI / 2; w.position.x = s * L / 2; house.add(w); }
  // зовнішня «шуба» фасаду (світліша)
  const facade = wallWithHoles(L + 0.04, Hh, 0.02, [WIN, DOOR], exterior); facade.position.z = D / 2 + T / 2 + 0.011; house.add(facade);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L, D), std({ map: stoneFloorTex(), roughness: 0.85, bumpMap: bump((x, w, h) => { x.fillStyle = '#999'; x.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { x.fillStyle = '#ccc'; x.fillRect(c * 21 + 1, r * 21 + 1, 19, 19); } }), bumpScale: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; house.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(L, D), std({ map: woodTex('#5e3f24', 4, 2), roughness: 0.8 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = Hh; ceil.castShadow = true; house.add(ceil);
  const beamMat = std({ map: woodTex('#4e331c'), roughness: 0.75 });
  for (let i = -2; i <= 2; i++) { const b = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.18, D, 2, 0.02), beamMat); b.position.set(i * 1.05, Hh - 0.09, 0); b.castShadow = true; house.add(b); }
  // дах
  const roofMat = std({ map: roofTex(), roughness: 0.7, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L + 0.8, 0.08, D / 2 / Math.cos(0.5) + 0.5), roofMat); r.position.set(0, Hh + 0.62, s * (D / 4 + 0.1)); r.rotation.x = s * 0.5; r.castShadow = true; house.add(r); }
  const gable = new THREE.Shape(); gable.moveTo(-D / 2, 0); gable.lineTo(D / 2, 0); gable.lineTo(0, 1.25); gable.closePath();
  for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: T, bevelEnabled: false }), exterior); gm.rotation.y = Math.PI / 2; gm.position.set(s * L / 2 - T / 2, Hh, 0); house.add(gm); }
  // вікно: рама + віконниці (анімуються) + шибка
  const frameMat = std({ map: woodTex('#5a3a1e'), roughness: 0.7 });
  const wx = (WIN[0] + WIN[1]) / 2, wy = (WIN[2] + WIN[3]) / 2, ww = WIN[1] - WIN[0], wh = WIN[3] - WIN[2];
  for (const [w, h, x, y] of [[ww + 0.12, 0.08, wx, WIN[2]], [ww + 0.12, 0.08, wx, WIN[3]], [0.07, wh, WIN[0], wy], [0.07, wh, WIN[1], wy], [0.04, wh, wx, wy], [ww, 0.04, wx, wy]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, T + 0.08), frameMat); m.position.set(x, y, D / 2); house.add(m); }
  S.shutters = [];
  for (const s of [-1, 1]) {   // віконниці зсередини: закриті — щільно, відкриті — до стіни
    const pv = new THREE.Group(); pv.position.set(wx + s * ww / 2, wy, D / 2 - T / 2 - 0.03); house.add(pv);
    const sh = new THREE.Mesh(new RoundedBoxGeometry(ww / 2, wh, 0.04, 2, 0.01), std({ map: woodTex('#6b4526'), roughness: 0.75 })); sh.position.x = -s * ww / 4; sh.castShadow = true; pv.add(sh);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, wh * 0.9, 0.02), frameMat); bar.position.set(-s * ww / 4, 0, -0.03); pv.add(bar);
    S.shutters.push([pv, s]);
  }
  S.WIN = { x: wx, y: wy, z: D / 2 };
  // двері (петля зліва)
  const dPiv = new THREE.Group(); dPiv.position.set(DOOR[0], 0, D / 2); house.add(dPiv);
  const door = new THREE.Mesh(new RoundedBoxGeometry(DOOR[1] - DOOR[0], DOOR[3] - 0.02, 0.07, 2, 0.015), std({ map: woodTex('#6b4526', 1, 1), roughness: 0.75 })); door.position.set((DOOR[1] - DOOR[0]) / 2, (DOOR[3]) / 2, 0); door.castShadow = true; dPiv.add(door);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 16), std({ color: '#3a3a3a', metalness: 0.8, roughness: 0.4 })); ring.position.set(0.78, 1.0, 0.05); dPiv.add(ring);
  S.door = dPiv; S.DOOR = DOOR;
  // піч із димарем (ліворуч у глибині)
  const clay = std({ map: plasterTex('#efe6d6'), roughness: 0.95 });
  const oven = new THREE.Group(); oven.position.set(-1.75, 0, -1.55); house.add(oven);
  const ob = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.15, 1.1, 4, 0.12), clay); ob.position.y = 0.575; ob.castShadow = ob.receiveShadow = true; oven.add(ob);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24, 0, Math.PI), std({ color: '#140a05', emissive: '#ff6a1a', emissiveIntensity: 0.0 })); mouth.position.set(0.0, 0.45, 0.556); oven.add(mouth); S.ovenMouth = mouth;
  const mouthLow = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.12), mouth.material); mouthLow.position.set(0, 0.39, 0.556); oven.add(mouthLow);
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), std({ color: '#ff5a10', emissive: '#ff7a20', emissiveIntensity: 3 })); ember.scale.set(1.4, 0.4, 0.8); ember.position.set(0, 0.36, 0.45); oven.add(ember); S.ember = ember;
  const stack = new THREE.Mesh(new RoundedBoxGeometry(0.6, 3.4, 0.6, 3, 0.06), clay); stack.position.set(-0.1, 2.6, -0.15); stack.castShadow = true; oven.add(stack);
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.62, 0.5, 4, 1), clay); hood.rotation.y = Math.PI / 4; hood.position.set(-0.1, 1.38, -0.05); oven.add(hood);
  const cap = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.12, 0.8, 2, 0.03), std({ color: '#8a3a22', roughness: 0.8 })); cap.position.set(-0.1, 4.3, -0.15); oven.add(cap);
  S.chimneyTop = new THREE.Vector3(-1.85, 4.45, -1.7); S.chimneyIn = new THREE.Vector3(-1.75, 1.35, -1.2);
  for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06 + rnd() * 0.03, 0.05, 0.12 + rnd() * 0.08, 12), std({ color: ['#9c5a32', '#6e4a2a', '#c9b48a'][i % 3], roughness: 0.8 })); p.position.set(-0.6 + i * 0.18, 1.2, 0.2 + rnd() * 0.1); p.castShadow = true; oven.add(p); }
  // мотузка з трьома панчохами перед піччю
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.5, 6), std({ color: '#c9b48a', roughness: 1 })); rope.rotation.z = Math.PI / 2; rope.position.set(-1.6, 1.55, -0.88); house.add(rope);
  for (const s of [-1, 1]) { const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.58, 8), frameMat); peg.position.set(-1.6 + s * 0.76, 0.79, -0.88); peg.castShadow = true; house.add(peg); }
  S.stockings = [['#c0392b', '#f3ead6'], ['#2e7d4f', '#f3ead6'], ['#2f5fa8', '#f3ead6']].map(([c, st], i) => { const s = makeStocking(c, st); s.position.set(-2.05 + i * 0.45, 1.55, -0.88); house.add(s); return s; });
  S.stockPos = S.stockings.map((s) => s.position.clone().add(new THREE.Vector3(0.02, -0.15, 0)));
  // скриня для посагу (праворуч)
  const chest = new THREE.Group(); chest.position.set(1.55, 0, -1.05); chest.rotation.y = -0.3; house.add(chest);
  const chestMat = std({ map: woodTex('#8a4f2a'), roughness: 0.65 });
  const cb = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.55, 0.6, 3, 0.03), chestMat); cb.position.y = 0.3; cb.castShadow = cb.receiveShadow = true; chest.add(cb);
  const inside = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.5), std({ color: '#2a170c', roughness: 1 })); inside.position.y = 0.12; chest.add(inside);
  const hollow = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.52), std({ color: '#3a2212', roughness: 1, side: THREE.BackSide })); hollow.position.y = 0.36; chest.add(hollow);
  const lidP = new THREE.Group(); lidP.position.set(0, 0.575, -0.3); chest.add(lidP);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.1, 0.62, 3, 0.03), chestMat); lid.position.set(0, 0.04, 0.3); lid.castShadow = true; lidP.add(lid);
  const iron = std({ color: '#b8932a', metalness: 0.45, roughness: 0.6 });
  for (const x of [-0.35, 0.35]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.57, 0.62), iron); band.position.set(x, 0.3, 0); chest.add(band); const lb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.64), iron); lb.position.set(x, 0.04, 0.3); lidP.add(lb); }
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.03), iron); lock.position.set(0, 0.48, 0.31); chest.add(lock);
  S.chestLid = lidP; S.chest = chest;
  // павутинка в скрині (дотеп «порожньо»)
  const web = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ map: tex(cv(256, 192, (x) => { x.strokeStyle = 'rgba(240,240,240,0.9)'; x.lineWidth = 2; for (let a = 0; a < 8; a++) { x.beginPath(); x.moveTo(128, 96); x.lineTo(128 + Math.cos(a * 0.8) * 140, 96 + Math.sin(a * 0.8) * 110); x.stroke(); } for (let r = 20; r < 120; r += 22) { x.beginPath(); x.ellipse(128, 96, r, r * 0.78, 0, 0, 7); x.stroke(); } })), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  web.position.set(0.25, 0.4, -0.05); web.rotation.y = 0.2; chest.add(web);
  // стіл, лава, табурет, свічка, глечик
  const table = new THREE.Group(); table.position.set(-0.1, 0, -1.45); house.add(table);
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.07, 0.75, 2, 0.02), std({ map: woodTex('#8a5f36'), roughness: 0.7 })); top.position.y = 0.76; top.castShadow = top.receiveShadow = true; table.add(top);
  for (const [x, z] of [[-0.58, -0.3], [0.58, -0.3], [-0.58, 0.3], [0.58, 0.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.74, 0.07), frameMat); l.position.set(x, 0.37, z); l.castShadow = true; table.add(l); }
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std({ color: '#b5653a', roughness: 0.7, side: THREE.DoubleSide })); bowl.position.set(-0.3, 0.9, 0); table.add(bowl);
  const jug = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.11, 0.08], [0.09, 0.2], [0.05, 0.26], [0.06, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 18), std({ color: '#c97b45', roughness: 0.6 })); jug.position.set(0.35, 0.795, 0.1); jug.castShadow = true; table.add(jug);
  const bench = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.06, 0.3, 2, 0.02), std({ map: woodTex('#7b5532'), roughness: 0.7 })); bench.position.set(-0.1, 0.45, -0.8); bench.castShadow = true; house.add(bench);
  for (const x of [-0.5, 0.5]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.24), frameMat); bl.position.set(-0.1 + x, 0.22, -0.8); house.add(bl); }
  const stool = new THREE.Group(); stool.position.set(-0.62, 0, 0.62); house.add(stool); S.stool = stool;
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), std({ map: woodTex('#7b5532'), roughness: 0.7 })); seat.position.y = 0.45; seat.castShadow = true; stool.add(seat);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.46, 8), frameMat); l.position.set(Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13); l.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); stool.add(l); }
  const candle = new THREE.Group(); candle.position.set(0.0, 0.795, 0.25); table.add(candle);
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.16, 12), std({ color: '#f3ead6', roughness: 0.6 })); cw.position.y = 0.08; candle.add(cw);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.015, 16), std({ color: '#8c6a3a', metalness: 0.6, roughness: 0.4 })); candle.add(plate);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), std({ color: '#ffd27a', emissive: '#ffb43a', emissiveIntensity: 6 })); flame.scale.set(1, 1.9, 1); flame.position.y = 0.185; candle.add(flame);
  S.candle = candle; S.flame = flame;
  // ткацький килимок, ікона-рушник на стіні, полиця з глечиками
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), std({ map: tex(cv(256, 160, (x, w, h) => { x.fillStyle = '#8c2a22'; x.fillRect(0, 0, w, h); for (let y = 10; y < h; y += 24) { x.fillStyle = ['#e0b040', '#2e5a8a', '#f3ead6'][(y / 24 | 0) % 3]; x.fillRect(0, y, w, 8); } })), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.3, 0.005, 0.5); rug.receiveShadow = true; house.add(rug);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.22), frameMat); shelf.position.set(1.9, 1.75, -2.08); house.add(shelf);
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.08, 0.06], [0.05, 0.16], [0.04, 0.2]].map(([a, b]) => new THREE.Vector2(a, b)), 14), std({ color: ['#b5653a', '#e9dcc4', '#3f6db3', '#c97b45'][i], roughness: 0.6 })); p.position.set(1.55 + i * 0.24, 1.77, -2.08); p.castShadow = true; house.add(p); }
  // ліжко доньок (праворуч уздовж стіни) — сюжетне «тут живуть»
  const bed = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.45, 0.9, 3, 0.05), std({ map: woodTex('#6b4526'), roughness: 0.7 })); bed.position.set(2.0, 0.225, 0.9); bed.rotation.y = Math.PI / 2; bed.castShadow = true; house.add(bed);
  const quilt = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.12, 0.85, 3, 0.05), std({ map: tex(cv(256, 128, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.fillStyle = ['#c0392b', '#f3ead6', '#2e5a8a', '#e0b040'][(i + j) % 4]; x.fillRect(i * 32, j * 32, 32, 32); } })), roughness: 1 })); quilt.position.set(2.0, 0.5, 0.9); quilt.rotation.y = Math.PI / 2; house.add(quilt);
  // вуличне світло, яке падає крізь вікно і двері (див. main)
  S.dims = { L, D, Hh, T };

  // --- вулиця й місто ---
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), std({ map: cobbleTex(), roughness: 0.9, bumpMap: bump((x, w, h) => { x.fillStyle = '#555'; x.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { x.fillStyle = '#aaa'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 6, 5 + rnd() * 4, 0, 0, 7); x.fill(); } }), bumpScale: 0.06 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.005; ground.receiveShadow = true; scene.add(ground); S.ground = ground;
  ground.material.bumpMap.repeat.set(30, 30); ground.material.bumpMap.wrapS = ground.material.bumpMap.wrapT = THREE.RepeatWrapping;
  // сусідні будинки: вікна-«лампи», що засвічуються
  S.winLights = []; S.neighborWins = [];
  const houseColors = ['#f1ece2', '#efe0c8', '#e8d6bc', '#f4e9d8', '#dfe6e8'];
  const winGeo = new THREE.PlaneGeometry(0.6, 0.75);
  function smallHouse(x, z, ry, w, d, h, near) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std({ map: plasterTex(houseColors[(rnd() * 5) | 0]), roughness: 0.9 })); b.position.y = h / 2; b.castShadow = near; b.receiveShadow = true; g.add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.1, 4, 1), std({ map: roofTex(), roughness: 0.7 })); r.rotation.y = Math.PI / 4; r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); r.position.y = h + 0.55; g.add(r);
    const n = Math.max(1, Math.round(w / 1.6));
    for (let i = 0; i < n; i++) {
      const wm = new THREE.MeshStandardMaterial({ color: '#1a1410', emissive: new THREE.Color('#ffb25a'), emissiveIntensity: 0, roughness: 0.4 });
      const wn = new THREE.Mesh(winGeo, wm); wn.position.set(-w / 2 + (i + 0.5) * w / n, h * 0.58, d / 2 + 0.01); g.add(wn);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.87), std({ color: '#5a3a1e', roughness: 0.8 })); fr.position.copy(wn.position); fr.position.z -= 0.005; g.add(fr);
      const wp = new THREE.Vector3(); wn.getWorldPosition(wp);
      S.winLights.push({ mat: wm, pos: g.localToWorld(wn.position.clone()), near, dist: Math.hypot(x, z) });
      if (near) S.neighborWins.push({ mesh: wn, group: g, mat: wm });
    }
    return g;
  }
  // ряд навпроти й сусіди поруч
  for (const [x, z, ry, w] of [[-6.5, 0, 0, 4.2], [6.8, 0, 0, 4.4], [-4.2, 9, Math.PI, 4.6], [1.8, 9.2, Math.PI, 4.0], [7.6, 9, Math.PI, 4.4], [-10.5, 9.4, Math.PI, 3.8]]) smallHouse(x, z, ry, w, 4, 2.9 + rnd() * 0.8, true);
  // місто: схили навколо, сотні будиночків
  for (let i = 0; i < 520; i++) {
    const a = rnd() * Math.PI * 2, r = 16 + Math.pow(rnd(), 0.7) * 150;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8 + 6;
    if (Math.abs(x) < 13 && z > -6 && z < 14) continue;
    const g = smallHouse(x, z, Math.round(rnd() * 4) * Math.PI / 2 + (rnd() - 0.5) * 0.2, 2.5 + rnd() * 2.5, 2.5 + rnd() * 2, 2.4 + rnd() * 1.6, false);
    g.position.y = Math.max(0, (r - 30) * 0.12);
  }
  for (const w of S.winLights) w.pos.y += 0;
  // далекі пагорби
  const hills = new THREE.Mesh(new THREE.CylinderGeometry(700, 720, 120, 64, 1, true), std({ color: '#1d2a44', roughness: 1, side: THREE.BackSide }));
  hills.position.y = 30; scene.add(hills); S.hills = hills;
  // вуличний ліхтар біля хати (вогник у кліті)
  const lampPost = new THREE.Group(); lampPost.position.set(-3.6, 0, 3.4); scene.add(lampPost);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 10), std({ color: '#2b2b30', metalness: 0.6, roughness: 0.5 })); pole.position.y = 1.3; pole.castShadow = true; lampPost.add(pole);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), std({ color: '#ffd27a', emissive: '#ffae4a', emissiveIntensity: 4 })); lantern.position.y = 2.72; lampPost.add(lantern);
  S.lantern = lantern;
  // дим із димаря (спрайти)
  S.smoke = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#8a8f9a', transparent: true, opacity: 0.0, depthWrite: false })); scene.add(s); S.smoke.push(s); }
  // хмарка сажі (спрайти навколо Миколая/в печі)
  S.soot = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#2a2422', transparent: true, opacity: 0, depthWrite: false })); scene.add(s); S.soot.push(s); }
  // міль, що вилітає зі скрині
  S.moth = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(cv(128, 128, (x) => { x.fillStyle = '#d8ccb0'; x.strokeStyle = INK; x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(64 + s * 30, 54, 30, 22, s * 0.5, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.ellipse(64 + s * 22, 84, 18, 14, -s * 0.4, 0, 7); x.fill(); x.stroke(); } x.fillStyle = '#6b5a44'; x.beginPath(); x.ellipse(64, 66, 8, 26, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(60, 42); x.lineTo(48, 20); x.moveTo(68, 42); x.lineTo(80, 20); x.stroke(); })), transparent: true, depthWrite: false }));
  S.moth.scale.setScalar(0.12); scene.add(S.moth);

  // --- глобус (окремий «світ» далеко від хати) ---
  const GL0 = new THREE.Vector3(8000, 0, 0); S.globeC = GL0;
  const earthTex = tex(cv(1024, 512, (x, w, h) => {
    x.fillStyle = '#1f4f8a'; x.fillRect(0, 0, w, h);
    const blobs = [[0.18, 0.32, 0.12, 0.12], [0.25, 0.62, 0.06, 0.16], [0.5, 0.3, 0.07, 0.09], [0.53, 0.55, 0.07, 0.15], [0.68, 0.32, 0.17, 0.12], [0.8, 0.68, 0.06, 0.05], [0.56, 0.27, 0.04, 0.03]];
    for (const [cx, cy, rx, ry] of blobs) for (let i = 0; i < 70; i++) { x.fillStyle = `hsl(${70 + rnd() * 45},${22 + rnd() * 12}%,${30 + rnd() * 10}%)`; x.beginPath(); x.ellipse((cx + (rnd() - 0.5) * rx * 1.6) * w, (cy + (rnd() - 0.5) * ry * 1.6) * h, rx * w * (0.2 + rnd() * 0.3), ry * h * (0.2 + rnd() * 0.3), rnd() * 3, 0, 7); x.fill(); }
    x.fillStyle = '#eef3f8'; x.fillRect(0, 0, w, 26); x.fillRect(0, h - 30, w, 30);
    noise(x, w, h, 20000, 0.2, ['#0a2a50', '#7fb0e0']);
  }), 1, 1);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(10, 96, 64), std({ map: earthTex, roughness: 0.75, metalness: 0.0 }));
  earth.position.copy(GL0); scene.add(earth); S.earth = earth;
  const ol = new THREE.Mesh(new THREE.SphereGeometry(10.12, 64, 48), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); earth.add(ol);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(10.6, 64, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.6, 1.2), transparent: true, opacity: 0.18, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })); earth.add(atm);
  // золоті іскри «таємниця розлітається світом»: точки на суші
  const pts = [], seeds = [];
  const UA = new THREE.Vector3().setFromSphericalCoords(10.05, Math.PI * 0.30, Math.PI * 0.64); seeds.push(UA);
  for (let i = 0; i < 900; i++) { const v = new THREE.Vector3().setFromSphericalCoords(10.06, Math.PI * (0.2 + rnd() * 0.55), rnd() * Math.PI * 2); pts.push(v); }
  pts.sort((a, b) => a.distanceTo(UA) - b.distanceTo(UA));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((v) => [v.x, v.y, v.z]), 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(new Array(pts.length * 3).fill(0), 3));
  S.sparks = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.7, map: glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  earth.add(S.sparks); S.sparkDist = pts.map((v) => v.distanceTo(UA)); S.UA = UA;
  const sp2 = []; for (let i = 0; i < 2500; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(300 + rnd() * 200).add(GL0); sp2.push(v.x, v.y, v.z); }
  const sg2 = new THREE.BufferGeometry(); sg2.setAttribute('position', new THREE.Float32BufferAttribute(sp2, 3));
  scene.add(new THREE.Points(sg2, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, color: new THREE.Color(1.5, 1.5, 1.7), fog: false })));

  // --- сучасна дитяча ---
  const RC = new THREE.Vector3(-8000, 0, 0); S.roomC = RC;
  const room = new THREE.Group(); room.position.copy(RC); scene.add(room); S.room = room;
  const wallpaper = std({ map: tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#2f4a6e'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,230,150,0.5)'; for (let i = 0; i < 18; i++) { const px = rnd() * w, py = rnd() * h; x.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 2.513 - 1.57; x.lineTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9); const b = a + 1.256; x.lineTo(px + Math.cos(b) * 4, py + Math.sin(b) * 4); } x.fill(); } }), 4, 2), roughness: 0.9 });
  const RW = 4.2, RD = 3.8, RH = 2.6;
  const rf = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), std({ map: woodTex('#a0764a', 6, 2), roughness: 0.6 })); rf.rotation.x = -Math.PI / 2; rf.receiveShadow = true; room.add(rf);
  const rb = wallWithHoles(RW, RH, 0.15, [[-0.3, 0.9, 1.0, 2.1]], wallpaper); rb.position.z = -RD / 2; room.add(rb);
  for (const s of [-1, 1]) { const w = wallWithHoles(RD, RH, 0.15, [], wallpaper); w.rotation.y = Math.PI / 2; w.position.x = s * RW / 2; room.add(w); }
  const rc = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), std({ color: '#e8e4dc', roughness: 1 })); rc.rotation.x = Math.PI / 2; rc.position.y = RH; room.add(rc);
  // вікно зі снігом надворі
  const snowView = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.3), new THREE.MeshBasicMaterial({ map: tex(cv(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0c1636'); g.addColorStop(1, '#2a3f78'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#dfe8f5'; x.beginPath(); x.moveTo(0, h * 0.8); x.quadraticCurveTo(w * 0.5, h * 0.7, w, h * 0.82); x.lineTo(w, h); x.lineTo(0, h); x.fill(); for (let i = 0; i < 6; i++) { x.fillStyle = '#ffc86a'; x.fillRect(20 + i * 40, h * 0.6 + (i % 2) * 10, 8, 10); } x.fillStyle = '#ffffff'; for (let i = 0; i < 120; i++) { x.beginPath(); x.arc(rnd() * w, rnd() * h, 1 + rnd() * 2, 0, 7); x.fill(); } })), toneMapped: true }));
  snowView.position.set(0.3, 1.55, -RD / 2 - 0.2); room.add(snowView);
  for (const [w, h, x, y] of [[1.28, 0.06, 0.3, 1.0], [1.28, 0.06, 0.3, 2.1], [0.06, 1.1, -0.3, 1.55], [0.06, 1.1, 0.9, 1.55], [0.04, 1.1, 0.3, 1.55]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), std({ color: '#f3f0ea', roughness: 0.6 })); m.position.set(x, y, -RD / 2); room.add(m); }
  S.snow = []; for (let i = 0; i < 60; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false })); s.scale.setScalar(0.03); room.add(s); S.snow.push([s, rnd(), rnd(), rnd()]); }
  // ліжко з подушкою, ковдрою
  const rbed = new THREE.Group(); rbed.position.set(-0.6, 0, -0.6); room.add(rbed); S.rbed = rbed;
  const frame2 = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.4, 2.0, 3, 0.05), std({ color: '#e8e0d0', roughness: 0.6 })); frame2.position.y = 0.2; rbed.add(frame2);
  const head2 = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.9, 0.08, 3, 0.03), std({ color: '#e8e0d0', roughness: 0.6 })); head2.position.set(0, 0.45, -1.0); rbed.add(head2);
  const mattress = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.18, 1.9, 3, 0.06), std({ color: '#f4f1ea', roughness: 0.9 })); mattress.position.y = 0.48; rbed.add(mattress);
  const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.16, 0.4, 4, 0.07), std({ color: '#fdfbf6', roughness: 0.9 })); pillow.position.set(0, 0.64, -0.72); pillow.rotation.x = -0.15; pillow.castShadow = pillow.receiveShadow = true; rbed.add(pillow); S.pillow = pillow;
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.14, 1.35, 4, 0.06), std({ map: tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#c0392b'; x.fillRect(0, 0, w, h); x.fillStyle = '#f3ead6'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { x.beginPath(); x.arc(i * 32 + 16, j * 32 + 16, 6, 0, 7); x.fill(); } })), roughness: 0.95 })); blanket.position.set(0, 0.62, 0.25); blanket.castShadow = blanket.receiveShadow = true; rbed.add(blanket);
  const gift = new THREE.Group(); gift.position.set(0.22, 0.68, -0.52); gift.rotation.y = 0.3; rbed.add(gift); S.gift = gift;
  const gb = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.12, 0.16, 2, 0.015), std({ color: '#2e7d4f', roughness: 0.5 })); gb.castShadow = true; gift.add(gb);
  for (const r of [0, Math.PI / 2]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.125, 0.025), std({ color: '#f2c94c', metalness: 0.4, roughness: 0.4 })); rib.rotation.y = r; gift.add(rib); }
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.03, 0.01, 40, 6, 2, 3), std({ color: '#f2c94c', metalness: 0.4, roughness: 0.4 })); bow.position.y = 0.08; gift.add(bow);
  const st2 = makeStocking('#c0392b', '#f3ead6'); st2.position.set(0.58, 0.95, -0.95); st2.rotation.y = -Math.PI / 2; rbed.add(st2); S.st2 = st2;
  S.choc = []; for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 20), std({ color: '#ffcf4a', metalness: 1, roughness: 0.25, emissive: '#ffa000', emissiveIntensity: 0.5 })); c.rotation.x = Math.PI / 2 - 0.3; c.position.set(0.02, 0.02 + i * 0.03, 0.0); st2.add(c); S.choc.push(c); }
  // тумбочка з нічником і листівкою
  const nst = new THREE.Group(); nst.position.set(0.35, 0, -1.4); room.add(nst);
  const nb = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.55, 0.4, 2, 0.03), std({ color: '#d9c7a8', roughness: 0.6 })); nb.position.y = 0.275; nb.castShadow = true; nst.add(nb);
  const lampB = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), std({ color: '#ffe2a8', emissive: '#ffb45a', emissiveIntensity: 2.5 })); lampB.position.set(-0.15, 0.64, -0.06); nst.add(lampB); S.nightLamp = lampB;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), std({ roughness: 0.8 })); card.position.set(0.13, 0.69, 0.08); card.rotation.set(-0.15, -0.35, 0); nst.add(card); S.cardMesh = card; S.nst = nst;
  // настінний календар «6 ГРУДНЯ»
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.5), std({ map: tex(cv(256, 300, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0392b'; x.fillRect(0, 0, w, 70); x.fillStyle = '#ffffff'; x.font = '900 46px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('ГРУДЕНЬ', w / 2, 52); x.fillStyle = '#2a1d17'; x.font = '900 170px Inter, sans-serif'; x.fillText('6', w / 2, 240); x.strokeStyle = '#2a1d17'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); })), roughness: 0.8 }));
  cal.position.set(-0.6, 1.5, -RD / 2 + 0.085); room.add(cal); S.cal = cal;
  // гірлянда
  S.garland = []; for (let i = 0; i < 26; i++) { const u = i / 25; const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), std({ color: '#fff', emissive: new THREE.Color(['#ff6a4a', '#ffd25a', '#6ad0ff', '#8aff8a'][i % 4]), emissiveIntensity: 3 })); b.position.set(-RW / 2 + 0.3 + u * (RW - 0.6), RH - 0.25 - Math.sin(u * Math.PI * 3) * 0.12 - 0.1, -RD / 2 + 0.1); room.add(b); S.garland.push(b); }
  return S;
}
