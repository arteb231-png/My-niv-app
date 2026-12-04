// Персонажі «Один сірник» за книгою правил (§2): чібі ≈ 2.7 H, контур #2a1d17, cel-тінь з боку, протилежного світлу.
// Усі координати в H (висота голови). Початок координат — земля під центром героя.
export const PX = 200;            // пікселів на H (§2.5: ≥ 220 для крупних — рендеримо 2× для крупних планів)
export const CW = 2.4, CH = 3.6;  // розмір полотна в H
const LINE = '#2a1d17';
const LW = 0.042;                 // товщина контуру в H

function shade(hex, k, cool = 0) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.round(r * k - cool * 6); g = Math.round(g * k); b = Math.round(b * k + cool * 8);
  const c = v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}
export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const f = s => [(s >> 16) & 255, (s >> 8) & 255, s & 255];
  const A = f(pa), B = f(pb);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Малювальник у координатах H
function makePen(ctx, S) {
  const X = x => (x + CW / 2) * S, Y = y => (CH - y) * S;
  const p = {
    ctx, S, X, Y,
    path(fn) { ctx.beginPath(); fn(); },
    // фігура з контуром під заливкою (контур виступає назовні)
    shape(fn, fill, opts = {}) {
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); fn(); ctx.closePath();
      ctx.lineWidth = LW * 2 * S; ctx.strokeStyle = LINE; ctx.stroke();
      ctx.fillStyle = fill; ctx.fill();
      if (opts.shadeSide) { // cel-тінь: один крок, м'який край
        ctx.clip();
        const [x0, x1] = opts.span || [-1.2, 1.2];
        const mid = (x0 + x1) / 2;
        const g = ctx.createLinearGradient(X(mid - 0.05 * opts.shadeSide), 0, X(mid + 0.25 * opts.shadeSide), 0);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, opts.shadeCol || 'rgba(40,30,70,0.24)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      }
      ctx.restore();
    },
    line(fn, w = 0.55, col = LINE) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); fn(); ctx.lineWidth = LW * w * S; ctx.strokeStyle = col; ctx.stroke(); ctx.restore();
    },
    rrect(x, y, w, h, r) { // x,y — лівий низ
      ctx.roundRect(X(x), Y(y + h), w * S, h * S, r * S);
    },
    ell(x, y, rx, ry, rot = 0) { ctx.ellipse(X(x), Y(y), rx * S, ry * S, rot, 0, Math.PI * 2); },
    M(x, y) { ctx.moveTo(X(x), Y(y)); }, L(x, y) { ctx.lineTo(X(x), Y(y)); },
    Q(cx, cy, x, y) { ctx.quadraticCurveTo(X(cx), Y(cy), X(x), Y(y)); },
    B(a, b, c, d, x, y) { ctx.bezierCurveTo(X(a), Y(b), X(c), Y(d), X(x), Y(y)); },
    blob(x, y, rx, ry, col, a) { // рум'янець, розмитий, без контуру
      const g = ctx.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), rx * S);
      g.addColorStop(0, col.replace(')', `,${a})`).replace('rgb', 'rgba'));
      g.addColorStop(1, col.replace(')', ',0)').replace('rgb', 'rgba'));
      ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(X(x), Y(y), rx * S, ry * S, 0, 0, 7); ctx.fill(); ctx.restore();
    },
  };
  return p;
}

// ---------- Ліна ----------
// st: {expr, look:[-1..1,-1..1], arms, pose, light:'left'|'right', cold:0..1, mouth:0..1, blink, item}
export const LINA = {
  skin: '#f8c7a3', hair: '#7a4a2a', hair2: '#5a3219',
  parka: '#c4452e', parkaD: '#9c3322', fur: '#efe6d6', pants: '#3d4a63', boots: '#4a3427', sole: '#2e221b',
  hat: '#2f7f86', hat2: '#24636a', pom: '#f2d36b', mitt: '#e0a43a',
};

export function drawLina(ctx, st = {}, S = PX) {
  const p = makePen(ctx, S);
  const c = LINA;
  const side = st.light === 'right' ? -1 : 1; // тінь з протилежного боку: світло ліворуч → тінь праворуч(+1)
  const cold = st.cold || 0;
  const skin = mix(c.skin, '#d9cfe0', cold * 0.55);
  const pose = st.pose || 'stand';
  const sit = pose === 'sit';
  const lean = st.lean || 0;

  ctx.save();
  // ---- ноги ----
  if (!sit) {
    for (const sx of [-0.2, 0.2]) {
      p.shape(() => p.rrect(sx - 0.14, 0.12, 0.28, 0.82, 0.08), c.pants, { shadeSide: side, span: [sx - 0.14, sx + 0.14] });
      p.shape(() => p.rrect(sx - 0.17 + sx * 0.25, 0, 0.36, 0.2, 0.09), c.boots);
      p.line(() => { p.M(sx - 0.15 + sx * 0.25, 0.04); p.L(sx + 0.17 + sx * 0.25, 0.04); }, 0.6, c.sole);
    }
  } else {
    // сидить: коліна вперед поверх одягу, гомілки донизу (§2.8)
    for (const sx of [-0.22, 0.22]) {
      p.shape(() => p.rrect(sx - 0.15, 0.12, 0.3, 0.42, 0.08), c.pants, { shadeSide: side, span: [sx - 0.15, sx + 0.15] });
      p.shape(() => p.rrect(sx - 0.18, 0, 0.36, 0.2, 0.09), c.boots);
    }
  }
  const by = sit ? 0.42 : 0.82; // низ тулуба
  // ---- тулуб: парка-трапеція ----
  ctx.save();
  ctx.translate(p.X(0), p.Y(by)); ctx.rotate(lean * 0.12); ctx.translate(-p.X(0), -p.Y(by));
  const ty = by + 0.95;
  p.shape(() => {
    p.M(-0.42, by - 0.02); p.L(0.42, by - 0.02);
    p.Q(0.44, ty - 0.3, 0.37, ty - 0.05); p.Q(0.3, ty + 0.02, 0, ty + 0.02);
    p.Q(-0.3, ty + 0.02, -0.37, ty - 0.05); p.Q(-0.44, ty - 0.3, -0.42, by - 0.02);
  }, c.parka, { shadeSide: side, span: [-0.42, 0.42] });
  // блискавка, кишені, шеврон-знак ролі «ПІВДЕНЬ-7»
  p.line(() => { p.M(0, by + 0.02); p.L(0, ty - 0.05); }, 0.55);
  p.line(() => { p.M(-0.34, by + 0.3); p.L(-0.1, by + 0.3); }, 0.5);
  p.line(() => { p.M(0.1, by + 0.3); p.L(0.34, by + 0.3); }, 0.5);
  p.shape(() => p.rrect(0.1, ty - 0.42, 0.22, 0.14, 0.03), '#f1e6c8');
  ctx.save(); ctx.fillStyle = LINE; ctx.font = `900 ${0.08 * S}px Inter`; ctx.textAlign = 'center';
  ctx.fillText('П-7', p.X(0.21), p.Y(ty - 0.385)); ctx.restore();
  // світловідбивна смуга
  ctx.save(); ctx.globalAlpha = 0.9;
  p.shape(() => p.rrect(-0.42, by + 0.13, 0.84, 0.06, 0.01), '#d8dde0'); ctx.restore();
  // ---- руки ----
  const arms = st.arms || 'down';
  const armCol = c.parka;
  const drawArm = (sx, ang, len = 0.82) => { // ang у радіанах від вертикалі вниз; sx = ±1
    const sxp = 0.36 * sx, syp = ty - 0.14;
    ctx.save(); ctx.translate(p.X(sxp), p.Y(syp)); ctx.rotate(-ang * sx);
    const w = 0.21;
    p.shape(() => { ctx.roundRect(-w / 2 * S, -0.04 * S, w * S, len * S, w / 2 * S); }, armCol, {});
    // рукавиця (§2.2а: пухка, великий палець з боку тіла)
    ctx.beginPath(); ctx.lineWidth = LW * 2 * S; ctx.strokeStyle = LINE;
    ctx.ellipse(0, (len + 0.04) * S, 0.12 * S, 0.13 * S, 0, 0, 7); ctx.stroke(); ctx.fillStyle = c.mitt; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-0.1 * sx * S, (len - 0.02) * S, 0.05 * S, 0.075 * S, 0.4 * sx, 0, 7); ctx.stroke(); ctx.fill();
    // хутряна манжета
    ctx.beginPath(); ctx.roundRect(-0.13 * S, (len - 0.12) * S, 0.26 * S, 0.09 * S, 0.04 * S);
    ctx.lineWidth = LW * 2 * S; ctx.stroke(); ctx.fillStyle = c.fur; ctx.fill();
    ctx.restore();
    // кінець кисті в H (для предметів)
    return [sxp + Math.sin(ang * sx) * (len + 0.05), syp - Math.cos(ang) * (len + 0.05)];
  };
  const A = {
    down: [0.12, 0.12], hold: [0.95, 0.95], up: [2.6, 0.15], out: [1.3, 1.3], hug: [0.7, 0.7],
    dig: [1.7, 1.5], call: [2.3, 0.2], strike: [1.1, 0.5], reach: [1.4, 0.2], tuck: [0.15, 2.75],
  }[arms] || [0.12, 0.12];
  const wob = st.armWob || 0;
  const hands = [drawArm(-1, A[0] + wob), drawArm(1, A[1] - wob)];
  ctx.restore();

  // ---- голова ----
  const hy = by + 0.95 + 0.0, hcx = lean * 0.12, hcy = hy + 0.5;
  ctx.save();
  ctx.translate(p.X(hcx), p.Y(hcy)); ctx.rotate((st.tilt || 0) * Math.PI / 180); ctx.translate(-p.X(0), -p.Y(hcy));
  // каптур з хутром за головою
  p.shape(() => p.ell(0, hcy - 0.02, 0.66, 0.62), c.fur, {});
  for (let i = 0; i < 14; i++) { // зубці хутра (§2.2: гострі кути лише в хутрі)
    const a = i / 14 * Math.PI * 2;
    p.line(() => { p.M(Math.cos(a) * 0.55, hcy - 0.02 + Math.sin(a) * 0.52); p.L(Math.cos(a) * 0.63, hcy - 0.02 + Math.sin(a) * 0.59); }, 0.5);
  }
  // вуха
  for (const sx of [-1, 1]) p.shape(() => p.ell(sx * 0.53, hcy - 0.07, 0.09, 0.12), skin, {});
  // голова: округлий квадрат 1.08 × 1
  p.shape(() => p.rrect(-0.54, hcy - 0.5, 1.08, 1.0, 0.36), skin, { shadeSide: side, span: [-0.54, 0.54], shadeCol: 'rgba(150,60,70,0.22)' });
  // волосся: 2 тони + пасма-зубці
  p.shape(() => { p.M(-0.54, hcy + 0.05); p.Q(-0.5, hcy + 0.45, 0, hcy + 0.46); p.Q(0.5, hcy + 0.45, 0.54, hcy + 0.05);
    p.L(0.4, hcy + 0.2); p.L(0.25, hcy + 0.12); p.L(0.08, hcy + 0.24); p.L(-0.12, hcy + 0.14); p.L(-0.3, hcy + 0.22); p.L(-0.46, hcy + 0.1); }, c.hair);
  p.line(() => { p.M(-0.2, hcy + 0.38); p.Q(-0.1, hcy + 0.3, -0.05, hcy + 0.2); }, 0.5, c.hair2);
  // шапка-біні з помпоном (головна «впізнаваність», обсяг: 2 тони + підворот)
  p.shape(() => { p.M(-0.58, hcy + 0.3); p.Q(-0.55, hcy + 0.95, 0, hcy + 0.98); p.Q(0.55, hcy + 0.95, 0.58, hcy + 0.3); p.Z?.(); }, c.hat, { shadeSide: side, span: [-0.58, 0.58] });
  p.shape(() => p.rrect(-0.6, hcy + 0.22, 1.2, 0.2, 0.08), c.hat2, {});
  for (let i = -4; i <= 4; i++) p.line(() => { p.M(i * 0.12, hcy + 0.25); p.L(i * 0.12, hcy + 0.39); }, 0.45);
  for (let i = -3; i <= 3; i++) p.line(() => { p.M(i * 0.14, hcy + 0.48); p.L(i * 0.14 * 0.85, hcy + 0.85); }, 0.4, c.hat2);
  if (!st.noMatch) { // кінчик сірника з-під шапки (посів!)
    ctx.save(); ctx.translate(p.X(0.42), p.Y(hcy + 0.36)); ctx.rotate(-0.5);
    ctx.fillStyle = '#d9b07a'; ctx.strokeStyle = LINE; ctx.lineWidth = LW * S;
    ctx.beginPath(); ctx.roundRect(0, -0.025 * S, 0.22 * S, 0.05 * S, 0.02 * S); ctx.stroke(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0.22 * S, 0, 0.045 * S, 0.04 * S, 0, 0, 7); ctx.fillStyle = '#b8322a'; ctx.stroke(); ctx.fill();
    ctx.restore();
  }
  p.shape(() => p.ell(0, hcy + 1.04, 0.17, 0.15), c.pom, {});
  // ---- обличчя ----
  face(p, hcy, st, { skin, brow: c.hair2, cold });
  ctx.restore();

  // ---- предмет у руці ----
  if (st.item === 'book' || st.item === 'books') {
    const [x, y] = arms === 'hold' ? [0, by + 0.55] : hands[1];
    p.shape(() => p.rrect(x - 0.26, y - 0.2, 0.52, 0.38, 0.03), '#3c5a8a', { shadeSide: side, span: [x - 0.26, x + 0.26] });
    p.shape(() => p.rrect(x - 0.22, y - 0.16, 0.44, 0.06, 0.01), '#f1e6c8');
    ctx.save(); ctx.fillStyle = '#f1e6c8'; ctx.font = `900 ${0.09 * S}px Inter`; ctx.textAlign = 'center';
    ctx.fillText('ЗАПИСИ', p.X(x), p.Y(y + 0.02)); ctx.restore();
    if (st.item === 'books') p.shape(() => p.rrect(x - 0.24, y + 0.18, 0.48, 0.12, 0.02), '#7a3d5a');
  }
  if (st.item === 'match') {
    const [x, y] = hands[1];
    ctx.save(); ctx.translate(p.X(x), p.Y(y + 0.05)); ctx.rotate(-1.2);
    ctx.fillStyle = '#d9b07a'; ctx.strokeStyle = LINE; ctx.lineWidth = LW * S;
    ctx.beginPath(); ctx.roundRect(0, -0.03 * S, 0.36 * S, 0.06 * S, 0.02 * S); ctx.stroke(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0.37 * S, 0, 0.06 * S, 0.05 * S, 0, 0, 7); ctx.fillStyle = '#b8322a'; ctx.stroke(); ctx.fill();
    ctx.restore();
  }
  if (st.item === 'blanket') {
    const [x, y] = hands[1];
    p.shape(() => { p.M(x - 0.5, y + 0.2); p.L(x + 0.35, y + 0.25); p.L(x + 0.3, y - 0.6); p.L(x - 0.45, y - 0.55); }, '#6b8f4e', { shadeSide: side, span: [x - 0.5, x + 0.35] });
    for (let i = 0; i < 4; i++) p.line(() => { p.M(x - 0.45, y + 0.05 - i * 0.18); p.L(x + 0.3, y + 0.1 - i * 0.18); }, 0.5, '#4f6d38');
  }
  if (st.frost) frost(p, hcy, st.frost);
  ctx.restore();
  return { hands, headY: hcy, eyeY: hcy - 0.07 };
}

function face(p, hcy, st, { skin, brow, cold }) {
  const { ctx, S } = p;
  const ex = st.expr || 'calm';
  const lx = (st.look?.[0] || 0) * 0.05, ly = (st.look?.[1] || 0) * 0.04;
  const ey = hcy - 0.07; // очі низько, на 57 % від маківки
  // рум'янець (немає у страху, злості, утомі)
  if (!['fear', 'angry', 'tired', 'cold', 'shock'].includes(ex)) {
    for (const sx of [-1, 1]) p.blob(sx * 0.3, ey - 0.15, 0.13, 0.08, 'rgb(240,133,124)', 0.5 * (1 - cold));
  }
  const blink = st.blink;
  for (const sx of [-1, 1]) {
    const x = sx * 0.19 + lx, y = ey + ly;
    if (blink || ex === 'laugh' || ex === 'closed') {
      p.line(() => { p.M(x - 0.06, y); p.Q(x, y + (ex === 'laugh' ? 0.06 : -0.03), x + 0.06, y); }, 1.0);
    } else if (ex === 'shock') { // «блюдця»
      p.shape(() => p.ell(x, y, 0.09, 0.11), '#fff');
      ctx.save(); ctx.fillStyle = LINE; ctx.beginPath(); p.ell(x, y, 0.035, 0.045); ctx.fill(); ctx.restore();
    } else {
      const sc = ex === 'fear' || ex === 'surprise' ? 1.15 : (ex === 'tired' || ex === 'cold') ? 0.85 : 1;
      ctx.save(); ctx.fillStyle = LINE; ctx.beginPath(); p.ell(x, y, 0.045 * sc, (ex === 'tired' || ex === 'cold' ? 0.04 : 0.065) * sc); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); p.ell(x - 0.015, y + 0.025, 0.014, 0.014); ctx.fill(); ctx.restore();
      if (ex === 'tired' || ex === 'cold') p.line(() => { p.M(x - 0.07, y + 0.035); p.L(x + 0.07, y + 0.035); }, 0.9, '#a0857a');
    }
  }
  // брови — головний носій емоції
  const B = { calm: [0, 0], smile: [0.02, 0], laugh: [0.04, 0], angry: [-0.03, -0.35], fear: [0.05, 0.35], surprise: [0.08, 0],
    sly: [0.02, -0.2], tired: [-0.01, 0.15], cold: [0.0, 0.3], determined: [-0.02, -0.28], shock: [0.1, 0.1], sad: [0.02, 0.4], closed: [0, 0.1], call: [0.06, 0.2] }[ex] || [0, 0];
  for (const sx of [-1, 1]) { // внутрішній кінець брови (біля носа) піднімається при B[1] > 0 (страх, сум), опускається при B[1] < 0 (злість)
    const x = sx * 0.19, y = ey + 0.15 + B[0];
    const xin = x - sx * 0.08, xout = x + sx * 0.08;
    p.line(() => { p.M(xin, y + B[1] * 0.1); p.L(xout, y - B[1] * 0.04); }, 1.5, brow);
  }
  // ніс — дужка «с»
  p.line(() => { p.M(0.03, ey - 0.06); p.Q(-0.04, ey - 0.1, 0.02, ey - 0.13); }, 0.55, '#b5735a');
  // рот
  const my = ey - 0.25;
  const lip = cold > 0.5 ? '#6d7fb0' : LINE;
  const m = st.mouth || 0;
  if (m > 0.15 || ['laugh', 'surprise', 'fear', 'call', 'shock'].includes(ex)) {
    const h = Math.max(m, ex === 'laugh' ? 0.7 : ex === 'call' ? 0.8 : 0.5);
    p.shape(() => p.ell(0, my, 0.09, 0.03 + 0.07 * h), '#5a2320');
    ctx.save(); ctx.fillStyle = '#e07a7a'; ctx.beginPath(); p.ell(0, my - 0.03 * h, 0.05, 0.025 * h); ctx.fill(); ctx.restore();
  } else if (ex === 'smile' || ex === 'sly') {
    p.line(() => { p.M(-0.1, my + 0.02); p.Q(0, my - 0.07, 0.1, my + (ex === 'sly' ? 0.05 : 0.02)); }, 1.0, lip);
  } else if (['angry', 'determined', 'cold', 'tired'].includes(ex)) {
    p.line(() => { p.M(-0.08, my); p.L(0.08, my); }, 1.0, lip);
  } else if (ex === 'sad') {
    p.line(() => { p.M(-0.08, my - 0.02); p.Q(0, my + 0.04, 0.08, my - 0.02); }, 1.0, lip);
  } else {
    p.line(() => { p.M(-0.07, my + 0.01); p.Q(0, my - 0.04, 0.07, my + 0.01); }, 1.0, lip);
  }
  if (ex === 'fear' || ex === 'cold') { // крапля поту / іній — значки з контуром
    if (ex === 'fear') p.shape(() => { p.M(0.5, hcy + 0.2); p.Q(0.58, hcy + 0.05, 0.5, hcy + 0.02); p.Q(0.42, hcy + 0.05, 0.5, hcy + 0.2); }, '#bfe4ff');
  }
}

function frost(p, hcy, k) { // іній на бровах і хутрі
  const { ctx } = p;
  ctx.save(); ctx.globalAlpha = Math.min(1, k);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    p.shape(() => p.ell(Math.cos(a) * 0.6, hcy + Math.sin(a) * 0.56, 0.05, 0.035), '#f4fbff');
  }
  ctx.restore();
}

// ---------- Бублик (хаскі) ----------
export function drawDog(ctx, st = {}, S = PX) {
  const p = makePen(ctx, S);
  const side = st.light === 'right' ? -1 : 1;
  const grey = '#7d8794', white = '#f2efe9', nose = '#2a1d17';
  const run = st.pose === 'run';
  const ph = st.phase || 0;
  if (run) {
    // збоку, біг: тіло-овал, ноги в 2 позах (§2.6)
    const up = Math.abs(Math.sin(ph * Math.PI)) * 0.08;
    const legs = ph % 1 < 0.5 ? [[-0.45, -0.3], [-0.25, 0.1], [0.35, 0.5], [0.55, 0.2]] : [[-0.5, -0.15], [-0.3, -0.45], [0.35, 0.15], [0.5, 0.6]];
    for (const [x0, x1] of legs) p.shape(() => { p.M(x0 - 0.07, 0.55 + up); p.L(x1 - 0.07, 0.03); p.L(x1 + 0.08, 0.03); p.L(x0 + 0.08, 0.55 + up); }, grey);
    p.shape(() => p.ell(-0.05, 0.62 + up, 0.62, 0.27), grey, { shadeSide: side, span: [-0.6, 0.6] });
    p.shape(() => p.ell(-0.05, 0.53 + up, 0.48, 0.14), white);
    p.shape(() => { p.M(-0.62, 0.7 + up); p.Q(-1.0, 0.95 + up, -0.85, 1.15 + up); p.Q(-0.75, 0.85 + up, -0.6, 0.62 + up); }, grey); // хвіст бубликом
    p.shape(() => p.ell(0.62, 0.95 + up, 0.33, 0.3), grey, { shadeSide: side, span: [0.3, 0.95] });
    p.shape(() => p.ell(0.82, 0.86 + up, 0.2, 0.13), white);
    p.shape(() => p.ell(0.98, 0.9 + up, 0.05, 0.04), nose);
    p.shape(() => { p.M(0.45, 1.15 + up); p.L(0.5, 1.45 + up); p.L(0.66, 1.2 + up); }, grey);
    ctx.save(); ctx.fillStyle = LINE; ctx.beginPath(); p.ell(0.72, 1.0 + up, 0.035, 0.05); ctx.fill(); ctx.restore();
    p.shape(() => p.ell(0.85, 0.72 + up, 0.06, 0.05), '#e07a7a'); // язик
    // червоний ошийник — «свій» колір
    p.shape(() => p.rrect(0.33, 0.72 + up, 0.14, 0.3, 0.04), '#d4402f');
    return;
  }
  // сидить, майже анфас
  p.shape(() => p.ell(0.55, 0.25, 0.25, 0.12, -0.3), grey); // хвіст
  p.shape(() => { p.M(-0.42, 0); p.Q(-0.5, 0.75, -0.25, 0.95); p.L(0.25, 0.95); p.Q(0.5, 0.75, 0.42, 0); }, grey, { shadeSide: side, span: [-0.45, 0.45] });
  p.shape(() => { p.M(-0.2, 0.05); p.Q(-0.25, 0.7, 0, 0.8); p.Q(0.25, 0.7, 0.2, 0.05); }, white);
  for (const sx of [-0.15, 0.15]) p.shape(() => p.ell(sx, 0.06, 0.12, 0.07), white);
  const dig = st.pose === 'dig';
  if (dig) for (const sx of [-1, 1]) p.shape(() => p.ell(sx * 0.18, 0.25 + (Math.sin(ph * 12 + sx) * 0.08), 0.1, 0.16), white);
  // ошийник
  p.shape(() => p.rrect(-0.28, 0.82, 0.56, 0.1, 0.04), '#d4402f');
  p.shape(() => p.ell(0, 0.78, 0.06, 0.06), '#f2d36b');
  // голова ≈ 0.65 H завширшки × 1.4 (велика)
  const hy = 1.22, tilt = (st.tilt || 0) * Math.PI / 180;
  ctx.save(); ctx.translate(p.X(0), p.Y(hy)); ctx.rotate(tilt); ctx.translate(-p.X(0), -p.Y(hy));
  for (const sx of [-1, 1]) {
    const droop = st.ears === 'down' ? 0.25 : 0;
    p.shape(() => { p.M(sx * 0.2, hy + 0.3); p.L(sx * (0.36 + droop), hy + 0.62 - droop * 1.4); p.L(sx * 0.45, hy + 0.15); }, grey);
    p.shape(() => { p.M(sx * 0.26, hy + 0.3); p.L(sx * (0.35 + droop), hy + 0.5 - droop * 1.4); p.L(sx * 0.39, hy + 0.22); }, '#e9b8b0');
  }
  p.shape(() => p.rrect(-0.46, hy - 0.36, 0.92, 0.72, 0.3), grey, { shadeSide: side, span: [-0.46, 0.46] });
  // біла маска хаскі
  p.shape(() => { p.M(-0.44, hy - 0.1); p.Q(-0.35, hy + 0.15, -0.12, hy + 0.08); p.L(0, hy + 0.2); p.L(0.12, hy + 0.08); p.Q(0.35, hy + 0.15, 0.44, hy - 0.1); p.Q(0.4, hy - 0.38, 0, hy - 0.38); p.Q(-0.4, hy - 0.38, -0.44, hy - 0.1); }, white);
  const lx = (st.look?.[0] || 0) * 0.04;
  for (const sx of [-1, 1]) {
    if (st.blink) p.line(() => { p.M(sx * 0.17 - 0.05 + lx, hy + 0.0); p.L(sx * 0.17 + 0.05 + lx, hy + 0.0); }, 1);
    else { ctx.save(); ctx.fillStyle = '#4a86c8'; ctx.strokeStyle = LINE; ctx.lineWidth = LW * S; ctx.beginPath(); p.ell(sx * 0.17 + lx, hy, 0.055, 0.07); ctx.stroke(); ctx.fill();
      ctx.fillStyle = LINE; ctx.beginPath(); p.ell(sx * 0.17 + lx, hy, 0.025, 0.04); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); p.ell(sx * 0.17 + lx - 0.015, hy + 0.025, 0.012, 0.012); ctx.fill(); ctx.restore(); }
    if (st.expr === 'sad') p.line(() => { p.M(sx * 0.1, hy + 0.12); p.L(sx * 0.25, hy + 0.08); }, 1.2, '#4c5560');
  }
  p.shape(() => p.ell(0, hy - 0.17, 0.08, 0.055), nose);
  if (st.expr === 'bark' || st.mouth) {
    p.shape(() => p.ell(0, hy - 0.29, 0.1, 0.07), '#5a2320');
    p.shape(() => p.ell(0, hy - 0.32, 0.06, 0.035), '#e07a7a');
  } else {
    p.line(() => { p.M(-0.1, hy - 0.26); p.Q(-0.05, hy - 0.3, 0, hy - 0.24); p.Q(0.05, hy - 0.3, 0.1, hy - 0.26); }, 0.9);
    if (st.expr === 'happy') p.shape(() => p.ell(0.03, hy - 0.33, 0.05, 0.06), '#e07a7a');
  }
  ctx.restore();
}

// ---------- Рятувальник (той самий манекен, інший костюм; §2.1) ----------
export function drawRescuer(ctx, st = {}, S = PX) {
  const p = makePen(ctx, S);
  const side = st.light === 'right' ? -1 : 1;
  const suit = '#e8a21e', d = '#2a3550';
  for (const sx of [-0.2, 0.2]) { p.shape(() => p.rrect(sx - 0.14, 0.12, 0.28, 0.82, 0.08), d); p.shape(() => p.rrect(sx - 0.17, 0, 0.36, 0.2, 0.09), '#222'); }
  p.shape(() => p.rrect(-0.42, 0.8, 0.84, 0.97, 0.25), suit, { shadeSide: side, span: [-0.42, 0.42] });
  p.shape(() => p.rrect(-0.42, 1.0, 0.84, 0.07, 0.01), '#dfe5ea');
  for (const sx of [-1, 1]) p.shape(() => p.rrect(sx * 0.36 - 0.1, 0.9, 0.21, 0.85, 0.1), suit);
  const hcy = 2.26;
  p.shape(() => p.rrect(-0.54, hcy - 0.5, 1.08, 1.0, 0.36), '#e3b18c', { shadeSide: side, span: [-0.54, 0.54] });
  p.shape(() => { p.M(-0.6, hcy + 0.1); p.Q(-0.58, hcy + 0.72, 0, hcy + 0.74); p.Q(0.58, hcy + 0.72, 0.6, hcy + 0.1); }, '#e6e9ee', { shadeSide: side, span: [-0.6, 0.6] });
  p.shape(() => p.ell(0, hcy + 0.36, 0.12, 0.09), '#fff7c8');
  // окуляри-маска на шоломі, вуса
  p.shape(() => p.rrect(-0.4, hcy + 0.12, 0.8, 0.14, 0.06), '#3a6ea5');
  for (const sx of [-1, 1]) { const ctx2 = p.ctx; ctx2.save(); ctx2.fillStyle = LINE; ctx2.beginPath(); p.ell(sx * 0.19, hcy - 0.07, 0.045, 0.065); ctx2.fill(); ctx2.restore(); }
  p.shape(() => { p.M(-0.2, hcy - 0.2); p.Q(0, hcy - 0.12, 0.2, hcy - 0.2); p.Q(0, hcy - 0.3, -0.2, hcy - 0.2); }, '#6b4a2e');
  p.line(() => { p.M(-0.08, hcy - 0.3); p.Q(0, hcy - 0.36, 0.08, hcy - 0.3); }, 1);
}
