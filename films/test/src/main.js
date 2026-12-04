// Тестове відео «Тостер і лід» (12 с) за книгою правил «Картки у 3D», ред. 13.
// Один дубль (місце + час) — 0 жорстких склейок; камера живе: shot / push / дихання.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildKitchen } from './world.js';
import { makeBoy } from './rig.js';
import { rng, canvasTex, track, antic, clamp, lerp, easeSine, easeOutBack, OUT } from './tex.js';

const Q = new URLSearchParams(location.search);
const SCALE = parseFloat(Q.get('scale') || '1');
const W = Math.round(1080 * SCALE), H = Math.round(1920 * SCALE);
const FPS = 30, DURATION = 12.0;

// ---------- рендерер ----------
const glc = document.getElementById('gl');
glc.width = W; glc.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.82;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1a1410');
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.18;

const camera = new THREE.PerspectiveCamera(70, W / H, 0.05, 40);

// ---------- світло: пресет «Інтер'єр, лампи» (§4.2) + холодне вікно ----------
const hemi = new THREE.HemisphereLight('#ffe2b8', '#3a2a1a', 0.42); scene.add(hemi);
const key = new THREE.SpotLight('#ffb86b', 15, 7, 0.95, 0.65, 2);   // лампа над островом — ключ
key.position.set(-0.05, 2.02, -1.27);
key.target.position.set(-0.05, 0.9, -1.3);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.radius = 4;
scene.add(key, key.target);
const win = new THREE.DirectionalLight('#8fa8ff', 0.9);              // холодне заповнення з вікна
win.position.set(-2.2, 2.4, -3.4); win.target.position.set(-0.2, 1.0, -1.4);
win.castShadow = true; win.shadow.mapSize.set(1024, 1024); win.shadow.camera.left = -3; win.shadow.camera.right = 3; win.shadow.camera.top = 3; win.shadow.camera.bottom = -3; win.shadow.radius = 6; win.shadow.bias = -0.0005;
scene.add(win, win.target);
const faceFill = new THREE.PointLight('#ffcf9c', 0.55, 3, 2); faceFill.position.set(0.2, 1.6, -0.6); scene.add(faceFill); // тепле заповнення з боку камери
const flash = new THREE.PointLight('#fff1dc', 0, 5, 2); scene.add(flash);
const slotLight = new THREE.PointLight('#ff7a2a', 0, 1.2, 2); scene.add(slotLight);

// ---------- світ ----------
const K = buildKitchen(scene);
const TOP = K.islandTop;

// ---------- тостер (сюжетний предмет) ----------
const TX = 0.06, TZ = -1.3;
const toaster = new THREE.Group(); toaster.position.set(TX, TOP, TZ); scene.add(toaster);
const chrome = new THREE.MeshStandardMaterial({ color: '#dfe3e6', metalness: 1, roughness: 0.16, envMap: envTex, envMapIntensity: 1.4 });
const bodyMat = new THREE.MeshStandardMaterial({ color: '#7fc9b5', roughness: 0.28, metalness: 0.05 });
const tb = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.2, 0.17, 4, 0.04), bodyMat); tb.position.y = 0.11; tb.castShadow = tb.receiveShadow = true; toaster.add(tb);
const strip = new THREE.Mesh(new RoundedBoxGeometry(0.304, 0.03, 0.174, 3, 0.012), chrome); strip.position.y = 0.06; toaster.add(strip);
for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.012, 10), new THREE.MeshStandardMaterial({ color: '#222' })); f.position.set(sx * 0.11, 0.006, 0.05); toaster.add(f); const f2 = f.clone(); f2.position.z = -0.05; toaster.add(f2); }
const slotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) });
const slots = [-0.055, 0.055].map((x) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.004, 0.125), slotMat); s.position.set(x, 0.211, 0); toaster.add(s); return s; });
const lever = new THREE.Mesh(new RoundedBoxGeometry(0.035, 0.02, 0.05, 2, 0.008), chrome); lever.position.set(0.168, 0.17, 0); toaster.add(lever);
// сонячні «іскри» на хромі (HDR)
const spark = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.003, 0.002), new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 7.5, 6.5) })); spark.position.set(-0.01, 0.073, 0.088); toaster.add(spark);
// табло температури
const dispCv = document.createElement('canvas'); dispCv.width = 256; dispCv.height = 128;
const dispTex = new THREE.CanvasTexture(dispCv); dispTex.colorSpace = THREE.SRGBColorSpace;
const dispMat = new THREE.MeshBasicMaterial({ map: dispTex, color: new THREE.Color(2.2, 2.2, 2.2) });
const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.065), dispMat); disp.position.set(-0.02, 0.135, 0.0872); toaster.add(disp);
const dispFrame = new THREE.Mesh(new RoundedBoxGeometry(0.145, 0.08, 0.008, 2, 0.004), new THREE.MeshStandardMaterial({ color: '#2a1d17', roughness: 0.3 })); dispFrame.position.set(-0.02, 0.135, 0.082); toaster.add(dispFrame);
let dispLast = '';
function drawDisplay(txt, col) {
  const k = txt + col; if (k === dispLast) return; dispLast = k;
  const c = dispCv.getContext('2d');
  c.fillStyle = '#05110c'; c.fillRect(0, 0, 256, 128);
  c.fillStyle = col; c.font = '900 84px "Inter Display Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(txt, 128, 68);
  dispTex.needsUpdate = true;
}

// ---------- кухонний таймер на полиці (друге табло: секунди йдуть) ----------
const timCv = document.createElement('canvas'); timCv.width = 256; timCv.height = 96;
const timTex = new THREE.CanvasTexture(timCv); timTex.colorSpace = THREE.SRGBColorSpace;
const timer = new THREE.Group(); timer.position.set(0.3, 1.69, -2.58); scene.add(timer);
const tbody = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.08, 0.06, 3, 0.015), new THREE.MeshStandardMaterial({ color: '#e8c04a', roughness: 0.35 })); tbody.castShadow = true; timer.add(tbody);
const tscr = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), new THREE.MeshBasicMaterial({ map: timTex, color: new THREE.Color(2, 2, 2) })); tscr.position.z = 0.031; timer.add(tscr);
let timLast = '';
function drawTimer(t) {
  const s = Math.floor(t); const txt = `00:${String(s).padStart(2, '0')}`; if (txt === timLast) return; timLast = txt;
  const c = timCv.getContext('2d'); c.fillStyle = '#1a0a06'; c.fillRect(0, 0, 256, 96);
  c.fillStyle = '#ff5a3a'; c.font = '900 64px "Inter Display Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 128, 52); timTex.needsUpdate = true;
}

// ---------- кубик льоду і тост ----------
const ice = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.055, 0.055, 3, 0.012), new THREE.MeshStandardMaterial({ color: '#c9ecff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.85, emissive: '#6fb7e0', emissiveIntensity: 0.25, envMap: envTex, envMapIntensity: 2 }));
ice.castShadow = true; scene.add(ice);
const iceGlint = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.004, 0.002), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) })); iceGlint.position.set(0.0, 0.018, 0.029); ice.add(iceGlint);

const toastTex = canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#9a6a35'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, [70, 70, 24, 24]); c.fill();
  c.fillStyle = '#d8c08a'; c.beginPath(); c.roundRect(22, 22, w - 44, h - 44, [56, 56, 14, 14]); c.fill();
  const r = rng(3); for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(150,110,60,${r() * 0.35})`; c.beginPath(); c.arc(30 + r() * (w - 60), 30 + r() * (h - 60), 2 + r() * 4, 0, 7); c.fill(); }
  // мокрі плями
  for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(120,150,170,0.28)'; c.beginPath(); c.ellipse(50 + r() * 150, 60 + r() * 140, 16 + r() * 22, 10 + r() * 16, r() * 3, 0, 7); c.fill(); }
  c.strokeStyle = OUT; c.lineWidth = 6; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, [70, 70, 24, 24]); c.stroke();
});
const toast = new THREE.Group(); scene.add(toast);
const toastGeo = new THREE.BoxGeometry(0.115, 0.125, 0.018, 1, 6, 1); toastGeo.translate(0, 0.0625, 0);
const toastMesh = new THREE.Mesh(toastGeo, [
  new THREE.MeshStandardMaterial({ color: '#9a6a35' }), new THREE.MeshStandardMaterial({ color: '#9a6a35' }), new THREE.MeshStandardMaterial({ color: '#9a6a35' }), new THREE.MeshStandardMaterial({ color: '#9a6a35' }),
  new THREE.MeshStandardMaterial({ map: toastTex, roughness: 0.35 }), new THREE.MeshStandardMaterial({ map: toastTex, roughness: 0.35 }),
]);
toastMesh.castShadow = true; toast.add(toastMesh);
const toastBase = toastGeo.attributes.position.array.slice();
const toastTip = new THREE.Vector3(0, 0.125, 0);
let curlLast = null;
function curl(b) {
  if (curlLast !== null && Math.abs(b - curlLast) < 1e-4) return; curlLast = b;
  const L = 0.125, pa = toastGeo.attributes.position, N = 24;
  // центральна лінія: кут θ(y) = b·(y/L)^1.5, інтеграція
  const cx = [0], cy = [0], th = [0];
  for (let i = 1; i <= N; i++) { const y0 = (i - 0.5) / N * L, a = b * Math.pow(y0 / L, 1.5); cx.push(cx[i - 1] - Math.sin(a) * L / N); cy.push(cy[i - 1] + Math.cos(a) * L / N); th.push(b * Math.pow(i / N, 1.5)); }
  for (let v = 0; v < pa.count; v++) {
    const x = toastBase[v * 3], y = toastBase[v * 3 + 1], z = toastBase[v * 3 + 2];
    const f = clamp(y / L, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i;
    const px = lerp(cx[i], cx[i + 1], k), py = lerp(cy[i], cy[i + 1], k), a = lerp(th[i], th[i + 1], k);
    pa.setXYZ(v, px + x * Math.cos(a), py + x * Math.sin(a), z);
  }
  pa.needsUpdate = true; toastGeo.computeVertexNormals();
  toastTip.set(cx[N], cy[N], 0);
}

// ---------- пара: м'які спрайти ----------
const puffTex = canvasTex(128, 128, (c, w, h) => {
  const r = rng(4);
  for (let i = 0; i < 9; i++) {
    const x = w / 2 + (r() - 0.5) * 40, y = h / 2 + (r() - 0.5) * 40, rad = 26 + r() * 22;
    const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
  }
});
function makePuffs(n, seed) {
  const r = rng(seed), arr = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: new THREE.Color(1.05, 1.0, 0.96), transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false; scene.add(s);
    arr.push({ s, r: [r(), r(), r(), r(), r(), r()] });
  }
  return arr;
}
const blast = makePuffs(110, 41);     // великий ефект кульмінації (§7)
const rattlePuffs = makePuffs(16, 43);
const mugSteam = makePuffs(10, 47);
const frost = makePuffs(10, 53);
const drips = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshStandardMaterial({ color: '#a8d8f0', roughness: 0.05, emissive: '#4a8ab0', emissiveIntensity: 0.4 })); m.scale.y = 1.4; scene.add(m); return m; });

// ---------- інфографіка «Лід → вода → пара» (§3.3, послідовність станів) ----------
function iconTex(kind) {
  return canvasTex(256, 256, (c, w, h) => {
    c.lineJoin = 'round'; c.lineCap = 'round';
    const outl = (path, fill) => { c.beginPath(); path(); c.lineWidth = 18; c.strokeStyle = OUT; c.stroke(); c.fillStyle = fill; c.fill(); };
    // підкладка-кружальце
    outl(() => c.arc(128, 128, 104, 0, 7), '#fff4dc');
    if (kind === 'ice') { outl(() => c.roundRect(68, 72, 120, 112, 22), '#a9e2ff'); c.fillStyle = '#e8f8ff'; c.fillRect(86, 88, 44, 14); }
    if (kind === 'drop') { outl(() => { c.moveTo(128, 52); c.quadraticCurveTo(196, 140, 168, 176); c.quadraticCurveTo(128, 214, 88, 176); c.quadraticCurveTo(60, 140, 128, 52); }, '#5ab8f0'); c.fillStyle = '#d8f2ff'; c.beginPath(); c.ellipse(108, 150, 10, 20, 0.3, 0, 7); c.fill(); }
    if (kind === 'steam') { for (const [x, y, rr] of [[96, 150, 34], [150, 132, 40], [118, 96, 32]]) outl(() => c.arc(x, y, rr, 0, 7), '#ffffff'); c.strokeStyle = '#f06a3a'; c.lineWidth = 10; for (const x of [90, 128, 166]) { c.beginPath(); c.moveTo(x, 210); c.quadraticCurveTo(x - 12, 196, x, 184); c.stroke(); } }
    if (kind === 'arrow') { c.clearRect(0, 0, w, h); outl(() => { c.moveTo(40, 108); c.lineTo(150, 108); c.lineTo(150, 72); c.lineTo(216, 128); c.lineTo(150, 184); c.lineTo(150, 148); c.lineTo(40, 148); c.closePath(); }, '#f2b23a'); }
  }, {});
}
const icons = ['ice', 'arrow', 'drop', 'arrow', 'steam'].map((k, i) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(k), transparent: true, depthWrite: false }));
  s.center.set(0.5, 0.5); s.renderOrder = 5; scene.add(s); s.visible = false;
  return s;
});
const iconPos = [[0.12, 1.5], [0.215, 1.5], [0.31, 1.5], [0.405, 1.5], [0.5, 1.5]];
const iconT = [5.48, 6.25, 6.32, 6.5, 6.56];

// ---------- герой ----------
const boy = makeBoy();
scene.add(boy.root);
const BX = -0.30, BZ = -1.66;
boy.root.position.set(BX, 0, BZ);

// ---------- доріжка відіграшу (§2.7) ----------
// Причини: 0 — грається кубиком; 1.85 — кубик у тостері (задоволений);
// 4.15 табло 200° → гордий; 5.7 тостер затрусився → тривога; 7.84 пара → шок; 9.47 мокрий тост → розчарування.
const FACES = {
  sly:     { open: 0.82, browL: 0.0, browR: 0.022, browInL: 0, browInR: 0, mouth: 'smirk', eyeScale: 1, sweat: 0, wink: false, happy: false },
  happy:   { open: 1, browL: 0.012, browR: 0.012, browInL: 0, browInR: 0, mouth: 'smile', eyeScale: 1, sweat: 0 },
  proud:   { open: 0.15, browL: 0.02, browR: 0.02, browInL: 0, browInR: 0, mouth: 'grin', eyeScale: 1, sweat: 0, happy: true },
  worried: { open: 1, browL: 0.012, browR: 0.012, browInL: 0.022, browInR: 0.022, mouth: 'o', eyeScale: 0.96, sweat: 0.7 },
  shock:   { open: 1, browL: 0.038, browR: 0.038, browInL: 0.01, browInR: 0.01, mouth: 'O', eyeScale: 1.2, sweat: 1 },
  tired:   { open: 0.48, browL: -0.012, browR: -0.012, browInL: -0.016, browInR: -0.016, mouth: 'flat', eyeScale: 1, sweat: 0 },
};
// [час зміни (під закритим кліпанням), вираз, сила]
const EXPR = [[0, 'sly', 0], [1.9, 'happy', 0.7], [4.3, 'proud', 0.8], [5.85, 'worried', 0.45], [7.88, 'shock', 1], [9.6, 'tired', 0.35]];
const BLINKS = [0.95, 1.9, 3.15, 4.3, 5.85, 6.95, 7.88, 9.6, 11.1];
function blinkOpen(t) {
  let c = 0;
  for (const b of BLINKS) c = Math.max(c, 1 - Math.abs(t - b) / (2.6 / FPS));
  return c > 0.62 ? 0 : 1 - c * 1.3;
}
function faceAt(t) {
  let i = 0; while (i + 1 < EXPR.length && t >= EXPR[i + 1][0]) i++;
  const cur = FACES[EXPR[i][1]];
  // брови й повіки перетікають 0.18 с після зміни
  const prev = i ? FACES[EXPR[i - 1][1]] : cur;
  const u = i ? easeSine((t - EXPR[i][0]) / 0.18) : 1;
  const f = {};
  for (const k of ['open', 'browL', 'browR', 'browInL', 'browInR', 'eyeScale', 'sweat']) f[k] = lerp(prev[k], cur[k], u);
  f.mouth = cur.mouth; f.happy = !!cur.happy; f.wink = false;
  const bo = blinkOpen(t);
  f.open = cur.happy ? (bo < 0.3 ? 0 : 0) : f.open * bo;
  if (cur.happy) f.open = 0;
  f.look = lookAt(t);
  return f;
}

// ---------- кубик: траєкторія ----------
const GRIP = new THREE.Vector3();
function cubeState(t, gripPos) {
  // 0.12–0.72: підкинув і впіймав; 1.32–1.77: кидок у тостер
  if (t < 0.12 || (t >= 0.72 && t < 1.32)) return { pos: gripPos.clone(), vis: true, spin: 0 };
  if (t < 0.72) {
    const u = t - 0.12, T = 0.6, h = 0.3, g = 8 * h / (T * T), v = g * T / 2;
    const p = gripPos.clone(); p.y += v * u - 0.5 * g * u * u; return { pos: p, vis: true, spin: u * 9 };
  }
  const slot = new THREE.Vector3(TX - 0.055, TOP + 0.215, TZ);
  if (t < 1.77) {
    const u = t - 1.32;
    const start = cubeStart || gripPos.clone();
    const gup = 7.4, v = gup * 0.18;
    const y = start.y + v * u - 0.5 * gup * u * u;
    const k = easeSine(u / 0.45);
    return { pos: new THREE.Vector3(lerp(start.x, slot.x, k), Math.max(y, slot.y), lerp(start.z, slot.z, k)), vis: true, spin: u * 12 };
  }
  if (t < 1.86) { const p = slot.clone(); p.y -= (t - 1.77) / 0.09 * 0.09; return { pos: p, vis: true, spin: 5.4 }; }
  return { pos: slot, vis: false, spin: 0 };
}
let cubeStart = null;

// ---------- погляд (веде тіло на 0.15 с) ----------
let cubeY = 1.2;
const lookTrack = track([
  [0, [0.5, 0.3]], [2.0, [0.8, -0.6]], [2.1, [0.8, -0.6]],
  [3.0, [0.75, -0.9]], [4.12, [0.75, -0.9]], [4.24, [0.1, 0.1]],
  [5.6, [0.1, 0.1]], [5.72, [0.85, -0.6]], [7.75, [0.85, -0.6]], [7.86, [0.5, 0.9]],
  [9.2, [0.6, 0.8]], [9.45, [0.4, -0.4]], [9.6, [0.5, -0.7]], [10.55, [0.5, -0.7]], [10.68, [0.0, 0.0]],
]);
function lookAt(t) {
  if (t < 1.9) { const y = clamp((cubeY - 1.3) * 5, -0.9, 0.9); return [0.6, y]; }
  return lookTrack(t);
}

// ---------- руки: цілі в просторі фігури (x від центру, y від підлоги) ----------
const handR = track([
  [0, [0.12, 1.12]], [0.09, [0.12, 1.07]], [0.16, [0.13, 1.2]], [0.3, [0.12, 1.12]],
  [0.66, [0.12, 1.13]], [0.74, [0.12, 1.06]], [0.86, [0.12, 1.12]],
  [1.05, [0.2, 1.28]], [1.22, [0.3, 1.24]], [1.28, [0.3, 1.2]], [1.36, [0.32, 1.33]], [1.55, [0.3, 1.25]],
  [1.95, [0.38, 1.12]], [2.15, [0.47, 1.1]], [2.3, [0.47, 1.0]], [2.45, [0.46, 1.02]],
  [2.9, [0.22, 0.96]], [4.3, [0.22, 0.96]],
  [4.55, [0.22, 0.86]], [4.7, [0.24, 0.88]], [5.5, [0.24, 0.88]],
  [5.85, [0.25, 0.96]], [7.84, [0.25, 0.96]],
  [7.9, [0.27, 1.3]], [8.05, [0.33, 1.56], 'back'], [8.6, [0.3, 1.5]],
  [9.2, [0.3, 1.45]], [9.45, [0.24, 1.18]], [9.5, [0.24, 1.12]], [9.62, [0.24, 1.17]], [9.8, [0.23, 1.15]], [12, [0.23, 1.16]],
]);
const handL = track([
  [0, [-0.2, 0.96]], [4.3, [-0.2, 0.96]], [4.55, [-0.22, 0.86]], [4.7, [-0.24, 0.88]], [5.5, [-0.24, 0.88]], [5.85, [-0.2, 0.96]], [7.84, [-0.2, 0.96]],
  [7.92, [-0.25, 1.3]], [8.08, [-0.33, 1.55], 'back'], [8.6, [-0.3, 1.48]], [9.3, [-0.3, 1.45]], [9.9, [-0.22, 0.96]], [12, [-0.21, 0.97]],
]);
const formR = (t) => (t < 1.32 ? 'fist' : t < 1.95 ? 'open' : t < 2.5 ? 'relax' : t < 7.88 ? 'relax' : t < 9.44 ? 'open' : 'fist');
const formL = (t) => (t >= 7.9 && t < 9.6 ? 'open' : 'relax');

// корпус: гордий — назад, тривога — вперед до тостера, шок — відкинуло
const leanT = track([[0, 0.0], [1.9, 0.0], [2.2, 0.04], [2.6, 0.0], [4.25, 0.0], [4.6, -0.07], [5.6, -0.05], [5.9, 0.1], [7.8, 0.12], [7.9, -0.05], [8.1, -0.2, 'back'], [8.7, -0.06], [9.6, -0.03], [10.2, 0.02], [12, 0.02]]);
const headT = track([[0, 0.05], [1.9, 0.05], [2.2, -0.05], [4.25, -0.05], [4.6, 0.09], [5.6, 0.06], [5.9, -0.12], [7.8, -0.14], [7.9, 0.02], [8.1, 0.12], [9.0, 0.05], [9.6, -0.08], [12, -0.1]]);
// прыжок відкидає героя назад (гег)
const bodyX = track([[0, 0], [7.88, 0], [8.05, -0.12], [8.35, -0.22], [12, -0.22]]);
const bodyY = track([[0, 0], [7.88, 0], [7.95, -0.03], [8.12, 0.14], [8.35, 0.0, 'lin'], [8.42, -0.035], [8.6, 0.0], [12, 0]]);

function squash(t) {
  // підготовка (−3 %·сила за 6 кадрів) і відскок (+5 %·сила, затухання) на кожну зміну емоції
  let sy = 1;
  for (const [tc, , s] of EXPR) {
    if (!s) continue;
    const u0 = (t - (tc - 0.2)) / 0.2;
    if (u0 > 0 && u0 < 1) sy -= 0.03 * s * Math.sin(Math.PI * u0);
    const u = (t - tc) / 0.55;
    if (u > 0 && u < 1) sy += 0.05 * s * Math.sin(Math.PI * u * 2) * Math.exp(-3 * u);
  }
  // приземлення після стрибка
  const ul = (t - 8.35) / 0.3; if (ul > 0 && ul < 1) sy -= 0.06 * Math.sin(Math.PI * ul);
  return sy;
}

// інерція волосся (пружина, ζ≈0.35) — детерміновано, симуляція від 0
let springT = -1, sp = { a: 0, va: 0, p: 0, vp: 0, prevHead: 0, prevY: 0 };
function hairAt(t) {
  if (t < springT) { springT = -1; sp = { a: 0, va: 0, p: 0, vp: 0, prevHead: headT(0), prevY: 0 }; }
  const dt = 1 / FPS;
  if (springT < 0) springT = 0;
  while (springT + dt <= t + 1e-6) {
    springT += dt;
    const hd = headT(springT) + leanT(springT), y = bodyY(springT);
    const vHead = (hd - sp.prevHead) / dt, vY = (y - sp.prevY) / dt;
    sp.prevHead = hd; sp.prevY = y;
    const w = 18, z = 0.35;
    sp.va += (-w * w * sp.a - 2 * z * w * sp.va - vHead * 6) * dt; sp.a += sp.va * dt;
    sp.vp += (-w * w * sp.p - 2 * z * w * sp.vp - vY * 4) * dt; sp.p += sp.vp * dt;
  }
  return { lag: clamp(sp.a * 0.25, -0.12, 0.12), puff: clamp(-sp.p * 0.25, -0.05, 0.12) + (t > 7.88 && t < 9.5 ? 0.06 * easeSine((t - 7.88) / 0.2) * (1 - easeSine((t - 8.9) / 0.6)) : 0) };
}

function boyPose(t) {
  const breath = 0.007 * Math.sin((t / 3.2) * Math.PI * 2);
  const sway = 0.006 * Math.sin((t / 4.2) * Math.PI * 2);
  const hdrift = 0.03 * Math.sin(t * 0.9 + 1);
  const h = hairAt(t);
  const micro = (ph) => 0.004 * Math.sin(t * 2.3 + ph);
  const hr = handR(t), hl = handL(t);
  return {
    x: bodyX(t) + sway, y: bodyY(t), sy: squash(t), lean: leanT(t), breath,
    head: headT(t) + hdrift, hairLag: h.lag, hairPuff: h.puff,
    hR: [hr[0] + micro(0), hr[1] + micro(1)], hL: [hl[0] + micro(2), hl[1] + micro(3)],
    formR: formR(t), formL: formL(t), wristR: t >= 9.47 ? 0.25 : 0, wristL: 0, legS: 1 + Math.min(0, bodyY(t)) * 0.8,
    face: faceAt(t),
  };
}

// ---------- камера: один стан CAM (§5.3) ----------
// [t, fx, fy, fz, dist, yaw, h, roll]
const CAMK = [
  [0.0, -0.12, 1.22, -1.5, 1.75, -0.12, 0.32, 0.02],
  [1.0, -0.08, 1.23, -1.5, 1.55, -0.06, 0.33, 0.015],
  [1.45, 0.0, 1.22, -1.42, 1.32, 0.08, 0.3, -0.02],
  [2.4, 0.04, 1.2, -1.4, 1.2, 0.12, 0.3, -0.015],
  [3.1, 0.04, 0.99, -1.24, 0.5, 0.2, 0.72, 0.02],
  [4.2, 0.04, 0.99, -1.24, 0.45, 0.26, 0.72, 0.025],
  [4.85, 0.12, 1.25, -1.45, 1.6, 0.03, 0.24, -0.02],
  [6.0, 0.08, 1.25, -1.42, 1.45, 0.12, 0.25, -0.03],
  [7.2, 0.06, 1.24, -1.42, 1.32, 0.14, 0.26, -0.02],
  [7.8, 0.0, 1.38, -1.45, 1.95, 0.04, 0.25, 0.035],
  [9.0, -0.08, 1.4, -1.45, 2.05, -0.02, 0.22, 0.02],
  [9.6, -0.34, 1.29, -1.55, 1.3, -0.08, 0.26, -0.015],
  [12.0, -0.38, 1.33, -1.56, 1.02, -0.14, 0.24, -0.025],
];
const camTrack = track(CAMK.map(([t, ...v]) => [t, v]));
const EYE_Y = boy.eyeY;
function camAt(t) {
  const [fx, fy, fz, dist0, yaw0, h, roll0] = camTrack(t);
  // «дихання з рук»: дуга, відстань, крен — кадр ніколи не мертвий
  const yaw = yaw0 + 0.012 * Math.sin(t * 0.7) + 0.004 * Math.sin(t * 1.9);
  const dist = dist0 * (1 + 0.015 * Math.sin(t * 0.53 + 1));
  const roll = roll0 + 0.007 * Math.sin(t * 0.9 + 2);
  const pos = new THREE.Vector3(fx + Math.sin(yaw) * dist, fy + h, fz + Math.cos(yaw) * dist);
  pos.y = Math.max(pos.y, EYE_Y + 0.01); // ніколи нижче очей героя
  return { pos, target: new THREE.Vector3(fx, fy, fz), roll, dist };
}

// ---------- постобробка: глибина різкості (з depth), bloom (HDR, поріг 6), грейд ----------
class DofRenderPass extends Pass {
  constructor() {
    super();
    this.needsSwap = false;
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H) });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, focus: { value: 1 }, near: { value: camera.near }, far: { value: camera.far }, ap: { value: 1 }, res: { value: new THREE.Vector2(W, H) }, maxR: { value: 11 * SCALE } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `
        #include <packing>
        varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform float focus, near, far, ap, maxR; uniform vec2 res;
        float viewZ(vec2 uv){ float d=texture2D(tDepth,uv).x; return -perspectiveDepthToViewZ(d,near,far); }
        float coc(float z){ return clamp(abs(1.0/focus - 1.0/z) * focus * ap, 0.0, 1.0) * maxR; }
        void main(){
          vec4 c0 = texture2D(tColor, vUv); float z0=viewZ(vUv); float r0=coc(z0);
          vec3 acc=c0.rgb; float wsum=1.0;
          const int N=28; float ga=2.39996;
          for(int i=1;i<N;i++){
            float fi=float(i); float rr=sqrt(fi/float(N)); float a=fi*ga;
            vec2 off=vec2(cos(a),sin(a))*rr*max(r0,0.0)/res;
            if(r0<0.5) break;
            vec2 uv=vUv+off; float zs=viewZ(uv); float rs=coc(zs);
            float w = clamp(rs - rr*r0 + 1.0, 0.0, 1.0);
            if (zs < z0 - 0.05) w *= clamp(rs/ max(r0,0.001), 0.0, 1.0);
            acc+=texture2D(tColor,uv).rgb*w; wsum+=w;
          }
          gl_FragColor=vec4(acc/wsum, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.mat);
  }
  render(renderer, writeBuffer, readBuffer) {
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(scene, camera);
    this.mat.uniforms.tColor.value = this.rt.texture;
    this.mat.uniforms.tDepth.value = this.rt.depthTexture;
    renderer.setRenderTarget(readBuffer);
    this.quad.render(renderer);
  }
}
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }));
composer.setPixelRatio(1); composer.setSize(W, H);
const dofPass = new DofRenderPass(); composer.addPass(dofPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.45, 0.45, 6.0); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, aspect: { value: W / H } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float aspect;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126,0.7152,0.0722));
      c = mix(vec3(l), c, 1.14);                                  // насиченість
      c *= mix(vec3(0.97,0.99,1.05), vec3(1.04,1.0,0.95), smoothstep(0.05,0.6,l)); // теплі світла / холодні тіні
      vec2 d = (vUv-0.5)*vec2(aspect,1.0)*1.25;
      float vg = 1.0 - 0.15*smoothstep(0.25, 0.75, length(d));    // віньєтка до −15 %
      float hk = smoothstep(2.5, 4.0, max(c.r, max(c.g, c.b)));   // захист бликів від віньєтки
      c *= mix(vg, 1.0, hk);
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

// ---------- субтитри (HUD поза ригом камери, §8) ----------
const SUBS = [
  [0.16, 0.88, 'Він кинув'], [0.88, 1.52, 'у тостер'], [1.52, 1.84, 'кубик'], [1.84, 2.56, 'льоду.'],
  [2.56, 3.28, 'Бачите,'], [3.28, 4.0, 'тостер гріє'], [4.0, 4.56, 'до двохсот', 1], [4.56, 5.48, 'градусів!'],
  [5.48, 5.92, 'Лід'], [5.92, 6.32, 'тане,'], [6.32, 6.56, 'вода'], [6.56, 7.17, 'кипить —'],
  [7.17, 7.84, 'і тостер'], [7.84, 8.44, 'чхає', 1], [8.44, 9.23, 'парою!', 1], [9.23, 9.73, 'Тост —'], [9.73, 11.0, 'мокрий.', 1],
];
const out = document.getElementById('out'); out.width = W; out.height = H;
const octx = out.getContext('2d');
function drawSubs(t) {
  const s = SUBS.find(([a, b]) => t >= a && t < b);
  if (!s) return;
  const [a, , txt, hit] = s;
  const pop = hit ? 1 + 0.2 * Math.max(0, 1 - (t - a) / (6 / FPS)) : 1;
  const size = 84 * SCALE * pop;
  octx.save();
  octx.font = `900 ${size}px "Inter Display Black", sans-serif`;
  octx.textAlign = 'center'; octx.textBaseline = 'alphabetic';
  const x = W / 2, y = H * 0.70;
  octx.lineJoin = 'round';
  octx.shadowColor = 'rgba(0,0,0,0.45)'; octx.shadowBlur = 14 * SCALE; octx.shadowOffsetY = 4 * SCALE;
  octx.lineWidth = 0.12 * 0.73 * size * 2; octx.strokeStyle = '#000'; octx.strokeText(txt, x, y);
  octx.shadowColor = 'transparent';
  octx.fillStyle = '#ffffff'; octx.fillText(txt, x, y);
  octx.restore();
}

// ---------- кадр як чиста функція часу ----------
function puffUpdate(list, t, spec) {
  list.forEach(({ s, r }, i) => {
    const st = spec(i, r, t);
    if (!st) { s.visible = false; return; }
    s.visible = true; s.position.copy(st.p); s.scale.setScalar(st.size); s.material.opacity = st.o; s.material.rotation = st.rot || 0;
  });
}

function seek(t) {
  // життя світу
  K.life.forEach((f) => f(t));
  drawTimer(t);

  // тостер: важіль, табло, тремтіння, підскок від пари
  const leverDown = t >= 2.3 && t < 9.15 ? 1 : t >= 2.2 && t < 2.3 ? (t - 2.2) / 0.1 : t >= 9.15 && t < 9.22 ? 1 - (t - 9.15) / 0.07 : 0;
  lever.position.y = 0.17 - 0.07 * leverDown;
  let temp = 20;
  if (t >= 3.3) temp = Math.round(lerp(20, 200, 1 - Math.pow(1 - clamp((t - 3.3) / 0.85, 0, 1), 2)));
  const on = t >= 2.3;
  drawDisplay(on ? `${temp}°C` : '-- °C', temp >= 200 ? '#ffb23a' : '#5cff9a');
  dispMat.color.setScalar(on ? 2.4 : 0.6);
  const heat = on ? clamp((t - 2.3) / 1.2, 0, 1) * (t < 9.15 ? 1 : 0) : 0;
  slotMat.color.setRGB(1.4 * heat, 0.32 * heat, 0.04 * heat);
  slotLight.position.set(TX, TOP + 0.3, TZ); slotLight.intensity = heat * 0.8;
  let rat = 0;
  if (t > 5.7 && t < 7.84) rat = clamp((t - 5.7) / 2.1, 0, 1);
  const jump = t > 7.84 && t < 8.3 ? Math.sin(Math.PI * (t - 7.84) / 0.46) * 0.05 : 0;
  toaster.position.set(TX + Math.sin(t * 77) * 0.005 * rat, TOP + Math.abs(Math.sin(t * 61)) * 0.008 * rat + jump, TZ);
  toaster.rotation.z = Math.sin(t * 53) * 0.035 * rat;

  // герой
  const pose = boyPose(t);
  boy.apply(pose);
  boy.root.rotation.y = Math.atan2(camera.position.x - BX, camera.position.z - BZ);
  boy.root.updateMatrixWorld(true);
  boy.arms.R.grip.getWorldPosition(GRIP);
  if (t >= 1.3 && t < 1.34 && !cubeStart) cubeStart = GRIP.clone();
  if (t < 1.3) cubeStart = null;
  if (!cubeStart && t >= 1.32) { // seek наосліп: відновити точку кидка
    const pp = boyPose(1.32); boy.apply(pp); boy.root.updateMatrixWorld(true); boy.arms.R.grip.getWorldPosition(GRIP); cubeStart = GRIP.clone(); boy.apply(pose); boy.root.updateMatrixWorld(true); boy.arms.R.grip.getWorldPosition(GRIP);
  }
  const cs = cubeState(t, GRIP.clone());
  ice.visible = cs.vis; ice.position.copy(cs.pos); ice.rotation.set(cs.spin * 0.7, cs.spin, cs.spin * 0.3);
  cubeY = cs.pos.y;

  // тост: вилітає 9.15 → апогей 9.32 → у кулак 9.47, мокрий звисає
  if (t < 9.15) { toast.visible = t >= 9.15; toast.position.set(TX + 0.055, TOP + 0.12, TZ); }
  else if (t < 9.47) {
    toast.visible = true;
    const u = (t - 9.15) / 0.32;
    const a = new THREE.Vector3(TX + 0.055, TOP + 0.12, TZ), b = GRIP.clone().add(new THREE.Vector3(0, -0.02, 0.02));
    const apex = new THREE.Vector3((a.x + b.x) / 2, 1.62, (a.z + b.z) / 2);
    const p = a.clone().multiplyScalar((1 - u) * (1 - u)).add(apex.clone().multiplyScalar(2 * u * (1 - u))).add(b.clone().multiplyScalar(u * u));
    toast.position.copy(p); toast.rotation.set(0, boy.root.rotation.y, u * Math.PI * 2.2);
  } else {
    toast.visible = true;
    toast.position.copy(GRIP).add(new THREE.Vector3(0, -0.02, 0.02));
    const u = (t - 9.47);
    // мокрий тост обвисає: вигин уздовж висоти + загасаюче хитання
    const curlAmt = -2.3 * easeOutBack(clamp(u / 0.45, 0, 1), 1.4) + 0.25 * Math.exp(-u * 2.5) * Math.sin(u * 13);
    toast.rotation.set(0, boy.root.rotation.y, 0.25);
    curl(curlAmt);
  }
  if (t < 9.47) curl(0);

  // краплі з тоста
  drips.forEach((d, i) => {
    const per = 0.62, ph = i * per / drips.length * 1.0 + i * 0.17;
    const u = ((t - 9.55 - ph) % per + per) % per;
    d.visible = t > 9.55 + ph;
    const tip = toastTip.clone().applyEuler(toast.rotation).add(toast.position);
    d.position.set(tip.x + (i - 3) * 0.006, tip.y - 0.5 * 9.8 * u * u, tip.z);
    if (d.position.y < TOP + 0.005) d.visible = false;
  });

  // фари світла: спалах пари
  flash.position.set(TX, TOP + 0.45, TZ + 0.1);
  flash.intensity = t > 7.82 ? 9 * Math.exp(-(t - 7.84) * 3.2) * (t > 7.84 ? 1 : (t - 7.82) / 0.02) : 0;

  // ВЕЛИКИЙ ЕФЕКТ: стовп пари на «чхає» (≥ 50 % кадру)
  puffUpdate(blast, t, (i, r) => {
    const t0 = 7.84 + r[0] * 0.28;
    const age = t - t0;
    if (age < 0 || age > 2.3) return null;
    const ang = r[1] * Math.PI * 2, spread = 0.35 + r[2] * 0.8;
    const up = (1.6 + r[3] * 1.6) * (1 - Math.exp(-age * 2.2)) / 2.2;
    const p = new THREE.Vector3(TX + Math.cos(ang) * spread * (1 - Math.exp(-age * 2.5)) * 0.9, TOP + 0.22 + up, TZ + Math.sin(ang) * spread * 0.5 * (1 - Math.exp(-age * 2.5)));
    const size = 0.16 + age * (0.75 + r[4] * 0.5);
    const o = Math.min(1, age / 0.08) * Math.pow(Math.max(0, 1 - age / 2.3), 2.2) * (0.65 + r[5] * 0.3);
    return { p, size, o, rot: r[5] * 6 + age * 0.4 };
  });
  // дрібні пухкання з тремтінням тостера («кипить»)
  puffUpdate(rattlePuffs, t, (i, r) => {
    const t0 = 6.56 + (i / rattlePuffs.length) * 1.28;
    const age = t - t0; if (age < 0 || age > 0.9) return null;
    return { p: new THREE.Vector3(TX + (r[0] - 0.5) * 0.12, TOP + 0.24 + age * 0.35, TZ), size: 0.05 + age * 0.12, o: (1 - age / 0.9) * 0.7, rot: r[1] * 6 };
  });
  // пара від кружки (життя)
  puffUpdate(mugSteam, t, (i, r) => {
    const per = 2.4, age = ((t + i * per / mugSteam.length) % per);
    return { p: K.mugPos.clone().add(new THREE.Vector3(Math.sin(age * 2 + i) * 0.02, age * 0.12, 0)), size: 0.03 + age * 0.04, o: Math.sin(Math.PI * age / per) * 0.35, rot: i };
  });
  // іній-пшик, коли кубик падає в щілину
  puffUpdate(frost, t, (i, r) => {
    const age = t - 1.8; if (age < 0 || age > 0.8) return null;
    return { p: new THREE.Vector3(TX - 0.055 + (r[0] - 0.5) * 0.1, TOP + 0.23 + age * 0.15, TZ + (r[1] - 0.5) * 0.06), size: 0.03 + age * 0.08, o: (1 - age / 0.8) * 0.8, rot: r[2] * 6 };
  });

  // інфографіка: кожен стан на своє слово; пара на «чхає» здуває значки
  icons.forEach((s, i) => {
    const t0 = iconT[i];
    s.visible = t >= t0 && t < 8.3;
    if (!s.visible) return;
    const k = easeOutBack(clamp((t - t0) / 0.22, 0, 1), 2.2);
    let [x, y] = iconPos[i];
    let size = (i % 2 ? 0.075 : 0.105) * k;
    if (i === 0 && t > 5.92) { size *= 1 - 0.25 * easeSine((t - 5.92) / 0.3); y -= 0.015 * easeSine((t - 5.92) / 0.3); } // «тане»
    if (i === 4 && t > 6.56) size *= 1 + 0.06 * Math.sin((t - 6.56) * 30) * Math.exp(-(t - 6.56) * 1.5); // кипить
    if (t > 7.84) { const u = (t - 7.84) / 0.45; y += u * u * 0.8; x += (i - 2) * u * 0.25; size *= 1 + u * 0.3; s.material.opacity = 1 - clamp(u, 0, 1); } else s.material.opacity = 1;
    s.position.set(x, y, -1.32); s.scale.set(size, size, 1);
  });

  // камера
  const c = camAt(t);
  camera.position.copy(c.pos); camera.up.set(0, 1, 0); camera.lookAt(c.target); camera.rotateZ(c.roll);
  camera.updateMatrixWorld(true);
  // білборд по Y після руху камери
  boy.root.rotation.y = Math.atan2(camera.position.x - BX, camera.position.z - BZ);
  dofPass.mat.uniforms.focus.value = c.dist;
  dofPass.mat.uniforms.ap.value = 0.9 * Math.min(1.25, 2.0 / Math.max(0.6, c.dist));

  composer.render();
  octx.clearRect(0, 0, W, H);
  octx.drawImage(glc, 0, 0);
  drawSubs(t);
}

window.OPENER = {
  W, H, FPS, DURATION,
  seek,
  frame(t, q = 0.93) { seek(t); return out.toDataURL('image/jpeg', q); },
  ready: document.fonts.load('900 80px "Inter Display Black"').then(() => true),
};
seek(0);
