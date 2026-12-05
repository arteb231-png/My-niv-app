// Тестовий фільм «Маяк», 10 с, 720×1280, 30 fps. Один безперервний дубль (§14.1).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildWorld, animateSea, chartTex, F, LENS, MOON_DIR } from './world.js';
import { makeCard, keeperSpec, captainSpec, SHOULDER_L, SHOULDER_R, HEAD_Y, SKIN, INK } from './chars.js';

const WID = 720, HEI = 1280, FPS = 30;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(WID, HEI);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, WID / HEI, 0.08, 2500);
const W = buildWorld(scene, renderer);

// ---------- світло: пресет «Ніч» + тепла лампа маяка (§5) ----------
const hemi = new THREE.HemisphereLight('#4a62a8', '#1a2140', 0.9); scene.add(hemi);
const nightFill = new THREE.DirectionalLight('#9aaee6', 0); nightFill.position.set(30, 18, 30); scene.add(nightFill); // холодне заповнення з боку камери (§5, §6)
const moon = new THREE.DirectionalLight('#a9bcff', 1.6);
moon.position.copy(MOON_DIR).multiplyScalar(60).add(new THREE.Vector3(-5, 0, -27)); moon.target.position.set(-5.3, 1, -26.8);
moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 140 }); moon.shadow.bias = -0.0008;
scene.add(moon, moon.target);
const lamp = new THREE.PointLight('#ffb46a', 7, 0, 2); lamp.position.copy(LENS);
lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); lamp.shadow.bias = -0.002; lamp.shadow.radius = 4; scene.add(lamp);
const faceFill = new THREE.PointLight('#ffc890', 0.9, 1.1, 1.2); scene.add(faceFill);   // тепле на обличчя з боку камери (§9.2)
const capFill = new THREE.PointLight('#ffc890', 0.0, 1.3, 1.2); scene.add(capFill);

// ---------- персонажі ----------
const segGeo = new THREE.CylinderGeometry(1, 1, 1, 8); segGeo.translate(0, 0.5, 0);
const inkMat = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.9 });
const skinMat = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.8 });
const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
function makeArm(parent) {
  const a = new THREE.Mesh(segGeo, inkMat), b = new THREE.Mesh(segGeo, inkMat);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), skinMat); hand.add(new THREE.Mesh(new THREE.SphereGeometry(0.041, 14, 10), outlineMat));
  for (const m of [a, b, hand]) { m.castShadow = true; parent.add(m); }
  const seg = (m, p, q, r = 0.0075) => { const d = q.clone().sub(p); m.position.copy(p); m.scale.set(r, d.length(), r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  return (sh, hd, out, bend = 0.06) => {   // плече, кисть (світові), напрям ліктя назовні
    const mid = sh.clone().lerp(hd, 0.5).add(out.clone().multiplyScalar(bend));
    seg(a, sh, mid); seg(b, mid, hd); hand.position.copy(hd);
  };
}
function makeContact(parent, w, d) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: W.ct, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; parent.add(m); return m;
}

const keeper = makeCard(keeperSpec);
keeper.group.position.set(-0.33, F, 1.05); scene.add(keeper.group);
makeContact(scene, 0.75, 0.42).position.set(-0.33, F + 0.012, 1.05);
const kArmR = makeArm(scene), kArmL = makeArm(scene);

const captain = makeCard(captainSpec);
captain.group.position.set(0.0, 1.13, 0.5); W.ship.add(captain.group);
makeContact(W.ship, 0.75, 0.42).position.set(0, 1.142, 0.5);
const chart = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.357), new THREE.MeshStandardMaterial({ map: chartTex(), roughness: 0.85, side: THREE.DoubleSide }));
chart.position.set(0, 1.05, 0.2); chart.rotation.x = -0.32; chart.castShadow = true; captain.pivot.add(chart);
const cArmR = makeArm(scene), cArmL = makeArm(scene);

// ---------- доріжки відіграшу (§10.4): [час, вираз, сила], кліпання ----------
const TRACK = {
  keeper: { expr: [[0, 'focus', 0], [1.30, 'smug', 0.5], [3.02, 'happy', 0.7]], blinks: [],
            look: [[0, [0.7, 0.5]], [1.30, [0.15, 0]], [3.02, [0, -0.6]]] },
  captain: { expr: [[0, 'squint', 0], [8.84, 'smile', 0.7]], blinks: [],
             look: [[0, [0.35, -0.7]], [8.84, [0.1, 0.35]]] },
};
function acting(tr, t) {
  const f = Math.round(t * FPS);
  let cur = tr.expr[0], idx = 0; tr.expr.forEach((e, i) => { if (t >= e[0] - 1e-6) { cur = e; idx = i; } });
  let look = tr.look[0][1]; tr.look.forEach((l) => { if (t >= l[0] - 1e-6) look = l[1]; });
  let lid = 0, expr = cur[1], sy = 1;
  for (const [tc, ex, s] of tr.expr.slice(1)) {
    const fc = Math.round(tc * FPS), d = f - fc;
    if (d === -2) lid = 0.5; if (d === -1 || d === 0) lid = 1; if (d === 1) lid = 0.5;        // заміна під кліпанням
    if (d >= -6 && d < 0) sy -= 0.03 * s * Math.sin(Math.PI * (d + 6) / 12);                 // підготовка
    if (d >= 0 && d < 30) sy += 0.05 * s * Math.sin(Math.PI * d / 10) * Math.exp(-d / 9);    // відскок із затуханням
  }
  for (const tb of tr.blinks) { const d = f - Math.round(tb * FPS); if (d === 0) lid = 1; if (Math.abs(d) === 1) lid = Math.max(lid, 0.5); }
  sy *= 1 + 0.007 * Math.sin(2 * Math.PI * t / 3.2);                                          // дихання
  return { expr, lid, look, sy, sx: 1 / Math.sqrt(sy) };
}

// ---------- спалахи маяка: два спалахи, пауза — період 1.88 с ----------
const GROUPS = [3.96, 5.84, 7.72, 9.60];
function pulse(t, p) { return t < p ? Math.exp(-(((t - p) / 0.035) ** 2)) : Math.exp(-(t - p) / 0.085); }
function flash(t) { let v = 0; for (const g of GROUPS) v = Math.max(v, pulse(t, g), pulse(t, g + 0.28)); return v; }
function farFlash(pat, t) {
  if (pat === 'long') { const p = (t + 0.4) % 2.6; return p < 0.9 ? Math.sin(Math.PI * p / 0.9) ** 0.5 : 0; }
  const p = (t + 1.1) % 3.1; let v = 0; for (const o of [0, 0.32, 0.64]) v = Math.max(v, Math.exp(-(((p - o) / 0.07) ** 2))); return v;
}

// ---------- камера: ключі дубля (§13, §14) ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CUT = 3.72;                                                   // склейка на паузі перед «кожен маяк», спалах на 3.96
const SHOT_A = [                                                    // всередині лантерни
  [0.00, V(0.72, 20.82, 2.22), V(-0.12, 20.32, 0.90), 70, 0.55],
  [1.30, V(0.36, 20.80, 2.02), V(-0.22, 20.42, 0.95), 64, 0.70],
  [2.20, V(0.80, 20.52, 1.52), V(0.40, 20.10, 0.72), 58, 1.00],
  [2.80, V(0.88, 20.60, 1.60), V(0.36, 20.14, 0.72), 58, 1.00],
  [3.40, V(0.50, 20.80, 2.02), V(-0.25, 20.45, 0.95), 62, 0.70],
  [3.72, V(0.46, 20.80, 1.97), V(-0.25, 20.46, 0.95), 61, 0.70],
];
const SHOT_B = [                                                    // ззовні: маяк → промінь → корабель
  [3.72, V(5.20, 22.40, 7.80), V(0.00, 20.70, 0.00), 56, 0.00],
  [5.05, V(6.80, 27.50, 12.5), V(-4.5, 13.0, -32.0), 74, 0.00],
  [5.80, V(5.90, 26.40, 10.2), V(-4.6, 12.0, -30.0), 73, 0.00],
  [6.80, V(5.40, 23.20, 2.60), V(-5.0, 7.00, -27.0), 70, 0.00],
  [7.25, V(2.50, 12.00, -12.0), V(-5.2, 2.60, -26.3), 68, 0.10],
  [7.72, V(-4.00, 3.15, -22.0), V(-5.2, 2.30, -26.3), 64, 0.50],
  [8.45, V(-4.45, 2.85, -23.7), V(-5.2, 2.40, -26.3), 60, 0.75],
  [9.20, V(-4.80, 2.66, -24.75), V(-5.2, 2.32, -26.3), 58, 0.90],
  [10.0, V(-4.88, 2.60, -24.85), V(-5.2, 2.30, -26.2), 58, 0.90],
];
const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);
function cr(p0, p1, p2, p3, u) { const u2 = u * u, u3 = u2 * u; return p1.clone().multiplyScalar(2).add(p2.clone().sub(p0).multiplyScalar(u)).add(p0.clone().multiplyScalar(2).sub(p1.clone().multiplyScalar(5)).add(p2.clone().multiplyScalar(4)).sub(p3).multiplyScalar(u2)).add(p1.clone().multiplyScalar(3).sub(p0).sub(p2.clone().multiplyScalar(3)).add(p3).multiplyScalar(u3)).multiplyScalar(0.5); }
function camAt(t) {
  const KEYS = t < CUT ? SHOT_A : SHOT_B;
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
  const k0 = KEYS[Math.max(0, i - 1)], k1 = KEYS[i], k2 = KEYS[i + 1], k3 = KEYS[Math.min(KEYS.length - 1, i + 2)];
  const u = THREE.MathUtils.clamp((t - k1[0]) / (k2[0] - k1[0]), 0, 1), e = ease(u);
  return { pos: cr(k0[1], k1[1], k2[1], k3[1], e), tgt: cr(k0[2], k1[2], k2[2], k3[2], e), fov: THREE.MathUtils.lerp(k1[3], k2[3], e), ap: THREE.MathUtils.lerp(k1[4], k2[4], e), speedU: u };
}

// ---------- постобробка: DOF за глибиною, bloom, тонмапінг, грейд, FXAA ----------
const rtScene = new THREE.WebGLRenderTarget(WID, HEI, { type: THREE.HalfFloatType });
rtScene.depthTexture = new THREE.DepthTexture(WID, HEI);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(WID, HEI, { type: THREE.HalfFloatType }));
const dofMat = new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: rtScene.texture }, tDepth: { value: rtScene.depthTexture }, focus: { value: 2 }, ap: { value: 0.5 }, near: { value: 0.08 }, far: { value: 2500 }, res: { value: new THREE.Vector2(WID, HEI) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `#include <packing>
    uniform sampler2D tDiffuse, tDepth; uniform float focus, ap, near, far; uniform vec2 res; varying vec2 vUv;
    float dist(vec2 uv){ float d = texture2D(tDepth, uv).x; return -perspectiveDepthToViewZ(d, near, far); }
    float coc(float z){ return ap * 7.0 * clamp(abs(z - focus) / max(z, 0.01) * 1.6, 0., 1.); }
    void main(){ float c0 = coc(dist(vUv)); vec4 acc = texture2D(tDiffuse, vUv); float wsum = 1.;
      if (c0 > 0.4) { for (int i = 0; i < 24; i++) { float fi = float(i) + 0.5; float r = sqrt(fi / 24.) * c0; float a = fi * 2.39996;
        vec2 o = vec2(cos(a), sin(a)) * r / res; float cs = coc(dist(vUv + o)); float w = smoothstep(r - 0.5, r + 0.5, max(cs, c0 * 0.5));
        acc += texture2D(tDiffuse, vUv + o) * w; wsum += w; } }
      gl_FragColor = acc / wsum; }`,
});
class SceneDOFPass extends Pass {
  constructor() { super(); this.quad = new FullScreenQuad(dofMat); }
  render(r, wb) { r.setRenderTarget(rtScene); r.clear(); r.render(scene, camera); r.setRenderTarget(wb); r.clear(); this.quad.render(r); }
}
const dof = { uniforms: dofMat.uniforms };
composer.addPass(new SceneDOFPass());
const bloom = new UnrealBloomPass(new THREE.Vector2(WID / 2, HEI / 2), 0.55, 0.45, 1.05); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 s = c*c*(3.-2.*c); c = mix(c, s, 0.32);                                   // S-крива
      float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, 1.15);          // насиченість
      c += (l - 0.45) * vec3(0.035, 0.005, -0.03);                                    // тепле світло / холодна тінь
      vec2 d = vUv - 0.5; d.x *= 0.62; float vg = mix(1.0, 0.84, smoothstep(0.12, 0.5, length(d)));
      float hk = smoothstep(0.96, 1.0, max(c.r, max(c.g, c.b))); c *= mix(vg, 1.0, hk); // віньєтка не гасить блики
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`,
});
composer.addPass(grade);
const fxaa = new ShaderPass(FXAAShader); fxaa.material.uniforms.resolution.value.set(1 / WID, 1 / HEI); composer.addPass(fxaa);

// ---------- кадр ----------
const tmpV = new THREE.Vector3();
function update(t) {
  animateSea(W, t);
  // корабель гойдається
  W.ship.position.y = 0.06 * Math.sin(1.3 * t); W.ship.rotation.z = 0.02 * Math.sin(0.9 * t); W.ship.rotation.x = 0.012 * Math.sin(1.1 * t + 1);
  // камера
  const c = camAt(t);
  const bob = new THREE.Vector3(0, W.ship.position.y, 0).multiplyScalar(THREE.MathUtils.smoothstep(t, 7.2, 7.8));
  const hand = new THREE.Vector3(0.006 * Math.sin(2.1 * t) + 0.004 * Math.sin(3.7 * t + 1), 0.005 * Math.sin(1.7 * t + 2), 0.004 * Math.sin(2.9 * t));
  camera.position.copy(c.pos).add(bob).add(hand); camera.fov = c.fov; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(c.tgt.clone().add(bob));
  const moving = Math.sin(Math.PI * c.speedU);                                       // крен у русі (§13.4)
  camera.rotateZ(THREE.MathUtils.degToRad(1.4 * Math.sin(0.8 * t + 0.5) + 0.8 * moving * Math.sin(1.3 * t)));
  camera.updateMatrixWorld();
  W.glitter.position.set(camera.position.x, 0, camera.position.z);                  // місячна доріжка завжди від глядача
  const camR = Math.hypot(camera.position.x, camera.position.z), outside = THREE.MathUtils.smoothstep(camR, 2.4, 3.3);
  dof.uniforms.focus.value = camera.position.distanceTo(c.tgt.clone().add(bob)); dof.uniforms.ap.value = c.ap;

  // маяк
  const fl = flash(t) * outside;
  W.lens.material.emissiveIntensity = 0.55 + 6 * fl;
  W.core.scale.setScalar(0.5 + 1.8 * fl);
  W.lampGlow.scale.setScalar((1.6 + 12 * fl) * outside + 0.001);
  const nearShip = THREE.MathUtils.smoothstep(camera.position.distanceTo(W.ship.position), 6, 12); // камера в кінці конуса — без «стіни» променя
  W.beam.material.uniforms.k.value = (0.05 + 0.7 * fl) * outside * nearShip;
  W.spot.intensity = 1100 * fl;
  lamp.intensity = 7; lamp.castShadow = t < CUT;
  hemi.intensity = t < CUT ? 0.9 : 2.6; hemi.color.set(t < CUT ? "#4a62a8" : "#7a8cc4"); nightFill.intensity = t < CUT ? 0 : (t < 7.4 ? 1.8 : 0.9);                                             // ніч ззовні: тіні піднімаємо світлом (§6)
  W.handLamp.intensity = 1.6 * (1 + 0.1 * Math.sin(23 * t) * Math.sin(7 * t));
  for (const [s, pat] of W.far) { const v = farFlash(pat, t); s.scale.setScalar(6 + 20 * v); s.material.color.setRGB(0.4 + 5 * v, 0.32 + 4 * v, 0.2 + 2.6 * v); }

  // годинниковий механізм і корба
  const th = 2 * Math.PI * 1.15 * (t < 3.3 ? t : 3.3 + (1 - Math.exp(-(t - 3.3) * 4)) / 4);
  W.crank.rotation.z = -th;
  for (const [g, sp] of W.gears) g.rotation.z = th * sp * 0.6;
  W.hands[0].rotation.z = -th * 0.9; W.hands[1].rotation.z = -th * 0.075;

  // доглядач
  const kz = acting(TRACK.keeper, t);
  keeper.draw(kz.expr, kz.lid, kz.look);
  keeper.group.rotation.y = Math.atan2(camera.position.x - keeper.group.position.x, camera.position.z - keeper.group.position.z);
  keeper.pivot.scale.set(kz.sx, kz.sy, 1); keeper.pivot.rotation.z = t < 3.4 ? 0.025 * Math.sin(th) : 0;
  keeper.group.updateMatrixWorld(true);
  const knob = new THREE.Vector3(0, 0.16, 0.07).applyQuaternion(W.crank.quaternion).add(W.crank.position);
  const kSR = keeper.pivot.localToWorld(SHOULDER_R.clone()), kSL = keeper.pivot.localToWorld(SHOULDER_L.clone());
  const kRight = new THREE.Vector3(1, 0, 0).applyQuaternion(keeper.group.quaternion);
  kArmR(kSR, knob, kRight.clone().add(new THREE.Vector3(0, -0.6, 0)), 0.05);
  kArmL(kSL, keeper.pivot.localToWorld(new THREE.Vector3(-0.21, 0.86, 0.03)), kRight.clone().negate(), 0.1);
  tmpV.set(0, HEAD_Y, 0); keeper.pivot.localToWorld(tmpV);
  faceFill.position.copy(tmpV).add(camera.position.clone().sub(tmpV).setLength(0.42)); faceFill.intensity = t < 4.5 ? 0.9 : 0;

  // капітан
  const cz = acting(TRACK.captain, t);
  captain.draw(cz.expr, cz.lid, cz.look);
  W.ship.updateMatrixWorld(true);
  const cw = captain.group.getWorldPosition(new THREE.Vector3());
  captain.group.rotation.y = Math.atan2(camera.position.x - cw.x, camera.position.z - cw.z) - W.ship.rotation.y;
  captain.pivot.scale.set(cz.sx, cz.sy, 1);
  captain.group.updateMatrixWorld(true);
  const cR = new THREE.Vector3(1, 0, 0).applyQuaternion(captain.group.getWorldQuaternion(new THREE.Quaternion()));
  cArmR(captain.pivot.localToWorld(SHOULDER_R.clone()), chart.localToWorld(new THREE.Vector3(0.245, -0.03, 0.02)), cR, 0.07);
  cArmL(captain.pivot.localToWorld(SHOULDER_L.clone()), chart.localToWorld(new THREE.Vector3(-0.245, -0.03, 0.02)), cR.clone().negate(), 0.07);
  tmpV.set(0, HEAD_Y, 0); captain.pivot.localToWorld(tmpV);
  capFill.position.copy(tmpV).add(camera.position.clone().sub(tmpV).setLength(0.45)); capFill.intensity = t > 7.3 ? 1.1 : 0;
  moon.castShadow = t > 6.9;
}

const acc = document.createElement('canvas'); acc.width = WID; acc.height = HEI; const actx = acc.getContext('2d');
window.renderFrame = (f, sub = 1) => {
  if (sub <= 1) { update(f / FPS); composer.render(); return renderer.domElement.toDataURL('image/png'); }
  actx.clearRect(0, 0, WID, HEI);
  for (let i = 0; i < sub; i++) {                                     // розмиття руху: обтюратор 180°
    update(f / FPS + ((i + 0.5) / sub - 0.5) * 0.5 / FPS); composer.render();
    actx.globalAlpha = 1 / (i + 1); actx.drawImage(renderer.domElement, 0, 0);
  }
  actx.globalAlpha = 1; return acc.toDataURL('image/png');
};
window.debugCam = (t) => { const c = camAt(t); return { pos: c.pos.toArray(), tgt: c.tgt.toArray() }; };
window.ready = true;
window.debugProj = (t) => {
  update(t);
  const out = {};
  const pr = (name, v) => { const p = v.clone().project(camera); out[name] = [+((p.x + 1) / 2 * 100).toFixed(1), +((1 - p.y) / 2 * 100).toFixed(1), +camera.position.distanceTo(v).toFixed(2)]; };
  const cw = new THREE.Vector3(); captain.group.getWorldPosition(cw); pr('capFeet', cw);
  const h = new THREE.Vector3(0, HEAD_Y, 0); captain.pivot.localToWorld(h); pr('capHead', h);
  pr('chart', chart.getWorldPosition(new THREE.Vector3()));
  const kw = new THREE.Vector3(0, HEAD_Y, 0); keeper.pivot.localToWorld(kw); pr('keepHead', kw);
  pr('dial', new THREE.Vector3(0.42, F + 1.02, 0.735));
  out.cam = camera.position.toArray().map((x) => +x.toFixed(2)); out.fov = camera.fov;
  return out;
};
