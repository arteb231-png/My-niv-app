// ================= HUD =================
const hud = document.getElementById('hud'); hud.width = W; hud.height = H; const hctx = hud.getContext('2d');
// таймер «ПЛАН / ФАКТ»: план 0:10:00, факт — три години (у холодному початку вже червоний)
const FACT = [[RW1, 0], [TM.vyrishyv, 0], [TM.chashka, 60], [TM.rakovyni, 240], [TM.hubka, 1500], [TM.khaos, 2400], [TM.albom, 3300], [TM.brudnym, 5400], [TM.dryl, 6600], [TM.susid, 7500], [TM.desiata - 0.1, 10800]];
const factAt = (t) => t < RW0 ? 10800 : t < RW1 ? 10800 * (1 - smooth(seg(t, RW0 + 0.05, RW1 - 0.05))) : pw(FACT, t);
const fmt = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return h + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0'); };
const pill = (x, y, w, h, fill = 'rgba(255,250,240,0.95)') => { hctx.fillStyle = fill; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(x, y, w, h, h / 2); hctx.fill(); hctx.stroke(); };
function drawTimer(t) {
  if (t >= DUR - 1.9) return;
  const fact = factAt(t), over = fact > 600;
  const pulse = t < RW0 ? 1 + 0.06 * Math.max(0, Math.sin(t * 9)) : 1;
  const cx = W / 2, cy = H * 0.075, w = W * 0.66, h = H * 0.06;
  hctx.save(); hctx.translate(cx, cy); hctx.scale(pulse, pulse); pill(-w / 2, -h / 2, w, h);
  const ix = -w / 2 + h * 0.55; hctx.beginPath(); hctx.arc(ix, 0, h * 0.3, 0, 7); hctx.fillStyle = '#fff'; hctx.fill(); hctx.stroke(); hctx.fillStyle = '#2a1d17'; hctx.fillRect(ix - h * 0.06, -h * 0.44, h * 0.12, h * 0.1);
  const a = (fact / 3600) * PI * 2 - PI / 2; hctx.beginPath(); hctx.moveTo(ix, 0); hctx.lineTo(ix + Math.cos(a) * h * 0.22, Math.sin(a) * h * 0.22); hctx.strokeStyle = over ? '#d8302a' : '#2a1d17'; hctx.stroke();
  hctx.textBaseline = 'middle'; hctx.textAlign = 'left'; hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillText('ПЛАН', -w / 2 + h * 1.05, -h * 0.17); hctx.font = FONT(Math.round(h * 0.34)); hctx.fillText('0:10:00', -w / 2 + h * 1.05, h * 0.18);
  hctx.textAlign = 'right'; hctx.font = FONT(Math.round(h * 0.26)); hctx.fillStyle = over ? '#d8302a' : '#2a1d17'; hctx.fillText('ФАКТ', w / 2 - h * 0.4, -h * 0.17);
  const sh = (t < 1.4 || (t >= TM.khaos && t < TM.khaos + 0.5)) ? Math.sin(t * 40) * h * 0.04 : 0; hctx.font = FONT(Math.round(h * 0.44)); hctx.fillText(fmt(fact), w / 2 - h * 0.4 + sh, h * 0.18);
  hctx.restore();
}
// ланцюжок «одне тягне інше»: останні три ланки
const CHAIN = [[TM.vyrishyv, 'СТІЛ'], [TM.chashka, 'ЧАШКА'], [TM.rakovyni, 'РАКОВИНА'], [TM.hubka, 'ГУБКА'], [TM.shafi, 'ШАФА'], [TM.korobka, 'ФОТО'], [TM.usi, 'АЛЬБОМИ'], [TM.polytsia, 'ПОЛИЦЯ'], [TM.dryl, 'ДРИЛЬ'], [TM.susid, 'СУСІД']];
function drawChain(t) {
  const h = H * 0.036, cy = H * 0.14, fs = Math.round(h * 0.46);
  if (t >= TM.zate + 0.3 && t < DUR - 1.9) { const p = backOut(seg(t, TM.zate + 0.3, TM.zate + 0.6)), w = W * 0.34; hctx.save(); hctx.translate(W / 2, cy); hctx.scale(p, p); pill(-w / 2, -h / 2, w, h, 'rgba(220,245,215,0.96)'); hctx.fillStyle = '#2f8a4a'; hctx.font = FONT(fs); hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText('СТІЛ ✓', 0, h * 0.04); hctx.restore(); return; }
  if (t < 6.7 || t >= TM.desiata - 0.1) return;
  const on = CHAIN.filter(([a]) => t >= a); if (!on.length) return;
  const last = on.slice(-3), more = on.length > 3, newest = on[on.length - 1][0];
  hctx.font = FONT(fs); const pad = h * 0.6, arrow = h * 0.9;
  const ws = last.map(([, s]) => hctx.measureText(s).width + pad * 2); let total = ws.reduce((a, b) => a + b, 0) + arrow * (last.length - 1) + (more ? arrow * 1.2 : 0);
  let x = W / 2 - total / 2; const fade = 1 - smooth(seg(t, TM.desiata - 0.35, TM.desiata - 0.1));
  hctx.save(); hctx.globalAlpha = fade; hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
  if (more) { hctx.fillStyle = '#fff'; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = h * 0.12; hctx.strokeText('…', x + arrow * 0.4, cy); hctx.fillText('…', x + arrow * 0.4, cy); x += arrow * 1.2; }
  last.forEach(([a, s], i) => {
    const w = ws[i], isNew = i === last.length - 1, p = isNew ? backOut(seg(t, a, a + 0.3)) : 1;
    hctx.save(); hctx.translate(x + w / 2, cy); hctx.scale(p, p); pill(-w / 2, -h / 2, w, h, isNew ? '#d8302a' : 'rgba(255,250,240,0.95)');
    hctx.fillStyle = isNew ? '#fff' : '#2a1d17'; hctx.fillText(s, 0, h * 0.04); hctx.restore();
    x += w; if (i < last.length - 1) { hctx.fillStyle = '#fff'; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = h * 0.12; hctx.strokeText('→', x + arrow / 2, cy); hctx.fillText('→', x + arrow / 2, cy); x += arrow; }
  });
  hctx.restore();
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
  if (t >= RW0 + 0.05 && t < TM.vyrishyv + 0.15) {
    const p = backOut(seg(t, RW0 + 0.05, RW0 + 0.35)) * (1 - smooth(seg(t, TM.vyrishyv - 0.15, TM.vyrishyv + 0.15)));
    hctx.save(); hctx.translate(W / 2, H * 0.43); hctx.scale(p, p); hctx.rotate(-0.03);
    const w = W * 0.78, h = H * 0.085; pill(-w / 2, -h / 2, w, h, '#f2c52a');
    hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(h * 0.5)); hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText('3 ГОДИНИ ТОМУ', 0, h * 0.04);
    hctx.restore();
  }
}
function drawPlaque(t) {
  const t0 = RW1 + 0.15, t1 = 6.6; if (t < t0 || t > t1) return; const p = backOut(seg(t, t0, t0 + 0.35)) * (1 - smooth(seg(t, t1 - 0.3, t1)));
  hctx.save(); hctx.translate(W / 2, H * 0.145); hctx.scale(p, p);
  const h = H * 0.05, w1 = W * 0.42, w2 = W * 0.3;
  pill(-w1 - W * 0.01, -h / 2, w1, h); pill(W * 0.01, -h / 2, w2, h, '#d8302a');
  hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.font = FONT(Math.round(h * 0.42)); hctx.fillStyle = '#2a1d17'; hctx.fillText('Я ТІЛЬКИ…', -w1 / 2 - W * 0.01, h * 0.04); hctx.fillStyle = '#fff'; hctx.fillText('СЕРІЯ 5', W * 0.01 + w2 / 2, h * 0.04);
  hctx.restore();
}
// дитяче фото: він, п'ять років, за таким самим брудним столом
const KID = (() => {
  const pw2 = 420, ph2 = 380, c = document.createElement('canvas'); c.width = pw2; c.height = ph2; const g = c.getContext('2d');
  g.fillStyle = '#d8c09a'; g.fillRect(0, 0, pw2, ph2); g.fillStyle = '#c8a878'; for (let x = 0; x < pw2; x += 46) g.fillRect(x, 0, 18, ph2 * 0.62);
  g.fillStyle = '#e8d8b0'; g.fillRect(250, 30, 120, 90); g.strokeStyle = '#8a6a4a'; g.lineWidth = 6; g.strokeRect(250, 30, 120, 90);
  const kid = charCanvas('shopperHome', 120, { ex: 'laugh', look: [0, 0], l: 'up', r: 'hold', w: 2.9, sit: 0.73, light: 'left' });
  g.drawImage(kid, pw2 / 2 - kid.width / 2 - 20, 20, kid.width * 1.0, kid.height * 1.0);
  g.fillStyle = '#8a5a32'; g.fillRect(0, 262, pw2, 26); g.fillStyle = '#6a4226'; g.fillRect(0, 288, pw2, 92);
  const rr = rng(5);
  for (let k = 0; k < 7; k++) { g.fillStyle = ['#c8302a', '#e8a83a', '#7a4a2a', '#3a8a4a'][k % 4]; g.beginPath(); g.ellipse(40 + rr() * 340, 270 + rr() * 14, 14 + rr() * 22, 5 + rr() * 5, 0, 0, 7); g.fill(); }
  g.fillStyle = '#f4f2ec'; g.beginPath(); g.ellipse(130, 268, 46, 10, 0, 0, 7); g.fill(); g.fillStyle = '#e8b84a'; for (let k = 0; k < 12; k++) { g.beginPath(); g.arc(100 + rr() * 60, 262 + rr() * 10, 4, 0, 7); g.fill(); }
  g.fillStyle = '#f4f2ec'; g.fillRect(290, 236, 30, 34); g.fillStyle = '#c8302a'; g.fillRect(286, 268, 60, 6);
  const out = document.createElement('canvas'); out.width = pw2; out.height = ph2; const o = out.getContext('2d'); o.filter = 'sepia(0.55) saturate(0.85) contrast(0.95)'; o.drawImage(c, 0, 0);
  return out;
})();
function drawPhoto(t) {
  const t0 = TM.foto2 - 0.1, t1 = TM.dlia - 0.06; if (t < t0 || t >= t1) return;
  const p = backOut(seg(t, t0, t0 + 0.35)) * (1 - smooth(seg(t, t1 - 0.2, t1)));
  const w = W * 0.7, iw = w * 0.88, ih = iw * KID.height / KID.width, h = ih + w * 0.06 + H * 0.06;
  hctx.save(); hctx.translate(W / 2, H * 0.19 + h / 2); hctx.scale(p, p); hctx.rotate(-0.035 + 0.01 * Math.sin(t * 0.8));
  hctx.shadowColor = 'rgba(0,0,0,0.45)'; hctx.shadowBlur = W * 0.03; hctx.shadowOffsetY = W * 0.01; hctx.fillStyle = '#fbf6ea'; hctx.fillRect(-w / 2, -h / 2, w, h); hctx.shadowColor = 'transparent';
  const ix = -iw / 2, iy = -h / 2 + w * 0.06; hctx.drawImage(KID, ix, iy, iw, ih);
  hctx.fillStyle = 'rgba(255,240,200,0.12)'; hctx.fillRect(ix, iy, iw, ih);
  hctx.fillStyle = '#3a2a4a'; hctx.font = `italic 800 ${Math.round(H * 0.026)}px Montserrat, sans-serif`; hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText('Я, 5 РОКІВ', 0, iy + ih + H * 0.03);
  // «таким самим брудним» — червоне коло навколо столу
  const u = smooth(seg(t, TM.tak2, TM.tak2 + 0.6)); if (u > 0) { hctx.strokeStyle = '#d8302a'; hctx.lineWidth = W * 0.012; hctx.lineCap = 'round'; hctx.beginPath(); hctx.ellipse(0, iy + ih * 0.74, iw * 0.47, ih * 0.13, -0.04, -PI * 0.9, -PI * 0.9 + u * PI * 2.1); hctx.stroke(); }
  hctx.restore();
}
function drawTeaser(t) {
  const t0 = DUR - 1.85; if (t < t0) return; const a = smooth(seg(t, t0, t0 + 0.3)), p = backOut(seg(t, t0 + 0.1, t0 + 0.45));
  hctx.fillStyle = `rgba(16,12,10,${0.72 * a})`; hctx.fillRect(0, 0, W, H);
  hctx.save(); hctx.translate(W / 2, H * 0.42); hctx.scale(p, p); hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
  hctx.fillStyle = '#f2c52a'; hctx.font = FONT(Math.round(H * 0.026)); hctx.fillText('НАСТУПНОГО РАЗУ', 0, -H * 0.085);
  hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(H * 0.05)); hctx.fillText('Я ТІЛЬКИ…', 0, -H * 0.03);
  hctx.font = FONT(Math.round(H * 0.032)); hctx.fillText('…ЗАЙДУ НА ХВИЛИНКУ', 0, H * 0.025); hctx.fillText('ДО МАМИ', 0, H * 0.065);
  const h = H * 0.045, w = W * 0.32; pill(-w / 2, H * 0.1, w, h, '#d8302a'); hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(h * 0.45)); hctx.fillText('СЕРІЯ 6', 0, H * 0.1 + h / 2 + h * 0.03);
  hctx.restore();
}
function drawSubs(t) {
  hctx.clearRect(0, 0, W, H); drawPhoto(t); drawTimer(t); drawPlaque(t); drawChain(t); drawRewind(t);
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
const hourHome = (t) => t < RW0 ? 22.0 : t < RW1 ? 22 - 3 * smooth(seg(t, RW0, RW1)) : 19 + factAt(t) / 3600;
const SHAKE = [[0, 1.5, 0.045], [TM.khaos - 0.05, 0.55, 0.03], [TM.use, 0.5, 0.02]];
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
  // --- вечір густішає: 19:00 → 22:00 (у холодному початку — вже 22:00)
  const late = t < RW1 ? 1 : smooth(seg(t, RW1, TM.desiata));
  key.position.copy(f).add(V(-4, 6, 5)); key.target.position.copy(f);
  key.intensity = 1.0 - 0.3 * late; key.color.set(0xd8d0ff);
  hemi.intensity = 1.0 - 0.25 * late; hemi.color.set(0xf0ecff);
  camFill.intensity = 1.7 - 0.3 * late; camFill.color.set(0xffd8b0);
  floorLampL.intensity = 4 + 1.5 * late; hallLight.intensity = 0.6;
  grade.uniforms.night.value = 0.4 + 0.5 * late; grade.uniforms.dim.value = late * 0.35;
  const rwk = t >= RW0 - 0.05 && t < RW1 + 0.1 ? smooth(seg(t, RW0 - 0.05, RW0 + 0.1)) * (1 - smooth(seg(t, RW1 - 0.05, RW1 + 0.1))) : 0;
  grade.uniforms.rw.value = rwk; grade.uniforms.seed.value = Math.floor(t * FPS) % 97;
  clockHome(hourHome(t));
  // --- безлад, гора в мийці, піна, шафа
  updMess(t); updPuffs(t);
  const pile = t < RW0 ? 0 : t < RW1 ? smooth(seg(t, RW0 + 0.1, RW1 - 0.05)) : 1 - smooth(seg(t, TM.vse - 0.5, TM.hubka - 0.05));
  sinkPile.visible = pile > 0.01; sinkPile.scale.set(1, Math.max(0.01, pile), 1);
  const wash = t >= TM.pomyty && t < TM.hubka + 0.3 && t >= RW1;
  foam.forEach((b, i) => { b.visible = wash && t > TM.rakovyni + i * 0.03; b.scale.setScalar(1 + 0.15 * Math.sin(t * 6 + i)); });
  const dOpen = t < RW0 ? 1 : t < RW1 ? 1 - smooth(seg(t, RW0 + 0.15, RW1 - 0.05)) : (t >= TM.khaos - 0.08 ? backOut(seg(t, TM.khaos - 0.08, TM.khaos + 0.22)) : (t >= TM.shafi2 ? 0.06 * Math.abs(Math.sin((t - TM.shafi2) * 20)) : 0));
  wardL.rotation.y = -dOpen * 1.9; wardR.rotation.y = dOpen * 1.9;
  // --- чашка на столі (до «чашку треба помити»), пара над нею
  cup.visible = t >= RW1 && t < TM.chashku - 0.05;
  mugSteam.forEach((s, i) => { const u = (t * 0.35 + i / mugSteam.length) % 1; s.visible = cup.visible; s.position.set(cup.position.x + Math.sin(t * 1.3 + i * 2) * 0.03 * u, cup.position.y + 0.1 + u * 0.3, cup.position.z + Math.cos(t + i) * 0.02); s.scale.setScalar(0.05 + u * 0.12); s.material.opacity = 0.28 * (1 - u) * smooth(Math.min(1, u * 5)); });
  // --- герой і що в нього в руках
  const hs = HE.at(t), hp = heroPos(t);
  applyCard(hero, hs, hp, cp);
  const sitting = hs.sit != null, hyHold = sitting ? 0.6 : 0.89, ry = hero.grp.rotation.y;
  const inHand = (o, on, hx, hy, dz, rx = 0) => { o.visible = on; if (on) { o.position.copy(cardPoint(hero, hx, hy, dz)); o.rotation.set(rx, ry, 0); } };
  inHand(heroProp.cup, hs.r === 'hold' && t >= TM.chashku - 0.05 && t < TM.rakovyni - 0.15, 0.42, hyHold - 0.06, 0.1);
  inHand(heroProp.sponge, hs.r === 'hold' && t >= TM.znachyt - 0.08 && t < TM.shafi - 0.12, 0.42, hyHold, 0.1, 0.3);
  inHand(heroProp.photo, hs.r === 'hold' && ((t >= TM.odne - 0.12 && t < TM.albom - 0.05) || (t >= TM.foto2 - 0.1 && t < TM.dlia - 0.08)), 0.42, hyHold + 0.08, 0.1, -0.5);
  inHand(heroProp.album, hs.r === 'read' && t >= TM.albom - 0.05 && t < TM.foto2 - 0.1, 0.0, sitting ? 0.74 : 1.01, 0.16);
  // --- сусід з дрилем
  const nbOn = t >= TM.susid - 0.55 && t < TM.desiata - 0.12, ns = NB.at(t);
  applyCard(nb, ns, nbPos(t), cp, { visible: nbOn, clampY: 0.9 });
  nbDrill.visible = nbOn; if (nbOn) { nbDrill.position.copy(cardPoint(nb, 0.42, 0.86, 0.12)); nbDrill.rotation.set(0, nb.grp.rotation.y + PI / 2 + 0.2, 0.3); }
  // --- їжак-терка: на чистому столі в холодному початку й у фіналі; на «хаосі» визирає з одягу
  const hg = hogHome.hog, faceCam = (p) => Math.atan2(-(cp.z - p.z), cp.x - p.x);
  let hv = 0, hpos = HOGP.clone(), hry = -PI / 2 + 0.3;
  if (t < RW0) { hv = 1; hpos.y += t >= TM.prybrav && t < TM.prybrav + 0.4 ? 0.04 * Math.sin(seg(t, TM.prybrav, TM.prybrav + 0.4) * PI) : 0; }
  else if (t < RW1) hv = 1 - smooth(seg(t, RW0 + 0.05, RW0 + 0.3));
  else if (t >= TM.khaos + 0.45 && t < TM.rozibraty + 0.9) { hv = 1; hpos = V(-1.85, -0.13 + 0.15 * backOut(seg(t, TM.khaos + 0.45, TM.khaos + 0.75)) - 0.15 * smooth(seg(t, TM.rozibraty + 0.6, TM.rozibraty + 0.9)), 1.05); hry = faceCam(hpos) + 0.3; }
  else if (t >= TM.zate - 0.1) { hv = backOut(seg(t, TM.zate - 0.1, TM.zate + 0.25)); const d = t - TM.zadovol; if (d > 0 && d < 1.2) { hpos.y += 0.05 * Math.abs(Math.sin(d * 9)); hry += 0.25 * Math.sin(d * 14); } }
  hg.visible = hv > 0.01; hg.position.copy(hpos); hg.rotation.y = hry; hg.scale.setScalar(Math.max(0.01, hv));
  hogHome.look(0, 0.3);
  dustHome(t);
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.2 ? 0.0012 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
