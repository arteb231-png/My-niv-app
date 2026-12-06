// Персонажі-картки «Миколай»: 2D-малюнок на canvas (контур #2a1d17), що живе в 3D (§8–§10).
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
  grd.addColorStop(0, '#fffdf7'); grd.addColorStop(1, '#e4ddd0');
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
    sleep: [[4, 0], [4, 0]], wink: [[-6, -0.1], [-14, 0.18]], shout: [[-18, -0.25], [-18, 0.25]], shush: [[-6, -0.2], [-6, 0.2]], proud: [[-4, 0.1], [-4, -0.1]],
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
  else { eye(cx - dx, lid, 0.08); eye(cx + dx, lid, 0.08); }
  if (['happy', 'smile', 'wink', 'proud'].includes(expr) || spec.blush) {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 95, ey + 42, 24, 13, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(232,120,110,0.55)'; ctx.fill(); }
  }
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
  if (expr === 'shock' || expr === 'shout') {
    const w = expr === 'shock' ? 22 : 36, h = expr === 'shock' ? 30 : 34;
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
export const fatherSpec = {
  backHair: '#b3aca2', body: '#7a5634', bodyLight: '#a5784a', shoes: '#5a3a1e',
  pattern(ctx) { ctx.fillStyle = 'rgba(60,35,15,0.35)'; ctx.fillRect(0, 780, BW, 26); patches(ctx, [[300, 700, 60, 54, '#9c8a5c'], [430, 820, 54, 50, '#6c7a5a']]); },
  details(ctx) { ctx.beginPath(); ctx.moveTo(BW / 2 - 60, 615); ctx.lineTo(BW / 2, 690); ctx.lineTo(BW / 2 + 60, 615); stroke(ctx, INNER); },
  faceExtra(ctx, cx, ey) {
    ctx.beginPath(); ctx.moveTo(cx - 120, ey + 30); ctx.quadraticCurveTo(cx - 130, ey + 150, cx, ey + 190); ctx.quadraticCurveTo(cx + 130, ey + 150, cx + 120, ey + 30);
    ctx.quadraticCurveTo(cx + 60, ey + 120, cx + 34, ey + 100); ctx.quadraticCurveTo(cx, ey + 112, cx - 34, ey + 100); ctx.quadraticCurveTo(cx - 60, ey + 120, cx - 120, ey + 30); ctx.closePath();
    fillStroke(ctx, '#d9d4cc', INNER);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 152, ey - 40, 22, 40, s * 0.3, 0, 7); fillStroke(ctx, '#d9d4cc', INNER); }
  },
  hat(ctx, g) { ctx.beginPath(); ctx.moveTo(g.headCx - 70, g.headCy - 120); ctx.quadraticCurveTo(g.headCx - 30, g.headCy - 136, g.headCx - 10, g.headCy - 128); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 8; ctx.stroke(); GL && GL.push([g.headCx - 50, g.headCy - 126, 6]); },
};

// ---------- доньки: три кольори, коси, хустки/вінки ----------
function daughterSpec(dress, light, hair, ribbon) {
  return {
    dress: true, body: dress, bodyLight: light, shoes: '#6e3a1e', blush: true,
    pattern(ctx) { ctx.strokeStyle = 'rgba(255,240,210,0.55)'; ctx.lineWidth = 6; for (const y of [1150, 1185]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(BW, y); ctx.stroke(); } ctx.fillStyle = ribbon; ctx.fillRect(0, 700, BW, 22); },
    details() {},
    hairBack(ctx, g) { braid(ctx, g.headCx + 120, g.headCy + 40, 9, hair); },
    faceExtra() {},
    hat(ctx, g, o) {
      const cx = g.headCx, top = g.headCy - g.headRy;
      ctx.beginPath(); ctx.moveTo(cx - 158, g.headCy - 10); ctx.bezierCurveTo(cx - 170, top - 40, cx + 170, top - 40, cx + 158, g.headCy - 10);
      ctx.quadraticCurveTo(cx + 120, top + 40, cx, top + 52); ctx.quadraticCurveTo(cx - 120, top + 40, cx - 158, g.headCy - 10); ctx.closePath(); fillStroke(ctx, hair);
      ctx.beginPath(); ctx.moveTo(cx, top - 8); ctx.quadraticCurveTo(cx - 10, top + 20, cx - 4, top + 50); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 5; ctx.stroke();
      if (o.wreath) wreath(ctx, g);
    },
  };
}
export const d1Spec = daughterSpec('#3f6db3', '#6b95d6', '#5a3420', '#f4c430');
export const d2Spec = daughterSpec('#3e8a5a', '#66b07e', '#8a4a22', '#e8463a');
export const d3Spec = daughterSpec('#b8456a', '#dc6f92', '#c98a3a', '#ffffff');

// ---------- жених: каптан, капелюх із пером ----------
export function suitorSpec(coat, light, feather) {
  return {
    body: coat, bodyLight: light, shoes: '#2a1d17',
    pattern(ctx) { ctx.fillStyle = 'rgba(255,215,120,0.8)'; for (let y = 640; y < 900; y += 46) { ctx.beginPath(); ctx.arc(BW / 2, y, 9, 0, 7); ctx.fill(); } },
    details(ctx) { ctx.beginPath(); ctx.moveTo(BW / 2, 610); ctx.lineTo(BW / 2, 910); stroke(ctx, INNER); },
    faceExtra(ctx, cx, ey) { ctx.beginPath(); ctx.moveTo(cx - 44, ey + 52); ctx.quadraticCurveTo(cx - 24, ey + 40, cx, ey + 54); ctx.quadraticCurveTo(cx + 24, ey + 40, cx + 44, ey + 52); stroke(ctx, 9); },
    hat(ctx, g) {
      const cx = g.headCx, top = g.headCy - g.headRy;
      ctx.beginPath(); ctx.ellipse(cx, top + 42, 190, 34, 0, 0, Math.PI * 2); fillStroke(ctx, '#2f2a3a');
      ctx.beginPath(); ctx.moveTo(cx - 110, top + 40); ctx.lineTo(cx - 96, top - 70); ctx.quadraticCurveTo(cx, top - 90, cx + 96, top - 70); ctx.lineTo(cx + 110, top + 40); ctx.closePath(); fillStroke(ctx, '#3b3549');
      ctx.fillStyle = '#c9a227'; ctx.fillRect(cx - 104, top + 2, 208, 18);
      ctx.beginPath(); ctx.moveTo(cx + 80, top + 10); ctx.bezierCurveTo(cx + 170, top - 120, cx + 250, top - 160, cx + 300, top - 150); ctx.bezierCurveTo(cx + 230, top - 90, cx + 170, top - 30, cx + 90, top + 20); ctx.closePath(); fillStroke(ctx, feather, INNER);
    },
  };
}

// ---------- Миколай: молодий, темна коротка борода, бордовий плащ із каптуром ----------
export const nicholasSpec = {
  body: '#7a1f2b', bodyLight: '#a8343f', shoes: '#4a2a14',
  pattern(ctx) { ctx.strokeStyle = 'rgba(240,200,120,0.75)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(BW / 2 - 20, 610); ctx.lineTo(BW / 2 - 60, 930); ctx.moveTo(BW / 2 + 20, 610); ctx.lineTo(BW / 2 + 60, 930); ctx.stroke(); },
  details(ctx) { ctx.beginPath(); ctx.arc(BW / 2, 628, 14, 0, 7); fillStroke(ctx, '#d6a84a', INNER); },
  hairBack(ctx, g, o) {
    if (o.hood) { ctx.beginPath(); ctx.ellipse(g.headCx, g.headCy + 6, g.headRx + 44, g.headRy + 52, 0, 0, Math.PI * 2); fillStroke(ctx, '#7a1f2b'); }
  },
  faceExtra(ctx, cx, ey) {
    ctx.beginPath(); ctx.moveTo(cx - 128, ey + 10); ctx.quadraticCurveTo(cx - 120, ey + 130, cx, ey + 140); ctx.quadraticCurveTo(cx + 120, ey + 130, cx + 128, ey + 10);
    ctx.quadraticCurveTo(cx + 70, ey + 100, cx + 30, ey + 96); ctx.quadraticCurveTo(cx, ey + 108, cx - 30, ey + 96); ctx.quadraticCurveTo(cx - 70, ey + 100, cx - 128, ey + 10); ctx.closePath();
    fillStroke(ctx, '#4a2e1e', INNER);
    ctx.beginPath(); ctx.moveTo(cx - 40, ey + 52); ctx.quadraticCurveTo(cx, ey + 40, cx + 40, ey + 52); stroke(ctx, 10);
  },
  hat(ctx, g, o) {
    const cx = g.headCx, top = g.headCy - g.headRy;
    if (o.hood) {                                                        // каптур поверх голови: видно лише обличчя
      ctx.beginPath(); ctx.ellipse(cx, g.headCy + 6, g.headRx + 44, g.headRy + 52, 0, 0, Math.PI * 2);
      ctx.ellipse(cx, g.headCy + 26, g.headRx - 18, g.headRy - 22, 0, 0, Math.PI * 2, true); fillStroke(ctx, '#8e2733');
      ctx.beginPath(); ctx.ellipse(cx, g.headCy + 26, g.headRx - 18, g.headRy - 22, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 16; ctx.stroke();
    } else {                                                             // темне волосся
      ctx.beginPath(); ctx.moveTo(cx - 160, g.headCy - 6); ctx.bezierCurveTo(cx - 170, top - 50, cx + 170, top - 50, cx + 160, g.headCy - 6);
      ctx.quadraticCurveTo(cx + 120, top + 20, cx + 40, top + 36); ctx.quadraticCurveTo(cx - 20, top + 16, cx - 60, top + 44); ctx.quadraticCurveTo(cx - 130, top + 40, cx - 160, g.headCy - 6); ctx.closePath(); fillStroke(ctx, '#3a2418');
    }
  },
};

// ---------- сусіди у вікнах: голови з нічними ковпаками ----------
export function neighborSpec(cap, beard) {
  return {
    headOnly: true, body: '#888', bodyLight: '#aaa',
    faceExtra(ctx, cx, ey) { if (beard) { ctx.beginPath(); ctx.ellipse(cx, ey + 110, 90, 70, 0, 0, Math.PI); fillStroke(ctx, beard, INNER); } },
    hat(ctx, g) { const cx = g.headCx, top = g.headCy - g.headRy; ctx.beginPath(); ctx.moveTo(cx - 165, top + 70); ctx.quadraticCurveTo(cx, top - 70, cx + 165, top + 70); ctx.quadraticCurveTo(cx + 210, top - 120, cx + 260, top - 40); ctx.closePath(); fillStroke(ctx, cap); ctx.beginPath(); ctx.arc(cx + 262, top - 40, 26, 0, 7); fillStroke(ctx, '#ffffff', INNER); },
  };
}

// ---------- дитина сьогодні: голова на подушці, піжамний ковпак ----------
export const kidSpec = {
  headOnly: true, body: '#888', bodyLight: '#aaa', blush: true,
  hat(ctx, g) {
    const cx = g.headCx, top = g.headCy - g.headRy;
    ctx.beginPath(); ctx.moveTo(cx - 150, g.headCy - 20); ctx.bezierCurveTo(cx - 160, top - 30, cx + 150, top - 40, cx + 158, g.headCy - 20);
    ctx.quadraticCurveTo(cx + 60, top + 30, cx + 20, top + 50); ctx.quadraticCurveTo(cx - 40, top + 24, cx - 150, g.headCy - 20); ctx.closePath(); fillStroke(ctx, '#e0a33a');
  },
};

// листівка з портретом Миколая (для фінальної кімнати): старець-святий, німб
export function nicholasPortrait() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 720; const x = c.getContext('2d');
  x.fillStyle = '#f3ead6'; x.fillRect(0, 0, 512, 720); x.strokeStyle = '#b8862e'; x.lineWidth = 14; x.strokeRect(20, 20, 472, 680);
  x.beginPath(); x.arc(256, 260, 170, 0, 7); x.fillStyle = '#f2c94c'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
  x.save(); x.translate(256 - 0.36 * 384, 260 - 0.36 * 480); x.scale(0.36, 0.36);
  x.beginPath(); x.ellipse(384, 480, 160, 145, 0, 0, 7); x.fillStyle = '#fbf6ec'; x.fill(); x.lineWidth = LINE; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.moveTo(264, 470); x.quadraticCurveTo(250, 700, 384, 760); x.quadraticCurveTo(518, 700, 504, 470); x.quadraticCurveTo(440, 600, 384, 580); x.quadraticCurveTo(328, 600, 264, 470); x.fillStyle = '#ffffff'; x.fill(); x.stroke();
  for (const s of [-1, 1]) { x.beginPath(); x.arc(384 + s * 56, 480, 13, 0, 7); x.fillStyle = '#000'; x.fill(); }
  x.beginPath(); x.moveTo(330, 425); x.lineTo(370, 430); x.moveTo(398, 430); x.lineTo(438, 425); x.lineWidth = 12; x.stroke();
  x.beginPath(); x.moveTo(214, 400); x.quadraticCurveTo(384, 200, 554, 400); x.lineTo(540, 330); x.quadraticCurveTo(384, 120, 228, 330); x.closePath(); x.fillStyle = '#c0392b'; x.fill(); x.lineWidth = 7; x.stroke();
  x.restore();
  x.fillStyle = '#7a1f2b'; x.font = '900 54px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('З МИКОЛАЄМ!', 256, 560);
  for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(186 + i * 70, 640, 24, 0, 7); x.fillStyle = '#f2c94c'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
