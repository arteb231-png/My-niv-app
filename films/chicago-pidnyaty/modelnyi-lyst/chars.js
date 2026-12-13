// Конструктор персонажів (перенесено з «Потопу з пива») в стилі Б («печиво»), нативна геометрія Three.js (книга §8, А.1, А.16).
import * as THREE from 'three';

const INK = '#2a1d17';
const SKIN = '#f4dcbc'; // робоча шкіра під ACES (еталон #f3e4c5), відкалібрована замірами листа
const BRASS = '#d8b04a';

// ---------- матеріали ----------
const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
outlineMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.022;');
};
outlineMat.customProgramCacheKey = () => 'outline';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...o });
const brass = () => std(BRASS, { roughness: 0.28, metalness: 0.35 });

let keyN = 0;
function gradientMat(light, dark, x0 = -0.15, x1 = 0.35, o = {}) { // волосся / убір: світлий → темний по x
  const m = std('#ffffff', o);
  const id = 'grad' + keyN++;
  m.onBeforeCompile = (s) => {
    s.uniforms.cA = { value: new THREE.Color(light) };
    s.uniforms.cB = { value: new THREE.Color(dark) };
    s.vertexShader = 'varying vec3 vOPos;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOPos = position;');
    s.fragmentShader = 'uniform vec3 cA; uniform vec3 cB; varying vec3 vOPos;\n' + s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>\n diffuseColor.rgb *= mix(cA, cB, smoothstep(${x0.toFixed(3)}, ${x1.toFixed(3)}, vOPos.x));`);
  };
  m.customProgramCacheKey = () => id;
  return m;
}

export function faceMaterial() { // шкіра + декаль обличчя (маска фронту)
  const m = std(SKIN, { roughness: 0.8 });
  const u = { value: null };
  const id = 'face' + keyN++;
  m.onBeforeCompile = (s) => {
    s.uniforms.faceMap = u;
    s.vertexShader = 'varying vec3 vOPos; varying vec3 vONrm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOPos = position; vONrm = normal;');
    s.fragmentShader = 'uniform sampler2D faceMap; varying vec3 vOPos; varying vec3 vONrm;\n' + s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       float fm = clamp((vONrm.z - 0.1) / 0.2, 0.0, 1.0);
       vec4 ft = texture2D(faceMap, vec2(vOPos.x + 0.5, vOPos.y + 0.5));
       diffuseColor.rgb = mix(diffuseColor.rgb, ft.rgb, ft.a * fm);`);
  };
  m.customProgramCacheKey = () => id;
  m.userData.faceMap = u;
  return m;
}

function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  t.anisotropy = 4;
  return t;
}

// ---------- геометрія ----------
function add(parent, geo, mat, { outline = true, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow; m.receiveShadow = true;
  if (outline) { const o = new THREE.Mesh(geo, outlineMat); o.userData.outline = true; m.add(o); }
  parent.add(m);
  return m;
}

const PROFILE = [[0.26, 0.93], [0.38, 0.97], [0.42, 1.08], [0.43, 1.30], [0.43, 1.58], [0.42, 1.82], [0.37, 1.97], [0.22, 2.06], [0, 2.09]];

function torsoPts(T, scaleR = 1, extend = 0) {
  const base = T.legs - 0.07;
  const k = T.torso / 1.16, w = T.width / 0.86;
  const raw = [[0, 0.90], ...PROFILE].map(([r, z]) => new THREE.Vector2(r * w * scaleR + (r > 0 ? extend : 0), base + (z - 0.93) * k));
  const curve = new THREE.SplineCurve(raw);
  return curve.getPoints(48);
}
function radiusAt(pts, y) { // радіус профілю на висоті y
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
  }
  return 0;
}

function tube(parent, pts, r, mat, o) {
  const c = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(c, 32, r, 14, false);
  const m = add(parent, g, mat, o);
  for (const p of [pts[0], pts[pts.length - 1]]) { // заокруглені кінці
    const s = add(m, new THREE.SphereGeometry(r, 16, 12), mat, o); s.position.copy(p);
  }
  return { mesh: m, curve: c };
}
function tubePart(parent, curve, t0, t1, r, mat) {
  const pts = []; for (let i = 0; i <= 8; i++) pts.push(curve.getPoint(t0 + (t1 - t0) * i / 8));
  return tube(parent, pts, r, mat);
}

function glove(parent, at, side) {
  const g = add(parent, new THREE.SphereGeometry(0.085, 24, 16), std('#faf6ee'));
  g.scale.set(1, 1.12, 0.85); g.position.copy(at);
  const th = add(parent, new THREE.SphereGeometry(0.035, 14, 10), std('#faf6ee'));
  th.position.copy(at).add(new THREE.Vector3(-side * 0.075, 0.03, 0.02));
}

function boot(parent, x, y, side, color) {
  const b = add(parent, new THREE.CapsuleGeometry(0.06, 0.17, 6, 16), std(color, { roughness: 0.45 }));
  b.rotation.z = Math.PI / 2; b.position.set(x + side * 0.05, y + 0.06, 0.02);
}

// ---------- пози ----------
// повертає точки рук і ніг відносно плечей / стегон
function poseData(pose, T) {
  const top = T.legs - 0.07 + T.torso;
  const sh = T.width / 2 - 0.05;
  const hang = (s, dx = 0, dy = 0, dz = 0) => [new THREE.Vector3(s * sh, top - 0.2, 0), new THREE.Vector3(s * (sh + 0.1), top - 0.55, 0), new THREE.Vector3(s * (sh + 0.12) + dx, top - 0.92 + dy, dz)];
  const legs = (s, fx = 0, fy = 0) => [new THREE.Vector3(s * 0.15 * T.width / 0.86, T.legs - 0.02, 0), new THREE.Vector3(s * 0.16 * T.width / 0.86 + fx * 0.5, T.legs * 0.5 + fy * 0.5, 0), new THREE.Vector3(s * 0.17 * T.width / 0.86 + fx, 0.13 + fy, 0)];
  const d = { arms: { '-1': hang(-1), '1': hang(1) }, legs: { '-1': legs(-1), '1': legs(1) }, lift: 0, stool: false };
  if (pose === 'walk') {
    d.arms['-1'] = hang(-1, 0.1, 0.22, 0.15);
    d.arms['1'] = hang(1, 0.06, 0.08, -0.1);
    d.legs['1'] = legs(1, 0.1, 0.12);
    d.legs['-1'] = legs(-1, 0.02, 0);
  }
  if (pose === 'hold') {
    d.arms['-1'] = [new THREE.Vector3(-sh, top - 0.2, 0), new THREE.Vector3(-sh - 0.12, top - 0.5, 0.05), new THREE.Vector3(-0.12, top - 0.6, 0.2)];
    d.hold = new THREE.Vector3(-0.02, top - 0.58, 0.3);
  }
  if (pose === 'raise') { // права рука вгору (голосування)
    d.arms['1'] = [new THREE.Vector3(sh, top - 0.2, 0), new THREE.Vector3(sh + 0.16, top + 0.15, 0), new THREE.Vector3(sh + 0.1, top + 0.62, 0.05)];
  }
  if (pose === 'cling') { // обидві руки до стовпа збоку
    d.arms['1'] = [new THREE.Vector3(sh, top - 0.2, 0), new THREE.Vector3(sh + 0.25, top - 0.1, 0), new THREE.Vector3(sh + 0.45, top + 0.05, 0)];
    d.arms['-1'] = [new THREE.Vector3(-sh, top - 0.2, 0), new THREE.Vector3(-sh + 0.1, top - 0.35, 0.2), new THREE.Vector3(sh + 0.4, top - 0.35, 0.1)];
  }
  if (pose === 'armsup') { // руки вгору від страху
    for (const s of [-1, 1]) d.arms[s] = [new THREE.Vector3(s * sh, top - 0.2, 0), new THREE.Vector3(s * (sh + 0.25), top + 0.05, 0), new THREE.Vector3(s * (sh + 0.3), top + 0.45, 0)];
  }
  if (pose === 'point') { // права рука вказує вперед-угору
    d.arms['1'] = [new THREE.Vector3(sh, top - 0.2, 0), new THREE.Vector3(sh + 0.3, top - 0.05, 0.1), new THREE.Vector3(sh + 0.62, top + 0.18, 0.2)];
  }
  if (pose === 'crank') { // обидві руки на важелі домкрата перед собою
    for (const s of [-1, 1]) d.arms[s] = [new THREE.Vector3(s * sh, top - 0.2, 0), new THREE.Vector3(s * (sh + 0.05), top - 0.55, 0.15), new THREE.Vector3(s * 0.16, top - 0.72, 0.35)];
    d.hold = new THREE.Vector3(0, top - 0.72, 0.4);
  }
  if (pose === 'sit') {
    const seat = T.legs * 0.55;
    d.lift = seat - (T.legs - 0.02);
    d.stool = seat;
    for (const s of [-1, 1]) {
      const x = s * 0.15 * T.width / 0.86;
      d.legs[s] = [new THREE.Vector3(x, seat, 0), new THREE.Vector3(x * 1.1, seat - 0.02, 0.45), new THREE.Vector3(x * 1.15, 0.13, 0.5)];
    }
    d.arms['-1'] = hang(-1, 0.12, 0.1); d.arms['1'] = hang(1, -0.12, 0.1);
    d.arms['-1'][2].x = -0.18; d.arms['1'][2].x = 0.18; d.arms['-1'][2].z = d.arms['1'][2].z = 0.25;
  }
  return d;
}

// ---------- збирання ----------
export function buildCharacter(spec, pose = 'stand') {
  const T = spec.T;
  const root = new THREE.Group();
  const upper = new THREE.Group(); root.add(upper);
  const body = new THREE.Group(); body.scale.z = 0.62; upper.add(body);
  const P = poseData(pose, T);
  upper.position.y = P.lift;
  const pts = torsoPts(T);
  const top = pts[pts.length - 1].y;

  // тулуб-«пенал»
  add(body, new THREE.LatheGeometry(pts, 64), spec.torsoMat());
  spec.dress && spec.dress(body, pts, top, T);

  // ноги (штани НЖ7 + відворот) і черевики-капсули
  if (!spec.noLegs) for (const s of [-1, 1]) {
    const L = P.legs[s].map((v) => v.clone().add(new THREE.Vector3(0, 0, 0)));
    const { curve } = tube(root, L, spec.legR, std(spec.trousers));
    tubePart(root, curve, 0.9, 1.0, spec.legR + 0.018, std(spec.trousersCuff || spec.trousers));
    const f = L[L.length - 1];
    boot(root, f.x, f.y - 0.13, s, spec.boots);
  }

  // руки: рукав-трубка, манжет, рукавичка
  for (const s of [-1, 1]) {
    const A = P.arms[s];
    const { curve } = tube(upper, A, 0.062, std(spec.sleeve));
    tubePart(upper, curve, spec.cuffAt[0], spec.cuffAt[1], 0.082, std(spec.cuff));
    glove(upper, A[A.length - 1], s);
  }
  let prop = null;
  if (P.hold && spec.prop) { prop = spec.prop(upper); prop.position.copy(P.hold); }
  if (P.stool) {
    const st = add(root, new THREE.CylinderGeometry(0.32, 0.3, 0.1, 32), std('#8a5a32'));
    st.position.set(0, P.stool - 0.05, -0.1);
    for (const s of [-1, 1]) { const l = add(root, new THREE.CylinderGeometry(0.03, 0.03, P.stool - 0.1, 10), std('#6e3820')); l.position.set(s * 0.24, (P.stool - 0.1) / 2, -0.1); }
  }

  // голова
  const head = new THREE.Group(); head.scale.z = 0.62; head.position.y = top + 0.41; upper.add(head);
  const faceMat = faceMaterial();
  add(head, new THREE.SphereGeometry(0.5, 64, 32), faceMat);
  spec.hair(head);
  spec.hat && spec.hat(head);
  spec.extras && spec.extras(head);

  root.scale.z = 0.25; // режим Б: уся група сплющена
  root.traverse((o) => { if (o.isMesh && o.userData.outline) o.castShadow = false; });
  return { root, head, faceMat, top, prop, upper, height: head.position.y + P.lift + 0.5 };
}

// ---------- конкретні герої ----------
const plaid = (base, line) => canvasTex(128, 128, (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.strokeStyle = line; c.lineWidth = 6; c.globalAlpha = 0.6;
  c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  c.lineWidth = 2; c.globalAlpha = 0.4; c.beginPath(); c.moveTo(w / 4, 0); c.lineTo(w / 4, h); c.moveTo(0, h / 4); c.lineTo(w, h / 4); c.stroke();
}, [10, 5]);

const stripes = (a, b) => canvasTex(64, 64, (c, w, h) => {
  c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b;
  for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 7, h);
}, [3, 1]);

function triShape(w, h) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, -h); s.closePath(); return s; }
const extr = (shape, d = 0.03) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });

export const KOMIRNYK = {
  name: 'Комірник',
  code: 'Т2-Б4-В·жилет-Д2-П1-Г4-Р3-НЖ7-З1-Н2-Ф6-А7-К синій/кремовий-Ч7-У2-О1-Ір2 · Пс3-Бр1-Рт4',
  T: { torso: 1.35, width: 0.72, legs: 1.2 },
  legR: 0.08, trousers: '#44559a', trousersCuff: '#5566a8', boots: '#6a3322',
  sleeve: '#f1e6cf', cuff: '#e6d8bc', cuffAt: [0.68, 0.78],
  torsoMat: () => std('#ffffff', { map: plaid('#2f5fa8', '#1f2a55') }),
  face: { iris: '#4a7ab8', brows: 'Бр1', browColor: '#3a1c10', mouthRest: 'Рт4', eyeV: 0.47, mouthV: 0.27, skin: SKIN },
  dress(body, pts, top) {
    const yN = top - 0.1, zN = radiusAt(pts, yN - 0.12);
    const v = add(body, extr(triShape(0.3, 0.34)), std('#f1e6cf')); v.position.set(0, yN, zN - 0.02); // виріз жилета: сорочка
    for (const s of [-1, 1]) { // комір сорочки
      const c = add(body, extr(triShape(0.13, 0.12), 0.02), std('#faf6ee')); c.position.set(s * 0.08, yN + 0.04, zN + 0.01); c.rotation.z = s * 0.5;
    }
    for (let i = 0; i < 3; i++) { // латунні ґудзики
      const y = yN - 0.42 - i * 0.2;
      const b = add(body, new THREE.SphereGeometry(0.032, 16, 12), brass()); b.position.set(0, y, radiusAt(pts, y) + 0.01);
    }
  },
  hair(head) { // Ч7 проділ, каштанове
    const m = gradientMat('#8a4a2a', '#5a2c18');
    add(head, new THREE.SphereGeometry(0.525, 48, 24, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, 1.75), m);
    const f = add(head, new THREE.SphereGeometry(0.53, 48, 24, 0, Math.PI * 2, 0, 0.85), m);
    const lock = add(head, new THREE.SphereGeometry(0.2, 24, 16), m); // пасмо проділу
    lock.scale.set(1.2, 0.45, 0.8); lock.position.set(0.22, 0.2, 0.37); lock.rotation.z = -0.35;
  },
  hat(head) { // У2 кашкет з козирком + латунний значок
    const m = gradientMat('#3a6cb8', '#24488a', -0.3, 0.4);
    const d = add(head, new THREE.SphereGeometry(0.56, 48, 24, 0, Math.PI * 2, 0, 0.95), m); d.position.y = 0.04;
    const band = add(head, new THREE.CylinderGeometry(0.47, 0.47, 0.07, 48, 1, true), std('#f1e6cf')); band.position.y = 0.36;
    const brim = add(head, new THREE.SphereGeometry(0.3, 32, 16), std('#1f3566', { roughness: 0.4 }));
    brim.scale.set(1.25, 0.18, 0.55); brim.position.set(0, 0.3, 0.42);
    const badge = add(head, new THREE.SphereGeometry(0.045, 16, 12), brass()); badge.position.set(0, 0.42, 0.5); badge.scale.z = 0.5;
  },
  extras(head) { // О1 круглі окуляри в латунній оправі
    for (const s of [-1, 1]) {
      const r = add(head, new THREE.TorusGeometry(0.1, 0.014, 10, 40), brass(), { outline: false });
      r.position.set(s * 0.17, -0.03, 0.5);
    }
    const br = add(head, new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), brass(), { outline: false });
    br.rotation.z = Math.PI / 2; br.position.set(0, 0.0, 0.52);
  },
  prop(parent) { // А7 гросбух
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.3, 0.38, 0.07), std('#6e3820', { roughness: 0.6 }));
    const p = add(g, new THREE.BoxGeometry(0.27, 0.35, 0.075), std('#faf6ee'), { outline: false }); p.position.x = 0.02;
    const l = add(g, new THREE.BoxGeometry(0.08, 0.38, 0.072), std('#d8b04a', { roughness: 0.3 }), { outline: false }); l.position.x = -0.11;
    parent.add(g); return g;
  },
};

export const NACHALNYK = {
  name: 'Начальник',
  code: 'Т3-Б4-В·сюртук-Д4-П3-Г6-Р2-НЖ7-З1-Н2-Ф1-А5-К вишневий/жовтий-Ч8-У3-О3-Ір1 · Пс1-Бр4-Рт6',
  T: { torso: 1.1, width: 1.15, legs: 0.8 },
  legR: 0.1, trousers: '#7a4024', trousersCuff: '#8a4c2c', boots: '#3a2a22',
  sleeve: '#9c2f4a', cuff: '#f1e6cf', cuffAt: [0.8, 0.92],
  torsoMat: () => std('#9c2f4a'),
  face: { iris: '#784e28', brows: 'Бр4', browColor: '#6e6a66', mouthRest: 'Рт6', eyeV: 0.48, mouthV: 0.24, mustache: '#c8c4c0', skin: SKIN },
  dress(body, pts, top, T) {
    // сюртук до колін, оверсайз
    const coat = pts.map((p) => new THREE.Vector2(p.x * 1.06 + (p.x > 0 ? 0.02 : 0), p.y));
    const hemR = radiusAt(pts, T.legs + 0.2) * 1.06 + 0.02;
    const low = [new THREE.Vector2(hemR * 1.1, 0.42), new THREE.Vector2(hemR * 1.04, T.legs - 0.05)];
    const prof = [...low, ...coat.filter((p) => p.y > T.legs + 0.05)];
    add(body, new THREE.LatheGeometry(prof, 64), std('#9c2f4a'));
    // жилет у жовту смугу (Ф1) з ґудзиками й годинником (А5)
    const y0 = top - 0.12, y1 = T.legs + 0.08;
    const s = new THREE.Shape(); const w = 0.18;
    s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, y1 + 0.06); s.lineTo(0, y1 - 0.04); s.lineTo(-w, y1 + 0.06); s.closePath();
    const zF = radiusAt(prof.map((p) => p), (y0 + y1) / 2) - 0.03;
    const vg = extr(s, 0.04);
    const vm = std('#ffffff', { map: stripes('#f2c230', '#d8962a') });
    const v = add(body, vg, vm); v.position.z = zF;
    vg.computeBoundingBox();
    // UV для смуг: по x
    const pos = vg.attributes.position, uv = vg.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 2.5, pos.getY(i));
    for (let i = 0; i < 3; i++) { const b = add(body, new THREE.SphereGeometry(0.03, 16, 12), brass()); b.position.set(0, y0 - 0.12 - i * 0.14, zF + 0.06); }
    const watch = add(body, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 24), brass()); watch.rotation.x = Math.PI / 2; watch.position.set(0.13, y1 + 0.2, zF + 0.07);
    const chain = add(body, new THREE.TorusGeometry(0.07, 0.008, 6, 24, Math.PI), brass(), { outline: false }); chain.position.set(0.06, y1 + 0.27, zF + 0.07); chain.rotation.z = Math.PI;
    // стійка + біла шийна хустка
    const col = add(body, new THREE.CylinderGeometry(0.3, 0.33, 0.1, 40, 1, true), std('#9c2f4a')); col.position.y = top - 0.02;
    const tie = add(body, new THREE.SphereGeometry(0.12, 24, 16), std('#faf6ee')); tie.scale.set(1.4, 0.75, 0.9); tie.position.set(0, top - 0.06, radiusAt(pts, top - 0.06) + 0.02);
  },
  hair(head) { // Ч8 лисина з боками, сиве
    const m = gradientMat('#c8c4c0', '#8e8a86', -0.5, 0.5);
    for (const s of [-1, 1]) {
      const h = add(head, new THREE.SphereGeometry(0.16, 24, 16), m);
      h.scale.set(0.55, 1.15, 1.1); h.position.set(s * 0.45, -0.04, -0.05);
    }
  },
  hat(head) { // У3 котелок
    const m = gradientMat('#5a4a40', '#3a2c24', -0.3, 0.4, { roughness: 0.35 });
    const d = add(head, new THREE.SphereGeometry(0.4, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m); d.scale.y = 1.05; d.position.y = 0.3;
    const band = add(head, new THREE.CylinderGeometry(0.405, 0.405, 0.08, 48, 1, true), std('#1f1814', { roughness: 0.5 })); band.position.y = 0.34;
    const brim = add(head, new THREE.TorusGeometry(0.47, 0.05, 12, 64), m); brim.rotation.x = Math.PI / 2; brim.position.y = 0.3; brim.scale.set(1, 1, 0.8);
    const disc = add(head, new THREE.CylinderGeometry(0.47, 0.47, 0.03, 48), m, { outline: false }); disc.position.y = 0.3;
  },
  prop(parent) { // А5 кишеньковий годинник у руці
    const g = new THREE.Group();
    const w = add(g, new THREE.CylinderGeometry(0.09, 0.09, 0.04, 32), brass()); w.rotation.x = Math.PI / 2;
    const f = add(g, new THREE.CircleGeometry(0.07, 32), std('#faf6ee'), { outline: false }); f.position.z = 0.025;
    const r = add(g, new THREE.TorusGeometry(0.03, 0.008, 6, 16), brass(), { outline: false }); r.position.y = 0.11;
    parent.add(g); return g;
  },
};

// ---------- масовка (книга §8.6 п. 4: простий одяг, пастель, без прикмет і бликів) ----------
const TYPES = { T1: { torso: 1.15, width: 0.86, legs: 1.0 }, T2: { torso: 1.35, width: 0.72, legs: 1.2 }, T3: { torso: 1.1, width: 1.15, legs: 0.8 }, T4: { torso: 0.8, width: 0.75, legs: 0.7 }, T5: { torso: 1.1, width: 0.95, legs: 0.9 } };
const HAIRC = { black: ['#4a3a30', '#2a1d17'], brown: ['#8a4a2a', '#5a2c18'], red: ['#d0642a', '#9a3e1a'], blond: ['#e6bf6a', '#a9782f'], fair: ['#c89a5a', '#8a6430'], grey: ['#c8c4c0', '#8e8a86'] };

function hairStyle(head, style, col) {
  const m = gradientMat(col[0], col[1]);
  if (style === 'bald') {
    for (const s of [-1, 1]) { const h = add(head, new THREE.SphereGeometry(0.16, 20, 14), m); h.scale.set(0.55, 1.15, 1.1); h.position.set(s * 0.45, -0.04, -0.05); }
    return;
  }
  add(head, new THREE.SphereGeometry(0.525, 40, 20, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, 1.75), m);
  add(head, new THREE.SphereGeometry(0.53, 40, 20, 0, Math.PI * 2, 0, style === 'fringe' ? 1.02 : 0.88), m);
  if (style === 'bun') { const b = add(head, new THREE.SphereGeometry(0.19, 20, 14), m); b.position.set(0, 0.5, -0.12); }
  if (style === 'curls') for (let i = 0; i < 7; i++) { const a = -1.4 + i * 0.47; const c = add(head, new THREE.SphereGeometry(0.13, 14, 10), m); c.position.set(Math.sin(a) * 0.48, 0.2 + Math.cos(a) * 0.25, -0.05 + Math.cos(a) * 0.15); }
  if (style === 'long') for (const s of [-1, 1]) { const l = add(head, new THREE.CapsuleGeometry(0.12, 0.45, 4, 12), m); l.position.set(s * 0.44, -0.25, -0.08); }
}
function hatStyle(head, kind, col) {
  if (!kind) return;
  const m = gradientMat(col, new THREE.Color(col).multiplyScalar(0.62).getStyle(), -0.3, 0.4);
  if (kind === 'flat') { // кашкет-«восьмиклинка»
    const d = add(head, new THREE.SphereGeometry(0.57, 40, 20, 0, Math.PI * 2, 0, 0.9), m); d.position.y = 0.04; d.scale.set(1.04, 0.85, 1);
    const br = add(head, new THREE.SphereGeometry(0.3, 24, 12), m); br.scale.set(1.15, 0.16, 0.55); br.position.set(0, 0.33, 0.42);
  } else if (kind === 'bowler' || kind === 'top') {
    const d = add(head, kind === 'top' ? new THREE.CylinderGeometry(0.36, 0.38, 0.7, 40) : new THREE.SphereGeometry(0.4, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), m);
    d.position.y = kind === 'top' ? 0.62 : 0.3;
    const brim = add(head, new THREE.TorusGeometry(0.47, 0.05, 10, 48), m); brim.rotation.x = Math.PI / 2; brim.position.y = 0.3; brim.scale.set(1, 1, 0.8);
    const disc = add(head, new THREE.CylinderGeometry(0.47, 0.47, 0.03, 40), m, { outline: false }); disc.position.y = 0.3;
  } else if (kind === 'bonnet') { // чепчик зі стрічкою
    const d = add(head, new THREE.SphereGeometry(0.58, 40, 20, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, 0, 1.9), m);
    const bow = add(head, new THREE.SphereGeometry(0.09, 12, 10), std('#f1e6cf')); bow.scale.set(1.8, 0.8, 0.8); bow.position.set(0.32, -0.38, 0.32);
  } else if (kind === 'beret') {
    const d = add(head, new THREE.SphereGeometry(0.55, 40, 16), m); d.scale.set(1.08, 0.32, 1); d.position.set(0.06, 0.4, 0); d.rotation.z = -0.15;
  }
}

export function massSpec(o) {
  const T = TYPES[o.T || 'T1'];
  return {
    name: o.name || 'масовка', T, noLegs: !!o.noLegs,
    legR: o.skirt ? 0.03 : 0.075, trousers: o.skirt ? '#2a1d17' : (o.bottom || '#5a5a64'), boots: '#5a2a1c',
    sleeve: o.top, cuff: o.cuff || o.top, cuffAt: [0.85, 0.92],
    torsoMat: () => std(o.top),
    face: { iris: o.iris || '#784e28', brows: o.brows || 'Бр2', browColor: o.browColor || '#3a2418', mouthRest: o.female ? 'Рт3' : (o.mouth || 'Рт1'), eyeV: 0.47, mouthV: 0.26, skin: SKIN, lashes: !!o.female, mustache: o.mustache },
    dress(body, pts, top, T2) {
      if (o.skirt) { // НЖ: спідниця-трапеція до щиколоток
        const w = radiusAt(pts, T2.legs + 0.1) + 0.02;
        add(body, new THREE.LatheGeometry([new THREE.Vector2(w * 1.45, 0.18), new THREE.Vector2(w * 1.2, T2.legs * 0.6), new THREE.Vector2(w, T2.legs + 0.12), new THREE.Vector2(0, T2.legs + 0.15)], 48), std(o.bottom || '#7a6a8a'));
      }
      if (o.apron) { const a = add(body, new THREE.BoxGeometry(0.42, 0.75, 0.03), std('#f1e6cf')); a.position.set(0, T2.legs + 0.2, radiusAt(pts, T2.legs + 0.4) + 0.02); }
      if (o.collar) { const c = add(body, new THREE.TorusGeometry(radiusAt(pts, top - 0.06) * 0.85, 0.04, 8, 32), std(o.collar)); c.rotation.x = Math.PI / 2; c.position.y = top - 0.06; }
    },
    hair: (head) => hairStyle(head, o.hair || 'cap', HAIRC[o.hairColor || 'brown']),
    hat: (head) => hatStyle(head, o.hat, o.hatColor || '#6a5a4a'),
    prop(parent) { const g = new THREE.Group(); parent.add(g); return g; },
  };
}

export { add, std, gradientMat, brass, extr, triShape, radiusAt, canvasTex, plaid, stripes, hairStyle, hatStyle, SKIN, INK };
