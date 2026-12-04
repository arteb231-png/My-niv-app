// ================= Миколай: дитяча кімната, два ліжечка, гірлянда, ялинка, сніг за вікном =================
const mr = rng(612);
const G = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; return g; };
const BEDK = V(-1.45, 0, -1.98), BEDM = V(0.2, 0, -1.98), MATT = 0.42;
const KIRA_LIE = V(BEDK.x + 0.52, MATT + 0.12, -1.9), MIRA_LIE = V(BEDM.x + 0.52, MATT + 0.12, -1.9);
const KIRA = V(-0.75, 0, -1.05), MIRA = V(0.35, 0, -1.05), MYK = V(0.95, 0, -1.25), MYKC = V(-0.2, 0, -1.4), HOGP0 = V(-1.6, 0, -0.6), SNOWP = V(1.9, 1.11, -2.22);
let gifts = [], garland = [], treeLights = [];
const giftTex = (name, col) => canvasTex(128, 64, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 128, 64); c.strokeStyle = col; c.lineWidth = 6; c.strokeRect(3, 3, 122, 58); c.fillStyle = col; c.font = '900 34px Montserrat, Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 64, 34); });
function bed(p, col, col2) {
  const g = G(p.x, 0, p.z); living.add(g);
  const wood = std(0xf4efe6, { roughness: 0.5 });
  mesh(RB(1.32, 0.14, 0.74, 0.03), wood, 0, 0.22, 0, g);
  [[-0.66, 0.78], [0.66, 0.6]].forEach(([x, h]) => { mesh(RB(0.06, h, 0.76, 0.03), wood, x, h / 2, 0, g); mesh(new THREE.SphereGeometry(0.05, 12, 8), wood, x, h + 0.02, -0.34, g); mesh(new THREE.SphereGeometry(0.05, 12, 8), wood, x, h + 0.02, 0.34, g); });
  for (let k = 0; k < 7; k++) mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 8), wood, -0.5 + k * 0.165, 0.42, 0.36, g);   // бортик
  mesh(new THREE.BoxGeometry(1.26, 0.02, 0.03), wood, 0, 0.55, 0.36, g);
  mesh(RB(1.24, 0.12, 0.68, 0.04), std(0xfbf8f2, { roughness: 0.9 }), 0, MATT - 0.06, 0, g);
  const bl = mesh(RB(0.92, 0.3, 0.7, 0.08), std(col, { roughness: 0.95, map: canvasTex(128, 128, (c) => { c.fillStyle = col; c.fillRect(0, 0, 128, 128); c.fillStyle = col2; for (let k = 0; k < 14; k++) { const x = (k * 37) % 128, y = (k * 59) % 128; c.beginPath(); for (let a = 0; a < 5; a++) { const r = a % 2 ? 4 : 9; c.lineTo(x + Math.cos(a * 1.257 - 1.57) * r, y + Math.sin(a * 1.257 - 1.57) * r); } c.fill(); } }) }), 0.17, MATT + 0.1, 0.0, g);
  const pil = mesh(RB(0.34, 0.12, 0.5, 0.06), std(0xffffff, { roughness: 0.9 }), -0.43, MATT + 0.04, -0.02, g); pil.rotation.z = 0.12;
  shadowAll(g); return { g, bl, pil };
}
const bedK = bed(BEDK, '#f07aa8', '#fde4ee'), bedM = bed(BEDM, '#5ab8d8', '#e4f6fd');
// подарунки під подушками
[[bedK, 'КІРА', '#e8357a', '#f2c52a'], [bedM, 'МІРА', '#2f8ab8', '#f2c52a']].forEach(([b, name, col, rib], i) => {
  const g = new THREE.Group(); scene.add(g);
  mesh(RB(0.22, 0.18, 0.22, 0.02), std(col, { roughness: 0.4 }), 0, 0.09, 0, g);
  mesh(new THREE.BoxGeometry(0.232, 0.19, 0.04), std(rib), 0, 0.09, 0, g); mesh(new THREE.BoxGeometry(0.04, 0.19, 0.232), std(rib), 0, 0.09, 0, g);
  [-1, 1].forEach((s) => { const lp = mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 16), std(rib), s * 0.045, 0.21, 0, g); lp.rotation.set(0, PI / 2, s * 0.6); });
  const tag = mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ map: giftTex(name, col), toneMapped: false }), 0, 0.09, 0.121, g);
  shadowAll(g); gifts.push({ g, b, home: b.g.position.clone().add(V(-0.43, MATT + 0.02, -0.02)), out: b.g.position.clone().add(V(-0.1, MATT + 0.17, 0.25)) });
});
// гірлянда над ліжками
{ const cols = [0xff5a5a, 0xffd25a, 0x6ad86a, 0x5ab8ff, 0xff8ad8];
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-2.3, 2.2, -2.36), V(-1.4, 1.95, -2.33), V(-0.5, 2.2, -2.36), V(0.3, 1.95, -2.33), V(1.0, 2.2, -2.36)]), 40, 0.004, 4), std(0x2a3a2a), 0, 0, 0, living);
  const cv = new THREE.CatmullRomCurve3([V(-2.3, 2.2, -2.36), V(-1.4, 1.95, -2.33), V(-0.5, 2.2, -2.36), V(0.3, 1.95, -2.33), V(1.0, 2.2, -2.36)]);
  for (let k = 0; k < 22; k++) { const p = cv.getPoint(k / 21); const m = mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshStandardMaterial({ color: cols[k % 5], emissive: cols[k % 5], emissiveIntensity: 1.6 }), p.x, p.y - 0.03, p.z + 0.02, living); garland.push(m); } }
// ялинка в кутку з вогниками, зіркою
{ const t = G(2.75, 0, -1.55); living.add(t);
  mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.22, 16), std(0xc8302a, { roughness: 0.5 }), 0, 0.11, 0, t);
  [[0.62, 0.55, 0.45], [0.5, 0.48, 0.85], [0.36, 0.42, 1.2], [0.22, 0.34, 1.5]].forEach(([r, h, y]) => mesh(new THREE.ConeGeometry(r, h, 18), std(0x2f7a4a, { roughness: 0.8 }), 0, y, 0, t));
  mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshStandardMaterial({ color: 0xffd84a, emissive: 0xffb02a, emissiveIntensity: 1.2 }), 0, 1.74, 0, t);
  for (let k = 0; k < 26; k++) { const y = 0.35 + (k / 26) * 1.25, r = 0.55 * (1 - (y - 0.3) / 1.45) + 0.04, a = k * 2.4; const m = mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: [0xff5a5a, 0xffd25a, 0x5ab8ff, 0xffffff][k % 4], emissive: [0xff5a5a, 0xffd25a, 0x5ab8ff, 0xffffff][k % 4], emissiveIntensity: 1.2 }), Math.cos(a) * r, y, Math.sin(a) * r, t); treeLights.push(m); }
  shadowAll(t); }
// килимок, іграшки: ведмедик, кубики, м'ячик
{ const rug = mesh(new THREE.CircleGeometry(1.0, 40), std(0xf4d8e0, { roughness: 0.95, map: canvasTex(128, 128, (c) => { c.fillStyle = '#f4d8e0'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#c8e4f0'; c.lineWidth = 8; for (let r = 14; r < 64; r += 16) { c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } }) }), -0.35, 0.004, -0.75, living); rug.rotation.x = -PI / 2; rug.scale.y = 0.7; rug.receiveShadow = true;
  const ted = G(-2.55, 0, -1.1, 0.6); living.add(ted); const fur = std(0xb8834a, { roughness: 0.95 });
  mesh(new THREE.SphereGeometry(0.13, 16, 12), fur, 0, 0.13, 0, ted); mesh(new THREE.SphereGeometry(0.1, 16, 12), fur, 0, 0.3, 0, ted); [-1, 1].forEach((s) => { mesh(new THREE.SphereGeometry(0.04, 10, 8), fur, s * 0.07, 0.39, 0, ted); mesh(new THREE.SphereGeometry(0.045, 10, 8), fur, s * 0.12, 0.05, 0.06, ted); mesh(new THREE.SphereGeometry(0.014, 8, 6), std(0x1a1a1a), s * 0.035, 0.32, 0.088, ted); });
  mesh(new THREE.SphereGeometry(0.03, 10, 8), std(0xe8c89a), 0, 0.28, 0.09, ted); mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), std(0xd8302a), 0, 0.22, 0.02, ted).rotation.x = PI / 2; shadowAll(ted);
  [[1.05, -0.55, '#e8352a', 'А'], [1.2, -0.45, '#2f6ab8', 'Б'], [1.12, -0.5, '#f2c52a', 'В']].forEach(([x, z, col, L], i) => { const b = mesh(RB(0.12, 0.12, 0.12, 0.015), std(col, { roughness: 0.5, map: canvasTex(32, 32, (c) => { c.fillStyle = col; c.fillRect(0, 0, 32, 32); c.fillStyle = '#fff'; c.font = '900 22px Montserrat, Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L, 16, 17); }) }), x, 0.06 + (i === 2 ? 0.12 : 0), z, living); b.rotation.y = i * 0.5; b.castShadow = true; });
  const ball = mesh(new THREE.SphereGeometry(0.1, 20, 14), std(0xffffff, { roughness: 0.4, map: canvasTex(64, 32, (c) => { ['#e8352a', '#f2c52a', '#2f6ab8', '#3a9a5a'].forEach((cl, k) => { c.fillStyle = cl; c.fillRect(k * 16, 0, 16, 32); }); }) }), 0.55, 0.1, -0.35, living); ball.castShadow = true;
  // підвіконня й сніговик на ньому
  mesh(new THREE.BoxGeometry(1.45, 0.04, 0.2), std(0xf4f2ec), 1.9, 1.07, -2.3, living);
}
const snowman = G(SNOWP.x, SNOWP.y, SNOWP.z); scene.add(snowman);
{ const wht = std(0xffffff, { roughness: 0.6 }); mesh(new THREE.SphereGeometry(0.075, 16, 12), wht, 0, 0.06, 0, snowman); mesh(new THREE.SphereGeometry(0.055, 16, 12), wht, 0, 0.16, 0, snowman); mesh(new THREE.SphereGeometry(0.04, 16, 12), wht, 0, 0.24, 0, snowman);
  [-1, 1].forEach((s) => mesh(new THREE.SphereGeometry(0.007, 8, 6), std(0x1a1a1a), s * 0.014, 0.255, 0.035, snowman)); mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 12), std(0x2a2a2e), 0, 0.29, 0, snowman); mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 14), std(0xd8302a), 0, 0.2, 0, snowman).rotation.x = PI / 2; shadowAll(snowman); }
// морква (летить на ніс сніговику), кошик цукерок у їжачка
const carrot = new THREE.Group(); { const m = mesh(new THREE.ConeGeometry(0.014, 0.08, 10), std(0xf07a2a, { roughness: 0.6 }), 0, 0, 0, carrot); m.rotation.x = PI / 2; mesh(new THREE.SphereGeometry(0.01, 6, 4), std(0x3a8a3a), 0, 0, -0.045, carrot); } scene.add(carrot);
const candy = new THREE.Group(); scene.add(candy);
{ mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.07, 16, 1, true), std(0xc89a5a, { side: THREE.DoubleSide, roughness: 0.8 }), 0, 0.035, 0, candy); mesh(new THREE.CircleGeometry(0.08, 16), std(0xb88a4a), 0, 0.002, 0, candy).rotation.x = -PI / 2; mesh(new THREE.TorusGeometry(0.1, 0.008, 6, 16, PI), std(0xb88a4a), 0, 0.07, 0, candy);
  for (let k = 0; k < 7; k++) { const a = k * 0.9, cl = ['#e8352a', '#f2c52a', '#3a9a5a', '#2f6ab8', '#e87ab8'][k % 5]; const c = mesh(new THREE.SphereGeometry(0.025, 10, 8), std(cl, { roughness: 0.3 }), Math.cos(a) * 0.05, 0.075, Math.sin(a) * 0.05, candy); c.scale.x = 1.5; } shadowAll(candy); }
// мішок Миколая
const sack = new THREE.Group(); { const s = mesh(new THREE.SphereGeometry(0.2, 18, 14), std(0xc8302a, { roughness: 0.85 }), 0, 0.18, 0, sack); s.scale.set(1, 1.15, 0.9); mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 14), std(0xe0b23a), 0, 0.42, 0, sack).rotation.x = PI / 2; mesh(new THREE.ConeGeometry(0.07, 0.1, 12), std(0xc8302a), 0, 0.48, 0, sack); } shadowAll(sack); scene.add(sack);
const hogHome = makeHedgehog(); hogHome.hog.scale.setScalar(1.1);
// сніг за вікном
const snowTex = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
const snow = []; for (let k = 0; k < 60; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: snowTex, transparent: true, depthWrite: false })); s.userData = { x: (mr() - 0.5) * 1.2, ph: mr(), v: 0.15 + mr() * 0.15, s: 0.015 + mr() * 0.02 }; scene.add(s); snow.push(s); }
// чарівні іскри (поява Миколая, подарунки) і сердечка
const sparkTex = canvasTex(64, 64, (g) => { g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4, r = k % 2 ? 8 : 30; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); });
const heartTex = canvasTex(64, 64, (g) => { g.fillStyle = '#ff5a8a'; g.strokeStyle = '#2a1d17'; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(4, 34, 8, 8, 32, 20); g.bezierCurveTo(56, 8, 60, 34, 32, 54); g.fill(); g.stroke(); });
const sparks = []; for (let k = 0; k < 30; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, color: [0xfff4c0, 0xffd84a, 0xffffff][k % 3] })); s.userData = { a: mr() * PI * 2, b: mr() * 2 - 1, v: 0.4 + mr() * 0.6, ph: mr() }; scene.add(s); sparks.push(s); }
const hearts = []; for (let k = 0; k < 6; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); s.userData = { ph: k / 6, x: (mr() - 0.5) * 0.4 }; scene.add(s); hearts.push(s); }
function burst(list, c, t, t0, dur, r = 0.6, size = 0.07) { list.forEach((s) => { const d = s.userData, u = (t - t0) / dur; if (u < 0 || u > 1) { s.visible = false; return; } s.visible = true; const e = 1 - (1 - u) * (1 - u); s.position.set(c.x + Math.cos(d.a) * r * e * d.v, c.y + d.b * r * 0.6 * e + 0.2 * e, c.z + Math.sin(d.a) * r * 0.5 * e * d.v); s.scale.setScalar(size * Math.sin(u * PI) * (0.6 + d.v * 0.6)); s.material.rotation = u * 4 + d.a; }); }
const zTex = canvasTex(64, 64, (g) => { g.font = '900 52px Montserrat, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#2a1d17'; g.strokeText('Z', 32, 34); g.fillStyle = '#fff'; g.fillText('Z', 32, 34); });
const zs = []; for (let k = 0; k < 6; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false, depthTest: false })); s.renderOrder = 5; scene.add(s); zs.push(s); }
function zzz(src, on, t, size, lo, hi) { for (let k = lo; k < hi; k++) { const s = zs[k], u = (t * 0.55 + (k - lo) / 3) % 1; s.visible = on; if (!on) continue; s.position.set(src.x + u * 0.2, src.y + u * 0.4, src.z + 0.1); s.scale.setScalar(size * (0.5 + u)); s.material.opacity = Math.sin(u * PI); } }
const dustHome = D.dust(scene, { center: V(-0.3, 1.3, -1.2), size: V(4.0, 1.6, 2.0), n: 60 });
function cardPointL(card, hx, hy, dz, lean) { lean = THREE.MathUtils.degToRad(lean); const ry = card.grp.rotation.y, s = card.scale * HM, c = Math.cos(lean), sn = Math.sin(lean), lx = (hx * c - hy * sn) * s, ly = (hx * sn + hy * c) * s; return card.grp.position.clone().add(V(Math.cos(ry) * lx + Math.sin(ry) * dz, ly, -Math.sin(ry) * lx + Math.cos(ry) * dz)); }
