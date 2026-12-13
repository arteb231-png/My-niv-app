// Конструктор персонажа, стиль Б «печиво», нативний Three.js (спосіб 2).
// Одиниця = H (діаметр голови). Y угору, фронт персонажа дивиться в +Z.
import * as THREE from 'three';
import { drawFace } from './face.js';

export const INK = 0x2a1d17;
const OUT = 0.022;          // контур: зсув оберненої оболонки вздовж нормалі
const HEAD_Z = 0.62;        // напівоб'єм голови й тулуба
export const CARD_Z = 0.25; // сплющення всієї групи (режим Б)

export const TYPES = {
  1: { h: 1.15, w: 0.86, legs: 1.0, head: 1.0, lean: 0 },
  2: { h: 1.35, w: 0.72, legs: 1.2, head: 1.0, lean: 0 },
  3: { h: 1.10, w: 1.15, legs: 0.8, head: 1.0, lean: 0 },
  4: { h: 0.80, w: 0.75, legs: 0.7, head: 0.95, lean: 0 },
  5: { h: 1.10, w: 0.95, legs: 0.9, head: 1.0, lean: 5 },
};

// Профіль «пенала» (r, z) для Т1
const BASE = [[0.26, 0.93], [0.38, 0.97], [0.42, 1.08], [0.43, 1.30], [0.43, 1.58], [0.42, 1.82], [0.37, 1.97], [0.22, 2.06], [0, 2.09]];

let uid = 0;
const col = (hex) => new THREE.Color(hex);

export function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, ...o });
}
const LATUN = () => std(0xd8b04a, { metalness: 0.55, roughness: 0.28 });
const BLIK = new THREE.MeshBasicMaterial({ color: 0xffffff });
export const INKM = new THREE.MeshBasicMaterial({ color: INK });

const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
outlineMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>\n transformed += normalize(normal) * ${OUT.toFixed(4)};`);
};
outlineMat.customProgramCacheKey = () => 'outline-hull';

function outlined(mesh) {
  const o = new THREE.Mesh(mesh.geometry, outlineMat);
  o.userData.isOutline = true;
  o.castShadow = false;
  mesh.add(o);
  return mesh;
}
export function M(geo, mat, { outline = true, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow;
  if (outline) outlined(m);
  return m;
}

// ---------- матеріали з шейдерами ----------
function headMaterial(skinHex, faceTex) {
  const m = std(skinHex, { roughness: 0.9 });
  const id = ++uid;
  m.userData.faceTex = faceTex;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.faceMap = { value: faceTex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON; uniform sampler2D faceMap;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb *= mix(1.0, 0.82, smoothstep(-0.35, 0.5, vOP.x));
        vec4 fc = texture2D(faceMap, vec2(vOP.x + 0.5, vOP.y + 0.5));
        float fm = clamp((normalize(vON).z - 0.1) / 0.2, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb, fc.a * fm);`);
  };
  m.customProgramCacheKey = () => 'face-' + id;
  return m;
}

function gradMaterial(light, dark, { x0 = -0.15, x1 = 0.35, rough = 0.6, side = THREE.FrontSide } = {}) {
  const m = std(light, { roughness: rough, side });
  const id = ++uid;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.cL = { value: col(light) };
    sh.uniforms.cD = { value: col(dark) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP; uniform vec3 cL; uniform vec3 cD;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb = mix(cL, cD, smoothstep(${x0.toFixed(3)}, ${x1.toFixed(3)}, vOP.x));`);
  };
  m.customProgramCacheKey = () => 'grad-' + id;
  return m;
}

// ---------- фактури ----------
function ribNormalMap(rep = 48) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 4;
  const g = c.getContext('2d');
  for (let x = 0; x < 64; x++) {
    const s = Math.sin((x / 64) * Math.PI * 2);
    const n = new THREE.Vector3(s * 0.9, 0, 1).normalize();
    g.fillStyle = `rgb(${Math.round((n.x * 0.5 + 0.5) * 255)},128,${Math.round((n.z * 0.5 + 0.5) * 255)})`;
    g.fillRect(x, 0, 1, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, 1);
  return t;
}
function dotsMap(base, dot, rep = [14, 3]) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  g.fillStyle = dot;
  for (const [x, y] of [[32, 32], [96, 96]]) { g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  return t;
}
function denimMap(base) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let i = -128; i < 256; i += 6) {
    g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 6);
  return t;
}

// ---------- допоміжне ----------
function tubeAlong(points, r, mat, opts) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return M(new THREE.TubeGeometry(curve, 32, r, 14, false), mat, opts);
}
function alignY(obj, dir) {
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
}
export function blik(parent, pos, r = 0.013) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), BLIK);
  b.position.copy(pos); parent.add(b); return b;
}
function spherePt(r, theta, phi) {
  return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(theta), r * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta));
}
function arcTube(r, theta, phi0, phi1, rad, mat) {
  const pts = [];
  for (let i = 0; i <= 24; i++) pts.push(spherePt(r, theta, phi0 + (phi1 - phi0) * (i / 24)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, rad, 8, false), mat);
  return m;
}
function hlArc(R, rho, a0, a1, rad, mat) {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const a = a0 + (a1 - a0) * (i / 20), x = rho * Math.cos(a), y = rho * Math.sin(a);
    pts.push(new THREE.Vector3(x, y, Math.sqrt(Math.max(0, R * R - x * x - y * y)) + 0.01));
  }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, rad, 8, false), mat);
}
function lighten(hex, k) {
  const c = col(hex); const w = col(0xffffff); return c.lerp(w, k);
}

// ---------- збирання ----------
export function buildCharacter(spec, { expression = 'нейтральна', headOnly = false } = {}) {
  const T = { ...TYPES[spec.t || 1] };
  if (spec.fit === 3) T.w *= 1.15;
  if (spec.fit === 1) T.w *= 0.94;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  root.userData.spec = spec;

  const bottom = T.legs - 0.07;
  const sx = T.w / 0.86, sy = T.h / 1.15;
  const prof = BASE.map(([r, z]) => new THREE.Vector2(r * sx, bottom + (z - 0.93) * sy));
  const smooth = new THREE.SplineCurve(prof).getPoints(64);
  const torsoTop = smooth[smooth.length - 1].y;
  const torsoR = (y) => { // радіус профілю на висоті y
    for (let i = 1; i < smooth.length; i++) if (smooth[i].y >= y) {
      const a = smooth[i - 1], b = smooth[i], t = (y - a.y) / Math.max(1e-6, b.y - a.y);
      return a.x + (b.x - a.x) * t;
    }
    return 0;
  };
  const frontZ = (y) => torsoR(y) * HEAD_Z;

  const headK = T.head;
  const headY = torsoTop + 0.40 * headK;

  // ---- Голова ----
  const headG = new THREE.Group();
  headG.position.set(0, headY, 0);
  headG.scale.set(headK, headK, headK * HEAD_Z);
  const faceCanvas = document.createElement('canvas');
  drawFace(faceCanvas, { ...spec.face, skinFace: spec.skinFaceHex }, expression);
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 8;
  const headMat = headMaterial(spec.skin, faceTex);
  const head = M(new THREE.SphereGeometry(0.5, 64, 32), headMat);
  head.userData.isHead = true;
  headG.add(head);
  root.userData.head = head; root.userData.headG = headG; root.userData.faceCanvas = faceCanvas;
  root.userData.setExpression = (name, opts) => {
    drawFace(faceCanvas, { ...spec.face, skinFace: spec.skinFaceHex }, name, opts);
    faceTex.needsUpdate = true;
  };
  buildHair(headG, spec);
  if (spec.hat) buildHat(headG, spec);
  body.add(headG);

  if (headOnly) {
    // плечі для портрета виразів
    const sh = M(new THREE.LatheGeometry(smooth.filter((p) => p.y > torsoTop - 0.45), 48), std(spec.top), { shadow: false });
    sh.scale.z = HEAD_Z; body.add(sh);
    root.scale.z = CARD_Z;
    root.userData.headY = headY; root.userData.height = headY + 0.5 * headK;
    return root;
  }

  // ---- Тулуб ----
  const topOpts = { roughness: 0.85 };
  if (spec.fabric === 'rib') { topOpts.normalMap = ribNormalMap(56); topOpts.normalScale = new THREE.Vector2(0.7, 0.7); }
  const topMat = std(spec.top, topOpts);
  const torso = M(new THREE.LatheGeometry([new THREE.Vector2(0, bottom), ...smooth], 64), topMat);
  torso.scale.z = HEAD_Z;
  body.add(torso);

  // горло / комірець
  if (spec.collar === 'turtle') {
    const neck = M(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 32), std(spec.top, topOpts));
    neck.position.y = torsoTop - 0.02; neck.scale.z = HEAD_Z; body.add(neck);
  }
  if (spec.collar === 'peter') {
    for (const s of [-1, 1]) {
      const c = M(new THREE.SphereGeometry(0.13, 24, 12), std(spec.accent));
      c.scale.set(1.1, 0.45, 0.5); c.rotation.z = s * 0.35;
      c.position.set(s * 0.1, torsoTop - 0.1, frontZ(torsoTop - 0.1) + 0.02); body.add(c);
    }
  }
  if (spec.collar === 'lapel') {
    for (const s of [-1, 1]) {
      const c = M(new THREE.ConeGeometry(0.1, 0.32, 3), std(spec.top2 || spec.top));
      c.rotation.z = Math.PI + s * 0.35; c.scale.z = 0.3;
      c.position.set(s * 0.12, torsoTop - 0.25, frontZ(torsoTop - 0.25) + 0.015); body.add(c);
    }
    // водолазка під курткою
    const inner = M(new THREE.CylinderGeometry(0.12, 0.2, 0.42, 24), std(spec.inner));
    inner.position.set(0, torsoTop - 0.17, 0.02); inner.scale.z = HEAD_Z * 1.12; body.add(inner);
    const neck = M(new THREE.CylinderGeometry(0.15, 0.17, 0.12, 24), std(spec.inner));
    neck.position.y = torsoTop; neck.scale.z = HEAD_Z; body.add(neck);
  }
  if (spec.apron) {
    // фартух: нагрудник + спідничка (одна фігура), лямка на шию, кишеня, зав'язки
    const yTop = torsoTop - 0.3, yBot = bottom - 0.32, yW = bottom + 0.42;
    const sh = new THREE.Shape();
    const bw = 0.17, ww = 0.31, hw = 0.34, r = 0.05;
    sh.moveTo(-bw, yTop); sh.lineTo(bw, yTop);
    sh.quadraticCurveTo(bw + 0.02, yW + 0.12, ww, yW);
    sh.lineTo(hw, yBot + r); sh.quadraticCurveTo(hw, yBot, hw - r, yBot);
    sh.lineTo(-hw + r, yBot); sh.quadraticCurveTo(-hw, yBot, -hw, yBot + r);
    sh.lineTo(-ww, yW); sh.quadraticCurveTo(-bw - 0.02, yW + 0.12, -bw, yTop);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    const z0 = Math.max(frontZ(yW), frontZ(bottom + 0.5)) + 0.004;
    const apM = std(spec.apron, { roughness: 0.95 });
    const ap = M(geo, apM); ap.position.z = z0; body.add(ap);
    const dark = col(spec.apron).multiplyScalar(0.82);
    const pk = new THREE.Shape(); const px = 0.13, py0 = yW - 0.32, py1 = yW - 0.12;
    pk.moveTo(-px, py1); pk.lineTo(px, py1); pk.lineTo(px, py0 + 0.03); pk.quadraticCurveTo(px, py0, px - 0.03, py0);
    pk.lineTo(-px + 0.03, py0); pk.quadraticCurveTo(-px, py0, -px, py0 + 0.03); pk.closePath();
    const pocket = M(new THREE.ShapeGeometry(pk), std(dark), { outline: false, shadow: false });
    pocket.position.z = z0 + 0.03; body.add(pocket);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.008, py1 - py0, 0.004), INKM);
    seam.position.set(0, (py0 + py1) / 2, z0 + 0.034); body.add(seam);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(2 * ww + 0.06, 0.035, 0.01), std(dark));
    tie.position.set(0, yW, z0 + 0.03); body.add(tie);
    for (const sgn of [-1, 1]) {
      const strap = tubeAlong([[sgn * bw * 0.8, yTop, z0 + 0.01], [sgn * 0.16, torsoTop - 0.08, frontZ(torsoTop - 0.1) + 0.02], [sgn * 0.12, torsoTop + 0.04, 0.05]], 0.016, std(dark), { outline: false });
      body.add(strap);
    }
  }
  // ---- Низ ----
  const legX = 0.13 * Math.min(1.25, sx);
  let legTopY = bottom + 0.08;
  if (spec.bottom === 'pants' || spec.bottom === 'jeans') {
    const opts = spec.bottom === 'jeans' ? { map: denimMap(spec.bottomColor) } : {};
    const pm = std(spec.bottom === 'jeans' ? 0xffffff : spec.bottomColor, opts);
    const hip = M(new THREE.CylinderGeometry(torsoR(bottom + 0.05) * 0.95, 0.24 * sx, 0.28, 40), pm);
    hip.position.y = bottom; hip.scale.z = HEAD_Z; body.add(hip);
    for (const s of [-1, 1]) {
      const len = bottom - 0.24;
      const leg = M(new THREE.CylinderGeometry(0.105, 0.09, len, 24), pm);
      leg.position.set(s * legX, 0.24 + len / 2, 0); leg.scale.z = 0.8; body.add(leg);
    }
    legTopY = 0.26;
  }
  if (spec.bottom === 'skirt') {
    const top = bottom + 0.24, len = spec.skirtLen || 0.58, r0 = torsoR(top) + 0.012, fl = spec.flare || 1.3;
    const pts = [[r0 * 0.97, top + 0.02], [r0, top], [r0 * 1.06, top - len * 0.25], [r0 * (1 + (fl - 1) * 0.6), top - len * 0.65], [r0 * fl, top - len]]
      .map(([r, y]) => new THREE.Vector2(r, y));
    const sm = new THREE.SplineCurve(pts).getPoints(40);
    const skMat = std(0xffffff, { map: dotsMap(spec.bottomColor, spec.dotColor || '#d8403a'), side: THREE.DoubleSide });
    const sk = M(new THREE.LatheGeometry(sm, 64), skMat);
    sk.scale.z = HEAD_Z; body.add(sk);
    // пояс + пряжка
    const belt = M(new THREE.CylinderGeometry(r0 + 0.008, r0 + 0.008, 0.06, 48), std(spec.beltColor || 0x6e3820));
    belt.position.y = top - 0.01; belt.scale.z = HEAD_Z; body.add(belt);
    root.userData.skirtTop = top; root.userData.skirtR = r0;
    legTopY = top - len + 0.05;
  }
  // ноги-лінії (без колін) і черевики-капсули
  for (const s of [-1, 1]) {
    const y0 = Math.min(legTopY, bottom + 0.08), y1 = 0.1;
    const len = y0 - y1;
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.013, len, 12), INKM);
    l.position.set(s * legX, y1 + len / 2, 0); l.castShadow = true; body.add(l);
    const shoe = M(new THREE.CapsuleGeometry(0.06, 0.17, 6, 16), std(spec.shoe || 0x5a2a1c, { roughness: 0.45 }));
    shoe.rotation.z = Math.PI / 2;
    shoe.position.set(s * (legX + 0.06), 0.06, 0.02); body.add(shoe);
    blik(shoe, new THREE.Vector3(0.025, -0.03 * s, 0.05), 0.009).visible = !spec.masovka;
  }

  // ---- Руки ----
  const shoulderY = torsoTop - 0.2 * sy;
  for (const s of [-1, 1]) {
    const pose = (spec.poses && spec.poses[s > 0 ? 'L' : 'R']) || 'down';
    buildArm(body, spec, s, pose, { T, torsoTop, shoulderY, sx, sy, torsoR });
  }

  // ---- Деталі з бликом ----
  for (const d of spec.details || []) addDetail(body, d, { torsoTop, bottom, frontZ, torsoR, root });
  root.userData.body = body;

  // контактна тінь (м'яка пляма)
  const shadowTex = blobTexture();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * Math.max(1, sx), 0.9), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.scale.y = 1 / CARD_Z * 0.5; blob.position.y = 0.003; blob.userData.isBlob = true;
  root.add(blob);

  if (T.lean) body.rotation.x = THREE.MathUtils.degToRad(T.lean);
  root.scale.z = CARD_Z;
  root.userData.headY = headY;
  root.userData.height = headY + 0.5 * headK;
  return root;
}

function buildArm(body, spec, s, pose, { T, torsoTop, shoulderY, sx, sy, torsoR }) {
  const sw = torsoR(shoulderY) - 0.06;
  const S = new THREE.Vector3(s * sw, shoulderY, 0);
  let E, W;
  const armG = new THREE.Group(); armG.position.copy(S); body.add(armG);
  const inner = new THREE.Group(); inner.position.copy(S).negate(); armG.add(inner);
  body.userData['arm' + (s > 0 ? 'L' : 'R')] = { g: armG, inner, shoulder: S.clone() };
  if (pose === 'phone') {
    E = new THREE.Vector3(s * (sw + 0.16), shoulderY - 0.48, 0.02);
    W = new THREE.Vector3(s * (sw + 0.3), shoulderY - 0.18, 0.1);
  } else if (pose === 'hip') {
    E = new THREE.Vector3(s * (sw + 0.3), shoulderY - 0.35, 0);
    W = new THREE.Vector3(s * (sw + 0.04), shoulderY - 0.66, 0.04);
  } else {
    E = new THREE.Vector3(s * (sw + 0.1), shoulderY - 0.42, 0);
    W = new THREE.Vector3(s * (sw + 0.12), shoulderY - 0.84 * Math.max(0.9, sy), 0.03);
  }
  const sleeveMat = std(spec.sleeve || spec.top, spec.fabric === 'rib' ? { normalMap: ribNormalMap(10) } : {});
  const sleeveR = spec.sleeveR || 0.062;
  const cuffType = spec.cuff || 'rib';
  let cuffAt = W, prev = E;
  if (cuffType === 'rolled') { // Р3: рукав до ліктя, далі передпліччя
    inner.add(tubeAlong([S.toArray(), S.clone().lerp(E, 0.6).toArray(), E.toArray()], sleeveR, sleeveMat));
    const roll = M(new THREE.TorusGeometry(sleeveR + 0.005, 0.025, 10, 24), std(spec.sleeve || spec.top));
    roll.position.copy(E); alignY(roll, new THREE.Vector3(0, 0, 1)); roll.rotation.x = Math.PI / 2; inner.add(roll);
    inner.add(tubeAlong([E.toArray(), W.toArray()], 0.04, std(spec.skin)));
  } else {
    inner.add(tubeAlong([S.toArray(), E.toArray(), W.toArray()], sleeveR, sleeveMat));
    const sph = M(new THREE.SphereGeometry(sleeveR, 16, 12), sleeveMat); sph.position.copy(S); inner.add(sph);
  }
  const dir = W.clone().sub(prev).normalize();
  // манжет
  const cr = cuffType === 'turn' ? sleeveR + 0.018 : cuffType === 'wide' ? sleeveR + 0.03 : sleeveR + 0.006;
  const cuffCol = cuffType === 'turn' ? (spec.cuffColor || spec.accent) : (spec.cuffColor || spec.sleeve || spec.top);
  if (cuffType !== 'rolled') {
    const cuff = M(new THREE.CylinderGeometry(cr, cr * (cuffType === 'wide' ? 1.15 : 1), 0.07, 24), std(cuffCol, spec.fabric === 'rib' ? { normalMap: ribNormalMap(14) } : {}));
    cuff.position.copy(cuffAt); alignY(cuff, dir); inner.add(cuff);
  }
  // рукавичка: овал 0.17 + кулька-палець
  const gm = std(0xfaf6ee, { roughness: 0.6 });
  const glove = M(new THREE.SphereGeometry(0.085, 24, 16), gm);
  glove.scale.set(0.95, 1.1, 0.85);
  const gp = cuffAt.clone().add(dir.clone().multiplyScalar(0.1));
  glove.position.copy(gp); inner.add(glove);
  const thumb = M(new THREE.SphereGeometry(0.034, 12, 10), gm);
  thumb.position.copy(gp).add(new THREE.Vector3(-s * 0.075, 0.02, 0.02)); inner.add(thumb);
  if (pose === 'phone') body.userData.phoneSide = s > 0 ? 'L' : 'R';
  body.userData['hand' + (s > 0 ? 'L' : 'R')] = gp.clone();
  body.userData['wrist' + (s > 0 ? 'L' : 'R')] = { pos: cuffAt.clone(), dir };
}

function addDetail(body, d, { torsoTop, bottom, frontZ, torsoR, root }) {
  const L = LATUN();
  if (d.type === 'pin') {
    const p = M(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 24), L);
    p.rotation.x = Math.PI / 2; p.position.set(d.x, d.y, frontZ(d.y) + 0.012); body.add(p);
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.026, 20), std(d.color || 0xd8403a));
    c.position.set(d.x, d.y, frontZ(d.y) + 0.023); body.add(c);
    blik(body, new THREE.Vector3(d.x + 0.018, d.y + 0.02, frontZ(d.y) + 0.026), 0.009);
  }
  if (d.type === 'buttons') {
    for (let i = 0; i < d.n; i++) {
      const y = d.y - i * d.step;
      const b = M(new THREE.SphereGeometry(0.03, 16, 10), d.latun ? L : std(d.color));
      b.scale.z = 0.5; b.position.set(d.x || 0, y, frontZ(y) + 0.01); body.add(b);
      blik(body, new THREE.Vector3((d.x || 0) + 0.01, y + 0.012, frontZ(y) + 0.028), 0.008);
    }
  }
  if (d.type === 'buckle') {
    const y = root.userData.skirtTop - 0.01, z = root.userData.skirtR * HEAD_Z + 0.012;
    const b = M(new THREE.BoxGeometry(0.11, 0.08, 0.02), L); b.position.set(0, y, z); body.add(b);
    blik(body, new THREE.Vector3(0.03, y + 0.02, z + 0.012), 0.009);
  }
  if (d.type === 'brooch') {
    const b = M(new THREE.SphereGeometry(0.035, 16, 10), L); b.scale.z = 0.5;
    b.position.set(d.x, d.y, frontZ(d.y) + 0.03); body.add(b);
    blik(body, new THREE.Vector3(d.x + 0.012, d.y + 0.012, frontZ(d.y) + 0.05), 0.009);
  }
  if (d.type === 'watch') {
    const w = body.userData['wrist' + d.side];
    const body0 = body; body = body0.userData['arm' + d.side].inner;
    const ring = M(new THREE.TorusGeometry(0.07, 0.016, 10, 24), std(0x6e3820));
    ring.position.copy(w.pos).add(w.dir.clone().multiplyScalar(-0.06));
    alignY(ring, new THREE.Vector3(0, 0, 1)); ring.lookAt(ring.position.clone().add(w.dir)); body.add(ring);
    const face = M(new THREE.CylinderGeometry(0.035, 0.035, 0.016, 20), L);
    face.position.copy(ring.position).add(new THREE.Vector3(0, 0, 0.07)); face.rotation.x = Math.PI / 2; body.add(face);
    blik(body, face.position.clone().add(new THREE.Vector3(0.012, 0.012, 0.012)), 0.009);
  }
  if (d.type === 'phone') {
    const side = d.side || body.userData.phoneSide;
    const hp = body.userData['hand' + side];
    const arm = body.userData['arm' + side];
    const g = new THREE.Group();
    const ph = M(new THREE.BoxGeometry(0.13, 0.23, 0.03), std(0x2a2d36, { roughness: 0.3 }));
    g.add(ph);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.195), new THREE.MeshBasicMaterial({ color: 0xbfe3ff }));
    scr.position.z = 0.0155; g.add(scr);
    // «бульбашки» повідомлень на екрані
    for (const [x, y, w, c] of [[-0.015, 0.05, 0.06, 0xffffff], [0.015, 0.0, 0.06, 0x2f5fa8], [-0.012, -0.05, 0.07, 0xffffff]]) {
      const bb = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.032), new THREE.MeshBasicMaterial({ color: c }));
      bb.position.set(x, y, 0.0165); g.add(bb);
    }
    blik(g, new THREE.Vector3(0.04, 0.09, 0.02), 0.01);
    g.position.copy(hp).add(new THREE.Vector3(0, 0.12, 0.09));
    g.rotation.z = -0.12;
    arm.inner.add(g);
    root.userData.phone = { g, scr };
  }
  if (d.type === 'bag') {
    const hp = body.userData['hand' + d.side];
    body = body.userData['arm' + d.side].inner;
    const bag = M(new THREE.BoxGeometry(0.34, 0.26, 0.1), std(d.color));
    bag.position.copy(hp).add(new THREE.Vector3(0, -0.2, 0.02)); body.add(bag);
    const strap = tubeAlong([[hp.x - 0.1, hp.y - 0.08, 0.02], [hp.x, hp.y + 0.02, 0.03], [hp.x + 0.1, hp.y - 0.08, 0.02]], 0.014, std(0x6e3820), { outline: false });
    body.add(strap);
    const clasp = M(new THREE.BoxGeometry(0.06, 0.04, 0.02), LATUN());
    clasp.position.copy(bag.position).add(new THREE.Vector3(0, 0.04, 0.06)); body.add(clasp);
    blik(body, clasp.position.clone().add(new THREE.Vector3(0.015, 0.01, 0.012)), 0.008);
  }
  if (d.type === 'cup') {
    const hp = body.userData['hand' + d.side];
    body = body.userData['arm' + d.side].inner;
    const g = new THREE.Group();
    const cupM = std(0xe3a98e, { roughness: 0.4 });
    g.add(M(new THREE.CylinderGeometry(0.075, 0.058, 0.12, 24), cupM));
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.066, 24), std(0x6e3820));
    coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.055; g.add(coffee);
    const handle = M(new THREE.TorusGeometry(0.035, 0.012, 8, 16), cupM); handle.position.x = -d.side_s * 0.085; g.add(handle);
    const saucer = M(new THREE.CylinderGeometry(0.12, 0.09, 0.02, 24), cupM); saucer.position.y = -0.07; g.add(saucer);
    g.position.copy(hp).add(new THREE.Vector3(0, 0.13, 0.06));
    body.add(g);
  }
  if (d.type === 'zip') {
    const z = new THREE.Mesh(new THREE.BoxGeometry(0.018, torsoTop - bottom - 0.45, 0.01), INKM);
    z.position.set(0, (torsoTop + bottom) / 2 - 0.15, frontZ(bottom + 0.6) + 0.006); body.add(z);
  }
}

// ---------- зачіски ----------
function buildHair(headG, spec) {
  const H = spec.hair; if (!H) return;
  const mat = gradMaterial(H.light, H.dark, { side: THREE.DoubleSide });
  const add = (geo, o = {}) => { const m = M(geo, mat, o); headG.add(m); return m; };
  const edgeMat = INKM;
  const hl = new THREE.MeshBasicMaterial({ color: lighten(H.light, 0.45) });
  const PI = Math.PI, F = PI / 2;

  if (H.style === 'curls') {
    add(new THREE.SphereGeometry(0.535, 64, 32, 0, 2 * PI, 0, 0.32 * PI));
    add(new THREE.SphereGeometry(0.53, 64, 32, PI - 0.55, PI + 1.1, 0, 0.6 * PI));
    const bumps = [];
    for (let i = 0; i <= 8; i++) bumps.push([0.32 * PI - (i % 2) * 0.03 * PI, F - 1.45 + i * (2.9 / 8), 0.08]);
    for (let i = 0; i < 7; i++) bumps.push([0.17 * PI, F - 1.6 + i * (3.2 / 6), 0.09]);
    for (let i = 0; i < 4; i++) bumps.push([0.06 * PI, i * PI / 2, 0.08]);
    for (const s of [-1, 1]) for (const th of [0.48, 0.58]) bumps.push([th * PI, F + s * 1.55, 0.08]);
    for (const [th, ph, r] of bumps) {
      const g = new THREE.SphereGeometry(r, 20, 14);
      const p = spherePt(0.53, th, ph); g.translate(p.x, p.y, p.z);
      add(g);
    }
    headG.add(hlArc(0.62, 0.5, 1.95, 2.45, 0.016, hl));
  }
  if (H.style === 'bob') {
    add(new THREE.SphereGeometry(0.535, 64, 32, 0, 2 * PI, 0, 0.31 * PI));
    add(new THREE.SphereGeometry(0.545, 64, 32, PI - 0.5, PI + 1.0, 0.0, 0.7 * PI));
    headG.add(arcTube(0.537, 0.31 * PI, F - 1.15, F + 1.15, 0.011, edgeMat));
    headG.add(hlArc(0.545, 0.44, 1.9, 2.5, 0.015, hl));
  }
  if (H.style === 'waves') {
    add(new THREE.SphereGeometry(0.535, 64, 32, 0, 2 * PI, 0, 0.3 * PI));
    add(new THREE.SphereGeometry(0.545, 64, 32, PI - 0.55, PI + 1.1, 0, 0.84 * PI));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const g = new THREE.SphereGeometry(0.075, 16, 12);
      const p = spherePt(0.54, 0.84 * PI, F + s * (1.35 + i * 0.35)); g.translate(p.x, p.y - 0.02, p.z);
      add(g);
    }
    headG.add(arcTube(0.537, 0.3 * PI, F - 1.1, F + 1.1, 0.011, edgeMat));
    headG.add(hlArc(0.545, 0.47, 2.55, 2.95, 0.015, hl));
  }
  if (H.style === 'spiky') {
    add(new THREE.SphereGeometry(0.53, 48, 24, 0, 2 * PI, 0, 0.33 * PI));
    add(new THREE.SphereGeometry(0.528, 48, 24, PI - 0.75, PI + 1.5, 0, 0.6 * PI));
    for (let i = 0; i < 9; i++) {
      const th = 0.12 * PI + (i % 3) * 0.08 * PI, ph = F - 1.2 + (i / 8) * 2.4;
      const p = spherePt(0.54, th, ph);
      const g = new THREE.ConeGeometry(0.05, 0.13, 10);
      const m = add(g); m.position.copy(p); alignY(m, p);
    }
    headG.add(arcTube(0.532, 0.33 * PI, F - 1.15, F + 1.15, 0.011, edgeMat));
  }
}

function buildHat(headG, spec) {
  const h = spec.hat;
  if (h.type === 'beret') {
    const g = new THREE.Group();
    const m = gradMaterial(h.light, h.dark, { x0: -0.4, x1: 0.5, rough: 0.9 });
    const b = M(new THREE.SphereGeometry(0.4, 48, 24), m);
    b.scale.set(1.3, 0.36, 1.2); g.add(b);
    const band = M(new THREE.TorusGeometry(0.42, 0.03, 10, 48), std(h.dark));
    band.rotation.x = Math.PI / 2; band.position.y = -0.08; g.add(band);
    const stem = M(new THREE.CylinderGeometry(0.02, 0.03, 0.07, 10), std(h.dark)); stem.position.y = 0.16; g.add(stem);
    const hlm = new THREE.MeshBasicMaterial({ color: lighten(h.light, 0.4) });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.016, 8, 24, 0.8), hlm);
    arc.rotation.z = 1.75; arc.position.set(0.02, -0.17, 0.47); arc.scale.set(1.3, 0.55, 1); g.add(arc);
    g.position.set(0.07, 0.36, 0.0); g.rotation.z = -0.22;
    headG.add(g);
  }
}

let _blob;
function blobTexture() {
  if (_blob) return _blob;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(42,29,23,0.55)'); gr.addColorStop(0.5, 'rgba(42,29,23,0.25)'); gr.addColorStop(1, 'rgba(42,29,23,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  _blob = new THREE.CanvasTexture(c); _blob.colorSpace = THREE.SRGBColorSpace;
  return _blob;
}
