// Тестовий ролик за «Книгою правил» v3.1 (об'ємна адаптація), ~10,2 с під озвучку.
// «Він п'є вже третю чашку кави…»: ковток-гачок, табло 2 → 3, постав чашки (п'ять фаз §9А.1),
// приховане позіхання, годинник «на потім», капелюх злітає й падає на стіл, «по четверту» — табло 4.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SavePass } from 'three/addons/postprocessing/SavePass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// розмір кадру з адреси: ?w=540&h=960 — чернетка (типово), 720×1280 — чистовик
const QS = new URLSearchParams(location.search);
const W = +QS.get('w') || 540, HGT = +QS.get('h') || 960, FPS = 30, PXS = HGT / 1280;
export const TOTAL = 306;

/* ---------- утиліти ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const eio = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const seg = (f, a, b) => clamp((f - a) / (b - a), 0, 1);
// детермінований шум
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
// Catmull-Rom по ключах [кадр, значення|масив]
function crKeys(keys, f) {
  const n = keys.length;
  if (f <= keys[0][0]) return keys[0][1];
  if (f >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (keys[i + 1][0] < f) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const t = (f - k1[0]) / (k2[0] - k1[0]);
  const cr = (p0, p1, p2, p3) => {
    // тангенси з урахуванням нерівних інтервалів
    const m1 = (p2 - p0) / Math.max(1e-6, (k2[0] - k0[0])) * (k2[0] - k1[0]);
    const m2 = (p3 - p1) / Math.max(1e-6, (k3[0] - k1[0])) * (k2[0] - k1[0]);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
  };
  const a = k1[1];
  if (Array.isArray(a)) return a.map((_, j) => cr(k0[1][j], k1[1][j], k2[1][j], k3[1][j]));
  return cr(k0[1], k1[1], k2[1], k3[1]);
}

/* ---------- текстури (процедурні, у світових масштабах §4.3) ---------- */
function ctex(w, h, draw, { srgb = true, rep = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  return t;
}
const OUT = '#2a1d17';

function floorTex(bump) { // 2×2 м, дошки 12 см
  return ctex(1024, 1024, (g, w, h) => {
    const r = rng(7); const pw = w / (2 / 0.12);
    for (let i = 0; i * pw < w; i++) {
      let y = -r() * 300;
      while (y < h) {
        const len = 200 + r() * 260;
        const l = bump ? 140 + r() * 40 : 0;
        if (bump) g.fillStyle = `rgb(${l},${l},${l})`;
        else { const k = 0.85 + r() * 0.3; g.fillStyle = `rgb(${138 * k | 0},${86 * k | 0},${50 * k | 0})`; }
        g.fillRect(i * pw, y, pw, len);
        // волокно
        for (let j = 0; j < 7; j++) {
          g.strokeStyle = bump ? 'rgba(90,90,90,.5)' : `rgba(70,35,15,${.15 + r() * .2})`; g.lineWidth = 1 + r() * 1.5;
          g.beginPath(); const x0 = i * pw + 4 + r() * (pw - 8);
          g.moveTo(x0, y); g.bezierCurveTo(x0 + (r() - .5) * 10, y + len / 3, x0 + (r() - .5) * 10, y + len * 2 / 3, x0 + (r() - .5) * 6, y + len); g.stroke();
        }
        if (r() < .3) { g.fillStyle = bump ? 'rgba(60,60,60,.6)' : 'rgba(60,30,12,.45)'; g.beginPath(); g.ellipse(i * pw + pw / 2, y + len * r(), 5, 9, 0, 0, 7); g.fill(); }
        g.fillStyle = bump ? '#202020' : 'rgba(40,20,8,.9)'; g.fillRect(i * pw, y + len - 2, pw, 3);
        y += len;
      }
      g.fillStyle = bump ? '#181818' : 'rgba(35,18,8,.95)'; g.fillRect(i * pw - 1.5, 0, 3, h);
    }
  }, { srgb: !bump, rep: [2.4, 2.4] });
}
function wallpaperTex(bump) { // плитка 0,5 м: охристі шпалери з візерунком
  return ctex(512, 512, (g, w, h) => {
    g.fillStyle = bump ? '#888' : '#c99760'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    if (!bump) for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < .5 ? '120,70,30' : '230,180,110'},.05)`; g.fillRect(r() * w, r() * h, 3, 3); }
    // вертикальні смужки
    for (let x = 0; x < w; x += 64) { g.fillStyle = bump ? '#7a7a7a' : 'rgba(150,90,40,.35)'; g.fillRect(x + 30, 0, 4, h); }
    // візерунок-ромб із квіткою
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
      const ox = x + ((y / 64) % 2 ? 0 : 32), oy = y + 32;
      g.fillStyle = bump ? '#a0a0a0' : 'rgba(150,85,35,.55)';
      g.beginPath(); g.moveTo(ox, oy - 12); g.lineTo(ox + 8, oy); g.lineTo(ox, oy + 12); g.lineTo(ox - 8, oy); g.closePath(); g.fill();
      g.fillStyle = bump ? '#b0b0b0' : 'rgba(240,190,120,.4)'; g.beginPath(); g.arc(ox, oy, 3, 0, 7); g.fill();
    }
  }, { srgb: !bump });
}
function panelTex(bump) { // панелі під шпалерами
  return ctex(512, 256, (g, w, h) => {
    g.fillStyle = bump ? '#808080' : '#94523a'; g.fillRect(0, 0, w, h);
    const r = rng(11);
    if (!bump) for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(40,15,8,${.1 + r() * .15})`; g.lineWidth = 1; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.lineTo(w, y + (r() - .5) * 8); g.stroke(); }
    for (let x = 0; x < w; x += 256) {
      g.fillStyle = bump ? '#3a3a3a' : 'rgba(70,30,16,.7)'; g.fillRect(x + 20, 24, 216, 8); g.fillRect(x + 20, h - 32, 216, 8); g.fillRect(x + 20, 24, 8, h - 48); g.fillRect(x + 228, 24, 8, h - 48);
      g.fillStyle = bump ? '#c8c8c8' : 'rgba(150,80,50,.35)'; g.fillRect(x + 32, 36, 192, 3); g.fillRect(x + 32, 36, 3, h - 72);
    }
  }, { srgb: !bump });
}
function woodTex(base = [120, 62, 34], seed = 5, rep = [1, 1]) {
  return ctex(512, 512, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(${base[0] * .5 | 0},${base[1] * .45 | 0},${base[2] * .4 | 0},${.12 + r() * .25})`; g.lineWidth = 1 + r() * 2.5;
      g.beginPath(); const y = r() * h; g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 4 + (r() - .5) * 2); g.stroke();
    }
  }, { rep });
}
function rugTex() {
  return ctex(1024, 768, (g, w, h) => {
    g.fillStyle = '#8f2a26'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e9d3a8'; g.lineWidth = 18; g.strokeRect(40, 40, w - 80, h - 80);
    g.strokeStyle = '#2f4a6a'; g.lineWidth = 10; g.strokeRect(80, 80, w - 160, h - 160);
    for (let x = 100; x < w - 100; x += 50) { g.fillStyle = '#e9d3a8'; g.beginPath(); g.moveTo(x, 60); g.lineTo(x + 12, 72); g.lineTo(x, 84); g.lineTo(x - 12, 72); g.fill(); g.beginPath(); g.moveTo(x, h - 84); g.lineTo(x + 12, h - 72); g.lineTo(x, h - 60); g.lineTo(x - 12, h - 72); g.fill(); }
    g.save(); g.translate(w / 2, h / 2);
    for (let k = 0; k < 3; k++) { g.fillStyle = ['#e9d3a8', '#2f4a6a', '#c45a2c'][k]; g.beginPath(); g.ellipse(0, 0, 220 - k * 60, 150 - k * 42, 0, 0, 7); g.fill(); }
    g.restore();
    const r = rng(2); for (let i = 0; i < 20000; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,230,200'},.06)`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
function cityTex() { // ніч за вікном: далі 45 м (§4.12)
  return ctex(1024, 768, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d1838'); gr.addColorStop(.55, '#26386e'); gr.addColorStop(1, '#4a4a7a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,240,${.3 + r() * .6})`; g.fillRect(r() * w, r() * h * .45, 2, 2); }
    // місяць
    g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(w * .72, h * .2, 34, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,246,220,.12)'; g.beginPath(); g.arc(w * .72, h * .2, 70, 0, 7); g.fill();
    for (let layer = 0; layer < 2; layer++) {
      let x = -20;
      while (x < w) {
        const bw = 50 + r() * 90, bh = (layer ? 160 : 260) + r() * 220; const top = h - bh;
        g.fillStyle = layer ? '#1a1f3e' : '#2a2c52'; g.fillRect(x, top, bw, bh);
        if (r() < .4) { g.fillRect(x + bw * .3, top - 30, 6, 30); }
        for (let yy = top + 14; yy < h - 10; yy += 22) for (let xx = x + 8; xx < x + bw - 10; xx += 18)
          if (r() < (layer ? .45 : .3)) { g.fillStyle = r() < .8 ? '#ffc76e' : '#ffe9b0'; g.fillRect(xx, yy, 8, 11); }
        x += bw + 4;
      }
    }
  });
}
function boardTex(n) {
  return ctex(512, 384, (g, w, h) => {
    g.fillStyle = '#34503f'; g.fillRect(0, 0, w, h);
    const r = rng(4); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(230,240,230,${r() * .06})`; g.fillRect(r() * w, r() * h, 6 + r() * 30, 2); }
    g.fillStyle = '#f2efe6'; g.textAlign = 'center';
    g.font = '800 54px Inter, sans-serif'; g.fillText('КАВИ', w / 2, 92); g.fillText('СЬОГОДНІ', w / 2, 152);
    g.font = '900 170px Inter, sans-serif'; g.fillText(String(n), w / 2, 330);
    // крейдяна підкреслена риска
    g.strokeStyle = 'rgba(242,239,230,.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(120, 176); g.lineTo(392, 172); g.stroke();
  });
}
function posterTex() {
  return ctex(384, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f3c37a'); gr.addColorStop(.6, '#e8875a'); gr.addColorStop(1, '#7a3b4a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff1c4'; g.beginPath(); g.arc(w * .6, h * .32, 50, 0, 7); g.fill();
    g.fillStyle = '#4b3a6a'; g.beginPath(); g.moveTo(0, h * .75); g.lineTo(w * .3, h * .45); g.lineTo(w * .55, h * .7); g.lineTo(w * .8, h * .5); g.lineTo(w, h * .68); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#2c2448'; g.beginPath(); g.moveTo(0, h * .88); g.lineTo(w * .4, h * .7); g.lineTo(w, h * .9); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  });
}
function newsTex() {
  return ctex(512, 384, (g, w, h) => {
    g.fillStyle = '#ece4d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2622';
    g.font = '900 64px Inter, sans-serif'; g.fillText('НОВИНИ', 24, 74); g.fillRect(24, 90, w - 48, 6);
    const r = rng(8); for (let y = 120; y < h - 20; y += 18) for (let c = 0; c < 2; c++) { g.fillStyle = 'rgba(43,38,34,.55)'; g.fillRect(24 + c * 240, y, 160 + r() * 50, 8); }
    g.fillStyle = '#8a8070'; g.fillRect(270, 120, 210, 120);
  });
}
function clockTex() {
  return ctex(256, 256, (g, w, h) => {
    g.fillStyle = '#f1e8d2'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
    g.fillStyle = OUT; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.save(); g.translate(128, 128); g.rotate(a); g.fillRect(-4, -112, 8, i % 3 ? 14 : 26); g.restore(); }
  });
}
function knitTex() { // светр: смуги йдуть за формою (§8.7)
  return ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#1f8f8a'; g.fillRect(0, 0, w, h);
    const bands = [[.30, .36, '#176c69'], [.38, .41, '#f0d7a0'], [.43, .49, '#176c69']];
    for (const [a, b, c] of bands) { g.fillStyle = c; g.fillRect(0, h * a, w, h * (b - a)); }
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 7); g.lineTo(x + 8, y); g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,30,30,.18)'; g.stroke(); }
  });
}

/* ---------- контур: вивернута оболонка зі сталою товщиною (А.17) ---------- */
const outlineU = { uW: { value: 0.004 } };
function hullGeo(geo) {
  let gg = geo.clone();
  for (const k of Object.keys(gg.attributes)) if (k !== 'position') gg.deleteAttribute(k);
  gg = mergeVertices(gg, 1e-4); gg.computeVertexNormals(); return gg;
}
function hullMat(k = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { uW: outlineU.uW, uK: { value: k }, uC: { value: new THREE.Color(OUT) } },
    vertexShader: `uniform float uW; uniform float uK;
      void main(){ vec3 n=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0);
      mv.xyz+=n*uW*uK; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uC; void main(){ gl_FragColor=vec4(uC,1.0); }`,
    side: THREE.BackSide,
  });
}
function withHull(mesh, k = 1) {
  const h = new THREE.Mesh(hullGeo(mesh.geometry), hullMat(k));
  h.castShadow = false; h.receiveShadow = false; h.userData.hull = true;
  mesh.add(h); return mesh;
}

/* ---------- обличчя: 2D-текстура на сфері (§8.4) ---------- */
// полотно 1024×512 = 360°×180°; 2,844 px/° ; центр обличчя (512,256); +x полотна = ліва сторона героя
const PXD = 1024 / 360;
const fx = lon => 512 + lon * PXD, fy = lat => 256 - lat * PXD;
const faceCanvas = document.createElement('canvas'); faceCanvas.width = 1024; faceCanvas.height = 512;
const glowCanvas = document.createElement('canvas'); glowCanvas.width = 1024; glowCanvas.height = 512;
const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
const glowTex = new THREE.CanvasTexture(glowCanvas); glowTex.colorSpace = THREE.SRGBColorSpace;
const SKIN = '#f4f1ea';
function drawFace(st) {
  const g = faceCanvas.getContext('2d'), q = glowCanvas.getContext('2d');
  g.fillStyle = SKIN; g.fillRect(0, 0, 1024, 512);
  q.fillStyle = '#000'; q.fillRect(0, 0, 1024, 512);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = OUT; g.fillStyle = OUT;
  const LW = 12;
  const ex = 21, ey = -5.5; // очі ±21°, на 45 % висоти голови
  // профільний набір (§8.4, v3.1): при куті 35–100° риси зсуваються до камери, рот — сильніше
  const sh = st.sh || 0;
  const X = lon => fx(lon + sh), XM = lon => fx(lon + sh * 1.2);
  const px = st.px || 0, py = st.py || 0; // зсув зіниць у px
  const hl = st.hl || [0.3, -0.35]; // відблиск у бік ключа
  const lid = st.lid || 0;
  const e = st.expr;
  const blush = a => { g.fillStyle = `rgba(232,110,110,${a})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X(s * 33), fy(-17), 30, 15, 0, 0, 7); g.fill(); } g.fillStyle = OUT; };
  const glint = (x, y, r) => { for (const c of [g, q]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } g.fillStyle = OUT; };
  const closedLine = (x, y) => { g.lineWidth = LW * .8; g.beginPath(); g.moveTo(x - 17, y + 2); g.quadraticCurveTo(x, y + 8, x + 17, y + 2); g.stroke(); };
  const dotEye = (lon, lidE = lid) => {
    const x = X(lon) + px, y = fy(ey) + py; const r = 15, k = 1 - lidE;
    if (k < 0.15) { closedLine(x, y); return; }
    g.beginPath(); g.ellipse(x, y + (1 - k) * 6, r, r * k, 0, 0, 7); g.fill();
    if (k > .45) glint(x + hl[0] * r, y + hl[1] * r * k, 4.5);
    if (lidE > .05) { g.lineWidth = LW * .7; g.beginPath(); g.moveTo(x - 18, y - r * k + 2 + (1 - k) * 6); g.lineTo(x + 18, y - r * k + 2 + (1 - k) * 6); g.stroke(); }
  };
  const arcEye = lon => { const x = X(lon), y = fy(ey); g.lineWidth = LW; g.beginPath(); g.moveTo(x - 18, y + 6); g.quadraticCurveTo(x, y - 16, x + 18, y + 6); g.stroke(); };
  const calmEye = lon => closedLine(X(lon), fy(ey));
  const squeezeEye = lon => { // «> <»: вершина до перенісся
    const x = X(lon), y = fy(ey), s = Math.sign(lon); g.lineWidth = LW * .9;
    g.beginPath(); g.moveTo(x + 13 * s, y - 12); g.lineTo(x - 11 * s, y); g.lineTo(x + 13 * s, y + 12); g.stroke();
  };
  const brow = (lon, lift, tilt, curve = 0) => { // tilt>0: внутрішній кінець вниз
    const x = X(lon), y = fy(12 + lift); const s = Math.sign(lon);
    g.lineWidth = 13; g.beginPath(); g.moveTo(x - 22 * s, y + tilt * 10); g.quadraticCurveTo(x, y - 6 - curve * 4, x + 22 * s, y - tilt * 6); g.stroke();
  };
  const openMouth = (rx, ry, lat = -29, lon = 0) => {
    const x = XM(lon), y = fy(lat);
    g.fillStyle = '#3a1712'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
    g.save(); g.clip(); g.fillStyle = '#e86f7b'; g.beginPath(); g.ellipse(x, y + ry * .75, rx * .8, ry * .45, 0, 0, 7); g.fill(); g.restore();
    g.lineWidth = LW * .75; g.strokeStyle = OUT; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke(); g.fillStyle = OUT;
  };
  const bags = () => { g.strokeStyle = 'rgba(120,70,60,.45)'; g.lineWidth = 4; for (const s of [-1, 1]) { const x = X(s * ex), y = fy(ey - 9); g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x, y + 6, x + 14, y); g.stroke(); } g.strokeStyle = OUT; };

  if (e === 'sip') { // ковток: очі заплющені від задоволення, губи «трубочкою» біля правого кутика
    calmEye(-ex); calmEye(ex); brow(-ex, 3, -.3, 1); brow(ex, 3, -.3, 1); blush(.22);
    g.lineWidth = LW * .8; g.beginPath(); g.moveTo(XM(-17), fy(-25)); g.quadraticCurveTo(XM(-9), fy(-23), XM(-3), fy(-24)); g.stroke();
    g.beginPath(); g.ellipse(XM(1), fy(-24), 10, 11, 0, 0, 7); g.fill(); g.fillStyle = '#e86f7b'; g.beginPath(); g.ellipse(XM(1), fy(-25), 5, 4, 0, 0, 7); g.fill(); g.fillStyle = OUT;
  } else if (e === 'smile') {
    dotEye(-ex); dotEye(ex); brow(-ex, 1, -.2, 1); brow(ex, 1, -.2, 1);
    g.lineWidth = LW; g.beginPath(); g.moveTo(XM(-11), fy(-23)); g.quadraticCurveTo(XM(0), fy(-31), XM(11), fy(-23)); g.stroke();
  } else if (e === 'tired') { // «не будить»: повіки до половини, брови будиночком, рот рівний
    dotEye(-ex, Math.max(lid, .48)); dotEye(ex, Math.max(lid, .48)); brow(-ex, 0, -.7); brow(ex, 0, -.7); bags();
    g.lineWidth = LW * .9; g.beginPath(); g.moveTo(XM(-10), fy(-25)); g.bezierCurveTo(XM(-4), fy(-23.5), XM(4), fy(-26.5), XM(10), fy(-25)); g.stroke();
  } else if (e === 'yawnHide' || e === 'yawn') { // позіхання: очі «> <», брови вгору, рот відкритий
    squeezeEye(-ex); squeezeEye(ex); brow(-ex, 5, -.5, 1.5); brow(ex, 5, -.5, 1.5);
    if (e === 'yawn') { openMouth(19, 26, -31); // сльозинка
      g.fillStyle = '#9fd0f0'; for (const c of [g, q]) { c.fillStyle = c === q ? '#456' : '#9fd0f0'; c.beginPath(); c.ellipse(X(ex + 13), fy(ey - 8), 5, 8, 0, 0, 7); c.fill(); } g.fillStyle = OUT; }
    else openMouth(14, 18, -29);
  } else if (e === 'joy') {
    arcEye(-ex); arcEye(ex); brow(-ex, 4, -.4, 1.5); brow(ex, 4, -.4, 1.5); blush(.32);
    const x0 = XM(-15), x1 = XM(15), y0 = fy(-21);
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(XM(0), fy(-44), x1, y0); g.closePath(); g.fillStyle = '#3a1712'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(x0, y0 - 2, x1 - x0, 13); g.fillStyle = '#e86f7b'; g.beginPath(); g.ellipse(XM(0), fy(-37), 22, 12, 0, 0, 7); g.fill(); g.restore();
    g.lineWidth = LW * .8; g.strokeStyle = OUT; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(XM(0), fy(-44), x1, y0); g.closePath(); g.stroke();
    g.fillStyle = OUT;
  } else if (e === 'smug') {
    blush(.3);
    // ліве око героя (полотно +x) примружене, права брова вниз, ліва піднята
    dotEye(-ex);
    { const x = X(ex), y = fy(ey); g.lineWidth = LW; g.beginPath(); g.moveTo(x - 17, y - 1); g.quadraticCurveTo(x, y + 5, x + 17, y - 1); g.stroke(); }
    brow(-ex, -1, .5); brow(ex, 7, -.6, 1.5);
    g.lineWidth = LW; g.beginPath(); g.moveTo(XM(-10), fy(-26)); g.quadraticCurveTo(XM(3), fy(-29), XM(13), fy(-20)); g.stroke();
    // зірочка-відблиск (§12.1: ідея, хитрість)
    const sx = X(-ex) + 14, sy = fy(ey) - 14;
    for (const c of [g, q]) { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rr = i % 2 ? 3 : 10; c.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } c.fill(); }
  }
  faceTex.needsUpdate = true; glowTex.needsUpdate = true;
}

/* ---------- кінцівка: трубка без суглобів за кривою Безьє (А.16) ---------- */
function bezLen(p0, p1, p2) {
  let L = 0, prev = p0.clone(); const q = new THREE.Vector3();
  for (let i = 1; i <= 16; i++) { const t = i / 16; q.set(0, 0, 0).addScaledVector(p0, (1 - t) * (1 - t)).addScaledVector(p1, 2 * t * (1 - t)).addScaledVector(p2, t * t); L += q.distanceTo(prev); prev.copy(q); }
  return L;
}
function limbCurve(p0, p2, L, bend) {
  const axis = p2.clone().sub(p0); const d = axis.length(); axis.normalize();
  const b = bend.clone().addScaledVector(axis, -bend.dot(axis)).normalize();
  const mid = p0.clone().add(p2).multiplyScalar(.5);
  let stretch = d / L;
  if (d >= L) return { curve: new THREE.QuadraticBezierCurve3(p0, mid, p2), stretch };
  let lo = 0, hi = L, p1 = mid.clone();
  for (let i = 0; i < 14; i++) { const h = (lo + hi) / 2; p1.copy(mid).addScaledVector(b, h); if (bezLen(p0, p1, p2) > L) hi = h; else lo = h; }
  p1.copy(mid).addScaledVector(b, lo);
  return { curve: new THREE.QuadraticBezierCurve3(p0, p1, p2), stretch: 1 };
}

/* ---------- сцена ---------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, HGT, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a1210');
const camera = new THREE.PerspectiveCamera(72, W / HGT, 0.1, 120);

const std = (o) => new THREE.MeshStandardMaterial(o);
function add(geo, mat, pos, { cast = true, recv = true, rot, parent = scene, hull = 0 } = {}) {
  const m = new THREE.Mesh(geo, mat); if (pos) m.position.copy(pos); if (rot) m.rotation.set(...rot);
  m.castShadow = cast; m.receiveShadow = recv; parent.add(m); if (hull) withHull(m, hull); return m;
}
const rbox = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 3, r);

/* кімната 4,6 × 4,6 м, стеля 2,6 м; задня стіна z = −1,6, ліва x = −2,3 */
const RX0 = -2.3, RX1 = 2.3, RZ0 = -1.6, CEIL = 2.6;
{
  const floorMat = std({ map: floorTex(false), bumpMap: floorTex(true), bumpScale: 1.2, roughness: .55 });
  add(new THREE.PlaneGeometry(4.6, 4.6), floorMat, V(0, 0, 0.7), { rot: [-Math.PI / 2, 0, 0], cast: false });
  const wp = wallpaperTex(false), wpb = wallpaperTex(true);
  const wallMat = (w, h) => { const m = std({ map: wp.clone(), bumpMap: wpb.clone(), bumpScale: .6, roughness: .85 }); m.map.repeat.set(w / .5, h / .5); m.bumpMap.repeat.set(w / .5, h / .5); m.map.needsUpdate = m.bumpMap.needsUpdate = true; return m; };
  // задня стіна з вирізом під вікно: збираємо з частин
  const WX0 = -1.75, WX1 = -0.75, WY0 = 0.95, WY1 = 2.05; // вікно
  const backParts = [[RX0, WX0, 0.9, CEIL], [WX1, RX1, 0.9, CEIL], [WX0, WX1, 0.9, WY0], [WX0, WX1, WY1, CEIL]];
  for (const [x0, x1, y0, y1] of backParts) add(new THREE.PlaneGeometry(x1 - x0, y1 - y0), wallMat(x1 - x0, y1 - y0), V((x0 + x1) / 2, (y0 + y1) / 2, RZ0), { cast: false });
  add(new THREE.PlaneGeometry(4.6, CEIL - 0.9), wallMat(4.6, CEIL - .9), V(RX0, (0.9 + CEIL) / 2, 0.7), { rot: [0, Math.PI / 2, 0], cast: false });
  add(new THREE.PlaneGeometry(4.6, CEIL - 0.9), wallMat(4.6, CEIL - .9), V(RX1, (0.9 + CEIL) / 2, 0.7), { rot: [0, -Math.PI / 2, 0], cast: false });
  // панелі, планка, плінтус, карниз
  const pt = panelTex(false), ptb = panelTex(true);
  const panelMat = len => { const m = std({ map: pt.clone(), bumpMap: ptb.clone(), bumpScale: 2, roughness: .6 }); m.map.repeat.set(len / 1.2, 1); m.bumpMap.repeat.set(len / 1.2, 1); m.map.needsUpdate = m.bumpMap.needsUpdate = true; return m; };
  add(rbox(4.6, 0.9, 0.04, .008), panelMat(4.6), V(0, .45, RZ0 + .02), { cast: false });
  add(rbox(4.6, 0.9, 0.04, .008), panelMat(4.6), V(RX0 + .02, .45, .7), { rot: [0, Math.PI / 2, 0], cast: false });
  const trim = std({ map: woodTex([130, 70, 40], 12), roughness: .45 });
  for (const [p, r] of [[V(0, .9, RZ0 + .04), 0], [V(RX0 + .04, .9, .7), Math.PI / 2]]) add(rbox(4.6, .05, .05, .01), trim, p, { rot: [0, r, 0] });
  for (const [p, r] of [[V(0, .06, RZ0 + .05), 0], [V(RX0 + .05, .06, .7), Math.PI / 2]]) add(rbox(4.6, .12, .03, .006), trim, p, { rot: [0, r, 0] });
  const cornice = std({ color: '#e9d8b8', roughness: .7 });
  for (const [p, r] of [[V(0, CEIL - .05, RZ0 + .05), 0], [V(RX0 + .05, CEIL - .05, .7), Math.PI / 2]]) add(rbox(4.6, .1, .1, .02), cornice, p, { rot: [0, r, 0] });
  add(new THREE.PlaneGeometry(4.6, 4.6), std({ color: '#d9c7a6', roughness: .9 }), V(0, CEIL, .7), { rot: [Math.PI / 2, 0, 0], cast: false });

  // вікно: рама, імпости, підвіконня, штори; місто далі 45 м
  const frameM = std({ color: '#efe6d4', roughness: .5 });
  const wcx = (WX0 + WX1) / 2, wcy = (WY0 + WY1) / 2, ww = WX1 - WX0, wh = WY1 - WY0;
  add(rbox(ww + .1, .07, .12, .01), frameM, V(wcx, WY0 - .02, RZ0 + .02));
  add(rbox(ww + .1, .07, .12, .01), frameM, V(wcx, WY1 + .02, RZ0 + .02));
  add(rbox(.07, wh + .1, .12, .01), frameM, V(WX0 - .02, wcy, RZ0 + .02));
  add(rbox(.07, wh + .1, .12, .01), frameM, V(WX1 + .02, wcy, RZ0 + .02));
  add(rbox(.04, wh, .06, .008), frameM, V(wcx, wcy, RZ0 + .01));
  add(rbox(ww, .04, .06, .008), frameM, V(wcx, wcy + .12, RZ0 + .01));
  add(rbox(ww + .3, .04, .22, .01), frameM, V(wcx, WY0 - .07, RZ0 + .1)); // підвіконня
  for (const s of [-1, 1]) { // обкладинка відкосу (глибина)
    add(new THREE.PlaneGeometry(.14, wh), std({ color: '#d8c8aa' }), V(s < 0 ? WX0 : WX1, wcy, RZ0 - .07), { rot: [0, -s * Math.PI / 2, 0], cast: false });
  }
  add(new THREE.PlaneGeometry(ww, .14), std({ color: '#d8c8aa' }), V(wcx, WY1, RZ0 - .07), { rot: [Math.PI / 2, 0, 0], cast: false });
  add(new THREE.PlaneGeometry(ww, .14), std({ color: '#d8c8aa' }), V(wcx, WY0, RZ0 - .07), { rot: [-Math.PI / 2, 0, 0], cast: false });
  const city = new THREE.Mesh(new THREE.PlaneGeometry(110, 82), new THREE.MeshBasicMaterial({ map: cityTex(), color: new THREE.Color(1.5, 1.5, 1.5) }));
  city.position.set(-12, 12, -55); scene.add(city);
  // штори
  const curtainGeo = (() => { const g = new THREE.PlaneGeometry(.38, 1.5, 40, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 55) * .025); } g.computeVertexNormals(); return g; })();
  const curtainM = std({ color: '#b04452', roughness: .8, side: THREE.DoubleSide });
  add(curtainGeo, curtainM, V(WX0 - .2, 1.55, RZ0 + .12));
  add(curtainGeo, curtainM, V(WX1 + .2, 1.55, RZ0 + .12));
  add(new THREE.CylinderGeometry(.012, .012, ww + .8), std({ color: '#b08a3a', metalness: .6, roughness: .35 }), V(wcx, 2.32, RZ0 + .12), { rot: [0, 0, Math.PI / 2] });
  // вазон на підвіконні
  plant(V(WX1 - .2, WY0 - .05, RZ0 + .12), .55, 21);
}

function plant(pos, s, seed) {
  const r = rng(seed); const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(s); scene.add(g);
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(.14 + .05 * t - (i === 10 ? .01 : 0), t * .26)); }
  add(new THREE.LatheGeometry(pts, 32), std({ color: '#b5582e', roughness: .7 }), V(0, 0, 0), { parent: g });
  add(new THREE.CircleGeometry(.17, 24), std({ color: '#3a2415' }), V(0, .25, 0), { rot: [-Math.PI / 2, 0, 0], parent: g });
  const leafM = [std({ color: '#3f7a3a', roughness: .6 }), std({ color: '#2f6230', roughness: .6 }), std({ color: '#5a9440', roughness: .6 })];
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, h = .3 + r() * .45, l = .14 + r() * .1;
    const m = add(new THREE.SphereGeometry(1, 12, 8), leafM[i % 3], V(Math.cos(a) * .08, h, Math.sin(a) * .08), { parent: g });
    m.scale.set(l * .45, .012 + .01, l); m.rotation.set(-.6 + r() * .4, a, 0); m.position.addScaledVector(V(Math.cos(a), 0, Math.sin(a)), l * .6);
    m.rotation.order = 'YXZ'; m.rotation.y = -a + Math.PI / 2;
  }
  return g;
}
function books(origin, n, seed, dir = V(1, 0, 0)) {
  const r = rng(seed); let x = 0; const cols = ['#8f2a26', '#2f4a6a', '#d0a040', '#3f6a3a', '#6a3a6a', '#c46a2c', '#e8dcc0'];
  for (let i = 0; i < n; i++) {
    const w = .025 + r() * .03, h = .16 + r() * .08, d = .13 + r() * .04;
    const m = add(rbox(w, h, d, .004), std({ color: cols[(r() * cols.length) | 0], roughness: .6 }), origin.clone().addScaledVector(dir, x + w / 2).add(V(0, h / 2, 0)));
    m.rotation.y = Math.atan2(-dir.z, dir.x); if (i === n - 1) m.rotation.z = .25;
    x += w + .003;
  }
}
function jar(pos, color, s = 1) {
  const pts = [V(0, 0), V(.05, 0), V(.055, .02), V(.055, .11), V(.04, .13), V(.04, .145)].map(p => new THREE.Vector2(p.x * s, p.y * s));
  add(new THREE.LatheGeometry(pts, 24), std({ color, roughness: .25, transparent: true, opacity: .9 }), pos);
  add(new THREE.CylinderGeometry(.045 * s, .045 * s, .02 * s, 24), std({ color: '#b03a2e', roughness: .5 }), pos.clone().add(V(0, .15 * s, 0)));
}

/* меблі й речі (світ під героя §4.13: стіл 0,66 м, стілець 0,40 м) */
const TABLE = { x0: -0.12, x1: 0.88, z0: -0.65, z1: 0.25, y: 0.66 };
const JIG = []; // речі, що здригаються від удару капелюха (§4.14: світ реагує)
const jig = (o, ph = 0) => { JIG.push({ o, p: o.position.clone(), r: o.rotation.clone(), ph }); return o; };
const BOARD = V(RX0 + .03, 1.65, .25);  // табло на лівій стіні — у тлі основної камери
const CLOCK = V(.22, 1.86, RZ0);        // годинник на задній стіні — у тлі камери «через плече»
const clockHands = {};
{
  const tw = TABLE.x1 - TABLE.x0, td = TABLE.z1 - TABLE.z0, tcx = (TABLE.x0 + TABLE.x1) / 2, tcz = (TABLE.z0 + TABLE.z1) / 2;
  const tableM = std({ map: woodTex([126, 64, 34], 21, [1.5, 1]), roughness: .4 });
  add(rbox(tw, .04, td, .012), tableM, V(tcx, TABLE.y - .02, tcz));
  add(rbox(tw - .08, .08, td - .08, .008), tableM, V(tcx, TABLE.y - .08, tcz));
  for (const [x, z] of [[TABLE.x0 + .07, TABLE.z0 + .07], [TABLE.x1 - .07, TABLE.z0 + .07], [TABLE.x0 + .07, TABLE.z1 - .07], [TABLE.x1 - .07, TABLE.z1 - .07]])
    add(new THREE.CylinderGeometry(.025, .018, TABLE.y - .04, 12), tableM, V(x, (TABLE.y - .04) / 2, z));
  add(rbox(.32, .004, td + .1, .002), std({ color: '#e9dcc0', roughness: .8 }), V(.45, TABLE.y + .002, tcz));
  const chairM = std({ map: woodTex([110, 52, 28], 31), roughness: .45 });
  const cg = new THREE.Group(); cg.position.set(1.12, 0, -0.22); cg.rotation.y = -Math.PI / 2; scene.add(cg);
  add(rbox(.42, .04, .42, .012), chairM, V(0, .40, 0), { parent: cg });
  add(rbox(.38, .03, .38, .015), std({ color: '#2f4a6a', roughness: .85 }), V(0, .435, 0), { parent: cg });
  for (const [x, z] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) add(new THREE.CylinderGeometry(.018, .015, .4, 10), chairM, V(x, .2, z), { parent: cg });
  for (const x of [-.18, .18]) add(new THREE.CylinderGeometry(.016, .016, .42, 10), chairM, V(x, .61, -.19), { parent: cg });
  add(rbox(.42, .12, .025, .01), chairM, V(0, .78, -.19), { parent: cg });
  // речі на столі; середина вільна — туди впаде капелюх (план локації §4.15)
  const plateM = std({ color: '#f4efe4', roughness: .2 });
  const plateG = new THREE.Group(); plateG.position.set(.74, TABLE.y, .06); scene.add(plateG); jig(plateG, .7);
  add(new THREE.CylinderGeometry(.11, .08, .018, 32), plateM, V(0, .01, 0), { parent: plateG });
  add(new THREE.TorusGeometry(.045, .03, 12, 24, Math.PI * 1.2), std({ color: '#d48a3a', roughness: .5 }), V(0, .045, 0), { parent: plateG, rot: [-Math.PI / 2, 0, .9] });
  const sb = [new THREE.Vector2(0, 0), new THREE.Vector2(.05, 0), new THREE.Vector2(.06, .05), new THREE.Vector2(.05, .08), new THREE.Vector2(0, .085)];
  jig(add(new THREE.LatheGeometry(sb, 24), std({ color: '#2f4a6a', roughness: .2 }), V(.3, TABLE.y, -.36)), 1.3);
  const news = add(rbox(.3, .006, .22, .002), std({ map: newsTex(), roughness: .9 }), V(.6, TABLE.y + .004, -.47)); news.rotation.y = .35;
  const vaseG = new THREE.Group(); vaseG.position.set(.8, TABLE.y, -.2); scene.add(vaseG); jig(vaseG, 2.1);
  const vaseP = [new THREE.Vector2(0, 0), new THREE.Vector2(.04, 0), new THREE.Vector2(.05, .06), new THREE.Vector2(.025, .14), new THREE.Vector2(.03, .17)];
  add(new THREE.LatheGeometry(vaseP, 24), std({ color: '#d8b040', roughness: .3 }), V(0, 0, 0), { parent: vaseG });
  add(new THREE.CylinderGeometry(.004, .004, .2), std({ color: '#3f7a3a' }), V(0, .25, 0), { parent: vaseG });
  add(new THREE.SphereGeometry(.035, 12, 8), std({ color: '#e84a3a', roughness: .6 }), V(0, .36, 0), { parent: vaseG });
  const keysG = new THREE.Group(); keysG.position.set(.08, TABLE.y, -.32); scene.add(keysG); jig(keysG, .4);
  add(new THREE.TorusGeometry(.018, .004, 8, 20), std({ color: '#c9a64a', metalness: .8, roughness: .3 }), V(0, .004, 0), { rot: [-Math.PI / 2, 0, 0], parent: keysG });
  add(rbox(.05, .004, .015, .002), std({ color: '#c9a64a', metalness: .8, roughness: .3 }), V(.04, .004, 0), { parent: keysG });

  add(new THREE.PlaneGeometry(2.4, 1.7), std({ map: rugTex(), roughness: .95 }), V(-.05, .006, -.15), { rot: [-Math.PI / 2, 0, 0], cast: false });

  // полиці на задній стіні
  const shelfM = std({ map: woodTex([100, 50, 28], 41), roughness: .5 });
  for (const y of [1.35, 1.78]) { add(rbox(.9, .03, .2, .006), shelfM, V(.95, y, RZ0 + .1)); for (const x of [.6, 1.3]) add(rbox(.02, .1, .14, .004), shelfM, V(x, y - .06, RZ0 + .07)); }
  books(V(.55, 1.365, RZ0 + .1), 9, 3);
  jar(V(1.2, 1.365, RZ0 + .1), '#c8e0d0'); jar(V(1.32, 1.365, RZ0 + .1), '#e8d0a0', .8);
  books(V(.95, 1.795, RZ0 + .1), 6, 9);
  plant(V(.7, 1.795, RZ0 + .1), .45, 5);
  // табло (§4.6) на лівій стіні: «КАВИ СЬОГОДНІ 2 → 3 → 4»
  const bf = std({ map: woodTex([110, 60, 30], 51), roughness: .5 });
  add(rbox(.03, .46, .6, .01), bf, BOARD);
  const bmat = std({ map: boardTex(2), roughness: .95 });
  add(new THREE.PlaneGeometry(.52, .39), bmat, V(RX0 + .047, BOARD.y, BOARD.z), { rot: [0, Math.PI / 2, 0], cast: false });
  scene.userData.board = bmat;
  // годинник: стрілки — окрема геометрія, щоб «на потім» прокрутити час (§4.14)
  add(new THREE.CylinderGeometry(.13, .13, .035, 40), std({ color: '#7a2a1e', roughness: .4 }), CLOCK.clone().add(V(0, 0, .02)), { rot: [Math.PI / 2, 0, 0] });
  add(new THREE.CircleGeometry(.11, 40), std({ map: clockTex(), roughness: .6 }), CLOCK.clone().add(V(0, 0, .039)), { cast: false });
  for (const [nm, w, len] of [['h', .014, .055], ['m', .009, .088]]) {
    const pv = new THREE.Group(); pv.position.copy(CLOCK).add(V(0, 0, nm === 'h' ? .042 : .046)); scene.add(pv);
    add(rbox(w, len + .012, .004, .002), std({ color: OUT, roughness: .5 }), V(0, len / 2 - .006, 0), { parent: pv, cast: false });
    clockHands[nm] = pv;
  }
  add(new THREE.CylinderGeometry(.008, .008, .01, 12), std({ color: '#c9a64a', metalness: .7, roughness: .3 }), CLOCK.clone().add(V(0, 0, .05)), { rot: [Math.PI / 2, 0, 0], cast: false });

  // ліва стіна: постер у рамці, полиця з банками, вазон, кошик, торшер
  add(rbox(.04, .62, .48, .01), std({ color: '#2a1d17', roughness: .4 }), V(RX0 + .02, 1.55, -.95));
  add(new THREE.PlaneGeometry(.4, .54), std({ map: posterTex(), roughness: .8 }), V(RX0 + .045, 1.55, -.95), { rot: [0, Math.PI / 2, 0], cast: false });
  add(rbox(.2, .03, .8, .006), shelfM, V(RX0 + .1, 1.3, 1.0));
  jar(V(RX0 + .1, 1.315, .68), '#c8e0d0'); jar(V(RX0 + .1, 1.315, .82), '#f0c8a0', .9); jar(V(RX0 + .1, 1.315, .98), '#d8e8b0', 1.1);
  books(V(RX0 + .1, 1.315, 1.1), 5, 13, V(0, 0, 1));
  plant(V(RX0 + .35, 0, .62), 1.1, 77);
  const basket = [new THREE.Vector2(0, 0), new THREE.Vector2(.18, 0), new THREE.Vector2(.21, .22), new THREE.Vector2(.215, .24)];
  add(new THREE.LatheGeometry(basket, 24), std({ color: '#b08048', roughness: .9 }), V(1.4, 0, -1.25));
  add(new THREE.CylinderGeometry(.015, .015, 1.5), std({ color: '#3a2a20', metalness: .5, roughness: .4 }), V(-1.95, .75, -1.25));
  add(new THREE.CylinderGeometry(.14, .14, .02, 24), std({ color: '#3a2a20' }), V(-1.95, .01, -1.25));
  const shadeP = [new THREE.Vector2(.12, 0), new THREE.Vector2(.2, -.22)];
  add(new THREE.LatheGeometry(shadeP, 32), std({ color: '#f2d9a0', emissive: '#ffb860', emissiveIntensity: 7, side: THREE.DoubleSide, roughness: .8 }), V(-1.95, 1.72, -1.25), { cast: false });
}

/* світло: пресет «Інтер'єр, лампи» (А.2) + холодне вікно + тепле на обличчя (А.8)
   v3.1: ключ не стоїть прямо над головою — верх голови L* ≤ 95 */
const hemi = new THREE.HemisphereLight('#ffe2b8', '#7a5a40', 1.15); scene.add(hemi);
const key = new THREE.SpotLight('#ffb86b', 13, 0, 1.1, .75, 2);
key.position.set(0.3, 2.12, -0.2); key.target.position.set(-0.15, 0, -0.1); scene.add(key, key.target);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.camera.near = .2; key.shadow.camera.far = 6;
{
  add(new THREE.CylinderGeometry(.006, .006, .5), std({ color: '#1a1410' }), V(.3, 2.35, -.2), { cast: false });
  const shP = [new THREE.Vector2(.03, 0), new THREE.Vector2(.09, -.03), new THREE.Vector2(.19, -.17), new THREE.Vector2(.2, -.18)];
  add(new THREE.LatheGeometry(shP, 40), std({ color: '#3f7a64', roughness: .35, metalness: .15, side: THREE.DoubleSide }), V(.3, 2.12, -.2), { cast: false });
  add(new THREE.SphereGeometry(.045, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(14) }), V(.3, 2.0, -.2), { cast: false, recv: false });
}
const win = new THREE.SpotLight('#8fa8ff', 18, 0, .8, .9, 2); win.position.set(-1.25, 1.7, -2.4); win.target.position.set(-.4, .9, 0); scene.add(win, win.target);
const lampFill = new THREE.PointLight('#ffb070', 2.2, 4.5, 2); lampFill.position.set(-1.95, 1.6, -1.2); scene.add(lampFill);
const faceFill = new THREE.PointLight('#ffc890', 0, 1.1, 2); scene.add(faceFill);
const fill = new THREE.DirectionalLight('#ffd9b0', 0.45); fill.position.set(1.2, 1.8, 3.0); scene.add(fill);
// бра над табло — практичне джерело, що читає напис (§4.5)
{ const bl = new THREE.SpotLight('#ffd49a', 4, 0, .9, .8, 2); bl.position.set(RX0 + .24, 2.04, BOARD.z); bl.target.position.set(RX0, 1.58, BOARD.z); scene.add(bl, bl.target);
  const brass = std({ color: '#b08a3a', metalness: .6, roughness: .35 });
  add(new THREE.CylinderGeometry(.012, .012, .2), brass, V(RX0 + .1, 1.97, BOARD.z), { rot: [0, 0, Math.PI / 2], cast: false });
  add(new THREE.CylinderGeometry(.03, .05, .12, 20, 1, true), std({ color: '#b08a3a', metalness: .6, roughness: .35, side: THREE.DoubleSide }), V(RX0 + .2, 1.95, BOARD.z), { cast: false });
  add(new THREE.SphereGeometry(.022, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(12) }), V(RX0 + .2, 1.91, BOARD.z), { cast: false, recv: false }); /* лампочка бра — блик-джерело (v3.1) */ }
// годинник підсвічує кольорова пляма від вікна/люстри (мотивоване слабке світло)
{ const cl = new THREE.SpotLight('#ffe0b0', 2.2, 0, .45, .9, 2); cl.position.set(.22, 2.45, -0.9); cl.target.position.copy(CLOCK); scene.add(cl, cl.target); }
const rim = new THREE.DirectionalLight('#ffd2a0', 0.6); rim.position.set(-1.5, 2.2, -2.5); scene.add(rim);

/* пилинки в промені (§3.4) */
const dust = (() => {
  const n = 140, r = rng(99), base = []; const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const y = .5 + r() * 1.5, rad = (2.1 - y) * .55 * Math.sqrt(r()), a = r() * 7; base.push([.2 + Math.cos(a) * rad, y, -.15 + Math.sin(a) * rad, r() * 7]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tex = ctex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const m = new THREE.PointsMaterial({ size: .006, map: tex, transparent: true, opacity: .45, color: new THREE.Color('#ffe2b0'), blending: THREE.AdditiveBlending, depthWrite: false });
  const p = new THREE.Points(g, m); scene.add(p);
  return f => { for (let i = 0; i < n; i++) { const b = base[i]; pos[i * 3] = b[0] + Math.sin(f * .02 + b[3]) * .03; pos[i * 3 + 1] = b[1] + Math.sin(f * .013 + b[3] * 2) * .04; pos[i * 3 + 2] = b[2] + Math.cos(f * .017 + b[3]) * .03; } g.attributes.position.needsUpdate = true; };
})();

/* ---------- чашка: сюжетний предмет (контур 60 %, точка хвату, А.18) ---------- */
const CUP = new THREE.Group(); scene.add(CUP);
const CUP_R = .052, CUP_H = .11; // ×1,3 від побутових 8 см (§9А.7)
{
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(CUP_R * .85, 0), new THREE.Vector2(CUP_R, .012), new THREE.Vector2(CUP_R, CUP_H - .004), new THREE.Vector2(CUP_R - .004, CUP_H), new THREE.Vector2(CUP_R - .008, CUP_H - .004), new THREE.Vector2(CUP_R - .008, .02)];
  const cupM = std({ color: '#f3ede2', roughness: .22 });
  add(new THREE.LatheGeometry(pts, 40), cupM, V(0, 0, 0), { parent: CUP, hull: .6 });
  add(new THREE.CylinderGeometry(CUP_R + .001, CUP_R + .001, .018, 40, 1, true), std({ color: '#c23a2e', roughness: .3 }), V(0, .06, 0), { parent: CUP });
  add(new THREE.CircleGeometry(CUP_R - .009, 32), std({ color: '#3a1a0c', roughness: .15 }), V(0, CUP_H - .02, 0), { rot: [-Math.PI / 2, 0, 0], parent: CUP });
  const handle = add(new THREE.TorusGeometry(.026, .008, 12, 24, Math.PI * 1.3), cupM, V(CUP_R + .012, .06, 0), { parent: CUP, hull: .6 });
  handle.rotation.z = -Math.PI * .65;
}
const HANDLE_LOCAL = V(CUP_R + .03, .06, 0); // точка хвату
const steam = (() => {
  const tex = ctex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const sp = []; for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: '#fff1dc' })); scene.add(s); sp.push(s); }
  return (f, top, on) => sp.forEach((s, i) => {
    const ph = ((f + i * 9) % 60) / 60; s.visible = on > 0;
    s.position.set(top.x + Math.sin(ph * 6 + i) * .015, top.y + .02 + ph * .17, top.z + Math.cos(ph * 5 + i) * .012);
    s.scale.setScalar(.03 + ph * .05); s.material.opacity = on * .22 * Math.sin(ph * Math.PI);
  });
})();
// перемикання табло: крейдяний пил від дошки в кімнату (+x)
const FLIPS = [[24, 3], [271, 4]];
const chalk = (() => {
  const n = 40, r = rng(5), pos = new Float32Array(n * 3), dir = [];
  for (let i = 0; i < n; i++) dir.push([(r() - .5) * .3, (r() - .2) * .2, .03 + r() * .12]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size: .009, color: '#f6f2e8', transparent: true, depthWrite: false });
  const p = new THREE.Points(g, m); scene.add(p);
  return (f) => {
    const fl = FLIPS.filter(([a]) => f >= a).pop(); const t = fl ? (f - fl[0]) / 24 : -1;
    p.visible = t > 0 && t < 1; if (!p.visible) return; m.opacity = (1 - t) * .9;
    for (let i = 0; i < n; i++) { pos[i * 3] = BOARD.x + .03 + dir[i][2] * ss(t * 1.5); pos[i * 3 + 1] = BOARD.y - .07 + dir[i][1] * ss(t * 1.5) - t * t * .08; pos[i * 3 + 2] = BOARD.z + dir[i][0] * ss(t * 1.5); }
    g.attributes.position.needsUpdate = true;
  };
})();

/* ---------- герой: об'ємна фігура (§8.1–8.2, А.16) ---------- */
const H = 0.37;
const hero = {};
const mk = (m, v) => { m.userData.mask = v; return m; }; // маска AO: 1 — голова без AO, 0,5 — тіло (v3.1)
{
  const root = new THREE.Group(); scene.add(root); hero.root = root;
  const body = new THREE.Group(); body.position.y = 0.72; root.add(body); hero.body = body;
  const TH = 0.41, R = 0.205; hero.TH = TH;
  const prof = []; for (let i = 0; i <= 28; i++) { const t = i / 28; const r = R * Math.pow(Math.sin(Math.PI * t), 0.8) * (1 + .15 * (1 - 2 * t)); prof.push(new THREE.Vector2(Math.max(r, 1e-4), t * TH)); }
  hero.torsoR = t => R * Math.pow(Math.sin(Math.PI * t), 0.8) * (1 + .15 * (1 - 2 * t));
  const torso = mk(add(new THREE.LatheGeometry(prof, 48), std({ map: knitTex(), roughness: .8 }), V(0, 0, 0), { parent: body, hull: 1 }), .5);
  torso.scale.z = .8; hero.torso = torso;
  const btnM = std({ color: '#d9a640', metalness: .5, roughness: .28 });
  for (const y of [.11, .19]) { const t = y / TH; mk(add(new THREE.SphereGeometry(.011, 12, 8), btnM, V(0, y, hero.torsoR(t) + .002), { parent: torso }), .5).scale.z = .6; }
  const scarfM = std({ color: '#e0a526', roughness: .85 });
  const scarf = mk(add(new THREE.TorusGeometry(.115, .034, 14, 40), scarfM, V(0, .37, 0), { parent: body, hull: 1, rot: [Math.PI / 2, 0, 0] }), .5); scarf.scale.y = .85;
  const tailPivot = new THREE.Group(); tailPivot.position.set(.06, .36, .1); body.add(tailPivot); hero.tail = tailPivot;
  mk(add(new THREE.CapsuleGeometry(.03, .13, 6, 14), scarfM, V(0, -.08, .015), { parent: tailPivot, hull: 1 }), .5).scale.z = .45;
  const headPivot = new THREE.Group(); headPivot.rotation.order = 'YXZ'; headPivot.position.y = 0.38; body.add(headPivot); hero.headPivot = headPivot;
  const hg = new THREE.SphereGeometry(1, 72, 48); hg.rotateY(-Math.PI / 2);
  // шкіра множиться на 0,88: біла #f4f1ea під теплим ключем клипувала червоний канал на 40–50 % голови (v3.1)
  const headM = std({ map: faceTex, color: new THREE.Color(.88, .88, .88), emissiveMap: glowTex, emissive: '#ffffff', emissiveIntensity: 7, roughness: .85 });
  const head = mk(add(hg, headM, V(0, .185, 0), { parent: headPivot, hull: 1 }), 1); head.scale.set(.2035, .185, .185); hero.head = head;
  // капелюх: справжня геometria з товщиною крисів (§8.7); у кульмінації злітає
  const hat = new THREE.Group(); headPivot.add(hat); hero.hat = hat;
  const hatM = std({ color: '#8c2f1f', roughness: .6 });
  mk(add(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), hatM, V(0, .0, 0), { parent: hat, hull: 1 }), .5).scale.set(.15, .13, .14);
  mk(add(new THREE.CylinderGeometry(.215, .215, .012, 48), hatM, V(0, .004, 0), { parent: hat, hull: 1 }), .5).scale.z = .9;
  mk(add(new THREE.CylinderGeometry(.152, .152, .032, 48, 1, true), std({ color: OUT, roughness: .5 }), V(0, .026, 0), { parent: hat }), .5).scale.z = .93;
  const skinM = std({ color: new THREE.Color(SKIN).multiplyScalar(.88), roughness: .7 });
  hero.hands = [0, 1].map(() => mk(add(new THREE.SphereGeometry(.037, 24, 16), skinM, V(0, 0, 0), { hull: 1 }), .7));
  const shoeM = std({ color: '#5a3422', roughness: .55 });
  hero.feet = [0, 1].map(() => {
    const g = new THREE.Group(); scene.add(g);
    mk(add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), shoeM, V(0, .003, .02), { parent: g, hull: 1 }), .5).scale.set(.046, .055, .072);
    add(new THREE.CircleGeometry(1, 24), shoeM, V(0, .003, .02), { parent: g, rot: [Math.PI / 2, 0, 0] }).scale.set(.046, .072, 1);
    const ct = add(new THREE.CircleGeometry(.1, 24), new THREE.MeshBasicMaterial({ map: ctex(64, 64, c => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(20,10,5,.55)'); gr.addColorStop(1, 'rgba(20,10,5,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), V(0, .008, .02), { parent: g, rot: [-Math.PI / 2, 0, 0], cast: false });
    ct.scale.set(.7, 1, 1); ct.userData.noMask = true;
    return g;
  });
  // кінцівки кольору контуру; власне слабке світіння тримає їх вище L* 5 у тіні (v3.1)
  hero.limbMat = std({ color: OUT, roughness: .5, emissive: OUT, emissiveIntensity: .35 });
  hero.limbs = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), hero.limbMat); m.castShadow = true; m.receiveShadow = true; m.userData.mask = .5; scene.add(m); return m; });
}
const ARM_L = 1.2 * H, LEG_L = 0.72, LIMB_R = { arm: .06 * H / 2, leg: .065 * H / 2 };

/* ---------- хореографія: таймінги від слів озвучки (кадри при 30 к/с) ----------
   «Він п'є(10) вже третю(24) чашку(37) кави(48). Бачите(68), кава(85) не(93) будить(100).
    Вона(115) лише ховає(130) втому(142) на(153) потім(159). А потім(183) утома(195)
    приходить(209) уся(223) разом(234). Тож(256) по(268) четверту(271).» */
const P = V(-0.26, 0, -0.08), YAW = 1.0;
const FWD = V(Math.sin(YAW), 0, Math.cos(YAW)), LEFT = V(Math.cos(YAW), 0, -Math.sin(YAW)), RIGHT = LEFT.clone().negate();
const T = { sipEnd: 12, lowEnd: 30, putStart: 70, contact: 84, release: 88, clock0: 152, clock1: 178, launch: 209, land: 234, grab: 271, liftEnd: 292 };
const FEET = [0, 1].map(i => P.clone().addScaledVector(i === 0 ? LEFT : RIGHT, .09).addScaledVector(FWD, -.01));
// нахил тулуба і стиснення — ключі (§9.7, §11.3); усе — чиста функція кадру (А.18)
const LEANK = [[0, .03], [60, .03], [72, .0], [80, .09], [88, .08], [98, .03], [124, .03], [132, .02], [150, .02], [160, .01], [186, 0], [194, .07], [200, .0], [206, -.08], [214, -.06], [228, .02], [240, .11], [256, .1], [262, -.02], [266, .0], [271, .09], [278, .04], [290, -.02], [306, -.02]];
const SQK = [[0, 0], [186, 0], [192, -.05], [196, -.055], [203, .06], [208, .065], [214, 0], [232, -.01], [240, -.035], [256, -.03], [262, 0], [306, 0]];
const leanAt = f => crKeys(LEANK, f), sqAt = f => crKeys(SQK, f);
const ROLLK = f => .045 * ss(seg(f, 198, 206)) * (1 - ss(seg(f, 214, 228))) - .02 * ss(seg(f, 236, 244)) * (1 - ss(seg(f, 256, 264)));
// гра: доріжка виразів; кожна зміна — під кліпанням (§10.4–10.6)
const TRACK = [[0, 'sip'], [16, 'smile', .25], [92, 'tired', .2], [128, 'yawnHide', .3], [150, 'tired', .15], [186, 'yawn', 0], [232, 'tired', .25], [260, 'smug', .4], [276, 'joy', .5]];
const BLINKS = [16, 46, 66, 92, 128, 150, 186, 232, 260, 276, 300];
function exprAt(f) { f = Math.round(f); let e = TRACK[0][1]; for (const k of TRACK) if (f >= k[0]) e = k[1]; return e; }
function lidAt(f) { f = Math.round(f); for (const b of BLINKS) { const d = f - b; if (d === -2 || d === 1) return .5; if (d === -1 || d === 0) return 1; } return 0; }
function actingSquash(f) {
  let sy = 0;
  for (const [f0, , s] of TRACK) { if (!s) continue; const d = f - f0; if (d >= -6 && d < 0) sy += -.03 * s * ss((d + 6) / 6); else if (d >= 0 && d < 16) sy += (.05 * s * Math.exp(-d / 5) * Math.cos(d * .5)) - .03 * s * Math.exp(-d / 1.5); }
  return sy;
}

/* камера: один дубль, жива, на рівні очей і вище (§13); az — навколо P, az = YAW — фас */
const CAMK = [
  [0, [1.50, 1.20, 1.40, -0.34, 1.24, 0.02, 64]],
  [14, [1.46, 1.26, 1.40, -0.32, 1.22, 0.01, 65]],
  [30, [1.37, 1.36, 1.41, -0.30, 1.20, 0.00, 66]],
  [62, [1.30, 1.45, 1.42, -0.20, 1.10, -0.02, 68]],
  [108, [1.26, 1.30, 1.42, -0.24, 1.20, -0.06, 66]],
  [138, [1.00, 1.50, 1.48, -0.20, 1.32, -0.30, 68]],
  [158, [0.62, 1.78, 1.52, -0.16, 1.46, -0.56, 70]],
  [178, [0.66, 1.80, 1.50, -0.16, 1.42, -0.50, 70]],
  [198, [0.82, 1.92, 1.46, 0.05, 1.32, -0.12, 72]],
  [236, [0.88, 2.02, 1.45, 0.08, 1.22, -0.10, 72]],
  [262, [1.20, 1.45, 1.42, -0.12, 1.15, -0.04, 66]],
  [306, [1.38, 1.02, 1.40, -0.22, 1.18, -0.04, 62]],
];
// рух розмивається (180° затвор, 4 підкадри) лише там, де камера чи предмети швидкі (v3.1)
const MB = [[138, 166], [196, 242], [262, 282]];
function setCamera(f) {
  const [az, r, y, tx, ty, tz, fov] = crKeys(CAMK, f);
  const hx = Math.sin(f * .21) * .004 + Math.sin(f * .057 + 1) * .006, hy = Math.cos(f * .17) * .004;
  const dl = f - T.land, shake = dl > 0 && dl < 14 ? .007 * Math.exp(-dl / 4) * Math.sin(dl * 3.1) : 0; // поштовх від удару
  camera.position.set(P.x + Math.sin(az) * r + hx, y + hy + shake, P.z + Math.cos(az) * r);
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(tx, ty + shake * .5, tz);
  camera.rotateZ((1.6 + .8 * Math.sin(f / 37)) * Math.PI / 180 * Math.sin(f / 55 + .6));
  camera.updateMatrixWorld(true);
  return Math.hypot(camera.position.x - tx, camera.position.y - ty, camera.position.z - tz);
}

/* ---------- пози тіла ---------- */
function poseBody(f) {
  hero.root.position.copy(P); hero.root.rotation.y = YAW;
  const lean = leanAt(f), sq = sqAt(f) + actingSquash(f), breath = .007 * Math.sin(f / 96 * Math.PI * 2);
  hero.body.position.y = .72 + sq * .3;
  hero.body.rotation.set(lean, 0, ROLLK(f));
  const sy = 1 + sq + breath, sx = 1 / Math.sqrt(sy);
  hero.body.scale.set(sx, sy, sx);
  hero.root.updateMatrixWorld(true);
  return lean;
}
// вторинний рух: пружини капелюха й хвоста шарфа, симуляція від кадру 0 (детерміновано)
function springs(f) {
  const D = k => leanAt(k) + 1.5 * (sqAt(k) + actingSquash(k));
  let x = 0, v = 0, xt = 0, vt = 0; const n = Math.floor(f); let a = [0, 0], b = [0, 0];
  for (let k = 1; k <= n + 1; k++) {
    const acc = D(k + 1) - 2 * D(k) + D(k - 1);
    v += -.12 * x - .25 * v - acc * 4; x += v; vt += -.08 * xt - .18 * vt - acc * 9; xt += vt;
    if (k === n) a = [x, xt]; if (k === n + 1) b = [x, xt];
  }
  const t = f - n; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}
const bodyPt = (x, y, z) => V(x, y, z).applyMatrix4(hero.body.matrixWorld);
const pivotPt = (x, y, z) => V(x, y, z).applyMatrix4(hero.headPivot.matrixWorld);
const qOf = o => o.getWorldQuaternion(new THREE.Quaternion());
const qE = (x, y, z, ord = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, ord));

/* ---------- чашка: стан рахується з номера кадру (А.18) ---------- */
const C1 = V(0.0, TABLE.y, 0.04);
const SHOULDER_REF = P.clone().addScaledVector(RIGHT, .15).add(V(0, 1.01, 0));
const TABLE_Q = (() => { const d = SHOULDER_REF.clone().sub(C1); return qE(0, Math.atan2(-d.z, d.x) - .25, 0); })();
const SIP_PHI = Math.PI + .35, SIP_TH = -.55;
function sipPose() { // губа торкається правого кутика рота; рот видно з камери зліва (v3.1)
  const qL = qE(SIP_TH, SIP_PHI, 0);
  const rim = V(0, 0, -1).applyAxisAngle(V(0, 1, 0), -SIP_PHI).multiplyScalar(CUP_R - .002).add(V(0, CUP_H, 0)).applyQuaternion(qL);
  const corner = V(-.064, .104, .16); // кутик рота на −20° довготи: рот лишається видимим
  const pL = corner.sub(rim);
  return { p: pivotPt(pL.x, pL.y, pL.z), q: qOf(hero.headPivot).multiply(qL) };
}
const chestPose = () => ({ p: bodyPt(-.05, .17, .25), q: qOf(hero.body).multiply(qE(0, Math.PI + .35, 0)) });
const toastPose = f => ({ p: bodyPt(-.1, .40 + .006 * Math.sin(f / 9), .28), q: qOf(hero.body).multiply(qE(0, Math.PI + .35, -.12)) });
const tablePoseC = () => ({ p: C1.clone(), q: TABLE_Q.clone() });
function mixPose(a, b, t, arc) { const p = a.p.clone().lerp(b.p, t); p.y += Math.sin(Math.PI * t) * arc; return { p, q: a.q.clone().slerp(b.q, t) }; }
function cupPose(f) {
  let s;
  if (f < T.sipEnd) s = sipPose();
  else if (f < T.lowEnd) s = mixPose(sipPose(), chestPose(), eio(seg(f, T.sipEnd, T.lowEnd)), .02);
  else if (f < T.putStart) { s = chestPose(); s.p.y += .004 * Math.sin((f - T.lowEnd) / 7); }
  else if (f < T.contact) s = mixPose(chestPose(), tablePoseC(), eio(seg(f, T.putStart, T.contact)), .05);
  else if (f < T.grab + 2) s = tablePoseC();
  else if (f < T.liftEnd) s = mixPose(tablePoseC(), toastPose(f), eio(seg(f, T.grab + 2, T.liftEnd)), .05);
  else s = toastPose(f);
  return s;
}
function jiggle(f, ph) { // відгук речей на удар капелюха (§4.14)
  const d = f - T.land; if (d < 0 || d > 22) return [0, 0];
  const e = Math.exp(-d / 3.5); return [.007 * Math.abs(Math.sin(d * 1.9 + ph)) * e, .05 * Math.sin(d * 2.3 + ph * 2) * e];
}
function placeCup(f) {
  const s = cupPose(f);
  CUP.position.copy(s.p); CUP.quaternion.copy(s.q);
  let wob = 0; // постав: здригання й осідання (§9А.1, фаз. 4–5)
  if (f >= T.contact && f < T.contact + 12) wob += .06 * Math.exp(-(f - T.contact) / 3) * Math.sin((f - T.contact) * 1.6);
  if (f >= T.grab && f < T.grab + 4) wob += .04 * Math.exp(-(f - T.grab)) * Math.sin((f - T.grab) * 2.5);
  const [jy, jr] = f >= T.contact && f < T.grab ? jiggle(f, 1.1) : [0, 0];
  CUP.position.y += jy; wob += jr;
  if (wob) CUP.rotateOnWorldAxis(FWD, wob);
  CUP.updateMatrixWorld(true);
}
const gripOf = () => HANDLE_LOCAL.clone().add(V(.02, 0, 0)).applyMatrix4(CUP.matrixWorld);

/* ---------- капелюх: на голові → політ (параболa g = 9,8, зависання) → стіл ---------- */
const HAT_ON = { p: V(0, .3, 0), r: [-.08, 0, .1] };
const HAT_LAND = V(.38, TABLE.y + .006, 0.0), HAT_QEND = qE(0, .6, 0);
const GF = 9.8 / (FPS * FPS); // м/кадр²
let HAT0 = null, HP = null;
function hatPlan() {
  const y0 = HAT0.p.y, YA = 1.70, vy = Math.sqrt(2 * GF * (YA - y0)), tr = vy / GF, tf = Math.sqrt(2 * (YA - HAT_LAND.y) / GF);
  const HG = clamp((T.land - T.launch) - tr - tf, 4, 10); // зависання 4–10 кадрів (§9А.4)
  return { y0, YA, vy, tr, tf, HG, tot: tr + HG + tf };
}
function hatFlight(f) {
  const t = Math.max(0, f - T.launch), { y0, YA, vy, tr, tf, HG, tot } = HP;
  if (t >= tot) { const d = t - tot; const sy = 1 - .28 * Math.exp(-d / 2.5) * Math.cos(d * 1.2); return { c: HAT_LAND.clone().add(V(0, .06, 0)), p: HAT_LAND.clone(), q: HAT_QEND.clone(), sy, landed: true }; }
  const u = (Math.min(t, tr) + .3 * clamp(t - tr, 0, HG) + Math.max(0, t - tr - HG)) / (tr + .3 * HG + tf);
  let y; if (t < tr) y = y0 + vy * t - .5 * GF * t * t; else if (t < tr + HG) y = YA + .006 * Math.sin(Math.PI * (t - tr) / HG); else { const d = t - tr - HG; y = YA - .5 * GF * d * d; }
  const c0 = HAT0.p.clone().add(V(0, .06, 0).applyQuaternion(HAT0.q)), c1 = HAT_LAND.clone().add(V(0, .06, 0));
  const c = c0.clone().lerp(c1, u); c.y = y + .06 * (1 - u) + .06 * u;
  const axis = V(c1.x - c0.x, 0, c1.z - c0.z).normalize().cross(V(0, 1, 0)).normalize();
  const q = HAT0.q.clone().slerp(HAT_QEND, ss(u)).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, -Math.PI * 2 * eio(u)));
  return { c, p: c.clone().sub(V(0, .06, 0).applyQuaternion(q)), q, sy: 1, landed: false };
}
function placeHat(f, sp) {
  const hat = hero.hat;
  if (f < T.launch) {
    if (hat.parent !== hero.headPivot) hero.headPivot.add(hat);
    const pop = .022 * ss(seg(f, 200, T.launch)); // тиск зсередини перед відривом
    hat.position.copy(HAT_ON.p).add(V(0, pop, 0)); hat.rotation.set(HAT_ON.r[0] + sp * .5 - pop * 2, 0, HAT_ON.r[2] + pop * 3); hat.scale.set(1, 1, 1);
  } else {
    if (hat.parent !== scene) scene.add(hat);
    const h = hatFlight(f); hat.position.copy(h.p); hat.quaternion.copy(h.q); const sx = 1 / Math.sqrt(h.sy); hat.scale.set(sx, h.sy, sx);
  }
  hat.updateMatrixWorld(true);
}
// пил від удару по стільниці
const puff = (() => {
  const n = 36, r = rng(17), pos = new Float32Array(n * 3), d = [];
  for (let i = 0; i < n; i++) d.push([r() * 7, .6 + r() * .6, r()]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size: .012, color: '#f3e6cc', transparent: true, depthWrite: false });
  const p = new THREE.Points(g, m); scene.add(p);
  return f => {
    const t = (f - T.land) / 20; p.visible = t > 0 && t < 1; if (!p.visible) return; m.opacity = (1 - t) * .75;
    for (let i = 0; i < n; i++) { const [a, sp, up] = d[i], rr = .2 + .2 * sp * (1 - Math.exp(-t * 5)); pos[i * 3] = HAT_LAND.x + Math.cos(a) * rr; pos[i * 3 + 1] = TABLE.y + .01 + up * .06 * (1 - Math.exp(-t * 4)) - t * t * .02; pos[i * 3 + 2] = HAT_LAND.z + Math.sin(a) * rr * .9; }
    g.attributes.position.needsUpdate = true;
  };
})();

/* ---------- погляд (§9.8): ціль у світі; голова — 65 %, решта — зіниці ---------- */
const GAZE = [[0, 'ahead'], [14, 'cup'], [46, 'ahead'], [64, 'cam'], [78, 'cup'], [92, 'low'], [126, 'ahead'], [150, 'clock'], [176, 'ahead'], [196, 'up'], [T.launch, 'hat'], [238, 'hatT'], [256, 'cam'], [266, 'cup'], [276, 'cam']];
function gazePoint(name, f) {
  const hw = hero.head.getWorldPosition(V(0, 0, 0));
  switch (name) {
    case 'cup': return CUP.position.clone().add(V(0, .08, 0));
    case 'cam': return camera.position.clone();
    case 'ahead': return hw.clone().addScaledVector(FWD, 2).setY(1.15);
    case 'low': return P.clone().addScaledVector(FWD, .9).setY(.7);
    case 'clock': return CLOCK.clone();
    case 'up': return hw.clone().addScaledVector(FWD, .5).setY(2.5);
    case 'hat': return hatFlight(Math.max(f, T.launch)).c;
    case 'hatT': return HAT_LAND.clone().add(V(0, .08, 0));
  }
}
function gazeTarget(f) {
  let i = 0; while (i < GAZE.length - 1 && GAZE[i + 1][0] <= f) i++;
  const cur = gazePoint(GAZE[i][1], f); if (i === 0) return cur;
  const prev = gazePoint(GAZE[i - 1][1], f);
  // голова не швидша за ~5° на кадр (v3.1): тривалість переводу погляду росте з кутом
  const hw = hero.head.getWorldPosition(V(0, 0, 0)), ang = THREE.MathUtils.radToDeg(prev.clone().sub(hw).angleTo(cur.clone().sub(hw)));
  return prev.lerp(cur, ss(seg(f, GAZE[i][0], GAZE[i][0] + Math.max(6, ang / 5 * 1.5))));
}
function headAngles(target) {
  const inv = new THREE.Matrix4().copy(hero.body.matrixWorld).invert();
  const l = target.clone().applyMatrix4(inv).sub(V(0, .565, 0));
  return { yaw: Math.atan2(l.x, l.z), pitch: Math.atan2(-l.y, Math.hypot(l.x, l.z)) };
}

/* ---------- руки: пози-доріжки; руки ніколи не висять без справи (v3.1) ---------- */
const HANDS = {
  R: [[0, T.release, 'grip'], [98, 186, 'rest'], [194, 196, 'antic'], [205, 222, 'up'], [236, 262, 'hang'], [266, 266, 'cock'], [T.grab, 999, 'grip']],
  L: [[0, 124, 'hip'], [132, 148, 'mouth'], [158, 186, 'hip'], [194, 196, 'antic'], [205, 222, 'up'], [236, 262, 'hang'], [268, 999, 'hip']],
};
const REST_R = V(-0.095, TABLE.y + .036, .11);
function handPoint(side, name, f) {
  const s = side === 'L' ? 1 : -1;
  switch (name) {
    case 'grip': return gripOf();
    case 'rest': return REST_R.clone();
    case 'hip': return bodyPt(.19 * s, .08, .02);
    case 'mouth': return pivotPt(.03, .1, .215);
    case 'antic': return bodyPt(.2 * s, .05, .02);
    case 'up': return bodyPt(.33 * s, .62 + .01 * Math.sin(f / 5), -.02);
    case 'hang': return s > 0 ? bodyPt(.23, 0, -.05) : bodyPt(-.22, -.08, .07);
    case 'cock': return bodyPt(-.24, .05, -.05);
  }
}
function handAt(side, f) {
  const K = HANDS[side];
  for (let i = 0; i < K.length; i++) {
    const [a, b, nm] = K[i];
    if (f >= a && f <= b) return { p: handPoint(side, nm, f), name: nm };
    if (i + 1 < K.length && f > b && f < K[i + 1][0]) {
      const t = eio(seg(f, b, K[i + 1][0])); const p = handPoint(side, nm, f).lerp(handPoint(side, K[i + 1][2], f), t);
      p.y += .04 * Math.sin(Math.PI * t); return { p, name: nm + '>' + K[i + 1][2] };
    }
  }
  return { p: handPoint(side, K[K.length - 1][2], f), name: K[K.length - 1][2] };
}

/* ---------- постобробка: AO з маскою, DOF, bloom (HDR-поріг), ACES, грейдинг (А.3–А.6) ---------- */
const rt = new THREE.WebGLRenderTarget(W, HGT, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(W, HGT);
composer.addPass(new RenderPass(scene, camera));
const noAO = new SavePass(new THREE.WebGLRenderTarget(W, HGT, { type: THREE.HalfFloatType })); composer.addPass(noAO);
const gtao = new GTAOPass(scene, camera, W, HGT); gtao.blendIntensity = .8; gtao.updateGtaoMaterial({ radius: .25, distanceExponent: 1, thickness: 1, scale: 1 });
composer.addPass(gtao);
// маска AO (v3.1): голова 1 — без AO (обличчя-пластина не брудниться), тіло 0,5, світ 0
const maskRT = new THREE.WebGLRenderTarget(W, HGT, { samples: 4 });
const maskMats = new Map(); const maskMat = v => { if (!maskMats.has(v)) maskMats.set(v, new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v) })); return maskMats.get(v); };
const aoMix = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tNoAO: { value: noAO.renderTarget.texture }, tMask: { value: maskRT.texture } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse,tNoAO,tMask; varying vec2 vUv;
    void main(){ vec4 a=texture2D(tDiffuse,vUv); vec4 b=texture2D(tNoAO,vUv); float m=texture2D(tMask,vUv).r; gl_FragColor=vec4(mix(a.rgb,b.rgb,m),1.0); }`,
});
aoMix.uniforms.tNoAO.value = noAO.renderTarget.texture; aoMix.uniforms.tMask.value = maskRT.texture; // ShaderPass клонує uniforms без текстур RT
composer.addPass(aoMix);
if (QS.get('aomask') === '0') aoMix.enabled = false; /* для порівняння: ?aomask=0 */
function renderMask() {
  const saved = [];
  scene.traverse(o => {
    if (!(o.isMesh || o.isPoints || o.isSprite)) return;
    saved.push([o, o.material, o.visible]);
    if (o.isPoints || o.isSprite || o.userData.hull || o.userData.noMask) { o.visible = false; return; }
    o.material = maskMat(o.userData.mask || 0);
  });
  const bg = scene.background; scene.background = new THREE.Color(0, 0, 0);
  renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(maskRT); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.background = bg; for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
}
const bokeh = new BokehPass(scene, camera, { focus: 2, aperture: .001, maxblur: .008 }); composer.addPass(bokeh);
{ // спрайти й точки не пишуть глибину для DOF (інакше пара дає темні смуги)
  const r0 = bokeh.render.bind(bokeh);
  bokeh.render = (...a) => { const hid = []; scene.traverse(o => { if ((o.isSprite || o.isPoints) && o.visible) { o.visible = false; hid.push(o); } }); r0(...a); hid.forEach(o => o.visible = true); };
}
const bloom = new UnrealBloomPass(new THREE.Vector2(W, HGT), .75, .5, 5.0); // v3.1: блики дають практичні джерела, а не шкіра composer.addPass(bloom);
composer.addPass(new OutputPass());
// грейдинг: S-крива не чіпає тіні нижче ~5 % (v3.1: p5 ≥ 10, «чорне» < 3 %)
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uAspect: { value: W / HGT } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uAspect; varying vec2 vUv;
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb;
      float hk=smoothstep(0.96,1.0,max(c.r,max(c.g,c.b)));
      float l0=dot(c,vec3(0.2126,0.7152,0.0722));
      vec3 s=c*c*(3.0-2.0*c); c=mix(c,s,0.32*smoothstep(0.06,0.3,l0));
      float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(l),c,0.85);
      c+=vec3(0.025,0.008,-0.02)*smoothstep(0.45,0.85,l)*(1.0-smoothstep(0.85,1.0,max(c.r,max(c.g,c.b))))+vec3(-0.008,0.0,0.02)*(1.0-smoothstep(0.0,0.4,l));
      vec2 d=vUv-0.5; d.x*=uAspect; float vg=1.0-0.13*smoothstep(0.25,0.8,length(d)*1.25);
      c*=mix(vg,1.0,hk);
      c=c*0.965+0.035*vec3(1.0,0.93,0.86)*0.9;
      gl_FragColor=vec4(clamp(c,0.0,1.0),1.0); }`,
});
composer.addPass(grade);

/* ---------- сторожі (§23.2, А.19) ---------- */
const guards = [];
function guard(level, name, f, info) { guards.push(`GUARD ${level} ${name} f=${f} ${info}`); }
// колайдери світу для повного тіла (v3.1): коробки й сфери
const BOXES = [
  ['table', TABLE.x0, TABLE.y - .1, TABLE.z0, TABLE.x1, TABLE.y, TABLE.z1],
  ['chair', 1.12 - .21, .38, -0.22 - .21, 1.12 + .21, .45, -0.22 + .21],
  ['wallL', -9, -9, -9, RX0, 9, 9], ['wallB', -9, -9, -9, 9, 9, RZ0], ['ceiling', -9, CEIL, -9, 9, 9, 9], ['floor', -9, -9, -9, 9, 0, 9],
];
const SPHERES = [['lampshade', V(.3, 2.03, -.2), .2]];
function penetration(pt, r) {
  let best = null;
  for (const [nm, x0, y0, z0, x1, y1, z1] of BOXES) {
    const d = Math.min(pt.x + r - x0, x1 - pt.x + r, pt.y + r - y0, y1 - pt.y + r, pt.z + r - z0, z1 - pt.z + r);
    if (d > 0 && (!best || d > best[1])) best = [nm, d];
  }
  for (const [nm, c, rr] of SPHERES) { const d = rr + r - pt.distanceTo(c); if (d > 0 && (!best || d > best[1])) best = [nm, d]; }
  return best;
}
const UNIT = []; for (let i = 0; i < 14; i++) { const y = 1 - 2 * (i + .5) / 14, rr = Math.sqrt(1 - y * y), a = i * 2.39996; UNIT.push(V(Math.cos(a) * rr, y, Math.sin(a) * rr)); }
function samplesOf(part) {
  const out = [];
  if (part === 'head') for (const u of UNIT) out.push(hero.head.localToWorld(u.clone()));
  if (part === 'torso') for (const t of [.15, .35, .55, .75]) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, r = hero.torsoR(t); out.push(hero.torso.localToWorld(V(Math.cos(a) * r, t * hero.TH, Math.sin(a) * r))); }
  if (part === 'hat') { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; out.push(hero.hat.localToWorld(V(Math.cos(a) * .215, -.002, Math.sin(a) * .19))); } out.push(hero.hat.localToWorld(V(0, .13, 0))); }
  if (part === 'cup') { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; out.push(CUP.localToWorld(V(Math.cos(a) * CUP_R, .001, Math.sin(a) * CUP_R)), CUP.localToWorld(V(Math.cos(a) * CUP_R, CUP_H, Math.sin(a) * CUP_R))); } }
  return out;
}
function inHead(pt, pad = 0) { const l = hero.head.worldToLocal(pt.clone()); return l.length() < 1 - pad; }

/* ---------- кадр ---------- */
let lastBoard = 2;
const AT_SPEC = new Set();
function buildFrame(f, { guardsOn = true } = {}) {
  const fi = Math.round(f);
  const dist = setCamera(f);
  const lean = poseBody(f);
  const [sp, spt] = springs(f);

  // голова: спершу без повороту (для пози ковтка), далі за поглядом; голова відстає на 3 кадри (§11.12)
  const sipTilt = -.12 * (1 - ss(seg(f, 8, 18))) - .18 * ss(seg(f, 198, 204)) * (1 - ss(seg(f, 214, 222)));
  hero.headPivot.rotation.set(sipTilt, 0, 0); hero.root.updateMatrixWorld(true);
  placeCup(f);
  if (f >= T.launch) placeHat(f, sp); // траєкторія капелюха не залежить від голови
  const tg = gazeTarget(f), tgLag = gazeTarget(Math.max(0, f - 3));
  const ha = headAngles(tgLag), ea = headAngles(tg);
  const hy = clamp(ha.yaw * .65, -1.2, 1.2), hp = clamp(ha.pitch * .65 + sipTilt, -.4, .35);
  hero.headPivot.rotation.set(hp, hy, 0);
  hero.root.updateMatrixWorld(true);
  placeCup(f); placeHat(f, sp);
  const px = clamp((ea.yaw - hy) * 40, -10, 10), py = clamp((ea.pitch - hp) * 40, -7, 7);
  hero.tail.rotation.set(-.15 + spt * .8 - lean * .9, 0, .05);

  // обличчя: профільний набір від кута камери в системі голови (§8.4)
  const camL = hero.headPivot.worldToLocal(camera.position.clone()).sub(V(0, .185, 0));
  const camLon = THREE.MathUtils.radToDeg(Math.atan2(camL.x, camL.z)), aL = Math.abs(camLon);
  const sh = Math.sign(camLon) * clamp((aL - 35) / 25, 0, 1) * .42 * Math.min(aL, 100);
  const keyDir = key.position.clone().sub(hero.head.getWorldPosition(V(0, 0, 0)));
  drawFace({ expr: exprAt(f), lid: lidAt(f), px, py, sh, hl: [clamp(keyDir.dot(LEFT) * .5, -.4, .4), -.35] });

  // кисті
  const R = handAt('R', f), L = handAt('L', f);
  const hR = R.p, hL = L.p;
  hero.hands[0].position.copy(hL); hero.hands[1].position.copy(hR);
  FEET.forEach((p, i) => { hero.feet[i].position.copy(p); hero.feet[i].rotation.y = YAW; });

  // кінцівки-трубки; ширина трубки обмежена на крупних планах (v3.1)
  const dRoot = camera.position.distanceTo(hero.root.position.clone().add(V(0, .75, 0)));
  const wpp = 2 * dRoot * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / HGT; // метрів на піксель
  const back = FWD.clone().negate();
  const armBend = (s, nm) => {
    const side = (s > 0 ? LEFT : RIGHT).clone();
    if (nm === 'hip' || nm === 'up') return side.multiplyScalar(.9).add(back.clone().multiplyScalar(.4)).add(V(0, -.1, 0));
    return back.clone().multiplyScalar(.7).add(side.multiplyScalar(.6)).add(V(0, -.2, 0));
  };
  const bm = hero.body.matrixWorld;
  const shoulder = s => V(s * .15, .29, 0).applyMatrix4(bm);
  const limbsDef = [
    [shoulder(1), hL, ARM_L, armBend(1, L.name), LIMB_R.arm, 'arm L'],
    [shoulder(-1), hR, ARM_L, armBend(-1, R.name), LIMB_R.arm, 'arm R'],
    [V(.08, .03, 0).applyMatrix4(bm), FEET[0].clone().add(V(0, .05, 0)), LEG_L, FWD.clone(), LIMB_R.leg, 'leg L'],
    [V(-.08, .03, 0).applyMatrix4(bm), FEET[1].clone().add(V(0, .05, 0)), LEG_L, FWD.clone(), LIMB_R.leg, 'leg R'],
  ];
  const reach = [];
  limbsDef.forEach(([a, b, Ln, bend, rad, name], i) => {
    const { curve, stretch } = limbCurve(a, b, Ln, bend);
    hero.limbs[i].geometry.dispose();
    hero.limbs[i].geometry = new THREE.TubeGeometry(curve, 24, Math.min(rad, 10 * PXS * wpp), 10, false);
    reach.push([name, a.distanceTo(b) / Ln, stretch]);
  });

  // світ: пара, табло, годинник, пил, речі на столі
  const cupTop = V(0, CUP_H, 0).applyMatrix4(CUP.matrixWorld);
  steam(f, cupTop, f < T.sipEnd ? .3 : .7);
  const n = fi >= FLIPS[1][0] ? 4 : fi >= FLIPS[0][0] ? 3 : 2;
  if (n !== lastBoard) { scene.userData.board.map.dispose(); scene.userData.board.map = boardTex(n); scene.userData.board.needsUpdate = true; lastBoard = n; }
  const M = 50 + f / 1800 + 120 * eio(seg(f, T.clock0, T.clock1)); // «на потім»: дві години за секунду
  clockHands.m.rotation.z = -M / 60 * Math.PI * 2; clockHands.h.rotation.z = -((22 + M / 60) % 12) / 12 * Math.PI * 2;
  chalk(f); dust(f); puff(f);
  for (const j of JIG) { const [jy, jr] = jiggle(f, j.ph); j.o.position.y = j.p.y + jy; j.o.rotation.set(j.r.x + jr * .6, j.r.y, j.r.z + jr); }

  // тепле підсвічування обличчя з боку камери (А.8)
  const headW = hero.head.getWorldPosition(V(0, 0, 0));
  faceFill.position.copy(headW).addScaledVector(camera.position.clone().sub(headW).normalize(), .42);
  faceFill.intensity = 0.14 + 0.06 * ss(seg(f, 240, 290));
  // контур: стала товщина від масштабу персонажа; стеля 6 px на крупних (А.17, v3.1)
  const top = headW.clone().add(V(0, .3, 0)).project(camera), bot = hero.root.position.clone().project(camera);
  const k = clamp(Math.abs(top.y - bot.y) / 2, 0, 3);
  const outlinePx = clamp(7.1 * k / 0.6, 2.2, 6.0) * PXS; // у px поточного кадру
  outlineU.uW.value = outlinePx * wpp;
  // DOF (А.6): фокус на цілі; на «третю» — перевід фокуса на табло
  const pull = ss(seg(f, 20, 27)) * (1 - ss(seg(f, 40, 48)));
  bokeh.uniforms.focus.value = lerp(dist, camera.position.distanceTo(BOARD), pull);
  bokeh.uniforms.aperture.value = 0.0011 * Math.min(1.25, 2.0 / Math.max(.6, dist)) * 1.3 * (1 + .6 * pull);

  // голова на екрані: центр і радіус у px — для вимірювання тону обличчя (§23.1)
  const hc = headW.clone().project(camera);
  const camRight = V(1, 0, 0).applyQuaternion(camera.quaternion);
  const he = headW.clone().addScaledVector(camRight, .19).project(camera);
  const headPx = { x: (hc.x + 1) / 2 * W, y: (1 - hc.y) / 2 * HGT, r: Math.abs(he.x - hc.x) / 2 * W };
  const fwdHead = V(0, 0, 1).applyQuaternion(qOf(hero.head));
  const toCam = camera.position.clone().sub(headW).normalize();
  const faceAng = THREE.MathUtils.radToDeg(Math.acos(clamp(fwdHead.dot(toCam), -1, 1)));

  // --- сторожі: лише на цілих кадрах ---
  if (guardsOn && Number.isInteger(f)) {
    const held = f < T.release || f >= T.grab;
    if (held) { const dd = hR.distanceTo(gripOf()); if (dd > .005) guard(dd > .02 ? 'A' : 'B', 'grip', f, `d=${(dd * 100).toFixed(1)}cm hand=${R.name}`); }
    for (const [nm, ratio, stretch] of reach) {
      if (stretch > 1.05) guard('B', 'limb_length', f, `part=${nm} stretch=${(stretch * 100 - 100).toFixed(1)}%`);
      else if (nm.startsWith('arm') && ratio > .92) guard('B', 'reach', f, `part=${nm} reach=${(ratio * 100).toFixed(0)}%`);
    }
    const pen = (nm, pts, r) => { for (const pt of pts) { const p = penetration(pt, r); if (p && p[1] > .004) { guard(p[1] > .01 ? 'A' : 'B', 'penetration', f, `part=${nm} obj=${p[0]} depth=${(p[1] * 100).toFixed(1)}cm`); return; } } };
    pen('handR', [hR], .037); pen('handL', [hL], .037); pen('head', samplesOf('head'), 0); pen('torso', samplesOf('torso'), 0);
    pen('hat', samplesOf('hat'), 0); pen('cup', samplesOf('cup'), 0);
    if (samplesOf('cup').some(p => inHead(p, .03))) guard('A', 'penetration', f, 'part=cup obj=head');
    if (inHead(hL, -.0) || inHead(hR, -.0)) guard('B', 'penetration', f, 'part=hand obj=head');
    if (!held && f >= T.release + 2) { const gap = CUP.position.y - TABLE.y; if (gap > .009) guard('A', 'hanging', f, `obj=cup gap=${(gap * 100).toFixed(1)}cm`); }
    if (faceAng > 100) guard('B', 'back_of_head', f, `angle=${faceAng.toFixed(0)}`);
    else if (faceAng > 60 && Math.abs(sh) < 5) guard('B', 'profile_without_set', f, `angle=${faceAng.toFixed(0)}`);
    if (camera.position.distanceTo(headW) < .35) guard('A', 'camera_in_geometry', f, 'obj=head');
    if (camera.position.y > CEIL - .2) guard('A', 'camera_in_geometry', f, 'obj=ceiling');
    if (camera.position.y < hero.body.getWorldPosition(V(0, 0, 0)).y + .29) guard('A', 'low_angle', f, '');
  }
  return { faceAng, sh, outlinePx, headScreen: hc, headPx, expr: exprAt(f), hands: [L.name, R.name] };
}

// поза капелюха в мить відриву — один раз, із пози героя на кадрі старту
buildFrame(T.launch - 1e-4, { guardsOn: false });
HAT0 = { p: hero.hat.getWorldPosition(V(0, 0, 0)), q: qOf(hero.hat) };
HP = hatPlan();
console.log(`hat plan: y0=${HP.y0.toFixed(3)} rise=${HP.tr.toFixed(1)}f hang=${HP.HG.toFixed(1)}f fall=${HP.tf.toFixed(1)}f land=${(T.launch + HP.tot).toFixed(1)}`);

const acc = document.createElement('canvas'); acc.width = W; acc.height = HGT; const actx = acc.getContext('2d');
function renderNow() { if (aoMix.enabled) renderMask(); composer.render(); }
window.TOTAL = TOTAL;
window.renderFrame = (f) => {
  const info = buildFrame(f);
  const g = guards.splice(0);
  const mb = MB.some(([a, b]) => f >= a && f < b);
  if (!mb) { renderNow(); return { url: canvas.toDataURL('image/png'), info, guards: g }; }
  // motion blur: 4 підкадри в межах ±¼ кадру (затвор 180°), рівне усереднення
  const NS = 8, offs = Array.from({ length: NS }, (_, i) => -.25 + (i + .5) * .5 / NS); // 8 підкадрів: 4 давали сходинки при > 6 px/кадр
  offs.forEach((o, i) => { buildFrame(f + o, { guardsOn: false }); renderNow(); actx.globalAlpha = 1 / (i + 1); actx.drawImage(canvas, 0, 0); });
  actx.globalAlpha = 1; guards.splice(0);
  info.mb = true;
  return { url: acc.toDataURL('image/png'), info, guards: g };
};
window.headInfo = f => buildFrame(f, { guardsOn: false }).headPx;
window.faceURL = () => faceCanvas.toDataURL();
window.debugSip = () => { buildFrame(0, { guardsOn: false }); const c = V(-.038, .104, .17).applyMatrix4(hero.headPivot.matrixWorld);
  const pr = v => { const q = v.clone().project(camera); return [(q.x + 1) / 2 * W | 0, (1 - q.y) / 2 * HGT | 0]; };
  return { corner: pr(c), cupO: pr(CUP.position), cupTop: pr(V(0, CUP_H, 0).applyMatrix4(CUP.matrixWorld)), headC: pr(hero.head.getWorldPosition(V(0,0,0))), cw: c.toArray(), cup: CUP.position.toArray() }; };
window.ready = true;
