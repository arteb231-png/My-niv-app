// «Один сірник» — фільм ≈ 2:53, 16:9. Кадр — чиста функція від часу t (детермінізм, §5.3).
import * as THREE from 'three';
import { drawLina, drawDog, drawRescuer } from './chars.js';
import { Card, Label, outlinedText, panel, keys, beats, seg, clamp, lerp, ease, easeOut, hash, LINE } from './kit.js';
import { buildWorld, CAVE, ST } from './world.js';

const WIDTH = 1280, HEIGHT = 720;
const TIMING = await (await fetch('./timing.json')).json();
const S = i => TIMING.sentences[i - 1].start, E = i => TIMING.sentences[i - 1].end;
// час слова: wt(речення, частина слова, n-те входження)
function wt(si, frag, n = 0) {
  const ws = TIMING.words.filter(w => w.s === si && w.w.toLowerCase().includes(frag.toLowerCase()));
  if (!ws[n]) throw new Error(`no word ${si} ${frag}`); return ws[n].start;
}

// ---------- рендер ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(WIDTH, HEIGHT); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const mkRT = () => new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { type: THREE.HalfFloatType, samples: 4 });
const rtA = mkRT(), rtB = mkRT();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.05, 900);
const W = buildWorld(scene);

// композит: тонмапінг ACES, градинг (S-крива, теплі світла / холодні тіні), віньєтка, переходи
const post = new THREE.ShaderMaterial({
  uniforms: { tA: { value: rtA.texture }, tB: { value: rtB.texture }, mixAB: { value: 0 }, expA: { value: 1 }, expB: { value: 1 },
    flash: { value: 0 }, black: { value: 0 }, white: { value: 0 }, time: { value: 0 }, warm: { value: 0 }, sat: { value: 1.15 }, iris: { value: 0 }, irisC: { value: new THREE.Vector2(0.5, 0.5) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tA,tB; uniform float mixAB,expA,expB,flash,black,white,time,warm,sat,iris; uniform vec2 irisC;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
    vec3 toS(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-0.055, step(0.0031308,c)); }
    vec3 grade(vec3 c){ float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(l),c,sat);
      c+= (vec3(0.03,0.012,-0.02)*smoothstep(0.4,1.,l) + vec3(-0.012,0.0,0.025)*(1.-smoothstep(0.,0.4,l)))*(1.+warm);
      c=c+0.32*(c-c*c)*(c-0.5)*2.; return c; }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec3 a=toS(aces(texture2D(tA,vUv).rgb*expA)); vec3 b=toS(aces(texture2D(tB,vUv).rgb*expB));
      vec3 c=mix(a,b,mixAB); c=grade(c);
      vec2 d=vUv-0.5; d.x*=1.6; c*=1.-0.16*smoothstep(0.35,1.05,length(d)*1.25);
      float n=h(floor(vUv*vec2(320.,180.))+floor(time*24.)); c=mix(c, vec3(0.93,0.96,1.)*(0.92+0.08*n), white);
      c=mix(c,vec3(1.),flash); c*=1.-black;
      if(iris>0.){ vec2 q=(vUv-irisC); q.x*=1.778; if(length(q)<iris) {} else c*=0.; }
      c+= (h(vUv*731.+time)-0.5)*0.012;
      gl_FragColor=vec4(clamp(c,0.,1.),1.); }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene(); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

// ---------- персонажі ----------
const H = 0.6;
const lina = new Card(drawLina, { H, name: 'lina' });
const dog = new Card(drawDog, { H, name: 'dog' });
const resc = new Card(drawRescuer, { H, name: 'rescuer' });
for (const c of [lina, dog, resc]) scene.add(c.root);

// інфографіка в світі
const tempCard = new Label({ w: 0.62, h: 0.34, px: 400, draw: (c, w, h, val, hot) => {
  panel(c, 0, 0, w, h, 26, '#f1e6c8', 12);
  c.fillStyle = hot ? '#d4402f' : '#3c5a8a'; c.beginPath(); c.roundRect(w * 0.08, h * 0.22, w * 0.08, h * 0.56, 12); c.fill();
  c.beginPath(); c.arc(w * 0.12, h * 0.78, h * 0.1, 0, 7); c.fill();
  outlinedText(c, val, w * 0.6, h * 0.52, h * 0.36, hot ? '#d4402f' : '#2a1d17', { sw: 0 });
} });
scene.add(tempCard.mesh);
function makeTag(w, h, draw) { const l = new Label({ w, h, px: 300, draw }); scene.add(l.mesh); return l; }
const tagBig = (txt, col, sub) => (c, w, h) => { outlinedText(c, txt, w / 2, h * (sub ? 0.4 : 0.5), h * (sub ? 0.5 : 0.7), col, { sw: 0.14 }); if (sub) outlinedText(c, sub, w / 2, h * 0.84, h * 0.22, '#f1e6c8', { sw: 0.18 }); };
const tags = {
  out40: makeTag(1.6, 0.8, tagBig('−40°', '#7fd0ff', 'НАДВОРІ')),
  in2: makeTag(1.6, 0.8, tagBig('−2°', '#ffb05a', 'У ПЕЧЕРІ')),
  m1: makeTag(1.0, 0.5, tagBig('1 м', '#f1e6c8')),
  air90: makeTag(3.0, 1.2, tagBig('90 %', '#ffb05a', 'ПОВІТРЯ')),
  blanket: makeTag(3.0, 1.0, tagBig('КОВДРА', '#ffb05a')),
  cold: makeTag(1.4, 0.6, tagBig('ХОЛОД ↓', '#7fd0ff')),
  warm: makeTag(1.4, 0.6, tagBig('ТЕПЛО', '#ffb05a')),
  airUp: makeTag(1.2, 0.6, tagBig('ПОВІТРЯ ↑', '#f1e6c8')),
};
const arrowTex = new Label({ w: 1, h: 0.5, px: 200, draw: (c, w, h, col) => {
  c.lineJoin = 'round'; c.beginPath(); c.moveTo(w * 0.05, h * 0.35); c.lineTo(w * 0.6, h * 0.35); c.lineTo(w * 0.6, h * 0.12); c.lineTo(w * 0.95, h * 0.5); c.lineTo(w * 0.6, h * 0.88); c.lineTo(w * 0.6, h * 0.65); c.lineTo(w * 0.05, h * 0.65); c.closePath();
  c.lineWidth = 14; c.strokeStyle = LINE; c.stroke(); c.fillStyle = col; c.fill(); } });
arrowTex.set('#7fd0ff');
const arrowRedTex = new Label({ w: 1, h: 0.5, px: 200, draw: arrowTex.drawFn }); arrowRedTex.set('#ff6a4a');
const arrows = [];
for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: arrowTex.tex, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 6; scene.add(m); arrows.push(m); }

// ---------- стан світу за замовчуванням ----------
const ctx = {};
const allTags = Object.values(tags);
function reset() {
  for (const k in ctx) delete ctx[k];
  W.interior.visible = true; W.station.visible = true; W.cave.visible = true; W.macro.visible = false;
  W.roofR.position.set(ST.w / 4 + 0.15, ST.h + 0.08, 0); W.roofR.rotation.set(0, 0, 0); W.roofR.visible = true; W.ceilR.visible = true;
  W.wallFront.visible = true; W.frontIn.visible = true; W.sign.mesh.visible = true; for (const m of W.winOut) m.visible = true; W.door.visible = true;
  W.lamp.intensity = 0; W.bulb.material.emissiveIntensity = 0; W.fill2.intensity = 0; W.boom.intensity = 0; W.fire.intensity = 0; W.winGlow.intensity = 0;
  W.caveLight.intensity = 0; W.caveWarm.intensity = 0; W.macroLight.intensity = 0; W.sledLamp.intensity = 0; W.sledBulb.material.emissiveIntensity = 0;
  for (const m of W.winOut) m.material.emissiveIntensity = 0;
  W.genLight.material.color.set(0x55ff66);
  W.dome.visible = true; W.cutG.visible = false; W.entrance.visible = true; W.vent.visible = false;
  W.blanketPatch.visible = false; W.title.mesh.visible = false; W.inDrift.visible = false;
  W.lampG.rotation.set(0, 0, 0); W.curtain.rotation.set(0, 0, 0);
  W.panelMat.color.set(0xffffff); W.sled.visible = false;
  for (const c of [lina, dog, resc]) { c.root.visible = false; c.root.rotation.set(0, 0, 0); c.mesh.rotation.set(0, 0, 0); c.ao.visible = true; c.mesh.position.set(0, 0, 0); }
  tempCard.mesh.visible = false; for (const t of allTags) t.mesh.visible = false; for (const a of arrows) a.visible = false;
  W.streakG.visible = false; scene.fog = null; W.paper.mat.uniforms.color.value.set(0xffffff);
  W.radioScreen.set('ПІВДЕНЬ-7', 'ЗВ\'ЯЗОК OK', '#7dff9a');
  W.board.set('−31°', false);
  shake = 0;
}
let shake = 0;

// ---------- світло (пресети §4.2) ----------
function light(name, k = 1) {
  const sky = W.skyU;
  const P = {
    warm: () => { W.hemi.color.set(0xffe2b8); W.hemi.groundColor.set(0x3a2a1a); W.hemi.intensity = 0.55;
      W.key.color.set(0x9fb4ff); W.key.intensity = 0.25; W.lamp.intensity = 70; W.bulb.material.emissiveIntensity = 6; W.fill2.intensity = 7;
      sky.top.value.set(0x0b1224); sky.bot.value.set(0x24324f); sky.stars.value = 0; for (const m of W.winOut) m.material.emissiveIntensity = 2; W.genLight.material.color.set(0x55ff66);
      scene.fog = new THREE.FogExp2(0x2a3550, 0.02); return 1.1; },
    stormIn: () => { W.hemi.color.set(0x4a5f9f); W.hemi.groundColor.set(0x1a2036); W.hemi.intensity = 0.9;
      W.key.color.set(0xa8bcff); W.key.intensity = 1.6; W.fill2.color.set(0x7f9fff); W.fill2.intensity = 4;
      sky.top.value.set(0x0e1630); sky.bot.value.set(0x34456a); sky.stars.value = 0; W.genLight.material.color.set(0xff3322);
      scene.fog = new THREE.FogExp2(0x3a4868, 0.035); return 1.3; },
    stormOut: () => { W.hemi.color.set(0x4a5f9f); W.hemi.groundColor.set(0x2a3048); W.hemi.intensity = 0.9;
      W.key.color.set(0x9fb4ff); W.key.intensity = 1.3; sky.top.value.set(0x101a36); sky.bot.value.set(0x45577c); sky.stars.value = 0;
      scene.fog = new THREE.FogExp2(0x4a5a7c, 0.045); return 1.3; },
    cave: () => { W.hemi.color.set(0x5a74b8); W.hemi.groundColor.set(0x22293f); W.hemi.intensity = 0.9; W.key.color.set(0x9fb4ff); W.key.intensity = 1.0;
      W.caveLight.intensity = 6; sky.top.value.set(0x0e1630); sky.bot.value.set(0x34456a); sky.stars.value = 0;
      scene.fog = new THREE.FogExp2(0x3a4868, 0.025); return 1.35; },
    predawn: () => { W.hemi.color.set(0x8aa6e0); W.hemi.groundColor.set(0x3a4058); W.hemi.intensity = 0.9; W.key.color.set(0xffb0a0); W.key.intensity = 0.9;
      sky.top.value.set(0x162447); sky.bot.value.set(0xc98aa0); sky.stars.value = 0.7; sky.sunAmt.value = 0.2; sky.sunCol.value.set(0xffa070);
      scene.fog = new THREE.FogExp2(0x9aa6c8, 0.006); return 1.15; },
    dawn: () => { W.hemi.color.set(0x9cc0ff); W.hemi.groundColor.set(0x7a5a3a); W.hemi.intensity = 0.8; W.key.color.set(0xffc890); W.key.intensity = 3.4;
      sky.top.value.set(0x4a78c0); sky.bot.value.set(0xffc58a); sky.stars.value = 0; sky.sunAmt.value = 1; sky.sunCol.value.set(0xffd0a0);
      scene.fog = new THREE.FogExp2(0xf0c8a8, 0.004); return 1.0; },
    void: () => { W.hemi.color.set(0x6a8fd0); W.hemi.groundColor.set(0x0a1020); W.hemi.intensity = 0.6; W.key.intensity = 1.0; W.key.color.set(0xcfe6ff);
      sky.top.value.set(0x070d1e); sky.bot.value.set(0x13234a); sky.stars.value = 0.4; W.macroLight.intensity = 40; return 1.1; },
  };
  W.skyU.sunAmt.value = 0; W.skyU.sun.value.set(1, 0.08, -0.3);
  return P[name]();
}
function keyDir(x, y, z, fx = 0, fz = 0) { W.key.position.set(fx + x, y, fz + z); W.key.target.position.set(fx, 0, fz); }

// ---------- камера (CAM: фокус, відстань, кут, висота, крен) ----------
function cam(c, t) {
  const yaw = (c.yaw || 0) * Math.PI / 180 + Math.sin(t * 0.5) * 0.012;
  const dist = c.dist * (1 + Math.sin(t * 0.37) * 0.012);
  const f = c.f;
  const hgt = Math.max(c.h ?? 0, 0); // НІКОЛИ знизу вгору (§0.11)
  camera.position.set(f[0] + Math.sin(yaw) * dist, f[1] + hgt, f[2] + Math.cos(yaw) * dist);
  if (shake) camera.position.add(new THREE.Vector3(Math.sin(t * 61) * shake, Math.sin(t * 47) * shake, 0));
  camera.lookAt(f[0], f[1], f[2]);
  camera.rotateZ(((c.roll || 0) + Math.sin(t * 0.6) * 0.4) * Math.PI / 180);
  camera.fov = c.fov || 50; camera.updateProjectionMatrix();
}

// ---------- персонаж: стан + автокліп + дихання ----------
function put(card, pos, st, t, o = {}) {
  card.root.visible = true; card.root.position.set(...pos);
  const blinkPer = o.blinkPer || 3.3, ph = (t + (o.blinkOff || 0)) % blinkPer;
  const s = { ...st }; if (ph < 0.08 && !s.noBlink) s.blink = true; delete s.noBlink;
  if (s.talk) { s.mouth = Math.abs(Math.sin(t * 13)) * 0.8 > 0.35 ? 0.6 : 0.1; delete s.talk; }
  card.set(s, !!o.hi);
  const br = 1 + Math.sin(t * Math.PI * 2 / 3.2 + (o.blinkOff || 0)) * 0.012;
  const sq = o.sq || 1;
  card.face(camera, br * sq, 1 / Math.sqrt(sq));
  if (o.rz) card.mesh.rotation.z = o.rz;
  card.ao.visible = o.ao !== false;
  return card;
}
const LIN = { light: 'right' };

// ---------- сніг/вітер ----------
function storm(cx, cz, amt = 1, { wind = 9, r = 14, fall = 1.4, y0 = 0, streaks = true } = {}) {
  ctx.snow = { cx, cz, amt, wind, r, fall, y0 };
  if (streaks) { W.streakG.visible = true; ctx.streakC = [cx, cz, amt, wind]; }
}
function updateStreaks(t) {
  if (!ctx.streakC) return; const [cx, cz, amt, wind] = ctx.streakC;
  W.streaks.forEach((m, i) => { const R = 12, ph = ((t * wind * 0.25 * (0.7 + hash(i) * 0.6) + hash(i, 1)) % 1);
    m.position.set(cx - R + ph * 2 * R, 0.3 + hash(i, 2) * 5, cz + (hash(i, 3) - 0.5) * 2 * R); m.lookAt(camera.position); m.material.opacity = 0.35 * amt * Math.sin(ph * Math.PI); });
}
function windowView(t, wind = 1, light = 0) {
  const c = W.winViewCanvas.getContext('2d'), w = 256, h = 192;
  c.fillStyle = light ? '#3a4f78' : '#16223d'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#dfe8f5'; c.beginPath(); c.moveTo(0, h * 0.75); c.quadraticCurveTo(w * 0.4, h * 0.62, w, h * 0.78); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i++) { const x = ((hash(i) * w + t * 60 * wind * (0.5 + hash(i, 1))) % w), y = ((hash(i, 2) * h + t * 30 * (0.5 + hash(i, 3))) % h);
    c.globalAlpha = 0.7; c.fillRect(x, y, 2 + wind * 6, 2); }
  c.globalAlpha = 1; W.winView.needsUpdate = true;
}

// ---------- плани ----------
// кожен план: [початок, кінець, перехід-входу, функція(t, lt) → експозиція]
const SH = [];
const shot = (a, b, tr, fn) => SH.push({ a, b, tr, fn });

const LP = [0.6, 0, -2.1];      // Ліна за столом
const HOLE = [1.6, 0, -0.5];     // під дірою в даху
const CV = CAVE;                  // печера
const caveIn = (x, y, z = 1.0) => [CV.x + x, y, CV.z + z];

// 1. Гачок: надкрупно, Ліна ховає сірник під шапку (розвалена станція, буря)
shot(0, S(2) - 0.15, null, (t, lt) => {
  const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 1.6, -0.5);
  storm(1.6, -0.5, 0.5, { r: 3, wind: 3, fall: 1.5 });
  const tk = wt(1, 'сірник');
  const st = beats(lt, [[0, { expr: 'determined', look: [0.6, 0.3], arms: 'tuck', item: 'match', noMatch: true, cold: 0.3, frost: 0.4 }],
    [tk - 0.35, { look: [0, 0] }], [tk, { arms: 'down', item: null, noMatch: false, expr: 'determined' }]]);
  put(lina, HOLE, { ...LIN, ...st }, t, { hi: true });
  ctx.breath = { amt: 1, x: HOLE[0], y: 1.15, z: HOLE[2] + 0.1, dx: 0.3 };
  cam({ f: [1.6, keys(lt, [[0, 1.62], [2.6, 1.52]]), -0.5], dist: keys(lt, [[0, 1.5], [3, 1.15]]), yaw: keys(lt, [[0, -8], [3, 4]]), h: 0.05, fov: 45 }, t);
  return e;
});
// 2. Відліт масштабу: крізь діру в даху → станція → пустеля на 300 км
shot(S(2) - 0.15, S(3) - 0.2, null, (t, lt) => {
  const e = light('stormOut'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-20, 30, 10);
  storm(keys(lt, [[0, 1.6], [3, 0]]), 0, 1, { r: keys(lt, [[0, 4], [3.2, 40]]), wind: 10 });
  put(lina, HOLE, { ...LIN, expr: 'cold', arms: 'hug', cold: 0.3 }, t);
  const u = easeOut(seg(lt, 0.0, 3.6)); scene.fog.density = lerp(0.04, 0.012, u);
  cam({ f: [lerp(1.6, 0, u), lerp(1.5, 0, u), lerp(-0.5, 0, u)], dist: lerp(1.6, 10, u), yaw: lerp(0, 35, u), h: lerp(1.5, 34, u), fov: 50 }, t);
  return e * lerp(1, 1.15, u);
});
// 3. Годину тому: тепло, світло, кава (наплив часу)
shot(S(3) - 0.2, S(4) + 0.8, { type: 'dissolve', dur: 0.5 }, (t, lt) => {
  const e = light('warm'); keyDir(-6, 12, 4); windowView(t, 0.3);
  ctx.steam = { amt: 0.5, x: 0.1, y: 0.95, z: -1.35 }; ctx.dust = { amt: 0.6, x: 0.6, z: -1.2 };
  const st = beats(lt, [[0, { expr: 'smile', look: [0, -1], arms: 'hold', item: 'book' }], [2.0, { look: [-0.6, -0.2] }], [2.2, { expr: 'laugh' }], [3.6, { expr: 'smile', look: [0, 0] }]]);
  put(lina, LP, { ...LIN, ...st }, t, { blinkOff: 1 });
  put(dog, [1.5, 0, -0.7], { light: 'right', blink: true, ears: 'down', tilt: 8, noBlink: true }, t);
  W.lampG.rotation.z = Math.sin(t * 0.8) * 0.02;
  cam({ f: [0.5, keys(lt, [[0, 1.3], [5, 1.25]]), -1.2], dist: keys(lt, [[0, 3.9], [6, 2.6]]), yaw: keys(lt, [[0, -14], [6, -4]]), h: 0.25, roll: 1.5 }, t);
  return e;
});
// 4. Вітер зриває дах (всередині)
const tRoof = () => wt(4, 'зірвав');
shot(S(4) + 0.8, tRoof() + 0.9, null, (t, lt) => {
  const e = light('warm'); keyDir(-6, 12, 4); const tr = tRoof();
  const wind = keys(t, [[S(4), 0.5], [tr, 3]]); windowView(t, wind);
  W.lampG.rotation.z = Math.sin(t * 5) * 0.08 * wind; W.curtain.rotation.x = Math.sin(t * 9) * 0.15 * wind;
  ctx.steam = { amt: 0.5, x: 0.1, y: 0.95, z: -1.35 };
  const st = beats(t, [[0, { expr: 'calm', look: [0.5, 0], arms: 'hold', item: 'book' }], [tr - 0.55, { look: [0.3, 1] }], [tr - 0.35, { expr: 'surprise' }], [tr + 0.15, { expr: 'shock' }]]);
  put(lina, LP, { ...LIN, ...st }, t, { sq: 1 + 0.06 * Math.sin(clamp((t - tr + 0.3) * 8) * Math.PI) });
  put(dog, [1.5, 0, -0.7], { light: 'right', look: [0.5, 1], ears: t > tr - 0.4 ? 'up' : 'down', expr: t > tr ? 'bark' : null }, t);
  const u = seg(t, tr, tr + 0.9);
  if (t > tr) { W.roofR.position.y = ST.h + 0.08 + easeOut(u) * 6; W.roofR.rotation.z = -u * 1.2; W.roofR.position.x = ST.w / 4 + u * 4; W.ceilR.visible = false;
    storm(1.5, -0.5, u, { r: 4, wind: 6 }); W.lamp.color.set(0xffb86b); }
  cam({ f: [0.5, 1.4 + ease(seg(t, tr - 0.5, tr + 0.6)) * 0.9, -1.4], dist: keys(t, [[S(4) + 0.8, 2.6], [tr, 2.3], [tr + 0.9, 3.0]]), yaw: -6, h: 0.3 + ease(seg(t, tr - 0.5, tr + 0.6)) * 1.2, roll: -2 }, t);
  return e;
});
// 4b. Зовні: дах летить, «як кришка з консерви»
shot(tRoof() + 0.9, S(5) - 0.1, null, (t, lt) => {
  const e = light('stormOut'); keyDir(-20, 30, 10); storm(2, 2, 1, { r: 18, wind: 12 });
  for (const m of W.winOut) m.material.emissiveIntensity = 2; W.winGlow.intensity = 6; W.ceilR.visible = false;
  const u = seg(t, tRoof(), tRoof() + 4);
  W.roofR.position.set(ST.w / 4 + 0.15 + u * 22, ST.h + 0.08 + Math.sin(u * 2.4) * 7, u * 6); W.roofR.rotation.set(u * 3, u * 2, -u * 5);
  cam({ f: [3, 2.5, 0], dist: 16, yaw: keys(lt, [[0, -30], [2.5, -18]]), h: 3, roll: 3 }, t);
  return e;
});
// 5. Генератор вибухнув (спалах, падіння-гег)
const tBoom = () => wt(5, 'вибухнув') + 0.1;
shot(S(5) - 0.1, S(6) - 0.15, { type: 'cut' }, (t, lt) => {
  const tb = tBoom(); const e = light(t < tb ? 'warm' : 'stormIn');
  W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 1.6, -0.5); storm(1.5, -0.5, 0.6, { r: 4, wind: 5 }); windowView(t, 3);
  if (t < tb) { W.lamp.intensity = 70 * (0.6 + 0.4 * Math.sin(t * 40)); W.genLight.material.color.set(0xff3322); }
  else W.lamp.intensity = 0;
  const bu = seg(t, tb, tb + 1.3); W.boom.intensity = t > tb ? 260 * Math.pow(1 - bu, 2) : 0;
  ctx.sparks = { amt: 1, t0: tb, x: -3.2, y: 1.0, z: 1.5 }; ctx.smokeLocal = true;
  ctx.smoke = { amt: t > tb ? 0.6 : 0, t0: tb - 3, x: -3.2, y: 0.8, z: 1.5, h: 3, drift: 0.3 };
  ctx.fire = { amt: t > tb ? 0.4 * (1 - bu * 0.6) : 0, x: -3.2, y: 0.75, z: 1.6, scale: 0.6 }; W.fire.position.set(-3.1, 1.2, 1.6); W.fire.intensity = t > tb ? 25 : 0;
  shake = t > tb ? 0.04 * (1 - bu) : 0;
  const fall = ease(seg(t, tb + 0.05, tb + 0.35));
  const st = beats(t, [[0, { expr: 'fear', look: [-1, 0], arms: 'down' }], [tb + 0.05, { expr: 'shock', arms: 'out' }], [tb + 0.7, { expr: 'shock', look: [-1, -0.3] }]]);
  put(lina, [lerp(0.4, 0.9, fall), 0, -0.6], { light: 'left', ...st, cold: 0.2 }, t, { rz: -1.35 * fall, ao: fall < 0.5, sq: 1 - 0.1 * Math.sin(seg(t, tb + 0.3, tb + 0.55) * Math.PI) });
  cam({ f: [-1.3, 1.0, 0.6], dist: keys(t, [[S(5) - 0.1, 4.4], [tb, 3.8], [tb + 1.5, 4.2]]), yaw: 32, h: 0.6, roll: -2 }, t);
  return e;
});
// 6. Термометр за вікном: мінус сорок (табло крутить цифри)
shot(S(6) - 0.15, S(7) - 0.2, null, (t, lt) => {
  const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 1.6, -0.5); storm(-1.3, -1.8, 0.5, { r: 3, wind: 4 });
  const t40 = wt(6, 'мінус'); const v = Math.round(lerp(-31, -40, ease(seg(t, t40 - 0.8, t40 + 0.3))));
  W.board.set(`−${Math.abs(v)}°`, t > t40); W.panelMat.color.set(0xdfe6f5);
  cam({ f: [-1.3, 1.95, -2.4], dist: keys(lt, [[0, 1.5], [2.4, 1.15]]), yaw: keys(lt, [[0, 10], [2.4, 3]]), h: 0.05, fov: 45 }, t);
  return e;
});
// 7. Літак не злетить: рація
shot(S(7) - 0.2, S(8) - 0.1, null, (t, lt) => {
  const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 1.6, -0.5); storm(0.6, -1.5, 0.5, { r: 4, wind: 4 });
  W.panelMat.color.set(0xdfe6f5);
  const t3 = wt(7, 'три');
  W.radioScreen.set(t < wt(7, 'злетить') ? 'РЕЙС 114' : 'СКАСОВАНО', t < t3 ? 'БУРЯ' : 'ДО ВИЛЬОТУ 72:00', t < t3 ? '#ffcf4a' : '#ff5a4a');
  W.radio.children[0].material.emissive?.set(0x000000);
  const st = beats(t, [[0, { expr: 'calm', look: [-0.5, -0.6], arms: 'reach' }], [wt(7, 'злетить') - 0.2, { look: [-0.5, -0.8] }], [wt(7, 'злетить'), { expr: 'fear' }], [t3 + 0.2, { look: [0, 0], expr: 'sad' }]]);
  put(lina, [0.4, 0, -2.15], { light: 'left', ...st, cold: 0.35 }, t);
  ctx.breath = { amt: 1, x: 0.4, y: 1.2, z: -2.05, dx: -0.3 };
  cam({ f: [0.1, 1.12, -1.75], dist: keys(lt, [[0, 1.6], [4.5, 1.25]]), yaw: keys(lt, [[0, -12], [4.5, -4]]), h: 0.15, roll: 1.5 }, t);
  return e;
});
// 8. Перерахунок: три доби / мінус сорок / один сірник / пес Бублик (Шторм, біти на слова)
{
  const b1 = S(8) - 0.1, b2 = wt(8, 'мінус') - 0.08, b3 = wt(8, 'один') - 0.08, b4 = wt(8, 'пес') - 0.25, b5 = S(9) - 3.3;
  shot(b1, b2, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4);
    W.radioScreen.set('ДО ВИЛЬОТУ', '72:00', '#ff5a4a');
    cam({ f: [0.05, 0.96, -1.5], dist: keys(lt, [[0, 0.75], [1.2, 0.6]]), yaw: 0, h: 0.05, fov: 45 }, t); return e; });
  shot(b2, b3, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4); W.board.set('−40°', true); W.panelMat.color.set(0xdfe6f5);
    cam({ f: [-1.3, 1.95, -2.4], dist: keys(lt, [[0, 1.05], [1, 0.9]]), yaw: -6, h: 0.05, fov: 45, roll: -2 }, t); return e; });
  shot(b3, b4, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 1.6, -0.5); storm(1.6, -0.5, 0.5, { r: 3, wind: 3 });
    put(lina, HOLE, { ...LIN, expr: 'sly', look: [0.7, 0.6], arms: 'tuck', cold: 0.3, frost: 0.4 }, t, { hi: true });
    cam({ f: [1.7, 1.62, -0.5], dist: keys(lt, [[0, 1.15], [1, 0.95]]), yaw: 10, h: 0.02, fov: 45 }, t); return e * 1.15; });
  shot(b4, b5, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 3, 0.6); storm(3, 0.6, 0.4, { r: 3, wind: 3 });
    const tn = wt(8, 'Бублик'); const pop = easeOut(seg(t, tn - 0.15, tn + 0.15));
    put(dog, [3.1, 0.62 - 0.9 * (1 - pop), 0.9], { light: 'left', ears: pop > 0.8 ? 'up' : 'down', tilt: t > tn + 0.5 ? 14 : 0, look: [-0.5, 0], expr: t > tn + 0.9 ? 'happy' : null }, t, { sq: 1 + 0.08 * Math.sin(seg(t, tn + 0.1, tn + 0.4) * Math.PI), ao: false });
    cam({ f: [3.1, 1.35, 0.9], dist: keys(lt, [[0, 1.9], [1.8, 1.6]]), yaw: -18, h: 0.1, roll: 2 }, t); return e; });
  // 9. Титр інеєм на шибці (після гачка, ≤ 3 с, у світі; §0.9)
  shot(b5, S(9) - 0.1, { type: 'dissolve', dur: 0.4 }, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4); windowView(t, 3);
    W.title.mesh.visible = true; W.title.set(Math.round(ease(seg(lt, 0.3, 1.8)) * 20) / 20);
    cam({ f: [2.2, 1.7, -2.4], dist: keys(lt, [[0, 1.6], [3.3, 1.25]]), yaw: 0, h: 0.02, fov: 45 }, t); return e; });
}
// 10. Перша думка — врятувати станцію: ковдра на вікно, дроти, «рік моїх записів»
{
  const a = S(9) - 0.1, b = wt(10, 'тягне') - 0.2, c = wt(10, 'каже') - 0.1, d = S(11) - 0.05;
  shot(a, b, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4); windowView(t, 3); storm(2, -1.5, 0.6, { r: 3, wind: 5 });
    W.panelMat.color.set(0xe6ebf5);
    const walk = ease(seg(lt, 0.2, 2.2)); const ph = lt * 3.5;
    const patched = t > wt(10, 'ковдрами');
    W.blanketPatch.visible = patched;
    const st = beats(t, [[0, { expr: 'determined', look: [0.7, 0], arms: 'hold', item: 'blanket' }], [wt(10, 'ковдрами'), { arms: 'up', item: null, look: [0.5, 0.4] }], [wt(10, 'ковдрами') + 0.6, { expr: 'smile', look: [-0.4, 0] }]]);
    const bob = walk > 0 && walk < 1 ? Math.abs(Math.sin(ph * Math.PI)) * 0.04 : 0;
    put(lina, [lerp(0.6, 1.9, walk), bob, lerp(-0.6, -1.9, walk)], { light: 'left', ...st, cold: 0.35 }, t, { rz: walk > 0 && walk < 1 ? Math.sin(ph * Math.PI) * 0.1 : 0 });
    cam({ f: [lerp(0.8, 1.8, walk), 1.2, lerp(-0.8, -1.7, walk)], dist: 3.0, yaw: keys(lt, [[0, -25], [3, -10]]), h: 0.4, roll: 1.5 }, t); return e; });
  shot(b, c, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4); W.blanketPatch.visible = true; W.panelMat.color.set(0xe6ebf5);
    const tz = wt(10, 'генератора');
    ctx.sparks = { amt: 0.15, t0: tz, x: -2.8, y: 0.6, z: 1.6 };
    put(lina, [-2.1, 0, 1.0], { light: 'right', expr: 'determined', look: [-0.8, -0.5], arms: 'reach', cold: 0.4 }, t, { sq: t > tz && t < tz + 0.25 ? 0.93 : 1 });
    cam({ f: [-2.7, 0.95, 1.1], dist: keys(lt, [[0, 2.5], [2, 2.1]]), yaw: 88, h: 0.45, roll: -2 }, t); return e * 1.2; });
  shot(c, d, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 0.6, -1.0); W.blanketPatch.visible = true; W.panelMat.color.set(0xe6ebf5);
    storm(0.6, -1.0, 0.4, { r: 3, wind: 4 });
    const q = wt(10, 'Я'); const talking = t > q && t < E(10);
    put(lina, [0.6, 0, -1.0], { light: 'left', expr: 'determined', look: [0, 0], arms: 'hold', item: 'books', cold: 0.4, talk: talking }, t, { hi: true });
    ctx.breath = { amt: 1, x: 0.6, y: 1.2, z: -0.9, dx: 0.2 };
    cam({ f: [0.6, 1.25, -1.0], dist: keys(lt, [[0, 1.6], [5, 1.2]]), yaw: keys(lt, [[0, 8], [5, 2]]), h: 0.05, fov: 45 }, t); return e; });
}
// 11. Металева коробка краде тепло: іній росте, стрілки тепла йдуть у стіни
shot(S(11) - 0.05, S(12) - 0.2, { type: 'cut' }, (t, lt) => {
  const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4); W.blanketPatch.visible = true; storm(0, -0.5, 0.5, { r: 5, wind: 4 });
  const fr = ease(seg(lt, 0, 5)); W.panelMat.color.setRGB(lerp(0.9, 0.78, fr), lerp(0.92, 0.86, fr), lerp(0.96, 1.0, fr));
  ctx.dust = { amt: fr, x: 0, z: -0.5 };
  put(lina, [0.6, 0, -0.6], { light: 'left', expr: 'cold', arms: 'hug', item: null, cold: 0.5, frost: fr }, t);
  ctx.breath = { amt: 1, x: 0.6, y: 1.2, z: -0.5, dx: 0.2 };
  const ta = wt(11, 'метал');
  arrows.slice(0, 6).forEach((m, i) => { const ph = ((t - ta) * 0.6 + i / 6) % 1; m.visible = t > ta;
    m.material.map = arrowRedTex.tex; const ang = i < 3 ? Math.PI : 0; const x0 = i < 3 ? -0.2 : 1.4;
    m.position.set(lerp(x0, i < 3 ? -3.8 : 3.8, ph), 0.8 + (i % 3) * 0.6, -0.5 + (i % 2) * 0.4); m.rotation.set(0, 0, ang); m.material.opacity = Math.sin(ph * Math.PI); m.lookAt(camera.position); m.rotateZ(ang); });
  cam({ f: [0.3, 0.9, -0.6], dist: keys(lt, [[0, 6.2], [6, 5.4]]), yaw: keys(lt, [[0, 12], [6, 0]]), h: 2.4, roll: 0 }, t);
  return e;
});
// 12. Температура тіла падає (Шторм)
shot(S(12) - 0.2, S(13) - 0.05, null, (t, lt) => {
  const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 0.6, -0.6); W.blanketPatch.visible = true; W.panelMat.color.set(0xc8dcff);
  storm(0.6, -0.6, 0.5, { r: 3, wind: 5 });
  const v = t < wt(12, 'Тридцять', 1) ? '36.6°' : t < wt(12, 'Тридцять', 2) ? '36.0°' : '35.8°';
  tempCard.mesh.visible = true; tempCard.set(v, t > wt(12, 'Тридцять', 2)); tempCard.mesh.position.set(1.15, 1.45, -0.5); tempCard.mesh.lookAt(camera.position);
  const shiver = Math.sin(t * 50) * 0.015;
  put(lina, [0.6 + shiver, 0, -0.6], { light: 'left', expr: 'cold', arms: 'hug', cold: 0.6, frost: 1, armWob: Math.round(Math.sin(t * 40)) * 0.06 }, t, { hi: true });
  ctx.breath = { amt: 1, x: 0.6, y: 1.2, z: -0.5, dx: 0.2 };
  cam({ f: [0.85, 1.32, -0.6], dist: keys(lt, [[0, 1.5], [3.3, 1.2]]), yaw: keys(lt, [[0, 6], [3.3, 12]]), h: 0.04, fov: 45, roll: -1.5 }, t);
  return e;
});
// 13. Пальці не слухаються; Бублик шкребе… не двері. Сніг.
{
  const a = S(13) - 0.05, b = wt(13, 'Бублик') - 0.2;
  shot(a, b, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 0.6, -0.6); W.panelMat.color.set(0xc8dcff);
    put(lina, [0.6, 0, -0.6], { light: 'left', expr: 'fear', look: [0.2, -1], arms: 'hold', cold: 0.7, frost: 1, armWob: Math.round(Math.sin(t * 30)) * 0.08 }, t, { hi: true });
    cam({ f: [0.6, 0.95, -0.6], dist: keys(lt, [[0, 1.3], [1.5, 1.1]]), yaw: -8, h: 0.2, fov: 45 }, t); return e; });
  shot(b, S(14) - 0.1, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 2, -1.2); W.panelMat.color.set(0xc8dcff); W.blanketPatch.visible = true;
    W.inDrift.visible = true; storm(2, -1.2, 0.5, { r: 3, wind: 4 });
    const td = wt(13, 'двері'), ts = wt(13, 'Сніг');
    ctx.dig = { amt: 1, x: 2.1, y: 0.25, z: -1.1, dir: -1 };
    put(dog, [2.1, 0, -1.0], { light: 'left', pose: 'dig', phase: t, ears: 'up', look: [0, -1] }, t, { sq: 1 + Math.sin(t * 24) * 0.03 });
    put(lina, [0.4, 0, -0.4], { light: 'left', expr: t > ts ? 'surprise' : 'cold', look: [1, -0.5], arms: 'hug', cold: 0.7, frost: 1 }, t);
    cam({ f: keys(t, [[b, [1.2, 0.9, -0.8]], [td, [1.2, 0.9, -0.8]], [ts, [2.1, 0.45, -1.1]]]), dist: keys(t, [[b, 3.4], [ts, 1.7]]), yaw: keys(t, [[b, 10], [ts, 18]]), h: keys(t, [[b, 0.6], [ts, 0.9]]), roll: 1.5 }, t); return e; });
}
// 14. Питання-шарнір (мідпойнт): то як вижити?
shot(S(14) - 0.1, S(15) - 0.1, null, (t, lt) => {
  const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 0.5, -0.5); W.panelMat.color.set(0xc8dcff); W.inDrift.visible = true; W.blanketPatch.visible = true;
  storm(0.5, -0.5, 0.5, { r: 3, wind: 4 });
  const st = beats(lt, [[0, { expr: 'sad', look: [0.8, -0.4], arms: 'hug' }], [1.3, { look: [-0.6, 0.3] }], [2.0, { look: [0, 0], expr: 'fear' }]]);
  put(lina, [0.4, 0, -0.4], { light: 'left', ...st, cold: 0.7, frost: 1 }, t);
  ctx.breath = { amt: 1, x: 0.4, y: 1.2, z: -0.3, dx: 0.2 };
  cam({ f: [0.4, 1.25, -0.4], dist: 2.2, yaw: keys(lt, [[0, -20], [4, 15]]), h: 0.15, roll: keys(lt, [[0, -2], [4, 2]]) }, t);
  return e;
});
// 15. «Ну, відповідь — під ногами»: камера піднімається й дивиться вниз на сніг
shot(S(15) - 0.1, S(16) - 0.25, null, (t, lt) => {
  const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 2, -1.2); W.panelMat.color.set(0xc8dcff); W.inDrift.visible = true; storm(2, -1.2, 0.6, { r: 3, wind: 3 });
  put(dog, [2.6, 0, -0.9], { light: 'left', look: [-0.6, -0.6], ears: 'up', expr: 'happy' }, t);
  cam({ f: [2.2, 0.3, -1.3], dist: keys(lt, [[0, 2.4], [2, 1.6]]), yaw: 5, h: keys(lt, [[0, 0.8], [2, 1.5]]), fov: 48 }, t);
  return e;
});
// 16. Розбірка: сніжинки, 90 % повітря, найкраща ковдра (подорож камери)
shot(S(16) - 0.25, S(17) - 0.15, { type: 'whiteout', dur: 0.5 }, (t, lt) => {
  const e = light('void'); W.macro.visible = true;
  W.flakes.forEach((m, i) => { m.rotation.z = hash(i, 3) * 3 + t * 0.15 * (i % 2 ? 1 : -1); m.rotation.y = Math.sin(t * 0.4 + i) * 0.4; });
  ctx.air = ease(seg(t, wt(16, 'повітря') - 0.3, wt(16, 'повітря') + 0.6));
  tags.air90.mesh.visible = t > wt(16, "дев'яносто") - 0.1; tags.air90.set(); tags.air90.mesh.position.set(0, 3.9, -258.5); tags.air90.mesh.lookAt(camera.position);
  tags.blanket.mesh.visible = t > wt(16, 'ковдра') - 0.1; tags.blanket.set(); tags.blanket.mesh.position.set(0.8, 0.2, -257.8); tags.blanket.mesh.lookAt(camera.position);
  cam({ f: keys(lt, [[0, [-1.5, 1.6, -260]], [3.2, [0, 2.6, -260]], [6.5, [0.6, 0.8, -259]]]), dist: keys(lt, [[0, 2.2], [3.2, 4.6], [6.5, 3.4]]), yaw: keys(lt, [[0, -25], [6.5, 20]]), h: 0.3, roll: keys(lt, [[0, -4], [6.5, 3]]) }, t);
  return e;
});
// 17. Розріз: за метром снігу −40 → −2
shot(S(17) - 0.15, S(18) - 0.4, { type: 'dissolve', dur: 0.4 }, (t, lt) => {
  const e = light('cave'); keyDir(-14, 22, 18, CV.x, CV.z); W.dome.visible = false; W.cutG.visible = true; W.entrance.visible = false; W.vent.visible = true;
  storm(CV.x, CV.z + 3, 0.5, { r: 14, wind: 9 });
  const t40 = wt(17, 'мінус'), t2 = wt(17, 'мінус', 1), tm = wt(17, 'метром');
  const P = (tag, on, x, y, z) => { tag.mesh.visible = t > on; tag.set(); tag.mesh.position.set(CV.x + x, y, CV.z + z); tag.mesh.lookAt(camera.position); const s = easeOut(seg(t, on, on + 0.25)); tag.mesh.scale.setScalar(0.6 + 0.4 * s); };
  P(tags.m1, tm - 0.1, 0.75, 3.85, 2.2); P(tags.out40, t40 - 0.1, -4.4, 4.6, 2.4); P(tags.in2, t2 - 0.1, -1.4, 2.45, 2.2);
  cam({ f: [CV.x - 0.5, 2.2, CV.z + 1.9], dist: keys(lt, [[0, 13], [5, 10.5]]), yaw: keys(lt, [[0, -8], [5, 4]]), h: 1.2 }, t);
  return e;
});
// 18. Ліна кидає станцію і копає (рішення → вихід у бурю → копання)
{
  const a = S(18) - 0.4, b = wt(18, 'І') - 0.1, c = S(18) + 4.2, d = S(19) - 0.2;
  shot(a, b, null, (t, lt) => { const e = light('stormIn'); W.roofR.visible = false; W.ceilR.visible = false; keyDir(-6, 12, 4, 0.5, -0.5); W.panelMat.color.set(0xc8dcff); storm(0.5, -0.5, 0.5, { r: 3, wind: 4 });
    const st = beats(t, [[0, { expr: 'sad', look: [0.6, 0.3], arms: 'hug' }], [S(18) + 0.05, { look: [0, 0] }], [S(18) + 0.25, { expr: 'determined', arms: 'hold', item: 'books' }]]);
    put(lina, [0.4, 0, -0.4], { light: 'left', ...st, cold: 0.6, frost: 1 }, t, { hi: true, sq: 1 + 0.05 * Math.sin(seg(t, S(18) + 0.1, S(18) + 0.45) * Math.PI) });
    cam({ f: [0.4, 1.3, -0.4], dist: keys(lt, [[0, 1.4], [2.2, 1.05]]), yaw: 0, h: 0.03, fov: 45 }, t); return e; });
  shot(b, c, null, (t, lt) => { const e = light('stormOut'); keyDir(-20, 30, 10); storm(5, 4, 1, { r: 18, wind: 11 }); W.roofR.visible = false;
    const walk = seg(lt, 0, 3.2); const ph = lt * 3.2;
    put(lina, [lerp(1.4, 6.5, walk), Math.abs(Math.sin(ph * Math.PI)) * 0.04, lerp(3.4, 4.2, walk)], { light: 'left', expr: 'determined', arms: 'hold', item: 'books', cold: 0.6, frost: 1, look: [1, 0] }, t, { rz: Math.sin(ph * Math.PI) * 0.08 - 0.08 });
    put(dog, [lerp(0.6, 5.6, seg(lt, 0.3, 3.4)), 0, lerp(3.6, 4.6, walk)], { light: 'left', pose: 'run', phase: lt * 3.4 }, t);
    cam({ f: [lerp(1.6, 6.0, walk), 1.1, 4], dist: 7.5, yaw: keys(lt, [[0, -10], [3.4, 15]]), h: 1.2, roll: 3 }, t); return e; });
  shot(c, d, { type: 'whiteout', dur: 0.35 }, (t, lt) => { const e = light('stormOut'); keyDir(-20, 30, 10, CV.x, CV.z); storm(CV.x, CV.z, 1, { r: 16, wind: 11 });
    W.dome.visible = true; W.entrance.scale.set(0.55, 0.8, 1).multiplyScalar(0.3 + 0.7 * ease(seg(lt, 0, 3)));
    ctx.dig = { amt: 1, x: CV.x + 5.0, y: 0.5, z: CV.z + 1.0, dir: 1 };
    put(lina, [CV.x + 5.6, 0, CV.z + 1.4], { light: 'left', expr: 'determined', arms: Math.sin(t * 7) > 0 ? 'dig' : 'reach', cold: 0.6, frost: 1, look: [-1, -0.5] }, t, { sq: 1 + Math.sin(t * 14) * 0.03 });
    put(dog, [CV.x + 6.4, 0, CV.z + 0.6], { light: 'left', pose: 'dig', phase: t, ears: 'up' }, t);
    cam({ f: [CV.x + 5.6, 1.0, CV.z + 1.2], dist: keys(lt, [[0, 4.2], [3.6, 3.4]]), yaw: keys(lt, [[0, 40], [3.6, 25]]), h: 0.8, roll: -2 }, t); return e; });
}
// 19–20. Розріз печери: вхід нижче лежанки, холод стікає вниз; віддушина
shot(S(19) - 0.2, S(21) - 0.3, { type: 'cut' }, (t, lt) => {
  const e = light('cave'); keyDir(-14, 22, 18, CV.x, CV.z); W.dome.visible = false; W.cutG.visible = true; W.entrance.visible = false;
  storm(CV.x, CV.z + 3, 0.7, { r: 14, wind: 9 }); W.caveWarm.intensity = 3;
  const tv = wt(20, 'дірка'); W.vent.visible = true; W.vent.position.y = lerp(1.6, 3.6, easeOut(seg(t, tv - 0.3, tv + 0.2)));
  put(lina, caveIn(-1.6, 1.52 - 0.25), { light: 'right', pose: 'sit', expr: 'calm', look: t > tv - 0.4 ? [0.6, 1] : [1, -0.5], arms: t > tv - 0.4 && t < tv + 0.6 ? 'up' : 'hug', cold: 0.5, frost: 0.6 }, t);
  put(dog, caveIn(-0.6, 1.52), { light: 'right', look: [-1, 0], ears: 'down' }, t);
  const tc = wt(19, 'холодне');
  arrows.forEach((m, i) => { if (i > 5) return; m.material.map = arrowTex.tex; const ph = ((t - tc) * 0.45 + i / 6) % 1; m.visible = t > tc;
    const P0 = [-0.2, 1.9], P1 = [1.6, 0.9], P2 = [5.0, 0.5]; const u = ph * 2; const [x, y] = u < 1 ? [lerp(P0[0], P1[0], u), lerp(P0[1], P1[1], u)] : [lerp(P1[0], P2[0], u - 1), lerp(P1[1], P2[1], u - 1)];
    m.position.set(CV.x + x, y, CV.z + 2.05); m.rotation.set(0, 0, u < 1 ? -0.5 : -0.1); m.material.opacity = Math.sin(ph * Math.PI); m.scale.setScalar(0.8); });
  const P = (tag, on, x, y) => { tag.mesh.visible = t > on; tag.set(); tag.mesh.position.set(CV.x + x, y, CV.z + 2.2); tag.mesh.lookAt(camera.position); };
  P(tags.cold, tc, 3.4, 1.4); P(tags.warm, wt(19, 'лежанку') - 0.2, -2.0, 3.2); P(tags.airUp, tv, 1.2, 4.9);
  cam({ f: [CV.x + 0.6, 2.2, CV.z + 1.9], dist: keys(lt, [[0, 10.5], [9, 8.6]]), yaw: keys(lt, [[0, 3], [9, -4]]), h: 0.8 }, t);
  return e;
});
// 21. Перша ніч: 35.4, вони живі (Подих)
shot(S(21) - 0.3, S(22) - 0.15, { type: 'dissolve', dur: 0.6 }, (t, lt) => {
  const e = light('cave'); keyDir(-14, 22, 18, CV.x, CV.z); W.dome.visible = false; W.cutG.visible = true; W.entrance.visible = false; W.vent.visible = true;
  storm(CV.x, CV.z + 3, 0.6, { r: 14, wind: 7 }); W.caveWarm.intensity = 4;
  const tz = wt(21, 'живі');
  const st = beats(t, [[0, { expr: 'tired', look: [0.4, -0.3] }], [wt(21, 'Тридцять') - 0.2, { look: [0, 0] }], [tz, { expr: 'smile', look: [0.6, -0.4] }], [tz + 1.2, { expr: 'closed' }]]);
  put(lina, caveIn(-1.6, 1.52 - 0.25), { light: 'right', pose: 'sit', arms: 'hug', cold: 0.5, frost: 0.6, ...st }, t);
  put(dog, caveIn(-0.75, 1.52), { light: 'right', blink: true, noBlink: true, ears: 'down', tilt: -10 }, t);
  tempCard.mesh.visible = t > wt(21, 'Тридцять') - 0.1; tempCard.set('35.4°', false); tempCard.mesh.position.set(CV.x - 1.6, 3.25, CV.z + 2.0); tempCard.mesh.lookAt(camera.position);
  ctx.breath = { amt: 0.8, x: CV.x - 1.55, y: 2.45, z: CV.z + 1.1, dx: 0.3 };
  cam({ f: [CV.x - 1.2, 2.4, CV.z + 1.2], dist: keys(lt, [[0, 4.6], [6.5, 3.5]]), yaw: keys(lt, [[0, -6], [6.5, 4]]), h: 0.2 }, t);
  return e * keys(lt, [[0, 1], [6, 0.85]]);
});
// 22. Друга ніч: Бублик вискакує в бурю і зникає
{
  const a = S(22) - 0.15, b = wt(22, 'вискакує') - 0.1, c = wt(22, 'зникає') - 0.5;
  shot(a, b, { type: 'cut' }, (t, lt) => { const e = light('cave'); keyDir(-14, 22, 18, CV.x, CV.z); W.dome.visible = false; W.cutG.visible = true; W.entrance.visible = false; W.vent.visible = true; storm(CV.x, CV.z + 3, 1, { r: 14, wind: 11 });
    const tb = wt(22, 'Бублик');
    put(dog, caveIn(-0.75, 1.52), { light: 'right', ears: t > tb - 0.5 ? 'up' : 'down', look: t > tb - 0.6 ? [1, 0] : [0, 0], tilt: t > tb ? 10 : 0 }, t, { sq: t > tb - 0.5 && t < tb - 0.2 ? 1.06 : 1, hi: true });
    put(lina, caveIn(-1.6, 1.52 - 0.25), { light: 'right', pose: 'sit', arms: 'hug', cold: 0.6, frost: 0.7, expr: t > tb ? 'tired' : 'closed', look: [0.6, 0] }, t, { hi: true });
    cam({ f: [CV.x - 0.8, 2.25, CV.z + 1.1], dist: keys(lt, [[0, 2.3], [2, 2.0]]), yaw: 8, h: 0.1 }, t); return e * 0.9; });
  shot(b, c, null, (t, lt) => { const e = light('cave'); keyDir(-14, 22, 18, CV.x, CV.z); W.dome.visible = false; W.cutG.visible = true; W.entrance.visible = false; W.vent.visible = true; storm(CV.x, CV.z + 3, 1, { r: 14, wind: 11 });
    const u = seg(lt, 0, c - b);
    const px = u < 0.25 ? lerp(-0.75, 0.6, u / 0.25) : u < 0.5 ? lerp(0.6, 2.6, (u - 0.25) / 0.25) : lerp(2.6, 7.5, (u - 0.5) / 0.5);
    const py = u < 0.25 ? lerp(1.52, 0.88, u / 0.25) : u < 0.5 ? lerp(0.88, 0.24, (u - 0.25) / 0.25) : 0.24;
    put(dog, caveIn(px, py), { light: 'right', pose: 'run', phase: lt * 4 }, t);
    put(lina, caveIn(-1.6, 1.52 - 0.25), { light: 'right', pose: 'sit', arms: 'reach', cold: 0.6, frost: 0.7, expr: 'fear', look: [1, -0.3] }, t);
    cam({ f: [CV.x + 1.2, 1.7, CV.z + 1.4], dist: 7.2, yaw: keys(lt, [[0, 0], [2, 6]]), h: 0.6, roll: -2 }, t); return e * 0.9; });
  shot(c, S(23) - 0.2, null, (t, lt) => { const e = light('stormOut'); keyDir(-20, 30, 10, CV.x, CV.z); storm(CV.x + 8, CV.z, 1.1, { r: 18, wind: 13 });
    put(dog, [CV.x + 7 + lt * 4.5, 0, CV.z + 0.8 + lt * 1.4], { light: 'left', pose: 'run', phase: lt * 4 }, t);
    cam({ f: [CV.x + 7.5, 1.0, CV.z + 1], dist: 9, yaw: 70, h: 1.5, roll: 3 }, t); return e; });
}
// 23. Ліна кличе. Відповідає тільки вітер. (Подих)
shot(S(23) - 0.2, S(24) - 0.4, null, (t, lt) => {
  const e = light('stormOut'); keyDir(-20, 30, 10, CV.x, CV.z); storm(CV.x + 5, CV.z, 1.1, { r: 16, wind: 12 });
  const tk = wt(23, 'кличе');
  const st = beats(t, [[0, { expr: 'fear', look: [1, 0], arms: 'down' }], [tk - 0.2, { expr: 'call', arms: 'call' }], [tk + 1.2, { expr: 'sad', arms: 'hug', look: [1, -0.3] }]]);
  put(lina, [CV.x + 5.7, 0, CV.z + 0.9], { light: 'left', ...st, cold: 0.7, frost: 1 }, t);
  const wide = seg(lt, 2.2, 6.5);
  cam({ f: [CV.x + 5.0, keys(lt, [[2, 1.3], [6.5, 1.6]]), CV.z + 0.8], dist: keys(lt, [[0, 3.2], [2.2, 3.4], [6.8, 11]]), yaw: keys(lt, [[0, 55], [6.8, 62]]), h: keys(lt, [[0, 0.05], [6.8, 2.8]]), roll: 0 }, t);
  return e * lerp(1, 0.9, wide);
});
// 24. Найнижча точка: перестає тремтіти, тіло здається (найдовший Подих, біт-тиша)
shot(S(24) - 0.4, S(25) - 0.15, { type: 'dissolve', dur: 0.8 }, (t, lt) => {
  const e = light('cave'); keyDir(-14, 22, 18, CV.x, CV.z); W.dome.visible = false; W.cutG.visible = true; W.entrance.visible = false; W.vent.visible = true;
  W.caveLight.intensity = keys(lt, [[0, 5], [10, 2]]); W.caveLight.color.set(0x7f9fff); storm(CV.x, CV.z + 3, 0.6, { r: 14, wind: 6 });
  const ts = wt(24, 'перестає'), tz = wt(24, 'здається');
  const shiv = t < ts + 0.6 ? Math.round(Math.sin(t * 40)) * 0.07 : 0;
  const st = beats(t, [[0, { expr: 'cold', look: [0.5, -0.5] }], [ts + 0.6, { look: [0, -0.3] }], [tz + 1.5, { expr: 'tired', look: [0, -0.6] }], [tz + 3.8, { expr: 'closed' }]]);
  put(lina, caveIn(-1.6, 1.52 - 0.25), { light: 'right', pose: 'sit', arms: 'hug', cold: 1, frost: 1.2, armWob: shiv, ...st }, t, { hi: true, sq: 1 - 0.03 * ease(seg(t, tz, tz + 3)) });
  tempCard.mesh.visible = true; tempCard.set(t < tz ? '34.6°' : '34.1°', true); tempCard.mesh.position.set(CV.x - 1.05, 3.05, CV.z + 1.4); tempCard.mesh.lookAt(camera.position);
  ctx.breath = { amt: keys(lt, [[0, 0.8], [8, 0.2]]), x: CV.x - 1.55, y: 2.45, z: CV.z + 1.1, dx: 0.3 };
  cam({ f: [CV.x - 1.45, 2.42, CV.z + 1.0], dist: keys(lt, [[0, 3.2], [10, 1.6]]), yaw: keys(lt, [[0, -4], [10, 2]]), h: 0.06, fov: 45 }, t);
  return e * keys(lt, [[0, 0.9], [10, 0.72]]);
});
// 25. Гавкіт. Далеко. Двигун.
{
  const a = S(25) - 0.15, b = wt(25, 'Далеко') - 0.15, c = wt(25, 'ще') - 0.2;
  shot(a, b, null, (t, lt) => { const e = light('cave'); keyDir(-14, 22, 18, CV.x, CV.z); W.dome.visible = false; W.cutG.visible = true; W.entrance.visible = false; W.vent.visible = true; W.caveLight.intensity = 2.5; W.caveLight.color.set(0x7f9fff);
    const tg = wt(25, 'гавкіт');
    const st = beats(t, [[0, { expr: 'closed' }], [tg - 0.25, { expr: 'tired', look: [0.8, 0.3] }], [tg + 0.25, { expr: 'surprise' }]]);
    put(lina, caveIn(-1.6, 1.52 - 0.25), { light: 'right', pose: 'sit', arms: 'hug', cold: 1, frost: 1.2, ...st }, t, { hi: true, sq: 1 + 0.05 * Math.sin(seg(t, tg + 0.1, tg + 0.4) * Math.PI) });
    cam({ f: [CV.x - 1.6, 2.45, CV.z + 1.0], dist: 1.35, yaw: 2, h: 0.04, fov: 45 }, t); return e * 0.75; });
  shot(b, c, null, (t, lt) => { const e = light('predawn'); keyDir(30, 12, 26); ctx.snow = { cx: 0, cz: 0, amt: 0.08, wind: 2, r: 20, fall: 0.6 };
    put(dog, [CV.x + 40 - lt * 3, 0, CV.z - 30 + lt * 2], { light: 'right', pose: 'run', phase: lt * 4 }, t);
    W.sled.visible = true; W.sled.position.set(CV.x + 47, 0, CV.z - 37); W.sled.rotation.y = 2.4; W.sledLamp.intensity = 400; W.sledBulb.material.emissiveIntensity = 20;
    cam({ f: [CV.x + 42, 1.0, CV.z - 32], dist: 15, yaw: 215, h: 2.5 }, t); return e; });
  shot(c, S(26) - 0.15, null, (t, lt) => { const e = light('cave'); keyDir(-14, 22, 18, CV.x, CV.z); W.dome.visible = false; W.cutG.visible = true; W.entrance.visible = false; W.vent.visible = true; W.caveLight.intensity = 3;
    const td = wt(25, 'Двигун');
    put(lina, caveIn(-1.6, 1.52 - 0.25), { light: 'right', pose: 'sit', arms: 'hug', cold: 0.9, frost: 1.1, expr: t > td ? 'shock' : 'surprise', look: [1, 0.4] }, t, { hi: true });
    cam({ f: [CV.x - 1.6, 2.45, CV.z + 1.0], dist: keys(lt, [[0, 1.6], [2, 1.2]]), yaw: -6, h: 0.04, fov: 45 }, t); return e * 0.8; });
}
// 26. Буря стихла; рятувальники поруч, але печери не бачать
shot(S(26) - 0.15, S(27) - 0.15, { type: 'dissolve', dur: 0.6 }, (t, lt) => {
  const e = light('predawn'); keyDir(30, 12, 26, CV.x, CV.z); ctx.snow = { cx: CV.x, cz: CV.z, amt: 0.06, wind: 1, r: 20, fall: 0.5 };
  W.sled.visible = true; const u = seg(lt, 0, 6.4);
  W.sled.position.set(lerp(CV.x - 34, CV.x + 26, u), 0, CV.z - 22 + Math.sin(u * 3) * 2); W.sled.rotation.y = -0.05; W.sledLamp.intensity = 500; W.sledBulb.material.emissiveIntensity = 20;
  put(resc, [0, 0.55, 0], { light: 'right' }, t); resc.root.position.copy(W.sled.position).add(new THREE.Vector3(-0.3, 0.55, 0)); resc.ao.visible = false;
  cam({ f: [CV.x + 2, 1.5, CV.z - 6], dist: keys(lt, [[0, 26], [6.4, 22]]), yaw: keys(lt, [[0, 20], [6.4, 6]]), h: 9 }, t);
  return e;
});
// 27. Один сірник. І рік записів. (врожай: сірник з-під шапки)
shot(S(27) - 0.15, S(28) - 0.2, null, (t, lt) => {
  const e = light('cave'); keyDir(-14, 22, 18, CV.x, CV.z); W.dome.visible = false; W.cutG.visible = true; W.entrance.visible = false; W.vent.visible = true; W.caveLight.intensity = 3;
  const tm = wt(27, 'сірник'), tr = wt(27, 'рік');
  const st = beats(t, [[0, { arms: 'tuck', item: null, noMatch: false, look: [0.6, 0.8], expr: 'determined' }], [tm - 0.1, { item: 'match', noMatch: true, look: [0.4, 0.2] }], [tr - 0.3, { look: [-0.6, -0.8] }], [tr, { arms: 'hold', item: 'books', expr: 'sad' }]]);
  put(lina, caveIn(-1.6, 1.52 - 0.25), { light: 'right', pose: 'sit', cold: 0.9, frost: 1.1, ...st }, t, { hi: true });
  cam({ f: [CV.x - 1.6, keys(lt, [[0, 2.6], [3.5, 2.3]]), CV.z + 1.0], dist: keys(lt, [[0, 1.2], [3.5, 1.45]]), yaw: 4, h: 0.04, fov: 45 }, t);
  return e * 0.85;
});
// 28. Рве зошити, складає сторінки… і чиркає (біт-тиша)
{
  const a = S(28) - 0.2, b = wt(28, 'чиркає') - 0.15;
  const FX = [CV.x + 6.0, 0.15, CV.z + 1.6];
  shot(a, b, { type: 'cut' }, (t, lt) => { const e = light('predawn'); keyDir(30, 12, 26, CV.x, CV.z);
    ctx.paper = { amt: 1, t0: S(28), x: FX[0], y: 0.5, z: FX[2] };
    put(lina, [CV.x + 6.6, 0, CV.z + 1.2], { light: 'right', pose: 'sit', expr: 'determined', look: [-1, -0.8], arms: Math.sin(t * 9) > 0 ? 'dig' : 'reach', item: null, cold: 0.8, frost: 1 }, t);
    const pile = new THREE.Vector3(...FX);
    cam({ f: [CV.x + 6.3, 0.9, CV.z + 1.4], dist: keys(lt, [[0, 3.4], [3, 2.6]]), yaw: 35, h: 0.7, roll: 2 }, t); return e; });
  shot(b, S(29) - 0.1, null, (t, lt) => { const e = light('predawn'); keyDir(30, 12, 26, CV.x, CV.z);
    const ts = b + 1.6; // чирк після біт-тиші
    put(lina, [CV.x + 6.6, 0, CV.z + 1.2], { light: 'right', pose: 'sit', expr: t > ts ? 'surprise' : 'determined', look: [-0.8, -0.6], arms: 'strike', item: 'match', noMatch: true, cold: 0.8, frost: 1 }, t, { hi: true });
    const hand = new THREE.Vector3(CV.x + 6.6 - 0.45, 0.85, CV.z + 1.25);
    ctx.sparks = { amt: 0.25, t0: ts, x: hand.x, y: hand.y, z: hand.z };
    ctx.fire = { amt: t > ts ? 0.5 : 0, x: hand.x - 0.05, y: hand.y + 0.05, z: hand.z + 0.05, scale: 0.18 };
    W.fire.position.copy(hand).add(new THREE.Vector3(0, 0.1, 0.3)); W.fire.intensity = t > ts ? 4 + Math.sin(t * 30) * 0.6 : 0;
    cam({ f: [hand.x, 0.95, hand.z], dist: keys(lt, [[0, 1.4], [2.6, 1.0]]), yaw: 30, h: 0.1, fov: 45 }, t); return e * (t > ts ? 1 : 0.85); });
}
// 29. Рік роботи горить — стовп диму на півнеба (великий ефект кульмінації, відліт масштабу)
const FIRE = [CV.x + 6.0, 0.15, CV.z + 1.6];
shot(S(29) - 0.1, S(30) - 0.2, { type: 'flash', dur: 0.12 }, (t, lt) => {
  const e = light('predawn'); keyDir(30, 12, 26, CV.x, CV.z); W.skyU.sunAmt.value = lerp(0.2, 0.5, seg(lt, 0, 7));
  const g = easeOut(seg(lt, 0, 1.5));
  ctx.fire = { amt: 1, x: FIRE[0], y: FIRE[1], z: FIRE[2], scale: lerp(0.4, 1.6, g) };
  ctx.smoke = { amt: 1, t0: S(29) - 6, x: FIRE[0], y: 1.2, z: FIRE[2], h: 60, drift: 0.25 };
  ctx.paper = { amt: 1, t0: S(29) - 0.5, x: FIRE[0], y: 0.8, z: FIRE[2] };
  W.fire.position.set(FIRE[0], 2.2, FIRE[2]); W.fire.intensity = (22 + Math.sin(t * 23) * 3 + Math.sin(t * 37) * 2) * g;
  put(lina, [CV.x + 7.2, 0, CV.z + 1.0], { light: 'left', expr: 'determined', look: [-0.6, 0.6], arms: 'hug', cold: 0.6, frost: 0.6 }, t);
  W.sled.visible = true; const su = seg(lt, 2, 7.5); W.sled.position.set(lerp(CV.x + 26, CV.x + 22, su), 0, lerp(CV.z - 22, CV.z - 14, su)); W.sled.rotation.y = lerp(-0.05, 2.0, ease(su)); W.sledLamp.intensity = 500; W.sledBulb.material.emissiveIntensity = 20;
  resc.root.visible = true; put(resc, [0, 0, 0], { light: 'right' }, t); resc.root.position.copy(W.sled.position).add(new THREE.Vector3(-0.3, 0.55, 0)); resc.ao.visible = false;
  const u = ease(seg(lt, 0.8, 7.3));
  cam({ f: [FIRE[0] + u * 4, lerp(1.6, 14, u), FIRE[2] - u * 6], dist: lerp(5, 30, u), yaw: lerp(20, 50, u), h: lerp(0.6, 8, u), roll: lerp(-2, 2, u) }, t);
  return e;
});
// 30. Бублик біжить по диму, за ним — снігохід (рятунок, гег-обійми)
{
  const a = S(30) - 0.2, b = wt(30, 'А') - 0.1;
  shot(a, b, null, (t, lt) => { const e = light('dawn'); keyDir(30, 10, 30, CV.x, CV.z); W.skyU.sun.value.set(0.8, 0.06, -0.5);
    ctx.fire = { amt: 1, x: FIRE[0], y: FIRE[1], z: FIRE[2], scale: 1.3 }; ctx.smoke = { amt: 1, t0: S(29) - 6, x: FIRE[0], y: 1.2, z: FIRE[2], h: 60, drift: 0.25 };
    W.fire.position.set(FIRE[0], 1.4, FIRE[2]); W.fire.intensity = 30 + Math.sin(t * 23) * 4;
    const u = seg(lt, 0, 2.2), hit = lt > 2.2;
    put(dog, [lerp(CV.x + 20, CV.x + 7.8, u), 0, lerp(CV.z - 12, CV.z + 1.0, u)], { light: 'left', pose: hit ? null : 'run', phase: lt * 4, expr: 'happy', ears: 'up' }, t);
    const fall = ease(seg(lt, 2.2, 2.5));
    const st = beats(lt, [[0, { expr: 'surprise', look: [1, 0], arms: 'hug' }], [1.0, { expr: 'smile', arms: 'out' }], [2.3, { expr: 'laugh', arms: 'out' }]]);
    put(lina, [CV.x + 7.2, 0, CV.z + 1.0], { light: 'left', ...st, cold: 0.3, frost: 0.4 }, t, { rz: 1.25 * fall, ao: fall < 0.5 });
    cam({ f: [CV.x + 8.5, 1.0, CV.z - 2], dist: keys(lt, [[0, 9], [3, 6.5]]), yaw: keys(lt, [[0, 30], [3, 15]]), h: 1.0, roll: 2 }, t); return e; });
  shot(b, S(31) - 0.3, null, (t, lt) => { const e = light('dawn'); keyDir(30, 10, 30, CV.x, CV.z); W.skyU.sun.value.set(0.8, 0.08, -0.5);
    ctx.fire = { amt: 0.7, x: FIRE[0], y: FIRE[1], z: FIRE[2], scale: 1.0 }; ctx.smoke = { amt: 0.8, t0: S(29) - 6, x: FIRE[0], y: 1.2, z: FIRE[2], h: 60, drift: 0.25 };
    W.fire.position.set(FIRE[0], 1.2, FIRE[2]); W.fire.intensity = 40;
    W.sled.visible = true; const su = easeOut(seg(lt, 0, 3)); W.sled.position.set(lerp(CV.x + 22, CV.x + 10.5, su), 0, lerp(CV.z - 9, CV.z - 1.2, su)); W.sled.rotation.y = 2.3; W.sledLamp.intensity = 300; W.sledBulb.material.emissiveIntensity = 15;
    const off = seg(lt, 2.6, 3.4);
    put(resc, [0, 0, 0], { light: 'left' }, t); resc.root.position.copy(W.sled.position).add(new THREE.Vector3(lerp(-0.3, -1.6, off), lerp(0.55, 0, off), lerp(0, 1.2, off))); resc.ao.visible = off > 0.5;
    put(lina, [CV.x + 7.6, 0, CV.z + 1.0], { light: 'left', expr: 'laugh', arms: 'hug', cold: 0.2, frost: 0.3 }, t);
    put(dog, [CV.x + 8.4, 0, CV.z + 1.2], { light: 'left', expr: 'happy', ears: 'up', look: [-1, 0.3], tilt: 8 }, t);
    cam({ f: [CV.x + 8.8, 1.0, CV.z + 0.2], dist: keys(lt, [[0, 7], [6, 5.2]]), yaw: keys(lt, [[0, 25], [6, 35]]), h: 0.7, roll: 1.5 }, t); return e; });
}
// 31. Рік записів згорів (попіл, світанок)
shot(S(31) - 0.3, S(32) - 0.35, { type: 'dissolve', dur: 0.5 }, (t, lt) => {
  const e = light('dawn'); keyDir(30, 10, 30, CV.x, CV.z); W.skyU.sun.value.set(0.8, 0.1, -0.5);
  ctx.fire = { amt: 0.25, x: FIRE[0], y: FIRE[1], z: FIRE[2], scale: 0.5 }; ctx.smoke = { amt: 0.5, t0: S(29) - 6, x: FIRE[0], y: 0.5, z: FIRE[2], h: 30, drift: 0.2 };
  W.fire.position.set(FIRE[0], 0.6, FIRE[2]); W.fire.intensity = 12 + Math.sin(t * 17) * 3;
  ctx.paper = { amt: 1, t0: t - 0.8, x: FIRE[0], y: 0.2, z: FIRE[2] }; W.paper.mat.uniforms.color.value.set(0x4a4038);
  cam({ f: [FIRE[0], 0.3, FIRE[2]], dist: keys(lt, [[0, 1.6], [3.4, 1.2]]), yaw: 15, h: 0.4, fov: 45 }, t);
  return e;
});
// 32. «Ліна — ні.» Рима з гачком: той самий надкрупний, але сірника під шапкою вже немає; світанок; відліт
shot(S(32) - 0.35, TIMING.duration, null, (t, lt) => {
  const e = light('dawn'); keyDir(30, 10, 30, CV.x, CV.z); W.skyU.sun.value.set(0.8, 0.12, -0.5);
  ctx.smoke = { amt: 0.4, t0: S(29) - 6, x: FIRE[0], y: 0.4, z: FIRE[2], h: 30, drift: 0.2 };
  put(lina, [CV.x + 7.6, 0, CV.z + 1.0], { light: 'left', expr: lt > 1.0 ? 'smile' : 'calm', look: lt > 1.0 ? [0, 0] : [0.6, 0.3], arms: 'hug', item: null, noMatch: true, cold: 0.1 }, t, { hi: true });
  put(dog, [CV.x + 8.4, 0, CV.z + 1.2], { light: 'left', expr: 'happy', ears: 'up', look: [-1, 0.3] }, t);
  W.sled.visible = true; W.sled.position.set(CV.x + 10.5, 0, CV.z - 1.2); W.sled.rotation.y = 2.3;
  put(resc, [CV.x + 9.0, 0, CV.z + 0.2], { light: 'left' }, t);
  const u = ease(seg(lt, 2.4, 7.0));
  cam({ f: [lerp(CV.x + 7.6, CV.x + 8, u), lerp(1.45, 3, u), lerp(CV.z + 1.0, CV.z, u)], dist: lerp(1.0, 34, u), yaw: lerp(-4, 25, u), h: lerp(0.05, 14, u), fov: lerp(45, 50, u) }, t);
  return e;
});

// ---------- субтитри (16:9: рядок 3–7 слів, ≤ 42 знаки; §8.1) ----------
const SUBS = [];
{
  let cur = [];
  const flush = () => { if (cur.length) { SUBS.push({ a: cur[0].start, b: cur[cur.length - 1].end, text: cur.map(w => w.w).join(' ') }); cur = []; } };
  for (let i = 0; i < TIMING.words.length; i++) {
    const w = TIMING.words[i], n = TIMING.words[i + 1];
    cur.push(w);
    const txt = cur.map(x => x.w).join(' ');
    const endS = !n || n.s !== w.s, punct = /[.!?…»]$/.test(w.w), comma = /[,:—]$/.test(w.w) || (n && n.w === '—');
    const nextLen = n ? txt.length + 1 + n.w.length : 99;
    if (endS || (punct && cur.length >= 2) || (comma && cur.length >= 3) || cur.length >= 7 || nextLen > 40) flush();
  }
  for (let i = 0; i < SUBS.length; i++) { const nx = SUBS[i + 1]; SUBS[i].b = Math.min(SUBS[i].b + 0.35, nx ? nx.a : 1e9); }
}
const subEl = document.getElementById('sub');
function subtitle(t) { const s = SUBS.find(s => t >= s.a && t < s.b); subEl.textContent = s ? s.text.replace(/[«»]/g, '"') : ''; subEl.style.opacity = s ? 1 : 0; }
const credEl = document.getElementById('cred');

// ---------- кадр ----------
function frame(t) {
  let i = SH.findIndex(s => t >= s.a && t < s.b); if (i < 0) i = SH.length - 1;
  const s = SH[i];
  const renderShot = (sh, rt) => {
    reset(); const exp = sh.fn(t, t - sh.a);
    { const p = camera.position; if (Math.abs(p.x) < 4.3 && p.z > -2.6 && p.z < 7 && p.y < 3.4 && W.interior.visible && !ctx.outside) { W.wallFront.visible = false; W.frontIn.visible = false; W.sign.mesh.visible = false; for (const m of W.winOut) m.visible = false; W.door.visible = false; } }
    W.snow.update(t, ctx); W.flame.update(t, ctx); W.smoke.update(t, ctx); W.sparks.update(t, ctx); W.steam.update(t, ctx);
    W.dust.update(t, ctx); W.paper.update(t, ctx); W.digSnow.update(t, ctx); W.breath.update(t, ctx); W.air.update(t, ctx); updateStreaks(t);
    W.anemo.rotation.y = t * 6; W.flags.forEach((f, k) => { f.rotation.y = Math.sin(t * 9 + k) * 0.4; });
    W.sky.position.copy(camera.position);
    renderer.setRenderTarget(rt); renderer.render(scene, camera); return exp;
  };
  const u = post.uniforms;
  u.mixAB.value = 0; u.flash.value = 0; u.white.value = 0; u.black.value = 0; u.iris.value = 0; u.time.value = t;
  const tr = s.tr, lt = t - s.a;
  if (tr && tr.type === 'dissolve' && lt < tr.dur && i > 0) {
    u.expA.value = renderShot(SH[i - 1], rtA); u.expB.value = renderShot(s, rtB); u.mixAB.value = ease(lt / tr.dur);
  } else {
    u.expA.value = renderShot(s, rtA);
    if (tr && tr.type === 'flash' && lt < 0.2) u.flash.value = 1 - lt / 0.2;
    if (tr && tr.type === 'whiteout') { const d = tr.dur; if (lt < d) u.white.value = 1 - lt / d; }
  }
  // шторка «снігова завіса» перед наступним планом
  const nx = SH[i + 1]; if (nx && nx.tr && nx.tr.type === 'whiteout') { const d = nx.tr.dur; if (s.b - t < d) u.white.value = Math.max(u.white.value, 1 - (s.b - t) / d); }
  // спалах вибуху генератора
  const tb = tBoom(); if (t > tb && t < tb + 0.1) u.flash.value = Math.max(u.flash.value, 1 - (t - tb) / 0.1);
  // фінал: затемнення + титри
  const D = TIMING.duration; u.black.value = Math.max(u.black.value, seg(t, D - 1.4, D - 0.1)); if (t < 0.4) u.black.value = 1 - t / 0.4;
  u.warm.value = t > S(29) ? 0.6 : 0;
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  subtitle(t);
  const ct = seg(t, D - 4.6, D - 4.0) * (1 - seg(t, D - 1.4, D - 0.4)); credEl.style.opacity = ct;
}

window.FILM = { duration: TIMING.duration, fps: 30, render: async (t) => { frame(t); }, shots: SH.map(s => [s.a, s.b]) };
window.FILM_READY = true;
