// ================= HUD =================
const hud = document.getElementById('hud'); hud.width = W; hud.height = H; const hctx = hud.getContext('2d');
// таймер «ПЛАН / ФАКТ»: план — п'ять хвилин, факт — десять годин (17:00 → 03:00)
const FACT = [[RW1, 0], [TM.prylazhe, 0], [TM.telefon, 60], [TM.odne, 300], [TM.tretie, 1500], [TM.padaie, 2400], [TM.zasynaie, 2700], [TM.prokynuvsia - 0.1, 9000], [TM.vechora, 9200], [TM.vecheriu, 9600], [TM.son, 10200], [TM.rakhuie - 0.1, 36000], [DUR, 36700]];
const factAt = (t) => t < RW0 ? 36000 + t * 4 : t < RW1 ? 36000 * (1 - smooth(seg(t, RW0 + 0.05, RW1 - 0.05))) : pw(FACT, t);
const fmt = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return h + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0'); };
const pill = (x, y, w, h, fill = 'rgba(255,250,240,0.95)') => { hctx.fillStyle = fill; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(x, y, w, h, h / 2); hctx.fill(); hctx.stroke(); };
function drawTimer(t) {
  if (t >= DUR - 1.9) return;
  const fact = factAt(t), over = fact > 300;
  const pulse = t < RW0 ? 1 + 0.06 * Math.max(0, Math.sin(t * 9)) : 1;
  const cx = W / 2, cy = H * 0.075, w = W * 0.66, h = H * 0.06;
  hctx.save(); hctx.translate(cx, cy); hctx.scale(pulse, pulse); pill(-w / 2, -h / 2, w, h);
  const ix = -w / 2 + h * 0.55; hctx.beginPath(); hctx.arc(ix, 0, h * 0.3, 0, 7); hctx.fillStyle = '#fff'; hctx.fill(); hctx.stroke(); hctx.fillStyle = '#2a1d17'; hctx.fillRect(ix - h * 0.06, -h * 0.44, h * 0.12, h * 0.1);
  const a = (fact / 3600) * PI * 2 - PI / 2; hctx.beginPath(); hctx.moveTo(ix, 0); hctx.lineTo(ix + Math.cos(a) * h * 0.22, Math.sin(a) * h * 0.22); hctx.strokeStyle = over ? '#d8302a' : '#2a1d17'; hctx.stroke();
  hctx.textBaseline = 'middle'; hctx.textAlign = 'left'; hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillText('ПЛАН', -w / 2 + h * 1.05, -h * 0.17); hctx.font = FONT(Math.round(h * 0.34)); hctx.fillText('0:05:00', -w / 2 + h * 1.05, h * 0.18);
  hctx.textAlign = 'right'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillStyle = over ? '#d8302a' : '#2a1d17'; hctx.fillText('ФАКТ', w / 2 - h * 0.4, -h * 0.17);
  const sh = (t < RW0 && Math.sin(t * 3) > 0.6) ? Math.sin(t * 40) * h * 0.04 : 0; hctx.font = FONT(Math.round(h * 0.44)); hctx.fillText(fmt(fact), w / 2 - h * 0.4 + sh, h * 0.18);
  hctx.restore();
}
// лічильник: відео в телефоні, потім вівці
function drawCounter(t) {
  let label = null, n = 0, bumpAt = -9, hot = false;
  if (t < RW0 + 0.1) { label = 'ОВЕЦЬ'; n = 1247 + Math.floor(t * 2.5); bumpAt = Math.floor(t * 2.5) / 2.5; }
  else if (t >= TM.odne - 0.05 && t < TM.zasynaie) { label = 'ВІДЕО'; const k = [TM.odne, TM.druhe, TM.tretie].filter((a) => t >= a - 0.05); n = k.length; bumpAt = k.length ? k[k.length - 1] - 0.05 : -9; if (t >= TM.tretie + 0.5) { n = 3 + Math.floor(seg(t, TM.tretie + 0.5, TM.padaie) * 44); bumpAt = -9; } hot = n > 3; }
  else if (t >= TM.rakhuie - 0.1 && t < TM.vivtsi - 0.05) { label = 'ОВЕЦЬ'; n = 1247 + Math.floor(Math.max(0, t - TM.ovets) * 5); }
  else if (t >= TM.vivtsi - 0.05 && t < DUR - 1.9) { label = 'ВІВЦІ НАРАХУВАЛИ ЛЮДЕЙ'; n = 1; bumpAt = TM.vivtsi - 0.05; hot = true; }
  if (!label) return;
  const h = H * 0.04, w = W * (label.length > 10 ? 0.74 : 0.4), cy = H * 0.14, bump = 1 + 0.3 * Math.sin(seg(t, bumpAt, bumpAt + 0.3) * PI);
  hctx.save(); hctx.translate(W / 2, cy); hctx.scale(bump, bump); pill(-w / 2, -h / 2, w, h, hot ? '#d8302a' : 'rgba(255,250,240,0.95)');
  hctx.fillStyle = hot ? '#fff' : '#2a1d17'; hctx.font = FONT(Math.round(h * 0.46)); hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText(label + ': ' + n.toLocaleString('uk-UA'), 0, h * 0.04); hctx.restore();
}
// панелі: збори на роботу, холодна вечеря
function card(t, t0, t1, cy, w, h, draw, tilt = -0.025) {
  if (t < t0 || t >= t1) return; const p = backOut(seg(t, t0, t0 + 0.3)) * (1 - smooth(seg(t, t1 - 0.2, t1)));
  hctx.save(); hctx.translate(W / 2, cy); hctx.scale(p, p); hctx.rotate(tilt);
  hctx.fillStyle = 'rgba(255,250,240,0.97)'; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, H * 0.02); hctx.fill(); hctx.stroke();
  draw(w, h); hctx.restore();
}
const txt = (s, x, y, px, col = '#2a1d17', al = 'center') => { hctx.fillStyle = col; hctx.font = FONT(Math.round(px)); hctx.textAlign = al; hctx.textBaseline = 'middle'; hctx.fillText(s, x, y); };
function drawPanels(t) {
  card(t, TM.prospav - 0.05, TM.vikno - 0.1, H * 0.56, W * 0.6, H * 0.2, (w, h) => {
    txt('ЗБОРИ НА РОБОТУ', 0, -h * 0.38, h * 0.085, '#d8302a');
    [['СОРОЧКА', TM.sorochka], ['ШКАРПЕТКИ', TM.shkarpetky], ['ЗУБНА ЩІТКА', TM.zubna], ['КЛЮЧІ', TM.kliuchi]].forEach(([s, a], i) => {
      const y = -h * 0.2 + i * h * 0.17, x0 = -w * 0.36; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = h * 0.012; hctx.strokeRect(x0, y - h * 0.05, h * 0.1, h * 0.1);
      if (t >= a) { const k = backOut(seg(t, a, a + 0.2)); hctx.save(); hctx.translate(x0 + h * 0.05, y); hctx.scale(k, k); hctx.strokeStyle = '#3a9a5a'; hctx.lineWidth = h * 0.03; hctx.lineCap = 'round'; hctx.beginPath(); hctx.moveTo(-h * 0.04, 0); hctx.lineTo(-h * 0.005, h * 0.04); hctx.lineTo(h * 0.06, -h * 0.06); hctx.stroke(); hctx.restore(); }
      txt(s, x0 + h * 0.16, y, h * 0.08, t >= a ? '#2a1d17' : '#9a8a7a', 'left');
    });
  });
  card(t, TM.vecheriu - 0.05, TM.rakhuie - 0.1, H * 0.52, W * 0.5, H * 0.075, (w, h) => { txt('ВЕЧЕРЯ: ❄ ХОЛОДНА', 0, h * 0.04, h * 0.34, '#2f6ab8'); }, 0.03);
}
// перемотка VHS: смуги, «◀◀», «3 ГОДИНИ ТОМУ»
function drawRewind(t) {
  if (t >= RW0 - 0.05 && t < RW1 + 0.12) {
    const k = smooth(seg(t, RW0 - 0.05, RW0 + 0.08)) * (1 - smooth(seg(t, RW1 - 0.02, RW1 + 0.12))), fr = Math.floor(t * FPS), r = rng(fr * 7 + 3);
    for (let i = 0; i < 9; i++) { const y = r() * H, hh = H * (0.004 + r() * 0.03); hctx.fillStyle = `rgba(255,255,255,${(0.08 + r() * 0.22) * k})`; hctx.fillRect(0, y, W, hh); }
    for (let i = 0; i < 260; i++) { hctx.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.5 * k})`; hctx.fillRect(r() * W, r() * H, 2 + r() * 6, 1.5); }
    const by = (fr * 37) % H; hctx.fillStyle = `rgba(20,20,30,${0.35 * k})`; hctx.fillRect(0, by, W, H * 0.06);
    hctx.save(); hctx.globalAlpha = k; hctx.font = FONT(Math.round(H * 0.04)); hctx.textAlign = 'left'; hctx.textBaseline = 'middle'; hctx.lineWidth = H * 0.006; hctx.strokeStyle = '#000';
    const blink = Math.floor(t * 6) % 2 === 0; if (blink) { hctx.strokeText('◀◀', W * 0.06, H * 0.17); hctx.fillStyle = '#fff'; hctx.fillText('◀◀', W * 0.06, H * 0.17); }
    hctx.restore();
  }
  if (t >= RW0 + 0.05 && t < TM.tilky + 0.1) {
    const p = backOut(seg(t, RW0 + 0.05, RW0 + 0.35)) * (1 - smooth(seg(t, TM.tilky - 0.2, TM.tilky + 0.1)));
    hctx.save(); hctx.translate(W / 2, H * 0.43); hctx.scale(p, p); hctx.rotate(-0.03);
    const w = W * 0.78, h = H * 0.085; pill(-w / 2, -h / 2, w, h, '#f2c52a');
    hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(h * 0.5)); hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText('10 ГОДИН ТОМУ', 0, h * 0.04);
    hctx.restore();
  }
}
function drawPlaque(t) {
  const t0 = RW1 + 0.15, t1 = TM.odne - 0.2; if (t < t0 || t > t1) return; const p = backOut(seg(t, t0, t0 + 0.35)) * (1 - smooth(seg(t, t1 - 0.3, t1)));
  hctx.save(); hctx.translate(W / 2, H * 0.145); hctx.scale(p, p);
  const h = H * 0.05, w1 = W * 0.42, w2 = W * 0.3;
  pill(-w1 - W * 0.01, -h / 2, w1, h); pill(W * 0.01, -h / 2, w2, h, '#d8302a');
  hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.font = FONT(Math.round(h * 0.42)); hctx.fillStyle = '#2a1d17'; hctx.fillText('Я ТІЛЬКИ…', -w1 / 2 - W * 0.01, h * 0.04); hctx.fillStyle = '#fff'; hctx.fillText('СЕРІЯ 8', W * 0.01 + w2 / 2, h * 0.04);
  hctx.restore();
}
function drawTeaser(t) {
  const t0 = DUR - 1.85; if (t < t0) return; const a = smooth(seg(t, t0, t0 + 0.3)), p = backOut(seg(t, t0 + 0.1, t0 + 0.45));
  hctx.fillStyle = `rgba(16,12,10,${0.72 * a})`; hctx.fillRect(0, 0, W, H);
  hctx.save(); hctx.translate(W / 2, H * 0.42); hctx.scale(p, p); hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
  hctx.fillStyle = '#f2c52a'; hctx.font = FONT(Math.round(H * 0.026)); hctx.fillText('НАСТУПНОГО РАЗУ', 0, -H * 0.085);
  hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(H * 0.05)); hctx.fillText('Я ТІЛЬКИ…', 0, -H * 0.03);
  hctx.font = FONT(Math.round(H * 0.032)); hctx.fillText('…ВІДПОВІМ НА ОДНЕ', 0, H * 0.035); hctx.fillText('ПОВІДОМЛЕННЯ', 0, H * 0.075);
  const h = H * 0.045, w = W * 0.32; pill(-w / 2, H * 0.12, w, h, '#d8302a'); hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(h * 0.45)); hctx.fillText('СЕРІЯ 9', 0, H * 0.12 + h / 2 + h * 0.03);
  hctx.restore();
}
function drawSubs(t) {
  hctx.clearRect(0, 0, W, H); drawTimer(t); drawPlaque(t); drawCounter(t); drawPanels(t); drawRewind(t);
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
const hourHome = (t) => 17 + factAt(t) / 3600;
const SHAKE = [[TM.prokynuvsia - 0.05, 0.3, 0.02], [TM.prospav, 0.3, 0.015]];
function render() {
  const t = tl.time();
  const f = V(CAM.fx, CAM.fy, CAM.fz);
  const breathe = Math.sin(t * 1.1) * 0.015, yaw = THREE.MathUtils.degToRad(CAM.yaw + Math.sin(t * 0.7) * 1.0);
  const cp = V(f.x + Math.sin(yaw) * CAM.dist * (1 + breathe), f.y + CAM.h, f.z + Math.cos(yaw) * CAM.dist * (1 + breathe));
  let shk = 0; for (const [a, d, k] of SHAKE) if (t >= a && t < a + d) shk = k * (1 - seg(t, a, a + d));
  if (shk) { cp.x += Math.sin(t * 71) * shk; cp.y += Math.sin(t * 53 + 1) * shk * 0.7; f.x += Math.sin(t * 61 + 2) * shk * 0.4; }
  cp.y = Math.max(cp.y, EYE * 0.85);
  camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(f.x, Math.min(f.y, cp.y), f.z);
  camera.rotateZ(THREE.MathUtils.degToRad(CAM.roll + Math.sin(t * 0.9) * 0.5 + (shk ? Math.sin(t * 43) * shk * 30 : 0)));
  camFill.position.set(cp.x, cp.y + 0.6, cp.z);
  // --- 17:00 (світло) → сон у темряві → ніч; після «проспав» світло вмикається
  const fact = factAt(t), dark = smooth(clamp((fact - 2400) / 6000, 0, 1)), lampOn = t >= TM.prospav - 0.08 && t < TM.rakhuie - 0.1 ? 1 : 0;
  const night = Math.max(dark * (1 - lampOn * 0.55), 0);
  key.position.copy(f).add(V(-4, 6, 5)); key.target.position.copy(f);
  key.intensity = 1.15 - 0.55 * night; key.color.set(night > 0.5 ? 0xb8c0ff : 0xffe8c8);
  hemi.intensity = 1.05 - 0.45 * night; hemi.color.set(night > 0.5 ? 0xc8d0ff : 0xfff0e0);
  camFill.intensity = 1.7 - 0.6 * night; camFill.color.set(night > 0.5 ? 0xb8c8ff : 0xffd8b0);
  floorLampL.intensity = 1 + 4.5 * lampOn + 1.5 * (1 - dark); hallLight.intensity = 0.5;
  grade.uniforms.night.value = 0.2 + 0.7 * night; grade.uniforms.dim.value = night * 0.38;
  const rwk = t >= RW0 - 0.05 && t < RW1 + 0.1 ? smooth(seg(t, RW0 - 0.05, RW0 + 0.1)) * (1 - smooth(seg(t, RW1 - 0.05, RW1 + 0.1))) : 0;
  grade.uniforms.rw.value = rwk; grade.uniforms.seed.value = Math.floor(t * FPS) % 97;
  clockHome(hourHome(t) % 12);
  // --- пара над вечерею (до сну)
  steam.forEach((s, i) => { const u = (t * 0.35 + i / 5) % 1; s.visible = t >= RW1 && t < TM.zasynaie; s.position.set(dinner.position.x + Math.sin(t * 1.3 + i * 2) * 0.03 * u, TOP + 0.08 + u * 0.3, dinner.position.z + Math.cos(t + i) * 0.02); s.scale.setScalar(0.05 + u * 0.12); s.material.opacity = 0.3 * (1 - u) * smooth(Math.min(1, u * 5)); });
  // --- герой (удома / у куртці)
  const hs = HE.at(t), hp = heroPos(t), hv = heroVis(t);
  applyCard(hero, hs, hp, cp, { visible: hv, clampY: hs.lean > 0.5 ? 0.12 : undefined });
  const os = HO.at(t); applyCard(heroOut, os, outPos(t), cp, { visible: !hv });
  const hc = hv ? hero : heroOut, hst = hv ? hs : os, sitting = hst.sit != null, hyHold = sitting ? 0.6 : 0.89, ry = hc.grp.rotation.y;
  const lying = hv && hs.lean > 0.8;
  // телефон: над обличчям, потім падає на нього
  const ph = hv && t >= TM.telefon - 0.1 && t < TM.zasynaie + 0.3;
  phone.visible = ph; phoneLight.intensity = 0;
  if (ph) { const fall = smooth(seg(t, TM.padaie, TM.padaie + 0.22)); phone.position.copy(cardPointL(hero, 0.62 - 0.42 * fall, 2.2, 0.12, hs.lean)); phone.rotation.set(-PI / 2 + 0.25 * (1 - fall), 0, PI / 2 + Math.sin(t * 2) * 0.05 * (1 - fall)); phoneLight.position.copy(phone.position).add(V(0, 0.15, 0.1)); phoneLight.intensity = 0.35 * (1 - 0.6 * fall); }
  const inHand = (o, on, hx, hy, dz, rx = 0, rz = 0) => { o.visible = on; if (on) { o.position.copy(cardPoint(hc, hx, hy, dz)); o.rotation.set(rx, ry, rz); } };
  inHand(brush, hv && t >= TM.zubna - 0.05 && t < TM.kliuchi - 0.05, 0.42, hyHold + 0.05, 0.12, 0, -0.3);
  inHand(keys, !hv && t < TM.vikno - 0.1, 0.42, 1.62, 0.12, 0, Math.sin(t * 9) * 0.3);
  // --- Z-z-z: над героєм, поки спить; над їжаком — у холодному початку й у фіналі
  zzz(cardPointL(hero, 0.3, 2.4, 0.1, hs.lean), hv && t >= TM.zasynaie && t < TM.prokynuvsia - 0.08, t, 0.13, 0, 3);
  const hogOn = t < RW0 || t >= TM.yizhak - 0.1;
  zzz(HOGP.clone().add(V(0.05, 0.18, 0)), hogOn, t, 0.07, 3, 6);
  // --- бульбашка з вівцями
  const bOn = (t < RW0 || (t >= TM.rakhuie - 0.1 && t < TM.yizhak - 0.1)) && hv;
  sheepBub.visible = bOn; if (bOn) { drawBubble(t, t < TM.vivtsi - 0.05); const k = t < RW0 ? 1 : backOut(seg(t, TM.rakhuie - 0.1, TM.rakhuie + 0.2)); sheepBub.position.set(-0.35, 1.72, -1.5); sheepBub.scale.set(0.95 * k, 0.67 * k, 1); }
  // --- їжак-терка спить під пледиком
  const hg = hogHome.hog; hg.visible = hogOn; hogBlanket.visible = hogOn; hogLight.intensity = hogOn ? 1.2 : 0;
  if (hogOn) { const br = 1 + 0.04 * Math.sin(t * 2.2); hg.position.copy(HOGP); hg.rotation.set(0, Math.atan2(-(cp.z - HOGP.z), cp.x - HOGP.x) + 0.3, 0); hg.scale.set(0.95, 0.95 * br, 0.95); hogBlanket.position.copy(HOGP).add(V(0.02, 0.07, 0.03)); hogBlanket.rotation.set(0.25, 0.3, 0.1); }
  hogHome.look(0, -0.2);
  dustHome(t);
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.2 ? 0.0012 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
