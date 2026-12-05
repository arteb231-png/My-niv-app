// ================= HUD =================
const hud = document.getElementById('hud'); hud.width = W; hud.height = H; const hctx = hud.getContext('2d');
const pill = (x, y, w, h, fill = 'rgba(255,250,240,0.95)') => { hctx.fillStyle = fill; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(x, y, w, h, h / 2); hctx.fill(); hctx.stroke(); };
const txt = (s, x, y, px, col = '#2a1d17', al = 'center') => { hctx.fillStyle = col; hctx.font = FONT(Math.round(px)); hctx.textAlign = al; hctx.textBaseline = 'middle'; hctx.fillText(s, x, y); };
function star(x, y, r, col = '#f2c52a') { r = Math.max(0.5, r); hctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, rr = k % 2 ? r * 0.45 : r; hctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } hctx.closePath(); hctx.fillStyle = col; hctx.fill(); hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = r * 0.12; hctx.stroke(); }
const popIn = (t, t0, t1, d = 0.3) => backOut(seg(t, t0, t0 + d)) * (1 - smooth(seg(t, t1 - 0.2, t1)));
function icon(kind, x, y, r) {
  r = Math.max(0.5, r);
  const g = hctx; g.save(); g.translate(x, y); g.lineWidth = r * 0.1; g.strokeStyle = '#2a1d17';
  g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
  const q = r * 0.62;
  if (kind === 'palette') { g.fillStyle = '#e8c896'; g.beginPath(); g.ellipse(0, 0, q, q * 0.75, -0.3, 0, 7); g.fill(); g.stroke(); [['#e8357a', -0.4, -0.25], ['#2f8ab8', 0.05, -0.45], ['#f2c52a', 0.45, -0.1], ['#3ac0a0', 0.2, 0.35]].forEach(([c, a, b]) => { g.fillStyle = c; g.beginPath(); g.arc(a * q, b * q, q * 0.18, 0, 7); g.fill(); }); }
  if (kind === 'note') { g.fillStyle = '#8a5ad0'; g.font = FONT(Math.round(r * 1.3)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♫', 0, r * 0.05); }
  if (kind === 'shoe') { g.fillStyle = '#f4a0c4'; g.beginPath(); g.ellipse(0, q * 0.2, q * 0.85, q * 0.42, -0.2, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#e8357a'; g.beginPath(); g.moveTo(-q * 0.1, 0); g.quadraticCurveTo(-q * 0.2, -q * 0.9, q * 0.3, -q * 0.8); g.moveTo(q * 0.1, 0); g.quadraticCurveTo(q * 0.4, -q * 0.6, q * 0.6, -q * 0.9); g.stroke(); }
  if (kind === 'phones') { g.strokeStyle = '#2a1d17'; g.lineWidth = q * 0.18; g.beginPath(); g.arc(0, q * 0.1, q * 0.7, PI, 0); g.stroke(); g.fillStyle = '#e8357a'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(s * q * 0.7, q * 0.25, q * 0.22, q * 0.34, 0, 0, 7); g.fill(); g.lineWidth = r * 0.08; g.stroke(); }); }
  if (kind === 'bulb') { g.fillStyle = '#ffe066'; g.beginPath(); g.arc(0, -q * 0.15, q * 0.6, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#8a8e98'; g.fillRect(-q * 0.28, q * 0.4, q * 0.56, q * 0.35); g.strokeRect(-q * 0.28, q * 0.4, q * 0.56, q * 0.35); }
  if (kind === 'ball') { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, q * 0.85, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#f07a3a'; g.lineWidth = q * 0.12; g.beginPath(); g.arc(-q * 0.9, -q * 0.2, q * 1.0, -0.6, 0.7); g.moveTo(q * 0.85, q * 0.1); g.arc(q * 0.4, q * 0.95, q * 0.95, -1.1, -2.6, true); g.stroke(); }
  if (kind === 'mic') { g.fillStyle = '#8a5ad0'; g.beginPath(); g.arc(0, -q * 0.3, q * 0.42, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2a1d17'; g.fillRect(-q * 0.1, q * 0.1, q * 0.2, q * 0.7); }
  g.restore();
}
const IDEAS = [['palette', 0.2, 0.13, 'maliuie'], ['note', 0.8, 0.13, 'spivaie'], ['shoe', 0.12, 0.27, 'tantsiuie'], ['phones', 0.88, 0.27, 'spivaie'], ['bulb', 0.5, 0.08, 'vyhaduie']];
function flyer(t, t0, t1, col, ic, title, l1, l2, stampT, stamp) {
  if (t < t0 || t >= t1) return; const p = popIn(t, t0, t1);
  hctx.save(); hctx.translate(W / 2, H * 0.6); hctx.scale(p, p); hctx.rotate(-0.04);
  const w = W * 0.64, h = H * 0.2; hctx.fillStyle = '#fbf8f0'; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, H * 0.012); hctx.fill(); hctx.stroke();
  hctx.fillStyle = col; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h * 0.3, [H * 0.012, H * 0.012, 0, 0]); hctx.fill(); hctx.stroke();
  txt(title, 0, -h * 0.35, h * 0.15, '#fff'); icon(ic, -w * 0.32, h * 0.12, h * 0.17); txt(l1, w * 0.08, h * 0.03, h * 0.1, '#2a1d17'); txt(l2, w * 0.08, h * 0.25, h * 0.085, '#6a5a4a');
  if (t >= stampT) { const k = seg(t, stampT, stampT + 0.18), s = 2.2 - 1.2 * smooth(k); hctx.save(); hctx.translate(0, h * 0.05); hctx.rotate(-0.18); hctx.scale(s, s); hctx.globalAlpha = Math.min(1, k * 3) * 0.92; hctx.strokeStyle = '#d8302a'; hctx.lineWidth = H * 0.006; const sw = w * 0.82, sh = h * 0.34; hctx.beginPath(); hctx.roundRect(-sw / 2, -sh / 2, sw, sh, H * 0.01); hctx.stroke(); txt(stamp, 0, h * 0.01, h * 0.11, '#d8302a'); hctx.restore(); }
  hctx.restore();
}
function drawPanels(t) {
  // ідеї навколо голови
  if (t >= TM.sto - 0.1 && t < TM.uroky - 0.1) IDEAS.forEach(([k, x, y, on], i) => { const a = TM.sto - 0.1 + i * 0.12, p = popIn(t, a, TM.uroky - 0.1), hi = t >= TM[on] - 0.08 && t < TM[on] + 0.75 ? 1.35 : 1; if (t < a) return; icon(k, W * x + Math.sin(t * 2 + i) * W * 0.01, H * y + Math.cos(t * 1.7 + i) * H * 0.006, W * 0.075 * p * hi); });
  // чекліст справ
  if (t >= TM.uroky - 0.1 && t < TM.brata - 0.05) {
    const p = popIn(t, TM.uroky - 0.1, TM.brata - 0.05); hctx.save(); hctx.translate(W * 0.5, H * 0.15); hctx.scale(p, p); hctx.rotate(-0.02);
    const w = W * 0.6, h = H * 0.15; hctx.fillStyle = 'rgba(255,248,232,0.97)'; hctx.strokeStyle = '#8a5a32'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, H * 0.015); hctx.fill(); hctx.stroke();
    [['УРОКИ', TM.uroky], ['ПОСУД', TM.posud], ['КІМНАТА', TM.kimnata]].forEach(([s, a], i) => { const y = -h * 0.3 + i * h * 0.3; txt(s, -w * 0.38, y, h * 0.17, t >= a ? '#2a1d17' : '#b8a890', 'left'); const box = h * 0.2; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.003; hctx.strokeRect(w * 0.26, y - box / 2, box, box); if (t >= a + 0.5) { const k = smooth(seg(t, a + 0.5, a + 0.7)); hctx.strokeStyle = '#3a9a4a'; hctx.lineWidth = H * 0.007; hctx.beginPath(); hctx.moveTo(w * 0.26 + box * 0.15, y); hctx.lineTo(w * 0.26 + box * 0.15 + box * 0.3 * Math.min(1, k * 2), y + box * 0.3 * Math.min(1, k * 2)); if (k > 0.5) hctx.lineTo(w * 0.26 + box * 0.45 + box * 0.6 * (k - 0.5) * 2, y + box * 0.3 - box * 0.75 * (k - 0.5) * 2); hctx.stroke(); } });
    hctx.restore();
  }
  // «помітили: 0»
  if (t >= TM.nikhto && t < TM.brata - 0.05) { const p = popIn(t, TM.nikhto, TM.brata - 0.05); hctx.save(); hctx.translate(W * 0.5, H * 0.27); hctx.scale(p, p); const w = W * 0.46, h = H * 0.05; pill(-w / 2, -h / 2, w, h); txt('ПОМІТИЛИ: 0', 0, h * 0.04, h * 0.48, '#d8302a'); hctx.restore(); }
  // «БРАВО!» братові
  if (t >= TM.aploduiut - 0.05 && t < TM.znaishla - 0.1) { const p = popIn(t, TM.aploduiut - 0.05, TM.znaishla - 0.1); hctx.save(); hctx.translate(W * 0.5, H * 0.14); hctx.scale(p, p); hctx.rotate(Math.sin(t * 9) * 0.04); txt('БРАВО!', 0, 0, H * 0.065, '#f2c52a'); hctx.lineWidth = H * 0.004; hctx.strokeStyle = '#2a1d17'; hctx.strokeText('БРАВО!', 0, 0); for (let k = 0; k < 4; k++) star(-W * 0.3 + k * W * 0.2, H * 0.05 + Math.sin(t * 5 + k) * H * 0.008, H * 0.015); hctx.restore(); }
  // флаєри з печаткою
  flyer(t, TM.znaishla - 0.05, TM.studiia - 0.15, '#f07a3a', 'ball', 'ВОЛЕЙБОЛ', 'ПОЧАТОК 19:30', 'інший кінець міста', TM.daleko, 'ДАЛЕКО І ПІЗНО');
  flyer(t, TM.studiia - 0.1, TM.mohla - 0.1, '#8a5ad0', 'mic', 'СТУДІЯ ВОКАЛУ', 'ПОЧАТОК 20:00', 'дві пересадки', TM.daleko2, 'ТЕЖ ДАЛЕКО');
  // «ТУТ»
  if (t >= TM.tut - 0.1 && t < TM.hrebinets - 0.08) { const p = popIn(t, TM.tut - 0.1, TM.hrebinets - 0.08); hctx.save(); hctx.translate(W * 0.5, H * 0.15); hctx.scale(p, p); hctx.fillStyle = '#e8357a'; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.005; const r = H * 0.045; hctx.beginPath(); hctx.arc(0, -r * 0.3, r, PI * 0.8, PI * 0.2); hctx.lineTo(0, r * 1.6); hctx.closePath(); hctx.fill(); hctx.stroke(); txt('ТУТ', 0, -r * 0.25, r * 0.62, '#fff'); hctx.restore(); }
  // «СУБОТА»
  if (t >= TM.subotu - 0.1 && t < TM.kontsert - 0.3) { const p = popIn(t, TM.subotu - 0.1, TM.kontsert - 0.3); hctx.save(); hctx.translate(W * 0.5, H * 0.12); hctx.scale(p, p); const w = W * 0.4, h = H * 0.05; pill(-w / 2, -h / 2, w, h, '#f2c52a'); txt('СУБОТА', 0, h * 0.04, h * 0.5); hctx.restore(); }
  // фінальний титр
  if (t >= TM.hasny - 0.3) {
    const p = backOut(seg(t, TM.hasny - 0.3, TM.hasny + 0.1)); hctx.save(); hctx.translate(W / 2, H * 0.13); hctx.scale(p, p); hctx.rotate(Math.sin(t * 2.5) * 0.015);
    const w = W * 0.84, h = H * 0.15; hctx.fillStyle = '#8a5ad0'; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.005; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, H * 0.03); hctx.fill(); hctx.stroke();
    txt('НЕ ГАСНИ.', 0, -h * 0.22, h * 0.24, '#fff4d0');
    if (t >= TM.svity - 0.1) { const q = backOut(seg(t, TM.svity - 0.1, TM.svity + 0.25)); hctx.save(); hctx.translate(0, h * 0.18); hctx.scale(q, q); txt('СВІТИ ЩЕ ЯСКРАВІШЕ!', 0, 0, h * 0.2, '#ffe066'); hctx.restore(); }
    for (let k = 0; k < 6; k++) star(-w / 2 + (k + 0.5) * w / 6, -h / 2 - H * 0.004, H * 0.012 * (1 + 0.35 * Math.sin(t * 5 + k)));
    hctx.restore();
  }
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
const revShot = (t) => (t >= TM.pryviv - 0.1 && t < TM.zaspivala - 0.1) || (t >= TM.vpershe - 0.05 && t < TM.ya - 0.08);
function render() {
  const t = tl.time();
  const f = V(CAM.fx, CAM.fy, CAM.fz);
  const breathe = Math.sin(t * 1.1) * 0.015, yaw = THREE.MathUtils.degToRad(CAM.yaw + Math.sin(t * 0.7) * 1.0);
  const cp = V(f.x + Math.sin(yaw) * CAM.dist * (1 + breathe), f.y + CAM.h, f.z + Math.cos(yaw) * CAM.dist * (1 + breathe));
  cp.y = Math.max(cp.y, EYE * 0.7);
  camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(f.x, Math.min(f.y, cp.y + 0.3), f.z);
  camera.rotateZ(THREE.MathUtils.degToRad(CAM.roll + Math.sin(t * 0.9) * 0.5));
  camFill.position.set(cp.x, cp.y + 0.6, cp.z);
  // --- світло: день / смуток / ніч / сцена
  const night = t >= NIGHT0 && t < NIGHT1 ? 1 : 0, show = (t >= NIGHT1 && t < TM.subotu - 0.1) || t >= TM.zaspivala - 0.1 ? 1 : 0;
  const sad = (t >= TM.nikhto && t < TM.znaishla - 0.1) || (t >= TM.mohla - 0.1 && t < TM.ale2 - 0.05) ? 1 : 0;
  key.position.copy(f).add(V(-4, 6, 5)); key.target.position.copy(f);
  key.intensity = night ? 0.5 : show ? 0.75 : 1.2 - 0.25 * sad; key.color.set(night ? 0xb8c4ff : 0xfff0d8);
  hemi.intensity = night ? 0.6 : show ? 0.75 : 1.1 - 0.2 * sad; hemi.color.set(night ? 0xc8d0ff : 0xfff4e8);
  camFill.intensity = 1.5; camFill.color.set(0xffd8b0);
  floorLampL.intensity = night ? 4.5 : 2.5; hallLight.intensity = 0.4;
  grade.uniforms.night.value = night ? 0.7 : show ? 0.35 : 0.1 + 0.25 * sad; grade.uniforms.dim.value = sad * 0.12 + night * 0.15;
  grade.uniforms.rw.value = 0; grade.uniforms.seed.value = 0;
  clockHome(night ? 23.5 + t / 60 : t >= TM.subotu - 0.1 ? 17 + t / 60 : 18 + t / 60);
  // --- сцена
  const so = stageOn(t); stageG.visible = so;
  stageBulbs.forEach((m, k) => { m.material.emissiveIntensity = 0.8 + 1.4 * (0.5 + 0.5 * Math.sin(t * 3 + k * 1.3)); });
  const pp = backOut(seg(t, TM.kontsert - 0.3, TM.kontsert + 0.1)); poster.scale.setScalar(Math.max(0.01, pp));
  spot.intensity = show ? 9 : 0;
  // --- Ліна
  const ls = LI.at(t), lp = liPos(t); if (show) spot.target.position.copy(lp).setY(1.0);
  applyCard(li, ls, lp, cp, { visible: !revShot(t), texName: liTex(t) });
  // --- батьки й брат
  const stageFront = (t >= TM.zaspivala - 0.1 && t < TM.vpershe - 0.05) || (t >= TM.ya - 0.08 && t < TM.yakshcho2 - 0.08);
  const ms = MO.at(t), ds = DA.at(t), bs = BR.at(t), pv = parentsOn(t) && !stageFront, ph = phoneIn(t);
  applyCard(mom, ms, momPos(t), cp, { visible: pv, texName: ph ? 'momPhone' : 'wife' });
  applyCard(dad, ds, dadPos(t), cp, { visible: pv, texName: ph ? 'dadPhone' : 'shopperHome' });
  applyCard(bro, bs, broPos(t), cp, { visible: broOn(t) && !stageFront });
  const aud = t >= TM.pershym - 0.1 && t < TM.yakshcho2 - 0.08; audChairs.forEach((c) => (c.visible = aud)); ptbl.visible = aud;
  // телефони лягають на стіл
  phones.forEach((g, i) => { g.visible = t >= TM.telefony && aud; if (!g.visible) return; const from = cardPoint(i ? dad : mom, 0.4, 1.3, 0.1), to = V(PTBL.x - 0.1 + i * 0.2, 0.522, PTBL.z), e = smooth(seg(t, TM.telefony + i * 0.15, TM.telefony + 0.5 + i * 0.15)); g.position.lerpVectors(from, to, e); g.position.y += Math.sin(e * PI) * 0.15; g.rotation.set(-PI / 2 * e, i * 0.4, 0); });
  // кубики: другий стає на перший
  const b0 = V(BLK.x, 0.065, BLK.z), b1 = V(BLK.x + 0.22, 0.065, BLK.z + 0.06), e = smooth(seg(t, TM.kubyk2 - 0.25, TM.kubyk2 + 0.15));
  blocks[0].position.copy(b0); blocks[1].position.lerpVectors(b1, V(BLK.x, 0.195, BLK.z), e); blocks[1].position.y += Math.sin(e * PI) * 0.12; blocks[1].rotation.y = (1 - e) * 0.6;
  blocks.forEach((b) => (b.visible = t < TM.mohla - 0.1));
  // ноти, іскри, конфеті
  const singing = (t >= TM.spivaie - 0.08 && t < TM.tantsiuie - 0.08) || (t >= TM.hrebinets - 0.08 && t < NIGHT0) || (t >= TM.zaspivala - 0.1 && t < TM.ya - 0.08 && !revShot(t));
  const nc = cardPoint(li, 0.3, 2.4, 0.15);
  notes.forEach((s) => { const d = s.userData, u = (t * 0.5 + d.ph) % 1; s.visible = singing; if (!singing) return; s.position.set(nc.x + d.x + Math.sin(t * 2 + d.ph * 7) * 0.08, nc.y + u * 0.6, nc.z); s.scale.setScalar(0.1 * Math.sin(u * PI) + 0.02); s.material.opacity = Math.sin(u * PI); });
  const sparkOn = (t >= TM.holovi - 0.1 && t < TM.uroky - 0.1) || (t >= TM.ale2 - 0.05 && t < TM.hrebinets - 0.08) || t >= TM.yakshcho2 - 0.08;
  twinkleAround(cardPoint(li, 0, 1.7, 0.1), sparkOn, t, 1.1, 0.07);
  if (t >= TM.aploduiut - 0.05 && t < TM.znaishla) confBurst(V(BLK.x, 0.3, BLK.z), t, TM.aploduiut - 0.05);
  else if (t >= TM.yakshcho2 - 0.08) confBurst(V(STG.x, 1.6, STG.z + 0.3), t, TM.yakshcho2 - 0.08 + Math.floor((t - TM.yakshcho2 + 0.08) / 2.2) * 2.2);
  else confetti.forEach((s) => (s.visible = false));
  dustHome(t);
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.6 ? 0.0011 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
