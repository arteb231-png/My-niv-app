// ================= HUD =================
const hud = document.getElementById('hud'); hud.width = W; hud.height = H; const hctx = hud.getContext('2d');
// таймер «ПЛАН / ФАКТ»: план — п'ять хвилин, факт — шість годин (у холодному початку — уже червоний)
const FACT = [[RW1, 0], [TM.pidkrutyt, 0], [TM.piat, 120], [TM.kapaie, 600], [TM.rozibraty, 1500], [TM.mahazyn, 2700], [TM.znovu, 4800], [TM.ta2, 7200], [TM.sorok, 8400], [TM.kytai, 9600], [TM.perekryv, 10200], [RING_T, 10300], [TM.pizno, 10800], [TM.susid, 12600], [TM.maistra, 18000], [TM.hotovo, 21600]];
const F0 = pw(FACT, RING_T);
const factAt = (t) => t < RW0 ? F0 + t * 3 : t < RW1 ? F0 * (1 - smooth(seg(t, RW0 + 0.05, RW1 - 0.05))) : pw(FACT, t);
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
// лічильник: вода на підлозі
const BUMPS = [TM.kapaie, TM.rozibraty, TM.mahazyn, TM.video, TM.netoi + 0.1, TM.perekryv2 + 0.4, TM.pizno + 0.5];
function drawCounter(t) {
  const show = t < RW0 + 0.1 || (t >= TM.kapaie - 0.05 && t < DUR - 1.9); if (!show) return;
  const L = litresAt(t), txt = L < 1 ? L.toFixed(1).replace('.', ',') : String(Math.round(L));
  let bumpAt = -9; for (const a of BUMPS) if (t >= a) bumpAt = a;
  const h = H * 0.04, w = W * 0.56, cy = H * 0.14, bump = 1 + 0.3 * Math.sin(seg(t, bumpAt, bumpAt + 0.3) * PI), hot = L >= 50;
  hctx.save(); hctx.translate(W / 2, cy); hctx.scale(bump, bump); pill(-w / 2, -h / 2, w, h, hot ? '#2f6ab8' : 'rgba(255,250,240,0.95)');
  hctx.fillStyle = hot ? '#fff' : '#2a1d17'; hctx.font = FONT(Math.round(h * 0.46)); hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText('💧 ВОДИ НА ПІДЛОЗІ: ' + txt + ' Л', 0, h * 0.04); hctx.restore();
}
// панелі-вставки: прокладка, магазин, відео, майстер
function card(t, t0, t1, cy, w, h, draw, tilt = -0.025) {
  if (t < t0 || t >= t1) return; const p = backOut(seg(t, t0, t0 + 0.3)) * (1 - smooth(seg(t, t1 - 0.2, t1)));
  hctx.save(); hctx.translate(W / 2, cy); hctx.scale(p, p); hctx.rotate(tilt);
  hctx.fillStyle = 'rgba(255,250,240,0.97)'; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, H * 0.02); hctx.fill(); hctx.stroke();
  draw(w, h); hctx.restore();
}
const txt = (s, x, y, px, col = '#2a1d17', al = 'center') => { hctx.fillStyle = col; hctx.font = FONT(Math.round(px)); hctx.textAlign = al; hctx.textBaseline = 'middle'; hctx.fillText(s, x, y); };
function gasketIcon(x, y, r, crack, col = '#2a2a2e') {
  hctx.save(); hctx.lineWidth = r * 0.45; hctx.strokeStyle = col; hctx.beginPath(); hctx.arc(x, y, r, 0, 7); hctx.stroke();
  if (crack) { hctx.strokeStyle = '#fff4e0'; hctx.lineWidth = r * 0.08; [[0.3, 1], [2.2, 0.8], [4.1, 1.1]].forEach(([a, k]) => { hctx.beginPath(); for (let i = 0; i < 4; i++) { const rr = r * (0.75 + i * 0.17), aa = a + (i % 2 ? 0.08 : -0.08) * k; hctx.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } hctx.stroke(); }); }
  hctx.restore();
}
function cross(x, y, s, k) { if (k <= 0) return; hctx.save(); hctx.translate(x, y); hctx.scale(k, k); hctx.strokeStyle = '#d8302a'; hctx.lineWidth = s * 0.22; hctx.lineCap = 'round'; hctx.beginPath(); hctx.moveTo(-s, -s); hctx.lineTo(s, s); hctx.moveTo(s, -s); hctx.lineTo(-s, s); hctx.stroke(); hctx.restore(); }
function drawPanels(t) {
  const cy = H * 0.5;
  // стара прокладка
  card(t, TM.prokladka - 0.05, TM.mahazyn - 0.1, cy, W * 0.62, H * 0.2, (w, h) => {
    txt('ПРОКЛАДКА', 0, -h * 0.36, h * 0.11); gasketIcon(-w * 0.17, h * 0.05, h * 0.2, true);
    txt('СТАРА', w * 0.2, -h * 0.06, h * 0.12, '#8a5a32'); txt('ВІД 1987', w * 0.2, h * 0.1, h * 0.09, '#8a5a32');
    if (t >= TM.novoi - 0.05) { const k = backOut(seg(t, TM.novoi - 0.05, TM.novoi + 0.2)); hctx.save(); hctx.translate(w * 0.05, h * 0.33); hctx.rotate(-0.12); hctx.scale(k, k); hctx.strokeStyle = '#d8302a'; hctx.lineWidth = h * 0.025; hctx.strokeRect(-w * 0.34, -h * 0.09, w * 0.68, h * 0.18); txt('НОВОЇ: 0 ШТ.', 0, h * 0.005, h * 0.11, '#d8302a'); hctx.restore(); }
  });
  // магазин: двічі не та
  card(t, TM.mahazyn - 0.05, TM.video - 0.15, cy, W * 0.66, H * 0.22, (w, h) => {
    const sec = t >= TM.znovu - 0.05; hctx.save(); hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h * 0.24, [H * 0.02, H * 0.02, 0, 0]); hctx.clip();
    for (let i = 0; i < 10; i++) { hctx.fillStyle = i % 2 ? '#f4f0e8' : '#3a8a4a'; hctx.fillRect(-w / 2 + i * w / 10, -h / 2, w / 10, h * 0.24); } hctx.restore();
    hctx.fillStyle = 'rgba(255,250,240,0.9)'; hctx.fillRect(-w * 0.34, -h * 0.47, w * 0.68, h * 0.17); txt('ГОСПТОВАРИ', 0, -h * 0.385, h * 0.11, '#2a5a3a');
    txt(sec ? 'ПОХІД №2' : 'ПОХІД №1', 0, -h * 0.17, h * 0.08, '#8a5a32');
    txt('ТРЕБА', -w * 0.24, -h * 0.01, h * 0.08); gasketIcon(-w * 0.24, h * 0.2, h * 0.11, false); txt('Ø14', -w * 0.24, h * 0.41, h * 0.09);
    txt('ДАЛИ', w * 0.22, -h * 0.01, h * 0.08); const r = sec ? h * 0.14 : h * 0.08; gasketIcon(w * 0.22, h * 0.2, r, false, '#5a5e66'); txt(sec ? 'Ø16' : 'Ø12', w * 0.22, h * 0.41, h * 0.09);
    const xa = sec ? TM.ta2 : TM.nei + 0.25; cross(w * 0.22, h * 0.2, h * 0.13, t >= xa ? backOut(seg(t, xa, xa + 0.2)) : 0);
  }, 0.02);
  // відео на 40 хвилин китайською
  card(t, TM.video - 0.05, TM.perekryv - 0.12, cy, W * 0.7, H * 0.22, (w, h) => {
    hctx.fillStyle = '#16161a'; hctx.beginPath(); hctx.roundRect(-w / 2 + h * 0.04, -h / 2 + h * 0.04, w - h * 0.08, h * 0.74, H * 0.012); hctx.fill();
    const r = rng(5 + Math.floor(t * 2)); hctx.strokeStyle = '#f4f0e8'; hctx.lineWidth = h * 0.022; hctx.lineCap = 'round';
    const lines = t >= TM.kytai - 0.05 ? 2 : 1;
    for (let l = 0; l < lines; l++) for (let c = 0; c < 7; c++) { const x0 = -w * 0.4 + c * w * 0.115, y0 = -h * 0.36 + l * h * 0.2; for (let s = 0; s < 3; s++) { hctx.beginPath(); hctx.moveTo(x0 + r() * w * 0.06, y0 + r() * h * 0.1); hctx.lineTo(x0 + r() * w * 0.07, y0 + r() * h * 0.12); hctx.stroke(); } }
    hctx.fillStyle = '#d8302a'; hctx.beginPath(); hctx.moveTo(-h * 0.07, -h * 0.02); hctx.lineTo(h * 0.09, h * 0.06); hctx.lineTo(-h * 0.07, h * 0.14); hctx.fill();
    const pr = Math.min(1, 0.005 + seg(t, TM.video, TM.perekryv) * 0.04); hctx.fillStyle = '#555'; hctx.fillRect(-w * 0.44, h * 0.28, w * 0.88, h * 0.04); hctx.fillStyle = '#d8302a'; hctx.fillRect(-w * 0.44, h * 0.28, w * 0.88 * pr, h * 0.04);
    const sec = Math.floor(seg(t, TM.video, TM.perekryv) * 95); txt('0:' + String(sec).padStart(2, '0') + ' / 40:00', -w * 0.44, h * 0.42, h * 0.09, '#2a1d17', 'left');
    const big = t >= TM.sorok - 0.05 ? backOut(seg(t, TM.sorok - 0.05, TM.sorok + 0.2)) : 0; if (big) { hctx.save(); hctx.translate(w * 0.28, h * 0.42); hctx.scale(big, big); txt('40 ХВ!', 0, 0, h * 0.11, '#d8302a'); hctx.restore(); }
  });
  // майстер: дві хвилини
  if (t >= TM.dvi - 0.05 && t < TM.teper - 0.1) {
    const p = backOut(seg(t, TM.dvi - 0.05, TM.dvi + 0.25)) * (1 - smooth(seg(t, TM.teper - 0.3, TM.teper - 0.1))), done = t >= TM.hotovo - 0.05;
    hctx.save(); hctx.translate(W / 2, H * 0.52); hctx.scale(p, p); const w = W * 0.6, h = H * 0.06; pill(-w / 2, -h / 2, w, h, done ? '#3a9a5a' : 'rgba(255,250,240,0.97)');
    txt('МАЙСТЕР: 0:0' + (done ? '2:00 ✓' : Math.min(1, Math.floor(seg(t, TM.dvi, TM.hotovo) * 2)) + ':' + String(Math.floor(seg(t, TM.dvi, TM.hotovo) * 120) % 60).padStart(2, '0')), 0, h * 0.04, h * 0.42, done ? '#fff' : '#2a1d17'); hctx.restore();
  }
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
  if (t >= RW0 + 0.05 && t < TM.kapav + 0.55) {
    const p = backOut(seg(t, RW0 + 0.05, RW0 + 0.35)) * (1 - smooth(seg(t, TM.kapav + 0.25, TM.kapav + 0.55)));
    hctx.save(); hctx.translate(W / 2, H * 0.43); hctx.scale(p, p); hctx.rotate(-0.03);
    const w = W * 0.78, h = H * 0.085; pill(-w / 2, -h / 2, w, h, '#f2c52a');
    hctx.fillStyle = '#2a1d17'; hctx.font = FONT(Math.round(h * 0.5)); hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.fillText('6 ГОДИН ТОМУ', 0, h * 0.04);
    hctx.restore();
  }
}
function drawPlaque(t) {
  const t0 = RW1 + 0.15, t1 = TM.pidkrutyv - 0.15; if (t < t0 || t > t1) return; const p = backOut(seg(t, t0, t0 + 0.35)) * (1 - smooth(seg(t, t1 - 0.3, t1)));
  hctx.save(); hctx.translate(W / 2, H * 0.145); hctx.scale(p, p);
  const h = H * 0.05, w1 = W * 0.42, w2 = W * 0.3;
  pill(-w1 - W * 0.01, -h / 2, w1, h); pill(W * 0.01, -h / 2, w2, h, '#d8302a');
  hctx.textAlign = 'center'; hctx.textBaseline = 'middle'; hctx.font = FONT(Math.round(h * 0.42)); hctx.fillStyle = '#2a1d17'; hctx.fillText('Я ТІЛЬКИ…', -w1 / 2 - W * 0.01, h * 0.04); hctx.fillStyle = '#fff'; hctx.fillText('СЕРІЯ 7', W * 0.01 + w2 / 2, h * 0.04);
  hctx.restore();
}
function drawTeaser(t) {
  const t0 = DUR - 1.85; if (t < t0) return; const a = smooth(seg(t, t0, t0 + 0.3)), p = backOut(seg(t, t0 + 0.1, t0 + 0.45));
  hctx.fillStyle = `rgba(16,12,10,${0.72 * a})`; hctx.fillRect(0, 0, W, H);
  hctx.save(); hctx.translate(W / 2, H * 0.42); hctx.scale(p, p); hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
  hctx.fillStyle = '#f2c52a'; hctx.font = FONT(Math.round(H * 0.026)); hctx.fillText('НАСТУПНОГО РАЗУ', 0, -H * 0.085);
  hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(H * 0.05)); hctx.fillText('Я ТІЛЬКИ…', 0, -H * 0.03);
  hctx.font = FONT(Math.round(H * 0.032)); hctx.fillText('…ПРИЛЯЖУ', 0, H * 0.035); hctx.fillText('НА П\'ЯТЬ ХВИЛИН', 0, H * 0.075);
  const h = H * 0.045, w = W * 0.32; pill(-w / 2, H * 0.12, w, h, '#d8302a'); hctx.fillStyle = '#fff'; hctx.font = FONT(Math.round(h * 0.45)); hctx.fillText('СЕРІЯ 8', 0, H * 0.12 + h / 2 + h * 0.03);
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
const hourHome = (t) => 14 + factAt(t) / 3600;
const SHAKE = [[TM.postukaly, 0.22, 0.025], [TM.postukaly + 0.32, 0.22, 0.025], [TM.postukaly + 0.62, 0.22, 0.02], [TM.netoi, 0.4, 0.015]];
const heroGasket = mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 14), std(0x2a2a2e, { roughness: 0.9 }), 0, 0, 0, scene);
const plWrench = wrench.clone(); scene.add(plWrench);
const BUCKET = V(1.8, 0, -1.58), HOGP = V(2.1, 0, -1.55);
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
  // --- день → вечір: 14:00 → 20:00
  const late = clamp(factAt(t) / 21600, 0, 1);
  key.position.copy(f).add(V(-4, 6, 5)); key.target.position.copy(f);
  key.intensity = 1.1 - 0.35 * late; key.color.set(late > 0.6 ? 0xd8d0ff : 0xfff0d8);
  hemi.intensity = 1.05 - 0.25 * late; hemi.color.set(0xf4f0ff);
  camFill.intensity = 1.7 - 0.3 * late; camFill.color.set(0xffd8b0);
  floorLampL.intensity = 3 + 2.5 * late; hallLight.intensity = 0.6;
  grade.uniforms.night.value = 0.15 + 0.6 * late; grade.uniforms.dim.value = late * 0.3;
  const rwk = t >= RW0 - 0.05 && t < RW1 + 0.1 ? smooth(seg(t, RW0 - 0.05, RW0 + 0.1)) * (1 - smooth(seg(t, RW1 - 0.05, RW1 + 0.1))) : 0;
  grade.uniforms.rw.value = rwk; grade.uniforms.seed.value = Math.floor(t * FPS) % 97;
  clockHome(hourHome(t));
  updWater(t);
  if (t >= TM.video - 0.2 && t < TM.perekryv) drawVideo(t);
  // --- герой (удома / у куртці)
  const hs = HE.at(t), hp = heroPos(t), hv = heroVis(t);
  applyCard(hero, hs, hp, cp, { visible: hv });
  const os = HO.at(t); applyCard(heroOut, os, SHOPP.clone().add(V(0, 0, -0.35 * (1 - smooth(seg(t, TM.mahazyn - 0.1, TM.mahazyn + 0.3))))), cp, { visible: !hv });
  const hc = hv ? hero : heroOut, hst = hv ? hs : os, sitting = hst.sit != null, hyHold = sitting ? 0.6 : 0.89, ry = hc.grp.rotation.y;
  const inHand = (o, on, hx, hy, dz, rx = 0, rz = 0) => { o.visible = on; if (on) { o.position.copy(cardPoint(hc, hx, hy, dz)); o.rotation.set(rx, ry, rz); } };
  const wrenchOnTap = hv && t >= TM.pidkrutyv - 0.08 && t < TM.kapaie - 0.05;
  inHand(wrench, hst.r === 'hold' && hv && !wrenchOnTap && (t < RW0 || (t >= TM.pidkrutyt - 0.1 && t < TM.prokladka - 0.05) || (t >= TM.netoi - 0.05 && t < TM.perekryv2 - 0.05)), 0.42, hyHold, 0.12, 0, 1.2 + Math.sin(t * 3) * 0.1);
  if (wrenchOnTap) { wrench.visible = true; wrench.position.set(TAP.x + 0.1, 1.08, TAP.z - 0.12); wrench.rotation.set(0, 0, -0.3 + Math.sin(seg(t, TM.pidkrutyv, TM.kapaie) * PI * 3) * 0.5); }
  inHand(heroGasket, hst.r === 'hold' && ((hv && t >= TM.prokladka - 0.05 && t < TM.mahazyn - 0.1) || !hv), 0.42, hyHold + 0.06, 0.12);
  inHand(phone, hv && hst.r === 'hold' && t >= TM.vyklykaly - 0.12 && t < TM.maister - 0.1, 0.42, hyHold + 0.1, 0.12);
  dripFrom(heroDrops, hp, hv && (t < RW0 || (t >= TM.netoi + 0.25 && t < TM.teper - 0.1)), t, 0.6);
  // --- сусід знизу, мокрий
  const ns = NBA.at(t), nbOn = nbVis(t), np = nbPos(t);
  applyCard(nb, ns, np, cp, { visible: nbOn, clampY: 0.9 });
  dripFrom(nbDrops, np, nbOn, t, 0.7);
  // --- майстер
  const ps = PL.at(t), plOn = plVis(t);
  applyCard(pl, ps, plPos(t), cp, { visible: plOn });
  plWrench.visible = plOn && ps.r === 'hold'; if (plWrench.visible) { plWrench.position.copy(cardPoint(pl, 0.42, 0.89, 0.12)); plWrench.rotation.set(0, pl.grp.rotation.y, 1.3); }
  // --- їжак-терка з відром: у холодному початку й наприкінці
  const hg = hogHome.hog, faceCam = (p) => Math.atan2(cp.x - p.x, cp.z - p.z);
  const hogOn = t < RW0 || t >= TM.yizhak - 0.1; hg.visible = hogOn; bucket.visible = hogOn;
  if (hogOn) { const k = t < RW0 ? 1 : backOut(seg(t, TM.yizhak - 0.1, TM.yizhak + 0.2)); bucket.position.copy(BUCKET); bucket.scale.setScalar(Math.max(0.01, k)); hg.position.copy(HOGP); hg.scale.setScalar(0.9 * Math.max(0.01, k));
    hg.rotation.y = Math.atan2(-(cp.z - HOGP.z), cp.x - HOGP.x) + 0.3 + (t > TM.pro - 0.1 && t < TM.pro + 0.7 ? 0.3 * Math.sin((t - TM.pro) * 14) : 0); }
  hogHome.look(0, 0.3);
  dustHome(t);
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.2 ? 0.0012 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
