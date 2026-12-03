
// ================= думки-бульбашки =================
const thoughtNight = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex((g, w) => {
  g.fillStyle = '#1a2240'; g.fillRect(0, 0, w, 200); g.fillStyle = '#f2e8b0'; g.beginPath(); g.arc(300, 50, 18, 0, 7); g.fill(); g.fillStyle = '#1a2240'; g.beginPath(); g.arc(308, 44, 16, 0, 7); g.fill();
  g.fillStyle = '#2f5a5a'; g.fillRect(40, 120, 200, 50); g.fillRect(40, 95, 200, 30); g.fillStyle = '#3a6a6a'; g.fillRect(30, 110, 22, 60); g.fillRect(228, 110, 22, 60);
  g.fillStyle = '#9aa0aa'; g.fillRect(110, 120, 80, 8); g.fillRect(118, 70, 64, 50); g.fillStyle = '#bfe6ff'; g.fillRect(122, 74, 56, 42);
  g.fillStyle = '#2f8a4a'; g.fillRect(128, 98, 44, 12); g.fillStyle = '#fff'; g.font = FONT(9); g.textAlign = 'center'; g.fillText('КУПИТИ', 150, 107);
  g.fillStyle = 'rgba(190,230,255,0.25)'; g.beginPath(); g.moveTo(118, 70); g.lineTo(60, 160); g.lineTo(240, 160); g.lineTo(182, 70); g.fill();
  g.fillStyle = '#f2c52a'; g.font = FONT(30); g.fillText('03:07', 290, 160);
}), transparent: true, depthWrite: false, color: 0xd0c8b8 }));
const thoughtHog = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex((g, w) => {
  g.fillStyle = '#e8f2ff'; g.fillRect(0, 0, w, 200); g.fillStyle = '#9aa0aa'; g.fillRect(70, 40, 220, 130); g.fillStyle = '#ffffff'; g.fillRect(80, 48, 200, 112);
  g.fillStyle = '#2a1d17'; g.font = FONT(16); g.textAlign = 'center'; g.fillText('ЇЖАК-ТЕРКА', 180, 74);
  g.fillStyle = '#2f8a4a'; g.beginPath(); g.roundRect(120, 100, 120, 36, 10); g.fill(); g.fillStyle = '#fff'; g.font = FONT(18); g.fillText('КУПИТИ', 180, 125);
  g.fillStyle = '#9aa0aa'; g.beginPath(); g.ellipse(230, 140, 22, 18, -0.4, 0, 7); g.fill(); g.fillStyle = '#6a6e78'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(212 + k * 11, 124 - Math.abs(k - 1.5) * 3, 6, 0, 7); g.fill(); }
  g.fillStyle = '#d8302a'; g.font = FONT(22); g.fillText('✓', 300, 60);
}), transparent: true, depthWrite: false, color: 0xd0c8b8 }));
[thoughtNight, thoughtHog].forEach((s) => { s.visible = false; scene.add(s); });
