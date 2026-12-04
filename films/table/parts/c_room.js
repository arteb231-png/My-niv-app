// ================= серія 5: стіл, кухонний куток, шафа, безлад =================
const TABLE = V(0.6, 0, -0.9), SINK = V(1.2, 0, -1.38), WARD = V(-2.2, 0, 2.0), SEAT = V(-0.6, 0, 0.75), DOORP = V(-1.1, 0, -1.45), NBP = V(-2.3, 0, -2.6);
const TOP = 0.775, TBL = V(0.6, 0, -0.35), HOGP = V(0.62, TOP, -0.32), BOXH = 0.32;
const MESS = [];
const mr = rng(77);
// предмет безладу: у кадрі холодного початку лежить на base; у перемотці летить назад у from; в історії — з from на base у t0
function MS(o, t0, from, { dur = 0.45, arc = 0.35, spin = 2.5, stay = false } = {}) {
  scene.add(o); shadowAll(o);
  MESS.push({ o, t0, from, base: o.position.clone(), rb: o.rotation.clone(), dur, arc, spin, stay, ord: clamp(1 - t0 / 42, 0, 1) * 0.85 + mr() * 0.15 });
  return o;
}
const G = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; return g; };
const CLOTH = ['#c8302a', '#2f6ab8', '#f2c52a', '#3a8a4a', '#8a5ab8', '#e87a9a', '#f4f0e8', '#2a2a2e', '#e8843a'];
const pickC = () => CLOTH[Math.floor(mr() * CLOTH.length)];
function plateStack(g, n, col = '#f4f2ec') { for (let k = 0; k < n; k++) mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.018, 20), std(k % 3 === 2 ? '#e8d8b8' : col, { roughness: 0.3 }), (mr() - 0.5) * 0.015, 0.01 + k * 0.02, (mr() - 0.5) * 0.015, g); return g; }
function bowl(g, col, y = 0) { mesh(new THREE.SphereGeometry(0.08, 16, 8, 0, PI * 2, PI / 2, PI / 2), std(col, { side: THREE.DoubleSide, roughness: 0.35 }), 0, y + 0.08, 0, g); return g; }
function pot(g, y = 0) { mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.14, 20, 1, true), std(0x9aa0aa, { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }), 0, y + 0.07, 0, g); mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 20), std(0x7a8088, { metalness: 0.7 }), 0, y + 0.005, 0, g); [-1, 1].forEach((s) => mesh(new THREE.BoxGeometry(0.05, 0.015, 0.025), std(0x2a2a2e), s * 0.14, y + 0.12, 0, g)); return g; }
function cloth(g, col) {
  const k = mr();
  if (k < 0.45) { const m = mesh(new THREE.SphereGeometry(0.17, 12, 8), std(col, { roughness: 0.95 }), 0, 0.05, 0, g); m.scale.set(1.3, 0.42, 1); const m2 = mesh(new THREE.SphereGeometry(0.1, 10, 6), std(pickC(), { roughness: 0.95 }), 0.08, 0.1, 0.04, g); m2.scale.set(1.2, 0.5, 1); }
  else if (k < 0.8) { mesh(RB(0.42, 0.025, 0.46, 0.01), std(col, { roughness: 0.95 }), 0, 0.013, 0, g); [-1, 1].forEach((s) => { const sl = mesh(RB(0.12, 0.022, 0.3, 0.01), std(col, { roughness: 0.95 }), s * 0.28, 0.012, -0.08, g); sl.rotation.y = s * 0.5; }); }
  else { mesh(RB(0.34, 0.14, 0.22, 0.01), std(col === '#f4f0e8' ? '#c8a878' : '#e8dcc4', { roughness: 0.8 }), 0, 0.07, 0, g); mesh(new THREE.BoxGeometry(0.35, 0.02, 0.23), std(col), 0, 0.145, 0, g); }
  return g;
}
const photoTex = canvasTex(64, 80, (c) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, 64, 80); c.fillStyle = '#b89a6a'; c.fillRect(5, 5, 54, 54); c.fillStyle = '#8a6a4a'; c.beginPath(); c.arc(32, 30, 11, 0, 7); c.fill(); c.fillRect(20, 40, 24, 19); c.fillStyle = '#d8c8a0'; c.fillRect(5, 46, 54, 3); });
const photoTex2 = canvasTex(64, 80, (c) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, 64, 80); c.fillStyle = '#9ab0b8'; c.fillRect(5, 5, 54, 54); c.fillStyle = '#6a8a5a'; c.fillRect(5, 40, 54, 19); [[20, 32], [42, 30]].forEach(([x, y]) => { c.fillStyle = '#7a5a4a'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.fillRect(x - 6, y + 6, 12, 14); }); });
function album(g, col, open) {
  if (open) { [-1, 1].forEach((s) => { const p = mesh(new THREE.BoxGeometry(0.26, 0.015, 0.32), std(col), s * 0.135, 0.008, 0, g); p.rotation.z = s * 0.06; const pg = mesh(new THREE.PlaneGeometry(0.22, 0.28), new THREE.MeshStandardMaterial({ map: s < 0 ? photoTex : photoTex2, roughness: 0.6 }), s * 0.135, 0.017 + 0.008, 0, g); pg.rotation.x = -PI / 2; pg.rotation.y = -s * 0.06; }); }
  else { mesh(RB(0.28, 0.05, 0.34, 0.01), std(col, { roughness: 0.6 }), 0, 0.025, 0, g); mesh(new THREE.BoxGeometry(0.26, 0.04, 0.005), std(0xf4ecd8), 0.005, 0.025, 0.17, g); mesh(new THREE.PlaneGeometry(0.1, 0.06), std(0xf2c52a), 0, 0.0505, 0, g).rotation.x = -PI / 2; }
  return g;
}
function drill() {
  const g = new THREE.Group();
  mesh(RB(0.22, 0.09, 0.07, 0.03), std(0xf2b82a, { roughness: 0.5 }), 0, 0, 0, g);
  mesh(RB(0.06, 0.16, 0.06, 0.02), std(0x2a2a2e), -0.04, -0.11, 0, g);
  mesh(RB(0.09, 0.05, 0.08, 0.015), std(0x2a2a2e), -0.04, -0.2, 0, g);
  const ch = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.06, 12), std(0x3a3a3e, { metalness: 0.6 }), 0.14, 0, 0, g); ch.rotation.z = PI / 2;
  const bit = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 6), std(0xc8ccd4, { metalness: 0.8, roughness: 0.3 }), 0.22, 0, 0, g); bit.rotation.z = PI / 2;
  return g;
}
let sinkPile, foam = [], wardL, wardR, cup, hogHome, nbDrill, heroProp = {}, tableItems = [];
{
  const R = 2.9;
  // передня стіна (за камерою; видно на зворотних планах)
  D.wall(living, { x: 0.1, z: 3.7, ry: PI, w: 7.6, h: R, base: '#e8dcc4', trim: '#6a4a32', panel: '#7a6a9a' });
  patternPlane(living, 0.1, 0.98, R - 0.07, 3.697, 7.6, PI, wallpaperTex, 0.42);
  D.shelf(living, { x: 2.3, z: 3.45, w: 1.0, h: 2.0, kind: 'home' }).rotation.y = PI;
  D.plant(living, { x: -1.6, z: 3.35, size: 1.4, kind: 'leafy' });
  D.lampShade(living, { x: -0.2, y: 2.55, z: 0.6, color: 0xe8d8b8, light: false });
  [[-1.7, 2.25, 'frame'], [-0.2, 2.35, 'frame'], [-1.35, 1.65, 'calendar'], [-0.35, 1.75, 'note']].forEach(([x, y, kind]) => D.poster(living, { x, y, z: -2.385, w: kind === 'note' ? 0.22 : 0.36, h: kind === 'note' ? 0.22 : 0.44, kind }));

  // ---- СТІЛ (обідній), на ньому спершу — звичайний безлад
  const tb = G(TBL.x, 0, TBL.z); living.add(tb);
  mesh(RB(1.15, 0.05, 0.72, 0.02), std(0x8a5a32, { map: D.worn('#8a5a32', { w: 256, h: 160, stains: 10, scratches: 50, edge: 0 }) }), 0, TOP - 0.025, 0, tb);
  [[-0.5, -0.29], [0.5, -0.29], [-0.5, 0.29], [0.5, 0.29]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.06, TOP - 0.05, 0.06), std(0x5a3a22), x, (TOP - 0.05) / 2, z, tb));
  mesh(new THREE.BoxGeometry(1.05, 0.08, 0.04), std(0x5a3a22), 0, TOP - 0.09, 0.3, tb);
  shadowAll(tb);
  [[-0.62, 0.95], [0.62, 0.92]].forEach(([dx, dz], k) => { const ch = G(TBL.x + dx * 1.0, 0, TBL.z + (k ? -0.05 : 0.1), k ? -PI / 2 + 0.2 : PI / 2 - 0.15); living.add(ch); mesh(RB(0.42, 0.04, 0.42, 0.02), std(0x7a4a2a), 0, 0.46, 0, ch); mesh(RB(0.42, 0.5, 0.04, 0.02), std(0x7a4a2a), 0, 0.72, -0.2, ch); [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.035, 0.46, 0.035), std(0x5a3a22), x, 0.23, z, ch)); shadowAll(ch); });
  // безлад на столі: спершу стоїть, на «Усе — на підлозі» злітає вниз
  const TI = [[-0.38, -0.16, 'papers'], [-0.12, 0.17, 'books'], [0.2, -0.2, 'plate'], [0.38, 0.12, 'jar'], [0.42, -0.2, 'pen'], [-0.42, 0.18, 'bottle'], [0.02, -0.04, 'keys'], [0.18, 0.22, 'phone'], [-0.22, -0.05, 'mug'], [-0.02, 0.22, 'papers']];
  TI.forEach(([x, z, k], i) => { const g = G(0.15 + mr() * 1.15, 0, 0.15 + mr() * 0.6, mr() * 6); D.SMALL[k](g); tableItems.push(MS(g, 38.32 + i * 0.05, V(TBL.x + x, TOP, TBL.z + z), { dur: 0.5, arc: 0.3, spin: 4, stay: true })); });
  // чашка, яку треба помити
  cup = new THREE.Group(); D.SMALL.mug(cup); cup.position.set(TBL.x + 0.12, TOP, TBL.z - 0.12); shadowAll(cup); scene.add(cup);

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
  // гора в мийці
  sinkPile = G(2.0, 0.91, -2.08); scene.add(sinkPile);
  { let y = 0; for (let k = 0; k < 6; k++) { const g = G((mr() - 0.5) * 0.18, y, (mr() - 0.5) * 0.12, mr() * 3); sinkPile.add(g); const kind = k % 3; if (kind === 0) plateStack(g, 3 + Math.floor(mr() * 3), k % 2 ? '#8ac0d8' : '#f4f2ec'); else if (kind === 1) bowl(g, pickC()); else pot(g); g.rotation.z = (mr() - 0.5) * 0.5; y += 0.08; }
    const pan = G(0.1, 0.3, 0, 0.6); sinkPile.add(pan); mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.04, 20), std(0x2a2a2e, { roughness: 0.4 }), 0, 0, 0, pan); mesh(new THREE.BoxGeometry(0.25, 0.02, 0.03), std(0x2a2a2e), 0.25, 0.01, 0, pan); pan.rotation.z = 0.5;
    for (let k = 0; k < 3; k++) { const c = G(-0.15 + k * 0.12, 0.42 + k * 0.03, 0.05); sinkPile.add(c); D.SMALL.mug(c); c.rotation.z = (mr() - 0.5) * 1.2; }
    shadowAll(sinkPile); }
  const fm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, transparent: true, opacity: 0.9 });
  for (let k = 0; k < 18; k++) { const b = mesh(new THREE.SphereGeometry(0.02 + mr() * 0.035, 10, 8), fm, 2.0 + (mr() - 0.5) * 0.45, 0.93 + mr() * 0.12, -2.08 + (mr() - 0.5) * 0.3, scene); foam.push(b); }

  // ---- ШАФА біля лівої стіни (фасадом на +x)
  const wd = G(-3.12, 0, 1.1, PI / 2); living.add(wd);
  const wood = std(0xc89a6a, { map: D.worn('#c89a6a', { w: 128, h: 256, stains: 4, scratches: 20, edge: 0.2 }) }), dark = std(0x4a3426);
  mesh(new THREE.BoxGeometry(1.3, 2.1, 0.03), dark, 0, 1.05, -0.26, wd);
  [-1, 1].forEach((s) => mesh(new THREE.BoxGeometry(0.03, 2.1, 0.55), wood, s * 0.635, 1.05, 0, wd));
  [0.03, 2.08].forEach((y) => mesh(new THREE.BoxGeometry(1.3, 0.04, 0.55), wood, 0, y, 0, wd));
  [0.7, 1.55].forEach((y) => mesh(new THREE.BoxGeometry(1.24, 0.03, 0.52), wood, 0, y, 0, wd));
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 8), std(0xc8ccd4, { metalness: 0.8 }), 0, 1.45, 0, wd).rotation.z = PI / 2;
  for (let k = 0; k < 7; k++) { const h = mesh(RB(0.06, 0.6 + mr() * 0.3, 0.38, 0.02), std(pickC(), { roughness: 0.95 }), -0.5 + k * 0.16, 1.05, 0, wd); h.position.y = 1.43 - h.geometry.parameters.height / 2; }
  for (let k = 0; k < 5; k++) mesh(RB(0.22, 0.12 + mr() * 0.1, 0.4, 0.03), std(pickC(), { roughness: 0.95 }), -0.48 + k * 0.24, 1.65, 0, wd);
  for (let k = 0; k < 4; k++) mesh(RB(0.28, 0.2, 0.36, 0.01), std(k % 2 ? 0xd8c8a0 : 0xb89a6a), -0.45 + k * 0.3, 0.15, 0, wd);
  for (let k = 0; k < 4; k++) mesh(RB(0.28, 0.24, 0.4, 0.06), std(pickC(), { roughness: 0.95 }), -0.45 + k * 0.3, 0.42, 0, wd);
  const door = (s) => { const p = G(s * 0.65, 0, 0.275); wd.add(p); mesh(RB(0.645, 2.04, 0.03, 0.01), wood, -s * 0.3225, 1.05, 0.015, p); mesh(new THREE.BoxGeometry(0.02, 0.25, 0.025), std(0x2a2a2e, { metalness: 0.6 }), -s * 0.58, 1.1, 0.045, p); mesh(new THREE.PlaneGeometry(0.5, 1.2), std(0xb88a5a, { roughness: 0.6 }), -s * 0.3225, 1.15, 0.0315, p); return p; };
  wardL = door(-1); wardR = door(1);
  mesh(RB(0.5, 0.25, 0.4, 0.02), std(0xd8c8a0), -0.3, 2.23, 0, wd); mesh(RB(0.36, 0.18, 0.3, 0.02), std(0x8ab8c8), 0.3, 2.19, 0, wd);
  shadowAll(wd);
  D.poster(living, { x: -3.38, y: 1.75, z: -1.95, w: 0.3, h: 0.4, kind: 'frame' }).rotation.y = PI / 2;

  // ---- предмети безладу (кінцеве місце — на підлозі)
  const sinkFrom = V(2.0, 1.25, -2.05), wardFrom = V(-2.95, 1.3, 1.1), hallFrom = V(-2.3, 1.2, -3.2);
  // помиті тарілки — нема куди ставити, тож на підлогу
  [[2.35, -1.2, 6], [2.8, -0.95, 4], [3.2, -1.3, 7], [2.55, -0.5, 3], [3.05, -0.35, 5], [1.2, -1.15, 4], [2.05, -0.85, 0], [3.3, 0.25, 0]].forEach(([x, z, n], i) => {
    const g = G(x, 0, z, mr() * 3); if (n) plateStack(g, n, i % 2 ? '#f4f2ec' : '#8ac0d8'); else if (i === 6) pot(g); else bowl(g, pickC());
    if (i % 3 === 0) { const b = G(0.02, n * 0.02 + 0.01, 0); g.add(b); bowl(b, pickC()); }
    MS(g, 12.7 + i * 0.2, sinkFrom.clone(), { arc: 0.45 });
  });
  // одяг вибухає з шафи
  for (let i = 0; i < 16; i++) {
    let x, z; do { x = -2.75 + mr() * 1.55; z = 0.1 + mr() * 2.4; } while (Math.hypot(x - WARD.x, z - WARD.z) < 0.4 || Math.hypot(x - SEAT.x, z - SEAT.z) < 0.45);
    const g = G(x, 0, z, mr() * 6); cloth(g, pickC()); MS(g, 17.62 + mr() * 0.7, wardFrom.clone().add(V(0, mr() * 0.5, (mr() - 0.5) * 0.6)), { arc: 0.6 + mr() * 0.5, spin: 6 });
  }
  { const sock = G(-0.2, 2.36, 0.72, 0); mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.22, 10), std(0xc8302a, { roughness: 0.95 }), 0, 0, 0, sock); const ft = mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.1, 10), std(0xc8302a, { roughness: 0.95 }), 0.04, -0.12, 0, sock); ft.rotation.z = PI / 2; mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 10), std(0xf4f0e8), 0, 0.1, 0, sock); MS(sock, 18.0, wardFrom.clone(), { arc: 1.0, spin: 8 }); }
  { const sh = G(-1.05, 0.62, -1.45, 0.4); cloth(sh, '#2f6ab8'); sh.rotation.z = 0.3; MS(sh, 18.2, wardFrom.clone(), { arc: 0.9, spin: 7 }); }
  // центр кімнати — щоб у загальному плані хаос був скрізь
  [[0.05, -0.85, 5], [1.45, 0.35, 3], [-1.25, 1.75, 0], [0.95, 1.25, 4], [1.6, -0.45, 0]].forEach(([x, z, n], i) => { const g = G(x, 0, z, mr() * 3); if (n) plateStack(g, n, i % 2 ? '#8ac0d8' : '#f4f2ec'); else if (i === 2) pot(g); else bowl(g, pickC()); MS(g, 13.3 + i * 0.15, sinkFrom.clone(), { arc: 0.8 }); });
  [[-1.15, 0.05], [0.25, 1.55], [1.25, 0.85], [-0.2, -0.45], [0.65, 1.85], [-1.6, -0.15], [1.85, 1.6]].forEach(([x, z], i) => { const g = G(x, 0, z, mr() * 6); cloth(g, pickC()); MS(g, 17.7 + i * 0.09, wardFrom.clone(), { arc: 1.0, spin: 7 }); });
  // коробка з фото — на ній і сидить герой
  { const bx = G(SEAT.x, 0, SEAT.z - 0.04, 0.15); mesh(RB(0.5, BOXH, 0.4, 0.02), std(0xc8a878, { roughness: 0.85, map: sign('ФОТО', 0.5, BOXH, '#c8a878', '#6a3a1a', 60) }), 0, BOXH / 2, 0, bx); [-1, 1].forEach((s) => { const f = mesh(new THREE.BoxGeometry(0.5, 0.01, 0.2), std(0xb8986a), 0, BOXH + 0.06, s * 0.27, bx); f.rotation.x = s * 0.9; }); MS(bx, 20.7, V(-2.95, 1.85, 1.1), { arc: 0.4, spin: 1 }); }
  // розсипані фото й альбоми
  for (let i = 0; i < 14; i++) { const a = mr() * PI * 2, r = 0.32 + mr() * 0.8; const g = G(SEAT.x + Math.cos(a) * r, 0.003 + i * 0.0004, SEAT.z + Math.sin(a) * r * 0.8, mr() * 6); mesh(new THREE.PlaneGeometry(0.1, 0.125), new THREE.MeshStandardMaterial({ map: i % 2 ? photoTex : photoTex2, roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, g).rotation.x = -PI / 2; MS(g, 22.15 + i * 0.03, V(SEAT.x, 0.5, SEAT.z), { arc: 0.5, spin: 5 }); }
  const AL = ['#7a2a2a', '#2a4a7a', '#3a6a3a', '#8a6a2a', '#5a3a6a', '#2a2a2e', '#a84a2a', '#4a7a8a', '#7a5a3a', '#c8a050'];
  [[0.35, 0.45, 1], [-0.6, 0.55, 0], [0.75, -0.15, 1], [-0.75, -0.25, 0], [0.15, 0.85, 0], [-0.3, 0.95, 1], [0.95, 0.4, 0], [-1.05, 0.35, 1], [0.55, 1.05, 0], [-0.95, 1.0, 0]].forEach(([dx, dz, open], i) => {
    const g = G(SEAT.x + dx, 0.004, SEAT.z + dz, mr() * 6); album(g, AL[i], open);
    if (!open && i % 3 === 1) { const b = G(0, 0.05, 0, 0.4); g.add(b); album(b, AL[(i + 3) % 10], 0); }
    MS(g, i === 0 ? 23.05 : 23.78 + i * 0.12, wardFrom.clone(), { arc: 0.7, spin: 4 });
  });
  // дошки для полиці, кронштейни, рівень
  [[-1.0, -0.95, 0.2], [-0.75, -0.75, -0.15], [-1.25, -0.62, 0.5]].forEach(([x, z, r], i) => { const g = G(x, 0.016 + i * 0.03, z, r); mesh(RB(1.0, 0.03, 0.2, 0.01), std(0xd8b88a, { map: D.worn('#d8b88a', { w: 128, h: 32, stains: 2, scratches: 10, edge: 0 }) }), 0, 0, 0, g); MS(g, 31.8 + i * 0.15, hallFrom.clone(), { arc: 0.5, spin: 2 }); });
  { const g = G(-0.45, 0.02, -0.55, 0.7); mesh(RB(0.4, 0.04, 0.05, 0.01), std(0xf2c52a), 0, 0, 0, g); mesh(new THREE.BoxGeometry(0.05, 0.012, 0.02), std(0x7ad8a8, { emissive: 0x2a8a5a, emissiveIntensity: 0.4 }), 0, 0.022, 0, g); MS(g, 32.3, hallFrom.clone()); }
  // інструменти сусіда (лишаються після «розмов»)
  { const g = G(-1.35, 0.0, -0.3, 0.6); mesh(RB(0.45, 0.18, 0.22, 0.02), std(0xc8302a, { roughness: 0.4 }), 0, 0.09, 0, g); mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 14, PI), std(0x2a2a2e), 0, 0.18, 0, g); MS(g, 36.9, NBP.clone().add(V(0, 0.9, 0))); }
  { const g = drill(); g.position.set(-0.95, 0.045, -0.3); g.rotation.set(PI / 2, 0.8, 0); MS(g, 37.0, NBP.clone().add(V(0.3, 1.0, 0.2)), { spin: 4 }); }
  for (let i = 0; i < 10; i++) { const g = G(-1.1 + mr() * 0.5, 0.004, -0.2 + mr() * 0.4, mr() * 6); mesh(new THREE.CylinderGeometry(0.006, 0.002, 0.04, 6), std(0xc8ccd4, { metalness: 0.8 }), 0, 0, 0, g).rotation.z = PI / 2; MS(g, 37.1 + i * 0.02, NBP.clone().add(V(0, 0.9, 0)), { arc: 0.3 }); }
  // плед і подушки з дивана теж на підлозі
  { const g = G(0.25, 0.03, -1.05, 0.3); mesh(RB(0.34, 0.12, 0.3, 0.06), std(0xe8b84a, { roughness: 0.9 }), 0, 0.06, 0, g); MS(g, 38.5, V(-1.15, 0.7, -1.8)); }
  { const g = G(-0.15, 0.0, 1.55, -0.4); cloth(g, '#5a7ab8'); MS(g, 38.6, V(0.5, 0.6, -1.7)); }
}
// їжак-терка: стоїть на чистому столі
hogHome = makeHedgehog(); hogHome.hog.position.copy(HOGP); hogHome.hog.rotation.y = -PI / 2 + 0.3;
// речі в руках героя
heroProp.cup = new THREE.Group(); D.SMALL.mug(heroProp.cup); shadowAll(heroProp.cup); scene.add(heroProp.cup);
heroProp.sponge = new THREE.Group(); mesh(RB(0.11, 0.045, 0.07, 0.015), std(0xf2d84a, { roughness: 0.95 }), 0, 0, 0, heroProp.sponge); mesh(RB(0.11, 0.015, 0.07, 0.006), std(0x3a8a4a), 0, 0.028, 0, heroProp.sponge); scene.add(heroProp.sponge);
heroProp.photo = mesh(new THREE.PlaneGeometry(0.11, 0.135), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, scene);
heroProp.album = new THREE.Group(); { const a = G(0, 0, 0); heroProp.album.add(a); album(a, '#7a2a2a', 1); a.rotation.x = PI / 2 - 0.35; } scene.add(heroProp.album);
nbDrill = drill(); shadowAll(nbDrill); scene.add(nbDrill);
const dustHome = D.dust(scene, { center: V(0.0, 1.3, 0.0), size: V(4.0, 1.6, 3.0), n: 90 });
// хмарки пилу на «землетрусі» та «хаосі»
const puffTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(240,230,210,0.8)'); gr.addColorStop(1, 'rgba(240,230,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const puffs = []; for (let k = 0; k < 14; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { a: mr() * PI * 2, r: mr(), v: 0.6 + mr() * 0.8 }; scene.add(s); puffs.push(s); }
function updPuffs(t) {
  const evs = [[0.0, V(-0.2, 0.15, 0.4), 1.6], [TM.khaos, V(-2.5, 0.6, 1.2), 1.2], [TM.use, V(0.6, 0.2, 0.3), 1.0]];
  let ev = null; for (const e of evs) if (t >= e[0] - (e[0] === 0 ? 1 : 0) && t < e[0] + e[2]) ev = e;
  puffs.forEach((s) => { if (!ev) { s.visible = false; return; } const u = seg(t, ev[0] - (ev[0] === 0 ? 0.6 : 0), ev[0] + ev[2]), d = s.userData; s.visible = true;
    s.position.copy(ev[1]).add(V(Math.cos(d.a) * (0.3 + u * 1.2 * d.v), u * 0.5 * d.v, Math.sin(d.a) * (0.3 + u * 1.0 * d.v))); s.scale.setScalar(0.3 + u * 0.7); s.material.opacity = 0.45 * (1 - u) * smooth(Math.min(1, u * 6 + (ev[0] === 0 ? 1 : 0))); });
}
function updMess(t) {
  for (const m of MESS) {
    let u;
    if (t < RW0) u = 1;
    else if (t < RW1) { const a = RW0 + 0.04 + m.ord * (RW1 - RW0 - 0.26); u = 1 - smooth(seg(t, a, a + 0.2)); }
    else u = seg(t, m.t0, m.t0 + m.dur);
    const o = m.o;
    if (u <= 0) { if (m.stay) { o.visible = true; o.position.copy(m.from); o.rotation.copy(m.rb); o.scale.setScalar(1); } else o.visible = false; continue; }
    o.visible = true;
    const e = smooth(u), spin = (1 - e) * m.spin;
    o.position.lerpVectors(m.from, m.base, e); o.position.y += Math.sin(e * PI) * m.arc;
    o.rotation.set(m.rb.x + spin, m.rb.y + spin * 0.7, m.rb.z + spin * 0.3);
    o.scale.setScalar(m.stay ? 1 : Math.min(1, 0.25 + e * 1.5));
    if (t < 1.5) { const k = (1 - seg(t, 0.25, 1.5)) * 0.07; o.rotation.z += Math.sin(t * 47 + m.ord * 20) * k; o.position.y += Math.abs(Math.sin(t * 31 + m.ord * 9)) * k * 0.5; }
  }
}
