
const thoughtHog = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex((g, w) => {
  g.fillStyle = '#2a2040'; g.fillRect(0, 0, w, 200); g.fillStyle = '#16161a'; g.fillRect(70, 40, 150, 100); g.fillStyle = '#4a2a6a'; g.fillRect(78, 47, 134, 86);
  g.fillStyle = '#f2c52a'; g.font = FONT(22); g.textAlign = 'center'; g.fillText('СЕЗОН 2', 145, 98);
  g.fillStyle = '#f4f2f0'; g.fillRect(240, 50, 90, 90); g.fillStyle = '#d8302a'; g.fillRect(240, 50, 90, 24); g.fillStyle = '#fff'; g.font = FONT(16); g.fillText('ПТ', 285, 68);
  g.fillStyle = '#2a1d17'; g.font = FONT(34); g.fillText('5', 285, 120); g.strokeStyle = '#d8302a'; g.lineWidth = 5; g.beginPath(); g.ellipse(285, 108, 30, 26, 0, 0, 7); g.stroke();
}), transparent: true, depthWrite: false, color: 0xd0c8b8 }));
thoughtHog.visible = false; scene.add(thoughtHog);

