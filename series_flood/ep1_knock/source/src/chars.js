// Персонажі-картки (рушій із «Миколая»; останні — «Три удари») (рушій із «Миколая»): 2D-малюнок на canvas (контур #2a1d17), що живе в 3D (§8–§10).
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
let GL = null, OP = {};                                                     // HDR-блики (§А.3)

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
  if (['happy', 'smile', 'wink', 'proud'].includes(expr) || spec.blush || OP.blush) {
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
    OP = opts;
    if (!spec.headOnly) { if (!opts.sit) legs(ctx, spec); body(ctx, spec); }
    if (opts.stain) {                                                    // пляма кави на одязі
      ctx.save(); egg(ctx, spec); ctx.clip(); ctx.fillStyle = `rgba(92,52,24,${0.85 * Math.min(1, opts.stain)})`;
      const k = Math.min(1, opts.stain), cx = BW / 2 + 30, cy = 790;
      ctx.beginPath(); ctx.ellipse(cx, cy, 95 * k, 70 * k, 0.3, 0, 7); ctx.fill();
      for (const [dx, dy, r] of [[-110, -40, 22], [90, 70, 18], [-60, 100, 26], [130, -30, 14], [20, -95, 16], [-140, 60, 12]]) { ctx.beginPath(); ctx.arc(cx + dx * k, cy + dy * k, r * k, 0, 7); ctx.fill(); }
      ctx.restore();
    }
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
    if (opts.cover) {                                                    // ковдра, натягнута на картку: верхній край на висоті cover (px)
      const top = opts.cover, cx = BW / 2, L = cx - 260, R = cx + 260, bot = 1010, mound = top < 430;
      const path = () => { ctx.beginPath(); ctx.moveTo(L, bot); if (mound) { ctx.lineTo(L, top + 150); ctx.bezierCurveTo(L, top - 30, R, top - 30, R, top + 150); }
        else { ctx.lineTo(L, top + 6); for (let i = 1; i <= 8; i++) ctx.quadraticCurveTo(L + (i - 0.5) * 65, top - 12 + (i % 2) * 8, L + i * 65, top + 4); } ctx.lineTo(R, bot); ctx.closePath(); };
      ctx.save(); path(); ctx.clip(); const cols = opts.coverCols || ['#e8a33a', '#d6453a', '#f2d43a', '#3f7fc9', '#e86a9a', '#4aa35a'];
      for (let r = 0; r < 9; r++) for (let c = 0; c < 5; c++) { ctx.fillStyle = cols[(r * 3 + c * 5) % 6]; ctx.fillRect(L + c * 104, bot - (r + 1) * 104, 104, 104); }
      ctx.strokeStyle = 'rgba(255,248,230,0.9)'; ctx.setLineDash([12, 10]); ctx.lineWidth = 5; for (let c = 0; c <= 5; c++) { ctx.beginPath(); ctx.moveTo(L + c * 104, 0); ctx.lineTo(L + c * 104, bot); ctx.stroke(); }
      for (let r = 0; r <= 9; r++) { ctx.beginPath(); ctx.moveTo(L, bot - r * 104); ctx.lineTo(R, bot - r * 104); ctx.stroke(); } ctx.setLineDash([]);
      if (mound) { const g = ctx.createRadialGradient(cx - 80, top + 80, 20, cx, top + 200, 340); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); ctx.fillStyle = g; ctx.fillRect(L, top - 40, R - L, bot - top + 40); }
      ctx.restore(); path(); stroke(ctx);
      if (!mound) { ctx.beginPath(); ctx.moveTo(L + 4, top + 26); for (let i = 1; i <= 8; i++) ctx.quadraticCurveTo(L + (i - 0.5) * 65, top + 14 + (i % 2) * 8, L + i * 65, top + 26); ctx.lineWidth = 22; ctx.strokeStyle = '#f8f6f0'; ctx.stroke(); }
    }
    if (opts.sweat) { const x = G.headCx + 150, y = G.headCy - 70; ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.quadraticCurveTo(x + 22, y, x, y + 14); ctx.quadraticCurveTo(x - 22, y, x, y - 34); fillStroke(ctx, '#bfe6ff', INNER); }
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

// ======================= «Незручне перше побачення» =======================
// Андрій: темно-синій піджак, біла сорочка, червона краватка, скуйовджене каштанове волосся
export const andriySpec = {
  body: '#2f4a7a', bodyLight: '#4a6aa0', shoes: '#2a1d17',
  pattern(ctx) { const cx = BW / 2; ctx.beginPath(); ctx.moveTo(cx - 70, 600); ctx.lineTo(cx, 790); ctx.lineTo(cx + 70, 600); ctx.closePath(); ctx.fillStyle = '#f8f6f0'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 14, 615); ctx.lineTo(cx + 14, 615); ctx.lineTo(cx + 20, 740); ctx.lineTo(cx, 775); ctx.lineTo(cx - 20, 740); ctx.closePath(); ctx.fillStyle = '#c0392b'; ctx.fill();
    ctx.fillStyle = '#e8e2d4'; for (const y of [820, 870]) { ctx.beginPath(); ctx.arc(cx + 8, y, 9, 0, 7); ctx.fill(); } },
  details(ctx) { const cx = BW / 2; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 70, 600); ctx.lineTo(cx + s * 8, 800); stroke(ctx, INNER); ctx.beginPath(); ctx.moveTo(cx + s * 70, 600); ctx.lineTo(cx + s * 100, 680); ctx.lineTo(cx + s * 40, 700); stroke(ctx, INNER); }
    ctx.beginPath(); ctx.moveTo(cx - 14, 615); ctx.lineTo(cx + 14, 615); ctx.lineTo(cx + 20, 740); ctx.lineTo(cx, 775); ctx.lineTo(cx - 20, 740); ctx.closePath(); stroke(ctx, INNER); },
  faceExtra(ctx, cx, ey) { if (OP.stubble) { ctx.beginPath(); ctx.ellipse(cx, ey + 92, 100, 56, 0, 0, Math.PI); ctx.fillStyle = 'rgba(90,60,40,0.4)'; ctx.fill(); } },
  hat(ctx, g) { const cx = g.headCx, top = g.headCy - g.headRy;
    ctx.beginPath(); ctx.moveTo(cx - 164, g.headCy - 10); ctx.bezierCurveTo(cx - 180, top - 30, cx - 60, top - 70, cx + 10, top - 46);
    ctx.quadraticCurveTo(cx + 60, top - 96, cx + 110, top - 50); ctx.quadraticCurveTo(cx + 175, top - 20, cx + 164, g.headCy - 10);
    ctx.quadraticCurveTo(cx + 140, top + 40, cx + 70, top + 50); ctx.quadraticCurveTo(cx + 40, top + 20, cx + 10, top + 52); ctx.quadraticCurveTo(cx - 40, top + 22, cx - 80, top + 56); ctx.quadraticCurveTo(cx - 140, top + 46, cx - 164, g.headCy - 10);
    ctx.closePath(); fillStroke(ctx, '#7a4a28');
    ctx.strokeStyle = 'rgba(40,20,8,0.45)'; ctx.lineWidth = 5; for (const [a, b] of [[-90, -20], [-20, 30], [50, 70]]) { ctx.beginPath(); ctx.moveTo(cx + a, top - 30); ctx.quadraticCurveTo(cx + (a + b) / 2, top, cx + b, top + 30); ctx.stroke(); } },
};
// Ліна: бірюзова сукня-светр, довге руде волосся з косим чубчиком, сережки
export const linaSpec = {
  body: '#2a9a91', bodyLight: '#5cc4bb', shoes: '#7a2a2a',
  pattern(ctx) { ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 6; for (let x = 0; x < BW; x += 26) { ctx.beginPath(); ctx.moveTo(x, 600); ctx.lineTo(x, 940); ctx.stroke(); }
    ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.arc(BW / 2, 650, 14, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 600, BW, 26); },
  hairBack(ctx, g) { const cx = g.headCx, y = g.headCy; ctx.beginPath(); ctx.moveTo(cx - 170, y - 60); ctx.bezierCurveTo(cx - 230, y + 120, cx - 210, y + 300, cx - 150, y + 330);
    ctx.quadraticCurveTo(cx, y + 300, cx + 150, y + 330); ctx.bezierCurveTo(cx + 210, y + 300, cx + 230, y + 120, cx + 170, y - 60); ctx.closePath(); fillStroke(ctx, '#b4532a'); },
  faceExtra(ctx, cx, ey) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 160, ey + 40, 11, 0, 7); fillStroke(ctx, '#f2c94c', 3); } },
  hat(ctx, g) { const cx = g.headCx, top = g.headCy - g.headRy;
    ctx.beginPath(); ctx.moveTo(cx - 168, g.headCy + 10); ctx.bezierCurveTo(cx - 185, top - 50, cx + 185, top - 50, cx + 168, g.headCy + 10);
    ctx.quadraticCurveTo(cx + 150, top + 60, cx + 90, top + 40); ctx.quadraticCurveTo(cx - 20, top + 100, cx - 120, top + 70); ctx.quadraticCurveTo(cx - 160, top + 80, cx - 168, g.headCy + 10); ctx.closePath(); fillStroke(ctx, '#b4532a');
    ctx.strokeStyle = 'rgba(90,30,10,0.4)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx + 60, top - 20); ctx.quadraticCurveTo(cx - 20, top + 30, cx - 100, top + 55); ctx.stroke(); },
};
// офіціант: чорний жилет, біла сорочка й фартух, метелик, вуса, зачесане волосся
export const waiterSpec = {
  body: '#26262c', bodyLight: '#44444e', shoes: '#1a1a1e',
  pattern(ctx) { const cx = BW / 2; ctx.fillStyle = '#f8f6f0'; ctx.fillRect(cx - 40, 600, 80, 260); ctx.fillRect(0, 830, BW, 120);
    ctx.fillStyle = '#e8e2d4'; for (const y of [680, 740, 800]) { ctx.beginPath(); ctx.arc(cx, y, 7, 0, 7); ctx.fill(); } },
  details(ctx) { const cx = BW / 2; ctx.beginPath(); ctx.moveTo(cx - 40, 606); ctx.lineTo(cx - 40, 830); ctx.moveTo(cx + 40, 606); ctx.lineTo(cx + 40, 830); ctx.moveTo(BW / 2 - 150, 830); ctx.lineTo(BW / 2 + 150, 830); stroke(ctx, INNER);
    ctx.beginPath(); ctx.moveTo(cx, 622); ctx.lineTo(cx - 40, 600); ctx.lineTo(cx - 40, 644); ctx.closePath(); ctx.moveTo(cx, 622); ctx.lineTo(cx + 40, 600); ctx.lineTo(cx + 40, 644); ctx.closePath(); fillStroke(ctx, '#8a1c24', INNER); },
  faceExtra(ctx, cx, ey) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx, ey + 50); ctx.quadraticCurveTo(cx + s * 50, ey + 34, cx + s * 80, ey + 56); ctx.quadraticCurveTo(cx + s * 96, ey + 40, cx + s * 90, ey + 30);
    ctx.quadraticCurveTo(cx + s * 100, ey + 64, cx + s * 70, ey + 66); ctx.quadraticCurveTo(cx + s * 40, ey + 62, cx, ey + 62); ctx.closePath(); fillStroke(ctx, '#2a1d17', 3); } },
  hat(ctx, g) { const cx = g.headCx, top = g.headCy - g.headRy;
    ctx.beginPath(); ctx.moveTo(cx - 162, g.headCy - 20); ctx.bezierCurveTo(cx - 170, top - 40, cx + 170, top - 40, cx + 162, g.headCy - 20); ctx.quadraticCurveTo(cx + 120, top + 24, cx - 40, top + 30); ctx.quadraticCurveTo(cx - 130, top + 30, cx - 162, g.headCy - 20); ctx.closePath(); fillStroke(ctx, '#1e1a18');
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - 60, top - 18); ctx.quadraticCurveTo(cx + 40, top - 30, cx + 120, top - 4); ctx.stroke(); },
};

// ======================= «Мозок-сусід» =======================
const stars5 = (ctx, x, y, r, col) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
const spiky = (col) => (ctx, g) => { const cx = g.headCx, top = g.headCy - g.headRy;
  ctx.beginPath(); ctx.moveTo(cx - 166, g.headCy - 6);
  const P = [[-178, -40], [-150, -95], [-120, -60], [-95, -125], [-55, -80], [-20, -140], [20, -88], [60, -135], [90, -78], [135, -110], [140, -55], [180, -60]];
  for (const [x, y] of P) ctx.lineTo(cx + x, top + 40 + y * 0.55);
  ctx.lineTo(cx + 166, g.headCy - 6); ctx.quadraticCurveTo(cx + 140, top + 40, cx + 80, top + 52); ctx.quadraticCurveTo(cx + 30, top + 30, cx - 20, top + 56); ctx.quadraticCurveTo(cx - 90, top + 34, cx - 130, top + 60); ctx.quadraticCurveTo(cx - 160, top + 70, cx - 166, g.headCy - 6);
  ctx.closePath(); fillStroke(ctx, col); };
// Денис: блакитна піжама із зірочками, скуйовджене темне волосся
export const denysSpec = {
  body: '#6f9fd8', bodyLight: '#a8c8f0', shoes: null,
  pattern(ctx) { for (let i = 0; i < 26; i++) { const x = 180 + ((i * 97) % 420), y = 620 + ((i * 53) % 300); stars5(ctx, x, y, 13, 'rgba(255,255,255,0.75)'); }
    const cx = BW / 2; ctx.beginPath(); ctx.moveTo(cx - 80, 600); ctx.lineTo(cx, 680); ctx.lineTo(cx + 80, 600); ctx.lineWidth = 18; ctx.strokeStyle = '#2f5a9a'; ctx.stroke();
    ctx.fillStyle = '#f4f0e6'; for (const y of [720, 790, 860]) { ctx.beginPath(); ctx.arc(cx, y, 9, 0, 7); ctx.fill(); } },
  faceExtra(ctx, cx, ey) { if (OP.bags) { ctx.strokeStyle = 'rgba(110,80,150,0.55)'; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 56, ey + 18, 24, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); } } },
  hat: spiky('#3a2a22'), backHair: '#3a2a22',
};
// Мозок: рожевий, у звивинах, у фіолетовій смугастій піжамі й нічному ковпаку
export const brainSpec = {
  body: '#7a4fb5', bodyLight: '#a07ad8', shoes: '#f4f0e6', headCol: ['#ffd6e2', '#f293b2'],
  pattern(ctx) { ctx.fillStyle = 'rgba(255,255,255,0.28)'; for (let y = 610; y < 960; y += 44) ctx.fillRect(0, y, BW, 18); },
  hairBack(ctx, g) { const cx = g.headCx, cy = g.headCy; ctx.beginPath();
    for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.02 + i / 14 * 0.96), r = 178 + (i % 2 ? 14 : 0); const x = cx + Math.cos(a) * r * 1.08, y = cy + Math.sin(a) * r * 0.98; i ? ctx.quadraticCurveTo(cx + Math.cos(a - 0.11) * (r + 40) * 1.08, cy + Math.sin(a - 0.11) * (r + 40), x, y) : ctx.moveTo(x, y); }
    ctx.quadraticCurveTo(cx + 200, cy + 120, cx + 120, cy + 140); ctx.lineTo(cx - 120, cy + 140); ctx.quadraticCurveTo(cx - 200, cy + 120, cx - 190, cy + 10); ctx.closePath(); fillStroke(ctx, '#f6a8c0'); },
  hat(ctx, g, o) { const cx = g.headCx, cy = g.headCy, top = cy - g.headRy;
    ctx.strokeStyle = 'rgba(190,70,110,0.75)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const [a, b, c, d] of [[-130, -60, -80, -110], [-40, -100, 20, -70], [40, -115, 110, -80], [-150, 10, -110, -20], [120, -20, 150, 20], [-10, -130, 30, -120]]) { ctx.beginPath(); ctx.moveTo(cx + a, cy + b); ctx.bezierCurveTo(cx + a + 20, cy + b - 30, cx + c - 20, cy + d + 30, cx + c, cy + d); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx, top - 4); ctx.lineTo(cx, top + 60); ctx.stroke();
    if (o && o.nocap) return;
    ctx.save(); ctx.translate(cx + 40, top + 10); ctx.rotate(0.35);
    ctx.beginPath(); ctx.moveTo(-130, 20); ctx.quadraticCurveTo(-60, -170, 150, -210); ctx.quadraticCurveTo(70, -110, 120, 20); ctx.closePath(); fillStroke(ctx, '#3f5fb5');
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (const [x, y] of [[-40, -40], [30, -90], [60, -20], [100, -150]]) stars5(ctx, x, y, 12, '#f2d43a');
    ctx.beginPath(); ctx.ellipse(-5, 22, 135, 30, 0, 0, 7); fillStroke(ctx, '#f4f0e6'); ctx.beginPath(); ctx.arc(155, -212, 34, 0, 7); fillStroke(ctx, '#f4f0e6'); ctx.restore(); },
};
// спогади: малий Денис (школяр), учителька, Денис в офісі, вівця
export const kidSpec = { body: '#f2c94c', bodyLight: '#f8e08a', shoes: '#c0392b',
  pattern(ctx) { ctx.fillStyle = 'rgba(214,69,58,0.8)'; for (let y = 640; y < 960; y += 70) ctx.fillRect(0, y, BW, 22); }, hat: spiky('#3a2a22') };
export const teacherSpec = { body: '#8a3a4a', bodyLight: '#b85a6a', shoes: '#2a1d17', dress: true,
  faceExtra(ctx, cx, ey) { ctx.lineWidth = 6; ctx.strokeStyle = INK; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 56, ey, 30, 0, 7); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(cx - 26, ey); ctx.lineTo(cx + 26, ey); ctx.stroke(); },
  hat(ctx, g) { const cx = g.headCx, top = g.headCy - g.headRy; ctx.beginPath(); ctx.arc(cx, top - 30, 62, 0, 7); fillStroke(ctx, '#8a8a92');
    ctx.beginPath(); ctx.moveTo(cx - 166, g.headCy); ctx.bezierCurveTo(cx - 175, top - 20, cx + 175, top - 20, cx + 166, g.headCy); ctx.quadraticCurveTo(cx + 100, top + 40, cx, top + 46); ctx.quadraticCurveTo(cx - 100, top + 40, cx - 166, g.headCy); ctx.closePath(); fillStroke(ctx, '#8a8a92'); } };
export const officeSpec = { body: '#e8eef6', bodyLight: '#ffffff', shoes: '#2a1d17',
  pattern(ctx) { const cx = BW / 2; ctx.beginPath(); ctx.moveTo(cx - 60, 600); ctx.lineTo(cx, 720); ctx.lineTo(cx + 60, 600); ctx.lineWidth = 8; ctx.strokeStyle = '#3f7fc9'; ctx.stroke(); ctx.fillStyle = '#3f7fc9'; ctx.fillRect(cx - 30, 720, 60, 80); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 22, 732, 44, 22); },
  hat: spiky('#3a2a22') };

// ======================= «Зубна фея» =======================
// Соня: каштанове волосся з двома хвостиками й чубчиком; у «щасливому» роті — дірочка замість зуба (OP.gap)
const sonyaHairCol = '#8a4a26';
const pigtails = (col, bow) => (ctx, g) => { const cx = g.headCx, cy = g.headCy;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 150, cy - 70); ctx.bezierCurveTo(cx + s * 290, cy - 90, cx + s * 300, cy + 60, cx + s * 250, cy + 150); ctx.bezierCurveTo(cx + s * 230, cy + 40, cx + s * 200, cy - 10, cx + s * 145, cy - 20); ctx.closePath(); fillStroke(ctx, col);
    ctx.strokeStyle = 'rgba(60,25,10,0.4)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx + s * 175, cy - 55); ctx.quadraticCurveTo(cx + s * 260, cy - 20, cx + s * 255, cy + 110); ctx.stroke();
    if (bow) { ctx.save(); ctx.translate(cx + s * 160, cy - 62); for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(k * 40, -24); ctx.lineTo(k * 40, 24); ctx.closePath(); fillStroke(ctx, bow, INNER); } ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); fillStroke(ctx, bow, INNER); ctx.restore(); } } };
const bangs = (col) => (ctx, g) => { const cx = g.headCx, top = g.headCy - g.headRy;
  ctx.beginPath(); ctx.moveTo(cx - 166, g.headCy - 4); ctx.bezierCurveTo(cx - 180, top - 40, cx + 180, top - 40, cx + 166, g.headCy - 4);
  ctx.quadraticCurveTo(cx + 150, top + 70, cx + 110, top + 76); for (let i = 0; i < 6; i++) { const x0 = cx + 110 - (i + 1) * 37; ctx.quadraticCurveTo(x0 + 18, top + 50, x0, top + 82 - (i % 2) * 8); }
  ctx.quadraticCurveTo(cx - 150, top + 70, cx - 166, g.headCy - 4); ctx.closePath(); fillStroke(ctx, col);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - 70, top - 4); ctx.quadraticCurveTo(cx, top - 22, cx + 70, top - 4); ctx.stroke(); };
const gapTooth = (ctx, cx, ey, expr) => { if (!OP.gap || expr !== 'happy') return; const my = ey + 72; ctx.fillStyle = '#4a1c1c'; ctx.fillRect(cx + 2, my - 11, 15, 13); };
const heartsPat = (ctx) => { for (let i = 0; i < 22; i++) { const x = 170 + ((i * 89) % 430), y = 630 + ((i * 61) % 290); ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-18, -6, -8, -18, 0, -8); ctx.bezierCurveTo(8, -18, 18, -6, 0, 8); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(); ctx.restore(); } };
const blouse = (ctx) => { const cx = BW / 2; ctx.fillStyle = '#f8f6f0'; ctx.fillRect(0, 600, BW, 70); ctx.beginPath(); ctx.moveTo(cx - 60, 600); ctx.lineTo(cx - 6, 660); ctx.lineTo(cx - 70, 670); ctx.closePath(); ctx.moveTo(cx + 60, 600); ctx.lineTo(cx + 6, 660); ctx.lineTo(cx + 70, 670); ctx.closePath(); ctx.fill(); };
export const sonyaSpec = { body: '#2f3f7a', bodyLight: '#4a5ca0', shoes: '#7a2a2a', dress: true,
  pattern(ctx) { blouse(ctx); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(BW / 2 - 60, 600); ctx.lineTo(BW / 2 - 60, 670); ctx.moveTo(BW / 2 + 60, 600); ctx.lineTo(BW / 2 + 60, 670); ctx.stroke();
    ctx.fillStyle = '#d6453a'; ctx.beginPath(); ctx.moveTo(BW / 2, 640); ctx.lineTo(BW / 2 - 34, 622); ctx.lineTo(BW / 2 - 34, 658); ctx.closePath(); ctx.moveTo(BW / 2, 640); ctx.lineTo(BW / 2 + 34, 622); ctx.lineTo(BW / 2 + 34, 658); ctx.closePath(); ctx.fill(); },
  hairBack: pigtails(sonyaHairCol, '#e86a9a'), hat: bangs(sonyaHairCol), faceExtra: gapTooth, backHair: sonyaHairCol };
export const sonyaPjSpec = { body: '#e86a9a', bodyLight: '#f6a8c8', shoes: null, pattern: heartsPat,
  hairBack: pigtails(sonyaHairCol, null), hat: bangs(sonyaHairCol), faceExtra: gapTooth, backHair: sonyaHairCol };
// однокласниці: Віка (біляве волосся, жовтий бант) і Оля (чорні коси)
export const vikaSpec = { body: '#3f8a5a', bodyLight: '#62b07a', shoes: '#2a1d17', dress: true, pattern: blouse,
  hairBack(ctx, g) { const cx = g.headCx, y = g.headCy; ctx.beginPath(); ctx.moveTo(cx - 168, y - 40); ctx.bezierCurveTo(cx - 215, y + 80, cx - 200, y + 200, cx - 140, y + 220); ctx.lineTo(cx + 140, y + 220); ctx.bezierCurveTo(cx + 200, y + 200, cx + 215, y + 80, cx + 168, y - 40); ctx.closePath(); fillStroke(ctx, '#f2c94c'); },
  hat(ctx, g) { bangs('#f2c94c')(ctx, g); const cx = g.headCx, top = g.headCy - g.headRy; ctx.save(); ctx.translate(cx + 90, top + 10); for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(k * 62, -36); ctx.lineTo(k * 62, 36); ctx.closePath(); fillStroke(ctx, '#f28a2c', INNER); } ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); fillStroke(ctx, '#f28a2c', INNER); ctx.restore(); } };
export const olyaSpec = { body: '#7a4fb5', bodyLight: '#a07ad8', shoes: '#2a1d17', dress: true, pattern: blouse,
  hairBack(ctx, g) { braid(ctx, g.headCx - 160, g.headCy + 40, 7, '#2a1d17'); braid(ctx, g.headCx + 160, g.headCy + 40, 7, '#2a1d17'); },
  hat(ctx, g) { const cx = g.headCx, top = g.headCy - g.headRy; ctx.beginPath(); ctx.moveTo(cx - 166, g.headCy); ctx.bezierCurveTo(cx - 180, top - 36, cx + 180, top - 36, cx + 166, g.headCy); ctx.quadraticCurveTo(cx + 120, top + 50, cx, top + 34); ctx.quadraticCurveTo(cx - 120, top + 50, cx - 166, g.headCy); ctx.closePath(); fillStroke(ctx, '#2a1d17');
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, top - 20); ctx.lineTo(cx, top + 34); ctx.stroke(); } };
// мама: каштановий пучок із пасмом; робоча (сірий жакет) і вранішня (бірюзовий халат); OP.bags — втома, OP.messy — розтріпана
const momHair = (ctx, g) => { const cx = g.headCx, top = g.headCy - g.headRy, m = OP.messy;
  ctx.beginPath(); ctx.arc(cx + 20, top - 34, 66, 0, 7); fillStroke(ctx, '#6a3a22');
  if (m) { ctx.strokeStyle = INK; ctx.lineWidth = 6; for (const [a, b] of [[-40, -90], [40, -100], [80, -60]]) { ctx.beginPath(); ctx.moveTo(cx + 20 + a * 0.6, top - 34 + b * 0.5); ctx.quadraticCurveTo(cx + 20 + a * 1.1, top - 34 + b, cx + 20 + a * 1.4, top - 34 + b * 0.8); ctx.stroke(); } }
  ctx.beginPath(); ctx.moveTo(cx - 166, g.headCy + 10); ctx.bezierCurveTo(cx - 180, top - 30, cx + 180, top - 30, cx + 166, g.headCy + 10); ctx.quadraticCurveTo(cx + 140, top + 40, cx + 40, top + 40); ctx.quadraticCurveTo(cx - 100, top + 46, cx - 140, top + 90); ctx.quadraticCurveTo(cx - 160, g.headCy - 20, cx - 166, g.headCy + 10); ctx.closePath(); fillStroke(ctx, '#6a3a22');
  ctx.beginPath(); ctx.moveTo(cx - 150, top + 60); ctx.bezierCurveTo(cx - 190, top + 150, cx - 150, top + 220, cx - 175, top + 280); ctx.lineWidth = 12; ctx.strokeStyle = '#6a3a22'; ctx.stroke(); };
const momFace = (ctx, cx, ey) => { if (OP.bags) { ctx.strokeStyle = 'rgba(110,80,150,0.55)'; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 56, ey + 18, 24, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); } }
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 160, ey + 40, 9, 0, 7); fillStroke(ctx, '#e8eef6', 3); } };
export const momWorkSpec = { body: '#5a6270', bodyLight: '#8a92a0', shoes: '#2a1d17', dress: true,
  pattern(ctx) { const cx = BW / 2; ctx.beginPath(); ctx.moveTo(cx - 70, 600); ctx.lineTo(cx, 760); ctx.lineTo(cx + 70, 600); ctx.closePath(); ctx.fillStyle = '#f4e8f0'; ctx.fill(); ctx.fillStyle = '#3a404a'; ctx.fillRect(0, 930, BW, 400); },
  details(ctx) { const cx = BW / 2; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 70, 600); ctx.lineTo(cx + s * 8, 780); stroke(ctx, INNER); } ctx.beginPath(); ctx.moveTo(BW / 2 - 140, 930); ctx.lineTo(BW / 2 + 140, 930); stroke(ctx, INNER); },
  hat: momHair, faceExtra: momFace, backHair: '#6a3a22' };
export const momRobeSpec = { body: '#2a9a91', bodyLight: '#5cc4bb', shoes: '#e86a9a', dress: true,
  pattern(ctx) { const cx = BW / 2; ctx.fillStyle = 'rgba(255,255,255,0.12)'; for (let y = 640; y < 1290; y += 40) ctx.fillRect(0, y, BW, 14);
    ctx.beginPath(); ctx.moveTo(cx - 80, 600); ctx.lineTo(cx + 30, 900); ctx.lineTo(cx + 20, 1300); ctx.lineWidth = 26; ctx.strokeStyle = '#5cc4bb'; ctx.stroke(); ctx.fillStyle = '#e8f6f4'; ctx.fillRect(0, 880, BW, 34); },
  details(ctx) { const cx = BW / 2; ctx.beginPath(); ctx.moveTo(cx - 80, 600); ctx.lineTo(cx + 30, 900); ctx.lineTo(cx + 20, 1290); stroke(ctx, INNER); ctx.beginPath(); ctx.moveTo(cx + 40, 900); ctx.lineTo(cx + 70, 1010); ctx.moveTo(cx + 40, 900); ctx.lineTo(cx + 10, 1020); ctx.lineWidth = 14; ctx.strokeStyle = '#e8f6f4'; ctx.stroke(); },
  hat: momHair, faceExtra: momFace, backHair: '#6a3a22' };

// ======================= «Три удари» =======================
// Даня (13): оливкова куртка, сірий шарф, шапка з налобним ліхтариком
const beanie = (col, lamp) => (ctx, g) => { const cx = g.headCx, top = g.headCy - g.headRy;
  ctx.beginPath(); ctx.moveTo(cx - 168, g.headCy - 30); ctx.bezierCurveTo(cx - 182, top - 70, cx + 182, top - 70, cx + 168, g.headCy - 30); ctx.closePath(); fillStroke(ctx, col);
  ctx.beginPath(); ctx.roundRect(cx - 172, g.headCy - 74, 344, 56, 20); fillStroke(ctx, col);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 6; for (let x = -140; x <= 140; x += 28) { ctx.beginPath(); ctx.moveTo(cx + x, g.headCy - 70); ctx.lineTo(cx + x, g.headCy - 22); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(cx, top - 62, 30, 0, 7); fillStroke(ctx, col, INNER);
  if (lamp) { ctx.fillStyle = '#2a2a2a'; ctx.fillRect(cx - 168, g.headCy - 56, 336, 18); ctx.beginPath(); ctx.roundRect(cx - 40, g.headCy - 74, 80, 52, 10); fillStroke(ctx, '#3a3a3a', INNER);
    ctx.beginPath(); ctx.arc(cx, g.headCy - 48, 17, 0, 7); fillStroke(ctx, OP.lampOn ? '#fff6c8' : '#9aa6b0', 3); if (OP.lampOn) GL && GL.push([cx, g.headCy - 48, 17]); }
  ctx.beginPath(); ctx.moveTo(cx - 166, g.headCy - 18); ctx.quadraticCurveTo(cx - 175, g.headCy + 30, cx - 150, g.headCy + 50); ctx.lineTo(cx - 140, g.headCy - 16); ctx.closePath(); fillStroke(ctx, '#4a3426', INNER);
  ctx.beginPath(); ctx.moveTo(cx + 166, g.headCy - 18); ctx.quadraticCurveTo(cx + 175, g.headCy + 30, cx + 150, g.headCy + 50); ctx.lineTo(cx + 140, g.headCy - 16); ctx.closePath(); fillStroke(ctx, '#4a3426', INNER); };
const scarf = (col) => (ctx) => { const cx = BW / 2; ctx.beginPath(); ctx.roundRect(cx - 150, 590, 300, 70, 30); fillStroke(ctx, col, INNER);
  ctx.beginPath(); ctx.moveTo(cx + 40, 640); ctx.lineTo(cx + 90, 800); ctx.lineTo(cx + 30, 810); ctx.lineTo(cx + 10, 650); ctx.closePath(); fillStroke(ctx, col, INNER);
  ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 5; for (const y of [610, 635]) { ctx.beginPath(); ctx.moveTo(cx - 140, y); ctx.lineTo(cx + 140, y); ctx.stroke(); } };
const dirt = (ctx, k = 1) => { ctx.fillStyle = `rgba(60,50,40,${0.22 * k})`; for (const [x, y, r] of [[260, 760, 26], [500, 860, 30], [330, 900, 20], [470, 700, 16]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); } };
export const danyaSpec = { body: '#5a6a3a', bodyLight: '#7e9054', shoes: '#3a3a3a',
  pattern(ctx) { const cx = BW / 2; ctx.fillStyle = '#4a5830'; ctx.fillRect(cx - 6, 600, 12, 330); ctx.fillStyle = '#3e4a28'; for (const s of [-1, 1]) ctx.fillRect(cx + s * 95 - 50, 790, 100, 70); dirt(ctx); },
  details(ctx) { const cx = BW / 2; ctx.beginPath(); ctx.moveTo(cx, 600); ctx.lineTo(cx, 925); stroke(ctx, INNER); for (const s of [-1, 1]) { ctx.beginPath(); ctx.rect(cx + s * 95 - 50, 790, 100, 70); stroke(ctx, INNER); } scarf('#8a8e96')(ctx); },
  hat: beanie('#3a4a6a', true), backHair: '#4a3426' };
// Мія (6): жовтий светр, коротке світле волосся із червоною заколкою
export const miaSpec = { body: '#e8b83a', bodyLight: '#f4d47a', shoes: '#c0392b',
  pattern(ctx) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let y = 650; y < 940; y += 60) ctx.fillRect(0, y, BW, 16); ctx.fillStyle = '#f4f0e6'; ctx.beginPath(); ctx.arc(BW / 2, 610, 60, 0, Math.PI); ctx.fill(); dirt(ctx, 0.6); },
  hairBack(ctx, g) { const cx = g.headCx, y = g.headCy; ctx.beginPath(); ctx.moveTo(cx - 170, y - 40); ctx.bezierCurveTo(cx - 205, y + 60, cx - 190, y + 130, cx - 150, y + 140); ctx.lineTo(cx + 150, y + 140); ctx.bezierCurveTo(cx + 190, y + 130, cx + 205, y + 60, cx + 170, y - 40); ctx.closePath(); fillStroke(ctx, '#e8cf8a'); },
  hat(ctx, g) { bangs('#e8cf8a')(ctx, g); const cx = g.headCx, top = g.headCy - g.headRy; ctx.save(); ctx.translate(cx - 100, top + 40); ctx.rotate(-0.5); ctx.beginPath(); ctx.roundRect(-34, -12, 68, 24, 10); fillStroke(ctx, '#d6453a', INNER); ctx.restore(); },
  backHair: '#e8cf8a' };
// мама (хвора): сірий светр, розтріпаний пучок, рум'янець жару
export const momSickSpec = { body: '#7a8290', bodyLight: '#a0a8b4', shoes: '#2a1d17',
  pattern(ctx) { ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 6; for (let x = 0; x < BW; x += 30) { ctx.beginPath(); ctx.moveTo(x, 600); ctx.lineTo(x, 940); ctx.stroke(); } },
  hat: momHair, faceExtra(ctx, cx, ey) { momFace(ctx, cx, ey); if (OP.fever) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 95, ey + 40, 30, 16, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(230,80,70,0.55)'; ctx.fill(); } } },
  backHair: '#6a3a22' };
// татова куртка: руда, зі світловідбивними смугами й синьо-жовтою нашивкою; OP.mask — протигаз, OP.hood — каптур
const dadJacket = { body: '#b4602a', bodyLight: '#d8884a', shoes: '#2a2420',
  pattern(ctx) { ctx.fillStyle = '#c8ccd0'; ctx.fillRect(0, 770, BW, 26); ctx.fillRect(0, 860, BW, 26); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(0, 776, BW, 6); ctx.fillRect(0, 866, BW, 6);
    const cx = BW / 2; ctx.fillStyle = '#8a4418'; ctx.fillRect(cx - 7, 600, 14, 330); ctx.fillStyle = '#2a5aa0'; ctx.fillRect(cx + 70, 660, 60, 22); ctx.fillStyle = '#f2c94c'; ctx.fillRect(cx + 70, 682, 60, 22); dirt(ctx, 0.8); },
  details(ctx) { const cx = BW / 2; ctx.beginPath(); ctx.moveTo(cx, 600); ctx.lineTo(cx, 925); stroke(ctx, INNER); ctx.beginPath(); ctx.rect(cx + 70, 660, 60, 44); stroke(ctx, 3);
    ctx.beginPath(); ctx.moveTo(cx - 120, 600); ctx.quadraticCurveTo(cx, 650, cx + 120, 600); ctx.lineWidth = 26; ctx.strokeStyle = '#8a4418'; ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - 120, 600); ctx.quadraticCurveTo(cx, 650, cx + 120, 600); stroke(ctx, INNER); } };
function gasMask(ctx, cx, ey) {
  ctx.beginPath(); ctx.moveTo(cx - 150, ey - 70); ctx.bezierCurveTo(cx - 160, ey - 150, cx + 160, ey - 150, cx + 150, ey - 70); ctx.bezierCurveTo(cx + 170, ey + 40, cx + 90, ey + 140, cx, ey + 150); ctx.bezierCurveTo(cx - 90, ey + 140, cx - 170, ey + 40, cx - 150, ey - 70); ctx.closePath();
  const g = ctx.createLinearGradient(cx - 150, 0, cx + 150, 0); g.addColorStop(0, '#5a6058'); g.addColorStop(1, '#3a3e3a'); ctx.fillStyle = g; ctx.fill(); stroke(ctx);
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 62, ey - 10, 46, 0, 7); fillStroke(ctx, '#20282a'); ctx.beginPath(); ctx.arc(cx + s * 62, ey - 10, 34, 0, 7); const q = ctx.createRadialGradient(cx + s * 62 - 12, ey - 24, 2, cx + s * 62, ey - 10, 34); q.addColorStop(0, '#9ad0d0'); q.addColorStop(0.35, '#3a6a70'); q.addColorStop(1, '#142024'); ctx.fillStyle = q; ctx.fill(); stroke(ctx, INNER);
    ctx.beginPath(); ctx.arc(cx + s * 62 - 14, ey - 26, 8, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); GL && GL.push([cx + s * 62 - 14, ey - 26, 8]); }
  ctx.beginPath(); ctx.ellipse(cx, ey + 84, 44, 40, 0, 0, 7); fillStroke(ctx, '#2a2e2c'); ctx.beginPath(); ctx.ellipse(cx, ey + 84, 30, 26, 0, 0, 7); fillStroke(ctx, '#4a4e4a', INNER);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 10, ey + 64); ctx.lineTo(cx + k * 10, ey + 104); ctx.stroke(); }
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 150, ey - 60); ctx.lineTo(cx + s * 168, ey - 70); ctx.lineWidth = 16; ctx.strokeStyle = '#2a2e2c'; ctx.stroke(); } }
const hood = (ctx, g) => { const cx = g.headCx, cy = g.headCy; ctx.beginPath(); ctx.moveTo(cx - 175, cy + 120); ctx.bezierCurveTo(cx - 230, cy - 120, cx - 120, cy - 215, cx, cy - 212); ctx.bezierCurveTo(cx + 120, cy - 215, cx + 230, cy - 120, cx + 175, cy + 120);
  ctx.quadraticCurveTo(cx + 170, cy - 140, cx, cy - 160); ctx.quadraticCurveTo(cx - 170, cy - 140, cx - 175, cy + 120); ctx.closePath(); fillStroke(ctx, '#a05424');
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 150, cy - 100); ctx.quadraticCurveTo(cx, cy - 190, cx + 150, cy - 100); ctx.stroke(); };
const hoodBack = (ctx, g) => { const cx = g.headCx, cy = g.headCy; ctx.beginPath(); ctx.moveTo(cx - 190, cy + 150); ctx.bezierCurveTo(cx - 240, cy - 130, cx + 240, cy - 130, cx + 190, cy + 150); ctx.closePath(); fillStroke(ctx, '#7a3e18'); };
const dadHair = (ctx, g) => { const cx = g.headCx, top = g.headCy - g.headRy; ctx.beginPath(); ctx.moveTo(cx - 164, g.headCy - 10); ctx.bezierCurveTo(cx - 172, top - 34, cx + 172, top - 34, cx + 164, g.headCy - 10); ctx.quadraticCurveTo(cx + 120, top + 30, cx, top + 26); ctx.quadraticCurveTo(cx - 120, top + 30, cx - 164, g.headCy - 10); ctx.closePath(); fillStroke(ctx, '#3a2a20'); };
export const dadSpec = Object.assign({}, dadJacket, {
  faceExtra(ctx, cx, ey, expr) { if (OP.mask) { gasMask(ctx, cx, ey); return; } ctx.beginPath(); ctx.ellipse(cx, ey + 92, 110, 62, 0, 0, Math.PI); ctx.fillStyle = 'rgba(70,50,36,0.35)'; ctx.fill();
    if (OP.maskNeck) { ctx.save(); ctx.translate(cx, ey + 205); ctx.scale(0.55, 0.45); gasMask(ctx, 0, 0); ctx.restore(); } },
  hairBack(ctx, g) { if (OP.hood) hoodBack(ctx, g); }, hat(ctx, g) { if (OP.hood) hood(ctx, g); else dadHair(ctx, g); }, backHair: '#3a2a20' });
