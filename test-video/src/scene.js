// Тестовий дубль за «Книгою правил» v3.0 (об'ємна адаптація).
// Один дубль «кухня, вечір»: герой підходить до столу, бере чашку (п'ять фаз §9А.1),
// п'є, ставить на нове місце, табло «КАВИ СЬОГОДНІ 0 → 1», облітання камери (§13.14).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 720, HGT = 1280, FPS = 30;
export const TOTAL = 240;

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
    g.lineCap = 'round'; g.strokeStyle = OUT; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50 * Math.cos(-2.4), 128 + 50 * Math.sin(-2.4)); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 88 * Math.cos(-0.5), 128 + 88 * Math.sin(-0.5)); g.stroke();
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
  const px = st.px || 0, py = st.py || 0; // зсув зіниць у px
  const hl = st.hl || [0.3, -0.35]; // відблиск у бік ключа
  const lid = st.lid || 0;
  const e = st.expr;
  // рум'янець
  if (e === 'joy' || e === 'smug') { g.fillStyle = 'rgba(232,110,110,.32)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(fx(s * 33), fy(-17), 30, 15, 0, 0, 7); g.fill(); } g.fillStyle = OUT; }
  const dotEye = (lon, open = 1) => {
    const x = fx(lon) + px, y = fy(ey) + py; const r = 15;
    if (open * (1 - lid) < 0.15) { g.lineWidth = LW * .8; g.beginPath(); g.moveTo(x - 17, y + 2); g.quadraticCurveTo(x, y + 8, x + 17, y + 2); g.stroke(); return; }
    const k = open * (1 - lid);
    g.beginPath(); g.ellipse(x, y + (1 - k) * 6, r, r * k, 0, 0, 7); g.fill();
    if (k > .5) { q.fillStyle = '#fff'; q.beginPath(); q.arc(x + hl[0] * r, y + hl[1] * r, 4.5, 0, 7); q.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + hl[0] * r, y + hl[1] * r, 4.5, 0, 7); g.fill(); g.fillStyle = OUT; }
    if (lid > 0.05) { g.lineWidth = LW * .7; g.beginPath(); g.moveTo(x - 18, y - r * k + 2); g.lineTo(x + 18, y - r * k + 2); g.stroke(); }
  };
  const arcEye = lon => { const x = fx(lon), y = fy(ey); g.lineWidth = LW; g.beginPath(); g.moveTo(x - 18, y + 6); g.quadraticCurveTo(x, y - 16, x + 18, y + 6); g.stroke(); };
  const brow = (lon, lift, tilt, curve = 0) => { // tilt>0: внутрішній кінець вниз
    const x = fx(lon), y = fy(12 + lift); const s = Math.sign(lon);
    g.lineWidth = 13; g.beginPath(); g.moveTo(x - 22 * s, y + tilt * 10); g.quadraticCurveTo(x, y - 6 - curve * 4, x + 22 * s, y - tilt * 6); g.stroke();
  };
  if (e === 'smile') {
    dotEye(-ex); dotEye(ex); brow(-ex, 1, -.2, 1); brow(ex, 1, -.2, 1);
    g.lineWidth = LW; g.beginPath(); g.moveTo(fx(-11), fy(-23)); g.quadraticCurveTo(fx(0), fy(-31), fx(11), fy(-23)); g.stroke();
  } else if (e === 'joy') {
    arcEye(-ex); arcEye(ex); brow(-ex, 4, -.4, 1.5); brow(ex, 4, -.4, 1.5);
    // широка усмішка: темна заливка, зуби, язик
    const x0 = fx(-15), x1 = fx(15), y0 = fy(-21);
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(fx(0), fy(-44), x1, y0); g.closePath(); g.fillStyle = '#3a1712'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(x0, y0 - 2, x1 - x0, 13); g.fillStyle = '#e86f7b'; g.beginPath(); g.ellipse(fx(0), fy(-37), 22, 12, 0, 0, 7); g.fill(); g.restore();
    g.lineWidth = LW * .8; g.strokeStyle = OUT; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(fx(0), fy(-44), x1, y0); g.closePath(); g.stroke();
    g.fillStyle = OUT;
  } else if (e === 'smug') {
    // ліве око героя (полотно +x) примружене, права брова вниз, ліва піднята
    dotEye(-ex);
    { const x = fx(ex), y = fy(ey); g.lineWidth = LW; g.beginPath(); g.moveTo(x - 17, y - 1); g.quadraticCurveTo(x, y + 5, x + 17, y - 1); g.stroke(); }
    brow(-ex, -1, .5); brow(ex, 7, -.6, 1.5);
    g.lineWidth = LW; g.beginPath(); g.moveTo(fx(-10), fy(-26)); g.quadraticCurveTo(fx(3), fy(-29), fx(13), fy(-20)); g.stroke();
    // зірочка-відблиск (§12.1: ідея, хитрість)
    const sx = fx(-ex) + 14, sy = fy(ey) - 14;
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
{
  const tw = TABLE.x1 - TABLE.x0, td = TABLE.z1 - TABLE.z0, tcx = (TABLE.x0 + TABLE.x1) / 2, tcz = (TABLE.z0 + TABLE.z1) / 2;
  const tableM = std({ map: woodTex([126, 64, 34], 21, [1.5, 1]), roughness: .4 });
  add(rbox(tw, .04, td, .012), tableM, V(tcx, TABLE.y - .02, tcz));
  add(rbox(tw - .08, .08, td - .08, .008), tableM, V(tcx, TABLE.y - .08, tcz));
  for (const [x, z] of [[TABLE.x0 + .07, TABLE.z0 + .07], [TABLE.x1 - .07, TABLE.z0 + .07], [TABLE.x0 + .07, TABLE.z1 - .07], [TABLE.x1 - .07, TABLE.z1 - .07]])
    add(new THREE.CylinderGeometry(.025, .018, TABLE.y - .04, 12), tableM, V(x, (TABLE.y - .04) / 2, z));
  // скатертина-доріжка
  add(rbox(.32, .004, td + .1, .002), std({ color: '#e9dcc0', roughness: .8 }), V(.45, TABLE.y + .002, tcz));
  // стілець по той бік столу, спинка нижче підборіддя сидячого (§9.5)
  const chairM = std({ map: woodTex([110, 52, 28], 31), roughness: .45 });
  const cg = new THREE.Group(); cg.position.set(1.12, 0, -0.22); cg.rotation.y = -Math.PI / 2; scene.add(cg);
  add(rbox(.42, .04, .42, .012), chairM, V(0, .40, 0), { parent: cg });
  add(rbox(.38, .03, .38, .015), std({ color: '#2f4a6a', roughness: .85 }), V(0, .435, 0), { parent: cg });
  for (const [x, z] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) add(new THREE.CylinderGeometry(.018, .015, .4, 10), chairM, V(x, .2, z), { parent: cg });
  for (const x of [-.18, .18]) add(new THREE.CylinderGeometry(.016, .016, .42, 10), chairM, V(x, .61, -.19), { parent: cg });
  add(rbox(.42, .12, .025, .01), chairM, V(0, .78, -.19), { parent: cg });
  // речі на столі
  const plateM = std({ color: '#f4efe4', roughness: .2 });
  add(new THREE.CylinderGeometry(.11, .08, .018, 32), plateM, V(.5, TABLE.y + .01, .02));
  const cro = add(new THREE.TorusGeometry(.045, .03, 12, 24, Math.PI * 1.2), std({ color: '#d48a3a', roughness: .5 }), V(.5, TABLE.y + .045, .02)); cro.rotation.set(-Math.PI / 2, 0, .9);
  const sb = [new THREE.Vector2(0, 0), new THREE.Vector2(.05, 0), new THREE.Vector2(.06, .05), new THREE.Vector2(.05, .08), new THREE.Vector2(0, .085)];
  add(new THREE.LatheGeometry(sb, 24), std({ color: '#2f4a6a', roughness: .2 }), V(.32, TABLE.y, -.38));
  const news = add(rbox(.3, .006, .22, .002), std({ map: newsTex(), roughness: .9 }), V(.62, TABLE.y + .004, -.4)); news.rotation.y = .35;
  const vaseP = [new THREE.Vector2(0, 0), new THREE.Vector2(.04, 0), new THREE.Vector2(.05, .06), new THREE.Vector2(.025, .14), new THREE.Vector2(.03, .17)];
  add(new THREE.LatheGeometry(vaseP, 24), std({ color: '#d8b040', roughness: .3 }), V(.78, TABLE.y, -.12));
  add(new THREE.CylinderGeometry(.004, .004, .2), std({ color: '#3f7a3a' }), V(.78, TABLE.y + .25, -.12));
  add(new THREE.SphereGeometry(.035, 12, 8), std({ color: '#e84a3a', roughness: .6 }), V(.78, TABLE.y + .36, -.12));
  // ключі
  add(new THREE.TorusGeometry(.018, .004, 8, 20), std({ color: '#c9a64a', metalness: .8, roughness: .3 }), V(.2, TABLE.y + .004, -.2), { rot: [-Math.PI / 2, 0, 0] });
  add(rbox(.05, .004, .015, .002), std({ color: '#c9a64a', metalness: .8, roughness: .3 }), V(.24, TABLE.y + .004, -.2));

  // килим під столом і героєм
  add(new THREE.PlaneGeometry(2.4, 1.7), std({ map: rugTex(), roughness: .95 }), V(-.05, .006, -.15), { rot: [-Math.PI / 2, 0, 0], cast: false });

  // полиці на задній стіні (≥ 2 з речами) — праворуч від табло
  const shelfM = std({ map: woodTex([100, 50, 28], 41), roughness: .5 });
  for (const y of [1.35, 1.78]) { add(rbox(.9, .03, .2, .006), shelfM, V(.95, y, RZ0 + .1)); for (const x of [.6, 1.3]) add(rbox(.02, .1, .14, .004), shelfM, V(x, y - .06, RZ0 + .07)); }
  books(V(.55, 1.365, RZ0 + .1), 9, 3);
  jar(V(1.2, 1.365, RZ0 + .1), '#c8e0d0'); jar(V(1.32, 1.365, RZ0 + .1), '#e8d0a0', .8);
  books(V(.95, 1.795, RZ0 + .1), 6, 9);
  plant(V(.7, 1.795, RZ0 + .1), .45, 5);
  // табло (§4.6): «КАВИ СЬОГОДНІ 0 → 1»
  const bf = std({ map: woodTex([110, 60, 30], 51), roughness: .5 });
  add(rbox(.6, .46, .03, .01), bf, V(-.15, 1.62, RZ0 + .02));
  const bmat = std({ map: boardTex(0), roughness: .95 });
  add(new THREE.PlaneGeometry(.52, .39), bmat, V(-.15, 1.62, RZ0 + .036), { cast: false });
  scene.userData.board = bmat;
  // годинник
  add(new THREE.CylinderGeometry(.13, .13, .035, 40), std({ color: '#7a2a1e', roughness: .4 }), V(1.75, 1.75, RZ0 + .02), { rot: [Math.PI / 2, 0, 0] });
  add(new THREE.CircleGeometry(.11, 40), std({ map: clockTex(), roughness: .6 }), V(1.75, 1.75, RZ0 + .039), { cast: false });

  // ліва стіна: постер у рамці, полиця з банками, торшер, вазон, кошик
  add(rbox(.04, .62, .48, .01), std({ color: '#2a1d17', roughness: .4 }), V(RX0 + .02, 1.55, -.65));
  add(new THREE.PlaneGeometry(.4, .54), std({ map: posterTex(), roughness: .8 }), V(RX0 + .045, 1.55, -.65), { rot: [0, Math.PI / 2, 0], cast: false });
  add(rbox(.2, .03, .8, .006), shelfM, V(RX0 + .1, 1.3, .35));
  jar(V(RX0 + .1, 1.315, .1), '#c8e0d0'); jar(V(RX0 + .1, 1.315, .25), '#f0c8a0', .9); jar(V(RX0 + .1, 1.315, .42), '#d8e8b0', 1.1);
  books(V(RX0 + .1, 1.315, .55), 5, 13, V(0, 0, 1));
  plant(V(RX0 + .35, 0, .5), 1.1, 77);
  const basket = [new THREE.Vector2(0, 0), new THREE.Vector2(.18, 0), new THREE.Vector2(.21, .22), new THREE.Vector2(.215, .24)];
  add(new THREE.LatheGeometry(basket, 24), std({ color: '#b08048', roughness: .9 }), V(1.4, 0, -1.25));
  // торшер у кутку (друге практичне джерело)
  add(new THREE.CylinderGeometry(.015, .015, 1.5), std({ color: '#3a2a20', metalness: .5, roughness: .4 }), V(-1.95, .75, -1.25));
  add(new THREE.CylinderGeometry(.14, .14, .02, 24), std({ color: '#3a2a20' }), V(-1.95, .01, -1.25));
  const shadeP = [new THREE.Vector2(.12, 0), new THREE.Vector2(.2, -.22)];
  add(new THREE.LatheGeometry(shadeP, 32), std({ color: '#f2d9a0', emissive: '#ffb860', emissiveIntensity: 1.6, side: THREE.DoubleSide, roughness: .8 }), V(-1.95, 1.72, -1.25), { cast: false });
}

/* світло: пресет «Інтер'єр, лампи» (А.2) + холодне вікно + тепле на обличчя (А.8) */
const hemi = new THREE.HemisphereLight('#ffe2b8', '#7a5a40', 1.15); scene.add(hemi);
const key = new THREE.SpotLight('#ffb86b', 13, 0, 1.1, .75, 2);
key.position.set(0.3, 2.12, -0.2); key.target.position.set(-0.15, 0, -0.1); scene.add(key, key.target);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.camera.near = .2; key.shadow.camera.far = 6;
// абажур над столом: видиме практичне джерело
{
  add(new THREE.CylinderGeometry(.006, .006, .5), std({ color: '#1a1410' }), V(.3, 2.35, -.2), { cast: false });
  const shP = [new THREE.Vector2(.03, 0), new THREE.Vector2(.09, -.03), new THREE.Vector2(.19, -.17), new THREE.Vector2(.2, -.18)];
  add(new THREE.LatheGeometry(shP, 40), std({ color: '#3f7a64', roughness: .35, metalness: .15, side: THREE.DoubleSide, emissive: '#ffb060', emissiveIntensity: 0 }), V(.3, 2.12, -.2), { cast: false });
  add(new THREE.SphereGeometry(.045, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(7) }), V(.3, 2.0, -.2), { cast: false, recv: false });
}
const win = new THREE.SpotLight('#8fa8ff', 18, 0, .8, .9, 2); win.position.set(-1.25, 1.7, -2.4); win.target.position.set(-.4, .9, 0); scene.add(win, win.target);
const lampFill = new THREE.PointLight('#ffb070', 2.2, 4.5, 2); lampFill.position.set(-1.95, 1.6, -1.2); scene.add(lampFill);
const faceFill = new THREE.PointLight('#ffc890', 0, 1.1, 2); scene.add(faceFill);
const fill = new THREE.DirectionalLight('#ffd9b0', 0.45); fill.position.set(1.2, 1.8, 3.0); scene.add(fill); // заповнення з боку камери, без тіней
// лампа над табло — практичне джерело, що читає напис (§4.5)
{ const bl = new THREE.SpotLight('#ffd49a', 3.5, 0, .9, .8, 2); bl.position.set(-.15, 2.02, RZ0 + .22); bl.target.position.set(-.15, 1.55, RZ0); scene.add(bl, bl.target);
  add(new THREE.CylinderGeometry(.012, .012, .2), std({ color: '#b08a3a', metalness: .6, roughness: .35 }), V(-.15, 1.95, RZ0 + .1), { rot: [Math.PI / 2, 0, 0], cast: false });
  add(new THREE.CylinderGeometry(.03, .05, .22, 20, 1, true), std({ color: '#b08a3a', metalness: .6, roughness: .35, side: THREE.DoubleSide }), V(-.15, 1.95, RZ0 + .2), { rot: [0, 0, Math.PI / 2], cast: false }).rotation.set(0, Math.PI / 2, Math.PI / 2); }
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
// пара над чашкою
const steam = (() => {
  const tex = ctex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const sp = []; for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: '#fff1dc' })); scene.add(s); sp.push(s); }
  return (f, top, on) => sp.forEach((s, i) => {
    const ph = ((f + i * 9) % 60) / 60; s.visible = on > 0;
    s.position.set(top.x + Math.sin(ph * 6 + i) * .015, top.y + .02 + ph * .17, top.z + Math.cos(ph * 5 + i) * .012);
    s.scale.setScalar(.03 + ph * .05); s.material.opacity = on * .22 * Math.sin(ph * Math.PI);
  });
})();
// крейдяний пил біля табло
const chalk = (() => {
  const n = 40, r = rng(5), pos = new Float32Array(n * 3), dir = [];
  for (let i = 0; i < n; i++) dir.push([(r() - .5) * .25, (r() - .2) * .2, r() * .1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size: .008, color: '#f6f2e8', transparent: true, depthWrite: false });
  const p = new THREE.Points(g, m); scene.add(p);
  return (f) => { const t = (f - 152) / 24; p.visible = t > 0 && t < 1; m.opacity = (1 - t) * .9; for (let i = 0; i < n; i++) { pos[i * 3] = -.15 + dir[i][0] * ss(t * 1.5); pos[i * 3 + 1] = 1.56 + dir[i][1] * ss(t * 1.5) - t * t * .08; pos[i * 3 + 2] = RZ0 + .05 + dir[i][2] * t; } g.attributes.position.needsUpdate = true; };
})();

/* ---------- герой: об'ємна фігура (§8.1–8.2, А.16) ---------- */
const H = 0.37;
const hero = {};
{
  const root = new THREE.Group(); scene.add(root); hero.root = root;
  const body = new THREE.Group(); body.position.y = 0.72; root.add(body); hero.body = body;
  // тулуб-«яйце», ширший донизу, глибина 0,8
  const TH = 0.41, R = 0.205;
  const prof = []; for (let i = 0; i <= 28; i++) { const t = i / 28; const r = R * Math.pow(Math.sin(Math.PI * t), 0.8) * (1 + .15 * (1 - 2 * t)); prof.push(new THREE.Vector2(Math.max(r, 1e-4), t * TH)); }
  hero.torsoR = t => R * Math.pow(Math.sin(Math.PI * t), 0.8) * (1 + .15 * (1 - 2 * t));
  const torso = add(new THREE.LatheGeometry(prof, 48), std({ map: knitTex(), roughness: .8 }), V(0, 0, 0), { parent: body, hull: 1 });
  torso.scale.z = .8; hero.torso = torso;
  // ґудзики — геометрія з бликом (§8.7)
  const btnM = std({ color: '#d9a640', metalness: .5, roughness: .28 });
  for (const y of [.11, .19]) { const t = y / TH; add(new THREE.SphereGeometry(.011, 12, 8), btnM, V(0, y, hero.torsoR(t) + .002), { parent: torso }).scale.z = .6; }
  // шарф-прикмета з хвостом (вторинний рух §11.13)
  const scarfM = std({ color: '#e0a526', roughness: .85 });
  const scarf = add(new THREE.TorusGeometry(.115, .034, 14, 40), scarfM, V(0, .37, 0), { parent: body, hull: 1, rot: [Math.PI / 2, 0, 0] }); scarf.scale.y = .85;
  const tailPivot = new THREE.Group(); tailPivot.position.set(.06, .36, .1); body.add(tailPivot); hero.tail = tailPivot;
  const tail = add(new THREE.CapsuleGeometry(.03, .13, 6, 14), scarfM, V(0, -.08, .015), { parent: tailPivot, hull: 1 }); tail.scale.z = .45;
  // голова: сфера з 2D-обличчям; без шиї, заходить у тулуб на ~8 %
  const headPivot = new THREE.Group(); headPivot.rotation.order = 'YXZ'; headPivot.position.y = 0.38; body.add(headPivot); hero.headPivot = headPivot;
  const hg = new THREE.SphereGeometry(1, 72, 48); hg.rotateY(-Math.PI / 2);
  const headM = std({ map: faceTex, emissiveMap: glowTex, emissive: '#ffffff', emissiveIntensity: 7, roughness: .85 });
  const head = add(hg, headM, V(0, .185, 0), { parent: headPivot, hull: 1 }); head.scale.set(.2035, .185, .185); hero.head = head;
  // капелюх: справжня геометрія з товщиною крисів (§8.7)
  const hat = new THREE.Group(); hat.position.set(0, .3, 0); headPivot.add(hat); hero.hat = hat;
  const hatM = std({ color: '#8c2f1f', roughness: .6 });
  const dome = add(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), hatM, V(0, .0, 0), { parent: hat, hull: 1 }); dome.scale.set(.15, .13, .14);
  const brim = add(new THREE.CylinderGeometry(.215, .215, .012, 48), hatM, V(0, .004, 0), { parent: hat, hull: 1 }); brim.scale.z = .9;
  add(new THREE.CylinderGeometry(.152, .152, .032, 48, 1, true), std({ color: OUT, roughness: .5 }), V(0, .026, 0), { parent: hat }).scale.z = .93;
  hat.rotation.set(-.08, 0, .1);
  // кисті й ступні
  const skinM = std({ color: SKIN, roughness: .7 });
  hero.hands = [0, 1].map(() => add(new THREE.SphereGeometry(.037, 24, 16), skinM, V(0, 0, 0), { hull: 1 }));
  const shoeM = std({ color: '#5a3422', roughness: .55 });
  hero.feet = [0, 1].map(() => {
    const g = new THREE.Group(); scene.add(g);
    const s = add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), shoeM, V(0, .003, .02), { parent: g, hull: 1 }); s.scale.set(.046, .055, .072);
    add(new THREE.CircleGeometry(1, 24), shoeM, V(0, .003, .02), { parent: g, rot: [Math.PI / 2, 0, 0] }).scale.set(.046, .072, 1);
    // контактна тінь (§9.3)
    const ct = add(new THREE.CircleGeometry(.1, 24), new THREE.MeshBasicMaterial({ map: ctex(64, 64, c => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(20,10,5,.55)'); gr.addColorStop(1, 'rgba(20,10,5,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), V(0, .008, .02), { parent: g, rot: [-Math.PI / 2, 0, 0], cast: false });
    ct.scale.set(.7, 1, 1);
    return g;
  });
  hero.limbMat = std({ color: OUT, roughness: .5 });
  hero.limbs = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), hero.limbMat); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; });
}
const ARM_L = 1.2 * H, LEG_L = 0.72, LIMB_R = { arm: .06 * H / 2, leg: .065 * H / 2 };

/* ---------- хореографія дубля ---------- */
const P = V(-0.38, 0, -0.15), YAW = 1.0;
const FWD = V(Math.sin(YAW), 0, Math.cos(YAW)), LEFT = V(Math.cos(YAW), 0, -Math.sin(YAW)), RIGHT = LEFT.clone().negate();
const S = P.clone().addScaledVector(FWD, -0.6);
const STEPS = [{ foot: 1, f0: 2, f1: 13, a: 0, b: .5 }, { foot: 0, f0: 13, f1: 26, a: 0, b: 1 }, { foot: 1, f0: 25, f1: 38, a: .5, b: 1 }];
// foot 0 = ліва, 1 = права
const walkP = f => 0.5 - 0.5 * Math.cos(Math.PI * clamp(f / 38, 0, 1));
function footState(foot, f) {
  let q = 0, lift = 0, planted = true;
  for (const s of STEPS) if (s.foot === foot) { if (f >= s.f1) q = s.b; else if (f > s.f0) { const t = (f - s.f0) / (s.f1 - s.f0); q = lerp(s.a, s.b, eio(t)); lift = .05 * Math.sin(Math.PI * t); planted = false; } }
  const side = foot === 0 ? LEFT : RIGHT;
  const pos = S.clone().lerp(P, q).addScaledVector(side, .085); pos.y = lift;
  return { pos, planted };
}
// стан чашки на кадрі f — рахується з номера кадру, не накопичується (А.18)
const C0 = V(-0.045, TABLE.y, 0.06), C1 = V(0.03, TABLE.y, 0.02);
const T = { contact: 78, liftEnd: 100, sipEnd: 128, putEnd: 150, flip: 152 };
function cupYawToward(pos, target) { const d = target.clone().sub(pos); return Math.atan2(-d.z, d.x); }
function tablePose(pos, yawOff = 0) {
  const shoulderR = P.clone().addScaledVector(RIGHT, .15).add(V(0, 1.01, 0));
  return { p: pos.clone(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, cupYawToward(pos, shoulderR) + yawOff, 0)) };
}
function sipPose() {
  const bm = hero.body.matrixWorld; const p = V(-0.1, .47, .2).applyMatrix4(bm);
  const bq = new THREE.Quaternion(); hero.body.getWorldQuaternion(bq);
  const q = bq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, .5)));
  return { p, q };
}
function poseCup(f) {
  let p, q;
  const a = tablePose(C0), b = tablePose(C1, -.25), s = sipPose();
  if (f < T.contact) { p = a.p; q = a.q; }
  else if (f < T.liftEnd) { const t = eio(seg(f, T.contact + 2, T.liftEnd)); p = a.p.clone().lerp(s.p, t); p.y += Math.sin(Math.PI * t) * .05; q = a.q.clone().slerp(s.q, t); }
  else if (f < T.sipEnd) { p = s.p; q = s.q; }
  else if (f < T.putEnd) { const t = eio(seg(f, T.sipEnd, T.putEnd - 2)); p = s.p.clone().lerp(b.p, t); p.y += Math.sin(Math.PI * t) * .04; q = s.q.clone().slerp(b.q, t); }
  else { p = b.p; q = b.q; }
  // реакція на дотик: здригання в кадр контакту, осідання після «постав» (§9А.1, ф. 4–5)
  let wob = 0;
  if (f >= T.contact && f < T.contact + 4) wob = .05 * Math.exp(-(f - T.contact)) * Math.sin((f - T.contact) * 2.5);
  if (f >= T.putEnd) wob = .06 * Math.exp(-(f - T.putEnd) / 4) * Math.sin((f - T.putEnd) * 1.6);
  CUP.position.copy(p); CUP.quaternion.copy(q);
  if (wob) CUP.rotateOnWorldAxis(FWD, wob);
  CUP.updateMatrixWorld(true);
}
// гра: доріжка виразів і кліпання (§10.4–10.6)
const TRACK = [[0, 'smile'], [84, 'joy', .7], [124, 'smile', .35], [156, 'smug', .35], [204, 'joy', .7]];
const BLINKS = [30, 84, 124, 156, 186, 204];
function exprAt(f) { let e = TRACK[0][1]; for (const k of TRACK) if (f >= k[0]) e = k[1]; return e; }
function lidAt(f) { for (const b of BLINKS) { const d = f - b; if (d === -2 || d === 1) return .5; if (d === -1 || d === 0) return 1; } return 0; }
function actingSquash(f) { // підготовка → відскок (§11.3)
  let sy = 0;
  for (const [f0, , s] of TRACK) { if (!s) continue; const d = f - f0; if (d >= -6 && d < 0) sy += -.03 * s * ss((d + 6) / 6); else if (d >= 0 && d < 16) sy += (.05 * s * Math.exp(-d / 5) * Math.cos(d * .5)) - .03 * s * Math.exp(-d / 1.5); }
  // підготовка до тягнення (ф. 2)
  { const d = f - 56; if (d >= 0 && d < 8) sy += -.025 * Math.sin(Math.PI * d / 8); }
  return sy;
}
// погляд (§9.8): ціль у світі; голова повертається на 65 %, решта — зіниці
function gazeTarget(f) {
  const cupTop = CUP.position.clone().add(V(0, .08, 0));
  const ahead = hero.root.position.clone().addScaledVector(FWD, 2).add(V(0, 1.1, 0));
  const camP = camera.position.clone();
  const keys = [[0, ahead], [46, ahead], [52, cupTop], [92, cupTop], [100, ahead], [130, cupTop], [150, cupTop], [160, ahead], [172, camP], [240, camP]];
  let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= f) i++;
  const [fa, A] = keys[i], [fb, B] = keys[i + 1];
  return A.clone().lerp(B, ss(seg(f, fa, fa + Math.min(8, fb - fa))));
}
// послідовний рух: голова відстає від погляду на 3 кадри (§11.12)
function headAngles(target) {
  const inv = new THREE.Matrix4().copy(hero.body.matrixWorld).invert();
  const l = target.clone().applyMatrix4(inv).sub(V(0, .565, 0));
  const yaw = Math.atan2(l.x, l.z), pitch = Math.atan2(-l.y, Math.hypot(l.x, l.z));
  return { yaw, pitch };
}

/* ---------- камера: один дубль, жива, на рівні очей і вище (§13) ---------- */
// azimuth навколо P, відстань, висота, ціль, поле зору
const CAMK = [
  [0, [.16, 2.75, 1.47, -0.66, 0.98, -0.32, 72]],
  [40, [.24, 2.2, 1.45, -0.34, 1.0, -0.12, 72]],
  [78, [.30, 1.55, 1.42, -0.22, 0.98, -0.02, 70]],
  [112, [.36, 1.32, 1.40, -0.30, 1.13, -0.06, 68]],
  [150, [.46, 1.62, 1.44, -0.24, 1.10, -0.22, 70]],
  [196, [.78, 1.32, 1.41, -0.34, 1.16, -0.17, 66]],
  [240, [1.05, 1.02, 1.38, -0.37, 1.21, -0.15, 62]],
];
function setCamera(f) {
  const [az, r, y, tx, ty, tz, fov] = crKeys(CAMK, f);
  const hx = Math.sin(f * .21) * .004 + Math.sin(f * .057 + 1) * .006, hy = Math.cos(f * .17) * .004; // «дихання з рук»
  camera.position.set(P.x + Math.sin(az) * r + hx, y + hy, P.z + Math.cos(az) * r);
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(tx, ty, tz);
  camera.rotateZ((1.6 + .8 * Math.sin(f / 37)) * Math.PI / 180 * Math.sin(f / 55 + .6)); // крен 1–2,4°
  camera.updateMatrixWorld(true);
  return Math.hypot(camera.position.x - tx, camera.position.y - ty, camera.position.z - tz);
}

/* ---------- постобробка: DOF, bloom (HDR-поріг), ACES, грейдинг+віньєтка (А.3–А.6) ---------- */
const rt = new THREE.WebGLRenderTarget(W, HGT, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(W, HGT);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W, HGT); gtao.blendIntensity = .8; gtao.updateGtaoMaterial({ radius: .25, distanceExponent: 1, thickness: 1, scale: 1 });
composer.addPass(gtao);
const bokeh = new BokehPass(scene, camera, { focus: 2, aperture: .001, maxblur: .008 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, HGT), .55, .45, 6.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uAspect: { value: W / HGT } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uAspect; varying vec2 vUv;
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb;
      float hk=smoothstep(0.96,1.0,max(c.r,max(c.g,c.b)));
      vec3 s=c*c*(3.0-2.0*c); c=mix(c,s,0.32);
      float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(l),c,0.85);
      c+=vec3(0.025,0.008,-0.02)*smoothstep(0.45,1.0,l)+vec3(-0.012,0.0,0.03)*(1.0-smoothstep(0.0,0.4,l));
      vec2 d=vUv-0.5; d.x*=uAspect; float vg=1.0-0.15*smoothstep(0.25,0.8,length(d)*1.25);
      c*=mix(vg,1.0,hk);
      gl_FragColor=vec4(clamp(c,0.0,1.0),1.0); }`,
});
composer.addPass(grade);

/* ---------- сторожі (§23.2, А.19) ---------- */
const guards = [];
const plantedRef = [null, null];
function guard(level, name, f, info) { guards.push(`GUARD ${level} ${name} f=${f} ${info}`); }

/* ---------- кадр ---------- */
let lastBoard = 0;
function buildFrame(f) {
  // камера першою: від неї залежить погляд героя наприкінці
  const dist = setCamera(f);
  // корінь героя: хода з підскоком і нахилом (§11.8)
  const p = walkP(f);
  hero.root.position.copy(S).lerp(P, p);
  hero.root.rotation.y = YAW;
  let bob = 0, roll = 0;
  for (const s of STEPS) if (f > s.f0 && f < s.f1) { const t = (f - s.f0) / (s.f1 - s.f0); bob = .022 * Math.sin(Math.PI * t); roll = (s.foot === 0 ? 1 : -1) * .06 * Math.sin(Math.PI * t); }
  // зупинка з відскоком (ф. завершення ходи)
  const stopD = f - 38; let settle = 0; if (stopD > 0 && stopD < 18) settle = -.012 * Math.exp(-stopD / 5) * Math.cos(stopD * .55);
  // нахил тулуба: тягнеться — ставить (§9.7)
  const lean = .14 * ss(seg(f, 62, 76)) * (1 - ss(seg(f, 84, 100))) + .1 * ss(seg(f, 136, 148)) * (1 - ss(seg(f, 152, 166))) + .05 * (p < 1 ? Math.sin(Math.PI * p) : 0) + (stopD > 0 && stopD < 14 ? -.05 * Math.exp(-stopD / 4) * Math.sin(stopD * .5) : 0);
  const breath = .007 * Math.sin(f / 96 * Math.PI * 2);
  const sq = actingSquash(f);
  hero.body.position.y = .72 + bob + settle + sq * .3;
  hero.body.rotation.set(lean, 0, roll);
  const sy = 1 + sq + breath, sx = 1 / Math.sqrt(sy);
  hero.body.scale.set(sx, sy, sx);
  hero.root.updateMatrixWorld(true);

  // чашка (до рук — бо рука йде за точкою хвату)
  poseCup(f);

  // голова: погляд веде, голова відстає на 3 кадри (§11.12)
  const tg = gazeTarget(f), tgLag = gazeTarget(Math.max(0, f - 3));
  const ha = headAngles(tgLag), ea = headAngles(tg);
  const hy = clamp(ha.yaw * .65, -1.2, 1.2), hp = clamp(ha.pitch * .65, -.35, .35); // нахил ≤ 20°
  hero.headPivot.rotation.set(hp, hy, 0);
  hero.root.updateMatrixWorld(true);
  // зіниці: залишок кута
  const px = clamp((ea.yaw - hy) * 40, -9, 9), py = clamp((ea.pitch - hp) * 40, -7, 7);

  // вторинний рух: капелюх і хвіст шарфа (пружина, симуляція від кадру 0 — детерміновано)
  let x = 0, v = 0, xt = 0, vt = 0;
  for (let k = 1; k <= f; k++) {
    const acc = (walkP(k + 1) - 2 * walkP(k) + walkP(k - 1)) * 0.6 * 30 + (lean - 0) * 0;
    const leanAcc = k > 60 && k < 80 ? .002 : k > 84 && k < 100 ? -.0015 : 0;
    v += (-.12 * x - .25 * v - acc * 1.2 - leanAcc * 10); x += v;
    vt += (-.08 * xt - .18 * vt - acc * 3 - leanAcc * 25); xt += vt;
  }
  hero.hat.rotation.set(-.08 + x * .5, 0, .1);
  hero.tail.rotation.set(-.15 + xt * .8 - lean * .9, 0, .05);

  // обличчя
  const keyDir = key.position.clone().sub(hero.head.getWorldPosition(V(0, 0, 0)));
  drawFace({ expr: exprAt(f), lid: lidAt(f), px, py, hl: [clamp(keyDir.dot(LEFT) * .5, -.4, .4), -.35] });

  // кисті: права — взаємодія з чашкою (§9А.1), ліва — спокій/мах
  const bm = hero.body.matrixWorld;
  const shoulder = s => V(s * .15, .29, 0).applyMatrix4(bm);
  const swing = p > 0 && p < 1 ? Math.sin(Math.PI * 2 * p * 1.4) : 0;
  const rest = (s, sw) => V(s * .2, -.13, .05 + sw * .1).applyMatrix4(bm);
  const handleW = HANDLE_LOCAL.clone().applyMatrix4(CUP.matrixWorld);
  const gripW = handleW.clone().add(V(0.02, 0, 0).applyQuaternion(CUP.quaternion)); // кулька «обхоплює» ручку
  let hR;
  const restR = rest(-1, -swing), restL = rest(1, swing);
  if (f < 56) hR = restR;
  else if (f < 64) { hR = restR.clone().addScaledVector(FWD, -.05 * Math.sin(Math.PI * seg(f, 56, 64) / 2)); } // підготовка: рука відводиться
  else if (f < T.contact) {
    const t = eio(seg(f, 64, T.contact)); const from = restR.clone().addScaledVector(FWD, -.05);
    hR = from.lerp(gripW, t); hR.y += .07 * Math.sin(Math.PI * t); // дуга
  } else if (f < T.putEnd) hR = gripW;
  else { const t = seg(f, T.putEnd, T.putEnd + 16); const o = 1 - Math.exp(-t * 4) * Math.cos(t * 7); hR = gripW.clone().lerp(restR, clamp(o, 0, 1.08)); }
  const hL = restL.clone().add(V(0, Math.sin(f / 40) * .005, 0));
  // ліва долоня злегка йде вперед для балансу, коли права тягнеться
  hL.addScaledVector(FWD, .04 * ss(seg(f, 62, 76)) * (1 - ss(seg(f, 84, 100))));
  hero.hands[0].position.copy(hL); hero.hands[1].position.copy(hR);

  // ступні (фіксація на землі §9.4)
  const feet = [0, 1].map(i => footState(i, f));
  feet.forEach((st, i) => { hero.feet[i].position.copy(st.pos); hero.feet[i].rotation.y = YAW; });

  // кінцівки-трубки
  const bodyQ = new THREE.Quaternion(); hero.body.getWorldQuaternion(bodyQ);
  const back = FWD.clone().negate();
  const armBend = s => back.clone().multiplyScalar(.7).add((s > 0 ? LEFT : RIGHT).clone().multiplyScalar(.6)).add(V(0, -.2, 0));
  const limbsDef = [
    [shoulder(1), hL, ARM_L, armBend(1), LIMB_R.arm, 'arm L'],
    [shoulder(-1), hR, ARM_L, armBend(-1), LIMB_R.arm, 'arm R'],
    [V(.08, .03, 0).applyMatrix4(bm), feet[0].pos.clone().add(V(0, .05, 0)).addScaledVector(FWD, -.01), LEG_L, FWD.clone(), LIMB_R.leg, 'leg L'],
    [V(-.08, .03, 0).applyMatrix4(bm), feet[1].pos.clone().add(V(0, .05, 0)).addScaledVector(FWD, -.01), LEG_L, FWD.clone(), LIMB_R.leg, 'leg R'],
  ];
  limbsDef.forEach(([a, b, L, bend, rad, name], i) => {
    const { curve, stretch } = limbCurve(a, b, L, bend);
    hero.limbs[i].geometry.dispose();
    hero.limbs[i].geometry = new THREE.TubeGeometry(curve, 24, rad, 10, false);
    if (stretch > 1.05) guard('B', 'limb_length', f, `part=${name} stretch=${(stretch * 100 - 100).toFixed(1)}%`);
  });

  // пара, табло, пилинки
  const cupTop = CUP.position.clone().add(V(0, CUP_H, 0));
  steam(f, cupTop, f < T.contact ? 1 : f > T.putEnd + 10 ? ss(seg(f, T.putEnd + 10, T.putEnd + 30)) * .7 : 0);
  const n = f >= T.flip ? 1 : 0; if (n !== lastBoard) { scene.userData.board.map = boardTex(n); scene.userData.board.needsUpdate = true; lastBoard = n; }
  chalk(f); dust(f);

  // тепле підсвічування обличчя з боку камери (А.8): вмикається за 40 кадрів
  const headW = hero.head.getWorldPosition(V(0, 0, 0));
  faceFill.position.copy(headW).addScaledVector(camera.position.clone().sub(headW).normalize(), .42);
  faceFill.intensity = 0.12 + 0.08 * ss(seg(f, 150, 190));
  // контур: стала товщина від масштабу персонажа (А.17)
  const dRoot = camera.position.distanceTo(hero.root.position.clone().add(V(0, .75, 0)));
  const top = headW.clone().add(V(0, .3, 0)).project(camera), bot = hero.root.position.clone().project(camera);
  const k = clamp(Math.abs(top.y - bot.y) / 2, 0, 3);
  const outlinePx = clamp(7.1 * k / 0.6, 2.2, 7.5);
  outlineU.uW.value = outlinePx * 2 * dRoot * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / HGT;
  // DOF (А.6): фокус на відстані до цілі
  bokeh.uniforms.focus.value = dist;
  bokeh.uniforms.aperture.value = 0.0011 * Math.min(1.25, 2.0 / Math.max(.6, dist)) * 1.3;

  // --- сторожі ---
  feet.forEach((st, i) => {
    if (st.planted) { if (plantedRef[i]) { const dd = st.pos.distanceTo(plantedRef[i]); if (dd > .01) guard(dd > .03 ? 'A' : 'B', 'foot_slide', f, `foot=${i} d=${(dd * 100).toFixed(1)}cm`); } plantedRef[i] = st.pos.clone(); }
    else plantedRef[i] = null;
  });
  if (f >= T.contact && f < T.putEnd) { const dd = hR.distanceTo(gripW); if (dd > .005) guard(dd > .02 ? 'A' : 'B', 'grip', f, `d=${(dd * 100).toFixed(1)}cm`); }
  // проникнення кисті й тулуба в стільницю
  for (const [nm, pt, r] of [['handR', hR, .037], ['handL', hL, .037]]) {
    if (pt.x > TABLE.x0 && pt.x < TABLE.x1 && pt.z > TABLE.z0 && pt.z < TABLE.z1 && pt.y - r < TABLE.y - .01 && pt.y + r > TABLE.y - .1) guard('A', 'penetration', f, `part=${nm} obj=table`);
  }
  const fwdHead = V(0, 0, 1).applyQuaternion(hero.head.getWorldQuaternion(new THREE.Quaternion()));
  const toCam = camera.position.clone().sub(headW).normalize();
  const faceAng = THREE.MathUtils.radToDeg(Math.acos(clamp(fwdHead.dot(toCam), -1, 1)));
  if (faceAng > 60) guard('B', 'face_angle', f, `angle=${faceAng.toFixed(0)}`);
  if (camera.position.distanceTo(headW) < .15 + .2) guard('A', 'camera_in_geometry', f, 'obj=head');
  if (camera.position.y > CEIL - .2) guard('A', 'camera_in_geometry', f, 'obj=ceiling');
  if (camera.position.y < hero.body.getWorldPosition(V(0, 0, 0)).y + .29) guard('A', 'low_angle', f, '');
  return { faceAng, outlinePx, headScreen: headW.clone().project(camera) };
}

window.TOTAL = TOTAL;
window.renderFrame = (f) => {
  const info = buildFrame(f);
  composer.render();
  return { url: canvas.toDataURL('image/png'), info, guards: guards.splice(0) };
};
window.ready = true;
