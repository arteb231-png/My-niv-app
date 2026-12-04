// 2.5D-манекен за книгою стилю, редакція 10 (§2, §2.5а).
// Усі розміри задано в H (висота голови з волоссям); зріст ≈ 2.7 H.
// Об'єм + контур «вивернутою оболонкою» + toon-рампа від нормалей + rim.
// Використання: const hero = makeChar25(THREE, { H: 0.6, colors: {...} });
//               scene.add(hero.root); щокадру hero.pose({...}); hero.face({...});

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const LINE = '#2a1d17';

// ---------- спільні ресурси ----------
export function makeToonKit(THREE) {
  // Рампа §2.4: світло 1.0 → тінь (≈ −22 % у кадрі з заповненням) → оклюзія. Перехід м'який, але чіткий.
  const n = 64, d = new Uint8Array(n * 4);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    const v = 0.22 + 0.26 * sm(0.18, 0.24, x) + 0.52 * sm(0.47, 0.53, x);
    d.set([v * 255, v * 255, v * 255, 255], i * 4);
  }
  const ramp = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
  ramp.generateMipmaps = false; ramp.needsUpdate = true;

  // Rim (§2.4): тонка світла смуга по силуету з боку світла. Напрямок задається у view-space щокадру.
  const rim = { uRim: { value: new THREE.Color('#ffd9a8') }, uRimDir: { value: new THREE.Vector3(-1, 0.3, 0) }, uRimK: { value: 0.55 } };

  function toon(color, extra = {}) {
    const { rim: useRim = true, ...rest } = extra;
    const m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: ramp, ...rest });
    if (!useRim) return m; // дрібні деталі (ніс, пальці) без rim — інакше «світиться диск»
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, rim);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform vec3 uRimDir; uniform float uRimK;')
        .replace('#include <opaque_fragment>', `
          {
            vec3 vdir = normalize(vViewPosition);
            float ndv = 1.0 - clamp(dot(normal, vdir), 0.0, 1.0);
            float side = clamp(dot(normal, normalize(uRimDir)) * 1.6 + 0.2, 0.0, 1.0);
            float r = smoothstep(0.58, 0.66, ndv) * side;
            outgoingLight += uRim * r * uRimK * (0.6 + 0.4 * diffuseColor.rgb);
          }
          #include <opaque_fragment>`);
    };
    return m;
  }

  // Лінія §2.2: колір #2a1d17, товщина від об'єму (зсув по нормалях), лише задні грані.
  const lineMats = new Map();
  function lineMat(w) {
    const k = w.toFixed(4);
    if (lineMats.has(k)) return lineMats.get(k);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(LINE), side: THREE.BackSide });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${k};`);
    };
    m.customProgramCacheKey = () => 'line' + k;
    lineMats.set(k, m);
    return m;
  }
  return { THREE, ramp, rim, toon, lineMat };
}

// Згладжені нормалі для оболонки контуру (щоб лінія не рвалась на швах і ребрах).
export function outlineGeo(geo) {
  let g = geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  return g;
}

// Меш + контур. w — товщина лінії у світових одиницях (≈ 0.03 H для зовнішнього контуру).
export function inked(kit, geo, mat, w, { cast = true } = {}) {
  const THREE = kit.THREE;
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = true;
  if (w > 0) {
    const o = new THREE.Mesh(outlineGeo(geo), kit.lineMat(w));
    o.castShadow = false; o.receiveShadow = false;
    m.add(o);
  }
  return m;
}

// ---------- голова-«подушка» (§2.1): суперeліпсоїд, опукле обличчя ----------
function headShape(H) {
  const W = 1.08 * H, Hh = 1.0 * H, D = 0.85 * H;
  const nXZ = 2.7;
  // повертає точку поверхні в напрямку (x,y,z) одиничного вектора
  return function (x, y, z) {
    const nY = y > 0 ? 3.4 : 2.4; // плаский верх, м'яке широке підборіддя
    const s = Math.pow(Math.pow(Math.abs(x), nXZ) + Math.pow(Math.abs(y), nY) + Math.pow(Math.abs(z), nXZ), 1 / 3);
    let px = x / s * W / 2, py = y / s * Hh / 2, pz = z / s * D / 2;
    // щоки: опуклість ≈ 0.08 H у нижній половині обличчя
    if (pz > 0) {
      const yy = py / H, xx = px / H;
      const cheek = Math.exp(-Math.pow((yy + 0.2) / 0.16, 2)) * Math.exp(-Math.pow((Math.abs(xx) - 0.26) / 0.2, 2));
      pz += 0.07 * H * cheek * Math.min(1, pz / (0.15 * H));
    }
    return [px, py, pz];
  };
}

function buildHeadGeo(THREE, H, seg = 72) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
  const f = headShape(H);
  const p = g.attributes.position, uv = g.attributes.uv;
  const W = 1.08 * H;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = f(p.getX(i), p.getY(i), p.getZ(i));
    p.setXYZ(i, x, y, z);
    // фронтальна проєкція: риси — малюнок на опуклій поверхні (§2.3)
    if (z > -0.05 * H) uv.setXY(i, x / W + 0.5, y / H + 0.5);
    else uv.setXY(i, 0.01, 0.01);
  }
  g.computeVertexNormals();
  // стилізовані нормалі: змішуємо з еліпсоїдними, щоб тінь не різала обличчя на плями
  const n = g.attributes.normal, v = new THREE.Vector3(), e = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.set(n.getX(i), n.getY(i), n.getZ(i));
    e.set(p.getX(i) / (0.54 * H) ** 2, p.getY(i) / (0.5 * H) ** 2, p.getZ(i) / (0.43 * H) ** 2).normalize();
    v.lerp(e, 0.5).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

// ---------- обличчя: канва з рисами (§2.3) ----------
function makeFace(THREE, H, C) {
  const S = 1024;
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const W = 1.08 * H;
  // H-координати голови (центр 0, x вправо від глядача, y вгору) → пікселі канви
  const X = (x) => (x * H / W + 0.5) * S;
  const Y = (y) => (0.5 - y) * S;
  const L = (w) => w * H / W * S; // довжина в H → px (по x)
  const lw = 0.042 * 0.55; // внутрішні лінії 55 % від контуру

  function ell(cx, cy, rx, ry, fill, rot = 0) { g.beginPath(); g.ellipse(X(cx), Y(cy), L(rx), L(ry), rot, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }

  function draw(st) {
    const ex = st.ex || 'calm';
    const lx = (st.lx || 0) * 0.035, ly = (st.ly || 0) * 0.025;
    const blink = st.blink || 0;
    const hiSide = st.lightSide || -1; // −1: ключ ліворуч у кадрі
    g.fillStyle = C.skin; g.fillRect(0, 0, S, S);
    // смуга оклюзії на лобі під чубчиком і крисами (3-й тон рампи, м'який край)
    { const gr = g.createLinearGradient(0, Y(0.5), 0, Y(0.12)); gr.addColorStop(0, shadeA(C.skin, 0.62, 1)); gr.addColorStop(0.65, shadeA(C.skin, 0.75, 0.9)); gr.addColorStop(1, shadeA(C.skin, 0.8, 0)); g.fillStyle = gr; g.fillRect(0, 0, S, Y(0.12)); }

    // рум'янець: м'які овали без контуру
    const blushK = { calm: 0.4, smile: 0.55, laugh: 0.6, sly: 0.45, surprise: 0.35 }[ex] ?? 0;
    for (const sx of [-1, 1]) {
      const cx = sx * 0.27, cy = -0.2;
      const r = g.createRadialGradient(X(cx), Y(cy), 0, X(cx), Y(cy), L(0.13));
      r.addColorStop(0, hexA(C.blush, blushK)); r.addColorStop(1, hexA(C.blush, 0));
      g.fillStyle = r; g.beginPath(); g.ellipse(X(cx), Y(cy), L(0.15), L(0.1), 0, 0, Math.PI * 2); g.fill();
    }

    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = LINE;

    // очі: вертикальні темні овали, низько (57 % від маківки), широко (0.38 H)
    const eyeY = 0.5 - 0.57;
    for (const sx of [-1, 1]) {
      const cx = sx * 0.19 + lx, cy = eyeY + ly;
      if (ex === 'laugh') { // очі-дужки
        g.lineWidth = L(0.035); g.beginPath();
        g.moveTo(X(cx - 0.055), Y(cy - 0.01)); g.quadraticCurveTo(X(cx), Y(cy + 0.07), X(cx + 0.055), Y(cy - 0.01)); g.stroke();
        continue;
      }
      if (ex === 'surprise') { // «блюдця» з відблиском
        ell(cx, cy, 0.085, 0.1, '#fffaf2');
        g.lineWidth = L(0.02); g.beginPath(); g.ellipse(X(cx), Y(cy), L(0.085), L(0.1), 0, 0, Math.PI * 2); g.stroke();
        ell(cx + lx * 0.6, cy, 0.035, 0.045, LINE);
        ell(cx + lx * 0.6 + hiSide * 0.012, cy + 0.018, 0.012, 0.012, '#ffffff');
        continue;
      }
      let ry = 0.065 * (1 - blink * 0.92);
      if (ex === 'sly' && sx === 1) ry *= 0.55;
      if (ex === 'sly' && sx === -1) ry *= 0.8;
      ell(cx, cy, 0.045, ry, LINE);
      if (blink < 0.5) ell(cx + hiSide * 0.016, cy + ry * 0.45, 0.014, 0.016 * (1 - blink), '#ffffff');
      if ((ex === 'sly') && blink < 0.5) { // напівзакрите повіко
        g.fillStyle = C.skin; g.fillRect(X(cx - 0.06), Y(cy + ry + 0.01), L(0.12), L(ry * (sx === 1 ? 0.9 : 0.7)));
        g.lineWidth = L(lw); g.beginPath(); g.moveTo(X(cx - 0.05), Y(cy + ry * (sx === 1 ? 0.1 : 0.3))); g.lineTo(X(cx + 0.05), Y(cy + ry * (sx === 1 ? 0.1 : 0.3))); g.stroke();
      }
    }

    // брови: короткі товсті дужки кольору волосся — головний носій емоції
    g.strokeStyle = C.brow || C.hair; g.lineWidth = L(0.042);
    for (const sx of [-1, 1]) {
      let by = eyeY + 0.14, tilt = 0, arch = 0.02;
      if (ex === 'surprise') { by += 0.06; arch = 0.04; }
      if (ex === 'sly') { if (sx === -1) { by += 0.06; arch = 0.035; } else { by -= 0.01; tilt = 0.02; } }
      if (ex === 'smile' || ex === 'laugh') { by += 0.02; }
      const cx = sx * 0.19 + lx * 0.5;
      g.beginPath();
      g.moveTo(X(cx - 0.065), Y(by - 0.005 + tilt * sx));
      g.quadraticCurveTo(X(cx), Y(by + arch), X(cx + 0.065), Y(by - 0.005 - tilt * sx));
      g.stroke();
    }

    // ніс: маленька дужка «с» (об'ємний горбик — окремий меш)
    g.strokeStyle = shade(C.skin, 0.55); g.lineWidth = L(lw * 0.9);
    g.beginPath(); g.arc(X(0.012), Y(-0.165), L(0.03), Math.PI * 0.6, Math.PI * 1.45); g.stroke();

    // рот
    g.strokeStyle = LINE; g.lineWidth = L(lw * 1.1);
    const my = -0.285;
    if (ex === 'calm') { g.beginPath(); g.moveTo(X(-0.05), Y(my)); g.quadraticCurveTo(X(0), Y(my - 0.025), X(0.05), Y(my)); g.stroke(); }
    else if (ex === 'smile' || ex === 'sly') {
      const w = ex === 'sly' ? 0.07 : 0.09;
      g.beginPath(); g.moveTo(X(-w), Y(my + 0.02 + (ex === 'sly' ? -0.015 : 0))); g.quadraticCurveTo(X(0), Y(my - 0.065), X(w), Y(my + 0.03)); g.stroke();
    } else { // відкритий рот: темна заливка, язик, на сміху — смужка зубів
      const open = st.mouth ?? (ex === 'surprise' ? 0.6 : 1);
      const w = ex === 'laugh' ? 0.11 : 0.06, h = (ex === 'laugh' ? 0.1 : 0.09) * open + 0.01;
      g.beginPath();
      if (ex === 'laugh') { g.moveTo(X(-w), Y(my + 0.02)); g.lineTo(X(w), Y(my + 0.02)); g.quadraticCurveTo(X(w * 0.9), Y(my - h * 1.6), X(0), Y(my - h * 1.6)); g.quadraticCurveTo(X(-w * 0.9), Y(my - h * 1.6), X(-w), Y(my + 0.02)); }
      else g.ellipse(X(0), Y(my - h * 0.4), L(w), L(h), 0, 0, Math.PI * 2);
      g.closePath(); g.fillStyle = '#4a1f1a'; g.fill(); g.save(); g.clip();
      ell(0, my - h * (ex === 'laugh' ? 1.5 : 1.1), w * 0.7, h * 0.55, '#e8707a');
      if (ex === 'laugh') { g.fillStyle = '#fffaf2'; g.fillRect(X(-w), Y(my + 0.02), L(2 * w), L(0.03)); }
      g.restore(); g.lineWidth = L(lw * 1.1); g.stroke();
    }
    tex.needsUpdate = true;
  }
  return { tex, draw };
}

function hexA(hex, a) { const c = parseInt(hex.slice(1), 16); return `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${a})`; }
function shadeA(hex, k, a) { const c = parseInt(hex.slice(1), 16); return `rgba(${Math.round((c >> 16) * k)},${Math.round(((c >> 8) & 255) * k * 0.97)},${Math.round((c & 255) * k * 1.05)},${a})`; }
function shade(hex, k) { const c = parseInt(hex.slice(1), 16); const f = (v) => Math.round(v * k).toString(16).padStart(2, '0'); return '#' + f(c >> 16) + f((c >> 8) & 255) + f(c & 255); }

// ---------- манекен ----------
export function makeChar25(THREE, kit, o = {}) {
  const H = o.H ?? 0.6;
  const C = Object.assign({
    skin: '#f8c7a3', hair: '#6b3a1f', brow: '#5a2f18', shirt: '#2f7f86', apron: '#efe4cc', check: '#c0503b',
    pants: '#5e5b3a', shoe: '#5a3726', sole: '#2e1d15', hat: '#d8a646', ribbon: '#b3412e', blush: '#f0857c', button: '#d9b15a',
  }, o.colors);
  const LW = 0.03 * H; // зовнішній контур (видима товщина ≈ 1.5 % зросту)
  const t = kit.toon;

  const root = new THREE.Group(); root.name = 'root';
  const body = new THREE.Group(); root.add(body); // для squash зі збереженням об'єму (піввісь — ступні)
  const hips = new THREE.Group(); hips.position.y = 0.82 * H; body.add(hips);

  // ноги: циліндричні трубки + масивне взуття з підошвою
  const legs = {};
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.17 * H, 0, 0); hips.add(leg);
    const tube = inked(kit, new THREE.CapsuleGeometry(0.135 * H, 0.5 * H, 8, 24), t(C.pants), LW);
    tube.position.y = -0.33 * H; tube.scale.z = 0.9; leg.add(tube);
    const shoe = inked(kit, new THREE.SphereGeometry(1, 32, 20), t(C.shoe, { }), LW);
    shoe.scale.set(0.105 * H, 0.1 * H, 0.17 * H); shoe.position.set(0, -0.72 * H, 0.06 * H); leg.add(shoe);
    const sole = inked(kit, new RoundedBoxGeometry(0.22 * H, 0.05 * H, 0.34 * H, 3, 0.02 * H), t(C.sole), LW);
    sole.position.set(0, -0.795 * H, 0.06 * H); leg.add(sole);
    leg.rotation.y = s * 0.2; // ступні розведені в боки
    legs[s < 0 ? 'R' : 'L'] = leg;
  }

  const spine = new THREE.Group(); hips.add(spine);
  // тулуб: «брусок-подушка», трапеція донизу, глибина ≈ 0.5 H
  const tg = new RoundedBoxGeometry(0.8 * H, 0.95 * H, 0.5 * H, 6, 0.14 * H);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / (0.95 * H) + 0.5; const k = 1.06 - 0.14 * y; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1.02 - 0.06 * y)); } tg.computeVertexNormals(); }
  const torso = inked(kit, tg, t(C.shirt), LW); torso.position.y = 0.47 * H; spine.add(torso);

  // фартух у клітинку (фактура штрихами, §2.4) — тонкий об'єм на грудях
  const apTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = C.apron; g.fillRect(0, 0, 256, 256); g.fillStyle = hexA(C.check, 0.35); for (let i = 0; i < 256; i += 42) { g.fillRect(i, 0, 14, 256); g.fillRect(0, i, 256, 14); } g.strokeStyle = hexA('#2a1d17', 0.55); g.lineWidth = 4; g.strokeRect(70, 150, 116, 70); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
  const ap = inked(kit, new RoundedBoxGeometry(0.56 * H, 0.62 * H, 0.06 * H, 3, 0.025 * H), t('#ffffff', { map: apTex }), LW * 0.7);
  ap.position.set(0, 0.36 * H, 0.255 * H); spine.add(ap);
  // ґудзики з бліком і знак ролі
  for (const y of [0.78, 0.92]) { const b = inked(kit, new THREE.CylinderGeometry(0.03 * H, 0.03 * H, 0.02 * H, 20), new THREE.MeshStandardMaterial({ color: C.button, metalness: 0.8, roughness: 0.25 }), LW * 0.4); b.rotation.x = Math.PI / 2; b.position.set(0, y * H, 0.25 * H); spine.add(b); }
  const badge = inked(kit, new RoundedBoxGeometry(0.16 * H, 0.08 * H, 0.02 * H, 2, 0.01 * H), t('#b3412e'), LW * 0.4); badge.position.set(-0.22 * H, 0.82 * H, 0.235 * H); spine.add(badge);
  // комір обгортає низ голови
  const collar = inked(kit, new THREE.TorusGeometry(0.25 * H, 0.07 * H, 16, 40), t(C.shirt), LW); collar.rotation.x = Math.PI / 2; collar.scale.set(1.15, 0.9, 1); collar.position.y = 0.92 * H; spine.add(collar);

  // руки: плече → лікоть → кисть-рукавичка з пальцями-«ковбасками»
  const arms = {};
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.43 * H, 0.82 * H, 0); spine.add(sh);
    const up = inked(kit, new THREE.CapsuleGeometry(0.105 * H, 0.32 * H, 8, 20), t(C.shirt), LW); up.position.y = -0.2 * H; sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.42 * H; sh.add(el);
    const fo = inked(kit, new THREE.CapsuleGeometry(0.1 * H, 0.28 * H, 8, 20), t(C.shirt), LW); fo.position.y = -0.17 * H; el.add(fo);
    const hand = new THREE.Group(); hand.position.y = -0.4 * H; el.add(hand);
    const palm = inked(kit, new THREE.SphereGeometry(1, 24, 16), t(C.skin), LW * 0.8); palm.scale.set(0.085 * H, 0.09 * H, 0.06 * H); hand.add(palm);
    for (let f = 0; f < 4; f++) {
      const fg = inked(kit, new THREE.CapsuleGeometry(0.026 * H, 0.05 * H, 4, 10), t(C.skin, { rim: false }), LW * 0.5);
      fg.position.set((f - 1.5) * 0.035 * H, -0.085 * H, 0.012 * H); hand.add(fg);
    }
    const th = inked(kit, new THREE.CapsuleGeometry(0.028 * H, 0.05 * H, 4, 10), t(C.skin, { rim: false }), LW * 0.5);
    th.position.set(-s * 0.075 * H, -0.02 * H, 0.03 * H); th.rotation.z = -s * 0.6; th.rotation.x = -0.4; hand.add(th);
    hand.rotation.y = s * 0.0;
    arms[s < 0 ? 'R' : 'L'] = { sh, el, hand, s, len1: 0.42 * H, len2: 0.4 * H + 0.09 * H };
  }

  // голова
  const neck = new THREE.Group(); neck.position.y = 0.9 * H; spine.add(neck);
  const head = new THREE.Group(); head.position.y = 0.5 * H; neck.add(head);
  const face = makeFace(THREE, H, C);
  const headMesh = inked(kit, buildHeadGeo(THREE, H), t('#ffffff', { map: face.tex }), LW); head.add(headMesh);
  headMesh.receiveShadow = false; // обличчя ≥ 70 % у світлі (§2.4): тінь від убору — смугою оклюзії в рисах обличчя
  const surfZ = (y) => { // глибина поверхні обличчя по центру на висоті y (у H)
    const f = headShape(H); let best = 0.42 * H, err = 1e9;
    for (let i = 0; i <= 600; i++) { const a = -0.9 + 1.8 * i / 600; const [, py, pz] = f(0, Math.sin(a), Math.cos(a)); const e = Math.abs(py - y * H); if (e < err) { err = e; best = pz; } }
    return best;
  };
  // ніс: горбик ≈ 0.04 H (у ¾ виходить за контур щоки)
  const nose = inked(kit, new THREE.SphereGeometry(1, 24, 16), t(C.skin, { rim: false }), 0); nose.castShadow = false;
  nose.scale.set(0.06 * H, 0.05 * H, 0.05 * H); nose.position.set(0, -0.17 * H, surfZ(-0.17) - 0.01 * H); head.add(nose);
  // вуха: об'ємні «С», відстовбурчені на 10–15°
  for (const s of [-1, 1]) {
    const ear = inked(kit, new THREE.SphereGeometry(1, 24, 16), t(C.skin), LW);
    ear.scale.set(0.06 * H, 0.13 * H, 0.1 * H); ear.position.set(s * 0.53 * H, -0.08 * H, -0.02 * H); ear.rotation.y = s * 0.25; head.add(ear);
  }
  // волосся: об'ємна «шапка» з зубцями-пасмами по краю (§2.3)
  const hairGeo = (() => {
    // замкнений об'єм: оболонка голови ×1.06, нижче лінії росту волосся — «пірнає» всередину голови
    const g = new THREE.SphereGeometry(1, 72, 48); const p = g.attributes.position; const f = headShape(H);
    const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const fr = (z + 1) / 2; // 1 — спереду, 0 — ззаду
      const ph = Math.atan2(x, z);
      const zig = 0.07 * Math.abs(((ph * 20 / Math.PI) % 2 + 2) % 2 - 1) * ss(0.6, 0.9, fr);
      const hl = -0.6 + 0.6 * ss(0.0, 0.55, fr) + (0.5 - zig) * ss(0.6, 0.9, fr); // лінія росту: потилиця → скроні → чубчик
      const k = 1.0 + 0.065 * ss(hl - 0.08, hl + 0.02, y) - 0.06 * (1 - ss(hl - 0.08, hl, y));
      const [px, py, pz] = f(x, y, z);
      p.setXYZ(i, px * k, py * (k > 1 ? 1 + (k - 1) * 0.8 : k), pz * k);
    }
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    const m = mergeVertices(g, 1e-5); m.computeVertexNormals(); return m;
  })();
  const hair = inked(kit, hairGeo, t(C.hair), LW); hair.castShadow = false; head.add(hair);

  // капелюх: лате-профілі (гладкі нормалі → контур не рветься), криси з товщиною, стрічка
  const hat = new THREE.Group(); hat.position.set(0, 0.33 * H, -0.02 * H); hat.rotation.x = -0.12; hat.rotation.z = 0.06; head.add(hat);
  const strawTex = (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = C.hat; g.fillRect(0, 0, 512, 128); g.strokeStyle = hexA('#7a5520', 0.45); g.lineWidth = 3; for (let y = 6; y < 128; y += 12) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + ((x / 16) % 2 ? 3 : -3)); g.stroke(); } const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 2); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r * H, y * H)), 64);
  const crownPts = []; for (let i = 0; i <= 16; i++) { const a = i / 16; crownPts.push([0.4 - 0.05 * a - 0.3 * Math.pow(a, 6), 0.02 + 0.36 * Math.sin(a * Math.PI / 2)]); } crownPts.push([0.0, 0.38]);
  const crown = inked(kit, lathe(crownPts), t('#ffffff', { map: strawTex, side: THREE.DoubleSide }), LW); hat.add(crown);
  const brimPts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; brimPts.push([0.59 + 0.21 * Math.cos(a), 0.02 * Math.sin(a) + 0.05 * Math.pow(0.5 + 0.5 * Math.cos(a), 3)]); }
  const brimG = new THREE.LatheGeometry(brimPts.map(([r, y]) => new THREE.Vector2(r * H, y * H)), 72);
  const brim = inked(kit, brimG, t('#ffffff', { map: strawTex }), LW); brim.position.y = 0.0; hat.add(brim);
  const ribbon = inked(kit, lathe([[0.405, 0.03], [0.41, 0.06], [0.405, 0.12]]), t(C.ribbon, { side: THREE.DoubleSide }), LW * 0.6); hat.add(ribbon);

  // м'яка тінь-пляма під героєм (§2.5): тримає на землі навіть під верхнім світлом
  const blobTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(30,18,10,0.55)'); r.addColorStop(0.6, 'rgba(30,18,10,0.25)'); r.addColorStop(1, 'rgba(30,18,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.3 * H, 1.1 * H), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.004; root.add(blob);

  // ---------- риг: поза (§2.5а) ----------
  const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
  const restArm = (a, ax, az, el) => { a.sh.quaternion.setFromEuler(new THREE.Euler(ax, 0, az)); a.el.quaternion.setFromEuler(new THREE.Euler(el, 0, 0)); };

  // двокісткова IK у просторі плеча: target — світова точка; pole — куди дивиться лікоть
  function ik(a, targetW, w, pole) {
    if (w <= 0) return;
    const restS = a.sh.quaternion.clone(), restE = a.el.quaternion.clone();
    spine.updateWorldMatrix(true, false);
    const T = spine.worldToLocal(targetW.clone()).sub(a.sh.position);
    const d = Math.min(T.length(), (a.len1 + a.len2) * 0.995);
    const Tn = T.clone().normalize();
    const cosA = (a.len1 ** 2 + d ** 2 - a.len2 ** 2) / (2 * a.len1 * d);
    const alpha = Math.acos(Math.max(-1, Math.min(1, cosA)));
    const axis = new THREE.Vector3().crossVectors(Tn, pole).normalize();
    const u = Tn.clone().applyAxisAngle(axis, alpha);
    const qS = new THREE.Quaternion().setFromUnitVectors(DOWN, u);
    const elbowP = u.clone().multiplyScalar(a.len1);
    const fdir = T.clone().normalize().multiplyScalar(d).sub(elbowP).normalize();
    const fl = fdir.applyQuaternion(qS.clone().invert());
    const qE = new THREE.Quaternion().setFromUnitVectors(DOWN, fl);
    a.sh.quaternion.copy(restS).slerp(qS, w);
    a.el.quaternion.copy(restE).slerp(qE, w);
  }

  function pose(p) {
    root.position.set(p.x || 0, p.y || 0, p.z || 0);
    root.rotation.y = p.yaw || 0;
    // squash & stretch зі збереженням об'єму: s по висоті, 1/√s по ширині й глибині
    const s = p.squash ?? 1; const k = 1 / Math.sqrt(s);
    body.scale.set(k, s, k);
    const br = p.breathe || 0;
    hips.rotation.set(0, p.hipsYaw || 0, p.hipsRoll || 0);
    spine.rotation.set(p.lean || 0, p.spineYaw || 0, p.spineRoll || 0);
    spine.scale.set(1 + br * 0.004, 1 + br * 0.012, 1 + br * 0.01);
    neck.rotation.set(0, 0, 0);
    head.rotation.set(p.headPitch || 0, p.headYaw || 0, p.headRoll || 0, 'YXZ');
    for (const sd of ['L', 'R']) {
      const lg = p['leg' + sd] || 0; legs[sd].rotation.x = -lg; legs[sd].position.y = Math.max(0, lg) * 0.08 * H;
      const a = arms[sd], ap = p['arm' + sd] || {};
      restArm(a, ap.x ?? 0.08, (ap.z ?? 0.14) * a.s, ap.e ?? -0.25);
      a.hand.rotation.set(ap.hx ?? 0, ap.hy ?? 0, ap.hz ?? 0);
    }
    root.updateMatrixWorld(true);
    for (const sd of ['L', 'R']) { const ap = p['arm' + sd] || {}; if (ap.target && ap.w > 0) { ik(arms[sd], ap.target, ap.w, ap.pole || new THREE.Vector3(arms[sd].s, -0.3, -1).normalize()); } }
    root.updateMatrixWorld(true);
  }

  return { root, H, pose, face: face.draw, head, headMesh, arms, hips, spine, eyeY: () => { tmpV.set(0, -0.07 * H, 0.4 * H); return head.localToWorld(tmpV.clone()); } };
}
