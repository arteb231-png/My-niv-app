// Світ «Один сірник»: станція «Південь-7» (інтер'єр + екстер'єр), рівнина, снігова печера (купол і розріз), макро-сніжинки.
import * as THREE from 'three';
import { canvasTex, noiseFill, worn, rng, Label, outlinedText, panel, Particles, softTex, hash, clamp, lerp, LINE } from './kit.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m;
}
function cyl(rt, rb, h, mat, x, y, z, parent, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m;
}

export const CAVE = { x: 13, z: 5 };       // центр печери
export const ST = { w: 8, d: 5, h: 3 };     // станція

export function buildWorld(scene) {
  const W = { scene };
  const R = rng(7);

  // ---------- небо ----------
  W.skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, stars: { value: 0 }, sun: { value: new THREE.Vector3(0, 0.2, -1) }, sunCol: { value: new THREE.Color() }, sunAmt: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: W.skyU,
    vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 top,bot,sunCol,sun; uniform float stars,sunAmt;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){ float y=clamp(vP.y*1.6+0.08,0.,1.); vec3 c=mix(bot,top,pow(y,0.7));
        vec3 q=floor(vP*260.); float s=step(0.9975,h(q))*stars*smoothstep(0.05,0.3,vP.y); c+=vec3(s);
        float d=max(dot(normalize(vP),normalize(sun)),0.); c+=sunCol*sunAmt*(pow(d,400.)*6.+pow(d,12.)*0.5);
        gl_FragColor=vec4(c,1.); }`,
  }));
  sky.frustumCulled = false; scene.add(sky); W.sky = sky;

  // ---------- сніг-земля з фактурою (застружи) ----------
  const snowTex = canvasTex(512, 512, (c, w, h) => {
    noiseFill(c, w, h, '#eef3fa', 0.05, 3, 6000, 2);
    const r = rng(9); c.strokeStyle = 'rgba(150,170,205,0.22)'; c.lineWidth = 2;
    for (let i = 0; i < 160; i++) { const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 30, y - 6 * r(), x + 50 + 40 * r(), y + 2); c.stroke(); }
  }, { repeat: [40, 40] });
  const snowBump = canvasTex(256, 256, (c, w, h) => noiseFill(c, w, h, '#808080', 0.5, 5, 3000, 4), { repeat: [60, 60], srgb: false });
  W.snowMat = std(0xffffff, { map: snowTex, bumpMap: snowBump, bumpScale: 0.6, roughness: 0.92 });
  const groundGeo = new THREE.PlaneGeometry(400, 400, 160, 160);
  { const p = groundGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i);
    const d = Math.hypot(x, y); let hgt = (Math.sin(x * 0.11) * Math.cos(y * 0.13) * 0.35 + Math.sin(x * 0.031 + y * 0.02) * 0.9) * clamp((d - 18) / 30);
    p.setZ(i, hgt); } groundGeo.computeVertexNormals(); }
  const ground = new THREE.Mesh(groundGeo, W.snowMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // замети біля станції
  const drifts = new THREE.Group(); scene.add(drifts);
  for (let i = 0; i < 26; i++) {
    const a = R() * 6.28, d = 6 + R() * 26;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, 6.29, 0, Math.PI / 2), W.snowMat);
    m.position.set(Math.cos(a) * d, -0.05, Math.sin(a) * d - 4); m.scale.set(1 + R() * 2.5, 0.25 + R() * 0.5, 0.8 + R() * 1.5); m.rotation.y = R() * 3;
    if (Math.hypot(m.position.x - CAVE.x, m.position.z - CAVE.z) < 5) continue;
    if (Math.abs(m.position.x) < 6 && Math.abs(m.position.z) < 5) continue;
    m.receiveShadow = m.castShadow = true; drifts.add(m);
  }
  // далекі гори
  const mtnMat = std(0xdfe8f5, { roughness: 1, flatShading: true });
  for (let i = 0; i < 14; i++) {
    const a = -2.6 + i * 0.37 + R() * 0.2, d = 150 + R() * 60;
    const m = new THREE.Mesh(new THREE.ConeGeometry(20 + R() * 25, 18 + R() * 30, 6, 1), mtnMat);
    m.position.set(Math.cos(a) * d, 5, Math.sin(a) * d); m.rotation.y = R() * 3; scene.add(m);
  }

  // ---------- станція: зовнішня оболонка ----------
  const st = new THREE.Group(); scene.add(st); W.station = st;
  const metalTex = canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#c9553d'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(x, 0, 4, h); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 5, 0, 3, h); }
    worn(c, w, h, 4, 1.5);
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(0, h - 30, w, 30); // сніг-налипання знизу
  }, { repeat: [2, 1] });
  const outerMat = std(0xffffff, { map: metalTex, roughness: 0.45, metalness: 0.3 });
  const walls = new THREE.Group(); st.add(walls);
  const T = 0.12;
  W.wallBack = box(ST.w + 2 * T, ST.h, T, outerMat, 0, ST.h / 2, -ST.d / 2 - T / 2, walls);
  W.wallFront = box(ST.w + 2 * T, ST.h, T, outerMat, 0, ST.h / 2, ST.d / 2 + T / 2, walls);
  W.wallL = box(T, ST.h, ST.d, outerMat, -ST.w / 2 - T / 2, ST.h / 2, 0, walls);
  W.wallR = box(T, ST.h, ST.d, outerMat, ST.w / 2 + T / 2, ST.h / 2, 0, walls);
  // дах: дві половини; права зривається
  const roofMat = std(0x8e9aa6, { roughness: 0.5, metalness: 0.4 });
  W.roofL = box(ST.w / 2 + 0.3, 0.16, ST.d + 0.5, roofMat, -ST.w / 4 - 0.15, ST.h + 0.08, 0, st);
  W.roofR = new THREE.Group(); st.add(W.roofR); W.roofR.position.set(ST.w / 4 + 0.15, ST.h + 0.08, 0);
  box(ST.w / 2 + 0.3, 0.16, ST.d + 0.5, roofMat, 0, 0, 0, W.roofR);
  const roofSnow = std(0xffffff, { map: snowTex, roughness: 0.95 });
  box(ST.w / 2 + 0.2, 0.18, ST.d + 0.4, roofSnow, 0, 0.16, 0, W.roofR);
  box(ST.w / 2 + 0.2, 0.18, ST.d + 0.4, roofSnow, -ST.w / 4 - 0.15, ST.h + 0.24, 0, st);
  // вивіска, вікна (теплі зовні), двері
  W.sign = new Label({ w: 3.2, h: 0.7, px: 200, draw: (c, w, h) => { panel(c, 0, 0, w, h, 18, '#f1e6c8', 10); outlinedText(c, 'ПІВДЕНЬ-7', w / 2, h / 2 + 4, h * 0.56, '#c4452e', { sw: 0.1 }); } });
  W.sign.set(); W.sign.mesh.position.set(-1.2, ST.h - 0.5, ST.d / 2 + T + 0.02); st.add(W.sign.mesh);
  W.winOut = [];
  for (const x of [-2.6, 2.4]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffb86b, emissiveIntensity: 2 }));
    m.position.set(x, 1.6, ST.d / 2 + T + 0.015); st.add(m); W.winOut.push(m);
  }
  const door = box(1.0, 2.0, 0.08, std(0x5b6a75, { metalness: 0.4, roughness: 0.4 }), 1.2, 1.0, ST.d / 2 + T + 0.04, st);
  W.door = door;
  // щогла, анемометр, бочки, прапорці
  const mastMat = std(0xd8d8d8, { metalness: 0.6, roughness: 0.35 });
  cyl(0.06, 0.08, 9, mastMat, -6.5, 4.5, -3, scene);
  for (let i = 1; i < 9; i++) box(0.5, 0.04, 0.04, mastMat, -6.5, i, -3, scene).rotation.y = i * 0.7;
  W.anemo = new THREE.Group(); W.anemo.position.set(-6.5, 9.1, -3); scene.add(W.anemo);
  for (let i = 0; i < 3; i++) { const a = i * 2.094; const arm = box(0.6, 0.03, 0.03, mastMat, Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, W.anemo); arm.rotation.y = -a;
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8, 0, Math.PI), std(0xd4402f)); cup.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); cup.rotation.y = -a; W.anemo.add(cup); }
  const barrelMat = std(0xb8322a, { roughness: 0.4, metalness: 0.35 });
  for (const [x, z] of [[5.3, 1.5], [5.9, 2.3], [5.4, 3.1], [-5.3, 2.6]]) { cyl(0.32, 0.32, 0.9, barrelMat, x, 0.45, z, scene); }
  W.flags = [];
  for (let i = 0; i < 9; i++) { // прапорці-віхи стежки
    const x = -6 - i * 1.6, z = 6 + Math.sin(i) * 0.5;
    cyl(0.025, 0.025, 1.6, std(0x333333), x, 0.8, z, scene);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.25), std(0xe33a2a, { side: THREE.DoubleSide })); f.position.set(x + 0.2, 1.45, z); scene.add(f); W.flags.push(f);
  }

  // ---------- інтер'єр ----------
  const IN = new THREE.Group(); scene.add(IN); W.interior = IN;
  const plank = canvasTex(512, 512, (c, w, h) => {
    for (let y = 0; y < h; y += 64) { const r = rng(y + 3); c.fillStyle = `hsl(${26 + r() * 6},${38 + r() * 10}%,${36 + r() * 8}%)`; c.fillRect(0, y, w, 64);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, y, w, 3);
      c.strokeStyle = 'rgba(60,30,10,0.25)'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(0, y + 15 + k * 14); c.bezierCurveTo(w * 0.3, y + 10 + k * 15, w * 0.6, y + 24 + k * 12, w, y + 16 + k * 14); c.stroke(); } }
    worn(c, w, h, 11, 1.2);
  }, { repeat: [2, 1] });
  W.panelMat = std(0xffffff, { map: plank, roughness: 0.8 });
  const panelMat = W.panelMat;
  const inset = 0.02;
  const backIn = new THREE.Mesh(new THREE.PlaneGeometry(ST.w, ST.h), panelMat); backIn.position.set(0, ST.h / 2, -ST.d / 2 + inset); IN.add(backIn); backIn.receiveShadow = true;
  const leftIn = new THREE.Mesh(new THREE.PlaneGeometry(ST.d, ST.h), panelMat); leftIn.rotation.y = Math.PI / 2; leftIn.position.set(-ST.w / 2 + inset, ST.h / 2, 0); IN.add(leftIn); leftIn.receiveShadow = true;
  const rightIn = new THREE.Mesh(new THREE.PlaneGeometry(ST.d, ST.h), panelMat); rightIn.rotation.y = -Math.PI / 2; rightIn.position.set(ST.w / 2 - inset, ST.h / 2, 0); IN.add(rightIn); rightIn.receiveShadow = true;
  W.frontIn = new THREE.Mesh(new THREE.PlaneGeometry(ST.w, ST.h), panelMat); W.frontIn.rotation.y = Math.PI; W.frontIn.position.set(0, ST.h / 2, ST.d / 2 - inset); IN.add(W.frontIn);
  const floorTex = canvasTex(512, 512, (c, w, h) => { for (let x = 0; x < w; x += 48) { const r = rng(x); c.fillStyle = `hsl(28,${30 + r() * 10}%,${26 + r() * 8}%)`; c.fillRect(x, 0, 48, h); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, 0, 2, h); } worn(c, w, h, 21, 2); }, { repeat: [3, 2] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ST.w, ST.d), std(0xffffff, { map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; floor.receiveShadow = true; IN.add(floor);
  W.ceil = new THREE.Mesh(new THREE.PlaneGeometry(ST.w, ST.d), std(0x6b5a4a)); W.ceil.rotation.x = Math.PI / 2; W.ceil.position.y = ST.h - 0.01; IN.add(W.ceil);
  W.ceilR = new THREE.Mesh(new THREE.PlaneGeometry(ST.w / 2, ST.d), std(0x6b5a4a)); W.ceilR.rotation.x = Math.PI / 2; W.ceilR.position.set(ST.w / 4, ST.h - 0.02, 0); IN.add(W.ceilR);
  W.ceil.scale.x = 0.5; W.ceil.position.x = -ST.w / 4;
  // килим, плінтус, труби, кабель
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), std(0xffffff, { map: canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#8a2f2a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e0b04a'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#2f5e6a' : '#e0b04a'; c.fillRect(30 + i * 25, h / 2 - 8, 14, 16); } worn(c, w, h, 5, 1); }) }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.3, 0.02, 0.6); rug.receiveShadow = true; IN.add(rug);
  const pipeMat = std(0x9aa3a8, { metalness: 0.7, roughness: 0.3 });
  const pipe = cyl(0.04, 0.04, ST.w - 0.2, pipeMat, 0, ST.h - 0.25, -ST.d / 2 + 0.12, IN); pipe.rotation.z = Math.PI / 2;
  const pipe2 = cyl(0.03, 0.03, ST.w - 0.2, std(0x222222), 0, ST.h - 0.35, -ST.d / 2 + 0.08, IN); pipe2.rotation.z = Math.PI / 2;
  box(ST.w, 0.1, 0.03, std(0x4a2d1c), 0, 0.05, -ST.d / 2 + 0.04, IN);
  // стіл, стілець, кухоль, рація, табло
  const wood = std(0x7a4a2a, { roughness: 0.6 });
  const table = new THREE.Group(); table.position.set(0.6, 0, -1.5); IN.add(table);
  box(1.8, 0.06, 0.9, wood, 0, 0.78, 0, table);
  for (const [x, z] of [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]]) box(0.06, 0.78, 0.06, wood, x, 0.39, z, table);
  W.mug = cyl(0.06, 0.05, 0.12, std(0xd4402f, { roughness: 0.3 }), -0.5, 0.87, 0.15, table);
  W.mugWorld = new THREE.Vector3(0.1, 0.95, -1.35);
  // дрібниці на столі: папери, олівці, зошити, лампа-нічник
  for (let i = 0; i < 5; i++) { const m = box(0.22, 0.005, 0.3, std(0xf1ead8), -0.1 + i * 0.12, 0.815 + i * 0.002, -0.1 + (i % 2) * 0.1, table); m.rotation.y = (i - 2) * 0.2; }
  const logColors = [0x3c5a8a, 0x7a3d5a, 0x4f6d38, 0xc98a2a, 0x3c5a8a];
  W.logbooks = [];
  for (let i = 0; i < 5; i++) { const m = box(0.3, 0.05, 0.4, std(logColors[i]), 0.55, 0.835 + i * 0.05, 0.05, table); m.rotation.y = (i % 3 - 1) * 0.12; W.logbooks.push(m); }
  W.radio = new THREE.Group(); W.radio.position.set(-0.55, 0.81, -0.25); table.add(W.radio);
  box(0.5, 0.28, 0.25, std(0x3a3f44, { metalness: 0.5, roughness: 0.4 }), 0, 0.14, 0, W.radio);
  cyl(0.008, 0.008, 0.6, pipeMat, 0.2, 0.55, 0, W.radio);
  W.radioScreen = new Label({ w: 0.36, h: 0.14, px: 600, draw: (c, w, h, l1, l2, col) => { c.fillStyle = '#0d1a12'; c.fillRect(0, 0, w, h); outlinedText(c, l1, w / 2, h * 0.32, h * 0.32, col, { sw: 0.0 }); outlinedText(c, l2, w / 2, h * 0.72, h * 0.34, col, { sw: 0 }); } });
  W.radioScreen.mesh.position.set(0, 0.15, 0.127); W.radio.add(W.radioScreen.mesh);
  const chair = new THREE.Group(); chair.position.set(0.3, 0, -0.75); IN.add(chair);
  box(0.5, 0.05, 0.5, wood, 0, 0.45, 0, chair); box(0.5, 0.5, 0.05, wood, 0, 0.72, 0.24, chair);
  for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) box(0.04, 0.45, 0.04, wood, x, 0.225, z, chair);
  W.chair = chair;
  // табло «НАДВОРІ» на задній стіні (наскрізне табло)
  W.board = new Label({ w: 1.0, h: 0.62, px: 300, draw: (c, w, h, val, red) => {
    panel(c, 0, 0, w, h, 16, '#22303a', 10);
    outlinedText(c, 'НАДВОРІ', w / 2, h * 0.2, h * 0.13, '#cfe3ee', { sw: 0 });
    outlinedText(c, val, w / 2, h * 0.6, h * 0.42, red ? '#ff5a4a' : '#7fe0ff', { sw: 0.06 });
  } });
  W.board.mesh.position.set(-1.3, 1.95, -ST.d / 2 + 0.05); IN.add(W.board.mesh);
  // вікно з видом (бурхлива ніч), рама, підвіконня, фіранка
  W.winView = canvasTex(256, 192, (c, w, h) => { c.fillStyle = '#1b2a48'; c.fillRect(0, 0, w, h); }, {});
  W.winViewCanvas = W.winView.image;
  const winMat = new THREE.MeshBasicMaterial({ map: W.winView, toneMapped: true });
  W.window = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), winMat); W.window.position.set(2.2, 1.7, -ST.d / 2 + 0.03); IN.add(W.window);
  const frame = std(0xe8e0cc);
  box(1.24, 0.07, 0.06, frame, 2.2, 2.13, -ST.d / 2 + 0.05, IN); box(1.24, 0.07, 0.06, frame, 2.2, 1.27, -ST.d / 2 + 0.05, IN);
  box(0.07, 0.86, 0.06, frame, 1.6, 1.7, -ST.d / 2 + 0.05, IN); box(0.07, 0.86, 0.06, frame, 2.8, 1.7, -ST.d / 2 + 0.05, IN); box(0.04, 0.8, 0.04, frame, 2.2, 1.7, -ST.d / 2 + 0.06, IN);
  box(1.4, 0.05, 0.25, frame, 2.2, 1.24, -ST.d / 2 + 0.12, IN);
  cyl(0.07, 0.05, 0.12, std(0x8a5a3a), 2.0, 1.33, -ST.d / 2 + 0.12, IN); // вазон
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), std(0x4f8a3a)); leaf.position.set(2.0, 1.46, -ST.d / 2 + 0.12); IN.add(leaf);
  W.curtain = box(0.35, 0.95, 0.03, std(0xc98a2a, { side: THREE.DoubleSide }), 1.45, 1.75, -ST.d / 2 + 0.12, IN);
  // титр інеєм на шибці
  W.title = new Label({ w: 1.1, h: 0.8, px: 500, draw: (c, w, h, u) => {
    c.globalAlpha = u; outlinedText(c, 'ОДИН', w / 2, h * 0.36, h * 0.24, '#f4fbff', { stroke: 'rgba(140,180,220,0.9)', sw: 0.08 });
    outlinedText(c, 'СІРНИК', w / 2, h * 0.66, h * 0.24, '#f4fbff', { stroke: 'rgba(140,180,220,0.9)', sw: 0.08 }); } });
  W.title.mesh.position.set(2.2, 1.7, -ST.d / 2 + 0.07); IN.add(W.title.mesh);
  // полиці з записами (заставлені на 80–90 %)
  const shelf = new THREE.Group(); shelf.position.set(-3.2, 0, -ST.d / 2 + 0.25); IN.add(shelf);
  for (let k = 0; k < 4; k++) {
    box(1.3, 0.04, 0.35, wood, 0, 0.5 + k * 0.5, 0, shelf);
    let x = -0.6; const r = rng(40 + k);
    while (x < 0.55) { const bw = 0.04 + r() * 0.05, bh = 0.25 + r() * 0.15; if (r() < 0.12) { x += 0.06; continue; }
      const b = box(bw, bh, 0.26, std(new THREE.Color().setHSL(r(), 0.35 + r() * 0.2, 0.3 + r() * 0.2)), x + bw / 2, 0.52 + k * 0.5 + bh / 2, 0, shelf);
      if (r() < 0.15) b.rotation.z = 0.25; x += bw + 0.005; }
  }
  box(0.04, 2.2, 0.35, wood, -0.65, 1.1, 0, shelf); box(0.04, 2.2, 0.35, wood, 0.65, 1.1, 0, shelf);
  // ліжко з ковдрою, лижі, плакат, календар, мапа, рамки
  const bunk = new THREE.Group(); bunk.position.set(3.1, 0, 0.6); IN.add(bunk);
  box(1.4, 0.45, 2.1, wood, 0, 0.22, 0, bunk); box(1.3, 0.15, 2.0, std(0x6b8f4e), 0, 0.52, 0, bunk); box(0.6, 0.12, 0.35, std(0xf1ead8), 0, 0.62, -0.75, bunk);
  W.bunk = bunk;
  const skis = box(0.08, 1.8, 0.03, std(0xd4402f), 3.85, 0.95, -1.9, IN); skis.rotation.z = 0.12;
  const poster = (txt, sub, col, x, y, z, ry, w = 0.7, h = 0.9) => {
    const l = new Label({ w, h, px: 240, draw: (c, cw, ch) => { panel(c, 0, 0, cw, ch, 8, col, 8); outlinedText(c, txt, cw / 2, ch * 0.3, ch * 0.16, '#f1e6c8', { sw: 0.12 }); outlinedText(c, sub, cw / 2, ch * 0.62, ch * 0.1, '#f1e6c8', { sw: 0.1 }); } });
    l.set(); l.mesh.position.set(x, y, z); l.mesh.rotation.y = ry; l.mat.depthWrite = true; IN.add(l.mesh); return l;
  };
  poster('ДЕНЬ', '214 / 365', '#3c5a8a', 0.15, 1.9, -ST.d / 2 + 0.04, 0);
  poster('НЕ ЧІПАТИ', 'мій кухоль!', '#7a3d5a', 3.95, 1.8, 1.4, -Math.PI / 2, 0.6, 0.5);
  poster('КАРТА', '— 300 км —', '#4f6d38', -3.95, 1.7, 1.0, Math.PI / 2, 1.2, 0.8);
  // генератор у кутку
  const gen = new THREE.Group(); gen.position.set(-3.3, 0, 1.6); IN.add(gen); W.gen = gen;
  box(1.0, 0.7, 0.7, std(0xc9a12a, { metalness: 0.4, roughness: 0.45 }), 0, 0.35, 0, gen);
  cyl(0.25, 0.25, 0.7, std(0x3a3f44, { metalness: 0.6 }), 0, 0.85, 0, gen).rotation.z = Math.PI / 2;
  cyl(0.05, 0.05, 2.0, pipeMat, 0.35, 1.6, -0.2, gen);
  W.genLight = new THREE.Mesh(new THREE.SphereGeometry(0.04), new THREE.MeshBasicMaterial({ color: 0x55ff66 })); W.genLight.position.set(0.3, 0.6, 0.36); gen.add(W.genLight);
  // дроти від генератора
  W.wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-2.8, 0.5, 1.6), new THREE.Vector3(-2.2, 0.03, 1.4), new THREE.Vector3(-1.2, 0.03, 1.0), new THREE.Vector3(-0.8, 0.6, 0.9)]), 30, 0.02, 6), std(0x222222));
  IN.add(W.wire);
  // підвісна лампа (видиме джерело)
  W.lampG = new THREE.Group(); W.lampG.position.set(0.6, ST.h, -1.3); IN.add(W.lampG);
  cyl(0.005, 0.005, 0.6, std(0x222222), 0, -0.3, 0, W.lampG);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 24, 1, true), std(0x2f7f86, { side: THREE.DoubleSide, metalness: 0.3 })); shade.position.y = -0.65; W.lampG.add(shade);
  W.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffcc88, emissiveIntensity: 6 })); W.bulb.position.y = -0.73; W.lampG.add(W.bulb);
  W.lamp = new THREE.SpotLight(0xffb86b, 60, 12, 1.1, 0.6, 1.6); W.lamp.position.set(0, -0.72, 0); W.lamp.castShadow = true; W.lamp.shadow.mapSize.set(1024, 1024); W.lamp.shadow.bias = -0.0008;
  W.lampG.add(W.lamp); W.lamp.target.position.set(0, -3, 0.3); W.lampG.add(W.lamp.target);
  W.fill2 = new THREE.PointLight(0xffcc88, 6, 6, 1.5); W.fill2.position.set(-2.5, 2.2, 0.5); IN.add(W.fill2);
  // ковдра на розбитому вікні / латка
  W.blanketPatch = box(1.2, 0.9, 0.05, std(0x6b8f4e, { roughness: 0.9 }), 2.2, 1.7, -ST.d / 2 + 0.1, IN); W.blanketPatch.visible = false;
  // сніговий намет усередині (куди копає Бублик)
  W.inDrift = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, 6.29, 0, Math.PI / 2), W.snowMat); W.inDrift.position.set(2.2, 0, -1.6); W.inDrift.scale.set(1.0, 0.45, 0.6); W.inDrift.receiveShadow = true; IN.add(W.inDrift);

  // ---------- печера ----------
  const CV = new THREE.Group(); CV.position.set(CAVE.x, 0, CAVE.z); scene.add(CV); W.cave = CV;
  W.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, 6.29, 0, Math.PI / 2), W.snowMat); W.dome.scale.set(5.1, 4.16, 3.84); W.dome.castShadow = W.dome.receiveShadow = true; CV.add(W.dome);
  W.entrance = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0a1020 })); W.entrance.position.set(4.72, 0.42, 0.6); W.entrance.scale.set(0.5, 0.75, 0.9); CV.add(W.entrance);
  // розріз: профіль (видавлений) — передня грань = переріз снігу
  // розріз із двох простих шматків (печера з'єднана з поверхнею тунелем і віддушиною) + задня стінка
  const RX = 3.2, RY = 2.6;
  const arcX = y => RX * Math.sqrt(Math.max(0, 1 - (y / RY) ** 2)), arcY = x => RY * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2));
  const arc = (sh, x0, x1, n = 30) => { for (let i = 1; i <= n; i++) { const a0 = Math.acos(clamp(x0 / RX, -1, 1)), a1 = Math.acos(clamp(x1 / RX, -1, 1)); const a = a0 + (a1 - a0) * i / n; sh.lineTo(Math.cos(a) * RX, Math.sin(a) * RY); } };
  const ceil = (sh, from, to, n = 20) => { for (let i = 1; i <= n; i++) { const u = i / n; const P = (x0, y0, cx, cy, x1, y1) => [(1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1]; sh.lineTo(...P(...from, ...to)); } };
  const A = new THREE.Shape(); A.moveTo(-RX, 0); A.lineTo(RX, 0); A.lineTo(arcX(0.15), 0.15); A.lineTo(1.6, 0.15); A.lineTo(1.1, 0.55); A.lineTo(-0.3, 0.55); A.lineTo(-0.3, 0.95); A.lineTo(-1.7, 0.95);
  ceil(A, [-1.7, 0.95], [-1.75, 2.05, -0.02, 2.1]); A.lineTo(-0.02, arcY(-0.02)); arc(A, -0.02, -RX); 
  const B = new THREE.Shape(); B.moveTo(0.12, arcY(0.12)); B.lineTo(0.12, 2.1); ceil(B, [0.12, 2.1], [1.4, 2.05, 1.75, 0.75]); B.lineTo(arcX(0.75), 0.75); arc(B, arcX(0.75), 0.12);
  const cutGeo = new THREE.ExtrudeGeometry([A, B], { depth: 2.4, bevelEnabled: false, curveSegments: 24 });
  cutGeo.translate(0, 0, -1.2);
  const backS = new THREE.Shape(); backS.moveTo(-RX, 0); backS.lineTo(RX, 0); arc(backS, RX, -RX, 40);
  const backGeo = new THREE.ShapeGeometry(backS); backGeo.translate(0, 0, -1.0);
  const cutFace = canvasTex(512, 512, (c, w, h) => { // шари снігу в розрізі
    for (let y = 0; y < h; y += 8) { const r = rng(y); c.fillStyle = `hsl(212,${30 + r() * 15}%,${86 + r() * 8}%)`; c.fillRect(0, y, w, 8); }
    noiseFill(c, w, h, 'rgba(0,0,0,0)', 0.08, 2, 3000, 2);
  }, { repeat: [0.3, 0.3] });
  W.cutMat = [std(0xffffff, { map: cutFace, roughness: 0.95 }), std(0xe8f0ff, { roughness: 0.95 })];
  W.cutG = new THREE.Group(); W.cutG.scale.setScalar(1.6); CV.add(W.cutG);
  W.cut = new THREE.Mesh(cutGeo, W.cutMat); W.cut.castShadow = W.cut.receiveShadow = true; W.cutG.add(W.cut);
  const back = new THREE.Mesh(backGeo, std(0xc9d8f2, { roughness: 0.95 })); back.receiveShadow = true; W.cutG.add(back);
  W.vent = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4), std(0x8a5a3a)); W.vent.position.set(0.08, 3.6, 0.3); CV.add(W.vent);
  // світіння печери зсередини (м'яке холодне, «сніг світиться»)
  W.caveLight = new THREE.PointLight(0x9fc4ff, 3, 4, 1.5); W.caveLight.position.set(-0.8, 2.6, 1.6); CV.add(W.caveLight);
  W.caveWarm = new THREE.PointLight(0xffa860, 0, 3, 1.5); W.caveWarm.position.set(-1.6, 2.2, 1.4); CV.add(W.caveWarm);

  // ---------- макро-сніжинки (окрема «порожнеча» далеко) ----------
  const MAC = new THREE.Group(); MAC.position.set(0, 0, -260); scene.add(MAC); W.macro = MAC;
  const flakeTex = canvasTex(512, 512, (c, w, h) => {
    c.translate(w / 2, h / 2); c.lineCap = 'round';
    for (const [lw, col] of [[34, LINE], [20, '#e9f6ff']]) { c.lineWidth = lw; c.strokeStyle = col;
      for (let k = 0; k < 6; k++) { c.save(); c.rotate(k * Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -210);
        for (const d of [70, 130, 175]) { c.moveTo(0, -d); c.lineTo(-48 * (1 - d / 260), -d - 40); c.moveTo(0, -d); c.lineTo(48 * (1 - d / 260), -d - 40); }
        c.stroke(); c.restore(); } }
  });
  W.flakes = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ map: flakeTex, transparent: true, alphaTest: 0.3, roughness: 0.3, emissive: 0x3a5a80, emissiveIntensity: 0.4, side: THREE.DoubleSide }));
    m.position.set((i % 3 - 1) * 1.9 + hash(i) * 0.4, Math.floor(i / 3) * 1.7 - 1.7 + 2.0, -hash(i, 2) * 2); m.rotation.z = hash(i, 3) * 3; MAC.add(m); W.flakes.push(m);
  }
  const bubbleTex = canvasTex(128, 128, (c) => { c.beginPath(); c.arc(64, 64, 52, 0, 7); c.lineWidth = 9; c.strokeStyle = LINE; c.stroke(); c.fillStyle = 'rgba(255,176,90,0.85)'; c.fill(); c.beginPath(); c.arc(48, 46, 12, 0, 7); c.fillStyle = '#fff'; c.fill(); });
  W.air = new Particles(60, { tex: bubbleTex, size: 0.32, f: (i, t, o, cx) => {
    o.x = (hash(i) - 0.5) * 6; o.y = hash(i, 1) * 5 - 0.5 + Math.sin(t * 1.3 + i) * 0.08; o.z = -260 + (hash(i, 2) - 0.5) * 2 + 0.3; o.a = cx?.air ?? 0; o.s = 0.6 + hash(i, 3) * 0.6; } });
  scene.add(W.air.points);
  W.macroLight = new THREE.PointLight(0xbfe0ff, 30, 12, 1.2); W.macroLight.position.set(1, 3, -255); scene.add(W.macroLight);

  // ---------- снігохід ----------
  const SM = new THREE.Group(); scene.add(SM); W.sled = SM;
  box(1.6, 0.4, 0.7, std(0xe8a21e, { metalness: 0.3, roughness: 0.35 }), 0, 0.45, 0, SM);
  box(0.6, 0.35, 0.6, std(0x2a3550), -0.3, 0.8, 0, SM);
  box(0.3, 0.25, 0.65, std(0x9fd0ff, { metalness: 0.5, roughness: 0.1, transparent: true, opacity: 0.7 }), 0.55, 0.78, 0, SM);
  for (const z of [-0.32, 0.32]) box(1.9, 0.05, 0.12, std(0x222222), 0.1, 0.06, z, SM);
  W.sledLamp = new THREE.SpotLight(0xfff2d0, 0, 60, 0.45, 0.5, 1.2); W.sledLamp.position.set(0.85, 0.6, 0); SM.add(W.sledLamp); W.sledLamp.target.position.set(10, 0, 0); SM.add(W.sledLamp.target);
  W.sledBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0 })); W.sledBulb.position.set(0.82, 0.6, 0); SM.add(W.sledBulb);

  // ---------- світло сцени ----------
  W.hemi = new THREE.HemisphereLight(0xbcd7ff, 0x8a7a5a, 0.9); scene.add(W.hemi);
  W.key = new THREE.DirectionalLight(0x9fb4ff, 1.2); W.key.castShadow = true; W.key.shadow.mapSize.set(2048, 2048);
  Object.assign(W.key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 120 }); W.key.shadow.bias = -0.0006; W.key.shadow.normalBias = 0.03;
  scene.add(W.key); scene.add(W.key.target);
  W.fire = new THREE.PointLight(0xff8a3c, 0, 30, 1.4); scene.add(W.fire);
  W.boom = new THREE.PointLight(0xffd090, 0, 12, 1.2); W.boom.position.set(-3.1, 1.2, 1.4); scene.add(W.boom);
  W.winGlow = new THREE.PointLight(0xffb86b, 0, 10, 1.5); W.winGlow.position.set(0, 1.6, 3.5); scene.add(W.winGlow);

  // ---------- частинки ----------
  const flake = softTex(); W.flakeTex = flake;
  W.snow = new Particles(5000, { tex: flake, size: 0.05, f: (i, t, o, c) => {
    const s = c.snow; if (!s || s.amt <= 0 || hash(i, 9) > s.amt) { o.a = 0; return; }
    const R = s.r || 14, wx = s.wind ?? 8, fall = s.fall ?? 1.2;
    const px = (hash(i) - 0.5) * 2 * R, py = hash(i, 1) * 10, pz = (hash(i, 2) - 0.5) * 2 * R;
    const sp = 0.6 + hash(i, 3) * 0.8;
    o.x = s.cx + ((px + t * wx * sp + Math.sin(t * 2 + i) * 0.3) % (2 * R) + 2 * R) % (2 * R) - R;
    o.y = ((py - t * fall * sp) % 10 + 10) % 10 + (s.y0 ?? 0);
    o.z = s.cz + pz + Math.cos(t * 1.7 + i * 0.3) * 0.3;
    o.s = 0.6 + hash(i, 4) * 0.9; o.a = 0.9;
  } });
  scene.add(W.snow.points);
  // лінії вітру (смуги)
  const streak = canvasTex(64, 16, (c) => { const g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 6, 64, 4); });
  W.streaks = [];
  W.streakG = new THREE.Group(); scene.add(W.streakG);
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.06), new THREE.MeshBasicMaterial({ map: streak, transparent: true, depthWrite: false, opacity: 0.5 })); W.streakG.add(m); W.streaks.push(m); }
  // вогонь, дим, іскри, пара, папір
  const fireT = softTex('255,190,90');
  W.flame = new Particles(220, { tex: fireT, size: 0.5, blending: THREE.AdditiveBlending, f: (i, t, o, c) => {
    const F = c.fire; if (!F || F.amt <= 0) { o.a = 0; return; }
    const life = 1.1, ph = ((t * (0.9 + hash(i) * 0.4) + hash(i, 1) * life) % life) / life;
    const sc = F.scale || 1;
    o.x = F.x + (hash(i, 2) - 0.5) * 0.5 * sc * (1 - ph) + Math.sin(t * 6 + i) * 0.05 * sc; o.y = F.y + ph * 1.4 * sc * F.amt; o.z = F.z + (hash(i, 3) - 0.5) * 0.4 * sc * (1 - ph);
    o.s = sc * (1 - ph) * (0.6 + hash(i, 4)) * F.amt; o.a = (1 - ph) * F.amt * (hash(i, 5) < F.amt ? 1 : 0); } });
  scene.add(W.flame.points);
  const smokeT = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.6, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  W.smoke = new Particles(260, { tex: smokeT, size: 4.6, color: 0x6a6660, f: (i, t, o, c) => {
    const F = c.smoke; if (!F || F.amt <= 0) { o.a = 0; return; }
    const life = 14, age = ((t - F.t0) - hash(i) * life);
    if (age < 0) { o.a = 0; return; }
    const ph = (age % life) / life, H = F.h || 40;
    o.x = F.x + ph * F.drift * H * 0.3 + Math.sin(ph * 6 + i) * 0.4 * (0.4 + ph * 3); o.y = F.y + ph * H; o.z = F.z + (hash(i, 2) - 0.5) * (0.6 + ph * 4);
    o.s = 0.4 + ph * 3.2 + hash(i, 3) * 0.5; o.a = Math.min(1, ph * 8) * (1 - ph) * F.amt * 0.8; } });
  scene.add(W.smoke.points);
  W.sparks = new Particles(120, { tex: fireT, size: 0.12, blending: THREE.AdditiveBlending, f: (i, t, o, c) => {
    const S = c.sparks; if (!S || S.amt <= 0) { o.a = 0; return; }
    const u = t - S.t0; if (u < 0 || u > 1.4) { o.a = 0; return; }
    const a = hash(i) * 6.28, v = 2 + hash(i, 1) * 5 * S.amt, vy = 1 + hash(i, 2) * 4;
    o.x = S.x + Math.cos(a) * v * u; o.y = S.y + vy * u - 4.9 * u * u; o.z = S.z + Math.sin(a) * v * u * 0.6; o.a = (1 - u / 1.4); o.s = 1 - u / 1.6; } });
  scene.add(W.sparks.points);
  W.steam = new Particles(40, { tex: smokeT, size: 0.25, color: 0xffffff, f: (i, t, o, c) => {
    const S = c.steam; if (!S || S.amt <= 0) { o.a = 0; return; }
    const ph = ((t * 0.4 + hash(i)) % 1); o.x = S.x + Math.sin(ph * 8 + i) * 0.04; o.y = S.y + ph * 0.5; o.z = S.z; o.s = 0.4 + ph; o.a = (1 - ph) * ph * 2.5 * S.amt * 0.5; } });
  scene.add(W.steam.points);
  W.dust = new Particles(300, { tex: flake, size: 0.018, f: (i, t, o, c) => { // пил у світлі лампи / іній у повітрі
    const D = c.dust; if (!D || D.amt <= 0) { o.a = 0; return; }
    o.x = D.x + (hash(i) - 0.5) * 6 + Math.sin(t * 0.2 + i) * 0.2; o.y = 0.2 + hash(i, 1) * 2.6 + Math.sin(t * 0.3 + i * 2) * 0.1; o.z = D.z + (hash(i, 2) - 0.5) * 4; o.a = D.amt * 0.7; } });
  scene.add(W.dust.points);
  const paperT = canvasTex(64, 64, (c) => { c.fillStyle = '#f1ead8'; c.strokeStyle = LINE; c.lineWidth = 6; c.beginPath(); c.rect(10, 6, 44, 52); c.fill(); c.stroke(); c.lineWidth = 2; for (let y = 18; y < 52; y += 8) { c.beginPath(); c.moveTo(16, y); c.lineTo(48, y); c.stroke(); } });
  W.paper = new Particles(50, { tex: paperT, size: 0.22, f: (i, t, o, c) => {
    const P = c.paper; if (!P || P.amt <= 0) { o.a = 0; return; }
    const u = (t - P.t0) - hash(i) * 2.5; if (u < 0) { o.a = 0; return; }
    const life = 1.6, ph = clamp(u / life);
    o.x = P.x + (hash(i, 1) - 0.5) * 1.2 * ph + Math.sin(u * 5 + i) * 0.1; o.y = P.y + Math.sin(ph * Math.PI) * 0.8; o.z = P.z + (hash(i, 2) - 0.5) * 0.6 * ph; o.a = ph < 1 ? 1 : 0; } });
  scene.add(W.paper.points);
  W.digSnow = new Particles(160, { tex: flake, size: 0.09, f: (i, t, o, c) => {
    const P = c.dig; if (!P || P.amt <= 0) { o.a = 0; return; }
    const life = 0.7, ph = ((t * 1.4 + hash(i)) % life) / life;
    const dir = P.dir || 1;
    o.x = P.x + dir * (0.2 + hash(i, 1) * 1.2) * ph; o.y = P.y + Math.sin(ph * Math.PI) * (0.6 + hash(i, 2) * 0.8); o.z = P.z + (hash(i, 3) - 0.5) * 0.8 * ph; o.a = P.amt * (1 - ph); o.s = 0.6 + hash(i, 4); } });
  scene.add(W.digSnow.points);
  W.breath = new Particles(30, { tex: smokeT, size: 0.18, color: 0xffffff, f: (i, t, o, c) => {
    const B = c.breath; if (!B || B.amt <= 0) { o.a = 0; return; }
    const per = 3.0, ph = ((t + hash(i) * 0.5) % per) / per; if (ph > 0.45) { o.a = 0; return; }
    const u = ph / 0.45; o.x = B.x + Math.sign(B.dx) * 0.14 + B.dx * u * 0.6 + (hash(i, 1) - 0.5) * 0.08 * u; o.y = B.y - 0.04 + u * 0.12 + (hash(i, 2) - 0.5) * 0.06; o.z = B.z + 0.05; o.s = 0.3 + u * 0.9; o.a = (1 - u) * 0.3 * B.amt; } });
  scene.add(W.breath.points);

  return W;
}
