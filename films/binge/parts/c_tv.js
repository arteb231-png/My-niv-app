
// ================= серія 4: телевізор, попкорн, чипси, пульт, будильник, світанок =================
const front = new THREE.Group(); living.add(front);
let tvLight, dawn, alarmScr, alarmPhone, remote, chipsBag;
const kernels = [];
{
  const R = 2.9;
  D.wall(living, { x: 0.1, z: 3.7, ry: PI, w: 7.6, h: R, base: '#e8dcc4', trim: '#6a4a32', panel: '#7a6a9a' });
  patternPlane(living, 0.1, 0.98, R - 0.07, 3.697, 7.6, PI, wallpaperTex, 0.42);
  // тумба й телевізор
  const st = new THREE.Group(); st.position.set(-0.2, 0, 3.25); st.rotation.y = PI; front.add(st);
  mesh(RB(1.8, 0.45, 0.45, 0.03), std(0x4a3a2a, { map: D.worn('#4a3a2a', { w: 256, h: 128, stains: 6, scratches: 30, edge: 0 }) }), 0, 0.225, 0, st);
  [-0.45, 0.45].forEach((x) => mesh(new THREE.PlaneGeometry(0.8, 0.32), std(0x3a2a1a), x, 0.23, 0.226, st));
  mesh(RB(1.5, 0.88, 0.06, 0.02), std(0x16161a, { roughness: 0.35, metalness: 0.4 }), 0, 1.05, 0, st);
  mesh(new THREE.PlaneGeometry(1.42, 0.8), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false, color: 0xd8d8d8 }), 0, 1.05, 0.032, st);
  mesh(new THREE.BoxGeometry(0.4, 0.03, 0.2), std(0x16161a), 0, 0.465, 0, st);
  mesh(new THREE.BoxGeometry(0.06, 0.15, 0.04), std(0x16161a), 0, 0.53, 0, st);
  D.scatter(st, { x: -0.6, y: 0.45, z: 0, w: 0.4, d: 0.3, n: 2, kinds: ['books', 'jar'] });
  mesh(RB(0.5, 0.12, 0.25, 0.03), std(0x2a2a2e), 0.55, 0.51, 0, st);   // приставка
  shadowAll(st);
  tvLight = new THREE.PointLight(0x9ab8ff, 2.5, 7, 1.4); tvLight.position.set(-0.2, 1.1, 2.6); scene.add(tvLight);
  D.shelf(front, { x: 2.3, z: 3.45, w: 1.0, h: 2.0, kind: 'home' }).rotation.y = PI;
  D.plant(front, { x: -1.6, z: 3.35, size: 1.4, kind: 'leafy' });
  D.poster(front, { x: 1.3, y: 1.7, z: 3.68, w: 0.5, h: 0.65, kind: 'frame' }).rotation.y = PI;
  D.lampShade(living, { x: -0.2, y: 2.55, z: 0.6, color: 0xe8d8b8, light: false });
  // світанок у вікні (поверх нічного краєвиду)
  dawn = mesh(new THREE.PlaneGeometry(1.12, 0.98), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, map: canvasTex(256, 224, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8ac0e8'); g.addColorStop(0.6, '#f8d8a8'); g.addColorStop(1, '#f8a870'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff2c0'; c.beginPath(); c.arc(170, 170, 28, 0, 7); c.fill(); c.fillStyle = '#6a7a8a'; for (let k = 0; k < 8; k++) c.fillRect(k * 32, 180 - (k * 37) % 60, 28, 60); }) }), 1.9, 1.65, -2.345, living);
  // попкорн у мисці (тане), пакет чипсів
  const bowl = new THREE.Group(); bowl.position.set(-0.7, 0.45, -0.78); living.add(bowl);
  mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, PI * 2, PI / 2, PI / 2), std(0xc8302a, { side: THREE.DoubleSide, roughness: 0.5 }), 0, 0.12, 0, bowl);
  const kr = rng(7);
  for (let k = 0; k < 34; k++) { const a = kr() * PI * 2, r = Math.sqrt(kr()) * 0.11; kernels.push(mesh(new THREE.DodecahedronGeometry(0.022, 0), std(0xfff4d0, { roughness: 0.9 }), Math.cos(a) * r, 0.05 + kr() * 0.07 + (0.11 - r) * 0.4, Math.sin(a) * r, bowl)); }
  shadowAll(bowl);
  chipsBag = new THREE.Group(); chipsBag.position.set(-0.32, 0.45, -0.7); chipsBag.rotation.y = -0.3; living.add(chipsBag);
  mesh(RB(0.2, 0.26, 0.07, 0.03), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.3, map: sign('ЧИПСИ', 0.2, 0.26, '#e8b82a', '#c8302a', 40) }), 0, 0.13, 0, chipsBag);
  shadowAll(chipsBag);
  // пульт
  remote = new THREE.Group(); mesh(RB(0.05, 0.16, 0.022, 0.01), std(0x1a1a1e, { roughness: 0.4 }), 0, 0, 0, remote); mesh(new THREE.CircleGeometry(0.008, 10), new THREE.MeshBasicMaterial({ color: 0xd8302a }), 0, 0.055, 0.012, remote); scene.add(remote);
  // будильник — телефон на бічному столику
  alarmPhone = new THREE.Group(); alarmPhone.position.set(-1.62, 0.575, -1.72); alarmPhone.rotation.y = 0.4; living.add(alarmPhone);
  mesh(RB(0.08, 0.012, 0.16, 0.006), std(0x1a1a1e), 0, 0.006, 0, alarmPhone);
  alarmScr = mesh(new THREE.PlaneGeometry(0.07, 0.15), new THREE.MeshBasicMaterial({ color: 0x111111, toneMapped: false }), 0, 0.0125, 0, alarmPhone); alarmScr.rotation.x = -PI / 2;
  // ковдра на дивані
  mesh(RB(0.9, 0.05, 0.6, 0.02), new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTex(128, 128, (c) => { c.fillStyle = '#5a7ab8'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#f2e8d0'; for (let k = 0; k < 8; k++) { c.beginPath(); c.arc((k * 47) % 128, (k * 71) % 128, 9, 0, 7); c.fill(); } }) }), SOFA.x - 0.75, SOFA.seat + 0.03, SOFA.z + 0.1, living).rotation.y = -0.2;
}
sofaEyes.forEach(({ white, pup, lidM }) => { white.visible = pup.visible = lidM.visible = false; });
