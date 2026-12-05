// Персонажі-картки: 2D-малюнок на canvas (контур #2a1d17), що живе в 3D (§8, §9, §10).
import * as THREE from 'three';

export const INK = '#2a1d17';
export const SKIN = '#f4f1ea';
const CW = 768, CH = 1536;           // canvas картки
const H = 290;                        // висота голови, px
const FEET = 1500;                    // y стоп
const PX_PER_M = 728;                 // 1165 px (4 H) = 1.6 м
const LINE = 7;                       // контур ≈ 1/180 висоти фігури
const INNER = Math.round(LINE * 0.6); // внутрішні лінії 60 %

export const CARD_W = CW / PX_PER_M, CARD_H = CH / PX_PER_M;
export const toLocal = (px, py) => new THREE.Vector3((px - CW / 2) / PX_PER_M, (FEET - py) / PX_PER_M, 0);

// геометрія фігури в px
const G = {
  headCx: CW / 2, headCy: 480, headRx: 160, headRy: 145,
  bodyTop: 600, bodyBot: 920, bodyW: 300,
  hip: 905,
};
export const SHOULDER_L = toLocal(CW / 2 - 105, 660);
export const SHOULDER_R = toLocal(CW / 2 + 105, 660);
export const EYE_Y = (FEET - (G.headCy + 10)) / PX_PER_M;
export const HEAD_Y = (FEET - G.headCy) / PX_PER_M;

function stroke(ctx, w = LINE) { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }

function egg(ctx) {
  const { bodyTop: t, bodyBot: b, bodyW: w } = G, cx = CW / 2;
  ctx.beginPath();
  ctx.moveTo(cx, t);
  ctx.bezierCurveTo(cx + w * 0.42, t, cx + w * 0.62, b - 40, cx + w * 0.5, b - 8);
  ctx.quadraticCurveTo(cx, b + 22, cx - w * 0.5, b - 8);
  ctx.bezierCurveTo(cx - w * 0.62, b - 40, cx - w * 0.42, t, cx, t);
  ctx.closePath();
}

function legs(ctx, spec) {
  const cx = CW / 2;
  ctx.beginPath();
  for (const s of [-1, 1]) {
    const x = cx + s * 55;
    ctx.moveTo(x, G.hip); ctx.lineTo(x, FEET - 6);
    ctx.quadraticCurveTo(x + s * 4, FEET + 4, x + s * 42, FEET);   // ступня — загин лінії
  }
  stroke(ctx, 9);
  if (spec.boots) {                                                   // чоботи капітана
    for (const s of [-1, 1]) {
      const x = cx + s * 55;
      ctx.beginPath(); ctx.roundRect(x - 22 + s * 6, FEET - 70, 50, 74, 14);
      ctx.fillStyle = spec.boots; ctx.fill(); stroke(ctx, INNER + 1);
    }
  }
}

function body(ctx, spec) {
  egg(ctx);
  const grd = ctx.createLinearGradient(CW / 2 - 160, 0, CW / 2 + 160, 0);   // 2 тони: світло й тінь
  grd.addColorStop(0, spec.bodyLight); grd.addColorStop(1, spec.body);
  ctx.fillStyle = grd; ctx.fill();
  ctx.save(); egg(ctx); ctx.clip();
  spec.pattern(ctx);
  ctx.restore();
  egg(ctx); stroke(ctx);
  spec.details(ctx);
}

function head(ctx, spec) {
  const { headCx: x, headCy: y, headRx: rx, headRy: ry } = G;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  const grd = ctx.createRadialGradient(x - 50, y - 50, 20, x, y, rx * 1.1);
  grd.addColorStop(0, '#fffdf7'); grd.addColorStop(1, '#e4ddd0');
  ctx.fillStyle = grd; ctx.fill(); stroke(ctx);
}

// ---------- обличчя ----------
// expr: focus | smug | happy | squint | smile ;  lid: 0 відкрито, 0.5 напів, 1 закрито
function face(ctx, spec, expr, lid, look) {
  const cx = G.headCx, ey = G.headCy + 10, dx = 56;
  const lx = look[0] * 9, ly = look[1] * 7;
  ctx.fillStyle = INK; ctx.strokeStyle = INK;
  // брови — головний носій емоції
  const brow = (x, y, ang, len = 50) => {
    ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * len / 2, y - Math.sin(ang) * len / 2);
    ctx.lineTo(x + Math.cos(ang) * len / 2, y + Math.sin(ang) * len / 2); stroke(ctx, 13);
  };
  const by = ey - 58;
  if (expr === 'focus') { brow(cx - dx, by + 8, 0.28); brow(cx + dx, by + 8, -0.28); }
  if (expr === 'smug') { brow(cx - dx, by + 6, 0.12); brow(cx + dx, by - 14, -0.35); }
  if (expr === 'happy' || expr === 'smile') { brow(cx - dx, by - 8, -0.12); brow(cx + dx, by - 8, 0.12); }
  if (expr === 'squint') { brow(cx - dx, by + 10, 0.32); brow(cx + dx, by - 6, -0.05); }

  // очі
  const eye = (x, closedness, squint = 0) => {
    const c = Math.max(closedness, squint);
    if (c >= 0.95) { ctx.beginPath(); ctx.moveTo(x - 20, ey); ctx.quadraticCurveTo(x, ey + 9, x + 20, ey); stroke(ctx, 8); return; }
    const r = 15, h = r * (1 - c);
    ctx.beginPath(); ctx.ellipse(x + lx, ey + ly, r * 0.8, Math.max(3, h), 0, 0, Math.PI * 2);
    ctx.fillStyle = '#000000'; ctx.fill();                          // справжній чорний — зіниці
    if (c < 0.6) { ctx.beginPath(); ctx.arc(x + lx + 5, ey + ly - 5, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); GL && GL.push([x + lx + 5, ey + ly - 5, 4.5]); }
    if (c > 0.05) {                                                   // повіка
      ctx.beginPath(); ctx.moveTo(x - 22, ey - r + 2 * r * c - 2); ctx.lineTo(x + 22, ey - r + 2 * r * c - 2); stroke(ctx, 6);
    }
  };
  const arcEye = (x) => { ctx.beginPath(); ctx.moveTo(x - 22, ey + 6); ctx.quadraticCurveTo(x, ey - 18, x + 22, ey + 6); stroke(ctx, 9); };
  if (expr === 'happy') { if (lid >= 0.5) { eye(cx - dx, 1); eye(cx + dx, 1); } else { arcEye(cx - dx); arcEye(cx + dx); } }
  else if (expr === 'smug') { eye(cx - dx, lid, 0.55); eye(cx + dx, lid, 0.15); }
  else if (expr === 'squint') { eye(cx - dx, lid, 0.6); eye(cx + dx, lid, 0.6); }
  else { eye(cx - dx, lid, 0.08); eye(cx + dx, lid, 0.08); }

  // рум'янець
  if (expr === 'happy' || expr === 'smile' || spec.blush) {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 95, ey + 42, 24, 13, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(232,120,110,0.55)'; ctx.fill(); }
  }
  // рот (диктор говорить — рот нерухомий, лише вираз)
  const my = ey + 72;
  ctx.beginPath();
  if (expr === 'focus') { ctx.moveTo(cx - 26, my + 2); ctx.lineTo(cx + 22, my - 2); stroke(ctx, 8); }
  if (expr === 'squint') { ctx.moveTo(cx - 18, my + 4); ctx.lineTo(cx + 30, my - 3); stroke(ctx, 8); }
  if (expr === 'smug') { ctx.moveTo(cx - 24, my); ctx.quadraticCurveTo(cx + 6, my + 8, cx + 34, my - 14); stroke(ctx, 8); }
  if (expr === 'smile') { ctx.moveTo(cx - 34, my - 4); ctx.quadraticCurveTo(cx, my + 26, cx + 34, my - 4); stroke(ctx, 8); }
  if (expr === 'happy') {
    ctx.moveTo(cx - 40, my - 8); ctx.quadraticCurveTo(cx, my + 44, cx + 40, my - 8); ctx.closePath();
    ctx.fillStyle = '#4a1c1c'; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 40, my - 10, 80, 12);
    ctx.beginPath(); ctx.ellipse(cx, my + 30, 20, 12, 0, 0, Math.PI * 2); ctx.fillStyle = '#e98a8a'; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(cx - 40, my - 8); ctx.quadraticCurveTo(cx, my + 44, cx + 40, my - 8); ctx.closePath(); stroke(ctx, 7);
  }
  spec.faceExtra && spec.faceExtra(ctx, cx, ey, expr);
}

let GL = null;                                      // HDR-блики картки (§А.3): відблиски в очах, «іскра»
export function makeCard(spec) {
  const canvas = document.createElement('canvas'); canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const gcan = document.createElement('canvas'); gcan.width = CW; gcan.height = CH; const gctx = gcan.getContext('2d');
  const gtex = new THREE.CanvasTexture(gcan); gtex.colorSpace = THREE.SRGBColorSpace;
  let key = '';
  const draw = (expr, lid, look = [0, 0]) => {
    const k = `${expr}|${lid}|${look}`; if (k === key) return; key = k;
    ctx.clearRect(0, 0, CW, CH); GL = [];
    legs(ctx, spec); body(ctx, spec); head(ctx, spec);
    face(ctx, spec, expr, lid, look);
    spec.hat(ctx, G);
    tex.needsUpdate = true;
    gctx.clearRect(0, 0, CW, CH); gctx.fillStyle = '#ffffff';
    for (const [gx, gy, gr] of GL) { gctx.beginPath(); gctx.arc(gx, gy, gr, 0, Math.PI * 2); gctx.fill(); }
    gtex.needsUpdate = true; GL = null;
  };
  const geo = new THREE.PlaneGeometry(CARD_W, CARD_H);
  geo.translate(0, CARD_H / 2 - (CH - FEET) / PX_PER_M, 0);
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveMap: gtex, emissiveIntensity: 3 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  mesh.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: tex, alphaTest: 0.5 });
  const group = new THREE.Group(); const pivot = new THREE.Group();
  pivot.add(mesh); group.add(pivot);
  draw('focus', 0);
  return { group, pivot, mesh, draw };
}

// ---------- доглядач маяка: темно-синя шапка з помпоном, червоно-помаранчевий светр, вуса, ключ ----------
export const keeperSpec = {
  body: '#b8401f', bodyLight: '#e2643a',
  pattern(ctx) {                                   // в'язка «коса»
    ctx.strokeStyle = 'rgba(80,20,8,0.45)'; ctx.lineWidth = 5;
    for (let x = 250; x < 540; x += 46) {
      ctx.beginPath();
      for (let y = 600; y < 930; y += 22) { ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y + 11); ctx.moveTo(x + 9, y); ctx.lineTo(x - 9, y + 11); }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,200,160,0.25)'; ctx.fillRect(230, 860, 320, 26);   // смуга-резинка
  },
  details(ctx) {                                   // ключ на ланцюжку з бликом
    const cx = CW / 2 + 40;
    ctx.beginPath(); ctx.moveTo(cx - 70, 640); ctx.quadraticCurveTo(cx - 20, 720, cx + 10, 760);
    ctx.setLineDash([6, 7]); ctx.strokeStyle = '#d6a84a'; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(cx + 18, 772, 16, 0, Math.PI * 2); ctx.fillStyle = '#e8b64c'; ctx.fill(); stroke(ctx, INNER);
    ctx.beginPath(); ctx.rect(cx + 12, 786, 11, 48); ctx.fill(); stroke(ctx, INNER);
    ctx.beginPath(); ctx.rect(cx + 22, 818, 14, 8); ctx.fill(); stroke(ctx, INNER);
    ctx.beginPath(); ctx.arc(cx + 12, 766, 4, 0, Math.PI * 2); ctx.fillStyle = '#fffbe8'; ctx.fill();
  },
  faceExtra(ctx, cx, ey) {                          // великі білі вуса — прикмета
    ctx.beginPath();
    ctx.moveTo(cx, ey + 50);
    ctx.bezierCurveTo(cx - 30, ey + 30, cx - 85, ey + 40, cx - 95, ey + 70);
    ctx.bezierCurveTo(cx - 60, ey + 62, cx - 30, ey + 70, cx, ey + 58);
    ctx.bezierCurveTo(cx + 30, ey + 70, cx + 60, ey + 62, cx + 95, ey + 70);
    ctx.bezierCurveTo(cx + 85, ey + 40, cx + 30, ey + 30, cx, ey + 50);
    ctx.fillStyle = '#eeeae2'; ctx.fill(); stroke(ctx, INNER);
  },
  hat(ctx, g) {                                    // в'язана шапка: 2 тони, відворот, помпон
    const x = g.headCx, top = g.headCy - g.headRy;
    ctx.beginPath();
    ctx.moveTo(x - 150, top + 70); ctx.bezierCurveTo(x - 150, top - 90, x + 150, top - 90, x + 150, top + 70); ctx.closePath();
    const grd = ctx.createLinearGradient(x - 150, 0, x + 150, 0); grd.addColorStop(0, '#3b5ea8'); grd.addColorStop(1, '#1d2f63');
    ctx.fillStyle = grd; ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(10,20,50,0.5)'; ctx.lineWidth = 6;
    for (let i = -140; i < 160; i += 28) { ctx.beginPath(); ctx.moveTo(x + i, top - 60); ctx.lineTo(x + i, top + 70); ctx.stroke(); }
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(x - 150, top + 70); ctx.bezierCurveTo(x - 150, top - 90, x + 150, top - 90, x + 150, top + 70); ctx.closePath(); stroke(ctx);
    ctx.beginPath(); ctx.roundRect(x - 162, top + 40, 324, 62, 22); ctx.fillStyle = '#2b4785'; ctx.fill(); stroke(ctx);
    ctx.beginPath(); ctx.moveTo(x - 150, top + 58); ctx.lineTo(x + 150, top + 58); ctx.strokeStyle = '#e9e2d0'; ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 10, top - 78, 40, 0, Math.PI * 2); ctx.fillStyle = '#e9e2d0'; ctx.fill(); stroke(ctx);
  },
};

// ---------- капітан: жовтий дощовик і зюйдвестка, бейдж з якорем, чоботи ----------
export const captainSpec = {
  body: '#d79a12', bodyLight: '#f7cf3c', boots: '#2d3b33', blush: true,
  pattern(ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(230, 820, 320, 22);   // світловідбивна смуга
    ctx.strokeStyle = 'rgba(120,80,0,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(CW / 2, 610); ctx.lineTo(CW / 2, 925); ctx.stroke(); // застібка
  },
  details(ctx) {
    for (let i = 0; i < 3; i++) {                                     // дерев'яні ґудзики-кляпики
      ctx.beginPath(); ctx.roundRect(CW / 2 - 18, 660 + i * 70, 36, 14, 7); ctx.fillStyle = '#8a5a2b'; ctx.fill(); stroke(ctx, INNER - 1);
    }
    ctx.beginPath(); ctx.arc(CW / 2 + 85, 690, 26, 0, Math.PI * 2); ctx.fillStyle = '#1f3a6e'; ctx.fill(); stroke(ctx, INNER);
    ctx.strokeStyle = '#f2e6c4'; ctx.lineWidth = 4; ctx.beginPath();               // якір на бейджі
    ctx.moveTo(CW / 2 + 85, 674); ctx.lineTo(CW / 2 + 85, 704); ctx.moveTo(CW / 2 + 72, 696);
    ctx.quadraticCurveTo(CW / 2 + 85, 712, CW / 2 + 98, 696); ctx.moveTo(CW / 2 + 77, 680); ctx.lineTo(CW / 2 + 93, 680); ctx.stroke();
  },
  faceExtra(ctx, cx, ey) {                          // руді бакенбарди — прикмета
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx + sgn * 150, ey - 40); ctx.quadraticCurveTo(cx + sgn * 165, ey + 30, cx + sgn * 120, ey + 80);
      ctx.quadraticCurveTo(cx + sgn * 128, ey + 20, cx + sgn * 128, ey - 40); ctx.closePath(); ctx.fillStyle = '#b5652e'; ctx.fill(); stroke(ctx, INNER);
    }
  },
  hat(ctx, g) {                                    // зюйдвестка: купол + криси, що спадають донизу
    const x = g.headCx, top = g.headCy - g.headRy;
    ctx.beginPath(); ctx.moveTo(x - 215, top + 175); ctx.quadraticCurveTo(x - 190, top + 70, x, top + 62);
    ctx.quadraticCurveTo(x + 190, top + 70, x + 215, top + 175); ctx.quadraticCurveTo(x + 175, top + 150, x + 140, top + 112);
    ctx.lineTo(x - 140, top + 112); ctx.quadraticCurveTo(x - 175, top + 150, x - 215, top + 175); ctx.closePath();
    ctx.fillStyle = '#c48a0c'; ctx.fill(); stroke(ctx);
    ctx.beginPath(); ctx.moveTo(x - 140, top + 100); ctx.bezierCurveTo(x - 150, top - 75, x + 150, top - 75, x + 140, top + 100);
    ctx.quadraticCurveTo(x, top + 84, x - 140, top + 100); ctx.closePath();
    const grd = ctx.createLinearGradient(x - 140, 0, x + 140, 0); grd.addColorStop(0, '#ffdd52'); grd.addColorStop(1, '#d69b10');
    ctx.fillStyle = grd; ctx.fill(); stroke(ctx);
    ctx.beginPath(); ctx.moveTo(x, top - 30); ctx.lineTo(x, top + 88); ctx.strokeStyle = 'rgba(120,80,0,0.5)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 75, top - 10); ctx.quadraticCurveTo(x - 40, top - 38, x - 5, top - 40);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 7; ctx.stroke(); GL && GL.push([x - 58, top - 26, 7], [x - 40, top - 34, 5]);
  },
};
