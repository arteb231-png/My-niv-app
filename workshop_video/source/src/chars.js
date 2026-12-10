// Персонажі-картки «Майстерня Миколая» (рушій із «Миколая»): 2D-малюнок на canvas (контур #2a1d17), що живе в 3D (§8–§10).
// Геометрія малюнка — у базових px 768×1536; canvas 1024×2048 (×4/3) для крупних планів 1080×1920.
import * as THREE from 'three';

export const INK = '#2a1d17';
export const SKIN = '#f4f1ea';
const BW = 768, BH = 1536, SC = 4 / 3;
const CW = BW * SC, CH = BH * SC;
const FEET = 1500;
const PX_PER_M = 728;
const LINE = 7, INNER = 4;

export const CARD_W = BW / PX_PER_M, CARD_H = BH / PX_PER_M;
export const toLocal = (px, py) => new THREE.Vector3((px - BW / 2) / PX_PER_M, (FEET - py) / PX_PER_M, 0);
const G = { headCx: BW / 2, headCy: 480, headRx: 160, headRy: 145, bodyTop: 600, bodyBot: 920, bodyW: 300, hip: 905 };
export const SHOULDER_L = toLocal(BW / 2 - 105, 660);
export const SHOULDER_R = toLocal(BW / 2 + 105, 660);
export const HEAD_Y = (FEET - G.headCy) / PX_PER_M;
export const MOUTH = toLocal(BW / 2, G.headCy + 82);

function stroke(ctx, w = LINE) { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
let GL = null;                                                     // HDR-блики (§А.3)

function egg(ctx, spec) {
  const { bodyTop: t, bodyW: w } = G, cx = BW / 2, b = spec.dress ? 1290 : G.bodyBot;
  ctx.beginPath(); ctx.moveTo(cx, t);
  if (spec.dress) {                                                // сукня-трапеція до гомілок
    ctx.bezierCurveTo(cx + w * 0.42, t, cx + w * 0.5, t + 200, cx + w * 0.74, b - 10);
    ctx.quadraticCurveTo(cx, b + 26, cx - w * 0.74, b - 10);
    ctx.bezierCurveTo(cx - w * 0.5, t + 200, cx - w * 0.42, t, cx, t);
  } else {
    ctx.bezierCurveTo(cx + w * 0.42, t, cx + w * 0.62, b - 40, cx + w * 0.5, b - 8);
    ctx.quadraticCurveTo(cx, b + 22, cx - w * 0.5, b - 8);
    ctx.bezierCurveTo(cx - w * 0.62, b - 40, cx - w * 0.42, t, cx, t);
  }
  ctx.closePath();
}
function legs(ctx, spec) {
  const cx = BW / 2, top = spec.dress ? 1260 : G.hip;
  ctx.beginPath();
  for (const s of [-1, 1]) { const x = cx + s * (spec.dress ? 45 : 55); ctx.moveTo(x, top); ctx.lineTo(x, FEET - 6); ctx.quadraticCurveTo(x + s * 4, FEET + 4, x + s * 42, FEET); }
  stroke(ctx, 9);
  if (spec.shoes) for (const s of [-1, 1]) {
    const x = cx + s * (spec.dress ? 45 : 55);
    ctx.beginPath(); ctx.ellipse(x + s * 14, FEET - 8, 34, 16, 0, 0, Math.PI * 2); ctx.fillStyle = spec.shoes; ctx.fill(); stroke(ctx, INNER);
  }
}
function body(ctx, spec) {
  egg(ctx, spec);
  const grd = ctx.createLinearGradient(BW / 2 - 170, 0, BW / 2 + 170, 0);
  grd.addColorStop(0, spec.bodyLight); grd.addColorStop(1, spec.body);
  ctx.fillStyle = grd; ctx.fill();
  ctx.save(); egg(ctx, spec); ctx.clip(); spec.pattern && spec.pattern(ctx); ctx.restore();
  egg(ctx, spec); stroke(ctx);
  spec.details && spec.details(ctx);
}
function head(ctx, spec) {
  const { headCx: x, headCy: y, headRx: rx, headRy: ry } = G;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  const grd = ctx.createRadialGradient(x - 50, y - 50, 20, x, y, rx * 1.1);
  const hc = spec.headCol || ['#fffdf7', '#e4ddd0']; grd.addColorStop(0, hc[0]); grd.addColorStop(1, hc[1]);
  ctx.fillStyle = grd; ctx.fill(); stroke(ctx);
}

// expr: focus | smug | happy | smile | squint | sad | worried | shock | sleep | wink | shout | shush | proud
function face(ctx, spec, expr, lid, look) {
  const cx = G.headCx, ey = G.headCy + 10, dx = 56;
  const lx = look[0] * 9, ly = look[1] * 7;
  const brow = (x, y, ang, len = 50) => { ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * len / 2, y - Math.sin(ang) * len / 2); ctx.lineTo(x + Math.cos(ang) * len / 2, y + Math.sin(ang) * len / 2); stroke(ctx, 13); };
  const by = ey - 58;
  const B = {
    focus: [[8, 0.28], [8, -0.28]], smug: [[6, 0.12], [-14, -0.35]], happy: [[-8, -0.12], [-8, 0.12]], smile: [[-8, -0.12], [-8, 0.12]],
    squint: [[10, 0.32], [-6, -0.05]], sad: [[-4, -0.32], [-4, 0.32]], worried: [[-10, -0.38], [-10, 0.38]], shock: [[-30, -0.1], [-30, 0.1]],
    sleep: [[4, 0], [4, 0]], yawn: [[-14, -0.2], [-14, 0.2]], wink: [[-6, -0.1], [-14, 0.18]], shout: [[-18, -0.25], [-18, 0.25]], shush: [[-6, -0.2], [-6, 0.2]], proud: [[-4, 0.1], [-4, -0.1]],
  }[expr] || [[0, 0], [0, 0]];
  brow(cx - dx, by + B[0][0], B[0][1]); brow(cx + dx, by + B[1][0], B[1][1]);
  const eye = (x, closedness, squint = 0, big = 1) => {
    const c = Math.max(closedness, squint);
    if (c >= 0.95) { ctx.beginPath(); ctx.moveTo(x - 20, ey); ctx.quadraticCurveTo(x, ey + 9, x + 20, ey); stroke(ctx, 8); return; }
    const r = 15 * big, h = r * (1 - c);
    if (big > 1.05) { ctx.beginPath(); ctx.ellipse(x, ey, r * 1.45, r * 1.45, 0, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); stroke(ctx, 5); }
    ctx.beginPath(); ctx.ellipse(x + lx, ey + ly, r * 0.8, Math.max(3, h), 0, 0, Math.PI * 2); ctx.fillStyle = '#000000'; ctx.fill();
    if (c < 0.6) { ctx.beginPath(); ctx.arc(x + lx + 5, ey + ly - 5, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); GL && GL.push([x + lx + 5, ey + ly - 5, 4.5]); }
    if (c > 0.05) { ctx.beginPath(); ctx.moveTo(x - 22, ey - r + 2 * r * c - 2); ctx.lineTo(x + 22, ey - r + 2 * r * c - 2); stroke(ctx, 6); }
  };
  const arcEye = (x) => { ctx.beginPath(); ctx.moveTo(x - 22, ey + 6); ctx.quadraticCurveTo(x, ey - 18, x + 22, ey + 6); stroke(ctx, 9); };
  if (expr === 'happy') { if (lid >= 0.5) { eye(cx - dx, 1); eye(cx + dx, 1); } else { arcEye(cx - dx); arcEye(cx + dx); } }
  else if (expr === 'smug') { eye(cx - dx, lid, 0.55); eye(cx + dx, lid, 0.15); }
  else if (expr === 'squint') { eye(cx - dx, lid, 0.6); eye(cx + dx, lid, 0.6); }
  else if (expr === 'sleep') { eye(cx - dx, 1); eye(cx + dx, 1); }
  else if (expr === 'wink') { eye(cx - dx, 1); eye(cx + dx, lid, 0.1); }
  else if (expr === 'shock') { eye(cx - dx, lid, 0, 1.25); eye(cx + dx, lid, 0, 1.25); }
  else if (expr === 'yawn') { eye(cx - dx, 1); eye(cx + dx, 1); }
  else { eye(cx - dx, lid, 0.08); eye(cx + dx, lid, 0.08); }
  if (['happy', 'smile', 'wink', 'proud'].includes(expr) || spec.blush) {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 95, ey + 42, 24, 13, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(232,120,110,0.55)'; ctx.fill(); }
  }
  spec.faceUnder && spec.faceUnder(ctx, cx, ey, expr);
  const my = ey + 72;
  ctx.beginPath();
  if (expr === 'focus') { ctx.moveTo(cx - 26, my + 2); ctx.lineTo(cx + 22, my - 2); stroke(ctx, 8); }
  if (expr === 'squint') { ctx.moveTo(cx - 18, my + 4); ctx.lineTo(cx + 30, my - 3); stroke(ctx, 8); }
  if (expr === 'smug' || expr === 'wink') { ctx.moveTo(cx - 24, my); ctx.quadraticCurveTo(cx + 6, my + 10, cx + 36, my - 14); stroke(ctx, 8); }
  if (expr === 'smile' || expr === 'proud') { ctx.moveTo(cx - 34, my - 4); ctx.quadraticCurveTo(cx, my + 26, cx + 34, my - 4); stroke(ctx, 8); }
  if (expr === 'sad') { ctx.moveTo(cx - 30, my + 10); ctx.quadraticCurveTo(cx, my - 12, cx + 30, my + 10); stroke(ctx, 8); }
  if (expr === 'worried') { ctx.moveTo(cx - 30, my + 4); ctx.bezierCurveTo(cx - 12, my - 8, cx + 8, my + 14, cx + 30, my); stroke(ctx, 8); }
  if (expr === 'sleep') { ctx.moveTo(cx - 14, my); ctx.quadraticCurveTo(cx, my + 8, cx + 14, my); stroke(ctx, 7); }
  if (expr === 'shush') { ctx.ellipse(cx, my, 11, 9, 0, 0, Math.PI * 2); ctx.fillStyle = '#4a1c1c'; ctx.fill(); stroke(ctx, 6); }
  if (expr === 'shock' || expr === 'shout' || expr === 'yawn') {
    const w = expr === 'shock' ? 22 : expr === 'yawn' ? 40 : 36, h = expr === 'shock' ? 30 : expr === 'yawn' ? 46 : 34;
    ctx.ellipse(cx, my + 8, w, h, 0, 0, Math.PI * 2); ctx.fillStyle = '#4a1c1c'; ctx.fill();
    ctx.save(); ctx.clip(); ctx.beginPath(); ctx.ellipse(cx, my + 8 + h * 0.7, w * 0.7, h * 0.45, 0, 0, Math.PI * 2); ctx.fillStyle = '#e98a8a'; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.ellipse(cx, my + 8, w, h, 0, 0, Math.PI * 2); stroke(ctx, 7);
  }
  if (expr === 'happy') {
    ctx.moveTo(cx - 40, my - 8); ctx.quadraticCurveTo(cx, my + 44, cx + 40, my - 8); ctx.closePath();
    ctx.fillStyle = '#4a1c1c'; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 40, my - 10, 80, 12);
    ctx.beginPath(); ctx.ellipse(cx, my + 30, 20, 12, 0, 0, Math.PI * 2); ctx.fillStyle = '#e98a8a'; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(cx - 40, my - 8); ctx.quadraticCurveTo(cx, my + 44, cx + 40, my - 8); ctx.closePath(); stroke(ctx, 7);
  }
  spec.faceExtra && spec.faceExtra(ctx, cx, ey, expr);
}

// opts: { soot: 0..1, hood: true/false, wreath: true/false } — змінні стани персонажа
export function makeCard(spec) {
  const canvas = document.createElement('canvas'); canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const gcan = document.createElement('canvas'); gcan.width = CW; gcan.height = CH; const gctx = gcan.getContext('2d');
  const gtex = new THREE.CanvasTexture(gcan); gtex.colorSpace = THREE.SRGBColorSpace;
  let key = '';
  const draw = (expr, lid, look = [0, 0], opts = {}) => {
    const k = `${expr}|${lid}|${look}|${JSON.stringify(opts)}`; if (k === key) return; key = k;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, CW, CH); ctx.setTransform(SC, 0, 0, SC, 0, 0); GL = [];
    spec.hairBack && spec.hairBack(ctx, G, opts);
    if (!spec.headOnly) { legs(ctx, spec); body(ctx, spec); }
    head(ctx, spec);
    if (opts.back) {                                                     // спиною до глядача: потилиця без обличчя
      ctx.beginPath(); ctx.ellipse(G.headCx, G.headCy, G.headRx, G.headRy, 0, 0, Math.PI * 2); fillStroke(ctx, spec.backHair || '#3a2418');
    } else face(ctx, spec, expr, lid, look);
    if (opts.soot) {                                                     // сажа: плями на обличчі
      ctx.save(); ctx.beginPath(); ctx.ellipse(G.headCx, G.headCy, G.headRx - 4, G.headRy - 4, 0, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = `rgba(40,34,32,${0.55 * opts.soot})`;
      for (const [x, y, r] of [[-90, -40, 38], [70, 60, 30], [-40, 95, 26], [105, -70, 28], [10, -105, 22]]) { ctx.beginPath(); ctx.arc(G.headCx + x, G.headCy + y, r, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    spec.hat && spec.hat(ctx, G, opts);
    tex.needsUpdate = true;
    gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.clearRect(0, 0, CW, CH); gctx.setTransform(SC, 0, 0, SC, 0, 0); gctx.fillStyle = '#ffffff';
    for (const [gx, gy, gr] of GL) { gctx.beginPath(); gctx.arc(gx, gy, gr, 0, Math.PI * 2); gctx.fill(); }
    gtex.needsUpdate = true; GL = null;
  };
  const geo = new THREE.PlaneGeometry(CARD_W, CARD_H); geo.translate(0, CARD_H / 2 - (BH - FEET) / PX_PER_M, 0);
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveMap: gtex, emissiveIntensity: 3 });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  mesh.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: tex, alphaTest: 0.5 });
  const group = new THREE.Group(), pivot = new THREE.Group(); pivot.add(mesh); group.add(pivot);
  draw('focus', 0);
  return { group, pivot, mesh, draw };
}

// ---------- допоміжне ----------
const fillStroke = (ctx, col, w = LINE) => { ctx.fillStyle = col; ctx.fill(); stroke(ctx, w); };
function patches(ctx, list) {                                            // латки на одязі
  for (const [x, y, w, h, c] of list) { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fillStyle = c; ctx.fill(); ctx.setLineDash([7, 6]); stroke(ctx, 3); ctx.setLineDash([]); }
}
function braid(ctx, x, y, len, col) {                                     // коса
  for (let i = 0; i < len; i++) { ctx.beginPath(); ctx.ellipse(x + (i % 2 ? 5 : -5), y + i * 34, 24 - i * 1.2, 22, 0, 0, Math.PI * 2); fillStroke(ctx, col, INNER); }
}
function wreath(ctx, g) {                                                 // вінок нареченої
  const cx = g.headCx, y = g.headCy - g.headRy + 18;
  const cols = ['#e8463a', '#f4c430', '#ffffff', '#4f8fd6', '#e8463a', '#f08a2c', '#ffffff', '#e8463a', '#f4c430'];
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.06 + i * 0.11); const x = cx - Math.cos(a) * 150, yy = y - Math.sin(a) * 58 + 20; ctx.beginPath(); ctx.arc(x, yy, 30, 0, 7); fillStroke(ctx, cols[i], INNER); ctx.beginPath(); ctx.arc(x, yy, 9, 0, 7); ctx.fillStyle = '#f4c430'; ctx.fill(); }
  for (const [x, c] of [[-120, '#e8463a'], [-100, '#f4c430'], [-80, '#4f8fd6']]) { ctx.beginPath(); ctx.moveTo(cx + x, y + 40); ctx.quadraticCurveTo(cx + x - 40, y + 260, cx + x - 20, y + 420); ctx.lineWidth = 14; ctx.strokeStyle = c; ctx.stroke(); }
}

// ---------- батько: лисий, сива борода, латана коричнева туніка ----------

// ======================= персонажі «Майстерня Миколая» =======================
// Святий Миколай: сива борода, червона риза із золотом, біла митра з хрестом
export const nikSpec = {
  body: '#a8232f', bodyLight: '#cf3a44', shoes: '#3a2418', dress: true,
  pattern(ctx) { ctx.fillStyle = '#f2c94c'; ctx.fillRect(BW / 2 - 26, 600, 52, 700); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 1238, BW, 34);
    ctx.fillStyle = '#a8232f'; for (let y = 660; y < 1200; y += 110) { ctx.fillRect(BW / 2 - 6, y, 12, 44); ctx.fillRect(BW / 2 - 18, y + 14, 36, 12); } },
  details(ctx) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(BW / 2 + s * 26, 600); ctx.lineTo(BW / 2 + s * 26, 1290); stroke(ctx, INNER); } },
  faceUnder(ctx, cx, ey) {
    ctx.beginPath(); ctx.moveTo(cx - 140, ey - 10); ctx.quadraticCurveTo(cx - 150, ey + 200, cx, ey + 250); ctx.quadraticCurveTo(cx + 150, ey + 200, cx + 140, ey - 10);
    ctx.quadraticCurveTo(cx + 80, ey + 60, cx + 40, ey + 50); ctx.quadraticCurveTo(cx, ey + 40, cx - 40, ey + 50); ctx.quadraticCurveTo(cx - 80, ey + 60, cx - 140, ey - 10); ctx.closePath();
    fillStroke(ctx, '#f4f2ee', INNER);
    ctx.strokeStyle = 'rgba(160,160,170,0.5)'; ctx.lineWidth = 4; for (const dx of [-80, -40, 0, 40, 80]) { ctx.beginPath(); ctx.moveTo(cx + dx, ey + 90); ctx.quadraticCurveTo(cx + dx * 0.8, ey + 170, cx + dx * 0.5, ey + 220); ctx.stroke(); }
  },
  faceExtra(ctx, cx, ey) {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx, ey + 46); ctx.quadraticCurveTo(cx + s * 50, ey + 30, cx + s * 96, ey + 62); ctx.quadraticCurveTo(cx + s * 50, ey + 54, cx, ey + 60); ctx.closePath(); fillStroke(ctx, '#ffffff', INNER); }
    ctx.beginPath(); ctx.ellipse(cx, ey + 28, 22, 18, 0, 0, Math.PI * 2); fillStroke(ctx, '#f0b8a8', INNER);
  },
  hat(ctx, g) {
    const cx = g.headCx, top = g.headCy - g.headRy;
    ctx.beginPath(); ctx.moveTo(cx - 150, g.headCy - 40); ctx.quadraticCurveTo(cx - 140, top - 10, cx - 120, top - 150); ctx.quadraticCurveTo(cx - 60, top - 220, cx, top - 250);
    ctx.quadraticCurveTo(cx + 60, top - 220, cx + 120, top - 150); ctx.quadraticCurveTo(cx + 140, top - 10, cx + 150, g.headCy - 40); ctx.closePath(); fillStroke(ctx, '#fbf6ea');
    ctx.fillStyle = '#f2c94c'; ctx.fillRect(cx - 148, g.headCy - 78, 296, 34); ctx.fillRect(cx - 16, top - 210, 32, 200);
    ctx.beginPath(); ctx.rect(cx - 148, g.headCy - 78, 296, 34); stroke(ctx, INNER);
    ctx.fillStyle = '#a8232f'; ctx.fillRect(cx - 10, top - 150, 20, 76); ctx.fillRect(cx - 34, top - 128, 68, 20);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 140, g.headCy - 10, 26, 46, 0, 0, Math.PI * 2); fillStroke(ctx, '#f4f2ee', INNER); }
  },
};
// ельфи: гострі вуха, ковпак із помпоном, смугаста кофта
export function elfSpec(coat, light, hatCol, stripe) {
  return {
    body: coat, bodyLight: light, shoes: '#6a3a1e', blush: true,
    pattern(ctx) { ctx.fillStyle = stripe; for (let y = 640; y < 920; y += 64) ctx.fillRect(0, y, BW, 22); ctx.fillStyle = '#3a2418'; ctx.fillRect(0, 852, BW, 30); ctx.fillStyle = '#f2c94c'; ctx.fillRect(BW / 2 - 24, 848, 48, 38); },
    hairBack(ctx, g) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(g.headCx + s * 140, g.headCy - 30); ctx.lineTo(g.headCx + s * 270, g.headCy - 110); ctx.lineTo(g.headCx + s * 150, g.headCy + 40); ctx.closePath(); fillStroke(ctx, '#f6dcc8'); } },
    hat(ctx, g) { const cx = g.headCx, top = g.headCy - g.headRy;
      ctx.beginPath(); ctx.moveTo(cx - 168, g.headCy - 40); ctx.quadraticCurveTo(cx - 120, top - 120, cx + 60, top - 230); ctx.quadraticCurveTo(cx + 200, top - 260, cx + 250, top - 160);
      ctx.quadraticCurveTo(cx + 170, top - 120, cx + 168, g.headCy - 40); ctx.closePath(); fillStroke(ctx, hatCol);
      ctx.beginPath(); ctx.arc(cx + 250, top - 160, 34, 0, 7); fillStroke(ctx, '#ffffff', INNER);
      ctx.beginPath(); ctx.moveTo(cx - 172, g.headCy - 40); ctx.quadraticCurveTo(cx, g.headCy - 92, cx + 172, g.headCy - 40); ctx.lineTo(cx + 168, g.headCy - 4); ctx.quadraticCurveTo(cx, g.headCy - 56, cx - 168, g.headCy - 4); ctx.closePath(); fillStroke(ctx, '#ffffff', INNER); },
  };
}
// діти й дорослі для видінь у дзеркалі та фіналу
export function kidSpec(o) {
  return {
    body: o.body, bodyLight: o.light, shoes: o.shoes || '#3a2418', dress: !!o.dress, blush: true,
    pattern(ctx) { if (o.stripe) { ctx.fillStyle = o.stripe; for (let y = 660; y < 1260; y += 80) ctx.fillRect(0, y, BW, 24); } if (o.scarf) { ctx.fillStyle = o.scarf; ctx.fillRect(0, 600, BW, 46); } if (o.pack) { ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(BW / 2 + 90, 620, 30, 260); } },
    details(ctx) { if (o.zip) { ctx.beginPath(); ctx.moveTo(BW / 2, 640); ctx.lineTo(BW / 2, 905); stroke(ctx, INNER); } },
    hairBack(ctx, g) { if (o.braids) { braid(ctx, g.headCx - 150, g.headCy + 40, 8, o.hair); braid(ctx, g.headCx + 150, g.headCy + 40, 8, o.hair); }
      if (o.bun) { ctx.beginPath(); ctx.arc(g.headCx, g.headCy - 150, 56, 0, 7); fillStroke(ctx, o.hair); } },
    faceExtra(ctx, cx, ey) { if (o.glasses) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 56, ey, 34, 0, 7); stroke(ctx, 6); }
      if (o.stubble) { ctx.beginPath(); ctx.ellipse(cx, ey + 92, 96, 54, 0, 0, Math.PI); ctx.fillStyle = 'rgba(90,70,60,0.35)'; ctx.fill(); } },
    hat(ctx, g) { const cx = g.headCx, top = g.headCy - g.headRy;
      if (o.beanie) { ctx.beginPath(); ctx.moveTo(cx - 166, g.headCy - 24); ctx.bezierCurveTo(cx - 170, top - 70, cx + 170, top - 70, cx + 166, g.headCy - 24); ctx.closePath(); fillStroke(ctx, o.beanie);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(cx - 166, g.headCy - 64, 332, 36); if (o.pom) { ctx.beginPath(); ctx.arc(cx, top - 50, 34, 0, 7); fillStroke(ctx, o.pom, INNER); } return; }
      if (o.scarfHead) { ctx.beginPath(); ctx.moveTo(cx - 175, g.headCy + 60); ctx.bezierCurveTo(cx - 190, top - 60, cx + 190, top - 60, cx + 175, g.headCy + 60); ctx.quadraticCurveTo(cx + 150, top + 40, cx, top + 36); ctx.quadraticCurveTo(cx - 150, top + 40, cx - 175, g.headCy + 60); ctx.closePath(); fillStroke(ctx, o.scarfHead);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (const [dx, dy] of [[-90, -10], [0, -60], [90, -10], [-120, 60], [120, 60]]) { ctx.beginPath(); ctx.arc(cx + dx, g.headCy + dy - 60, 10, 0, 7); ctx.fill(); } return; }
      ctx.beginPath(); ctx.moveTo(cx - 162, g.headCy - 6); ctx.bezierCurveTo(cx - 170, top - 46, cx + 170, top - 46, cx + 162, g.headCy - 6);
      if (o.bangs) { ctx.quadraticCurveTo(cx + 100, top + 50, cx, top + 56); ctx.quadraticCurveTo(cx - 100, top + 50, cx - 162, g.headCy - 6); }
      else { ctx.quadraticCurveTo(cx + 110, top + 18, cx + 50, top + 40); ctx.quadraticCurveTo(cx - 10, top + 14, cx - 60, top + 44); ctx.quadraticCurveTo(cx - 130, top + 36, cx - 162, g.headCy - 6); }
      ctx.closePath(); fillStroke(ctx, o.hair);
      if (o.bow) { ctx.beginPath(); ctx.moveTo(cx + 100, top + 10); ctx.lineTo(cx + 170, top - 40); ctx.lineTo(cx + 170, top + 50); ctx.closePath(); ctx.moveTo(cx + 100, top + 10); ctx.lineTo(cx + 30, top - 40); ctx.lineTo(cx + 30, top + 50); ctx.closePath(); fillStroke(ctx, o.bow, INNER); } },
  };
}
export const tarasSpec = kidSpec({ body: '#3f7fc9', light: '#6aa2e0', hair: '#8a5a2a', beanie: '#e8a33a', pom: '#ffffff', zip: true, scarf: '#d6453a' });
export const granSpec = kidSpec({ body: '#7a5a8a', light: '#9a7aaa', hair: '#d0ccc4', dress: true, scarfHead: '#c0392b', glasses: true, shoes: '#3a2418' });
export const solSpec = kidSpec({ body: '#f2d43a', light: '#f8e57a', hair: '#c98a3a', braids: true, bangs: true, bow: '#e86a9a', dress: true, stripe: 'rgba(255,255,255,0.35)' });
export const ostapSpec = kidSpec({ body: '#4aa35a', light: '#72c07e', hair: '#3a2418', stripe: '#2f7a3e' });
export const friendSpec = kidSpec({ body: '#8a4fb5', light: '#aa72d0', hair: '#e0b060', beanie: '#2fb5b0', pom: '#f2d43a', zip: true });
export const mariaSpec = kidSpec({ body: '#e86a9a', light: '#f490b8', hair: '#5a3420', bun: true, bangs: true, dress: true, stripe: 'rgba(255,255,255,0.3)' });
export const dadSpec = kidSpec({ body: '#5a6a4a', light: '#7a8a62', hair: '#3a2418', beanie: '#3a4a3a', zip: true, pack: true, stubble: true, shoes: '#2a2018' });
