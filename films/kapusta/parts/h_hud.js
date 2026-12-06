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
function frost(t) {
  const k = t >= TM.zamerzla - 0.05 && t < TM.val2 - 0.1 ? Math.min(1, seg(t, TM.zamerzla - 0.05, TM.zamerzla + 0.4)) * (1 - seg(t, TM.val2 - 0.4, TM.val2 - 0.1)) : 0;
  if (k <= 0) return; const g = hctx; g.save();
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); gr.addColorStop(0, 'rgba(200,235,255,0)'); gr.addColorStop(1, `rgba(220,242,255,${0.75 * k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = `rgba(255,255,255,${0.8 * k})`; g.lineWidth = H * 0.003;
  for (let i = 0; i < 14; i++) { const cx = i % 2 ? W * (i / 14) : (i % 4 < 2 ? 0 : W), cy = i % 2 ? (i % 3 ? 0 : H) : H * (i / 14); const L = H * 0.08 * k; for (let j = 0; j < 3; j++) { const a = i * 1.3 + j * 0.7; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); g.stroke(); } }
  g.restore();
}
function countdown(t) {
  if (!(t >= TM.try - 0.1 && t < TM.porozh + 0.9)) return;
  const n = t < TM.try + 0.45 ? '3' : t < TM.sekundy + 0.4 ? '2' : t < TM.porozh ? '1' : '0';
  const t0 = n === '3' ? TM.try - 0.1 : n === '2' ? TM.try + 0.45 : n === '1' ? TM.sekundy + 0.4 : TM.porozh;
  const p = backOut(seg(t, t0, t0 + 0.25)); hctx.save(); hctx.translate(W * 0.8, H * 0.14); hctx.scale(p, p);
  hctx.fillStyle = n === '0' ? '#c8302a' : '#fff'; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.005; hctx.beginPath(); hctx.arc(0, 0, H * 0.055, 0, 7); hctx.fill(); hctx.stroke();
  txt(n === '0' ? '0!' : n, 0, H * 0.004, H * 0.05, n === '0' ? '#fff' : '#2a1d17'); hctx.restore();
  txt('СЕКУНДИ', W * 0.8, H * 0.215, H * 0.02, '#fff');
}
function drawPanels(t) {
  frost(t);
  tag(t, TM.val - 0.05, TM.druh - 0.65, W / 2, H * 0.1, 'ВАЛЄРЧІК · БОЛОТЯНИЙ КУХАР', '#3a6a2a', '#e8f4b8');
  tag(t, TM.kapust, TM.druh - 0.65, W * 0.32, H * 0.165, 'ФІРМОВА КАПУСТОЧКА', '#fff', '#3a6a2a', -0.05);
  tag(t, TM.druh, TM.petr1 - 0.1, W / 2, H * 0.1, 'ЩУР-КУХАР ТЬОП', '#c8302a', '#fff');
  tag(t, TM.myst - 0.05, TM.petr1 - 0.1, W * 0.6, H * 0.165, 'КАПУСТА = МИСТЕЦТВО', '#fff', '#2a1d17', 0.05);
  tag(t, TM.petr1, TM.pershym - 0.1, W * 0.3, H * 0.12, 'ПЕТРИКУ-У-У!', '#f08a3a', '#fff', -0.08);
  tag(t, TM.snizh1, TM.pershym - 0.1, W * 0.7, H * 0.19, 'СНІЖАНО-О-О!', '#c8b8f0', '#2a1d17', 0.08);
  tag(t, TM.prymchav, TM.podyv, W / 2, H * 0.12, 'КРОЛИК ПЕТРИК', '#f08a3a', '#fff');
  countdown(t);
  tag(t, TM.porozh, TM.petr2 - 0.1, W * 0.35, H * 0.14, 'КАСТРУЛЯ: ПОРОЖНЯ', '#fff', '#c8302a', -0.05);
  tag(t, TM.posolyv - 0.05, TM.lyshe - 0.1, W / 2, H * 0.12, 'СІЛЬ: 0 ГРАМ', '#fff', '#c8302a', 0.04);
  if (t >= TM.hyknuv && t < TM.bulo + 1.4) { const p = popIn(t, TM.hyknuv, TM.bulo + 1.4); hctx.save(); hctx.translate(W * 0.62, H * 0.3); hctx.scale(p, p); hctx.rotate(0.12); txt('ГИК!', 0, 0, H * 0.06, '#f08a3a'); hctx.restore(); }
  tag(t, TM.novu - 0.05, TM.pryishla - 0.1, W / 2, H * 0.12, 'КАСТРУЛЯ №2', '#3a6a2a', '#e8f4b8');
  tag(t, TM.snizh2 - 0.05, TM.dopomozhu - 0.1, W / 2, H * 0.12, 'СНІЖАНА · СНІГОВА ПРИНЦЕСА', '#6a5ab8', '#fff');
  tag(t, TM.zamerzla, TM.navit - 0.05, W / 2, H * 0.14, '−30°C', '#bfe6ff', '#2a4a8a');
  tag(t, TM.navit, TM.val2 - 0.1, W * 0.4, H * 0.14, 'ТЬОП: ТРОХИ ЗАМЕРЗ', '#bfe6ff', '#2a4a8a', -0.05);
  panel(t, TM.druzi - 0.05, FIN, H * 0.16, W * 0.82, H * 0.13, (w, h) => { txt('НОВА СТРАВА:', 0, -h * 0.22, h * 0.17, '#6a5a4a'); const q = backOut(seg(t, TM.kapustiane - 0.05, TM.kapustiane + 0.3)); hctx.save(); hctx.translate(0, h * 0.14); hctx.scale(q, q); txt('КАПУСТЯНЕ МОРОЗИВО', 0, 0, h * 0.23, '#3a8a4a'); hctx.restore(); for (let k = 0; k < 2; k++) star((k ? 1 : -1) * w * 0.44, -h * 0.25, h * 0.11 * (1 + 0.2 * Math.sin(t * 6 + k))); }, -0.015, 'rgba(240,250,255,0.97)');
  tag(t, TM.dvi - 0.05, TM.zapysav - 0.1, W * 0.72, H * 0.14, 'ПОРЦІЙ: 2', '#f08a3a', '#fff', 0.06);
  panel(t, TM.zapysav - 0.1, TM.snizh3 - 0.1, H * 0.15, W * 0.7, H * 0.17, (w, h) => {
    txt('НОВИЙ РЕЦЕПТ', 0, -h * 0.34, h * 0.13, '#c8302a');
    ['1. ЗВАРИТИ КАПУСТУ', '2. ПОКЛИКАТИ СНІЖАНУ', '3. НЕ ПУСКАТИ ПЕТРИКА'].forEach((s, i) => { const a = TM.zapysav + i * 0.4; if (t >= a) txt(s, -w * 0.4, -h * 0.08 + i * h * 0.22, h * 0.11, '#2a1d17', 'left'); });
  });
  if (t >= TM.vybach - 0.1 && t < TM.bo - 0.1) { tag(t, TM.snizh3, TM.bo - 0.1, W / 2, H * 0.12, '«ВИБАЧ…»', '#fff', '#6a5ab8'); hctx.font = FONT(Math.round(H * 0.026)); const w = hctx.measureText('«ВИБАЧ…»').width; strike(W / 2 - w / 2 - H * 0.01, W / 2 + w / 2 + H * 0.01, H * 0.12, seg(t, TM.vybach + 0.2, TM.vybach + 0.5)); tag(t, TM.vybach + 0.5, TM.bo - 0.1, W / 2, H * 0.185, 'ЦЕ Ж ШЕДЕВР!', '#3a8a4a', '#fff', 0.04); }
  panel(t, TM.razom - 0.1, DUR + 1, H * 0.14, W * 0.8, H * 0.12, (w, h) => { txt('РАЗОМ + ПОМИЛКА', 0, -h * 0.2, h * 0.22, '#2a1d17'); txt('= ШЕДЕВР ★', 0, h * 0.22, h * 0.25, '#c8302a'); }, 0.01);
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
  const shake = (t >= TM.petr1 && t < TM.khodit + 1.2) || (t >= TM.try && t < TM.porozh) ? 0.012 : 0;
  cp.x += Math.sin(t * 47) * shake; cp.y += Math.cos(t * 53) * shake;
  camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(f.x, Math.min(f.y, cp.y + 0.3), f.z);
  camera.rotateZ(THREE.MathUtils.degToRad(CAM.roll + Math.sin(t * 0.9) * 0.5));
  camFill.position.set(cp.x, cp.y + 0.6, cp.z);
  // --- світло: теплий день / мороз
  const cold = t >= TM.torkn && t < TM.val2 - 0.1 ? smooth(seg(t, TM.torkn, TM.zamerzla + 0.3)) : 0;
  key.position.copy(f).add(V(-4, 6, 5)); key.target.position.copy(f);
  key.intensity = 1.25; key.color.set(0xfff0d8).lerp(new THREE.Color(0xc8e4ff), cold);
  hemi.intensity = 1.1; hemi.color.set(0xf4ffe8).lerp(new THREE.Color(0xd8ecff), cold);
  camFill.intensity = 1.5; camFill.color.set(0xffd8b0);
  floorLampL.intensity = 2.5; hallLight.intensity = 0.4;
  grade.uniforms.night.value = 0.08 + cold * 0.1; grade.uniforms.dim.value = 0;
  grade.uniforms.rw.value = 0; grade.uniforms.seed.value = 0;
  clockHome(12 + t / 60);
  // --- каструля: повна → порожня → нова → замерзла → морозиво
  const eaten = smooth(seg(t, TM.try - 0.1, TM.porozh)), refill = smooth(seg(t, TM.dovelos, TM.novu + 0.4));
  const lvl = t < TM.dovelos ? 1 - eaten : refill;
  soup.position.y = 0.02 + lvl * 0.2; soup.visible = lvl > 0.02;
  const fz = t >= TM.torkn + 0.2 ? smooth(seg(t, TM.torkn + 0.2, TM.zamerzla + 0.3)) : 0;
  iceShell.visible = fz > 0.01; iceShell.scale.set(1, Math.max(0.01, fz), 1); iceShell.position.y = 0.14 * fz;
  icicles.forEach((c, k) => { c.visible = fz > 0.3; c.scale.setScalar(Math.max(0.01, seg(fz, 0.3 + (k % 4) * 0.1, 1))); });
  soupMat.map = fz > 0.5 ? iceTex : cabTex; soupMat.color.set(fz > 0.5 ? 0xffffff : 0x9ac85a);
  const sc = t >= TM.moroz - 0.1 ? backOut(seg(t, TM.moroz - 0.1, TM.moroz + 0.3)) : 0;
  scoopG.visible = sc > 0.01; scoopG.scale.setScalar(Math.max(0.01, sc));
  bowls.forEach((b, k) => { const a = FIN + k * 0.25; b.visible = t >= a; b.scale.setScalar(Math.max(0.01, backOut(seg(t, a, a + 0.3)))); });
  steamOn(fz < 0.05 && lvl > 0.1, t, fz < 0.05 ? 1 - fz : 0);
  leavesOn(t >= TM.try - 0.1 && t < TM.porozh + 0.2, t, TM.try - 0.1);
  flakesOn(t >= TM.pryishla - 0.1 && t < TM.val2 - 0.1, t, V(POT.x - 0.3, POT.y - 0.6, POT.z), t >= TM.torkn && t < TM.val2 - 0.1 ? 1.4 : 0.7);
  if (t >= TM.prymchav - 0.1 && t < TM.prymchav + 0.6) puff(V(PETP.x, 0.6, PETP.z), t, TM.prymchav); else if (t >= TM.torkn && t < TM.torkn + 0.7) puff(V(POT.x, POT.y + 0.2, POT.z), t, TM.torkn, 0.7); else puffs.forEach((s) => (s.visible = false));
  // крижана брила навколо Тьопа
  const ic = t >= TM.navit - 0.05 && t < FIN ? smooth(seg(t, TM.navit - 0.05, TM.navit + 0.3)) * (1 - smooth(seg(t, FIN - 0.3, FIN))) : 0;
  ice.visible = ic > 0.01; ice.position.set(TP2.x, 0.675 * ic, TP2.z + 0.05); ice.scale.set(1, Math.max(0.01, ic), 1);
  // --- персонажі
  const vs = VA.at(t); applyCard(va, vs, vaPos(t), cp, { visible: true, texName: vaTex(t) });
  const ts = TP.at(t); applyCard(tp, ts, tpPos(t), cp, { visible: tpVis(t), texName: tpTex(t) });
  const eat = t >= TM.try - 0.1 && t < TM.porozh + 0.3;
  const ps = PE.at(t); applyCard(pe, eat ? { ...ps, lean: Math.sin(t * 22) * 0.12 } : ps, pePos(t), cp, { visible: peVis(t) });
  const ss = SN.at(t); applyCard(sn, ss, snPos(t), cp, { visible: snVis(t) });
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.2 ? 0.0012 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
