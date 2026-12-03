
// ================= мапа «ВИ ТУТ» =================
let mapKey = '';
const DOTS = [[60, 120], [220, 90], [150, 230], [80, 300], [240, 260], [190, 160], [110, 180], [250, 350], [40, 210], [170, 330], [120, 60], [230, 200]];
function drawMap(t) {
  const n = t < TM.vy - 0.05 ? 0 : 1 + Math.floor(DOTS.length * seg(t, TM.tut2 - 0.05, TM.movchyt));
  const k = n + '|' + (Math.floor(t * 3) % 2); if (k === mapKey) return; mapKey = k;
  const g = mapG; g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, 300, 420);
  const R = [[10, 20, 120, 80, '#e8b8a0', 'КОРИЦЯ'], [140, 20, 150, 60, '#f2c8c8', 'МОДА'], [10, 260, 90, 140, '#c8e0c8', 'КНИГИ'], [200, 290, 90, 110, '#d8c8f0', 'ВЗУТТЯ'], [190, 120, 100, 70, '#c8d8f0', 'ТЕХНО'], [10, 120, 70, 120, '#f2e0a8', 'ІГРАШКИ'], [110, 340, 80, 60, '#e0e0e0', 'WC']];
  g.font = FONT(13); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [x, y, w, h, c, s] of R) { g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeStyle = '#8a8270'; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.fillStyle = '#4a4232'; g.fillText(s, x + w / 2, y + h / 2); }
  g.strokeStyle = '#8ab8d8'; g.lineWidth = 6; g.beginPath(); g.arc(140, 220, 28, 0, 7); g.stroke();
  g.fillStyle = '#9a9a9a'; g.fillRect(120, 100, 18, 70);
  g.fillStyle = '#2f6ab8'; g.fillRect(0, 404, 300, 16); g.fillStyle = '#fff'; g.font = FONT(10); g.fillText('ПОВЕРХ 1 · ПОШТОМАТ — ПОВЕРХ 3', 150, 412);
  for (let i = 0; i < n; i++) {
    const [x, y] = i === 0 ? [140, 200] : DOTS[i - 1], blink = i === 0 && (Math.floor(t * 3) % 2);
    g.fillStyle = '#d8302a'; g.beginPath(); g.arc(x, y, blink ? 11 : 9, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#d8302a'; g.font = FONT(i === 0 ? 14 : 11); g.fillText('ВИ ТУТ', x, y - 18);
  }
  mapTex.needsUpdate = true;
}

// ================= HUD =================
const hud = document.getElementById('hud'); hud.width = W; hud.height = H; const hctx = hud.getContext('2d');
// таймер «ПЛАН / ФАКТ»: план 5:00, факт — три години
const FACT = [[TM.piat, 0], [TM.parkovka, 60], [TM.poshtomat, 300], [TM.eskal, 900], [TM.zapakh, 1800], [TM.rozprodazh, 2700], [TM.masazhne, 3600], [TM.sprobuvav, 3900], [TM.prokynuvsya, 6300], [TM.posylku2, 7500], [TM.a, 9000], [VEND, 10800]];
const fmt = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(ss).padStart(2, '0'); };
const pill = (x, y, w, h, fill = 'rgba(255,250,240,0.95)') => { hctx.fillStyle = fill; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(x, y, w, h, h / 2); hctx.fill(); hctx.stroke(); };
function drawTimer(t) {
  const t0 = TM.piat - 0.05; if (t < t0 || t >= DUR - 1.9) return;
  const pop = backOut(seg(t, t0, t0 + 0.35)), fact = pw(FACT, t), over = fact > 300;
  const cx = W / 2, cy = H * 0.075, w = W * 0.62, h = H * 0.06;
  hctx.save(); hctx.translate(cx, cy); hctx.scale(pop, pop); pill(-w / 2, -h / 2, w, h);
  const ix = -w / 2 + h * 0.55; hctx.beginPath(); hctx.arc(ix, 0, h * 0.3, 0, 7); hctx.fillStyle = '#fff'; hctx.fill(); hctx.stroke(); hctx.fillStyle = '#2a1d17'; hctx.fillRect(ix - h * 0.06, -h * 0.44, h * 0.12, h * 0.1);
  const a = (fact / 60) * PI * 2 - PI / 2; hctx.beginPath(); hctx.moveTo(ix, 0); hctx.lineTo(ix + Math.cos(a) * h * 0.22, Math.sin(a) * h * 0.22); hctx.strokeStyle = over ? '#d8302a' : '#2a1d17'; hctx.stroke();
  hctx.textBaseline = 'middle'; hctx.textAlign = 'left'; hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillText('ПЛАН', -w / 2 + h * 1.05, -h * 0.17); hctx.font = FONT(Math.round(h * 0.34)); hctx.fillText('5:00', -w / 2 + h * 1.05, h * 0.18);
  hctx.textAlign = 'right'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillStyle = over ? '#d8302a' : '#2a1d17'; hctx.fillText('ФАКТ', w / 2 - h * 0.4, -h * 0.17);
  const sh = t > TM.sorok - 0.1 && t < TM.prokynuvsya + 0.5 ? Math.sin(t * 40) * h * 0.03 : 0; hctx.font = FONT(Math.round(h * 0.44)); hctx.fillText(fmt(fact), w / 2 - h * 0.4 + sh, h * 0.18);
  hctx.restore();
}
// телефон: 2 % і дев'ять пропущених від дружини
function drawPhone(t) {
  const a0 = TM.telefon - 0.05, a1 = TM.posylku2 - 0.15; if (t < a0 || t >= a1) return;
  const p = backOut(seg(t, a0, a0 + 0.3)) * (1 - smooth(seg(t, a1 - 0.15, a1)));
  const w = W * 0.5, h = H * 0.33, cy = H * 0.165 + h / 2;
  hctx.save(); hctx.translate(W / 2, cy); hctx.scale(p, p); hctx.rotate(-0.025);
  hctx.shadowColor = 'rgba(0,0,0,0.45)'; hctx.shadowBlur = W * 0.03; hctx.shadowOffsetY = W * 0.01;
  hctx.fillStyle = '#1a1a1e'; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, W * 0.05); hctx.fill(); hctx.shadowColor = 'transparent';
  const iw = w - W * 0.03, ih = h - W * 0.03; hctx.fillStyle = '#f4f2f0'; hctx.beginPath(); hctx.roundRect(-iw / 2, -ih / 2, iw, ih, W * 0.04); hctx.fill();
  const top = -ih / 2, s = W / 720;
  // батарея
  const low = t >= TM.telefon + 0.6, bl = low && Math.floor(t * 4) % 2;
  hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(20 * s)); hctx.textAlign = 'left'; hctx.textBaseline = 'middle'; hctx.fillText('20:47', -iw / 2 + 22 * s, top + 26 * s);
  hctx.strokeStyle = low ? '#d8302a' : '#2a1d17'; hctx.lineWidth = 3 * s; hctx.strokeRect(iw / 2 - 70 * s, top + 16 * s, 40 * s, 20 * s); hctx.fillStyle = low ? '#d8302a' : '#2a1d17'; hctx.fillRect(iw / 2 - 29 * s, top + 22 * s, 4 * s, 8 * s); hctx.fillRect(iw / 2 - 67 * s, top + 19 * s, 3 * s, 14 * s);
  if (low) { hctx.save(); const bs = 1 + 0.6 * Math.sin(seg(t, TM.telefon + 0.6, TM.telefon + 0.95) * PI); hctx.translate(0, top + 92 * s); hctx.scale(bs, bs); hctx.fillStyle = bl ? '#d8302a' : '#a8201a'; hctx.font = FONT(Math.round(64 * s)); hctx.textAlign = 'center'; hctx.fillText('2%', 0, 0); hctx.restore(); }
  // пропущені
  if (t >= TM.druzhyna - 0.1) {
    const n = Math.max(1, Math.min(9, Math.round(1 + 8 * seg(t, TM.druzhyna, TM.devyat + 0.5))));
    hctx.fillStyle = '#ffffff'; hctx.strokeStyle = 'rgba(0,0,0,0.12)'; hctx.lineWidth = 2; hctx.beginPath(); hctx.roundRect(-iw / 2 + 16 * s, top + 150 * s, iw - 32 * s, 150 * s, 18 * s); hctx.fill(); hctx.stroke();
    hctx.fillStyle = '#d8302a'; hctx.beginPath(); hctx.arc(-iw / 2 + 62 * s, top + 196 * s, 24 * s, 0, 7); hctx.fill();
    hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(24 * s)); hctx.textAlign = 'center'; hctx.fillText('☎', -iw / 2 + 62 * s, top + 197 * s);
    hctx.textAlign = 'left'; hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(28 * s)); hctx.fillText('Дружина', -iw / 2 + 98 * s, top + 186 * s);
    hctx.fillStyle = '#d8302a'; hctx.font = FONT(Math.round(18 * s)); hctx.fillText('пропущені', -iw / 2 + 98 * s, top + 214 * s);
    const bump = 1 + 0.3 * Math.sin(((t - TM.druzhyna) * 8) % PI); hctx.save(); hctx.translate(0, top + 262 * s); hctx.scale(bump, bump); hctx.fillStyle = '#d8302a'; hctx.beginPath(); hctx.roundRect(-48 * s, -22 * s, 96 * s, 44 * s, 22 * s); hctx.fill(); hctx.fillStyle = '#fff'; hctx.textAlign = 'center'; hctx.font = FONT(Math.round(30 * s)); hctx.fillText('(' + n + ')', 0, 2 * s); hctx.restore();
  }
  hctx.restore();
}
function drawPlaque(t) {
  if (t > 2.2) return; const p = backOut(seg(t, 0.1, 0.45)) * (1 - smooth(seg(t, 1.9, 2.2)));
  hctx.save(); hctx.translate(W / 2, H * 0.085); hctx.scale(p, p);
  const h = H * 0.05, w1 = W * 0.42, w2 = W * 0.3;
  pill(-w1 - W * 0.01, -h / 2, w1, h); pill(W * 0.01, -h / 2, w2, h, '#d8302a');
  hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.font = FONT(Math.round(h * 0.42)); hctx.fillStyle = '#2a1d17'; hctx.fillText('Я ТІЛЬКИ…', -w1 / 2 - W * 0.01, h * 0.04); hctx.fillStyle = '#fff'; hctx.fillText('СЕРІЯ 3', W * 0.01 + w2 / 2, h * 0.04);
  hctx.restore();
}
function drawTeaser(t) {
  const t0 = DUR - 1.85; if (t < t0) return; const a = smooth(seg(t, t0, t0 + 0.3)), p = backOut(seg(t, t0 + 0.1, t0 + 0.45));
  hctx.fillStyle = `rgba(16,12,10,${0.72 * a})`; hctx.fillRect(0, 0, W, H);
  hctx.save(); hctx.translate(W / 2, H * 0.42); hctx.scale(p, p); hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
  hctx.fillStyle = '#f2c52a'; hctx.font = FONT(Math.round(H * 0.026)); hctx.fillText('НАСТУПНОГО РАЗУ', 0, -H * 0.075);
  hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(H * 0.05)); hctx.fillText('Я ТІЛЬКИ…', 0, -H * 0.02);
  hctx.font = FONT(Math.round(H * 0.03)); hctx.fillText('…ПОДИВЛЮСЬ ОДНУ СЕРІЮ', 0, H * 0.035);
  const h = H * 0.045, w = W * 0.32; pill(-w / 2, H * 0.085, w, h, '#d8302a'); hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(h * 0.45)); hctx.fillText('СЕРІЯ 4', 0, H * 0.085 + h / 2 + h * 0.03);
  hctx.restore();
}
function drawSubs(t) {
  hctx.clearRect(0, 0, W, H); drawPlaque(t); drawTimer(t); drawPhone(t);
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
function render() {
  const t = tl.time();
  const hp = heroPos(t);
  const f = V(CAM.fx, CAM.fy, CAM.fz); if (CAM.follow > 0) f.lerp(V(hp.x, hp.y + 1.35, hp.z), CAM.follow);
  const breathe = Math.sin(t * 1.1) * 0.015, yaw = THREE.MathUtils.degToRad(CAM.yaw + Math.sin(t * 0.7) * 1.0);
  const cp = V(f.x + Math.sin(yaw) * CAM.dist * (1 + breathe), f.y + CAM.h, f.z + Math.cos(yaw) * CAM.dist * (1 + breathe));
  cp.y = Math.max(cp.y, EYE * 0.85);
  camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(f.x, Math.min(f.y, cp.y), f.z);
  camera.rotateZ(THREE.MathUtils.degToRad(CAM.roll + Math.sin(t * 0.9) * 0.5));
  camFill.position.set(cp.x, cp.y + 0.6, cp.z);
  const inPark = cp.x > 30, final = t >= TM.a - 0.1;
  // --- світло: парковка холодна й тьмяна, ТРЦ — світлий день
  key.position.copy(f).add(inPark ? V(2, 6, 3) : V(-3, 7, 4)); key.target.position.copy(f);
  key.intensity = inPark ? 0.9 : 1.9; key.color.set(inPark ? 0xd8ecff : 0xfff4e4);
  hemi.intensity = inPark ? 0.9 : 1.55; hemi.color.set(inPark ? 0xd0e4ff : 0xf4f0ff);
  camFill.intensity = inPark ? 1.5 : 1.0; camFill.color.set(inPark ? 0xe8f0ff : 0xfff0e0);
  grade.uniforms.night.value = inPark ? 0.6 : 0; grade.uniforms.dim.value = inPark ? 0.35 : 0;
  scene.background.set(inPark ? 0x1a1c20 : 0xe8e4dc);
  // --- парковка: машина заїжджає; на −3 — інші таблички і нема машини
  zoneMats.forEach((m) => { const tx = final ? ZONE3 : ZONE2; if (m.map !== tx) { m.map = tx; m.needsUpdate = true; } });
  heroCar.visible = !final; heroCar.rotation.y = PI;
  const drive = smooth(seg(t, 0.2, 2.0)); heroCar.position.z = 4.6 + (-2.6 - 4.6) * drive;
  // --- герой
  const hs = HE.at(t);
  applyCard(hero, walk(hs, heroWalking(t), t), hp, cp, { visible: t >= 2.25 });
  applyCard(promo, PR.at(t), PROMO, cp, { visible: !inPark, clampY: 0.7 });
  applyCard(barista, BA.at(t), BARISTA, cp, { visible: !inPark, clampY: 0.5 });
  queueEx.userData.face(cp);
  walkers.forEach(({ g, y, z, x0, x1, sp, ph }) => { const L = x1 - x0, u = ((t * sp / L + ph) % 1) * 2, x = x0 + L * (u < 1 ? u : 2 - u); g.position.set(x, y, z); g.userData.face(cp); });
  // --- мапа
  drawMap(t);
  // --- фонтан: вода, риба дивиться на героя, потім — «впізнає»
  for (let i = 0; i < waterPos.length / 3; i++) { const u = (t * 0.9 + i / 30) % 1, a = i * 2.39; waterPos[i * 3] = 0.3 * Math.cos(-0.5) + Math.cos(a) * 0.05 + u * 0.55 * Math.cos(-0.5 + Math.sin(a) * 0.3); waterPos[i * 3 + 1] = 1.3 + u * 0.5 - u * u * 1.2; waterPos[i * 3 + 2] = 0.6 + 0.3 * Math.sin(0.5) + u * 0.55 * Math.sin(0.5 + Math.sin(a) * 0.3); }
  waterPts.geometry.attributes.position.needsUpdate = true; waterPts.visible = !inPark;
  scene.updateMatrixWorld();
  const rec = smooth(seg(t, TM.vpiznaye - 0.1, TM.vpiznaye + 0.15)), tgt = t >= TM.fontan2 + 0.25 ? (t >= TM.vpiznaye - 0.1 ? cp : hp.clone().add(V(0, 1.3, 0))) : V(3, 1.2, 0);
  fishEyes.forEach(({ e, p, lid }) => { const d = e.worldToLocal(tgt.clone()).normalize(); p.position.copy(d.multiplyScalar(0.05)); lid.scale.set(1, 1 - 0.65 * rec, 1); e.scale.setScalar(1 + 0.18 * rec); });
  // --- запах кориці: хвилясті лінії від кав'ярні до носа героя
  const sm = seg(t, TM.zapakh - 0.3, TM.odna - 0.1), head = cardPoint(hero, 0.0, 2.1, 0.2);
  smells.forEach((s, i) => { const u = (t * 0.45 + i / smells.length) % 1; s.visible = !inPark && sm > 0 && sm < 1; const from = V(-4.8, 1.35, -3.0); s.position.copy(from.lerp(head, u)).add(V(0, Math.sin(u * 6 + i) * 0.12, 0)); s.scale.set(0.45, 0.22, 1); s.material.opacity = Math.sin(u * PI) * Math.min(1, sm * 8) * (1 - seg(sm, 0.9, 1)); });
  // --- сорочка в руці
  shirt.visible = t >= TM.sorochka - 0.1 && t < 37.15; if (shirt.visible) { shirt.position.copy(cardPoint(hero, 0.76, 1.48, 0.1)); shirt.rotation.y = hero.grp.rotation.y; shirt.rotation.z = Math.sin(t * 3) * 0.06; }
  // --- масажне крісло: вібрує; Z-Z-Z
  const zz = t >= TM.sprobuvav + 0.4 && t < TM.prokynuvsya; chairs[0].position.x = -0.5 + (t >= TM.sprobuvav && t < TM.prokynuvsya ? Math.sin(t * 60) * 0.004 : 0);
  zzz.forEach((s, i) => { const u = (t * 0.4 + i / zzz.length) % 1; s.visible = zz; s.position.copy(cardPoint(hero, 0.35, 1.7, 0.2)).add(V(u * 0.25, u * 0.6, 0)); s.scale.setScalar(0.08 + u * 0.12); s.material.opacity = Math.sin(u * PI); });
  // --- поштомат: дверцята відчиняються; коробка в руках; клапани; їжак
  lockerDoor.rotation.y = -1.7 * smooth(seg(t, TM.posylku2 - 0.05, TM.posylku2 + 0.4));
  const hasBox = t >= TM.zabrav - 0.1; parcel.visible = hasBox;
  if (hasBox) { parcel.position.copy(cardPoint(hero, 0.0, 1.05, 0.2)); parcel.rotation.y = hero.grp.rotation.y; }
  const op = smooth(seg(t, TM.useredyni + 0.1, TM.useredyni + 0.6)); flaps.forEach(([fl, s]) => { fl.rotation.x = s * 2.3 * op; });
  const pop = backOut(seg(t, TM.yizhakterka - 0.1, TM.yizhakterka + 0.25));
  hogT.hog.visible = t >= TM.yizhakterka - 0.1; hogT.hog.position.copy(parcel.position).add(V(0, 0.16 + 0.12 * pop, 0)); hogT.hog.scale.setScalar(0.85 * Math.max(0.01, pop));
  hogT.hog.rotation.y = hero.grp.rotation.y - PI / 2 + 0.5;
  hogT.look(t >= TM.yizhak - 0.1 ? 1 : (t >= TM.tsoho ? -1 : 0), t >= TM.yizhak - 0.1 ? 0.6 : 0.3);
  // --- думки: ніч, 03:07 → лапа їжака на «КУПИТИ»
  const th = cardPoint(hero, 0.6, 2.95, 0.25);
  thoughtNight.visible = t >= TM.zamovl + 0.1 && t < TM.tsoho - 0.05; thoughtNight.position.copy(th); thoughtNight.scale.set(0.62, 0.41, 1).multiplyScalar(backOut(seg(t, TM.zamovl + 0.1, TM.zamovl + 0.4)));
  thoughtHog.visible = t >= TM.pamyataye2 - 0.2 && t < TM.a - 0.1; thoughtHog.position.copy(hogT.hog.position).add(V(0.12, 0.32, 0.05)); thoughtHog.scale.set(0.36, 0.24, 1).multiplyScalar(backOut(seg(t, TM.pamyataye2 - 0.2, TM.pamyataye2 + 0.1)));
  dustMall(t);
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.0 ? 0.0012 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
