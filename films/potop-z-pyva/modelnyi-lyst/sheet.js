import * as THREE from 'three';
import { buildCharacter, KOMIRNYK, NACHALNYK } from './chars.js';
import { EXPRESSIONS, drawFace } from './face.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setPixelRatio(1);

// ---------- світло (книга А.2 + відбите світло) ----------
const ONLY = new URLSearchParams(location.search).get('only');
const LOC = {
  studio:   { name: 'студія листа', bg: '#e9dcc6', floor: '#d9c7a6', key: ['#fff1dc', 2.6, [-3, 6, 6]], hemi: ['#fff5e6', '#b89a70', 1.2], amb: 0.3 },
  brewery:  { name: 'Пивоварня', bg: '#6b4a2e', floor: '#7a5a3a', key: ['#ffd9a8', 2.4, [-3, 6, 5]], hemi: ['#ffe8cc', '#6a4a30', 1.1], amb: 0.25, target: [75, 88, 15, 28] },
  street:   { name: 'Вулиця, сутінки', bg: '#3d4a66', floor: '#4a4a52', key: ['#a8bce8', 1.2, [3, 6, 4]], hemi: ['#8a9ac0', '#3a3530', 0.7], amb: 0.15, fill: ['#ffdcbc', 0.7], target: [60, 75, 5, 12] },
  court:    { name: 'Зала присяжних', bg: '#4a2e1e', floor: '#5a3a24', key: ['#ffd8a6', 2.0, [-3, 5, 5]], hemi: ['#ffe4c0', '#4a2a18', 0.8], amb: 0.2, target: [70, 82, 20, 28] },
  office:   { name: 'Контора (фінал)', bg: '#7a6a58', floor: '#6a5640', key: ['#ffe2bc', 2.2, [-3, 6, 5]], hemi: ['#ffe6c8', '#5a4632', 1.0], amb: 0.25, rim: ['#b0c8ff', 1.2, [5, 4, -2]], target: [75, 85, 15, 22] },
};

function makeScene(locKey, overrideBlack = false) {
  const L = LOC[locKey];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(overrideBlack ? '#ffffff' : L.bg);
  const PI = Math.PI;
  const key = new THREE.DirectionalLight(L.key[0], L.key[1] * PI / 2.2);
  key.position.set(...L.key[2]); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -1, near: 0.5, far: 20 });
  scene.add(key);
  scene.add(new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2] * PI / 2.2));
  scene.add(new THREE.AmbientLight('#ffffff', L.amb * PI / 2.2));
  if (L.rim) { const r = new THREE.DirectionalLight(L.rim[0], L.rim[1]); r.position.set(...L.rim[2]); scene.add(r); }
  scene.userData.fill = L.fill;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: L.floor, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  if (!overrideBlack) scene.add(floor);
  // контактна тінь
  const ct = document.createElement('canvas'); ct.width = ct.height = 128;
  const g = ct.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(20,10,5,0.55)'); gr.addColorStop(1, 'rgba(20,10,5,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ct), transparent: true, depthWrite: false }));
  cs.rotation.x = -Math.PI / 2; cs.position.y = 0.005; scene.userData.contact = cs;
  if (!overrideBlack) scene.add(cs);
  return scene;
}

function camFor(scene, target, height, aspect, yaw = 0) {
  const fov = 30;
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 100);
  const dist = (height / 2) / Math.tan(THREE.MathUtils.degToRad(fov / 2)) * 1.12;
  cam.position.set(Math.sin(yaw) * dist, target.y + 0.15, Math.cos(yaw) * dist);
  cam.lookAt(target);
  if (scene.userData.fill) { // тепле підсвічування від камери (ніч/сутінки)
    const f = new THREE.PointLight(scene.userData.fill[0], scene.userData.fill[1] * 30, 0, 2);
    f.position.copy(cam.position).add(new THREE.Vector3(0.5, 0.3, 0)); scene.add(f);
  }
  return cam;
}

// ---------- текстури облич ----------
function faceTextures(spec) {
  const out = {};
  for (const e of EXPRESSIONS) {
    const t = new THREE.CanvasTexture(drawFace(document.createElement('canvas'), e, spec.face));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    out[e] = t;
  }
  return out;
}

// ---------- кадр у клітинку ----------
function shot(scene, cam, w, h, label, parent, extra) {
  renderer.setSize(w, h);
  renderer.render(scene, cam);
  const cell = document.createElement('div'); cell.className = 'cell';
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(renderer.domElement, 0, 0);
  cell.appendChild(c);
  const lb = document.createElement('div'); lb.className = 'lb'; lb.innerHTML = label; cell.appendChild(lb);
  if (extra) extra(ctx, cell);
  parent.appendChild(cell);
  return { ctx, c };
}

// sRGB → CIE L*a*b* (D65)
function lab(r, g, b) {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const R = lin(r), G = lin(g), B = lin(b);
  let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  X = f(X); Y = f(Y); Z = f(Z);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
function measure(ctx, cam, head, w, h) {
  const p = head.localToWorld(new THREE.Vector3(0.0, -0.1, 0.5)).project(cam);
  const x = Math.round((p.x + 1) / 2 * w), y = Math.round((1 - p.y) / 2 * h);
  const d = ctx.getImageData(x - 4, y - 4, 9, 9).data;
  let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4;
  return { lab: lab(r / n, g / n, b / n), x, y };
}

function section(title, note) {
  const s = document.createElement('section');
  s.innerHTML = `<h2>${title}</h2>` + (note ? `<p class="note">${note}</p>` : '');
  const g = document.createElement('div'); g.className = 'grid'; s.appendChild(g);
  document.getElementById('sheet').appendChild(s);
  return g;
}

// ---------- лист ----------
const CHARS = [KOMIRNYK, NACHALNYK];
const FACES = CHARS.map(faceTextures);
const results = [];

function place(spec, faceTex, expr = 'нейтральна', pose = 'stand') {
  const c = buildCharacter(spec, pose);
  c.faceMat.userData.faceMap.value = faceTex[expr];
  return c;
}

// 1. Поворот: −30°, анфас, +30° (картка, обмеження ±35°)
if (!ONLY) {
  const g = section('Анфас і ¾ (картка «печиво», поворот ≤ ±35°)', 'Група сплющена до 0,25 по глибині. Кути камери −30°, 0°, +30°.');
  CHARS.forEach((spec, i) => {
    for (const yaw of [-30, 0, 30]) {
      const sc = makeScene('studio');
      const c = place(spec, FACES[i]); sc.add(c.root);
      const cam = camFor(sc, new THREE.Vector3(0, 1.75, 0), 3.6, 350 / 600, THREE.MathUtils.degToRad(yaw));
      shot(sc, cam, 350, 600, `${spec.name} · ${yaw > 0 ? '+' : ''}${yaw}° · зріст ${c.height.toFixed(2)} H`, g);
    }
  });
}

// 2. Тест чорного силуету
if (!ONLY) {
  const g = section('Тест силуету', 'Обидва головні залиті чорним: розрізняються за 0,5 с (§8.6).');
  const sc = makeScene('studio', true);
  sc.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#000000' });
  CHARS.forEach((spec, i) => { const c = place(spec, FACES[i]); c.root.position.x = i ? 0.85 : -0.75; sc.add(c.root); });
  const cam = camFor(sc, new THREE.Vector3(0, 1.75, 0), 3.6, 600 / 640);
  shot(sc, cam, 600, 640, 'Комірник · Начальник', g);
}

// 3. Чотири пози
if (!ONLY) {
  const g = section('Пози: стоїть, іде, тримає предмет, сидить');
  CHARS.forEach((spec, i) => {
    for (const [pose, nm] of [['stand', 'стоїть'], ['walk', 'іде'], ['hold', 'тримає'], ['sit', 'сидить']]) {
      const sc = makeScene('studio');
      const c = place(spec, FACES[i], pose === 'walk' ? 'усмішка' : 'нейтральна', pose); sc.add(c.root);
      const cam = camFor(sc, new THREE.Vector3(0, 1.6, 0), 3.5, 250 / 440);
      shot(sc, cam, 250, 440, `${spec.name} · ${nm}`, g);
    }
  });
}

// 4. 17 виразів
if (!ONLY) CHARS.forEach((spec, i) => {
  const g = section(`${spec.name}: 17 виразів`, 'Вираз міняється заміною текстури обличчя під кліпанням (§10.6).');
  g.classList.add('faces');
  for (const e of EXPRESSIONS) {
    const sc = makeScene('studio');
    const c = place(spec, FACES[i], e); sc.add(c.root);
    const hp = new THREE.Vector3(); c.head.getWorldPosition(hp); hp.y += 0.08;
    const cam = camFor(sc, hp, 1.45, 1);
    shot(sc, cam, 224, 224, e, g);
  }
});

// 5. Тон голови за локацією + замір
{
  const g = section('Тон голови за локацією (§9.2)', 'Замір L* і b* на щоці. Ціль — коридор книги для кожної локації.');
  CHARS.forEach((spec, i) => {
    for (const k of ['brewery', 'street', 'court', 'office']) {
      const L = LOC[k];
      const sc = makeScene(k);
      const c = place(spec, FACES[i]); sc.add(c.root);
      const hp = new THREE.Vector3(); c.head.getWorldPosition(hp); hp.y -= 0.3;
      const cam = camFor(sc, hp, 2.2, 250 / 330);
      shot(sc, cam, 250, 330, '', g, (ctx, cell) => {
        const m = measure(ctx, cam, c.head, 250, 330);
        const [Ls, , bs] = m.lab; const [l0, l1, b0, b1] = L.target;
        const ok = Ls >= l0 && Ls <= l1 && bs >= b0 && bs <= b1;
        results.push({ who: spec.name, loc: L.name, L: +Ls.toFixed(1), b: +bs.toFixed(1), ok });
        cell.querySelector('.lb').innerHTML = `${spec.name} · ${L.name}<br><b class="${ok ? 'ok' : 'bad'}">L* ${Ls.toFixed(0)} · b* ${bs >= 0 ? '+' : ''}${bs.toFixed(0)}</b> <span class="tg">ціль L* ${l0}–${l1}, b* +${b0}…+${b1}</span>`;
      });
    }
  });
}

window.__results = results;
window.__done = true;
