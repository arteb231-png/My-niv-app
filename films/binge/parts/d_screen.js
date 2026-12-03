
// ================= екран телевізора «ДИВИСЬ+» (і в кадрі, і панеллю згори) =================
const EPN = [[0, 1], [9.0, 2], [TM.tretia, 3], [15.0, 4], [16.9, 5], [TM.ostannia, 6], [TM.tochno, 7], [24.0, 8], [26.0, 9], [TM.chetvertiy, 10]];
const epAt = (t) => { let n = 1; for (const [a, k] of EPN) if (t >= a) n = k; return n; };
function fig(g, x, y, s, col, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha *= o.alpha ?? 1;
  g.fillStyle = col; g.beginPath(); g.moveTo(-30, 90); g.lineTo(-22, 10); g.lineTo(22, 10); g.lineTo(30, 90); g.fill();
  g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(0, -10, 20, 0, 7); g.fill();
  g.fillStyle = '#2a1d17'; g.beginPath(); g.arc(0, -16, 20, PI, 0); g.fill();
  const ey = o.shock ? 5 : 3; g.fillStyle = '#111'; g.beginPath(); g.arc(-7, -8, ey, 0, 7); g.arc(7, -8, ey, 0, 7); g.fill();
  if (o.shock) { g.beginPath(); g.ellipse(0, 4, 5, 7, 0, 0, 7); g.fill(); }
  if (o.crown) { g.fillStyle = '#f2c52a'; g.beginPath(); g.moveTo(-16, -30); g.lineTo(-16, -44); g.lineTo(-8, -36); g.lineTo(0, -48); g.lineTo(8, -36); g.lineTo(16, -44); g.lineTo(16, -30); g.fill(); }
  if (o.patch) { g.fillStyle = '#111'; g.fillRect(-14, -12, 12, 8); g.fillRect(-20, -16, 40, 2); }
  g.restore();
}
function dog(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#c89a5a'; g.beginPath(); g.ellipse(0, 40, 46, 26, 0, 0, 7); g.fill(); g.beginPath(); g.arc(34, 0, 24, 0, 7); g.fill();
  g.fillStyle = '#8a6a3a'; g.beginPath(); g.ellipse(18, -6, 8, 18, 0.3, 0, 7); g.ellipse(50, -6, 8, 18, -0.3, 0, 7); g.fill();
  [-30, -10, 14, 32].forEach((lx) => g.fillRect(lx - 5, 56, 10, 26));
  g.fillStyle = '#111'; g.beginPath(); g.arc(28, -2, 3.5, 0, 7); g.arc(42, -2, 3.5, 0, 7); g.arc(36, 10, 5, 0, 7); g.fill();
  g.fillStyle = '#f2c52a'; g.beginPath(); g.moveTo(20, -22); g.lineTo(20, -36); g.lineTo(28, -28); g.lineTo(35, -40); g.lineTo(42, -28); g.lineTo(50, -36); g.lineTo(50, -22); g.fill();
  g.restore();
}
function episodeBg(g, n, t) {
  const pal = [['#2a2050', '#6a4a8a'], ['#203a50', '#4a7a9a'], ['#3a2a20', '#8a5a3a'], ['#1a3a2a', '#4a8a5a']][n % 4];
  const gr = g.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]); g.fillStyle = gr; g.fillRect(0, 0, 640, 400);
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.moveTo(380, 300); [[380, 160], [410, 160], [410, 130], [430, 110], [450, 130], [450, 180], [500, 180], [500, 120], [520, 100], [540, 120], [540, 300]].forEach(([x, y]) => g.lineTo(x, y)); g.fill();
  g.fillStyle = 'rgba(255,240,200,0.8)'; g.beginPath(); g.arc(120 + n * 30, 70, 26, 0, 7); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 300, 640, 100);
}
function chrome(g, n, t, prog = true) {
  g.fillStyle = '#d8302a'; g.font = FONT(22); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('ДИВИСЬ+', 18, 14);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = FONT(18); g.textAlign = 'right'; g.fillText('«ЗАМОК ТАЄМНИЦЬ» · С1 · Е' + n, 622, 16);
  if (prog) { g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(20, 378, 600, 6); g.fillStyle = '#d8302a'; g.fillRect(20, 378, 600 * ((t * 0.13 + n * 0.37) % 1), 6); }
}
function bigText(g, s, y, px, col = '#fff') { g.font = FONT(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = px * 0.18; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeText(s, 320, y); g.fillStyle = col; g.fillText(s, 320, y); }
let tvKey = '', tvTint = 0x9ab8ff;
function drawTV(t) {
  const n = epAt(t), k = Math.floor(t * 15); if (k === tvKey) return; tvKey = k; const g = sg;
  g.save(); tvTint = 0x9ab8ff;
  if (t < TM.seriya) { episodeBg(g, n, t); fig(g, 220, 200, 1.3, '#6a3a8a', { crown: true }); fig(g, 330, 205, 1.25, '#2a6a8a'); chrome(g, n, t); }
  else if (t < TM.nastupna) { episodeBg(g, n, t); const z = 1.3 + seg(t, TM.seriya, TM.naytsik) * 1.4; fig(g, 320, 190, z, '#6a3a8a', { crown: true, shock: t >= TM.naytsik - 0.3 }); g.fillStyle = `rgba(200,20,20,${0.35 * seg(t, TM.naytsik - 0.3, TM.naytsik + 0.2)})`; g.fillRect(0, 0, 640, 400); if (t >= TM.naytsik) bigText(g, 'ДАЛІ БУДЕ…', 330, 54); chrome(g, n, t, false); tvTint = t >= TM.naytsik ? 0xff6a5a : 0x9ab8ff; }
  else if (t < TM.vstyh) {
    g.fillStyle = '#0a0a10'; g.fillRect(0, 0, 640, 400); g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = FONT(14); g.textAlign = 'center';
    for (let i = 0; i < 14; i++) { const y = 400 - ((t - TM.nastupna) * 60 + i * 30) % 440; g.fillText(['РЕЖИСЕР', 'СЦЕНАРИСТ', 'КНЯЗЬ', 'СОБАКА', 'КНЯГИНЯ', 'МУЗИКА'][i % 6], 150, y); }
    const left = Math.max(0, 5 - Math.floor(Math.max(0, t - TM.nastupna - 0.3) / 0.6)); const cx = 450, cy = 200;
    g.fillStyle = '#2a2a3a'; g.beginPath(); g.roundRect(320, 90, 260, 220, 20); g.fill(); g.fillStyle = '#fff'; g.font = FONT(22); g.fillText('НАСТУПНА СЕРІЯ', cx, 125);
    g.strokeStyle = '#d8302a'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy + 20, 55, -PI / 2, -PI / 2 + PI * 2 * (left / 5)); g.stroke(); g.font = FONT(64); g.textBaseline = 'middle'; g.fillText(String(left), cx, cy + 22);
  }
  else if (t < TM.znyk) { episodeBg(g, n, t); const sw = Math.sin(t * 3) * 10; fig(g, 200 + sw, 205, 1.25, ['#6a3a8a', '#8a3a3a', '#3a6a3a'][n % 3], { crown: n % 2 === 0 }); fig(g, 340 - sw, 200, 1.3, '#2a6a8a', { shock: (n % 3) === 1 }); chrome(g, n, t); tvTint = [0x9ab8ff, 0xffb070, 0x9affb0][n % 3]; }
  else if (t < TM.khtos2) { episodeBg(g, n, t); fig(g, 320, 200, 1.4, '#6a3a8a', { alpha: 1 - seg(t, TM.znyk - 0.1, TM.znyk + 0.35) }); g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(320 + Math.cos(i) * 60 * seg(t, TM.znyk, TM.khtos2), 220 + Math.sin(i * 2) * 50, 6, 0, 7); g.fill(); } bigText(g, 'ЗНИК!', 340, 44); chrome(g, n, t); }
  else if (t < TM.khtos3) { episodeBg(g, n, t); g.fillStyle = 'rgba(255,255,200,0.5)'; g.fillRect(0, 0, 640, 400); fig(g, 320, 200, 1.4 * backOut(seg(t, TM.khtos2, TM.khtos2 + 0.3)), '#6a3a8a', { patch: true }); bigText(g, 'ПОВЕРНУВСЯ!', 340, 44); chrome(g, n, t); tvTint = 0xfff0b0; }
  else if (t < TM.brat) { episodeBg(g, n, t); fig(g, 260, 200, 1.3, '#6a3a8a', { patch: true, shock: true }); fig(g, 380, 200, 1.3, '#6a3a8a', { patch: true, shock: true }); bigText(g, 'БРАТ?!', 340, 50, '#f2c52a'); chrome(g, n, t); }
  else if (t < TM.chetvertiy) { episodeBg(g, n, t); dog(g, 280, 190, 1.6 * backOut(seg(t, TM.brat, TM.brat + 0.3))); if (t >= TM.sobakoyu - 0.1) bigText(g, 'БРАТ = СОБАКА', 345, 44, '#f2c52a'); chrome(g, n, t); tvTint = 0xffd890; }
  else if (t < TM.shostiy) {
    episodeBg(g, n, t); fig(g, 240, 205, 1.25, '#3a6a3a'); fig(g, 360, 200, 1.3, '#2a6a8a'); chrome(g, n, t, false);
    const on = backOut(seg(t, TM.spytav - 0.1, TM.spytav + 0.25)); g.fillStyle = `rgba(0,0,0,${0.6 * Math.min(1, on)})`; g.fillRect(0, 0, 640, 400);
    if (on > 0.01) { g.translate(320, 200); g.scale(on, on); g.fillStyle = '#f4f2f0'; g.beginPath(); g.roundRect(-220, -120, 440, 240, 24); g.fill(); g.fillStyle = '#2a1d17'; g.font = FONT(36); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ви ще дивитесь?', 0, -55);
      const pressed = t >= TM.tak - 0.05, glow = pressed ? 1 + 0.08 * Math.sin(seg(t, TM.tak - 0.05, TM.tak + 0.3) * PI) : 1;
      g.save(); g.scale(glow, glow); g.fillStyle = pressed ? '#2f8a4a' : '#5a5a6a'; g.beginPath(); g.roundRect(-190, 10, 170, 70, 16); g.fill(); g.fillStyle = '#fff'; g.font = FONT(32); g.fillText('ТАК', -105, 46); g.restore();
      g.fillStyle = '#c8c8cc'; g.beginPath(); g.roundRect(20, 10, 170, 70, 16); g.fill(); g.fillStyle = '#2a1d17'; g.fillText('НІ', 105, 46); }
    tvTint = t >= TM.tak - 0.05 ? 0x9affb0 : 0xe0e8ff;
  }
  else if (t < TM.sezon) { episodeBg(g, n, t); g.fillStyle = '#f2c52a'; for (let i = 0; i < 10; i++) { const a = i * 0.63 + t, r = 40 + ((t * 80 + i * 20) % 120); g.beginPath(); g.arc(320 + Math.cos(a) * r, 150 + Math.sin(a) * r * 0.6, 5, 0, 7); g.fill(); } fig(g, 320, 210, 1.3, '#6a3a8a', { crown: true }); dog(g, 420, 230, 0.8); chrome(g, n, t); tvTint = 0xffd890; }
  else if (t < TM.vrantsi) { g.fillStyle = '#0a0a10'; g.fillRect(0, 0, 640, 400); bigText(g, 'КІНЕЦЬ', 160, 64); bigText(g, '1 СЕЗОНУ', 235, 44, '#d8302a'); g.fillStyle = 'rgba(255,255,255,0.5)'; g.font = FONT(16); g.fillText('10 серій · 7 годин 03 хв', 320, 300); tvTint = 0x8a8aa0; }
  else {
    const gr = g.createLinearGradient(0, 0, 640, 400); gr.addColorStop(0, '#1a1a2a'); gr.addColorStop(1, '#4a2a4a'); g.fillStyle = gr; g.fillRect(0, 0, 640, 400);
    chrome(g, 2, t, false); bigText(g, '«ЗАМОК ТАЄМНИЦЬ»', 120, 40); bigText(g, 'СЕЗОН 2', 185, 56, '#f2c52a'); g.fillStyle = '#fff'; g.font = FONT(24); g.fillText('ПРЕМ\'ЄРА У П\'ЯТНИЦЮ', 320, 240);
    const ok = t >= TM.chekaye - 0.05, p = ok ? backOut(seg(t, TM.chekaye - 0.05, TM.chekaye + 0.25)) : 1;
    g.save(); g.translate(320, 315); g.scale(p, p); g.fillStyle = ok ? '#2f8a4a' : '#d8302a'; g.beginPath(); g.roundRect(-130, -30, 260, 60, 30); g.fill(); g.fillStyle = '#fff'; g.font = FONT(26); g.fillText(ok ? 'НАГАДАЮ ✓' : 'НАГАДАТИ', 0, 2); g.restore();
    tvTint = 0xd0a8ff;
  }
  g.restore(); scrTex.needsUpdate = true;
}
