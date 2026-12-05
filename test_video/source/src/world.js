// Світ: нічне море, маяк із лантерною, корабель. Стилізований реалізм (§3, §4, §5).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const F = 19.2;                       // підлога лантерни
export const LENS = new THREE.Vector3(0, 20.78, 0);
export const SHIP_POS = new THREE.Vector3(-5.3, 0, -26.8);
export const MOON_DIR = new THREE.Vector3(-0.36, 0.26, -1).normalize();

// ---------- процедурні текстури ----------
function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function tex(canvas, rep = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function noise(ctx, w, h, n, a, cols) { for (let i = 0; i < n; i++) { ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = a * rnd(); ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } ctx.globalAlpha = 1; }

function towerTex() {   // червоно-білі смуги + кладка + патьоки
  const c = cv(1024, 1024, (x, w, h) => {
    const band = h / 4;
    for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#e7e1d4' : '#d04a3e'; x.fillRect(0, i * band, w, band); }
    x.strokeStyle = 'rgba(40,20,20,0.35)'; x.lineWidth = 2;
    for (let y = 0; y < h; y += 16) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let k = (y / 16) % 2 ? 0 : 24; k < w; k += 48) { x.beginPath(); x.moveTo(k, y); x.lineTo(k, y + 16); x.stroke(); } }
    for (let i = 0; i < 70; i++) { const px = rnd() * w, py = rnd() * h; const g = x.createLinearGradient(px, py, px, py + 120); g.addColorStop(0, 'rgba(60,50,40,0.35)'); g.addColorStop(1, 'rgba(60,50,40,0)'); x.fillStyle = g; x.fillRect(px, py, 3 + rnd() * 6, 120); }
    noise(x, w, h, 6000, 0.25, ['#000', '#fff']);
  });
  return tex(c, [3, 1]);
}
function grayBump(w, h, fn) { return tex(cv(w, h, fn), [1, 1], false); }
function plateTex() {   // рифлена підлога
  return tex(cv(256, 256, (x, w, h) => {
    x.fillStyle = '#4b4f55'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#6d727a'; x.lineWidth = 5; x.lineCap = 'round';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); const a = (i + j) % 2 ? 0.7 : -0.7; const cx = i * 32 + 16, cy = j * 32 + 16; x.moveTo(cx - 9 * Math.cos(a), cy - 9 * Math.sin(a)); x.lineTo(cx + 9 * Math.cos(a), cy + 9 * Math.sin(a)); x.stroke(); }
    noise(x, w, h, 2500, 0.3, ['#222', '#999']);
  }), [6, 6]);
}
function panelTex() {   // панелі з заклепками
  return tex(cv(512, 128, (x, w, h) => {
    x.fillStyle = '#7a2a22'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { x.strokeStyle = '#3d1410'; x.lineWidth = 4; x.strokeRect(i * 64 + 3, 6, 58, h - 12); for (const [px, py] of [[10, 14], [54, 14], [10, h - 14], [54, h - 14]]) { x.beginPath(); x.arc(i * 64 + px, py, 3.5, 0, 7); x.fillStyle = '#c0654f'; x.fill(); } }
    noise(x, w, h, 3000, 0.3, ['#200', '#a55']);
  }), [6, 1]);
}
function planksTex() {
  return tex(cv(512, 512, (x, w, h) => {
    for (let i = 0; i < 8; i++) { x.fillStyle = ['#8a6238', '#7a5530', '#93693d', '#71502d'][i % 4]; x.fillRect(0, i * 64, w, 64); x.fillStyle = '#3a2614'; x.fillRect(0, i * 64, w, 4); for (let k = 0; k < 40; k++) { x.strokeStyle = 'rgba(50,30,15,0.35)'; x.lineWidth = 1.5; x.beginPath(); const yy = i * 64 + 8 + rnd() * 52; x.moveTo(0, yy); x.bezierCurveTo(w * 0.3, yy + rnd() * 6 - 3, w * 0.6, yy + rnd() * 6 - 3, w, yy); x.stroke(); } x.fillStyle = '#2a1a0c'; x.beginPath(); x.arc(rnd() * w, i * 64 + 32, 4, 0, 7); x.fill(); }
  }), [2, 1]);
}
function lensTex() {    // кільця лінзи Френеля
  return tex(cv(64, 512, (x, w, h) => {
    for (let y = 0; y < h; y += 16) { const g = x.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#fff6d8'); g.addColorStop(0.5, '#ffb84a'); g.addColorStop(1, '#6b3a10'); x.fillStyle = g; x.fillRect(0, y, w, 16); }
  }), [8, 1]);
}
function dialTex() {
  return tex(cv(512, 512, (x, w) => {
    x.fillStyle = '#efe6cf'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
    x.lineWidth = 14; x.strokeStyle = '#2a1d17'; x.stroke();
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; const r1 = i % 5 ? 215 : 190; x.lineWidth = i % 5 ? 4 : 10; x.beginPath(); x.moveTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1); x.lineTo(256 + Math.cos(a) * 235, 256 + Math.sin(a) * 235); x.stroke(); }
    x.fillStyle = '#2a1d17'; x.font = 'bold 58px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    [['XII', 0], ['III', 90], ['VI', 180], ['IX', 270]].forEach(([s, d]) => { const a = (d - 90) * Math.PI / 180; x.fillText(s, 256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150); });
  }));
}
export function chartTex() {    // морська карта: напис ≤ 5 слів, збігається з диктором
  return tex(cv(900, 640, (x, w, h) => {
    x.fillStyle = '#ead9ae'; x.fillRect(0, 0, w, h);
    noise(x, w, h, 5000, 0.18, ['#8a6a3a', '#fff']);
    x.fillStyle = '#9fc2c9'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, 170); x.bezierCurveTo(700, 210, 560, 140, 420, 190); x.bezierCurveTo(300, 230, 150, 160, 0, 210); x.fill();
    x.strokeStyle = '#2a1d17'; x.lineWidth = 6; x.stroke();
    x.setLineDash([16, 14]); x.lineWidth = 5; x.strokeStyle = '#6b4a2a'; x.beginPath(); x.moveTo(150, 600); x.bezierCurveTo(230, 560, 280, 520, 330, 470); x.moveTo(330, 470); x.bezierCurveTo(420, 400, 520, 330, 600, 300); x.stroke(); x.setLineDash([]);
    // маяк-значок із двома променями
    x.fillStyle = '#b3322b'; x.beginPath(); x.moveTo(600, 300); x.lineTo(640, 300); x.lineTo(632, 230); x.lineTo(608, 230); x.fill(); x.lineWidth = 5; x.strokeStyle = '#2a1d17'; x.stroke();
    x.strokeStyle = '#d89a1a'; x.lineWidth = 9; for (const a of [-0.35, 0.35]) { x.beginPath(); x.moveTo(620, 225); x.lineTo(620 + Math.cos(a - Math.PI / 2) * 70, 225 + Math.sin(a - Math.PI / 2) * 70); x.stroke(); }
    x.fillStyle = '#2a1d17'; x.font = '900 80px Inter, sans-serif'; x.textAlign = 'left'; x.fillText('2 СПАЛАХИ', 110, 345);
    // шпилька «ВИ ТУТ»
    x.fillStyle = '#d23a2c'; x.beginPath(); x.arc(330, 460, 26, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#2a1d17'; x.stroke();
    x.beginPath(); x.moveTo(330, 486); x.lineTo(330, 530); x.stroke();
    x.fillStyle = '#2a1d17'; x.font = '900 70px Inter, sans-serif'; x.fillText('ВИ ТУТ', 380, 492);
    x.lineWidth = 10; x.strokeStyle = '#7a5a30'; x.strokeRect(5, 5, w - 10, h - 10);
  }));
}
export function glowTex(soft = 2) {
  return tex(cv(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2 / soft, 'rgba(255,255,255,0.8)'); g.addColorStop(0.5, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), [1, 1], false);
}
export function contactTex() {
  return tex(cv(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.55, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), [1, 1], false);
}
function cloudTex() {
  return tex(cv(512, 256, (x) => {
    for (let i = 0; i < 70; i++) { const cx = 60 + rnd() * 390, cy = 120 + rnd() * 50 - Math.abs(cx - 256) * 0.08, r = 18 + rnd() * 42; const g = x.createRadialGradient(cx, cy - r * 0.5, 0, cx, cy, r); g.addColorStop(0, 'rgba(160,178,220,0.45)'); g.addColorStop(0.5, 'rgba(70,90,145,0.35)'); g.addColorStop(1, 'rgba(50,70,125,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
  }), [1, 1]);
}
function hillsTex() {
  return tex(cv(2048, 256, (x, w, h) => {
    x.fillStyle = '#16213f'; x.beginPath(); x.moveTo(0, h);
    for (let i = 0; i <= 64; i++) { const px = i / 64 * w; x.lineTo(px, 120 + Math.sin(i * 0.7) * 30 + Math.sin(i * 1.9) * 14 + rnd() * 8); }
    x.lineTo(w, h); x.fill();
    for (let i = 0; i < 70; i++) { x.fillStyle = rnd() > 0.3 ? '#ffc874' : '#ffe9b0'; x.fillRect(rnd() * w, 175 + rnd() * 50, 3, 3); }   // вікна села
  }), [1, 1]);
}

const std = (o) => new THREE.MeshStandardMaterial(o);

// ---------- побудова ----------
export function buildWorld(scene, renderer) {
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const metal = (color, r = 0.32) => std({ color, metalness: 0.85, roughness: r, envMap: env, envMapIntensity: 0.35 });
  const W = {};
  scene.fog = new THREE.FogExp2('#24386a', 0.0042);

  // небо: градієнт + сяйво біля місяця
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { moon: { value: MOON_DIR } },
    vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vd; uniform vec3 moon;
      void main(){ float h = clamp(vd.y,0.,1.);
        vec3 c = mix(vec3(0.075,0.13,0.30), vec3(0.012,0.024,0.075), pow(h,0.55));
        c += vec3(0.10,0.13,0.22) * exp(-abs(vd.y)*9.);
        float m = max(dot(vd, moon),0.); c += vec3(0.30,0.36,0.55)*pow(m,60.) + vec3(0.06,0.08,0.14)*pow(m,6.);
        gl_FragColor = vec4(c,1.); }`,
  }));
  scene.add(sky);
  // зірки
  const sp = []; const sc = [];
  for (let i = 0; i < 900; i++) { const a = rnd() * Math.PI * 2, y = 0.05 + rnd() * 0.95; const r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 850, y * 850, Math.sin(a) * r * 850); const b = 0.6 + rnd() * (rnd() > 0.93 ? 4 : 1.2); sc.push(b, b, b * 1.1); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false })));
  // місяць
  const glow = glowTex(3);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(8), color: new THREE.Color(5, 5, 4.4), fog: false, depthWrite: false }));
  moon.position.copy(MOON_DIR).multiplyScalar(820); moon.scale.set(34, 34, 1); scene.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(0.35, 0.42, 0.7), fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(moon.position); halo.scale.set(230, 230, 1); scene.add(halo);
  // хмари
  const ct = cloudTex();
  for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, fog: false, depthWrite: false, opacity: 0.92, color: '#8a9ccc' })); const a = -2.3 + rnd() * 1.6; s.position.set(Math.cos(a) * 700, 120 + rnd() * 180, Math.sin(a) * 700); s.scale.set(330 + rnd() * 200, 140 + rnd() * 60, 1); scene.add(s); }
  // далекий берег із вогниками села
  const hills = new THREE.Mesh(new THREE.PlaneGeometry(1500, 90), new THREE.MeshBasicMaterial({ map: hillsTex(), transparent: true, color: '#7f8fb8' }));
  hills.position.set(0, 18, -340); scene.add(hills);

  // море
  const seaGeo = new THREE.PlaneGeometry(900, 900, 230, 230); seaGeo.rotateX(-Math.PI / 2); seaGeo.translate(0, 0, -200);
  W.seaBase = seaGeo.attributes.position.array.slice();
  W.sea = new THREE.Mesh(seaGeo, std({ color: '#0f2a52', roughness: 0.46, metalness: 0.0, envMap: env, envMapIntensity: 0.12 }));
  W.sea.receiveShadow = true; scene.add(W.sea);
  // іскри місячної доріжки
  const gp = []; W.glitN = 260;
  for (let i = 0; i < W.glitN; i++) { const d = 20 + rnd() * 300; const sx = MOON_DIR.x / Math.hypot(MOON_DIR.x, MOON_DIR.z), sz = MOON_DIR.z / Math.hypot(MOON_DIR.x, MOON_DIR.z); gp.push(sx * d + (rnd() - 0.5) * d * 0.16, 0.12, sz * d + (rnd() - 0.5) * 6); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(new Array(W.glitN * 3).fill(1), 3));
  W.glitter = new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.55, vertexColors: true, map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  W.glitter.material.color = new THREE.Color(3.2, 3.2, 3.6); scene.add(W.glitter);

  // острів
  const rockMat = std({ color: '#596070', roughness: 0.95, flatShading: true, bumpMap: grayBump(128, 128, (x) => { x.fillStyle = '#888'; x.fillRect(0, 0, 128, 128); noise(x, 128, 128, 4000, 0.8, ['#000', '#fff']); }), bumpScale: 0.08 });
  for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, r = 3 + rnd() * 6; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + rnd() * 2.2, 1), rockMat); m.position.set(Math.cos(a) * r, -0.6 + rnd() * 1.4, Math.sin(a) * r); m.scale.y = 0.6 + rnd() * 0.5; m.rotation.set(rnd() * 3, rnd() * 3, 0); m.castShadow = m.receiveShadow = true; scene.add(m); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 6.5, 2.2, 28), rockMat); base.position.y = 0.4; scene.add(base);

  // вежа
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.4, 17.7, 48, 1), std({ map: towerTex(), roughness: 0.8, bumpMap: grayBump(64, 64, (x) => { x.fillStyle = '#777'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#444'; for (let y = 0; y < 64; y += 8) x.fillRect(0, y, 64, 1); }), bumpScale: 0.03 }));
  tower.position.y = 1.5 + 17.7 / 2; tower.castShadow = tower.receiveShadow = true; scene.add(tower);
  for (const [y, a] of [[6, 0.6], [11, 2.2], [15.5, 4.1]]) {   // віконця, одне тепле
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.9), new THREE.MeshStandardMaterial({ color: '#0a0f1e', emissive: y === 11 ? new THREE.Color('#ffb060') : new THREE.Color('#000'), emissiveIntensity: 2.2 }));
    const r = 3.4 - (y - 1.5) / 17.7 + 0.03; win.position.set(Math.sin(a) * r, y, Math.cos(a) * r); win.rotation.y = a; scene.add(win);
  }
  const iron = std({ color: '#262b33', metalness: 0.6, roughness: 0.45, envMap: env, envMapIntensity: 0.3 });
  const corbel = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 2.4, 0.7, 48), std({ color: '#5a1f1a', roughness: 0.6 })); corbel.position.y = 18.75; scene.add(corbel);
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, 0.22, 64), iron); gallery.position.y = F - 0.1; gallery.receiveShadow = gallery.castShadow = true; scene.add(gallery);
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.0, 6), iron); p.position.set(Math.sin(a) * 3.25, F + 0.5, Math.cos(a) * 3.25); scene.add(p); }
  for (const y of [F + 0.5, F + 1.0]) { const r = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.035, 6, 96), iron); r.rotation.x = Math.PI / 2; r.position.y = y; scene.add(r); }
  // лантерна
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.6, 64, 1, true), std({ map: panelTex(), roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.2 }));
  wall.position.y = F + 0.3; wall.receiveShadow = true; scene.add(wall);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(2.58, 2.58, 2.0, 64, 1, true), new THREE.MeshStandardMaterial({ color: '#a8c8ff', transparent: true, opacity: 0.1, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false, envMap: env, envMapIntensity: 0.6 }));
  glass.position.y = F + 1.6; scene.add(glass);
  const brass = metal('#c49a45', 0.3);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.0, 0.07), iron); b.position.set(Math.sin(a) * 2.6, F + 1.6, Math.cos(a) * 2.6); b.rotation.y = a; b.castShadow = true; scene.add(b); }
  for (const y of [F + 0.6, F + 1.6, F + 2.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.045, 6, 96), iron); r.rotation.x = Math.PI / 2; r.position.y = y; scene.add(r); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.72, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: '#8f261f', metalness: 0.35, roughness: 0.42, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.4 }));
  dome.position.y = F + 2.6; dome.scale.y = 0.75; dome.castShadow = true; scene.add(dome);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 12), brass); ball.position.y = F + 2.6 + 2.15; scene.add(ball);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), iron); rod.position.y = ball.position.y + 0.7; scene.add(rod);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.58, 64), std({ map: plateTex(), roughness: 0.6, metalness: 0.5, envMap: env, envMapIntensity: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = F + 0.005; floor.receiveShadow = true; scene.add(floor);

  // постамент і лінза
  const green = std({ color: '#2f4d3e', roughness: 0.5, metalness: 0.4, envMap: env, envMapIntensity: 0.3 });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.46, 0.98, 32), green); ped.position.set(0, F + 0.49, 0); ped.castShadow = ped.receiveShadow = true; scene.add(ped);
  for (const y of [F + 0.12, F + 0.95]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y < F + 0.5 ? 0.45 : 0.35, 0.03, 8, 48), brass); r.rotation.x = Math.PI / 2; r.position.y = y; scene.add(r); }
  const lt = lensTex();
  W.lens = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.25, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#ffe2a8', map: lt, emissive: new THREE.Color('#ffb24a'), emissiveMap: lt, emissiveIntensity: 0.55, roughness: 0.15, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
  W.lens.position.copy(LENS); scene.add(W.lens);
  for (const y of [LENS.y - 0.66, LENS.y + 0.66]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 40), brass); r.position.y = y; scene.add(r); }
  W.core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(4, 3, 1.8), depthWrite: false, blending: THREE.AdditiveBlending }));
  W.core.position.copy(LENS); W.core.scale.set(0.5, 0.5, 1); scene.add(W.core);
  W.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(2, 1.4, 0.7), depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  W.lampGlow.position.copy(LENS); W.lampGlow.scale.set(9, 9, 1); scene.add(W.lampGlow);

  // годинниковий механізм: шафка, циферблат, шестерні, корба
  const cab = new THREE.Mesh(new RoundedBoxGeometry(0.62, 1.25, 0.36, 3, 0.04), green); cab.position.set(0.38, F + 0.625, 0.55); cab.castShadow = cab.receiveShadow = true; scene.add(cab);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.17, 48), std({ map: dialTex(), roughness: 0.5 })); dial.position.set(0.42, F + 1.02, 0.735); scene.add(dial);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.018, 8, 48), brass); bezel.position.copy(dial.position); scene.add(bezel);
  W.hands = [];
  for (const [len, w] of [[0.13, 0.012], [0.09, 0.02]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.006), std({ color: '#1a1410' })); h.geometry.translate(0, len / 2, 0); h.position.set(0.42, F + 1.02, 0.745); scene.add(h); W.hands.push(h); }
  W.gears = [];
  const gearGeo = (R, n) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? R * 0.84 : R; const a2 = (i + 1) / (n * 2) * Math.PI * 2; if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); s.lineTo(Math.cos(a) * r, Math.sin(a) * r); s.lineTo(Math.cos(a2) * r, Math.sin(a2) * r); } const hole = new THREE.Path(); hole.absarc(0, 0, R * 0.22, 0, Math.PI * 2, true); s.holes.push(hole); return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }); };
  for (const [x, y, R, n, sp] of [[0.3, F + 0.62, 0.13, 18, 1], [0.5, F + 0.48, 0.085, 12, -1.53], [0.52, F + 0.73, 0.06, 9, -2.17]]) {
    const g = new THREE.Mesh(gearGeo(R, n), brass); g.position.set(x, y, 0.735); g.castShadow = true; scene.add(g); W.gears.push([g, sp]);
  }
  W.crankC = new THREE.Vector3(0.14, F + 0.84, 0.82);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 10), brass); axle.rotation.x = Math.PI / 2; axle.position.set(0.14, F + 0.84, 0.77); scene.add(axle);
  W.crank = new THREE.Group(); W.crank.position.copy(W.crankC); scene.add(W.crank);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.17, 0.025), brass); arm.position.y = 0.085; W.crank.add(arm);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 10), std({ color: '#5a2e14', roughness: 0.5 })); knob.rotation.x = Math.PI / 2; knob.position.set(0, 0.16, 0.055); W.crank.add(knob);
  // реквізит лантерни: табурет із журналом і ліхтарем, маслянка, відро, ганчірка
  const wood = std({ color: '#7b5532', roughness: 0.7 });
  const stool = new THREE.Group(); stool.position.set(-1.45, F, 0.25); scene.add(stool);
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), wood); seat.position.y = 0.5; stool.add(seat);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.5, 6), wood); l.position.set(Math.cos(a) * 0.16, 0.25, Math.sin(a) * 0.16); stool.add(l); }
  const book = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.04, 0.22, 2, 0.01), std({ color: '#6e1f1a', roughness: 0.6 })); book.position.set(0.02, 0.545, 0.02); book.rotation.y = 0.3; stool.add(book);
  const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.18, 12), new THREE.MeshStandardMaterial({ color: '#ffd28a', emissive: '#ff9a3c', emissiveIntensity: 3 })); lan.position.set(-0.1, 0.62, -0.08); stool.add(lan);
  const lanCap = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.07, 12), iron); lanCap.position.set(-0.1, 0.745, -0.08); stool.add(lanCap);
  W.handLamp = new THREE.PointLight('#ff9a3c', 1.6, 2.5, 2); W.handLamp.position.set(-1.55, F + 0.7, 0.17); scene.add(W.handLamp);
  const can = new THREE.Group(); can.position.set(1.15, F, 1.05); scene.add(can);
  const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 18), metal('#9a8f74', 0.4)); cb.position.y = 0.13; cb.castShadow = true; can.add(cb);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.3, 8), metal('#9a8f74', 0.4)); spout.position.set(0.12, 0.3, 0); spout.rotation.z = -0.9; can.add(spout);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 18, 1, true), metal('#6f7780', 0.5)); bucket.material.side = THREE.DoubleSide; bucket.position.set(-1.2, F + 0.15, 1.35); scene.add(bucket);
  const rag = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), std({ color: '#c9c1a8', roughness: 1, flatShading: true })); rag.scale.set(1.3, 0.35, 1); rag.position.set(-1.05, F + 0.04, 1.65); scene.add(rag);
  W.ct = contactTex();

  // промінь маяка (адитивний конус) — до корабля
  const beamLen = 34;
  const beamGeo = new THREE.CylinderGeometry(4.5, 0.45, beamLen, 32, 1, true); beamGeo.translate(0, -beamLen / 2, 0); beamGeo.rotateX(-Math.PI / 2);
  W.beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec3 vp; varying vec3 vn; varying vec3 vw; void main(){ vp = position; vn = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vw = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: `uniform float k; varying vec3 vp; varying vec3 vn; varying vec3 vw;
      void main(){ float along = clamp(vp.z / ${beamLen.toFixed(1)}, 0., 1.); float edge = pow(abs(dot(vn, vw)), 1.6);
        gl_FragColor = vec4(vec3(1.0,0.86,0.6) * k * edge * (1.-along) * (1.-along), 1.); }`,
  }));
  W.beam.position.copy(LENS); W.beam.lookAt(new THREE.Vector3(SHIP_POS.x, 1.6, SHIP_POS.z + 0.6)); scene.add(W.beam);
  W.spot = new THREE.SpotLight('#ffe9c2', 0, 80, 0.13, 0.6, 2); W.spot.position.copy(LENS); W.spot.target.position.set(SHIP_POS.x, 1.5, SHIP_POS.z); scene.add(W.spot, W.spot.target);

  // далекі маяки: кожен блимає по-своєму
  W.far = [];
  for (const [x, z, h, pat] of [[-95, -215, 13, 'long'], [5, -250, 15, 'triple']]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, h, 16), std({ color: '#c9c2b4', roughness: 0.8 })); t.position.set(x, h / 2, z); scene.add(t);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(5, 4, 2.6), depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(x, h + 0.6, z); s.scale.set(16, 16, 1); scene.add(s);
    W.far.push([s, pat]);
  }

  // корабель
  const ship = new THREE.Group(); ship.position.copy(SHIP_POS); ship.rotation.y = 0.18; scene.add(ship); W.ship = ship;
  const hs = new THREE.Shape(); hs.moveTo(-3.3, 1.0); hs.lineTo(3.0, 1.0); hs.quadraticCurveTo(3.7, 1.1, 3.95, 1.4); hs.lineTo(3.3, 0.15); hs.quadraticCurveTo(2.4, -0.6, 1.4, -0.6); hs.lineTo(-2.8, -0.5); hs.quadraticCurveTo(-3.4, -0.3, -3.5, 0.35); hs.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hs, { depth: 2.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 3 }); hullGeo.translate(0, 0, -1.15);
  const hull = new THREE.Mesh(hullGeo, std({ color: '#1f5f4f', roughness: 0.55, envMap: env, envMapIntensity: 0.25 })); hull.castShadow = hull.receiveShadow = true; ship.add(hull);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.12, 2.62), std({ color: '#ece4d0', roughness: 0.6 })); stripe.position.set(0.2, 0.86, 0); ship.add(stripe);
  const water = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 2.58), std({ color: '#9a2c22', roughness: 0.6 })); water.position.set(0.0, 0.08, 0); ship.add(water);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.25), std({ map: planksTex(), roughness: 0.75 })); deck.rotation.x = -Math.PI / 2; deck.position.set(-0.1, 1.13, 0); deck.receiveShadow = true; ship.add(deck);
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.45, 1.8, 3, 0.08), std({ color: '#e3dac4', roughness: 0.6 })); cabin.position.set(-1.75, 1.13 + 0.72, 0); cabin.castShadow = cabin.receiveShadow = true; ship.add(cabin);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(1.95, 0.14, 2.05, 2, 0.05), std({ color: '#8c2a22', roughness: 0.5 })); roof.position.set(-1.75, 2.66, 0); roof.castShadow = true; ship.add(roof);
  for (const x of [-2.15, -1.35]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.42), new THREE.MeshStandardMaterial({ color: '#201208', emissive: '#ffb45a', emissiveIntensity: 1.1 })); w.position.set(x, 2.05, 0.91); ship.add(w); const fr = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.5, 0.03), std({ color: '#5a3a1e' })); fr.position.set(x, 2.05, 0.9); ship.add(fr); }
  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 10, 24), std({ color: '#e8562a', roughness: 0.5 })); buoy.position.set(-0.88, 1.85, 0.55); buoy.rotation.y = Math.PI / 2; ship.add(buoy);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), wood); mast.position.set(1.25, 1.13 + 2.1, -0.2); mast.castShadow = true; ship.add(mast);
  const shipLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 6 })); shipLamp.position.set(1.25, 4.4, -0.05); ship.add(shipLamp);
  W.shipLight = new THREE.PointLight('#ffb766', 9, 9, 2); W.shipLight.position.set(1.15, 4.1, 0.25); ship.add(W.shipLight);
  for (const [z, c] of [[0.85, '#2cff7a'], [-0.85, '#ff3030']]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(4) })); n.position.set(-0.85, 2.72, z); ship.add(n); }
  const coil = new THREE.Group(); coil.position.set(2.2, 1.13, 0.4); ship.add(coil);
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.24 - i * 0.02, 0.035, 6, 24), std({ color: '#c8b48a', roughness: 0.9 })); r.rotation.x = Math.PI / 2; r.position.y = 0.035 + i * 0.06; coil.add(r); }
  const crate = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.42, 0.5, 2, 0.03), wood); crate.position.set(2.6, 1.34, -0.55); crate.castShadow = true; ship.add(crate);
  return W;
}

// хвилі моря + іскри
export function animateSea(W, t) {
  const p = W.sea.geometry.attributes.position.array, b = W.seaBase;
  for (let i = 0; i < p.length; i += 3) {
    const x = b[i], z = b[i + 2];
    p[i + 1] = 0.16 * Math.sin(0.21 * x + 0.13 * z + 1.3 * t) + 0.1 * Math.sin(0.37 * z - 0.2 * x + 1.9 * t) + 0.05 * Math.sin(0.9 * x + 0.7 * z + 2.7 * t) + 0.025 * Math.sin(1.7 * z - 1.3 * x + 3.6 * t);
  }
  W.sea.geometry.attributes.position.needsUpdate = true; W.sea.geometry.computeVertexNormals();
  const c = W.glitter.geometry.attributes.color.array;
  for (let i = 0; i < W.glitN; i++) { const v = Math.max(0, Math.sin(t * (3 + (i % 7)) + i * 1.7)); const k = Math.pow(v, 6); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
  W.glitter.geometry.attributes.color.needsUpdate = true;
}
