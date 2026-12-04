// ================= HUD =================
const hud = document.getElementById('hud'); hud.width = W; hud.height = H; const hctx = hud.getContext('2d');
// таймер «ПЛАН / ФАКТ»: план — хвилинка, факт — чотири години (у холодному початку вже червоний)
const FACT = [[RW1, 0], [TM.zanese, 0], [TM.sidai, 60], [TM.borshch, 600], [TM.varenyky, 1500], [TM.chai, 2400], [TM.novyny, 4200], [TM.kozu, 6600], [TM.televizor, 7800], [TM.antresoli, 9000], [TM.davno, 11400], [TM.deviatii, 14400]];
const factAt = (t) => t < RW0 ? 14400 : t < RW1 ? 14400 * (1 - smooth(seg(t, RW0 + 0.05, RW1 - 0.05))) : pw(FACT, t);
const fmt = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return h + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0'); };
const pill = (x, y, w, h, fill = 'rgba(255,250,240,0.95)') => { hctx.fillStyle = fill; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(x, y, w, h, h / 2); hctx.fill(); hctx.stroke(); };
function drawTimer(t) {
  if (t >= DUR - 1.9) return;
  const fact = factAt(t), over = fact > 60;
  const pulse = t < RW0 ? 1 + 0.06 * Math.max(0, Math.sin(t * 9)) : 1;
  const cx = W / 2, cy = H * 0.075, w = W * 0.66, h = H * 0.06;
  hctx.save(); hctx.translate(cx, cy); hctx.scale(pulse, pulse); pill(-w / 2, -h / 2, w, h);
  const ix = -w / 2 + h * 0.55; hctx.beginPath(); hctx.arc(ix, 0, h * 0.3, 0, 7); hctx.fillStyle = '#fff'; hctx.fill(); hctx.stroke(); hctx.fillStyle = '#2a1d17'; hctx.fillRect(ix - h * 0.06, -h * 0.44, h * 0.12, h * 0.1);
  const a = (fact / 3600) * PI * 2 - PI / 2; hctx.beginPath(); hctx.moveTo(ix, 0); hctx.lineTo(ix + Math.cos(a) * h * 0.22, Math.sin(a) * h * 0.22); hctx.strokeStyle = over ? '#d8302a' : '#2a1d17'; hctx.stroke();
  hctx.textBaseline = 'middle'; hctx.textAlign = 'left'; hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillText('ПЛАН', -w / 2 + h * 1.05, -h * 0.17); hctx.font = FONT(Math.round(h * 0.34)); hctx.fillText('0:01:00', -w / 2 + h * 1.05, h * 0.18);
  hctx.textAlign = 'right'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillStyle = over ? '#d8302a' : '#2a1d17'; hctx.fillText('ФАКТ', w / 2 - h * 0.4, -h * 0.17);
  const sh = (t < RW0 && Math.sin(t * 3) > 0.6) ? Math.sin(t * 40) * h * 0.04 : 0; hctx.font = FONT(Math.round(h * 0.44)); hctx.fillText(fmt(fact), w / 2 - h * 0.4 + sh, h * 0.18);
  hctx.restore();
}
// лічильник: тарілки за столом, потім сумки біля дверей
const PLATES = [TM.borshch, TM.kotlety, TM.varenyky, TM.chai, TM.pyrih], BAGN = [[TM.sumky - 0.05, 1], [TM.sumky + 0.1, 2], [TM.sumky + 0.25, 3], [TM.kotlety2 - 0.05, 4], [TM.obitsiaie - 0.12, 6]];
function drawCounter(t) {
  let label = null, n = 0, bumpAt = -9;
  if (t < RW0 + 0.1) { label = 'СУМОК'; n = 6; }
  else if (t >= TM.borshch - 0.05 && t < TM.hlian - 0.12) { label = 'ТАРІЛОК'; for (const a of PLATES) if (t >= a - 0.05) { n++; bumpAt = a - 0.05; } }
  else if (t >= TM.sumky - 0.05 && t < DUR - 1.9) { label = 'СУМОК'; for (const [a, k] of BAGN) if (t >= a) { n = k; bumpAt = a; } }
  if (!label) return;
  const h = H * 0.04, w = W * 0.4, cy = H * 0.14, bump = 1 + 0.3 * Math.sin(seg(t, bumpAt, bumpAt + 0.3) * PI), hot = label === 'СУМОК' ? n >= 4 : n >= 3;
  hctx.save(); hctx.translate(W / 2, cy); hctx.scale(bump, bump); pill(-w / 2, -h / 2, w, h, hot ? '#d8302a' : 'rgba(255,250,240,0.95)');
  hctx.fillStyle = hot ? '#fff' : '#2a1d17'; hctx.font = FONT(Math.round(h * 0.48)); hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText(label + ': ' + n, 0, h * 0.04); hctx.restore();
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
  if (t >= RW0 + 0.05 && t < TM.zanese + 0.15) {
    const p = backOut(seg(t, RW0 + 0.05, RW0 + 0.35)) * (1 - smooth(seg(t, TM.zanese - 0.15, TM.zanese + 0.15)));
    hctx.save(); hctx.translate(W / 2, H * 0.43); hctx.scale(p, p); hctx.rotate(-0.03);
    const w = W * 0.78, h = H * 0.085; pill(-w / 2, -h / 2, w, h, '#f2c52a');
    hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(h * 0.5)); hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText('4 ГОДИНИ ТОМУ', 0, h * 0.04);
    hctx.restore();
  }
}
function drawPlaque(t) {
  const t0 = RW1 + 0.15, t1 = TM.sidai - 0.15; if (t < t0 || t > t1) return; const p = backOut(seg(t, t0, t0 + 0.35)) * (1 - smooth(seg(t, t1 - 0.3, t1)));
  hctx.save(); hctx.translate(W / 2, H * 0.145); hctx.scale(p, p);
  const h = H * 0.05, w1 = W * 0.42, w2 = W * 0.3;
  pill(-w1 - W * 0.01, -h / 2, w1, h); pill(W * 0.01, -h / 2, w2, h, '#d8302a');
  hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.font = FONT(Math.round(h * 0.42)); hctx.fillStyle = '#2a1d17'; hctx.fillText('Я ТІЛЬКИ…', -w1 / 2 - W * 0.01, h * 0.04); hctx.fillStyle = '#fff'; hctx.fillText('СЕРІЯ 6', W * 0.01 + w2 / 2, h * 0.04);
  hctx.restore();
}
function drawTeaser(t) {
  const t0 = DUR - 1.85; if (t < t0) return; const a = smooth(seg(t, t0, t0 + 0.3)), p = backOut(seg(t, t0 + 0.1, t0 + 0.45));
  hctx.fillStyle = `rgba(16,12,10,${0.72 * a})`; hctx.fillRect(0, 0, W, H);
  hctx.save(); hctx.translate(W / 2, H * 0.42); hctx.scale(p, p); hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
  hctx.fillStyle = '#f2c52a'; hctx.font = FONT(Math.round(H * 0.026)); hctx.fillText('НАСТУПНОГО РАЗУ', 0, -H * 0.085);
  hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(H * 0.05)); hctx.fillText('Я ТІЛЬКИ…', 0, -H * 0.03);
  hctx.font = FONT(Math.round(H * 0.032)); hctx.fillText('…ПОЛАГОДЖУ КРАН', 0, H * 0.035);
  const h = H * 0.045, w = W * 0.32; pill(-w / 2, H * 0.1, w, h, '#d8302a'); hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(h * 0.45)); hctx.fillText('СЕРІЯ 7', 0, H * 0.1 + h / 2 + h * 0.03);
  hctx.restore();
}
function drawSubs(t) {
  hctx.clearRect(0, 0, W, H); drawTimer(t); drawPlaque(t); drawCounter(t); drawRewind(t);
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
const hourHome = (t) => t < RW0 ? 21.0 : t < RW1 ? 21 - 4 * smooth(seg(t, RW0, RW1)) : 17 + factAt(t) / 3600;
const SHAKE = [[TM.banky + 0.3, 0.4, 0.02]];
function render() {
  const t = tl.time();
  const f = V(CAM.fx, CAM.fy, CAM.fz);
  const breathe = Math.sin(t * 1.1) * 0.015, yaw = THREE.MathUtils.degToRad(CAM.yaw + Math.sin(t * 0.7) * 1.0);
  const cp = V(f.x + Math.sin(yaw) * CAM.dist * (1 + breathe), f.y + CAM.h, f.z + Math.cos(yaw) * CAM.dist * (1 + breathe));
  let shk = 0; for (const [a, d, k] of SHAKE) if (t >= a && t < a + d) shk = k * (1 - seg(t, a, a + d));
  if (shk) { cp.x += Math.sin(t * 71) * shk; cp.y += Math.sin(t * 53 + 1) * shk * 0.7; }
  cp.y = Math.max(cp.y, EYE * 0.85);
  camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(f.x, Math.min(f.y, cp.y), f.z);
  camera.rotateZ(THREE.MathUtils.degToRad(CAM.roll + Math.sin(t * 0.9) * 0.5));
  camFill.position.set(cp.x, cp.y + 0.6, cp.z);
  // --- 17:00 → 21:00 (холодний початок — уже 21:00)
  const late = t < RW1 ? 1 : smooth(seg(t, RW1, TM.deviatii));
  key.position.copy(f).add(V(-4, 6, 5)); key.target.position.copy(f);
  key.intensity = 1.05 - 0.3 * late; key.color.set(late > 0.5 ? 0xd8d0ff : 0xffe0c0);
  hemi.intensity = 1.0 - 0.25 * late; hemi.color.set(0xf8ecff);
  camFill.intensity = 1.7 - 0.3 * late; camFill.color.set(0xffd8b0);
  floorLampL.intensity = 4 + 1.5 * late; hallLight.intensity = 0.6;
  grade.uniforms.night.value = 0.3 + 0.5 * late; grade.uniforms.dim.value = late * 0.3;
  const rwk = t >= RW0 - 0.05 && t < RW1 + 0.1 ? smooth(seg(t, RW0 - 0.05, RW0 + 0.1)) * (1 - smooth(seg(t, RW1 - 0.05, RW1 + 0.1))) : 0;
  grade.uniforms.rw.value = rwk; grade.uniforms.seed.value = Math.floor(t * FPS) % 97;
  clockHome(hourHome(t));
  updMess(t); drawTV(t);
  // --- вилка в розетку
  const pu = t < RW0 ? 1 : t < RW1 ? 0 : smooth(seg(t, TM.vymknenyi + 0.2, TM.rozetky + 0.05)); plug.position.x = 3.45 + 0.15 * pu;
  // --- антресоль: дверцята, табурет
  const ao = t >= TM.nu && t < TM.mama - 0.12 ? backOut(seg(t, TM.nu + 0.2, TM.nu + 0.5)) : 0; antL.rotation.y = -ao * 1.6; antR.rotation.y = ao * 1.6;
  STOOL.visible = t >= TM.nu - 0.12 && t < TM.mama - 0.12;
  // --- пара над борщем і чаєм
  foodSteam.forEach((s, i) => { const src = i < 5 ? V(TBL.x + 0.05, TOP + 0.1, TBL.z - 0.12) : V(TBL.x - 0.05, TOP + 0.16, TBL.z + 0.2), on = t >= RW1 && t >= (i < 5 ? TM.borshch + 0.4 : TM.chai + 0.4) && t < TM.hlian; const u = (t * 0.35 + i / 5) % 1; s.visible = on; s.position.set(src.x + Math.sin(t * 1.3 + i * 2) * 0.03 * u, src.y + u * 0.3, src.z + Math.cos(t + i) * 0.02); s.scale.setScalar(0.05 + u * 0.12); s.material.opacity = 0.3 * (1 - u) * smooth(Math.min(1, u * 5)); });
  // --- герой, мама
  const hs = HE.at(t), hp = heroPos(t), ms = MO.at(t);
  applyCard(hero, hs, hp, cp);
  applyCard(mom, ms, momPos(t), cp);
  const sitting = hs.sit != null, ry = hero.grp.rotation.y;
  pharm.visible = t >= RW1 && t < 12.92; if (pharm.visible) { pharm.position.copy(cardPoint(hero, -0.49, 0.75, 0.1)); pharm.rotation.set(0, ry, 0); }
  const loaded = t < RW0 || t >= TM.obitsiaie - 0.12;
  handBags.forEach((b, i) => { b.visible = loaded; if (loaded) { b.position.copy(cardPoint(hero, i ? 0.52 : -0.52, 0.75, 0.12)); b.rotation.set(0, ry + (i ? 0.3 : -0.3), Math.sin(t * 2.3 + i) * 0.06); } });
  momJar.visible = ms.r === 'hold'; if (momJar.visible) { momJar.position.copy(cardPoint(mom, 0.42, 0.85, 0.12)); momJar.rotation.set(0, mom.grp.rotation.y, 0); }
  // --- бульбашка новин
  const nb = t >= TM.zhenyvsia - 0.1 && t < TM.kozu + 0.55; newsBub.visible = nb;
  if (nb) { newsBub.material.map = newsTex[t < TM.rozluch - 0.05 ? 0 : t < TM.kupyv - 0.05 ? 1 : 2]; const a = [TM.zhenyvsia, TM.rozluch, TM.kupyv].filter((x) => t >= x - 0.1).pop(); newsBub.position.copy(cardPoint(mom, 0.55, 2.55, 0.1)); newsBub.scale.set(0.5, 0.33, 1).multiplyScalar(backOut(seg(t, a - 0.1, a + 0.2))); }
  // --- їжак-терка в сумці з котлетами
  const hg = hogHome.hog; let hv = false, peek = 0;
  if (t < RW0) { hv = true; peek = 1; } else if (t >= TM.kotlety2 + 0.5) { hv = hogBag.visible; peek = smooth(seg(t, TM.sumtsi - 0.2, TM.sumtsi + 0.2)); }
  hg.visible = hv; if (hv) { hg.position.copy(hogBag.position).add(V(0, 0.2 + 0.11 * peek, 0)); hg.rotation.y = Math.atan2(-(cp.z - hg.position.z), cp.x - hg.position.x) + 0.25 + (t > TM.peredala - 0.1 && t < TM.peredala + 0.6 ? 0.3 * Math.sin((t - TM.peredala) * 14) : 0); }
  hogHome.look(0, 0.3);
  dustHome(t);
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.2 ? 0.0012 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
