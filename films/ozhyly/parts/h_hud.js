// ================= HUD =================
const hud = document.getElementById('hud'); hud.width = W; hud.height = H; const hctx = hud.getContext('2d');
const pill = (x, y, w, h, fill = 'rgba(255,250,240,0.95)') => { hctx.fillStyle = fill; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(x, y, w, h, h / 2); hctx.fill(); hctx.stroke(); };
const txt = (s, x, y, px, col = '#2a1d17', al = 'center') => { hctx.fillStyle = col; hctx.font = FONT(Math.round(px)); hctx.textAlign = al; hctx.textBaseline = 'middle'; hctx.fillText(s, x, y); };
function star(x, y, r, col = '#f2c52a') { r = Math.max(0.5, r); hctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, rr = k % 2 ? r * 0.45 : r; hctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } hctx.closePath(); hctx.fillStyle = col; hctx.fill(); hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = r * 0.12; hctx.stroke(); }
const popIn = (t, t0, t1, d = 0.3) => backOut(seg(t, t0, t0 + d)) * (1 - smooth(seg(t, t1 - 0.2, t1)));

const tag = (t, t0, t1, x, y, s, col = 'rgba(255,250,240,0.96)', tc = '#2a1d17', rot = 0) => { if (t < t0 || t >= t1) return; const p = popIn(t, t0, t1); hctx.save(); hctx.translate(x, y); hctx.scale(p, p); hctx.rotate(rot); hctx.font = FONT(Math.round(H * 0.026)); const w = hctx.measureText(s).width + H * 0.04, h = H * 0.045; pill(-w / 2, -h / 2, w, h, col); txt(s, 0, h * 0.05, H * 0.026, tc); hctx.restore(); };
function panel(t, t0, t1, cy, w, h, draw, tilt = -0.015, bg = 'rgba(255,248,232,0.97)') {
  if (t < t0 || t >= t1) return; const p = popIn(t, t0, t1); hctx.save(); hctx.translate(W / 2, cy); hctx.scale(p, p); hctx.rotate(tilt);
  hctx.fillStyle = bg; hctx.strokeStyle = '#8a5a32'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, H * 0.015); hctx.fill(); hctx.stroke(); draw(w, h); hctx.restore();
}
function strike(x0, x1, y, k) { if (k <= 0) return; hctx.strokeStyle = '#d8302a'; hctx.lineWidth = H * 0.005; hctx.beginPath(); hctx.moveTo(x0, y); hctx.lineTo(x0 + (x1 - x0) * Math.min(1, k), y - H * 0.004); hctx.stroke(); }
function windowFrame(t) {
  if (!(t >= TM.viknom - 0.05 && t < TM.dorosli - 0.1)) return;
  const g = hctx, m = W * 0.06; g.save(); g.fillStyle = '#f4efe4'; g.strokeStyle = '#2a1d17'; g.lineWidth = H * 0.004;
  g.beginPath(); g.rect(0, 0, W, H); g.roundRect(m, H * 0.06, W - 2 * m, H * 0.66, H * 0.01); g.fill('evenodd');
  g.strokeRect(m, H * 0.06, W - 2 * m, H * 0.66);
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(m, H * 0.2); g.lineTo(m + W * 0.25, H * 0.06); g.lineTo(m + W * 0.33, H * 0.06); g.lineTo(m, H * 0.26); g.fill();
  g.fillStyle = '#c8b090'; g.fillRect(m * 0.5, H * 0.72, W - m, H * 0.025); g.strokeRect(m * 0.5, H * 0.72, W - m, H * 0.025); g.restore();
}
function drawPanels(t) {
  windowFrame(t);
  tag(t, TM.ozhyly - 0.1, TM.marko - 0.1, W / 2, H * 0.1, 'НІЧ · 03:00', '#2a2f6a', '#ffe8a0');
  tag(t, TM.okuliary - 0.05, TM.zranku - 0.1, W * 0.28, H * 0.14, 'ОКУЛЯРИ ✓', undefined, undefined, -0.05);
  tag(t, TM.bloknot - 0.05, TM.zranku - 0.1, W * 0.72, H * 0.2, 'БЛОКНОТ ✓', undefined, undefined, 0.05);
  tag(t, TM.sto - 0.05, TM.zranku - 0.1, W * 0.5, H * 0.27, 'ПИТАНЬ: 100', '#f2c52a');
  tag(t, TM.kozak - 0.1, TM.kakao - 0.08, W / 2, H * 0.12, 'ПРАПРАДІД · КОЗАК', '#c8302a', '#fff');
  tag(t, TM.kakao, TM.viknom - 0.05, W * 0.3, H * 0.14, 'ЦЕ МОЄ КАКАО!', '#fff', '#c8302a', -0.06);
  tag(t, TM.lytsar, TM.pecherna - 0.1, W / 2, H * 0.12, '☕ ЧЕРГА ПО КАВУ', '#6a3a1a', '#fff');
  tag(t, TM.pecherna, TM.rymlianyn - 0.1, W / 2, H * 0.12, 'ГОЙДАЛКА — ЦЕ ГЕНІАЛЬНО', '#3a8a4a', '#fff');
  tag(t, TM.rymlianyn, TM.dorosli - 0.1, W / 2, H * 0.12, 'ТАКСІ ДО КОЛІЗЕЮ!', '#f2c52a');
  // блокнот детектива
  panel(t, TM.distav - 0.05, TM.liudy2 - 0.05, H * 0.15, W * 0.74, H * 0.2, (w, h) => {
    txt('СПРАВА №1: ЧОМУ ВСІ ОЖИЛИ?', 0, -h * 0.36, h * 0.1, '#c8302a');
    const rows = [['1. МАГІЯ', TM.versiia1, TM.virit], ['2. НЕ ТА КНОПКА', TM.versiia2, TM.znaishly], [t >= TM.rodovid ? '3. РОДОВІД!' : '3. ???', TM.versiia3, 1e9]];
    rows.forEach(([s, a, x], i) => { if (t < a - 0.05) return; const y = -h * 0.12 + i * h * 0.22; const hi = i === 2 && t >= TM.rodovid; txt(s, -w * 0.4, y, h * 0.1, hi ? '#3a8a4a' : '#2a1d17', 'left'); if (t >= x) { hctx.font = FONT(Math.round(h * 0.1)); strike(-w * 0.41, -w * 0.41 + hctx.measureText(s).width + w * 0.02, y, seg(t, x, x + 0.25)); } if (hi) star(w * 0.35, y, h * 0.07); });
  });
  // родовід
  panel(t, TM.rodovid - 0.05, TM.liudy2 - 0.05, H * 0.58, W * 0.7, H * 0.22, (w, h) => {
    const lv = [[['Я', 0]], [['МАМА', -0.25], ['ТАТО', 0.25]], [['БАБА', -0.36], ['ДІД', -0.12], ['БАБА', 0.12], ['ДІД', 0.36]], [['КОЗАК', 0]]];
    lv.forEach((row, r) => row.forEach(([s, x]) => { const a = TM.rodovid + r * 0.6; if (t < a) return; const k = backOut(seg(t, a, a + 0.3)), X = x * w, Y = h * 0.36 - r * h * 0.25; if (r > 0) { hctx.strokeStyle = '#8a5a32'; hctx.lineWidth = H * 0.003; hctx.beginPath(); hctx.moveTo(X, Y + h * 0.06); hctx.lineTo(r === 3 ? 0 : (r === 1 ? 0 : (x < 0 ? -0.25 : 0.25) * w), Y + h * 0.19); hctx.stroke(); } hctx.save(); hctx.translate(X, Y); hctx.scale(k, k); const pw = Math.max(h * 0.32, s.length * h * 0.07), ph = h * 0.15; pill(-pw / 2, -ph / 2, pw, ph, r === 3 ? '#c8302a' : r === 0 ? '#e0a030' : '#fff'); txt(s, 0, ph * 0.05, ph * 0.5, r === 3 ? '#fff' : '#2a1d17'); hctx.restore(); }));
    if (t >= TM.khochu - 0.05) for (let k = 0; k < 5; k++) star(-w * 0.45 + k * w * 0.225, -h * 0.47, h * 0.05 * (1 + 0.3 * Math.sin(t * 6 + k)));
  });
  tag(t, TM.khochu - 0.05, TM.liudy2 - 0.05, W / 2, H * 0.4, '★ ХОЧУ З УСІМА ПОЗНАЙОМИТИСЯ ★', '#2a2f6a', '#ffe8a0');
  // цитата прапрадіда
  panel(t, TM.my - 0.1, TM.uvecheri - 0.05, H * 0.62, W * 0.8, H * 0.11, (w, h) => { txt('«МИ ЖИВІ,', 0, -h * 0.2, h * 0.27, '#2a1d17'); txt('ПОКИ НАС ПАМ\'ЯТАЮТЬ»', 0, h * 0.2, h * 0.24, '#c8302a'); }, 0.01);
  // справу розкрито
  panel(t, TM.spravu - 0.1, DUR + 1, H * 0.15, W * 0.78, H * 0.17, (w, h) => {
    txt('СПРАВА №1', 0, -h * 0.3, h * 0.14, '#6a5a4a');
    if (t >= TM.prychyna - 0.05) { const q = backOut(seg(t, TM.prychyna - 0.05, TM.prychyna + 0.25)); hctx.save(); hctx.scale(q, q); txt('ПРИЧИНА: ПАМ\'ЯТЬ ♥', 0, 0, h * 0.17, '#c8302a'); hctx.restore(); }
    if (t >= TM.rozkryto) { const k = seg(t, TM.rozkryto, TM.rozkryto + 0.18), sc = 2 - smooth(k); hctx.save(); hctx.translate(0, h * 0.3); hctx.rotate(-0.06); hctx.scale(sc, sc); hctx.globalAlpha = Math.min(1, k * 3); hctx.strokeStyle = '#3a8a4a'; hctx.lineWidth = H * 0.005; hctx.beginPath(); hctx.roundRect(-w * 0.32, -h * 0.13, w * 0.64, h * 0.26, H * 0.008); hctx.stroke(); txt('СПРАВУ РОЗКРИТО', 0, h * 0.01, h * 0.14, '#3a8a4a'); hctx.restore(); }
  });
}
function drawSubs(t) {
  hctx.clearRect(0, 0, W, H); drawPanels(t);
  let i = -1; for (let k = 0; k < SUBS.length; k++) if (SUBS[k][0] <= t) i = k;
  if (i >= 0 && t < VEND + 0.6) {
    const [t0, text, punch] = SUBS[i];
    const fs = Math.round(H * 0.033 * (punch && t - t0 < 6 / FPS ? 1.2 : 1));
    hctx.font = FONT(fs); hctx.textAlign = 'center'; hctx.textBaseline = 'alphabetic'; hctx.lineJoin = 'round';
    hctx.shadowColor = 'rgba(0,0,0,0.55)'; hctx.shadowBlur = fs * 0.25; hctx.shadowOffsetY = fs * 0.06;
    hctx.lineWidth = fs * 0.24; hctx.strokeStyle = '#000'; hctx.strokeText(text.toUpperCase(), W / 2, H * 0.8);
    hctx.shadowColor = 'transparent'; hctx.fillStyle = '#fff'; hctx.fillText(text.toUpperCase(), W / 2, H * 0.8);
  }
}

// ================= кадр =================
const EYE = 2.09 * HM;
function render() {
  const t = tl.time();
  const f = V(CAM.fx, CAM.fy, CAM.fz);
  const breathe = Math.sin(t * 1.1) * 0.015, yaw = THREE.MathUtils.degToRad(CAM.yaw + Math.sin(t * 0.7) * 1.0);
  const cp = V(f.x + Math.sin(yaw) * CAM.dist * (1 + breathe), f.y + CAM.h, f.z + Math.cos(yaw) * CAM.dist * (1 + breathe));
  cp.y = Math.max(cp.y, EYE * 0.6);
  camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(f.x, Math.min(f.y, cp.y + 0.3), f.z);
  camera.rotateZ(THREE.MathUtils.degToRad(CAM.roll + Math.sin(t * 0.9) * 0.5));
  camFill.position.set(cp.x, cp.y + 0.6, cp.z);
  // --- світло: ніч / день / золотий спогад / вечір
  const night = t < TM.marko - 0.1 ? 1 : 0, gold = t >= TM.liudy2 - 0.05 && t < TM.uvecheri - 0.05 ? 1 : 0, eve = t >= TM.uvecheri - 0.05 ? 1 : 0;
  key.position.copy(f).add(V(-4, 6, 5)); key.target.position.copy(f);
  key.intensity = night ? 0.55 : eve ? 0.8 : 1.2; key.color.set(night ? 0xb8c4ff : gold ? 0xffd890 : eve ? 0xffb880 : 0xfff0d8);
  hemi.intensity = night ? 0.6 : eve ? 0.8 : 1.1; hemi.color.set(night ? 0xc8d0ff : gold ? 0xffe8b0 : 0xfff4e8);
  camFill.intensity = 1.5; camFill.color.set(0xffd8b0);
  floorLampL.intensity = night || eve ? 4.5 : 2.5; hallLight.intensity = 0.4;
  grade.uniforms.night.value = night ? 0.7 : eve ? 0.35 : 0.1; grade.uniforms.dim.value = night * 0.1;
  grade.uniforms.rw.value = 0; grade.uniforms.seed.value = 0;
  clockHome(night ? 3 + t / 60 : eve ? 19 + t / 60 : 8 + t / 60);
  // --- персонажі
  const ap = (k) => backOut(seg(t, appearT[k], appearT[k] + 0.45));
  const gone = t >= TM.znykly ? 1 - smooth(seg(t, TM.znykly, TM.znykly + 0.4)) : 1;
  const grp = groupVis(t), gpos = t < TM.marko ? GN : GW, gm = (k) => (t < TM.marko ? Math.max(0.01, ap(k)) : Math.max(0.01, gone));
  const ms = MK.at(t); applyCard(mk, ms, mkPos(t), cp, { visible: mkVis(t), texName: mkTex(t) });
  const ks = KZ.at(t); applyCard(kz, ks, kzPos(t), cp, { visible: kzVis(t) && t >= (t < TM.marko ? appearT.kz : 0), mul: t < TM.marko || t >= TM.znykly ? gm('kz') : 1 });
  const sway = (st) => ({ ...st, lean: Math.sin(t * 3.2) * 0.35 });
  const kst = KN.at(t), cst = CV.at(t), rst = RM.at(t);
  applyCard(kn, kst, grp ? gpos.kn : SOLO, cp, { visible: (grp && t >= appearT.kn) || soloVis('kn', t), mul: grp ? gm('kn') : 1 });
  applyCard(cv, soloVis('cv', t) ? sway(cst) : cst, grp ? gpos.cv : SOLO, cp, { visible: (grp && t >= appearT.cv) || soloVis('cv', t), mul: grp ? gm('cv') : 1 });
  applyCard(rm, rst, grp ? gpos.rm : SOLO, cp, { visible: (grp && t >= appearT.rm) || soloVis('rm', t), mul: grp ? gm('rm') : 1 });
  // поява з іскрами
  const ks2 = Object.keys(appearT).find((k) => t >= appearT[k] && t < appearT[k] + 0.6);
  if (ks2 && t < TM.marko) puff(V(GN[ks2].x, 0.9, GN[ks2].z), t, appearT[ks2]); else if (t >= TM.znykly && t < TM.znykly + 0.7) puff(V(GW.kz.x, 0.9, GW.kz.z), t, TM.znykly, 0.7); else puffs.forEach((s) => (s.visible = false));
  // какао: є → випите; чашка на столі з вечора
  cup.visible = t >= TM.uvecheri - 0.05; cocoa.visible = false;
  // вогники пам'яті
  motesOn(night || gold || (t >= TM.khochu - 0.05 && t < TM.liudy2), t, gold ? 1.3 : 1);
  twinkleAround(cardPoint(mk, 0, 1.6, 0.1), (t >= TM.rodovid - 0.05 && t < TM.liudy2 - 0.05) || t >= TM.prychyna - 0.05, t, 1.0, 0.06);
  dustHome(t);
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.2 ? 0.0012 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
