// «Потворне дерево» — тестовий мультфільм за RULEBOOK.md («Мальовниче 3D»: контур лише на персонажах).
// Кадр — функція часу: render(t) не залежить від попередніх кадрів; випадковість лише сідована.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';

const W = innerWidth, H = innerHeight, FPS = 30;
const TL = await (await fetch('timing.json')).json();
const CU = await (await fetch('cues.json')).json();
const DUR = TL.DUR;

// ───────────────────────── утиліти
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const sstep = (a, b, x) => { const u = ramp(x, a, b); return u * u * (3 - 2 * u); };
const eio = u => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eout = u => 1 - Math.pow(1 - clamp(u), 3);
const eback = (u, s = 1.9) => { u = clamp(u) - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// ключові пози: keys = [[t, {поле: значення}], ...]; між ключами — easeInOut, поза межами — утримання
function kp(t, keys) {
  const out = {};
  const fields = new Set(); keys.forEach(k => Object.keys(k[1]).forEach(f => fields.add(f)));
  for (const f of fields) {
    const ks = keys.filter(k => f in k[1]);
    if (t <= ks[0][0]) { out[f] = ks[0][1][f]; continue; }
    if (t >= ks[ks.length - 1][0]) { out[f] = ks[ks.length - 1][1][f]; continue; }
    let i = 0; while (ks[i + 1][0] < t) i++;
    const [t0, a] = ks[i], [t1, b] = ks[i + 1];
    const v0 = a[f], v1 = b[f];
    out[f] = typeof v0 === 'number' ? lerp(v0, v1, eio((t - t0) / (t1 - t0))) : v0;
  }
  return out;
}
const step = (t, keys) => { let v = keys[0][1]; for (const [k, x] of keys) if (t >= k) v = x; return v; };

// ───────────────────────── рендер і пост
const out = document.getElementById('out'); out.width = W; out.height = H;
const octx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 700);
const post = makePost(renderer, scene, camera, W, H, { ssaa: 1, ao: true, aoAmt: .55, aoRadius: .35 });
post.dof.maxCoc = 9;
{ const ao = post.dof.ao, orig = ao.render.bind(ao), hid = [];
  ao.render = (...a) => { scene.traverse(o => { if (o.visible && (o.isSprite || (o.material && o.material.transparent))) { hid.push(o); o.visible = false; } }); orig(...a); hid.forEach(o => (o.visible = true)); hid.length = 0; }; }
post.bloom.strength = .32; post.bloom.radius = .55; post.bloom.threshold = 1.25;
post.vig.material.uniforms.amt.value = .32;

// ───────────────────────── текстури з полотна
function ctex(w, h, draw, { rep = null, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = 8; return t;
}
function speckle(g, w, h, seed, base, cols, n, len, alpha = .5) {
  const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.globalAlpha = .1; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 14 + r() * 40, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, l = len * (.4 + r()); g.globalAlpha = alpha; g.strokeStyle = cols[(r() * cols.length) | 0]; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y - l); g.stroke(); }
  g.globalAlpha = 1;
}
const grassTex = ctex(512, 512, (g, w, h) => speckle(g, w, h, 7, '#5d9a3c', ['#4a8430', '#6fae47', '#89c257', '#3f7529'], 3000, 9), { rep: [70, 70] });
const soilTex = ctex(256, 256, (g, w, h) => speckle(g, w, h, 11, '#6e5440', ['#5a4434', '#806652', '#8c745c', '#4c3a2c'], 900, 4, .6), { rep: [2, 2] });
const barkTex = ctex(256, 512, (g, w, h) => {
  const r = mulberry(5); g.fillStyle = '#6d5949'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = r() * w; g.strokeStyle = ['#594637', '#7f6a57', '#4c3b2e', '#8b7764'][i % 4]; g.globalAlpha = .55; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(x, r() * h); let y = r() * h; g.bezierCurveTo(x + (r() - .5) * 20, y, x + (r() - .5) * 20, y + 60, x + (r() - .5) * 10, y + 80 + r() * 90); g.stroke(); }
  g.globalAlpha = 1;
}, { rep: [1, 1] });
const soft = ctex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const blobTex = ctex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.55, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const starTex = ctex(128, 128, (g) => {
  g.translate(64, 64); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 60); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,240,190,.9)'); gr.addColorStop(1, 'rgba(255,220,120,0)');
  g.fillStyle = gr; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 4 * (k % 2 ? 1 : 1)); }
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 9 : 62; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
  g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill();
});

// ───────────────────────── матеріали
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .75, ...o });
const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), toneMapped: true });
const shadowAll = o => { o.traverse(m => { if (m.isMesh && !m.userData.noShadow) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

// контур (inverted hull) сталої товщини в пікселях
const olCache = new Map();
function olMat(px) {
  if (!olCache.has(px)) olCache.set(px, new THREE.ShaderMaterial({
    uniforms: { px: { value: px }, res: { value: new THREE.Vector2(W, H) } }, side: THREE.BackSide,
    vertexShader: `uniform float px; uniform vec2 res;
      void main(){ vec4 c = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        vec3 n = normalize(normalMatrix * normal); vec2 d = (projectionMatrix * vec4(n, 0.)).xy * res; float l = length(d);
        d = l > 1e-5 ? d / l : vec2(0.); c.xy += d * px * 2. / res * c.w; gl_Position = c; }`,
    fragmentShader: `void main(){ gl_FragColor = vec4(.012, .01, .016, 1.); }`
  }));
  return olCache.get(px);
}
function ol(mesh, px = 2.2) { const o = new THREE.Mesh(mesh.geometry, olMat(px)); o.userData.noShadow = true; o.castShadow = false; mesh.add(o); return mesh; }

// ───────────────────────── небо, світло
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, glowC: { value: new THREE.Color() }, sunDir: { value: V3(0, 0, -1) } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform vec3 top, mid, bot, glowC, sunDir; varying vec3 vP;
    void main(){ float h = vP.y; vec3 c = h > 0. ? mix(mid, top, pow(smoothstep(0., .5, h), .75)) : mix(mid, bot, smoothstep(0., -.15, h));
      float s = max(dot(normalize(vP), normalize(sunDir)), 0.); c += glowC * (pow(s, 10.) * .9 + pow(s, 3.) * .25);
      gl_FragColor = vec4(c, 1.); }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMat); sky.renderOrder = -10; scene.add(sky);
const stars = (() => { const r = mulberry(99), p = []; for (let i = 0; i < 500; i++) { const a = r() * Math.PI * 2, e = .12 + r() * 1.3; p.push(Math.cos(a) * Math.cos(e) * 450, Math.sin(e) * 450, Math.sin(a) * Math.cos(e) * 450); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(1.4, 1.5, 1.8), size: 1.6, sizeAttenuation: false, fog: false })); })();
scene.add(stars);
const sunG = new THREE.Group(); { const d = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), glow(5, 3.2, 1.6)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: new THREE.Color(2.2, 1.2, .55), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(48, 48, 1); sunG.add(d, s); sunG.position.set(-95, 9, -140); scene.add(sunG); }
const moonG = new THREE.Group(); { const d = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 16), glow(2.4, 2.6, 3.1)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: new THREE.Color(.4, .55, .9), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(10, 10, 1); moonG.add(d, s); moonG.position.set(-13, 13.4, -44); scene.add(moonG); }
[sunG, moonG].forEach(g => g.traverse(m => { if (m.material) m.material.fog = false; }));

const hemi = new THREE.HemisphereLight(); scene.add(hemi);
const key = new THREE.DirectionalLight(); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 60 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.camera.updateProjectionMatrix();
const rim = new THREE.DirectionalLight();
scene.add(key, key.target, rim, rim.target);
scene.fog = new THREE.Fog(0xffffff, 28, 150);

const MODES = {
  day: { top: '#5d7fd0', mid: '#f4a58f', bot: '#f6c08a', glowC: [1.3, .65, .25], fog: '#f0b392', hemiS: '#b4b8e8', hemiG: '#86694a', hemiI: 1.45,
         key: '#ffc890', keyI: 3.3, keyDir: [-6, 5.2, 4.5], rim: '#ffb6cc', rimI: 1.3, rimDir: [5, 4, -6], exp: 1.06, win: 0.15, warm: .3, sat: 1.04, lift: 'rgb(18,14,24)' },
  night: { top: '#0a1440', mid: '#26468f', bot: '#14244a', glowC: [.12, .2, .45], fog: '#1c3166', hemiS: '#5574d4', hemiG: '#121a33', hemiI: 1.0,
         key: '#8eaeff', keyI: 1.5, keyDir: [-5, 8, 4], rim: '#bcd2ff', rimI: 2.4, rimDir: [-4, 5, -8], exp: .87, win: 3.6, warm: -4.6, sat: .95, lift: 'rgb(10,16,34)' }
};

// ───────────────────────── земля і світ
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M('#ffffff', { map: grassTex, roughness: .95 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
function patch(x, z, rx, rz, mat, y = .004) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat); m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; }
const soilMat = M('#ffffff', { map: soilTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
patch(.1, .6, 1.5, 1.3, soilMat);   // голий ґрунт під потворним деревом

// трубчаста геометрія з радіусом, що змінюється (стовбур, гілки)
function tubeGeo(pts, rad, tub = 40, radial = 12, seed = 1) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))); const fr = curve.computeFrenetFrames(tub, false);
  const pos = [], uv = [], idx = [], len = curve.getLength();
  for (let i = 0; i <= tub; i++) {
    const u = i / tub, P = curve.getPointAt(u), N = fr.normals[i], B = fr.binormals[i], r = rad(u);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2, bump = 1 + .09 * Math.sin(a * 3 + u * 17 + seed) + .05 * Math.sin(a * 5 - u * 29 + seed * 2);
      const n = V3(0, 0, 0).addScaledVector(N, Math.cos(a)).addScaledVector(B, Math.sin(a)).normalize();
      pos.push(P.x + n.x * r * bump, P.y + n.y * r * bump, P.z + n.z * r * bump); uv.push(j / radial, u * len / 1.4);
    }
  }
  for (let i = 0; i < tub; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
function blobGeo(r, seed, amp = .12, detail = 3) {   // органічна «куля» для кущів і крон
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = V3(0, 0, 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); const k = 1 + amp * (Math.sin(n.x * 5 + seed) * Math.sin(n.y * 4 + seed * 2) * Math.sin(n.z * 6 + seed * 3)) + amp * .5 * Math.sin(n.x * 11 + n.y * 9 + seed); v.copy(n.multiplyScalar(r * k)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}

// потворне дерево
const tree = new THREE.Group(); scene.add(tree);
const barkMat = M('#ffffff', { map: barkTex, roughness: .95 });
const trunkPts = [[0, -.1, 0], [.12, .55, .04], [-.22, 1.15, 0], [.06, 1.75, -.08], [.42, 2.25, 0], [.2, 2.85, .08], [-.12, 3.3, .04]];
tree.add(new THREE.Mesh(tubeGeo(trunkPts, u => lerp(.34, .09, Math.pow(u, .8)) * (1 + .5 * Math.exp(-Math.pow(u / .07, 2))) + .07 * Math.exp(-Math.pow((u - .42) / .045, 2)), 60, 14, 1), barkMat));
const branches = [
  [[[-.16, 1.45, 0], [-.7, 1.85, .1], [-1.12, 1.72, .22], [-1.38, 1.3, .28]], .085, .025],
  [[[.36, 2.15, 0], [.85, 2.62, -.1], [1.12, 3.15, 0], [1.0, 3.62, .12]], .075, .02],
  [[[.02, 2.95, .05], [-.48, 3.45, 0], [-.9, 3.55, -.2]], .06, .018],
  [[[.08, .98, .08], [.38, 1.04, .36]], .075, .06],
  [[[.26, 2.62, .05], [.56, 3.02, .38], [.48, 3.32, .6]], .045, .015],
  [[[-.1, 3.25, .04], [.08, 3.75, -.05], [-.1, 4.0, 0]], .05, .012]
];
branches.forEach(([pts, r0, r1], i) => tree.add(new THREE.Mesh(tubeGeo(pts, u => lerp(r0, r1, u), 24, 9, i + 3), barkMat)));
{ // дупло, гриби-трутовики, жалюгідне листя
  const hole = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), M('#1c120c', { roughness: 1 })); hole.scale.set(.7, 1.1, .35); hole.position.set(-.16, 1.12, .27); tree.add(hole);
  const fung = M('#c9a66b', { roughness: .8 });
  for (const [x, y, z, ry] of [[.2, .55, .27, .3], [.27, .68, .2, .5], [-.3, 1.7, .1, -.9]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.11, .07, .035, 16, 1, false, 0, Math.PI), fung); f.position.set(x, y, z); f.rotation.y = ry; tree.add(f); }
  const leafM = [M('#8c8a3a'), M('#9b6a2e'), M('#7a7d34')];
  for (const [x, y, z, s, k] of [[-1.38, 1.25, .3, .16, 0], [1.02, 3.62, .14, .2, 1], [-.9, 3.55, -.18, .17, 2], [.48, 3.3, .6, .13, 0], [-.1, 4.0, 0, .12, 1]]) {
    const l = new THREE.Mesh(blobGeo(s, x * 7 + y, .3, 1), leafM[k]); l.position.set(x, y, z); l.scale.y = .8; tree.add(l);
  }
}
shadowAll(tree);
const leaf = new THREE.Mesh(new THREE.PlaneGeometry(.11, .07), M('#9b6a2e', { side: THREE.DoubleSide })); leaf.castShadow = true; scene.add(leaf);

// яма власника, купа землі, горбик
const ownerHole = { x: .3, z: 1.55 };
const holeDisc = patch(ownerHole.x, ownerHole.z, .3, .26, M('#24170f', { roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }), .008);
const dirtMat = M('#ffffff', { map: soilTex, roughness: 1 });
const pile = new THREE.Mesh(blobGeo(.3, 3, .15, 2), dirtMat); pile.position.set(-.28, 0, 1.85); scene.add(pile);
const mound = new THREE.Mesh(blobGeo(.34, 5, .1, 2), dirtMat); mound.position.set(ownerHole.x, 0, ownerHole.z); scene.add(mound);
const shovelStuck = new THREE.Group(); scene.add(shovelStuck);
shadowAll(pile); shadowAll(mound);

// скриня із золотом
function makeShovel() {
  const g = new THREE.Group(); const wood = M('#a06c3a', { roughness: .6 }), metal = M('#a7b0ba', { metalness: .75, roughness: .32 });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .95, 8), wood); h.position.y = .475; g.add(h);
  const tg = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .14, 8), wood); tg.rotation.z = Math.PI / 2; tg.position.y = .95; g.add(tg);
  const b = new THREE.Mesh(new THREE.BoxGeometry(.17, .22, .016), metal); b.position.y = -.09; g.add(b);
  return shadowAll(g);
}
shovelStuck.add(makeShovel()); shovelStuck.position.set(-.55, .12, 2.05); shovelStuck.rotation.set(.12, .4, .22);
const chest = new THREE.Group(); scene.add(chest);
const chestLid = new THREE.Group();
{
  const wood = M('#7a4a26', { roughness: .65 }), gold = M('#e8b23a', { metalness: .85, roughness: .28 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(.42, .24, .28), wood); body.position.y = .12; chest.add(body); chest.scale.setScalar(.7);
  for (const x of [-.15, .15]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.035, .25, .29), gold); s.position.set(x, .12, 0); chest.add(s); }
  const coins = new THREE.Mesh(new THREE.BoxGeometry(.38, .02, .24), glow(4.2, 2.8, .7)); coins.position.y = .235; chest.add(coins); chest.userData.coins = coins;
  chestLid.position.set(0, .24, -.14); chest.add(chestLid);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .42, 18, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.position.z = .14; lid.scale.set(1, 1, 1); chestLid.add(lid);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(.43, .02, .29), gold); lb.position.set(0, .0, .14); chestLid.add(lb);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(.06, .07, .02), gold); lock.position.set(0, .2, .15); chest.add(lock);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: new THREE.Color(2.4, 1.5, .4), blending: THREE.AdditiveBlending, depthWrite: false })); gl.position.y = .3; gl.scale.set(.6, .6, 1); chest.add(gl); chest.userData.glow = gl;
  shadowAll(chest); gl.castShadow = false;
}
const chestLight = new THREE.PointLight('#ffbf55', 0, 2, 2); chestLight.position.y = .4; chest.add(chestLight);

// місто на тлі: будинки, вікна, круглі дерева, пагорби
const winDay = M('#3d5370', { roughness: .25, metalness: .2 });
const winLit = new THREE.MeshStandardMaterial({ color: '#2a2218', emissive: new THREE.Color('#ffb85c'), emissiveIntensity: .15, roughness: .4 });
{
  const r = mulberry(21), walls = ['#e8c9a0', '#d98e73', '#9fb7c9', '#e3d6b5', '#c9a2b8', '#a9c29a', '#efb889'], roofs = ['#8a3b32', '#5a4a6a', '#3f5a7a', '#7a4a2a', '#9c5b3b'];
  for (let x = -26; x < 22; x += 2.7 + r() * 1.4) {
    const w = 2.1 + r() * 1.1, h = 2.2 + r() * 2.2, d = 2.4, z = -13.5 - r() * 5.5, g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(walls[(r() * walls.length) | 0], { roughness: .9 })); body.position.y = h / 2; g.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * .78, 1.1 + r() * .8, 4), M(roofs[(r() * roofs.length) | 0], { roughness: .8 })); roof.rotation.y = Math.PI / 4; roof.position.y = h + .5; roof.scale.z = d / w; g.add(roof);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(.3, .7, .3), M('#7b5c4c')); ch.position.set(w * .25, h + .7, 0); g.add(ch);
    for (let fy = 0; fy < Math.floor(h / 1.2); fy++) for (const fx of [-.5, .5]) {
      const lit = r() < .7, win = new THREE.Mesh(new THREE.PlaneGeometry(.42, .55), lit ? winLit : winDay); win.position.set(fx * w * .55, .9 + fy * 1.15, d / 2 + .01); g.add(win);
    }
    g.position.set(x, 0, z); g.rotation.y = (r() - .5) * .25; scene.add(shadowAll(g));
    if (r() < .5) { const tr = new THREE.Group(); const tk = new THREE.Mesh(new THREE.CylinderGeometry(.08, .11, 1.2, 8), M('#6b4a33')); tk.position.y = .6; const cr = new THREE.Mesh(blobGeo(.8, x, .12, 2), M('#4f9a45')); cr.position.y = 1.7; tr.add(tk, cr); tr.position.set(x + 1.4, 0, z + 2.6); scene.add(shadowAll(tr)); }
  }
  const hm = [M('#6fa35a', { roughness: 1 }), M('#5d9152', { roughness: 1 }), M('#7fb067', { roughness: 1 })];
  for (let i = 0; i < 9; i++) { const hl = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), hm[i % 3]); hl.scale.set(28 + r() * 20, 9 + r() * 8, 14); hl.position.set(-90 + i * 24, -3, -70 - r() * 30); scene.add(hl); }
}

// гарні сади з квітами, парканами, кущами
const gardens = [[-9, .3], [-9, -3.2], [-9, -6.7]];
const holesXZ = [[-9.6, .55], [-8.6, .1], [-9.4, -2.95], [-8.5, -3.4], [-9.7, -6.45], [-8.8, -6.9], [-8.2, -6.4]];
const flowerCols = ['#ff5d73', '#ffd23f', '#ff8c42', '#c86bfa', '#ffffff', '#ff7eb6'];
const flowerList = [];
{
  const r = mulberry(33), bed = M('#ffffff', { map: soilTex, roughness: 1 }), picket = M('#f3ecdc', { roughness: .7 }), bushM = M('#3f8f3a', { roughness: .85 });
  for (const [cx, cz] of gardens) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.8, .07, 1.7), bed); b.position.set(cx, .035, cz); b.receiveShadow = true; scene.add(b);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) flowerList.push({ x: cx - 1.15 + i * .46 + (r() - .5) * .12, z: cz - .6 + j * .38 + (r() - .5) * .1, c: flowerCols[(r() * flowerCols.length) | 0], h: .28 + r() * .14 });
    for (const bx of [-1.15, 1.15]) { const bu = new THREE.Mesh(blobGeo(.42, cx + bx + cz, .1, 3), bushM); bu.position.set(cx + bx, .38, cz - 1.05); bu.scale.y = .9; scene.add(bu); }
    for (let x = -1.42; x <= 1.42; x += .2) { const p = new THREE.Mesh(new THREE.BoxGeometry(.08, .55, .03), picket); p.position.set(cx + x, .275, cz + 1.05); scene.add(p); const tip = new THREE.Mesh(new THREE.ConeGeometry(.057, .08, 4), picket); tip.rotation.y = Math.PI / 4; tip.position.set(cx + x, .59, cz + 1.05); scene.add(tip); }
    for (const y of [.18, .42]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(2.9, .05, .03), picket); rl.position.set(cx, y, cz + 1.03); scene.add(rl); }
  }
  scene.traverse(o => { if (o.isMesh && o.material === picket || o.material === bushM) { o.castShadow = true; o.receiveShadow = true; } });
}
const stemIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, 1, 5), M('#3f7d2c'), flowerList.length);
const headIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.075, 1), M('#ffffff', { roughness: .6 }), flowerList.length);
flowerList.forEach((f, i) => headIM.setColorAt(i, new THREE.Color(f.c)));
stemIM.castShadow = headIM.castShadow = true; scene.add(stemIM, headIM);
// табличка «1 МІСЦЕ» — гарний сад-переможець
const signTex = ctex(512, 300, (g, w, h) => {
  g.fillStyle = '#f2e3c4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a5a32'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18);
  g.fillStyle = '#2f6fd0'; g.beginPath(); g.arc(96, 150, 62, 0, 7); g.fill(); g.fillStyle = '#ffcf3f'; g.beginPath(); g.arc(96, 150, 40, 0, 7); g.fill();
  g.fillStyle = '#7a2b1e'; g.font = '700 92px Cap'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 96, 156);
  g.font = '700 80px Cap'; g.fillText('МІСЦЕ', 330, 150);
});
const sign = new THREE.Group(); {
  const board = new THREE.Mesh(new THREE.BoxGeometry(.78, .46, .04), [M('#8a5a32'), M('#8a5a32'), M('#8a5a32'), M('#8a5a32'), M('#ffffff', { map: signTex, roughness: .8 }), M('#8a5a32')]);
  board.position.y = .78; const post = new THREE.Mesh(new THREE.BoxGeometry(.07, .8, .07), M('#8a5a32')); post.position.y = .4; sign.add(board, post);
  sign.position.set(-9.3, 0, 1.9); sign.rotation.y = .14; scene.add(shadowAll(sign));
}
// ями грабіжників
const holes = holesXZ.map(([x, z], i) => {
  const g = new THREE.Group(); g.position.set(x, .072, z); scene.add(g);
  const d = new THREE.Mesh(new THREE.CircleGeometry(.27, 32), M('#1f140d', { roughness: 1 })); d.rotation.x = -Math.PI / 2; d.position.y = .002; g.add(d);
  const rimm = new THREE.Mesh(new THREE.TorusGeometry(.28, .06, 8, 32), dirtMat); rimm.rotation.x = -Math.PI / 2; g.add(rimm);
  const m = new THREE.Mesh(blobGeo(.3, i * 3 + 1, .18, 2), dirtMat); m.position.set(.34, 0, -.2); m.scale.y = .5; g.add(m);
  return shadowAll(g);
});

// трава на передньому плані (паралакс)
const tuftPos = [];
{ const r = mulberry(44); const zones = [[-.9, 2.6, 2.3, 3.6, 60], [7.3, 10, 1.3, 2.6, 50], [-11, -6.8, 1.9, 3.4, 90], [-1.6, 2.0, 2.0, 3.8, 70]];
  for (const [x0, x1, z0, z1, n] of zones) for (let i = 0; i < n; i++) tuftPos.push([lerp(x0, x1, r()), lerp(z0, z1, r()), .5 + r() * .8, r() * 6]); }
const tuftIM = new THREE.InstancedMesh(new THREE.ConeGeometry(.025, .22, 4), M('#4f8f36', { roughness: .9 }), tuftPos.length * 3);
{ const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let k = 0;
  for (const [x, z, s, a] of tuftPos) for (let j = 0; j < 3; j++) { e.set((j - 1) * .35, a + j, (j - 1) * .25); q.setFromEuler(e); m.compose(V3(x + (j - 1) * .04, .13 * s, z), q, V3(s, s, s)); tuftIM.setMatrixAt(k++, m); } }
tuftIM.castShadow = true; tuftIM.receiveShadow = true; scene.add(tuftIM);
// паркан біля сусідів
{ const picket = M('#e9dcc0', { roughness: .7 });
  for (let x = 7.3; x <= 9.95; x += .19) { const p = new THREE.Mesh(new THREE.BoxGeometry(.08, .72, .03), picket); p.position.set(x, .36, .62); scene.add(shadowAll(p)); }
  for (const y of [.22, .55]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(2.8, .05, .03), picket); rl.position.set(8.62, y, .6); scene.add(shadowAll(rl)); } }

// ───────────────────────── персонажі
// обличчя: 2D на сфері (екваторіальна розгортка, перед = u 0.25)
function drawFace(g, o, s) {
  const cx = 256, cy = 256; g.globalAlpha = 1; g.fillStyle = o.skin; g.fillRect(0, 0, 1024, 512);
  if (s.tint) { g.fillStyle = s.tint; g.globalAlpha = .28; g.fillRect(0, 0, 1024, 512); g.globalAlpha = 1; }
  const ink = '#141218', ey = cy - 30, EX = [cx - 50, cx + 50];
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.mask) { g.fillStyle = '#17161d'; g.beginPath(); g.roundRect(cx - 122, ey - 34, 244, 70, 32); g.fill(); g.fillRect(cx - 250, ey - 14, 500, 26); }
  if (s.blush) { g.fillStyle = 'rgba(255,110,120,.45)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(cx + sx * 84, cy + 30, 30, 17, 0, 0, 7); g.fill(); } }
  const eye = (i, type) => {
    const x = EX[i]; g.strokeStyle = ink;
    if (type === 'happy') { g.lineWidth = 9; g.beginPath(); g.arc(x, ey + 12, 20, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); return; }
    if (type === 'closed') { g.lineWidth = 8; g.beginPath(); g.moveTo(x - 22, ey + 2); g.quadraticCurveTo(x, ey + 12, x + 22, ey + 2); g.stroke(); return; }
    if (type === 'squint') { g.lineWidth = 9; g.beginPath(); g.moveTo(x - 24, ey + (i ? -2 : 4)); g.lineTo(x + 24, ey + (i ? 4 : -2)); g.stroke(); return; }
    const wide = type === 'wide', rx = wide ? 28 : 24, ry = wide ? 34 : 30;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, 7); g.fill(); g.lineWidth = 5; g.stroke();
    const px = x + (s.lx || 0) * 9, py = ey + 3 + (s.ly || 0) * 9, pr = wide ? 9 : 13;
    g.fillStyle = ink; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - 4, py - 5, 4.5, 0, 7); g.fill();
    if (type === 'half' || type === 'sly') {   // повіка
      const lidY = ey - ry + (type === 'sly' ? ry * 1.05 : ry * .62);
      g.save(); g.beginPath(); g.ellipse(x, ey, rx + 5, ry + 5, 0, 0, 7); g.clip(); g.fillStyle = o.mask ? '#17161d' : o.skin; g.fillRect(x - rx - 6, ey - ry - 6, 2 * rx + 12, lidY - (ey - ry - 6)); g.restore();
      g.strokeStyle = ink; g.lineWidth = 7; const hw = rx * Math.sqrt(Math.max(0, 1 - Math.pow((lidY - ey) / ry, 2))) + 3;
      g.beginPath(); g.moveTo(x - hw, lidY); g.lineTo(x + hw, lidY); g.stroke();
    }
  };
  const eyes = s.eyes || 'open';
  if (eyes === 'wink') { eye(0, 'open'); eye(1, 'happy'); } else { eye(0, eyes); eye(1, eyes); }
  // брови: [внутрішній кінець +вгору/−вниз, підйом] для кожної
  const br = s.brows || [[0, 0], [0, 0]];
  g.strokeStyle = o.brow; g.lineWidth = 12;
  for (let i = 0; i < 2; i++) { const x = EX[i], [inn, lift] = br[i], dir = i ? -1 : 1, by = ey - 50 - lift;
    g.beginPath(); g.moveTo(x - 25 * dir, by + inn * .5); g.lineTo(x + 25 * dir, by - inn); g.stroke(); }
  if (o.glasses) { g.strokeStyle = '#2b2b33'; g.lineWidth = 6; for (const x of EX) { g.beginPath(); g.arc(x, ey, 36, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - 14, ey - 4); g.lineTo(cx + 14, ey - 4); g.stroke(); }
  const my = cy + 70, mo = s.mouth || 'flat', op = s.open ?? 1;
  g.strokeStyle = ink; g.lineWidth = 7;
  const openMouth = (wid, dep) => {
    g.beginPath(); g.moveTo(cx - wid, my - 10); g.quadraticCurveTo(cx, my - 16, cx + wid, my - 10); g.quadraticCurveTo(cx + wid * .8, my + dep, cx, my + dep); g.quadraticCurveTo(cx - wid * .8, my + dep, cx - wid, my - 10); g.closePath();
    g.fillStyle = '#5b1a1f'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(cx - wid, my - 20, wid * 2, 14 + dep * .12);
    g.fillStyle = '#e8737d'; g.beginPath(); g.ellipse(cx, my + dep, wid * .55, dep * .45, 0, 0, 7); g.fill(); g.restore(); g.lineWidth = 6; g.stroke();
  };
  if (mo === 'smile') { g.beginPath(); g.arc(cx, my - 34, 36, .22 * Math.PI, .78 * Math.PI); g.stroke(); }
  else if (mo === 'grin') openMouth(44, 34);
  else if (mo === 'laugh') openMouth(54, 26 + 40 * op);
  else if (mo === 'smirk') { g.beginPath(); g.moveTo(cx - 34, my); g.quadraticCurveTo(cx + 6, my + 12, cx + 38, my - 16); g.stroke(); }
  else if (mo === 'o') { g.fillStyle = '#5b1a1f'; g.beginPath(); g.ellipse(cx, my, 13, 17, 0, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); }
  else if (mo === 'wavy') { g.beginPath(); for (let k = 0; k <= 24; k++) { const x = cx - 38 + k * 76 / 24, y = my + Math.sin(k / 24 * Math.PI * 3) * 7; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); if (s.tongue) { g.fillStyle = '#e8737d'; g.beginPath(); g.ellipse(cx + 10, my + 14, 13, 17, .2, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); } }
  else if (mo === 'frown') { g.beginPath(); g.arc(cx, my + 26, 30, 1.22 * Math.PI, 1.78 * Math.PI); g.stroke(); }
  else { g.beginPath(); g.moveTo(cx - 26, my); g.lineTo(cx + 26, my); g.stroke(); }
  if (o.mustache) { g.fillStyle = '#4a2c1a'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(cx + sx * 25, my - 26, 30, 13, sx * .25, 0, 7); g.fill(); } }
}
function makeChar(o) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const black = M('#17151a', { roughness: .5 });
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(.085 * s, .44, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .028, .4, 8), black); leg.position.y = -.2; hip.add(leg);
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), M(o.shoe || '#3b2a20', { roughness: .5 })); shoe.scale.set(.075, .055, .125); shoe.position.set(0, -.41, .035); hip.add(ol(shoe, 1.6));
    body.add(hip); legs.push(hip);
  }
  const up = new THREE.Group(); up.position.y = .44; body.add(up);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .26, 8, 24), o.torsoMat || M(o.main)); torso.position.y = .31; torso.scale.set(1, 1, .86); up.add(ol(torso, 2.1));
  if (o.belt) { const b = new THREE.Mesh(new THREE.TorusGeometry(.198, .022, 8, 32), M(o.belt, { roughness: .5 })); b.rotation.x = Math.PI / 2; b.scale.set(1, .86, 1); b.position.y = .12; up.add(b); }
  const neck = new THREE.Group(); neck.position.y = .64; up.add(neck);
  const head = new THREE.Group(); neck.add(head);
  const fc = document.createElement('canvas'); fc.width = 1024; fc.height = 512; const fg = fc.getContext('2d');
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 8;
  const hm = new THREE.Mesh(new THREE.SphereGeometry(.27, 48, 32), new THREE.MeshStandardMaterial({ map: ftex, roughness: .55 })); hm.position.y = .24; head.add(ol(hm, 2.9));
  const hatM = M(o.hatCol || '#333', { roughness: .7 });
  if (o.hat === 'brim') {
    const hat = new THREE.Group(); hat.position.y = .45; hat.rotation.z = .07; head.add(hat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(.165, .19, .2, 28), hatM); crown.position.y = .1; hat.add(ol(crown, 2));
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(.37, .37, .025, 36), hatM); hat.add(ol(brim, 2));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.192, .195, .05, 28), M('#2a1a10')); band.position.y = .04; hat.add(band);
  } else if (o.hat === 'cap') {
    const c = new THREE.Mesh(new THREE.SphereGeometry(.29, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), hatM); c.scale.y = .55; c.position.y = .36; c.rotation.x = -.12; head.add(ol(c, 2));
    const bill = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .025, 24, 1, false, -Math.PI / 2, Math.PI), hatM); bill.position.set(0, .38, .2); bill.rotation.x = .1; head.add(ol(bill, 1.8));
  } else if (o.hat === 'bun' || o.hat === 'cap2') {
    const c = new THREE.Mesh(new THREE.SphereGeometry(.285, 28, 14, 0, Math.PI * 2, 0, 1.05), hatM); c.position.y = .24; c.rotation.x = -.38; head.add(ol(c, 2));
    if (o.hat === 'bun') { const b = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), hatM); b.position.set(0, .56, -.12); head.add(ol(b, 2)); }
    else { const v = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .02, 24, 1, false, -Math.PI / 2, Math.PI), hatM); v.position.set(0, .44, .16); v.rotation.x = .25; head.add(ol(v, 1.8)); }
  } else if (o.hat === 'bald') {
    for (const s of [-1, 1]) { const tf = new THREE.Mesh(new THREE.SphereGeometry(.085, 14, 10), M('#e8e8ee')); tf.position.set(.25 * s, .28, -.05); tf.scale.set(.8, 1, 1.2); head.add(ol(tf, 1.6)); }
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(.19 * s, .55, 0); up.add(sh);
    const ab = new THREE.Group(); sh.add(ab);
    const ua = new THREE.Mesh(new THREE.CylinderGeometry(.025, .023, .2, 8), black); ua.position.y = -.1; ab.add(ua);
    const el = new THREE.Group(); el.position.y = -.2; ab.add(el);
    const fa = new THREE.Mesh(new THREE.CylinderGeometry(.023, .021, .19, 8), black); fa.position.y = -.095; el.add(fa);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.056, 16, 12), M(o.glove || '#ffffff', { roughness: .5 })); hand.position.y = -.2; el.add(ol(hand, 1.6));
    const grip = new THREE.Group(); grip.position.y = -.21; el.add(grip);
    arms.push({ sh, ab, el, grip, s });
  }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .55, polygonOffset: true, polygonOffsetFactor: -6 }));
  blob.rotation.x = -Math.PI / 2; blob.scale.set(.62, .5, 1); blob.position.y = .012; scene.add(blob);
  shadowAll(root); blob.castShadow = false; hm.receiveShadow = false; head.traverse(m => { if (m.isMesh && m !== hm) m.castShadow = false; });
  scene.add(root);
  let lastKey = '';
  const ch = { root, body, up, neck, head, hm, legs, arms, blob, o,
    face(st) { const k = JSON.stringify(st); if (k === lastKey) return; lastKey = k; drawFace(fg, o, st); ftex.needsUpdate = true; } };
  return ch;
}
// поза: x,z,ry; lean/tilt тулуба; hx/hy/hz голова; руки [flex, abd, elbow] (L=−x, R=+x); ноги
function applyPose(c, p) {
  c.root.position.set(p.x, p.y || 0, p.z); c.root.rotation.y = p.ry || 0; c.root.visible = p.vis !== false; c.blob.visible = c.root.visible;
  c.body.position.y = p.bob || 0;
  c.up.rotation.set(p.lean || 0, 0, p.tilt || 0);
  c.head.rotation.set(p.hx || 0, p.hy || 0, p.hz || 0, 'YXZ');
  const A = [[p.lf ?? .05, p.la ?? .12, p.le ?? -.15], [p.rf ?? .05, p.ra ?? .12, p.re ?? -.15]];
  c.arms.forEach((a, i) => { const [f, ab, e] = A[i]; a.sh.rotation.set(-f, 0, 0); a.ab.rotation.set(0, 0, a.s * ab); a.el.rotation.set(e, 0, 0); });
  c.legs[0].rotation.x = p.ll || 0; c.legs[1].rotation.x = p.lr || 0;
  c.blob.position.set(p.x, .012, p.z); const k = 1 - clamp((p.y || 0) * 1.5, 0, .6); c.blob.scale.set(.62 * k, .5 * k, 1);
}
const walkCycle = (ph, amp = .5) => ({ ll: Math.sin(ph) * amp, lr: -Math.sin(ph) * amp, bob: Math.abs(Math.cos(ph)) * .035, lf: -Math.sin(ph) * amp * .6, rf: Math.sin(ph) * amp * .6 });
const BLINKS = { 3: [1.97, 2.95], 10: [3.5], 11: [3.36], 12: [3.52] };
const blinkAt = (t, seed) => (BLINKS[seed] || []).some(b => t >= b && t < b + .1);

const owner = makeChar({ skin: '#f5e6d6', brow: '#3a2516', main: '#1f8f8a', hat: 'brim', hatCol: '#6b4226', mustache: true, belt: '#5a3a22', shoe: '#4a2e1c',
  torsoMat: M('#ffffff', { map: ctex(512, 256, (g, w, h) => { g.fillStyle = '#1f8f8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1e6cf'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .09, 0); g.lineTo(w * .02, h); g.lineTo(0, h); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(w * .91, 0); g.lineTo(w * .98, h); g.lineTo(w, h); g.fill(); g.fillStyle = '#c9a02e'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(w * .035, h * (.3 + k * .18), 7, 0, 7); g.fill(); } }), roughness: .7 }) });
const ownerShovel = makeShovel(); owner.arms[1].grip.add(ownerShovel);
const heroLight = new THREE.PointLight('#ffd7a0', 0, 1.6, 1.5); heroLight.position.set(.15, .3, 1.1); owner.head.add(heroLight);
const vill = [
  makeChar({ skin: '#f8f1ea', brow: '#4a2f1f', main: '#e0a526', hat: 'bun', hatCol: '#5a3522', belt: '#8a5a22' }),
  makeChar({ skin: '#f8f1ea', brow: '#2a2a35', main: '#c8463d', hat: 'cap2', hatCol: '#2f5fa8' }),
  makeChar({ skin: '#f8f1ea', brow: '#9a9aa5', main: '#7a4fa0', hat: 'bald', glasses: true })
];
const stripeMat = M('#ffffff', { map: ctex(64, 256, (g, w, h) => { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#eae6da' : '#252a40'; g.fillRect(0, i * h / 9, w, h / 9 + 1); } }), roughness: .75 });
const robbers = [
  makeChar({ skin: '#efdccb', brow: '#1b1b22', torsoMat: stripeMat, hat: 'cap', hatCol: '#34343f', mask: true, glove: '#2c2c34' }),
  makeChar({ skin: '#efdccb', brow: '#1b1b22', torsoMat: stripeMat, hat: 'cap', hatCol: '#4a3a32', mask: true, glove: '#2c2c34' })
];
const robShovel = makeShovel(); robbers[0].arms[1].grip.add(robShovel);
function makeLantern() {
  const g = new THREE.Group(); const fr = M('#2b2b30', { metalness: .6, roughness: .4 });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .13, 12), glow(5, 3, 1.1)); glass.position.y = -.12; g.add(glass);
  const top = new THREE.Mesh(new THREE.ConeGeometry(.08, .06, 12), fr); top.position.y = -.03; g.add(top);
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .02, 12), fr); bot.position.y = -.19; g.add(bot);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: new THREE.Color(1.6, .9, .35), blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(.7, .7, 1); halo.position.y = -.12; g.add(halo);
  const L = new THREE.PointLight('#ffb357', 2.2, 7, 1.6); L.position.y = -.12; g.add(L);
  return g;
}
const lanterns = [makeLantern(), makeLantern()]; robbers[0].arms[0].grip.add(lanterns[0]); robbers[1].arms[1].grip.add(lanterns[1]);
const sack = new THREE.Mesh(blobGeo(.2, 8, .2, 2), M('#9a7a52', { roughness: .95 })); sack.position.set(0, .4, -.24); sack.scale.set(1, 1.2, .9); robbers[1].up.add(shadowAll(ol(sack, 1.8)));

// частинки: пил, зірочки, пунктир падіння
const puffs = []; for (let i = 0; i < 60; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); puffs.push(s); }
const sparks = []; for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: new THREE.Color(2.5, 2.1, 1.2), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); s.visible = false; s.renderOrder = 20; scene.add(s); sparks.push(s); }
const dashes = []; for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.025, .12), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })); d.visible = false; scene.add(d); dashes.push(d); }

// ───────────────────────── анімація світу в момент t
const H1 = CU.holes, DIG = CU.digs;
function dust(list, t) {   // list: [t0, x, y, z, колір, розмір, кількість]
  let k = 0; puffs.forEach(p => (p.visible = false));
  for (const [t0, x, y, z, col, size, n] of list) {
    const u = (t - t0) / .55; if (u < 0 || u > 1) continue;
    for (let i = 0; i < n && k < puffs.length; i++, k++) {
      const p = puffs[k], a = hash(t0 * 13 + i) * Math.PI * 2, sp = .25 + hash(t0 * 7 + i) * .35;
      p.visible = true; p.position.set(x + Math.cos(a) * sp * eout(u), y + .05 + .25 * eout(u) * (.5 + hash(i + t0)), z + Math.sin(a) * sp * .6 * eout(u));
      const s = size * (.45 + .7 * eout(u)); p.scale.set(s, s, 1); p.material.color.set(col); p.material.opacity = .5 * (1 - u) * (1 - u);
    }
  }
}
function sparkle(i, t, t0, pos, size) {
  const s = sparks[i], u = (t - t0) / .45; s.visible = u >= 0 && u <= 1; if (!s.visible) return;
  const k = Math.sin(u * Math.PI) * size; s.position.copy(pos); s.scale.set(k, k, 1); s.material.rotation = u * 1.6;
}

function setWorld(t, mode) {
  const m = MODES[mode], night = mode === 'night';
  skyMat.uniforms.top.value.set(m.top); skyMat.uniforms.mid.value.set(m.mid); skyMat.uniforms.bot.value.set(m.bot); skyMat.uniforms.glowC.value.setRGB(...m.glowC);
  skyMat.uniforms.sunDir.value.copy(night ? moonG.position : sunG.position).normalize();
  scene.fog.color.set(m.fog); hemi.color.set(m.hemiS); hemi.groundColor.set(m.hemiG); hemi.intensity = m.hemiI;
  key.color.set(m.key); key.intensity = m.keyI; rim.color.set(m.rim); rim.intensity = m.rimI;
  renderer.toneMappingExposure = m.exp; winLit.emissiveIntensity = m.win; post.vig.material.uniforms.warm.value = m.warm; post.vig.material.uniforms.sat.value = m.sat;
  stars.visible = night; moonG.visible = night; sunG.visible = !night;
  lanterns.forEach(l => (l.visible = night));

  // ── потворне дерево «дихає» на вітрі; листок падає
  tree.rotation.z = Math.sin(t * 1.3) * .006; tree.rotation.x = Math.sin(t * .9 + 1) * .004;
  { const [a, b] = CU.leaf, u = ramp(t, a, b); leaf.visible = !night && t > a - .01;
    leaf.position.set(lerp(-.62, -.1, u) + Math.sin(u * 9) * .25, lerp(2.95, .03, eio(u) * .3 + u * .7), lerp(.4, 1.05, u)); leaf.rotation.set(Math.sin(u * 11) * .9 + (u >= 1 ? -Math.PI / 2 + .9 : 0), u * 4, Math.cos(u * 9) * .6); }

  // ── яма, скриня, горбик
  const [d0, d1] = CU.drop, fstep = DIG.reduce((s, x) => s + sstep(x - .04, x + .08, t), 0) / DIG.length;
  holeDisc.visible = fstep < .98; mound.visible = t > DIG[0] - .05;
  mound.scale.set(1, .1 + .42 * fstep, 1); mound.position.y = -.02;
  pile.scale.set(1 - .55 * fstep, (1 - .7 * fstep) * .55, 1);
  chest.visible = t < d1 + .02;
  chest.userData.coins.visible = true;
  const open = sstep(CU.chestOpen - .04, CU.chestOpen + .06, t) * (1 - sstep(CU.chestClose - .02, CU.chestClose + .06, t));
  chestLid.rotation.x = -open * 1.9;
  chest.userData.glow.material.opacity = open * .7; chest.userData.glow.visible = open > .01; chestLight.intensity = open * 1.2;
  sparks.forEach(s => (s.visible = false));

  // ── квіти і ями
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion();
  flowerList.forEach((f, i) => {
    let s = 1, tilt = 0;
    H1.forEach((ht, j) => { const [hx, hz] = holesXZ[j]; const d = Math.hypot(f.x - hx, f.z - hz); if (d < .42 && t >= ht) { s = 0; } else if (d < .9 && t >= ht) tilt = Math.max(tilt, .35 * eout((t - ht) / .2)); });
    const sway = Math.sin(t * 2 + i) * .04 + tilt;
    q.setFromEuler(new THREE.Euler(sway, 0, Math.cos(t * 1.7 + i) * .04));
    mtx.compose(V3(f.x, .07 + f.h * s / 2, f.z), q, V3(1, f.h * s + 1e-4, 1)); stemIM.setMatrixAt(i, mtx);
    mtx.compose(V3(f.x + Math.sin(sway) * f.h, .07 + f.h * s, f.z + Math.sin(sway) * f.h * .3), q, V3(s + 1e-4, s * .8 + 1e-4, s + 1e-4)); headIM.setMatrixAt(i, mtx);
  });
  stemIM.instanceMatrix.needsUpdate = headIM.instanceMatrix.needsUpdate = true;
  holes.forEach((h, j) => { const u = (t - H1[j]) / .16; h.visible = u > 0; const s = eback(u, 2.4); h.scale.set(s, s, s); });

  // ── персонажі
  ownerPose(t, night); villagerPose(t, night); robberPose(t, night);

  // ── пил і ефекти
  const ev = [];
  ev.push([d1, ownerHole.x, .02, ownerHole.z, '#b89878', .42, 6]);
  DIG.forEach(x => ev.push([x, ownerHole.x, .05, ownerHole.z, '#b08a62', .35, 4]));
  H1.forEach((x, j) => ev.push([x, holesXZ[j][0], .08, holesXZ[j][1], '#8c7a72', .45, 6]));
  CU.zips.forEach(([a]) => { const k = robKeys(a); ev.push([a, k.x, .02, k.z, '#9aa6c6', .45, 6]); });
  dust(ev, t);
  // зірочка над золотом; підморгування власника
  if (!night) sparkle(0, t, CU.chestOpen + .02, chest.getWorldPosition(V3(0, 0, 0)).add(V3(.05, .42, .05)), .55);
  if (night) { const p = owner.hm.getWorldPosition(V3(0, 0, 0)); sparkle(1, t, CU.glint, p.add(V3(.36, .22, .2)), .26); }
  // пунктир падіння скрині
  dashes.forEach((d, i) => { d.visible = !night && t > d0 + .03 && t < d1 - .02; if (d.visible) { d.position.copy(chest.position).add(V3(-.05 + i * .06, .45 + i * .03 + .1 * ((t * 6 + i * .3) % 1), 0)); d.quaternion.copy(camera.quaternion); d.material.opacity = .85; } });
}

// ── власник
let dropFrom = null;
function ownerPose(t, night) {
  const c = owner;
  if (!night) {
    const p = kp(t, [
      [0.0, { x: .95, z: .95, ry: -.3, lean: .06, hy: .55, hx: .05, lf: .8, la: .02, le: -.7, rf: .8, ra: .02, re: -.7 }],
      [0.22, { hy: -.5 }],
      [0.40, { hy: .35, lean: .14, hx: .05 }],
      [0.74, { lean: .18, hx: .22, hy: .1 }],
      [1.02, { lean: .2, hx: .25 }],
      [1.10, { lf: .8, le: -.7, rf: .8, re: -.7, la: .02, ra: .02 }],
      [1.20, { lean: .05, hx: .35, lf: .3, la: .45, le: -.2, rf: .3, ra: .45, re: -.2 }],
      [1.42, { hx: .1, hy: -.3, lf: .1, la: .15, le: -.2, rf: .9, ra: .1, re: -.5 }],
      [1.58, { lean: .1, rf: .7, re: -.3, lf: .9, le: -.9 }],
      ...DIG.flatMap(d => [[d - .02, { lean: .42, hx: .3, rf: 1.25, re: -.1, lf: 1.25, le: -.35 }], [d + .14, { lean: .12, hx: .1, rf: .7, re: -.35, lf: .95, le: -.95 }]]),
      [2.45, { lean: .05, hx: -.05, hy: .5 }],
      ...CU.taps.flatMap(d => [[d - .02, { lean: .18, rf: 1.05, re: -.15 }], [d + .1, { lean: .04, rf: .6, re: -.3 }]]),
      [3.3, { lean: -.04, hy: .7, hx: -.1 }]
    ]);
    p.vis = true; p.bob = Math.sin(t * 2.4) * .006;
    applyPose(c, p);
    ownerShovel.visible = t >= 1.5; shovelStuck.visible = t < 1.5; heroLight.intensity = 0;
    ownerShovel.position.set(0, 0, 0); ownerShovel.rotation.set(1.2, 0, 0);
    const blink = blinkAt(t, 3);
    const st = step(t, [[0, { eyes: 'sly', brows: [[-6, 0], [-6, 0]], mouth: 'smirk', lx: .9 }], [.22, { eyes: 'sly', brows: [[-6, 0], [-6, 0]], mouth: 'smirk', lx: -.9 }],
      [.42, { eyes: 'half', brows: [[0, 2], [0, 2]], mouth: 'flat', ly: .8 }], [CU.chestOpen, { eyes: 'wide', brows: [[8, 14], [8, 14]], mouth: 'grin', ly: .9, blush: true }],
      [1.12, { eyes: 'open', brows: [[0, 6], [0, 6]], mouth: 'o', ly: 1 }], [1.42, { eyes: 'happy', brows: [[4, 6], [4, 6]], mouth: 'grin', blush: true }],
      [1.9, { eyes: 'half', brows: [[0, 0], [0, 0]], mouth: 'smile', ly: .6 }], [2.55, { eyes: 'sly', brows: [[-4, 0], [6, 12]], mouth: 'smirk', lx: .6 }]]);
    c.face(blink && st.eyes !== 'happy' ? { ...st, eyes: 'closed' } : st);
    // скриня: в руках → падає в яму
    const [d0, d1] = CU.drop;
    if (t < d0) { c.root.updateMatrixWorld(true); const a = c.arms[0].grip.getWorldPosition(V3(0, 0, 0)), b = c.arms[1].grip.getWorldPosition(V3(0, 0, 0)); chest.position.copy(a.add(b).multiplyScalar(.5)).add(V3(0, -.09, 0)); chest.rotation.set(0, -.3, 0); }
    else {
      const u = ramp(t, d0, d1), e = u * u; const end = V3(ownerHole.x, -.25, ownerHole.z);
      chest.position.set(lerp(dropFrom.x, end.x, u), lerp(dropFrom.y, end.y, e) + Math.sin(u * Math.PI) * .18, lerp(dropFrom.z, end.z, u)); chest.rotation.set(u * .6, -.3 + u * .8, u * .3);
    }
  } else {
    // ніч: ховається за стовбуром, на «ніхто» визирає і підморгує
    const u = eback((t - CU.peek) / .17, 1.6);
    applyPose(c, { vis: t >= CU.peek - .02, x: lerp(-.2, -.72, u), z: lerp(-.7, -.45, u), ry: .45, tilt: lerp(0, .18, u), lean: -.04, hz: -.1 * u, hx: -.08, hy: .15,
      lf: .3, la: .9, le: -1.2, rf: .1, ra: .1, re: -.2, bob: Math.sin(t * 3) * .006 });
    ownerShovel.visible = false; shovelStuck.visible = false; heroLight.intensity = 1.1 * clamp(u);
    c.face(step(t, [[0, { eyes: 'sly', brows: [[-4, 0], [6, 12]], mouth: 'smirk', lx: .8 }], [CU.wink, { eyes: 'wink', brows: [[-4, 0], [8, 14]], mouth: 'grin', lx: .5, blush: true }]]));
  }
}

// ── сусіди, що сміються
function villagerPose(t, night) {
  const X = [8.0, 8.62, 9.24];
  vill.forEach((c, i) => {
    if (night) { applyPose(c, { vis: false, x: X[i], z: 0 }); return; }
    const ry = Math.atan2(8.62 - X[i], 4.3) * .9 + [.25, 0, -.25][i];
    const L = sstep(CU.laugh[0] - .06, CU.laugh[0] + .06, t), b = Math.sin((t * 7.5 + i * .7) * Math.PI);
    const p = { x: X[i], z: -.05, ry, lean: lerp(0, [-.22, -.18, .28][i], L) + L * b * .05, bob: L * Math.abs(b) * .03 + Math.sin(t * 2 + i) * .006, hx: L * (-.3 + b * .08), hy: (1 - L) * -.35, hz: L * b * .08 };
    if (i === 0) Object.assign(p, { lf: lerp(.1, .55, L), le: lerp(-.2, -1.55, L), la: .2, rf: lerp(.1, .55, L), re: lerp(-.2, -1.55, L), ra: .2 });
    if (i === 1) { const P = sstep(CU.point - .08, CU.point + .04, t); Object.assign(p, { lf: lerp(.05, 1.45, P), la: lerp(.12, .85, P), le: -.05, rf: lerp(.1, .6, L), re: lerp(-.2, -1.5, L) }); }
    if (i === 2) Object.assign(p, { lf: .1, rf: lerp(.1, .4 + b * .3, L), ra: .3, re: -.4, lean: lerp(0, .3 + b * .08, L) });
    applyPose(c, p);
    const open = Math.floor(t * FPS / 3 + i) % 2 ? 1 : .45;
    const st = L > .5 ? { eyes: 'happy', brows: [[6, 10], [6, 10]], mouth: 'laugh', open, blush: true }
      : (t < CU.point ? { eyes: 'open', brows: [[4, 8], [4, 8]], mouth: 'o', lx: -.8 } : { eyes: 'half', brows: [[-2, 4], [8, 14]], mouth: 'smirk', lx: -.9 });
    c.face(blinkAt(t, 10 + i) && st.eyes === 'open' ? { ...st, eyes: 'closed' } : st);
  });
}

// ── грабіжники
const holeStand = holesXZ.map(([x, z]) => [x + .36, z - .42]);
function robKeys(t) {
  const keys = [[CU.robbersIn[0], { x: -11.6, z: .0, ry: 1.25 }], [CU.robbersIn[1], { x: holeStand[0][0], z: holeStand[0][1], ry: 1.0 }], [CU.robbersIn[1] + .12, { ry: -.7 }]];
  H1.forEach((ht, j) => { keys.push([ht - .14, { x: holeStand[j][0], z: holeStand[j][1], ry: -.7 }]); keys.push([ht + .06, { x: holeStand[j][0], z: holeStand[j][1] }]); });
  keys.push([6.95, { ry: .9 }]);
  return kp(t, keys);
}
function robberPose(t, night) {
  const [R1, R2] = robbers;
  if (!night) { applyPose(R1, { vis: false, x: 0, z: 0 }); applyPose(R2, { vis: false, x: 0, z: 0 }); return; }
  if (t < CU.flight[0] + .15) {
    // сади: R1 копає, R2 світить ліхтарем
    const k = robKeys(t), walking = t < CU.robbersIn[1];
    let dig = 0; H1.forEach(ht => { dig = Math.max(dig, Math.exp(-Math.pow((t - ht + .01) / .07, 2))); });
    const pre = H1.reduce((s, ht) => s + Math.exp(-Math.pow((t - ht + .12) / .05, 2)), 0);
    const w = walking ? walkCycle(t * 13, .55) : {};
    const zip = CU.zips.some(([a, b]) => t > a && t < b);
    applyPose(R1, { ...w, x: k.x, z: k.z, ry: k.ry, lean: walking ? .25 : .1 + dig * .38 - pre * .1, hx: .1 + dig * .2, hy: walking ? -.5 : (t > 6.85 ? .6 : 0),
      lf: 1.1, la: .3, le: -.6, rf: lerp(.55, 1.2, dig) - pre * .2, ra: .05, re: lerp(-.3, -.05, dig), tilt: zip ? -.25 : 0, bob: (w.bob || 0) + (walking ? .03 : 0) });
    robShovel.rotation.set(lerp(1.0, 1.75, dig) - pre * .3, 0, 0); robShovel.visible = true;
    const lag = robKeys(t - .14);
    const w2 = walking ? walkCycle(t * 13 + 1.5, .55) : {};
    applyPose(R2, { ...w2, x: lag.x + (walking ? -.9 : .72), z: lag.z - .62, ry: walking ? 1.25 : .3 + Math.sin(t * 3) * .25, lean: walking ? .25 : .05, hy: Math.sin(t * 4.2) * .5, bob: (w2.bob || 0) + (walking ? .03 : 0),
      rf: 2.3, ra: .25, re: -.2, lf: .2, la: .1, le: -.3 });
    R1.face(t > 6.85 ? { eyes: 'open', brows: [[-4, 0], [-4, 0]], mouth: 'flat', lx: .9 } : { eyes: 'sly', brows: [[-8, 0], [-8, 0]], mouth: dig > .4 ? 'grin' : 'smirk', lx: -.6, ly: .6 });
    R2.face({ eyes: 'open', brows: [[-6, 0], [-6, 0]], mouth: 'flat', lx: Math.sin(t * 4.2) > 0 ? .9 : -.9 });
  } else {
    // біля потворного дерева: дивляться, кривляться, йдуть геть
    const [a, b] = CU.walk2, arrive = ramp(t, a, b), leaveU = ramp(t, CU.leave, CU.leave + 1.0);
    const walkIn = t < b, walkOut = t > CU.leave;
    const x = lerp(2.6, .95, eout(arrive)) + eio(leaveU) * 1.9, z = .95;
    const disg = sstep(CU.disgust - .04, CU.disgust + .06, t), shake = t > CU.shake && t < CU.shake + .42 ? Math.sin((t - CU.shake) * 30) * .45 : 0;
    const w = walkIn ? walkCycle(t * 12, .5 * (1 - arrive) + .15) : walkOut ? walkCycle(t * 12, .5) : {};
    const look = sstep(CU.look - .05, CU.look + .08, t);
    const wave = t > CU.shake ? Math.sin(ramp(t, CU.shake, CU.shake + .45) * Math.PI) : 0;
    applyPose(R1, { ...w, x, z, ry: walkOut ? lerp(-1.1, 1.2, sstep(CU.leave, CU.leave + .25, t)) : -1.1, lean: walkIn ? .15 : -.18 * disg, hx: -.3 * look * (1 - disg * .5), hy: .55 + shake, hz: disg * .12,
      lf: 1.2, la: .25, le: -.5, rf: (w.rf ?? .1) + wave * 1.6, ra: .15 + wave * .5, re: -.3 - wave * .8 });
    robShovel.rotation.set(1.0, 0, 0);
    const x2 = lerp(3.5, 1.68, eout(ramp(t, a + .15, b + .2))) + eio(ramp(t, CU.leave + .1, CU.leave + 1.1)) * 1.9;
    const w2 = (t < b + .2) ? walkCycle(t * 12 + 2, .45 * (1 - ramp(t, a + .15, b + .2)) + .1) : t > CU.leave + .1 ? walkCycle(t * 12 + 2, .5) : {};
    const nose = sstep(CU.disgust + .05, CU.disgust + .2, t) * (1 - sstep(CU.leave, CU.leave + .2, t));
    applyPose(R2, { ...w2, x: x2, z: .35, ry: t > CU.leave + .1 ? 1.2 : -1.25, lean: -.1 * nose, hx: -.2 * look, hy: .5, rf: 2.3 - nose * 1.0, ra: .25, re: -.2, lf: .1 + nose * 1.75, la: .05, le: -.1 - nose * 1.6 });
    R1.face(t < CU.look ? { eyes: 'sly', brows: [[-8, 0], [-8, 0]], mouth: 'smirk', lx: -.8 }
      : t < CU.disgust ? { eyes: 'open', brows: [[4, 10], [-6, 0]], mouth: 'flat', lx: -.9, ly: -.8 }
      : t < CU.leave ? { eyes: 'squint', brows: [[-10, 0], [-10, 0]], mouth: 'wavy', tongue: true, tint: '#7fbf4a' }
      : { eyes: 'half', brows: [[-4, 0], [-4, 0]], mouth: 'frown', lx: .9 });
    R2.face(t < CU.disgust ? { eyes: 'open', brows: [[0, 4], [0, 4]], mouth: 'flat', lx: -.9, ly: -.7 } : { eyes: 'squint', brows: [[-6, 0], [-6, 0]], mouth: 'wavy', tint: '#7fbf4a' });
  }
  lanterns.forEach(l => { l.parent.updateWorldMatrix(true, false); const q = new THREE.Quaternion(); l.parent.getWorldQuaternion(q); l.quaternion.copy(q.invert()); });
}

// ───────────────────────── камера
const SH = {
  S1: [[0.0, [1.75, 1.38, 5.3], [.6, .86, 1.0], 38], [CU.chestOpen, [1.3, 1.16, 4.35], [.55, .76, 1.15], 38], [1.4, [1.45, 1.36, 4.95], [.4, .92, 1.0], 40],
       [2.26, [1.9, 1.55, 6.1], [.05, 2.05, 0], 44], [3.14, [2.3, 2.5, 8.7], [.35, 2.45, -4], 46]],
  S2: [[3.44, [8.66, 1.36, 5.05], [8.62, 1.02, 0], 40], [3.52, [8.65, 1.35, 4.92], [8.62, 1.02, 0], 40], [4.75, [8.52, 1.3, 4.4], [8.58, 1.05, 0], 40]],
  S3: [[4.35, [-7.85, 1.6, 5.4], [-9.15, .8, .5], 44], [5.45, [-7.95, 2.0, 5.75], [-9.0, .62, .3], 44], [6.15, [-7.6, 4.3, 6.5], [-9.0, .2, -2.6], 45],
       [6.92, [-7.35, 6.3, 6.3], [-9.0, 0, -3.5], 46]],
  S4: [[CU.flight[1], [.98, 1.5, 5.6], [.62, 1.3, 0], 44], [8.6, [.84, 1.48, 5.15], [.5, 1.3, 0], 44], [9.08, [-.2, 1.44, 4.3], [-.38, 1.3, 0], 43], [9.45, [-.32, 1.42, 3.85], [-.5, 1.3, 0], 42]]
};
function spline(keys, t) {   // Ерміт крізь ключі з неперервною швидкістю
  const n = keys.length; if (t <= keys[0][0]) { t = keys[0][0]; } if (t >= keys[n - 1][0]) t = keys[n - 1][0];
  let i = 0; while (i < n - 2 && keys[i + 1][0] < t) i++;
  const [t0, p0, l0, f0] = keys[i], [t1, p1, l1, f1] = keys[i + 1], h = t1 - t0, u = (t - t0) / h;
  const tan = (j, k) => { const a = keys[Math.max(0, j - 1)], b = keys[Math.min(n - 1, j + 1)]; return b[k].map((v, q) => (v - a[k][q]) / (b[0] - a[0]) * h * (j === 0 || j === n - 1 ? .5 : 1)); };
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const herm = k => { const m0 = tan(i, k), m1 = tan(i + 1, k), A = keys[i][k], B = keys[i + 1][k]; return A.map((v, q) => h00 * v + h10 * m0[q] + h01 * B[q] + h11 * m1[q]); };
  return { p: V3(...herm(1)), l: V3(...herm(2)), fov: lerp(f0, f1, eio(u)) };
}
function camAt(t, shot) {
  if (shot === 'W1' || shot === 'F2') {
    const [a, b] = shot === 'W1' ? CU.whip1 : CU.flight, A = spline(SH[shot === 'W1' ? 'S1' : 'S3'], a), B = spline(SH[shot === 'W1' ? 'S2' : 'S4'], b);
    const u = eio(ramp(t, a, b));
    return { p: A.p.clone().lerp(B.p, u).add(V3(0, Math.sin(u * Math.PI) * (shot === 'F2' ? .9 : .15), 0)), l: A.l.clone().lerp(B.l, u), fov: lerp(A.fov, B.fov, u) };
  }
  return spline(SH[shot], t);
}
const shotAt = t => t < CU.whip1[0] ? 'S1' : t < CU.whip1[1] ? 'W1' : t < CU.dissolve[0] ? 'S2' : t < CU.flight[0] ? 'S3' : t < CU.flight[1] ? 'F2' : 'S4';
const isNight = s => s === 'S3' || s === 'F2' || s === 'S4';
const APER = { S1: 20, W1: 12, S2: 18, S3: 13, F2: 8, S4: 16 };

function renderAt(t, shot) {
  const c = camAt(t, shot);
  camera.position.copy(c.p); camera.lookAt(c.l); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  setWorld(t, isNight(shot) ? 'night' : 'day');
  sky.position.copy(camera.position);
  // ключове світло й тіні йдуть за кадром
  const m = MODES[isNight(shot) ? 'night' : 'day'], tg = V3(c.l.x, 0, c.l.z);
  key.target.position.copy(tg); key.position.copy(tg).add(V3(...m.keyDir).normalize().multiplyScalar(25));
  rim.target.position.copy(tg); rim.position.copy(tg).add(V3(...m.rimDir).normalize().multiplyScalar(20));
  // глибина різкості: фокус на точці інтересу
  let aper = APER[shot]; if (shot === 'S1') aper = lerp(20, 7, sstep(1.5, 2.6, t));
  post.dof.focus = c.p.distanceTo(c.l); post.dof.aper = aper;
  post.composer.render();
}

// ───────────────────────── субтитри
const GROUPS = [['Він', 'закопав'], ['золото'], ['під', 'найпотворнішим'], ['деревом'], ['у', 'місті,'], ['і', 'всі', 'сміялися.'], ['Але', 'грабіжники'], ['розкопали'], ['кожен', 'гарний', 'сад.'], ['А', 'потворне'], ['дерево'], ['не', 'чіпав'], ['ніхто.']];
const CAPS = (() => { let k = 0; return GROUPS.map(g => { const t0 = TL.words[k].t0; k += g.length; return { t0, text: g.join(' ') }; }); })();
CAPS.forEach((c, i) => (c.t1 = i + 1 < CAPS.length ? CAPS[i + 1].t0 : DUR + 1));
function drawCaption(t) {
  const c = CAPS.find(c => t >= c.t0 - .5 / FPS && t < c.t1 - .5 / FPS); if (!c) return;
  const y = Math.round(H * .705), fs = Math.round(H * .0344);
  octx.save(); octx.font = `700 ${fs}px Cap`; octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.lineJoin = 'round';
  octx.shadowColor = 'rgba(0,0,0,.45)'; octx.shadowBlur = 8; octx.shadowOffsetY = 2;
  octx.lineWidth = Math.round(fs * .14); octx.strokeStyle = '#141414'; octx.strokeText(c.text, W / 2, y);
  octx.shadowColor = 'transparent'; octx.fillStyle = '#ffffff'; octx.fillText(c.text, W / 2, y); octx.restore();
}
window.CAPS = CAPS;

// ───────────────────────── кадр
const glc = renderer.domElement;
function drawGL(alpha, mode) { octx.globalAlpha = alpha; octx.drawImage(glc, 0, 0); octx.globalAlpha = alpha; octx.globalCompositeOperation = 'screen'; octx.fillStyle = MODES[mode].lift; octx.fillRect(0, 0, W, H); octx.globalCompositeOperation = 'source-over'; octx.globalAlpha = 1; }
const BLUR = [[CU.whip1[0] - .02, CU.whip1[1] + .06], [CU.flight[0] - .02, CU.flight[1] + .06]];
window.DUR = DUR;
window.render = (t) => {
  const shot = shotAt(t);
  octx.globalAlpha = 1; octx.clearRect(0, 0, W, H);
  if (t >= CU.dissolve[0] && t < CU.dissolve[1]) {
    const u = sstep(CU.dissolve[0], CU.dissolve[1], t);
    renderAt(t, 'S2'); drawGL(1, 'day');
    renderAt(t, 'S3'); drawGL(u, 'night');
  } else if (BLUR.some(([a, b]) => t >= a && t <= b)) {
    const K = 12;   // розмиття руху: усереднення підкадрів, обтюратор 180°
    for (let k = 0; k < K; k++) { const ts = t + (k / (K - 1) - .5) * .5 / FPS, sh = shotAt(ts); renderAt(ts, sh); drawGL(1 / (k + 1), isNight(sh) ? 'night' : 'day'); }
  } else { renderAt(t, shot); drawGL(1, isNight(shot) ? 'night' : 'day'); }
  drawCaption(t);
};
ownerPose(CU.drop[0] - 1e-3, false); dropFrom = chest.position.clone();
await document.fonts.load('700 44px Cap');
signTex.needsUpdate = true;
{ // перемалювати табличку вже з завантаженим шрифтом
  const g = signTex.image.getContext('2d'); g.fillStyle = '#f2e3c4'; g.fillRect(0, 0, 512, 300); g.strokeStyle = '#8a5a32'; g.lineWidth = 18; g.strokeRect(9, 9, 494, 282);
  g.fillStyle = '#2f6fd0'; g.beginPath(); g.arc(96, 150, 62, 0, 7); g.fill(); g.fillStyle = '#ffcf3f'; g.beginPath(); g.arc(96, 150, 40, 0, 7); g.fill();
  g.fillStyle = '#7a2b1e'; g.font = '700 92px Cap'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 96, 156); g.font = '700 80px Cap'; g.fillText('МІСЦЕ', 330, 150);
}
window.render(0);
window.READY = true;
