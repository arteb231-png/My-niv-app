// Dot's Color Garden — Ep. 7 "Where Is Pink?": scene, choreography, camera, sound events, render(t)
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, seg, ss, eio, eo, back, TAU, mulberry, track, spring } from './lib.js';
import * as D from './dotart.js';
import { cv } from './paper.js';
import { makeBook, coverCanvases, texOf, BW, BD, PG } from './book.js';
import { pages, buildSets, updatePops, riseOf } from './sets.js';
import { cutMesh, particles, blobShadow } from './cutmesh.js';
import { colorize } from './colorize.js';
import { makePost } from './post.js';
import { VO, DUR, T, EP } from './story.js';
import * as HUD from './hud.js';

const W = 1920, H = 1080;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const ov = document.getElementById('ov'), OX = ov.getContext('2d');
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, W / H, .004, 30);
const post = makePost(renderer, scene, cam, W, H);

// ---------- Assets ----------
await Promise.all(['600 46px Fredoka', '700 40px Fredoka', '40px "Lilita One"', 'italic 40px "IM Fell English"'].map(f => document.fonts.load(f, 'Aa')));
const DURS = await (await fetch('voices/dur.json')).json();
const hdr = await new RGBELoader().loadAsync('assets/lythwood_lounge_2k.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = hdr; scene.background = hdr; scene.backgroundBlurriness = .22;
scene.backgroundRotation.set(0, 2.3, 0); scene.environmentRotation.set(0, 2.3, 0);
const tl = new THREE.TextureLoader();
const wt = n => { const t = tl.load(`assets/walnut_${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1.4); t.anisotropy = 12; return t; };
const wdiff = wt('diff'); wdiff.colorSpace = THREE.SRGBColorSpace;
const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, .04, 1.7), new THREE.MeshStandardMaterial({ map: wdiff, normalMap: wt('nor'), roughnessMap: wt('rough'), color: '#c9a88a', envMapIntensity: .8 }));
desk.position.set(0, -.02, .25); desk.receiveShadow = true; scene.add(desk);
const gl = new GLTFLoader();
async function prop(name, x, z, s, ry) {
  const m = (await gl.loadAsync(`assets/${name}/${name}.gltf`)).scene;
  m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = ry;
  m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  scene.add(m); return m;
}
const lamp = await prop('desk_lamp_arm_01', -.347, .51, .55, -.76);
lamp.traverse(o => { if (o.isMesh && o.material.name.includes('light')) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#ffd9a0'); o.material.emissiveIntensity = 6; } });
const tea = await prop('tea_set_01', 0, 0, 1, 0);
{ // only a cup on its saucer and the sugar bowl, to the right of the book
  const keep = { tea_set_01_cup_small_01: [.33, .52, 2.2], tea_set_01_saucer_circular_04: [.33, .52, 0], tea_set_01_sugar_cup_01: [.5, .36, 0], tea_set_01_sugar_cup_01_lid: [.5, .36, 0] };
  const dead = [];
  tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.x = k[0]; o.position.z = k[1]; o.rotation.y = k[2]; } });
  dead.forEach(o => o.parent && o.parent.remove(o));
  tea.traverse(o => { if (o.name === 'tea_set_01_cup_small_01') o.position.y += .012; });
}
// a few real crayons lying on the desk (the red one is the hero)
const CR = .0045, CL = .07, CT = .012;
function makeCrayon(col, label) {
  const g = new THREE.Group(), wax = new THREE.MeshStandardMaterial({ color: col, roughness: .55 });
  const wrapTex = texOf(label ? D.crayonWrap(col, '#a0305e', label, '#fff3dc') : (() => { const c = cv(64, 64), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 26, 64, 12); return c; })());
  const body = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, CL * .78, 24, 1, true), new THREE.MeshStandardMaterial({ map: wrapTex, roughness: .8 }));
  const bare = new THREE.Mesh(new THREE.CylinderGeometry(CR * .97, CR * .97, CL * .22, 24), wax); bare.position.y = CL * .5;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(CR * .3, CR * .97, CT, 24), wax); tip.position.y = CL * .61 + CT / 2;
  const end = new THREE.Mesh(new THREE.CylinderGeometry(CR * .97, CR * .97, CL * .1, 24), wax); end.position.y = -CL * .44;
  for (const m of [body, bare, tip, end]) { m.castShadow = m.receiveShadow = true; g.add(m); }
  const inner = new THREE.Group(); inner.add(g); inner.rotation.z = -Math.PI / 2;   // axis along +x, tip at +x
  const root = new THREE.Group(); root.add(inner); root.userData = { g, wax }; return root;
}
const crayon = makeCrayon('#ff5f9e', 'PINK'); scene.add(crayon);
for (const [col, x, z, ry] of [['#d8322c', .2, .44, .3], ['#3f7fe0', .24, .47, .18], ['#9b5de5', .17, .5, -.1]]) {
  const c = makeCrayon(col, false); c.position.set(x, CR, z); c.rotation.y = ry; scene.add(c);
}

// ---------- Book ----------
const cover = coverCanvases((x, px, py, w, h) => { const c = cv(D.DOT_W, D.DOT_H); D.drawDot(c.getContext('2d'), { mouth: 'open', armL: 2, armR: 2 }); x.drawImage(c, px, py, w, h * .9); });
const book = makeBook(cover); scene.add(book.root);
book.setOpen(Math.PI / 2);
const P = pages();
book.groundMat.map = texOf(P.ground); book.backMat.map = texOf(P.sky);
// colour spreads over the ground from the spot where the crayon touched the page, and up the sky from the bottom
const TOUCH = [.052, .29];   // stage x, z
const gU = colorize(book.groundMat, 'radial', { c: [TOUCH[0] / (BW - .006) + .5, 1 - TOUCH[1] / (BD - .004)], asp: (BW - .006) / (BD - .004) });
const sU = colorize(book.backMat, 'radial', { c: [.5, 1], asp: (BW - .006) / (BD - .004) });
const { L: POPS, ex: EX } = buildSets(book);

// ---------- Dot ----------
function dynPlane(c, h, ax, ay, side) {
  const t = texOf(c), w = h * c.width / c.height;
  const g = new THREE.PlaneGeometry(w, h); g.translate(w / 2 - ax * w, ay * h - h / 2, 0);
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, roughness: .85, side });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5, side: THREE.DoubleSide });
  return { mesh, t, m };
}
const DH = .034;
const dot = (() => {
  const cF = cv(D.DOT_W, D.DOT_H), cB = cv(D.DOT_W, D.DOT_H);
  D.drawDot(cF.getContext('2d'), {}); D.drawDotBack(cB.getContext('2d'), {});
  const ay = 890 / D.DOT_H + .012;
  const F = dynPlane(cF, DH, .5, ay, THREE.FrontSide), Bk = dynPlane(cB, DH, .5, ay, THREE.BackSide);
  F.mesh.castShadow = true;
  const uF = colorize(F.m, 'fill'), uB = colorize(Bk.m, 'fill');
  const root = new THREE.Group(), body = new THREE.Group(); body.add(F.mesh, Bk.mesh); root.add(body);
  const shadow = blobShadow(DH * .36, .5);
  let key = '';
  return {
    root, body, shadow,
    pose(p) { const k = JSON.stringify(p, (kk, v) => typeof v === 'number' ? Math.round(v * 40) / 40 : v); if (k === key) return; key = k; D.drawDot(cF.getContext('2d'), p); D.drawDotBack(cB.getContext('2d'), p); F.t.needsUpdate = Bk.t.needsUpdate = true; },
    fill(v) { uF.uCol.value = uB.uCol.value = v; },
    head(v = new THREE.Vector3()) { return v.set(0, DH * .95, 0).applyMatrix4(body.matrixWorld); },
  };
})();
book.stage.add(dot.root, dot.shadow);

// ---------- Lights ----------
const lampHead = new THREE.Vector3(-.28, .375, .44);
const spot = new THREE.SpotLight('#fff0dc', 0, 3, .75, .55, 2); spot.position.copy(lampHead); spot.target.position.set(.02, 0, .2);
spot.castShadow = true; spot.shadow.mapSize.set(4096, 4096); spot.shadow.bias = -.00006; spot.shadow.normalBias = .0004; spot.shadow.radius = 5; spot.shadow.camera.near = .05; spot.shadow.camera.far = 2;
scene.add(spot, spot.target);
const bulb = new THREE.PointLight('#ffcf94', 0, .6, 2); bulb.position.copy(lampHead).add(new THREE.Vector3(0, -.02, 0)); scene.add(bulb);
const sun = new THREE.DirectionalLight('#fff3e0', 0); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.00008; sun.shadow.normalBias = .0003; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -.3, right: .3, top: .3, bottom: -.3, near: .1, far: 3 }); sun.target.position.set(0, .05, .12); scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#cfe6ff', '#caa27a', 0); scene.add(hemi);

// ---------- Particles ----------
function spriteTex(fn, n = 64) { const c = cv(n, n), x = c.getContext('2d'); fn(x, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowTex = spriteTex((x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
const starTex = spriteTex((x, n) => { x.translate(n / 2, n / 2); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? n * .1 : n * .48; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); const g = x.createRadialGradient(0, 0, 0, 0, 0, n * .3); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-n / 2, -n / 2, n, n); }, 128);
const puffTex = spriteTex((x, n) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, cx = n / 2 + Math.cos(a) * n * .15, cy = n / 2 + Math.sin(a) * n * .15, g = x.createRadialGradient(cx, cy, 0, cx, cy, n * .3); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); } }, 128);
const quad = new THREE.PlaneGeometry(1, 1);
const addMat = (map, col) => new THREE.MeshBasicMaterial({ map, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const camQ = new THREE.Quaternion();
function billboard(fn) { return (i, t) => { const p = fn(i, t); if (p) { const e = new THREE.Euler().setFromQuaternion(camQ); p.rx = e.x; p.ry = e.y; p.rz = e.z + (p.spin || 0); } return p; }; }
const PS = [];
// dust in the lamp beam (world coordinates)
PS.push(particles(quad, addMat(glowTex, new THREE.Color(1.2, 1.0, .75)), 70, billboard((i, t) => {
  const R = mulberry(i * 7 + 1), u = R(), v = R(), w = R(), sp = .004 + R() * .006;
  return { x: lerp(-.34, .1, u) + Math.sin(t * .3 + i) * .02, y: .02 + ((v * .38 + t * sp) % .38), z: lerp(.1, .6, w) + Math.cos(t * .23 + i) * .02, s: (.0016 + R() * .002) * (.5 + .5 * Math.sin(t * 1.3 + i * 2)) };
})));
// red sparkles: at each pop, and flowing from the crayon tip into Dot
const redStar = addMat(starTex, new THREE.Color(2.8, 1.0, 1.7));
const POPAT = [[-.12, .02, .137], [.045, .03, .152], [.155, .04, .133]];
const spk = particles(quad, redStar, 90, billboard((i, t) => {
  const g = (i / 30) | 0, R = mulberry(i * 13 + 5), t0 = T.pop[g] + R() * .4, life = .7 + R() * .5, k = (t - t0) / life; if (k < 0 || k > 1) return null;
  const a = R() * TAU, r = .01 + R() * .03, P0 = POPAT[g];
  return { x: P0[0] + Math.cos(a) * r * eo(k), y: P0[1] + .01 + Math.sin(a) * r * .7 * eo(k) + k * .01, z: P0[2] + .004, s: .005 * Math.sin(k * Math.PI) * (.6 + R()), spin: t * 3 + i };
}));
book.stage.add(spk); PS.push(spk);
const stream = particles(quad, redStar, 60, billboard((i, t) => {
  const R = mulberry(i * 5 + 9), t0 = T.touch + R() * 1.0, life = .8 + R() * .4, k = (t - t0) / life; if (k < 0 || k > 1) return null;
  const a = [TOUCH[0], .006, .29], ang = R() * 6.28, b = [.045 + Math.cos(ang) * .03, .138 + Math.sin(ang) * .025, .02];
  return { x: lerp(a[0], b[0], k) + Math.sin(k * 9 + i) * .006, y: lerp(a[1], b[1], eo(k)) + Math.sin(k * Math.PI) * .03, z: lerp(a[2], b[2], k), s: .005 * Math.sin(k * Math.PI), spin: t * 4 };
}));
book.stage.add(stream); PS.push(stream);
// rainbow sparkles when all the colours come back
const rainbow = ['#ff6b6b', '#ffb347', '#ffe066', '#7ed97a', '#6cc3f0', '#b58cff', '#ff8fc0'].map(c => addMat(starTex, new THREE.Color(c).multiplyScalar(2.2)));
for (let gI = 0; gI < 7; gI++) {
  const p = particles(quad, rainbow[gI], 20, billboard((i, t) => {
    const R = mulberry(gI * 100 + i * 7), t0 = T.flood[0] + R() * 2.2, life = .9 + R() * .6, k = (t - t0) / life; if (k < 0 || k > 1) return null;
    return { x: lerp(-.2, .2, R()), y: .01 + k * (.04 + R() * .06), z: lerp(.03, .28, R()), s: .006 * Math.sin(k * Math.PI), spin: t * 2 + i };
  }));
  book.stage.add(p); PS.push(p);
}
// paper puffs: Dot's landings and the crayon landing
const PUFFS = [[T.roll[1] - .3, TOUCH[0] - .02, 0, .29, 1.1], [T.fold[1] - .2, -.03, 0, .2, 1.4]];
const puffs = particles(quad, new THREE.MeshBasicMaterial({ map: puffTex, transparent: true, depthWrite: false, color: '#fffaf0' }), PUFFS.length * 7, billboard((i, t) => {
  const P0 = PUFFS[(i / 7) | 0], j = i % 7, k = (t - P0[0]) / .6; if (k < 0 || k > 1) return null;
  const a = j / 7 * TAU, r = .014 * P0[4] * eo(k);
  return { x: P0[1] + Math.cos(a) * r, y: P0[2] + .004 * P0[4] + Math.abs(Math.sin(a)) * r * .6, z: P0[3] + Math.sin(a) * r * .3, s: .012 * P0[4] * (.6 + k) * (1 - k * k) };
}));
book.stage.add(puffs); PS.push(puffs);

// ---------- Dot's choreography (stage coordinates) ----------
const DOT_A = [-.07, .17], DOT_B = [.005, .185], DOT_C = [.105, .18], DOT_END = [.07, .272];
const blinkAt = t => { const p = t % 3.3; return p < .12 ? Math.sin(p / .12 * Math.PI) : 0; };
function walk(t, t0, t1, a, b, step = .016) {
  const k = seg(t, t0, t1), x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k), dist = Math.hypot(b[0] - a[0], b[1] - a[1]) * k;
  return { x, z, ph: dist / step * TAU, moving: t > t0 && t < t1 };
}
function fillAt(t) {   // Dot's red level, 0..1 (fills like a cup, from the feet up)
  const lv = [0, .2, .32, .44, 1], win = [...T.fill, T.dotRed];
  let f = 0; win.forEach(([a, b], i) => { if (t >= a) f = lerp(lv[i], lv[i + 1], i === 3 ? eio(seg(t, a, b)) : ss(seg(t, a, b))); });
  return f;
}
function dotState(t) {
  const S = { x: DOT_A[0], y: 0, z: DOT_A[1], face: 1, sx: 1, sy: 1, pose: { armL: .3, armR: .3, mouth: 'smile', blink: blinkAt(t), look: [0, 0] } };
  const P = S.pose, bob = (amp = .0005) => { S.y += Math.abs(Math.sin(t * 2.4)) * amp; };
  const hop = (t0, h = .008, d = .36) => { const k = seg(t, t0, t0 + d); if (k > 0 && k < 1) S.y += 4 * h * k * (1 - k); land(t0 + d); crouch(t0); };
  const land = (t0, d = .16, amt = .22) => { const k = seg(t, t0, t0 + d); if (k > 0 && k < 1) { const s = Math.sin(k * Math.PI) * amt; S.sy *= 1 - s; S.sx *= 1 + s * .7; } };
  const crouch = (t0, d = .14, amt = .18) => { const k = seg(t, t0 - d, t0); if (k > 0 && k < 1) { S.sy *= 1 - amt * k; S.sx *= 1 + amt * .6 * k; } };
  const walking = (w, dir) => { if (w.moving) { P.walk = w.ph; P.stride = 1; S.y += Math.abs(Math.sin(w.ph)) * .001; P.armL = .3 + Math.sin(w.ph) * .5; P.armR = .3 - Math.sin(w.ph) * .5; P.lean = .06 * dir; } };
  const at = p => { S.x = p[0]; S.z = p[1]; };
  if (t < 4.4) { bob(); P.look = [Math.sin(t * .9) * .8, -.2]; P.ant = Math.sin(t * 3) * .5; }
  else if (t < 8.4) { bob(); P.eyes = t > 6.3 ? 'happy' : 'open'; P.mouth = 'open'; P.armR = 2.4 + Math.sin(t * 9) * .4; hop(6.4, .006); }
  else if (t < 13.3) { P.look = t < 9.5 ? [0, .2] : [.1, -.9]; P.eyes = t < 10.5 ? 'wide' : 'sad'; P.mouth = t < 10.5 ? 'o' : 'sad'; P.armL = P.armR = .1; S.sy *= 1 - .04 * ss(seg(t, 10.5, 11.5)); }
  else if (t < 17.8) { P.mouth = 'open'; P.eyes = 'open'; P.armL = P.armR = lerp(.3, 2.2, ss(seg(t, 13.5, 13.9))); hop(14.0); hop(15.4); P.look = [0, -.1]; }
  else if (t < 22.9) {   // watching tab 1 and the apple tree
    P.look = t < 20.1 ? [-.2, .7] : [-.5, -.8]; P.eyes = t < 20.1 ? 'open' : (t < 20.9 ? 'wide' : 'happy'); P.mouth = t < 20.1 ? 'smile' : 'open';
    hop(21.0, .01); bob();
  }
  else if (t < 24.9) { const w = walk(t, T.walk1[0], T.walk1[1], DOT_A, DOT_B); S.x = w.x; S.z = w.z; walking(w, 1); if (!w.moving) bob(); P.look = [.6, 0]; }
  else if (t < 28.6) { at(DOT_B); P.look = t < 26.5 ? [.4, .7] : [.8, .2]; P.eyes = t < 26.5 ? 'open' : (t < 27.3 ? 'wide' : 'happy'); P.mouth = t < 26.5 ? 'smile' : 'open'; hop(27.4, .01); bob(); }
  else if (t < 30.8) { const w = walk(t, T.walk2[0], T.walk2[1], DOT_B, DOT_C); S.x = w.x; S.z = w.z; walking(w, 1); if (!w.moving) bob(); P.look = [.6, 0]; }
  else if (t < 37.2) { at(DOT_C); P.look = t < 32.8 ? [.4, .7] : [.8, -.3]; P.eyes = t < 32.8 ? 'open' : (t < 33.5 ? 'wide' : 'happy'); P.mouth = t < 32.8 ? 'smile' : 'open'; hop(33.6, .01); if (t > 34.6) { P.look = [0, .6]; P.eyes = 'open'; P.mouth = 'smile'; } bob(); }
  else if (t < 44.0) {   // "Can you say red?" ... listens ... "Red! Great job!"
    at(DOT_C); P.look = [0, -.1];
    if (t < 39.1) { P.mouth = 'open'; P.armL = P.armR = .9; }
    else if (t < 41.1) { P.armR = 2.9; P.look = [-.6, -.1]; P.eyes = 'open'; P.mouth = 'o'; S.x += .002 * ss(seg(t, 39.1, 39.5)); }
    else { P.eyes = 'happy'; P.mouth = 'open'; P.armL = P.armR = 2.4 + Math.sin(t * 10) * .3; hop(41.15, .012); hop(41.75, .01); }
    bob();
  }
  else if (t < 52.9) { at(DOT_C); P.look = t < 48 ? [-.2, -.9] : [-.4, -.2]; P.eyes = t < 48 ? 'sad' : 'open'; P.mouth = t < 48 ? 'sad' : (t > 51.0 ? 'o' : 'smile'); P.armL = P.armR = .1; if (t > 51.0) { P.eyes = 'wide'; P.ant = .8; } }
  else if (t < 55.0) { const w = walk(t, T.walk3[0], T.walk3[1], DOT_C, DOT_END, .02); S.x = w.x; S.z = w.z; walking(w, -1); S.face = -1; P.mouth = 'open'; P.eyes = 'open'; P.look = [-.7, .3]; }
  else if (t < 56.6) { at(DOT_END); S.face = -1; P.armR = lerp(.3, 1.4, ss(seg(t, 55.0, 55.3))); P.eyes = t < 55.7 ? 'wide' : 'happy'; P.mouth = 'o'; P.look = [-.8, .5]; P.ant = Math.sin(t * 14) * .6 * seg(t, 55.3, 55.6); }
  else if (t < 61.4) { at(DOT_END); S.face = t < 57 ? -1 : 1; P.eyes = 'happy'; P.mouth = 'open'; P.armL = P.armR = 2.4 + Math.sin(t * 9) * .35; for (const h0 of [56.7, 57.4, 58.1, 59.4]) hop(h0, .011); }
  else if (t < 68.6) { at(DOT_END); P.look = [-.6, -.4]; bob(); if (t > 67.0) { P.eyes = 'happy'; P.mouth = 'open'; P.armL = P.armR = 2.3; hop(67.25, .013); } }
  else { at(DOT_END); bob(); P.look = [0, 0]; if (t > 71.0) { P.eyes = t > 72.6 ? 'happy' : 'open'; P.mouth = 'open'; P.armR = 2.5 + Math.sin(t * 9) * .45; } if (t > 72.3 && t < 72.6) P.look = [-.8, .6]; }
  return S;
}

// ---------- The real crayon (world coordinates) ----------
const CRAYON_START = [-.005, .5], CRAYON_EDGE = .335;
function crayonState(t) {
  const [r0, r1] = T.roll, hopT = [r1 - .55, r1 - .05];
  let x = CRAYON_START[0], y = CR, z = CRAYON_START[1], rot = 0;
  if (t > r0 && t < hopT[0]) { const k = eio(seg(t, r0, hopT[0])); z = lerp(CRAYON_START[1], CRAYON_EDGE, k); rot = (z - CRAYON_START[1]) / CR; }
  else if (t >= hopT[0]) {
    const k = seg(t, hopT[0], hopT[1]); z = lerp(CRAYON_EDGE, .29, k); y = lerp(CR, PG + CR, k) + 4 * .025 * k * (1 - k); rot = (CRAYON_EDGE - CRAYON_START[1]) / CR - k * 2.2;
  }
  return { x, y, z, rot };
}

// ---------- Camera (stage coordinates; y is converted to world) ----------
// [t, px,py,pz, tx,ty,tz, fov, aperture, focus (0 = distance to the target)]
const SH = [
  [[0, .0, .075, .56, -.03, .04, .12, 30, 2.2], [4.0, -.03, .055, .44, -.05, .03, .14, 30, 2.2], [8.6, -.065, .03, .29, -.07, .02, .17, 30, 2.4], [9.5, -.066, .029, .285, -.07, .021, .17, 30, 2.4], [11.0, -.01, .04, .42, .03, .095, .0, 30, 1.6], [13.3, -.008, .042, .43, .03, .097, .0, 30, 1.6]],
  [[13.3, .0, .15, .6, -.01, .0, .17, 30, 1.4], [17.8, -.02, .19, .64, -.02, .0, .18, 30, 1.4]],
  [[17.8, -.1, .1, .47, -.11, .035, .15, 30, 1.4], [22.8, -.095, .095, .45, -.105, .035, .15, 30, 1.4]],
  [[22.8, -.07, .05, .39, -.055, .025, .16, 30, 1.8], [25.0, .0, .06, .41, .02, .025, .16, 30, 1.6], [28.4, .02, .06, .41, .035, .025, .16, 30, 1.6], [31.0, .09, .06, .42, .11, .025, .15, 30, 1.6]],
  [[31.0, .12, .065, .44, .13, .025, .14, 30, 1.5], [33.8, .12, .062, .43, .13, .025, .14, 30, 1.5], [37.2, .108, .034, .29, .105, .02, .18, 30, 2.2], [44.2, .106, .032, .275, .105, .02, .18, 30, 2.4], [45.6, .08, .045, .4, .03, .095, .0, 30, 1.6], [48.0, .078, .048, .42, .03, .097, .0, 30, 1.6]],
  [[48.0, .128, .028, .152, .0, -.006, .5, 42, 2.4, .045], [50.8, .127, .028, .154, .0, -.006, .5, 42, 2.4, .045], [51.9, .126, .029, .156, -.01, -.009, .48, 42, 2.4, .36], [52.9, .125, .029, .158, -.01, -.01, .44, 42, 2.4, .31]],
  [[52.9, .13, .04, .46, .04, .01, .28, 30, 1.8], [55.2, .12, .028, .40, .07, .014, .27, 30, 2.2], [56.2, .11, .03, .42, .06, .03, .24, 30, 2.0], [58.4, .03, .06, .62, .0, .09, .05, 30, 1.4], [61.4, .04, .13, .66, .0, .04, .12, 30, 1.4]],
  [[61.4, .0, .2, .56, .0, .03, .15, 32, 1.2], [68.4, .0, .3, .68, .0, .035, .15, 32, 1.1]],
  [[68.4, .06, .07, .52, .04, .02, .2, 30, 1.6], [72.0, .06, .05, .45, .05, .02, .24, 30, 2.0], [77.5, .068, .038, .40, .066, .02, .26, 30, 2.4]],
];
const SHOTS = SH.map(keys => ({ t0: keys[0][0], t1: keys[keys.length - 1][0], f: track(keys.map(k => [k[0], [...k.slice(1, 9), k[9] || 0]])) }));
function camAt(t) {
  let s = SHOTS[0]; for (const S of SHOTS) if (t >= S.t0) s = S;
  const v = s.f(t);
  return { pos: new THREE.Vector3(v[0], v[1] + PG, v[2]), tgt: new THREE.Vector3(v[3], v[4] + PG, v[5]), fov: v[6], aper: v[7], focus: v[8] };
}

// ---------- Colour timeline ----------
const floodDelay = (x, z) => Math.hypot(x - TOUCH[0], z - TOUCH[1]) * 6;   // seconds after the flood starts
function floodK(t, x, z) { const t0 = T.flood[0] + floodDelay(x, z) * .55; return ss(seg(t, t0, t0 + .7)); }

// ---------- Sound events (for mix.py) ----------
const EV = [];
EV.push({ t: T.title[0] + .1, type: 'tink' }, { t: T.title[0] + .75, type: 'tink' }, { t: T.tease, type: 'tab', d: .35 }, { t: T.title[1] + .05, type: 'whoosh' });
T.tab.forEach(([a, b]) => EV.push({ t: a, type: 'tab', d: b - a }));
T.pop.forEach(t => { EV.push({ t: t + .05, type: 'pop', s: 1 }, { t: t + .1, type: 'sparkle', d: .8 }); });
T.fill.forEach(([a, b], i) => EV.push({ t: a, type: 'fill', d: b - a, n: i }));
EV.push({ t: T.roll[0], type: 'roll', d: T.roll[1] - T.roll[0] - .55 }, { t: T.roll[1] - .05, type: 'thump' }, { t: T.touch, type: 'sparkle', d: 1.2 }, { t: T.dotRed[0], type: 'fill', d: T.dotRed[1] - T.dotRed[0], n: 3 });
EV.push({ t: T.flood[0], type: 'flood', d: T.flood[1] - T.flood[0] }, { t: T.blue - .3, type: 'tab', d: .5 }, { t: T.blue, type: 'tink' });
for (const r of POPS) if (!r.keep) EV.push({ t: T.fold[0] + r.g.position.z * 4 + .1, type: 'fold' });
T.recap.forEach(t => EV.push({ t, type: 'boing' }));
// Dot's hops and footsteps, sampled from the choreography
{ let prevPh = 0, prevY = 0, up = false;
  for (let f = 0; f < DUR * 60; f++) {
    const t = f / 60, s = dotState(t), ph = s.pose.walk || 0;
    if (s.pose.stride && Math.floor(ph / Math.PI) !== Math.floor(prevPh / Math.PI)) EV.push({ t, type: 'step' });
    prevPh = ph;
    if (!s.pose.stride) { if (s.y > .004 && !up) { up = true; EV.push({ t: t - .03, type: 'hop' }); } if (s.y < .001 && up) { up = false; EV.push({ t, type: 'land' }); } }
    prevY = s.y;
  }
}
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR;
window.TEXTS = t => HUD.texts(t, DURS);

// ---------- Render ----------
const tmpV = new THREE.Vector3();
function toScreen(v) { const p = v.clone().project(cam); if (p.z > 1) return null; return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; }

window.render = function (t) {
  updatePops(POPS, t);
  // pull-tabs: a tease wiggle, then each one slides out when pulled; they slide back as the book folds
  EX.tabs.forEach((tb, i) => {
    const [a, b] = T.tab[i]; let dz = .022 * back(seg(t, a, b), 1.6) - .022 * ss(seg(t, T.fold[0] + .2 * i, T.fold[0] + .5 + .2 * i));
    if (i === 0) dz += Math.sin(seg(t, T.tease, T.tease + .35) * Math.PI * 2) * .004;
    tb.g.position.z = .262 + dz;
  });
  { const k = back(seg(t, T.blue - .35, T.blue + .15), 1.6); EX.blueTab.visible = k > .01; EX.blueTab.position.set(.108, -.002, .235 + .04 * k); }
  // apples pop out of the tree one by one, the strawberry and the mushroom pop up from the page
  EX.apples.forEach((g, i) => { g.rotation.z = Math.sin(t * 2.2 + i) * .08; });
  for (const [r, i] of [[EX.bberry, 0], [EX.bird, 1], [EX.pond, 2]]) { const rb = seg(t, T.recap[i], T.recap[i] + .45); r.m.scale.setScalar(1 + Math.sin(rb * Math.PI) * .22); }
  { const k = seg(t, T.pop[2] + .5, T.pop[2] + 1); EX.pond.m.rotation.z = Math.sin(t * 1.3) * .04 * k; }   // the flamingo sways
  // colour: grey pieces flood with colour from the spot where the crayon touched the page
  gU.uR.value = 2.1;   // the ground is in colour all along
  const skyK = fillAt(t);   // the sky: a little blue after each find, then all of it
  sU.uR.value = 1.9; EX.clouds.forEach(c => c.grey.set(1));   // the sky is blue since Ep. 2
  EX.sunGrey.set(1.02);   // the sun is yellow since Ep. 3
  EX.hills.forEach(h => h.grey.set(1.02));   // the hills are green since Ep. 4
  EX.fox.forEach((r, i) => { r.grey.set(1.02); r.m.visible = i === 1; r.m.rotation.z = Math.sin(t * 1.4) * .02; });   // the fox is orange since Ep. 5
  // the kite: each find adds a little pink (from the tail up), then all of it, and the kite swoops
  EX.pink.set(t < T.flood[0] ? Math.min(skyK, .44) * 1.75 : lerp(.77, 1.02, ss(seg(t, T.flood[0], T.flood[0] + 1.2))));
  { const fd = ss(seg(t, T.fold[0], T.fold[0] + .6));
    const sh = Math.sin(seg(t, T.flood[0] + .3, T.flood[0] + 1.3) * Math.PI) * .12 + Math.sin(seg(t, T.recap[3], T.recap[3] + .45) * Math.PI) * .12;
    const loop = Math.sin(seg(t, T.flood[0] + .4, T.flood[0] + 2.2) * Math.PI);   // a happy swoop when it is pink again
    EX.kiteM.scale.setScalar(1 + sh); EX.kiteM.rotation.z = Math.sin(t * 1.1) * .07 + loop * .35;
    EX.kite.position.set(.045 + Math.sin(t * .7) * .004 + loop * .012, .065 + Math.sin(t * 1.3) * .003 + loop * .01 - fd * .25, .016);
    EX.rainbow.position.y = .015 - fd * .2; }
  EX.sun.position.y = -.008 - ss(seg(t, T.fold[0], T.fold[0] + .6)) * .12;
  EX.sun.children[0].rotation.z = Math.sin(t * 1.2) * .03;
  EX.clouds.forEach(c => { c.g.position.y = c.y + Math.sin(t * .8 + c.ph) * .002 + ss(seg(t, T.fold[0], T.fold[0] + .6)) * .22; c.g.rotation.z = Math.sin(t * .9 + c.ph) * .02; });
  // Dot
  const ds = dotState(t);
  dot.pose(ds.pose); dot.fill(1);
  dot.root.position.set(ds.x, ds.y, ds.z); dot.body.scale.set(ds.sx * ds.face, ds.sy, 1);
  dot.shadow.position.set(ds.x, .0004, ds.z); dot.shadow.scale.setScalar(clamp(1 - ds.y * 30, .4, 1));
  // crayon
  const cs = crayonState(t); crayon.position.set(cs.x, cs.y, cs.z); crayon.userData.g.parent.parent.rotation.x = 0; crayon.children[0].rotation.x = 0; crayon.userData.g.rotation.y = cs.rot;
  crayon.userData.wax.emissive = new THREE.Color('#ff4fa0'); crayon.userData.wax.emissiveIntensity = .6 * Math.sin(seg(t, T.touch - .1, T.touch + 1.2) * Math.PI);
  // lights: paper sun inside the story, the real lamp always on
  const sunI = 2.15 + ss(seg(t, T.flood[0], T.flood[1])) * .55;   // the scene brightens when the kite is pink
  sun.intensity = sunI; sun.color.set('#fff3e0'); sun.position.set(-.35, .55, .75);
  spot.intensity = 1.0 * 2.2; bulb.intensity = .35; hemi.intensity = .6;
  scene.environmentIntensity = .38; scene.backgroundIntensity = .75;
  // camera
  const C = camAt(t);
  cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.tgt); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  camQ.copy(cam.quaternion);
  post.dof.focus = C.focus > .001 ? C.focus : C.pos.distanceTo(C.tgt); post.dof.aper = C.aper; post.dof.maxCoc = 14;
  post.vig.uniforms.fade.value = 1; post.vig.uniforms.warm.value = .12; post.bloom.strength = .14;
  for (const p of PS) p.userData.update(t);
  scene.updateMatrixWorld(true);
  post.composer.render();
  // 2D overlay
  OX.clearRect(0, 0, W, H);
  HUD.drawTitle(OX, t);
  let hp = toScreen(dot.head(tmpV)); if (hp) hp = [clamp(hp[0], 360, 1560), clamp(hp[1], 260, 900)];
  HUD.drawAction(OX, t, [{ t0: T.dotRed[0] + .5, text: EP.word, p: hp, col: ['#ffe3ef', '#ff5f9e'] }]);
  HUD.drawSubs(OX, t, DURS);
  HUD.drawNext(OX, t);
  const fade = 1 - seg(t, 0, .8) * (1 - seg(t, T.end[0], T.end[1]));
  if (fade > 0) { OX.fillStyle = `rgba(0,0,0,${fade})`; OX.fillRect(0, 0, W, H); }
};
window.DBG = { dot, book, cam, crayon, EX };
window.render(0);
window.READY = true;
