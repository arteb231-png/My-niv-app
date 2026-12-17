// Volumetric 3D ink/paper world + billboarded character cards + ink post-pass.
import * as THREE from 'three';
import { CARD_M, CARD_PX, PPM, GROUND_PX } from './rig.js';

export let W = 1080, H = 1920;
export let renderer, scene, camera, sun, hemi;
let rtColor, rtNormal, post, postScene, postCam, normalMat, cardNormalMats = new Map();
const cards = [];
const skyObjs = [];
export const D2R = Math.PI / 180;

// ---------- materials ----------
let gradMap;
function grad() {
  if (gradMap) return gradMap;
  const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  gradMap = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  gradMap.minFilter = gradMap.magFilter = THREE.NearestFilter; gradMap.needsUpdate = true;
  return gradMap;
}
const matCache = {};
export function toon(color, extra = {}) {
  const k = color + JSON.stringify(extra);
  if (!matCache[k]) matCache[k] = new THREE.MeshToonMaterial({ color, gradientMap: grad(), ...extra });
  return matCache[k];
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------- init ----------
export function init(w = 1080, h = 1920) {
  W = w; H = h;
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf1dcc0, 30, 150);
  camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 600);

  hemi = new THREE.HemisphereLight(0xfff1dc, 0x8c7a5e, 1.35); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffd9a6, 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 120;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);

  // sky dome (gradient, unaffected by fog)
  const skyGeo = new THREE.SphereGeometry(400, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x9cc3d8) }, mid: { value: new THREE.Color(0xf4dfc0) }, bot: { value: new THREE.Color(0xf1dcc0) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,mid,bot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0.05 ? mix(mid, top, smoothstep(0.05,0.55,h)) : mix(bot, mid, smoothstep(-0.1,0.05,h)); gl_FragColor=vec4(c,1.); }',
  });
  const sky = new THREE.Mesh(skyGeo, skyMat); sky.renderOrder = -10; scene.add(sky); skyObjs.push(sky);
  // clouds: flat ink-paper blobs far away
  for (let i = 0; i < 14; i++) {
    const t = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#fffaf0'; g.strokeStyle = '#6b5a48'; g.lineWidth = 3;
      g.beginPath(); for (let k = 0; k < 5; k++) g.ellipse(50 + k * 38, 80 - Math.sin(k * 1.3 + i) * 18, 42, 30, 0, 0, 7); g.fill();
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false, opacity: 0.85 }));
    const a = (i / 14) * Math.PI * 2; m.position.set(Math.sin(a) * 300, 70 + (i % 4) * 18, Math.cos(a) * 300 - 40); m.lookAt(0, 60, 0);
    scene.add(m); skyObjs.push(m);
  }

  // post
  const dt = new THREE.DepthTexture(W, H); dt.type = THREE.UnsignedIntType;
  rtColor = new THREE.WebGLRenderTarget(W, H, { depthTexture: dt, samples: 0 });
  rtColor.texture.colorSpace = THREE.SRGBColorSpace;
  rtNormal = new THREE.WebGLRenderTarget(W, H);
  normalMat = new THREE.MeshNormalMaterial();
  postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  post = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: rtColor.texture }, tDepth: { value: dt }, tNormal: { value: rtNormal.texture },
      res: { value: new THREE.Vector2(W, H) }, near: { value: 0.1 }, far: { value: 600 }, seed: { value: 0 },
      fogNear: { value: 30 }, fogFar: { value: 150 }, ink: { value: 1 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: POST_FRAG,
  });
  postScene = new THREE.Scene();
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
}

const POST_FRAG = /* glsl */`
uniform sampler2D tColor, tDepth, tNormal; uniform vec2 res; uniform float near, far, seed, fogNear, fogFar, ink;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
float lin(vec2 uv){ float z = texture2D(tDepth, uv).x; return (near*far)/(far - z*(far-near)); }
void main(){
  vec2 px = 1./res;
  // hand-drawn wobble of sample positions (boils every 3 frames via seed)
  vec2 wob = (vec2(noise(vUv*res/38. + seed), noise(vUv*res/38. + seed + 17.)) - .5) * 2.2 * px;
  vec2 uv = vUv + wob;
  vec3 col = texture2D(tColor, vUv).rgb;
  float d = lin(uv);
  float edge = 0.;
  float o = 1.6;
  float dl = lin(uv - vec2(o,0.)*px), dr = lin(uv + vec2(o,0.)*px), du = lin(uv + vec2(0.,o)*px), dd = lin(uv - vec2(0.,o)*px);
  float lap = abs(dl + dr + du + dd - 4.*d) / max(d, 0.5);
  edge = max(edge, smoothstep(0.018, 0.05, lap));
  vec3 n = texture2D(tNormal, uv).xyz*2.-1.;
  vec3 nl = texture2D(tNormal, uv - vec2(o,0.)*px).xyz*2.-1., nr = texture2D(tNormal, uv + vec2(o,0.)*px).xyz*2.-1.;
  vec3 nu = texture2D(tNormal, uv + vec2(0.,o)*px).xyz*2.-1., nd = texture2D(tNormal, uv - vec2(0.,o)*px).xyz*2.-1.;
  float nE = (1.-dot(nl,nr)) + (1.-dot(nu,nd));
  edge = max(edge, smoothstep(0.2, 0.55, nE));
  float fogF = smoothstep(fogNear, fogFar, d);
  edge *= (1. - fogF*0.92) * ink;
  // break up lines like a dry pen
  edge *= 0.75 + 0.35*noise(vUv*res/6. + seed*3.);
  // hatching in shaded areas (world only, not far haze)
  float lum = dot(col, vec3(.299,.587,.114));
  vec2 sp = vUv*res;
  float h1 = smoothstep(.55, .25, lum) * step(.5, fract((sp.x + sp.y)/9.)) ;
  float h2 = smoothstep(.36, .16, lum) * step(.5, fract((sp.x - sp.y)/9.));
  float hatch = max(h1, h2) * (1.-fogF) * (0.35 + 0.4*noise(sp/22.));
  col = mix(col, col*0.55, hatch*0.55);
  vec3 inkC = vec3(.11,.085,.065);
  col = mix(col, inkC, clamp(edge,0.,1.));
  // paper grain
  float g = fbm(vUv*res/3.2) , fib = noise(vec2(vUv.x*res.x/1.4, vUv.y*res.y/60.));
  col *= 0.93 + 0.09*g + 0.03*fib;
  col = mix(col, col*vec3(1.03,0.99,0.92), 0.5);
  // vignette
  vec2 q = vUv - .5; col *= 1. - dot(q*vec2(1.2,0.8), q*vec2(1.2,0.8))*0.55;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

// ---------- camera ----------
let camAz = 0;
export function setCam([tx, ty, tz, az, el, dist, fov]) {
  camAz = az;
  const a = az * D2R, e = el * D2R;
  camera.position.set(tx + Math.sin(a) * Math.cos(e) * dist, Math.max(0.22, ty + Math.sin(e) * dist), tz + Math.cos(a) * Math.cos(e) * dist);
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.lookAt(tx, ty, tz);
  // keep the shadow frustum around the action
  sun.position.set(tx - 22, 24, tz + 14); sun.target.position.set(tx, 0, tz); sun.target.updateMatrixWorld();
}
export function camTrack(f, ks) {
  if (f <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) {
    const [f0, a] = ks[i], [f1, b] = ks[i + 1];
    if (f <= f1) { let t = (f - f0) / (f1 - f0); t = t * t * (3 - 2 * t); return a.map((v, k) => v + (b[k] - v) * t); }
  }
  return ks[ks.length - 1][1];
}

// ---------- cards ----------
export class Card {
  constructor(x = 0, z = 0) {
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = CARD_PX;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(CARD_M, CARD_M);
    geo.translate(0, CARD_M / 2 - (CARD_PX - GROUND_PX) / PPM, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 });
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
    // contact shadow
    const cs = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(40,25,15,0.6)'); r.addColorStop(1, 'rgba(40,25,15,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.45), new THREE.MeshBasicMaterial({ map: cs, transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.renderOrder = 1; scene.add(this.shadow);
    this.set(x, z); cards.push(this);
    const nm = new THREE.MeshBasicMaterial({ color: 0x8080ff, map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide });
    // normal pass: flat colour, alpha cut from the texture
    nm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = vec3(0.5,0.5,1.0);'); };
    cardNormalMats.set(this.mesh, nm);
  }
  set(x, z, y = 0) { this.x = x; this.z = z; this.mesh.position.set(x, y, z); this.shadow.position.set(x, 0.012, z); }
  clear() { this.ctx.clearRect(0, 0, CARD_PX, CARD_PX); }
  done() { this.tex.needsUpdate = true; }
  show(v) { this.mesh.visible = v; this.shadow.visible = v; }
  shadowScale(s) { this.shadow.scale.set(s, s, s); }
}
export function billboard() { for (const c of cards) c.mesh.rotation.y = 0.6 * camAz * D2R; }
// card-local metres (x, y) -> world point, with offset along card normal
export function cardW(card, lx, ly, n = 0.02) {
  const yaw = card.mesh.rotation.y;
  return new THREE.Vector3(card.x + Math.cos(yaw) * lx + Math.sin(yaw) * n, ly, card.z - Math.sin(yaw) * lx + Math.cos(yaw) * n);
}

// ---------- render with ink post ----------
export function render(f) {
  billboard();
  post.uniforms.seed.value = Math.floor(f / 3) * 1.37;
  post.uniforms.fogNear.value = scene.fog.near; post.uniforms.fogFar.value = scene.fog.far;
  renderer.setRenderTarget(rtColor); renderer.render(scene, camera);
  // normals pass: world gets MeshNormalMaterial, cards a flat normal, sky hidden
  const saved = [];
  scene.traverse(o => {
    if (!o.isMesh) return;
    saved.push([o, o.material, o.visible]);
    if (skyObjs.includes(o) || o.userData.noNormal) o.visible = false;
    else if (cardNormalMats.has(o)) o.material = cardNormalMats.get(o);
    else if (o.material.transparent) o.visible = false;
    else o.material = normalMat;
  });
  const fog = scene.fog; scene.fog = null;
  renderer.setRenderTarget(rtNormal); renderer.setClearColor(0x8080ff); renderer.clear(); renderer.render(scene, camera);
  scene.fog = fog;
  for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
  post.uniforms.near.value = camera.near; post.uniforms.far.value = camera.far;
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}

// ======================= WORLD BUILDERS =======================
const rnd = (() => { let s = 12345; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
export { rnd };

export function ground() {
  const g = mesh(new THREE.PlaneGeometry(800, 400, 1, 1), toon('#b7b46e'), 0, 0, -100, scene, false);
  g.rotation.x = -Math.PI / 2;
  // road (runs along x) & sidewalks
  const road = mesh(new THREE.PlaneGeometry(240, 7), toon('#8f877c'), 80, 0.01, -6, scene, false); road.rotation.x = -Math.PI / 2;
  const walk = mesh(new THREE.PlaneGeometry(240, 3.4), toon('#d8ccb4'), 80, 0.02, 0.2, scene, false); walk.rotation.x = -Math.PI / 2;
  const walk2 = mesh(new THREE.PlaneGeometry(240, 2.6), toon('#d8ccb4'), 80, 0.02, -10.8, scene, false); walk2.rotation.x = -Math.PI / 2;
  for (let x = -38; x < 198; x += 4) { const d = mesh(new THREE.BoxGeometry(2, 0.02, 0.18), toon('#efe2b4'), x, 0.02, -6, scene, false); }
  // kerbs
  mesh(new THREE.BoxGeometry(240, 0.16, 0.25), toon('#c9bda5'), 80, 0.08, -1.5, scene, false);
  mesh(new THREE.BoxGeometry(240, 0.16, 0.25), toon('#c9bda5'), 80, 0.08, -9.5, scene, false);
  // grass tufts
  const tg = new THREE.ConeGeometry(0.09, 0.32, 4);
  const inst = new THREE.InstancedMesh(tg, toon('#8d9a4e'), 2200);
  const m = new THREE.Matrix4(); let k = 0;
  while (k < 2200) {
    const x = (rnd() - 0.5) * 260, z = 2.2 + rnd() * 30 * (rnd() > 0.5 ? 1 : -1) - (rnd() > 0.6 ? 14 : 0);
    if ((z > -12.5 && z < 2.0) && x > -40) continue;
    if (x < -40 && z > -10.5) continue;
    if (x > 95) continue;
    m.makeRotationY(rnd() * 3); m.setPosition(x, 0.14, z); inst.setMatrixAt(k++, m);
  }
  inst.receiveShadow = true; scene.add(inst);
}

export function tree(x, z, s = 1, col = '#6f8f45') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 10), toon('#7a5a3c'), 0, 1.6, 0, g);
  const c = toon(col);
  mesh(new THREE.IcosahedronGeometry(1.6, 1), c, 0, 3.9, 0, g);
  mesh(new THREE.IcosahedronGeometry(1.2, 1), c, 0.95, 3.3, 0.4, g);
  mesh(new THREE.IcosahedronGeometry(1.15, 1), c, -0.9, 3.5, -0.3, g);
  mesh(new THREE.IcosahedronGeometry(1.0, 1), c, 0.2, 4.9, 0.2, g);
  return g;
}
function gable(w, d, h, mat) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2);
  return new THREE.Mesh(geo, mat);
}
function windows(g, w, h, z, rows, cols, y0, col = '#4c5f6e', frame = '#f5ecdc') {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + (c + 0.5) * w / cols, y = y0 + r * 2.4;
    mesh(new THREE.BoxGeometry(1.0, 1.25, 0.08), toon(frame), x, y, z + 0.02, g, false);
    mesh(new THREE.BoxGeometry(0.8, 1.05, 0.1), toon(col), x, y, z + 0.04, g, false);
  }
}
// house with visible side wall + volumetric roof. front faces +z.
export function house(x, z, o = {}) {
  const { w = 7, d = 6, h = 3.4, roof = 2.4, wall = '#efe6d2', roofCol = '#5f6f86', rot = 0, porch = true, door = '#8a4b3a' } = o;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  mesh(new THREE.BoxGeometry(w, h, d), toon(wall), 0, h / 2, 0, g);
  const r = gable(w + 0.6, d + 0.6, roof, toon(roofCol)); r.rotation.y = Math.PI / 2; r.position.set(0, h, 0);
  // gable along x: rotate shape so ridge runs along x
  r.rotation.y = 0; const r2 = gable(d + 0.8, w + 0.6, roof, toon(roofCol)); r2.rotation.y = Math.PI / 2; r2.position.set(0, h, 0); r2.castShadow = true; r2.receiveShadow = true; g.add(r2);
  mesh(new THREE.BoxGeometry(0.7, 1.6, 0.5), toon('#9b6a52'), w * 0.25, h + roof * 0.7, -d * 0.1, g); // chimney
  windows(g, w, h, d / 2, 1, 3, 1.6);
  mesh(new THREE.BoxGeometry(1.1, 2.1, 0.12), toon(door), 0, 1.05, d / 2 + 0.03, g, false);
  if (porch) { mesh(new THREE.BoxGeometry(w * 0.6, 0.25, 1.4), toon('#cdbb9c'), 0, 0.12, d / 2 + 0.7, g); }
  // side windows (visible side wall)
  for (const s of [-1, 1]) { const wm = mesh(new THREE.BoxGeometry(0.1, 1.1, 0.9), toon('#4c5f6e'), s * (w / 2 + 0.03), 1.7, 0, g, false); }
  return g;
}
export function fence(x0, x1, z, col = '#f7f2e6', h = 1.0) {
  const g = new THREE.Group(); scene.add(g);
  for (let x = x0; x <= x1; x += 0.42) {
    mesh(new THREE.BoxGeometry(0.16, h, 0.06), toon(col), x, h / 2, z, g);
    mesh(new THREE.ConeGeometry(0.115, 0.18, 4), toon(col), x, h + 0.09, z, g).rotation.y = Math.PI / 4;
  }
  mesh(new THREE.BoxGeometry(x1 - x0 + 0.3, 0.1, 0.05), toon(col), (x0 + x1) / 2, h * 0.75, z - 0.06, g);
  mesh(new THREE.BoxGeometry(x1 - x0 + 0.3, 0.1, 0.05), toon(col), (x0 + x1) / 2, h * 0.3, z - 0.06, g);
  return g;
}
export function church(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  mesh(new THREE.BoxGeometry(8, 5.5, 12), toon('#f3ede0'), 0, 2.75, -2, g);
  const r = gable(8.8, 12.6, 3.6, toon('#7e4b3f')); r.position.set(0, 5.5, -2); g.add(r); r.castShadow = true;
  mesh(new THREE.BoxGeometry(3, 9.5, 3), toon('#f3ede0'), 0, 4.75, 4.2, g);
  mesh(new THREE.ConeGeometry(2.3, 6, 4), toon('#7e4b3f'), 0, 12.5, 4.2, g).rotation.y = Math.PI / 4;
  mesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), toon('#c9a43c'), 0, 16.4, 4.2, g);
  mesh(new THREE.BoxGeometry(1.2, 0.22, 0.22), toon('#c9a43c'), 0, 16.8, 4.2, g);
  mesh(new THREE.BoxGeometry(1.6, 2.8, 0.15), toon('#6b3a2c'), 0, 1.4, 5.72, g);
  mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 20), toon('#7fa9c4'), 0, 6.8, 5.72, g).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.1, 2.2, 0.9), toon('#7fa9c4'), s * 4.03, 2.8, 1.5 - i * 3.2, g, false);
  return g;
}
function signTex(draw, w = 512, h = 256) { return canvasTex(w, h, draw); }
export function fastfood(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  mesh(new THREE.BoxGeometry(7, 3.6, 6), toon('#f2e3cc'), 0, 1.8, 0, g);
  mesh(new THREE.BoxGeometry(7.6, 0.7, 6.6), toon('#d4453a'), 0, 3.9, 0, g);
  for (let i = 0; i < 8; i++) mesh(new THREE.BoxGeometry(0.88, 0.5, 0.3), toon(i % 2 ? '#f5f0e4' : '#d4453a'), -3.1 + i * 0.88, 3.0, 3.2, g);
  windows(g, 6, 3.6, 3, 1, 3, 1.4, '#6d8796');
  // round sign on pole
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 6.5, 8), toon('#5a5a5a'), 4.6, 3.25, 2.5, g);
  const t = signTex((c, w, h) => {
    c.fillStyle = '#f4c542'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c98a3a'; c.beginPath(); c.ellipse(w / 2, h * 0.38, 120, 55, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#5b9a3c'; c.fillRect(w / 2 - 125, h * 0.4, 250, 14);
    c.fillStyle = '#6b3a24'; c.fillRect(w / 2 - 118, h * 0.47, 236, 26);
    c.fillStyle = '#c98a3a'; c.fillRect(w / 2 - 118, h * 0.59, 236, 26);
    c.strokeStyle = '#1c1510'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
  }, 512, 256);
  const s = mesh(new THREE.BoxGeometry(3.2, 1.6, 0.25), [toon('#d4453a'), toon('#d4453a'), toon('#d4453a'), toon('#d4453a'), new THREE.MeshToonMaterial({ map: t, gradientMap: grad() }), toon('#d4453a')], 4.6, 6.6, 2.5, g);
  return g;
}
export function cinema(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  mesh(new THREE.BoxGeometry(8, 6.5, 7), toon('#b55a4a'), 0, 3.25, 0, g);
  mesh(new THREE.BoxGeometry(8.4, 0.5, 7.4), toon('#8a3f33'), 0, 6.6, 0, g);
  const t = signTex((c, w, h) => {
    c.fillStyle = '#f6ecd4'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1c1510'; c.font = 'bold 150px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('1  2  3', w / 2, h / 2 + 6);
    for (let i = 0; i < 16; i++) { c.fillStyle = '#f2b632'; c.beginPath(); c.arc(16 + i * 32, 14, 8, 0, 7); c.arc(16 + i * 32, h - 14, 8, 0, 7); c.fill(); }
  }, 512, 220);
  mesh(new THREE.BoxGeometry(7, 1.9, 1.6), [toon('#d9a33a'), toon('#d9a33a'), toon('#d9a33a'), toon('#d9a33a'), new THREE.MeshToonMaterial({ map: t, gradientMap: grad() }), toon('#d9a33a')], 0, 3.9, 4.2, g);
  // vertical blade sign with stars
  const t2 = signTex((c, w, h) => { c.fillStyle = '#2f3b5c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2b632'; for (let i = 0; i < 4; i++) { const cx = w / 2, cy = 60 + i * 120; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 22 : 50; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.fill(); } }, 128, 512);
  mesh(new THREE.BoxGeometry(0.3, 4.2, 1.2), [new THREE.MeshToonMaterial({ map: t2, gradientMap: grad() }), new THREE.MeshToonMaterial({ map: t2, gradientMap: grad() }), toon('#2f3b5c'), toon('#2f3b5c'), toon('#2f3b5c'), toon('#2f3b5c')], 3.7, 6.8, 3.6, g);
  mesh(new THREE.BoxGeometry(3.2, 2.6, 0.15), toon('#3a2a24'), 0, 1.3, 3.52, g);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(1.4, 1.9, 0.15), toon('#f2e7cf'), s * 2.8, 1.5, 3.52, g, false);
  return g;
}
export function school(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  mesh(new THREE.BoxGeometry(22, 6, 8), toon('#b8644c'), 0, 3, 0, g);
  mesh(new THREE.BoxGeometry(22.6, 0.6, 8.6), toon('#e9dfcc'), 0, 6.2, 0, g);
  windows(g, 20, 6, 4, 2, 7, 1.9, '#4c5f6e');
  mesh(new THREE.BoxGeometry(4.2, 7.6, 8.6), toon('#c7735a'), 0, 3.8, 0.4, g);
  mesh(new THREE.BoxGeometry(2.2, 2.6, 0.2), toon('#3f5a4a'), 0, 1.3, 4.75, g);
  mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.2, 20), toon('#f6f0e2'), 0, 6.2, 4.75, g).rotation.x = Math.PI / 2;
  // flag pole
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 10, 8), toon('#d6d6d6'), 7.5, 5, 6, g);
  const t = signTex((c, w, h) => { for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#f5efe2' : '#b8312f'; c.fillRect(0, i * h / 7, w, h / 7); } c.fillStyle = '#2f3b5c'; c.fillRect(0, 0, w * 0.42, h * 0.57); }, 256, 160);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5, 8, 1), new THREE.MeshToonMaterial({ map: t, gradientMap: grad(), side: THREE.DoubleSide }));
  fl.position.set(8.7, 9.1, 6); g.add(fl); fl.castShadow = true;
  const pos = fl.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 2) * 0.15);
  return g;
}
export function bleachers(x, z, w = 14) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(w, 0.25, 0.9), toon('#9aa3a8'), 0, 0.4 + i * 0.62, -i * 0.9, g);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.2, 2.8, 4), toon('#7c868c'), s * w / 2, 1.2, -1.4, g);
  return g;
}
export function waterTower(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.CylinderGeometry(0.18, 0.22, 14, 6), toon('#a8aaa2'), a * 2.2, 7, b * 2.2, g);
  mesh(new THREE.CylinderGeometry(4, 4, 4.5, 24), toon('#dfe3dc'), 0, 16, 0, g);
  mesh(new THREE.ConeGeometry(4.3, 2.2, 24), toon('#bfc4bc'), 0, 19.3, 0, g);
  return g;
}
export function cornfield(x0, x1, z0, z1) {
  const geo = new THREE.ConeGeometry(0.22, 2.1, 5);
  const n = Math.floor((x1 - x0) / 0.9) * Math.floor((z1 - z0) / 1.1);
  const inst = new THREE.InstancedMesh(geo, toon('#c9b356'), n);
  const m = new THREE.Matrix4(); let k = 0;
  for (let x = x0; x < x1 - 0.5; x += 0.9) for (let z = z0; z < z1 - 0.5 && k < n; z += 1.1) { m.makeRotationY(rnd() * 3); m.setPosition(x + rnd() * 0.3, 1.0 + rnd() * 0.2, z); inst.setMatrixAt(k++, m); }
  inst.count = k; inst.castShadow = true; inst.receiveShadow = true; scene.add(inst);
}
export function bench(x, z, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  mesh(new THREE.BoxGeometry(2.0, 0.1, 0.5), toon('#9a6a44'), 0, 0.48, 0, g);
  mesh(new THREE.BoxGeometry(2.0, 0.45, 0.08), toon('#9a6a44'), 0, 0.85, -0.24, g);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.08, 0.48, 0.45), toon('#4a4038'), s * 0.85, 0.24, 0, g);
  return g;
}
export function lamp(x, z) {
  mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8), toon('#3d3a36'), x, 2.1, z);
  mesh(new THREE.SphereGeometry(0.26, 12, 8), toon('#f5e6b8'), x, 4.3, z);
}
export function mailbox(x, z) {
  mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), toon('#6b5040'), x, 0.5, z);
  mesh(new THREE.BoxGeometry(0.35, 0.3, 0.6), toon('#3d6b8a'), x, 1.1, z);
}
export function truck(x, z, col = '#7a9bb0', rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  mesh(new THREE.BoxGeometry(4.6, 0.8, 1.9), toon(col), 0, 0.9, 0, g);
  mesh(new THREE.BoxGeometry(1.8, 0.9, 1.8), toon(col), 0.7, 1.75, 0, g);
  mesh(new THREE.BoxGeometry(1.4, 0.6, 1.82), toon('#5d7180'), 0.75, 1.8, 0, g);
  for (const [a, b] of [[-1.5, 1], [1.5, 1], [-1.5, -1], [1.5, -1]]) mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), toon('#2c2826'), a, 0.4, b * 0.95, g).rotation.x = Math.PI / 2;
  return g;
}
export function hills() {
  const c = ['#a9b07a', '#b8b783', '#9fa874'];
  for (let i = 0; i < 12; i++) { const m = mesh(new THREE.SphereGeometry(40 + rnd() * 30, 24, 12), toon(c[i % 3]), -220 + i * 40, -22, -150 - rnd() * 60, scene, false); m.scale.y = 0.45; }
}
export function bgTrees(x0, x1, z0, z1, n) { for (let i = 0; i < n; i++) tree(x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), 0.8 + rnd() * 0.7, ['#6f8f45', '#7d9a4f', '#5f7f3e'][i % 3]); }
export function clump(x, z, s = 1) { // low foreground framing bush
  const c = toon('#7c8f46');
  for (let i = 0; i < 4; i++) mesh(new THREE.IcosahedronGeometry(0.35 * s * (0.7 + rnd() * 0.5), 1), c, x + (rnd() - 0.5) * 0.9 * s, 0.18 * s, z + (rnd() - 0.5) * 0.5 * s);
}
export { THREE, mesh, grad };
