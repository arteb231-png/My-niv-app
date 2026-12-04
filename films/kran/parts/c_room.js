// ================= серія 7: кухонний куток із краном, вода, двері для сусіда й майстра =================
const SINK = V(1.22, 0, -1.4), DOORH = V(-2.05, 0, -1.9), NBP = V(-2.3, 0, -2.6), SIT = V(0.6, 0, -0.88), PLUMB = V(1.62, 0, -1.45), HSIDE = V(0.75, 0, -1.25);
const TOP = 0.775, TBL = V(0.6, 0, -0.35), TAP = V(2.0, 1.18, -2.17), HOGB = V(2.05, 0, -1.5);
const mr = rng(71);
const G = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; return g; };
let drop, trickle, fount = [], puddle, parts = [], wrench, laptop, bucket, nbDrops = [], sparkle, valve, slippers = [];
{
  const R = 2.9;
  D.wall(living, { x: 0.1, z: 3.7, ry: PI, w: 7.6, h: R, base: '#e8dcc4', trim: '#6a4a32', panel: '#7a6a9a' });
  patternPlane(living, 0.1, 0.98, R - 0.07, 3.697, 7.6, PI, wallpaperTex, 0.42);
  D.shelf(living, { x: 2.3, z: 3.45, w: 1.0, h: 2.0, kind: 'home' }).rotation.y = PI;
  D.plant(living, { x: -1.6, z: 3.35, size: 1.4, kind: 'leafy' });
  D.lampShade(living, { x: 0.6, y: 2.5, z: -0.35, color: 0xe8d8b8, light: false });
  [[-1.7, 2.25, 'frame'], [-0.2, 2.35, 'frame'], [-1.35, 1.65, 'calendar'], [-0.35, 1.75, 'note']].forEach(([x, y, kind]) => D.poster(living, { x, y, z: -2.385, w: kind === 'note' ? 0.22 : 0.36, h: kind === 'note' ? 0.22 : 0.44, kind }));
  // стіл, стільці, ноутбук
  const tb = G(TBL.x, 0, TBL.z); living.add(tb);
  mesh(RB(1.15, 0.05, 0.72, 0.02), std(0x8a5a32, { map: D.worn('#8a5a32', { w: 256, h: 160, stains: 10, scratches: 50, edge: 0 }) }), 0, TOP - 0.025, 0, tb);
  [[-0.5, -0.29], [0.5, -0.29], [-0.5, 0.29], [0.5, 0.29]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.06, TOP - 0.05, 0.06), std(0x5a3a22), x, (TOP - 0.05) / 2, z, tb));
  shadowAll(tb);
  const chair = (x, z, ry) => { const ch = G(x, 0, z, ry); living.add(ch); mesh(RB(0.42, 0.04, 0.42, 0.02), std(0x7a4a2a), 0, 0.44, 0, ch); mesh(RB(0.42, 0.5, 0.04, 0.02), std(0x7a4a2a), 0, 0.72, -0.2, ch); [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([x2, z2]) => mesh(new THREE.BoxGeometry(0.035, 0.42, 0.035), std(0x5a3a22), x2, 0.21, z2, ch)); shadowAll(ch); };
  chair(SIT.x, SIT.z - 0.12, 0); chair(TBL.x - 0.85, TBL.z, PI / 2 - 0.2);
  D.scatter(tb, { x: -0.3, y: TOP, z: 0.15, w: 0.4, d: 0.3, n: 3, kinds: ['mug', 'papers', 'pen'] });
  laptop = makeLaptop(scene, TBL.x + 0.05, TOP, TBL.z - 0.05, PI, true);
  // інструменти на столі: ящик
  { const g = G(TBL.x + 0.42, TOP, TBL.z + 0.15, 0.3); living.add(g); mesh(RB(0.36, 0.14, 0.18, 0.02), std(0xc8302a, { roughness: 0.4 }), 0, 0.07, 0, g); mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 14, PI), std(0x2a2a2e), 0, 0.14, 0, g); shadowAll(g); }
  // холодильник
  const fr = G(3.3, 0, -1.2, -PI / 2); living.add(fr);
  mesh(RB(0.62, 1.75, 0.6, 0.06), std(0xf4f2ec, { roughness: 0.35 }), 0, 0.875, 0, fr);
  mesh(new THREE.BoxGeometry(0.6, 0.012, 0.01), std(0xc8ccd4), 0, 1.2, 0.305, fr);
  mesh(new THREE.BoxGeometry(0.03, 0.35, 0.03), std(0xc8ccd4, { metalness: 0.7 }), -0.24, 1.42, 0.32, fr);
  for (let k = 0; k < 9; k++) { const m = mesh(new THREE.BoxGeometry(0.05 + (k % 3) * 0.02, 0.05 + (k % 2) * 0.02, 0.012), std(['#c8302a', '#f2c52a', '#2f6ab8', '#3a8a4a', '#e87a9a'][k % 5]), -0.15 + (k % 3) * 0.13, 1.35 + Math.floor(k / 3) * 0.1, 0.31, fr); m.rotation.z = (k - 4) * 0.1; }
  shadowAll(fr);
  // капці (потім пливуть по калюжі)
  [[1.5, -0.4], [1.8, -0.2]].forEach(([x, z], k) => { const s = mesh(RB(0.12, 0.06, 0.27, 0.02), std(0x8a5ab8, { roughness: 0.95 }), x, 0.03, z, scene); s.rotation.y = 0.3 + k * 0.5; s.castShadow = true; slippers.push(s); });
  // вішалка біля дверей
  { const h = G(-1.55, 0, -2.3); living.add(h); mesh(new THREE.BoxGeometry(0.6, 0.06, 0.04), std(0x6a4226), 0, 1.75, 0, h); mesh(RB(0.36, 0.85, 0.12, 0.05), std(0x3f7a5a, { roughness: 0.95 }), -0.12, 1.3, 0.05, h); mesh(RB(0.24, 0.16, 0.24, 0.08), std(0xe0a030, { roughness: 0.95 }), 0.17, 1.82, 0.05, h); shadowAll(h); }
  // ---- кухонний куток під вікном: шафки, мийка, кран, сушарка, полиця з банками
  const kc = G(2.525, 0, -2.1); living.add(kc);
  mesh(RB(2.05, 0.86, 0.6, 0.02), std(0xe8e0d0, { map: D.worn('#e8e0d0', { w: 256, h: 128, stains: 5, scratches: 10, edge: 0.3 }) }), 0, 0.43, 0, kc);
  for (let k = 0; k < 4; k++) { mesh(new THREE.PlaneGeometry(0.46, 0.7), std(0x6a9aa8, { roughness: 0.5 }), -0.765 + k * 0.51, 0.42, 0.301, kc); mesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), std(0xc8ccd4, { metalness: 0.8 }), -0.765 + k * 0.51, 0.72, 0.32, kc); }
  mesh(RB(2.1, 0.04, 0.64, 0.01), std(0x9a9a92, { roughness: 0.35 }), 0, 0.88, 0.0, kc);
  mesh(new THREE.BoxGeometry(0.52, 0.015, 0.38), std(0x5a5e66, { metalness: 0.6, roughness: 0.3 }), -0.525, 0.902, 0.02, kc);
  const tap = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 8), std(0xc8ccd4, { metalness: 0.9, roughness: 0.2 }), -0.525, 1.05, -0.24, kc);
  const sp = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), std(0xc8ccd4, { metalness: 0.9, roughness: 0.2 }), -0.525, 1.19, -0.16, kc); sp.rotation.x = PI / 2;
  const rack = G(0.45, 0.9, -0.05); kc.add(rack); mesh(new THREE.BoxGeometry(0.42, 0.03, 0.3), std(0xc8ccd4, { metalness: 0.7 }), 0, 0.015, 0, rack);
  for (let k = 0; k < 5; k++) { const p = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.014, 18), std(k % 2 ? 0xf4f2ec : 0x8ac0d8, { roughness: 0.3 }), -0.16 + k * 0.08, 0.12, 0, rack); p.rotation.z = PI / 2 - 0.15; }
  const ket = G(0.85, 0.9, -0.1); kc.add(ket); mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.2, 18), std(0xc8302a, { roughness: 0.3 }), 0, 0.1, 0, ket); mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14, PI), std(0x2a2a2e), 0, 0.22, 0, ket);
  D.scatter(kc, { x: 0.2, y: 0.9, z: 0.05, w: 0.3, d: 0.3, n: 2, kinds: ['jar', 'bottle'] });
  shadowAll(kc);
  patternPlane(living, 2.525, 0.9, 1.08, -2.397, 2.05, 0, tileTex, 0.18);
  patternPlane(living, 3.12, 1.08, 1.75, -2.397, 0.86, 0, tileTex, 0.18);
  const ush = G(3.12, 1.9, -2.28); living.add(ush); mesh(new THREE.BoxGeometry(0.8, 0.03, 0.22), std(0x8a5a32), 0, 0, 0, ush); D.scatter(ush, { x: 0, y: 0.015, z: 0, w: 0.7, d: 0.1, n: 4, kinds: ['jar', 'mug'] });
  const towel = mesh(new THREE.PlaneGeometry(0.22, 0.34), std(0xd8402a, { side: THREE.DoubleSide, roughness: 0.95, map: canvasTex(32, 64, (c) => { c.fillStyle = '#d8402a'; c.fillRect(0, 0, 32, 64); c.fillStyle = '#f4f0e8'; for (let k = 0; k < 64; k += 12) c.fillRect(0, k, 32, 4); }) }), 2.85, 0.62, -1.79, living); towel.castShadow = true;
  // вентиль під мийкою (дверцята шафки відчинені)
  valve = G(1.72, 0.32, -1.76); scene.add(valve); { const pp = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), std(0xc8ccd4, { metalness: 0.8 }), 0, 0, -0.04, valve); pp.rotation.x = PI / 2; } { const w = new THREE.Group(); w.position.z = 0.03; valve.add(w); mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 14), std(0xd8302a, { roughness: 0.4 }), 0, 0, 0, w); mesh(new THREE.BoxGeometry(0.09, 0.012, 0.012), std(0xd8302a), 0, 0, 0, w); mesh(new THREE.BoxGeometry(0.012, 0.09, 0.012), std(0xd8302a), 0, 0, 0, w); valve.userData.wheel = w; } shadowAll(valve);
  // другий вентиль (гаряча вода) — «не той кран»
  { const v2 = G(2.28, 0.32, -1.76); scene.add(v2); const w = new THREE.Group(); w.position.z = 0.03; v2.add(w); mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 14), std(0x2f6ab8, { roughness: 0.4 }), 0, 0, 0, w); mesh(new THREE.BoxGeometry(0.09, 0.012, 0.012), std(0x2f6ab8), 0, 0, 0, w); mesh(new THREE.BoxGeometry(0.012, 0.09, 0.012), std(0x2f6ab8), 0, 0, 0, w); valve.userData.wheel2 = w; shadowAll(v2); }
  // розібраний кран на стільниці: ручка, гайка, стара прокладка
  [[2.3, -1.98, 'handle'], [2.42, -1.92, 'nut'], [2.52, -2.0, 'gasket'], [2.6, -1.9, 'screw']].forEach(([x, z, k]) => { const g = G(x, 0.905, z, mr() * 3); scene.add(g);
    if (k === 'handle') { mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 10), std(0xc8ccd4, { metalness: 0.9, roughness: 0.2 }), 0, 0.02, 0, g); mesh(new THREE.BoxGeometry(0.1, 0.015, 0.02), std(0xc8ccd4, { metalness: 0.9 }), 0, 0.045, 0, g); }
    else if (k === 'nut') mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.025, 6), std(0xd8b84a, { metalness: 0.8, roughness: 0.3 }), 0, 0.012, 0, g);
    else if (k === 'gasket') mesh(new THREE.TorusGeometry(0.022, 0.008, 6, 14), std(0x2a2a2e, { roughness: 0.9 }), 0, 0.008, 0, g).rotation.x = PI / 2;
    else mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.05, 6), std(0xc8ccd4, { metalness: 0.8 }), 0, 0.006, 0, g).rotation.z = PI / 2;
    shadowAll(g); parts.push(g); });
}
// вода: крапля, цівка, фонтан, калюжа
const waterM = new THREE.MeshStandardMaterial({ color: 0x9ad8ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.88, emissive: 0x3a7ab8, emissiveIntensity: 0.55 });
drop = mesh(new THREE.SphereGeometry(0.012, 10, 8), waterM, TAP.x, TAP.y, TAP.z, scene); drop.scale.y = 1.4;
const jet = mesh(new THREE.CylinderGeometry(0.05, 0.03, 1, 12), waterM, TAP.x, 0, TAP.z, scene);
const splash = mesh(new THREE.CircleGeometry(0.35, 24), new THREE.MeshStandardMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.6, roughness: 0.05 }), TAP.x, 2.88, TAP.z + 0.05, scene); splash.rotation.x = PI / 2;
trickle = mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.28, 8), waterM, TAP.x, TAP.y - 0.14, TAP.z, scene);
for (let k = 0; k < 150; k++) { const s = mesh(new THREE.SphereGeometry(0.02 + mr() * 0.03, 8, 6), waterM, 0, 0, 0, scene); s.userData = { ph: mr(), a: (mr() - 0.5) * 2.4, v: 0.8 + mr() * 0.5 }; fount.push(s); }
puddle = mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x4a9ae0, roughness: 0.22, metalness: 0.2, transparent: true, opacity: 0.78, emissive: 0x1a4a7a, emissiveIntensity: 0.25 }), 1.6, 0.006, -1.4, scene); puddle.rotation.x = -PI / 2; puddle.receiveShadow = true;
for (let k = 0; k < 16; k++) { const s = mesh(new THREE.SphereGeometry(0.012, 8, 6), waterM, 0, 0, 0, scene); s.userData = { ph: mr(), x: (mr() - 0.5) * 0.5, z: (mr() - 0.5) * 0.15 }; nbDrops.push(s); }
// розвідний ключ (у руці або на крані)
wrench = new THREE.Group(); { mesh(RB(0.22, 0.03, 0.015, 0.008), std(0x9aa0aa, { metalness: 0.85, roughness: 0.3 }), 0.08, 0, 0, wrench); const hd = mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 12, PI * 1.4), std(0x9aa0aa, { metalness: 0.85, roughness: 0.3 }), -0.04, 0, 0, wrench); hd.rotation.z = PI * 0.3; mesh(RB(0.12, 0.034, 0.02, 0.01), std(0xc8302a), 0.13, 0, 0, wrench); } shadowAll(wrench); scene.add(wrench);
bucket = new THREE.Group(); { mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.24, 18, 1, true), std(0x3a8ad8, { roughness: 0.4, side: THREE.DoubleSide }), 0, 0.12, 0, bucket); mesh(new THREE.CircleGeometry(0.1, 18), std(0x2a6ab8), 0, 0.005, 0, bucket).rotation.x = -PI / 2; mesh(new THREE.CircleGeometry(0.12, 18), waterM, 0, 0.16, 0, bucket).rotation.x = -PI / 2; mesh(new THREE.TorusGeometry(0.13, 0.006, 6, 18, PI), std(0x9aa0aa, { metalness: 0.8 }), 0, 0.24, 0, bucket); } shadowAll(bucket); scene.add(bucket);
const hogHome = makeHedgehog(); hogHome.hog.scale.setScalar(0.9);
const phone = new THREE.Group(); phone.scale.setScalar(1.6); mesh(RB(0.07, 0.14, 0.012, 0.006), std(0x1a1a1e, { roughness: 0.2 }), 0, 0, 0, phone); mesh(new THREE.PlaneGeometry(0.06, 0.12), new THREE.MeshBasicMaterial({ color: 0x8ad0ff }), 0, 0, 0.007, phone); shadowAll(phone); scene.add(phone);
const dustHome = D.dust(scene, { center: V(0.5, 1.3, -0.8), size: V(4.0, 1.6, 2.5), n: 70 });
const sparkTex = canvasTex(64, 64, (g) => { g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4, r = k % 2 ? 8 : 30; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); });
sparkle = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, color: 0xfff4c0 })); sparkle.position.set(TAP.x + 0.04, TAP.y + 0.04, TAP.z + 0.06); scene.add(sparkle);
// екран ноутбука: відео «40 хвилин» китайською
let vidKey = '';
function drawVideo(t) {
  const k = 'v' + Math.floor(t * 6); if (k === vidKey) return; vidKey = k;
  sg.fillStyle = '#16161a'; sg.fillRect(0, 0, 640, 400);
  sg.fillStyle = '#e8dcc4'; sg.fillRect(20, 20, 600, 300);
  sg.fillStyle = '#9aa0aa'; sg.fillRect(330, 60, 40, 200); sg.fillRect(250, 60, 200, 30); sg.fillStyle = '#5a5e66'; sg.fillRect(338, 260, 24, 40);
  const hx = 200 + Math.sin(t * 3) * 30; sg.fillStyle = '#f0c8a0'; sg.beginPath(); sg.arc(hx, 200 + Math.sin(t * 5) * 10, 30, 0, 7); sg.fill(); sg.fillRect(hx - 8, 210, 16, 70);
  sg.strokeStyle = '#2a1d17'; sg.lineWidth = 6; sg.lineCap = 'round'; const r = rng(3);
  for (let c = 0; c < 6; c++) { const x0 = 60 + c * 90, y0 = 30; for (let s = 0; s < 4; s++) { sg.beginPath(); const a = r() * 3; sg.moveTo(x0 + r() * 40, y0 + r() * 30 + 10); sg.lineTo(x0 + r() * 50, y0 + r() * 30 + 10); sg.stroke(); } }
  sg.fillStyle = '#d8302a'; sg.fillRect(20, 340, 600, 10); sg.fillStyle = '#444'; sg.fillRect(20 + 600 * 0.02, 340, 600 * 0.98, 10); sg.fillStyle = '#d8302a'; sg.beginPath(); sg.arc(32, 345, 9, 0, 7); sg.fill();
  sg.fillStyle = '#fff'; sg.font = FONT(26); sg.textAlign = 'left'; sg.fillText('0:47 / 40:00', 40, 385); sg.textAlign = 'right'; sg.fillText('⚙ 1.0×', 610, 385);
  scrTex.needsUpdate = true;
}
// ---- вода в часі
const LITRES = [[RW1, 0], [TM.kapaie, 0.1], [TM.rozibraty, 0.5], [TM.mahazyn, 2], [TM.video, 6], [TM.perekryv, 8], [TM.netoi + 0.1, 8], [TM.perekryv2 + 0.4, 240], [TM.pizno + 0.5, 340]];
const litresAt = (t) => t < RW0 ? pw(LITRES, RING_T) + t * 6 : t < RW1 ? pw(LITRES, RING_T) * (1 - smooth(seg(t, RW0 + 0.05, RW1 - 0.05))) : pw(LITRES, t);
// фонтан: 1 — на повну; у холодному початку — теж
const fountAt = (t) => t < RW0 ? 1 : t < RW1 ? 1 - smooth(seg(t, RW0, RW0 + 0.25)) : smooth(seg(t, TM.netoi - 0.05, TM.netoi + 0.15)) * (1 - smooth(seg(t, TM.perekryv2 + 0.15, TM.perekryv2 + 0.45)));
const trickleAt = (t) => t >= TM.rozibraty + 0.3 && t < TM.netoi + 0.1 && t >= RW1 ? (t >= TM.perekryv + 0.3 ? 0.5 : 1) : 0;
function updWater(t) {
  // крапля: до «підкрутив» — раз на 1.2 с, далі — раз на 0.4 с; після «тепер» — нема
  const dripOn = t >= RW1 && t < TM.rozibraty + 0.3, per = t < TM.kapaie - 0.1 ? 1.2 : 0.4;
  const du = ((t - RW1) % per) / per; drop.visible = dripOn;
  if (dripOn) { const fall = seg(du, 0.55, 0.85); drop.position.set(TAP.x, TAP.y - 0.02 - fall * fall * 0.26, TAP.z); const s = 0.5 + smooth(seg(du, 0, 0.55)) * 0.6; drop.scale.set(s, s * (1.2 + fall * 0.6), s); drop.visible = du < 0.85; }
  const tr = trickleAt(t); trickle.visible = tr > 0; trickle.scale.set(0.5 + tr, 1, 0.5 + tr); trickle.position.y = TAP.y - 0.14 + Math.sin(t * 30) * 0.004;
  const F = fountAt(t);
  jet.visible = F > 0.02; jet.scale.set(1 + 0.2 * Math.sin(t * 40), 1.7 * F, 1 + 0.2 * Math.sin(t * 37)); jet.position.y = TAP.y + 0.85 * F;
  splash.visible = F > 0.6; splash.scale.setScalar(0.6 + 0.4 * F + 0.08 * Math.sin(t * 23));
  fount.forEach((s) => { const d = s.userData, u = (t * d.v + d.ph) % 1; s.visible = F > 0.05;
    if (!s.visible) return;
    if (u < 0.3) { const k = u / 0.3; s.position.set(TAP.x + Math.sin(d.a * 3) * 0.02, TAP.y + k * 1.68 * F, TAP.z); }
    else { const k = (u - 0.3) / 0.7; s.position.set(TAP.x + Math.cos(d.a) * k * 1.4 * F, 2.86 * F + TAP.y * (1 - F) - k * k * 2.8 * F, TAP.z + 0.2 + Math.abs(Math.sin(d.a)) * k * 1.6 * F); if (s.position.y < 0.02) s.position.y = 0.02; } });
  // калюжа
  const L = litresAt(t), r = L < 0.05 ? 0 : 0.12 + Math.sqrt(L) * 0.11; puddle.visible = r > 0.01; puddle.scale.setScalar(Math.max(0.01, r)); puddle.position.y = 0.004 + Math.min(0.03, L / 340 * 0.03);
  const fl = L > 150 ? smooth(Math.min(1, (L - 150) / 100)) : 0;
  slippers.forEach((s, k) => { s.position.y = 0.025 + fl * (0.03 + 0.01 * Math.sin(t * 2 + k)); s.position.x = (k ? 1.8 : 1.5) + fl * 0.35 * Math.sin(t * 0.4 + k); s.rotation.y = 0.3 + k * 0.5 + fl * t * 0.3 * (k ? 1 : -1); });
  // розібраний кран: деталі на стільниці
  const pv = t < RW1 ? 1 : (t >= TM.rozibraty && t < TM.maister + 0.9) ? 1 : 0;
  parts.forEach((p, i) => { const a = TM.rozibraty + 0.1 + i * 0.12; const k = t < RW1 ? 1 : backOut(seg(t, a, a + 0.25)); p.visible = pv && k > 0.01; p.scale.setScalar(Math.max(0.01, k)); });
  // вентилі
  const w1 = t < RW1 ? 0 : smooth(seg(t, TM.perekryv2 - 0.05, TM.perekryv2 + 0.5)) * PI * 3;
  const w2 = t < RW1 ? PI * 2 : smooth(seg(t, TM.perekryv - 0.05, TM.perekryv + 0.6)) * PI * 2;
  valve.userData.wheel.rotation.z = w1; valve.userData.wheel2.rotation.z = w2;
  // кран сяє після майстра
  const sp = t >= TM.teper - 0.1 && t < TM.kapaie2 - 0.1; sparkle.visible = sp; if (sp) { const u = seg(t, TM.teper, TM.teper + 0.5); sparkle.scale.setScalar(0.12 * Math.sin(Math.min(1, u) * PI) + 0.06 * Math.abs(Math.sin(t * 5))); sparkle.material.rotation = t * 2; }
}
// краплі з мокрих персонажів
function dripFrom(arr, p, on, t, w = 0.5) {
  arr.forEach((s) => { const d = s.userData; s.visible = on; if (!on) return; const u = (t * 1.3 + d.ph) % 1; s.position.set(p.x + d.x * w, p.y + 1.1 * (1 - u) * (0.4 + 0.6 * Math.abs(d.x) * 2), p.z + 0.12 + d.z); s.scale.set(1, 1.6, 1); });
}
const heroDrops = []; for (let k = 0; k < 12; k++) { const s = mesh(new THREE.SphereGeometry(0.012, 8, 6), waterM, 0, 0, 0, scene); s.userData = { ph: mr(), x: (mr() - 0.5) * 0.5, z: (mr() - 0.5) * 0.15 }; heroDrops.push(s); }
