// «Келих і резонанс» (≈62 с) за книгою правил «Картки у 3D», ред. 13.
// Одна локація (ресторан «Кришталь»), один вечір; камера живе: проїзди, панорами, дихання.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildRestaurant, glassGeometry, mesh, std } from './world.js';
import { makeCharacter, BOY, CHEF } from './rig.js';
import { rng, canvasTex, track, clamp, lerp, easeSine, easeOutBack, OUT } from './tex.js';
import WORDS from './words.js';

const Q = new URLSearchParams(location.search);
const SCALE = parseFloat(Q.get('scale') || '1');
const W = Math.round(1080 * SCALE / 2) * 2, H = Math.round(1920 * SCALE / 2) * 2;
const FPS = 30, DURATION = 62.5;
const FONT = '"Inter Display Black", sans-serif';

// ключові моменти (з таймінгів озвучки)
const T = {
  bachyte: 3.49, rule: 5.27, obid: 7.42, free: 7.67, misyats: 9.6, posud: 10.26,
  shef: 11.13, stil: 12.22, opera: 14.33, inhale: 15.69, shout: 17.16, sto: 18.04,
  tablo: 19.27, svichky: 20.22, gasnut: 20.66, kelyh: 21.38, crack: 22.25,
  shout2: 23.34, nichogo: 25.02, fartukh: 26.69, myika: 27.37, pravoruch: 27.93,
  yak: 28.73, nu: 31.49, rezonans: 32.95, tap: 36.07, nota: 37.89, hz: 39.67,
  sing: 42.47, tykho: 44.29, khvylia: 45.24, hoida: 48.11, break: 51.49, vshchent: 52.9,
  ale: 53.74, polytsi: 54.11, sorok: 54.76, notoyu: 56.95, cascade: 58.11, bezk: 58.67,
  posudu: 59.64, minus: 60.34, end: 61.5,
};

// ---------- рендерер ----------
const glc = document.getElementById('gl');
glc.width = W; glc.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#3a2618');
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.16;

const camera = new THREE.PerspectiveCamera(62, W / H, 0.05, 40);

// ---------- світло: «Інтер'єр, свічки й бра» (§4.2) ----------
const hemi = new THREE.HemisphereLight('#ffd9a8', '#4a3020', 0.6); scene.add(hemi);
const key = new THREE.SpotLight('#ffc27a', 15, 8, 0.75, 0.6, 2);    // стельовий софіт над столом — ключ
key.position.set(0.35, 2.95, -0.75); key.target.position.set(0, 0.9, -1.35);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.radius = 4;
scene.add(key, key.target);
const back = new THREE.SpotLight('#ffcf8a', 7, 6, 0.9, 0.7, 2);      // підсвітка полиці й табло
back.position.set(0, 2.95, -1.9); back.target.position.set(0, 1.8, -2.9); scene.add(back, back.target);
const moon = new THREE.DirectionalLight('#7f98ff', 0.55);            // холодний контр із вікна
moon.position.set(-2.4, 2.2, -3.2); moon.target.position.set(0, 1.0, -1.3); scene.add(moon, moon.target);
const faceFill = new THREE.PointLight('#ffd2a0', 0.9, 3.2, 2); faceFill.position.set(0, 1.75, -0.45); scene.add(faceFill);
const sconces = [-1, 1].map((s) => { const l = new THREE.PointLight('#ffb05a', 0.9, 2.5, 2); l.position.set(s * 1.42, 1.9, -2.66); scene.add(l); return l; });
const flash = new THREE.PointLight('#e8f6ff', 0, 4, 2); scene.add(flash);

// ---------- світ ----------
const R = buildRestaurant(scene, envTex);
const TOP = R.TOP;
const G0 = new THREE.Vector3(0, TOP, -1.22);            // місце келиха на столі

// ---------- келихи ----------
const glassMat = new THREE.MeshStandardMaterial({ color: '#e4f4ff', transparent: true, opacity: 0.17, roughness: 0.03, metalness: 0.15, envMap: envTex, envMapIntensity: 2.0, side: THREE.DoubleSide, depthWrite: false });
const GEO = glassGeometry(28);
// розділяємо профіль: ніжка (y < 0.09) і чаша
function splitGeo(geo, test) {
  const g = geo.toNonIndexed(); const p = g.attributes.position, keep = [];
  for (let i = 0; i < p.count; i += 3) { const yc = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; if (test(yc)) keep.push(i); }
  const out = new THREE.BufferGeometry(); const arr = new Float32Array(keep.length * 9);
  keep.forEach((i, k) => { for (let j = 0; j < 3; j++) { arr[k * 9 + j * 3] = p.getX(i + j); arr[k * 9 + j * 3 + 1] = p.getY(i + j); arr[k * 9 + j * 3 + 2] = p.getZ(i + j); } });
  out.setAttribute('position', new THREE.BufferAttribute(arr, 3)); out.computeVertexNormals(); return out;
}
const STEM = splitGeo(GEO, (y) => y < 0.089), BOWL = splitGeo(GEO, (y) => y >= 0.089);
const rimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.75, 1.9) });
const lineMat = new THREE.MeshBasicMaterial({ color: OUT });
const hiMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) });
function makeGlass(parent, big = false) {
  const grp = new THREE.Group(); parent.add(grp);
  const stem = new THREE.Mesh(STEM, glassMat); stem.renderOrder = 4; grp.add(stem);
  const bowlG = new THREE.Group(); bowlG.position.y = 0.09; grp.add(bowlG);
  const bowl = new THREE.Mesh(BOWL, glassMat); bowl.position.y = -0.09; bowl.renderOrder = 4; bowlG.add(bowl);
  // контур: темний обідок + світла лінія + HDR-блик (§2.2, §4.4)
  const rimO = new THREE.Mesh(new THREE.TorusGeometry(0.0305, 0.0022, 6, 40), lineMat); rimO.rotation.x = Math.PI / 2; rimO.position.y = 0.11; bowlG.add(rimO);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0305, 0.0011, 6, 40), rimMat.clone()); rim.rotation.x = Math.PI / 2; rim.position.y = 0.1115; bowlG.add(rim);
  const foot = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0018, 6, 40), lineMat); foot.rotation.x = Math.PI / 2; foot.position.y = 0.002; grp.add(foot);
  const hi = new THREE.Mesh(new THREE.PlaneGeometry(0.005, big ? 0.06 : 0.05), hiMat); hi.position.set(-0.018, 0.055, 0.03); hi.rotation.z = 0.08; bowlG.add(hi);
  const hi2 = new THREE.Mesh(new THREE.PlaneGeometry(0.003, 0.018), hiMat); hi2.position.set(-0.01, 0.025, 0.034); bowlG.add(hi2);
  const sideL = new THREE.Mesh(new THREE.PlaneGeometry(0.0022, 0.075), lineMat); sideL.position.set(-0.0375, 0.06, 0); bowlG.add(sideL);
  const sideR = sideL.clone(); sideR.position.x = 0.0375; bowlG.add(sideR);
  return { grp, bowlG, rim, stem, sides: [sideL, sideR, hi, hi2] };
}
const hero = makeGlass(scene, true);
hero.grp.scale.setScalar(1.25);
const shelfGlasses = R.glassSlots.map((p, i) => { const gl = makeGlass(scene); gl.grp.position.copy(p); return { ...gl, p, i, ph: rng(100 + i)() * 6.28, tb: 0 }; });
// каскад: від центру полиці до країв (≈0.5 с)
shelfGlasses.forEach((g) => { g.tb = T.cascade + Math.abs(g.p.x) * 0.5 + (2 - R.glassSlots.indexOf(g.p) % 3) * 0.0 + (g.p.y > 1.6 ? 0.05 : g.p.y > 1.3 ? 0.02 : 0); });

// ---------- уламки (InstancedMesh) ----------
const shardGeo = new THREE.TetrahedronGeometry(1); shardGeo.scale(1, 1, 0.18);
const shardMat = new THREE.MeshStandardMaterial({ color: '#e8f7ff', transparent: true, opacity: 0.75, roughness: 0.04, metalness: 0.2, envMap: envTex, envMapIntensity: 3, emissive: '#5a8aa0', emissiveIntensity: 0.35, depthWrite: false });
const glintMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 8, 8) });
const SH = [];
function addShards(origin, n, seed, landFn, t0, scale, power) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, y = 0.09 + r() * 0.12 * scale / 1.25;
    const off = new THREE.Vector3(Math.cos(a) * 0.035 * scale, y * (scale / 1.25 * 1.0), Math.sin(a) * 0.035 * scale);
    const sp = (0.5 + r() * 1.3) * power;
    const v = new THREE.Vector3(Math.cos(a) * sp, (0.4 + r() * 1.4) * power, Math.sin(a) * sp * 0.8 + 0.25 * power);
    SH.push({ o: origin.clone().add(off), v, t0, land: landFn, size: (0.006 + r() * 0.014) * scale, axis: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), rate: 8 + r() * 25, glint: r() < 0.35 });
  }
}
addShards(G0, 90, 7, (p) => (Math.hypot(p.x, p.z + 1.3) < R.TR ? TOP : 0), T.break, 1.25, 1.0);
shelfGlasses.forEach((g, i) => addShards(g.p, 10, 300 + i, (p) => (p.z > R.BZ + 0.04 && p.z < R.BZ + 0.29 && Math.abs(p.x) < 1.1 ? g.p.y : 0), g.tb, 1.0, 0.75));
const shardIM = new THREE.InstancedMesh(shardGeo, shardMat, SH.length); shardIM.renderOrder = 5; scene.add(shardIM);
const glintIdx = SH.map((s, i) => (s.glint ? i : -1)).filter((i) => i >= 0);
const glintIM = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.4), glintMat, glintIdx.length); scene.add(glintIM);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function shardPos(s, u, out) {
  const y0 = s.o.y, vy = s.v.y, g = 9.8;
  // момент приземлення: y0 + vy·t − g t²/2 = land
  let tl = Infinity;
  out.set(s.o.x + s.v.x * u, y0 + vy * u - 0.5 * g * u * u, s.o.z + s.v.z * u);
  const land = s.land(out);
  const disc = vy * vy + 2 * g * (y0 - land);
  if (disc >= 0) tl = (vy + Math.sqrt(disc)) / g;
  if (u > tl) {
    out.set(s.o.x + s.v.x * tl, land + 0.002, s.o.z + s.v.z * tl);
    const k = 1 - Math.exp(-(u - tl) * 6); // ковзання після удару
    out.x += s.v.x * 0.05 * k; out.z += s.v.z * 0.05 * k;
    return tl;
  }
  return u;
}
function updateShards(t) {
  let gi = 0;
  SH.forEach((s, i) => {
    const u = t - s.t0;
    if (u < 0) { _m.makeScale(0, 0, 0); shardIM.setMatrixAt(i, _m); if (s.glint) glintIM.setMatrixAt(gi++, _m); return; }
    const ua = shardPos(s, u, _p);
    _q.setFromAxisAngle(s.axis, ua * s.rate);
    _s.setScalar(s.size);
    _m.compose(_p, _q, _s); shardIM.setMatrixAt(i, _m);
    if (s.glint) {
      const tw = 0.5 + 0.5 * Math.sin(t * 23 + i);
      _s.setScalar(s.size * (u < 0.6 ? 1 : 0.6) * tw); _m.compose(_p, _q, _s); glintIM.setMatrixAt(gi++, _m);
    }
  });
  shardIM.instanceMatrix.needsUpdate = true; glintIM.instanceMatrix.needsUpdate = true;
}

// ---------- свічки ----------
const flameTex = canvasTex(64, 128, (c, w, h) => {
  const g = c.createRadialGradient(w / 2, h * 0.68, 2, w / 2, h * 0.6, h * 0.5);
  g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.35, 'rgba(255,200,90,0.95)'); g.addColorStop(1, 'rgba(255,120,20,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(w / 2, 4); c.quadraticCurveTo(w, h * 0.75, w / 2, h - 4); c.quadraticCurveTo(0, h * 0.75, w / 2, 4); c.fill();
}, {});
const candles = R.candles.map((p, i) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: new THREE.Color(5, 3, 1.2), transparent: true, depthWrite: false }));
  s.center.set(0.5, 0.12); scene.add(s);
  const l = new THREE.PointLight('#ff9a40', 0.7, 2.2, 2); l.position.copy(p).add(new THREE.Vector3(0, 0.06, 0)); scene.add(l);
  return { s, l, p, ph: i * 1.7 };
});
function flameLife(t, i) {
  // гаснуть від крику: бореться 17.2 → гасне на «гаснуть»
  const out = T.gasnut + i * 0.12;
  if (t < T.shout) return 1;
  if (t >= out) return 0;
  return clamp(1 - (t - T.shout) / (out - T.shout), 0, 1) ** 0.5 * (0.6 + 0.4 * Math.abs(Math.sin(t * 31 + i)));
}

// ---------- м'які спрайти (дим, «ДЗЕНЬ»-спалах, кільця звуку) ----------
const puffTex = canvasTex(128, 128, (c, w, h) => {
  const r = rng(4);
  for (let i = 0; i < 9; i++) {
    const x = w / 2 + (r() - 0.5) * 40, y = h / 2 + (r() - 0.5) * 40, rad = 26 + r() * 22;
    const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
  }
});
function sprites(n, map, color, seed, add = false) {
  const r = rng(seed), arr = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    s.visible = false; s.renderOrder = 6; scene.add(s);
    arr.push({ s, r: [r(), r(), r(), r(), r(), r()] });
  }
  return arr;
}
function spriteUpdate(list, t, spec) {
  list.forEach(({ s, r }, i) => {
    const st = spec(i, r, t);
    if (!st) { s.visible = false; return; }
    s.visible = true; s.position.copy(st.p); s.scale.set(st.size * (st.sx || 1), st.size, 1); s.material.opacity = st.o; s.material.rotation = st.rot || 0;
    if (st.col) s.material.color.copy(st.col);
  });
}
const smoke = sprites(24, puffTex, new THREE.Color(0.55, 0.5, 0.48), 11);
const arcTex = canvasTex(256, 256, (c, w, h) => {
  c.lineCap = 'round';
  c.beginPath(); c.arc(40, 128, 150, -0.75, 0.75); c.lineWidth = 34; c.strokeStyle = 'rgba(42,29,23,0.9)'; c.stroke();
  c.beginPath(); c.arc(40, 128, 150, -0.75, 0.75); c.lineWidth = 18; c.strokeStyle = '#ffffff'; c.stroke();
}, {});
const shoutArcs = sprites(40, arcTex, new THREE.Color(2.2, 0.75, 0.35), 13);
const songArcs = sprites(14, arcTex, new THREE.Color(0.5, 1.7, 2.1), 17);
const starTex = canvasTex(256, 256, (c, w, h) => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.15, 'rgba(220,245,255,0.8)'); g.addColorStop(1, 'rgba(160,220,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 8; i++) { c.save(); c.translate(128, 128); c.rotate(i * Math.PI / 4); c.beginPath(); c.moveTo(0, -6); c.lineTo(124 * (i % 2 ? 0.55 : 1), 0); c.lineTo(0, 6); c.fill(); c.restore(); }
}, {});
const ringTex = canvasTex(256, 256, (c) => { c.beginPath(); c.arc(128, 128, 110, 0, 7); c.lineWidth = 14; c.strokeStyle = '#ffffff'; c.stroke(); }, {});
const bursts = sprites(42, starTex, new THREE.Color(4, 4.5, 5), 19, true);
const rings = sprites(8, ringTex, new THREE.Color(1.4, 1.8, 2.2), 23, true);

// ---------- герої ----------
const boy = makeCharacter(BOY);
const chef = makeCharacter(CHEF);
scene.add(boy.root, chef.root);
const PB = new THREE.Vector3(-0.6, 0, -1.42), PC = new THREE.Vector3(0.62, 0, -1.42);
boy.root.position.copy(PB); chef.root.position.copy(PC);

// вінчик шефа (знак паспорта) — у правій руці
const whisk = new THREE.Group(); chef.arms.R.grip.add(whisk);
{
  const chromeM = new THREE.MeshStandardMaterial({ color: '#dfe3e6', metalness: 1, roughness: 0.18, envMap: envTex, envMapIntensity: 1.6 });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#7a1f2b', roughness: 0.4 })); h.position.y = -0.03; whisk.add(h);
  for (let i = 0; i < 5; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.0022, 6, 24, Math.PI), chromeM); w.rotation.set(0, (i / 5) * Math.PI, Math.PI); w.scale.set(0.75, 2.0, 1); w.position.y = -0.09; whisk.add(w); }
  whisk.rotation.z = Math.PI; // віночками вгору з кулака
  whisk.position.set(0, 0.03, 0.01);
}
// фартух (рожевий, з рюшами) — шеф простягає хлопцю
const apronTex = canvasTex(256, 360, (c, w, h) => {
  c.lineJoin = 'round';
  c.beginPath(); c.moveTo(70, 20); c.lineTo(186, 20); c.lineTo(196, 120); c.lineTo(240, 150); c.lineTo(228, 330); c.quadraticCurveTo(128, 352, 28, 330); c.lineTo(16, 150); c.lineTo(60, 120); c.closePath();
  c.lineWidth = 12; c.strokeStyle = OUT; c.stroke(); c.fillStyle = '#ef7fa0'; c.fill();
  c.save(); c.clip(); c.fillStyle = '#d0587e'; c.fillRect(0, 0, 50, h);
  c.fillStyle = '#ffffff'; for (let x = 20; x < w; x += 26) { c.beginPath(); c.arc(x, 334, 13, 0, 7); c.fill(); }
  c.fillStyle = '#ffd0de'; c.beginPath(); c.roundRect(80, 200, 96, 64, 10); c.fill(); c.lineWidth = 6; c.strokeStyle = OUT; c.stroke();
  c.fillStyle = '#7a1f2b'; c.beginPath(); c.arc(128, 232, 12, 0, 7); c.fill();
  c.restore();
}, {});
const apron = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), new THREE.MeshStandardMaterial({ map: apronTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }));
apron.geometry.translate(0, -0.21, 0); apron.castShadow = true; scene.add(apron);

// ---------- вирази (§2.7: причина → кліп → зміна; тримати ≥ 1 с) ----------
const F = (o) => ({ open: 1, browL: 0, browR: 0, browInL: 0, browInR: 0, mouth: 'smile', eyeScale: 1, sweat: 0, happy: false, ...o });
const FACES = {
  sly: F({ open: 0.8, browR: 0.022, mouth: 'smirk' }),
  smug: F({ open: 0.62, browL: 0.012, browR: 0.03, mouth: 'smirk' }),
  happy: F({ browL: 0.012, browR: 0.012, mouth: 'smile' }),
  proud: F({ open: 0, browL: 0.02, browR: 0.02, mouth: 'grin', happy: true }),
  worried: F({ browL: 0.012, browR: 0.012, browInL: 0.022, browInR: 0.022, mouth: 'o', eyeScale: 0.96, sweat: 0.7 }),
  shock: F({ browL: 0.038, browR: 0.038, browInL: 0.01, browInR: 0.01, mouth: 'O', eyeScale: 1.2, sweat: 1 }),
  tired: F({ open: 0.48, browL: -0.012, browR: -0.012, browInL: -0.016, browInR: -0.016, mouth: 'flat' }),
  inhale: F({ open: 0, browL: 0.02, browR: 0.02, mouth: 'o' }),
  shout: F({ open: 0, browL: -0.006, browR: -0.006, browInL: -0.024, browInR: -0.024, mouth: 'O' }),
  squint: F({ open: 0, browL: -0.004, browR: -0.004, browInL: -0.02, browInR: -0.02, mouth: 'frown', sweat: 0.4 }),
  annoyed: F({ open: 0.55, browL: -0.008, browR: -0.008, browInL: -0.018, browInR: -0.018, mouth: 'flat' }),
  think: F({ open: 0.9, browL: 0.032, browR: -0.004, mouth: 'flat' }),
  idea: F({ browL: 0.03, browR: 0.03, mouth: 'grin', eyeScale: 1.1 }),
  listen: F({ open: 0.62, browL: 0.016, browR: 0.016, mouth: 'smile' }),
  sing: F({ open: 0, browL: 0.024, browR: 0.024, browInL: 0.01, browInR: 0.01, mouth: 'o', happy: true }),
  opera: F({ open: 0, browL: 0.036, browR: 0.036, mouth: 'O', happy: true }),
  skeptic: F({ open: 0.8, browL: -0.006, browR: 0.036, mouth: 'flat' }),
  curious: F({ open: 1, browL: 0.022, browR: 0.022, mouth: 'o', eyeScale: 1.06 }),
  horror: F({ browL: 0.04, browR: 0.04, browInL: 0.02, browInR: 0.02, mouth: 'O', eyeScale: 1.25, sweat: 1 }),
  despair: F({ open: 0.5, browL: 0.006, browR: 0.006, browInL: 0.032, browInR: 0.032, mouth: 'frown', sweat: 0.6 }),
  sheepish: F({ open: 0.9, browL: 0.012, browR: 0.012, browInL: 0.018, browInR: 0.018, mouth: 'grin', sweat: 1 }),
};
const blinkFn = (list) => (t) => {
  let c = 0;
  for (const b of list) c = Math.max(c, 1 - Math.abs(t - b) / (2.6 / FPS));
  return c > 0.62 ? 0 : 1 - c * 1.3;
};
function faceFn(EXPR, extraBlinks, look, talk) {
  const blinks = [...EXPR.map((e) => e[0]).filter((x) => x > 0), ...extraBlinks];
  const bo = blinkFn(blinks);
  return (t) => {
    let i = 0; while (i + 1 < EXPR.length && t >= EXPR[i + 1][0]) i++;
    const cur = FACES[EXPR[i][1]], prev = i ? FACES[EXPR[i - 1][1]] : cur;
    const u = i ? easeSine((t - EXPR[i][0]) / 0.18) : 1;
    const f = {};
    for (const k of ['open', 'browL', 'browR', 'browInL', 'browInR', 'eyeScale', 'sweat']) f[k] = lerp(prev[k], cur[k], u);
    f.mouth = cur.mouth; f.happy = !!cur.happy; f.wink = false;
    f.open = cur.happy ? 0 : f.open * bo(t);
    f.look = look(t);
    if (talk) { const m = talk(t); if (m) f.mouth = m; }
    return f;
  };
}
// репліки шефа (у переказі диктора) — шеф ворушить ротом за словами
function talkFn(ranges) {
  return (t) => {
    for (const [a, b] of ranges) if (t >= a && t < b) {
      const w = WORDS.find((x) => t >= x[1] && t < x[2] + 0.04);
      if (!w) return 'smile';
      const k = Math.floor((t - w[1]) * 9) % 2;
      return k ? 'o' : (w[0].length > 5 ? 'O' : 'smile');
    }
    return null;
  };
}

// ---------- хлопець ----------
const boyEXPR = [
  [0, 'sly', 0], [T.bachyte + 0.4, 'smug', 0.3], [T.obid, 'happy', 0.5], [T.misyats + 0.1, 'sly', 0.3],
  [T.shef + 0.2, 'curious', 0.3], [T.opera + 0.3, 'sly', 0.3],
  [T.inhale - 0.2, 'inhale', 0.4], [T.shout, 'shout', 1], [T.tablo + 0.1, 'curious', 0.4], [T.crack, 'annoyed', 0.5],
  [T.shout2 - 0.1, 'shout', 1], [T.nichogo, 'tired', 0.6], [T.fartukh - 0.25, 'worried', 0.5],
  [T.yak, 'think', 0.4], [T.nu, 'idea', 0.9], [34.0, 'sly', 0.3], [T.tap + 0.15, 'listen', 0.5],
  [T.hz, 'smug', 0.3], [T.sing - 0.35, 'sing', 0.4],
  [T.break, 'shock', 1], [52.29, 'proud', 0.9], [T.ale + 0.15, 'curious', 0.4], [T.sorok, 'worried', 0.5],
  [T.cascade, 'horror', 1], [T.bezk + 0.1, 'sheepish', 0.6],
];
const boyLook = track([
  [0, [0.9, 0.5]], [T.bachyte, [0.9, 0.5]], [T.bachyte + 0.15, [0.4, 0.95]], [T.shef - 0.1, [0.4, 0.95]], [T.shef + 0.1, [0.8, -0.5]],
  [T.opera, [0.8, 0.2]], [T.inhale - 0.2, [0.8, 0.0]], [T.tablo, [0.7, -0.6]], [T.crack + 0.2, [0.6, -0.7]],
  [T.nichogo, [0.3, -0.8]], [T.fartukh - 0.3, [0.8, 0.0]], [T.yak - 0.1, [0.8, 0.0]], [T.yak + 0.1, [-0.5, 0.9]],
  [T.nu - 0.1, [-0.5, 0.9]], [T.nu + 0.08, [0.6, 0.2]], [34.0, [0.85, -0.7]], [T.hz - 0.15, [0.85, -0.6]], [T.hz, [0.6, 0.95]],
  [T.sing - 0.4, [0.6, 0.95]], [T.sing - 0.25, [0.85, -0.6]], [T.break, [0.85, -0.6]], [T.break + 0.1, [0.6, -0.3]],
  [52.29, [0.0, 0.0]], [T.ale, [0.0, 0.0]], [T.ale + 0.12, [-0.3, 0.95]], [T.cascade, [-0.3, 0.95]], [T.cascade + 0.1, [0.0, 0.7]],
  [T.posudu, [0.0, 0.5]], [T.posudu + 0.1, [-0.9, 0.0]],
]);
const boyFace = faceFn(boyEXPR, [1.6, 6.2, 13.2, 27.0, 30.0, 38.4, 41.1, 55.6, 61.2], boyLook);
// цілі рук у просторі фігури (x — до шефа, y — від підлоги)
const GL = 0.6; // відстань від хлопця до келиха по x
const boyHR = track([
  [0, [0.42, 1.38]], [0.5, [0.5, 1.5]], [1.46, [0.5, 1.52]], [3.0, [0.5, 1.5]],
  [T.bachyte, [0.2, 0.9]], [T.obid - 0.2, [0.2, 0.9]], [T.obid, [0.06, 1.02]], [T.misyats - 0.1, [0.06, 1.02]], [T.misyats + 0.2, [0.32, 1.45]], [T.posud + 0.4, [0.3, 1.4]], [T.shef, [0.2, 0.9]],
  [T.opera, [0.08, 1.12]], [T.inhale - 0.3, [0.06, 1.1]], [T.inhale, [0.22, 0.98]], [T.shout - 0.1, [0.24, 1.02]], [T.shout + 0.05, [0.12, 0.92]], [T.tablo, [0.12, 0.92]],
  [T.tablo + 0.3, [0.2, 0.9]], [T.shout2 - 0.15, [0.22, 1.0]], [T.shout2 + 0.1, [0.32, 1.56], 'back'], [T.nichogo - 0.1, [0.3, 1.55]], [T.nichogo + 0.25, [0.17, 0.82]],
  [T.yak - 0.2, [0.17, 0.82]], [T.yak + 0.3, [0.08, 1.32]], [T.nu - 0.1, [0.08, 1.32]], [T.nu + 0.15, [0.26, 1.68], 'back'], [33.6, [0.26, 1.64]],
  [34.6, [0.5, 1.1]], [35.6, [GL - 0.06, 1.03]], [T.tap - 0.06, [GL - 0.06, 1.04]], [T.tap, [GL - 0.035, 1.03], 'lin'], [T.tap + 0.12, [GL - 0.12, 1.08]],
  [T.tap + 0.6, [0.26, 1.62]], [T.hz + 1.5, [0.26, 1.64]],
  [T.sing - 0.3, [0.3, 1.2]], [T.sing + 0.5, [0.34, 1.28]], [44.0, [0.3, 1.2]], [45.0, [0.36, 1.3]], [46.0, [0.3, 1.2]], [47.0, [0.36, 1.3]], [48.0, [0.3, 1.2]], [49.0, [0.36, 1.32]], [50.0, [0.3, 1.22]], [51.0, [0.38, 1.34]],
  [T.break, [0.38, 1.34]], [T.break + 0.12, [0.2, 1.4]], [52.29, [0.2, 1.4]], [52.5, [0.14, 1.2]], [T.vshchent, [0.24, 1.66], 'back'], [T.ale, [0.24, 1.6]],
  [T.ale + 0.4, [0.18, 0.95]], [T.cascade - 0.1, [0.18, 0.95]], [T.cascade + 0.12, [0.2, 1.62], 'back'], [T.bezk, [0.2, 1.6]], [T.bezk + 0.3, [0.05, 1.18]], [62.5, [0.04, 1.18]],
]);
const boyHL = track([
  [0, [-0.2, 0.92]], [1.9, [-0.2, 0.92]], [2.5, [0.02, 1.3]], [3.3, [0.02, 1.3]], [T.bachyte + 0.2, [-0.2, 0.9]],
  [T.obid - 0.2, [-0.2, 0.9]], [T.obid, [-0.06, 1.0]], [T.misyats, [-0.06, 1.0]], [T.misyats + 0.3, [-0.2, 0.9]],
  [T.opera, [-0.04, 1.1]], [T.inhale - 0.3, [-0.06, 1.1]], [T.inhale, [-0.22, 0.98]], [T.shout - 0.1, [-0.24, 1.02]], [T.shout + 0.05, [-0.3, 0.9]], [T.tablo, [-0.3, 0.9]],
  [T.tablo + 0.3, [-0.2, 0.9]], [T.shout2 - 0.15, [-0.22, 1.0]], [T.shout2 + 0.1, [-0.32, 1.56], 'back'], [T.nichogo - 0.1, [-0.3, 1.55]], [T.nichogo + 0.25, [-0.17, 0.82]],
  [T.yak, [-0.17, 0.84]], [T.yak + 0.3, [-0.02, 1.08]], [T.nu, [-0.02, 1.08]], [T.nu + 0.3, [-0.2, 0.9]],
  [T.tap + 0.1, [-0.2, 0.9]], [T.tap + 0.35, [-0.27, 1.43]], [T.hz - 0.3, [-0.27, 1.43]], [T.hz, [-0.2, 0.92]],
  [T.sing - 0.3, [-0.02, 1.2]], [T.break, [-0.02, 1.2]], [T.break + 0.12, [-0.24, 1.45]], [52.5, [-0.2, 0.92]],
  [T.cascade - 0.1, [-0.2, 0.92]], [T.cascade + 0.12, [-0.2, 1.62], 'back'], [T.bezk, [-0.2, 1.6]], [T.bezk + 0.3, [-0.04, 1.16]], [62.5, [-0.05, 1.16]],
]);
const boyFormR = (t) => (t < 3.3 ? 'point' : t < T.obid ? 'relax' : t < T.misyats ? 'open' : t < T.posud + 0.5 ? 'open'
  : t < T.inhale ? 'relax' : t < T.tablo + 0.3 ? 'fist' : t < T.shout2 - 0.15 ? 'relax' : t < T.nichogo + 0.2 ? 'fist'
  : t < T.yak ? 'relax' : t < T.nu ? 'fist' : t < 34.4 ? 'point' : t < T.tap + 0.4 ? 'point' : t < T.sing - 0.3 ? 'point'
  : t < T.break ? 'open' : t < 52.5 ? 'open' : t < T.ale + 0.3 ? 'fist' : t < T.cascade ? 'relax' : t < T.bezk + 0.2 ? 'open' : 'relax');
const boyFormL = (t) => (t < 2.3 ? 'relax' : t < 3.3 ? 'point' : t < T.inhale ? 'relax' : t < T.tablo + 0.3 ? 'fist' : t < T.shout2 - 0.15 ? 'relax' : t < T.nichogo + 0.2 ? 'fist'
  : t < T.tap + 0.2 ? 'relax' : t < T.hz ? 'open' : t < T.sing - 0.3 ? 'relax' : t < T.break ? 'open' : t < 52.5 ? 'open' : t < T.cascade ? 'relax' : t < T.bezk + 0.2 ? 'open' : 'relax');
const boyLean = track([[0, 0.06], [3.0, 0.06], [T.bachyte + 0.2, -0.03], [T.shef, -0.03], [T.shef + 0.3, 0.03], [T.inhale - 0.2, 0.02], [T.inhale + 0.6, -0.1], [T.shout - 0.05, -0.12], [T.shout + 0.12, -0.17, 'back'], [T.tablo, -0.15],
  [T.tablo + 0.4, -0.04], [T.shout2 - 0.15, 0.03], [T.shout2 + 0.12, -0.2, 'back'], [T.nichogo - 0.1, -0.19], [T.nichogo + 0.3, 0.06], [T.yak, 0.04], [T.nu + 0.2, -0.03],
  [35.0, -0.12], [T.tap + 0.4, -0.08], [T.tap + 0.8, -0.02], [T.sing, -0.04], [T.break, -0.06], [T.break + 0.12, 0.14, 'back'], [52.4, 0.04], [T.vshchent, -0.04], [T.cascade, -0.02], [T.cascade + 0.15, 0.12, 'back'], [T.bezk + 0.4, 0.03], [62.5, 0.05]]);
const boyHead = track([[0, -0.08], [T.bachyte, 0.05], [T.shef, -0.08], [T.inhale, 0.06], [T.shout, -0.12], [T.tablo, -0.1], [T.tablo + 0.4, -0.06], [T.nichogo, 0.1], [T.yak, 0.12], [T.nu, -0.05],
  [T.tap, -0.12], [T.tap + 0.4, 0.14], [T.hz, 0.0], [T.sing, 0.1], [45, -0.04], [46.5, 0.1], [48, -0.04], [49.5, 0.1], [T.break, 0.0], [52.5, 0.04], [T.ale + 0.2, 0.15], [T.cascade, 0.0], [62.5, 0.06]]);
const boyX = track([[0, 0], [T.break, 0], [T.break + 0.15, 0.04], [52.5, 0.0], [T.posudu, 0.0], [62.5, -0.32]]);
const boyY = track([[0, 0], [T.cascade, 0], [T.cascade + 0.06, -0.03], [T.cascade + 0.2, 0.08], [T.cascade + 0.38, 0.0, 'lin'], [T.cascade + 0.45, -0.02], [T.cascade + 0.6, 0], [T.posudu, 0],
  [T.posudu + 0.3, 0.03], [T.posudu + 0.6, 0], [T.posudu + 0.9, 0.03], [T.posudu + 1.2, 0], [T.posudu + 1.5, 0.03], [T.posudu + 1.8, 0], [T.posudu + 2.1, 0.03], [T.posudu + 2.4, 0], [62.5, 0.02]]);
const boyBreath = (t) => 0.007 * Math.sin((t / 3.2) * Math.PI * 2) + 0.07 * easeSine((t - T.inhale) / 1.2) * (1 - easeSine((t - T.shout) / 0.25)) + 0.05 * easeSine((t - (T.shout2 - 0.6)) / 0.5) * (1 - easeSine((t - T.shout2) / 0.2));

// ---------- шеф (дивиться вліво: x < 0 — до столу) ----------
const chefEXPR = [
  [0, 'smug', 0], [T.obid, 'skeptic', 0.4], [T.misyats, 'idea', 0.4], [T.shef + 0.2, 'smug', 0.3],
  [13.3, 'opera', 0.6], [15.0, 'smug', 0.3], [T.shout, 'squint', 0.7], [T.tablo + 0.3, 'smug', 0.4], [T.crack, 'proud', 0.5],
  [T.shout2 - 0.1, 'squint', 0.7], [T.nichogo + 0.2, 'smug', 0.4], [T.fartukh, 'idea', 0.4], [T.yak, 'sly', 0.3], [T.nu + 0.3, 'skeptic', 0.4],
  [T.tap + 0.1, 'curious', 0.4], [T.sing - 0.25, 'squint', 0.4], [T.tykho, 'curious', 0.5], [47.0, 'worried', 0.4],
  [T.break, 'shock', 1], [52.6, 'horror', 0.4], [T.ale + 0.2, 'worried', 0.4], [T.notoyu, 'horror', 0.6], [T.cascade + 0.05, 'shock', 1], [T.bezk + 0.3, 'despair', 0.6],
];
const chefLook = track([
  [0, [-0.8, 0.6]], [1.5, [-0.8, 0.4]], [T.bachyte + 0.2, [-0.3, 0.95]], [T.misyats, [-0.3, 0.9]], [T.misyats + 0.12, [-0.9, 0.1]],
  [T.shef, [-0.8, -0.5]], [13.2, [-0.8, -0.5]], [13.4, [0.0, 0.3]], [15.1, [-0.8, 0.2]], [T.tablo + 0.3, [-0.8, 0.0]], [T.crack, [-0.8, -0.6]],
  [T.nichogo + 0.2, [-0.85, 0.1]], [T.pravoruch, [-0.6, 0.1]], [T.pravoruch + 0.12, [0.9, 0.5]], [T.yak, [0.9, 0.5]], [T.yak + 0.12, [-0.85, 0.0]],
  [34.0, [-0.85, -0.6]], [T.sing, [-0.85, 0.0]], [47.0, [-0.85, -0.6]], [T.break + 0.1, [-0.85, -0.3]], [52.6, [-0.9, 0.2]],
  [T.ale + 0.15, [0.0, 0.95]], [T.cascade + 0.1, [0.0, 0.8]], [T.posudu, [-0.5, -0.5]],
]);
const chefFace = faceFn(chefEXPR, [2.4, 6.0, 9.0, 21.0, 30.5, 39.0, 41.5, 49.5, 60.8], chefLook, talkFn([[12.88, 14.95], [T.myika, 28.5]]));
const chefHL = track([ // ліва (до столу): келих, фартух
  [0, [-0.24, 1.3]], [0.45, [-0.34, 1.76], 'back'], [T.shef - 0.2, [-0.34, 1.74]], [12.2, [-0.5, 1.2]], [12.9, [-0.58, 0.86]], [13.15, [-0.56, 0.88]],
  [13.5, [-0.05, 1.27]], [15.1, [-0.05, 1.27]], [15.5, [0.09, 1.12]], [T.shout - 0.15, [0.09, 1.12]], [T.shout + 0.1, [-0.25, 1.45]], [T.tablo + 0.2, [-0.25, 1.45]],
  [T.tablo + 0.5, [0.09, 1.12]], [T.shout2 - 0.25, [0.09, 1.12]], [T.shout2 + 0.0, [-0.25, 1.45]], [T.nichogo, [-0.25, 1.45]], [T.nichogo + 0.3, [-0.2, 0.95]],
  [26.3, [-0.2, 1.0]], [26.75, [-0.5, 1.36], 'back'], [T.yak + 0.6, [-0.48, 1.32]], [T.yak + 1.2, [-0.26, 1.16]],
  [T.sing - 0.4, [-0.26, 1.16]], [T.sing - 0.15, [-0.25, 1.46]], [T.tykho, [-0.25, 1.46]], [T.tykho + 0.35, [-0.24, 1.15]],
  [T.break, [-0.24, 1.15]], [T.break + 0.1, [-0.32, 1.62], 'back'], [52.6, [-0.3, 1.58]], [53.2, [-0.24, 1.14]],
  [T.notoyu - 0.3, [-0.24, 1.14]], [T.notoyu, [-0.17, 1.38]], [T.cascade, [-0.17, 1.38]], [T.cascade + 0.1, [-0.26, 1.66], 'back'], [T.bezk + 0.3, [-0.25, 1.62]], [T.posudu, [-0.2, 0.92]], [62.5, [-0.2, 0.9]],
]);
const chefHR = track([ // права: вінчик
  [0, [0.18, 1.14]], [T.bachyte, [0.18, 1.14]], [4.4, [0.3, 1.72], 'back'], [T.obid, [0.3, 1.7]], [T.misyats - 0.1, [0.25, 1.3]], [T.misyats + 0.2, [-0.02, 1.38]], [T.posud + 0.4, [-0.02, 1.36]],
  [T.shef + 0.3, [0.2, 1.1]], [13.2, [0.2, 1.1]], [13.6, [0.46, 1.5], 'back'], [15.1, [0.44, 1.52]], [15.5, [-0.09, 1.14]], [T.shout - 0.15, [-0.09, 1.14]], [T.shout + 0.1, [0.25, 1.45]], [T.tablo + 0.2, [0.25, 1.45]],
  [T.tablo + 0.5, [-0.09, 1.14]], [T.kelyh, [-0.09, 1.14]], [T.crack, [-0.1, 1.38]], [T.shout2 - 0.25, [-0.09, 1.14]], [T.shout2, [0.25, 1.45]], [T.nichogo, [0.25, 1.45]], [T.nichogo + 0.3, [0.2, 0.92]],
  [T.pravoruch - 0.2, [0.2, 0.95]], [T.pravoruch + 0.1, [0.5, 1.48], 'back'], [T.yak + 0.4, [0.48, 1.45]], [T.yak + 1.0, [0.2, 0.92]],
  [T.sing - 0.4, [0.2, 0.92]], [T.sing - 0.15, [0.25, 1.46]], [T.tykho, [0.25, 1.46]], [T.tykho + 0.35, [0.2, 0.95]],
  [T.break, [0.2, 0.95]], [T.break + 0.1, [0.32, 1.62], 'back'], [52.6, [0.3, 1.58]], [53.2, [0.2, 0.95]],
  [T.notoyu - 0.3, [0.2, 0.95]], [T.notoyu, [0.17, 1.38]], [T.cascade, [0.17, 1.38]], [T.cascade + 0.1, [0.26, 1.66], 'back'], [T.bezk + 0.3, [0.25, 1.62]], [T.posudu, [0.2, 0.9]], [62.5, [0.2, 0.88]],
]);
const chefFormL = (t) => (t < 13.0 ? 'fist' : t < 15.1 ? 'open' : t < T.shout - 0.15 ? 'relax' : t < T.tablo + 0.3 ? 'open' : t < T.shout2 - 0.25 ? 'relax' : t < T.nichogo + 0.2 ? 'open'
  : t < 26.4 ? 'relax' : t < T.sing - 0.4 ? 'fist' : t < T.tykho + 0.3 ? 'open' : t < T.break ? 'fist' : t < T.posudu ? 'open' : 'fist');
const chefFormR = (t) => (t < T.shout - 0.15 ? 'fist' : t < T.tablo + 0.3 ? 'open' : t < T.shout2 - 0.25 ? 'fist' : t < T.nichogo + 0.2 ? 'open'
  : t < T.sing - 0.4 ? 'fist' : t < T.tykho + 0.3 ? 'open' : t < T.break ? 'fist' : t < T.posudu ? 'open' : 'fist');
const chefLean = track([[0, -0.04], [T.shef, -0.03], [12.3, 0.08], [12.95, 0.12], [13.4, -0.06], [15.1, -0.02], [T.shout, -0.02], [T.shout + 0.15, -0.14, 'back'], [T.tablo + 0.2, -0.12], [T.tablo + 0.5, -0.03],
  [T.shout2, -0.03], [T.shout2 + 0.15, -0.2, 'back'], [T.nichogo, -0.18], [T.nichogo + 0.3, -0.06], [26.75, 0.08], [T.yak + 1, -0.03],
  [34.5, 0.1], [T.sing - 0.3, 0.06], [T.sing, -0.06], [T.tykho, -0.06], [T.tykho + 0.3, 0.06], [T.break, 0.12], [T.break + 0.12, -0.16, 'back'], [52.6, -0.05], [T.cascade, -0.03], [T.cascade + 0.15, -0.2, 'back'], [T.bezk + 0.5, 0.05], [62.5, 0.1]]);
const chefHead = track([[0, 0.06], [T.bachyte, -0.05], [T.misyats, 0.08], [13.3, -0.14], [15.1, 0.04], [T.shout, 0.1], [T.tablo + 0.4, 0.04], [T.crack, 0.1], [T.shout2, 0.14], [T.nichogo + 0.3, 0.05],
  [T.pravoruch, -0.1], [T.yak, 0.04], [T.nu + 0.3, 0.12], [34.5, 0.08], [T.tykho, -0.1], [47, 0.06], [T.break, 0.0], [52.6, 0.06], [T.ale + 0.2, -0.12], [T.cascade, 0.0], [T.posudu, 0.12], [62.5, 0.16]]);
const chefY = track([[0, 0], [T.break, 0], [T.break + 0.05, -0.02], [T.break + 0.2, 0.1], [T.break + 0.42, 0.0, 'lin'], [T.break + 0.5, -0.03], [T.break + 0.7, 0], [T.cascade, 0], [T.cascade + 0.3, -0.04], [T.posudu, -0.06], [62.5, -0.07]]);
const chefX = track([[0, 0], [T.break, 0], [T.break + 0.2, 0.06], [52.8, 0.03], [62.5, 0.03]]);
const chefSy = track([[0, 1], [T.posudu, 1], [T.posudu + 0.5, 0.96], [62.5, 0.955]]);

// squash/stretch на кожну зміну емоції (§2.6)
function squashFn(EXPR) {
  return (t) => {
    let sy = 1;
    for (const [tc, , s] of EXPR) {
      if (!s) continue;
      const u0 = (t - (tc - 0.2)) / 0.2;
      if (u0 > 0 && u0 < 1) sy -= 0.03 * s * Math.sin(Math.PI * u0);
      const u = (t - tc) / 0.55;
      if (u > 0 && u < 1) sy += 0.05 * s * Math.sin(Math.PI * u * 2) * Math.exp(-3 * u);
    }
    return sy;
  };
}
const boySq = squashFn(boyEXPR), chefSq = squashFn(chefEXPR);

// пружина волосся/ковпака — детермінована симуляція від нуля
function springFn(headF, leanF, yF, w = 18, z = 0.35) {
  let st = -1, sp;
  const reset = () => { st = 0; sp = { a: 0, va: 0, p: 0, vp: 0, ph: headF(0) + leanF(0), py: yF(0) }; };
  return (t) => {
    if (st < 0 || t < st) reset();
    const dt = 1 / FPS;
    while (st + dt <= t + 1e-6) {
      st += dt;
      const hd = headF(st) + leanF(st), y = yF(st);
      const vH = (hd - sp.ph) / dt, vY = (y - sp.py) / dt; sp.ph = hd; sp.py = y;
      sp.va += (-w * w * sp.a - 2 * z * w * sp.va - vH * 6) * dt; sp.a += sp.va * dt;
      sp.vp += (-w * w * sp.p - 2 * z * w * sp.vp - vY * 4) * dt; sp.p += sp.vp * dt;
    }
    return { lag: clamp(sp.a * 0.25, -0.14, 0.14), puff: clamp(-sp.p * 0.25, -0.05, 0.12) };
  };
}
const boySpring = springFn(boyHead, boyLean, boyY), chefSpring = springFn(chefHead, chefLean, chefY, 14, 0.3);

// вітер від крику (0…1)
function wind(t) {
  const a = clamp((t - T.shout) / 0.15, 0, 1) * (1 - clamp((t - (T.tablo - 0.1)) / 0.4, 0, 1));
  const b = clamp((t - T.shout2) / 0.15, 0, 1) * (1 - clamp((t - (T.nichogo - 0.1)) / 0.4, 0, 1)) * 1.4;
  return Math.max(a, b);
}

function boyPose(t) {
  const h = boySpring(t), wd = wind(t);
  const shake = wd > 0 ? 0.006 * Math.sin(t * 70) * wd : 0;
  const micro = (ph) => 0.004 * Math.sin(t * 2.3 + ph);
  const hr = boyHR(t), hl = boyHL(t);
  return {
    x: boyX(t) + 0.006 * Math.sin(t / 4.2 * Math.PI * 2) + shake, y: boyY(t), sy: boySq(t) * (1 + 0.03 * wd), lean: boyLean(t), breath: boyBreath(t),
    head: boyHead(t) + 0.03 * Math.sin(t * 0.9 + 1), hairLag: h.lag - 0.06 * wd, hairPuff: h.puff + 0.05 * wd,
    hR: [hr[0] + micro(0), hr[1] + micro(1)], hL: [hl[0] + micro(2), hl[1] + micro(3)],
    formR: boyFormR(t), formL: boyFormL(t), wristR: 0, wristL: 0, legS: 1 + Math.min(0, boyY(t)) * 0.8,
    face: boyFace(t),
  };
}
function chefPose(t) {
  const h = chefSpring(t), wd = wind(t);
  const micro = (ph) => 0.004 * Math.sin(t * 2.1 + ph);
  const hr = chefHR(t), hl = chefHL(t);
  // ковпак: вітер відхиляє, шок підкидає
  const pop = t > T.break && t < T.break + 1.2 ? 0.1 * Math.sin(Math.PI * clamp((t - T.break) / 0.5, 0, 1)) : 0;
  const pop2 = t > T.cascade ? 0.06 * Math.sin(Math.PI * clamp((t - T.cascade) / 0.45, 0, 1)) : 0;
  const droop = t > T.posudu ? -0.35 * easeSine((t - T.posudu) / 0.8) : 0;
  return {
    x: chefX(t) + 0.005 * Math.sin(t / 3.9 * Math.PI * 2 + 1), y: chefY(t), sy: chefSq(t) * chefSy(t), lean: chefLean(t), breath: 0.008 * Math.sin((t / 3.6) * Math.PI * 2 + 1),
    head: chefHead(t) + 0.025 * Math.sin(t * 0.8 + 2), hairLag: h.lag, hairPuff: h.puff,
    toqueTilt: -0.32 * wd * (0.8 + 0.2 * Math.sin(t * 40)) + droop, toqueUp: pop + pop2,
    hR: [hr[0] + micro(0), hr[1] + micro(1)], hL: [hl[0] + micro(2), hl[1] + micro(3)],
    formR: chefFormR(t), formL: chefFormL(t), wristR: 0, wristL: 0, legS: 1 + Math.min(0, chefY(t)) * 0.8,
    face: chefFace(t),
  };
}

// ---------- коливання келиха (стилізовано: 7 «ударів» на секунду замість 880) ----------
const P = 1 / 7, ARC_T = 0.55;
const SONG0 = T.sing + 0.08;
function heroWobble(t) {
  let a = 0;
  if (t > T.tap) a += 0.035 * Math.exp(-(t - T.tap) * 1.3);
  if (t > SONG0 + ARC_T) a += 0.004 + 0.125 * Math.pow(clamp((t - SONG0 - ARC_T) / (T.break - SONG0 - ARC_T), 0, 1), 2.0);
  if (wind(t) > 0) a += 0.003;
  const ph = 2 * Math.PI * (t - (SONG0 + ARC_T)) / P;
  return a * Math.sin(ph);
}

// ---------- табло (§10: цифри — на табло) ----------
function txt(c, s, x, y, size, col, align = 'center', stroke = 0) {
  c.font = `900 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  if (stroke) { c.lineJoin = 'round'; c.lineWidth = stroke; c.strokeStyle = '#000'; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
}
const popK = (t, t0, d = 0.25) => (t >= t0 ? 1 + 0.35 * Math.max(0, 1 - (t - t0) / d) : 0);
let dbKey = '';
function dbValue(t) {
  if (t >= T.shout && t < T.tablo + 1.0) return Math.round(lerp(42, 100, easeSine((t - T.shout) / 1.1)) + (t > T.sto ? Math.sin(t * 17) * 2 : 0));
  if (t >= T.tablo + 1.0 && t < T.shout2) return Math.round(lerp(100, 44, easeSine((t - T.tablo - 1.0) / 0.8)));
  if (t >= T.shout2 && t < T.nichogo) return Math.round(lerp(44, 115, easeSine((t - T.shout2) / 0.6)) + Math.sin(t * 19) * 1.5);
  if (t >= T.sing && t < T.break) return Math.round(lerp(42, 60, easeSine((t - T.sing) / 0.5)));
  if (t >= T.break && t < T.break + 0.9) return Math.round(lerp(96, 50, (t - T.break) / 0.9));
  if (t >= T.cascade && t < T.cascade + 1.2) return Math.round(lerp(120, 70, (t - T.cascade) / 1.2));
  return 40 + Math.round(Math.sin(Math.floor(t * 4) * 1.7) * 2);
}
function drawDb(t) {
  const v = dbValue(t);
  const hit = t >= T.sto && t < T.sto + 0.25 ? 1 : t >= T.tykho && t < T.tykho + 0.25 ? 2 : 0;
  const k = `${v}|${hit ? Math.floor(t * 30) : 0}`;
  if (k === dbKey) return; dbKey = k;
  const { ctx: c, cv, tex } = R.dbBoard;
  c.fillStyle = '#0b0705'; c.fillRect(0, 0, cv.width, cv.height);
  txt(c, 'ГУЧНІСТЬ', 260, 40, 34, '#c8b8a0');
  const col = v >= 95 ? '#ff4a3a' : v >= 70 ? '#ffb23a' : '#5cff9a';
  const pk = hit ? popK(t, hit === 1 ? T.sto : T.tykho) : 1;
  txt(c, `${v} дБ`, 260, 140, 112 * pk, col);
  // шкала-сходинки
  for (let i = 0; i < 20; i++) {
    const on = i < (v - 20) / 5;
    c.fillStyle = on ? (i >= 15 ? '#ff4a3a' : i >= 10 ? '#ffb23a' : '#5cff9a') : '#2a201a';
    c.fillRect(30 + i * 23.5, 222, 18, 50);
  }
  tex.needsUpdate = true;
}
let hzKey = '';
function drawHz(t) {
  const on = t >= T.tap;
  const sing = t >= T.sing && t < T.break + 0.3;
  const voice = sing ? Math.round(lerp(640, 880, easeSine((t - T.sing) / (43.34 - T.sing)))) : 0;
  const lock = sing && t >= 43.34;
  const after = t >= T.ale;
  const k = `${on}|${voice}|${lock}|${after}|${Math.floor(t * 15)}`;
  if (k === hzKey) return; hzKey = k;
  const { ctx: c, cv, tex } = R.hzBoard;
  c.fillStyle = '#0b0705'; c.fillRect(0, 0, cv.width, cv.height);
  txt(c, 'ЧАСТОТА', 260, 40, 34, '#c8b8a0');
  if (!on) { txt(c, '— Гц', 260, 150, 100, '#4a3a30'); tex.needsUpdate = true; return; }
  const pk = popK(t, T.hz) || 1;
  // хвилі: келих (бурштин) і голос (бірюза)
  const wave = (f, col, amp, y0) => { c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); for (let x = 20; x <= 500; x += 4) { const y = y0 + Math.sin((x / 480) * f * 0.06 - t * 9) * amp; x === 20 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); };
  wave(880, 'rgba(255,178,58,0.55)', 26, 240);
  if (sing) wave(voice, 'rgba(92,225,255,0.8)', 22, 240);
  if (sing) {
    txt(c, `келих 880`, 140, 115, 52, '#ffb23a');
    txt(c, lock ? `голос 880 ✓` : `голос ${voice}`, 375, 115, 52, lock ? '#5cff9a' : '#5ce1ff');
    txt(c, 'Гц', 260, 175, 40, '#c8b8a0');
  } else if (after) {
    txt(c, '40 × 880 Гц', 260, 135, 82, '#ffb23a');
  } else txt(c, '880 Гц', 260, 135, 110 * pk, '#ffb23a');
  tex.needsUpdate = true;
}
let chKey = '';
function chalkText(c, s, x, y, size, col = '#f4f0e6', align = 'center') {
  c.font = `900 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = col; c.globalAlpha = 0.92; c.fillText(s, x, y); c.globalAlpha = 1;
}
function chalkIcon(c, kind, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 7; c.strokeStyle = '#f4f0e6'; c.lineCap = 'round'; c.lineJoin = 'round';
  if (kind === 'glass') { c.beginPath(); c.moveTo(-26, -40); c.quadraticCurveTo(-30, 6, 0, 10); c.quadraticCurveTo(30, 6, 26, -40); c.moveTo(0, 10); c.lineTo(0, 38); c.moveTo(-18, 40); c.lineTo(18, 40); c.stroke(); }
  if (kind === 'plate') { c.beginPath(); c.ellipse(0, 0, 40, 16, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(0, -2, 24, 8, 0, 0, 7); c.stroke(); }
  if (kind === 'sink') { c.beginPath(); c.moveTo(-40, -6); c.lineTo(40, -6); c.lineTo(30, 26); c.lineTo(-30, 26); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(10, -6); c.lineTo(10, -36); c.lineTo(-12, -36); c.lineTo(-12, -26); c.stroke(); }
  c.restore();
}
function drawChalk(t) {
  let mode = 'logo';
  if (t >= T.rule && t < T.yak) mode = 'rule';
  else if (t >= T.yak && t < T.nu) mode = 'q';
  else if (t >= T.nu && t < T.khvylia) mode = 'rez';
  else if (t >= T.khvylia && t < T.break) mode = 'amp';
  else if (t >= T.break && t < T.ale) mode = 'boom';
  else if (t >= T.ale) mode = 'count';
  const step = mode === 'amp' ? Math.floor(t * 15) : mode === 'rez' ? Math.floor(t * 20) : Math.floor(t * 10);
  const left = mode === 'count' ? shelfGlasses.filter((g) => t < g.tb).length : 0;
  const k = mode + step + '|' + left;
  if (k === chKey) return; chKey = k;
  const { ctx: c, cv, tex } = R.chalk;
  c.fillStyle = '#1c2a24'; c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = 'rgba(255,255,255,0.04)'; for (let i = 0; i < 12; i++) c.fillRect(0, i * 42, cv.width, 18);
  const X = cv.width / 2;
  if (mode === 'logo') {
    chalkText(c, '«КРИШТАЛЬ»', X, 200, 118, '#f2d48a');
    chalkText(c, '★ ★ ★', X, 330, 70);
  } else if (mode === 'rule') {
    chalkText(c, 'ПРАВИЛО', X, 70, 76, '#f2d48a');
    if (t >= 5.89) { chalkIcon(c, 'glass', 110, 190, 1.0); chalkText(c, 'голосом', 200, 190, 56, '#f4f0e6', 'left'); }
    if (t >= T.obid) { chalkText(c, '→', 500, 190, 64); chalkIcon(c, 'plate', 590, 195, 0.9); }
    if (t >= T.free) chalkText(c, '0 ₴', 770, 190, 96 * (popK(t, T.free) || 1), '#9fe8a8');
    if (t >= 8.65) { chalkText(c, '✗', 110, 360, 84, '#ff8a7a'); chalkText(c, 'не розбив', 175, 360, 56, '#f4f0e6', 'left'); }
    if (t >= T.misyats) { chalkText(c, '→', 500, 360, 64); chalkIcon(c, 'sink', 590, 360, 0.9); }
    if (t >= T.misyats) chalkText(c, '30 днів', 770, 360, 74 * (popK(t, T.misyats) || 1), '#ff8a7a');
  } else if (mode === 'q') {
    chalkText(c, 'ЯК?', X, 250, 220 * (popK(t, T.yak, 0.3) || 1), '#f2d48a');
  } else if (mode === 'rez') {
    const word = 'РЕЗОНАНС', n = Math.min(word.length, Math.floor((t - T.nu) / 0.17) + 1);
    chalkText(c, word.slice(0, n), X, 170, 128, '#f2d48a');
    if (t >= T.nota) chalkText(c, 'своя нота', X, 330, 74);
    if (t >= T.hz) chalkText(c, '= 880 Гц', X, 430, 74 * (popK(t, T.hz) || 1), '#ffb23a');
  } else if (mode === 'amp') {
    chalkText(c, 'ПОШТОВХ — ВЧАСНО', X, 60, 64, '#f2d48a');
    // зростаюча хвиля: кожен поштовх збільшує розмах
    const x0 = 60, x1 = 860, y0 = 300, dur = T.break - T.khvylia, prog = clamp((t - T.khvylia) / dur, 0, 1);
    c.strokeStyle = 'rgba(244,240,230,0.35)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.stroke();
    c.strokeStyle = '#5ce1ff'; c.lineWidth = 8; c.beginPath();
    const xe = x0 + (x1 - x0) * prog;
    for (let x = x0; x <= xe; x += 3) { const u = (x - x0) / (x1 - x0); const a = 12 + 160 * u * u; const y = y0 - Math.sin(u * 42) * a; x === x0 ? c.moveTo(x, y) : c.lineTo(x, y); }
    c.stroke();
    // стрілки поштовхів на гребенях
    c.fillStyle = '#ffb23a';
    for (let k = 1; k < 7; k++) { const u = (Math.PI / 2 + k * 2 * Math.PI) / 42; const x = x0 + (x1 - x0) * u; if (x > xe) break; const a = 12 + 160 * u * u; c.beginPath(); c.moveTo(x - 16, y0 - a - 40); c.lineTo(x + 16, y0 - a - 40); c.lineTo(x, y0 - a - 12); c.fill(); }
    chalkText(c, 'розмах ↑', 760, 455, 52, '#9fe8a8');
  } else if (mode === 'boom') {
    chalkText(c, 'ДЗЕНЬ!', X, 200, 170 * (popK(t, T.break, 0.3) || 1), '#ffb23a');
    if (t >= T.vshchent) chalkText(c, 'вщент', X, 380, 96);
  } else {
    chalkText(c, 'НА ПОЛИЦІ', X, 80, 70, '#f2d48a');
    const n = t >= T.sorok ? left : 0;
    if (t >= T.sorok) chalkText(c, `${n}`, X, 230, 200 * (popK(t, T.sorok, 0.3) || 1), n === 40 ? '#f4f0e6' : '#ff8a7a');
    if (t >= T.notoyu && t < T.cascade) chalkText(c, 'по 880 Гц', X, 410, 70, '#ffb23a');
    if (t >= T.bezk) { chalkText(c, 'обід 0 ₴', 230, 420, 66 * (popK(t, T.bezk) || 1), '#9fe8a8'); }
    if (t >= T.minus) { chalkText(c, '−40', 700, 420, 110 * (popK(t, T.minus, 0.3) || 1), '#ff6a5a'); }
  }
  tex.needsUpdate = true;
}

// ---------- камера: [t, fx, fy, fz, dist, yaw, h, roll] (§5) ----------
const CAMK = [
  [0.0, 0.06, 1.55, -1.4, 1.9, 0.06, 0.02, 0.02],          // гак: келих угорі, палець хлопця
  [1.8, 0.02, 1.52, -1.4, 1.6, -0.04, 0.02, -0.01],
  [3.2, 0.0, 1.6, -1.45, 1.8, -0.02, 0.05, 0.0],
  [4.0, 0.0, 2.44, -2.85, 1.85, 0.0, -0.06, 0.015],         // дошка «ПРАВИЛО»
  [10.3, 0.0, 2.44, -2.85, 1.7, 0.02, -0.05, -0.01],
  [11.0, -0.02, 1.2, -1.3, 1.45, 0.12, 0.42, 0.0],          // шеф ставить келих
  [12.8, 0.06, 1.12, -1.28, 1.0, 0.18, 0.45, -0.015],
  [13.6, 0.38, 1.5, -1.4, 1.7, 0.1, 0.1, 0.02],            // «опера»
  [15.0, -0.4, 1.55, -1.5, 1.9, -0.12, 0.05, -0.01],       // вдих
  [17.0, -0.35, 1.55, -1.45, 1.7, -0.1, 0.05, 0.0],
  [17.35, -0.32, 1.55, -1.45, 1.35, -0.06, 0.04, 0.03],      // КРИК: наїзд
  [18.9, -0.55, 2.2, -2.4, 1.55, -0.12, 0.0, -0.02],
  [19.4, -0.92, 2.42, -2.85, 1.0, -0.06, -0.02, 0.01],      // табло тремтить
  [20.15, -0.92, 2.42, -2.85, 0.95, -0.02, -0.02, 0.0],
  [20.5, 0.0, 0.98, -1.45, 0.85, 0.05, 0.5, 0.0],           // свічки гаснуть
  [21.4, 0.0, 0.98, -1.3, 0.62, 0.1, 0.5, -0.01],           // келих — ціленький
  [22.9, 0.0, 0.98, -1.27, 0.55, 0.16, 0.52, 0.01],
  [23.3, 0.0, 1.38, -1.42, 2.05, 0.0, 0.12, 0.0],           // крик №2: загальний
  [24.9, 0.0, 1.4, -1.42, 1.85, 0.05, 0.12, -0.02],
  [26.0, 0.3, 1.48, -1.4, 1.9, 0.12, 0.06, 0.0],           // фартух
  [27.6, 0.38, 1.5, -1.45, 1.85, 0.12, 0.06, 0.0],
  [28.4, 1.1, 1.85, -2.5, 1.7, -0.15, 0.0, -0.02],         // «МИЙКА →»
  [29.1, -0.45, 1.55, -1.45, 1.6, -0.12, 0.02, 0.0],         // «Як?» — хлопець думає
  [31.2, -0.45, 1.55, -1.45, 1.45, -0.08, 0.02, 0.015],
  [31.9, 0.0, 2.44, -2.85, 1.62, 0.02, -0.05, 0.0],         // «РЕЗОНАНС»
  [33.6, 0.0, 2.44, -2.85, 1.48, -0.04, -0.05, -0.01],
  [34.6, 0.0, 0.98, -1.25, 0.62, 0.0, 0.5, 0.0],            // стук нігтем
  [36.2, 0.0, 0.98, -1.25, 0.5, 0.06, 0.5, 0.02],
  [37.6, 0.35, 1.9, -2.1, 1.6, 0.02, 0.0, 0.0],
  [39.4, 0.92, 2.42, -2.85, 0.95, 0.06, -0.02, -0.01],      // табло Гц
  [41.2, 0.92, 2.42, -2.85, 0.9, 0.02, -0.02, 0.0],
  [42.3, -0.2, 1.36, -1.38, 1.9, -0.08, 0.12, 0.0],         // спів
  [44.1, -0.05, 1.38, -1.38, 2.1, -0.02, 0.12, 0.0],
  [44.6, 0.1, 1.42, -1.4, 2.2, 0.04, 0.12, 0.0],            // «Тихо» — шеф відкриває вуха
  [45.4, 0.0, 2.44, -2.85, 1.62, 0.0, -0.05, 0.0],           // дошка: поштовх вчасно
  [47.3, 0.0, 2.44, -2.85, 1.5, 0.05, -0.05, -0.01],
  [48.0, 0.0, 0.99, -1.25, 0.95, 0.02, 0.48, 0.0],          // наїзд на келих
  [51.4, 0.0, 0.99, -1.24, 0.5, 0.0, 0.5, 0.0],
  [52.1, 0.0, 1.05, -1.25, 0.7, 0.0, 0.48, 0.02],           // ДЗЕНЬ
  [52.6, -0.25, 1.45, -1.4, 1.95, -0.06, 0.06, -0.01],       // хлопець гордий
  [53.6, -0.25, 1.45, -1.4, 1.9, -0.04, 0.06, 0.0],
  [54.2, 0.0, 1.46, -2.72, 1.55, 0.0, 0.02, 0.01],          // полиця: 40 келихів
  [56.2, 0.0, 1.46, -2.72, 1.3, 0.06, 0.02, -0.01],
  [57.3, 0.3, 1.55, -2.0, 2.35, 0.1, 0.06, 0.0],             // шеф у жаху
  [58.0, 0.0, 1.55, -2.3, 2.7, 0.0, 0.05, 0.0],             // каскад
  [59.5, 0.0, 1.55, -2.3, 2.85, -0.02, 0.05, 0.01],
  [60.2, 0.05, 1.7, -1.8, 3.2, 0.0, 0.05, 0.0],            // фінал
  [62.5, -0.05, 1.68, -1.8, 3.0, -0.06, 0.05, -0.01],
];
const camTrack = track(CAMK.map(([t, ...v]) => [t, v]));
const EYE_Y = boy.eyeY;
function shakeAt(t) {
  const imp = (t0, a, d) => (t > t0 ? a * Math.exp(-(t - t0) / d) : 0);
  return imp(T.shout, 0.012, 1.2) * (t < T.tablo + 0.5 ? 1 : 0) + imp(T.shout2, 0.016, 1.0) * (t < T.nichogo + 0.5 ? 1 : 0) + imp(T.break, 0.02, 0.35) + imp(T.cascade, 0.016, 0.8);
}
function camAt(t) {
  const [fx, fy, fz, dist0, yaw0, h, roll0] = camTrack(t);
  const sh = shakeAt(t);
  const yaw = yaw0 + 0.012 * Math.sin(t * 0.7) + 0.004 * Math.sin(t * 1.9) + sh * Math.sin(t * 53);
  const dist = dist0 * (1 + 0.015 * Math.sin(t * 0.53 + 1));
  const roll = roll0 + 0.007 * Math.sin(t * 0.9 + 2) + sh * 0.8 * Math.sin(t * 47 + 1);
  const pos = new THREE.Vector3(fx + Math.sin(yaw) * dist, fy + h + sh * 0.5 * Math.sin(t * 61), fz + Math.cos(yaw) * dist);
  pos.y = Math.max(pos.y, EYE_Y + 0.01); // ніколи нижче очей героя (§5.1)
  return { pos, target: new THREE.Vector3(fx, fy, fz), roll, dist: pos.distanceTo(new THREE.Vector3(fx, fy, fz)) };
}

// ---------- постобробка: DOF (з depth), bloom (HDR, поріг 6), грейд ----------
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
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.5, 0.45, 6.0); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, aspect: { value: W / H }, flashK: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float aspect, flashK;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126,0.7152,0.0722));
      c = mix(vec3(l), c, 1.12);
      c *= mix(vec3(0.95,0.99,1.06), vec3(1.05,1.0,0.94), smoothstep(0.05,0.6,l)); // теплі світла / холодні тіні
      vec2 d = (vUv-0.5)*vec2(aspect,1.0)*1.25;
      float vg = 1.0 - 0.17*smoothstep(0.25, 0.75, length(d));
      float hk = smoothstep(2.5, 4.0, max(c.r, max(c.g, c.b)));
      c *= mix(vg, 1.0, hk);
      c += flashK * vec3(0.9,0.97,1.0);
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

// ---------- субтитри: 1–2 слова, Inter Black, 70 % висоти (§8) ----------
const NUM = { 'вісімсот вісімдесят': '880', 'Сто децибел!': '100 дБ!', 'сорок келихів.': '40 келихів', 'сорок': '40', 'мінус сорок': '−40' };
const HITS = new Set(['келих', 'Бачите,', '0 ₴', '100 дБ!', 'тріщинки.', 'Нічого.', 'Ну,', 'резонанс.', 'дзінь!', '880', 'Тихо.', 'Дзень!', 'вщент.', '40', '40 келихів', '−40', 'безкоштовний.', 'оперу!»']);
const SUBS = (() => {
  const ws = WORDS.filter((w) => w[0] !== '—');
  const out = []; let i = 0;
  while (i < ws.length) {
    let [a, s, e] = [ws[i][1], ws[i][0], ws[i][2]];
    // числа — разом, цифрами
    const two = i + 1 < ws.length ? `${ws[i][0]} ${ws[i + 1][0]}` : '';
    if (NUM[two]) { out.push([s0(ws[i][1]), ws[i + 1][2], NUM[two]]); i += 2; continue; }
    if (NUM[s]) { out.push([s0(a), e, NUM[s]]); i++; continue; }
    const endsHard = /[.!?:…»,]$/.test(s);
    const nx = ws[i + 1];
    if (!endsHard && nx && !NUM[nx[0]] && (s.length + nx[0].length <= 13) && nx[1] - e < 0.3 && !(i + 2 < ws.length && NUM[`${nx[0]} ${ws[i + 2][0]}`])) {
      s = `${s} ${nx[0]}`; e = nx[2]; i++;
    }
    out.push([s0(a), e, s]); i++;
  }
  function s0(x) { return Math.max(0, x - 0.06); }
  // тримати до наступного (без мерехтіння)
  for (let k = 0; k < out.length; k++) out[k][1] = k + 1 < out.length ? Math.min(out[k + 1][0], out[k][1] + 0.5) : out[k][1] + 0.7;
  return out.map(([a, b, s]) => [a, b, s.replace(/[«»]/g, ''), HITS.has(s) || HITS.has(s.split(' ').pop()) ? 1 : 0]);
})();
const out = document.getElementById('out'); out.width = W; out.height = H;
const octx = out.getContext('2d');
function drawSubs(t) {
  const s = SUBS.find(([a, b]) => t >= a && t < b);
  if (!s) return;
  const [a, , text, hit] = s;
  const pop = hit ? 1 + 0.2 * Math.max(0, 1 - (t - a) / (6 / FPS)) : 1;
  const size = 84 * SCALE * pop;
  octx.save();
  octx.font = `900 ${size}px ${FONT}`;
  octx.textAlign = 'center'; octx.textBaseline = 'alphabetic';
  const x = W / 2, y = H * 0.70;
  octx.lineJoin = 'round';
  octx.shadowColor = 'rgba(0,0,0,0.45)'; octx.shadowBlur = 14 * SCALE; octx.shadowOffsetY = 4 * SCALE;
  octx.lineWidth = 0.12 * 0.73 * size * 2; octx.strokeStyle = '#000'; octx.strokeText(text, x, y);
  octx.shadowColor = 'transparent';
  octx.fillStyle = hit && /\d/.test(text) ? '#ffd35a' : '#ffffff'; octx.fillText(text, x, y);
  octx.restore();
}

// ---------- кадр як чиста функція часу ----------
const GRIP = new THREE.Vector3(), MOUTH = new THREE.Vector3(), TMP = new THREE.Vector3();
const toScreen = (v) => { const p = v.clone().project(camera); return [p.x * W / 2, p.y * H / 2]; };

function seek(t) {
  R.life.forEach((f) => f(t));

  // камера першою (білборди героїв залежать від неї)
  const c = camAt(t);
  camera.position.copy(c.pos); camera.up.set(0, 1, 0); camera.lookAt(c.target); camera.rotateZ(c.roll);
  camera.updateMatrixWorld(true);
  dofPass.mat.uniforms.focus.value = c.dist;
  dofPass.mat.uniforms.ap.value = 0.9 * Math.min(1.25, 2.0 / Math.max(0.6, c.dist));

  // герої
  boy.apply(boyPose(t)); chef.apply(chefPose(t));
  for (const [ch, p] of [[boy, PB], [chef, PC]]) { ch.root.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); ch.root.updateMatrixWorld(true); }

  // келих: у руці шефа → на столі (12.9) → вщент (51.49)
  chef.arms.L.grip.getWorldPosition(GRIP);
  const held = GRIP.clone().add(new THREE.Vector3(0, -0.1, 0.02));
  const k = easeSine((t - 12.6) / 0.3);
  hero.grp.position.copy(held.lerp(G0, k));
  const wob = heroWobble(t);
  hero.bowlG.scale.set(1 + wob, 1 - Math.abs(wob) * 0.15, 1 - wob);
  hero.grp.rotation.set(0, Math.atan2(camera.position.x - hero.grp.position.x, camera.position.z - hero.grp.position.z), wind(t) > 0 ? Math.sin(t * 60) * 0.006 : 0);
  hero.bowlG.visible = t < T.break;
  const ringGlow = (t > T.tap ? 3 * Math.exp(-(t - T.tap) * 2) : 0) + (t > SONG0 ? 4 * Math.pow(clamp((t - SONG0) / (T.break - SONG0), 0, 1), 2) * (0.6 + 0.4 * Math.abs(Math.sin(Math.PI * (t - SONG0 - ARC_T) / P))) : 0);
  hero.rim.material.color.setScalar(1.6 + ringGlow);

  // полиця: 40 келихів дзвенять (53.7) і падають каскадом (58.1)
  shelfGlasses.forEach((g) => {
    const ring = t > T.ale ? 0.008 + 0.08 * Math.pow(clamp((t - T.ale) / (g.tb - T.ale), 0, 1), 1.6) : 0;
    const w = ring * Math.sin(2 * Math.PI * (t - T.ale) / P + g.ph);
    g.bowlG.scale.set(1 + w, 1, 1 - w);
    g.grp.position.set(g.p.x + (ring > 0.03 ? Math.sin(t * 41 + g.ph) * 0.003 : 0), g.p.y + (ring > 0.05 ? Math.abs(Math.sin(t * 37 + g.ph)) * 0.006 : 0), g.p.z);
    g.grp.rotation.y = Math.atan2(camera.position.x - g.p.x, camera.position.z - g.p.z);
    g.bowlG.visible = t < g.tb;
    g.rim.material.color.setScalar(1.6 + (t > T.ale && t < g.tb ? ring * 30 : 0));
  });
  updateShards(t);

  // фартух: з'являється в лівій руці шефа на «фартух», висить і гойдається
  const apronOn = t >= 26.4;
  apron.visible = apronOn;
  if (apronOn) {
    chef.arms.L.grip.getWorldPosition(TMP);
    apron.position.copy(TMP).add(new THREE.Vector3(0, -0.01, 0.03));
    const s = t < T.posudu ? easeOutBack(clamp((t - 26.4) / 0.25, 0, 1)) : 1;
    apron.scale.setScalar(s);
    apron.rotation.set(0, chef.root.rotation.y, Math.sin((t - 26.4) * 4.2) * 0.12 * Math.exp(-(t - 26.4) * 0.6) + Math.sin(t * 1.7) * 0.03 + (t > T.posudu ? 0.1 : 0));
  }

  // табло й дошка
  drawDb(t); drawHz(t); drawChalk(t);
  const shakeB = t > T.tablo && t < T.svichky + 0.2 ? 0.012 : t > T.shout2 && t < T.nichogo ? 0.01 : t > T.cascade && t < T.cascade + 0.8 ? 0.01 : 0;
  R.dbBoard.grp.position.x = -0.92 + Math.sin(t * 63) * shakeB; R.dbBoard.grp.rotation.z = Math.sin(t * 47) * shakeB * 2;
  R.hzBoard.grp.rotation.z = Math.sin(t * 51) * shakeB * 1.5;
  R.chalk.grp.rotation.z = Math.sin(t * 43) * shakeB;

  // свічки: полум'я хилиться від крику і гасне
  candles.forEach((cd, i) => {
    const life = flameLife(t, i), wd = wind(t);
    const fl = 1 + 0.08 * Math.sin(t * 13 + cd.ph) + 0.05 * Math.sin(t * 29 + cd.ph);
    cd.s.visible = life > 0.02;
    cd.s.position.copy(cd.p).add(new THREE.Vector3(0.012 * wd, 0, 0));
    cd.s.scale.set(0.028 * (1 + 0.6 * wd), 0.065 * life * fl, 1);
    cd.s.material.rotation = -0.9 * wd * life;
    cd.l.intensity = 0.7 * life * fl;
  });
  spriteUpdate(smoke, t, (i, r) => {
    const cd = candles[i % 2], t0 = T.gasnut + (i % 2) * 0.12 + Math.floor(i / 2) * 0.12;
    const age = t - t0; if (age < 0 || age > 2.2) return null;
    return { p: cd.p.clone().add(new THREE.Vector3(Math.sin(age * 3 + i) * 0.02 + age * 0.03, age * 0.22, 0)), size: 0.02 + age * 0.06, o: (1 - age / 2.2) * 0.45, rot: r[0] * 6 };
  });

  // рот хлопця → дуги звуку
  boy.head.localToWorld(MOUTH.set(BOY.fx + 0.005, 0.118, 0.01));
  const heroTop = hero.grp.position.clone().add(new THREE.Vector3(0, 0.17, 0));
  const [mx, my] = toScreen(MOUTH), [gx, gy] = toScreen(heroTop);
  const ang = Math.atan2(gy - my, gx - mx);
  // крик: хаотичні червоні дуги віялом
  spriteUpdate(shoutArcs, t, (i, r) => {
    const win = i < 20 ? [T.shout + 0.05, T.tablo - 0.1] : [T.shout2 + 0.05, T.nichogo - 0.1];
    const per = 0.09, j = i % 20, span = win[1] - win[0];
    const age = ((t - win[0] - j * per) % (20 * per) + 20 * per) % (20 * per);
    if (t < win[0] + j * per || t > win[1] + 0.5 || age > 0.75) return null;
    const a = ang + (r[0] - 0.5) * 1.1;
    const d = age * (1.6 + r[1]);
    const p = MOUTH.clone().add(new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d * 0.8, 0.02));
    return { p, size: 0.08 + age * 0.55, o: Math.min(1, age / 0.05) * (1 - age / 0.75) * 0.9, rot: a };
  });
  // песня: рівні бірюзові дуги з періодом P — кожна приходить на гребінь коливання
  spriteUpdate(songArcs, t, (i) => {
    const n = Math.floor((t - SONG0) / P) - i;
    if (n < 0) return null;
    const t0 = SONG0 + n * P, age = t - t0;
    if (age > ARC_T || t0 > T.break - ARC_T + 0.01) return null;
    const u = age / ARC_T;
    const p = MOUTH.clone().lerp(heroTop, u);
    return { p, size: 0.05 + u * 0.07, o: Math.min(1, u * 5) * (1 - Math.max(0, u - 0.85) / 0.15) * 0.95, rot: ang };
  });

  // ДЗЕНЬ: спалах + зірки-іскри + кільця
  const g = G0.clone().add(new THREE.Vector3(0, 0.17, 0));
  spriteUpdate(bursts, t, (i, r) => {
    const big = i === 0;
    const tb = i < 30 ? T.break : shelfGlasses[Math.floor(r[0] * 40)].tb;
    const age = t - tb - (big ? 0 : r[1] * 0.08);
    if (age < 0 || age > (big ? 0.5 : 0.7)) return null;
    if (big) return { p: g, size: 0.25 + age * 1.2, o: 0.45 * Math.exp(-age * 9), rot: age * 2 };
    const src = i < 30 ? g : shelfGlasses[Math.floor(r[0] * 40)].p.clone().add(new THREE.Vector3(0, 0.15, 0));
    const a = r[2] * Math.PI * 2, d = age * (0.6 + r[3] * 1.2) * (i < 30 ? 1 : 0.6);
    return { p: src.clone().add(new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d * 0.8 + 0.05, 0.05)), size: (0.02 + r[4] * 0.05) * (1 - age / 0.7), o: 1 - age / 0.7, rot: r[5] * 6 };
  });
  spriteUpdate(rings, t, (i, r) => {
    const t0 = i < 3 ? T.tap + i * 0.25 : i < 5 ? T.break + (i - 3) * 0.08 : T.cascade + (i - 5) * 0.15;
    const age = t - t0; if (age < 0 || age > 0.8) return null;
    const src = i < 5 ? g : new THREE.Vector3(0, 1.55, R.BZ + 0.2);
    const sz = i < 3 ? 0.06 + age * 0.35 : i < 5 ? 0.1 + age * 1.2 : 0.2 + age * 1.3;
    return { p: src, size: sz, o: (1 - age / 0.8) * (i < 5 ? 0.7 : 0.35) };
  });
  flash.position.copy(g).add(new THREE.Vector3(0, 0.1, 0.25));
  flash.intensity = (t > T.break ? 3.5 * Math.exp(-(t - T.break) * 6) : 0) + (t > T.tap ? 1.2 * Math.exp(-(t - T.tap) * 5) : 0);
  grade.uniforms.flashK.value = (t > T.break ? 0.1 * Math.exp(-(t - T.break) * 14) : 0) + (t > T.cascade ? 0.18 * Math.exp(-(t - T.cascade) * 4) : 0);

  composer.render();
  octx.clearRect(0, 0, W, H);
  octx.drawImage(glc, 0, 0);
  drawSubs(t);
}

window.OPENER = {
  W, H, FPS, DURATION, SUBS,
  seek,
  frame(t, q = 0.93) { seek(t); return out.toDataURL('image/jpeg', q); },
  ready: document.fonts.load(`900 80px "Inter Display Black"`).then(() => true),
};
seek(0);
