// ================= HUD =================
const hud = document.getElementById('hud'); hud.width = W; hud.height = H; const hctx = hud.getContext('2d');
const pill = (x, y, w, h, fill = 'rgba(255,250,240,0.95)') => { hctx.fillStyle = fill; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.004; hctx.beginPath(); hctx.roundRect(x, y, w, h, h / 2); hctx.fill(); hctx.stroke(); };
const txt = (s, x, y, px, col = '#2a1d17', al = 'center') => { hctx.fillStyle = col; hctx.font = FONT(Math.round(px)); hctx.textAlign = al; hctx.textBaseline = 'middle'; hctx.fillText(s, x, y); };
function star(x, y, r, col = '#f2c52a') { hctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, rr = k % 2 ? r * 0.45 : r; hctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } hctx.closePath(); hctx.fillStyle = col; hctx.fill(); hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = r * 0.12; hctx.stroke(); }
function namePill(t, t0, t1, cx, cy, name, col) {
  if (t < t0 || t >= t1) return; const p = backOut(seg(t, t0, t0 + 0.3)) * (1 - smooth(seg(t, t1 - 0.2, t1)));
  hctx.save(); hctx.translate(cx, cy); hctx.scale(p, p); hctx.rotate(cx < W / 2 ? -0.06 : 0.06);
  const w = W * 0.36, h = H * 0.06; pill(-w / 2, -h / 2, w, h, col); txt(name, 0, h * 0.04, h * 0.5, '#fff'); star(w / 2 - h * 0.1, -h / 2, h * 0.28); hctx.restore();
}
function card(t, t0, t1, cy, w, h, draw, tilt = -0.02) {
  if (t < t0 || t >= t1) return; const p = backOut(seg(t, t0, t0 + 0.3)) * (1 - smooth(seg(t, t1 - 0.2, t1)));
  hctx.save(); hctx.translate(W / 2, cy); hctx.scale(p, p); hctx.rotate(tilt);
  hctx.fillStyle = 'rgba(255,248,232,0.97)'; hctx.strokeStyle = '#8a5a32'; hctx.lineWidth = H * 0.005; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, H * 0.02); hctx.fill(); hctx.stroke();
  draw(w, h); hctx.restore();
}
function drawPanels(t) {
  namePill(t, TM.kiro - 0.05, TM.tse - 0.1, W * 0.3, H * 0.16, 'КІРА', '#e8357a');
  namePill(t, TM.miro - 0.05, TM.tse - 0.1, W * 0.7, H * 0.16, 'МІРА', '#2f8ab8');
  // табличка «Святий Миколай»
  if (t >= TM.tse - 0.05 && t < TM.pryishov - 0.1) { const p = backOut(seg(t, TM.tse - 0.05, TM.tse + 0.25)) * (1 - smooth(seg(t, TM.pryishov - 0.3, TM.pryishov - 0.1))); hctx.save(); hctx.translate(W / 2, H * 0.62); hctx.scale(p, p); const w = W * 0.66, h = H * 0.065; pill(-w / 2, -h / 2, w, h, '#c8302a'); txt('СВЯТИЙ МИКОЛАЙ', 0, h * 0.04, h * 0.42, '#fff4d0'); star(-w / 2 + h * 0.1, -h * 0.45, h * 0.25); star(w / 2 - h * 0.1, -h * 0.45, h * 0.25); hctx.restore(); }
  // сувій добрих справ
  card(t, TM.chemni - 0.1, TM.obiim - 0.1, H * 0.6, W * 0.7, H * 0.2, (w, h) => {
    txt('ДОБРІ СПРАВИ', 0, -h * 0.37, h * 0.1, '#c8302a');
    [['ЧЕМНІ', TM.chemni], ['ДІЛИЛИСЯ ІГРАШКАМИ', TM.dilylysia], ['ЇЛИ КАШКУ', TM.kashku]].forEach(([s, a], i) => { const y = -h * 0.15 + i * h * 0.19; txt(s, -w * 0.4, y, h * 0.085, t >= a ? '#2a1d17' : '#b8a890', 'left'); if (t >= a) { const k = backOut(seg(t, a, a + 0.25)); hctx.save(); hctx.translate(w * 0.36, y); hctx.scale(k, k); star(0, 0, h * 0.07); hctx.restore(); } });
  });
  // назви на подарунках
  namePill(t, TM.kiry - 0.05, TM.miry - 0.08, W * 0.5, H * 0.1, 'ДЛЯ КІРИ', '#e8357a');
  namePill(t, TM.miry - 0.05, TM.pomichnyk - 0.1, W * 0.5, H * 0.1, 'ДЛЯ МІРИ', '#2f8ab8');
  // фінальний титр
  if (t >= TM.zi - 0.05) {
    const p = backOut(seg(t, TM.zi - 0.05, TM.zi + 0.35)), wob = Math.sin(t * 3) * 0.02;
    hctx.save(); hctx.translate(W / 2, H * 0.115); hctx.scale(p, p); hctx.rotate(wob);
    const w = W * 0.8, h = H * 0.12; hctx.fillStyle = '#c8302a'; hctx.strokeStyle = '#2a1d17'; hctx.lineWidth = H * 0.005; hctx.beginPath(); hctx.roundRect(-w / 2, -h / 2, w, h, H * 0.03); hctx.fill(); hctx.stroke();
    hctx.fillStyle = '#e0b23a'; hctx.fillRect(-w / 2 + H * 0.01, h / 2 - H * 0.018, w - H * 0.02, H * 0.008);
    txt('ЗІ СВЯТОМ', 0, -h * 0.2, h * 0.27, '#fff4d0'); txt('МИКОЛАЯ!', 0, h * 0.17, h * 0.32, '#fff');
    for (let k = 0; k < 5; k++) star(-w / 2 + (k + 0.5) * w / 5, -h / 2 - H * 0.005, H * 0.012 * (1 + 0.3 * Math.sin(t * 5 + k)));
    hctx.restore();
    if (t >= TM.kiro2 - 0.1) { const q = backOut(seg(t, TM.kiro2 - 0.1, TM.kiro2 + 0.2)); hctx.save(); hctx.translate(W / 2, H * 0.215); hctx.scale(q, q); const w2 = W * 0.6, h2 = H * 0.06; pill(-w2 / 2, -h2 / 2, w2, h2); txt('КІРА  ♥  МІРА', 0, h2 * 0.04, h2 * 0.46, '#c8306a'); hctx.restore(); }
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
    hctx.lineWidth = fs * 0.24; hctx.strokeStyle = '#000'; hctx.strokeText(text.toUpperCase(), W / 2, H * 0.78);
    hctx.shadowColor = 'transparent'; hctx.fillStyle = '#fff'; hctx.fillText(text.toUpperCase(), W / 2, H * 0.78);
  }
}

// ================= кадр =================
const EYE = 2.09 * HM;
function render() {
  const t = tl.time();
  const f = V(CAM.fx, CAM.fy, CAM.fz);
  const breathe = Math.sin(t * 1.1) * 0.015, yaw = THREE.MathUtils.degToRad(CAM.yaw + Math.sin(t * 0.7) * 1.0);
  const cp = V(f.x + Math.sin(yaw) * CAM.dist * (1 + breathe), f.y + CAM.h, f.z + Math.cos(yaw) * CAM.dist * (1 + breathe));
  cp.y = Math.max(cp.y, EYE * 0.7);
  camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(f.x, Math.min(f.y, cp.y), f.z);
  camera.rotateZ(THREE.MathUtils.degToRad(CAM.roll + Math.sin(t * 0.9) * 0.5));
  camFill.position.set(cp.x, cp.y + 0.6, cp.z);
  // --- ніч (гірлянда, місяць) → ранок
  const day = smooth(seg(t, MORN - 0.1, MORN + 0.5)) * (t >= TM.obiim - 0.1 && t < MORN ? 0 : 1), night = 1 - day;
  key.position.copy(f).add(V(-4, 6, 5)); key.target.position.copy(f);
  key.intensity = 0.65 + 0.6 * day; key.color.set(day > 0.5 ? 0xfff0d8 : 0xb8c4ff);
  hemi.intensity = 0.7 + 0.45 * day; hemi.color.set(day > 0.5 ? 0xfff4e8 : 0xc8d0ff);
  camFill.intensity = 1.3 + 0.4 * day; camFill.color.set(0xffd8b0);
  floorLampL.intensity = 2.5 + 1.5 * night; hallLight.intensity = 0.4;
  grade.uniforms.night.value = 0.15 + 0.55 * night; grade.uniforms.dim.value = night * 0.2;
  grade.uniforms.rw.value = 0; grade.uniforms.seed.value = 0;
  clockHome(night > 0.5 ? 2.0 + t / 60 : 8.0 + t / 60);
  garland.forEach((m, k) => { m.material.emissiveIntensity = 0.8 + 1.2 * (0.5 + 0.5 * Math.sin(t * 3 + k * 1.3)); });
  treeLights.forEach((m, k) => { m.material.emissiveIntensity = 0.6 + 1.0 * (0.5 + 0.5 * Math.sin(t * 2.2 + k * 2.1)); });
  snow.forEach((s) => { const d = s.userData, u = (t * d.v + d.ph) % 1; s.position.set(1.9 + d.x + Math.sin(t + d.ph * 9) * 0.03, 2.2 - u * 1.1, -2.34); s.scale.setScalar(d.s); });
  // --- Миколай
  const ms = MY.at(t), mp = myPos(t), mv = myVis(t);
  const appear = backOut(seg(t, 0.0, 0.35)); applyCard(my, ms, mp, cp, { visible: mv, mul: t < 0.35 ? Math.max(0.01, appear) : 1 });
  burst(sparks, V(MYKC.x, 1.1, MYKC.z + 0.1), t, 0.0, 0.9, 0.7, 0.08);
  sack.visible = mv && (t < TM.vse - 0.1 || t >= TM.rostit - 0.1); if (sack.visible) sack.position.copy(cardPoint(my, 0.85, 0, 0.1)).setY(0);
  // --- дівчатка: сплять / обіймаються / ранок
  const sleeping = girlsSleep(t), ks = KI.at(t), mis = MI.at(t), kp = kiPos(t), mp2 = miPos(t);
  const gvis = t < TM.vse - 0.1 || t >= TM.obiim - 0.1;
  applyCard(ki, ks, kp, cp, { visible: gvis, clampY: sleeping ? 0.1 : undefined });
  applyCard(mi, mis, mp2, cp, { visible: gvis, clampY: sleeping ? 0.1 : undefined });
  zzz(cardPointL(ki, 0.2, 2.6, 0.1, ks.lean), sleeping && gvis && t > TM.pryishov - 0.1, t, 0.08, 0, 3);
  zzz(cardPointL(mi, 0.2, 2.6, 0.1, mis.lean), sleeping && gvis && t > TM.pryishov - 0.1, t + 0.7, 0.08, 3, 6);
  // сердечка, коли обіймаються / «любіть одна одну»
  const hugOn = (t >= TM.obiim - 0.1 && t < MORN) || (t >= TM.liubit - 0.05 && t < TM.zi - 0.05), hc = V((kp.x + mp2.x) / 2, 0.75, kp.z + 0.1);
  hearts.forEach((s) => { const d = s.userData, u = (t * 0.6 + d.ph) % 1; s.visible = hugOn; if (hugOn) { s.position.set(hc.x + d.x + Math.sin(t * 2 + d.ph * 6) * 0.04, hc.y + u * 0.55, hc.z); s.scale.setScalar(0.07 * Math.sin(u * PI) + 0.02); } });
  // --- подушки підстрибують, подарунки вилітають; потім — у руках
  gifts.forEach((gf, i) => {
    const b = gf.b, cardG = i ? mi : ki, st = i ? mis : ks, a = TM.podarunky - 0.1 + i * 0.12;
    const out = t >= a ? backOut(seg(t, a, a + 0.4)) : 0, hop = t >= TM.podushky && t < a + 0.4 ? Math.abs(Math.sin((t - TM.podushky) * 9)) * 0.05 : 0;
    b.pil.position.y = MATT + 0.04 + hop + 0.1 * Math.min(1, out); b.pil.rotation.z = 0.12 - 0.5 * Math.min(1, out);
    gf.g.visible = t >= MORN; if (!gf.g.visible) return;
    if (st.r === 'hold' && t >= (i ? TM.miry : TM.kiry) - 0.08) { gf.g.position.copy(cardPoint(cardG, 0, 0.95, 0.12)); gf.g.rotation.set(0, cardG.grp.rotation.y, 0); gf.g.scale.setScalar(0.85); }
    else { gf.g.position.lerpVectors(gf.home, gf.out, Math.min(1.2, out)); gf.g.position.y += Math.sin(Math.min(1, out) * PI) * 0.25; gf.g.rotation.set(0, (1 - Math.min(1, out)) * 3 + 0.2, 0); gf.g.scale.setScalar(Math.max(0.01, Math.min(1, out * 1.3))); }
  });
  burst(sparks.slice(0, 15), gifts[0].out, t, TM.podarunky, 0.9, 0.5, 0.06);
  if (t > TM.podarunky + 0.12) burst(sparks.slice(15), gifts[1].out, t, TM.podarunky + 0.12, 0.9, 0.5, 0.06);
  // --- їжачок-помічник: заходить із кошиком цукерок; морква летить сніговику на ніс
  const hg = hogHome.hog, hogOn = t >= TM.pomichnyk - 0.1 && t < TM.rostit - 0.1 || t >= TM.zi - 0.05;
  hg.visible = hogOn; candy.visible = hogOn && t < TM.rostit - 0.1;
  if (hogOn) { const wk = t < TM.rostit ? smooth(seg(t, TM.pomichnyk - 0.1, TM.yizhachok + 0.5)) : 1; const hp = t >= TM.zi - 0.05 ? V(-0.65, 0, -0.55) : V(-2.2 + 1.3 * wk, 0, -0.65); hp.y = Math.abs(Math.sin(t * 9)) * 0.02 * (wk < 1 ? 1 : 0); hg.position.copy(hp); hg.rotation.y = Math.atan2(-(cp.z - hp.z), cp.x - hp.x) * (wk < 1 ? 0 : 1) + (wk < 1 ? 0 : 0.2); candy.position.copy(hp).add(V(-0.02, 0.15, 0)); }
  hogHome.look(0, 0.4);
  const cf = seg(t, TM.snihovyka - 0.05, TM.snihovyka + 0.55), nose = SNOWP.clone().add(V(0, 0.25, 0.08));
  carrot.visible = t >= TM.morkvu - 0.05 && t < TM.rostit - 0.1 || t >= TM.rostit - 0.1;
  if (carrot.visible) { if (t < TM.snihovyka - 0.05) { const up = backOut(seg(t, TM.morkvu - 0.05, TM.morkvu + 0.3)); carrot.position.copy(hg.position).add(V(0.05, 0.25 + 0.1 * up, 0)); carrot.scale.setScalar(up * 2.2); carrot.rotation.set(0, 0, Math.sin(t * 4) * 0.3); } else { const e = smooth(cf); carrot.position.lerpVectors(V(SNOWP.x - 0.5, SNOWP.y - 0.2, SNOWP.z + 0.4), nose, e); carrot.position.y += Math.sin(e * PI) * 0.2; carrot.scale.setScalar(1); carrot.rotation.set(0, 0, (1 - e) * 6); } }
  burst(sparks.slice(0, 10), nose, t, TM.snihovyka + 0.5, 0.7, 0.2, 0.04);
  dustHome(t);
  bokeh.uniforms.focus.value = cp.distanceTo(f); bokeh.uniforms.aperture.value = CAM.dist > 3 ? 0.0003 : (CAM.dist < 1.2 ? 0.0012 : 0.0006);
  composer.render();
  drawSubs(t);
}
const renderAll = render;
