// ================= серія 6: квартира мами — стіл із клейонкою, килим, сервант, телевізор, антресоль, плита =================
const DOOR = V(-2.05, 0, -1.9), MDOOR = V(-1.15, 0, -1.62), SIT = V(0.6, 0, -0.88), MTAB = V(-0.12, 0, -0.78), MSIT = V(-0.1, 0, -0.55);
const TVP = V(2.55, 0, 1.6), ANT = V(-2.3, 0.45, -1.95), TOP = 0.775, TBL = V(0.6, 0, -0.35), SEATH = 0.46;
const STOVE = V(3.15, 1.02, -2.1), FRIDGE = V(3.3, 1.1, -1.0), ANTB = V(-2.3, 2.45, -2.2);
const MESS = [];
const mr = rng(66);
function MS(o, t0, from, { dur = 0.45, arc = 0.35, spin = 2.5, stay = false } = {}) {
  scene.add(o); shadowAll(o);
  MESS.push({ o, t0, from, base: o.position.clone(), rb: o.rotation.clone(), dur, arc, spin, stay, ord: clamp(1 - t0 / 46, 0, 1) * 0.85 + mr() * 0.15 });
  return o;
}
const G = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; return g; };
const plate = (g, y = 0, col = '#f4f2ec', r = 0.12) => { mesh(new THREE.CylinderGeometry(r, r * 0.78, 0.018, 22), std(col, { roughness: 0.3 }), 0, y + 0.009, 0, g); mesh(new THREE.TorusGeometry(r * 0.86, 0.006, 6, 24), std(0x3a6ab8), 0, y + 0.019, 0, g).rotation.x = PI / 2; return g; };
const bowlM = (g, soup, y = 0) => { mesh(new THREE.SphereGeometry(0.085, 18, 8, 0, PI * 2, PI / 2, PI / 2), std(0xf4f2ec, { side: THREE.DoubleSide, roughness: 0.3 }), 0, y + 0.085, 0, g); if (soup) { mesh(new THREE.CircleGeometry(0.078, 20), std(soup, { roughness: 0.25 }), 0, y + 0.07, 0, g).rotation.x = -PI / 2; } return g; };
// клітчаста сумка «челночниця»
const plaidTex = (a, b) => canvasTex(64, 64, (c) => { c.fillStyle = '#f4f0e8'; c.fillRect(0, 0, 64, 64); c.fillStyle = a; for (let k = 0; k < 64; k += 16) { c.fillRect(k, 0, 7, 64); } c.fillStyle = b; for (let k = 0; k < 64; k += 16) c.fillRect(0, k, 64, 7); c.globalAlpha = 0.5; c.fillStyle = a; for (let k = 0; k < 64; k += 16) c.fillRect(0, k, 64, 7); });
const PLAIDS = [plaidTex('#c8302a', '#2f4f9a'), plaidTex('#2f4f9a', '#3a8a4a'), plaidTex('#c8302a', '#3a3a3a')];
function bag(g, k = 0, s = 1) {
  const t = PLAIDS[k % 3].clone(); t.needsUpdate = true; t.repeat.set(2, 2); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  mesh(RB(0.42 * s, 0.34 * s, 0.22 * s, 0.05), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0.17 * s, 0, g);
  [-1, 1].forEach((q) => { const h = mesh(new THREE.TorusGeometry(0.07 * s, 0.01, 6, 14, PI), std(0x2a2a2e), q * 0.1 * s, 0.34 * s, 0, g); });
  mesh(new THREE.BoxGeometry(0.4 * s, 0.012, 0.012), std(0xc8ccd4, { metalness: 0.7 }), 0, 0.335 * s, 0.11 * s, g);
  return g;
}
function jar(g, fill, lid = '#e8c83a', s = 1) {
  mesh(new THREE.CylinderGeometry(0.07 * s, 0.07 * s, 0.2 * s, 16), new THREE.MeshStandardMaterial({ color: 0xe8f0ec, transparent: true, opacity: 0.55, roughness: 0.08 }), 0, 0.1 * s, 0, g);
  mesh(new THREE.CylinderGeometry(0.062 * s, 0.062 * s, 0.17 * s, 14), std(fill, { roughness: 0.4 }), 0, 0.09 * s, 0, g);
  mesh(new THREE.CylinderGeometry(0.06 * s, 0.065 * s, 0.03 * s, 14), std(lid, { metalness: 0.6, roughness: 0.3 }), 0, 0.215 * s, 0, g);
  return g;
}
function pickles(g) { jar(g, '#6a8a3a', '#c8ccd4', 1.7); for (let k = 0; k < 5; k++) { const c = mesh(new THREE.CapsuleGeometry(0.025, 0.1, 4, 8), std(0x4a7a2a), (k % 3 - 1) * 0.04, 0.12 + Math.floor(k / 3) * 0.12, (k % 2) * 0.03, g); c.rotation.z = 0.2 * (k - 2); } return g; }
const oilTex = canvasTex(128, 128, (c) => { c.fillStyle = '#f8f4ec'; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(200,48,42,0.75)'; for (let k = 0; k < 128; k += 32) { c.fillRect(k, 0, 16, 128); c.fillRect(0, k, 128, 16); } c.fillStyle = '#3a8a4a'; for (const [x, y] of [[24, 24], [88, 88], [88, 24], [24, 88]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } });
const carpetTex = canvasTex(256, 170, (c, w, h) => {
  c.fillStyle = '#8a1a1a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8c070'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); c.strokeStyle = '#1a2a5a'; c.lineWidth = 8; c.strokeRect(20, 20, w - 40, h - 40);
  c.fillStyle = '#1a2a5a'; c.beginPath(); c.moveTo(w / 2, 32); c.lineTo(w - 50, h / 2); c.lineTo(w / 2, h - 32); c.lineTo(50, h / 2); c.closePath(); c.fill();
  c.fillStyle = '#e8c070'; c.beginPath(); c.moveTo(w / 2, 52); c.lineTo(w - 80, h / 2); c.lineTo(w / 2, h - 52); c.lineTo(80, h / 2); c.closePath(); c.fill();
  c.fillStyle = '#c8302a'; c.beginPath(); c.arc(w / 2, h / 2, 18, 0, 7); c.fill();
  c.fillStyle = '#e8c070'; for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(36 + (k % 2) * (w - 72), 36 + Math.floor(k / 2) % 2 * (h - 72), 8, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,0.15)'; for (let k = 0; k < 400; k++) c.fillRect((k * 37) % w, (k * 53) % h, 2, 2);
});
let STOOL, tvScr, plug, foodSteam = [], antL, antR, hogBag, newsBub, newsTex = [], pharm, handBags = [], heroJar, momJar;
{
  const R = 2.9;
  D.wall(living, { x: 0.1, z: 3.7, ry: PI, w: 7.6, h: R, base: '#e8dcc4', trim: '#6a4a32', panel: '#7a6a9a' });
  patternPlane(living, 0.1, 0.98, R - 0.07, 3.697, 7.6, PI, wallpaperTex, 0.42);
  D.plant(living, { x: -1.6, z: 3.35, size: 1.4, kind: 'leafy' });
  D.lampShade(living, { x: 0.6, y: 2.5, z: -0.35, color: 0xe8b84a, light: false });
  // килим на стіні над диваном
  { const k = mesh(new THREE.PlaneGeometry(1.75, 1.15), new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.95 }), 0.15, 1.62, -2.38, living); k.receiveShadow = true; }
  // ---- стіл із клейонкою, стільці
  const tb = G(TBL.x, 0, TBL.z); living.add(tb);
  const ot = oilTex.clone(); ot.needsUpdate = true; ot.wrapS = ot.wrapT = THREE.RepeatWrapping; ot.repeat.set(3, 2);
  mesh(RB(1.22, 0.05, 0.78, 0.02), new THREE.MeshStandardMaterial({ map: ot, roughness: 0.3 }), 0, TOP - 0.025, 0, tb);
  [-1, 1].forEach((s) => { const sk = mesh(new THREE.PlaneGeometry(1.22, 0.12), new THREE.MeshStandardMaterial({ map: ot, roughness: 0.3, side: THREE.DoubleSide }), 0, TOP - 0.1, s * 0.392, tb); });
  [[-0.5, -0.29], [0.5, -0.29], [-0.5, 0.29], [0.5, 0.29]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.06, TOP - 0.05, 0.06), std(0x5a3a22), x, (TOP - 0.05) / 2, z, tb));
  shadowAll(tb);
  const chair = (x, z, ry) => { const ch = G(x, 0, z, ry); living.add(ch); mesh(RB(0.42, 0.04, 0.42, 0.02), std(0x7a4a2a), 0, SEATH - 0.02, 0, ch); mesh(RB(0.42, 0.5, 0.04, 0.02), std(0x7a4a2a), 0, 0.72, -0.2, ch); [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([x2, z2]) => mesh(new THREE.BoxGeometry(0.035, SEATH - 0.04, 0.035), std(0x5a3a22), x2, (SEATH - 0.04) / 2, z2, ch)); mesh(RB(0.36, 0.05, 0.36, 0.02), std(0xc8502a, { roughness: 0.95 }), 0, SEATH + 0.02, 0.01, ch); shadowAll(ch); };
  chair(SIT.x, SIT.z - 0.12, 0); chair(MSIT.x - 0.1, MSIT.z, PI / 2 - 0.2); chair(TBL.x + 0.85, TBL.z + 0.05, -PI / 2 + 0.15);
  // серветниця, хлібниця, сільничка — на столі завжди
  { const g = G(TBL.x - 0.38, TOP, TBL.z - 0.22); living.add(g); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), std(0xf4f0e8), 0, 0.04, 0, g); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 8), std(0xc8302a), 0.08, 0.03, 0, g); shadowAll(g); }
  // ---- кухонний куток: шафки, мийка, плита з каструлею, холодильник з магнітами
  const kc = G(2.525, 0, -2.1); living.add(kc);
  mesh(RB(2.05, 0.86, 0.6, 0.02), std(0xe8e0d0, { map: D.worn('#e8e0d0', { w: 256, h: 128, stains: 5, scratches: 10, edge: 0.3 }) }), 0, 0.43, 0, kc);
  for (let k = 0; k < 4; k++) { mesh(new THREE.PlaneGeometry(0.46, 0.7), std(0xb89a6a, { roughness: 0.5 }), -0.765 + k * 0.51, 0.42, 0.301, kc); mesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), std(0xc8ccd4, { metalness: 0.8 }), -0.765 + k * 0.51, 0.72, 0.32, kc); }
  mesh(RB(2.1, 0.04, 0.64, 0.01), std(0x8a8a82, { roughness: 0.35 }), 0, 0.88, 0.0, kc);
  mesh(new THREE.BoxGeometry(0.52, 0.015, 0.38), std(0x5a5e66, { metalness: 0.6, roughness: 0.3 }), -0.525, 0.902, 0.02, kc);
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 8), std(0xc8ccd4, { metalness: 0.9, roughness: 0.2 }), -0.525, 1.05, -0.24, kc);
  mesh(new THREE.BoxGeometry(0.6, 0.02, 0.5), std(0x1a1a1e, { roughness: 0.3 }), 0.62, 0.91, 0, kc);
  [[0.48, -0.1], [0.76, 0.1]].forEach(([x, z]) => mesh(new THREE.TorusGeometry(0.08, 0.008, 6, 20), std(0x6a6a6a), x, 0.925, z, kc).rotation.x = PI / 2);
  { const p = G(0.48, 0.92, -0.1); kc.add(p); mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.22, 20), std(0xd8302a, { roughness: 0.35 }), 0, 0.11, 0, p); mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.02, 20), std(0xc8c8c0, { metalness: 0.6 }), 0, 0.23, 0, p); mesh(new THREE.SphereGeometry(0.02, 8, 6), std(0x2a2a2e), 0, 0.25, 0, p); [-1, 1].forEach((s) => mesh(new THREE.BoxGeometry(0.05, 0.02, 0.03), std(0x2a2a2e), s * 0.16, 0.18, 0, p)); }
  { const p = G(0.78, 0.92, 0.1); kc.add(p); mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.05, 20), std(0x2a2a2e), 0, 0.025, 0, p); mesh(new THREE.BoxGeometry(0.22, 0.02, 0.03), std(0x5a3a22), 0.25, 0.04, 0, p); for (let k = 0; k < 4; k++) mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0x8a4a22, { roughness: 0.8 }), -0.06 + (k % 2) * 0.1, 0.055, -0.04 + Math.floor(k / 2) * 0.08, p).scale.set(1.3, 0.5, 1); }
  D.scatter(kc, { x: 0.0, y: 0.9, z: 0.05, w: 0.4, d: 0.3, n: 3, kinds: ['jar', 'bottle', 'mug'] });
  shadowAll(kc);
  patternPlane(living, 2.525, 0.9, 1.08, -2.397, 2.05, 0, tileTex, 0.18);
  patternPlane(living, 3.12, 1.08, 1.75, -2.397, 0.86, 0, tileTex, 0.18);
  const towel = mesh(new THREE.PlaneGeometry(0.22, 0.34), std(0xd8402a, { side: THREE.DoubleSide, roughness: 0.95 }), 2.0, 0.62, -1.79, living); towel.castShadow = true;
  const fr = G(3.3, 0, -1.2, -PI / 2); living.add(fr);
  mesh(RB(0.62, 1.75, 0.6, 0.06), std(0xf4f2ec, { roughness: 0.35 }), 0, 0.875, 0, fr);
  mesh(new THREE.BoxGeometry(0.6, 0.012, 0.01), std(0xc8ccd4), 0, 1.2, 0.305, fr);
  mesh(new THREE.BoxGeometry(0.03, 0.35, 0.03), std(0xc8ccd4, { metalness: 0.7 }), -0.24, 1.42, 0.32, fr);
  for (let k = 0; k < 9; k++) { const m = mesh(new THREE.BoxGeometry(0.05 + (k % 3) * 0.02, 0.05 + (k % 2) * 0.02, 0.012), std(['#c8302a', '#f2c52a', '#2f6ab8', '#3a8a4a', '#e87a9a'][k % 5]), -0.15 + (k % 3) * 0.13, 1.35 + Math.floor(k / 3) * 0.1, 0.31, fr); m.rotation.z = (k - 4) * 0.1; }
  { const p = mesh(new THREE.PlaneGeometry(0.16, 0.2), std(0xf8f4ec, { map: sign('РЕЦЕПТ', 0.16, 0.2, '#f8f4ec', '#2a2a2e', 26) }), 0.12, 1.0, 0.31, fr); p.rotation.z = -0.1; }
  mesh(RB(0.3, 0.12, 0.25, 0.02), std(0xd8c8a0), 0, 1.81, 0, fr);
  shadowAll(fr);
  // ---- сервант біля лівої стіни: кришталь, тарілки, слоники
  const sb = G(-3.15, 0, 0.88, PI / 2); living.add(sb);
  const walnut = std(0x6a3a1a, { map: D.worn('#6a3a1a', { w: 128, h: 256, stains: 4, scratches: 30, edge: 0.2 }) });
  mesh(RB(1.5, 0.85, 0.48, 0.02), walnut, 0, 0.425, 0, sb);
  mesh(RB(1.5, 1.15, 0.4, 0.02), walnut, 0, 1.45, -0.04, sb);
  mesh(new THREE.PlaneGeometry(1.36, 1.0), new THREE.MeshStandardMaterial({ color: 0x9ab8c8, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.3 }), 0, 1.45, 0.165, sb);
  mesh(new THREE.PlaneGeometry(1.36, 1.0), std(0xe8dcc0), 0, 1.45, -0.2, sb);
  [1.15, 1.48, 1.8].forEach((y, r) => { mesh(new THREE.BoxGeometry(1.36, 0.015, 0.3), std(0xd8e8f0, { transparent: true, opacity: 0.6 }), 0, y, -0.03, sb); for (let k = 0; k < 7; k++) { const x = -0.58 + k * 0.19; if (r === 1) { const p = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 18), std(k % 2 ? 0xf4f2ec : 0x3a6ab8), x, y + 0.09, -0.12, sb); p.rotation.x = PI / 2 - 0.2; } else { mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.13, 10), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0.2 }), x, y + 0.075, -0.04, sb); } } });
  for (let k = 0; k < 4; k++) { const el = G(-0.45 + k * 0.14, 0.85, 0.05, PI / 2); sb.add(el); const s = 0.6 + k * 0.15; mesh(new THREE.SphereGeometry(0.05 * s, 10, 8), std(0xf4f0e8), 0, 0.05 * s, 0, el).scale.set(1.3, 1, 1); mesh(new THREE.SphereGeometry(0.03 * s, 8, 6), std(0xf4f0e8), 0.07 * s, 0.07 * s, 0, el); }
  [-0.37, 0.37].forEach((x) => mesh(new THREE.PlaneGeometry(0.68, 0.7), std(0x5a2a10), x, 0.43, 0.241, sb));
  shadowAll(sb);
  D.poster(living, { x: -3.38, y: 1.75, z: -1.75, w: 0.36, h: 0.44, kind: 'frame' }).rotation.y = PI / 2;
  D.plant(living, { x: -2.95, z: 2.3, size: 1.3, kind: 'tall' });
  // ---- телевізор-«кінескоп» на тумбі з серветкою, розетка
  const tv = G(3.2, 0, 0.75, -PI / 2); living.add(tv);
  mesh(RB(0.9, 0.55, 0.45, 0.02), std(0x5a3a22), 0, 0.275, 0, tv);
  mesh(new THREE.CircleGeometry(0.3, 24), std(0xf4f0e8, { roughness: 0.95, side: THREE.DoubleSide }), 0, 0.553, 0, tv).rotation.x = -PI / 2;
  mesh(RB(0.62, 0.5, 0.5, 0.06), std(0x3a3a3e, { roughness: 0.5 }), 0, 0.81, -0.02, tv);
  tvScr = mesh(new THREE.PlaneGeometry(0.48, 0.36), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false, color: 0xd8d8d8 }), -0.04, 0.82, 0.231, tv);
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 10), std(0xc8302a), 0.25, 0.65, 0.235, tv).rotation.x = PI / 2;
  [-1, 1].forEach((s) => { const a = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 6), std(0xc8ccd4, { metalness: 0.9 }), s * 0.12, 1.2, -0.05, tv); a.rotation.z = -s * 0.5; });
  shadowAll(tv);
  mesh(RB(0.08, 0.08, 0.02, 0.01), std(0xf4f0e8), 3.635, 0.3, 1.2, living).rotation.y = -PI / 2;
  plug = G(3.45, 0.3, 1.2, 0); scene.add(plug);
  mesh(RB(0.05, 0.04, 0.035, 0.01), std(0x2a2a2e), 0, 0, 0, plug);
  [-1, 1].forEach((s) => { const p = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6), std(0xc8ccd4, { metalness: 0.9 }), 0.03, 0, s * 0.01, plug); p.rotation.z = PI / 2; });
  const cable = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 6), std(0x2a2a2e), -0.25, -0.15, -0.1, plug); cable.rotation.z = PI / 2 + 0.4; cable.rotation.y = 0.5;
  // ---- антресоль над дверима, табурет
  const an = G(ANTB.x, 2.2, -2.22); living.add(an);
  const anm = std(0xe8e0d0); mesh(new THREE.BoxGeometry(1.1, 0.6, 0.02), std(0x6a5a4a), 0, 0.3, -0.16, an); [0.01, 0.59].forEach((y) => mesh(new THREE.BoxGeometry(1.1, 0.02, 0.34), anm, 0, y, 0, an)); [-1, 1].forEach((q) => mesh(new THREE.BoxGeometry(0.02, 0.6, 0.34), anm, q * 0.54, 0.3, 0, an));
  const adoor = (s) => { const p = G(s * 0.55, 0, 0.175); an.add(p); mesh(RB(0.54, 0.56, 0.02, 0.01), std(0xd8ccb8), -s * 0.27, 0.3, 0.01, p); mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), std(0x2a2a2e), -s * 0.48, 0.3, 0.03, p); return p; };
  antL = adoor(-1); antR = adoor(1);
  for (let k = 0; k < 5; k++) { const j = G(-0.4 + k * 0.2, 0.02, 0.0); an.add(j); jar(j, ['#c8302a', '#e8a83a', '#6a8a3a', '#8a2a4a', '#e8c83a'][k]); }
  shadowAll(an);
  { const st = G(-2.3, 0, -1.95); living.add(st); mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 16), std(0x8a5a32), 0, 0.43, 0, st); [0, 1, 2].forEach((k) => { const l = mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.43, 6), std(0x6a4226), Math.cos(k * 2.1) * 0.12, 0.215, Math.sin(k * 2.1) * 0.12, st); l.rotation.set(Math.sin(k * 2.1) * 0.12, 0, -Math.cos(k * 2.1) * 0.12); }); shadowAll(st); STOOL = st; }
  // вішалка з пальтом мами біля дверей, килимок
  { const h = G(-1.55, 0, -2.3); living.add(h); mesh(new THREE.BoxGeometry(0.6, 0.06, 0.04), std(0x6a4226), 0, 1.75, 0, h); mesh(RB(0.36, 0.85, 0.12, 0.05), std(0x7a5a8a, { roughness: 0.95 }), -0.12, 1.3, 0.05, h); mesh(RB(0.28, 0.3, 0.1, 0.05), std(0xc8323a, { roughness: 0.95 }), 0.17, 1.55, 0.05, h); shadowAll(h); }
  mesh(new THREE.PlaneGeometry(0.9, 0.55), std(0x8a4a2a, { roughness: 1, map: canvasTex(64, 40, (c) => { c.fillStyle = '#8a4a2a'; c.fillRect(0, 0, 64, 40); c.fillStyle = '#d8a050'; c.fillRect(4, 4, 56, 4); c.fillRect(4, 32, 56, 4); }) }), -2.3, 0.004, -1.75, living).rotation.x = -PI / 2;

  // ---- їжа летить з плити на стіл (холодний початок — залишки на столі)
  const T0 = (x, z) => V(TBL.x + x, TOP, TBL.z + z);
  { const g = G(...T0(0.05, -0.12).toArray()); bowlM(g, '#b8202a'); mesh(new THREE.SphereGeometry(0.02, 8, 6), std(0xfaf8f0), 0.01, 0.075, 0, g).scale.y = 0.4; plate(g, -0.01, '#f4f2ec', 0.13); MS(g, TM.borshch - 0.05, STOVE.clone(), { arc: 0.5 }); }
  { const g = G(...T0(0.38, -0.05).toArray()); plate(g); for (let k = 0; k < 4; k++) mesh(new THREE.SphereGeometry(0.035, 10, 8), std(0x7a3a1a, { roughness: 0.8 }), -0.05 + (k % 2) * 0.08, 0.035, -0.035 + Math.floor(k / 2) * 0.07, g).scale.set(1.35, 0.55, 1); MS(g, TM.kotlety - 0.05, STOVE.clone().add(V(0.25, 0, 0.2)), { arc: 0.5 }); }
  { const g = G(...T0(-0.28, 0.1).toArray()); plate(g, 0, '#f4f2ec', 0.13); for (let k = 0; k < 7; k++) { const v = mesh(new THREE.SphereGeometry(0.03, 10, 6, 0, PI), std(0xf8f0d8, { roughness: 0.6 }), Math.cos(k * 0.9) * 0.06, 0.02, Math.sin(k * 0.9) * 0.06, g); v.rotation.set(-PI / 2, 0, k); v.scale.set(1.4, 1, 0.6); } mesh(new THREE.SphereGeometry(0.025, 8, 6), std(0xfaf8f0), 0, 0.03, 0, g); MS(g, TM.varenyky - 0.05, STOVE.clone(), { arc: 0.5 }); }
  { const g = G(...T0(-0.05, 0.2).toArray()); mesh(new THREE.SphereGeometry(0.07, 16, 12), std(0xf4f2ec, { roughness: 0.25, map: canvasTex(64, 32, (c) => { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, 64, 32); c.fillStyle = '#2f5fae'; for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(k * 8 + 4, 16, 3, 0, 7); c.fill(); } }) }), 0, 0.07, 0, g).scale.y = 0.85; const sp = mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.08, 8), std(0xf4f2ec), 0.08, 0.08, 0, g); sp.rotation.z = -0.9; mesh(new THREE.SphereGeometry(0.012, 8, 6), std(0x2f5fae), 0, 0.135, 0, g); MS(g, TM.chai - 0.05, STOVE.clone(), { arc: 0.4 }); }
  [[0.28, 0.2], [-0.42, -0.15]].forEach(([x, z], i) => { const g = G(...T0(x, z).toArray()); plate(g, 0, '#f4f2ec', 0.07); mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.07, 14), std(0xf4f2ec, { roughness: 0.3 }), 0, 0.05, 0, g); mesh(new THREE.CircleGeometry(0.036, 14), std(0x8a4a1a), 0, 0.083, 0, g).rotation.x = -PI / 2; MS(g, TM.chai + 0.15 + i * 0.12, STOVE.clone(), { arc: 0.4 }); });
  { const g = G(...T0(0.42, 0.22).toArray()); plate(g, 0, '#f4f2ec', 0.15); const pie = mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.05, 24), std(0xd89a3a, { roughness: 0.7, map: canvasTex(64, 64, (c) => { c.fillStyle = '#d89a3a'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#b86a1a'; for (let k = 4; k < 64; k += 12) { c.fillRect(k, 0, 4, 64); c.fillRect(0, k, 64, 4); } c.fillStyle = '#8a1a3a'; for (let k = 10; k < 64; k += 12) for (let j = 10; j < 64; j += 12) c.fillRect(k, j, 4, 4); }) }), 0, 0.045, 0, g); MS(g, TM.pyrih - 0.05, STOVE.clone().add(V(-0.4, 0.1, 0.3)), { arc: 0.5 }); }
  // банки з антресолі
  [[-2.65, -0.95, '#c8302a'], [-2.45, -0.8, '#e8a83a'], [-1.55, -0.95, '#8a2a4a'], [-1.4, -1.15, '#e8c83a'], [-2.75, -1.2, '#c8302a']].forEach(([x, z, c], i) => { const g = G(x, 0, z, mr() * 3); jar(g, c); MS(g, TM.banky - 0.1 + i * 0.1, ANTB.clone(), { arc: 0.3, spin: 3 }); });
  // гостинці біля дверей: сумки, огірки, котлети
  [[-2.5, -1.55, 0, 0.3], [-1.65, -1.55, 1, -0.2], [-2.2, -1.2, 2, 0.5]].forEach(([x, z, k, r], i) => { const g = G(x, 0, z, r); bag(g, k); MS(g, TM.sumky - 0.05 + i * 0.15, FRIDGE.clone(), { arc: 0.7, spin: 1.5, dur: 0.55 }); });
  { const g = G(-2.7, 0, -1.45, 0.2); pickles(g); MS(g, TM.ohirky - 0.05, FRIDGE.clone(), { arc: 0.7, dur: 0.55 }); }
  [[-1.7, -1.15], [-1.55, -1.3]].forEach(([x, z], i) => { const g = G(x, 0, z, mr() * 3); jar(g, i ? '#6a8a3a' : '#8a2a4a', '#c8ccd4'); MS(g, TM.banky2 - 0.05 + i * 0.12, FRIDGE.clone(), { arc: 0.6, dur: 0.5 }); });
  { hogBag = G(-1.95, 0, -0.95, -0.3); const t = PLAIDS[2].clone(); t.needsUpdate = true; mesh(RB(0.36, 0.3, 0.26, 0.05), new THREE.MeshStandardMaterial({ map: sign('КОТЛЕТИ', 0.36, 0.3, '#f4f0e8', '#c8302a', 46), roughness: 0.7 }), 0, 0.15, 0, hogBag); mesh(new THREE.TorusGeometry(0.08, 0.01, 6, 14, PI), std(0x2a2a2e), 0, 0.3, 0, hogBag); MS(hogBag, TM.kotlety2 - 0.05, FRIDGE.clone(), { arc: 0.6, dur: 0.55 }); }
}
// їжак-терка — у сумці з котлетами
const hogHome = makeHedgehog(); hogHome.hog.scale.setScalar(0.8);
// у руках: аптечний пакет із ліками, дві клітчасті сумки, банка в мами
pharm = new THREE.Group(); mesh(RB(0.16, 0.2, 0.08, 0.02), std(0xf4f4f0, { roughness: 0.6, map: canvasTex(32, 40, (c) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 32, 40); c.fillStyle = '#2f9a4a'; c.fillRect(13, 10, 6, 18); c.fillRect(7, 16, 18, 6); }) }), 0, -0.1, 0, pharm); shadowAll(pharm); scene.add(pharm);
for (let k = 0; k < 2; k++) { const g = new THREE.Group(); const b = G(0, -0.36, 0); g.add(b); bag(b, k); shadowAll(g); scene.add(g); handBags.push(g); }
momJar = new THREE.Group(); jar(momJar, '#c8302a'); shadowAll(momJar); scene.add(momJar);
// бульбашка новин над мамою: весілля, розлучення, коза
newsTex = [
  bubbleTex((g, w) => { g.strokeStyle = '#e8b82a'; g.lineWidth = 12; [[150, 105], [205, 105]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 42, 0, 7); g.stroke(); }); g.fillStyle = '#9ad0ff'; g.beginPath(); g.moveTo(150, 52); g.lineTo(140, 66); g.lineTo(160, 66); g.fill(); }),
  bubbleTex((g, w) => { g.fillStyle = '#d8302a'; g.beginPath(); g.moveTo(180, 150); g.bezierCurveTo(100, 100, 120, 40, 175, 70); g.bezierCurveTo(230, 40, 260, 100, 180, 150); g.fill(); g.strokeStyle = '#fffaf0'; g.lineWidth = 9; g.beginPath(); g.moveTo(178, 62); g.lineTo(165, 95); g.lineTo(190, 110); g.lineTo(176, 148); g.stroke(); }),
  bubbleTex((g, w) => { g.fillStyle = '#f4f0e8'; g.strokeStyle = '#2a1d17'; g.lineWidth = 4; g.beginPath(); g.ellipse(170, 110, 62, 32, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(240, 80, 26, 20, -0.4, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2a1d17'; [[125, 138], [150, 140], [190, 140], [215, 138]].forEach(([x, y]) => g.fillRect(x, y, 7, 26)); g.beginPath(); g.moveTo(232, 62); g.lineTo(222, 40); g.lineTo(240, 58); g.fill(); g.beginPath(); g.moveTo(250, 62); g.lineTo(256, 40); g.lineTo(258, 60); g.fill(); g.beginPath(); g.arc(246, 78, 3.5, 0, 7); g.fill(); g.fillStyle = '#e8e0d0'; g.beginPath(); g.moveTo(252, 96); g.lineTo(246, 116); g.lineTo(258, 98); g.fill(); }),
];
newsBub = new THREE.Sprite(new THREE.SpriteMaterial({ map: newsTex[0], transparent: true, depthWrite: false })); newsBub.visible = false; scene.add(newsBub);
const dustHome = D.dust(scene, { center: V(0.0, 1.3, -0.5), size: V(4.0, 1.6, 2.5), n: 80 });
const stTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
for (let k = 0; k < 10; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: stTex, transparent: true, depthWrite: false, opacity: 0 })); foodSteam.push(s); scene.add(s); }
// екран телевізора: вимкнений → шум → концерт
let tvKey = '';
function drawTV(t) {
  const on = t >= TM.rozetky + 0.1 && t >= RW1, k = on ? (t < TM.rozetky + 0.45 ? 'noise' + Math.floor(t * 30) : 'show' + Math.floor(t * 8)) : 'off';
  if (k === tvKey) return; tvKey = k;
  if (!on) { sg.fillStyle = '#1e2224'; sg.fillRect(0, 0, 640, 400); const gr = sg.createLinearGradient(0, 0, 640, 400); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.4, 'rgba(255,255,255,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 640, 400); }
  else if (k.startsWith('noise')) { const r = rng(Math.floor(t * 30)); for (let y = 0; y < 400; y += 4) for (let x = 0; x < 640; x += 8) { const v = Math.floor(r() * 255); sg.fillStyle = `rgb(${v},${v},${v})`; sg.fillRect(x, y, 8, 4); } }
  else { const ph = t * 2; const gr = sg.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, '#3a1a6a'); gr.addColorStop(1, '#c8302a'); sg.fillStyle = gr; sg.fillRect(0, 0, 640, 400);
    for (let k2 = 0; k2 < 6; k2++) { sg.fillStyle = `rgba(255,240,180,${0.25 + 0.2 * Math.sin(ph + k2)})`; sg.beginPath(); sg.moveTo(80 + k2 * 100, 0); sg.lineTo(40 + k2 * 100 + Math.sin(ph + k2) * 40, 320); sg.lineTo(120 + k2 * 100 + Math.sin(ph + k2) * 40, 320); sg.fill(); }
    sg.fillStyle = '#2a1a1a'; sg.fillRect(0, 300, 640, 100); [[200, '#f2c52a'], [320, '#f4f0e8'], [440, '#3ab8d8']].forEach(([x, c], i) => { const y = 250 + Math.sin(ph * 3 + i) * 8; sg.fillStyle = '#f0c8a0'; sg.beginPath(); sg.arc(x, y - 60, 22, 0, 7); sg.fill(); sg.fillStyle = c; sg.fillRect(x - 26, y - 36, 52, 80); });
    sg.fillStyle = '#fff'; sg.font = FONT(30); sg.textAlign = 'left'; sg.fillText('КОНЦЕРТ', 24, 44); sg.fillStyle = '#d8302a'; sg.beginPath(); sg.arc(590, 34, 10, 0, 7); sg.fill(); }
  scrTex.needsUpdate = true;
}
function updMess(t) {
  for (const m of MESS) {
    let u;
    if (t < RW0) u = 1;
    else if (t < RW1) { const a = RW0 + 0.04 + m.ord * (RW1 - RW0 - 0.26); u = 1 - smooth(seg(t, a, a + 0.2)); }
    else u = seg(t, m.t0, m.t0 + m.dur);
    const o = m.o;
    if (u <= 0) { o.visible = false; continue; }
    o.visible = true;
    const e = smooth(u), spin = (1 - e) * m.spin;
    o.position.lerpVectors(m.from, m.base, e); o.position.y += Math.sin(e * PI) * m.arc;
    o.rotation.set(m.rb.x + spin, m.rb.y + spin * 0.7, m.rb.z + spin * 0.3);
    o.scale.setScalar(Math.min(1, 0.25 + e * 1.5));
  }
}
