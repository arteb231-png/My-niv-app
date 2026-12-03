
// ================= HUD =================
const hud = document.getElementById('hud'); hud.width = W; hud.height = H; const hctx = hud.getContext('2d');
// таймер «ПЛАН / ФАКТ»: план 0:20:00, факт — сім годин
const FACT = [[TM.dvadtsyat, 0], [TM.seriya, 1200], [TM.nastupna, 1260], [TM.druha, 1500], [TM.tretia, 2700], [TM.terpinnia, 3500], [TM.opivnochi, 3600], [TM.pershiy, 7200], [TM.znyk, 7500], [TM.sobakoyu + 0.5, 17000], [TM.chetvertiy, 18000], [TM.shostiy, 25200]];
const fmt = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return h + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0'); };
const pill = (x, y, w, h, fill = 'rgba(255,250,240,0.95)') => { hctx.fillStyle = fill; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(x, y, w, h, h / 2); hctx.fill(); hctx.stroke(); };
function drawTimer(t) {
  const t0 = TM.dvadtsyat - 0.05; if (t < t0 || t >= DUR - 1.9) return;
  const pop = backOut(seg(t, t0, t0 + 0.35)), fact = pw(FACT, t), over = fact > 1200;
  const cx = W / 2, cy = H * 0.075, w = W * 0.66, h = H * 0.06;
  hctx.save(); hctx.translate(cx, cy); hctx.scale(pop, pop); pill(-w / 2, -h / 2, w, h);
  const ix = -w / 2 + h * 0.55; hctx.beginPath(); hctx.arc(ix, 0, h * 0.3, 0, 7); hctx.fillStyle = '#fff'; hctx.fill(); hctx.stroke(); hctx.fillStyle = '#2a1d17'; hctx.fillRect(ix - h * 0.06, -h * 0.44, h * 0.12, h * 0.1);
  const a = (fact / 3600) * PI * 2 - PI / 2; hctx.beginPath(); hctx.moveTo(ix, 0); hctx.lineTo(ix + Math.cos(a) * h * 0.22, Math.sin(a) * h * 0.22); hctx.strokeStyle = over ? '#d8302a' : '#2a1d17'; hctx.stroke();
  hctx.textBaseline = 'middle'; hctx.textAlign = 'left'; hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillText('ПЛАН', -w / 2 + h * 1.05, -h * 0.17); hctx.font = FONT(Math.round(h * 0.34)); hctx.fillText('0:20:00', -w / 2 + h * 1.05, h * 0.18);
  hctx.textAlign = 'right'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillStyle = over ? '#d8302a' : '#2a1d17'; hctx.fillText('ФАКТ', w / 2 - h * 0.4, -h * 0.17);
  const sh = t > TM.znyk && t < TM.chetvertiy ? Math.sin(t * 40) * h * 0.03 : 0; hctx.font = FONT(Math.round(h * 0.44)); hctx.fillText(fmt(fact), w / 2 - h * 0.4 + sh, h * 0.18);
  hctx.restore();
}
// лічильник серій: «СЕРІЯ N / 10»
function drawCounter(t) {
  if (t < TM.seriya - 0.05 || t >= TM.vrantsi - 0.1) return;
  const n = epAt(t), last = EPN.filter(([a]) => t >= a).pop()[0], bump = 1 + 0.3 * Math.sin(seg(t, last, last + 0.3) * PI), done = t >= TM.sezon;
  const h = H * 0.036, w = W * 0.36, cx = W / 2, cy = H * 0.135;
  hctx.save(); hctx.translate(cx, cy); hctx.scale(bump, bump); pill(-w / 2, -h / 2, w, h, done ? 'rgba(220,245,215,0.96)' : 'rgba(255,250,240,0.95)');
  hctx.fillStyle = done ? '#2f8a4a' : '#2a1d17'; hctx.font = FONT(Math.round(h * 0.46)); hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText(done ? 'СЕЗОН 1 ✓' : 'СЕРІЯ ' + n + ' / 10', 0, h * 0.04);
  hctx.restore();
}
// панель телевізора згори кадру
const PANEL = [[TM.seriya - 0.05, TM.vstyh - 0.08], [TM.znyk - 0.12, TM.chetvertiy - 0.05], [TM.spytav - 0.1, TM.yomu - 0.08], [TM.natysnuv - 0.1, TM.shostiy - 0.05], [TM.chekaye - 0.15, DUR - 1.9]];
function drawPanel(t) {
  const win = PANEL.find(([a, b]) => t >= a && t < b); if (!win) return;
  const p = backOut(seg(t, win[0], win[0] + 0.28)) * (1 - smooth(seg(t, win[1] - 0.15, win[1])));
  const w = W * 0.86, h = w * 400 / 640 + W * 0.04, cy = H * 0.19 + h / 2;
  hctx.save(); hctx.translate(W / 2, cy); hctx.scale(p, p); hctx.rotate((win[0] * 7 % 2 - 1) * 0.012);
  hctx.shadowColor = 'rgba(0,0,0,0.45)'; hctx.shadowBlur = W * 0.03; hctx.shadowOffsetY = W * 0.01;
  hctx.fillStyle = '#16161a'; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, W * 0.02); hctx.fill(); hctx.shadowColor = 'transparent';
  const iw = w - W * 0.04, ih = iw * 400 / 640; hctx.save(); hctx.beginPath(); hctx.roundRect(-iw / 2, -ih / 2, iw, ih, W * 0.01); hctx.clip(); hctx.drawImage(SC, -iw / 2, -ih / 2, iw, ih); hctx.restore();
  hctx.restore();
}
function drawPlaque(t) {
  if (t > 2.2) return; const p = backOut(seg(t, 0.1, 0.45)) * (1 - smooth(seg(t, 1.9, 2.2)));
  hctx.save(); hctx.translate(W / 2, H * 0.085); hctx.scale(p, p);
  const h = H * 0.05, w1 = W * 0.42, w2 = W * 0.3;
  pill(-w1 - W * 0.01, -h / 2, w1, h); pill(W * 0.01, -h / 2, w2, h, '#d8302a');
  hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.font = FONT(Math.round(h * 0.42)); hctx.fillStyle = '#2a1d17'; hctx.fillText('Я ТІЛЬКИ…', -w1 / 2 - W * 0.01, h * 0.04); hctx.fillStyle = '#fff'; hctx.fillText('СЕРІЯ 4', W * 0.01 + w2 / 2, h * 0.04);
  hctx.restore();
}
function drawTeaser(t) {
  const t0 = DUR - 1.85; if (t < t0) return; const a = smooth(seg(t, t0, t0 + 0.3)), p = backOut(seg(t, t0 + 0.1, t0 + 0.45));
  hctx.fillStyle = `rgba(16,12,10,${0.72 * a})`; hctx.fillRect(0, 0, W, H);
  hctx.save(); hctx.translate(W / 2, H * 0.42); hctx.scale(p, p); hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
  hctx.fillStyle = '#f2c52a'; hctx.font = FONT(Math.round(H * 0.026)); hctx.fillText('НАСТУПНОГО РАЗУ', 0, -H * 0.075);
  hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(H * 0.05)); hctx.fillText('Я ТІЛЬКИ…', 0, -H * 0.02);
  hctx.font = FONT(Math.round(H * 0.032)); hctx.fillText('…ПРИБЕРУ НА СТОЛІ', 0, H * 0.035);
  const h = H * 0.045, w = W * 0.32; pill(-w / 2, H * 0.085, w, h, '#d8302a'); hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(h * 0.45)); hctx.fillText('СЕРІЯ 5', 0, H * 0.085 + h / 2 + h * 0.03);
  hctx.restore();
}
function drawSubs(t) {
  hctx.clearRect(0, 0, W, H); drawPlaque(t); drawTimer(t); drawCounter(t); drawPanel(t);
  let i = -1; for (let k = 0; k < SUBS.length; k++) if (SUBS[k][0] <= t) i = k;
  if (i >= 0 && t < VEND + 1.2) {
    const [t0, text, punch] = SUBS[i];
    const fs = Math.round(H * 0.033 * (punch && t - t0 < 6 / FPS ? 1.2 : 1));
    hctx.font = FONT(fs); hctx.textAlign = 'center'; hctx.textBaseline = 'alphabetic'; hctx.lineJoin = 'round';
    hctx.shadowColor = 'rgba(0,0,0,0.55)'; hctx.shadowBlur = fs * 0.25; hctx.shadowOffsetY = fs * 0.06;
    hctx.lineWidth = fs * 0.24; hctx.strokeStyle = '#000'; hctx.strokeText(text.toUpperCase(), W / 2, H * 0.7);
    hctx.shadowColor = 'transparent'; hctx.fillStyle = '#fff'; hctx.fillText(text.toUpperCase(), W / 2, H * 0.7);
  }
  drawTeaser(t);
}

// ================= кадр =================
const EYE = 2.09 * HM;
const hourHome = (t) => pw([[0, 23.0], [TM.opivnochi - 0.1, 23.98], [TM.opivnochi + 0.3, 24.0], [TM.pershiy - 0.1, 24.98], [TM.pershiy + 0.3, 25.0], [TM.chetvertiy - 0.1, 27.97], [TM.chetvertiy + 0.3, 28.0], [TM.shostiy, 30.0], [DUR, 30.4]], t);
function render() {
  const t = tl.time();
  const f = V(CAM.fx, CAM.fy, CAM.fz);
  const breathe = Math.sin(t * 1.1) * 0.015, yaw = THREE.MathUtils.degToRad(CAM.yaw + Math.sin(t * 0.7) * 1.0);
  const cp = V(f.x + Math.sin(yaw) * CAM.dist * (1 + breathe), f.y + CAM.h, f.z + Math.cos(yaw) * CAM.dist * (1 + breathe));
  cp.y = Math.max(cp.y, EYE * 0.85);
  camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(f.x, Math.min(f.y, cp.y), f.z);
  camera.rotateZ(THREE.MathUtils.degToRad(CAM.roll + Math.sin(t * 0.9) * 0.5));
  camFill.position.set(cp.x, cp.y + 0.6, cp.z);
  // --- ніч → світанок
  const late = smooth(seg(t, TM.opivnochi, TM.chetvertiy)), day = smooth(seg(t, TM.shostiy - 0.2, TM.vrantsi));
  key.position.copy(f).add(day > 0.5 ? V(4, 5, -4) : V(-4, 6, 5)); key.target.position.copy(f);
  key.intensity = 0.7 - 0.25 * late + 1.2 * day; key.color.set(day > 0.5 ? 0xffd8a8 : 0xa8b8ff);
  hemi.intensity = 0.8 - 0.25 * late + 0.6 * day; hemi.color.set(day > 0.5 ? 0xfff0e0 : 0xc8c8ff);
  camFill.intensity = 1.6 - 0.4 * late + 0.1 * day; camFill.color.set(0xffd8b0);
  floorLampL.intensity = (5 - 1.5 * late) * (1 - 0.6 * day); hallLight.intensity = day > 0.5 ? 1.2 : 0.5;
  grade.uniforms.night.value = 1 - day; grade.uniforms.dim.value = late * 0.6 * (1 - day);
  dawn.material.opacity = day;
  // --- телевізор: екран, світло-мерехтіння
  drawTV(t);
  const fl = 0.75 + 0.25 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1), dark = t >= TM.vrantsi ? 0.5 : 1;
  tvLight.color.set(tvTint); tvLight.intensity = (2.4 + 1.2 * late) * fl * dark;
  clockHome(hourHome(t));
  // --- герой, дружина
  const hs = HE.at(t);
  applyCard(hero, hs, SIT, cp);
  applyCard(wife, WI.at(t), WIFE, cp, { visible: t >= TM.vrantsi - 0.15, clampY: 0.6 });
  // --- пульт у правій руці
  remote.visible = hs.r === 'hold' || hs.r === 'out';
  if (remote.visible) { const out = hs.r === 'out'; remote.position.copy(cardPoint(hero, out ? 0.74 : 0.42, out ? 1.0 : 0.82, 0.12)); remote.rotation.set(out ? -1.2 : -0.5, hero.grp.rotation.y, out ? -0.3 : 0.3); }
  // --- попкорн тане, чипси трясуться
  const left = Math.round(kernels.length * (1 - seg(t, TM.druha - 0.3, TM.popkorn + 0.1))); kernels.forEach((k, i) => { k.visible = i < Math.max(1, left); });
  chipsBag.rotation.z = t >= TM.chypsy && t < TM.terpinnia ? Math.sin(t * 30) * 0.15 : 0; chipsBag.position.y = 0.45 + (t >= TM.chypsy && t < TM.terpinnia ? 0.03 * Math.abs(Math.sin(t * 15)) : 0);
  // --- будильник
  const ring = t >= TM.budylnyk - 0.4 && t < TM.tezh; alarmScr.material.color.set(ring ? (Math.floor(t * 4) % 2 ? 0xffffff : 0xffd060) : 0x111111);
  alarmPhone.position.x = -1.62 + (ring ? Math.sin(t * 70) * 0.006 : 0);
  // --- їжак: дивиться в телевізор (тобто в камеру); на «їжак-терка» — і зовсім у кадр
  let pz = 0, py = 0.3; if (t >= TM.ne && t < TM.yizhak) { pz = -1; py = 0.4; }
  hogT.look(pz, py); hogT.hog.rotation.y = -PI / 2 + 0.25;
  hogT.hog.position.y = 0.45 + (t >= TM.bratom && t < TM.bratom + 0.3 ? 0.03 * Math.sin(seg(t, TM.bratom, TM.bratom + 0.3) * PI) : 0);
  thoughtHog.visible = t >= TM.dyvyvsia - 0.1 && t < TM.chekaye - 0.15; thoughtHog.position.copy(hogT.hog.position).add(V(0.15, 0.36, 0.06)); thoughtHog.scale.set(0.4, 0.27, 1).multiplyScalar(backOut(seg(t, TM.dyvyvsia - 0.1, TM.dyvyvsia + 0.2)));
  // --- пара над чашкою, пил
  dustHome(t);
  mugSteam.forEach((s, i) => { const u = (t * 0.35 + i / mugSteam.length) % 1; s.position.set(MUG.x + Math.sin(t * 1.3 + i * 2) * 0.03 * u, MUG.y + u * 0.35, MUG.z + Math.cos(t + i) * 0.02); s.scale.setScalar(0.05 + u * 0.12); s.material.opacity = 0.3 * (1 - u) * smooth(Math.min(1, u * 5)) * (1 - late * 0.9); });
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.2 ? 0.0012 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
